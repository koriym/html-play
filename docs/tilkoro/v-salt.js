// 空が映る塩の湖の見た目。高さ 2 を鏡の面とし、写した景色と玉を下に置いて半透明の水ごしに見せる
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

const TAU = Math.PI * 2, Y = 2, FACE = Math.PI / 4;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };

// 0 朝もや、1 六角の昼、2 眠る列車、3 サボテン、4 夕焼け、5 夜、6 天の川
const zoneOf = (x, y, z) => (y > 3.2 && x > 104 ? 6 : x < 19 ? 0 : z < 5 && x < 37 ? 1 : x < 37.6 || (x < 47 && z >= 30) ? 2 : z < 39.5 && x < 67 ? 3 : x < 91 ? 4 : 5);
// zen は画面の手前に映る高い空、hor は奥に映る低い空
const AIR = [
  { zen: '#42609f', hor: '#f4b8b8', cloud: '#fff2ea', shade: '#b79ac6', ca: 1, sunc: '#ffd9b0', elev: 27, sr: 2.6, sk: 0.9, glit: 0.25, hex: 0.75, hexc: '#fff6f4', tint: '#8a9ad8', haze: '#ecd5dd', sun: '#ffe6d4', si: 2.4, bloom: 0.36, dust: '#ffffff', glint: '#ffffff', gi: 0.5 },
  { zen: '#0d4796', hor: '#7fc0ee', cloud: '#ffffff', shade: '#92afdc', ca: 1, sunc: '#fff6dc', elev: 28, sr: 2.6, sk: 1, glit: 0.3, hex: 1, hexc: '#f6fbff', tint: '#4a8ad0', haze: '#cfe6f8', sun: '#fffaf0', si: 2.6, bloom: 0.3, dust: '#ffffff', glint: '#ffffff', gi: 0.7 },
  { zen: '#1d4c8e', hor: '#e8ac72', cloud: '#fff0d8', shade: '#c08c9c', ca: 1, sunc: '#ffe0a0', elev: 27, sr: 3, sk: 1, glit: 0.4, hex: 0.9, hexc: '#fff0dc', tint: '#6a88b0', haze: '#e8cda8', sun: '#ffd9a0', si: 2.8, bloom: 0.34, dust: '#ffe0a0', glint: '#fff0b0', gi: 0.6 },
  { zen: '#065066', hor: '#72c8b8', cloud: '#fff6e0', shade: '#7ab4ba', ca: 1, sunc: '#fff2c8', elev: 28, sr: 2.6, sk: 0.9, glit: 0.3, hex: 0.9, hexc: '#f4fff8', tint: '#2a8a9a', haze: '#b6ded2', sun: '#fff0d0', si: 2.7, bloom: 0.32, dust: '#ffffff', glint: '#eaffff', gi: 0.7 },
  { zen: '#2e1f66', hor: '#ff7e46', cloud: '#ffb46a', shade: '#8a2f66', ca: 0.9, sunc: '#ffd27a', elev: 25, sr: 5.2, sk: 1.25, glit: 1.4, hex: 0.4, hexc: '#ffb8a0', tint: '#7a2a60', haze: '#c06a78', sun: '#ff9a50', si: 2.6, bloom: 0.44, dust: '#ffd090', glint: '#ffb040', gi: 0.8 },
  { star: 1, zen: '#030a26', hor: '#0b1c48', cloud: '#22306a', shade: '#0a1236', ca: 0.45, sunc: '#8fa8ff', elev: 27, sr: 1, sk: 0, glit: 0, hex: 0.12, hexc: '#4a68b8', tint: '#071448', haze: '#080c22', sun: '#8fa8ff', si: 0.75, bloom: 0.62, dust: '#b8ccff', glint: '#5070d0', gi: 0.05 },
  { star: 1, zen: '#0c0630', hor: '#2a1660', cloud: '#5a3c9a', shade: '#1c0e48', ca: 0.6, sunc: '#c8b0ff', elev: 27, sr: 1, sk: 0, glit: 0, hex: 0.06, hexc: '#8868d0', tint: '#140a48', haze: '#1a1244', sun: '#c8b0ff', si: 1.2, bloom: 0.6, dust: '#ffffff', glint: '#9070ff', gi: 0.1 },
];
const AIR_C = ['zen', 'hor', 'cloud', 'shade', 'sunc', 'hexc', 'tint', 'haze', 'sun', 'dust', 'glint'], AIR_N = ['ca', 'elev', 'sr', 'sk', 'glit', 'hex', 'si', 'bloom', 'gi', 'star'];

// 水面。画面の一点から見た先を高さ Y で跳ね返し、空を映す
const SKY_GLSL = `
uniform vec3 uCam, zen, hor, cloud, shade, sunc, hexc, tint;
uniform float uT, ca, elev, sr, sk, glit, hex;
varying vec3 vL;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
// 画面の横(u)と奥行き(d)
vec2 scr(vec2 p) { return vec2(p.x - p.y, -p.x - p.y) * .7071; }
float windAt(vec2 p) { vec2 q = scr(p); return smoothstep(.5, .72, fbm(vec2(q.x * .09, q.y * .34) + 3.1)); }
vec3 rippleN(vec2 p, float wind) {
  vec2 q = scr(p);
  float a = vn(vec2(q.x * .9, q.y * 3.2 + uT * .9)) - .5, b = vn(vec2(q.x * 2.3 + 5., q.y * 7.5 - uT * 1.4)) - .5;
  float c = vn(vec2(q.x * .5 - uT * .2, q.y * .8)) - .5;
  float fwd = (a * .05 + b * .035) * wind + c * .006, side = b * .02 * wind + c * .004;
  return normalize(vec3((side - fwd) * .7071, 1., (-side - fwd) * .7071));
}
vec3 skyAt(vec3 p, vec3 R) {
  float up = max(R.y, .08);
  vec3 col = mix(hor, zen, smoothstep(.3, .72, up));
  vec2 q = (p.xz + R.xz * (13. / up)) * .085 + vec2(uT * .006, -uT * .004);
  vec2 w = vec2(fbm(q * 1.7), fbm(q * 1.7 + 9.2));
  float d = fbm(q + w * .75), cov = smoothstep(.515, .6, d) * ca;
  float d2 = fbm(q + w * .75 + vec2(-.16, -.16));
  vec3 cc = mix(cloud, shade, smoothstep(-.02, .14, d2 - d + .03));
  cc = mix(cc, cloud * 1.08, smoothstep(.56, .5, d));
  col = mix(col, cc, cov);
  float e = radians(elev);
  vec3 sd = vec3(-.566 * cos(e), sin(e), -.824 * cos(e));
  float ang = acos(clamp(dot(R, sd), -1., 1.)), r = radians(sr);
  float disc = 1. - smoothstep(r * .9, r, ang);
  float glow = exp(-ang * ang / (r * r * 3.)) * .35 + exp(-ang * 7.) * .08;
  col = mix(col, mix(sunc * 1.5, vec3(1.6, 1.5, 1.2), 1. - ang / r), disc * sk * (1. - cov * .55));
  col += sunc * glow * sk * (1. - cov * .4);
  float az = R.x * sd.z - R.z * sd.x;
  vec2 g = scr(p.xz);
  float spark = smoothstep(.56, .8, vn(vec2(g.x * 2.2, g.y * 9. + uT * 1.6)) * .6 + vn(vec2(g.x * 5., g.y * 4. - uT)) * .4);
  col += sunc * exp(-az * az / (.008 + .012 * glit)) * spark * glit * 1.2;
  float streak = smoothstep(.4, .7, vn(vec2(g.x * .7, g.y * 5. + uT * .9)));
  col += sunc * exp(-az * az / .0016) * (.2 + .8 * streak) * max(glit - .5, 0.) * .75;
  return col;
}
// 塩の六角。ふちまでの距離を返す
float cells(vec2 p) {
  vec2 i = floor(p), f = fract(p); float a = 8., b = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), c = i + o; float row = mod(c.y, 2.) * .5;
    vec2 v = o + vec2(row - mod(i.y, 2.) * .5, 0.) + .5 + (vec2(h21(c), h21(c + 17.)) - .5) * .42 - f;
    float d = dot(v, v); if (d < a) { b = a; a = d; } else b = min(b, d);
  }
  return sqrt(b) - sqrt(a);
}
void main() {
  vec3 dir = normalize(vL - uCam);
  vec3 p = uCam + dir * ((2. - uCam.y) / dir.y);
  float wind = windAt(p.xz);
  vec3 n = rippleN(p.xz, wind);
  vec3 R = reflect(dir, n);
`;
const LAKE_FRAG = SKY_GLSL + `
  gl_FragColor = vec4(skyAt(p, R), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// 映りの上にかける面。さざ波が空の色で映りを切り、浅い所に塩が浮く
const SKIN_FRAG = SKY_GLSL + `
  vec2 q = scr(p.xz);
  float band = smoothstep(.6, .82, vn(vec2(q.x * .55, q.y * 5.2 + uT * .8 + vn(q * .7) * 2.))) * (.22 + wind * .78);
  vec3 col = skyAt(p, R);
  float al = .08 + wind * .12 + band * .46;
  col = mix(tint, col, smoothstep(.08, .4, al));
  float shallow = smoothstep(.45, .6, fbm(p.xz * .11 + 21.)) * hex;
  if (shallow > .002) {
    vec2 hp = p.xz * 1.05 + (vec2(vn(p.xz * 1.3), vn(p.xz * 1.3 + 31.)) - .5) * .22;
    float e = cells(hp), grain = vn(p.xz * 13.), solid = smoothstep(.35, .75, shallow);
    float ridge = 1. - smoothstep(.04, .1 + grain * .1, e);
    float lit = 1. - smoothstep(.02, .07, cells(hp + vec2(.05)));
    float shad = clamp(ridge - lit, 0., 1.), crust = 1. - smoothstep(.08, .3, e);
    float a2 = shallow * clamp(ridge * .95 + crust * .3 + solid * .26 + step(.83, vn(p.xz * 22.)) * crust * .5, 0., 1.);
    vec3 salt = hexc * (.82 + grain * .26) * (1. - shad * .28);
    salt = mix(salt * .86, salt, ridge);
    col = mix(col, salt, a2 / max(a2 + al * (1. - a2), .001)); al = a2 + al * (1. - a2);
  }
  gl_FragColor = vec4(col, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const LAKE_VERT = `
uniform vec3 uOff; varying vec3 vL;
void main() { vL = position + uOff; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = min(gl_Position.z, gl_Position.w * .99999); }`;

// ───── 形の小道具
const O = new THREE.Object3D(), C = new THREE.Color();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3);
  for (let i = 0; i < A.count; i++) { const c = f(A.getX(i), A.getY(i), A.getZ(i), i); (c.isColor ? c : C.set(c)).toArray(a, i * 3); }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const at = (g, c, p, r, s) => paintBy(g, () => c).applyMatrix4(place(p, r, s));
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 8) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 7) => new THREE.ConeGeometry(r, h, k);
const tube = (pts, r, seg = 24, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, k);
const glowC = (c, k) => new THREE.Color(c).multiplyScalar(k);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(1, 0.98, 1), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
// 塩の多角形。4 マスで 1 枚、端はつながる
const saltTex = (k, inner, ridge, edge, a0, a1) => once('salt-' + k, () => canvasTex(512, (g, s) => {
  const r = rng(91), N = 5, q = s / N, seeds = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) seeds.push([(i + 0.2 + 0.6 * r() + (j & 1) * 0.5) * q, (j + 0.2 + 0.6 * r()) * q, r()]);
  const img = g.createImageData(s, s), rgb = [inner, ridge, edge].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    let d1 = 1e9, d2 = 1e9, tone = 0;
    for (const [px, py, t] of seeds) {
      let dx = Math.abs(x - px); if (dx > s / 2) dx = s - dx; let dy = Math.abs(y - py); if (dy > s / 2) dy = s - dy;
      const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; tone = t; } else if (d < d2) d2 = d;
    }
    const e = Math.sqrt(d2) - Math.sqrt(d1), line = 1 - ease(3, 9, e), shadow = (1 - ease(9, 18, e)) * (1 - line), grain = (r() - 0.5) * 16, n = (y * s + x) * 4;
    for (let c = 0; c < 3; c++) img.data[n + c] = mix(mix(rgb[0][c] + (tone - 0.5) * 22, rgb[2][c], shadow), rgb[1][c], line) + grain;
    img.data[n + 3] = 255 * mix(a0 + (tone - 0.5) * 0.12 + 0.16 * shadow, a1, line);
  }
  g.putImageData(img, 0, 0);
}));
const starTex = () => once('stars', () => canvasTex(512, (g, s) => {
  const r = rng(5); g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 520; i++) { const big = r() < 0.04, q = big ? 3.4 : 0.6 + r() * 1.4; g.fillStyle = `hsl(${190 + r() * 80},${60 + r() * 40}%,${70 + r() * 30}%)`; g.beginPath(); g.arc(r() * s, r() * s, q, 0, TAU); g.fill(); }
}));
const nightTex = () => once('night', () => canvasTex(512, (g, s) => {
  const r = rng(6); g.fillStyle = 'rgba(30,48,128,.9)'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) { const x0 = r() * s, y0 = r() * s, R = 20 + r() * 60, c = `rgba(${90 + r() * 60},${110 + r() * 60},255,.35)`; for (const x of [x0 - s, x0, x0 + s]) for (const y of [y0 - s, y0, y0 + s]) { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, c); q.addColorStop(1, 'rgba(60,80,200,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); } }
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(220,235,255,${0.3 + r() * 0.7})`; g.beginPath(); g.arc(r() * s, r() * s, 0.6 + r() * r() * 2.6, 0, TAU); g.fill(); }
}));
const dotTex = () => once('dot', () => canvasTex(128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));

// ───── 材質
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.75, vertexColors: true }, o));
const M = {
  paint: () => once('paint', () => std({ roughness: 0.68, side: THREE.DoubleSide })),
  stone: () => once('stone', () => kiji.stone('#ffffff', { vertexColors: true, roughness: 0.92, metalness: 0, scale: 0.55, tone: 0.34, bump: 0.5 })),
  iron: () => once('iron', () => kiji.brass('#ffffff', { vertexColors: true, roughness: 0.46, metalness: 0.75, scale: 1.4, tone: 0.55, dirt: '#2a1a14' })),
  brass: () => once('brass', () => kiji.brass('#ffffff', { vertexColors: true, roughness: 0.24, metalness: 0.92, scale: 1.6 })),
  wood: () => once('wood', () => kiji.wood('#ffffff', { vertexColors: true, roughness: 0.55, scale: 0.9 })),
  lacquer: () => once('lacquer', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 })),
  salt: () => once('saltm', () => kiji.plaster('#ffffff', { roughness: 0.55, metalness: 0, scale: 1.3, tone: 0.3, bump: 0.6, clearcoat: 0.5 })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true })),
  // 映りは水面より下にあるので霧をかけない
  mirror: () => once('mirror', () => std({ color: '#e4e8f4', roughness: 0.7, side: THREE.DoubleSide, fog: false })),
  mirrorGlow: () => once('mirrorGlow', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })),
};
const floorMat = (name) => once('floor-' + name, () => {
  const glassy = (map, o) => std(Object.assign({ map, transparent: true, roughness: 0.3, metalness: 0.05 }, o));
  if (name === 'parlor') return glassy(saltTex('hex', '#d4ecff', '#ffffff', '#8fb4d8', 0.88, 1));
  if (name === 'station') return std({ map: saltTex('sand', '#e8bd82', '#fff0d2', '#b9844c', 1, 1), roughness: 0.9 });
  if (name === 'fair' || name === 'carroof') return std({ map: once('roof', () => canvasTex(512, (g, s) => { const r = rng(9); g.fillStyle = '#a8503a'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 64) { g.fillStyle = '#c4704c'; g.fillRect(x + 6, 0, 26, s); g.fillStyle = '#6e2f26'; g.fillRect(x + 50, 0, 10, s); for (let y = 16; y < s; y += 64) { g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(x + 55, y, 4, 0, TAU); g.fill(); } } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '230,150,80' : '70,30,30'},${0.2 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * s, r() * s, 3 + r() * 16, 2 + r() * 8, r() * 3, 0, TAU); g.fill(); } })), roughness: 0.55, metalness: 0.25 });
  if (name === 'tower') return std({ map: saltTex('rock', '#cf6e4a', '#ffd9a8', '#8f3f34', 1, 1), roughness: 0.85 });
  if (name === 'chute' || name === 'slide') return std({ map: once('slide', () => canvasTex(512, (g, s) => { const col = ['#ffb23e', '#fff2cf', '#22a7a0', '#fff2cf']; for (let i = 0; i < 16; i++) { g.fillStyle = col[i % 4]; g.beginPath(); const x = i * 32; g.moveTo(x, 0); g.lineTo(x + 33, 0); g.lineTo(x + 97, 256); g.lineTo(x + 33, 512); g.lineTo(x, 512); g.lineTo(x + 64, 256); g.fill(); g.save(); g.translate(-s, 0); g.fill(); g.restore(); } })), roughness: 0.3 });
  if (name === 'court') return glassy(saltTex('dusk', '#ffb08a', '#ffe9b0', '#c2607a', 0.9, 1), { emissive: lin('#ff7a3a'), emissiveIntensity: 0.08 });
  if (name === 'leaf' || name === 'tide') return glassy(once('tide', () => { const t = canvasTex(512, (g, s) => { const r = rng(12); g.fillStyle = 'rgba(255,150,120,.82)'; g.fillRect(0, 0, s, s); const wave = (y, amp, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let x = -8; x <= s + 8; x += 8) { const v = y + Math.sin(x / s * TAU * 2 + y) * amp; x < 0 ? g.moveTo(x, v) : g.lineTo(x, v); } g.stroke(); };
    for (const y of [s * 0.19, s * 0.81]) { wave(y, 4, 40, 'rgba(178,72,84,.5)'); wave(y - 4, 4, 18, 'rgba(140,48,70,.45)'); wave(y - 23, 4, 4, 'rgba(255,244,232,.8)'); wave(y + 23, 4, 3, 'rgba(255,244,232,.6)');
      for (let x = 10; x < s; x += 26) { g.fillStyle = 'rgba(150,56,72,.4)'; g.save(); g.translate(x, y + Math.sin(x / s * TAU * 2 + y) * 4); g.rotate(0.5); g.fillRect(-3, -15, 6, 30); g.restore(); } }
    for (let i = 0; i < 260; i++) { const rut = r() < 0.7, y = rut ? s * (r() < 0.5 ? 0.19 : 0.81) + (r() < 0.5 ? -1 : 1) * (24 + r() * 14) : s * (0.3 + r() * 0.4), x = r() * s, q = rut ? 2 + r() * 6 : 1.5 + r() * 3;
      for (const [o, col] of [[2, 'rgba(160,60,70,.35)'], [0, `rgba(255,${240 + r() * 15},${232 + r() * 23},.95)`]]) { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; g.lineTo(x + o + Math.cos(a) * q * (k % 2 ? 1 : 0.55), y + o + Math.sin(a) * q * 0.8); } g.fill(); } }
    }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }), { emissive: lin('#ff6a40'), emissiveIntensity: 0.14 });
  if (name === 'sweets') { const t = saltTex('nightpath', '#4664c4', '#d6fbff', '#2b429c', 1, 1); return std({ map: t, emissive: lin('#8fb4ff'), emissiveMap: t, emissiveIntensity: 0.34, roughness: 0.45 }); }
  if (name === 'cloud' || name === 'milky') return std({ map: nightTex(), emissive: lin('#e8d8ff'), emissiveMap: starTex(), emissiveIntensity: 2.6, roughness: 0.5 });
  return glassy(saltTex('main', '#f0e6f2', '#ffffff', '#bfa9c8', 0.93, 1));
});
const SIDE = { main: '#e8e2ee', parlor: '#cfe2f2', station: '#b9844c', fair: '#6e3228', carroof: '#6e3228', tower: '#9c4638', chute: '#8a5a2a', slide: '#8a5a2a', court: '#a85a70', leaf: '#a85a70', tide: '#a85a70', sweets: '#1b2458', cloud: '#3a2a72', milky: '#3a2a72' };
const RIM = { floor: glowC('#fff6ee', 1.05), parlor: glowC('#ffffff', 1.05), station: glowC('#ffd99a', 1), fair: glowC('#ffcf80', 1.15), tower: glowC('#ffe2b0', 1.05), court: glowC('#ffd27a', 1.5), leaf: glowC('#ffe09a', 1.5), sweets: glowC('#7fd8ff', 2.4), cloud: glowC('#d8b8ff', 2.4), chute: glowC('#fff0c0', 1.2) };

// ───── 景色
const Z = () => Array.from({ length: 7 }, () => []);
// 端の合う値ノイズ(景色の形の凹凸)
const hash = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = ease(0, 1, x - i), b = ease(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
// 回して作る面。f(a, u) が [x, y, z] を返す。a は一周の角、u は下から上
const shell = (na, nu, f) => {
  const pos = [], idx = [];
  for (let j = 0; j <= nu; j++) for (let i = 0; i < na; i++) pos.push(...f(i / na * TAU, j / nu));
  for (let j = 0; j < nu; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + (i + 1) % na; idx.push(a, a + na, b, b, a + na, b + na); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
};
const soften = (g) => {
  const P = g.attributes.position, N = g.attributes.normal, at3 = new Map(), key = (i) => Math.round(P.getX(i) * 500) + ',' + Math.round(P.getY(i) * 500) + ',' + Math.round(P.getZ(i) * 500), out = new Float32Array(N.count * 3), f = new THREE.Vector3(), o = new THREE.Vector3(), sum = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const k = key(i), list = at3.get(k); if (list) list.push(i); else at3.set(k, [i]); }
  for (const list of at3.values()) for (const i of list) {
    f.fromBufferAttribute(N, i); sum.set(0, 0, 0);
    for (const j of list) { o.fromBufferAttribute(N, j); const w = ease(0.15, 0.75, f.dot(o)); sum.addScaledVector(o, w); }
    sum.normalize().lerp(f, 0.18).normalize().toArray(out, i * 3);
  }
  N.array.set(out);
};
const mountain = (r, x, z, h, rad, c0, c1, haze, far = 0, n = 30) => {
  const seed = r() * 40, dir = r() * TAU, cs = Math.cos(dir), sn = Math.sin(dir);
  // 主峰と、尾根すじに沿う肩の峰。[x, z, 高さ, すその半径](rad が 1)
  const peaks = [[0, 0, 1, 1.02], [cs * 0.5, sn * 0.5, 0.5 + r() * 0.25, 0.62], [-cs * 0.55, -sn * 0.55, 0.45 + r() * 0.25, 0.58], [-sn * 0.42, cs * 0.42, 0.3 + r() * 0.2, 0.55]];
  const rid = (a, b) => 1 - Math.abs(noise(a, b) * 2 - 1);
  // 尾根は向きのそろわない折れた筋。大きい尾根から細い尾根が枝分かれする
  const ridged = (a, b) => { const p = a + (noise(a * 2.1 + seed, b * 2.1) - 0.5) * 0.5, q = b + (noise(a * 2.1, b * 2.1 + seed) - 0.5) * 0.5, big = rid(p * 2.4 + seed, q * 2.4) ** 2, mid = rid(p * 5.1, q * 5.1 + seed) ** 2; return big * 0.66 + mid * (0.16 + 0.3 * big); };
  const field = (a, b) => { const p = a + (noise(a * 2.6 - seed, b * 2.6) - 0.5) * 0.34, q = b + (noise(a * 2.6, b * 2.6 - seed) - 0.5) * 0.34; let f = -1; for (const [px, pz, ph, pr] of peaks) f = Math.max(f, ph * (1 - Math.hypot(p - px, q - pz) / pr)); return f + (noise(a * 7 + seed, b * 7) - 0.5) * 0.08; };
  const height = (a, b) => { const f = field(a, b); return f <= 0 ? 0 : h * Math.min(1.08, Math.pow(f, 1.2) * (0.5 + 0.85 * ridged(a, b))); };
  const night = c0 === '#10163a', lo = new THREE.Color(c0), snow = new THREE.Color(c1), mist = new THREE.Color(haze), salt = night ? new THREE.Color('#232c62') : new THREE.Color(c1).lerp(C.set('#ffffff'), 0.45), L = new THREE.Vector3(-0.62, 0.5, 0.6).normalize();
  const rock = (a, b, y) => {
    const e = 0.04, u = y / h, gx = (height(a + e, b) - height(a - e, b)) / (2 * e * rad), gz = (height(a, b + e) - height(a, b - e)) / (2 * e * rad);
    const lit = ease(-0.12, 0.5, (-gx * L.x + L.y - gz * L.z) / Math.hypot(gx, 1, gz)), v = ridged(a, b), grain = noise(a * 17 + seed, b * 17);
    const c = lo.clone().multiplyScalar(0.5 + 0.62 * lit + 0.22 * v + (grain - 0.5) * 0.14);
    c.r *= 0.82 + 0.18 * lit; c.g *= 0.86 + 0.14 * lit;
    // 雪は高い所と、そこから下る谷に残る
    const s = ease(0.46, 0.53, u + (0.5 - v) * 0.3 + (noise(a * 9, b * 9 + seed) - 0.5) * 0.22);
    c.lerp(snow.clone().multiplyScalar(0.62 + 0.45 * lit).lerp(lo, 0.34 * (1 - lit)), s);
    // ふもとの岩くず
    if (u < 0.24) c.multiplyScalar(1 + (noise(a * 26, b * 26 + seed) - 0.5) * 0.9 * (1 - u / 0.24));
    c.lerp(salt, 1 - ease(0.02, 0.13, y));
    return c.lerp(mist, clamp(0.03 + far + 0.16 * Math.pow(1 - Math.min(1, u), 3), 0, 0.85));
  };
  const beach = (a, b) => salt.clone().multiplyScalar(0.92 + 0.14 * noise(a * 13, b * 13 + seed)).lerp(mist, clamp(0.05 + far * 0.6, 0, 0.6));
  const pos = [], col = [];
  // 升目の三角形を keep(p) >= 0 の側で切る。水ぎわの輪郭がなめらかになる
  const clip = (tri, keep, y, color) => {
    const out = [];
    tri.forEach((p, i) => { const q = tri[(i + 1) % 3], a = keep(p), b = keep(q); if (a >= 0) out.push(p); if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push({ a: mix(p.a, q.a, t), b: mix(p.b, q.b, t), f: mix(p.f, q.f, t), y: mix(p.y, q.y, t) }); } });
    for (let i = 1; i + 1 < out.length; i++) for (const p of [out[0], out[i], out[i + 1]]) { const py = y(p); pos.push(x + p.a * rad, py, z + p.b * rad); color(p.a, p.b, p.y).toArray(col, col.length); }
  };
  const G = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = -1.3 + 2.6 * i / n, b = -1.3 + 2.6 * j / n; G.push({ a, b, f: field(a, b), y: height(a, b) }); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * (n + 1) + i;
    for (const t of [[G[k], G[k + n + 1], G[k + 1]], [G[k + 1], G[k + n + 1], G[k + n + 2]]]) {
      clip(t, (p) => p.f, (p) => Y - 0.015 + p.y, rock);
      // 塩の浜
      if (Math.min(t[0].f, t[1].f, t[2].f) < 0.02) clip(t, (p) => p.f + 0.11, () => Y + 0.006, beach);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); soften(g);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const stones = [];
  for (let i = 0; i < (night ? 0 : 11); i++) {
    const a = FACE + (hash(seed, i) - 0.5) * 4.2; let d = 1.2; while (d > 0.1 && field(Math.cos(a) * d, Math.sin(a) * d) < -0.02) d -= 0.04;
    const size = rad * (0.02 + 0.05 * hash(i, seed) ** 2), c = lo.clone().multiplyScalar(0.7 + 0.5 * hash(i, 3)).lerp(mist, 0.1 + far * 0.5);
    stones.push(at(new THREE.DodecahedronGeometry(1), c, [x + Math.cos(a) * d * rad, Y + size * 0.3, z + Math.sin(a) * d * rad], [i, a, i * 2], [size * 1.3, size * 0.8, size]));
  }
  return mergeGeometries([g, ...stones]);
};
// 風に削られた地層の柱。上は平らで高さ h。段ごとに太さ・ずれ・欠けが違う
const STRATA = ['#c4603f', '#d97f4e', '#a84a3c', '#eaa66a', '#c26846', '#b25c44'];
const strataAt = (y) => { const k = y * 2.1 + noise(y * 1.7, 3) * 1.5; return [Math.floor(k), k - Math.floor(k)]; };
const strataColor = (n) => C.set(STRATA[((n % STRATA.length) + STRATA.length) % STRATA.length]).clone();
const boulder = (x, y, z, s, seed) => at(new THREE.DodecahedronGeometry(1), strataColor(Math.floor(hash(seed, 7) * 6)).multiplyScalar(0.8 + 0.3 * hash(seed, 9)), [x, y, z], [hash(seed, 1) * 3, hash(seed, 2) * 3, hash(seed, 3) * 3], [s * (1 + 0.5 * hash(seed, 4)), s * (0.6 + 0.4 * hash(seed, 5)), s]);
const column = (x, z, h, rx, rz, seed) => {
  const ny = Math.max(8, Math.round(h * 9.5)), top0 = strataAt(h - 0.02)[0];
  const rad = (a, y) => {
    const [n, f] = strataAt(y + noise(Math.cos(a) * 1.5 + seed, Math.sin(a) * 1.5) * 0.16);
    const wide = n >= top0 ? 1.04 : 0.7 + 0.44 * hash(n, seed), groove = Math.sin(Math.PI * Math.min(1, f * 1.12)) ** 0.35;
    const chip = Math.max(0, noise(Math.cos(a) * 2.6 + n * 5.3, Math.sin(a) * 2.6 + seed) - 0.56) * (n >= top0 ? 0.35 : 0.85);
    const flute = 1 - 0.3 * Math.pow(Math.abs(noise(Math.cos(a) * 3.8 + n * 0.7 + seed, Math.sin(a) * 3.8) * 2 - 1), 1.3);
    return [wide * (0.9 + 0.1 * groove) * flute * (1 - chip) * (1.04 - 0.1 * y / h + 0.3 * Math.exp(-y * 2.2)), n, f];
  };
  const info = [], shift = (n, k) => n >= top0 ? 0 : (hash(n, seed + k) - 0.5) * 0.22;
  const g = shell(28, ny + 3, (a, u) => {
    const j = Math.round(u * (ny + 3)), y = Math.min(h, j / ny * h), top = j - ny;
    const [q, n, f] = rad(a, y), k = top <= 0 ? q : top === 1 ? q * 0.84 : top === 2 ? q * 0.45 : 0.02;
    info.push([n, f, y, a, top]);
    return [Math.cos(a) * k * rx + shift(n, 1) * rx, top <= 0 ? y : h + [0, 0.05, 0.11, 0.13][top] * (0.8 + 0.4 * noise(a * 3, seed)), Math.sin(a) * k * rz + shift(n, 2) * rz];
  });
  const col = new Float32Array(info.length * 3);
  info.forEach(([n, f, y, a, top], i) => {
    const c = strataColor(n).multiplyScalar((0.66 + 0.4 * ease(0, 0.6, f)) * (0.86 + 0.28 * noise(a * 6, y * 3)) * (0.8 + 0.2 * Math.min(1, y * 1.5)));
    const drip = ease(0.56, 0.74, noise(a * 9 + seed * 3, y * 0.7)), pale = ease(0.66, 0.8, noise(a * 13 - seed, y * 0.5 + 9));
    c.multiplyScalar(1 - 0.58 * drip * (0.4 + 0.6 * f)).lerp(C.set('#f3c79c'), 0.45 * pale * (1 - drip));
    if (top === 1) c.lerp(C.set('#e9ab72'), 0.45); else if (top > 1) c.set('#ecb97e').multiplyScalar(0.86 + 0.28 * noise(a * 5, top * 4));
    c.toArray(col, i * 3);
  });
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  const rocks = [flat];
  for (let i = 0; i < 5; i++) {
    const q = seed * 11 + i, a = FACE + (hash(q, 1) - 0.5) * 3.6, d = 1.12 + 0.35 * hash(q, 2), size = (0.11 + 0.2 * hash(q, 3) ** 2) * Math.min(1.2, Math.max(rx, rz));
    rocks.push(boulder(Math.cos(a) * d * rx, size * 0.25, Math.sin(a) * d * rz, size, q));
  }
  return mergeGeometries(rocks).applyMatrix4(place([x, Y - 0.02, z]));
};
// 高い床の側面。岩の柱と同じ地層で、割れ目と、くずれた縁を持つ。カメラから見える向きだけ作る
const cliffs = (lv) => {
  const faces = [], corner = new Map(), rocks = [];
  for (const w of lv.walls) {
    const { a, b, open, cell } = w;
    if (!['tower', 'station', 'fair'].includes(cell.mat)) continue;
    const d = a[1] > 5.5 ? 0.7 : a[1] > 2.4 ? 0.5 : 0.1, la = open ? Math.max(Y, a[1] - d) : w.a2[1], lb = open ? Math.max(Y, b[1] - d) : w.b2[1];
    if (Math.max(a[1] - la, b[1] - lb) < 0.3) continue;
    let nx = Math.sign(Math.abs(b[2] - a[2])), nz = 1 - nx;
    if (((a[0] + b[0]) / 2 - cell.x - 0.5) * nx + ((a[2] + b[2]) / 2 - cell.z - 0.5) * nz < 0) continue;
    faces.push({ a, b, la, lb, nx, nz });
    for (const p of [a, b]) { const k = p[0] + ',' + p[2], v = corner.get(k) || [0, 0]; v[0] ||= nx; v[1] ||= nz; corner.set(k, v); }
  }
  const out = faces.map(({ a, b, la, lb, nx, nz }, fi) => {
    const nu = 4, nv = Math.max(3, Math.ceil(Math.max(a[1] - la, b[1] - lb) * 6.5)), va = corner.get(a[0] + ',' + a[2]), vb = corner.get(b[0] + ',' + b[2]);
    const pos = [], col = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, x = mix(a[0], b[0], u), z = mix(a[2], b[2], u), hi = mix(a[1], b[1], u), lo = mix(la, lb, u), s = x + z;
      const ragged = j === 0 ? 0.04 + 0.22 * noise(s * 5.3, 2) : 0, y = mix(lo, hi - 0.012, v) - ragged;
      const [n, f] = strataAt(y - Y + noise(s * 1.5, y * 0.4) * 0.16);
      const block = Math.floor(s * 1.6 + hash(n, 1) * 4), crack = 1 - ease(0.015, 0.075, Math.abs(noise(s * 2.3 + n * 0.37, y * 0.8) - 0.5));
      const groove = Math.sin(Math.PI * Math.min(1, f * 1.12)) ** 0.35;
      const deep = j === nv ? 0.012 : Math.max(0.025, (0.04 + 0.21 * hash(n, block)) * groove + 0.02 - 0.09 * crack) * ease(0, 0.12, 1 - v);
      const dx = nx ? nx : mix(va[0] * (u === 0), vb[0], u === 1 ? 1 : 0), dz = nz ? nz : mix(va[1] * (u === 0), vb[1], u === 1 ? 1 : 0);
      pos.push(x + dx * deep, y, z + dz * deep);
      const c = strataColor(n).multiplyScalar((0.62 + 0.45 * ease(0, 0.6, f)) * (0.84 + 0.32 * noise(s * 6, y * 5)) * (0.72 + 0.28 * ease(0, 0.6, y - Y)));
      c.multiplyScalar(1 - 0.5 * crack).multiplyScalar(1 - 0.36 * ease(0.56, 0.74, noise(s * 7, y * 0.7)));
      const under = hi - y;
      if (under < 0.07 + 0.13 * noise(s * 8, 4)) c.set('#f0b278').multiplyScalar(0.85 + 0.3 * noise(s * 11, 1));
      else if (under < 0.24 + 0.1 * noise(s * 8, 4)) c.multiplyScalar(0.55);
      col.push(c.r, c.g, c.b);
    }
    const idx = [], flip = nz > 0 ? (b[0] > a[0]) : (b[2] < a[2]);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i, q = p + nu + 1; if (flip) idx.push(p, p + 1, q, p + 1, q + 1, q); else idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    const flat = g.toNonIndexed(); flat.computeVertexNormals();
    // 縁から欠けた石と、足もとに落ちた石
    const s = fi * 13 + 5, u = hash(s, 1), px = mix(a[0], b[0], u), pz = mix(a[2], b[2], u), top = mix(a[1], b[1], u), lo = mix(la, lb, u);
    rocks.push(boulder(px + nx * 0.14, top - 0.14 - 0.25 * hash(s, 2), pz + nz * 0.14, 0.05 + 0.06 * hash(s, 3), s));
    if (lo < Y + 0.2) rocks.push(boulder(px + nx * (0.3 + 0.25 * hash(s, 4)), Y + 0.02, pz + nz * (0.3 + 0.25 * hash(s, 4)), 0.08 + 0.12 * hash(s, 5), s + 1));
    return flat;
  });
  const o = new THREE.Mesh(mergeGeometries([...out, ...rocks]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
  o.receiveShadow = true; o.castShadow = false;
  return o;
};
const mounds = [];
// 不ぞろいな岸の小島。shore(a) は角 a での岸の出入り
const shore = (x, z, a) => 0.86 + 0.34 * noise(Math.cos(a) * 1.9 + x, Math.sin(a) * 1.9 + z) + 0.1 * noise(Math.cos(a) * 6 + z, Math.sin(a) * 6 + x);
const moundG = (x, z, rx, rz, h, c) => {
  mounds.push([x, z, rx, rz, h, c]);
  const base = new THREE.Color(c);
  const g = shell(26, 5, (a, u) => { const k = Math.cos(u * Math.PI / 2) * shore(x, z, a) + 0.001; return [Math.cos(a) * k * rx, h * Math.sin(u * Math.PI / 2) * (0.86 + 0.28 * noise(Math.cos(a) * k * 4 + x, Math.sin(a) * k * 4)), Math.sin(a) * k * rz]; });
  return paintBy(g, (px, py, pz) => base.clone().lerp(C.set('#fff6ee'), 1 - ease(0.02, h * 0.45, py)).multiplyScalar(0.9 + 0.22 * noise(px * 5, pz * 5 + py * 9))).applyMatrix4(place([x, Y - 0.03, z], [0, FACE, 0]));
};
// 縦のひだのある胴と丸い頭、ひだの山に並ぶとげ
const ribbed = (list, r, h, m4) => {
  const RIB = 9, lo = new THREE.Color('#1f6a48'), hi = new THREE.Color('#5fbe74');
  const g = shell(RIB * 4, 5, (a, u) => {
    const cap = u > 0.5 ? (u - 0.5) / 0.5 : 0, y = cap ? h + Math.sin(cap * Math.PI / 2) * r * 0.95 : u / 0.5 * h;
    const q = r * (cap ? Math.cos(cap * Math.PI / 2) + 0.02 : 0.93 + 0.14 * u) * (1 + 0.17 * (Math.pow(Math.abs(Math.cos(a * RIB / 2)), 0.6) - 0.55));
    return [Math.cos(a) * q, y, Math.sin(a) * q];
  });
  const col = [];
  for (let i = 0; i < g.attributes.position.count; i++) { const a = (i % (RIB * 4)) / (RIB * 4) * TAU, v = Math.pow(Math.abs(Math.cos(a * RIB / 2)), 1.4), y = g.attributes.position.getY(i); lo.clone().lerp(hi, v).multiplyScalar(0.82 + 0.3 * noise(y * 3, a * 2)).toArray(col, i * 3); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  list.push(g.toNonIndexed().applyMatrix4(m4));
  const thorns = [], needle = new THREE.ConeGeometry(0.014, 0.15, 3, 1, true), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < RIB; k++) for (let y = 0.14 + (k % 2) * 0.1; y < h; y += 0.3) for (const t of [y % 0.6 < 0.3 ? -0.5 : 0.5]) {
    const a = k / RIB * TAU, R = r * 1.1;
    d.set(Math.cos(a + t), 0.45, Math.sin(a + t)).normalize(); e.setFromQuaternion(q.setFromUnitVectors(up, d));
    thorns.push(at(needle, '#fff6d0', [Math.cos(a) * R + d.x * 0.05, y + d.y * 0.05, Math.sin(a) * R + d.z * 0.05], [e.x, e.y, e.z]).applyMatrix4(m4));
  }
  return thorns;
};
const bloomFlower = (list, p, s, c, m4) => {
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + ring * 0.45, lift = ring ? 0.8 : 0.28;
    list.push(at(new THREE.OctahedronGeometry(1), ring ? '#ffd0dc' : c, [p[0] + Math.cos(a) * s * (ring ? 0.45 : 0.8), p[1] + lift * s * 0.7, p[2] + Math.sin(a) * s * (ring ? 0.45 : 0.8)], [0, -a, lift], [s * 0.75, s * 0.18, s * 0.38]).applyMatrix4(m4));
  }
  list.push(at(ball(s * 0.36, 6, 4), '#ffd23f', [p[0], p[1] + s * 0.4, p[2]]).applyMatrix4(m4));
};
const cactus = (list, spines, x, y, z, s, a) => {
  const M4 = place([x, y, z], [0, a, 0], s).clone(), sub = (p, rz) => M4.clone().multiply(place(p, [0, 0, rz || 0]));
  const rib = (r, h, m4) => spines.push(...ribbed(list, r, h, m4));
  rib(0.3, 2.45, M4.clone()); rib(0.17, 0.42, sub([-0.18, 1.25, 0], Math.PI / 2)); rib(0.17, 0.62, sub([-0.64, 1.25, 0]));
  rib(0.16, 0.4, sub([0.18, 1.7, 0], -Math.PI / 2)); rib(0.16, 0.48, sub([0.6, 1.7, 0]));
  for (const [px, py, r] of [[-0.64, 1.25, 0.17], [0.6, 1.7, 0.16]]) list.push(at(ball(r, 8, 5), '#3a9460', [px, py, 0]).applyMatrix4(M4));
  bloomFlower(list, [0, 2.66, 0], 0.2, '#ff5f8a', M4); bloomFlower(list, [-0.64, 1.98, 0], 0.13, '#ffb23f', M4);
};
const crystal = (list, r, x, y, z, s, c) => {
  for (let i = 0; i < 4; i++) {
    const h = (i ? 0.5 + r() * 0.6 : 1.5) * s, w = (i ? 0.13 : 0.24) * s, a = r() * TAU, t = i ? 0.35 + r() * 0.3 : 0;
    const p = [x + Math.cos(a) * (i ? 0.28 * s : 0), y, z + Math.sin(a) * (i ? 0.28 * s : 0)], m = place(p, [Math.sin(a) * t, 0, -Math.cos(a) * t], 1).clone();
    list.push(at(pole(w, w * 1.15, h, 6), c[i % c.length], [0, h / 2, 0]).applyMatrix4(m), at(cone(w, w * 1.6, 6), '#ffffff', [0, h + w * 0.8, 0]).applyMatrix4(m));
  }
};
const reed = (list, r, x, z, c) => { for (let i = 0; i < 7; i++) { const h = 0.5 + r() * 0.9, px = x + (r() - 0.5) * 0.7, pz = z + (r() - 0.5) * 0.7; list.push(at(cone(0.04, h, 4), c, [px, Y + h / 2, pz], [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4])); if (i < 3) list.push(at(ball(0.07, 6, 5), '#8a4a2a', [px, Y + h, pz], [0, 0, 0], [0.8, 2, 0.8])); } };

// 機関車と客車。長さは x 方向、足もとが y=0。材質ごとに分けて積む
const parts = () => ({ lacquer: [], iron: [], brass: [], wood: [] });
const grime = (g, c, lo = 0.1, hi = 0.9) => { const base = new THREE.Color(c), dirt = new THREE.Color('#8a5a38'); return paintBy(g, (x, y, z) => base.clone().lerp(dirt, (1 - ease(lo, hi, y + (noise(x * 4, z * 4 + y * 3) - 0.5) * 0.5)) * 0.75).multiplyScalar(0.86 + 0.28 * noise(x * 7 + z * 3, y * 7))); };
const wheel = (p, x, z, R) => {
  const side = Math.sign(z);
  p.iron.push(at(new THREE.TorusGeometry(R, 0.075, 6, 20), '#4a3a36', [x, R, z]), at(pole(R * 0.24, R * 0.24, 0.16, 14), '#3a2e2e', [x, R, z], [Math.PI / 2, 0, 0]));
  p.iron.push(at(new THREE.TorusGeometry(R + 0.04, 0.03, 3, 20), '#c8c0bc', [x, R, z - side * 0.03]));
  for (let i = 0; i < 5; i++) p.lacquer.push(at(block(R * 1.9, 0.055, 0.05), '#b8362c', [x, R, z], [0, 0, i * Math.PI / 5]));
  p.brass.push(at(ball(R * 0.14, 10, 8), '#ffcf6a', [x, R, z + side * 0.1]));
};
const loco = (p, lamp) => {
  const BLACK = '#342c34', TEAL = '#1f6a66', GOLD = '#f0b850';
  const bands = (g, c) => grime(g, c, 0.4, 1.3);
  p.lacquer.push(bands(at(pole(0.74, 0.74, 2.6, 40), '#000000', [0.5, 1.2, 0], [0, 0, Math.PI / 2]), '#9a3a2c'));
  p.iron.push(at(pole(0.8, 0.8, 0.34, 40), BLACK, [1.93, 1.2, 0], [0, 0, Math.PI / 2]), at(ball(0.52, 16, 8), '#443a40', [2.08, 1.2, 0], [0, 0, 0], [0.34, 1, 1]), at(new THREE.TorusGeometry(0.55, 0.035, 4, 24), '#8a8084', [2.12, 1.2, 0], [0, Math.PI / 2, 0]));
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; p.iron.push(at(new THREE.OctahedronGeometry(0.035), '#c8bcb8', [2.11, 1.2 + Math.cos(a) * 0.72, Math.sin(a) * 0.72])); }
  for (const k of [-0.55, 0.1, 0.75, 1.4]) { p.brass.push(at(new THREE.TorusGeometry(0.75, 0.04, 4, 28), GOLD, [k, 1.2, 0], [0, Math.PI / 2, 0])); }
  for (const z of [-0.8, 0.8]) p.brass.push(at(pole(0.028, 0.028, 2.7, 8), GOLD, [0.55, 1.55, z], [0, 0, Math.PI / 2]), at(ball(0.06, 8, 6), GOLD, [1.9, 1.55, z]));
  // 運転台。板張りの壁と丸い屋根
  p.lacquer.push(bands(at(block(1.5, 0.8, 1.7), '#000000', [-1.45, 1.0, 0]), TEAL));
  for (let i = 0; i < 9; i++) for (const z of [-0.865, 0.865]) p.wood.push(at(block(0.155, 0.62, 0.05), i % 2 ? '#c8854a' : '#b06e38', [-2.11 + i * 0.165, 0.99, z]));
  for (const x of [-2.16, -1.45, -0.74]) for (const z of [-0.84, 0.84]) p.lacquer.push(at(block(0.1, 0.95, 0.1), TEAL, [x, 1.86, z]));
  p.lacquer.push(at(block(1.5, 0.95, 1.5), '#2a1c24', [-1.45, 1.8, 0]));
  p.lacquer.push(at(pole(1, 1, 1.85, 28), '#8a2f30', [-1.45, 2.27, 0], [0, 0, Math.PI / 2], [0.34, 1, 1.02]));
  p.brass.push(at(block(1.9, 0.05, 0.05), GOLD, [-1.45, 2.3, 1.02]), at(block(1.9, 0.05, 0.05), GOLD, [-1.45, 2.3, -1.02]));
  for (const x of [-1.8, -1.1]) for (const z of [-0.87, 0.87]) p.brass.push(at(new THREE.TorusGeometry(0.2, 0.03, 4, 16), GOLD, [x, 1.86, z]));
  p.iron.push(at(block(4.3, 0.22, 1.5), BLACK, [0, 0.62, 0]));
  p.lacquer.push(at(block(4.34, 0.07, 1.54), '#b8362c', [0, 0.53, 0]));
  p.iron.push(at(pole(0.26, 0.18, 0.75, 24), BLACK, [1.45, 2.22, 0]), at(pole(0.4, 0.27, 0.26, 24), '#4a4048', [1.45, 2.7, 0]));
  p.brass.push(at(new THREE.TorusGeometry(0.4, 0.05, 8, 28), GOLD, [1.45, 2.83, 0], [Math.PI / 2, 0, 0]), at(pole(0.27, 0.32, 0.22, 24), GOLD, [0.45, 1.96, 0]), at(ball(0.29, 14, 9), GOLD, [0.45, 2.07, 0], [0, 0, 0], [1, 0.85, 1]), at(ball(0.2, 12, 8), GOLD, [-0.3, 1.92, 0]), at(pole(0.05, 0.05, 0.3, 8), GOLD, [-0.3, 2.14, 0]));
  // 排障器は鉄の桟
  for (let i = -4; i <= 4; i++) p.iron.push(at(tube([[2.2, 0.72, i * 0.08], [2.55, 0.45, i * 0.13], [2.9, 0.1, i * 0.19]], 0.03, 8, 5), '#6a5a54', [0, 0, 0]));
  p.lacquer.push(at(tube([[2.9, 0.1, -0.78], [3.0, 0.1, 0], [2.9, 0.1, 0.78]], 0.05, 12, 6), '#b8362c', [0, 0, 0]));
  for (const z of [-0.85, 0.85]) {
    for (const x of [-1.35, -0.35, 0.65]) wheel(p, x, z, 0.46);
    wheel(p, 1.62, z, 0.27);
    p.iron.push(at(block(2.1, 0.09, 0.05), '#d8d0cc', [-0.35, 0.3, z * 1.17]), at(pole(0.19, 0.19, 0.55, 18), BLACK, [1.5, 0.66, z * 1.04], [0, 0, Math.PI / 2]), at(pole(0.05, 0.05, 0.8, 8), '#d8d0cc', [0.92, 0.52, z * 1.14], [0, 0, 1.3]));
    p.brass.push(at(new THREE.TorusGeometry(0.19, 0.03, 6, 20), GOLD, [1.79, 0.66, z * 1.04], [0, Math.PI / 2, 0]));
  }
  lamp.push(at(ball(0.17, 16, 12), glowC('#ffe9a0', 3), [2.3, 1.72, 0]));
  p.brass.push(at(pole(0.22, 0.22, 0.2, 20), GOLD, [2.18, 1.72, 0], [0, 0, Math.PI / 2]));
};
const wagon = (p, c, len = 3.6, old = 1) => {
  const base = new THREE.Color(c), rust = new THREE.Color('#7a3a1c');
  p.lacquer.push(at(block(len - 0.08, 1.2, 1.5), '#3a2430', [0, 1.05, 0]));
  const n = Math.round(len / 0.2);
  for (let i = 0; i < n; i++) for (const z of [-0.79, 0.79]) {
    const x = -len / 2 + (i + 0.5) * len / n;
    p.wood.push(paintBy(new THREE.BoxGeometry(len / n - 0.018, 1.22, 0.07, 1, 3, 1).applyMatrix4(place([x, 1.05, z])), (px, py) => base.clone().multiplyScalar(0.8 + 0.34 * hash(i, z > 0 ? 1 : 2)).lerp(rust, ease(0.42, 0.7, noise(px * 2.3 + z, py * 2.6)) * 0.85 + (1 - ease(0.5, 0.85, py)) * 0.5)));
  }
  p.iron.push(paintBy(new THREE.CylinderGeometry(0.85, 0.85, len + 0.14, 18, 7).applyMatrix4(place([0, 1.62, 0], [0, 0, Math.PI / 2], [0.45, 1, 1])), (x, y, z) => new THREE.Color(old < 1 ? '#7a3440' : '#5a3a40').lerp(rust, ease(0.4, 0.68, noise(x * 2, z * 3)) * old).multiplyScalar(0.9 + 0.2 * noise(x * 5, z * 6)).lerp(C.set('#e8c089'), ease(0.62, 0.74, noise(x * 1.4 + 9, z * 2)) * ease(1.85, 1.98, y) * old * old)));
  p.iron.push(at(block(len + 0.2, 0.14, 1.72), '#6a3a28', [0, 0.45, 0]), at(block(len + 0.04, 0.07, 1.68), '#7a4a34', [0, 1.68, 0]));
  for (let i = -1.5; i <= 1.5; i += 1) for (const z of [-0.84, 0.84]) {
    p.lacquer.push(at(block(0.52, 0.42, 0.03), '#1c1626', [i * len / 4, 1.28, z]));
    p.wood.push(at(block(0.66, 0.08, 0.09), '#f2d9a0', [i * len / 4, 1.02, z]), at(block(0.66, 0.07, 0.07), '#e0c088', [i * len / 4, 1.53, z]), at(block(0.04, 0.44, 0.05), '#e0c088', [i * len / 4, 1.28, z]));
  }
  for (const x of [-len / 2 + 0.55, len / 2 - 0.55]) for (const z of [-0.82, 0.82]) p.iron.push(at(new THREE.TorusGeometry(0.29, 0.08, 4, 12), '#5a3424', [x, 0.31, z]), at(block(0.55, 0.06, 0.04), '#6a4030', [x, 0.31, z], [0, 0, 0.8]), at(block(0.55, 0.06, 0.04), '#6a4030', [x, 0.31, z], [0, 0, -0.8]), at(pole(0.08, 0.08, 0.1), '#8a5a38', [x, 0.31, z], [Math.PI / 2, 0, 0]));
};
const placed = (parts, p, r, s) => { const m = place(p, r, s).clone(); return parts.map((g) => g.applyMatrix4(m)); };

export default {
  ground: Y, thick: 0.1, skirt: (w) => (w.a[1] > 5.5 ? 0.7 : w.a[1] > 2.4 ? 0.5 : 0.1), trim: null,
  dust: [0.12, 0.3, '#ffffff'],
  floor: { main: ['#ffffff', '#fbf9ff'], parlor: ['#ffffff', '#f6fbff'], station: ['#ffffff', '#fdf6ec'], fair: ['#ffffff', '#f4ece8'], tower: ['#ffffff', '#f8ece6'], court: ['#ffffff', '#fff4f0'], sweets: ['#ffffff', '#eef2ff'], cloud: ['#ffffff', '#f6f0ff'] },
  mat(name) { return floorMat(name === 'floor' ? 'main' : name); },
  side(name) { return once('side-' + name, () => phys({ color: SIDE[name] || SIDE.main, roughness: 0.6, side: THREE.DoubleSide })); },
  paint(s, u, v, p) {
    if (s.skin === 'tide') return u < 0.5 ? '#ffffff' : '#fff0f4';
    if (s.skin === 'milky') return C.setHSL(0.72 + 0.14 * Math.sin(u * 9 + v * 3), 0.7, 0.86).getStyle();
    if (s.skin === 'carroof') return Math.floor(u * 6) & 1 ? '#ffffff' : '#e8d6cc';
    return '#ffffff';
  },
  rail: { color: '#f4eef8', roughness: 0.35, clearcoat: 1 },
  // 手すりは塩の煉瓦積み。欠けと色むらをつけ、内側からほのかに透ける
  rails(list) {
    if (!list.length) return null;
    const unit = once('brick-g', () => {
      // 面取りした箱(44三角)。角をところどころ欠けさせる
      const pts = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
        const k = 0.5 * (1 - 0.34 * ease(0.45, 0.9, noise(x * 3.1 + z * 1.7 + 9, y * 4.3 - z * 2.9))), c = 0.085;
        pts.push(new THREE.Vector3(x * k, y * (k - c), z * (k - c)), new THREE.Vector3(x * (k - c), y * k, z * (k - c)), new THREE.Vector3(x * (k - c), y * (k - c), z * k));
      }
      const g = new ConvexGeometry(pts);
      { const P = g.attributes.position.array, N = g.attributes.normal.array, p = [], n = []; for (let i = 0; i < P.length; i += 9) if (N[i + 1] > -0.3) { p.push(...P.slice(i, i + 9)); n.push(...N.slice(i, i + 9)); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      return g;
    });
    const mat = once('brick-m', () => { const m = M.salt(); m.emissive = lin('#ffc8a0'); m.emissiveIntensity = 0.035; return m; });
    const cells = [], V3 = (a) => new THREE.Vector3(...a);
    for (const q of list) {
      const len = q.e[0] * 2, high = q.e[1] * 2 + 0.06, wide = q.e[2] * 2 + 0.05, rows = high > 0.3 ? 2 : 1, rh = high / rows;
      for (let j = 0; j < rows; j++) {
        const n = Math.max(1, Math.round(len / 0.5)), step = len / n;
        for (let i = 0; i <= (j % 2 ? n : n - 1); i++) {
          const a = Math.max(0, (i - (j % 2) * 0.5) * step), b = Math.min(len, (i + 1 - (j % 2) * 0.5) * step);
          if (b - a > 0.05) cells.push({ q, at: (a + b) / 2 - q.e[0], y: -q.e[1] - 0.02 + (j + 0.5) * rh, size: [b - a - 0.022, rh - 0.018, wide * (j ? 1.08 : 1)], top: j === rows - 1 });
        }
      }
    }
    const m = new THREE.InstancedMesh(unit, mat, cells.length), M4 = new THREE.Matrix4(), r = rng(8);
    cells.forEach((c, i) => {
      const { q } = c, u = V3(q.u), v = V3(q.v), w = V3(q.w), pos = V3(q.c).addScaledVector(u, c.at).addScaledVector(v, c.y);
      const sz = [c.size[0], c.size[1] * (c.top ? 0.9 + r() * 0.24 : 1), c.size[2] * (0.92 + r() * 0.16)];
      M4.makeBasis(u.multiplyScalar(sz[0]), v.multiplyScalar(sz[1]), w.multiplyScalar(sz[2])).setPosition(pos); m.setMatrixAt(i, M4);
      const night = pos.x > 91, warm = pos.x > 64 && !night;
      m.setColorAt(i, C.set(night ? ['#8fa4e8', '#b4c8ff', '#7486d0'][i % 3] : warm ? ['#ffd0c0', '#ffe4d0', '#f2b4b4'][i % 3] : ['#ffffff', '#f6e4ea', '#dfe8fa', '#fff2e2'][Math.floor(r() * 4)]).multiplyScalar((c.top ? 0.8 : 0.62) + r() * 0.1));
    });
    m.receiveShadow = true;
    return m;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#6f97d0'); q.addColorStop(0.5, '#e8c2cc'); q.addColorStop(1, '#cfe0f4'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  crumble(c) {
    const o = new THREE.Mesh(once('crust-g', () => { const g = block(0.94, 0.14, 0.94); return g; }), once('crust-m', () => phys({ map: saltTex('crust', '#ffe6c8', '#c8744a', '#f7c9a0', 1, 1), roughness: 0.5 })));
    o.position.y = 0; const g = new THREE.Group(); o.position.y = 0.105; g.add(o); o.castShadow = o.receiveShadow = true; return g;
  },
  check(c, i, { anim }) {
    const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: '#888' }), post = once('post-m', () => phys({ color: '#8a5a48', roughness: 0.6 }));
    for (const [x, z] of [[c.x + 0.25, c.z + 0.25], [c.x + c.w - 0.25, c.z + 0.25], [c.x + 0.25, c.z + c.d - 0.25]]) {
      const p = new THREE.Mesh(once('post-g', () => pole(0.05, 0.07, 0.7)), post); p.position.set(x, c.h + 0.35, z); p.castShadow = true;
      const b = new THREE.Mesh(once('lamp-g', () => ball(0.14, 12, 9)), lamp); b.position.set(x, c.h + 0.8, z); g.add(p, b);
    }
    anim.push((t, w) => { if (w.checkIndex >= i) lamp.color.setRGB(3.2, 1.7, 0.5); else lamp.color.setScalar(0.55 + 0.2 * Math.sin(t * 3)); });
    return g;
  },
  float(f, { anim }) {
    // 塩の間欠泉。湯気の玉が輪になって昇る
    const g = new THREE.Group(), N = 30, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 v; void main() { float d = length(v); if (d > 1.) discard; float rim = smoothstep(.72, .93, d) * (1. - smoothstep(.93, 1., d)); float hi = 1. - smoothstep(.08, .2, length(v - vec2(-.38, .42))); gl_FragColor = vec4(.93, 1., 1., rim * .7 + hi * .85 + .04); }' }), N), bub = new THREE.Object3D(), r = rng(77), seed = Array.from({ length: N }, () => [r(), r() * TAU, r()]);
    const cx = f.x + f.w / 2, cz = f.z + f.d / 2, low = f.y1 + 0.1, H = f.y0 - low;
    fx(m); m.frustumCulled = false; g.add(m);
    for (let k = 0; k < 3; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55 + k * 0.6, 0.09, 6, 36), new THREE.MeshBasicMaterial({ color: glowC('#bffcff', 1.3 - k * 0.3) })); ring.rotation.x = Math.PI / 2; ring.position.set(cx, Y + 0.03, cz); fx(ring); g.add(ring); }
    anim.push((t) => {
      seed.forEach(([p, a, s], i) => { const k = (p + t * (0.32 + s * 0.2)) % 1, R = 0.3 + 1.3 * k * s, q = (0.04 + 0.12 * s) * Math.sin(Math.PI * Math.min(0.95, k + 0.05)); bub.position.set(cx + Math.cos(a + k * 3) * R, low + k * H * 0.95, cz + Math.sin(a + k * 3) * R); bub.lookAt(bub.position.x + 1, bub.position.y + 0.98, bub.position.z + 1); bub.scale.setScalar(q); bub.updateMatrix(); m.setMatrixAt(i, bub.matrix); });
      m.instanceMatrix.needsUpdate = true;
    });
    return g;
  },
  mover(m, { anim }) {
    const g = new THREE.Group(), solidMesh = (parts, mat) => { const o = new THREE.Mesh(mergeGeometries(parts), mat || M.paint()); o.castShadow = o.receiveShadow = true; return o; }, r = rng(Math.floor((m.x ?? m.a[0]) * 13 + 7));
    if (m.skin === 'crystal') {
      const p = []; crystal(p, r, 0, 0, 0, 0.9, ['#ffc6d8', '#cfe8ff', '#e6d4ff']); const o = solidMesh(p); g.add(o); g.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - (m.hit || -9); o.scale.setScalar(a < 0.6 ? 1 + Math.sin(a * 30) * 0.16 * (1 - a / 0.6) : 1); });
    } else if (m.skin === 'cactus') {
      const p = []; cactus(p, p, 0, 0, 0, 0.62, -FACE); const o = solidMesh(p); g.add(o); g.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - (m.hit || -9); o.rotation.z = a < 0.8 ? Math.sin(a * 24) * 0.3 * (1 - a / 0.8) : Math.sin(t * 1.6 + m.x) * 0.03; });
    } else if (m.skin === 'weed') {
      const p = []; for (let i = 0; i < 22; i++) p.push(at(new THREE.TorusGeometry(0.22 + r() * 0.2, 0.022, 4, 14), i % 3 ? '#8a5a2c' : '#c89452', [(r() - 0.5) * 0.12, (r() - 0.5) * 0.12, 0], [r() * 3, r() * 3, r() * 3]));
      const o = solidMesh(p); g.add(o); anim.push(() => { g.position.set(m.px, m.py + 0.46, m.pz); o.rotation.z = -m.px / 0.45; });
    } else if (m.skin === 'trolley') {
      const p = [at(block(1.9, 0.16, 1.9), '#c98a4a', [0, -0.09, 0]), at(block(1.96, 0.08, 1.96), '#5a3a30', [0, -0.2, 0])];
      for (let i = -3; i <= 3; i++) p.push(at(block(0.03, 0.012, 1.86), '#7a4a2a', [i * 0.27, -0.006, 0]));
      for (const x of [-0.65, 0.65]) for (const z of [-1, 1]) p.push(at(new THREE.TorusGeometry(0.26, 0.07, 6, 16), '#3a2b30', [x, -0.2, z * 1.02]), at(pole(0.07, 0.07, 0.06), '#e3a94a', [x, -0.2, z * 1.05], [Math.PI / 2, 0, 0]));
      p.push(at(block(0.16, 0.9, 0.16), '#3a2b30', [0, 0.4, -1.12])); g.add(solidMesh(p));
      const arm = solidMesh([at(block(1.7, 0.1, 0.12), '#d9432f', [0, 0, 0]), at(pole(0.06, 0.06, 0.4), '#f2d9a0', [-0.82, 0, 0], [Math.PI / 2, 0, 0]), at(pole(0.06, 0.06, 0.4), '#f2d9a0', [0.82, 0, 0], [Math.PI / 2, 0, 0])]); arm.position.set(0, 0.88, -1.12); g.add(arm);
      for (const z of [-0.93]) { const w = solidMesh([0, 1, 2, 3].map((i) => at(block(0.34, 0.3, 0.08), '#2f6a6a', [-0.68 + i * 0.45, 0.14, z]))); g.add(w); }
      anim.push(() => { g.position.set(m.px, m.py, m.pz); arm.rotation.z = Math.sin(m.px * 2.6) * 0.34; });
    } else if (m.skin === 'comet') {
      // 面ごとに明るさを変えた結晶の星。上はほぼ平ら
      const pos = [], col = [], tip = (i) => { const a = i / 10 * TAU + Math.PI / 2, R = i & 1 ? 0.74 : 1.62; return [Math.cos(a) * R, i & 1 ? 0.02 : -0.04, Math.sin(a) * R]; };
      const tri = (pts, cs) => { pts.forEach((p, i) => { pos.push(...p); C.set(cs[i][0]).multiplyScalar(cs[i][1]).toArray(col, col.length); }); };
      for (let i = 0; i < 10; i++) {
        const a = tip(i), b = tip(i + 1), k = i & 1, mid = [(a[0] + b[0]) * 0.27, 0.06, (a[2] + b[2]) * 0.27], top = [0, 0.07, 0], low = [0, -0.55, 0];
        const lite = k ? 1.25 : 0.72;
        tri([top, mid, a], [['#fff8d8', 1.7], ['#ffd860', lite], [k ? '#ffb030' : '#ff8a70', 1]]);
        tri([top, b, mid], [['#fff8d8', 1.7], [k ? '#ff8a70' : '#ffb030', 1], ['#ffd860', lite]]);
        tri([mid, b, a], [['#ffd860', lite], ['#ffc048', 0.9], ['#ffc048', 0.9]]);
        tri([a, b, low], [['#ff9a3a', 0.8], ['#ff9a3a', 0.8], [k ? '#8a3aa0' : '#c85a90', 0.8]]);
      }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      sg.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: pos.length }, (_, i) => +(i % 3 === 1)), 3));
      const s = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); s.position.y = 0.002; g.add(s);
      const edge = new THREE.CurvePath(); for (let i = 0; i < 10; i++) edge.add(new THREE.LineCurve3(new THREE.Vector3(...tip(i)), new THREE.Vector3(...tip(i + 1))));
      const line = new THREE.Mesh(new THREE.TubeGeometry(edge, 200, 0.035, 5), new THREE.MeshBasicMaterial({ color: glowC('#fff4c0', 2.2) })); line.position.y = 0.007; g.add(line);
      for (let i = 0; i < 10; i += 2) { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: glowC('#bff4ff', 2.4) })), p = tip(i); gem.position.set(p[0], p[1] + 0.02, p[2]); g.add(gem); }
      const aura = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: dotTex(), color: '#ffb850', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); aura.rotation.x = -Math.PI / 2; aura.position.y = -0.6; fx(aura); g.add(aura);
            const N = 70, trail = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#fff' }), N); trail.frustumCulled = false; fx(trail);
      for (let i = 0; i < N; i++) trail.setColorAt(i, glowC(['#fff2b0', '#9fdcff', '#ffb0e0'][i % 3], 2.4));
      const T = new THREE.Group(); T.add(trail); const seed = Array.from({ length: N }, () => [r(), (r() - 0.5) * 2, (r() - 0.5) * 2]);
      const all = new THREE.Group(); all.add(g, T);
      anim.push((t) => {
        g.position.set(m.px, m.py, m.pz); g.rotation.y = Math.sin(t * 0.8) * 0.06;
        const moving = m.s > 0 && m.s < 1;
        seed.forEach(([p, a, b], i) => { const k = (p + t * 0.6) % 1, L = moving ? 5.5 : 1.6; trail.setMatrixAt(i, place([m.px - k * L * 0.8 + a * (0.3 + k), m.py - 0.35 - k * L * 0.55 + b * 0.25, m.pz + k * L * 0.55 + a * 0.5], [t + i, t * 2, 0], 0.1 * (1 - k) * (0.5 + Math.abs(b)) + 0.012)); });
        trail.instanceMatrix.needsUpdate = true;
      });
      return all;
    } else return null;
    return g;
  },
  goal(G, { anim }) {
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const gold = new THREE.MeshBasicMaterial({ color: glowC('#ffe9a0', 2.4) });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 60), gold); ring.rotation.x = Math.PI / 2; ring.position.set(cx, G.h + 0.04, cz); g.add(ring);
    const stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), gold, 16); stars.frustumCulled = false; g.add(stars);
    anim.push((t) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.7; stars.setMatrixAt(i, place([cx + Math.cos(a) * 1.25, G.h + 0.5 + 0.35 * Math.sin(t * 2 + i), cz + Math.sin(a) * 1.25], [0, t * 2 + i, 0], 1)); } stars.instanceMatrix.needsUpdate = true; });
    const moon = new THREE.Shape(); moon.absarc(0, 0, 2.1, Math.PI * 0.28, Math.PI * 1.72, false); moon.absarc(0.95, 0, 1.75, Math.PI * 1.61, Math.PI * 0.39, true);
    const mm = new THREE.Mesh(new THREE.ExtrudeGeometry(moon, { depth: 0.3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 40 }), new THREE.MeshBasicMaterial({ color: glowC('#ffffff', 1.1), map: (() => {
      const tex = canvasTex(512, (g, s) => {
        const q = rng(31), px = s / 4.4, at2 = (x, y) => [s / 2 + x * px, s / 2 - y * px];
        g.fillStyle = '#ffeaae'; g.fillRect(0, 0, s, s);
        const soft = (x, y, R, c, a) => { const [u, v] = at2(x, y), o = g.createRadialGradient(u, v, 0, u, v, R * px); o.addColorStop(0, `rgba(${c},${a})`); o.addColorStop(0.7, `rgba(${c},${a * 0.6})`); o.addColorStop(1, `rgba(${c},0)`); g.fillStyle = o; g.beginPath(); g.arc(u, v, R * px, 0, TAU); g.fill(); };
        soft(0.95, 0, 2.5, '196,120,70', 0.75);
        for (let i = 0; i < 46; i++) soft((q() - 0.7) * 3.2, (q() - 0.5) * 4, 0.12 + q() * 0.4, '190,140,90', 0.3);
        for (let i = 0; i < 90; i++) { const a = Math.PI * (0.3 + q() * 1.4), d = 1.05 + q() * 0.95, R = 0.04 + q() * q() * 0.16, [u, v] = at2(Math.cos(a) * d, Math.sin(a) * d); g.fillStyle = 'rgba(178,128,86,.4)'; g.beginPath(); g.arc(u, v, R * px, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,252,226,.85)'; g.lineWidth = R * px * 0.3; g.beginPath(); g.arc(u, v, R * px, -0.3, Math.PI * 0.85); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,236,.95)'; g.lineWidth = 0.16 * px; g.beginPath(); g.arc(s / 2, s / 2, 2.1 * px, 0, TAU); g.stroke();
      });
      tex.repeat.set(1 / 4.4, 1 / 4.4); tex.offset.set(0.5, 0.5); return tex;
    })() }));
    mm.position.set(cx - 2.6, G.h + 2.4, cz - 2.6); mm.quaternion.copy(FACING); mm.rotateZ(0.5); g.add(mm);
    anim.push((t) => { mm.position.y = G.h + 2.4 + Math.sin(t) * 0.15; });
    return g;
  },

  build({ lv, world, group, fixed, anim }) {
    const r = rng(2024), P = Z(), L = Z(), R = Z(), T = parts(), thorns = [], DECO = Z();
    this.group = group;
    mounds.length = 0;
    group.add(cliffs(lv));
    const floors = [...[...lv.cells.values()].map((c) => [c.x + 0.5, c.z + 0.5]), ...lv.sheets.flatMap((s) => s.pts.filter((_, n) => n % 2 === 0).map((p) => [p[0], p[2]]))];
    const clear = (x, z, gap) => floors.every(([a, b]) => Math.hypot(a - x, b - z) > gap);
    // 道の奥（画面の上）へ d だけ離す
    const back = (x, z, d) => [x - d * 0.71, z - d * 0.71];

    // 遠くの山。道すじの奥に連ね、手前の床を隠す所には置かない
    const hides = (x, z, h) => floors.some(([a, b]) => { const near = (x + z - a - b) * 0.707, off = Math.abs((x - z) - (a - b)) * 0.707; return near > 0 && near < h * 1.6 + 1 && off < h + 0.6; });
    const range = (zone, pts, c0, c1, d = 11) => pts.forEach(([x, z]) => { for (let i = 0; i < 3; i++) { const deep = r(), [a, b] = back(x + (r() - 0.5) * 7, z + (r() - 0.5) * 7, d + deep * 4), h = 1.6 + r() * 3; const front = floors.some(([fx, fz]) => { const near = (a + b - fx - fz) * 0.707; return near > 0 && near < 17 && Math.abs((a - b) - (fx - fz)) * 0.707 < 9; }), hh = front ? h * 0.55 : h; if (!front && clear(a, b, hh * 0.9 + 1.5) && !hides(a, b, hh)) R[zone].push(mountain(r, a, b, hh, h * (1 + r() * 0.5) * (front ? 0.8 : 1), c0, c1, AIR[zone].haze, deep * 0.42, zone ? 21 : 29)); } });
    range(0, [[2, 2], [8, 2], [14, 2]], '#7a74b0', '#ffe4ea');
    range(1, [[21, 1], [27, 0], [33, 0], [36, -2]], '#4a7ab8', '#ffffff');
    range(2, [[34, 8], [34, 17], [34, 26], [40, 31], [46, 31]], '#a8603f', '#ffdcb0');
    range(3, [[52, 27], [60, 25], [65, 31]], '#2a6874', '#ffe6c8', 12);
    range(4, [[64, 40], [84, 49], [89, 49]], '#572a60', '#ffa468', 12);
    range(5, [[95, 50], [101, 52], [104, 46]], '#10163a', '#4a5a9a');

    // 1 朝もや。塩の棚田、杭、葦
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) {
      const x = -1.6 + i * 1.3 - k * 0.3, z = -1.2 - k * 1.2 - r() * 0.4, h = 3.6 - i * 0.55 - k * 0.1;
      if (h > 0.2) { P[0].push(at(pole(0.95, 1.05, h, 11), ['#ffffff', '#f6e3ea', '#e4e8fa'][(i + k) % 3], [x, Y + h / 2, z]), at(new THREE.TorusGeometry(0.93, 0.07, 5, 18), '#ffffff', [x, Y + h, z], [Math.PI / 2, 0, 0]), at(new THREE.CircleGeometry(0.88, 18), '#8fd0e8', [x, Y + h + 0.03, z], [-Math.PI / 2, 0, 0])); }
    }
    for (let i = 0; i < 9; i++) { const x = 6 + i * 1.5, z = 5.2 + (i % 2) * 0.3, h = 0.7 + r() * 0.5; P[0].push(at(pole(0.11, 0.13, h), '#9a6a5a', [x, Y + h / 2, z]), at(ball(0.14, 8, 6), '#ffffff', [x, Y + h, z], null, [1, 0.6, 1])); }
    for (const [x, z] of [[1, 6], [3, 7.5], [13, -2.2], [17, 6], [18.5, -1.5], [9, -2.4]]) reed(P[0], r, x, z, '#a8b070');
    for (const [x, z, rx] of [[12, -4, 2.2], [3, 9, 1.4], [20, 8, 1.6]]) P[0].push(moundG(x, z, rx, rx * 0.6, 0.35, '#fff3f6'));

    // 2 塩の山の列と結晶の柱
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = 19 + i * 2.3 - j * 0.5, z = -5.2 - j * 2.1; if (clear(x, z, 1.4)) { const h = 0.75 + r() * 0.35; P[1].push(at(cone(0.75, h, 14), '#ffffff', [x, Y + h / 2, z]), at(pole(0.8, 0.92, 0.1, 14), '#c4d8f0', [x, Y + 0.04, z])); } }
    for (const [x, z, s] of [[18.4, 7.2, 1.5], [24, 8, 1.1], [29.5, -3.5, 2.2], [31, -2, 1.3], [37.8, -1.5, 1.9], [38, 2.5, 1.1], [29, 7.5, 1]]) if (clear(x, z, 0.9)) crystal(P[1], r, x, Y, z, s, ['#ffd0e0', '#c8e8ff', '#e2d2ff']);
    for (const [x, z] of [[21, -1], [24, 2], [25, -3]]) { for (const [a, b, w, d] of [[1, 0.05, 2, 0.1], [1, 1.95, 2, 0.1], [0.05, 1, 0.1, 2], [1.95, 1, 0.1, 2]]) P[1].push(at(block(w, 0.07, d), '#35c8c8', [x + a, Y + 0.02, z + b])); P[1].push(at(new THREE.CircleGeometry(0.62, 20), '#1f8fb4', [x + 1, Y - 0.005, z + 1], [-Math.PI / 2, 0, 0]), at(new THREE.TorusGeometry(0.66, 0.05, 5, 24), '#bff6ff', [x + 1, Y + 0.01, z + 1], [Math.PI / 2, 0, 0])); }

    // 3 眠る列車。砂の丘、線路、給水塔、電柱
    const rails = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), a = Math.atan2(-dz, dx), nx = -dz / l, nz = dx / l; for (const e of [-0.62, 0.62]) P[2].push(at(block(l, 0.07, 0.09), '#5a3a34', [(x0 + x1) / 2 + nx * e, Y + 0.09, (z0 + z1) / 2 + nz * e], [0, a, 0])); for (let k = 0.2; k < l; k += 0.55) P[2].push(at(block(0.2, 0.06, 1.7), '#8a5a3a', [x0 + dx * k / l, Y + 0.035, z0 + dz * k / l], [0, a, 0])); };
    rails(37.2, 33, 46.8, 33); rails(30.2, 3, 30.2, 30);
    const engine = parts(), lampG = []; loco(engine, lampG);
    const stow = (w, p, rot, k) => { for (const m in w) T[m].push(...placed(w[m], p, rot, k)); };
    stow(engine, [30.2, Y - 0.12, 10.5], [0, -Math.PI / 2, 0], 1);
    const wake = new THREE.Mesh(mergeGeometries(placed(lampG, [30.2, Y - 0.12, 10.5], [0, -Math.PI / 2, 0], 1)), new THREE.MeshBasicMaterial({ vertexColors: true })); wake.visible = false; group.add(wake);
    for (const [z, c, tilt] of [[18, '#2f7a78', 0.1], [22.4, '#c65a3c', -0.06], [27, '#d9a03e', 0.16]]) { const w = parts(); wagon(w, c, 3.6, 0.45); stow(w, [30.1, Y - 0.2, z], [tilt, -Math.PI / 2, 0], 1); P[2].push(moundG(29.3, z + 0.9, 1.5, 0.9, 0.4, '#e8bd82')); }
    for (const [x, z, a] of [[39.4, 7, 0.5], [39.8, 16, -0.3], [39, 25, 0.2]]) if (clear(x, z, 1.6)) { const w = parts(); wagon(w, '#8a4a38', 2.8); stow(w, [x, Y - 0.75, z], [0.25, a - Math.PI / 2, 0.1], 0.85); P[2].push(moundG(x, z, 2, 1.3, 0.45, '#dcae72')); }
    for (const [x, z, rx] of [[29, 5, 1.6], [28.6, 14, 2], [27.5, 30, 1.8], [38, 11, 1.2], [39, 21, 1.6], [31, 38, 2.2], [43, 37, 1.8], [42, 28.5, 1.4]]) if (clear(x, z, rx * 0.5)) P[2].push(moundG(x, z, rx, rx * 0.65, 0.55, '#e8bd82'));
    for (const c of [[26.5, 14.5], [26.5, 16], [28, 14.5], [28, 16]]) P[2].push(at(pole(0.07, 0.09, 3.2), '#6a4034', [c[0], Y + 1.6, c[1]]));
    P[2].push(at(pole(1.15, 1.15, 1.5, 14), '#a86a44', [27.25, Y + 3.8, 15.25]), at(cone(1.35, 0.8, 14), '#5a3038', [27.25, Y + 4.95, 15.25]), at(new THREE.TorusGeometry(1.17, 0.05, 5, 24), '#e3a94a', [27.25, Y + 3.5, 15.25], [Math.PI / 2, 0, 0]), at(new THREE.TorusGeometry(1.17, 0.05, 5, 24), '#e3a94a', [27.25, Y + 4.2, 15.25], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 6; i++) { const x = 27.6, z = 2.5 + i * 6.4; P[2].push(at(pole(0.06, 0.08, 2.6), '#6a4034', [x, Y + 1.3, z]), at(block(0.9, 0.08, 0.08), '#6a4034', [x, Y + 2.5, z])); if (i) P[2].push(at(tube([[x - 0.4, Y + 2.55, z - 6.4], [x - 0.4, Y + 2.2, z - 3.2], [x - 0.4, Y + 2.55, z]], 0.012, 10, 3), '#4a3030', [0, 0, 0])); }

    // 4 サボテンの島。赤い岩の台と、大きなサボテン
    const rock = (x, z, h, rx, rz) => R[3].push(column(x, z, h + 0.02, rx, rz, x * 0.37 + z));
    rock(53, 28, 3.84, 2.3, 3.2); rock(57, 27.5, 3.84, 2.1, 2.7); rock(52, 24, 4.6, 1.5, 1.5); rock(48.5, 25.5, 3, 1.3, 1.3); rock(58.5, 22.5, 2.4, 1.4, 1.4); rock(61, 33.5, 0.7, 1.1, 1.1); rock(70.2, 33, 1.5, 1.2, 1.2); rock(69, 26.5, 2.8, 1.5, 1.5);
    for (const [x, y, z, s] of [[51.6, 6, 23.6, 1.05], [55.4, 6, 23.8, 0.9], [59.4, 4.4, 22.8, 0.8], [48.5, 5, 25.5, 0.85], [58.5, 4.4, 33.8, 0.55], [69, 4.8, 26.5, 1], [70.2, 3.5, 33, 0.9], [48, 2, 37.5, 1], [61, 2.7, 33.5, 0.7], [55, 2, 37.5, 0.75], [44, 2, 27, 1.3]]) cactus(P[3], thorns, x, y, z, s, -FACE + (r() - 0.5));
    for (const [x, z] of [[47.5, 36.4], [50, 37.5], [57, 34.5], [70, 37], [62, 24], [46, 25]]) P[3].push(moundG(x, z, 1.3, 0.9, 0.4, '#e89a60'), at(ball(0.28, 16, 10), '#c4603f', [x + 0.4, Y + 0.25, z - 0.2], [0.3, 1, 0.2], [1.2, 0.7, 0.9]));
    for (let s = 0; s < 5; s++) { const [x, , z] = [[62, 0, 27.6], [65, 0, 29.9], [65.9, 0, 33.2], [66, 0, 36], [60, 0, 27.6]][s], h = [3.2, 2.2, 1.2, 0.3, 3.9][s]; P[3].push(at(pole(0.1, 0.16, h, 7), '#fff2cf', [x, Y + h / 2, z])); }

    // 5 夕焼け。帆の舟と葦
    const boat = (x, z, a, c) => { const hull = at(ball(1, 14, 8), '#7a2f4a', [x, Y + 0.06, z], [0, a, 0], [1.1, 0.26, 0.42]); P[4].push(hull, at(pole(0.035, 0.035, 2), '#5a2a3a', [x, Y + 1.1, z]), ); const sh = new THREE.Shape(); sh.moveTo(0.04, 0.45); sh.lineTo(1.05, 0.55); sh.lineTo(0.04, 2.05); P[4].push(at(new THREE.ShapeGeometry(sh), c, [x, Y, z], [0, FACE, 0])); };
    boat(68.5, 46.5, 0.4, '#ffd08a'); boat(63.5, 47, -0.3, '#ff9a6a'); boat(88, 44.5, 0.8, '#ffe0b0'); boat(82, 60.5, 0.2, '#ff8a80');
    for (const [x, z] of [[63, 41], [70, 41], [63, 51], [69, 55], [76, 57], [86, 58], [89.5, 56], [77.5, 45], [84, 45]]) reed(P[4], r, x, z, '#d8808a');
    for (const [x, z] of [[73, 47], [80, 44], [86.5, 46]]) if (clear(x, z, 1)) crystal(P[4], r, x, Y, z, 1.2, ['#ff9ab0', '#ffc890', '#d890d8']);
    // 6 夜。細い月と、遠くの灯は置かない（星のある所だけを道にする）
    const cres = new THREE.Shape(); cres.absarc(0, 0, 1.1, Math.PI * 0.3, Math.PI * 1.7, false); cres.absarc(0.52, 0, 0.9, Math.PI * 1.6, Math.PI * 0.4, true);
    L[5].push(at(new THREE.ShapeGeometry(cres, 30), glowC('#dfe8ff', 1.5), [92.5, Y + 3.4, 43], [0, FACE, 0.4]));

    // 7 天の川。帯の星くずと、眼下に映る湖のほうの川
    for (let i = 0; i < 700; i++) { const u = r(), x = 110 + u * 18 + (r() - 0.5) * 5, z = 46 - u * 20 + (r() - 0.5) * 7, y = 6 + u * 6 - 1 - r() * 2.5; if (clear(x, z, 1.4)) L[6].push(at(new THREE.OctahedronGeometry(0.03 + r() * r() * 0.12), glowC(['#ffffff', '#bfa0ff', '#8fdcff', '#ffc0e8'][i % 4], 1.4 + r() * 2), [x, y, z])); }

    // 小島のふち、石、草
    for (const [x, z, rx, rz, h, c] of mounds) {
      const zone = x < 19 && z < 12 || (x < 24 && z < 10) ? 0 : x < 46 && z < 45 ? 2 : 3, e = [Math.SQRT1_2, -Math.SQRT1_2];
      // 島の形は画面の向きに合わせた楕円なので、(u, v) を世界の座標へ直す
      const on = (u, v) => [x + u * rx * e[0] + v * rz * Math.SQRT1_2, z + u * rx * e[1] + v * rz * Math.SQRT1_2];
      // 岸に結晶の帯
      const at2 = (a, k) => on(Math.cos(a) * k * shore(x, z, a), -Math.sin(a) * k * shore(x, z, a));
      const bg = shell(44, 3, (a, u) => { const j = Math.round(u * 3), k = [1.12 + 0.1 * noise(a * 5, x) + 0.06 * noise(a * 19, z), 1.08, 1.02, 0.9][j], [px, pz] = at2(a, k); return [px, Y + [0.001, 0.022, 0.058, 0.028][j] * (j === 2 ? 0.6 + noise(a * 14, z) : 1), pz]; });
      P[zone].push(paintBy(bg, (px, py, pz) => py < Y + 0.01 ? C.set('#c4b8c4').multiplyScalar(0.85 + 0.3 * noise(px * 9, pz * 9)) : C.set(py > Y + 0.04 ? '#fbf8ff' : '#d8d0e4').lerp(new THREE.Color('#e8c49c'), ease(0.55, 0.8, noise(px * 3 + 9, pz * 3))).multiplyScalar(0.62 + 0.42 * noise(px * 13, pz * 13))));
      for (let i = 0; i < 26; i++) { const a = r() * TAU, [px, pz] = at2(a, 0.98 + r() * 0.26), s = 0.025 + r() * r() * 0.11; DECO[zone].push(at(new THREE.OctahedronGeometry(1), ['#ffffff', '#ffeef4', '#e2f4ff'][i % 3], [px, Y + s * 0.6, pz], [r(), r() * 3, r()], [s * 0.7, s * 1.3, s * 0.7])); }
      for (let i = 0; i < 16; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * 0.75, [px, pz] = on(Math.cos(a) * d, Math.sin(a) * d), py = Y - 0.04 + h * Math.sqrt(1 - d * d);
        if (i < 6) { const s = 0.06 + r() * r() * 0.2; DECO[zone].push(at(ball(1, 8, 5), ['#c87858', '#f6dcc0', '#8a5a58'][i % 3], [px, py + s * 0.3, pz], [r() * 0.6, r() * 3, r() * 0.6], [s * 1.3, s * 0.75, s])); }
        else if (i < 13) for (let k = 0; k < 7; k++) { const hh = 0.24 + r() * 0.34, b = r() * TAU, lean = 0.2 + r() * 0.6; DECO[zone].push(at(new THREE.ConeGeometry(0.022, hh, 3, 1, true), (zone ? ['#c8ac48', '#7a9a50', '#a8b058'] : ['#8aa870', '#b8c088', '#6a9478'])[k % 3], [px + Math.cos(b) * Math.sin(lean) * hh / 2, py + Math.cos(lean) * hh / 2, pz + Math.sin(b) * Math.sin(lean) * hh / 2], [Math.sin(b) * lean, 0, -Math.cos(b) * lean])); }
        else bloomFlower(DECO[zone], [px, py + 0.04, pz], 0.07, ['#ff6a8a', '#ff9a4a'][i & 1], new THREE.Matrix4());
      }
    }

    // 景色と、その映り
    const below = new THREE.Group(); below.scale.y = -1; below.position.y = Y * 2; group.add(below);
    for (const [lists, mat, cast, glow] of [[P, M.paint(), true], [R, M.stone(), false], [L, M.glow(), false, true], ...Object.entries(T).map(([k, v]) => [[v], M[k](), k === 'lacquer'])]) for (const list of lists) {
      if (!list.length) continue;
      const g = mergeGeometries(list); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, mat); o.castShadow = cast && (lists !== P || lists.indexOf(list) === 2); o.receiveShadow = !glow; group.add(o); g.computeBoundingBox(); const near = [o], bb = g.boundingBox; anim.push((t, w) => { const d = Math.hypot(Math.max(bb.min.x - w.ball.x, 0, w.ball.x - bb.max.x), Math.max(bb.min.z - w.ball.z, 0, w.ball.z - bb.max.z)); for (const m of near) m.visible = d < 30; });
      if (mat !== M.brass() && mat !== M.wood()) { const q = new THREE.Mesh(g, glow ? M.mirrorGlow() : M.mirror()); q.castShadow = false; below.add(q); near.push(q); }
    }

    group.add(new THREE.Mesh(mergeGeometries(thorns), M.paint()));
    for (const list of DECO) if (list.length) { const g = mergeGeometries(list); g.computeBoundingSphere(); const o = new THREE.Mesh(g, M.paint()); o.receiveShadow = true; group.add(o); }

    // 水。深い所の面が空を映し、水面の面がさざ波と浅瀬の塩を重ねる
    const air = {};
    for (const c of AIR_C) air[c] = { value: new THREE.Color(AIR[0][c]) };
    for (const c of AIR_N) air[c] = { value: AIR[0][c] || 0 };
    const lake = (frag, geo, y, more) => {
      const uniforms = { ...air, uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() } };
      uniforms.uT = air.uT ||= { value: 0 };
      const o = fx(new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: LAKE_VERT, fragmentShader: frag, ...more })));
      o.position.y = y; o.frustumCulled = false; group.add(o);
      o.onBeforeRender = (_r, _s, camera) => { uniforms.uCam.value.setFromMatrixPosition(camera.matrixWorld); group.worldToLocal(uniforms.uCam.value); uniforms.uOff.value.copy(o.position); };
      return o;
    };
    const flat = (n) => new THREE.PlaneGeometry(n, n).rotateX(-Math.PI / 2);
    this.bed = lake(LAKE_FRAG, flat(220), Y - 26);
    const skin = lake(SKIN_FRAG, flat(110), Y - 0.015, { transparent: true, depthWrite: false }); skin.renderOrder = -3;

    // 道の縁取り
    const edges = lv.walls.filter((w) => w.open && w.cell.mat !== 'crumble');
    const rim = new THREE.InstancedMesh(block(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), edges.length);
    edges.forEach((w, i) => { const { a, b, cell } = w, d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length(); O.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.012, (a[2] + b[2]) / 2); O.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()); O.scale.set(n, 0.045, 0.075); O.updateMatrix(); rim.setMatrixAt(i, O.matrix); rim.setColorAt(i, RIM[cell.mat] || RIM.floor); });
    rim.frustumCulled = false; group.add(rim);
    const lines = lv.sheets.flatMap((s) => [0, 1].map((v) => paintBy(tube(Array.from({ length: 49 }, (_, i) => { const p = s.at(i / 48, v); return [p[0], p[1] + 0.03, p[2]]; }), 0.05, 96, 5), () => RIM[s.mat] || RIM.floor)));
    group.add(new THREE.Mesh(mergeGeometries(lines), M.glow()));
    // 高い所の下には柱を立てて、水に映す
    const piers = [];
    for (const s of lv.sheets) if (s.skin === 'slide' || s.skin === 'carroof') for (let i = 1; i < 6; i++) { const p = s.at(i / 6, 0.5), h = p[1] - Y - 0.14; if (h > 0.3) piers.push(at(pole(0.12, 0.17, h), '#fff2cf', [p[0], Y + h / 2, p[2]])); }
    for (let i = 1; i < 4; i++) for (const z of [0.3, 3.7]) { const x = 4 + i * 2.2, h = 3 - (x - 4) / 3 - 0.05; if (h > 0.2) piers.push(at(pole(0.14, 0.2, h), '#f2e6ee', [x, Y + h / 2, z])); }
    for (const [x, z] of [[0.4, 3.6], [3.6, 3.6], [3.6, 0.4], [0.5, 0.5]]) piers.push(at(pole(0.3, 0.42, 2.9, 9), '#f2e6ee', [x, Y + 1.45, z]));
    for (const [x, z] of [[123.4, 27.4], [127.6, 27.4], [127.6, 31.6]]) piers.push(at(new THREE.OctahedronGeometry(0.4), '#8a6ad8', [x, 11.2, z]));
    const pg = mergeGeometries(piers); group.add(new THREE.Mesh(pg, M.paint())); below.add(new THREE.Mesh(pg, M.mirror()));

    // 玉の映り。帯の色は本物の玉に合わせる
    const twin = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 20), std({ roughness: 0.2, emissive: lin('#ffffff'), emissiveIntensity: 0.04 }));
    { const g = twin.geometry, A = g.attributes.position, col = new Float32Array(A.count * 3); for (let i = 0; i < A.count; i++) C.set(Math.abs(A.getY(i)) < 0.07 ? '#fff3d6' : '#e8364f').toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    group.add(twin); this.twin = twin;

    // 波紋。玉が水の上を進むと輪が残る
    const N = 26, rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), N), born = Array.from({ length: N }, () => ({ t: -9, x: 0, y: 0, z: 0 }));
    fx(rings); rings.frustumCulled = false; rings.renderOrder = 3; group.add(rings);
    for (let i = 0; i < N; i++) rings.setColorAt(i, C.setScalar(0));
    let next = 0, lx = 0, lz = 0;
    anim.push((t, w) => {
      const b = w.ball, wet = !b.dead && b.ground && Math.abs(b.y - 0.3 - Y) < 0.25;
      if (wet && Math.hypot(b.x - lx, b.z - lz) > 0.85) { born[next] = { t: w.t, x: b.x, y: b.y - 0.29, z: b.z }; next = (next + 1) % N; lx = b.x; lz = b.z; }
      born.forEach((q, i) => { const a = w.t - q.t, live = a >= 0 && a < 1.6, s = live ? 0.3 + a * 1.1 : 0; rings.setMatrixAt(i, place([q.x, q.y, q.z], [-Math.PI / 2, 0, 0], [s, s, 1])); rings.setColorAt(i, C.setScalar(live ? 0.34 * (1 - a / 1.6) ** 2 : 0)); });
      rings.instanceMatrix.needsUpdate = rings.instanceColor.needsUpdate = true;
    });

    // 夜の道の星。玉が近づくと順に灯り、灯ったままになる
    const pts = [];
    for (const c of lv.cells.values()) if (c.mat === 'sweets') if (r() < 0.55) pts.push([c.x + 0.15 + r() * 0.7, c.h[0] + 0.02, c.z + 0.15 + r() * 0.7]);
    const stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#fff' }), pts.length), lit = new Float32Array(pts.length), size = pts.map(() => 0.024 + r() * r() * 0.07);
    stars.frustumCulled = false; fx(stars); group.add(stars);
    anim.push((t, w) => {
      const b = w.ball;
      pts.forEach((p, i) => {
        if (w.t < 0.3) lit[i] = 0;
        if (Math.hypot(p[0] - b.x, p[2] - b.z) < 4.6) lit[i] = Math.min(1, lit[i] + 0.05);
        const tw = 0.75 + 0.25 * Math.sin(t * 4 + i);
        stars.setMatrixAt(i, place(p, [0, FACE, 0], size[i] * (0.7 + 0.9 * lit[i]) * tw));
        stars.setColorAt(i, C.setRGB(0.5 + lit[i] * 2.2, 0.8 + lit[i] * 2, 1.1 + lit[i] * 1.8));
      });
      stars.instanceMatrix.needsUpdate = stars.instanceColor.needsUpdate = true;
    });

    // フラミンゴ。近づくと一斉に飛び立ち、水にも映る
    const bird = (() => {
      const PINK = '#ff86a4', PALE = '#ffc2d0', DEEP = '#e24a72';
      const body = shell(14, 8, (a, u) => { const t = u * 2 - 1, q = Math.sqrt(Math.max(0, 1 - t * t)); return [t * 0.34, 0.68 + t * 0.03 - Math.sin(a) * q * 0.17 * (1 - 0.2 * t), Math.cos(a) * q * 0.19]; });
      const p = [paintBy(body, (x, y) => C.set(PINK).lerp(new THREE.Color(PALE), ease(0.66, 0.54, y)))];
      // 背と尾に重なる羽
      for (let row = 0; row < 4; row++) for (let i = -2; i <= 2; i++) { const x = 0.08 - row * 0.12 - Math.abs(i) * 0.02, a = i * 0.42; p.push(at(new THREE.OctahedronGeometry(1, 1), [PALE, PINK, '#ff6e92', DEEP][row], [x, 0.69 + Math.cos(a) * 0.165 * (1 - row * 0.07) + row * 0.004, Math.sin(a) * 0.185 * (1 - row * 0.13)], [a, 0, 0.12 + row * 0.06], [0.13 + row * 0.012, 0.014, 0.045])); }
      // S 字の首は根元が太い
      const neck = new THREE.CatmullRomCurve3([[0.24, 0.68, 0], [0.43, 0.74, 0], [0.47, 0.9, 0], [0.36, 1.04, 0], [0.38, 1.18, 0], [0.49, 1.23, 0]].map((v) => new THREE.Vector3(...v)));
      const tg = new THREE.TubeGeometry(neck, 22, 1, 7), A = tg.attributes.position;
      for (let j = 0; j <= 22; j++) { const c = neck.getPointAt(j / 22), q = 0.072 - 0.04 * Math.min(1, j / 11); for (let i = 0; i <= 7; i++) { const k = j * 8 + i; A.setXYZ(k, c.x + (A.getX(k) - c.x) * q, c.y + (A.getY(k) - c.y) * q, c.z + (A.getZ(k) - c.z) * q); } }
      p.push(at(tg, PINK, [0, 0, 0]));
      p.push(at(ball(0.065, 8, 6), PALE, [0.51, 1.225, 0], [0, 0, -0.2], [1.2, 0.95, 0.9]));
      for (const z of [-0.052, 0.052]) p.push(at(ball(0.014, 6, 4), '#2a1420', [0.53, 1.245, z]));
      p.push(at(tube([[0.55, 1.22, 0], [0.63, 1.2, 0], [0.665, 1.14, 0]], 0.026, 8, 6), '#ffe4c8', [0, 0, 0]), at(cone(0.028, 0.09, 6), '#2a1a26', [0.678, 1.1, 0], [0, 0, -2.85]));
      // 細い脚。片方は膝を曲げて立つ
      const leg = (pts) => p.push(at(tube(pts, 0.022, 6, 4), '#d8486c', [0, 0, 0]), at(ball(0.026, 5, 4), '#d85474', pts[1]));
      leg([[0.02, 0.56, 0.06], [-0.04, 0.3, 0.065], [0.02, 0, 0.065]]);
      leg([[-0.03, 0.56, -0.06], [-0.19, 0.36, -0.065], [0.0, 0.3, -0.02]]);
      for (const a of [-0.5, 0, 0.5]) p.push(at(cone(0.012, 0.11, 4), '#d85474', [0.02 + Math.cos(a) * 0.05, 0.012, 0.065 + Math.sin(a) * 0.05], [0, -a, -Math.PI / 2]));
      return mergeGeometries(p);
    })();
    // 翼は風切り羽を一枚ずつ並べる
    const wing = (() => {
      const p = [];
      for (let i = 0; i < 7; i++) {
        const k = i / 6, sh = new THREE.Shape(), len = 0.38 + 0.34 * Math.sin(k * 2.2 + 0.5);
        sh.moveTo(-0.045, 0); sh.quadraticCurveTo(-0.07, len * 0.75, -0.02, len); sh.quadraticCurveTo(0.06, len * 0.7, 0.045, 0);
        p.push(paintBy(new THREE.ShapeGeometry(sh, 5).rotateX(Math.PI / 2).rotateY(-0.25 + k * 0.55).translate(0.14 - k * 0.34, i * 0.004, 0), (x, y, z) => C.set('#ff98b0').lerp(new THREE.Color(z > len * 0.82 ? '#4a1830' : '#e0426a'), ease(len * 0.25, len * 0.9, z))));
      }
      return mergeGeometries(p);
    })();
    const flock = [[8, 6.3], [9.2, 7], [10.4, 6], [11.5, 7.4], [12.8, 6.2], [13.8, 7], [15, 5.6], [16.3, 6.6], [10, 8.4], [13, 8.6], [15.6, -1.6], [17, -2.4], [6.5, -1.8], [11, -1.6]].map(([x, z]) => ({ x, z, a: r() * 1.2 - 0.4 + Math.PI * 0.75, go: -1, s: 0.8 + r() * 0.35 }));
    const birds = new THREE.InstancedMesh(bird, M.paint(), flock.length), wings = new THREE.InstancedMesh(wing, M.paint(), flock.length * 2);
    for (const m of [birds, wings]) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(11, 5, 3), 24); m.castShadow = true; group.add(m); const q = new THREE.InstancedMesh(m.geometry, M.mirror(), m.count); q.instanceMatrix = m.instanceMatrix; q.boundingSphere = m.boundingSphere; below.add(q); anim.push((t, w) => { m.visible = q.visible = w.ball.x < 27; }); }
    const M4 = new THREE.Matrix4(), W4 = new THREE.Matrix4();
    anim.push((t, w) => {
      const b = w.ball;
      flock.forEach((f, i) => {
        if (w.t < 0.3) f.go = -1;
        if (f.go < 0 && Math.hypot(f.x - b.x, f.z - b.z) < 6.2 && w.t > 0.4) f.go = w.t + (i % 5) * 0.12;
        const k = f.go < 0 ? 0 : Math.max(0, w.t - f.go), up = Math.min(5.5, k * k * 1.4), p = [f.x - k * 1.6 * Math.cos(i), Y + up, f.z - k * 1.9];
        M4.copy(place(p, [0, f.a, 0], f.s * (k > 6 ? 0 : 1))); birds.setMatrixAt(i, M4);
        const flap = k ? Math.sin(t * 13 + i) * 0.8 : -1.45;
        for (const s of [0, 1]) wings.setMatrixAt(i * 2 + s, W4.copy(M4).multiply(place([0, 0.68, s ? -0.1 : 0.1], [s ? flap : -flap, 0, 0], [k ? 1 : 0.7, 1, (s ? -1 : 1) * (k ? 1.3 : 0.55)])));
      });
      birds.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
    });


    // 朝もや
    const mist = new THREE.MeshBasicMaterial({ map: dotTex(), color: '#ffe8ee', transparent: true, opacity: 0.5, depthWrite: false });
    const puffs = [[3, 8], [9, -3], [14, 9], [18, -4], [-2, 4], [7, 9], [20, 7]].map(([x, z]) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(7, 2), mist)); o.quaternion.copy(FACING); o.position.set(x, Y + 0.5, z); group.add(o); return o; });
    anim.push((t) => puffs.forEach((o, i) => { o.position.x += Math.sin(t * 0.3 + i) * 0.004; }));

    // 機関車が目を覚ます。灯りがともり、煙が上がる
    const NS = 26, NV = 22, smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshBasicMaterial({ color: '#fff4e8', map: dotTex(), transparent: true, depthWrite: false }), NS + NV);
    fx(smoke); smoke.frustumCulled = false; group.add(smoke); let woke = -1;
    const puff = (i, p, s) => smoke.setMatrixAt(i, place(p, null, s).compose(O.position, FACING, O.scale));
    anim.push((t, w) => {
      if (w.t < 0.3) woke = -1;
      if (woke < 0 && Math.hypot(w.ball.x - 32, w.ball.z - 11) < 6.5 && w.ball.z > 5) { woke = w.t; w.emit('gust', 0, { skin: 'loco' }); }
      wake.visible = woke >= 0;
      for (let i = 0; i < NS; i++) { const k = (i / NS + t * 0.22) % 1, on = woke < 0 ? (i % 5 === 0 ? 0.6 : 0) : w.t - woke > k * 2 ? 1 : 0; puff(i, [30.2 - k * 2.2 + Math.sin(i * 3) * 0.2, Y + 2.8 + k * 3.4, 11.95 - k * 1.2], on * (0.3 + k * 0.6 * (1 - k * k))); }
      // 車輪のわきから漏れる蒸気
      for (let i = 0; i < NV; i++) { const k = (i / NV + t * 0.5) % 1, side = i & 1 ? 1 : -1; puff(NS + i, [30.2 + side * (0.95 + k * 0.9), Y + 0.45 + k * 0.5, 12 - k * 0.5 + Math.sin(i * 7) * 0.3], Math.sin(Math.PI * k) * (woke < 0 ? 0.2 : 0.55)); }
      smoke.instanceMatrix.needsUpdate = true;
    });

    // 水面のきらめき。玉のまわり 36 マス四方をくり返して敷く
    const gm = new THREE.MeshBasicMaterial({ color: '#fff', map: dotTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const NG = 240, glints = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), gm, NG)), gs = Array.from({ length: NG }, () => [r() * 36, r() * 36, r() * TAU, 0.6 + r() * 1.6]);
    glints.frustumCulled = false; glints.renderOrder = -1; group.add(glints);
    const wrap = (v, c) => c - 18 + (((v - c + 18) % 36) + 36) % 36;
    anim.push((t, w) => {
      const b = w.ball;
      gs.forEach(([x, z, p, l], i) => { const k = Math.max(0, Math.sin(t * 1.7 + p)) ** 3; glints.setMatrixAt(i, place([wrap(x, b.x), Y - 0.008, wrap(z, b.z)], null, l * k * 0.2).compose(O.position, FACING, O.scale)); });
      glints.instanceMatrix.needsUpdate = true;
    });

    // 夜の湖の灯籠。道より低く、道と違う色と形にする。大小の群れで流し、光の帯を水面に落とす
    const flocks = [[89, 58, 1.9, 4], [97, 61.5, 1.2, 2], [106, 56, 2.2, 5], [88.5, 47, 0.9, 6], [101, 46.5, 1.5, 2], [111, 45, 1.1, 4], [95, 66, 2.4, 1], [119, 47, 1.7, 3], [130, 36, 1.3, 5], [115, 33, 2, 2], [122, 28, 0.8, 4]];
    const lamps = flocks.flatMap(([x, z, big, n]) => [[x, z, big], ...Array.from({ length: n }, () => { const a = r() * TAU, d = 1 + r() * 2.6; return [x + Math.cos(a) * d, z + Math.sin(a) * d, 0.4 + r() * r() * 0.8]; })]).filter(([x, z]) => clear(x, z, 0.9));
    const belly = (u) => 0.13 + 0.13 * Math.sin(Math.PI * (0.08 + u * 0.84));
    const skinG = shell(10, 6, (a, u) => [Math.cos(a) * belly(u), 0.09 + u * 0.46, Math.sin(a) * belly(u)]), lc = new THREE.Color();
    const paper = mergeGeometries([
      paintBy(skinG, (x, y, z) => { const u = (y - 0.09) / 0.46, rib = Math.abs(Math.sin(Math.atan2(z, x) * 5)) ** 0.3; return lc.set('#ff5a2a').lerp(new THREE.Color('#ffd27a'), Math.sin(Math.PI * u) ** 2).multiplyScalar((0.72 + 1.15 * Math.sin(Math.PI * (u * 0.8 + 0.05)) ** 3) * (0.9 + 0.1 * rib)); }),
      ...[0.18, 0.5, 0.82].map((u) => at(new THREE.TorusGeometry(belly(u) + 0.004, 0.006, 3, 10), '#a8402a', [0, 0.09 + u * 0.46, 0], [Math.PI / 2, 0, 0])),
      at(pole(0.14, 0.15, 0.06, 10), '#4a1c28', [0, 0.57, 0]), at(pole(0.17, 0.15, 0.07, 10), '#4a1c28', [0, 0.065, 0]), at(pole(0.3, 0.32, 0.04, 12), '#5a2a30', [0, 0.02, 0])]);
    const lm = fx(new THREE.InstancedMesh(paper, M.glow(), lamps.length)), lq = new THREE.InstancedMesh(paper, M.mirrorGlow(), lamps.length);
    lq.instanceMatrix = lm.instanceMatrix; lm.frustumCulled = lq.frustumCulled = false; group.add(lm); below.add(lq);
    const beam = canvasTex(128, (g, s) => {
      const q = rng(9); g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
      for (let y = 4; y < s - 4; y += 4 + q() * 3) { const u = y / s, half = s * (0.14 + 0.22 * q()) * (1 - u * 0.5), x = s / 2 + (q() - 0.5) * s * 0.2 * u, o = g.createLinearGradient(x - half, 0, x + half, 0); o.addColorStop(0, 'rgba(255,170,80,0)'); o.addColorStop(0.5, `rgba(255,185,95,${(1 - u) ** 1.3})`); o.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = o; g.fillRect(x - half, y, half * 2, 2.4); }
    });
    const trail = new THREE.MeshBasicMaterial({ map: beam, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const lb = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), trail, lamps.length)); lb.frustumCulled = false; lb.renderOrder = -1; group.add(lb);
    const halo2 = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotTex(), color: '#ff9440', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), lamps.length)); halo2.frustumCulled = false; group.add(halo2);
    anim.push((t, w) => {
      lamps.forEach(([x, z, k], i) => {
        const px = x + Math.sin(t * 0.3 + i) * 0.3, pz = z + Math.cos(t * 0.23 + i * 2) * 0.3, len = k * (2.3 + 0.35 * Math.sin(t * 2 + i)), d = len / 2 + 0.25 * k;
        lm.setMatrixAt(i, place([px, Y + Math.sin(t * 1.3 + i) * 0.03, pz], [0, i * 1.3 + t * 0.1, 0], k));
        lb.setMatrixAt(i, place([px + d * Math.SQRT1_2, Y - 0.003, pz + d * Math.SQRT1_2], [-Math.PI / 2, 0, FACE], [k * 0.95, len, 1]));
      });
      lamps.forEach(([x, z, k], i) => { const px = x + Math.sin(t * 0.3 + i) * 0.3, pz = z + Math.cos(t * 0.23 + i * 2) * 0.3; halo2.setMatrixAt(i, place([px, Y + 0.34 * k, pz], null, k * 1.5).compose(O.position, FACING, O.scale)); });
      lm.instanceMatrix.needsUpdate = lb.instanceMatrix.needsUpdate = halo2.instanceMatrix.needsUpdate = true;
      for (const o of [lm, lq, lb, halo2]) o.visible = w.ball.x > 74;
    });

    // 湖に映る満天の星。水面の下の空なので、水平線を作らず画面いっぱいに敷き、玉より遅く流れる
    const vault = canvasTex(1024, (g, s) => {
      const q = rng(41), cx = (u) => s * (1.0 - 0.86 * u + Math.sin(u * 7) * 0.035);
      // 透明な地に薄い色を重ねると四角いむらが出るので、黒で塗ってから加算する
      g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter';
      const haze = (x, y, R, c, a) => { const o = g.createRadialGradient(x, y, 0, x, y, R); o.addColorStop(0, `rgba(${c},${a})`); o.addColorStop(1, `rgba(${c},0)`); g.fillStyle = o; g.fillRect(x - R, y - R, R * 2, R * 2); };
      const dot = (x, y, R, c, a) => { g.fillStyle = `rgba(${c},${a})`; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
      const tint = ['150,110,255', '60,140,255', '230,120,230', '120,200,255'];
      for (let i = 0; i < 70; i++) haze(q() * s, q() * s, 50 + q() * 130, tint[i % 2], 0.04);
      for (let i = 0; i < 520; i++) { const u = q(); haze(cx(u) + (q() - 0.5) * s * 0.2, u * s, 14 + q() * 54, tint[i % 4], 0.085); }
      for (let i = 0; i < 200; i++) { const u = q(); haze(cx(u) + (q() - 0.5) * s * 0.07, u * s, 8 + q() * 26, '255,236,220', 0.1); }
      for (let i = 0; i < 5200; i++) { const u = q(); dot(cx(u) + (q() - 0.5) * (q() + 0.08) * s * 0.34, u * s, 0.5 + q() * q() * 1.7, '235,240,255', 0.3 + q() * 0.6); }
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 150; i++) { const u = q(); haze(cx(u) + s * 0.012 * Math.sin(u * 23) + (q() - 0.5) * 22, u * s, 6 + q() * 20, '0,0,8', 0.3); }
      g.globalCompositeOperation = 'lighter';
      // 画面の上のほうを渡る、淡いもう一本の帯
      for (let i = 0; i < 300; i++) { const u = q(), x = cx(u) - s * 0.27 + (q() - 0.5) * s * 0.14; haze(x, u * s, 12 + q() * 40, tint[i % 4], 0.055); for (let k = 0; k < 7; k++) dot(x + (q() - 0.5) * s * 0.08, u * s + (q() - 0.5) * 40, 0.5 + q() * q() * 1.6, '225,235,255', 0.3 + q() * 0.6); }
      for (let i = 0; i < 3800; i++) dot(q() * s, q() * s, 0.5 + q() * q() * 1.5, ['255,255,255', '180,210,255', '255,222,190'][i % 3], 0.25 + q() * 0.6);
    });
    const additive = (map) => new THREE.MeshBasicMaterial({ map, color: '#000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const vm = additive(vault), dome = fx(new THREE.Mesh(new THREE.PlaneGeometry(52, 52), vm));
    dome.rotation.set(-Math.PI / 2, 0, -FACE); dome.renderOrder = -1; group.add(dome);
    const spike = canvasTex(64, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.globalCompositeOperation = 'lighter';
      const o = g.createRadialGradient(32, 32, 0, 32, 32, 14); o.addColorStop(0, '#fff'); o.addColorStop(0.3, '#888'); o.addColorStop(1, '#000'); g.fillStyle = o; g.fillRect(0, 0, 64, 64);
      for (const [w, h] of [[62, 2], [2, 62]]) { const l = g.createRadialGradient(32, 32, 0, 32, 32, 31); l.addColorStop(0, '#ccc'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(32 - w / 2, 32 - h / 2, w, h); }
    });
    // 深さの違う星。深いほど遅れて見えて、宙に浮いて感じる
    const BOX = 30, sky = [[1000, dotTex(), 0.05, 0.13], [70, spike, 0.3, 0.55]].map(([n, map, lo, more], k) => {
      const m = additive(map), o = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, n)); o.frustumCulled = false; o.renderOrder = -1; group.add(o);
      const list = Array.from({ length: n }, () => [r() * BOX, r() * BOX, 0.2 + r() * 5, lo + r() * r() * more, r() * TAU]);
      for (let i = 0; i < n; i++) o.setColorAt(i, C.set(['#ffffff', '#a8c8ff', '#ffe2c0', '#c8a8ff', '#90f0ff'][i % 5]));
      return { o, m, list, twinkle: k ? 0.35 : 0.2 };
    });
    const wrapBox = (v, c) => c - BOX / 2 + (((v - c + BOX / 2) % BOX) + BOX) % BOX;
    this.sky = (t, b, k) => {
      const on = k > 0.01;
      dome.visible = on; vm.color.setScalar(k);
      dome.position.set(b.x - (b.x - 104) * 0.12, Y - 0.011, b.z - (b.z - 46) * 0.12);
      for (const { o, m, list, twinkle } of sky) {
        o.visible = on; if (!on) continue;
        m.color.setScalar(k);
        // 下の星ほど画面の奥(玉の側)へ寄せ、同じ速さでは流れないようにする
        list.forEach(([x, z, d, size, p], i) => { const f = d * 0.09, size2 = size * (1 - twinkle + twinkle * Math.sin(t * (1.2 + (i % 7) * 0.3) + p)); o.setMatrixAt(i, place([wrapBox(x + b.x * f, b.x), Y - d, wrapBox(z + b.z * f, b.z)], null, size2).compose(O.position, FACING, O.scale)); });
        o.instanceMatrix.needsUpdate = true;
      }
    };

    // ゴールの大団円。ゴールで止まった画面に合わせて、水面の上へ画面の座標で描く
    // toWater: 玉がゴールに入るときの画面(1100x673)の一点を、水面の座標にする
    const toWater = (() => {
      const eye = new THREE.Vector3(1, 0.98, 1).normalize(), right = new THREE.Vector3(1, 0, -1).normalize(), up = new THREE.Vector3().crossVectors(eye, right);
      const at0 = new THREE.Vector3(125.6, 12.2, 35.1), cam = at0.clone().addScaledVector(eye, 25), v = new THREE.Vector3(), k = Math.tan(Math.PI / 12) / 336.5;
      return (px, py, y = Y) => { v.copy(eye).negate().addScaledVector(right, (px - 553) * k).addScaledVector(up, (288 - py) * k); const d = (y - cam.y) / v.y; return [cam.x + v.x * d, y, cam.z + v.z * d]; };
    })();
    const fin = new THREE.Group(); fin.visible = false; group.add(fin);
    const lay = (o, order = -1) => { fx(o); o.frustumCulled = false; o.renderOrder = order; fin.add(o); return o; };
    const [ox, , oz] = toWater(553, 250), SPAN = 76;
    const heaven = canvasTex(2048, (g, s) => {
      const q = rng(77), px = s / SPAN;
      const uv = ([x, , z]) => [s / 2 + ((x - ox) - (z - oz)) * Math.SQRT1_2 * px, s / 2 + ((x - ox) + (z - oz)) * Math.SQRT1_2 * px];
      const onScreen = (a, b) => uv(toWater(a, b));
      g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter';
      const haze = ([x, y], R, c, a) => { const o = g.createRadialGradient(x, y, 0, x, y, R); o.addColorStop(0, `rgba(${c},${a})`); o.addColorStop(1, `rgba(${c},0)`); g.fillStyle = o; g.fillRect(x - R, y - R, R * 2, R * 2); };
      const dot = ([x, y], R, c, a) => { g.fillStyle = `rgba(${c},${a})`; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
      // 天の川。手前の湖から三日月の下を通って画面の上へ抜ける（画面の座標の折れ線、幅）
      const way = [[-140, 760, 190], [170, 590, 165], [390, 455, 135], [500, 300, 105], [565, 160, 90], [670, 60, 85], [820, -50, 100]];
      const along = (u) => { const i = Math.min(way.length - 2, u * (way.length - 1) | 0), f = u * (way.length - 1) - i, a = way[i], b = way[i + 1]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; };
      const near = (spread) => { const [x, y, w] = along(q()), d = (q() - 0.5) * (q() + spread) * w * 2; return onScreen(x + d * 0.6, y + d * 0.8); };
      const tint = ['140,100,255', '60,130,255', '225,120,230', '110,200,255'];
      for (let i = 0; i < 900; i++) haze(near(0.3), 30 + q() * 90, tint[i % 4], 0.05);
      for (let i = 0; i < 420; i++) haze(near(0), 14 + q() * 40, '255,232,222', 0.042);
      for (let i = 0; i < 9000; i++) dot(near(0.08), 0.6 + q() * q() * 2.6, ['235,240,255', '200,220,255', '255,228,200'][i % 3], 0.35 + q() * 0.6);
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 260; i++) { const [x, y, w] = along(q()); haze(onScreen(x + Math.sin(y * 0.03) * w * 0.12 + (q() - 0.5) * 34, y + (q() - 0.5) * 40), 6 + q() * 16, '4,0,20', 0.13); }
      g.globalCompositeOperation = 'lighter';
      // 空いちめんの星。画面の上半分ほど多く
      for (let i = 0; i < 7000; i++) dot(onScreen(q() * 1400 - 150, q() * q() * 760 - 60), 0.6 + q() * q() * 2, ['255,255,255', '180,210,255', '255,222,190', '210,180,255'][i % 4], 0.3 + q() * 0.65);
    });
    const hm = additive(heaven), slab = lay(new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN), hm));
    slab.rotation.set(-Math.PI / 2, 0, FACE); slab.position.set(ox, Y - 0.01, oz);
    const gems = [[620, dotTex(), 0.07, 0.22], [120, spike, 0.45, 1.1]].map(([n, map, lo, more]) => {
      const m = additive(map), o = lay(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, n));
      const list = Array.from({ length: n }, (_, i) => [toWater(r() * 1300 - 100, r() * r() * 700 - 40, Y - 0.008), lo + r() * r() * more, r() * TAU, 0.8 + r() * 2]);
      for (let i = 0; i < n; i++) o.setColorAt(i, C.set(['#ffffff', '#a8c8ff', '#ffe2c0', '#c8a8ff', '#90f0ff'][i % 5]));
      return { o, m, list };
    });
    // 月の映り。水に揺れて横に刻まれた三日月と、その下へのびる光の帯
    const face = canvasTex(512, (g, s) => {
      const q = rng(5), moonAt = document.createElement('canvas'); moonAt.width = moonAt.height = s;
      const h = moonAt.getContext('2d'); h.translate(s / 2, s * 0.34); h.rotate(0.5);
      const R = s * 0.25; h.fillStyle = '#ffeaa8'; h.beginPath(); h.arc(0, 0, R, -Math.PI * 0.28, -Math.PI * 1.72, true); h.arc(R * 0.45, 0, R * 0.83, -Math.PI * 1.61, -Math.PI * 0.39, false); h.fill();
      g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter';
      const o = g.createRadialGradient(s / 2, s * 0.34, 0, s / 2, s * 0.34, s * 0.34); o.addColorStop(0, 'rgba(255,215,130,.4)'); o.addColorStop(1, 'rgba(255,215,130,0)'); g.fillStyle = o; g.fillRect(0, 0, s, s);
      g.filter = 'blur(2.2px)'; for (let y = 0; y < s * 0.62; y += 8) { const u = y / (s * 0.62); g.globalAlpha = 0.9 - 0.5 * u; g.drawImage(moonAt, 0, y, s, 8, Math.sin(y * 0.085) * (3 + 13 * u) + (q() - 0.5) * (4 + 16 * u), y, s, 8 - 4.5 * u); } g.globalAlpha = 1; g.filter = 'none';
      for (let y = s * 0.55; y < s - 8; y += 9 + q() * 5) { const u = (y - s * 0.55) / (s * 0.45), half = s * (0.06 + q() * 0.2) * (1 - u * 0.5), x = s / 2 + (q() - 0.5) * s * 0.14, l = g.createLinearGradient(x - half, 0, x + half, 0); l.addColorStop(0, 'rgba(255,214,130,0)'); l.addColorStop(0.5, `rgba(255,226,150,${0.95 * (1 - u)})`); l.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = l; g.fillRect(x - half, y, half * 2, 4); }
    });
    const fm = additive(face), mirrorMoon = lay(new THREE.Mesh(new THREE.PlaneGeometry(8, 14), fm));
    mirrorMoon.rotation.set(-Math.PI / 2, 0, FACE); mirrorMoon.position.fromArray(toWater(765, 490, Y - 0.002));
    // 月のかさ
    const halo = additive(dotTex()), ha = lay(new THREE.Mesh(new THREE.PlaneGeometry(9, 9), halo));
    ha.quaternion.copy(FACING); ha.position.set(122.2, 13.9, 26);
    // 流れ星。ゴールに入った瞬間から湖いっぱいに降りつづける
    const tail = canvasTex(256, (g, s) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
      const l = g.createLinearGradient(0, 0, s, 0); l.addColorStop(0, '#000'); l.addColorStop(0.75, '#666'); l.addColorStop(0.95, '#fff'); l.addColorStop(1, '#000'); g.fillStyle = l;
      g.beginPath(); g.moveTo(0, s / 2); g.quadraticCurveTo(s * 0.9, s * 0.36, s, s / 2); g.quadraticCurveTo(s * 0.9, s * 0.64, 0, s / 2); g.fill();
      const o = g.createRadialGradient(s * 0.93, s / 2, 0, s * 0.93, s / 2, s * 0.07); o.addColorStop(0, '#fff'); o.addColorStop(1, '#000'); g.globalCompositeOperation = 'lighter'; g.fillStyle = o; g.fillRect(s * 0.86, s * 0.43, s * 0.14, s * 0.14);
    });
    const NM = 140, mm = additive(tail), rain = lay(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mm, NM));
    const slope = Math.atan2(-0.55 / 0.57, -1), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, FACE + slope));
    const falls = Array.from({ length: NM }, (_, i) => [(i % 14) * 118 - 80 + r() * 110, (i / 14 | 0) * 92 - 260 + r() * 85, 2.5 + r() * r() * 6, 0.55 + r() * 0.7, r()]);
    for (let i = 0; i < NM; i++) rain.setColorAt(i, C.set(['#ffffff', '#bfe0ff', '#ffe8b8', '#e0c8ff'][i % 4]));
    let shower = -1;
    this.finale = (t, w, star) => {
      const k = star * Math.min(1, Math.max(0, (17 - Math.hypot(w.ball.x - 125.5, w.ball.z - 29.3)) / 8));
      fin.visible = k > 0.01; if (!w.done) shower = -1; else if (shower < 0) shower = t;
      rain.visible = fin.visible && shower >= 0;
      if (!fin.visible) return;
      hm.color.setScalar(k); fm.color.setScalar(k * (0.74 + 0.05 * Math.sin(t * 2.1))); halo.color.set('#ffd890').multiplyScalar(k * 0.3); mm.color.setScalar(k * 3.2);
      mirrorMoon.scale.x = 1 + 0.03 * Math.sin(t * 2.7);
      for (const { o, m, list } of gems) {
        m.color.setScalar(k * 1.2);
        list.forEach(([p, size, a, f], i) => o.setMatrixAt(i, place(p, null, size * (0.75 + 0.25 * Math.sin(t * f + a))).compose(O.position, FACING, O.scale)));
        o.instanceMatrix.needsUpdate = true;
      }
      if (!rain.visible) return;
      falls.forEach(([x, y, len, sp, ph], i) => {
        const u = (ph + (t - shower) * sp) % 1, go = (u - 0.5) * 420, size = Math.sin(u * Math.PI);
        O.position.fromArray(toWater(x - go, y + go * 0.55, Y - 0.001)); O.quaternion.copy(turn); O.scale.set(len * (0.6 + 0.7 * size), 0.34 + len * 0.09, 1); O.scale.multiplyScalar(size > 0.05 ? 1 : 0); O.updateMatrix(); rain.setMatrixAt(i, O.matrix);
      });
      rain.instanceMatrix.needsUpdate = true;
    };

    this.air = { U: air, skin, gm, v: null, t: 0 };
  },

  mood(t, w, env) {
    const a = this.air; if (!a) return;
    const b = w.ball, A = AIR[zoneOf(b.x, b.y, b.z)], k = a.v && w.t > 0.2 ? 1 - Math.exp(-Math.max(0, w.t - a.t) * 1.6) : 1;
    a.t = w.t;
    if (!a.v) { a.v = {}; for (const c of AIR_C) a.v[c] = new THREE.Color(A[c]); for (const c of AIR_N) a.v[c] = A[c] || 0; }
    const v = a.v;
    for (const c of AIR_C) { v[c].lerp(C.set(A[c]), k); a.U[c]?.value.copy(v[c]); }
    for (const c of AIR_N) { v[c] = mix(v[c], A[c] || 0, k); if (a.U[c]) a.U[c].value = v[c]; }
    a.U.uT.value = t;
    this.sky(t, b, v.star);
    this.finale(t, w, v.star);
    this.bed.position.set(b.x - 24, Y - 26, b.z - 24);
    a.skin.position.x = b.x - 4; a.skin.position.z = b.z - 4;
    kiji.follow?.(this.group);
    env.haze.color.copy(v.haze); env.haze.near = 10; env.haze.far = 34; env.sun.color.copy(v.sun); env.sun.intensity = v.si; env.bloom.strength = v.bloom; env.dust.material.color.copy(v.dust);
    a.gm.color.copy(v.glint).multiplyScalar(v.gi);
    const tw = this.twin;
    tw.visible = !b.dead && !b.smashed; tw.position.set(b.x, 2 * Y - b.y, b.z);
    const q = env.ball.quaternion; tw.quaternion.set(-q.x, q.y, -q.z, q.w);
  },

  react(e, api) {
    if (e.type === 'fall') { api.burst?.(); return false; }
    return false;
  },
};
