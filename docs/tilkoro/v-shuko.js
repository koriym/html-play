// 空を飛ぶ手稿の見た目。茶色の線の絵が、近づくと木と布と真鍮になって起き上がる
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = 1, DESK = 2.6, INK = '#4a2a12';
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const V3 = (p) => new THREE.Vector3(...p);
const block = (w, h, d, p, r) => put(new THREE.BoxGeometry(w, h, d), p || [0, 0, 0], r);
const pole = (r0, r1, h, p, r, k = 10) => put(new THREE.CylinderGeometry(r0, r1, h, k), p || [0, 0, 0], r);
const ball = (r, p, s, a = 12, b = 8) => put(new THREE.SphereGeometry(r, a, b), p || [0, 0, 0], null, s);
// 2 点を結ぶ丸棒
const stick = (a, b, r, k = 6) => {
  const d = V3(b).sub(V3(a)), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, k);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};
const clean = (g) => { const q = g.index ? g.toNonIndexed() : g; q.clearGroups(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; };
const colored = (g, c) => { const q = clean(g), n = q.attributes.position.count, col = lin(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
const joined = (list, m, shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list.map(clean)), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const many = (g, m, list, shadow = true) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = shadow; o.receiveShadow = true; o.computeBoundingSphere(); return o;
};
const tube = (pts, r, seg = 40, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k);
const gear = (R, h, teeth) => {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = i % 4 < 2 ? R : R * 0.86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, p = new THREE.Path(); p.absarc(Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, R * 0.2, 0, TAU, true); s.holes.push(p); }
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -h / 2);
};
// らせんの板。軸の周りを turns 回、下から上へ
const helix = (r0, r1, H, turns, n, th = 0.07) => {
  const P = [], at = (i, r, dy) => { const a = i / n * turns * TAU; return [Math.cos(a) * r, i / n * H + dy, Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) for (const dy of [0, -th]) {
    const a = at(i, r0, dy), b = at(i, r1, dy), c = at(i + 1, r1, dy), d = at(i + 1, r0, dy);
    P.push(...(dy ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...c, ...b, ...a, ...d, ...c]));
  }
  for (let i = 0; i < n; i++) { const a = at(i, r1, 0), b = at(i, r1, -th), c = at(i + 1, r1, -th), d = at(i + 1, r1, 0); P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
};

// ───── 絵（インクと紙）
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + k.charCodeAt(0) * 7 + size)), srgb));
const ln = (g, pts, w = 2, c = INK, a = 0.8) => { g.strokeStyle = c; g.lineWidth = w * 1.9; g.globalAlpha = a; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.globalAlpha = 1; };
const ring = (g, x, y, r, w = 2, a = 0.8, a0 = 0, a1 = TAU) => { g.strokeStyle = INK; g.lineWidth = w * 1.9; g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); g.globalAlpha = 1; };
// 鏡文字ふうの筆の跡。右から左へ、意味のない輪と縦線を並べる
const scrawl = (g, r, x, y, w, rows, h = 13) => {
  for (let j = 0; j < rows; j++) {
    let cx = x + w; const cy = y + j * h * 1.55;
    while (cx > x + (j === rows - 1 ? w * 0.4 : 0)) {
      const n = 2 + Math.floor(r() * 5), pts = [[cx, cy]];
      for (let i = 0; i < n * 3; i++) { cx -= h * 0.2 + r() * h * 0.12; pts.push([cx + (r() - 0.5) * 4, cy - (i % 3 === 1 ? h * (0.4 + (r() < 0.14 ? 0.8 : 0)) : 0) + (r() < 0.06 ? h * 0.7 : 0)]); }
      ln(g, pts, 1.5, INK, 0.75); cx -= h * 0.6;
    }
  }
};
const hatch = (g, x, y, w, h, gap = 7, a = 0.45) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let k = -h; k < w; k += gap) ln(g, [[x + k, y + h], [x + k + h, y]], 1.2, INK, a); g.restore(); };
const gearDraw = (g, x, y, R, n) => { const pts = []; for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? R : R * 0.85; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } ln(g, pts, 2.4); ring(g, x, y, R * 0.6, 1.6); ring(g, x, y, R * 0.14, 2.6); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; ln(g, [[x, y], [x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6]], 1.6); } hatch(g, x, y, R * 0.55, R * 0.55, 6, 0.3); };
const paper = (g, s, r, base = '#ecd9ac') => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 170; i++) { const x = r() * s, y = r() * s, q = 6 + r() * 60, grd = g.createRadialGradient(x, y, 0, x, y, q), c = r() < 0.5 ? '146,98,42' : '255,246,214'; grd.addColorStop(0, `rgba(${c},${0.05 + r() * 0.11})`); grd.addColorStop(1, `rgba(${c},0)`); g.fillStyle = grd; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < s * 2; i++) { g.fillStyle = `rgba(96,62,28,${r() * 0.18})`; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1); }
};
// 頁の折り目と欄外
const margins = (g, s) => { ln(g, [[0, 4], [s, 4]], 5, '#8a5a2a', 0.5); ln(g, [[4, 0], [4, s]], 5, '#8a5a2a', 0.5); ln(g, [[16, 0], [16, s]], 1.5, '#a05a2a', 0.45); ln(g, [[0, 16], [s, 16]], 1.5, '#a05a2a', 0.45); };
const PAGE = {
  main(g, s, r) { paper(g, s, r, '#e8d09a'); margins(g, s); gearDraw(g, 250, 270, 130, 18); gearDraw(g, 420, 380, 66, 10); ring(g, 760, 700, 170); ring(g, 760, 700, 120, 1.4); ln(g, [[640, 870], [760, 560], [880, 870]], 3); ln(g, [[700, 720], [820, 720]], 1.8); scrawl(g, r, 560, 90, 400, 8); scrawl(g, r, 60, 650, 380, 9); hatch(g, 640, 875, 240, 30); ln(g, [[380, 260], [500, 160], [520, 180]], 1.5); },
  tower(g, s, r) { paper(g, s, r, '#d9d2ac'); margins(g, s); for (const [x, y, q] of [[280, 300, 210], [720, 700, 170]]) for (let k = 0; k < 7; k++) { const pts = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * 4.4 + k * 0.9, rr = q * i / 80; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]); } ln(g, pts, 1.8, '#3b3a24', 0.6); } for (let k = 0; k < 9; k++) { const pts = []; for (let i = 0; i <= 40; i++) pts.push([520 + i * 12, 130 + k * 24 + Math.sin(i * 0.4 + k) * 12]); ln(g, pts, 1.5, '#3b3a24', 0.55); } scrawl(g, r, 60, 700, 360, 8); },
  court(g, s, r) { paper(g, s, r, '#e6c894'); margins(g, s); for (const x of [230, 700]) { ln(g, [[x - 50, 80], [x - 50, 620]], 3); ln(g, [[x + 50, 80], [x + 50, 620]], 3); for (let y = 90; y < 600; y += 56) { ln(g, [[x - 120, y + 46], [x + 120, y]], 2.6); ln(g, [[x - 120, y + 58], [x + 120, y + 12]], 1.4); hatch(g, x - 45, y + 12, 90, 26, 6, 0.35); } } gearDraw(g, 470, 800, 140, 20); scrawl(g, r, 660, 720, 300, 9); scrawl(g, r, 60, 750, 220, 7); },
  parlor(g, s, r) { paper(g, s, r, '#eadbb4'); margins(g, s); for (let i = 1; i < 8; i++) { ln(g, [[i * 128, 40], [i * 128, s - 40]], 1, INK, 0.25); ln(g, [[40, i * 128], [s - 40, i * 128]], 1, INK, 0.25); } g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(192, 192, 640, 640); ring(g, 512, 560, 370, 3); ln(g, [[192, 192], [832, 832]], 1.4); ln(g, [[832, 192], [192, 832]], 1.4); for (let i = 0; i <= 32; i++) ln(g, [[192 + i * 20, 832], [192 + i * 20, 832 + (i % 4 ? 12 : 26)]], 1.6); scrawl(g, r, 250, 60, 520, 4); scrawl(g, r, 250, 900, 520, 4); },
  station(g, s, r) { paper(g, s, r, '#ecdcb4'); margins(g, s); scrawl(g, r, 90, 70, 150, 2, 9); ring(g, 900, 920, 26, 1.5, 0.4); },
  bridge(g, s, r) { paper(g, s, r, '#dfc18a'); for (let x = 0; x < s; x += 128) { ln(g, [[x + 8, 0], [x + 8, s]], 3); ln(g, [[x + 112, 0], [x + 112, s]], 3); for (let y = 30; y < s; y += 200) ring(g, x + 60, y + (x % 256 ? 100 : 0), 18, 1.5); hatch(g, x + 84, 0, 26, s, 9, 0.4); } },
  wingpath(g, s, r) { paper(g, s, r, '#e3d4ae'); for (let k = 0; k < 4; k++) { const x = k * 256, pts = [[x, s * 0.5]]; for (let i = 1; i <= 5; i++) pts.push([x + i * 46, s * 0.5 - Math.sin(i / 5 * 2.6) * 150]); ln(g, pts, 4); for (let i = 1; i <= 5; i++) { ln(g, [pts[i], [x + i * 46 + 90, s * 0.5 + 280 - i * 14]], 2); ring(g, ...pts[i], 8, 2); } for (let i = 0; i < 5; i++) ln(g, [[x + i * 46 + 20, s * 0.5 - 20], [x + i * 46 + 120, s * 0.5 + 250]], 1, INK, 0.4); } scrawl(g, r, 40, 80, 420, 4); scrawl(g, r, 560, 880, 420, 4); },
};
const grass = (g, s, r) => {
  g.fillStyle = '#86a83e'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, q = 10 + r() * 50, grd = g.createRadialGradient(x, y, 0, x, y, q), c = ['176,196,74', '74,116,42', '190,160,70'][i % 3]; grd.addColorStop(0, `rgba(${c},.45)`); grd.addColorStop(1, `rgba(${c},0)`); g.fillStyle = grd; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 3800; i++) { const x = r() * s, y = r() * s; ln(g, [[x, y], [x + (r() - 0.5) * 10, y - 7 - r() * 12]], 1.6, ['#c8d865', '#4f7a22', '#9dbc48'][i % 3], 0.8); }
  for (let i = 0; i < 80; i++) { g.fillStyle = ['#fff4d0', '#e9c23c', '#c8503a', '#8a86d0'][i % 4]; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 4, 0, TAU); g.fill(); }
};
const woodPic = (g, s, r, a, b) => { g.fillStyle = a; g.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { const y = r() * s, pts = []; for (let x = 0; x <= s; x += 32) pts.push([x, y + Math.sin(x * 0.012 + i) * 6 * r()]); ln(g, pts, 1 + r() * 3, b, 0.15 + r() * 0.35); } };
const T = {
  page: (k) => pic('page-' + k, 1024, PAGE[k]),
  grass: () => pic('grass', 1024, grass),
  wood: () => pic('wood', 512, (g, s, r) => woodPic(g, s, r, '#b9834c', '#5a3416')),
  desk: () => pic('desk', 1024, (g, s, r) => { woodPic(g, s, r, '#96663a', '#4a2a10'); for (let y = 0; y < s; y += 256) ln(g, [[0, y], [s, y]], 6, '#1c0c04', 0.9); }),
  linen: () => pic('linen', 512, (g, s, r) => { g.fillStyle = '#efe2c0'; g.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 4) { ln(g, [[0, i], [s, i]], 1, '#a8905c', 0.2 + r() * 0.2); ln(g, [[i, 0], [i, s]], 1, '#a8905c', 0.2 + r() * 0.2); } for (let i = 1; i < 6; i++) ln(g, [[0, i * s / 6], [s, i * s / 6 - 30]], 3, '#7a5228', 0.5); }),
  edges: () => pic('edges', 256, (g, s, r) => { g.fillStyle = '#e4cf9e'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 7) ln(g, [[0, y + r() * 2], [s, y + r() * 2]], 1.4, '#8a6434', 0.35 + r() * 0.4); }),
  field: () => pic('field', 1024, (g, s, r) => {
    g.fillStyle = '#8c9a52'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, w = 30 + r() * 90, h = 30 + r() * 70, c = ['#a8b25a', '#6c8a3c', '#c9a95a', '#4f7436', '#b08a52', '#94a85a'][i % 6]; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.7 + 0.4); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); for (let k = -h / 2; k < h / 2; k += 8) ln(g, [[-w / 2, k], [w / 2, k]], 1.5, '#3c4c24', 0.3); g.restore(); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${40 + r() * 30},${70 + r() * 30},30,.75)`; g.beginPath(); g.arc(r() * s, r() * s, 2 + r() * 5, 0, TAU); g.fill(); }
  }),
};

// ───── 材質
const mat = (k, f) => once('mat-' + k, f);
const SEE = {};
const std = (k, o) => (SEE[k] = mat(k, () => new THREE.MeshStandardMaterial(o)));
const M = {
  wood: () => std('wood', { map: T.wood(), roughness: 0.55, vertexColors: true }),
  brass: () => mat('brass', () => phys({ color: '#e0ac50', metalness: 0.6, roughness: 0.32, emissive: lin('#3a2408'), vertexColors: true })),
  linen: () => std('linen', { map: T.linen(), roughness: 0.85, side: THREE.DoubleSide, vertexColors: true }),
  paint: () => std('paint', { roughness: 0.75, vertexColors: true }),
  gloss: () => mat('gloss', () => phys({ roughness: 0.25, clearcoat: 0.8, vertexColors: true })),
  flame: () => mat('flame', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.55) })),
};
const inkMat = () => mat('ink', () => new THREE.MeshBasicMaterial({ color: lin('#3a1c08') }));
const riseMat = () => mat('rise', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#a8300c'), toneMapped: false }));

// 辺を細い棒にする。線の絵はこれで立ち上がる
const inkEdges = (geos, th = 0.038) => {
  const list = [];
  for (const g of geos) {
    const p = new THREE.EdgesGeometry(g, 32).attributes.position;
    for (let i = 0; i < p.count; i += 2) { const a = [p.getX(i), p.getY(i), p.getZ(i)], b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L > 0.03) list.push([a, b, L]); }
  }
  const o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), riseMat(), list.length), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4();
  list.forEach(([a, b, L], i) => { q.setFromUnitVectors(up, V3(b).sub(V3(a)).normalize()); m.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(th, L + th, th)); o.setMatrixAt(i, m); });
  o.computeBoundingSphere(); return o;
};
// 下から cut の高さまでだけ本物にする材質
const reveal = (base, cut, by = '(modelMatrix*vec4(transformed,1.)).y') => {
  const m = base.clone();
  m.onBeforeCompile = (s) => {
    s.uniforms.uCut = cut;
    s.vertexShader = 'varying float vH;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vH=' + by + ';');
    s.fragmentShader = 'uniform float uCut;varying float vH;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if(vH>uCut)discard; gl_FragColor.rgb+=diffuseColor.rgb*vec3(.22,.15,.09)+vec3(2.2,1.3,.4)*smoothstep(.16,0.,uCut-vH)*step(uCut,900.);');
  };
  m.customProgramCacheKey = () => 'reveal' + by;
  return m;
};
// 条件が立ってから 1 へ進む値。時間が飛んだ(やり直し・早送り)ときは passed で決める
const grow = (rate, cond, passed) => {
  let k = 0, last = null;
  return (w) => {
    const dt = last === null ? -1 : w.t - last; last = w.t;
    if (dt < 0 || dt > 1) k = w.t > 1.5 && passed(w) ? 1 : 0;
    else if (k > 0 || cond(w)) k = Math.min(1, k + dt * rate);
    return k;
  };
};
// parts: [[形, 材質の名, 軸と速さ?]]。近づくと線が立ち、下から木と真鍮に変わる
const riser = (kit, at, parts, o = {}) => {
  const g = new THREE.Group(), solid = new THREE.Group(), cut = { value: -100 }, mats = {};
  g.position.set(...at); g.scale.setScalar(o.size || 1.3);
  if (o.sheet !== false) { const card = new THREE.Mesh(new THREE.CircleGeometry(o.sheet || 1.3, 28).rotateX(-Math.PI / 2), std('card', { map: T.page('main'), roughness: 0.9 })); card.position.y = 0.012; card.receiveShadow = true; g.add(card); }
  const by = {}, spins = [], all = [];
  for (const [geo, name, spin] of parts) {
    all.push(geo);
    if (spin) { const [c, axis, v] = spin, mesh = new THREE.Mesh(clean(geo).translate(-c[0], -c[1], -c[2]), (mats[name] ||= reveal(M[name](), cut))); mesh.position.set(...c); solid.add(mesh); spins.push([mesh, axis, v]); } else (by[name] ||= []).push(geo);
  }
  for (const [name, list] of Object.entries(by)) solid.add(joined(list, (mats[name] ||= reveal(M[name](), cut))));
  const box = new THREE.Box3(); for (const q of all) { q.computeBoundingBox(); box.union(q.boundingBox); }
  const ink = inkEdges(all, o.th || 0.045); g.add(solid, ink);
  // 頁の上を走る下描きの線
  const runs = (o.run || []).map((pts) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x - at[0], 0.05 / g.scale.y, z - at[2]).divide(new THREE.Vector3(g.scale.x, 1, g.scale.z)))), m = new THREE.Mesh(new THREE.TubeGeometry(c, 90, 0.05, 5), riseMat()); m.geometry.setDrawRange(0, 0); g.add(m); return m; });
  const near = o.near ?? 6.5, from = o.from || [at[0], at[2]];
  let last = 0, spun = 0; const wp = new THREE.Vector3();
  const step = grow(o.rate || 0.3, (w) => Math.hypot(w.ball.x - from[0], w.ball.z - from[1]) < near, (w) => Math.hypot(w.ball.x - from[0], w.ball.z - from[1]) < near || w.ball.z > from[1] + 3);
  kit.anim.push((t, w) => {
    const dt = Math.min(0.05, Math.max(0, t - last)); last = t; const k = step(w); /*held*/
    for (const m of runs) m.geometry.setDrawRange(0, Math.floor(90 * ease(0, 0.25, k)) * 30);
    const up = ease(0, 0.42, k), real = ease(0.4, 0.96, k);
    ink.scale.y = 0.03 + 0.97 * up; ink.position.y = box.min.y * (1 - ink.scale.y); ink.visible = k < 0.999;
    cut.value = k >= 0.999 ? 1000 : g.getWorldPosition(wp).y + g.scale.y * mix(box.min.y - 0.05, box.max.y + 0.1, real); solid.visible = real > 0;
    for (const c of solid.children) c.castShadow = k >= 0.999;
    if (k >= 0.999) { spun += dt; for (const [mesh, axis, v] of spins) mesh.rotation[axis] = spun * v; }
  });
  return g;
};

// ───── 机の上の物
const candle = (kit, p, h, lit = true) => {
  const g = new THREE.Group(), [x, y, z] = [0, 0, 0];
  g.add(joined([colored(pole(0.55, 0.65, 0.18, [x, y + 0.09, z], null, 20), '#c8923a'), colored(pole(0.2, 0.34, 0.5, [x, y + 0.42, z], null, 16), '#b07c2c'), colored(put(new THREE.TorusGeometry(0.42, 0.07, 6, 18), [0.6, 0.28, 0], [Math.PI / 2, 0, 0]), '#c8923a')], M.brass()));
  const wax = [colored(pole(0.24, 0.27, h, [x, y + 0.66 + h / 2, z], null, 16), '#f4e6c2')];
  for (let i = 0; i < 6; i++) { const a = i * 2.3, L = 0.3 + (i % 3) * 0.35; wax.push(colored(ball(0.07, [Math.cos(a) * 0.24, y + 0.66 + h - L, Math.sin(a) * 0.24], [1, L / 0.14, 1], 6, 6), '#fbf0d2')); }
  g.add(joined(wax, M.paint()));
  const f = new THREE.Mesh(ball(0.14, [0, 0, 0], [0.8, 2, 0.8]), M.flame()); f.position.y = y + 0.66 + h + 0.3; g.add(f);
  g.add(glowSprite('#ffb04a', 3.4, [0, f.position.y, 0], 0.5));
  g.position.set(...p); kit.anim.push((t) => { f.scale.set(1 + 0.08 * Math.sin(t * 13), 1 + 0.16 * Math.sin(t * 9.3) + 0.07 * Math.sin(t * 23), 1); }); return g;
};
const glowPic = () => pic('glow', 128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
function glowSprite(color, size, p, a = 1) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPic(), color: lin(color), transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending })); o.scale.setScalar(size); o.position.set(...p); o.userData.fx = true; return o; }
// 本の山。頁の下を机まで支える
const books = (out, x, z, w, d, y0, y1, r) => {
  const cols = ['#7a2f20', '#35503a', '#6b4a24', '#2c3a58', '#8a6a30'];
  let y = y0, i = 0;
  while (y < y1 - 0.02) {
    const h = Math.min(y1 - y, 0.55 + r() * 0.5), a = (r() - 0.5) * 0.3, W = w * (0.86 + r() * 0.14), D = d * (0.86 + r() * 0.14), cx = x + (r() - 0.5) * 0.3, cz = z + (r() - 0.5) * 0.3, c = cols[(i++ + Math.floor(x + z + 40)) % 5];
    out.leather.push(colored(block(W, h * 0.16, D, [cx, y + h * 0.08, cz], [0, a, 0]), c), colored(block(W, h * 0.16, D, [cx, y + h * 0.92, cz], [0, a, 0]), c), colored(block(0.14, h, D, [cx - Math.cos(a) * W / 2, y + h / 2, cz + Math.sin(a) * W / 2], [0, a, 0]), c));
    out.pages.push(block(W - 0.22, h * 0.68, D - 0.2, [cx, y + h / 2, cz], [0, a, 0]));
    y += h;
  }
};

// ───── 遠くは色が抜けて素描になり、その先はまだ描かれていない頁
const sketched = (base) => once('sk-' + base.uuid, () => {
  const m = base.clone();
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vW;varying vec2 vV;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 q=vec4(transformed,1.);\n #ifdef USE_INSTANCING\n q=instanceMatrix*q;\n #endif\n vW=q.xyz; vV=mvPosition.xy; }');
    s.fragmentShader = 'varying vec3 vW;varying vec2 vV;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      { float wob=sin(vW.x*.9)*sin(vW.z*.7)*.9+sin(vW.x*.37+vW.z*.53)*.8; float far=length(vec2(vV.x,vV.y*1.3))+max(0.,vV.y)*.5+wob;
        float k=smoothstep(8.,13.,far), blank=smoothstep(12.5,17.,far+wob);
        float L=dot(gl_FragColor.rgb,vec3(.3,.6,.1));
        float h=smoothstep(.62,.9,abs(fract((gl_FragCoord.x-gl_FragCoord.y)/8.)-.5)*2.);
        float shade=1.-smoothstep(.1,.55,L), line=smoothstep(.008,.05,fwidth(L));
        vec3 paper=vec3(.66,.49,.25)*(.95+.05*sin(vW.x*2.3+sin(vW.z*3.1))), ink=vec3(.16,.07,.025);
        vec3 draw=mix(paper,ink,clamp(h*(.25+shade*.75)+line,0.,1.)*(1.-blank*.75));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,draw,k);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,ink,smoothstep(.25,0.,abs(far+wob-17.))*.6); }`);
  };
  m.customProgramCacheKey = () => 'sketched-' + base.type;
  return m;
});
function town(kit, plain) {
  const add = (...o) => { for (const q of o) q.material = sketched(q.material); plain(...o); };
  const r = rng(91), ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), std('field', { map: T.field(), roughness: 1 }));
  T.field().repeat.set(6, 6); ground.position.set(8, GROUND, 26); ground.receiveShadow = true; add(ground);
  // 川。うねる帯
  const course = new THREE.CatmullRomCurve3([[-34, 0, 46], [-18, 0, 36], [-7, 0, 37], [1, 0, 29], [3, 0, 20], [14, 0, 14], [24, 0, 16], [40, 0, 6]].map(V3)), N = 90, P = [], uv = [], idx = [], bank = [];
  const riverAt = (i) => { const p = course.getPoint(i / N), t = course.getTangent(i / N); return [p, [-t.z, t.x]]; };
  for (let i = 0; i <= N; i++) { const [p, n] = riverAt(i), w = 1.9 + 0.5 * Math.sin(i * 0.21); P.push(p.x + n[0] * w, GROUND + 0.05, p.z + n[1] * w, p.x - n[0] * w, GROUND + 0.05, p.z - n[1] * w); uv.push(0, i / 4, 1, i / 4); if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const e = w + 0.3 + 0.35 * Math.abs(Math.sin(i * 0.77) * Math.cos(i * 0.31)); bank.push(p.x + n[0] * e, GROUND + 0.025, p.z + n[1] * e, p.x - n[0] * e, GROUND + 0.025, p.z - n[1] * e); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
  const ripple = pic('ripple', 256, (g, s, q) => { g.fillStyle = '#4f8fb8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { const x = q() * s, y = q() * s; ln(g, [[x, y], [x + 8, y - 3], [x + 24, y]], 2.4, i % 3 ? '#bfe4ee' : '#22587e', 0.8); } });
  const river = new THREE.Mesh(rg, mat('river', () => phys({ map: ripple, roughness: 0.16, metalness: 0.2, clearcoat: 1, side: THREE.DoubleSide }))); add(river);
  kit.anim.push((t) => { ripple.offset.y = -t * 0.12; });
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bank, 3)); bg.setIndex(idx); bg.computeVertexNormals(); add(new THREE.Mesh(bg, std('sand', { color: '#d8c490', roughness: 1, side: THREE.DoubleSide })));
  // 石橋
  const br = []; const [bp, bn] = riverAt(48);
  const ang = -Math.atan2(bn[1], bn[0]);
  br.push(colored(block(6, 0.3, 1.1, [bp.x, GROUND + 0.75, bp.z], [0, ang, 0]), '#cdbb98'));
  for (let i = -2; i <= 2; i++) br.push(colored(block(0.35, 0.8, 1.2, [bp.x + bn[0] * i * 1.1, GROUND + 0.35, bp.z + bn[1] * i * 1.1], [0, ang, 0]), '#a8957a'));
  add(joined(br, M.paint()));
  const near = (x, z) => { let d = 1e9; for (let i = 0; i <= N; i += 2) { const p = course.getPoint(i / N); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; };
  const walls = [], roofs = [], trees = [];
  for (const [cx, cz, n, rad] of [[-7, 28, 80, 7], [6, 36, 60, 6], [-14, 45, 40, 6], [11, 24, 40, 5], [-2, 16, 30, 5], [-22, 26, 30, 6]]) for (let i = 0; i < n; i++) {
    const a = r() * TAU, q = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; if (near(x, z) < 3 || walls.some((o) => Math.hypot(o.p[0] - x, o.p[2] - z) < 1.05)) continue;
    const w = 0.55 + r() * 0.45, d = 0.8 + r() * 0.6, h = 0.45 + r() * 0.5, rot = (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.4 + 0.3;
    walls.push({ p: [x, GROUND + h / 2, z], r: [0, rot, 0], s: [w, h, d], c: ['#f2e4c4', '#e8cfa0', '#f6efe0', '#dcae80', '#ead9b0'][i % 5] });
    roofs.push({ p: [x, GROUND + h, z], r: [0, rot, 0], s: [w * 1.18, 0.34 + r() * 0.2, d * 1.1], c: ['#b8422a', '#c9552f', '#9c3420', '#d26a3a', '#a84428'][Math.floor(r() * 5)] });
  }
  const prism = new THREE.CylinderGeometry(0.58, 0.58, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 0.29, 0).scale(1, 1.15, 1);
  add(many(new THREE.BoxGeometry(1, 1, 1), std('house', { roughness: 0.85 }), walls), many(prism, std('roof', { roughness: 0.7 }), roofs));
  // 大きな丸屋根の聖堂と鐘楼
  const big = [];
  big.push(colored(block(3.4, 1.8, 2.2, [-6, GROUND + 0.9, 29], [0, 0.3, 0]), '#efe0c0'), colored(pole(1.15, 1.2, 1, [-6.6, GROUND + 2.3, 28.8], null, 8), '#e6d2ac'), colored(ball(1.2, [-6.6, GROUND + 2.8, 28.8], [1, 1.15, 1], 8, 8), '#b24428'), colored(pole(0.18, 0.2, 0.5, [-6.6, GROUND + 4.3, 28.8]), '#f0e4c8'), colored(put(new THREE.ConeGeometry(0.24, 0.5, 8), [-6.6, GROUND + 4.8, 28.8]), '#c89a40'));
  for (const [x, z, h] of [[-3.4, 31.2, 4.6], [8, 34, 3.4], [-16, 43, 2.8], [10, 22, 3]]) { big.push(colored(block(0.9, h, 0.9, [x, GROUND + h / 2, z], [0, 0.3, 0]), '#e4cda4'), colored(put(new THREE.ConeGeometry(0.75, 1.1, 4), [x, GROUND + h + 0.55, z], [0, 0.3 + Math.PI / 4, 0]), '#a63a24')); for (let k = 1; k < h - 0.5; k += 0.9) big.push(colored(block(0.2, 0.34, 0.94, [x, GROUND + k + 0.3, z], [0, 0.3, 0]), '#4a3424')); }
  add(joined(big, M.paint()));
  for (let i = 0; i < 650; i++) { const x = -34 + r() * 62, z = 6 + r() * 52; if (near(x, z) < 2.6 || walls.some((o) => Math.hypot(o.p[0] - x, o.p[2] - z) < 1)) continue; const cy = r() < 0.3; trees.push({ p: [x, GROUND + (cy ? 0.7 : 0.3), z], s: cy ? [0.2, 0.85, 0.2] : [0.36 + r() * 0.2, 0.34, 0.36 + r() * 0.2], c: cy ? '#2f4c2c' : ['#4c7030', '#5f8436', '#3d6030'][i % 3] }); }
  add(many(new THREE.IcosahedronGeometry(1, 0), std('tree', { roughness: 1, flatShading: true }), trees));
  // 遠くの山。奥ほど青くかすませる
  const hills = [], far = lin('#8fb4d8'), col = new THREE.Color();
  for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) {
    const s = -52 + i * 9.5 + r() * 4, dep = -26 - k * 15 + r() * 5, x = dep / 2 + s / 2, z = dep / 2 - s / 2, w = 6 + r() * 5 + k * 2, h = 2.5 + r() * 3 + k * 2.4;
    hills.push({ p: [x, GROUND - 0.2, z], s: [w, h, w * 0.8], c: '#' + col.set('#48608a').lerp(new THREE.Color('#a8c8ee'), k * 0.4).getHexString() });
  }
  add(many(new THREE.LatheGeometry([[1, 0], [0.82, 0.16], [0.6, 0.38], [0.4, 0.66], [0.2, 0.9], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 28), std('hill', { roughness: 1 }), hills, false));
}

// ───── 世界の組み立て
function build(kit) {
  const { group, lv } = kit, r = rng(7);
  const add = (...o) => group.add(...o), far = (...o) => { for (const q of o) q.material = sketched(q.material); add(...o); };
  town(kit, add);
  // 机
  const desk = new THREE.Mesh(new THREE.BoxGeometry(32, 0.6, 26), std('desk', { map: T.desk(), roughness: 0.45 })); T.desk().repeat.set(2, 2); desk.position.set(6, DESK - 0.3, 2); desk.receiveShadow = desk.castShadow = true; add(desk);
  add(joined([[-9, -10], [21, -10], [-9, 14], [21, 14]].map(([x, z]) => colored(block(0.9, DESK - GROUND, 0.9, [x, (DESK + GROUND) / 2 - 0.3, z]), '#7a4a28')), M.wood()));
  const out = { leather: [], pages: [] };
  books(out, 3, 3, 5.6, 5.6, DESK, 5.3, r); books(out, 2.6, -1.6, 2.6, 2.2, DESK, 6, r); books(out, 8, -0.8, 2.6, 1.8, DESK, 4.6, r); books(out, 14.5, 3, 2.7, 3.7, DESK, 5.3, r); books(out, 9.5, 8.5, 2.7, 2.7, DESK, 5, r);
  books(out, 14.1, 8.3, 3, 3, DESK, 4.7, r); books(out, -3, 9, 3.4, 2.6, DESK, 4.4, r); books(out, 18, -4, 3, 2.4, DESK, 5.6, r); books(out, 19.8, 4.4, 3.8, 3.4, DESK, 5.6, r);
  add(joined(out.leather, M.gloss()), joined(out.pages, std('edges', { map: T.edges(), roughness: 0.9 })));
  // 高い頁は木の足場で支える
  const frame = [], legs = (x0, z0, x1, z1, y, base) => { for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) frame.push(colored(pole(0.13, 0.17, y - base, [x, (y + base) / 2, z], null, 7), '#d8a870')); for (let h = base + 1.4; h < y - 0.6; h += 2.6) { frame.push(colored(stick([x0, h, z0], [x1, h + 2, z0], 0.06), '#b98a58'), colored(stick([x0, h, z1], [x0, h + 2, z0], 0.06), '#b98a58'), colored(stick([x1, h, z0], [x1, h, z1], 0.06), '#b98a58'), colored(stick([x0, h, z1], [x1, h, z1], 0.06), '#b98a58')); } };
  legs(5.4, 10.4, 8.6, 11.6, 9.3, DESK); legs(5.4, 18.4, 8.6, 20.6, 9.3, GROUND);
  add(joined(frame, M.wood()));
  // 丘
  const hill = [colored(pole(2.5, 3.4, 6, [12.6, 9.1, 35.6], null, 18), '#ffffff'), colored(pole(3.4, 7.2, 5.1, [12.6, 3.6, 35.6], null, 18), '#c8d8a8')];
  hill.push(colored(block(4.96, 0.7, 5.96, [11.5, 11.75, 34]), '#8a6a3c'));
  far(joined(hill, std('mound', { map: T.grass(), roughness: 1, vertexColors: true, flatShading: true })));
  const tufts = [];
  for (let i = 0; i < 260; i++) { const a = r() * TAU, k = r(), rad = 2.55 + k * 1.0; if (Math.sin(a * 3 + k * 5) < -0.1) continue; tufts.push({ p: [12.6 + Math.cos(a) * rad, 12.05 - k * 6, 35.6 + Math.sin(a) * rad], s: [0.24 + r() * 0.3, 0.16 + r() * 0.18, 0.24 + r() * 0.3], c: ['#5c8434', '#44702e', '#729440'][i % 3] }); }
  for (let j = 0; j < 9; j++) for (let i = 0; i < 26; i++) { const k = j / 9, a = 0.4 + i * 0.075, rad = 3.6 + k * 3.3; if (Math.sin(a * 7 + j * 2.3) < -0.55) continue; const q = 0.1 + r() * 0.13; tufts.push({ p: [12.6 + Math.cos(a) * rad + (r() - 0.5) * 0.15, 6.2 - k * 5, 35.6 + Math.sin(a) * rad + (r() - 0.5) * 0.15], s: [q, q * (1 + r() * 0.8), q], c: j % 2 ? '#3c6428' : '#587c30' }); }
  far(many(new THREE.IcosahedronGeometry(1, 2), std('tuft', { roughness: 1 }), tufts));
  const edge = [], blades = [];
  for (let i = 0; i < 190; i++) { const side = i % 4, u = r(), x = side < 2 ? 9 + u * 5 : side === 2 ? 8.95 : 14.05, z = side < 2 ? (side ? 37.05 : 30.95) : 31 + u * 6; if ((side === 1 && x > 10.3 && x < 12.7) || (side === 2 && z < 35)) continue; if (i % 7 === 0) edge.push({ p: [x, 12.76, z], r: [r(), r() * 3, r()], s: [0.16 + r() * 0.16, 0.12, 0.16 + r() * 0.14], c: '#c8bca0' }); else blades.push({ p: [x + (r() - 0.5) * 0.25, 12.72 + r() * 0.08, z + (r() - 0.5) * 0.25], r: [(r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8], s: [0.14, 0.2 + r() * 0.2, 0.14], c: ['#6c9a30', '#98b848', '#4c7c28', '#e8d060'][i % 4] }); }
  const path2 = [], tuft2 = [];
  for (let i = 0; i < 11; i++) { const k = i / 10; path2.push({ p: [11 + Math.sin(k * 4.2) * 0.9, 12.81, 31.6 + k * 5.1], r: [0, r() * 3, 0], s: [0.34 + r() * 0.12, 0.035, 0.24 + r() * 0.1], c: ['#b4a684', '#a09478', '#bcaa88'][i % 3] }); }
  for (const [cx, cz] of [[9.7, 32.2], [13.2, 31.8], [9.6, 35.4], [13.3, 34.4], [12.9, 36.4], [10, 36.3]]) for (let i = 0; i < 14; i++) { const a = r() * TAU, d = r() * 0.55; tuft2.push({ p: [cx + Math.cos(a) * d, 12.82 + r() * 0.08, cz + Math.sin(a) * d], s: 0.04 + r() * 0.05, c: ['#fff4d0', '#f0c030', '#d8503a', '#9a90e0'][(i + Math.floor(cx)) % 4] }); if (i % 2) blades.push({ p: [cx + Math.cos(a) * d, 12.82, cz + Math.sin(a) * d], r: [(r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8], s: [0.14, 0.14 + r() * 0.12, 0.14], c: '#5c8c2c' }); }
  far(many(new THREE.IcosahedronGeometry(1, 1), std('stone', { roughness: 0.9 }), path2), many(new THREE.IcosahedronGeometry(1, 0), std('petal', { roughness: 0.8 }), tuft2, false));
  far(many(new THREE.IcosahedronGeometry(1, 1), std('stone', { roughness: 0.9 }), edge), many(new THREE.ConeGeometry(0.6, 1.3, 5), std('blade', { roughness: 1 }), blades, false));
  const way = [], huts = [], caps = [];
  for (let i = 0; i < 90; i++) { const k = i / 90, a = 0.3 + k * 8, rad = 2.65 + (k < 0.54 ? k / 0.54 * 0.9 : 0.9 + (k - 0.54) / 0.46 * 3.8); way.push({ p: [12.6 + Math.cos(a) * rad, 12 - k * 11, 35.6 + Math.sin(a) * rad], r: [0, -a, 0], s: [0.3, 0.08, 0.6], c: '#c8a870' }); }
  for (let i = 4; i < 90; i += 11) { const q = way[i], x = q.p[0] + Math.cos(-q.r[1]) * 0.6, z = q.p[2] + Math.sin(-q.r[1]) * 0.6; huts.push({ p: [x, q.p[1] + 0.2, z], r: q.r, s: [0.5, 0.55, 0.75], c: '#f2e4c4' }); caps.push({ p: [x, q.p[1] + 0.7, z], r: [0, q.r[1] + 0.78, 0], s: [0.55, 0.4, 0.55], c: '#c0482c' }); }
  far(many(new THREE.BoxGeometry(1, 1, 1), std('way', { roughness: 1 }), way, false), many(new THREE.BoxGeometry(1, 1, 1), std('hut', { roughness: 0.9 }), huts), many(new THREE.ConeGeometry(1, 1, 4), std('cap', { roughness: 0.8 }), caps));
  const cyp = [];
  for (const [x, z, s] of [[9.4, 37.6, 1], [10.4, 38.6, 0.7], [15.6, 33, 0.8], [15, 31.6, 0.6]]) cyp.push({ p: [x, 12.6, z], s: [0.36 * s, 1.5 * s, 0.36 * s], c: '#33523a' });
  far(many(new THREE.IcosahedronGeometry(1, 1), std('cyp', { roughness: 1, flatShading: true }), cyp));

  // ── 工房の床と奥の壁
  const tile = pic('tile', 512, (g, s, q) => { g.fillStyle = '#9a6a50'; g.fillRect(0, 0, s, s); for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { g.fillStyle = ['#c8845c', '#b87856', '#d4986c', '#b07058'][Math.floor(q() * 4)]; g.fillRect(x * 128 - (y % 2) * 64 + 4, y * 64 + 4, 122, 58); g.fillRect(x * 128 - (y % 2) * 64 + 516, y * 64 + 4, 122, 58); } });
  const plaster = pic('plaster', 512, (g, s, q) => { paper(g, s, q, '#e2cca0'); for (let i = 0; i < 26; i++) ln(g, [[q() * s, q() * s], [q() * s, q() * s]], 0.6, '#5a3a20', 0.3); });
  tile.repeat.set(7, 6); plaster.repeat.set(4, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(35, 29).rotateX(-Math.PI / 2), std('tile', { map: tile, roughness: 0.85 })); floor.position.set(5.5, GROUND + 0.08, 2.5); floor.receiveShadow = true; add(floor);
  const walls = std('plaster', { map: plaster, roughness: 0.95 }), H = 16;
  for (const [w, d, x, z] of [[35, 0.6, 5.5, -12.3], [0.6, 29, -12.3, 2.5]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), walls); o.position.set(x, GROUND + H / 2, z); o.receiveShadow = true; add(o); }
  const beams = [], glass = [], pinned = [], things = [];
  for (const k of [-11.6, -3, 6, 15, 22.6]) beams.push(colored(block(0.6, H, 0.4, [k, GROUND + H / 2, -11.9]), '#9a6a40'));
  for (const k of [-6, 3, 12, 16.6]) beams.push(colored(block(0.4, H, 0.6, [-11.9, GROUND + H / 2, k]), '#9a6a40'));
  beams.push(colored(block(35, 0.5, 0.7, [5.5, 9.6, -11.7]), '#8a5c36'), colored(block(0.7, 0.5, 29, [-11.7, 9.6, 2.5]), '#8a5c36'));
  // 丸い窓。夜は星、朝は明るむ
  const glassMat = new THREE.MeshBasicMaterial({ color: lin('#1c2c5c') });
  for (const [x, z, ry] of [[1.5, -11.95, 0], [-11.95, 7.5, Math.PI / 2]]) {
    const o = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), glassMat); o.position.set(x, 6.4, z); o.rotation.y = ry; add(o);
    const f = []; f.push(put(new THREE.TorusGeometry(2.25, 0.22, 8, 36), [0, 0, 0]), block(4.4, 0.14, 0.14), block(0.14, 4.4, 0.14));
    for (const g2 of f) beams.push(colored(put(g2, [x, 6.4, z], [0, ry, 0]), '#7a4c2c'));
    for (let i = 0; i < 14; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 1.9, u = Math.cos(a) * q; glass.push({ p: [x + (ry ? 0.04 : u), 6.4 + Math.sin(a) * q, z + (ry ? -u : 0.04)], s: 0.03 + r() * 0.035 }); }
  }
  const star = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.7, 1.4) });
  const stars = many(new THREE.SphereGeometry(1, 6, 4), star, glass, false); add(stars);
  kit.anim.push((t, w) => { const d = ease(14, 36, w.ball.z); glassMat.color.copy(lin('#1c2c5c')).lerp(lin('#f4b890'), d); stars.visible = d < 0.5; });
  // 留めた下絵と棚
  for (let i = 0; i < 12; i++) { const left = i > 6, k = left ? -8 + (i - 7) * 4.6 : -9 + i * 4.4; if (!left && Math.abs(k - 1.5) < 3.6) continue; if (left && Math.abs(k - 7.5) < 3.6) continue; pinned.push({ p: left ? [-11.92, 4.4 + (i % 3), k] : [k, 4.4 + (i % 3), -11.92], r: [0, left ? Math.PI / 2 : 0, (r() - 0.5) * 0.3], s: [2.2 + r(), 2.6 + r(), 0.04] }); }
  add(many(new THREE.BoxGeometry(1, 1, 1), std('pinned', { map: T.page('court'), roughness: 0.95 }), pinned, false));
  for (const [x, z, ry] of [[12, -11.5, 0], [-11.5, -5, Math.PI / 2], [19, -11.5, 0]]) {
    things.push(colored(put(block(5, 0.18, 0.9), [x, 7.6, z], [0, ry, 0]), '#8a5c36'));
    for (let i = 0; i < 7; i++) { const u = -2 + i * 0.68, q = [x + (ry ? 0 : u), 7.7, z + (ry ? u : 0)], h = 0.5 + r() * 0.8; things.push(i % 3 === 0 ? colored(pole(0.18, 0.28, h, [q[0], q[1] + h / 2, q[2]]), '#4a7480') : i % 3 === 1 ? colored(block(0.24, h + 0.3, 0.6, [q[0], q[1] + (h + 0.3) / 2, q[2]], [0, ry, 0]), '#8c3424') : colored(ball(0.3, [q[0], q[1] + 0.3, q[2]]), '#c8a060')); }
  }
  add(joined(beams, M.wood()), joined(things, M.paint()));

  // ── 机の上
  add(candle(kit, [-2.2, DESK, 2.6], 4.2), candle(kit, [8.4, DESK, -3.6], 2.6), candle(kit, [17, DESK, 11], 1.6));
  const lamp = new THREE.PointLight(lin('#ffac55'), 34, 17, 1.6); lamp.position.set(-1.4, 9, 2.6); add(lamp);
  const lamp2 = new THREE.PointLight(lin('#ffbc68'), 22, 14, 1.6); lamp2.position.set(9, 8, -2.6); add(lamp2);
  // 渦は窓からの月の青、円と四角の頁は夜明け前の薄紫と最初の朝日
  const lit = (color, dist, p) => { const l = new THREE.PointLight(lin(color), 0, dist, 1.3); l.position.set(...p); add(l); return l; };
  const moon = lit('#8aaaff', 20, [18, 12, 8]), violet = lit('#7a78ff', 24, [1, 15, 18]), sunup = lit('#ffc478', 22, [16, 14, 15]);
  const patch = (k, color, x, y, z, ry, op) => {
    const tx = pic('patch-' + k, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.fill(); g.fillStyle = '#000'; g.fillRect(120, 0, 16, 256); g.fillRect(0, 120, 256, 16); g.filter = 'none'; });
    const m = new THREE.MeshBasicMaterial({ map: tx, color: lin(color), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }), o = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 8).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.rotation.y = ry; add(o); return o;
  };
  const moonPatch = patch('moon', '#6a96e8', 19.5, DESK + 0.09, 11, -0.7, 0.55), sunPatch = patch('sun', '#ffb860', 0, DESK + 0.09, 13, 0.8, 0.6);
  kit.anim.push((t, w) => {
    const b = w.ball, east = ease(6, 11, b.x) * (1 - ease(9, 13, b.z)), up = ease(9.5, 13, b.z) * (1 - ease(24, 32, b.z));
    moon.intensity = 70 * east + 12 * (1 - up) * (1 - ease(14, 22, b.z)); violet.intensity = 80 * up; sunup.intensity = 32 * up;
    moonPatch.material.opacity = 0.2 + 0.45 * east; moonPatch.visible = b.z < 16; sunPatch.visible = up > 0.01; sunPatch.material.opacity = 0.65 * up;
  });
  // 起き上がった機械が木と真鍮に見えるように
  const lamp3 = new THREE.PointLight(lin('#ffd098'), 40, 13, 1.5); lamp3.position.set(5.5, 11, 2.5); add(lamp3);
  kit.anim.push((t, w) => { lamp3.intensity = 40 * (1 - ease(9, 20, w.ball.z)); });
  // 夜明け前の丘は東の空の照り返しで起こす
  const lamp4 = new THREE.PointLight(lin('#ffc4a0'), 0, 26, 1.2); lamp4.position.set(14, 21, 38); add(lamp4);
  // 玉がらせんで昇る間は丘の上の草地が前に被るので透かす
  let see = 1, lift = 1;
  const fade = (keys, o) => { for (const k of keys) { const m = SEE[k]; if (m) { m.transparent = o < 0.98; m.opacity = o; m.depthWrite = o >= 0.98; } } };
  kit.anim.push((t, w) => {
    const b = w.ball; lamp4.intensity = 34 * ease(22, 30, b.z) * (1 - ease(38, 44, b.z));
    const under = b.z > 25 && b.z < 35 && b.x < 10 && b.y < 12.4;
    see += ((under ? 0.22 : 1) - see) * 0.2;
    fade(['lawnfloor', 'earth', 'stone', 'petal'], see);
    // ねじで昇り始める間は手前の頁の束を透かす
    lift += ((b.z > 8 && b.z < 10.2 && b.x < 8.6 && b.y < 8.6 ? 0.22 : 1) - lift) * 0.2;
    fade(['side-parlor', 'floor-parlor'], lift);
  });
  kit.anim.push((t, w) => { const f = 1 + 0.07 * Math.sin(t * 11) + 0.05 * Math.sin(t * 27), dawn = 1 - ease(16, 30, w.ball.z); lamp.intensity = 40 * f * dawn * (1 - 0.6 * ease(6, 11, w.ball.x)); lamp2.intensity = 24 * f * dawn * (1 - 0.7 * ease(6, 11, w.ball.x)); });
  // 冷めかけのスープと匙
  const soup = [colored(put(new THREE.LatheGeometry([[0, 0], [0.55, 0.02], [0.95, 0.42], [1.02, 0.6], [0.9, 0.6], [0.82, 0.44], [0, 0.34]].map(([x, y]) => new THREE.Vector2(x, y)), 24), [9, 6.05, 0.2]), '#c7713e'), colored(pole(0.84, 0.84, 0.03, [9, 6.52, 0.2], null, 24), '#c99a34'), colored(ball(0.14, [8.7, 6.54, 0], [1, 0.35, 1]), '#e8702c'), colored(ball(0.12, [9.3, 6.54, 0.45], [1, 0.35, 1]), '#5c8a34'), colored(ball(0.13, [9.2, 6.54, -0.1], [1, 0.35, 1]), '#ead9a0')];
  add(joined(soup, M.gloss()), joined([colored(stick([9.4, 6.5, 0.6], [10.5, 6.95, 1.5], 0.07), '#c89a60'), colored(ball(0.2, [9.35, 6.5, 0.55], [1, 0.4, 1]), '#c89a60')], M.wood()));
  const stool = []; books(out.leather.length ? { leather: stool, pages: stool } : out, 9, 0.2, 2.3, 2.3, DESK, 6.05, r); add(joined(stool.map((g) => (g.attributes.color ? g : colored(g, '#e4cf9e'))), M.paint()));
  const steam = [0, 1, 2].map((i) => { const s = glowSprite('#f0e0c8', 0.8, [9, 7, 0.2], 0.2); add(s); return s; });
  kit.anim.push((t, w) => { const warm = Math.max(0.15, 1 - w.t / 70); steam.forEach((s, i) => { const f = (t * 0.22 + i / 3) % 1; s.position.set(9 + Math.sin(f * 6 + i) * 0.22, 6.7 + f * 1.8, 0.2); s.material.opacity = 0.26 * warm * Math.sin(f * Math.PI); s.scale.setScalar(0.45 + f * 0.8); }); });
  // インク壺と羽根ペン
  const ink = [], quills = [];
  for (const [x, y, z] of [[11.6, DESK, -2], [-3.6, 4.4, 9]]) {
    ink.push(colored(pole(0.55, 0.7, 0.8, [x, y + 0.4, z], null, 8), '#24485c'), colored(pole(0.3, 0.34, 0.25, [x, y + 0.92, z], null, 12), '#c89a40'));
    quills.push(...quillGeo([x, y + 0.9, z], 2.6, 0.5));
  }
  add(joined(ink, M.gloss()), joined(quills, M.paint()));
  // 丸めた紙、定規、三角定規
  const odds = [];
  for (const [x, z, a] of [[-4, -3, 0.5], [13, -5, -0.7], [-5, 13, 1.2]]) odds.push(colored(pole(0.42, 0.42, 3.4, [x, DESK + 0.42, z], [Math.PI / 2, 0, a], 14), '#ecdab0'), colored(pole(0.45, 0.45, 0.3, [x, DESK + 0.42, z], [Math.PI / 2, 0, a], 14), '#a8382a'));
  odds.push(colored(block(6, 0.1, 0.5, [3, DESK + 0.06, 10.5], [0, 0.35, 0]), '#c89a58'), colored(block(0.4, 0.1, 4, [19, DESK + 0.06, 3], [0, -0.2, 0]), '#c89a58'));
  for (let i = 0; i < 24; i++) odds.push(colored(block(0.04, 0.02, 0.26, [0.3 + i * 0.24, DESK + 0.13, 11.45 - i * 0.087], [0, 0.35, 0]), '#3a2010'));
  add(joined(odds, M.paint()));
  // 机に散った紙
  const sheets = [];
  for (let i = 0; i < 16; i++) { const x = -8 + r() * 27, z = -9 + r() * 21; sheets.push({ p: [x, DESK + 0.02 + i * 0.004, z], r: [0, r() * 3, 0], s: [1.8 + r() * 1.4, 0.02, 2.4 + r() * 1.6], c: ['#f6eacc', '#e6d2a4', '#f0e0b8'][i % 3] }); }
  add(many(new THREE.BoxGeometry(1, 1, 1), std('loose', { map: T.page('main'), roughness: 0.95 }), sheets, false));

  // 机の道具。貝、歯車、ばねの模型、鳥の翼の骨の素描
  const tools = [], cogs = [];
  const shell = (x, z, k, a) => { const pts = []; for (let i = 0; i <= 44; i++) { const u = i / 44, q = a + u * 30, rr = k * 0.95 * (1 - u * 0.93); pts.push([x - u * 2.6 * k, DESK + 0.15 + rr * (1 + Math.cos(q) * 0.75), z + u * 1.2 * k + Math.sin(q) * rr * 0.75]); } for (let i = 0; i < 44; i++) tools.push(colored(stick(pts[i], pts[i + 1], k * 0.45 * (1 - i / 46), 9), i % 4 < 2 ? '#f4e2c0' : '#c89468')); };
  shell(19.6, 13, 1.2, 0.5); shell(-4.6, -1.5, 0.9, 2);
  for (const [x, z, R] of [[16.8, 13.6, 1.1], [18.3, 13.9, 0.6], [-2.4, -4.2, 1], [1.5, 13.6, 1.1], [3.1, 13.1, 0.65], [12, 13, 0.9]]) cogs.push(colored(put(gear(R, 0.22, Math.round(R * 16)), [x, DESK + 0.14, z], [Math.PI / 2, 0, 0]), '#ffffff'));
  for (const [x, z] of [[-5.5, 6], [20.5, 9]]) { tools.push(colored(helix(0.1, 0.9, 1.8, 2.2, 60).translate(x, DESK + 0.3, z), '#f0e0bc'), colored(pole(0.08, 0.08, 2.4, [x, DESK + 1.2, z]), '#8a5428'), colored(pole(1, 1.15, 0.24, [x, DESK + 0.12, z], null, 14), '#a86c38')); }
  add(joined(tools, M.paint()), joined(cogs, M.brass()));
  const bonePic = pic('bones', 512, (g, s, q) => { paper(g, s, q, '#f0e0b4'); const bone = (a, b, w) => { const n = [-(b[1] - a[1]), b[0] - a[0]], L = Math.hypot(...n); for (const d of [-1, 1]) ln(g, [[a[0] + n[0] / L * w * d, a[1] + n[1] / L * w * d], [(a[0] + b[0]) / 2 + n[0] / L * w * 0.45 * d, (a[1] + b[1]) / 2 + n[1] / L * w * 0.45 * d], [b[0] + n[0] / L * w * d, b[1] + n[1] / L * w * d]], 3); ring(g, ...a, w * 1.1, 2.5); ring(g, ...b, w * 1.1, 2.5); }; bone([60, 330], [190, 180], 20); bone([190, 180], [340, 250], 14); bone([200, 205], [345, 280], 9); bone([345, 260], [470, 130], 8); for (let i = 0; i < 7; i++) ln(g, [[90 + i * 60, 300 - (i % 3) * 30], [60 + i * 66, 440]], 2); hatch(g, 80, 340, 300, 60, 9); scrawl(g, q, 40, 60, 420, 3, 16); scrawl(g, q, 40, 455, 420, 2, 14); });
  for (const [x, z, a] of [[18.6, 11.6, 0.5], [-3.6, 2, -0.3], [2.4, 11.4, 0.2]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2), std('bones', { map: bonePic, roughness: 0.9 })); o.position.set(x, DESK + 0.11, z); o.rotation.y = a; o.receiveShadow = true; add(o); }

  // ── 起き上がる機械
  // 3 渦のわきの揚水機。斜めのねじで水をくみ、水車で回す
  const pump = [];
  const slope = (g) => g.rotateZ(-0.75).translate(-1.3, 0.5, 0);
  pump.push([slope(helix(0.16, 0.85, 4.2, 3.5, 90, 0.1)), 'linen'], [slope(pole(0.16, 0.16, 4.8, [0, 2.1, 0])), 'wood']);
  for (const x of [-1.7, 1.7]) for (const z of [-0.8, 0.8]) pump.push([stick([x, 0, z], [x, x < 0 ? 1 : 3.6, z * 0.4], 0.12), 'wood']);
  pump.push([block(3.8, 0.18, 0.4, [0, 0.12, -0.8]), 'wood'], [block(3.8, 0.18, 0.4, [0, 0.12, 0.8]), 'wood']);
  const wheel = [put(new THREE.TorusGeometry(1.35, 0.1, 6, 28), [1.8, 3.6, 0.6])];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; wheel.push(stick([1.8, 3.6, 0.6], [1.8 + Math.cos(a) * 1.35, 3.6 + Math.sin(a) * 1.35, 0.6], 0.07), block(0.5, 0.12, 0.5, [1.8 + Math.cos(a) * 1.5, 3.6 + Math.sin(a) * 1.5, 0.6], [0, 0, a])); }
  for (const g2 of wheel) pump.push([g2, 'wood', [[1.8, 3.6, 0.6], 'z', -0.7]]);
  pump.push([put(gear(0.6, 0.2, 12), [1.8, 3.6, 1]), 'brass', [[1.8, 3.6, 1], 'z', -0.7]]);
  add(riser(kit, [19.8, 5.62, 4.4], pump.map(([g, n, sp]) => [n === 'linen' ? colored(clean(g), '#fff0d0') : clean(g), n, sp]), { size: 1.35, sheet: 2.1, near: 5.5, from: [14.1, 8.3], rate: 0.24, th: 0.032, run: [[[15.6, 6], [17, 6.4], [18.4, 5.6], [19.8, 6], [21.3, 5], [21, 3], [19.4, 2.4], [18.2, 3.6], [19.8, 4.4]]] }));
  // 1 コンパス
  const comp = [];
  comp.push([stick([0, 0, -0.9], [0, 3, 0], 0.11), 'brass'], [stick([0, 0, 0.9], [0, 3, 0], 0.11), 'brass'], [put(gear(0.3, 0.26, 10), [0, 3, 0], [0, Math.PI / 2, 0]), 'brass'], [stick([0, 3.2, 0], [0, 3.8, 0], 0.1), 'wood'], [stick([0, 1.4, -0.46], [0, 1.4, 0.46], 0.05), 'wood'], [put(new THREE.ConeGeometry(0.09, 0.4, 6), [0, -0.1, -0.95], [Math.PI, 0, 0]), 'brass']);
  add(riser(kit, [0.8, 6.02, 1.0], comp.map(([g, n]) => [clean(g), n]), { near: 8 }));
  // 1 歯車の塔
  const tower = [];
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) tower.push([stick([x, 0, z], [x * 0.55, 3.6, z * 0.55], 0.11), 'wood']);
  tower.push([block(1.5, 0.16, 1.5, [0, 3.65, 0]), 'wood'], [block(1.9, 0.16, 1.9, [0, 0.9, 0]), 'wood']);
  tower.push([put(gear(1.05, 0.2, 18), [0, 1.9, 1.05]), 'brass', [[0, 1.9, 1.05], 'z', 0.8]], [put(gear(0.6, 0.2, 11), [1.55, 2.55, 1.05]), 'brass', [[1.55, 2.55, 1.05], 'z', -1.4]], [put(gear(0.9, 0.18, 16), [0, 4.0, 0], [Math.PI / 2, 0, 0]), 'wood', [[0, 4.0, 0], 'y', 0.6]]);
  tower.push([stick([0, 1.9, -0.8], [0, 1.9, 1.2], 0.09), 'brass'], [stick([0, 3.7, 0], [0, 4.7, 0], 0.09), 'brass']);
  add(riser(kit, [2.6, 6.02, -1.6], tower.map(([g, n, s]) => [clean(g), n, s]), { near: 7 }));
  // 2 巻き上げ機（橋のわき）
  const winch = [[stick([-0.7, 0, 0], [0, 2.2, 0], 0.1), 'wood'], [stick([0.7, 0, 0], [0, 2.2, 0], 0.1), 'wood'], [stick([0, 2.2, 0], [2.2, 3.1, 0], 0.09), 'wood'], [put(gear(0.7, 0.16, 12), [0, 1.2, 0.22]), 'brass', [[0, 1.2, 0.22], 'z', 1.1]], [stick([2.2, 3.1, 0], [2.2, 1.4, 0], 0.03), 'linen'], [block(0.7, 0.5, 0.7, [2.2, 1.2, 0]), 'wood']];
  add(riser(kit, [8, 4.6, -0.8], winch.map(([g, n, s]) => [n === 'linen' ? colored(g, '#c8a870') : clean(g), n, s]), { near: 6, from: [8, 3] }));
  // 4 大ねじ。昇降台の動きで回る
  const screw = new THREE.Group(), sc = [colored(pole(0.24, 0.24, 9.4, [0, 4.7, 0], null, 12), '#d8a870'), colored(helix(0.2, 1.15, 8.6, 5, 150, 0.12), '#f0c488')];
  screw.add(joined(sc, M.wood())); screw.position.set(4.6, 2.6, 8); add(screw);
  const crown = [colored(put(gear(1.2, 0.3, 20), [0, 0, 0], [Math.PI / 2, 0, 0]), '#ffffff')];
  const top = joined(crown, M.brass()); top.position.set(4.6, 12.1, 8); add(top);
  add(joined([colored(block(0.3, 0.3, 3, [4.6, 12.4, 8.6]), '#c89a64'), colored(pole(0.14, 0.18, 9.9, [4.6, 7.4, 10.3], null, 8), '#c89a64'), colored(pole(1.5, 1.7, 0.4, [4.6, 2.8, 8], null, 16), '#b88a54')], M.wood()));
  kit.anim.push((t, w) => { const m = w.movers.find((q) => q.skin === 'screwlift'); screw.rotation.y = -(m ? m.s : 0) * TAU * 2.5; top.rotation.y = screw.rotation.y; });
  // 5 円と四角の枠
  const frameSq = [];
  for (const [x, y, w, h] of [[-2.2, 2.2, 0.16, 4.4], [2.2, 2.2, 0.16, 4.4], [0, 4.4, 4.56, 0.16], [0, 0.1, 4.56, 0.16]]) frameSq.push([block(w, h, 0.16, [x, y, 0]), 'wood']);
  frameSq.push([put(new THREE.TorusGeometry(2.5, 0.09, 6, 48), [0, 2.5, 0.1]), 'brass', [[0, 2.5, 0.1], 'z', 0.25]]);
  for (let i = 0; i < 4; i++) frameSq.push([stick([0, 2.5, 0.1], [Math.cos(i * TAU / 4 + 0.4) * 2.5, 2.5 + Math.sin(i * TAU / 4 + 0.4) * 2.5, 0.1], 0.035), 'brass']);
  frameSq.push([stick([-1.4, 0, 0], [-1.4, -6, 0], 0.14), 'wood'], [stick([1.4, 0, 0], [1.4, -6, 0], 0.14), 'wood']);
  const prop = riser(kit, [2.3, 9.2, 12.7], frameSq.map(([g, n, s]) => [clean(g), n, s]), { near: 8, from: [7, 12], size: 1, sheet: false }); prop.rotation.y = Math.PI / 4; add(prop);
  // 6 翼の骨組み
  const wing = [];
  const bones = [[0, 2.4, 0], [1.3, 3.5, -0.5], [2.9, 3.7, -0.9], [4.4, 3.0, -0.6]];
  wing.push([tube(bones, 0.11, 24, 6), 'wood']);
  for (let i = 0; i <= 7; i++) { const u = i / 7, p = new THREE.CatmullRomCurve3(bones.map(V3)).getPoint(u), e = [p.x - 0.3 + u * 0.9, p.y - 1.9 + u * 0.5, p.z + 1.5 - u * 0.7]; wing.push([stick([p.x, p.y, p.z], e, 0.05), 'wood'], [ball(0.1, [p.x, p.y, p.z]), 'brass']); }
  const skinW = (() => { const c = new THREE.CatmullRomCurve3(bones.map(V3)), P = [], uv = []; const at = (u, q) => { const p = c.getPoint(u), v = q * (1 - 0.3 * Math.sin(u * 7 * Math.PI) ** 2); return [p.x + (-0.3 + u * 0.9) * v, p.y + (-1.9 + u * 0.5) * v + 0.25 * Math.sin(u * 7 * Math.PI) ** 2 * v * 0.6, p.z + (1.5 - u * 0.7) * v - 0.03]; }; for (let i = 0; i < 28; i++) for (const [x, y] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]) { P.push(...at(x / 28, y)); uv.push(x / 28, y); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; })();
  wing.push([skinW, 'linen'], [stick([0, 0, 0], [0, 2.4, 0], 0.16), 'wood'], [put(gear(0.55, 0.18, 10), [0, 1.0, 0.25]), 'brass', [[0, 1.0, 0.25], 'z', 0.9]], [stick([0, -6, 0], [0, 0, 0], 0.18), 'wood']);
  const wg = riser(kit, [1.2, 9.6, 23.5], wing.map(([g, n, s]) => [n === 'linen' ? colored(g, '#fff4d8') : clean(g), n, s]), { near: 8, from: [5, 23], size: 1.15, sheet: false }); add(wg);

  // ── 小ネタ。紙の猫、橋のかたつむり、下書き
  const cat = [];
  const body = (g, c) => cat.push([colored(g, c), 'paint']);
  body(ball(0.5, [0, 0.42, 0], [1.25, 0.85, 0.85]), '#d8893c'); body(ball(0.34, [0.62, 0.78, 0.1], [1, 0.9, 0.95]), '#e09748');
  for (const s of [-0.19, 0.19]) body(put(new THREE.ConeGeometry(0.11, 0.26, 4), [0.66, 1.14, 0.1 + s]), '#c0702c');
  for (const s of [-0.12, 0.12]) { body(ball(0.05, [0.93, 0.83, 0.1 + s]), '#2a3a10'); body(ball(0.12, [0.66, 0.1, 0.1 + s * 2], [1.6, 0.8, 1]), '#f6e2c0'); }
  body(tube([[-0.55, 0.35, 0], [-1.0, 0.3, 0.2], [-1.05, 0.7, 0.55], [-0.8, 1.05, 0.6]], 0.11, 20, 7), '#c0702c');
  const kitty = riser(kit, [0.5, 6.02, 5.2], cat, { near: 3.4, size: 1, sheet: 0.9 }); add(kitty);
  kit.anim.push((t, w) => { const d = Math.hypot(w.ball.x - 0.5, w.ball.z - 5.2), s = d < 2.6 ? 1 : 0; kitty.scale.x += (1 + s * 0.3 - kitty.scale.x) * 0.05; kitty.scale.y += (1 - s * 0.18 - kitty.scale.y) * 0.05; });
  const snail = [colored(ball(0.14, [0, 0.14, 0], [1, 1, 0.8]), '#a8662c'), colored(put(new THREE.TorusGeometry(0.08, 0.025, 5, 12), [0, 0.15, 0.11]), '#5a3010'), colored(ball(0.07, [0.14, 0.05, 0], [2.6, 0.8, 1]), '#d8c090'), colored(stick([0.28, 0.06, 0.03], [0.36, 0.24, 0.07], 0.012), '#d8c090'), colored(stick([0.28, 0.06, -0.03], [0.36, 0.24, -0.07], 0.012), '#d8c090')];
  const sn = joined(snail, M.gloss()); add(sn); kit.anim.push((t) => { sn.position.set(8.2 + (t * 0.012) % 3, 6.02, 1.75); });
  // 玉の道を先に下書きした小さな図（第一頁の隅）
  const plan = pic('plan', 256, (g, s, q) => { paper(g, s, q, '#f4e8c6'); ln(g, [[30, 40], [90, 60], [150, 50], [160, 90], [110, 110], [70, 130], [90, 170], [60, 200], [130, 215], [220, 228]], 3); for (const [x, y] of [[30, 40], [160, 90], [70, 130], [60, 200]]) ring(g, x, y, 9, 2); ln(g, [[205, 215], [222, 228], [204, 238]], 2.5); scrawl(g, q, 130, 140, 110, 3, 9); ring(g, 30, 40, 4, 4); });
  const note = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), std('plan', { map: plan, roughness: 0.9 })); note.position.set(4.7, 6.015, 5); note.rotation.y = -0.25; note.receiveShadow = true; add(note);
  // 渦の頁から飛び立つ紙の鳥
  const pb = new THREE.BufferGeometry(); pb.setAttribute('position', new THREE.Float32BufferAttribute([0.5, 0, 0, -0.3, 0, 0, -0.1, 0.05, 0.7, 0.5, 0, 0, -0.1, 0.05, -0.7, -0.3, 0, 0, 0.5, 0, 0, -0.1, -0.18, 0, -0.3, 0, 0], 3)); pb.computeVertexNormals();
  const bird = new THREE.Mesh(pb, std('paperbird', { color: '#fff6dc', side: THREE.DoubleSide, roughness: 0.8 })); add(bird); let fly = -1, was = 0;
  kit.anim.push((t, w) => { const dt = Math.min(0.05, Math.max(0, t - was)); was = t; if (w.t < 0.2) fly = -1; if (fly < 0 && w.ball.x > 12.5 && w.ball.z < 6) fly = 0; if (fly >= 0) fly += dt; const f = Math.max(0, fly); bird.position.set(16.4 + f * 0.6, 6.25 + f * f * 0.55, 2 - f * 1.4); bird.scale.set(1, 1 + 3 * Math.max(0, Math.sin(t * 14)) * (f > 0 ? 1 : 0), 1); bird.rotation.y = 0.9; bird.visible = f < 5; });

  // ── 夜明けの鳥と雲
  const puff = [], cm = new THREE.SpriteMaterial({ map: glowPic(), color: lin('#fff2e6'), transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 14; i++) { const x = -26 + r() * 46, z = 16 + r() * 46, y = 3 + r() * 2; for (let k = 0; k < 3; k++) { const o = new THREE.Sprite(cm), q = 3 + r() * 2.5 - (k ? 1 : 0); o.scale.set(q * 1.4, q * 0.62, 1); o.position.set(x + (k - 1) * 1.3, y + (k === 1 ? 0.5 : 0), z - (k - 1) * 1.3); o.userData.fx = true; puff.push(o); } }
  const cl = new THREE.Group(); cl.add(...puff); add(cl);
  kit.anim.push((t, w) => { cm.opacity = 0.75 * ease(26, 36, w.ball.z); cl.visible = cm.opacity > 0.01; cl.position.x = Math.sin(t * 0.05) * 2; });
  const flock = new THREE.InstancedMesh(pb, std('swift', { color: '#2a2430', side: THREE.DoubleSide }), 14); flock.frustumCulled = false; add(flock);
  kit.anim.push((t, w) => { flock.visible = w.ball.z > 27; for (let i = 0; i < 14; i++) { const a = t * 0.25 + i * 0.16; flock.setMatrixAt(i, place([8 + Math.cos(a) * 9 + (i % 3), 9 + Math.sin(t + i) * 0.5 + (i % 5) * 0.3, 36 + Math.sin(a) * 9 + (i % 4) * 0.7], [0, -a - Math.PI / 2, 0], [0.45, 0.45 + 1.6 * Math.abs(Math.sin(t * 7 + i)), 0.45])); } flock.instanceMatrix.needsUpdate = true; });

}
function quillGeo(p, L, lean) {
  const [x, y, z] = p, tip = [x + Math.sin(lean) * L, y + Math.cos(lean) * L, z - 0.3];
  const out = [colored(stick(p, tip, 0.035), '#e8d8b0')];
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.42, 0.7, 0.05, 1.8); s.quadraticCurveTo(-0.3, 0.8, 0, 0);
  const g = new THREE.ShapeGeometry(s, 8); const both = mergeGeometries([g, g.clone().rotateY(Math.PI)].map(clean));
  both.rotateZ(-lean).translate(x + Math.sin(lean) * (L - 1.3), y + Math.cos(lean) * (L - 1.3), z - 0.18);
  out.push(colored(both, '#f8f2e2'));
  return out;
}

// ───── 渦。インクの渦巻きが、玉が入ると水になる
function vortex(s, kit) {
  const u = { t: { value: 0 }, k: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,k;varying vec3 w;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 p=w.xz-vec2(14.1,8.3);float r=length(p)/3.1,a=atan(p.y,p.x);
        float q=a*5./6.28318+r*2.6-t*.45*k;float l=abs(fract(q+n(p*1.6)*.16)-.5);
        float ink=smoothstep(.1,.02,l)*.85+smoothstep(.03,.0,abs(r-.985))+smoothstep(.02,.0,abs(r-.55))*.4;
        vec3 paper=vec3(.36,.25,.11)*(.86+.28*n(p*3.));vec3 dry=mix(paper,vec3(.09,.03,.008),clamp(ink,0.,1.));
        float f=n(vec2(q*9.,r*9.-t*.8));
        // 水の研究の素描のように、薄い藍の淡彩の上を茶の線が束になって巻く
        vec3 water=mix(vec3(.06,.085,.085),vec3(.27,.25,.17),smoothstep(.15,.95,r))*(.8+.45*n(p*2.2+f));
        float hair=abs(fract(q*4.+n(p*2.6+t*.15*k)*.9)-.5);
        water=mix(water,vec3(.04,.017,.005),smoothstep(.2,.05,hair)*(.35+.6*f));
        water=mix(water,vec3(.56,.46,.27),smoothstep(.13,.03,l)*smoothstep(.3,.75,f));
        water=mix(water,vec3(.05,.022,.007),smoothstep(.03,.0,abs(r-.985)));
        float g=k*1.45-r*.9;vec3 c=mix(dry,water,smoothstep(0.,.22,g));c+=vec3(.9,.7,.3)*smoothstep(.07,0.,abs(g-.05))*step(.01,k)*step(k,.99);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = sheetMesh(s, m, std('vside', { color: '#5a3a22', side: THREE.DoubleSide }), kit.anim, 0.25);
  const step = grow(0.6, (w) => Math.hypot(w.ball.x - 14.1, w.ball.z - 8.3) < 4.8, (w) => w.ball.z > 5);
  kit.anim.push((t, w) => { u.t.value = t; u.k.value = step(w); });
  return g;
}
// 釘のない組み橋。玉が近づくと丸太が下から組み上がる
function bridge(s, kit) {
  const g = new THREE.Group(); g.add(sheetMesh(s, M.deck(), M.under(), kit.anim, 0.1));
  const logs = [], N = 13;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, a = s.at(u, 0), b = s.at(u, 1), d = V3(b).sub(V3(a)).normalize(), mid = V3(a).add(V3(b)).multiplyScalar(0.5);
    const e = 0.55, parts = [colored(stick([a[0] - d.x * e, a[1] - 0.24, a[2] - d.z * e], [b[0] + d.x * e, b[1] - 0.24, b[2] + d.z * e], 0.14, 9), '#f2c690')];
    for (const q of [-e - 0.02, mid.distanceTo(V3(a)) * 2 + e + 0.02]) parts.push(colored(ball(0.145, [a[0] + d.x * q, a[1] - 0.24, a[2] + d.z * q], 0.99, 9, 6), '#ffe4b8'));
    if (i < N - 1) for (const v of [-0.12, 1.12]) { const p = s.at(u, v), n = s.at(Math.min(1, u + 1.6 / N), v), arch = (x) => 0.44 + Math.sin(x * Math.PI) * 0.1; parts.push(colored(stick([p[0], p[1] - arch(u) + (i % 2) * 0.16, p[2]], [n[0], n[1] - arch(u) - 0.16 + (i % 2) * 0.16, n[2]], 0.11, 8), '#d8a46c')); }
    const o = joined(parts, M.wood()); g.add(o); logs.push({ o, step: grow(1.5, (w) => mid.x - w.ball.x < 3.4 && Math.hypot(w.ball.x - mid.x, w.ball.z - 3) < 5, (w) => w.ball.x > mid.x - 3.4 || w.ball.z > 6) });
  }
  kit.anim.push((t, w) => { for (const q of logs) { const k = q.step(w), e = 1 - ease(0, 1, k); q.o.position.y = -e * 2.4; q.o.visible = k > 0; } });
  return g;
}

// ───── 動く物
function tray(m, kit, low = 1) {
  const g = new THREE.Group(), parts = [colored(block(1.92, 0.14, 1.92, [0, -0.07, 0]), '#e8bc84')];
  for (const [x, z] of [[-0.93, -0.93], [0.93, -0.93], [-0.93, 0.93], [0.93, 0.93]]) parts.push(colored(pole(0.07, 0.08, 0.66 * low, [x, 0.26 * low, z]), '#c89460'));
  const walls = { n: [0, -0.93, 1.86, 0.08], s: [0, 0.93, 1.86, 0.08], w: [-0.93, 0, 0.08, 1.86], e: [0.93, 0, 0.08, 1.86] };
  const opening = [m.sides[0], m.sides[1]], gates = {};
  for (const [k, [x, z, w, d]] of Object.entries(walls)) {
    const rail = joined([colored(block(w, 0.08, d, [x, 0.5 * low, z]), '#d8a870'), colored(block(w, 0.08, d, [x, 0.24 * low, z]), '#d8a870')], M.wood());
    g.add(rail); if (opening.includes(k)) gates[k] = rail;
  }
  g.add(joined(parts, M.wood()));
  g.add(joined([[-0.93, -0.93], [0.93, -0.93], [-0.93, 0.93], [0.93, 0.93]].map(([x, z]) => colored(ball(0.09, [x, 0.66 * low, z]), '#ffffff')), M.brass()));
  kit.anim.push((t, w) => {
    g.position.set(m.px, m.py, m.pz);
    for (const [k, o] of Object.entries(gates)) { const open = m.open && ((k === m.sides[0] && m.s < 0.02) || (k === m.sides[1] && m.s > 0.98)); o.position.y += ((open ? -0.56 : 0) - o.position.y) * 0.2; }
  });
  return g;
}
function ornithopter(m, kit) {
  const g = tray(m, kit, 0.55), head = Math.atan2(m.b[0] - m.a[0], m.b[2] - m.a[2]), rig = new THREE.Group();
  rig.rotation.y = head; g.add(rig);
  const cut = { value: 0 }, fromRoot = 'length(position.xz)', real = { wood: reveal(M.wood(), cut, fromRoot), linen: reveal(M.linen(), cut, fromRoot) }, inks = [];
  const sketch = (to, geos) => { const o = inkEdges(geos, 0.075); o.frustumCulled = false; to.add(o); inks.push([o, o.count]); };
  const wings = [-1, 1].map((side) => {
    const w = new THREE.Group(), lead = [[0, 0, 0.45], [side * 2.2, 0.5, 0.95], [side * 4.6, 0.6, 0.7], [side * 6.6, 0.24, -0.15]], c = new THREE.CatmullRomCurve3(lead.map(V3));
    const wood = [colored(tube(lead, 0.08, 24, 6), '#d8a06c')], P = [], uv = [], n = 6;
    const trailing = (u) => { const p = c.getPoint(u); return [p.x + side * u * 0.2, p.y - 0.12, p.z - 3 + u * 1.7]; };
    for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); wood.push(colored(stick([p.x, p.y, p.z], trailing(i / n), 0.035), '#b98050')); }
    for (let i = 0; i < n; i++) {
      const a = c.getPoint(i / n), b = c.getPoint((i + 1) / n), e = trailing(i / n), f = trailing((i + 1) / n), mid = c.getPoint((i + 0.5) / n), h = trailing((i + 0.5) / n), sc = [mid.x + (h[0] - mid.x) * 0.72, mid.y + (h[1] - mid.y) * 0.72, mid.z + (h[2] - mid.z) * 0.72];
      for (const [p, q, s] of [[[a.x, a.y, a.z], [b.x, b.y, b.z], sc], [[a.x, a.y, a.z], sc, e], [[b.x, b.y, b.z], f, sc]]) { for (const v of [p, q, s]) { P.push(v[0], v[1] + 0.02, v[2]); uv.push(v[0] / 3, v[2] / 3); } }
    }
    const cloth = new THREE.BufferGeometry(); cloth.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cloth.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cloth.computeVertexNormals();
    sketch(w, wood.concat(cloth)); w.add(joined(wood, real.wood), joined([colored(cloth, '#fff2d4')], real.linen));
    w.position.set(side * 0.95, -0.16, 0); rig.add(w); return [w, side];
  });
  const tail = new THREE.Group(), tw = [], TP = [], tu = [];
  for (let i = -3; i <= 3; i++) tw.push(colored(stick([0, -0.2, -1], [i * 0.42, -0.24, -2.9 + Math.abs(i) * 0.14], 0.04), '#b98050'));
  for (let i = -3; i < 3; i++) for (const v of [[0, -0.2, -1], [i * 0.42, -0.23, -2.9 + Math.abs(i) * 0.14], [(i + 1) * 0.42, -0.23, -2.9 + Math.abs(i + 1) * 0.14]]) { TP.push(...v); tu.push(v[0] / 3, v[2] / 3); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(TP, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); tg.computeVertexNormals();
  tw.push(colored(stick([0, -0.2, -1], [0, -0.45, 1.6], 0.08), '#d8a06c'), colored(put(new THREE.ConeGeometry(0.2, 0.6, 8), [0, -0.45, 1.85], [Math.PI / 2, 0, 0]), '#ffffff'));
  sketch(tail, tw.concat(tg)); tail.add(joined(tw, real.wood), joined([colored(tg, '#c8503a')], real.linen)); rig.add(tail);
  const step = grow(0.22, (w) => w.ball.z > 27 && Math.hypot(w.ball.x - m.a[0], w.ball.z - m.a[2]) < 10, (w) => w.ball.z > 34);
  kit.anim.push((t, w) => { const k = step(w); /*held*/
    cut.value = k >= 0.999 ? 1000 : mix(-0.1, 7.8, ease(0.3, 0.97, k));
    for (const [o, n] of inks) { o.count = Math.floor(n * ease(0, 0.3, k)); o.visible = k < 0.999; }
  });
  // 飛んだ跡。離陸した丘から今の場所まで、羽根ペンで引いたような 1 本の線
  const path = (s) => new THREE.Vector3(mix(m.a[0], m.b[0], s) + Math.sin(s * 19) * 0.5 * Math.sin(s * Math.PI), mix(m.a[1], m.b[1], s) - 0.9, mix(m.a[2], m.b[2], s) - Math.sin(s * 19) * 0.5 * Math.sin(s * Math.PI));
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 80 }, (_, i) => path(i / 79)));
  const trail = new THREE.Mesh(new THREE.TubeGeometry(curve, 320, 0.09, 6), inkMat()); trail.frustumCulled = false;
  const all = new THREE.Group(); all.add(g, trail);
  kit.anim.push(() => { const s = Math.max(0, m.s - 0.035); trail.geometry.setDrawRange(0, Math.floor(320 * s) * 36); trail.visible = s > 0; });
  let beat = 0, last = 0;
  kit.anim.push((t) => {
    const dt = Math.min(0.05, Math.max(0, t - last)); last = t; const flying = m.s > 0.001 && m.s < 0.999;
    beat += dt * (flying ? 4.6 : 0.9);
    for (const [w, side] of wings) w.rotation.z = side * (0.08 + Math.sin(beat) * (flying ? 0.34 : 0.07));
    tail.rotation.x = Math.sin(beat - 1) * 0.06;
  });
  return all;
}
function disc(m, kit) {
  const o = new THREE.Group();
  const face = pic('disc', 1024, (g, s, r) => {
    paper(g, s, r, '#f0dfb0'); const c = s / 2;
    ring(g, c, c, c - 14, 7, 1); ring(g, c, c, c - 60, 3); ring(g, c, c, c * 0.58, 2);
    for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, q = i % 10 ? (i % 5 ? 22 : 34) : 48; ln(g, [[c + Math.cos(a) * (c - 14), c + Math.sin(a) * (c - 14)], [c + Math.cos(a) * (c - 14 - q), c + Math.sin(a) * (c - 14 - q)]], 3); }
    for (const t of [0, Math.PI / 4]) { const pts = []; for (let i = 0; i <= 4; i++) { const a = i * TAU / 4 + t; pts.push([c + Math.cos(a) * (c - 62), c + Math.sin(a) * (c - 62)]); } ln(g, pts, t ? 3 : 6); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ln(g, [[c, c], [c + Math.cos(a) * (c - 62), c + Math.sin(a) * (c - 62)]], 1.6, INK, 0.6); }
    g.fillStyle = 'rgba(178,58,30,.3)'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.58, 0, TAU / 8); g.fill();
    g.fillStyle = 'rgba(40,86,120,.3)'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.58, Math.PI, Math.PI + TAU / 8); g.fill();
    hatch(g, c - 130, c - 130, 260, 260, 14, 0.3); scrawl(g, r, c - 190, c + 190, 380, 3); ring(g, c, c, 60, 5); ring(g, c, c, 14, 14);
  });
  const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 72).rotateX(-Math.PI / 2), std('disctop', { map: face, roughness: 0.6 })); top.receiveShadow = true; top.position.y = -0.004; o.add(top);
  const under = [colored(pole(m.r, m.r, 0.3, [0, -0.16, 0], null, 72), '#d8a870'), colored(pole(0.45, 0.6, 7, [0, -3.8, 0], null, 12), '#b88a58')];
  for (let i = 0; i < 8; i++) under.push(colored(stick([0, -2.4, 0], [Math.cos(i / 8 * TAU) * m.r * 0.8, -0.3, Math.sin(i / 8 * TAU) * m.r * 0.8], 0.09), '#c89a64'));
  o.add(joined(under, M.wood()), joined([colored(put(gear(m.r + 0.18, 0.16, 44), [0, -0.34, 0], [Math.PI / 2, 0, 0]), '#ffffff')], M.brass()));
  o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
  return o;
}
function quill(m, kit) {
  const o = new THREE.Group();
  o.add(joined([colored(pole(0.24, m.r + 0.04, 0.42, [0, 0.21, 0], null, 10), '#24485c'), colored(pole(0.15, 0.17, 0.12, [0, 0.47, 0], null, 12), '#d8a840')], M.gloss()));
  o.add(joined(quillGeo([0, 0.45, 0], 1.5, -0.25), M.paint()));
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 26) * Math.exp(-a * 7) * 0.4 : 0; o.position.set(m.px, m.py, m.pz); o.rotation.z = k; o.scale.set(1 + Math.abs(k) * 0.4, 1 - Math.abs(k) * 0.3, 1 + Math.abs(k) * 0.4); });
  return o;
}

// らせんの翼。浮かぶ玉の下で、帆布のねじが回る
function aerial(f, kit) {
  const g = new THREE.Group(), rot = new THREE.Group(), x = f.x + f.w / 2, z = f.z + f.d / 2;
  // 丘の陰に入らないよう、らせんの翼は籠の左に立てる
  const sx = x - 4.6, sz = z + 0.6, H = 4.4, R = 2.7;
  rot.add(joined([colored(helix(0.25, R, H, 1.3, 96, 0.08), '#fff0d0')], M.linen()));
  const wood = [colored(pole(0.14, 0.2, H + 1.4, [0, (H + 1) / 2, 0]), '#d8a870'), colored(ball(0.3, [0, H + 1.3, 0]), '#e8bc84')], edge = [];
  for (let i = 0; i <= 96; i++) { const a = i / 96 * 1.3 * TAU; edge.push([Math.cos(a) * R, i / 96 * H, Math.sin(a) * R]); if (i % 8 === 0) wood.push(colored(stick([0, i / 96 * H - 0.1, 0], [Math.cos(a) * R, i / 96 * H - 0.1, Math.sin(a) * R], 0.055), '#a87444'), colored(stick([0, H + 1.1, 0], [Math.cos(a) * R, i / 96 * H, Math.sin(a) * R], 0.018), '#e8d0a0')); }
  wood.push(colored(tube(edge, 0.09, 120, 6), '#8c5a30'));
  rot.add(joined(wood, M.wood())); rot.position.set(sx, 9.6, sz); g.add(rot);
  const stand = [colored(pole(R * 0.8, R * 0.95, 0.4, [sx, 9.2, sz], null, 24), '#c89a64'), colored(pole(0.45, 0.7, 7.6, [sx, 5.4, sz], null, 10), '#a87a48'), colored(put(gear(1.5, 0.34, 20), [sx, 8.7, sz], [Math.PI / 2, 0, 0]), '#d8a870'), colored(stick([sx, 8.7, sz], [x, 8.7, z], 0.16), '#c89a64'), colored(put(gear(1, 0.3, 14), [x, 8.7, z], [Math.PI / 2, 0, 0]), '#d8a870')];
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.4; stand.push(colored(stick([sx + Math.cos(a) * 1.9, 1.6, sz + Math.sin(a) * 1.9], [sx + Math.cos(a) * 0.4, 8.8, sz + Math.sin(a) * 0.4], 0.13), '#b98a58')); }
  g.add(joined(stand, M.wood()));
  const n = 110, streak = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.5, 0.025), new THREE.MeshBasicMaterial({ color: lin('#fff2d0'), transparent: true, opacity: 0.55, depthWrite: false }), n), r = rng(5), seed = Array.from({ length: n }, () => [r() * TAU, 0.4 + r() * 1.7, r()]);
  streak.frustumCulled = false; streak.userData.fx = true; g.add(streak);
  kit.anim.push((t) => {
    rot.rotation.y = -t * 2.2;
    seed.forEach(([a, q, p], i) => { const k = (p + t * 0.32) % 1, an = a + k * 4; streak.setMatrixAt(i, place([x + Math.cos(an) * q, 8.4 + k * 6.6, z + Math.sin(an) * q], null, [1, Math.sin(k * Math.PI), 1])); });
    streak.instanceMatrix.needsUpdate = true;
  });
  return g;
}

M.deck = () => std('deck', { map: T.page('bridge'), roughness: 0.75, vertexColors: true });
M.under = () => std('under', { color: '#8a5c30', roughness: 0.8, side: THREE.DoubleSide });

// ろうそくの金 → 月の青 → 薄紫と朝日 → 夜明け → 朝 → 空
const LEVELS = {
  haze: ['#2a1608', '#0e1c44', '#54488a', '#2b2a55', '#d49a94', '#9ac6f0'], sun: ['#ffc878', '#7ea4ff', '#d4b8f4', '#9aa8ff', '#ffc08a', '#fffaf0'],
  pow: [1.5, 1.9, 2.2, 1.9, 2.9, 3.8], env: [0.42, 0.42, 0.62, 0.55, 0.65, 0.95], rim: [1.1, 1.8, 1.6, 1.6, 1.8, 1.2], bloom: [0.55, 0.45, 0.4, 0.45, 0.4, 0.22],
};

export default {
  ground: GROUND, dust: [0.06, 0.05, '#ffdca0'], skirt: 0.7,
  floor: Object.fromEntries(['main', 'tower', 'court', 'parlor', 'lawn', 'station'].map((k) => [k, ['#ffffff', '#ffffff']])),
  trim: { color: '#4a2a10', roughness: 0.6 },
  mat: (n) => {
    if (n === 'lawn') return std('lawnfloor', { map: T.grass(), roughness: 0.95, vertexColors: true });
    if (n === 'wingpath') return std('wingfloor', { map: T.page('wingpath'), roughness: 0.8, vertexColors: true, side: THREE.DoubleSide });
    const k = PAGE[n] ? n : 'main';
    return std('floor-' + k, { map: T.page(k), bumpMap: T.page(k), bumpScale: 0.6, roughness: 0.82, vertexColors: true });
  },
  side: (n) => (n === 'parlor' ? std('side-parlor', { map: T.edges(), roughness: 0.9, side: THREE.DoubleSide }) : n === 'lawn' ? std('earth', { color: '#8a6a3c', roughness: 1, side: THREE.DoubleSide }) : std('pageside', { map: T.edges(), roughness: 0.9, side: THREE.DoubleSide })),
  sheet: (s, kit) => (s.skin === 'vortex' ? vortex(s, kit) : s.skin === 'bridge' ? bridge(s, kit) : null),
  float: aerial,
  mover: (m, kit) => (m.skin === 'ornithopter' ? ornithopter(m, kit) : m.skin === 'screwlift' ? tray(m, kit) : m.skin === 'diagram' ? disc(m, kit) : m.skin === 'quill' ? quill(m, kit) : null),
  check(c, i, kit) { // 通ると灯る小さなろうそく
    const g = new THREE.Group();
    g.add(joined([colored(pole(0.22, 0.26, 0.07, [0, 0.035, 0], null, 14), '#ffffff')], M.brass()), joined([colored(pole(0.08, 0.09, 0.6, [0, 0.36, 0]), '#f4e6c2')], M.paint()));
    const f = new THREE.Mesh(ball(0.08, [0, 0, 0], [0.8, 1.9, 0.8]), M.flame()), gl = glowSprite('#ffb04a', 1.6, [0, 0.86, 0], 0.8); f.position.y = 0.82; g.add(f, gl);
    g.position.set(c.x + 0.3, c.h, c.z + 0.3);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.12; f.scale.setScalar(k + 0.001); f.visible = gl.visible = k > 0.02; gl.scale.setScalar(1.6 * k * (1 + 0.1 * Math.sin(t * 11 + i))); }); return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    // 白い頁に、飛んだ跡が 1 本の線で描かれていく
    const c = new THREE.CatmullRomCurve3([[19.4, 53.1], [20.4, 54.6], [19.8, 56.6], [20.6, 58.3], [22.8, 58.4], [24.2, 56.8], [23.6, 55], [22, 54.2], [20.9, 55.2], [21.1, 56.7], [22, 57]].map(([a, b]) => new THREE.Vector3(a, G.h + 0.02, b)));
    const line = new THREE.Mesh(new THREE.TubeGeometry(c, 240, 0.075, 6), inkMat()), total = line.geometry.index.count; line.geometry.setDrawRange(0, 0); g.add(line);
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.035, 5, 56).rotateX(Math.PI / 2), inkMat()); mark.position.set(x, G.h + 0.02, z); g.add(mark);
    const glow = glowSprite('#ffe6a8', 2.6, [x, G.h + 0.4, z], 0.35); g.add(glow);
    g.add(joined([colored(pole(0.28, 0.36, 0.5, [G.x + 3.2, G.h + 0.25, G.z - 0.6], null, 8), '#24485c'), ...quillGeo([G.x + 3.2, G.h + 0.5, G.z - 0.6], 2.4, 0.45)], M.paint()));
    const loose = [], rr = rng(31), sheet = new THREE.PlaneGeometry(1.5, 1.95, 4, 1).rotateX(-Math.PI / 2), bend = sheet.attributes.position;
    for (let i = 0; i < bend.count; i++) bend.setY(i, 0.16 * Math.sin(bend.getX(i) * 2.2));
    sheet.computeVertexNormals();
    const skins = ['main', 'court', 'tower', 'wingpath'].map((q, i) => std('loose' + i, { map: T.page(q), roughness: 0.85, side: THREE.DoubleSide, emissive: lin('#161006') }));
    for (let i = 0; i < 18; i++) {
      // 手前を空けて玉を隠さない
      const a = Math.PI * 0.62 + (i / 17) * Math.PI * 1.3, d = 4.6 + rr() * 3.6, o = new THREE.Mesh(sheet, skins[i % 4]);
      o.userData = { to: [x + Math.cos(a) * d, G.h - 1.6 + (i % 5) * 1.1 + rr(), z + Math.sin(a) * d], tilt: [rr() - 0.5, rr() * 6, rr() - 0.5] }; o.visible = false; g.add(o); loose.push(o);
    }
    const step = grow(0.4, (w) => w.ball.z > 52.8, (w) => w.ball.z > 53.5); kit.anim.push((t, w) => { const k = step(w);
      loose.forEach((o, i) => { const q = ease(i * 0.02, 0.6 + i * 0.02, k), { to, tilt } = o.userData; o.visible = q > 0.01; o.position.set(mix(x, to[0], q), mix(G.h - 2.5, to[1], q) + Math.sin(t * 0.9 + i) * 0.25 * q, mix(z, to[2], q)); o.rotation.set(tilt[0] + Math.sin(t * 0.7 + i) * 0.2, tilt[1] + (1 - q) * 4, tilt[2] + Math.cos(t * 0.6 + i) * 0.2); o.scale.setScalar(0.3 + 0.7 * q); }); line.geometry.setDrawRange(0, Math.floor(total * k / 6) * 6); glow.material.opacity = 0.28 + 0.12 * Math.sin(t * 2.2); });
    return g;
  },
  rails(list) { // 胡桃の手すりと真鍮の玉
    const wood = [], knob = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.2)), push = (to, g, c) => to.push(colored(g.applyMatrix4(X), c));
      push(wood, pole(0.06, 0.06, L, [0, h - 0.04, 0], [0, 0, Math.PI / 2], 7), '#c8925c');
      for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; push(wood, pole(0.045, 0.06, h * 2, [x, 0, 0], null, 6), '#9a6a3c'); push(knob, ball(0.085, [x, h + 0.04, 0], null, 8, 6), '#ffffff'); }
    }
    const g = new THREE.Group(); g.add(joined(wood, M.wood()), joined(knob, M.brass())); return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#9cc4ea'], [0.4, '#f6d0b0'], [0.55, '#7a6488'], [0.75, '#2a2038'], [1, '#140c12']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 14; k++) glow(r() * W, H * r() * 0.5, W * (0.03 + r() * 0.06), '255,240,224', 0.7, 0.3);
  },
  mood: (() => {
    let p = 0, lastT = 9e9; const C = {}, c = (k, i) => (C[k + i] ||= lin(LEVELS[k][i]));
    return (t, w, { sun, rim, haze, bloom, scene, ball: b, dt }) => {
      const z = b.position.z, x = b.position.x, to = z < 9.5 ? ease(6, 11, x) : z < 26 ? mix(ease(6, 11, x), 2, ease(9.5, 12, z)) : z < 31 ? 2 + ease(26, 31, z) : z < 37 ? 3 + ease(31, 37, z) : 4 + ease(37, 43, z);
      p = w.t < lastT || w.t - lastT > 1 ? to : p + (to - p) * Math.min(1, (dt || 0.016) * 1.5); lastT = w.t; const i = Math.min(4, Math.floor(p)), f = p - i, at = (k) => mix(LEVELS[k][i], LEVELS[k][i + 1], f);
      haze.color.copy(c('haze', i)).lerp(c('haze', i + 1), f); sun.color.copy(c('sun', i)).lerp(c('sun', i + 1), f); sun.intensity = at('pow');
      if (rim) rim.intensity = at('rim'); if (scene) scene.environmentIntensity = at('env'); if (bloom) bloom.strength = at('bloom');
    };
  })(),
  build,
};
