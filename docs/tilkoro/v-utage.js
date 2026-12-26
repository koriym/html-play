// 黒い布に描かれた山の国の見た目。黒を地にして、筆でのせた色の面に黒を残す。
import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const roads = () => window.KatamukiStages.find((s) => s.id === 'utage').roads;

// ---- 絵の具 ----
// 筆の跡。白地に濃淡をのせ、ところどころ地の黒を残す。色は頂点の色で決める
function brush(seed, kind) {
  return canvasTex(512, (g, S) => {
    const r = rng(seed);
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, S, S);
    const stroke = (x, y, len, w, a, col) => {
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a + 0.4) * len * 0.5, y + oy + Math.sin(a + 0.4) * len * 0.5, x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len); g.stroke(); }
    };
    for (let i = 0; i < 260; i++) { const v = 190 + Math.floor(r() * 66); stroke(r() * S, r() * S, 30 + r() * 80, 8 + r() * 22, (kind === 'grass' ? -1.3 : 0.25) + r() * 0.6, `rgba(${v},${v},${v},0.8)`); }
    for (let i = 0; i < (kind === 'rock' ? 0 : 70); i++) stroke(r() * S, r() * S, 10 + r() * 34, 1.5 + r() * 2.5, (kind === 'grass' ? -1.3 : 0.2) + r() * 0.8, 'rgba(10,8,8,0.55)');
    if (kind === 'planks') { g.fillStyle = 'rgba(8,5,4,0.9)'; for (let i = 0; i < 8; i++) g.fillRect(i * S / 8, 0, 7, S); }
    if (kind === 'table') { g.fillStyle = 'rgba(190,30,30,0.85)'; for (const y of [0.12, 0.88]) { g.fillRect(0, y * S - 9, S, 18); } g.fillStyle = 'rgba(30,60,110,0.8)'; for (const y of [0.18, 0.82]) g.fillRect(0, y * S - 3, S, 6); }
  });
}
const lib = {};
const paintMat = (kind, o = {}) => (lib[kind + JSON.stringify(o)] ||= (() => { const t = brush(kind.length * 7 + 3, kind); return new THREE.MeshStandardMaterial({ vertexColors: true, map: t, bumpMap: t, bumpScale: 2.2, roughness: 0.66, ...o }); })());

// 丸石。色と高さの絵を同じ並びで描く
function cobble(n, seed) {
  const r = rng(seed), stones = [], c = 512 / n;
  const hues = ['#f2e6cc', '#e4d0ac', '#d4c4ac', '#ecd8b0', '#cccbc4', '#f7efdc', '#d8b896', '#bdb6a8'];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const pts = [], rx = c * (0.44 + r() * 0.16), ry = c * (0.42 + r() * 0.14);
    for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, q = 0.88 + r() * 0.22; pts.push([Math.cos(a) * rx * q, Math.sin(a) * ry * q]); }
    stones.push({ x: (i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.34) * c, y: (j + 0.5 + (r() - 0.5) * 0.34) * c, pts, col: hues[Math.floor(r() * hues.length)], top: 150 + r() * 105, s: Array.from({ length: 7 }, () => [r() - 0.5, r() - 0.5, r()]) });
  }
  const draw = (height) => canvasTex(512, (g, S) => {
    g.fillStyle = height ? '#000' : '#8a6c50'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
    for (const q of stones) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.save(); g.translate(q.x + ox, q.y + oy);
      const shape = () => { g.beginPath(); q.pts.forEach(([x, y], k) => { const [nx, ny] = q.pts[(k + 1) % q.pts.length]; if (!k) g.moveTo((x + nx) / 2, (y + ny) / 2); const [mx, my] = q.pts[(k + 2) % q.pts.length]; g.quadraticCurveTo(nx, ny, (nx + mx) / 2, (ny + my) / 2); }); g.closePath(); };
      if (height) {
        const gr = g.createRadialGradient(-c * 0.08, -c * 0.08, 0, 0, 0, c * 0.52), v = Math.round(q.top);
        gr.addColorStop(0, `rgb(${v},${v},${v})`); gr.addColorStop(0.65, `rgb(${v * 0.82 | 0},${v * 0.82 | 0},${v * 0.82 | 0})`); gr.addColorStop(1, '#222'); g.fillStyle = gr; shape(); g.fill();
      } else {
        g.fillStyle = q.col; shape(); g.fill(); g.save(); g.clip();
        g.strokeStyle = 'rgba(40,24,16,0.55)'; g.lineWidth = c * 0.16; g.save(); g.translate(-c * 0.07, -c * 0.07); shape(); g.stroke(); g.restore();
        for (const [a, b, l] of q.s) { g.strokeStyle = l > 0.5 ? 'rgba(255,250,232,0.5)' : 'rgba(90,70,56,0.3)'; g.lineWidth = c * (0.05 + l * 0.08); g.beginPath(); g.moveTo(a * c * 0.7, b * c * 0.7); g.quadraticCurveTo(a * c * 0.7 + c * 0.1, b * c * 0.7 - c * 0.08, a * c * 0.7 + c * 0.24, b * c * 0.7); g.stroke(); }
        g.restore();
      }
      g.restore();
    }
  }, false);
  const map = draw(false), bump = draw(true);
  return { map, bump };
}
const stoneMat = (n) => (lib['cob' + n] ||= (() => { const t = cobble(n, n * 5 + 1); t.map.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, bumpMap: t.bump, bumpScale: 7, roughness: 0.55 }); })());

// 石積みの上に、はがれ残ったしっくい
function masonry() {
  return canvasTex(512, (g, S) => {
    const r = rng(41); g.fillStyle = '#6e5a46'; g.fillRect(0, 0, S, S);
    for (let j = 0, y = 0; j < 11; j++, y += S / 11) for (let x = -r() * 60; x < S;) {
      const w = 40 + r() * 62, v = 165 + r() * 75 | 0;
      for (const ox of [0, S, -S]) { g.fillStyle = `rgb(${v},${v * 0.93 | 0},${v * 0.8 | 0})`; g.beginPath(); g.roundRect(x + ox + 3, y + 3, w - 6, S / 11 - 6, 11); g.fill(); g.strokeStyle = 'rgba(255,246,224,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + ox + 10, y + 9); g.lineTo(x + ox + w - 14, y + 8); g.stroke(); }
      x += w;
    }
    for (let k = 0; k < 9; k++) {
      const cx = r() * S, cy = r() * S, R = 46 + r() * 76;
      for (let i = 0; i < 40; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q * 1.3, y = cy + Math.sin(a) * q * 0.8, v = 224 + r() * 31 | 0; g.strokeStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.85 | 0})`; g.lineWidth = 12 + r() * 16; g.lineCap = 'round'; for (const ox of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + 14 + r() * 20, y + (r() - 0.5) * 10); g.stroke(); } }
    }
    g.strokeStyle = 'rgba(70,44,28,0.6)'; g.lineWidth = 2.5;
    for (let k = 0; k < 16; k++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 4; i++) g.lineTo(x += (r() - 0.5) * 30, y += r() * 22); g.stroke(); }
  }, false);
}
const wallMat = () => (lib.wall ||= (() => { const t = masonry(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ vertexColors: true, map: t, bumpMap: t, bumpScale: 3.5, roughness: 0.8 }); })());
const glazeMat = () => paintMat('plain', { roughness: 0.2, bumpScale: 0.8 });

// ---- 形を色ごとに集めて、まとめて 1 つの面にする ----
const CHUNK = 16;
class Heap {
  constructor() { this.list = []; this.ink = []; this.more = new Map(); }
  // 別の材質でまとめる分
  of(mat, cast = true) { let k = this.more.get(mat); if (!k) { this.more.set(mat, k = new Heap()); k.cast = cast; } return k; }
  add(geo, color, pos, o = {}) {
    // 小さい物は影を落とさず、ごく小さい物は輪かくも省く
    const size = Math.max(...[].concat(o.s || 1));
    if (size < 0.13 && o.ink) o = { ...o, ink: 0 };
    if ((geo === G.sprig || geo === G.slab || (size < 0.3 && [G.ball, G.bead, G.tube, G.box, G.cone, G.pyr].includes(geo))) && this.cast !== false && !o.ink) return this.of(paintMat('plain', { roughness: 0.71 }), false).add(geo, color, pos, o), this;
    if (geo === G.ball && Math.max(...[].concat(o.s || 1)) > 0.36) geo = G.big;
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    const s = o.s || 1, m = new THREE.Matrix4().compose(V3(...pos), o.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]), 'YXZ')), Array.isArray(s) ? V3(...s) : V3(s, s, s));
    g.applyMatrix4(m);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color(color), lo = o.to ? new THREE.Color(o.to) : null;
    g.computeBoundingBox(); const { min, max } = g.boundingBox, t = new THREE.Color();
    for (let i = 0; i < n; i++) { t.copy(col); if (lo) t.copy(lo).lerp(col, clamp((g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1), 0, 1)); c.set([t.r, t.g, t.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (o.uv) worldUV(g, o.uv);
    this.list.push(g);
    if (o.ink) {
      // 一回り大きい裏面を黒で敷き、絵の輪かくにする
      const h = g.clone(), p = h.attributes.position, nm = h.attributes.normal;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + nm.getX(i) * o.ink, p.getY(i) + nm.getY(i) * o.ink, p.getZ(i) + nm.getZ(i) * o.ink);
      this.ink.push(h);
    }
    return this;
  }
  // 画面の外を描かずに済むよう、場所を区画に分けてまとめる
  into(group, mat = paintMat('plain'), o = {}) {
    const out = new THREE.Group(), edge = new THREE.MeshBasicMaterial({ color: '#050303', side: THREE.BackSide });
    const chunks = (list) => { const by = new Map(); for (const g of list) { g.computeBoundingBox(); const { min, max } = g.boundingBox, key = o.cull === false ? 0 : Math.floor((min.x + max.x) / 2 / CHUNK) + ',' + Math.floor((min.z + max.z) / 2 / CHUNK); if (!by.has(key)) by.set(key, []); by.get(key).push(g); } return [...by.values()].map((l) => mergeGeometries(l)); };
    for (const geo of chunks(this.list)) { const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; m.frustumCulled = o.cull !== false; out.add(m); }
    for (const [m2, k] of this.more) k.into(out, m2, { cast: k.cast, cull: o.cull });
    this.more.clear();
    for (const geo of chunks(this.ink)) { const m = new THREE.Mesh(geo, edge); m.frustumCulled = o.cull !== false; out.add(m); }
    this.list = []; this.ink = []; group.add(out); return out;
  }
}
// 凹凸をつけても法線がなめらかな球
function blob(detail, f) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const p = g.attributes.position, uv = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); uv.push(Math.atan2(v.z, v.x) / TAU + 0.5, v.y * 0.5 + 0.5); if (f) f(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
// かたまりの寄り集まり(羊の毛、葉の房)
function tufted(detail, n, amp, seed) {
  const r = rng(seed), dirs = [];
  for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, a = i * 2.39996 + r() * 0.4, q = Math.sqrt(1 - y * y); dirs.push(V3(Math.cos(a) * q, y, Math.sin(a) * q)); }
  return blob(detail, (v) => { let d = -1; for (const c of dirs) d = Math.max(d, v.dot(c)); v.multiplyScalar(1 - amp * 0.6 + amp * smooth(0.82, 1, d) * 1.2); });
}
const power = (v, k) => v.set(Math.sign(v.x) * Math.abs(v.x) ** k, Math.sign(v.y) * Math.abs(v.y) ** k, Math.sign(v.z) * Math.abs(v.z) ** k);
// 上が平らな不定形の敷石
function flag(seed) {
  const r = rng(seed), n = 9, pos = [], rim = Array.from({ length: n }, (_, i) => { const a = i / n * TAU + r() * 0.3, q = 0.65 + r() * 0.55; return [Math.cos(a) * q, Math.sin(a) * q]; });
  for (let i = 0; i < n; i++) {
    const [ax, az] = rim[i], [bx, bz] = rim[(i + 1) % n];
    pos.push(0, 1, 0, bx * 0.78, 0.8, bz * 0.78, ax * 0.78, 0.8, az * 0.78, ax * 0.78, 0.8, az * 0.78, bx * 0.78, 0.8, bz * 0.78, bx, -0.2, bz, ax * 0.78, 0.8, az * 0.78, bx, -0.2, bz, ax, -0.2, az);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); return g;
}
// 草の株。根元が原点、高さ 1
function tuftGeo() {
  const list = [];
  for (let i = 0; i < 6; i++) { const a = i * 2.4, lean = 0.25 + (i % 3) * 0.16, h = 0.65 + (i % 4) * 0.12, c = new THREE.ConeGeometry(0.075, h, 3, 1, true); c.translate(0, h / 2, 0); c.rotateZ(-lean); c.rotateY(a); c.translate(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); list.push(c); }
  return mergeGeometries(list);
}
// 先のとがった葉。裏からも見え、空を向いた面として光を受ける
function leafGeo() {
  const [tip, stem, l, r, m] = [[0, 0, 1.2], [0, 0, -0.8], [-0.38, 0, -0.15], [0.38, 0, -0.15], [0, 0.12, -0.05]], pos = [];
  for (const [a, b] of [[tip, l], [l, stem], [stem, r], [r, tip]]) pos.push(...m, ...b, ...a, ...m, ...a, ...b);
  const g = new THREE.BufferGeometry(), n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 1, 0]).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0.5), 2)); return g;
}
function worldUV(g, k) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    for (let j = i; j < i + 3; j++) if (ny > nx && ny > nz) uv.setXY(j, p.getX(j) / k, p.getZ(j) / k); else uv.setXY(j, (nx > nz ? p.getZ(j) : p.getX(j)) / k, p.getY(j) / k);
  }
}
const G = {
  ball: blob(1), big: blob(2), bead: blob(0),
  wool: tufted(4, 34, 0.2, 3), leafy: tufted(2, 18, 0.2, 5), twig: tufted(1, 18, 0.12, 8), sprig: tufted(1, 12, 0.16, 9), leaf: leafGeo(), tuft: tuftGeo(),
  slab: blob(1, (v) => power(v, 0.55)), boulder: blob(2, (v) => { power(v, 0.75); v.multiplyScalar(1 + Math.sin(v.x * 4 + v.y * 3) * 0.07 + Math.sin(v.z * 5 - v.y * 6) * 0.06); }), rock: blob(1, (v) => { power(v, 0.75); v.multiplyScalar(1 + Math.sin(v.x * 4 + v.y * 3) * 0.07 + Math.sin(v.z * 5 - v.y * 6) * 0.06); }),
  flags: [flag(1), flag(2), flag(3), flag(4)], fir: new THREE.ConeGeometry(1, 1, 5, 1, true),
  box: new THREE.BoxGeometry(1, 1, 1), soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.14),
  tube: new THREE.CylinderGeometry(1, 1, 1, 7), cone: new THREE.ConeGeometry(1, 1, 16),
  body: new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.56, 0.5], [0.42, 1], [0.44, 1.35], [0.3, 1.58], [0, 1.64]].map(([x, y]) => new THREE.Vector2(x, y)), 14),
  hay: new THREE.LatheGeometry([[0, 0], [0.82, 0], [0.98, 0.18], [0.86, 0.5], [0.55, 0.78], [0.22, 0.95], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 16),
  dome: new THREE.SphereGeometry(1, 18, 7, 0, TAU, 0, Math.PI / 2),
  pyr: new THREE.ConeGeometry(1, 1, 4),
};
const UP = new THREE.Vector3(0, 1, 0);
// 上向きを (nx, ny, nz) に倒し、そのまわりに spin 回す
const lie = (nx, ny, nz, spin) => new THREE.Quaternion().setFromUnitVectors(UP, V3(nx, ny, nz).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
// 太さが変わる曲がった棒(角、尾、つる)
function horn(points, r0, r1, seg = 10) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => V3(...p))), g = new THREE.TubeGeometry(c, seg, 1, 5), p = g.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const q = c.getPointAt(i / seg), k = r0 + (r1 - r0) * i / seg;
    for (let j = 0; j <= 5; j++) { const n = i * 6 + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); }
  }
  g.computeVertexNormals(); return g;
}

// ---- 顔。大きな目で正面を静かに見る。4 種を 1 枚に描く ----
const faceTex = () => canvasTex(512, (g) => {
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 256 + 128, y = Math.floor(i / 2) * 256 + 128;
    g.save(); g.translate(x, y); g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.fillStyle = '#fbf6ea'; g.beginPath(); g.ellipse(s * 48, -12, 34, 22, 0, 0, TAU); g.fill();
      g.strokeStyle = '#120a08'; g.lineWidth = 9; g.stroke();
      g.fillStyle = '#160c08'; g.beginPath(); g.arc(s * 48, -10, 17, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 48 - 5, -16, 5, 0, TAU); g.fill();
      g.lineWidth = 12; g.beginPath(); g.moveTo(s * 18, -52); g.quadraticCurveTo(s * 52, -66, s * 88, -46); g.stroke();
    }
    g.strokeStyle = '#4a1c10'; g.lineWidth = 8; g.beginPath(); g.moveTo(4, -22); g.lineTo(-6, 30); g.lineTo(10, 34); g.stroke();
    g.strokeStyle = '#7a1410'; g.lineWidth = 10; g.beginPath(); g.moveTo(-26, 62); g.quadraticCurveTo(0, i % 2 ? 80 : 70, 26, 62); g.stroke();
    if (i === 1) { g.strokeStyle = '#1a100c'; g.lineWidth = 20; g.beginPath(); g.moveTo(-48, 56); g.quadraticCurveTo(-20, 36, 0, 48); g.quadraticCurveTo(20, 36, 48, 56); g.stroke(); }
    if (i === 3) { g.fillStyle = 'rgba(200,60,50,0.4)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 70, 32, 20, 0, TAU); g.fill(); } }
    g.restore();
  }
}, true);
const faces = [];
function face(i, pos, yaw, size) {
  const g = new THREE.PlaneGeometry(size, size, 6, 6), p = g.attributes.position, uv = g.attributes.uv;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setZ(k, -(x * x + y * y) / size * 0.8); uv.setXY(k, (uv.getX(k) + (i % 2)) / 2, (uv.getY(k) + 1 - Math.floor(i / 2)) / 2); }
  g.applyMatrix4(new THREE.Matrix4().compose(V3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V3(1, 1, 1)));
  g.computeVertexNormals(); faces.push(g);
}
// ふだん着の人。y は足もと、yaw は顔の向き(π/4 でこちら正面)
function person(h, x, y, z, o = {}) {
  const s = o.s || 1, yaw = o.yaw ?? Math.PI / 4, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;
  const at = (side, up, front) => [x + (rx * side + fx * front) * s, y + up * s, z + (rz * side + fz * front) * s];
  const coat = o.coat || '#1f4a5c', trim = o.trim || '#e8ddc4';
  h.add(G.body, coat, at(0, 0, 0), { s, ink: 0.05, r: [0, yaw, 0] });
  if (o.apron) h.add(G.box, o.apron, at(0, 0.55, 0.5), { s: [0.55 * s, 0.85 * s, 0.12 * s], r: [0, yaw, 0] });
  h.add(G.box, trim, at(0, 1.42, 0.34), { s: [0.3 * s, 0.34 * s, 0.14 * s], r: [0, yaw, 0] });
  h.add(G.ball, '#d8a074', at(0, 2.0, 0), { s: [0.42 * s, 0.48 * s, 0.4 * s], ink: 0.05, r: [0, yaw, 0] });
  face(o.face || 0, at(0, 1.98, 0.43), yaw, 0.82 * s);
  if (o.hat === 'scarf') h.add(G.dome, o.hatc || '#f0e6cc', at(0, 2.1, -0.06), { s: [0.48 * s, 0.46 * s, 0.48 * s], r: [-0.25, yaw, 0] }).add(G.box, o.hatc || '#f0e6cc', at(0, 1.85, -0.36), { s: [0.72 * s, 0.7 * s, 0.14 * s], r: [0, yaw, 0] });
  else h.add(G.dome, o.hatc || '#2a1c16', at(0, 2.24, 0), { s: [0.47 * s, 0.34 * s, 0.47 * s], ink: 0.04 });
  for (const sd of [-1, 1]) {
    const hand = o.hands ? o.hands[sd < 0 ? 0 : 1] : [sd * 0.62, 0.7, 0.2], sh = at(sd * 0.36, 1.45, 0), ha = at(...hand);
    h.add(horn([sh, at(sd * 0.66, (1.45 + hand[1]) / 2, hand[2] * 0.4), ha], 0.16 * s, 0.11 * s, 8), coat, [0, 0, 0]);
    h.add(G.bead, '#d8a074', ha, { s: 0.13 * s });
  }
}
// 羊。毛のかたまりの体と黒い顔
function sheep(h, x, y, z, yaw, s = 1) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), at = (side, up, front) => [x + (fz * side + fx * front) * s, y + up * s, z + (-fx * side + fz * front) * s];
  h.add(G.wool, '#f6f0e0', at(0, 0.66, -0.04), { s: [0.52 * s, 0.47 * s, 0.68 * s], r: [0, yaw, 0], ink: 0.03, to: '#b4a48c' });
  h.add(G.leafy, '#fbf7ea', at(0, 1.1, 0.5), { s: 0.2 * s, r: [0, yaw, 0] }).add(G.leafy, '#f2ecdc', at(0, 0.72, -0.72), { s: 0.17 * s });
  h.add(G.ball, '#33231e', at(0, 0.86, 0.72), { s: [0.21 * s, 0.25 * s, 0.25 * s], r: [0.25, yaw, 0], ink: 0.03 }).add(G.ball, '#5a4038', at(0, 0.75, 0.9), { s: [0.13 * s, 0.11 * s, 0.11 * s], r: [0, yaw, 0] });
  for (const k of [-1, 1]) { h.add(G.bead, '#fff8e8', at(k * 0.1, 0.95, 0.91), { s: 0.065 * s }).add(G.bead, '#000', at(k * 0.1, 0.95, 0.965), { s: 0.035 * s }).add(G.ball, '#33231e', at(k * 0.28, 0.93, 0.62), { s: [0.15 * s, 0.055 * s, 0.085 * s], r: [0, yaw, -k * 0.4] }); for (const f of [-0.35, 0.35]) h.add(G.tube, '#2c1e18', at(k * 0.24, 0.18, f), { s: [0.07 * s, 0.38 * s, 0.07 * s] }).add(G.bead, '#140c08', at(k * 0.24, 0.03, f + 0.02), { s: [0.095 * s, 0.06 * s, 0.11 * s] }); }
}
const bunch = (h, x, y, z, s = 1, col = '#3c1650', count = 7) => { let n = 0; for (const [a, b, c] of [[0, 0, 0], [0.13, 0.02, 0.06], [-0.13, 0.01, 0.03], [0.02, 0.04, -0.13], [0.06, -0.14, 0.08], [-0.08, -0.13, -0.04], [0.01, -0.27, 0.01]].slice(7 - count)) h.add(G.bead, n++ % 3 ? col : '#6a2868', [x + a * s, y + b * s, z + c * s], { s: 0.11 * s }); };
function jug(h, x, y, z, s = 1, col = '#a8502c') {
  h.add(G.ball, col, [x, y + 0.3 * s, z], { s: [0.28 * s, 0.32 * s, 0.28 * s], ink: 0.035 }).add(G.tube, col, [x, y + 0.66 * s, z], { s: [0.11 * s, 0.26 * s, 0.11 * s] }).add(G.tube, '#e8ddc4', [x, y + 0.34 * s, z], { s: [0.285 * s, 0.06 * s, 0.285 * s] });
  h.add(horn([[x + 0.1 * s, y + 0.74 * s, z - 0.1 * s], [x + 0.32 * s, y + 0.62 * s, z - 0.32 * s], [x + 0.2 * s, y + 0.42 * s, z - 0.2 * s]], 0.045 * s, 0.045 * s, 8), col, [0, 0, 0]);
}

// ---- 地面と遠くの山 ----
const ZONES = {
  lane: ['#4e7a5a', '#e4d4b0'], stones: ['#a88848', '#2a6a68'], bridge: ['#806a3a', '#1c5458'], bank: ['#a08440', '#2a6456'],
  rump: ['#2c6a50', '#c8a44c'], horn: ['#2c6a50', '#c8a44c'], vine: ['#8a8428', '#e0b048'], deck: ['#4a3c60', '#8a6670'], cloth: ['#4a3c60', '#7a5a60'], steps: ['#5a3a30', '#8a6a40'], table: ['#3a6a48', '#a88040'],
};
let samples = null;
function path() {
  if (samples) return samples;
  samples = [];
  for (const [name, rows] of Object.entries(roads())) {
    const c = new THREE.CatmullRomCurve3(rows.map((p) => V3(p[0], p[1], p[2]))), n = Math.ceil(c.getLength() / 0.7);
    for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); samples.push({ x: q.x, y: q.y, z: q.z, name }); }
  }
  for (let z = 27; z < 34; z += 1.2) for (let x = 31.5; x < 38; x += 1.2) samples.push({ x, y: 9, z, name: 'rump' });
  return samples;
}
const noise = (x, z) => Math.sin(x * 0.31 + z * 0.17) * 0.5 + Math.sin(x * 0.11 - z * 0.37) * 0.35 + Math.sin(x * 0.73 + z * 0.61) * 0.15;
// 川の筋。橋の下をくぐる
const RIVER = [[24, 46], [31, 42], [36, 37.4], [42, 37], [43.5, 41], [43, 47], [39, 55]];
const riverD = (x, z) => { let d = 1e9; for (let i = 1; i < RIVER.length; i++) { const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i], k = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k)); } return d; };
const WATER = 6.3;
function ground(x, z) {
  let sw = 0, sh = 0, near = 1e9, cap = 1e9, best = null;
  for (const p of path()) {
    const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d2 < near) { near = d2; best = p; }
    // 背中と角の下は、牛が座れるように低くする
    const py = p.name === 'rump' && p.z < 25 || p.name === 'horn' && p.z < 24 ? 7.2 : p.y;
    const w = 1 / (d2 * d2 + 8); sw += w; sh += w * py;
    if (d2 < 7) cap = Math.min(cap, py - 0.55);
  }
  const d = Math.sqrt(near);
  let h = Math.min(sh / sw - 0.55, cap) + noise(x, z) * smooth(2.5, 7, d) * 1.1 - smooth(7, 20, d) * 2.5;
  const rv = riverD(x, z); if (rv < 4.5) h = Math.min(h, WATER - 0.7 + smooth(1.6, 4.5, rv) * 2.4);
  return { h, d, name: best.name };
}
// 地面の一枚絵。畑のうね、草の束、踏まれた小道、ぶどう畑の列を筆で描く
function painting(at, x0, z0, W, D) {
  const S = 2048, t = canvasTex(S, (g) => {
    const r = rng(19), kx = S / W, kz = S / D;
    g.setTransform(kx, 0, 0, kz, -x0 * kx, -z0 * kz); g.lineCap = 'round';
    g.fillStyle = '#0c0908'; g.fillRect(x0, z0, W, D);
    // 地の布の目
    for (let x = x0; x < x0 + W; x += 0.34) { g.strokeStyle = r() > 0.5 ? '#231d18' : '#181310'; g.lineWidth = 0.13; g.beginPath(); g.moveTo(x, z0); g.lineTo(x + (r() - 0.5), z0 + D); g.stroke(); }
    for (let z = z0; z < z0 + D; z += 0.34) { g.strokeStyle = r() > 0.5 ? '#2a231c' : '#15100d'; g.lineWidth = 0.11; g.setLineDash([0.36, 0.32]); g.beginPath(); g.moveTo(x0, z); g.lineTo(x0 + W, z + (r() - 0.5)); g.stroke(); }
    g.setLineDash([]);
    const stroke = (x, z, a, len, wid, col) => { g.strokeStyle = col; g.lineWidth = wid; const c = Math.cos(a) * len / 2, s = Math.sin(a) * len / 2; g.beginPath(); g.moveTo(x - c, z - s); g.quadraticCurveTo(x + s * 0.35, z - c * 0.35, x + c, z + s); g.stroke(); };
    const col = new THREE.Color(), tint = (hex, j, warm = 0) => { col.set(hex); col.offsetHSL(warm, 0, j); return '#' + col.getHexString(); };
    const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    const CELL = 6.5;
    const field = (x, z) => { let best = 1e9, second = 1e9, id = 0; const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const px = (i + 0.15 + hash(i, j) * 0.7) * CELL, pz = (j + 0.15 + hash(j + 7, i) * 0.7) * CELL, d = Math.hypot(x - px, z - pz); if (d < best) { second = best; best = d; id = hash(i + 3, j + 5); } else if (d < second) second = d; } return { id, edge: second - best }; };
    // 場所ごとの畑の色
    const SET = {
      lane: [['grass', '#4e7a4e'], ['grass', '#66843e'], ['furrow', '#a8824c'], ['wheat', '#c8a448'], ['grass', '#3e6a52']],
      rump: [['grass', '#2f7050'], ['grass', '#2f7050'], ['grass', '#46804a'], ['wheat', '#b89a40'], ['furrow', '#8a6a3c']],
      stones: [['grass', '#5a7a44'], ['wheat', '#a88c44'], ['grass', '#2e6a54'], ['grass', '#748a42'], ['furrow', '#8c6e40']],
      vine: [['soil', '#a8743c'], ['soil', '#a8743c'], ['soil', '#98682f']],
      deck: [['pave', '#6c5874'], ['grass', '#40604e'], ['pave', '#7c6068'], ['pave', '#66546e'], ['pave', '#5c5078']],
      steps: [['pave', '#806048'], ['grass', '#4a5a38'], ['pave', '#705440']],
      table: [['grass', '#3a6a48'], ['grass', '#4c7440'], ['grass', '#32604a']],
    };
    SET.horn = SET.rump; SET.bridge = SET.bank = SET.stones; SET.cloth = SET.deck;
    // 下塗り。畑の色を暗めに置き、すき間から黒い布がのぞきすぎないように
    for (let x = x0; x < x0 + W; x += 0.62) for (let z = z0; z < z0 + D; z += 0.62) {
      const q = at(x, z); if (q.d > 17 + r() * r() * 13) continue;
      const f = field(x + noise(z, x) * 0.9, z + noise(x + 40, z) * 0.9), set = SET[q.name] || SET.lane;
      stroke(x + (r() - 0.5) * 0.4, z + (r() - 0.5) * 0.4, r() * 3, 0.55, 0.8, tint(riverD(x, z) < 2.2 ? '#173c46' : set[Math.floor(f.id * set.length)][1], -0.09 + (r() - 0.5) * 0.04));
    }
    const N = Math.round(W * D * 3.1);
    for (let i = 0; i < N; i++) {
      // 一様に重ねると後の筆が前を隠すので、順番はばらばら
      const x = x0 + r() * W, z = z0 + r() * D, q = at(x, z);
      if (q.d > 17 + r() * r() * 13) continue;
      const f = field(x + noise(z, x) * 0.9, z + noise(x + 40, z) * 0.9), set = SET[q.name] || SET.lane, [kind, base] = set[Math.floor(f.id * set.length)];
      const ang = Math.floor(f.id * 97) % 4 * 0.785 + 0.2, j = (r() - 0.5) * 0.13;
      const rv = riverD(x, z);
      if (rv < 3.1) { if (rv < 2.2) stroke(x, z, 0.6 + noise(x, z), 1.4, 0.34, tint('#1d4a54', j)); else { stroke(x, z, r() * 3, 0.5, 0.3, tint(r() > 0.75 ? '#8a9098' : '#c4ac78', j * 1.6)); } continue; }
      if (q.d < 2.7 && kind !== 'soil') { // 踏み固めた小道
        stroke(x, z, r() * 3, 0.55, 0.3, tint(q.name === 'deck' || q.name === 'cloth' ? '#7a5a60' : '#b0905c', j)); if (r() > 0.8) stroke(x, z, 0, 0.06, 0.16, tint('#e0ccA0', j)); continue;
      }
      if (f.edge < 0.55 && kind !== 'soil') { stroke(x, z, -1.35 + r() * 0.6, 0.6, 0.26, tint(q.name === 'deck' || q.name === 'cloth' ? '#2c2846' : '#1e3c26', j)); continue; }
      if (kind === 'grass') { stroke(x, z, -1.57 + (r() - 0.5) * 1.3, 0.55 + r() * 0.4, 0.3, tint(base, j)); if (r() > 0.72) for (let k = -1; k <= 1; k++) stroke(x + k * 0.16, z - 0.15, -1.57 + k * 0.45, 0.5, 0.075, tint(base, 0.14 + j, -0.025)); if (r() > 0.975) stroke(x, z, 0, 0.05, 0.2, ['#f4ecd0', '#e06040', '#f0c040'][i % 3]); }
      else if (kind === 'wheat') { stroke(x, z, -1.57 + (r() - 0.5) * 0.4, 0.7, 0.16, tint(base, j + (r() > 0.6 ? 0.12 : -0.04))); }
      else if (kind === 'furrow' || kind === 'soil') {
        const a = kind === 'soil' ? -0.785 : ang, v = kind === 'soil' ? (x + z - 92) / 4.8 : (-x * Math.sin(a) + z * Math.cos(a)) / 1.3, k = v - Math.floor(v);
        const ridge = kind === 'soil' ? Math.min(k, 1 - k) < 0.2 : k < 0.5;
        if (kind === 'soil' && !ridge && Math.abs(k - 0.5) < 0.16) stroke(x, z, -1.57 + (r() - 0.5), 0.5, 0.22, tint('#607a34', j));
        else stroke(x, z, a + (r() - 0.5) * 0.12, 1.0, 0.27, tint(base, (ridge ? (kind === 'soil' ? -0.17 : 0.09) : (kind === 'soil' ? 0.03 : -0.1)) + j * 0.6));
      } else { stroke(x, z, ang + (r() - 0.5) * 0.3, 0.6, 0.38, tint(base, j)); if (r() > 0.85) stroke(x, z, ang + 1.57, 0.5, 0.06, '#2a2038'); }
    }
    // 町の地面は形のそろわない平石を敷く。目地を先に置き、一つずつ形と色を変える
    const slabShape = (x, z, rx, rz, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, k], i) => g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k)); g.fill(); };
    for (let j = 0, z = z0; z < z0 + D; z += 0.72, j++) for (let x = x0 + j % 2 * 0.5; x < x0 + W; x += 0.98) {
      const px = x + (r() - 0.5) * 0.4, pz = z + (r() - 0.5) * 0.28, q = at(px, pz); if (q.d > 14 + r() * 6 || q.d < 2.6 || riverD(px, pz) < 3.1 || r() < 0.14) continue;
      const f = field(px + noise(pz, px) * 0.9, pz + noise(px + 40, pz) * 0.9), set = SET[q.name] || SET.lane, [kind, base] = set[Math.floor(f.id * set.length)];
      if (kind !== 'pave' || f.edge < 0.4) continue;
      const rx = 0.4 + r() * 0.2, rz = 0.28 + r() * 0.13, a0 = r() * TAU, pts = [0, 1, 2, 3, 4, 5].map((i) => [a0 + (i + (r() - 0.5) * 0.6) * TAU / 6, 0.75 + r() * 0.4]), j2 = (r() - 0.5) * 0.09;
      slabShape(px + 0.04, pz + 0.07, rx, rz, pts, tint(base, -0.11, 0)); slabShape(px, pz, rx, rz, pts, tint(base, j2 + 0.02, (r() - 0.5) * 0.08)); slabShape(px - 0.06, pz - 0.05, rx * 0.6, rz * 0.5, pts, tint(base, j2 + 0.06, 0.02));
    }
  }, false);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function land(group) {
  const x0 = -26, z0 = -26, x1 = 106, z1 = 98, step = 1.25, nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const pos = [], col = [], uv = [], idx = [], a = new THREE.Color(), black = new THREE.Color('#2a2420'), far = [], cells = [], W = nx + 1, DX = nx * step, DZ = nz * step;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, q = ground(x, z);
    pos.push(x, q.h, z); uv.push((x - x0) / DX, 1 - (z - z0) / DZ); far.push(q.d); cells.push(q);
    a.set('#ffffff').lerp(black, smooth(19, 28, q.d)); col.push(a.r, a.g, a.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * W + i; if (Math.min(far[k], far[k + 1], far[k + W]) > 31) continue; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const at = (x, z) => cells[clamp(Math.round((z - z0) / step), 0, nz) * W + clamp(Math.round((x - x0) / step), 0, nx)];
  const map = lib.ground ||= painting(at, x0, z0, DX, DZ);
  const m = new THREE.Mesh(g, lib.groundMat ||= new THREE.MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: 5, roughness: 0.62 })); m.receiveShadow = true; m.castShadow = false; group.add(m);
}
// 道より手前に立つ物は、道を隠さない高さまでにする
function room(x, z, r) {
  let lim = 99;
  for (const p of path()) {
    const along = (x - p.x + z - p.z) * 0.707, across = Math.abs(x - p.x - z + p.z) * 0.707, d = Math.hypot(x - p.x, z - p.z);
    if (d < r + 1.8) lim = Math.min(lim, p.y - 1);
    else if (along > 0 && across < r + 1.5 && along < 22) lim = Math.min(lim, p.y - 0.5 + Math.max(0, along - r) * 0.34);
  }
  return lim;
}
// 雪の峰。尾根と谷、岩と雪の境、ふもとの森、かすみ
function peak(h, x, base, z, top, r, col = '#2c4a66', seed = 1) {
  top = Math.min(top, room(x, z, r * 0.8)); if (top - base < 2) return;
  const NA = 44, NH = 14, rr = rng(seed), H = top - base, off = rr() * 9, off2 = rr() * 9;
  const pos = [], col3 = [], uv = [], idx = [], rock = new THREE.Color(col), t = new THREE.Color();
  const C = (s) => new THREE.Color(s), snow = C('#f4eee2'), shade = C('#8ea4cc'), dark = C('#141018'), warm = C('#8a6a5a'), wood = C('#173c30'), mist = C('#5a5c8a');
  // 尾根の鋭い所が 1、谷の底が 0
  const ridge = (an, k) => { const w = an + Math.sin(k * 5 + off2 + an * 2) * 0.16 * (1 - k); return (1 - Math.abs(Math.sin(w * 2.5 + off))) * 0.7 + (1 - Math.abs(Math.sin(w * 5.5 + off2))) * 0.3; };
  // 肩を一つ張り出させ、頂を片側へ寄せて、一つずつ違う形にする
  const sh = rr() * TAU, lean = () => [Math.cos(sh + 2) * r * 0.22, Math.sin(sh + 2) * r * 0.22], [lx, lz] = lean();
  const radius = (an, k) => r * Math.pow(1 - k, 1.18) * (0.7 + ridge(an, k) * 0.5 + Math.pow(Math.max(0, Math.cos(an - sh)), 4) * 1.5 * k * (1 - smooth(0.45, 0.75, k))) + 0.05;
  for (let j = 0; j <= NH; j++) for (let i = 0; i <= NA; i++) {
    const k = j / NH, an = i / NA * TAU, q = radius(an, k), rd = ridge(an, k), lump = Math.sin(an * 13 + k * 21 + off) * 0.5 + Math.sin(an * 29 - k * 33) * 0.5;
    pos.push(x + lx * k + Math.cos(an) * q, base + H * (k + (j > 0 && j < NH ? lump * 0.014 : 0)), z + lz * k + Math.sin(an) * q); uv.push(i / NA * 7, k * 3);
    // 雪は谷に沿って下へのび、尾根では岩が出る
    const line = 0.6 - (1 - rd) * 0.11 + lump * 0.05 + Math.sin(an * 3 + off) * 0.08 + Math.sin(an * 7 + k * 9 + off2) * 0.05, sun = Math.cos(an - 1.9);
    t.copy(rock).lerp(dark, clamp((0.62 - rd) * 1.3, 0, 0.75)); if (sun > 0) t.lerp(warm, sun * rd * 0.5);
    if (Math.sin(k * 34 + Math.sin(an * 4) * 3) > 0.55) t.lerp(dark, 0.4);
    // 雪の中にも岩が顔を出し、下には残り雪が点々と残る
    const crag = Math.sin(an * 5 + k * 17 + off) * Math.sin(k * 29 - an * 3 + off2), s = k > line ? 1 - smooth(0.35, 0.6, crag) * (1 - smooth(0.82, 0.92, k)) * 0.85 : k > line - 0.14 && crag < -0.6 ? 0.8 : 0;
    t.lerp(rd < 0.45 || sun < -0.2 ? shade : snow, s);
    const forest = 1 - smooth(0.2, 0.34, k + lump * 0.07); t.lerp(wood, forest * 0.92);
    t.lerp(mist, (1 - smooth(0, 0.3, k)) * 0.55);
    col3.push(t.r, t.g, t.b);
  }
  for (let j = 0; j < NH; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const k = h.of(paintMat('rock', { bumpScale: 3 }), false); k.list.push(g.toNonIndexed());
  // ふもとの森。こちら側の斜面だけ
  for (let i = 0; i < (samples?.length ? 56 : 34); i++) {
    const an = -0.6 + rr() * 2.8, up = rr() * rr() * 0.34, q = radius(an, up) - 0.05, s = 0.24 + rr() * 0.2;
    k.add(G.fir, ['#1c4a38', '#28584a', '#143428', '#3a5a40'][i % 4], [x + Math.cos(an) * q, base + H * up + s, z + Math.sin(an) * q], { s: [s * 0.55, s * 2, s * 0.55] });
  }
}
// 窓。石の枠の奥に暗がり。+x か +z の壁につける
function windowAt(h, x, y, z, face, w, H, pane = '#0c0705') {
  const at = (side, up, out) => (face === 'x' ? [x + out, y + up, z + side] : [x + side, y + up, z + out]), sz = (a, b, c) => (face === 'x' ? [c, b, a] : [a, b, c]);
  h.add(G.box, pane, at(0, 0, 0.012), { s: sz(w, H, 0.02) }).add(G.box, '#3a2416', at(0, 0, 0.03), { s: sz(0.04, H, 0.02) });
  for (const k of [-1, 1]) h.add(G.box, '#b89c74', at(k * (w / 2 + 0.045), 0, 0.06), { s: sz(0.09, H + 0.04, 0.14) });
  h.add(G.box, '#d8c4a0', at(0, H / 2 + 0.075, 0.08), { s: sz(w + 0.3, 0.13, 0.19) }).add(G.box, '#e4d4b4', at(0, -H / 2 - 0.06, 0.11), { s: sz(w + 0.26, 0.1, 0.25) });
}
// 石の塔。上に向かって細く、窓と石の帯
function tower(h, x, y, z, H, s = 1) {
  H = Math.min(H, room(x, z, s * 1.4) - y); if (H < 2.5) return;
  const g = new THREE.CylinderGeometry(0.72, 1, 1, 4, 1);
  h.of(wallMat()).add(g, '#f0dcb4', [x, y + H / 2, z], { s: [s, H, s], r: [0, Math.PI / 4, 0], to: '#9a7c5c', ink: 0.05, uv: 2.6 });
  h.add(G.pyr, '#34282a', [x, y + H + 0.55 * s, z], { s: [1.12 * s, 1.1 * s, 1.12 * s], r: [0, Math.PI / 4, 0], ink: 0.07 });
  for (let k = 0; k < 4; k++) h.add(G.pyr, k % 2 ? '#4a3432' : '#5a4038', [x, y + H + (0.14 + k * 0.23) * s, z], { s: [(1.2 - k * 0.24) * s, 0.2 * s, (1.2 - k * 0.24) * s], r: [0, Math.PI / 4, 0] });
  h.add(G.box, '#6a4830', [x, y + H - 0.1, z], { s: [1.2 * s, 0.22, 1.2 * s] });
  for (const k of [0.28, 0.62]) h.add(G.box, '#a88c64', [x, y + H * k, z], { s: [(1.07 - k * 0.4) * s * 1.4, 0.12, (1.07 - k * 0.4) * s * 1.4] });
  for (const k of [0.45, 0.76]) { const q = 0.707 * s * (1 - 0.28 * k); windowAt(h, x + q, y + H * k, z, 'x', 0.22 * s, 0.4); windowAt(h, x, y + H * k, z + q, 'z', 0.22 * s, 0.4); }
}
// 瓦を段に重ねた四角屋根。灯りの当たる側は暖かい色
function tiles(h, x, y, z, a, b, rh, col, seed) {
  const r = rng(seed), pos = [], cs = [], base = new THREE.Color(col), t = new THREE.Color(), warm = new THREE.Color('#ffb060');
  const F = [[1, 0, 0.2], [0, 1, 0.12], [-1, 0, -0.12], [0, -1, -0.16]];
  for (const [nx, nz, lit] of F) {
    const out = nx ? a : b, half = nx ? b : a, R = 6;
    const P = (s, k, lift) => { const o = out * (1 - k) + lift, e = half * (1 - k) * s; return [x + nx * o - nz * e, y + rh * k + lift * 0.5, z + nz * o + nx * e]; };
    for (let i = 0; i < R; i++) {
      const k0 = i / R, k1 = Math.min(1, (i + 1.3) / R), n = Math.max(1, Math.round(half * 2 * (1 - k0) / 0.46));
      for (let j = 0; j < n; j++) {
        const s0 = -1 + 2 * j / n, s1 = -1 + 2 * (j + 0.94) / n, mid = (s0 + s1) / 2;
        const A = P(s0, k0 + 0.02, 0.15), M = P(mid, k0 - 0.04, 0.16), B = P(s1, k0 + 0.02, 0.15), C = P(s1, k1, 0.01), D = P(s0, k1, 0.01), A2 = P(s0, k0 + 0.02, 0.02), M2 = P(mid, k0 - 0.035, 0.03), B2 = P(s1, k0 + 0.02, 0.02);
        t.copy(base).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.17 + 0.05 + (i % 2) * 0.07);
        if (lit > 0) t.lerp(warm, lit * (1 - k0 * 0.6)); else t.multiplyScalar(1 + lit * 2);
        const push = (tri, q) => { for (const v of tri) { pos.push(...v); cs.push(t.r * q, t.g * q, t.b * q); } };
        push([A, M, D], 1); push([M, C, D], 1); push([M, B, C], 1);
        push([A2, M2, A], 0.3); push([M2, M, A], 0.3); push([M2, B2, M], 0.3); push([B2, B, M], 0.3);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); worldUV(g, 3); h.of(paintMat('plain')).list.push(g);
  const apex = [x, y + rh + 0.02, z];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) h.add(horn([[x + sx * a * 1.04, y + 0.05, z + sz * b * 1.04], apex], 0.075, 0.055, 2), shadeHex(col, -0.12), [0, 0, 0]);
  h.add(G.ball, '#c89048', [x, y + rh + 0.12, z], { s: [0.12, 0.2, 0.12] });
}
const shadeHex = (c, l) => '#' + new THREE.Color(c).offsetHSL(0, 0, l).getHexString();
// 石の家。草の屋根は丸くこんもり
function hut(h, x, y, z, w, H, d, o = {}) {
  h.of(wallMat()).add(G.box, o.wall || '#ecd6aa', [x, y + H / 2, z], { s: [w, H, d], to: o.to || '#8a6e52', uv: 2.6 });
  h.add(G.box, '#77695a', [x, y + 0.14, z], { s: [w + 0.14, 0.3, d + 0.14] });
  if (o.gable) {
    h.add(G.box, '#170e0c', [x, y + H - 0.12, z], { s: [w + 0.05, 0.26, d + 0.05] });
    h.add(G.box, '#6a3c20', [x, y + H + 0.02, z], { s: [w * 1.3, 0.1, d * 1.3] });
    tiles(h, x, y + H + 0.04, z, w * 0.66, d * 0.66, o.rh, o.roof, Math.floor(x * 7 + z));
  } else {
    const rh = o.rh ?? H * 0.42, roof = o.roof || '#5a7a3a', r = rng(Math.floor(x * 13 + z * 5) + 900);
    h.add(G.box, '#5a3c26', [x, y + H - 0.02, z], { s: [w * 1.1, 0.16, d * 1.1] });
    h.add(G.dome, roof, [x, y + H + 0.04, z], { s: [w * 0.7, rh, d * 0.7], to: shadeHex(roof, -0.08) });
    // 軒から垂れる草と、屋根に立つ草の束
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; h.of(paintMat('plain', { roughness: 0.8 }), false).add(G.leafy, shadeHex(roof, -0.05 + r() * 0.08), [x + Math.cos(a) * w * 0.64, y + H + 0.06 - r() * 0.07, z + Math.sin(a) * d * 0.64], { s: [0.22, 0.13 + r() * 0.08, 0.22] }); }
    for (let i = 0; i < 40; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.93, s = 0.19 + r() * 0.14; h.of(paintMat('plain'), false).add(G.tuft, shadeHex(roof, r() * 0.22 - 0.02), [x + Math.cos(a) * q * w * 0.7, y + H + 0.02 + Math.sqrt(1 - q * q) * rh, z + Math.sin(a) * q * d * 0.7], { s, r: [0, a, 0] }); if (i % 9 === 0) h.add(G.bead, i % 2 ? '#f8ecc0' : '#e86048', [x + Math.cos(a) * q * w * 0.66, y + H + 0.16 + Math.sqrt(1 - q * q) * rh, z + Math.sin(a) * q * d * 0.66], { s: 0.07 }); }
  }
  for (const k of [-0.27, 0.27]) windowAt(h, x + w / 2, y + H * 0.54, z + k * d, 'x', d * 0.17, H * 0.26, o.win);
  // 戸。板を並べ、まわりを石で囲う
  const fz = z + d / 2;
  h.add(G.box, '#120a06', [x, y + H * 0.32, fz + 0.012], { s: [w * 0.27, H * 0.63, 0.02] });
  for (const k of [-1, 0, 1]) h.add(G.box, k ? '#5a3018' : '#6a3a1e', [x + k * w * 0.072, y + H * 0.3, fz + 0.035], { s: [w * 0.065, H * 0.55, 0.03] });
  h.add(G.bead, '#e8b450', [x + w * 0.07, y + H * 0.3, fz + 0.07], { s: 0.045 });
  for (const k of [-1, 1]) h.add(G.box, '#b89c74', [x + k * w * 0.165, y + H * 0.32, fz + 0.06], { s: [w * 0.07, H * 0.66, 0.14] });
  h.add(G.box, '#d8c4a0', [x, y + H * 0.67, fz + 0.08], { s: [w * 0.45, 0.14, 0.2] });
}
// 低い木。曲がった幹に葉の房を重ねる
function tree(h, x, z, s, col = '#24604a', fruit) {
  const q = ground(x, z); if (room(x, z, s) < q.h + 2.6 * s) return;
  const r = rng(Math.floor(x * 31 + z * 17) + 5000), y = q.h, lean = (r() - 0.5) * 0.3 * s;
  h.add(horn([[x, y - 0.1, z], [x + lean, y + 0.6 * s, z - lean * 0.5], [x + lean * 0.3, y + 1.4 * s, z]], 0.22 * s, 0.11 * s, 6), '#5a3620', [0, 0, 0]);
  for (const a of [0.3, 2.4, 4.4]) h.add(horn([[x + Math.cos(a) * 0.42 * s, y - 0.03, z + Math.sin(a) * 0.42 * s], [x, y + 0.35 * s, z]], 0.04 * s, 0.11 * s, 3), '#4a2a18', [0, 0, 0]);
  const clumps = [[0, 1.95, 0, 0.66], [0.52, 1.6, 0.14, 0.48], [-0.48, 1.55, -0.1, 0.5], [0.04, 1.48, 0.48, 0.46], [-0.1, 2.38, -0.04, 0.4]];
  for (const [a, b, c, k] of clumps) {
    (a ? h.of(paintMat('plain'), false) : h).add(a ? G.twig : G.leafy, shadeHex(col, (r() - 0.4) * 0.09), [x + a * s, y + b * s, z + c * s], { s: k * s * 0.92, ink: a ? 0 : 0.03, to: '#0c241c', r: [0, r() * 6, 0] });
    for (let i = 0; i < 12; i++) { const u = r() * TAU, v = r(), qq = Math.sqrt(1 - v * v), nx = Math.cos(u) * qq, nz = Math.sin(u) * qq; h.of(paintMat('plain'), false).add(G.leaf, shadeHex(col, -0.01 + v * 0.09 + r() * 0.05), [x + (a + nx * k * 1.06) * s, y + (b + v * k) * s, z + (c + nz * k * 1.06) * s], { s: 0.17 * s, q: lie(nx, v + 0.25, nz, r() * 6) }); }
  }
  if (fruit) for (let i = 0; i < 8; i++) h.add(G.bead, fruit, [x + Math.cos(i * 2.4) * 0.66 * s + 0.3 * s, y + (1.45 + (i % 4) * 0.27) * s, z + Math.sin(i * 2.4) * 0.66 * s + 0.3 * s], { s: 0.13 * s });
}
// ふちが筆でかすれる丸。煙と灯りのにじみに使う
function puffTex(seed, glow) {
  return canvasTex(256, (g) => {
    const r = rng(seed); g.clearRect(0, 0, 256, 256);
    const core = g.createRadialGradient(128, 128, 0, 128, 128, 120); core.addColorStop(0, `rgba(255,255,255,${glow ? 0.9 : 0.6})`); core.addColorStop(glow ? 0.35 : 0.55, `rgba(255,255,255,${glow ? 0.3 : 0.4})`); core.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = core; g.fillRect(0, 0, 256, 256);
    if (glow) return;
    g.lineCap = 'round';
    for (let i = 0; i < 110; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 82, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q, v = 190 + r() * 65 | 0; g.strokeStyle = `rgba(${v},${v},${v},${0.14 + r() * 0.2})`; g.lineWidth = 5 + r() * 12; g.beginPath(); g.arc(x, y + 20, 14 + r() * 22, a, a + 1 + r() * 1.6); g.stroke(); }
  }, false);
}
const sprite = (map, color, o = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, ...o })); s.userData.fx = true; return s; };

// 石を平らに積んだ垣。段ごとに継ぎ目をずらす
function drystone(h, ax, az, bx, bz, seed) {
  const r = rng(seed), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, yaw = Math.atan2(dx, dz) - Math.PI / 2, k = h.of(paintMat('grass', { bumpScale: 2.5 }));
  for (let row = 0; row < 3; row++) for (let d = row % 2 * 0.28; d < len - 0.2;) {
    const w = 0.34 + r() * 0.34, x = ax + dx * (d + w / 2), z = az + dz * (d + w / 2), q = ground(x, z); d += w;
    if (q.d < 2.4) continue;
    (row === 2 ? h : k).add(G.slab, ['#d8ccac', '#a89c84', '#c4b090', '#948c80', '#b8a488'][Math.floor(r() * 5)], [x + (r() - 0.5) * 0.08, q.h + 0.11 + row * 0.2, z + (r() - 0.5) * 0.08], { s: [w * 0.55, 0.115 + r() * 0.03, 0.27 + r() * 0.07 - row * 0.03], r: [(r() - 0.5) * 0.12, yaw + (r() - 0.5) * 0.18, (r() - 0.5) * 0.1], ink: row === 2 ? 0.022 : 0 });
  }
}
// 干し草の山。束を下へなでつけ、竿を立てる
function haycock(h, x, y, z, seed) {
  const r = rng(seed);
  h.add(G.hay, '#d8a840', [x, y, z], { s: [0.9, 1.9, 0.9], ink: 0.045, to: '#8a641c' }).add(G.tube, '#5a3218', [x, y + 2.05, z], { s: [0.05, 0.6, 0.05] });
  const k = h.of(paintMat('plain'), false);
  for (let i = 0; i < 150; i++) { const a = r() * TAU, u = r() * 0.9, rad = (u < 0.2 ? 0.86 + u * 0.6 : u < 0.5 ? 0.98 - (u - 0.2) * 0.4 : 0.86 - (u - 0.5) * 1.5) * 0.9 + 0.03, nx = Math.cos(a), nz = Math.sin(a); k.add(G.leaf, ['#f0cc60', '#c89830', '#e4b848', '#a87c28'][i % 4], [x + nx * rad, y + u * 1.9, z + nz * rad], { s: [0.07, 0.1, 0.3], q: lie(nx, 0.45, nz, 0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(nx, nz) + (r() - 0.5) * 0.7, 0))) }); }
}
// 屋上の庭や中庭のふちから垂れる草
function fringe(h, x0, z0, w, d, y, col, seed) {
  const r = rng(seed), k = h.of(paintMat('plain'), false);
  const edge = (ax, az, bx, bz, ox, oz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.3); for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t + ox * (0.12 + r() * 0.08), z = az + (bz - az) * t + oz * (0.12 + r() * 0.08); if (path().some((p) => Math.abs(p.y - y) < 0.7 && Math.hypot(p.x - x, p.z - z) < 1.6 && p.name !== 'rump')) continue; k.add(G.sprig, shadeHex(col, r() * 0.14 - 0.08), [x, y - 0.12 - r() * 0.14, z], { s: [0.2 + r() * 0.1, 0.13 + r() * 0.16, 0.2 + r() * 0.1] }); k.add(G.tuft, shadeHex(col, r() * 0.2), [x, y - 0.1, z], { s: 0.22 + r() * 0.14, r: [oz * 0.9, r() * 6, -ox * 0.9] }); } };
  edge(x0 + w, z0, x0 + w, z0 + d, 1, 0); edge(x0, z0 + d, x0 + w, z0 + d, 0, 1);
}

// ---- 6 つの場所 ----
function village(h, group, anim) {
  hut(h, 13, 9.5, 14.5, 5.6, 3.05, 4.5, { rh: 0.1 }); hut(h, 20, 8.6, 16, 3.7, 3.15, 3.7, { rh: 0.1 });
  tower(h, 4.5, 11.6, -3.5, 7.5, 1.15); tower(h, 14.5, 10.8, -1, 6, 1); tower(h, -5, 11, 6.5, 6.5, 1);
  for (const [x, z, w] of [[1, -2.5, 2.8], [9, -2, 2.4], [18, 4, 2.6], [19, 9, 2.2], [-3, 12, 2.4]]) { const q = ground(x, z); hut(h, x, q.h - 0.1, z, w, 1.9, w * 0.9, { roof: '#6a8a42' }); }
  person(h, 6.5, ground(6.5, -0.8).h + 0.1, -0.8, { coat: '#8a2a24', hat: 'scarf', face: 3, apron: '#e8ddc4', s: 0.9, hands: [[-0.5, 1.5, 0.3], [0.5, 0.8, 0.3]] });
  jug(h, 6, ground(6, -0.4).h + 1.4, -0.4, 0.8);
  person(h, 15.2, ground(15.2, 6.5).h, 6.5, { coat: '#1c3a50', face: 1, s: 0.95 });
  // 屋根の上の鶏
  h.add(G.ball, '#f2ecdc', [11, 13.4, 12.8], { s: [0.3, 0.28, 0.4], ink: 0.04 }).add(G.ball, '#f2ecdc', [11.15, 13.74, 13.05], { s: 0.17, ink: 0.03 }).add(G.bead, '#c82418', [11.15, 13.93, 13.05], { s: [0.05, 0.1, 0.12] }).add(G.cone, '#e8a020', [11.3, 13.72, 13.2], { s: [0.07, 0.2, 0.07], r: [1.57, 0.7, 0] }).add(G.cone, '#c8581c', [10.82, 13.62, 12.45], { s: [0.16, 0.6, 0.16], r: [-0.8, 0.7, 0] });
  for (const [x, z, s] of [[-4, 2, 1], [8, 10, 0.7], [5, 7.5, 0.6], [21, 4, 1.1]]) tree(h, x, z, s);
  fringe(h, 10, 12, 6, 5, 13, '#7c9438', 81); fringe(h, 18, 14, 4, 4, 12.2, '#7c9438', 82);
  for (const [x, z, t, r, sd] of [[-8, -14, 17, 8, 2], [3, -17, 19, 9, 3], [15, -13, 15.5, 7, 4], [-17, -4, 17.5, 8, 5], [-18, 10, 15, 6.5, 6], [24, -9, 14, 6, 7], [-20, -18, 21, 10, 8], [10, -24, 18, 10, 9]]) peak(h, x, 7, z, t, r, sd % 2 ? '#2a4870' : '#3c3a62', sd);
  for (const [x, z, w] of [[-3.5, 6, 2.6], [6, 14, 2.8], [-1, 18, 2.4], [12.5, 2, 2.2]]) { const q = ground(x, z); if (room(x, z, w * 0.7) > q.h + 2.4) hut(h, x, q.h - 0.15, z, w, 1.8, w * 0.9, { roof: '#7a9848', wall: '#ecd8ac' }); }
  const r = rng(71);
  for (let i = 0; i < 300; i++) { // 石垣と残り雪
    const x = -10 + r() * 34, z = -8 + r() * 30, q = ground(x, z); if (q.d < 2.2 || q.name !== 'lane') continue;
    if (i % 12 === 0) for (let k = 0; k < 3; k++) h.add(G.rock, '#d8dce4', [x + k * 0.32 - 0.3, q.h - 0.02, z + (r() - 0.5) * 0.5], { s: [0.5 - k * 0.09, 0.1, 0.3 + r() * 0.14], r: [0, r() * 3, 0], to: '#8898b8' });
    else if (i % 4 === 1) { h.of(paintMat('plain'), false).add(G.tuft, '#8aa04a', [x, q.h - 0.02, z], { s: 0.5, r: [0, i, 0] }); for (let k = 0; k < 4; k++) h.add(G.bead, k % 2 ? '#f4c840' : '#fbf7ea', [x + Math.cos(k * 1.9) * 0.2, q.h + 0.28 + (k % 3) * 0.05, z + Math.sin(k * 1.9) * 0.2], { s: [0.07, 0.05, 0.07] }); }
  }
  drystone(h, -4, 4, 4, 12, 1); drystone(h, 9, 4, 15, 1, 2); drystone(h, 4, 16, 10, 19, 3);
  for (const [x, z] of [[2.5, 9], [16, 9]]) { const q = ground(x, z); if (q.d > 2) haycock(h, x, q.h - 0.05, z, x * 10); }
  // 煙。ふちのかすれる筆の丸を重ねる
  const tex = [puffTex(3), puffTex(9), puffTex(15)], puffs = Array.from({ length: 14 }, (_, i) => { const s = sprite(tex[i % 3], '#cbbfc4'); group.add(s); return s; });
  anim.push((t) => { puffs.forEach((s, i) => { const k = (t * 0.1 + i / 14) % 1; s.position.set(9 + k * k * 2.6 + Math.sin(k * 9 + i) * 0.22, 12.5 + k * 4.6, -2 - k * 1.2); s.scale.setScalar(0.6 + k * 2.2); s.material.rotation = i * 2.1 + t * 0.15 * (i % 2 ? 1 : -1); s.material.opacity = Math.min(1, k * 8) * (1 - k) * 0.7; }); });
}

// 白い牛。道は背の敷き布と右の角
function cow(h) {
  const top = [[21.6, 11.95, 16], [24.2, 11.75, 16.2], [27, 11.55, 16], [30, 11.45, 16.2], [33, 11.2, 16.4], [34.8, 10.7, 17]];
  const c = new THREE.CatmullRomCurve3(top.map((p) => V3(...p))), N = 40, M = 28, pos = [], uv = [], col = [], idx = [], a = new THREE.Color('#fbf5e6'), low = new THREE.Color('#b8a488'), t = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = c.getPointAt(u), k = Math.pow(Math.sin(Math.PI * (0.06 + u * 0.9)), 0.35), hw = 2.7 * k, H = 4.5 * k;
    for (let j = 0; j <= M; j++) {
      const an = j / M * TAU, cs = Math.cos(an), sn = Math.sin(an), y = sn > 0 ? Math.pow(sn, 0.55) : -Math.pow(-sn, 0.8);
      pos.push(p.x, p.y - 0.12 - H / 2 + y * H / 2, p.z + Math.sign(cs) * Math.pow(Math.abs(cs), 0.8) * hw); uv.push(u * 3, j / M * 2);
      t.copy(low).lerp(a, smooth(-0.9, 0.3, y)); col.push(t.r, t.g, t.b);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  h.add(g, '#fbf5e6', [0, 0, 0], { to: '#c0ac90', ink: 0.09 });
  for (const [x, z] of [[22.4, 16], [34.2, 16.4]]) h.add(G.ball, '#f4ecda', [x, 9, z], { s: [1.3, 1.9, 2.2], ink: 0.09 });
  // たたんだ脚とひづめ
  for (const [x, z] of [[24, 18.9], [31, 19.1]]) { h.add(horn([[x - 1.2, 8.6, z - 0.6], [x + 0.6, 7.6, z + 0.5], [x + 2.4, 7.5, z + 0.3]], 0.75, 0.42), '#efe6d2', [0, 0, 0], { ink: 0.08 }); h.add(G.ball, '#2a1c14', [x + 2.6, 7.5, z + 0.3], { s: [0.45, 0.4, 0.45] }); }
  h.add(horn([[22, 10.4, 15], [19.8, 9, 15.4], [20.3, 7.4, 18.4]], 0.3, 0.12), '#efe6d2', [0, 0, 0], { ink: 0.06 }).add(G.ball, '#3a2418', [20.5, 7.4, 18.8], { s: [0.5, 0.35, 0.6] });
  // 茶の模様
  for (const [x, y, z, sx, sy] of [[25.5, 9.6, 18.7, 1.5, 1.1], [30.5, 8.8, 18.75, 0.9, 0.8]]) h.add(G.ball, '#8a4a26', [x, y, z], { s: [sx, sy, 0.18] });
  // 首と頭。頭は少しこちらへ向く
  h.add(horn([[33, 8.8, 16.4], [34, 9.7, 17.8], [34.3, 10, 19.4]], 2.1, 1.35), '#f6efe0', [0, 0, 0], { ink: 0.09 });
  const yaw = 0.62, fx = Math.sin(yaw), fz = Math.cos(yaw), at = (side, up, front) => [34.3 + fz * side + fx * front, 10 + up, 20.1 - fx * side + fz * front];
  h.add(G.ball, '#fdf8ea', at(0, 0, 0), { s: [1.6, 1.75, 1.45], r: [0, yaw, 0], ink: 0.09 });
  h.add(G.ball, '#e8b8a0', at(0, -1.15, 0.95), { s: [1.05, 0.72, 0.82], r: [0, yaw, 0], ink: 0.08 });
  for (const s of [-1, 1]) {
    h.add(G.ball, '#3a1810', at(s * 0.4, -1.12, 1.74), { s: [0.16, 0.2, 0.08], r: [0, yaw, s * 0.4] });
    h.add(G.ball, '#f6efe0', at(s * 1.95, 0.35, -0.3), { s: [0.85, 0.36, 0.3], r: [0, yaw, -s * 0.35], ink: 0.07 }).add(G.ball, '#d88878', at(s * 2.05, 0.36, -0.05), { s: [0.5, 0.18, 0.1], r: [0, yaw, -s * 0.35] });
    // 人のような静かな目。白目、茶のひとみ、重いまぶた
    h.add(G.ball, '#140a06', at(s * 0.68, 0.18, 1.2), { s: [0.56, 0.38, 0.22], r: [0, yaw + s * 0.3, 0] }).add(G.ball, '#fffaf0', at(s * 0.68, 0.17, 1.33), { s: [0.47, 0.29, 0.16], r: [0, yaw + s * 0.3, 0] });
    h.add(G.ball, '#4a220e', at(s * 0.66, 0.16, 1.45), { s: [0.23, 0.25, 0.08], r: [0, yaw + s * 0.3, 0] }).add(G.ball, '#0a0402', at(s * 0.66, 0.16, 1.51), { s: [0.12, 0.14, 0.05], r: [0, yaw + s * 0.3, 0] }).add(G.bead, '#fff', at(s * 0.66 - 0.09, 0.26, 1.56), { s: 0.05 });
    h.add(horn([at(s * 1.15, 0.24, 1.2), at(s * 0.68, 0.52, 1.5), at(s * 0.22, 0.28, 1.4)], 0.07, 0.07, 12), '#1a0e08', [0, 0, 0]);
    h.add(horn([at(s * 1.2, 0.62, 1.05), at(s * 0.7, 0.9, 1.35), at(s * 0.2, 0.68, 1.3)], 0.09, 0.04, 12), '#8a6a50', [0, 0, 0]);
  }
  h.add(horn([at(-0.3, -1.6, 1.55), at(0, -1.67, 1.7), at(0.3, -1.6, 1.55)], 0.05, 0.05, 8), '#6a2418', [0, 0, 0]);
  h.add(G.ball, '#c88a4a', at(0, 1.45, 0.5), { s: [0.75, 0.3, 0.5], r: [0, yaw, 0] });
  // 左の角(飾り)と右の角の付け根
  h.add(horn([at(-0.8, 1.3, 0), at(-2.2, 2.2, 0), at(-2.6, 3.5, 0.2), at(-1.9, 4.3, 0.5)], 0.45, 0.06), '#ecd9a8', [0, 0, 0], { ink: 0.08 });
  h.add(horn([at(0.7, 1.2, -0.3), [35.4, 10.5, 18], [35.6, 10.9, 17.4]], 0.6, 0.55), '#ecd9a8', [0, 0, 0], { ink: 0.08 });
  h.add(horn([[35.3, 10.85, 17], [37.4, 10.5, 18.8], [38.2, 9.95, 21.6], [37.2, 9.35, 24.4], [35.2, 8.7, 26.6]], 0.5, 0.2), '#e0c48a', [0, 0, 0], { ink: 0.07 });
  // 赤い首ひもと鈴
  h.add(G.ball, '#e0a424', at(0.2, -2.2, 0.3), { s: 0.42, ink: 0.06 });
}

function pasture(h) {
  cow(h);
  for (const [x, z, y, s] of [[26, 8, 0, 0.9], [29.5, 6.5, 0.6, 1], [33, 10, -0.4, 0.8], [39, 14, 1.2, 1.1], [24, 24, 0.9, 1.1], [27, 27, 0.2, 0.9], [23, 30, 1.4, 1], [41, 27, -1.6, 1]]) sheep(h, x, ground(x, z).h, z, y, s);
  person(h, 29, ground(29, 24.5).h, 24.5, { coat: '#1c3a50', face: 1, hands: [[-0.62, 0.9, 0.3], [0.7, 1.45, 0.4]] });
  const g = ground(29.8, 24.4).h; h.add(G.tube, '#6a4020', [29.8, g + 1.2, 24.2], { s: [0.07, 2.4, 0.07] });
  const r = rng(12);
  const grass = h.of(paintMat('plain'), false);
  for (let i = 0; i < 420; i++) { const x = 20 + r() * 26, z = 4 + r() * 30, q = ground(x, z); if (q.d < 2.4) continue; grass.add(G.tuft, ['#3e8a54', '#6a9a44', '#8ab050', '#2e7050'][i % 4], [x, q.h - 0.03, z], { s: 0.34 + r() * 0.3, r: [0, i, 0] }); if (i % 3 === 0) h.add(G.bead, ['#f6e8b0', '#e8583a', '#fbf7ea'][i % 9 / 3], [x + 0.1, q.h + 0.24, z + 0.1], { s: [0.11, 0.08, 0.11] }); }
  fringe(h, 31, 26, 7, 8, 9, '#4a8a44', 83);
  for (const [x, z, t, rr, sd] of [[17, -2, 15, 6, 11], [33, -4, 17, 8, 12], [46, 4, 15, 7, 13], [8, 24, 14.5, 6, 14], [13, 34, 13.5, 6, 15], [52, 12, 14, 7, 16]]) peak(h, x, 4, z, t, rr, '#1c5450', sd);
}

function valley(h, group, anim) {
  // 川
  const c = new THREE.CatmullRomCurve3(RIVER.map(([x, z]) => V3(x, WATER, z))), N = 60, pos = [], uv = [], idx = [], col = [], t = new THREE.Color();
  for (let i = 0; i <= N; i++) { const u = i / N, p = c.getPointAt(u), d = c.getTangentAt(u); for (let j = 0; j <= 4; j++) { const s = (j / 4 - 0.5) * 4.6; pos.push(p.x - d.z * s, WATER, p.z + d.x * s); uv.push(j / 2, u * 9); t.set(j % 4 === 0 ? '#8ad8c8' : '#1c6a78'); col.push(t.r, t.g, t.b); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const k = i * 5 + j; idx.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const water = brush(31, 'water'), wm = new THREE.MeshStandardMaterial({ vertexColors: true, map: water, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide }); const m = new THREE.Mesh(g, wm); m.receiveShadow = true; group.add(m);
  anim.push((tt) => { water.offset.set(Math.sin(tt * 0.4) * 0.05, -tt * 0.12 % 1); });
  const r = rng(8);
  for (let i = 0; i < 80; i++) {
    const u = r(), p = c.getPointAt(u), d = c.getTangentAt(u), s = (r() < 0.5 ? -1 : 1) * (1.9 + r() * 1.6), x = p.x - d.z * s, z = p.z + d.x * s, q = ground(x, z), k = 0.25 + r() * r() * 0.8;
    if (room(x, z, k) < q.h + k) continue;
    (k > 0.4 ? h.of(paintMat('rock', { bumpScale: 3.5, roughness: 0.75 }), false) : h).add(k > 0.7 ? G.boulder : k > 0.4 ? G.rock : G.bead, ['#d8cdb0', '#a89878', '#8a9aa0', '#c8a870'][i % 4], [x, q.h + k * 0.2, z], { s: [k, k * 0.62, k * 0.85], r: [(r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4], ink: k > 0.5 ? 0.045 : 0, to: '#6a5c4c' }); if (i % 2) h.of(paintMat('plain'), false).add(G.tuft, '#5a8a48', [x + k, q.h - 0.04, z - k * 0.4], { s: 0.4 + k * 0.3, r: [0, i, 0] });
  }
  // 丸石の道の下の大きな石
  for (const [x, y, z] of [[34, 7.5, 34.8], [33.6, 7, 37.6], [35.6, 6.5, 40]]) h.of(paintMat('rock', { bumpScale: 3.5 })).add(G.boulder, '#c8b890', [x, y, z], { s: [1.7, 1.5, 1.6], r: [0, x * 3, 0], ink: 0.06, to: '#5a5040', uv: 3 });
  // 吊り橋の柱と綱と板
  for (const x of [38.4, 47.6]) for (const s of [-1, 1]) { h.add(G.tube, '#6a3c1c', [x, 8, 41.4 + s * 1.65], { s: [0.2, 3.4, 0.2], ink: 0.05 }).add(G.bead, '#c82c20', [x, 9.8, 41.4 + s * 1.65], { s: 0.25 }); }
  for (const s of [-1, 1]) { const z = 41.3 + s * 1.55; h.add(horn([[38.4, 9.6, z], [43, 8.2, z], [47.6, 9.5, z + 0.3]], 0.08, 0.08), '#d8b060', [0, 0, 0]); for (let x = 39.5; x < 47; x += 1.1) { const y = 8.2 + 1.35 * ((x - 43) / 4.6) ** 2; h.add(G.tube, '#c8a050', [x, (y + 7.3) / 2, z], { s: [0.035, y - 7.3, 0.035] }); } }
  // 漁をする人。岸の石に立って網を打つ
  h.of(paintMat('rock', { bumpScale: 3.5 })).add(G.boulder, '#c0ac84', [39.6, 6.3, 35.4], { s: [1.3, 0.7, 1.1], ink: 0.07 });
  person(h, 39.6, 6.9, 35.4, { coat: '#b8682c', face: 1, yaw: -0.3, s: 1.05, hands: [[-0.3, 1.7, 0.7], [0.4, 1.5, 0.8]] });
  h.add(horn([[39.6, 8.5, 36.1], [39.2, 10.2, 37.6], [38.6, 10.4, 38.6]], 0.06, 0.02), '#4a2c14', [0, 0, 0]).add(G.tube, '#e8e0d0', [38.6, 8.5, 38.6], { s: [0.012, 3.9, 0.012] });
  h.add(G.tube, '#a8742c', [41, 6.7, 34.4], { s: [0.45, 0.6, 0.45], ink: 0.05 });
  const fish = new THREE.Group(), fm = new THREE.MeshStandardMaterial({ color: '#c8d8e0', metalness: 0.6, roughness: 0.3 }), f1 = new THREE.Mesh(G.ball, fm), f2 = new THREE.Mesh(G.pyr, fm); f1.scale.set(0.5, 0.18, 0.11); f2.scale.set(0.2, 0.3, 0.05); f2.position.x = -0.6; f2.rotation.z = -1.57; fish.add(f1, f2); group.add(fish);
  anim.push((tt) => { const k = tt % 4 / 1.3; fish.visible = k < 1; fish.position.set(38 + k * 1.6, WATER + Math.sin(k * Math.PI) * 1.8, 38.8); fish.rotation.z = Math.cos(k * Math.PI) * 1; });
  for (const [x, z, s] of [[28, 34, 1.3], [26, 39, 1], [30, 49, 0.9], [47, 34, 1.2], [50, 37, 0.9], [27, 52, 1.2]]) tree(h, x, z, s, '#1c5a48');
  for (const [x, z, t, rr, sd] of [[22, 33, 15, 5.5, 21], [18, 45, 14, 6, 22], [56, 30, 13, 7, 23], [28, 60, 12, 6, 24], [52, 22, 14, 7, 25]]) peak(h, x, 3, z, t, rr, '#2c4a52', sd);
  // にわか雨
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.7, 0.025), new THREE.MeshBasicMaterial({ color: '#c8dcf0', transparent: true, opacity: 0.55, depthWrite: false }), 260), d = new THREE.Object3D(), rr = rng(5), drops = Array.from({ length: 260 }, () => [rr() * 24 - 12, rr(), rr() * 24 - 12]);
  rain.userData.fx = true; rain.frustumCulled = false; group.add(rain);
  anim.push((tt, w) => { rain.visible = !!w && w.ball.z > 31 && w.ball.x < 49.5 && w.ball.y < 9.4; if (!rain.visible) return; drops.forEach(([x, k, z], i) => { const q = (k - tt * 1.3) % 1 + 1; d.position.set(w.ball.x + x, w.ball.y - 2 + (q % 1) * 9, w.ball.z + z); d.rotation.z = 0.12; d.updateMatrix(); rain.setMatrixAt(i, d.matrix); }); rain.instanceMatrix.needsUpdate = true; });
}

function vineyard(h) {
  const r = rng(17);
  // 段々のぶどう棚の列
  for (let row = 0; row < 9; row++) for (let i = 0; i < 16; i++) {
    const s = 44.5 + row * 2.4, x = s + i * 1.25 - 1, z = s - i * 1.25 + 4, q = ground(x, z);
    if (q.name !== 'vine' || q.d < 2.6 || q.d > 16 || room(x, z, 0.7) < q.h + 1.7) continue;
    const sc = [0.707, -0.707];
    h.add(horn([[x, q.h - 0.05, z], [x + 0.08, q.h + 0.5, z - 0.05], [x - 0.03, q.h + 1.05, z]], 0.09, 0.05, 3), '#5a3218', [0, 0, 0]);
    for (const k of [-0.7, 0.7]) h.add(G.sprig, ['#4a7024', '#8a8a1c', '#647a1e', '#b07a20'][(i + (k > 0) + row) & 3], [x + sc[0] * k * 0.46, q.h + 1.12 - Math.abs(k) * 0.1 + (r() - 0.5) * 0.1, z + sc[1] * k * 0.46], { s: [0.4, 0.31, 0.4], r: [0, r() * 6, 0], to: '#2a3a12' });
    const lv = h.of(paintMat('plain'), false);
    // 房の表に葉を重ね、ふちをぎざぎざにする
    for (let k = 0; k < 7; k++) {
      const c = (k % 2 - 0.5) * 0.66, u = r() * TAU, v = 0.15 + r() * 0.85, w = Math.sqrt(1 - v * v), nx = Math.cos(u) * w, nz = Math.sin(u) * w;
      lv.add(G.leaf, ['#7c9c30', '#b08a24', '#527c28', '#98942c', '#34541c'][k % 5], [x + sc[0] * c + nx * 0.5, q.h + 1.1 + v * 0.4, z + sc[1] * c + nz * 0.5], { s: 0.21, q: lie(nx, v + 0.5, nz, r() * 6) });
    }
    bunch(h, x + 0.32, q.h + 0.9, z + 0.32, 1.2, '#3c1650', 4);
  }
  for (const [x, z, c, f] of [[54.2, 45.8, '#8a2a24', 3], [58.2, 45.6, '#e8ddc4', 0], [55.6, 52.6, '#1f4a5c', 1]]) { const g = ground(x, z).h; person(h, x, g, z, { coat: c, face: f, hat: f === 3 ? 'scarf' : 0, hands: [[-0.35, 1.2, 0.6], [0.35, 1.2, 0.6]], trim: '#b04028' }); h.add(G.tube, '#b88438', [x + 0.45, g + 1.05, z + 0.45], { s: [0.42, 0.4, 0.42], ink: 0.05 }); bunch(h, x + 0.45, g + 1.4, z + 0.45, 1.3); }
  for (let i = 0; i < 9; i++) { const x = 50 + r() * 18, z = 38 + r() * 20, q = ground(x, z); if (q.d < 3 || room(x, z, 0.6) < q.h + 1) continue; h.add(G.tube, '#b88438', [x, q.h + 0.35, z], { s: [0.5, 0.6, 0.5], ink: 0.05 }); bunch(h, x, q.h + 0.85, z, 1.6, '#48205c'); }
  for (const [x, z, s] of [[50, 36, 1], [66, 44, 1.2], [69, 50, 1], [48, 58, 1.1]]) tree(h, x, z, s, '#6a5c18', '#e86a1c');
  for (const [x, z, t, rr, sd] of [[66, 30, 14, 8, 31], [78, 40, 12, 8, 32], [46, 66, 10, 6, 33], [36, 58, 11, 6, 34]]) peak(h, x, 1, z, t, rr, '#5a3a50', sd);
}

function town(h, group, anim) {
  const r = rng(27), lit = new THREE.MeshStandardMaterial({ color: '#201008', emissive: lin('#ffac40'), emissiveIntensity: 1.3 }), wins = [];
  // 奥へ積み重なる、せり出した縁側の家
  const house = (x, z, w, H, wall, ry = 0) => {
    const q = ground(x, z); H = Math.min(H, room(x, z, w * 0.7) - q.h); if (H < 1.8) return;
    hut(h, x, q.h - 0.2, z, w, H, w, { wall, to: '#4a2a24', gable: true, roof: Math.floor(x) % 2 ? '#d0502c' : '#3a809a', rh: w * 0.45, win: '#1a0c08' });
    for (const [dx, dz, a] of [[w / 2 + 0.38, 0, Math.PI / 2], [0, w / 2 + 0.38, 0]]) {
      const by = q.h + H * 0.58, c = Math.cos(a), s = Math.sin(a), at = (k, up) => [x + dx + c * k, by + up, z + dz - s * k];
      h.add(G.box, '#7a4420', at(0, -0.36), { s: [w * 0.92, 0.14, 0.8], r: [0, a, 0], ink: 0.05 }).add(G.box, '#9a5a2a', at(0, 0.82), { s: [w * 0.98, 0.14, 0.86], r: [0, a, 0] });
      for (let k = -0.42; k <= 0.43; k += 0.21) h.of(paintMat('plain'), false).add(G.tube, '#c88a44', at(k * w, 0.22), { s: [0.05, 1.1, 0.05] }).add(G.bead, '#c88a44', at(k * w, 0.64), { s: 0.12 });
      h.add(G.box, '#b87434', at(0, 0.02), { s: [w * 0.9, 0.08, 0.08], r: [0, a, 0] });
      wins.push([...at(0.18 * w, 0.2), a, w * 0.2]);
    }
  };
  for (const [x, z, w, H] of [[55, 63, 2.6, 4.6], [53.5, 68, 2.8, 4.2], [57, 71.5, 2.4, 3.8], [50, 62, 3, 5.6], [49, 72, 3, 5], [60, 75, 2.4, 3], [66, 58.5, 2.6, 4], [70, 60, 2.8, 4.4], [69, 55, 2.6, 5], [74, 63, 2.4, 3.6], [54, 76, 2.6, 4], [64.5, 54.5, 2.4, 5]]) house(x, z, w, H, ['#f0d8a0', '#d87848', '#5a9a90', '#f4ead0'][Math.floor(r() * 4)]);
  for (const [x, y, z, a, s] of wins) { const m = new THREE.Mesh(G.box, lit); m.position.set(x - Math.sin(a) * 0.36, y, z - Math.cos(a) * 0.36); m.scale.set(s, 0.55, 0.06); m.rotation.y = a; group.add(m); }
  // 洗たく物。縁側のあいだに渡す
  for (const [a, b] of [[[57.5, 6.9, 62], [58.5, 6.4, 68.5]], [[66, 6.6, 59], [72, 6.2, 63.5]]]) {
    const mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.4, (a[2] + b[2]) / 2], c = new THREE.CatmullRomCurve3([V3(...a), V3(...mid), V3(...b)]), d = c.getTangentAt(0.5);
    h.add(horn([a, mid, b], 0.025, 0.025), '#d8c8a0', [0, 0, 0]);
    for (let i = 1; i < 6; i++) { const p = c.getPointAt(i / 6), hh = 0.6 + r() * 0.5; h.add(G.box, ['#f4eee0', '#c83a2c', '#2a5a80', '#e0a838', '#f4eee0'][i - 1], [p.x, p.y - hh / 2, p.z], { s: [0.7, hh, 0.05], r: [0, Math.atan2(-d.z, d.x), (r() - 0.5) * 0.12] }); }
    h.add(G.tube, '#5a3218', [a[0], a[1] - 2.2, a[2]], { s: [0.08, 4.4, 0.08] }).add(G.tube, '#5a3218', [b[0], b[1] - 2.2, b[2]], { s: [0.08, 4.4, 0.08] });
  }
  const stone = h.of(paintMat('grass'), false), weeds = h.of(paintMat('plain'), false);
  for (let i = 0; i < 520; i++) {
    const x = 50 + r() * 26, z = 55 + r() * 22, q = ground(x, z); if (q.d < 1.8 || q.name === 'table') continue;
    if (i % 80 === 0 && room(x, z, 0.6) > q.h + 1.6) { tree(h, x, z, 0.55); continue; }
    const clump = Math.sin(x * 0.9 + z * 0.4) + Math.sin(z * 0.8 - x * 0.5);
    if (clump > 0.95) {
      const slope = [ground(x + 0.7, z).h - ground(x - 0.7, z).h, ground(x, z + 0.7).h - ground(x, z - 0.7).h];
      stone.add(G.flags[i % 4], ['#86707c', '#94787a', '#76667e', '#a08a80', '#6c5c78'][Math.floor(r() * 5)], [x, q.h - 0.01, z], { s: [0.26 + r() * r() * 0.5, 0.07, 0.22 + r() * r() * 0.4], q: lie(-slope[0] / 1.4, 1, -slope[1] / 1.4, r() * 6) });
    } else if (clump < -0.3) weeds.add(G.tuft, ['#4a6a4c', '#6a7a48', '#5a5a68'][i % 3], [x, q.h - 0.03, z], { s: 0.3 + r() * 0.34, r: [0, i, 0] });
    else if (i % 5 === 0) h.add(G.bead, '#9a8490', [x, q.h + 0.04, z], { s: [0.1 + r() * 0.08, 0.07, 0.1 + r() * 0.08] });
  }
  // 手回しオルガンの人
  const ox = 65.2, oz = 66.6, y = Math.max(ground(ox, oz).h, 3.2);
  h.add(G.tube, '#8a3c1c', [ox + 0.9, y + 0.6, oz + 0.9], { s: [0.06, 1.2, 0.06] }).add(G.box, '#9a3a1c', [ox + 0.9, y + 1.45, oz + 0.9], { s: [1.1, 0.8, 0.8], r: [0, Math.PI / 4, 0], ink: 0.06 }).add(G.box, '#e8b440', [ox + 1.2, y + 1.45, oz + 1.2], { s: [0.75, 0.5, 0.06], r: [0, Math.PI / 4, 0] });
  person(h, ox, y, oz, { coat: '#3a2a50', face: 1, s: 1.1, hands: [[-0.2, 1.35, 1], [0.95, 1.4, 0.8]] });
  const crank = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: '#e8c870', metalness: 0.5, roughness: 0.3 }), c1 = new THREE.Mesh(G.box, cm), c2 = new THREE.Mesh(G.bead, cm); c1.scale.set(0.08, 0.5, 0.08); c1.position.y = 0.22; c2.scale.setScalar(0.12); c2.position.set(0, 0.45, 0); crank.add(c1, c2); crank.position.set(ox + 1.75, y + 1.45, oz + 0.45); group.add(crank);
  anim.push((t) => { crank.rotation.z = -t * 4; });
  for (const [x, z, t, rr, sd] of [[36, 68, 10, 6, 41], [40, 80, 9, 7, 42], [78, 50, 10, 7, 43]]) peak(h, x, -1, z, t, rr, '#48243c', sd);
}

// 長い食卓。玉の通る卓の向こうに客が正面を向いて並ぶ
const TABLE = { y: 1.7, sum: 151.2 };
const onTable = (x, back, y = TABLE.y) => [x - back * 0.707, y, TABLE.sum - x - back * 0.707];
function banquet(h, group, anim) {
  const yaw = Math.PI / 4, r = rng(53);
  // 卓の脚と垂れる白布。ひだのある一枚布に刺しゅうの帯
  const len = 19, mid = onTable(80.9, 0);
  const stitch = canvasTex(1024, (g) => {
    g.fillStyle = '#f4ead4'; g.fillRect(0, 0, 1024, 1024); const rr = rng(7);
    for (let i = 0; i < 1500; i++) { g.strokeStyle = rr() > 0.5 ? 'rgba(255,252,240,0.55)' : 'rgba(176,150,110,0.25)'; g.lineWidth = 3 + rr() * 5; const x = rr() * 1024, y = rr() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rr() * 30, y + (rr() - 0.5) * 8); g.stroke(); }
    const X = (x, y, s, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke(); };
    g.lineCap = 'round';
    const band = (y, H, base) => {
      g.fillStyle = base; g.fillRect(0, y, 1024, H);
      for (let x = 0; x <= 1024; x += 128) {
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const m = Math.abs(i) + Math.abs(j); if (m > 3) continue; X(x + i * H * 0.11, y + H / 2 + j * H * 0.11, H * 0.042, m === 3 ? '#f4c860' : m === 1 ? '#2a5a80' : '#fbf4e0', 6); }
        for (const k of [-2, -1, 0, 1, 2]) X(x + 64 + k * H * 0.08, y + H / 2 + Math.abs(k) * H * 0.12 - H * 0.12, H * 0.035, '#f4c860', 5);
      }
      g.strokeStyle = '#2a5a80'; g.lineWidth = 11; for (const yy of [y - 12, y + H + 12]) { g.beginPath(); g.moveTo(0, yy); g.lineTo(1024, yy); g.stroke(); }
      for (let x = 16; x < 1024; x += 32) { X(x, y - 36, 9, '#b02a22', 5); X(x, y + H + 36, 9, '#b02a22', 5); }
    };
    band(150, 300, '#a82a20'); band(600, 300, '#24506e');
    
  }, false);
  stitch.colorSpace = THREE.SRGBColorSpace; stitch.wrapS = THREE.RepeatWrapping;
  const fold = (u) => Math.sin(u * 17) * 0.6 + Math.sin(u * 7.3 + 2) * 0.4;
  const cloth = new THREE.PlaneGeometry(len, 1.2, 220, 6), cp = cloth.attributes.position, cu = cloth.attributes.uv;
  for (let i = 0; i < cp.count; i++) { const u = cp.getX(i), down = (0.6 - cp.getY(i)) / 1.2; cp.setZ(i, fold(u) * 0.2 * down + down * 0.08); if (down > 0.99) cp.setY(i, -0.6 - Math.abs(Math.sin(u * 3.9)) * 0.1); cu.setX(i, cu.getX(i) * len / 2.4); }
  cloth.computeVertexNormals();
  const front = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ map: stitch, bumpMap: stitch, bumpScale: 1.5, roughness: 0.85, side: THREE.DoubleSide }));
  front.position.set(mid[0] + 1.3, 1.1, mid[2] + 1.3); front.rotation.y = yaw; front.receiveShadow = true; front.castShadow = true; group.add(front);
  for (let i = 0; i < 48; i++) { const u = -len / 2 + 0.2 + i * 0.395, down = 1, w = 1.3 + (fold(u) * 0.2 + 0.08) * 0.707; const x = mid[0] + w + u * 0.707, z = mid[2] + w - u * 0.707; h.add(G.cone, i % 2 ? '#b02a22' : '#2a5a80', [x, 0.36, z], { s: [0.07, 0.24, 0.07] }).add(G.bead, '#e8b040', [x, 0.5, z], { s: 0.055 }); }
  for (let x = 75.5; x < 87.6; x += 2.4) for (const b of [-1.3, 1.3]) { const p = onTable(x, b, 0.6); h.add(G.tube, '#5a3018', p, { s: [0.14, 2.2, 0.14] }); }
  // 奥の一段: 料理の台。客の胸の前に皿とつぼがこぼれるほど並ぶ
  const BY = 2.02, glaze = h.of(glazeMat()), grain = h.of(paintMat('plain'), false);
  h.add(G.soft, '#7a2a22', onTable(82.4, 2.2, BY - 0.08), { s: [11.8, 0.12, 1.25], r: [0, yaw, 0], ink: 0.04 }).add(G.box, '#f0e4c8', onTable(82.4, 2.2, BY), { s: [11.4, 0.05, 0.86], r: [0, yaw, 0] });
  h.add(G.soft, '#5a3018', onTable(82.4, 1.68, BY - 0.3), { s: [11.6, 0.36, 0.08], r: [0, yaw, 0] });
  for (let i = 0; i < 58; i++) { const p = onTable(76.8 + i * 0.195, 1.63, BY - 0.3); h.add(G.pyr, i % 2 ? '#e8b040' : '#e4d4b0', p, { s: [0.085, 0.22, 0.02], r: [0, yaw, i % 2 ? Math.PI : 0] }); }
  const plate = (p, rad, col = '#2a5a80') => { glaze.add(G.tube, col, [p[0], p[1] + 0.04, p[2]], { s: [rad, 0.07, rad], ink: 0.025 }).add(G.tube, '#f4ecd8', [p[0], p[1] + 0.085, p[2]], { s: [rad * 0.78, 0.025, rad * 0.78] }); };
  const dishes = [
    (p) => { glaze.add(G.ball, '#b85a2c', [p[0], p[1] + 0.36, p[2]], { s: [0.3, 0.38, 0.3], ink: 0.03, to: '#6a2c14' }).add(G.tube, '#b85a2c', [p[0], p[1] + 0.8, p[2]], { s: [0.1, 0.3, 0.1] }).add(G.ball, '#c86a34', [p[0], p[1] + 0.96, p[2]], { s: [0.15, 0.07, 0.15] }).add(G.tube, '#f0e0c0', [p[0], p[1] + 0.4, p[2]], { s: [0.305, 0.06, 0.305] }).add(horn([[p[0] + 0.1, p[1] + 0.88, p[2] - 0.1], [p[0] + 0.36, p[1] + 0.74, p[2] - 0.36], [p[0] + 0.22, p[1] + 0.48, p[2] - 0.22]], 0.05, 0.05, 8), '#a84e24', [0, 0, 0]); },
    (p) => { plate(p, 0.42); for (let k = 0; k < 7; k++) { const a = k * TAU / 6, q = k < 6 ? 0.22 : 0; h.add(G.ball, '#f2e2bc', [p[0] + Math.cos(a) * q, p[1] + 0.2 + (k < 6 ? 0 : 0.12), p[2] + Math.sin(a) * q], { s: [0.135, 0.12, 0.135], ink: 0.014, to: '#d8b878' }).add(G.cone, '#e8d0a0', [p[0] + Math.cos(a) * q, p[1] + 0.34 + (k < 6 ? 0 : 0.12), p[2] + Math.sin(a) * q], { s: [0.05, 0.11, 0.05] }); } },
    (p) => { plate(p, 0.36, '#8a3420'); bunch(h, p[0], p[1] + 0.52, p[2], 1.5, '#4a1c60'); bunch(h, p[0] + 0.2, p[1] + 0.4, p[2] + 0.12, 1.2, '#a8c050'); grain.add(G.leaf, '#5a8a30', [p[0] - 0.1, p[1] + 0.68, p[2]], { s: 0.22 }); },
    (p) => { h.add(G.tube, '#b87830', [p[0], p[1] + 0.07, p[2]], { s: [0.46, 0.12, 0.46], ink: 0.025 }).add(G.ball, '#e8ac48', [p[0], p[1] + 0.14, p[2]], { s: [0.42, 0.09, 0.42], to: '#b87028' }); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; grain.add(G.bead, k % 2 ? '#f8e0a0' : '#8a4418', [p[0] + Math.cos(a) * 0.22, p[1] + 0.23, p[2] + Math.sin(a) * 0.22], { s: [0.09, 0.03, 0.09] }); } },
    (p) => { plate(p, 0.4); for (const [a, c, col, y] of [[0, 0, '#c8241c', 0.34], [0.2, 0.08, '#e8781c', 0.2], [-0.18, 0.12, '#b81830', 0.2], [0.04, -0.19, '#d8b828', 0.2], [-0.12, -0.12, '#c8381c', 0.2]]) glaze.add(G.ball, col, [p[0] + a, p[1] + y, p[2] + c], { s: 0.14, ink: 0.018 }); grain.add(G.leaf, '#4a7a28', [p[0] + 0.05, p[1] + 0.5, p[2]], { s: 0.17 }); },
    (p) => { plate(p, 0.44, '#6a2418'); for (let k = -1; k <= 1; k++) h.add(G.ball, '#a85424', [p[0] + k * 0.13, p[1] + 0.2 + (k ? 0 : 0.06), p[2] - k * 0.13], { s: [0.1, 0.1, 0.3], r: [0, yaw, 0], ink: 0.012, to: '#5a2410' }); for (let k = 0; k < 9; k++) grain.add(k % 2 ? G.leaf : G.bead, k % 2 ? '#4a8a30' : '#d83020', [p[0] + Math.cos(k * 2.2) * 0.3, p[1] + 0.16, p[2] + Math.sin(k * 2.2) * 0.3], { s: k % 2 ? 0.14 : 0.06 }); },
    (p) => { for (const k of [-1, 1]) h.add(horn([[p[0] - 0.42, p[1] + 0.34 + k * 0.04, p[2] + 0.42 + k * 0.1], [p[0], p[1] + 0.12, p[2] + k * 0.12], [p[0] + 0.42, p[1] + 0.34 + k * 0.04, p[2] - 0.42 + k * 0.1]], 0.1, 0.1, 8), '#e0a050', [0, 0, 0], { ink: 0.015 }).add(G.ball, '#e0a050', [p[0], p[1] + 0.14, p[2] + k * 0.12], { s: [0.22, 0.13, 0.16], r: [0, yaw, 0] }); },
  ];
  for (let i = 0; i < 15; i++) { const x = 77.3 + i * 0.73, p = onTable(x, 2.18, BY); dishes[[1, 0, 3, 2, 5, 6, 4][i % 7]](p); }
  // 杯と房を手前のへりに
  for (let i = 0; i < 14; i++) { const p = onTable(77.7 + i * 0.73, 1.86, BY); if (i % 3 === 2) bunch(h, p[0], p[1] + 0.34, p[2], 0.9, '#5a1c50'); else glaze.add(G.tube, '#d8a84c', [p[0], p[1] + 0.07, p[2]], { s: [0.035, 0.12, 0.035] }).add(G.cone, '#e8bc60', [p[0], p[1] + 0.23, p[2]], { s: [0.12, 0.22, 0.12], r: [Math.PI, 0, 0] }).add(G.tube, '#6a0c20', [p[0], p[1] + 0.34, p[2]], { s: [0.105, 0.02, 0.105] }); }
  for (let x = 77.8; x < 86.5; x += 1.9) { const p = onTable(x + 0.6, -1.45, 1.72); bunch(h, p[0], p[1] + 0.28, p[2], 0.8); }
  // 手前の草と籠と、丸くなって眠る犬
  const lawn = h.of(paintMat('plain'), false);
  for (let i = 0; i < 260; i++) { const p = onTable(73 + r() * 18, -2.2 - r() * 5, 0), y = ground(p[0], p[2]).h; lawn.add(G.tuft, ['#5a8a40', '#2c6a48', '#7a9a44', '#3a7a40'][i % 4], [p[0], y - 0.03, p[2]], { s: 0.35 + r() * 0.35, r: [0, i, 0] }); if (i % 9 === 0) h.add(G.bead, i % 2 ? '#f8e8b0' : '#e8583a', [p[0] + 0.1, y + 0.3, p[2]], { s: [0.09, 0.07, 0.09] }); }
  // 地に半分うめた大つぼ、果物の籠、丸パン
  for (const [x, b, s] of [[77.2, -2.5, 1.25], [78.3, -2.9, 0.95], [85, -2.6, 1.2], [86.2, -2.4, 0.9]]) { const p = onTable(x, b, 0), y = ground(p[0], p[2]).h; glaze.add(G.ball, '#b86434', [p[0], y + 0.45 * s, p[2]], { s: [0.46 * s, 0.62 * s, 0.46 * s], ink: 0.035, to: '#5a2812' }).add(G.tube, '#c87844', [p[0], y + 1.1 * s, p[2]], { s: [0.19 * s, 0.2 * s, 0.19 * s] }).add(new THREE.TorusGeometry(0.21, 0.055, 6, 16), '#d88c54', [p[0], y + 1.2 * s, p[2]], { s, r: [Math.PI / 2, 0, 0] }).add(G.tube, '#e8d0a8', [p[0], y + 0.66 * s, p[2]], { s: [0.455 * s, 0.05 * s, 0.455 * s] }); }
  for (const [x, b, col] of [[79.8, -2.7, '#48205c'], [80.8, -3.2, '#c8241c'], [84, -3.1, '#e8a020'], [87.4, -3, '#48205c']]) { const p = onTable(x, b, 0), y = ground(p[0], p[2]).h; h.add(G.tube, '#c89448', [p[0], y + 0.22, p[2]], { s: [0.44, 0.4, 0.44], ink: 0.03, to: '#7a5424' }).add(new THREE.TorusGeometry(0.44, 0.05, 5, 18), '#e0b060', [p[0], y + 0.43, p[2]], { r: [Math.PI / 2, 0, 0] }); for (let k = 0; k < 9; k++) glaze.add(G.ball, k % 3 ? col : '#a8c050', [p[0] + Math.cos(k * 2.4) * 0.24 * (k < 6 ? 1 : 0.4), y + 0.48 + (k < 6 ? 0 : 0.14), p[2] + Math.sin(k * 2.4) * 0.24 * (k < 6 ? 1 : 0.4)], { s: 0.15, ink: 0.012 }); }
  const dog = onTable(82.6, -1.9, 0); dog[1] = ground(dog[0], dog[2]).h;
  {
    const [dx, dy, dz] = dog, fur = '#c08448', pale = '#f4e8cc', f = [0.707, -0.707], P = (u, y, w = 0) => [dx + f[0] * u + w * 0.707, dy + y, dz + f[1] * u + w * 0.707];
    h.add(G.wool, fur, P(0, 0.46), { s: [0.72, 0.44, 0.48], r: [0, Math.PI / 4, 0], ink: 0.045, to: '#8a5428' }).add(G.ball, pale, P(0.48, 0.55, 0.12), { s: [0.3, 0.36, 0.3], ink: 0.03 })
      .add(G.ball, fur, P(0.72, 1.06, 0.15), { s: [0.34, 0.32, 0.34], ink: 0.045 }).add(G.ball, pale, P(0.9, 0.95, 0.36), { s: [0.18, 0.15, 0.2], ink: 0.025 }).add(G.ball, '#1a0c08', P(0.99, 1.0, 0.54), { s: 0.075 });
    for (const k of [-1, 1]) h.add(G.ball, '#6a3418', P(0.68 + k * 0.3, 1.02, 0.14), { s: [0.13, 0.27, 0.16], r: [0, Math.PI / 4, k * 0.35], ink: 0.03 }).add(G.ball, '#1a0c08', P(0.82 + k * 0.13, 1.14, 0.45), { s: 0.055 }).add(G.ball, pale, P(0.62 + k * 0.1, 0.1, 0.42), { s: [0.13, 0.11, 0.2], ink: 0.025 });
    h.add(horn([P(-0.6, 0.55), P(-0.95, 0.85), P(-0.8, 1.2)], 0.13, 0.06, 8), fur, [0, 0, 0], { ink: 0.035 });
  }
  // 客。正面を向いて並ぶ
  const who = [['#8a2420', 3, 'scarf', 1], ['#1c3a54', 1, 0, 1.14], ['#e8ddc4', 0, 'scarf', 1.02], ['#2a1c20', 1, 0, 1.18], ['#1c5a50', 3, 'scarf', 0.72], ['#a86024', 0, 0, 1.08], ['#3a2a58', 3, 'scarf', 1]];
  who.forEach(([coat, f, hat, s], i) => { const p = onTable(79.3 + i * 1.3, 3.35, s < 0.8 ? 1.5 : 1.12); person(h, p[0], p[1], p[2], { coat, face: f, hat, s: s * 1.22, yaw, hatc: hat ? (i % 2 ? '#f0e6cc' : '#c84838') : '#241814' }); });
  // ぶどう棚とランプ
  for (const x of [76.8, 82.2, 87.8]) { const p = onTable(x, 4.6, 0); h.add(G.tube, '#5a3218', [p[0], 2.9, p[2]], { s: [0.17, 6, 0.17], ink: 0.05 }); }
  const a = onTable(76.4, 4.6, 5.8), b = onTable(88.2, 4.6, 5.8);
  h.add(horn([a, onTable(82.2, 4.5, 6.1), b], 0.14, 0.14, 30), '#6a3c1c', [0, 0, 0], { ink: 0.04 });
  for (let i = 0; i < 70; i++) { const x = 76.6 + r() * 11.4, p = onTable(x, 3.9 + r() * 1.2, 5.7 + r() * 0.6); h.of(paintMat('plain', { roughness: 0.8 }), false).add(G.sprig, i % 3 ? '#2c6030' : '#5a7a24', p, { s: [0.36, 0.22, 0.32], r: [r() - 0.3, r() * 3, r() - 0.5] }); for (let k = 0; k < 4; k++) h.of(paintMat('plain'), false).add(G.leaf, ['#4a8a38', '#8aa030', '#c89428', '#3a7038'][(i + k) % 4], [p[0] + (r() - 0.5) * 0.9, p[1] + (r() - 0.6) * 0.5, p[2] + (r() - 0.5) * 0.9], { s: 0.22, q: lie(r(), 0.6, r(), r() * 6) }); if (i % 7 === 0) bunch(h, p[0] + 0.2, p[1] - 0.35, p[2] + 0.2, 1.4); }
  const lamp = new THREE.MeshStandardMaterial({ color: '#40200a', emissive: lin('#ffb850'), emissiveIntensity: 0.25 }), lamps = [];
  for (let x = 77.9; x < 87; x += 1.75) { const p = onTable(x, 3.7, 4.9 + (lamps.length % 2) * 0.2); const m = new THREE.Mesh(G.ball, lamp); m.position.set(...p); m.scale.set(0.24, 0.3, 0.24); group.add(m); lamps.push(m); h.add(G.tube, '#2a1a10', [p[0], p[1] + 0.58, p[2]], { s: [0.02, 0.62, 0.02] }).add(G.cone, '#b0782c', [p[0], p[1] + 0.34, p[2]], { s: [0.3, 0.18, 0.3] }); }
  const halo = puffTex(1, true), glows = lamps.map((m) => { const s = sprite(halo, '#ffa848', { blending: THREE.AdditiveBlending, fog: false }); s.position.copy(m.position); s.scale.setScalar(1.9); group.add(s); return s; });
  // 影を落とさない灯りを 4 つ。数を変えると描き直しが走るので、場面の外に常に置く
  const lights = [78.6, 81.2, 83.8, 86.4].map((x) => { const l = new THREE.PointLight('#ffa850', 0, 7.5, 1.6); l.position.set(...onTable(x, 1.7, 4.3)); group.parent.add(l); return l; });
  anim.push((t, w) => { const on = w ? smooth(73, 79, w.ball.x) * smooth(64, 70, w.ball.z) * (w.ball.y < 3.6 ? 1 : 0) : 0; lamp.emissiveIntensity = 0.5 + on * (1.7 + Math.sin(t * 5) * 0.12) + (w && w.done ? 0.8 : 0); glows.forEach((s, i) => { s.material.opacity = 0.14 + on * (0.34 + Math.sin(t * 5 + i) * 0.03); }); lights.forEach((l, i) => { l.intensity = on * (9 + Math.sin(t * 7 + i * 2) * 0.6); }); });
}

const paintCol = new THREE.Color();

export default {
  ground: -30, dust: [0.12, 0.025, '#fff0c8'], rail: '#3a2416', trim: null, skirt: 0.55, thick: 0.22,
  floor: { main: ['#d8c498', '#d8c498'], straw: ['#8a9a48', '#8a9a48'], lawn: ['#4a8a50', '#4a8a50'], table: ['#a86a30', '#a86a30'] },
  mat: (name) => (name === 'lane' || name === 'main' ? stoneMat(5) : name === 'stones' ? stoneMat(3) : name === 'table' ? paintMat('table') : name === 'bridge' || name === 'deck' || name === 'steps' ? paintMat('planks') : name === 'straw' || name === 'lawn' ? paintMat('grass') : paintMat('plain')),
  rails(list) {
    const g = new THREE.Group(), h = new Heap(), r = rng(3);
    for (const q of list) {
      const n = Math.max(1, Math.round(Math.hypot(q.x1 - q.x0, q.z1 - q.z0) / 0.42));
      for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, s = 0.2 + r() * 0.08; h.add(G.slab, ['#c8b898', '#9a8a70', '#e0d4b8', '#b0a08a'][Math.floor(r() * 4)], [q.x0 + (q.x1 - q.x0) * k, q.h0 + (q.h1 - q.h0) * k + 0.09, q.z0 + (q.z1 - q.z0) * k], { s: [s * 1.05, s * (0.8 + r() * 0.4), s * 1.05], r: [(r() - 0.5) * 0.25, r() * 3, (r() - 0.5) * 0.25] }); }
    }
    h.into(g, paintMat('grass', { bumpScale: 2.5 })); return g;
  },
  side: () => (lib.side ||= new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.9, side: THREE.DoubleSide })),
  paint(s, u, v) {
    const e = Math.min(v, 1 - v), name = s.skin || s.mat;
    const P = { lane: ['#e4d8bc', '#8a7458'], rump: ['#b8261c', '#f0c850'], horn: ['#f2dfae', '#c8a060'], stones: ['#e8dcbc', '#7a9aa0'], bridge: ['#c88a44', '#7a4a22'], bank: ['#d8b870', '#8a6a34'], vine: ['#d8a058', '#9a5828'], deck: ['#c07a3c', '#6a3418'], cloth: ['#f8f2e4', '#c83428'], steps: ['#d8b480', '#7a5030'], table: ['#fffaf0', '#fffaf0'] }[name] || ['#d8c498', '#8a7048'];
    let c = e < 0.08 ? '#1a0e0a' : e < 0.2 ? P[1] : P[0];
    if (name === 'rump' && e >= 0.2) { const k = (u * 16) % 1; if (Math.abs(k - 0.5) * 2 + Math.abs(v - 0.5) * 4 < 0.9) c = '#f4e0b0'; if (u * 16 % 4 < 0.35) c = '#1c3a54'; }
    if (name === 'horn' && e >= 0.2 && (u * 11) % 1 < 0.16) c = '#c8a468';
    if (name === 'cloth' && e >= 0.2) {
      const du = Math.abs((u * 9) % 1 - 0.5), dv = Math.abs(e - 0.3), d = du * 0.5 + dv * 2.4;
      if (d < 0.2) c = d < 0.07 ? '#2a5a80' : '#b02a22'; else if (Math.abs(e - 0.42) < 0.012) c = '#2a5a80';
    }
    return paintCol.set(c);
  },
  mover(m, kit) {
    if (m.skin === 'sheep') { const o = new THREE.Group(), h = new Heap(); sheep(h, 0, 0, 0, 0, 1.15); h.into(o, paintMat('plain'), { cull: false }); let last = m.px; kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); if (Math.abs(m.px - last) > 0.002) o.rotation.y = m.px > last ? Math.PI / 2 : -Math.PI / 2; o.position.y += Math.abs(Math.sin(t * 6)) * 0.06; last = m.px; }); return o; }
    if (m.skin === 'basket') { const o = new THREE.Group(), h = new Heap(); h.add(G.tube, '#c89440', [0, 0.3, 0], { s: [0.32, 0.6, 0.32], ink: 0.05 }).add(G.tube, '#6a4018', [0, 0.45, 0], { s: [0.335, 0.08, 0.335] }); bunch(h, 0, 0.72, 0, 1.1); h.into(o); o.position.set(m.x, m.y, m.z); return o; }
    if (m.skin === 'cart') return cart(m, kit);
    return null;
  },
  check(c, i, kit) {
    const o = new THREE.Group(), h = new Heap(), flame = new THREE.MeshStandardMaterial({ color: '#301808', emissive: lin('#ffb040'), emissiveIntensity: 0.1 });
    const x = c.x + 0.2, z = c.z + 0.2; jug(h, x, c.h, z, 0.8); h.into(o);
    const f = new THREE.Mesh(G.bead, flame); f.position.set(x, c.h + 0.85, z); f.scale.set(0.11, 0.2, 0.11); o.add(f);
    kit.anim.push((t, w) => { flame.emissiveIntensity = w && w.checkIndex >= i ? 2.6 + Math.sin(t * 6) * 0.4 : 0.1; });
    return o;
  },
  goal(Gl, kit) {
    // 客の席。招かれた粒の皿に灯がともる
    const o = new THREE.Group(), cx = Gl.x + Gl.w / 2, cz = Gl.z + Gl.d / 2, h = new Heap();
    h.add(new THREE.TorusGeometry(0.95, 0.09, 8, 40), '#2a5a80', [cx, Gl.h + 0.04, cz], { r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; h.add(G.bead, i % 2 ? '#c8241c' : '#e8a828', [cx + Math.cos(a) * 1.14, Gl.h + 0.08, cz + Math.sin(a) * 1.14], { s: 0.1 }); }
    h.into(o);
    const motes = new THREE.InstancedMesh(G.bead, new THREE.MeshBasicMaterial({ color: lin('#ffd080').multiplyScalar(2) }), 36), d = new THREE.Object3D(); motes.userData.fx = true; motes.frustumCulled = false; o.add(motes);
    kit.anim.push((t, w) => { motes.visible = !!w?.done; for (let i = 0; i < 36; i++) { const k = (t * 0.25 + i / 36) % 1, a = i * 2.4 + t * 0.2; d.position.set(cx + Math.cos(a) * (1 + k * 2), Gl.h + 0.3 + k * 3.4, cz + Math.sin(a) * (1 + k * 2)); d.scale.setScalar(0.07 * Math.sin(k * Math.PI)); d.updateMatrix(); motes.setMatrixAt(i, d.matrix); } motes.instanceMatrix.needsUpdate = true; });
    return o;
  },
  sky(g, W, H) { g.fillStyle = '#060404'; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { group, anim } = kit;
    faces.length = 0; samples = null;
    land(group);
    // 通り過ぎた場所は、玉が町より先へ進んだら隠す
    const PASSED = new Map([[village, 45], [pasture, 45], [valley, 64]]);
    for (const make of [village, pasture, valley, vineyard, town, banquet]) {
      const h = new Heap(), place = new THREE.Group(), until = PASSED.get(make);
      group.add(place); make(h, place, anim); h.into(place);
      if (until) anim.push((t, w) => { place.visible = !w || w.ball.z < until; });
      // 締めの卓からはぶどう畑は見えない
      if (make === vineyard) anim.push((t, w) => { place.visible = !w || !(w.ball.x > 74 && w.ball.z > 62); });
      // 食卓は町の下りに着くまで画面の外
      if (make === banquet) anim.push((t, w) => { place.visible = !w || w.ball.z >= 60.5; });
    }
    const fm = new THREE.Mesh(mergeGeometries(faces), new THREE.MeshStandardMaterial({ map: faceTex(), alphaTest: 0.5, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); group.add(fm);
    // 締めの奥にだけ立つ雪の峰
    const back = new Heap();
    for (const [x, z, t, rr, sd] of [[62, 56, 15, 9, 61], [71, 46, 20, 12, 62], [83, 40, 17, 11, 63], [94, 41, 15, 9, 64]]) { const keep = samples; samples = []; peak(back, x, -2, z, t, rr, '#2a3a66', sd); samples = keep; }
    const far = back.into(group, paintMat('plain', { emissive: '#10142a' }), { cast: false });
    // 空の星と雲は地の布に筆でのせたもの
    const stars = new THREE.InstancedMesh(G.bead, new THREE.MeshBasicMaterial({ color: '#f8f0d8', fog: false }), 70), r = rng(91), d = new THREE.Object3D(); stars.userData.fx = true; stars.frustumCulled = false; group.add(stars);
    for (let i = 0; i < 70; i++) { const p = onTable(66 + r() * 34, 14 + r() * 8, 3 + r() * 9); d.position.set(...p); d.scale.setScalar(0.04 + r() * 0.07); d.updateMatrix(); stars.setMatrixAt(i, d.matrix); }
    anim.push((t, w) => { const end = !!w && w.ball.x > 68 && w.ball.z > 62; far.visible = stars.visible = end; });
  },
  mood(t, w, env) {
    const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || t - last > 0.5 || w.t < 0.2; last = t;
    const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
    // 今いる場所
    const zone = b.x > 68 && b.z > 68 && b.y < 2.9 ? 'table' : b.z > 54 ? 'town' : b.x > 49.5 && b.z > 43 ? 'vine' : b.z > 31.5 && b.y < 9.4 ? 'river' : b.x > 18 ? 'pasture' : 'village';
    const L = LOOK[zone];
    if (!env.camera.position.equals(placed)) far = env.camera.position.length();
    const K = ease(cut ? 1 : 1.3);
    bg.lerp(col.set(L.bg), K); env.scene.background = bg; env.haze.color.copy(bg); env.haze.near = 14; env.haze.far = zone === 'table' ? 85 : 62;
    env.sun.color.lerp(col.set(L.sun), K); env.sun.intensity += (L.power - env.sun.intensity) * K; env.fill.color.lerp(col.set(L.fill), K); env.fill.groundColor.set('#6a4a30'); env.fill.intensity = L.amb; env.rim.color.set('#ffd8a0'); env.rim.intensity = 0.8;
    env.sun.position.set(...L.from);
    const end = w.done ? 1 : zone === 'table' ? smooth(74, 80, b.x) : 0;
    // 牛の顔の前では引いて低く見る
    const meet = zone === 'pasture' ? smooth(21, 28, b.x) * (1 - smooth(27, 32, b.z)) : 0;
    want.dir.set(...L.dir).normalize(); want.aim.set(0, L.up, 0); want.len = L.len;
    if (meet) { want.aim.set((34 - b.x) * 0.5 * meet, (10 - b.y) * 0.6 * meet, (19 - b.z) * 0.4 * meet); want.len += 0.1 * meet; want.dir.lerp(tmp.set(0.7, 0.42, 1.2).normalize(), meet).normalize(); }
    if (end) { want.dir.lerp(tmp.set(1, 0.17, 1).normalize(), end).normalize(); want.aim.lerp(tmp.set(81.4 - b.x, 3.7 - b.y, 68.6 - b.z), end); want.len += (0.6 - want.len) * end; }
    if (cut) { cam.dir.copy(want.dir); cam.aim.copy(want.aim); cam.len = want.len; }
    else { const q = ease(1.4); cam.dir.lerp(want.dir, q).normalize(); cam.aim.lerp(want.aim, q); cam.len += (want.len - cam.len) * q; }
    const tall = clamp(1 / env.camera.aspect - 0.8, 0, 1.2), len = far * cam.len * (1 + tall * end * 0.65);
    // 縦長の締めは、手前の地面より峰と空を広く入れる
    const lift = tmp.set(0, tall * end * 3.2, 0).add(cam.aim);
    env.camera.position.copy(cam.dir).multiplyScalar(len).add(lift); placed.copy(env.camera.position);
    env.camera.far = len + 160; env.camera.near = Math.max(1, len - 22); env.camera.updateProjectionMatrix(); env.camera.lookAt(lift); env.camera.updateMatrixWorld();
  },
};
const tmp = new THREE.Vector3(), col = new THREE.Color(), bg = new THREE.Color('#2a2040'), placed = new THREE.Vector3(1e9, 0, 0), cam = { dir: V3(1, 1, 1).normalize(), aim: V3(0, 0, 0), len: 1 }, want = { dir: V3(1, 1, 1), aim: V3(0, 0, 0), len: 1 };
let last = -9, far = 25;
const LOOK = {
  village: { bg: '#6a4a78', sun: '#ffc0a0', power: 3.0, fill: '#a0b0f8', amb: 1.05, from: [30, 22, 6], dir: [1, 0.46, 0.9], up: 1.5, len: 1.0 },
  pasture: { bg: '#24707c', sun: '#fff4d8', power: 3.3, fill: '#d0f0f0', amb: 0.95, from: [14, 30, 24], dir: [0.75, 0.58, 1.15], up: 0.2, len: 1.12 },
  river: { bg: '#2c3c48', sun: '#d8e8f0', power: 2.5, fill: '#b0d0e0', amb: 1.15, from: [8, 34, 14], dir: [1.1, 1.4, 0.7], up: -0.3, len: 1.08 },
  vine: { bg: '#b87c28', sun: '#ffe0a0', power: 3.4, fill: '#fff0c0', amb: 0.9, from: [4, 20, 30], dir: [0.5, 0.8, 1.2], up: 0.4, len: 1.0 },
  town: { bg: '#2c2458', sun: '#ffb070', power: 2.9, fill: '#8890e0', amb: 1.05, from: [28, 14, 24], dir: [1.2, 0.52, 0.8], up: 1.4, len: 0.95 },
  table: { bg: '#0a1030', sun: '#ffd090', power: 2.5, fill: '#6070c0', amb: 0.95, from: [22, 16, 26], dir: [1, 0.42, 1], up: 1.2, len: 0.85 },
};

// 牛車。穏やかな牛が、ぶどうを積んだ荷台を引く
function cart(m, kit) {
  const o = new THREE.Group(), h = new Heap();
  h.add(G.box, '#a8682c', [0, -0.16, 0], { s: [m.hw * 2 + 0.2, 0.24, m.hd * 2 + 0.1], ink: 0.05 });
  for (const s of [-1, 1]) { h.add(G.box, '#c8843c', [s * (m.hw + 0.08), 0.22, 0], { s: [0.12, 0.16, m.hd * 2], ink: 0.04 }); for (const z of [-0.95, 0, 0.95]) h.add(G.tube, '#7a461c', [s * (m.hw + 0.08), 0.08, z], { s: [0.07, 0.44, 0.07] }); bunch(h, s * (m.hw + 0.02), 0.44, -0.6 * s, 1.2); }
  h.into(o, paintMat('planks'), { cull: false });
  const wheels = [-1, 1].map((s) => { const w = new THREE.Group(), k = new Heap(); k.add(new THREE.TorusGeometry(0.72, 0.1, 8, 24), '#5a3014', [0, 0, 0], { r: [0, Math.PI / 2, 0], ink: 0.04 }); for (let i = 0; i < 4; i++) k.add(G.box, '#c8843c', [0, 0, 0], { s: [0.1, 1.36, 0.1], r: [i * Math.PI / 4, 0, 0] }); k.into(w, paintMat('plain'), { cull: false }); w.position.set(s * (m.hw + 0.3), -0.5, 0); o.add(w); return w; });
  // 引く牛(灰茶)。荷台の前を歩く
  const ox = new Heap(), z = m.hd + 2.1;
  ox.add(horn([[0, -0.2, m.hd], [0, -0.3, z - 0.6]], 0.08, 0.08, 4), '#6a3c1c', [0, 0, 0]);
  ox.add(G.ball, '#8a6a54', [0, -0.3, z], { s: [0.66, 0.66, 1.05], ink: 0.06 }).add(G.ball, '#9a7a62', [0, 0.12, z + 1.08], { s: [0.46, 0.5, 0.48], ink: 0.06 }).add(G.ball, '#e0c0a8', [0, -0.12, z + 1.45], { s: [0.32, 0.24, 0.22] });
  for (const s of [-1, 1]) { ox.add(G.bead, '#fff8e8', [s * 0.22, 0.24, z + 1.48], { s: [0.12, 0.09, 0.06] }).add(G.bead, '#100806', [s * 0.22, 0.23, z + 1.54], { s: 0.055 }); ox.add(horn([[s * 0.3, 0.46, z + 1], [s * 0.7, 0.6, z + 1.05], [s * 0.72, 0.95, z + 1.1]], 0.1, 0.02, 10), '#f0e0b8', [0, 0, 0]); for (const f of [-0.55, 0.55]) ox.add(G.tube, '#6a4a38', [s * 0.36, -0.95, z + f], { s: [0.14, 0.7, 0.14] }); }
  ox.into(o, paintMat('plain'), { cull: false });
  let last = m.pz;
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const w of wheels) w.rotation.x += (m.pz - last) / 0.72; last = m.pz; });
  return o;
}

