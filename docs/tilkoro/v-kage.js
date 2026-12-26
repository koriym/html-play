// 影の劇場の見た目。和紙の道と墨の影、にじむ橙の灯
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -6, FACE = Math.PI / 4;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const made = {};
const once = (k, f) => (made[k] ||= f());

// ───── 絵
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 97 + size)), srgb));
const fibres = (g, s, r, n, light, dark) => {
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, a = r() * TAU, l = 6 + r() * 34;
    g.strokeStyle = r() < 0.55 ? light : dark; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l / 2, y + Math.sin(a + 0.6) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
};
const P = {
  // 木の桟を張った和紙。1 枚で 4 マス
  washi: () => pic('washi', 1024, (g, s, r) => {
    g.fillStyle = '#ecd09a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, q = g.createRadialGradient(x, y, 0, x, y, 60 + r() * 130); q.addColorStop(0, r() < 0.5 ? 'rgba(255,240,196,.5)' : 'rgba(186,130,70,.22)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }
    fibres(g, s, r, 1500, 'rgba(255,248,222,.55)', 'rgba(130,80,40,.25)');
    for (let i = 0; i <= 4; i++) { const p = i * s / 4; g.fillStyle = 'rgba(90,44,24,.85)'; g.fillRect(p - 7, 0, 14, s); g.fillRect(0, p - 7, s, 14); g.fillStyle = 'rgba(255,220,150,.55)'; g.fillRect(p + 7, 0, 4, s); g.fillRect(0, p + 7, s, 4); }
  }),
  roll: () => pic('roll', 512, (g, s, r) => {
    g.fillStyle = '#e9c48a'; g.fillRect(0, 0, s, s); fibres(g, s, r, 700, 'rgba(255,246,214,.6)', 'rgba(140,82,40,.25)');
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(160,70,40,.55)'; g.fillRect(i * s / 8, 0, 6, s); }
    g.strokeStyle = 'rgba(120,50,30,.35)'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(r() * s, r() * s, 20 + r() * 26, 0, TAU); g.stroke(); }
  }),
  scale: () => pic('scale', 512, (g, s) => {
    g.fillStyle = '#2c1c3a'; g.fillRect(0, 0, s, s);
    const R = s / 8;
    for (let j = -1; j < 18; j++) for (let i = -1; i < 9; i++) for (const [k, c] of [[1, '#e0a24c'], [0.86, '#3a2450'], [0.6, '#56336a'], [0.3, '#7a4a7c']]) { g.fillStyle = c; g.beginPath(); g.arc(i * R + (j & 1 ? R / 2 : 0), j * R / 2, R * 0.6 * k, 0, TAU); g.fill(); }
  }),
  tatami: () => pic('tatami', 1024, (g, s, r) => {
    g.fillStyle = '#b9c96a'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 6) { g.fillStyle = `rgba(${r() < 0.5 ? '80,100,30' : '240,246,180'},${0.14 + r() * 0.2})`; g.fillRect(0, y, s, 3); }
    for (let i = 0; i <= 2; i++) { g.fillStyle = '#c8362c'; g.fillRect(i * s / 2 - 18, 0, 36, s); g.fillStyle = '#f4c04a'; for (let y = 32; y < s; y += 64) { g.beginPath(); g.arc(i * s / 2, y, 10, 0, TAU); g.fill(); } }
  }),
  shoji: () => pic('shoji', 512, (g, s, r) => {
    const q = g.createRadialGradient(s * 0.5, s * 0.55, 20, s * 0.5, s * 0.5, s * 0.75); q.addColorStop(0, '#fff2cc'); q.addColorStop(1, '#dfa260'); g.fillStyle = q; g.fillRect(0, 0, s, s); fibres(g, s, r, 500, 'rgba(255,255,240,.6)', 'rgba(150,90,40,.25)');
  }),
  floor: () => pic('floor', 1024, (g, s, r) => {
    g.fillStyle = '#24101c'; g.fillRect(0, 0, s, s); fibres(g, s, r, 900, 'rgba(120,70,70,.35)', 'rgba(0,0,0,.35)');
    for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, q = g.createRadialGradient(x, y, 0, x, y, 70 + r() * 120); q.addColorStop(0, 'rgba(232,120,50,.45)'); q.addColorStop(1, 'rgba(232,120,50,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }
    g.strokeStyle = 'rgba(190,108,60,.28)'; g.lineWidth = 5; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * s / 8, 0); g.lineTo(i * s / 8, s); g.moveTo(0, i * s / 8); g.lineTo(s, i * s / 8); g.stroke(); }
  }),
};
const M = {
  main: () => once('m-main', () => graded(phys({ map: P.washi(), bumpMap: P.washi(), bumpScale: 0.5, roughness: 0.82, vertexColors: true, emissive: lin('#ff9a3c'), emissiveMap: P.washi(), emissiveIntensity: 0.1 }), 'road')),
  roll: () => once('m-roll', () => graded(phys({ map: P.roll(), roughness: 0.75, vertexColors: true, emissive: lin('#ff9a3c'), emissiveMap: P.roll(), emissiveIntensity: 0.12 }), 'road')),
  scale: () => once('m-scale', () => phys({ map: P.scale(), roughness: 0.45, metalness: 0.2, vertexColors: true, emissive: lin('#6a3a8a'), emissiveIntensity: 0.12 })),
  tatami: () => once('m-tatami', () => tinted(phys({ map: P.tatami(), roughness: 0.8, vertexColors: true, emissive: lin('#ffffff'), emissiveMap: P.tatami(), emissiveIntensity: 0.05 }))),
  side: () => once('m-side', () => phys({ color: '#3a1a14', roughness: 0.45, clearcoat: 0.3, side: THREE.DoubleSide })),
  wood: () => once('m-wood', () => phys({ color: '#5a2c1a', roughness: 0.5, clearcoat: 0.3 })),
  edge: () => once('m-edge', () => new THREE.MeshStandardMaterial({ color: '#40200c', emissive: lin('#ffb24a'), emissiveIntensity: 1.7 })),
  flame: () => once('m-flame', () => new THREE.MeshStandardMaterial({ color: '#40200c', emissive: lin('#ffc868'), emissiveIntensity: 2.6 })),
  // 背景の切り紙。障子が開くと頂点の paper 色になる
  back: () => once('m-back', () => graded(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'back')),
  ink: () => once('m-ink', () => new THREE.MeshStandardMaterial({ color: '#0c0610', roughness: 1, metalness: 0 })),
  cut: () => once('m-cut', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
};

// 影の世界の間は墨と茶の単色。障子が開くと色がつく
const SAT = { value: 0 };
const tinted = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.uSat = SAT; sh.fragmentShader = 'uniform float uSat;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(dot(outgoingLight, vec3(.3, .55, .15)) * vec3(1.05, .72, .46), outgoingLight, uSat);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'kage-sat'; return m; };

// 場面ごとの灯の色と、障子から広がる色紙の波。背景と道の材質で共有する
const U = { uTone: { value: new THREE.Color(1, 1, 1) }, uToneK: { value: 0 }, uSpin: { value: 0 }, uTime: { value: 0 }, uWave: { value: -10 } };
const vec = (c) => `vec3(${lin(c).toArray().map((x) => x.toFixed(3)).join(',')})`;
const OPENED = {
  back: 'vP',
  floor: `mix(${vec('#3f9c88')}, ${vec('#d8e890')}, clamp(lum * 7., 0., 1.))`,
  sky: `mix(${vec('#ffe0c0')}, ${vec('#3aa4ee')}, clamp((vW.y + 4.) / 16., 0., 1.))`,
  road: 'outgoingLight * 1.12',
};
function graded(m, role) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    const paper = role === 'back';
    sh.vertexShader = 'varying vec3 vW;\n' + (paper ? 'attribute vec3 paper;\nvarying vec3 vP;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;' + (paper ? '\nvP = paper;' : ''));
    // ref は視線が道の高さを横切る位置。画面で見た場所と色の位置がそろう
    sh.fragmentShader = 'uniform vec3 uTone;\nuniform float uToneK, uSpin, uTime, uWave;\nvarying vec3 vW;\n' + (paper ? 'varying vec3 vP;\n' : '') + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec2 ref = vW.xz + (8. - vW.y) * 1.01;
        float lum = dot(outgoingLight, vec3(.3, .55, .15));
        float a = atan(ref.y - 23.3, ref.x - 11.) / 6.2832 - uTime * .12;
        vec3 beam = pow(max(vec3(0.), .5 + .5 * cos(6.2832 * (a * 2. + vec3(0., .33, .67)))), vec3(1.6)) * 1.9;
        outgoingLight = mix(outgoingLight, mix(uTone, beam, uSpin) * (lum * ${role === 'road' ? '1.35' : '2.4'} + ${role === 'road' ? '0.' : '.014'}), uToneK * ${role === 'road' ? '.55' : '.95'});
        float open = 1. - smoothstep(uWave - 5., uWave, length(ref - vec2(46., 17.)));
        outgoingLight = mix(outgoingLight, ${OPENED[role]}, open); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'kage-' + role;
  return m;
}
// 開いたあとの色を頂点に持たせる。上ほど明るい
const PAPER = ['#e8503c', '#f2a52e', '#ffd94a', '#4cb45c', '#25a6a0', '#3b8cdc', '#8e5cc8', '#f07aa0'];
const papered = (g, hex) => {
  g.computeBoundingBox(); const A = g.attributes.position, c = lin(hex), a = new Float32Array(A.count * 3), { min, max } = g.boundingBox;
  for (let i = 0; i < A.count; i++) c.clone().multiplyScalar(0.6 + 0.55 * (A.getY(i) - min.y) / (max.y - min.y || 1)).toArray(a, i * 3);
  g.setAttribute('paper', new THREE.BufferAttribute(a, 3)); return g;
};

// ───── 形の小道具
const O = new THREE.Object3D();
const put = (g, p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return g.applyMatrix4(O.matrix); };
// 下から上へ明るくなる色を頂点に塗る
const tint = (g, c0, c1 = c0, y0 = 0, y1 = 1) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3), c = new THREE.Color(), d = lin(c1);
  for (let i = 0; i < A.count; i++) c.set(c0).lerp(d, ease(y0, y1, A.getY(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); if (!q.attributes.normal) q.computeVertexNormals();
  return q;
};
const joined = (list, m, shadow = false) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = shadow; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = [0, FACE, 0];
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const disc = (x, y, rx, ry = rx, a = 0) => { const s = new THREE.Shape(); s.absellipse(x, y, rx, ry, 0, TAU, false, a); return s; };
const flat = (shapes) => new THREE.ShapeGeometry(shapes, 10);
// 切り紙の形。原点は足もと
const SHAPE = {
  tree: (r) => { const s = [poly([[-0.22, 0], [-0.1, 1.6], [-0.5, 2.3], [-0.38, 2.36], [-0.03, 1.95], [0.06, 2.9], [0.13, 2.9], [0.14, 2.05], [0.56, 2.45], [0.64, 2.36], [0.16, 1.62], [0.26, 0]])]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; s.push(disc(Math.cos(a) * (0.55 + r() * 0.35), 2.75 + Math.sin(a) * (0.4 + r() * 0.3), 0.3 + r() * 0.28)); } s.push(disc(0, 2.8, 0.7, 0.55)); return s; },
  pine: () => [poly([[-0.1, 0], [-0.08, 0.6], [-1, 0.7], [-0.3, 1.4], [-0.75, 1.45], [-0.2, 2.05], [-0.5, 2.1], [0, 3], [0.5, 2.1], [0.2, 2.05], [0.75, 1.45], [0.3, 1.4], [1, 0.7], [0.08, 0.6], [0.1, 0]])],
  hill: (r) => { const p = [[-4, 0]]; for (let i = 1; i < 16; i++) p.push([-4 + i * 0.5, Math.sin(i / 16 * Math.PI) * (1.8 + r() * 0.5) + r() * 0.15]); p.push([4, 0]); return [poly(p)]; },
  house: () => [poly([[-0.9, 0], [-0.9, 1], [-1.3, 0.95], [-0.2, 1.8], [0.2, 1.8], [1.3, 0.95], [0.9, 1], [0.9, 0]])],
  fox: () => [poly([[-0.5, 0], [-0.34, 0.5], [-0.18, 0.72], [-0.3, 1.25], [-0.12, 1.05], [0.08, 1.06], [0.28, 1.28], [0.24, 0.92], [0.55, 0.74], [0.2, 0.66], [0.22, 0]]), poly([[-0.42, 0.06], [-0.95, 0.14], [-1.15, 0.55], [-0.92, 0.95], [-0.82, 0.52], [-0.4, 0.3]])],
  cat: () => [disc(0, 0.34, 0.55, 0.34), disc(0.42, 0.62, 0.26), poly([[0.24, 0.76], [0.26, 1.04], [0.42, 0.86]]), poly([[0.48, 0.86], [0.64, 1.02], [0.64, 0.74]]), poly([[-0.45, 0.2], [-0.95, 0.12], [-0.9, 0.24], [-0.45, 0.4]])],
  mouse: () => [disc(0, 0.22, 0.34, 0.22), disc(0.28, 0.42, 0.16), disc(0.22, 0.6, 0.1), disc(0.4, 0.58, 0.09), poly([[-0.3, 0.14], [-0.85, 0.3], [-0.84, 0.34], [-0.3, 0.22]]), poly([[0.4, 0.3], [0.75, 0.62], [0.73, 0.65], [0.38, 0.34]])],
  horse: () => [disc(0, 0.62, 0.46, 0.22), poly([[0.25, 0.7], [0.52, 1.14], [0.6, 1.3], [0.66, 1.14], [0.9, 0.95], [0.84, 0.86], [0.62, 0.94], [0.46, 0.56]]), poly([[0.3, 0.5], [0.62, 0.22], [0.72, 0.02], [0.62, 0.02], [0.52, 0.2], [0.2, 0.44]]), poly([[-0.3, 0.48], [-0.64, 0.2], [-0.58, 0], [-0.5, 0.02], [-0.52, 0.18], [-0.16, 0.44]]), poly([[-0.4, 0.74], [-0.8, 0.84], [-0.96, 0.52], [-0.74, 0.66], [-0.42, 0.6]])],
  // 手影絵。犬と兎
  dog: () => [poly([[-1.2, -0.4], [-0.3, 0.1], [-0.2, 0.7], [0.1, 1.15], [0.28, 0.72], [0.5, 1.02], [0.56, 0.66], [1.35, 0.52], [1.4, 0.34], [0.6, 0.24], [1.15, -0.02], [1.02, -0.18], [0.3, -0.02], [-0.4, -0.7]])],
  rabbit: () => [poly([[-0.5, -0.6], [-0.3, 0.3], [-0.4, 0.75], [-0.14, 0.62], [-0.2, 1.5], [0.04, 1.56], [0.12, 0.7], [0.36, 1.5], [0.58, 1.42], [0.34, 0.6], [0.55, 0.25], [0.26, 0.02], [0.2, -0.6]])],
};
const cut = (name, r, c0, c1, p, s = 1, ry = FACE) => put(tint(flat(SHAPE[name](r)), c0, c1, 0, 2.6), p, [0, ry, 0], s);
// 灯りの丸いにじみ
const haloMat = (c, a) => once('halo' + c + a, () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } },
  vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 q;uniform float k;void main(){float d=length(q-.5)*2.;float a=pow(max(0.,1.-d),2.2)*${a.toFixed(2)}*k;gl_FragColor=vec4(vec3(${lin(c).toArray().map((x) => x.toFixed(3)).join(',')})*a,a);}` }));
const halo = (c, a, r, p) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), haloMat(c, a))); o.position.set(...p); o.rotation.set(-Math.atan(0.98 / Math.SQRT2), FACE, 0, 'YXZ'); return o; };
// 行灯。紙の胴と木の枠
const andon = (p, s = 1) => {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.56, 4, 1, false), once('m-andon', () => new THREE.MeshStandardMaterial({ color: '#8a5020', emissive: lin('#ff9a34'), emissiveIntensity: 1.5, emissiveMap: P.shoji() })));
  body.position.y = 0.55; body.rotation.y = FACE;
  const frame = []; for (const y of [0.24, 0.86]) frame.push(put(new THREE.BoxGeometry(0.5, 0.06, 0.5), [0, y, 0])); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) frame.push(put(new THREE.BoxGeometry(0.05, 0.9, 0.05), [x, 0.45, z]));
  g.add(body, joined(frame, M.wood()), halo('#ff9a3c', 0.55, 1.3, [0, 0.6, 0])); g.position.set(...p); g.scale.setScalar(s); return g;
};
const bar = (a, b, r = 0.035) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), g = new THREE.BoxGeometry(l, r * 2, r * 2); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...d).normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };

// ───── 面(曲面)と動くもの
// 道の縁を細い灯りで縁取る。波打つ面は毎回引き直す
function sheet(s, kit) {
  const top = s.skin === 'dragon' ? M.scale() : M.roll(), g = new THREE.Group();
  g.add(sheetMesh(s, top, M.side(), kit.anim, 0.22));
  const n = 40, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 4), M.edge(), n * 2), m = new THREE.Matrix4();
  const lay = () => { for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { let p; if (s.V) { const f = i / (n - 1) * s.nu, a = Math.min(s.nu - 1, Math.floor(f)), k = f - a, row = j * s.nv * (s.nu + 1), p0 = s.pts[row + a], p1 = s.pts[row + a + 1]; p = p0.map((v, q) => v + (p1[q] - v) * k); } else p = s.at(i / (n - 1), j); m.makeTranslation(p[0], p[1] + 0.03, p[2]); beads.setMatrixAt(j * n + i, m); } beads.instanceMatrix.needsUpdate = true; };
  lay(); beads.frustumCulled = false; g.add(beads); if (s.V) kit.anim.push(lay);
  if (s.skin === 'dragon') { // 背の下に並ぶひれと脚の影
    const fins = [];
    for (let i = 1; i < 15; i++) for (const j of [0, 1]) { const u = i / 15, p = s.at(u, j), q = s.at(u + 0.02, j), a = Math.atan2(-(q[2] - p[2]), q[0] - p[0]), o = new THREE.Group(), leg = i % 4 === 2;
      const m = joined([tint(flat(leg ? poly([[-0.3, 0], [-0.1, -0.9], [-0.45, -1.3], [-0.15, -1.15], [-0.05, -1.45], [0.08, -1.15], [0.34, -1.25], [0.12, -0.85], [0.3, 0]]) : poly([[-0.34, 0], [-0.55, -0.75], [-0.1, -0.35], [0.36, 0]])), '#8a3a7a', '#1c0c2c', -1.3, 0)], M.cut()); o.add(m); o.position.set(p[0], p[1] - 0.2, p[2]); o.rotation.y = a; g.add(o); fins.push([o, u, j]); }
    kit.anim.push(() => { for (const [o, u, j] of fins) o.position.y = s.at(u, j)[1] - 0.2; });
  }
  return g;
}

function shadowBridge(m, kit) {
  const g = new THREE.Group(), r = rng(m.name.length * 7), hw = m.hw, hd = m.hd, along = m.name === 'root';
  const slab = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.16, hd * 2), M.ink()); slab.position.y = -0.085; slab.receiveShadow = true; g.add(slab);
  const rim = []; for (const [a, b] of [[[-hw, 0, -hd], [hw, 0, -hd]], [[hw, 0, -hd], [hw, 0, hd]], [[hw, 0, hd], [-hw, 0, hd]], [[-hw, 0, hd], [-hw, 0, -hd]]]) rim.push(bar(a, b, 0.04));
  g.add(joined(rim, M.edge()));
  // 影の中の枝。淡い墨で
  const twig = [], L = along ? hd : hw, T = along ? hw : hd, at = (u, v) => (along ? [v, 0.004, u] : [u, 0.004, v]);
  twig.push(bar(at(-L, 0), at(L, 0), 0.02));
  for (let i = 0; i < 12; i++) { const u = -L + 2 * L * (i + 0.5) / 12, side = i & 1 ? 1 : -1, v = side * T * (0.45 + r() * 0.4); twig.push(bar(at(u - 0.3, 0), at(u + 0.2, v), 0.012)); twig.push(put(new THREE.CircleGeometry(0.1 + r() * 0.08, 8), at(u + 0.3, v), [-Math.PI / 2, 0, r() * 3], [1.5, 0.7, 1])); }
  const leaf = new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#7a3a5a'), emissiveIntensity: 0.7 });
  g.add(joined(twig.map((q) => { const t = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(t.attributes)) if (k !== 'position' && k !== 'normal') t.deleteAttribute(k); return t; }), leaf));
  kit.anim.push((t, w) => { g.position.set(m.px, m.py, m.pz); });
  return g;
}

const MOVER = {
  shadow: shadowBridge,
  lantern(m, kit) { // 回り灯籠。走る馬の影が回る
    const g = new THREE.Group(), spin = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 0.22, 64), M.roll()); top.position.y = -0.112; top.receiveShadow = true; top.geometry = tint(top.geometry, '#ffffff'); spin.add(top);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(m.r - 0.04, 0.045, 8, 80).rotateX(Math.PI / 2), M.edge()); ring.position.y = 0.01; spin.add(ring);
    const horses = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; horses.push(cut('horse', null, '#1a0a14', '#3a1a2a', [Math.cos(a) * m.r * 0.62, 0.008, Math.sin(a) * m.r * 0.62], 0.62, 0).applyMatrix4(new THREE.Matrix4())); const q = horses[horses.length - 1]; q.translate(-Math.cos(a) * m.r * 0.62, -0.008, -Math.sin(a) * m.r * 0.62); q.rotateX(-Math.PI / 2); q.translate(0, 0, 0.3); q.rotateY(-a + Math.PI / 2 * 3); q.translate(Math.cos(a) * m.r * 0.62, 0.008, Math.sin(a) * m.r * 0.62); }
    spin.add(joined(horses, M.cut()));
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(m.r * 0.9, m.r * 0.8, 1.8, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#7a3a18', map: P.shoji(), emissive: lin('#ff8a2a'), emissiveMap: P.shoji(), emissiveIntensity: 0.7 })); drum.position.y = -1.15; spin.add(drum);
    const ribs = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ribs.push(bar([Math.cos(a) * m.r * 0.91, -0.2, Math.sin(a) * m.r * 0.91], [Math.cos(a) * m.r * 0.81, -2.1, Math.sin(a) * m.r * 0.81], 0.05)); if (i % 2) ribs.push(cut('horse', null, '#160812', '#160812', [Math.cos(a) * m.r * 0.9, -1.6, Math.sin(a) * m.r * 0.9], 0.8, Math.PI / 2 - a).deleteAttribute('color')); }
    spin.add(joined(ribs.map((q) => { const t = q.index ? q.toNonIndexed() : q; t.deleteAttribute('uv'); return t; }), M.ink()));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 12, 8), M.wood()); pole.position.y = -8; g.add(pole, spin, halo('#ff8a30', 0.4, m.r * 1.6, [0, -1.2, 0]));
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { spin.rotation.y = m.yaw; }); return g;
  },
  boat(m, kit) { // 紙の舟
    const g = new THREE.Group(), deck = new THREE.Mesh(tint(new THREE.BoxGeometry(m.hw * 2, m.th * 2, m.hd * 2), '#ffffff'), M.roll()); deck.position.y = -m.th; g.add(deck);
    const hull = []; for (const sx of [-1, 1]) hull.push(tint(flat(poly([[-1.75, 0.3], [-1.05, -0.75], [1.05, -0.75], [1.75, 0.3], [1.05, 0.02], [-1.05, 0.02]])), '#1a0c18', '#4a2440', -0.7, 0.2).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(sx * (m.hw + 0.03), -0.05, 0)));
    g.add(joined(hull, M.cut()));
    const rim = []; for (const sx of [-1, 1]) rim.push(bar([sx * (m.hw + 0.05), 0.02, -m.hd], [sx * (m.hw + 0.05), 0.02, m.hd], 0.045)); g.add(joined(rim, M.edge()));
    const walls = {}; for (const [k, sx, sz] of [['n', 0, -1], ['s', 0, 1], ['e', 1, 0], ['w', -1, 0]]) { const w = []; const a = [sx * (m.hw - 0.05) - Math.abs(sz) * m.hw, m.wall, sz * (m.hd - 0.05) - Math.abs(sx) * m.hd], b = [sx * (m.hw - 0.05) + Math.abs(sz) * m.hw, m.wall, sz * (m.hd - 0.05) + Math.abs(sx) * m.hd]; w.push(bar(a, b, 0.04)); for (let i = 0; i <= 3; i++) { const p = a.map((v, j) => v + (b[j] - v) * i / 3); w.push(bar([p[0], 0, p[2]], p, 0.03)); } walls[k] = joined(w, M.wood()); g.add(walls[k]); }
    g.add(andon([-m.hw - 0.1, 0.1, -m.hd], 0.8));
    kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].visible = !m.open.includes(k); }); return g;
  },
  fox(m, kit) {
    const g = new THREE.Group(), body = new THREE.Group(), r = rng(3);
    body.add(joined([cut('fox', r, '#14080e', '#5a2a22', [0, 0, 0], 0.95)], M.cut()));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), M.flame()); eye.position.set(0.09, 0.84, -0.03); body.add(eye);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 0.1, 20), M.wood()); base.position.y = 0.05; g.add(base, body);
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 24) * Math.exp(-a * 6) * 0.3 : 0; g.position.set(m.px, m.py, m.pz); body.position.y = Math.abs(Math.sin(t * 1.7 + m.x)) * 0.06; body.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  },
};

// ───── 障子と部屋
function room(kit, anim, add) {
  const Y = 9, frame = (w, h) => { const l = []; for (let i = 0; i <= 4; i++) l.push(put(new THREE.BoxGeometry(0.06, h, 0.09), [-w / 2 + i * w / 4, h / 2, 0])); for (let j = 0; j <= 5; j++) l.push(put(new THREE.BoxGeometry(w, j % 5 ? 0.05 : 0.14, 0.09), [0, j * h / 5, 0])); return joined(l, M.wood()); };
  const paper = new THREE.MeshStandardMaterial({ color: '#5a3a22', map: P.shoji(), emissive: lin('#ffb060'), emissiveMap: P.shoji(), emissiveIntensity: 0.75, side: THREE.DoubleSide });
  const panels = [0, 1].map((i) => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.9), paper); p.position.y = 1.45; g.add(p, frame(3.5, 2.9)); g.position.set(44.75 + i * 3.5, Y, 17 + i * 0.02); add(g); return g; });
  const beam = []; for (const x of [43, 50]) beam.push(put(new THREE.BoxGeometry(0.22, 3.4, 0.22), [x, Y + 1.7, 17])); beam.push(put(new THREE.BoxGeometry(7.4, 0.24, 0.3), [46.5, Y + 3.1, 17]), put(new THREE.BoxGeometry(7, 0.16, 0.14), [46.5, Y + 0.06, 17])); add(joined(beam, M.wood()));
  // 色の紙で作った人形たち
  const mat = tinted(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: '#e8e0d8' }));
  const doll = (c, hat, x, s, kind) => {
    const g = new THREE.Group(), l = [];
    l.push(tint(flat(poly([[-0.42, 0], [-0.2, 0.75], [0.2, 0.75], [0.42, 0]])), c, c));
    l.push(tint(flat(disc(0, 0.98, 0.27)).translate(0, 0, 0.01), '#ffe4c0'));
    for (const e of [-0.09, 0.09]) l.push(tint(flat(disc(e, 1.0, 0.032)).translate(0, 0, 0.02), '#2a1010'));
    for (const e of [-0.16, 0.16]) l.push(tint(flat(disc(e, 0.9, 0.05, 0.035)).translate(0, 0, 0.02), '#ff6a6a'));
    l.push(tint(flat(kind === 0 ? poly([[-0.3, 1.14], [0, 1.6], [0.3, 1.14]]) : kind === 1 ? disc(0, 1.24, 0.32, 0.12) : [disc(-0.2, 1.28, 0.11), disc(0.2, 1.28, 0.11)]).translate(0, 0, 0.03), hat));
    for (const e of [-1, 1]) l.push(tint(flat(poly([[e * 0.18, 0.62], [e * 0.62, 0.86], [e * 0.6, 0.96], [e * 0.14, 0.74]])), c));
    for (const y of [0.2, 0.42]) l.push(tint(flat(disc(0, y, 0.07)).translate(0, 0, 0.02), hat));
    g.add(joined(l, mat)); g.position.set(x, Y, 16.4); g.rotation.y = 0.45; g.scale.setScalar(s * 1.45); add(g); return g;
  };
  const dolls = [['#e8402c', '#ffcf3a', 43.6, 1.05, 0], ['#2b7fd0', '#ffffff', 44.4, 0.9, 1], ['#38a85a', '#ff8ab0', 45.2, 1.15, 2], ['#f0a020', '#7a3aa8', 46.1, 0.85, 0], ['#a44cc0', '#ffe060', 46.9, 1.0, 1], ['#e86890', '#2a9a8a', 47.7, 0.95, 2]].map((a) => doll(...a));
  // 床の間と色のもの
  // 障子の向こうは朝の色紙
  const behind = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.7), tinted(new THREE.MeshBasicMaterial({ map: pic('dawn', 512, (g, z, r) => { const q = g.createLinearGradient(0, 0, 0, z); q.addColorStop(0, '#6ac8f0'); q.addColorStop(0.6, '#ffd0a0'); q.addColorStop(1, '#ff8a70'); g.fillStyle = q; g.fillRect(0, 0, z, z); for (let i = 0; i < 70; i++) { const x = r() * z, y = r() * z; g.fillStyle = ['#e8402c', '#ffd23a', '#fff2d8', '#48b85a', '#a44cc0', '#2b7fd0'][i % 6]; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * 9, y + Math.sin(k * 1.257) * 9, 9, 5, k * 1.257, 0, TAU); g.fill(); } } }) })));
  behind.position.set(46.5, Y + 1.35, 15.15); add(behind);
  const deco = []; for (let i = 0; i < 9; i++) deco.push(tint(put(new THREE.SphereGeometry(0.2, 10, 8), [43.5 + i * 0.77, Y + 2.72 - 0.16 * Math.sin((i % 3) / 2 * Math.PI), 17.25]), ['#e8402c', '#ffd23a', '#2b9fd0', '#48b85a'][i % 4]));
  for (const [x, z, c] of [[49.4, 22.6, '#e8402c'], [43.6, 23.2, '#2b7fd0'], [49.3, 17.9, '#f0a020']]) deco.push(tint(put(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 18), [x, Y + 0.07, z]), c), tint(put(new THREE.SphereGeometry(0.2, 12, 8), [x, Y + 0.3, z]), '#fff2d8'), tint(put(new THREE.ConeGeometry(0.12, 0.3, 10), [x, Y + 0.6, z]), '#48b85a'));
  add(joined(deco, mat));
  const party = welcome(add);
  let at = null, bow = 0;
  anim.push((t, w) => {
    if (w.t < 1) at = null; else if (at === null && ((w.ball.x > 43.4 && w.ball.y > 8.6) || w.done)) at = t;
    const q = at === null ? 0 : t - at;
    behind.visible = q > 0;
    const k = ease(0.2, 2.2, q), step = ease(1.6, 3.2, q); panels[0].position.x = 44.75 - k * 3.6; panels[1].position.x = 48.25 + k * 3.6; SAT.value = ease(0.6, 3, q);
    U.uWave.value = q > 0 ? -2 + q * 17 : -10; party(t, q);
    M.tatami().emissiveIntensity = 0.04 + 0.12 * SAT.value;
    bow = w.done && q > 3.2 ? Math.min(1, bow + 0.012) : 0;
    dolls.forEach((d, i) => { d.rotation.x = bow ? Math.sin(Math.min(1, Math.max(0, bow * 1.8 - i * 0.12)) * Math.PI) * 0.55 : 0; d.position.z = 16.4 + step * (i % 2 ? 1.35 : 1.6); d.position.y = Y + (step > 0.05 ? Math.abs(Math.sin(t * 3 + i)) * 0.09 : 0); });
  });
}

// 開いた世界。色紙の狐・舟・竜が遠くに並び、紙吹雪と紙の鳥が奥へ広がる
function welcome(add) {
  const G = new THREE.Group(); add(G);
  const PITCH = -Math.atan(0.98 / Math.SQRT2), r = rng(77);
  // a は画面の右、d は奥
  const at = (a, d, y) => [47 + (a - d) * 0.707, y, 19.5 - (a + d) * 0.707];
  const sheets = (list) => { // [形, 色, 奥行きの順]
    return joined(list.map(([shape, c, z = 0]) => tint(flat(shape).translate(0, 0, z * 0.02), c)), M.cut());
  };
  const rim = (shape, w = 0.07) => { const P2 = shape.getPoints(12); return joined(P2.map((q, i) => { const n = P2[(i + 1) % P2.length]; return tint(bar([q.x, q.y, -0.01], [n.x, n.y, -0.01], w), '#fff6e0'); }), M.cut()); };
  const member = (p, s, ...meshes) => { const g = new THREE.Group(); g.add(...meshes); g.position.set(...p); g.rotation.set(PITCH, FACE, 0, 'YXZ'); g.scale.setScalar(s); G.add(g); return { g, p, s }; };
  // 狐
  const fox = SHAPE.fox();
  const F = member(at(9.6, 4.6, 8.4), 2.8, sheets([[fox[0], '#ff7a1e'], [fox[1], '#ff9a2a'], [poly([[-1.14, 0.55], [-0.92, 0.95], [-0.86, 0.66]]), '#fff4dc', 1], [poly([[-0.14, 0.5], [0.05, 0.9], [0.2, 0.62], [0.08, 0.2]]), '#fff4dc', 1], [disc(0.1, 0.88, 0.04), '#2a1010', 2], [disc(0.34, 0.72, 0.035), '#2a1010', 2]]), rim(fox[0], 0.025), rim(fox[1], 0.025));
  // 舟
  const hull = poly([[-1.7, 0.6], [-1, -0.1], [1, -0.1], [1.7, 0.6], [0.9, 0.36], [-0.9, 0.36]]), sail = poly([[-0.05, 0.45], [-0.05, 2.1], [-1, 0.6]]), sail2 = poly([[0.08, 0.45], [0.08, 1.8], [0.95, 0.6]]);
  const B = member(at(-7.2, 7.6, 10), 1.6, sheets([[hull, '#e8402c', 1], [sail, '#ffd23a'], [sail2, '#fff4dc'], [poly([[-2.1, -0.1], [-1.5, 0.22], [-0.9, -0.1], [-0.3, 0.22], [0.3, -0.1], [0.9, 0.22], [1.5, -0.1], [2.1, 0.22], [1.9, -0.45], [-1.9, -0.45]]), '#2b8fe0', 2]]), rim(hull, 0.03));
  // 竜。鱗の丸を重ねた体と、頭
  const scales = [], COLS = ['#8e4cd0', '#2aa6a0', '#f07aa0'];
  for (let i = 27; i >= 0; i--) { const u = i / 27, x = -u * 7.5, y = Math.sin(u * 9) * 0.55; scales.push([disc(x, y, 0.52 * (1 - u * 0.65)), COLS[i % 3], 27 - i]); if (i % 3 === 1) scales.push([poly([[x - 0.18, y + 0.3], [x, y + 0.95 * (1 - u * 0.6)], [x + 0.18, y + 0.3]]), '#ffd23a', 26 - i]); }
  const horn = poly([[-0.4, -0.55], [-0.1, 0.45], [-0.55, 1.25], [0.2, 0.65], [0.35, 1.35], [0.65, 0.6], [1.75, 0.3], [1.7, -0.05], [0.7, -0.1], [1.5, -0.35], [0.5, -0.65]]);
  const D = member(at(5.6, 9, 9.2), 1.35, sheets([...scales, [horn, '#8e4cd0', 30], [disc(0.45, 0.3, 0.17), '#fff6e0', 31], [disc(0.5, 0.3, 0.08), '#1c0c2c', 32]]), rim(horn, 0.04));

  const N = 480, bits = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), N));
  const seed = Array.from({ length: N }, () => [r() * 30 - 15, r() * 22 - 3, r(), r() * TAU]);
  seed.forEach((_, i) => bits.setColorAt(i, lin(PAPER[i % 8]))); bits.frustumCulled = false; G.add(bits);
  const wing = poly([[-0.7, 0.05], [-0.2, 0.02], [0.05, 0.75], [0.25, 0.04], [0.55, 0.2], [0.75, 0.08], [0.5, 0], [0.1, -0.16]]);
  const K = 34, birds = fx(new THREE.InstancedMesh(flat(wing), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), K));
  const flock = Array.from({ length: K }, (_, i) => [(i / K) * 26 - 13 + r() * 1.5, 1 + r() * 17, 10 + r() * 6, r() * TAU]);
  flock.forEach((_, i) => birds.setColorAt(i, lin(i % 4 === 0 ? '#fff6e0' : PAPER[i % 8]))); birds.frustumCulled = false; G.add(birds);
  const door = new THREE.Vector3(46.5, 10.5, 17), v = new THREE.Vector3();
  return (t, q) => {
    G.visible = q > 0; if (!G.visible) return;
    [F, B, D].forEach(({ g, p, s }, i) => { const k = ease(1 + i * 0.3, 2.3 + i * 0.3, q); g.scale.setScalar(s * k + 0.001); g.position.set(p[0], p[1] - (1 - k) * 4 + Math.sin(t * 2 + i * 2) * 0.2, p[2]); g.rotation.z = (i === 2 ? -0.24 : 0) + Math.sin(t * 1.3 + i) * 0.05; });
    seed.forEach(([a, d, k, ph], i) => { const out = ease(0.2 + k, 1.6 + k * 2, q), y = 17 - ((t * (0.6 + k * 0.7) + k * 12) % 11); v.set(...at(a, d, y)); O.position.lerpVectors(door, v, out); O.position.x += Math.sin(t + ph) * 0.4; O.rotation.set(t * 2 + ph, FACE, ph + t * 1.3); O.scale.setScalar(out + 0.001); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); });
    flock.forEach(([a, d, y, ph], i) => { const out = ease(0.4 + (i % 9) * 0.15, 2.6 + (i % 9) * 0.15, q); v.set(...at(a + Math.sin(t * 0.3 + ph) * 1.5, d, y + Math.sin(t + ph) * 0.4)); O.position.lerpVectors(door, v, out); O.rotation.set(PITCH, FACE, 0.15 * Math.sin(ph), 'YXZ'); const s = 0.9 * out + 0.001; O.scale.set(s, s * (0.25 + 0.9 * Math.sin(t * 7 + ph)), s); O.updateMatrix(); birds.setMatrixAt(i, O.matrix); });
    O.rotation.order = 'XYZ'; bits.instanceMatrix.needsUpdate = birds.instanceMatrix.needsUpdate = true;
  };
}

// ───── 景色
function build(kit) {
  const { group, anim, lv } = kit, r = rng(31), add = (...o) => group.add(...o);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), graded(new THREE.MeshStandardMaterial({ map: P.floor(), emissive: lin('#ffffff'), emissiveMap: P.floor(), emissiveIntensity: 0.55, roughness: 1 }), 'floor'));
  P.floor().wrapS = P.floor().wrapT = THREE.RepeatWrapping; P.floor().repeat.set(14, 14); floor.position.set(22, GROUND, 20); floor.receiveShadow = true; add(floor);
  // 道の縁
  const rims = []; for (const w of lv.walls) if (w.open) rims.push(bar([w.a[0], w.a[1] + 0.012, w.a[2]], [w.b[0], w.b[1] + 0.012, w.b[2]], 0.035));
  if (rims.length) add(joined(rims, M.edge()));
  // 床を支える木の柱
  const posts = []; for (const c of lv.cells.values()) if ((c.x % 3 === 0 && c.z % 3 === 0)) { const h = c.h[0] - 0.7 - GROUND; posts.push(put(new THREE.CylinderGeometry(0.11, 0.15, h, 7), [c.x + 0.5, GROUND + h / 2, c.z + 0.5])); }
  add(joined(posts, M.wood()));
  // 重なる切り紙の丘と森。遠いほど淡い
  const layers = [[], [], []], near = (x, z) => [...lv.cells.values()].some((c) => Math.abs(c.x + 0.5 - x) < 2.6 && Math.abs(c.z + 0.5 - z) < 2.6);
  const COL = [['#0e050c', '#43182a'], ['#2a0f24', '#7a3038'], ['#4a1c30', '#b85a38']];
  for (let i = 0; i < 260; i++) {
    const x = -12 + r() * 68, z = -12 + r() * 62; if (near(x, z)) continue;
    const d = x + z, k = i % 3, kind = k === 2 ? 'hill' : r() < 0.55 ? 'tree' : r() < 0.6 ? 'pine' : r() < 0.7 ? 'house' : 'hill', s = kind === 'hill' ? 0.8 + r() * 0.8 : 0.8 + r() * 1.0;
    const top = GROUND + (k === 2 ? 0 : k === 1 ? 0.02 : 0.04);
    // 道より手前(画面の下)は低く置いて、道を隠さない
    const front = d > 40; layers[k].push(papered(cut(kind, r, COL[k][0], COL[k][1], [x, top, z], front ? s * 0.75 : s * (1 + k * 0.25)), PAPER[(i * 5 + (i >> 3)) % 8]));
  }
  for (const l of layers) add(joined(l, M.back()));
  // 遠くの大きな障子。奥の壁
  const screens = [], frames = [];
  for (let i = 0; i < 12; i++) {
    const s = -30 + i * 6.4, p = [s * 0.707 + 4, 0, -s * 0.707 + 4], h = 15 + (i % 3) * 3;
    screens.push(put(new THREE.PlaneGeometry(5.6, h), [p[0] - 6, GROUND + h / 2, p[2] - 6], FACING));
    for (let k = 0; k <= 3; k++) frames.push(put(new THREE.BoxGeometry(0.09, h, 0.09), [p[0] - 5.95 + (k - 1.5) * 1.32, GROUND + h / 2, p[2] - 5.95 - (k - 1.5) * 1.32]));
    for (let k = 0; k <= 7; k++) frames.push(put(new THREE.BoxGeometry(5.6, 0.09, 0.09), [p[0] - 5.95, GROUND + k * h / 7, p[2] - 5.95], FACING));
  }
  const wall = new THREE.Mesh(mergeGeometries(screens), graded(new THREE.MeshBasicMaterial({ map: P.shoji(), color: '#8a5a48' }), 'sky')); add(wall, joined(frames, graded(M.side().clone(), 'sky')));
  // 障子に映る大きな影
  const big = [['tree', -26, 1, 2.6], ['pine', -17, 2, 2.4], ['house', -8, 5, 2.6], ['fox', 3, 7, 3.6], ['pine', 14, 1, 3], ['tree', 24, 3, 2.8], ['cat', 33, 6, 3.4], ['mouse', 41, 2, 3]].map(([n, q, y, k], i) => papered(cut(n, rng(q + 40), '#3a1408', '#5a2410', [q * 0.707 - 1.7, GROUND + y, -q * 0.707 - 1.7], k), PAPER[(i * 3) % 8]));
  add(joined(big, M.back()));
  // 灯台の行灯、道ばたの行灯
  for (const [x, y, z, s] of [[0.5, 12, 0.5, 1.4], [13.4, 8, 8.6, 1.2], [9.4, 8, 18.5, 1], [16.6, 8, 22.4, 1], [25.6, 8, 22.4, 1], [26.6, 7, 33.5, 1], [37.6, 4, 26.5, 1.1], [33.4, 9, 17.4, 1.2], [37.4, 9, 17.4, 1.2]]) add(andon([x, y, z], s));
  // 出発は大きな灯台の上
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 1.9, 4.2, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#6a3818', map: P.shoji(), emissive: lin('#ff9030'), emissiveMap: P.shoji(), emissiveIntensity: 0.8, side: THREE.DoubleSide }));
  lamp.position.set(2, 8.9, 2); lamp.rotation.y = Math.PI / 8; add(lamp, halo('#ff9030', 0.5, 5.5, [2.6, 9, 2.6]));
  const stand = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; stand.push(bar([2 + Math.cos(a) * 2.55, 11.1, 2 + Math.sin(a) * 2.55], [2 + Math.cos(a) * 1.93, 6.7, 2 + Math.sin(a) * 1.93], 0.09)); }
  for (const [y, q] of [[11.05, 2.6], [6.75, 2]]) stand.push(put(new THREE.TorusGeometry(q, 0.13, 6, 8).rotateX(Math.PI / 2), [2, y, 2], [0, Math.PI / 8, 0]));
  stand.push(put(new THREE.CylinderGeometry(0.45, 0.7, 12.8, 8), [2, 0.3, 2]));
  add(joined(stand.map((q) => { const t = q.index ? q.toNonIndexed() : q; return t; }), M.wood()), joined([0, 1, 2].map((i) => cut(['mouse', 'cat', 'fox'][i], null, '#2a0c14', '#2a0c14', [2 + [2.35, 1.5, 0.7][i], 6.88, 2 + [0.55, 1.5, 2.3][i]], 0.95)), M.cut()));
  // 灯の台
  for (const p of window.KatamukiStages.find((q) => q.id === 'kage').plates) {
    const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 48).rotateX(Math.PI / 2), M.edge().clone()), dot = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2), ring.material), gl = halo('#ffb04a', 0.55, 1.8, [0, 0.3, 0]);
    gl.material = gl.material.clone(); dot.position.y = 0.012; ring.position.y = 0.03; g.add(ring, dot, gl); g.position.set(p.x + p.w / 2, p.h, p.z + p.d / 2); add(g);
    anim.push((t, w) => { const on = w.lamp?.[p.bridge] ?? 0; ring.material.emissiveIntensity = on ? 2.6 : 0.35 + 0.3 * Math.sin(t * 4); gl.material.uniforms.k.value = on ? 1 : 0.35 + 0.2 * Math.sin(t * 4); });
    // 影を落とす木。灯りがつくと枝がのびる
    const tr = new THREE.Group(); tr.add(joined([cut('tree', rng(5), '#10060e', '#4a1e2c', [0, 0, 0], 1.25)], M.cut()));
    tr.position.set(p.x - 0.6, p.h, p.z - (p.bridge === 'root' ? 1.4 : 0.7)); if (p.bridge === 'door') tr.scale.setScalar(0.8); add(tr);
    anim.push((t, w) => { tr.rotation.z = Math.sin(t * 0.8) * 0.02 - (w.lamp?.[p.bridge] ?? 0) * 0.12; });
  }
  // 呼吸する橋の明かり。左右に揺れ、伸びる前にまたたく
  const swing = andon([20, 0, 20.4], 1.3); swing.position.y = 8.8; add(swing);
  const cord = new THREE.Mesh(new THREE.BoxGeometry(0.04, 7, 0.04), M.wood()); add(cord);
  anim.push((t, w) => {
    const q = w.t % 10, warn = q > 1.8 && q < 3, x = 20 + Math.sin(w.t / 10 * TAU - 2.4) * 2.6;
    swing.position.x = x; swing.position.z = 20.4; swing.visible = !warn || Math.sin(w.t * 26) > -0.3; cord.position.set(x, 13.4, 20.4);
  });
  // 手影絵。影を作る大きな手
  const hands = [['dog', [5.5, 7.4, 21.5], 2.1], ['rabbit', [20, 3.5, 13], 2.4], ['dog', [28, 1, 41], 1.8]].map(([n, p, s]) => { const g = new THREE.Group(); g.add(joined([cut(n, null, '#3a1220', '#1a060e', [0, 0, 0], 1)], M.cut())); const gl = halo('#ffab50', 0.6, 1.9, [-0.5, 0.2, -0.5]); g.add(gl); g.position.set(...p); g.scale.setScalar(s); add(g); return g; });
  anim.push((t) => hands.forEach((h, i) => { h.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.09; }));
  // 小さな住人
  const folk = [['cat', [13.6, 8, 12.4], 0.9], ['mouse', [3.4, 12, 0.6], 0.9], ['fox', [16.6, 8, 22.2], 0.8], ['mouse', [33.5, 4, 26.6], 1], ['cat', [26.6, 7, 36.6], 0.9]].map(([n, p, s]) => { const g = new THREE.Group(); g.add(joined([cut(n, r, '#120610', '#3a1626', [0, 0, 0], 1)], M.cut())); g.position.set(...p); g.scale.setScalar(s); add(g); return g; });
  anim.push((t) => folk.forEach((g, i) => { g.scale.y = g.scale.x * (1 + 0.04 * Math.sin(t * 2 + i)); }));
  // 影の竜の頭と尾
  const head = new THREE.Group();
  const horn = poly([[-1.6, -0.9], [-1.1, 0.4], [-1.7, 1.5], [-0.8, 0.8], [-0.6, 1.8], [-0.2, 0.85], [0.6, 0.8], [1.7, 0.45], [2.1, 0.55], [2.05, 0.05], [0.6, -0.1], [1.8, -0.35], [1.5, -0.75], [0.2, -0.6], [-0.5, -1.2]]);
  head.add(joined([tint(flat(horn), '#180a24', '#4a2460', -1, 1.4)], M.cut()));
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.flame()); eye.position.set(0.15, 0.4, 0.08); head.add(eye);
  const lines = []; horn.getPoints().forEach((q, i, a) => { const n = a[(i + 1) % a.length]; lines.push(bar([q.x, q.y, 0.02], [n.x, n.y, 0.02], 0.03)); }); head.add(joined(lines, M.edge()));
  for (const [x, y] of [[1.5, 0.05], [1.1, -0.02]]) head.add(joined([tint(flat(poly([[x, y], [x + 0.14, y - 0.3], [x + 0.28, y]])).translate(0, 0, 0.03), '#ffe8b0')], M.cut()));
  head.position.set(27.2, 6.1, 37.9); head.rotation.y = 0.5; head.scale.setScalar(1.75); add(head);
  let wake = 0; anim.push((t, w) => { wake += ((w.ball.z > 30 && w.ball.y < 8 ? 1 : 0) - wake) * 0.03; eye.scale.y = 0.08 + 0.92 * wake; head.position.y = 5.1 + wake * 0.8 + Math.sin(t * 1.4) * 0.1; });
  // 舟の川。黒い切り紙の波が行き来する
  const waves = [];
  for (let j = 0; j < 7; j++) {
    const p = [[-4.5, -1.4]]; for (let i = 0; i < 6; i++) { const x = -4.5 + i * 1.5, k = 0.7 + 0.5 * Math.abs(Math.sin(i * 2.3 + j)); for (const [u, v] of [[0, 0], [0.35, 0.08], [0.65, 0.24], [0.9, 0.46], [1.12, 0.52], [1.26, 0.42], [1.14, 0.38], [1.02, 0.3], [1.08, 0.14], [1.3, 0.03]]) p.push([x + u, v * k]); } p.push([4.5, 0], [4.5, -1.4]);
    const o = joined([papered(tint(flat(poly(p)), '#14102c', j % 2 ? '#3a5aa0' : '#6a4a8a', -1.2, 0.3), j % 2 ? '#2f86e0' : '#22b0b8')], M.back()); o.position.set(24.5 + (j % 2) * 0.4, 5.4 - j * 0.14, 25.8 + j * 1.15); o.rotation.y = 0.35; add(o);
    const crest = []; for (let i = 1; i < p.length - 2; i++) crest.push(bar([p[i][0], p[i][1], 0.01], [p[i + 1][0], p[i + 1][1], 0.01], 0.022)); o.add(joined(crest, once('m-crest', () => new THREE.MeshStandardMaterial({ color: '#102040', emissive: lin('#8ac8ff'), emissiveIntensity: 0.9 })))); waves.push(o);
  }
  anim.push((t) => waves.forEach((o, i) => { o.position.x = 24.5 + Math.sin(t * 0.8 + i * 1.3) * 0.5; }));
  // 月
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshBasicMaterial({ map: pic('moon', 256, (g, s, r) => { g.fillStyle = '#dceaff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, q = g.createRadialGradient(x, y, 0, x, y, 6 + r() * 30); q.addColorStop(0, `rgba(110,140,200,${0.15 + r() * 0.3})`); q.addColorStop(1, 'rgba(110,140,200,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); } }), fog: false })); moon.position.set(14, 3, 34); moon.rotation.set(-0.6, FACE, 0, 'YXZ'); add(moon, halo('#6a9ae8', 0.75, 4.6, [13.9, 2.9, 33.9]));
  // ただよう火の粉
  const n = 260, motes = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshBasicMaterial({ color: '#ffc070', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n)), seed = Array.from({ length: n }, () => [-4 + r() * 56, r() * 20 - 4, -4 + r() * 46, r() * TAU]);
  motes.frustumCulled = false; add(motes);
  anim.push((t) => { seed.forEach(([x, y, z, a], i) => { O.position.set(x + Math.sin(t * 0.5 + a) * 0.6, ((y + t * 0.35 + 4) % 20) - 4, z + Math.cos(t * 0.4 + a) * 0.6); O.rotation.set(0, FACE, a + t); O.scale.setScalar(0.6 + 0.6 * Math.sin(t * 2 + a) ** 2); O.updateMatrix(); motes.setMatrixAt(i, O.matrix); }); motes.instanceMatrix.needsUpdate = true; });
  // 迷いこんだ灯。玉の縁の外だけがにじむ
  const aura = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 q;void main(){float d=length(q-.5)*2.;float a=smoothstep(.2,.3,d)*pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vec3(1.,.82,.55)*a*1.5,a);}' })));
  const toEye = new THREE.Vector3(1, 0.98, 1).normalize().multiplyScalar(0.8);
  aura.rotation.set(-Math.atan(0.98 / Math.SQRT2), FACE, 0, 'YXZ'); add(aura);
  anim.push((t, w) => { aura.position.set(w.ball.x, w.ball.y, w.ball.z).add(toEye); aura.scale.setScalar(1 + 0.06 * Math.sin(t * 7)); });
  room(kit, anim, add);
}

export default {
  ground: GROUND, dust: [0.08, 0.6, '#ffd090'],
  floor: { main: ['#ffffff', '#f4e2c4'], bed: ['#ffffff', '#e8eed0'] },
  trim: { color: '#3a1a10', metalness: 0.2, roughness: 0.4 }, rail: { color: '#7a3418', roughness: 0.4 },
  mat: (n) => ({ bed: M.tatami, vine: M.roll, chute: M.scale }[n] || M.main)(),
  side: () => M.side(),
  sheet,
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  check(c, i, kit) {
    const g = new THREE.Group(), lamp = new THREE.MeshStandardMaterial({ color: '#5a3a20', emissive: lin('#ffb347'), emissiveIntensity: 0 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.1, 8), M.wood()), flame = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), lamp), glow = halo('#ffb050', 0.8, 1.1, [0, 1.3, 0]);
    post.position.y = 0.55; flame.position.y = 1.25; flame.scale.y = 1.5; g.add(post, flame, glow); g.position.set(c.x + 0.3, c.h, c.z + 0.3); let k = 0;
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = 0.25 + k * 2.4; flame.scale.y = 1.5 + 0.2 * Math.sin(t * 9 + i); glow.scale.setScalar(k + 0.001); });
    return g;
  },
  float(f, kit) { // 上へ吹く熱い風。火の粉が渦を巻いてのぼる
    const g = new THREE.Group(), h = f.y0 - f.y1, x = f.x + f.w / 2, z = f.z + f.d / 2, r = rng(61), n = 90;
    const bits = fx(new THREE.InstancedMesh(new THREE.CircleGeometry(0.1, 4), new THREE.MeshBasicMaterial({ color: '#ffd070', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), n));
    const seed = Array.from({ length: n }, () => [r() * TAU, 0.35 + r() * 1.4, r()]); bits.frustumCulled = false; g.add(bits);
    for (const [k, a] of [[0.08, 0.7], [0.24, 0.35], [0.42, 0.3], [0.6, 0.26], [0.78, 0.22], [0.96, 0.2]]) g.add(halo('#ff8a30', a, 2.2, [x, f.y1 + h * k, z]));
    // 火鉢と、重ねた紙の炎
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.1, 0.8, 16), M.wood()); pot.position.set(x, f.y1 - 0.3, z);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.08, 8, 40).rotateX(Math.PI / 2), M.edge()); lip.position.set(x, f.y1 + 0.1, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 10, 8), M.wood()); leg.position.set(x, f.y1 - 5.6, z); g.add(pot, lip, leg);
    const flames = [['#c8300c', 0.55, 2.4, 1.1], ['#ff7a18', 0.4, 1.8, 0.7], ['#ffd060', 0.28, 1.2, 0.3]].map(([c, w, tall, spread]) => {
      const list = []; for (let i = 0; i < 7; i++) { const q = i ? spread : 0, th = tall * (0.7 + r() * 0.5); list.push(put(new THREE.ConeGeometry(w, th, 7), [x + Math.cos(i * 1.05) * q, f.y1 + th / 2, z + Math.sin(i * 1.05) * q])); }
      const o = joined(list, once('m-fire' + c, () => new THREE.MeshBasicMaterial({ color: c }))); g.add(o); return o;
    });
    kit.anim.push((t) => flames.forEach((o, i) => { const k = 1 + 0.16 * Math.sin(t * (7 + i * 3) + i * 2); o.scale.y = k; o.position.y = f.y1 * (1 - k); }));
    kit.anim.push((t) => { seed.forEach(([a, q, k], i) => { const u = (t * 0.45 + k) % 1; O.position.set(x + Math.cos(a + u * 5) * q, f.y1 + 0.5 + u * h, z + Math.sin(a + u * 5) * q); O.rotation.set(0, FACE, Math.sin(a + t * 3) * 0.2); O.scale.setScalar(0.3 + Math.sin(u * Math.PI)); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); }); bits.instanceMatrix.needsUpdate = true; });
    return g;
  },
  goal(G) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 8, 60).rotateX(Math.PI / 2), M.edge()); ring.position.set(x, G.h + 0.05, z);
    g.add(ring, halo('#ffe0a0', 0.6, 2, [x, G.h + 0.3, z])); return g;
  },
  rails() { return new THREE.Group(); },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#c8682c'], [0.4, '#8a3420'], [0.62, '#481a2a'], [1, '#160a18']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 14; k++) glow(r() * W, H * (0.05 + r() * 0.5), W * (0.04 + r() * 0.09), '255,170,80', 0.55, 0.3);
  },
  mood: (() => {
    // 出発は橙、狐の森は青緑の月明かり、回り灯籠は回る色、舟は藍、戸口は夜明け
    const zone = (sun, haze, tone, pow, toneK = 0, spin = 0) => ({ sun: lin(sun), haze: lin(haze), tone: lin(tone), pow, toneK, spin });
    const Z = [zone('#ffd29a', '#5a2030', '#ffffff', 2.5), zone('#70ffe8', '#06606c', '#10e8d0', 2.1, 0.96), zone('#ffd8f0', '#34164a', '#ffffff', 2.2, 0.85, 1), zone('#a8c4ff', '#1c2458', '#7090ff', 1.9, 0.3), zone('#ffe8c8', '#c8906a', '#ffffff', 3.3)];
    const bright = lin('#c4e4ff'), white = lin('#fff6e8');
    const now = { sun: Z[0].sun.clone(), haze: Z[0].haze.clone(), pow: 2.5, spin: 0, t: 0 };
    return (t, w, { sun, haze, bloom, ball, dt }) => {
      const b = w.ball, to = Z[b.x > 31.5 && b.y > 7.5 && b.z < 24 ? 4 : b.z > 24.6 ? 3 : b.z > 17 ? 2 : b.z > 7 ? 1 : 0];
      const k = w.t < 0.5 ? 1 : Math.min(1, Math.max(dt || 0.016, Math.abs(w.t - now.t)) * 1.8), mix = (a, c) => a + (c - a) * k;
      now.sun.lerp(to.sun, k); now.haze.lerp(to.haze, k); now.pow = mix(now.pow, to.pow); now.spin = mix(now.spin, to.spin);
      U.uTone.value.lerp(to.tone, k); U.uToneK.value = mix(U.uToneK.value, to.toneK); U.uSpin.value = now.spin; U.uTime.value = t;
      const open = SAT.value; now.t = w.t;
      sun.color.copy(now.sun).lerp(white, open); sun.intensity = now.pow; haze.color.copy(now.haze).lerp(bright, open); if (bloom) bloom.strength = 0.5 - 0.3 * open;
      if (ball?.material?.emissive) { ball.material.emissive.set('#ff2a10'); ball.material.emissiveIntensity = 0.55 + 0.08 * Math.sin(t * 7); }
    };
  })(),
  build,
};
