// ガラス工房の見た目。暗い工房に、熱と硝子の光を置く
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = 6;
const clock = { value: 0 }, dawn = { value: 0 }, wave = { value: -1 }, heatU = { value: 1 };
const GOAL = new THREE.Vector3(-14, 21.4, -1);
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (a, b, v) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };
const V3 = (p) => new THREE.Vector3(...p);
const PALETTE = ['#2f7dff', '#ff8a2a', '#e8335a', '#38d6b0', '#ffd34d', '#a86bff', '#eef6ff'];

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c);
  for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); return q;
};
const block = (w, h, d, p, c, r) => tint(put(new THREE.BoxGeometry(w, h, d), p, r), c);
const pole = (r0, r1, h, p, c, k = 10, r) => tint(put(new THREE.CylinderGeometry(r0, r1, h, k), p, r), c);
const orb = (rad, p, c, s, a = 10, b = 7) => tint(put(new THREE.SphereGeometry(rad, a, b), p, [0, 0, 0], s), c);
const tube = (pts, r, c, seg = 24, k = 6) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k), c);
const joined = (list, m, shadow = false) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();
const made = {};
const once = (k, f) => (made[k] ||= f());

// ───── 床の絵（4×4 マス。色は頂点色が持つので明暗だけ）
const pic = (k, draw) => once('pic-' + k, () => canvasTex(1024, (g, s) => draw(g, s, rng(k.length * 977 + 11))));
const gray = (v) => `rgb(${v},${v},${v})`;
const speckle = (g, s, r, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(r() * s, r() * s, 2 + r() * 5, 2 + r() * 5); } };
const TEX = {
  station: () => pic('brick', (g, s, r) => { g.fillStyle = gray(110); g.fillRect(0, 0, s, s); const h = s / 12, w = s / 6; for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { g.fillStyle = gray(178 + r() * 70 | 0); g.fillRect(i * w + (j & 1) * w / 2 + 4, j * h + 4, w - 8, h - 8); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i * w + (j & 1) * w / 2 + 4, j * h + 4, w - 8, 5); } speckle(g, s, r, 2600, 0.14); }),
  chute: () => pic('iron', (g, s, r) => { g.fillStyle = gray(170); g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 6) { g.fillStyle = gray(150 + r() * 60 | 0); g.fillRect(x, 0, 3, s); } for (let x = 0; x < s; x += s / 4) { g.fillStyle = gray(80); g.fillRect(x, 0, 8, s); g.fillStyle = gray(238); g.fillRect(x + 8, 0, 4, s); for (let y = 32; y < s; y += 64) { g.fillStyle = gray(245); g.beginPath(); g.arc(x + 34, y, 11, 0, TAU); g.fill(); g.strokeStyle = gray(60); g.lineWidth = 4; g.stroke(); } } speckle(g, s, r, 1400, 0.1); }),
  court: () => pic('slate', (g, s, r) => { const q = s / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = gray(150 + r() * 60 | 0); g.fillRect(i * q, j * q, q, q); g.strokeStyle = '#e9c372'; g.lineWidth = 8; g.strokeRect(i * q + 6, j * q + 6, q - 12, q - 12); g.strokeStyle = gray(210); g.lineWidth = 3; g.beginPath(); g.arc(i * q + q / 2, j * q + q / 2, q * 0.24, 0, TAU); g.stroke(); for (let k = 0; k < 34; k++) { g.fillStyle = PALETTE[r() * 7 | 0]; g.beginPath(); g.arc(i * q + r() * q, j * q + r() * q, 2 + r() * r() * 9, 0, TAU); g.fill(); } } speckle(g, s, r, 2600, 0.15); }),
  vine: () => pic('rods', (g, s, r) => { for (let i = 0; i < 24; i++) { const h = s / 24, q = g.createLinearGradient(0, i * h, 0, (i + 1) * h); q.addColorStop(0, gray(90)); q.addColorStop(0.3, gray(255)); q.addColorStop(0.55, gray(205)); q.addColorStop(1, gray(70)); g.fillStyle = q; g.fillRect(0, i * h, s, h); for (let k = 0; k < 7; k++) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; const x = r() * s; g.beginPath(); g.moveTo(x, i * h + 4); g.lineTo(x + h, (i + 1) * h - 4); g.stroke(); } } }),
  tower: () => pic('tile', (g, s, r) => { g.fillStyle = gray(236); g.fillRect(0, 0, s, s); const q = s / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = gray(165 + r() * 80 | 0); g.beginPath(); g.roundRect(i * q + 6, j * q + 6, q - 12, q - 12, 20); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(i * q + 18, j * q + 16, q - 50, 7); if ((i + j) % 4 === 0) { g.strokeStyle = gray(255); g.lineWidth = 6; for (const k of [0.16, 0.3]) { g.beginPath(); g.arc(i * q + q / 2, j * q + q / 2, q * k, 0, TAU); g.stroke(); } } } }),
  bed: () => pic('kiln', (g, s, r) => { g.fillStyle = gray(95); g.fillRect(0, 0, s, s); const q = s / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = gray(170 + r() * 70 | 0); g.fillRect(i * q + 5, j * q + 5, q - 10, q - 10); for (let k = 0; k < 3; k++) { g.fillStyle = gray(115); g.fillRect(i * q + 18, j * q + 26 + k * 32, q - 36, 10); } } speckle(g, s, r, 3200, 0.2); }),
  cloth: () => pic('leather', (g, s, r) => { g.fillStyle = gray(190); g.fillRect(0, 0, s, s); speckle(g, s, r, 9000, 0.11); const q = s / 4; g.setLineDash([16, 12]); for (let i = 0; i <= 4; i++) { g.strokeStyle = gray(90); g.lineWidth = 12; g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, s); g.moveTo(0, i * q); g.lineTo(s, i * q); g.stroke(); } g.strokeStyle = gray(255); g.lineWidth = 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.strokeRect(i * q + 22, j * q + 22, q - 44, q - 44); }),
  parlor: () => pic('parquet', (g, s, r) => { const q = s / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const flat = (i + j) & 1; for (let k = 0; k < 4; k++) { g.fillStyle = gray(160 + r() * 85 | 0); if (flat) g.fillRect(i * q, j * q + k * q / 4 + 1, q - 2, q / 4 - 2); else g.fillRect(i * q + k * q / 4 + 1, j * q, q / 4 - 2, q - 2); } } speckle(g, s, r, 1800, 0.08); g.strokeStyle = '#f3cc7a'; g.lineWidth = 7; for (let i = 0; i <= 2; i++) { g.strokeRect(i * s / 2 - 3, -9, 6, s + 18); g.strokeRect(-9, i * s / 2 - 3, s + 18, 6); } }),
  sweets: () => pic('marble', (g, s, r) => { g.fillStyle = gray(236); g.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(90,90,110,${0.08 + r() * 0.22})`; g.lineWidth = 1 + r() * 5; let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo((x += r() * 90 - 30), (y += r() * 70 - 35)); g.stroke(); } const q = s / 4; g.strokeStyle = '#e2b354'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.lineWidth = 8; g.strokeRect(i * q + 4, j * q + 4, q - 8, q - 8); g.save(); g.translate(i * q + q / 2, j * q + q / 2); g.rotate(Math.PI / 4); g.lineWidth = 4; g.strokeRect(-26, -26, 52, 52); g.restore(); } }),
};
const floorMat = (n) => once('floor-' + n, () => {
  const map = (TEX[n] || TEX.station)();
  const set = { chute: { metalness: 0.75, roughness: 0.36 }, vine: { roughness: 0.14, clearcoat: 1, metalness: 0.15 }, tower: { roughness: 0.18, clearcoat: 1 }, sweets: { roughness: 0.16, clearcoat: 1 }, parlor: { roughness: 0.34, clearcoat: 0.6 } }[n] || { roughness: 0.72 };
  return phys({ map, bumpMap: map, bumpScale: 1.2, vertexColors: true, ...set });
});
const SIDE = { station: '#8c4430', chute: '#38343c', court: '#4a4358', vine: '#2c3566', tower: '#1d6a72', bed: '#7a3b22', cloth: '#54302a', parlor: '#6a3f26', sweets: '#8a7a86' };
const sideMat = (n) => once('side-' + n, () => phys({ map: TEX.station(), bumpMap: TEX.station(), bumpScale: 2, color: SIDE[n] || SIDE.station, roughness: 0.75, side: THREE.DoubleSide }));

// ───── 材質
const M = {
  paint: () => once('paint', () => phys({ roughness: 0.62, vertexColors: true })),
  wood: () => once('wood', () => phys({ map: TEX.parlor(), roughness: 0.55, vertexColors: true })),
  metal: () => once('metal', () => phys({ metalness: 0.9, roughness: 0.28, vertexColors: true })),
  glass: () => once('glass', () => phys({ roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.55, vertexColors: true, envMapIntensity: 2.2, depthWrite: false })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.1, 2.1, 2.1) })),
};
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\n';
const VERT = 'varying vec2 q;void main(){q=uv;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}';
const glsl = (frag, uniforms = {}, set = {}) => new THREE.ShaderMaterial({ uniforms: { t: clock, k: dawn, ...uniforms }, vertexShader: VERT, fragmentShader: 'uniform float t,k;varying vec2 q;\n' + NOISE + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...set });
const soft = (c, a, pow = 2, keep = false) => once('soft' + c + a + pow + keep, () => glsl(`uniform vec3 c;void main(){float d=length(q-.5)*2.;float a=pow(max(0.,1.-d),${pow.toFixed(1)})*${a.toFixed(2)}${keep ? '' : '*(1.-.93*k)'};gl_FragColor=vec4(c*a,a);}`, { c: { value: lin(c) } }));
const halo = (c, a, r, keep) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), soft(c, a, 2, keep))); o.quaternion.copy(FACING); return o; };
const pool = (c, a, w, d, p, ry = 0, keep = false) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), soft(c, a, 1.4, keep))); o.position.set(...p); o.rotation.y = ry; return o; };

// ───── 棚の玉。各面の表紙を 1 枚にまとめて、硝子の中に映す
const COLS = 8;
const atlas = () => once('atlas', () => {
  const list = (window.KatamukiStages || []).filter((s) => s.id !== 'garasu').slice(0, COLS * COLS), c = document.createElement('canvas'), S = 192;
  c.width = c.height = COLS * S;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c), cell = (i) => [(i % COLS) * S, Math.floor(i / COLS) * S];
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  list.forEach((s, i) => {
    const [x, y] = cell(i), sky = s.look?.sky || ['#345', '#123', '#000'], q = g.createLinearGradient(0, y, 0, y + S);
    q.addColorStop(0, sky[0]); q.addColorStop(0.55, sky[1]); q.addColorStop(1, s.look?.floor?.[0] || sky[2]); g.fillStyle = q; g.fillRect(x, y, S, S);
    const img = new Image();
    img.onload = () => { const m = Math.min(img.width, img.height); g.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, x, y, S, S); clearTimeout(made.later); made.later = setTimeout(() => { tex.needsUpdate = true; }, 150); };
    img.src = tilkoroPic(s.id);
  });
  tex.needsUpdate = true;
  return { tex, n: Math.max(1, list.length) };
});
const marbleMat = () => once('marble', () => new THREE.ShaderMaterial({
  uniforms: { map: { value: atlas().tex }, t: clock, k: dawn, w: wave, goal: { value: GOAL } },
  vertexShader: `attribute float cell;attribute vec3 hue;uniform float w;uniform vec3 goal;varying vec3 n,c,hu;varying float lit,seed;
void main(){mat4 m=modelMatrix*instanceMatrix;vec3 o=m[3].xyz;n=normalize(mat3(viewMatrix)*mat3(m)*normal);seed=fract(cell*.137+o.z*.31+o.y*.77);c=vec3(mod(cell,${COLS}.),floor(cell/${COLS}.),0.);hu=hue;
float d=distance((instanceMatrix*vec4(0,0,0,1)).xyz,goal);lit=w<0.?0.:smoothstep(0.,3.,w*13.-d);gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D map;uniform float t,k;varying vec3 n,c,hu;varying float lit,seed;
void main(){vec3 N=normalize(n);float z=max(N.z,0.),rim=pow(1.-z,2.2);
vec2 p=N.xy*(.34+.3*(1.-z))+.5;vec3 col=texture2D(map,vec2((c.x+p.x)/${COLS}.,1.-(c.y+1.-p.y)/${COLS}.)).rgb*(.72+.5*z);
col=mix(col,hu*.9,rim*.9);
float spec=pow(max(dot(N,normalize(vec3(-.45,.6,.66))),0.),70.)*2.4+pow(max(dot(N,normalize(vec3(.5,.35,.8))),0.),240.)*2.;
float caus=pow(max(dot(N,normalize(vec3(.35,-.72,.6))),0.),9.);
col+=spec+hu*caus*(.55+.25*sin(t*1.3+seed*9.));
col+=(hu*.5+vec3(.22,.15,.06))*lit*(.3+.25*sin(t*2.4+seed*20.))+rim*vec3(.9,.65,.35)*lit;
gl_FragColor=vec4(col,1.);}`,
}));
// list: {p:[x,y,z], r:半径}。表紙は置いた順に回す
const marbles = (list, from = 0) => {
  const g = new THREE.SphereGeometry(1, 16, 11), n = atlas().n, r = rng(5 + from), cell = new Float32Array(list.length), hue = new Float32Array(list.length * 3), c = new THREE.Color();
  list.forEach((q, i) => { cell[i] = (from + i * 7) % n; c.set(PALETTE[r() * PALETTE.length | 0]).toArray(hue, i * 3); });
  g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 1)); g.setAttribute('hue', new THREE.InstancedBufferAttribute(hue, 3));
  const o = new THREE.InstancedMesh(g, marbleMat(), list.length);
  list.forEach((q, i) => o.setMatrixAt(i, place(q.p, [0, 0, 0], q.r)));
  o.frustumCulled = false; return o;
};

// ───── 玉そのもの。硝子の殻、ねじれた芯、泡、色の粒
const R = 0.3;
const twist = (turns, width, phase, c) => {
  const g = new THREE.PlaneGeometry(1, 1, 4, 24), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) { const u = A.getX(i) * 2, v = A.getY(i) * 2, a = v * turns + phase, w = Math.sqrt(Math.max(0, 1 - v * v * 0.92)) * width; A.setXYZ(i, Math.cos(a) * (w * (u + 1) / 2 + 0.025), v * R * 0.86, Math.sin(a) * (w * (u + 1) / 2 + 0.025)); }
  g.computeVertexNormals(); return tint(g, c);
};
const makeBall = () => {
  const g = new THREE.Group(), heat = heatU;
  const core = new THREE.Mesh(mergeGeometries([twist(3.4, 0.2, 0, '#1f7bff'), twist(3.4, 0.17, TAU / 3, '#ff3d7a'), twist(3.4, 0.15, 2 * TAU / 3, '#ffd23a')]), new THREE.ShaderMaterial({
    uniforms: { t: clock, hot: heat }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 color;varying vec3 c,p;void main(){c=color;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,hot;varying vec3 c,p;' + NOISE + 'void main(){float n=vn(p.xy*14.+t*1.7)+vn(p.yz*19.-t);vec3 fire=mix(vec3(1.8,.16,.01),vec3(4.,1.9,.4),smoothstep(.7,1.5,n));gl_FragColor=vec4(mix(c*1.35+.08,fire,hot),1.);}',
  }));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.ShaderMaterial({
    uniforms: { t: clock, hot: heat }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 n,p;void main(){n=normalize(normalMatrix*normal);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,hot;varying vec3 n,p;${NOISE}
void main(){vec3 N=normalize(n);float z=max(N.z,0.),rim=pow(1.-z,2.);
float s=pow(max(dot(N,normalize(vec3(-.45,.62,.64))),0.),60.)*3.+pow(max(dot(N,normalize(vec3(.62,.28,.73))),0.),200.)*2.2+pow(max(dot(N,normalize(vec3(.3,-.75,.58))),0.),12.)*.55;
vec3 cool=mix(vec3(.45,.75,1.),vec3(1.5,1.6,1.8),rim)+s;float ca=.04+rim*.9+min(s,1.)*.9;
float m=vn(p.xy*11.+t)*vn(p.zy*9.-t*.7);vec3 fire=mix(vec3(1.3,.08,0.),vec3(3.4,1.3,.2),clamp(m*2.4+rim*.7,0.,1.))+s;float ha=.5+rim*.5;
gl_FragColor=vec4(mix(cool,fire,hot),mix(ca,ha,hot));}`,
  }));
  core.castShadow = true; shell.renderOrder = 3;
  const bub = [], r = rng(3);
  for (let i = 0; i < 14; i++) { const a = r() * TAU, y = r() * 2 - 1, q = Math.sqrt(1 - y * y), d = R * (0.45 + r() * 0.42); bub.push({ p: [Math.cos(a) * q * d, y * d, Math.sin(a) * q * d], s: 0.008 + r() * r() * 0.022 }); }
  const bubbles = many(new THREE.SphereGeometry(1, 8, 6), once('bub', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.8, 2) })), bub);
  const grain = [];
  for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + 0.5) / 46, q = Math.sqrt(1 - y * y), a = i * 2.39996; grain.push({ p: [Math.cos(a) * q, y, Math.sin(a) * q], s: 0.016 + r() * 0.018, c: PALETTE[r() * 6 | 0] }); }
  const frit = many(new THREE.IcosahedronGeometry(1, 0), once('frit', () => phys({ roughness: 0.1, clearcoat: 1, emissive: '#222222' })), grain);
  g.add(core, bubbles, frit, shell);
  g.traverse((o) => { o.userData.modern = true; o.userData.fx = o !== core; });
  let shown = -1;
  g.userData.grains = (k) => {
    const n = Math.round(clamp(k) * grain.length);
    if (n === shown) return; shown = n;
    grain.forEach((q, i) => frit.setMatrixAt(i, place(q.p.map((v) => v * R * 0.985), [i, i * 2, 0], i < n ? q.s : 0))); frit.instanceMatrix.needsUpdate = true;
  };
  g.userData.grains(0);
  return g;
};

// ───── 仕掛け
const MOVER = {
  'frit-cobalt': (m) => heap(m, '#2f6dff'), 'frit-amber': (m) => heap(m, '#ff9a22'), 'frit-ruby': (m) => heap(m, '#e42b55'),
  'marble-a': (m, kit) => stand(m, kit, 3), 'marble-b': (m, kit) => stand(m, kit, 11),
  polish(m, kit) {
    const o = new THREE.Group(), spin = new THREE.Group(), r = m.r, list = [pole(r, r, 0.22, [0, -0.12, 0], '#8a5a34', 48), pole(r * 0.93, r * 0.93, 0.02, [0, -0.012, 0], '#c79a6a', 48)];
    for (const k of [0.3, 0.55, 0.8]) list.push(tint(put(new THREE.TorusGeometry(r * k, 0.028, 6, 56), [0, 0.002, 0], [Math.PI / 2, 0, 0]), '#5a3418'));
    for (let i = 0; i < 8; i++) list.push(block(r * 0.6, 0.014, 0.09, [Math.cos(i * TAU / 8) * r * 0.62, 0.004, -Math.sin(i * TAU / 8) * r * 0.62], '#efd8b0', [0, i * TAU / 8, 0]));
    spin.add(joined(list, M.paint())); spin.add(joined([tint(put(new THREE.TorusGeometry(r, 0.07, 8, 64), [0, -0.04, 0], [Math.PI / 2, 0, 0]), '#e2ad45'), pole(0.22, 0.26, 0.05, [0, 0.01, 0], '#ffd070', 20), pole(0.2, 0.26, 3, [0, -1.7, 0], '#9a7030')], M.metal()));
    const stars = [];
    for (let i = 0; i < 6; i++) { const s = halo('#fff4d0', 1, 0.14); o.add(s); stars.push(s); }
    o.add(spin); o.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { spin.rotation.y = m.yaw || 0; const b = w.ball, on = Math.hypot(b.x - m.x, b.z - m.z) < r && Math.abs(b.y - m.y - R) < 0.2; stars.forEach((s, i) => { const u = (t * 2.3 + i / 6) % 1; s.visible = on && u < 0.6; s.position.set(b.x - m.x + Math.cos(i * 2.1 + t * 3) * (0.25 + u * 0.6), 0.1 + u * 0.7, b.z - m.z + Math.sin(i * 2.1 + t * 3) * (0.25 + u * 0.6)); s.scale.setScalar(Math.sin(u / 0.6 * Math.PI) + 0.01); }); });
    return o;
  },
  damper(m, kit) {
    const o = new THREE.Group(), h = m.tall;
    o.add(joined([pole(m.r, m.r * 1.06, h, [0, h / 2, 0], '#5a5560', 20), tint(put(new THREE.TorusGeometry(m.r * 1.02, 0.045, 6, 28), [0, h - 0.06, 0], [Math.PI / 2, 0, 0]), '#d8a048'), orb(0.12, [0, h + 0.08, 0], '#d8a048')], M.metal(), true));
    o.add(joined([tint(put(new THREE.TorusGeometry(m.r * 1.04, 0.05, 6, 28), [0, h * 0.42, 0], [Math.PI / 2, 0, 0]), '#ff7a22')], M.glow()));
    kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  blowpipe(m, kit) {
    const o = new THREE.Group(), x = m.x, y = m.y, z = m.z;
    const pad = joined([tint(put(new THREE.TorusGeometry(m.r * 0.8, 0.07, 8, 40), [0, 0.03, 0], [Math.PI / 2, 0, 0]), '#e8b050'), tint(put(new THREE.TorusGeometry(m.r * 0.42, 0.04, 8, 32), [0, 0.02, 0], [Math.PI / 2, 0, 0]), '#e8b050'),
      tube([[0.2, -0.15, 0], [0.5, -0.2, 0.9], [0.3, -0.05, 1.9], [-0.1, 0.5, 2.7]], 0.085, '#e8b050'), tint(put(new THREE.TorusGeometry(0.17, 0.06, 8, 24), [-0.1, 0.5, 2.7], [1.0, 0, 0]), '#b87828')], M.metal());
    const bag = new THREE.Mesh(tint(new THREE.SphereGeometry(0.55, 24, 16), '#a0432c'), M.paint()); bag.position.set(0.5, -0.1, 2.0);
    const ribs = [0, 1, 2].map((i) => { const q = new THREE.Mesh(tint(new THREE.TorusGeometry(0.55 - i * 0.02, 0.035, 6, 32), '#e8b050'), M.metal()); q.rotation.y = 0; bag.add(q); q.position.z = (i - 1) * 0.28; q.scale.setScalar(i === 1 ? 1.02 : 0.85); return q; });
    const puffs = []; for (let i = 0; i < 8; i++) { const s = halo('#cfe6ff', 0.8, 0.45); s.visible = false; o.add(s); puffs.push(s); }
    o.add(pad, bag); o.position.set(x, y, z);
    kit.anim.push((t, w) => {
      const a = w.t - m.hit, k = a >= 0 && a < 0.9 ? Math.exp(-a * 5) * Math.cos(a * 14) : 0.05 * Math.sin(t * 1.6);
      bag.scale.set(1 + k * 0.25, 1 - k * 0.6, 1 + k * 0.1); pad.position.y = k * 0.06;
      puffs.forEach((s, i) => { s.visible = a >= 0 && a < 0.8; const u = a * 2.4 - i * 0.08; s.position.set(m.dir[0] * u * 1.8 + Math.sin(i * 5) * u * 0.4, 0.3 + u * 1.6, m.dir[1] * u * 1.8 + Math.cos(i * 3) * u * 0.4); s.scale.setScalar(Math.max(0.01, (1 - a) * (0.6 + u))); });
    });
    return o;
  },
  basket(m, kit) {
    const o = new THREE.Group(), w = m.hw, list = [pole(w * 1.35, w * 1.2, 0.14, [0, -0.09, 0], '#b8802c', 32), pole(w * 0.7, 0.1, 0.5, [0, -0.4, 0], '#8a5a20', 24), tint(put(new THREE.TorusGeometry(w * 1.3, 0.05, 6, 48), [0, -0.01, 0], [Math.PI / 2, 0, 0]), '#ffd070')];
    // 床は玉より広い円盤。柱は角の 4 本と、奥の 2 面の格子だけ
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1]]) list.push(pole(0.045, 0.045, 1.8, [a * w, 0.9, b * w], '#e8b450', 8), orb(0.09, [a * w, 1.84, b * w], '#ffd070'));
    for (let i = 1; i < 6; i++) list.push(pole(0.016, 0.016, 0.85, [-w, 0.42, -w + i * w / 3], '#d8a048', 5));
    list.push(tube([[-w, 1.8, -w], [-w * 0.3, 2.35, -w * 0.3], [w, 1.8, -w]], 0.028, '#e8b450'), tube([[-w, 1.8, -w], [-w * 0.3, 2.35, -w * 0.3], [-w, 1.8, w]], 0.028, '#e8b450'));
    o.add(joined(list, M.metal()));
    const door = [0, 1].map((e) => { const d = m.sides[e], g = new THREE.Group(), bar = [block(w * 1.9, 0.06, 0.06, [0, 0.62, 0], '#ffd070'), block(w * 1.9, 0.06, 0.06, [0, 0.12, 0], '#ffd070')]; for (let i = 0; i < 6; i++) bar.push(pole(0.022, 0.022, 0.6, [-w * 0.9 + i * w * 0.36, 0.34, 0], '#d8a048', 5)); g.add(joined(bar, M.metal())); g.position.z = d === 'n' ? -w : w; g.userData.d = d; o.add(g); return g; });
    const cable = joined([pole(0.02, 0.02, 9, [-w * 0.3, 6.85, -w * 0.3], '#caa060', 6), tint(put(new THREE.TorusGeometry(0.2, 0.05, 6, 20), [-w * 0.3, 2.4, -w * 0.3], [0, Math.PI / 4, 0]), '#e8b450')], M.metal());
    o.add(cable);
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const d of door) d.position.y += (((m.open || '').includes(d.userData.d) ? -0.72 : 0) - d.position.y) * 0.18; });
    return o;
  },
};
const heap = (m, c) => {
  const r = rng(c.length * 7 + m.x * 10), list = [];
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * m.r, y = (1 - d / m.r) * m.tall * 0.85; list.push({ p: [Math.cos(a) * d, y * r() + 0.04, Math.sin(a) * d], r: [r() * 3, r() * 3, 0], s: 0.05 + r() * 0.07, c }); }
  const o = new THREE.Group(); o.add(many(new THREE.OctahedronGeometry(1, 0), once('grit', () => phys({ roughness: 0.08, clearcoat: 1, metalness: 0.2, emissive: '#101010' })), list));
  o.add(joined([tint(put(new THREE.TorusGeometry(m.r, 0.045, 6, 32), [0, 0.03, 0], [Math.PI / 2, 0, 0]), '#e8b450')], M.metal()));
  o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); return o;
};
const stand = (m, kit, from) => {
  const o = new THREE.Group();
  o.add(joined([pole(m.r * 0.6, m.r, 0.22, [0, 0.11, 0], '#d8a048', 20)], M.metal(), true), marbles([{ p: [0, m.tall - 0.12, 0], r: m.r * 0.98 }], from));
  o.position.set(m.x, m.y, m.z); return o;
};

// ───── 背景の組み立て
function workshop(kit, add, paint, metal, glass, glow) {
  const r = rng(41), floor = [], rods = [], jars = [], vases = [], lamps = [];
  // 下の土間。敷石と敷物、道具と硝子の棚
  const flags = pic('flags', (g, s, q) => { g.fillStyle = gray(70); g.fillRect(0, 0, s, s); const h = s / 8; for (let j = 0; j < 8; j++) for (let x = -(j % 3) * 60; x < s;) { const w = 100 + q() * 150; g.fillStyle = gray(150 + q() * 90 | 0); g.beginPath(); g.roundRect(x + 4, j * h + 4, w - 8, h - 8, 18); g.fill(); x += w; } speckle(g, s, q, 6000, 0.14); });
  const base = new THREE.PlaneGeometry(150, 150, 30, 30).rotateX(-Math.PI / 2), A = base.attributes.position, col = new Float32Array(A.count * 3), c = new THREE.Color(), U = base.attributes.uv;
  for (let i = 0; i < A.count; i++) { const x = A.getX(i) + 6, z = A.getZ(i) + 14, n = Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.23 - x * 0.11); c.set(z < 0 ? (x > 0 ? '#9a3c1c' : '#2c3c78') : x < 0 ? (z < 6 ? '#2c3c78' : '#7a5a2c') : z < 14 ? '#66407a' : x > 10 || z < 22 ? '#14606e' : '#82442c'); c.multiplyScalar(n > 0.4 ? 1.2 : n < -0.5 ? 0.75 : 1); c.toArray(col, i * 3); U.setXY(i, x / 9, z / 9); }
  base.setAttribute('color', new THREE.BufferAttribute(col, 3)); put(base, [6, GROUND, 14]);
  add(joined([base], once('ground', () => phys({ map: flags, bumpMap: flags, bumpScale: 2, roughness: 0.55, vertexColors: true }))));
  for (const [x, z, w, d, c1, c2] of [[8, 6, 7, 11, '#7a2230', '#d8a048'], [25, 18, 6, 9, '#1c4a6a', '#e0c070'], [-2, 34, 10, 6, '#2c5a40', '#d8b060'], [22, 34, 8, 8, '#5a2a60', '#e0b868'], [-13, 10, 7, 12, '#1c3a7a', '#e0c070'], [28, 0, 9, 8, '#6a3a1a', '#f0c878']]) {
    paint.push(block(w, 0.06, d, [x, GROUND + 0.04, z], c2), block(w - 0.5, 0.06, d - 0.5, [x, GROUND + 0.07, z], c1), block(w - 1.4, 0.06, d - 1.4, [x, GROUND + 0.09, z], c2), block(w - 1.7, 0.06, d - 1.7, [x, GROUND + 0.11, z], c1));
    for (let i = 0; i < 3; i++) paint.push(block(1, 0.04, 1, [x, GROUND + 0.14, z + (i - 1) * d * 0.25], c2, [0, Math.PI / 4, 0]));
  }
  // 色の光が床に落ちる
  for (let i = 0; i < 34; i++) { const x = -18 + r() * 48, z = -10 + r() * 52, c3 = PALETTE[r() * 6 | 0], w = 2.5 + r() * 3.5; add(pool(c3, 0.3, w, w * 0.62, [x, GROUND + 0.18 + i * 0.001, z], 0.6 + r() * 0.4)); }
  // 炉の下は溶けた硝子の樋
  const lava = glsl('void main(){float n=vn(vec2(q.x*12.-t*.8,q.y*2.))*.75+vn(vec2(q.x*30.-t*1.4,q.y*4.))*.25;vec3 c=mix(vec3(.16,.02,0.),vec3(2.2,.62,.04),smoothstep(.3,.75,n));gl_FragColor=vec4(c,1.);}', {}, { blending: THREE.NormalBlending, transparent: false, depthWrite: true });
  for (const [z, x0] of [[-9, -4], [-14, -10], [-19, -2]]) { const path = (lift, side) => Array.from({ length: 40 }, (_, i) => [x0 + i * 0.6, GROUND + lift, z + side + Math.sin(i * 0.35 + z) * 1.6]); add(fx(new THREE.Mesh(tube(path(0.14, 0), 0.34, '#ffffff', 80, 8), lava))); for (const side of [-0.5, 0.5]) paint.push(tube(path(0.24, side), 0.2, '#4a3430', 60, 6)); }
  for (const [x, z] of [[-2, -9], [8, -14], [1, -19], [17, -10]]) add(pool('#ff6a18', 0.6, 8, 6, [x, GROUND + 0.3, z]));
  // 色の台の下は顔料の山
  [[9, 3, 1.8], [6.5, 6, 1.2], [8, 10, 1.5], [24, 6, 1.7], [26, 10, 1.3], [5, 1, 1.1], [23, 1, 1.4], [10, 14, 1.1], [27, 3, 1], [3.5, 9, 1.4]].forEach(([x, z, k], i) => { const c5 = PALETTE[i % 6]; paint.push(orb(1.2 * k, [x, GROUND, z], c5, [1, 0.42, 0.9], 9, 6), orb(0.65 * k, [x + 0.2 * k, GROUND + 0.35 * k, z - 0.1 * k], c5, [1, 0.6, 1], 7, 5)); for (let n = 0; n < 16; n++) { const a = n * 2.4, d = (1.3 + (n % 4) * 0.2) * k; paint.push(orb(0.09 + (n % 3) * 0.04, [x + Math.cos(a) * d, GROUND + 0.2, z + Math.sin(a) * d], c5, [1, 1, 1], 5, 4)); } paint.push(tube([[x + 0.3 * k, GROUND + 0.45 * k, z], [x + 1.3 * k, GROUND + 0.55 * k, z + 0.5 * k], [x + 2.1 * k, GROUND + 0.9 * k, z + 0.8 * k]], 0.07, '#8a5a36', 8, 5), orb(0.28 * k, [x + 0.3 * k, GROUND + 0.45 * k, z], '#b8b8c0', [1, 0.4, 1], 10, 6)); add(pool(c5, 0.5, 4.2 * k, 3.4 * k, [x, GROUND + 0.24 + i * 0.002, z])); });
  // 水場の下は水路と水鏡
  const ripple = glsl('void main(){vec2 p=(q-.5)*2.;float d=length(p);if(d>1.)discard;float n=vn(q*9.+vec2(t*.5,t*.3))+vn(q*17.-vec2(t*.4,0.));float c=pow(max(0.,1.-abs(n-1.)*3.),2.)*(1.-d*.6);float moon=smoothstep(.5,0.,length(p-vec2(-.25,-.2)));gl_FragColor=vec4(mix(vec3(.004,.03,.06),vec3(.08,.3,.4),c)+moon*vec3(.08,.16,.24),.95*smoothstep(1.,.93,d));}', {}, { blending: THREE.NormalBlending });
  for (const [x, z, w, d] of [[7, 17, 7, 5], [10, 24, 5, 8], [24, 18, 6, 9], [3, 15, 4, 4], [25, 30, 7, 5]]) { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), ripple)); o.position.set(x, GROUND + 0.26, z); add(o); paint.push(tint(put(new THREE.TorusGeometry(0.5, 0.026, 8, 48), [x, GROUND + 0.35, z], [Math.PI / 2, 0, 0], [w, d, 6]), '#a8703c')); metal.push(tint(put(new THREE.TorusGeometry(0.53, 0.014, 6, 48), [x, GROUND + 0.42, z], [Math.PI / 2, 0, 0], [w, d, 4]), '#d8a048')); }
  // 窯の下は薪の山
  for (const [x, z, a] of [[-2, 25, 0.3], [1, 33, 1.7], [5, 39, 0.1], [-5, 37, 1.2], [11, 36, 1.5]]) { for (let row = 0; row < 3; row++) for (let n = 0; n < 5 - row; n++) { const off = (n - (4 - row) / 2) * 0.62; paint.push(pole(0.3, 0.3, 2.8, [x + Math.cos(a) * off, GROUND + 0.34 + row * 0.53, z - Math.sin(a) * off], ['#a86a38', '#8a5028', '#c08850'][(n + row) % 3], 9, [Math.PI / 2, a, 0])); } add(pool('#ff7a20', 0.4, 5, 5, [x, GROUND + 0.28, z])); }
  const busy = (x, z) => [[9, 15, -7, 1], [12, 22, 6, 30], [2, 12, 21, 38], [-9, 2, -4, 31], [-18, -4, -6, 3], [11, 19, -5, 7], [-11, 22, -21, -7], [4, 12, 1, 12], [3, 14, 13, 28], [21, 28, 0, 34], [-6, 7, 23, 41]].some(([a, b, cc, d]) => x > a - 0.5 && x < b + 0.5 && z > cc - 0.5 && z < d + 0.5);
  for (let gx = -36; gx < 36; gx += 4.6) for (let gz = -16; gz < 48; gz += 4.6) {
    const x = gx + r() * 2, z = gz + r() * 2, k = r();
    if (busy(x, z)) continue;
    const y = GROUND;
    if (k < 0.24) { // 作業台と器
      const a = r() < 0.5 ? 0 : Math.PI / 2;
      paint.push(block(2.6, 0.18, 1.3, [x, y + 1.3, z], '#8a5a36', [0, a, 0]));
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) paint.push(block(0.14, 1.3, 0.14, [x + (a ? j * 0.5 : i * 1.1), y + 0.65, z + (a ? i * 1.1 : j * 0.5)], '#5a3620'));
      for (let n = 0; n < 4; n++) vases.push({ p: [x + (a ? (r() - 0.5) * 0.5 : (n - 1.5) * 0.6), y + 1.39, z + (a ? (n - 1.5) * 0.6 : (r() - 0.5) * 0.5)], s: 0.55 + r() * 0.45, c: PALETTE[r() * 7 | 0] });
    } else if (k < 0.46) { // 色硝子の棒を立てた壺
      jars.push(pole(0.55, 0.45, 0.9, [x, y + 0.45, z], ['#9a5a3a', '#3a5a7a', '#6a6a5a'][r() * 3 | 0], 14), tint(put(new THREE.TorusGeometry(0.56, 0.07, 6, 20), [x, y + 0.9, z], [Math.PI / 2, 0, 0]), '#d8a860'));
      const c4 = PALETTE[r() * 7 | 0];
      for (let n = 0; n < 13; n++) { const a = r() * TAU, d = r() * 0.35, len = 1.6 + r() * 1.2; rods.push({ p: [x + Math.cos(a) * d * 1.5, y + 0.4 + len / 2, z + Math.sin(a) * d * 1.5], r: [Math.sin(a) * d * 0.7, 0, -Math.cos(a) * d * 0.7], s: [0.07, len, 0.07], c: r() < 0.7 ? c4 : PALETTE[r() * 7 | 0] }); }
    } else if (k < 0.6) { // 樽と木箱
      paint.push(pole(0.62, 0.5, 0.75, [x, y + 0.38, z], '#7a4a2c', 14), pole(0.5, 0.62, 0.75, [x, y + 1.12, z], '#8a5632', 14));
      for (const h of [0.2, 0.75, 1.3]) metal.push(tint(put(new THREE.TorusGeometry(h === 0.75 ? 0.64 : 0.56, 0.035, 5, 24), [x, y + h, z], [Math.PI / 2, 0, 0]), '#8a8a90'));
      const bx = x + 1.3; paint.push(block(1, 0.8, 1, [bx, y + 0.4, z + 0.4], '#a87444', [0, r(), 0]));
      for (let n = 0; n < 9; n++) vases.push({ p: [bx - 0.3 + (n % 3) * 0.3, y + 0.75, z + 0.1 + Math.floor(n / 3) * 0.3], s: 0.28, c: PALETTE[r() * 7 | 0] });
    } else if (k < 0.72) { // 床の行灯
      metal.push(pole(0.34, 0.42, 0.12, [x, y + 0.06, z], '#c89040'), pole(0.06, 0.06, 1.1, [x, y + 0.65, z], '#c89040'), pole(0.36, 0.14, 0.14, [x, y + 1.95, z], '#c89040'));
      const warm = ['#ffb45a', '#ff8a4a', '#ffd88a', '#8ac8ff'][r() * 4 | 0];
      glow.push(orb(0.26, [x, y + 1.45, z], warm, [1, 1.35, 1]));
      lamps.push(pool(warm, 0.55, 4.6, 4.6, [x, y + 0.22, z])); const h = halo(warm, 0.5, 1.3); h.position.set(x, y + 1.45, z); lamps.push(h);
    } else if (k < 0.9) { // 大きな器と浮き球
      const s = 1 + r() * 1.1; vases.push({ p: [x, y, z], s: s * 1.5, c: PALETTE[r() * 7 | 0] });
      for (let n = 0; n < 4; n++) { const a = r() * TAU; vases.push({ p: [x + Math.cos(a) * s, y, z + Math.sin(a) * s], s: 0.4 + r() * 0.5, c: PALETTE[r() * 7 | 0] }); }
    } else { paint.push(pole(0.7, 0.7, 0.12, [x, y + 0.7, z], '#8a5a36', 16), pole(0.1, 0.14, 0.7, [x, y + 0.35, z], '#5a3620')); for (let n = 0; n < 5; n++) metal.push(pole(0.025, 0.025, 1.1, [x, y + 0.79, z + n * 0.12 - 0.24], '#b0b0b8', 6, [0, r() * 0.5, Math.PI / 2])); }
  }
  const prof = [[0.001, 0], [0.24, 0], [0.34, 0.12], [0.42, 0.34], [0.34, 0.6], [0.16, 0.76], [0.14, 0.92], [0.24, 1.04]].map(([a, b]) => new THREE.Vector2(a, b));
  const vm = many(new THREE.LatheGeometry(prof, 10), once('vase', () => phys({ roughness: 0.03, metalness: 0.15, clearcoat: 1, transparent: true, opacity: 0.66, depthWrite: false, envMapIntensity: 2.6, side: THREE.DoubleSide })), vases); vm.userData.fx = true;
  add(vm, many(new THREE.CylinderGeometry(1, 1, 1, 7), once('rod', () => phys({ roughness: 0.05, clearcoat: 1, metalness: 0.25, emissive: '#181818', envMapIntensity: 2 })), rods), ...lamps);
  paint.push(...jars);
}

// 炉。煉瓦の丸屋根と、赤く燃える口、ひとしずくを落とす口金
function furnace(kit, add, paint, metal, glow) {
  const x = 7.6, z = -8.2, y = 18, r = rng(9), bricks = [];
  paint.push(block(8.6, y - GROUND, 4.6, [x, (y + GROUND) / 2, z], '#5a2c22'));
  for (let j = 0; j < 9; j++) { const e = j / 9 * Math.PI / 2, rad = 3.6 * Math.cos(e), n = Math.max(5, Math.round(rad * 7)); for (let i = 0; i < n; i++) { const a = -Math.PI * 0.62 + (i + (j & 1) / 2) / n * Math.PI * 1.24; bricks.push({ p: [x + Math.sin(a) * rad, y + 0.25 + 3.6 * Math.sin(e) * 1.05, z + Math.cos(a) * rad * 0.62], r: [-e * 0.6, a, 0], s: [0.72, 0.52, 0.5], c: ['#a4492e', '#8c3a26', '#b45a36', '#7a3424'][r() * 4 | 0] }); } }
  add(many(new THREE.BoxGeometry(1, 1, 1), once('dome', () => phys({ roughness: 0.7, emissive: '#2a0a02' })), bricks));
  // 丸屋根を締める鉄の帯と、のぞき穴
  const on = (a, e, k) => [x + Math.sin(a) * 3.6 * Math.cos(e) * k, y + 0.25 + 3.78 * Math.sin(e), z + Math.cos(a) * 3.6 * Math.cos(e) * 0.62 * k];
  for (const e of [0.42, 0.92]) metal.push(tube(Array.from({ length: 17 }, (_, i) => on(-Math.PI * 0.62 + i / 16 * Math.PI * 1.24, e, 1.09)), 0.11, '#8a7468', 48, 6));
  for (const a of [-0.95, 0.95, 1.6]) { const h = halo('#ff8a22', 1, 0.62); h.position.set(...on(a, 0.66, 1.14)); add(h); metal.push(tint(put(new THREE.TorusGeometry(0.24, 0.07, 8, 16), on(a, 0.66, 1.11), [0, a, 0]), '#d09a48')); }
  paint.push(pole(0.75, 0.9, 3.6, [x - 0.6, y + 5, z - 0.6], '#6a3426', 12), pole(0.95, 0.95, 0.35, [x - 0.6, y + 6.9, z - 0.6], '#8c4a30', 12));
  // 口
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.3), glsl('void main(){vec2 p=(q-.5)*2.;float d=length(vec2(p.x,max(p.y,0.)*1.1));if(d>1.||p.y<-.92)discard;float f=vn(vec2(p.x*3.,p.y*3.-t*2.6))*.6+vn(vec2(p.x*7.,p.y*6.-t*4.))*.4;float c=clamp(1.25-d-p.y*.35+f*.7-.35,0.,1.3);gl_FragColor=vec4(mix(vec3(.9,.08,0.),vec3(5.,2.6,.7),c*c),1.);}', {}, { blending: THREE.NormalBlending, transparent: false, depthWrite: true }));
  mouth.position.set(x, y + 1.35, z + 2.38); add(fx(mouth));
  metal.push(tint(put(new THREE.TorusGeometry(1.34, 0.17, 8, 40, Math.PI), [x, y + 1.35, z + 2.44]), '#4a4048'), block(3.1, 0.24, 0.5, [x, y + 0.2, z + 2.5], '#4a4048'));
  add(pool('#ff6a18', 0.7, 6.5, 5, [x + 0.2, y + 0.03, -3.6]));
  const h = halo('#ff7a22', 0.75, 3.4); h.position.set(x, y + 1.5, z + 2.9); add(h);
  kit.anim.push((t) => { h.scale.setScalar(1 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 23)); });
  // 口金と、落ちる糸
  metal.push(tube([[8.2, 24.3, -5.8], [7.7, 23.6, -4.2], [7.5, 23.1, -3.2], [7.5, 22.75, -3]], 0.16, '#77707a'), tint(put(new THREE.TorusGeometry(0.22, 0.07, 8, 20), [7.5, 22.72, -3], [Math.PI / 2, 0, 0]), '#e2ad45'));
  const thread = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 1, 8).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.7, 0.25), transparent: true }))); thread.position.set(7.5, 22.72, -3); add(thread);
  const tip = halo('#ff8a22', 1, 0.7); tip.position.set(7.5, 22.65, -3); add(tip);
  const sparks = []; for (let i = 0; i < 26; i++) { const s = halo('#ffb040', 1, 0.09); add(s); sparks.push(s); }
  kit.anim.push((t, w) => {
    const a = w.t; thread.visible = a < 1.2; thread.scale.set(1 - a * 0.7, Math.min(3.4, a * 6 + 0.3), 1 - a * 0.7); tip.scale.setScalar(0.7 + 0.25 * Math.sin(t * 7));
    sparks.forEach((s, i) => { const u = (t * 0.7 + i * 0.137) % 1; s.position.set(x + Math.sin(i * 7.3) * (0.6 + u), y + 0.8 + u * 3 - u * u * 1.6, z + 2.7 + u * 1.2 * (1 + Math.cos(i * 3))); s.scale.setScalar((1 - u) * 1.1 + 0.01); });
  });
  // 炉端で眠る猫
  const cx = 12.6, cz = -5, cy = 18;
  paint.push(block(2.4, 0.5, 2.2, [cx, cy - 0.25, cz], '#7a4a30'), block(2.4, cy - GROUND - 0.5, 0.4, [cx, (cy - 0.5 + GROUND) / 2, cz], '#4a2a20'), pole(0.95, 0.95, 0.1, [cx, cy + 0.05, cz], '#2a5a7a', 24));
  const fur = '#e8943c', body = [orb(0.55, [cx, cy + 0.42, cz], fur, [1.15, 0.72, 0.95], 20, 14), orb(0.31, [cx + 0.45, cy + 0.42, cz + 0.42], fur, [1, 0.9, 1], 18, 12), orb(0.14, [cx + 0.6, cy + 0.34, cz + 0.62], '#fff0da', [1.2, 0.8, 1]), tube([[cx - 0.55, cy + 0.25, cz - 0.1], [cx - 0.5, cy + 0.18, cz + 0.55], [cx + 0.05, cy + 0.16, cz + 0.7], [cx + 0.45, cy + 0.17, cz + 0.68]], 0.11, fur)];
  for (let i = -1; i <= 1; i++) body.push(tube([[cx + i * 0.22 - 0.1, cy + 0.6, cz - 0.42], [cx + i * 0.22, cy + 0.84, cz], [cx + i * 0.22 + 0.06, cy + 0.66, cz + 0.36]], 0.035, '#b8621e', 12, 5));
  for (const d of [-0.1, 0.1]) body.push(tube([[cx + 0.58 + d - 0.05, cy + 0.47, cz + 0.66 - d + 0.05], [cx + 0.6 + d, cy + 0.44, cz + 0.69 - d], [cx + 0.62 + d + 0.02, cy + 0.47, cz + 0.68 - d - 0.04]], 0.014, '#4a2a18', 8, 4));
  add(joined(body, M.paint(), true));
  const ears = [-1, 1].map((d) => { const e = new THREE.Mesh(tint(new THREE.ConeGeometry(0.11, 0.24, 4), fur), M.paint()); e.position.set(cx + 0.45 + d * 0.17, cy + 0.72, cz + 0.42 - d * 0.17); add(e); return e; });
  const zz = [0, 1, 2].map(() => { const s = halo('#bcd8ff', 0.8, 0.12); add(s); return s; });
  kit.anim.push((t) => { ears[1].rotation.z = (t % 4.2) < 0.35 ? Math.sin(t * 40) * 0.4 : 0; zz.forEach((s, i) => { const u = (t * 0.3 + i / 3) % 1; s.position.set(cx + 0.7 + u * 0.4, cy + 0.8 + u * 1.1, cz + 0.5); s.scale.setScalar(Math.sin(u * Math.PI) * (0.6 + u) + 0.01); }); });
}

// 樋の脚と、橋の下の支え
function props(paint, metal, glow) {
  for (const [x, y, z] of [[14.6, 17, -2.7], [17.5, 14.6, 1.9], [17, 13.6, 4.5]]) { metal.push(pole(0.14, 0.2, y - GROUND - 0.3, [x, (y + GROUND - 0.3) / 2, z], '#5a5058', 8), block(2.4, 0.14, 0.24, [x, y - 0.32, z], '#6a606a', [0, 0.5, 0]), pole(0.42, 0.55, 0.3, [x, GROUND + 0.15, z], '#4a424a', 10)); }
}

// 水場の金魚、硝子の水槽の縁
function tank(kit, add, paint, metal, glass) {
  const fish = (c) => { const g = new THREE.Group(); g.add(joined([orb(0.17, [0, 0, 0], c, [1.5, 0.8, 0.75], 14, 10), tint(put(new THREE.ConeGeometry(0.14, 0.26, 4), [-0.34, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.25]), c), orb(0.04, [0.18, 0.08, 0.08], '#ffffff'), orb(0.02, [0.2, 0.09, 0.11], '#101010')], once('koi', () => phys({ roughness: 0.04, clearcoat: 1, metalness: 0.2, vertexColors: true, emissive: '#301008' })))); return g; };
  for (const [x, z, a, c] of [[14.9, 27.7, 0.5, '#ff6a2a'], [19.3, 24.2, 2.4, '#ffd23a'], [19.2, 27.8, 4, '#4ac8ff']]) { const f = fish(c); f.position.set(x, 11.9, z); f.rotation.y = a; add(f); }
  const live = fish('#ff4a3a'); add(live);
  kit.anim.push((t) => { const a = t * 0.8; live.position.set(14.9 + Math.cos(a) * 0.55, 11.92, 24.3 + Math.sin(a) * 0.55); live.rotation.y = -a - Math.PI / 2 + Math.sin(t * 9) * 0.2; });
  for (const [x, z, w, d] of [[21.12, 25.5, 0.2, 7], [17, 29.12, 8, 0.2]]) glass.push(block(w, 0.55, d, [x, 12.3, z], '#8ae0f0'));
  for (const [x, z] of [[21.12, 29.12], [21.12, 22], [13, 29.12]]) metal.push(pole(0.14, 0.14, 0.8, [x, 12.4, z], '#e2ad45'), orb(0.18, [x, 12.9, z], '#ffd070'));
}

// 熱い玉が水に入る瞬間
function steam(kit, add) {
  const at = new THREE.Vector3(), N = 46, puffs = [], rings = [];
  for (let i = 0; i < N; i++) { const h = halo(i % 3 ? '#dff4ff' : '#ffffff', 0.34, 1); h.visible = false; add(h); puffs.push(h); }
  for (let i = 0; i < 3; i++) { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 56).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.4, 2.6), transparent: true, depthWrite: false }))); o.visible = false; add(o); rings.push(o); }
  const hot = halo('#ff4a12', 1, 1); hot.visible = false; add(hot);
  kit.anim.push((t, w) => {
    const g = w.glass, a = g?.wetAt === undefined ? 99 : w.t - g.wetAt;
    if (a < 99) at.set(...g.at);
    puffs.forEach((h, i) => { const u = (a - (i / N) * 0.9) / 2.2, on = u > 0 && u < 1; h.visible = on; if (!on) return; const ang = i * 2.4, rad = 0.3 + (i % 5) * 0.22 + u * 1.3; h.position.set(at.x + Math.cos(ang) * rad, at.y + 0.2 + u * (2 + (i % 7) * 0.45), at.z + Math.sin(ang) * rad); h.scale.setScalar((0.7 + u * 2.6) * Math.sin(u * Math.PI)); });
    rings.forEach((o, i) => { const u = (a - i * 0.3) / 1.6, on = u > 0 && u < 1; o.visible = on; if (!on) return; o.position.set(at.x, at.y, at.z); o.scale.set(0.4 + u * 3.2, 1, 0.4 + u * 3.2); o.material.opacity = 1 - u; });
    hot.visible = a < 1.1; if (hot.visible) { hot.position.copy(at); hot.scale.setScalar(5 * (1 - a / 1.1) + 0.5); }
  });
}

// 徐冷の窯。奥の側にだけ火の見えるアーチを立てる
function kiln(kit, add, paint, metal, glass, glow) {
  const arch = (x, z, ry) => { for (let i = 0; i <= 13; i++) { const a = i / 13 * Math.PI, u = Math.cos(a) * 1.75, v = Math.sin(a) * 1.9; paint.push(block(0.36, 0.34, 0.46, [x + Math.cos(ry) * u, 12 + v, z - Math.sin(ry) * u], i & 1 ? '#a4492e' : '#8c3a26', [0, ry, a - Math.PI / 2])); } };
  arch(10.5, 30.2, 0); arch(10.5, 33.2, 0); arch(7.5, 35.5, Math.PI / 2);
  const r = rng(13);
  // 通路の内側は、のぞき込む火床
  const fire = glsl('void main(){vec2 p=q*vec2(5.,8.);float n=vn(p+vec2(t*.3,-t*.9))*.6+vn(p*2.7-vec2(t*.7,t*.4))*.4;vec3 c=mix(vec3(.05,.004,0.),vec3(1.5,.28,.02),smoothstep(.35,.75,n))+vec3(2.2,1.3,.3)*smoothstep(.68,.9,n);c*=smoothstep(0.,.18,q.x)*smoothstep(1.,.82,q.x)*.7+.3;gl_FragColor=vec4(c,1.);}', {}, { blending: THREE.NormalBlending, transparent: false, depthWrite: true });
  const bedFire = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.8, 5.8).rotateX(-Math.PI / 2), fire)); bedFire.position.set(7.1, 10.9, 31); add(bedFire);
  for (let z = 28.6; z < 34; z += 0.8) metal.push(block(3.8, 0.1, 0.14, [7.1, 11.15, z], '#3a3038'));
  // 外側の壁ぎわは、できた器をゆっくり冷ます棚
  for (let k = 0; k < 5; k++) {
    const z = 29.8 + k * 1.75, x = 1.6;
    paint.push(block(1.3, 12.3 - GROUND, 0.25, [x, (12.3 + GROUND) / 2, z - 0.85], '#8c3a26'), block(0.2, 12.3 - GROUND + 2.2, 1.75, [x - 0.65, (14.5 + GROUND) / 2, z], '#5a241a'), block(1.3, 0.2, 1.75, [x, 12.2, z], '#a4492e'));
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; paint.push(block(1.3, 0.26, 0.3, [x, 13.4 + Math.sin(a) * 0.85, z + Math.cos(a) * 0.8], i & 1 ? '#c05a36' : '#a4492e', [-a + Math.PI / 2, 0, 0])); }
    const c = PALETTE[(k * 2) % 7];
    glass.push(tint(put(new THREE.LatheGeometry([[0, 0], [0.3, 0.05], [0.42, 0.4], [0.16, 0.8], [0.14, 1.05], [0.24, 1.2]].map(([u, v]) => new THREE.Vector2(u, v * (0.85 + (k % 3) * 0.15))), 12), [x + 0.05, 12.32, z - 0.15]), c));
    glow.push(orb(0.13, [x + 0.05, 12.65, z - 0.15], c), orb(0.17, [x + 0.3, 12.5, z + 0.45], PALETTE[(k * 2 + 3) % 7]), block(0.1, 0.5, 1.1, [x - 0.52, 12.75, z], '#a83408'));
    add(pool('#ff7a22', 0.45, 2.6, 2.2, [x + 1.7, 12.04, z]));
  }
  { const f = halo('#ff6a18', 0.5, 2.6); f.position.set(7.5, 11.2, 31.5); add(f); }
  for (let i = 0; i < 160; i++) { // 床の下に赤く燃える炭
    const k = i % 3, x = k === 0 ? 8.7 + r() * 0.25 : k === 1 ? 3 + r() * 8.5 : 2.6 + r() * 0.25, z = k === 0 ? 28.2 + r() * 5.6 : k === 1 ? 37.1 + r() * 0.3 : 29 + r() * 8;
    glow.push(tint(put(new THREE.OctahedronGeometry(0.05 + r() * 0.08), [x, 11.85 + r() * 0.18, z], [r() * 3, r() * 3, 0]), r() < 0.7 ? '#701804' : '#e0661a'));
  }
  add(pool('#ff5a10', 0.55, 9, 11, [8, GROUND + 0.3, 34]), pool('#ff5a10', 0.45, 6, 8, [3.5, GROUND + 0.31, 32]));
  const embers = []; for (let i = 0; i < 20; i++) { const s = halo('#ff9a30', 1, 0.08); add(s); embers.push(s); }
  kit.anim.push((t) => embers.forEach((s, i) => { const u = (t * 0.35 + i * 0.173) % 1; s.position.set(i % 2 ? 8.8 : 3 + (i * 0.47) % 8, 12 + u * 2.6, i % 2 ? 28.5 + (i * 0.61) % 6 : 37.2); s.scale.setScalar((1 - u) * 1.2 + 0.01); }));
  for (const [x, z] of [[8.6, 30.2], [8.6, 33.2], [2.6, 35.5], [2.6, 31.5]]) { paint.push(block(0.7, 1.1, 0.7, [x, 12.5, z], '#7a3424')); glow.push(block(0.4, 0.3, 0.74, [x, 12.55, z], '#ff7a22')); add(pool('#ff7a22', 0.5, 3, 3, [x + 1.3, 12.03, z])); }
}

// 棚の部屋。奥の壁一面に、旅した世界の玉が並ぶ
function shelves(kit, add, paint, metal, glow) {
  const list = [], r = rng(21), X = -7.4;
  paint.push(block(0.4, 16, 27.4, [X - 0.75, GROUND + 8, 18.3], '#3a2030'));
  const giants = [9.4, 18.3, 27.2];
  for (let j = 0; j < 6; j++) {
    const y = 12.55 + j * 1.55;
    paint.push(block(1.1, 0.12, 27.4, [X - 0.15, y - 0.6, 18.3], '#a06a3c'));
    metal.push(block(0.06, 0.05, 27.4, [X + 0.42, y - 0.57, 18.3], '#f0c060'));
    for (let i = 0; i < 18; i++) {
      const z = 5.7 + i * 1.48 + (r() - 0.5) * 0.12;
      if (j > 0 && j < 4 && giants.some((g) => Math.abs(g - z) < 1.9)) continue;
      metal.push(tint(put(new THREE.TorusGeometry(0.3, 0.055, 4, 10), [X + 0.05, y - 0.5, z], [Math.PI / 2, 0, 0]), '#e2ad45'));
      if (j === 1 && i === 5) { // 一つだけ、くるみ
        paint.push(orb(0.46, [X + 0.05, y - 0.08, z], '#a8743a', [1, 0.95, 0.92], 16, 12));
        for (let k = 0; k < 9; k++) paint.push(tube([[0, 0.47, 0], [0.47 * Math.cos(k * 0.7 - 2.4), 0.05 * (k % 3 - 1), 0.44 * Math.sin(k * 0.7 - 2.4)], [0, -0.43, 0]].map(([a, b, c]) => [X + 0.05 + a, y - 0.08 + b, z + c]), 0.03, k % 2 ? '#7a4e22' : '#c89050', 10, 4));
        continue;
      }
      list.push({ p: [X + 0.05 + (r() - 0.5) * 0.1, y - 0.04, z], r: 0.46 + r() * 0.08 });
    }
  }
  // 大きな玉。旅の景色がはっきり読める
  const big = giants.map((z) => ({ p: [X + 0.55, 15.65, z], r: 1.55 }));
  for (const q of big) { metal.push(tint(put(new THREE.TorusGeometry(1.72, 0.11, 6, 40), [X + 0.4, 15.65, q.p[2]], [0, Math.PI / 2, 0]), '#ffd070')); metal.push(pole(0.5, 0.9, 0.45, [X + 0.55, 14.02, q.p[2]], '#e2ad45', 16)); const h = halo('#ffc878', 0.35, 2.6); h.position.set(X - 0.1, 15.65, q.p[2]); add(h); }
  add(marbles(big, 4));
  for (let i = 0; i <= 6; i++) paint.push(block(1.15, 10.6, 0.22, [X - 0.15, 16.4, 4.9 + i * 4.47], '#8a5a34'));
  paint.push(block(1.4, 0.35, 27.8, [X - 0.15, 21.4, 18.3], '#b07a44'), block(1.3, 0.3, 27.6, [X - 0.15, 11.7, 18.3], '#8a5a34'));
  for (let i = 0; i < 6; i++) { const z = 7.1 + i * 4.47; glow.push(orb(0.17, [X + 0.1, 22, z], '#ffd08a', [1, 1.3, 1])); metal.push(pole(0.22, 0.28, 0.14, [X + 0.1, 21.68, z], '#e2ad45')); const h = halo('#ffb45a', 0.55, 1.2); h.position.set(X + 0.3, 22, z); add(h); }
  add(marbles(list));
  // 小さな玉を磨くねずみ
  const mx = 0.75, mz = 11.5, my = 14.45;
  paint.push(block(1.3, 0.16, 1.5, [mx, my - 0.3, mz], '#8a5a34'), block(0.9, 0.2, 0.3, [mx - 0.4, my - 0.5, mz], '#6a4024'));
  const grey = '#b8b0bc', mouse = [orb(0.22, [mx, my, mz - 0.2], grey, [0.85, 1.05, 0.9]), orb(0.14, [mx, my + 0.26, mz - 0.05], grey), orb(0.09, [mx - 0.12, my + 0.39, mz - 0.08], '#e8a8b0', [1, 1, 0.35]), orb(0.09, [mx + 0.12, my + 0.39, mz - 0.08], '#e8a8b0', [1, 1, 0.35]), orb(0.035, [mx, my + 0.24, mz + 0.1], '#ff7a90'), orb(0.022, [mx - 0.06, my + 0.3, mz + 0.07], '#101010'), orb(0.022, [mx + 0.06, my + 0.3, mz + 0.07], '#101010'), tube([[mx, my - 0.18, mz - 0.35], [mx + 0.3, my - 0.2, mz - 0.5], [mx + 0.45, my - 0.18, mz - 0.2]], 0.025, '#e8a8b0', 12, 4)];
  add(joined(mouse, M.paint(), true), marbles([{ p: [mx, my - 0.06, mz + 0.22], r: 0.15 }], 2));
  const rag = new THREE.Mesh(tint(new THREE.BoxGeometry(0.16, 0.08, 0.1), '#ffffff'), M.paint()); add(rag);
  kit.anim.push((t) => { rag.position.set(mx + Math.sin(t * 6) * 0.07, my + 0.1, mz + 0.24 + Math.cos(t * 6) * 0.03); });
}

// 夜明けの窓。回廊の奥
function window_(kit, add, paint, metal) {
  const z = -5.6, x0 = -20, x1 = 0.4, base = 19.2, top = 27;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, top - base), glsl(`void main(){vec2 p=q;vec3 night=mix(vec3(.05,.07,.2),vec3(.01,.012,.05),p.y);
float st=step(.985,h(floor(p*vec2(120.,48.))))*(.5+.5*sin(t*2.+h(floor(p*vec2(120.,48.)))*40.));night+=st*1.4*(1.-k);
float moon=smoothstep(.052,.045,length((p-vec2(.76,.72))*vec2(2.6,1.)));night+=moon*vec3(1.5,1.6,1.9)*(1.-k);
vec3 day=mix(vec3(1.7,.95,.3),vec3(1.35,.55,.42),smoothstep(.05,.45,p.y));day=mix(day,vec3(.36,.56,1.),smoothstep(.45,.9,p.y));day+=vec3(.5,.28,.14)*smoothstep(.55,.85,vn(vec2(p.x*7.+p.y*3.,p.y*16.)))*(1.-p.y*.6);float sun=length((p-vec2(.3,.02+.28*k))*vec2(2.6,1.));day+=smoothstep(.13,.11,sun)*vec3(2.,1.4,.6)+pow(max(0.,1.-sun*1.6),3.)*vec3(.9,.42,.14);
float roof=step(p.y,.12+.1*vn(vec2(floor(p.x*22.),1.))+.03*vn(vec2(p.x*90.,3.)));vec3 c=mix(night,day,k);c=mix(c,mix(vec3(.008,.008,.02),vec3(.42,.2,.26),k),roof);gl_FragColor=vec4(c,1.);}`, {}, { blending: THREE.NormalBlending, transparent: false, depthWrite: true }));
  sky.position.set((x0 + x1) / 2, (base + top) / 2, z); add(fx(sky));
  paint.push(block(x1 - x0 + 0.8, base - GROUND, 0.7, [(x0 + x1) / 2, (base + GROUND) / 2, z - 0.1], '#4a2c34'), block(x1 - x0 + 1, 0.35, 1.1, [(x0 + x1) / 2, base, z + 0.1], '#a06a3c'));
  for (let i = 0; i <= 6; i++) paint.push(block(i % 6 === 0 ? 0.5 : 0.24, top - base, 0.3, [x0 + i * (x1 - x0) / 6, (base + top) / 2, z + 0.1], '#6a4030'));
  for (let i = 0; i < 6; i++) { const w = (x1 - x0) / 6, cx = x0 + (i + 0.5) * w; paint.push(tint(put(new THREE.TorusGeometry(w / 2 - 0.1, 0.14, 6, 24, Math.PI), [cx, top - w / 2, z + 0.12]), '#6a4030')); for (const yy of [21.6, 23.9]) paint.push(block(w, 0.09, 0.2, [cx, yy, z + 0.1], '#6a4030')); for (const [a, c] of [[-0.6, PALETTE[i % 6]], [0.6, PALETTE[(i + 3) % 6]]]) metal.push(orb(0.16, [cx + a, top - 0.55, z + 0.25], c)); }
  paint.push(block(x1 - x0 + 1, 0.6, 0.9, [(x0 + x1) / 2, top + 0.2, z], '#8a5a34'));
  // 窓辺の棚の玉
  const list = []; for (let x = -18.8; x < -0.4; x += 1.02) list.push({ p: [x, 19.82 + 0.08 * Math.sin(x * 3), z + 0.4], r: 0.38 });
  add(marbles(list, 19));
  const back = []; for (let x = -15.4; x < -4.4; x += 1.15) if (Math.abs(x - GOAL.x) > 0) { paint.push(pole(0.13, 0.17, 0.5, [x, 21.25, -3.45], '#8a5a34'), pole(0.2, 0.2, 0.06, [x, 21.52, -3.45], '#d8a048')); back.push({ p: [x, 21.82, -3.45], r: 0.29 }); }
  add(marbles(back, 33));
  // 着くと、玉の色の影が床に一つずつ落ちる
  const spots = [];
  for (let i = 0; i < 18; i++) { const o = pool(PALETTE[i % 6], 0.4, 1.0, 0.6, [-15.4 + (i % 9) * 1.3 + (i > 8 ? 0.6 : 0), 21.04 + i * 0.001, i > 8 ? 0.35 : -2.35], 0.75, true); o.visible = false; add(o); spots.push(o); }
  kit.anim.push(() => spots.forEach((o, i) => { const u = clamp(wave.value * 4 - Math.abs(o.position.x - GOAL.x) * 0.12); o.visible = wave.value >= 0 && u > 0; o.scale.setScalar(u + 0.001); }));
  // 窓の両端の大玉
  const ends = [-18.6, -1.2].map((x) => ({ p: [x, 20.75, z + 0.9], r: 1.3 }));
  for (const q of ends) { paint.push(pole(0.9, 1.1, 0.4, [q.p[0], 19.35, q.p[2]], '#a06a3c', 16)); metal.push(tint(put(new THREE.TorusGeometry(0.85, 0.1, 6, 28), [q.p[0], 19.6, q.p[2]], [Math.PI / 2, 0, 0]), '#ffd070')); }
  add(marbles(ends, 11));
  // 着くと玉が星のようにまたたき、朝日は下の工房の床まで色を落とす
  const glow = (quads, frag, uniforms, blending = THREE.AdditiveBlending) => fx(new THREE.Mesh(mergeGeometries(quads), new THREE.ShaderMaterial({
    uniforms: { t: clock, k: dawn, w: wave, ...uniforms }, transparent: true, depthWrite: false, blending,
    vertexShader: 'attribute vec3 color;varying vec2 q;varying vec3 c,o;void main(){q=uv;c=color;o=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,k,w;varying vec2 q;varying vec3 c,o;' + frag })));
  // 玉から立つ色の光と、床いっぱいのゆらぐ色の影
  const beams = [...list, ...back].map((m, i) => tint(new THREE.PlaneGeometry(m.r * 1.8, 4.5).translate(0, 2.25, 0).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4)).translate(...m.p), PALETTE[i % 6]));
  add(glow(beams, 'void main(){float u=clamp(w*2.-length(o.xz-vec2(-14.,-1.))*.14,0.,1.);float a=pow(max(0.,1.-abs(q.x-.5)*2.),2.)*(1.-q.y)*u*(.8+.2*sin(t*2.+o.x*3.));gl_FragColor=vec4(mix(c*1.3,vec3(1.5,1.,.45),k*.75),a*(.75-.5*k));}', {}, THREE.NormalBlending));
  const caustic = glsl('uniform float w;void main(){vec2 p=vec2(q.x*12.,q.y*4.);float u=clamp(w*5.-length(p-vec2(2.,2.))*.45,0.,1.);vec3 sum=vec3(0.);float al=0.;for(int i=0;i<6;i++){float f=float(i);vec2 m=vec2(1.+f*2.,1.+mod(f,2.)*2.)+.35*vec2(sin(t*.7+f),cos(t*.9+f*2.));float d=length(p-m)*(1.+.25*vn(p*3.+t));float ring=smoothstep(1.35,0.,d)*.95+smoothstep(.3,0.,abs(d-.9))*.3;vec3 col=.55+.45*cos(6.283*(f/6.+vec3(0.,.33,.67)));sum+=col*ring;al+=ring;}gl_FragColor=vec4(sum*u*1.1,min(al,1.)*u*.7*(1.-.85*k));}', { w: wave }, { blending: THREE.NormalBlending });
  const floorC = fx(new THREE.Mesh(new THREE.PlaneGeometry(12, 4).rotateX(-Math.PI / 2), caustic)); floorC.position.set(-10, 21.05, -1); floorC.visible = false; add(floorC);
  kit.anim.push(() => { floorC.visible = wave.value >= 0; });
  const stars = [...list, ...back].map((m, i) => tint(new THREE.PlaneGeometry(m.r * 5, m.r * 5).applyQuaternion(FACING).translate(m.p[0] + m.r * 0.7, m.p[1] + m.r * 0.7, m.p[2] + m.r * 0.7), PALETTE[i % 6]));
  add(glow(stars, 'void main(){vec2 p=q-.5;float r=length(p)*2.,a=max(0.,1.-r);float cross=max(0.,1.-abs(p.x)*30.)+max(0.,1.-abs(p.y)*30.);a=a*a*(.35+cross);float u=clamp(w*3.-length(o.xz-vec2(-14.,-1.))*.12,0.,1.);a*=u*(.55+.45*sin(t*3.+o.x*5.+o.y*9.));gl_FragColor=vec4(mix(c,vec3(1.),.6)*a,a);}'));
  const floorGlow = [], r = rng(77);
  for (let i = 0; i < 30; i++) { const g = tint(new THREE.PlaneGeometry(1.5 + r() * 1.6, 3 + r() * 2.5).rotateX(-Math.PI / 2).rotateY(0.6), PALETTE[i % 6]); floorGlow.push(g.translate(-39 + (i % 10) * 2.5 + r() + Math.floor(i / 10) * 1.5, GROUND + 0.3 + i * 0.002, -13 + Math.floor(i / 10) * 4.5 + r() * 2)); }
  add(glow(floorGlow, 'void main(){vec2 p=abs(q-.5)*2.;float a=smoothstep(1.,.3,p.x)*smoothstep(1.,.5,p.y)*k*k*.55*(.85+.15*sin(t*.8+o.x+o.z));gl_FragColor=vec4(c*a,a);}'));
  // 低い朝日。窓の形の長い光が回廊と下の工房へ伸びる
  const sunlit = (w, d, p, base, patch, order, left = 20, panes = 6) => {
    const mat = glsl(`void main(){vec2 P=vec2(o.x,o.z);float away=P.y+5.6,u=(P.x-away*.55+${left.toFixed(1)})/3.4,f=fract(u);
float pane=smoothstep(.1,.16,f)*smoothstep(.9,.84,f)*(1.-.8*smoothstep(.035,.015,abs(f-.5)));
pane*=1.-.85*(smoothstep(.45,.2,abs(away-4.))+smoothstep(.5,.2,abs(away-10.))+smoothstep(.7,.3,abs(away-18.)));
pane*=step(0.,u)*step(u,${panes.toFixed(1)})*smoothstep(0.,.8,away)*smoothstep(34.,18.,away);
float edge=smoothstep(0.,5.,min(min(o.x-(${(p[0]-w/2).toFixed(1)}),(${(p[0]+w/2).toFixed(1)})-o.x),min(o.z-(${(p[2]-d/2).toFixed(1)}),(${(p[2]+d/2).toFixed(1)})-o.z))*${(20/Math.min(w,d)).toFixed(2)});
vec3 col=mix(${base[0]},${patch[0]},pane);gl_FragColor=vec4(col,k*k*edge*mix(${base[1].toFixed(2)},${patch[1].toFixed(2)},pane));}`, {}, { blending: THREE.NormalBlending });
    mat.vertexShader = 'varying vec3 o;void main(){o=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    mat.fragmentShader = 'varying vec3 o;' + mat.fragmentShader.replace('varying vec2 q;', '');
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(...p), mat)); m.renderOrder = order; add(m);
  };
  sunlit(80, 56, [-20, GROUND + 0.36, 10], ['vec3(.3,.12,.12)', 0.36], ['vec3(1.7,1.,.34)', 0.9], 1, 46, 17);
  sunlit(12, 4, [-10, 21.03, -1], ['vec3(1.,.55,.3)', 0.16], ['vec3(1.55,1.05,.5)', 0.72], 1);
  // 玉の中を抜けた朝日が、色のついた光の筋と焦点を机に落とす
  const through = back.map((m, i) => tint(new THREE.PlaneGeometry(0.85, 3.5).rotateX(-Math.PI / 2).translate(0, 0, 1.75).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, 0.55, 0)).translate(m.p[0], 21.06 + i * 0.001, m.p[2] + 0.15), ['#1668ff', '#ff6a00', '#e8105a', '#00b878', '#8a2cff', '#ffb000'][i % 6]));
  const shine = glow(through, 'void main(){float v=1.-q.y,x=abs(q.x-.5)*2.;float body=smoothstep(1.,.2,x*(1.5-v*.7))*smoothstep(0.,.1,v)*smoothstep(1.,.85,v)*.75;vec2 f=vec2((q.x-.5)*.85,(v-.78)*3.5);float ring=.9*smoothstep(.34,.02,length(f*vec2(1.,.6)));float a=clamp(body+ring,0.,.95)*k*k*(.92+.08*sin(t*1.6+o.x*3.));gl_FragColor=vec4(mix(c,vec3(1.),ring*ring*.55),a);}', {}, THREE.NormalBlending);
  shine.renderOrder = 2; add(shine);
  // 朝の光の帯
  const ray = glsl('void main(){float a=pow(max(0.,1.-abs(q.x-.5)*2.),1.6)*smoothstep(0.,.5,q.y)*k*k*.2*(.85+.15*sin(t*.9+q.x*9.));gl_FragColor=vec4(vec3(1.6,1.05,.55)*a,a);}');
  for (let i = 0; i < 5; i++) { const x = -17.5 + i * 3.6, o = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 9), ray)); o.position.set(x + 1.2, 21.8, -2.4); o.rotation.set(-0.85, 0, 0.28); add(o); }
}

export default {
  ground: GROUND, dust: [0.06, 0.5, '#ffd8a0'],
  floor: { station: ['#d8865a', '#c47248'], chute: ['#8a8490', '#77717e'], court: ['#8b84a8', '#776f96'], vine: ['#ffffff', '#e8e8ff'], tower: ['#4fc4c4', '#3aa8b4'], bed: ['#e09060', '#c87a4c'], cloth: ['#b4603f', '#9c5034'], parlor: ['#e0a86a', '#c89056'], sweets: ['#d8c8d8', '#a894b4'], main: ['#d8865a', '#c47248'] },
  trim: { color: '#e2ad45', metalness: 1, roughness: 0.24 }, rail: { color: '#d49c40', metalness: 1, roughness: 0.22 },
  mat: (n) => floorMat(n),
  side: (n) => sideMat(n),
  paint(s, u, v) {
    if (s.skin !== 'rods') return '#8a8490';
    const k = Math.floor(v * 5 + u * 9) % 5;
    return ['#2f8aff', '#dff2ff', '#ff5a7a', '#ffc23a', '#3ad0a8'][(k + 5) % 5];
  },
  sheet(s, kit) {
    const rods = s.skin === 'rods', g = new THREE.Group();
    g.add(sheetMesh(s, floorMat(rods ? 'vine' : 'chute'), sideMat(rods ? 'vine' : 'chute'), kit.anim, 0.18, (u, v, p) => this.paint(s, u, v, p)));
    const edge = (v, lift) => Array.from({ length: 30 }, (_, i) => { const p = s.at(i / 29, v); return [p[0], p[1] + lift, p[2]]; });
    if (rods) {
      const twisted = (v, phase, c) => tube(Array.from({ length: 90 }, (_, i) => { const u = i / 89, p = s.at(u, v), a = u * 46 + phase; return [p[0] + Math.cos(a) * 0.07, p[1] + 0.06 + Math.sin(a) * 0.07, p[2]]; }), 0.04, c, 110, 4);
      const list = []; for (const v of [0, 1]) list.push(twisted(v, 0, '#ff5a7a'), twisted(v, Math.PI, '#4ab8ff'));
      g.add(joined(list, once('twist', () => phys({ roughness: 0.04, clearcoat: 1, metalness: 0.2, vertexColors: true, emissive: '#1a1a1a', envMapIntensity: 2 }))));
    } else g.add(joined([tube(edge(0, 0.06), 0.09, '#b08840', 60, 8), tube(edge(1, 0.06), 0.09, '#b08840', 60, 8)], M.metal(), true));
    return g;
  },
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  check(c, i, kit) { // 通ると灯る硝子の油灯
    const g = new THREE.Group(), x = c.x + 0.28, z = c.z + 0.28;
    g.add(joined([pole(0.18, 0.24, 0.12, [0, 0.06, 0], '#e2ad45'), pole(0.05, 0.06, 0.6, [0, 0.38, 0], '#e2ad45'), pole(0.16, 0.08, 0.14, [0, 0.74, 0], '#e2ad45')], M.metal(), true));
    const lamp = new THREE.MeshStandardMaterial({ color: '#56504a', emissive: lin('#ffb347'), emissiveIntensity: 0 }), flame = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lamp); flame.position.y = 0.96; flame.scale.set(0.8, 1.7, 0.8);
    const chimney = fx(new THREE.Mesh(tint(new THREE.SphereGeometry(0.22, 16, 12), '#cfeaff'), M.glass())); chimney.position.y = 0.98; chimney.scale.set(1, 1.3, 1);
    const glow = halo('#ffb050', 0.9, 0.9); glow.position.y = 0.98; let k = 0;
    g.add(flame, chimney, glow); g.position.set(x, c.h, z);
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = k * 3; glow.scale.setScalar(k * (1 + 0.07 * Math.sin(t * 8 + i)) + 0.001); });
    return g;
  },
  goal(G, kit) { // 空いた場所。金の受け皿と天鵞絨
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, list = [tint(put(new THREE.TorusGeometry(0.62, 0.09, 10, 48), [0, 0.09, 0], [Math.PI / 2, 0, 0]), '#ffd070'), tint(put(new THREE.TorusGeometry(0.9, 0.04, 8, 56), [0, 0.03, 0], [Math.PI / 2, 0, 0]), '#e2ad45')];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; list.push(orb(0.07, [Math.cos(a) * 0.9, 0.08, Math.sin(a) * 0.9], '#ffe0a0')); }
    g.add(joined(list, M.metal(), true), joined([pole(0.62, 0.62, 0.03, [0, 0.02, 0], '#7a1f48', 36)], M.paint()));
    const ring = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), soft('#ffd890', 0.55, 1.6, true))); ring.position.y = 0.06;
    const burst = halo('#ffe8b0', 0.8, 2.6, true); burst.position.y = 0.5; burst.visible = false;
    g.add(ring, burst); g.position.set(x, G.h, z);
    kit.anim.push((t) => { ring.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4)); burst.visible = wave.value >= 0; if (burst.visible) burst.scale.setScalar(Math.min(1.6, wave.value * 2) * (1 + 0.05 * Math.sin(t * 6))); });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2a2450'); q.addColorStop(0.55, '#171130'); q.addColorStop(1, '#090716'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) glow(r() * W, r() * H, W * (0.01 + r() * 0.04), ['255,170,90', '110,170,255', '255,110,150', '120,230,200'][r() * 4 | 0], 0.3 + r() * 0.3, 0.3);
  },
  build(kit) {
    const { anim } = kit, paint = [], metal = [], glass = [], glow = [];
    const add = (...o) => { for (const q of o) { q.traverse((m) => { if (m.castShadow && !m.userData.keep) m.castShadow = false; }); kit.group.add(...[q]); } };
    wave.value = -1; dawn.value = 0; heatU.value = 1;
    furnace(kit, add, paint, metal, glow); workshop(kit, add, paint, metal, glass, glow); props(paint, metal, glow); tank(kit, add, paint, metal, glass); kiln(kit, add, paint, metal, glass, glow); shelves(kit, add, paint, metal, glow); window_(kit, add, paint, metal); steam(kit, add);
    // 画面の区画ごとにまとめ、見えない区画を描かない
    const split = (list, m) => { const cell = {}; for (const g of list) { g.computeBoundingSphere(); const c = g.boundingSphere.center; (cell[[Math.floor(c.x / 18), Math.floor(c.z / 18)].join()] ??= []).push(g); } return Object.values(cell).map((l) => joined(l, m)); };
    add(...split(paint, M.paint()), ...split(metal, M.metal()), ...split(glow, M.glow()));
    if (glass.length) add(fx(joined(glass, M.glass())));
    // 玉と、その下に落ちる色の光
    const me = makeBall(), aura = halo('#ff7a22', 0.85, 0.95), glint = halo('#bfe4ff', 0.3, 0.55), cast = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), glsl(`uniform float hot;void main(){vec2 p=(q-.5)*2.;float d=length(p),a=atan(p.y,p.x);vec3 cool=(.5+.5*cos(a*3.+d*7.-t*1.3+vec3(0.,2.1,4.2)))*smoothstep(1.,.45,d)*smoothstep(.05,.45,d)+vec3(.5,.7,1.)*smoothstep(.09,.02,abs(d-.6));vec3 fire=vec3(1.,.35,.05)*pow(max(0.,1.-d),1.5)*1.4;float e=.75;gl_FragColor=vec4(mix(cool,fire,hot)*e,e*(1.-d*.6));}`, { hot: heatU })));
    for (const o of [aura, glint, cast]) o.userData.modern = true;
    aura.renderOrder = 2; kit.group.add(me, aura, glint, cast);
    anim.push((t, w) => {
      const g = w.glass || { heat: 0, frit: 1, cool: 1 }, b = w.ball;
      heatU.value = g.heat; me.userData.grains(g.frit);
      me.position.set(b.x, b.y, b.z); aura.position.copy(me.position); glint.position.copy(me.position); me.visible = !b.dead;
      aura.visible = !b.dead && g.heat > 0.03; aura.scale.setScalar(g.heat * (1 + 0.06 * Math.sin(t * 11))); glint.visible = !b.dead && g.heat < 0.9;
      const h = w.below ? w.below(b.x, b.y, b.z) : b.y - R;
      cast.visible = !b.dead && h > -1e8 && b.y - h < 4; if (cast.visible) { cast.position.set(b.x, h + 0.025, b.z); cast.scale.setScalar(1 + Math.max(0, b.y - h - R) * 0.3); }
    });
    this.me = me;
  },
  mood: (() => {
    const MORNING = lin('#ffb060');
    let p = 0, sunK = 0, tg = null, shown = 0;
    const fog = ['#2a1210', '#100c28', '#0c1c38', '#1a0c1c', '#18102c', '#e09a80'].map(lin), sunC = ['#ffb884', '#c8c0ff', '#bfe4ff', '#ffc49a', '#ffd2a0', '#ffd4a0'].map(lin), c = new THREE.Color();
    // 場所: 0 炉、1 樋と色の台、2 水場、3 窯、4 棚の間、5 回廊
    const where = (b) => (b.y > 19.5 ? 5 : b.x < 2 ? 4 : b.z < 2 ? 0 : b.z < 14 ? 1 : b.x > 12.5 ? 2 : b.y > 17 ? 0 : 3);
    return (t, w, { sun, fill, rim, haze, bloom, scene, ball, dt }) => {
      clock.value = t; const d = dt || 0.016, b = w.ball, m = ball.userData.rich;
      if (m) m.visible = false;
      ball.castShadow = false;
      const to = where(b);
      p += (to - p) * Math.min(1, d * 1.8);
      const i = Math.min(4, Math.floor(p)), f = p - i;
      // 朝は回廊を進むほど明ける。着いたら一気に
      const got = w.cleared || w.done || (Math.abs(b.x - GOAL.x) < 1.1 && Math.abs(b.z - GOAL.z) < 1.1 && b.y > 20.5);
      if (w.t < 1) tg = null;
      if (got && tg === null) tg = t;
      wave.value = tg === null ? -1 : t - tg;
      const want = tg !== null ? 1 : b.y > 20 ? ease(-2, -13, b.x) * 0.55 : 0;
      sunK += (want - sunK) * Math.min(1, d * (tg !== null ? 0.9 : 1.5)); if (w.t < 1) sunK = 0; dawn.value = sunK;
      haze.color.copy(c.copy(fog[i]).lerp(fog[i + 1], f)); if (p > 4) haze.color.copy(c.copy(fog[4]).lerp(fog[5], sunK));
      // 朝は窓の側の低い日と、桃色の空あかり
      const am = sunK * sunK;
      sun.position.set(-10, 34, 18).lerp(c.set(-24, 19, -20), am);
      sun.color.copy(c.copy(sunC[i]).lerp(sunC[i + 1], f)).lerp(MORNING, am); sun.intensity = 2.3 + am * 1.9;
      if (fill) { fill.color.set('#ffd0c4'); fill.groundColor.set('#c8784a'); fill.intensity = am * 1.2; }
      if (rim) rim.intensity = 1.5 - am;
      if (scene) scene.environmentIntensity = 0.75 + am * 0.1;
      if (bloom) bloom.strength = 0.5 - 0.2 * sunK;
      M.glow().color.setScalar(2.1 - 1.7 * am);
    };
  })(),
  react(e, { burst, world, kick }) {
    const b = world.ball, at = { x: b.x, y: b.y, z: b.z };
    if (e.type === 'gust') { burst(at, 90, 3.2, ['#ffffff', '#bfe8ff', '#ff9a4a'], 3, 1.4); kick?.(0.8); }
    if (e.type === 'tip') burst(at, 40, 2, ['#2f6dff', '#ff9a22', '#e42b55'], 2);
    return false;
  },
};
