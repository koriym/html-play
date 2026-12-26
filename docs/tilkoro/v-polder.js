// 「海より低い国」の見た目。凍った運河、流氷、風車の水ねじ、堤、花の畑、跳ね橋、嵐の水門、夜明けの堤。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng, shade } from 'tilkoro/scene.js';

const LOW = -1.6;                       // 低い土地の地面
const C = (c) => new THREE.Color(c);
const V3 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M4 = new THREE.Matrix4(), S3 = new THREE.Vector3(1, 1, 1);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (v) => v * v * (3 - 2 * v);

/* ---------- 形と色をまとめて 1 枚にする ---------- */
const geos = {};
const base = (key, make) => geos[key] || (geos[key] = (() => { const g = make(); return g.index ? g.toNonIndexed() : g; })());
const BOX = () => base('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n = 10, top = 1) => base(`cyl${n}_${top}`, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = (d = 0) => base(`ball${d}`, () => new THREE.IcosahedronGeometry(1, d));
const GEM = () => base('gem', () => new THREE.TetrahedronGeometry(1.3));
// xy の断面を z 方向に 1 の厚みで押し出した形
const slab = (key, pts) => base(key, () => {
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
});
class Bag {
  constructor() { this.list = []; }
  put(geo, color, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    M4.compose(V3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S3.set(sx, sy, sz));
    return this.raw(geo, color, M4);
  }
  raw(geo, color, matrix) {
    const g = geo.clone().applyMatrix4(matrix), n = g.attributes.position.count, c = new Float32Array(n * 3), col = C(color);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.list.push(g); return this;
  }
  box(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.put(BOX(), color, x, y, z, w, h, d, rx, ry, rz); }
  cyl(color, x, y, z, r, h, n = 10, top = 1, rx = 0, rz = 0) { return this.put(CYL(n, top), color, x, y, z, r, h, r, rx, 0, rz); }
  ball(color, x, y, z, rx, ry = rx, rz = rx, d = 1) { return this.put(BALL(d), color, x, y, z, rx, ry, rz); }
  beam(color, a, b, t, t2 = t) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), len = d.length();
    M4.compose(p.add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(t, len, t2));
    return this.raw(BOX(), color, M4);
  }
  // 画面の外を描かずに済むよう、場所ごとに分けて束ねる
  tiles(mat, cast = true) {
    const cells = new Map();
    for (const g of this.list) { g.computeBoundingBox(); const k = Math.floor((g.boundingBox.min.x + 8) / 34) + '_' + Math.floor(g.boundingBox.min.z / 36); (cells.get(k) || cells.set(k, []).get(k)).push(g); }
    const o = new THREE.Group();
    for (const list of cells.values()) { this.list = list; o.add(this.mesh(mat, cast)); }
    this.list = []; return o;
  }
  mesh(mat, cast = true) {
    if (!this.list.length) return new THREE.Group();
    for (const g of this.list) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.castShadow = cast; m.receiveShadow = true; this.list = []; return m;
  }
}
let matte, wetwood, metal, glow;
function sharedMats() {
  if (matte) return;
  matte = phys({ vertexColors: true, roughness: 0.85 });
  wetwood = phys({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  metal = phys({ vertexColors: true, roughness: 0.3, metalness: 0.75 });
  glow = new THREE.MeshStandardMaterial({ color: '#3a2a18', emissive: C('#ffb45a'), emissiveIntensity: 0.3 });
}

/* ---------- 床と壁の絵(1 枚が 4 × 4 マス) ---------- */
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, a + r() * b * 0.6, r() * 3, 0, 7); g.fill(); } };
const fill = (g, s, c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
function bricks(g, s, r, cols, mortar) {
  fill(g, s, mortar);
  const u = s / 16;
  // 矢はずに組んだれんが道
  for (let j = -2; j < 18; j++) for (let i = -4; i < 20; i++) {
    const k = ((i - j) % 4 + 4) % 4; if (k !== 0 && k !== 3) continue;
    g.fillStyle = cols[(r() * cols.length) | 0];
    if (k === 0) g.fillRect(i * u + 2, j * u + 2, u * 2 - 4, u - 4); else g.fillRect(i * u + 2, j * u + 2, u - 4, u * 2 - 4);
  }
  speck(g, s, r, 700, ['rgba(255,235,210,.16)', 'rgba(40,15,10,.16)'], 1, 3);
}
function planks(g, s, r, cols, gap, n = 8) {
  const h = s / n;
  for (let j = 0; j < n; j++) {
    g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(0, j * h, s, h);
    g.strokeStyle = 'rgba(60,35,18,.28)'; g.lineWidth = 1.5;
    for (let k = 0; k < 7; k++) { const y = j * h + 5 + r() * (h - 10); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + k) * 2.5); g.stroke(); }
    g.fillStyle = gap; g.fillRect(0, j * h, s, 4);
    const x = r() * s; g.fillRect(x, j * h, 4, h); for (const d of [-12, 14]) for (const q of [0.28, 0.72]) { g.beginPath(); g.arc(x + d, j * h + h * q, 3, 0, 7); g.fill(); }
  }
}
const PAINT = {
  ice(g, s, r) {
    const q = g.createLinearGradient(0, 0, s, s); q.addColorStop(0, '#c4dcea'); q.addColorStop(0.5, '#e6f3f8'); q.addColorStop(1, '#c4dcea'); fill(g, s, q);
    for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(70,130,175,${0.05 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * s, r() * s, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    // スケートの刃の跡とひび
    for (let i = 0; i < 70; i++) { g.strokeStyle = i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(80,130,170,.55)'; g.lineWidth = 1 + r() * 1.6; const x = r() * s, y = r() * s, R = 60 + r() * 220, a = r() * 7; g.beginPath(); g.arc(x, y, R, a, a + 0.3 + r() * 0.9); g.stroke(); }
    for (let i = 0; i < 5; i++) { let x = r() * s, y = r() * s; g.strokeStyle = 'rgba(60,110,150,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 70; y += r() * 45; g.lineTo(x, y); } g.stroke(); }
    speck(g, s, r, 500, ['rgba(255,255,255,.9)'], 0.5, 1.6);
  },
  snow(g, s, r) {
    fill(g, s, '#edf3f8'); speck(g, s, r, 90, ['rgba(150,180,215,.22)', 'rgba(255,255,255,.7)'], 8, 26); speck(g, s, r, 900, ['#ffffff', 'rgba(120,160,200,.3)'], 0.8, 2);
    g.strokeStyle = 'rgba(90,140,185,.4)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
  },
  quay(g, s, r) { planks(g, s, r, ['#c4935e', '#b5814e', '#cfa06a', '#a97444'], '#4a2e1c'); speck(g, s, r, 260, ['rgba(245,250,255,.45)'], 1, 4); },
  tower(g, s, r) { planks(g, s, r, ['#d8b06c', '#c99c58', '#e0bc7a'], '#5a3a1e', 10); speck(g, s, r, 220, ['rgba(70,140,160,.25)', 'rgba(255,255,255,.2)'], 2, 7); },
  court(g, s, r) { bricks(g, s, r, ['#b4583c', '#a94d34', '#c06545', '#97442f', '#c4714c'], '#d8c6a8'); speck(g, s, r, 90, ['rgba(110,150,60,.55)'], 1.5, 4); },
  fair(g, s, r) {
    fill(g, s, '#3d4248'); const n = 9, u = s / n;
    for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { g.fillStyle = ['#8b929a', '#7a828c', '#9aa0a5', '#868079'][(r() * 4) | 0]; g.beginPath(); g.roundRect(i * u + (j % 2) * u / 2 + 3 + r() * 3, j * u + 3, u - 7, u - 7, 14); g.fill(); }
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(30,55,80,.42)'; g.beginPath(); g.ellipse(r() * s, r() * s, 14 + r() * 40, 9 + r() * 20, r() * 3, 0, 7); g.fill(); }
    speck(g, s, r, 800, ['rgba(255,255,255,.2)', 'rgba(20,20,20,.22)'], 0.8, 2);
  },
  floe(g, s, r) {
    fill(g, s, '#e4eef6'); speck(g, s, r, 120, ['rgba(140,180,215,.3)', '#ffffff'], 6, 22);
    // 黒い水の割れ目で氷を分ける
    const n = 6, u = s / n, pts = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + 0.15 + r() * 0.7) * u, (j + 0.15 + r() * 0.7) * u]);
    const img = g.getImageData(0, 0, s, s), d = img.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      let a = 1e9, b = 1e9; const ci = Math.floor(x / u), cj = Math.floor(y / u);
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const i = (ci + di + n * 2) % n, j = (cj + dj + n * 2) % n, p = pts[j * n + i], q = Math.hypot(x - p[0] - (ci + di - i) * u, y - p[1] - (cj + dj - j) * u); if (q < a) { b = a; a = q; } else if (q < b) b = q; }
      const e = b - a, k = (y * s + x) * 4;
      if (e < 7) { d[k] = 52; d[k + 1] = 100; d[k + 2] = 136; } else if (e < 14) { d[k] = 150; d[k + 1] = 204; d[k + 2] = 226; }
    }
    g.putImageData(img, 0, 0);
  },
  dawn(g, s, r) { bricks(g, s, r, ['#c4806a', '#b8705e', '#d29078', '#a86456'], '#ecd9c4'); speck(g, s, r, 120, ['#ffd9e0', '#fff0a8', '#ffffff'], 2, 4); },
  sandbag(g, s, r) {
    fill(g, s, '#5d4a32');
    const h = s / 6, w = s / 3;
    for (let j = 0; j < 6; j++) for (let i = -1; i < 3; i++) {
      const x = i * w + (j % 2 ? w / 2 : 0), y = j * h; g.fillStyle = ['#b89a6a', '#a88a5c', '#c2a676'][(r() * 3) | 0];
      for (const d of [0, s]) { g.beginPath(); g.roundRect(x + 4 + d, y + 4, w - 8, h - 8, 30); g.fill(); }
      g.strokeStyle = 'rgba(70,50,25,.6)'; g.lineWidth = 3; g.setLineDash([7, 7]); g.beginPath(); g.moveTo(x + 22, y + h / 2); g.lineTo(x + w - 22, y + h / 2); g.stroke(); g.setLineDash([]);
    }
    speck(g, s, r, 2200, ['rgba(60,40,20,.3)', 'rgba(255,240,200,.25)'], 0.7, 1.6); speck(g, s, r, 30, ['rgba(40,55,70,.28)'], 12, 34);
  },
  gate(g, s, r) {
    planks(g, s, r, ['#6e503a', '#5c4230', '#7a5a40'], '#241810', 9);
    for (const x of [s * 0.12, s * 0.5, s * 0.88]) { g.fillStyle = '#3f464d'; g.fillRect(x - 16, 0, 32, s); g.fillStyle = '#9aa4ac'; for (let y = 20; y < s; y += 52) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }
  },
  lawn(g, s, r) {
    fill(g, s, '#6f9c46'); speck(g, s, r, 2600, ['#85b552', '#5c8a38', '#9cc766'], 1, 4);
    for (let j = 0; j < 4; j++) { const col = ['#ff6f8e', '#ffd23e', '#ffffff', '#b06ae0'][j]; for (let i = 0; i < 170; i++) { g.fillStyle = col; g.beginPath(); g.arc(r() * s, j * s / 4 + 14 + r() * 26, 3 + r() * 3.5, 0, 7); g.fill(); } }
  },
  parlor(g, s, r) {
    bricks(g, s, r, ['#d9a066', '#c78c56', '#e3b076'], '#f0dfc0');
    for (let y = 0; y <= s; y += s / 2) { g.fillStyle = '#3f7f86'; g.fillRect(0, y - 9, s, 18); g.fillRect(y - 9, 0, 18, s); g.fillStyle = '#f7ead0'; for (let x = 20; x < s; x += 42) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.arc(y, x + 8, 5, 0, 7); g.fill(); } }
  },
  wall(g, s, r) {
    fill(g, s, '#d5c4aa'); const h = s / 16, w = s / 8;
    for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { g.fillStyle = ['#9d4f3a', '#8d4533', '#aa5c42', '#7e3e30'][(r() * 4) | 0]; g.fillRect(i * w + (j % 2) * w / 2 + 2, j * h + 2, w - 4, h - 4); }
    speck(g, s, r, 200, ['rgba(90,120,60,.3)', 'rgba(255,240,220,.15)'], 2, 8);
  },
  icewall(g, s, r) {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#e4f4fa'); q.addColorStop(1, '#8fc0d8'); fill(g, s, q);
    for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1 + r() * 4; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + 30 + r() * 90); g.stroke(); }
  },
};
const texes = {};
const pic = (name) => texes[name] || (texes[name] = canvasTex(512, (g, s) => PAINT[name](g, s, rng(name.length * 131 + 7))));
// 床の名前ごとの [絵, ざらつき, つや]
const FLOOR = { station: ['quay', 0.7, 0.2], ice: ['ice', 0.16, 0.9], floe: ['floe', 0.5, 0.45], fair: ['fair', 0.4, 0.6], tower: ['tower', 0.42, 0.55], court: ['court', 0.8, 0.1], lawn: ['lawn', 0.95, 0], parlor: ['parlor', 0.6, 0.3], dike: ['court', 0.8, 0.1], sandbag: ['sandbag', 0.6, 0.45], gate: ['gate', 0.45, 0.5], dawn: ['dawn', 0.6, 0.3], main: ['court', 0.8, 0.1] };

/* ---------- 水 ---------- */
const water = { uT: { value: 0 }, uStorm: { value: 0 }, uDeep: { value: C('#35617e') }, uLit: { value: C('#a8c8d8') } };
const waveGLSL = 'float wv(vec2 p,float t){return sin(p.x*.62+t*1.3)*.5+sin(p.y*.47-t*1.7+p.x*.2)*.35+sin((p.x+p.y)*1.4+t*2.6)*.15;}';
const waterMat = (swell, alpha = 1) => new THREE.ShaderMaterial({
  uniforms: water, transparent: alpha < 1, depthWrite: alpha >= 1,
  vertexShader: `uniform float uT,uStorm;varying vec3 p;varying float h;${waveGLSL}void main(){vec4 w=modelMatrix*vec4(position,1.);h=wv(w.xz,uT)*${swell.toFixed(3)}*(.25+uStorm);w.y+=h;p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform float uT,uStorm;uniform vec3 uDeep,uLit;varying vec3 p;varying float h;
  float H(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
  void main(){
    vec2 q=vec2((p.x-p.z)*.35,(p.x+p.z)*1.1);
    float a=n(q+vec2(uT*.35,uT*.6)),b=n(q*2.3-vec2(uT*.5,-uT*.2)),w=a*.65+b*.35;
    vec3 c=mix(uDeep,uLit,smoothstep(.52,.78,w)*.6+n(p.xz*.07+7.)*.25);
    c+=vec3(.9,.95,1.)*uStorm*smoothstep(.55,.95,h*1.1+n(p.xz*1.3+uT)*.45)*.7;
    gl_FragColor=vec4(c,${alpha.toFixed(2)});
    #include <colorspace_fragment>
  }`,
});

/* ---------- 人、家、風車 ---------- */
function person(bag, x, y, z, coat, hat, k = 1, ry = 0) {
  const s = Math.sin(ry), c = Math.cos(ry);
  for (const d of [-0.09, 0.09]) bag.box('#2e2a33', x + d * k * c, y + 0.16 * k, z - d * k * s, 0.11 * k, 0.32 * k, 0.12 * k, ry);
  bag.cyl(coat, x, y + 0.55 * k, z, 0.23 * k, 0.52 * k, 8, 0.6);
  bag.ball('#e9b88f', x, y + 0.96 * k, z, 0.14 * k);
  bag.ball(hat, x, y + 1.06 * k, z, 0.15 * k, 0.09 * k, 0.15 * k); bag.ball(hat, x, y + 1.17 * k, z, 0.05 * k);
  for (const d of [-1, 1]) bag.beam(coat, [x + d * 0.14 * k * c, y + 0.76 * k, z - d * 0.14 * k * s], [x + d * 0.34 * k * c, y + 0.5 * k, z - d * 0.34 * k * s], 0.08 * k);
}
function lantern(bag, lamps, x, y, z, h = 1) {
  bag.cyl('#38332f', x, y + h / 2, z, 0.035, h, 6); bag.cyl('#38332f', x, y + h + 0.24, z, 0.17, 0.08, 6, 0.1);
  lamps.box('#ffffff', x, y + h + 0.1, z, 0.17, 0.2, 0.17);
}
const TRI = [[-0.5, 0], [0.5, 0], [0, 0.62]];
const GABLES = [
  TRI,
  [[-0.5, 0], [0.5, 0], [0.5, 0.16], [0.36, 0.16], [0.36, 0.32], [0.23, 0.32], [0.23, 0.48], [0.11, 0.48], [0.11, 0.68], [-0.11, 0.68], [-0.11, 0.48], [-0.23, 0.48], [-0.23, 0.32], [-0.36, 0.32], [-0.36, 0.16], [-0.5, 0.16]],
  [[-0.5, 0], [0.5, 0], [0.45, 0.1], [0.3, 0.16], [0.24, 0.32], [0.24, 0.5], [0.16, 0.62], [0, 0.68], [-0.16, 0.62], [-0.24, 0.5], [-0.24, 0.32], [-0.3, 0.16], [-0.45, 0.1]],
  [[-0.5, 0], [0.5, 0], [0.25, 0.2], [0.21, 0.2], [0.21, 0.56], [0.28, 0.56], [0, 0.74], [-0.28, 0.56], [-0.21, 0.56], [-0.21, 0.2], [-0.25, 0.2]],
  [[-0.5, 0], [0.5, 0], [0.13, 0.56], [0.13, 0.7], [-0.13, 0.7], [-0.13, 0.56]],
];
// 切妻を運河(+x)へ向けた家。type は切妻の形
function house(bag, lamps, x, z, w, h, type, col, r, snow = true) {
  const d = 2.6, y = LOW;
  bag.box(col, x - d / 2, y + h / 2, z, d, h, w - 0.04);
  bag.put(slab('gable' + type, GABLES[type]), col, x - 0.06, y + h, z, w - 0.04, w, 0.16, 0, Math.PI / 2, 0);
  bag.put(slab('gable' + type, GABLES[type]), '#f4ecd9', x - 0.1, y + h + 0.05, z, w + 0.08, w + 0.08, 0.1, 0, Math.PI / 2, 0);
  const rise = w * 0.5, len = Math.hypot(w / 2, rise), ang = Math.atan2(rise, w / 2), roof = ['#4d4a55', '#7a3b2c', '#3f4f55'][(r() * 3) | 0];
  for (const s of [-1, 1]) { bag.box(roof, x - d / 2 - 0.2, y + h + rise / 2, z + s * w / 4, d - 0.35, 0.12, len, 0, s * ang); if (snow) bag.box('#f4f8fc', x - d / 2 - 0.2, y + h + rise / 2 + 0.09, z + s * w / 4, d - 0.5, 0.04, len * 0.62, 0, s * ang); }
  if (!snow) for (const dx of [-0.6, -1.8]) for (const fy of [y + 0.8, y + 1.9]) { bag.box('#f7f1e1', x + dx, fy, z + w / 2 - 0.01, 0.5, 0.6, 0.05); bag.box('#2c4356', x + dx, fy, z + w / 2 + 0.02, 0.36, 0.48, 0.02); }
  bag.box('#6b3428', x - d * 0.7, y + h + rise * 0.8, z, 0.32, 0.7, 0.32);
  for (let fy = y + 1.5; fy < y + h - 0.2; fy += 1.05) for (let i = -1; i <= 1; i += 2) {
    const wz = z + i * w * 0.22; bag.box('#f7f1e1', x + 0.015, fy, wz, 0.05, 0.66, w * 0.27);
    if (r() < 0.45) lamps.box('#ffffff', x + 0.05, fy, wz, 0.02, 0.52, w * 0.19); else bag.box('#2c4356', x + 0.05, fy, wz, 0.02, 0.52, w * 0.19);
    bag.box('#f7f1e1', x + 0.065, fy, wz, 0.02, 0.52, 0.04);
  }
  bag.box(['#2e5b4b', '#27496d', '#7b2d2a'][(r() * 3) | 0], x + 0.03, y + 0.45, z, 0.06, 0.9, w * 0.26);
  bag.box('#f7f1e1', x + 0.04, y + h - 0.02, z, 0.14, 0.14, w);
  bag.beam('#4a3426', [x, y + h + rise * 0.45, z], [x + 0.45, y + h + rise * 0.45, z], 0.08);
}
// 八角の塔と回る羽根。羽根は見ている側(+x, +z)へ向ける
function windmill(bag, sails, x, z, hub, base0 = LOW, k = 1) {
  const h = hub - base0;
  bag.cyl('#8d4a36', x, base0 + h * 0.18, z, 1.7 * k, h * 0.36, 8, 0.84);
  bag.cyl('#5d4d3a', x, base0 + h * 0.66, z, 1.42 * k, h * 0.62, 8, 0.66);
  bag.cyl('#e9dfc8', x, base0 + h * 0.37, z, 1.62 * k, 0.14, 8, 1);
  bag.cyl('#3f342a', x, hub + 0.15, z, 1.05 * k, 1.0 * k, 8, 0.3);
  for (let i = 0; i < 3; i++) bag.box('#f2ead6', x + 1.02 * k, base0 + h * (0.45 + i * 0.13), z + 1.02 * k - 0.3, 0.3, 0.45, 0.3, Math.PI / 4);
  const spin = new THREE.Group(), b = new Bag(), L = 3.2 * k;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [u * c - v * s, u * s + v * c, 0];
    b.beam('#6b4a2e', at(0, 0), at(L, 0), 0.13, 0.1);
    for (let j = 0.3; j <= 1.001; j += 0.14) b.beam('#efe6cf', at(L * j, 0), at(L * j, 0.72 * k), 0.05);
    for (const v of [0.36, 0.72]) b.beam('#efe6cf', at(L * 0.3, v * k), at(L, v * k), 0.05);
  }
  b.ball('#3a2c20', 0, 0, 0, 0.3 * k);
  spin.add(b.mesh(wetwood));
  const o = new THREE.Group(); o.add(spin); o.position.set(x + 0.95 * k, hub, z + 0.95 * k); o.rotation.y = Math.PI / 4; o.updateMatrix();
  sails.push({ o, spin, k: 0.55 + Math.abs(z) * 0.004, ph: x });
}
// らせんの羽根。y 軸に沿った長さ len、外の半径 r
function helix(len, r0, r1, pitch, color) {
  const n = Math.ceil(len / pitch * 20), P = [], c = C(color), col = [];
  const at = (i, rad) => { const y = -len / 2 + len * i / n, a = (y / pitch) * Math.PI * 2; return [Math.cos(a) * rad, y, Math.sin(a) * rad]; };
  for (let i = 0; i < n; i++) { const a = at(i, r0), b = at(i, r1), d = at(i + 1, r1), e = at(i + 1, r0); P.push(...a, ...b, ...d, ...a, ...d, ...e); }
  for (let i = 0; i < P.length / 3; i++) col.push(c.r, c.g, c.b);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
// 水ねじ。a から b へ斜めに置き、回すと水の玉が昇る
function screw(anim, a, b, radius, blade) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const o = new THREE.Group(), spin = new THREE.Group(), pitch = radius * 1.25;
  o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const mat = phys({ vertexColors: true, roughness: 0.45, clearcoat: 0.6, side: THREE.DoubleSide });
  const h = shade(new THREE.Mesh(helix(len - 0.2, 0.14, radius, pitch, blade), mat)); spin.add(h);
  const e = shade(new THREE.Mesh(helix(len - 0.2, radius - 0.06, radius + 0.06, pitch, '#3f3328'), mat)); e.position.y = 0.05; spin.add(e);
  spin.add(new Bag().cyl('#6a4426', 0, 0, 0, 0.16, len + 0.5, 8).cyl('#c9783c', 0, len / 2 + 0.28, 0, 0.3, 0.16, 8).mesh(metal));
  o.add(spin);
  // 下半分だけの樋
  const down = new THREE.Vector3(0, -1, 0).applyQuaternion(o.quaternion.clone().invert()), th = Math.atan2(down.x, down.z);
  const trough = shade(new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.14, radius + 0.14, len, 18, 6, true, th - 1.5, 3.0), phys({ color: '#8a6440', roughness: 0.6, side: THREE.DoubleSide }))); o.add(trough);
  const rim = new Bag();
  for (const s of [-1.5, 1.5]) rim.beam('#e8d9b8', [Math.sin(th + s) * (radius + 0.16), -len / 2, Math.cos(th + s) * (radius + 0.16)], [Math.sin(th + s) * (radius + 0.16), len / 2, Math.cos(th + s) * (radius + 0.16)], 0.13);
  for (let k = -2; k <= 2; k++) for (let i = 0; i < 8; i++) { const p = th - 1.5 + i * 3 / 8, q = p + 3 / 8, R = radius + 0.19, y = k * len / 4.4; rim.beam('#4a4f55', [Math.sin(p) * R, y, Math.cos(p) * R], [Math.sin(q) * R, y, Math.cos(q) * R], 0.07, 0.11); }
  o.add(rim.mesh(metal));
  const wm = new THREE.MeshStandardMaterial({ color: C('#4fb6e0'), emissive: C('#1d6c96'), emissiveIntensity: 0.55, roughness: 0.1, transparent: true, opacity: 0.82, depthWrite: false });
  const n = Math.max(3, Math.floor(len / pitch)), drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), wm, n * 4); drops.userData.fx = true; drops.frustumCulled = false; o.add(drops);
  const dummy = new THREE.Object3D();
  anim.push((t) => {
    const turn = t * 0.45; spin.rotation.y = turn * Math.PI * 2;
    for (let i = 0; i < n * 4; i++) {
      const k = Math.floor(i / 4), j = i % 4, u = ((k + turn) % n) / n, y = -len / 2 + u * n * pitch + (j - 1.5) * 0.11, side = th + (j - 1.5) * 0.3 + Math.sin(t * 5 + i) * 0.05;
      dummy.position.set(Math.sin(side) * radius * 0.7, Math.min(len / 2, y), Math.cos(side) * radius * 0.7); dummy.scale.set(radius * 0.25, radius * 0.17, radius * 0.25); dummy.updateMatrix(); drops.setMatrixAt(i, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  });
  return o;
}
function sailboat(col, sail) {
  const b = new Bag();
  b.put(slab('hull', [[-0.62, 0.5], [0.62, 0.5], [0.4, 0], [-0.45, 0]]), col, 0, -0.1, 0, 2.6, 1, 1.0);
  b.box('#f2e4c4', 0, 0.42, 0, 2.9, 0.1, 1.06); b.cyl('#6a4a30', 0.1, 2.1, 0, 0.06, 3.6, 6);
  b.put(slab('mainsail', [[0, 0], [1.5, 0.1], [0.9, 2.5], [0, 3]]), sail, 0.15, 0.75, 0, 1, 1, 0.07);
  b.put(slab('jib', [[0, 0], [-1.3, 0], [0, 2.5]]), '#f6efdd', 0.03, 0.8, 0, 1, 1, 0.06);
  b.box('#d9443a', 0.45, 3.95, 0, 0.7, 0.18, 0.03);
  const o = new THREE.Group(); o.add(b.mesh(wetwood)); return o;
}

// 堤の草の斜面の断面 [肩から裾への割合, 高さの割合]
const PROF = [[0, 1], [0.1, 0.98], [0.22, 0.9], [0.42, 0.66], [0.62, 0.38], [0.8, 0.16], [0.92, 0.05], [1, 0]];
const prof = (u) => { const i = PROF.findIndex(([q]) => q >= u); if (i <= 0) return u > 1 ? 0 : 1; const [a, ha] = PROF[i - 1], [b, hb] = PROF[i]; return ha + (hb - ha) * (u - a) / (b - a); };
const hill = (run, top) => slab(`hill${run}_${top}`, [[0, 0], ...PROF.slice().reverse().map(([u, h]) => [u * run, h * (top - LOW)])]);
// 草の房、裾の石、羊の道、羊、水の跡。(x0, z0) が肩の端で、along の向きに len、裾は run だけ先
function dress(deco, r, along, x0, z0, len, run, top) {
  const at = (u, t, up = 0) => (along === 'z' ? [x0 + u * run, LOW + prof(u) * (top - LOW) + up, z0 + t] : [x0 + t, LOW + prof(u) * (top - LOW) + up, z0 + u * run]);
  for (let i = 0; i < len * 2.6; i++) {
    const [x, y, z] = at(r() * 0.96, r() * len), col = ['#7cab46', '#8cb852', '#5f8c38', '#a3bd5e'][(r() * 4) | 0];
    for (let k = -1; k <= 1; k++) deco.put(GEM(), col, x + k * 0.09, y + 0.12, z + k * 0.05, 0.08, 0.22 + r() * 0.16, 0.08, k * 0.25, r() * 6, -k * 0.45);
  }
  for (let t = 0.3; t < len; t += 0.62) {
    const [x, y, z] = at(0.97 + r() * 0.05, t);
    deco.ball(['#a9a293', '#8d877b', '#bfb6a4'][(r() * 3) | 0], x, y + 0.14, z, 0.36 + r() * 0.12, 0.24 + r() * 0.14, 0.34, 0);
    if (r() < 0.35) { const [px, , pz] = at(1.16, t); deco.cyl('#4f7486', px, LOW + 0.1, pz, 0.35 + r() * 0.4, 0.02, 9); }
  }
  const way = (t) => 0.46 + 0.09 * Math.sin((z0 + x0 + t) * 0.45);
  for (let t = 0; t < len - 0.01; t += 1.1) { const e = Math.min(len, t + 1.1); deco.beam('#cdb183', at(way(t), t, 0.04), at(way(e), e, 0.04), along === 'z' ? 0.55 : 0.12, along === 'z' ? 0.12 : 0.55); }
  for (let t = 1.5 + r() * 3; t < len - 1; t += 5.5 + r() * 4) {
    const [x, y, z] = at(way(t), t, 0.06), a = (along === 'z' ? Math.PI / 2 : 0) + (r() < 0.5 ? Math.PI : 0), c = Math.cos(a), q = Math.sin(a), o = (u, h, v = 0) => [x + u * c + v * q, y + h, z - u * q + v * c];
    deco.put(BALL(1), '#f6f1e6', ...o(0, 0.42), 0.42, 0.28, 0.27, 0, a, 0).ball('#3a3230', ...o(0.45, 0.55), 0.16, 0.15, 0.14, 0);
    for (const u of [-0.2, 0.2]) for (const v of [-0.13, 0.13]) deco.box('#3a3230', ...o(u, 0.11, v), 0.07, 0.24, 0.07, a);
  }
  for (let t = 2 + r() * 4; t < len; t += 6 + r() * 5) for (let k = 0; k < 4; k++) deco.beam('#55803a', at(0.1 + k * 0.2, t + Math.sin(k * 2) * 0.12, 0.02), at(0.1 + (k + 1) * 0.2, t + Math.sin(k * 2 + 2) * 0.12, 0.02), 0.2 - k * 0.035, 0.05);
}
// 花のうね。along の向きに a0 から a1、幅 w、盛り上がり h
function bed(bag, r, along, a0, a1, c, w, y, h, col, step) {
  const OFF = [-0.5, -0.34, 0, 0.34, 0.5], HI = [0, 0.72, 1, 0.72, 0], base = C(col), leaf = C('#4f8a34');
  for (let s0 = a0; s0 < a1 - 0.01; s0 += 9) {
    const s1 = Math.min(a1, s0 + 9), n = Math.max(1, Math.round((s1 - s0) / step));
    const grid = [...Array(n + 1)].map((_, i) => OFF.map((o, j) => { const a = s0 + (s1 - s0) * i / n, up = y + HI[j] * h * (0.65 + r() * 0.7), q = c + o * w; return along === 'x' ? [a, up, q] : [q, up, a]; }));
    const P = [], K = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      const p = grid[i][j], q = grid[i + 1][j], u = grid[i][j + 1], v = grid[i + 1][j + 1];
      for (const t of along === 'x' ? [[p, u, q], [q, u, v]] : [[p, q, u], [q, v, u]]) {
        const k = base.clone().multiplyScalar(0.78 + r() * 0.42); if (j === 0 || j === 3) k.lerp(leaf, 0.55 + r() * 0.3);
        for (const pt of t) { P.push(...pt); K.push(k.r, k.g, k.b); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); bag.list.push(g);
  }
}
const TULIP = ['#e62f45', '#ffc81c', '#8c46c4', '#ff78b0'];
// 水路の小さな太鼓橋。z の向きに渡る
function bridge(bag, x, y, z, span) {
  for (let i = 0; i < 5; i++) { const u = (i - 2) / 2.5, up = 0.34 * (1 - u * u); bag.box(i % 2 ? '#b98a58' : '#a57848', x, y + up, z + u * span / 2, 0.9, 0.1, span / 5 + 0.04, 0, u * 0.5); for (const s of [-1, 1]) bag.box('#f7f1e1', x + s * 0.43, y + up + 0.2, z + u * span / 2, 0.06, 0.36, 0.06).box('#f7f1e1', x + s * 0.43, y + up + 0.38, z + u * span / 2, 0.06, 0.06, span / 5 + 0.06, 0, u * 0.5); }
}
// 夜明けの空。地平の光と、底の平らな雲の層
function dawnSky() {
  const o = new THREE.Group();
  const glowTex = canvasTex(256, (g, s) => { const q = g.createLinearGradient(0, s, 0, 0); q.addColorStop(0, 'rgba(255,214,150,1)'); q.addColorStop(0.3, 'rgba(255,184,160,.75)'); q.addColorStop(1, 'rgba(170,170,220,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); const d = g.createRadialGradient(s * 0.56, s * 0.95, 0, s * 0.56, s * 0.95, s * 0.2); d.addColorStop(0, 'rgba(255,252,225,1)'); d.addColorStop(0.25, 'rgba(255,240,190,.85)'); d.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = d; g.fillRect(0, 0, s, s); });
  const band = new THREE.Mesh(new THREE.PlaneGeometry(620, 64), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, fog: false, depthWrite: false })); band.position.set(-70, 30, -352); o.add(band);
  const dome = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), r = rng(912);
  const mats = ['#b7a2c8', '#f4bfae', '#fff0e2'].map((c) => new THREE.MeshBasicMaterial({ color: c, fog: false }));
  for (const [cx, cy, w] of [[-168, 30, 70], [-108, 20, 48], [-40, 34, 76], [30, 24, 56], [-124, 52, 60], [60, 46, 60]]) for (let k = 0; k < 3; k++) for (let i = 0; i < 7 - k * 2; i++) {
    const u = (i - (6 - k * 2) / 2) / 6, m = new THREE.Mesh(dome, mats[k]), R = w * (0.23 - 0.03 * k) * (1.1 - Math.abs(u)) * (0.8 + r() * 0.4);
    m.position.set(cx + u * w, cy + k * 1.5, -340 + k * 2 + r()); m.scale.set(R * 1.5, R * 0.62, R * 0.5); o.add(m);
  }
  o.traverse((m) => { m.userData.fx = true; }); o.visible = false; return o;
}

/* ---------- 乗り物と動くもの ---------- */
function tray(m, kit) {
  const o = new THREE.Group(), car = new THREE.Group(), bag = new Bag(), W = m.hw, D = m.hd, barge = m.skin === 'barge';
  if (barge) {
    bag.box('#c89458', 0, -0.07, 0, W * 2, 0.14, D * 2);
    bag.put(slab('hull', [[-0.62, 0.5], [0.62, 0.5], [0.4, 0], [-0.45, 0]]), '#2f6b62', 0, -0.62, 0, (W + 0.5) * 1.65, 1.0, D * 2 + 0.3);
    for (const s of [-1, 1]) {
      bag.box('#e8d3a4', 0, 0.06, s * (D + 0.12), W * 2 + 0.7, 0.22, 0.24);
      for (let i = 0; i < 22; i++) { const x = -W + 0.12 + i * (W * 2 - 0.24) / 21, col = ['#ff5d7e', '#ffd23e', '#ffffff', '#b06ae0', '#ff8c34'][i % 5]; bag.box('#4e8a36', x, 0.25, s * (D + 0.12), 0.04, 0.2, 0.04).ball(col, x, 0.4 + (i % 3) * 0.04, s * (D + 0.12), 0.09, 0.11, 0.09, 0); }
    }
    // 縁で競走するかたつむり
    for (const [x, col] of [[-0.5, '#c9783c'], [0.3, '#8a5a9a']]) { const snail = new Bag().ball('#b9c48a', 0.08, 0.04, 0, 0.17, 0.05, 0.07).ball(col, 0, 0.13, 0, 0.11, 0.11, 0.07).beam('#b9c48a', [0.2, 0.05, 0], [0.26, 0.19, 0], 0.025).mesh(wetwood, false); car.add(snail); kit.anim.push((t) => snail.position.set(x + ((t * 0.04 + x) % 0.7), 0.17, D + 0.14)); }
  } else {
    bag.box('#b9854e', 0, -0.09, 0, W * 2, 0.18, D * 2);
    for (let i = -3; i <= 3; i++) bag.box('#6c4525', i * W / 3.5, 0.004, 0, 0.03, 0.006, D * 2);
    for (const s of [-1, 1]) { bag.box('#8c5a32', s * (W + 0.02), m.wall / 2 - 0.05, 0, 0.14, m.wall, D * 2 + 0.06).box('#e8c88a', s * (W + 0.02), m.wall - 0.01, 0, 0.2, 0.07, D * 2 + 0.1); for (const q of [-0.6, 0.6]) bag.box('#4a4f55', s * (W + 0.1), m.wall / 2 - 0.1, q * D, 0.05, m.wall + 0.1, 0.12); }
    bag.cyl('#4a4f55', 0, -0.3, 0, 0.3, W * 2 + 0.3, 8, 1, 0, Math.PI / 2);
  }
  car.add(bag.mesh(wetwood));
  const sides = { n: [0, -D, W * 2, 0.12], s: [0, D, W * 2, 0.12], e: [W, 0, 0.12, D * 2], w: [-W, 0, 0.12, D * 2] };
  const gates = m.sides.map((k) => { const [x, z, w, d] = sides[k], g = new Bag().box('#d9a860', 0, 0.18, 0, w * 0.96, 0.34, d).box('#f2d8a0', 0, 0.37, 0, w, 0.07, d + 0.04).mesh(wetwood); g.position.set(x, 0, z); car.add(g); return [k, g]; });
  o.add(car);
  kit.anim.push(() => { car.position.set(m.px, m.py, m.pz); for (const [k, g] of gates) g.position.y = m.open === k ? -0.44 : 0; });
  return o;
}
function drawbridge(m, kit) {
  const o = new THREE.Group(), deck = new THREE.Group(), arm = new THREE.Group(), b = new Bag(), L = 2.4;
  for (let i = 0; i < 8; i++) b.box(i % 2 ? '#f4efe2' : '#e2d9c4', 0, -0.08, 0.15 + i * (L / 8), 2.3, 0.14, L / 8 - 0.03);
  for (const s of [-1, 1]) b.box('#d9443a', s * 1.12, 0.02, L / 2, 0.1, 0.08, L);
  deck.add(b.mesh(wetwood)); deck.position.set(m.x, m.y + 0.02, m.z - L / 2); o.add(deck);
  const fr = new Bag();
  for (const s of [-1, 1]) { fr.box('#f4efe2', m.x + s * 1.45, m.y + 1.5, m.z - 1.3, 0.24, 3.3, 0.24); fr.box('#8d4a36', m.x + s * 1.45, LOW + (m.y - LOW) / 2, m.z - 1.3, 0.6, m.y - LOW, 0.6); }
  fr.box('#f4efe2', m.x, m.y + 3.15, m.z - 1.3, 3.1, 0.2, 0.2); o.add(fr.mesh(wetwood));
  const a = new Bag();
  for (const s of [-1, 1]) { a.box('#fbf7ec', s * 1.45, 0, 0.35, 0.18, 0.2, 3.2); a.beam('#3a3c40', [s * 1.2, 0, 1.9], [s * 1.1, -2.9, 2.35], 0.05); a.box('#2e3338', s * 1.45, -0.08, -1.2, 0.34, 0.42, 0.5); }
  arm.add(a.mesh(wetwood)); arm.position.set(m.x, m.y + 3.3, m.z - 1.3); o.add(arm);
  kit.anim.push((t, w) => {
    const q = w.t - m.hit, k = m.hit && q < 1.4 ? (q < 0.16 ? q / 0.16 : Math.max(0, 1 - (q - 0.5) / 0.9)) : 0, ang = Math.min(1, k) * 0.95;
    deck.rotation.x = -ang; arm.rotation.x = -ang * 0.8;
  });
  return o;
}
function gear(m, kit) {
  const o = new THREE.Group(), spin = new THREE.Group(), b = new Bag(), R = m.r;
  b.cyl('#586069', 0, -0.14, 0, R, 0.27, 48);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; b.box('#444b53', Math.cos(a) * (R + 0.2), -0.24, -Math.sin(a) * (R + 0.2), 0.45, 0.3, 0.36, a); }
  for (const [rad, col] of [[R * 0.92, '#8d969e'], [R * 0.82, '#586069'], [R * 0.36, '#9a6a3a'], [R * 0.26, '#586069']]) b.cyl(col, 0, -0.14 + (R - rad) * 0.002, 0, rad, 0.275, 40);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.box('#9aa3ab', Math.cos(a) * R * 0.59, 0.002, -Math.sin(a) * R * 0.59, R * 0.46, 0.008, 0.24, a); b.ball('#d0a060', Math.cos(a + 0.5) * R * 0.66, 0.0, -Math.sin(a + 0.5) * R * 0.66, 0.11, 0.03, 0.11); }
  b.ball('#d0a060', 0, 0, 0, 0.4, 0.04, 0.4);
  spin.add(b.mesh(metal)); o.add(spin); o.position.set(m.x, m.y, m.z);
  const low = new Bag().cyl('#3d444b', 0, -1.8, 0, 0.34, 3.2, 10).mesh(metal); o.add(low);
  // 噛み合う小さい歯車は門の軸を回す
  const small = [[-R - 0.9, 0.9, 1], [-R - 0.9, -1.4, -1]].map(([x, z, d]) => { const s = new Bag(); s.cyl('#77808a', 0, 0, 0, 0.85, 0.22, 20); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; s.box('#5a636c', Math.cos(a), 0, -Math.sin(a), 0.34, 0.2, 0.24, a); } s.cyl('#d0a060', 0, 0.2, 0, 0.22, 0.3, 8).box('#d0a060', 0, 0.14, 0, 1.3, 0.06, 0.1); const g = s.mesh(metal); g.position.set(x, -0.4, z); o.add(g); return [g, d]; });
  kit.anim.push((t, w) => { spin.rotation.y = m.yaw; for (const [g, d] of small) g.rotation.y = -(m.yaw || 0) * 3 * d; });
  return o;
}

/* ---------- 時刻 ---------- */
const HOURS = [
  { sun: '#ffe6d8', power: 1.9, haze: '#a9bcdc', deep: '#2f5674', lit: '#b9d4e4', lamp: 0.6, storm: 0, sky: 0.9, fill: 1 },
  { sun: '#fff0d0', power: 3.5, haze: '#c4e0ea', deep: '#236b84', lit: '#a8dce0', lamp: 0, storm: 0, sky: 1.05, fill: 1 },
  { sun: '#e0915c', power: 1.7, haze: '#48516a', deep: '#14283c', lit: '#587890', lamp: 2.6, storm: 1, sky: 0.36, fill: 0.7 },
  { sun: '#ffc394', power: 2.9, haze: '#efc4ba', deep: '#2a5a86', lit: '#c9a8bc', lamp: 0.5, storm: 0, sky: 1, fill: 1 },
];
const hour = { p: 0 };

export default {
  ground: false,
  dust: [-0.45, '#ffffff', 0.05],
  floor: { main: ['#b4583c', '#a94d34'], station: ['#c4935e', '#b5814e'], ice: ['#d7e6ee', '#d3e3ec'], tower: ['#d8b06c', '#c99c58'], court: ['#b4583c', '#a94d34'], fair: ['#8b929a', '#7a828c'], lawn: ['#85b552', '#6f9c46'], parlor: ['#d9a066', '#c78c56'] },
  rail: { color: '#e8d3a4', roughness: 0.6, metalness: 0 },
  trim: null,
  skirt: 0.7,
  mat(name) {
    const [p, rough, coat] = FLOOR[name] || FLOOR.main;
    return phys({ map: pic(p), bumpMap: pic(p), bumpScale: 1.2, vertexColors: true, roughness: rough, clearcoat: coat, clearcoatRoughness: 0.2 });
  },
  side(name) {
    const p = name === 'ice' || name === 'floe' ? 'icewall' : name === 'gate' || name === 'tower' || name === 'station' ? 'quay' : 'wall';
    return phys({ map: pic(p), bumpMap: pic(p), bumpScale: 1.5, roughness: p === 'icewall' ? 0.2 : 0.75, side: THREE.DoubleSide });
  },
  sheet(s) { return s.skin === 'gate' ? new THREE.Group() : null; },
  rails(rails) {
    sharedMats();
    const bag = new Bag();
    for (const q of rails) {
      const u = new THREE.Vector3(...q.u), v = new THREE.Vector3(...q.v), w = new THREE.Vector3(...q.w), c = new THREE.Vector3(...q.c), len = q.e[0] * 2, h = q.e[1] * 2, T = q.e[2] * 2;
      const part = (geo, col, along, up, L, H, W) => { M4.makeBasis(u.clone().multiplyScalar(L), v.clone().multiplyScalar(H), w.clone().multiplyScalar(W)).setPosition(c.clone().addScaledVector(u, along).addScaledVector(v, up)); bag.raw(geo, col, M4); };
      const x = q.c[0], z = q.c[2], n = Math.max(1, Math.round(len / 0.62));
      if (z < -19 && z > -56) {
        // 積んだ土のう
        for (let i = 0; i < n; i++) { const a = -len / 2 + (i + 0.5) * len / n; part(BALL(1), i % 2 ? '#b89a6a' : '#a3855a', a, -h * 0.18, len / n * 0.6, h * 0.36, T * 0.9); part(BALL(1), '#c2a676', a + len / n * 0.4, h * 0.22, len / n * 0.55, h * 0.3, T * 0.8); }
      } else if (z > 22 || z < -66) {
        // れんがの岸に白い笠石。冬の運河では雪をのせる
        for (let i = 0; i < n; i++) part(BOX(), i % 2 ? '#98503a' : '#b0644a', -len / 2 + (i + 0.5) * len / n, -0.05, len / n - 0.02, h - 0.1, T);
        part(BOX(), '#f1e8d6', 0, h / 2 - 0.06, len + 0.04, 0.08, T + 0.08);
        if (z > 22) for (let i = 0; i < n; i++) part(BALL(1), '#ffffff', -len / 2 + (i + 0.5) * len / n, h / 2, len / n * 0.55, 0.06 + (i % 3) * 0.015, T * 0.55);
      } else {
        // 杭と綱
        const k = Math.max(1, Math.round(len / 1.3));
        for (let i = 0; i <= k; i++) { part(CYL(8), '#7a5432', -len / 2 + i * len / k, 0, 0.09, h + 0.14, 0.09); part(CYL(8), '#f1e8d6', -len / 2 + i * len / k, h / 2 + 0.1, 0.11, 0.07, 0.11); }
        for (let i = 0; i < k; i++) for (const up of [h * 0.34, -h * 0.08]) part(BOX(), '#e8d3a4', -len / 2 + (i + 0.5) * len / k, up, len / k, 0.055, 0.055);
      }
    }
    return bag.mesh(wetwood);
  },
  mover(m, kit) {
    sharedMats();
    if (m.type === 'tray') return tray(m, kit);
    if (m.type === 'striker') return drawbridge(m, kit);
    if (m.type === 'disc') return gear(m, kit);
    if (m.type !== 'slider') return null;
    const o = new THREE.Group(), body = new THREE.Group(), b = new Bag();
    if (m.skin === 'cheese') {
      b.cyl('#f2b12c', 0, 0, 0, 0.36, 0.3, 20, 1, 0, Math.PI / 2).cyl('#ffd966', 0, 0, 0, 0.3, 0.32, 20, 1, 0, Math.PI / 2).box('#c9382c', 0, 0, 0, 0.33, 0.09, 0.6);
      body.position.y = 0.36; body.add(b.mesh(wetwood)); o.add(body);
      kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); body.rotation.x = m.pz / 0.36; });
    } else {
      if (m.skin === 'sled') {
        for (const s of [-1, 1]) { b.box('#c0392f', 0, 0.06, s * 0.22, 0.76, 0.07, 0.06); b.beam('#c0392f', [0.36, 0.06, s * 0.22], [0.46, 0.22, s * 0.22], 0.06); }
        b.box('#b9854e', 0, 0.16, 0, 0.66, 0.07, 0.52).box('#e3c48c', -0.08, 0.32, 0, 0.3, 0.26, 0.36, 0.3).box('#2f6b62', -0.08, 0.32, 0, 0.32, 0.27, 0.07, 0.3).ball('#f0a83a', 0.2, 0.28, 0.08, 0.1);
      } else {
        for (const s of [-1, 1]) b.box('#c8d0d8', 0, 0.02, s * 0.1, 0.36, 0.03, 0.02);
        person(b, 0, 0.03, 0, '#b8323c', '#2f6b62', 0.8, Math.PI / 2);
      }
      body.add(b.mesh(wetwood)); o.add(body);
      let last = m.px;
      kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); const v = m.px - last; if (Math.abs(v) > 0.002) body.rotation.y = v > 0 ? 0 : Math.PI; last = m.px; if (m.skin === 'skater') body.rotation.z = Math.sin(t * 5) * 0.09; });
    }
    return o;
  },
  goal(G) {
    sharedMats();
    const o = new THREE.Group(), bag = new Bag(), lamps = new Bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    [[1.4, '#2f6b62'], [1.22, '#f7ecd0'], [0.95, '#e2542f'], [0.68, '#f7ecd0'], [0.42, '#f0a83a']].forEach(([r, col], i) => bag.cyl(col, cx, G.h + 0.004 + i * 0.002, cz, r, 0.006, 40));
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; bag.ball(['#ff5d7e', '#ffd23e', '#ffffff', '#b06ae0'][i % 4], cx + Math.cos(a) * 1.55, G.h + 0.12, cz + Math.sin(a) * 1.55, 0.1, 0.13, 0.1, 0); }
    for (const [dx, dz] of [[-2.6, -2.4], [2.6, -2.4], [-2.6, 2.2], [2.6, 2.2]]) lantern(bag, lamps, cx + dx, G.h, cz + dz, 1.1);
    o.add(bag.mesh(wetwood), lamps.mesh(glow, false));
    return o;
  },
  check(c, i, kit) {
    sharedMats();
    const o = new THREE.Group(), bag = new Bag(), x = c.x + 0.16, z = c.z + 0.16;
    bag.cyl('#38332f', x, c.h + 0.45, z, 0.045, 0.9, 6).cyl('#38332f', x, c.h + 1.14, z, 0.18, 0.09, 6, 0.1);
    o.add(bag.mesh(metal));
    const mat = new THREE.MeshStandardMaterial({ color: '#8a7a5a', emissive: C('#ffb347'), emissiveIntensity: 0 });
    const l = new THREE.Mesh(CYL(8), mat); l.scale.set(0.12, 0.22, 0.12); l.position.set(x, c.h + 0.99, z); o.add(l);
    kit.anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 2.6 : 0; });
    return o;
  },
  sky(g, W0, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#4f7fc0'); q.addColorStop(0.45, '#a9cbe4'); q.addColorStop(0.75, '#ffd9bc'); q.addColorStop(1, '#f4c4b0'); g.fillStyle = q; g.fillRect(0, 0, W0, H);
    const r = rng(77);
    // 平らな底をもつ大きな雲を低く並べる
    for (const [cx, cy, w] of [[0.12, 0.22, 420], [0.62, 0.14, 520], [0.9, 0.3, 330], [0.36, 0.34, 300], [0.02, 0.4, 260]]) {
      const x = cx * W0, y = cy * H;
      for (const [col, dy, k] of [['rgba(168,160,192,.85)', 14, 1], ['rgba(246,232,228,.95)', -4, 0.94], ['rgba(255,252,244,.95)', -26, 0.68]]) {
        g.fillStyle = col; g.beginPath();
        for (let i = 0; i < 17; i++) { const u = (i / 16 - 0.5) * w * k, rad = (26 + 66 * Math.sin(Math.PI * (i + 0.5) / 17)) * (0.7 + r() * 0.5) * k; g.moveTo(x + u + rad, y + dy); g.ellipse(x + u, y + dy, rad, rad * 0.72, 0, Math.PI, Math.PI * 2); }
        g.fill();
      }
    }
  },
  build(kit) {
    sharedMats();
    const { anim, group, world } = kit, lv = world.level, geo = world.stage.geo, r = rng(4051);
    const { TOWN, H1, H2, TOP, FIELD, DIKE, SEA, SCREWS } = geo;
    const land = new Bag(), deco = new Bag(), lamps = new Bag(), sails = [];
    const add = (o) => (group.add(o), o);

    // 低い土地。色の違う畑と水路
    land.box('#6d9a4a', -12, LOW - 1, -28, 102, 2, 216);
    for (let z = -132; z < 76; z += 7.3) for (let x = -52; x < 36; x += 9.7) {
      if (x < -52 || (z < -66 && x < 0) || (z > 18 && z < 66 && x > -10 && x < 8)) continue;
      land.box(['#7fae4e', '#97bd57', '#5f9347', '#c4b45c', '#88a84a'][(r() * 5) | 0], x + 4.4, LOW + 0.02, z + 3.2, 8.6, 0.05, 6.2);
      land.box('#4a7f9e', x + 9.25, LOW + 0.04, z + 3.6, 0.7, 0.04, 7.2);
      const along = r() < 0.5, furrow = ['#5c8a3a', '#d3c46e', '#749c44'][(r() * 3) | 0];
      for (let k = 0; k < 5; k++) if (along) land.box(furrow, x + 4.4, LOW + 0.07, z + 0.9 + k * 1.15, 8, 0.05, 0.3); else land.box(furrow, x + 1.2 + k * 1.6, LOW + 0.07, z + 3.2, 0.36, 0.05, 5.6);
    }

    land.box('#6d9a4a', -97, LOW - 1, 29, 68, 2, 94);
    for (let z = -18; z < 70; z += 6) land.box(['#7fae4e', '#c4b45c', '#5f9347'][(r() * 3) | 0], -80, LOW + 0.02, z + 3, 30, 0.05, 5.2);

    // 凍った運河の両岸と、流氷の下の水
    for (const [x, w] of [[-4.6, 5.0], [5.2, 4.2]]) {
      const ice = new THREE.Mesh(new THREE.PlaneGeometry(w, 26).rotateX(-Math.PI / 2), phys({ map: pic('ice'), color: '#a9c8dc', roughness: 0.2, clearcoat: 0.8 })); ice.position.set(x, TOWN - 0.3, 49); ice.receiveShadow = true; add(ice);
    }
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 18, 30, 36).rotateX(-Math.PI / 2), waterMat(0.04)); canal.position.set(0.1, TOWN - 0.42, 27); add(canal);
    for (let i = 0; i < 46; i++) { const x = -6.4 + r() * 13, z = 22 + r() * 14; if (x > -2.6 && x < 3.4) continue; deco.put(CYL(6), '#eef5fa', x, TOWN - 0.36, z, 0.25 + r() * 0.65, 0.12, 0.25 + r() * 0.5, 0, r() * 3, 0); }
    for (const x of [-7.3, 7.45]) { land.box('#98503a', x, (LOW + TOWN) / 2, 40, 0.5, TOWN - LOW, 46); land.box('#eef2f6', x, TOWN + 0.03, 40, 0.7, 0.1, 46); }
    land.box('#9a8f86', -10.2, (LOW + 0.9) / 2, 40, 5.4, 0.9 - LOW, 46); land.box('#e8eef4', -10.2, 0.93, 40, 5.4, 0.06, 46);

    land.box('#9a8f86', 10, (LOW + 0.8) / 2, 40, 4.6, 0.8 - LOW, 46); land.box('#e8eef4', 10, 0.83, 40, 4.6, 0.06, 46);
    for (let i = 0; i < 92; i++) {
      const east = i % 2, x = east ? 8.1 + r() * 3.6 : -8 - r() * 4.4, z = 18 + r() * 45, y = east ? 0.86 : 0.96;
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + r(), tip = [x + Math.cos(a) * (0.18 + r() * 0.3), y + 0.3 + r() * 0.5, z + Math.sin(a) * (0.18 + r() * 0.3)]; deco.beam(k % 2 ? '#6b4a38' : '#8a6650', [x, y, z], tip, 0.035); if (k % 2) deco.ball('#f8fbfe', tip[0], tip[1] + 0.03, tip[2], 0.11, 0.05, 0.11, 0); }
      deco.ball('#f2f6fa', x, y, z, 0.3 + r() * 0.2, 0.07, 0.26, 0);
    }
    for (let z = 20; z < 64; z += 5.3) { for (const x of [-6.6, 6.7]) { deco.cyl('#5a4030', x, TOWN + 0.1, z + (x > 0 ? 2.4 : 0), 0.13, 0.9, 7); deco.ball('#ffffff', x, TOWN + 0.57, z + (x > 0 ? 2.4 : 0), 0.17, 0.09, 0.17); } }

    // 運河沿いの切妻の家。西は隙間なく、東は玉を隠さないよう離す
    const cols = ['#a8543c', '#8c3f34', '#c98a54', '#5f7280', '#d8c29a', '#7a4a3c', '#b96a4a'];
    for (const [xf, z0, z1, hb] of [[-8.0, 18, 66, 4.0], [-15, 14, 68, 4.6], [17, 24, 68, 2.6]]) {
      for (let z = z0, i = 0; z < z1; i++) { const w = 2.0 + r() * 1.0; house(deco, lamps, xf, z + w / 2, w, hb + r() * 1.5 + (i % 2) * 0.4, (i * 3 + Math.floor(r() * 2)) % 5, cols[(i * 2 + Math.floor(r() * 3)) % cols.length], r); z += w; }
    }
    for (let z = 24; z < 62; z += 4.6) { lantern(deco, lamps, -7.3, TOWN + 0.05, z, 1.2); person(deco, -9 - r() * 1.6, 0.96, z + 2, cols[(r() * 7) | 0], ['#2f6b62', '#b8323c', '#27496d'][(r() * 3) | 0], 0.9, r() * 6); }
    // 岸の人とそり
    for (const [x, z, c] of [[5.4, 52, '#27496d'], [4.6, 44, '#d98a2c'], [-4.8, 47, '#5a3d7a'], [-4.2, 53, '#2f6b62']]) person(deco, x, TOWN - 0.3, z, c, '#b8323c', 0.85, r() * 6);
    // しりもちをつくかも
    {
      const b = new Bag();
      b.ball('#ffffff', 0, 0.24, 0, 0.3, 0.24, 0.22).beam('#ffffff', [0.18, 0.3, 0], [0.34, 0.62, 0], 0.11).ball('#2f6b4a', 0.36, 0.68, 0, 0.14).ball('#f0a020', 0.53, 0.66, 0, 0.11, 0.045, 0.08);
      for (const s of [-1, 1]) b.beam('#f0a020', [0.2, 0.12, s * 0.12], [0.55, 0.34, s * 0.2], 0.05).ball('#ffffff', -0.05, 0.34, s * 0.3, 0.2, 0.06, 0.14);
      const duck = add(b.mesh(wetwood)); duck.position.set(3.9, TOWN - 0.3, 46.5);
      anim.push((t) => { const p = (t * 0.45) % 1; duck.rotation.z = p < 0.5 ? Math.sin(p * 22) * 0.12 : 0.55 * Math.sin((p - 0.5) * 2 * Math.PI); });
      // 体より大きいチーズを運ぶ犬
      const dog = new Bag();
      dog.ball('#a8744a', 0, 0.32, 0, 0.36, 0.2, 0.18).ball('#a8744a', 0.34, 0.52, 0, 0.17).ball('#2a2020', 0.5, 0.5, 0, 0.05);
      for (const s of [-1, 1]) dog.box('#8a5a34', 0.3, 0.66, s * 0.14, 0.08, 0.16, 0.07).beam('#a8744a', [0.2, 0.3, s * 0.12], [0.22, 0, s * 0.12], 0.07).beam('#a8744a', [-0.2, 0.3, s * 0.12], [-0.24, 0, s * 0.12], 0.07);
      dog.beam('#a8744a', [-0.32, 0.4, 0], [-0.55, 0.66, 0], 0.06).cyl('#f2b12c', 0.62, 0.55, 0, 0.42, 0.22, 16, 1, Math.PI / 2);
      const d = add(dog.mesh(wetwood)); d.position.set(5.2, TOWN - 0.3, 38);
      anim.push((t) => { d.position.z = 38 + Math.sin(t * 0.35) * 2.5; d.rotation.y = Math.cos(t * 0.35) > 0 ? -Math.PI / 2 : Math.PI / 2; d.position.y = TOWN - 0.3 + Math.abs(Math.sin(t * 7)) * 0.05; });
    }

    // 石垣の帯、控え壁、水を落とす口
    const courses = (x0, x1, z, top) => {
      for (let y = LOW + 0.9; y < top - 0.2; y += 1.5) land.box('#d9c9a8', (x0 + x1) / 2, y, z, x1 - x0 + 0.14, 0.12, 0.14);
      for (let x = x0 + 0.5; x <= x1 - 0.4; x += 3.4) { land.box('#7e3e30', x, (LOW + top) / 2, z + 0.12, 0.5, top - LOW, 0.3); land.box('#e6dac0', x, top, z + 0.12, 0.66, 0.16, 0.44); }
      for (let x = x0 + 2.2; x <= x1 - 1; x += 6.8) { land.put(CYL(16), '#d9c9a8', x, LOW + 1.1, z + 0.05, 0.85, 0.14, 0.85, Math.PI / 2); land.put(CYL(16), '#23303a', x, LOW + 1.1, z + 0.08, 0.6, 0.14, 0.6, Math.PI / 2); land.box('#8ccbe0', x, LOW + 0.45, z + 0.2, 0.3, 0.9, 0.12); }
    };

    // 水ねじと風車
    SCREWS.forEach(([a, c], i) => {
      add(screw(anim, [a[0], a[1] - 1.15, a[2] + 0.35], [c[0], c[1] - 1.15, c[2] - 0.35], 0.85, '#d89a54'));
      add(screw(anim, [-3.2, a[1] - 0.55, a[2] + 1.1], [-3.2, c[1] - 0.15, c[2] - 0.9], 1.15, '#e8b060'));
      windmill(deco, sails, -7.6, (a[2] + c[2]) / 2 + 0.6, c[1] + 3.4);
      // 水車の軸
      deco.beam('#5a3d28', [-7.6, c[1] - 0.2, (a[2] + c[2]) / 2 - 1.2], [-3.2, c[1] + 0.35, c[2] - 1.1], 0.2);
    });
    // 段ごとのれんがの土手と水路
    const stone = (x, z, w, d, top, col = '#98503a') => { land.box(col, x, (LOW + top) / 2, z, w, top - LOW, d); land.box('#e6dac0', x, top + 0.05, z, w + 0.2, 0.1, d + 0.2); };
    for (const [y, z] of [[TOWN, 19.5], [H1, 9.5], [H2, -0.5]]) {
      stone(0, z, 3.4, 2.4, y - 0.75);
      stone(-4.9, z - 0.4, 3.2, 2.6, y - 0.65, '#8a4734');
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.1, 8, 8).rotateX(-Math.PI / 2), waterMat(0.03)); pool.position.set(-4.9, y - 0.52, z - 0.4); add(pool);
    }
    stone(0, -12, 5.6, 5.6, TOP - 0.75);
    for (const [y, z] of [[TOWN, 19.5], [H1, 9.5], [H2, -0.5]]) courses(-1.7, 1.7, z + 1.22, y - 0.75);
    courses(-27, -3, -17.6, TOP + 1.3);
    for (let z = -5; z < 17; z += 3.1) for (const x of [4.6, 7.4]) { if (r() < 0.6) { deco.ball(['#4f8a3c', '#6aa04a'][(r() * 2) | 0], x + r(), LOW + 0.55, z, 0.6 + r() * 0.3, 0.8, 0.7, 1); } else person(deco, x + r(), LOW, z, cols[(r() * 7) | 0], '#e8c24a', 1, r() * 6); }

    // 堤。れんがの道の下は草の土手
    const dikeX = (x0, x1, z, top, half, col) => land.put(slab('dike', [[-1, 0], [1, 0], [0.45, 1], [-0.45, 1]]), col, (x0 + x1) / 2, LOW, z, half, top - LOW, x1 - x0, 0, Math.PI / 2, 0);
    const grass = '#69953f';
    land.box(grass, -15, (LOW + TOP - 0.4) / 2, -12, 24, TOP - 0.4 - LOW, 4.4);
    land.put(hill(3.4, TOP - 0.4), grass, -15, LOW, -9.8, 1, 1, 24, 0, -Math.PI / 2, 0);
    land.put(hill(3.4, TOP - 0.4), grass, -15, LOW, -14.2, 1, 1, 24, 0, Math.PI / 2, 0);
    dress(deco, r, 'x', -27, -9.8, 24, 3.4, TOP - 0.4);
    // 頭より高い水路と帆船
    stone(-15, -20.8, 24, 6.4, TOP + 1.3, '#8d4a36');
    const high = new THREE.Mesh(new THREE.PlaneGeometry(23.4, 5.4, 46, 10).rotateX(-Math.PI / 2), waterMat(0.05)); high.position.set(-15, TOP + 1.42, -20.8); add(high);
    for (let x = -26.5; x < -3; x += 1.7) deco.box('#6a4426', x, TOP + 1.55, -17.9, 0.16, 0.5, 0.16);
    const boats = [['#a8432f', '#c2502f', -22, 0.9], ['#27496d', '#f0e2c0', -12, 0.6], ['#2f6b4a', '#e8a23c', -6, 1.2]].map(([hull, sail, x, v]) => { const b = add(sailboat(hull, sail)); return { b, x, v }; });
    anim.push((t) => { for (const q of boats) { const x = -26 + ((q.x + 26 + t * q.v) % 22); q.b.position.set(x, TOP + 1.55 + Math.sin(t * 1.4 + q.x) * 0.06, -20.5 - q.v); q.b.scale.setScalar(Math.min(1, Math.min(x + 26, -4 - x) * 0.6 + 0.05)); q.b.rotation.x = Math.sin(t + q.x) * 0.04; } });
    // 堤の下の牛
    for (const [x, z, a] of [[-8, -3.5, 0.4], [-13, 0.5, 2.6], [-18, -4, -0.6], [-22, 2, 1.8], [-11, 7, 3.5], [-19, 9, 0.2]]) {
      const b = new Bag(), c = Math.cos(a), s = Math.sin(a), at = (u, y, v) => [x + u * c + v * s, LOW + y, z - u * s + v * c];
      b.box('#f4f0e8', ...at(0, 0.75, 0), 1.3, 0.65, 0.62, a);
      for (const [u, v] of [[-0.3, 0.32], [0.25, -0.32], [0.45, 0.2]]) b.ball('#2a2628', ...at(u, 0.8, v * 0.95), 0.25, 0.22, 0.07);
      for (const u of [-0.48, 0.48]) for (const v of [-0.2, 0.2]) b.box('#e8e2d8', ...at(u, 0.24, v), 0.15, 0.5, 0.15, a);
      b.box('#f4f0e8', ...at(0.82, 0.9, 0), 0.42, 0.4, 0.36, a).box('#e8a8a0', ...at(1.04, 0.83, 0), 0.14, 0.22, 0.34, a);
      for (const v of [-0.22, 0.22]) b.box('#2a2628', ...at(0.72, 1.14, v), 0.1, 0.1, 0.16, a);
      deco.list.push(...b.list);
    }
    for (let x = -26; x < -4; x += 1.4) { deco.box('#8a6a44', x, LOW + 0.3, 12, 0.14, 0.6, 0.14); deco.box('#8a6a44', x + 0.7, LOW + 0.45, 12, 1.4, 0.07, 0.07); }

    // 花の畑。色ごとの帯を舟の水路と平行に敷く
    const HUES = ['#ff4f6e', '#ffd23e', '#ffffff', '#a85ad8', '#ff8c34', '#ff9ac0'];
    const FY = FIELD - 0.75;
    land.box('#5d8438', -46, (LOW + FY) / 2, -21.3, 38, FY - LOW, 13.4); land.box('#5d8438', -46, (LOW + FY) / 2, -0.7, 38, FY - LOW, 17.4);
    // 2 うねで 1 色の帯にし、帯の間に水路を通す
    let band = 0;
    for (const [z0, z1] of [[-28, -15.2], [-9.4, 8]]) for (let z = z0; z < z1 - 2; z += 3.4, band++) {
      for (let k = 0; k < 2; k++) {
        const zc = z + 0.75 + k * 1.38, x0 = zc < -17.6 ? -53.4 : -64.8;
        bed(land, r, 'x', x0, -27, zc, 1.46, FY, 0.42, TULIP[band % 4], 0.34);
        for (let x = x0 + 0.3; x < -27; x += 0.8) deco.put(GEM(), TULIP[band % 4], x + r() * 0.4, FY + 0.45 + r() * 0.1, zc + r() * 0.7 - 0.35, 0.1, 0.14, 0.1, 0.6, r() * 6, 0);
      }
      const x0 = z + 3 < -17.6 ? -53.4 : -64.8;
      land.box('#5fa6cf', (x0 - 27) / 2, FY + 0.03, z + 2.9, -27 - x0, 0.06, 0.62);
      for (const x of [-49, -36]) bridge(deco, x + (band % 2) * 4, FY + 0.05, z + 2.9, 1.3);
    }
    // 舟の水路
    land.box('#3c5c40', -46, (LOW + FIELD - 1.3) / 2, -12.3, 38, FIELD - 1.3 - LOW, 5.8);
    const moat = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 5.6, 40, 16).rotateX(-Math.PI / 2), waterMat(0.035)); moat.position.set(-51.6, FIELD - 0.45, -12.3); add(moat);
    for (const x of [-45.6, -57.6]) for (const z of [-14.9, -9.6]) stone(x, z, 1.0, 0.5, FIELD - 0.3);
    windmill(deco, sails, -50, -31, 9.5); windmill(deco, sails, -36, -38, 8, LOW, 0.85); windmill(deco, sails, -22, -44, 7.5, LOW, 0.8);
    for (const [x, z] of [[-48, -6.5], [-55, -17], [-39, -18]]) { person(deco, x, FIELD - 0.75, z, '#27496d', '#e8c24a', 1, r() * 6); deco.box('#b9854e', x + 0.6, FIELD - 0.55, z, 0.6, 0.4, 0.5); for (let i = 0; i < 9; i++) deco.ball(HUES[i % 5], x + 0.4 + (i % 3) * 0.18, FIELD - 0.3, z - 0.18 + Math.floor(i / 3) * 0.18, 0.1, 0.1, 0.1, 0); }

    // 海と堤
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 330, 130, 160).rotateX(-Math.PI / 2), waterMat(0.3)); sea.position.set(-163.6, SEA, -185); sea.frustumCulled = false; add(sea);
    // 海の手前の端を堤で受ける
    land.box(grass, -165.4, (LOW + SEA + 0.45) / 2, -20, 197.2, SEA + 0.45 - LOW, 2);
    land.put(hill(5, SEA + 0.45), grass, -165.4, LOW, -19, 1, 1, 197.2, 0, -Math.PI / 2, 0);
    dress(deco, r, 'x', -100, -19, 33.2, 5, SEA + 0.45);
    const bank = (x0, x1, z0, z1, top, sea0 = -68, land0 = 3) => {
      // 海側は石張り、陸側は草の斜面
      land.put(slab(`bankS${x0}${z0}`, [[sea0, LOW], [x0 + 0.1, LOW], [x0 + 0.1, top]]), '#6f747c', 0, 0, (z0 + z1) / 2, 1, 1, z1 - z0);
      land.put(hill(land0 + 0.1, top), grass, x1 - 0.1, LOW, (z0 + z1) / 2, 1, 1, z1 - z0);
      if (z0 >= -125) dress(deco, r, 'z', x1 - 0.1, z0, z1 - z0, land0 + 0.1, top);
      land.box('#8a6a48', (x0 + x1) / 2, (LOW + top) / 2, (z0 + z1) / 2, x1 - x0, top - LOW, z1 - z0);
    };
    bank(-66.8, -54.2, -36, -20, DIKE - 0.5, -71, 3);
    bank(-63.4, -57.6, -48.8, -36, DIKE - 0.5, -69, 5);
    bank(-63.6, -57.4, -57, -48.8, DIKE - 0.5, -69, 5);
    bank(-63.4, -57.6, -88, -63.1, DIKE - 0.5, -69, 5.5);
    bank(-64.2, -57.8, -120, -88, DIKE - 0.5, -69.5, 5.5);
    stone(-60.5, -60, 7.4, 6.2, 1.6, '#6f747c');
    for (let i = 0; i < 520; i++) { const z = -112 + r() * 88, u = r(); if (z > -63.5 && z < -56.6) continue; deco.ball(['#7f858d', '#646a73', '#969ba0'][(r() * 3) | 0], -63.6 - u * 3.6, DIKE - 0.7 - u * 3.6, z, 0.24 + r() * 0.3, 0.18, 0.3, 0); }
    // 天端の草
    for (let z = -118; z < -64; z += 0.55) for (const x of [-63.1, -58.2]) if (r() < 0.8) deco.put(GEM(), r() < 0.82 ? '#6f9a44' : '#ffd0dc', x + (r() - 0.5) * 0.8, DIKE - 0.46, z, 0.12, 0.12, 0.14, 0.6, r() * 6, 0);

    // 土のうの山
    for (const [x, z, n] of [[-65.6, -22, 7], [-55.4, -25, 5], [-65.4, -33, 6], [-55.6, -34, 4], [-58.3, -55, 3], [-62.9, -38, 3]]) for (let i = 0; i < n; i++) deco.ball(i % 2 ? '#b89a6a' : '#a3855a', x + (i % 3) * 0.45 - 0.4, DIKE + 0.04 + Math.floor(i / 3) * 0.25, z + (i % 2) * 0.3, 0.38, 0.17, 0.26, 1);
    // 灯を持って堤に並ぶ人たち
    for (let z = -23, i = 0; z > -56; z -= 2.3, i++) {
      const x = z > -36 ? -66 : -63.4, coat = cols[i % 7];
      person(deco, x, DIKE - 0.4, z, coat, ['#e8c24a', '#2f6b62', '#b8323c'][i % 3], 1.05, Math.PI / 2);
      deco.beam('#38332f', [x + 0.3, DIKE + 0.1, z + 0.3], [x + 0.4, DIKE + 0.75, z + 0.3], 0.04); lamps.box('#ffffff', x + 0.4, DIKE + 0.88, z + 0.3, 0.17, 0.2, 0.17);
      if (i % 2) { person(deco, -54.6 - (z < -36 ? 2.2 : 0), DIKE - 0.55, z - 0.8, cols[(i + 3) % 7], '#27496d', 0.95, -Math.PI / 2); lamps.ball('#ffffff', -55 - (z < -36 ? 2.2 : 0), DIKE + 0.2, z - 0.5, 0.11); }
    }
    // 嵐の広場。水たまり、輪にした綱、樽と木箱。道の上は平たい物だけにする
    {
      const y = DIKE + 0.012;
      for (let i = 0; i < 16; i++) { const x = -65.4 + r() * 10, z = -34.6 + r() * 13.6, w = 0.35 + r() * 0.55; deco.cyl('#4a6280', x, y + i * 0.0006, z, w, 0.008, 14).cyl('#6d88a8', x - w * 0.2, y + 0.006 + i * 0.0006, z - w * 0.2, w * 0.45, 0.008, 10); }
      for (const [rad, n, col] of [[3.4, 40, '#c4a074'], [2.1, 26, '#8fa0ae']]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; deco.box(col, -60.5 + Math.cos(a) * rad, y + 0.012, -28 + Math.sin(a) * rad, 0.42, 0.012, 0.3, -a + Math.PI / 2); }
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; for (let k = 0; k < 4; k++) deco.box('#d9c08e', -60.5 + Math.cos(a) * (0.4 + k * 0.38), y + 0.014, -28 + Math.sin(a) * (0.4 + k * 0.38), 0.38, 0.012, 0.36 - k * 0.08, -a); }
      for (const [x, z] of [[-64.4, -21.6], [-56.6, -34.2], [-65.6, -28]]) for (let i = 0; i < 3; i++) for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, q = a + Math.PI / 7, w = 0.62 - i * 0.15; deco.beam(i % 2 ? '#c9a66b' : '#b08a52', [x + Math.cos(a) * w, y + 0.06 + i * 0.05, z + Math.sin(a) * w], [x + Math.cos(q) * w, y + 0.06 + i * 0.05, z + Math.sin(q) * w], 0.1); }
      for (const [x, z] of [[-66.2, -24.6], [-65.8, -25.6], [-54.8, -21.2], [-54.8, -30.8], [-55.7, -21.4], [-66.3, -35]]) { deco.cyl('#8a5a34', x, DIKE + 0.45, z, 0.38, 0.9, 10); for (const h of [0.18, 0.72]) deco.cyl('#2f3338', x, DIKE + h, z, 0.4, 0.08, 10); }
      for (const [x, z, a] of [[-65.9, -20.9, 0.3], [-55, -32.4, -0.5], [-55.1, -33.4, 0.1]]) deco.box('#b98a55', x, DIKE + 0.32, z, 0.72, 0.64, 0.72, a).box('#6e4a2c', x, DIKE + 0.65, z, 0.8, 0.06, 0.16, a);
      const spray = add(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#dfeaf4', transparent: true, opacity: 0.7, depthWrite: false }), 120)); spray.userData.fx = true; spray.frustumCulled = false;
      const d = new THREE.Object3D();
      anim.push((t) => {
        for (let i = 0; i < 120; i++) {
          const k = (i / 15) | 0, p = (t * 0.5 + k * 0.37) % 1, q = i % 15, up = Math.sin(Math.min(1, p * 1.6) * Math.PI);
          d.position.set(-69.4 + Math.sin(q * 7.3 + k) * 0.5 + p * 1.2, SEA - 0.2 + up * (0.9 + ((q * 7) % 11) * 0.17), -22 - k * 5.4 + (q - 7) * 0.2 + Math.sin(q * 3.1) * 0.5);
          d.scale.setScalar(p < 0.62 ? 0.07 + (q % 3) * 0.05 : 0.001); d.updateMatrix(); spray.setMatrixAt(i, d.matrix);
        }
        spray.instanceMatrix.needsUpdate = true;
      });
    }
    // 灯をくわえたがちょうと、土のうで眠る人
    {
      deco.ball('#e8e4da', -57.4, DIKE + 0.25, -30.5, 0.32, 0.24, 0.22).beam('#e8e4da', [-57.6, DIKE + 0.35, -30.5], [-57.8, DIKE + 0.85, -30.5], 0.11).ball('#e8e4da', -57.82, DIKE + 0.9, -30.5, 0.14).ball('#f0a020', -58, DIKE + 0.86, -30.5, 0.12, 0.05, 0.07);
      lamps.box('#ffffff', -58.1, DIKE + 0.66, -30.5, 0.14, 0.17, 0.14);
      const x = -55.6, z = -29, y = DIKE - 0.3;
      deco.ball('#27496d', x, y + 0.25, z, 0.3, 0.22, 0.62).ball('#e9b88f', x, y + 0.36, z - 0.7, 0.18).ball('#b8323c', x, y + 0.46, z - 0.78, 0.17, 0.12, 0.17).cyl('#3f7f86', x + 0.55, y + 0.14, z - 0.4, 0.17, 0.28, 10, 0.7).beam('#3f7f86', [x + 0.65, y + 0.14, z - 0.4], [x + 0.86, y + 0.34, z - 0.4], 0.06);
      const puff = add(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#f4f4f4', transparent: true, opacity: 0.45, depthWrite: false }), 6)); puff.userData.fx = true; puff.frustumCulled = false;
      const d = new THREE.Object3D();
      anim.push((t) => { for (let i = 0; i < 6; i++) { const p = (t * 0.35 + i / 6) % 1; d.position.set(x + 0.88 + Math.sin(p * 6 + i) * 0.1, y + 0.4 + p * 1.1, z - 0.4); d.scale.setScalar(0.05 + p * 0.13); if (p > 0.9) d.scale.setScalar(0.01); d.updateMatrix(); puff.setMatrixAt(i, d.matrix); } puff.instanceMatrix.needsUpdate = true; });
    }

    // 水門。扉は海の側で左右から閉じ、玉の渡る床が下からせり上がる
    const deck = new Bag();
    deck.box('#6e503a', 0, DIKE - 0.3, 0, 3.8, 0.5, 6.0);
    for (let i = 0; i < 12; i++) deck.box(i % 2 ? '#7a5a40' : '#5c4230', 0, DIKE - 0.04, -2.75 + i * 0.5, 3.8, 0.06, 0.46);
    for (const s of [-1, 1]) { deck.box('#3f464d', s * 1.86, DIKE - 0.02, 0, 0.14, 0.08, 6.0); for (const z of [-2.2, 0, 2.2]) deck.box('#5c4230', s * 1.6, DIKE - 2.4, z, 0.34, 4, 0.34); }
    const lift = add(deck.mesh(wetwood)); lift.position.set(-60.5, 0, -60.1);
    const door = (z, dir) => {
      const b = new Bag(), L = 3.1;
      for (let i = 0; i < 7; i++) b.box(i % 2 ? '#6e503a' : '#5c4230', 0, 3.6, dir * (i + 0.5) * L / 7, 0.5, 4.4, L / 7 - 0.03);
      for (const y of [2.2, 4.0, 5.4]) b.box('#3f464d', 0, y, dir * L / 2, 0.6, 0.18, L);
      b.box('#f1e8d6', 0, 5.9, dir * L / 2, 0.7, 0.2, L).beam('#3f464d', [0, 5.6, 0], [0, 2, dir * L], 0.2);
      const o = add(b.mesh(wetwood)); o.position.set(-63.9, 0, z); return o;
    };
    const d1 = door(-57, -1), d2 = door(-63.1, 1);
    for (const z of [-56.6, -63.5]) { stone(-64.2, z, 1.4, 0.8, DIKE + 1.1, '#6f747c'); lantern(deco, lamps, -64.2, DIKE + 1.2, z, 0.8); }
    const flow = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.8, 30, 14).rotateX(-Math.PI / 2), waterMat(0.22, 0.9)); flow.position.set(-59.4, 2.6, -60); flow.rotation.z = -0.36; add(flow);
    anim.push((t, w) => {
      const g = w.gate || 0;
      lift.position.y = -6 * (1 - g); d1.rotation.y = (1 - g) * Math.PI / 2; d2.rotation.y = -(1 - g) * Math.PI / 2;
      flow.position.y = 2.6 - 2.8 * g; flow.visible = g < 0.98;
    });

    // 夜明けの低い土地。花の帯と水路が遠くまで続き、水路の向こうに切妻の家が寄り合う
    const BY = LOW + 0.04;
    for (let x = -51, i = 0; x < 2; i++) {
      const col = TULIP[(i >> 1) % 4], far = x < -28 ? [[-86, -62], [-134, -116]] : [[-134, -62]];
      for (const [a0, a1] of far) bed(land, r, 'z', a0, a1, x + 1.2, 2.5, BY, 0.5, col, 0.8);
      land.box(col, x + 1.2, BY + 0.2, -237, 2.3, 0.2, 206);
      x += 2.4;
      if (i % 2) { land.box('#62a4cc', x + 0.6, BY + 0.12, -200, 0.9, 0.08, 276); for (const z of [-67, -116]) bridge(deco, x + 0.6, BY + 0.2, z, 1.4); x += 1.2; }
    }
    land.box('#7ea850', -40, LOW + 0.2, -101.5, 24, 0.4, 29);
    const canalY = LOW + 0.56;
    land.box('#3d6a80', -40, canalY - 0.2, -91, 24, 0.3, 6.2);
    const vc = new THREE.Mesh(new THREE.PlaneGeometry(24, 6, 48, 12).rotateX(-Math.PI / 2), waterMat(0.02)); vc.position.set(-40, canalY, -91); add(vc);
    // 向きを変えて置く。build には (0, 0) に +x を正面として作らせる
    const turned = (x, z, ry, build) => { const a = new Bag(), l = new Bag(), m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); build(a, l); for (const g of a.list) deco.list.push(g.applyMatrix4(m)); for (const g of l.list) lamps.list.push(g.applyMatrix4(m)); };
    // 水に映る影。ゆれて切れ切れになる
    const mirror = (x, col, w, len) => { const c = '#' + C(col).lerp(C('#2f5c78'), 0.35).getHexString(); for (let k = 0; k < 6 && k * 0.75 < len; k++) deco.box(c, x + Math.sin(k * 2.3 + x) * 0.16, canalY + 0.045, -93.7 + k * 0.75, w * (1 - k * 0.12), 0.012, 0.5 - k * 0.04); };
    const walls = ['#c9503c', '#e2b25a', '#4f7f9a', '#f0e2c4', '#a8452f', '#6f9a6a', '#d98a5a'];
    let n = 0;
    for (const [zf, x0, x1, up, tall] of [[-95.6, -51.5, -31, 0.3, 1.5], [-102, -50, -32, 0.7, 2.3], [-109, -48, -34, 1.1, 2.9]]) {
      for (let x = x0; x < x1; n++) {
        const w = 2.1 + r() * 1.1, h = tall + r() * 0.9, col = walls[(n * 3 + ((r() * 2) | 0)) % walls.length], cx = x + w / 2, turn = (r() - 0.5) * 0.36;
        turned(cx, zf + r() * 0.8, -Math.PI / 2 + turn, (a, l) => house(a, l, 0, 0, w, h + up, n % 5, col, r, false));
        if (zf > -97) mirror(cx, col, w * 0.9, h + 1.6);
        x += w + 0.12;
      }
    }
    // 教会の塔
    deco.box('#d8c9ac', -44, LOW + 3, -114, 2.2, 6, 2.2).cyl('#3f4f55', -44, LOW + 7.6, -114, 1.7, 3.2, 4, 0.04).ball('#e8c24a', -44, LOW + 9.35, -114, 0.18);
    for (const dy of [2.6, 4.6]) lamps.box('#ffffff', -44, LOW + dy, -112.88, 0.45, 0.7, 0.04);
    mirror(-44, '#d8c9ac', 1.6, 4.5);
    // 並木
    const tree = (x, y, z, k) => { deco.cyl('#6a4a34', x, y + 0.6 * k, z, 0.1 * k, 1.2 * k, 6); deco.ball(r() < 0.5 ? '#4f8a3c' : '#69a046', x, y + 1.45 * k, z, 0.55 * k, 0.75 * k, 0.55 * k, 1); };
    for (let x = -51; x < -28.5; x += 2.5) { tree(x, LOW + 0.1, -87.2, 0.7); deco.box('#46704a', x, canalY + 0.05, -88.7, 0.55, 0.012, 0.8).box('#46704a', x + 0.1, canalY + 0.05, -89.6, 0.35, 0.012, 0.3); }
    for (let z = -117; z > -134; z -= 2.8) { tree(-51.4, LOW, z, 1.1); tree(-28, LOW, z + 1, 1); }
    for (const z of [-87.9, -94.1]) land.box('#c9b998', -40, canalY, z, 24, 0.28, 0.4);
    bridge(deco, -45, canalY + 0.1, -91, 6.8);
    // さらに遠くの低い土地と、海より低い畑を歩く牛と人
    land.box('#6d9a4a', -12, LOW - 1, -240, 102, 2, 208);
    for (let z = -330, i = 0; z < -137; z += 9, i++) for (let x = -52; x < 36; x += 14.5) if (x > 0) land.box(['#7fae4e', '#97bd57', '#c4b45c', '#d9707e', '#e0c04a'][(r() * 5) | 0], x + 6.6, LOW + 0.04, z + 4, 12.6, 0.05, 7.4);
    bank(-64.2, -57.8, -340, -120, DIKE - 0.5, -69.5, 5.5);
    for (const [x, z] of [[-49, -76], [-45, -81], [-40, -73], [-34, -84]]) { deco.box('#f4f0e8', x, LOW + 0.85, z, 1.4, 0.7, 0.7, 0.4).box('#2a2628', x - 0.1, LOW + 1.22, z, 0.5, 0.06, 0.6, 0.4).box('#f4f0e8', x + 0.8, LOW + 1.05, z - 0.3, 0.45, 0.42, 0.4, 0.4); for (const u of [-0.45, 0.45]) deco.box('#e8e2d8', x + u, LOW + 0.3, z - u * 0.4, 0.2, 0.6, 0.45, 0.4); }
    for (const [x, z] of [[-52, -84], [-52, -96], [-40, -86]]) person(deco, x, LOW + 0.2, z, cols[(r() * 7) | 0], '#e8c24a', 1.1, r() * 6);
    windmill(deco, sails, -53, -122, 7.5); windmill(deco, sails, -26, -96, 6, LOW, 0.85);
    this.sky2 = add(dawnSky());
    // こうのとり
    {
      const x = -7.6, y = TOP + 4.05, z = -4.4;
      deco.cyl('#8a6a3a', x, y, z, 0.55, 0.22, 10, 1.3).ball('#f4f4f0', x, y + 0.75, z, 0.34, 0.22, 0.2).ball('#2a2a2e', x - 0.3, y + 0.75, z, 0.22, 0.13, 0.2).beam('#f4f4f0', [x + 0.24, y + 0.82, z], [x + 0.36, y + 1.3, z], 0.08).ball('#f4f4f0', x + 0.38, y + 1.34, z, 0.11).beam('#e2452c', [x + 0.44, y + 1.33, z], [x + 0.84, y + 1.24, z], 0.05).beam('#e2452c', [x, y + 0.1, z], [x, y + 0.6, z], 0.05);
    }

    add(land.tiles(matte, false)); add(deco.tiles(wetwood)); add(lamps.tiles(glow, false));
    for (const s of sails) { add(s.o); anim.push((t) => { s.spin.rotation.z = -t * s.k * (1 + water.uStorm.value * 1.6) + s.ph; }); }
    anim.push((t) => { water.uT.value = t; });
  },
  mood(t, w, env) {
    const b = w.ball, dt = env.dt || 0.016, cam = env.camera;
    const want = w.done || (w.gate >= 1 && b.z < -64) ? 3 : b.z > 22 && b.x > -10 ? 0 : b.x > -55 || b.z > -19 ? 1 : 2;
    hour.p += (want - hour.p) * Math.min(1, dt * (w.done ? 0.6 : 0.8));
    if (w.t < 0.1) hour.p = want;
    const i = clamp(Math.floor(hour.p), 0, 2), a = HOURS[i], c = HOURS[i + 1], k = clamp(hour.p - i, 0, 1);
    const mix = (key) => C(a[key]).lerp(C(c[key]), k), num = (key) => a[key] + (c[key] - a[key]) * k;
    water.uDeep.value.copy(mix('deep')); water.uLit.value.copy(mix('lit')); water.uStorm.value = num('storm');
    env.sun.color.copy(mix('sun')); env.sun.intensity = num('power'); env.haze.color.copy(mix('haze'));
    env.haze.near = 25; env.haze.far = 76;
    if (env.scene) env.scene.backgroundIntensity = num('sky');
    if (glow) glow.emissiveIntensity = num('lamp');
    if (!cam) return;

    // 水ねじでは寄り、堤では帆船まで引き上げ、嵐の堤では少し引く。ゴールは南の低い所から海と畑を見比べる
    const s = this.shot || (this.shot = { fov: 30, x: 0, y: 0, z: 0 }), tall = cam.aspect < 1;
    let fov = 30, tx = 0, ty = 0, tz = 0;
    const riding = w.movers.some((m) => m.type === 'tray' && m.skin !== 'barge' && m.going && Math.abs(b.z - m.pz) < 1.8 && Math.abs(b.x - m.px) < 1.4);
    if (riding) { fov = tall ? 31 : 24; tx = -1.4; ty = -0.3; }
    else if (b.z < -9 && b.z > -16 && b.x < -4 && b.x > -25) { fov = tall ? 40 : 35; ty = 0.8; tz = -2.6; }
    else if (b.x < -44 && b.x > -58 && b.z > -16) { fov = tall ? 36 : 33; tz = -1; }
    else if (b.x < -50 && b.z < -18 && b.z > -66) { fov = tall ? 40 : 36; tx = -1.2; ty = -0.4; }
    else if (b.x < -50 && b.z <= -66) { fov = tall ? 40 : 35; tx = 0; ty = -0.5; tz = -2; }
    if (w.done || w.t < 0.1) { if (w.t < 0.1) { s.fov = 30; s.x = s.y = s.z = 0; } fov = 30; tx = ty = tz = 0; }
    const e = Math.min(1, dt * 1.8);
    s.fov += (fov - s.fov) * e; s.x += (tx - s.x) * e; s.y += (ty - s.y) * e; s.z += (tz - s.z) * e;
    s.r = clamp((s.r || 0) + (w.done ? dt / 3.5 : -1), 0, 1);
    const R = smooth(s.r);
    env.haze.near += 44 * R; env.haze.far += 190 * R;
    if (this.sky2) this.sky2.visible = R > 0.05;
    let vfov = s.fov;
    if (R > 0) {
      this.from = this.from || cam.position.clone();
      const D = cam.aspect < 1 ? 30 : 19, ox = -56.5 - b.x, oy = 4.4 - b.y, oz = -93 - b.z;
      const side = V3.set(0.04, 0.23, 1).setLength(D); side.x += ox; side.y += oy; side.z += oz;
      cam.position.copy(this.from).lerp(side, R);
      cam.lookAt(s.x + (ox - s.x) * R, s.y + (oy - s.y) * R, s.z + (oz - s.z) * R);
      const wide = 2 * Math.atan(Math.max(12 / (D * cam.aspect), 8.4 / D)) * 180 / Math.PI;
      vfov += (wide - vfov) * R;
      cam.far = Math.max(cam.far, 520);
    } else {
      this.from = null;
      cam.lookAt(s.x, s.y, s.z);
    }
    cam.updateMatrixWorld();
    if (Math.abs(cam.fov - vfov) > 0.02 || R > 0) { cam.fov = vfov; cam.updateProjectionMatrix(); }
  },
};
