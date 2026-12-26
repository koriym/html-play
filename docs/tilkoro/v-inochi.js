// 「いのちの樹」の見た目。焼き物と縄目の渦でできた樹に、生き物が時代順にびっしり付く。
// 背景の樹は画面に正対して置き、水面を割る渡しで半回転する(空が下になる)。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const { PI, sin, cos, abs, max, min, hypot, floor, exp, pow } = Math, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color();

const RED = '#e8391c', YEL = '#ffc21a', BLU = '#2450d8', GRN = '#14a05a', CLAY = '#b4552f', DARK = '#3a1a14', BONE = '#ecd9b4', OCH = '#d98a24', SKY = '#35b8d0';

/* ---------- 部品: 生き物と飾りは {g, c, k(光の強さ)} の列 ---------- */
const BALL = new THREE.SphereGeometry(1, 9, 6), BEAD = new THREE.SphereGeometry(1, 6, 4), BIG = new THREE.SphereGeometry(1, 18, 12), CONE = new THREE.ConeGeometry(1, 1, 5, 1, true), BOX = new THREE.BoxGeometry(1, 1, 1);
class Parts {
  constructor() { this.a = []; }
  geo(g0, c, k = 0, [x, y, z] = [0, 0, 0], s = 1, [rx, ry, rz] = [0, 0, 0]) {
    const g = g0.clone().applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V3(...s) : V3(s, s, s)));
    this.a.push({ g, c, k }); return this;
  }
  ball(x, y, z, rx, ry, rz, c, k, rot) { return this.geo(rx < 0.16 ? BEAD : BALL, c, k, [x, y, z], [rx, ry, rz], rot); }
  big(x, y, z, rx, ry, rz, c, k, rot) { return this.geo(BIG, c, k, [x, y, z], [rx, ry, rz], rot); }
  cone(from, to, r, c, k) {
    const a = V3(...from), d = V3(...to).sub(a), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q);
    return this.geo(CONE, c, k, a.addScaledVector(d, 0.5).toArray(), [r, l, r], [e.x, e.y, e.z]);
  }
  // 先へ細る管
  tube(pts, r0, r1, c, k = 0, n = 14, m = 6) {
    n = max(2, Math.round(n * 0.6)); m = max(3, m - 2);
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => V3(p[0], p[1], p[2] || 0))), g = new THREE.TubeGeometry(cv, n, 1, m), P = g.attributes.position, o = V3();
    for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, o); const r = lerp(r0, r1, i / n); for (let j = 0; j <= m; j++) { const v = i * (m + 1) + j; P.setXYZ(v, o.x + (P.getX(v) - o.x) * r, o.y + (P.getY(v) - o.y) * r, o.z + (P.getZ(v) - o.z) * r); } }
    this.a.push({ g, c, k }); return this;
  }
  spiral(x, y, z, r, turns, th, c, k = 1.2, dir = 1, a0 = 0) {
    const pts = []; for (let i = 0; i <= 8 * turns; i++) { const u = i / (8 * turns), a = a0 + dir * u * turns * TAU; pts.push([x + cos(a) * r * (1 - 0.85 * u), y + sin(a) * r * (1 - 0.85 * u), z]); }
    return this.tube(pts, th, th * 0.55, c, k, ceil(11 * turns), 5);
  }
  // 輪郭を押し出した焼き物の板。pts はなめらかにつなぐ
  slab(pts, depth, c, k = 0, z = 0) {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); s.splineThru([...pts.slice(1), pts[0]].map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth, curveSegments: 2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 });
    g.translate(0, 0, z - depth / 2); this.a.push({ g, c, k }); return this;
  }
  eye(x, y, z, r = 0.11) { return this.ball(x, y, z, r, r, r * 0.6, '#fff2c0', 1.6).ball(x, y, z + r * 0.55, r * 0.45, r * 0.45, r * 0.35, DARK); }
}
const ceil = Math.ceil;

/* ---------- 生き物(幅 2 前後、手前が +z) ---------- */
const CREATURE = {
  sun(p, c, d) { p.ball(0, 0, 0, 0.45, 0.45, 0.3, c, 0.5); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, l = i % 2 ? 1.15 : 0.8; p.cone([cos(a) * 0.4, sin(a) * 0.4, 0], [cos(a) * l, sin(a) * l, 0], 0.07, d, 0.9); p.ball(cos(a) * l, sin(a) * l, 0, 0.08, 0.08, 0.08, d, 1.6); } p.spiral(0, 0, 0.32, 0.32, 2, 0.05, d, 1.4); },
  radio(p, c, d) { for (const [r, t] of [[0.9, 0.09], [0.55, 0.07]]) p.geo(new THREE.TorusGeometry(r, t, 4, 14), c, 0.4); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.tube([[cos(a) * 0.55, sin(a) * 0.55], [cos(a + 0.5) * 0.9, sin(a + 0.5) * 0.9]], 0.05, 0.05, c, 0.4, 2, 4); p.cone([cos(a) * 0.9, sin(a) * 0.9, 0], [cos(a) * 1.4, sin(a) * 1.4, 0], 0.09, d, 0.8); } p.ball(0, 0, 0, 0.28, 0.28, 0.25, d, 1.4); },
  jelly(p, c, d) {
    const dome = [[-1, 0], [-0.85, 0.6], [-0.4, 0.95], [0.4, 0.95], [0.85, 0.6], [1, 0], [0.6, 0.12], [0.2, -0.02], [-0.2, 0.12], [-0.6, -0.02]]; p.slab(dome, 0.35, c, 0.45);
    for (let i = -2; i <= 2; i++) p.tube([[i * 0.15, 0.9, 0.22], [i * 0.36, 0.55, 0.26], [i * 0.42, 0.1, 0.22]], 0.045, 0.045, d, 1.2, 6, 4);
    for (let i = -3; i <= 3; i++) p.tube([[i * 0.26, 0.02], [i * 0.34 + 0.14, -0.5], [i * 0.3 - 0.1, -1.05], [i * 0.38 + 0.12, -1.6 + abs(i) * 0.12]], 0.07, 0.02, i % 2 ? d : c, 0.8, 12, 4);
  },
  lily(p, c, d) { p.tube([[0, -1.4], [0.18, -0.7], [-0.05, 0]], 0.12, 0.1, c, 0.2); for (let i = -3; i <= 3; i++) { const a = PI / 2 + i * 0.34; p.tube([[0, 0], [cos(a) * 0.7, sin(a) * 0.7], [cos(a) * 1.0 - sin(a) * 0.3 * Math.sign(i), sin(a) * 1.05]], 0.09, 0.03, i % 2 ? d : c, 0.7); } p.ball(0, 0, 0.1, 0.24, 0.2, 0.2, d, 1); },
  trilo(p, c, d) {
    p.slab([[-0.95, 0.35], [-0.7, 0.85], [0, 1.08], [0.7, 0.85], [0.95, 0.35], [0.55, 0.45], [0, 0.4], [-0.55, 0.45]], 0.42, c, 0.15);
    for (let i = 0; i < 6; i++) { const y = 0.3 - i * 0.22, w = 0.86 - i * 0.09; p.tube([[-w - 0.12, y - 0.16], [-w * 0.6, y + 0.02, 0.18], [0, y + 0.08, 0.3], [w * 0.6, y + 0.02, 0.18], [w + 0.12, y - 0.16]], 0.09, 0.09, i % 2 ? c : d, i % 2 ? 0.15 : 0.6, 10, 5); }
    p.ball(0, -0.2, 0.08, 0.3, 0.85, 0.3, c, 0.1).ball(0, -1.05, 0, 0.34, 0.26, 0.18, d, 0.3); p.eye(-0.42, 0.66, 0.3, 0.13).eye(0.42, 0.66, 0.3, 0.13); p.spiral(0, 0.7, 0.32, 0.18, 1.5, 0.035, d);
    for (const s of [-1, 1]) p.tube([[s * 0.25, 1.0], [s * 0.7, 1.45], [s * 1.25, 1.4]], 0.05, 0.015, d, 0.8);
  },
  ammon(p, c, d) {
    const at = (u) => { const a = -u * 2.6 * TAU + 0.4, r = 1.0 * exp(-u * 2.1); return [cos(a) * r, sin(a) * r, 0]; };
    const pts = []; for (let i = 0; i <= 36; i++) pts.push(at(i / 36)); p.tube(pts, 0.36, 0.05, c, 0.15, 48, 7);
    for (let i = 1; i < 22; i++) { const u = i / 30, [x, y] = at(u), r = 0.36 * (1 - u) + 0.05 * u, l = hypot(x, y); p.tube([[x - x / l * r, y - y / l * r, 0], [x, y, r + 0.02], [x + x / l * r, y + y / l * r, 0]], 0.045, 0.045, d, 0.9, 6, 4); }
    const [x, y] = at(0); for (let i = 0; i < 5; i++) p.tube([[x, y - 0.1], [x + 0.3 + i * 0.07, y - 0.5 - i * 0.08], [x + 0.2 + i * 0.2, y - 0.95]], 0.07, 0.02, d, 0.7); p.eye(x + 0.02, y - 0.12, 0.38, 0.13);
  },
  fish(p, c, d) {
    p.slab([[1.15, 0.05], [0.6, 0.48], [-0.2, 0.45], [-0.75, 0.14], [-1.35, 0.55], [-1.15, 0], [-1.35, -0.55], [-0.75, -0.14], [-0.1, -0.45], [0.65, -0.38]], 0.3, c, 0.3);
    for (let i = 0; i < 4; i++) p.tube([[0.35 - i * 0.28, 0.36, 0.2], [0.2 - i * 0.28, 0, 0.24], [0.35 - i * 0.28, -0.32, 0.2]], 0.045, 0.045, d, 1.1, 6, 4);
    p.slab([[-0.1, 0.45], [0.1, 0.85], [0.5, 0.48]], 0.12, d, 0.5); p.eye(0.72, 0.14, 0.2, 0.14);
  },
  armor(p, c, d) {
    CREATURE.fish(p, d, c);
    p.slab([[1.3, -0.05], [1.0, 0.55], [0.3, 0.6], [0.2, 0], [0.35, -0.45], [0.9, -0.4]], 0.5, CLAY, 0.1); p.tube([[0.32, 0.55, 0.3], [0.55, 0.05, 0.32], [0.4, -0.4, 0.3]], 0.06, 0.06, YEL, 1.2, 8, 4);
    for (let i = 0; i < 5; i++) p.cone([0.75 + i * 0.12, -0.1, 0.32], [0.78 + i * 0.12, -0.32, 0.32], 0.06, BONE, 0.3); p.eye(0.82, 0.22, 0.34, 0.15);
  },
  amphi(p, c, d) {
    p.slab([[1.25, 0.2], [0.75, 0.5], [0.2, 0.35], [-0.6, 0.3], [-1.6, -0.1], [-0.6, -0.2], [0.2, -0.22], [0.9, -0.1]], 0.42, c, 0.3);
    for (const [x, z] of [[0.55, 0.3], [-0.45, 0.3], [0.4, -0.3], [-0.6, -0.3]]) { p.tube([[x, 0, z], [x + 0.25, -0.35, z * 1.4], [x + 0.2, -0.68, z * 1.4]], 0.12, 0.08, c, 0.2, 8, 5); for (let k = -1; k <= 1; k++) p.tube([[x + 0.2, -0.68, z * 1.4], [x + 0.2 + k * 0.17, -0.84, z * 1.4]], 0.05, 0.02, d, 1, 2, 4); }
    for (let i = 0; i < 6; i++) p.ball(0.6 - i * 0.32, 0.14 - i * 0.015, 0.24, 0.1, 0.1, 0.06, d, 1.1); p.eye(0.82, 0.45, 0.24, 0.15);
  },
  sauro(p, c, d) {
    p.slab([[1.75, 1.45], [1.35, 1.62], [1.05, 1.4], [0.72, 0.55], [0.3, 0.45], [-0.5, 0.5], [-1.1, 0.1], [-2.0, 0.15], [-1.1, -0.25], [-0.6, -0.35], [0.6, -0.35], [0.95, 0.1], [1.3, 1.15], [1.75, 1.25]], 0.42, c, 0.25);
    for (const x of [-0.55, -0.2, 0.4, 0.75]) p.tube([[x, -0.1, 0.1], [x, -0.95, 0.1]], 0.15, 0.13, c, 0.15, 2, 6);
    for (let i = 0; i < 6; i++) p.spiral(-0.75 + i * 0.3, 0.12 + 0.05 * (i % 2), 0.28, 0.15, 1.3, 0.035, d, 1.2); p.eye(1.5, 1.45, 0.26, 0.09);
  },
  rex(p, c, d) {
    p.slab([[1.5, 0.95], [1.2, 1.3], [0.62, 1.2], [0.3, 0.6], [-0.5, 0.4], [-1.9, 0.55], [-0.7, -0.05], [-0.1, -0.3], [0.45, -0.1], [0.75, 0.55], [1.45, 0.55], [0.95, 0.8]], 0.4, c, 0.3);
    for (const z of [0.24, -0.2]) p.tube([[-0.05, -0.1, z], [0.25, -0.55, z], [0, -0.95, z], [0.35, -1.05, z]], 0.18, 0.07, c, 0.15, 10, 5); p.tube([[0.55, 0.35, 0.25], [0.9, 0.15, 0.3], [0.95, 0.35, 0.3]], 0.07, 0.04, c, 0.2);
    for (let i = 0; i < 5; i++) p.cone([0.9 + i * 0.13, 0.78, 0.24], [0.92 + i * 0.13, 0.6, 0.24], 0.05, BONE, 0.3); for (let i = 0; i < 5; i++) p.tube([[0.25 - i * 0.3, 0.55 - i * 0.04, 0.24], [0.1 - i * 0.3, 0.1, 0.26]], 0.04, 0.04, d, 1.1, 3, 4); p.eye(1.02, 1.05, 0.26, 0.11);
  },
  stego(p, c, d) {
    p.slab([[1.55, -0.05], [1.2, 0.2], [0.8, 0.15], [0.2, 0.65], [-0.6, 0.55], [-1.2, 0.1], [-1.95, 0.25], [-1.2, -0.2], [-0.5, -0.4], [0.7, -0.35]], 0.42, c, 0.25);
    for (let i = 0; i < 6; i++) { const x = -1.0 + i * 0.34, y = 0.3 + 0.36 * sin((i + 0.5) / 6 * PI); p.slab([[x - 0.2, y], [x, y + 0.55], [x + 0.2, y]], 0.14, d, 0.8); }
    for (const x of [-0.55, -0.2, 0.45, 0.75]) p.tube([[x, -0.2, 0.12], [x, -0.75, 0.12]], 0.13, 0.11, c, 0.15, 2, 6); for (const s of [0.2, 0.55]) p.cone([-1.75, 0.2, 0], [-1.9 - s * 0.4, 0.75, 0], 0.08, BONE, 0.4); p.eye(1.25, 0.03, 0.27, 0.08);
  },
  wing(p, c, d) {
    for (const s of [-1, 1]) { p.slab([[s * 0.1, 0.1], [s * 0.7, 0.75], [s * 2.0, 0.55], [s * 1.3, 0.3], [s * 1.25, -0.05], [s * 0.75, 0.05], [s * 0.6, -0.3]], 0.1, c, 0.35); p.tube([[s * 0.15, 0.12, 0.1], [s * 0.7, 0.68, 0.1], [s * 1.9, 0.54, 0.1]], 0.07, 0.02, d, 1.2); }
    p.ball(0, 0, 0.05, 0.2, 0.42, 0.2, c, 0.2).ball(0.05, 0.5, 0.1, 0.16, 0.18, 0.16, c, 0.2); p.cone([0.1, 0.52, 0.15], [0.72, 0.4, 0.2], 0.08, d, 0.8).cone([0, 0.6, 0.1], [-0.4, 0.95, 0.1], 0.08, d, 0.8); p.eye(0.12, 0.55, 0.26, 0.07);
  },
  mammoth(p, c, d) {
    p.slab([[1.0, 0.9], [0.45, 1.12], [-0.2, 0.9], [-0.95, 0.65], [-1.25, 0], [-1.0, -0.4], [0.3, -0.35], [0.8, -0.05], [1.25, 0.2]], 0.62, c, 0.2);
    for (const [x, z] of [[-0.8, 0.22], [-0.3, -0.2], [0.35, 0.22], [0.8, -0.2]]) p.tube([[x, -0.1, z], [x, -1.0, z]], 0.21, 0.17, c, 0.1, 2, 7);
    p.tube([[1.15, 0.5, 0.2], [1.55, 0, 0.3], [1.5, -0.6, 0.3], [1.85, -0.85, 0.3]], 0.22, 0.07, c, 0.2, 16, 7);
    for (const z of [0.42, -0.1]) p.tube([[1.0, 0.15, z], [1.35, -0.5, z + 0.12], [1.95, -0.35, z + 0.2], [2.05, 0.15, z + 0.2]], 0.09, 0.02, BONE, 0.5, 18, 5);
    p.slab([[0.55, 0.75], [0.35, 0.35], [0.6, 0.15], [0.85, 0.5]], 0.12, d, 0.5, 0.42); for (let i = 0; i < 12; i++) { const x = -1.05 + i * 0.16; p.tube([[x, 0.4 + 0.2 * sin(i), 0.36], [x - 0.08, -0.05 - 0.2 * cos(i * 2), 0.4]], 0.035, 0.012, i % 2 ? d : OCH, 0.6, 3, 4); } p.eye(0.95, 0.66, 0.38, 0.09);
  },
  deer(p, c, d) {
    p.slab([[0.75, 0.55], [0.3, 0.25], [-0.6, 0.3], [-0.95, 0], [-0.6, -0.2], [0.4, -0.18], [0.75, 0.15], [1.25, 0.6], [1.3, 0.85], [0.95, 0.85]], 0.32, c, 0.3);
    for (const [x, z] of [[-0.7, 0.12], [-0.45, -0.12], [0.3, 0.12], [0.55, -0.12]]) p.tube([[x, -0.1, z], [x + 0.06, -0.55, z], [x, -1.0, z]], 0.09, 0.045, c, 0.15, 6, 5);
    for (const z of [0.1, -0.1]) { p.tube([[0.95, 0.85, z], [0.8, 1.4, z], [1.0, 1.85, z]], 0.06, 0.02, d, 1, 8, 4); p.tube([[0.83, 1.25, z], [0.45, 1.6, z]], 0.045, 0.015, d, 1, 3, 4); p.tube([[0.83, 1.45, z], [1.25, 1.65, z]], 0.04, 0.015, d, 1, 3, 4); }
    for (let i = 0; i < 4; i++) p.ball(-0.6 + i * 0.3, 0.12, 0.2, 0.07, 0.07, 0.04, d, 1.1); p.eye(1.05, 0.76, 0.2, 0.08);
  },
  ape(p, c, d) {
    p.ball(0, 0, 0, 0.55, 0.68, 0.4, c, 0.25).ball(0.08, 0.86, 0.1, 0.4, 0.38, 0.34, c, 0.3).ball(0.12, 0.78, 0.34, 0.25, 0.22, 0.14, d, 0.5); p.eye(0.0, 0.9, 0.44, 0.075).eye(0.24, 0.9, 0.44, 0.075);
    p.tube([[-0.35, 0.4], [-1.0, 0.85], [-0.95, 1.6]], 0.19, 0.09, c, 0.2).tube([[0.4, 0.3, 0.1], [1.05, -0.1, 0.2], [0.9, -0.85, 0.2]], 0.19, 0.09, c, 0.2);
    for (const s of [-1, 1]) p.tube([[s * 0.25, -0.5], [s * 0.6, -0.85, 0.2], [s * 0.35, -1.2, 0.25]], 0.18, 0.1, c, 0.15); p.spiral(0, -0.02, 0.42, 0.28, 2, 0.045, d);
  },
  human(p, c, d) {
    p.ball(0, 0.72, 0, 0.22, 0.24, 0.2, c, 0.6).tube([[0, 0.5], [0, -0.15]], 0.22, 0.17, c, 0.5, 4, 7);
    for (const s of [-1, 1]) { p.tube([[s * 0.12, 0.4], [s * 0.45, 0.45, 0.1], [s * 0.6, 0.85, 0.1]], 0.085, 0.06, c, 0.5); p.tube([[s * 0.09, -0.15], [s * 0.2, -0.6], [s * 0.22, -1.0, 0.08]], 0.11, 0.07, c, 0.5); }
    p.spiral(0, 0.15, 0.24, 0.13, 1.5, 0.03, d);
  },
  shell(p, c, d) { for (let i = 0; i < 9; i++) { const a = 0.35 + i / 8 * (PI - 0.7); p.tube([[0, -0.55, 0], [cos(a) * 0.6, -0.55 + sin(a) * 0.65, 0.22], [cos(a) * 1.0, -0.55 + sin(a) * 1.1, 0]], 0.07, 0.14, i % 2 ? c : d, i % 2 ? 0.3 : 0.9, 8, 5); } p.ball(0, -0.55, 0, 0.2, 0.16, 0.16, d, 0.6); },
};
const creature = (kind, c, d) => { const p = new Parts(); CREATURE[kind](p, c, d); return p.a; };

/* ---------- 背景の樹(設計の寸法: 画面の高さ 30、樹の長さ 64) ---------- */
const LEN = 64, SURF = 0.5;
const ERA = [
  // 樹の高さの範囲, 生き物, 胴の色, 飾りの色
  [0.0, 0.12, ['sun', 'radio', 'sun', 'radio'], [RED, BLU, GRN, OCH], [YEL, SKY, YEL, RED]],
  [0.11, 0.23, ['jelly', 'lily', 'jelly', 'shell'], [BLU, RED, SKY, OCH], [YEL, YEL, RED, BLU]],
  [0.22, 0.35, ['trilo', 'ammon', 'trilo', 'ammon', 'shell'], [OCH, RED, GRN, CLAY], [BLU, YEL, YEL, SKY]],
  [0.34, 0.45, ['armor', 'fish', 'fish', 'armor'], [BLU, RED, YEL, GRN], [RED, YEL, BLU, YEL]],
  [0.44, 0.57, ['amphi', 'amphi', 'fish', 'amphi'], [GRN, OCH, SKY, RED], [YEL, BLU, RED, YEL]],
  [0.56, 0.72, ['sauro', 'rex', 'stego', 'wing', 'sauro'], [GRN, RED, OCH, BLU, CLAY], [YEL, YEL, RED, YEL, SKY]],
  [0.77, 0.88, ['mammoth', 'deer', 'mammoth', 'deer', 'wing'], [CLAY, OCH, RED, GRN, YEL], [YEL, BLU, YEL, YEL, RED]],
  [0.87, 0.95, ['ape', 'deer', 'ape', 'human', 'wing', 'fish'], [CLAY, OCH, RED, YEL, BLU, GRN], [YEL, BLU, YEL, RED, YEL, YEL]],
];
const DEAD = 5, COLD = 0.745;
const trunkX = (t) => 2.6 * sin(t * 9.4 + 0.6) * (1 - 0.6 * t);
function buildTree() {
  const r = rng(77), wood = new Parts(), chunks = ERA.map(() => new Parts()), cold = new Parts();
  const Y = (t) => t * LEN, bark = ['#5a2418', '#6e2c18', '#4a1c22'];
  // 幹: 3 本の太い縄がねじれ合う
  for (let k = 0; k < 3; k++) {
    const pts = []; for (let i = 0; i <= 40; i++) { const t = -0.06 + i / 40, a = t * 26 + k * TAU / 3, w = lerp(2.3, 0.35, clamp(t)); pts.push([trunkX(t) + cos(a) * w * 0.7, Y(t), -3 + sin(a) * w * 0.6]); }
    wood.tube(pts, 1.9, 0.22, bark[k], 0, 150, 9);
    wood.tube(pts.map(([x, y, z], i) => [x + 0.5 * (1 - i / 40), y + 0.5, z + lerp(1.7, 0.2, i / 40)]), 0.16, 0.05, [RED, YEL, GRN][k], 1.0, 170, 4);
  }
  for (let i = 0; i < 34; i++) { const t = i / 34 + 0.01, w = lerp(1.5, 0.3, t); wood.spiral(trunkX(t) + (i % 2 ? 0.5 : -0.5) * w, Y(t), -3 + w * 1.3, w * 0.75, 2.2, 0.13 * w + 0.03, i % 3 ? OCH : YEL, 0.9, i % 2 ? 1 : -1, r() * TAU); }
  // 根
  for (let i = 0; i < 9; i++) { const s = i - 4, x = s * 2.8; wood.tube([[trunkX(0), 1, -3], [x * 0.45, -2.5 - r() * 2, -2.6], [x, -3 - r() * 3, -3], [x * 1.2, -7 - r() * 2, -3.5]], 1.1, 0.08, bark[i % 3], 0, 30, 7); wood.spiral(x, -3.2, -2, 0.8, 2, 0.1, i % 2 ? RED : BLU, 1, s < 0 ? -1 : 1); }
  // 時代ごとの枝と生き物
  ERA.forEach(([t0, t1, kinds, cs, ds], e) => {
    const p = chunks[e], n = 6;
    for (let b = 0; b < n; b++) {
      const side = b % 2 ? 1 : -1, t = lerp(t0, t1, (b + 0.3) / n), rank = floor(b / 2), reach = [20, 12, 6.5][(rank + e) % 3] * (e > 6 ? 0.8 : 1), y = Y(t), x0 = trunkX(t), rise = 1.5 + r() * 3.5;
      const pts = [[x0, y - 2.2, -3], [x0 + side * reach * 0.3, y - 0.2 + r(), -2.2], [x0 + side * reach * 0.66, y + rise * 0.45 - r() * 1.2, -2], [x0 + side * reach * 0.92, y + rise, -2], [x0 + side * reach * 0.86, y + rise + 1.3, -2], [x0 + side * reach * 0.76, y + rise + 0.7, -2]];
      p.tube(pts, lerp(1.0, 0.45, t), 0.08, bark[b % 3], 0, 40, 6);
      p.tube(pts.map(([x, yy, z]) => [x, yy + 0.3, z + 0.7]), 0.09, 0.03, cs[b % cs.length], 1.1, 34, 4);
      const cv = new THREE.CatmullRomCurve3(pts.map((q) => V3(...q))), many = reach > 14 ? 4 : reach > 8 ? 3 : 2;
      for (let i = 0; i < many; i++) {
        const k = (b + i * 2 + e) % kinds.length, u = lerp(0.26, 0.88, (i + 0.5) / many), at = cv.getPointAt(u), up = (i + b) % 2 ? 1 : -1, s = (kinds[k] === 'human' ? 0.85 : kinds[k] === 'sauro' || kinds[k] === 'mammoth' ? 1.45 : 1.3) * (0.85 + r() * 0.4);
        const px = at.x, py = at.y + up * (1.35 * s), flip = side < 0 ? -1 : 1;
        p.tube([[at.x, at.y, -2], [at.x + side * 0.6, (at.y + py) / 2, -1.4], [px, py - up * 0.6 * s, -0.9]], 0.16, 0.07, bark[1], 0, 8, 5);
        const M = new THREE.Matrix4().compose(V3(px, py, -0.6 + r() * 0.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, (r() - 0.5) * 0.45 * flip)), V3(s * flip, s, s));
        for (const q of creature(kinds[k], cs[(k + b) % cs.length], ds[(k + b) % ds.length])) { const g = q.g.clone().applyMatrix4(M); if (flip < 0) mirror(g); p.a.push({ g, c: q.c, k: q.k }); }
      }
      // 枝先の燃える縁
      const tip = pts[3]; for (let i = -2; i <= 2; i++) p.tube([[tip[0], tip[1], -2.2], [tip[0] + i * 0.55 + side * 0.4, tip[1] + 1.1, -2], [tip[0] + i * 0.95, tip[1] + 2.1 - abs(i) * 0.35, -2], [tip[0] + i * 0.75, tip[1] + 1.7 - abs(i) * 0.35, -2]], 0.2, 0.04, i % 2 ? OCH : RED, 0.55, 12, 4);
    }
    // すきまを埋める小さな命と葉の渦
    for (let i = 0; i < 7; i++) { const t = lerp(t0, t1, r()), x = trunkX(t) + (r() < 0.5 ? -1 : 1) * (3.5 + r() * 17), s = 0.35 + r() * 0.4, k = kinds[floor(r() * kinds.length)], M = new THREE.Matrix4().compose(V3(x, Y(t) + r() * 2, -4.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, r() - 0.5)), V3(s, s, s));
      if (i < 5 || e > 2) p.spiral(x, Y(t) + r() * 2 - 1, -4.5, 0.5 + r() * 0.8, 2, 0.12, cs[i % cs.length], 0.55, i % 2 ? 1 : -1, r() * 6); else for (const q of creature(k, cs[i % cs.length], ds[i % ds.length])) p.a.push({ g: q.g.clone().applyMatrix4(M), c: q.c, k: q.k * 0.7 }); }
  });
  // 冷えこみ: 裸の枝
  for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1, t = 0.718 + i * 0.008, y = t * LEN, x0 = trunkX(t), l = 6 + r() * 10; cold.tube([[x0, y - 1, -2.6], [x0 + side * l * 0.45, y + r() * 2, -2], [x0 + side * l, y + 1 + r() * 2, -2]], 0.4, 0.03, '#77809a', 0.1, 20, 5); for (let j = 1; j < 4; j++) { const x = x0 + side * l * j / 4; cold.tube([[x, y + j * 0.3, -2], [x + side * (0.6 - r()), y + 2.2 - r() * 4, -1.8]], 0.12, 0.02, '#8a93ad', 0.2, 4, 4); } }
  // てっぺん: まだ何も付いていない芽
  const top = Y(0.985), x = trunkX(0.985); for (let i = -3; i <= 3; i++) wood.tube([[x, top - 2, -2], [x + i * 0.9, top - 0.3, -1.6], [x + i * 0.75, top + 1.8 - abs(i) * 0.3, -1.4], [x + i * 0.18, top + 3 - abs(i) * 0.45, -1.4]], 0.5, 0.06, i % 2 ? '#3fae4a' : '#a6d832', 0.75, 20, 6);
  return { wood: wood.a, chunks: chunks.map((c) => c.a), cold: cold.a };
}
function mirror(g) {
  const fix = (a) => { for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const t = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = t; } };
  if (g.index) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i + 1]; q[i + 1] = q[i + 2]; q[i + 2] = t; } } else for (const k of Object.keys(g.attributes)) fix(g.attributes[k]);
}
// 影を色に焼きこむ。光る部品は明るさを 1 より上げる
const LIT = V3(-0.5, 0.6, 0.65).normalize(), RIM = V3(0.85, -0.45, 0.2).normalize();
// 結びで枝を左右に広げる量。生き物は形を保ったまま、まとまりごと外へ動く
const spread = { value: 0 };
// 結びの灯。rise より下は glow 倍、上は dim 倍
const lamps = { rise: { value: -100 }, dim: { value: 1 }, glow: { value: 1 } };
function baked(list, filter, gain = 1, soft = false) {
  const gs = [];
  for (const q of list) {
    if (!filter(q)) continue;
    const g = q.g.index ? q.g.toNonIndexed() : q.g.clone(); if (!g.attributes.normal) g.computeVertexNormals();
    const N = g.attributes.normal, n = N.count, col = new Float32Array(n * 3), nv = V3(); C.set(q.c);
    for (let i = 0; i < n; i++) { nv.fromBufferAttribute(N, i); const d = max(0, nv.dot(LIT)), rim = pow(max(0, nv.dot(RIM)), 3), k = (q.k >= 0.9 ? 0.75 + 0.35 * d + 0.55 * (q.k - 0.9) : 0.2 + 0.55 * d + 0.3 * q.k) * gain; col.set([C.r * k + rim * 0.18, C.g * k + rim * 0.07, C.b * k + rim * 0.03], i * 3); }
    g.computeBoundingBox(); const bb = g.boundingBox, P = g.attributes.position, small = bb.max.x - bb.min.x < 5, home = new Float32Array(n); for (let i = 0; i < n; i++) home[i] = (small ? (bb.min.x + bb.max.x) / 2 : P.getX(i)) - 1;
    const o = new THREE.BufferGeometry(); o.setAttribute('home', new THREE.BufferAttribute(home, 1)); o.setAttribute('position', P); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); gs.push(o);
  }
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, ...(soft && { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }) });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uSpread: spread, uRise: lamps.rise, uDim: lamps.dim, uGlow: lamps.glow }); sh.vertexShader = 'attribute float home; uniform float uSpread, uRise, uDim, uGlow;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n  float lit = smoothstep(uRise + 3., uRise - 3., position.y); vColor.rgb *= mix(uDim, uGlow, lit); vColor.rgb += vec3(1.6, 1.1, .4) * lit * smoothstep(uRise - 6., uRise, position.y);').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.x += home * uSpread;'); };
  const o = fx(new THREE.Mesh(mergeGeometries(gs), m)); o.frustumCulled = false; return o;
}
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

/* ---------- 空と海: 樹と同じ向きで半回転する ---------- */
function skyPlane() {
  const u = { ang: { value: 0 }, s: { value: 0 }, t: { value: 0 }, asp: { value: 1.5 }, cold: { value: 0 }, fin: { value: 0 }, iris: { value: 99 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=vec4(position.xy,.99999,1.); }', fragmentShader: `
varying vec2 p; uniform float ang,s,t,asp,cold,fin,iris;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 q=vec2(p.x*asp,p.y); if(length(q-vec2(0.,-.1))>iris) discard; float c0=cos(ang),s0=sin(ang); q=mat2(c0,-s0,s0,c0)*q;
 float ty=s+q.y*15./64.; float surf=${SURF.toFixed(2)}+.006*sin(q.x*7.+t*1.6)+.004*sin(q.x*17.-t*2.3);
 vec3 sea=mix(vec3(.001,.002,.012),vec3(.004,.03,.075),smoothstep(0.,.3,ty)); sea=mix(sea,vec3(.01,.2,.24),smoothstep(.28,.5,ty));
 float ray=pow(.5+.5*sin(q.x*5.+vn(vec2(q.x*2.,t*.15))*4.+q.y*.8),5.); sea+=vec3(.02,.14,.13)*ray*smoothstep(.15,.5,ty);
 float ca=abs(vn(q*5.+vec2(t*.2,t*.1))-vn(q*5.-vec2(t*.15,-t*.2)+9.)); sea+=vec3(.05,.3,.3)*smoothstep(.07,0.,ca)*smoothstep(.38,.5,ty);
 vec3 air=mix(vec3(.9,.3,.05),vec3(.42,.035,.07),smoothstep(.515,.575,ty)); air=mix(air,vec3(.006,.11,.17),smoothstep(.575,.66,ty)); air=mix(air,vec3(.02,.03,.17),smoothstep(.68,.77,ty)); air=mix(air,vec3(.11,.018,.19),smoothstep(.79,.87,ty)); air=mix(air,vec3(.004,.008,.05),smoothstep(.93,1.08,ty));
 float cl=vn(vec2(q.x*1.7+t*.03,ty*38.))*vn(vec2(q.x*4.1,ty*80.)); air=mix(air,air*1.8+vec3(.12,.09,.08),smoothstep(.3,.65,cl)*.5*smoothstep(.95,.6,ty));
 vec2 w=vec2(q.x*1.5+t*.04,ty*9.); float fb=vn(w)*.55+vn(w*2.3+5.)*.3+vn(w*5.1)*.15, puff=smoothstep(.54,.66,fb)*smoothstep(surf+.03,surf+.1,ty)*smoothstep(.98,.82,ty); air=mix(air,mix(air*2.2+vec3(.2,.16,.13),air*1.2+vec3(.02),smoothstep(.55,.8,fb+.1*vn(w*3.))),puff*.7);
 vec2 sp=vec2(.55,(.66-s)*64./15.); float d=distance(q,sp); air+=vec3(1.,.6,.2)*(.3*exp(-d*3.4))+vec3(1.5,1.2,.6)*smoothstep(.15,.13,d);
 float a=atan(q.y-sp.y,q.x-sp.x); air+=vec3(1.,.55,.15)*.08*pow(.5+.5*sin(a*18.+t*.1),3.)*exp(-d*1.4);
 vec2 g=q*22.,i=floor(g),o=fract(g)-.5; float st=step(.9,h2(i))*smoothstep(.16,0.,length(o)); air+=vec3(1.,.9,.7)*st*smoothstep(.76,.95,ty)*(.6+.4*sin(t*2.+h2(i)*40.));
 vec3 c=mix(sea,air,smoothstep(surf-.004,surf+.004,ty));
 c+=vec3(.9,1.,.9)*exp(-abs(ty-surf)*160.)*.8;
 // 命が昇る筋。向きは樹の先
 for(int k=0;k<2;k++){ float fk=float(k); vec2 gg=vec2(q.x*(11.+fk*9.),q.y*(1.6+fk)-t*(.5+.35*fk)); vec2 ii=floor(gg),ff=fract(gg); float h=h2(ii+fk*31.); float line=step(.86,h)*smoothstep(.09,0.,abs(ff.x-.5))*smoothstep(0.,.55,ff.y)*smoothstep(1.,.7,ff.y);
  c+=line*mix(vec3(.1,.5,.55),vec3(.9,.55,.15),smoothstep(surf,surf+.1,ty))*(.55-.2*fk); }
 c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.6,.75,1.15),cold*.85);
 if(fin>0.){ float y=p.y, wv=sin(p.x*asp*9.+t+sin(y*30.))*.5+.5;
  vec3 f=mix(vec3(.002,.012,.05),vec3(.008,.11,.2),smoothstep(-1.,-.5,y)); f+=vec3(.03,.2,.22)*pow(wv,8.)*smoothstep(-.45,-.62,y)*(.5+.5*sin(y*60.));
  f=mix(f,vec3(.75,.27,.05),smoothstep(-.56,-.44,y)); f=mix(f,vec3(.3,.035,.1),smoothstep(-.4,-.05,y)); f=mix(f,vec3(.04,.02,.12),smoothstep(-.05,.35,y)); f=mix(f,vec3(.002,.004,.022),smoothstep(.35,.75,y));
  vec2 gg=vec2(p.x*asp,y)*26.; float hh=h2(floor(gg)+3.); f+=vec3(1.,.95,.8)*step(.9,hh)*smoothstep(.2,0.,length(fract(gg)-.5))*smoothstep(.05,.5,y)*(.7+.5*sin(t*2.+hh*50.));
  c=mix(c,f,fin); }
 gl_FragColor=vec4(c,1.); }` });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); o.frustumCulled = false; o.renderOrder = -10; o.u = u; return o;
}

/* ---------- 焼き物の地: 縄目と渦 ---------- */
let CLAYPIC;
const clayPic = () => (CLAYPIC ||= canvasTex(1024, (g, s) => {
  const r = rng(9); g.fillStyle = '#d9d2cc'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(80,40,20,.10)' : 'rgba(255,250,240,.16)'; g.beginPath(); g.arc(r() * s, r() * s, 2 + r() * 9, 0, TAU); g.fill(); }
  g.lineCap = 'round';
  const cord = (y) => { for (let x = 0; x < s; x += 32) { g.strokeStyle = 'rgba(70,34,18,.62)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y - 22); g.quadraticCurveTo(x + 30, y - 6, x + 22, y + 22); g.stroke(); g.strokeStyle = 'rgba(255,250,238,.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 10, y - 20); g.quadraticCurveTo(x + 40, y - 4, x + 32, y + 20); g.stroke(); } };
  for (const y of [40, 512, 984]) cord(y);
  const swirlAt = (x, y, R, d) => { for (const [off, col, w] of [[0, 'rgba(66,30,16,.7)', 16], [-5, 'rgba(255,248,234,.75)', 6]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 90, a = d * u * 2.4 * TAU, q = R * (1 - 0.86 * u); g[i ? 'lineTo' : 'moveTo'](x + cos(a) * q + off, y + sin(a) * q + off); } g.stroke(); } };
  for (let i = 0; i < 4; i++) { swirlAt(128 + i * 256, 276, 150, i % 2 ? 1 : -1); swirlAt(i * 256, 748, 150, i % 2 ? -1 : 1); }
}));
const clay = (o = {}) => phys({ map: clayPic(), bumpMap: clayPic(), bumpScale: 3, roughness: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.35, vertexColors: true, emissive: lin('#ffffff'), emissiveMap: clayPic(), emissiveIntensity: 0.02, ...o });
const mixHex = (a, b, t) => '#' + C.set(a).lerp(new THREE.Color(b), clamp(t)).getHexString();
const PAINT = {
  root: (u, v) => (abs(v - 0.5) > 0.38 ? GRN : (u * 16) % 1 < 0.14 ? OCH : '#b8562c'),
  back: (u, v) => (abs(v - 0.5) > 0.4 ? YEL : (u * 7 + abs(v - 0.5) * 0.9) % 1 < 0.2 ? '#1c3aa0' : abs(v - 0.5) < 0.13 ? '#e0701e' : '#c8481e'),
  spiral: (u, v) => (abs(v - 0.5) > 0.38 ? YEL : (u * 26 + abs(v - 0.5) * 3) % 1 < 0.5 ? '#1a7fa8' : '#14a070'),
  bone: (u, v) => (abs(v - 0.5) > 0.4 ? '#2448b8' : (u * 14) % 1 < 0.16 ? '#f0b030' : '#fff0c8'),
  cold: (u, v) => (abs(v - 0.5) > 0.36 ? '#3a62c0' : (u * 11) % 1 < 0.14 ? '#f0c860' : '#f6f6ea'),
  beast: (u, v) => (abs(v - 0.5) > 0.4 ? '#8a3a10' : mixHex('#fff0b8', '#f4b838', 0.5 + 0.5 * sin(u * 61 + sin(v * 19) * 2))),
  neck: (u, v) => (abs(v - 0.5) > 0.38 ? '#d8301c' : (u * 12 + abs(v - 0.5) * 2) % 1 < 0.3 ? '#f6b21a' : '#fff0c4'),
  shoot: (u, v) => (abs(v - 0.5) > 0.34 ? '#2c9a3c' : '#fff2b8'),
};

/* ---------- まとめ焼き(光を受ける手前の飾り) ---------- */
function lump(list, mat) {
  const gs = list.map((q) => {
    const g = q.g.index ? q.g.toNonIndexed() : q.g.clone(); if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, col = new Float32Array(n * 3); C.set(q.c); for (let i = 0; i < n; i++) col.set([C.r, C.g, C.b], i * 3);
    const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); return o;
  });
  return shade(new THREE.Mesh(mergeGeometries(gs), mat));
}
const glaze = () => phys({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide });
const lamp = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
function figures(list, group) {
  const a = list.filter((q) => q.k < 0.9), b = list.filter((q) => q.k >= 0.9);
  if (a.length) group.add(lump(a, glaze()));
  if (b.length) { const m = lump(b, lamp()); m.castShadow = m.receiveShadow = false; group.add(m); }
  return group;
}
// 画面の手前を向けて置く。hang は逆さ吊り
function place(out, kind, c, d, at, s, hang = false, yaw = PI / 4) {
  const M = new THREE.Matrix4().compose(V3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, hang ? PI : 0, 'YXZ')), V3(s, s, s));
  for (const q of creature(kind, c, d)) out.push({ g: q.g.clone().applyMatrix4(M), c: q.c, k: q.k });
}

/* ---------- 手前の飾り: 前半は上に立ち、水面の先は逆さに下がる ---------- */
function nearby(kit) {
  const up = new Parts(), far = new Parts(), a = up.a, b = far.a;
  const stalk = (p, x, y, z, hang, c) => { const d = hang ? 1 : -1; p.tube([[x, y, z], [x + 0.35, y + d * 0.9, z - 0.2], [x - 0.5, y + d * 1.9, z - 0.6], [x - 1.5, y + d * 2.6, z - 1.1], [x - 1.7, y + d * 1.9, z - 1.1]], 0.2, 0.05, c, 0.1, 24, 7); p.spiral(x, y + d * 0.7, z + 0.2, 0.36, 2, 0.06, hang ? YEL : OCH, 1); };
  // 海の底と根
  for (const [k, c, d, x, y, z, s] of [['radio', BLU, SKY, 27.2, 1.6, 59.5, 0.5], ['sun', GRN, YEL, 33, 0.4, 56, 0.45], ['jelly', SKY, RED, 33, 3.4, 49.5, 0.65], ['lily', RED, YEL, 27.2, 1.1, 46.5, 0.65],
    ['lily', GRN, YEL, 27.4, 0.8, 42, 0.55], ['jelly', BLU, YEL, 33.2, 5.8, 39.5, 0.7]]) { place(a, k, c, d, [x, y, z], s); stalk(up, x, y - s * 1.1, z, false, CLAY); }
  // 三葉虫と巻貝の道
  for (const [k, c, d, x, y, z, s] of [['ammon', RED, YEL, 24, 4.8, 38.8, 0.75], ['shell', RED, YEL, 25, 5.0, 32.2, 0.5], ['trilo', GRN, YEL, 21.4, 4.6, 31.6, 0.6]]) { place(a, k, c, d, [x, y, z], s); stalk(up, x, y - s * 1.1, z, false, CLAY); }
  for (let i = 0; i < 7; i++) { const u = i / 7, x = lerp(26.2, 24, u), z = lerp(39.2, 34.6, u), y = lerp(4.1, 4.5, u); for (const s of [-1, 1]) up.tube([[x + s * 1.0, y - 0.2, z], [x + s * 1.8, y - 0.35, z + 0.15], [x + s * 2.0, y - 1.0, z + 0.3]], 0.14, 0.04, i % 2 ? OCH : RED, 0.1, 8, 5); }
  // 魚の渦
  for (let i = 1; i < 12; i += 2) { const t = i / 12, q = TAU * t, R = 6.3, x = 13 - R * sin(q), z = 29.8 - 3 * t + R * cos(q), y = 5.4 + 4.8 * t + 0.6 * sin(i * 2.3); place(a, i % 4 === 3 ? 'armor' : 'fish', [BLU, RED, YEL, GRN][i % 4], [YEL, YEL, RED, YEL][i % 4], [x, y, z], 0.42, false, -q); }
  // 水面の手前: 両生類
  place(a, 'amphi', GRN, YEL, [9.2, 10.1, 27.8], 0.95); stalk(up, 9.2, 9.2, 27.8, false, CLAY);
  // ここから先は逆さ
  const hang = (k, c, d, x, y, z, s) => { place(b, k, c, d, [x, y, z], s, true); stalk(far, x, y + s * 1.1, z, true, CLAY); };
  hang('wing', RED, YEL, -2.6, 13.6, 27, 0.6); hang('rex', RED, YEL, 5.6, 11.4, 34.5, 0.65); hang('wing', BLU, YEL, 5.4, 13.4, 41, 0.55);
  hang('deer', GRN, YEL, -8.6, 9.6, 46, 0.6); hang('ape', CLAY, YEL, -0.8, 6.0, 74, 0.6); hang('ape', RED, BLU, 5.8, 4.8, 77, 0.55); hang('deer', OCH, BLU, 6.6, 3.6, 84, 0.55); hang('fish', BLU, YEL, 6.4, 2, 87, 0.5);
  // 水面の先の台は、生成りに金の輪
  for (const [x, z, w, d, y] of [[-1, 23, 5, 5, 13.4], [-7, 48, 4, 3, 11.6], [-8, 63, 4, 3, 10.2], [1, 81, 4, 3, 6]]) {
    const pad = shade(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.16, d - 0.16), clay({ vertexColors: false, color: '#fff0c8', emissiveIntensity: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }))); pad.rotation.x = -PI / 2; pad.position.set(x + w / 2, y + 0.008, z + d / 2); pad.castShadow = false; kit.group.add(pad);
    far.geo(new THREE.TorusGeometry(min(w, d) * 0.42, 0.045, 5, 40), '#f0a818', 0.95, [x + w / 2, y + 0.015, z + d / 2], 1, [PI / 2, 0, 0]);
  }
  // 骨の橋の肋骨と尾
  for (let i = 0; i < 10; i++) { const u = i / 9, z = lerp(31.5, 44, u), x = lerp(2, 0.2, max(0, u - 0.65) * 2.4), y = lerp(13.1, 12.1, u); for (const s of [-1, 1]) far.tube([[x + s * 1.2, y - 0.25, z], [x + s * 2.3, y - 0.8, z], [x + s * 1.9, y - 2.3, z + 0.2], [x + s * 0.7, y - 2.8, z + 0.3]], 0.2, 0.05, BONE, 0.2, 14, 6); far.ball(x, y - 0.55, z, 0.5, 0.35, 0.3, BONE, 0.2); }
  // 冷えこみ: 白い裸の小枝。上(海の側)へ垂れる
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = 52 + i * 0.7, x = -6 + s * 1.35, y = lerp(11.3, 10.2, i / 16); far.tube([[x, y - 0.3, z], [x + s * 0.8, y + 0.2, z + 0.2], [x + s * 1.1, y + 1.2 + (i % 3) * 0.3, z - 0.2]], 0.12, 0.02, '#b8c6e0', 0.2, 8, 5); far.tube([[x + s * 0.8, y + 0.2, z + 0.2], [x + s * 1.5, y - 0.4, z + 0.5]], 0.06, 0.01, '#b8c6e0', 0.2, 3, 4); }
  // 緑の苔は、水面の先では上(海の側)へなびく
  const r = rng(4);
  for (const s of kit.lv.sheets) for (let n = 0; n < s.pts.length; n += 5) { const p = s.pts[n], flipped = p[2] < 28 || (p[0] < 4 && p[2] > 27); if (r() < 0.55) continue; const q = flipped ? far : up, d = flipped ? 1 : -1; q.tube([[p[0], p[1] - 0.15, p[2]], [p[0] + 0.15, p[1] - 0.15 + d * 0.5, p[2] + 0.1], [p[0] - 0.1 + (flipped ? -0.3 : 0), p[1] - 0.15 + d * (0.9 + r() * 0.6), p[2]]], 0.07, 0.01, flipped ? '#7fd85a' : '#1f8a6a', 0.2, 5, 4); }
  kit.group.add(figures(a, new THREE.Group()), figures(b, new THREE.Group()));
}

/* ---------- 場所ごとの主役: 丸みのある大きな体。玉が近づくと動く ---------- */
function part(build, at = [0, 0, 0]) {
  const p = new Parts(); build(p);
  const g = figures(p.a.map((q) => ({ g: q.g.translate(-at[0], -at[1], -at[2]), c: q.c, k: q.k })), new THREE.Group()); g.position.set(...at); return g;
}
const HERO = {
  trilo(o) {
    const c = '#f09a28', d = '#1c46c8';
    o.add(part((p) => {
      p.big(0, 0.85, 0, 1.15, 0.7, 0.55, c, 0.15); p.big(0, 0.8, 0.32, 0.5, 0.52, 0.42, '#ffc040', 0.2);
      p.tube([[-1.55, -0.35], [-1.3, 0.6, 0.1], [-0.7, 1.45, 0.15], [0, 1.62, 0.15], [0.7, 1.45, 0.15], [1.3, 0.6, 0.1], [1.55, -0.35]], 0.14, 0.14, d, 0.5, 30, 8);
      for (let i = 0; i < 7; i++) { const y = 0.2 - i * 0.27, w = 0.95 - i * 0.09; p.big(0, y, 0, w * 0.6, 0.17, 0.52 - i * 0.02, i % 2 ? c : '#ffc040', 0.15); for (const s of [-1, 1]) p.big(s * w * 0.8, y - 0.06, -0.04, w * 0.42, 0.12, 0.26, i % 2 ? RED : c, 0.2, [0, 0, -s * 0.32]).cone([s * w * 1.12, y - 0.16, 0], [s * (w * 1.12 + 0.3), y - 0.45, 0], 0.09, d, 0.5); p.ball(0, y, 0.52 - i * 0.02, 0.11, 0.08, 0.08, d, 0.9); }
      p.big(0, -1.72, 0, 0.42, 0.32, 0.26, d, 0.3);
      for (const s of [-1, 1]) { p.big(s * 0.62, 1.02, 0.42, 0.27, 0.27, 0.24, '#fff6d0', 1.0).big(s * 0.62, 1.0, 0.62, 0.13, 0.15, 0.1, DARK, 0); }
    }));
    const feel = [-1, 1].map((s) => part((p) => p.tube([[s * 0.3, 1.4, 0.2], [s * 0.8, 2.0, 0.3], [s * 1.5, 2.1, 0.3], [s * 1.9, 1.75, 0.3]], 0.085, 0.02, RED, 0.9, 20, 6), [s * 0.3, 1.4, 0.2]));
    const legs = [-1, 1].map((s) => part((p) => { for (let i = 0; i < 6; i++) p.tube([[s * 0.5, 0.15 - i * 0.28, -0.2], [s * (1.4 - i * 0.08), 0.0 - i * 0.3, -0.15], [s * (1.6 - i * 0.08), -0.35 - i * 0.3, -0.05]], 0.08, 0.03, '#c8501c', 0.3, 8, 5); }, [s * 0.4, -0.5, 0]));
    o.add(...feel, ...legs);
    return (t, k) => { feel.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * sin(t * 2.2 + i) * (0.08 + 0.3 * k); }); legs.forEach((f, i) => { f.rotation.z = sin(t * (2 + 7 * k) + i * PI) * (0.03 + 0.14 * k); }); };
  },
  fish(o) {
    const c = '#2a62d8', d = '#ffd030';
    o.add(part((p) => {
      p.big(-0.15, 0, 0, 1.45, 0.78, 0.55, c, 0.2); p.big(0.95, 0.02, 0, 0.75, 0.72, 0.6, '#e8702a', 0.15);
      p.big(1.35, -0.34, 0, 0.45, 0.2, 0.42, '#c8401c', 0.2); for (let i = 0; i < 5; i++) p.cone([1.1 + i * 0.15, -0.12 - i * 0.02, 0.42 - i * 0.04], [1.14 + i * 0.15, -0.36, 0.44 - i * 0.04], 0.07, '#fff6d0', 0.9);
      p.tube([[0.45, 0.68, 0.25], [0.3, 0.1, 0.56], [0.42, -0.6, 0.3]], 0.1, 0.1, d, 1.0, 14, 7);
      for (let i = 0; i < 4; i++) p.tube([[0.0 - i * 0.32, 0.7 - i * 0.08, 0.2], [-0.18 - i * 0.32, 0, 0.6 - i * 0.07], [0.0 - i * 0.32, -0.7 + i * 0.08, 0.2]], 0.07, 0.07, i % 2 ? SKY : d, 0.8, 12, 6);
      p.big(1.22, 0.24, 0.48, 0.22, 0.22, 0.16, '#fff6d0', 1.1).big(1.25, 0.23, 0.62, 0.11, 0.12, 0.08, DARK, 0);
      for (let i = 0; i < 6; i++) p.cone([0.5 - i * 0.3, 0.68 - abs(i - 1) * 0.04, 0], [0.25 - i * 0.3, 1.18 - i * 0.07, 0], 0.15, RED, 0.7);
    }));
    const tail = part((p) => { p.tube([[-1.3, 0], [-1.9, 0]], 0.36, 0.17, c, 0.25, 6, 8); p.slab([[-1.75, 0.1], [-2.6, 0.9], [-2.35, 0.05], [-2.55, -0.75], [-1.75, -0.12]], 0.18, RED, 0.5); for (let i = -2; i <= 2; i++) p.tube([[-1.85, 0, 0.14], [-2.45, i * 0.34, 0.14]], 0.04, 0.02, d, 1.1, 3, 4); }, [-1.35, 0, 0]);
    const fins = [1, -1].map((s) => part((p) => p.slab([[0.35, -0.45], [-0.45, -1.3], [-0.15, -0.55]], 0.14, d, 0.6, s * 0.4), [0.3, -0.45, s * 0.4]));
    o.add(tail, ...fins);
    return (t, k) => { tail.rotation.y = sin(t * (2.4 + 5 * k)) * (0.22 + 0.3 * k); fins.forEach((f, i) => { f.rotation.z = sin(t * (2 + 4 * k) + i) * (0.12 + 0.3 * k); }); };
  },
  sauro(o) {
    const c = '#35b04a', d = '#ffd030';
    o.add(part((p) => {
      p.big(-0.1, 0, 0, 1.3, 0.78, 0.68, c, 0.2); p.big(-0.1, -0.3, 0.1, 1.05, 0.52, 0.62, '#b8d838', 0.25);
      for (const [x, z] of [[-0.85, 0.38], [-0.45, -0.38], [0.45, 0.38], [0.85, -0.38]]) { p.tube([[x, -0.2, z], [x, -1.35, z]], 0.3, 0.22, c, 0.15, 4, 9); p.big(x + 0.05, -1.38, z, 0.27, 0.14, 0.27, '#1e7a3a', 0.2); }
      for (let i = 0; i < 6; i++) p.ball(-1.0 + i * 0.36, 0.42 - abs(i - 2.5) * 0.07, 0.6, 0.15, 0.15, 0.08, d, 0.95);
    }));
    const neck = part((p) => {
      p.tube([[0.8, 0.15], [1.55, 0.75], [1.75, 1.6], [2.0, 2.35]], 0.46, 0.2, c, 0.2, 30, 10); p.big(2.28, 2.5, 0, 0.5, 0.32, 0.3, c, 0.25); p.big(2.55, 2.38, 0, 0.3, 0.18, 0.24, '#b8d838', 0.25);
      p.big(2.3, 2.64, 0.24, 0.14, 0.14, 0.1, '#fff6d0', 1.1).big(2.33, 2.64, 0.33, 0.07, 0.08, 0.05, DARK, 0);
      for (let i = 0; i < 6; i++) p.cone([1.05 + i * 0.13, 0.65 + i * 0.32, 0], [0.62 + i * 0.16, 0.85 + i * 0.34, 0], 0.13, RED, 0.7);
    }, [0.85, 0.2, 0]);
    const tail = part((p) => { p.tube([[-1.1, 0], [-1.9, -0.05], [-2.6, 0.25], [-3.0, 0.85], [-2.7, 1.1]], 0.42, 0.05, c, 0.2, 30, 9); for (let i = 0; i < 4; i++) p.ball(-1.5 - i * 0.4, i * 0.14, 0.34 - i * 0.07, 0.1, 0.1, 0.06, d, 0.95); }, [-1.15, 0, 0]);
    o.add(neck, tail);
    return (t, k) => { neck.rotation.z = sin(t * 1.3) * 0.06 + k * (0.16 + 0.14 * sin(t * 3)); neck.rotation.y = k * -0.35; tail.rotation.z = sin(t * (1.5 + 2.5 * k)) * (0.08 + 0.2 * k); };
  },
  mammoth(o) {
    const c = '#b04a1c';
    const hair = (p, x0, x1, y, z, len, n) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n); p.tube([[x, y, z], [x - 0.1, y - len * 0.6, z + 0.14], [x - 0.02, y - len - 0.22 * (i % 3), z + 0.06]], 0.085, 0.012, ['#e8902c', '#d8601c', '#ffb844'][i % 3], 0.35, 8, 4); } };
    o.add(part((p) => {
      p.big(-0.25, 0.05, 0, 1.45, 1.0, 0.8, c, 0.2); p.big(0.45, 0.45, 0, 0.9, 0.85, 0.72, c, 0.2);
      hair(p, -1.55, 0.9, 0.35, 0.72, 1.0, 16); hair(p, -1.4, 0.7, -0.15, 0.7, 0.95, 13); hair(p, -1.1, 1.0, 0.9, 0.55, 0.7, 11);
      for (const [x, z] of [[-1.05, 0.42], [-0.55, -0.42], [0.35, 0.42], [0.85, -0.42]]) { p.tube([[x, -0.4, z], [x, -1.45, z]], 0.36, 0.28, '#7a2e14', 0.15, 4, 9); for (let i = -1; i <= 1; i++) p.ball(x + i * 0.14, -1.52, z + 0.24, 0.08, 0.07, 0.06, BONE, 0.6); }
      p.tube([[-1.55, 0.3], [-1.95, -0.1], [-1.9, -0.6]], 0.14, 0.03, '#e8902c', 0.3, 10, 6);
    }));
    const head = part((p) => {
      p.big(1.45, 0.45, 0, 0.66, 0.78, 0.6, c, 0.25); p.big(1.3, 1.1, 0, 0.45, 0.35, 0.42, '#e8902c', 0.3); p.big(1.1, 0.42, 0.52, 0.3, 0.5, 0.14, '#d8601c', 0.35);
      p.big(1.78, 0.62, 0.48, 0.15, 0.15, 0.1, '#fff6d0', 1.1).big(1.82, 0.61, 0.57, 0.08, 0.09, 0.05, DARK, 0);
      for (const z of [0.46, -0.3]) p.tube([[1.75, 0, z], [2.0, -0.85, z + 0.12], [2.65, -0.95, z + 0.2], [3.05, -0.3, z + 0.2], [2.85, 0.15, z + 0.2]], 0.16, 0.025, '#fff2d0', 0.75, 30, 8);
      hair(p, 1.0, 1.6, 0.05, 0.5, 0.7, 4);
    }, [1.0, 0.5, 0]);
    const trunk = part((p) => p.tube([[1.95, 0.35, 0.15], [2.3, -0.3, 0.3], [2.28, -1.05, 0.3], [2.55, -1.5, 0.3], [2.9, -1.3, 0.3]], 0.33, 0.09, c, 0.25, 30, 9), [1.95, 0.35, 0.15]);
    head.add(trunk); trunk.position.sub(head.position); o.add(head);
    return (t, k) => { head.rotation.z = sin(t * 1.1) * 0.04 + k * 0.12; trunk.rotation.z = sin(t * 1.7) * 0.1 + k * (0.55 + 0.35 * sin(t * 3.4)); };
  },
  family(o) {
    const limb = (p, a, b, c, r, col) => p.tube([a, b, c], r, r * 0.72, col, 0.55, 12, 8).big(c[0], c[1], c[2] || 0, r, r, r, col, 0.55);
    const body = (p, x, y, h, col, sash) => { p.big(x, y + h * 1.02, 0, h * 0.34, h * 0.36, h * 0.32, '#ffd890', 0.55); p.big(x, y + h * 0.32, 0, h * 0.3, h * 0.46, h * 0.24, col, 0.4); p.geo(new THREE.TorusGeometry(h * 0.29, h * 0.055, 6, 24), sash, 0.9, [x, y + h * 0.2, 0], [1, 0.8, 1], [PI / 2, 0, 0]);
      for (const s of [-1, 1]) { p.ball(x + s * h * 0.12, y + h * 1.06, h * 0.31, h * 0.055, h * 0.07, h * 0.04, DARK, 0); limb(p, [x + s * h * 0.14, y - h * 0.05], [x + s * h * 0.2, y - h * 0.55, 0.05], [x + s * h * 0.24, y - h * 1.05, 0.1], h * 0.13, col); }
      p.tube([[x - h * 0.1, y + h * 0.9, h * 0.3], [x, y + h * 0.85, h * 0.33], [x + h * 0.1, y + h * 0.9, h * 0.3]], h * 0.028, h * 0.028, RED, 0.9, 8, 5);
      p.spiral(x, y + h * 1.36, 0, h * 0.18, 1.6, h * 0.07, sash, 0.8); };
    o.add(part((p) => { body(p, -0.55, 0.15, 1.45, '#e8481c', '#ffd030'); limb(p, [-0.2, 0.9], [0.3, 0.45, 0.15], [0.68, 0.2, 0.2], 0.15, '#ffd890'); }));
    const arm = part((p) => limb(p, [-0.9, 0.9], [-1.6, 1.3, 0.1], [-1.75, 2.1, 0.15], 0.16, '#ffd890'), [-0.9, 0.9, 0]);
    const kid = part((p) => { body(p, 1.3, -0.35, 0.8, '#2a78e0', '#fff2a0'); limb(p, [1.1, 0.05], [0.88, 0.05, 0.15], [0.68, 0.2, 0.2], 0.09, '#ffd890'); limb(p, [1.5, 0.05], [1.9, 0.35], [1.95, 0.85], 0.09, '#ffd890'); }, [0.68, 0.2, 0.2]);
    o.add(arm, kid);
    return (t, k) => { arm.rotation.z = sin(t * (1.6 + 3.5 * k)) * (0.08 + 0.4 * k); kid.rotation.z = sin(t * (2 + 3 * k) + 1) * (0.04 + 0.14 * k); };
  },
};
// kind, 位置, 大きさ, 逆さ吊り
const HEROES = [['trilo', [26.6, 0, 51.8], 1.6, false], ['fish', [14, 4.4, 28.6], 1.45, false], ['sauro', [1.6, 8.8, 40.3], 1.3, false], ['mammoth', [-4.7, 7.6, 50.8], 1.3, false], ['family', [-0.3, 5.6, 84.2], 1.5, false]];
function heroes(kit) {
  const p = new Parts();
  for (const [kind, at, s, hang] of HEROES) {
    const o = new THREE.Group(), body = new THREE.Group(), tick = HERO[kind](body);
    o.add(body); o.position.set(...at); o.scale.setScalar(s); o.rotation.set(0, PI / 4, hang ? PI : 0, 'YXZ'); kit.group.add(o);
    // 支える茎。逆さのものは上(海の側)から下がる
    if (kind !== 'fish') { const [x, y, z] = at, u = hang ? 1 : -1, h = s * 1.5; p.tube([[x, y + u * h * 0.7, z - 0.4], [x + 0.4, y + u * (h + 1.2), z - 0.8], [x - 0.9, y + u * (h + 2.6), z - 1.4], [x - 2.2, y + u * (h + 3), z - 2]], 0.3, 0.07, CLAY, 0.1, 30, 8); }
    kit.anim.push((t, w) => {
      const b = w.ball, k = S(11, 4.5, hypot(b.x - at[0], b.z - at[2]));
      tick(t, k); body.position.y = sin(t * 1.4 + at[2]) * 0.06 + k * abs(sin(t * 3.2)) * 0.12; body.rotation.z = k * 0.07 * sin(t * 2.6);
      if (kind === 'fish') { o.position.set(at[0] + sin(t * 0.5) * 0.7, at[1], at[2] + cos(t * 0.5) * 0.5); o.rotation.y = PI / 4 + 0.35 * sin(t * 0.5 + 1) + 0.25 * k; }
    });
  }
  kit.group.add(figures(p.a, new THREE.Group()));
}

/* ---------- 水面を割るとき、玉と一緒に上へ流れ落ちるしずく・泡・小魚 ---------- */
let spray = 0;
function splash(kit) {
  const r = rng(21), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const fishGeo = mergeGeometries(creature('fish', '#ffffff', '#ffffff').map((c) => { const g = c.g.index ? c.g.toNonIndexed() : c.g.clone(); if (!g.attributes.normal) g.computeVertexNormals(); const col = new Float32Array(g.attributes.position.count * 3); C.set(c.c === DARK ? DARK : '#ffffff'); for (let i = 0; i < col.length; i += 3) col.set([C.r, C.g, C.b], i); const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); return o; }));
  const kinds = [
    { n: 130, geo: BEAD, mat: new THREE.MeshBasicMaterial({ color: '#d8fbff', transparent: true, opacity: 0.9 }), size: [0.05, 0.11], tall: 3.6, speed: 0.75 },
    { n: 55, geo: BALL, mat: new THREE.MeshBasicMaterial({ color: '#8ff0ff', transparent: true, opacity: 0.42, depthWrite: false }), size: [0.1, 0.34], tall: 1, speed: 0.4 },
    { n: 16, geo: fishGeo, mat: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), size: [0.24, 0.4], tall: 0, speed: 0.45 },
  ].map((k) => {
    const im = fx(new THREE.InstancedMesh(k.geo, k.mat, k.n)); im.frustumCulled = false; im.visible = false; kit.group.add(im);
    if (!k.tall) for (let i = 0; i < k.n; i++) im.setColorAt(i, C.set([SKY, YEL, '#ff7a30', GRN][i % 4]));
    return { ...k, im, sd: Array.from({ length: k.n }, () => [r(), r() * TAU, 1 + r() * r() * 3.2, r()]) };
  });
  kit.anim.push((t, w) => {
    const b = w.ball, on = spray > 0.01 && !b.dead;
    for (const k of kinds) {
      k.im.visible = on; if (!on) continue;
      k.sd.forEach(([a, ang, rad, c], i) => {
        const u = (a + t * k.speed * (0.8 + 0.4 * c)) % 1, v = lerp(k.size[0], k.size[1], c) * spray * min(1, 4 * u, 4 * (1 - u));
        q.setFromEuler(e.set(0, k.tall ? 0 : PI / 4, k.tall ? 0 : PI / 2 + 0.25 * sin(t * 9 + i), 'YXZ'));
        M.compose(V3(b.x + cos(ang) * rad, b.y - 6 + 13 * u * u * 0.4 + 13 * u * 0.6, b.z + sin(ang) * rad), q, V3(v, v * (k.tall || 1), v)); k.im.setMatrixAt(i, M);
      });
      k.im.instanceMatrix.needsUpdate = true;
    }
  });
}

/* ---------- 動くもの ---------- */
function mover(m, kit) {
  const g = new THREE.Group();
  if (m.type === 'tray') {
    const p = new Parts(), pot = m.skin === 'breach', w = m.hw, d = m.hd;
    p.geo(BOX, pot ? OCH : GRN, 0.1, [0, -0.16, 0], [w * 2, 0.3, d * 2]);
    for (let i = 0; i < 3; i++) p.geo(new THREE.TorusGeometry(w * (0.3 + i * 0.25), 0.05, 5, 36), YEL, 1.2, [0, 0.01, 0], 1, [PI / 2, 0, 0]);
    if (pot) { p.ball(0, -0.5, 0, w * 1.15, 0.8, d * 1.15, RED, 0.1); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, x = cos(a) * w * 1.2, z = sin(a) * d * 1.2; p.tube([[x * 0.9, -0.5, z * 0.9], [x * 1.25, -0.1, z * 1.25], [x * 1.4, 0.3, z * 1.4], [x * 1.18, 0.45, z * 1.18]], 0.17, 0.04, i % 2 ? YEL : RED, i % 2 ? 1 : 0.2, 14, 6); p.spiral(x * 0.96, -0.55, z * 0.96, 0.25, 2, 0.04, BLU, 1); } }
    else { p.ball(0, -0.42, 0, w * 1.05, 0.55, d * 1.05, '#0f7a52', 0.1); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.tube([[x * w * 0.8, -0.35, z * d * 0.8], [x * w * 1.4, -0.45, z * d * 1.3], [x * w * 1.8, -0.75, z * d * 1.35]], 0.3, 0.08, OCH, 0.1, 10, 7); p.ball(-w * 1.45, -0.2, 0, 0.45, 0.36, 0.36, GRN, 0.2); p.eye(-w * 1.6, -0.02, 0.28, 0.1); }
    figures(p.a, g); kit.anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
  }
  if (m.type === 'hammer') {
    const p = new Parts();
    for (let i = 1; i < 6; i++) p.ball(0, -m.len * i / 6, 0, 0.24 - i * 0.012, 0.2, 0.24 - i * 0.012, BONE, 0.2);
    p.ball(0, -m.len, 0, m.r, m.r, m.r, OCH, 0.2); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; p.cone([cos(a) * m.r * 0.8, -m.len, sin(a) * m.r * 0.8], [cos(a) * m.r * 1.55, -m.len, sin(a) * m.r * 1.55], 0.11, BONE, 0.3); } p.spiral(0, -m.len, m.r * 1.0, m.r * 0.7, 2, 0.05, RED, 1.2);
    figures(p.a, g); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.z = m.th; });
    const o = new Parts(); o.tube([[m.x - 3, m.y - 4.2, m.z], [m.x - 2.6, m.y - 1, m.z], [m.x - 1.2, m.y + 0.5, m.z], [m.x, m.y, m.z]], 0.5, 0.16, BONE, 0.2, 24, 8); const all = new THREE.Group(); all.add(g, figures(o.a, new THREE.Group())); return all;
  }
  return null;
}
function float(f, kit) {
  const bubble = f.skin === 'bubble', n = bubble ? 60 : 50, r = rng(f.x * 7 + f.z), x = f.x + f.w / 2, z = f.z + f.d / 2, y0 = bubble ? -0.3 : -7, y1 = bubble ? f.y0 : f.y0 - 1;
  const mat = bubble ? new THREE.MeshPhysicalMaterial({ color: '#bff4ff', emissive: lin('#3fd8e8'), emissiveIntensity: 0.9, transparent: true, opacity: 0.45, roughness: 0.05 }) : new THREE.MeshBasicMaterial({ color: '#ffd45a' });
  const im = fx(new THREE.InstancedMesh(BEAD, mat, n)), M = new THREE.Matrix4(), sd = Array.from({ length: n }, () => [r(), r() * TAU, 0.2 + 0.8 * r(), r()]); im.frustumCulled = false;
  kit.anim.push((t) => { sd.forEach(([a, b, q, c], i) => { const u = (a + t * (bubble ? 0.22 + 0.1 * c : -0.1 - 0.05 * c) + 10) % 1, k = (bubble ? 0.04 + 0.14 * c : 0.03 + 0.06 * c) * min(1, 5 * u, 5 * (1 - u)); im.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x + cos(b + t * 0.7) * q * f.w * 0.48, lerp(y0, y1, u), z + sin(b + t * 0.7) * q * f.d * 0.48)); }); im.instanceMatrix.needsUpdate = true; });
  const o = new THREE.Group(); o.add(im);
  if (bubble) { const p = new Parts(); for (let i = 0; i < 3; i++) p.geo(new THREE.TorusGeometry(1.45 - i * 0.3, 0.09, 6, 40), [RED, YEL, BLU][i], i === 1 ? 1.2 : 0.2, [x, 0.06 + i * 0.03, z], 1, [PI / 2, 0, 0]); figures(p.a, o); }
  return o;
}

/* ---------- 玉の位置 → 樹の高さ ---------- */
const WAY = [[30, 61, 0.03], [30, 46, 0.1], [28, 40, 0.18], [23, 34, 0.27], [15, 34, 0.34], [9.5, 31, 0.45], [5.05, 31, SURF], [2, 27, SURF + 0.02], [2, 40, 0.62], [-6, 48, 0.69], [-6, 64, 0.765], [-6, 72, 0.83], [3, 81, 0.89], [3, 89.5, 0.95]];
function along(x, z) {
  let best = 1e9, s = 0;
  for (let i = 0; i < WAY.length - 1; i++) { const [ax, az, sa] = WAY[i], [bx, bz, sb] = WAY[i + 1], dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = hypot(x - ax - dx * u, z - az - dz * u); if (d < best) { best = d; s = lerp(sa, sb, u); } }
  return s;
}

const BREACH_CHECK = 4;
let sky, back, turn, scroll, parts, flip = 0, here = 0, done0 = 0, seen = null;
const SELF = {
  ground: -40, dust: [0.05, 0.3, '#ffdca0'], skirt: () => 0.6, thick: 0.34,
  floor: { main: ['#d8682c', '#b8481e'] }, rail: { color: '#f0a018', roughness: 0.35, clearcoat: 1 },
  mat(n) { return clay(n === 'bud' ? { emissiveIntensity: 0.12 } : n === 'bone' || n === 'cold' ? { emissiveIntensity: 0.0 } : {}); },
  side(n) { return phys({ color: n === 'bone' ? '#8a6a48' : n === 'cold' ? '#3a4868' : '#6a2414', roughness: 0.6, clearcoat: 0.3, side: THREE.DoubleSide, map: clayPic() }); },
  paint(s, u, v, p) {
    const k = s.skin || s.mat;
    if (k === 'bud') { const a = Math.atan2(p[2] - 89.5, p[0] - 3), q = hypot(p[0] - 3, p[2] - 89.5); return q > 3.1 ? YEL : (a / TAU * 10 + q * 0.5 + 10) % 1 < 0.5 ? '#3fae4a' : '#a6d832'; }
    return PAINT[k] ? PAINT[k](u, v) : '#c8602c';
  },
  mover, float,
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#04081a'); q.addColorStop(1, '#0c3048'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    sky = skyPlane(); kit.fixed.add(sky);
    const t = buildTree(); back = new THREE.Group(); turn = new THREE.Group(); scroll = new THREE.Group(); back.add(turn); turn.add(scroll); kit.fixed.add(back);
    // 描く直前のカメラに正対させる
    sky.onBeforeRender = (renderer, scene, cam) => {
      const D = cam.far - 70;
      back.parent.worldToLocal(cam.getWorldDirection(back.position).multiplyScalar(D).add(cam.position)); back.quaternion.copy(cam.quaternion); back.scale.setScalar(D * Math.tan(cam.fov * PI / 360) / 15); back.updateMatrixWorld(true);
    };
    const add = (o, order) => { o.renderOrder = order; scroll.add(o); return o; };
    const wood = add(baked(t.wood, () => true, 0.8), -9); wood.geometry.attributes.home.array.fill(0);
    const chunks = t.chunks.map((c) => ({ body: add(baked(c, (q) => q.k < 0.9, 0.85), -9), light: add(baked(c, (q) => q.k >= 0.9, 0.95), -9) }));
    const dead = add(baked(t.cold, () => true, 0.8), -9);
    // 消えた命が光の姿で戻る
    const ghost = add(baked(t.chunks[DEAD], (q) => q.c !== DARK, 1, true), -8); ghost.position.set(0, (0.765 - 0.63) * LEN, 2);
    { const c = ghost.geometry.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.7 + 0.05, c.getY(i) * 0.6 + 0.2, c.getZ(i) * 0.5 + 0.4); }
    parts = { wood, chunks, dead, ghost }; seen = null; done0 = 0;
    nearby(kit);
    // 玉の足元の濃い影と細い光の輪。模様の多い道でも玉を見失わない
    const ring = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (const [at, col] of [[0, 'rgba(10,2,0,.75)'], [0.5, 'rgba(10,2,0,.62)'], [0.6, 'rgba(255,250,215,.95)'], [0.72, 'rgba(255,250,215,.9)'], [0.8, 'rgba(10,2,0,.4)'], [1, 'rgba(10,2,0,0)']]) q.addColorStop(at, col); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    const halo = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ map: ring, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 }))); halo.renderOrder = 2; kit.group.add(halo);
    const up = V3(), Z = V3(0, 0, 1);
    kit.anim.push((time, w) => { const b = w.ball; halo.visible = !!b.ground && !b.dead && !w.done; up.set(b.nx, b.ny, b.nz); halo.quaternion.setFromUnitVectors(Z, up); halo.position.set(b.x, b.y, b.z).addScaledVector(up, -0.27); });
    const glow = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (const [at, col] of [[0, 'rgba(255,255,255,0)'], [0.46, 'rgba(255,255,255,0)'], [0.55, 'rgba(255,255,255,1)'], [0.66, 'rgba(255,252,235,.6)'], [1, 'rgba(255,240,200,0)']]) q.addColorStop(at, col); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    const rim = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthTest: false, depthWrite: false, fog: false }))); rim.scale.setScalar(1.12); rim.renderOrder = 8; kit.group.add(rim);
    kit.anim.push((time, w) => { const b = w.ball; rim.visible = !b.dead && !w.done; rim.material.opacity = lerp(0.45, 1, flip); rim.position.set(b.x, b.y, b.z); });
    splash(kit); heroes(kit);
    // 結びでは手前の装置を幕の向こうに沈め、樹だけを残す
    const veil = skyPlane(); veil.material.depthTest = true; veil.material.depthWrite = true; veil.material.depthFunc = THREE.AlwaysDepth; veil.renderOrder = 10; veil.visible = false; kit.fixed.add(veil);
    const words = [[256, 1024, (g) => ['次の命は、', 'なんだろう'].forEach((line, i) => [...line].forEach((ch, j) => g.fillText(ch, 186 - i * 118 + (ch === '、' ? 30 : 0), 130 + j * 118 + i * 90 - (ch === '、' ? 30 : 0))))], [1024, 160, (g) => g.fillText('次の命は、なんだろう', 512, 80)]].map(([cw, ch, draw]) => {
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 92px "Hiragino Mincho ProN", serif'; g.shadowColor = '#1a0410'; g.shadowBlur = 22; g.fillStyle = '#fff2c8'; draw(g); draw(g);
      const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; return map;
    });
    const say = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: words[0], transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }))); say.renderOrder = 20; back.add(say);
    parts.veil = veil; parts.say = say; parts.words = words; parts.course = kit.group;
  },
  goal(Q, { anim }) {
    const o = new THREE.Group(), x = Q.x + Q.w / 2, z = Q.z + Q.d / 2, p = new Parts();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = cos(a), s = sin(a); p.tube([[x + c * 3.3, Q.h + 0.2, z + s * 3.3], [x + c * 4.2, Q.h + 0.8, z + s * 4.2], [x + c * 3.9, Q.h + 2.1, z + s * 3.9], [x + c * 2.9, Q.h + 2.3, z + s * 2.9]], 0.34, 0.05, i % 2 ? '#3fae4a' : '#a6d832', 0.2, 16, 7); p.spiral(x + c * 2.2, Q.h + 0.06, z + s * 2.2, 0.01, 1, 0.01, YEL, 1); }
    for (let i = 0; i < 2; i++) p.geo(new THREE.TorusGeometry(1.4 + i * 0.5, 0.07, 6, 48), i ? RED : YEL, 1.3, [x, Q.h + 0.04, z], 1, [PI / 2, 0, 0]);
    figures(p.a, o); return o;
  },
  check(c, i, { anim }) {
    const x = c.x + c.w / 2, z = c.z + c.d / 2, q = min(c.w, c.d) * 0.3, p = new Parts(), o = new THREE.Group();
    p.geo(new THREE.TorusGeometry(q, 0.06, 6, 32), OCH, 0.2, [x, c.h + 0.03, z], 1, [PI / 2, 0, 0]); figures(p.a, o);
    const m = new THREE.MeshStandardMaterial({ color: '#40160a', emissive: lin('#ff8a1a'), emissiveIntensity: 0.3 }), f = new Parts(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, cx = x + cos(a) * q, cz = z + sin(a) * q; f.tube([[cx, c.h + 0.03, cz], [cx + cos(a) * 0.22, c.h + 0.2, cz + sin(a) * 0.22], [cx + cos(a) * 0.1, c.h + 0.46, cz + sin(a) * 0.1]], 0.09, 0.015, '#ffffff', 0, 6, 5); }
    const flame = lump(f.a, m); m.vertexColors = false; flame.castShadow = false; o.add(flame); anim.push((t, w) => { const on = w.checkIndex >= i; m.emissiveIntensity = on ? 2.6 + 0.5 * sin(t * 7 + i) : 0.25; flame.scale.set(1, 1, 1); }); return o;
  },
  mood(t, w, e) {
    const b = w.ball, dt = min(e.dt || 0.016, 0.1), jump = !seen || hypot(b.x - seen.x, b.z - seen.z) > 3; seen = { x: b.x, z: b.z };
    const m = w.movers.find((q) => q.skin === 'breach'), riding = w.checkIndex < BREACH_CHECK && m && (m.going || m.s === 1) && hypot(b.x - m.px, b.z - m.pz) < 1.5;
    const want = w.checkIndex >= BREACH_CHECK ? 1 : riding ? S(0.05, 0.95, (31 - m.pz) / 5) : 0;
    flip = jump ? want : flip + clamp(want - flip, -dt * 0.8, dt * 0.8);
    spray = jump ? 0 : riding ? 1 : max(0, spray - dt / 4);
    let s = along(b.x, b.z); if (riding) s = SURF + 0.02 * want; here = jump ? s : here + (s - here) * (1 - exp(-dt * 3));
    const cam = e.camera, A = cam.aspect, tall = A < 1;
    if (w.done && !done0) done0 = t; if (!w.done) done0 = 0;
    const fin = done0 ? t - done0 : -1, wide = fin < 0 ? 0 : S(0.9, 3.0, fin), cold = S(0.695, 0.735, here) * S(0.81, 0.775, here);
    // 結びでは引いて天地を戻し、根の海から空の芽までの 1 本を見せる
    const fit = tall ? 15 * A * 0.94 / 29 : min(0.242, 15 * A * 0.4 / 29), mid = tall ? 3 : 0.8, over = fin >= 0.9, size = over ? lerp(0.55, fit, wide) : 1;
    turn.rotation.z = over ? 0 : PI * flip; scroll.scale.setScalar(size); scroll.position.y = over ? mid - 28 * size : -here * LEN; spread.value = (tall ? 0 : 0.22) * wide;
    const u = sky.u; u.ang.value = PI * flip; u.s.value = here; u.t.value = t; u.asp.value = A; u.cold.value = fin < 0 ? cold : 0; u.fin.value = fin < 0 ? 0 : S(0.6, 1.8, fin);
    const { veil, say, words, course } = parts, open = fin >= 0.5;
    veil.visible = open; if (open) { for (const key in u) if (key !== 'iris') veil.u[key].value = u[key].value; veil.u.iris.value = 3.6 * S(0.5, 1.7, fin) ** 1.6; }
    course.visible = fin < 1.75;
    for (const m of [parts.wood, parts.dead, ...parts.chunks.flatMap((c) => [c.body, c.light])]) m.renderOrder = open ? 11 : -9; parts.ghost.renderOrder = open ? 12 : -8;
    const tallWords = !tall; say.material.map = words[tallWords ? 0 : 1]; say.scale.set(...(tallWords ? [3.3, 13.2, 1] : [13, 2.03, 1])); say.position.set(tallWords ? min(15 * A * 0.56, fit * 36 + 2.4) : 0, tallWords ? 2 : -10, 0);
    say.material.opacity = fin < 0 ? 0 : S(3.6, 4.6, fin); say.visible = say.material.opacity > 0;
    lamps.rise.value = fin < 0 ? -100 : lerp(-18, 76, clamp((fin - 1.9) / 2.8)); lamps.dim.value = fin < 0 ? 1 : over ? lerp(0.04, 0.24, S(0.9, 1.5, fin)) : lerp(1, 0.04, S(0.4, 0.9, fin)); lamps.glow.value = fin < 0 ? 1 : 1.75;
    // 遠くの樹は沈めて、手前の道と玉を立てる
    const far = lerp(0.85, 0.62, flip), done = fin >= 0.5;
    parts.chunks.forEach((c, i) => {
      // 冷えこみで古い命の灯が下から順に消え、結びで下からともり直す
      const [t0, t1] = ERA[i]; c.body.visible = c.light.visible = done || (t1 > here - 0.34 && t0 < here + 0.34);
      const off = done ? 0 : S(0.7 + i * 0.008, 0.712 + i * 0.008, here);
      c.light.material.color.setScalar(done ? 1 : (1 - 0.93 * off) * far); c.body.material.color.setScalar(done ? 1 : (1 - 0.72 * off) * far * 0.9);
    });
    parts.wood.material.color.setScalar(done ? 1 : far); parts.dead.material.color.setScalar(done ? 0.5 : far); parts.dead.visible = done || here > 0.66; parts.ghost.material.opacity = 0.4 * S(3.2, 4.8, fin); parts.ghost.visible = fin > 3.2;
    e.haze.color.set(flip < 0.5 ? '#0a3050' : here < 0.68 ? '#0c3a58' : here < 0.8 ? '#1a2460' : '#34145a'); e.haze.near = 9; e.haze.far = 40;
    e.sun.color.set(cold > 0.3 ? '#dce6ff' : flip > 0.5 ? '#fff4e0' : '#d8f0ff'); e.sun.intensity = lerp(2.3, 1.7, cold); e.sun.position.set(-20, 30, 16);
    e.fill.color.set(flip > 0.5 ? '#e0e8ff' : '#80c8ff'); e.fill.groundColor.set(flip > 0.5 ? '#b090ff' : '#402060'); e.fill.intensity = 0.7; e.rim.color.set(flip > 0.5 ? '#ffe8a0' : '#30d0c0');
    e.scene.environmentIntensity = 0.4; e.bloom.strength = 0.3 + (fin < 0 ? 0 : 0.2 * S(0, 1, fin));
  },
};
export default SELF;
