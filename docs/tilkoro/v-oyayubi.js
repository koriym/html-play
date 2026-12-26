// とびだす絵本、おやゆびひめ。すべて紙: 色の面に白い切り口、繊維の地、重ねた層。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const { PI, sin, cos, abs, max, min, hypot, exp, floor, sqrt, atan2 } = Math, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pop = (k) => { k = clamp(k); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color();
const YAW = PI / 4; // 正面をカメラへ向ける回転

/* ---------- 紙の材質 ---------- */
let FIBER = null;
function fiber() {
  return FIBER || (FIBER = canvasTex(256, (g, W) => { const H = W;
    const r = rng(11);
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      const x = r() * W, y = r() * H, a = r() * TAU, l = 2 + r() * 9;
      g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.75)' : 'rgba(120,105,90,.16)'; g.lineWidth = 0.5 + r();
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a + 0.6) * l / 2, y + sin(a + 0.6) * l / 2, x + cos(a) * l, y + sin(a) * l); g.stroke();
    }
  }));
}
const paperTex = () => { const t = fiber(); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const pm = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: paperTex(), side: THREE.DoubleSide, ...o });
const lit = (c, k) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(c), emissiveIntensity: k, side: THREE.DoubleSide });
let M0, GLOSS, TISSUE, FOIL;

/* ---------- 切り抜き ---------- */
const P = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
function ellipse(a, b, n = 20, cx = 0, cy = 0) { return P(Array.from({ length: n }, (_, i) => [cx + cos(i / n * TAU) * a, cy + sin(i / n * TAU) * b])); }
// 根元が原点、y に伸びる花びら・葉
function petal(len, w, tip = 0.5, n = 10) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) { const t = i / n, q = sin(PI * min(1, t * (1 - tip * 0.15))) ** 0.75 * w * (1 - t * tip * 0.4) + (t === 1 ? 0 : 0.02); R.push([q, t * len]); L.unshift([-q, t * len]); }
  return P(R.concat(L));
}
function star(r0, r1, n) { return P(Array.from({ length: n * 2 }, (_, i) => { const r = i & 1 ? r0 : r1, a = i / (n * 2) * TAU + PI / 2; return [cos(a) * r, sin(a) * r]; })); }
// 厚みのある紙 1 枚。面は col、切り口は白い芯。bend は先がそる量
function cut(shape, col, depth = 0.07, core = '#fffaf0', bend = 0) {
  let g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
  if (g.index) g = g.toNonIndexed();
  g.translate(0, 0, -depth / 2);
  const p = g.attributes.position, a = new Float32Array(p.count * 3), uv = g.attributes.uv;
  for (const grp of g.groups) { C.set(grp.materialIndex ? core : col); for (let i = grp.start; i < grp.start + grp.count; i++) a.set([C.r, C.g, C.b], i * 3); }
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.3 + p.getZ(i) * 0.1, p.getY(i) * 0.3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.clearGroups();
  if (bend) { for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bend * p.getY(i) ** 2 + bend * 0.6 * p.getX(i) ** 2); g.computeVertexNormals(); }
  return g;
}
function tint(g0, col) {
  let g = g0.index ? g0.toNonIndexed() : g0.clone(); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  C.set(col); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
class Bag {
  constructor() { this.m = new Map(); }
  add(g0, p = [0, 0, 0], r = [0, 0, 0], s = 1, m = M0 || (M0 = pm()), order = 'YXZ') {
    const g = g0.clone().applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], order)), Array.isArray(s) ? V3(...s) : V3(s, s, s)));
    if (Array.isArray(s) && s[0] * s[1] * s[2] < 0) {
      for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const x = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, x); }
    }
    (this.m.get(m) || this.m.set(m, []).get(m)).push(g); return this;
  }
  into(group, cast = true) {
    for (const [m, list] of this.m) { const o = shade(new THREE.Mesh(mergeGeometries(list), m)); o.castShadow = cast; group.add(o); }
    this.m.clear(); return group;
  }
}
const box = (w, h, d, col) => tint(new THREE.BoxGeometry(w, h, d), col);
const ball = (r, col, n = 12) => tint(new THREE.SphereGeometry(r, n, n - 4), col);
// 紙を何枚も重ねた本の見開き。上の面が y
function page(b, x, z, w, d, y, col, turn = YAW) {
  const r = rng(x * 31 + z + 100);
  for (let i = 0; i < 4; i++) {
    const k = i * 0.16, q = P([[-w / 2 - k, -d / 2 - k], [w / 2 + k, -d / 2 - k + (r() - 0.5) * 0.2], [w / 2 + k, d / 2 + k], [-w / 2 - k + (r() - 0.5) * 0.2, d / 2 + k]]);
    b.add(cut(q, i ? ['#fff6e6', '#f0e0c8', '#fff6e6'][i - 1] : col, 0.14), [x, y - 0.07 - i * 0.15, z], [-PI / 2, turn, 0]);
  }
}
// 切り紙を重ねた丘。ページの下から机まで
function hill(b, p, col, seed) {
  const r = rng(seed), depth = p.y - 0.75 + 7.8, n = max(2, Math.round(depth / 1.1)), h = depth / n;
  for (let i = 0; i < n; i++) {
    const k = 0.36 + 0.14 * i / n + (i & 1 ? 0.025 : 0), pts = [];
    for (let j = 0; j < 22; j++) { const a = j / 22 * PI * 2, c = cos(a), sn = sin(a), q = k * (0.9 + r() * 0.2) / Math.pow(c ** 4 + sn ** 4, 0.25); pts.push([c * p.w * q, sn * p.d * q]); }
    b.add(cut(P(pts), i & 1 ? col : mixc(col, '#fff8ec', 0.35), h * 0.96, mixc(col, '#fffaf0', i & 1 ? 0.2 : 0.55)), [p.x, p.y - 0.75 - (i + 0.5) * h, p.z], [-PI / 2, 0, 0]);
  }
}
const mixc = (a, b, t) => '#' + C.set(a).lerp(new THREE.Color(b), t).getHexString();
// 正面を向いて立つ切り抜き
const stand = (b, shape, col, x, y, z, s = 1, lean = 0, turn = YAW, m, bend = 0) => b.add(cut(shape, col, 0.09, '#fffaf0', bend), [x, y, z], [-lean, turn, 0], s, m);
// カメラから見て奥へ d、右へ u の位置
const far = (cx, cz, d, u) => [cx - d * 0.7071 + u * 0.7071, cz - d * 0.7071 - u * 0.7071];
// 遠くの山なみ・草むらの層
function ridge(b, cx, cz, d, y, w, h, col, seed, teeth = 0, low = 5) {
  const r = rng(seed), pts = [[-w / 2, -low]], n = 24;
  for (let i = 0; i <= n; i++) { const u = i / n * w - w / 2; pts.push([u, h * (0.55 + 0.45 * sin(i * 0.9 + seed) * sin(i * 0.37 + seed * 2) + 0.2 * r()) + (teeth && i & 1 ? teeth : 0)]); }
  pts.push([w / 2, -low]);
  const [x, z] = far(cx, cz, d, 0); b.add(cut(P(pts), col, 0.12), [x, y, z], [0, YAW, 0]);
}

/* ---------- 花 ---------- */
function tulip(b, x, y, z, s, col, open = 0.25, turn = YAW) {
  b.add(cut(P([[-0.07, 0], [0.07, 0], [0.05, 2.2], [-0.05, 2.2]]), '#5ca050', 0.1), [x, y, z], [0, turn, 0], s);
  for (const e of [-1, 1]) b.add(cut(petal(1.7, 0.3, 0.8), e < 0 ? '#6cb858' : '#88c868', 0.06, '#f0ffe0', 0.12), [x, y, z], [0, turn + e * 0.4, -e * 0.5], s);
  for (const [a, k, c] of [[0, -0.14, mixc(col, '#802020', 0.25)], [-0.42, 0.04, col], [0.42, 0.04, col], [0, 0.12, mixc(col, '#ffffff', 0.18)]])
    b.add(cut(petal(1.15, 0.4, 0.55), c, 0.05, '#fff8ee', 0.14 * (k < 0 ? -1 : 1)), [x + sin(turn) * k * s, y + 2.1 * s, z + cos(turn) * k * s], [0, turn, a * (open * 2)], s);
}
function daisy(b, x, y, z, s, col, heart, tilt = 0.9, n = 10, turn = YAW) {
  for (let i = 0; i < n; i++) b.add(cut(petal(1, 0.24, 0.3), i & 1 ? col : mixc(col, '#ffffff', 0.3), 0.04, '#fffaf0', 0.1), [x, y, z], [-tilt, turn, i * TAU / n], s);
  b.add(cut(ellipse(0.32, 0.32, 14), heart, 0.12), [x, y, z], [-tilt, turn, 0], s);
}
// 顔: 原点が中心、+z が正面
function face(b, x, y, z, s, turn, o = {}) {
  const g = new Bag(), skin = o.skin || '#ffe2cc', hair = o.hair || '#c07830';
  g.add(cut(ellipse(1.12, 1.14, 28), hair, 0.1), [0, 0.1, -0.16]);
  if (o.long !== false) for (const e of [-1, 1]) g.add(cut(petal(1.9, 0.42, 0.45), hair, 0.08, '#fff0d8', 0.06), [e * 0.72, 0.25, -0.22], [0, 0, PI - e * 0.22]);
  g.add(cut(ellipse(0.92, 0.9, 30), skin, 0.16), [0, 0, 0]);
  for (const e of [-1, 1]) {
    if (o.closed) g.add(cut(P([[-0.17, 0], [0, -0.09], [0.17, 0], [0, -0.04]]), '#4a2c28', 0.03), [e * 0.36, -0.02, 0.1]);
    else { g.add(cut(ellipse(0.13, 0.17, 16), '#3a2430', 0.04), [e * 0.34, -0.03, 0.1]); g.add(cut(ellipse(0.045, 0.055, 8), '#ffffff', 0.02), [e * 0.34 + 0.05, 0.04, 0.14]); }
    g.add(cut(P([[-0.17, 0], [0, 0.07], [0.17, 0], [0, 0.03]]), mixc(hair, '#502010', 0.4), 0.02), [e * 0.36, 0.25, 0.1], [0, 0, -e * 0.1]);
    g.add(cut(ellipse(0.17, 0.1, 14), '#ff9c96', 0.02), [e * 0.54, -0.3, 0.095]);
  }
  g.add(cut(P([[-0.19, 0], [0, -0.04], [0.19, 0], [0.1, -0.12], [0, -0.15], [-0.1, -0.12]]), '#c84858', 0.03), [0, -0.38, 0.1]);
  // 前髪
  for (let i = -2; i <= 2; i++) g.add(cut(petal(0.62, 0.27, 0.6), i & 1 ? mixc(hair, '#ffd080', 0.18) : hair, 0.05, '#fff0d8', -0.1), [i * 0.3, 0.92 - abs(i) * 0.08, 0.12 + (i & 1) * 0.02], [0, 0, PI + i * 0.32]);
  if (o.crown) for (let i = 0; i < 5; i++) daisy(g, (i - 2) * 0.36, 1.02 - abs(i - 2) * 0.1, 0.16, 0.2, ['#ffffff', '#ff9cb8', '#ffe070'][i % 3], '#f0a020', 0, 7, 0);
  const tmp = new THREE.Group(); g.into(tmp);
  for (const m of tmp.children.slice()) b.add(m.geometry, [x, y, z], [0, turn, 0], s, m.material);
}
// 紙の小さな人。足もとが原点
function person(s, dress, hair, crown) {
  const o = new THREE.Group(), b = new Bag();
  b.add(cut(P([[-0.75, 0], [-0.4, 0.95], [-0.2, 1.25], [0.2, 1.25], [0.4, 0.95], [0.75, 0]]), dress, 0.12), [0, 0, 0]);
  for (const e of [-1, 1]) b.add(cut(petal(0.95, 0.15, 0.5), '#ffe2cc', 0.06), [e * 0.25, 1.1, 0.1], [0, 0, e * 2.3]);
  face(b, 0, 1.85, 0.05, 0.68, 0, { hair, crown, long: false });
  b.into(o); o.scale.setScalar(s); return o;
}

/* ---------- 台（しかけ） ---------- */
function carrier(m, { anim }) {
  const o = new THREE.Group(), walls = {}, DIR = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  const rim = { tulip: '#e8485c', lily: '#ff9ab8', butterfly: '#ffb428', swallow: '#3c68b8' }[m.skin];
  for (const k in DIR) {
    const [x, z] = DIR[k], w = new THREE.Group(), q = new Bag();
    for (let i = -1; i <= 1; i++) q.add(cut(m.skin === 'swallow' ? petal(0.46, 0.5, 0.95) : petal(0.62, 0.3, 0.4), i ? rim : mixc(rim, '#ffffff', 0.3), 0.05, '#fffaf0', 0.2), [x * 0.95 + (z ? i * 0.56 : 0), -0.05, z * 0.95 + (x ? i * 0.56 : 0)], [0, atan2(x, z), 0]);
    q.into(w); o.add(w); walls[k] = w;
  }
  const b = new Bag();
  b.add(cut(ellipse(1.2, 1.2, 24), { tulip: '#ffd048', lily: '#70b858', butterfly: '#7848b0', swallow: '#28407c' }[m.skin], 0.14), [0, -0.07, 0], [-PI / 2, 0, 0]);
  let extra = null;
  if (m.skin === 'tulip') {
    // 開くチューリップの花びら
    const cups = [];
    for (let i = 0; i < 9; i++) {
      const hinge = new THREE.Group(), inner = new THREE.Group(), q = new Bag(), a = i * TAU / 9;
      q.add(cut(petal(1.9, 0.62, 0.55), ['#e83850', '#ff5868', '#f04460'][i % 3], 0.06, '#fff4ee', 0.1), [0, 0, 0]); q.into(inner);
      hinge.rotation.y = a; inner.position.z = 0.95; inner.position.y = -0.2; hinge.add(inner); o.add(hinge); cups.push([inner, a]);
    }
    const stem = new THREE.Group();
    for (let i = 0; i < 12; i++) { const q = new Bag(); q.add(cut(P([[-0.55, 0], [0.55, 0], [0.55, 0.62], [-0.55, 0.62]]), i & 1 ? '#66b054' : '#4c9444', 0.06), [0, 0, (i & 1 ? 0.14 : -0.14)], [i & 1 ? -0.55 : 0.55, 0, 0]); const g = new THREE.Group(); q.into(g); stem.add(g); }
    stem.rotation.y = YAW; o.add(stem);
    anim.push(() => {
      const open = S(0.55, 1, m.s), h = max(1.2, m.py - m.a[1] + 0.5);
      for (const [p, a] of cups) { const front = max(0, cos(a - YAW)); p.rotation.x = lerp(lerp(0.12, 0.95, open), 1.7, front); }
      stem.children.forEach((c, i) => { c.position.y = -0.2 - (i + 1) * h / 12; c.scale.y = h / 12 / 0.52; });
    });
  }
  if (m.skin === 'butterfly') {
    extra = new THREE.Group(); const wings = [];
    for (const e of [-1, 1]) {
      const wing = new THREE.Group(), q = new Bag();
      const up = P([[0, 0.1], [1.2, 1.7], [2.9, 2.5], [3.9, 2], [3.7, 0.8], [2.6, 0.15], [1, -0.05]]), dn = P([[0, -0.05], [1.3, -0.2], [2.5, -0.8], [2.6, -1.9], [1.9, -2.3], [0.9, -1.6]]);
      const lay = (shape, col, k, y) => q.add(cut(shape, col, 0.05), [0, y, 0], [PI / 2, 0, 0], [e * k, k, 1]);
      lay(up, '#8858c0', 1, 0); lay(up, '#ff9c20', 0.86, 0.04); lay(up, '#ffd048', 0.56, 0.08); lay(dn, '#8858c0', 1, -0.02); lay(dn, '#ff6888', 0.82, 0.02); lay(dn, '#ffc0d0', 0.5, 0.06);
      for (const [x, z, r] of [[2.9, 1.8, 0.28], [2.2, 1.95, 0.16], [3.2, 1.1, 0.14], [1.9, -1.4, 0.24]]) q.add(cut(ellipse(r, r, 12), '#fff8e8', 0.04), [e * x * 0.86, 0.13, z * 0.86], [PI / 2, 0, 0]);
      q.into(wing); wing.position.x = e * 0.55; extra.add(wing); wings.push([wing, e]);
    }
    const q = new Bag();
    q.add(cut(petal(1.9, 0.3, 0.3), '#4c3478', 0.2), [0, -0.3, 1], [-PI / 2, 0, 0]);
    for (const e of [-1, 1]) { q.add(box(0.05, 1.3, 0.05, '#3c2868'), [e * 0.35, 0.3, -1.55], [-0.7, 0, -e * 0.4]); q.add(ball(0.13, '#ffd048'), [e * 0.6, 0.75, -1.95]); }
    q.into(extra); extra.position.y = -0.2; extra.rotation.y = 0.55; o.add(extra);
    // 引っぱるつまみ。乗ると根元が引き出され、つばさが開く
    const tab = new THREE.Group(), t = new Bag();
    t.add(cut(P([[-0.34, 0], [0.34, 0], [0.34, 2.2], [0.62, 2.2], [0, 2.9], [-0.62, 2.2], [-0.34, 2.2]]), '#ff5470', 0.08), [0, 0, 0], [PI / 2, -0.0, 0]);
    for (let i = 0; i < 3; i++) t.add(cut(P([[-0.22, 0.2], [0, 0.42], [0.22, 0.2], [0, 0.3]]), '#fff8e8', 0.02), [0, 0.07, 0.4 + i * 0.5], [PI / 2, 0, 0]);
    t.into(tab); anim.push(() => { const k = max(S(0, 0.12, m.s), 0); tab.position.set(m.a[0] + 1.9 + k * 0.9, m.a[1] - 0.06, m.a[2] + 0.2); tab.rotation.y = PI / 2; });
    o.userData.loose = tab;
    anim.push((t2) => { const open = S(0, 0.15, m.s) - S(0.9, 1, m.s) * 0.5; for (const [w, e] of wings) { w.rotation.z = e * lerp(1.25, 0.12 + 0.42 * sin(t2 * 7), open); w.scale.setScalar(lerp(0.6, 1, open)); } });
  }
  if (m.skin === 'swallow') {
    extra = new THREE.Group(); const wings = [], navy = '#1e3470', q = new Bag();
    q.add(cut(ellipse(1.15, 2.1, 30), navy, 0.3), [0, -0.3, 0], [PI / 2, 0, 0]);
    q.add(cut(ellipse(0.9, 1.6, 24), '#fff4e4', 0.1), [0, -0.52, -0.2], [PI / 2, 0, 0]);
    // 頭。眠りから目をさます
    q.add(ball(0.72, navy, 16), [0, -0.1, -2.05], [0, 0, 0], [1, 0.9, 1]);
    q.add(cut(P([[-0.26, 0], [0.26, 0], [0, 0.6]]), '#e8a838', 0.12), [0, -0.12, -2.65], [-PI / 2, 0, 0]);
    q.add(cut(ellipse(0.42, 0.26, 16), '#e8544c', 0.06), [0, -0.5, -2.45], [PI / 2 - 0.5, 0, 0]);
    for (const e of [-1, 1]) q.add(cut(petal(2.9, 0.34, 0.85), navy, 0.08), [e * 0.35, -0.3, 1.5], [PI / 2, e * 0.3, 0]);
    q.into(extra);
    const eyes = new THREE.Group(), shut = new THREE.Group();
    for (const e of [-1, 1]) {
      const a = new Bag(); a.add(ball(0.15, '#ffffff'), [0, 0, 0]); a.add(ball(0.09, '#10101c'), [e * 0.07, 0.02, -0.06]); const g = new THREE.Group(); a.into(g); g.position.set(e * 0.55, 0.12, -2.4); eyes.add(g);
      const c = new Bag(); c.add(cut(P([[-0.18, 0], [0, -0.1], [0.18, 0], [0, -0.05]]), '#fff4e4', 0.05), [0, 0, 0], [0, e * PI / 2, 0]); const h = new THREE.Group(); c.into(h); h.position.set(e * 0.73, 0.1, -2.2); shut.add(h);
    }
    extra.add(eyes, shut);
    for (const e of [-1, 1]) {
      const wing = new THREE.Group(), w = new Bag();
      const sh = P([[0, -0.9], [1.6, -1.35], [3.4, -1.15], [5.2, 0], [6.4, 1.6], [4.6, 1], [4, 1.55], [3.2, 0.95], [2.5, 1.55], [1.8, 1], [0.9, 1.5], [0, 0.9]]);
      w.add(cut(sh, navy, 0.08), [0, 0, 0], [PI / 2, 0, 0], [e, 1, 1]);
      w.add(cut(sh, '#3860b0', 0.05), [e * 0.15, 0.07, -0.1], [PI / 2, 0, 0], [e * 0.72, 0.66, 1]);
      w.add(cut(sh, '#78a8e8', 0.04), [e * 0.2, 0.12, -0.2], [PI / 2, 0, 0], [e * 0.42, 0.36, 1]);
      w.into(wing); wing.position.set(e * 0.8, -0.25, -0.1); extra.add(wing); wings.push([wing, e]);
    }
    o.add(extra);
    anim.push((t2, world) => {
      const awake = m.going || m.s > 0 || hypot(world.ball.x - m.px, world.ball.z - m.pz) < 6;
      eyes.visible = !!awake; shut.visible = !awake;
      const fly = S(0, 0.08, m.s) * S(1, 0.92, m.s);
      for (const [w, e] of wings) w.rotation.z = e * lerp(-0.12, 0.08 + 0.34 * sin(t2 * 4.2), fly);
      // 進む向きへ頭を向ける
      if (m.going && m.route) {
        const k = m.s * m.s * (3 - 2 * m.s), a = m.route(max(0, k - 0.04)), c = m.route(min(1, k + 0.06)), dx = c[0] - a[0], dz = c[2] - a[2];
        extra.rotation.set(clamp(atan2(c[1] - a[1], hypot(dx, dz)), -0.4, 0.4) * 0.5, atan2(-dx, -dz), 0, 'YXZ');
      } else extra.rotation.set(0, m.s ? 0.4 : 0.25, 0);
    });
  }
  if (m.skin === 'lily') {
    const q = new Bag(); daisy(q, -1.35, 0, 0.9, 0.55, '#ff90b8', '#ffd040', PI / 2, 12, 0); daisy(q, -1.35, 0.12, 0.9, 0.34, '#ffd8e8', '#ffd040', PI / 2 - 0.5, 8, 0); q.into(o);
  }
  b.into(o);
  anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].visible = !m.open.includes(k); });
  const root = new THREE.Group(); root.add(o); if (o.userData.loose) root.add(o.userData.loose);
  return root;
}
function doorPost(m, { anim }) {
  const o = new THREE.Group();
  if (m.z === -19.5) {
    const b = new Bag(), arch = P([[-2.05, 0], [2.05, 0], [2.05, 1.5], [1.4, 2.1], [0, 2.4], [-1.4, 2.1], [-2.05, 1.5]]);
    b.add(cut(arch, '#a86838', 0.2), [0, 0, 0], [0, PI / 2, 0]);
    for (let i = -3; i <= 3; i++) b.add(box(0.06, 1.8, 0.04, '#7c4824'), [0.14, 0.95, i * 0.52]);
    b.add(cut(ellipse(0.42, 0.42, 18), '#ffd890', 0.06), [0.14, 1.45, 0], [0, PI / 2, 0]);
    b.add(box(0.08, 0.84, 0.07, '#7c4824'), [0.18, 1.45, 0]); b.add(box(0.08, 0.07, 0.84, '#7c4824'), [0.18, 1.45, 0]);
    b.add(ball(0.13, '#e8b040'), [0.22, 0.8, -1.3]);
    b.into(o);
  }
  anim.push(() => o.position.set(m.px, m.py, -18));
  return o;
}
function bud(m, { anim }) {
  const o = new THREE.Group(), shell = [], b = new Bag();
  b.add(cut(P([[-0.08, 0], [0.08, 0], [0.05, 0.35], [-0.05, 0.35]]), '#5ca050', 0.1), [0, 0, 0], [0, YAW, 0]); b.into(o);
  for (let i = 0; i < 5; i++) { const h = new THREE.Group(), q = new Bag(), p = new THREE.Group(); q.add(cut(petal(0.7, 0.28, 0.5), i & 1 ? '#ff7890' : '#ff98a8', 0.05, '#fff4ee', 0.3), [0, 0, 0]); q.into(p); p.position.set(0, 0.25, 0.12); h.rotation.y = i * TAU / 5; h.add(p); o.add(h); shell.push(p); }
  // 中で眠っていたてんとう虫
  const bug = new THREE.Group(), q = new Bag();
  q.add(ball(0.24, '#e83830'), [0, 0, 0], [0, 0, 0], [1, 0.75, 1]); q.add(ball(0.13, '#282028'), [0, 0, 0.22]); for (const [x, z] of [[-0.11, 0], [0.11, -0.05], [0, -0.13]]) q.add(ball(0.055, '#282028', 8), [x, 0.16, z]); q.into(bug); bug.visible = false; o.add(bug);
  let opened = -1;
  anim.push((t) => {
    o.position.set(m.px ?? m.x, m.y, m.pz ?? m.z);
    if (m.hit > 0 && opened < 0) opened = t; if (m.hit < 0 || m.hit === undefined) opened = -1;
    const k = opened < 0 ? 0 : S(0, 0.5, t - opened);
    for (const p of shell) p.rotation.x = lerp(-0.12, 1.2, k);
    bug.visible = k > 0.1; bug.position.y = 0.4 + k * 0.25 + (k ? abs(sin(t * 5)) * 0.06 : 0); bug.rotation.y = YAW + sin(t * 2) * 0.3;
  });
  return o;
}

/* ---------- 見開きごとの景色 ---------- */
const PAGE = [
  { x: 25, z: 40, w: 16, d: 14, y: -0.35, col: '#f8e4cc' },
  { x: 17, z: 20, w: 17, d: 14, y: 0.15, col: '#4890c8' },
  { x: 1, z: 6, w: 15, d: 13, y: 0.4, col: '#e8b848' },
  { x: -19, z: -18, w: 22, d: 12, y: 4.1, col: '#e8e4ee' },
  { x: -37, z: -52, w: 17, d: 18, y: 13.4, col: '#ffd8c4' },
];
function books(g) {
  const b = new Bag();
  PAGE.forEach((p, i) => {
    page(b, p.x, p.z, p.w, p.d, p.y - 0.12, p.col);
    hill(b, p, ['#d8a878', '#4c90c0', '#c88430', '#a8a0c8', '#e88c80'][i], 70 + i);
  });
  b.into(g);
  const d = new Bag(), r = rng(61), wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, map: paperTex() });
  d.add(box(150, 0.4, 170, '#f4f0ea'), [-6, -8, -6], [0, 0, 0], 1, wood);
  for (let i = 0; i < 24; i++) d.add(box(150, 0.03, 0.12, '#d8d0c4'), [-6, -7.78, -88 + i * 7], [0, 0, 0], 1, wood);
  // 切り紙のくず
  for (let i = 0; i < 260; i++) d.add(cut(i % 3 ? star(0.3, 0.8, 3 + (i % 4)) : ellipse(0.5, 0.3, 8), ['#ff8898', '#ffd058', '#78c0e8', '#a8d870', '#fff8ec'][i % 5], 0.06), [-55 + r() * 95, -7.74 + i * 0.0002, -75 + r() * 140], [-PI / 2, r() * 6, 0], 0.5 + r(), wood);
  d.into(g, false); SELF.wood = wood;
}

function morning(g, anim) {
  const b = new Bag(), r = rng(5);
  // 朝日の輪
  const [sx, sz] = far(25, 40, 12, 3);
  for (const [k, c] of [[4.2, '#ffd8b0'], [3.2, '#ffc088'], [2.2, '#ffe8a8']]) b.add(cut(ellipse(k, k, 40), c, 0.1), [sx + (4.2 - k) * 0.08, 2.4, sz + (4.2 - k) * 0.08], [0, YAW, 0]);
  ridge(b, 25, 40, 11, -0.4, 22, 2.6, '#f8b8a0', 2, 0, 1.5);
  ridge(b, 25, 40, 9.2, -0.4, 19, 1.3, '#a8d088', 7, 0.45, 1);
  // 大きなチューリップは奥と左右に
  for (const [d, u, s, c, o] of [[7.5, -6, 1.7, '#e83850', 0.18], [8, -2.6, 1.2, '#ffb030', 0.3], [7.6, 1.2, 1.5, '#ff6880', 0.22], [6.8, 4.8, 1.15, '#e83850', 0.35], [7.8, 7.4, 1.5, '#ffd040', 0.2], [2.5, -8.2, 1.4, '#ff6880', 0.2], [1.4, 8, 1, '#ffb030', 0.25], [-3.6, -7.8, 0.75, '#ffd040', 0.4], [-4.8, 7.2, 0.6, '#e83850', 0.3]]) {
    const [x, z] = far(26, 43, d, u); tulip(b, x, -0.35, z, s, c, o);
  }
  for (let i = 0; i < 70; i++) { const [x, z] = far(26, 43, r() * 12 - 5, (r() < 0.5 ? -1 : 1) * (5.6 + r() * 4)); stand(b, petal(0.5 + r() * 0.6, 0.11, 0.9), r() < 0.5 ? '#88c860' : '#b0d878', x, -0.35, z, 1, 0, YAW + r() - 0.5); }
  // 床の切り紙模様
  for (let i = 0; i < 26; i++) { const x = 22.5 + r() * 7, z = 40.5 + r() * 7; daisy(b, x, 0.03 + i * 0.0004, z, 0.14 + r() * 0.16, ['#ffffff', '#ff98a8', '#ffc848'][i % 3], '#f09020', PI / 2, 7, r() * 6); }
  b.into(g);
  // 赤い薄紙。向こうの光が透ける
  const t = new Bag();
  for (const [d, u, w, h, c] of [[8.6, -4.4, 3.4, 6, '#ff5868'], [8.9, 3.4, 4, 7, '#ff8858']]) { const [x, z] = far(26, 43, d, u); t.add(cut(petal(h, w / 2, 0.45), c, 0.02), [x, -0.3, z], [0, YAW, u * 0.04], 1, TISSUE); }
  t.into(g, false);
}

function stream(g, anim) {
  const b = new Bag(), r = rng(9), CX = 13.5, CZ = 20.6;
  // 和紙を重ねた流れ: 波形の帯を何段も
  const wave = (w, h, k, ph) => { const pts = [], n = 40; for (let i = 0; i <= n; i++) pts.push([i / n * w - w / 2, sin(i / n * k * TAU + ph) * 0.3 + h / 2]); for (let i = n; i >= 0; i--) pts.push([i / n * w - w / 2, sin(i / n * k * TAU + ph + 0.9) * 0.3 - h / 2]); return P(pts); };
  const [cx, cz] = [16, 19];
  for (let i = 0; i < 10; i++) { const [x, z] = far(cx, cz, 5.6 - i * 1.25, (i & 1 ? 0.7 : -0.7)); b.add(cut(wave(15, 0.95, 3, i * 1.7), ['#2868b0', '#3c88c8', '#60a8d8', '#88c8e8'][i % 4], 0.05, '#e8f8ff'), [x, 0.2 + i * 0.012, z], [-PI / 2, YAW, 0]); }
  b.into(g);
  const silver = new Bag(), flows = [];
  for (let i = 0; i < 7; i++) { const [x, z] = far(cx, cz, 5 - i * 1.6, sin(i * 2.6) * 4); const q = new Bag(), o = new THREE.Group(); q.add(cut(wave(3.6 + r() * 2, 0.14, 2, i), '#e8f4ff', 0.02), [0, 0, 0], [-PI / 2, YAW, 0], 1, FOIL); q.into(o); o.position.set(x, 0.37, z); g.add(o); flows.push([o, x, z, i]); }
  anim.push((t) => { for (const [o, x, z, i] of flows) { const u = sin(t * 0.5 + i) * 1.2; o.position.set(x + u * 0.7, 0.37, z - u * 0.7); } });
  // 大きなまわる葉（円ばん）
  const disc = new THREE.Group(), q = new Bag(), R = 3.3;
  const leaf = P(Array.from({ length: 56 }, (_, i) => { const a = i / 56 * TAU, gap = abs(a - PI) < 0.2 ? 0.25 + abs(a - PI) * 3.7 : 1; return [cos(a) * R * min(1, gap), sin(a) * R * min(1, gap)]; }));
  q.add(cut(leaf, '#2c7c40', 0.14), [0, 0, 0], [-PI / 2, 0, 0]); q.add(cut(leaf, '#58a850', 0.06), [0, 0.09, 0], [-PI / 2, 0, 0], 0.9);
  // 葉脈のおし型
  for (let i = 0; i < 13; i++) { const a = i * TAU / 13 + 0.12; q.add(cut(P([[-0.07, 0], [0.07, 0], [0.012, R * 0.82], [-0.012, R * 0.82]]), i & 1 ? '#b8e088' : '#98d070', 0.03), [0, 0.135, 0], [-PI / 2, a, 0]); }
  q.add(cut(ellipse(0.4, 0.4, 16), '#b8e088', 0.04), [0, 0.15, 0], [-PI / 2, 0, 0]);
  q.into(disc); disc.position.set(CX, 0.55, CZ); g.add(disc);
  anim.push((t, w) => { const m = w.movers.find((k) => k.skin === 'lily'); if (m) disc.rotation.y = -atan2(m.pz - CZ, m.px - CX); });
  const c = new Bag();
  // 小さな葉と花
  for (const [d, u, s] of [[5.2, -6, 1.3], [-1, -7.2, 1], [-4.2, 3, 0.8], [3, 6.4, 1.2], [6.5, 1.5, 0.8]]) { const [x, z] = far(cx, cz, d, u); c.add(cut(leaf, '#388c48', 0.1), [x, 0.45, z], [-PI / 2, r() * 6, 0], s * 0.34); daisy(c, x, 0.6, z, s * 0.75, '#ffb0d0', '#ffd848', PI / 2 - 0.25, 11); daisy(c, x, 0.85, z, s * 0.45, '#fff0f8', '#ffd848', 0.8, 8); }
  // 奥の葦と遠い岸
  ridge(c, cx, cz, 10, 0, 22, 2.4, '#a8d8d0', 4, 0, 1); ridge(c, cx, cz, 8.4, 0, 20, 1, '#68b098', 9, 0.3, 0.6);
  for (let i = 0; i < 46; i++) { const [x, z] = far(cx, cz, 6.8 + r() * 1.4, r() * 19 - 9.5); stand(c, petal(1.6 + r() * 2.4, 0.13, 0.9), ['#4c9860', '#70b868', '#a0c870'][i % 3], x, 0.2, z, 1, 0, YAW + r() * 0.6 - 0.3, undefined, 0.02); if (i % 5 === 0) c.add(cut(ellipse(0.17, 0.55, 14), '#a06830', 0.18), [x + 0.3, 3, z + 0.3], [0, YAW, 0]); }
  c.into(g);
  // 銀の流れから顔を出す紙の魚
  const fish = new THREE.Group(), f = new Bag();
  f.add(cut(ellipse(0.75, 0.45, 20), '#ff8848', 0.12), [0, 0, 0]); f.add(cut(P([[-0.6, 0], [-1.25, 0.5], [-1.05, 0], [-1.25, -0.5]]), '#ffb060', 0.08), [0, 0, 0]); f.add(cut(ellipse(0.13, 0.13, 10), '#ffffff', 0.05), [0.36, 0.1, 0.09]); f.add(cut(ellipse(0.065, 0.065, 8), '#181820', 0.04), [0.39, 0.1, 0.13]);
  for (let i = 0; i < 3; i++) f.add(cut(P([[0, -0.22], [0.14, 0], [0, 0.22], [0.06, 0]]), '#ffd8a8', 0.02), [-0.28 + i * 0.22, -0.02, 0.09]);
  f.into(fish); g.add(fish);
  anim.push((t) => { const k = (t * 0.33) % 1, up = k < 0.42 ? sin(k / 0.42 * PI) : -1; fish.visible = up > 0; const [x, z] = [19.5, 14.5]; fish.position.set(x + k * 2, 0.2 + up * 2, z - k * 1.2); fish.rotation.set(0, YAW, (0.21 - k) * 4, 'YXZ'); });
}

// 蝶の通り道 (-1,0)->(-10,-14) からの距離
const offPath = (x, z) => { const k = clamp(((x + 1) * -9 + z * -14) / 277); return hypot(x + 1 + 9 * k, z + 14 * k) > 4.2; };
function meadow(g, anim) {
  const b = new Bag(), r = rng(13), cx = 1, cz = 6;
  ridge(b, cx, cz, 11, 0.3, 22, 2.4, '#f0c060', 3, 0, 1.2); ridge(b, cx, cz, 9, 0.3, 19, 1.4, '#e08848', 12, 0.5, 1);
  // 人の背より高い切り紙の草花
  for (let i = 0; i < 90; i++) {
    const [x, z] = far(cx, cz, i < 60 ? 5 + r() * 4 : r() * 9 - 4.5, i < 60 ? r() * 18 - 9 : (i & 1 ? 1 : -1) * (6 + r() * 2.5));
    if (offPath(x, z)) stand(b, petal(2 + r() * 3.6, 0.16 + r() * 0.14, 0.9), ['#88a838', '#c8a030', '#607c30', '#d87838'][i % 4], x, 0.35, z, 1, 0, YAW + r() - 0.5, undefined, (r() - 0.5) * 0.08);
  }
  for (const [d, u, h, s, c, c2] of [[7, -6, 5.2, 2, '#e85848', '#583018'], [6.4, -1.5, 3.6, 1.4, '#fff4e0', '#f0a020'], [7.4, 2.8, 6, 2.2, '#f8a020', '#683818'], [5.5, 6.4, 3.8, 1.5, '#b868c8', '#ffd040'], [1.6, -8, 3, 1.3, '#f8a020', '#683818'], [0, 7.6, 2.4, 1, '#e85848', '#583018'], [-3.6, -7, 1.6, 0.8, '#fff4e0', '#f0a020']]) {
    const [x, z] = far(cx, cz, d, u);
    if (!offPath(x, z)) continue;
    stand(b, P([[-0.09, 0], [0.09, 0], [0.06, h], [-0.06, h]]), '#687c30', x, 0.3, z);
    for (const e of [-1, 1]) b.add(cut(petal(1.4, 0.38, 0.8), '#88a838', 0.05, '#f8ffe0', 0.15), [x, 0.3 + h * 0.4, z], [0, YAW, e * 1.15]);
    daisy(b, x + 0.1, 0.3 + h, z + 0.1, s, c, c2, 0.3, 13);
  }
  for (let i = 0; i < 40; i++) { const x = -4 + r() * 12, z = 1 + r() * 10; b.add(cut(petal(0.5, 0.2, 0.8), ['#e87830', '#f8c040', '#c85838'][i % 3], 0.03), [x, 0.43 + i * 0.001, z], [-PI / 2, r() * 6, 0]); }
  b.into(g);
  // 紙のバイオリンをひくきりぎりす
  const hop = new THREE.Group(), q = new Bag(), [hx, hz] = far(cx, cz, -0.5, -5.4);
  q.add(cut(ellipse(0.35, 0.7, 18), '#78b840', 0.2), [0, 0.95, 0], [0, 0, 0.35]); q.add(ball(0.36, '#90d050'), [-0.3, 1.8, 0.05]);
  for (const e of [-1, 1]) { q.add(ball(0.11, '#ffffff'), [-0.3 + e * 0.17, 1.92, 0.33]); q.add(ball(0.06, '#202018', 8), [-0.3 + e * 0.17, 1.92, 0.43]); q.add(box(0.05, 1, 0.05, '#587c28'), [-0.3 + e * 0.35, 2.4, 0], [0, 0, -e * 0.55]); }
  q.add(cut(P([[0, 0], [0.7, 0.9], [0.9, 0.8], [0.35, -0.2], [0.55, -0.8], [0.4, -0.85], [0.1, -0.2]]), '#68a030', 0.1), [0.25, 0.9, 0.2]);
  q.add(cut(ellipse(0.22, 0.38, 16), '#c87830', 0.14), [0.05, 1.25, 0.3], [0, 0, -0.9]); q.add(box(0.5, 0.07, 0.06, '#603818'), [0.42, 1.52, 0.34], [0, 0, 0.66]);
  q.into(hop); hop.position.set(hx, 0.4, hz); hop.rotation.y = YAW; g.add(hop);
  const bow = new THREE.Group(), s = new Bag(); s.add(box(1.1, 0.04, 0.04, '#fff4d0'), [0, 0, 0]); s.into(bow); bow.position.set(0.1, 1.2, 0.45); hop.add(bow);
  anim.push((t) => { bow.position.x = 0.1 + sin(t * 6) * 0.2; bow.rotation.z = -0.9 + sin(t * 3) * 0.1; hop.scale.y = 1 + 0.04 * abs(sin(t * 3)); });
}

function snowflake(b, x, y, z, s, turn = 0, tilt = 0) {
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3;
    b.add(cut(P([[-0.06, 0], [0.06, 0], [0.05, 0.45], [0.26, 0.62], [0.2, 0.7], [0.05, 0.6], [0.05, 1], [-0.05, 1], [-0.05, 0.6], [-0.2, 0.7], [-0.26, 0.62], [-0.05, 0.45]]), '#ffffff', 0.025, '#e0e8f8'), [x, y, z], [tilt, turn, a], s);
  }
  b.add(cut(ellipse(0.2, 0.2, 6), '#ffffff', 0.04, '#e0e8f8'), [x, y, z], [tilt, turn, 0], s);
}

function winter(g, anim) {
  const b = new Bag(), r = rng(17);
  // 茶色い包み紙の野と、白いレースの雪
  ridge(b, -12, -20, 8, 4.2, 16, 3, '#b8946c', 5, 0, 1); ridge(b, -12, -20, 7, 4.2, 14, 1.4, '#e8e0d4', 15, 0.25, 0.6);
  // 文字のない古紙の木
  for (const [d, u, h] of [[6, -3.5, 4.4], [6.4, 2.8, 3.4], [3.5, 6, 2.8], [6.6, 5.8, 4]]) {
    const [x, z] = far(-12, -19, d, u);
    stand(b, P([[-0.22, 0], [0.22, 0], [0.1, h * 0.55], [0.75, h * 0.82], [0.66, h * 0.88], [0.08, h * 0.68], [0.05, h], [-0.05, h], [-0.1, h * 0.6], [-0.7, h * 0.76], [-0.74, h * 0.68], [-0.13, h * 0.42]]), '#6c5440', x, 4.2, z);
    for (let i = 0; i < 5; i++) stand(b, petal(0.45, 0.19, 0.7), r() < 0.5 ? '#d07830' : '#a85828', x + r() - 0.5, 4.2 + h * (0.55 + r() * 0.45), z - r() + 0.5, 1, 0, YAW + r() - 0.5);
  }
  for (let i = 0; i < 26; i++) { const x = -14 + r() * 8, z = -21 + r() * 6; snowflake(b, x, 6.03 + i * 0.001, z, 0.2 + r() * 0.3, r() * 6, -PI / 2); }
  // 野ねずみの家: 断面の壁
  const wall = P([[-6, -1], [6, -1], [6, 3.4], [4, 4.8], [0, 5.6], [-4, 4.8], [-6, 3.4]]), win = (u, v, s) => { const h = new THREE.Path(); h.absellipse(u, v, s, s, 0, TAU, true); wall.holes.push(h); };
  win(-3.4, 2.8, 0.8); win(3.6, 3, 0.65);
  const [hx, hz] = far(-24, -18, 5.4, 0);
  b.add(cut(wall, '#8c5c3c', 0.3), [hx, 4.6, hz], [0, YAW, 0]);
  const at = (d, u) => far(-24, -18, d, u);
  const put = (shape, col, d, u, y, depth = 0.08) => { const [x, z] = at(d, u); b.add(cut(shape, col, depth), [x, y, z], [0, YAW, 0]); };
  // 家の上の雪をかぶった土の断面
  put(P([[-6.6, 0], [6.6, 0], [6.6, 1], [5, 2], [3, 2.3], [1, 3], [-2, 2.6], [-4.5, 2], [-6.6, 1.1]]), '#f0ece8', 5.9, 0, 8);
  put(P([[-6.4, 0], [6.4, 0], [4.4, 1.2], [1, 1.9], [-2, 1.6], [-4.5, 1]]), '#6c4c34', 5.6, 0, 8);
  // 台所: 棚、つぼ、なべ
  for (const [u, y] of [[-1.6, 7.2], [1.7, 7.6]]) { put(P([[-1.1, 0], [1.1, 0], [1.1, 0.14], [-1.1, 0.14]]), '#c89058', 5.1, u, y, 0.4); for (let i = 0; i < 4; i++) put(P([[-0.18, 0], [0.18, 0], [0.24, 0.3], [0.1, 0.44], [0.14, 0.52], [-0.14, 0.52], [-0.1, 0.44], [-0.24, 0.3]]), ['#d85848', '#e8c070', '#5888a0', '#f0e0c0'][(i + (u > 0)) % 4], 5.05, u - 0.75 + i * 0.5, y + 0.12, 0.2); }
  // かまど
  put(P([[-0.9, 0], [0.9, 0], [0.9, 1.3], [0.35, 1.5], [0.3, 3.2], [-0.3, 3.2], [-0.35, 1.5], [-0.9, 1.3]]), '#b05c44', 4.9, 4.4, 5, 0.4);
  put(P([[-0.5, 0], [0.5, 0], [0.45, 0.5], [0, 0.75], [-0.45, 0.5]]), '#3c241c', 4.6, 4.4, 5.15);
  // 麦わらの束
  for (let k = 0; k < 4; k++) { const [x, z] = at(3.8 + (k & 1), -5 + k * 0.45); for (let i = 0; i < 14; i++) b.add(cut(petal(1.3 + r() * 0.7, 0.07, 0.9), i & 1 ? '#f0c858' : '#d8a840', 0.025), [x, 5, z], [(r() - 0.5) * 0.5, YAW, (r() - 0.5) * 1.1]); b.add(box(0.5, 0.16, 0.3, '#c86040'), [x, 5.5, z], [0, YAW, 0]); }
  // 毛糸のじゅうたん
  [['#c85848', 2.1], ['#f0d8a8', 1.6], ['#d87850', 1.1], ['#f8e8c8', 0.6]].forEach(([c, s], i) => b.add(cut(ellipse(s, s * 0.8, 30), c, 0.03), [-23.5, 5.02 + i * 0.012, -18], [-PI / 2, YAW, 0]));
  b.into(g);
  // 雪のレース（高いところ）
  const f = new Bag();
  for (let i = 0; i < 16; i++) { const [x, z] = far(-18, -18, 5 + r() * 3, r() * 22 - 11); snowflake(f, x, 7 + r() * 5, z, 0.3 + r() * 0.35, YAW); }
  f.into(g, false);
  // 野ねずみ。お茶を持って道を教えてくれる
  const mouse = new THREE.Group(), q = new Bag();
  q.add(cut(P([[-0.85, 0], [-0.62, 1], [-0.25, 1.45], [0.25, 1.45], [0.62, 1], [0.85, 0]]), '#5880a8', 0.25), [0, 0, 0]);
  q.add(cut(P([[-0.4, 0.05], [-0.3, 0.9], [0.3, 0.9], [0.4, 0.05]]), '#fff4e0', 0.04), [0, 0, 0.16]);
  q.add(ball(0.66, '#b8a498', 18), [0, 1.98, 0], [0, 0, 0], [1.05, 0.95, 0.8]);
  for (const e of [-1, 1]) {
    q.add(cut(ellipse(0.44, 0.44, 22), '#a89488', 0.1), [e * 0.62, 2.55, -0.05]); q.add(cut(ellipse(0.29, 0.29, 18), '#ffb8b0', 0.04), [e * 0.62, 2.55, 0.03]);
    q.add(ball(0.1, '#241818', 10), [e * 0.23, 2.1, 0.51]); q.add(ball(0.03, '#ffffff', 6), [e * 0.23 + 0.04, 2.15, 0.6]);
    q.add(cut(ellipse(0.12, 0.08, 10), '#ff9c9c', 0.02), [e * 0.42, 1.8, 0.5]);
    for (const k of [-0.12, 0.08]) q.add(box(0.55, 0.018, 0.018, '#fff8ee'), [e * 0.55, 1.82 + k * 0.6, 0.55], [0, 0, e * k]);
    q.add(cut(petal(0.7, 0.14, 0.4), '#5880a8', 0.1), [e * 0.5, 1.15, 0.18], [0, 0, e * 2.2]);
  }
  q.add(ball(0.1, '#e87880', 10), [0, 1.86, 0.62]);
  q.add(cut(P([[-0.27, 0], [0.27, 0], [0.22, 0.38], [-0.22, 0.38]]), '#fff0d8', 0.24), [0, 0.95, 0.4]);
  q.into(mouse); mouse.position.set(-25.2, 5, -20.6); mouse.rotation.y = YAW; g.add(mouse);
  anim.push((t) => { mouse.rotation.z = sin(t * 1.7) * 0.05; });
  // ランプ
  const [lx, lz] = at(4.4, 0.2), lamp = new Bag();
  lamp.add(box(0.05, 1.6, 0.05, '#4c3020'), [lx, 9.4, lz]);
  lamp.add(cut(P([[-0.75, 0], [0.75, 0], [0.35, 0.6], [-0.35, 0.6]]), '#d86838', 0.2), [lx, 8.2, lz], [0, YAW, 0]);
  lamp.into(g);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), lit('#ffc060', 2.4)); flame.position.set(lx, 8.1, lz); g.add(flame);
  const lampLight = new THREE.PointLight('#ffa850', 30, 12, 1.6); lampLight.position.set(lx + 1, 7.9, lz + 1); g.add(lampLight);
}

function starSky(g) {
  // 地下の先の黒い紙の空。穴から光がもれる
  const r = rng(23), b = new Bag(), holes = [], c = [-32, -32];
  ridge(b, -34, -34, 13, 2, 34, 7, '#101a40', 6, 0, 9); ridge(b, -34, -34, 10, 1, 30, 3.5, '#1c2c5c', 16, 0.4, 8);
  b.into(g, false);
  const star3 = new Bag(), warm = lit('#ffe8a0', 2.2), cool = lit('#c8e0ff', 1.8);
  for (let i = 0; i < 150; i++) {
    const [x, z] = far(-34, -34, 9 + r() * 3.5, r() * 34 - 17), y = 6 + r() * 19, s = i < 12 ? 0.3 + r() * 0.2 : 0.07 + r() * 0.1;
    star3.add(cut(star(s * 0.4, s, i < 12 ? 8 : 5), '#ffffff', 0.02), [x, y, z], [0, YAW, r() * 2], 1, i % 3 ? warm : cool);
  }
  // 道に沿って浮かぶ星
  for (let i = 0; i < 70; i++) { const u = r(), x = -26 - u * 8 + (r() - 0.5) * 16, z = -23 - u * 17 + (r() - 0.5) * 8, y = 4 + u * 14 + (r() < 0.5 ? -3 - r() * 4 : 6 + r() * 6), s = 0.1 + r() * 0.14; star3.add(cut(star(s * 0.4, s, 5), '#ffffff', 0.02), [x, y, z], [0, YAW, r() * 2], 1, i % 3 ? warm : cool); }
  star3.into(g, false);
  // 三日月
  const moon = new Bag(), [mx, mz] = far(-34, -34, 8.6, -7);
  const cres = P([[0, 2], [-1.4, 1.5], [-2, 0], [-1.4, -1.5], [0, -2], [-0.8, -0.9], [-1, 0], [-0.8, 0.9]]);
  moon.add(cut(cres, '#ffffff', 0.12), [mx, 19, mz], [0, YAW, -0.3], 1, lit('#ffe6a8', 1.3)); moon.into(g, false);
}

function south(g, anim) {
  const b = new Bag(), r = rng(29), cx = -37, cz = -54;
  const [sx, sz] = far(cx, cz, 13, 0);
  [['#ffe8b0', 7], ['#ffd078', 5.4], ['#ffb868', 3.8], ['#fff0c0', 2.4]].forEach(([c, k], i) => b.add(cut(star(k * 0.82, k, 24), c, 0.1), [sx + i * 0.12, 16, sz + i * 0.12], [0, YAW, i * 0.13]));
  ridge(b, cx, cz, 11.5, 13.4, 24, 3.4, '#f8a8b0', 8, 0, 2); ridge(b, cx, cz, 9.6, 13.4, 21, 1.6, '#b8d890', 18, 0.4, 1.2);
  // 南の国の丸い屋根のない白い柱ならぬ、大きな葉
  for (const [d, u, s] of [[9, -9, 1.6], [9.4, 8.5, 1.8], [7.6, -6.5, 1.1], [7.4, 6.5, 1.2]]) {
    const [x, z] = far(cx, cz, d, u);
    stand(b, P([[-0.2, 0], [0.2, 0], [0.08, 4], [-0.08, 4]]), '#a87848', x, 13.3, z, s);
    for (let i = 0; i < 7; i++) b.add(cut(petal(2.4, 0.42, 0.85), i & 1 ? '#58a860' : '#80c870', 0.05, '#f0ffe0', 0.12), [x, 13.3 + 4 * s, z], [0, YAW, (i - 3) * 0.55], s);
  }
  b.into(g);
  // 開いていく白い花の輪と、顔を出す小さな人
  const spots = [[-31.2, -50.5], [-31.4, -55.8], [-34.2, -62.4], [-40.4, -63.2], [-44.6, -57.6], [-44.2, -51]];
  const FOLK = [['#ff8ca8', '#503020'], ['#78c0e8', '#e0a040'], ['#ffd050', '#a04830'], ['#a8d868', '#382820'], ['#c898e8', '#d88838'], ['#ff9870', '#684028']];
  spots.forEach(([x, z], i) => {
    const stem = new Bag(); stand(stem, P([[-0.12, -1.5], [0.12, -1.5], [0.09, 0], [-0.09, 0]]), '#68a850', x, 14.4, z);
    stem.add(cut(petal(1.5, 0.45, 0.8), '#78b858', 0.05, '#f0ffe0', 0.14), [x, 13.5, z], [0, YAW, i & 1 ? 1.2 : -1.2]); stem.into(g);
    const petals = [];
    for (let j = 0; j < 10; j++) {
      const hinge = new THREE.Group(), p = new THREE.Group(), q = new Bag();
      q.add(cut(petal(1.5, 0.45, 0.45), j & 1 ? '#ffffff' : '#fff0ec', 0.05, '#f8d8c0', 0.12), [0, 0, 0]); q.into(p);
      hinge.position.set(x, 14.4, z); hinge.rotation.y = j * TAU / 10; p.position.z = 0.3; hinge.add(p); g.add(hinge); petals.push([p, j * TAU / 10]);
    }
    const who = person(0.62, ...FOLK[i]); who.position.set(x, 14.4, z); who.rotation.y = YAW; g.add(who);
    let k = 0;
    anim.push((t, w) => {
      const near = hypot(w.ball.x - x, w.ball.z - z) < 8.5 || w.done;
      k = clamp(k + (near ? 0.014 : -0.02));
      for (const [p, a] of petals) p.rotation.x = lerp(0.14, lerp(0.85, 1.55, max(0, cos(a - YAW))), pop(k));
      const up = pop(S(0.35, 1, k)); who.visible = k > 0.3; who.position.y = 13.4 + up * 1.15; who.rotation.z = sin(t * 2.4 + i) * 0.09 * k;
    });
  });
  const d = new Bag();
  for (let i = 0; i < 60; i++) { const x = -44 + r() * 14, z = -62 + r() * 20; if (x > -38.2 && x < -29.8 && z > -49.2) continue; daisy(d, x, 13.35 + r() * 0.15, z, 0.3 + r() * 0.35, ['#ffffff', '#ff98b8', '#ffd058'][i % 3], '#f0a020', PI / 2 - 0.3, 8, r() * 6); }
  for (let i = 0; i < 16; i++) { const x = -37.5 + r() * 7, z = -48.5 + r() * 7; daisy(d, x, 14.03 + i * 0.001, z, 0.16 + r() * 0.14, i & 1 ? '#ffffff' : '#ffd878', '#ff8868', PI / 2, 7, r() * 6); }
  d.into(g);
}

/* ---------- 締め: 閉じて開いた絵本が、輪になって立ち上がる ---------- */
function vignette(i) {
  // 六つの見開きの小さな写し。原点が手前の下、+z が正面
  const g = new THREE.Group(), b = new Bag(), col = ['#ffd0c0', '#78b8e0', '#f0c058', '#c09468', '#24346c', '#ffc8d0'][i], r = rng(40 + i);
  b.add(cut(P([[-2.7, 0], [2.7, 0], [3, 3.4], [1.6, 4.6], [0, 5], [-1.6, 4.6], [-3, 3.4]]), col, 0.16), [0, 0, -1.2]);
  b.add(cut(P([[-2.7, 0], [2.7, 0], [2.2, 2.6], [-2.2, 2.6]]), mixc(col, '#ffffff', 0.35), 0.08), [0, 0.02, 0.2], [-PI / 2, 0, 0]);
  if (i === 0) for (const [u, s, c] of [[-1.6, 1.25, '#e83850'], [0.1, 0.9, '#ffb030'], [1.7, 1.15, '#ff6880']]) tulip(b, u, 0, -0.6, s, c, 0.22, 0);
  if (i === 1) { for (let k = 0; k < 4; k++) b.add(cut(ellipse(2.4 - k * 0.3, 0.22, 24), k & 1 ? '#a8e0f8' : '#e8f8ff', 0.05), [(k & 1) * 0.5 - 0.25, 0.3 + k * 0.45, -0.8 + k * 0.05]); b.add(cut(ellipse(1.1, 0.5, 24), '#48a050', 0.1), [-0.5, 0.5, 0.2]); daisy(b, -0.7, 1.1, 0.35, 1, '#ffa8c8', '#ffd848', 0.1, 11, 0); b.add(cut(petal(1.4, 0.5, 0.6), '#ff8830', 0.1), [0.4, 2.6, 0], [0, 0, -1.6]); b.add(cut(P([[0, 0], [0.6, 0.5], [0.6, -0.5]]), '#ff8830', 0.1), [1.6, 2.6, 0]); b.add(ball(0.09, '#202028', 8), [0.75, 2.75, 0.12]); }
  if (i === 2) { for (let k = 0; k < 14; k++) b.add(cut(petal(1.4 + r() * 1.8, 0.17, 0.9), ['#88a838', '#607c30', '#d87838'][k % 3], 0.05), [-2.4 + k * 0.37, 0, -0.7], [0, 0, (r() - 0.5) * 0.4]); for (const e of [-1, 1]) { b.add(cut(petal(1.7, 0.75, 0.35), '#ff9c20', 0.08), [e * 0.1, 2.6, 0], [0, 0, -e * 1.05]); b.add(cut(petal(1.2, 0.55, 0.35), '#ff6888', 0.08), [e * 0.1, 2.5, 0.06], [0, 0, -e * 2.3]); } b.add(cut(ellipse(0.18, 0.9, 16), '#4c3478', 0.2), [0, 2.5, 0.12]); }
  if (i === 3) { b.add(cut(P([[-1.8, 0], [1.8, 0], [1.8, 2.2], [0, 3.6], [-1.8, 2.2]]), '#8c5c3c', 0.14), [0, 0, -0.8]); b.add(cut(P([[-2.1, 2.1], [0, 3.8], [2.1, 2.1], [1.7, 2], [0, 3.3], [-1.7, 2]]), '#ffffff', 0.12), [0, 0, -0.6]); b.add(cut(P([[-0.8, 0], [0.8, 0], [0.8, 1.5], [0, 2.1], [-0.8, 1.5]]), '#ffc060', 0.08), [0, 0, -0.66], [0, 0, 0], 1, lit('#ffb040', 1)); for (const u of [-2.2, 2.2]) snowflake(b, u, 3.6, -0.4, 0.4); }
  if (i === 4) { for (let k = 0; k < 16; k++) b.add(cut(star(0.06, 0.17, 5), '#ffffff', 0.03), [r() * 5 - 2.5, 0.6 + r() * 3.6, -1.06], [0, 0, r()], 1, lit('#ffe8a0', 1.6)); for (const e of [-1, 1]) b.add(cut(P([[0, -0.3], [1.2, -0.1], [2.4, 0.8], [1.4, 0.5], [0, 0.35]]), '#3860b0', 0.1), [0, 2.4, 0], [0, 0, e * 0.12], [e, 1, 1]); b.add(cut(ellipse(0.4, 0.75, 18), '#101c48', 0.16), [0, 2.35, 0.1]); b.add(cut(ellipse(0.22, 0.34, 14), '#fff4e4', 0.05), [0, 2.15, 0.2]); }
  if (i === 5) { daisy(b, -1.3, 1.5, -0.6, 1.2, '#ffffff', '#ffd040', 0, 10, 0); daisy(b, 1.4, 2.4, -0.7, 1.4, '#ffffff', '#ffd040', 0, 10, 0); daisy(b, 1, 0.8, -0.2, 0.7, '#ff98b8', '#ffd040', 0, 10, 0); }
  b.into(g); return g;
}

function finale(root) {
  // 原点が玉。少女の手の中に本物の玉が来る
  const fin = new THREE.Group(), turn = new THREE.Group(), front = new THREE.Group();
  // 回る絵本
  const ring = new THREE.Group(), pages = [];
  for (let i = 0; i < 6; i++) {
    const hold = new THREE.Group(), v = vignette(i), k = i - 2.5, a = YAW + PI - k * 0.68, rad = 8.2 + abs(k) * 0.45;
    hold.position.set(sin(a) * rad, -3.3, cos(a) * rad); hold.rotation.y = YAW - k * 0.16; hold.add(v); ring.add(hold); pages.push(v);
  }
  const b = new Bag();
  for (let k = 0; k < 4; k++) b.add(cut(ellipse(11.4 + k * 0.25, 11.4 + k * 0.25, 48), ['#fff4e0', '#e8d4b8', '#fff4e0', '#b84858'][k], 0.2), [0, -3.4 - k * 0.22, 0], [-PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + YAW + PI + PI / 6; b.add(box(0.1, 0.05, 11, '#d8b890'), [sin(a) * 5.6, -3.27, cos(a) * 5.6], [0, a, 0]); }
  b.into(ring); turn.add(ring);
  // まん中の大きな白い花
  const flower = new THREE.Group(), petals = [];
  for (const [n, len, w, lift, col, y] of [[12, 4.3, 1.15, 1.34, '#fff8f4', -1.9], [10, 3.3, 1, 1.0, '#ffffff', -1.75], [9, 2.2, 0.75, 0.55, '#fff0e8', -1.6]]) {
    for (let i = 0; i < n; i++) {
      const hinge = new THREE.Group(), p = new THREE.Group(), q = new Bag(), a = i * TAU / n + lift;
      q.add(cut(petal(len, w, 0.45, 14), col, 0.09, '#f4d4c0', 0.045), [0, 0, 0]); q.add(cut(petal(len * 0.55, w * 0.16, 0.8), '#ffd8c8', 0.02), [0, 0.2, 0.08], [0, 0, 0], 1); q.into(p);
      hinge.position.y = y; hinge.rotation.y = a; hinge.add(p); flower.add(hinge); petals.push([p, lift, a]);
    }
  }
  const c = new Bag();
  c.add(cut(ellipse(1.7, 1.7, 30), '#ffc830', 0.3), [0, -1.55, 0], [-PI / 2, 0, 0]);
  for (let i = 0; i < 40; i++) { const a = i * 2.4, d = 0.3 + sqrt(i / 40) * 1.3; c.add(ball(0.13, i & 1 ? '#ffb020' : '#ffe060', 8), [cos(a) * d, -1.37, sin(a) * d]); }
  c.add(cut(P([[-0.3, 0], [0.3, 0], [0.2, -1.8], [-0.2, -1.8]]), '#68a850', 0.3), [0, -1.6, 0], [0, YAW, 0]);
  c.into(flower); turn.add(flower);
  // 玉を抱くおやゆびひめ
  const girl = new THREE.Group(), q = new Bag();
  // すそと胸
  for (let i = -3; i <= 3; i++) q.add(cut(petal(1.75, 0.55, 0.5), i & 1 ? '#ff8c9c' : '#ffa8ac', 0.07, '#fff4ee', 0.06), [i * 0.1, 0.05, -0.05 + (3 - abs(i)) * 0.06], [0, 0, PI + i * 0.36]);
  q.add(cut(P([[-0.55, -0.15], [0.55, -0.15], [0.42, 0.9], [0.2, 1.1], [-0.2, 1.1], [-0.42, 0.9]]), '#ff7c90', 0.16), [0, 0, -0.1]);
  for (let i = -2; i <= 2; i++) q.add(cut(petal(0.42, 0.17, 0.5), '#fff0e8', 0.04), [i * 0.17, 1.08, 0.05 + (i & 1) * 0.02], [0, 0, PI + i * 0.25]);
  face(q, 0, 2.02, 0.08, 1.04, 0, { hair: '#b86828', crown: true });
  // 玉を包む両腕と手
  for (const e of [-1, 1]) {
    q.add(cut(P([[0, 0.16], [0.55, -0.2], [0.62, -0.75], [0.2, -0.95], [0.12, -0.72], [0.34, -0.6], [0.3, -0.35], [-0.08, -0.1]]), '#ffdcc4', 0.14), [e * 0.36, 0.86, 0.24], [0, 0, 0], [e, 1, 1]);
    q.add(cut(ellipse(0.24, 0.2, 16), '#ff98a8', 0.1), [e * 0.5, 0.86, 0.18]);
    q.add(cut(ellipse(0.21, 0.13, 16), '#ffe2cc', 0.16), [e * 0.22, -0.2, 0.42], [0, 0, e * 0.5]);
  }
  q.into(girl); girl.scale.setScalar(1.12); front.add(girl);
  // 机と朝の窓（奥）。玉は回らず、部屋は本の向こうに残る
  const room = new THREE.Group(), w = new Bag();
  w.add(box(60, 0.5, 40, '#a86c40'), [0, -4.9, -6]);
  for (let i = 0; i < 9; i++) w.add(box(60, 0.04, 0.12, '#8c5430'), [0, -4.63, -22 + i * 4.3]);
  w.add(box(60, 34, 0.3, '#f4d8b8'), [0, 6, -19]);
  w.add(box(14, 12, 0.3, '#ffffff'), [-5.5, 5.4, -18.6], [0, 0, 0], 1, lit('#fff0c8', 0.85));
  for (const [x, y, ww, h] of [[-5.5, 5.4, 0.5, 12], [-5.5, 5.4, 14, 0.5], [-12.6, 5.4, 0.8, 12.6], [1.6, 5.4, 0.8, 12.6], [-5.5, 11.6, 15, 0.8], [-5.5, -0.8, 15.6, 1]]) w.add(box(ww, h, 0.4, '#c89468'), [x, y, -18.2]);
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) w.add(cut(petal(13, 1, 0.1), i & 1 ? '#e86c70' : '#d85868', 0.1), [-5.5 + e * (8 + i * 0.8), 12.4, -17.6 + i * 0.1], [0, 0, PI - e * 0.05 * i]);
  // 机の上の小物: はさみで切った紙くずと、鉢
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 12.6 + (i % 5); w.add(cut(star(0.2, 0.55, 3 + (i % 3)), ['#ff8898', '#ffd058', '#78c0e8', '#a8d870'][i % 4], 0.05), [sin(a) * d, -4.6, -abs(cos(a) * d) * 0.6], [-PI / 2, a, 0]); }
  w.add(cut(P([[-1.2, 0], [1.2, 0], [1.6, 2.6], [-1.6, 2.6]]), '#5888b0', 0.5), [12, -4.6, -13]); tulip(w, 11.4, -2.2, -13, 2, '#ffb030', 0.25, 0); tulip(w, 12.8, -2.2, -13.2, 1.7, '#e83850', 0.2, 0);
  w.into(room, false); front.add(room);
  // 舞う紙ふぶき
  const n = 140, conf = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 5), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, emissive: '#403028' }), n), r = rng(71), flake = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { flake.push([r() * TAU, 2.6 + r() * 9, r(), 0.4 + r()]); conf.setColorAt(i, C.set(['#ffffff', '#ff90a8', '#ffd850', '#90d0f0'][i % 4])); }
  conf.frustumCulled = false; fin.add(conf);
  const glow = new THREE.PointLight('#fff0e0', 14, 14, 1.4); glow.position.set(2.5, 3, 5); front.add(glow);
  fin.add(turn, front); fin.visible = false;
  front.rotation.y = YAW;
  const set = (d, t, yaw) => {
    // d: 立ち上がりはじめてからの秒
    front.rotation.y = YAW - yaw;
    for (let i = 0; i < 6; i++) { const k = pop((d - 0.15 - i * 0.28) / 0.9); pages[i].rotation.x = -PI / 2 * (1 - k); pages[i].scale.setScalar(1.12); }
    const open = pop((d - 0.8) / 2);
    for (const [p, lift, a] of petals) { const front_ = max(0, cos(a + yaw - YAW)); p.rotation.x = lerp(0.1, lerp(lift, 1.75, front_ ** 0.6), clamp(open, 0, 1.08)); }
    girl.position.y = -1.2 * (1 - clamp(pop((d - 0.6) / 1.4))); girl.rotation.z = sin(t * 1.4) * 0.025;
    for (let i = 0; i < n; i++) { const [a, rad, h, v] = flake[i], y = 8 - ((h * 12 + d * v * 1.1) % 12); E.set(t * v * 3, a + t, t * 2); conf.setMatrixAt(i, M.compose(V3(cos(a + t * 0.1) * rad, y, sin(a + t * 0.1) * rad), Q.setFromEuler(E), V3(1, 1, 1).multiplyScalar(S(1, 2.5, d)))); }
    conf.instanceMatrix.needsUpdate = true;
  };
  root.add(fin);
  return { fin, set };
}

/* ---------- 画面の空（紙の繊維と、夜は穴の星） ---------- */
const U = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, star: { value: 0 }, t: { value: 0 }, cover: { value: 0 } };
function screenQuad(front) {
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: front, uniforms: U,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,.99999,1.);}',
    fragmentShader: front
      // 閉じて開くページ。左右から来て中央で合わさる
      ? `uniform float cover;varying vec2 p;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
        void main(){float edge=1.02*(1.-cover);float x=abs(p.x)+.03*p.y*p.y*(1.-cover);if(x<edge)discard;float d=x-edge;
        vec3 c=vec3(.93,.83,.66)*(.93+.07*h(floor(p*vec2(420.,260.))));c*=.7+.3*smoothstep(0.,.3,d);c=mix(vec3(1.,.97,.9),c,smoothstep(.008,.014,d));
        vec2 f=(p-vec2(sign(p.x)*edge,0.)*(1.-step(edge,0.)))*vec2(1.6,1.);f.x=(x-edge)*sign(p.x)*1.6;float a=atan(f.y,f.x),rr=length(f);
        c=mix(c,vec3(1.,.62,.62),step(rr,.5*(.78+.22*abs(cos(a*5.)))));c=mix(c,vec3(1.,.96,.92),step(rr,.36*(.7+.3*abs(sin(a*5.)))));c=mix(c,vec3(1.,.72,.1),step(rr,.11));
        float b=step(.9,abs(p.y))+step(.92,abs(p.x));c=mix(c,vec3(.55,.08,.12),clamp(b,0.,1.));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`
      : `uniform vec3 top,bot;uniform float star,t;varying vec2 p;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
        void main(){vec3 c=mix(bot,top,smoothstep(-.6,.9,p.y));
        for(int k=0;k<3;k++){float f=float(k);float line=.1+f*.3+.07*sin(p.x*(3.+f)+f*4.)+.03*sin(p.x*11.+f);float s=smoothstep(line,line+.006,p.y);c*=1.+.045*s;c*=1.-.12*smoothstep(line-.035,line,p.y)*(1.-s);}
        c*=.965+.07*h(floor(p*vec2(360.,240.)));
        vec2 q=p*vec2(17.,11.),i=floor(q);float on=step(.82,h(i));float d=length(fract(q)-.5-(vec2(h(i+1.),h(i+2.))-.5)*.5);
        c+=star*on*vec3(1.,.9,.6)*(smoothstep(.09,.05,d)+.35*smoothstep(.4,.05,d))*(.75+.25*sin(t*2.+h(i+3.)*20.));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.userData.fx = true; o.frustumCulled = false; o.renderOrder = front ? 1000 : -10; return o;
}

const MOODS = [
  // z の大きい順: top bot sun 強さ カメラの高さ 距離の倍率
  { top: '#ffc8b0', bot: '#fff0d8', sun: '#ffe8d0', pow: 2.7, el: 0.6, k: 1.02 },
  { top: '#6cb0e0', bot: '#d8f0f4', sun: '#f4f8ff', pow: 2.5, el: 0.68, k: 1.02 },
  { top: '#f0a860', bot: '#ffe0a0', sun: '#ffd8a0', pow: 2.8, el: 0.5, k: 1 },
  { top: '#788098', bot: '#d8c8b8', sun: '#e8e4f0', pow: 1.9, el: 0.52, k: 1 },
  { top: '#080c28', bot: '#283870', sun: '#a8c0ff', pow: 1.5, el: 0.4, k: 1 },
  { top: '#ff98a0', bot: '#ffe8b8', sun: '#fff0d8', pow: 2.9, el: 0.5, k: 1.04 },
];
const zone = (w) => {
  const b = w.ball, sw = w.movers.find((m) => m.skin === 'swallow');
  if (sw && (sw.going || (sw.s === 1 && b.z > -43))) return sw.s < 0.8 ? 4 : 5;
  if (b.z < -42) return 5; if (b.x < -20.5) return b.z < -22.5 ? 4 : 3; if (b.z < -12) return 3; if (b.z < 10) return 2; if (b.z < 30) return 1; return 0;
};

const SELF = {
  dust: [0.2, 0.06, '#fffaf0'], trim: null, rail: {}, thick: 0.18, ground: -10,
  floor: { main: ['#f4ead8', '#f0e4d0'], cloth: ['#ffd8c4', '#fed2c0'], court: ['#a8d8e8', '#a2d4e6'], lawn: ['#f0d078', '#eecc72'], table: ['#e6e4f0', '#dedcec'], parlor: ['#d8a868', '#d4a464'], station: ['#ffe4d0', '#ffe0cc'] },
  skirt: () => 0.3,
  mat() { return pm(); },
  side() { return pm({ vertexColors: false, color: lin('#fff6e6') }); },
  paint(s, u, v) {
    const e = abs(v - 0.5) * 2, k = s.skin;
    if (k === 'slide') return e > 0.78 ? '#ff7888' : e < 0.07 ? '#ffd0c8' : abs((u * 9 - e * 1.6) % 1) < 0.1 ? '#ffc0bc' : '#ff98a0';
    if (k === 'path') return e > 0.75 ? '#c87838' : e < 0.07 || abs((u * 16 - e * 2) % 1) < 0.1 ? '#f8e098' : '#e0a848';
    if (k === 'bridge') return e > 0.75 ? '#ff98a8' : '#fff0e4';
    if (k === 'heart') return v < 0.3 ? '#ffd058' : v > 0.72 ? '#ffb0b8' : abs((u * 12) % 1 - 0.5) < 0.08 ? '#ffd8cc' : '#fff8f0';
    return '#ffffff';
  },
  rails(rails) {
    const g = new THREE.Group(), b = new Bag(), up = V3(0, 1, 0);
    for (const q of rails) {
      const u = V3(...q.u), [x, y, z] = q.c, len = q.e[0] * 2, h = q.e[1] * 2;
      const col = z > 32 ? ['#ff8c98', '#88c468'] : z > 8.5 && x > 7 ? ['#60b0d0', '#3c88b8'] : z > -10 ? ['#e89040', '#90a840'] : x > -30 && z > -30 ? ['#a87850', '#e8dcc8'] : ['#ffffff', '#ffa8b0'];
      // 縁の切り抜き方を見開きごとに変える: 花びら、波、草、ちぎり紙、レース、まるい花
      const zn = z > 32 ? 0 : z > 8.5 && x > 7 ? 1 : z > -10 ? 2 : x > -30 && z > -30 ? 3 : 4;
      const [step, prof] = [
        [0.5, [[0, 0.5], [0.12, 0.95], [0.5, 1.35], [0.88, 0.95]]],
        [0.9, [[0, 0.6], [0.2, 0.95], [0.45, 1.12], [0.62, 0.95], [0.72, 0.68], [0.88, 0.55]]],
        [0.3, [[0, 0.4], [0.3, 0.9], [0.62, 1.5], [0.66, 0.85], [0.85, 1.1]]],
        [0.42, [[0, 0.85], [0.3, 1.05], [0.55, 0.78], [0.8, 0.98]]],
        [0.62, [[0, 0.5], [0.08, 0.95], [0.3, 1.25], [0.5, 1.35], [0.7, 1.25], [0.92, 0.95]]],
      ][zn];
      const n = max(1, Math.round(len / step)), pts = [[-len / 2, 0]], d = len / n;
      for (let i = 0; i < n; i++) for (const [t, k] of prof) pts.push([-len / 2 + (i + t) * d, h * k]);
      pts.push([len / 2, h * prof[0][1]], [len / 2, 0]);
      const basis = new THREE.Matrix4().makeBasis(u, up.clone().addScaledVector(u, -u.y).normalize(), V3().crossVectors(u, up).normalize()).setPosition(x, y - q.e[1], z);
      b.add(cut(P(pts), col[0], 0.09).applyMatrix4(basis));
      b.add(cut(P([[-len / 2, 0], [len / 2, 0], [len / 2, h * 0.3], [-len / 2, h * 0.3]]), col[1], 0.13).applyMatrix4(basis));
    }
    return b.into(g);
  },
  mover: (m, kit) => (m.type === 'tray' ? carrier(m, kit) : m.type === 'bump' ? bud(m, kit) : m.type === 'slider' ? doorPost(m, kit) : null),
  goal(Q) {
    const o = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 48), lit('#ffd050', 2));
    ring.rotation.x = PI / 2; ring.position.set(Q.x + Q.w / 2, Q.h + 0.08, Q.z + Q.d / 2); o.add(ring); o.userData.ring = ring;
    SELF.ring = ring; return o;
  },
  check(c, i, { anim }) {
    const o = new THREE.Group(), x = c.x + c.w / 2, z = c.z + c.d / 2, ps = [];
    for (let j = 0; j < 8; j++) { const h = new THREE.Group(), p = new THREE.Group(), q = new Bag(); q.add(cut(petal(0.55, 0.19, 0.5), j & 1 ? '#ffd048' : '#ffe890', 0.04), [0, 0, 0]); q.into(p); h.position.set(x, (c.h || 0) + 0.04, z); h.rotation.y = j * TAU / 8; h.add(p); o.add(h); ps.push(p); }
    anim.push((t, w) => { const on = w.checkIndex >= i; for (const p of ps) { p.rotation.x += ((on ? 1.45 : 0.45) - p.rotation.x) * 0.08; p.scale.setScalar(on ? 1.25 : 0.55); } });
    return o;
  },
  sky(g, W, H) { g.fillStyle = '#fbf0e0'; g.fillRect(0, 0, W, H); },
  build(k) {
    M0 || (M0 = pm()); GLOSS = pm({ roughness: 0.5 });
    TISSUE = pm({ transparent: true, opacity: 0.62, emissive: lin('#60141c'), depthWrite: false });
    FOIL = pm({ roughness: 0.22, metalness: 0.75, emissive: lin('#506878') });
    const { group, anim, fixed } = k, set = new THREE.Group(); group.add(set);
    fixed.add(screenQuad(false), screenQuad(true));
    books(set); morning(set, anim); stream(set, anim); meadow(set, anim); winter(set, anim); starSky(set); south(set, anim);
    SELF.fin = finale(group); SELF.hid = []; SELF.end = null; SELF.cam = null; SELF.tone = null;
  },
  mood(t, w, e) {
    const dt = clamp(e.dt || 0.016, 0, 0.1), cam = e.camera, b = w.ball;
    // 装置の向き。回しても正面の物がこちらを向くように使う
    const F = SELF.fin, device = F.fin.parent.parent, yaw = w.yaw || 0;
    U.t.value = t;
    const sw = w.movers.find((m) => m.skin === 'swallow');
    const i = zone(w), M = MOODS[i];
    const jump = !SELF.tone || hypot(b.x - SELF.tone.x, b.z - SELF.tone.z) > 3 && !(sw && sw.going);
    const T = SELF.tone || (SELF.tone = { top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), pow: 0, el: 0, k: 1, star: 0 });
    const q = jump ? 1 : 1 - exp(-dt * 1.6);
    T.x = b.x; T.z = b.z;
    T.top.lerp(C.set(M.top), q); T.bot.lerp(C.set(M.bot), q); T.sun.lerp(C.set(M.sun), q);
    T.pow = lerp(T.pow, M.pow, q); T.el = lerp(T.el, M.el, q); T.k = lerp(T.k, M.k, q); T.star = lerp(T.star, i === 4 ? 1 : 0, q);
    U.top.value.copy(T.top); U.bot.value.copy(T.bot); U.star.value = T.star;
    SELF.wood.color.copy(T.bot).lerp(C.set('#ffffff'), 0.25 * (1 - T.star));
    e.sun.color.copy(T.sun); e.sun.intensity = T.pow;
    if (e.haze) { e.haze.color.copy(T.bot); e.haze.near = 14; e.haze.far = 60; }
    e.dust.visible = e.dust.visible && i !== 4;
    // 締めの時間
    if (!w.done) { SELF.end = null; F.fin.visible = false; U.cover.value = 0; for (const o of SELF.hid.splice(0)) o.visible = true; if (e.ball.userData.held) { e.ball.userData.held = null; } }
    else if (!SELF.end) SELF.end = { d: 0, at: V3(b.x, b.y, b.z) };
    const E = SELF.end;
    if (E) {
      E.d += dt;
      U.cover.value = E.d < 0.3 ? 0 : E.d < 1.15 ? S(0.3, 1.15, E.d) : 1 - S(1.35, 2.3, E.d);
      if (E.d > 1) {
        F.fin.visible = true; F.fin.position.copy(E.at);
        for (let p = F.fin; p !== device && p.parent; p = p.parent) for (const o of p.parent.children) if (o !== p && o !== e.ball && !o.isLight && !o.userData.fx && o.visible) { o.visible = false; SELF.hid.push(o); }
        e.ball.position.copy(E.at); e.ball.visible = true;
        F.set(max(0, E.d - 1.2), t, yaw);
        U.top.value.set('#f8c8a8'); U.bot.value.set('#fff0d0'); U.star.value = 0; e.sun.color.set('#fff0d8'); e.sun.intensity = 2.6; e.dust.visible = false;
      }
    }
    // カメラ
    if (!SELF.cam || SELF.cam.cam !== cam) SELF.cam = { cam, dist: cam.position.length(), near: cam.near, last: V3(0, 0, 0), fly: 0, dir: V3(-0.7, 0, -0.7) };
    const K = SELF.cam, base = V3(1, 0.98, 1).normalize();
    if (K.last.lengthSq() === 0 || cam.position.distanceToSquared(K.last) > 1e-6) { K.dist = cam.position.length(); K.near = cam.near; }
    const pos = V3(cos(T.el) * 0.7071, sin(T.el), cos(T.el) * 0.7071).multiplyScalar(K.dist * T.k), at = V3(0, 0.4, 0);
    let near = max(0.5, K.near);
    // つばめの背: 低い後ろから
    const flying = sw && sw.going > 0 && sw.s > 0.001 && sw.s < 0.93 ? 1 : 0;
    K.fly = jump ? flying : K.fly + (flying - K.fly) * (1 - exp(-dt * (flying ? 1.8 : 1.4)));
    if (sw && sw.going && sw.route) {
      const s = sw.s * sw.s * (3 - 2 * sw.s), a = sw.route(max(0, s - 0.04)), c = sw.route(min(1, s + 0.06)), d = V3(c[0] - a[0], 0, c[2] - a[2]).normalize();
      if (jump) K.dir.copy(d); else K.dir.lerp(d, 1 - exp(-dt * 2)).normalize();
    }
    if (K.fly > 0.001) {
      const wide = max(1, 1.25 / max(0.4, cam.aspect));
      const d = K.dir.clone().applyQuaternion(device.quaternion), side = V3(-d.z, 0, d.x);
      const fp = d.clone().multiplyScalar(-10.5 * wide).addScaledVector(side, 2.2).add(V3(0, 4.6 * wide, 0)), fa = d.clone().multiplyScalar(4).add(V3(0, 0.2, 0));
      pos.lerp(fp, K.fly); at.lerp(fa, K.fly); near = lerp(near, 0.5, K.fly);
    }
    if (E && E.d > 1) {
      const wide = max(1, 0.95 / max(0.35, cam.aspect)), in_ = S(4.5, 9, E.d);
      const dist = lerp(25, 14.5, in_) * wide, el = lerp(0.5, 0.2, in_);
      pos.set(cos(el) * 0.7071, sin(el), cos(el) * 0.7071).multiplyScalar(dist); at.set(0, lerp(-0.4, 0.8, in_), 0); near = 0.5;
    }
    cam.position.copy(pos); cam.lookAt(at); cam.near = near; cam.far = 260; cam.updateProjectionMatrix();
    K.last.copy(pos);
    if (e.haze && E && E.d > 1) { e.haze.near = 30; e.haze.far = 90; }
  },
};
export default SELF;
