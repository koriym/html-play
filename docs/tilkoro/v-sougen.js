import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const C = (h) => new THREE.Color(h);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ── 形を色ごとに持たせて、まとめて描く ─────────────
function piece(geo, color, x = 0, y = 0, z = 0, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (o.s) g.scale(...o.s);
  if (o.r) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.r)));
  g.translate(x, y, z);
  const c = lin(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
// 2 点を結ぶ棒
function rod(a, b, r, color, n = 5) {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.CylinderGeometry(r, r, d.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return piece(g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const BALL = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const CYL = (a, b, h, n = 8, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const CONE = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
const sheetMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
const glowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3 });
glowMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); };
const solid = (list, cast = true, mat = paintMat) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const lamps = (list) => new THREE.Mesh(mergeGeometries(list), glowMat);
const S = {};

// ── 地面 ─────────────────────────────
const G = { samples: new Map(), all: [] };
function gather(lv) {
  G.samples.clear(); G.all = [];
  const add = (x, y, z) => { const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); (G.samples.get(k) || G.samples.set(k, []).get(k)).push([x, y, z]); };
  for (const c of lv.cells.values()) { const y = Math.min(...c.h); add(c.x + 0.5, y, c.z + 0.5); G.all.push([c.x + 0.5, y, c.z + 0.5]); }
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 2) { const p = s.pts[i]; add(p[0], p[1], p[2]); if (i % 16 === 0) G.all.push(p); }
  for (const p of [[20, 10.6, 2], [23, 10.2, 2], [25, 9.9, 2], [61.5, 4.4, 31], [62.5, 4.3, 31], [67.8, 4.2, 44], [67.8, 2, 47]]) G.all.push(p);
}
function near(x, z, R) {
  let d = 1e9, low = 1e9; const i = Math.floor(x / 4), j = Math.floor(z / 4);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of G.samples.get((i + a) + ',' + (j + b)) || []) {
    const e = Math.hypot(p[0] - x, p[2] - z); if (e < d) d = e; if (e < R && p[1] < low) low = p[1];
  }
  return { d, low };
}
const ravine = (x, z) => ease(2.2, 0.6, Math.abs(x - 62)) * ease(10, 6, Math.abs(z - 31));
function height(x, z) {
  let a = 0, b = 0;
  for (const p of G.all) { const q = (p[0] - x) ** 2 + (p[2] - z) ** 2 + 5, w = 1 / (q * q); a += p[1] * w; b += w; }
  const n = near(x, z, 3.4);
  let y = a / b - 1.25 + Math.sin(x * 0.23 + z * 0.11) * 0.6 + Math.sin(x * 0.09 - z * 0.24 + 2) * 0.55;
  // 道の手前(画面の下側)は低く保ち、玉を隠さない
  if (n.low < 1e8) y = Math.min(y, n.low - 0.7);
  // らくだの通り道は掘り下げ、脚を見せる
  return y - 1.3 * sandMask(x, z) - ravine(x, z) * 4 - 1.8 * ease(18.5, 21, x) * ease(27.5, 25, x) * ease(3.6, 1.4, Math.abs(z - 1.9));
}
// 場所ごとの土の色。0:村の草 1:草の海 2:砂 3:赤土 4:夜の野
const GREEN = C('#5f8f42'), LIME = C('#9cb04c'), STEPPE = C('#b89c58'), SAND = C('#dcae69'), RED = C('#b4573a'), FAR = C('#8aa35a');
const sandness = (x, z) => ease(42, 49, x) * ease(70, 58, x) * ease(8, 20, z) * ease(52, 40, z);
function soil(x, z, out) {
  const p = Math.sin(x * 0.19 + Math.sin(z * 0.13) * 2) * Math.sin(z * 0.17 + x * 0.05), q = Math.sin(x * 0.61 + z * 0.47) * Math.sin(z * 0.83 - x * 0.3);
  out.copy(GREEN).lerp(LIME, ease(-0.3, 0.6, p)).lerp(STEPPE, ease(0.1, 0.9, -p) * 0.8);
  if (ease(24, 36, x) * ease(30, 18, z) > 0) out.lerp(FAR, 0.4 * ease(24, 36, x));
  out.lerp(SAND, sandness(x, z));
  out.lerp(RED, Math.max(ravine(x, z), ease(62, 67, x) * ease(44, 36, z) * ease(12, 24, z) * 0.6));
  return out.multiplyScalar(0.93 + 0.09 * q);
}
const X0 = -46, X1 = 124, Z0 = -46, Z1 = 104, STEP = 1.5;
function groundTex() {
  return canvasTex(512, (g, s) => {
    const r = rng(17);
    g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, s, s);
    const at = (draw) => { const x = r() * s, y = r() * s; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) draw(x + dx, y + dy); };
    for (let i = 0; i < 90; i++) { const q = 18 + r() * 40, c = r() < 0.5 ? 'rgba(90,110,60,0.13)' : 'rgba(255,255,230,0.2)'; at((x, y) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, q, q * 0.6, 0.6, 0, 7); g.fill(); }); }
    for (let i = 0; i < 2600; i++) { const h = 4 + r() * 9, l = (r() - 0.3) * 6, c = r() < 0.55 ? 'rgba(70,95,40,0.32)' : 'rgba(255,255,220,0.6)'; at((x, y) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - h); g.stroke(); }); }
  });
}
function terrain(group) {
  const nx = Math.ceil((X1 - X0) / STEP), nz = Math.ceil((Z1 - Z0) / STEP), pos = [], col = [], idx = [], c = new THREE.Color();
  G.h = new Float32Array((nx + 1) * (nz + 1)); G.nx = nx; G.nz = nz;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + i * STEP, z = Z0 + j * STEP, y = height(x, z);
    G.h[j * (nx + 1) + i] = y; pos.push(x, y, z); soil(x, z, c); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 9, pos[i + 2] / 9);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const map = groundTex(); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  G.mat = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.96 });
  G.mat.onBeforeCompile = (sh) => silver(sh, SEA, 0.3);
  const m = new THREE.Mesh(g, G.mat); m.receiveShadow = true; group.add(m);
}
function gy(x, z) { return flatY(x, z) + duneAt(x, z); }
// 砂の海。稜線は q = 一定の線で、q が増える側(手前)が急な影の面
const DUNE_L = 8;
const wob = (t) => 2.2 * Math.sin(t * 0.22) + 1.1 * Math.sin(t * 0.53);
const sandMask = (x, z) => {
  const rx = (x - 56) / 16, rz = (z - 17) / (z < 17 ? 32 : 24), n = 0.14 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) * Math.sin(z * 0.63 + x * 0.21);
  return ease(0, 0.3, 1 - Math.hypot(rx, rz) + n) * ease(41, 48, x);
};
const ridge = (p) => p < 0.75 ? Math.pow(p / 0.75, 1.7) : Math.pow(Math.max(0, 1 - (p - 0.75) / 0.25), 1.2);
function duneAt(x, z) {
  const m = sandMask(x, z);
  if (m <= 0) return 0;
  let d = 1e9, low = 1e9;
  for (const p of G.all) { const e = Math.hypot(p[0] - x, p[2] - z); if (e < d) d = e; if (e < 4 && p[1] < low) low = p[1]; }
  const q = 0.5 * x + 0.866 * z, t = 0.866 * x - 0.5 * z, u = (q + wob(t)) / DUNE_L, k = Math.floor(u);
  let h = ridge(u - k) * (1.5 + 1.7 * ease(2, 10, d)) * (0.72 + 0.28 * Math.sin(t * 0.31 + k * 2.4)) * m;
  // 道の近くは道より低くする
  if (low < 1e8) h = Math.max(0, Math.min(h, low - 0.45 - flatY(x, z)));
  return h;
}
function flatY(x, z) {
  const i = clamp((x - X0) / STEP, 0, G.nx - 1), j = clamp((z - Z0) / STEP, 0, G.nz - 1), a = Math.floor(i), b = Math.floor(j), f = i - a, e = j - b, h = (p, q) => G.h[q * (G.nx + 1) + p];
  return (h(a, b) * (1 - f) + h(a + 1, b) * f) * (1 - e) + (h(a, b + 1) * (1 - f) + h(a + 1, b + 1) * f) * e;
}

// 草の房。風で傾く。区画ごとに InstancedMesh にする
const wind = { value: 0 };
// 風の帯が銀色に走る。area は帯を出す範囲(x, z の下限と上限)
function silver(sh, area, gain = 1) {
  sh.uniforms.uWind = wind;
  sh.vertexShader = 'varying vec3 vSea;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
    vec4 sea = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      sea = instanceMatrix * sea;
    #endif
    vSea = sea.xyz;`);
  sh.fragmentShader = 'uniform float uWind;\nvarying vec3 vSea;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float wave = sin(vSea.x * 0.7 + vSea.z * 1.15 - uWind * 3.0 + 1.6 * sin(vSea.x * 0.4 - vSea.z * 0.27));
    float glint = 0.6 + 0.4 * sin(vSea.x * 2.3 - vSea.z * 1.9 + sin(vSea.z * 3.1));
    float inSea = ${area};
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.72, 0.6), smoothstep(0.55, 1.0, wave) * glint * inSea * float(${gain}));
    diffuseColor.rgb *= 1.0 - smoothstep(0.1, 0.9, -wave) * inSea * float(${gain}) * 0.34;`);
}
const SEA = 'smoothstep(9.0, 17.0, vSea.x) * smoothstep(48.0, 38.0, vSea.x) * smoothstep(-22.0, -6.0, vSea.z) * smoothstep(28.0, 20.0, vSea.z)';
function swayMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    silver(sh, SEA, 1.0);
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float gust = sin(wp.x * 0.45 + wp.z * 0.75 - uWind * 2.1);
      transformed.x += (0.18 + 0.32 * gust) * position.y * position.y * 2.2;
      transformed.z += (0.1 + 0.16 * gust) * position.y * position.y * 2.2;`);
  };
  return m;
}
function tuftGeo(blades, h, w, a, b, seed) {
  const r = rng(seed), pos = [], col = [], ca = lin(a), cb = lin(b);
  for (let i = 0; i < blades; i++) {
    const x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.5, t = h * (0.6 + r() * 0.6), yaw = r() * 3.14, dx = Math.cos(yaw) * w, dz = Math.sin(yaw) * w, lx = (r() - 0.5) * 0.2;
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, t, z);
    col.push(ca.r, ca.g, ca.b, ca.r, ca.g, ca.b, cb.r, cb.g, cb.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
}
function scatter(group, geo, mat, spots, cast = false) {
  const tiles = new Map();
  for (const s of spots) { const k = Math.floor(s[0] / 22) + ',' + Math.floor(s[2] / 22); (tiles.get(k) || tiles.set(k, []).get(k)).push(s); }
  const o = new THREE.Object3D();
  for (const list of tiles.values()) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, k, yaw], i) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.set(0, yaw, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.receiveShadow = true; m.castShadow = cast; m.computeBoundingSphere(); group.add(m);
  }
}
function vegetation(group) {
  const r = rng(5), green = [], gold = [], dew = [], flower = [], stone = [];
  for (let i = 0; i < 26000 && green.length + gold.length < 5200; i++) {
    const x = X0 * 0.5 + r() * (X1 * 0.85), z = Z0 * 0.6 + r() * (Z1 * 0.9), n = near(x, z, 2);
    if (n.d > 16 || n.d < 0.7) continue;
    if (Math.hypot(x - 67.8, z - 52) < 5.4 || ravine(x, z) > 0.2) continue;
    const sand = sandness(x, z), y = gy(x, z);
    if (sand > 0.5) { if (r() < 0.07) stone.push([x, y, z, 0.4 + r() * 1.2, r() * 6]); else if (r() < 0.1) gold.push([x, y, z, 0.5 + r() * 0.4, r() * 6]); continue; }
    const sea = x > 22 && x < 46 && z > -4 && z < 26;
    (sea && r() < 0.55 || r() < 0.2 ? gold : green).push([x, y, z, (sea ? 1.15 : 0.75) + r() * 0.6, r() * 6]);
    if (x < 14 && r() < 0.16) dew.push([x + 0.1, y + 0.34 + r() * 0.1, z, 0.6 + r(), 0]);
    if (r() < 0.035) flower.push([x + r() * 0.5, y + 0.22, z + r() * 0.5, 0.7 + r() * 0.6, r() * 6]);
  }
  const sm = swayMat(); G.sway = sm;
  scatter(group, tuftGeo(7, 0.5, 0.035, '#5d8a35', '#c3d96a', 3), sm, green);
  scatter(group, tuftGeo(7, 0.62, 0.03, '#8d9238', '#f2dc8a', 4), sm, gold);
  S.dewMat = new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.9 });
  const dm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), S.dewMat, dew.length), o = new THREE.Object3D();
  dew.forEach(([x, y, z, k], i) => { o.position.set(x, y, z); o.scale.setScalar(k); o.updateMatrix(); dm.setMatrixAt(i, o.matrix); }); dm.userData.fx = true; group.add(dm);
  const petal = mergeGeometries([piece(BALL(0.06, 0), '#ffffff', 0, 0, 0, { s: [1, 0.5, 1] }), piece(BALL(0.028, 0), '#f2c14e', 0, 0.035, 0)]);
  scatter(group, petal, paintMat, flower);
  scatter(group, piece(BALL(0.2, 0), '#b98763', 0, 0.02, 0, { s: [1.2, 0.6, 1] }), paintMat, stone, true);
}

// 床の縁を隠す草と石。四角い輪郭を崩す
function fringe(group, lv) {
  const r = rng(29), stones = [], tufts = [];
  for (const w of lv.walls) {
    if (!w.open) continue;
    const name = w.cell.mat;
    for (let i = 0; i < 3; i++) {
      const f = (i + r()) / 3, x = w.a[0] + (w.b[0] - w.a[0]) * f, z = w.a[2] + (w.b[2] - w.a[2]) * f, y = w.a[1] + (w.b[1] - w.a[1]) * f;
      if (name === 'lawn') tufts.push([x, y - 0.22, z, 0.7 + r() * 0.3, r() * 6]);
      else if (name === 'floor') stones.push([x, y - 0.14, z, 0.55 + r() * 0.5, r() * 6]);
    }
  }
  scatter(group, tuftGeo(8, 0.42, 0.04, '#6d9440', '#d8df7a', 8), paintMat, tufts);
  scatter(group, piece(BALL(0.2, 0), '#c48a62', 0, 0, 0, { s: [1, 0.8, 1] }), paintMat, stones);
}
// 敷物の房。辺の外へ細い糸を垂らす
function tassels(group, lv) {
  const list = [], r = rng(31);
  for (const w of lv.walls) {
    if (!w.open || w.cell.mat !== 'cloth') continue;
    for (let i = 0; i < 6; i++) {
      const f = (i + 0.5) / 6, x = w.a[0] + (w.b[0] - w.a[0]) * f, z = w.a[2] + (w.b[2] - w.a[2]) * f, y = w.a[1] + (w.b[1] - w.a[1]) * f;
      const cx = w.cell.x + 0.5, cz = w.cell.z + 0.5, out = (w.a[0] === w.b[0] ? [Math.sign(x - cx), 0] : [0, Math.sign(z - cz)]);
      list.push(piece(BOX(out[0] ? 0.26 : 0.06, 0.035, out[1] ? 0.26 : 0.06), i % 2 ? '#c4523a' : '#efe2c2', x + out[0] * 0.13, y - 0.05 - r() * 0.04, z + out[1] * 0.13));
    }
  }
  if (list.length) group.add(solid(list, false));
}

// ── 天幕の家 ─────────────────────────
const FELT = '#f1eadb', FELT2 = '#e3dac6', WOOD = '#c4622f', DOOR = '#cf5a32', ROPE = '#8a6a48';
function ger(r0 = 2, wallH = 1.3) {
  const l = [], roofH = r0 * 0.5;
  l.push(piece(CYL(r0, r0, wallH, 20, true), FELT, 0, wallH / 2, 0));
  l.push(piece(CYL(r0 * 0.24, r0 * 1.06, roofH, 20, true), FELT2, 0, wallH + roofH / 2, 0));
  for (const y of [wallH * 0.3, wallH * 0.68, wallH - 0.02]) l.push(piece(new THREE.TorusGeometry(r0 + 0.02, 0.035, 4, 24), ROPE, 0, y, 0, { r: [Math.PI / 2, 0, 0] }));
  l.push(piece(new THREE.TorusGeometry(r0 * 0.24, 0.07, 5, 16), WOOD, 0, wallH + roofH, 0, { r: [Math.PI / 2, 0, 0] }));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; l.push(rod([Math.cos(a) * r0 * 0.24, wallH + roofH + 0.03, Math.sin(a) * r0 * 0.24], [Math.cos(a) * r0 * 1.05, wallH + 0.05, Math.sin(a) * r0 * 1.05], 0.02, ROPE, 4)); }
  // 戸口は画面の手前へ向ける
  const a = Math.PI / 4, dx = Math.sin(a) * r0, dz = Math.cos(a) * r0;
  l.push(piece(BOX(0.82, 1.08, 0.12), '#e8b04a', dx, 0.54, dz, { r: [0, a, 0] }), piece(BOX(0.64, 0.94, 0.16), DOOR, dx, 0.49, dz, { r: [0, a, 0] }), piece(BOX(0.08, 0.6, 0.18), '#e8b04a', dx, 0.55, dz, { r: [0, a, 0] }));
  l.push(piece(CYL(0.09, 0.09, 0.9, 7), '#4a4038', r0 * 0.12, wallH + roofH + 0.2, 0));
  return solid(l);
}
// 煙。同じ玉を使い回して上へ流す
function smoke(group, anim, spots) {
  const n = 9, mat = new THREE.MeshStandardMaterial({ color: '#f4f0ea', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
  const m = new THREE.InstancedMesh(BALL(0.2, 1), mat, spots.length * n), o = new THREE.Object3D(); m.userData.fx = true; m.frustumCulled = false; group.add(m);
  anim.push((t) => {
    spots.forEach(([x, y, z], j) => { for (let i = 0; i < n; i++) { const k = (t * 0.16 + i / n + j * 0.37) % 1; o.position.set(x + k * k * 2.6 + Math.sin(t + i) * 0.12, y + k * 3.4, z + k * 0.7); o.scale.setScalar((0.35 + k * 1.5) * Math.min(1, (1 - k) * 2.5)); o.updateMatrix(); m.setMatrixAt(j * n + i, o.matrix); } });
    m.instanceMatrix.needsUpdate = true;
  });
}
function village(group, anim) {
  const spots = [[-3.6, 0.6, 2.1], [0.2, -4.6, 2.3], [6.2, -5.4, 1.7], [-6.5, -7, 1.9], [11.5, -7.5, 1.8], [-2.5, 8, 1.6]], chimneys = [];
  for (const [x, z, r0] of spots) { const y = gy(x, z), g = ger(r0); g.position.set(x, y, z); group.add(g); chimneys.push([x + r0 * 0.12, y + 1.3 + r0 * 0.5 + 0.7, z]); }
  smoke(group, anim, chimneys.slice(0, 4));
  // 干し場の乳の桶と、つながれた子馬の杭
  const l = [];
  for (const [x, z] of [[-0.8, 4.8], [-1.5, 4.4], [7, -1.6], [-0.9, -1.4]]) { const y = gy(x, z); l.push(piece(CYL(0.24, 0.2, 0.5, 10), '#9a6a42', x, y + 0.25, z), piece(CYL(0.2, 0.2, 0.06, 10), '#fbf6ea', x, y + 0.5, z)); }
  for (let i = 0; i < 6; i++) { const x = 3.5 + i * 0.9, z = -2.2; l.push(piece(CYL(0.05, 0.07, 0.9, 5), '#7a5636', x, gy(x, z) + 0.45, z)); if (i) l.push(rod([x - 0.9, gy(x - 0.9, z) + 0.8, z], [x, gy(x, z) + 0.8, z], 0.025, ROPE)); }
  group.add(solid(l));
}
// 人。顔は描かない
function person(coat, sash, k = 1) {
  return solid([piece(CYL(0.13, 0.27, 0.66, 8), coat, 0, 0.33, 0), piece(CYL(0.165, 0.175, 0.09, 8), sash, 0, 0.43, 0), piece(BALL(0.135, 1), '#c89070', 0, 0.82, 0), piece(CONE(0.17, 0.17, 8), sash, 0, 0.97, 0),
    rod([-0.13, 0.62, 0], [-0.36, 0.45, 0.05], 0.05, coat), rod([0.13, 0.62, 0], [0.36, 0.45, 0.05], 0.05, coat)].map((g) => g.scale(k, k, k)));
}
// 家がほどける所。格子の壁が縮み、屋根の棒が閉じ、白い布がめくれる
function unfolding(group, anim) {
  const lattice = (len) => {
    const l = [], n = Math.round(len / 0.34);
    for (let i = 0; i <= n; i++) { const x = (i / n) * len; l.push(rod([x, 0, 0], [x + 0.9, 1.25, 0], 0.028, WOOD, 4), rod([x, 1.25, 0.05], [x + 0.9, 0, 0.05], 0.028, '#dd8a3c', 4)); }
    return solid(l);
  };
  const walls = [[6.6, -0.9], [10.4, -1.3]].map(([x, z]) => { const m = lattice(2.6); m.position.set(x, gy(x + 1.5, z), z); group.add(m); return m; });
  // 傘のように閉じる屋根の棒
  const hubs = [[8.8, -3.2], [13.6, -2.4]].map(([x, z]) => {
    const y = gy(x, z) + 2.4, hub = new THREE.Group(), spokes = [];
    hub.position.set(x, y, z); group.add(hub);
    hub.add(solid([piece(new THREE.TorusGeometry(0.34, 0.08, 6, 14), WOOD, 0, 0, 0, { r: [Math.PI / 2, 0, 0] }), piece(CYL(0.06, 0.06, 2.4, 6), ROPE, 0, -1.2, 0)]));
    for (let i = 0; i < 12; i++) { const p = new THREE.Group(), s = solid([rod([0.3, 0, 0], [2.1, 0, 0], 0.045, '#dd7a34')]); p.rotation.y = (i / 12) * TAU; p.add(s); hub.add(p); spokes.push(s); }
    return { x, spokes };
  });
  // めくれる白い布
  const cloths = [[7.6, -2.6], [12.3, -0.9]].map(([x, z], j) => {
    const g = new THREE.PlaneGeometry(2.2, 1.6, 12, 8); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: FELT, roughness: 0.95, side: THREE.DoubleSide })); m.position.set(x, gy(x, z) + 0.5, z); m.castShadow = true; group.add(m);
    return { m, base: g.attributes.position.array.slice(), j };
  });
  const folk = [[7.4, -0.2, '#3f6fa0', '#e8b04a', 1], [11.8, -0.3, '#a0453a', '#3f8a78', 1], [13.4, -0.5, '#7a5a9a', '#e8d070', 0.7], [6.1, -1.6, '#3f8a78', '#c4523a', 1]].map(([x, z, a, b, k]) => { const p = person(a, b, k); p.position.set(x, gy(x, z), z); p.rotation.y = 0.6; group.add(p); return p; });
  anim.push((t, w) => {
    const p = w.ball.x;
    walls.forEach((m, i) => { m.scale.x = 1 - 0.68 * ease(5 + i * 3.6, 10 + i * 3.6, p); });
    for (const h of hubs) for (const s of h.spokes) s.rotation.z = -1.3 * ease(h.x - 4, h.x + 1, p);
    for (const c of cloths) {
      const a = c.m.geometry.attributes.position, lift = ease(3 + c.j * 4.5, 9 + c.j * 4.5, p);
      for (let i = 0; i < a.count; i++) { const x = c.base[i * 3], u = x / 2.2 + 0.5; a.array[i * 3 + 1] = lift * u * u * 1.5 + Math.sin(x * 3 + t * 3) * 0.08 * (0.3 + lift); a.array[i * 3] = x * (1 - 0.3 * lift * u); }
      a.needsUpdate = true; c.m.geometry.computeVertexNormals();
    }
    folk.forEach((q, i) => { q.position.y = gy(q.position.x, q.position.z) + Math.abs(Math.sin(t * 2.2 + i * 2)) * 0.05; q.rotation.z = Math.sin(t * 1.7 + i) * 0.05; });
  });
}

// ── 動物 ─────────────────────────────
// 二こぶのらくだ。脚は別の群れにして歩かせる
function camelBody(cargo = true, coat = '#d49a54') {
  const l = [];
  l.push(piece(BALL(0.6, 1), coat, 0, 0, 0, { s: [1.65, 0.8, 0.85] }));
  l.push(piece(CONE(0.34, 0.62, 7), '#8f6438', -0.5, 0.56, 0), piece(CONE(0.34, 0.62, 7), '#8f6438', 0.45, 0.58, 0));
  l.push(rod([0.8, 0, 0], [1.35, 0.55, 0], 0.17, coat, 7), rod([1.35, 0.55, 0], [1.45, 1.05, 0], 0.13, coat, 7));
  l.push(piece(BALL(0.2, 1), coat, 1.62, 1.13, 0, { s: [1.5, 0.85, 0.85] }), piece(CONE(0.05, 0.13, 4), '#7a5230', 1.45, 1.36, 0.09), piece(CONE(0.05, 0.13, 4), '#7a5230', 1.45, 1.36, -0.09), piece(BALL(0.035, 0), '#2a1a10', 1.72, 1.2, 0.17));
  l.push(rod([-0.95, 0.1, 0], [-1.15, -0.5, 0], 0.05, '#7a5230'));
  // 首、こぶ、胸の長い毛
  const r = rng(63), fur = (x, y, z, len) => l.push(piece(CONE(0.07, len, 4), r() < 0.5 ? '#8a5c30' : '#a5743e', x, y, z, { r: [Math.PI + (r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7] }));
  for (let i = 0; i < 22; i++) { const u = i / 21; fur(0.82 + u * 0.6, -0.12 + u * 0.95, (r() - 0.5) * 0.24, 0.3); }
  for (let i = 0; i < 26; i++) fur(-0.8 + r() * 1.6, -0.34 - r() * 0.1, (r() < 0.5 ? -1 : 1) * r() * 0.36, 0.26);
  for (const hx of [-0.5, 0.45]) for (let i = 0; i < 7; i++) l.push(piece(CONE(0.07, 0.22, 4), '#6e4824', hx + (r() - 0.5) * 0.2, 0.86 + r() * 0.05, (r() - 0.5) * 0.2, { r: [(r() - 0.5), 0, (r() - 0.5)] }));
  if (cargo) for (const sz of [-1, 1]) {
    l.push(piece(BOX(1.15, 0.72, 0.06), '#d8342a', 0, 0.02, sz * 0.58), piece(BOX(1.17, 0.16, 0.07), '#2356c8', 0, 0.12, sz * 0.58), piece(BOX(1.17, 0.06, 0.075), '#f4d060', 0, -0.08, sz * 0.58));
    for (let i = 0; i < 9; i++) l.push(piece(CONE(0.045, 0.18, 4), i % 2 ? '#2356c8' : '#f4d060', -0.52 + i * 0.13, -0.42, sz * 0.58, { r: [Math.PI, 0, 0] }));
  }
  if (cargo) l.push(piece(BOX(1.3, 0.34, 1.1), '#a0453a', 0, 0.4, 0), piece(BOX(1.34, 0.08, 1.14), '#e8b04a', 0, 0.44, 0), piece(CYL(0.24, 0.24, 1.3, 9), FELT, -0.05, 0.75, 0, { r: [Math.PI / 2, 0, 0] }));
  return solid(l);
}
function legs(parent, n, len, color, spread, wide) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); g.position.set((i < 2 ? 1 : -1) * spread, 0, (i % 2 ? 1 : -1) * wide);
    g.add(solid([piece(CYL(0.11, 0.07, len, 6), color, 0, -len / 2, 0), piece(CYL(0.09, 0.12, 0.1, 6), '#4a3424', 0, -len, 0)]));
    parent.add(g); out.push(g);
  }
  return out;
}
const walk = (ls, p, amp) => ls.forEach((g, i) => { g.rotation.z = Math.sin(p + [0, Math.PI, Math.PI * 0.6, Math.PI * 1.6][i]) * amp; });
// らくだの荷かご(玉が乗る台)
function camelTray(m, kit) {
  const o = new THREE.Group(), beast = new THREE.Group(), l = [];
  l.push(piece(BOX(1.9, 0.16, 1.9), '#a0453a', 0, -0.09, 0), piece(BOX(1.5, 0.02, 1.5), '#2f6c8f', 0, -0.004, 0), piece(BOX(1.1, 0.022, 1.1), '#efe2c2', 0, -0.002, 0), piece(BOX(0.6, 0.024, 0.6), '#c4523a', 0, 0, 0, { r: [0, Math.PI / 4, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.push(piece(CYL(0.07, 0.07, 0.62, 7), WOOD, sx * 0.95, 0.22, sz * 0.95), piece(BALL(0.1, 1), '#e8b04a', sx * 0.95, 0.56, sz * 0.95));
  for (let i = 0; i < 9; i++) for (const sz of [-1, 1]) l.push(piece(BOX(0.07, 0.3, 0.04), i % 2 ? '#c4523a' : '#e8b04a', -0.8 + i * 0.2, -0.3, sz * 0.96));
  o.add(solid(l));
  const rail = (dir) => { const g = solid([-0.45, 0, 0.45].map((v) => piece(CYL(0.035, 0.035, 1.9, 6), '#e8d6b0', 0, 0.26 + v * 0.4, 0, { r: [dir % 2 ? 0 : Math.PI / 2, 0, dir % 2 ? Math.PI / 2 : 0] }))); o.add(g); return g; };
  const sides = { w: rail(0), e: rail(0), n: rail(1), s: rail(1) };
  sides.w.position.x = -0.95; sides.e.position.x = 0.95; sides.n.position.z = -0.95; sides.s.position.z = 0.95;
  const body = camelBody(true); body.position.set(0, -0.82, 0); beast.add(body);
  const hips = new THREE.Group(); hips.position.y = -1; beast.add(hips);
  const ls = legs(hips, 4, 1.1, '#b07c42', 0.68, 0.34);
  // 荷かごの下で首と脚がはみ出す大きさ
  beast.scale.setScalar(1.6); beast.position.y = 0.12; o.add(beast);
  let p = 0;
  kit.anim.push((t, w) => {
    const bob = m.going ? Math.abs(Math.sin(p)) * 0.05 : 0;
    o.position.set(m.px, m.py, m.pz); beast.position.y = bob - 0.05; beast.rotation.x = m.going ? Math.sin(p) * 0.04 : 0; p += m.going ? 0.075 : 0; walk(ls, p, m.going ? 0.34 : 0);
    for (const k in sides) sides[k].visible = !m.open.includes(k);
  });
  return o;
}
// 屋根を持ち上げる台。牛が綱を引く
function hoistTray(m, kit) {
  const o = new THREE.Group(), l = [];
  for (let i = 0; i < 7; i++) l.push(piece(BOX(0.25, 0.16, 1.9), i % 2 ? '#c4813f' : '#b06a30', -0.81 + i * 0.27, -0.09, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.push(piece(CYL(0.06, 0.06, 0.6, 6), WOOD, sx * 0.95, 0.2, sz * 0.95), rod([sx * 0.95, 0.45, sz * 0.95], [sx * 0.1, 2.4, 0], 0.025, '#d8c090'));
  o.add(solid(l));
  const rail = (dir) => { const g = solid([0.18, 0.44].map((y) => piece(CYL(0.035, 0.035, 1.9, 6), '#e8d6b0', 0, y, 0, { r: dir ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0] }))); o.add(g); return g; };
  const sides = { w: rail(0), e: rail(0), n: rail(1), s: rail(1) };
  sides.w.position.x = -0.95; sides.e.position.x = 0.95; sides.n.position.z = -0.95; sides.s.position.z = 0.95;
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const k in sides) sides[k].visible = !m.open.includes(k); });
  return o;
}
function beside(group, anim) {
  // 牛車。荷台に丸めた布と格子を積んで、木の輪で進む
  const ox = (x, z, yaw) => {
    const g = new THREE.Group(), l = [], coat = '#5a4436';
    l.push(piece(BALL(0.45, 1), coat, 1.5, 0.75, 0, { s: [1.5, 0.95, 0.9] }), piece(BOX(0.42, 0.38, 0.34), coat, 2.25, 0.98, 0), piece(CONE(0.05, 0.3, 5), '#e8dcc0', 2.28, 1.25, 0.18, { r: [0.5, 0, 0] }), piece(CONE(0.05, 0.3, 5), '#e8dcc0', 2.28, 1.25, -0.18, { r: [-0.5, 0, 0] }));
    for (const [a, b] of [[1.15, 0.22], [1.15, -0.22], [1.85, 0.22], [1.85, -0.22]]) l.push(piece(CYL(0.1, 0.08, 0.55, 6), coat, a, 0.27, b));
    l.push(piece(BOX(1.7, 0.14, 1.05), '#9a6a42', -0.1, 0.75, 0), rod([0.7, 0.75, 0.3], [1.6, 0.85, 0.3], 0.04, '#9a6a42'), rod([0.7, 0.75, -0.3], [1.6, 0.85, -0.3], 0.04, '#9a6a42'));
    l.push(piece(CYL(0.27, 0.27, 1.5, 10), FELT, -0.2, 1.08, -0.26, { r: [0, 0, Math.PI / 2] }), piece(CYL(0.27, 0.27, 1.5, 10), FELT2, -0.1, 1.08, 0.28, { r: [0, 0, Math.PI / 2] }), piece(CYL(0.22, 0.22, 1.1, 10), DOOR, -0.15, 1.5, 0, { r: [Math.PI / 2, 0, 0] }));
    g.add(solid(l));
    const wheels = [-0.66, 0.66].map((s) => {
      const q = [piece(new THREE.TorusGeometry(0.55, 0.09, 6, 18), '#7a5232')];
      for (let i = 0; i < 6; i++) q.push(rod([0, 0, 0], [Math.cos((i / 6) * TAU) * 0.55, Math.sin((i / 6) * TAU) * 0.55, 0], 0.045, '#a87448'));
      const w = solid(q); w.position.set(-0.3, 0.6, s); g.add(w); return w;
    });
    g.position.set(x, gy(x, z), z); g.rotation.y = yaw; group.add(g);
    return { g, wheels, x, z };
  };
  const carts = [ox(17, -11, 0), ox(23, -12, 0), ox(72.8, 40, -Math.PI / 2)];
  // 後ろを歩く隊列。太陽電池の板を積むらくだ、子羊を乗せるらくだ、茶瓶を下げるらくだ
  const line = [0, 1, 2].map((k) => {
    const g = new THREE.Group(), body = camelBody(k !== 0, ['#d49a54', '#ecc486', '#a86c3a'][k]);
    g.scale.setScalar(2.2);
    body.position.y = 1.35; g.add(body);
    const hips = new THREE.Group(); hips.position.y = 1.2; g.add(hips);
    const ls = legs(hips, 4, 1.1, '#a87a48', 0.68, 0.32);
    if (k === 0) { const q = [piece(BOX(1.25, 0.07, 0.95), '#1f3a68', -0.1, 2.35, 0.1, { r: [0.35, 0, 0] })]; for (let i = -1; i <= 1; i++) q.push(piece(BOX(0.03, 0.02, 0.96), '#cfd8e8', -0.1 + i * 0.3, 2.39, 0.1, { r: [0.35, 0, 0] })); q.push(piece(BOX(1.1, 0.4, 0.9), '#3f6fa0', -0.05, 1.95, 0)); g.add(solid(q)); }
    let lamb = null;
    if (k === 1) { g.add(solid([piece(BOX(0.5, 0.42, 0.3), '#8a5a34', -0.1, 1.55, 0.6)])); lamb = solid([piece(BALL(0.17, 1), '#fbf6ea'), piece(BALL(0.11, 1), '#3a2c24', 0.14, 0.04, 0.02), piece(CONE(0.04, 0.12, 4), '#fbf6ea', 0.1, 0.17, 0.08), piece(CONE(0.04, 0.12, 4), '#fbf6ea', 0.1, 0.17, -0.06)]); lamb.position.set(-0.1, 1.82, 0.62); g.add(lamb); }
    if (k === 2) g.add(solid([piece(BALL(0.2, 1), '#c9a24a', 0.45, 1.35, 0.62, { s: [1, 0.85, 1] }), piece(CONE(0.05, 0.25, 5), '#c9a24a', 0.68, 1.42, 0.62, { r: [0, 0, -1] }), piece(new THREE.TorusGeometry(0.14, 0.025, 5, 12), '#8a6a30', 0.45, 1.53, 0.62)]));
    group.add(g);
    return { g, ls, lamb, k };
  });
  smokeSmall(group, anim, line[2].g, 0.75, 1.55, 0.62);
  anim.push((t, w) => {
    const c = w.movers.find((q) => q.skin === 'camel'), s = c.s;
    for (const q of line) {
      const x = 14 + q.k * 6 + s * 6, z = -3.6 - (q.k % 2) * 0.9;
      q.g.position.set(x, gy(x, z) + Math.abs(Math.sin(t * 3 + q.k * 2)) * (c.going ? 0.14 : 0.03), z); q.g.rotation.x = Math.sin(t * 3 + q.k * 2) * 0.035; walk(q.ls, t * 3 + q.k * 2, c.going ? 0.3 : 0.05);
      if (q.lamb) { q.lamb.position.y = 1.78 + Math.max(0, Math.sin(t * 1.3)) * 0.14; q.lamb.rotation.y = Math.sin(t * 0.8) * 0.8; }
    }
    carts.forEach((c2, i) => { const d = i < 2 ? s * 7 : 0; c2.g.position.x = c2.x + d; c2.wheels.forEach((q) => { q.rotation.z = -d / 0.55; }); });
  });
}
function smokeSmall(group, anim, host, x, y, z) {
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }), puffs = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(BALL(0.09, 1), mat); m.userData.fx = true; host.add(m); puffs.push(m); }
  anim.push((t) => puffs.forEach((m, i) => { const k = (t * 0.5 + i / 4) % 1; m.position.set(x + k * 0.2, y + k * 0.8, z); m.scale.setScalar(0.4 + k); }));
}

// 草の波の向こうを走る馬の群れ
function horses(group, anim) {
  const body = [], legl = [];
  body.push(piece(BALL(0.42, 1), '#ffffff', 0, 0, 0, { s: [1.55, 0.85, 0.72] }), piece(BALL(0.3, 1), '#ffffff', -0.45, 0.04, 0), rod([0.45, 0.1, 0], [0.92, 0.62, 0], 0.15, '#ffffff', 6));
  body.push(piece(BALL(0.17, 1), '#ffffff', 1.08, 0.62, 0, { s: [1.7, 0.85, 0.8], r: [0, 0, -0.45] }), piece(CONE(0.045, 0.14, 4), '#ffffff', 0.92, 0.86, 0.07), piece(CONE(0.045, 0.14, 4), '#ffffff', 0.92, 0.86, -0.07));
  for (let i = 0; i < 4; i++) body.push(piece(CONE(0.1, 0.4, 4), '#35251c', 0.42 + i * 0.13, 0.36 + i * 0.13, 0, { r: [0, 0, 1.15], s: [1, 1, 0.4] }));
  body.push(piece(CONE(0.16, 0.85, 6), '#35251c', -1.0, 0.05, 0, { r: [0, 0, 1.9] }));
  legl.push(piece(CYL(0.085, 0.04, 0.82, 5), '#ffffff', 0, -0.41, 0), piece(CYL(0.05, 0.075, 0.1, 5), '#2a1c14', 0, -0.83, 0));
  const N = 24, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const bm = new THREE.InstancedMesh(mergeGeometries(body), mat, N), lm = new THREE.InstancedMesh(mergeGeometries(legl), mat, N * 4);
  const r = rng(41), list = [], coats = ['#8a4a2a', '#5a3422', '#c08a50', '#2e221c', '#e8dcc4', '#a5602e', '#6a5a50'];
  for (let i = 0; i < N; i++) {
    list.push({ x: (i / N) * 32 + r() * 1.5, z: 19.5 + (i % 4) * 1.7 + r() * 1.1, k: i % 7 === 3 ? 0.86 : 1.25 + r() * 0.35, p: r() * 6 });
    const c = lin(coats[i % coats.length]); bm.setColorAt(i, c); for (let j = 0; j < 4; j++) lm.setColorAt(i * 4 + j, c);
  }
  for (const m of [bm, lm]) { m.castShadow = true; m.frustumCulled = false; group.add(m); }
  const o = new THREE.Object3D(), q = new THREE.Object3D(), M = new THREE.Matrix4();
  anim.push((t, w) => {
    list.forEach((h, i) => {
      const x = 24 + ((h.x + t * 4.6) % 32), z = h.z, p = t * 10 + h.p, edge = Math.min(1, (x - 24) / 3, (56 - x) / 3);
      o.position.set(x, gy(x, z) + (1.0 + Math.abs(Math.sin(p * 0.5)) * 0.22) * h.k, z); o.rotation.set(0, 0, Math.sin(p) * 0.08); o.scale.setScalar(h.k * Math.max(0.01, edge)); o.updateMatrix(); bm.setMatrixAt(i, o.matrix);
      for (let j = 0; j < 4; j++) {
        q.position.set(j < 2 ? 0.45 : -0.45, -0.14, j % 2 ? 0.17 : -0.17); q.rotation.z = Math.sin(p + (j < 2 ? 0 : 2.4) + (j % 2) * 0.5) * 0.9; q.updateMatrix();
        M.multiplyMatrices(o.matrix, q.matrix); lm.setMatrixAt(i * 4 + j, M);
      }
    });
    bm.visible = lm.visible = !w || w.ball.z < 41;
    bm.instanceMatrix.needsUpdate = lm.instanceMatrix.needsUpdate = true;
  });
}

// ── 砂の丘と赤い崖 ───────────────────
const clamp01 = (v) => Math.min(1, Math.max(0, v));
function sandSea(group, anim) {
  const lit = [C('#e4a862'), C('#ffe4a4')], dark = [C('#d29258'), C('#ac6038')], c = new THREE.Color(), pos = [], col = [], uv = [], idx = [], seen = [];
  const tone = new THREE.Color(), cols = 84, t0 = 12, dt = 0.7;
  const strip = (k, ps, face) => {
    const at = pos.length / 3;
    for (const p of ps) for (let i = 0; i <= cols; i++) {
      const t = t0 + i * dt, q = (k + p) * DUNE_L - wob(t), x = 0.5 * q + 0.866 * t, z = 0.866 * q - 0.5 * t;
      const n = 0.3 * Math.sin(x * 1.7 + Math.sin(z * 1.3) * 2) * Math.sin(z * 1.9 + x * 0.4), mix = ease(0.2, 0.75, sandMask(x, z) * 1.15 + (sandMask(x, z) > 0 ? n : -1));
      soil(x, z, c).lerp(tone.copy(face[0]).lerp(face[1], face === lit ? Math.pow(p / 0.75, 3) : 1 - (p - 0.75) * 4), mix);
      pos.push(x, gy(x, z) + (mix > 0.08 ? 0.13 : -0.3), z); col.push(c.r, c.g, c.b); uv.push(t / 5, q / 3.2); seen.push(mix > 0.08);
    }
    for (let j = 0; j < ps.length - 1; j++) for (let i = 0; i < cols; i++) {
      const a = at + j * (cols + 1) + i, b = a + cols + 1;
      for (const tri of [[a, b, a + 1], [a + 1, b, b + 1]]) if (tri.some((v) => seen[v])) idx.push(...tri);
    }
  };
  for (let k = 0; k < 11; k++) { strip(k, [0, 0.15, 0.3, 0.45, 0.58, 0.67, 0.72, 0.75], lit); strip(k, [0.75, 0.79, 0.86, 0.93, 1], dark); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const map = canvasTex(256, (g2, w) => {
    g2.fillStyle = '#f2f2f2'; g2.fillRect(0, 0, w, w);
    for (let i = 0; i < 9; i++) for (const [off, c2, lw] of [[0, '#dccbb2', 6], [8, '#ffffff', 5]]) { g2.strokeStyle = c2; g2.lineWidth = lw; g2.beginPath(); for (let x = 0; x <= w; x += 8) g2.lineTo(x, i * w / 9 + off + Math.sin((x / w) * TAU * 2 + i * 1.7) * 6); g2.stroke(); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  G.sand = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.95, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, G.sand); m.receiveShadow = true; group.add(m);
  // 稜線から風下へ舞う砂
  const r = rng(53), crest = [];
  for (let i = 0; i < 3000 && crest.length < 260; i++) {
    const t = t0 + r() * cols * dt, q = (Math.floor(r() * 10) + 0.75) * DUNE_L - wob(t), x = 0.5 * q + 0.866 * t, z = 0.866 * q - 0.5 * t;
    if (duneAt(x, z) > 0.7) crest.push([x, gy(x, z) + 0.15, z, r()]);
  }
  const dust = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: '#ffe4ae', transparent: true, opacity: 0.6, depthWrite: false }), crest.length * 3), o = new THREE.Object3D();
  dust.userData.fx = true; dust.frustumCulled = false; group.add(dust);
  anim.push((t) => {
    crest.forEach(([x, y, z, ph], j) => { for (let i = 0; i < 3; i++) { const k = (t * 0.5 + ph + i / 3) % 1; o.position.set(x + k * 1.1, y + Math.sin(k * Math.PI) * 0.5, z + k * 1.9); o.rotation.set(0, -1.05, 0); o.scale.set(3.5 * (1 - k), 0.35 * (1 - k), 0.8 * (1 - k)); o.updateMatrix(); dust.setMatrixAt(j * 3 + i, o.matrix); } });
    dust.instanceMatrix.needsUpdate = true;
  });
}
function cliff(x, z, w, h, d, seed) {
  const r = rng(seed), l = [], y = gy(x, z) - 0.8, bands = ['#a4503c', '#b05a42', '#a85440', '#bc7050', '#ac5640'];
  for (const [ox, oz, k, tall] of [[0, 0, 1, 1], [0.9, 0.35, 0.55, 0.6], [-0.75, 0.55, 0.42, 0.42]]) {
    // 層をまたいで同じ凹凸にして、縦の割れ目に見せる
    const lump = Array.from({ length: 11 }, () => 0.72 + r() * 0.5);
    let from = y;
    for (let i = 0; i < 9; i++) {
      const t = (h * tall / 9) * (0.6 + r() * 0.8), q = 1 - (i / 9) * 0.5 + (i === 8 ? 0.14 : 0);
      const g = new THREE.CylinderGeometry(0.94, 1.03, 1, 11, 1), a = g.attributes.position;
      for (let j = 0; j < a.count; j++) { const px = a.getX(j), pz = a.getZ(j), n = Math.round((Math.atan2(pz, px) / TAU + 1) * 11) % 11; if (px || pz) a.setXYZ(j, px * lump[n], a.getY(j), pz * lump[n]); }
      g.computeVertexNormals();
      l.push(piece(g, bands[(i + seed) % bands.length], x + ox * w, from + t / 2, z + oz * d, { s: [w * k * q, t, d * k * q] }));
      from += t;
      if (i < 8) l.push(piece(g.clone(), i % 3 === 1 ? '#f0c496' : '#6e2c22', x + ox * w, from, z + oz * d, { s: [w * k * q * 1.05, i % 3 === 1 ? 0.16 : 0.07, d * k * q * 1.05] }));
    }
    l.push(piece(BALL(1, 0), '#8f9a4c', x + ox * w, from, z + oz * d, { s: [w * k * 0.55, 0.18, d * k * 0.55] }));
  }
  // 崩れた裾と落ちた岩
  const skirt = new THREE.CylinderGeometry(0.95, 2, 1, 14, 2), a = skirt.attributes.position;
  for (let j = 0; j < a.count; j++) { const n = Math.round((Math.atan2(a.getZ(j), a.getX(j)) / TAU + 1) * 14) % 14, e = 0.8 + ((n * 7 + seed) % 5) * 0.12; a.setXYZ(j, a.getX(j) * e, a.getY(j), a.getZ(j) * e); }
  skirt.computeVertexNormals();
  l.push(piece(skirt, '#b4603c', x, y + 1.05, z, { s: [w, 1.1 + h * 0.08, d] }));
  for (let i = 0; i < 11; i++) { const th = r() * TAU, e = 1.6 + r() * 0.7, px = x + Math.cos(th) * w * e, pz = z + Math.sin(th) * d * e; l.push(piece(new THREE.DodecahedronGeometry(0.15 + r() * 0.34, 0), bands[i % 5], px, gy(px, pz) + 0.12, pz, { r: [r() * 3, r() * 3, 0] })); }
  return solid(l);
}
function desert(group, anim) {
  sandSea(group, anim);
  for (const [x, z, w, h, d, s] of [[57, 23, 1.5, 3.8, 1.3, 61], [63, 20, 2, 6.4, 1.6, 62], [70.5, 22.5, 1.8, 5, 1.6, 63], [76, 28, 2.3, 4.2, 2, 64], [59, 15, 2.2, 5.4, 1.8, 65], [77, 39, 1.3, 2.2, 1.2, 66]]) group.add(cliff(x, z, w, h, d, s));
  // 赤い谷の壁
  for (const z of [25.8, 36.6]) group.add(cliff(62, z, 0.65, 2.4, 0.9, Math.round(z)));
}
// 尾を振って立ち上がるマーモット
function marmots(group, anim) {
  const at = [[4.6, 4.9], [14.8, 4.8], [34.8, 16], [35, 22.5], [44.5, 33.8], [66, 46.5]];
  const list = at.map(([x, z]) => {
    const g = new THREE.Group(), y = gy(x, z);
    g.add(solid([piece(new THREE.TorusGeometry(0.28, 0.1, 5, 12), '#a8814e', 0, 0.03, 0, { r: [Math.PI / 2, 0, 0] })]));
    const beast = solid([piece(BALL(0.2, 1), '#c99a5c', 0, 0.24, 0, { s: [1, 1.4, 1] }), piece(BALL(0.14, 1), '#c99a5c', 0, 0.56, 0.03), piece(BALL(0.07, 1), '#f2dcae', 0, 0.52, 0.15), piece(BALL(0.028, 0), '#1a1008', -0.06, 0.62, 0.14), piece(BALL(0.028, 0), '#1a1008', 0.06, 0.62, 0.14), piece(BALL(0.045, 0), '#8a6238', -0.1, 0.69, 0), piece(BALL(0.045, 0), '#8a6238', 0.1, 0.69, 0)]);
    beast.rotation.y = 0.7; g.add(beast); g.position.set(x, y, z); group.add(g);
    return { beast, x, z, k: 0 };
  });
  anim.push((t, w) => { for (const m of list) { const d = Math.hypot(w.ball.x - m.x, w.ball.z - m.z); m.k += ((d < 6 ? 1 : 0.15) - m.k) * 0.05; m.beast.position.y = -0.55 + 0.55 * m.k; m.beast.rotation.z = d < 6 ? Math.sin(t * 7) * 0.08 : 0; } });
}
// 寝そべる子馬と、群れで渡る鶴
function quiet(group, anim) {
  const foal = new THREE.Group();
  foal.add(solid([piece(BALL(0.4, 1), '#c08a50', 0, 0.25, 0, { s: [1.4, 0.7, 0.8] }), rod([0.4, 0.3, 0], [0.7, 0.7, 0], 0.1, '#c08a50'), piece(BALL(0.15, 1), '#c08a50', 0.82, 0.74, 0, { s: [1.5, 0.85, 0.85] }), rod([0.3, 0.15, 0.3], [0.8, 0.08, 0.42], 0.06, '#8a5c34'), rod([-0.4, 0.15, 0.3], [0.05, 0.08, 0.5], 0.06, '#8a5c34')]));
  foal.position.set(3.2, gy(3.2, 6.2), 6.2); foal.rotation.y = -0.7; group.add(foal);
  const birds = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Group();
    const wing = (s) => { const g = new THREE.Group(); g.add(solid([piece(CONE(0.12, 0.85, 3), '#dfe6ee', 0, 0, s * 0.42, { r: [s * Math.PI / 2, 0, 0], s: [1.6, 1, 0.25] })], false)); b.add(g); return g; };
    b.add(solid([piece(BALL(0.14, 0), '#c8d0da', 0, 0, 0, { s: [2.4, 0.8, 0.8] })], false));
    birds.push({ b, l: wing(1), r: wing(-1), i }); group.add(b);
  }
  anim.push((t, w) => {
    foal.rotation.x = Math.sin(t * 0.7) > 0.93 ? Math.sin(t * 9) * 0.25 : 0;
    for (const q of birds) {
      const side = q.i % 2 ? 1 : -1, n = Math.ceil(q.i / 2), x = w.ball.x - 16 + ((t * 0.9) % 24) - n * 0.8, z = w.ball.z - 15 - ((t * 0.3) % 8) + side * n * 0.7;
      q.b.position.set(x, w.ball.y + 4.6 - n * 0.06, z); q.b.rotation.y = 0.3; const a = Math.sin(t * 5 + q.i) * 0.5; q.l.rotation.x = -a; q.r.rotation.x = a;
      q.b.visible = w.ball.x < 30 || w.ball.x > 62;
    }
  });
}

// ── 夜の新しい家 ─────────────────────
const HOME = { x: 68.4, z: 52, r: 4.6 };
function newHome(group, anim) {
  const { x: cx, z: cz, r: R } = HOME, y = 2;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(cx, y + 0.008, cz); rug.receiveShadow = true; group.add(rug);
  // 格子の壁は奥の側だけ立ち、手前はまだ地面に置いてある
  const l = [], wallH = 1.5, seg = 60;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU, mid = Math.atan2(Math.sin(a), Math.cos(a));
    if (mid > -0.35 && mid < 1.95) continue;
    const p = (k, h) => [cx + Math.cos(a + k) * R, y + h, cz + Math.sin(a + k) * R];
    l.push(rod(p(0, 0), p(0.22, wallH), 0.032, WOOD, 4), rod(p(0.22, 0), p(0, wallH), 0.032, '#dd8a3c', 4), rod(p(0, wallH), p(TAU / seg, wallH), 0.04, ROPE, 4));
  }
  // 奥の壁には布がもう掛かる
  const felt = new THREE.CylinderGeometry(R + 0.14, R + 0.14, wallH - 0.05, 28, 1, true, Math.PI * 0.95, Math.PI * 0.72);
  l.push(piece(felt, FELT, cx, y + wallH / 2, cz));
  group.add(solid(l, true, sheetMat));
  // 天窓の輪と、屋根の棒。手前の棒は一本ずつ掛かっていく
  const ringY = y + 4.4, rr = 1.75, q = [piece(new THREE.TorusGeometry(rr, 0.16, 8, 40), WOOD, cx, ringY, cz, { r: [Math.PI / 2, 0, 0] }), piece(new THREE.TorusGeometry(rr * 0.82, 0.05, 5, 36), '#e8b04a', cx, ringY + 0.1, cz, { r: [Math.PI / 2, 0, 0] })];
  // 車の輪の形の桟は、玉の通る側を空けて掛ける
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; q.push(rod([cx + Math.cos(a) * rr * 0.62, ringY + 0.28, cz + Math.sin(a) * rr * 0.62], [cx + Math.cos(a) * rr, ringY, cz + Math.sin(a) * rr], 0.05, '#e8b04a')); }
  for (const sx of [-0.95, 0.95]) q.push(rod([67.8 + sx, 8.05, 47.9], [67.8 + sx, 7.75, 50.9], 0.07, WOOD), rod([67.8 + sx, 7.75, 50.9], [cx + sx * 1.5, ringY, cz - 0.8], 0.05, '#dd7a34'), rod([67.8 + sx, 8.05, 47.9], [cx + sx * 4.4, y + wallH, cz - 2.2], 0.045, '#dd7a34'));
  group.add(solid(q));
  const poles = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU, mid = Math.atan2(Math.sin(a), Math.cos(a));
    if (a > 4.4 && a < 5.05) continue;
    const g = rod([cx + Math.cos(a) * rr, ringY - 0.02, cz + Math.sin(a) * rr], [cx + Math.cos(a) * R, y + wallH, cz + Math.sin(a) * R], 0.04, i % 2 ? '#dd7a34' : '#c4622f', 5);
    const m = solid([g]); group.add(m); poles.push({ m, late: mid > -0.35 && mid < 1.95, n: poles.length });
  }
  // 炉と、煙突。炉は脇に置いて、玉の道にしない
  const hx = cx + 1.25, hz = cz - 0.45, h = [piece(BOX(0.85, 0.55, 0.7), '#3a332e', hx, y + 0.34, hz), piece(CYL(0.34, 0.34, 0.05, 14), '#221c18', hx, y + 0.64, hz), piece(CYL(0.09, 0.09, 4.4, 8), '#4a4038', hx - 0.2, y + 2.8, hz)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) h.push(piece(BOX(0.08, 0.14, 0.08), '#3a332e', hx + a * 0.36, y + 0.07, hz + b * 0.28));
  h.push(piece(BALL(0.24, 1), '#b88a3a', hx, y + 0.84, hz, { s: [1.1, 0.8, 1.1] }));
  // 運んできた箱、たたんだ寝具、敷いた座布団
  for (const [a, rr2, c, c2] of [[3.4, 3.7, '#d0562f', '#e8b04a'], [3.95, 3.7, '#2f6c8f', '#e8b04a'], [4.7, 3.8, '#d0562f', '#3f8a78']]) { const x = cx + Math.cos(a) * rr2, z = cz + Math.sin(a) * rr2; h.push(piece(BOX(1.0, 0.6, 0.55), c, x, y + 0.3, z, { r: [0, -a + Math.PI / 2, 0] }), piece(BOX(0.45, 0.3, 0.57), c2, x, y + 0.32, z, { r: [0, -a + Math.PI / 2, 0] })); }
  for (let i = 0; i < 3; i++) h.push(piece(BOX(1.0, 0.16, 0.7), ['#c4523a', '#efe2c2', '#3f6fa0'][i], cx - 3.2, y + 0.1 + i * 0.16, cz + 1.5, { r: [0, 0.4 + i * 0.05, 0] }));
  group.add(solid(h));
  const fire = lamps([piece(BOX(0.34, 0.2, 0.03), '#ff8a30', hx, y + 0.3, hz + 0.36), piece(BOX(0.03, 0.2, 0.3), '#ffb040', hx + 0.43, y + 0.3, hz)]); group.add(fire);
  // 天窓から漏れる灯り
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.82, rr * 1.3, 3.2, 32, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
    vertexShader: 'varying float h; varying float f; void main(){ h = uv.y; f = abs(dot(normalize(normalMatrix * normal), normalize(-(modelViewMatrix * vec4(position, 1.0)).xyz))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float k; varying float h; varying float f; void main(){ gl_FragColor = vec4(1.0, 0.68, 0.3, k * 0.42 * h * h * f * f * f); }',
  }));
  beam.position.set(cx, y + 4.4 + 1.6, cz); beam.rotation.x = Math.PI; beam.userData.fx = true; group.add(beam);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), new THREE.MeshBasicMaterial({ map: canvasTex(128, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, '#ffb254'); gr.addColorStop(1, '#000000'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(cx + 0.6, y + 0.02, cz); glow.userData.fx = true; group.add(glow);
  // 待っている家の人
  const folk = [[cx - 2.6, cz - 1.4, '#3f6fa0', '#e8b04a', 1], [cx + 2.8, cz - 1.6, '#a0453a', '#3f8a78', 1], [cx - 1.4, cz + 2.9, '#7a5a9a', '#e8d070', 0.7], [cx + 2.4, cz + 1.8, '#3f8a78', '#c4523a', 0.95]].map(([x, z, a, b, k]) => { const p = person(a, b, k); p.position.set(x, y, z); p.rotation.y = Math.atan2(cx - x, cz - z); group.add(p); return p; });
  const n = smokeFrom(group, anim, hx - 0.2, y + 5.1, hz);
  anim.push((t, w) => {
    const k = ease(34, 50, w.ball.z), lit = k * (0.9 + 0.1 * Math.sin(t * 9));
    beam.material.uniforms.k.value = lit; glow.material.opacity = lit * 0.55;
    let i = 0;
    for (const p of poles) if (p.late) { const on = w.done ? 1 : clamp((ease(43, 53, w.ball.z) * 0.75 - i * 0.04) * 4, 0, 1); p.m.visible = w.done ? i < 10 : on > 0 && i < 8; p.m.position.y = (1 - on) * 1.6; i++; }
    fire.visible = k > 0.1;
    folk.forEach((p, j) => { p.position.y = y + (w.done ? Math.abs(Math.sin(t * 5 + j)) * 0.22 : 0); });
  });
}
function smokeFrom(group, anim, x, y, z) { smoke(group, anim, [[x, y, z]]); }
const halo = () => canvasTex(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#000000'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
// 夜の野。天幕を囲む暖かい光の輪、眠る馬とらくだ、遠くの家の灯
function nightfield(group, anim) {
  const o = new THREE.Group(); group.add(o); o.visible = false;
  const { x: cx, z: cz } = HOME, pos = [], col = [], idx = [], na = 72, radii = [4.4, 5.2, 6.2, 7.4, 8.8, 10.6], amp = [0.55, 0.85, 0.6, 0.34, 0.14, 0];
  radii.forEach((rad, j) => { for (let i = 0; i <= na; i++) { const a = (i / na) * TAU, x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, k = amp[j]; pos.push(x, gy(x, z) + 0.45, z); col.push(k, k * 0.52, k * 0.17); } });
  for (let j = 0; j < radii.length - 1; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); rg.setIndex(idx);
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
  const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, opacity: 0.6, side: THREE.DoubleSide, ...add })); ring.userData.fx = true; o.add(ring);
  // 眠る馬とらくだは影の形だけ
  const shade = new THREE.MeshStandardMaterial({ color: '#34263a', roughness: 1 });
  const shape = (list, x, z, yaw, k) => { const m = new THREE.Mesh(mergeGeometries(list), shade); m.position.set(x, Math.max(gy(x, z), 1.75), z); m.rotation.y = yaw; m.scale.setScalar(k); o.add(m); return m; };
  const camelShape = () => [piece(BALL(0.6, 1), '#000000', 0, 0.45, 0, { s: [1.65, 0.8, 0.9] }), piece(CONE(0.36, 0.65, 7), '#000000', -0.45, 1.02, 0), piece(CONE(0.36, 0.65, 7), '#000000', 0.42, 1.04, 0), rod([0.8, 0.4, 0], [1.4, 0.8, 0], 0.17, '#000000', 7), rod([1.4, 0.8, 0], [1.45, 1.2, 0], 0.13, '#000000', 7), piece(BALL(0.2, 1), '#000000', 1.62, 1.26, 0, { s: [1.6, 0.85, 0.85] })];
  const horseShape = () => [piece(BALL(0.45, 1), '#000000', 0, 1.0, 0, { s: [1.55, 0.85, 0.72] }), rod([0.45, 1.1, 0], [1.05, 0.95, 0], 0.16, '#000000', 6), piece(BALL(0.17, 1), '#000000', 1.18, 0.82, 0, { s: [1.3, 1.2, 0.8] }), piece(CONE(0.05, 0.16, 4), '#000000', 1.12, 1.07, 0), rod([-0.65, 1.05, 0], [-0.95, 0.45, 0], 0.08, '#000000'), ...[[0.45, 0.18], [0.35, -0.18], [-0.4, 0.18], [-0.5, -0.18]].map(([x, z]) => piece(CYL(0.08, 0.05, 0.9, 5), '#000000', x, 0.45, z))];
  const side = Math.PI / 4, sleepers = [shape(camelShape(), 61, 56.4, side, 1.4), shape(camelShape(), 59.4, 52.6, side - 0.25, 1.15), shape(horseShape(), 74.2, 47.4, side + Math.PI, 1.4), shape(horseShape(), 76, 45.6, side + Math.PI + 0.2, 1.2), shape(horseShape(), 72.6, 44.6, side + 0.15, 0.85)];
  // 遠くの天幕の灯
  const tex = halo(), felt = new THREE.MeshBasicMaterial({ color: '#6c68a0' }), warm = new THREE.MeshBasicMaterial({ color: '#ffb54a' });
  for (const [x, z, k] of [[55, 50, 1], [52, 44, 0.9], [57, 40, 0.75], [46, 52, 0.9], [59, 45, 0.6], [77, 37, 0.85], [72, 31, 0.7], [50, 35, 0.8], [44, 41, 0.7]]) {
    const y = gy(x, z), house = new THREE.Group(); house.position.set(x, y, z); house.scale.setScalar(k); o.add(house);
    const body = new THREE.Mesh(mergeGeometries([piece(CYL(1.2, 1.2, 0.8, 14, true), '#000000', 0, 0.4, 0), piece(CYL(0.25, 1.28, 0.6, 14), '#000000', 0, 1.1, 0)]), felt);
    const door = new THREE.Mesh(mergeGeometries([piece(BOX(0.5, 0.62, 0.08), '#000000', 0.87, 0.33, 0.87, { r: [0, Math.PI / 4, 0] }), piece(CYL(0.22, 0.22, 0.04, 10), '#000000', 0, 1.42, 0)]), warm);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ff8a18', opacity: 0.3, ...add })); glow.scale.set(2.4, 1.6, 1); glow.position.set(1, 0.6, 1); glow.userData.fx = true;
    house.add(body, door, glow);
  }
  // 丸い窓の光と、月に照らされる煙
  const win = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ffa640', opacity: 0.75, ...add })); win.scale.set(6, 3.4, 1); win.position.set(cx, 6.6, cz); win.userData.fx = true; o.add(win);
  const sm = new THREE.InstancedMesh(BALL(0.24, 1), new THREE.MeshBasicMaterial({ color: '#c4c8ee', transparent: true, opacity: 0.28, depthWrite: false }), 14), d = new THREE.Object3D(); sm.userData.fx = true; sm.frustumCulled = false; o.add(sm);
  anim.push((t, w) => {
    o.visible = w.done || w.ball.z > 42;
    sleepers.forEach((m, i) => { m.scale.y = m.scale.x * (1 + Math.sin(t * 1.4 + i * 2) * 0.025); });
    for (let i = 0; i < 14; i++) { const k = (t * 0.12 + i / 14) % 1; d.position.set(cx + 1.05 + k * k * 2.4 + Math.sin(t + i) * 0.14, 7.1 + k * 3.6, cz - 0.45 - k * 1.2); d.scale.setScalar((0.4 + k * 1.7) * Math.min(1, (1 - k) * 2.5)); d.updateMatrix(); sm.setMatrixAt(i, d.matrix); }
    sm.instanceMatrix.needsUpdate = true;
  });
}
function rugTex() {
  return canvasTex(512, (g, s) => {
    const r = rng(7), c = s / 2, ring = (q, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, q, 0, TAU); g.fill(); };
    ring(c, '#8f3a2e'); ring(c * 0.93, '#e8b04a'); ring(c * 0.89, '#2f5c80'); ring(c * 0.74, '#efe2c2'); ring(c * 0.68, '#b4473a'); ring(c * 0.3, '#efe2c2'); ring(c * 0.22, '#2f5c80'); ring(c * 0.1, '#e8b04a');
    g.strokeStyle = '#efe2c2'; g.lineWidth = 6;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.arc(c + Math.cos(a) * c * 0.815, c + Math.sin(a) * c * 0.815, c * 0.05, a, a + 4.6); g.stroke(); g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.34, c + Math.sin(a) * c * 0.34); g.quadraticCurveTo(c + Math.cos(a + 0.2) * c * 0.52, c + Math.sin(a + 0.2) * c * 0.52, c + Math.cos(a) * c * 0.64, c + Math.sin(a) * c * 0.64); g.stroke(); }
    for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'; g.fillRect(r() * s, r() * s, 3, 3); }
  });
}

// ── 空、遠い尾根、夕立と虹、星 ───────
function heavens(group) {
  const o = new THREE.Group(); group.add(o); S.around = o;
  const u = { top: { value: C('#6f9fe0') }, low: { value: C('#f6e2c4') } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(84, 32, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 low; varying vec3 d; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(-0.12, 0.32, d.y)), 1.0);\n#include <colorspace_fragment>\n }',
  }));
  dome.userData.fx = true; dome.renderOrder = -2; dome.frustumCulled = false; o.add(dome); S.sky = u;
  // 遠い尾根は 2 段。玉について来るので、端が見えない
  S.ridges = [[52, 0.3, 3.2, 71], [66, 2.6, 5.4, 72]].map(([R, base, amp, seed], k) => {
    const n = 180, pos = [], idx = [], r = rng(seed), ph = [r() * 6, r() * 6, r() * 6];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, h = base + amp * (0.45 + 0.3 * Math.sin(a * 5 + ph[0]) + 0.18 * Math.sin(a * 13 + ph[1]) + 0.07 * Math.sin(a * 29 + ph[2]));
      pos.push(Math.cos(a) * R, h, Math.sin(a) * R, Math.cos(a) * R, -30, Math.sin(a) * R);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: k ? '#93a9c8' : '#6f8a86', side: THREE.DoubleSide, fog: false }));
    m.userData.fx = true; m.frustumCulled = false; m.renderOrder = -1 + (k ? -0.5 : 0); o.add(m); return m;
  });
  // 雲
  const r = rng(81), cl = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.95 + r() * 0.6), R = 58 + r() * 6, y = 7 + r() * 13, x = Math.cos(a) * R, z = Math.sin(a) * R, k = 0.8 + r() * 1.3;
    for (let j = 0; j < 6; j++) cl.push(piece(BALL(1, 1), '#ffffff', x - z / R * (j - 2.5) * 1.2 * k, y + r() * 0.7 * k, z + x / R * (j - 2.5) * 1.2 * k, { s: [k * (1 + r()), k * (0.5 + r() * 0.4), k * (1 + r())] }));
  }
  S.cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const clouds = new THREE.Mesh(mergeGeometries(cl), S.cloudMat); clouds.userData.fx = true; clouds.frustumCulled = false; o.add(clouds);
  // 星と天の川。画面の奥の側に多く置く
  const st = [];
  for (let i = 0; i < 700; i++) {
    const band = i < 380, a = Math.PI * (0.8 + r() * 0.9), y = band ? 5 + (a - Math.PI * 1.25) * 9 + (r() - 0.5) * (r() - 0.5) * 18 : 1 + r() * 24, R = 70;
    st.push(piece(new THREE.OctahedronGeometry(band && r() < 0.85 ? 0.09 : 0.12 + r() * r() * 0.24, 0), ['#ffffff', '#ffe9b0', '#cfe0ff'][i % 3], Math.cos(a) * R, y, Math.sin(a) * R));
  }
  S.stars = new THREE.Mesh(mergeGeometries(st), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  S.stars.userData.fx = true; S.stars.visible = false; S.stars.frustumCulled = false; o.add(S.stars);
  // 天の川の淡い光。画面の奥の空を斜めに横切る
  const milk = canvasTex(1024, (g, w) => {
    const q = rng(97), dot = (x, y, rad, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    const line = (u) => w * (0.95 - u * 0.75) + Math.sin(u * 9) * 26;
    for (let i = 0; i < 640; i++) { const u = q(), y = line(u) + (q() - q()) * 170; dot(u * w, y, 30 + q() * 70, ['rgba(160,180,255,0.34)', 'rgba(225,195,255,0.3)', 'rgba(255,228,200,0.3)'][i % 3]); }
    for (let i = 0; i < 130; i++) { const u = q(), y = line(u) + (q() - q()) * 36; dot(u * w, y, 8 + q() * 22, 'rgba(8,10,40,0.3)'); }
    for (let i = 0; i < 2600; i++) { const u = q(), y = line(u) + (q() - q()) * 170; g.fillStyle = q() < 0.2 ? '#ffe9b0' : '#e4ecff'; g.fillRect(u * w, y, q() < 0.08 ? 4 : 2.2, 2.2); }
  });
  S.milk = new THREE.Mesh(new THREE.CylinderGeometry(73, 73, 36, 48, 1, true, Math.PI * 0.92, Math.PI * 0.66), new THREE.MeshBasicMaterial({ map: milk, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  S.milk.position.y = 10; S.milk.scale.y = 1.25; S.milk.userData.fx = true; S.milk.visible = false; S.milk.frustumCulled = false; o.add(S.milk);
  // 二重の虹。外側は色の並びが逆になる
  const bow = [], cols = ['#ff5a50', '#ff9a40', '#ffe050', '#66d060', '#48b8e8', '#5a70e0', '#9a60d0'];
  cols.forEach((c, i) => { bow.push(piece(new THREE.TorusGeometry(30 - i * 0.66, 0.36, 4, 140, Math.PI), c)); bow.push(piece(new THREE.TorusGeometry(35 + i * 0.5, 0.24, 4, 140, Math.PI), c)); });
  S.bow = new THREE.Mesh(mergeGeometries(bow), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.NormalBlending }));
  S.bow.position.set(-25, -1, -25); S.bow.scale.y = 0.42; S.bow.rotation.y = Math.PI / 4; S.bow.userData.fx = true; S.bow.frustumCulled = false; S.bow.visible = false; o.add(S.bow);
  // 雨
  const n = 420, rm = new THREE.InstancedMesh(BOX(0.018, 0.75, 0.018), new THREE.MeshBasicMaterial({ color: '#d8ecff', transparent: true, opacity: 0.55, depthWrite: false }), n);
  rm.userData.fx = true; rm.frustumCulled = false; rm.visible = false; o.add(rm);
  S.rain = rm; S.drops = Array.from({ length: n }, () => [(r() - 0.5) * 24, r() * 14, (r() - 0.5) * 24]);
}

// ── 床の材質 ─────────────────────────
function floorTex(kind) {
  return canvasTex(512, (g, s) => {
    const r = rng(kind.length * 91 + kind.charCodeAt(0));
    const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
    const strokes = (n, cols, len, wid, ang = null) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, a = ang === null ? r() * 3.14 : ang + (r() - 0.5) * 0.5, l = len * (0.5 + r()); g.strokeStyle = cols[i % cols.length]; g.lineWidth = wid; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
    const dots = (n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(r() * s, r() * s, a + r() * b, 0, 7); g.fill(); } };
    if (kind === 'cloth') {
      // 1 枚で 4 升ぶん。2 升ごとに文様を置いた敷物
      fill('#b9483a'); strokes(1600, ['#c9583f', '#a43e34'], 9, 2.4, 0);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const x = (i + 0.5) * s / 2, y = (j + 0.5) * s / 2, q = s * 0.19;
        const dia = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - k, y); g.lineTo(x, y - k); g.lineTo(x + k, y); g.lineTo(x, y + k); g.closePath(); g.fill(); };
        dia(q * 1.15, '#efe0bc'); dia(q, '#2f5c80'); dia(q * 0.62, '#e8b04a'); dia(q * 0.4, '#b9483a'); dia(q * 0.16, '#efe0bc');
      }
      g.strokeStyle = '#efe0bc'; g.lineWidth = 7; g.setLineDash([16, 12]); for (const v of [4, s / 2]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, s); g.moveTo(0, v); g.lineTo(s, v); g.stroke(); }
      strokes(2600, ['rgba(255,255,255,0.1)', 'rgba(0,0,0,0.1)'], 6, 1.6);
    } else if (kind === 'lattice') {
      fill('#e9dcc0'); strokes(900, ['#d8c8a8', '#f6ecd6'], 14, 3);
      for (const [dir, col, hi] of [[1, '#a04a26', '#c8642f'], [-1, '#c4702f', '#eb9a4a']]) for (let i = -8; i < 16; i++) {
        const x = i * s / 8; g.strokeStyle = col; g.lineWidth = 17; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + dir * s, s); g.stroke(); g.strokeStyle = hi; g.lineWidth = 6; g.stroke();
      }
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { g.fillStyle = '#4a2414'; g.beginPath(); g.arc(i * s / 8, j * s / 8, 5, 0, 7); g.fill(); }
    } else if (kind === 'grass') {
      fill('#93b84e'); strokes(3400, ['#b4d062', '#739a3a', '#d6dc7a', '#86ac44'], 20, 2.4, 1.25); dots(50, ['#ffffff', '#ffe070', '#c8a8f0'], 2, 3);
    } else if (kind === 'trail') {
      fill('#c3a862'); strokes(2200, ['#a8bc58', '#d8c078', '#8c9c44'], 16, 2.6, 0); dots(500, ['#a58448', '#e0cc92'], 1.5, 4);
    } else if (kind === 'sand') {
      fill('#e6b870');
      for (let i = 0; i < 16; i++) { g.strokeStyle = i % 2 ? '#c99454' : '#f6d296'; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, i * s / 16 + Math.sin((x / s) * TAU * 2 + i) * 9); g.stroke(); }
      dots(1500, ['#d4a05e', '#f8dca8'], 1, 2.5);
    } else if (kind === 'poles') {
      fill('#3a2418');
      for (let i = 0; i < 8; i++) { const y = i * s / 8 + 6; g.fillStyle = i % 2 ? '#d9702c' : '#c25a26'; g.fillRect(0, y, s, s / 8 - 12); g.fillStyle = '#f0a050'; g.fillRect(0, y + 8, s, 9); for (let k = 0; k < 4; k++) { g.fillStyle = '#2f5c80'; g.fillRect(k * s / 4 + 20, y, 14, s / 8 - 12); g.fillStyle = '#e8b04a'; g.fillRect(k * s / 4 + 36, y, 7, s / 8 - 12); } }
    } else if (kind === 'redstone') {
      fill('#c4754a'); for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { g.fillStyle = ['#d8905c', '#b8603c', '#e0a070', '#a85434'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse((i + (j % 2) * 0.5) * s / 7 + r() * 10, j * s / 7 + r() * 10 + 24, s / 16 + r() * 7, s / 18 + r() * 7, r(), 0, 7); g.fill(); } dots(600, ['#8a4028', '#eab890'], 1, 3);
    } else { fill('#b98450'); strokes(900, ['#9a6a3a', '#d6a56c'], 70, 2, 0); }
  });
}
const KIND = { main: 'redstone', cloth: 'cloth', lawn: 'grass', floor: 'redstone', lattice: 'lattice', grass: 'grass', trail: 'trail', sand: 'sand', poles: 'poles' };
const white = ['#ffffff', '#ffffff'];

// 道の脇の印。通ると灯がともる
function check(c, i, kit) {
  const o = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#fff2d0', emissive: lin('#ffb040'), emissiveIntensity: 0.1 });
  const [x, z] = [c.x + 0.25, c.z + 0.25], post = solid([piece(CYL(0.04, 0.06, 0.75, 6), WOOD, 0, 0.37, 0), piece(CONE(0.2, 0.14, 8), '#2f6c8f', 0, 0.99, 0)]), lamp = new THREE.Mesh(BALL(0.13, 1), mat);
  post.position.set(x, c.h, z); lamp.position.set(x, c.h + 0.83, z); o.add(post, lamp);
  kit.anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 2.2 : 0.1; });
  return o;
}
// 胴上げの白いフェルト。四隅を持つ人が引いて、玉を放り上げる
function feltToss(m, kit) {
  const o = new THREE.Group(), g = new THREE.PlaneGeometry(2, 2.2, 12, 12); g.rotateX(-Math.PI / 2);
  const cloth = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#fbf7ee', roughness: 0.95, side: THREE.DoubleSide })); cloth.receiveShadow = true;
  const base = g.attributes.position.array.slice();
  const mark = solid([piece(new THREE.TorusGeometry(0.62, 0.07, 5, 32), '#c4523a', 0, 0.02, 0, { r: [Math.PI / 2, 0, 0] }), piece(new THREE.TorusGeometry(0.28, 0.05, 5, 24), '#2f6c8f', 0, 0.02, 0, { r: [Math.PI / 2, 0, 0] })], false);
  o.add(cloth, mark);
  const folk = [[-1.15, -1.5, '#3f6fa0'], [1.0, -1.5, '#a0453a'], [-1.15, 1.5, '#3f8a78'], [1.0, 1.5, '#7a5a9a']].map(([x, z, c]) => { const p = person(c, '#e8b04a', 0.95); p.position.set(x, -0.6, z); p.rotation.y = Math.atan2(-x, -z); o.add(p); return p; });
  o.position.set(m.x, m.y + 0.03, m.z);
  let t0 = -9, was = -9;
  kit.anim.push((t, w) => {
    if (m.hit !== was) { was = m.hit; t0 = t; }
    const k = t - t0, up = k < 1 ? Math.sin(Math.min(1, k * 3) * Math.PI) * 0.9 : 0;
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], q = Math.max(0, 1 - (x * x + z * z) / 2.4); a.array[i * 3 + 1] = up * q + Math.sin(t * 3 + x * 2 + z) * 0.015; }
    a.needsUpdate = true; g.computeVertexNormals(); mark.position.y = up;
    folk.forEach((p) => { p.position.y = -0.6 + up * 0.25; });
  });
  return o;
}

export default {
  ground: -3,
  dust: [0.25, 0.045, '#fff4cc'],
  floor: Object.fromEntries(['main', 'cloth', 'lawn', 'floor'].map((k) => [k, white])),
  trim: null, thick: 0.28, skirt: 0.4,
  mat(name) {
    const map = floorTex(KIND[name] || 'wood');
    const m = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.8, vertexColors: true, roughness: 0.88 });
    if (name === 'lawn') { m.onBeforeCompile = (sh) => silver(sh, SEA, 0.3); m.customProgramCacheKey = () => 'sea-floor'; }
    return m;
  },
  side(name) {
    const c = { cloth: '#8f3a2e', lawn: '#7c7a38', grass: '#6f8434', trail: '#9a7c44', sand: '#c08a50', lattice: '#8a4424', poles: '#7a3c1c', floor: '#a85a38' }[name] || '#8a6440';
    return new THREE.MeshStandardMaterial({ color: lin(c), roughness: 0.95, side: THREE.DoubleSide });
  },
  paint(s, u, v) {
    const e = Math.abs(v * 2 - 1);
    // 草の波は、尾根と谷で色を 2 段にする
    if (s.skin === 'grass') { const crest = Math.sin(u * 17 + v * 2.2); return new THREE.Color(e > 0.8 ? '#8a9c5c' : crest > 0.55 ? '#fff0a8' : crest > 0.1 ? '#f4f8d8' : crest < -0.4 ? '#6f9a72' : '#c2d4a4'); }
    if (s.skin === 'sand') return new THREE.Color(e > 0.75 ? '#e2a878' : '#ffffff');
    return new THREE.Color(e > 0.75 ? '#c8a888' : '#ffffff');
  },
  // 縁は低い綱と杭
  rails(rails) {
    const l = [];
    for (const q of rails) {
      const [cx, cy, cz] = q.c, [ux, uy, uz] = q.u, e = q.e[0] - 0.05, h = q.e[1], base = cy - h, n = Math.max(1, Math.round(e * 2 / 1.1));
      const at = (f, up) => [cx + ux * e * f, base + uy * e * f + up, cz + uz * e * f];
      for (let i = 0; i <= n; i++) { const p = at((i / n) * 2 - 1, h); l.push(piece(CYL(0.055, 0.07, h * 2 + 0.16, 6), WOOD, ...p), piece(BALL(0.085, 0), '#e8b04a', p[0], p[1] + h + 0.1, p[2])); }
      for (let i = 0; i < n; i++) { const a = (i / n) * 2 - 1, b = ((i + 1) / n) * 2 - 1, m = (a + b) / 2; l.push(rod(at(a, h * 1.8), at(m, h * 1.3), 0.03, '#e8d6b0', 4), rod(at(m, h * 1.3), at(b, h * 1.8), 0.03, '#e8d6b0', 4)); }
    }
    return solid(l);
  },
  mover(m, kit) {
    if (m.skin === 'camel') return camelTray(m, kit);
    if (m.skin === 'hoist') return hoistTray(m, kit);
    if (m.skin === 'felt') return feltToss(m, kit);
    return null;
  },
  float() { return new THREE.Group(); },
  check,
  goal(G2, kit) {
    const o = new THREE.Group(), x = G2.x + G2.w / 2, z = G2.z + G2.d / 2;
    const seat = solid([piece(CYL(1.15, 1.15, 0.03, 36), '#e8b04a', 0, 0.02, 0), piece(CYL(0.95, 0.95, 0.035, 36), '#2f5c80', 0, 0.022, 0), piece(CYL(0.6, 0.6, 0.04, 36), '#efe2c2', 0, 0.024, 0)], false);
    const g = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.push(piece(BALL(0.07, 1), '#ffc860', Math.cos(a) * 1.15, 0.12, Math.sin(a) * 1.15)); }
    o.add(seat, lamps(g)); o.position.set(x, G2.h, z);
    return o;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#a9cdf2'); q.addColorStop(1, '#e8d8b0'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  react(e, { burst }) {
    if (e.type === 'strike') burst({ x: 60, y: 5.6, z: 31 }, 40, 4, ['#ffffff', '#f6e8c8'], 0.8, 1.4, 1.5);
    else if (e.type === 'goal') for (const [x, y, z] of [[66, 6, 50], [71, 7, 54], [68, 9, 51]]) burst({ x, y, z }, 40, 3, ['#ffd070', '#fff4d0'], 1.2, 2, 1.6);
    return false;
  },
  build(kit) {
    const { group, anim, lv } = kit;
    S.t = 0; S.stage = 0; S.y = 0.98; S.lift = 0; S.fov = 30; S.ox = 0; S.oz = 0;
    gather(lv); terrain(group); vegetation(group); fringe(group, lv); tassels(group, lv);
    village(group, anim); unfolding(group, anim); beside(group, anim); horses(group, anim); desert(group, anim); marmots(group, anim); quiet(group, anim); newHome(group, anim); nightfield(group, anim); heavens(group);
    anim.push((t) => { wind.value = t; });
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, camera, dt } = env, b = w.ball;
    // 場所の番号。0:夜明け 1:朝 2:昼の草 3:馬の谷 4:午後の砂 5:夕立と虹 6:夜
    const x = b.x, z = b.z;
    const want = z > 41 ? 6 : x > 62.5 ? (z > 37.5 ? 5.55 : 5) : x > 46 && z > 27 ? 4 : z > 20 ? 3 : z > 3.6 || x > 27 ? 2 : x > 14 ? 1 : ease(4, 14, x);
    S.stage += (want - S.stage) * (1 - Math.exp(-1.1 * dt));
    const k = w.done ? 6 : S.stage, n = Math.min(5, Math.floor(k)), f = ease(0, 1, k - n), P = HOURS[n], Q = HOURS[n + 1];
    const mix = (key) => C(P[key]).lerp(C(Q[key]), f), num = (key) => P[key] + (Q[key] - P[key]) * f;
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(...P.at.map((v, i) => v + (Q.at[i] - v) * f));
    fill.color.copy(mix('fill')); fill.groundColor.copy(mix('g')); fill.intensity = num('fi'); rim.color.copy(mix('fill'));
    haze.color.copy(mix('low')); haze.near = num('near'); haze.far = 96;
    scene.environmentIntensity = num('env');
    S.sky.top.value.copy(mix('top')); S.sky.low.value.copy(mix('low'));
    S.ridges[0].material.color.copy(mix('r1')); S.ridges[1].material.color.copy(mix('r2'));
    S.cloudMat.color.copy(mix('cloud'));
    glowMat.emissiveIntensity = 0.2 + num('lamp');
    G.mat.color.copy(mix('tint')); G.sway.color.copy(G.mat.color); G.sand.color.copy(G.mat.color);
    S.dewMat.opacity = ease(2, 0, k);
    S.around.position.set(b.x, b.y - 3.2, b.z);
    for (const m of S.ridges) m.position.y = -4 * ease(5.5, 6, k);
    const night = ease(5.5, 6, k), rain = ease(4.3, 4.8, k) * ease(5.45, 5.05, k), bow = ease(4.7, 5.1, k) * ease(5.9, 5.6, k);
    S.stars.visible = S.milk.visible = night > 0.02; S.stars.material.opacity = S.milk.material.opacity = night;
    S.bow.visible = bow > 0.02; S.bow.material.opacity = bow * 0.7;
    S.rain.visible = rain > 0.03;
    if (S.rain.visible) {
      const o = S.tmp || (S.tmp = new THREE.Object3D());
      o.rotation.set(0.1, 0, -0.14);
      S.drops.forEach(([dx, dy, dz], i) => { o.position.set(dx, ((dy - t * 14) % 14 + 14) % 14 - 2, dz); o.scale.set(1, rain, 1); o.updateMatrix(); S.rain.setMatrixAt(i, o.matrix); });
      S.rain.instanceMatrix.needsUpdate = true;
    }
    // 見せ場では目線を下げて、空と地平を画面に入れる
    const herd = ease(21, 25, z) * ease(46, 40, x) * ease(28, 31, x + (z - 21) * 0.6);
    const seaLook = ease(6, 10, z) * ease(20, 16, z) * ease(27, 29, x) * ease(36, 34, x);
    const rainLook = ease(63, 65, x) * ease(40, 36, z);
    const tall = camera.aspect < 0.8;
    const home = ease(42, 48, z), dawn = ease(10, 5, x) * ease(6, 3.6, z);
    // らくだの列に寄る。着いたら天幕の全体へ寄る
    const ride = ease(15.5, 19, x) * ease(29, 26.5, x) * ease(5, 3.4, z), arrive = ease(48, 51, z) * ease(6, 3.6, b.y);
    const climb = home * (1 - arrive);
    const wy = 0.98 - 0.66 * herd - 0.44 * rainLook - 0.46 * seaLook - 0.6 * climb - 0.7 * arrive - 0.42 * dawn - 0.3 * ride;
    const wl = 3.9 * herd + 3.7 * rainLook + 2.9 * seaLook + 5.8 * climb + 4.3 * arrive + 3 * dawn + 1.2 * ride;
    const wf = 30 + herd * 7 + rainLook * 9 + seaLook * 5 + climb * (tall ? 9 : 4) + arrive * (tall ? 6 : -5) - ride * (tall ? 3 : 10) + (b.fly && x > 58 && x < 68 ? 8 : 0);
    const wx = arrive * (HOME.x - x) * 0.85, wz = arrive * (HOME.z - z) * 0.85 - ride * 2.8;
    const e = 1 - Math.exp(-1.6 * dt);
    S.y += (wy - S.y) * e; S.lift += (wl - S.lift) * e; S.fov += (wf - S.fov) * e; S.ox += (wx - S.ox) * e; S.oz += (wz - S.oz) * e;
    const dist = camera.position.length();
    camera.position.set(1, S.y, 1).setLength(dist); camera.fov = S.fov; camera.updateProjectionMatrix();
    camera.lookAt(S.ox - S.lift * 0.2, S.lift, S.oz - S.lift * 0.2);
  },
};
// 時刻ごとの光と空
const HOURS = [
  { sun: '#ffc49c', p: 2.3, at: [10, 7, -4], fill: '#e0d8ff', g: '#8a84a0', fi: 1.0, top: '#7f8fd0', low: '#f8c4b0', near: 24, env: 0.6, r1: '#7a7898', r2: '#b4a0bc', cloud: '#ffd8d0', lamp: 0.5, tint: '#fff2fa' },
  { sun: '#fff0d4', p: 2.6, at: [8, 13, 0], fill: '#d8ecff', g: '#7c7048', fi: 0.55, top: '#6fa4e8', low: '#e8ecd8', near: 30, env: 0.8, r1: '#6f8c80', r2: '#9ab0cc', cloud: '#ffffff', lamp: 0.1, tint: '#ffffff' },
  { sun: '#fff6dc', p: 2.8, at: [10, 14, -2], fill: '#cfe6ff', g: '#6f7a48', fi: 0.55, top: '#4f90e4', low: '#d4ebf6', near: 34, env: 0.85, r1: '#688a6c', r2: '#8aa8cc', cloud: '#ffffff', lamp: 0.05, tint: '#ffffff' },
  { sun: '#ffeec0', p: 2.9, at: [12, 11, 0], fill: '#cfe6ff', g: '#7a7a44', fi: 0.55, top: '#3f82dc', low: '#e6eee4', near: 36, env: 0.85, r1: '#6c8660', r2: '#86a2c4', cloud: '#ffffff', lamp: 0.05, tint: '#fffaf0' },
  { sun: '#ffe0b4', p: 2.7, at: [13, 8, 4], fill: '#e4e4f4', g: '#8a5a3c', fi: 0.55, top: '#5a84c8', low: '#ffd8a8', near: 30, env: 0.75, r1: '#a86a50', r2: '#c09098', cloud: '#fff0d8', lamp: 0.2, tint: '#fff4e8' },
  { sun: '#c8d4e8', p: 1.5, at: [6, 14, 5], fill: '#a8bcd8', g: '#6a5048', fi: 0.85, top: '#56688e', low: '#c8ccd4', near: 26, env: 0.6, r1: '#6a5a6a', r2: '#8a90ac', cloud: '#9aa4bc', lamp: 0.6, tint: '#a8b4c8' },
  { sun: '#b4c4ff', p: 1.5, at: [-4, 14, 8], fill: '#8494f0', g: '#6a4a5a', fi: 1.55, top: '#081040', low: '#26367a', near: 30, env: 0.35, r1: '#141a3c', r2: '#2a3668', cloud: '#2a3660', lamp: 1.4, tint: '#a4b0ee' },
];
