// 雨の石の街、黒い背の間、白い部屋、木の書庫、水彩の紙、色ガラスの窓。平らな色と同じ太さの線で描く。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c), UP = V3(0, 1, 0);
const LINE = 0.09, INK = '#241d28';
const ROSE = '#d8708c', PINK = '#eab3bf', LILAC = '#a898c6', SAGE = '#86a283', TEAL = '#35584f', CREAM = '#f1ebdf', SAND = '#b26a4c', SILVER = '#b9bac6', HONEY = '#e2ac62';
// 色ガラスの窓。中心と半径。まん中の欠けた所にひとしずくが入る
const WIN = { c: V3(-32.6, 16.4, -31.6), r: 7.4 };

// 紙の地。色はここに頂点の色を掛けて作る
function paper(seed, size = 512, blots = 260, light = 0.09) {
  return canvasTex(size, (g, s) => {
    const r = rng(seed);
    g.fillStyle = '#f4f2ef'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < blots; i++) {
      const x = r() * s, y = r() * s, q = s * (0.02 + r() * 0.12), dark = r() < 0.55;
      for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) {
        const p = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q);
        p.addColorStop(0, dark ? `rgba(110,92,100,${light})` : `rgba(255,255,255,${light * 3})`); p.addColorStop(0.8, dark ? `rgba(110,92,100,${light * 0.7})` : 'rgba(255,255,255,0.1)'); p.addColorStop(1, 'rgba(128,110,110,0)');
        g.fillStyle = p; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2);
      }
    }
    for (let i = 0; i < s * 14; i++) { g.fillStyle = r() < 0.5 ? 'rgba(80,60,60,0.07)' : 'rgba(255,255,255,0.3)'; g.fillRect(r() * s, r() * s, 1.5, 1.5); }
  });
}

// 床の絵。4 マスで 1 枚
function floorTex(kind) {
  return canvasTex(512, (g, s) => {
    const r = rng(kind.length * 311 + kind.charCodeAt(0));
    g.fillStyle = kind === 'white' ? '#f3f1f6' : '#e2dedb'; g.fillRect(0, 0, s, s);
    const line = (x0, y0, x1, y1, c, w = 3) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    if (kind === 'stone') {
      cobbles(g, s, r);
    } else if (kind === 'board') {
      for (let i = 0; i <= 8; i++) {
        const x = (i / 8) * s; g.fillStyle = `rgba(40,20,30,${r() * 0.22})`; g.fillRect(x, 0, s / 8, s);
        line(x, 0, x, s, 'rgba(25,14,22,0.8)');
        for (let k = 0; k < 7; k++) line(x + r() * 60, r() * s, x + r() * 60, r() * s, 'rgba(60,30,30,0.18)', 1.5);
        const y = r() * s; line(x, y, x + s / 8, y, 'rgba(25,14,22,0.8)');
      }
    } else if (kind === 'white') {
      for (let i = 0; i <= 4; i++) { line((i / 4) * s, 0, (i / 4) * s, s, 'rgba(130,125,160,0.55)'); line(0, (i / 4) * s, s, (i / 4) * s, 'rgba(130,125,160,0.55)'); }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(150,120,180,0.5)'; g.fillRect((i / 4) * s - 7, (j / 4) * s - 7, 14, 14); }
    } else if (kind === 'paint') {
      // 茎。水彩のむらと、長さにそう鉛筆の筋、紙の目
      for (let i = 0; i < 70; i++) {
        const x = r() * s, y = r() * s, q = 22 + r() * 44, c = r() < 0.5 ? '70,116,80' : '255,255,240';
        for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
          g.save(); g.translate(x + dx, y + dy); g.scale(3.2, 0.7);
          const a = g.createRadialGradient(0, 0, 0, 0, 0, q); a.addColorStop(0, `rgba(${c},0.17)`); a.addColorStop(0.5, `rgba(${c},0.08)`); a.addColorStop(1, `rgba(${c},0)`); g.fillStyle = a; g.fillRect(-q, -q, q * 2, q * 2); g.restore();
        }
      }
      for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, l = 80 + r() * 260; for (const dx of [-s, 0]) line(x + dx, y, x + dx + l, y + (r() - 0.5) * 7, `rgba(56,50,66,${0.2 + r() * 0.3})`, 1 + r() * 1.4); }
      grain(g, s, s, r, 5000);
    } else {
      for (let i = 0; i <= 2; i++) { line((i / 2) * s, 0, (i / 2) * s, s, 'rgba(110,70,90,0.6)'); line(0, (i / 2) * s, s, (i / 2) * s, 'rgba(110,70,90,0.6)'); }
      // 目地の交わりに四角の象嵌
      for (const [x, y] of [[0, 0], [s / 2, 0], [0, s / 2], [s / 2, s / 2], [s, 0], [s, s / 2], [0, s], [s / 2, s], [s, s]]) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { g.fillStyle = (i + j) % 2 ? '#9a5a86' : '#6e8a72'; g.fillRect(x + i * 17 - 7, y + j * 17 - 7, 14, 14); }
    }
  });
}

const FLOOR = { street: ['stone', '#77677e'], slope: ['stone', '#736278'], gutter: ['stone', '#665a78'], step: ['stone', '#8c7c90'], hall: ['board', '#85574a'], beam: ['board', '#7a5040'], white: ['white', '#b2b0da'], gallery: ['board', '#8a6458'], stem: ['paint', '#8fae7c'], sill: ['sill', '#d9b8b4'] };
const floorMats = {};
const floorSurface = (map, color, kind) => {
  const o = { map, vertexColors: true, side: THREE.DoubleSide };
  if (kind === 'stone') return kiji.stone(color, { ...o, bumpMap: map, bumpScale: 1.1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.14, tone: 0.04, bump: 0.3, wear: 0, dirt: '#4a4458' });
  if (kind === 'board') return kiji.wood(color, { ...o, bumpMap: map, bumpScale: 0.6, roughness: 0.34, clearcoat: 0.6, scale: 0.3, tone: 0.03, rough: 0.1, bump: 0.08, wear: 0, up: 1, dirt: '#5a3c44' });
  if (kind === 'white') return kiji.plaster(color, { ...o, roughness: 0.42, clearcoat: 0.4, scale: 0.9, tone: 0.025, rough: 0.2, bump: 0.08, dirt: '#d8d4e4' });
  if (kind === 'paint') return new THREE.MeshLambertMaterial({ ...o, color }); // 絵の中の床は平らに塗る
  return kiji.marble(color, { ...o, roughness: 0.2, scale: 0.35, tone: 0.08, bump: 0.05, wear: 0, dirt: '#c0a0b8' });
};

// 丸い敷石
function cobbles(g, s, r) {
  g.fillStyle = '#5c4650'; g.fillRect(0, 0, s, s);
  const n = 8, q = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i <= n; i++) {
    const x = i * q + (j % 2) * q * 0.5 - q * 0.5 + (r() - 0.5) * 10, y = j * q + (r() - 0.5) * 4, v = Math.floor(186 + r() * 62);
    for (const dx of [-s, 0, s]) {
      const p = g.createRadialGradient(x + dx + q * 0.38, y + q * 0.32, q * 0.05, x + dx + q * 0.5, y + q * 0.5, q * 0.68);
      p.addColorStop(0, `rgb(${v + 14},${v + 8},${v + 6})`); p.addColorStop(0.75, `rgb(${v - 8},${v - 16},${v - 12})`); p.addColorStop(1, `rgb(${v - 40},${v - 52},${v - 44})`);
      g.fillStyle = p; g.beginPath(); g.roundRect(x + dx + 2.5, y + 2.5, q - 5 - r() * 7, q - 5, q * 0.22); g.fill();
    }
  }
}

let deckMap;
const planks = () => (deckMap ||= floorTex('board'));

// 生地の材質。色は頂点の色で付ける
function litMats(extra = {}) {
  const o = { vertexColors: true, side: THREE.DoubleSide, ...extra };
  const cob = (grains.cobble ||= canvasTex(512, (g, s) => cobbles(g, s, rng(3))));
  return {
    stone: kiji.stone('#ffffff', { ...o, roughness: 0.6, scale: 0.55, tone: 0.22 }),
    ground: kiji.stone('#ffffff', { ...o, map: cob, bumpMap: cob, bumpScale: 4, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, tone: 0.04, bump: 0.3, wear: 0, dirt: '#4a4458' }),
    // 図書室の床。艶を消して、灯りが白い点にならないようにする
    matdeck: kiji.wood('#ffffff', { ...o, map: planks(), roughness: 0.66, clearcoat: 0.08, clearcoatRoughness: 0.5, scale: 0.3, tone: 0.03, rough: 0.1, bump: 0.08, wear: 0, up: 1, dirt: '#5a3c44' }),
    deck: kiji.wood('#ffffff', { ...o, map: planks(), roughness: 0.32, clearcoat: 0.6, scale: 0.3, tone: 0.03, rough: 0.1, bump: 0.08, wear: 0, up: 1, dirt: '#5a3c44' }),
    wood: kiji.wood('#ffffff', { ...o, roughness: 0.34, clearcoat: 0.6, up: 1, scale: 0.45 }),
    lacquer: kiji.wood('#ffffff', { ...o, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, tone: 0.14, bump: 0.2, wear: 2.2, up: 1, scale: 0.5, dirt: '#0a060c' }),
    // 椅子。鏡のような艶は、細い横木の上で白い粒になる
    satin: kiji.wood('#ffffff', { ...o, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45, tone: 0.14, rough: 0, bump: 0, wear: 2.2, up: 1, scale: 0.5, dirt: '#0a060c' }),
    plaster: kiji.plaster('#ffffff', { ...o, scale: 0.9, tone: 0.04, rough: 0.25, bump: 0.12, wear: 0, dirt: '#c4bccc' }),
    cloth: kiji.cloth('#ffffff', { ...o, scale: 1.1, tone: 0.28 }),
    book: kiji.cloth('#ffffff', { ...o, roughness: 0.62, sheen: 0.25, scale: 1.3, tone: 0.2, wear: 1.4 }),
    brass: kiji.brass('#ffffff', { ...o, roughness: 0.3 }),
    glaze: kiji.glaze('#ffffff', o),
  };
}
const LIT = new Set(['stone', 'ground', 'deck', 'matdeck', 'wood', 'lacquer', 'satin', 'plaster', 'cloth', 'book', 'brass', 'glaze']);
let lit;

// ぼんやりした光と影
const soft = {};
const softTex = (name) => (soft[name] ||= canvasTex(256, (g, s) => {
  g.clearRect(0, 0, s, s);
  if (name === 'pool') {
    const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,0.55)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(0, 0, s, s);
  } else if (name === 'beam') {
    // 両ふちと先が消える光の帯
    const q = g.createLinearGradient(0, 0, s, 0);
    for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(255,255,255,${Math.sin((i / 8) * Math.PI) ** 2})`);
    g.fillStyle = q; g.fillRect(0, 0, s, s);
    const f = g.createLinearGradient(0, 0, 0, s);
    f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(0.12, 'rgba(0,0,0,1)'); f.addColorStop(0.55, 'rgba(0,0,0,0.6)'); f.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, s, s);
  } else if (name === 'streak') {
    // 濡れた石に映る灯り。横の切れ目が入る
    const r = rng(8);
    for (let y = 0; y < s; y += 5) {
      const k = Math.sin((y / s) * Math.PI) ** 1.4, w = s * (0.14 + r() * 0.28) * (0.4 + k), x = s / 2 + (r() - 0.5) * 30;
      const q = g.createLinearGradient(x - w, 0, x + w, 0);
      q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, `rgba(255,255,255,${k * (0.45 + r() * 0.55)})`); q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q; g.fillRect(x - w, y, w * 2, 2.5 + r() * 2);
    }
  } else {
    // 格子の窓から落ちた光
    g.filter = 'blur(3px)';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) {
      g.fillStyle = `rgba(255,255,255,${0.95 - j * 0.12})`;
      g.fillRect(j * (s / 7) + 4, s * (0.16 + i * 0.24), s / 7 - 8, s * 0.2);
    }
  }
}));
const sheetGeo = new THREE.PlaneGeometry(1, 1);
function sheet(g, tex, color, opacity, w, h, at, yaw = 0, add = true) {
  const m = new THREE.Mesh(sheetGeo, new THREE.MeshBasicMaterial({ map: softTex(tex), color, opacity, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }));
  m.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ'); m.scale.set(w, h, 1); m.position.set(...at); m.userData.fx = true; g.add(m); return m;
}
const shadow = (g, x, y, z, w, h = w, o = 0.55) => sheet(g, 'pool', '#140a1c', o, w, h, [x, y, z], 0, false);
function halo(g, at, size, color, opacity = 0.6) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('pool'), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.position.set(...at); m.scale.set(size, size, 1); m.userData.fx = true; g.add(m); return m;
}
// 灯りの足元の光だまりと、手前へ伸びる映りこみ。h は地面からの灯りの高さ
function wet(g, x, y, z, h, color, w, o = 0.8) {
  const k = 1.15 * h * Math.SQRT1_2;
  sheet(g, 'streak', color, o, w, h * 1.5 + 1, [x + k, y + 0.04, z + k], Math.PI / 4);
}

const floorMat = (name) => {
  if (floorMats[name]) return floorMats[name];
  if (name === 'leaf' || name === 'seed') return (floorMats[name] = new THREE.MeshBasicMaterial({ visible: false }));
  const [kind, color] = FLOOR[name] || ['sill', '#c9a39a'];
  const mat = floorSurface(floorTex(kind), color, kind);
  if (name === 'gallery') Object.assign(mat, { roughness: 0.56, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  return (floorMats[name] = mat);
};

const grains = {};
const MATERIAL = {
  stone: ['#b4664c', '#a25a4a', '#9c5648', '#874a3e', '#6f3c38', '#6e3f38', '#d29a7c', '#7c463c', '#a9664a', '#8d7390', '#a994ac', '#5c2f30', '#6e5266', '#7b4438'],
  wood: ['#3a2a34', '#8a522e', '#6e3e26', '#c8894c', '#a5683a', '#4a2a1e', '#3a2018', '#7a4c30', '#4a2f38', '#7a4a2e', '#3a2216', '#4c2c22', '#6e4a48'],
  lacquer: ['#271b2e', '#2e2034', '#59435a', '#3c2c42', INK, '#2a222c', '#1c141e', '#3a2c40'],
  plaster: [CREAM, '#b79aa0', '#c6a8a8', '#f8f4ee', '#d9d3e2', '#a89cbc', SILVER, '#d9d0c0', '#3b2a46', '#3d2b4c', '#342745'],
  cloth: ['#4a3050', '#4b3558', '#6e4a66', '#4f6e58', '#8a4a5c'],
};
const KIND = new Map(Object.entries(MATERIAL).flatMap(([k, list]) => list.map((c) => [c.toLowerCase(), k])));

// 場面ごとに形をためて、材質ごとに 1 つにまとめる
class Painter {
  constructor() { this.bins = {}; }
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    let bin = o.bin || KIND.get(String(color).toLowerCase()) || 'flat';
    if ((this.plain || this.matte) && bin === 'lacquer') bin = 'satin';
    const isLit = LIT.has(bin);
    const p = g.attributes.position, n = g.attributes.normal, col = C(color).clone(), a = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
    // 石と本は灰に寄せて、鮮やかな色を主役だけに残す
    if (!o.bin && (KIND.get(String(color).toLowerCase()) === 'stone' || o.muted)) col.lerp(new THREE.Color('#7e7488'), o.muted ? 0.35 : 0.42);
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); }
    for (let i = 0; i < p.count; i++) {
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), shade = isLit ? 1 : o.flat ? 1.05 : 0.72 + 0.34 * Math.abs(ny) + 0.22 * nx - 0.14 * nz,
        k = shade * (high - low > 1.5 && !o.bin ? 0.7 + 0.34 * clamp((p.getY(i) - low) / Math.min(5, high - low)) : 1);
      a.set([col.r * k, col.g * k, col.b * k], i * 3);
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      uv.set(ay >= ax && ay >= az ? [p.getX(i) / 7, p.getZ(i) / 7] : ax > az ? [p.getZ(i) / 7, p.getY(i) / 7] : [p.getX(i) / 7, p.getY(i) / 7], i * 2);
    }
    if (g === geo) g = g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'kEdge') g.deleteAttribute(k);
    if (isLit && !g.attributes.kEdge) g.setAttribute('kEdge', new THREE.BufferAttribute(new Float32Array(p.count * 4), 4));
    if (!isLit) g.deleteAttribute('kEdge');
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    (this.bins[bin] ||= []).push(g);
    return this;
  }
  box(x, y, z, w, h, d, color, o) { const g = kiji.edge(new THREE.BoxGeometry(w, h, d)); g.translate(x, y, z); return this.add(g, color, o); }
  beam(a, b, t, color, o) {
    const d = V3(...b).sub(V3(...a)), len = d.length(), g = kiji.edge(new THREE.BoxGeometry(t, len, t));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(g, color, o);
  }
  tube(pts, r, color, seg = 24, o) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, 5), color, o); }
  quad(a, b, c, d, color, o) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3)); g.computeVertexNormals();
    return this.add(g, color, Object.assign({ flat: true }, o));
  }
  // 平らな形。pts は [x, y] の列。at と yaw で立て、lay なら床に寝かせる
  shape(pts, color, at, yaw = 0, o = {}) {
    const g = new THREE.ShapeGeometry(pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), o.curve || 12);
    if (o.lay) g.rotateX(-Math.PI / 2);
    g.rotateY(yaw); g.translate(...at);
    return this.add(g, color, Object.assign({ flat: true }, o));
  }
  build(mats) {
    const group = new THREE.Group();
    for (const [k, list] of Object.entries(this.bins)) {
      const mat = mats[k] || (lit ||= litMats())[k];
      const m = new THREE.Mesh(mergeGeometries(list), mat); if (k === 'glass' || k === 'light') m.userData.fx = true; else if (LIT.has(k)) { m.receiveShadow = true; } group.add(m); }
    return group;
  }
}

const zoneMats = (wash) => ({
  flat: new THREE.MeshBasicMaterial({ map: wash, vertexColors: true, side: THREE.DoubleSide }),
  glass: new THREE.MeshBasicMaterial({ map: wash, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.6, depthWrite: false }),
  light: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }),
  clean: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
});

const ellipse = (rx, ry, n = 24) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * rx, Math.sin((i / n) * TAU) * ry]);
const leafShape = (len, w) => { const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.quadraticCurveTo(-len * 0.12, w, len / 2, 0); s.quadraticCurveTo(-len * 0.12, -w, -len / 2, 0); return s; };

// 丸い頭の中に、椀のように重なる花びら。半径 1 の座標で、奥から手前の順
const curve = (...d) => { const sh = new THREE.Shape(); sh.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 6) sh.bezierCurveTo(...d.slice(i, i + 6)); return sh.getPoints(10).map((q) => [q.x, q.y]); };
const PETALS = [
  ['#f0bcc4', curve(-1.02, 0.05, -1.02, 0.72, -0.6, 0.98, 0, 0.98, 0.6, 0.98, 1.02, 0.7, 1.02, 0.05, 1.02, -0.62, 0.6, -0.94, 0, -0.94, -0.6, -0.94, -1.02, -0.62, -1.02, 0.05)],
  ['#e79db0', curve(-0.74, 0.34, -0.62, 0.96, 0.08, 1.04, 0.34, 0.62, 0.02, 0.76, -0.46, 0.66, -0.74, 0.34)],
  ['#d7889e', curve(0.04, 0.68, 0.46, 1.02, 0.98, 0.62, 0.88, 0.08, 0.7, 0.52, 0.42, 0.68, 0.04, 0.68)],
  ['#d7688a', curve(-0.98, 0.18, -0.98, -0.66, -0.46, -0.93, 0, -0.93, 0.55, -0.93, 0.98, -0.55, 0.98, 0.22, 0.76, -0.36, 0.36, -0.64, -0.05, -0.64, -0.5, -0.64, -0.86, -0.3, -0.98, 0.18)],
  ['#e3829e', curve(-0.74, 0.26, -0.76, -0.36, -0.36, -0.64, 0.05, -0.64, 0.46, -0.64, 0.78, -0.3, 0.72, 0.32, 0.52, -0.15, 0.26, -0.37, -0.02, -0.37, -0.35, -0.37, -0.62, -0.1, -0.74, 0.26)],
  ['#c4486e', curve(-0.62, 0.52, -0.78, 0.02, -0.48, -0.37, -0.02, -0.39, -0.3, -0.18, -0.42, 0.14, -0.28, 0.42, -0.38, 0.52, -0.5, 0.55, -0.62, 0.52)],
  ['#d7688a', curve(0.64, 0.5, 0.78, 0.02, 0.46, -0.37, -0.02, -0.39, 0.3, -0.18, 0.42, 0.14, 0.28, 0.42, 0.38, 0.52, 0.5, 0.54, 0.64, 0.5)],
  ['#c4486e', curve(-0.38, 0.34, -0.36, 0.68, 0.22, 0.74, 0.4, 0.38, 0.12, 0.52, -0.16, 0.52, -0.38, 0.34)],
];
// at(u, v, w) は壁の上の点、face は形を壁へ立てる yaw
function bloom(p, at, size, yaw, bin = 'flat', lead = INK) {
  PETALS.forEach(([color, pts], i) => {
    const q = pts.map(([u, v]) => [u * size, v * size]);
    p.shape(q, color, at(0, 0, i * 0.012), yaw, { bin });
    p.tube(q.map(([u, v]) => at(u, v, i * 0.012 + 0.015)), Math.max(0.022, size * 0.017), lead, q.length * 2);
  });
}
// 小さな正方形を 3 × 3
function squares(p, at, q, yaw, color = '#7a5c9c') {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) p.shape([[-q / 2, -q / 2], [q / 2, -q / 2], [q / 2, q / 2], [-q / 2, q / 2]], color, at(i * q * 1.45, j * q * 1.45, 0), yaw);
}
// 背の高い字。横棒は高い位置、丸い字の下に点
function lettering(p, at, h, color = INK) {
  const w = h * 0.34, L = (x, pts) => p.tube(pts.map(([u, v]) => at(x + u * w, v * h, 0)), h * 0.028, color, pts.length * 6);
  L(0, [[0, 0], [0, 0.5], [0, 1]]); L(0, [[0, 1], [0.8, 0.97], [0.95, 0.83], [0.75, 0.7], [0, 0.7]]); L(0, [[0.3, 0.7], [0.75, 0.4], [1, 0]]);
  const O = 1.6 * w; L(O, [[0.5, 1], [0.95, 0.86], [1, 0.66], [0.95, 0.46], [0.5, 0.34], [0.05, 0.46], [0, 0.66], [0.05, 0.86], [0.5, 1]]);
  for (const u of [0.25, 0.72]) L(O, [[u, 0.02], [u, 0.14]]);
  L(3.2 * w, [[0.95, 0.9], [0.5, 1], [0.08, 0.88], [0.2, 0.68], [0.8, 0.5], [0.95, 0.22], [0.55, 0], [0.02, 0.1]]);
  const E = 4.8 * w; L(E, [[0.95, 1], [0, 1], [0, 0.5], [0, 0], [0.95, 0]]); L(E, [[0, 0.72], [0.75, 0.72]]); L(E, [[0, 0.62], [0.75, 0.62]]);
}

// 縦の細長い窓。色ガラスと鉛の線
function tallWindow(p, x, y, z, yaw, w, h, glass, lead = INK) {
  const at = (u, v, out = 0) => [x + Math.cos(yaw) * u + Math.sin(yaw) * out, y + v, z - Math.sin(yaw) * u + Math.cos(yaw) * out];
  p.quad(at(-w / 2, 0), at(w / 2, 0), at(w / 2, h), at(-w / 2, h), glass);
  for (const u of [-w / 2, -w / 6, w / 6, w / 2]) p.beam(at(u, 0, 0.04), at(u, h, 0.04), LINE, lead);
  for (const v of [0, h * 0.62, h * 0.78, h]) p.beam(at(-w / 2, v, 0.04), at(w / 2, v, 0.04), LINE, lead);
  bloom(p, (u, v, o) => at(u, h * 0.7 + v, 0.07 + o), w * 0.34, yaw);
  p.tube([at(0, 0.1, 0.08), at(w * 0.08, h * 0.3, 0.08), at(-w * 0.04, h * 0.55, 0.08), at(0, h * 0.66, 0.08)], 0.04, TEAL, 16);
}

// 背の高い梯子の背の椅子。上は格子。幅と高さと座面の比は 41 : 141 : 45
const chairAt = (x, y, z, yaw) => (u, v, o = 0) => [x + Math.cos(yaw) * u + Math.sin(yaw) * o, y + v, z - Math.sin(yaw) * u + Math.cos(yaw) * o];
const GLINT = '#8e789e';
function cushion(p, at, v, o, w, d, yaw, color) {
  const g = p.plain ? new THREE.BoxGeometry(w, 0.2, d) : new RoundedBoxGeometry(w, 0.2, d, 1, 0.09); g.rotateY(yaw); g.translate(...at(0, v, o)); p.add(g, color, { bin: 'cloth' });
}
function tallBack(p, x, y, z, h, yaw, ink = '#271b2e', glint = false) {
  const k = h / 141, w = 41 * k, seat = 45 * k, d = 34 * k, t = 3.2 * k, at = chairAt(x, y, z, yaw);
  // 窓の光をひろう細い縁
  const edge = (a, b) => { if (glint) p.beam(a, b, 0.028, GLINT, { bin: 'flat' }); };
  for (const u of [-w / 2 + t, w / 2 - t]) { p.beam(at(u, 0, -d / 2), at(u, h, -d / 2), t, ink); p.beam(at(u, 0, d / 2), at(u, seat, d / 2), t, ink); p.beam(at(u, seat * 0.28, -d / 2), at(u, seat * 0.28, d / 2), t * 0.6, ink); edge(at(u - t / 2, seat, -d / 2 + t / 2), at(u - t / 2, h, -d / 2 + t / 2)); edge(at(u - t / 2, 0, d / 2 + t / 2), at(u - t / 2, seat, d / 2 + t / 2)); }
  p.box(...at(0, seat - t * 0.4, 0), 0.01, 0.01, 0.01, ink);
  p.beam(at(-w / 2, seat - t * 0.6, -d / 2), at(w / 2, seat - t * 0.6, -d / 2), t, ink);
  cushion(p, at, seat, t / 2, w * 0.92, d + t, yaw, '#6e4a66');
  p.beam(at(-w / 2, seat - t, d / 2 + t / 2), at(w / 2, seat - t, d / 2 + t / 2), t * 1.3, ink); edge(at(-w / 2, seat - t * 0.35, d / 2 + t * 1.2), at(w / 2, seat - t * 0.35, d / 2 + t * 1.2));
  p.beam(at(-w / 2, seat * 0.28, 0), at(w / 2, seat * 0.28, 0), t * 0.6, ink);
  const slat = (v) => { p.beam(at(-w / 2, v, -d / 2), at(w / 2, v, -d / 2), t * 0.85, ink); edge(at(-w / 2 + t, v + t * 0.43, -d / 2 + t * 0.45), at(w / 2 - t, v + t * 0.43, -d / 2 + t * 0.45)); };
  for (let v = seat + 9 * k; v < h - 29 * k; v += 7.4 * k) slat(v);
  const top = h - 27 * k;
  for (let i = 0; i <= 4; i++) slat(top + i * 6.6 * k);
  for (const u of [-w * 0.24, 0, w * 0.24]) { p.beam(at(u, top, -d / 2), at(u, top + 26.4 * k, -d / 2), t * 0.75, ink); edge(at(u - t * 0.38, top, -d / 2 + t * 0.4), at(u - t * 0.38, top + 26.4 * k, -d / 2 + t * 0.4)); }
}
function ovalBack(p, x, y, z, h, yaw, ink = '#271b2e', glint = false) {
  const k = h / 137, w = 48 * k, seat = 46 * k, d = 40 * k, t = 3.6 * k, at = chairAt(x, y, z, yaw);
  const edge = (a, b) => { if (glint) p.beam(a, b, 0.028, GLINT, { bin: 'flat' }); };
  for (const u of [-w * 0.4, w * 0.4]) { p.beam(at(u, 0, -d / 2), at(u, h - 3 * k, -d / 2), t, ink); p.beam(at(u, 0, d / 2), at(u, seat, d / 2), t, ink); edge(at(u - t / 2, 0, d / 2 + t / 2), at(u - t / 2, seat, d / 2 + t / 2)); edge(at(u - t / 2, seat, -d / 2 + t / 2), at(u - t / 2, h - 16 * k, -d / 2 + t / 2)); }
  cushion(p, at, seat, 0, w * 0.9, d, yaw, '#6e4a66');
  p.beam(at(-w * 0.4, seat - t, d / 2), at(w * 0.4, seat - t, d / 2), t * 1.2, ink); edge(at(-w * 0.4, seat - t * 0.4, d / 2 + t * 0.62), at(w * 0.4, seat - t * 0.4, d / 2 + t * 0.62));
  p.beam(at(0, seat, -d / 2), at(0, h - 20 * k, -d / 2), w * 0.28, ink);
  for (const u of [-w * 0.14, w * 0.14]) edge(at(u, seat, -d / 2 + w * 0.14), at(u, h - 22 * k, -d / 2 + w * 0.14));
  // 笠木の楕円。中に飛ぶ鳥の形の抜き
  const o = new THREE.Shape(); o.absellipse(0, 0, w * 0.62, 11 * k, 0, TAU, false, 0);
  const bird = new THREE.Path(), b = (u, v) => [u * w * 0.28, v * 9 * k];
  bird.moveTo(...b(-1, 0.45)); bird.quadraticCurveTo(...b(-0.4, 0.5), ...b(0, -0.05)); bird.quadraticCurveTo(...b(0.4, 0.5), ...b(1, 0.45)); bird.quadraticCurveTo(...b(0.4, 0.05), ...b(0, -0.7)); bird.quadraticCurveTo(...b(-0.4, 0.05), ...b(-1, 0.45)); o.holes.push(bird);
  const g = new THREE.ExtrudeGeometry(o, { depth: t, bevelEnabled: true, bevelSize: t * 0.25, bevelThickness: t * 0.25, bevelSegments: 2, curveSegments: 40 });
  g.rotateY(yaw); g.translate(...at(0, h - 11 * k, -d / 2)); p.add(g, ink);
  if (glint) p.tube(Array.from({ length: 25 }, (_, i) => at(Math.cos((i / 24) * Math.PI) * w * 0.63, h - 11 * k + Math.sin((i / 24) * Math.PI) * 11.4 * k, -d / 2 + t)), 0.022, GLINT, 48, { bin: 'flat' });
}

// 石の家の壁。窓が並ぶ。yaw は壁の向き
function house(p, x, y, z, w, h, yaw, r, stone, share = 0.35, shine = null) {
  const at = (u, v, out = 0) => [x + Math.cos(yaw) * u + Math.sin(yaw) * out, y + v, z - Math.sin(yaw) * u + Math.cos(yaw) * out];
  p.quad(at(-w / 2, 0), at(w / 2, 0), at(w / 2, h), at(-w / 2, h), stone);
  for (let v = 0.9; v < h; v += 0.9) p.beam(at(-w / 2, v, 0.01), at(w / 2, v, 0.01), 0.035, '#7b4438');
  p.beam(at(-w / 2, h, 0.15), at(w / 2, h, 0.15), 0.34, '#6e3f38'); p.beam(at(-w / 2, 0, 0.04), at(-w / 2, h, 0.04), LINE, INK);
  const n = Math.floor(w / 2.1);
  for (let i = 0; i < n; i++) for (let v = 1.5; v + 2 < h; v += 3) {
    const u = -w / 2 + (w / n) * (i + 0.5), warm = r() < share, c = warm ? (r() < 0.5 ? '#ffd39a' : '#f4b7a6') : '#535775';
    p.quad(at(u - 0.5, v, 0.05), at(u + 0.5, v, 0.05), at(u + 0.5, v + 1.8, 0.05), at(u - 0.5, v + 1.8, 0.05), c);
    if (warm && shine) shine(at(u, v + 0.9, 0.3), v + 0.9);
    for (const d of [-0.5, 0, 0.5]) p.beam(at(u + d, v, 0.09), at(u + d, v + 1.8, 0.09), 0.06, INK);
    for (const d of [0, 1.25, 1.8]) p.beam(at(u - 0.5, v + d, 0.09), at(u + 0.5, v + d, 0.09), 0.06, INK);
    p.beam(at(u - 0.66, v - 0.08, 0.14), at(u + 0.66, v - 0.08, 0.14), 0.18, '#d29a7c');
  }
  // 煙突
  for (let i = 0; i < n; i += 2) { const u = -w / 2 + (w / n) * i + 0.9; p.quad(at(u - 0.5, h, -0.1), at(u + 0.5, h, -0.1), at(u + 0.5, h + 1.3, -0.1), at(u - 0.5, h + 1.3, -0.1), '#7c463c'); for (const d of [-0.28, 0, 0.28]) p.beam(at(u + d, h + 1.3, -0.1), at(u + d, h + 1.75, -0.1), 0.17, '#a9664a'); }
}

// 遠くの屋根の連なり
function roofs(p, x0, x1, y, z, h, color, r) {
  for (let x = x0; x < x1;) {
    const w = 2 + r() * 2.6, t = h + r() * 2.4;
    p.shape([[0, 0], [w, 0], [w, t], [w * 0.5, t + w * 0.34], [0, t]], color, [x, y, z]);
    for (let i = 0; i < 2 + r() * 2; i++) p.quad([x + 0.3 + i * 0.3, y + t, z + 0.02], [x + 0.5 + i * 0.3, y + t, z + 0.02], [x + 0.5 + i * 0.3, y + t + 1.2, z + 0.02], [x + 0.3 + i * 0.3, y + t + 1.2, z + 0.02], color);
    for (let i = 0; i < 3; i++) if (r() < 0.5) { const u = x + 0.4 + r() * (w - 1), v = y + 1 + r() * (t - 2); p.quad([u, v, z + 0.05], [u + 0.28, v, z + 0.05], [u + 0.28, v + 0.45, z + 0.05], [u, v + 0.45, z + 0.05], '#e9bd96'); }
    x += w;
  }
}

// 傘をさして歩く人。顔と普段の服
// 傘をさして立つ人。正面は +z で作り、置くときに向きを変える。濡れた石に姿が映る
function walker(p, g, x, y, z, coat, umbrella) {
  const q = new Painter(), S = 1.25, cloth = { bin: 'cloth' }, dark = '#2f2a3a', SKIN = '#efc7a8';
  const tint = (c, k) => '#' + C(c).multiplyScalar(k).getHexString();
  const ball = (at, r, color, sx = 1, sy = 1, sz = 1, o = cloth) => { const s = new THREE.SphereGeometry(r, 18, 12); s.scale(sx, sy, sz); s.translate(...at); q.add(s, color, o); };
  // 格子の面。smooth な法線を付ける
  const surface = (f, nu, nv, color, o = cloth) => {
    const pos = [], index = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...f(i / nu, j / nv));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = i * (nv + 1) + j; index.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setIndex(index); s.computeVertexNormals(); q.add(s, color, o);
  };
  for (const s of [-1, 1]) { q.tube([[s * 0.13, 0.06, 0], [s * 0.11, 0.4, 0], [s * 0.1, 0.75, 0]], 0.075, dark, 6, cloth); ball([s * 0.13, 0.07, 0.06], 0.11, '#3a2430', 0.9, 0.65, 1.5); }
  // コート。裾はひだで波打つ
  const profile = [[0.5, 0.47], [0.62, 0.43], [0.9, 0.31], [1.12, 0.23], [1.32, 0.29], [1.5, 0.31], [1.6, 0.22], [1.68, 0.08]];
  const fold = (a, v) => 1 + 0.11 * Math.sin(a * 9) * (1 - clamp(v * 2.2));
  surface((u, v) => {
    const a = u * TAU, k = v * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(k)), f = k - i;
    const h = profile[i][0] + (profile[i + 1][0] - profile[i][0]) * f, r = (profile[i][1] + (profile[i + 1][1] - profile[i][1]) * f) * fold(a, v);
    return [Math.sin(a) * r * 1.05, h + (v === 0 ? 0.035 * Math.sin(a * 9) : 0), Math.cos(a) * r * 0.78];
  }, 72, 21, coat);
  surface((u, v) => { const a = u * TAU, r = 0.46 * v * fold(a, 0); return [Math.sin(a) * r * 1.05, 0.52, Math.cos(a) * r * 0.78]; }, 72, 1, tint(coat, 0.4));
  q.tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * TAU; return [Math.sin(a) * 0.25, 1.12, Math.cos(a) * 0.19]; }), 0.035, tint(coat, 0.55), 48, cloth);
  q.tube([[0, 1.68, 0.06], [0, 1.4, 0.245], [0, 1.14, 0.19], [0, 0.85, 0.265], [0, 0.56, 0.37]], 0.022, tint(coat, 1.5), 24, cloth);
  for (const h of [1.42, 1.27, 0.98]) ball([0.07, h, h > 1.1 ? 0.235 : 0.245], 0.032, '#e8d8b8');
  for (const s of [-1, 1]) q.tube([[s * 0.02, 1.62, 0.16], [s * 0.17, 1.55, 0.2], [s * 0.15, 1.66, 0.08]], 0.045, tint(coat, 1.35), 10, cloth);
  // 肩と腕。右手は傘の柄を持つ
  const arm = (pts) => { q.tube(pts.slice(0, 3), 0.09, tint(coat, 0.92), 12, cloth); ball(pts[0], 0.115, coat, 1.1); ball(pts[2], 0.09, tint(coat, 0.92)); ball(pts[3], 0.07, SKIN); };
  arm([[-0.28, 1.5, 0], [-0.43, 1.18, 0], [-0.43, 0.9, 0.08], [-0.43, 0.79, 0.09]]);
  arm([[0.28, 1.5, 0], [0.47, 1.15, 0.12], [0.3, 1.34, 0.34], [0.22, 1.42, 0.36]]);
  // 頭
  q.tube([[0, 1.62, 0], [0, 1.76, 0]], 0.075, SKIN, 3, cloth);
  ball([0, 1.9, 0.02], 0.2, SKIN, 0.95, 1.08);
  const hair = new THREE.SphereGeometry(0.225, 24, 14, 0, TAU, 0, Math.PI * 0.6); hair.rotateX(-0.55); hair.translate(0, 1.92, 0); q.add(hair, '#4a302a', cloth);
  ball([0, 1.84, -0.19], 0.11, '#4a302a');
  for (const s of [-1, 1]) ball([s * 0.07, 1.9, 0.21], 0.022, INK, 1, 1.2, 0.5);
  // 傘。8 本の骨の間で布が張る
  const top = [0.16, 2.86, 0.08], R = 1, ribs = 8;
  const canopy = (a, u, f) => { const sag = Math.sin(Math.PI * f), r = R * u * (1 - 0.09 * sag * u); return [top[0] + Math.sin(a) * r, top[1] - 0.46 * u * u + 0.1 * sag * u * u * u - 0.035 * sag * Math.sin(Math.PI * u), top[2] + Math.cos(a) * r]; };
  for (let k = 0; k < ribs; k++) {
    const a0 = (k / ribs) * TAU, da = TAU / ribs;
    surface((u, f) => canopy(a0 + f * da, u, f), 8, 8, tint(umbrella, k % 2 ? 1.16 : 0.92));
    q.tube([0, 0.25, 0.5, 0.75, 1, 1.07].map((u) => { const c = canopy(a0, u, 0); return [c[0], c[1] + 0.018, c[2]]; }), 0.018, INK, 16, { bin: 'clean' });
    q.tube([canopy(a0, 0.62, 0), [top[0], top[1] - 0.55, top[2]]], 0.012, '#8a8090', 1, { bin: 'clean' });
  }
  q.tube([[0.22, 1.3, 0.37], [0.22, 1.42, 0.36], [top[0], top[1] + 0.02, top[2]]], 0.028, INK, 8, { bin: 'clean' });
  q.tube([[0.22, 1.3, 0.37], [0.22, 1.19, 0.39], [0.22, 1.18, 0.47], [0.22, 1.26, 0.49]], 0.032, '#7a4c30', 12, { bin: 'wood' });
  q.tube([top, [top[0], top[1] + 0.17, top[2]]], 0.022, INK, 2, { bin: 'clean' });
  // まとめて向きと大きさを合わせ、映りは手前の地面へ倒して写す
  const mirror = [];
  for (const [bin, list] of Object.entries(q.bins)) for (const geo of list) {
    geo.scale(S, S, S); geo.rotateY(Math.PI / 4); geo.translate(x, y, z); (p.bins[bin] ||= []).push(geo);
    const m = new THREE.BufferGeometry(), a = geo.attributes.position.clone(), c = geo.attributes.color.clone();
    for (let i = 0; i < a.count; i++) {
      const h = a.getY(i) - y, wave = Math.sin(h * 11) * 0.05 * h;
      a.setXYZ(i, a.getX(i) + h * 0.62 + wave, y + 0.035, a.getZ(i) + h * 0.62 - wave);
      const k = 1 - 0.3 * clamp(h / 3.6); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    }
    m.setAttribute('position', a); m.setAttribute('color', c); mirror.push(m);
  }
  const image = new THREE.Mesh(mergeGeometries(mirror), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.5, depthFunc: THREE.LessDepth }));
  image.userData.fx = true; g.add(image);
}

function lamp(p, x, y, z, h) {
  p.beam([x, y, z], [x, y + h, z], 0.12, INK);
  for (const [a, b] of [[-0.32, 0], [0.32, 0], [0, -0.32], [0, 0.32]]) p.beam([x + a, y + h, z + b], [x + a, y + h + 0.75, z + b], 0.07, INK);
  p.box(x, y + h + 0.37, z, 0.55, 0.6, 0.55, '#ffd9a0', { flat: true }).box(x, y + h + 0.82, z, 0.85, 0.12, 0.85, INK).box(x, y + h - 0.02, z, 0.6, 0.08, 0.6, INK);
  p.beam([x - 0.55, y + h - 0.5, z], [x + 0.55, y + h - 0.5, z], 0.06, INK);
}

// 1: 雨あがりの石の街
function street(p, g, anim, r) {
  p.quad([-2, -3.2, -2], [90, -3.2, -2], [90, -3.2, 90], [-2, -3.2, 90], '#5c5474', { bin: 'ground' });
  // 坂と踊り場の下の石垣
  for (const [x0, x1, z0, z1, h] of [[28, 34, 37, 43, 0], [26, 33, 26, 30, 1.5]]) {
    p.quad([x0, -3.2, z1], [x1, -3.2, z1], [x1, h - 0.4, z1], [x0, h - 0.4, z1], '#874a3e'); p.quad([x1, -3.2, z0], [x1, -3.2, z1], [x1, h - 0.4, z1], [x1, h - 0.4, z0], '#6f3c38');
    for (let v = -2.4; v < h - 0.5; v += 0.8) { p.beam([x0, v, z1 + 0.02], [x1, v, z1 + 0.02], 0.04, '#5c2f30'); p.beam([x1 + 0.02, v, z0], [x1 + 0.02, v, z1], 0.04, '#4e2830'); }
  }
  const shine = (at, v) => { halo(g, at, 2.4, '#ffb26a', 0.3); if (v < 7) wet(g, at[0], -3.2, at[2], v * 0.85, v % 2 > 1 ? '#ffc078' : '#ff9a80', 1.1, 0.6); };
  house(p, 23, -3.2, 23.4, 20, 11.5, 0, r, '#b4664c', 0.45, shine);
  house(p, 38.5, -3.2, 22.4, 11, 9, 0.15, r, '#a25a4a', 0.4, shine);
  house(p, 23.6, -3.2, 37, 10, 4.6, Math.PI / 2, r, '#9c5648', 0.6, shine);
  // 通りの向こうの家並み
  for (const [z, w, h, c] of [[30, 16, 8.5, '#8e5450'], [45.5, 14, 10.5, '#9c5c50'], [60, 14, 7.5, '#84505a'], [75, 15, 9.5, '#8e5450']]) house(p, -0.5, -3.2, z, w, h, Math.PI / 2, r, c, 0.5);
  // 灯り、光だまり、映りこみ
  for (const [x, y, z, h] of [[26.2, 1.5, 25.6, 3.6], [26, -3.2, 40.5, 6.2], [17.2, 3, 23.6, 3.4], [35.5, -3.2, 29, 6.4]]) {
    halo(g, [x, y + h + 0.4, z], 3.6, '#ffc27a', 0.75);
    sheet(g, 'pool', '#ffa85a', 0.62, 5.6, 5.6, [x, y + 0.05, z]);
    wet(g, x, y, z, h * 0.75, '#ffc47e', 1.9, 0.95);
  }
  for (const [z, c] of [[22.6, '#8fd0b4'], [32.4, '#e8a8d8']]) { halo(g, [13.5, 6, z], 3, c, 0.3); sheet(g, 'streak', c, 0.7, 1.3, 4, [15.8, 3.05, z + 0.6], Math.PI / 2.6); }
  for (const [x, z] of [[36.2, 34.5], [25.6, 44]]) shadow(g, x, -3.14, z, 1.8);
  // 入り口。扉は黒い縁に色ガラス
  const door = (z) => { p.box(13.1, 5.6, z, 0.4, 5.2, 0.4, '#6e3f38'); };
  door(23.8); door(31.2);
  p.box(13.1, 8.4, 27.5, 0.5, 0.6, 8, '#6e3f38');
  p.quad([13.4, 6.55, 29.9], [13.4, 6.55, 25.1], [13.4, 8.5, 25.1], [13.4, 8.5, 29.9], '#d9d0c0');
  lettering(p, (u, v) => [13.46, 6.82 + v, 28.95 - u], 1.4);
  for (const z of [25.55, 29.55]) squares(p, (u, v) => [13.45, 7.5 + v, z - u], 0.14, Math.PI / 2);
  tallWindow(p, 13.2, 3, 22.6, Math.PI / 2, 1.3, 4.6, '#8fae9a');
  tallWindow(p, 13.2, 3, 32.4, Math.PI / 2, 1.3, 4.6, '#c8a7c4');
  roofs(p, 4, 46, -3.2, 13, 9, '#8d7390', r); roofs(p, -4, 52, -3.2, 4, 12.5, '#a994ac', r);
  lamp(p, 26.2, 1.5, 25.6, 3.6); lamp(p, 26, -3.2, 40.5, 6.2); lamp(p, 17.2, 3, 23.6, 3.4); lamp(p, 35.5, -3.2, 29, 6.4);
  walker(p, g, 36.2, -3.2, 34.5, '#5c6f8c', '#c4607a'); walker(p, g, 25.6, -3.2, 44, '#7a5a64', '#3f5a52');
  // 雨
  const n = 420, pos = new Float32Array(n * 6), seed = Array.from({ length: n }, () => [8 + r() * 34, r() * 18, 20 + r() * 28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#e8e4f6', transparent: true, opacity: 0.45, depthWrite: false })); rain.userData.fx = true; rain.frustumCulled = false; g.add(rain);
  anim.push((t) => {
    if (!g.visible) return;
    seed.forEach(([x, y, z], i) => { const v = ((y - t * 9) % 18 + 18) % 18 - 3; pos.set([x, v, z, x + 0.03, v + 0.5, z], i * 6); });
    geo.attributes.position.needsUpdate = true;
  });
}

// 2: 黒く背の高い背もたれの森
function forest(p, g, chairs, r, path, fades) {
  p.quad([-15, 2.6, -8], [60, 2.6, -8], [60, 2.6, 70], [-15, 2.6, 70], '#86604e', { bin: 'deck' });
  // 床に落ちる光の道。格子の影が横切る
  const pts = path.filter(([x, z]) => x <= 13 && x >= 1 && z >= 7.5 && z <= 28).map(([x, z]) => V3(x, 0, z));
  const road = new THREE.CatmullRomCurve3(pts), N = 90, side = (u) => { const t = road.getTangentAt(u); return V3(-t.z, 0, t.x); };
  for (let i = 0; i < N; i++) {
    const a = road.getPointAt(i / N), b = road.getPointAt((i + 1) / N), s = side(i / N), e = side((i + 1) / N);
    const at = (q, n, k, y = 3.015) => [q.x + n.x * k, y, q.z + n.z * k];
    p.quad(at(a, s, -1.15), at(a, s, 1.15), at(b, e, 1.15), at(b, e, -1.15), i % 6 === 0 ? '#73505a' : '#e8c9a6');
    for (const k of [-0.42, 0.42]) p.quad(at(a, s, k - 0.06, 3.03), at(a, s, k + 0.06, 3.03), at(b, e, k + 0.06, 3.03), at(b, e, k - 0.06, 3.03), '#73505a');
  }
  // 道ぞいの椅子は 1 脚ずつ持ち、玉の手前に来たら透かす
  chairs.forEach(([x, z], i) => {
    const q = new Painter(), h = 6.2 + r() * 0.5, yaw = Math.PI / 4 + (r() - 0.5) * 0.3;
    q.matte = true;
    (i === 2 ? ovalBack : tallBack)(q, x, 3, z, h, yaw, '#271b2e', true);
    stretchers(q, x, z, h, yaw, i === 2);
    const mats = { ...litMats({ transparent: true }), flat: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }) }, mesh = q.build(mats);
    g.add(mesh); const sh = shadow(g, x, 3.02, z, 3.4, 3.4, 0.7);
    fades.push({ x, z, h, meshes: mesh.children, sh, a: 1 });
  });
  // 窓から床に落ちる格子の光
  for (let z = 6; z < 34; z += 5.5) sheet(g, 'window', '#ffd9a4', 0.34, 15, 3.6, [5.5, 3.05, z], -0.22);
  for (let z = -4; z < 34; z += 5.5) halo(g, [-14, 11, z], 8, '#ffdcae', 0.38);
  for (let x = -9; x < 16; x += 5.5) halo(g, [x, 11, -7], 8, '#ffd0d8', 0.3);
  // 床の外に続く列と、影
  p.plain = true;
  for (let i = -6; i < 9; i++) for (let j = 0; j < 12; j++) {
    const x = i * 2.5 + (j % 2) * 1.2, z = 3 + j * 3, d = x + z;
    if (x > -0.8 || d > 30) continue;
    ((i + j) % 4 ? tallBack : ovalBack)(p, x, 2.6, z, 6 + r() * 1.4, Math.PI / 4, d < 12 ? '#59435a' : '#3c2c42');
    shadow(g, x, 2.63, z, 3, 3, 0.6);
  }
  // 奥の壁と細長い窓
  const wall = (a, b, c) => { p.quad([a[0], 2.6, a[1]], [b[0], 2.6, b[1]], [b[0], 22, b[1]], [a[0], 22, a[1]], c); };
  wall([-15, 36], [-15, -8], '#b79aa0'); wall([-15, -8], [20, -8], '#c6a8a8');
  for (let z = -4; z < 34; z += 5.5) tallWindow(p, -14.9, 5, z, Math.PI / 2, 1.5, 12, '#f6e3c2');
  for (let x = -9; x < 16; x += 5.5) tallWindow(p, x, 5, -7.9, 0, 1.5, 12, '#f2ddd0');
  for (let z = -2; z < 32; z += 5.5) p.shape([[-0.6, 0], [0.6, 0], [4.6, -7], [2.4, -7]], '#ffdcae', [-14.6, 8, z], Math.PI / 2, { bin: 'light' });
}

// 椅子の脚をつなぐ貫。当たりより外へ張り出すので、玉の頭より高く渡す
function stretchers(p, x, z, h, yaw, oval) {
  const k = h / (oval ? 137 : 141), u = oval ? 48 * k * 0.4 : 41 * k * 0.5 - 3.2 * k, o = (oval ? 40 : 34) * k / 2;
  const at = chairAt(x, 3, z, yaw), legs = [at(-u, 0.76, -o), at(u, 0.76, -o), at(u, 0.76, o), at(-u, 0.76, o)];
  legs.forEach((a, i) => { const b = legs[(i + 1) % 4]; p.beam(a, b, 0.11, '#34242e', { bin: 'cloth' }); p.beam([a[0], a[1] + 0.065, a[2]], [b[0], b[1] + 0.065, b[2]], 0.028, GLINT, { bin: 'flat' }); });
}

// 3: 白い部屋
function white(p, g, anim, r) {
  p.quad([-16, 1.2, -12], [40, 1.2, -12], [40, 1.2, 45], [-16, 1.2, 45], '#5c4a72', { bin: 'matdeck' });
  p.quad([-2.3, 2.6, -0.3], [8.2, 2.6, -0.3], [8.2, 2.6, 10.2], [-2.3, 2.6, 10.2], '#d9d3e2');
  for (const [a, b] of [[[8.2, -0.3], [8.2, 10.2]], [[-2.3, 10.2], [8.2, 10.2]]]) p.quad([a[0], 1.2, a[1]], [b[0], 1.2, b[1]], [b[0], 2.6, b[1]], [a[0], 2.6, a[1]], '#a89cbc');
  const panel = (a, b, y0, y1, c) => p.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c);
  // 北の壁
  panel([-2.4, -0.25], [8, -0.25], 1.2, 9.5, CREAM);
  p.box(2.8, 9.6, -0.25, 10.6, 0.3, 0.45, LILAC).box(2.8, 6.9, -0.16, 10.4, 0.1, 0.12, SILVER);
  for (const x of [-0.4, 2.8, 6]) tallWindow(p, x, 3.7, -0.18, 0, 0.9, 4.6, x === 2.8 ? '#cbb8dc' : '#b9cfbf', '#6c6478');
  // 浮き彫り。右下に青い影を落とす
  const BLUE = '#a29cc8', shade = (x0, y0, x1, y1, z = -0.235) => p.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], BLUE, { bin: 'clean' });
  shade(-2.4, 9.05, 8, 9.45); shade(-2.4, 6.6, 8, 6.86);
  for (const x of [-0.4, 2.8, 6]) {
    shade(x + 0.55, 3.45, x + 0.86, 8.1);
    for (const u of [-0.55, 0.55]) p.box(x + u, 5.98, -0.09, 0.16, 4.8, 0.3, '#f8f4ee');
    p.box(x, 8.45, -0.06, 1.42, 0.18, 0.4, '#f8f4ee').box(x, 3.56, -0.02, 1.42, 0.14, 0.46, '#f8f4ee');
    shade(x - 0.4, 8.0, x + 0.86, 8.36); shade(x - 0.4, 3.12, x + 0.95, 3.49, -0.03);
  }
  for (const x of [1.2, 4.4, 7.4]) {
    const stem = (dx, dy, z) => [[[x + dx, 3 + dy, z], [x + dx, 8.1 + dy, z]], ...[-1, 1].map((s) => [[x + dx, 5 + dy, z], [x + s * 0.5 + dx, 6.3 + dy, z], [x + s * 0.3 + dx, 7.6 + dy, z]])];
    stem(0.24, -0.16, -0.23).forEach((q, i) => p.tube(q, i ? 0.07 : 0.11, BLUE, 16, { bin: 'clean' }));
    stem(0, 0, -0.08).forEach((q, i) => p.tube(q, i ? 0.085 : 0.13, SILVER, 16));
    p.shape(ellipse(0.74, 0.74, 32), BLUE, [x + 0.26, 8.42, -0.232], 0, { bin: 'clean' });
    const ring = new THREE.TorusGeometry(0.66, 0.12, 8, 36); ring.translate(x, 8.6, -0.1); p.add(ring, '#f8f4ee');
    const disc = new THREE.CylinderGeometry(0.66, 0.66, 0.16, 36); disc.rotateX(Math.PI / 2); disc.translate(x, 8.6, -0.17); p.add(disc, '#f8f4ee');
    bloom(p, (u, v, o) => [x + u, 8.6 + v, -0.06 + o], 0.52, 0);
  }
  for (const x of [-0.4, 2.8, 6]) squares(p, (u, v) => [x + u, 3.02 + v * 0.7, -0.17], 0.14, 0);
  p.box(2.8, 1.5, -0.14, 10.5, 0.5, 0.2, '#a89cbc').box(2.8, 2.9, -0.16, 10.5, 0.14, 0.16, '#d9d3e2');
  // 西の壁。灯りの乗り口はあけておく
  panel([-2.25, 0], [-2.25, 2.3], 1.2, 7, CREAM); panel([-2.25, 5.3], [-2.25, 11], 1.2, 7, CREAM);
  for (const z of [1.1, 7, 9.4]) tallWindow(p, -2.18, 3.4, z, Math.PI / 2, 0.8, 3.2, '#e8c2cc', '#6c6478');
  for (const z of [2.3, 5.3]) p.beam([-2.2, 3, z], [-2.2, 10.6, z], 0.16, '#3a2c40');
  p.beam([-2.2, 10.6, 2.3], [-2.2, 10.6, 5.3], 0.16, '#3a2c40');
  // 外の深い色の壁。石を積む
  panel([-16, -12], [14, -12], 1.2, 15, '#2a1d38'); panel([-16, -12], [-16, 16], 1.2, 15, '#241932');
  const stoneR = rng(51);
  for (let j = 0, y = 1.25; y < 14.9; j++, y += 1.15) {
    const h = Math.min(1.07, 14.95 - y);
    for (let a = (j % 2) * -1.3; a < 30; a += 2.6) {
      const a0 = Math.max(0, a), a1 = Math.min(30, a + 2.52), c = C('#47345c').multiplyScalar(0.82 + stoneR() * 0.36), d = C('#3e2d50').multiplyScalar(0.82 + stoneR() * 0.36);
      if (a0 - 16 < 14) p.quad([a0 - 16, y, -11.97], [Math.min(14, a1 - 16), y, -11.97], [Math.min(14, a1 - 16), y + h, -11.97], [a0 - 16, y + h, -11.97], '#' + c.getHexString(), { bin: 'stone' });
      if (a0 - 12 < 16) p.quad([-15.97, y, a0 - 12], [-15.97, y, Math.min(16, a1 - 12)], [-15.97, y + h, Math.min(16, a1 - 12)], [-15.97, y + h, a0 - 12], '#' + d.getHexString(), { bin: 'stone' });
    }
  }
  // 部屋の灯りが、窓と戸口の外へこぼれる
  for (const [x, z, w, o] of [[-4.6, 1.1, 3.6, 0.34], [-4.6, 7, 3.6, 0.3], [-4.6, 9.4, 3, 0.22]]) sheet(g, 'window', '#ffc48a', o, w, 1.9, [x, 1.23, z], Math.PI);
  sheet(g, 'pool', '#ffb070', 0.34, 9, 9, [-4.2, 1.22, 3.8]); sheet(g, 'pool', '#ffa870', 0.18, 8, 8, [-9.5, 1.22, 4]); sheet(g, 'pool', '#c8a8ff', 0.14, 12, 9, [1, 1.22, 14.5]);
  for (let x = -13; x < 13; x += 3.4) { p.beam([x, 1.2, -11.9], [x, 13, -11.9], 0.1, '#8a76a2'); p.shape(ellipse(0.3, 0.45), '#b76c8c', [x, 13, -11.85]); }
  for (let z = -10; z < 15; z += 3.4) { p.beam([-15.9, 1.2, z], [-15.9, 13, z], 0.1, '#8a76a2'); p.shape(ellipse(0.3, 0.45), '#6f9a86', [-15.85, 13, z], Math.PI / 2); }
  const IVORY = '#f8f4ee';
  const bunch = (x, y, z, k = 1) => { for (let i = 0; i < 5; i++) { const a = i * 1.3, q = [x + Math.cos(a) * 0.35 * k, y + (0.7 + r() * 0.7) * k, z + Math.sin(a) * 0.25 * k]; p.tube([[x, y, z], [x + Math.cos(a) * 0.1, y + 0.45 * k, z + Math.sin(a) * 0.08], q], 0.03, TEAL, 10); p.shape(ellipse(0.14 * k, 0.2 * k), i % 2 ? ROSE : LILAC, q, Math.PI / 4); } };
  const vase = (x, y, z, c) => { const v = new THREE.LatheGeometry([[0.01, 0], [0.16, 0.02], [0.24, 0.24], [0.17, 0.42], [0.08, 0.56], [0.13, 0.68], [0.01, 0.68]].map((q) => new THREE.Vector2(...q)), 24); v.translate(x, y, z); p.add(v, c, { bin: 'glaze' }); };
  // 背の高い戸棚。北の壁の右
  p.quad([-0.98, 3, -0.232], [-0.45, 3, -0.232], [-0.45, 7.5, -0.232], [-0.98, 7.9, -0.232], BLUE, { bin: 'clean' });
  for (const x of [-2.05, -0.95]) p.box(x, 3.25, 0.16, 0.12, 0.5, 0.12, IVORY);
  p.box(-1.5, 5.7, 0.02, 1.3, 4.4, 0.52, IVORY).box(-1.5, 8, 0.08, 1.66, 0.18, 0.72, IVORY).box(-1.5, 3.55, 0.05, 1.42, 0.14, 0.6, IVORY);
  for (const s of [-1, 1]) {
    const x = -1.5 + s * 0.31;
    p.box(x, 5.6, 0.3, 0.54, 3.7, 0.06, IVORY);
    p.shape(ellipse(0.17, 0.42), '#d89ab4', [x, 6.5, 0.34]); p.tube(ellipse(0.19, 0.45).concat([[0.19, 0]]).map(([u, v]) => [x + u, 6.5 + v, 0.345]), 0.028, SILVER, 40);
    p.tube([[x, 4, 0.34], [x + s * 0.1, 5.1, 0.34], [x, 6.05, 0.34]], 0.025, SAGE, 14);
    p.box(-1.5 + s * 0.07, 5.3, 0.36, 0.05, 0.34, 0.05, '#8a7aa8', { bin: 'brass' });
  }
  vase(-1.75, 8.09, 0.05, '#7aa89a'); bunch(-1.75, 8.7, 0.05, 0.8);
  // 小さな机。西の壁の手前
  p.quad([-2.23, 3, 7.15], [-2.23, 3, 9.4], [-2.23, 4.1, 9.4], [-2.23, 4.1, 7.15], BLUE, { bin: 'clean' });
  for (const z of [7.5, 8.9]) for (const x of [-2.12, -1.72]) p.beam([x, 3, z], [x, 4.4, z], 0.09, IVORY);
  p.box(-1.92, 4.45, 8.2, 0.66, 0.12, 1.8, IVORY).box(-1.92, 4.2, 8.2, 0.52, 0.36, 1.5, IVORY).box(-1.93, 3.5, 8.2, 0.42, 0.07, 1.4, IVORY);
  squares(p, (u, v) => [-1.65, 4.2 + v, 8.2 - u], 0.07, Math.PI / 2);
  vase(-1.92, 4.51, 8.7, '#c87a8a'); bunch(-1.92, 5.1, 8.7, 0.8);
  p.box(-1.92, 4.56, 7.8, 0.36, 0.09, 0.5, '#8a6c9a', { bin: 'book' });
  // つり灯
  const L = [-1.2, 7.1, 7.2];
  p.beam([L[0], L[1] + 0.5, L[2]], [L[0], 13, L[2]], 0.04, '#6c6478');
  p.box(L[0], L[1] + 0.48, L[2], 1.05, 0.1, 1.05, IVORY).box(L[0], L[1] - 0.45, L[2], 0.8, 0.08, 0.8, IVORY).box(L[0], L[1], L[2], 0.62, 0.84, 0.62, '#ffe2b4', { flat: true });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.beam([L[0] + a * 0.34, L[1] - 0.45, L[2] + b * 0.34], [L[0] + a * 0.34, L[1] + 0.48, L[2] + b * 0.34], 0.07, '#6c6478');
  p.shape(ellipse(0.11, 0.2), ROSE, [L[0], L[1], L[2] + 0.32], 0); p.shape(ellipse(0.11, 0.2), LILAC, [L[0] + 0.32, L[1], L[2]], Math.PI / 2);
  halo(g, L, 2.6, '#ffc880', 0.55);
  // 窓から斜めに落ちる光と、家具の足元の青い影
  const patch = canvasTex(256, (c, s) => {
    c.clearRect(0, 0, s, s); c.filter = 'blur(2px)';
    const q = c.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0.35)'); c.fillStyle = q;
    for (const [x0, w] of [[0.04, 0.27], [0.365, 0.27], [0.69, 0.27]]) for (const [y0, h] of [[0.02, 0.3], [0.37, 0.3], [0.72, 0.26]]) c.fillRect(x0 * s, y0 * s, w * s, h * s);
  });
  const cast = (pts, map, color, opacity, y) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => [pts[i][0], y, pts[i][1]]), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => [[0, 1], [1, 1], [1, 0], [0, 0]][i]), 2));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.userData.fx = true; g.add(m);
  };
  for (const x of [-0.4, 2.8, 6]) cast([[x - 0.75, 0.3], [x + 0.75, 0.3], [x + 3.3, 6.4], [x + 1.4, 6.4]], patch, '#ffdfa0', 0.95, 3.025);
  cast([[-2, 0.3], [-0.6, 0.3], [0.7, 2.6], [-0.1, 2.9]], null, '#6c66b0', 0.34, 3.03);
  cast([[-1.6, 7.3], [-0.7, 8.1], [-0.7, 9.9], [-1.6, 9.1]], null, '#6c66b0', 0.34, 3.03);
  sheet(g, 'pool', '#ffc070', 0.3, 3.4, 3.4, [L[0], 3.035, L[2]]);
  // 手すりと壁ぎわの青い影
  cast([[-2, 0], [7, 0], [7, 0.34], [-2, 0.34]], null, '#6c66b0', 0.4, 3.032);
  cast([[-2, 0], [-1.66, 0], [-1.66, 9], [-2, 9]], null, '#6c66b0', 0.34, 3.034);
  for (let x = -1.5; x < 7; x += 0.5) cast([[x, 0.1], [x + 0.08, 0.1], [x + 0.55, 1], [x + 0.47, 1]], null, '#6c66b0', 0.36, 3.036);
  // 床に動く色ガラスの光
  const spots = [[1, 6, '#ff7fa4'], [4, 2.4, '#8f7ad8'], [0.2, 1.6, '#66c49a'], [5.5, 6.5, '#ff9fb8'], [3, 7.6, '#7a9ae0']];
  spots.forEach(([x, z, c], i) => {
    const q = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    for (let a = -1; a <= 1; a++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.7 - Math.abs(a) * 0.5), m); s.rotation.x = -Math.PI / 2; s.position.x = a * 0.44; s.userData.fx = true; q.add(s); }
    q.rotation.y = 0.7; g.add(q);
    anim.push((t) => { q.position.set(x + Math.sin(t * 0.21 + i) * 0.7, 3.02 + i * 0.002, z + Math.cos(t * 0.17 + i * 2) * 0.7); });
  });
}

// 棚の本。高さ、厚み、傾き、すき間をそろえない
const BOOKS = ['#b5566a', '#d9c8a4', '#5f7f66', '#8a6c9a', '#c98a4a', '#3f5a72', '#7a3a3a', '#e4dccb', '#4e6a50', '#a06a50'];
function books(p, r, at, yaw, floor, len) {
  const put = (u, v, w, h, d, color, lean = 0) => {
    const g = kiji.edge(new THREE.BoxGeometry(w, h, d)); g.translate(0, h / 2, 0); g.rotateZ(lean); g.rotateY(yaw); g.translate(...at(u, v, 0.02 + d / 2));
    p.add(g, color, { bin: 'book' });
  };
  const shade = (c) => '#' + C(c).multiplyScalar(0.72 + r() * 0.45).getHexString();
  for (let u = 0.3; u < len - 0.6;) {
    const k = r();
    if (k < 0.07) { u += 0.25 + r() * 0.8; continue; }
    if (k < 0.13) { // 寝かせて積んだ本
      const w = 0.5 + r() * 0.4; let v = floor;
      for (let i = 0; i < 2 + r() * 4; i++) { const t = 0.09 + r() * 0.11; put(u + w / 2 + (r() - 0.5) * 0.12, v, w * (0.75 + r() * 0.25), t, 0.34, shade(BOOKS[Math.floor(r() * BOOKS.length)])); v += t; }
      u += w + 0.08; continue;
    }
    if (k < 0.15 && u < len - 1.4) { // 壺
      const g = new THREE.LatheGeometry([[0.01, 0], [0.2, 0.02], [0.32, 0.3], [0.24, 0.55], [0.11, 0.72], [0.16, 0.86], [0.01, 0.86]].map((q) => new THREE.Vector2(...q)), 32);
      g.translate(...at(u + 0.45, floor, 0.34)); p.add(g, ['#7aa89a', '#d8c8d8', '#c87a8a'][Math.floor(r() * 3)], { bin: 'glaze' }); u += 0.95; continue;
    }
    const n = 2 + Math.floor(r() * 7), tall = 0.6 + r() * 0.72, thick = 0.09 + r() * 0.13, base = BOOKS[Math.floor(r() * BOOKS.length)], set = r() < 0.4;
    for (let i = 0; i < n && u < len - 0.6; i++) {
      const w = thick * (0.8 + r() * 0.45), h = tall + (set ? 0.02 : 0.24) * r(), d = 0.26 + r() * 0.16, c = shade(set ? base : BOOKS[Math.floor(r() * BOOKS.length)]);
      put(u + w / 2, floor, w - 0.02, h, d, c);
      if (set || r() < 0.3) put(u + w / 2, floor + h * 0.74, w - 0.045, 0.05, d + 0.012, '#c9a860');
      u += w;
    }
    if (r() < 0.35 && u < len - 1.2) { const lean = 0.22 + r() * 0.3, h = tall * 0.92; u += Math.sin(lean) * h; put(u + 0.07, floor, 0.13, h, 0.32, shade(base), lean); u += 0.16; }
  }
}

// 4: 木の書庫の吹きぬけ
function library(p, g, r) {
  p.quad([-30, -3, -16], [30, -3, -16], [30, -3, 45], [-30, -3, 45], '#6c5466', { bin: 'matdeck' });
  // 低い灯りの映りは、床板の目(z の向き)にのびる
  for (const [x, z, o] of [[-12.6, 11.5, 0.16], [-11.2, 12.5, 0.22], [-10, 11, 0.12]]) sheet(g, 'streak', '#c8a0d8', o, 1.1, 8, [x, -2.9, z]);
  for (let x = -28; x < 4; x += 1.6) p.beam([x, -2.97, -16], [x, -2.97, 18], 0.05, '#4c2c22');
  const rug = (x, z, w, d, c) => { p.quad([x - w / 2, -2.95, z - d / 2], [x + w / 2, -2.95, z - d / 2], [x + w / 2, -2.95, z + d / 2], [x - w / 2, -2.95, z + d / 2], c); for (const k of [0.4, 0.8]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.box(x + a * (w / 2 - k), -2.9, z + b * (d / 2 - k), 0.25, 0.04, 0.25, CREAM); };
  rug(-7.5, -2.5, 6, 6, '#4f6e58'); rug(-13, 10, 7, 5, '#8a4a5c');
  for (const [x, z] of [[-7.5, -2.5], [-13, 10]]) {
    p.box(x, -1.4, z, 3.4, 0.18, 1.8, '#c8894c'); for (const a of [-1.5, 1.5]) for (const b of [-0.7, 0.7]) p.beam([x + a, -3, z + b], [x + a, -1.4, z + b], 0.14, '#3a2018');
    for (let i = 0; i < 4; i++) { const u = x - 1.2 + i * 0.75; p.box(u, -1.25, z + (r() - 0.5), 0.5, 0.1, 0.7, [ROSE, CREAM, SAGE, LILAC][i]); }
    sheet(g, 'pool', '#ffc070', 0.6, 7, 7, [x, -2.88, z]); shadow(g, x, -2.9, z, 4.6, 3);
  }
  // 本の壁
  const shelves = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, nx = -uz, nz = ux;
    const at = (u, v, out = 0) => [x0 + ux * u + nx * out, v, z0 + uz * u + nz * out];
    p.quad(at(0, -3), at(len, -3), at(len, 9), at(0, 9), '#4a2a1e');
    for (let v = -3; v < 8; v += 1.7) {
      p.beam(at(0, v, 0.3), at(len, v, 0.3), 0.18, '#a5683a');
      books(p, r, at, Math.atan2(-uz, ux), v + 0.09, len);
    }
    for (let u = 0; u <= len; u += 3.2) p.beam(at(u, -3, 0.45), at(u, 10, 0.45), 0.24, '#8a522e');
  };
  shelves(-22, 16, -22, -13); shelves(-22, -13, 2, -13);
  // 回廊を支える木組み
  for (const [x, z] of [[-14.3, 6.3], [-9, 6.3], [-4.2, 6.3], [-14.3, -7.3], [-10.7, -7.3], [-10.7, 1.7], [-4.2, 1.7], [-14.3, 1.7]]) {
    p.beam([x, -3, z], [x, 6.6, z], 0.3, '#8a522e');
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.beam([x, 5.2, z], [x + a, 6.6, z + b], 0.12, '#8a522e');
    for (const v of [1.2, 1.55]) p.box(x, v, z, 0.55, 0.14, 0.55, '#c8894c');
  }
  for (const [a, b] of [[[-14.3, 6.3], [-4.2, 6.3]], [[-14.3, -7.3], [-14.3, 6.3]], [[-10.7, -7.3], [-10.7, 1.7]], [[-10.7, 1.7], [-4.2, 1.7]], [[-14.3, -7.3], [-10.7, -7.3]]]) p.beam([a[0], 6.4, a[1]], [b[0], 6.4, b[1]], 0.3, '#6e3e26');
  // つり下がる灯りの列
  for (const [x, z, y] of [[-16.6, 3, 7.4], [-16.6, -1, 6.4], [-16.6, -5, 5.4], [-6, -1, 5.6], [-8.6, -1.5, 3.6], [-6, -5, 4.6], [-12, 9, 5.4], [-8, 9.5, 4.4]]) {
    p.beam([x, y + 0.8, z], [x, 22, z], 0.04, INK);
    for (const [a, b] of [[-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]]) p.beam([x + a, y, z + b], [x + a, y + 0.8, z + b], 0.08, INK);
    p.box(x, y + 0.4, z, 0.6, 0.66, 0.6, '#ffd79a', { flat: true }).box(x, y + 0.86, z, 1, 0.1, 1, '#4a2f38').box(x, y + 0.4, z + 0.32, 0.16, 0.34, 0.02, ROSE, { flat: true }).box(x + 0.32, y + 0.4, z, 0.02, 0.34, 0.16, SAGE, { flat: true });
    const hood = new THREE.ConeGeometry(0.72, 0.42, 32, 1, true); hood.translate(x, y + 1.1, z); p.add(hood, '#d0a060', { bin: 'brass' });
    p.shape(ellipse(0.2, 0.2), '#fff0c8', [x, y + 1.34, z], 0, { lay: true });
    halo(g, [x, y + 1, z], 3.4, '#ffc070', 0.6);
    sheet(g, 'pool', '#ffb460', 0.4, 5, 5, [x, -2.86, z]);
  }
}

// 紙に描いた植物。茎は墨の線、葉と花はにじんだ色
function sheetArt() {
  return canvasTex(2048, (g, s) => {
    const r = rng(41);
    g.drawImage(paper(9, 1024, 90, 0.05).image, 0, 0, s, s);
    const wash = (x, y, rx, ry, a, col) => {
      for (let k = 0; k < 3; k++) { g.fillStyle = col.replace('A', (0.16 + r() * 0.08).toFixed(2)); g.beginPath(); g.ellipse(x + (r() - 0.5) * rx * 0.25, y + (r() - 0.5) * ry * 0.25, rx * (0.85 + r() * 0.25), ry * (0.85 + r() * 0.25), a, 0, TAU); g.fill(); }
      g.strokeStyle = col.replace('A', '0.45'); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.stroke();
    };
    const ink = (pts, w = 5) => { g.strokeStyle = 'rgba(46,36,48,0.85)'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(...pts[0]); g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); g.stroke(); };
    for (let i = 0; i < 26; i++) {
      const x = ((i % 6) + 0.2 + r() * 0.6) * (s / 6), y = (Math.floor(i / 6) + 0.55 + r() * 0.5) * (s / 5), h = 180 + r() * 260, b = (r() - 0.5) * 160;
      const top = [x + b, y - h];
      ink([[x, y], [x - b * 0.3, y - h * 0.4], [x + b * 0.2, y - h * 0.7], top]);
      for (let k = 0; k < 4; k++) {
        const t = 0.15 + k * 0.17, lx = x + b * t * t, ly = y - h * t, d = k % 2 ? 1 : -1, len = 50 + r() * 70;
        const ex = lx + d * len, ey = ly - len * 0.55;
        wash((lx + ex) / 2, (ly + ey) / 2, len * 0.6, len * 0.17, Math.atan2(ey - ly, ex - lx), r() < 0.6 ? 'rgba(96,134,100,A)' : 'rgba(134,156,96,A)');
        ink([[lx, ly], [lx + d * len * 0.3, ly - len * 0.3], [lx + d * len * 0.7, ly - len * 0.4], [ex, ey]], 2.5);
      }
      const col = ['rgba(204,82,120,A)', 'rgba(130,106,176,A)', 'rgba(224,138,156,A)'][i % 3];
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + r(); wash(top[0] + Math.cos(a) * 30, top[1] + Math.sin(a) * 30, 36, 22, a, col); }
      g.fillStyle = 'rgba(46,36,48,0.8)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(top[0] + (r() - 0.5) * 22, top[1] + (r() - 0.5) * 22, 3.5, 0, TAU); g.fill(); }
    }
  });
}

// 紙の目
function grain(g, w, h, r, n) {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,56,70,0.14)' : 'rgba(255,255,250,0.4)'; g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6); }
}

// 鉛筆の線に水彩を重ねた絵。横が長さ、縦が幅。kind は leaf / petal / disc
const washes = {};
function washTex(color, kind) {
  return (washes[color + kind] ||= canvasTex(512, (g, s) => {
    const r = rng(color.charCodeAt(1) * 31 + color.charCodeAt(3) + kind.length), base = C(color);
    const tone = (mix, k = 1) => { const c = base.clone().lerp(C('#f6f1e6'), mix).multiplyScalar(k); return (a) => `rgba(${c.clone().convertLinearToSRGB().toArray().map((v) => Math.round(clamp(v) * 255)).join(',')},${a})`; };
    const pale = tone(0.55), mid = tone(0.15), deep = tone(0, 0.45);
    g.fillStyle = mid(1); g.fillRect(0, 0, s, s);
    const blot = (x, y, rx, ry, col, a) => {
      g.save(); g.translate(x, y); g.scale(rx, ry);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col(a * 0.55)); q.addColorStop(0.82, col(a)); q.addColorStop(1, col(0));
      g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
    };
    // 中はうすく、水が寄った所は縁が濃い
    for (let i = 0; i < 16; i++) blot(s * (0.2 + r() * 0.6), s * (0.32 + r() * 0.36), 40 + r() * 90, 30 + r() * 60, pale, 0.7);
    for (let i = 0; i < 26; i++) blot(r() * s, r() * s, 20 + r() * 80, 18 + r() * 60, i % 3 ? deep : pale, 0.18 + r() * 0.3);
    // 葉脈の折れ目。片側が陰り、片側が明るい
    if (kind === 'leaf') for (const [y0, y1, col, a] of [[s * 0.5, s * 0.66, deep, 0.55], [s * 0.5, s * 0.36, pale, 0.8]]) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, col(a)); q.addColorStop(1, col(0)); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), s, Math.abs(y1 - y0)); }
    // 縁にたまる色
    const rims = kind === 'disc' ? [] : [[0, 0, 0, s * 0.24, 0, 0, s, s * 0.24], [0, s, 0, s * 0.76, 0, s * 0.76, s, s * 0.24], [0, 0, s * 0.12, 0, 0, 0, s * 0.12, s], [s, 0, s * 0.88, 0, s * 0.88, 0, s * 0.12, s]];
    for (const [x0, y0, x1, y1, ...box] of rims) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, deep(0.85)); q.addColorStop(0.3, deep(0.4)); q.addColorStop(1, deep(0)); g.fillStyle = q; g.fillRect(...box); }
    if (kind === 'disc') { const q = g.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s / 2); q.addColorStop(0, deep(0)); q.addColorStop(0.8, deep(0.25)); q.addColorStop(1, deep(0.8)); g.fillStyle = q; g.fillRect(0, 0, s, s); }
    // 鉛筆。二度なぞる
    const pencil = (pts, w) => {
      for (let k = 0; k < 2; k++) {
        g.strokeStyle = `rgba(62,56,74,${k ? 0.3 : 0.6})`; g.lineWidth = w * (k ? 0.6 : 1); g.lineCap = 'round';
        const j = () => (r() - 0.5) * 5;
        g.beginPath(); g.moveTo(pts[0] * s + j(), pts[1] * s + j()); g.quadraticCurveTo(pts[2] * s + j(), pts[3] * s + j(), pts[4] * s + j(), pts[5] * s + j()); g.stroke();
      }
    };
    if (kind === 'leaf') {
      pencil([0, 0.5, 0.5, 0.485, 0.96, 0.5], 5);
      for (let i = 0; i < 6; i++) for (const d of [-1, 1]) { const u = 0.1 + i * 0.13 + (d > 0 ? 0.035 : 0); pencil([u, 0.5, u + 0.12, 0.5 + d * 0.16, u + 0.2, 0.5 + d * (0.39 - i * 0.012)], 3.4); pencil([u + 0.07, 0.5 + d * 0.11, u + 0.14, 0.5 + d * 0.14, u + 0.2, 0.5 + d * 0.17], 1.6); }
      pencil([0, 0.012, 0.5, 0.022, 1, 0.012], 6); pencil([0, 0.988, 0.5, 0.978, 1, 0.988], 6);
    } else if (kind === 'petal') {
      for (const d of [-0.2, 0, 0.2]) pencil([0, 0.5, 0.4, 0.5 + d, 0.78, 0.5 + d * 1.2], 4);
      pencil([0, 0.02, 0.5, 0.04, 1, 0.02], 10); pencil([0, 0.98, 0.5, 0.96, 1, 0.98], 10);
    } else {
      for (let i = 0; i < 90; i++) { const a = r() * TAU, q = 0.1 + r() * 0.34; pencil([0.5, 0.5, 0.5 + Math.cos(a + 0.2) * q * 0.6, 0.5 + Math.sin(a + 0.2) * q * 0.6, 0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q], 1.5); }
    }
    grain(g, s, s, r, 3500);
  }));
}

// 絵の葉と花びら。縁がゆるく反り、厚みがある。色ごとに 1 つの形へまとめる
class Washes {
  constructor() { this.bins = {}; }
  // surface(t, s) は面の上の点。t は長さ、s は幅(-1〜1)
  solid(color, kind, surface, thick, nt = 30, ns = 12) {
    const pos = [], uv = [], col = [], light = V3(-0.45, 0.82, 0.36).normalize();
    const tri = (pts, uvs, k) => { pts.forEach((q, i) => { pos.push(q.x, q.y, q.z); uv.push(...uvs[i]); col.push(k[i], k[i], k[i]); }); };
    const P = (i, j) => surface(i / nt, (j / ns) * 2 - 1), U = (i, j) => [i / nt, j / ns], down = V3(0, thick, 0);
    const shade = (i, j) => {
      const n = P(Math.min(nt, i + 1), j).sub(P(Math.max(0, i - 1), j)).cross(P(i, Math.min(ns, j + 1)).sub(P(i, Math.max(0, j - 1))));
      if (n.y < 0) n.negate();
      return n.lengthSq() < 1e-10 ? 1 : clamp(0.24 + 0.94 * n.normalize().dot(light), 0.52, 1.14);
    };
    for (let i = 0; i < nt; i++) for (let j = 0; j < ns; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]];
      for (const h of [0, 3]) {
        const c = q.slice(h, h + 3), [a, b, d] = c.map(([u, v]) => P(u, v));
        // 影を計算する下絵は表側しか描かないので、面は上向きに張る
        if (b.sub(a).cross(d.sub(a)).y < 0) [c[1], c[2]] = [c[2], c[1]];
        tri(c.map(([a, b]) => P(a, b)), c.map(([a, b]) => U(a, b)), c.map(([a, b]) => shade(a, b)));
      }
    }
    for (const j of [0, ns]) for (let i = 0; i < nt; i++) {
      const a = P(i, j), b = P(i + 1, j), c = b.clone().sub(down), d = a.clone().sub(down), v = U(i, j)[1] ? 0.96 : 0.04, u0 = i / nt, u1 = (i + 1) / nt;
      tri([a, b, c], [[u0, v], [u1, v], [u1, v]], [0.82, 0.82, 0.66]); tri([a, c, d], [[u0, v], [u1, v], [u0, v]], [0.82, 0.66, 0.66]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    (this.bins[color + ' ' + kind] ||= []).push(g);
  }
  leaf(x, y, z, len, w, yaw, color, { curl = w * 0.08, thick = 0.07, kind = 'leaf', fine = false, entry = null } = {}) {
    const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    this.solid(color, kind, (t, s) => {
      const half = 2 * (1 - t) * t * w, u = (1 - t) * (1 - t) * (-len / 2) + 2 * (1 - t) * t * (-len * 0.12) + t * t * len / 2;
      const lift = curl * s ** 4 * Math.sin(Math.PI * t) * (s > 0 ? 1.5 : 0.8) + curl * 0.22 * Math.abs(s) + curl * 0.5 * t ** 4 + curl * 0.22 * Math.abs(s) ** 3 * Math.sin(t * 11 + s * 2);
      const at = V3(u, 0, s * half).applyQuaternion(q).add(V3(x, y, z));
      at.y += lift * (entry ? smooth(3, 5.5, Math.hypot(at.x - entry[0], at.z - entry[1])) : 1);
      return at;
    }, thick, fine ? 40 : 14, fine ? 20 : 6);
  }
  build() {
    const o = new THREE.Group();
    for (const [k, list] of Object.entries(this.bins)) o.add(new THREE.Mesh(mergeGeometries(list), new THREE.MeshBasicMaterial({ map: washTex(...k.split(' ')), vertexColors: true, side: THREE.DoubleSide })));
    return o;
  }
}

// 紙に落ちる柔らかい影。葉の形をぼかす
let leafShade;
function castLeaf(g, x, y, z, len, w, yaw, o = 0.34) {
  leafShade ||= canvasTex(256, (c, s) => { c.clearRect(0, 0, s, s); c.filter = 'blur(13px)'; c.fillStyle = '#4a3c5c'; c.beginPath(); c.moveTo(s * 0.1, s / 2); c.quadraticCurveTo(s * 0.404, -s * 0.3, s * 0.9, s / 2); c.quadraticCurveTo(s * 0.404, s * 1.3, s * 0.1, s / 2); c.fill(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.25, w * 1.25), new THREE.MeshBasicMaterial({ map: leafShade, transparent: true, opacity: o, depthWrite: false }));
  m.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ'); m.position.set(x, y, z); g.add(m);
}

// 葉の上の茎。付け根へ細くすぼまり、葉の中脈へ溶ける。当たりの帯は変えない
function stalk(s, anim) {
  const NU = 72, NV = 10, TAIL = 16, W = NU + TAIL + 1, N = W * (NV + 1);
  const P = new Float32Array(N * 3), col = new Float32Array(N * 4), uv = new Float32Array(N * 2), base = new Float32Array(N), row = new Int32Array(N);
  const end = s.at(1, 0.5), tip = [-16.62, 6.995, -16.25], leafGreen = C('#9dc07e'), green = C(FLOOR.stem[1]), dark = C('#86a886');
  for (let j = 0; j <= NV; j++) for (let i = 0; i < W; i++) {
    const n = j * W + i, v = j / NV, side = Math.abs(v - 0.5) * 2;
    let x, y, z, fade = 0, along;
    if (i <= NU) {
      const u = i / NU, m = s.at(u, 0.5), e = s.at(u, v), l = s.at(u, 0), h = Math.hypot(l[0] - m[0], l[2] - m[2]), t = smooth(0.5, 1, u), k = (h + (Math.min(h, 0.34) - h) * t) / h;
      x = m[0] + (e[0] - m[0]) * k; z = m[2] + (e[2] - m[2]) * k; y = m[1] + (e[1] - m[1]) * k * k;
      fade = smooth(0.78, 1, u) * 0.45; along = u * 2.4;
      const q = u * s.nu, a = Math.min(s.nu - 1, q | 0), jj = Math.round(v * s.nv);
      row[n] = jj * (s.nu + 1) + a; base[n] = y - (s.pts[row[n]][1] + (s.pts[row[n] + 1][1] - s.pts[row[n]][1]) * (q - a));
    } else {
      const t = (i - NU) / TAIL, m = s.at(1, 0.5), e = s.at(1, v), k = 0.26 * (1 - t) + 0.025 * t;
      x = m[0] + (tip[0] - end[0]) * t + (e[0] - m[0]) * k; z = m[2] + (tip[2] - end[2]) * t + (e[2] - m[2]) * k; y = m[1] + (tip[1] - m[1]) * t;
      fade = 0.45 + 0.55 * t; along = 2.4 + t * 0.5; row[n] = -1; base[n] = y;
    }
    P.set([x, y, z], n * 3); uv.set([along, (v - 0.5) * 0.45], n * 2);
    const c = C('#ffffff').lerp(dark, smooth(0.45, 1, side)).multiply(green).lerp(leafGreen, Math.min(1, fade * 1.2));
    col.set([c.r / green.r, c.g / green.g, c.b / green.b, i <= NU ? 1 - smooth(0.9, 1, i / NU) * 0.15 : 0.85 * (1 - (i - NU) / TAIL)], n * 4);
  }
  const up = [], wall = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; up.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
  // 表を上へ向ける。裏向きは陰影 (AO) の描画から落ち、後ろの本棚の影が茎に映る
  const mid = (NV >> 1) * W, fwd = [P[(mid + 1) * 3] - P[mid * 3], P[(mid + 1) * 3 + 2] - P[mid * 3 + 2]], across = [P[(mid + W) * 3] - P[mid * 3], P[(mid + W) * 3 + 2] - P[mid * 3 + 2]];
  if (fwd[1] * across[0] - fwd[0] * across[1] < 0) for (let i = 0; i < up.length; i += 3) [up[i + 1], up[i + 2]] = [up[i + 2], up[i + 1]];
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 4)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setIndex(up); G.computeVertexNormals();
  const mat = floorMat('stem').clone(); Object.assign(mat, { transparent: true, vertexColors: true, side: THREE.DoubleSide, depthWrite: false });
  // 切り口の厚み。すぼまる先で消える
  const E = new Float32Array((NU + 1) * 2 * 2 * 3), EG = new THREE.BufferGeometry();
  for (let e = 0; e < 2; e++) for (let i = 0; i < NU; i++) { const a = e * (NU + 1) * 2 + i * 2; wall.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  EG.setAttribute('position', new THREE.BufferAttribute(E, 3)); EG.setIndex(wall);
  const edgeNormals = () => EG.computeVertexNormals();
  const edge = () => {
    for (let e = 0; e < 2; e++) for (let i = 0; i <= NU; i++) {
      const n = (e ? NV : 0) * W + i, o = (e * (NU + 1) * 2 + i * 2) * 3;
      E.set([P[n * 3], P[n * 3 + 1], P[n * 3 + 2], P[n * 3], P[n * 3 + 1] - 0.16 * (1 - smooth(0.6, 0.92, i / NU)), P[n * 3 + 2]], o);
    }
    EG.attributes.position.needsUpdate = true; edgeNormals();
  };
  edge();
  const top = new THREE.Mesh(G, mat), side = new THREE.Mesh(EG, Object.assign(floorMat('stem').clone(), { map: null, side: THREE.DoubleSide })), o = new THREE.Group();
  top.renderOrder = 1; top.frustumCulled = side.frustumCulled = false; o.add(side, top);
  anim.push(() => {
    for (let n = 0; n < N; n++) if (row[n] >= 0) { const q = (n % W) / NU * s.nu, a = Math.min(s.nu - 1, q | 0); P[n * 3 + 1] = base[n] + s.pts[row[n]][1] + (s.pts[row[n] + 1][1] - s.pts[row[n]][1]) * (q - a); }
    G.attributes.position.needsUpdate = true; G.computeVertexNormals(); edge();
  });
  return o;
}

// 5: 紙の上の植物
function botany(p, g, anim, r) {
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), new THREE.MeshBasicMaterial({ map: sheetArt() }));
  sheet.rotation.set(-Math.PI / 2, 0, Math.PI / 4); sheet.position.set(-18, 4.4, -14); g.add(sheet);
  const art = new Washes();
  // 道の下の影が紙に落ちる
  for (let i = 0; i < 4; i++) castLeaf(g, -12.2 - i * 1.3, 4.43 + i * 0.002, -7.4 - i * 2.4, 5, 2.4, -Math.PI * 0.66, 0.2);
  art.leaf(-16.5, 6.985, -16.5, 10.4, 6.2, -Math.PI * 0.75, '#98bd7c', { curl: 0.5, thick: 0.2, fine: true, entry: [-14, -12.5] });  // entry: 茎の道が入る所は反らせない
  castLeaf(g, -14.2, 4.45, -14.6, 10.4, 6.2, -Math.PI * 0.75, 0.5);
  {
    const c = new THREE.CatmullRomCurve3([V3(-13.25, 6.88, -11.9), V3(-12.75, 6.92, -12.4), V3(-13.05, 6.95, -13.05), V3(-13.45, 6.96, -13.0)]);
    for (let i = 0; i < 8; i++) p.tube([0, 0.5, 1].map((q) => c.getPoint((i + q) / 8).toArray()), 0.07 * (1 - i / 9), '#6f8f66', 4, { bin: 'clean' });
  }
  // 綿毛の花の座
  art.solid('#d99ab4', 'disc', (t, s) => { const a = t * TAU, q = ((s + 1) / 2) * 2.3; return V3(-20.5 + Math.cos(a) * q, 6.45 + 0.14 * (q / 2.3) ** 4 + 0.02 * (q / 2.3) ** 3 * Math.sin(a * 7), -17.5 - Math.sin(a) * q); }, 0.1, 56, 10);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; art.leaf(-20.5 + Math.cos(a) * 2.5, 6.39 + (i % 2) * 0.03, -17.5 - Math.sin(a) * 2.5, 1.8, 0.66, a, i % 2 ? '#cf6f92' : '#9c7fb8', { curl: 0.15, kind: 'petal' }); }
  castLeaf(g, -19, 4.44, -16.4, 6, 6, 0, 0.3);
  p.tube([[-20.5, 4.4, -17.5], [-20.2, 5.6, -17.8], [-20.5, 6.38, -17.5]], 0.16, TEAL, 12);
  // 紙から立つ茎と花
  for (const [x, z, h, c] of [[-10, -12, 4.6, ROSE], [-19, -8, 3.2, LILAC], [-22, -12, 5.4, PINK], [-8.5, -16, 3, LILAC], [-24, -23, 5, ROSE], [-14, -22, 3.6, PINK]]) {
    p.tube([[x, 4.4, z], [x + 0.6, 4.4 + h * 0.4, z - 0.2], [x - 0.3, 4.4 + h * 0.75, z + 0.2], [x + 0.2, 4.4 + h, z]], 0.075, '#557a5c', 24);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; art.leaf(x + 0.2 + Math.cos(a) * 0.55, 4.4 + h + 0.03 * k, z - Math.sin(a) * 0.55, 1.35, 0.78, a, c, { curl: 0.3, kind: 'petal' }); }
    p.shape(ellipse(0.26, 0.26), '#4a3048', [x + 0.2, 4.66 + h, z], 0, { lay: true });
    for (const s of [-1, 1]) art.leaf(x + s * 0.95, 4.4 + h * 0.35, z, 2.2, 0.75, s > 0 ? 0.4 : Math.PI - 0.4, '#7fa478', { curl: 0.2 });
    castLeaf(g, x + 1.5, 4.44, z + 0.8, 2.6, 2.2, 0.3, 0.3);
  }
  g.add(art.build());
  // 舞い上がる綿毛
  const n = 60, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 36), seed = Array.from({ length: n }, () => [r(), r(), r()]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const fluff = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#6a5872' })); fluff.userData.fx = true; fluff.frustumCulled = false; g.add(fluff);
  anim.push((t) => {
    if (!g.visible) return;
    seed.forEach(([a, b, c], i) => {
      const k = (t * 0.13 + c) % 1, x = -22 + a * 3 + Math.sin(t + i) * 0.2, y = 6.9 + k * 6.5, z = -19 + b * 3 + Math.cos(t * 0.8 + i) * 0.2;
      for (let j = 0; j < 6; j++) { const q = (j / 6) * TAU; pos.set([x, y, z, x + Math.cos(q) * 0.2, y + 0.12 + Math.sin(q) * 0.14, z - Math.cos(q) * 0.14], i * 36 + j * 6); }
    });
    geo.attributes.position.needsUpdate = true;
  });
}

// 海と島の夕日。窓の向こう
function seaArt() {
  return canvasTex(1024, (g, s) => {
    const r = rng(5), sky = g.createLinearGradient(0, 0, 0, s * 0.62);
    for (const [i, c] of [[0, '#8f86b8'], [0.45, '#d79ab2'], [0.75, '#f3bb9a'], [1, '#fbe2b4']]) sky.addColorStop(i, c);
    g.fillStyle = sky; g.fillRect(0, 0, s, s);
    const stroke = (y, x, w, h, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill(); };
    for (let i = 0; i < 60; i++) stroke(s * (0.1 + r() * 0.4), r() * s, 50 + r() * 130, 5 + r() * 12, r() < 0.5 ? 'rgba(255,224,200,0.28)' : 'rgba(150,120,180,0.22)');
    stroke(s * 0.46, s * 0.62, s * 0.065, s * 0.065, '#fff0c4');
    const isle = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 0.55, y - h * 0.6, x - w * 0.25, y - h * 1.2, x + w * 0.05, y - h); g.bezierCurveTo(x + w * 0.35, y - h * 0.6, x + w * 0.55, y - h * 0.9, x + w, y); g.fill(); g.strokeStyle = 'rgba(46,36,60,0.6)'; g.lineWidth = 3; g.stroke(); };
    isle(s * 0.28, s * 0.62, s * 0.26, s * 0.14, '#8d78a4'); isle(s * 0.8, s * 0.62, s * 0.22, s * 0.09, '#a988ac');
    const sea = g.createLinearGradient(0, s * 0.62, 0, s); sea.addColorStop(0, '#d8a0b0'); sea.addColorStop(0.35, '#8c86b0'); sea.addColorStop(1, '#4d6a82');
    g.fillStyle = sea; g.fillRect(0, s * 0.62, s, s * 0.38);
    for (let i = 0; i < 260; i++) { const y = s * (0.63 + r() * 0.36), near = Math.abs(y - s * 0.63) / s; stroke(y, r() * s, 12 + r() * 40 + near * 80, 2 + near * 8, r() < 0.5 ? 'rgba(255,220,196,0.5)' : 'rgba(70,86,130,0.4)'); }
    for (let i = 0; i < 40; i++) stroke(s * (0.63 + i * 0.007), s * 0.62 + (r() - 0.5) * 70, 30 + r() * 30, 3.5, 'rgba(255,240,196,0.75)');
    isle(s * 0.08, s * 0.83, s * 0.2, s * 0.09, '#5c5478');
  });
}

// 6: ばら色のガラスの窓
function rose(p, g, anim, r, state) {
  const c = WIN.c, R = WIN.r, yaw = Math.PI / 4, right = V3(Math.SQRT1_2, 0, -Math.SQRT1_2), out = V3(Math.SQRT1_2, 0, Math.SQRT1_2);
  const at = (u, v, w = 0) => { const q = c.clone().addScaledVector(right, u).addScaledVector(out, w); return [q.x, q.y + v, q.z]; };
  const wall = new THREE.Shape([[-22, -9], [22, -9], [22, 22], [-22, 22]].map((q) => new THREE.Vector2(...q)));
  const hole = new THREE.Path(); hole.absarc(0, 0, R, 0, TAU, true); wall.holes.push(hole);
  p.shape(wall, '#3b2a46', at(0, 0), yaw, { curve: 96 });
  p.quad([-60, 7, -60], [60, 7, -60], [60, 7, 60], [-60, 7, 60], '#6a485a', { bin: 'deck' });
  // 窓の下の腰板と、左右の柱
  const slab = (u, v, w, h, d, color) => { const geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.3); geo.rotateY(yaw); geo.translate(...at(u, v, d / 2)); p.add(geo, color, { bin: 'wood' }); };
  slab(0, -7.9, 44, 0.4, 0.5, '#8a522e');
  for (let u = -20.5; u <= 20.5; u += 2.05) slab(u, -8.8, 1.7, 1.5, 0.28, '#6e3e26');
  for (const u of [-10.2, 10.2]) { slab(u, 3, 1.1, 21, 0.7, '#4a2f38'); slab(u, 13.8, 1.8, 0.7, 1, '#8a522e'); halo(g, at(u, 5, 1.6), 5, '#ffb0c0', 0.5); shadow(g, at(u, 0, 1)[0], 7.04, at(u, 0, 1)[2], 3); }
  // 窓の枠。内は鉛色の金物、外は木
  for (const [rad, tube, color, bin, w] of [[R + 0.22, 0.36, '#c4aec4', 'brass', 0.1], [R + 0.95, 0.4, '#7a4a2e', 'wood', 0.1]]) {
    const geo = new THREE.TorusGeometry(rad, tube, 16, 128); geo.rotateY(yaw); geo.translate(...at(0, 0, w)); p.add(geo, color, { bin });
  }
  for (let k = -32; k < 12; k += 2.6) p.beam([k, 7.03, -32], [k, 7.03, 12], 0.05, '#76507a');
  // 腰壁は床の切り口より少し外に立てる(同じ面に重ねるとちらつく)
  for (const [a, b] of [[[-31, -15.97], [-21.97, -15.97]], [[-21.97, -29], [-21.97, -15.97]]]) {
    p.quad([a[0], 7, a[1]], [b[0], 7, b[1]], [b[0], 9.9, b[1]], [a[0], 9.9, a[1]], '#6e4a66');
    for (const y of [7.6, 9.5]) p.beam([a[0], y, a[1]], [b[0], y, b[1]], 0.07, '#c9a0b4');
  }
  for (const u of [-19, -15.5, -12, -8.6, 8.6, 12, 15.5, 19]) {
    p.beam(at(u, -6.4, 0.2), at(u, 14, 0.2), 0.14, '#8d6f98'); p.shape(ellipse(0.38, 0.55), u % 2 ? '#c56f8c' : '#7ea58e', at(u, 14, 0.25), yaw);
    for (const s of [-1, 1]) p.tube([at(u, 4, 0.22), at(u + s * 1.1, 7.5, 0.22), at(u + s * 0.4, 11, 0.22)], 0.05, '#8d6f98', 16);
  }
  for (const v of [-8.6, -8]) p.beam(at(-22, v, 0.2), at(22, v, 0.2), 0.12, '#8d6f98');
  // ガラス。地は縦に割る
  const half = (u) => Math.sqrt(Math.max(0, R * R - u * u));
  const edges = [-R, -5.9, -4.6, -2.6, 0, 2.6, 4.6, 5.9, R], tints = ['#aa98ce', '#e8e0d0', '#b7cdbd', '#efe6da', '#efe6da', '#b7cdbd', '#e8e0d0', '#aa98ce'];
  for (let i = 0; i < 8; i++) {
    const a = edges[i], b = edges[i + 1], us = Array.from({ length: 9 }, (_, k) => a + (b - a) * (k / 8));
    p.shape([...us.map((u) => [u, -half(u)]), ...us.reverse().map((u) => [u, half(u)])], tints[i], at(0, 0, 0), yaw, { bin: 'glass' });
    if (i) p.tube([at(a, -half(a), 0.05), at(a, 0, 0.05), at(a, half(a), 0.05)], 0.07, INK, 8);
  }
  const head = 1.1;
  for (const s of [-1, 1]) {
    p.tube([at(s * 0.5, head - 4, 0.12), at(s * 0.9, -4.6, 0.12), at(s * 0.55, -R + 0.1, 0.12)], 0.13, INK, 24);
    p.tube([at(s * 4.3, head - 1.5, 0.1), at(s * 4.9, -2.4, 0.1), at(s * 3.4, -6.3, 0.1)], 0.09, INK, 24);
    for (const [u, v, a, len] of [[2.5, -4.6, 0.55, 3], [3.9, -2.9, 1.25, 2.3]]) {
      const tilt = s > 0 ? a : Math.PI - a, pts = leafShape(len, len * 0.34).getPoints(12).map((q) => [s * u + Math.cos(tilt) * q.x - Math.sin(tilt) * q.y, v + Math.sin(tilt) * q.x + Math.cos(tilt) * q.y]);
      p.shape(pts, '#6f9a7c', at(0, 0, 0.14), yaw, { bin: 'glass' }); p.tube(pts.map(([x, y]) => at(x, y, 0.17)), 0.07, INK, 48);
      p.tube([at(s * u - Math.cos(tilt) * len / 2, v - Math.sin(tilt) * len / 2, 0.17), at(s * u + Math.cos(tilt) * len * 0.3, v + Math.sin(tilt) * len * 0.3, 0.17)], 0.04, INK, 8);
    }
    squares(p, (u, v) => at(s * 5.9 + u, 2.9 + v, 0.16), 0.34, yaw);
  }
  bloom(p, (u, v, w) => at(u, head + v, 0.18 + w), 4.5, yaw, 'glass');
  // まん中の欠けた一片
  const drop = [[0, 0.78], [0.2, 0.42], [0.5, -0.02], [0.46, -0.44], [0, -0.66], [-0.46, -0.44], [-0.5, -0.02], [-0.2, 0.42]];
  p.tube([...drop, drop[0]].map(([u, v]) => at(u, head + v, 0.36)), 0.09, INK, 48);
  p.shape(drop, '#2a1c34', at(0, head, 0.31), yaw);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.6, R * 2.6), new THREE.MeshBasicMaterial({ map: seaArt() }));
  sea.position.set(...at(0, 0, -0.8)); sea.rotation.y = yaw; g.add(sea);
  // 窓からさすばら色の光
  const beamM = new THREE.MeshBasicMaterial({ map: softTex('beam'), color: '#ff8fb0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const spill = [[0, 6.5, 8, '#ff86ac'], [-4.5, 7.5, 5, '#8fd0b4'], [4.5, 7.5, 5, '#b49cf0']].map(([u, w, size, col]) => sheet(g, 'pool', col, 0.1, size, size * 1.5, [at(u, 0, w)[0], 7.08, at(u, 0, w)[2]], yaw));
  const bloomGlow = halo(g, at(0, 1.1, 1), 15, '#ff86ac', 0.1);
  anim.push(() => { spill.forEach((m) => { m.material.opacity = 0.16 + state.glow * 0.34; }); bloomGlow.material.opacity = 0.08 + state.glow * 0.22; });
  const beams = new THREE.Group();
  for (const u of [-3.6, -1.4, 1.1, 3.4]) {
    const geo = new THREE.PlaneGeometry(1, 1, 8, 8), q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const s = q.getX(i) + 0.5, k = 0.5 - q.getY(i);
      q.setXYZ(i, ...at((u - 0.9 + s * 1.8) * (1 - k) + (u * 1.7 - 1.8 + s * 3.6) * k, 2 - 8.3 * k, 0.4 + 9.6 * k));
    }
    const m = new THREE.Mesh(geo, beamM); m.userData.fx = true; beams.add(m);
  }
  g.add(beams);
  const gem = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(drop.map((q) => new THREE.Vector2(...q)))), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6f96').multiplyScalar(1.5), fog: false }));
  gem.position.set(...at(0, head, 0.42)); gem.rotation.y = yaw; gem.visible = false; g.add(gem);
  state.gem = gem; state.hole = V3(...at(0, head, 0.55));
  anim.push((t) => { beamM.opacity = state.glow * (0.16 + Math.sin(t * 0.7) * 0.02); });
}

// 場面ごとの点光源 [x, y, z, 色, 強さ, 届く距離]
const LAMPS = [
  [[26.2, 5.6, 25.6, '#ffb060', 34, 13], [26, 3.3, 40.5, '#ffb060', 50, 15], [17.2, 6.9, 23.6, '#ffb466', 26, 12], [35.5, 3.5, 29, '#ffb060', 50, 15]],
  [[-1.5, 9, 19, '#ffd6a0', 44, 15], [12.5, 8.5, 17, '#b8a8ff', 24, 14], [7, 9, 29, '#ffd0a8', 24, 13], [1, 8.5, 10, '#ffc8d0', 22, 12]],
  [[-0.5, 6.6, 3.8, '#ffc890', 14, 9], [5, 8, 4, '#fff0e8', 10, 11], [-7, 10, 4, '#ffb870', 22, 11], [-1, 6.5, 7.2, '#ffc070', 12, 7]],
  [[-12, 8.8, 3, '#ffcc90', 30, 12], [-6, 5.4, -1, '#ffcc90', 34, 12], [-18.5, 6, -3, '#ffc080', 56, 13], [-11, 4, 10, '#b8a8ff', 26, 12]],
  [null, null, null, null],
  [[-29, 16, -27, '#ff7ca8', 50, 15], [-24, 12, -31, '#ffb0c8', 30, 13], [-33, 12, -22, '#b098ff', 30, 13], [-25, 12, -23, '#ffc8a0', 36, 15]],
];
// 場面ごとの [日の強さ, 空からの光, 上の色, 下の色]
const SKY = [[0.9, 1.25, '#c4ccff', '#8a7088'], [0.9, 1.15, '#f4e8ff', '#a88898'], [1.0, 1.35, '#ffffff', '#c8bcc8'], [0.8, 1.2, '#dcd8ff', '#8a7890'], [1.5, 1.9, '#ffffff', '#d8c4c8'], [1.0, 1.4, '#e8d8ff', '#a87888']];
let lamps = [], fades = [];
const ndc = V3(0, 0, 0), tip = V3(0, 0, 0), at3 = V3(0, 0, 0);
// 世界は玉を中心に動くので、画面の位置は世界の座標に直してから求める
function seeThrough(camera, ball, ease) {
  ball.updateWorldMatrix(true, false); ball.getWorldPosition(at3);
  const depth = camera.position.distanceTo(at3);
  ndc.copy(at3).project(camera);
  for (const f of fades) {
    const room = f.meshes[0].parent.parent;
    room.updateWorldMatrix(true, false);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) for (const v of [0, f.h]) { tip.set(f.x + dx, 3 + v, f.z + dz).applyMatrix4(room.matrixWorld).project(camera); x0 = Math.min(x0, tip.x); x1 = Math.max(x1, tip.x); y0 = Math.min(y0, tip.y); y1 = Math.max(y1, tip.y); }
    tip.set(f.x, 3 + f.h / 2, f.z).applyMatrix4(room.matrixWorld);
    const hide = camera.position.distanceTo(tip) < depth + 1 && ndc.x > x0 - 0.04 && ndc.x < x1 + 0.04 && ndc.y > y0 - 0.05 && ndc.y < y1 + 0.05;
    f.a += ((hide ? 0.14 : 1) - f.a) * ease(5);
    for (const m of f.meshes) { m.material.opacity = f.a; m.material.depthWrite = f.a > 0.9; }
  }
}

const state = { glow: 0, done: -1, gem: null, hole: null, drop: null };
const PATH = () => globalThis.KatamukiStages.find((s) => s.id === 'glasgow');
let zones = [];

// カメラは場面ごとに高さを変える。e は見おろす角(度)、lift は画面の中心を玉よりどれだけ上に置くか
const SHOT = [
  { e: 25, lift: 1.4, len: 1.02, bg: '#9a8cac', near: 9, far: 46 },
  { e: 11, lift: 2.6, len: 0.9, bg: '#8f7280', near: 10, far: 42 },
  { e: 31, lift: 1, len: 1, bg: '#4a385a', near: 12, far: 50 },
  { e: 55, lift: -0.6, len: 1.08, bg: '#6a5478', near: 14, far: 55 },
  { e: 67, lift: 0, len: 1.05, bg: '#ece5d8', near: 16, far: 60 },
  { e: 7, lift: 4.6, len: 1.02, bg: '#2c2038', near: 22, far: 80 },
];
const zoneOf = (b) => (b.x < -22.3 ? 5 : b.x <= -4 && b.z <= -7 ? 4 : b.x <= -4.2 && b.y > 6 ? 3 : b.z < 14 && b.x < 8 ? 2 : b.x < 14 ? 1 : 0);
const cam = { w: [1, 0, 0, 0, 0, 0], end: 0, base: 25 }, mine = V3(0, 0, 0), aim = V3(0, 0, 0), bg = C('#000'), tmp = C('#000');
let last = -9, yaw0 = 0;

// 背景は 1 色にしない。画面に張った移りの板
const skyColor = { value: bg };
function sky() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { c: skyColor }, depthWrite: false,
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.99999, 1.0); }',
    fragmentShader: 'uniform vec3 c; varying vec2 v; void main() { float glow = 1.0 - smoothstep(0.0, 0.75, distance(v, vec2(0.32, 0.55))); gl_FragColor = vec4(c * (mix(1.25, 0.7, v.y) + 0.4 * glow), 1.0);\n#include <colorspace_fragment>\n}',
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

// 台の側面。紙の場面(x < -21.5)だけ、淡いばら色に水彩の縁の線を引く
function wallSide() {
  const m = new THREE.MeshBasicMaterial({ color: '#6a3a34', side: THREE.DoubleSide });
  m.transparent = true;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    sh.fragmentShader = 'varying vec3 vAt;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vAt.x < -21.5) {
        float q = vAt.x + vAt.z;
        float wash = 0.5 + 0.25 * sin(q * 1.9 + sin(vAt.y * 2.3) * 2.0) + 0.25 * sin(q * 4.3 - vAt.y * 3.1);
        vec3 c = mix(vec3(0.93, 0.76, 0.77), vec3(0.72, 0.52, 0.66), wash * smoothstep(9.9, 7.2, vAt.y));
        float low = vAt.y - 0.03 * sin(q * 3.7);
        float line = smoothstep(9.86, 9.93, vAt.y + 0.025 * sin(q * 5.0)) + 0.7 * smoothstep(9.53, 9.56, low) * (1.0 - smoothstep(9.6, 9.63, low)) + 0.7 * (1.0 - smoothstep(7.05, 7.14, low));
        diffuseColor = vec4(mix(c, vec3(0.2, 0.09, 0.17), clamp(line, 0.0, 1.0) * 0.8), 0.6 + 0.3 * clamp(line, 0.0, 1.0));
      }`);
  };
  return m;
}

export default {
  ground: -9,
  dust: [0, 0.001, '#000000'],
  floor: Object.fromEntries(Object.keys(FLOOR).concat('leaf', 'seed').map((k) => [k, ['#ffffff', '#f4f0f2']])),
  trim: null,
  skirt: (w) => (w?.cell?.skin === 'leaf' || w?.cell?.skin === 'seed' ? 0 : 0.45),
  thick: 0.18,
  sheet: (s, kit) => (s.skin === 'stem' ? stalk(s, kit.anim) : null),
  // マスの床は build で skin ごとに敷く
  mat: (name) => (name === 'main' ? new THREE.MeshBasicMaterial({ visible: false }) : floorMat(name)),
  side: (name) => (name === 'main' ? wallSide() : name === 'leaf' || name === 'seed' ? new THREE.MeshBasicMaterial({ visible: false }) : new THREE.MeshBasicMaterial({ color: { hall: '#2c1c22', white: '#8f83a8', gallery: '#5c3a24', stem: '#4f6e50', sill: '#8a6478' }[name] || '#6a3a34', side: THREE.DoubleSide })),
  // 細い手すり。細い柱と笠木
  rails(rails) {
    const p = new Painter();
    for (const q of rails) {
      const [x, y, z] = q.c, [ux, uy, uz] = q.u, len = q.e[0] - 0.06, h = q.e[1] - 0.05;
      const col = x > 13 ? '#2a222c' : z > 9 && x > 0 ? '#1c141e' : x >= -2.5 && z >= -0.5 ? '#8c84a0' : x >= -14.5 && z >= -7.5 ? '#3a2216' : x > -22.3 ? '#3f6450' : '#7a5266';
      // 椅子の当たりは forest が貫として描く
      if (h > 1 || (x > 0 && x <= 13 && z > 9 && q.e[1] > 0.3)) continue;
      const at = (s, up) => [x + ux * s, y + uy * s + up, z + uz * s];
      p.beam(at(-len, h), at(len, h), 0.07, col);
      for (let s = -len; s <= len + 0.01; s += 0.5) p.beam(at(s, -h - 0.05), at(s, h), 0.045, col);
    }
    return p.build(zoneMats(paper(2)));
  },
  mover(m, kit) {
    const p = new Painter(), o = new THREE.Group();
    p.box(0, -0.06, 0, 1.92, 0.12, 1.92, '#7a4a2e').box(0, -0.17, 0, 1.5, 0.1, 1.5, '#3a2216');
    for (const a of [-0.93, 0.93]) for (const b of [-0.93, 0.93]) p.beam([a, -0.1, b], [a * 0.2, 2.8, b * 0.2], 0.05, INK);
    for (const b of [-0.93, 0.93]) { p.beam([-0.93, 0.5, b], [0.93, 0.5, b], 0.07, INK); for (let a = -0.6; a < 0.7; a += 0.3) p.beam([a, 0, b], [a, 0.5, b], 0.04, INK); }
    p.box(0, 2.95, 0, 0.9, 0.12, 0.9, INK).box(0, 3.3, 0, 0.55, 0.6, 0.55, '#ffd79a', { flat: true }).box(0, 3.65, 0, 0.8, 0.1, 0.8, INK).beam([0, 3.65, 0], [0, 16, 0], 0.045, INK);
    p.box(0, 3.3, 0.29, 0.14, 0.34, 0.02, ROSE, { flat: true }).box(0.29, 3.3, 0, 0.02, 0.34, 0.14, SAGE, { flat: true });
    o.add(p.build(zoneMats(paper(3))));
    kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
    return o;
  },
  goal() { return new THREE.Group(); },
  check(c, i, kit) {
    const o = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#b9a8c0', side: THREE.DoubleSide });
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.ShapeGeometry(leafShape(0.34, 0.14), 6), m); s.rotation.set(-Math.PI / 2, 0, (k / 4) * TAU); s.position.set(Math.cos((k / 4) * TAU) * 0.2, 0, -Math.sin((k / 4) * TAU) * 0.2); o.add(s); }
    o.position.set(c.at[0], c.h + 0.045, c.at[1]);
    kit.anim.push((t, w) => m.color.set(w.checkIndex >= i ? '#ff7ca0' : '#b9a8c0'));
    return o;
  },
  float: () => null,
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#8f8aa8'); q.addColorStop(1, '#d8b4ac'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { anim, lv } = kit, st = PATH(), r = rng(12);
    zones = [];
    const make = (fn) => { const g = new THREE.Group(), p = new Painter(), mats = zoneMats(paper(zones.length * 7 + 11)); fn(p, g); g.add(p.build(mats)); kit.group.add(g); zones.push(g); };
    lit = litMats();
    make((p, g) => street(p, g, anim, r));
    fades = [];
    make((p, g) => forest(p, g, st.chairs, r, st.path, fades));
    make((p, g) => white(p, g, anim, r));
    make((p, g) => library(p, g, r));
    make((p, g) => botany(p, g, anim, r));
    make((p, g) => rose(p, g, anim, r, state));
    const by = {};
    for (const c of lv.cells.values()) {
      const { x, z, h } = c, a = (by[c.skin || 'sill'] ||= { p: [], uv: [] });
      const P = [[x, h[0], z], [x + 1, h[1], z], [x + 1, h[2], z + 1], [x, h[3], z + 1]];
      for (const i of [0, 2, 1, 0, 3, 2]) { a.p.push(...P[i]); a.uv.push(P[i][0] / 4, P[i][2] / 4); }
    }
    for (const [skin, a] of Object.entries(by)) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(a.p.length).fill(1), 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, floorMat(skin)); m.receiveShadow = true; kit.group.add(m);
    }
    lamps = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#ffffff', 0, 12, 1.5); kit.group.add(l); return l; });
    // 終わりに窓へ昇るひとしずく
    state.drop = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshBasicMaterial({ color: '#ef7f9e' }));
    state.drop.visible = false; kit.group.add(state.drop, sky()); state.done = -1; state.glow = 0;
  },
  mood(t, w, env) {
    const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || t - last > 0.5 || w.t < 0.2; last = t;
    const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt)), z = zoneOf(b), camera = env.camera;
    cam.w = cam.w.map((v, i) => v + ((i === z ? 1 : 0) - v) * ease(1.7));
    zones.forEach((g, i) => { g.visible = cam.w[i] > 0.5; });
    let e = 0, lift = 0, len = 0, near = 0, far = 0; bg.setRGB(0, 0, 0);
    cam.w.forEach((q, i) => { const s = SHOT[i]; e += s.e * q; lift += s.lift * q; len += s.len * q; near += s.near * q; far += s.far * q; tmp.set(s.bg); bg.r += tmp.r * q; bg.g += tmp.g * q; bg.b += tmp.b * q; });
    // 終わり。ひとしずくが窓へ昇り、部屋がばら色になる
    if (w.done) { if (state.done < 0) { state.done = t; yaw0 = w.yaw; } } else state.done = -1;
    const since = state.done < 0 ? 0 : t - state.done, rise = smooth(0.6, 3.2, since);
    state.glow = smooth(3, 5.5, since);
    cam.end += ((w.done ? 1 : 0) - cam.end) * ease(0.9);
    e += (2 - e) * cam.end; lift += (5.4 - lift) * cam.end;
    bg.lerp(tmp.set('#8a3c62'), state.glow);
    env.scene.background = bg;
    skyColor.value.copy(bg);
    env.haze.color.copy(bg); env.haze.near = near; env.haze.far = far;
    const sky = SKY[z];
    env.sun.color.set('#fff2e6'); env.sun.intensity = sky[0]; env.fill.color.set(sky[2]); env.fill.groundColor.set(sky[3]); env.fill.intensity = sky[1]; env.rim.intensity = 0;
    const on = clamp((cam.w[z] - 0.5) * 2);
    lamps.forEach((l, i) => {
      const q = LAMPS[z][i];
      if (!q) { l.intensity = 0; return; }
      l.position.set(q[0], q[1], q[2]); l.color.set(q[3]); l.distance = q[5]; l.intensity = q[4] * on * (z === 5 ? 0.4 + state.glow : 1);
    });
    env.sun.position.set(-8, 40, 18);
    if (env.ball.material.emissive) { env.ball.material.emissive.set('#c8486c'); env.ball.material.emissiveIntensity = 0.28; }
    if (state.drop) {
      state.drop.visible = w.done && since < 3.25; state.gem.visible = w.done && since >= 3.2;
      if (w.done) env.ball.position.y = -999; // しずくに入れ替える。位置は毎こま戻る
      if (w.done) { state.drop.position.set(b.x, b.y, b.z).lerp(state.hole, rise); state.drop.position.y += Math.sin(rise * Math.PI) * 1.2; }
    }
    // 向きはそのまま、高さだけを変える
    if (!camera.position.equals(mine) && !w.done) cam.base = camera.position.length();
    const tall = clamp(1 / camera.aspect - 0.8, 0, 1.4), far6 = Math.max(cam.w[5], cam.end);
    const d = cam.base * (len + tall * (0.34 * far6 + 0.52 * cam.end) + cam.end * 0.06), a = e * Math.PI / 180;
    aim.set(0, lift, 0);
    // 窓の場面は、玉と窓のあいだを見る
    if (far6 > 0.01) { const k = far6 * (0.45 + cam.end * 0.4); aim.x += (WIN.c.x - b.x) * k * (w.done ? 1 : 0.6); aim.z += (WIN.c.z - b.z) * k * (w.done ? 1 : 0.6); aim.y += (WIN.c.y - 1.2 - b.y - aim.y) * far6 * cam.end; }
    const turn = w.done ? w.yaw - yaw0 : 0;
    aim.applyAxisAngle(UP, w.yaw);
    camera.position.set(Math.cos(a) * Math.SQRT1_2, Math.sin(a), Math.cos(a) * Math.SQRT1_2).multiplyScalar(d).applyAxisAngle(UP, turn).add(aim); mine.copy(camera.position);
    camera.near = Math.max(1, d * 0.3); camera.far = d + 160; camera.updateProjectionMatrix(); camera.lookAt(aim); camera.updateMatrixWorld();
    seeThrough(camera, env.ball, ease);
  },
};
