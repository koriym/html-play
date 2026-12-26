// 「真夜中の古い館」の見た目。青い月明かりと橙の灯。前の壁がない人形の家で、どの部屋にも住人がいる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const col = (c) => new THREE.Color(c), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const BALLROOM = { x: -29.5, z: -12, r: 6.15, y: 0.58, bpm: 92 };

// 画面の右と上。カメラの向きは固定
const TOCAM = V3(1, 0.98, 1).normalize(), RIGHT = V3(1, 0, -1).normalize(), UP = new THREE.Vector3().crossVectors(TOCAM, RIGHT).normalize();
const FACE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(RIGHT, UP, TOCAM));

// ───── 形をまとめる。材料ごとに 1 つの mesh にして描画の回数を抑える
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
class Batch {
  constructor(mat) { this.mat = mat; this.list = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(M.compose(V3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V3(sx, sy, sz)));
    const c = col(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.list.push(g); return this;
  }
  box(w, h, d, color, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(r0, r1, h, color, x, y, z, n = 10, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, sx = 1, sy = 1, sz = 1, n = 12) { return this.add(new THREE.SphereGeometry(r, n, Math.max(6, n * 2 / 3 | 0)), color, x, y, z, 0, 0, 0, sx, sy, sz); }
  beam(a, b, r, color, n = 6) {
    const d = V3(...b).sub(V3(...a)), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, n);
    g.applyQuaternion(Q.setFromUnitVectors(V3(0, 1, 0), d.normalize())); return this.add(g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  mesh(cast = true) {
    if (!this.list.length) return new THREE.Group();
    const m = new THREE.Mesh(mergeGeometries(this.list), this.mat); m.castShadow = cast; m.receiveShadow = true; this.list = []; return m;
  }
}

const std = (o) => new THREE.MeshStandardMaterial(o);
const matte = () => std({ vertexColors: true, roughness: 0.82 });
const brassM = () => std({ vertexColors: true, metalness: 0.75, roughness: 0.32, emissive: '#2a1a05' });
const flat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const picture = (map, glow = 0.42, o = {}) => std({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow, roughness: 0.85, ...o });
const additive = (map, color, opacity = 1) => new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const speckle = (g, w, h, n, colors, a, b, seed = 3) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; const s = a + r() * (b - a); g.fillRect(r() * w, r() * h, s, s); } };
function radial(stops) { return tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, c] of stops) q.addColorStop(p, c); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }); }

// ───── 床の絵。1 枚で 4×4 マス
const FLOOR = {
  station: (g, s) => { // ぬれた石畳
    g.fillStyle = '#1b2033'; g.fillRect(0, 0, s, s); const r = rng(5), n = 8, w = s / n;
    for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2) / 2) * w + 3, y = j * w + 3; g.fillStyle = `hsl(${218 + r() * 22},${20 + r() * 12}%,${34 + r() * 16}%)`; g.beginPath(); g.roundRect(x, y, w - 6, w - 6, 14); g.fill(); g.fillStyle = 'rgba(190,215,255,.22)'; g.beginPath(); g.ellipse(x + w * 0.38, y + w * 0.28, w * 0.2, w * 0.08, -0.4, 0, TAU); g.fill(); }
  },
  court: (g, s) => { // 玄関の大理石
    const n = 4, w = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = (i + j) % 2 ? '#3f4a66' : '#c9c4bd'; g.fillRect(i * w, j * w, w, w); }
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; const r = rng(8);
    for (let k = 0; k < 40; k++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let i = 0; i < 4; i++) g.lineTo(x += (r() - 0.3) * 40, y += (r() - 0.5) * 30); g.stroke(); }
  },
  cloth: (g, s) => { // 廊下の緋毛氈。縁の金の筋は道の両側に出る
    g.fillStyle = '#8e1f2c'; g.fillRect(0, 0, s, s); speckle(g, s, s, 2600, ['rgba(255,170,150,.10)', 'rgba(40,0,10,.16)'], 1, 4);
    const w = s / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + 0.5) * w, y = (j + 0.5) * w; g.strokeStyle = '#d99a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + 30, y); g.lineTo(x, y + 30); g.lineTo(x - 30, y); g.closePath(); g.stroke(); disc(g, x, y, 7, '#f0c070'); }
  },
  parlor: (g, s) => { // 書斎の寄せ木
    const w = s / 8, r = rng(11);
    for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) { const y = j * s / 3 + (i % 3) * s / 9; g.fillStyle = `hsl(${24 + r() * 10},${42 + r() * 12}%,${27 + r() * 13}%)`; g.fillRect(i * w, y, w - 2, s / 3 - 2); }
    speckle(g, s, s, 1200, ['rgba(30,10,0,.25)', 'rgba(255,210,150,.08)'], 1, 3);
  },
  tower: (g, s) => { // 屋根裏の板と真鍮の鋲
    const w = s / 6, r = rng(13);
    for (let i = 0; i < 6; i++) { g.fillStyle = `hsl(${30 + r() * 10},${30 + r() * 10}%,${30 + r() * 12}%)`; g.fillRect(i * w, 0, w - 4, s); for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(20,8,0,.3)'; g.beginPath(); const x = i * w + r() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 10, s * 0.3, x - 10, s * 0.6, x, s); g.stroke(); } for (const y of [s * 0.12, s * 0.62]) { disc(g, i * w + 12, y, 5, '#d8a850'); disc(g, i * w + w - 16, y, 5, '#d8a850'); } }
  },
  slide: (g, s) => { // 月の屋根瓦
    g.fillStyle = '#142044'; g.fillRect(0, 0, s, s); const w = s / 8, r = rng(17);
    for (let j = 8; j >= -1; j--) for (let i = -1; i < 9; i++) { const x = (i + (j % 2) / 2) * w, y = j * w; g.fillStyle = `hsl(${215 + r() * 30},${30 + r() * 15}%,${33 + r() * 14}%)`; g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + w - 2, y); g.arc(x + w / 2, y + w * 0.55, w / 2 - 2, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = 'rgba(200,225,255,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(x + w / 2, y + w * 0.55, w / 2 - 4, 0.25, Math.PI - 0.25); g.stroke(); }
  },
  sweets: (g, s) => { // 朝の坂。薔薇色の瓦に金の帯
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8907a' : '#f3b08c'; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = '#ffe0a8'; g.fillRect(i * s / 8, 0, 4, s); }
    speckle(g, s, s, 700, ['rgba(255,255,255,.25)', 'rgba(150,60,70,.12)'], 2, 5);
  },
  fair: (g, s) => { // 朝の露台
    g.fillStyle = '#f0d3b0'; g.fillRect(0, 0, s, s); const w = s / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if ((i + j) % 2) { g.fillStyle = '#dca98e'; g.fillRect(i * w, j * w, w, w); } g.strokeStyle = '#fff3dc'; g.lineWidth = 4; g.strokeRect(i * w, j * w, w, w); disc(g, i * w, j * w, 9, '#fff3dc'); }
  },
  lawn: (g, s) => { g.fillStyle = '#4a3a63'; g.fillRect(0, 0, s, s); },
  main: (g, s) => { g.fillStyle = '#4b4670'; g.fillRect(0, 0, s, s); speckle(g, s, s, 900, ['rgba(255,255,255,.08)', 'rgba(0,0,0,.12)'], 2, 6); },
};
const floorTexes = {}, floorTex = (k) => (floorTexes[k] ||= tex(512, 512, FLOOR[k], true));
const GLOW = { station: 0.2, court: 0.22, cloth: 0.34, parlor: 0.34, tower: 0.34, slide: 0.45, sweets: 0.3, fair: 0.3 };
function mat(name) {
  const k = { ballroom: 'lawn', roof: 'slide', slope: 'sweets', floor: 'main' }[name] || (FLOOR[name] ? name : 'main');
  return picture(floorTex(k), GLOW[k] ?? 0.25, { vertexColors: true, roughness: k === 'station' || k === 'court' ? 0.35 : 0.8 });
}

// ───── 壁の絵
const wallpaper = () => tex(512, 512, (g, s) => {
  g.fillStyle = '#4a1d3e'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#542246' : '#451a39'; g.fillRect(i * s / 8, 0, s / 8, s); }
  g.fillStyle = 'rgba(232,170,100,.34)';
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = (i + (j % 2) / 2) * s / 4 + 30, y = j * s / 4 + 40; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * TAU / 4) * 14, y + Math.sin(k * TAU / 4) * 14, 14, 6, k * TAU / 4, 0, TAU); g.fill(); } disc(g, x, y, 5, 'rgba(255,215,140,.6)'); }
}, true);
const brick = () => tex(512, 512, (g, s) => {
  g.fillStyle = '#171326'; g.fillRect(0, 0, s, s); const r = rng(23), w = s / 6, h = s / 12;
  for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { g.fillStyle = `hsl(${255 + r() * 40},${16 + r() * 14}%,${23 + r() * 12}%)`; g.fillRect((i + (j % 2) / 2) * w + 3, j * h + 3, w - 6, h - 6); }
}, true);
const siding = () => tex(512, 512, (g, s) => {
  const r = rng(29);
  for (let j = 0; j < 10; j++) { g.fillStyle = `hsl(${230 + r() * 14},${28 + r() * 8}%,${25 + r() * 7}%)`; g.fillRect(0, j * s / 10, s, s / 10 - 4); g.fillStyle = 'rgba(170,190,255,.18)'; g.fillRect(0, j * s / 10, s, 4); g.fillStyle = '#10101f'; g.fillRect(0, j * s / 10 + s / 10 - 4, s, 4); }
}, true);

// 南京下見の壁。uv は長さに合わせて繰り返す
function panel(group, map, w, h, x, y, z, ry = 0, scale = 3, glow = 0.3) {
  const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / scale, u.getY(i) * h / scale);
  const m = new THREE.Mesh(g, picture(map, glow, { side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; group.add(m); return m;
}

// 雨の伝う窓。kind: night（青い月）/ lamp（中の灯）/ dawn
const windows = {};
function windowTex(kind) {
  return (windows[kind] ||= tex(256, 384, (g, w, h) => {
    const sky = { night: ['#9fc4ff', '#31509c', '#141f4c'], lamp: ['#ffe2a0', '#ff9e48', '#a84a2a'], dawn: ['#ffe9c8', '#ffab8a', '#9a7ac0'] }[kind];
    g.beginPath(); g.moveTo(8, h - 8); g.lineTo(8, 130); g.arc(w / 2, 130, w / 2 - 8, Math.PI, 0); g.lineTo(w - 8, h - 8); g.closePath();
    const q = g.createLinearGradient(0, 0, 0, h); sky.forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fill();
    g.save(); g.clip();
    if (kind === 'night') { disc(g, 186, 96, 30, '#f4f8ff'); g.strokeStyle = 'rgba(220,235,255,.5)'; const r = rng(31); for (let i = 0; i < 60; i++) { let x = r() * w, y = r() * h; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 7, y += 8 + r() * 8); g.stroke(); disc(g, x, y + 3, 3, 'rgba(235,245,255,.85)'); } }
    if (kind === 'lamp') { g.fillStyle = 'rgba(90,30,40,.75)'; for (const s of [0, 1]) { g.beginPath(); g.moveTo(s * w, 0); g.quadraticCurveTo(w / 2 + (s - 0.5) * 120, 120, s * w, h); g.fill(); } }
    g.restore();
    g.strokeStyle = '#1a1020'; g.lineWidth = 12; g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w / 2, h); for (const y of [134, 230]) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
  }));
}
function windowsAt(group, kind, list, ry = 0) {
  const geos = list.map(([x, y, z, w = 1.3, h = 2, r = ry]) => new THREE.PlaneGeometry(w, h).applyMatrix4(M.compose(V3(x, y, z), Q.setFromEuler(E.set(0, r, 0)), V3(1, 1, 1))));
  const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ map: windowTex(kind), transparent: true, alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide }));
  group.add(m); return m;
}

// ───── 炎・灯りの輪・床の明かりだまり・光の筋
function lights(kit, flames, pools, shafts) {
  const G = kit.base, drop = radial([[0, 'rgba(255,255,230,1)'], [0.35, 'rgba(255,190,80,.95)'], [1, 'rgba(255,90,10,0)']]), soft = radial([[0, 'rgba(255,255,255,.75)'], [0.4, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]);
  const plane = new THREE.PlaneGeometry(1, 1), F = new THREE.InstancedMesh(plane, additive(drop, '#ffffff'), flames.length), H = new THREE.InstancedMesh(plane, additive(soft, '#ff9a3c', 0.55), flames.length);
  for (const m of [F, H]) { fx(m); m.frustumCulled = false; G.add(m); }
  const P = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), additive(soft, '#ffffff', 0.34), pools.length);
  pools.forEach(([x, y, z, r, c], i) => { P.setMatrixAt(i, M.compose(V3(x, y + 0.03, z), Q.identity(), V3(r * 2, 1, r * 2))); P.setColorAt(i, col(c)); });
  fx(P); P.renderOrder = 1; G.add(P);
  const beam = tex(64, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; for (const [x, ww, a] of [[4, 56, 0.35], [14, 14, 0.6], [38, 8, 0.8]]) { g.globalAlpha = a; g.fillRect(x, 0, ww, h); } });
  const geos = shafts.map(([x, y, z, len, wide, ry]) => new THREE.PlaneGeometry(wide, len).translate(0, -len / 2, 0).applyMatrix4(M.compose(V3(x, y, z), Q.setFromEuler(E.set(-0.6, ry, 0, 'YXZ')), V3(1, 1, 1))));
  if (geos.length) { const s = fx(new THREE.Mesh(mergeGeometries(geos), additive(beam, '#7fa8ff', 0.2))); s.material.side = THREE.DoubleSide; G.add(s); }
  kit.anim.push((t) => {
    flames.forEach(([x, y, z, s = 1], i) => {
      const k = 1 + 0.18 * Math.sin(t * 13 + i * 2.3) + 0.1 * Math.sin(t * 23 + i);
      F.setMatrixAt(i, M.compose(V3(x + Math.sin(t * 9 + i) * 0.012, y + 0.1 * s * k, z), FACE, V3(0.2 * s, 0.34 * s * k, 1)));
      H.setMatrixAt(i, M.compose(V3(x, y + 0.1 * s, z), FACE, V3(1.5 * s * k, 1.5 * s * k, 1)));
    });
    F.instanceMatrix.needsUpdate = H.instanceMatrix.needsUpdate = true;
  });
}

// ───── 幽霊。縁が明るく、中は透ける
const ghostMat = (fade) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uFade: fade },
  vertexShader: `attribute vec3 color; varying vec3 vN, vV, vC; varying float vY;
    void main(){ mat4 im = mat4(1.);
      #ifdef USE_INSTANCING
      im = instanceMatrix;
      #endif
      vec4 mv = modelViewMatrix * im * vec4(position,1.); vN = normalize(normalMatrix * mat3(im) * normal); vV = -mv.xyz; vC = color; vY = position.y; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uFade; varying vec3 vN, vV, vC; varying float vY;
    void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.5);
      float a = (.27 + .72 * f) * smoothstep(0., .45, vY);
      vec3 c = mix(vC, vec3(1.3, 1.45, 1.6), f);
      gl_FragColor = vec4(c, a * uFade); }`,
});
// 貴婦人 0 / 紳士 1。足はなく、裾は床の上でぼやける
function ghostGeo(kind) {
  const B = new Batch(null), skin = kind ? '#4f86c8' : '#8a6ad0', P = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
  B.add(new THREE.LatheGeometry(P(kind ? [[0.16, 0], [0.24, 0.35], [0.2, 0.75], [0.3, 1.16], [0.1, 1.34], [0.001, 1.36]] : [[0.62, 0], [0.54, 0.28], [0.34, 0.6], [0.14, 0.82], [0.24, 1.14], [0.09, 1.3], [0.001, 1.32]]), 18), skin);
  B.ball(0.21, '#9fc0ee', 0, 1.53, 0, 1, 1.05, 1, 14);
  for (const s of [-1, 1]) { B.beam([s * 0.24, 1.14, 0], [s * 0.5, 1.0, 0.22], 0.055, skin); B.beam([s * 0.5, 1.0, 0.22], [s * 0.2, 1.12, 0.46], 0.045, skin); B.ball(0.07, '#cfe2ff', s * 0.2, 1.12, 0.46); }
  if (kind) { B.cyl(0.15, 0.15, 0.3, '#3a5a9a', 0, 1.86, 0, 14); B.cyl(0.27, 0.27, 0.035, '#3a5a9a', 0, 1.72, 0, 16); for (const s of [-1, 1]) B.add(new THREE.ConeGeometry(0.1, 0.5, 6), skin, s * 0.1, 0.55, -0.2, -0.5); }
  else { B.ball(0.14, '#b79ae8', 0, 1.75, -0.08); B.ball(0.09, '#b79ae8', 0, 1.9, -0.08); B.add(new THREE.TorusGeometry(0.46, 0.035, 6, 28), '#d8c8ff', 0, 0.2, 0, Math.PI / 2); }
  return mergeGeometries(B.list);
}
// 目と口は透けない。小さくて可笑しい顔
function faceGeo() {
  const B = new Batch(null);
  for (const s of [-1, 1]) { B.ball(0.04, '#141033', s * 0.075, 1.57, 0.19, 1, 1.5, 0.6, 8); B.ball(0.014, '#ffffff', s * 0.075 + 0.012, 1.59, 0.215, 1, 1, 1, 6); B.ball(0.035, '#ff8ab0', s * 0.13, 1.5, 0.165, 1, 0.6, 0.4, 8); }
  B.ball(0.028, '#141033', 0, 1.47, 0.2, 1.3, 1, 0.5, 8);
  return mergeGeometries(B.list);
}
// n 体の幽霊。pose(i, t, w) が {x,y,z,ry,s,tilt,roll,fade} を返す
function troupe(kit, kind, n, pose, parent = kit.base) {
  const fade = { value: 1 }, body = fx(new THREE.InstancedMesh(ghostGeo(kind), ghostMat(fade), n)), face = fx(new THREE.InstancedMesh(faceGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false }), n));
  body.frustumCulled = face.frustumCulled = false; body.renderOrder = 3; face.renderOrder = 2; parent.add(body, face);
  kit.anim.push((t, w) => {
    let f = 1;
    for (let i = 0; i < n; i++) {
      const p = pose(i, t, w); f = p.fade ?? f;
      M.compose(V3(p.x, p.y, p.z), Q.setFromEuler(E.set(p.tilt || 0, p.ry || 0, p.roll || 0, 'YXZ')), V3(p.s || 1, p.s || 1, p.s || 1)); body.setMatrixAt(i, M); face.setMatrixAt(i, M);
    }
    body.instanceMatrix.needsUpdate = face.instanceMatrix.needsUpdate = true; fade.value = f; face.material.opacity = f; body.visible = face.visible = f > 0.01;
  });
}
const seen = {}; // 隠しを見つけた時刻
const since = (w, id, t) => { if (!w.found?.has(id)) { delete seen[id]; return -1; } return t - (seen[id] ??= t); };

// ───── 庭と門、玄関
function garden(kit, lit) {
  const { base: G, anim } = kit, B = new Batch(matte()), I = new Batch(std({ vertexColors: true, metalness: 0.6, roughness: 0.45, emissive: '#0c1024' })), r = rng(41);
  const bush = (x, z, s) => { for (let i = 0; i < 4; i++) B.ball(s * (0.5 + r() * 0.3), ['#14443f', '#1b5348', '#123a40'][i % 3], x + (r() - 0.5) * s, -0.45 + s * 0.45, z + (r() - 0.5) * s, 1, 0.85, 1, 10); };
  for (let i = 0; i < 26; i++) bush(-10 + r() * 20, -1.3 - r() * 3.5, 0.6 + r() * 0.5);
  for (let i = 0; i < 12; i++) bush(-8 + r() * 18, 6.6 + r() * 3, 0.4 + r() * 0.3);
  // ねじれた裸の木
  const tree = (x, z, h) => { const go = (p, d, len, rad, depth) => { const q = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]; B.beam(p, q, rad, '#2a2140'); if (depth) for (const s of [-1, 1]) { const n = V3(d[0] + s * (0.5 + r() * 0.4), d[1] * 0.8 + r() * 0.3, d[2] + (r() - 0.5) * 0.9).normalize(); go(q, [n.x, n.y, n.z], len * 0.72, rad * 0.6, depth - 1); } }; go([x, -0.5, z], [0, 1, 0], h, 0.2, 4); };
  tree(5, -3.5, 1.9); tree(-4.5, -3, 2.2); tree(-9.5, -4.5, 2.4); tree(9, -1.5, 1.6);
  // 鉄の柵
  for (let x = -8.8; x <= 8; x += 0.45) { I.cyl(0.025, 0.025, 1.3, '#39406a', x, 0.15, -0.7, 5); I.add(new THREE.ConeGeometry(0.06, 0.16, 5), '#6a74b0', x, 0.9, -0.7); }
  for (const y of [-0.15, 0.6]) I.box(16.8, 0.05, 0.05, '#39406a', -0.4, y, -0.7);
  // 門柱と、かぼちゃの灯
  for (const z of [-0.45, 5.45]) {
    B.box(0.6, z > 0 ? 1.3 : 2.6, 0.6, '#4b4a6c', -0.6, (z > 0 ? 1.3 : 2.6) / 2 - 0.45, z); B.box(0.8, 0.16, 0.8, '#6b6a90', -0.6, (z > 0 ? 1.3 : 2.6) - 0.4, z);
    const y = (z > 0 ? 1.3 : 2.6) - 0.05; B.ball(0.28, '#ff8a2a', -0.6, y, z, 1, 0.82, 1); for (const s of [-1, 1]) lit.face.box(0.02, 0.09, 0.09, '#fff2a0', -0.33, y + 0.04, z + s * 0.1, 0, 0.6); lit.flames.push([-0.6, y + 0.2, z, 0.8]); lit.pools.push([-0.6, 0, z + (z > 0 ? -0.6 : 0.6), 1.8, '#ff8a30']);
  }
  G.add(B.mesh(), I.mesh());
  // ひとりでに開く鉄の門。手前の扉は低くして道を隠さない
  const leaf = (z, s, h) => {
    const g = new THREE.Group(), L = new Batch(std({ vertexColors: true, metalness: 0.6, roughness: 0.4, emissive: '#10142c' }));
    for (let i = 0; i <= 6; i++) { const u = i * 0.4, top = h + Math.sin(i / 6 * Math.PI / 2) * 0.5; L.cyl(0.03, 0.03, top, '#525a92', 0, top / 2, s * u, 5); L.ball(0.06, '#d8b060', 0, top, s * u, 1, 1.4, 1, 6); }
    for (const y of [0.18, h * 0.8]) L.box(0.06, 0.07, 2.4, '#525a92', 0, y, s * 1.2);
    L.add(new THREE.TorusGeometry(0.3, 0.03, 6, 18), '#d8b060', 0, h * 0.5, s * 1.2, 0, Math.PI / 2);
    g.add(L.mesh()); g.position.set(-0.6, 0, z); G.add(g); return g;
  };
  const a = leaf(-0.1, 1, 1.9), b = leaf(5.1, -1, 0.9); let open = 0;
  anim.push((t, w) => { const want = w.ball.x < 2.2 ? 1 : 0; open += (want - open) * 0.06; a.rotation.y = -open * 1.45 + Math.sin(open * 20) * 0.03 * (1 - open); b.rotation.y = open * 1.45; });
  // ふくろう。見つけると羽を広げて首を回す
  const owl = new THREE.Group(), head = new THREE.Group(), O = new Batch(matte());
  O.cyl(0.07, 0.1, 1.1, '#4a3a5a', 0, 0.55, 0); O.ball(0.3, '#8a6a4a', 0, 1.38, 0, 0.9, 1.1, 0.8); O.ball(0.2, '#e8cfa0', 0, 1.34, 0.14, 0.8, 1, 0.7);
  owl.add(O.mesh()); const H = new Batch(matte());
  H.ball(0.25, '#9a785a', 0, 0, 0, 1.1, 0.9, 1); for (const s of [-1, 1]) { H.add(new THREE.ConeGeometry(0.07, 0.18, 5), '#6a4a3a', s * 0.17, 0.24, 0); H.ball(0.1, '#ffd84a', s * 0.1, 0.03, 0.21, 1, 1, 0.5); H.ball(0.045, '#140c20', s * 0.1, 0.03, 0.27); } H.add(new THREE.ConeGeometry(0.04, 0.12, 5), '#ff9a30', 0, -0.06, 0.25, Math.PI);
  head.add(H.mesh()); head.position.y = 1.85; owl.add(head);
  const wings = [-1, 1].map((s) => { const W = new Batch(matte()); W.ball(0.24, '#6a4c3a', s * 0.16, -0.18, 0, 0.75, 1.3, 0.35); const m = W.mesh(); const g = new THREE.Group(); g.add(m); g.position.set(s * 0.2, 1.55, 0); owl.add(g); return g; });
  owl.position.set(-2.5, 0, 0.45); owl.rotation.y = 0.5; G.add(owl);
  anim.push((t, w) => { const k = since(w, 'fukurou', t), on = k >= 0 && k < 3.5; head.rotation.y = k >= 0 && k < 1.6 ? smooth(0, 1.6, k) * TAU : Math.sin(t * 0.6) * 0.5; wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (on ? 1.2 + Math.sin(k * 14) * 0.5 : 0.05); }); });
  // 水たまりの波紋
  const ring = new THREE.InstancedMesh(new THREE.RingGeometry(0.85, 1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#9fc4ff', transparent: true, opacity: 0.4, depthWrite: false }), 46);
  const spots = Array.from({ length: 46 }, () => [-9 + r() * 17, r() < 0.7 ? r() * 5 : -1 - r() * 2, r()]);
  fx(ring); G.add(ring);
  anim.push((t, w) => { ring.visible = w.ball.x > -14; if (!ring.visible) return; spots.forEach(([x, z, ph], i) => { const k = (t * 1.3 + ph * 7) % 1, q = 0.02 + k * 0.28, y = x < -9 ? 0.62 : x < -6 ? (-6 - x) * 0.2 + 0.02 : z > -0.2 && z < 5.2 ? 0.015 : -0.43; ring.setMatrixAt(i, M.compose(V3(x, y, z), Q.identity(), V3(q * (1 - k * 0.3), 1, q * (1 - k * 0.3)))); }); ring.instanceMatrix.needsUpdate = true; });
}

function porch(kit, lit) {
  const { base: G, anim } = kit, B = new Batch(matte());
  // 奥の正面の壁と、二階の窓
  panel(G, siding(), 4.2, 6.2, -12.2, 2.65, -1.9, Math.PI / 2);
  panel(G, siding(), 3.4, 6.2, -10.5, 2.65, -4);
  windowsAt(G, 'lamp', [[-12.15, 3.9, -2, 1.1, 1.7], [-12.15, 1.6, -2.6, 1, 1.6]], Math.PI / 2);
  windowsAt(G, 'night', [[-10.5, 3.6, -3.96, 1.2, 1.8]]);
  B.box(0.4, 0.3, 4.6, '#6a5a8a', -12.1, 5.85, -1.9); B.add(new THREE.ConeGeometry(2.6, 1.8, 4), '#2a2450', -11.6, 6.9, -2.4, 0, Math.PI / 4);
  // 柱とランタン
  for (const [z, h] of [[0.35, 3.2], [4.75, 1.2]]) {
    B.cyl(0.17, 0.2, h, '#d8d0e8', -11.9, 0.6 + h / 2, z); B.box(0.5, 0.16, 0.5, '#f0e8ff', -11.9, 0.66 + h, z);
    lit.face.box(0.2, 0.26, 0.2, '#ffc060', -11.9, 0.9 + h, z); B.add(new THREE.ConeGeometry(0.2, 0.16, 4), '#2a2038', -11.9, 1.12 + h, z, 0, Math.PI / 4); lit.flames.push([-11.9, 0.86 + h, z, 0.9]); lit.pools.push([-11.2, 0.6, z + (z < 2 ? 0.7 : -0.7), 2, '#ff9030']);
  }
  G.add(B.mesh());
  // ひとりでに開く玄関
  const door = (z, s, h) => {
    const g = new THREE.Group(), D = new Batch(matte());
    D.box(0.12, h, 1.55, '#6a2a3a', 0, h / 2, s * 0.78); for (const y of [h * 0.28, h * 0.72]) D.box(0.15, h * 0.3, 1.1, '#8a3a48', 0, y, s * 0.78);
    D.ball(0.08, '#e8c060', 0.1, h * 0.5, s * 1.35); D.ball(0.08, '#e8c060', -0.1, h * 0.5, s * 1.35);
    g.add(D.mesh()); g.position.set(-12, 0.6, z); G.add(g); return g;
  };
  const a = door(0.85, 1, 2.6), b = door(4.15, -1, 1.5); let open = 0;
  anim.push((t, w) => { const x = w.ball.x, want = x < -7.2 ? 1 : 0; open += (want - open) * 0.05; a.rotation.y = -open * 1.62; b.rotation.y = open * 1.62; b.visible = x > -13.6; });
}

// ───── 肖像画の廊下
const SITTERS = [-13.6, -16.2, -18.2, -20.4, -22.7];
function corridor(kit, lit) {
  const { base: G, anim } = kit, B = new Batch(matte());
  panel(G, wallpaper(), 12, 4.2, -18, 2.65, 0.45, 0, 3, 0.36);
  B.box(12, 0.9, 0.12, '#3a1a28', -18, 1.05, 0.5); B.box(12, 0.09, 0.2, '#d8a060', -18, 1.53, 0.52); B.box(12, 0.22, 0.3, '#c89050', -18, 4.8, 0.5);
  for (let x = -12.2; x > -24; x -= 2.36) B.box(0.14, 3.2, 0.14, '#7a3a4a', x, 3.15, 0.52);
  // 5 人のご先祖。目は別に描いて玉を追う
  const paint = (g, i, wink) => {
    g.save(); g.translate(i * 256, 0);
    g.fillStyle = ['#1f3a4a', '#3a2a14', '#14342a', '#3a1430', '#20264a'][i]; g.fillRect(0, 0, 256, 320);
    g.fillStyle = ['#8a2a3a', '#2a4a7a', '#4a6a2a', '#c88a2a', '#5a3a7a'][i]; g.beginPath(); g.ellipse(128, 330, 104, 112, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#f4ecdc'; g.beginPath(); g.moveTo(96, 224); g.lineTo(128, 290); g.lineTo(160, 224); g.fill();
    g.fillStyle = ['#e8e0d0', '#7a4a20', '#c8c8d8', '#1a1420', '#c85a2a'][i]; g.beginPath(); g.ellipse(128, [118, 100, 110, 96, 126][i], [86, 66, 74, 92, 82][i], [74, 62, 96, 70, 88][i], 0, 0, TAU); g.fill();
    disc(g, 128, 146, 66, '#f6d2b0'); for (const s of [-1, 1]) { disc(g, 128 + s * 42, 170, 15, 'rgba(230,100,100,.45)'); disc(g, 128 + s * 26, 134, 17, '#ffffff'); }
    g.strokeStyle = '#3a1c20'; g.lineWidth = 6; g.lineCap = 'round';
    if (wink) { disc(g, 154, 134, 19, '#f6d2b0'); g.beginPath(); g.arc(154, 128, 15, 0.3, Math.PI - 0.3); g.stroke(); g.beginPath(); g.arc(128, 172, 24, 0, Math.PI); g.fillStyle = '#5a1420'; g.fill(); g.fillStyle = '#ff6a80'; g.beginPath(); g.ellipse(134, 200, 14, 20, 0, 0, TAU); g.fill(); }
    else { g.beginPath(); if (i % 2) g.arc(128, 164, 20, 0.35, Math.PI - 0.35); else { g.moveTo(108, 184); g.lineTo(148, 180); } g.stroke(); }
    if (i === 1 || i === 2) { g.strokeStyle = i === 2 ? '#e8e8f0' : '#4a2a10'; g.lineWidth = 12; g.beginPath(); g.moveTo(84, 160); g.quadraticCurveTo(104, 178, 128, 166); g.quadraticCurveTo(152, 178, 172, 160); g.stroke(); }
    disc(g, 128, 152, 10, '#e8a890');
    if (i === 3) { g.fillStyle = '#1a1420'; g.fillRect(84, 24, 88, 62); g.fillRect(58, 80, 140, 16); }
    g.restore();
  };
  const atlas = tex(1280, 320, (g) => { for (let i = 0; i < 5; i++) paint(g, i); }), face = atlas.image.getContext('2d');
  const geos = SITTERS.map((x, i) => { const g = new THREE.PlaneGeometry(1.36, 1.7), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (i + u.getX(k)) / 5); return g.translate(x, 2.85, 0.56); });
  G.add(new THREE.Mesh(mergeGeometries(geos), picture(atlas, 0.62)));
  const F = new Batch(brassM());
  for (const x of SITTERS) { for (const s of [-1, 1]) { F.box(0.14, 2, 0.14, '#e8b050', x + s * 0.75, 2.85, 0.6); F.box(1.64, 0.14, 0.14, '#e8b050', x, 2.85 + s * 0.92, 0.6); F.ball(0.12, '#ffd070', x + s * 0.75, 3.77, 0.62); F.ball(0.12, '#ffd070', x + s * 0.75, 1.93, 0.62); } }
  // 壁の燭台
  for (const x of [-14.9, -17.2, -19.3, -21.6]) { F.box(0.08, 0.08, 0.3, '#d8a040', x, 2.6, 0.62); F.cyl(0.13, 0.07, 0.09, '#d8a040', x, 2.62, 0.78); B.cyl(0.05, 0.05, 0.3, '#fff2d8', x, 2.8, 0.78, 6); lit.flames.push([x, 2.95, 0.78, 0.9]); lit.pools.push([x, 0.6, 1.9, 1.6, '#ff8a2a']); }
  G.add(F.mesh(false), B.mesh(false));
  const pup = new THREE.InstancedMesh(new THREE.CircleGeometry(0.043, 10), new THREE.MeshBasicMaterial({ color: '#160a14', toneMapped: false }), 10); G.add(fx(pup));
  let winked = false;
  anim.push((t, w) => {
    const b = w.ball, k = since(w, 'gosenzo', t), wink = k >= 0 && k < 3;
    if (wink !== winked) { winked = wink; paint(face, 2, wink); atlas.needsUpdate = true; }
    SITTERS.forEach((x, i) => [-1, 1].forEach((s, j) => {
      const ex = x + s * 26 / 256 * 1.36, ey = 2.85 + (160 - 134) / 320 * 1.7, dx = clamp((b.x - ex) / 2.2, -1, 1), dy = clamp((b.y - ey) / 2.2, -1, 1);
      pup.setMatrixAt(i * 2 + j, M.compose(V3(ex + dx * 0.045, ey + dy * 0.03, 0.57), Q.identity(), V3(wink && i === 2 && s > 0 ? 0 : 1, 1, 1)));
    })); pup.instanceMatrix.needsUpdate = true;
  });
  // 天井の近くを漂う小さい住人
  troupe(kit, 1, 1, (i, t) => ({ x: -19 + Math.sin(t * 0.23) * 4.5, y: 3.6 + Math.sin(t * 1.3) * 0.2, z: -0.4 + 1.4, ry: Math.cos(t * 0.23) > 0 ? 1.2 : -1.2, s: 0.55, roll: Math.sin(t * 1.3) * 0.12 }));
}

// ───── 書斎
function library(kit, lit) {
  const { base: G, anim } = kit, B = new Batch(matte()), books = new Batch(std({ vertexColors: true, roughness: 0.7, emissive: '#140c08' })), r = rng(43);
  const COL = ['#c0393f', '#2f8a6a', '#d8a03a', '#3a5aa8', '#8a3a8a', '#d86a2a', '#e8d8b0'];
  // u0..u1 の本棚。along が 'z' なら x 固定で +x を向き、'x' なら z 固定で +z を向く
  const shelf = (along, at, u0, u1, H, tgt = books, wood = B) => {
    const put = (w, h, d, c, u, y, out, batch, rz = 0) => (along === 'z' ? batch.box(d, h, w, c, at + out, y, u, 0, rz) : batch.box(w, h, d, c, u, y, at + out, 0, 0, rz));
    put(u1 - u0, H, 0.12, '#2a140c', (u0 + u1) / 2, H / 2 + 0.3, 0, wood);
    for (let y = 0.34; y < H; y += 0.72) {
      put(u1 - u0, 0.08, 0.4, '#6a3a1c', (u0 + u1) / 2, y + 0.26, 0.2, wood);
      for (let u = u0 + 0.1; u < u1 - 0.12;) { const w = 0.08 + r() * 0.09, h = 0.4 + r() * 0.2; if (r() < 0.93) put(w - 0.012, h, 0.26, COL[r() * COL.length | 0], u + w / 2, y + 0.3 + h / 2, 0.2, tgt); u += w; }
    }
    for (const u of [u0, u1]) put(0.14, H + 0.2, 0.5, '#7a4420', u, H / 2 + 0.35, 0.2, wood);
    put(u1 - u0 + 0.3, 0.18, 0.56, '#8a5028', (u0 + u1) / 2, H + 0.4, 0.2, wood);
  };
  shelf('z', -32.9, -0.6, 1.5, 3.6); shelf('z', -32.9, 3.5, 5.8, 3.6);
  shelf('x', -0.55, -27.6, -24.2, 3.2);
  panel(G, wallpaper(), 6.6, 5.4, -33.05, 2.5, 2.5, Math.PI / 2, 3, 0.26);
  windowsAt(G, 'night', [[-32.84, 4.2, 0.4, 0.9, 1.3], [-32.84, 4.2, 4.6, 0.9, 1.3]], Math.PI / 2);
  // 回る本棚の隠し扉
  const D = new Batch(matte()), K = new Batch(std({ vertexColors: true, roughness: 0.7, emissive: '#1c1008' })), rot = new THREE.Group();
  shelf('x', 0, -0.9, 0.9, 3, K, D); rot.add(D.mesh(), K.mesh(false)); rot.position.set(-32.55, -0.3, 2.5); rot.rotation.y = Math.PI / 2; G.add(rot);
  let spin = 0;
  anim.push((t, w) => { const want = w.ball.x < -26.2 && w.ball.x > -33 && w.ball.z < 5.5 && w.ball.z > -5 ? Math.PI : 0; spin += clamp(want - spin, -0.025, 0.025); rot.rotation.y = Math.PI / 2 + spin; });
  // 緑の読書灯と地球儀
  const F = new Batch(brassM());
  for (const [x, z] of [[-24.8, 0.25], [-32.2, -0.2], [-32.2, 5.4]]) { F.cyl(0.04, 0.04, 0.9, '#d8a040', x, 1.05, z); F.cyl(0.18, 0.2, 0.06, '#d8a040', x, 0.62, z); lit.face.add(new THREE.CylinderGeometry(0.1, 0.3, 0.22, 12, 1, true), '#5af0a0', x, 1.55, z); lit.flames.push([x, 1.3, z, 0.8]); lit.pools.push([x + 0.5, 0.6, z + 0.4, 1.6, '#60ffb0']); }
  F.add(new THREE.TorusGeometry(0.46, 0.025, 6, 30), '#d8a040', -26.4, 1.25, 0.2, 0, 0.8, 0.35); B.ball(0.4, '#2a7a8a', -26.4, 1.25, 0.2, 1, 1, 1, 18); for (let i = 0; i < 9; i++) B.ball(0.14, '#c8b060', -26.4 + Math.cos(i * 2.4) * 0.32, 1.25 + Math.sin(i * 1.7) * 0.25, 0.2 + Math.sin(i * 2.4) * 0.32, 1, 0.7, 1, 6);
  F.cyl(0.05, 0.16, 0.5, '#8a5a20', -26.4, 0.55, 0.2);
  G.add(B.mesh(false), books.mesh(false), F.mesh(false));
  // 舞い上がる本
  const fly = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.08, 0.3), std({ color: '#ffffff', roughness: 0.6, emissive: '#201410' }), 14);
  for (let i = 0; i < 14; i++) fly.setColorAt(i, col(COL[i % 7]));
  fly.frustumCulled = false; G.add(fly);
  anim.push((t, w) => { fly.visible = w.ball.x < -16; if (!fly.visible) return; for (let i = 0; i < 14; i++) { const a = t * 0.35 + i * 0.45; fly.setMatrixAt(i, M.compose(V3(-31.4 + Math.cos(a) * 1.1, 2.6 + (i % 5) * 0.45 + Math.sin(t * 2 + i) * 0.18, 2.5 + Math.sin(a) * 3), Q.setFromEuler(E.set(Math.sin(t * 6 + i) * 0.4, a, Math.sin(t * 5 + i) * 0.5)), V3(1, 1, 1))); } fly.instanceMatrix.needsUpdate = true; });
  // 本を読む住人
  troupe(kit, 1, 1, (i, t) => ({ x: -25.4, y: 0.6 + Math.sin(t * 1.1) * 0.12, z: 0.35, ry: -0.4, s: 0.9, tilt: 0.18 }));
}

// ───── 舞踏会
function ballroom(kit, lit) {
  const { base: G, anim } = kit, { x: cx, z: cz, r: R, y } = BALLROOM, B = new Batch(matte()), F = new Batch(brassM());
  // 回る市松の床
  const floor = tex(1024, 1024, (g, s) => {
    const c = s / 2, rings = [0, 0.16, 0.34, 0.52, 0.7, 0.87, 0.985], n = 28;
    g.fillStyle = '#d8a850'; disc(g, c, c, c, '#d8a850');
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { g.fillStyle = (i + k) % 2 ? (k % 2 ? '#1e1446' : '#281c56') : '#8f7cc0'; g.beginPath(); g.arc(c, c, rings[k + 1] * c, i / n * TAU, (i + 1) / n * TAU); g.arc(c, c, rings[k] * c, (i + 1) / n * TAU, i / n * TAU, true); g.fill(); }
    g.strokeStyle = '#e8c070'; g.lineWidth = 7; for (const q of rings.slice(1)) { g.beginPath(); g.arc(c, c, q * c, 0, TAU); g.stroke(); }
    disc(g, c, c, c * 0.16, '#2c2058'); g.fillStyle = '#f0c870'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q = c * (i % 2 ? 0.05 : i % 4 ? 0.1 : 0.155); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } g.fill();
  });
  const top = new THREE.Mesh(new THREE.CircleGeometry(R + 0.02, 84).rotateX(-Math.PI / 2), picture(floor, 0.25, { roughness: 0.28, metalness: 0.15 }));
  top.position.set(cx, y + 0.012, cz); top.receiveShadow = true; G.add(top);
  // 拍に合わせて広がる光の輪
  const waves = [0, 1].map((i) => { const m = fx(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), additive(null, '#8ab4ff', 0.4))); m.position.set(cx, y + 0.02 + i * 0.002, cz); G.add(m); return m; });
  // 舞台の外の板の間と、金の縁
  B.add(new THREE.RingGeometry(R + 0.05, R + 2.4, 72, 1), '#3a2250', cx, y - 0.25, cz, -Math.PI / 2);
  B.cyl(R + 2.4, R + 2.2, 0.5, '#221438', cx, y - 0.52, cz, 56);
  F.add(new THREE.TorusGeometry(R + 0.12, 0.07, 6, 90), '#e8b860', cx, y - 0.06, cz, Math.PI / 2);
  // 奥の弧に、高い窓と柱。出口（角 180°）は開けておく
  const wins = [], cur = new Batch(matte());
  for (let i = 0; i < 6; i++) {
    const a = (-52 - i * 19) * Math.PI / 180, px = cx + Math.cos(a) * (R + 1.9), pz = cz + Math.sin(a) * (R + 1.9);
    wins.push([px, 2.75, pz, 1.7, 3.6, Math.atan2(cx - px, cz - pz)]);
    lit.shafts.push([px + (cx - px) * 0.05, 4.2, pz + (cz - pz) * 0.05, 6.5, 1.5, Math.atan2(cx - px, cz - pz)]);
    const b = a + 9.5 * Math.PI / 180, qx = cx + Math.cos(b) * (R + 1.95), qz = cz + Math.sin(b) * (R + 1.95);
    F.cyl(0.16, 0.2, 4.4, '#e0b468', qx, 2.5, qz); F.ball(0.3, '#ffd080', qx, 4.85, qz, 1, 0.7, 1);
    for (const s of [-1, 1]) { const c = a + s * 7 * Math.PI / 180; cur.add(new THREE.CylinderGeometry(0.1, 0.34, 3.5, 8), '#8a1f46', cx + Math.cos(c) * (R + 1.75), 2.5, cz + Math.sin(c) * (R + 1.75)); }
    lit.flames.push([qx + (cx - qx) * 0.04, 3.4, qz + (cz - qz) * 0.04, 1.1]); lit.pools.push([cx + Math.cos(b) * (R + 0.6), y - 0.2, cz + Math.sin(b) * (R + 0.6), 1.7, '#ff9438']);
  }
  windowsAt(G, 'night', wins);
  // 大きなシャンデリア
  const chand = new THREE.Group(), C = new Batch(brassM()), flames = [], crystal = [];
  for (const [rad, h, n] of [[1.7, 0, 12], [1.05, 0.62, 8], [0.45, 1.15, 5]]) {
    C.add(new THREE.TorusGeometry(rad, 0.06, 6, 48), '#ffcf70', 0, h, 0, Math.PI / 2);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, px = Math.cos(a) * rad, pz = Math.sin(a) * rad; C.beam([0, h + 0.55, 0], [px, h, pz], 0.022, '#e8b050', 5); C.cyl(0.09, 0.05, 0.08, '#ffd880', px, h + 0.08, pz, 8); C.cyl(0.035, 0.035, 0.22, '#fff4e0', px, h + 0.22, pz, 6); flames.push([cx + px, 4.9 + h + 0.34, cz + pz, 0.75]); for (let k = 1; k <= 3; k++) crystal.push([px * (1 - k * 0.015), h - k * 0.17, pz]); crystal.push([Math.cos(a + Math.PI / n) * rad * 0.93, h - 0.2, Math.sin(a + Math.PI / n) * rad * 0.93]); }
  }
  C.cyl(0.05, 0.05, 6, '#8a6830', 0, 4.2, 0, 6); C.ball(0.26, '#ffd880', 0, -0.35, 0); C.cyl(0.02, 0.18, 0.45, '#ffd880', 0, 0.3, 0);
  chand.add(C.mesh(false));
  const gem = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.075), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), crystal.length);
  crystal.forEach(([a, b, c], i) => gem.setMatrixAt(i, M.compose(V3(a, b, c), Q.identity(), V3(0.8, 1.5, 0.8)))); chand.add(gem);
  chand.position.set(cx, 4.9, cz); G.add(chand);
  lit.flames.push(...flames); lit.pools.push([cx, y, cz, 4.2, '#8a6a50']);
  anim.push((t) => { for (let i = 0; i < crystal.length; i++) gem.setColorAt(i, col('#9fc8ff').lerp(col('#ffffff'), 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7)).multiplyScalar(0.8 + 0.9 * Math.max(0, Math.sin(t * 2.2 + i * 2.9)) ** 8)); gem.instanceColor.needsUpdate = true; });
  // 踊り手。内の輪 4 組、外の輪 7 組が、流れと同じ向きに拍に乗って回る
  const PAIRS = [...Array.from({ length: 4 }, (_, i) => ({ rad: 1.9, a: i / 4 * TAU, s: 1.02 })), ...Array.from({ length: 7 }, (_, i) => ({ rad: 4.85, a: i / 7 * TAU + 0.3, s: 1.12 }))];
  let th = 0, last = null;
  const dance = (kind) => (i, t, w) => {
    const p = PAIRS[i], a = p.a - th * (p.rad < 3 ? 1.35 : 1), beat = t * BALLROOM.bpm / 60, turn = beat * TAU / 6 + i * 1.3 + (kind ? Math.PI : 0);
    const bow = since(w, 'shinsi', t), b = bow >= 0 && bow < 3.5 ? smooth(0, 0.6, bow) * (1 - smooth(2.6, 3.5, bow)) : 0;
    const x = cx + Math.cos(a) * p.rad + Math.sin(turn) * 0.34, z = cz + Math.sin(a) * p.rad + Math.cos(turn) * 0.34;
    return { x, z, y: y + 0.1 + 0.16 * Math.abs(Math.sin(beat * Math.PI / 3)), ry: b ? Math.atan2(cx - x, cz - z) : turn + Math.PI, s: p.s, tilt: b * 0.75, roll: Math.sin(beat * TAU / 3 + i) * 0.09 * (1 - b) };
  };
  anim.push((t) => {
    const dt = last === null ? 0 : clamp(t - last, 0, 0.1); last = t;
    th += dt * (1.6 + 0.9 * Math.max(0, Math.sin(t * BALLROOM.bpm / 60 * TAU / 3))) / 4;
    top.rotation.y = th;
    waves.forEach((m, i) => { const k = (t * BALLROOM.bpm / 180 + i / 2) % 1; m.scale.setScalar(0.4 + k * (R - 0.5)); m.material.opacity = 0.42 * (1 - k) ** 1.5; });
    chand.rotation.y = Math.sin(t * 0.3) * 0.2; chand.rotation.z = Math.sin(t * 0.9) * 0.02;
  });
  // 踊りの渦を引く光の粒と、玉の下の灯
  const spot = radial([[0, 'rgba(255,255,255,.9)'], [0.35, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]);
  const motes = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), additive(spot, '#a8d0ff', 0.75), 160)); motes.frustumCulled = false; G.add(motes);
  const halo = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2), additive(spot, '#ffb060', 0.8))); G.add(halo);
  anim.push((t, w) => {
    const b = w.ball; halo.visible = Math.hypot(b.x - cx, b.z - cz) < R; halo.position.set(b.x, y + 0.03, b.z);
    for (let i = 0; i < 160; i++) { const arm = i % 4, k = (i >> 2) / 40, a = arm * TAU / 4 + k * 3.6 - th * 1.8, rad = 0.7 + k * 4.9, s = (0.34 - k * 0.2) * (1 + 0.4 * Math.sin(t * 4 + i)); motes.setMatrixAt(i, M.compose(V3(cx + Math.cos(a) * rad, y + 0.3 + k * 0.9 + Math.sin(t * 2 + i) * 0.12, cz + Math.sin(a) * rad), FACE, V3(s, s, 1))); }
    motes.instanceMatrix.needsUpdate = true;
  });
  troupe(kit, 0, PAIRS.length, dance(0)); troupe(kit, 1, PAIRS.length, dance(1));
  // 楽隊: ピアノを弾く幽霊
  const px = cx + Math.cos(-20 * Math.PI / 180) * (R + 1.7), pz = cz + Math.sin(-20 * Math.PI / 180) * (R + 1.7);
  B.box(1.6, 0.36, 1.1, '#140c1c', px, 1.45, pz, 0.35); B.box(1.5, 0.07, 1.0, '#2a1a3a', px - 0.1, 2.05, pz - 0.25, 0.35, -0.55);
  for (const [a, b] of [[-0.65, -0.35], [0.65, -0.35], [0, 0.4]]) B.cyl(0.07, 0.05, 1, '#140c1c', px + a, 0.83, pz + b);
  for (let i = 0; i < 16; i++) { const u = (i - 7.5) * 0.085; lit.face.box(0.07, 0.04, 0.24, i % 7 % 2 ? '#2a2040' : '#fff8ea', px + Math.cos(0.35) * u + Math.sin(0.35) * 0.66, 1.53, pz - Math.sin(0.35) * u + Math.cos(0.35) * 0.66, 0.35); }
  troupe(kit, 1, 1, (i, t) => ({ x: px + 0.4, y: 0.55 + Math.abs(Math.sin(t * 4.8)) * 0.06, z: pz + 1.15, ry: Math.PI + 0.35, tilt: 0.22 + Math.sin(t * 4.8) * 0.09, roll: Math.sin(t * 2.4) * 0.1 }));
  G.add(B.mesh(false), F.mesh(false), cur.mesh(false));
}

// ───── 時計の屋根裏
function attic(kit, lit) {
  const { base: G, anim } = kit, B = new Batch(matte()), F = new Batch(brassM());
  panel(G, brick(), 16, 6, -45.6, 12, -18, Math.PI / 2, 4, 0.12);
  // 館の中の層。梁の下の階にも部屋の灯が見える
  panel(G, siding(), 21, 9.4, -45.9, 4.2, -15.5, Math.PI / 2, 3, 0.25);
  windowsAt(G, 'lamp', [[-45.8, 2.2, -8], [-45.8, 6, -13], [-45.8, 2.2, -18.5], [-45.8, 6, -23]], Math.PI / 2);
  windowsAt(G, 'night', [[-45.8, 6, -7.5], [-45.8, 2.2, -13.5], [-45.8, 6, -18.5], [-45.8, 2.2, -23]], Math.PI / 2);
  for (const y of [0.1, 4.2, 9.0]) B.box(0.4, 0.3, 21, '#4a2a3a', -45.7, y, -15.5);
  for (const z of [-10.2, -14, -20, -26]) { B.box(0.3, 9.4, 0.3, '#5a3440', -41.2, 4.3, z - 0.3); B.box(4, 0.3, 0.3, '#5a3440', -43, 9.0, z - 0.3); }
  for (const z of [-10, -16, -20, -24.6]) B.box(0.3, 6, 0.3, '#6a4028', -45.3, 12.4, z);
  // 裏から灯のともった大時計
  const dial = tex(512, 512, (g) => {
    const q = g.createRadialGradient(256, 256, 0, 256, 256, 250); q.addColorStop(0, '#fff4c8'); q.addColorStop(0.7, '#ffc565'); q.addColorStop(1, '#c87428'); disc(g, 256, 256, 250, q);
    g.strokeStyle = '#4a2410'; for (const [r, w] of [[246, 16], [196, 6], [70, 4]]) { g.lineWidth = w; g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
    g.fillStyle = '#3a1a08'; g.font = 'bold 36px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { g.save(); g.translate(256, 256); g.rotate(i / 12 * TAU); g.fillText(s, 0, -220); g.restore(); });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.lineWidth = 8; g.beginPath(); g.moveTo(256 + Math.cos(a) * 70, 256 + Math.sin(a) * 70); g.lineTo(256 + Math.cos(a) * 196, 256 + Math.sin(a) * 196); g.stroke(); }
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.7, 48), new THREE.MeshBasicMaterial({ map: dial, toneMapped: false })); face.position.set(-45.4, 12.6, -18); face.rotation.y = Math.PI / 2; G.add(face);
  F.add(new THREE.TorusGeometry(2.75, 0.18, 8, 60), '#d89840', -45.35, 12.6, -18, 0, Math.PI / 2);
  const hands = [[1.6, 0.18], [2.3, 0.12]].map(([len, w]) => { const H = new Batch(flat()); H.box(0.05, len, w, '#2a1008', 0, len / 2 - 0.3, 0); H.add(new THREE.ConeGeometry(w * 1.3, 0.35, 4), '#2a1008', 0, len - 0.2, 0); const g = new THREE.Group(); g.add(H.mesh(false)); g.position.set(-45.25, 12.6, -18); G.add(g); return g; });
  anim.push((t) => { const k = t * 1.2, q = Math.floor(k) + smooth(0, 0.25, k % 1); hands[0].rotation.x = -q * TAU / 144; hands[1].rotation.x = -q * TAU / 12; });
  lit.pools.push([-43.2, 9.5, -18, 3.2, '#ffa040'], [-42.5, 9.5, -12, 2, '#ff8a30'], [-42.5, 9.5, -24, 2, '#ff8a30']);
  // 壁で回る歯車
  const gears = [[-23.2, 13.6, 1.5, 1], [-24.6, 11.3, 1.1, -1.4], [-13, 12.4, 1.3, -1], [-11.2, 10.8, 0.8, 1.6]].map(([z, y, r, v]) => {
    const n = Math.round(r * 12), s = new THREE.Shape(); for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? r : r * 0.85; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, p = new THREE.Path(); p.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.18, 0, TAU, true); s.holes.push(p); }
    const W = new Batch(brassM()); W.add(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 8 }), '#c8883a'); const g = W.mesh(false), o = new THREE.Group(); o.add(g); o.position.set(-45.3, y, z); o.rotation.y = Math.PI / 2; G.add(o); return [g, v];
  });
  anim.push((t) => { for (const [g, v] of gears) g.rotation.z = t * v * 0.5; });
  // 古い鏡
  const glass = tex(256, 384, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w, h); for (const [p, c] of [[0, '#0e1638'], [0.45, '#5878c0'], [0.55, '#c8dcff'], [0.66, '#38508c'], [1, '#0c1028']]) q.addColorStop(p, c); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(220,236,255,.4)'; g.beginPath(); g.ellipse(w * 0.45, h * 0.55, 34, 62, 0, 0, TAU); g.fill(); disc(g, w * 0.45, h * 0.33, 30, 'rgba(220,236,255,.4)');
  });
  for (const [z, s] of [[-12.6, 1], [-15.6, 0.8], [-25.2, 1.1]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.9 * s, 28), new THREE.MeshBasicMaterial({ map: glass, toneMapped: false })); m.scale.y = 1.5; m.position.set(-44.55, 9.5 + 1.6 * s, z); m.rotation.y = Math.PI / 2; G.add(m);
    F.add(new THREE.TorusGeometry(0.93 * s, 0.11 * s, 8, 36), '#d8a048', -44.53, 9.5 + 1.6 * s, z, 0, Math.PI / 2, 0, 1, 1.5, 1);
    F.ball(0.16 * s, '#e8c060', -44.5, 9.5 + 3.05 * s, z); F.box(0.3, 0.5 * s, 1.4 * s, '#8a5a30', -44.6, 9.5 + 0.2, z);
  }
  // 天窓から斜めに落ちる月の光
  for (const z of [-13.5, -19.8, -24]) { lit.shafts.push([-43.6, 14.6, z, 5.4, 1.5, 0.75]); lit.pools.push([-42.4, 9.53, z, 1.5, '#6090ff']); F.add(new THREE.TorusGeometry(0.8, 0.07, 4, 4), '#a88848', -43.6, 14.62, z, Math.PI / 2, 0, Math.PI / 4); }
  // 振り子を吊る梁
  for (const z of [-17, -22.5]) { B.box(5.6, 0.28, 0.34, '#6a4028', -43.2, 14.65, z); lit.flames.push([-45.1, 11.2, z, 1.2]); F.cyl(0.18, 0.08, 0.14, '#d8a040', -45.1, 11.1, z); }
  G.add(B.mesh(false), F.mesh(false));
  troupe(kit, 0, 1, (i, t) => ({ x: -44.7, y: 9.7 + Math.sin(t * 1.7) * 0.15, z: -13.5, ry: 1.1, s: 0.9 }));
}

// ───── コウモリと屋根
function roof(kit, lit) {
  const { base: G, anim, ground } = kit, B = new Batch(matte()), T = new Batch(picture(floorTex('slide'), 0.3, { vertexColors: true, side: THREE.DoubleSide }));
  // 切妻の屋根と、その下の塔
  for (const [z0, z1] of [[-31.15, -35.2], [-25.85, -22.6]]) {
    const g = new THREE.BufferGeometry(), y0 = 15.62, y1 = 12.4;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-56, y0, z0, -48, y0, z0, -48, y1, z1, -56, y0, z0, -48, y1, z1, -56, y1, z1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 2, 1.2, 0, 0, 2, 1.2, 0, 1.2], 2)); g.computeVertexNormals(); T.add(g, '#cfd8ff');
  }
  panel(G, siding(), 8, 16.2, -52, 7.4, -25.9, 0, 3, 0.25).visible = true;
  panel(G, siding(), 5.2, 16.2, -48.3, 7.4, -28.5, Math.PI / 2, 3, 0.25).position.x = -48.6;
  windowsAt(G, 'lamp', [[-48.5, 12.8, -28.5], [-48.5, 4.6, -27.4], [-50.4, 8.8, -25.85, 1.3, 2, 0], [-54, 3.4, -25.85, 1.3, 2, 0]], Math.PI / 2);
  windowsAt(G, 'night', [[-48.5, 8.8, -29.3], [-48.5, 1.2, -28.8], [-54, 11, -25.85, 1.3, 2, 0], [-50.4, 2, -25.85, 1.3, 2, 0]], Math.PI / 2);
  for (let x = -56; x <= -48; x += 1) B.add(new THREE.ConeGeometry(0.1, 0.4, 5), '#d8b060', x, 16.15, -31.2);
  // 風見の黒猫。見つけると尾を振って向きが変わる
  const vane = new THREE.Group(), W = new Batch(std({ vertexColors: true, roughness: 0.6, emissive: '#0a0818' }));
  W.ball(0.28, '#191230', 0, 0.3, 0, 1.3, 0.85, 0.8); W.ball(0.2, '#191230', 0.34, 0.6, 0); for (const s of [-1, 1]) { W.add(new THREE.ConeGeometry(0.07, 0.18, 4), '#191230', 0.34, 0.8, s * 0.11); lit.face.ball(0.04, '#ffe860', -55 + 0.51, 17.55, -31.4 + s * 0.07); }
  const tail = new THREE.Group(), TL = new Batch(W.mat); TL.beam([0, 0, 0], [-0.3, 0.35, 0], 0.05, '#191230'); TL.beam([-0.3, 0.35, 0], [-0.2, 0.7, 0], 0.045, '#191230'); tail.add(TL.mesh()); tail.position.set(-0.3, 0.32, 0);
  vane.add(W.mesh(), tail); vane.position.set(-55, 16.95, -31.4); G.add(vane);
  B.cyl(0.04, 0.04, 1.3, '#8a7840', -55, 16.3, -31.4); B.box(1.3, 0.05, 0.05, '#d8b060', -55, 16.8, -31.4);
  anim.push((t, w) => { const k = since(w, 'neko', t); vane.rotation.y = k >= 0 && k < 2 ? smooth(0, 2, k) * TAU * 2 : Math.sin(t * 0.5) * 0.25; tail.rotation.z = Math.sin(t * (k >= 0 ? 8 : 2)) * 0.35; });
  // 別の煙突と、屋根に腰かける住人
  for (const [x, z] of [[-49.2, -33.4], [-54.6, -23.8]]) { B.box(0.8, 2.6, 0.8, '#7a3a44', x, 14, z); B.box(1, 0.2, 1, '#a86a60', x, 15.35, z); }
  troupe(kit, 1, 1, (i, t) => ({ x: -54.6, y: 15.2 + Math.sin(t * 1.2) * 0.08, z: -23.8, ry: 0.5, s: 0.85, roll: Math.sin(t * 0.8) * 0.1 }));
  troupe(kit, 0, 1, (i, t) => ({ x: -51 + Math.sin(t * 0.5) * 2.4, y: 17 + Math.sin(t * 1.4) * 0.3, z: -34, ry: 0.6, s: 0.9, tilt: 0.3, roll: Math.sin(t * 0.5) * 0.2 }));
  G.add(B.mesh(false), T.mesh(false));
  // コウモリ
  const wing = new THREE.Shape(); const P = [[0, 0.06], [0.12, 0.2], [0.3, 0.22], [0.62, 0.12], [0.5, 0.04], [0.42, -0.1], [0.3, -0.01], [0.2, -0.14], [0.1, -0.04], [0, -0.16]];
  P.forEach(([x, y], i) => wing[i ? 'lineTo' : 'moveTo'](x, y)); [...P].reverse().forEach(([x, y]) => wing.lineTo(-x, y));
  const bats = new THREE.InstancedMesh(new THREE.ShapeGeometry(wing), new THREE.MeshBasicMaterial({ color: '#140a2a', side: THREE.DoubleSide, toneMapped: false }), 70); bats.frustumCulled = false; G.add(fx(bats));
  const eyes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.03, 6), new THREE.MeshBasicMaterial({ color: '#ffe070', toneMapped: false }), 140); eyes.frustumCulled = false; G.add(fx(eyes));
  const r = rng(47), seed = Array.from({ length: 70 }, () => [r(), r(), r()]);
  // 舞い上がる玉を見失わないための光と尾
  const spot = radial([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);
  const trail = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), additive(spot, '#ffc060', 0.75), 22)); trail.frustumCulled = false; G.add(trail);
  const past = []; let last = 0;
  anim.push((t, w) => {
    const b = w.ball, fly = b.x < -44.8 && b.x > -52 && b.z < -26 && b.y > 9.8; trail.visible = fly; if (!fly) { past.length = 0; return; }
    if (t - last > 0.04 || t < last) { last = t; past.unshift(V3(b.x, b.y, b.z)); if (past.length > 21) past.pop(); }
    for (let i = 0; i < 22; i++) { const q = i ? past[i - 1] : V3(b.x, b.y, b.z), k = i ? 0.6 * (1 - i / 24) : 1.4; trail.setMatrixAt(i, M.compose((q || V3(0, -99, 0)).clone().addScaledVector(TOCAM, -0.4), FACE, V3(k, k, k))); }
    trail.instanceMatrix.needsUpdate = true;
  });
  anim.push((t, w) => {
    const b = w.ball, near = b.x < -41 && b.x > -60; bats.visible = eyes.visible = near; if (!near) return;
    const riding = b.x < -45 && b.x > -48.2 && b.z < -26.8 && b.y > 9.8 && b.y < 17.5;
    seed.forEach(([p, q, s], i) => {
      let x, y, z;
      if (riding && i < 30) {
        // 下の 18 匹が玉を支え、残りは周りを舞う。画面の面に並べて、玉を隠さず包む
        const hold = i < 18, a = hold ? Math.PI * (1.12 + 0.76 * ((i % 9) / 8)) + Math.sin(t * 3 + i) * 0.06 : t * 1.5 + i * 0.52;
        const rad = hold ? (i < 9 ? 0.85 : 1.6) + q * 0.15 : 2.0 + q * 0.8, v = V3(b.x, b.y, b.z).addScaledVector(RIGHT, Math.cos(a) * rad * (hold ? 1.5 : 1.25)).addScaledVector(UP, Math.sin(a) * rad * (hold ? 1 : 0.8) + Math.sin(t * 7 + i) * 0.08).addScaledVector(TOCAM, hold ? 0.35 : -0.6 + p);
        x = v.x; y = v.y; z = v.z; }
      else { const a = t * (0.4 + s * 0.5) * (i % 2 ? 1 : -1) + p * TAU, rad = 1.6 + q * 3.4; x = -48 + Math.cos(a) * rad * 1.4; z = -30 + Math.sin(a) * rad; y = 10.5 + s * 9 + Math.sin(t * 2 + i) * 0.4; }
      const k = riding && i < 30 ? (i < 18 ? 0.8 : 0.95) + s * 0.35 : 0.6 + s * 0.45, flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 9 + i * 1.3));
      bats.setMatrixAt(i, M.compose(V3(x, y, z), FACE, V3(k * flap, k * (1.5 - flap * 0.5), k)));
      for (const u of [0, 1]) eyes.setMatrixAt(i * 2 + u, M.compose(V3(x, y, z).addScaledVector(RIGHT, (u - 0.5) * 0.11 * k).addScaledVector(TOCAM, 0.05), FACE, V3(k, k, k)));
    }); bats.instanceMatrix.needsUpdate = eyes.instanceMatrix.needsUpdate = true;
  });
}

// ───── 夜明けの露台
function dawnGarden(kit, lit) {
  const { base: G, anim } = kit, B = new Batch(matte()), r = rng(53);
  // 露台を支える塔
  for (const x of [-63.6, -58.4]) for (const z of [-42.6, -37.4]) B.box(0.5, 14.2, 0.5, '#c88a80', x, 6.8, z);
  panel(G, siding(), 6.4, 14.4, -64.4, 6.6, -40, Math.PI / 2, 3, 0.35);
  windowsAt(G, 'dawn', [[-64.3, 11.6, -38.5], [-64.3, 11.6, -41.6], [-64.3, 6, -40]], Math.PI / 2);
  for (const y of [13.6, 9, 4.4]) B.box(6.4, 0.3, 6.4, '#8a5a70', -61, y, -40);
  for (let i = 0; i < 36; i++) { const side = i % 2, u = r() * 5.6, x = side ? -64.1 : -64 + u, z = side ? -43 + u : -43.3; B.ball(0.17 + r() * 0.12, ['#ff8aa0', '#ffd060', '#fff0f4'][i % 3], x, 14.15 + r() * 0.2, z, 1, 0.8, 1, 8); B.ball(0.2, '#3a7a50', x, 14.0, z, 1.2, 0.6, 1.2, 8); }
  G.add(B.mesh(false));
  // 手を振って朝日に透ける住人たち
  const P = [[-63.6, -38.2], [-63.4, -40.2], [-62.6, -42.4], [-60.6, -42.6], [-58.6, -42.2], [-63.7, -36.9]];
  let gone = -1;
  for (const kind of [0, 1]) troupe(kit, kind, 3, (i, t, w) => {
    const k = i * 2 + kind, [x, z] = P[k]; if (!w.done) gone = -1; else if (gone < 0) gone = t;
    const q = gone < 0 ? 0 : t - gone;
    return { x, z, y: 14.0 + Math.sin(t * 2 + k) * 0.08 + smooth(1, 6, q) * 1.6, ry: Math.atan2(-61 - x, -40 - z), s: 1, roll: Math.sin(t * 5 + k * 1.7) * 0.22, fade: 1 - 0.95 * smooth(1.5, 6.5, q) };
  });
}

// ───── 館の下の階。前の壁がない小部屋が並び、どの部屋にも灯と住人がいる
function house(kit, lit) {
  const { base: G, anim, ground: y0 } = kit, B = new Batch(matte()), F = new Batch(brassM()), r = rng(71);
  const floors = { cloth: [], parlor: [], court: [], tower: [], fair: [] };
  const paper = [], who = [[], []];
  const room = (cx, cz, w, d, floor, light) => {
    floors[floor].push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(cx, y0 + 0.04, cz));
    paper.push([w, cx, cz - d / 2, 0], [d, cx - w / 2, cz, Math.PI / 2]);
    B.box(w + 0.2, 0.12, 0.24, '#e0b070', cx, y0 + 1.56, cz - d / 2); B.box(0.24, 0.12, d, '#e0b070', cx - w / 2, y0 + 1.56, cz);
    B.box(w, 0.2, 0.14, '#8a5a38', cx, y0 + 0.1, cz + d / 2); B.box(0.14, 0.2, d, '#8a5a38', cx + w / 2, y0 + 0.1, cz);
    const lx = cx - w / 2 + 0.7, lz = cz - d / 2 + 0.7;
    F.cyl(0.04, 0.04, 1.5, '#d8a040', lx, y0 + 0.75, lz); F.cyl(0.2, 0.26, 0.08, '#d8a040', lx, y0 + 0.04, lz); lit.flames.push([lx, y0 + 1.55, lz, 1.3]);
    lit.pools.push([cx, y0, cz, Math.min(w, d) * 0.62, light]);
  };
  const chair = (x, z, ry, c) => { B.box(0.6, 0.12, 0.6, c, x, y0 + 0.45, z, ry); B.box(0.6, 0.8, 0.1, c, x - Math.sin(ry) * 0.26, y0 + 0.9, z - Math.cos(ry) * 0.26, ry); B.box(0.5, 0.4, 0.5, '#3a1c18', x, y0 + 0.2, z, ry); };
  const guest = (kind, x, y, z, ry, o = {}) => who[kind].push({ x, y: y0 + y, z, ry, s: 0.95, ...o });
  // 館の寄せ木の床。部屋と部屋をつなぐ
  { const g = new THREE.PlaneGeometry(35, 50).rotateX(-Math.PI / 2).translate(-27.5, y0 + 0.015, -13), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 5, p.getZ(i) / 5); const m = new THREE.Mesh(g, picture(floorTex('parlor'), 0.04, { color: '#3c3468' })); m.receiveShadow = true; G.add(m); }
  // 食堂
  room(-15, 10, 8.4, 5.6, 'cloth', '#ff9a40');
  B.box(4.6, 0.12, 1.6, '#f4ecdc', -15, y0 + 0.82, 10); B.box(4.4, 0.7, 1.4, '#d8ccb8', -15, y0 + 0.4, 10);
  for (let i = 0; i < 3; i++) { const x = -16.6 + i * 1.6; chair(x, 8.8, 0, '#8a2a34'); chair(x, 11.2, Math.PI, '#8a2a34'); guest(i % 2, x, 0.05, 8.9, 0); F.cyl(0.04, 0.12, 0.4, '#ffd070', x + 0.8, y0 + 1.06, 10); lit.flames.push([x + 0.8, y0 + 1.26, 10, 0.7]); for (const s of [-1, 1]) B.cyl(0.24, 0.24, 0.03, '#a8c8ff', x, y0 + 0.9, 10 + s * 0.45, 12); }
  B.ball(0.34, '#ff8ab0', -15.8, y0 + 1.08, 10, 1, 0.8, 1); B.ball(0.1, '#ffe060', -15.8, y0 + 1.4, 10);
  // 寝室: 寝ている幽霊
  room(-24.6, 10.4, 6.6, 5.8, 'parlor', '#ff8a60');
  B.box(2.2, 0.5, 3.2, '#6a3a1c', -25.2, y0 + 0.25, 10.2); B.box(2.0, 0.25, 3.0, '#f4f0ff', -25.2, y0 + 0.62, 10.2); B.box(2.3, 1.4, 0.18, '#8a5028', -25.2, y0 + 0.7, 8.6); B.box(1.5, 0.2, 0.6, '#ffffff', -25.2, y0 + 0.82, 9.1);
  guest(1, -25.2, 0.95, 10.2, 0, { s: 1, tilt: -1.45, breathe: 1 }); B.box(2.1, 0.22, 1.7, '#c84a5a', -25.2, y0 + 0.9, 10.95);
  B.box(0.7, 0.7, 0.7, '#6a3a1c', -23.4, y0 + 0.35, 8.8);
  // 浴室: 泡風呂
  room(-35.4, 9.6, 7, 6.4, 'court', '#8ac0ff');
  B.cyl(1.2, 0.95, 0.9, '#f8f4ff', -35.6, y0 + 0.55, 9.4, 24); B.cyl(1.04, 1.04, 0.04, '#7ad8e8', -35.6, y0 + 1.0, 9.4, 24); for (const [a, b] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) F.ball(0.14, '#ffd070', -35.6 + a, y0 + 0.1, 9.4 + b);
  for (let i = 0; i < 40; i++) B.ball(0.1 + r() * 0.14, '#ffffff', -35.6 + (r() - 0.5) * 1.8, y0 + 1.02 + r() * 0.14, 9.4 + (r() - 0.5) * 1.6, 1, 1, 1, 8);
  guest(0, -35.6, 0.2, 9.3, 0.6, { s: 1.05, breathe: 1 }); B.ball(0.2, '#ffe040', -35.0, y0 + 1.2, 9.9); B.ball(0.12, '#ffe040', -34.9, y0 + 1.42, 10.0); B.add(new THREE.ConeGeometry(0.05, 0.14, 5), '#ff9020', -34.76, y0 + 1.4, 10.04, 0, 0, -Math.PI / 2);
  // 台所: 緑の大鍋
  room(-38.2, 1.2, 6, 7.6, 'tower', '#60ff90');
  B.ball(1.0, '#241c30', -38.2, y0 + 0.8, 1.2, 1, 0.82, 1, 20); F.add(new THREE.TorusGeometry(0.86, 0.09, 8, 30), '#b08040', -38.2, y0 + 1.38, 1.2, Math.PI / 2); lit.face.cyl(0.82, 0.82, 0.04, '#6aff90', -38.2, y0 + 1.34, 1.2, 24);
  for (let i = 0; i < 9; i++) lit.face.ball(0.07 + r() * 0.1, '#b8ffc8', -38.2 + (r() - 0.5) * 1.2, y0 + 1.4 + r() * 0.2, 1.2 + (r() - 0.5) * 1.2, 1, 1, 1, 8);
  guest(1, -38.3, 0.1, -0.4, 0, { stir: 1 }); for (let i = 0; i < 4; i++) B.ball(0.26, '#ff8a2a', -40 + i * 0.3, y0 + 0.25, 3.4 + i * 0.4, 1, 0.8, 1, 10);
  // 子ども部屋: 木馬と積み木の汽車
  room(-15.4, -6.6, 8, 6.4, 'fair', '#ffb860');
  for (let i = 0; i < 5; i++) { const x = -17.6 + i * 1.05; B.box(0.8, 0.5, 0.6, ['#e05050', '#40a0e0', '#f0c040', '#50b070', '#c060c0'][i], x, y0 + 0.5, -5.2); for (const s of [-1, 1]) for (const t of [-0.25, 0.25]) B.cyl(0.17, 0.17, 0.1, '#2a1c30', x + t, y0 + 0.2, -5.2 + s * 0.34, 10, Math.PI / 2); }
  B.cyl(0.14, 0.2, 0.5, '#2a1c30', -17.6, y0 + 1.0, -5.2);
  guest(0, -14, 0.1, -7.6, 0.4, { s: 0.7, hop: 1 }); guest(1, -12.8, 0.1, -6.8, -0.6, { s: 0.6, hop: 1 });
  // 図書の間の奥: 望遠鏡と長椅子
  room(-19.6, -14.4, 8, 6.4, 'parlor', '#ffa050');
  B.box(2.4, 0.4, 1, '#2a7a5a', -20, y0 + 0.45, -16.4); B.box(2.4, 0.8, 0.3, '#2a7a5a', -20, y0 + 0.95, -16.9); guest(0, -20.4, 0.35, -16.3, 0.3);
  F.beam([-17.4, y0 + 1.2, -13], [-16.4, y0 + 2.3, -14.6], 0.2, '#e0b060', 12); for (const [a, b] of [[-0.5, 0.4], [0.5, 0.3], [0, -0.5]]) F.beam([-17.3, y0 + 1.25, -13.1], [-17.3 + a, y0, -13.1 + b], 0.05, '#a07830'); guest(1, -18.2, 0.1, -12.4, 1.6, { s: 0.85 });
  // 温室とチェス
  room(-37.6, -23, 6.8, 7.6, 'court', '#80ffb0');
  for (let i = 0; i < 9; i++) { const x = -40.2 + r() * 5.2, z = -26 + r() * 6; B.cyl(0.26, 0.18, 0.4, '#c86a48', x, y0 + 0.2, z); for (let k = 0; k < 4; k++) B.ball(0.22, ['#2f9a5a', '#48b86a', '#ff7aa0'][k === 3 ? 2 : k % 2], x + (r() - 0.5) * 0.4, y0 + 0.55 + r() * 0.6, z + (r() - 0.5) * 0.4, 1, 1.3, 1, 8); }
  guest(0, -37, 0.1, -22.6, 0.8, { waltz: 1 });
  room(-37.6, -32, 6.8, 7, 'cloth', '#ff9050');
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) B.box(0.8, 0.06, 0.8, (i + j) % 2 ? '#2a2040' : '#f0e8d8', -39.6 + i * 0.8, y0 + 0.08, -34 + j * 0.8);
  for (const [i, j, c] of [[0, 1, '#f8f0e0'], [1, 4, '#f8f0e0'], [3, 0, '#4a3a6a'], [4, 3, '#4a3a6a'], [5, 5, '#f8f0e0']]) { const x = -39.6 + i * 0.8, z = -34 + j * 0.8; B.cyl(0.12, 0.3, 0.7, c, x, y0 + 0.45, z); B.ball(0.2, c, x, y0 + 0.95, z); }
  guest(1, -34.8, 0.1, -31, -1.2); guest(1, -40.3, 0.1, -30.5, 1.2);
  // 部屋の外の廊下にも小さな灯
  for (const [x, z] of [[-10, 15], [-20, 16], [-30, 17], [-42, 10], [-8.6, -6], [-11, -16], [-27, -22], [-31, -28], [-24, -30], [-12, -26], [-40, -15]]) { B.cyl(0.28, 0.34, 0.5, '#6a4a7a', x, y0 + 0.25, z); F.cyl(0.04, 0.04, 0.9, '#d8a040', x, y0 + 0.9, z); lit.flames.push([x, y0 + 1.4, z, 1]); lit.pools.push([x, y0, z, 2.2, '#ff8a38']); }
  for (const [k, list] of Object.entries(floors)) if (list.length) { const g = mergeGeometries(list), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); const m = new THREE.Mesh(g, picture(floorTex(k), 0.24)); m.receiveShadow = true; G.add(m); }
  const walls = paper.map(([w, x, z, ry]) => { const g = new THREE.PlaneGeometry(w, 1.5), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 3, u.getY(i) * 0.5); return g.applyMatrix4(M.compose(V3(x, y0 + 0.76, z), Q.setFromEuler(E.set(0, ry, 0)), V3(1, 1, 1))); });
  G.add(new THREE.Mesh(mergeGeometries(walls), picture(wallpaper(), 0.4, { side: THREE.DoubleSide })), B.mesh(), F.mesh(false));
  for (const kind of [0, 1]) troupe(kit, kind, who[kind].length, (i, t) => {
    const p = who[kind][i], q = t * 2 + i * 1.7 + kind;
    return { ...p, x: p.x + (p.waltz ? Math.sin(t) * 1.1 : p.stir ? Math.sin(t * 3) * 0.12 : 0), z: p.z + (p.waltz ? Math.cos(t) * 1.1 : 0), ry: p.waltz ? t * 1.6 : p.ry, y: p.y + (p.hop ? Math.abs(Math.sin(q * 2)) * 0.4 : p.breathe ? Math.sin(q) * 0.04 : Math.sin(q) * 0.07), roll: p.tilt ? 0 : p.stir ? Math.sin(t * 3) * 0.2 : Math.sin(q * 0.8) * 0.06 };
  });
}

// 部屋と道の外は、布をかけた家具の眠る暗い部屋にする
const TAKEN = [ // [x0, x1, z0, z1]
  [-19.4, -10.6, 6.8, 13], [-28.2, -21, 7.2, 13], [-39.2, -31.6, 6.2, 13], [-41.6, -34.8, -3, 5.4], [-19.8, -11, -10.2, -3], [-24, -15.2, -18, -10.8],
  [-41.6, -33.6, -27.2, -18.8], [-41.6, -33.6, -36, -28], [-24.4, -8, 0, 5], [-33, -23.4, -5.6, 6], [-37.4, -21.8, -20.4, -3.8], [-41.6, -34.2, -18.4, -8.4], [-46, -40.4, -32, -7],
];
function unused(kit, lit) {
  const { base: G, ground: y0 } = kit, B = new Batch(matte()), F = new Batch(brassM()), r = rng(97), moons = [], sheets = [], cells = [];
  for (let z = -37.8; z < 10; z += 4.6) for (let x = -44.6; x < -13; x += 4.6) if (!TAKEN.some(([a, b, c, d]) => x + 0.5 < b && x + 4.1 > a && z + 0.5 < d && z + 4.1 > c)) cells.push([x + 2.3, z + 2.3]);
  const cloth = ['#b9bce0', '#a4a8d4', '#cfcbe6'];
  const drape = (x, z, w, h, d, c, ry) => { // すそが広がり、角の丸い白布
    const g = new THREE.CylinderGeometry(0.6, 0.78, h, 16), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const f = 1 + 0.14 * Math.cos(Math.atan2(p.getZ(k), p.getX(k)) * 5); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); }
    g.computeVertexNormals(); B.add(g, c, x, y0 + h / 2, z, 0, ry, 0, w, 1, d);
    B.add(new THREE.SphereGeometry(0.6, 16, 4, 0, TAU, 0, Math.PI / 2), c, x, y0 + h, z, 0, ry, 0, w, 0.35, d);
  };
  const candelabra = (x, z) => {
    F.cyl(0.04, 0.04, 1.0, '#d8a040', x, y0 + 0.5, z); F.cyl(0.18, 0.24, 0.07, '#d8a040', x, y0 + 0.04, z); F.box(0.7, 0.05, 0.05, '#d8a040', x, y0 + 0.95, z);
    for (const u of [-0.33, 0, 0.33]) { F.cyl(0.035, 0.035, 0.22, '#fff0d0', x + u, y0 + (u ? 1.06 : 1.16), z); lit.flames.push([x + u, y0 + (u ? 1.26 : 1.36), z, 0.6]); }
    lit.pools.push([x, y0 + 0.02, z, 1.5, '#ff9040']);
  };
  cells.forEach(([cx, cz], i) => {
    const kind = i % 5, ry = (r() - 0.5) * 0.7;
    B.box(4.3, 0.04, 4.3, ['#241a48', '#2e1838', '#162244', '#2a1c30'][(i * 3) % 4], cx, y0 + 0.035, cz);
    B.box(4.6, 0.9, 0.16, '#3c2458', cx, y0 + 0.45, cz - 2.25); B.box(0.16, 0.9, 4.6, '#341e4e', cx - 2.25, y0 + 0.45, cz);
    B.box(4.6, 0.08, 0.2, '#b08858', cx, y0 + 0.93, cz - 2.25); B.box(0.2, 0.08, 4.6, '#b08858', cx - 2.25, y0 + 0.93, cz);
    moons.push([cx + (r() - 0.4) * 1.4, cz + 0.3 + r() * 0.6, -0.5]);
    const c = cloth[i % 3];
    if (kind === 0) { drape(cx - 0.7, cz - 0.9, 1.9, 0.7, 0.9, c, ry); drape(cx + 1.0, cz + 0.3, 0.7, 1.0, 0.7, cloth[(i + 1) % 3], -ry); candelabra(cx - 1.6, cz + 0.9); }
    if (kind === 1) { // 階段と手すり
      for (let k = 0; k < 6; k++) B.box(1.6, 0.18 * (k + 1), 0.42, k % 2 ? '#6a3a40' : '#7c4648', cx - 0.9, y0 + 0.09 * (k + 1), cz + 1.0 - k * 0.42);
      for (let k = 0; k < 6; k++) F.cyl(0.03, 0.03, 0.6, '#d8a040', cx - 0.12, y0 + 0.18 * (k + 1) + 0.3, cz + 1.0 - k * 0.42);
      F.beam([cx - 0.12, y0 + 0.78, cz + 1.0], [cx - 0.12, y0 + 1.68, cz - 1.1], 0.055, '#e0b058'); drape(cx + 1.2, cz - 0.9, 0.8, 1.3, 0.8, c, ry);
    }
    if (kind === 2) { drape(cx - 0.4, cz - 0.6, 2.2, 0.85, 1.4, c, 0.5 + ry); B.box(0.9, 0.1, 0.35, '#14101c', cx + 0.3, y0 + 0.55, cz + 0.55, 0.5 + ry); candelabra(cx + 1.5, cz - 1.3); for (let k = 0; k < 11; k++) sheets.push([cx - 1.6 + r() * 3.4, cz + 0.2 + r() * 1.8, r() * TAU]); }
    if (kind === 3) { for (const [u, v, h] of [[-1.3, -1.3, 1.9], [0, -1.5, 1.1], [1.3, -0.4, 0.75], [-1.0, 0.6, 0.6]]) drape(cx + u, cz + v, 0.8 + r() * 0.3, h, 0.8, cloth[(i + (h > 1 ? 1 : 0)) % 3], r()); for (let k = 0; k < 4; k++) sheets.push([cx - 1 + r() * 2.4, cz + r() * 1.6, r() * TAU]); }
    if (kind === 4) { candelabra(cx - 1.3, cz - 1.3); B.box(0.9, 0.5, 0.6, '#6a3a20', cx + 1.0, y0 + 0.25, cz - 1.2, ry); B.box(0.6, 0.4, 0.45, '#2a4a6a', cx + 1.05, y0 + 0.7, cz - 1.2, -ry); drape(cx - 0.3, cz + 0.2, 1.0, 0.75, 1.0, c, ry); F.add(new THREE.TorusGeometry(0.4, 0.05, 6, 20), '#d8a040', cx + 1.4, y0 + 0.05, cz + 0.9, Math.PI / 2); }
  });
  // 窓から差す月の光の四角
  const pane = tex(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; for (const x of [8, 68]) for (const y of [6, 46, 86]) g.fillRect(x, y, 52, 34); });
  const light = fx(new THREE.Mesh(mergeGeometries(moons.map(([x, z, a]) => new THREE.PlaneGeometry(1.9, 2.8).rotateX(-Math.PI / 2).rotateY(a).translate(x, y0 + 0.065, z))), additive(pane, '#5a80d8', 0.42))); G.add(light);
  const paperGeo = sheets.map(([x, z, a]) => new THREE.PlaneGeometry(0.42, 0.56).rotateX(-Math.PI / 2).rotateY(a).translate(x, y0 + 0.075 + r() * 0.01, z));
  const music = tex(64, 84, (g) => { g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, 64, 84); g.fillStyle = '#4a4050'; for (let y = 10; y < 80; y += 18) { for (let k = 0; k < 4; k++) g.fillRect(5, y + k * 3, 54, 1); for (let x = 10; x < 56; x += 9) g.fillRect(x, y + (x % 7), 4, 3); } });
  G.add(new THREE.Mesh(mergeGeometries(paperGeo), picture(music, 0.3)), B.mesh(false), F.mesh(false));
}

// 屋根と露台の下に流れる雲。朝には薔薇色になる
function clouds(kit) {
  const n = 110, r = rng(73), soft = radial([[0, 'rgba(255,255,255,.9)'], [0.45, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
  const m = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.42, toneMapped: false }), n)); m.frustumCulled = false; kit.base.add(m);
  const P = Array.from({ length: n }, () => ({ x: -78 + r() * 31, z: -60 + r() * 56, y: -1 + r() * 4.5, s: 4 + r() * 6 }));
  const night = col('#3c4c9c'), rose = col('#ffb4ac');
  kit.anim.push((t, w) => { m.material.color.copy(night).lerp(rose, smooth(-55, -63, w.ball.x)); m.visible = w.ball.x < -38; if (!m.visible) return; P.forEach((p, i) => m.setMatrixAt(i, M.compose(V3(p.x + Math.sin(t * 0.12 + i) * 1.5, p.y, p.z + Math.sin(t * 0.09 + i * 2)), FACE, V3(p.s * 1.5, p.s * 0.6, 1)))); m.instanceMatrix.needsUpdate = true; });
}

// 夜明けの雲海と、そこから頭を出す館の塔、飛び立つ鳥
function dawnSea(kit) {
  const { base: G, anim } = kit, r = rng(91), soft = radial([[0, 'rgba(255,255,255,.95)'], [0.5, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
  const S = new THREE.Group(); G.add(S);
  const n = 90, m = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false }), n)); m.frustumCulled = false; S.add(m);
  const P = Array.from({ length: n }, (_, i) => ({ x: -86 + r() * 30, z: -64 + r() * 40, y: 5.5 + r() * 3, s: 3.5 + r() * 4.5 }));
  P.forEach((q, i) => m.setColorAt(i, col(['#ffc8b0', '#ffe0c0', '#d890b8', '#ff9c90'][i % 4])));
  const B = new Batch(std({ vertexColors: true, roughness: 0.8, emissive: '#3a1428' })), lamps = [];
  for (const [x, z, top, w] of [[-72, -37, 12.4, 2.2], [-76, -44, 13.8, 1.7], [-70, -50, 11.6, 2.6], [-64, -53, 13, 1.6], [-57, -50, 10.4, 2], [-79, -54, 12, 2.4], [-69, -31, 9.6, 1.5]]) {
    B.box(w, 10, w, '#7a4470', x, top - 5, z); B.box(w * 1.18, 0.22, w * 1.18, '#f0b080', x, top, z);
    B.add(new THREE.ConeGeometry(w * 0.82, w * 1.7, 4).rotateY(Math.PI / 4), '#4c3484', x, top + w * 0.86, z); B.ball(0.14, '#ffd070', x, top + w * 1.75, z);
    lamps.push([x, top - 1.1, z + w / 2 + 0.02, w * 0.36, w * 0.56]);
  }
  S.add(B.mesh(false)); windowsAt(S, 'lamp', lamps);
  const V = new THREE.BufferGeometry(); V.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0.3, 0, 0, -0.1, 0, -0.45, 0.02, 0, 0, -0.1, 0, 1, 0.3, 0, 0.45, 0.02, 0], 3));
  const birds = fx(new THREE.InstancedMesh(V, new THREE.MeshBasicMaterial({ color: '#4a2452', side: THREE.DoubleSide, toneMapped: false }), 16)); birds.frustumCulled = false; S.add(birds);
  anim.push((t, w) => {
    S.visible = w.ball.x < -55; if (!S.visible) return;
    P.forEach((q, i) => m.setMatrixAt(i, M.compose(V3(q.x + Math.sin(t * 0.15 + i) * 1.2, q.y, q.z), FACE, V3(q.s * 1.6, q.s * 0.6, 1)))); m.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 16; i++) { const u = (t * 0.6 + (i % 8) * 0.55 + (i >> 3) * 2.3) % 12, k = 0.26 + (i % 3) * 0.06; birds.setMatrixAt(i, M.compose(V3(-66 - u * 0.5 - (i >> 3) * 4 + (i % 8) * 0.5, 14 + u * 0.35 + (i % 4) * 0.4, -40 - u * 1.1 + (i % 8) * 0.9), FACE, V3(k, k * Math.sin(t * 9 + i), k))); }
    birds.instanceMatrix.needsUpdate = true;
  });
}

// 門のそばの墓石とかぼちゃ
function graves(kit, lit) {
  const B = new Batch(matte()), r = rng(79), y0 = kit.ground;
  for (const [x, z] of [[-5.6, 7.6], [-2.8, 8.8], [0.4, 7.4], [3.2, 9.2], [6.2, 7.8], [-7.4, 9.6], [8.6, 3.2], [9.4, 6]]) {
    const h = 0.7 + r() * 0.3, ry = 0.5 + r() * 0.4, c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    B.box(0.8, h, 0.24, '#8c8ab8', x, y0 + h / 2, z, ry); B.cyl(0.4, 0.4, 0.24, '#8c8ab8', x, y0 + h, z, 16, Math.PI / 2, ry);
    for (const u of [-0.15, 0.15]) { const [a, b] = at(u, 0.13); B.box(0.12, 0.035, 0.03, '#2a2448', a, y0 + h * 0.8, b, ry); }
    const [a, b] = at(0, 0.13); B.box(0.18, 0.04, 0.03, '#2a2448', a, y0 + h * 0.55, b, ry);
    const [px, pz] = at(0.75, 0.3); B.ball(0.3, '#ff8a2a', px, y0 + 0.24, pz, 1, 0.8, 1); B.cyl(0.03, 0.04, 0.14, '#3a6a30', px, y0 + 0.54, pz, 6);
    for (const u of [-0.1, 0.1]) lit.face.box(0.08, 0.08, 0.02, '#fff090', px + c * u + s * 0.29, y0 + 0.3, pz - s * u + c * 0.29, ry);
    lit.pools.push([px, y0, pz, 1.3, '#ff8a30']);
  }
  kit.base.add(B.mesh());
}

// 門の奥にそびえる館の東の棟。最初の画面の主役
function wing(kit, lit) {
  const { base: G, anim } = kit, B = new Batch(matte()), I = new Batch(std({ vertexColors: true, roughness: 0.6, emissive: '#0c0820' }));
  panel(G, siding(), 9, 4.4, -5, 1.7, -5.4, 0, 3, 0.45);
  panel(G, siding(), 3, 4.4, -0.5, 1.7, -6.9, Math.PI / 2, 3, 0.3);
  panel(G, siding(), 2.6, 7.2, -8.4, 3.1, -5.1, 0, 3, 0.55);
  const gable = (x, z, w, h, y) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); I.add(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }), '#3a2a6a', x, y, z - 0.45); for (const d of [-1, 1]) B.beam([x + d * (w / 2 + 0.1), y - 0.05, z + 0.08], [x, y + h + 0.06, z + 0.08], 0.09, '#d8a860'); };
  gable(-5.4, -5.4, 3.4, 2.1, 3.9); gable(-2, -5.4, 2.6, 1.5, 3.9);
  I.add(new THREE.ConeGeometry(2, 2.8, 8), '#3a2a6a', -8.4, 8.1, -5.8); I.ball(0.16, '#e8c060', -8.4, 9.6, -5.8);
  B.box(9.2, 0.22, 0.4, '#d8a860', -5, 3.92, -5.35); B.box(9.2, 0.3, 0.5, '#5a4a7a', -5, -0.3, -5.2); B.box(2.9, 0.22, 0.3, '#d8a860', -8.4, 6.75, -5.05);
  for (const [x, h, y] of [[-6.9, 1.6, 5.3], [-3.6, 1.2, 5]]) { B.box(0.5, h, 0.5, '#7a3a4a', x, y, -5.9); B.box(0.66, 0.14, 0.66, '#c88a70', x, y + h / 2, -5.9); }
  windowsAt(G, 'lamp', [[-8.4, 5.4, -5.04, 1.2, 1.8], [-8.4, 1.6, -5.04, 1.2, 1.8], [-5.4, 1.4, -5.34, 1.3, 2], [-2, 1.4, -5.34, 1.3, 2], [-5.4, 4.6, -4.88, 0.8, 0.9]]);
  windowsAt(G, 'night', [[-3.7, 1.4, -5.34, 1.3, 2], [-0.6, 1.4, -5.34, 0.9, 1.6], [-8.4, 3.5, -5.04, 0.8, 1.1], [-2, 4.4, -4.88, 0.6, 0.8]]);
  for (const x of [-5.4, -2, -8.4]) lit.pools.push([x, kit.ground, -4.2, 1.7, '#ff9a40']);
  G.add(B.mesh(), I.mesh());
  // 窓からのぞく住人。玉が来ると引っこむ
  troupe(kit, 0, 1, (i, t, w) => ({ x: -5.4, y: 0.3, z: -5.22 + 0.05, ry: Math.sin(t) * 0.3, s: 0.85, fade: w.ball.x > -1 ? 0.9 : 0.2 }));
  troupe(kit, 1, 1, (i, t) => ({ x: -2, y: 0.2 + Math.sin(t * 1.5) * 0.15, z: -5.15, ry: -0.2, s: 0.85, roll: Math.sin(t * 3) * 0.2 }));
}

// ───── 地面、月、朝の空
let moon, dawn, soar = 0, cage = null;
function build(kit) {
  const { base: G, ground } = kit, lit = { flames: [], pools: [], shafts: [], face: new Batch(flat()) };
  const earth = tex(512, 512, (g, s) => { g.fillStyle = '#10162e'; g.fillRect(0, 0, s, s); speckle(g, s, s, 2200, ['#18223e', '#0c1024', '#1c2c44', '#222244'], 2, 14, 9); }, true);
  earth.repeat.set(14, 14);
  // 西の端は霧の中へ薄れる
  const fade = tex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; for (const [x0, y0, x1, y1] of [[0, 0, w * 0.2, 0], [w, 0, w * 0.86, 0], [0, 0, 0, h * 0.2], [0, h, 0, h * 0.86]]) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#000'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
  fade.colorSpace = THREE.NoColorSpace;
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(122, 130).rotateX(-Math.PI / 2), picture(earth, 0.35, { alphaMap: fade, transparent: true })); gm.renderOrder = -1; gm.position.set(15, ground - 0.02, -18); gm.receiveShadow = true; G.add(gm);
  garden(kit, lit); porch(kit, lit); corridor(kit, lit); library(kit, lit); ballroom(kit, lit); house(kit, lit); unused(kit, lit); wing(kit, lit); dawnSea(kit); graves(kit, lit); clouds(kit); attic(kit, lit); roof(kit, lit); dawnGarden(kit, lit);
  lights(kit, lit.flames, lit.pools, lit.shafts);
  G.add(lit.face.mesh(false));
  moon = fx(new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, map: tex(512, 512, (g) => {
    const q = g.createRadialGradient(256, 256, 130, 256, 256, 256); q.addColorStop(0, 'rgba(190,210,255,.55)'); q.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
    const d = g.createRadialGradient(220, 220, 20, 256, 256, 150); d.addColorStop(0, '#fffdf0'); d.addColorStop(1, '#f2e6c0'); disc(g, 256, 256, 150, d);
    for (const [x, y, r] of [[200, 210, 36], [300, 190, 20], [290, 300, 44], [200, 320, 18], [340, 250, 14], [240, 150, 12]]) disc(g, x, y, r, 'rgba(190,170,130,.3)');
  }) })));
  dawn = fx(new THREE.Mesh(new THREE.PlaneGeometry(110, 70), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, map: tex(512, 326, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); for (const [p, c] of [[0, '#5a6ac0'], [0.35, '#c890c8'], [0.55, '#ffb090'], [0.68, '#ffe0a0'], [0.8, '#e89080'], [1, '#6a4a80']]) q.addColorStop(p, c); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const s = g.createRadialGradient(150, 118, 0, 150, 118, 150); s.addColorStop(0, 'rgba(255,255,230,1)'); s.addColorStop(0.18, 'rgba(255,240,180,.95)'); s.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,236,220,.5)'; const r = rng(61); for (let i = 0; i < 22; i++) { g.beginPath(); g.ellipse(r() * w, 60 + r() * 190, 20 + r() * 50, 3 + r() * 6, 0, 0, TAU); g.fill(); }
  }) })));
  moon.renderOrder = -4; dawn.renderOrder = -5; moon.frustumCulled = dawn.frustumCulled = false; G.add(dawn, moon);
}

// ───── 動くもの
function mover(m, kit) {
  const g = new THREE.Group();
  const follow = (inner = g) => kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); inner.scale.set(1 + k, 1 - k, 1 + k); });
  if (m.skin === 'urn') { // 眠そうな顔の石の壺
    const B = new Batch(matte()), P = [[0.001, 0], [0.22, 0], [0.16, 0.12], [0.34, 0.45], [0.2, 0.78], [0.28, 0.9], [0.001, 0.9]].map(([x, y]) => new THREE.Vector2(x * m.r / 0.34, y * m.tall / 0.9));
    B.add(new THREE.LatheGeometry(P, 18), '#8c8ab0'); for (const s of [-1, 1]) B.box(0.1, 0.025, 0.04, '#221a3a', 0.11 + s * 0.09, m.tall * 0.55, 0.3 - s * 0.08, 0.6); B.ball(0.12, '#2c6a4a', 0, m.tall, 0, 1.4, 0.9, 1.4, 8);
    g.add(B.mesh()); follow(); return g;
  }
  if (m.skin === 'candle') { // 歩き回る燭台
    const B = new Batch(brassM()), W = new Batch(flat()), tips = [];
    B.cyl(0.09, m.r, 0.16, '#e0a848', 0, 0.08, 0, 14); B.cyl(0.05, 0.08, m.tall - 0.25, '#e8b858', 0, m.tall / 2, 0, 10);
    for (const s of [-1, 0, 1]) { const h = s ? m.tall - 0.18 : m.tall; B.beam([0, m.tall - 0.38, 0], [s * 0.24, h - 0.14, -s * 0.24], 0.03, '#e8b858'); B.cyl(0.08, 0.05, 0.07, '#ffd070', s * 0.24, h - 0.12, -s * 0.24, 10); W.cyl(0.04, 0.04, 0.2, '#fff0d0', s * 0.24, h, -s * 0.24, 8); tips.push([s * 0.24, h + 0.22, -s * 0.24]); }
    const inner = new THREE.Group(); inner.add(B.mesh(), W.mesh(false));
    const drop = radial([[0, 'rgba(255,255,230,1)'], [0.3, 'rgba(255,180,70,.9)'], [1, 'rgba(255,80,0,0)']]);
    const flames = tips.map((p) => { const f = fx(new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.55), additive(drop, '#ffffff'))); f.position.set(...p); f.quaternion.copy(FACE); inner.add(f); return f; });
    g.add(inner); follow(inner); kit.anim.push((t) => flames.forEach((f, i) => f.scale.y = 1 + 0.2 * Math.sin(t * 17 + i * 2)));
    return g;
  }
  if (m.skin === 'library') { // 回る敷物
    const rug = tex(512, 512, (q) => {
      for (const [r, c] of [[256, '#d8a850'], [242, '#1f5a50'], [212, '#e8c878'], [200, '#8e2a34'], [130, '#d8a850'], [120, '#24305a']]) disc(q, 256, 256, r, c);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; disc(q, 256 + Math.cos(a) * 166, 256 + Math.sin(a) * 166, i % 2 ? 12 : 22, i % 2 ? '#e8c878' : '#2f8a6a'); }
      q.fillStyle = '#ffd880'; q.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 30 : i % 4 ? 70 : 114; q.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } q.fill();
    });
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 56).rotateX(-Math.PI / 2), picture(rug, 0.35)); top.receiveShadow = true; top.position.y = 0.004; g.add(top);
    const B = new Batch(matte()); B.cyl(m.r, m.r * 0.92, 0.3, '#5a3018', 0, -0.16, 0, 48); g.add(B.mesh(false));
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; }); return g;
  }
  if (m.skin === 'lift') { // 鳥かごの昇降機
    const B = new Batch(brassM()), hw = m.hw, hd = m.hd;
    B.box(hw * 2, 0.22, hd * 2, '#c88a3a', 0, -0.11, 0);
    for (let i = -2; i <= 2; i++) B.box(0.06, 0.012, hd * 2 - 0.2, '#ffd880', i * 0.36, 0.005, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { B.cyl(0.04, 0.04, 2.3, '#e8b050', sx * hw, 1.15, sz * hd, 6); B.beam([sx * hw, 2.3, sz * hd], [0, 3.1, 0], 0.03, '#e8b050'); }
    for (const s of [-1, 1]) { B.box(hw * 2, 0.05, 0.05, '#e8b050', 0, 0.5, s * hd); B.box(hw * 2, 0.05, 0.05, '#e8b050', 0, 2.3, s * hd); B.box(0.05, 0.05, hd * 2, '#e8b050', s * hw, 2.3, 0); for (let i = -2; i <= 2; i++) B.cyl(0.018, 0.018, 0.5, '#d89840', i * 0.34, 0.25, s * hd, 5); }
    B.ball(0.16, '#ffd880', 0, 3.2, 0); B.cyl(0.025, 0.025, 12, '#8a7040', 0, 9.2, 0, 5);
    g.add(B.mesh()); kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    // 井戸の枠と、上の滑車
    const S = new Batch(brassM()), x = m.a[0];
    for (const s of [-1, 1]) S.box(0.14, 13.4, 0.14, '#7a5a30', x - 1.2, 6.2, m.a[2] + s * 1.2);
    for (let y = 1.5; y < 13; y += 2.6) S.box(0.08, 0.08, 2.4, '#7a5a30', x - 1.2, y, m.a[2]);
    S.box(1.6, 0.2, 2.6, '#9a7040', x - 0.5, 12.9, m.a[2]);
    const wheel = new Batch(brassM()); wheel.add(new THREE.TorusGeometry(0.8, 0.09, 8, 36), '#d89840'); for (let i = 0; i < 4; i++) wheel.box(1.6, 0.08, 0.08, '#d89840', 0, 0, 0, 0, 0, i * Math.PI / 4);
    const wm = wheel.mesh(false), wg = new THREE.Group(); wg.add(wm); wg.position.set(x - 1.2, 13, m.a[2]); wg.rotation.y = Math.PI / 2; kit.base.add(wg, S.mesh(false));
    kit.anim.push(() => { wm.rotation.z = m.s * 14; });
    return g;
  }
  if (m.skin === 'pendA' || m.skin === 'pendB') { // 顔のある振り子
    const B = new Batch(brassM()), D = new Batch(flat()), L = m.len;
    B.cyl(0.05, 0.05, L, '#e0b060', 0, -L / 2, 0, 8); B.ball(m.r, '#e8a848', 0, -L, 0, 0.75, 1, 1, 20); B.add(new THREE.TorusGeometry(m.r, 0.06, 8, 32), '#ffd880', 0, -L, 0, 0, Math.PI / 2);
    B.cyl(0.14, 0.14, 0.5, '#8a6830', 0, 0, 0, 10, Math.PI / 2);
    for (const s of [-1, 1]) { D.ball(0.07, '#2a1008', m.r * 0.72, -L + 0.1, s * 0.15, 0.4, 1.2, 1, 8); }
    D.add(new THREE.TorusGeometry(0.16, 0.03, 6, 12, Math.PI), '#2a1008', m.r * 0.76, -L - 0.08, 0, 0, Math.PI / 2, Math.PI);
    g.add(B.mesh(), D.mesh(false)); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.z = m.th; }); return g;
  }
  if (m.skin === 'gear') { // 上に乗れる大歯車
    const s = new THREE.Shape(), n = 22; for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? m.r + 0.28 : m.r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const B = new Batch(brassM());
    B.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2), '#b87830', 0, -0.45, 0);
    B.cyl(m.r * 0.96, m.r * 0.96, 0.15, '#d8a050', 0, -0.078, 0, 56);
    B.add(new THREE.TorusGeometry(m.r * 0.72, 0.035, 6, 60), '#fff0b0', 0, 0.002, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) B.box(m.r * 0.72, 0.008, 0.12, '#7a4a18', Math.cos(i * TAU / 6) * m.r * 0.36, 0.002, -Math.sin(i * TAU / 6) * m.r * 0.36, i * TAU / 6);
    B.cyl(0.24, 0.3, 0.02, '#fff0b0', 0, 0.006, 0, 18); B.cyl(0.2, 0.2, 9, '#6a4a28', 0, -5, 0, 10);
    g.add(B.mesh()); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; }); return g;
  }
  if (m.skin === 'chimney') { // 煙を吐く煙突
    const B = new Batch(matte());
    B.cyl(m.r * 0.92, m.r, m.tall - 0.14, '#a04a48', 0, (m.tall - 0.14) / 2, 0, 12); B.cyl(m.r * 1.1, m.r * 1.1, 0.14, '#e0a080', 0, m.tall - 0.07, 0, 12); B.cyl(m.r * 0.6, m.r * 0.6, 0.04, '#140a14', 0, m.tall + 0.01, 0, 10);
    g.add(B.mesh());
    const smoke = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#c8d4ff', transparent: true, opacity: 0.25, depthWrite: false }), 6)); smoke.frustumCulled = false; g.add(smoke);
    follow(); kit.anim.push((t) => { for (let i = 0; i < 6; i++) { const k = (t * 0.45 + i / 6) % 1; smoke.setMatrixAt(i, M.compose(V3(-k * 0.8 + Math.sin(t + i) * 0.1, m.tall + k * 1.6, -k * 0.5), Q.identity(), V3(1, 1, 1).multiplyScalar((0.4 + k * 1.5) * (1 - k * k)))); } smoke.instanceMatrix.needsUpdate = true; });
    return g;
  }
  return null;
}

// 中間地点は、通ると青い灯がともる二本の蝋燭
function check(c, i, kit) {
  const g = new THREE.Group(), x = c.x + 0.22, z = c.z + 0.22, spots = [[x, z], [c.x + c.w - 0.22, c.z + 0.22]];
  const B = new Batch(brassM());
  for (const [a, b] of spots) { B.cyl(0.09, 0.13, 0.08, '#d8a040', a, c.h + 0.04, b); B.cyl(0.05, 0.05, 0.42, '#f8ecd0', a, c.h + 0.27, b, 8); }
  g.add(B.mesh(false));
  const glow = radial([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(120,220,255,.85)'], [1, 'rgba(60,120,255,0)']]);
  const geo = mergeGeometries(spots.map(([a, b]) => new THREE.PlaneGeometry(0.75, 1).applyQuaternion(FACE).translate(a, c.h + 0.65, b)));
  const f = fx(new THREE.Mesh(geo, additive(glow, '#ffffff'))); g.add(f);
  kit.anim.push((t, w) => { f.visible = w.checkIndex >= i; });
  return g;
}

// ゴールは朝日の門
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, B = new Batch(brassM());
  const rug = tex(512, 384, (q, w, h) => {
    q.fillStyle = '#c8485a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#ffd880'; q.lineWidth = 18; q.strokeRect(20, 20, w - 40, h - 40);
    for (let i = 0; i < 24; i++) { q.strokeStyle = 'rgba(255,224,150,.55)'; q.lineWidth = 8; q.beginPath(); const a = i / 24 * TAU; q.moveTo(w / 2 + Math.cos(a) * 80, h / 2 + Math.sin(a) * 80); q.lineTo(w / 2 + Math.cos(a) * 150, h / 2 + Math.sin(a) * 150); q.stroke(); }
    disc(q, w / 2, h / 2, 74, '#ffd880'); disc(q, w / 2, h / 2, 48, '#fff4d0');
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(G.w - 0.2, G.d - 0.2).rotateX(-Math.PI / 2), picture(rug, 0.45)); m.position.set(cx, G.h + 0.014, cz); m.receiveShadow = true; g.add(m);
  for (const s of [-1, 1]) { const x = cx + s * G.w / 2 - 0.1 * s; B.cyl(0.1, 0.14, 2, '#e8b858', x, G.h + 1, G.z + 0.15); B.ball(0.2, '#ffe090', x, G.h + 2.15, G.z + 0.15); }
  B.add(new THREE.TorusGeometry(G.w / 2 - 0.1, 0.09, 8, 40, Math.PI), '#ffd070', cx, G.h + 2, G.z + 0.15);
  g.add(B.mesh(false));
  const sun = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), additive(radial([[0, 'rgba(255,250,220,.9)'], [0.3, 'rgba(255,200,110,.4)'], [1, 'rgba(255,160,80,0)']]), '#ffffff', 0.75))); sun.position.set(cx, G.h + 2, G.z); sun.quaternion.copy(FACE); g.add(sun);
  kit.anim.push((t) => { sun.scale.setScalar(1 + 0.08 * Math.sin(t * 2)); });
  return g;
}

// ───── 空気。場所ごとの日の色と、雨、稲光、夜明け
const U = { uTint: { value: col('#ffffff') }, uRain: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 } };
const AIR = [
  // x, かぶり, 日の色, 日の強さ, かすみ
  [8, '#e8eeff', '#a8c0ff', 2.2, '#1c2450'], [-8, '#f0eeff', '#b4c4ff', 2.1, '#201c48'], [-16, '#fff0e4', '#ffc890', 1.7, '#341830'], [-24, '#f4fbec', '#ffd8a0', 1.6, '#142c2c'],
  [-31, '#f0ecff', '#b8b4ff', 1.8, '#1c1848'], [-37, '#eef0ff', '#a8c0ff', 2.0, '#182050'], [-43, '#fff0dc', '#ffc078', 1.8, '#2c1c28'], [-48, '#e4ecff', '#a0bcff', 2.3, '#101c48'],
  [-55, '#eef2ff', '#b4c8ff', 2.4, '#141c50'], [-59, '#fff2ec', '#ffc0a0', 2.2, '#7a5088'], [-64, '#fff6ea', '#ffd8a8', 2.6, '#c08090'],
].map(([x, a, b, c, d]) => [x, col(a), col(b), c, col(d)]);
let zoom = 0, wide = 0, lastX = null;
function mood(t, w, e) {
  const b = w.ball, dt = clamp(e.dt || 0.016, 0, 0.1);
  let i = 0; while (i < AIR.length - 2 && b.x < AIR[i + 1][0]) i++;
  const A = AIR[i], B = AIR[i + 1], k = clamp((A[0] - b.x) / (A[0] - B[0]), 0, 1);
  U.uTint.value.lerpColors(A[1], B[1], k); e.sun.color.lerpColors(A[2], B[2], k); e.sun.intensity = mix(A[3], B[3], k);
  if (e.haze) { e.haze.color.lerpColors(A[4], B[4], k); e.haze.near = 26; e.haze.far = 80; }
  if (e.bloom) e.bloom.strength = 0.34;
  U.uTime.value = t; U.uRain.value = smooth(-13, -8, b.x) * (b.y < 3 ? 1 : 0);
  const flash = t % 7.3; U.uFlash.value = b.x > -10 && flash < 0.35 ? (flash < 0.07 ? 0.5 : flash > 0.16 && flash < 0.22 ? 0.3 : 0) : 0;
  // 舞踏会では少し引き、昇降機と舞い上がりでは館が見えるまで引く
  const hall = smooth(6.6, 4.5, Math.hypot(b.x - BALLROOM.x, b.z - BALLROOM.z));
  const lift = b.x < -38.6 && b.x > -41.4 && b.y > 1.2 && b.y < 9.3 ? 1 : 0;
  const front = smooth(-9, -1, b.x);
  // 昇降機の中ほどでは大きく引いて、部屋の灯が並ぶ館の断面を見せる
  const cut = b.x < -37 && b.x > -42 && b.z > -15 ? smooth(1, 4, b.y) * (1 - smooth(6.5, 9.4, b.y)) : 0;
  const jump = lastX !== null && Math.abs(b.x - lastX) > 6; lastX = b.x;
  const up = b.x < -44.9 && b.x > -48.2 && b.z < -26.8 && b.y > 9.8 ? 1 - smooth(14.6, 16.2, b.y) : 0;
  soar = jump ? up : soar + clamp(up - soar, -dt / 0.6, dt / 0.45);
  const h = smooth(0, 1, soar);
  if (cage) cage.visible = h < 0.5; // 寄りでは玉の前を空ける
  zoom = jump ? hall : zoom + clamp(hall - zoom, -dt, dt); wide = jump ? lift : wide + clamp(lift - wide, -dt / 1.1, dt / 0.9);
  const z = smooth(0, 1, zoom), q = smooth(0, 1, wide), end = smooth(-58, -63, b.x), tall = e.camera.aspect < 1;
  e.camera.fov = 30 + z * (tall ? 4 : 6) + q * (tall ? 16 : 22) + end * 5 + front * (tall ? 4 : 7) + cut * (tall ? 11 : 13); e.camera.fov = mix(e.camera.fov, tall ? 17 : 13, h); e.camera.updateProjectionMatrix();
  e.camera.lookAt(q * 2.4 - z * 0.4 - end * 1.2 - front * 1.6 + cut * 4, -q * 2.2 + z * 0.5 + end * 1.4 + front * 1.4 - cut * 1, -q * 1.2 - z * 0.4 - end * 1.2 - front * 1.6 + cut * 2);
  // 月と朝焼けは、玉から見ていつも同じ向きの奥に置く
  if (moon) {
    const night = 1 - smooth(-56, -61, b.x), high = smooth(-42, -48, b.x);
    moon.position.set(b.x, b.y, b.z).addScaledVector(TOCAM, -mix(26, 0.8, h)).addScaledVector(RIGHT, mix(mix(8, 6, high), 0.85, h)).addScaledVector(UP, mix(mix(9, 7, high), 0.35, h)); moon.quaternion.copy(FACE);
    moon.material.opacity = night * mix(0.6, 1, high); moon.scale.setScalar(mix(mix(0.4, 0.7, high), 0.44, h));
    const d = smooth(-55, -63, b.x); dawn.visible = d > 0.01; dawn.material.opacity = d;
    dawn.position.set(b.x, b.y, b.z).addScaledVector(TOCAM, -52).addScaledVector(UP, 8); dawn.quaternion.copy(FACE);
  }
}

export default {
  ground: -0.5,
  floor: Object.fromEntries(['main', 'station', 'court', 'cloth', 'parlor', 'tower', 'slide', 'sweets', 'fair', 'lawn', 'ballroom', 'roof', 'slope'].map((k) => [k, ['#ffffff', '#e4def0']])),
  skirt: 0.45,
  trim: { color: '#e0b060', metalness: 0.8, roughness: 0.3, emissive: '#3a2408' },
  rail: { color: '#d8a858', metalness: 0.85, roughness: 0.3, emissive: '#2a1804' },
  dust: [0.06, 0.14, '#b8c8ff'],
  foe: 'iron',
  mat,
  side: (name) => std({ color: ['sweets', 'fair', 'slope'].includes(name) ? '#b87080' : ['parlor', 'cloth', 'tower'].includes(name) ? '#4a2430' : '#343058', roughness: 0.8, side: THREE.DoubleSide }),
  mover, check, goal, build, mood,
  float: () => new THREE.Group(),
  rails(list) {
    const B = new Batch(brassM()), N = new Batch(B.mat), v = (a) => V3(...a);
    for (const q of list) {
      const u = v(q.u), up = v(q.v), c = v(q.c), L = q.e[0], H = q.e[1];
      const end = (s, h) => c.clone().addScaledVector(u, s * L).addScaledVector(up, h).toArray();
      if (H > 2) { // 高い壁は、向こうが見える鳥かごの格子にする
        const T = c.x > -49 && c.x < -44.5 && c.z > -30.5 && c.z < -26 && (c.x > -45.2 || c.z > -27.3) ? N : B; // 舞い上がりの手前の格子
        for (let i = 0; i <= 2; i++) T.beam(end(i - 1, -H), end(i - 1, H), i === 1 ? 0.015 : 0.035, '#c89850');
        for (let h = -H; h <= H; h += 2) T.beam(end(-1, h), end(1, h), 0.03, '#c89850');
        continue;
      }
      B.add(new THREE.BoxGeometry(2, 2, 2).applyMatrix4(M.makeBasis(u.clone().multiplyScalar(L), up.clone().multiplyScalar(H), v(q.w).multiplyScalar(q.e[2])).setPosition(c)).clone(), '#d8a858');
      B.beam(end(-1, H), end(1, H), 0.1, '#ecc070', 10);
    }
    cage = N.mesh(false);
    return new THREE.Group().add(B.mesh(), cage);
  },
  sky(g, W, H, r, glow) {
    for (let i = 0; i < 420; i++) disc(g, r() * W, r() * H * 0.8, 0.5 + r() * r() * 2, `rgba(225,235,255,${0.3 + r() * 0.6})`);
    for (let i = 0; i < 26; i++) glow(r() * W, r() * H, 90 + r() * 220, i % 3 ? '110,130,220' : '40,40,100', 0.22, 0.32);
  },
  post: {
    uniforms: U,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform vec3 uTint; uniform float uRain, uFlash, uTime; varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      float rain(vec2 p, float w, float len, float speed){ p.x += p.y*.16; vec2 c = vec2(floor(p.x/w), 0.); float y = (p.y + uTime*speed + h(c)*900.)/len; vec2 id = vec2(c.x, floor(y));
        float f = fract(y); return step(.82, h(id)) * smoothstep(0.,.5,f) * smoothstep(1.,.8,f) * smoothstep(.5,0.,abs(fract(p.x/w)-.5)*w/1.6); }
      void main(){
        vec2 p = v/px; vec3 c = texture2D(tDiffuse,v).rgb * uTint;
        float l = dot(c, vec3(.3,.59,.11));
        c = mix(vec3(l), c, 1.14);
        c += vec3(.010,.012,.045) * (1. - smoothstep(0.,.35,l));
        if (uRain > .001) c += vec3(.35,.45,.7) * uRain * (rain(p, 9., 90., 1100.)*.45 + rain(p + 300., 15., 150., 1500.)*.3);
        c += uFlash * vec3(.55,.65,1.) * (.35 + .65*v.y);
        c *= 1. - .34*smoothstep(.45,.95,length((v-.5)*vec2(1.,1.1)));
        gl_FragColor = vec4(c,1.);
      }`,
  },
};
