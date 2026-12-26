// 逆さまのガウディの見た目。前半の吊り模型と後半の塔は同じ形を返して使う
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, V3 = (a) => new THREE.Vector3(...a), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const GROUND = -1.3, MIRROR_Y = 5.8, FLIP_Y = 8.6, BACK_Y = 14.6;
const clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const GLASS = ['#ff4d5e', '#ffb12a', '#ffe64a', '#35c97a', '#2bb4e8', '#4a62e8', '#a45ae0'];
// [x, z, 長さ, 半径]。反転の主役と、背景の模型
const HERO = [[16.5, 10.5, 12, 2.1], [18.6, 6.4, 10, 1.6], [13.8, 14, 9, 1.7], [15.6, 6.6, 12.5, 1.5], [11.8, 17.6, 8, 1.4], [19, 11.6, 7, 1.1], [20.6, 3.6, 8.5, 1.2]];
const FAR = [[12.5, 4.5, 12, 1.8], [8.5, 8.5, 11, 1.7], [5.5, 12.5, 10, 1.6], [8.5, 2.5, 9, 1.3], [3, 17, 8, 1.3], [1, 9, 12, 1.5], [15, -1, 9, 1.4], [23, -1.5, 8, 1.2]];
const AFTER = [[-7, 18, 13, 2], [-2, 14, 14, 2.2], [3.5, 15.5, 11, 1.7], [-9, 26, 10, 1.5], [8, 16.5, 9, 1.4], [1.5, 20, 8, 1], [5, 21.5, 6.5, 0.9], [-6, 32, 8, 1.2], [13, 30, 4.5, 0.9], [27.5, 7, 9, 1.4], [30, 14, 6, 1.1], [26.5, 21, 4.5, 0.9], [31, 2, 10, 1.5], [21, 27, 3.5, 0.8]];
// 後半の床に落ちる色ガラスの影 [x, z, 色, 半径]
const SPOTS = [[20.2, 17, 1, 1.5], [19, 20.4, 4, 1.4], [17, 22.4, 0, 1.3], [13.6, 21.8, 3, 1.5], [11.4, 24.4, 6, 1.4], [10, 28, 2, 1.8], [7.4, 29.4, 4, 1.8], [5, 29, 0, 1.6], [4.4, 26.4, 3, 1.2], [3, 23.4, 5, 1.5], [-1.6, 25, 1, 1.4], [0.6, 31, 6, 1.5], [-3.4, 22, 4, 1.6], [-1, 20, 0, 1.3], [-2.6, 19.4, 2, 1]];

let turned = 0;
const flipped = () => turned > 0.5;
const BODY = ['#ffd9a0', '#ff9a86', '#8fe0c8', '#ffd24a', '#a8c4ff', '#f0a8d8', '#c8e878'];
const once = (make) => { let v; return () => (v ||= make()); };
const speck = (g, s, r, n, a, size) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,240,210,${a * r()})`; g.fillRect(r() * s, r() * s, 1 + r() * size, 1 + r() * size); } };
const PIC = {
  wood: (g, s) => {
    const r = rng(3); g.fillStyle = '#8a5c38'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(${24 + r() * 8},${36 + r() * 14}%,${28 + r() * 13}%)`; g.fillRect(0, i * s / 8, s, s / 8 - 2);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '40,18,6' : '230,180,120'},${0.1 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 2; const y = (i + r()) * s / 8; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 9 - 4, s * 0.6, y + r() * 9 - 4, s, y); g.stroke(); }
      g.fillStyle = '#d8a860'; for (const x of [0.06, 0.56]) { g.beginPath(); g.arc(((x + i * 0.31) % 1) * s, (i + 0.5) * s / 8, 3.4, 0, TAU); g.fill(); }
    }
  },
  rope: (g, s) => {
    g.fillStyle = '#3a2414'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (const [w, c] of [[s / 26, '#8a6434'], [s / 55, '#e2bc7c']]) { g.strokeStyle = c; g.lineWidth = w; for (let i = -8; i <= 16; i++) { g.beginPath(); g.moveTo(i * s / 8, 0); g.lineTo((i + 8) * s / 8, s); g.moveTo(i * s / 8, 0); g.lineTo((i - 8) * s / 8, s); g.stroke(); } }
    g.fillStyle = '#f2d69a'; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) if ((i + j) % 2 === 0) { g.beginPath(); g.arc(i * s / 8, j * s / 8, s / 48, 0, TAU); g.fill(); }
  },
  links: (g, s) => {
    PIC.wood(g, s);
    for (const y of [0.34, 0.5, 0.66]) for (let i = 0; i < 16; i++) { g.strokeStyle = '#21140c'; g.lineWidth = 9; g.beginPath(); g.ellipse((i + 0.5) * s / 16, y * s, s / 26, i % 2 ? s / 90 : s / 48, 0, 0, TAU); g.stroke(); g.strokeStyle = '#d9a94e'; g.lineWidth = 4; g.stroke(); }
  },
  // 割れタイル。格子の点をずらした多角形を目地で分ける
  shards: (g, s, seed, hues, grout, n) => {
    const r = rng(seed), P = [...Array(n)].map((_, i) => [...Array(n)].map((_, j) => [(i + (r() - 0.5) * 0.8) * s / n, (j + (r() - 0.5) * 0.8) * s / n]));
    const at = (i, j) => { const p = P[(i + n) % n][(j + n) % n]; return [p[0] + Math.floor(i / n) * s, p[1] + Math.floor(j / n) * s]; };
    g.fillStyle = grout; g.fillRect(0, 0, s, s);
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], k = (((i + n) % n) * 7 + ((j + n) % n) * 3);
      for (const tri of (k % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]])) {
        const c = tri.reduce((a, t) => [a[0] + q[t][0] / 3, a[1] + q[t][1] / 3], [0, 0]);
        g.fillStyle = hues[(k + tri[0] * 2 + Math.floor((i + n) % n / 2)) % hues.length]; g.beginPath(); tri.forEach((t, m) => g[m ? 'lineTo' : 'moveTo'](c[0] + (q[t][0] - c[0]) * 0.86, c[1] + (q[t][1] - c[1]) * 0.86)); g.fill();
        g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(c[0] - s / n / 8, c[1] - s / n / 8, s / n / 12, 0, TAU); g.fill();
      }
    }
  },
  bench: (g, s) => PIC.shards(g, s, 11, ['#1f9fb8', '#2b63b8', '#e8f0e0', '#f2b332', '#35a06a', '#e0583c'], '#f3ead4', 9),
  glass: (g, s) => PIC.shards(g, s, 23, GLASS, '#2a1c2a', 7),
  earth: (g, s) => PIC.shards(g, s, 31, ['#f6eee8', '#e0dce8', '#fff8f0', '#d0e4e0', '#dcd4f0', '#f4e0dc'], '#948c94', 6),
  stone: (g, s) => PIC.shards(g, s, 41, ['#fff2d4', '#fbe6bc', '#fff8e6', '#f4d8a8', '#ffeccc', '#f8e0b8'], '#c49a70', 12),
  bone: (g, s) => {
    const r = rng(7); g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const x = (i + (j % 2) / 2) * s / 8, y = (j + 0.5) * s / 5; for (const [dx] of [[0], [-s]]) { g.strokeStyle = '#a8906a'; g.lineWidth = 7; g.beginPath(); g.ellipse(x + dx + s * 0.02, y, s / 18, s / 12, 0.2, 0, TAU); g.stroke(); g.fillStyle = `hsl(40,42%,${72 + r() * 16}%)`; g.fill(); } }
    speck(g, s, r, 2600, 0.3, 4);
  },
  shell: (g, s) => {
    const r = rng(13);
    for (let i = 0; i < 24; i++) { g.fillStyle = `hsl(${i % 2 ? 16 + r() * 14 : 36},${70}%,${i % 2 ? 66 + r() * 10 : 86}%)`; g.fillRect(i * s / 24, 0, s / 24 + 1, s); g.fillStyle = 'rgba(130,60,40,.55)'; g.fillRect(i * s / 24, 0, 3, s); }
    for (let j = 0; j < 9; j++) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, j * s / 9 + Math.sin(x / s * TAU * 6) * 9); g.stroke(); }
    speck(g, s, r, 1200, 0.18, 3);
  },
  boards: (g, s) => {
    const r = rng(23); g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { const v = 190 + r() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i * s / 8, s, s / 8 - 4); g.fillStyle = '#707070'; g.fillRect(r() * s, i * s / 8, 4, s / 8); }
    speck(g, s, r, 2600, 0.3, 4);
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4;
    for (let i = 0; i < 5; i++) { const x = r() * s * 0.6 + s * 0.05, y = r() * s * 0.6 + s * 0.05, w = s * (0.12 + r() * 0.2), d = s * (0.1 + r() * 0.2); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + d * 2, x + w, y); g.stroke(); g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + w + 14, y); for (let k = 1; k < 8; k++) { const q = k / 8; g.moveTo(x + w * q, y); g.lineTo(x + w * q, y + d * 4 * q * (1 - q)); } g.stroke(); }
  },
  plan: (g, s) => {
    PIC.wood(g, s); const r = rng(17);
    for (let i = 0; i < 4; i++) { const x = r() * s * 0.7, y = r() * s * 0.7; g.save(); g.translate(x, y); g.rotate(r() - 0.5); g.fillStyle = '#d8c294'; g.fillRect(0, 0, s * 0.26, s * 0.2); g.strokeStyle = '#6a4020'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(k * s * 0.04 + 12, 12); g.quadraticCurveTo(k * s * 0.04 + 22, s * 0.24, k * s * 0.04 + 40, 12); g.stroke(); } g.restore(); }
    g.strokeStyle = 'rgba(235,240,255,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const x = r() * s * 0.6 + s * 0.05, y = r() * s * 0.6 + s * 0.05, w = s * (0.12 + r() * 0.2), d = s * (0.1 + r() * 0.2); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + d * 2, x + w, y); g.stroke(); g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + w + 14, y); for (let k = 1; k < 8; k++) { const q = k / 8; g.moveTo(x + w * q, y); g.lineTo(x + w * q, y + d * 4 * q * (1 - q)); } g.stroke(); }
  },
};
const TEX = {}, tx = (n) => (TEX[n] ||= canvasTex(1024, (g, s) => PIC[n](g, s)));
const floorMat = (n, o) => new THREE.MeshPhysicalMaterial({ map: tx(n), bumpMap: tx(n), bumpScale: 1.2, vertexColors: true, roughness: 0.45, clearcoat: 0.4, ...o });
const std = (o) => new THREE.MeshStandardMaterial(o);
// 玉の周りの色数を落として暗くする。タイルの上でも白い玉が一目で分かる
const BALL = { value: new THREE.Vector3(0, -99, 0) };
const calm = (m) => {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBall = BALL;
    sh.vertexShader = 'varying vec3 vCalm;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCalm = transformed;');
    sh.fragmentShader = 'varying vec3 vCalm;\nuniform vec3 uBall;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat near = 1.0 - smoothstep(0.95, 2.0, distance(vCalm, uBall));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * 0.1 + vec3(0.018, 0.01, 0.06), near * 0.96);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - near * 0.9;');
  };
  return m;
};
const M = {
  wood: once(() => floorMat('wood')), rope: once(() => floorMat('rope', { clearcoat: 0, roughness: 0.8 })), links: once(() => floorMat('links')),
  bench: once(() => calm(floorMat('bench', { roughness: 0.2, clearcoat: 0.3 }))), bone: once(() => calm(floorMat('bone', { clearcoat: 0.2 }))), shell: once(() => calm(floorMat('shell', { roughness: 0.3, clearcoat: 0.3, color: '#b89090' }))),
  glass: once(() => calm(floorMat('glass', { roughness: 0.2, clearcoat: 0.3, emissive: lin('#ffffff'), emissiveMap: tx('glass'), emissiveIntensity: 0.3 }))),
  mirror: once(() => std({ color: '#cfe4f0', metalness: 0.8, roughness: 0.2, vertexColors: true, emissive: lin('#3a6890'), emissiveIntensity: 0.4 })),
  under: once(() => std({ color: '#6a4428', map: tx('wood'), roughness: 0.6, side: THREE.DoubleSide })),
  underTile: once(() => std({ color: '#d8b088', map: tx('earth'), roughness: 0.5, side: THREE.DoubleSide })),
  iron: once(() => std({ color: '#f0c060', metalness: 0.7, roughness: 0.32, emissive: lin('#b06818'), emissiveIntensity: 0.55 })),
  brass: once(() => std({ color: '#f0c064', metalness: 1, roughness: 0.22 })),
  sack: once(() => std({ color: '#ffffff', vertexColors: true, roughness: 0.85 })),
  stone: once(() => { const m = std({ map: tx('stone'), bumpMap: tx('stone'), vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * 0.22;'); }; return m; }),
  tile: once(() => std({ vertexColors: true, roughness: 0.15, metalness: 0.2 })),
  jewel: once(() => std({ color: '#ffffff', vertexColors: true, roughness: 0.2, emissive: lin('#ffffff'), emissiveIntensity: 0 })),
  bench0: once(() => std({ map: tx('boards'), roughness: 0.7, vertexColors: true })),
  earth: once(() => std({ map: tx('earth'), bumpMap: tx('earth'), roughness: 0.6, vertexColors: true })),
};
// 色を頂点に焼いてまとめる
const paintBy = (geo, f) => {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { col.set(f(p.getX(i), p.getY(i), p.getZ(i), n.getY(i))); c.set([col.r, col.g, col.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};
const tint = (g, c) => paintBy(g, () => c);
const at = (g, x, y, z) => g.translate(x, y, z);
const joined = (list, m, shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = shadow; return o; };
const many = (geo, m, list) => {
  const o = new THREE.InstancedMesh(geo, m, list.length), mm = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach((q, i) => { Q.setFromUnitVectors(UP, q.d || UP); mm.compose(V3(q.p), Q, V3(typeof q.s === 'number' ? [q.s, q.s, q.s] : q.s || [1, 1, 1])); o.setMatrixAt(i, mm); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = o.receiveShadow = true; return o;
};
const tube = (pts, r, seg = 24, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const glowTex = once(() => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const halo = (color, size, k = 1) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, opacity: k, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.scale.setScalar(size); return fx(o); };
const sackGeo = once(() => tint(new THREE.LatheGeometry([[0.001, -0.5], [0.3, -0.46], [0.42, -0.26], [0.36, 0.02], [0.15, 0.24], [0.08, 0.32], [0.17, 0.42], [0.001, 0.42]].map((p) => new THREE.Vector2(...p)), 14), '#ffffff'));

// 塔の形。t は根元 0 から先 1
// 床の色 [x, z, 色]: 図面と石こうの部屋、吊り模型の森、月の天窓、鏡の間
const FLOOR = [[-28, 9, '#f4e4c0'], [-12, -1, '#0a5a44'], [3, -13, '#122a80'], [15, 5, '#e4f2ff']];
// 後半の床: 鏡の先は海、貝の下は草地、花の下は藤と夜の青
const FLOOR1 = [[15, 5, '#38a0b8'], [5, 15, '#68a848'], [-5, 20, '#8868c0'], [-15, 8, '#304090'], [30, 25, '#d88850']];
// kind: 0 放物線(吊り模型と同じ形) 1 段々の細い塔 2 ふくらんだ丸屋根 3 先のとがった針
const SHAPE = [
  (t) => Math.pow(1 - t * t, 0.55) * (1 - 0.3 * t),
  (t) => 0.82 - Math.floor(t * 5) * 0.15 - 0.08 * ((t * 5) % 1),
  (t) => (t < 0.45 ? 0.95 : 0.95 * Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.55) ** 2))) * (1 + 0.28 * Math.sin(Math.min(1, t / 0.75) * Math.PI)),
  (t) => Math.pow(1 - t, 1.7) * 1.05 + (Math.abs(t - 0.62) < 0.07 ? 0.3 : 0),
];
const radius = (R, t, kind = 0) => R * SHAPE[kind](t) + 0.04;
const strand = (x, z, L, R, a, t, kind) => { const r = radius(R, t, kind); return [x + Math.cos(a) * r, -L * t, z + Math.sin(a) * r]; };
// 吊り模型(鎖と砂袋)と、それを肉付けした石の塔。根元が y=0、先が下
function model(list, seed, mixed) {
  const chain = new THREE.Group(), stone = new THREE.Group(), r = rng(seed);
  const links = [], bags = [], wires = [], shells = [], windows = [], jewels = [], rings = [];
  list.forEach(([x, z, L, R], n) => {
    const kind = mixed ? n % 4 : 0, N = 10, hue = GLASS[(n * 3) % 7], body = BODY[n % 7];
    rings.push(at(new THREE.TorusGeometry(radius(R, 0), 0.11, 8, 40).rotateX(Math.PI / 2), x, 0, z));
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, pts = [...Array(13)].map((_, k) => strand(x, z, L, R, a, k / 12));
      wires.push(tube(pts, 0.07, 24, 4));
      for (let k = 1; k < 24; k++) { const p = strand(x, z, L, R, a, k / 24); links.push({ p, s: 1, d: V3(strand(x, z, L, R, a, (k + 1) / 24)).sub(V3(p)).normalize() }); }
      for (const t of [0.34, 0.62]) if ((i + Math.round(t * 10)) % 2 === 0) { const p = strand(x, z, L, R, a, t); bags.push({ p: [p[0], p[1] - 0.42, p[2]], s: 0.6 + r() * 0.2, c: body }); wires.push(tube([p, [p[0], p[1] - 0.3, p[2]]], 0.015, 2, 3)); }
      // 隣の鎖へ渡すたるみ
      for (const t of [0.22, 0.5, 0.76]) { const p = strand(x, z, L, R, a, t), q = strand(x, z, L, R, a + TAU / N, t); wires.push(tube([p, [(p[0] + q[0]) / 2, p[1] - 0.35, (p[2] + q[2]) / 2], q], 0.02, 8, 3)); }
    }
    bags.push({ p: [x, -L - 0.55, z], s: 1.2 + R * 0.35, c: body });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, q = radius(R, 0); wires.push(tube([[x + Math.cos(a) * q, 0, z + Math.sin(a) * q], [x, 9, z]], 0.04, 1, 4)); }
    const prof = [...Array(33)].map((_, k) => { const t = k / 32, rib = 1 + 0.07 * Math.cos(t * L * 4.2); return new THREE.Vector2(radius(R, t, kind) * 0.9 * rib, -L * t); });
    const shell = new THREE.LatheGeometry(prof, 30), uv = shell.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(R)), uv.getY(i) * L / 8);
    shells.push(at(paintBy(shell, (px, py, pz) => { const t = -py / L, band = Math.floor(t * 9), turn = Math.sin(Math.atan2(pz, px) * 5 + t * 16); return t > 0.74 ? (turn > 0 ? body : '#fff6e0') : band % 3 === 2 ? '#fff6e0' : body; }), x, 0, z));
    // 尾根。吊ったときの鎖の線がそのまま石の筋になる
    for (let i = 0; i < N; i += 2) shells.push(tint(tube([...Array(13)].map((_, k) => strand(x, z, L, R * 0.93, i / N * TAU, k / 12, kind)), 0.07, 24, 5), '#fff2d4'));
    for (let k = 3; k < 15; k += 3) for (let i = 0; i < 5; i++) { const t = k / 20, a = i / 6 * TAU + k * 0.4, q = radius(R, t, kind) * 0.93; windows.push({ p: [x + Math.cos(a) * q, -L * t, z + Math.sin(a) * q], s: [0.13, 0.26, 0.13], c: GLASS[(i + k + n) % 7] }); }
    jewels.push(at(tint(new THREE.IcosahedronGeometry(0.42, 0), hue), x, -L - 0.4, z), at(tint(new THREE.TorusGeometry(0.62, 0.07, 6, 24), '#ffe08a'), x, -L - 0.4, z), at(tint(new THREE.TorusGeometry(0.62, 0.07, 6, 24).rotateY(Math.PI / 2), '#ffe08a'), x, -L - 0.4, z));
  });
  chain.add(joined(wires, M.iron()), many(new THREE.TorusGeometry(0.085, 0.028, 4, 8), M.iron(), links.map((q, i) => ({ ...q, s: [1, 1.5, i % 2 ? 0.4 : 1] }))), many(sackGeo(), M.sack(), bags));
  stone.add(joined(shells, M.stone()), many(new THREE.SphereGeometry(1, 8, 6), M.jewel(), windows), joined(jewels, M.jewel()));
  const rim = joined(rings.map((g) => tint(g, '#ffd27a')), M.tile());
  return { chain, stone, rim };
}

// 床の色ガラスの影
const lit = new THREE.Color(), hueC = new THREE.Color();
function shadow(x, z) {
  lit.set('#f4ece4');
  for (const [sx, sz, c, r] of SPOTS) { const q = 1 - Math.hypot(x - sx, z - sz) / r; if (q > 0) lit.lerp(hueC.set(GLASS[c]), smooth(q * 1.8) * 0.85); }
  return lit;
}
const SHEET = {
  links: [M.links, M.under], net: [M.rope, M.under], plank: [M.wood, M.under], pool: [M.mirror, M.under],
  bench: [M.bench, M.underTile], bonefloor: [M.bone, M.underTile], shell: [M.shell, M.underTile], eye: [M.glass, M.underTile], glass: [M.glass, M.underTile],
};
const COLORED = new Set(['bench', 'bonefloor', 'shell']);

const MOVER = {
  hammer(m, kit) {
    const g = new THREE.Group(), o = new THREE.Group(), bag = new THREE.Mesh(sackGeo(), M.sack().clone()); bag.material.color.set('#d8a866'); bag.scale.setScalar(m.r * 2.3); bag.position.y = -m.len; bag.castShadow = true;
    const rope = []; for (let k = 0; k < 22; k++) rope.push({ p: [0, -k * (m.len - 0.6) / 22, 0], s: [1.3, 1.9, k % 2 ? 0.5 : 1.3] });
    const band = shade(new THREE.Mesh(new THREE.TorusGeometry(m.r * 0.86, 0.06, 8, 32), std({ color: '#d03a28', roughness: 0.5 }))); band.rotation.x = Math.PI / 2; band.position.y = -m.len - 0.1;
    o.add(bag, many(new THREE.TorusGeometry(0.085, 0.028, 4, 8), M.iron(), rope), band); o.position.set(m.x, m.y, m.z);
    const posts = [-1.9, 1.9].map((dx) => at(new THREE.CylinderGeometry(0.1, 0.14, 7, 10), m.x + dx, m.y - 3.3, m.z - 1.1)), head = at(new THREE.BoxGeometry(4.2, 0.24, 0.24), m.x, m.y + 0.15, m.z - 1.1), axle = at(new THREE.BoxGeometry(0.2, 0.2, 1.3), m.x, m.y + 0.1, m.z - 0.55);
    g.add(o, joined([...posts, head, axle], M.under())); kit.anim.push(() => { o.rotation.z = m.th; }); return g;
  },
  bump(m, kit) {
    const g = new THREE.Group(), prof = [[0.34, 0], [0.22, 0.15], [0.15, 0.45], [0.19, 0.75], [0.34, 0.95], [0.3, 1.1], [0.001, 1.15]].map((p) => new THREE.Vector2(...p));
    const body = shade(new THREE.Mesh(new THREE.LatheGeometry(prof, 16), std({ color: '#f2e6ca', roughness: 0.4 })));
    g.add(body); kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); }); return g;
  },
  tray(m, kit) {
    const g = new THREE.Group(), car = new THREE.Group(), W = m.hw, floor = box(W * 2, 0.14, W * 2, M.under()); floor.position.y = -0.07;
    const wall = (dx, dz) => { const o = joined([...[0.18, 0.34, 0.5].map((y) => at(new THREE.BoxGeometry(dx ? 0.09 : W * 2, 0.09, dx ? W * 2 : 0.09), 0, y, 0)), ...[-0.8, -0.4, 0, 0.4, 0.8].map((q) => at(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 6), dx ? 0 : q, 0.26, dx ? q : 0))], M.brass()); o.position.set(dx * W, 0, dz * W); return o; };
    const e = wall(1, 0), west = wall(-1, 0), n = wall(0, -1), s = wall(0, 1);
    const ropes = joined([-1, 1].flatMap((i) => [-1, 1].map((j) => tube([[i * W, 0, j * W], [0, 2.4, 0]], 0.03, 1, 5))), M.iron());
    const long = cyl(0.03, 0.03, 8, M.iron(), 6); long.position.y = 6.4;
    car.add(floor, e, west, n, s, ropes, long);
    const weight = new THREE.Group(), sack = new THREE.Mesh(sackGeo(), M.sack().clone()); sack.material.color.set('#d8a866'); sack.scale.setScalar(1.7); sack.castShadow = true; const line = cyl(0.03, 0.03, 9, M.iron(), 6); line.position.y = 5; weight.add(sack, line);
    g.add(car, weight);
    kit.anim.push(() => { car.position.set(m.x, m.y, m.z); n.visible = m.s > 0.02; s.visible = m.s < 0.98; weight.position.set(m.x + 2.4, m.a[1] + m.b[1] - m.y - 0.6, m.z - 0.5); });
    return g;
  },
  seesaw(m, kit) {
    const g = new THREE.Group(), o = new THREE.Group(), top = box(m.len * 2, 0.18, m.hw * 2, std({ map: tx('wood'), roughness: 0.5 })); top.position.y = -0.09;
    const rim = joined([-1, 1].map((k) => at(new THREE.BoxGeometry(m.len * 2, 0.07, 0.07), 0, 0.02, k * m.hw)), M.brass());
    const pans = [-1, 1].map((k) => { const p = new THREE.Group(), dish = cyl(0.6, 0.4, 0.18, M.brass(), 24), c = joined([-1, 1].map((j) => tube([[j * 0.55, 0, 0], [0, 1.3, 0]], 0.02, 1, 4)), M.iron()), s = new THREE.Mesh(sackGeo(), M.sack().clone()); s.material.color.set('#c9995e'); s.position.y = 0.5; p.add(dish, c, s); p.userData.k = k; return p; });
    o.add(top, rim); o.position.set(m.x, m.y, m.z); g.add(o, ...pans);
    const foot = cyl(0.15, 0.45, 2.4, M.under(), 16); foot.position.set(m.x, m.y - 1.45, m.z); g.add(foot);
    kit.anim.push(() => { o.rotation.z = m.a; for (const p of pans) { const k = p.userData.k; p.position.set(m.x + k * m.len * 0.82 * Math.cos(m.a), m.y + k * m.len * 0.82 * Math.sin(m.a) - 2, m.z + m.hw + 0.3); } }); return g;
  },
};

export default {
  ground: GROUND, dust: [0.12, 0.07, '#ffd890'],
  floor: { main: ['#ffffff', '#ecd9c4'], table: ['#ffffff', '#ead6c0'], cloth: ['#ffffff', '#ecdcc4'], cloud: ['#ffffff', '#f4f0ff'] },
  trim: { color: '#f0b850', metalness: 0.9, roughness: 0.25 }, rail: { color: '#e8b252', metalness: 0.9, roughness: 0.3 },
  mat: (n) => ({ main: M.wood, table: M.wood, cloth: M.rope, cloud: M.glass }[n] || M.wood)(),
  side: () => M.under(),
  paint(s, u, v, p) { return COLORED.has(s.skin) ? shadow(p[0], p[2]) : '#ffffff'; },
  sheet(s, kit) {
    const [top, under] = SHEET[s.skin] || SHEET.plank, paint = COLORED.has(s.skin) ? (u, v, p) => shadow(p[0], p[2]) : undefined;
    const g = sheetMesh(s, top(), under(), kit.anim, 0.22, paint);
    if (s.skin === 'glass' || s.skin === 'eye') kit.anim.push(() => { g.visible = flipped(); });
    if (s.skin === 'pool') {
      const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.16, 10, 72).rotateX(Math.PI / 2), M.brass())); rim.position.set(23, 7.28, 14); rim.rotation.y = 0; g.add(rim);
      const rip = [0, 1, 2].map((i) => { const o = fx(new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); o.position.set(23, 7.45, 14); g.add(o); return o; });
      kit.anim.push((t) => rip.forEach((o, i) => { const k = (t * 0.35 + i / 3) % 1; o.scale.setScalar(0.3 + k * 2.6); o.material.opacity = 0.5 * (1 - k); }));
    }
    return g;
  },
  rails(list) {
    const bars = [], knobs = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1];
      bars.push(tube([[-L / 2, h - 0.02, 0], [0, h - 0.1, 0], [L / 2, h - 0.02, 0]], 0.05, 6, 6).applyMatrix4(X), at(new THREE.CylinderGeometry(0.04, 0.05, h * 2, 6), -L / 2, 0, 0).applyMatrix4(X));
      knobs.push(at(new THREE.SphereGeometry(0.09, 8, 6), -L / 2, h, 0).applyMatrix4(X));
    }
    return joined([...bars, ...knobs], M.brass());
  },
  mover: (m, kit) => MOVER[m.type]?.(m, kit) || null,
  float(f, kit) {
    // 'drift' は手放しで花へ降ろすための見えない流れ
    if (f.skin === 'drift') return new THREE.Group();
    if (f.skin === 'light') f = { ...f, x: -2.2, z: 24.6, w: 4.4, d: 4.6, y0: 13.4, y1: 6 };
    const g = new THREE.Group(), x = f.x + f.w / 2, z = f.z + f.d / 2, h = f.y0 - f.y1, up = f.v < 0, n = 90, list = [], r = rng(up ? 5 : 6);
    for (let i = 0; i < n; i++) list.push({ a: r() * TAU, q: 0.4 + Math.sqrt(r()) * f.w * 0.4, k: r() });
    const bits = fx(many(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), list.map((q, i) => ({ p: [0, 0, 0], c: up ? GLASS[i % 7] : '#bfe4ff' })))); bits.frustumCulled = false;
    const mm = new THREE.Matrix4(), S = new THREE.Vector3(1, 2.4, 1); Q.identity();
    g.add(bits);
    for (let i = 0; i < 4; i++) { const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(f.w * 0.42, 0.025, 4, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: up ? GLASS[i + 1] : '#8fc8f0', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }))); ring.userData.i = i; g.add(ring); }
    kit.anim.push((t) => {
      if (up) g.visible = flipped();
      list.forEach((q, i) => { const k = (q.k + (up ? 1 : -1) * t * 0.22 + 100) % 1; mm.compose(new THREE.Vector3(x + Math.cos(q.a + t * 0.6) * q.q, f.y1 + k * h, z + Math.sin(q.a + t * 0.6) * q.q), Q.identity(), S); bits.setMatrixAt(i, mm); }); bits.instanceMatrix.needsUpdate = true;
      for (const o of g.children) if (o.userData.i !== undefined) o.position.set(x, f.y1 + ((o.userData.i / 4 + (up ? 1 : -1) * t * 0.2 + 100) % 1) * h, z);
    });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const ring = shade(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 48).rotateX(Math.PI / 2), M.brass())); ring.position.set(x, G.h + 0.14, z);
    const petals = []; for (let i = 0; i < 14; i++) petals.push({ p: [x + Math.cos(i / 14 * TAU) * 1.25, G.h + 0.35, z + Math.sin(i / 14 * TAU) * 1.25], s: [0.16, 0.42, 0.16], c: GLASS[i % 7] });
    const crown = many(new THREE.OctahedronGeometry(1, 0), std({ roughness: 0.1, emissive: lin('#ffffff'), emissiveIntensity: 0.25 }), petals), glow = halo('#ffe0a0', 3.6, 0.55); glow.position.set(x, G.h + 1, z);
    g.add(ring, crown, glow); kit.anim.push((t) => { g.visible = flipped(); ring.position.y = G.h + 0.4 + 0.26 * Math.sin(t * 2); glow.scale.setScalar(3.4 + 0.3 * Math.sin(t * 3)); }); return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.x + 0.25, z = c.z + 0.25, lamp = std({ color: '#5a4030', emissive: lin(GLASS[(i + 1) % 7]), emissiveIntensity: 0 });
    g.add(joined([tube([[x, c.h, z], [x, c.h + 1, z], [x + 0.2, c.h + 1.35, z + 0.2], [x + 0.42, c.h + 1.15, z + 0.42]], 0.04, 16, 6)], M.brass()));
    const bulb = new THREE.Mesh(sackGeo(), lamp), glow = halo(GLASS[(i + 1) % 7], 1.3, 0); bulb.scale.setScalar(0.45); bulb.position.set(x + 0.42, c.h + 0.95, z + 0.42); glow.position.copy(bulb.position); g.add(bulb, glow);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = k * 2.4; glow.material.opacity = k * 0.7; }); return g;
  },
  sky(g, W, H, r, glow) {
    for (let i = 0; i < 26; i++) glow(r() * W, r() * H, 40 + r() * 130, ['255,190,90', '255,150,80', '200,120,200', '120,190,230'][i % 4], 0.12 + r() * 0.16);
    g.strokeStyle = 'rgba(255,200,120,.16)'; g.lineWidth = 3;
    for (let i = 0; i < 24; i++) { const x = r() * W, w = 60 + r() * 240, d = 80 + r() * 420; g.beginPath(); g.moveTo(x, -10); g.quadraticCurveTo(x + w / 2, d * 2, x + w, -10); g.stroke(); }
  },
  build(kit) {
    const { group, anim } = kit, r = rng(29);
    const plane = (m, rep) => { const geo = new THREE.PlaneGeometry(200, 200, 1, 1).rotateX(-Math.PI / 2), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * rep); const o = new THREE.Mesh(geo, m); o.position.set(10, GROUND, 14); o.receiveShadow = true; group.add(o); return o; };
    const floor0 = plane(M.bench0(), 16), floor1 = plane(M.earth(), 14);
    const painted = (o, rep, spots) => {
      o.geometry.dispose(); o.geometry = new THREE.PlaneGeometry(200, 200, 100, 100).rotateX(-Math.PI / 2);
      const pos = o.geometry.attributes.position, uv = o.geometry.attributes.uv, col = new Float32Array(pos.count * 3), c = new THREE.Color(), tint = spots.map((q) => new THREE.Color(q[2]));
      for (let i = 0; i < pos.count; i++) { const w = spots.map(([x, z]) => 1 / (1e-3 + Math.hypot(pos.getX(i) + 10 - x, pos.getZ(i) + 14 - z) ** 6)), sum = w.reduce((a, b) => a + b); c.setRGB(0, 0, 0); w.forEach((v, k) => { c.r += tint[k].r * v / sum; c.g += tint[k].g * v / sum; c.b += tint[k].b * v / sum; }); col.set([c.r, c.g, c.b], i * 3); uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * rep); }
      o.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    };
    painted(floor0, 16, [...FLOOR, [-10, 0, '#0a5a44']]); painted(floor1, 14, FLOOR1);
    // 反転の主役
    const hero = model(HERO, 2), heroG = new THREE.Group(); heroG.add(hero.chain, hero.stone, hero.rim); group.add(heroG);
    // 前半の模型と、後半の塔の森
    const far = model(FAR, 3), farG = new THREE.Group(); farG.add(far.chain, far.rim); farG.position.y = 23; group.add(farG);
    const after = model(AFTER, 4, true), afterG = new THREE.Group(); afterG.add(after.stone, after.rim); afterG.scale.y = -1; afterG.position.y = GROUND; group.add(afterG);
    // 天井の梁と工房の灯り
    const beams = [], lamps = [];
    for (const [x, z, L, R] of FAR) { beams.push(at(new THREE.BoxGeometry(R * 2.6, 0.22, 0.3), x, 0.16, z), at(new THREE.BoxGeometry(0.3, 0.22, R * 2.6), x, 0.16, z), at(new THREE.CylinderGeometry(0.06, 0.06, 7, 6), x, 3.6, z)); }
    farG.add(joined(beams, M.under()));
    const workshop = new THREE.Group(); group.add(workshop);
    for (const [x, y, z] of [[1, 23, 19], [6, 22, 17], [7.5, 20.5, 11], [12, 20.5, 8], [15.5, 20, 2], [22, 19, 0], [28, 18.6, 3], [-1, 22, 26], [12, 16, 20], [19, 17, 17]]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), std({ color: '#000', emissive: lin('#ffb050'), emissiveIntensity: 2.2 })); bulb.position.set(x, y, z);
      const glow = halo('#ff9a38', 1.3, 0.4); glow.position.copy(bulb.position); workshop.add(bulb, glow);
      lamps.push(at(new THREE.ConeGeometry(0.55, 0.45, 20, 1, true), x, y + 0.3, z), at(new THREE.CylinderGeometry(0.02, 0.02, 9, 4), x, y + 5, z));
    }
    workshop.add(joined(lamps, M.brass(), false));
    // 梁から梁へ深くたれる鎖
    const swags = [], beads = [], weights = [];
    for (const [a, b, sag] of [[[1, 25, 18], [9, 25, 9], 6], [[9, 25, 9], [20, 24, 1], 7], [[-4, 24, 28], [6, 26, 17], 6], [[6, 24, 14], [17, 23, 6], 8], [[-2, 23, 22], [10, 24, 7], 9], [[17, 23, 6], [29, 21, 0], 6], [[8, 21, 8], [18, 20, 1], 5], [[0, 22, 17], [7, 21, 10], 4]]) {
      const A = V3(a), B = V3(b), pt = (t) => A.clone().lerp(B, t).add(V3([0, -sag * (1 - Math.pow(2 * t - 1, 2)), 0]));
      swags.push(tube([...Array(17)].map((_, k) => pt(k / 16).toArray()), 0.05, 48, 4));
      for (let k = 0; k < 60; k++) beads.push({ p: pt(k / 60).toArray(), d: pt((k + 1) / 60).sub(pt(k / 60)).normalize(), s: [1.6, 2.2, k % 2 ? 0.6 : 1.6] });
      for (const t of [0.25, 0.5, 0.75]) { const p = pt(t); weights.push({ p: [p.x, p.y - 0.8, p.z], s: t === 0.5 ? 1.2 : 0.8, c: '#e0bc80' }); swags.push(tube([p.toArray(), [p.x, p.y - 0.5, p.z]], 0.025, 2, 3)); }
    }
    workshop.add(joined(swags, M.iron()), many(new THREE.TorusGeometry(0.085, 0.028, 4, 8), M.iron(), beads), many(sackGeo(), M.sack(), weights));
    const pools = [];
    for (const [x, z, q] of [[-24, 8, 9], [-14, 2, 9], [-8, -8, 11], [-14, -12, 9], [-2, -2, 8], [-28, -4, 8]]) pools.push(at(new THREE.PlaneGeometry(q, q).rotateX(-Math.PI / 2), x, GROUND + 0.04, z));
    workshop.add(fx(new THREE.Mesh(mergeGeometries(pools), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ff9a40', opacity: 0.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))));
    const panesOnFloor = [];
    for (const [x, z] of [[0, -16], [6, -10], [-2, -11], [8, -18], [1, -7], [12, 1], [18, 8]]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) panesOnFloor.push(at(new THREE.PlaneGeometry(1.7, 2.6).rotateX(-Math.PI / 2), i * 2, 0, j * 3).rotateY(0.5).translate(x, GROUND + 0.05, z));
    workshop.add(fx(new THREE.Mesh(mergeGeometries(panesOnFloor), new THREE.MeshBasicMaterial({ color: '#6a9cf0', opacity: 0.34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))));
    const silver = std({ color: '#c8e0ff', metalness: 0.95, roughness: 0.18 }), water = [], glint = [];
    for (const [x, z, q] of [[15, 5, 6.5], [21, 2, 3], [9, 10, 2.6], [19, 12, 2], [10, -1, 1.8]]) { water.push(at(new THREE.CircleGeometry(q, 48).rotateX(-Math.PI / 2), x, GROUND + 0.1, z)); for (const k of [0.45, 0.75, 1]) glint.push(at(new THREE.TorusGeometry(q * k, 0.06, 4, 56).rotateX(Math.PI / 2), x, GROUND + 0.14, z)); }
    workshop.add(joined(water, silver, false), joined(glint, std({ color: '#ffffff', emissive: lin('#a0c8ff'), emissiveIntensity: 0.8 }), false));
    const gear = [];
    for (const [x, z, q] of [[7, 25, 2.2], [26, 18, 2.6], [15, 3, 1.8], [30, 6, 2], [1, 12, 2.4], [20, 26, 1.7]]) {
      gear.push(at(new THREE.TorusGeometry(q, 0.2, 8, 40).rotateX(Math.PI / 2), x, GROUND + 0.25, z), at(new THREE.TorusGeometry(q * 0.6, 0.08, 6, 32).rotateX(Math.PI / 2), x, GROUND + 0.25, z), at(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 16), x, GROUND + 0.25, z));
      for (let i = 0; i < 4; i++) gear.push(at(new THREE.BoxGeometry(q * 2, 0.12, 0.18).rotateY(i * Math.PI / 4), x, GROUND + 0.25, z));
    }
    workshop.add(joined(gear, M.under()));
    // 作業台の上の砂袋の山と糸巻き
    const heap = [], spools = [];
    for (let k = 0; k < 120; k++) { const x = -8 + r() * 38, z = -5 + r() * 34, s = 0.5 + r() * 0.9; heap.push({ p: [x, GROUND + s * 0.4, z], s, c: ['#b98a58', '#a87848', '#d0a468', '#8a5a38'][k % 4] }); if (k % 8 === 0) spools.push({ p: [x + 1.3, GROUND + 0.4, z + 0.7], s: [0.7, 0.8 + r(), 0.7], c: ['#a04030', '#c08030', '#406878'][k % 3] }); }
    const sacks = many(sackGeo(), M.sack(), heap), reel = many(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), std({ roughness: 0.5 }), spools); workshop.add(sacks, reel);
    // 出だし。図面と石こう模型の机
    const desk = [], papers = [], plaster = [], tools = [];
    const onDesk = (g, x, y, z) => g.translate(x, y, z).rotateY(Math.PI / 4).translate(-3.2, 16.8, 18.8);
    desk.push(onDesk(new THREE.BoxGeometry(10.5, 0.35, 5.6), 0, -0.18, 0));
    for (const i of [-1, 1]) for (const j of [-1, 1]) desk.push(onDesk(new THREE.CylinderGeometry(0.16, 0.22, 6, 8), i * 4.8, -3.3, j * 2.4));
    for (const [x, z, a, w, d] of [[-3.3, 0.7, 0.2, 3.2, 2.3], [0.2, 1.3, -0.15, 2.8, 2], [3.5, 0.6, 0.35, 3, 2.2], [-1.4, -1.4, -0.3, 2.4, 1.7]]) { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(a); papers.push(onDesk(g, x, 0.02 + papers.length * 0.006, z)); }
    for (const [x, z, h, q] of [[-4.2, -1.6, 2.6, 0.62], [-3, -1.9, 3.6, 0.7], [-1.9, -1.5, 2.2, 0.5], [2.6, -1.7, 1.8, 0.55], [3.8, -1.4, 3, 0.66]]) {
      const prof = [...Array(17)].map((_, k) => new THREE.Vector2(q * SHAPE[0](k / 16) + 0.03, h * k / 16));
      plaster.push(onDesk(new THREE.LatheGeometry(prof, 14), x, 0, z), onDesk(new THREE.TorusGeometry(q * 0.5, 0.05, 6, 18).rotateX(Math.PI / 2), x, h * 0.55, z), onDesk(new THREE.SphereGeometry(0.11, 10, 8), x, h + 0.08, z));
    }
    for (const [x, w] of [[-1.8, 0], [0, 1], [1.6, 2]]) plaster.push(onDesk(new THREE.TorusGeometry(0.75, 0.13, 8, 20, Math.PI), x, 0, -0.5 - w * 0.12));
    tools.push(onDesk(new THREE.BoxGeometry(4.2, 0.08, 0.28).rotateY(0.25), 0.8, 0.12, 2.3), onDesk(new THREE.ConeGeometry(0.07, 1.7, 8).rotateZ(1.45), 4.2, 0.12, 2.2), onDesk(new THREE.ConeGeometry(0.07, 1.7, 8).rotateZ(1.75), 4.2, 0.12, 1.9), onDesk(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), 4.7, 1.2, -0.4), onDesk(new THREE.ConeGeometry(0.7, 0.7, 20, 1, true).rotateZ(0.7), 4.3, 2.5, -0.4));
    const drawing = canvasTex(512, (g, q) => { g.fillStyle = '#2a5a9a'; g.fillRect(0, 0, q, q); g.strokeStyle = 'rgba(235,245,255,.9)'; g.lineWidth = 3; g.strokeRect(14, 14, q - 28, q - 28); for (let i = 0; i < 5; i++) { const x = 40 + i * 92, d = 300 - (i % 2) * 90 - i * 14; g.beginPath(); g.moveTo(x, 420); g.quadraticCurveTo(x + 36, 420 - d * 2, x + 72, 420); g.stroke(); for (let k = 80; k < 420; k += 46) { g.beginPath(); g.moveTo(x + 10, k + 6); g.lineTo(x + 62, k + 6); g.globalAlpha = 0.35; g.stroke(); g.globalAlpha = 1; } } g.beginPath(); g.moveTo(20, 440); g.lineTo(q - 20, 440); g.stroke(); });
    workshop.add(joined(desk, std({ map: tx('wood'), color: '#e0b890', roughness: 0.5 })), joined(papers, std({ map: drawing, roughness: 0.8 })), joined(plaster, std({ color: '#f2eee4', roughness: 0.75 })), joined(tools, M.brass()));
    const lampLight = halo('#fff0d0', 2.4, 0.5); lampLight.position.set(-0.4, 19, 15.6); workshop.add(lampLight);
    // 天秤の奥の大きな天窓。月の光が斜めに差す
    const sky = [], bars = [];
    const inWall = (g, x, y) => g.translate(x, y, 0).rotateY(Math.PI / 4).translate(14.5, 12.5, -4.5);
    sky.push(inWall(new THREE.PlaneGeometry(10, 8), 0, 0), inWall(new THREE.CircleGeometry(5, 40, 0, Math.PI), 0, 4));
    for (let i = -2; i <= 2; i++) bars.push(inWall(new THREE.BoxGeometry(0.22, 8, 0.3), i * 2.5, 0));
    for (let j = -2; j <= 2; j++) bars.push(inWall(new THREE.BoxGeometry(10.2, 0.2, 0.3), 0, j * 2));
    for (const q of [5, 2.6]) bars.push(inWall(new THREE.TorusGeometry(q, 0.18, 8, 40, Math.PI), 0, 4));
    for (let i = 1; i < 6; i++) bars.push(inWall(new THREE.BoxGeometry(0.16, 5, 0.2).translate(0, 2.5, 0).rotateZ(Math.PI / 2 - i * Math.PI / 6), 0, 4));
    const night = canvasTex(512, (g, q) => { const l = g.createLinearGradient(0, 0, 0, q); l.addColorStop(0, '#1c3a78'); l.addColorStop(1, '#5a8ad8'); g.fillStyle = l; g.fillRect(0, 0, q, q); const d = rng(61); g.fillStyle = '#eaf4ff'; for (let i = 0; i < 160; i++) g.fillRect(d() * q, d() * q, 2 + d() * 3, 2 + d() * 3); });
    const moon = new THREE.Mesh(inWall(new THREE.CircleGeometry(1.6, 40).translate(0, 0, 0.05), 1.3, 2.2), new THREE.MeshBasicMaterial({ color: '#fff8e0' }));
    const moonGlow = halo('#a8c8ff', 8, 0.55); moonGlow.position.set(15.6, 14.8, -5);
    workshop.add(new THREE.Mesh(mergeGeometries(sky), new THREE.MeshBasicMaterial({ map: night })), joined(bars, M.under(), false), moon, moonGlow);
    for (const [x, y, z, q] of [[18, 12, 0, 1.5], [21, 11, -1.5, 1.1], [15.5, 11, 3, 1.2]]) {
      const o = fx(new THREE.Mesh(new THREE.CylinderGeometry(q * 0.5, q * 1.3, 15, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#9cc0ff', transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, map: shaftTex() })));
      o.position.set(x + 1, y, z + 1); o.quaternion.setFromUnitVectors(UP, V3([-0.45, 0.78, -0.45]).normalize()); workshop.add(o);
    }
    // 床に散る図面。場所で色を変えて、一面の暗い板にしない
    const sheets = [], shades = [['#fff4dc', '#f8e0b0', '#e8f0ff'], ['#58b890', '#1c7860', '#b8e0b0'], ['#a8c8ff', '#d0e4ff', '#7898d8'], ['#e8f4ff', '#ffffff', '#c0d8f0']];
    for (let k = 0; k < 300; k++) {
      const x = -34 + r() * 70, z = -26 + r() * 62, d = FLOOR.map((q) => Math.hypot(q[0] - x, q[1] - z)), zone = d.indexOf(Math.min(...d));
      sheets.push({ p: [x, GROUND + 0.08 + r() * 0.05, z], d: V3([0, 1, 0]), s: [0.8 + r() * 1.7, 0.04, 0.6 + r() * 1.1], c: shades[zone][k % 3] });
    }
    const flat = many(new THREE.BoxGeometry(1, 1, 1).rotateY(0.6), std({ map: drawing, color: '#c0c8d8', roughness: 0.85 }), sheets); workshop.add(flat);
    // 後半の地上。丸い丘と、色の灯る花形の窓
    const city = new THREE.Group(); group.add(city);
    const hills = [], buds = [];
    for (let k = 0; k < 70; k++) {
      const x = -14 + r() * 42, z = 6 + r() * 36, s = 0.6 + r() * 1.5; if (x + z > 58 || Math.hypot(x + 14.5, z - 9.5) < 17) continue;
      hills.push({ p: [x, GROUND, z], s: [s, s * (0.5 + r()), s], c: ['#8ab8c8', '#a898c8', '#70a89c', '#b8b0c0', '#c89ac0'][k % 5] });
      buds.push({ p: [x, GROUND + s * 1.3, z], s: 0.12 + r() * 0.12, c: GLASS[k % 7] });
    }
    city.add(many(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2), std({ map: tx('stone'), roughness: 0.35 }), hills), many(new THREE.IcosahedronGeometry(1, 1), M.jewel(), buds));
    // 骨の柱と、その上の枝分かれ
    const bones = [];
    for (const [x, z, h] of [[6.2, 26.2, 9.4], [3.2, 31.2, 8], [8.6, 24.6, 10], [12.6, 27.4, 7.4], [11.2, 31.4, 6.4], [1.6, 23.6, 9], [13.6, 18.2, 10], [21.8, 22.8, 7], [16.4, 17.6, 9.4]]) {
      const n = 5, prof = [...Array(25)].map((_, k) => { const t = k / 24; return new THREE.Vector2(0.24 + 0.34 * Math.pow(Math.abs(t * 2 - 1), 3) + 0.06 * Math.sin(t * 19), GROUND + t * (h - GROUND - 1.4)); });
      const front = x + z > 34.5 && x > 3 && x < 12;
      bones.push(at(new THREE.LatheGeometry(prof, 14), x, 0, z));
      if (!front) for (let i = 0; i < n; i++) { const a = i / n * TAU + x; bones.push(tube([[x, h - 1.6, z], [x + Math.cos(a) * 0.5, h - 0.5, z + Math.sin(a) * 0.5], [x + Math.cos(a) * 1.3, h, z + Math.sin(a) * 1.3]], 0.11, 8, 6)); }
    }
    city.add(joined(bones.map((b) => tint(b, '#f4e8cc')), M.tile()));
    // 色ガラスの光の帯
    const shafts = SPOTS.filter((_, i) => i % 2 === 0).map(([x, z, c, q], i) => {
      const m = new THREE.MeshBasicMaterial({ color: GLASS[c], transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, map: shaftTex() });
      const o = fx(new THREE.Mesh(new THREE.CylinderGeometry(q * 0.25, q * 0.8, 11, 20, 1, true), m)); o.position.set(x - 2.1, 10.2, z - 2.1); o.quaternion.setFromUnitVectors(UP, V3([-0.34, 0.88, -0.34]).normalize()); city.add(o); return o;
    });
    // 色ガラスの丸窓が塔の間に浮かぶ
    const panes = [], frames = [];
    for (const [x, y, z, q] of [[-10, 12, 16, 2.2], [-4, 15, 10, 2.6], [4, 11, 11, 1.8], [-12, 8, 24, 2], [10, 9, 12, 1.6]]) {
      const face = (g) => g.rotateY(Math.PI / 4).translate(x, y, z);
      panes.push(face(new THREE.CircleGeometry(q, 40)));
      frames.push(face(new THREE.TorusGeometry(q, 0.16, 8, 40)), face(new THREE.TorusGeometry(q * 0.38, 0.09, 8, 24).translate(0, 0, 0.03)));
      for (let i = 0; i < 8; i++) frames.push(face(new THREE.TorusGeometry(q * 0.31, 0.05, 6, 24).translate(Math.cos(i / 8 * TAU) * q * 0.69, Math.sin(i / 8 * TAU) * q * 0.69, 0.03)));
    }
    city.add(joined(panes, std({ map: tx('glass'), emissiveMap: tx('glass'), emissive: lin('#ffffff'), emissiveIntensity: 0.65, side: THREE.DoubleSide }), false), joined(frames, M.brass()));
    // ゴールの奥の大きな塔の群れと、色ガラスの光
    const grand = model([[-6.2, 17.4, 16.4, 1.7], [-7.2, 21, 15, 1.2], [-2.8, 16.4, 15, 1.2], [-6.4, 24.4, 13, 0.9], [0.6, 17, 13, 0.9]], 9);
    const grandG = new THREE.Group(); grandG.add(grand.stone, grand.rim); grandG.scale.y = -1; grandG.position.y = GROUND; city.add(grandG);
    const toCam = (g, x, y, z) => g.rotateY(Math.PI / 4).translate(x, y, z), lead = [], R0 = [-6.9, 12.2, 16.7];
    lead.push(toCam(new THREE.TorusGeometry(2.7, 0.24, 10, 56), ...R0), toCam(new THREE.TorusGeometry(1, 0.12, 8, 30), ...R0));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; lead.push(toCam(new THREE.TorusGeometry(0.46, 0.08, 6, 20).translate(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0.04), ...R0), toCam(new THREE.BoxGeometry(0.08, 1.7, 0.1).translate(0, 1.85, 0.02).rotateZ(a + TAU / 24), ...R0)); }
    const rose = new THREE.Mesh(toCam(new THREE.CircleGeometry(2.7, 56), ...R0), new THREE.MeshBasicMaterial({ map: tx('glass'), color: '#ffffff' }));
    const roseGlow = halo('#ffd8a0', 9, 0.45); roseGlow.position.set(R0[0] + 0.3, R0[1], R0[2] + 0.3);
    city.add(rose, joined(lead, M.brass(), false), roseGlow);
    const pool = (x, y, z, q, c, o) => { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(q, q).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: c, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); m.position.set(x, y, z); city.add(m); return m; };
    // 色ガラスを通った光なので、花びらの形だけを置き、間は下の床を透かす
    const mandala = canvasTex(1024, (g, q) => {
      const c = q / 2, hues = ['#ff1840', '#ff7a00', '#ffc800', '#00b860', '#0080ff', '#5028e0', '#e00098'];
      g.filter = 'blur(3px)'; g.translate(c, c);
      for (const [n, from, to, w, k] of [[16, 0.62, 0.98, 0.1, 0], [12, 0.34, 0.7, 0.1, 3], [8, 0.1, 0.42, 0.09, 5]]) for (let i = 0; i < n; i++) {
        g.save(); g.rotate(i / n * TAU + k * 0.2); g.fillStyle = hues[(i + k) % 7];
        g.beginPath(); g.moveTo(from * c, 0); g.quadraticCurveTo((from + to) / 2 * c, -w * c * 1.7, to * c, 0); g.quadraticCurveTo((from + to) / 2 * c, w * c * 1.7, from * c, 0); g.fill();
        g.fillStyle = 'rgba(255,255,230,.75)'; g.beginPath(); g.ellipse((from + to) / 2 * c, 0, (to - from) * c * 0.2, w * c * 0.3, 0, 0, TAU); g.fill(); g.restore();
      }
      g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(0, 0, c * 0.14, 0, TAU); g.fill();
    });
    const carpet = new THREE.Mesh(new THREE.CircleGeometry(17, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mandala, transparent: true, opacity: 0.88, depthWrite: false })); carpet.position.set(-14.5, GROUND + 0.12, 9.5); city.add(fx(carpet));
    anim.push((t) => { carpet.rotation.y = t * 0.05; });
    // 花の外周に落ちる色の輪。花の上は玉のために空けておく
    const petalsOfLight = [...Array(14)].map((_, i) => { const a = i / 14 * TAU; return pool(-2.2 + Math.cos(a) * 3.9, 10.2, 21.4 + Math.sin(a) * 3.9, 2.4, GLASS[i % 7], 0.8); });
    const beamsOfColor = [0, 1, 2, 3, 4, 5].map((i) => {
      const from = V3([R0[0] + (i % 3 - 1) * 1.3, R0[1] + (i < 3 ? 0.9 : -0.6), R0[2] - (i % 3 - 1) * 1.3]), a = i / 6 * TAU, to = V3([-2.2 + Math.cos(a) * 2.6, 10.4, 21.4 + Math.sin(a) * 2.6]), d = from.clone().sub(to);
      const o = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.75, d.length(), 14, 1, true), new THREE.MeshBasicMaterial({ color: GLASS[i], transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
      o.position.copy(to).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.normalize()); city.add(o); return o;
    });
    anim.push((t) => { petalsOfLight.forEach((o, i) => { o.material.opacity = 0.6 + 0.25 * Math.sin(t * 1.7 - i * 0.9); }); beamsOfColor.forEach((o, i) => { o.material.opacity = 0.14 + 0.07 * Math.sin(t * 1.3 + i * 1.4); }); });
    // 場所ごとの空気と床の色 [空気, 床]
    const ZONE = [['#6a5c58', '#e8dcc0', '#fff0d8', '#a89888'], ['#021c18', '#0c5c48', '#d8ffc8', '#20a080'], ['#0c2050', '#3060c0', '#a0c0ff', '#4070e0'], ['#4a6688', '#c0d8f8', '#d8e8ff', '#90c0f0']].map((q) => q.map((c) => new THREE.Color(c)));
    const air = ZONE[0][0].clone(), mood = this; mood.air = air; mood.sunColor = ZONE[0][2].clone(); mood.fillColor = ZONE[0][3].clone();
    let k = 0, want = 0, last = 0;
    anim.push((t, w) => {
      const y = w.ball.y; if (y < FLIP_Y) want = 1; else if (y > BACK_Y) want = 0;
      const step = Math.abs(t - last) / 2.8, dt = Math.min(0.1, Math.abs(t - last)); last = t;
      const b = w.ball, z = b.y < 13.5 && b.x > 17 && b.z > 9 ? 3 : b.x > 17.5 && b.z < 11 ? 2 : b.x < 8 && b.z > 18.5 ? 0 : 1, f = 1 - Math.exp(-2.2 * dt);
      air.lerp(ZONE[z][0], f); mood.sunColor.lerp(ZONE[z][2], f); mood.fillColor.lerp(ZONE[z][3], f);
      BALL.value.set(b.x, b.y, b.z);
      k += Math.sign(want - k) * Math.min(Math.abs(want - k), step);
      this.k = turned = k;
      const e = smooth(k), turn = Math.cos(Math.PI * e);
      heroG.scale.set(1, Math.abs(turn) < 0.02 ? 0.02 : turn, 1); heroG.position.y = MIRROR_Y + (MIRROR_Y - GROUND) * turn;
      hero.stone.visible = k > 0.5; hero.chain.visible = k <= 0.5;
      
      for (const o of [farG, workshop, floor0]) o.visible = k < 0.5;
      for (const o of [afterG, city, floor1]) o.visible = k >= 0.5;
      shafts.forEach((o, i) => { o.material.opacity = 0.07 + 0.03 * Math.sin(t * 0.9 + i); });
      M.jewel().emissiveIntensity = e * (0.35 + 0.15 * Math.sin(t * 2.2));
      M.glass().emissiveIntensity = 0.02 + e * 0.08; M.glass().color.setScalar(0.3 + e * 0.35);
    });
  },
  mood(t, w, { sun, fill, rim, haze, bloom, scene, camera, dt }) {
    const k = this.k || 0, e = smooth(k), flash = Math.sin(Math.PI * clamp(k));
    haze.color.copy(this.air || DUSK).lerp(DAWN, e).lerp(WHITE, flash * 0.55); haze.near = 16 + e * 6; haze.far = 56 + e * 10;
    sun.color.copy(this.sunColor || WARM).lerp(DAY, e); sun.intensity = 2.7 + e * 0.2;
    if (fill) { fill.intensity = 1.2 - e * 0.6; fill.color.copy(this.fillColor || COOL).lerp(PINK, e); }
    if (rim) rim.intensity = 1.4 + flash * 3;
    if (scene) scene.environmentIntensity = 0.5 + e * 0.45;
    if (bloom) bloom.strength = 0.42 + flash * 0.75 - e * 0.14;
    // 反転の間と、後半の広い所では視野を広げる
    const want = 30 + flash * 14 + e * 4; if (Math.abs(camera.fov - want) > 0.05) { camera.fov += (want - camera.fov) * Math.min(1, (dt || 0.016) * 3); camera.updateProjectionMatrix(); }
  },
};
const DUSK = new THREE.Color('#241a30'), DAWN = new THREE.Color('#e8c4d4'), WHITE = new THREE.Color('#fff2d8'), COOL = new THREE.Color('#7090d8'), PINK = new THREE.Color('#ffc0d0'), WARM = new THREE.Color('#ffc884'), DAY = new THREE.Color('#fff0dc');
const shaftTex = once(() => canvasTex(128, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,.2)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
