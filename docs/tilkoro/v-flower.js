// 種の一年。冬の土の中から、葉と池とひまわりを抜けて、秋の風に乗り、また花の丘へ。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const { PI, sin, cos, abs, max, min, hypot, exp, floor, sqrt, ceil } = Math, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color(), D = new THREE.Color();
const mix = (a, b, t) => '#' + C.set(a).lerp(D.set(b), clamp(t)).getHexString();
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const glow = (c, k) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(c), emissiveIntensity: k });
const mat = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.6, vertexColors: true, ...o });

/* ---------- まとめ焼き: 材質ごとに 1 つの網へ ---------- */
class Bag {
  constructor() { this.m = new Map(); }
  add(m, g, p = [0, 0, 0], r = [0, 0, 0], s = 1, col = '#fff') {
    return this.put(m, g, new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V3(...s) : V3(s, s, s)), col);
  }
  put(m, g0, M, col = '#fff') {
    const g = g0.clone().applyMatrix4(M), n = g.attributes.position.count, a = new Float32Array(n * 3);
    if (!g.index) g.setIndex([...Array(n).keys()]);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    C.set(col); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (this.m.get(m) || this.m.set(m, []).get(m)).push(g); return this;
  }
  into(group, cast = true) { for (const [m, list] of this.m) { const o = shade(new THREE.Mesh(mergeGeometries(list), m)); o.castShadow = cast; group.add(o); } return group; }
}
const G = {
  ball: new THREE.SphereGeometry(1, 12, 8), bead: new THREE.SphereGeometry(1, 6, 4), rod: new THREE.CylinderGeometry(1, 1, 1, 5),
  cone: new THREE.ConeGeometry(1, 1, 8), box: new THREE.BoxGeometry(1, 1, 1),
};
const curve = (p) => new THREE.CatmullRomCurve3(p.map((q) => V3(...q)));
const tube = (p, r, n = 24, m = 6) => new THREE.TubeGeometry(curve(p), n, r, m);
function many(geo, m, list, cast = true) {
  const o = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(({ p, r = [0, 0, 0], s = 1, c = '#fff' }, i) => { o.setMatrixAt(i, M.compose(V3(...p), q.setFromEuler(e.set(...r)), Array.isArray(s) ? V3(...s) : V3(s, s, s))); o.setColorAt(i, C.set(c)); });
  o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; return o;
}
// 付け根が原点、+x へ伸びる葉や花びら。cup で先が反り上がる
function blade(len, wid, cup = 0.3, n = 8, m = 4) {
  const P = [], I = [], uv = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const u = i / n, v = j / m * 2 - 1, w = sin(PI * min(0.96, u * 0.9 + 0.07)) * wid;
    P.push(u * len, cup * u * u * len + 0.25 * v * v * w, v * w); uv.push(u, j / m);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// インスタンス用。色は置くたびに付ける
const flat = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
// 葉脈を頂点色で描く
function veined(g) {
  const uv = g.attributes.uv, a = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) { const e = abs(uv.getY(i) - 0.5) * 2, u = uv.getX(i), k = e < 0.01 ? 1.7 : 0.55 + 0.35 * e + 0.3 * (Math.round(u * 12) % 2); a.set([k, k, k * 0.85], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const noise = (base, dots, n = 900, size = 7) => canvasTex(256, (g, s) => {
  const r = rng(7); g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[floor(r() * dots.length)]; g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * size, 1 + r() * size * 0.6, r() * PI, 0, TAU); g.fill(); }
});

/* ---------- 季節: 0 冬の土 1 春 2 夏 3 秋 4 宵 ---------- */
const SKY = [
  ['#1c1c3c', '#3a3050', '#6a4a50'], ['#6fb8f4', '#c4e8ff', '#fff4d8'], ['#2f8fe8', '#8fd4f8', '#e8fbe8'],
  ['#7a7ab8', '#ffb87a', '#ffe0a0'], ['#121650', '#5a3490', '#ff88b8'], ['#58a8f8', '#ffd0e4', '#fff6cc'],
];
const SUN = ['#c0c8ff', '#fff2d8', '#fff8e8', '#ffc080', '#c8a8ff', '#fff0d8'], POW = [1.9, 3.0, 3.3, 2.8, 1.7, 3.0];
const HAZE = ['#20243c', '#cfe8f8', '#c0ecec', '#f4c490', '#5a4088', '#ffe0e8'];
const seasonOf = (w) => {
  const b = w.ball; if (w.done) return 4;
  if (b.z < -15) return 4; if (b.z < 0.5) return 3 + S(-6, -15, b.z);
  if (b.z < 10 && b.x < -3) return 3; if (b.x < -2 && b.z < 16) return 2 + S(-2, -7, b.x);
  if (b.z < 36) return 1 + S(36, 31, b.z); return b.y < 5 && b.z > 49 ? S(0.5, 5, b.y) : 1;
};
const U = { hi: { value: lin(SKY[0][0]) }, mid: { value: lin(SKY[0][1]) }, low: { value: lin(SKY[0][2]) }, star: { value: 1 }, dusk: { value: 0 }, t: { value: 0 } };
function skyPlane() {
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,.99999,1.);}',
    fragmentShader: `uniform vec3 hi,mid,low;uniform float star,dusk,t;varying vec2 p;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      void main(){float y=p.y*.5+.5;y=mix(y,clamp((y-.66)*3.1,0.,1.),dusk);vec3 c=y<.55?mix(low,mid,smoothstep(0.,.55,y)):mix(mid,hi,smoothstep(.55,1.,y));
      vec2 q=p*vec2(40.,26.),i=floor(q);float s=step(.93,h(i))*smoothstep(.16,.02,length(fract(q)-.5))*(.6+.4*sin(t*2.+h(i+3.)*20.));
      c+=s*star*smoothstep(.2,.8,y);
      vec2 a=vec2(fwidth(p.y)/fwidth(p.x),1.);
      vec2 e=(p-vec2(.56,.84))*a;float g=smoothstep(.022,.004,length(e))+.7*smoothstep(.09,0.,abs(e.x)*7.+abs(e.y))+.7*smoothstep(.09,0.,abs(e.y)*7.+abs(e.x))+.25*smoothstep(.1,0.,length(e));
      vec2 m=(p-vec2(-.66,.83))*a;float cr=smoothstep(.066,.06,length(m))*smoothstep(.052,.062,length(m-vec2(.032,.018)));
      c+=dusk*(vec3(1.,.93,.8)*g+vec3(1.,.82,.45)*(cr+.2*smoothstep(.2,0.,length(m))));
      float cl=0.;for(int k=0;k<7;k++){vec2 o=vec2(fract(float(k)*.37+t*.004*(1.+float(k)*.1))*2.6-1.3,.25+.6*fract(float(k)*.61));vec2 d=(p-o)*vec2(2.6,7.);cl+=smoothstep(1.,.2,length(d));}
      c=mix(c,vec3(1.,.97,.95),clamp(cl,0.,1.)*.45*(1.-star));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); o.renderOrder = -10; o.frustumCulled = false; return o;
}

/* ---------- 地形: 足場の高さをなめらかにつないだ丘 ---------- */
const PLATS = [ // x0, z0, x1, z1, 地面の高さ
  [16, 52, 26, 62, -0.25], [16, 46, 22, 50, 5.7], [8, 39, 19, 46, 2.6], [-1, 23.5, 19, 35, 2.2], [6, 35, 13, 39, 4.5], [6, 19, 15, 24, 4.5],
  [5, 12, 13, 18, 2.4], [1, 13, 5, 16, 4.5], [-6, 10, -1, 15, 2], [-13, 1, -3, 8, 1.95], [-20, -10, -8, -2, 2.6], [-26, -26, -18, -19, 13.6], [-32, -37, -21, -27, 10.5],
  [30, 62, 38, 70, -0.6], [-30, 20, -18, 40, 4], [32, 20, 40, 40, 1], [-40, -50, -10, -42, 8],
];
// 小川の中心線と、そこからのおおよその距離
const brookZ = (x) => -7 - sin((x + 34) * 0.275) * 3.2 - (x + 34) * 0.06;
const brookD = (x, z) => (x < -34 || x > 18 ? 99 : abs(z - brookZ(x)) / hypot(1, (brookZ(x + 0.5) - brookZ(x - 0.5))));
const hill = (x, z) => rawHill(x, z) - 0.7 * S(2.3, 0.9, brookD(x, z));
const rawHill = (x, z) => {
  let sum = 0, w = 0, near = 99;
  for (const [x0, z0, x1, z1, h] of PLATS) { const d = hypot(max(x0 - x, 0, x - x1), max(z0 - z, 0, z - z1)), k = 1 / (d * d * d * d + 0.02); sum += h * k; w += k; near = min(near, d); }
  // 巣穴のまわりは土手
  const d = hypot(max(16 - x, 0, x - 26), max(52 - z, 0, z - 62)), bank = S(0.2, 1.4, d) * S(6.5, 3, d) * S(50.6, 52.4, z) * (z > 61 || x > 25 ? 0.7 : 2.3) * (x > 14 ? 1 : S(9, 13, x));
  return bank * (1 + 0.2 * sin(x * 2.1 + z * 1.7)) + sum / w + S(1, 5, near) * (sin(x * 0.7) * cos(z * 0.53) * 0.7 + sin(x * 0.23 + z * 0.31) * 0.6) - S(0.5, 3, near) * 0.35;
};
const inBurrow = (x, z) => x > 15 && x < 27 && z > 50.8 && z < 63;
const landColor = (x, y, z) => {
  const n = sin(x * 1.9 + sin(z * 1.3) * 2) * 0.5 + 0.5;
  if (inBurrow(x, z) && y < 1.2) return mix('#4a2e22', '#6a4230', n);
  if (z > 50.8) return mix(mix('#90a4d8', '#e0eaff', S(-0.5, 2, y) * 0.7 + n * 0.3), '#5a3c34', S(1.6, 0.4, hypot(max(16 - x, 0, x - 26), max(52 - z, 0, z - 62))));
  if (z > 49.6 && x > 13 && x < 30) return mix('#6a4028', '#94603c', S(-1, 5, y) + 0.2 * sin(y * 7));
  const wob = sin(x * 0.7) * 1.2 + sin(z * 0.9 + x * 0.4) * 0.8, summer = S(36, 39, z + wob), fall = Math.max(S(17, 13, z + wob) * S(0, -4, x + wob), S(7, 2, z + wob));
  // 秋の金色から、夕焼けの茜をはさんで宵の紫へ
  const bank = S(2.4, 1.0, brookD(x, z));
  const day0 = mix(mix(mix('#36a060', '#80cc58', n), mix('#6cb83c', '#a8e050', n), summer), mix('#c8862c', '#edbc48', n), fall), day = mix(day0, '#6a3830', bank), dk = S(-5, -23, z + wob);
  return dk < 0.5 ? mix(day, mix('#a83c58', '#d86868', n), dk * 2) : mix(mix('#a83c58', '#d86868', n), mix('#4a4488', '#8a5c9c', n), dk * 2 - 1);
};

function land(put) {
  const x0 = -44, x1 = 44, z0 = -54, z1 = 74, nx = 70, nz = 104, g = new THREE.PlaneGeometry(1, 1, nx, nz), P = g.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = lerp(x0, x1, P.getX(i) + 0.5), z = lerp(z0, z1, 0.5 - P.getY(i)), y = hill(x, z);
    P.setXYZ(i, x, y, z); C.set(landColor(x, y, z)); col.set([C.r, C.g, C.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const map = noise('#e4e4e4', ['#ffffff', '#c8c8c8', '#f4f4f4'], 700); map.repeat.set(30, 44);
  const o = shade(new THREE.Mesh(g, mat({ map, roughness: 0.95 }))); o.castShadow = false; put.add(o);
}

/* ---------- 木: 枝と、大きさのまちまちな葉のかたまり ---------- */
function tree(trunks, crown, r, x, y, z, s, c0, c1) {
  const up = V3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), top = V3(x, y + 1.7 * s, z);
  const limb = (a, b, w, c) => { const d = b.clone().sub(a), l = d.length(); e.setFromQuaternion(q.setFromUnitVectors(up, d.normalize())); trunks.push({ p: a.clone().addScaledVector(d, l / 2).toArray(), r: [e.x, e.y, e.z], s: [w, l, w], c }); };
  const clump = (p, k) => crown.push({ p: p.toArray(), r: [r() * 3, r() * 3, r() * 3], s: [k, k * 0.62, k * 0.85], c: mix(c0, c1, r()) });
  limb(V3(x, y, z), top, 0.14 * s, '#6a4430');
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + x, out = (0.7 + r() * 0.8) * s, from = V3(x, y + (1.0 + i * 0.17) * s, z), to = V3(x + cos(a) * out, y + (1.9 + r() * 1.3) * s, z + sin(a) * out);
    limb(from, to, 0.055 * s, '#7a5438');
    clump(to, (0.42 + r() * 0.3) * s);
    clump(to.clone().add(V3((r() - 0.5) * 1.1 * s, (r() - 0.3) * 0.6 * s, (r() - 0.5) * 1.1 * s)), (0.16 + r() * 0.2) * s);
  }
  limb(top, V3(x, y + 3.2 * s, z), 0.07 * s, '#7a5438'); clump(V3(x, y + 3.25 * s, z), 0.5 * s);
}

/* ---------- 草、木の葉、すすき、石 ---------- */
function scenery(k) {
  const r = rng(31), g = k.group, tufts = [], stones = [], leaves = [], blooms = [], shrooms = [], plumes = [], stalks = [], crown = [], trunks = [];
  const free = (x, z) => !PLATS.slice(0, 13).some(([a, b, c, d]) => x > a - 0.6 && x < c + 0.6 && z > b - 0.6 && z < d + 0.6);
  for (let n = 0; n < 1700; n++) {
    const x = -30 + r() * 62, z = -46 + r() * 114, y = hill(x, z), a = r() * TAU, s = 0.6 + r() * 0.8;
    if (inBurrow(x, z) || (x > -1 && x < 19 && z > 23.5 && z < 35)) continue;
    if (z > 50.8) { if (r() < 0.06 && free(x, z)) stones.push({ p: [x, y, z], r: [0, a, 0], s: [0.6 * s, 0.3 * s, 0.5 * s], c: '#f4f8ff' }); continue; }
    if (!free(x, z)) continue;
    const autumn = z < 15 && z > -14 && !(z > 8 && x > -2), dusk = z <= -14;
    if (autumn && r() < 0.35) { plumes.push({ x, y, z, a, s }); continue; }
    for (let i = 0; i < 3; i++) tufts.push({ p: [x + cos(a + i * 2) * 0.1, y, z + sin(a + i * 2) * 0.1], r: [0, a + i * 2.1, 1.0 + r() * 0.4], s: s * (0.7 + r() * 0.5), c: mix(...(dusk ? ['#5a58a8', '#a078c0'] : autumn ? ['#d89a30', '#f0c860'] : ['#4ca838', '#a8e860']), r()) });
    if (r() < 0.05) stones.push({ p: [x, y + 0.05, z], r: [r(), a, r()], s: 0.15 + r() * 0.25, c: mix('#9a9088', '#d8ccb8', r()) });
    if (autumn && r() < 0.2) leaves.push({ p: [x, y + 0.04, z], r: [0, a, 0], s: 0.8 + r(), c: ['#e0482c', '#f08830', '#f8c038'][floor(r() * 3)] });
    if (dusk && r() < 0.12) blooms.push({ p: [x, y + 0.45, z], s: 0.05 + r() * 0.04, c: '#fff0a0' });
    if (autumn && r() < 0.02) shrooms.push({ x, y, z, s });
  }
  // 大きな葉 (葉を渡る道の下と後ろ)、木
  const big = [];
  for (const [x, z, s, c] of [[12, 40, 1.2, '#48a040'], [16, 39.5, 1.5, '#58b044'], [6.5, 45, 1.3, '#3c9440'], [12.5, 46.5, 1, '#6cc04c'], [4.5, 38.5, 1.1, '#48a040'], [20.5, 40, 1.2, '#58b044'], [-2.5, 21, 1.3, '#3c9440'], [14.5, 11, 1.5, '#48a040'], [2, 8.5, 1.1, '#58b044']]) {
    const y = hill(x, z);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, h = 0.3 + r() * 1.0; big.push({ p: [x, y + h, z], r: [0, a, 0.15 + r() * 0.3], s: s * 1.5, c: mix(c, '#c8f070', r() * 0.3) }); stalks.push({ p: [x, y + h / 2, z], s: [0.08, h, 0.08], c: '#4a8830' }); }
  }
  for (const [x, z, s, kind] of [[10, 52, 1.1, 0], [30, 50, 1.4, 0], [29, 58, 1, 0], [13, 58, 1.2, 0], [28, 42, 1.3, 1], [-4, 36, 1.5, 1], [-6, 26, 1.2, 2], [24, 27, 1.1, 2], [-16, 12, 1.4, 3], [-2, -2, 1.2, 3], [-19, 2, 1.1, 3], [-5, -10, 1.3, 3], [-33, -20, 1.5, 4], [-14, -34, 1.6, 4], [-36, -38, 1.8, 4]]) {
    const y = hill(x, z);
    if (kind >= 3) {
      tree(trunks, crown, r, x, y, z, s, ...(kind === 3 ? ['#d83c28', '#f8b830'] : ['#8858a8', '#e890c0']));
      for (let i = 0; i < 16; i++) { const a = r() * TAU, d = r() * 2.4 * s, px = x + cos(a) * d, pz = z + sin(a) * d; leaves.push({ p: [px, hill(px, pz) + 0.05, pz], r: [0, a, 0], s: 0.7 + r() * 0.6, c: kind === 3 ? ['#e0482c', '#f08830', '#f8c038'][i % 3] : ['#c878d0', '#f0a0c8', '#9868b8'][i % 3] }); }
      continue;
    }
    trunks.push({ p: [x, y + 1.2 * s, z], s: [0.22 * s, 2.6 * s, 0.22 * s], c: '#7a5438' });
    if (!kind) for (let i = 0; i < 4; i++) { const a = i * 1.9; trunks.push({ p: [x + cos(a) * 0.5 * s, y + 2.4 * s, z + sin(a) * 0.5 * s], r: [sin(a) * 0.8, 0, -cos(a) * 0.8], s: [0.08 * s, 1.4 * s, 0.08 * s], c: '#8a6448' }); crown.push({ p: [x + cos(a) * s, y + 2.9 * s, z + sin(a) * s], s: 0.3 * s, c: '#f4f8ff' }); }
    else for (let i = 0; i < 9; i++) crown.push({ p: [x + (r() - 0.5) * 2.2 * s, y + (2.6 + r() * 1.2) * s, z + (r() - 0.5) * 2.2 * s], s: (0.55 + r() * 0.4) * s, c: mix(...[['#ffb8d0', '#fff0f4'], ['#3c9c40', '#90d858']][kind - 1], r()) });
  }
  const leafMat = flat({ side: THREE.DoubleSide, roughness: 0.55 }), low = new THREE.SphereGeometry(1, 7, 5), stick = new THREE.CylinderGeometry(1, 1, 1, 5);
  g.add(many(blade(0.5, 0.05, 0.15, 2, 1), leafMat, tufts, false), many(low, flat(), stones, false), many(blade(0.3, 0.14, 0.1, 3, 1), leafMat, leaves, false), many(veined(blade(2, 0.8, 0.2, 12, 4)), flat({ side: THREE.DoubleSide, roughness: 0.45, vertexColors: true }), big),
    many(stick, flat(), stalks, false), many(new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), flat(), trunks), many(new THREE.IcosahedronGeometry(1, 0), flat({ roughness: 0.8, flatShading: true }), crown), many(low, glow('#ffe070', 3), blooms, false));
  // すすきの穂
  const b = new Bag(), m = mat({ roughness: 0.9 }), thin = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), seed = new THREE.OctahedronGeometry(1, 1);
  for (const q of plumes) for (let i = 0; i < 3; i++) {
    const a = q.a + i * 2.1, h = (0.8 + 0.5 * r()) * q.s, dx = cos(a) * 0.25, dz = sin(a) * 0.25;
    b.add(m, thin, [q.x + dx * 0.5, q.y + h / 2, q.z + dz * 0.5], [dz * 0.8, 0, -dx * 0.8], [0.012, h, 0.012], '#b89048');
    b.add(m, seed, [q.x + dx * 1.1, q.y + h + 0.08, q.z + dz * 1.1], [dz * 2, 0, -dx * 2], [0.06, 0.2, 0.06], '#fff0c8');
  }
  for (const q of shrooms) { b.add(m, G.rod, [q.x, q.y + 0.15, q.z], undefined, [0.07, 0.3, 0.07], '#f4e8d0'); b.add(m, G.ball, [q.x, q.y + 0.32, q.z], undefined, [0.24 * q.s, 0.14 * q.s, 0.24 * q.s], '#d8402c'); }
  b.into(g, false);
}

function deco(k) {
  const r = rng(57), pebble = [], sprig = [], fallen = [], daisy = [], eye = [];
  for (const [key, c] of k.lv.cells) {
    const [i, j] = key.split(',').map(Number), h = c.h[0], kind = c.mat || 'floor';
    for (let n = 0; n < 3; n++) {
      const x = i + 0.08 + r() * 0.84, z = j + 0.08 + r() * 0.84, a = r() * TAU;
      if (kind === 'table') { if (r() < 0.5) pebble.push({ p: [x, h, z], r: [r(), a, r()], s: [0.07, 0.03 + r() * 0.02, 0.06], c: ['#d8b890', '#8c6450', '#e8d8c0'][floor(r() * 3)] }); if (r() < 0.12) sprig.push({ p: [x, h + 0.015, z], r: [0, a, 0], s: [1, 0.3, 0.4], c: '#f0d8a8' }); }
      else if (kind === 'cloth') { if (r() < 0.5) fallen.push({ p: [x, h + 0.02, z], r: [0, a, 0], s: 0.5 + r() * 0.5, c: ['#e0482c', '#f08830', '#c83838'][floor(r() * 3)] }); }
      else if (kind === 'court') { if (r() < 0.45) { daisy.push({ p: [x, h + 0.02, z], r: [0, a, 0], s: 0.6, c: ['#ffffff', '#ffd0f8', '#c8d8ff'][floor(r() * 3)] }); eye.push({ p: [x, h + 0.04, z], s: 0.03, c: '#ffe060' }); } }
      else {
        if (r() < 0.5) for (let t = 0; t < 3; t++) sprig.push({ p: [x, h, z], r: [0, a + t * 2.1, 0.9], s: 0.38 + r() * 0.2, c: mix('#3c9428', '#c0f070', r()) });
        if (r() < 0.14) { daisy.push({ p: [x, h + 0.04, z], r: [0, a, 0], s: 0.55 + r() * 0.3, c: ['#ffffff', '#ffffff', '#fff088', '#ffc0d8'][floor(r() * 4)] }); eye.push({ p: [x, h + 0.06, z], s: 0.035, c: '#ffb020' }); }
      }
    }
  }
  const petals = []; for (let i = 0; i < 6; i++) { const g = blade(0.14, 0.045, 0.2, 2, 1); g.rotateY(i * TAU / 6); petals.push(g); }
  const side = { side: THREE.DoubleSide };
  const maple = []; for (const [a, l] of [[0, 0.24], [0.9, 0.19], [-0.9, 0.19], [2, 0.12], [-2, 0.12]]) { const g = blade(l, 0.06, 0.15, 2, 1); g.rotateY(a); maple.push(g); }
  const put = (g, m, list) => list.length && k.group.add(many(g, m, list, false));
  put(new THREE.SphereGeometry(1, 6, 4), flat(), pebble); put(blade(0.5, 0.05, 0.15, 3, 1), flat(side), sprig); put(mergeGeometries(maple), flat(side), fallen);
  put(mergeGeometries(petals), flat({ ...side, emissive: lin('#202028') }), daisy); put(new THREE.OctahedronGeometry(1, 0), flat(), eye);
}

/* ---------- 雪の野と、宵の丘の花 ---------- */
function meadows(k) {
  const g = k.group, tip0 = new THREE.OctahedronGeometry(1, 0), r = rng(123), b = new Bag(), m = mat({ roughness: 0.6 }), thin = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), snow = new THREE.SphereGeometry(1, 8, 5);
  // 雪の上の赤い実の茂み、切り株、足あと
  for (const [x, z, sc] of [[29, 62, 1], [27, 66, 0.8], [32, 57, 1.1], [22, 66.5, 0.7], [13, 64, 1], [33, 65, 1.2], [8, 58, 0.9], [30, 53, 0.9]]) {
    const y = hill(x, z);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, l = (0.6 + r() * 0.6) * sc, lean = 0.3 + r() * 0.6, tx = x + cos(a) * sin(lean) * l, ty = y + cos(lean) * l, tz = z + sin(a) * sin(lean) * l;
      b.add(m, thin, [(x + tx) / 2, (y + ty) / 2, (z + tz) / 2], [sin(a) * lean, 0, -cos(a) * lean], [0.025, l, 0.025], '#6a4838');
      b.add(m, tip0, [tx, ty, tz], undefined, 0.09 * sc, i % 3 ? '#e82840' : '#f0f6ff');
      if (i % 3 === 0) b.add(m, blade(0.26, 0.12, 0.2, 3, 2), [tx, ty - 0.08, tz], [0, a, 0.2], sc, '#2c7c54');
    }
    b.add(m, snow, [x, y, z], undefined, [0.75 * sc, 0.22 * sc, 0.75 * sc], '#eef4ff');
  }
  for (const [x, z] of [[30.5, 60], [17, 66]]) { const y = hill(x, z); b.add(m, G.rod, [x, y + 0.25, z], undefined, [0.55, 0.5, 0.55], '#7a5438'); b.add(m, G.rod, [x, y + 0.52, z], undefined, [0.42, 0.06, 0.42], '#e0c090'); b.add(m, snow, [x - 0.15, y + 0.58, z - 0.1], undefined, [0.35, 0.14, 0.3], '#f4f8ff'); }
  for (let i = 0; i < 24; i++) { const x = 33 - i * 0.55, z = 68 - i * 0.22 + (i % 2) * 0.45; for (const [dx, dz, q] of [[0, 0, 0.09], [-0.12, -0.08, 0.04], [-0.13, 0.02, 0.04], [-0.1, 0.11, 0.04]]) b.add(m, snow, [x + dx, hill(x + dx, z + dz) + 0.01, z + dz], undefined, [q, 0.025, q], '#6c80b8'); }
  // 宵の丘の大きな花
  const petal = blade(0.55, 0.22, 0.5, 3, 1);
  const lit = mat({ side: THREE.DoubleSide, emissive: lin('#2a1830') });
  for (let n = 0, got = 0; n < 400 && got < 46; n++) {
    const x = -38 + r() * 25, z = -46 + r() * 30, y = hill(x, z);
    if (x > -33 && x < -17 && z > -37.5 && z < -16) continue;
    got++; const h = 0.3 + r() * 0.8, c = ['#ffffff', '#ff8cc8', '#ffd850', '#88c8ff', '#d898ff'][got % 5], s = 0.8 + r() * 0.8;
    b.add(m, thin, [x, y + h / 2, z], undefined, [0.035, h, 0.035], '#60a878');
    for (let i = 0; i < 6; i++) b.add(lit, petal, [x, y + h, z], [0, i * TAU / 6, 0.2], s, c);
    b.add(lit, G.bead, [x, y + h + 0.08, z], undefined, 0.13 * s, '#ffe060');
  }
  b.into(g, false);
}

/* ---------- 冬の巣穴: 土の壁、根、眠る虫 ---------- */
function burrow(k) {
  const g = k.group, b = new Bag(), soil = mat({ map: noise('#d8d0c8', ['#fff', '#a89888', '#e8e0d0'], 500), roughness: 0.95 }), wood = mat({ roughness: 0.8 }), r = rng(11);
  // 奥の土の断面。上に雪
  const wall = (cx, cz, w, h, alongX) => {
    const s = alongX ? [w, 1, 0.7] : [0.7, 1, w];
    [['#3c241c', 0, 0.3], ['#5a3626', 0.3, 0.6], ['#7c4c30', 0.6, 0.85], ['#9a6840', 0.85, 1]].forEach(([c, a, z]) => b.add(soil, G.box, [cx, -0.4 + h * (a + z) / 2, cz], undefined, [s[0], h * (z - a), s[2]], c));
    for (let t = -w / 2; t < w / 2; t += 0.6) b.add(wood, G.ball, [cx + (alongX ? t : 0), h - 0.4, cz + (alongX ? 0 : t)], undefined, [0.45, 0.22, 0.45], '#f2f6ff');
    for (let i = 0; i < w * 5; i++) { const t = (r() - 0.5) * w; b.add(wood, G.bead, [cx + (alongX ? t : 0.36), r() * (h - 0.8), cz + (alongX ? 0.36 : t)], undefined, 0.05 + r() * 0.1, mix('#b89878', '#e8d8b8', r())); }
  };
  wall(15.4, 57, 10, 3.2, false); wall(23.3, 51.3, 5.4, 4.4, true); wall(16.6, 51.3, 2.4, 4.4, true);
  // 根
  const root = (pts, rad) => { b.add(wood, tube(pts, rad, 30, 6), undefined, undefined, 1, '#e4c898'); for (let i = 1; i < pts.length; i++) { const [x, y, z] = pts[i]; b.add(wood, tube([[x, y, z], [x + r() - 0.3, y - 0.3 - r() * 0.4, z + 0.3 * r()]], rad * 0.4, 8, 5), undefined, undefined, 1, '#f0dcb0'); } };
  for (const x of [17.2, 21.8, 23.6, 25.2]) root([[x, 4, 51.4], [x + 0.6, 2.8, 51.8], [x - 0.3, 1.6, 51.9], [x + 0.2, 0.2, 51.9]], 0.09);
  for (const z of [54, 57.5, 61]) root([[15.6, 2.8, z], [16.1, 1.8, z + 0.7], [15.9, 0.8, z + 0.3], [16.3, 0.05, z + 1]], 0.12);
  // 玉を通せんぼする低い根
  root([[18.6, 0.2, 58.4], [21, 0.45, 58.6], [23.5, 0.2, 58.2], [26, 0.35, 58.4]], 0.2); root([[16, 0.3, 55.4], [18.5, 0.2, 55.2], [20.5, 0.45, 55.6], [22.4, 0.2, 55.4]], 0.2);
  b.into(g);
  // 眠るだんごむし。寝息の泡が上る
  const bug = new THREE.Group(), bb = new Bag(), shell = mat({ roughness: 0.3, metalness: 0.3 });
  for (let i = 0; i < 6; i++) { const a = -0.3 + i * 0.45; bb.add(shell, G.ball, [cos(a) * 0.32, sin(a) * 0.32 + 0.35, 0], [0, 0, a], [0.2, 0.2, 0.3 - abs(i - 2.5) * 0.03], i % 2 ? '#8898b8' : '#6878a0'); }
  bb.add(shell, G.bead, [0.36, 0.2, 0.16], undefined, [0.09, 0.02, 0.05], '#202030'); bb.into(bug); bug.position.set(17.4, 0, 54); g.add(bug);
  const bubbles = [0, 1, 2].map(() => { const o = fx(new THREE.Mesh(G.bead, new THREE.MeshBasicMaterial({ color: '#d0e8ff', transparent: true, opacity: 0.6 }))); g.add(o); return o; });
  // 光るきのこ
  const lamp = new Bag(), stem = mat(), cap = glow('#ffb860', 1.6);
  for (const [x, z, s] of [[16.6, 60.8, 1], [17.2, 61.3, 0.7], [25.2, 52.8, 0.9], [24.6, 52.5, 0.6], [16.6, 53, 0.8]]) { lamp.add(stem, G.rod, [x, 0.2 * s, z], undefined, [0.06 * s, 0.4 * s, 0.06 * s], '#f8ecd8'); lamp.add(cap, G.ball, [x, 0.42 * s, z], undefined, [0.22 * s, 0.14 * s, 0.22 * s]); }
  lamp.into(g, false);
  const halo = canvasTex(128, (c, n) => { const q = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,180,90,.8)'); q.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = q; c.fillRect(0, 0, n, n); });
  const warm = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }), plane = new THREE.PlaneGeometry(1, 1);
  for (const [x, z, s] of [[16.6, 60.8, 3.4], [25.2, 52.8, 3], [16.6, 53, 2.8], [23.5, 60, 2.2]]) { const o = fx(new THREE.Mesh(plane, warm)); o.rotation.x = -PI / 2; o.scale.set(s, s, 1); o.position.set(x, 0.02, z); g.add(o); }
  // 土手の石と眠る球根
  const stuff = new Bag(), sm = mat({ roughness: 0.6 });
  for (let i = 0; i < 70; i++) { const side = i % 2, x = side ? 14 + r() * 1.2 : 16 + r() * 10, z = side ? 52 + r() * 10 : 62.6 + r() * 1.4; stuff.add(sm, G.bead, [x, hill(x, z), z], [r(), r() * 6, r()], [0.1 + r() * 0.25, 0.1 + r() * 0.15, 0.1 + r() * 0.25], mix('#8a6a58', '#d0b498', r())); }
  for (const [x, z] of [[14.6, 55], [14.8, 59], [27.2, 56.5], [20, 63.2]]) { const y = hill(x, z) + 0.2; stuff.add(sm, G.ball, [x, y, z], undefined, [0.4, 0.34, 0.4], '#e8b870'); stuff.add(sm, G.cone, [x, y + 0.45, z], undefined, [0.14, 0.35, 0.14], '#a8e060'); }
  stuff.into(g, false);
  // 蟻の行列がパンくずを運ぶ
  const ants = new THREE.InstancedMesh(G.bead, mat({ roughness: 0.4 }), 36), M = new THREE.Matrix4(), crumbs = [];
  for (let i = 0; i < 36; i++) ants.setColorAt(i, C.set('#241008')); ants.frustumCulled = false; g.add(ants);
  for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(G.box, new THREE.MeshStandardMaterial({ color: lin('#f8d890') })); o.scale.setScalar(0.13); g.add(o); crumbs.push(o); }
  k.anim.push((t) => {
    bug.scale.y = 1 + 0.05 * sin(t * 2.2);
    bubbles.forEach((o, i) => { const q = (t * 0.35 + i / 3) % 1; o.position.set(17.8 + sin(q * 6) * 0.15, 0.6 + q * 1.3, 54); o.scale.setScalar(0.04 + q * 0.1); o.material.opacity = 0.7 * (1 - q); });
    for (let i = 0; i < 12; i++) {
      const q = (t * 0.03 + i / 12) % 1, z = 61.5 - q * 9, x = 16.45 + 0.12 * sin(z * 3);
      for (let j = 0; j < 3; j++) ants.setMatrixAt(i * 3 + j, M.makeScale(0.06, 0.055, 0.075).setPosition(x, 0.07 + (j === 1 ? 0.01 : 0), z + j * 0.11));
      if (i % 3 === 0) crumbs[i / 3].position.set(x, 0.2, z);
    }
    ants.instanceMatrix.needsUpdate = true;
  });
}

/* ---------- 生き物と大道具 ---------- */
function props(k) {
  const g = k.group, b = new Bag(), m = mat({ roughness: 0.55 }), wet = mat({ roughness: 0.25 }), r = rng(5);
  // 殻にこもるかたつむり (春)
  const sx = 21.2, sz = 46.6, sy = 6;
  for (let i = 0; i < 26; i++) { const a = i * 0.42, q = 0.34 - i * 0.012; b.add(wet, G.bead, [sx + cos(a) * q, sy + 0.34 + sin(a) * q, sz], undefined, 0.2 - i * 0.006, i % 4 < 2 ? '#e8a050' : '#b86c30'); }
  const snail = new THREE.Group(), sb = new Bag(); sb.add(wet, G.ball, [0.25, 0.1, 0], undefined, [0.35, 0.12, 0.14], '#c8d890');
  for (const s of [-1, 1]) { sb.add(wet, G.rod, [0.5, 0.3, s * 0.07], [0, 0, -0.4], [0.025, 0.4, 0.025], '#c8d890'); sb.add(wet, G.bead, [0.58, 0.5, s * 0.07], undefined, 0.055, '#302818'); }
  sb.into(snail); snail.position.set(sx + 0.1, sy, sz); g.add(snail);
  // かえる (池の葉の上)
  const frog = new THREE.Group(), fb = new Bag(), fx0 = 12.2, fz0 = 29.5;
  fb.add(m, G.ball, [fx0, 4.0, fz0], undefined, [0.9, 0.06, 0.9], '#2c8c44');
  fb.into(g);
  const f = new Bag(); f.add(wet, G.ball, [0, 0.28, 0], undefined, [0.34, 0.26, 0.34], '#5cc040');
  for (const s of [-1, 1]) { f.add(wet, G.bead, [s * 0.17, 0.52, 0.14], undefined, 0.13, '#70d050'); f.add(wet, G.bead, [s * 0.19, 0.55, 0.24], undefined, 0.055, '#101010'); f.add(wet, G.ball, [s * 0.3, 0.1, 0.05], undefined, [0.14, 0.1, 0.26], '#48a434'); }
  f.into(frog); frog.position.set(fx0, 4.04, fz0); g.add(frog);
  const throat = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: lin('#e8f8b0'), roughness: 0.4 })); throat.position.set(0, 0.22, 0.28); frog.add(throat);
  // はすの葉と花
  for (const [x, z, s] of [[2, 26, 1.2], [15.5, 32, 1.4], [4.5, 31.5, 0.9], [16.5, 27, 1], [1, 33, 0.8], [13, 25.2, 0.6], [5.5, 25, 0.7]]) {
    b.add(m, G.ball, [x, 3.95, z], undefined, [s, 0.05, s], '#38a050');
    for (let i = 0; i < 9; i++) b.add(m, G.rod, [x + cos(i * 0.7) * s * 0.45, 4.01, z + sin(i * 0.7) * s * 0.45], [0, -i * 0.7, PI / 2], [0.012, s * 0.9, 0.012], '#80d070');
  }
  const petal = blade(0.7, 0.24, 0.5);
  const lotus = (x, y, z, s) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) b.add(mat0, petal, [x, y, z], [0, i * TAU / 8 + j * 0.4, 0.35 + j * 0.5], s * (1 - j * 0.25), j ? '#ffd0e4' : '#ff86b8'); b.add(m, G.ball, [x, y + 0.2 * s, z], undefined, [0.18 * s, 0.14 * s, 0.18 * s], '#ffd840'); };
  lotus(15.5, 4, 32, 1.3); lotus(2, 4, 26, 1.1); lotus(16.8, 4, 25, 0.8);
  // 池の岸の石と、がまの穂
  for (let i = 0; i < 150; i++) {
    const side = i % 4, t = r(), x = side < 2 ? -1 + t * 20 : side === 2 ? -1 : 19, z = side < 2 ? (side ? 35 : 23.5) : 23.5 + t * 11.5;
    if (side < 2 && x > 5 && x < 16) continue;
    b.add(m, G.ball, [x + (r() - 0.5) * 0.4, 3.9, z + (r() - 0.5) * 0.4], [r(), r() * 6, r()], [0.18 + r() * 0.3, 0.16 + r() * 0.16, 0.18 + r() * 0.3], mix('#b8a890', '#e8dcc0', r()));
    if (i % 5 === 0) for (let j = 0; j < 3; j++) { const rx = x + (side > 1 ? (side === 2 ? -0.5 : 0.5) : 0) + j * 0.18, rz = z + (side < 2 ? (side ? 0.5 : -0.5) : 0) + j * 0.1, h = 0.9 + r() * 0.8; b.add(m, G.rod, [rx, 3.8 + h / 2, rz], undefined, [0.02, h, 0.02], '#5c9838'); if (j < 2) b.add(m, G.rod, [rx, 3.8 + h, rz], undefined, [0.07, 0.36, 0.07], '#8c5424'); b.add(mat0, blade(0.9, 0.07, -0.2, 4, 1), [rx, 3.9, rz], [0, r() * 6, 1.0], 1, '#68b040'); }
  }
  // とんぼ
  const fly = new THREE.Group(), d = new Bag(); d.add(wet, G.rod, [0, 0, 0], [0, 0, PI / 2], [0.05, 0.8, 0.05], '#2870e8'); d.add(wet, G.bead, [0.45, 0, 0], undefined, 0.11, '#30b0a0'); d.into(fly);
  const wing = new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.6, side: THREE.DoubleSide }), wings = [];
  for (const [x, s] of [[0.2, 1], [0.2, -1], [-0.05, 1], [-0.05, -1]]) { const p = new THREE.Group(), o = fx(new THREE.Mesh(blade(0.55, 0.11, 0, 6, 2), wing)); o.rotation.y = -s * PI / 2; p.add(o); p.position.x = x; fly.add(p); wings.push([p, s]); }
  g.add(fly);
  // ひまわりの首と葉と、まわりの花びら
  const [cx, cz] = [9, 14.5];
  b.add(m, tube([[cx, 4.3, cz], [cx - 0.4, 3.4, cz - 0.6], [cx - 0.2, 1.8, cz - 0.3]], 0.6, 16, 9), undefined, undefined, 1, '#4c9030');
  for (let i = 0; i < 3; i++) b.add(mat0, blade(3.4, 1.3, 0.1), [cx, 2.6 + i * 0.2, cz], [0, i * 2.2 + 0.7, 0.1], 1, '#3c9438');
  const sun = blade(1.7, 0.42, 0.22);
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * TAU; if (abs(a - PI / 2) < 0.3 || abs(a - PI) < 0.3) continue;
    b.add(mat0, sun, [cx + cos(a) * 4.9, 4.55 + (i % 2) * 0.12, cz + sin(a) * 4.9], [0, -a, 0.12 + (i % 2) * 0.14], 1, i % 2 ? '#ffd018' : '#ffb000');
  }
  // 向こうのひまわり
  for (const [x, z, h, s] of [[17, 17, 3.2, 1], [18.5, 9, 4, 1.2], [13.5, 6, 3.4, 0.9], [2.5, 5.5, 3, 0.8], [20, 22, 3, 0.9]]) {
    const y = hill(x, z), face = V3(1, 0.7, 1).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), face), M = new THREE.Matrix4(), T = V3(x, y + h, z);
    b.add(m, G.rod, [x - 0.1, y + h / 2, z - 0.1], undefined, [0.09, h, 0.09], '#4c9030');
    for (let i = 0; i < 2; i++) b.add(mat0, blade(1.3, 0.5, 0.2), [x, y + h * (0.3 + i * 0.25), z], [0, i * 3, 0.1], 1, '#48a038');
    const head = new THREE.Matrix4().compose(T, q, V3(s, s, s));
    b.put(m, G.ball, M.copy(head).multiply(new THREE.Matrix4().makeScale(0.55, 0.14, 0.55)), '#6c3c14');
    for (let i = 0; i < 18; i++) b.put(mat0, blade(0.75, 0.17, 0.2), M.copy(head).multiply(new THREE.Matrix4().makeRotationY(i / 18 * TAU)).multiply(new THREE.Matrix4().makeTranslation(0.45, 0, 0)), '#ffc810');
  }
  // うつぼかずらの口と、ふた
  const lip = new THREE.TorusGeometry(1.55, 0.14, 8, 32, PI);
  b.add(wet, lip, [0.75, 4.75, 14.5], [0, PI / 2, 0], 1, '#c0305c');
  for (let i = 0; i <= 9; i++) { const a = i / 9 * PI; b.add(wet, G.cone, [0.75, 4.75 + sin(a) * 1.5, 14.5 + cos(a) * 1.5], [a - PI / 2 + PI, 0, 0], [0.09, 0.34, 0.09], '#fff0c0'); }
  b.add(mat0, blade(2.2, 0.95, -0.15), [0.5, 5.4, 12.8], [0, PI * 0.75, 1.15], 1, '#a83868'); b.add(m, G.rod, [0.6, 5, 12.9], undefined, [0.1, 0.8, 0.1], '#70a040');
  // 喉の下のふくらみ
  b.add(wet, G.ball, [-2.6, 2.5, 13.8], [0, -0.3, 0.3], [1.9, 1.3, 1.2], '#88b038'); b.add(wet, G.ball, [-5.4, 1.7, 11.6], [0, -0.8, 0.3], [1.5, 1, 1.1], '#a84860');
  for (let i = 0; i < 40; i++) b.add(wet, G.bead, [-2.6 + (r() - 0.5) * 3, 2.5 + r() * 1.1, 14.8 + (r() - 0.5) * 0.6], undefined, 0.07, '#d86080');
  // 葉の道を支える茎
  for (const [x, y, z] of [[16.4, 5.4, 43.4], [11.3, 4.9, 43.2], [8.3, 4.5, 40.4]]) b.add(m, tube([[x - 1, 2.2, z - 1.4], [x - 0.6, 3.6, z - 0.8], [x, y - 0.1, z]], 0.16, 12, 6), undefined, undefined, 1, '#4c9030');
  b.into(g);
  // 蝶
  const flies = [['#ff70a0', 17, 7.4, 47], ['#ffd040', 10, 6.6, 41], ['#70b8ff', 14, 6.2, 22], ['#ffffff', -24, 15.6, -24], ['#ffb0e0', -29, 15.4, -31]].map(([c, x, y, z], i) => {
    const o = new THREE.Group(), wm = new THREE.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: 0.25, side: THREE.DoubleSide });
    const w = [-1, 1].map((s) => { const p = new THREE.Group(), q = new THREE.Mesh(blade(0.36, 0.2, 0.1, 6, 2), wm); q.rotation.y = -s * PI / 2; p.add(q); o.add(p); return [p, s]; });
    g.add(o); return { o, w, x, y, z, i };
  });
  k.anim.push((t, world) => {
    const near = (x, z) => hypot(world.ball.x - x, world.ball.z - z);
    const out = S(3, 5, near(sx, sz)); snail.position.x = sx - 0.5 + out * 0.8; snail.scale.setScalar(0.3 + 0.7 * out);
    const q = near(fx0, fz0) < 6 ? max(0, sin(t * 7)) : 0.15; throat.scale.set(0.14 + 0.1 * q, 0.1 + 0.1 * q, 0.08 + 0.09 * q);
    frog.rotation.y = Math.atan2(world.ball.x - fx0, world.ball.z - fz0);
    fly.position.set(9 + sin(t * 0.5) * 5, 5.9 + sin(t * 1.7) * 0.3, 29 + sin(t * 1.0) * 3.5); fly.rotation.y = Math.atan2(-cos(t) * 3.5, cos(t * 0.5) * 2.5);
    for (const [p, s] of wings) p.rotation.x = s * 0.3 * sin(t * 55);
    for (const f1 of flies) { f1.o.position.set(f1.x + sin(t * 0.6 + f1.i) * 1.4, f1.y + sin(t * 1.9 + f1.i * 2) * 0.4, f1.z + cos(t * 0.45 + f1.i) * 1.4); f1.o.rotation.y = t * 0.6 + f1.i; for (const [p, s] of f1.w) p.rotation.x = -s * (0.2 + 0.8 * sin(t * 11 + f1.i)); }
  });
}
let mat0;

/* ---------- 秋の空の旅: 下の野と、いっしょに飛ぶ綿毛 ---------- */
function flight(k) {
  const g = k.group, r = rng(77), b = new Bag(), m = mat({ roughness: 0.7 });
  // 夕焼けを映す小川。水面は中心の高さで平らにし、岸とは地面との交わりで分かれる
  const stream = [];
  for (let i = 0; i <= 26; i++) { const x = -34 + i * 2; stream.push([x, 0, brookZ(x)]); }
  {
    const c = curve(stream), P = [], I = [], col = [], uv = [], N = 140, edge = V3();
    for (let i = 0; i <= N; i++) {
      const p = c.getPoint(i / N), t = c.getTangent(i / N), nx = -t.z, nz = t.x, y = rawHill(p.x, p.z) - 0.34;
      for (let j = 0; j <= 4; j++) {
        const v = j / 2 - 1, w = 1.35 + 0.2 * sin(i * 0.9 + j);
        P.push(p.x + nx * v * w, y, p.z + nz * v * w); uv.push(i / N * 11, j / 4);
        C.set(mix(mix('#ff8c40', '#8c48b0', 0.5 + 0.5 * sin(i * 0.11 + v * 1.7)), '#4a2858', abs(v) * abs(v) * 0.7)); col.push(C.r, C.g, C.b);
      }
      if (i < N) for (let j = 0; j < 4; j++) { const a = i * 5 + j; I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(I); q.computeVertexNormals();
    const lines = (base, ink) => canvasTex(256, (g, n) => {
      const r = rng(19); g.fillStyle = base; g.fillRect(0, 0, n, n); g.fillStyle = ink;
      for (let i = 0; i < 32; i++) { const x = r() * n, y = n * (0.12 + r() * 0.76), l = 24 + r() * 70; for (const o of [0, -n]) { g.beginPath(); g.ellipse(x + o, y, l / 2, 1 + r() * 1.6, 0, 0, TAU); g.fill(); } }
    });
    const map = lines('#c0c0c0', '#ffffff'), lit = lines('#000000', '#ffd890');
    for (const m of [map, lit]) { m.wrapS = m.wrapT = THREE.RepeatWrapping; m.needsUpdate = true; }
    g.add(new THREE.Mesh(q, mat({ map, emissiveMap: lit, emissive: lin('#ffffff'), emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.15, side: THREE.DoubleSide })));
    k.anim.push((t) => { map.offset.x = lit.offset.x = -t * 0.22; });
    // 岸の石と草で縁をぼかす
    const reed = blade(0.6, 0.05, 0.3, 2, 1), seedStone = new THREE.OctahedronGeometry(1, 0);
    for (let i = 0; i < 260; i++) {
      const u = r(), p = c.getPoint(u), t = c.getTangent(u), side = i % 2 ? 1 : -1, d = side * (0.95 + r() * 0.75);
      edge.set(p.x - t.z * d, 0, p.z + t.x * d); edge.y = max(hill(edge.x, edge.z), rawHill(p.x, p.z) - 0.36);
      if (i < 110) b.add(m, seedStone, [edge.x, edge.y + 0.03, edge.z], [r(), r() * 6, r()], [0.14 + r() * 0.24, 0.08 + r() * 0.12, 0.12 + r() * 0.2], mix('#7a5868', '#f0c8a0', r()));
      else for (let j = 0; j < 2; j++) b.add(m, reed, [edge.x, edge.y, edge.z], [0, r() * 6, 0.9 + r() * 0.5], 0.6 + r() * 0.8, mix('#a85828', '#f8c050', r()));
    }
  }
  // 赤い群れ咲きと、刈り田の束
  const spike = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true);
  for (let n = 0; n < 150; n++) {
    const i = floor(r() * 26), [x0, , z0] = stream[i], x = x0 + r() * 2, z = z0 + (r() < 0.5 ? -1 : 1) * (1.8 + r() * 0.8), y = hill(x, z);
    b.add(m, spike, [x, y + 0.2, z], undefined, [0.015, 0.4, 0.015], '#70a040');
    for (let t = 0; t < 5; t++) b.add(m, spike, [x + cos(t * 1.26) * 0.1, y + 0.46, z + sin(t * 1.26) * 0.1], [sin(t * 1.26) * 1.1, 0, -cos(t * 1.26) * 1.1], [0.012, 0.24, 0.012], '#f02840');
  }
  // きのこの輪
  for (const [cx, cz] of [[-24, -5], [-9, -11], [-30, 3]]) for (let n = 0; n < 9; n++) {
    const x = cx + cos(n * 0.7) * 1.5 + r() * 0.3, z = cz + sin(n * 0.7) * 1.5, y = hill(x, z), q = 0.6 + r() * 0.7;
    b.add(m, spike, [x, y + 0.2 * q, z], undefined, [0.09 * q, 0.45 * q, 0.09 * q], '#fff0d8');
    b.add(m, G.ball, [x, y + 0.42 * q, z], undefined, [0.3 * q, 0.17 * q, 0.3 * q], '#e83828');
    b.add(m, G.bead, [x + 0.1 * q, y + 0.56 * q, z + 0.08 * q], undefined, 0.055 * q, '#ffffff'); b.add(m, G.bead, [x - 0.12 * q, y + 0.54 * q, z + 0.1 * q], undefined, 0.045 * q, '#ffffff');
  }
  b.into(g, false);
  const trees = [], trunks = [];
  for (let n = 0; n < 38; n++) {
    const x = -36 + r() * 36, z = -18 + r() * 18, y = hill(x, z), s = 0.45 + r() * 0.5;
    if (hypot(x + 12, z - 2) < 6 || abs((x + 10) / -12 - (z - 0) / -18) < 0.25) continue;
    const c = (z < -11 ? ['#c85888', '#9860b0', '#e87888', '#784890', '#b06098'] : ['#e84830', '#f89028', '#f8c830', '#a83848', '#68a040'])[floor(r() * 5)];
    tree(trunks, trees, r, x, y, z, s, c, mix(c, '#ffe080', 0.45));
  }
  g.add(many(new THREE.IcosahedronGeometry(1, 0), flat({ roughness: 0.85, flatShading: true }), trees, false), many(new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), flat(), trunks, false));
  const lamps = [], stems = [];
  for (let n = 0; n < 150; n++) {
    const x = -40 + r() * 28, z = -48 + r() * 32, y = hill(x, z);
    if (x > -33 && x < -17 && z > -37 && z < -17) continue;
    const h = 0.4 + r() * 0.7; stems.push({ p: [x, y + h / 2, z], s: [0.025, h, 0.025], c: '#6878c0' }); lamps.push({ p: [x, y + h, z], s: 0.1 + r() * 0.12, c: ['#fff0a0', '#a8e8ff', '#ffb0e8'][floor(r() * 3)] });
  }
  g.add(many(new THREE.OctahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), lamps, false), many(new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), flat(), stems, false));
  const moon = fx(new THREE.Mesh(G.ball, glow('#fff0c0', 1.6))); moon.position.set(-38, 19, -36); moon.scale.setScalar(2.2); g.add(moon);
  // いっしょに舞う綿毛と紅葉
  const parts = [];
  for (let i = 0; i < 9; i++) { const q = new THREE.BoxGeometry(0.012, 0.34, 0.012).toNonIndexed(); q.translate(0, 0.17, 0); if (i) q.rotateZ(0.5 + (i % 2) * 0.55); q.rotateY(i * 2.4); parts.push(q); }
  const down = mergeGeometries(parts), N = 70, seeds = new THREE.InstancedMesh(down, new THREE.MeshStandardMaterial({ color: '#fff', emissive: lin('#c8c0a8') }), N), leaf = blade(0.28, 0.12, 0.2, 4, 2);
  const maple = new THREE.InstancedMesh(leaf, flat({ side: THREE.DoubleSide }), 50);
  for (let i = 0; i < 50; i++) maple.setColorAt(i, C.set(['#e84830', '#f89028', '#f8c830'][i % 3]));
  seeds.frustumCulled = maple.frustumCulled = false; fx(seeds); g.add(seeds, maple);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = V3(), S1 = V3(1, 1, 1), home = Array.from({ length: N }, () => [(r() - 0.5) * 9, (r() - 0.4) * 5, (r() - 0.5) * 9, r() * TAU, 0.5 + r()]);
  k.anim.push((t, w) => {
    const ball = w.ball, air = ball.z < 1 && ball.z > -19;
    home.forEach(([x, y, z, a, s], i) => {
      const near = hypot(x, z) < 2 ? 2.4 : 0;
      q.setFromEuler(e.set(sin(t + a) * 0.4, a + t * 0.3, cos(t * 0.8 + a) * 0.4));
      if (air) P.set(ball.x + x + near * cos(a) + sin(t * 0.7 + a), ball.y + y + 1 + sin(t * 1.3 + a) * 0.5, ball.z + z + near * sin(a) + cos(t * 0.5 + a));
      else P.set(-12 + x * 1.6 + sin(t * 0.4 + a) * 2, 5 + y + sin(t * 0.6 + a), -8 + z);
      seeds.setMatrixAt(i, M.compose(P, q, S1.setScalar(s)));
    });
    for (let i = 0; i < 50; i++) {
      const u = (t * 0.07 + i * 0.137) % 1, x = -14 + sin(i * 7.3) * 14 + u * 5, z = -6 + cos(i * 4.1) * 11;
      q.setFromEuler(e.set(t * 2 + i, i, t * 1.3)); maple.setMatrixAt(i, M.compose(P.set(x, hill(x, z) + 5 * (1 - u), z), q, S1.setScalar(1)));
    }
    seeds.instanceMatrix.needsUpdate = maple.instanceMatrix.needsUpdate = true;
  });
}

/* ---------- 玉が通った所から花が開く ---------- */
const PETALS = [['#ffffff', '#e8f0ff', '#d8d8ff'], ['#ffffff', '#ff9ac8', '#ffe040', '#b898ff'], ['#ff5c78', '#ffffff', '#ff9030', '#58a8ff'], ['#e8405c', '#ffb020', '#d868d0', '#fff0c0'], ['#fff0ff', '#a8b8ff', '#ff98e0', '#ffe890']];
function trail(k) {
  const r = rng(91), spots = [], season = (x, y, z) => (z > 50.5 && y < 3 ? 0 : z > 36 ? 1 : z > 9.6 && x > -2 ? 2 : z > -15 ? 3 : 4);
  const push = (x, y, z, s = 1, live) => { const q = season(x, y, z), c = PETALS[q]; spots.push({ x, y, z, s: s * (0.7 + r() * 0.6) * (q ? 1 : 0.8), c: c[floor(r() * c.length)], a: r() * TAU, k: 0, on: false, live, d: r() * 0.25 }); };
  const cells = k.lv.cells, has = (i, j) => cells.has(i + ',' + j);
  for (const key of cells.keys()) {
    const [i, j] = key.split(',').map(Number), h = cells.get(key).h[0];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(i + di, j + dj)) for (let n = 0; n < 2; n++) { const t = r(), e = 0.34 + r() * 0.12; push(i + 0.5 + (di ? di * e : t - 0.5), h, j + 0.5 + (dj ? dj * e : t - 0.5)); }
    if (r() < 0.3) push(i + r(), h, j + r(), 0.5);
  }
  for (const s of k.lv.sheets) {
    const skin = s.skin || s.mat, W = s.nu + 1, round = !!s.round, count = skin === 'bud' ? 110 : round ? 90 : 50;
    if (skin === 'pitcher') continue;
    const pts = s.pts || null;
    for (let n = 0; n < count; n++) {
      const u = r(), v = round ? (skin === 'petal' && r() < 0.35 ? 0.18 + r() * 0.4 : 0.72 + r() * 0.24) : (r() < 0.5 ? 0.05 + r() * 0.12 : 0.83 + r() * 0.12);
      if (s.V) { const idx = Math.round(v * s.nv) * W + Math.round(u * s.nu), p = pts[idx]; push(p[0], p[1], p[2], 0.8, [s, idx]); } else { const p = s.at(u, v); push(p[0], p[1], p[2], skin === 'bud' ? 1.2 : 0.85); }
    }
  }
  // 地面にも、道の近くに
  for (const [px, pz] of k.world.stage.path) for (let n = 0; n < 7; n++) {
    const x = px + (r() - 0.5) * 8, z = pz + (r() - 0.5) * 8, y = hill(x, z);
    if (has(floor(x), floor(z)) || inBurrow(x, z) || z > 50.5 || (x > -1 && x < 19 && z > 23.5 && z < 35)) continue;
    push(x, y + 0.12, z, 1.1);
  }
  for (let n = 0; n < 260; n++) { const u = r(), x = lerp(-10, -22, u) + (r() - 0.5) * 6, z = lerp(1, -19, u) + (r() - 0.5) * 3; if (!has(floor(x), floor(z))) { push(x, hill(x, z) + 0.2, z, 2.4); spots[spots.length - 1].far = true; } }
  const petal = blade(0.21, 0.09, 0.55, 2, 1), parts = [];
  for (let i = 0; i < 6; i++) { const g = petal.clone(); g.rotateZ(0.25); g.rotateY(i * TAU / 6); parts.push(g); }
  const head = mergeGeometries(parts); head.translate(0, 0.1, 0);
  const heart = new THREE.OctahedronGeometry(0.075, 0); heart.translate(0, 0.13, 0);
  const a = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide, emissive: lin('#30202a') }), spots.length);
  const b = new THREE.InstancedMesh(heart, new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: lin('#806000') }), spots.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V3(0, 1, 0), P = V3(), Sc = V3();
  const set = (i) => { const f = spots[i], t = f.k, s = t <= 0 ? 0 : (1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2) * f.s, y = f.live ? f.live[0].pts[f.live[1]][1] : f.y; Q.setFromAxisAngle(up, f.a + (1 - t) * 2); M.compose(P.set(f.x, y, f.z), Q, Sc.set(s, s, s)); a.setMatrixAt(i, M); b.setMatrixAt(i, M); };
  spots.forEach((f, i) => { a.setColorAt(i, C.set(f.c)); b.setColorAt(i, C.set(f.c === '#ffe040' || f.c === '#ffb020' ? '#a85818' : '#ffd830')); set(i); });
  for (const o of [a, b]) { o.frustumCulled = false; o.receiveShadow = true; k.group.add(o); }
  let last = 0, all = 0;
  k.anim.push((t, w) => {
    const dt = clamp(w.t - last, 0, 0.1), ball = w.ball; if (w.t < last) spots.forEach((f, i) => { f.on = false; f.k = 0; set(i); }); last = w.t; all = w.done ? all + 1 / 60 : 0;
    spots.forEach((f, i) => {
      if (!f.on && ((!ball.dead && (f.far ? ball.y - f.y < 14 : abs(ball.y - f.y) < 2.6) && (ball.x - f.x) ** 2 + (ball.z - f.z) ** 2 < 6) || (w.done && hypot(ball.x - f.x, ball.z - f.z) < all * 9))) f.on = true;
      if (f.on && (f.k < 1 || f.live)) { f.k = min(1, f.k + dt * 1.7); set(i); }
    });
    a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
  });
}

/* ---------- 乗り物: 芽、はすの舟、綿毛 ---------- */
function carrier(m, { anim }) {
  const o = new THREE.Group(), b = new Bag(), mt = mat({ roughness: 0.5, side: THREE.DoubleSide }), walls = {};
  const DIR = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  const skin = m.skin;
  if (skin === 'sprout') {
    b.add(mt, G.rod, [0, -0.1, 0], undefined, [1, 0.14, 1], '#a8e060');
    for (let i = 0; i < 7; i++) b.add(mt, blade(1.5, 0.55, 0.12), [0, -0.12 - (i % 2) * 0.03, 0], [0, i * TAU / 7, -0.05], 1, i % 2 ? '#68c038' : '#8cd848');
  } else if (skin === 'lily') {
    b.add(mt, G.rod, [0, -0.09, 0], undefined, [1.4, 0.12, 1.4], '#40a850');
    for (let i = 0; i < 14; i++) b.add(mt, G.rod, [cos(i * 0.45) * 0.68, -0.022, sin(i * 0.45) * 0.68], [0, -i * 0.45, PI / 2], [0.014, 1.35, 0.014], '#90e078');
    for (let i = 0; i < 6; i++) b.add(mt, blade(0.34, 0.12, 0.6), [-1.25, 0, -0.5], [0, i * TAU / 6, 0.4], 1, '#ff90c0');
  } else {
    b.add(mt, G.rod, [0, -0.1, 0], undefined, [1, 0.14, 1], '#d8b878');
    for (let i = 0; i < 16; i++) b.add(mt, blade(0.5, 0.14, 0.3), [cos(i * 0.39) * 0.9, -0.12, sin(i * 0.39) * 0.9], [0, -i * 0.39, -0.2], 1, '#f8ead0');
    b.add(mt, G.cone, [0, -1.1, 0], [PI, 0, 0], [0.4, 2, 0.4], '#a87838');
  }
  // 閉じている側だけ立つ縁
  for (const k in DIR) {
    const [x, z] = DIR[k], w = new THREE.Group(), q = new Bag();
    for (let i = -2; i <= 2; i++) q.add(mt, blade(0.55, 0.22, 0.1), [x * 0.98 + (z ? i * 0.38 : 0), -0.05, z * 0.98 + (x ? i * 0.38 : 0)], [0, Math.atan2(-z, x) + PI, PI / 2 + 0.0], [1, 1, 1], skin === 'fluff' ? '#fff4dc' : skin === 'lily' ? '#58c060' : '#a0e058');
    q.into(w); o.add(w); walls[k] = w;
  }
  b.into(o);
  let stem = null, puff = null;
  if (skin === 'sprout') { stem = shade(new THREE.Mesh(G.rod, new THREE.MeshStandardMaterial({ color: lin('#58a830') }))); o.add(stem); }
  if (skin === 'fluff') {
    // 綿毛の傘。軸は後ろに立て、玉を隠さない
    puff = new THREE.Group(); const p = new Bag(), white = mat({ roughness: 0.5, emissive: lin('#807868') });
    p.add(white, tube([[-0.8, 0, -0.8], [-1.3, 1.8, -1.3], [-0.6, 3.4, -0.6]], 0.05, 16, 6), undefined, undefined, 1, '#e8d0a0');
    const top = V3(-0.6, 3.4, -0.6), up = V3(0, 1, 0), hair = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), tip = new THREE.OctahedronGeometry(1, 0);
    for (let i = 0; i < 90; i++) {
      const y = 1 - (i + 0.5) / 90 * 1.25, a = i * 2.4, d = V3(cos(a) * sqrt(1 - y * y), y, sin(a) * sqrt(1 - y * y)), len = 1.7 + 0.25 * sin(i * 7), q = new THREE.Quaternion().setFromUnitVectors(up, d);
      p.put(white, hair, new THREE.Matrix4().compose(d.clone().multiplyScalar(len / 2).add(top), q, V3(0.012, len, 0.012)), '#fff8ec');
      p.put(white, tip, new THREE.Matrix4().compose(d.clone().multiplyScalar(len).add(top), q, V3(0.09, 0.09, 0.09)), '#ffffff');
    }
    p.into(puff); o.add(puff);
  }
  anim.push((t) => {
    o.position.set(m.px, m.py, m.pz);
    for (const k in walls) walls[k].visible = !m.open.includes(k);
    if (stem) { const h = max(0.1, m.py - m.a[1] + 1.4); stem.scale.set(0.3, h, 0.3); stem.position.y = -h / 2 - 0.12; }
    if (puff) { puff.rotation.z = 0.06 * sin(t * 1.3); puff.rotation.y = 0.1 * sin(t * 0.8); }
  });
  return o;
}
function dew(m) {
  const o = new THREE.Group(), wet = new THREE.MeshPhysicalMaterial({ color: lin('#d8f4ff'), roughness: 0.02, transparent: true, opacity: 0.75, clearcoat: 1 });
  if (m.skin === 'dew') { const d = new THREE.Mesh(G.ball, wet); d.scale.setScalar(0.24); d.position.y = 0.2; d.userData.fx = true; const s = new THREE.Mesh(G.bead, glow('#ffffff', 3)); s.scale.setScalar(0.04); s.position.set(0.08, 0.32, 0.14); o.add(d, s); }
  else { const b = new Bag(), mt = mat(); for (let i = 0; i < 9; i++) { const a = i * 0.7; b.add(mt, G.rod, [cos(a) * 0.12, 0.4, sin(a) * 0.12], [sin(a) * 0.25, 0, -cos(a) * 0.25], [0.02, 0.8, 0.02], '#c89838'); b.add(mt, G.bead, [cos(a) * 0.24, 0.85, sin(a) * 0.24], undefined, [0.07, 0.17, 0.07], '#fff4d0'); } b.into(o); }
  return o;
}

const SELF = {
  dust: [0.25, 0.05, '#fff8e0'], trim: null, rail: {}, thick: 0.22,
  floor: { main: ['#a8d868', '#98cc58'], table: ['#b08060', '#a47454'], lawn: ['#a4dc5c', '#94d04c'], cloth: ['#f0c468', '#e4b458'], court: ['#b898d8', '#a888cc'] },
  skirt: (w) => (w.cell.mat === 'table' ? 0.3 : 0.6),
  mat(name) {
    if (name === 'table') return mat({ map: noise('#e8d8c8', ['#fff8ec', '#b89880', '#d0b098'], 900, 6), roughness: 0.9 });
    if (['main', 'lawn', 'cloth', 'court'].includes(name)) return mat({ map: noise('#e0e0e0', ['#ffffff', '#bcbcbc', '#f4f4f4'], 1400, 5), roughness: 0.8 });
    return mat({ roughness: name === 'chute' || name === 'pitcher' ? 0.3 : 0.55, side: THREE.DoubleSide });
  },
  side(name) { return new THREE.MeshStandardMaterial({ color: lin({ table: '#6a4430', leaf: '#3c7c2c', petal: '#c88010', chute: '#90a838', cloth: '#a87030', court: '#584080', lawn: '#7c5030' }[name] || '#7c5838'), roughness: 0.7, side: THREE.DoubleSide }); },
  paint(s, u, v, [x, y, z]) {
    const k = s.skin || s.mat, line = (q, w) => abs(q - Math.round(q)) < w, e = abs(v - 0.5) * 2;
    if (k === 'leaf' || k === 'leaf2' || k === 'weed') {
      const vein = e < 0.06 || line(u * 7 - e * 1.6, 0.07);
      return vein ? '#d8f498' : mix(k === 'leaf2' ? '#48a838' : '#62bc34', '#a8dc48', e * e + 0.15 * sin(u * 23 + v * 11));
    }
    if (k === 'petal') { // ひまわりの花盤と花びら
      if (v < 0.64) { const a = u * TAU, q = v * 5.2, spiral = sin(a * 13 + q * 3.4) * sin(a * 13 - q * 3.4); return mix(mix('#6a3a10', '#b87820', S(0.35, 0.64, v)), '#f0b830', spiral > 0.35 ? 0.6 : 0); }
      return mix('#ffb400', '#ffe440', S(0.66, 1, v) + 0.25 * sin(u * TAU * 22));
    }
    if (k === 'bud') return mix(v < 0.2 ? '#ffd030' : '#ff78b0', '#fff0f8', S(0.3, 1, v) + 0.18 * sin(u * TAU * 16) * S(0.2, 0.5, v));
    if (k === 'bridge') return mix('#ff9cc8', '#ffe0f0', e + (line(u * 6 - e, 0.08) ? 0.5 : 0));
    if (k === 'pitcher') return e > 0.82 ? '#c83860' : line(u * 24, 0.1) ? '#e8f890' : mix('#a8d048', '#c04868', S(0.1, 0.9, u) + (sin(x * 9) * sin(z * 9) > 0.5 ? 0.35 : 0));
    return '#ffffff';
  },
  rails(rails) {
    const b = new Bag(), m = mat({ roughness: 0.7 }), up = V3(0, 1, 0), r = rng(3);
    for (const q of rails) {
      const u = V3(...q.u), c = V3(...q.c), top = c.clone().addScaledVector(V3(...q.v), q.e[1] - 0.06), len = q.e[0] * 2, [x, , z] = q.c;
      const winter = z > 50.5 && q.c[1] < 3, dusk = z < -14, autumn = z < 9 && !dusk, col = winter ? '#c8a070' : autumn ? '#a86828' : dusk ? '#c8a0d8' : '#6cac38';
      const quat = new THREE.Quaternion().setFromUnitVectors(up, u);
      if (winter) {
        const side = V3().crossVectors(u, up).normalize(), pts = [];
        for (let t = 0, n = ceil(len / 0.8); t <= n; t++) { const p = c.clone().addScaledVector(u, -q.e[0] + len * t / n).addScaledVector(side, (r() - 0.5) * 0.14); p.y += (r() - 0.45) * 0.16; pts.push([p.x, p.y, p.z]); if (t % 2 === 0) { b.add(m, G.ball, [p.x, c.y - q.e[1] + 0.06, p.z], [r(), r() * 6, r()], [0.26, 0.2, 0.22], mix('#5a3a2c', '#9a705a', r())); b.add(m, G.rod, [p.x, c.y, p.z], [r() - 0.5, 0, r() - 0.5], [0.05, q.e[1] * 2, 0.05], '#d0a878'); } }
        b.add(m, tube(pts, 0.11, pts.length * 3, 6), undefined, undefined, 1, '#dcb888');
        continue;
      }
      b.put(m, G.rod, new THREE.Matrix4().compose(top, quat, V3(0.07, len, 0.07)), col);
      for (let t = -q.e[0]; t <= q.e[0]; t += 0.55) {
        const p = c.clone().addScaledVector(u, t);
        b.put(m, G.rod, new THREE.Matrix4().compose(p, new THREE.Quaternion(), V3(0.05, q.e[1] * 2 + 0.05, 0.05)), col);
        if (!winter && r() < 0.6) b.add(m, G.bead, [p.x, p.y + q.e[1], p.z], [r(), r() * 6, r()], [0.14, 0.05, 0.08], autumn ? '#e05830' : dusk ? '#ffd0f0' : '#90d850');
      }
    }
    return b.into(new THREE.Group());
  },
  mover: (m, kit) => (m.type === 'tray' ? carrier(m, kit) : m.type === 'bump' ? dew(m) : null),
  goal(Q, { anim }) {
    const o = new THREE.Group(), x = Q.x + Q.w / 2, z = Q.z + Q.d / 2, y = Q.h;
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.045, 8, 60), glow('#ffe060', 3))); ring.rotation.x = PI / 2; ring.position.set(x, y + 0.06, z); o.add(ring);
    // 丘のつぼみ。近づくほどゆるみ、着くと満開
    const petal = blade(3.4, 1.25, 0.16, 12, 6), layers = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) {
      const a = i * TAU / 9 + j * 0.35, hinge = new THREE.Group(), p = shade(new THREE.Mesh(petal, new THREE.MeshStandardMaterial({ color: lin(j ? '#ffc0e0' : '#ff68a8'), emissive: lin(j ? '#a05070' : '#802850'), roughness: 0.45, side: THREE.DoubleSide })));
      p.scale.setScalar(j ? 0.8 : 1); hinge.position.set(-27 + cos(a) * 3.4, 13.9 - j * 0.3, -32 + sin(a) * 3.4); hinge.rotation.y = -a; hinge.add(p); o.add(hinge); layers.push([p, j, a]);
    }
    const seed = new THREE.Mesh(G.ball, glow('#ffd860', 2.5)); seed.scale.setScalar(0.18); seed.visible = false; o.add(seed);
    const sprout = new THREE.Group(); { const b = new Bag(), m = mat(); b.add(m, G.rod, [0, 0.3, 0], undefined, [0.06, 0.6, 0.06], '#70c040'); for (const s of [0, PI]) b.add(m, blade(0.6, 0.25, 0.3), [0, 0.55, 0], [0, s - PI / 4, 0.2], 1, '#90e050'); b.into(sprout); } sprout.scale.setScalar(0.001); o.add(sprout);
    // 花の内の明かりが丘へこぼれる
    const spill = (R0, R1, c, at) => {
      const q = new THREE.RingGeometry(R0, R1, 24, 5), P = q.attributes.position, col = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { const px = x + P.getX(i), pz = z - P.getY(i), d = hypot(P.getX(i), P.getY(i)); P.setXYZ(i, px, at(px, pz), pz); C.set(c).multiplyScalar((1 - (d - R0) / (R1 - R0)) ** 2); col.set([C.r, C.g, C.b], i * 3); }
      q.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), mesh = fx(new THREE.Mesh(q, m)); o.add(mesh); return m;
    };
    const ground = spill(1, 17, '#ffa860', (px, pz) => hill(px, pz) + 0.3), heartGlow = spill(0.01, 4.6, '#ffc870', () => y - 0.35);
    // 漂う光る花粉
    const motes = many(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), Array.from({ length: 90 }, (_, i) => ({ p: [x, y, z], s: 0.06, c: ['#fff890', '#d8ffa0', '#ffd0f0'][i % 3] })), false); o.add(motes);
    const mr = rng(5), drift = Array.from({ length: 90 }, () => [mr() * TAU, 3 + mr() * 9, mr(), 0.3 + mr()]);
    anim.push((t) => {
      drift.forEach(([a, d, h, v], i) => { const b = a + t * 0.05 * v, px = x + cos(b) * d, pz = z + sin(b) * d; motes.setMatrixAt(i, M.compose(V3(px, max(hill(px, pz) + 0.6, y - 4 + ((h * 9 + t * v * 0.4) % 9)), pz), Qn.identity(), V3().setScalar(0.035 + 0.045 * max(0, sin(t * 2 * v + a))))); });
      motes.instanceMatrix.needsUpdate = true;
      const k = 0.3 + 0.55 * open; ground.color.setScalar(k * 0.8); heartGlow.color.setScalar(k * 0.5);
    });
    // 平らな丘に、草の筋と花の影
    const lay = many(new THREE.CircleGeometry(1, 4).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ roughness: 1 }), Array.from({ length: 300 }, (_, i) => {
      const d = 4.5 + sqrt(mr()) * 15, a = mr() * TAU, px = x + cos(a) * d, pz = z + sin(a) * d, gx = (hill(px + 0.5, pz) - hill(px - 0.5, pz)), gz = (hill(px, pz + 0.5) - hill(px, pz - 0.5)), shadow = i < 100;
      return { p: [px, hill(px, pz) + 0.13, pz], r: [-Math.atan(gz), shadow ? 0 : 0.5 + sin(px * 0.3) * 0.5, Math.atan(gx)], s: shadow ? 0.25 + mr() * 0.35 : [0.45 + mr() * 0.6, 1, 0.05 + mr() * 0.04], c: shadow ? '#4c3888' : ['#a878c0', '#4c3c84', '#c088b8'][i % 3] };
    }), false); o.add(lay);
    // 着いたら、花が輪になって丘じゅうへ広がる
    const spots = [], rr = rng(7), M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), E = new THREE.Euler();
    for (let n = 0; n < 260; n++) {
      const d = 4.6 + sqrt(rr()) * 13, a = rr() * TAU, px = -27 + cos(a) * d, pz = -32 + sin(a) * d;
      if (px > -31 && px < -21 && pz > -31 && pz < -20) continue;
      spots.push({ d, p: V3(px, hill(px, pz) + 0.35, pz), s: 0.28 + rr() * 0.4, a: rr() * TAU, c: ['#ffffff', '#ff70b8', '#ffd840', '#70c0ff', '#d080ff', '#ff8848'][n % 6] });
    }
    const one = blade(1.25, 0.42, 0.5, 3, 1), cup = mergeGeometries([0, 1, 2, 3, 4, 5].map((i) => one.clone().rotateZ(0.45).rotateY(i * TAU / 6)));
    const burst = many(cup, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), spots.map((f) => ({ p: [f.p.x, f.p.y, f.p.z], s: 0.001, c: f.c })), false); burst.visible = false; burst.frustumCulled = false; o.add(burst);
    let open = 0, done = 0, last = 0;
    anim.push((t, w) => {
      const dt = clamp(t - last, 0, 0.05); last = t; done = w.done ? done + dt : 0;
      const near = S(14, 4, hypot(w.ball.x - x, w.ball.z - z)), target = w.done ? 1 : near * 0.45; open += (target - open) * (1 - exp(-dt * 2.2));
      // 手前の花びらは玉を隠さないように、はじめから寝かせておく
      for (const [p, j, a] of layers) { const front = max(0, cos(a - PI / 4)); p.rotation.z = lerp(lerp(1.15 + j * 0.2, 0.25, front), j ? 0.45 : -0.05, open); }
      ring.visible = !w.done;
      burst.visible = done > 0;
      if (done > 0) { spots.forEach((f, i) => { const k = clamp((done * 7 + 4 - f.d) / 2); burst.setMatrixAt(i, M.compose(f.p, Qn.setFromEuler(E.set(0, f.a + done * 0.4, 0)), V3().setScalar(max(0.001, f.s * S(0, 1, k) * (1 + 0.5 * sin(k * PI)))))); }); burst.instanceMatrix.needsUpdate = true; }
      const fall = clamp((done - 1.2) / 1.6); seed.visible = done > 1.2 && fall < 1; seed.position.set(x + fall * 4.5 + sin(fall * 9) * 0.3, lerp(y + 2.5, hill(x + 4.5, z + 4.5) + 0.1, fall * fall), z + fall * 4.5);
      sprout.position.set(x + 4.5, hill(x + 4.5, z + 4.5), z + 4.5); sprout.scale.setScalar(max(0.001, S(2.8, 3.8, done) * 1.6));
    });
    return o;
  },
  check(c, i, { anim }) {
    const o = new THREE.Group(), x = c.x + c.w / 2, z = c.z + c.d / 2;
    const m = new THREE.MeshStandardMaterial({ color: lin('#ffd850'), emissive: lin('#ffb020'), emissiveIntensity: 0.3, side: THREE.DoubleSide });
    const ps = [];
    for (let j = 0; j < 8; j++) { const h = new THREE.Group(), p = new THREE.Mesh(blade(0.5, 0.17, 0.35), m); h.position.set(x, (c.h || 0) + 0.03, z); h.rotation.y = j * TAU / 8; h.add(p); o.add(h); ps.push(p); }
    anim.push((t, w) => { const on = w.checkIndex >= i; m.emissiveIntensity = on ? 1.2 : 0.2; for (const p of ps) { p.rotation.z += ((on ? 0.05 : 1.35) - p.rotation.z) * 0.08; p.scale.setScalar(on ? 1.3 : 0.6); } });
    return o;
  },
  ground: -6,
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#8fd0ff'); q.addColorStop(1, '#fff0d8'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(k) {
    mat0 = mat({ side: THREE.DoubleSide, roughness: 0.5 }); k.fixed.add(skyPlane()); SELF.day = -1;
    land(k.group); scenery(k); deco(k); burrow(k); props(k); flight(k); meadows(k); trail(k);
  },
  mood(t, w, e) {
    const goal = seasonOf(w), dt = min(e.dt || 0.016, 0.1), jump = SELF.day < 0 || !SELF.seen || hypot(w.ball.x - SELF.seen[0], w.ball.z - SELF.seen[1]) > 3;
    const d = (SELF.day = jump ? goal : SELF.day + (goal - SELF.day) * (1 - exp(-dt * 1.8))); SELF.seen = [w.ball.x, w.ball.z];
    const i = min(4, floor(d)), f = d - i;
    const tint = (c, list) => c.set(list[i]).lerp(D.set(list[i + 1]), f);
    ['hi', 'mid', 'low'].forEach((n, q) => tint(U[n].value, SKY.map((s) => s[q])));
    U.t.value = t; U.dusk.value = S(3.4, 4, d) * S(4.8, 4.2, d); U.star.value = max(S(0.8, 0, d), S(3.4, 4, d) * S(4.8, 4.2, d));
    tint(e.sun.color, SUN); e.sun.intensity = lerp(POW[i], POW[i + 1], f);
    if (e.haze) { tint(e.haze.color, HAZE); e.haze.near = 8; e.haze.far = 34; }
  },
};
export default SELF;
