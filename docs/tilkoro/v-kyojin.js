// 巨人の石段の見た目。朝の草地から荒れる海と霧を抜けて、夕日の手のひらへ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const R = 1.2, H3 = R * Math.sqrt(3) / 2, TAU = Math.PI * 2, GROUND = -3;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const tint = (g, c, j = 0, r) => {
  const n = g.attributes.position.count, a = new Float32Array(n * 3), col = lin(c), k = 1 + (r ? (r() - 0.5) * j : 0);
  for (let i = 0; i < n; i++) a.set([col.r * k, col.g * k, col.b * k], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
const flat = (g) => (g.index ? g.toNonIndexed() : g);
const joined = (list, m) => { const o = new THREE.Mesh(mergeGeometries(list.map(flat)), m); o.castShadow = o.receiveShadow = true; return o; };
const ball = (r, c, p, s, rot, a = 16, b = 12) => put(tint(new THREE.SphereGeometry(r, a, b), c), p, rot, s);
const cyl = (r0, r1, h, c, p, rot, k = 10) => put(tint(new THREE.CylinderGeometry(r0, r1, h, k), c), p, rot);
const cap = (a, b, r, c, k = 10) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CapsuleGeometry(r, d.length(), 4, k);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return tint(g, c);
};
const made = {};
const once = (k, f) => (made[k] ||= f());
const noise = (k, size, base, dots) => once('t-' + k, () => canvasTex(size, (g, s) => {
  const r = rng(k.length * 97 + 3); g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (const [n, c, a, b, al] of dots) { g.fillStyle = c; g.globalAlpha = al; for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, w = a + r() * (b - a); g.beginPath(); g.ellipse(x, y, w, w * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill(); } }
  g.globalAlpha = 1;
}, true));
const tiled = (t, k) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(k, k); return t; };

const grass = () => tiled(noise('grass', 512, '#6f9f3c', [[1400, '#8cbc4a', 2, 9, 0.6], [900, '#4f8030', 2, 7, 0.5], [130, '#f4f1d8', 2, 3.4, 1], [70, '#f2cf3a', 2, 3, 1]]), 0.7);
const soil = () => tiled(noise('soil', 512, '#a8603d', [[900, '#c57c4e', 3, 16, 0.55], [700, '#7e4230', 2, 9, 0.55], [220, '#d9b091', 2, 6, 0.9], [90, '#5d554e', 3, 8, 0.9]]), 0.6);
const wet = () => tiled(noise('wet', 512, '#3b4248', [[260, '#59636b', 8, 40, 0.4], [300, '#22272c', 4, 20, 0.6], [34, '#9fc3cf', 8, 26, 0.45], [500, '#8b8f86', 1, 3, 0.7]]), 0.45);
const rock = () => tiled(noise('rock', 512, '#8d8a85', [[500, '#b4afa4', 6, 30, 0.4], [500, '#55565a', 4, 20, 0.45], [120, '#8e9a58', 4, 16, 0.5]]), 1);

const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.7 }, o));
const M = {
  get stone() { return once('stone', () => std({ map: rock(), roughness: 0.55, flatShading: true })); },
  get column() { return once('column', () => std({ map: rock(), roughness: 0.34, metalness: 0.15, flatShading: true })); },
  get plain() { return once('plain', () => std({ roughness: 0.75 })); },
  get soft() { return once('soft', () => std({ roughness: 0.9 })); },
};

// 六角の柱 1 本。上の面、面取り、節のある側面
function prism(x, z, top, bottom, r, rnd, topC = '#a4b0b6', sideC = '#666c74') {
  const out = [], rr = R * r;
  const cap0 = new THREE.CylinderGeometry(rr * 0.9, rr * 0.99, 0.09, 6); put(tint(cap0, topC, 0.35, rnd), [x, top - 0.045, z], [0, Math.PI / 6, 0]); out.push(cap0);
  let y = top - 0.09;
  for (let k = 0; y > bottom && k < 4; k++) {
    const h = k === 3 ? y - bottom : Math.min(y - bottom, 0.55 + rnd() * 0.8), g = new THREE.CylinderGeometry(rr * 0.99, rr * 0.96, h - 0.035, 6, 1, true);
    out.push(put(tint(g, sideC, 0.6, rnd), [x, y - h / 2, z], [0, Math.PI / 6, 0])); y -= h;
  }
  return out;
}
const pebble = (x, y, z, r, rnd, c = '#4a5058') => put(tint(new THREE.CylinderGeometry(r * 0.8, r, r * 1.5, 6), c, 0.5, rnd), [x, y + r * 0.6, z], [0, rnd() * 3, 0]);

function column(s, kit) {
  const c = s.col, rnd = rng(Math.round(c.x * 37 + c.z * 11)), g = new THREE.Group();
  const parts = prism(c.x, c.z, c.h, GROUND, 1.0, rnd, c.sec === 'stairs' ? '#d6cfb8' : '#c4d2d6', c.sec === 'stairs' ? '#77705f' : '#626c76');
  for (const [ax, az, bx, bz] of c.rim) for (let k = 0; k < 2; k++) { const t = (k + 0.25 + rnd() * 0.5) / 2; parts.push(pebble(ax + (bx - ax) * t, c.h - 0.04, az + (bz - az) * t, 0.08 + rnd() * 0.08, rnd, '#c2ccc8')); }
  // 水たまりと苔
  if (rnd() < 0.45) parts.push(put(tint(new THREE.CircleGeometry(0.25 + rnd() * 0.3, 9), c.sec === 'stairs' ? '#7d9a45' : '#9fc9d4'), [c.x + (rnd() - 0.5) * 0.7, c.h + 0.004, c.z + (rnd() - 0.5) * 0.7], [-Math.PI / 2, 0, 0], [1, 0.65, 1]));
  g.add(joined(parts, M.column));
  let rose = !c.drop || c.r > 0.99;
  kit.anim.push((t, w) => {
    g.position.y = c.off - (c.sec === 'organ' ? 0 : 0.09) * c.w;
    if (!rose && c.r > 0.05 && c.sec === 'sea') { rose = true; splash(c.x, c.z, t); }
  });
  return g;
}

// しぶきと朝もや。輪郭のぼけた丸い粒
function puffs(group, n, color, alpha) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), size = new Float32Array(n), px = { value: 700 }, buf = new THREE.Vector2();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px, col: { value: lin(color) }, alpha: { value: alpha } },
    vertexShader: 'attribute float size;uniform float px;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=size*px*projectionMatrix[1][1]/(isOrthographic?1.:-mv.z);}',
    fragmentShader: 'uniform vec3 col;uniform float alpha;void main(){float d=length(gl_PointCoord-.5)*2.;float a=alpha*(1.-smoothstep(.15,1.,d));if(a<.01)discard;gl_FragColor=vec4(col,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  m.onBeforeRender = (r) => { const t = r.getRenderTarget(); px.value = (t ? t.height : r.getDrawingBufferSize(buf).y) / 2; };
  m.frustumCulled = false; fx(m); group.add(m);
  return { m, set(i, x, y, z, s) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; size[i] = s; }, done() { g.attributes.position.needsUpdate = g.attributes.size.needsUpdate = true; } };
}
const drops = [];
let splashAt = 0;
function splash(x, z, t) {
  const rnd = Math.random;
  for (let i = 0; i < 24; i++) { const a = rnd() * TAU, v = 0.3 + rnd() * 1.1; drops[splashAt++ % drops.length] = { x: x + Math.cos(a) * R * 0.95, y: 0.1, z: z + Math.sin(a) * R * 0.95, vx: Math.cos(a) * v, vy: 2 + rnd() * 5, vz: Math.sin(a) * v, s: i < 5 ? 0.45 + rnd() * 0.45 : 0.1 + rnd() * 0.18, t0: t }; }
}

// 向きのそろったうねり。泡の帯も同じ式で上下させる
const swell = (x, z, t) => Math.sin(x * 0.56 + z * 0.3 + t * 1.3) + 0.45 * Math.sin(x * 0.98 + z * 0.4 + t * 1.9) + 0.14 * Math.sin(x * 1.9 + z * 1.3 + t * 2.8);
let seaMat = null;
const seaUni = { eve: { value: 0 }, sunAt: { value: new THREE.Vector2() }, sunTo: { value: new THREE.Vector2(0, 1) }, t: { value: 0 }, amp: { value: 0.16 }, lit: { value: new THREE.Color() } };
function sea(group, anim, cx, cz) {
  const g = new THREE.PlaneGeometry(250, 180, 240, 170).rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1, envMapIntensity: 0.4 }), uni = seaUni;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = 'uniform float t;uniform float amp;varying vec3 sp;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', 'float hh=sin(position.x*.56+position.z*.3+t*1.3)+.45*sin(position.x*.98+position.z*.4+t*1.9)+.14*sin(position.x*1.9+position.z*1.3+t*2.8);vec3 transformed=position+vec3(0.,amp*hh,0.);sp=transformed;');
    sh.fragmentShader = `uniform float t;uniform float amp;uniform float eve;uniform vec2 sunAt;uniform vec2 sunTo;uniform vec3 lit;uniform mat3 normalMatrix;varying vec3 sp;
vec2 wave(vec2 k,float w,float a,float bend){vec2 p=sp.xz;return k*a*cos(dot(k,p)+t*w+bend*sin(dot(vec2(-k.y,k.x),p)*.23+dot(k,p)*.11));}
` + sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `vec2 gr=wave(vec2(.56,.3),1.3,1.,.6)+wave(vec2(.98,.4),1.9,.45,1.3)+wave(vec2(1.9,1.3),2.8,.14,1.8);
vec2 rip=wave(vec2(2.9,1.5),3.1,.035,2.6)+wave(vec2(4.3,2.7),3.9,.022,3.1)+wave(vec2(6.6,2.9),4.6,.012,3.4);
vec2 sl=gr*amp*1.6+rip*(.7+amp*2.);
normal=normalize(normalMatrix*vec3(-sl.x,1.,-sl.y));`)
      .replace('#include <opaque_fragment>', `float face=dot(sl,normalize(vec2(.86,.5)));
float band=smoothstep(.04,.42,face);
float glint=smoothstep(.2,.55,face+.5*dot(rip,vec2(1.,.4)));
outgoingLight=mix(outgoingLight,lit,band*.42+glint*.3);
outgoingLight*=1.-.22*smoothstep(.03,.4,-face);
vec2 od=sp.xz-sunAt;float along=dot(od,sunTo),across=od.x*sunTo.y-od.y*sunTo.x;
vec3 dusk=mix(vec3(.004,.07,.085),vec3(.055,.025,.12),smoothstep(22.,70.,along));
dusk+=vec3(.09,.07,.2)*band*.6+vec3(.02,.09,.1)*glint*.5;
float road=exp(-pow(across/(1.6+along*.07),2.));
float spark=smoothstep(.0,.22,sin(along*2.3+across*.7+t*2.+3.*face)*.12+face+dot(rip,vec2(.8,.6)));
dusk=mix(dusk,vec3(1.5,.82,.2),road*(.12+.88*spark));
outgoingLight=mix(outgoingLight,dusk,eve);
#include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  seaMat = mat;
  anim.push((t) => { uni.t.value = t; });
  return uni;
}
// 岩にあたる泡の帯。内が濃く、外はぎざぎざに薄れる
function surfRing() {
  const r = rng(63), n = 24, pos = [], col = [];
  const hex = (a) => R * H3 / R / Math.cos(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
  const rows = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, h = hex(a) * R / H3 * 0.93; return [[a, h, 0.12], [a, h * (1.1 + r() * 0.12), 0.5], [a, h * (1.3 + r() * r() * 0.55), 0]]; });
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const A = rows[i], B = rows[(i + 1) % n]; for (const [a, q, al] of [A[k], B[k], A[k + 1], B[k], B[k + 1], A[k + 1]]) { pos.push(Math.cos(a) * q, 0, Math.sin(a) * q); col.push(0.85, 0.95, 0.94, al); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); return g;
}

// ---- 草地の道具 ----
function sheep(rnd, black) {
  const wool = black ? '#3d3a3a' : '#f3efe2', face = black ? '#e8dfd0' : '#3b3330', parts = [];
  for (const [x, y, z, s] of [[0, 0.4, 0, 0.3], [0.18, 0.45, 0.08, 0.2], [-0.2, 0.44, -0.05, 0.22], [-0.02, 0.56, -0.1, 0.2], [0.05, 0.54, 0.14, 0.18]]) parts.push(put(tint(new THREE.IcosahedronGeometry(s, 1), wool), [x, y, z]));
  parts.push(ball(0.15, face, [0.34, 0.6, 0.06], [1, 1.1, 0.9], null, 10, 8), ball(0.05, face, [0.3, 0.72, -0.07], [1, 0.6, 1.6], null, 6, 4), ball(0.05, face, [0.3, 0.72, 0.19], [1, 0.6, 1.6], null, 6, 4), ball(0.1, wool, [0.3, 0.73, 0.06], 1, null, 8, 6));
  for (const z of [0.02, 0.12]) parts.push(ball(0.025, black ? '#222' : '#fff', [0.47, 0.64, z - 0.01], 1, null, 6, 4));
  for (const [x, z] of [[0.14, 0.13], [0.14, -0.13], [-0.16, 0.13], [-0.16, -0.13]]) parts.push(cyl(0.04, 0.035, 0.26, face, [x, 0.13, z], null, 6));
  return joined(parts, M.soft);
}
function gorse(list, x, y, z, s, rnd) {
  for (let i = 0; i < 4; i++) list.push(put(tint(new THREE.IcosahedronGeometry(0.22 * s, 0), '#4f7a30', 0.4, rnd), [x + (rnd() - 0.5) * 0.5 * s, y + 0.14 * s + rnd() * 0.15, z + (rnd() - 0.5) * 0.5 * s], [rnd() * 3, rnd() * 3, 0]));
  for (let i = 0; i < 12; i++) { const a = rnd() * TAU, q = rnd() * 0.36 * s; list.push(put(tint(new THREE.TetrahedronGeometry(0.08 * s), '#f6c81e', 0.2, rnd), [x + Math.cos(a) * q, y + 0.33 * s + rnd() * 0.18 * s, z + Math.sin(a) * q], [rnd() * 3, rnd() * 3, 0])); }
}

// ---- 巨人 ----
const SKIN = '#e9a981', SHIRT = '#4f7f6a', TROU = '#6d5640', BEARD = '#b5602c', SOCK = '#d9d2bd', BOOT = '#7a4a2c', SOLE = '#33261d';
let finale = 0; // 締めへの切り替わり 0..1
function giant(group, anim) {
  const rnd = rng(41), body = [], face = [], hair = [];
  // 頭は手のひらの向こう。顔は道の方へ向けて、肘まくら
  const H = [85, 2.9, 7.8], ang = 0.6, at = (x, y, z) => [H[0] + x * Math.cos(ang) + z * Math.sin(ang), H[1] + y, H[2] - x * Math.sin(ang) + z * Math.cos(ang)];
  face.push(ball(3.1, SKIN, H, [1, 1.02, 0.95], null, 40, 30));
  face.push(ball(0.85, '#e39a78', at(0, -0.15, 3.0), [1, 0.9, 1], null, 20, 14));
  for (const k of [-1, 1]) {
    // 笑って閉じた目と眉、赤いほほ
    face.push(put(tint(new THREE.TorusGeometry(0.46, 0.11, 8, 20, Math.PI), '#4a2a1c'), at(k * 1.15, 0.55, 2.72), [-0.1, ang + k * 0.35, 0]));
    face.push(put(tint(new THREE.TorusGeometry(0.62, 0.17, 8, 18, Math.PI * 0.8), BEARD), at(k * 1.18, 1.25, 2.62), [-0.25, ang + k * 0.38, Math.PI * 0.1]));
    face.push(ball(0.55, '#e4806c', at(k * 1.75, -0.45, 2.3), [1, 0.7, 0.35], [0, ang + k * 0.6, 0], 14, 10));
    const on = (x, y, up = 0.08) => at(k * x, y, Math.sqrt(Math.max(0, 9.61 - x * x - (y * 0.98) ** 2)) * 0.95 + up);
    for (const [x, y, dx, dy] of [[1.55, 0.72, 0.3, 0.2], [1.62, 0.55, 0.36, 0.0], [1.34, 0.94, 0.2, 0.3], [0.96, 0.98, -0.04, 0.32]]) face.push(cap(on(x, y, 0.2), on(x + dx, y + dy, 0.2), 0.07, '#3a2015', 6));
    for (const [y, dy] of [[0.72, 0.28], [0.42, -0.02], [0.14, -0.3]]) face.push(cap(on(2.08, y), on(2.55, y + dy), 0.05, '#b06a52', 6));
    face.push(cap(on(1.0, -0.6), on(1.45, -1.05), 0.06, '#c47c62', 6));
    face.push(ball(0.75, SKIN, at(k * 3.05, 0, 0.2), [0.45, 1, 0.8], [0, ang, 0], 16, 12));
  }
  face.push(put(tint(new THREE.TorusGeometry(0.85, 0.16, 8, 24, Math.PI * 0.82), '#7a3026'), at(0, -0.95, 2.85), [0.15, ang, Math.PI * 1.09]));
  for (let i = 0; i < 90; i++) {
    const a = Math.PI * (1.02 + 0.96 * rnd()), q = 2.1 + rnd() * 1.1, y = Math.sin(a) * q * 0.95 - 0.35, x = Math.cos(a) * q;
    hair.push(put(tint(new THREE.IcosahedronGeometry(0.38 + rnd() * 0.3, 1), BEARD, 0.45, rnd), at(x, Math.min(y, -0.5 - 0.45 * (1 - Math.abs(x) / 3)), 1.9 + rnd() * 0.8 - Math.abs(x) * 0.28)));
  }
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) hair.push(ball(0.34 - i * 0.03, BEARD, at(k * (0.35 + i * 0.32), -0.68 - Math.sin(i / 5 * 2) * 0.12, 2.9 - i * 0.1), 1, null, 10, 8));
  for (let i = 0; i < 110; i++) {
    const a = rnd() * TAU, b = rnd() * 1.25, q = 3.05;
    const x = Math.cos(a) * Math.sin(b) * q, y = Math.cos(b) * q, z = Math.sin(a) * Math.sin(b) * q - 0.45;
    if (z > 1.9 && y < 2.1) continue;
    hair.push(put(tint(new THREE.IcosahedronGeometry(0.45 + rnd() * 0.35, 1), BEARD, 0.45, rnd), at(x, y + 0.2, z)));
  }
  // 胴から腕、ひざまで、ひと続きに
  body.push(cap([81.5, 1.8, 4.2], [75, 2.2, 4.2], 2.9, SHIRT, 24), ball(2.6, TROU, [75.4, 1.3, 5], [1.1, 0.85, 1.15], null, 24, 16));
  for (let x = 75.6; x <= 81; x += 1.7) body.push(ball(0.34, '#e8c66a', [x, 4.6, 5.6], [1, 0.5, 1], [0.6, 0, 0], 12, 8));
  const sleeve = [limb([[80, 2, 4], [84.5, 2.1, 2.8], [88.5, 2.2, 3.6], [90.5, 1.9, 5.4]], () => 1.9, () => '#ffffff', 30, 20)];
  for (const pts of [[[79.5, 2.2, 5], [80.8, 0.8, 9], [83, -0.1, 11], [85.9, -0.35, 12]], [[89.8, 2, 4.8], [93, 1.2, 7.5], [92.8, 0, 10.6], [90.4, -0.35, 12]]]) {
    sleeve.push(limb(pts, (q) => 1.75 - q * 0.45, () => '#ffffff', 34, 20));
    const [b, c] = [new THREE.Vector3(...pts[2]), new THREE.Vector3(...pts[3])], dir = c.clone().sub(b).normalize();
    sleeve.push(limb([c.clone().addScaledVector(dir, -0.9).toArray(), c.toArray()], () => 1.5, () => '#d8e4c8', 6, 28));
  }
  const wool = joined(sleeve, once('wool', () => {
    const t = canvasTex(256, (g, n) => {
      g.fillStyle = '#4f7f6a'; g.fillRect(0, 0, n, n); g.lineWidth = 7; g.lineCap = 'round';
      for (let x = 0; x < n; x += 32) for (let y = -16; y < n; y += 16) { g.strokeStyle = x % 64 ? '#679a82' : '#5d8f78'; g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x + 16, y + 13); g.lineTo(x + 27, y); g.stroke(); }
    });
    t.repeat.set(5, 2.4); return std({ map: t, roughness: 0.95 });
  }));
  group.add(wool);
  // 肩にとまった羊
  const lamb = sheep(rng(5), false); lamb.position.set(90.6, 3.6, 5.6); lamb.rotation.y = -0.9; lamb.scale.setScalar(1.9); group.add(lamb);
  // 立てた両ひざ。腰からすね、長ぐつまで
  for (const [hip, knee, x, z] of [[[76.6, 1.5, 4.8], [73.4, 6.3, 4.7], 73.5, 4.5], [[76, 1.3, 6.2], [68.8, 4.5, 8], 68.6, 8]]) {
    const bx = x - 4.5;
    body.push(limb([hip, knee, [bx + 0.3, 2.9, z + 0.75], [bx, 1.6, z + 0.95]], (q) => 1.85 - q * 0.6 + 0.28 * Math.exp(-((q - 0.4) ** 2) / 0.006), (q) => (Math.abs(q - 0.4) < 0.055 ? '#7d6549' : TROU), 44, 18));
    body.push(ball(0.9, '#b08a58', [knee[0] - 0.1, knee[1] + 0.9, knee[2] + 0.9], [1, 0.9, 0.45], [-0.6, -0.2, 0], 18, 12));
    // 長ぐつ: 筒、こちらを向いた丸いつま先、厚い底、折り返し
    body.push(cap([bx, 2.5, z + 0.8], [bx, 0.8, z + 1], 1.3, BOOT, 22), ball(1.55, BOOT, [bx, 0.65, z + 2.1], [0.95, 0.8, 1.2], null, 24, 16));
    body.push(ball(1.7, SOLE, [bx, -0.15, z + 1.8], [1.0, 0.3, 1.45], null, 24, 10), ball(0.55, '#a8704a', [bx - 0.35, 1.55, z + 3.1], [1, 0.45, 0.8], null, 12, 8));
    for (const [y, r, c] of [[2.75, 1.38, '#d94f3a'], [3.2, 1.3, SOCK]]) body.push(put(tint(new THREE.TorusGeometry(r, 0.3, 10, 28), c), [bx + 0.12, y, z + 0.72], [Math.PI / 2, 0.15, 0]));
  }
  const f = joined(face, once('skin', () => std({ roughness: 0.62 }))), h = joined(hair, once('hair', () => std({ roughness: 0.8, flatShading: true }))), b = joined(body, M.soft);
  const head = new THREE.Group(); head.add(f, h); group.add(head, b);
  anim.push((t, w) => {
    const bow = w.done ? 1 : 0, br = Math.sin(t * 1.25);
    const big = 1 + 0.18 * finale;
    head.scale.setScalar(big);
    head.position.set(H[0] * (1 - big) + 1.6 * finale, H[1] * (1 - big) + 1.2 * finale + br * 0.07 + (bow ? Math.abs(Math.sin(t * 7)) * 0.16 : 0), H[2] * (1 - big) + 1.2 * finale);
    b.position.y = br * 0.04;
  });
}

// 曲がった太さの変わる管。指や手足に使う
function limb(pts, radius, color, ns = 30, nr = 14) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), F = c.computeFrenetFrames(ns, false), pos = [], col = [], uv = [], idx = [], v = new THREE.Vector3(), P = new THREE.Vector3(), k = new THREE.Color();
  const len = c.getLength();
  for (let i = 0; i <= ns + 8; i++) {
    // 両端の 4 段は丸いふた
    const e = i < 4 ? 4 - i : i > ns + 4 ? i - ns - 4 : 0, s = Math.min(ns, Math.max(0, i - 4)), q = s / ns, r = radius(q), a = e / 4 * Math.PI / 2;
    c.getPointAt(q, P).addScaledVector(F.tangents[s], (i < 4 ? -1 : 1) * Math.sin(a) * r * 0.9);
    for (let j = 0; j <= nr; j++) {
      const w = j / nr * TAU;
      v.copy(F.normals[s]).multiplyScalar(Math.cos(w)).addScaledVector(F.binormals[s], Math.sin(w)).multiplyScalar(r * Math.max(0.02, Math.cos(a))).add(P);
      pos.push(v.x, v.y, v.z); uv.push(j / nr, q * len / 4); k.copy(lin(color(q))); col.push(k.r, k.g, k.b);
      if (i && j) { const n = i * (nr + 1) + j, m = n - nr - 1; idx.push(m - 1, m, n - 1, m, n, n - 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// 物理の皿の形はそのまま。まわりに肉の盛り上がりと、節のある指をつける
function hand(group) {
  const parts = [], c = [88, 1, 15.5];
  const at = (a, q, y) => [c[0] + Math.cos(a) * q, y, c[2] + Math.sin(a) * q];
  const rimY = (a) => 1 + 0.75 * Math.min(1, 1 + Math.cos(a));
  const joint = (q, k) => Math.exp(-((q - k) ** 2) / 0.003);
  // 手前に、左右の手の太く短い指を 4 本ずつ。となりどうしは触れる
  for (let i = 0; i < 8; i++) {
    const a = -0.36 + i * 0.378, little = i === 3 || i === 4 ? 0 : i === 0 || i === 7 ? -0.3 : -0.1, fat = 1.0 - (i === 0 || i === 7 ? 0.08 : 0);
    const pts = [at(a, 3.2, -1.3), at(a, 4.85, -0.8), at(a, 5.45, 0.45), at(a, 5.05, 1.55 + little)];
    parts.push(limb(pts, (q) => fat * (1.02 - 0.14 * q + 0.05 * joint(q, 0.6) - 0.05 * joint(q, 0.5)), (q) => (joint(q, 0.5) > 0.6 ? '#d68a6c' : SKIN), 34, 18));
    parts.push(ball(0.5, '#f9d9cc', at(a, 5.55, 2.02 + little), [0.55, 0.9, 0.95], [0, -a, 0.62], 16, 12));
  }
  // 親指は奥の左右から。入口は低くあける
  for (const [pts, n] of [[[at(-1.1, 2.8, -1.1), at(-0.85, 4.6, -0.2), at(-0.55, 5.0, 0.9), at(-0.3, 4.9, 1.6)], [-0.3, 5.25, 2.1]], [[at(-1.9, 2.8, -1.3), at(-2.05, 4.3, -0.7), at(-2.25, 4.7, -0.1), at(-2.45, 4.6, 0.25)], [-2.45, 4.75, 1.05]]]) {
    parts.push(limb(pts, (q) => 1.3 - 0.45 * q, () => SKIN, 28, 18));
    parts.push(ball(0.45, '#f9d9cc', at(...n), [0.9, 0.45, 0.8], [0, -n[0], 0], 14, 10));
  }
  // 皿のふちの肉。指の付け根と母指球をふくらませる。入口は床より下
  const ring = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; ring.push(at(a, 4.5, rimY(a) - 1.02)); }
  parts.push(limb(ring, (q) => { const a = q * TAU; return 0.98 + (Math.cos(a) > -0.2 ? 0.08 * Math.abs(Math.sin(a * 2.6 + 0.4)) : -0.05); }, () => '#eeb08c', 120, 16));
  parts.push(ball(1.7, '#eaa582', at(1.5, 4.0, -0.55), [1.1, 0.65, 1], null, 20, 14), ball(1.6, '#e9a27e', at(3.9, 3.6, -1.1), [1, 0.6, 1], null, 20, 14));
  parts.push(ball(4.2, SKIN, [88.3, -1.35, 15.4], [1.05, 0.46, 1.02], null, 36, 20));
  group.add(joined(parts, once('skin2', () => std({ roughness: 0.62 }))));
}

// ---- 景色 ----
function scenery(group, anim, shore) {
  const rnd = rng(12), col = [], cliff = [], bush = [], stones = [], wall = [], far = [];
  const hexGrid = (x0, x1, z0, z1, f) => { for (let i = Math.floor((x0 - 14.2) / 1.8); i <= (x1 - 14.2) / 1.8; i++) for (let j = Math.floor((z0 - 14) / (2 * H3)) - 1; j <= (z1 - 14) / (2 * H3); j++) { const x = 14.2 + i * 1.8, z = 14 + (j + (i & 1) * 0.5) * 2 * H3; if (x >= x0 && x <= x1 && z >= z0 && z <= z1) f(x, z); } };
  // 草地と小道を支える崖。上は道より少し低い
  const under = (x, z) => (x < 11.6 && z < 6.4 ? 9 : x > 7.4 && x < 11.6 && z < 13.4 ? 9 - Math.max(0, z - 6) / 7 * 2.5 : x > 7.4 && x < 13.8 && z < 17.4 ? 6.4 : null);
  hexGrid(-9, 15, -8, 21, (x, z) => {
    const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7]].map(([a, b]) => under(x + a * 1.1, z + b * 1.1)).filter((h) => h !== null);
    let top;
    if (near.length) top = Math.min(...near) - 0.12;
    else if (z < 1 || x < 1) top = 9 + (rnd() - 0.3) * 1.3 - Math.max(0, x - 9) * 0.55 - Math.max(0, z - 6) * 0.45;
    else if (rnd() < 0.55) top = Math.max(0.2, 5.2 - (z - 6) * 0.3 - Math.max(0, x - 5) * 0.2 + (rnd() - 0.5) * 2.4);
    else return;
    if (top < 0) return;
    if (inland(x, z)) top = meadowY(x, z) - 0.45;
    else if (z < -0.6 && top > 3) top = z < -1.5 ? -1 : 0.3 + rnd() * rnd() * 1.5;
    else if (top < 4) shore.push([x, z, 1.05]);
    const green = top > 6.6;
    cliff.push(...prism(x, z, top, GROUND, 1.02, rnd, green ? '#86b24c' : '#868a8a', green ? '#8d7c64' : '#646870'));
    if (green && !near.length && z > 6.6 && !inland(x, z)) { if (rnd() < 0.5) gorse(bush, x, top, z, 0.8 + rnd() * 0.9, rnd); else stones.push(pebble(x, top, z, 0.2 + rnd() * 0.3, rnd, '#8b857a')); }
  });
  for (const [x, z, s] of [[0.7, 0.7, 1.2], [8.6, 0.6, 1], [10.4, 0.7, 0.8], [0.6, 5.2, 0.9], [11.5, 8, 1], [11.6, 11.5, 0.8], [7.5, 8.6, 1.3], [7.6, 14.8, 1], [13.4, 17.8, 0.9]]) gorse(bush, x, x > 11.3 || z > 6 ? under(Math.min(11.2, Math.max(8, x)), Math.min(16.8, z)) ?? 6.4 : 9, z, s, rnd);
  meadow(group, anim, rnd, bush, stones, wall);
  // 石垣
  const stonewall = (ax, ay, az, bx, by, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.36); for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; wall.push(put(tint(new THREE.DodecahedronGeometry(0.2 + rnd() * 0.05), '#c2bba9', 0.45, rnd), [x, y + 0.14, z], [rnd() * 3, rnd() * 3, 0], [1.1, 0.85, 1.1])); if (i % 2) wall.push(put(tint(new THREE.DodecahedronGeometry(0.15), '#a9a290', 0.45, rnd), [x, y + 0.38, z], [rnd() * 3, rnd() * 3, 0])); } };
  stonewall(0, 9, 0, 11, 9, 0); stonewall(0, 9, 0, 0, 9, 6); stonewall(0, 9, 6, 8, 9, 6); stonewall(11, 9, 0, 11, 9, 6);
  stonewall(8, 9, 6, 8, 6.5, 13); stonewall(11, 9, 6, 11, 6.5, 13); stonewall(8, 6.5, 13, 8, 6.5, 17); stonewall(8, 6.5, 17, 13, 6.5, 17); stonewall(11, 6.5, 13, 13, 6.5, 13);
  // 受け場と洞くつのふちは、背の低い柱
  for (let x = 34.4; x <= 40; x += 0.95) for (const z of [11.55, 18.45]) col.push(...prism(x, z, 3.35 + rnd() * 0.25, GROUND, 0.45, rnd));
  for (const z of [12.6, 17.4]) col.push(...prism(33.6, z, 3.4, GROUND, 0.45, rnd));
  hexGrid(33.5, 41, 12, 19, (x, z) => col.push(...prism(x, z, 2.9, GROUND, 1, rnd)));
  const inlay = (x0, x1, z0, z1, y, c) => hexGrid(x0 + 0.5, x1 - 0.5, z0 + 0.6, z1 - 0.6, (x, z) => col.push(put(tint(new THREE.CylinderGeometry(R * 0.9, R * 0.95, 0.03, 6), c, 0.45, rnd), [x, y, z], [0, Math.PI / 6, 0])));
  inlay(34, 41, 12, 18, 2.99, '#aebcc2'); inlay(73, 84, 13, 18, 0.99, '#6fa6ae');
  // 洞くつ。奥は高い柱と天井の梁、手前は低い縁
  for (let x = 73.4; x <= 84; x += 0.92) {
    col.push(...prism(x, 12.4 - rnd() * 0.2, 3.1 + Math.sin(x * 0.8) * 0.7 + rnd() * 0.5, GROUND, 0.55, rnd, '#78a4ae', '#46626c'));
    col.push(...prism(x + 0.4, 11.3, 4.2 + Math.sin(x * 0.55) + rnd() * 0.6, GROUND, 0.6, rnd, '#648c98', '#38505c'));
    col.push(...prism(x, 18.55, 1.45 + rnd() * 0.3, GROUND, 0.45, rnd, '#78a4ae', '#46626c'));
  }
  for (let x = 74; x <= 83; x += 2.2) for (let k = 0; k < 4; k++) col.push(put(tint(new THREE.CylinderGeometry(0.34 - k * 0.04, 0.2, 0.9 + rnd() * 0.8, 6), '#3a5864', 0.4, rnd), [x + rnd() * 0.5, 4.3 + k * 0.22, 11.6 + k * 0.42]));
  hexGrid(73.4, 84.5, 12, 19.5, (x, z) => col.push(...prism(x, z, 0.9, GROUND, 1, rnd)));
  // 潮のオルガン
  for (let x = 26; x <= 33; x += 0.78) for (let k = 0; k < 2; k++) col.push(...prism(x + k * 0.38, 10.9 - k * 0.85, 5 + k * 1.1 + Math.sin((x - 26) * 0.85) * 1.5 + rnd() * 0.3, GROUND, 0.42, rnd, '#8a8f8c', k ? '#4a4d52' : '#565457'));
  // 潮の穴
  const bx = 30.4, bz = 15.04;
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; col.push(pebble(bx + Math.cos(a) * 0.68, 3.28, bz + Math.sin(a) * 0.68, 0.13, rnd, '#b9c4c2')); }
  col.push(put(tint(new THREE.CircleGeometry(0.55, 14), '#061418'), [bx, 3.312, bz], [-Math.PI / 2, 0, 0]));
  // 沖と道のわきに立つ柱。奥行きを出す
  for (let i = 0; i < 46; i++) {
    const x = 16 + rnd() * 62, z = rnd() < 0.62 ? 1 + rnd() * 8 : 23 + rnd() * 7;
    if (x > 62 && z < 12) continue;
    const top = z > 20 ? 0.2 + rnd() * 1.1 : 0.6 + rnd() * rnd() * 4.5;
    shore.push([x + 0.3, z + 0.3, 0.9]);
    for (let k = 0, n = 1 + Math.floor(rnd() * 4); k < n; k++) col.push(...prism(x + (k % 2) * 1.0 + k * 0.3, z + k * 0.75, top * (1 - k * 0.22), GROUND, 0.6, rnd, '#6c767e', '#454b54'));
  }
  // 沖へ突き出す柱の岬。朝の草地の右奥に見える
  for (const [cx, cz, h, n] of [[12.5, -13, 7.4, 30], [16, -10.5, 4.6, 18], [18.5, -8.2, 2.4, 10], [8, -19, 8.6, 34], [14, -19.5, 5.6, 22]]) {
    for (let k = 0; k < n; k++) { const q = Math.sqrt(k) * 0.55, a = k * 2.4, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; col.push(...prism(x, z, h - q * 0.6 + rnd() * 0.7, GROUND, 0.55, rnd, '#b9b7a4', '#6a6660')); if (q > 1.6) shore.push([x, z, 0.75]); }
  }
  // 締めの構図の手前の岩と泡
  for (const [t, u, h] of [[11, -8.5, 1.1], [12.5, -5.5, 0.35], [13, 3.5, 0.7], [11.5, 7, 1.5], [10, 10, 0.6], [15, -1.5, 0.15]]) {
    const cx = 87.6 + t * 0.57 + u * 0.82, cz = 12.5 + t * 0.82 - u * 0.57;
    for (let k = 0; k < 7; k++) { const q = Math.sqrt(k) * 0.6, a = k * 2.4, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; col.push(...prism(x, z, h - q * 0.35 + rnd() * 0.4, GROUND, 0.55, rnd, '#7c8288', '#3c4048')); shore.push([x, z, 0.85]); }
  }
  // 遠くの岬
  for (let i = 0; i < 70; i++) { const x = 4 + rnd() * 66, z = -9 - rnd() * 6 - Math.sin(x * 0.11) * 3; far.push(...prism(x, z, 2 + Math.max(0, Math.sin(x * 0.17)) * 6 + rnd(), GROUND, 1.7, rnd, '#8cae72', '#7a8388')); }
  const stone = M.stone, f = joined(far, stone); f.castShadow = false;
  group.add(joined(col, M.column), joined(cliff, stone), joined(bush, M.plain), joined(stones, stone), joined(wall, stone), f);
}

// 崖の上のなだらかな丘。道の床より上には出さず、床の上は同じ草を重ねる
const coastX = (z) => (z < -1 ? 11.9 + (z + 1) * 1.75 : z < 6.4 ? 11.9 : 7.9) + Math.sin(z * 0.9) * 0.35;
const coastZ = (x) => 12.5 + Math.sin(x * 0.7) * 1.1;
const inland = (x, z) => x < coastX(z) && z < coastZ(x);
const meadowY = (x, z) => {
  const out = Math.hypot(Math.max(0, -x), Math.max(0, -z)), up = Math.min(1, out / 9);
  return 8.94 + up * (1.1 + Math.sin(x * 0.27 + 1) * 0.9 + Math.cos(z * 0.23 + x * 0.11) * 0.8) - Math.max(0, z - 6.3) * 0.34 - Math.max(0, -x - 2) * Math.max(0, z - 2) * 0.03;
};
function meadow(group, anim, rnd, bush, stones, wall) {
  const pos = [], uv = [], col = [], k = new THREE.Color();
  const put1 = (x, y, z) => { pos.push(x, y, z); uv.push(x / 4, -z / 4); const v = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.6 - x * 0.2); const play = x >= 0 && x <= 11 && z >= 0 && z <= 6; k.copy(lin('#ffffff')).lerp(lin('#cfe0b0'), play ? 0 : v); col.push(k.r, k.g, k.b); };
  const quad = (x0, z0, x1, z1, y) => { for (const [a, b] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { const x = Math.min(a, coastX(b)), z = Math.min(b, coastZ(x)); put1(x, y(x, z), z); } };
  const d = 0.75;
  for (let x = -36; x < 13; x += d) for (let z = -36; z < 14; z += d) {
    const cx = x + d / 2, cz = z + d / 2;
    if (!inland(x + 0.01, z + 0.01) || (cx > -0.1 && cx < 11.1 && cz > -0.1 && cz < 6.1) || (cx > 7.8 && cx < 11.2 && cz > 5.9)) continue;
    quad(x, z, x + d, z + d, (a, b) => (a > -0.4 && a < 11.4 && b > -0.4 && b < 6.4 ? 8.94 : meadowY(a, b)));
  }
  for (let x = 0; x < 11; x += 1) for (let z = 0; z < 6; z += 1) quad(x, z, x + 1, z + 1, () => 9.006);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, phys({ map: grass(), roughness: 0.92, vertexColors: true })); m.receiveShadow = true; group.add(m);
  const free = (x, z, pad) => inland(x, z) && !(x > -pad && x < 11 + pad && z > -pad && z < 6 + pad) && !(x > 8 - pad && x < 11 + pad && z > 5);
  // 花。白と黄の小さな群れ
  const flowers = [];
  for (let i = 0; i < 150; i++) {
    const x = -16 + rnd() * 28, z = -16 + rnd() * 27; if (!free(x, z, 0.4)) continue;
    const c = ['#fbf8ea', '#f7d23c', '#e98fb0', '#fbf8ea'][i % 4];
    for (let j = 0; j < 7; j++) { const fxx = x + (rnd() - 0.5) * 1.3, fz = z + (rnd() - 0.5) * 1.3; if (free(fxx, fz, 0.2)) flowers.push(put(tint(new THREE.OctahedronGeometry(0.1 + rnd() * 0.05, 0), c), [fxx, meadowY(fxx, fz) + 0.1, fz], [0, rnd() * 3, 0], [1, 0.6, 1])); }
  }
  group.add(joined(flowers, M.plain));
  // 丘をうねる古い石垣
  for (const pts of [[[-0.3, -0.3], [-4, -2.5], [-6, -7], [-12, -9], [-20, -8]], [[11.4, -0.5], [9, -4.5], [3.5, -7], [2, -12], [3, -20]], [[-0.3, 6.3], [-4, 7], [-8, 5.5], [-16, 7]], [[-6, -7], [-9, -1], [-8, 5.5]]]) {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.ceil(c.getLength() / 0.42), p = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { c.getPointAt(i / n, p); if (inland(p.x, p.z)) wall.push(put(tint(new THREE.DodecahedronGeometry(0.22 + rnd() * 0.09), '#c2bba9', 0.45, rnd), [p.x, meadowY(p.x, p.z) + 0.16, p.z], [rnd() * 3, rnd() * 3, 0], [1.1, 0.85 + rnd() * 0.5, 1.1])); }
  }
  for (let i = 0; i < 46; i++) { const x = -18 + rnd() * 30, z = -18 + rnd() * 28; if (!free(x, z, 1.2)) continue; if (i % 3) gorse(bush, x, meadowY(x, z), z, 0.8 + rnd() * 0.9, rnd); else stones.push(pebble(x, meadowY(x, z) - 0.05, z, 0.25 + rnd() * 0.35, rnd, '#8b857a')); }
  for (const [x, z, a] of [[-3, 1.5, 0.4], [-2.6, 3.4, 2.5], [3, -3.5, -1.2], [6.5, -2.5, 3.6], [-7, -4, 1], [-4.5, -10, -2]]) { const s = sheep(rnd, false); s.position.set(x, meadowY(x, z), z); s.rotation.y = a; group.add(s); }
  // 朝もや。崖ぎわと沖の低い所
  const mist = puffs(group, 46, '#f3f7f4', 0.28), spots = Array.from({ length: 46 }, (_, i) => (i < 16 ? [13 + rnd() * 14, 1 + rnd() * 4, -12 + rnd() * 22, 3 + rnd() * 3] : i < 30 ? [-14 + rnd() * 26, 9.4 + rnd() * 0.5, -22 + rnd() * 12, 2.5 + rnd() * 3] : [-6 + rnd() * 26, 1 + rnd() * 2, 14 + rnd() * 10, 3 + rnd() * 3]));
  anim.push((t, w) => { const k = 1 - ease(8, 22, w.ball.x); mist.m.visible = k > 0.01; if (!mist.m.visible) return; spots.forEach(([x, y, z, s], i) => mist.set(i, x + Math.sin(t * 0.13 + i) * 1.2, y, z, s * k)); mist.done(); });
}

// ---- 夕日の空。締めの低い視点だけで見える ----
const SKY_AT = [86, 0, 14], EYE = [0.7, 0.128, 1], LOOK = [87.6, 3.9, 12.5], HEADTOP = [84.9, 10.4, 7];
function dusk(group, anim) {
  const g = new THREE.SphereGeometry(100, 40, 30), p = g.attributes.position, c = new Float32Array(p.count * 3);
  const rows = [[-1, '#3a2b45'], [-0.12, '#8a5a50'], [0, '#ffd27a'], [0.07, '#ff9a55'], [0.18, '#d8677a'], [0.45, '#5a4a86'], [1, '#272a55']].map(([y, h]) => [y, lin(h)]);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 100; let j = 0; while (j < rows.length - 2 && y > rows[j + 1][0]) j++; const k = rows[j][1].clone().lerp(rows[j + 1][1], ease(rows[j][0], rows[j + 1][0], y)); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, transparent: true, depthWrite: false }));
  sky.position.set(...SKY_AT); sky.renderOrder = -1; fx(sky); group.add(sky);
  // 太陽は、目から見て巨人の頭のうしろ
  const eye = new THREE.Vector3(...EYE).normalize().multiplyScalar(30).add(new THREE.Vector3(...LOOK)), dir = new THREE.Vector3(...HEADTOP).sub(eye).normalize(), at = eye.clone().addScaledVector(dir, 100);
  const sun = new THREE.Group(); sun.position.copy(at); sun.lookAt(eye); fx(sun);
  seaUni.sunAt.value.set(eye.x, eye.z); seaUni.sunTo.value.set(dir.x, dir.z).normalize();
  for (const [r, col, o] of [[5.2, '#fff2b8', 1], [8, '#ffc766', 0.45], [13, '#ff9a55', 0.22]]) sun.add(fx(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, fog: false, depthWrite: false, blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending }))));
  group.add(sun);
  return (k) => { sky.visible = sun.visible = k > 0.01; sky.material.opacity = k; sun.children.forEach((m, i) => { m.material.opacity = [1, 0.45, 0.22][i] * k; }); };
}
let setDusk = null;

// ---- お楽しみ ----
function puffin(x, y, z, a) {
  const parts = [ball(0.2, '#1d1f26', [0, 0.24, 0], [0.85, 1.2, 0.85], null, 10, 8), ball(0.14, '#f6f4ea', [0.08, 0.2, 0], [0.8, 1.2, 0.85], null, 8, 6), ball(0.13, '#1d1f26', [0.02, 0.5, 0], 1, null, 8, 6), ball(0.08, '#f6f4ea', [0.09, 0.5, 0], [0.7, 1, 1.35], null, 8, 6), put(tint(new THREE.ConeGeometry(0.07, 0.17, 6), '#f2782a'), [0.2, 0.48, 0], [0, 0, -Math.PI / 2], [1, 1, 0.6])];
  for (const k of [-0.07, 0.07]) parts.push(ball(0.045, '#f2782a', [0.05, 0.02, k], [1.5, 0.5, 1], null, 6, 4));
  const o = joined(parts, M.soft); o.position.set(x, y, z); o.rotation.y = a; return o;
}
function seal() {
  return joined([cap([-0.45, 0, 0], [0.2, 0.08, 0], 0.27, '#8b8f96'), ball(0.24, '#9a9ea4', [0.45, 0.32, 0]), ball(0.11, '#c9c7c0', [0.66, 0.28, 0]), ball(0.035, '#151515', [0.64, 0.42, 0.12]), ball(0.035, '#151515', [0.64, 0.42, -0.12]), ball(0.04, '#222', [0.77, 0.3, 0]), cap([-0.6, -0.05, 0.12], [-0.85, -0.05, 0.28], 0.08, '#70747c'), cap([-0.6, -0.05, -0.12], [-0.85, -0.05, -0.28], 0.08, '#70747c')], M.soft);
}

function caveLight(group, anim) {
  const t = canvasTex(256, (g, n) => {
    const r = rng(23); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(90,220,255,.55)';
    for (let i = 0; i < 70; i++) { g.lineWidth = 1.5 + r() * 3; const x = r() * n, y = r() * n, q = 9 + r() * 22; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.ellipse(x + dx, y + dy, q, q * (0.45 + r() * 0.4), r() * 3, 0, TAU * (0.5 + r() * 0.4)); g.stroke(); } }
  }, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 1.2);
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 5).rotateX(-Math.PI / 2), m); floor.position.set(78.6, 1.02, 15.5); group.add(floor);
  const pools = [], r = rng(31);
  for (let i = 0; i < 26; i++) pools.push(ball(0.16 + r() * 0.22, r() < 0.7 ? '#7fe6ff' : '#c4fff0', [73.8 + r() * 10, 0.98, i % 2 ? 12.9 + r() * 0.3 : 18.1 + r() * 0.3], [1.4, 0.25, 1], null, 8, 6));
  group.add(joined(pools, new THREE.MeshBasicMaterial({ vertexColors: true })));
  anim.push((time) => { t.offset.set(time * 0.04, Math.sin(time * 0.7) * 0.06); m.opacity = 0.45 + (time % 4 < 1.3 ? 0.45 * Math.sin((time % 4) / 1.3 * Math.PI) : 0); });
}

function eggs(group, anim) {
  const a = puffin(28.3, 0, 10.9, -0.8), b = puffin(31.4, 0, 10.9, -1.4);
  a.position.y = 6.75; b.position.y = 6.2; group.add(a, b);
  const seals = [[21, 19.5], [47, 18.5]].map(([x, z]) => { const s = seal(); s.position.set(x, 0, z); group.add(s); return s; });
  anim.push((t) => { a.rotation.z = Math.sin(t * 2.2) * 0.12; b.rotation.z = Math.sin(t * 1.7 + 2) * 0.12; seals.forEach((s, i) => { s.position.y = 0.05 + Math.max(-0.5, Math.sin(t * 0.55 + i * 2)) * 0.28; s.rotation.y = -0.9 + Math.sin(t * 0.4 + i) * 0.5; }); });
}

export default {
  ground: GROUND,
  trim: null,
  mat(k) {
    const m = { lawn: () => phys({ map: grass(), roughness: 0.92 }), parlor: () => phys({ map: soil(), roughness: 0.85 }), station: () => phys({ map: wet(), roughness: 0.22, metalness: 0.2 }), court: () => phys({ map: wet(), color: '#9fd0d8', roughness: 0.14, metalness: 0.35, emissive: '#0c3440' }) }[k];
    if (m) { const o = m(); o.vertexColors = false; return o; }
    return phys({ map: wet(), roughness: 0.3 });
  },
  side(k) { return phys({ map: rock(), color: k === 'lawn' ? '#8c7a60' : k === 'parlor' ? '#8a6a55' : '#4a525a', roughness: 0.7 }); },
  rails() { return new THREE.Group(); },
  sheet(s, kit) {
    if (s.col) return column(s, kit);
    if (s.skin === 'coat') {
      const t = once('coat', () => canvasTex(512, (g, n) => {
        const r = rng(5); g.fillStyle = '#4f7f6a'; g.fillRect(0, 0, n, n);
        for (let i = 0; i < n; i += 64) { g.fillStyle = 'rgba(30,58,52,.5)'; g.fillRect(i, 0, 22, n); g.fillRect(0, i, n, 22); g.fillStyle = 'rgba(232,198,106,.75)'; g.fillRect(i + 40, 0, 4, n); g.fillRect(0, i + 40, n, 4); }
        g.strokeStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 2600; i++) { const x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y + 7); g.stroke(); }
        // つぎ当てと、大きな縫い目
        for (const [x, y, c] of [[70, 300, '#b5643c'], [330, 110, '#8a6a9a']]) { g.fillStyle = c; g.fillRect(x, y, 100, 88); g.strokeStyle = '#f4ead0'; g.lineWidth = 5; g.setLineDash([11, 10]); g.strokeRect(x + 8, y + 8, 84, 72); g.setLineDash([]); g.lineWidth = 1; }
      }, true));
      const o = new THREE.Group();
      o.add(sheetMesh(s, phys({ map: tiled(t, 1), roughness: 0.95, side: THREE.DoubleSide }), phys({ color: '#35584b', roughness: 0.9, side: THREE.DoubleSide }), kit.anim, 0.25));
      const hem = [], hr = rng(17);
      for (const [z, k] of [[11.8, -1], [18.2, 1]]) {
        for (let x = 65.9; x < 73.2; x += 0.95) hem.push(ball(0.62, hr() < 0.5 ? '#4a7763' : '#5a8c74', [x, 0.68, z + k * 0.12], [1, 0.42, 0.55 + hr() * 0.45], null, 14, 10));
        const c = new THREE.CatmullRomCurve3([65.4, 67.4, 69.4, 71.4, 73.4].map((x, i) => new THREE.Vector3(x, 1.02, z + (i % 2) * k * 0.14)));
        hem.push(tint(new THREE.TubeGeometry(c, 40, 0.11, 7), '#e8c66a'));
      }
      // えりと、そで口
      hem.push(cap([65.5, 0.85, 11.9], [64.2, 0.55, 13.2], 0.55, '#6f9c84', 12), cap([65.5, 0.85, 18.1], [64.2, 0.55, 16.8], 0.55, '#6f9c84', 12));
      o.add(joined(hem, M.soft));
      const buttons = [2, 4.4, 6.8].map((x) => { const b = joined([cyl(0.42, 0.42, 0.1, '#e8c66a', [0, 0.05, 0], null, 18), ball(0.06, '#5a3b22', [-0.1, 0.12, 0]), ball(0.06, '#5a3b22', [0.1, 0.12, 0])], M.plain); b.position.set(65.4 + x, 1, 12.5); o.add(b); return b; });
      kit.anim.push(() => { for (const b of buttons) { const i = Math.round((b.position.x - 65.4) / 8 * s.nu), j = Math.round((b.position.z - 11.8) / 6.4 * s.nv); b.position.y = s.pts[j * (s.nu + 1) + i][1] + 0.02; } });
      return o;
    }
    if (s.skin === 'palm') {
      const t = once('palm', () => {
        const tex = canvasTex(1024, (g, n) => {
          const r = rng(9), X = (x) => (x - 83.9) / 8.2 * n, Y = (z) => (1 - (z - 11.4) / 8.2) * n;
          const soft = (x, z, q, c) => { const k = g.createRadialGradient(X(x), Y(z), 0, X(x), Y(z), q / 8.2 * n); k.addColorStop(0, c); k.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = k; g.fillRect(0, 0, n, n); };
          g.fillStyle = '#eeb08c'; g.fillRect(0, 0, n, n);
          soft(88.3, 15.4, 3.4, 'rgba(178,82,66,.75)');
          for (const [x, z, q] of [[89.6, 12.6, 1.3], [90.9, 14.2, 1.3], [91.2, 16.2, 1.3], [89.9, 18.0, 1.2], [86.8, 17.9, 1.9], [86.2, 13, 1.6]]) { soft(x, z, q, 'rgba(255,206,174,.95)'); soft(x, z, q * 0.5, 'rgba(236,128,108,.3)'); }
          for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,222,196,.2)' : 'rgba(168,84,62,.13)'; g.beginPath(); g.arc(r() * n, r() * n, 2 + r() * 8, 0, TAU); g.fill(); }
          g.lineCap = 'round';
          for (const [c, w, dx] of [['rgba(255,218,194,.7)', 26, -16], ['rgba(255,218,194,.7)', 26, 16], ['#a24e3c', 13, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X(87.6) + dx, Y(11.4)); g.bezierCurveTo(X(88.3) + dx, Y(14), X(87.7) + dx, Y(17), X(88) + dx, Y(19.8)); g.stroke(); }
          const crease = (pts, w) => { for (const [c, lw, dy] of [['rgba(255,222,200,.55)', w * 0.8, w * 0.7], ['#a4513e', w, 0]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1]) + dy); g.bezierCurveTo(X(pts[1][0]), Y(pts[1][1]) + dy, X(pts[2][0]), Y(pts[2][1]) + dy, X(pts[3][0]), Y(pts[3][1]) + dy); g.stroke(); } };
          crease([[85.2, 14.6], [87.4, 14.7], [88, 16.6], [87.3, 19.2]], 15);
          crease([[85.4, 14.3], [87.5, 13.8], [89.4, 14.8], [90.4, 17]], 12);
          crease([[87.4, 12.4], [89.2, 13], [89.9, 14.8], [91.4, 15.2]], 12);
          for (let i = 0; i < 44; i++) { const x = 84.8 + r() * 6.4, z = 12.4 + r() * 6.2, a = 0.6 + r() * 1.6, l = 0.3 + r() * 0.8; crease([[x, z], [x + Math.cos(a) * l * 0.3, z + Math.sin(a) * l * 0.4], [x + Math.cos(a) * l * 0.7, z + Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, z + Math.sin(a) * l]], 3); }
        });
        tex.repeat.set(4 / 8.2, 4 / 8.2); tex.offset.set(-83.9 / 8.2, -11.4 / 8.2); return tex;
      });
      return sheetMesh(s, phys({ map: t, roughness: 0.72, side: THREE.DoubleSide }), phys({ color: '#d8956f', roughness: 0.7, side: THREE.DoubleSide }), kit.anim, 0.4);
    }
    return null;
  },
  mover(m, kit) {
    if (m.skin === 'sheep') {
      const o = new THREE.Group(), black = m.x < 3, s = sheep(rng(3), black); s.scale.setScalar(1.15); o.add(s); o.position.set(m.x, m.y, m.z); o.rotation.y = -0.6 + m.z;
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.scale.set(1 + k, 1 - k, 1 + k); s.rotation.x = Math.sin(t * 1.3 + m.x) * 0.04; });
      return o;
    }
    if (m.skin === 'drip') {
      const o = joined([cyl(0.08, m.r, m.tall, '#5d8894', [0, m.tall / 2, 0], null, 6), ball(0.1, '#bfeef2', [0, m.tall, 0])], M.column); o.position.set(m.x, m.y, m.z); return o;
    }
    return null;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#5f9fd6'], [0.45, '#bfe0ee'], [0.62, '#fff1cf'], [1, '#2f6c74']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 14; k++) glow(r() * W, H * (0.1 + r() * 0.3), W * (0.05 + r() * 0.08), '255,250,238', 0.8, 0.5);
  },
  mood: (() => {
    // 進み具合 x で、朝・荒れる昼・霧・洞くつ・夕日へ移す
    const KEYS = [
      { x: 0, haze: '#dfeaee', sun: '#ffe2b0', sea: '#86a0b0', lit: '#f2f7f8', glow: '#182228', pow: 2.6, env: 0.85, near: 4, far: 42 },
      { x: 24, haze: '#7d93a2', sun: '#dfe8f4', sea: '#1d5c56', lit: '#86c4ae', glow: '#000000', pow: 2.4, env: 0.7, near: -1, far: 27 },
      { x: 50, haze: '#8ea0ae', sun: '#d5e2f0', sea: '#3d6668', lit: '#a9c6c0', glow: '#000000', pow: 2.2, env: 0.7, near: -2, far: 21 },
      { x: 61, haze: '#dbe4e6', sun: '#e8eef4', sea: '#a8b6b8', lit: '#f0f2ea', glow: '#3c4646', pow: 1.7, env: 0.95, near: -6, far: 9 },
      { x: 70, haze: '#dbe4e6', sun: '#e8eef4', sea: '#a8b6b8', lit: '#f0f2ea', glow: '#3c4646', pow: 1.7, env: 0.95, near: -6, far: 10 },
      { x: 76, haze: '#2f6b7c', sun: '#a8e0ea', sea: '#0d6a88', lit: '#74f0ff', glow: '#05384a', pow: 1.9, env: 0.65, near: -2, far: 22 },
      { x: 84, haze: '#f4ac5e', sun: '#ffa24c', sea: '#97712c', lit: '#ffe07c', glow: '#3a2604', pow: 3.2, env: 0.6, near: -3, far: 22 },
    ].map((k) => Object.assign(k, { haze: lin(k.haze), sun: lin(k.sun), sea: lin(k.sea), lit: lin(k.lit), glow: lin(k.glow) }));
    let p = 0, clear = 0, low = false;
    const PLUM = lin('#5b4272'), MIDDLE = new THREE.Vector3(87.9, 2.75, 15.6);
    const eye = new THREE.Vector3(), look = new THREE.Vector3(), from = new THREE.Vector3();
    return (t, w, { sun, haze, scene, camera, ball: b, dt }) => {
      
      p += (b.position.x - p) * Math.min(1, (dt || 0.016) * 3); if (Math.abs(p - b.position.x) > 3) p = b.position.x;
      clear += ((w.done ? 1 : 0) - clear) * Math.min(1, (dt || 0.016) * 1.5);
      let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].x) i++;
      const A = KEYS[i], B = KEYS[i + 1], f = ease(A.x, B.x, p), mix = (k) => A[k] + (B[k] - A[k]) * f;
      haze.color.copy(A.haze).lerp(B.haze, f); seaMat?.color.copy(A.sea).lerp(B.sea, f); seaUni.lit.value.copy(A.lit).lerp(B.lit, f); seaMat?.emissive.copy(A.glow).lerp(B.glow, f); if (scene?.background?.isColor) scene.background.copy(haze.color); sun.color.copy(A.sun).lerp(B.sun, f); sun.intensity = mix('pow'); if (scene) scene.environmentIntensity = mix('env');
      haze.near = mix('near'); haze.far = mix('far') + 40 * clear; // このゲームの霧の深さは見ている所が 0（下と奥が正）
      const q = ease(0.05, 0.9, clear);
      setDusk?.(q); finale = q; seaUni.eve.value = q;
      haze.color.lerp(PLUM, q); haze.far += 50 * q;
      // 玉はお椀の真ん中へ
      if (q > 0) b.position.lerp(MIDDLE, q);
      // ゴール後は低い視点へ。玉の親の座標で決めるので、視点を回していても同じ絵になる
      if (q > 0.001 && b.parent) {
        const d = 30 * (camera.aspect < 1 ? 1.5 : 1);
        b.parent.updateWorldMatrix(true, false);
        look.set(...LOOK); eye.set(...EYE).normalize().multiplyScalar(d).add(look); b.parent.localToWorld(look); b.parent.localToWorld(eye);
        from.set(1, 0.98, 1).setLength(camera.position.length());
        camera.position.copy(from).lerp(eye, q); camera.near = 1; camera.far = 400; camera.updateProjectionMatrix(); camera.lookAt(look.multiplyScalar(q)); low = true;
      } else if (low) { low = false; camera.position.set(1, 0.98, 1).setLength(camera.position.length()); camera.lookAt(0, 0, 0); }
    };
  })(),
  build(kit) {
    const { group, anim } = kit;
    const uni = sea(group, anim, 44, 12);
    const shore = [];
    scenery(group, anim, shore);
    setDusk = dusk(group, anim);
    giant(group, anim);
    hand(group);
    eggs(group, anim);
    caveLight(group, anim);
    // お椀の中で光る玉
    const halo = puffs(group, 3, '#fff6c0', 0.45);
    anim.push((t) => { halo.m.visible = finale > 0.01; [1.3, 2.1, 3.4].forEach((r, i) => halo.set(i, 87.9, 2.75, 15.6, r * finale * (1 + Math.sin(t * 3 + i) * 0.06))); halo.done(); });
    // 水しぶき（立つ柱と潮の穴）
    drops.length = 0; for (let i = 0; i < 520; i++) drops.push(null); splashAt = 0;
    const m = puffs(group, 520 + 260, '#eefaf8', 0.55), rnd = rng(8), dot = new THREE.Object3D();
    const jet = Array.from({ length: 260 }, () => [rnd(), rnd() * TAU, rnd()]);
    // 岩にあたる泡の帯
    const cols = kit.world.level.sheets.filter((s) => s.col).map((s) => s.col);
    const foam = new THREE.InstancedMesh(surfRing(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), cols.length + shore.length);
    foam.frustumCulled = false; fx(foam); group.add(foam);
    anim.push((t, w) => {
      uni.amp.value = 0.09 + 0.17 * ease(18, 40, w.ball.x) * (1 - ease(64, 80, w.ball.x));
      const ring = (i, x, z, sc) => { const k = sc * (1 + Math.sin(t * 2.4 + x + z) * 0.08); dot.position.set(x, uni.amp.value * swell(x, z, t) + 0.05, z); dot.rotation.set(0, (i % 6) * Math.PI / 3, 0); dot.scale.setScalar(k); dot.updateMatrix(); foam.setMatrixAt(i, dot.matrix); };
      cols.forEach((c, i) => ring(i, c.x, c.z, c.off + c.h > 0.2 ? 1 : 0));
      shore.forEach(([x, z, sc], i) => ring(cols.length + i, x, z, sc));
      foam.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 520; i++) {
        const q = drops[i], a = q ? t - q.t0 : 9, y = q ? q.y + q.vy * a - 6 * a * a : -1;
        const size = q && a >= 0 && y > -0.2 ? q.s * Math.max(0, 1.3 - a) : 0;
        if (q) m.set(i, q.x + q.vx * a, y, q.z + q.vz * a, size); else m.set(i, 0, -9, 0, 0);
      }
      // 潮の穴と、オルガンの柱の根もと
      const ph = (w.t % 2.6) / 2.6, up = ph < 0.3 ? Math.sin(ph / 0.3 * Math.PI) : 0, wave = ph < 0.5 ? Math.sin(ph / 0.5 * Math.PI) : 0;
      jet.forEach(([u, a, v], i) => {
        const hole = i < 130, f = (u + t * 1.9) % 1;
        if (hole) m.set(520 + i, 30.4 + Math.cos(a) * (0.12 + f * 0.5 * v), 3.35 + f * 4.2 * up, 15.04 + Math.sin(a) * (0.12 + f * 0.5 * v), 0.12 + up * (0.6 - f * 0.3) + (i < 14 ? 0.15 : 0));
        else m.set(520 + i, 26 + v * 7.4, 0.2 + f * 3.6 * wave * (0.4 + u), 11.6 + Math.sin(a) * 0.4, wave * (0.6 - f * 0.4));
      });
      m.done();
    });
  },
};
