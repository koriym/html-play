// 小さな星めぐりの見た目。星は 1 個ずつ group にして、向きを world.hoshi の回転に合わせる
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
// 画面の右・上・奥行き(カメラは固定)
const RIGHT = new THREE.Vector3(1, 0, -1).normalize(), VIEW = new THREE.Vector3(1, 0.98, 1).normalize(), SUP = new THREE.Vector3().crossVectors(RIGHT, VIEW.clone().negate()).normalize();
const FACE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(RIGHT, SUP, VIEW));

// ---- 形の道具 ----
// 色を頂点に持たせて、あとで 1 枚にまとめる
function tint(g, color, k = 0) {
  const c = lin(color), n = g.attributes.position.count, a = new Float32Array(n * 3), r = rng(n + 7);
  for (let i = 0; i < n; i++) { const q = 1 + (r() - 0.5) * k; a.set([c.r * q, c.g * q, c.b * q], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
function move(g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  return g.applyMatrix4(M4);
}
const cylG = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ballG = (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
const coneG = (r, h, n = 12) => new THREE.ConeGeometry(r, h, n);
const torusG = (r, t, a = 8, b = 32, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
// 地面からの高さ 0 が足もとになる部品の束を、星の向き d の地表に立てる
function plant(list, d, R, turn = 0, k = 1) {
  if (k !== 1) for (const g of list) g.scale(k, k, k);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, V3(d)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, turn));
  const m = new THREE.Matrix4().compose(V3(d).multiplyScalar(R - 0.04), q, S);
  return list.map((g) => g.applyMatrix4(m));
}
const mesh = (list, mat, cast = true) => { const o = new THREE.Mesh(mergeGeometries(list), mat); o.castShadow = cast; o.receiveShadow = true; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const place = (o, d, R, turn = 0) => { o.position.copy(V3(d).multiplyScalar(R)); o.quaternion.setFromUnitVectors(UP, V3(d)).multiply(Q2.setFromAxisAngle(UP, turn)); return o; };
const spread = (n, k) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, s = Math.sqrt(1 - y * y), a = i * 2.39996 + k; return [s * Math.cos(a), y, s * Math.sin(a)]; });

// なめらかなむら(地面の色分け用)
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
  const mix = (a, b, t) => a + (b - a) * t, c = (a, b, d) => hash(i + a, j + b, k + d);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

// 地面の細かい粒
const grain = (() => { let t; return () => (t ||= canvasTex(512, (g, s) => { const r = rng(9); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const v = 170 + r() * 85 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * r() * 7, 0, TAU); g.fill(); } })); })();

// 星の本体。color(向き) で色を塗る。粒の絵は 3 方向から貼る代わりに、経度と高さで繰り返す
function globe(R, color, o = {}) {
  const g = new THREE.IcosahedronGeometry(R, o.detail || 26), P = g.attributes.position, n = P.count, col = new Float32Array(n * 3), uv = g.attributes.uv, c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = P.getX(i) / R, y = P.getY(i) / R, z = P.getZ(i) / R;
    color(c, x, y, z); col.set([c.r, c.g, c.b], i * 3);
    uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: grain(), bumpMap: grain(), bumpScale: o.bump ?? 1.2, roughness: o.rough ?? 0.85, metalness: 0 }));
  m.receiveShadow = true; return m;
}
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, ...o });
const glowMat = (color, k) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(color), emissiveIntensity: k });
const addMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

// 加算で描く形に、軸 axis の from で最も明るく、to で消える色を付ける
function fade(g, color, axis, from, to) {
  const c = lin(color), P = g.attributes.position, a = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const v = axis === 'y' ? P.getY(i) : P.getZ(i), k = clamp((to - v) / (to - from), 0, 1) ** 1.6; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const rayMat = (opacity) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

// ---- 星の上の飾り ----
// 玉のそばの飾りは足もと(anchor)へ縮んで道をあける。night の材料は uNight の向きの半球が夜になる
const liveU = (c) => ({ uBall: { value: new THREE.Vector3(99, 99, 99) }, uT: { value: 0 }, uBeat: { value: 0 }, uNight: { value: new THREE.Vector3(-1, 0, 0) }, uC: { value: V3(c) } });
function live(mat, u, { duck, night, lit } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    let v = 'uniform vec3 uBall;uniform float uT,uBeat;varying vec3 vW;\n' + (duck ? 'attribute vec3 anchor;\n' : '') + sh.vertexShader;
    v = v.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${duck ? 'transformed=anchor+(transformed-anchor)*mix(.14,1.,smoothstep(.6,1.6,distance(anchor,uBall)))*(1.+uBeat*.14*sin(uT*9.+dot(anchor,vec3(2.1,3.3,1.7))));' : ''}
      vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
    let f = 'uniform vec3 uC,uNight;varying vec3 vW;\n' + sh.fragmentShader;
    if (night) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      float nn=smoothstep(-.12,.42,dot(normalize(vW-uC),uNight)),eve=clamp(1.-abs(nn-.3)/.3,0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.22,.3,.68),nn)*mix(vec3(1.),vec3(1.7,.8,.45),eve);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance=totalEmissiveRadiance*${lit ? 'mix(.04,1.,nn)' : '1.'}+diffuseColor.rgb*vec3(.25,.3,.6)*nn;`);
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'hoshi' + [duck, night, lit].map(Number).join('');
  return mat;
}
// 飾りをためて、材料ごとに 1 枚にする
function decor(R) {
  const list = [];
  const add = (geos, d, turn = 0, k = 1) => {
    const at = V3(d).multiplyScalar(R - 0.04);
    for (const g of plant(geos, d, R, turn, k)) {
      const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([at.x, at.y, at.z], i * 3);
      g.setAttribute('anchor', new THREE.BufferAttribute(a, 3)); list.push(g);
    }
  };
  return { list, add, mesh: (mat) => mesh(list, mat, false) };
}
const near = (d, list, a) => list.some((e) => d[0] * e[0] + d[1] * e[1] + d[2] * e[2] > Math.cos(a));
// 軸 axis の大円の上、角 a の位置と、そこでの姿勢(上 = 外向き、x = 進む向き)
function ring(axis) {
  const A = V3(axis).normalize(), U = new THREE.Vector3(0, 1, 0).cross(A).normalize(), W = new THREE.Vector3().crossVectors(A, U), m = new THREE.Matrix4();
  return (a, pos, q) => {
    const d = new THREE.Vector3().copy(U).multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a)), f = new THREE.Vector3().copy(W).multiplyScalar(Math.cos(a)).addScaledVector(U, -Math.sin(a));
    pos.copy(d); if (q) q.setFromRotationMatrix(m.makeBasis(f, d, new THREE.Vector3().crossVectors(f, d))); return d;
  };
}
const inst = (g, mat, n) => { const m = fx(new THREE.InstancedMesh(g, mat, n)); m.frustumCulled = false; return m; };
// 玉のそばでは 0 に近づく倍率(u.uBall は星の local)
const duck = (v, u) => smooth(0.5, 1.4, v.distanceTo(u.uBall.value));
const OBJ = new THREE.Object3D(), B2 = new THREE.Color();

// ---- 星ごとの絵 ----
// 戻り値は毎コマの動き (t, w, s)

function dayPlanet(L, p, group, sky, u) {
  const R = p.R, a = lin('#84d858'), b = lin('#ccec68'), c = lin('#e8c24f'), road = lin('#f0d09a'), sea = lin('#3aa6c8'), sand = lin('#f0dca0');
  // 小川の中心からの隔たり
  const brook = (x, y, z) => Math.abs(x * 0.5 - y * 0.74 - z * 0.45 + 0.11 * Math.sin((x - z) * 7) + 0.03 * Math.sin((x + y) * 17));
  const pond = (x, y, z) => noise(x * 3 + 5, y * 3, z * 3) < 0.27, wet = (x, y, z) => pond(x, y, z) || brook(x, y, z) < 0.075;
  const way = (x, y, z) => Math.min(Math.abs(x * 0.34 + y * 0.2 - z * 0.92 + 0.05 * Math.sin(y * 9)), Math.abs(x * 0.9 + y * 0.3 + z * 0.3 + 0.08 * Math.sin(z * 7)));
  const ground = globe(R, (col, x, y, z) => {
    const n = noise(x * 3 + 5, y * 3, z * 3), m = noise(x * 6, y * 6 + 2, z * 6);
    col.copy(a).lerp(b, smooth(0.4, 0.62, n));
    if (m > 0.62) col.copy(c).lerp(b, (Math.floor((x + z) * 26) & 1) * 0.5);
    if (n < 0.27) col.copy(sand).lerp(sea, smooth(0.26, 0.2, n));
    else if (noise(x * 2.6 + 4, y * 2.6 + 4, z * 2.6) > 0.6) col.set(Math.sin((x - z + y) * 70) > 0 ? '#e8b830' : '#8a6a20');
    const f = brook(x, y, z);
    if (f < 0.07) col.copy(sand).lerp(sea, smooth(0.06, 0.035, f));
    const w = way(x, y, z);
    if (w < 0.05) col.copy(road).multiplyScalar(0.85 + 0.3 * noise(x * 30, y * 30, z * 30));
  }, { detail: 40 });
  live(ground.material, u, { night: true }); group.add(ground);
  const solid = decor(R), win = decor(R), lamp = decor(R), r = rng(4);
  const roofs = ['#e2533b', '#3f7fd0', '#f0a030', '#8a58b0', '#d8407a'], walls = ['#fff1d8', '#ffd9c0', '#e8f4ff', '#fff6b8'];
  const tree = (d, k, i) => solid.add(i % 3 === 0
    ? [tint(move(cylG(0.035, 0.05, 0.2, 5), 0, 0.1, 0), '#7a4a2a'), tint(move(coneG(0.22, 0.42, 7), 0, 0.38, 0), '#1f7a48', 0.3), tint(move(coneG(0.16, 0.36, 7), 0, 0.6, 0), '#2f9a50', 0.3)]
    : i % 3 === 1 ? [tint(move(cylG(0.035, 0.05, 0.3, 5), 0, 0.15, 0), '#7a4a2a'), tint(move(ballG(0.23, 7, 5), 0, 0.46, 0), '#3f9a3a', 0.35), tint(move(ballG(0.15, 6, 4), 0.14, 0.62, 0), '#72c040', 0.35)]
      : [tint(move(ballG(0.13, 7, 6), 0, 0.42, 0, 0, 0, 0, 1, 3, 1), '#2a8a4a', 0.35)], d, i, k);
  const house = (d, k, i, tall) => {
    const h = tall ? 0.56 : 0.34;
    solid.add([tint(move(boxG(0.46, h, 0.36), 0, h / 2, 0), walls[i % 4], 0.08), tint(move(cylG(0.001, 0.34, 0.3, 4), 0, h + 0.15, 0, 0, Math.PI / 4, 0, 1.12, 1, 0.92), roofs[i % 5], 0.15), tint(move(boxG(0.08, 0.24, 0.08), 0.13, h + 0.2, -0.04), '#9a5a44'), tint(move(boxG(0.1, 0.18, 0.03), -0.1, 0.09, 0.19), '#6a3a22')], d, i * 2.1, k);
    win.add([move(boxG(0.13, 0.13, 0.03), 0.1, 0.19, 0.19), move(boxG(0.03, 0.13, 0.13), 0.24, 0.19, 0), move(boxG(0.03, 0.13, 0.13), -0.24, 0.19, 0), move(boxG(0.13, 0.13, 0.03), 0, 0.19, -0.19), ...(tall ? [move(boxG(0.11, 0.11, 0.03), -0.1, 0.42, 0.19), move(boxG(0.11, 0.11, 0.03), 0.1, 0.42, 0.19)] : [])].map((g) => tint(g, '#ffffff')), d, i * 2.1, k);
  };
  // ぶつかる家と木
  L.HOUSES.forEach((h, i) => { if (h.k === 3) tree(h.d, 2, 1); else house(h.d, 1.85, i + 1, h.k === 1); });
  // 畑と牧場の区画。家と木はここを避ける
  const plots = spread(46, 5.0).filter((d) => !pond(...d) && brook(...d) > 0.11 && way(...d) > 0.12 && !near(d, L.HOUSES.map((h) => h.d), 0.2));
  plots.forEach((d, i) => {
    const kind = i % 4, turn = i * 1.7, g = [];
    g.push(tint(boxG(0.94, 0.07, 0.76).translate(0, 0.02, 0), ['#f0c840', '#8a5230', '#b8e860', '#a86a48'][kind], 0.1));
    if (kind === 0) for (let k = 0; k < 6; k++) g.push(tint(boxG(0.84, 0.09, 0.06).translate(0, 0.09, -0.3 + k * 0.12), k % 2 ? '#c89020' : '#ffe060', 0.2));
    else if (kind === 1) for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) g.push(tint(ballG(0.055, 5, 3).translate(-0.35 + j * 0.14, 0.1, -0.26 + k * 0.17), k % 2 ? '#58b040' : '#a8d850'));
    else if (kind === 3) for (let k = 0; k < 4; k++) for (let j = 0; j < 7; j++) g.push(tint(ballG(0.05, 5, 3).translate(-0.36 + j * 0.12, 0.09, -0.26 + k * 0.17), ['#ff7aa8', '#c890ff', '#ffffff', '#ff9a50'][k]));
    else {
      // 牧場: 柵、干し草、水おけ
      for (const z of [-0.38, 0.38]) { g.push(tint(boxG(0.96, 0.03, 0.025).translate(0, 0.17, z), '#fff4e0')); for (let j = 0; j < 6; j++) g.push(tint(boxG(0.045, 0.24, 0.045).translate(-0.47 + j * 0.188, 0.12, z), '#e8d0a8')); }
      for (const x of [-0.47, 0.47]) g.push(tint(boxG(0.025, 0.03, 0.76).translate(x, 0.17, 0), '#fff4e0'));
      g.push(tint(cylG(0.14, 0.14, 0.2, 9).rotateZ(Math.PI / 2).translate(-0.18, 0.18, 0.08), '#f0c850', 0.3), tint(boxG(0.24, 0.1, 0.13).translate(0.2, 0.1, -0.12), '#6a4a3a'), tint(boxG(0.2, 0.03, 0.09).translate(0.2, 0.15, -0.12), '#60c8e8'));
    }
    solid.add(g, d, turn);
  });
  // 小川にかかる板の橋
  const bank = new THREE.Vector3(0.5, -0.74, -0.45).normalize(), e1 = new THREE.Vector3(0, 1, 0).cross(bank).normalize(), e2 = new THREE.Vector3().crossVectors(bank, e1);
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * TAU, d = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    for (let i = 0; i < 30 && brook(d.x, d.y, d.z) > 0.008; i++) { const f = brook(d.x, d.y, d.z), up = d.clone().addScaledVector(bank, 0.008).normalize(); d.addScaledVector(bank, brook(up.x, up.y, up.z) < f ? 0.008 : -0.008).normalize(); }
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d), x = new THREE.Vector3(1, 0, 0).applyQuaternion(q), z = new THREE.Vector3(0, 0, 1).applyQuaternion(q), turn = Math.atan2(-bank.dot(z), bank.dot(x));
    solid.add([tint(boxG(0.7, 0.06, 0.3).translate(0, 0.09, 0), '#c88a5a', 0.2), ...[-0.13, 0.13].flatMap((w) => [tint(boxG(0.7, 0.03, 0.025).translate(0, 0.24, w), '#e8503a'), ...[-0.32, 0, 0.32].map((h) => tint(boxG(0.035, 0.16, 0.035).translate(h, 0.17, w), '#e8503a'))])], d.toArray(), turn);
  }
  // 村: 水と道を避けて家と木を建てこませる
  const chimneys = [];
  spread(250, 2.6).forEach((d, i) => {
    if (wet(...d) || way(...d) < 0.075 || near(d, L.HOUSES.map((h) => h.d), 0.17) || near(d, plots, 0.14)) return;
    const k = 0.85 + r() * 0.45;
    if (noise(d[0] * 2 + 9, d[1] * 2, d[2] * 2) > 0.46) { house(d, k, i, i % 5 === 0); if (chimneys.length < 16 && i % 2) chimneys.push({ d: V3(d), h: 0.78 * k }); } else tree(d, k, i);
  });
  // 草むらと花
  spread(300, 0.3).forEach((d, i) => {
    if (wet(...d) || way(...d) < 0.06 || near(d, plots, 0.12)) return;
    if (i % 3 === 0) solid.add([tint(move(ballG(0.045, 5, 3), 0, 0.09, 0), ['#ffffff', '#ffd23d', '#ff8ab0', '#b0c8ff'][i % 4])], d);
    else solid.add([0, 1].map((k) => tint(move(coneG(0.035, 0.15, 3), (k - 0.5) * 0.06, 0.07, 0, 0, 0, (0.5 - k) * 0.7), ['#3f9a3a', '#7ac84a', '#c8d850'][i % 3])), d, r() * 6);
  });
  // 洗濯物
  spread(30, 1.1).forEach((d, i) => {
    if (wet(...d) || near(d, plots, 0.16)) return;
    solid.add([tint(move(cylG(0.02, 0.025, 0.62, 4), -0.42, 0.31, 0), '#8a5a3a'), tint(move(cylG(0.02, 0.025, 0.62, 4), 0.42, 0.31, 0), '#8a5a3a'), tint(move(boxG(0.86, 0.012, 0.012), 0, 0.58, 0), '#f8f0e0'),
      ...[0, 1, 2, 3].map((k) => tint(move(boxG(0.15, k % 2 ? 0.24 : 0.17, 0.012), -0.3 + k * 0.2, k % 2 ? 0.45 : 0.49, 0), ['#ff6a5a', '#ffffff', '#5ab4ff', '#ffd23d'][(k + i) % 4]))], d, i * 1.9);
  });
  // 街灯
  spread(30, 4.4).forEach((d) => { if (wet(...d)) return; solid.add([tint(move(cylG(0.016, 0.022, 0.46, 5), 0, 0.23, 0), '#3a3048')], d); lamp.add([tint(move(ballG(0.075, 7, 5), 0, 0.49, 0), '#ffffff')], d); });
  // 時計塔と教会
  const tower = (d, turn, color, roof) => {
    solid.add([tint(move(boxG(0.4, 1.3, 0.4), 0, 0.65, 0), color), tint(move(coneG(0.38, 0.6, 4), 0, 1.6, 0, 0, Math.PI / 4), roof), tint(move(ballG(0.06, 6, 4), 0, 1.95, 0), '#ffd860'), tint(move(boxG(0.54, 0.08, 0.54), 0, 1.3, 0), '#c8a070')], d, turn, 1.25);
    win.add([tint(move(cylG(0.13, 0.13, 0.03, 12), 0, 1.06, 0.21, Math.PI / 2), '#ffffff'), tint(move(boxG(0.1, 0.18, 0.03), 0, 0.6, 0.21), '#ffffff'), tint(move(boxG(0.03, 0.18, 0.1), 0.21, 0.6, 0), '#ffffff')], d, turn, 1.25);
  };
  tower(V3([0.6, 0.55, 0.58]).normalize().toArray(), 0.8, '#f4e4c8', '#c04a3a');
  tower(V3([-0.7, 0.2, 0.68]).normalize().toArray(), 0.2, '#ffffff', '#3a6ab0');
  tower(V3([0.2, -0.5, -0.84]).normalize().toArray(), 2, '#f8d8c0', '#4a8a5a');
  // 池にかかる橋
  spread(220, 0.9).filter((d) => noise(d[0] * 3 + 5, d[1] * 3, d[2] * 3) < 0.2).filter((d, i) => i % 9 === 0).slice(0, 4).forEach((d, i) => {
    solid.add([tint(move(torusG(0.46, 0.07, 4, 14, Math.PI), 0, -0.13, 0, 0, 0, 0, 1, 0.7, 3), '#c86a4a'), ...[-0.3, 0, 0.3].flatMap((x) => [-0.2, 0.2].map((z) => tint(move(boxG(0.035, 0.18, 0.035), x, 0.26 - x * x * 0.8, z), '#e8503a')))], d, i * 2);
  });
  // 線路と小さな汽車
  const track = ring([0.35, 0.55, 0.76]), v = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let i = 0; i < 90; i++) { const d = track(i / 90 * TAU, v).toArray(); solid.add([tint(move(boxG(0.07, 0.02, 0.34), 0, 0.05, 0), '#6a4030'), tint(move(boxG(0.3, 0.025, 0.025), 0, 0.07, 0.11), '#d8d8e0'), tint(move(boxG(0.3, 0.025, 0.025), 0, 0.07, -0.11), '#d8d8e0')], d, 0); }
  const rails = new THREE.Matrix4();
  solid.list.slice(-270).forEach((g, j) => {
    const i = j / 3 | 0; track(i / 90 * TAU, v, q);
    const d = v.clone(), undo = new THREE.Matrix4().compose(d.clone().multiplyScalar(R - 0.04), new THREE.Quaternion().setFromUnitVectors(UP, d), S).invert();
    g.applyMatrix4(rails.compose(d.clone().multiplyScalar(R - 0.04), q, S).multiply(undo));
  });
  const car = (body, extra) => mergeGeometries([tint(move(boxG(0.36, 0.2, 0.24), 0, 0.22, 0), body), tint(move(boxG(0.38, 0.05, 0.27), 0, 0.345, 0), '#fff4d8'), ...[-0.11, 0.11].flatMap((x) => [-0.13, 0.13].map((z) => tint(move(cylG(0.065, 0.065, 0.04, 8), x, 0.11, z, Math.PI / 2), '#2a2030'))), ...extra]);
  const loco = car('#d8342a', [tint(move(cylG(0.05, 0.035, 0.18, 8), 0.1, 0.45, 0), '#2a2030'), tint(move(boxG(0.14, 0.14, 0.23), -0.1, 0.42, 0), '#2a3a8a')]);
  const coach = car('#3f7fd0', [-0.09, 0.09].map((x) => tint(move(boxG(0.09, 0.08, 0.25), x, 0.24, 0), '#ffe8a0')));
  const engine = inst(loco, live(std({ emissive: lin('#302018') }), u, { night: true }), 1), coaches = inst(coach, live(std({ emissive: lin('#403828') }), u, { night: true }), 4);
  group.add(engine, coaches);
  group.add(solid.mesh(live(std(), u, { duck: true, night: true })));
  const winM = live(new THREE.MeshStandardMaterial({ color: '#6c90b8', emissive: lin('#ffc45a'), emissiveIntensity: 4 }), u, { duck: true, night: true, lit: true });
  const lampM = live(new THREE.MeshStandardMaterial({ color: '#c8c0b0', emissive: lin('#ffd890'), emissiveIntensity: 4.5 }), u, { duck: true, night: true, lit: true });
  group.add(win.mesh(winM), lamp.mesh(lampM));
  // 煙突の煙
  const PUFF = 5, smoke = inst(ballG(0.1, 7, 5), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: lin('#8088a8'), transparent: true, opacity: 0.75, depthWrite: false }), chimneys.length * PUFF); group.add(smoke);
  // 風車
  const mill = new THREE.Group(), d = V3([0.5, 0.45, -0.74]).normalize().toArray(), mm = live(std(), u, { night: true });
  mill.add(mesh([tint(move(cylG(0.16, 0.27, 1.1, 10), 0, 0.55, 0), '#f6ecd8'), tint(move(coneG(0.22, 0.3, 10), 0, 1.25, 0), '#c04a3a')], mm));
  const vanes = mesh([0, 1, 2, 3].flatMap((k) => [tint(move(boxG(0.05, 0.62, 0.03), 0, 0.32, 0), '#8a5a3a'), tint(move(boxG(0.19, 0.46, 0.015), 0.11, 0.4, 0), '#fffaf0')].map((g) => move(g, 0, 0, 0, 0, 0, k * Math.PI / 2))), mm);
  vanes.position.set(0, 1.04, 0.24); mill.add(vanes); mill.scale.setScalar(1.5); group.add(place(mill, d, R - 0.03));
  // 空をめぐるお日さまと月
  const sun = fx(new THREE.Mesh(mergeGeometries([ballG(0.55, 16, 12), ...Array.from({ length: 10 }, (_, i) => coneG(0.13, 0.4, 5).translate(0, 0.9, 0).applyMatrix4(M4.makeRotationZ(i / 10 * TAU)))]), glowMat('#ffb030', 1.6)));
  const moonS = new THREE.Shape(); moonS.absarc(0, 0, 0.62, -1.9, 1.9, false); moonS.absarc(-0.42, 0, 0.62, 1.15, -1.15, true);
  const moon = fx(new THREE.Mesh(new THREE.ShapeGeometry(moonS, 24), glowMat('#fff0a8', 1.5))); moon.material.side = THREE.DoubleSide; moon.material.fog = sun.material.fog = false;
  sky.add(sun, moon);
  const C = V3(p.c), sd = new THREE.Vector3();
  return (t, w, s) => {
    const day = s.done[0] >= 0 ? 1 : s.day, an = 0.15 + day * Math.PI * 1.45;
    sd.copy(RIGHT).multiplyScalar(Math.cos(an)).addScaledVector(SUP, Math.sin(an) * 0.9).addScaledVector(VIEW, 0.55 * Math.sin(day * Math.PI) - 1.3 * smooth(0.6, 0.92, day)).normalize();
    u.uNight.value.copy(sd).negate();
    sun.position.copy(C).addScaledVector(RIGHT, Math.cos(an) * 6).addScaledVector(SUP, Math.sin(an) * 6).addScaledVector(VIEW, -1); sun.quaternion.copy(FACE); sun.rotateZ(t * 0.4);
    moon.position.copy(C).addScaledVector(RIGHT, -Math.cos(an) * 6).addScaledVector(SUP, -Math.sin(an) * 6).addScaledVector(VIEW, -1); moon.quaternion.copy(FACE);
    vanes.rotation.z = -t * 1.4 - s.day * 20;
    chimneys.forEach((c, i) => {
      for (let k = 0; k < PUFF; k++) {
        const f = (t * 0.4 + k / PUFF + i * 0.37) % 1; OBJ.position.copy(c.d).multiplyScalar(R + c.h + f * 0.9);
        OBJ.position.x += f * f * 0.45; OBJ.quaternion.identity(); OBJ.scale.setScalar((0.45 + f) * Math.sin(Math.min(1, f * 1.15) * Math.PI) * duck(OBJ.position, u)); OBJ.updateMatrix(); smoke.setMatrixAt(i * PUFF + k, OBJ.matrix);
      }
    });
    smoke.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < 5; k++) {
      track(t * 0.3 - k * 0.105, v, q); v.multiplyScalar(R); OBJ.position.copy(v); OBJ.quaternion.copy(q); OBJ.scale.setScalar(1.25 * duck(v, u)); OBJ.updateMatrix();
      if (k === 0) engine.setMatrixAt(0, OBJ.matrix); else coaches.setMatrixAt(k - 1, OBJ.matrix);
    }
    engine.instanceMatrix.needsUpdate = coaches.instanceMatrix.needsUpdate = true;
  };
}

function flowerPlanet(L, p, group, sky, u) {
  const soil = lin('#9a6238'), dark = lin('#6e4128'), leaf = lin('#58a83c'), moss = lin('#9ccc52');
  const g = globe(p.R, (col, x, y, z) => {
    const n = noise(x * 4, y * 4 + 9, z * 4), row = Math.sin((x * 1.3 + y * 0.4 + z) * 19);
    col.copy(dark).lerp(soil, smooth(-0.5, 0.8, row)).lerp(dark, Math.max(0, n - 0.5) * 0.8);
  }, { bump: 2.4 });
  group.add(g);
  // 畝の土手。溝の色の帯と同じ向きの輪
  const axis = new THREE.Vector3(1.3, 0.4, 1), len = axis.length(), tilt = new THREE.Quaternion().setFromUnitVectors(UP, axis.clone().normalize()), crests = [];
  for (let k = -6; k <= 5; k++) { const h = (Math.PI / 2 + k * TAU) / 19 / len; if (Math.abs(h) < 0.97) crests.push(h); }
  crests.push(0.945); // てっぺんの丸い畝
  const ridges = new THREE.Mesh(mergeGeometries(crests.map((h) => tint(torusG(p.R * Math.sqrt(1 - h * h), 0.085, 4, 56).rotateX(Math.PI / 2).translate(0, h * (p.R - 0.035), 0).applyQuaternion(tilt), '#c08450', 0.25))), std());
  ridges.receiveShadow = true; group.add(ridges);
  // 花が咲いた周りの土と畝を緑にする
  const owner = L.FLOWERS.map(() => []), paint = [g, ridges].map((o) => o.geometry.attributes.color);
  [g, ridges].forEach((o, m) => {
    const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const r = Math.hypot(P.getX(i), P.getY(i), P.getZ(i)), x = P.getX(i) / r, y = P.getY(i) / r, z = P.getZ(i) / r;
      let best = -2, k = 0; for (let j = 0; j < L.FLOWERS.length; j++) { const f = L.FLOWERS[j], d = f[0] * x + f[1] * y + f[2] * z; if (d > best) { best = d; k = j; } }
      owner[k].push(m, i);
    }
  });
  const petals = (() => {
    const list = [];
    for (let k = 0; k < 6; k++) list.push(tint(move(move(ballG(0.085, 5, 3), 0, 0, 0, 0, 0, 0, 1, 0.3, 0.62), 0.1, 0.2, 0).applyMatrix4(M4.makeRotationY(k / 6 * TAU)), '#ffffff'));
    list.push(tint(move(ballG(0.055, 6, 4), 0, 0.22, 0), '#ffcf30'));
    return mergeGeometries(list);
  })();
  const stems = mergeGeometries([tint(move(cylG(0.016, 0.02, 0.22, 5), 0, 0.1, 0), '#3f8a36'), tint(move(move(ballG(0.07, 7, 4), 0, 0, 0, 0, 0, 0, 1, 0.22, 0.5), 0.07, 0.06, 0), '#5cb048'), tint(move(move(ballG(0.07, 7, 4), 0, 0, 0, 0, 0, 0, 1, 0.22, 0.5), -0.07, 0.09, 0), '#5cb048')]);
  const n = L.FLOWERS.length, head = new THREE.InstancedMesh(petals, std({ roughness: 0.5 }), n), stem = new THREE.InstancedMesh(stems, std(), n);
  const colors = ['#ff5a7a', '#ffd23d', '#ff8a3a', '#ffffff', '#c07aff', '#5ab4ff', '#ff9ad0'].map((c) => lin(c));
  for (let i = 0; i < n; i++) { head.setColorAt(i, colors[(i * 5) % colors.length]); stem.setColorAt(i, lin('#ffffff')); }
  head.receiveShadow = stem.receiveShadow = true; head.castShadow = true; head.frustumCulled = stem.frustumCulled = false; group.add(head, stem);
  const solid = [];
  // 立ち枯れの木と、咲くと色づく大きな花
  spread(5, 3.0).forEach((d) => solid.push(...plant([tint(move(cylG(0.04, 0.09, 0.8, 6), 0, 0.4, 0), '#7a5a48'), tint(move(cylG(0.02, 0.035, 0.45, 5), 0.14, 0.72, 0, 0, 0, -0.8), '#7a5a48'), tint(move(cylG(0.02, 0.03, 0.36, 5), -0.12, 0.62, 0, 0, 0, 0.9), '#7a5a48')], d, p.R)));
  // 咲く前の庭: 畝に並ぶ芽、閉じたつぼみ、小石。影は落とさない
  const young = [];
  crests.forEach((h, c) => {
    const rr = Math.sqrt(1 - h * h), num = Math.round(rr * 34);
    for (let j = 0; j < num; j++) {
      const a = (j + hash(c, j, 1) * 0.4) / num * TAU, d = new THREE.Vector3(Math.cos(a) * rr, h, Math.sin(a) * rr).applyQuaternion(tilt).toArray();
      if (j % 3 === 1) young.push(...plant([tint(move(cylG(0.012, 0.016, 0.16, 4), 0, 0.14, 0), '#5aa040'), tint(move(coneG(0.055, 0.13, 6), 0, 0.28, 0), ['#ff7aa0', '#ffd23d', '#c890ff', '#ff9a50'][(c + j) % 4]), tint(move(coneG(0.06, 0.08, 5), 0, 0.22, 0, Math.PI), '#7ac050')], d, p.R, 0, 1.75));
      else young.push(...plant([-1, 1].map((k) => tint(move(ballG(0.062, 5, 3), k * 0.05, 0.1, 0, 0, 0, k * 0.65, 1, 0.3, 0.6), j % 3 ? '#b8e860' : '#86cc48')), d, p.R, a * 3));
    }
  });
  spread(130, 3.3).forEach((d, i) => young.push(...plant([-1, 1].map((k) => tint(move(ballG(0.045, 5, 3), k * 0.035, 0.05, 0, 0, 0, k * 0.55, 1, 0.3, 0.6), '#a0d858')), d, p.R, i)));
  spread(120, 0.7).forEach((d, i) => young.push(...plant([tint(move(ballG(0.06 + (i % 4) * 0.022, 5, 3), 0, 0.03, 0, 0, i, 0, 1.2, 0.7, 1), ['#d8c8b8', '#a89080', '#f0e0c8'][i % 3])], d, p.R)));
  // 名札の杭、種の袋、小さなじょうろ
  spread(34, 2.2).forEach((d, i) => young.push(...plant(i % 3 === 0
    ? [tint(move(cylG(0.13, 0.17, 0.24, 7), 0, 0.12, 0), '#e8d0a0'), tint(move(ballG(0.09, 6, 4), 0, 0.27, 0, 0, 0, 0, 1, 0.6, 1), '#c8a870')]
    : i % 3 === 1 ? [tint(move(cylG(0.11, 0.12, 0.2, 9), 0, 0.12, 0), ['#38a8c8', '#e8604a'][i % 2]), tint(move(cylG(0.018, 0.03, 0.27, 5), 0.18, 0.18, 0, 0, 0, -0.9), '#e8e0d0'), tint(move(torusG(0.09, 0.016, 4, 10, Math.PI), 0, 0.22, 0), '#e8e0d0')]
      : [tint(move(boxG(0.04, 0.34, 0.04), 0, 0.17, 0), '#f0d8a8'), tint(move(boxG(0.22, 0.15, 0.03), 0, 0.37, 0), ['#ff8aa8', '#ffd860', '#90c8ff'][i % 3])], d, p.R, i, 1.3)));
  group.add(mesh(young, std(), false));
  group.add(mesh(solid, std()));
  const o = new THREE.Object3D(), scale = new Float32Array(n).fill(-1);
  const put = (i, k) => {
    const d = L.FLOWERS[i];
    o.position.copy(V3(d).multiplyScalar(p.R - 0.02)); o.quaternion.setFromUnitVectors(UP, V3(d)); o.scale.setScalar(k); o.updateMatrix();
    head.setMatrixAt(i, o.matrix); stem.setMatrixAt(i, o.matrix);
    head.instanceMatrix.needsUpdate = stem.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < n; i++) put(i, 0);
  const grow = [], col = new THREE.Color(), when = new Float32Array(n).fill(-1);
  const turf = (i, part) => {
    const list = owner[i];
    for (let q = 0; q < list.length; q += 2) { const k = list[q + 1]; if (part < 1 && hash(k, 3, 4) >= part) continue; col.copy(leaf).lerp(moss, hash(k, 1, 2)); paint[list[q]].setXYZ(k, col.r, col.g, col.b); }
  };
  // 咲いた花のまわりに、背や形の違う花が重なって帯になる
  const petal = (r, len, up, k, num, y, color) => tint(move(move(ballG(r, 5, 3), 0, 0, 0, 0, 0, up, 1, 0.3, 0.62), len, y, 0).applyMatrix4(M4.makeRotationY(k / num * TAU)), color);
  const kinds = [
    // 大輪
    { every: 4, k: 1.7, g: mergeGeometries([...[...Array(9).keys()].map((k) => petal(0.11, 0.13, 0.25, k, 9, 0.25, '#ffffff')), ...[...Array(6).keys()].map((k) => petal(0.08, 0.07, 0.7, k, 6, 0.3, '#fff0f4')), tint(move(ballG(0.07, 7, 4), 0, 0.3, 0, 0, 0, 0, 1, 0.7, 1), '#8a4a18'), tint(move(cylG(0.015, 0.02, 0.25, 4), 0, 0.12, 0), '#2f7a30')]) },
    // 背の高い杯の花
    { every: 2, k: 1.25, g: mergeGeometries([tint(move(cylG(0.012, 0.015, 0.42, 4), 0, 0.21, 0), '#3f9a36'), tint(move(ballG(0.07, 7, 5), 0, 0.47, 0, 0, 0, 0, 1, 1.35, 1), '#ffffff'), ...[0, 1, 2].map((k) => petal(0.07, 0.05, 1.1, k, 3, 0.5, '#ffe8f0')), tint(move(coneG(0.04, 0.3, 4), 0.06, 0.14, 0, 0, 0, -0.35), '#5cb048')]) },
    // 小花の房
    { every: 1, k: 1.3, g: mergeGeometries([...[[0, 0.11, 0], [0.11, 0.08, 0.05], [-0.09, 0.07, 0.08], [0.02, 0.09, -0.11], [-0.08, 0.1, -0.05]].map(([x, y, z]) => tint(move(ballG(0.042, 5, 3), x, y, z, 0, 0, 0, 1, 0.6, 1), '#ffffff')), ...[0, 1, 2].map((k) => petal(0.08, 0.09, 0.2, k, 3, 0.03, '#4aa838'))]) },
  ];
  for (const kd of kinds) {
    kd.items = [];
    for (let i = 0; i < n; i++) {
      if (i % kd.every) continue;
      const d = V3(L.FLOWERS[i]), h = (j) => hash(i, j, kd.every) - 0.5, at = d.clone().add(new THREE.Vector3(h(1), h(2), h(3)).multiplyScalar(0.19)).normalize();
      kd.items.push({ i, at, size: kd.k * (0.85 + hash(i, 4, 1) * 0.5) });
    }
    kd.m = new THREE.InstancedMesh(kd.g, live(std({ roughness: 0.55 }), u, {}), kd.items.length); kd.m.frustumCulled = false; kd.m.receiveShadow = true; group.add(kd.m);
    kd.items.forEach((it, k) => kd.m.setColorAt(k, colors[(it.i * 3 + kd.every * 2) % colors.length]));
  }
  const bloomK = new Float32Array(n);
  const spreadOut = () => {
    for (const kd of kinds) {
      kd.items.forEach((it, k) => {
        o.position.copy(it.at).multiplyScalar(p.R - 0.03); o.quaternion.setFromUnitVectors(UP, it.at).multiply(Q2.setFromAxisAngle(UP, k));
        o.scale.setScalar(it.size * bloomK[it.i] * (0.45 + 0.55 * duck(o.position, u))); o.updateMatrix(); kd.m.setMatrixAt(k, o.matrix);
      });
      kd.m.instanceMatrix.needsUpdate = true;
    }
  };
  // 庭の道具: 花の門、大きなじょうろ、柵、植え込み
  const yard = decor(p.R);
  spread(11, 1.2).forEach((d, i) => yard.add([...[-0.45, 0.45].map((x) => tint(move(cylG(0.035, 0.045, 0.8, 5), x, 0.4, 0), '#f0e0c0')), tint(move(torusG(0.45, 0.035, 4, 14, Math.PI), 0, 0.8, 0), '#f0e0c0'), ...[...Array(9).keys()].map((k) => tint(move(ballG(0.085, 6, 4), Math.cos(k / 8 * Math.PI) * 0.45, 0.8 + Math.sin(k / 8 * Math.PI) * 0.45, (k % 2) * 0.05), k % 2 ? '#4a9a3a' : ['#ff6a8a', '#ffd23d', '#c07aff'][i % 3]))], d, i * 1.3, 1.25));
  spread(3, 4.1).forEach((d, i) => yard.add([tint(move(cylG(0.28, 0.3, 0.5, 14), 0, 0.3, 0), ['#38a8c8', '#e8604a', '#f0b030'][i]), tint(move(torusG(0.22, 0.035, 5, 16, Math.PI), 0, 0.55, 0), '#e8e0d0'), tint(move(cylG(0.04, 0.07, 0.65, 6), 0.45, 0.45, 0, 0, 0, -0.9), ['#38a8c8', '#e8604a', '#f0b030'][i]), tint(move(cylG(0.12, 0.05, 0.1, 10), 0.72, 0.66, 0, 0, 0, -0.9), '#e8e0d0')], d, i * 2, 1.4));
  spread(26, 2.4).forEach((d, i) => yard.add([...[-0.24, -0.08, 0.08, 0.24].map((x) => tint(move(boxG(0.055, 0.28, 0.03), x, 0.14, 0), '#fff0d8')), tint(move(boxG(0.62, 0.04, 0.02), 0, 0.19, 0), '#e8d0a8')], d, i * 2.3));
  spread(120, 5.6).forEach((d, i) => yard.add([tint(move(ballG(0.17, 6, 4), 0, 0.1, 0, 0, i, 0, 1, 0.8, 1), '#4a8a32', 0.4), tint(move(ballG(0.11, 6, 4), 0.14, 0.14, 0.04), '#6aa83c', 0.4), ...[0, 1, 2].map((k) => tint(move(ballG(0.035, 4, 3), Math.cos(k * 2.1) * 0.13, 0.25, Math.sin(k * 2.1) * 0.13), ['#ffe0f0', '#fff4a0'][i % 2]))], d, i));
  group.add(yard.mesh(live(std(), u, { duck: true })));
  // 蝶と綿毛
  const wingS = new THREE.Shape(); wingS.moveTo(0, 0); wingS.bezierCurveTo(0.08, 0.2, 0.28, 0.2, 0.22, 0.03); wingS.bezierCurveTo(0.2, -0.02, 0.2, -0.16, 0.08, -0.13); wingS.lineTo(0, 0);
  const wingG = new THREE.ShapeGeometry(wingS, 4).rotateX(-Math.PI / 2), BF = 18, wings = inst(wingG, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), BF * 2), fluffs = inst(ballG(0.028, 5, 3), glowMat('#fff8e8', 0.9), 90);
  for (let i = 0; i < BF * 2; i++) wings.setColorAt(i, colors[(i >> 1) % colors.length]);
  group.add(wings, fluffs);
  const homes = spread(BF, 0.9).map((d) => V3(d)), seeds = spread(90, 3.7).map((d) => V3(d)), m2 = new THREE.Matrix4();
  return (t, w, s) => {
    for (let i = 0; i < n; i++) {
      const f = L.FLOWERS[i];
      if (s.done[1] < 0 && s.bloom[i] < 0) { if (when[i] >= 0) { when[i] = scale[i] = -1; put(i, 0); } }
      else if (when[i] < 0) when[i] = s.bloom[i] >= 0 ? s.bloom[i] : s.done[1] + 0.1 + (1 - (f[0] + f[1] + f[2]) / 1.8) * 0.8;
    }
    for (let i = 0; i < n; i++) if (when[i] >= 0 && s.t >= when[i] && scale[i] < 0) {
      scale[i] = 0; grow.push(i);
      // 回りの 6 個分も薄く緑にする
      const f = L.FLOWERS[i];
      turf(i, 1);
      for (let j = 0; j < n; j++) if (when[j] < 0 && f[0] * L.FLOWERS[j][0] + f[1] * L.FLOWERS[j][1] + f[2] * L.FLOWERS[j][2] > 0.965) turf(j, 0.45);
      paint[0].needsUpdate = paint[1].needsUpdate = true;
    }
    for (let q = grow.length - 1; q >= 0; q--) { const i = grow[q], a = s.t - when[i]; bloomK[i] = smooth(0.15, 0.8, a); put(i, 1.6 * (smooth(0, 0.45, a) + Math.sin(Math.min(1, a / 0.8) * Math.PI) * 0.35)); if (a > 0.9) grow.splice(q, 1); }
    for (let i = 0; i < n; i++) if (when[i] < 0) bloomK[i] = 0;
    spreadOut();
    homes.forEach((h, i) => {
      const a = t * (0.5 + (i % 5) * 0.11) + i * 2, at = o.position.copy(h).multiplyScalar(p.R + 0.55 + Math.sin(t * 1.7 + i) * 0.25);
      at.x += Math.cos(a) * 0.5; at.z += Math.sin(a) * 0.5;
      const flap = Math.sin(t * 14 + i) * 0.9, size = 1.1 * duck(at, u);
      o.quaternion.setFromUnitVectors(UP, h).multiply(Q2.setFromAxisAngle(UP, -a)); o.scale.setScalar(size); o.updateMatrix();
      wings.setMatrixAt(i * 2, m2.makeRotationZ(flap).premultiply(o.matrix));
      wings.setMatrixAt(i * 2 + 1, m2.makeRotationZ(Math.PI - flap).premultiply(o.matrix));
    });
    seeds.forEach((d, i) => { const h = (t * 0.22 + i * 0.137) % 1; o.position.copy(d).multiplyScalar(p.R + 0.2 + h * 2.6); o.position.x += Math.sin(t + i) * 0.25; o.quaternion.identity(); o.scale.setScalar(Math.sin(h * Math.PI) * duck(o.position, u)); o.updateMatrix(); fluffs.setMatrixAt(i, o.matrix); });
    wings.instanceMatrix.needsUpdate = fluffs.instanceMatrix.needsUpdate = true;
  };
}

function rainPlanet(L, p, group, sky, u) {
  const deep = lin('#2b2f86'), mid = lin('#4a58c0'), foam = lin('#9ab8ff'), sand = lin('#7a68b0');
  group.add(globe(p.R, (col, x, y, z) => {
    const n = noise(x * 3.5 + 2, y * 3.5, z * 3.5), rip = Math.sin(noise(x * 2, y * 2, z * 2) * 60);
    col.copy(deep).lerp(mid, smooth(0.35, 0.7, n));
    if (rip > 0.86) col.lerp(foam, 0.35);
    if (n > 0.66) col.copy(sand).lerp(mid, smooth(0.72, 0.66, n));
  }, { rough: 0.22, bump: 1.4 }));
  const solid = [], lit = [], r = rng(8);
  L.ROCKS.forEach((o, i) => {
    solid.push(...plant([tint(move(ballG(0.34, 8, 6), 0, 0.14, 0, 0, i, 0, 1, 0.9, 1), '#8a86b8', 0.3), tint(move(ballG(0.2, 7, 5), 0.2, 0.34, 0.05), '#a8a0cc', 0.3), tint(move(cylG(0.012, 0.016, 0.7, 5), -0.05, 0.65, 0), '#4a3a60'), tint(move(coneG(0.42, 0.22, 8), -0.05, 1.02, 0, Math.PI), ['#ffd23d', '#ff6a8a', '#38c3b4', '#ff9a3a'][i])], o.d, p.R));
  });
  spread(46, 2.7).forEach((d, i) => {
    const h = 0.25 + r() * 0.4;
    solid.push(...plant([tint(move(cylG(0.012, 0.018, h, 5), 0, h / 2, 0), '#2f8a8a')], d, p.R, i));
    lit.push(...plant([tint(move(ballG(0.045 + r() * 0.03, 6, 5), 0, h + 0.03, 0), ['#8ff0ff', '#c8a0ff', '#a0ffd8'][i % 3])], d, p.R, i));
  });
  group.add(mesh(solid, std({ roughness: 0.4 })), mesh(lit, glowMat('#7ad8ff', 1.6), false));
  // 水たまりと、鳴らした後に立つ水の柱
  const pools = L.PUDDLES.map((d) => {
    const g = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: lin('#123a8a'), roughness: 0.05, metalness: 0.4, emissive: lin('#3ac8ff'), emissiveIntensity: 0.15, polygonOffset: true, polygonOffsetFactor: -3 }));
    disc.position.y = 0.022;
    const ring = fx(new THREE.Mesh(torusG(0.74, 0.03, 6, 40).rotateX(Math.PI / 2), glowMat('#8ff0ff', 1.2))); ring.position.y = 0.04;
    const col = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.5, 2.4, 20, 1, true).translate(0, 1.2, 0), addMat('#60b8ff', 0.22)));
    g.add(disc, ring, col); group.add(place(g, d, p.R));
    return { disc, ring, col };
  });
  // 空へ昇る雨
  const N = 420, rain = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.018, 0.42, 4), addMat('#9fd8ff', 0.75), N), drops = spread(N, 5.1).map((d) => ({ d: V3(d), q: new THREE.Quaternion().setFromUnitVectors(UP, V3(d)), h: r() * 5, v: 1.3 + r() * 1.6 }));
  fx(rain); rain.frustumCulled = false; group.add(rain);
  const o = new THREE.Object3D();
  // 水たまりの波紋
  const rings = inst(new THREE.TorusGeometry(0.3, 0.012, 3, 24).rotateX(Math.PI / 2), addMat('#b8dcff', 0.8), 90), spots = spread(45, 0.8).map((d) => V3(d));
  // 上へのぼる傘と、水の玉に乗った小舟
  const hues = ['#ffd23d', '#ff6a8a', '#38c3b4', '#ff9a3a', '#c07aff', '#f4f4ff'];
  const brolly = mergeGeometries([tint(move(coneG(0.42, 0.24, 8), 0, 0.42, 0), '#ffffff'), tint(move(torusG(0.4, 0.018, 3, 8), 0, 0.31, 0, Math.PI / 2), '#ffffff'), tint(move(cylG(0.012, 0.012, 0.6, 4), 0, 0.12, 0), '#605070'), tint(move(torusG(0.07, 0.014, 4, 10, Math.PI), 0.07, -0.18, 0, 0, 0, Math.PI), '#605070')]);
  const boat = mergeGeometries([tint(move(cylG(0.34, 0.12, 0.17, 4), 0, 0, 0, 0, 0, 0, 1.25, 1, 0.6), '#fffaf0'), tint(move(coneG(0.2, 0.4, 4), 0, 0.26, 0, 0, 0, 0, 1, 1, 0.15), '#ffffff'), tint(move(ballG(0.19, 8, 5), 0, -0.14, 0, 0, 0, 0, 1.4, 0.45, 1), '#70b8ff')]);
  const UM = 22, BO = 12, um = inst(brolly, std({ emissive: lin('#30305a'), side: THREE.DoubleSide }), UM), bo = inst(boat, std({ emissive: lin('#404880') }), BO);
  for (let i = 0; i < UM; i++) um.setColorAt(i, lin(hues[i % 6]));
  for (let i = 0; i < BO; i++) bo.setColorAt(i, lin(hues[(i + 3) % 6]));
  const ums = spread(UM, 1.4).map((d) => V3(d)), bos = spread(BO, 4.4).map((d) => V3(d));
  group.add(rings, um, bo);
  // 浜の飾り: 葦と桟橋と、立てかけた傘
  const shore = decor(p.R);
  spread(70, 4.9).forEach((d, i) => shore.add([0, 1, 2].flatMap((k) => [tint(move(cylG(0.008, 0.012, 0.34 + k * 0.1, 3), (k - 1) * 0.07, 0.17 + k * 0.05, 0, 0, 0, (1 - k) * 0.2), '#4ab0a0'), tint(move(ballG(0.025, 4, 4), (k - 1) * 0.1, 0.36 + k * 0.1, 0, 0, 0, 0, 1, 2.6, 1), '#d8a0e8')]), d, i));
  spread(10, 2.2).forEach((d, i) => shore.add([tint(move(cylG(0.014, 0.018, 0.9, 4), 0, 0.45, 0), '#4a3a60'), tint(move(coneG(0.5, 0.26, 8), 0, 0.98, 0), hues[i % 5]), tint(move(ballG(0.035, 5, 3), 0, 1.13, 0), '#fff4d0')], d, i, 0.85));
  spread(12, 0.2).forEach((d, i) => shore.add([...[-0.3, -0.1, 0.1, 0.3].map((x) => tint(move(boxG(0.17, 0.05, 0.34), x, 0.2, 0), '#b890c8', 0.15)), ...[-0.34, 0.34].flatMap((x) => [-0.14, 0.14].map((z) => tint(move(cylG(0.03, 0.03, 0.34, 5), x, 0.15, z), '#6a4a80')))], d, i * 1.8));
  group.add(shore.mesh(live(std({ emissive: lin('#181830') }), u, { duck: true })));
  return (t, w, s) => {
    for (let i = 0; i < 90; i++) { const d = spots[i % 45], h = (t * 0.6 + (i / 90) * 7 + (i % 45) * 0.31) % 1; o.position.copy(d).multiplyScalar(p.R + 0.025); o.quaternion.setFromUnitVectors(UP, d); o.scale.setScalar((0.25 + h * 1.3) * Math.min(1, (1 - h) * 2.5)); o.updateMatrix(); rings.setMatrixAt(i, o.matrix); }
    const rise = (m, list, speed, size) => {
      list.forEach((d, i) => {
        const h = (t * speed * (0.8 + (i % 4) * 0.15) + i * 0.29) % 1; o.position.copy(d).multiplyScalar(p.R + 0.35 + h * 3); o.position.x += Math.sin(t * 1.3 + i) * 0.2;
        o.quaternion.setFromUnitVectors(UP, d).multiply(Q2.setFromAxisAngle(UP, t * 0.5 + i));
        o.scale.setScalar(size * Math.min(1, h * 5, (1 - h) * 5) * duck(o.position, u)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    };
    rise(um, ums, 0.09, 1.25); rise(bo, bos, 0.07, 1.2);
    rings.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < N; i++) { const q = drops[i], h = (q.h + t * q.v) % 5; o.position.copy(q.d).multiplyScalar(p.R + h + 0.2); o.quaternion.copy(q.q); o.scale.set(1, 0.4 + h * 0.3, 1); o.scale.multiplyScalar(h > 4 ? 5 - h : 1); o.updateMatrix(); rain.setMatrixAt(i, o.matrix); }
    rain.instanceMatrix.needsUpdate = true;
    pools.forEach((q, i) => {
      const a = s.puddle[i] < 0 ? -1 : s.t - s.puddle[i];
      q.col.visible = a >= 0; q.col.scale.set(1 + Math.sin(t * 8 + i) * 0.08, smooth(0, 0.6, a) * (s.done[2] < 0 ? 1 : 2.4), 1);
      q.disc.material.emissiveIntensity = a < 0 ? 0.12 + 0.1 * Math.sin(t * 3 + i) : 1.4;
      q.ring.scale.setScalar(a < 0 ? 1 + 0.06 * Math.sin(t * 4 + i) : 1 + (a % 1.2) * 0.5);
    });
  };
}

// 封筒 1 通(平らに置いた向き)
function envelopeG(w, h, color, seal) {
  const list = [tint(boxG(w, 0.035, h), color, 0.05)];
  for (const s of [-1, 1]) list.push(tint(move(boxG(Math.hypot(w / 2, h / 2), 0.008, 0.016), s * w / 4, 0.022, -h / 4, 0, s * Math.atan2(h / 2, w / 2), 0), '#a89878'));
  list.push(tint(move(cylG(h * 0.14, h * 0.14, 0.02, 10), 0, 0.028, 0), seal));
  return mergeGeometries(list);
}

function letterPlanet(L, p, group, sky, u) {
  const paper = lin('#f1e6cc'), shadeC = lin('#d8c49a'), ink = lin('#8a86a8'), red = lin('#d86a5a');
  group.add(globe(p.R, (col, x, y, z) => {
    const n = noise(x * 3, y * 3 + 4, z * 3);
    col.copy(paper).lerp(shadeC, smooth(0.35, 0.75, n));
    const lat = Math.asin(clamp(y, -1, 1)) * 13;
    if (Math.abs(lat - Math.round(lat)) < 0.05 && Math.abs(y) < 0.9) col.lerp(ink, 0.55);
    if (Math.abs(x * 0.8 + z * 0.6 - 0.35) < 0.012) col.lerp(red, 0.7);
  }, { bump: 0.8 }));
  const solid = [], r = rng(12), cols = ['#fffaf0', '#f4e0b8', '#d8e8f8', '#f8d8d0', '#e8f0d0'];
  spread(240, 3.3).forEach((d, i) => solid.push(...plant([move(envelopeG(0.3 + r() * 0.18, 0.2 + r() * 0.1, cols[i % 5], ['#b8402a', '#3a6ab0', '#3a8a5a'][i % 3]), 0, 0.035 + r() * 0.02, 0, (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3)], d, p.R, r() * 6)));
  // インクびん、羽根ペン、切手の束
  spread(6, 0.4).forEach((d, i) => {
    if (i % 2) solid.push(...plant([tint(move(cylG(0.2, 0.22, 0.3, 14), 0, 0.15, 0), '#2a3a8a'), tint(move(cylG(0.09, 0.09, 0.1, 10), 0, 0.34, 0), '#c8a048'), tint(move(coneG(0.11, 0.9, 6), 0.1, 0.74, 0, 0, 0, -0.35, 1, 1, 0.25), '#fff4f0'), tint(move(cylG(0.008, 0.008, 1, 4), 0.09, 0.7, 0, 0, 0, -0.35), '#c09870')], d, p.R));
    else for (let k = 0; k < 4; k++) solid.push(...plant([tint(move(boxG(0.3, 0.05, 0.36), 0, 0.03 + k * 0.05, 0, 0, k * 0.3), ['#e86a5a', '#5a9ae0', '#f0c040', '#6ac080'][(k + i) % 4])], d, p.R));
  });
  group.add(mesh(solid, std({ roughness: 0.75 })));
  // 手紙の丘、大きな切手、郵便受けの列、明かりのともる宛名、紙飛行機
  const town = decor(p.R), glow = decor(p.R), env = (w, i) => envelopeG(w, w * 0.66, cols[i % 5], ['#d8402a', '#3a6ab0', '#3a8a5a'][i % 3]);
  spread(15, 1.7).forEach((d, i) => {
    const list = [tint(move(coneG(0.52, 0.56, 9), 0, 0.24, 0), '#e8d8b0', 0.2)];
    for (let k = 0; k < 44; k++) { const f = k / 44, a = k * 2.4, rr = 0.56 * (1 - f) + 0.02; list.push(move(env(0.26 + r() * 0.08, k + i), Math.cos(a) * rr, f * 0.55 + 0.03, Math.sin(a) * rr, Math.sin(a) * 0.65, -a, -Math.cos(a) * 0.65)); }
    list.push(move(env(0.3, i + 1), 0, 0.65, 0, 1.2, i, 0.2));
    town.add(list, d, i, 1.15 + r() * 0.45);
  });
  const face = ['#e8604a', '#4a8ad0', '#48a870', '#e8a830', '#9a68c0'];
  spread(12, 3.9).forEach((d, i) => {
    const list = [tint(move(cylG(0.025, 0.03, 0.3, 5), 0, 0.15, 0), '#8a6a50'), tint(move(boxG(0.62, 0.76, 0.05), 0, 0.66, 0), '#fffdf6', 0), ...[1, -1].flatMap((z) => [tint(move(boxG(0.48, 0.62, 0.012), 0, 0.66, z * 0.03), face[i % 5], 0.06), tint(move(ballG(0.11, 8, 6), 0.07, 0.75, z * 0.036, 0, 0, 0, 1, 1, 0.12), '#ffe8a0'), tint(move(coneG(0.24, 0.24, 3), -0.06, 0.52, z * 0.04, 0, 0, 0, 1, 1, 0.1), '#2a5a48')])];
    for (let k = 0; k < 7; k++) list.push(...[1.04, 0.28].map((y) => tint(move(cylG(0.028, 0.028, 0.07, 6), -0.27 + k * 0.09, y, 0, Math.PI / 2), '#8a7a68')));
    town.add(list, d, i * 1.7, 1.15);
  });
  const track = ring([0.7, 0.45, 0.55]), v = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let i = 0; i < 40; i++) for (const side of [-1, 1]) {
    const at = track(i / 40 * TAU, v).addScaledVector(V3([0.7, 0.45, 0.55]).normalize(), side * 0.14).normalize().toArray(), c = face[(i + (side > 0 ? 2 : 0)) % 5];
    town.add([tint(move(boxG(0.045, 0.3, 0.045), 0, 0.15, 0), '#6a4a38'), tint(move(boxG(0.2, 0.15, 0.25), 0, 0.37, 0), c), tint(move(cylG(0.1, 0.1, 0.25, 10, 1), 0, 0.445, 0, Math.PI / 2), c), tint(move(boxG(0.015, 0.12, 0.07), 0.112, 0.48, -0.05), '#ffe060'), tint(move(boxG(0.1, 0.025, 0.01), 0, 0.41, 0.128), '#3a2020')], at, side > 0 ? 0.4 : 3.5, 1.15);
  }
  spread(22, 5.3).forEach((d, i) => {
    town.add([tint(move(cylG(0.018, 0.022, 0.5, 5), 0, 0.25, 0), '#4a3050')], d, i);
    glow.add([move(envelopeG(0.42, 0.29, '#ffffff', '#e8502a'), 0, 0.64, 0, Math.PI / 2)], d, i * 2.2);
  });
  spread(18, 0.6).forEach((d, i) => {
    const tri = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); g.computeVertexNormals(); return tint(g, ['#ffffff', '#ffd0c8', '#c8e0ff'][i % 3]); };
    town.add([tri([0, 0.42, 0.42], [-0.34, 0.46, -0.26], [0, 0.42, -0.2]), tri([0, 0.42, 0.42], [0, 0.42, -0.2], [0.34, 0.46, -0.26]), tri([0, 0.42, 0.42], [0, 0.24, -0.22], [0, 0.42, -0.2])], d, i * 1.3);
  });
  group.add(town.mesh(live(std({ roughness: 0.7, side: THREE.DoubleSide }), u, { duck: true })));
  group.add(glow.mesh(live(std({ emissive: lin('#ffb050'), emissiveIntensity: 1.5 }), u, { duck: true })));
  // 当たると舞う手紙の山
  const PER = 9, piles = new THREE.InstancedMesh(envelopeG(0.34, 0.23, '#ffffff', '#b8402a'), std({ roughness: 0.7 }), L.PILES.length * PER), o = new THREE.Object3D(), bits = [];
  L.PILES.forEach((d, i) => { const q = new THREE.Quaternion().setFromUnitVectors(UP, V3(d)); for (let k = 0; k < PER; k++) { piles.setColorAt(i * PER + k, lin(cols[(i + k) % 5])); bits.push({ i, q, x: (r() - 0.5) * 0.55, y: 0.04 + k * 0.035, z: (r() - 0.5) * 0.55, a: r() * 6, v: [(r() - 0.5) * 2.2, 1.4 + r() * 2, (r() - 0.5) * 2.2] }); } });
  piles.castShadow = piles.receiveShadow = true; piles.frustumCulled = false; group.add(piles);
  // 赤いポスト
  const post = mesh([tint(move(cylG(0.3, 0.3, 0.8, 18), 0, 0.5, 0), '#d8342a'), tint(move(ballG(0.31, 18, 9), 0, 0.9, 0, 0, 0, 0, 1, 0.6, 1), '#d8342a'), tint(move(cylG(0.36, 0.36, 0.07, 18), 0, 0.89, 0), '#a8201a'), tint(move(cylG(0.34, 0.36, 0.12, 18), 0, 0.06, 0), '#38282a'), tint(move(boxG(0.3, 0.06, 0.06), 0, 0.72, 0.29), '#2a1010'), tint(move(boxG(0.3, 0.2, 0.04), 0, 0.48, 0.29), '#fff4d8')], std({ roughness: 0.3, metalness: 0.2 }));
  group.add(place(post, L.POST, p.R - 0.02, 1.2));
  const red1 = new THREE.Mesh(envelopeG(0.62, 0.42, '#fffaf0', '#e8202a'), std({ emissive: lin('#ff7a60'), emissiveIntensity: 0.35 }));
  const holder = new THREE.Group(); holder.add(red1); group.add(place(holder, L.RED, p.R + 0.05));
  return (t, w, s) => {
    bits.forEach((b, j) => {
      const a = s.t - s.kick[b.i], fly = a < 1.1, h = fly ? Math.max(0, Math.sin(a / 1.1 * Math.PI)) : 0;
      o.position.set(b.x + b.v[0] * h * 0.5, b.y + b.v[1] * h * 0.8, b.z + b.v[2] * h * 0.5).applyQuaternion(b.q).addScaledVector(V3(L.PILES[b.i]), p.R);
      o.quaternion.copy(b.q).multiply(Q2.setFromEuler(new THREE.Euler(h * 3 + (j % 3) * 0.08, b.a + h * 4, h * 2)));
      o.updateMatrix(); piles.setMatrixAt(j, o.matrix);
    });
    piles.instanceMatrix.needsUpdate = true;
    red1.visible = !s.letter; red1.position.y = 0.45 + Math.sin(t * 3) * 0.12; red1.rotation.set(0.5, t * 1.2, 0);
  };
}

function bandPlanet(L, p, group, sky, u) {
  const wood = ['#c8803a', '#b86c30', '#d89448', '#a85e2c'].map((c) => lin(c)), gap = lin('#5a2a18'), gold = lin('#f0c050'), velvet = lin('#8a1c3a');
  group.add(globe(p.R, (col, x, y, z) => {
    const u = (Math.atan2(z, x) / TAU + 0.5) * 44, k = Math.floor(u), v = Math.asin(clamp(y, -1, 1)) * 3 + hash(k, 1, 1) * 2;
    col.copy(wood[k % 4]);
    if (u - k < 0.07 || v - Math.floor(v) < 0.035) col.copy(gap);
    if (y < -0.45) col.copy(velvet).multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(u * 1.7)));
    if (Math.abs(y + 0.45) < 0.03 || Math.abs(y - 0.93) < 0.012) col.copy(gold);
  }, { rough: 0.35, bump: 0.6 }));
  const played = {};
  const make = {
    drum: () => [tint(move(cylG(0.5, 0.5, 0.55, 24), 0, 0.42, 0), '#d8342a'), tint(move(cylG(0.47, 0.47, 0.02, 24), 0, 0.71, 0), '#fff4dc'), ...[0.16, 0.69].map((y) => tint(move(torusG(0.5, 0.035, 8, 32), 0, y, 0, Math.PI / 2), '#f0c050')), ...Array.from({ length: 10 }, (_, i) => tint(move(cylG(0.012, 0.012, 0.56, 5), Math.cos(i / 10 * TAU) * 0.51, 0.43, Math.sin(i / 10 * TAU) * 0.51, 0, 0, i % 2 ? 0.3 : -0.3), '#fff0c0')), ...[-1, 1].map((k) => tint(move(cylG(0.02, 0.02, 0.6, 6), k * 0.14, 0.86, 0, 0, 0, k * 1.2), '#e8d0a0')), ...[-1, 1].map((k) => tint(move(ballG(0.05), k * 0.4, 0.96, 0), '#fff4dc'))],
    cello: () => [tint(move(ballG(0.38, 18, 12), 0, 0.5, 0, 0, 0, 0, 1, 1.05, 0.34), '#a84a20'), tint(move(ballG(0.28, 18, 12), 0, 0.93, 0, 0, 0, 0, 1, 1, 0.38), '#b85428'), tint(move(boxG(0.08, 0.75, 0.07), 0, 1.3, 0.05), '#3a2018'), tint(move(torusG(0.07, 0.035, 8, 16), 0, 1.72, 0.05), '#a84a20'), tint(move(boxG(0.13, 1.25, 0.012), 0, 0.85, 0.15), '#f4e4c0'), ...[-1, 1].map((k) => tint(move(torusG(0.09, 0.014, 5, 14, Math.PI), k * 0.17, 0.55, 0.13, 0, 0, k * Math.PI / 2), '#2a1008')), tint(move(cylG(0.015, 0.015, 0.24, 6), 0, 0.09, 0), '#c8c8d0')],
    harp: () => [tint(move(boxG(0.1, 1.45, 0.1), -0.38, 0.74, 0), '#f0c050'), tint(move(torusG(0.4, 0.05, 8, 24, Math.PI * 0.62), 0, 1.3, 0, 0, 0, 0.35), '#f0c050'), tint(move(boxG(0.14, 1.3, 0.14), 0.06, 0.62, 0, 0, 0, -0.68), '#d8a030'), tint(move(boxG(0.6, 0.12, 0.3), -0.2, 0.07, 0), '#a87820'), ...Array.from({ length: 8 }, (_, i) => tint(move(cylG(0.006, 0.006, 1.15 - i * 0.11, 4), -0.3 + i * 0.085, 0.83 + i * 0.05, 0), '#fff8e0')), tint(move(ballG(0.09), -0.38, 1.5, 0), '#ffe080')],
    horn: () => [tint(move(torusG(0.3, 0.075, 10, 32), 0, 0.62, 0), '#f4bc3a'), tint(move(torusG(0.19, 0.04, 8, 28), 0, 0.62, 0.03), '#e0a428'), tint(move(new THREE.CylinderGeometry(0.42, 0.08, 0.5, 24, 1, true), 0.34, 0.92, 0.02, 0, 0, -0.75), '#ffd060'), tint(move(torusG(0.42, 0.03, 8, 32), 0.51, 1.1, 0.02, Math.PI / 2, -0.75, 0), '#ffe080'), ...[-0.09, 0.03, 0.15].map((x) => tint(move(cylG(0.035, 0.035, 0.24, 8), x - 0.06, 0.66, 0.08), '#e8e8f0')), tint(move(cylG(0.04, 0.09, 0.32, 10), 0, 0.16, 0), '#8a5a30'), tint(move(cylG(0.26, 0.3, 0.06, 16), 0, 0.03, 0), '#8a5a30')],
    bell: () => [tint(move(boxG(0.07, 1.3, 0.07), -0.48, 0.65, 0), '#5a3420'), tint(move(boxG(0.07, 1.3, 0.07), 0.48, 0.65, 0), '#5a3420'), tint(move(boxG(1.1, 0.08, 0.1), 0, 1.3, 0), '#f0c050'), ...[-0.26, 0.02, 0.3].flatMap((x, i) => [tint(move(cylG(0.004, 0.004, 0.3 + i * 0.06, 4), x, 1.13 - i * 0.03, 0), '#ddd'), tint(move(new THREE.LatheGeometry([[0.001, 0.26], [0.07, 0.24], [0.1, 0.1], [0.17, 0]].map((a) => new THREE.Vector2(...a)), 16), x, 0.74 - i * 0.07, 0), ['#ffd860', '#d8e8ff', '#ffb050'][i])])],
    flute: () => [tint(move(cylG(0.055, 0.055, 1.25, 12), 0, 0.85, 0, 0, 0, 1.1), '#e4ecf8'), ...[-0.3, -0.12, 0.06, 0.24, 0.42].map((u) => tint(move(cylG(0.035, 0.035, 0.03, 10), -Math.sin(1.1) * u, 0.85 + Math.cos(1.1) * u + 0.05, 0.03), '#f0c050')), tint(move(cylG(0.03, 0.04, 0.82, 8), 0, 0.4, -0.07), '#4a3048'), tint(move(cylG(0.24, 0.28, 0.06, 16), 0, 0.03, -0.07), '#4a3048'), ...[[-0.35, 1.35], [0.15, 1.42], [0.45, 1.05]].map(([x, y]) => tint(move(ballG(0.06, 8, 6), x, y, 0), '#8ae0ff'))],
  };
  L.INSTR.forEach((q) => {
    const g = new THREE.Group(), mat = std({ metalness: 0.45, roughness: 0.28, side: THREE.DoubleSide }), body = mesh(make[q.id](), mat);
    const ring = fx(new THREE.Mesh(torusG(0.66, 0.035, 6, 48).rotateX(Math.PI / 2), glowMat('#ffd060', 0))); ring.position.y = 0.03;
    g.add(body, ring); group.add(place(g, q.d, p.R - 0.03, 1.05)); played[q.id] = { body, ring };
  });
  // 譜面台
  const stand = new THREE.Group();
  stand.add(mesh([tint(move(cylG(0.02, 0.02, 0.8, 8), 0, 0.4, 0), '#2a2030'), tint(move(cylG(0.24, 0.27, 0.05, 16), 0, 0.03, 0), '#2a2030'), tint(move(boxG(0.78, 0.54, 0.04), 0, 0.98, 0, -0.35), '#c8982a')], std({ metalness: 0.6, roughness: 0.3 })));
  const sheetM = new THREE.MeshStandardMaterial({ map: canvasTex(256, (g, s) => { g.fillStyle = '#fffaee'; g.fillRect(0, 0, s, s); g.strokeStyle = '#4a3a50'; g.fillStyle = '#2a1a30'; const r = rng(5); for (let k = 0; k < 4; k++) { for (let i = 0; i < 5; i++) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(14, 30 + k * 58 + i * 7); g.lineTo(242, 30 + k * 58 + i * 7); g.stroke(); } for (let x = 30; x < 236; x += 22) { const y = 30 + k * 58 + (r() * 8 | 0) * 3.5; g.beginPath(); g.ellipse(x, y, 6, 4.5, -0.4, 0, TAU); g.fill(); g.fillRect(x + 4, y - 22, 2, 22); } } }), emissive: lin('#ffe0a0'), emissiveIntensity: 0 });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.48), sheetM); sheet.position.set(0, 0.99, 0.035); sheet.rotation.x = -0.35; stand.add(sheet);
  group.add(place(stand, L.STAND, p.R - 0.02, 0.8));
  // 客席のように並ぶ明かりと旗
  const bulbs = [], solid = [], r = rng(3);
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, d = [Math.cos(a) * 0.9, -0.43, Math.sin(a) * 0.9]; const u = V3(d).normalize().toArray(); bulbs.push(...plant([tint(ballG(0.075, 8, 6), ['#ffd060', '#ff7aa0', '#8ae0ff'][i % 3])], u, p.R + 0.07)); }
  spread(70, 2.0).forEach((d, i) => solid.push(...plant([tint(move(cylG(0.09, 0.09, 0.012, 5), 0, 0.012, 0), ['#ffd060', '#ff7aa0', '#8ae0ff', '#fff4d8'][i % 4])], d, p.R, r() * 6)));
  const bulbM = std({ emissive: lin('#806040'), emissiveIntensity: 1 });
  group.add(mesh(bulbs, bulbM, false), mesh(solid, std({ metalness: 0.5, roughness: 0.3 }), false));
  // 鍵盤の帯: 玉の下の鍵は沈んで光る
  const AXES = [[0.15, 0.93, 0.34], [0.92, -0.1, -0.38]], NK = 76, keys = [], hue = new THREE.Color(), rest = lin('#fff6e4');
  const whites = inst(boxG(0.3, 0.09, 0.62), std({ roughness: 0.4, emissive: lin('#b0a490') }), NK * 2), blacks = [];
  AXES.forEach((axis, n) => {
    const track = ring(axis);
    for (let i = 0; i < NK; i++) {
      const q = new THREE.Quaternion(), d = track(i / NK * TAU, new THREE.Vector3(), q);
      keys.push({ d, q, hit: -9 }); whites.setColorAt(n * NK + i, rest);
      if (i % 7 !== 2 && i % 7 !== 6) {
        const b = track((i + 0.5) / NK * TAU, new THREE.Vector3()), side = V3(axis).normalize(), at = b.clone().multiplyScalar(p.R + 0.085).addScaledVector(side, 0.13);
        const g = boxG(0.17, 0.08, 0.34); g.applyMatrix4(new THREE.Matrix4().compose(at, q, S)); blacks.push(tint(g, '#2a1c38', 0));
      }
    }
  });
  group.add(whites, mesh(blacks, std({ roughness: 0.25, metalness: 0.3 }), false));
  // 表面から立ち上がる大らっぱ、太鼓の塔、弦のアーチ、音符の旗
  const hall = decor(p.R), brass = '#ffc848', onKeys = (d) => AXES.some((a) => Math.abs(V3(a).normalize().dot(V3(d))) < 0.12);
  const free = (i, seed, num) => spread(num, seed).filter((d) => !onKeys(d) && !near(d, L.INSTR.map((q) => q.d), 0.24));
  free(0, 1.9, 13).forEach((d, i) => hall.add([tint(move(cylG(0.06, 0.09, 0.55, 8), 0, 0.27, 0), brass), tint(move(torusG(0.2, 0.06, 6, 14, Math.PI), 0.2, 0.55, 0), brass), tint(move(new THREE.CylinderGeometry(0.5, 0.07, 0.75, 16, 1, true), 0.56, 0.86, 0, 0, 0, -0.62), brass, 0.12), tint(move(torusG(0.5, 0.045, 5, 18), 0.78, 1.16, 0, Math.PI / 2, -0.62, 0), '#fff0b0'), ...[0, 1, 2].map((k) => tint(move(cylG(0.035, 0.035, 0.22, 6), 0.1, 0.22 + k * 0.1, 0.11, Math.PI / 2), '#f0f0ff'))], d, i * 2.1, 0.9 + (i % 3) * 0.2));
  free(1, 4.6, 12).forEach((d, i) => hall.add([0, 1, 2].flatMap((k) => { const r2 = 0.42 - k * 0.1, y = 0.17 + k * 0.33, c = ['#e8403a', '#3a78d0', '#38a870', '#a850c0'][(i + k) % 4]; return [tint(move(cylG(r2, r2, 0.26, 14), 0, y, 0), c), tint(move(cylG(r2 * 0.95, r2 * 0.95, 0.02, 14), 0, y + 0.14, 0), '#fff4dc'), tint(move(torusG(r2, 0.028, 4, 16), 0, y + 0.13, 0, Math.PI / 2), brass), tint(move(torusG(r2, 0.028, 4, 16), 0, y - 0.13, 0, Math.PI / 2), brass)]; }), d, i, 0.95));
  free(2, 3.1, 11).forEach((d, i) => hall.add([tint(move(torusG(0.72, 0.05, 6, 24, Math.PI), 0, 0.1, 0, 0, 0, 0, 1, 1.4, 1), '#f0b840'), ...Array.from({ length: 9 }, (_, k) => { const x = -0.56 + k * 0.14, h = Math.sqrt(1 - (x / 0.72) ** 2) * 1.0; return tint(move(cylG(0.009, 0.009, h, 3), x, 0.1 + h / 2, 0), ['#fff8e0', '#a8f0ff', '#ffc0d8'][k % 3]); }), tint(move(boxG(1.5, 0.12, 0.2), 0, 0.08, 0), '#8a3a50')], d, i * 1.4, 1.1));
  free(3, 0.5, 34).forEach((d, i) => { const c = ['#ffd060', '#ff7aa0', '#8ae0ff', '#a8ff90'][i % 4]; hall.add([tint(move(cylG(0.018, 0.022, 0.6, 4), 0.11, 0.55, 0), c), tint(move(ballG(0.13, 8, 5), 0, 0.27, 0, 0, 0, 0.4, 1.1, 0.8, 0.6), c), tint(move(boxG(0.2, 0.07, 0.03), 0.2, 0.8, 0, 0, 0, -0.55), c), tint(move(cylG(0.008, 0.008, 0.25, 3), 0, 0.12, 0), '#c8a050')], d, i * 2.4, 0.8 + (i % 3) * 0.25); });
  group.add(hall.mesh(live(std({ metalness: 0.45, roughness: 0.3, side: THREE.DoubleSide, emissive: lin('#2a1408') }), u, { duck: true })));
  // 音符
  const note = mergeGeometries([move(ballG(0.09, 10, 7), 0, 0, 0, 0, 0, 0.4, 1, 0.75, 0.6), move(boxG(0.025, 0.34, 0.025), 0.075, 0.17, 0), move(boxG(0.14, 0.05, 0.025), 0.13, 0.33, 0, 0, 0, -0.5)]);
  const N = 8, notes = new THREE.InstancedMesh(note, glowMat('#ffffff', 2.2), L.INSTR.length * N), o = new THREE.Object3D();
  L.INSTR.forEach((q, i) => { for (let k = 0; k < N; k++) notes.setColorAt(i * N + k, lin(['#ffd060', '#ff7aa0', '#8ae0ff', '#a8ff90', '#d0a0ff', '#ffffff'][i])); });
  notes.material = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }); fx(notes); notes.frustumCulled = false; group.add(notes);
  return (t, w, s) => {
    L.INSTR.forEach((q, i) => {
      const a = s.sounding[i] < 0 ? -1 : s.t - s.sounding[i], beat = a < 0 ? 0 : Math.abs(Math.sin(t * 5.2 + i)) * 0.09 + Math.exp(-a * 4) * 0.3;
      played[q.id].body.scale.set(1 + beat * 0.5, 1 - beat * 0.4 + beat, 1 + beat * 0.5); played[q.id].body.rotation.z = a < 0 ? 0 : Math.sin(t * 2.6 + i) * 0.07;
      played[q.id].ring.material.emissiveIntensity = a < 0 ? 0.25 + 0.2 * Math.sin(t * 3 + i) : 1.3;
      const base = V3(q.d), side = new THREE.Vector3(base.z, 0, -base.x).normalize(), front = new THREE.Vector3().crossVectors(base, side);
      for (let k = 0; k < N; k++) {
        const u = (t * 0.45 + k / N + i * 0.13) % 1;
        o.position.copy(base).multiplyScalar(p.R + 1.1 + u * 2).addScaledVector(side, Math.sin(k * 2.4 + u * 5) * 0.5).addScaledVector(front, Math.cos(k * 1.7 + u * 4) * 0.5);
        o.quaternion.setFromUnitVectors(UP, base).multiply(Q2.setFromAxisAngle(UP, t + k)); o.scale.setScalar(a < 0 ? 0 : Math.sin(u * Math.PI) * 1.2); o.updateMatrix(); notes.setMatrixAt(i * N + k, o.matrix);
      }
    });
    notes.instanceMatrix.needsUpdate = true;
    u.uBeat.value = Math.min(1, s.playing / 6);
    const lit = s.delivered >= 0;
    keys.forEach((k, i) => {
      o.position.copy(k.d).multiplyScalar(p.R);
      if (o.position.distanceTo(u.uBall.value) < 0.62) { k.hit = t; k.hue = (i % NK) / NK * 3 % 1; }
      const glow = Math.max(0, 1 - (t - k.hit) / 0.9), wave = lit ? Math.max(0, Math.sin(i * 0.33 - t * 7)) ** 3 : 0;
      o.position.copy(k.d).multiplyScalar(p.R + 0.03 - (glow > 0.85 ? 0.05 : 0) + wave * 0.12); o.quaternion.copy(k.q); o.scale.setScalar(1); o.updateMatrix(); whites.setMatrixAt(i, o.matrix);
      hue.copy(rest); if (wave > 0.05) hue.lerp(B2.setHSL((i % NK) / NK * 3 % 1, 0.9, 0.55), wave); if (glow > 0) hue.lerp(B2.setHSL(k.hue, 1, 0.55), glow);
      whites.setColorAt(i, hue);
    });
    whites.instanceMatrix.needsUpdate = whites.instanceColor.needsUpdate = true;
    sheetM.emissiveIntensity = s.delivered < 0 ? 0 : 0.7 + 0.3 * Math.sin(t * 6); sheet.visible = s.delivered >= 0;
    bulbM.emissiveIntensity = 0.5 + s.playing * 0.35 + (s.delivered < 0 ? 0 : Math.sin(t * 10));
  };
}

// ---- 空 ----
// 星ごとに空の色を変える。玉を中心にした球に描くので、どの星でも地平の先まで色がある
const SKIES = [
  // 上, 下, もや, 雲の色, 星の濃さ, 太陽, 強さ, 環境光
  { top: '#3a8ad8', low: '#bfe4ff', neb: '#ffffff', star: 0, sun: '#fff2d8', pow: 3.1, env: 0.8 },
  { top: '#3f9ac8', low: '#ffe2b0', neb: '#ffd0e0', star: 0.05, sun: '#fff0cc', pow: 3, env: 0.75 },
  { top: '#0a0f3c', low: '#3a3a9a', neb: '#5ad0d0', star: 0.7, sun: '#b8ccff', pow: 2.4, env: 0.75 },
  { top: '#3a1c50', low: '#e8886a', neb: '#ffc080', star: 0.35, sun: '#ffd8a8', pow: 2.5, env: 0.7 },
  { top: '#12081e', low: '#4a1440', neb: '#e05080', star: 0.8, sun: '#ffd098', pow: 2.7, env: 0.65 },
  { top: '#02030f', low: '#14205a', neb: '#7060d0', star: 1, sun: '#c8d4ff', pow: 2.2, env: 0.7 },
];
// いちにちの星の 朝→昼→夕→夜
const DAY = [
  { top: '#5a78c8', low: '#ffc8a0', neb: '#ffe0d0', star: 0.1, sun: '#ffc890', pow: 2.6, env: 0.65 },
  SKIES[0],
  { top: '#4a3a8a', low: '#ff8a4a', neb: '#ffb060', star: 0.15, sun: '#ff9a50', pow: 2.6, env: 0.6 },
  { top: '#050a2c', low: '#2a3a7a', neb: '#6a80d0', star: 1, sun: '#90a8ff', pow: 1.5, env: 0.55 },
];

function skyDome() {
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, neb: { value: new THREE.Color() }, star: { value: 0 }, t: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,low,neb;uniform float star,t;
      float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){
        float y=smoothstep(-.95,-.15,d.y);
        vec3 c=mix(low,top,y);
        float a=n(d*5.+vec3(t*.012,0,0))*.55+n(d*11.)*.3+n(d*26.)*.15;
        c=mix(c,neb,smoothstep(.52,.8,a)*.42);
        c+=(n(d*3.+7.)-.5)*.06;
        vec3 q=d*70.,i=floor(q);float r=h(i);
        if(r>.93){float s=smoothstep(.34,.05,length(fract(q)-.5));c+=vec3(1.,.95,.85)*s*star*(.7+.6*sin(t*2.+r*400.))*(r>.99?2.2:1.);}
        q=d*190.;i=floor(q);if(h(i)>.965)c+=vec3(.7,.75,1.)*star*.5*smoothstep(.45,.1,length(fract(q)-.5));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = fx(new THREE.Mesh(new THREE.SphereGeometry(70, 48, 32), m)); o.renderOrder = -10; o.frustumCulled = false;
  return { o, u };
}

// 遠くの小さな星(これまでの星と次の星)
function mini(L, i) {
  const base = [['#5ab84a', '#3aa6c8'], ['#9a6238', '#58a83c'], ['#2b2f86', '#4a68d0'], ['#f1e6cc', '#c8b48a'], ['#c8803a', '#8a1c3a']][i].map((c) => lin(c)), g = new THREE.Group(), r = rng(i + 20);
  const ball = globe(1, (c, x, y, z) => c.copy(base[0]).lerp(base[1], smooth(0.42, 0.62, noise(x * 3 + i * 7, y * 3, z * 3))), { detail: 10 });
  const bits = [], lit = [];
  const put = (geos, d, k, size = 1, list = bits) => list.push(...plant(geos, d, 1, k, size));
  const box = (w, h, dp, y, col, x = 0, z = 0) => tint(move(boxG(w, h, dp), x, y, z), col);
  const cone = (rad, h, y, col, n = 4) => tint(move(coneG(rad, h, n), 0, y, 0), col);
  const rod = (rad, h, col) => tint(move(cylG(rad, rad, h, 5), 0, h / 2, 0), col);
  spread(58, i * 1.7).forEach((d, k) => {
    const size = 0.85 + r() * 0.45, pick = (list) => list[k % list.length];
    if (i === 0) { // 家と木
      if (k % 3) { put([box(0.17, 0.14, 0.15, 0.07, pick(['#fff1d8', '#f2b87a', '#a8d8f0'])), cone(0.15, 0.12, 0.2, pick(['#e2533b', '#3a68c0', '#8a4aa0']))], d, k, size); put([box(0.045, 0.05, 0.01, 0.08, '#ffd060', 0, 0.082)], d, k, size, lit); }
      else put([rod(0.02, 0.12, '#7a4a28'), cone(0.11, 0.26, 0.24, pick(['#2e8a4a', '#58b848']), 7)], d, k, size);
    } else if (i === 1) { // 大きな花
      const col = pick(['#ff5a7a', '#ffd23d', '#fff4f0', '#c070ff', '#ff8a40']), petals = [rod(0.018, 0.14, '#3a8a3a')];
      for (let j = 0; j < 6; j++) petals.push(tint(move(ballG(0.085, 7, 4), Math.cos(j) * 0.1, 0.16, Math.sin(j) * 0.1, 0, -j, 0, 1.3, 0.35, 0.9), col));
      petals.push(tint(move(ballG(0.055, 7, 5), 0, 0.18, 0), k % 5 === 1 ? '#e8502a' : '#ffc030'));
      put(petals, d, k, size * 1.15);
    } else if (i === 2) { // 傘と水たまり
      if (k % 3) put([rod(0.012, 0.3, '#e8e0ff'), cone(0.17, 0.09, 0.32, pick(['#ff6a8a', '#ffd23d', '#8ff0ff', '#c8a0ff']), 8)], d, k, size);
      else put([tint(move(new THREE.TorusGeometry(0.14, 0.016, 5, 16), 0, 0.02, 0, Math.PI / 2), '#a8e8ff')], d, k, size, lit);
    } else if (i === 3) { // 手紙と郵便受け
      if (k % 3) put([tint(move(envelopeG(0.34, 0.23, '#fffaf0', '#d8342a'), 0, 0.04 + (k % 2) * 0.05, 0, (k % 4) * 0.12), '#ffffff')], d, k, size);
      else put([rod(0.022, 0.18, '#6a4a3a'), box(0.15, 0.11, 0.2, 0.22, pick(['#d8342a', '#2a70b8', '#2e8a4a']))], d, k, size * 1.1);
    } else { // らっぱと太鼓
      if (k % 2) put([rod(0.018, 0.12, '#f0c050'), tint(move(cylG(0.15, 0.025, 0.2, 10, 1, true), 0, 0.2, 0, 0.5), '#ffd060')], d, k, size * 1.1);
      else put([tint(move(cylG(0.11, 0.11, 0.13, 12), 0, 0.07, 0), pick(['#c8303a', '#2a70b8', '#2e8a4a'])), tint(move(cylG(0.115, 0.115, 0.025, 12), 0, 0.14, 0), '#fff1d8')], d, k, size);
    }
  });
  if (i === 4) for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; bits.push(tint(move(boxG(0.13, 0.06, 0.34), Math.cos(a) * 1.04, -Math.sin(a) * 0.3, Math.sin(a) * 1, 0, -a, 0), k % 2 ? '#fff6e4' : '#3a2848', 0)); }
  g.add(ball, mesh(bits, std({ emissive: lin('#282430'), side: THREE.DoubleSide }), false));
  if (lit.length) g.add(mesh(lit, std({ emissive: lin(i === 0 ? '#ffc450' : '#60c8ff'), emissiveIntensity: 2.2 }), false));
  for (const o of g.children) { o.castShadow = o.receiveShadow = false; o.material.fog = false; }
  return g;
}

// 終わりの港: 宙に浮かぶ海と、灯台と帆の舟と岸の家。L.DOCK が桟橋の先
function makeHarbor(L) {
  const g = new THREE.Group(), D = L.DOCK; g.position.set(D[0], D[1], D[2]);
  // 画面の右と奥の向き(水平)
  const R = new THREE.Vector3(1, 0, -1).normalize(), F = new THREE.Vector3(-1, 0, -1).normalize();
  const at = (x, y, z) => [R.x * x + F.x * z, y, R.z * x + F.z * z], Y = Math.PI / 4;
  // 海は丸く盛り上がる。桟橋のある中心は平らで、縁ほど沈む
  const dip = (x, z) => 4.2 * (x * x + z * z) / 144;
  const put = (geo, x, y, z, turn = 0) => move(geo, ...at(x, y - dip(x, z), z), 0, Y + turn, 0);
  // 水面に寝かせる(local の x, z は画面の右と奥)
  const onSea = (o, x, z, lift, sx = 1, sz = 1) => {
    const [wx, , wz] = at(x, 0, z), q = 8.4 / 144;
    o.position.set(wx, -0.62 + lift - dip(x, z), wz);
    o.quaternion.setFromUnitVectors(UP, V3([wx * q, 1, wz * q]).normalize()).multiply(Q2.setFromAxisAngle(UP, Y));
    o.scale.set(sx, 1, sz); o.updateMatrix(); return o;
  };
  const sea = new THREE.Mesh(new THREE.RingGeometry(0.01, 12, 72, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.35, emissive: lin('#ffffff'), emissiveIntensity: 0.45, map: canvasTex(1024, (c, S) => {
    const r = rng(17), q = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); q.addColorStop(0, '#3a98c0'); q.addColorStop(0.45, '#1c4c94'); q.addColorStop(1, '#171048'); c.fillStyle = q; c.fillRect(0, 0, S, S);
    c.lineCap = 'round';
    for (let i = 0; i < 1100; i++) { const x = r() * S, y = r() * S, w = 8 + r() * 18; c.strokeStyle = ['rgba(150,230,255,.55)', 'rgba(20,20,80,.6)', 'rgba(255,190,220,.35)'][i % 3]; c.lineWidth = 2 + r() * 3; c.beginPath(); c.arc(x, y, w, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke(); }
  }) }));
  sea.material.emissiveMap = sea.material.map;
  for (let i = 0, P = sea.geometry.attributes.position; i < P.count; i++) P.setY(i, -dip(P.getX(i), P.getZ(i)));
  sea.geometry.computeVertexNormals();
  sea.position.y = -0.62; sea.receiveShadow = true; g.add(sea);
  const solid = [], lamps = [], r = rng(31);
  // 海の縁
  solid.push(tint(move(torusG(12, 0.22, 6, 96), 0, -4.86, 0, Math.PI / 2), '#f0c050'), tint(move(coneG(12, 5, 32), 0, -7.4, 0, Math.PI), '#2a1c4a', 0.3));
  // 桟橋
  for (let i = 0; i < 17; i++) solid.push(tint(put(boxG(2.6, 0.16, 0.36), 0, -0.1, -3.4 + i * 0.39), i % 2 ? '#c89068' : '#b07850', 0.12));
  solid.push(tint(move(cylG(1.7, 1.7, 0.2, 32), 0, -0.105, 0), '#8a2a4a'), tint(move(torusG(1.7, 0.08, 6, 48), 0, 0, 0, Math.PI / 2), '#f0c050'), tint(move(torusG(1.25, 0.035, 5, 48), 0, 0.012, 0, Math.PI / 2), '#f0c050'));
  for (let i = 0; i < 6; i++) for (const x of [-1.4, 1.4]) {
    const z = -3.4 + i * 1.25; if (Math.abs(z) < 1.5) continue;
    solid.push(tint(put(cylG(0.09, 0.1, 1, 8), x, -0.1, z), '#5a3a48')); lamps.push(tint(put(ballG(0.13, 8, 6), x, 0.52, z), '#ffffff'));
  }
  // 奥の町は 3 段。段ごとに 1 段ずつ高くなる
  const shine = [];
  const roof = ['#c84a3a', '#3a5ab0', '#7a3a80', '#2a8a7a'], wall = ['#f4d8b8', '#e89878', '#a8c0e8', '#e8d890', '#c8a0d0'];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 1.42 + (j % 2) * 0.3, z = 5.5 + j * 1.35 - x * x * 0.022;
    if (Math.abs(x) > 7.3 - j * 1.1) continue;
    const base = -dip(x, 5.5) * 0.55, top = base + j * 0.8, low = -dip(x, z) - 1;
    solid.push(tint(move(boxG(1.46, top - low, 1.4), ...at(x, (top + low) / 2, z), 0, Y, 0), ['#8a6488', '#9a7a98', '#a890a8'][j], 0.1), tint(move(boxG(1.5, 0.09, 1.46), ...at(x, top + 0.02, z), 0, Y, 0), '#d8b898'));
    for (const d of [-0.36, 0.34]) {
      const h = 0.45 + r() * 0.5, c = wall[(i + j + (d > 0)) % 5], hx = x + d;
      solid.push(tint(move(boxG(0.58, h, 0.55), ...at(hx, top + h / 2, z), 0, Y, 0), c), tint(move(cylG(0.001, 0.47, 0.38, 4), ...at(hx, top + h + 0.19, z), 0, Y + Math.PI / 4, 0), roof[(i * 3 + j + (d > 0)) % 4]));
      for (const dx of [-0.13, 0.13]) if (r() > 0.22) lamps.push(tint(move(boxG(0.13, 0.16, 0.03), ...at(hx + dx, top + 0.25, z - 0.29), 0, Y, 0), '#ffffff'));
    }
    if (j === 0) shine.push([x, z - 1.1, 1]);
  }
  for (const [x, z, k] of [[-4.6, 9.4, 1.5], [-1.2, 10.2, 2.1], [2.6, 9.8, 1.8], [5.4, 8.8, 1.2]]) {
    const low = -dip(x, z) * 0.55 + 0.4;
    solid.push(tint(move(ballG(1.5, 12, 8), ...at(x, low, z), 0, Y, 0, k, k * 0.9, 0.8), '#3a5a70', 0.25));
    for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.27, y = low + k * 1.3 * Math.sqrt(Math.max(0, 1 - u * u * 0.8)); solid.push(tint(move(coneG(0.17, 0.46, 6), ...at(x + u * k * 1.4, y, z - 0.3)), '#1f6a50', 0.3)); }
  }
  // 丘の上の鐘の塔
  solid.push(tint(move(boxG(0.55, 2.2, 0.55), ...at(-1.2, 2.9, 9.6), 0, Y, 0), '#f4e4c8'), tint(move(coneG(0.55, 0.8, 4), ...at(-1.2, 4.4, 9.6), 0, Y + Math.PI / 4, 0), '#c84a3a'));
  lamps.push(tint(move(boxG(0.24, 0.3, 0.05), ...at(-1.2, 3.6, 9.3), 0, Y, 0), '#ffffff'));
  // 灯台(高い岩の上)
  const LX = -6.4, LZ = 2.2, LY = -0.3, low = -dip(LX, LZ) - 0.9;
  for (let k = 0; k < 6; k++) solid.push(tint(move(cylG(0.62 - (k + 1) * 0.055, 0.62 - k * 0.055, 0.6, 16), ...at(LX, LY + 0.3 + k * 0.6, LZ)), k % 2 ? '#d8443a' : '#fff4e0', 0));
  solid.push(tint(move(cylG(0.95, 1.6, LY - low, 9), ...at(LX, (LY + low) / 2, LZ)), '#6a5a80', 0.3), tint(move(torusG(0.34, 0.05, 6, 20).rotateX(Math.PI / 2), ...at(LX, LY + 3.66, LZ)), '#3a2a40'), tint(move(coneG(0.44, 0.46, 12), ...at(LX, LY + 4.3, LZ)), '#d8443a'));
  lamps.push(tint(move(cylG(0.25, 0.25, 0.46, 12), ...at(LX, LY + 3.88, LZ)), '#ffffff'));
  shine.push([LX + 0.5, LZ - 1.5, 2.2]);
  // 手前の防波堤。まん中は舟の通り道
  for (let i = -15; i <= 15; i++) {
    if (Math.abs(i) < 3) continue;
    const x = i * 0.45, z = -7 + x * x * 0.045;
    solid.push(tint(put(boxG(0.6, 0.85, 0.7), x, -0.35, z, -i * 0.04), '#8a7a98', 0.3), tint(put(boxG(0.62, 0.1, 0.5), x, 0.12, z, -i * 0.04), '#d0b8a8', 0.15), tint(put(ballG(0.34, 6, 4), x + 0.1, -0.55, z - 0.45), '#5a4a70', 0.4));
  }
  for (const [x, c] of [[-1.35, '#d8443a'], [1.35, '#3aa870']]) {
    const z = -6.92; solid.push(tint(put(cylG(0.16, 0.24, 1, 8), x, 0.6, z), c), tint(put(coneG(0.24, 0.24, 8), x, 1.42, z), c));
    lamps.push(tint(put(ballG(0.15, 8, 6), x, 1.22, z), '#ffffff')); shine.push([x, z - 0.8, 0.8]);
  }
  // 白い波頭
  for (let i = 0; i < 110; i++) {
    const a = i * 2.39996, q = 3.2 + Math.sqrt((i + 0.5) / 110) * 8.3, x = Math.cos(a) * q, z = Math.sin(a) * q;
    if (z > 4.4 || (Math.abs(x) < 1.9 && z > -4.2)) continue;
    const k = 0.7 + r() * 0.8, c = torusG(0.3 * k, 0.045 * k, 3, 8, Math.PI).rotateX(-Math.PI / 2).scale(1, 1.4, 0.55);
    solid.push(tint(c.applyMatrix4(onSea(OBJ, x, z, 0.02).matrix), i % 3 ? '#8ad0f0' : '#e8f8ff'));
  }
  // 浮き玉と岩
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 4 + (i % 7) * 1.05, x = Math.cos(a) * q, z = Math.sin(a) * q * 0.7; if (Math.abs(x) < 2.2 || z > 5) continue; if (i % 3) lamps.push(tint(put(ballG(0.08, 6, 4), x, -0.56, z), '#ffffff')); else solid.push(tint(put(ballG(0.3 + (i % 4) * 0.1, 7, 5), x, -0.7, z), '#6a5a88', 0.4)); }
  // 小島と、水面に浮かぶ灯籠
  for (const [x, z, k] of [[7.4, -1.5, 1.2], [-7.6, -2.4, 1], [5.6, -5.6, 0.8], [-5, -6.4, 0.9], [8.6, 3.2, 0.9]]) {
    solid.push(tint(put(cylG(0.8 * k, 1.1 * k, 0.4, 9), x, -0.5, z), '#e0c088', 0.2), tint(put(ballG(0.45 * k, 8, 5), x + 0.2, -0.2, z), '#3a8a5a', 0.3), tint(put(cylG(0.06, 0.09, 1.1 * k, 5), x - 0.3, 0.2 * k, z), '#8a5a3a'));
    for (let j = 0; j < 6; j++) solid.push(tint(move(ballG(0.3 * k, 6, 4), ...at(x - 0.3 + Math.cos(j) * 0.28 * k, 0.75 * k - dip(x, z), z + Math.sin(j) * 0.28 * k), 0, j, 0, 1.3, 0.25, 0.5), '#58b860', 0.3));
  }
  for (let i = 0; i < 46; i++) { const a = i * 2.39, q = 2.6 + Math.sqrt(i / 46) * 7.5, x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > 5 || (Math.abs(x) < 1.8 && z > -4)) continue; solid.push(tint(put(cylG(0.14, 0.1, 0.04, 8), x, -0.58, z), '#5a3050')); lamps.push(tint(put(boxG(0.13, 0.17, 0.13), x, -0.47, z), ['#ffffff', '#ff9a70', '#ffd050'][i % 3])); if (i % 2) shine.push([x, z - 0.3, 0.45]); }
  g.add(mesh(solid, std()), mesh(lamps, glowMat('#ffc460', 1.9), false));
  // 帆の舟
  const tri = (pts, color) => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); t.computeVertexNormals(); return tint(t, color); };
  const boats = [[-3.9, 0.4, '#fff4e0', 1.25], [4.2, 1.6, '#ff9a80', 1.45], [3.4, -2.2, '#a8d8ff', 1], [-3.2, -3.1, '#ffe080', 0.85]].map(([x, z, sail, k], i) => {
    const b = mesh([tint(move(cylG(0.62, 0.34, 0.34, 4), 0, 0.02, 0, 0, Math.PI / 4, 0, 1.5, 1, 0.55), ['#a85a38', '#3a5a9a'][i % 2]), tint(move(cylG(0.025, 0.03, 1.8, 6), 0, 1, 0), '#5a3a30'), tri([0.05, 0.35, 0, 0.85, 0.35, 0, 0.05, 1.85, 0], sail), tri([-0.06, 0.4, 0, -0.6, 0.4, 0, -0.06, 1.5, 0], sail), tri([0, 1.9, 0, 0.3, 1.82, 0, 0, 1.72, 0], '#ff5a5a')], std({ side: THREE.DoubleSide, emissive: lin('#282030') }));
    b.position.set(...at(x, -0.5 - dip(x, z), z)); b.userData.y = b.position.y; shine.push([x, z - 0.6 * k, k]); b.rotation.y = Y + (i % 2 ? 2.8 : 0.3); b.scale.setScalar(k); g.add(b); return b;
  });
  // 灯台の光と、水面の映り
  const beam = fx(new THREE.Mesh(fade(new THREE.ConeGeometry(0.55, 7, 20, 8, true).rotateZ(Math.PI / 2).translate(4, 0, 0), '#ffe8a0', 'x', 0, 6.5), rayMat(0.2))); beam.position.set(...at(LX, LY + 3.88, LZ)); g.add(beam);
  const glints = inst(boxG(0.5, 0.01, 0.035), addMat('#ffd890', 0.55), 110), spots = Array.from({ length: 110 }, () => { const a = r() * TAU, q = 2.2 + Math.sqrt(r()) * 9; return [Math.cos(a) * q, Math.sin(a) * q]; });
  g.add(glints);
  // 灯の映り込み
  const bars = [];
  for (const [x, z, k] of shine) for (let i = 0; i < 6; i++) bars.push(boxG((0.46 - i * 0.05) * k, 0.008, 0.07).applyMatrix4(onSea(OBJ, x + Math.sin(i * 2.6 + x * 5) * 0.09 * k, z - i * 0.2 * Math.min(1.6, k), 0.04).matrix));
  g.add(fx(new THREE.Mesh(mergeGeometries(bars), addMat('#ffb050', 0.75))));
  // 岸の向こうの花火
  const sparks = inst(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), 5 * 40), hues = ['#ffd060', '#ff70a0', '#70e0ff', '#a0ff90', '#d0a0ff'];
  const rays = spread(40, 0.4).map((d) => V3(d));
  for (let i = 0; i < 200; i++) sparks.setColorAt(i, lin(hues[i / 40 | 0]));
  g.add(sparks);
  return { g, run(t) {
    for (let n = 0; n < 5; n++) {
      const u = (t * 0.45 + n * 0.21) % 1, c = at([-8, 7, -3.5, 9.5, 2.5][n], 2.4 + (n % 3), [3, 4, 6, 0, 5][n]);
      rays.forEach((d, k) => { OBJ.position.copy(d).multiplyScalar(Math.sqrt(u) * 1.8); OBJ.position.x += c[0]; OBJ.position.y += c[1] - u * u * 0.8; OBJ.position.z += c[2]; OBJ.quaternion.identity(); OBJ.scale.setScalar((1 - u) * (k % 2 ? 1.5 : 1)); OBJ.updateMatrix(); sparks.setMatrixAt(n * 40 + k, OBJ.matrix); });
    }
    sparks.instanceMatrix.needsUpdate = true;
    spots.forEach(([x, z], i) => { onSea(OBJ, x, z, 0.035, Math.max(0, Math.sin(t * 1.6 + i * 1.7))); glints.setMatrixAt(i, OBJ.matrix); });
    glints.instanceMatrix.needsUpdate = true;
    beam.rotation.y = t * 0.7;
    boats.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 1.5 + i * 2) * 0.05; b.rotation.z = Math.sin(t * 1.1 + i) * 0.05; });
  } };
}

const EMPTY = () => new THREE.Group();
export default {
  ground: -40, thick: 0.4, skirt: () => 0.45, dust: [0.06, 0.5, '#fff4d0'],
  floor: { main: ['#c89a6a', '#b88858'] }, trim: { color: '#f0c050', metalness: 1, roughness: 0.25 }, rail: { color: '#f0c050', roughness: 0.3 },
  mat: () => new THREE.MeshStandardMaterial({ vertexColors: true, map: canvasTex(512, (g, s) => { g.fillStyle = '#f0dcc0'; g.fillRect(0, 0, s, s); const r = rng(2); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(90,50,20,${0.05 + r() * 0.18})`; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = '#5a3a28'; g.fillRect(i * s / 8, 0, 3, s); g.fillRect(i * s / 8, r() * s, s / 8, 3); } }), roughness: 0.6 }),
  side: () => new THREE.MeshStandardMaterial({ color: lin('#6a4a5a'), roughness: 0.7, side: THREE.DoubleSide }),
  goal: () => EMPTY(),
  check: () => EMPTY(),
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0b1038'); q.addColorStop(1, '#6a5a9c'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  react(e, { burst, sound, world }) {
    const b = world.ball, at = { x: b.x, y: b.y - 0.1, z: b.z };
    if (e.type === 'ding' && e.skin?.startsWith('done')) { sound.play('ding', 8, e.skin); burst(at, 70, 4, ['#ffd23d', '#ff7aa0', '#8ae0ff', '#ffffff'], 2); return true; }
    if (e.type === 'sink' && e.skin === 'paper') { sound.play('sink', 2, 'paper'); burst(at, 8, 2, ['#fffaf0', '#d8c49a'], 2); return true; }
    if (e.type === 'ding' && e.skin?.startsWith('bud')) { sound.play('ding', 2, e.skin); burst(at, 6, 1.6, ['#ff9ad0', '#ffe080', '#ffffff'], 1.5); return true; }
    if (e.type === 'bump') { sound.play('bump', 3, e.skin); burst(at, 16, 2.5, ['#ffd060', '#ffffff'], 2); return true; }
    return false;
  },
  mood: (() => {
    const A = new THREE.Color(), B = new THREE.Color();
    const sky = { top: new THREE.Color(), low: new THREE.Color(), neb: new THREE.Color(), sun: new THREE.Color(), star: 0, pow: 3, env: 0.7 };
    const mix = (a, b, k) => { for (const n of ['top', 'low', 'neb', 'sun']) sky[n].copy(A.set(a[n])).lerp(B.set(b[n]), k); for (const n of ['star', 'pow', 'env']) sky[n] = a[n] + (b[n] - a[n]) * k; };
    return (t, w, { sun, rim, haze, bloom, scene, camera, dt }) => {
      const s = w.hoshi; if (!s) return;
      // 星にいる間は寄り、飛ぶときは引く
      const to = s.mode === 'roll' ? 20 : s.mode === 'fly' ? 31 : 34, fov = camera.fov + (to - camera.fov) * Math.min(1, (dt || 0.016) * 1.6);
      if (Math.abs(fov - camera.fov) > 0.005) { camera.fov = fov; camera.updateProjectionMatrix(); }
      ZOOM = Math.tan(camera.fov * Math.PI / 360) / Math.tan(Math.PI / 12);
      const day = (k) => { const u = k * 3, i = Math.min(2, Math.floor(u)); return [DAY[i], DAY[i + 1], smooth(0, 1, u - i)]; };
      const at = (i) => (i === 0 ? day(s.done[0] >= 0 ? 1 : s.day) : [SKIES[i], SKIES[i], 0]);
      if (s.mode === 'fly') {
        const [a, b, k] = at(s.at); mix(a, b, k);
        const to = s.at === 4 ? SKIES[5] : s.at === 0 ? DAY[0] : SKIES[s.at + 1], m = smooth(0.15, 0.85, s.m);
        for (const n of ['top', 'low', 'neb', 'sun']) sky[n].lerp(B.set(to[n]), m); for (const n of ['star', 'pow', 'env']) sky[n] += (to[n] - sky[n]) * m;
      } else if (s.mode === 'end') mix(SKIES[5], SKIES[5], 0);
      else mix(...at(s.at));
      DOME.u.top.value.copy(sky.top); DOME.u.low.value.copy(sky.low); DOME.u.neb.value.copy(sky.neb); DOME.u.star.value = sky.star; DOME.u.t.value = t;
      haze.color.copy(sky.low).lerp(sky.top, 0.35); haze.near = 9; haze.far = 40;
      sun.color.copy(sky.sun); sun.intensity = sky.pow; if (rim) { rim.color.copy(sky.neb); rim.intensity = 1.2; }
      if (scene) scene.environmentIntensity = sky.env;
      if (bloom) bloom.strength = 0.25 + sky.star * 0.3;
    };
  })(),
  build(kit) {
    const { group, anim, lv, world } = kit, L = world.stage;
    DOME = skyDome(); group.add(DOME.o);
    const planets = [dayPlanet, flowerPlanet, rainPlanet, letterPlanet, bandPlanet].map((f, i) => {
      // g は星と一緒に回る。air は回らない空の飾り
      const p = L.PLANETS[i], g = new THREE.Group(), air = new THREE.Group(), u = liveU(p.c); g.position.set(...p.c); group.add(g, air);
      const run = f(L, p, g, air, u);
      return { g, air, p, u, run };
    });
    // 目印の光の柱と、そこまでの点々
    const beam = fx(new THREE.Mesh(fade(new THREE.CylinderGeometry(0.02, 0.12, 1.5, 20, 6, true).translate(0, 0.75, 0), '#ffe080', 'y', 0, 1.5), rayMat(0.2)));
    const halo = fx(new THREE.Mesh(torusG(0.5, 0.04, 6, 36).rotateX(Math.PI / 2), glowMat('#ffd860', 1.5)));
    const dots = fx(new THREE.InstancedMesh(ballG(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff0a0', fog: false }), 7)); dots.frustumCulled = false;
    group.add(beam, halo, dots);
    // 拾った手紙
    const letter = new THREE.Mesh(envelopeG(0.42, 0.29, '#fffaf0', '#e8202a'), std({ emissive: lin('#ff9a80'), emissiveIntensity: 0.3 })); letter.castShadow = true; group.add(letter);
    // 乗り物
    const comet = new THREE.Group();
    const tail = (r, len, color, opacity) => fx(new THREE.Mesh(fade(new THREE.ConeGeometry(r, len, 20, 10, true).rotateX(-Math.PI / 2).translate(0, 0, -len / 2), color, 'z', 0, -len * 0.92), rayMat(opacity)));
    comet.add(tail(0.22, 3.6, '#ffc060', 0.4), tail(0.4, 5.4, '#6090ff', 0.18), fx(new THREE.Mesh(torusG(0.52, 0.02, 8, 32), glowMat('#ffe8a0', 0.9))));
    const fluff = new THREE.Group(), seeds = [];
    spread(110, 0.2).forEach((d) => { if (d[1] < -0.25) return; const q = new THREE.Quaternion().setFromUnitVectors(UP, V3(d)); seeds.push(...[tint(move(cylG(0.006, 0.006, 1.1, 3), 0, 0.55, 0), '#e8e0c8'), tint(move(ballG(0.07, 6, 4), 0, 1.15, 0), '#ffffff')].map((g) => g.applyQuaternion(q))); });
    const puff = mesh(seeds, std({ emissive: lin('#807860') }), false); puff.position.y = 2; fluff.add(puff, mesh([tint(move(cylG(0.02, 0.02, 1.75, 6), 0, 1.15, 0), '#8ac060')], std(), false));
    const spout = fx(new THREE.Mesh(fade(new THREE.CylinderGeometry(0.4, 0.9, 1, 24, 10, true).translate(0, -0.5, 0), '#60b0ff', 'y', 0, -1), rayMat(0.55)));
    const bubbles = fx(new THREE.InstancedMesh(ballG(0.1, 8, 6), addMat('#c0e8ff', 0.8), 60)); bubbles.frustumCulled = false;
    const tri = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); g.computeVertexNormals(); return g; };
    const plane = mesh([tri([0, 0, 1.1], [-0.9, 0.1, -0.7], [0, 0, -0.55]), tri([0, 0, 1.1], [0, 0, -0.55], [0.9, 0.1, -0.7]), tri([0, 0, 1.1], [0, -0.35, -0.6], [0, 0, -0.55])].map((g) => tint(g, '#fffaf0')), std({ side: THREE.DoubleSide, emissive: lin('#605848') }), true);
    group.add(comet, fluff, spout, bubbles, plane);
    // 舞う紙(遠くの手紙)
    const paper = new THREE.InstancedMesh(envelopeG(0.3, 0.2, '#fffaf0', '#d8402a'), std({ emissive: lin('#504838') }), 26); fx(paper); paper.frustumCulled = false; group.add(paper);
    // 玉の通った所。最後の大跳びで手紙の尾になる
    const trail = Array.from({ length: 27 }, () => new THREE.Vector3()); let head = 0, tailing = false;
    // 遠くの星と、たどった道
    const minis = [0, 1, 2, 3, 4].map((i) => { const m = mini(L, i); group.add(m); return m; });
    const links = Array.from({ length: 6 }, () => { const m = fx(new THREE.Mesh(cylG(0.035, 0.035, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffe8a0', transparent: true, opacity: 0.85, fog: false }))); group.add(m); return m; });
    // 星座の線に沿う小さな星と、まんなかの赤い封ろう
    const spark = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: '#fff4c0', fog: false, toneMapped: false }), 6 * 14);
    const sealM = fx(new THREE.Mesh(mergeGeometries([cylG(0.75, 0.75, 0.12, 9).rotateX(Math.PI / 2), torusG(0.75, 0.13, 8, 27)]), glowMat('#8a3a9a', 0.9)));
    const paperM = fx(new THREE.Mesh(new THREE.PlaneGeometry(14.8, 7.5), addMat('#ffd890', 0)));
    // 封ろうの星の刻印
    const star = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Math.PI / 2, r = k % 2 ? 0.2 : 0.5; star[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const emboss = fx(new THREE.Mesh(new THREE.ShapeGeometry(star), glowMat('#ffd060', 1.3))); emboss.position.z = 0.09; sealM.add(emboss);
    fx(spark); spark.frustumCulled = false; group.add(spark, sealM, paperM);
    const harbor = makeHarbor(L); group.add(harbor.g);

    const o = new THREE.Object3D(), ball = new THREE.Vector3(), tmp = new THREE.Vector3(), a = new THREE.Vector3(), r = rng(6);
    const bits = Array.from({ length: 26 }, () => ({ x: (r() - 0.5) * 22, y: r() * 9 - 1, d: 6 + r() * 8, s: r() * 6, v: 0.3 + r() * 0.6 }));
    const screen = (x, y, d, out) => out.copy(ball).addScaledVector(RIGHT, x * ZOOM).addScaledVector(SUP, y * ZOOM).addScaledVector(VIEW, -d);
    // 遠くの星の置き場所(画面の中の位置)と、終わりの星座の形(封筒)
    const SLOT = [[-13.5, 5.2], [-10, 8], [-15, 1.5], [-5.5, 8.8], [-13.5, -3]], NEXT = [9.6, 5.6];
    const CON = [[-7.4, -3.2], [7.4, -3.2], [7.4, 4.3], [-7.4, 4.3], [0, 1.7]], NEAR = -9, SHRINK = (25 + NEAR) / 25, LINES = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 2]];
    anim.push((t, w) => {
      const s = w.hoshi; if (!s) return;
      const b = w.ball; ball.set(b.x, b.y, b.z); DOME.o.position.copy(ball);
      const night = s.done[0] >= 0 ? 1 : s.day;
      planets.forEach((q, i) => {
        const [x, y, z, ww] = s.q[i]; q.g.quaternion.set(x, y, z, ww);
        // 離れた星は描かない
        q.g.visible = q.air.visible = (i === s.at || (s.mode === 'fly' && i === s.at + 1)) && s.mode !== 'end';
        if (!q.g.visible) return;
        q.u.uBall.value.copy(ball).sub(q.g.position).applyQuaternion(Q.copy(q.g.quaternion).invert()); q.u.uT.value = t;
        q.run(t, w, s, night);
      });
      harbor.g.visible = s.at === 4 && (s.mode !== 'roll'); if (harbor.g.visible) harbor.run(t, s);
      // 目印
      const p = L.PLANETS[s.at], d = s.mode === 'roll' ? L.goalDir(s, p) : null;
      beam.visible = halo.visible = dots.visible = !!d && p.id !== 'flower';
      if (beam.visible) {
        const q = s.q[s.at], dir = V3(L.rot(q, d)), c = V3(p.c), n = V3(L.normal(s, p));
        beam.position.copy(c).addScaledVector(dir, p.R); beam.quaternion.setFromUnitVectors(UP, dir); halo.position.copy(beam.position).addScaledVector(dir, 0.06); halo.quaternion.copy(beam.quaternion); halo.scale.setScalar(1 + 0.15 * Math.sin(t * 5));
        const full = n.angleTo(dir); a.crossVectors(n, dir).normalize();
        for (let k = 0; k < 7; k++) { const u = (k + (t * 1.6 % 1)) * 0.6 / p.R + 0.55 / p.R; o.position.copy(n).applyAxisAngle(a, u).multiplyScalar(p.R + 0.1).add(c); o.scale.setScalar(u < full - 0.15 ? 1 - k * 0.09 : 0); o.updateMatrix(); dots.setMatrixAt(k, o.matrix); }
        dots.instanceMatrix.needsUpdate = true;
      }
      // 手紙: 玉のそばについて回り、譜面台で開く
      letter.visible = s.letter && s.delivered < 0;
      if (letter.visible) { const k = smooth(0, 0.6, s.t - s.letterAt); screen(-0.55, 0.45 + Math.sin(t * 4) * 0.07, -0.2, letter.position).lerp(tmp.copy(ball), 1 - k); letter.rotation.set(0.9, 0.6 + Math.sin(t * 2.3) * 0.3, Math.sin(t * 3.1) * 0.25); }
      // 乗り物
      const fly = s.mode === 'fly' ? s.style : null, env = fly ? Math.min(1, Math.sin(Math.PI * s.m) * 4) : 0;
      a.set(b.vx, b.vy, b.vz); if (a.lengthSq() < 0.01) a.set(0, 0, 1); a.normalize();
      comet.visible = fly === 'comet' || fly === 'comet2'; fluff.visible = fly === 'seed'; spout.visible = bubbles.visible = fly === 'spout'; plane.visible = fly === 'plane';
      if (comet.visible) { comet.position.copy(ball); comet.quaternion.setFromUnitVectors(tmp.set(0, 0, 1), a); comet.scale.setScalar(env); }
      if (fluff.visible) { fluff.position.copy(ball); fluff.scale.setScalar(env); fluff.rotation.set(Math.sin(t * 2) * 0.08, t * 0.8, Math.cos(t * 1.7) * 0.08); }
      if (plane.visible) { plane.position.copy(ball).y -= 0.42; plane.quaternion.setFromUnitVectors(tmp.set(0, 0, 1), a); plane.scale.setScalar(env * 1.5); }
      if (spout.visible) {
        spout.position.copy(ball).y -= 0.3; spout.scale.set(env, clamp(b.y - s.from[1], 0.1, 4.5), env);
        for (let k = 0; k < 60; k++) { const u = (t * 1.3 + k / 60) % 1, q = k * 2.4 + t * 5, rr = 0.45 + u * 0.9; o.position.set(b.x + Math.cos(q) * rr, b.y + 0.2 - u * 6, b.z + Math.sin(q) * rr); o.scale.setScalar(env * (0.5 + (k % 5) * 0.2)); o.updateMatrix(); bubbles.setMatrixAt(k, o.matrix); }
        bubbles.instanceMatrix.needsUpdate = true;
      }
      // 舞う手紙。花の星・雨の星の空に多く、手紙の星へ近づくほど増える
      const many = s.mode === 'end' ? 26 : [6, 10, 16, 26, 8][s.at];
      const big = s.mode === 'fly' && s.style === 'comet2';
      if (big) { if (!tailing) trail.forEach((v) => v.copy(ball)); head = (head + 1) % trail.length; trail[head].copy(ball); }
      tailing = big;
      for (let k = 0; k < 26; k++) { const q = bits[k], x = ((q.x + t * q.v + 11) % 22) - 11; // 結びでは手紙が下から港へ舞い上がる
        if (s.mode === 'end') screen(x * 0.7 + Math.sin(t + q.s), -7.8 + ((t * q.v * 1.6 + q.s * 1.7) % 4.8), 2 + (k % 5), o.position);
        else screen(x, q.y + Math.sin(t * q.v + q.s) * 0.5, q.d, o.position); o.rotation.set(t * q.v + q.s, q.s, t * 0.7 * q.v); o.scale.setScalar(k < many ? (s.mode === 'end' ? 1.5 : 1) : 0); 
        if (big) { o.position.copy(trail[(head - k + trail.length) % trail.length]); o.position.x += Math.sin(q.s + t * 3) * k * 0.05; o.position.y += Math.cos(q.s * 2 + t * 2) * k * 0.05; o.scale.setScalar(1.7 - k * 0.04); }
        o.updateMatrix(); paper.setMatrixAt(k, o.matrix); }
      paper.instanceMatrix.needsUpdate = true;
      // 遠くの星
      const end = s.mode === 'end' ? s.t - s.end : -1;
      minis.forEach((m, i) => {
        const seen = i < s.at, next = i === s.at + (s.mode === 'fly' ? 2 : 1);
        m.visible = end >= 0 || seen || next;
        if (end >= 0) {
          const k = smooth(0, 1.4, end - i * 0.12), [x, y] = CON[i];
          screen((SLOT[i][0] * (1 - k) + x * k) * SHRINK, (SLOT[i][1] * (1 - k) + y * k) * SHRINK, NEAR * k, m.position); m.scale.setScalar((i === 4 ? 0.7 : 1.15) * SHRINK * ZOOM);
        } else if (s.mode === 'fly' && s.style === 'comet2') {
          // 大跳びのあいだ、めぐった星が順に大きくすれ違う
          const g = (0.14 + i * 0.17 - s.m) * 62, side = i % 2 ? -1 : 1;
          m.visible = Math.abs(g) < 22; screen(g * 0.8, (side * 4.6 + g * 0.12) * 0.8, -5, m.position); m.scale.setScalar(2.2 * ZOOM);
        } else { const [x, y] = next ? NEXT : SLOT[i]; screen(x, y + Math.sin(t * 0.7 + i) * 0.2, 14, m.position); m.scale.setScalar((next ? 3.3 : 1.1) * ZOOM); }
        m.rotation.set(0.3, t * (next ? 0.15 : 0.25) + i, 0.15);
      });
      links.forEach((l, i) => {
        let from, to, k = 0;
        if (end >= 0) { const [x, y] = LINES[i]; from = minis[x].position; to = minis[y].position; k = smooth(0, 1, (end - 1.6 - i * 0.45) / 0.45); }
        else if (i < s.at - 1) { from = minis[i].position; to = minis[i + 1].position; k = 1; }
        l.visible = k > 0;
        if (!l.visible) return;
        a.subVectors(to, from); const len = a.length();
        l.position.copy(from).addScaledVector(a, k / 2); l.quaternion.setFromUnitVectors(UP, a.normalize()); l.scale.set(end >= 0 ? 1.7 : 0.6, len * k, end >= 0 ? 1.7 : 0.6);
      });
      spark.visible = sealM.visible = paperM.visible = end >= 0;
      if (end >= 0) {
        LINES.forEach(([x, y], i) => {
          for (let k = 0; k < 14; k++) { const u = (k + 0.5) / 14, on = smooth(0, 0.3, end - 1.6 - (i + u) * 0.45); o.position.copy(minis[x].position).lerp(minis[y].position, u); o.position.y += Math.sin(k * 7 + i * 3) * 0.1; o.rotation.set(0, t * 2 + k, 0); o.scale.setScalar(on * SHRINK * (0.8 + 0.5 * Math.abs(Math.sin(t * 3 + k * 2.1 + i)))); o.updateMatrix(); spark.setMatrixAt(i * 14 + k, o.matrix); }
        });
        spark.instanceMatrix.needsUpdate = true;
        const k = smooth(4.1, 4.8, end);
        sealM.position.copy(minis[4].position).addScaledVector(VIEW, 1.2); sealM.quaternion.copy(FACE); sealM.scale.setScalar(k * ZOOM * SHRINK * 1.2 * (1 + 0.06 * Math.sin(t * 4)));
        screen(0, 0.55 * SHRINK, NEAR + 0.5, paperM.position); paperM.quaternion.copy(sealM.quaternion); paperM.scale.setScalar(ZOOM * SHRINK * 1.02); paperM.material.opacity = 0.14 * k;
      }
    });
  },
};
let DOME = null, ZOOM = 1;
