// 北のはての探検隊: 氷の港の砕氷船、氷の下のマンモス、吹雪、星の丘。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cache = new Map();
const std = (color, o = {}) => {
  const k = color + JSON.stringify(o);
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }));
  return cache.get(k);
};
const glow = (color, power = 2) => std('#000000', { emissive: color, emissiveIntensity: power });
const clear = (color, opacity, o = {}) => std(color, { transparent: true, opacity, depthWrite: false, roughness: 0.15, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true;
  if (m.transparent) { o.userData.fx = true; o.castShadow = false; }
  return o;
};
const G_BOX = new THREE.BoxGeometry(1, 1, 1);
const box = (w, h, d, m, x, y, z, ry = 0) => { const o = mesh(G_BOX, m, x, y, z); o.scale.set(w, h, d); o.rotation.y = ry; return o; };
const cyl = (a, b, h, m, x, y, z, n = 12) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
const ball = (r, m, x, y, z, n = 14) => mesh(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), m, x, y, z);
const cone = (r, h, m, x, y, z, n = 10) => mesh(new THREE.ConeGeometry(r, h, n), m, x, y, z);
const oval = (rx, ry, rz, m, x, y, z, n = 18) => { const o = ball(1, m, x, y, z, n); o.scale.set(rx, ry, rz); return o; };
const tube = (pts, r, m, seg = 30, taper = 1) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), g = new THREE.TubeGeometry(c, seg, r, 10, false);
  if (taper !== 1) {
    const p = g.attributes.position;
    for (let i = 0; i <= seg; i++) { const q = c.getPointAt(i / seg), k = 1 + (taper - 1) * i / seg; for (let j = 0; j <= 10; j++) { const n = i * 11 + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); } }
    g.computeVertexNormals();
  }
  return mesh(g, m);
};
const rod = (a, b, r, m) => { const v = V3(...b).sub(V3(...a)), o = cyl(r, r, v.length(), m, 0, 0, 0, 6); o.position.set(...a).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), v.normalize()); return o; };

// 動かない飾りを材質ごとに 1 つへまとめる
function fuse(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || o.userData.fx || o.material.vertexColors || o.material.map) return;
    let p = o.parent; while (p && p !== root) { if (p.userData.keep) return; p = p.parent; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const key = o.material.uuid + (o.castShadow ? 1 : 0);
    if (!by.has(key)) by.set(key, { m: o.material, c: o.castShadow, list: [] });
    by.get(key).list.push(g); gone.push(o);
  });
  for (const o of gone) o.removeFromParent();
  for (const { m, c, list } of by.values()) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = c; o.receiveShadow = true; root.add(o); }
  return root;
}

// 色だけが違うつや消しの部品は、頂点色の 1 つのメッシュにする
const BAKED = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), list = [], gone = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || o.userData.fx) return;
    const m = o.material;
    if (m.map || m.vertexColors || m.metalness > 0.3 || m.side !== THREE.FrontSide || m.emissive.getHex() || m.roughness < 0.3) return;
    let p = o.parent; while (p && p !== root) { if (p.userData.keep) return; p = p.parent; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([m.color.r, m.color.g, m.color.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    list.push(g); gone.push(o);
  });
  for (const o of gone) o.removeFromParent();
  if (list.length) { const o = new THREE.Mesh(mergeGeometries(list), BAKED); o.castShadow = o.receiveShadow = true; root.add(o); }
  return root;
}
const tidy = (root) => fuse(bake(root));

// 床の模様
const speckle = (g, s, base, dots, n, r, size = 2) => { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * s, r() * s, size + r() * size, size); } };
const TEX = {};
const floorTex = (name) => TEX[name] ||= canvasTex(512, (g, s) => {
  const r = rng(name.length * 77 + 3);
  if (name === 'main') { // 甲板の板
    for (let i = 0; i < 16; i++) { g.fillStyle = ['#a9744c', '#9b6a46', '#b07d54'][i % 3]; g.fillRect(0, i * s / 16, s, s / 16); g.fillStyle = '#5c3b28'; g.fillRect(0, i * s / 16, s, 3); g.fillRect(r() * s, i * s / 16, 3, s / 16); }
    for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(255,240,230,.5)'; g.fillRect(r() * s, r() * s, 3, 2); }
  } else if (name === 'ice') {
    const q = g.createLinearGradient(0, 0, s, s); q.addColorStop(0, '#8fd4e8'); q.addColorStop(0.5, '#6fb4da'); q.addColorStop(1, '#93d8ea'); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(235,252,255,${0.25 + r() * 0.5})`; g.lineWidth = 1 + r() * 2; let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
  } else {
    speckle(g, s, '#e4ecfa', ['#ffffff', '#c3d3ee', '#d3e0f6'], 2600, r);
    for (let i = 0; i < 22; i++) { g.strokeStyle = i % 2 ? 'rgba(130,160,210,.35)' : 'rgba(255,255,255,.9)'; g.lineWidth = 3 + r() * 4; const y = r() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y - 26, s * 0.6, y + 26, s, y); g.stroke(); }
  }
}, true);

// ---- 小さな隊員と動物 ----
const PARKA = ['#e2542c', '#f0b020', '#c8303c', '#2f8f7a', '#e87a20'];
function person(i = 0, scale = 1) {
  const g = new THREE.Group(), coat = std(PARKA[i % 5]), dark = std('#2c2c3a'), skin = std('#d9a07a'), fur = std('#f3ead8', { roughness: 1 });
  for (const s of [-1, 1]) g.add(box(0.12, 0.24, 0.14, dark, s * 0.09, 0.12, 0));
  g.add(cyl(0.15, 0.2, 0.36, coat, 0, 0.42, 0, 9));
  const head = new THREE.Group(); head.position.y = 0.72; head.add(ball(0.155, coat, 0, 0, -0.02, 10), ball(0.095, skin, 0, -0.005, 0.1, 9));
  const ruff = mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 14), fur, 0, 0, 0.115); head.add(ruff); g.add(head);
  const arm = new THREE.Group(); arm.position.set(0.19, 0.56, 0); arm.add(box(0.09, 0.28, 0.09, coat, 0, -0.12, 0), ball(0.055, dark, 0, -0.29, 0, 8)); arm.userData.keep = true; g.add(arm);
  g.add(box(0.09, 0.28, 0.09, coat, -0.19, 0.44, 0), box(0.2, 0.24, 0.12, std('#7a5232'), 0, 0.46, -0.2));
  g.userData.arm = arm; g.scale.setScalar(scale); bake(arm);
  return g;
}
function bear(s = 1) {
  const g = new THREE.Group(), w = std('#fbf1d8', { roughness: 1 }), d = std('#26222a');
  g.add(oval(0.55, 0.4, 0.34, w, 0, 0.55, 0), oval(0.3, 0.33, 0.3, w, -0.28, 0.6, 0), oval(0.21, 0.2, 0.2, w, 0.58, 0.8, 0), oval(0.14, 0.09, 0.1, w, 0.77, 0.75, 0), ball(0.04, d, 0.9, 0.77, 0, 8));
  for (const z of [-1, 1]) { g.add(ball(0.06, w, 0.54, 1, z * 0.13, 8), ball(0.028, d, 0.75, 0.86, z * 0.09, 6)); for (const x of [-0.34, 0.3]) g.add(cyl(0.11, 0.13, 0.4, w, x, 0.2, z * 0.2, 8)); }
  g.scale.setScalar(s); return bake(g);
}
function fox() {
  const g = new THREE.Group(), w = std('#eef1fa', { roughness: 1 }), d = std('#26222a');
  g.add(oval(0.3, 0.17, 0.15, w, 0, 0.28, 0), ball(0.14, w, 0.3, 0.45, 0, 10), cone(0.07, 0.2, w, 0.46, 0.43, 0).rotateZ(-Math.PI / 2), ball(0.03, d, 0.57, 0.43, 0, 6));
  for (const z of [-1, 1]) { g.add(cone(0.05, 0.14, w, 0.26, 0.62, z * 0.08), ball(0.02, d, 0.42, 0.49, z * 0.07, 6)); for (const x of [-0.17, 0.17]) g.add(cyl(0.035, 0.03, 0.2, w, x, 0.1, z * 0.09, 6)); }
  const t = oval(0.28, 0.12, 0.11, w, -0.42, 0.34, 0); t.rotation.z = -0.4; g.add(t); return bake(g);
}
function seal() {
  const g = new THREE.Group(), c = std('#6d7486', { roughness: 0.35 }), d = std('#1c1a22');
  g.add(oval(0.22, 0.34, 0.22, c, 0, 0.1, 0), ball(0.19, c, 0.03, 0.46, 0.02, 12), oval(0.1, 0.07, 0.08, std('#a9adba'), 0.19, 0.43, 0.04));
  for (const z of [-1, 1]) g.add(ball(0.03, d, 0.17, 0.52, z * 0.09 + 0.02, 6));
  g.add(ball(0.025, d, 0.29, 0.45, 0.04, 6)); return bake(g);
}
function husky() {
  const g = new THREE.Group(), c = std('#4c4a58'), w = std('#f3efe6'), d = std('#1c1a22');
  g.add(oval(0.2, 0.11, 0.1, c, 0, 0.24, 0), ball(0.09, c, 0.2, 0.36, 0, 9), oval(0.07, 0.04, 0.05, w, 0.29, 0.34, 0), ball(0.022, d, 0.36, 0.35, 0, 6), oval(0.11, 0.09, 0.09, w, 0.08, 0.22, 0));
  for (const z of [-1, 1]) { g.add(cone(0.03, 0.09, c, 0.18, 0.47, z * 0.05)); for (const x of [-0.12, 0.12]) g.add(cyl(0.025, 0.022, 0.18, w, x, 0.09, z * 0.06, 5)); }
  g.add(cyl(0.025, 0.015, 0.2, w, -0.22, 0.36, 0, 5)); return bake(g);
}

// ---- 氷の下のマンモス ----
const MAMMOTH = V3(-11.9, 0, -16);
function mammoth() {
  const g = new THREE.Group(), r = rng(31), fur = std('#7c3416', { roughness: 1, emissive: '#3c1606', emissiveIntensity: 0.9 }), dark = std('#6c2c18', { roughness: 1, emissive: '#3a1406', emissiveIntensity: 1.1 }),
    ivory = std('#fff0c4', { roughness: 0.3, emissive: '#6a5020', emissiveIntensity: 0.8 });
  // 前は +x
  g.add(oval(2.1, 1.65, 1.25, fur, -0.5, 2.7, 0, 28), oval(1.3, 1.45, 1.15, fur, 0.4, 3.35, 0, 24), oval(1.05, 1.25, 0.9, fur, 1.85, 3.55, 0, 24), oval(0.6, 0.55, 0.55, dark, 1.7, 4.6, 0, 16), oval(0.85, 1.05, 1.0, dark, -1.9, 2.4, 0, 18));
  for (const z of [-0.75, 0.75]) for (const x of [-1.6, 0.7]) g.add(cyl(0.45, 0.55, 2.1, dark, x, 1.05, z, 14), cyl(0.57, 0.57, 0.18, std('#c8a27a'), x, 0.09, z, 14));
  for (const z of [-0.9, 0.9]) { const e = oval(0.34, 0.62, 0.12, dark, 1.45, 3.65, z, 14); e.rotation.z = 0.25; g.add(e); }
  for (const z of [-1, 1]) g.add(ball(0.11, std('#140c0a', { roughness: 0.9, envMapIntensity: 0, emissive: '#3a1c08', emissiveIntensity: 0.5 }), 2.76, 3.88, z * 0.52, 14), ball(0.018, glow('#e8fbff', 1.4), 2.865, 3.93, z * 0.52 + 0.03, 8));
  g.add(tube([[2.55, 3.55, 0], [3.15, 2.8, 0], [3.2, 1.7, 0], [3.05, 0.85, 0], [3.45, 0.45, 0], [3.9, 0.7, 0]], 0.42, std('#a85a34', { roughness: 0.9, emissive: '#3c1606', emissiveIntensity: 0.9 }), 40, 0.35));
  for (const z of [-1, 1]) { const brow = oval(0.34, 0.13, 0.3, dark, 2.6, 4.12, z * 0.5, 12); brow.rotation.x = z * 0.3; g.add(brow); }
  for (const z of [-1, 1]) {
    const path = [[2.3, 2.9, z * 0.45], [2.9, 1.65, z * 0.85], [3.9, 1.35, z * 1.05], [4.7, 2.0, z * 0.85], [4.75, 2.85, z * 0.45]];
    g.add(tube(path, 0.23, ivory, 36, 0.22));
    // 氷越しの光が牙の縁を走る
    g.add(tube(path.map(([x, y, w], i) => [x - 0.02, y + 0.21 * (1 - i * 0.17), w + z * 0.07]), 0.026, glow('#aef4ff', 1.5), 36, 0.3));
  }
  g.add(tube([[-2.55, 2.9, 0], [-3.0, 2.1, 0], [-2.9, 1.4, 0]], 0.14, dark, 12, 0.5));
  // 鼻のしわ
  const trunk = new THREE.CatmullRomCurve3([[2.55, 3.55, 0], [3.15, 2.8, 0], [3.2, 1.7, 0], [3.05, 0.85, 0], [3.45, 0.45, 0]].map((q) => V3(...q)));
  for (let i = 3; i < 17; i++) { const u = i / 18, o = new THREE.Mesh(new THREE.TorusGeometry(0.42 * (1 - u * 0.62), 0.028, 6, 18), dark); o.position.copy(trunk.getPointAt(u)); o.quaternion.setFromUnitVectors(V3(0, 0, 1), trunk.getTangentAt(u)); g.add(o); }
  // 垂れた毛
  const hair = new THREE.ConeGeometry(0.075, 0.72, 5), im = new THREE.InstancedMesh(hair, std('#a0522a', { roughness: 1, emissive: '#2a0e04', emissiveIntensity: 0.8 }), 1500), m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const parts = [[-0.5, 2.7, 0, 2.1, 1.65, 1.25, 700], [0.4, 3.35, 0, 1.3, 1.45, 1.15, 340], [1.85, 3.55, 0, 1.05, 1.25, 0.9, 230], [-1.9, 2.4, 0, 0.85, 1.05, 1, 200]];
  let n = 0;
  for (const [x, y, z, a, b, c, count] of parts) for (let i = 0; i < count; i++) {
    const u = r() * Math.PI * 2, v = Math.acos(1.7 * r() - 0.95), p = V3(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
    const face = x > 1 && p.x > 0.55;
    if (x > 1 && p.x > 0.35 && p.y < 0.55 && Math.abs(p.z) < 0.75) continue; // 顔は出す
    const out = V3(p.x / a, p.y / b, p.z / c).normalize(), dir = V3(out.x * 0.35, -1, out.z * 0.35).normalize();
    q.setFromUnitVectors(V3(0, -1, 0), dir);
    m.compose(V3(x + p.x * a, y + p.y * b - 0.18, z + p.z * c).addScaledVector(out, 0.02), q, V3(1, face ? 0.45 + r() * 0.3 : 0.6 + r() * 0.8, 1));
    // 束ごとの濃淡
    const tuft = Math.abs(Math.floor(u * 2.4) * 7 + Math.floor(v * 3.2) * 3 + Math.round(x * 2)) % 4;
    im.setMatrixAt(n, m); im.setColorAt(n++, col.setRGB(1, 1 + tuft * 0.08, 1 + tuft * 0.05).multiplyScalar([0.3, 0.72, 1.15, 1.7][tuft] + r() * 0.15));
  }
  im.count = n; im.castShadow = true; g.add(im);
  return g;
}

// ごつごつした氷の塊
function lump(rx, ry, rz, m, x, y, z, seed, rough = 0.16, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + rough * (Math.sin(v.x * 5 + seed) * Math.sin(v.y * 4 + seed * 2) + Math.sin(v.z * 7 + seed * 3) * 0.6); p.setXYZ(i, v.x * rx * k, v.y * ry * k, v.z * rz * k); }
  g.computeVertexNormals();
  return mesh(g, m, x, y, z);
}

// ---- 地面 ----
// 床より下に保つ、見た目だけの雪と氷
const LAKE = 3.35;
const inRect = (x, z, x0, x1, z0, z1, soft = 1.2) => smooth(0, soft, Math.min(x - x0, x1 - x, z - z0, z1 - z) + soft / 2);
function rawHeight(x, z) {
  let h = 1.55 + Math.sin(x * 0.55) * Math.sin(z * 0.47) * 0.22;
  const mix = (v, k) => { h += (v - h) * k; };
  mix(3.6 + Math.sin(x * 0.6 + z) * 0.2, inRect(x, z, -60, -18, -34, -6.5));
  mix(5.6, inRect(x, z, -60, -12, -70, -33));
  mix(-6, inRect(x, z, -4.6, 9.6, -7, 9.5, 2.4));
  mix(-0.4, inRect(x, z, -17.6, -2.5, -13.2, 1.5, 1));
  mix(-0.4, inRect(x, z, -17.6, -3, -19.5, -12, 0.6));
  mix(0.7, inRect(x, z, -60, 9.8, 18, 33, 0.6));
  h += smooth(12, 34, -x - z * 0.4 - 26) * (5 + Math.sin(x * 0.21) * 3 + Math.sin(z * 0.33 + x * 0.1) * 2);
  mix(LAKE - 0.6, smooth(5.5, 8.5, -(x + z + 60) / Math.SQRT2)); // 星の丘の先は凍った湖
  return h;
}
function terrain(cells) {
  const x0 = -56, z0 = -66, nx = 112, nz = 122, pos = [], col = [];
  const under = (x, z) => {
    let low = 99;
    for (let i = Math.floor(x - 1.2); i <= x + 1.2; i++) for (let j = Math.floor(z - 1.2); j <= z + 1.2; j++) { const c = cells.get(i + ',' + j); if (c) low = Math.min(low, ...c.h); }
    return low;
  };
  const H = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i, z = z0 + j; H.push(Math.min(rawHeight(x, z), under(x, z) - 0.22)); }
  const white = new THREE.Color('#f4f8ff'), shadow = new THREE.Color('#7f9fe0'), blue = new THREE.Color('#2463b4'), deep = new THREE.Color('#0b4a72'), abyss = new THREE.Color('#052338'), c = new THREE.Color(), uv = [], nor = [];
  const at = (i, j) => H[clamp(j, 0, nz) * (nx + 1) + clamp(i, 0, nx)];
  const vert = (i, j) => {
    const y = at(i, j), x = x0 + i + (i % 2 ? 0.14 : -0.14), z = z0 + j + (j % 3 - 1) * 0.16;
    const around = [at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)], drop = y - Math.min(...around), rise = Math.max(...around) - y;
    if (y < -1) c.copy(deep).lerp(abyss, smooth(-1.5, -5, y));
    else {
      c.copy(white).lerp(shadow, clamp(0.5 + 0.5 * Math.sin(x * 0.33 + Math.sin(z * 0.4) * 2) * Math.sin(z * 0.27 - x * 0.12), 0, 1) * 0.45);
      c.lerp(blue, smooth(0.35, 1.2, Math.max(drop, rise)) * 0.9); // 裂け目と段のふち
    }
    const n = V3(at(i - 1, j) - at(i + 1, j), 2, at(i, j - 1) - at(i, j + 1)).normalize();
    pos.push(x, y, z); col.push(c.r, c.g, c.b); uv.push(x / 14, z / 14); nor.push(n.x, n.y, n.z);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) for (const [a, b] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) vert(i + a, j + b);
  const g = new THREE.BufferGeometry();
  for (const [k, v, n] of [['position', pos, 3], ['color', col, 3], ['uv', uv, 2], ['normal', nor, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: driftTex(), vertexColors: true, roughness: 0.82 })); o.receiveShadow = true;
  o.userData.height = (x, z) => Math.min(rawHeight(x, z), under(x, z) - 0.22);
  return o;
}
// 吹きだまりの曲線と風の筋
function driftTex() {
  const t = canvasTex(1024, (g, s) => {
    const r = rng(61); g.fillStyle = '#eef2fa'; g.fillRect(0, 0, s, s);
    const wrap = (f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
    for (let i = 0; i < 26; i++) { // 三日月の吹きだまり: 明るい背と青い影
      const x = r() * s, y = r() * s, w = 160 + r() * 330, h = 34 + r() * 60;
      wrap(() => {
        const q = g.createLinearGradient(0, y - h, 0, y + h * 0.9); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.45, '#ffffff'); q.addColorStop(0.54, 'rgba(60,112,200,.95)'); q.addColorStop(0.75, 'rgba(120,170,235,.6)'); q.addColorStop(1, 'rgba(150,190,240,0)');
        g.fillStyle = q; g.beginPath(); g.moveTo(x - w / 2, y + h * 0.5); g.quadraticCurveTo(x, y - h * 1.5, x + w / 2, y + h * 0.5); g.quadraticCurveTo(x, y - h * 0.1, x - w / 2, y + h * 0.5); g.fill();
      });
    }
    g.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const x = r() * s, y = r() * s, len = 30 + r() * 150;
      wrap(() => { g.strokeStyle = i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(95,135,205,.5)'; g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y - 10, x + len, y - len * 0.12); g.stroke(); });
    }
  }, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// 雪の土手、氷のふちのつらら、小旗で、道の木枠を雪原になじませる
function banks(g, lv, height) {
  const r = rng(23), snowA = std('#f2f7ff', { roughness: 0.9 }), snowB = std('#c3d8f6', { roughness: 0.85 }), ice = std('#8fd2ee', { roughness: 0.15, metalness: 0.2 }), pole = std('#2c2c3a'), flags = [std('#e8402c'), std('#f4a020'), std('#2f8f7a')];
  const clearOf = [[7, 11, 20.5, 25], [10.5, 14.5, 2.5, 11.5], [-19, -14.8, -12, -8], [-3.4, 2.4, -0.6, 2.6]]; // かごと揺れるはしご
  let n = 0;
  for (const c of lv.cells.values()) {
    const h = c.h[0];
    if (h > 6.5 || c.h.some((v) => Math.abs(v - h) > 0.05)) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (lv.cells.has((c.x + dx) + ',' + (c.z + dz))) continue;
      const x = c.x + 0.5 + dx * 0.76, z = c.z + 0.5 + dz * 0.76;
      if (clearOf.some(([a, b, d, e]) => x > a && x < b && z > d && z < e)) continue;
      const along = V3(Math.abs(dz), 0, Math.abs(dx)), deepBelow = height(x, z) < h - 1.3;
      n++;
      if (deepBelow) {
        for (const k of [-0.3, 0.05, 0.36]) { const len = 0.35 + r() * 0.9, o = cone(0.1 + r() * 0.08, len, ice, x + along.x * k - dx * 0.16, h - 0.12 - len / 2, z + along.z * k - dz * 0.16, 5); o.rotation.z = Math.PI; g.add(o); }
        g.add(lump(0.24 + along.x * 0.36, 0.13, 0.24 + along.z * 0.36, snowA, x - dx * 0.12, h - 0.02, z - dz * 0.12, n, 0.2, 0));
      } else {
        g.add(lump(0.32 + along.x * 0.36, 0.2 + r() * 0.13, 0.32 + along.z * 0.36, n % 4 ? snowA : snowB, x + (r() - 0.5) * 0.12, h - 0.01, z + (r() - 0.5) * 0.12, n, 0.14, 1));
        if (n % 3 === 0) g.add(lump(0.5, 0.2, 0.42, snowB, x + dx * 0.5, height(x + dx * 0.5, z + dz * 0.5) + 0.02, z + dz * 0.5, n + 4, 0.2, 0));
      }
      if (n % 9 === 4) g.add(rod([x, h, z], [x, h + 1.05, z], 0.028, pole), box(0.42, 0.24, 0.03, flags[n % 3], x + 0.22, h + 0.9, z));
    }
  }
}
function drifts(g, lv, height) {
  const r = rng(77), white = std('#f6faff', { roughness: 0.9 });
  const road = (x, z) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (lv.cells.has((Math.floor(x) + i) + ',' + (Math.floor(z) + j))) return true; return false; };
  for (let n = 0, tries = 0; n < 70 && tries < 2000; tries++) {
    const x = -36 + r() * 62, z = -30 + r() * 62, w = 2 + r() * 3.4, a = -0.5 + r() * 0.35, ax = Math.cos(a), az = Math.sin(a);
    const pts = [-0.5, -0.2, 0.15, 0.5].map((t) => [x + ax * w * t - az * (t * t * w * 0.7), z + az * w * t + ax * (t * t * w * 0.7)]);
    const ys = pts.map(([px, pz]) => height(px, pz));
    if (pts.some(([px, pz]) => road(px, pz)) || Math.min(...ys) < 1 || Math.max(...ys) - Math.min(...ys) > 0.7) continue;
    n++;
    const c = new THREE.CatmullRomCurve3(pts.map(([px, pz], i) => V3(px, ys[i], pz))), seg = 14, sides = 8, geo = new THREE.TubeGeometry(c, seg, 1, sides), p = geo.attributes.position, v = V3();
    for (let i = 0; i <= seg; i++) {
      const at = c.getPointAt(i / seg), rad = Math.max(0.02, Math.sin(Math.PI * i / seg)) * (0.22 + w * 0.06);
      for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; v.fromBufferAttribute(p, k).sub(at); p.setXYZ(k, at.x + v.x * rad * 1.5, at.y + v.y * rad * 0.8, at.z + v.z * rad * 1.5); }
    }
    geo.computeVertexNormals(); g.add(mesh(geo, white, 0, 0, 0));
  }
}
// キャタピラと犬ぞりの跡
function tracks(g, height) {
  const groove = std('#7d9ed8', { roughness: 0.9 }), rim = std('#f8fbff', { roughness: 0.9 });
  const lay = (pts, gauge, wide, step, long) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, 0, z))), len = c.getLength();
    for (let d = 0; d < len; d += step) {
      const p = c.getPointAt(d / len), t = c.getTangentAt(d / len), side = V3(-t.z, 0, t.x);
      for (const k of [-1, 1]) {
        const x = p.x + side.x * gauge * k, z = p.z + side.z * gauge * k, y = height(x, z);
        if (y < 0.5) continue;
        const o = box(wide, 0.03, long, groove, x, y + 0.03, z, Math.atan2(t.x, t.z)); o.castShadow = false; g.add(o);
        const e = box(0.06, 0.05, step, rim, x + side.x * k * (wide / 2 + 0.05), y + 0.035, z + side.z * k * (wide / 2 + 0.05), Math.atan2(t.x, t.z)); e.castShadow = false; if (long > step * 0.9) g.add(e);
      }
    }
  };
  lay([[18, 27], [17.6, 19], [18.6, 12], [16.6, 6], [17.5, -1], [13, -5], [7, -9], [2, -8.5]], 0.55, 0.46, 0.27, 0.11);
  lay([[20, 14], [16.4, 10.5], [15.8, 4.5], [19, -4], [15, -10], [8, -13], [1, -15]], 0.22, 0.08, 0.3, 0.31);
  lay([[9, 17], [8.6, 13], [10, 9], [9.8, 4]], 0.22, 0.08, 0.3, 0.31);
  lay([[-10, 5], [-14, 1], [-20, -1], [-27, -8], [-28, -16], [-26, -23]], 0.55, 0.46, 0.27, 0.11);
}

// ---- 砕氷船 ----
function ship(anim) {
  const g = new THREE.Group(), red = std('#d23a2a', { roughness: 0.4 }), black = std('#26242e'), white = std('#f4f2ee', { roughness: 0.45 }), orange = std('#f08a24', { roughness: 0.4 }), steel = std('#8a93a8', { metalness: 0.6, roughness: 0.35 });
  const hull = (grow, y, h, m) => {
    const s = new THREE.Shape(), a = [[8, 20 - grow], [8, 25 + grow], [-6, 25.6 + grow], [-10, 24.2 + grow], [-12.6 - grow, 22.5], [-10, 20.8 - grow], [-6, 19.4 - grow]];
    a.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); e.rotateX(-Math.PI / 2);
    return mesh(e, m, 0, y, 0);
  };
  g.add(hull(0, 0.5, 1.1, black), hull(0.18, 1.6, 0.3, white), hull(0.05, 1.9, 4.4, red), hull(0.18, 6.3, 0.22, white), hull(0, 6.5, 0.42, red));
  // 丸窓と、横腹の白い帯
  for (let x = -7.5; x < 7.6; x += 1.5) g.add(cyl(0.24, 0.24, 0.1, steel, x, 4.8, 25.6, 14).rotateX(Math.PI / 2), cyl(0.17, 0.17, 0.12, glow('#ffc870', 2), x, 4.8, 25.62, 12).rotateX(Math.PI / 2));
  for (const [x, w] of [[-2, 0.5], [-1.1, 0.5], [-0.2, 0.5]]) { const s = box(w, 3.8, 0.08, white, x + 5, 3.9, 25.52); s.rotation.z = -0.5; g.add(s); }
  // 橋と煙突
  g.add(box(5.6, 2.1, 4.2, white, -3.4, 7.95, 21.8), box(4.4, 1.5, 3.4, white, -3.6, 9.75, 21.8), box(5, 0.18, 4, red, -3.6, 10.6, 21.8));
  for (let i = 0; i < 8; i++) { g.add(box(0.36, 0.5, 0.06, glow('#ffd590', 1.8), -5.6 + i * 0.52, 9.85, 23.52), box(0.4, 0.4, 0.06, glow('#ffd590', 1.2), -5.8 + i * 0.64, 8.2, 23.92)); if (i < 6) g.add(box(0.06, 0.5, 0.4, glow('#ffd590', 1.6), -1.38, 9.85, 20.5 + i * 0.52)); }
  g.add(cyl(0.75, 0.9, 2.4, orange, -4.8, 11.9, 21.4, 18), cyl(0.8, 0.8, 0.5, black, -4.8, 13.2, 21.4, 18));
  g.add(rod([-2.2, 10.7, 21.8], [-2.2, 14.6, 21.8], 0.09, steel), rod([-2.2, 13.4, 20.6], [-2.2, 13.4, 23], 0.05, steel), ball(0.16, glow('#ff5040', 3), -2.2, 14.7, 21.8));
  const radar = box(1.5, 0.22, 0.16, white, -2.2, 14.2, 21.8); radar.userData.keep = true; g.add(radar); anim.push((t) => { radar.rotation.y = t * 1.7; });
  // クレーン
  const yellow = std('#f4b81c', { roughness: 0.4 });
  g.add(cyl(0.34, 0.45, 4.6, yellow, 2.6, 9.2, 20.5), box(0.9, 0.8, 0.9, yellow, 2.6, 11.8, 20.5), box(0.5, 0.4, 0.06, glow('#bfe4ff', 1), 2.6, 11.9, 20.98));
  for (const dy of [0, 0.5]) g.add(rod([2.6, 11.7 + dy, 20.5], [9, 11.9, 22.5], 0.09, yellow));
  for (let i = 1; i < 6; i++) g.add(rod([2.6 + 6.4 * i / 6, 11.7 + 0.2 * i / 6, 20.5 + 2 * i / 6], [2.6 + 6.4 * (i + 0.5) / 6, 12.2 - 0.3 * i / 6, 20.5 + 2 * (i + 0.5) / 6], 0.04, yellow));
  g.add(cyl(0.3, 0.3, 0.2, steel, 9, 11.85, 22.5).rotateX(Math.PI / 2));
  // 舳先に乗り上げた氷
  const r = rng(12);
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 0.4 + r() * 3.2, s = 0.5 + r() * 1.3; const o = box(s, 0.35, s * (0.5 + r()), std(r() > 0.5 ? '#eef4ff' : '#a8d8ee'), -12.8 + Math.cos(a) * d * 0.9, 1.5 + r() * 0.9 * (1 - d / 4), 22.5 + Math.sin(a) * d * 1.3, r() * 3); o.rotation.z = (r() - 0.5) * 1.1; o.rotation.x = (r() - 0.5) * 0.9; g.add(o); }
  // 通ってきた水路と浮かぶ氷
  const sea = mesh(new THREE.PlaneGeometry(52, 14.4), std('#0e4a68', { roughness: 0.12, metalness: 0.35 }), -17, 1.05, 25.8, false); sea.rotation.x = -Math.PI / 2; g.add(sea);
  for (let i = 0; i < 60; i++) { const s = 0.4 + r() * 1.5, x = -42 + r() * 51, z = 26.6 + r() * 6; const o = cyl(s * 0.6, s * 0.52, 0.22, std(i % 3 ? '#e8f0ff' : '#b4daf0'), x, 1.12, z, 5 + (i % 3)); o.rotation.y = r() * 3; g.add(o); }
  // 甲板の人と積み荷
  for (const [x, z, i] of [[2.6, 24.4, 0], [7.4, 20.6, 1], [-0.2, 24.6, 3]]) { const p = person(i); p.position.set(x, 6.92, z); p.rotation.y = 0.8; g.add(p); anim.push((t) => { p.userData.arm.rotation.z = 2.3 + Math.sin(t * 4 + i) * 0.5; }); }
  for (const [x, z, s] of [[1.1, 20.6, 0.8], [1.2, 21.6, 0.55], [0.5, 24.2, 0.7]]) g.add(box(s, s, s, std('#b8864c'), x, 6.92 + s / 2, z, 0.3), box(s + 0.04, 0.08, s + 0.04, std('#5c3b28'), x, 6.92 + s / 2, z, 0.3));
  return g;
}

// ---- 全景 ----
let G = null;
function scenery(kit) {
  const { group, anim, lv } = kit, g = new THREE.Group(), r = rng(17);
  const snow = std('#eef3ff', { roughness: 0.9 }), shade = std('#b8ccee', { roughness: 0.9 }), iceA = std('#77c4e4', { roughness: 0.18, metalness: 0.15 }), iceB = std('#3f8fc0', { roughness: 0.2, metalness: 0.2 }), wood = std('#7a5232'), red = std('#cc3a2c', { roughness: 0.5 }), white = std('#f4f2ee'), dark = std('#2c2c3a'), steel = std('#8a93a8', { metalness: 0.6, roughness: 0.35 });
  const ground = terrain(lv.cells), height = ground.userData.height; group.add(ground);
  banks(g, lv, height); drifts(g, lv, height); tracks(g, height);
  g.add(ship(anim));

  // 割れ目の底の水と、柱
  const water = mesh(new THREE.PlaneGeometry(16, 19), std('#0a5f74', { roughness: 0.05, metalness: 0.4, emissive: '#05303e', emissiveIntensity: 1 }), 2.5, -4.6, 1.2, false); water.rotation.x = -Math.PI / 2; g.add(water);
  const pillar = (x, z, rx, rz, top, seed) => { g.add(lump(rx, (top + 5) / 2 - 0.1, rz, iceA, x, (top - 5) / 2 - 0.25, z, seed, 0.1)); g.add(lump(rx * 0.75, 1.6, rz * 0.75, iceB, x + 0.3, -3.6, z + 0.3, seed + 2, 0.2)); };
  pillar(3.5, 1, 1.7, 2.1, 1.75, 1); pillar(-0.5, 1, 0.45, 0.45, 1.4, 4);
  for (let i = 0; i < 44; i++) { // 割れ目の壁のつらら
    const t = r(), s = i % 4, x = s === 0 ? -4.4 : s === 1 ? 9.3 : -4 + t * 13, z = s === 2 ? -6.6 : s === 3 ? 9 : -6 + t * 15;
    if (s === 1 || s === 3) continue;
    g.add(lump(0.35 + r() * 0.7, 1.2 + r() * 2.4, 0.35 + r() * 0.7, r() > 0.5 ? iceA : iceB, x, -2.4 - r() * 1.4, z, i, 0.25, 1));
  }
  const seals = [[7.6, -2.6, 0], [1.2, 5.6, 2], [6.4, 6.8, 4]].map(([x, z, ph]) => { const s = seal(); s.position.set(x, -4.7, z); s.scale.setScalar(1.3); s.rotation.y = -0.8; s.userData.keep = true; g.add(s); return [s, ph]; });
  anim.push((t) => { for (const [s, ph] of seals) s.position.y = -5.3 + smooth(0.1, 0.7, Math.sin(t * 0.7 + ph)) * 0.75; });
  // シロクマの親子
  const family = new THREE.Group(); family.userData.keep = true;
  const mum = bear(1.25); mum.position.set(0.5, 0, 0); family.add(mum);
  for (const [x, z] of [[-1.3, 0.6], [-2.1, -0.1]]) { const c = bear(0.55); c.position.set(x, 0, z); family.add(c); }
  family.position.set(1.5, 1.5, -8.6); family.rotation.y = -0.6; g.add(family);
  anim.push((t) => { family.children[1].position.y = Math.abs(Math.sin(t * 3)) * 0.18; family.children[2].rotation.y = Math.sin(t * 0.8) * 0.7; });

  // 氷の下の洞くつ。奥の壁、つらら、光
  const back = mesh(new THREE.PlaneGeometry(15, 8), new THREE.MeshBasicMaterial({ map: canvasTex(512, (c, s) => {
    const q = c.createRadialGradient(s * 0.5, s * 0.55, s * 0.05, s * 0.5, s * 0.55, s * 0.62); q.addColorStop(0, '#dffcff'); q.addColorStop(0.35, '#5ac8e0'); q.addColorStop(0.7, '#146a94'); q.addColorStop(1, '#0a2c4a'); c.fillStyle = q; c.fillRect(0, 0, s, s);
    const n = rng(5);
    for (let i = 0; i < 46; i++) { const x = n() * s, y = n() * s, w = 20 + n() * 70; c.fillStyle = n() > 0.5 ? `rgba(10,60,100,${0.1 + n() * 0.25})` : `rgba(190,245,255,${0.05 + n() * 0.14})`; c.beginPath(); c.moveTo(x, y - w * 1.6); c.lineTo(x + w * 0.5, y); c.lineTo(x + w * 0.15, y + w * 1.4); c.lineTo(x - w * 0.5, y + w * 0.3); c.fill(); }
    for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(220,250,255,${n() * 0.3})`; c.lineWidth = 1 + n() * 3; const x = n() * s; c.beginPath(); c.moveTo(x, n() * s);c.lineTo(x + (n() - 0.5) * 60, n() * s); c.stroke(); }
    c.globalCompositeOperation = 'destination-in';
    const fade = c.createRadialGradient(s / 2, s / 2, s * 0.22, s / 2, s / 2, s * 0.5); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = fade; c.fillRect(0, 0, s, s);
  }), transparent: true, depthWrite: false }), -10.6, 3.2, -18.2, false);
  back.scale.set(1.6, 1.5, 1); back.position.y = 4.6; back.rotation.y = 0.2; g.add(back);
  for (let i = 0; i < 17; i++) { const x = -18 + i * 0.95, side = Math.abs(x + 10.6); g.add(lump(0.75, 1.1 + side * 0.45 + r() * 0.8, 0.8, i % 2 ? iceA : iceB, x, 0.3 + (side > 5.4 ? 2.4 : 0), -18.6 + (side > 5.4 ? 2.2 : 0), i, 0.22)); g.add(lump(1.1, 0.9, 1.7, snow, x, 7.3 + Math.sin(i) * 0.4 - side * 0.12, -19.2, i + 3, 0.2, 1)); }
  for (let i = 0; i < 12; i++) g.add(lump(0.7, 0.8 + r() * 1.3, 0.7, i % 2 ? iceA : iceB, -17.9, 0.4 + r() * 0.6, -16.5 + i * 0.55 - (i > 6 ? 0 : 1), i, 0.2, 1));
  for (let i = 0; i < 15; i++) { const c = cone(0.13 + r() * 0.12, 0.7 + r() * 1.2, iceA, -16 + i * 0.78, 6.7 + r() * 0.3, -17.6, 6); c.rotation.z = Math.PI; g.add(c); }
  const m = mammoth(); m.position.copy(MAMMOTH); m.rotation.y = -0.64; m.scale.setScalar(1.66); m.userData.keep = true; g.add(m);
  // 透ける氷の面と、ひび
  const veil = lump(6.4, 4.8, 3.2, clear('#7fe4ff', 0.13, { emissive: '#1a8cb0', emissiveIntensity: 0.7, roughness: 0.9 }), -10.8, 3.2, -15, 8, 0.1, 2); veil.rotation.y = -0.6; veil.renderOrder = 3; g.add(veil);
  // 背中側を包む掘り残しの氷。角の線で厚みを見せる
  const shell = lump(3.4, 3.9, 2.5, clear('#9fe8ff', 0.2, { emissive: '#2aa0c8', emissiveIntensity: 0.6, roughness: 0.35, flatShading: true }), -13.1, 2.9, -15.7, 21, 0.14, 1);
  shell.renderOrder = 2; g.add(shell);
  const rim = new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry, 1), new THREE.LineBasicMaterial({ color: '#d8f8ff', transparent: true, opacity: 0.22 }));
  rim.position.copy(shell.position); rim.userData.fx = true; g.add(rim);
  const cr = []; for (let i = 0; i < 15; i++) { let p = V3(-14.5 + r() * 8, 0.5 + r() * 5, -12.4 + r() * 0.5); p.z -= (p.x + 10.6) * 0.5 + 0.6; for (let k = 0; k < 4; k++) { const q = p.clone().add(V3((r() - 0.5) * 1.1, (r() - 0.3) * 0.8, (r() - 0.5) * 0.4)); cr.push(p, q); p = q; } }
  const cracks = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cr), new THREE.LineBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.16 })); cracks.userData.fx = true; g.add(cracks);
  // 掘り出す隊員と足場、投光器
  const diggers = [];
  const crew = (x, y, z, ry, i, kind) => { const p = person(i, 1.05); p.position.set(x, y, z); p.rotation.y = ry; p.userData.keep = true; if (kind === 'pick') { p.userData.arm.add(rod([0, -0.28, 0], [0, -0.28, 0.45], 0.025, wood), box(0.3, 0.06, 0.06, steel, 0, -0.28, 0.45)); diggers.push([p, i]); } g.add(p); return p; };
  for (const x of [-6.3, -4.9]) for (const z of [-15.4, -14.6]) g.add(rod([x, -0.4, z], [x, 2.1, z], 0.06, wood));
  g.add(box(1.8, 0.12, 1.1, wood, -5.6, 2.1, -15));
  crew(-5.6, 2.16, -15, -2.3, 1, 'pick'); crew(-13.6, -0.2, -12.7, 2.6, 0, 'pick'); crew(-8.4, -0.2, -12.6, -2.8, 2, 'pick');
  const sip = crew(-5.6, -0.2, -12.7, 0.5, 3); sip.add(cyl(0.05, 0.04, 0.1, red, 0.12, 0.6, 0.22));
  anim.push((t) => { for (const [p, i] of diggers) p.userData.arm.rotation.x = -1.6 + Math.pow(Math.abs(Math.sin(t * 3 + i * 1.3)), 3) * 1.3; });
  const lamps = [];
  for (const [x, z] of [[-15, -12.7], [-12, -13], [-5.4, -13.6]]) {
    g.add(rod([x, -0.4, z], [x, 1.1, z], 0.05, dark), box(0.34, 0.26, 0.2, dark, x, 1.2, z, -0.4));
    const lm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffd08a', emissiveIntensity: 0.3 }); const face = box(0.26, 0.18, 0.05, lm, x, 1.24, z - 0.12, -0.4); face.userData.keep = true; g.add(face); lamps.push({ lm, x });
  }
  const spot = canvasTex(128, (c, s) => { const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
  const halo = new THREE.MeshBasicMaterial({ map: spot, color: '#ffb060', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
  const hp = mesh(new THREE.PlaneGeometry(11, 8), halo, -10.2, 2.8, -12.5, false); hp.rotation.y = 0.5; g.add(hp);

  // 吹雪の道の旗と灯
  const flags = [], flame = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb04a', emissiveIntensity: 2.6 });
  for (let z = -12.6; z > -25; z -= 2.8) for (const x of [-23.35, -18.65]) {
    g.add(rod([x, 3.4, z], [x, 5.7, z], 0.045, dark), ball(0.12, flame, x, 5.78, z, 8));
    const cloth = new THREE.Group(); cloth.position.set(x, 5.35, z); cloth.userData.keep = true;
    const f = box(0.85, 0.44, 0.03, std(x < -20 ? '#e8402c' : '#f4a020', { emissive: x < -20 ? '#5a1208' : '#5a3404', emissiveIntensity: 0.8 }), 0.45, 0, 0); cloth.add(f); g.add(cloth); flags.push(cloth);
  }
  anim.push((t) => { const s = G?.world?.kyoku; if (!s) return; flags.forEach((f, i) => { const yaw = s.side > 0 ? 0 : Math.PI; f.rotation.y = yaw + Math.sin(t * (5 + s.gust * 9) + i) * (0.35 - s.gust * 0.25); f.rotation.z = -1.1 * (1 - clamp(s.gust * 1.6 + 0.15, 0, 1)); }); });

  // 観測基地
  const base = new THREE.Group(); base.position.set(-28.6, 3.5, -28);
  for (const x of [-1.6, 1.6]) for (const z of [-2.8, 0, 2.8]) base.add(cyl(0.14, 0.14, 1.2, steel, x, 0.6, z, 8));
  base.add(box(4, 2.6, 6.6, red, 0, 2.4, 0), box(4.3, 0.22, 6.9, white, 0, 3.8, 0), box(2.4, 1.2, 2.6, red, -0.4, 4.5, -1), box(2.7, 0.18, 2.9, white, -0.4, 5.2, -1));
  for (let i = 0; i < 5; i++) base.add(box(0.08, 0.7, 0.7, white, 2.02, 2.6, -2.4 + i * 1.2), box(0.1, 0.54, 0.54, glow('#ffc56a', 2.2), 2.03, 2.6, -2.4 + i * 1.2));
  for (let i = 0; i < 3; i++) base.add(box(0.6, 0.6, 0.1, glow('#ffc56a', 2.2), -1.1 + i * 1.1, 2.6, 3.32));
  base.add(rod([-0.4, 5.3, -1], [-0.4, 8.6, -1], 0.06, steel), ball(0.12, glow('#ff4434', 3), -0.4, 8.7, -1, 8), ball(0.85, white, 0.3, 4.6, 2, 18));
  g.add(base);
  const dish = new THREE.Group(); dish.position.set(-27.6, 4.4, -22.4); dish.userData.keep = true;
  const bowl = mesh(new THREE.SphereGeometry(0.9, 20, 8, 0, Math.PI * 2, 0, 0.9), std('#e8ecf6', { side: THREE.DoubleSide }), 0, 1.1, 0); bowl.rotation.x = Math.PI - 0.8; dish.add(bowl, rod([0, -0.8, 0], [0, 0.4, 0], 0.08, steel)); g.add(dish); anim.push((t) => { dish.rotation.y = t * 0.4; });
  for (const [x, z, i, ry] of [[-25.8, -31, 2, 1], [-25.6, -24.6, 4, 0.6]]) { const p = person(i, 1.1); p.position.set(x, 3.6, z); p.rotation.y = ry; p.userData.keep = true; g.add(p); anim.push((t) => { p.userData.arm.rotation.z = 2.4 + Math.sin(t * 3 + i) * 0.4; }); }
  const f = fox(); f.position.set(-16, 3.75, -27); f.scale.setScalar(1.3); f.userData.keep = true; g.add(f); f.add(box(0.12, 0.1, 0.18, red, 0.58, 0.38, 0));
  anim.push((t) => { const k = (t * 0.12) % 2, x = k < 1 ? k : 2 - k; f.position.z = -25 - x * 7; f.rotation.y = k < 1 ? Math.PI / 2 : -Math.PI / 2; f.position.y = 3.65 + Math.abs(Math.sin(t * 8)) * 0.1; });
  // 港の隊員と荷物、割れ目の見張り
  for (const [x, z, i, ry] of [[15.2, 19.8, 4, -0.8], [10.6, 20, 1, 0.9], [14.6, 1.4, 2, -1.2], [-7.4, 2.4, 0, 1.4]]) { const p = person(i, 1); p.position.set(x + (x > 0 ? 0.9 : -1.1), 1.55, z); p.rotation.y = ry; p.userData.keep = true; g.add(p); anim.push((t) => { p.userData.arm.rotation.z = 0.4 + Math.max(0, Math.sin(t * 1.6 + i)) * 2.2; }); }
  for (let i = 0; i < 14; i++) { const x = 16.6 + r() * 3, z = 17 + r() * 4, s = 0.4 + r() * 0.5; g.add(box(s, s, s, i % 3 ? wood : red, x, 1.6 + s / 2, z, r()), box(s + 0.05, 0.07, s + 0.05, white, x, 1.6 + s + 0.02, z, r())); }
  // 雪の吹きだまりと氷のかけら
  for (let i = 0; i < 170; i++) {
    const x = -34 + r() * 62, z = -50 + r() * 68;
    let near = false; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (lv.cells.has((Math.floor(x) + a) + ',' + (Math.floor(z) + b))) near = true;
    const y = rawHeight(x, z);
    if (near || y < 0.9 || (x > -20 && x < -2 && z > -20 && z < 2)) continue;
    g.add(i % 4 ? lump(0.3 + r() * 0.9, 0.15 + r() * 0.3, 0.3 + r() * 0.7, i % 3 ? snow : shade, x, y, z, i, 0.15, 1) : lump(0.25 + r() * 0.3, 0.6 + r() * 0.9, 0.25 + r() * 0.3, iceA, x, y + 0.2, z, i, 0.3, 0));
  }
  // 犬ぞりと雪上車の跡
  for (let z = 11.2; z < 18.8; z += 0.55) for (const x of [11.5, 12.9]) g.add(box(0.08, 0.02, 0.34, shade, x, 2.015, z));
  for (const o of g.children) if (o.userData.keep) tidy(o);
  group.add(tidy(g));
  return { halo, lamps };
}

// ---- 締め: オーロラ、三段の尾根、凍った湖、そりの列 ----
// 原点はゴールの真下、-z が画面の奥、+x が右
function ridge(seed, z, depth, base, amp, haze, mist) {
  const r = rng(seed), nx = 260, nz = 18, W = 300, ph = [r() * 6, r() * 6, r() * 6, r() * 6];
  const peak = (x, f, o) => 1 - Math.abs(Math.sin(x * f + o));
  const crest = (x) => base + amp * (peak(x, 0.047, ph[0]) * 0.62 + peak(x, 0.113, ph[1]) * 0.26 + peak(x, 0.31, ph[2]) * 0.07 + Math.sin(x * 0.013 + ph[3]) * 0.2);
  const g = new THREE.PlaneGeometry(W, depth, nx, nz), p = g.attributes.position, up = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), k = 0.5 - p.getY(i) / depth; // 0 が稜線、1 がふもと
    const spur = (peak(x + k * 13, 0.17, ph[1]) * 0.7 + peak(x - k * 9, 0.29, ph[2]) * 0.3 - 0.5) * Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.85);
    const y = LAKE - 0.3 + (crest(x + k * 7) - LAKE) * Math.pow(1 - k, 1.2) + spur * amp * 0.3;
    up[i] = 1 - k; p.setXYZ(i, x, y, z + k * depth + spur * 3);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, col = new Float32Array(p.count * 3), moon = V3(-0.75, 0.45, 0.48).normalize(), v = V3(), c = new THREE.Color(), lit = new THREE.Color('#d6e8ff'), dark = new THREE.Color('#14286a'), air = new THREE.Color(haze);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(n, i); if (v.y < 0) v.negate();
    const k = smooth(0.22, 0.82, v.dot(moon));
    c.copy(dark).lerp(lit, k * (0.5 + 0.5 * up[i])).lerp(air, mist + (1 - up[i]) * mist * 0.8);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); o.userData.fx = true;
  return o;
}
function auroraInto(g, W, H, top, height, alpha, seed) {
  const r = rng(seed);
  g.globalCompositeOperation = 'lighter';
  for (const [y0, amp, tall, f, ph, a] of [[0.66, 0.17, 0.6, 2.1, 0.4, 1], [0.4, 0.2, 0.44, 3.3, 2.2, 0.8], [0.9, 0.08, 0.34, 4.6, 4.1, 0.6]]) {
    let ray = 0.6;
    for (let x = 0; x < W; x += 3) {
      const u = x / W * Math.PI * 2, y = top + height * (y0 + Math.sin(u * f + ph) * amp + Math.sin(u * f * 2.7 + ph) * amp * 0.35), h = height * tall * (0.55 + 0.45 * Math.sin(u * f * 4.3 + ph * 2) ** 2);
      ray = clamp(ray + (r() - 0.5) * 0.4, 0.2, 1);
      const q = g.createLinearGradient(0, y + 10, 0, y - h), k = alpha * a * ray;
      q.addColorStop(0, 'rgba(40,255,160,0)'); q.addColorStop(0.07, `rgba(120,255,185,${k})`); q.addColorStop(0.3, `rgba(30,220,150,${k * 0.6})`); q.addColorStop(0.55, `rgba(150,70,235,${k * 0.8})`); q.addColorStop(0.8, `rgba(200,60,210,${k * 0.4})`); q.addColorStop(1, 'rgba(120,40,200,0)');
      g.fillStyle = q; g.fillRect(x, y - h, 3, h + 10);
    }
  }
  g.globalCompositeOperation = 'source-over';
}
function card(W, H, paint) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t, fog: false });
}
function finale(anim) {
  const g = new THREE.Group(), r = rng(91);
  const sky = mesh(new THREE.PlaneGeometry(330, 104), card(2048, 1024, (c, W, H) => {
    const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#050a26'); q.addColorStop(0.55, '#0d1c4e'); q.addColorStop(1, '#2a4a86'); c.fillStyle = q; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(235,242,255,${0.25 + r() * 0.75})`; const s = r() > 0.97 ? 3.5 : 1.6; c.fillRect(r() * W, r() * H * 0.9, s, s); }
    auroraInto(c, W, H, H * 0.24, H * 0.56, 1, 3); auroraInto(c, W, H, H * 0.14, H * 0.56, 0.45, 12);
  }), 0, 46, -132, false); sky.userData.fx = true; g.add(sky);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshBasicMaterial({ color: '#f4f6ff', fog: false })); moon.position.set(-38, 36, -128); moon.userData.fx = true; g.add(moon);
  g.add(ridge(5, -108, 14, 15, 11, '#3d66a4', 0.42), ridge(11, -86, 14, 10, 8, '#24427c', 0.2), ridge(29, -66, 13, 5.8, 6.8, '#14285c', 0.1));
  // 凍った湖。オーロラと山の影が映る
  const lake = mesh(new THREE.PlaneGeometry(300, 46), card(2048, 1024, (c, W, H) => {
    const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0a1a44'); q.addColorStop(0.4, '#15336a'); q.addColorStop(1, '#4a70a8'); c.fillStyle = q; c.fillRect(0, 0, W, H);
    c.save(); c.translate(0, H); c.scale(1, -1); auroraInto(c, W, H, H * 0.05, H * 0.9, 0.8, 3); c.restore();
    c.fillStyle = 'rgba(5,14,44,.6)'; c.beginPath(); c.moveTo(0, 0);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, H * (0.06 + 0.2 * (1 - Math.abs(Math.sin(x * 0.011))) + 0.07 * (1 - Math.abs(Math.sin(x * 0.037)))));
    c.lineTo(W, 0); c.fill();
    for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '190,230,255' : '6,14,44'},${0.12 + r() * 0.25})`; c.fillRect(r() * W, r() * H, 30 + r() * 190, 2 + r() * 3); }
    c.strokeStyle = 'rgba(225,245,255,.5)'; c.lineWidth = 2;
    for (let i = 0; i < 40; i++) { let x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 110; y += (r() - 0.5) * 50; c.lineTo(x, y); } c.stroke(); }
  }), 0, LAKE, -31, false); lake.rotation.x = -Math.PI / 2; lake.userData.fx = true; g.add(lake);
  // 岸の雪と、湖の氷の板
  const snow = std('#dbe8ff', { roughness: 0.9 }), blue = std('#8fb0e8', { roughness: 0.85 });
  for (let x = -48; x < 49; x += 2.1) g.add(lump(1.6 + r(), 0.3 + r() * 0.35, 0.9 + r(), r() > 0.5 ? snow : blue, x, LAKE, -8.4 - r() * 1.4 - Math.abs(Math.sin(x * 0.2)) * 1.5, x, 0.18, 1));
  // そりの列。灯を下げて、基地へ帰る
  const red = std('#d8402c'), wood = std('#8a5c3a'), lampGlow = glow('#ffc060', 3.2);
  const ground = 5.65;
  [[5.6, -3.6], [9.6, -4.4], [13.6, -4.6]].forEach(([x, z], k) => {
    const sled = new THREE.Group(); sled.position.set(x, ground, z); sled.rotation.y = Math.PI + 0.08 * k; sled.scale.setScalar(1.35);
    sled.add(box(1.1, 0.22, 0.62, red, 0, 0.36, 0), box(0.7, 0.34, 0.5, wood, -0.1, 0.62, 0), rod([0.55, 0.36, 0], [0.62, 1.15, 0], 0.035, wood), ball(0.14, lampGlow, 0.62, 1.22, 0, 10));
    for (const s of [-0.32, 0.32]) sled.add(box(1.4, 0.07, 0.07, std('#2c2c3a'), 0, 0.08, s));
    for (const [dx, dz] of [[1.15, -0.26], [1.15, 0.28], [1.85, 0]]) { const d = husky(); d.position.set(dx, 0, dz); d.scale.setScalar(1.6); sled.add(d); }
    const p = person(k, 1.3); p.position.set(-0.95, 0, 0); p.rotation.y = Math.PI / 2; p.userData.keep = true; sled.add(p); anim.push((t) => { p.userData.arm.rotation.z = 2.4 + Math.sin(t * 3 + k) * 0.4; });
    g.add(sled);
  });
  g.userData.keep = true; g.visible = false;
  return tidy(g);
}

// ---- 空と時刻 ----
// 夜明け → 短い昼 → 氷の下 → 吹雪 → 星の夜
const PHASE = [
  { sky: ['#3f70b4', '#a8d0ee', '#ffd8b4'], sun: '#fff0e2', power: 2.4, haze: '#bcdcf2', near: 16, far: 62, env: 0.62, bloom: 0.5, star: 0.15, snow: 0.25 },
  { sky: ['#3f8ad8', '#9fd0f4', '#f6ecdc'], sun: '#fff0d8', power: 2.5, haze: '#c4ddf4', near: 18, far: 70, env: 0.7, bloom: 0.35, star: 0, snow: 0.15 },
  { sky: ['#041826', '#0c3c58', '#1a6c84'], sun: '#8fd8ff', power: 0.9, haze: '#0c3a54', near: 16, far: 52, env: 0.35, bloom: 0.75, star: 0, snow: 0.08 },
  { sky: ['#6c9cc0', '#a6cce4', '#d0e8f4'], sun: '#e6f6ff', power: 1.4, haze: '#c4e0f0', near: 3, far: 22, env: 0.65, bloom: 0.55, star: 0, snow: 1 },
  { sky: ['#0a0f34', '#2a2a6c', '#e08468'], sun: '#ffb884', power: 1.5, haze: '#3a3470', near: 18, far: 72, env: 0.45, bloom: 0.8, star: 1, snow: 0.2 },
];
const phaseOf = (b) => (b.x > 9.5 && b.z > 15 ? 0 : b.z > 17 && b.y > 4 ? 0 : b.x < -17.5 && b.z > -23.5 && b.z < -6 ? 3 : b.x < -15 && b.z <= -23.5 ? 4 : b.z < -6.5 && b.x > -18 ? 2 : 1);
function paintSky(g, W, H, cols, star) {
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, cols[0]); q.addColorStop(0.55, cols[1]); q.addColorStop(1, cols[2]); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(44);
  if (star > 0.02) for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,${240 + r() * 15},${220 + r() * 35},${star * (0.3 + r() * 0.7)})`; const s = r() > 0.97 ? 4 : 2; g.fillRect(r() * W, r() * H * 0.85, s, s); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * W, H * (0.35 + r() * 0.5), 80 + r() * 200, 6 + r() * 12, 0, 0, 7); g.fill(); }
}

const camDir = V3(1, 0.98, 1).normalize(), lowDir = V3(1, -0.105, 1).normalize(), caveDir = V3(1, 0.05, 1).normalize(), eye = V3(), turned = new THREE.Euler(), spin = new THREE.Quaternion();

export default {
  ground: -5,
  dust: [-0.25, 0.035, '#ffffff'],
  floor: { main: ['#ffffff', '#f8f2ec'], snow: ['#ffffff', '#f6f8ff'], ice: ['#ffffff', '#f0faff'] },
  rail: { color: '#b4e0f4', roughness: 0.22, metalness: 0.25 },
  trim: null,
  skirt: 1.4,
  mat(name) {
    const k = name === 'snow' || name === 'ice' ? name : 'main';
    return new THREE.MeshStandardMaterial({ map: floorTex(k), vertexColors: true, roughness: k === 'ice' ? 0.18 : 0.8, metalness: k === 'ice' ? 0.2 : 0 });
  },
  side(name) { return std(name === 'snow' ? '#5f8fd0' : name === 'ice' ? '#2f86b4' : '#3d6c9c', { side: THREE.DoubleSide, roughness: name === 'ice' ? 0.2 : 0.8 }); },
  sky(g, W, H) { paintSky(g, W, H, PHASE[0].sky, PHASE[0].star); },
  mover(m, kit) {
    const g = new THREE.Group(), s = m.skin, { anim } = kit;
    const wood = std('#9a6c40'), dark = std('#2c2c3a'), steel = std('#8a93a8', { metalness: 0.6, roughness: 0.35 }), orange = std('#f08a24', { roughness: 0.4 }), red = std('#cc3a2c');
    const follow = (f) => { anim.push((t, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); f?.(t, w); }); return g; };
    if (m.type === 'seesaw') {
      const o = new THREE.Group(); o.position.set(m.x, m.y, m.z);
      o.add(box(m.len * 2, 0.08, m.hw * 1.7, std('#c99a62'), 0, -0.07, 0));
      for (const z of [-m.hw, m.hw]) o.add(box(m.len * 2 + 0.2, 0.16, 0.14, red, 0, -0.04, z));
      for (let i = 0; i <= 9; i++) o.add(box(0.14, 0.07, m.hw * 2, wood, -m.len + i * m.len * 2 / 9, -0.02, 0));
      anim.push(() => { o.rotation.z = m.a; }); return tidy(o);
    }
    if (m.type === 'tray') {
      const floor = box(m.hw * 2, 0.16, m.hd * 2, wood, 0, -0.08, 0); g.add(floor);
      const walls = {};
      for (const [k, x, z] of [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]]) {
        const w = new THREE.Group(); w.position.set(x * (m.hw - 0.05), 0, z * (m.hd - 0.05));
        const c = s === 'cat' ? orange : s === 'crane' ? std('#f4b81c') : red;
        w.add(box(x ? 0.1 : m.hw * 2, 0.09, x ? m.hd * 2 : 0.1, c, 0, 0.46, 0), box(x ? 0.1 : m.hw * 2, 0.09, x ? m.hd * 2 : 0.1, c, 0, 0.22, 0));
        for (const e of [-1, 0, 1]) w.add(box(0.08, 0.5, 0.08, c, x ? 0 : e * (m.hw - 0.1), 0.25, x ? e * (m.hd - 0.1) : 0));
        w.userData.keep = true; tidy(w); walls[k] = w; g.add(w);
      }
      const open = () => { for (const k in walls) walls[k].position.y = m.open?.includes(k) ? -0.55 : 0; };
      if (s === 'crane') {
        for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(rod([x * 0.85, 0.5, z * 0.85], [0, 2.1, 0], 0.025, dark));
        g.add(ball(0.14, steel, 0, 2.15, 0, 8));
        const rope = cyl(0.03, 0.03, 1, dark, 0, 0, 0, 6); rope.userData.keep = true; tidy(g).add(rope);
        return follow(() => { const len = Math.max(0.1, 11.8 - m.py - 2.2); rope.scale.y = len; rope.position.y = 2.2 + len / 2; open(); });
      }
      if (s === 'cat') { // 雪上車。運転台は進む先の側
        for (const x of [-1.12, 1.12]) { g.add(box(0.42, 0.5, 2.9, dark, x, -0.42, -0.35)); for (let i = 0; i < 4; i++) g.add(cyl(0.2, 0.2, 0.46, steel, x, -0.45, -1.55 + i * 0.8, 10).rotateZ(Math.PI / 2)); }
        g.add(box(2.1, 0.5, 2.8, orange, 0, -0.4, -0.35), box(1.7, 0.95, 0.8, orange, 0, 0.25, -1.45), box(1.8, 0.14, 0.95, std('#f4f2ee'), 0, 0.8, -1.45), box(1.4, 0.4, 0.05, glow('#ffe2a0', 1.4), 0, 0.42, -1.03));
        for (const x of [-0.65, 0.65]) g.add(ball(0.14, glow('#fff2c0', 3), x, -0.1, -1.88, 8));
        g.add(cyl(0.09, 0.09, 0.14, glow('#ff8020', 3), 0, 0.94, -1.45, 8));
        const p = person(1, 0.8); p.position.set(0.4, -0.12, -1.3); g.add(p); tidy(g);
        return follow(open);
      }
      // 巻き上げ機
      for (const x of [-1, 1]) g.add(rod([x * 0.9, 0.5, -0.9], [0, 2.3, 0], 0.025, dark), rod([x * 0.9, 0.5, 0.9], [0, 2.3, 0], 0.025, dark));
      const rope = cyl(0.03, 0.03, 1, dark, 0, 0, 0, 6); rope.userData.keep = true; tidy(g).add(rope);
      const top = new THREE.Group();
      for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3]]) top.add(rod([m.x + x, x < 0 ? 3.5 : -0.3, m.z + z], [m.x, 7.6, m.z], 0.08, wood));
      top.add(cyl(0.3, 0.3, 0.2, steel, m.x, 7.5, m.z).rotateX(Math.PI / 2));
      kit.base.add(tidy(top));
      return follow(() => { const len = Math.max(0.1, 7.4 - m.py - 2.3); rope.scale.y = len; rope.position.y = 2.3 + len / 2; open(); });
    }
    if (m.type === 'slider' && s === 'dogsled') {
      const sled = new THREE.Group(); sled.userData.keep = true; sled.add(box(0.7, 0.16, 0.34, red, 0, 0.3, 0), box(0.5, 0.16, 0.26, wood, -0.05, 0.45, 0), rod([-0.36, 0.3, 0], [-0.46, 0.75, 0], 0.03, wood));
      for (const z of [-0.17, 0.17]) sled.add(box(0.85, 0.05, 0.05, steel, 0.02, 0.06, z), rod([-0.2, 0.06, z], [-0.2, 0.26, z], 0.02, wood), rod([0.25, 0.06, z], [0.25, 0.26, z], 0.02, wood));
      const p = person(3, 0.8); p.position.set(-0.45, 0.02, 0); p.rotation.y = Math.PI / 2; sled.add(p); g.add(tidy(sled));
      const dogs = [[0.75, -0.2], [0.75, 0.22], [1.25, -0.18], [1.25, 0.2]].map(([x, z]) => { const d = husky(); d.position.set(x * 1.1, 0, z * 1.15); d.scale.setScalar(1.45); g.add(d); return [d, x]; });
      let dir = 1;
      return follow((t) => { if (Math.abs(m.vx || 0) > 0.05) dir = m.vx > 0 ? 1 : -1; g.rotation.y = dir > 0 ? 0 : Math.PI; for (const [d, x] of dogs) d.position.y = Math.abs(m.vx || 0) > 0.05 ? Math.abs(Math.sin(t * 11 + x * 3)) * 0.09 : 0; });
    }
    if (m.type === 'slider') { // 氷の塊を積んだそりと、押す隊員
      g.add(box(0.95, 0.12, 0.95, wood, 0, 0.14, 0));
      for (const x of [-0.4, 0.4]) g.add(box(0.08, 0.1, 1.2, steel, x, 0.05, 0));
      g.add(box(0.5, 0.4, 0.45, std('#9fe4f8', { roughness: 0.1, emissive: '#146a88', emissiveIntensity: 0.6 }), -0.16, 0.4, 0.1, 0.2), box(0.36, 0.3, 0.4, std('#c4f0ff', { roughness: 0.1, emissive: '#146a88', emissiveIntensity: 0.5 }), 0.25, 0.35, -0.18, -0.3));
      const p = person(4, 0.85); p.position.set(0, 0, -0.68); g.add(p); tidy(g);
      return follow();
    }
    if (m.type === 'bump') { g.add(lump(m.r, m.tall * 0.55, m.r, std('#f4f8ff'), 0, m.tall * 0.4, 0, m.x, 0.12), lump(m.r * 0.6, m.tall * 0.3, m.r * 0.6, std('#c4d6f4'), 0.12, m.tall * 0.85, -0.08, m.z, 0.15, 1)); tidy(g); return follow(); }
    if (m.type === 'striker') { // 気球を放つ台
      g.position.set(m.x, m.y, m.z);
      const ring = mesh(new THREE.TorusGeometry(m.r * 0.82, 0.07, 8, 40), glow('#ff9a30', 2.6), 0, 0.04, 0); ring.rotation.x = Math.PI / 2;
      const plate = cyl(m.r * 0.78, m.r * 0.78, 0.04, std('#e8a030', { emissive: '#6a2c04', emissiveIntensity: 0.8 }), 0, 0.02, 0, 32); g.add(ring, plate);
      for (const k of [0, 1]) { const a = new THREE.Group(); a.position.set(0, 0.07, 0.25 - k * 0.45); for (const x of [-1, 1]) { const b = box(0.42, 0.03, 0.12, std('#fff2c8', { emissive: '#8a6a20', emissiveIntensity: 1 }), x * 0.16, 0, 0); b.rotation.y = -x * 0.7; a.add(b); } g.add(a); }
      for (let i = 0; i < 3; i++) g.add(cyl(0.16, 0.16, 0.9, i === 1 ? red : steel, -1.35, 0.45, -0.5 + i * 0.4, 10), ball(0.1, steel, -1.35, 0.95, -0.5 + i * 0.4, 8));
      const bal = new THREE.Group(); bal.userData.keep = true;
      const skin = std('#ff7a30', { roughness: 0.3, emissive: '#8a2c08', emissiveIntensity: 0.7 });
      bal.add(oval(1.35, 1.6, 1.35, skin, 0, 0, 0, 28), cone(0.35, 0.5, skin, 0, -1.65, 0).rotateX(Math.PI), rod([0, -1.8, 0], [0, -3.1, 0], 0.02, dark), box(0.34, 0.4, 0.34, std('#f4f2ee'), 0, -3.2, 0));
      for (const a of [0, 1, 2]) { const t = mesh(new THREE.TorusGeometry(1.34, 0.035, 6, 40), std('#fff0d8'), 0, 0, 0); t.rotation.y = a * Math.PI / 3; t.scale.y = 1.19; bal.add(t); }
      tidy(bal); tidy(g); g.add(bal);
      anim.push((t, w) => { const a = w.t - m.hit, k = m.hit >= 0 && a < 6 ? a : -1; bal.position.set(-2.4 - (k > 0 ? k * 0.4 : 0), 4.2 + Math.sin(t * 1.4) * 0.18 + (k > 0 ? k * k * 0.9 + k * 1.2 : 0), -0.4); });
      return g;
    }
    return null;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.x + 0.14, z = c.z + 0.14, mat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb04a', emissiveIntensity: 0.15 });
    g.add(rod([x, c.h, z], [x, c.h + 1, z], 0.04, std('#2c2c3a')), ball(0.13, mat, x, c.h + 1.08, z, 10), box(0.46, 0.26, 0.03, std('#e8402c'), x + 0.26, c.h + 0.82, z));
    kit.anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 3 : 0.15; });
    return tidy(g);
  },
  goal(Gl, kit) {
    const g = new THREE.Group(), cx = Gl.x + Gl.w / 2, cz = Gl.z + Gl.d / 2, h = Gl.h;
    const ring = mesh(new THREE.TorusGeometry(1.25, 0.06, 8, 60), glow('#ffd070', 3), cx, h + 0.04, cz); ring.rotation.x = Math.PI / 2; g.add(ring);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(cyl(0.11, 0.13, 0.22, std('#2c2c3a'), cx + Math.cos(a) * 1.5, h + 0.11, cz + Math.sin(a) * 1.5, 8), ball(0.12, glow('#ffc060', 2.6), cx + Math.cos(a) * 1.5, h + 0.32, cz + Math.sin(a) * 1.5, 8)); }
    g.add(rod([cx - 2, h, cz - 1], [cx - 2, h + 3.2, cz - 1], 0.06, std('#8a93a8')), box(1.1, 0.7, 0.04, std('#e8402c', { emissive: '#4a0c06', emissiveIntensity: 1 }), cx - 1.42, h + 2.8, cz - 1), ball(0.2, glow('#fff0b0', 2), cx - 1.42, h + 2.8, cz - 0.96, 10));
    // 望遠鏡と、空を見る隊員
    g.add(rod([cx + 1.7, h + 0.8, cz - 1.8], [cx + 2.3, h + 1.35, cz - 2.4], 0.11, std('#d8b860', { metalness: 0.7, roughness: 0.3 })));
    for (const [dx, dz] of [[-0.3, 0], [0.3, 0], [0, -0.4]]) g.add(rod([cx + 1.7 + dx, h, cz - 1.8 + dz], [cx + 1.8, h + 0.85, cz - 1.9], 0.035, std('#7a5232')));
    for (const [dx, dz, i] of [[1.2, -2.3, 0], [-0.4, -2.6, 1], [-2.4, 0.6, 4]]) { const p = person(i, 1.05); p.position.set(cx + dx, h, cz + dz); p.rotation.y = -2.4; p.userData.keep = true; g.add(tidy(p)); kit.anim.push((t) => { p.userData.arm.rotation.z = 2.5 + Math.sin(t * 2.6 + i) * 0.4; }); }
    return tidy(g);
  },
  build(kit) {
    const { fixed, anim } = kit;
    const { halo, lamps } = scenery(kit);
    const end = finale(anim); end.position.set(-20.5, 0, -39.5); kit.group.add(end);
    // 降る雪
    const N = 1500, flake = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N), r = rng(5), P = Array.from({ length: N }, () => [r() * 18 - 9, r() * 10 - 3, r() * 18 - 9, r()]);
    flake.frustumCulled = false; flake.userData.fx = true; fixed.add(flake);
    const puffMap = canvasTex(128, (c, s) => { const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
    const puffMat = new THREE.SpriteMaterial({ map: puffMap, color: '#dfe6f8', transparent: true, opacity: 0, depthWrite: false, fog: false });
    const puffs = Array.from({ length: 16 }, () => { const o = new THREE.Sprite(puffMat); o.userData.p = [r() * 20 - 10, r() * 2.5 - 0.5, r() * 14 - 7]; o.scale.set(5 + r() * 5, 1.6 + r() * 2, 1); o.userData.fx = true; o.visible = false; fixed.add(o); return o; });
    G = { world: null, halo, lamps, end, flake, P, puffs, puffMat, storm: 0, now: null, painted: '', paintedAt: -9, pull: 0, low: 0, target: V3(0, 0, 0), dist: 1, d0: 0, mine: V3(0, 0, 0) };
    anim.push(() => {});
  },
  mood(t, w, env) {
    if (!G) return;
    G.world = w;
    const dt = Math.min(0.05, env.dt || 0.016), b = w.ball, ph = phaseOf(b), P = PHASE[ph];
    if (!G.now) G.now = { sky: P.sky.map((c) => new THREE.Color(c)), sun: new THREE.Color(P.sun), haze: new THREE.Color(P.haze), power: P.power, near: P.near, far: P.far, env: P.env, bloom: P.bloom, star: P.star, snow: P.snow };
    const n = G.now, k = Math.min(1, dt * 1.5), tmp = new THREE.Color();
    n.sky.forEach((c, i) => c.lerp(tmp.set(P.sky[i]), k)); n.sun.lerp(tmp.set(P.sun), k); n.haze.lerp(tmp.set(P.haze), k);
    for (const key of ['power', 'near', 'far', 'env', 'bloom', 'star', 'snow']) n[key] += (P[key] - n[key]) * k;
    env.sun.color.copy(n.sun); env.sun.intensity = n.power; env.sun.position.set(ph === 4 ? -30 : -20, ph === 0 || ph === 4 ? 14 : 24, ph === 2 ? 26 : 18);
    env.scene.environmentIntensity = n.env; env.bloom.strength = n.bloom; env.haze.color.copy(n.haze);
    const bg = env.scene.background?.image;
    if (bg?.getContext) {
      const key = n.sky.map((c) => c.getHexString()).join() + n.star.toFixed(1);
      if (key !== G.painted && Math.abs(t - G.paintedAt) > 0.15) { paintSky(bg.getContext('2d'), bg.width, bg.height, n.sky.map((c) => '#' + c.getHexString()), n.star); env.scene.background.needsUpdate = true; G.painted = key; G.paintedAt = t; }
    }

    // 洞くつの投光器は、近づくほど点いて、マンモスが浮かび上がる
    const cave = smooth(-6.5, -9, b.z) * (b.y < 2.2 && b.x > -18 ? 1 : 0);
    for (const L of G.lamps) L.lm.emissiveIntensity += ((cave && b.x < L.x + 8 ? 3.2 : 0.25) - L.lm.emissiveIntensity) * k;
    G.halo.opacity += ((cave ? 0.05 + 0.1 * smooth(-5, -11, b.x) : 0) - G.halo.opacity) * k;

    // 見せ場では、船は引いて、マンモスは低く寄って見上げ、締めは水平に空を見る
    let view = null, far = 1, amount = 1;
    const cam = env.camera;
    if (cam.position.distanceToSquared(G.mine) > 1e-8) G.d0 = cam.position.length();
    const wide = clamp(0.95 / (cam.aspect || 1.6), 1, 1.45);
    if (b.y > 2.6 && b.z > 17 && b.x < 10) { view = V3(1, 5.4, 22); amount = 0.55; far = 1.62; }
    else if (cave) { view = V3(-9.3 + (b.x + 10) * 0.28, 4.1, -13.2); far = 18.2 * wide / G.d0; G.kind = 'cave'; }
    else if (w.done) { view = V3(b.x, 12.8, b.z); far = 38 * wide / G.d0; G.kind = 'end'; }
    if (view) { G.target.lerp(V3(view.x - b.x, view.y - b.y, view.z - b.z).multiplyScalar(amount), Math.min(1, dt * 2.5)); G.dist += (far - G.dist) * Math.min(1, dt * 1.8); }
    else { G.target.multiplyScalar(1 - Math.min(1, dt * 1.6)); G.dist += (1 - G.dist) * Math.min(1, dt * 1.6); }
    const d = G.d0 * G.dist;
    G.low += ((view && (cave || w.done) ? 1 : 0) - G.low) * Math.min(1, dt * 0.9);
    eye.copy(camDir).lerp(G.kind === 'end' ? lowDir : caveDir, smooth(0, 1, G.low)).normalize();
    cam.position.copy(eye).multiplyScalar(d).add(G.target); cam.lookAt(G.target); G.mine.copy(cam.position);
    cam.far = Math.max(cam.far, G.d0 * 4.5, w.done ? 320 : 0); cam.updateProjectionMatrix();
    // 締めの景色は、回っても画面の奥に置いたままにする
    G.end.visible = !!w.done;
    if (w.done) G.end.rotation.y = Math.PI / 4 - turned.setFromQuaternion(G.end.parent.getWorldQuaternion(spin), 'YXZ').y;
    env.haze.near = n.near + d - 8; env.haze.far = n.far + d - 8 + (w.done ? G.low * 90 : 0);

    // 雪。吹雪では横なぐり
    const s = w.kyoku, wind = ph === 3 && s ? s.side * (2 + s.gust * 9) : 0.4, live = Math.floor(80 + 1400 * clamp(n.snow, 0, 1) ** 2), m = new THREE.Matrix4();
    const wrap = (v, lo, span) => ((((v - lo) % span) + span) % span) + lo;
    G.P.forEach((p, i) => {
      p[0] = wrap(p[0] + (wind + Math.sin(t + p[3] * 9) * 0.3) * dt, -9, 18);
      p[1] = wrap(p[1] - (ph === 2 ? 0.25 : 0.8 + p[3]) * dt, -3, 10);
      m.makeScale(ph === 3 ? 6 : 1, ph === 3 ? 0.55 : 1, ph === 3 ? 0.55 : 1).setPosition(b.x + p[0], b.y + p[1], b.z + p[2]);
      G.flake.setMatrixAt(i, m);
    });
    G.storm += ((ph === 3 ? 1 : 0) - G.storm) * k;
    G.puffMat.opacity = G.storm * (0.14 + 0.3 * (s?.gust || 0));
    for (const o of G.puffs) { const p = o.userData.p; p[0] = wrap(p[0] + wind * 0.8 * dt, -10, 20); o.position.set(b.x + p[0], b.y + p[1], b.z + p[2]); o.visible = G.puffMat.opacity > 0.01; }
    G.flake.count = live; G.flake.instanceMatrix.needsUpdate = true;
  },
};
