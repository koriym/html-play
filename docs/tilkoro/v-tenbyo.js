// 「色の粒の日曜日」の見た目。輪郭線を使わず、面に貼り付けた丸い粒の色だけで景色を作る
import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const RING = globalThis.KatamukiTenbyo.RING;
const TAU = Math.PI * 2;
const SUN = new THREE.Vector3(-26, 22, 12).normalize();
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const cache = new Map();
const once = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));

// ───── 色の組。base は下塗り、lit は日の当たる粒、dark は影の粒、acc は隣に置く反対色
const pal = (base, lit, dark, acc, p = 0.1) => ({ base, lit, dark, acc, p });
const C = {
  grass: pal('#86ac48', ['#a4c844', '#c4cc4c', '#e0d458', '#74b048', '#90c060'], ['#3c7c6c', '#4c6ca4', '#64609c', '#4c8c60'], '#f09030', 0.13),
  wood: pal('#a87050', ['#bc8050', '#c89060', '#b47848'], ['#7c5080', '#6c5494', '#905860'], '#5c9c94', 0.05),
  water: pal('#6894cc', ['#80ace0', '#a0c8ec', '#c4dcec', '#5884c8', '#78b4c8'], ['#4c5ca8', '#5c4c9c', '#3c78ac'], '#f4b488', 0.09),
  bank: pal('#c8ac7c', ['#e0c488', '#ecd8a0', '#d4a47c', '#c8b86c'], ['#8c74a0', '#7c80ac'], '#6ca47c', 0.1),
  cobble: pal('#a86c70', ['#cc8064', '#dca06c', '#b87484', '#e4b478'], ['#6c508c', '#4c5c98', '#8c4c70'], '#5c94a4', 0.11),
  night: pal('#4c3870', ['#5c4488', '#6c3c70', '#44509c', '#7c4c80'], ['#2c2860', '#382c6c', '#4c2854'], '#c8843c', 0.07),
  horse: pal('#fff0d0', ['#fffaec', '#fff0c8', '#ffe8d0'], ['#e8d8d0', '#f0d8b0'], '#f8c468', 0.08),
  sand: pal('#c88c48', ['#e8b048', '#f4cc60', '#d8843c', '#cc6c44'], ['#7c4c78', '#5c5498', '#944c50'], '#5c9c84', 0.08),
  leaf: pal('#4c8848', ['#80b040', '#a8c440', '#5c9c48', '#c8c848'], ['#285c5c', '#304c84', '#44508c', '#2c6c54'], '#e88830', 0.09),
  trunk: pal('#7c5448', ['#b07450', '#c08860', '#946058'], ['#4c3c6c', '#3c4474'], '#6c8c5c'),
  red: pal('#c4443c', ['#e05440', '#ec7438', '#c83c54', '#f08c4c'], ['#7c2c6c', '#5c2c7c', '#943048'], '#3c9c7c', 0.08),
  blue: pal('#3c60a8', ['#4c80c4', '#6c9cd4', '#3c68bc', '#64b0b8'], ['#283478', '#3c2c70', '#24507c'], '#e8a040', 0.08),
  white: pal('#e8e0d0', ['#fff8e4', '#fcecc0', '#f4dcd4', '#e0ecf4'], ['#a8a4d0', '#90acd0', '#c0a4c0'], '#f4bc70', 0.07),
  cream: pal('#e4c884', ['#f4dc90', '#fcecac', '#ecc070', '#f4b484'], ['#a884a0', '#8c8cb4'], '#8cc0a0', 0.08),
  violet: pal('#5c4c84', ['#8064a0', '#946c9c', '#6c60a8'], ['#342c60', '#283c6c', '#4c2c60'], '#c88c48', 0.08),
  black: pal('#2c2c4c', ['#4c3c6c', '#34486c', '#5c3450'], ['#1c1c38', '#242c50'], '#a86c48', 0.1),
  skin: pal('#e4a884', ['#f4bc90', '#f8cca4', '#e89c80'], ['#a86c80', '#8c6c94'], '#8cbc90', 0.06),
  orange: pal('#e88830', ['#f8a830', '#f4782c', '#fcc048'], ['#a84858', '#7c3c6c'], '#4c84c4', 0.08),
  gold: pal('#e8b838', ['#fcd848', '#f8ac30', '#fcec8c'], ['#b87038', '#8c5474'], '#6470c0', 0.09),
};

// ───── 粒。面の法線に沿って貼る。uG が 1 の間は宙に舞い、0 で面に落ち着く
const dotTex = canvasTex(64, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#fff'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 3, 0, TAU); g.fill(); });
const CANVAS = new THREE.Color('#a89cac');
const still = { uG: { value: 0 }, uT: { value: 0 } };
// 出だしの波(進む先の一点から広がる)と、終わりに夜の地面を昼へ戻す度合い。全材質で共有する
const sea = { uR: { value: 999 }, uDay: { value: 0 } };
const FRONT = 'vec2(3.0, 24.0)';
const WARM = (at) => `uDay * step(${at}.y, 9.65) * step(${at}.x, -10.0) * step(${at}.z, -5.0)`;
// 下塗りに刷り込む細かい点。遠くは混ざって一つの色に見える
const grain = canvasTex(1024, (g, s) => {
  const r = rng(31); g.fillStyle = '#e4e0e4'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 15000; i++) {
    const x = r() * s, y = r() * s, q = 3.5 + r() * 3; g.fillStyle = pick(r, ['#ffffff', '#fffbd0', '#ffcc98', '#a4bcff', '#bca0e0', '#c0f0a8', '#ffffff']);
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) if (x + ox > -q && x + ox < s + q && y + oy > -q && y + oy < s + q) { g.beginPath(); g.arc(x + ox, y + oy, q, 0, TAU); g.fill(); }
  }
});
grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
function dotMaterial(u) {
  const m = new THREE.MeshLambertMaterial({ map: dotTex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.07 });
  const gathers = u !== still;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uG = u.uG; sh.uniforms.uT = u.uT; sh.uniforms.uR = sea.uR; sh.uniforms.uDay = sea.uDay;
    // 舞うのは道から離れた粒の一部だけ。残りはその場でふくらみ、道を隠さない
    sh.vertexShader = 'uniform float uG;\nuniform float uT;\nuniform float uR;\nuniform float uDay;\nvarying vec4 vPig;\nvarying float vWarm;\n' + (gathers ? 'attribute float aFly;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', `
      vec3 at = instanceMatrix[3].xyz;
      float rnd = fract(sin(dot(at.xz, vec2(12.9898, 78.233)) + at.y * 4.7) * 43758.5453);
      float wave = ${gathers ? `smoothstep(uR - 4.0, uR, distance(at.xz, ${FRONT}))` : '0.0'};
      float g = clamp(max(uG, wave) * 1.7 - rnd * 0.7, 0.0, 1.0); g *= g;
      float fly = ${gathers ? 'step(fract(rnd * 13.7), 0.22) * aFly' : '0.0'};
      vec4 mvPosition = instanceMatrix * vec4(transformed * (1.0 - g * mix(1.0, 0.45, fly)), 1.0);
      mvPosition.xyz += vec3(sin(rnd * 41.0 + uT * 1.3) * 1.2, 0.3 + rnd * 1.8, cos(rnd * 67.0 + uT) * 1.2) * g * fly;
      mvPosition = modelViewMatrix * mvPosition;
      float h = fract(rnd * 7.31);
      vPig = vec4(h < 0.34 ? vec3(0.75, 0.05, 0.03) : h < 0.67 ? vec3(0.02, 0.1, 0.62) : vec3(0.95, 0.62, 0.02), smoothstep(0.0, 0.5, g) * fly);
      vWarm = ${WARM('at')};
      gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'varying vec4 vPig;\nvarying float vWarm;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(diffuseColor.r * 1.4 + 0.24, diffuseColor.b * 0.6 + 0.24, diffuseColor.g * 0.8 + 0.03), vWarm);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vPig.rgb, vPig.a * 0.85);');
    // 粒の色をそのまま少し光らせ、影の中でも色を失わないようにする
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'tenbyo-dot' + gathers;
  return m;
}
function baseMaterial(u) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const gathers = u !== still;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uG = u.uG; sh.uniforms.uC = { value: CANVAS }; sh.uniforms.uR = sea.uR; sh.uniforms.uDay = sea.uDay; sh.uniforms.uGrain = { value: grain };
    sh.vertexShader = 'varying vec3 vAt;\nvarying vec3 vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUp = normal;');
    sh.fragmentShader = 'uniform float uG;\nuniform float uR;\nuniform float uDay;\nuniform vec3 uC;\nuniform sampler2D uGrain;\nvarying vec3 vAt;\nvarying vec3 vUp;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(diffuseColor.r * 1.4 + 0.24, diffuseColor.b * 0.6 + 0.24, diffuseColor.g * 0.8 + 0.03), ${WARM('vAt')});
      vec2 uv = abs(vUp.y) > 0.5 ? vAt.xz : vec2(vAt.x + vAt.z, vAt.y);
      diffuseColor.rgb *= texture2D(uGrain, uv / 7.0).rgb * 1.22;
      if (dot(normalize(vUp), vec3(-0.722, 0.611, 0.333)) < 0.2) { vec3 k = texture2D(uGrain, uv / 4.3 + 0.37).rgb; diffuseColor.rgb *= k.r > k.b + 0.25 ? vec3(1.6, 0.85, 0.5) : k.b > k.r + 0.2 ? vec3(0.6, 0.55, 1.45) : vec3(0.95, 0.9, 1.1); }
      diffuseColor.rgb = mix(diffuseColor.rgb, uC, max(uG, ${gathers ? `smoothstep(uR - 4.0, uR, distance(vAt.xz, ${FRONT}))` : '0.0'}));`);
  };
  m.customProgramCacheKey = () => 'tenbyo-base' + gathers;
  return m;
}
const stillDots = () => once('stillDots', () => dotMaterial(still));
const stillBase = () => once('stillBase', () => baseMaterial(still));

// ───── 画家の手。形を足すと、下塗りの面と表面の粒を同時に作る
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), vn = new THREE.Vector3(), vp = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
const col = new THREE.Color();
function painter(seed) {
  const r = rng(seed), pos = [], nor = [], colr = [], dots = [];
  const dot = (p, n, size, hex) => dots.push([p.x, p.y, p.z, n.x, n.y, n.z, size, hex]);
  const color = (P, n) => {
    const lit = n.dot(SUN) + (r() - 0.5) * 0.5 > 0.12;
    if (!lit && r() < 0.3) return pick(r, ['#f08a30', '#e8a040', '#5a46c8', '#3c50c0']);
    return r() < P.p ? P.acc : pick(r, lit ? P.lit : P.dark);
  };
  function add(geo, P, { at = [0, 0, 0], rot = null, scale = null, size = 0.22, cover = 0.82, base = true, basis = null } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (basis) g.applyMatrix4(basis);
    else g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(...(scale || [1, 1, 1]))));
    const p = g.attributes.position;
    let carry = r();
    for (let i = 0; i < p.count; i += 3) {
      va.fromBufferAttribute(p, i); vb.fromBufferAttribute(p, i + 1); vc.fromBufferAttribute(p, i + 2);
      e1.subVectors(vb, va); e2.subVectors(vc, va); vn.crossVectors(e1, e2);
      const area = vn.length() / 2; if (area < 1e-7) continue; vn.normalize();
      if (base) {
        col.set(P.base); if (vn.dot(SUN) < 0.05) col.lerp(new THREE.Color(P.dark[0]), 0.55);
        for (const q of [va, vb, vc]) { pos.push(q.x, q.y, q.z); nor.push(vn.x, vn.y, vn.z); colr.push(col.r, col.g, col.b); }
      }
      carry += area * cover / (size * size * 0.62);
      for (; carry >= 1; carry -= 1) {
        let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
        vp.copy(va).addScaledVector(e1, u).addScaledVector(e2, v).addScaledVector(vn, 0.008 + r() * 0.012);
        dot(vp, vn, size * (0.42 + r() * 0.3), color(P, vn));
      }
    }
    g.dispose();
  }
  function build(u = null, { cast = true } = {}) {
    const group = new THREE.Group();
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
      const m = new THREE.Mesh(g, u ? baseMaterial(u) : stillBase()); m.castShadow = cast; m.receiveShadow = true; m.userData.fx = !cast; group.add(m);
    }
    if (dots.length) {
      if (u) for (let i = dots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [dots[i], dots[j]] = [dots[j], dots[i]]; }
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), u ? dotMaterial(u) : stillDots(), dots.length), o = new THREE.Object3D(), n = new THREE.Vector3();
      if (u) im.geometry.setAttribute('aFly', new THREE.InstancedBufferAttribute(new Float32Array(dots.map((d) => smooth((roadGap(d[0], d[2])[0] - 1.6) / 2.4))), 1));
      dots.forEach((d, i) => { o.position.set(d[0], d[1], d[2]); o.quaternion.setFromUnitVectors(Z, n.set(d[3], d[4], d[5])); o.scale.set(d[6], d[6], 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(d[7])); });
      im.computeBoundingSphere(); if (u) im.boundingSphere.radius += 5; im.receiveShadow = true; im.userData.fx = true; group.add(im);
    }
    return group;
  }
  return { add, dot, build, color, r };
}

// ───── 形の部品
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Cyl = (a, b, h, n = 10, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const Orb = (rad, n = 10, m = 7) => new THREE.SphereGeometry(rad, n, m);
const Cone = (rad, h, n = 10) => new THREE.ConeGeometry(rad, h, n);
const Lathe = (pts, n = 12) => new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), n);

// 静かに立つ人。長い裾は円すい、横顔で遠くを見る
function figure(P, x, y, z, s, coat, { parasol = null, hat = false, sit = false, face = Math.PI * 0.75 } = {}) {
  const c = Math.cos(face), q = Math.sin(face), o = { size: 0.11 * Math.max(1, s) };
  const at = (dx, dy, dz = 0) => [x + (dx * c + dz * q) * s, y + dy * s, z + (-dx * q + dz * c) * s];
  if (sit) {
    P.add(Box(0.95, 0.26, 0.42), C.black, { at: at(0.3, 0.15), rot: [0, face, 0], scale: [s, s, s], ...o });
    P.add(Lathe([[0.3, 0], [0.24, 0.3], [0.17, 0.62], [0.09, 0.72]]), coat, { at: at(-0.1, 0.18), scale: [s, s, s * 0.8], ...o });
  } else {
    P.add(Lathe([[0.52, 0], [0.46, 0.22], [0.3, 0.55], [0.13, 0.9], [0.17, 1.05], [0.21, 1.3], [0.08, 1.46]]), coat, { at: at(0, 0), rot: [0, face, 0], scale: [s, s, s * 0.78], ...o });
    P.add(Orb(0.2), coat, { at: at(-0.2, 0.66), scale: [s, s * 0.9, s], ...o });
  }
  const top = sit ? 1.02 : 1.62;
  P.add(Orb(0.16), C.skin, { at: at(-0.08 * sit, top), scale: [s, s, s], size: 0.08 * Math.max(1, s) });
  P.add(Orb(0.15), C.black, { at: at(-0.08 * sit - 0.07, top + 0.05), scale: [s, s, s], size: 0.08 * Math.max(1, s) });
  if (hat) { P.add(Cyl(0.14, 0.15, 0.3), C.black, { at: at(-0.05 - 0.08 * sit, top + 0.27), scale: [s, s, s], ...o }); P.add(Cyl(0.24, 0.24, 0.05), C.black, { at: at(-0.05 - 0.08 * sit, top + 0.13), scale: [s, s, s], ...o }); }
  else P.add(Cyl(0.13, 0.25, 0.12), C.cream, { at: at(-0.08 * sit, top + 0.17), scale: [s, s, s], ...o });
  if (parasol) {
    P.add(Cyl(0.025, 0.025, 1.25, 5), C.black, { at: at(0.28, top - 0.05), scale: [s, s, s], size: 0.06 });
    P.add(Cone(0.72, 0.36, 12), parasol, { at: at(0.2, top + 0.66), rot: [0.1, 0, -0.14], scale: [s, s, s], size: 0.13 * Math.max(1, s) });
  }
}
function tree(P, x, y, z, s, round = true) {
  P.add(Cyl(0.14, 0.24, 2.6, 7), C.trunk, { at: [x, y + 1.3 * s, z], scale: [s, s, s], size: 0.15 });
  const r = P.r, blobs = round ? [[0, 3.3, 0, 1.25], [-0.8, 2.9, 0.3, 0.8], [0.7, 3.0, -0.5, 0.85], [0.1, 4.2, 0.1, 0.8]] : [[0, 2.7, 0, 0.9], [0, 3.6, 0, 0.7], [0, 4.3, 0, 0.45]];
  for (const [a, b, c, d] of blobs) P.add(Orb(d, 11, 8), C.leaf, { at: [x + a * s, y + b * s, z + c * s], scale: [s, s * (0.82 + r() * 0.2), s], size: 0.24 });
}
function dog(P, x, y, z, s, face, curled = false) {
  const c = Math.cos(face), q = Math.sin(face), at = (dx, dy) => [x + dx * c * s, y + dy * s, z - dx * q * s], o = { size: 0.09 };
  const sc = (a, b, d) => [a * s, b * s, d * s];
  P.add(Orb(0.3), C.orange, { at: at(0, curled ? 0.2 : 0.36), rot: [0, face, 0], scale: sc(1.5, 0.78, 0.8), ...o });
  P.add(Orb(0.2), C.orange, { at: at(0.45, curled ? 0.2 : 0.62), scale: sc(1, 1, 1), ...o });
  P.add(Box(0.2, 0.12, 0.14), C.black, { at: at(0.65, curled ? 0.17 : 0.58), rot: [0, face, 0], scale: sc(1, 1, 1), ...o });
  for (const e of [-0.12, 0.12]) P.add(Cone(0.07, 0.2, 5), C.trunk, { at: [x + (0.42 * c + e * q) * s, y + (curled ? 0.42 : 0.84) * s, z + (-0.42 * q + e * c) * s], scale: sc(1, 1, 1), ...o });
  if (!curled) for (const dx of [-0.3, 0.3]) for (const e of [-0.13, 0.13]) P.add(Cyl(0.06, 0.05, 0.34, 5), C.trunk, { at: [x + (dx * c + e * q) * s, y + 0.17 * s, z + (-dx * q + e * c) * s], scale: sc(1, 1, 1), ...o });
  P.add(Orb(0.09, 6, 5), C.orange, { at: at(-0.48, curled ? 0.16 : 0.55), scale: sc(2, 1, 1), ...o });
}
function yacht(P, x, y, z, s, sail = C.white) {
  P.add(Orb(0.6, 10, 6), C.blue, { at: [x, y + 0.05, z], scale: [s * 1.7, s * 0.35, s * 0.55], rot: [0, -0.7, 0], size: 0.16 });
  P.add(Cyl(0.04, 0.05, 3, 5), C.trunk, { at: [x, y + 1.5 * s, z], scale: [s, s, s], size: 0.08 });
  for (const [w, h, side] of [[1.2, 2.4, 1], [0.8, 1.8, -1]]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.45, 0, side * w * 0.707, 0.55, -side * w * 0.707, 0, 0.45 + h, 0], 3));
    P.add(g, sail, { at: [x, y, z], scale: [s, s, s], size: 0.17 });
  }
}

// ───── 地面。場所ごとに色と高さを変える
const ROAD = { map: null };
function zone(x, z) {
  if (x < -10.5 && z < -5.2) return x < -23 ? ['night', 9.4] : ['cobble', 8.6];
  if (z > 26.5) return ['wood', 2.2];
  if (z > 17.5) return x < -9 ? ['grass', 3.3] : ['bank', 3.35];
  if (z > 9.5) return ['water', 2.9];
  if (x > -8.2 && z > -9.2) return ['grass', 3.55];
  return ['water', 2.7];
}
function roadGap(x, z) {
  let near = 99, h = 99;
  for (const c of ROAD.map) { const d = Math.hypot(Math.max(c.x - x, 0, x - c.x - 1), Math.max(c.z - z, 0, z - c.z - 1)); if (d < near) near = d; if (d < 0.8) h = Math.min(h, ...c.h); }
  return [near, h];
}
function height(x, z) {
  const [k, y] = zone(x, z), [, h] = roadGap(x, z);
  // 曲馬の舞台は一段掘り下げて、馬の胴と脚が見えるようにする
  if (Math.hypot(x - RING.x, z - RING.z) < 5.8) return 7.8;
  return Math.min(y + (k === 'water' ? 0 : Math.sin(x * 0.31) * Math.cos(z * 0.27) * 0.18), h - 0.4);
}

// ───── 道の材質。床も粒で塗り、まわりより明るくして道を読ませる
const FLOORS = {
  table: ['#f0e4c8', ['#fff4d8', '#f8e0b8', '#ecd4d8', '#dce4ec', '#fce8a8']],
  slide: ['#eccc90', ['#fce0a0', '#f4bc7c', '#fcecc0', '#e0b4b4', '#d8d4a0']],
  station: ['#ecc8a4', ['#fcdcb4', '#f4b4a0', '#fcecc8', '#c8c8e4', '#f8cc88']],
  lawn: ['#d4d860', ['#ecdc5c', '#c4dc58', '#f4e878', '#a8cc60', '#f8b84c']],
  floor: ['#d8b4a0', ['#ecc8a8', '#c8a0b8', '#f4dcb8', '#b4b0d0', '#e8ac88']],
  fair: ['#e8a478', ['#f8bc84', '#e48c78', '#fcd090', '#c890a8', '#f4a460']],
  sweets: ['#b4688c', ['#c87c90', '#a45c94', '#dc9488', '#8c64a4', '#e4a878']],
  parlor: ['#bc4850', ['#d45c4c', '#a43c64', '#e47848', '#8c3c74', '#c83c44']],
  court: ['#f4c844', ['#fcdc54', '#f8ac38', '#fcec94', '#f08c3c', '#e4cc4c']],
};
const lin3 = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`; };
const tones = (a, b, c) => `mix(mix(${lin3(a)}, ${lin3(b)}, smoothstep(0.3, 0.55, n1)), ${lin3(c)}, smoothstep(0.55, 0.75, n2))`;
const STONE = (a, b, c, gap, size) => `vec2 q = p / ${size}; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q + (n2 - 0.5) * 0.35) - 0.5); float h = hh(floor(q));
  c = h < 0.34 ? ${lin3(a)} : h < 0.67 ? ${lin3(b)} : ${lin3(c)}; c = mix(c, ${lin3(gap)}, smoothstep(0.38, 0.48, max(f.x, f.y)));`;
const PLANK = (axis) => `float q = p.${axis} / 0.55; float h = hh(vec2(floor(q), 3.0));
  c = h < 0.34 ? ${lin3('#d8a870')} : h < 0.67 ? ${lin3('#b47c58')} : ${lin3('#ecc890')}; c *= 0.85 + 0.3 * vn(p * ${axis === 'x' ? 'vec2(9.0, 1.2)' : 'vec2(1.2, 9.0)'});
  c = mix(c, ${lin3('#4c3468')}, step(0.86, fract(q)));`;
// 島の散歩道
const WALK = [[3, 11], [3, 8.6], [2.7, 5], [3.4, 2.6], [3.2, 0.6], [2.4, -1.4], [0.6, -3.2], [-3.5, -3.6], [-7, -3.5]];
const PATCH = {
  table: `c = ${tones('#fff0d4', '#f4d8c0', '#dce4f0')};`,
  slide: PLANK('y'),
  station: `c = ${tones('#c08858', '#dcb470', '#a87058')}; if (vn(p * 4.3) > 0.68) c = ${lin3('#e8dcc8')}; if (n3 > 0.62) c = ${tones('#90ac40', '#c4c450', '#5c8c54')};`,
  lawn: `c = ${tones('#88b040', '#c4cc48', '#e4d858')}; float d = 9.0; ${WALK.slice(1).map((q, i) => `d = min(d, seg(p, vec2(${WALK[i][0].toFixed(1)}, ${WALK[i][1].toFixed(1)}), vec2(${q[0].toFixed(1)}, ${q[1].toFixed(1)})));`).join(' ')}
    d += (n3 - 0.5) * 0.9; if (d < 1.15) c = ${tones('#f4dcac', '#e8bc8c', '#fcecc8')}; else if (d < 1.4) c = ${lin3('#a87c58')};`,
  floor: PLANK('x'),
  fair: STONE('#f4b080', '#d88c88', '#e8c890', '#6c4878', '0.62'),
  sweets: STONE('#c87c98', '#8c64b0', '#e49c78', '#3c2c60', '0.5'),
  parlor: STONE('#d8604c', '#b04468', '#ec8c48', '#4c2458', '0.8'),
  court: `c = ${tones('#fcd850', '#f4a838', '#fcec90')}; if (fract(length(p - vec2(-42.5, -28.5)) * 0.55 + n3 * 0.2) < 0.16) c = ${lin3('#e47048')};`,
};
const mat = (name) => once('mat-' + name, () => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: grain };
    sh.vertexShader = 'varying vec3 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz - modelMatrix[3].xyz;');
    sh.fragmentShader = `uniform sampler2D uGrain;
      varying vec3 vAt;
      float hh(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }
      float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
    ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vAt.xz; vec3 g1 = texture2D(uGrain, p / 6.0).rgb, c;
        vec2 jit = (g1.rb - 0.7) * 0.5;
        float n1 = vn(p * 1.3 + jit * 3.0), n2 = vn(p * 2.9 + 17.0 + jit * 4.0), n3 = vn(p * 0.9 + 41.0 + jit * 2.0);
        ${PATCH[name] || PATCH.fair}
        diffuseColor.rgb *= c * g1 * 1.3; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.08;');
  };
  m.customProgramCacheKey = () => 'tenbyo-road-' + name;
  return m;
});
const sideTex = () => once('side', () => canvasTex(512, (g, s) => {
  const r = rng(5); g.fillStyle = '#c8b8c8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1500; i++) { g.fillStyle = pick(r, ['#ffffff', '#e8c8a8', '#a8a0d0', '#d8a0a8', '#b0c4d8', '#f0dcb0', '#8c84b8']); g.beginPath(); g.arc(r() * s, r() * s, 6 + r() * 6, 0, TAU); g.fill(); }
}));
const SIDES = { table: '#a86c48', slide: '#b88450', station: '#a87c68', lawn: '#74904c', floor: '#8c6478', fair: '#a45c58', sweets: '#74447c', parlor: '#8c3458', court: '#c4583c' };
const side = (name) => once('wall-' + name, () => new THREE.MeshLambertMaterial({ map: sideTex(), color: SIDES[name] || '#8c6c80', side: THREE.DoubleSide }));

// ───── 低い壁は、場所の草むら・土くれ・杭・石を不ぞろいに並べる
function rails(list) {
  const P = painter(91), r = P.r, o = (size) => ({ size, cover: 0.25 });
  for (const q of list) {
    const [cx, cy, cz] = q.c, len = q.e[0] * 2, n = Math.max(1, Math.round(len / 0.42)), base = cy - q.e[1], tall = q.e[1] * 2;
    const court = cx < -23 && cz < -5, high = !court && cx < -10.5 && cz < -5.2, pier = !high && !court && cx < -5.5 && cz < 0, island = !pier && cz > -9.5 && cz < 10.5 && cx > -8, desk = cz > 23.9;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n - 0.5) * len + (r() - 0.5) * 0.1, x = cx + q.u[0] * t, y = base + q.u[1] * t, z = cz + q.u[2] * t, k = 0.75 + r() * 0.55, a = r() * TAU;
      if (pier) {
        if (i % 2 === 0) { P.add(Cyl(0.09, 0.11, tall * 1.3, 6), C.trunk, { at: [x, y + tall * 0.65, z], ...o(0.1) }); P.add(Orb(0.11, 5, 4), C.cream, { at: [x, y + tall * 1.3, z], ...o(0.08) }); }
        else P.add(Box(0.42, 0.07, 0.07), C.bank, { at: [x, y + tall * 0.9, z], rot: [0, Math.atan2(-q.u[2], q.u[0]), 0], ...o(0.07) });
      } else if (island) {
        P.add(Orb(0.19, 5, 3), pick(r, [C.leaf, C.grass, C.leaf]), { at: [x, y + tall * 0.35 * k, z], scale: [k, k * 1.1, k], rot: [0, a, 0], ...o(0.11) });
        P.add(Cone(0.09, 0.34 * k, 4), C.grass, { at: [x + (r() - 0.5) * 0.24, y + tall * 0.7, z + (r() - 0.5) * 0.24], rot: [(r() - 0.5) * 0.7, a, (r() - 0.5) * 0.7], ...o(0.08) });
        if (r() < 0.22) P.add(Orb(0.08, 5, 3), pick(r, [C.white, C.red, C.orange]), { at: [x, y + tall * 0.9, z], size: 0.07 });
      } else {
        const pals = desk ? [C.blue, C.red, C.gold, C.white, C.grass, C.bank] : court ? [C.red, C.white] : high ? [C.violet, C.cobble, C.blue] : [C.bank, C.wood, C.cobble, C.grass];
        P.add(Orb(0.19, 5, 3), court ? pals[i % 2] : pick(r, pals), { at: [x, y + tall * 0.42 * k, z], scale: [k * (0.8 + r() * 0.4), k * tall * 2.4, k * (0.8 + r() * 0.4)], rot: [0, a, 0], ...o(0.11) });
      }
    }
  }
  return P.build();
}

// ───── 動くもの
function walls(m, o, pal) {
  const list = { n: [0, -m.hd], s: [0, m.hd], e: [m.hw, 0], w: [-m.hw, 0] };
  return Object.entries(list).map(([k, [dx, dz]]) => {
    const P = painter(7 + k.charCodeAt(0)); P.add(Box(dx ? 0.12 : m.hw * 2, m.wall, dz ? 0.12 : m.hd * 2), pal, { at: [dx, m.wall / 2, dz], size: 0.12 });
    const g = P.build(); o.add(g); return [k, g];
  });
}
function mover(m, kit) {
  const o = new THREE.Group(), P = painter(Math.abs(Math.round(m.x * 13 + m.z * 7)) + 3);
  if (m.type === 'tray') {
    const horse = m.skin === 'horse', light = m.skin === 'light';
    const sides = walls(m, o, horse ? C.gold : light ? C.red : C.blue);
    if (horse) {
      P.add(Box(m.hw * 2, m.th, m.hd * 2), C.red, { at: [0, -m.th / 2, 0], size: 0.14 });
      o.add(P.build());
      // 玉を背に乗せて走る白い馬
      const H = painter(33), oo = { size: 0.13 };
      H.add(Orb(0.6, 14, 10), C.horse, { at: [0, -0.8, 0], scale: [0.95, 0.95, 2.1], ...oo });
      H.add(Cyl(0.26, 0.46, 1.9, 10), C.horse, { at: [0, -0.1, 1.55], rot: [0.62, 0, 0], ...oo });
      H.add(Orb(0.32, 10, 8), C.horse, { at: [0, 0.75, 2.35], scale: [0.85, 0.9, 1.9], rot: [0.55, 0, 0], ...oo });
      for (const s of [-0.16, 0.16]) H.add(Cone(0.11, 0.42, 6), C.horse, { at: [s, 1.18, 2.1], ...oo });
      for (const s of [-0.24, 0.24]) H.add(Orb(0.06, 6, 5), C.black, { at: [s, 0.84, 2.45], size: 0.05, cover: 1.4 });
      for (let i = 0; i < 9; i++) H.add(Orb(0.2, 7, 5), C.gold, { at: [0, 0.92 - i * 0.17, 1.98 - i * 0.13], ...oo });
      H.add(Orb(0.3, 8, 6), C.gold, { at: [0, -0.8, -1.55], scale: [0.6, 1.7, 0.85], rot: [-0.55, 0, 0], ...oo });
      const legs = [];
      for (const [x, z] of [[-0.32, 0.8], [0.32, 0.8], [-0.32, -0.8], [0.32, -0.8]]) {
        const L = painter(40 + legs.length); L.add(Cyl(0.15, 0.09, 0.95, 7), C.horse, { at: [0, -0.46, 0], ...oo }); L.add(Cyl(0.12, 0.13, 0.16, 7), C.black, { at: [0, -0.98, 0], ...oo });
        const g = L.build(); g.position.set(x, -0.95, z); legs.push(g);
      }
      const body = H.build(); body.add(...legs); body.scale.setScalar(1.55); body.position.y = 0.05; o.add(body);
      kit.anim.push((t, w) => {
        body.rotation.y = -(m.a0 || 0);
        const run = m.going ? 1 : 0; legs.forEach((g, i) => { g.rotation.x = (i < 2 ? -0.75 : 0.65) + run * 0.55 * Math.sin(w.t * 11 + (i < 2 ? 0 : Math.PI) + (i & 1) * 0.6); });
      });
    } else {
      P.add(Box(m.hw * 2, m.th, m.hd * 2), light ? C.white : C.wood, { at: [0, -m.th / 2, 0], size: 0.14 });
      if (light) {
        for (const x of [-m.hw, m.hw]) for (const z of [-m.hd, m.hd]) P.add(Cyl(0.05, 0.05, 1.5, 6), C.white, { at: [x, 0.75, z], size: 0.07 });
        P.add(Cyl(0.05, 0.05, 14, 6), C.black, { at: [-m.hw - 0.2, -7, -m.hd - 0.2], size: 0.1 });
      } else {
        for (const s of [-1, 1]) P.add(Orb(0.55, 10, 7), C.blue, { at: [s * (m.hw + 0.05), -0.28, 0], scale: [0.7, 0.5, 1.6], size: 0.13 });
        P.add(Box(m.hw * 2 + 0.3, 0.3, m.hd * 2 + 0.2), C.red, { at: [0, -0.3, 0], size: 0.13 });
      }
      o.add(P.build());
    }
    kit.anim.push(() => {
      o.position.set(m.px, m.py, m.pz);
      const open = m.going ? '' : m.sides[m.s === 1 ? 1 : 0];
      for (const [k, g] of sides) g.visible = !open.includes(k);
    });
    return o;
  }
  if (m.type === 'disc') {
    // 乗れる大きな日傘。8 つに塗り分けて回りを読ませる
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      P.add(new THREE.CircleGeometry(m.r, 4, a, TAU / 8), i % 2 ? C.red : C.cream, { at: [0, 0, 0], rot: [-Math.PI / 2, 0, 0], size: 0.17, cover: 1.2 });
      P.add(new THREE.CylinderGeometry(m.r, 0.15, 0.7, 4, 1, true, a, TAU / 8), i % 2 ? C.cream : C.red, { at: [0, -0.36, 0], size: 0.2 });
    }
    P.add(Cyl(0.09, 0.09, 3.2, 8), C.trunk, { at: [0, -2, 0], size: 0.12 });
    o.add(P.build()); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  }
  if (m.type === 'bump' || m.type === 'slider') {
    const R = m.r, H = m.tall;
    if (m.skin === 'dog') dog(P, 0, 0, 0, 1.15, -Math.PI / 2);
    else if (m.skin === 'tube') { P.add(Cyl(R * 0.8, R, H, 12), C.white, { at: [0, H / 2, 0], size: 0.09 }); P.add(Cyl(R * 1.02, R * 1.02, H * 0.3, 12), m.x > 3 ? C.red : C.blue, { at: [0, H * 0.45, 0], size: 0.08 }); P.add(Cyl(R * 0.4, R * 0.4, 0.16, 10), C.black, { at: [0, H + 0.08, 0], size: 0.07 }); }
    else if (m.skin === 'drum') { P.add(Cyl(R, R, H, 14), C.red, { at: [0, H / 2, 0], size: 0.09 }); P.add(Cyl(R * 1.03, R * 1.03, 0.08, 14), C.gold, { at: [0, H, 0], size: 0.07 }); P.add(Cyl(R * 1.03, R * 1.03, 0.08, 14), C.gold, { at: [0, 0.05, 0], size: 0.07 }); }
    else if (m.skin === 'pole') { P.add(Cyl(R, R, H, 10), C.blue, { at: [0, H / 2, 0], size: 0.09 }); P.add(Orb(R * 1.3), C.gold, { at: [0, H + 0.15, 0], size: 0.09 }); }
    else { P.add(Cyl(R * 0.7, R, H, 10), C.black, { at: [0, H / 2, 0], size: 0.09 }); P.add(Orb(R * 0.9), C.cream, { at: [0, H + 0.2, 0], size: 0.09 }); }
    o.add(P.build());
    let lz = m.pz;
    kit.anim.push((t, w) => {
      const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.28 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k);
      if (m.skin === 'dog' && Math.abs(m.pz - lz) > 1e-3) { o.rotation.y = m.pz > lz ? 0 : Math.PI; lz = m.pz; }
    });
    return o;
  }
  return null;
}

// ───── 通過点は画架。通ると下塗りの絵に色が戻る
function check(c, i, kit) {
  const x = c.x + 0.4, z = c.z + 0.4, u = { uG: { value: 0 }, uT: { value: 0 } };
  const P = painter(60 + i);
  for (const dx of [-0.3, 0.3]) P.add(Cyl(0.035, 0.05, 1.7, 6), C.wood, { at: [x + dx * 0.707, c.h + 0.8, z - dx * 0.707], size: 0.08 });
  const g = P.build();
  const paint = (cols, seed) => {
    const Q = painter(seed), r = Q.r, n = new THREE.Vector3(1, 0, 1).normalize(), p = new THREE.Vector3();
    for (let a = 0; a < 16; a++) for (let b = 0; b < 12; b++) {
      const u0 = (a - 7.5) * 0.058, v0 = (b - 5.5) * 0.058;
      Q.dot(p.set(x + u0 * 0.707 + 0.04, c.h + 1.15 + v0, z - u0 * 0.707 + 0.04), n, 0.085, pick(r, cols(b)));
    }
    return Q.build();
  };
  const dim = paint(() => ['#e8dcc0', '#d8ccb4', '#c8c0b8'], 70 + i), lit = paint((b) => (b > 7 ? ['#6c9cd8', '#a0c8ec', '#f4b488'] : b > 3 ? ['#f8cc54', '#f09030', '#e05440'] : ['#74b048', '#a4c844', '#4c6ca4']), 80 + i);
  const all = new THREE.Group(); all.add(g, dim, lit);
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; lit.visible = on; dim.visible = !on; });
  return all;
}
// 終点は舞台の中の金の輪。まわりに灯りの粒を立てる
function goal(G, kit) {
  const cx = G.x + G.w / 2, cz = G.z + G.d / 2, g = new THREE.Group(), P = painter(95), n = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3();
  for (let k = 0; k < 4; k++) for (let i = 0; i < 46 + k * 9; i++) {
    const a = i / (46 + k * 9) * TAU, q = 0.55 + k * 0.34;
    P.dot(p.set(cx + Math.cos(a) * q, G.h + 0.025 + k * 0.002, cz + Math.sin(a) * q), n, 0.17, pick(P.r, k % 2 ? ['#d8423c', '#b8347c', '#e05440'] : ['#fff0a0', '#ffd848', '#ffffff']));
  }
  for (let k = 0; k < 4; k++) {
    const q = 2.4 + k * 1.05, n2 = 70 + k * 30;
    for (let i = 0; i < n2; i++) {
      const a = i / n2 * TAU, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
      if (x > -47.7 && x < -37.3 && z > -33.7 && z < -23.3) P.dot(p.set(x, G.h + 0.02, z), n, 0.22, pick(P.r, [['#e05440', '#f08c3c'], ['#8c4cac', '#c8448c'], ['#4c6cc4', '#54a8a0'], ['#e05440', '#c8448c']][k]));
    }
  }
  g.add(P.build());
  const Q = painter(96);
  Q.add(Cyl(0.06, 0.08, 4.2, 6), C.gold, { at: [cx - 2.4, G.h + 2.1, cz - 1.2], size: 0.09 });
  const flag = new THREE.BufferGeometry(); flag.setAttribute('position', new THREE.Float32BufferAttribute([0, 4.2, 0, 1.5, 3.8, -0.6, 0, 3.3, 0], 3));
  Q.add(flag, C.red, { at: [cx - 2.4, G.h, cz - 1.2], size: 0.14 });
  g.add(Q.build());
  return g;
}

// ───── 灯りの粒。明るさは時刻で変える
const lamps = [], glowMat = () => once('glow', () => new THREE.MeshBasicMaterial({ color: '#ffd060', toneMapped: false }));
function lampDots(group, pts, size) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), glowMat(), pts.length), o = new THREE.Object3D();
  pts.forEach((q, i) => { o.position.set(...q); o.scale.setScalar(size); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.computeBoundingSphere(); im.userData.fx = true; group.add(im);
}

const tiles = [];
let frame = null, spot = null, vault = null;
function build(kit) {
  const { group, anim, lv } = kit;
  ROAD.map = [...lv.cells.values()];
  tiles.length = 0;
  const T = 11, bins = new Map();
  const at = (x, z) => {
    const i = Math.floor(x / T), j = Math.floor(z / T), k = i + ',' + j;
    let b = bins.get(k);
    if (!b) bins.set(k, (b = { P: painter(1000 + i * 37 + j), x0: i * T, z0: j * T, u: { uG: { value: 1 }, uT: still.uT }, start: null }));
    return b.P;
  };
  const far = painter(999);
  const terrain = (x0, x1, z0, z1, step, size, cover, key, one = null) => {
    for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) {
      const mx = x + step / 2, mz = z + step / 2, [near] = step > 2 ? roadGap(mx, mz) : roadGap(Math.floor(x / 2) * 2 + 1, Math.floor(z / 2) * 2 + 1);
      if (key(near)) continue;
      const [k] = zone(mx, mz), h = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]].map(([a, b]) => height(a, b) - (step > 2 ? 0.12 : 0));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([x, h[0], z, x + step, h[2], z + step, x + step, h[1], z, x, h[0], z, x, h[3], z + step, x + step, h[2], z + step], 3));
      const steep = Math.max(...h) - Math.min(...h) > 1.5;
      (one || at(mx, mz)).add(g, steep ? [C.violet, C.cobble, C.blue][Math.abs(Math.floor(mx / 2) + Math.floor(mz / 3)) % 3] : C[k], { size: steep ? size * 0.9 : size, cover: steep ? 0.6 : cover });
    }
  };
  // 道の近くは小さい粒を密に、離れるほど大きくまばらに
  terrain(-58, 22, -44, 46, 1, 0.32, 0.31, (near) => near > 8);
  terrain(-64, 34, -52, 52, 2, 0.42, 0.075, (near) => near <= 8 || near > 17);
  terrain(-86, 58, -74, 70, 3, 0.5, 0.03, (near) => near <= 13, far);
  group.add(far.build(null, { cast: false }));
  // 地面の継ぎ目から空が白く抜けないように敷く
  const under = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ color: '#3c2c6c' }));
  vault = under.material; under.rotation.x = -Math.PI / 2; under.position.set(-14, 1.6, -2); under.userData.fx = true; group.add(under);

  const r = rng(2), H = (x, z) => height(x, z);
  const place = (x, z, f) => f(at(x, z), H(x, z));

  // 落ちられる縁には、こぼれた土や草の粒を不ぞろいに
  {
    const P = painter(3), n = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3();
    for (const w of lv.walls) {
      if (!w.open) continue;
      for (let k = 0; k < 6; k++) {
        const u = (k + P.r()) / 6, x = w.a[0] + (w.b[0] - w.a[0]) * u, z = w.a[2] + (w.b[2] - w.a[2]) * u;
        P.dot(p.set(x + (P.r() - 0.5) * 0.3, w.a[1] + (w.b[1] - w.a[1]) * u + 0.02 + P.r() * 0.02, z + (P.r() - 0.5) * 0.3), n, 0.09 + P.r() * 0.2, pick(P.r, x > -8 && z < 11 && z > -10 ? ['#5c8c44', '#88ac40', '#c4c450', '#3c6c5c'] : ['#8c5c58', '#c89060', '#5c4880', '#e8b878']));
      }
    }
    group.add(P.build());
  }

  // ── 画家の机。絵の具の粒の山、板、筆
  place(-3.5, 33, (P, y) => {
    P.add(Cyl(3.2, 3.2, 0.18, 26), C.cream, { at: [-4.4, y + 0.1, 32.5], scale: [1, 1, 0.72], size: 0.24 });
    [C.red, C.blue, C.gold, C.grass, C.white, C.violet, C.orange].forEach((k, i) => P.add(Orb(0.5, 10, 6), k, { at: [-4.4 + Math.cos(i * 0.8 + 0.4) * 2.3, y + 0.2, 32.5 + Math.sin(i * 0.8 + 0.4) * 1.55], scale: [1, 0.55, 1], size: 0.14 }));
  });
  for (const [x, z, a, k] of [[-2.2, 27, 0.5, C.blue], [-3.4, 24.8, -0.3, C.red], [9.4, 31.5, 1.9, C.gold], [8.8, 27.4, 1.2, C.grass], [10.5, 35, 0.2, C.violet], [-9, 29, 1.1, C.orange], [-1, 40, 2.4, C.red]]) place(x, z, (P, y) => {
    const q = [Math.cos(a), 0, -Math.sin(a)];
    P.add(Cyl(0.48, 0.58, 2.6, 12), C.white, { at: [x, y + 0.55, z], rot: [0, a, Math.PI / 2], size: 0.2 });
    P.add(Cyl(0.6, 0.6, 1.1, 12), k, { at: [x, y + 0.56, z], rot: [0, a, Math.PI / 2], size: 0.18 });
    P.add(Cyl(0.3, 0.3, 0.5, 9), C.black, { at: [x - q[0] * 1.55, y + 0.55, z - q[2] * 1.55], rot: [0, a, Math.PI / 2], size: 0.12 });
    for (let i = 0; i < 70; i++) { const d = 1.6 + r() * 1.4, s = (r() - 0.5) * (d - 1.2); P.dot(new THREE.Vector3(x + q[0] * d - q[2] * s, y + 0.04 + r() * 0.03, z + q[2] * d + q[0] * s), Y, 0.2 + r() * 0.2, pick(r, k.lit)); }
  });
  place(-7, 27, (P, y) => {
    P.add(Cyl(1, 0.85, 2.4, 14), C.blue, { at: [-7, y + 1.2, 27], size: 0.22 });
    for (let i = 0; i < 6; i++) { const a = (r() - 0.5) * 0.6, b = (r() - 0.5) * 0.6, o = { size: 0.13 }; const bx = -7 + (r() - 0.5), bz = 27 + (r() - 0.5); P.add(Cyl(0.08, 0.11, 3.4, 6), [C.wood, C.red, C.gold][i % 3], { at: [bx + b, y + 3.2, bz + a], rot: [a * 0.6, 0, -b * 0.6], ...o }); P.add(Cone(0.17, 0.7, 7), [C.red, C.blue, C.grass, C.gold, C.violet, C.white][i], { at: [bx + b * 2.1, y + 5.2, bz + a * 2.1], rot: [a * 0.6, 0, -b * 0.6], ...o }); }
  });
  // 机の上にこぼれた絵の具の粒
  for (let n = 0; n < 14; n++) {
    const x = -14 + r() * 28, z = 27.5 + r() * 14, k = pick(r, [C.red, C.blue, C.gold, C.grass, C.white, C.violet, C.orange]);
    if (roadGap(x, z)[0] < 1) continue;
    place(x, z, (P, y) => { for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * r() * 1.3; P.dot(new THREE.Vector3(x + Math.cos(a) * d, y + 0.05 + r() * 0.02, z + Math.sin(a) * d), Y, 0.17 + r() * 0.16, pick(r, k.lit)); } });
  }

  // ── 朝の川。座る人、煙突の煙、浮かぶ麦わら帽子
  for (const [x, z, s, k, hat] of [[-2.2, 21.8, 1.25, C.white, false], [-3.8, 19, 1.15, C.orange, true], [-6.5, 23, 1.1, C.white, true], [8.8, 19.2, 1.0, C.blue, false]]) place(x, z, (P, y) => figure(P, x, y, z, s, k, { sit: true, hat, face: Math.PI * 0.6 }));
  for (const [x, z] of [[-7.5, 19], [-10, 24], [-13, 20], [9.5, 23]]) place(x, z, (P, y) => tree(P, x, y, z, x > 0 ? 0.55 : 0.9));
  place(-15, 10, (P, y) => {
    P.add(Box(7, 1.2, 2.4), C.bank, { at: [-16, y + 0.4, 10], size: 0.26 });
    for (const [dx, h] of [[-2, 3.8], [0.2, 3], [2.2, 4.4]]) {
      P.add(Cyl(0.24, 0.36, h, 8), C.red, { at: [-16 + dx, y + h / 2 + 0.6, 10], size: 0.18 });
      for (let i = 0; i < 8; i++) P.add(Orb(0.18 + i * 0.04, 7, 5), C.white, { at: [-16 + dx + i * 0.34 + r() * 0.2, y + h + 1 + i * 0.22 + r() * 0.2, 10 - i * 0.3], size: 0.17 + i * 0.01, base: false, cover: 0.6 });
    }
    P.add(Box(2.6, 1.6, 1.8), C.cream, { at: [-12.6, y + 1.4, 9.7], size: 0.22 }); P.add(Cone(1.7, 1, 4), C.red, { at: [-12.6, y + 2.7, 9.7], rot: [0, Math.PI / 4, 0], size: 0.22 });
  });
  for (const [x, z] of [[-8, 15.5], [11.5, 12.5]]) place(x, z, (P, y) => yacht(P, x, y, z, 0.8, x < 0 ? C.white : C.cream));
  const hat = painter(12);
  hat.add(Cyl(0.55, 0.55, 0.07, 14), C.gold, { size: 0.1 }); hat.add(Cyl(0.27, 0.3, 0.3, 12), C.gold, { at: [0, 0.18, 0], size: 0.09 }); hat.add(Cyl(0.31, 0.31, 0.09, 12), C.red, { at: [0, 0.1, 0], size: 0.07 });
  const hatG = hat.build(); group.add(hatG);
  anim.push((t) => { hatG.position.set(5.6 + Math.sin(t * 0.4) * 0.3, 3.0 + Math.sin(t * 1.7) * 0.04, 13.6); hatG.rotation.y = t * 0.25; });

  // ── 日曜の午後の島。長い木の影、日傘、犬、猿、ヨット
  for (const [x, z, s, rd] of [[-7.6, 7.6, 1.25, true], [-7.4, -8.3, 1.3, true], [-3, -9, 0.9, false], [8.6, 5.5, 0.6, false], [9, -6.5, 0.7, true], [-12, 30, 0, true]]) if (s) place(x, z, (P, y) => tree(P, x, y, z, s, rd));
  for (const [x, z, s, k, o] of [
    [-7.1, 3.4, 1.35, C.black, { parasol: C.red }], [-4.6, 2.2, 0.8, C.white, {}], [-7.3, -4.6, 1.2, C.violet, { hat: true }], [-5.2, -8.2, 1.25, C.red, { parasol: C.gold }],
    [0.5, -8.4, 1.1, C.blue, { parasol: C.cream }], [3, -8.6, 0.75, C.orange, {}], [8.2, 1.6, 0.95, C.white, { parasol: C.blue }], [7.8, -2.4, 1.0, C.black, { hat: true, sit: true }], [-2.6, 1.3, 0.9, C.cream, { sit: true, face: 2.6 }],
  ]) place(x, z, (P, y) => figure(P, x, y, z, s * 1.2, k, o));
  // 手前の大きな影絵。奥の道を隠さない所まで外へずらす
  for (const [x0, z, s, k, o] of [
    [5, 8, 1.55, C.black, { hat: true }], [5, 5.5, 1.5, C.violet, { parasol: C.red }], [6, 0.5, 1.6, C.black, { parasol: C.cream }], [5, -2.5, 1.4, C.white, { parasol: C.blue }],
    [5, 22.5, 1.45, C.black, { hat: true }], [5, 25, 1.35, C.red, { parasol: C.cream }],
  ]) {
    const hides = (x) => [0, 1, 2, 3].some((k) => roadGap(x - k * 0.9, z - k * 0.9)[0] < 0.6);
    let x = x0; while (x < 14 && hides(x)) x += 0.5;
    place(x, z, (P, y) => figure(P, x, y, z, s, k, { ...o, face: Math.PI * 0.75 }));
  }
  place(6.6, -5, (P, y) => dog(P, 6.4, y, -5, 1.0, 2.6, true));
  place(-6.9, 0.8, (P, y) => {
    // 尻尾を丸めた猿
    P.add(Orb(0.3), C.trunk, { at: [-6.9, y + 0.38, 0.8], scale: [1, 1.15, 1], size: 0.08 }); P.add(Orb(0.21), C.trunk, { at: [-6.78, y + 0.86, 0.85], size: 0.08 }); P.add(Orb(0.12), C.skin, { at: [-6.62, y + 0.84, 0.95], size: 0.06 });
    P.add(new THREE.TorusGeometry(0.34, 0.06, 5, 18, Math.PI * 1.5), C.trunk, { at: [-7.4, y + 0.36, 0.7], rot: [0, 0.6, 0], size: 0.07 });
  });
  for (const [x, z, s] of [[-3.5, -13.5, 1.1], [6.5, -12, 0.85], [-8.5, -18, 1.3], [2, -21, 1.0], [15, -8, 0.8]]) place(x, z, (P, y) => yacht(P, x, y, z, s));

  // ── 港。灯台と帆
  place(-20.5, -2, (P, y) => {
    P.add(Cyl(2.2, 2.6, 0.9, 16), C.cobble, { at: [-20.5, y + 0.4, -2], size: 0.24 });
    for (let i = 0; i < 6; i++) P.add(Cyl(1.3 - i * 0.11 - 0.11, 1.3 - i * 0.11, 1.6, 14, true), i % 2 ? C.red : C.white, { at: [-20.5, y + 1.65 + i * 1.6, -2], size: 0.22 });
    P.add(Cyl(0.95, 0.95, 0.18, 14), C.black, { at: [-20.5, y + 10.55, -2], size: 0.14 });
    P.add(Cone(0.8, 1, 12), C.red, { at: [-20.5, y + 12, -2], size: 0.18 });
  });
  lampDots(group, [[-20.5, 13.9, -2], [-20.2, 13.9, -1.7], [-20.8, 13.9, -2.3]], 0.3);
  for (const [x, z, s, k] of [[-11.5, 3, 1.2, C.white], [-17, 4.5, 0.9, C.orange], [-26, -1, 1.4, C.white], [-12, 8, 0.7, C.cream]]) place(x, z, (P, y) => yacht(P, x, y, z, s, k));
  for (let x = -14; x <= -6; x += 1.6) place(x, -1.6, (P) => P.add(Cyl(0.13, 0.13, 2.2, 7), C.trunk, { at: [x, 2.9, -1.6], size: 0.11 }));
  // 粒でできていない、つるりとした赤い風船がひとつ
  const balloon = new THREE.Group();
  const bm = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 24), phys({ color: '#e8283c', roughness: 0.12, clearcoat: 1 })); bm.scale.y = 1.18; bm.castShadow = true;
  const knot = new THREE.Mesh(Cone(0.13, 0.2, 10), bm.material); knot.position.y = -0.72;
  const str = new THREE.Mesh(Cyl(0.012, 0.012, 2, 4), new THREE.MeshBasicMaterial({ color: '#4c3c5c' })); str.position.y = -2;
  balloon.add(bm, knot, str); balloon.position.set(-9.5, 3.4, -6.4); group.add(balloon);
  let up = null;
  anim.push((t, w) => {
    const b = w.ball; if (up === null && Math.hypot(b.x + 9.5, b.z + 3.5) < 3.5 && b.y < 6) up = w.t;
    if (up !== null && w.t < up) up = null;
    const k = up === null ? 0 : w.t - up; balloon.position.set(-9.5 + Math.sin(k * 0.8) * 0.5, 3.4 + Math.min(14, k * 0.85), -6.4 - Math.min(6, k * 0.35) + Math.sin(k * 0.55) * 0.4);
  });

  // ── 夕暮れのガス灯と見世物小屋
  const gas = [];
  for (const [x, z] of [[-20.2, -6], [-20.2, -12.4], [-11, -12.4], [-22, -18.5], [-9.6, -18.5], [-10, -24.5]]) place(x, z, (P, y) => {
    const top = Math.max(y, z < -18 ? 11 : 10) + 2.6;
    P.add(Cyl(0.07, 0.13, top - y, 7), C.black, { at: [x, (top + y) / 2, z], size: 0.09 });
    P.add(Cone(0.36, 0.3, 6), C.black, { at: [x, top + 0.55, z], size: 0.1 });
    gas.push([x, top + 0.2, z]);
    for (let i = 0; i < 60; i++) { const a = r() * TAU, d = 0.5 + r() * 2.4; P.dot(new THREE.Vector3(x + Math.cos(a) * d, (z < -18 ? 11 : 10) - 1.3, z + Math.sin(a) * d), Y, 0.22, pick(r, ['#fcd860', '#f8a840', '#fcec98'])); }
  });
  lampDots(group, gas, 0.27);
  for (const [x, z, s, k, o] of [[-21, -9, 1.3, C.black, { hat: true }], [-22, -15, 1.2, C.blue, { parasol: C.violet }], [-10, -16, 1.0, C.violet, { hat: true }], [-9.2, -21.5, 1.0, C.red, {}]]) place(x, z, (P, y) => figure(P, x, Math.max(y, 8.6), z, s, k, o));
  const booth = painter(21);
  // 縞の天幕の下で、楽士が並んで吹く
  for (let i = 0; i < 14; i++) {
    const x = -21 + i * 0.8;
    booth.add(Box(0.8, 6.4, 0.3), i % 2 ? C.violet : C.blue, { at: [x, 11.4, -31], size: 0.26 });
    booth.add(Box(0.8, 0.14, 2.8), i % 2 ? C.red : C.cream, { at: [x, 14.9, -29.8], rot: [0.45, 0, 0], size: 0.2 });
  }
  booth.add(Box(11.6, 2.6, 3.4), C.wood, { at: [-15.8, 9.3, -29.6], size: 0.26 });
  [[-19.6, C.black], [-17.8, C.violet], [-16, C.black], [-14.2, C.blue], [-12.2, C.black]].forEach(([x, k], i) => {
    figure(booth, x, 10.6, -29, 1.35, k, { hat: true, face: -Math.PI / 2 });
    if (i !== 2) booth.add(Cyl(0.3, 0.05, 1.1, 10, true), C.gold, { at: [x, 12.6, -28.2], rot: [1.25, 0, 0], size: 0.09 });
    else booth.add(Cyl(0.6, 0.6, 0.4, 14), C.red, { at: [x, 11.6, -28.2], rot: [Math.PI / 2, 0, 0], size: 0.1 });
  });
  group.add(booth.build());
  const rows = [];
  for (let i = 0; i < 17; i++) rows.push([-20.8 + i * 0.64, 15.7 - Math.sin(i / 16 * Math.PI) * 0.3, -28.6]);
  lampDots(group, rows, 0.14);

  // ── 夜の曲馬団。円い舞台、縞の幕、客席、灯りの列
  const ring = painter(22), ry = 8;
  ring.add(new THREE.CircleGeometry(5.4, 40), C.sand, { at: [RING.x, ry, RING.z], rot: [-Math.PI / 2, 0, 0], size: 0.24 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; ring.add(Box(1.3, 0.55, 0.4), i % 2 ? C.red : C.white, { at: [RING.x + Math.cos(a) * 5.4, ry + 1.65, RING.z + Math.sin(a) * 5.4], rot: [0, -a + Math.PI / 2, 0], size: 0.17 }); }
  ring.add(Cyl(5.4, 5.4, 1.7, 30, true), C.red, { at: [RING.x, ry + 0.8, RING.z], size: 0.3 });
  group.add(ring.build());
  const tent = painter(23), cx = -37, cz = -29, R = 17, string = [], crowd = painter(24);
  for (let i = 0; i < 34; i++) {
    const a = 2.0 + i / 34 * 3.6, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, w = R * 3.6 / 34;
    tent.add(Box(w + 0.05, 12, 0.3), i % 2 ? C.red : C.cream, { at: [x, 14.5, z], rot: [0, -a + Math.PI / 2, 0], size: 0.42 });
    tent.add(Cone(w * 0.55, 1.4, 4), i % 2 ? C.gold : C.blue, { at: [x, 19.8, z], rot: [Math.PI, -a, 0], size: 0.26 });
    for (let k = 0; k < 3; k++) { const d = R - 0.9 - k * 0.9, px = cx + Math.cos(a) * d, pz = cz + Math.sin(a) * d, y = 12.6 - k * 1.1; if (roadGap(px, pz)[0] < 1.2) continue; const k2 = pick(r, [C.black, C.violet, C.blue, C.red, C.white]); crowd.add(Lathe([[0.42, 0], [0.34, 0.5], [0.1, 0.75]], 7), k2, { at: [px, y, pz], size: 0.18 }); crowd.add(Orb(0.2, 7, 5), C.skin, { at: [px, y + 0.9, pz], size: 0.13 }); }
    string.push([cx + Math.cos(a) * (R - 0.4), 19 - Math.abs(Math.sin(i * 0.8)) * 0.8, cz + Math.sin(a) * (R - 0.4)]);
  }
  group.add(tent.build(), crowd.build());
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; string.push([RING.x + Math.cos(a) * 5.75, ry + 2.15, RING.z + Math.sin(a) * 5.75]); }
  lampDots(group, string, 0.16);
  const acts = painter(25);
  figure(acts, -43, 9.4, -19, 1.5, C.white, { hat: true, face: 0.4 }); figure(acts, -27.5, 9.4, -32, 1.4, C.orange, { parasol: C.gold, face: 3.6 });
  // 天幕の柱の上に座る猫
  acts.add(Cyl(0.16, 0.2, 9, 8), C.gold, { at: [-24.5, 12, -33], size: 0.14 });
  acts.add(Orb(0.45), C.black, { at: [-24.5, 16.9, -33], scale: [1, 1.1, 1], size: 0.11 }); acts.add(Orb(0.32), C.black, { at: [-24.4, 17.55, -32.9], size: 0.1 });
  for (const e of [-0.2, 0.2]) acts.add(Cone(0.12, 0.26, 4), C.black, { at: [-24.4 + e * 0.7, 17.9, -32.9 - e * 0.7], size: 0.07 });
  group.add(acts.build());
  lampDots(group, [[-24.22, 17.6, -32.62], [-24.12, 17.6, -32.72]], 0.055);
  spot = new THREE.PointLight('#ffd070', 0, 24, 1.2); spot.position.set(RING.x, 17, RING.z); group.add(spot);

  // 高台の崖は三段。南を向く面は夕日の橙、東を向く面は青紫
  {
    const sunny = [pal('#e87c48', ['#fca850', '#f88c48', '#fcc468'], ['#d86450', '#b85068'], '#6c68c0'), pal('#c8605c', ['#e47c58', '#d0647c', '#f4a060'], ['#a0487c', '#7c4488'], '#f4b850')];
    const shade = [pal('#40367c', ['#4c4494', '#38509c', '#5c3c80'], ['#242058', '#302868'], '#d87840', 0.06), pal('#2c2860', ['#383078', '#2c3c7c'], ['#1c1848', '#241c50'], '#a85c58', 0.06)];
    const step = 1.5;
    const face = (n, spot, pals, lit) => {
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
        const out = (2 - k) * 0.8 + r() * 0.45, [x, z, w, d] = spot(i, out);
        let top = 4.6 + k * 1.95 + (r() - 0.5) * 0.5;
        for (const [a, b] of [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) { const [gap, h] = roadGap(x + a, z + b); if (gap < 0.8) top = Math.min(top, h - 0.45); }
        if (top < 3.2) continue;
        place(x, z, (P) => {
          P.add(Box(w, top - 2.2, d), pals[(i + k) % 2], { at: [x, (top + 2.2) / 2, z], size: 0.3, cover: 0.2 });
          P.add(Box(w, 0.12, d), lit ? C.sand : C.cobble, { at: [x, top + 0.05, z], size: 0.22, cover: 0.25 });
        });
      }
    };
    face(9, (i, out) => [-23 + i * step, -5.2 + out / 2, step, out + 0.3], sunny, true);
    face(14, (i, out) => [-10.5 + out / 2, -5.6 - i * step, out + 0.3, step], shade, false);
  }
  // 街灯が地面に落とす光の輪と、回る灯台の光
  const soft = (inner) => canvasTex(128, (g, s) => { g.clearRect(0, 0, s, s); const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, inner); gr.addColorStop(0.7, 'rgba(255,170,60,0.35)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  const glowing = (o) => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...o });
  const pool = glowing({ map: soft('rgba(255,230,150,0.9)'), opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -4 });
  for (const [x, y, z] of [[-18.3, 10, -6.5], [-18.3, 10, -12], [-12.8, 10, -11.6], [-19.3, 11, -21], [-12.6, 11, -20], [-12.4, 11, -25.2]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24), pool); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.06, z); m.userData.fx = true; group.add(m);
  }
  const beamMat = glowing({ color: '#ffe8a0', opacity: 0.13 });
  const beam = new THREE.Group(); beam.position.set(-20.5, 13.9, -2);
  for (const [len, rad] of [[18, 1.3], [18, 0.6]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 20, 1, true), beamMat); m.rotation.z = Math.PI / 2; m.position.x = len / 2; m.userData.fx = true; beam.add(m); }
  group.add(beam);
  // 光の筋は高台の上をゆっくり掃く
  anim.push((t) => { beam.rotation.set(0, 2.7 + Math.sin(t * 0.35) * 0.55, 0.08, 'YXZ'); });

  // 遠くの土手と丘
  for (let n = 0; n < 130; n++) {
    const x = -75 + r() * 115, z = -66 + r() * 120, [near] = roadGap(x, z), [k] = zone(x, z);
    if (near < 11 || near > 34 || k === 'water' || k === 'wood') continue;
    if (k === 'night') continue;
    place(x, z, (P, y) => tree(P, x, y, z, 0.7 + r() * 0.5, r() < 0.6));
  }

  for (const b of bins.values()) { const g = b.P.build(b.u); group.add(g); b.dots = g.children.find((c) => c.isInstancedMesh); tiles.push(b); }

  // 終わりに現れる額。絵と反対の色の粒
  const F = 2600, fm = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 8), new THREE.MeshBasicMaterial({ toneMapped: false, depthTest: false, depthWrite: false, fog: false }), F);
  const fr = rng(77), spots = [];
  for (let i = 0; i < F; i++) {
    const edge = Math.floor(fr() * 4), u = fr() * 2 - 1, d = fr();
    spots.push([edge, u, d, 0.5 + fr() * 0.8]);
    fm.setColorAt(i, col.set(pick(fr, d < 0.12 || d > 0.92 ? ['#f0a040', '#f8d060', '#e87048'] : ['#34308c', '#24508c', '#54308c', '#1c3c70', '#44449c'])));
  }
  fm.frustumCulled = false; fm.renderOrder = 20; fm.visible = false; fm.userData.fx = true; group.add(fm); frame = { mesh: fm, spots };

  let seen = null, won = null;
  anim.push((t, w) => {
    still.uT.value = t;
    const jumped = seen !== null && Math.abs(w.t - seen) > 0.5; seen = w.t;
    const b = w.ball, done = w.done;
    won = !w.done ? null : won ?? w.t;
    const burst = done ? 0.8 * Math.sin(Math.PI * clamp((w.t - won) / 3.2)) : 0;
    sea.uR.value = w.t < 9 ? 4 + w.t * w.t * 0.9 + w.t * 3 : 999;
    for (const k of tiles) {
      const d = Math.hypot(Math.max(k.x0 - b.x, 0, b.x - k.x0 - T), Math.max(k.z0 - b.z, 0, b.z - k.z0 - T));
      if (k.start !== null && w.t < k.start - 0.01) k.start = null;
      if (k.start === null && (d < 13 || done)) k.start = jumped || w.t < 0.5 ? w.t - 9 : w.t;
      k.u.uG.value = k.start === null ? 1 : 1 - smooth((w.t - k.start) / (done ? 3 : 2.4));
      k.u.uG.value = Math.max(k.u.uG.value, burst);
    }
  });
}

// ───── 時刻。朝もや → 午後 → 夕暮れのガス灯 → 夜の舞台
const HOURS = [
  { sun: '#ffe4cc', power: 2.0, fill: '#c4d4f0', floor: '#a89cb0', haze: '#d8d0dc', near: 20, far: 52, lamp: 0.5, spot: 0 },
  { sun: '#ffecb8', power: 3.0, fill: '#a8b8f8', floor: '#908cb0', haze: '#ecdcb4', near: 27, far: 70, lamp: 0.5, spot: 0 },
  { sun: '#ffc88c', power: 2.8, fill: '#94a4ec', floor: '#8c74a0', haze: '#e8c4a0', near: 25, far: 64, lamp: 0.9, spot: 0 },
  { sun: '#ffa040', power: 3.4, fill: '#7080d8', floor: '#80508c', haze: '#e89470', near: 26, far: 66, lamp: 1.4, spot: 0 },
  { sun: '#8c9cf0', power: 0.9, fill: '#5c60bc', floor: '#4c3464', haze: '#2c2c60', near: 24, far: 60, lamp: 2.2, spot: 26 },
  // ガス灯の並ぶ青い宵
  { sun: '#b06890', power: 1.0, fill: '#4450b0', floor: '#3c2c68', haze: '#4c407c', near: 24, far: 60, lamp: 2.2, spot: 6 },
];
const hourOf = (p) => (p.x < -23 && p.z < -5.2 ? 4 : p.x < -10.5 && p.z < -5.2 ? (p.z < -13 ? 5 : 3) : p.x < -6 && p.z < 9.5 ? 2 : p.z < 9.5 ? 1 : 0);
const mood = (() => {
  const now = { sun: new THREE.Color(), fill: new THREE.Color(), floor: new THREE.Color(), haze: new THREE.Color(), power: 2, near: 20, far: 52, lamp: 0.5, spot: 0 };
  const to = new THREE.Color(), aim = new THREE.Vector3(), from = new THREE.Vector3(), under = new THREE.Color('#3c2c6c'), dusk = under.clone(), noon = new THREE.Color('#a89c50');
  const VISTA = new THREE.Vector3(-13, 5, -5);
  const lit = new THREE.Color();
  let last = null, done = null, dist = 25, near = 0;
  const mine = new THREE.Vector3();
  const p = new THREE.Vector3(), dir = new THREE.Vector3(), M = new THREE.Matrix4(), s = new THREE.Vector3(), q = new THREE.Quaternion();
  return (t, world, env) => {
    const h = world.done ? HOURS[1] : HOURS[hourOf(world.ball)], jump = last === null || world.t < last || world.t - last > 0.5, k = jump ? 1 : Math.min(1, env.dt * 1.4);
    last = world.t;
    for (const key of ['sun', 'fill', 'floor', 'haze']) now[key].lerp(to.set(h[key]), k);
    for (const key of ['power', 'near', 'far', 'lamp', 'spot']) now[key] += (h[key] - now[key]) * k;
    env.sun.color.copy(now.sun); env.sun.intensity = now.power;
    env.fill.color.copy(now.fill); env.fill.groundColor.copy(now.floor); env.fill.intensity = 1.15;
    env.haze.color.copy(now.haze); env.haze.near = now.near; env.haze.far = now.far;
    glowMat().color.setRGB(1, 0.72, 0.28).multiplyScalar(now.lamp);
    if (spot) spot.intensity = now.spot;

    // 曲馬の間は寄る。aim() が置き直した距離を基準にする
    const cam = env.camera, b = world.ball;
    if (cam.position.distanceTo(mine) > 1e-3) dist = cam.position.length();
    const riding = !world.done && !b.fly && Math.hypot(b.x - RING.x, b.z - RING.z) < 4.4 && b.y > 10.5;
    near = jump ? 0 : near + ((riding ? 1 : 0) - near) * Math.min(1, env.dt * 1.8);

    // 終わり: 午後の光に戻し、島まで見渡せる所へ大きく引いて、粒の額の中の 1 枚の絵にする
    if (!world.done) done = null; else if (done === null) done = world.t;
    const z = done === null ? 0 : smooth((world.t - done - 0.4) / 4.5);
    sea.uDay.value = z; under.copy(dusk).lerp(noon, z); if (vault) vault.color.copy(under);
    from.set(world.ball.x, world.ball.y, world.ball.z);
    aim.copy(VISTA).sub(from).multiplyScalar(z);
    const d = dist * (1 - 0.4 * near) * (1 + z * 2.4);
    cam.position.set(1, 0.98, 1).setLength(d);
    cam.position.add(aim); mine.copy(cam.position); cam.lookAt(aim.copy(mine).addScaledVector(mine.clone().set(1, 0.98, 1).normalize(), -d)); cam.far = d + 160; cam.near = done === null ? Math.max(1, d - 55) : 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (z > 0) {
      const day = HOURS[1], to3 = (c, hex) => c.lerp(lit.set(hex), z);
      to3(env.sun.color, day.sun); to3(env.fill.color, '#d8e0ff'); to3(env.fill.groundColor, '#e0c890'); to3(env.haze.color, day.haze);
      env.sun.intensity = now.power + (4.2 - now.power) * z; env.fill.intensity = 1.15 + 0.85 * z;
      glowMat().color.multiplyScalar(1 - 0.6 * z); if (spot) spot.intensity = now.spot * (1 - z);
    }
    // 引くと粒は小さく見えるので間引く。下塗りの点が色をつなぐ
    for (const t2 of tiles) if (t2.dots) t2.dots.count = Math.round(t2.dots.instanceMatrix.count * 0.78 * (1 - 0.6 * z));
    env.haze.near = now.near + d - dist + 20 * z; env.haze.far = now.far + d - dist + 60 * z;
    if (!world.done) { if (frame) frame.mesh.visible = false; return; }
    if (!frame) return;
    const fm = frame.mesh; fm.visible = z > 0.02;
    if (!fm.visible) return;
    fm.parent.updateWorldMatrix(true, false); M.copy(fm.parent.matrixWorld).invert();
    const tall = 2 * Math.tan(cam.fov * Math.PI / 360) * 10, wide = tall * cam.aspect, vx = cam.view?.enabled ? cam.view.offsetX / cam.view.fullWidth : 0, vy = cam.view?.enabled ? cam.view.offsetY / cam.view.fullHeight : 0;
    const band = 0.14 * z;
    frame.spots.forEach(([edge, u, d, size], i) => {
      const inner = d * band, nx = edge < 2 ? u : (edge === 2 ? -1 + inner : 1 - inner), ny = edge < 2 ? (edge === 0 ? -1 + inner * 1.4 : 1 - inner * 1.4) : u;
      p.set((nx / 2 + vx) * wide, (ny / 2 - vy) * tall, -10).applyMatrix4(cam.matrixWorld).applyMatrix4(M);
      q.copy(cam.quaternion); s.setScalar(size * 0.022 * tall * z);
      fm.setMatrixAt(i, new THREE.Matrix4().compose(p, q, s));
    });
    fm.instanceMatrix.needsUpdate = true;
  };
})();

function sky(g, W, H, r) {
  const back = g.createLinearGradient(0, 0, 0, H); back.addColorStop(0, '#6c84c8'); back.addColorStop(0.5, '#c8c4d8'); back.addColorStop(1, '#f0d4a8'); g.fillStyle = back; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3000; i++) { g.fillStyle = pick(r, ['#fff0d0', '#a8c4f0', '#f4bca0', '#b4a0d8', '#d8e8c0']); g.globalAlpha = 0.5; g.beginPath(); g.arc(r() * W, r() * H, W * (0.002 + r() * 0.004), 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}

export default {
  ground: 0, dust: [0.05, 0.08, '#fff0c8'],
  floor: Object.fromEntries(Object.keys(FLOORS).concat('main').map((k) => [k, ['#ffffff', '#f4ece8']])),
  rail: { color: '#6c4c8c', roughness: 0.8 },
  trim: null, skirt: 0.5, thick: 0.25,
  mat, side, rails, mover, check, goal, sky, build, mood,
};
