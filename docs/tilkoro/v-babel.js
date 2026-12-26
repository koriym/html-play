// 雲まで積んだ塔の見た目。油絵の板のような色で、冬の朝の雪の丘から夕焼けの塔の上まで。どの場所にも小さな人の暮らしがある。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180, C = (h) => new THREE.Color(h);
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const R = rng(1563), rr = (a, b) => a + R() * (b - a), pick = (l) => l[Math.floor(R() * l.length)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---- 色を頂点に焼いて1つの形にまとめる ---- */
const D = new THREE.Object3D(); D.rotation.order = 'YXZ';
function piece(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
  for (let i = 0; i < n; i++) k.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
const prim = (k, f) => once('p' + k, f);
const BOX = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top = 1) => prim('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const CONE = (n) => prim('cone' + n, () => new THREE.ConeGeometry(1, 1, n));
const BALL = (d = 0) => prim('ball' + d, () => new THREE.IcosahedronGeometry(1, d));

// 絵の具の板。世界の座標で濃淡のむらと細いひびを入れる
function oil(m, brick = 0) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOil;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 oilP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        oilP = instanceMatrix * oilP;
        #endif
        vOil = (modelMatrix * oilP).xyz - modelMatrix[3].xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOil;
      float oh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float on(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(oh(i), oh(i+vec3(1,0,0)), f.x), mix(oh(i+vec3(0,1,0)), oh(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(oh(i+vec3(0,0,1)), oh(i+vec3(1,0,1)), f.x), mix(oh(i+vec3(0,1,1)), oh(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float blot = on(vOil * 1.7) * .6 + on(vOil * 6.3) * .4;
        diffuseColor.rgb *= .80 + .40 * blot;
        ${brick ? `float row = floor(vOil.y * 2.6), u = (vOil.x + vOil.z) * 1.25 + mod(row, 2.) * .5;
        float joint = max(step(fract(vOil.y * 2.6), .1), step(fract(u), .06));
        diffuseColor.rgb *= (1. - .34 * joint) * (.86 + .28 * oh(vec3(floor(u), row, 1.)));` : ''}`);
  };
  m.customProgramCacheKey = () => 'oil' + brick;
  return m;
}
const std = (o = {}) => oil(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, flatShading: true, ...o }));
const M0 = () => once('m0', () => std());
const MS = () => once('ms', () => std({ flatShading: false, side: THREE.DoubleSide }));
const MB = () => once('mb', () => oil(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true }), 1));
const GLOW = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true }));

class Bag {
  constructor() { this.l = []; }
  add(geo, color, ...a) { this.l.push(piece(geo, color, ...a)); return this; }
  box(c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 6, rx = 0, rz = 0, top = 1) { return this.add(CYL(n, top), c, x, y, z, rx, 0, rz, r, h, r); }
  cone(c, x, y, z, r, h, n = 6, rx = 0, ry = 0) { return this.add(CONE(n), c, x, y, z, rx, ry, 0, r, h, r); }
  ball(c, x, y, z, rx, ry = rx, rz = rx, d = 0) { return this.add(BALL(d), c, x, y, z, 0, 0, 0, rx, ry, rz); }
  stick(c, a, b, r, n = 4) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const g = piece(CYL(n, 0.8), c, 0, 0, 0, 0, 0, 0, r, len, r);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); this.l.push(g); return this;
  }
  mesh(m = M0(), cast = true) {
    const o = new THREE.Mesh(this.l.length ? mergeGeometries(this.l) : new THREE.BufferGeometry(), m);
    o.castShadow = cast; o.receiveShadow = true; return o;
  }
}

/* ---- 小さな人 ---- */
const CLOTH = ['#a8452e', '#5a6b46', '#b98a3e', '#6b4a36', '#3f5a68', '#d8c9a0', '#8a2f24', '#77603f'];
const SKIN = '#d9a580', DARK = '#3a2a20', HOSE = '#5a4434';
// body は服の色で塗り分け、rest は肌・帽子・脚
function pose(name) {
  if (name.startsWith('near')) return nearPose(name);
  const body = new Bag(), rest = new Bag(), W = '#ffffff';
  const head = (x, y, z) => { rest.ball(SKIN, x, y, z, 0.13); rest.ball(DARK, x - 0.045, y + 0.01, z + 0.12, 0.018); rest.ball(DARK, x + 0.045, y + 0.01, z + 0.12, 0.018); rest.cyl('#e8ddc0', x, y + 0.1, z - 0.01, 0.14, 0.09, 7, 0, 0, 0.7); };
  const legs = (dz = 0) => { for (const s of [-1, 1]) { rest.cyl(HOSE, s * 0.08, 0.14, s * dz, 0.055, 0.28, 5); rest.box(DARK, s * 0.08, 0.025, s * dz + 0.035, 0.09, 0.05, 0.14); } };
  const arm = (a, b) => { body.stick(W, a, b, 0.055); rest.ball(SKIN, ...b, 0.045); };
  if (name === 'bend') {
    legs(0.07); body.add(CYL(7, 0.65), W, 0, 0.42, 0.12, 1.05, 0, 0, 0.2, 0.44, 0.2); head(0, 0.56, 0.42);
    for (const s of [-1, 1]) arm([s * 0.14, 0.5, 0.2], [s * 0.1, 0.16, 0.45]);
  } else if (name === 'sit') {
    for (const s of [-1, 1]) { rest.box(HOSE, s * 0.08, 0.2, 0.14, 0.1, 0.1, 0.3); rest.cyl(HOSE, s * 0.08, 0.1, 0.28, 0.05, 0.2, 5); }
    body.cyl(W, 0, 0.4, 0, 0.2, 0.42, 7, 0, 0, 0.6); head(0, 0.72, 0); for (const s of [-1, 1]) arm([s * 0.14, 0.55, 0], [s * 0.11, 0.36, 0.24]);
  } else if (name === 'lie') {
    body.add(CYL(7, 0.65), W, 0, 0.13, 0, Math.PI / 2, 0, 0, 0.19, 0.5, 0.13); head(0, 0.14, 0.36); for (const s of [-1, 1]) rest.box(HOSE, s * 0.08, 0.08, -0.4, 0.1, 0.1, 0.36);
    for (const s of [-1, 1]) arm([s * 0.17, 0.16, 0.14], [s * 0.3, 0.06, -0.1]);
  } else {
    legs(name === 'walk' || name === 'carry' ? 0.09 : 0); body.cyl(W, 0, 0.47, 0, 0.21, 0.44, 7, 0, 0, 0.6); head(0, 0.8, 0);
    if (name === 'carry') { for (const s of [-1, 1]) arm([s * 0.14, 0.62, 0], [s * 0.2, 0.98, 0]); rest.box('#c9b48a', 0, 1.06, 0, 0.46, 0.22, 0.28); }
    else if (name === 'up') { for (const s of [-1, 1]) arm([s * 0.14, 0.62, 0], [s * 0.36, 0.98, 0.04]); rest.ball(DARK, 0, 0.745, 0.125, 0.035, 0.045, 0.02); }
    else for (const s of [-1, 1]) arm([s * 0.14, 0.62, 0], [s * 0.25, 0.34, name === 'walk' ? s * 0.16 : 0.05]);
  }
  return [mergeGeometries(body.l), mergeGeometries(rest.l)];
}

// 寄って見る人。顔（目・鼻・口・ほお）と帽子と前掛けを付ける
function nearPose(name) {
  const body = new Bag(), rest = new Bag(), W = '#ffffff', sit = name[4] === 'S', b2 = name.endsWith('b'), hy = sit ? 0.74 : 0.85;
  const arm = (a, b) => { body.stick(W, a, b, 0.065, 5); rest.ball(SKIN, ...b, 0.055); };
  if (sit) {
    for (const s of [-1, 1]) { rest.box(HOSE, s * 0.09, 0.2, 0.14, 0.11, 0.11, 0.3); rest.cyl(HOSE, s * 0.09, 0.1, 0.28, 0.055, 0.2, 5); }
    body.cyl(W, 0, 0.39, 0, 0.22, 0.42, 8, 0, 0, 0.62);
    if (b2) { arm([-0.16, 0.54, 0], [-0.1, 0.55, 0.24]); arm([0.16, 0.54, 0], [0.13, 0.7, 0.2]); rest.cyl('#8a623c', 0.13, 0.73, 0.21, 0.055, 0.11, 7); }
    else for (const s of [-1, 1]) arm([s * 0.16, 0.54, 0], [s * 0.13, 0.4, 0.27]);
  } else {
    for (const s of [-1, 1]) { rest.cyl(HOSE, s * 0.09, 0.14, b2 ? s * 0.08 : 0, 0.06, 0.28, 5); rest.box(DARK, s * 0.09, 0.025, (b2 ? s * 0.08 : 0) + 0.035, 0.1, 0.05, 0.15); }
    body.cyl(W, 0, 0.5, 0, b2 ? 0.3 : 0.23, 0.48, 8, 0, 0, b2 ? 0.42 : 0.6);
    arm([-0.16, 0.66, 0], [-0.38, b2 ? 0.62 : 1.02, 0.04]); arm([0.16, 0.66, 0], [0.38, b2 ? 0.98 : 0.6, 0.06]);
  }
  rest.box(b2 ? '#e8e0cc' : '#d9cba6', 0, sit ? 0.34 : 0.43, sit ? 0.2 : b2 ? 0.25 : 0.19, 0.19, 0.26, 0.02).cyl('#efe8d8', 0, hy - 0.16, 0, 0.12, 0.05, 8);
  rest.add(prim('face', () => new THREE.SphereGeometry(1, 8, 5)), SKIN, 0, hy, 0, 0, 0, 0, 0.165, 0.165, 0.16);
  for (const s of [-1, 1]) rest.ball(DARK, s * 0.058, hy + 0.025, 0.152, 0.024).ball('#c8705a', s * 0.098, hy - 0.035, 0.128, 0.032, 0.026, 0.02);
  rest.ball('#c98a68', 0, hy - 0.012, 0.172, 0.028, 0.038, 0.03).box('#6a241c', 0, hy - 0.072, 0.146, b2 ? 0.07 : 0.085, b2 ? 0.045 : 0.022, 0.02);
  if (b2) rest.ball('#efe8d8', 0, hy + 0.08, -0.03, 0.19, 0.13, 0.19);
  else rest.ball('#6a3a22', 0, hy + 0.045, -0.045, 0.175, 0.15, 0.16).cyl('#7a2a1e', 0, hy + 0.14, 0, 0.19, 0.045, 9).cyl('#7a2a1e', 0, hy + 0.19, -0.01, 0.12, 0.09, 8, 0, 0, 0.7);
  return [mergeGeometries(body.l), mergeGeometries(rest.l)];
}

class Folk {
  constructor() { this.list = []; }
  // fn(t, s) は s.x/y/z/ry/rx/rz を書き換える。無ければ立ったまま
  add(kind, x, y, z, ry = 0, fn = null, sc = 1, color = pick(CLOTH)) { this.list.push({ kind, x, y, z, ry, fn, sc, color, ph: R() * TAU }); return this; }
  build(group, anim, goal) {
    const kinds = {}, o = new THREE.Object3D(), s = {};
    // 村側と塔側に分け、画面の外の組は描かない
    for (const p of this.list) (kinds[p.kind + (p.z > 12 ? '|snow' : p.z > -45 ? '' : '|far')] ||= []).push(p);
    const mk = (kind, list) => pose(kind).map((g, k) => {
      const im = new THREE.InstancedMesh(g, M0(), list.length); im.castShadow = false; im.receiveShadow = true;
      if (!k) list.forEach((p, i) => im.setColorAt(i, C(p.color)));
      group.add(im); return im;
    });
    const put = (ms, i, p, q) => {
      o.position.set(q.x, q.y, q.z); o.rotation.set(q.rx, q.ry, q.rz, 'YXZ'); o.scale.setScalar(p.sc * 1.05); o.updateMatrix();
      ms[0].setMatrixAt(i, o.matrix); ms[1].setMatrixAt(i, o.matrix);
    };
    const pose0 = (p, t) => { s.x = p.x; s.y = p.y; s.z = p.z; s.ry = p.ry; s.rx = 0; s.rz = 0; p.fn?.(t + p.ph, s); return s; };
    const sets = Object.entries(kinds).map(([kind, list]) => { const ms = mk(kind.split('|')[0], list), box = new THREE.Box3();
      list.forEach((p, i) => { const q = pose0(p, 0); put(ms, i, p, q); box.expandByPoint(o.position); });
      const sphere = box.getBoundingSphere(new THREE.Sphere()); sphere.radius += 6; for (const m of ms) m.boundingSphere = sphere;
      return [ms, list]; });
    const sing = mk('up', this.list); for (const m of sing) { m.visible = false; m.frustumCulled = false; }
    let was = false, frame = 0;
    anim.push((t, w) => {
      if (w.done !== was) { was = w.done; for (const [ms] of sets) for (const m of ms) m.visible = !was; for (const m of sing) m.visible = was; }
      if (was) {
        // 全員が仕事の手を止めて、塔の上を向いて同じ歌をうたう
        this.list.forEach((p, i) => { const q = pose0(p, p.at ?? 0); q.ry = Math.atan2(goal[0] - q.x, goal[1] - q.z); q.rx = -0.12; q.rz = Math.sin(t * 2.6 + q.x * 0.1) * 0.13; q.y += Math.abs(Math.sin(t * 2.6)) * 0.04; put(sing, i, p, q); });
        for (const m of sing) m.instanceMatrix.needsUpdate = true; return;
      }
      frame++;
      for (const [ms, list] of sets) {
        list.forEach((p, i) => { if (!p.fn || (i + frame) % 2) return; p.at = t; put(ms, i, p, pose0(p, t)); });
        for (const m of ms) m.instanceMatrix.needsUpdate = true;
      }
    });
  }
}

/* 動き方 */
// a と b の間を行き来する
const pace = (a, b, v, bob = 0.04) => {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
  return (t, s) => { const q = (t * v / len) % 2, k = q < 1 ? q : 2 - q; s.x = a[0] + (b[0] - a[0]) * k; s.y = a[1] + (b[1] - a[1]) * k + Math.abs(Math.sin(t * 7)) * bob; s.z = a[2] + (b[2] - a[2]) * k; s.ry = Math.atan2(b[0] - a[0], b[2] - a[2]) + (q < 1 ? 0 : Math.PI); };
};
const circle = (cx, cz, r, v, hop = 0) => (t, s) => { const a = t * v; s.x = cx + Math.cos(a) * r; s.z = cz + Math.sin(a) * r; s.ry = v > 0 ? -a : Math.PI - a; s.y += Math.abs(Math.sin(t * 6)) * hop; s.rz = -0.12 * Math.sign(v); };
const work = (amp = 0.45, v = 3) => (t, s) => { s.rx = Math.max(0, Math.sin(t * v)) * amp; };
const breathe = (t, s) => { s.y += Math.sin(t * 1.5) * 0.012; };
// けんかして、そっぽを向いて、また仲直り
const quarrel = (side) => (t, s) => { const q = (t * 0.11) % 1; if (q < 0.45) { s.rx = 0.16 + Math.sin(t * 11 + side) * 0.14; } else if (q < 0.75) s.ry += Math.PI; else { s.rz = side * 0.16; s.x += Math.sin(s.ry) * 0.09; s.z += Math.cos(s.ry) * 0.09; s.y += Math.abs(Math.sin(t * 5)) * 0.05; } };

/* ---- 道具 ---- */
const WOOD = '#6e4a2e', WOOD2 = '#8a623c', STONE = '#b7a684', SNOW = '#e9ebe4', BRICK = '#9a4a30', GOLD = '#c9a04a';
function tree(b, x, y, z, h, snow) {
  b.stick(WOOD, [x, y, z], [x + 0.05, y + h * 0.55, z], h * 0.07, 6);
  const br = (p, len, a, up, n) => {
    const q = [p[0] + Math.cos(a) * len, p[1] + up, p[2] + Math.sin(a) * len]; b.stick('#4e3524', p, q, 0.015 + n * 0.022, 4);
    if (n > 0) for (let i = 0; i < 3; i++) br(q, len * 0.6, a + rr(-1.4, 1.4), up * rr(0.4, 0.9), n - 1);
    else if (snow) b.ball(SNOW, q[0], q[1] + 0.03, q[2], 0.07, 0.04, 0.07);
    else b.ball(pick(['#6d7436', '#8a7a34', '#5d6a38']), q[0], q[1], q[2], h * 0.13, h * 0.09, h * 0.13);
  };
  for (let i = 0; i < 4; i++) br([x, y + h * (0.35 + i * 0.07), z], h * 0.24, i * 1.9 + rr(0, 1), h * 0.22, 1);
}
// 冬の裸の木。枝先まで細く分かれる
function bare(b, x, y, z, h) {
  b.stick('#3a2a22', [x, y, z], [x + 0.08, y + h * 0.6, z], h * 0.085, 6).ball(SNOW, x, y + 0.04, z, h * 0.14, h * 0.05, h * 0.14);
  const br = (p, len, a, up, n) => {
    const q = [p[0] + Math.cos(a) * len, p[1] + up, p[2] + Math.sin(a) * len]; b.stick('#33261f', p, q, 0.012 + n * 0.024, 3);
    if (n > 0) for (let i = 0; i < 3; i++) br(q, len * 0.62, a + (i - 1) * 1.1 + rr(-0.4, 0.4), up * rr(0.5, 1), n - 1);
  };
  for (let i = 0; i < 4; i++) br([x + 0.05, y + h * (0.34 + i * 0.085), z], h * 0.22, i * 1.7 + rr(0, 1), h * 0.2, 2);
}
const lumpy = () => prim('lumpy', () => { const g = new THREE.IcosahedronGeometry(1, 0), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 0.78 + 0.4 * Math.abs(Math.sin(x * 12.3 + y * 7.1 + z * 9.7)); a.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g; });
// 遠い雪山。岩の肌に雪がかぶる
function peak(b, x, y, z, r, h) {
  const g = new THREE.ConeGeometry(r, h, 11, 6).toNonIndexed(), a = g.attributes.position, c = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) { let X = a.getX(i), Y = a.getY(i), Z = a.getZ(i); const t = Y / h + 0.5, n = Math.sin(X * 3.1 + Z * 1.7 + Y * 2.3) * Math.cos(Z * 2.9 - Y); if (t < 0.99) { const k = 1 + 0.28 * n; X *= k; Z *= k; Y += n * h * 0.04; } a.setXYZ(i, X + x, Y + y + h / 2, Z + z); }
  for (let i = 0; i < a.count; i += 3) { const t = ((a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3 - y) / h, k = C(t + Math.sin(i * 1.7) * 0.17 > 0.5 ? '#dfe6e6' : i % 9 ? '#5f7078' : '#6e7c7e'); for (let j = 0; j < 3; j++) k.toArray(c, (i + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); b.l.push(g);
}
function house(b, x, y, z, w, d, h, ry, roof, wall = pick(['#c9a878', '#b88a60', '#a86a48', '#d8c498'])) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  b.box(wall, x, y + h / 2, z, w, h, d, ry);
  const half = Math.hypot(d / 2, h * 0.55), ang = Math.atan2(h * 0.55, d / 2);
  for (const k of [-1, 1]) { const [px, pz] = at(0, k * d / 4); b.add(BOX(), roof, px, y + h + h * 0.29, pz, k * ang, ry, 0, w + 0.3, 0.14, half + 0.15); }
  for (const k of [-1, 1]) { const [px, pz] = at(k * w / 2 * 0.99, 0); b.add(CONE(4), wall, px, y + h + h * 0.26, pz, 0, ry, 0, 0.04, h * 0.55, d * 0.5); }
  const [dx, dz] = at(w * 0.18, d / 2 + 0.02); b.box(DARK, dx, y + 0.35, dz, 0.34, 0.7, 0.04, ry);
  for (const u of [-0.3, 0.38]) { const [px, pz] = at(w * u, d / 2 + 0.02); b.box('#2e2a24', px, y + h * 0.72, pz, 0.24, 0.26, 0.04, ry); b.box(WOOD2, px, y + h * 0.72 - 0.15, pz, 0.32, 0.05, 0.08, ry); }
  const [cx, cz] = at(-w * 0.28, 0); b.box(BRICK, cx, y + h * 1.62, cz, 0.24, 0.6, 0.24, ry);
}
const barrel = (b, x, y, z, s = 1, tilt = 0) => { b.cyl(WOOD2, x, y + 0.3 * s, z, 0.24 * s, 0.6 * s, 8, tilt); for (const k of [0.12, 0.48]) b.cyl(DARK, x, y + k * s, z, 0.255 * s, 0.05 * s, 8, tilt); };
// 麦の束。胴をしばり、穂が四方へ重く垂れる
const sheaf = (b, x, y, z, s = 1) => {
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + x, c = Math.cos(a), n = Math.sin(a), at = (r, h) => [x + c * r * s, y + h * s, z + n * r * s], k = 0.2 + (i % 3) * 0.05;
    b.stick(i % 2 ? '#c9a04a' : '#b08a3c', at(k, 0), at(0.06, 0.42), 0.035 * s, 3).stick('#d0a850', at(0.06, 0.42), at(k + 0.05, 0.82 + (i % 3) * 0.05), 0.03 * s, 3);
    b.add(prim('ear', () => new THREE.OctahedronGeometry(1)), i % 2 ? '#e6b852' : '#d8a23e', ...at(k + 0.17, 0.72 + (i % 3) * 0.05), n * 0.7, 0, -c * 0.7 + 0, 0.06 * s, 0.16 * s, 0.06 * s); }
  b.cyl(WOOD, x, y + 0.42 * s, z, 0.11 * s, 0.09 * s, 7);
};
const hen = (b, x, y, z, ry, c = '#d8c9a8') => { const s = Math.sin(ry), k = Math.cos(ry); b.ball(c, x, y + 0.13, z, 0.11, 0.1, 0.12); b.ball(c, x + s * 0.11, y + 0.24, z + k * 0.11, 0.055); b.cone('#c8902e', x + s * 0.18, y + 0.23, z + k * 0.18, 0.025, 0.07, 4, Math.PI / 2, ry); b.box('#a8352a', x + s * 0.11, y + 0.31, z + k * 0.11, 0.02, 0.05, 0.06, ry); b.cone(c, x - s * 0.13, y + 0.2, z - k * 0.13, 0.06, 0.16, 4, -0.8, ry); };
const dog = (b, x, y, z, ry, c = '#7a5434') => { const s = Math.sin(ry), k = Math.cos(ry); b.box(c, x, y + 0.27, z, 0.18, 0.18, 0.46, ry); b.ball(c, x + s * 0.3, y + 0.4, z + k * 0.3, 0.11); b.box(c, x + s * 0.42, y + 0.37, z + k * 0.42, 0.08, 0.07, 0.13, ry); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(c, x + u * 0.07 * k + v * 0.17 * s, y + 0.09, z - u * 0.07 * s + v * 0.17 * k, 0.05, 0.2, 0.05, ry); b.stick(c, [x - s * 0.23, y + 0.32, z - k * 0.23], [x - s * 0.36, y + 0.52, z - k * 0.36], 0.03); };
// 動く小物は1つの形にして、まとめて動かす
function flock(group, anim, geoBag, spots) {
  const im = new THREE.InstancedMesh(mergeGeometries(geoBag.l), M0(), spots.length), o = new THREE.Object3D(); im.frustumCulled = false; group.add(im);
  anim.push((t) => { spots.forEach((p, i) => { const s = { x: p[0], y: p[1], z: p[2], ry: 0, rx: 0, rz: 0 }; p[3](t + i * 1.3, s); o.position.set(s.x, s.y, s.z); o.rotation.set(s.rx, s.ry, s.rz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
}

/* ---- 地面 ---- */
function terrain(lv) {
  // 道の下は必ず道より低くする
  const floor = new Map(), key = (x, z) => Math.floor(x / 2) + ',' + Math.floor(z / 2);
  const note = (x, z, h) => { const k = key(x, z); floor.set(k, Math.min(floor.get(k) ?? 99, h)); };
  for (const c of lv.cells.values()) note(c.x + 0.5, c.z + 0.5, Math.min(...c.h));
  for (const s of lv.sheets) for (const p of s.pts) note(p[0], p[2], p[1]);
  const base = (x, z) => {
    if (z > 14) {
      // 雪の丘と、その奥に見下ろす谷の池
      const hill = Math.max(1, Math.min(11.2, 4.2 + (z - 30) * 0.27)), pond = Math.hypot((x + 15) / 10, (z - 33) / 15);
      const side = hill - Math.max(0, Math.abs(x) - 7) * 0.45;
      const bank = clamp01((pond - 0.95) / 0.4); return pond < 0.95 ? 0.7 : 0.7 + bank * (-0.7) + bank * Math.max(1.1, z < 30 ? 4.4 - Math.max(0, -x - 5) * 0.8 - Math.max(0, x - 8) * 0.3 : side - (x < 0 ? Math.max(0, -x - 3) * 0.5 : 0));
    }
    if (z > -31) return x > -44 ? 3.9 - Math.max(0, z - 8) * 0 : 3.9 - (-44 - x) * 0.3;
    // 港。岸壁は水の中に立つ
    if (Math.hypot(x + 19, z + 86) < 23) return 2.1;
    return x < -48 || x > -23 ? 1.9 : 0.4;
  };
  return (x, z) => {
    let h = base(x, z);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const f = floor.get(key(x + i * 1.6, z + j * 1.6)); if (f !== undefined && f < 9) h = Math.min(h, f - 0.55); }
    return h;
  };
}
const WATER = 1.15;
function tone(x, z, h) {
  if (h < WATER - 0.2) return C('#4a5648');
  const snow = clamp01((z - 10) / 7), d = Math.hypot(x + 19, z + 86);
  let c = C('#857a48');
  if (z < 2 && x < -4 && z > -30) c = C('#a8884a');
  if (z < -8.3 && z > -13.6 && x < -4.5 && x > -30) c = C('#86663a');
  if (z < -12 && x < -26) c = C('#8a6c46');
  if (z < -31) c = C(x > -40 && x < -24 ? '#8c7c62' : '#746c42');
  if (d < 23) c = C('#9c8660');
  const n = Math.sin(x * 0.53 + Math.sin(z * 0.31) * 2) + Math.sin(z * 0.47 + x * 0.21);
  c.offsetHSL(0.012 * n, 0, 0.035 * n);
  return c.lerp(C('#c9d2cf').offsetHSL(0, 0, 0.02 * n), snow);
}

/* ---- 景色 ---- */
function build(kit) {
  const { group, anim, lv, base: root } = kit, ground = terrain(lv), folk = new Folk();
  const bag = () => new Bag(), done = (b, cast = true) => { const m = b.mesh(M0(), cast); group.add(m); return m; };
  const Y = ground;

  // 地面
  { const step = 2, x0 = -76, x1 = 34, z0 = -126, z1 = 76, nx = (x1 - x0) / step, nz = (z1 - z0) / step;
    for (let cz = 0; cz < nz; cz += 20) {
      const pos = [], col = [];
      for (let i = 0; i < nx; i++) for (let j = cz; j < Math.min(nz, cz + 20); j++) {
        const P = [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]].map(([a, b]) => { const x = x0 + (i + a) * step, z = z0 + (j + b) * step; return [x, Y(x, z), z]; });
        for (const p of P) { const c = tone(p[0], p[2], p[1]); pos.push(...p); col.push(c.r, c.g, c.b); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, M0()); m.receiveShadow = true; group.add(m);
    } }
  // 水
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), once('water', () => oil(new THREE.MeshStandardMaterial({ color: '#4d6660', roughness: 0.25, metalness: 0.2 })))); w.position.set(-22, WATER - 0.2, -25); group.add(w);
    const g = new Bag(); for (let i = 0; i < 90; i++) { const x = rr(-60, 6), z = rr(-108, -32); if (Y(x, z) < 0.7) g.box('#b9c4ae', x, WATER - 0.17, z, rr(0.4, 1.3), 0.02, 0.06, -Math.PI / 4); } done(g, false); }

  /* 1. 雪の丘 */
  { const b = bag();
    for (const [x, z] of [[-6, 58], [6.5, 52], [-5, 49], [9, 44], [-9, 41], [8, 36], [6, 29], [-10, 55], [11, 58], [-7, 29.5], [12, 48]]) tree(b, x, Y(x, z), z, rr(2.2, 3.4), true);
    house(b, -7.5, Y(-7.5, 52), 52, 2.6, 2, 1.5, 0.4, SNOW);
    for (const [x, z, h] of [[-5.2, 53.5, 4.2], [-6.6, 45, 3.6], [6.8, 56.5, 4], [7.6, 47, 4.6], [-7.8, 36, 4], [5.4, 33.5, 3.4], [-9.5, 58, 4.4]]) bare(b, x, Y(x, z), z, h);
    const soft = new Bag();
    // 遠い山
    for (const [x, z, r, h] of [[-36, 36, 7, 9], [-30, 27, 5, 6.5], [-42, 47, 8, 11], [-34, 56, 6, 7], [20, 30, 7, 9], [26, 45, 8, 11], [16, 17, 5, 6], [-24, 62, 6, 7.5]]) peak(soft, x, Y(x, z) - 0.6, z, r, h);
    // 道の縁の柔らかい雪と、歩いた足あと
    { const P = lv.sheets.find((s) => s.skin === 'snowroad'), road = Array.from({ length: 71 }, (_, i) => P.line(i / 70));
      for (let i = 0; i < road.length - 1; i++) {
        const [x0, y0, z0] = road[i], [x1, y1, z1] = road[i + 1], len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len, ry = Math.atan2(x1 - x0, z1 - z0);
        for (let q = 0; q < len; q += 0.42) {
          const x = x0 + (x1 - x0) * q / len, y = y0 + (y1 - y0) * q / len, z = z0 + (z1 - z0) * q / len, top = y + 0.55 * 1.7 * 1.7;
          for (const e of [-1, 1]) { const o = e * rr(1.74, 1.9), k = rr(0.17, 0.3); soft.add(lumpy(), pick([SNOW, '#dfe6ea', '#eef0ea']), x + nx * o, top - 0.06 + rr(-0.05, 0.03), z + nz * o, rr(0, 3), rr(0, 3), 0, k, k * 0.62, k); }
        }
        for (let q = 0.15; q < len; q += 0.36) for (const [off, sz] of [[-0.95, 1], [0.8, 0.6]]) {
          const n = Math.floor((q + i * len) / 0.36), e = off + (n % 2 ? 0.11 : -0.11) + Math.sin(i * 1.3 + q) * 0.08, x = x0 + (x1 - x0) * q / len + nx * e, z = z0 + (z1 - z0) * q / len + nz * e, y = y0 + (y1 - y0) * q / len + 0.55 * e * e + 0.016;
          soft.add(prim('print', () => new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2)), '#8497ac', x, y, z, Math.atan(-1.1 * e) * Math.cos(ry), ry, Math.atan(1.1 * e), 0.065 * sz, 1, 0.11 * sz);
        }
      }
    }
    done(soft, false);
    // 鳥の群れ（からす）
    { const wing = new Bag(); wing.box('#1c1a1e', 0, 0, 0, 0.11, 0.08, 0.34).box('#1c1a1e', 0.24, 0.07, -0.02, 0.4, 0.025, 0.15, 0, 0, 0.45).box('#1c1a1e', -0.24, 0.07, -0.02, 0.4, 0.025, 0.15, 0, 0, -0.45).ball('#1c1a1e', 0, 0.03, 0.2, 0.065);
      const sets = [[-4.5, 47, 11, 5.2, 9], [5, 34, 8.5, 4, 7], [-13, 33, 4.5, 6, 6]];
      for (const g of wing.l) g.scale(0.55, 0.55, 0.55);
      flock(group, anim, wing, sets.flatMap(([cx, cz, cy, r, n], k) => Array.from({ length: n }, (_, i) => [cx, cy, cz, (t, s) => { const a = t * 0.5 + i * 0.37 + k * 2, q = r + (i % 3) * 0.7; s.x = cx + Math.cos(a) * q; s.z = cz + Math.sin(a) * q * 1.4; s.y = cy + Math.sin(t * 1.7 + i) * 0.4 + (i % 4) * 0.35; s.ry = -a; s.rz = Math.sin(t * 8 + i * 2) * 0.3; }])));
      for (const [x, z, h] of [[-5.2, 53.5, 4.2], [7.6, 47, 4.6], [6.8, 56.5, 4]]) for (let i = 0; i < 4; i++) b.ball('#1c1a1e', x + rr(-0.8, 0.8), Y(x, z) + h * rr(0.75, 0.9), z + rr(-0.8, 0.8), 0.09, 0.1, 0.16);
    }
    // 洗濯物を干す人
    const ly = Y(-5.6, 44.5); for (const z of [43, 46]) b.cyl(WOOD, -5.6, Y(-5.6, z) + 0.6, z, 0.05, 1.2, 5);
    b.stick(DARK, [-5.6, Y(-5.6, 43) + 1.15, 43], [-5.6, Y(-5.6, 46) + 1.15, 46], 0.012);
    for (let i = 0; i < 5; i++) b.box(pick(['#e8e4d8', '#a8452e', '#5a6b46']), -5.6, Y(-5.6, 43.4 + i * 0.55) + 0.85, 43.4 + i * 0.55, 0.03, 0.55, 0.36);
    folk.add('walk', -5.2, ly, 45, -Math.PI / 2, pace([-5.1, Y(-5.1, 43.5), 43.5], [-5.1, Y(-5.1, 45.8), 45.8], 0.5));
    // 雪合戦
    for (const [x, z, ry] of [[5.6, 46.5, Math.PI], [5.8, 42.5, 0]]) { folk.add('walk', x, Y(x, z), z, ry, work(0.5, 4)); b.ball(SNOW, x + 0.35, Y(x, z) + 0.08, z, 0.12); }
    const balls = new Bag(); balls.ball(SNOW, 0, 0, 0, 0.1);
    flock(group, anim, balls, [0, 1].map((i) => [5.7, Y(5.7, 44.5), 44.5, (t, s) => { const q = (t * 0.9) % 1; s.z += (i ? -1 : 1) * (q * 3.6 - 1.8); s.y += 0.7 + Math.sin(q * Math.PI) * 0.9; s.x += i * 0.3; }]));
    // 雪だるまと子ども
    b.ball(SNOW, -5, Y(-5, 57) + 0.4, 57, 0.45, 0.45, 0.45, 1).ball(SNOW, -5, Y(-5, 57) + 1, 57, 0.28, 0.28, 0.28, 1).cone('#b0602e', -4.7, Y(-5, 57) + 1.02, 57, 0.05, 0.25, 5, 0, 0).cyl(DARK, -5, Y(-5, 57) + 1.28, 57, 0.2, 0.2, 8);
    folk.add('up', -4.2, Y(-4.2, 56.6), 56.6, -1.2, (t, s) => { s.y += Math.abs(Math.sin(t * 4)) * 0.15; }, 0.7);
    // そりで滑る子
    const sled = new Bag(); sled.box(WOOD2, 0, 0.1, 0, 0.36, 0.08, 0.7); for (const s of [-1, 1]) sled.box(DARK, s * 0.15, 0.03, 0.03, 0.04, 0.06, 0.8); sled.cyl('#a8452e', 0, 0.36, -0.05, 0.14, 0.34, 7, 0, 0, 0.6).ball(SKIN, 0, 0.62, -0.05, 0.11).cone('#5a6b46', 0, 0.76, -0.05, 0.12, 0.18, 6);
    const run = (x, z0, z1) => (t, s) => { const q = (t * 0.16) % 1; s.x = x + Math.sin(q * 9) * 0.4; s.z = z0 + (z1 - z0) * q * q; s.y = Y(s.x, s.z) + 0.05; s.ry = Math.PI; s.rx = -0.25; };
    flock(group, anim, sled, [[6.6, 0, 0, run(6.6, 57, 40)], [8.6, 0, 0, run(8.6, 50, 32)], [-8.4, 0, 0, run(-8.4, 50, 38)]]);
    // 薪を背負う男と、狩りから戻る三人と犬
    for (let i = 0; i < 3; i++) { const a = [4.6 + i * 0.5, 0, 56 - i * 1.3], w = pace([a[0], 0, 56 - i * 1.3], [a[0] + 1.5, 0, 36 - i * 1.3], 0.6); folk.add('walk', a[0], 0, a[2], 0, (t, s) => { w(t * 0 + s.x + tNow - i, s); s.y = Y(s.x, s.z); }, 1, '#4a3a2a'); }
    let tNow = 0; anim.push((t) => { tNow = t; });
    const hound = new Bag(); dog(hound, 0, 0, 0, 0);
    flock(group, anim, hound, [0, 1].map((i) => [0, 0, 0, (t, s) => { pace([4 + i, 0, 55], [5.6 + i, 0, 35], 0.6, 0.02)(tNow + 2 + i, s); s.y = Y(s.x, s.z); }]));
    // 谷の池で遊ぶ豆粒のような人
    const ice = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), once('pondice', () => oil(new THREE.MeshStandardMaterial({ color: '#8fb4ac', roughness: 0.18, metalness: 0.2 })))); ice.scale.set(10.4, 1, 15.4); ice.position.set(-15, WATER - 0.11, 33); ice.receiveShadow = true; group.add(ice);
    for (let i = 0; i < 34; i++) { const x = -15 + rr(-7.5, 7.5), z = 33 + rr(-12, 12), v = rr(0.4, 1.2) * (R() < 0.5 ? -1 : 1); if (i < 24) folk.add('walk', x, 0.95, z, 0, circle(x, z, rr(0.4, 1.6), v), 0.62); else if (i < 28) folk.add('lie', x, 0.95, z, rr(0, TAU), (t, s) => { s.ry += Math.sin(t) * 0.4; }, 0.62); else folk.add('sit', x, 0.95, z, rr(0, TAU), circle(x, z, 0.5, v * 0.5), 0.62); }
    for (let i = 0; i < 8; i++) { const a = i * 0.8; tree(b, -15 + Math.cos(a) * 12, Y(-15 + Math.cos(a) * 12, 33 + Math.sin(a) * 17), 33 + Math.sin(a) * 17, rr(1.4, 2.2), true); }
    // 柵、しげみ、薪を割る人、たき火を囲む人
    for (const [x0, z0, n] of [[4.5, 62, 7], [-11, 47, 6], [7, 38, 5]]) for (let i = 0; i < n; i++) { const x = x0 + i * 0.55, z = z0 - i * 0.25, y = Y(x, z); b.box(WOOD, x, y + 0.3, z, 0.08, 0.6, 0.08); b.stick(WOOD2, [x, y + 0.45, z], [x + 0.55, Y(x + 0.55, z - 0.25) + 0.45, z - 0.25], 0.025); }
    for (let i = 0; i < 90; i++) { const x = rr(-16, 16), z = rr(28, 68); if (Math.abs(x) < 6.5 && z < 60) continue; const y = Y(x, z); if (y < 1.5) continue; if (i % 3) for (let k = 0; k < 4; k++) b.stick('#6a5438', [x + rr(-0.15, 0.15), y, z + rr(-0.15, 0.15)], [x + rr(-0.25, 0.25), y + rr(0.2, 0.5), z + rr(-0.25, 0.25)], 0.012, 3); else b.ball('#aab4b4', x, y, z, rr(0.3, 0.8), 0.16, rr(0.3, 0.6)); }
    const kx = 7, kz = 56.5, ky = Y(kx, kz); for (let i = 0; i < 5; i++) b.stick(WOOD, [kx + Math.cos(i * 1.3) * 0.3, ky + 0.06, kz + Math.sin(i * 1.3) * 0.3], [kx, ky + 0.2, kz], 0.04); b.cone('#e8842e', kx, ky + 0.34, kz, 0.14, 0.42, 5);
    for (let i = 0; i < 4; i++) { const a = i * 1.7, x = kx + Math.cos(a) * 0.85, z = kz + Math.sin(a) * 0.85; folk.add(i % 2 ? 'sit' : 'stand', x, Y(x, z), z, -a - Math.PI / 2, breathe); }
    const cx2 = -6.4, cz2 = 61; b.cyl(WOOD2, cx2, Y(cx2, cz2) + 0.2, cz2, 0.3, 0.4, 8); folk.add('stand', cx2 + 0.6, Y(cx2 + 0.6, cz2), cz2, -Math.PI / 2, work(0.6, 3.5)); for (let i = 0; i < 7; i++) b.cyl('#9a7048', cx2 - 0.3 + (i % 4) * 0.25, Y(cx2, cz2 + 1) + 0.1 + Math.floor(i / 4) * 0.18, cz2 + 1, 0.09, 0.6, 6, Math.PI / 2);
    for (let i = 0; i < 7; i++) { const x = -27 - rr(0, 9), z = rr(18, 56); house(b, x, Y(x, z), z, 2, 1.5, 1.1, rr(-0.5, 0.5), SNOW); }
    done(b); }

  /* 2. 凍った池のふちと村 */
  { const b = bag();
    for (const [x, z] of [[5.6, 25], [6.6, 19], [-6.2, 22]]) tree(b, x, Y(x, z), z, 2.2, true);
    // 氷に穴をあけて釣る人
    b.cyl('#3c5a58', -5.6, Y(-5.6, 17) + 0.02, 17, 0.3, 0.03, 10); folk.add('sit', -6.1, Y(-6.1, 17), 17, Math.PI / 2, breathe); b.stick(WOOD, [-6, Y(-6, 17) + 0.5, 17], [-5.55, Y(-5.6, 17) + 0.8, 17], 0.015);
    const roofs = ['#8a5a34', '#a8432c', '#7a6434', '#9a4a30'];
    for (const [x, z, ry, w, h] of [[-7, 12.5, Math.PI / 2, 3, 1.8], [-7.6, 7, Math.PI / 2 + 0.15, 2.6, 2.1], [-9, 2.2, Math.PI / 2 - 0.1, 2.6, 1.7], [-6, -9.5, 0, 3, 1.8], [0, -10.5, 0.1, 3.4, 2], [-12, 8, 0.2, 2.6, 1.6], [-12, 14, 1.2, 2.6, 1.7]]) house(b, x, Y(x, z), z, w, 2.2, h, ry, pick(roofs));
    for (const [x, z] of [[9, 12], [9.5, 4], [9, -5]]) house(b, x, Y(x, z), z, 2.4, 1.8, 1.1, -Math.PI / 2, pick(roofs));
    // 枝に腰かけて、その枝を切る男
    tree(b, -5.4, Y(-5.4, 4), 4, 3.2, false); b.stick(WOOD, [-5.4, Y(-5.4, 4) + 1.6, 4], [-4.1, Y(-5.4, 4) + 1.7, 4.4], 0.09, 6);
    folk.add('sit', -4.3, Y(-5.4, 4) + 1.55, 4.35, -1.3, (t, s) => { s.rx = Math.sin(t * 5) * 0.12; }, 0.85, '#8a2f24'); b.box('#c8c8c0', -4.65, Y(-5.4, 4) + 1.82, 4.25, 0.04, 0.16, 0.45, 0.3);
    // 井戸、ベンチで昼寝、けんかと仲直り
    const wy = Y(-4.6, 9); b.cyl(STONE, -4.6, wy + 0.3, 9, 0.55, 0.6, 9).cyl('#33423e', -4.6, wy + 0.61, 9, 0.42, 0.02, 9); for (const s of [-0.5, 0.5]) b.box(WOOD, -4.6, wy + 0.9, 9 + s, 0.08, 1.2, 0.08); b.box(BRICK, -4.6, wy + 1.55, 9, 0.7, 0.12, 1.3);
    folk.add('walk', -4.6, wy, 10, Math.PI, work(0.5, 2));
    b.box(WOOD2, -4.4, Y(-4.4, 12.2) + 0.22, 12.2, 0.4, 0.1, 1.2); folk.add('lie', -4.4, Y(-4.4, 12.2) + 0.28, 12.2, 0, breathe);
    folk.add('stand', 4.4, Y(4.4, 3), 3, 0, quarrel(1), 1, '#a8452e').add('stand', 4.4, Y(4.4, 3.7), 3.7, Math.PI, quarrel(-1), 1, '#3f5a68');
    // パン屋の台、屋根ふき、粉袋かつぎ
    const by = Y(5, 8.5); b.box(WOOD2, 5, by + 0.5, 8.5, 0.8, 0.1, 1.8); for (const k of [-0.8, 0.8]) b.box(WOOD, 5, by + 0.24, 8.5 + k, 0.6, 0.48, 0.08); for (let i = 0; i < 6; i++) b.ball('#c88a3e', 5, by + 0.64, 7.8 + i * 0.28, 0.17, 0.1, 0.11);
    folk.add('stand', 5.7, by, 8.5, -Math.PI / 2, breathe, 1, '#d8c9a0').add('walk', 4.4, by, 7.6, Math.PI / 2, work(0.3, 2));
    folk.add('bend', -7, Y(-7, 12.5) + 2.45, 12.8, 1, work(0.3, 5));
    folk.add('carry', 4.2, 0, 0, 0, pace([4.2, Y(4.2, -5), -5], [4.6, Y(4.6, 13), 13], 0.8)).add('carry', 5, 0, 0, 0, (t, s) => pace([5.6, Y(5.6, -4), -4], [5.2, Y(5.2, 12), 12], 0.55)(t + 9, s));
    // 鶏を追いかける子
    const hens = new Bag(); hen(hens, 0, 0, 0, 0);
    const hy = Y(-4.8, -2);
    flock(group, anim, hens, [0, 1, 2].map((i) => [0, hy, 0, (t, s) => { circle(-5, -1.5, 0.9 + i * 0.12, 1.2)(t * 1 + i * 0.3 - i * 1.3 + 1.2, s); s.y = hy + Math.abs(Math.sin(t * 13)) * 0.08; }]));
    folk.add('walk', -5, hy, -1, 0, (t, s) => circle(-5, -1.5, 1, 1.2, 0.08)(t * 1, s), 0.75, '#b98a3e');
    for (let i = 0; i < 9; i++) { const x = rr(3.6, 7.5), z = rr(-6, 14); hen(b, x, Y(x, z), z, rr(0, TAU), pick(['#d8c9a8', '#8a5a34', '#e8e4d8'])); }
    for (let i = 0; i < 16; i++) { const x = rr(10, 22), z = rr(-20, 24); tree(b, x, Y(x, z), z, rr(1.6, 2.8), z > 12); }
    for (let i = 0; i < 12; i++) { const x = rr(-24, -13), z = rr(5, 18); if (i % 3) tree(b, x, Y(x, z), z, rr(1.8, 2.8), false); else house(b, x, Y(x, z), z, 2.2, 1.7, 1.3, rr(-1, 1), pick(roofs)); }
    done(b); }

  /* 3. 麦畑 */
  { // 麦の株。手前（z の大きい側）は低くして、玉を隠さない
    const stalk = new Bag(), ear = prim('ear', () => new THREE.OctahedronGeometry(1)), stem = prim('stem', () => new THREE.CylinderGeometry(0.7, 1, 1, 3, 1, true));
    const reed = (c, p, q, r) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length(), g = piece(stem, c, 0, 0, 0, 0, 0, 0, r, len, r); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); stalk.l.push(g); };
    // 根元を束ね、穂は同じ風下へ重そうに垂れる
    for (let i = 0; i < 4; i++) {
      const a = i * 2.1, sp = i ? 0.21 : 0, x = Math.cos(a) * sp, z = Math.sin(a) * sp, h = rr(0.72, 0.9), lx = x * 1.5, lz = z * 1.5, dx = 0.13 + rr(-0.04, 0.04), dz = rr(-0.07, 0.07), top = [lx + dx * 0.5, h + 0.09, lz + dz * 0.5];
      reed('#a8843a', [x * 0.4, 0, z * 0.4], [lx, h, lz], 0.022); reed('#c09a46', [lx, h, lz], top, 0.016);
      stalk.add(ear, pick(['#e6b852', '#d8a23e', '#eec768']), top[0] + dx * 0.7, top[1] - 0.075, top[2] + dz * 0.7, dz * 3, 0, -2.25, 0.058, 0.18, 0.058);
    }
    const road = lv.sheets.find((s) => s.skin === 'wheatroad').pts, at = [];
    const gap = (x, z) => road.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[2] - z)), 99);
    for (let x = -30; x < -4.6; x += 0.72) for (let z = -13; z < 9; z += 0.72) {
      const jx = x + rr(-0.2, 0.2), jz = z + rr(-0.2, 0.2), d = gap(jx, jz); if (d < 0.55) continue;
      if ([-0.5, 0.5].some((u) => [-0.5, 0.5].some((v) => lv.cells.has(Math.floor(jx + u) + ',' + Math.floor(jz + v))))) continue;
      let k = 0; { let best = 99, side = 0; for (const p of road) { const q = Math.hypot(p[0] - jx, p[2] - jz); if (q < best) { best = q; side = jz - p[2]; } } k = side > 0 ? (best < 2.6 ? 0.34 : 0.55) : (best < 1.6 ? 0 : 1); }
      if (Math.hypot(jx + 9, jz + 11) < 2.2 || Math.hypot(jx + 20, jz + 9) < 2 || Math.hypot(jx + 16, jz - 5) < 2.2) continue;
      if (k === 0) k = 0.9;
      if (jz < -8.3) continue;
      if ([[-7.6, 7], [-9, 2.2], [-6, -9.5], [-12, 8], [-5.4, 4]].some(([a, c]) => Math.hypot(jx - a, jz - c) < 2.9)) continue;
      if (jz > 3 && R() < 0.35) continue;
      const rim = d < 2.4, top = Y(jx, jz), road0 = road.reduce((m, p) => (Math.hypot(p[0] - jx, p[2] - jz) < m[0] ? [Math.hypot(p[0] - jx, p[2] - jz), p[1]] : m), [99, 4]);
      at.push([jx, rim ? road0[1] - 0.35 : top, jz, k * rr(0.85, 1.15) * (rim && k < 0.5 ? 1.5 : 1.15)]);
    }
    // 区画ごとに分けて、画面の外は描かない
    const o = new THREE.Object3D(), geo = mergeGeometries(stalk.l);
    for (let k = 0; k < 3; k++) {
      const part = at.filter(([x]) => Math.min(2, Math.floor((x + 30) / 8.5)) === k), im = new THREE.InstancedMesh(geo, M0(), part.length);
      part.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.set(0, Math.sin(i * 7.3) * 0.5, 0); o.scale.set(1.08, s, 1.08); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.receiveShadow = true; im.computeBoundingSphere(); group.add(im);
    }
    // 刈り跡の列
    { const row = new Bag(); for (let i = 0; i < 8; i++) for (const k of [-1, 1]) row.add(stem, i % 3 ? '#e2c584' : '#c9a45c', -0.73 + i * 0.208 + k * 0.025, 0.075, k * 0.03, k * 0.2, 0, rr(-0.2, 0.2), 0.026, 0.16, 0.026);
      row.box('#d8b870', 0, 0.012, 0.19, 1.3, 0.016, 0.035, 0.1);
      const spots = []; for (let z = -13.2; z < -8.2; z += 0.6) for (let x = -29.5; x < -4.8; x += 1.66) { if ([-0.7, 0, 0.7].some((u) => lv.cells.has(Math.floor(x + u) + ',' + Math.floor(z)) || gap(x + u, z) < 1.75)) continue; spots.push([x, Y(x, z) + 0.02, z]); }
      const im = new THREE.InstancedMesh(mergeGeometries(row.l), M0(), spots.length); spots.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; group.add(im); }
    const b = bag();
    // 鎌で刈る人の列、束を運ぶ人、木の下の昼寝、車座の弁当
    for (let i = 0; i < 6; i++) { const x = -6 - i * 4, z = -8 - (i % 2) * 1.4; folk.add('bend', x, Y(x, z) + 0.45, z, 0.3, (t, s) => { s.ry += Math.sin(t * 2.4) * 0.6; }); b.add(prim('scythe', () => new THREE.TorusGeometry(0.3, 0.025, 3, 8, 2.2)), '#c8c8bc', x + 0.3, Y(x, z) + 0.6, z + 0.4, Math.PI / 2, 0, 0); }
    const loose = new Bag();
    for (let i = 0; i < 12; i++) { const x = rr(-28, -6), z = rr(-12.5, -9.5); sheaf(loose, x, Y(x, z) + 0.2, z, rr(1.1, 1.5)); }
    done(loose, false);
    folk.add('carry', 0, 0, 0, 0, pace([-27, Y(-27, -10.5) + 0.5, -10.5], [-8, Y(-8, -11) + 0.5, -11], 0.9)).add('carry', 0, 0, 0, 0, (t, s) => pace([-10, 4.6, -12], [-26, 4.6, -12.4], 0.7)(t + 8, s));
    const ty = Y(-9, -11); tree(b, -9, ty, -11, 3.6, false);
    folk.add('lie', -8.2, ty + 0.05, -10.3, 1.1, breathe, 1.15, '#d8c9a0').add('lie', -9.8, ty + 0.05, -10, -0.7, breathe); barrel(b, -7.4, ty, -11.4, 0.5);
    const py = Y(-16, 5); b.cyl('#d8cfb8', -16, py + 0.04, 5, 0.9, 0.05, 10); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; folk.add('sit', -16 + Math.cos(a) * 1.25, py, 5 + Math.sin(a) * 1.25, -a - Math.PI / 2, i % 2 ? work(0.25, 2.2) : breathe); b.ball(pick(['#c88a3e', '#a8452e', '#d8c498']), -16 + Math.cos(a) * 0.45, py + 0.14, 5 + Math.sin(a) * 0.45, 0.14, 0.09, 0.14); }
    folk.add('walk', 0, 0, 0, 0, pace([-24, Y(-24, 6) + 0.1, 6], [-18, Y(-18, 5) + 0.1, 5], 1.6, 0.12), 0.7, '#a8452e');
    // かかしと荷車
    const sy = Y(-23, -7); b.cyl(WOOD, -23, sy + 0.8, -7, 0.06, 1.8, 5).box(WOOD, -23, sy + 1.45, -7, 1.3, 0.08, 0.08, -0.7).box('#6b4a36', -23, sy + 1.25, -7, 0.55, 0.55, 0.18, -0.7).ball('#d8c498', -23, sy + 1.78, -7, 0.18).cone(DARK, -23, sy + 2, -7, 0.3, 0.25, 8);
    const cart = (x, z, ry) => { const y = Y(x, z) + 0.3; b.box(WOOD2, x, y + 0.35, z, 1.6, 0.22, 0.9, ry); for (const k of [-1, 1]) b.cyl(DARK, x + Math.sin(ry) * k * 0.55, y + 0.25, z + Math.cos(ry) * k * 0.55, 0.36, 0.1, 10, Math.PI / 2); for (let i = 0; i < 5; i++) sheaf(b, x + rr(-0.5, 0.5), y + 0.4, z + rr(-0.2, 0.2), 0.8); };
    cart(-20, -9, 0.2); cart(-12, 8, -0.4);
    for (let i = 0; i < 22; i++) { const x = rr(-46, -4), z = rr(-28, -15); if (x > -26) tree(b, x, Y(x, z), z, rr(1.8, 3), false); }
    for (let i = 0; i < 6; i++) { const x = rr(-24, -8), z = rr(-30, -19); house(b, x, Y(x, z), z, 2.2, 1.8, 1.3, rr(-0.6, 0.6), '#8a6a34'); }
    for (let i = 0; i < 14; i++) { const x = rr(-30, 0), z = rr(9, 14); if (x < -13) sheaf(b, x, Y(x, z), z, 1.1); }
    done(b); }

  /* 4. 祭り */
  { const b = bag();
    // 食卓の両脇へ張り出した料理の板と、外側の長腰かけに詰めて座る人
    for (let z = -29; z <= -10; z += 3) for (const x of [-34.75, -29.25]) b.box(WOOD, x, 4.3, z, 0.18, 1.3, 0.18);
    for (const [x, edge] of [[-34.52, -34.98], [-29.48, -29.02]]) { b.box('#e6ddc6', x, 4.93, -19.5, 0.94, 0.08, 20.8).box('#d8cfb8', edge, 4.74, -19.5, 0.05, 0.36, 20.8).box('#a8432c', edge, 4.6, -19.5, 0.06, 0.07, 20.8); }
    const food = new Bag(), dish = (x, y, z, k) => {
      const b = food;
      if (k === 0) { b.cyl('#b9b09a', x, y + 0.03, z, 0.34, 0.05, 10).ball('#a85a2a', x, y + 0.13, z, 0.24, 0.13, 0.17, 1); for (const s of [-1, 1]) b.stick('#8a4422', [x + s * 0.12, y + 0.14, z + 0.1], [x + s * 0.24, y + 0.27, z + 0.2], 0.04); }
      else if (k === 1) b.cyl('#8a4a30', x, y + 0.11, z, 0.2, 0.2, 9, 0, 0, 1.25).cyl('#ecd48a', x, y + 0.215, z, 0.215, 0.02, 9).stick(WOOD2, [x, y + 0.2, z], [x + 0.22, y + 0.34, z - 0.06], 0.025);
      else if (k === 2) b.cyl('#7a6040', x, y + 0.2, z, 0.17, 0.38, 9, 0, 0, 0.6).cyl('#7a6040', x, y + 0.45, z, 0.08, 0.14, 8).add(prim('handle', () => new THREE.TorusGeometry(0.16, 0.035, 4, 8, Math.PI)), '#5a442c', x + 0.14, y + 0.24, z, 0, 0, -Math.PI / 2);
      else if (k === 3) for (let i = 0; i < 4; i++) b.ball(i % 2 ? '#c88a3e' : '#d8a050', x + (i % 3 - 1) * 0.13, y + 0.09 + (i > 2 ? 0.13 : 0), z + (i % 2) * 0.14 - 0.07, 0.15, 0.1, 0.12, 1);
      else if (k === 4) b.cyl('#b9b09a', x, y + 0.02, z, 0.3, 0.04, 10).cyl('#c9903e', x, y + 0.1, z, 0.25, 0.12, 10, 0, 0, 0.88).ball('#a8432c', x, y + 0.18, z, 0.06).ball('#e8c860', x + 0.26, y + 0.09, z + 0.2, 0.1, 0.08, 0.1);
      else b.cyl('#e8d8a0', x - 0.08, y + 0.07, z, 0.2, 0.13, 10).cyl('#8a623c', x + 0.22, y + 0.1, z + 0.15, 0.08, 0.2, 8).ball('#7a3a5a', x + 0.2, y + 0.07, z - 0.18, 0.09).ball('#7a3a5a', x + 0.1, y + 0.05, z - 0.22, 0.07);
    };
    for (const [x, off] of [[-34.5, 0], [-29.5, 3]]) for (let z = -29.6, i = off; z <= -9.6; z += 0.66, i++) dish(x + rr(-0.12, 0.12), 4.97, z, [0, 1, 3, 2, 4, 1, 5][i % 7]);
    done(food, false);
    for (let z = -29, i = 0; z <= -10; z += 1.5, i++) for (const x of [-33.72, -30.28]) b.cyl(i % 2 ? '#d8cfb8' : '#b9b09a', x, 5.015, z + (x < -32 ? 0.6 : 0), 0.19, 0.025, 10).ball(pick(['#c88a3e', '#a8432c', '#ecd48a']), x, 5.04, z + (x < -32 ? 0.6 : 0), 0.09, 0.035, 0.09);
    for (const [x, ry, base] of [[-35.42, Math.PI / 2, 4.3], [-28.55, -Math.PI / 2, 4.02]]) {
      b.box(WOOD2, x, base + 0.14 * 1.55 + 0.02, -19.5, 0.5, 0.1, 20.6); for (let z = -29; z <= -10; z += 3) b.box(WOOD, x, base - 0.2, z, 0.4, 0.8, 0.1);
      for (let z = -29.4, i = 0; z <= -9.8; z += 0.98, i++) {
        const turn = x > -32 ? (i % 2 ? 1.05 : -0.2) : (i % 3 - 1) * 0.5;
        folk.add('nearS' + (i % 2 ? '' : 'b'), x, base, z + rr(-0.1, 0.1), ry + turn, i % 3 === 0 ? (t, s) => { s.rx = -Math.max(0, Math.sin(t * 1.3)) * 0.25; } : (t, s) => { s.ry += Math.sin(t * 1.7) * 0.35; }, 1.55);
      }
    }
    // 戸板で粥を運ぶ二人組
    for (const k of [0, 1]) { const w = pace([-37, Y(-37, -27), -27], [-37, Y(-37, -9), -9], 0.8), tray = new Bag(); tray.box(WOOD2, 0, 0.6, 0, 0.7, 0.06, 1.3); for (let i = 0; i < 6; i++) tray.cyl('#e0c890', (i % 2) * 0.3 - 0.15, 0.72, -0.4 + Math.floor(i / 2) * 0.4, 0.13, 0.08, 8);
      if (!k) { for (const d of [-0.9, 0.9]) folk.add('walk', 0, 0, 0, 0, (t, s) => { w(tNow2 + 0, s); s.z += d; s.ry = d < 0 ? 0 : Math.PI; }, 1, '#d8c9a0'); flock(group, anim, tray, [[0, 0, 0, (t, s) => w(tNow2, s)]]); } }
    let tNow2 = 0; anim.push((t) => { tNow2 = t; });
    // 輪になって踊る人と、組になって回る人
    const dy = Y(-39, -3);
    for (const [cx, cz, r, n, v] of [[-39, -3, 2.4, 11, 0.7], [-24.8, -14, 1.7, 8, -0.8], [-24.6, -27, 1.6, 7, 0.75]]) { const gy = Y(cx, cz); for (let i = 0; i < n; i++) folk.add('nearD' + (i % 2 ? 'b' : ''), cx, gy, cz, 0, (t, s) => { const a = i * TAU / n + tNow2 * v; s.x = cx + Math.cos(a) * r; s.z = cz + Math.sin(a) * r; s.ry = -a - Math.PI / 2; s.y = gy + Math.abs(Math.sin(tNow2 * 4 + i)) * 0.24; s.rz = Math.sin(tNow2 * 4 + i) * 0.18; }, 1.55); }
    for (const [cx, cz] of [[-37.6, -10.6], [-39.8, -9], [-41, -15], [-37.8, -25.4], [-40.4, -26.8], [-38, -30], [-26.4, -20], [-26.6, -8.2], [-37.4, 1]]) { const gy = Y(cx, cz); for (const k of [0, 1]) folk.add('nearD' + (k ? 'b' : ''), cx, gy, cz, 0, (t, s) => { const a = tNow2 * 1.6 + cx + k * Math.PI; s.x = cx + Math.cos(a) * 0.55; s.z = cz + Math.sin(a) * 0.55; s.ry = Math.atan2(cx - s.x, cz - s.z); s.y = gy + Math.abs(Math.sin(tNow2 * 5 + cz)) * 0.2; }, 1.55); }
    // 笛吹き
    for (const [x, z] of [[-39, -3], [-38.4, -2.4]]) { folk.add('stand', x, dy, z, 0.8, (t, s) => { s.rz = Math.sin(tNow2 * 4) * 0.12; }, 1.05, '#8a2f24'); b.ball('#7a5a34', x + 0.2, dy + 0.55, z + 0.2, 0.17).stick(DARK, [x + 0.2, dy + 0.6, z + 0.2], [x + 0.15, dy + 1.15, z - 0.05], 0.025).stick(WOOD, [x + 0.1, dy + 0.75, z + 0.2], [x + 0.35, dy + 0.4, z + 0.45], 0.028); }
    // 肉を焼く火と、腸詰めをくわえて逃げる犬
    const fy = Y(-38, -15); for (let i = 0; i < 7; i++) b.ball('#6a645a', -38 + Math.cos(i) * 0.5, fy + 0.08, -15 + Math.sin(i) * 0.5, 0.14); for (const k of [-0.6, 0.6]) b.box(WOOD, -38, fy + 0.45, -15 + k, 0.07, 0.9, 0.07); b.stick(DARK, [-38, fy + 0.85, -15.6], [-38, fy + 0.85, -14.4], 0.02).ball('#8a4a2a', -38, fy + 0.85, -15, 0.2, 0.2, 0.36);
    folk.add('sit', -38.8, fy, -15, Math.PI / 2, work(0.2, 4));
    const flames = new Bag(); flames.cone('#ff9a3a', 0, 0.2, 0, 0.16, 0.42, 5); const fm = new THREE.InstancedMesh(mergeGeometries(flames.l), GLOW(), 4), fo = new THREE.Object3D(); group.add(fm); fm.frustumCulled = false;
    anim.push((t) => { for (let i = 0; i < 4; i++) { fo.position.set(-38 + Math.cos(i * 1.6) * 0.18, fy + 0.05, -15 + Math.sin(i * 1.6) * 0.18); fo.scale.setScalar(0.8 + 0.35 * Math.sin(t * 9 + i * 2)); fo.updateMatrix(); fm.setMatrixAt(i, fo.matrix); } fm.instanceMatrix.needsUpdate = true; });
    const thief = new Bag(); dog(thief, 0, 0, 0, 0, '#4a3a2c'); for (let i = 0; i < 4; i++) thief.ball('#a8432c', -0.15 + i * 0.1, 0.36 - Math.sin(i) * 0.03, 0.5, 0.06);
    const ky = Y(-39, -22); flock(group, anim, thief, [[0, ky, 0, (t, s) => { circle(-39, -21, 2.2, 1.1)(tNow2, s); s.y = ky; }]]);
    folk.add('walk', 0, ky, 0, 0, (t, s) => { circle(-39, -21, 2.2, 1.1, 0.1)(tNow2 - 0.9, s); }, 1, '#d8c9a0');
    // 旗、屋台、樽、家
    for (const [x, z] of [[-36, 3], [-27, 3], [-36, -30], [-27, -30], [-41, -10]]) { const y = Y(x, z); b.cyl(WOOD, x, y + 1.8, z, 0.07, 3.6, 5).add(CONE(4), pick(['#a8432c', '#c9a04a', '#4a6a5a']), x + 0.45, y + 3.3, z - 0.45, 0, Math.PI / 4, -Math.PI / 2, 0.34, 1.3, 0.03); }
    for (const [x, z] of [[-37, -8], [-37, -7.3], [-36.4, -7.7], [-27, -9], [-27.3, -8.3]]) barrel(b, x, Y(x, z), z);
    for (const [x, z, ry, w] of [[-43, -12, Math.PI / 2, 3], [-43, -20, Math.PI / 2, 3.4], [-42.5, -28, 1.3, 2.8], [-43, 3, 1.8, 3], [-36, 8, 0.2, 2.8], [-23, -12, -1.4, 2.4], [-23.5, -22, -1.7, 2.6]]) house(b, x, Y(x, z), z, w, 2.2, 1.7, ry, pick(['#8a5a34', '#a8432c', '#7a6434']));
    for (let i = 0; i < 26; i++) { const x = rr(-28, -20), z = rr(-30, -8), y = Y(x, z); folk.add(i % 3 ? 'stand' : 'walk', x, y, z, rr(0, TAU), i % 3 === 1 ? pace([x, y, z], [x + rr(-2, 2), y, z + rr(-2, 2)], 0.5) : i % 3 === 2 ? work(0.2, 2) : breathe, i % 5 ? 1 : 0.7); }
    for (let i = 0; i < 4; i++) { const x = -26 + (i % 2) * 3, z = -12 - i * 4.4, y = Y(x, z); b.box(WOOD2, x, y + 0.55, z, 1.4, 0.1, 0.8, 0.4); for (const k of [-0.6, 0.6]) b.cyl(WOOD, x + k, y + 0.8, z - k * 0.4, 0.04, 1.6, 5); b.add(BOX(), pick(['#a8432c', '#5a6b46', '#b98a3e']), x, y + 1.6, z, 0.3, 0.4, 0, 1.6, 0.07, 1); for (let k = 0; k < 4; k++) b.ball(pick(['#c88a3e', '#a8352a', '#8a9a48']), x - 0.45 + k * 0.3, y + 0.7, z + 0.1, 0.13); }
    done(b); }

  /* 5. 港 */
  { const b = bag(), y = 2.5;
    // 岸壁の杭と石
    for (let z = -49; z < -35; z += 2) for (const x of [-38.3, -25.7]) b.cyl(WOOD, x, 1.8, z, 0.18, 2, 6);
    const ship = (x, z, ry, s, sail) => {
      const c = Math.cos(ry), n = Math.sin(ry), at = (u, v) => [x + u * c + v * n, z - u * n + v * c];
      b.box('#5a3a24', x, 1.35, z, 4 * s, 0.9 * s, 1.6 * s, ry).box(WOOD2, x, 1.82 * 1 + 0.02, z, 4.2 * s, 0.14, 1.8 * s, ry);
      for (const k of [-1, 1]) { const [px, pz] = at(k * 2.3 * s, 0); b.box('#6e4a2e', px, 1.9, pz, 1 * s, 1.4 * s, 1.3 * s, ry); }
      for (const [u, h] of [[-0.7, 4.2], [0.9, 3.4]]) { const [px, pz] = at(u * s, 0); b.cyl(WOOD, px, 1.8 + h * s / 2, pz, 0.08, h * s, 5); b.box(sail ? '#d8cdb0' : WOOD, px, 1.8 + h * s * 0.72, pz, 0.08, sail ? 1.2 * s : 0.09, 1.9 * s, ry); b.box('#a8432c', px + 0.25, 1.8 + h * s + 0.1, pz, 0.5, 0.22, 0.03); }
      folk.add('stand', ...[at(0.1, 0.3)].map(([px, pz]) => [px, 1.9, pz])[0], rr(0, TAU), breathe);
    };
    ship(-43.5, -40, Math.PI / 2, 1.1, true); ship(-43, -56, 1.2, 1.3, false); ship(-21, -52, -1.3, 1, true); ship(-47, -70, 0.6, 1.1, true); ship(-18, -42, 0.3, 0.8, false);
    for (const [x, z] of [[-36.5, -37], [-36, -38], [-36.8, -38.4], [-27, -44], [-26.8, -45], [-36, -63], [-35.4, -63.6], [-28, -64], [-28.3, -70.5]]) barrel(b, x, y, z, rr(0.9, 1.1));
    for (const [x, z] of [[-37, -43], [-37.2, -48.5], [-27.5, -38], [-36, -71], [-29, -66]]) { b.box(WOOD2, x, y + 0.3, z, 0.7, 0.6, 0.7, rr(0, 1)).box(WOOD, x, y + 0.62, z, 0.74, 0.06, 0.12, 0.5); for (let i = 0; i < 3; i++) b.add(prim('coil', () => new THREE.TorusGeometry(0.28, 0.05, 4, 10)), '#b49a6a', x + 0.9, y + 0.05 + i * 0.07, z + 0.5, Math.PI / 2); }
    for (let i = 0; i < 60; i++) b.box(pick(['#6a5c46', '#a89470']), rr(-37.5, -26.5), y + 0.004, rr(-49, -36), rr(0.1, 0.5), 0.006, 0.05, rr(0, 3));
    for (let i = 0; i < 14; i++) { const x = rr(-28.2, -26.6), z = rr(-42, -36); b.ball('#b8a074', x, y + 0.18 + (i % 3) * 0.14, z, 0.34, 0.2, 0.28); }
    // 荷かつぎ、釣り人、網を繕う人、魚をくわえた猫
    for (let i = 0; i < 4; i++) folk.add('carry', 0, 0, 0, 0, (t, s) => pace([-27.2 - (i % 2) * 0.5, y, -37], [-27.2 - (i % 2) * 0.5, y, -48.5], 0.75)(t * 0 + tNow3 + i * 7, s));
    let tNow3 = 0; anim.push((t) => { tNow3 = t; });
    for (const z of [-41, -46.5, -67]) { const x = z < -60 ? -36.4 : -37.6; folk.add('sit', x, y - 0.1, z, -Math.PI / 2, breathe); b.stick(WOOD, [x - 0.2, y + 0.45, z], [x - 1.4, y + 1.1, z], 0.015); b.stick(DARK, [x - 1.4, y + 1.1, z], [x - 1.45, 1.15, z], 0.004); }
    for (let i = 0; i < 12; i++) b.stick('#8a7a54', [-35.8 + i * 0.2, y + 0.04, -40.5], [-35.2 + i * 0.2, y + 0.04, -39], 0.012);
    folk.add('sit', -35, y, -39.2, -2, work(0.2, 4)).add('sit', -34.6, y, -41, -0.6, work(0.2, 3));
    b.ball('#3a3430', -36.6, y + 0.14, -48.3, 0.13, 0.11, 0.2).ball('#3a3430', -36.6, y + 0.27, -48.12, 0.08).cone('#3a3430', -36.65, y + 0.36, -48.12, 0.03, 0.08, 4).cone('#3a3430', -36.55, y + 0.36, -48.12, 0.03, 0.08, 4).ball('#9ab0b0', -36.6, y + 0.22, -48.0, 0.14, 0.035, 0.04);
    // 塔へ石を運ぶ列
    for (let i = 0; i < 6; i++) folk.add('carry', 0, 0, 0, 0, (t, s) => pace([-28, y, -62.5], [-28, y, -71.5], 0.6)(tNow3 + i * 4.6, s));
    for (let i = 0; i < 12; i++) b.box(pick([STONE, '#c9b48a', BRICK]), -36 + rr(-0.4, 0.4), y + 0.14 + (i % 3) * 0.26, -70 + (i % 4) * 0.45, 0.6, 0.26, 0.4, rr(-0.1, 0.1));
    for (const [x, z, ry] of [[-22, -38, -1.5], [-22, -45, -1.4], [-21, -64, -1.6], [-23, -33, -2], [-45, -33, 1.4]]) { const gy = Math.max(Y(x, z), 1.6); b.box('#8c7c62', x, gy - 0.4, z, 4, 1, 4); house(b, x, gy, z, 2.8, 2, 2.2, ry, '#8a4a30'); }
    done(b); }

  tower(kit, folk, () => ground);

  // 頂上を支える積みかけの柱。まわりの足場で石を積み、漆喰をこね、ひと休み
  { const b = bag();
    for (const x of [-22.5, -20, -17.5, -15]) for (const [y, z, ry] of [[28.6, -90.95, 0], [25.4, -90.95, 0]]) b.box('#d0b48a', x, y + 0.1, z, 1.1, 1.6, 0.06).box('#2e2218', x, y, z + 0.03, 0.8, 1.35, 0.06).box('#d0b48a', x, y - 0.75, z + 0.12, 1.2, 0.12, 0.3);
    for (const [y, z, x0, n] of [[29.9, -90.3, -22.6, 8], [31, -95.7, -22.8, 9], [27.2, -90.3, -21.5, 6]]) {
      b.box(WOOD2, x0 + n * 0.55 - 0.55, y - 0.07, z, n * 1.1 + 0.4, 0.1, 1.2);
      for (let i = 0; i <= n; i += 2) b.stick(WOOD, [x0 + i * 1.1 - 0.5, y - 0.1, z + 0.5], [x0 + i * 1.1 - 0.5, y - 1.5, z > -93 ? -91 : -95], 0.06);
      for (let i = 0; i < n; i++) { const x = x0 + i * 1.1 + rr(-0.2, 0.2); folk.add(['stand', 'bend', 'sit', 'carry', 'walk', 'up'][(i + n) % 6], x, y, z + rr(-0.2, 0.2), rr(-0.8, 0.8), (i + n) % 6 === 1 ? work(0.4, 4) : (i + n) % 6 === 4 ? pace([x - 0.4, y, z], [x + 0.4, y, z], 0.4) : breathe, 0.95); if (i % 3 === 1) b.box(pick([STONE, '#c9764a']), x + 0.55, y + 0.15, z, 0.4, 0.28, 0.35); }
    }
    for (const [x, z] of [[-13.6, -91.8], [-13.6, -94.4], [-13.7, -93.1]]) folk.add('stand', x, 31, z, -Math.PI / 2, breathe);
    done(b); }

  folk.build(group, anim, [-21.5, -93]);

  // 塔の足もとに広がる厚い雲の海。丸い盛り上がりを1枚の面にして、日の当たる側を明るく塗る
  { const cx = -19, cz = -86, NR = 44, NA = 180, puffs = [];
    for (let i = 0; i < 1300; i++) { const a = R() * TAU, d = 17 + (i < 620 ? 62 * Math.sqrt(R()) : 60 + 75 * R()), r = rr(2, 5.2) * (i < 620 ? 1 : 1.5); puffs.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, r]); }
    const small = (x, z) => Math.sin(x * 1.9 + Math.sin(z * 1.3) * 2) * Math.sin(z * 2.1 + Math.sin(x * 1.1) * 2);
    const hAt = (x, z) => { let h = 0; for (const [px, pz, r] of puffs) { const q = r * r - (x - px) ** 2 - (z - pz) ** 2; if (q > h * h) h = Math.sqrt(q); } return h * 0.72 + small(x, z) * 0.28; };
    const sun = new THREE.Vector3(-0.35, 0.62, 0.7).normalize(), low = C('#8d7f98'), mid = C('#d8b6ac'), top = C('#fff0dc'), n = new THREE.Vector3(), k = new THREE.Color();
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) {
      const a = j / NA * TAU, edge = 16.8 + Math.sin(a * 7) * 0.9 + Math.sin(a * 17) * 0.6, d = edge + (140 - edge) * (i / NR) ** 1.4, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, h = hAt(x, z);
      n.set(hAt(x - 0.5, z) - hAt(x + 0.5, z), 1, hAt(x, z - 0.5) - hAt(x, z + 0.5)).normalize();
      const lit = clamp01(n.dot(sun) * 0.75 + h / 7);
      k.copy(low).lerp(mid, clamp01(lit * 1.8)).lerp(top, clamp01((lit - 0.5) * 2));
      pos.push(x, h - Math.max(0, 1 - (d - edge) / 3) * 2.5, z); col.push(k.r, k.g, k.b, clamp01((d - edge) / 1.6) * clamp01((140 - d) / 14));
    }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const p = i * (NA + 1) + j, q = p + NA + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, side: THREE.DoubleSide }), sea = new THREE.Mesh(geo, m); sea.userData.fx = true; sea.frustumCulled = false; group.add(sea);
    anim.push((t, w) => { m.opacity = clamp01((w.ball.y - 23) / 6); sea.visible = m.opacity > 0.01; sea.position.set(Math.sin(t * 0.1) * 0.6, 12.5 - 4.5 * fin, -Math.sin(t * 0.1) * 0.6); }); }
  home = group; fin = 0;
}

/* ---- 塔 ---- */
function tower(kit, folk) {
  const { group, anim } = kit, cx = -19, cz = -86, HW = 1.3;
  const P = (r, a) => [cx + r * Math.cos(a * RAD), cz + r * Math.sin(a * RAD)];
  // 段の高さ。道のない側は両端の高さをつなぐ
  const span = (a0, a1, h0, h1) => (a) => {
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1), hl = a0 < a1 ? h0 : h1, hh = a0 < a1 ? h1 : h0;
    const q = ((a - lo) % 360 + 360) % 360, w = hi - lo;
    return q <= w ? hl + (hh - hl) * q / w : hh + (hl - hh) * (q - w) / (360 - w);
  };
  const tiers = [
    { r: 15, h: span(123, -40, 12, 15), from: 2, tone: '#85715e' },
    { r: 11.5, h: span(-40, 130, 15.5, 19), from: 10, tone: '#a88a6a' },
    { r: 8, h: span(130, -24, 19.5, 23), from: 14, tone: '#c9a070' },
  ];
  const quad = (A, a, b, c, d, col) => { for (const p of [a, b, c, a, c, d]) A.p.push(...p); for (let i = 0; i < 6; i++) A.c.push(col.r, col.g, col.b); };
  const soup = (A, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = true; group.add(o); return o; };
  const wall = once('drum', () => oil(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: THREE.DoubleSide }), 1));
  const arches = [], props = new Bag();
  for (const T of tiers) {
    const A = { p: [], c: [] }, r = T.r + HW + 0.15;
    for (let a = 0; a < 360; a += 5) {
      const top = T.h(a) - 0.3, top2 = T.h(a + 5) - 0.3, [x0, z0] = P(r, a), [x1, z1] = P(r, a + 5);
      const rows = 4;
      for (let k = 0; k < rows; k++) {
        const y = (u, t) => T.from + (t - T.from) * u, c = C(T.tone).offsetHSL(0, 0, rr(-0.04, 0.04) + (k - 1.5) * 0.025);
        quad(A, [x0, y(k / rows, top), z0], [x1, y(k / rows, top2), z1], [x1, y((k + 1) / rows, top2), z1], [x0, y((k + 1) / rows, top), z0], c);
      }
      // 段の上の縁石と、床の下の張り出し
      const [ix, iz] = P(T.r - HW - 0.2, a), [jx, jz] = P(T.r - HW - 0.2, a + 5);
      quad(A, [x0, top, z0], [x1, top2, z1], [jx, top2, jz], [ix, top, iz], C('#8c7454'));
    }
    soup(A, wall);
    // 段ごとの深いアーチと控え壁
    for (let a = 3; a < 360; a += 15) {
      for (let y = T.h(a) - 2.9; y > T.from + 0.2; y -= 3.4) { const [x, z] = P(r + 0.02, a); arches.push([x, y, z, -a * RAD + Math.PI / 2]); }
      const [x, z] = P(r + 0.18, a + 7.5), top = T.h(a + 7.5) - 0.45;
      props.box(T.tone, x, (T.from + top) / 2, z, 0.55, top - T.from, 0.5, -(a + 7.5) * RAD + Math.PI / 2);
    }
  }
  // 積みかけの芯。上は不ぞろいで、足場が組んである
  { const A = { p: [], c: [] };
    for (let a = 0; a < 360; a += 8) {
      const top = 26.5 + Math.round((Math.sin(a * 0.11) + Math.sin(a * 0.37)) * 2.2) * 0.55, [x0, z0] = P(5.6, a), [x1, z1] = P(5.6, a + 8), [u0, w0] = P(4.4, a), [u1, w1] = P(4.4, a + 8);
      for (let k = 0; k < 5; k++) { const y0 = 20 + (top - 20) * k / 5, y1 = 20 + (top - 20) * (k + 1) / 5, c = C(k > 2 ? '#dcb884' : '#c4986a').offsetHSL(0, 0, rr(-0.05, 0.05)); quad(A, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], c); quad(A, [u0, y0, w0], [u1, y0, w1], [u1, y1, w1], [u0, y1, w0], c.clone().multiplyScalar(0.7)); }
      quad(A, [x0, top, z0], [x1, top, z1], [u1, top, w1], [u0, top, w0], C('#e8cc98'));
    }
    soup(A, wall);
    for (let a = 10; a < 360; a += 30) { const [x, z] = P(6, a); props.cyl(WOOD, x, 26, z, 0.07, 7 + (a % 60) / 20, 5); const [x2, z2] = P(6, a + 30); for (const y of [24.4, 27]) { props.stick(WOOD2, [x, y, z], [x2, y, z2], 0.045); } props.stick(WOOD, [x, 24.4, z], [x2, 27, z2], 0.03); if (a % 60 < 30) folk.add(a % 90 ? 'bend' : 'stand', ...[[x, 24.45, z]][0], -a * RAD - Math.PI / 2, work(0.4, 3), 0.85); } }
  // アーチ
  { const g = new Bag(); g.box('#2e2218', 0, 0.55, 0, 0.95, 1.1, 0.14).cyl('#2e2218', 0, 1.1, 0, 0.475, 0.14, 12, Math.PI / 2).cyl('#d0b48a', 0, 1.1, -0.04, 0.64, 0.12, 12, Math.PI / 2).box('#d0b48a', 0, -0.04, 0.06, 1.3, 0.14, 0.28);
    const im = new THREE.InstancedMesh(mergeGeometries(g.l), M0(), arches.length), o = new THREE.Object3D();
    arches.forEach(([x, y, z, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (i % 5 === 2 && Math.cos(Math.PI / 2 - ry - Math.PI / 4) > 0) folk.add(i % 2 ? 'stand' : 'sit', x + Math.sin(ry) * 0.2, y + 0.02, z + Math.cos(ry) * 0.2, ry, i % 3 ? breathe : work(0.25, 2), 0.72); });
    group.add(im); }
  // 外壁の足場に立つ職人。道より下なので、玉の邪魔にならない
  for (const [T, list] of [[tiers[0], [100, 82, 64, 40, 24, 4, -18]], [tiers[1], [-20, 8, 30, 66, 96, 118]], [tiers[2], [112, 84, 52, 20, -4]]]) {
    list.forEach((a, i) => {
      const r = T.r + HW + 0.65, [x, z] = P(r, a), y = T.h(a) - 1.75, ry = -a * RAD + Math.PI / 2, [bx, bz] = P(r + 0.05, a), tx = -Math.sin(a * RAD), tz = Math.cos(a * RAD);
      props.box(WOOD2, bx, y - 0.06, bz, 2.4, 0.1, 0.95, ry); for (const k of [-1.1, 1.1]) { props.stick(WOOD, [x + tx * k, y - 0.1, z + tz * k], [x + tx * k - Math.cos(a * RAD) * 0.6, y - 1.1, z + tz * k - Math.sin(a * RAD) * 0.6], 0.05); props.stick(WOOD, [bx + tx * k + Math.cos(a * RAD) * 0.4, y - 0.1, bz + tz * k + Math.sin(a * RAD) * 0.4], [bx + tx * k + Math.cos(a * RAD) * 0.4, y + 0.55, bz + tz * k + Math.sin(a * RAD) * 0.4], 0.035); }
      const act = (i + Math.round(T.r)) % 5, at = (k) => [x + tx * k, y, z + tz * k];
      if (act === 0) folk.add('carry', ...at(0), ry, pace(at(-0.9), at(0.9), 0.5), 0.9);
      else if (act === 1) { folk.add('stand', ...at(-0.55), ry + 1.57, quarrel(1), 0.9).add('stand', ...at(0.55), ry - 1.57, quarrel(-1), 0.9); }
      else if (act === 2) { folk.add('lie', ...at(0), ry + 1.57, breathe, 0.9); barrel(props, ...at(0.9), 0.55); }
      else if (act === 3) { folk.add('bend', ...at(-0.6), ry + 1.57, work(0.4, 6), 0.9); props.box(STONE, ...at(0.1), 0.6, 0.35, 0.4, ry).box('#c9b48a', x + tx * 0.8, y + 0.15, z + tz * 0.8, 0.45, 0.3, 0.4, ry); folk.add('sit', ...at(0.8), ry, work(0.15, 2), 0.9); }
      else { // 洗濯物
        for (let k = -0.8; k <= 0.8; k += 0.4) props.box(pick(['#e8e4d8', '#a8452e', '#3f5a68']), x + tx * k, y + 0.62, z + tz * k, 0.3, 0.4, 0.03, ry); props.stick(DARK, [x - tx * 1.1, y + 0.85, z - tz * 1.1], [x + tx * 1.1, y + 0.85, z + tz * 1.1], 0.012); folk.add('walk', ...at(0.3), ry + 3.14, pace(at(-0.7), at(0.7), 0.35), 0.9);
      }
    });
  }
  // 段と段の間の狭い通りを、石を担いで登る列と、かまど
  for (const [T, a0, a1, n] of [[tiers[0], 115, -30, 9], [tiers[1], -30, 120, 7]]) {
    const r = T.r - HW - 0.12;
    for (let i = 0; i < n; i++) folk.add(i % 4 === 3 ? 'walk' : 'carry', 0, 0, 0, 0, (t, s) => { const q = ((t * 0.016 + i / n) % 1), a = a0 + (a1 - a0) * q, [x, z] = P(r, a); s.x = x; s.z = z; s.y = T.h(a) - 0.28 + Math.abs(Math.sin(t * 6)) * 0.04; s.ry = -a * RAD + (a1 > a0 ? 0 : Math.PI); }, 0.8);
  }
  // 料理番が居眠りして、鍋がふいている
  { const [x, z] = P(17.1, 52), y = tiers[0].h(52) - 1.75, T = tiers[0];
    props.cyl('#2e2a28', x, y + 0.25, z, 0.25, 0.3, 9);
    const steam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.14, 0), new THREE.MeshLambertMaterial({ color: '#f0ead8', transparent: true, opacity: 0.55, depthWrite: false }), 6), o = new THREE.Object3D(); steam.userData.fx = true; steam.frustumCulled = false; group.add(steam);
    anim.push((t) => { for (let i = 0; i < 6; i++) { const q = (t * 0.5 + i / 6) % 1; o.position.set(x + Math.sin(i * 2 + q * 3) * 0.15, y + 0.5 + q * 1.2, z); o.scale.setScalar(0.5 + q); o.updateMatrix(); steam.setMatrixAt(i, o.matrix); } steam.instanceMatrix.needsUpdate = true; }); }
  // 塔の根元の石切り場と小屋、人
  for (let i = 0; i < 70; i++) { const a = rr(-30, 140), d = rr(17.8, 22.5), [x, z] = P(d, a); if (x < -24 && z > -76) continue; props.box(pick([STONE, '#c9b48a', '#8c7c62']), x, 2.1 + 0.2, z, rr(0.4, 0.9), rr(0.25, 0.6), rr(0.4, 0.7), rr(0, 3)); if (i % 2) folk.add(i % 6 === 1 ? 'walk' : 'bend', x + 0.7, 2.1, z, rr(0, TAU), i % 6 === 1 ? circle(x + 0.7, z, 0.8, 0.8) : work(0.4, rr(2, 5))); }
  for (const a of [-25, 10, 45, 80, 108]) { const [x, z] = P(21, a); house(props, x, 2.1, z, 1.8, 1.3, 0.9, -a * RAD, '#8a6a34'); }
  { const m = props.mesh(MB()); group.add(m); }
}

/* ---- 動くもの ---- */
function movers(m, kit) {
  const g = new THREE.Group(), { anim } = kit, follow = () => anim.push(() => g.position.set(m.px, m.py, m.pz));
  const b = new Bag();
  if (m.type === 'tray') {
    const hw = m.hw, hd = m.hd;
    if (m.skin === 'barge') {
      b.box('#5a3a24', 0, -0.45, 0, hw * 2 + 0.2, 0.55, hd * 2 + 0.1); for (let x = -hw + 0.2; x < hw; x += 0.4) b.box(pick([WOOD, WOOD2]), x, -0.09, 0, 0.38, 0.16, hd * 2);
      for (const s of [-1, 1]) { b.box(WOOD2, s * (hw + 0.08), 0.4, 0, 0.1, 0.1, hd * 2); for (let z = -hd + 0.2; z <= hd; z += 0.9) b.box(WOOD, s * (hw + 0.08), 0.18, z, 0.1, 0.45, 0.1); }
      g.add(b.mesh());
      // 船頭
      const man = new Bag(), [body, rest] = pose('stand'); man.l.push(body.clone()); const a = man.mesh(once('ferry', () => new THREE.MeshStandardMaterial({ color: '#8a2f24' }))), c = new THREE.Mesh(rest, M0()), f = new THREE.Group(); f.add(a, c); const oar = new Bag(); oar.stick(WOOD2, [0.3, 1, 0], [1.3, -0.6, 0], 0.035); f.add(oar.mesh()); f.position.set(hw + 0.05, 0, -0.6); g.add(f); anim.push((t) => { f.rotation.x = Math.sin(t * 2) * (m.going ? 0.3 : 0.05); });
    } else {
      // 吊り籠。四隅の綱が上の鉤に集まる
      b.box('#5a3a24', 0, -0.22, 0, hw * 2 + 0.24, 0.3, hd * 2 + 0.24); for (let x = -hw + 0.2; x < hw; x += 0.4) b.box(pick([WOOD, WOOD2]), x, -0.07, 0, 0.38, 0.12, hd * 2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = [sx * (hw + 0.06), 0, sz * (hd + 0.06)]; b.box(WOOD, p[0], 0.3, p[2], 0.14, 0.62, 0.14); b.stick('#c9b48a', [p[0], 0.55, p[2]], [0, 4.6, 0], 0.035); }
      b.box(DARK, 0, 4.7, 0, 0.3, 0.3, 0.3); g.add(b.mesh());
    }
    follow();
    // 扉は閉じている側だけ見せる
    const gates = [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]].map(([k, x, z]) => { const q = new Bag(), w = x ? hd * 2 : hw * 2; for (const y of [0.2, 0.42]) q.box('#a8432c', x * (hw + 0.05), y, z * (hd + 0.05), x ? 0.08 : w, 0.09, x ? w : 0.08); const o = q.mesh(); g.add(o); return [k, o]; });
    anim.push(() => { const open = m.going ? '' : m.sides[m.s > 0.5 ? 1 : 0]; for (const [k, o] of gates) o.visible = !open.includes(k); });
    if (m.skin !== 'barge') {
      // 綱を巻く腕木。塔の側に柱を立て、上の滑車から綱を垂らす
      const [ax, , az] = m.a, top = Math.max(m.a[1], m.b[1]) + 6.2, gy = m.skin === 'crane' ? 2 : m.a[1] - 2, f = new Bag();
      const px = ax - (m.skin === 'crane' ? 3 : -2.6), pz = az - (m.skin === 'crane' ? 0.8 : 2.6);
      for (const k of [-0.5, 0.5]) f.stick(WOOD, [px + k, gy, pz - k], [px + k * 0.3, top, pz - k * 0.3], 0.2, 6);
      for (let y = gy + 1.4; y < top; y += 1.6) f.stick(WOOD2, [px - 0.42, y, pz + 0.42], [px + 0.42, y + 0.8, pz - 0.42], 0.06);
      f.stick(WOOD, [px, top - 0.2, pz], [ax, top, az], 0.18, 6).stick(WOOD2, [px, top - 2.4, pz], [(ax + px) / 2, top - 0.1, (az + pz) / 2], 0.1);
      kit.base.add(f.mesh(MB()));
      const rope = new THREE.Mesh(CYL(5), once('rope', () => new THREE.MeshStandardMaterial({ color: '#c9b48a' }))); kit.base.add(rope);
      anim.push(() => { const y0 = m.py + 4.7, len = Math.max(0.05, top - y0); rope.position.set(m.px, y0 + len / 2, m.pz); rope.scale.set(0.05, len, 0.05); });
      if (m.skin === 'crane') {
        // 人が中を歩いて回す大きな車
        const wr = 2.5, wx = px - 0.2, wy = gy + wr + 0.2, wz = pz - 2, wheel = new THREE.Group(), q = new Bag();
        for (const k of [-0.6, 0.6]) { q.add(prim('rim', () => new THREE.TorusGeometry(wr, 0.13, 5, 28)), WOOD2, 0, 0, k); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; q.stick(WOOD, [0, 0, k], [Math.cos(a) * wr, Math.sin(a) * wr, k], 0.08); } }
        for (let i = 0; i < 28; i++) { const a = i * TAU / 28; q.box(i % 2 ? WOOD2 : WOOD, Math.cos(a) * wr, Math.sin(a) * wr, 0, 0.5, 0.07, 1.3, 0, 0, a + Math.PI / 2); }
        q.cyl(DARK, 0, 0, 0, 0.2, 1.8, 8, Math.PI / 2); wheel.add(q.mesh()); wheel.position.set(wx, wy, wz); wheel.rotation.y = -Math.PI / 4 + 0.4; kit.base.add(wheel);
        const walkers = [-0.5, 0.45].map((k) => { const [body, rest] = pose('walk'), f = new THREE.Group(); const bm = new THREE.Mesh(body, once('walker', () => new THREE.MeshStandardMaterial({ color: '#b98a3e' }))); f.add(bm, new THREE.Mesh(rest, M0())); f.position.set(k, -wr + 0.14 + Math.abs(k) * 0.1, 0.1); f.rotation.y = Math.PI / 2; f.scale.setScalar(1.5); wheel.add(f); return f; });
        const spin = q.l && wheel.children[0];
        let a = 0, last = m.py; anim.push((t) => { a += (m.py - last) * 1.2; last = m.py; spin.rotation.z = a; walkers.forEach((f, i) => { f.position.y = -wr + 0.18 + (m.going ? Math.abs(Math.sin(t * 9 + i * 2)) * 0.14 : 0); }); });
        const base = new Bag(); for (const k of [-1.1, 1.1]) for (const s of [-2, 2]) base.stick(WOOD, [wx + s * 0.7, gy, wz - s * 0.45 + k], [wx + k * 0.3, wy, wz + k], 0.14); base.box('#8c7c62', wx, gy - 0.1, wz, 4, 0.3, 3); kit.base.add(base.mesh(MB()));
      }
    }
    return g;
  }
  if (m.type === 'striker') {
    // 大きな杓子。柄のしなりで玉をはね上げる
    const arm = new THREE.Group(); b.cyl(WOOD2, 0, 0, 0.75, 0.62, 0.3, 14, 0, 0, 1.1).cyl('#5a3a24', 0, 0.16, 0.75, 0.48, 0.04, 14).stick(WOOD2, [0, 0, 1.3], [0, 0.15, 3.2], 0.14, 6); arm.add(b.mesh());
    g.add(arm); g.position.set(m.x, m.y - 0.14, m.z - 0.4);
    const post = new Bag(); for (const s of [-1.5, 1.5]) post.box(WOOD, s, 0.6, 0.2, 0.24, 1.8, 0.24).ball('#a8432c', s, 1.6, 0.2, 0.2); g.add(post.mesh());
    anim.push((t, w) => { const a = w.t - m.hit; arm.rotation.x = a < 0.9 ? Math.sin(Math.min(1, a * 6) * Math.PI / 2) * (1 - Math.max(0, a - 0.3) / 0.6) * 0.9 : 0; });
    return g;
  }
  if (m.type === 'bump' || m.type === 'slider') {
    const k = m.skin;
    if (k === 'skater' || k === 'hen') {
      if (k === 'skater') { const [body, rest] = pose('walk'); const a = new THREE.Mesh(body, once('skate', () => new THREE.MeshStandardMaterial({ color: '#a8452e' }))), c = new THREE.Mesh(rest, M0()); a.castShadow = c.castShadow = true; g.add(a, c); g.scale.setScalar(0.8); }
      else { hen(b, 0, 0, 0, 0, '#e8e4d8'); const o = b.mesh(); o.scale.setScalar(1.7); g.add(o); }
    } else if (k === 'sheaf') { sheaf(b, 0, 0, 0, 1.2); g.add(b.mesh()); }
    else if (k === 'pot') { b.cyl('#8a4a30', 0, 0.2, 0, 0.34, 0.38, 10, 0, 0, 0.82).cyl('#e0c890', 0, 0.4, 0, 0.26, 0.03, 10).cyl(DARK, 0, 0.4, 0, 0.3, 0.02, 10); g.add(b.mesh()); }
    else if (k === 'plate') { for (let i = 0; i < 6; i++) b.cyl(i % 2 ? '#d8cfb8' : '#b9b09a', 0, 0.04 + i * 0.07, 0, 0.36, 0.05, 12); b.ball('#c88a3e', 0, 0.5, 0, 0.2, 0.12, 0.2); g.add(b.mesh()); }
    else if (k === 'jug') { b.ball('#7a6040', 0, 0.22, 0, 0.32, 0.26, 0.32, 1).cyl('#7a6040', 0, 0.48, 0, 0.14, 0.2, 9).add(prim('handle', () => new THREE.TorusGeometry(0.16, 0.035, 4, 8, Math.PI)), '#5a442c', 0.24, 0.3, 0, 0, 0, -Math.PI / 2); g.add(b.mesh()); }
    else if (k === 'barrel') { b.cyl(WOOD2, 0, 0.36, 0, 0.36, 0.66, 10, 0, Math.PI / 2); for (const s of [-0.22, 0.22]) b.cyl(DARK, s, 0.36, 0, 0.375, 0.06, 10, 0, Math.PI / 2); const o = b.mesh(), h = new THREE.Group(); o.position.y = -0.36; h.add(o); h.position.y = 0.36; g.add(h); anim.push(() => { h.rotation.x = m.pz * 3; h.rotation.z = -m.px * 2.6; }); }
    else { b.box(WOOD, 0, 0.08, 0, 0.6, 0.1, 0.5).box(STONE, 0, 0.3, 0, 0.46, 0.34, 0.38); for (const s of [-0.26, 0.26]) b.box(DARK, s, 0.03, 0, 0.07, 0.06, 0.66); g.add(b.mesh()); }
    anim.push((t, w) => { const a = w.t - m.hit, q = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0, s = k === 'skater' ? 0.8 : 1; g.position.set(m.px, m.py, m.pz); g.scale.set(s * (1 + q), s * (1 - q), s * (1 + q)); if (k === 'skater') { g.rotation.y = (m.vx || 0) >= 0 ? Math.PI / 2 : -Math.PI / 2; g.rotation.z = Math.sin(t * 4) * 0.12; } if (k === 'hen') g.position.y += Math.abs(Math.sin(t * 9)) * 0.06; });
    return g;
  }
  return null;
}

/* ---- ゴール: 最後の煉瓦の穴 ---- */
function goal(G, kit) {
  const g = new THREE.Group(), b = new Bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, y = G.h;
  b.box('#3a2a1e', cx, y + 0.012, cz, 1.5, 0.014, 1.1);
  for (const [dx, dz, w, d] of [[0, -0.85, 1.6, 0.5], [0, 0.85, 1.6, 0.5], [-1.15, 0, 0.6, 1.1], [1.15, 0, 0.6, 1.1], [-1.2, -0.85, 0.7, 0.5], [1.2, 0.85, 0.7, 0.5], [1.2, -0.85, 0.7, 0.5], [-1.2, 0.85, 0.7, 0.5]]) b.box(pick(['#c9764a', '#b8623a', '#d08a58']), cx + dx, y + 0.02, cz + dz, w - 0.05, 0.03, d - 0.05);
  // こてと漆喰の桶、旗
  b.cyl(WOOD2, cx - 0.6, y + 0.22, cz - 1.7, 0.26, 0.42, 9).cyl('#d8cfb8', cx - 0.6, y + 0.43, cz - 1.7, 0.22, 0.03, 9).box('#c8c8c0', cx + 0.2, y + 0.05, cz - 1.65, 0.45, 0.03, 0.26, 0.5).box(WOOD, cx + 0.45, y + 0.1, cz - 1.65, 0.3, 0.07, 0.07, 0.5);
  b.cyl(WOOD, cx - 1.7, y + 1.3, cz - 1.5, 0.06, 2.6, 5);
  g.add(b.mesh());
  const flag = new Bag(); flag.add(CONE(4), '#a8432c', 0.55, 0, 0, 0, 0, -Math.PI / 2, 0.34, 1.1, 0.03); const f = flag.mesh(); f.position.set(cx - 1.7, y + 2.25, cz - 1.5); g.add(f);
  anim0(kit, (t, w) => { f.rotation.y = Math.sin(t * 2.4) * 0.4 + 0.6; });
  // はまった玉のまわりに、煉瓦がせり上がる
  const cap = new THREE.Group(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, q = new Bag(); q.box(i % 2 ? '#c9764a' : '#d08a58', 0, 0, 0, 0.44, 0.24, 0.22); const m = q.mesh(); m.position.set(Math.cos(a) * 0.74, 0, Math.sin(a) * 0.74); m.rotation.y = -a + Math.PI / 2; cap.add(m); }
  cap.position.set(cx, y - 0.2, cz); g.add(cap);
  let at = -1; anim0(kit, (t, w) => { if (!w.done) { at = -1; cap.visible = false; return; } if (at < 0) at = t; cap.visible = true; cap.position.set(w.ball.x, y - 0.12 + Math.min(1, (t - at) * 1.4) * 0.24, w.ball.z); });
  return g;
}
const anim0 = (kit, f) => kit.anim.push(f);

/* ---- 時刻と空気 ---- */
const PALETTE = {
  winter: { sun: '#dbe8f4', p: 1.55, haze: '#9fb4b4', grade: [0.9, 0.98, 1.06] },
  spring: { sun: '#fff0d0', p: 2.7, haze: '#b4c4b0', grade: [1.01, 1.02, 0.98] },
  summer: { sun: '#ffe0a0', p: 3.1, haze: '#c9bd8c', grade: [1.05, 1.01, 0.92] },
  autumn: { sun: '#ffc890', p: 2.6, haze: '#b7a88c', grade: [1.05, 0.98, 0.93] },
  tower: { sun: '#ffdcb0', p: 2.5, haze: '#93a8a6', grade: [0.98, 0.99, 0.99] },
  sunset: { sun: '#ffac78', p: 2.6, haze: '#b89a98', grade: [1.03, 0.96, 0.98] },
};
const uniforms = { grade: { value: new THREE.Vector3(1, 1, 1) } };
let now = null, sunC = C('#fff'), hazeC = C('#fff'), power = 2.5;
// ゴールしたら、塔の全体が入るところまでゆっくり引く
let home = null, fin = 0, from = 25;
const mid = new THREE.Vector3(), VIEW = new THREE.Vector3(1, 0.98, 1).normalize();
function pullBack(w, env) {
  const cam = env.camera;
  if (!w.done || !home) { fin = 0; return 0; }
  if (!fin) from = cam.position.length();
  fin = Math.min(1, fin + (env.dt || 0.016) / 3.5);
  const e = fin * fin * (3 - 2 * fin), far = Math.max(96, 77 / cam.aspect), d = from + (far - from) * e;
  home.updateWorldMatrix(true, false); home.localToWorld(mid.set(-19, 17, -86)).multiplyScalar(e);
  cam.position.copy(VIEW).multiplyScalar(d).add(mid); cam.lookAt(mid); cam.far = d + 220; cam.near = Math.max(1, d - 70); cam.updateProjectionMatrix();
  return e;
}
function mood(t, w, env) {
  const b = w.ball;
  const p = PALETTE[b.y > 24 ? 'sunset' : b.y > 7 ? 'tower' : b.z < -33 ? 'autumn' : b.z > 13 ? 'winter' : b.x < -4.5 ? 'summer' : 'spring'];
  const k = now === w ? 1 - Math.exp(-(env.dt || 0.016) * 1.2) : 1; now = w;
  sunC.lerp(C(p.sun), k); hazeC.lerp(C(p.haze), k); power += (p.p - power) * k;
  uniforms.grade.value.lerp(new THREE.Vector3(...p.grade), k);
  env.sun.color.copy(sunC); env.sun.intensity = power; env.haze.color.copy(hazeC); env.haze.near = 20; env.haze.far = 84;
  const e = pullBack(w, env); if (e) { const d = env.camera.position.distanceTo(mid); env.haze.near = 20 + (d - 45) * e; env.haze.far = 84 + (d + 40) * e; }
}

// 遠くの景色。青緑の空、かすむ山と海と町
function sky(g, W, H, r, glow, disc) {
  const q = g.createLinearGradient(0, 0, 0, H); [['0', '#5f8a90'], ['.3', '#9cb8ac'], ['.46', '#d9d5b6'], ['.54', '#a9b49c'], ['1', '#6f6a4a']].forEach(([a, c]) => q.addColorStop(+a, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) glow(r() * W, H * (0.05 + r() * 0.3), 80 + r() * 200, '232,228,206', 0.35, 0.22);
  const ridge = (y, amp, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); let h = y; for (let x = 0; x <= W; x += 24) { h += (r() - 0.5) * amp; h += (y - h) * 0.12; g.lineTo(x, h); } g.lineTo(W, H); g.fill(); };
  ridge(H * 0.44, 46, '#8ba6a2'); ridge(H * 0.5, 30, '#85997f'); ridge(H * 0.58, 22, '#8a8a62'); ridge(H * 0.7, 18, '#7e7048'); ridge(H * 0.84, 16, '#665a3a');
  g.fillStyle = 'rgba(200,214,196,.55)'; g.fillRect(W * 0.55, H * 0.505, W * 0.45, H * 0.035);
  for (let i = 0; i < 900; i++) { const y = H * (0.54 + r() ** 1.5 * 0.45), s = 2 + (y / H - 0.5) * 26, x = r() * W; if (i % 9 === 0) { g.fillStyle = 'rgba(150,84,58,.75)'; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s); g.lineTo(x + s, y); g.fill(); g.fillStyle = 'rgba(196,170,126,.75)'; g.fillRect(x - s * 0.8, y, s * 1.6, s * 0.8); } else { g.fillStyle = `rgba(${[70, 74, 46].map((v) => v + r() * 30 | 0).join()},.55)`; g.beginPath(); g.ellipse(x, y, s * 0.55, s * 0.7, 0, 0, 7); g.fill(); } }
}

/* ---- 床 ---- */
const PAINT = { snowroad: ['#e6e8e2', '#d4dbd8'], wheatroad: ['#b08a50', '#a58046'], ledge: ['#c4a67c', '#b3946c'] };
const floorTex = (kind) => once('tex' + kind, () => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(kind.length * 977 + 5);
  g.fillStyle = '#e9e6e0'; g.fillRect(0, 0, 512, 512);
  const blot = (n, s, a) => { for (let i = 0; i < n; i++) { const v = 120 + r() * 135 | 0; g.fillStyle = `rgba(${v},${v},${v - 8},${a})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, s * (0.4 + r()), s * (0.3 + r() * 0.6), r() * 3, 0, 7); g.fill(); } };
  blot(500, 22, 0.22);
  // 大小の敷石を段ごとにずらして敷く
  if (kind === 'court') for (let y = 0; y < 512; y += 102.4) for (let x = -r() * 90; x < 512;) {
    const w = 80 + r() * 110, v = r(); g.fillStyle = v < 0.5 ? `rgba(90,66,44,${0.3 * (0.5 - v)})` : `rgba(255,244,214,${0.5 * (v - 0.5)})`; g.fillRect(x, y, w, 102.4);
    g.strokeStyle = 'rgba(70,50,32,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + r() * 6, y + r() * 5); g.lineTo(x + w - r() * 6, y + r() * 5); g.lineTo(x + w - r() * 6, y + 102.4 - r() * 5); g.lineTo(x + r() * 6, y + 102.4 - r() * 5); g.closePath(); g.stroke(); x += w;
  }
  if (kind === 'tower') { g.strokeStyle = 'rgba(56,40,26,.55)'; g.lineWidth = 4; for (let y = 0; y < 6; y++) { g.beginPath(); g.moveTo(0, y * 85.3); g.lineTo(512, y * 85.3); g.stroke(); for (let x = 0; x < 4; x++) { const px = x * 128 + (y % 2) * 64 + r() * 20; g.beginPath(); g.moveTo(px, y * 85.3); g.lineTo(px, (y + 1) * 85.3); g.stroke(); } } }
  if (kind === 'table') { for (let x = 0; x < 512; x += 85) { g.fillStyle = 'rgba(70,40,20,.5)'; g.fillRect(x, 0, 5, 512); for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(110,70,40,.35)'; g.lineWidth = 2; g.beginPath(); const px = x + 8 + r() * 70; g.moveTo(px, r() * 400); g.lineTo(px + r() * 6, r() * 112 + 400); g.stroke(); } } }
  if (kind === 'snow') { blot(1600, 3, 0.25); for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? `rgba(110,130,158,${0.18 + r() * 0.3})` : 'rgba(255,255,255,.95)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 2.5, 1 + r() * 2.5); } }
  if (kind === 'ice') for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.quadraticCurveTo(x + r() * 90, y + r() * 30, x + r() * 130, y + r() * 100); g.stroke(); }
  if (kind === 'lawn') blot(2200, 4, 0.35);
  // 油の板の細いひび
  g.strokeStyle = 'rgba(70,50,30,.22)'; g.lineWidth = 1;
  for (let i = 0; i < 90; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += r() * 30 - 15; y += r() * 30 - 15; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});

export default {
  ground: 0.3,
  dust: [0.04, 0.08, '#d8c498'],
  floor: { main: ['#a88f66', '#9c845e'], snow: ['#e4e8e4', '#dce2e0'], ice: ['#b4d2cc', '#aaccc6'], court: ['#a8926c', '#9e8864'], table: ['#a0683c', '#966036'], tower: ['#bda078', '#b0946e'] },
  trim: { color: '#d8c8a0', roughness: 0.5 },
  rail: { color: '#7a5232', roughness: 0.5 },
  thick: 0.45,
  skirt: (w) => (w.cell.mat === 'table' ? 0.22 : w.cell.mat === 'ice' ? 0.4 : 60),
  mat(name) {
    const kind = { snowroad: 'snow', wheatroad: 'lawn', ledge: 'tower' }[name] || name;
    return once('mat' + name, () => new THREE.MeshStandardMaterial({ vertexColors: true, map: floorTex(kind), roughness: kind === 'ice' ? 0.16 : kind === 'snow' ? 1 : 0.6, metalness: kind === 'ice' ? 0.12 : 0.02 }));
  },
  side(name) {
    const c = { snow: '#c3c9c2', snowroad: '#c9cfc8', ice: '#86a8a0', court: '#8c7454', table: '#7a5030', tower: '#9c7a56', ledge: '#a8865c', wheatroad: '#8a6a3c' }[name] || '#8c7454';
    return once('side' + name, () => oil(new THREE.MeshStandardMaterial({ color: c, roughness: /snow/.test(name) ? 1 : 0.82, side: THREE.DoubleSide }), /tower|court|ledge/.test(name) ? 1 : 0));
  },
  paint(s, u, v, p) {
    const c = PAINT[s.skin]; if (!c) return C('#a88f66');
    const edge = v < 0.1 || v > 0.9;
    if (s.skin === 'ledge') return C(edge ? '#8a6a48' : c[Math.floor(u * 40 + (v > 0.5 ? 0.5 : 0)) % 2]);
    if (s.skin === 'wheatroad') return C(edge ? '#8c6a34' : v > 0.28 && v < 0.4 || v > 0.6 && v < 0.72 ? '#8a6a3e' : c[0]);
    const n = Math.sin(p[0] * 2.3 + Math.sin(p[2] * 1.7) * 2) * Math.sin(p[2] * 2.9 + p[0]), g = Math.abs(Math.sin(p[0] * 91.7 + p[2] * 47.3));
    return C(edge ? '#eef0ec' : v > 0.3 && v < 0.38 || v > 0.62 && v < 0.7 ? '#bcc6c8' : c[0]).offsetHSL(0, 0.02 * Math.max(0, -n), 0.045 * n - 0.05 * g);
  },
  build,
  mover: movers,
  goal,
  check(c, i, kit) {
    // 通った所には旗が上がる
    const g = new THREE.Group(), x = c.x + 0.2, z = c.z + 0.2, b = new Bag(), f = new Bag();
    b.cyl(WOOD, x, c.h + 0.6, z, 0.045, 1.2, 5).ball(GOLD, x, c.h + 1.24, z, 0.07);
    f.add(CONE(4), '#a8432c', 0.3, 0, 0, 0, 0, -Math.PI / 2, 0.19, 0.6, 0.02);
    const flag = f.mesh(); g.add(b.mesh(), flag);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; flag.position.set(x, c.h + (on ? 1.02 : 0.3), z); flag.rotation.y = on ? Math.sin(t * 3 + i) * 0.35 : 0; });
    return g;
  },
  sky,
  mood,
  post: {
    uniforms,
    // 油絵の板。くすませて、斜めの薄いつやと四隅の古色を足す
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform vec2 px; uniform vec3 grade;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tDiffuse, v).rgb;
        float l = dot(c, vec3(.3, .59, .11));
        c = mix(vec3(l), c, .94) * grade;
        c = mix(c, c * vec3(1.03, .995, .9) + vec3(.012, .01, .004), .35);
        c *= .985 + .03 * h(floor(gl_FragCoord.xy / 2.));
        c += vec3(.035, .03, .02) * smoothstep(.16, 0., abs(v.x * .8 + v.y - 1.25));
        vec2 d = v - .5; c *= 1. - dot(d, d) * .35;
        gl_FragColor = vec4(c, 1.);
      }`,
  },
};
