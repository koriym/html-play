import * as THREE from 'three';
import { lin, canvasTex, rng, box } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, C = new THREE.Color(), O = new THREE.Object3D();
const once = (() => { const m = {}; return (k, f) => (m[k] ||= f()); })();
const std = (o) => new THREE.MeshStandardMaterial(o);
const glow = (c, k = 2) => new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(k) });
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// 色つきの部品。at() で置いて merge する
const at = (g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
  const q = g.index ? g.toNonIndexed() : g.clone();
  O.position.set(...p); O.rotation.set(...r); O.scale.set(...(typeof s === 'number' ? [s, s, s] : s)); O.updateMatrix(); q.applyMatrix4(O.matrix);
  const n = q.attributes.position.count, col = new Float32Array(n * 3); C.set(color);
  for (let i = 0; i < n; i++) C.toArray(col, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return q;
};
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const rock = (r, d = 0) => new THREE.DodecahedronGeometry(r, d);
const paintMat = () => once('paint', () => std({ vertexColors: true, roughness: 0.75 }));
const stoneMat = () => once('stone', () => std({ vertexColors: true, map: marble('stone', '#ffffff', '#8f8aa0', 0.7, 0.5), roughness: 0.55 }));
const roughMat = () => once('rough', () => std({ vertexColors: true, map: marble('r', '#ece4e6', '#75708a', 0.9, 1.4), roughness: 0.95, flatShading: true }));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const polishMat = () => once('polish', () => std({ vertexColors: true, roughness: 0.3, metalness: 0.04 }));
const lampMat = () => once('lampm', () => new THREE.MeshBasicMaterial({ vertexColors: true }));
const solid = (parts, mat, cast = true) => { const m = new THREE.Mesh(mergeGeometries(parts), mat || paintMat()); m.castShadow = cast; m.receiveShadow = true; return m; };
// 太さの変わる丸い棒（腕・指・綱）
const limb = (pts, r0, r1, color, out, n = 9) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const N = pts.length * 7, R = n + 3, g = new THREE.TubeGeometry(c, N, 1, R, false), P = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { c.getPointAt(i / N, o); const r = r0 + (r1 - r0) * i / N; for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; v.fromBufferAttribute(P, k).sub(o).multiplyScalar(r).add(o); P.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); out.push(at(g, color));
  for (const [p, r] of [[pts[0], r0], [pts[pts.length - 1], r1]]) out.push(at(ball(r, R, 8), color, p));
};

function marble(key, base, vein, ang, amount = 1) {
  return once('mar-' + key, () => canvasTex(512, (g, s) => {
    const r = rng(key.length * 131 + Math.round(ang * 97) + 7);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { g.globalAlpha = 0.05 + r() * 0.07; g.fillStyle = r() < 0.5 ? vein : '#fff6ee'; g.beginPath(); g.ellipse(r() * s, r() * s, 14 + r() * 60, 6 + r() * 22, ang, 0, TAU); g.fill(); }
    g.strokeStyle = vein; g.lineCap = 'round';
    for (let i = 0; i < 16 * amount; i++) {
      let x = r() * s, y = r() * s, a = ang + (r() - 0.5) * 0.5; const w = 0.6 + r() * r() * 5, al = 0.25 + r() * 0.4;
      const pts = [[x, y]]; for (let k = 0; k < 16; k++) { a += (r() - 0.5) * 0.7; a = a * 0.8 + ang * 0.2; x += Math.cos(a) * 18; y += Math.sin(a) * 18; pts.push([x, y]); }
      for (const [ox, oy] of [[0, 0], [-s, 0], [s, 0], [0, -s], [0, s]]) { g.globalAlpha = al; g.lineWidth = w; g.beginPath(); pts.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px + ox, py + oy)); g.stroke(); }
    }
    g.globalAlpha = 1;
  }));
}
// 敷石・板・水
const paving = (key, base, line, kind) => once('pav-' + key, () => canvasTex(512, (g, s) => {
  const r = rng(key.length * 53 + 3);
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  if (kind === 'water') {
    g.strokeStyle = line; g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, w = 20 + r() * 60; g.globalAlpha = 0.25 + r() * 0.5; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 12, x + w, y); g.stroke(); }
  } else if (kind === 'plank') {
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,50,20' : '255,220,170'},${0.08 + r() * 0.14})`; g.fillRect(0, i * s / 8, s, s / 8); g.fillStyle = line; g.fillRect(0, i * s / 8, s, 5); const x = r() * s; g.fillRect(x, i * s / 8, 5, s / 8); g.beginPath(); g.arc(x + 16, i * s / 8 + 18, 4, 0, TAU); g.arc(x + 16, i * s / 8 + 46, 4, 0, TAU); g.fill(); }
  } else if (kind === 'cobble') {
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = (i + (j % 2) * 0.5) * s / 9, y = j * s / 9; g.fillStyle = `hsl(${12 + r() * 30},${25 + r() * 20}%,${68 + r() * 20}%)`; for (const ox of [0, -s]) { g.beginPath(); g.roundRect(x + ox + 4, y + 4, s / 9 - 8, s / 9 - 8, 14 + r() * 8); g.fill(); } }
  } else if (kind === 'ashlar') {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = (i + (j % 2) * 0.5) * s / 4, y = j * s / 4, l = 62 + r() * 22; for (const ox of [0, -s]) { g.fillStyle = `hsl(${175 + (i * 17 + j * 31) % 30},18%,${l}%)`; g.fillRect(x + ox + 3, y + 3, s / 4 - 6, s / 4 - 6); } }
    for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(40,70,80,.14)'; g.fillRect(r() * s, r() * s, 3, 3); }
  } else {
    // 粉と削り跡の床
    for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,215,.55)' : 'rgba(120,70,40,.3)'; const k = 2 + r() * r() * 12; g.beginPath(); g.moveTo(r() * s, r() * s); const x = r() * s, y = r() * s; g.moveTo(x, y); g.lineTo(x + k, y + k * 0.3); g.lineTo(x + k * 0.4, y + k); g.fill(); }
    g.strokeStyle = line; g.globalAlpha = 0.35; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.arc(x, y, 30 + r() * 80, r() * TAU, r() * TAU); g.stroke(); } g.globalAlpha = 1;
  }
}));

const FLOOR = {
  main: () => ({ map: marble('a2', '#efe4e2', '#6a6488', 0.5, 2.6), roughness: 0.45 }),
  parlor: () => ({ map: marble('a', '#f4ece6', '#8d8a9e', 0.5), roughness: 0.45 }),
  station: () => ({ map: marble('b', '#e6d8d2', '#6f6a80', 2.2, 1.6), roughness: 0.55 }),
  fair: () => ({ map: paving('q', '#4d6f78', '#2d4850', 'ashlar'), roughness: 0.6 }),
  tower: () => ({ map: paving('t', '#8a6258', '#553a36', 'cobble'), roughness: 0.7 }),
  sweets: () => ({ map: paving('w', '#d9a070', '#8a5030', 'dust'), roughness: 0.75 }),
  table: () => ({ map: paving('p', '#c8894e', '#5a3420', 'plank'), roughness: 0.65 }),
  court: () => ({ map: paving('c', '#8b6f80', '#553a56', 'cobble'), roughness: 0.55 }),
  leaf: () => ({ map: paving('g', '#4fb4b8', '#e8ffff', 'water'), roughness: 0.12, metalness: 0.2 }),
  straw: () => ({ map: marble('h', '#fbeee4', '#b09aa0', 1.2, 0.6), roughness: 0.4 }),
};
const SIDE = { main: ['#d8cfdc', '#7a7592', 1.4], parlor: ['#dfe2ee', '#8a93aa', 1.35], station: ['#c8ceda', '#6c7690', 1.45], fair: ['#7f9aa4', '#3d5862', 0.1], tower: ['#d9a890', '#8a5a50', 0.05], sweets: ['#d8a882', '#8a5a40', 0.3], table: ['#a86c3c', '#5a3420', 0.05], court: ['#b8a0b8', '#5c4a6c', 0.6], straw: ['#e8d8d2', '#8d7a90', 1.3], leaf: ['#7a8c94', '#465860', 0.1] };

// 床のある場所。地形が床にかぶらないように高さの上限を決める
function capper(lv, world) {
  const pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, c.z + 0.5, Math.min(...c.h)]);
  for (const s of lv.sheets) for (const p of s.pts) pts.push([p[0], p[2], p[1]]);
  for (const m of world.movers) if (m.a) for (let i = 0; i <= 10; i++) pts.push([m.a[0] + (m.b[0] - m.a[0]) * i / 10, m.a[2] + (m.b[2] - m.a[2]) * i / 10, m.a[1] + (m.b[1] - m.a[1]) * i / 10 - 0.9]);
  return (x, z, half = 1) => {
    let cap = 1e9, near = 1e9, nh = 0, behind = -1e9;
    for (const [px, pz, h] of pts) {
      const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), s = (dx + dz) * 0.707, lat = Math.abs(dx - dz) * 0.707;
      if (d < near) { near = d; nh = h; behind = -s; }
      if (d < 1.2 + half * 1.4) cap = Math.min(cap, h - 0.9);
      else if (s > -1 && lat < 3 + half && d < 22) cap = Math.min(cap, h - 1.2 + Math.max(0, s - 2 - half) * 0.55);
    }
    return { cap, near, nh, behind };
  };
}

let S = null;
const V3 = new THREE.Vector3(), W3 = new THREE.Vector3(), L3 = new THREE.Vector3();

// 細い灰色の筋だけの大理石
const veined = () => once('veined', () => canvasTex(512, (g, s) => {
  const r = rng(77);
  g.fillStyle = '#f7f7fa'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 60; i++) { g.globalAlpha = 0.07; g.fillStyle = r() < 0.5 ? '#b4bccd' : '#ffffff'; g.beginPath(); g.ellipse(r() * s, r() * s, 20 + r() * 70, 14 + r() * 40, r() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = '#7f889c'; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    let x = r() * s, y = r() * s, a = 1.0; const w = 0.5 + r() * 1.5; const pts = [[x, y]];
    for (let k = 0; k < 24; k++) { a = a * 0.7 + 0.3 + (r() - 0.5) * 1.1; x += Math.cos(a) * 11; y += Math.sin(a) * 11; pts.push([x, y]); }
    for (const [ox, oy] of [[0, 0], [-s, 0], [s, 0], [0, -s], [0, s]]) { g.globalAlpha = 0.45; g.lineWidth = w; g.beginPath(); pts.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px + ox, py + oy)); g.stroke(); }
  }
  g.globalAlpha = 1;
}));

// 世界の座標で貼る。石切り場の壁には、縦にそろったのこぎりの浅い線
const stoneWorld = (cuts) => once('world' + cuts, () => {
  const tm = std({ vertexColors: true, map: veined(), roughness: 0.6 });
  tm.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vW; varying vec3 vN;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vec4 wp = vec4(position, 1.0); vec3 wn = normal;\n #ifdef USE_INSTANCING\n wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;\n #endif\n vW = wp.xyz; vN = normalize(wn); vMapUv = abs(vN.y) > 0.5 ? vW.xz / 9.0 : abs(vN.x) > abs(vN.z) ? vW.zy / 9.0 : vW.xy / 9.0;');
    if (cuts) sh.fragmentShader = 'varying vec3 vW; varying vec3 vN;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (abs(vN.y) < 0.5) { float a = abs(vN.x) > abs(vN.z) ? vW.z : vW.x; float f = fract(a / 0.85); diffuseColor.rgb *= 1.0 - 0.13 * step(0.91, f) + 0.05 * step(f, 0.07); }');
  };
  tm.customProgramCacheKey = () => 'carrara-stone' + cuts;
  return tm;
});

// 上、+z、+x、その他の面の色を焼いた箱
const tinted = (top, pz, px, rest) => {
  const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), n = g.attributes.normal, col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) C.set(n.getY(i) > 0.5 ? top : n.getZ(i) > 0.5 ? pz : n.getX(i) > 0.5 ? px : rest).toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
};

function terrain({ group, lv, world, ground, r }) {
  const cap = capper(lv, world), tops = [], B = 2, X0 = -30, Z0 = -30, NX = 63, NZ = 52;
  S.cap = cap;
  const cells = [];
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
    const cx = X0 + i * B + 1, cz = Z0 + k * B + 1;
    if (cx > 28 && cx < 46 && cz > -6) continue; // 海
    const q = cap(cx, cz, 1);
    const zone = cx < 28 && cz < 22 ? 'quarry' : cz > 45 || (cz > 36 && cx > 62) ? 'plaza' : cz >= 24 ? 'shop' : cx >= 46 ? 'town' : 'quarry';
    if (q.near > (zone === 'quarry' ? 46 : 34)) continue;
    cells[i + k * NX] = { i, k, cx, cz, q, zone };
  }
  const height = (cx, cz, q, zone) => {
    if (zone === 'quarry') { const wob = Math.sin(cx * 0.23 + cz * 0.11) * 2.2 + Math.sin(cz * 0.31 - cx * 0.07) * 1.6, step = Math.floor(Math.max(0, q.near - 2 + wob) / 4); return q.nh - 3.2 + step * (q.behind > 0 ? 1.7 : -1.5); }
    if (zone === 'town') return q.nh - 2.6 + Math.floor(Math.max(0, q.behind) / 7) * 0.8;
    if (zone === 'shop') return q.nh - 2.2;
    return -0.45 - (q.near > 14 ? 0.4 : 0);
  };
  const clamp = (h, cx, cz, q) => Math.max(ground + 0.4, Math.min(h, q.cap, 23, cx >= 44 && cx <= 50 && cz < 24 ? 2.4 : 1e9));
  // 大中小の石の段。大きい塊は、含む区画のいちばん低い上限に合わせる
  const used = new Set(), quarry = [], other = [], rr = rng(12);
  const SIZES = [[4, 3], [3, 4], [3, 2], [2, 3], [2, 2], [2, 2], [2, 1], [1, 2], [1, 1]];
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
    const c = cells[i + k * NX];
    if (!c || used.has(c)) continue;
    let w = 1, d = 1, got = [c];
    if (c.zone === 'quarry' && c.q.near > 5) {
      const first = Math.floor(rr() * SIZES.length);
      for (let n = first; n < SIZES.length; n++) {
        const [a, b] = SIZES[n], list = [];
        for (let u = 0; u < a; u++) for (let v = 0; v < b; v++) { const o = i + u < NX && k + v < NZ && cells[i + u + (k + v) * NX]; if (o && !used.has(o) && o.zone === 'quarry' && o.q.near > 5) list.push(o); }
        if (list.length === a * b) { w = a; d = b; got = list; break; }
      }
    }
    got.forEach((o) => used.add(o));
    const cx = c.cx + (w - 1), cz = c.cz + (d - 1), q = cap(cx, cz, 1);
    let h = height(cx, cz, q, c.zone);
    if (c.zone === 'quarry' && q.near > 7) h += [0, 0, -0.7, 0.8, 2.4][Math.floor(rr() * 5)] * (q.behind > 0 ? 1 : 0.4);
    for (const o of got) h = Math.min(h, clamp(h, o.cx, o.cz, o.q));
    // 石くずの斜面が埋もれないように、その下の段を低くする
    { const u = ((cx - 13) * 12 + (cz + 16) * 11) / 265, off = Math.abs((cx - 13) * 11 - (cz + 16) * 12) / 16.3; if (c.zone === 'quarry' && u > -0.15 && u < 1.15 && off < 4 + u * 5) h = Math.max(ground + 0.4, Math.min(h, 20 - u * 15)); }
    const e = { cx, cz, h, w: w * B, d: d * B, zone: c.zone, q };
    (c.zone === 'quarry' ? quarry : other).push(e);
    for (const o of got) tops.push({ cx: o.cx, cz: o.cz, h, zone: o.zone, q: o.q });
  }
  const tint = { town: ['#d8b090', '#e4bea0', '#caa48c'], shop: ['#d4aa8c', '#c8a084', '#dcb696'], plaza: ['#d8c098', '#ccb48e', '#e2caa2'] };
  const put = (list, geo, mat, color) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((c, i) => {
      const H = c.h - ground; O.position.set(c.cx, ground + H / 2, c.cz); O.rotation.set(0, c.yaw || 0, 0); O.scale.set(c.w, H, c.d); O.updateMatrix(); im.setMatrixAt(i, O.matrix);
      im.setColorAt(i, C.set(color(c)));
    });
    im.receiveShadow = im.castShadow = true; im.frustumCulled = false; group.add(im);
  };
  // 奥にそびえる一枚の切り壁（カメラのほうを向く）
  const wall = [];
  { const a = Math.PI / 4, ux = Math.cos(a), uz = -Math.sin(a); let t = -17;
    for (const [w, h, set] of [[5, 17, 0.6], [8, 24, 0], [3.5, 22.4, 1], [9, 24.6, 0.3], [4, 19, 1.4], [6, 15, 0.8]]) { const m = t + w / 2; wall.push({ cx: -6 + ux * m + set, cz: -12 + uz * m + set, h, w: w - 0.12, d: 5, yaw: a }); t += w; } }
  const face = tinted('#ffffff', '#e8ecf8', '#a4b6e4', '#c4cee8');
  put(quarry.concat(wall), face, stoneWorld(1), (c) => ['#ffffff', '#eef0f8', '#f8f8fc'][Math.abs(Math.round(c.cx * 3 + c.cz * 5)) % 3]);
  put(other, tinted('#fff2e6', '#f0d0b8', '#a8a0c4', '#c8b8c0'), stoneWorld(0), (c) => tint[c.zone][Math.abs(Math.round(c.cx * 7 + c.cz * 3)) % 3]);
  // 雪のような石くずの斜面
  const chips = [], rc = rng(44);
  for (let i = 0; i < 240; i++) {
    const u = rc(), v = (rc() - 0.5) * (2.5 + u * 8), x = 13 + u * 12 + v * 0.7, z = -16 + u * 11 - v * 0.7, h = 21 - u * 15;
    const size = 0.35 + rc() * rc() * 1.0 + (u > 0.85 ? 0.35 : 0);
    if (h - 1 > cap(x, z, 0.5).cap) continue;
    chips.push(at(rock(size), rc() < 0.3 ? '#dfe6f8' : '#ffffff', [x, h + rc() * 0.4, z], [rc() * 3, rc() * 3, 0]));
  }
  { // 斜面そのもの。上が細く、すそが広い。面をでこぼこにする
    const rj = rng(8), NU = 16, NV = 10, P = [], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (let i = 0; i <= NU; i++) { const u = i / NU, L = mix([12.3, 21.2, -14.8], [21, 5.6, 2.6], u), R = mix([13.7, 21.2, -16.4], [30, 5.6, -5.8], u); for (let j = 0; j <= NV; j++) { const q = mix(L, R, j / NV); P.push([q[0] + (rj() - 0.5) * 0.5, q[1] + (rj() - 0.5) * 0.9, q[2] + (rj() - 0.5) * 0.5]); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const k = i * (NV + 1) + j;
      for (const tri of [[k, k + NV + 1, k + NV + 2], [k, k + NV + 2, k + 1]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap((n) => P[n]), 3)); g.computeVertexNormals(); chips.push(at(g, ['#ffffff', '#e4eaf8', '#f4f4fc'][Math.floor(rj() * 3)])); }
    }
  }
  { const rg = rng(21), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);   // 斜面に散る石くず
    for (let i = 0; i < 100; i++) { const u = rg(), t = rg(), q = mix(mix([12.3, 21.2, -14.8], [21, 5.6, 2.6], u), mix([13.7, 21.2, -16.4], [30, 5.6, -5.8], u), t);
      chips.push(at(rock(0.25 + rg() * rg() * 0.7 + u * 0.3), rg() < 0.5 ? '#c8d2ee' : '#ffffff', [q[0], q[1] + 0.45, q[2]], [rg() * 3, rg() * 3, 0])); } }
  group.add(solid(chips, once('snowchip', () => std({ vertexColors: true, roughness: 0.95, flatShading: true, emissive: lin('#8c98b8'), emissiveIntensity: 0.12 }))));
  return tops;
}

// 家。壁の色と屋根の形・向きを散らす
function house(parts, lamps, x, y, z, yaw, H, W, D, r, lit) {
  const wall = ['#f6d9a8', '#eeb08c', '#f8ecd4', '#cfd4c0', '#e8c4b8'][Math.floor(r() * 5)], roof = ['#c8603c', '#a85040', '#d88448', '#8c6468', '#b87050'][Math.floor(r() * 5)];
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c];
  parts.push(at(block(W, H, D), wall, P(0, H / 2, 0), [0, yaw, 0]));
  const kind = Math.floor(r() * 4), R = 0.7 + r() * 0.6;
  if (kind < 2) { // 切妻
    const sh = new THREE.Shape(); sh.moveTo(-W / 2 - 0.22, 0); sh.lineTo(W / 2 + 0.22, 0); sh.lineTo(0, R);
    const g = new THREE.ExtrudeGeometry(sh, { depth: D + 0.3, bevelEnabled: false }); g.translate(0, H, -D / 2 - 0.15);
    parts.push(at(g, roof, P(0, 0, 0), [0, yaw, 0]));
  } else if (kind === 2) { // 寄棟
    const g = new THREE.ConeGeometry(0.75, R, 4); g.rotateY(Math.PI / 4); g.scale(W + 0.3, 1, D + 0.3); g.translate(0, H + R / 2, 0);
    parts.push(at(g, roof, P(0, 0, 0), [0, yaw, 0]));
  } else { // 平らな屋根とテラス
    parts.push(at(block(W + 0.25, 0.22, D + 0.25), roof, P(0, H + 0.1, 0), [0, yaw, 0]), at(block(W * 0.45, 0.7, D * 0.45), wall, P(-W * 0.2, H + 0.55, -D * 0.2), [0, yaw, 0]));
  }
  if (r() < 0.6) parts.push(at(block(0.28, 0.8, 0.28), '#8a5a50', P(W * 0.24, H + R * 0.7, 0), [0, yaw, 0]));
  const pane = lit ? '#ffd890' : '#4a5a78';
  for (let f = 0.55; f < H - 0.2; f += 1.1) for (const dx of [-W * 0.24, W * 0.24]) {
    lamps.push(at(new THREE.PlaneGeometry(0.32, 0.46), pane, P(dx, f, D / 2 + 0.03), [0, yaw, 0]), at(new THREE.PlaneGeometry(0.32, 0.46), pane, P(W / 2 + 0.03, f, dx * D / W), [0, yaw + Math.PI / 2, 0]));
  }
  parts.push(at(block(0.45, 0.8, 0.07), '#7a4a3c', P(0, 0.4, D / 2 + 0.03), [0, yaw, 0]));
}

function scenery(kit, tops) {
  const { group, anim, r } = kit, cap = S.cap;
  const parts = [], stone = [], lamps = [];
  // 石切り場の切り出し途中の石、丸太、くさび
  for (const t of tops) {
    const { cx, cz, h, zone, q } = t;
    if (zone === 'quarry' && q.near > 4) {
      const k = r();
      if (k < 0.2) stone.push(at(block(1.4 + r(), 0.8 + r() * 0.6, 1 + r()), '#fff1ea', [cx + r() - 0.5, h + 0.45, cz + r() - 0.5], [0, r() * 1.5, (r() - 0.5) * 0.14]));
      else if (k < 0.34) for (let i = 0; i < 4; i++) stone.push(at(rock(0.2 + r() * 0.35), '#e6dce8', [cx + (r() - 0.5) * 2, h + 0.2, cz + (r() - 0.5) * 2], [r() * 3, r() * 3, 0]));
      else if (k < 0.4) { for (let i = 0; i < 3; i++) parts.push(at(pole(0.22, 0.22, 2.4, 9), '#9a5c38', [cx, h + 0.22 + (i === 2 ? 0.38 : 0), cz + (i === 2 ? 0.22 : i * 0.45)], [0, 0, Math.PI / 2])); }
      else if (k < 0.43) { // 木の起重機
        parts.push(at(block(0.2, 3.4, 0.2), '#8a5030', [cx - 0.6, h + 1.6, cz], [0, 0, -0.34]), at(block(0.2, 3.4, 0.2), '#8a5030', [cx + 0.6, h + 1.6, cz], [0, 0, 0.34]), at(pole(0.04, 0.04, 2), '#e8d0a0', [cx, h + 2.2, cz]), at(block(0.8, 0.6, 0.8), '#f4e8e4', [cx, h + 1.1, cz]));
      }
    }
    if (zone === 'town' && q.near > 4 && r() < 0.55 && q.cap - h > 2.4) {
      const H = Math.max(1, Math.min(q.cap - h - 1.5, 0.9 + r() * 2.4));
      house(parts, lamps, cx, h, cz, Math.floor(r() * 4) * 0.4 - 0.5, H, 1.6 + r() * 0.8, 1.6 + r() * 0.8, r, false);
    }
    if (zone === 'quarry' && q.near > 6 && r() < 0.05 && q.cap - h > 2.5) { for (let i = 0; i < 3; i++) parts.push(at(new THREE.ConeGeometry(0.55 - i * 0.12, 1.2, 7), '#3f6a58', [cx, h + 0.8 + i * 0.6, cz])); }
  }
  // 遠い白い山
  for (const [x, y, z, R] of [[-24, 4, 6, 14], [-8, 2, -26, 16], [16, -1, -28, 12], [-28, 0, -22, 18], [36, -5, -24, 13], [56, -8, -22, 11], [24, -8, 44, 11]]) {
    const g = new THREE.ConeGeometry(R, R * 1.5, 9, 6).toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const step = R * 0.19; p.setY(i, Math.round(p.getY(i) / step) * step); }
    g.computeVertexNormals();
    const n = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) C.set(n.getY(i) > 0.9 ? '#ffffff' : n.getX(i) > n.getZ(i) ? '#90a4d8' : '#dce2f4').toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, once('peak', () => std({ vertexColors: true, roughness: 0.9, flatShading: true }))); m.position.set(x, y, z); group.add(m);
  }
  group.add(solid(parts), solid(stone, stoneMat()), solid(lamps, lampMat(), false));
}

// 海。港の青緑と白い波
function sea({ group, anim }) {
  const t = paving('sea', '#2f8f9a', '#c8fbf0', 'water').clone(); t.needsUpdate = true; t.repeat.set(5, 14);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 60), std({ map: t, roughness: 0.15, metalness: 0.35, color: '#bfeee8' }));
  m.rotation.x = -Math.PI / 2; m.position.set(37, 2.4, 18); m.receiveShadow = true; group.add(m);
  const N = 90, r = rng(5), crest = new THREE.InstancedMesh(new THREE.TorusGeometry(0.6, 0.07, 4, 10, Math.PI), new THREE.MeshBasicMaterial({ color: '#f4ffff' }), N);
  const seed = Array.from({ length: N }, () => [28.8 + r() * 16.4, -6 + r() * 46, r() * TAU]);
  crest.frustumCulled = false; group.add(crest);
  anim.push((time) => {
    t.offset.set((time * 0.015) % 1, (time * 0.03) % 1);
    seed.forEach(([x, z, p], i) => { const k = Math.sin(time * 1.3 + p); O.position.set(x, 2.3 + k * 0.22, z + k * 0.3); O.rotation.set(-Math.PI / 2, 0, 0.785); O.scale.set(0.4 + 0.5 * Math.max(0, k), 0.15 + 0.35 * Math.max(0, k), 1); O.updateMatrix(); crest.setMatrixAt(i, O.matrix); });
    crest.instanceMatrix.needsUpdate = true;
  });
  // かもめ
  const gull = () => [at(new THREE.ConeGeometry(0.1, 0.5, 5), '#ffffff', [0, 0, 0], [Math.PI / 2, 0, 0]), at(block(0.55, 0.03, 0.18), '#f4f4ff', [-0.3, 0.08, 0], [0, 0, -0.3]), at(block(0.55, 0.03, 0.18), '#f4f4ff', [0.3, 0.08, 0], [0, 0, 0.3])];
  const birds = Array.from({ length: 6 }, (_, i) => { const b = solid(gull(), null, false); group.add(b); return b; });
  anim.push((time) => birds.forEach((b, i) => { const a = time * 0.4 + i * 1.3; b.position.set(36 + Math.cos(a) * (4 + i * 0.5), 9 + Math.sin(a * 2 + i) * 0.6 + i * 0.3, 8 + Math.sin(a) * (3 + i * 0.4)); b.rotation.y = -a; b.scale.set(1, 1 + Math.sin(time * 9 + i) * 2, 1); }));
}

// 眠る横顔。右（+x）を向き、後ろ半分はまだ石。目は閉じと開きの 2 通り
function sleeper() {
  const skin = '#fff0e8', rough = '#c6bcc8', face = [], lids = [], eyes = [], hr = [], folds = [];
  // 横顔。高さ y ごとの前の輪郭を、なめらかな 1 枚の面にする
  const curve = (P) => (y) => {
    let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++;
    const [y0, a] = P[i], [y1, b] = P[i + 1], h = y1 - y0, u = clamp01((y - y0) / h);
    const slope = (k) => { const p = P[Math.max(0, k - 1)], q = P[Math.min(P.length - 1, k + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); };
    return a * (2 * u ** 3 - 3 * u * u + 1) + h * slope(i) * (u ** 3 - 2 * u * u + u) + b * (3 * u * u - 2 * u ** 3) + h * slope(i + 1) * (u ** 3 - u * u);
  };
  const front = curve([[-3.6, -0.2], [-2.8, -0.05], [-2.38, 0.35], [-2.12, 1.2], [-1.82, 1.82], [-1.45, 1.98], [-1.14, 1.68], [-0.84, 1.88], [-0.63, 1.66], [-0.43, 1.9], [-0.17, 1.7], [0.04, 1.76], [0.2, 2.25], [0.4, 2.56], [0.75, 2.46], [1.3, 2.15], [1.88, 1.84], [2.32, 2.04], [2.9, 1.96], [3.5, 1.58], [3.95, 0.85], [4.2, -0.3]]);
  const base = curve([[-3.6, -0.4], [-2.4, 0.0], [-1.9, 1.1], [-1.4, 1.4], [-0.6, 1.4], [0.3, 1.55], [1.4, 1.6], [2.3, 1.85], [3.0, 1.8], [3.9, 0.75], [4.2, -0.3]]);
  const width = curve([[-3.6, 0.95], [-2.4, 0.9], [-1.7, 1.15], [-0.4, 1.5], [1.4, 1.65], [2.8, 1.55], [3.7, 1.2], [4.2, 0.5]]);
  const feat = curve([[-3.6, 0.9], [-1.5, 0.75], [-0.6, 0.55], [0.0, 0.4], [0.4, 0.3], [1.4, 0.28], [2.3, 0.95], [4.2, 1.0]]);
  const BACK = -2.4;
  const surf = (y, z) => { const W = width(y), t = Math.min(1, Math.abs(z / W)), b = Math.min(base(y), front(y)); return BACK + (b - BACK) * Math.pow(1 - t ** 4, 0.5) + (front(y) - b) * Math.exp(-((z / feat(y)) ** 2)) * (1 - t ** 4); };
  // 横顔の点 (x, y) に当たる面の z
  const side = (x, y) => { const W = width(y); let lo = 0, hi = W; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (surf(y, m) > x) lo = m; else hi = m; } return lo; };
  const NY = 84, NZ = 30, pos = [], idx = [];
  for (let i = 0; i <= NY; i++) { const y = -3.6 + 7.8 * i / NY, W = width(y); for (let j = 0; j <= NZ; j++) { const z = Math.sin((j / NZ - 0.5) * Math.PI) * W; pos.push(surf(y, z), y, z); } }
  for (let i = 0; i < NY; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + NZ + 1; idx.push(a, b + 1, a + 1, a, b, b + 1); }
  const mesh = new THREE.BufferGeometry(); mesh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mesh.setIndex(idx); mesh.computeVertexNormals();
  const head = at(mesh, skin), hp = head.attributes.position, hc = head.attributes.color;
  const lip = new THREE.Color('#f0b8b8'), tint = new THREE.Color();
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
    const k = clamp01((y + 1.08) / 0.16) * clamp01((-0.22 - y) / 0.16) * clamp01((x - 1.3) / 0.25) * clamp01((0.75 - Math.abs(z)) / 0.2);
    if (k > 0) tint.fromBufferAttribute(hc, i).lerp(lip, k).toArray(hc.array, i * 3);
  }
  face.push(head);
  const on = (x, y, z, out = 0.04) => [x, y, z * (side(x, y) + out)];
  for (const z of [1, -1]) {
    limb([on(0.55, 1.62, z), on(1.1, 1.84, z), on(1.66, 1.68, z)], 0.09, 0.04, '#c9aeb8', face, 6); // 眉
    limb([on(0.62, 1.12, z, 0.08), on(1.12, 0.94, z, 0.1), on(1.62, 1.14, z, 0.08)], 0.07, 0.035, '#8f7488', lids, 6); // まぶた
    const ry = z * Math.atan((side(0.9, 1.1) - side(1.5, 1.1)) / 0.6);
    eyes.push(at(ball(0.34, 16, 10), '#ffffff', on(1.12, 0, z, 0), [0, ry, 0], [1.3, 0.72, 0.25]), at(ball(0.17, 14, 10), '#2fb4d8', on(1.24, 0, z, 0.08), [0, ry, 0], [1, 1.15, 0.3]), at(ball(0.07, 8, 6), '#10304c', on(1.27, 0, z, 0.13), [0, ry, 0], [1, 1, 0.3]), at(ball(0.035, 6, 5), '#ffffff', on(1.31, 0.06, z, 0.16)));
    limb([on(0.68, 0.06, z, 0.08), on(1.14, 0.28, z, 0.1), on(1.6, 0.08, z, 0.08)], 0.06, 0.03, '#6c5878', eyes, 6);
    limb([on(1.66, -0.63, z, 0.02), on(1.35, -0.66, z, 0.02), on(1.0, -0.6, z, 0.02)], 0.045, 0.015, '#a87c8c', face, 5); // 口
  }
  // 頭を覆う布のひだ
  for (let i = 0; i < 6; i++) { const k = i / 5; for (const z of [1.45 - k * 0.1, -1.45 + k * 0.1]) limb([[1.2 - k * 0.7, 3.5 + k * 0.1, z * 0.6], [-0.2 - k * 0.5, 2.8 - k * 0.3, z * 1.15], [-0.9 - k * 0.45, 0.6 - k * 0.5, z * 1.12], [-0.3 - k * 1.2, -2.2 - k * 0.6, z * 1.2]], 0.24, 0.34, i % 2 ? '#dcd6e0' : '#bcb4c6', folds, 7); }
  const rr = rng(31);
  for (let i = 0; i < 46; i++) { const u = rr(), v = rr(); hr.push(at(rock(0.55 + rr() * 0.8), rough, [-2.3 - rr() * 1.6 + (v > 0.82 ? u * 1.8 : 0), -3.6 + v * 8.4, (rr() - 0.5) * 3.6], [rr() * 3, rr() * 3, 0])); }
  hr.push(at(block(5.4, 2.6, 4.6), '#b4aabc', [-0.6, -5.0, 0], [0, 0.2, 0]));
  for (let i = 0; i < 18; i++) hr.push(at(rock(0.4 + rr() * 0.6), rough, [-1.8 + rr() * 3.8, -3.9 + rr() * 0.6, (rr() - 0.5) * 4.6], [rr() * 3, rr(), 0]));
  return { face, lids, eyes, rocks: hr, folds };
}

// 工房の主役。粗い石から、大きな手と横顔が半分だけ現れている
function hero({ group, anim }) {
  const skin = '#fff0e8', shadow = '#d9c4cc', rough = '#c6bcc8';
  const hand = [], rocks = [], face = [];
  const cx = 57.5, cz = 41.5, R = 4.4, Y = 3.2;
  // 指。手のひらの奥の縁から上へ反る
  [[2.55, 3.8], [3.1, 5.0], [3.68, 5.6], [4.25, 4.8]].forEach(([a, H], i) => {
    const p = (q, y) => [cx + Math.cos(a) * R * q, y, cz + Math.sin(a) * R * q];
    limb([p(0.92, Y + 0.5), p(1.16, Y + 1.5), p(1.22, Y + H * 0.66), p(1.04, Y + H)], 0.78 - i * 0.02, 0.48, skin, hand);
    limb([p(1.2, Y + 1.5), p(1.3, Y + H * 0.66)], 0.62, 0.55, skin, hand);
    hand.push(at(ball(0.3, 10, 6), '#f6d8d4', p(0.9, Y + H - 0.02), [0, -a, 0], [0.5, 1, 1]));
  });
  limb([[cx + 0.6, Y - 0.6, cz - 4.2], [cx + 2.2, Y + 0.6, cz - 5.0], [cx + 3.6, Y + 1.8, cz - 4.6]], 1.05, 0.55, skin, hand);
  // 手首と腕は石の中
  limb([[cx, Y - 2.2, cz], [cx - 2.6, Y - 3.4, cz + 0.6], [cx - 5, Y - 5, cz + 1]], 2.6, 1.8, shadow, hand, 14);
  hand.push(at(ball(1, 28, 14), shadow, [cx, Y - 1.25, cz], [0, 0, 0], [3.9, 1.1, 3.9]));
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = 2.6 + (i % 5) * 0.34; rocks.push(at(rock(0.9 + (i % 3) * 0.35), rough, [cx + Math.cos(a) * q, Y - 3 - (i % 4) * 0.4, cz + Math.sin(a) * q], [i, i * 2, 0])); }
  rocks.push(at(block(6, 9, 6), '#b4aabc', [cx - 0.3, Y - 7.4, cz - 0.3], [0, 0.4, 0]));
  group.add(solid(hand, stoneMat()), solid(rocks, roughMat()));
  const H = sleeper();
  const F = new THREE.Group(); F.add(solid(H.face.concat(H.lids), polishMat()), solid(H.rocks.concat(H.folds), roughMat()));
  F.position.set(46.9, 7.3, 40.3); F.rotation.y = Math.PI / 4; F.scale.setScalar(1.08); group.add(F);
  group.add(solid([at(block(6.4, 10, 5.4), '#a89cb0', [46.3, -2.6, 40.3], [0, Math.PI / 4, 0])], stoneMat()));
}

function workshop(kit) {
  const { group, anim } = kit, parts = [], lamps = [], r = rng(9);
  // 奥の壁とアーチの窓
  for (let z = 24; z < 48; z += 4) {
    parts.push(at(block(1.2, 13, 1.5), '#c98a68', [43.6, 2.6, z]));
    parts.push(at(new THREE.TorusGeometry(1.28, 0.36, 6, 16, Math.PI), '#e0a880', [43.7, 7.6, z + 2], [0, Math.PI / 2, 0]));
    lamps.push(at(block(0.1, 2.8, 2.3), '#ffb868', [43.0, 6.2, z + 2]), at(new THREE.CircleGeometry(1.15, 16, 0, Math.PI), '#ffc880', [43.1, 7.6, z + 2], [0, Math.PI / 2, 0]));
    parts.push(at(block(0.14, 3.8, 0.14), '#6a3a2c', [43.3, 6.6, z + 2]), at(block(0.14, 0.14, 2.4), '#6a3a2c', [43.3, 6.4, z + 2]));
  }
  parts.push(at(block(1.6, 6, 26), '#a86c50', [42.9, 1, 36]), at(block(1.8, 0.4, 26), '#8a4c38', [43.2, 10, 36]));
  // 道具の台。槌とのみ、昼の弁当
  const desk = (x, y, z) => { parts.push(at(block(2.4, 0.18, 1.2), '#a8683c', [x, y + 0.9, z])); for (const [dx, dz] of [[-1, -0.45], [1, -0.45], [-1, 0.45], [1, 0.45]]) parts.push(at(block(0.14, 0.9, 0.14), '#7a4428', [x + dx, y + 0.45, z + dz]));
    for (let i = 0; i < 4; i++) parts.push(at(pole(0.05, 0.02, 0.7), '#8a8a98', [x - 0.8 + i * 0.2, y + 1.04, z], [Math.PI / 2, 0, i * 0.2]));
    parts.push(at(ball(0.26), '#d99a50', [x + 0.4, y + 1.14, z + 0.1], [0, 0, 0], [1.5, 0.8, 1]), at(block(0.34, 0.22, 0.34), '#ffd870', [x + 0.9, y + 1.1, z - 0.2], [0, 0.6, 0]), at(pole(0.14, 0.24, 0.6), '#c8603c', [x + 0.95, y + 1.3, z + 0.3])); };
  desk(52.5, 1.8, 28); desk(63.6, 1.8, 33);
  for (let i = 0; i < 34; i++) { const x = 46 + r() * 8, z = 25 + r() * 7; parts.push(at(rock(0.12 + r() * 0.3), '#ece0e4', [x, 2 + r() * 0.3, z], [r() * 3, r() * 3, 0])); }
  group.add(solid(parts), solid(lamps, lampMat(), false));
  // 粉ぼこりの光
  const N = 260, m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), glow('#ffd49a', 1.6), N), seed = Array.from({ length: N }, () => [46 + r() * 18, 2 + r() * 11, 27 + r() * 19, r() * TAU, 0.012 + r() * r() * 0.05]);
  m.frustumCulled = false; m.userData.fx = true; group.add(m);
  anim.push((t) => { seed.forEach(([x, y, z, p, s], i) => { O.position.set(x + Math.sin(t * 0.3 + p) * 0.7, y + Math.sin(t * 0.5 + p * 2) * 0.5, z + Math.cos(t * 0.24 + p) * 0.7); O.rotation.set(t + p, t, 0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; });
}

// 広場の像。工房で彫った眠る横顔の大きな像。石の塊から上半身と片手だけが出ている
// 石切り場の空。下は白く、上は濃い青
function sky(group) {
  const g = new THREE.SphereGeometry(75, 32, 48), P = g.attributes.position, col = new Float32Array(P.count * 3), lo = new THREE.Color('#e6f1ff'), hi = new THREE.Color('#3f86dc');
  for (let i = 0; i < P.count; i++) C.copy(lo).lerp(hi, clamp01((P.getY(i) / 75 + 0.34) / 0.34)).toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false }));
  m.userData.fx = true; m.visible = false; m.frustumCulled = false; group.add(m); S.sky = m;
}

function statue({ group, anim }) {
  const G = new THREE.Group(); G.position.set(82.6, 0, 44.6); G.rotation.y = Math.PI / 4 - 0.4; group.add(G);
  const H = sleeper(), head = new THREE.Group(), y0 = 7.9;
  const lids = solid(H.lids, polishMat()), eyes = solid(H.eyes, polishMat());
  eyes.position.y = 1.12; eyes.scale.y = 0.01; eyes.visible = false; eyes.castShadow = false;
  head.add(solid(H.face, polishMat()), solid(H.rocks.slice(0, 46).concat(H.folds), roughMat()), lids, eyes);
  head.position.y = y0; G.add(head);
  const bust = [], rough = [], deep = '#aca4c0';
  const prof = [[3.3, 0.6], [3.1, 1.8], [2.7, 2.8], [1.9, 3.5], [1.05, 4.0], [0.95, 4.8]].map(([a, b]) => new THREE.Vector2(a, b));
  bust.push(at(new THREE.LatheGeometry(prof, 32), '#f4e8ea', [-0.5, 0, 0], [0, 0, 0], [1, 1, 0.72]));
  // 布のひだ。深い影の線と、となりの明るい山
  for (let i = 0; i < 11; i++) {
    const a = -0.9 + i * 0.36, pt = (q, y, d) => [-0.5 + Math.cos(a + d) * q, y, Math.sin(a + d) * q * 0.72];
    limb([pt(1.08, 4.1, 0), pt(2.0, 3.4, 0.14), pt(2.76, 2.6, 0.08), pt(3.28, 1.0, 0.24)], 0.05, 0.1, deep, bust, 6);
    limb([pt(1.1, 4.1, 0.16), pt(2.02, 3.4, 0.31), pt(2.78, 2.6, 0.26), pt(3.26, 1.1, 0.42)], 0.1, 0.26, '#f8ece8', bust, 7);
  }
  // 胸もとへ上げた片手
  limb([[1.2, 1.6, 2.3], [2.5, 2.3, 2.3], [2.7, 3.3, 1.9]], 0.6, 0.38, '#fff0e8', bust);
  bust.push(at(ball(0.55, 18, 12), '#fff0e8', [2.7, 3.6, 1.8], [0, 0, -0.3], [0.75, 1.15, 0.9]));
  for (let i = 0; i < 4; i++) { const z = 1.4 + i * 0.3; limb([[2.75, 3.95, z], [2.6, 4.55 + (i === 1) * 0.15, z - 0.02], [2.05, 4.7 - i * 0.08, z - 0.1]], 0.16, 0.1, '#fff0e8', bust, 7); }
  limb([[2.8, 3.4, 2.2], [3.15, 3.9, 2.25], [3.0, 4.35, 2.1]], 0.19, 0.12, '#fff0e8', bust, 7);
  // 下は彫りかけの石のまま
  const rr = rng(91);
  for (let i = 0; i < 70; i++) { const a = rr() * TAU, q = 2.7 + rr() * 1.0, y = -0.2 + rr() * rr() * 2.2; rough.push(at(rock(0.55 + rr() * 0.75), i % 3 ? '#d4ccd8' : '#e8e0e4', [-0.5 + Math.cos(a) * q, y, Math.sin(a) * q * 0.8], [rr() * 3, rr() * 3, 0])); }
  for (let i = 0; i < 20; i++) rough.push(at(rock(0.6 + rr() * 0.8), '#c8c0d0', [-3.2 - rr() * 0.8, 1.5 + rr() * 3.5, (rr() - 0.5) * 3], [rr() * 3, rr(), 0]));
  rough.push(at(block(5.6, 7.4, 4.6), '#bcb4c6', [-0.6, -2.9, 0], [0, 0.18, 0]));
  G.add(solid(bust, stoneMat()), solid(rough, roughMat()));
  G.updateMatrixWorld(true);
  S.eyes = eyes; S.lids = lids;
  S.eye = head.localToWorld(new THREE.Vector3(1.25, 1.08, 1.75));
  S.face = head.localToWorld(new THREE.Vector3(0.3, 0.2, 0));
  S.yaw = G.rotation.y;
  // 灯り
  const lp = [], lg = [];
  for (const [lx, lz] of [[65.2, 45.4], [82.2, 56.4], [65.2, 57]]) { lp.push(at(pole(0.07, 0.12, 2.2), '#4a3858', [lx, 1.1, lz]), at(block(0.5, 0.08, 0.5), '#4a3858', [lx, 2.62, lz])); lg.push(at(block(0.34, 0.4, 0.34), '#ffc468', [lx, 2.36, lz])); }
  group.add(solid(lp), solid(lg, glow('#ffffff', 2.2), false));
  // 目の光。到着のあと、玉から像の目へ昇る
  const spark = new THREE.Mesh(ball(0.14), glow('#8fefff', 4)); spark.visible = false; spark.userData.fx = true; group.add(spark);
  const halo = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06), glow('#bff8ff', 2.0), 8); halo.visible = false; halo.frustumCulled = false; halo.userData.fx = true; group.add(halo);
  S.spark = spark; S.halo = halo;
}

// 丸い石だたみの広場。噴水と、像を見に来た人たちと、軒を寄せた家
function plaza({ group, anim }) {
  const cx = 73.5, cz = 51, R = 11;
  const tex = once('rings', () => canvasTex(1024, (g, s) => {
    const r = rng(19), m = s / 2;
    g.fillStyle = '#8c7660'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 22; k++) {
      const q0 = k * m / 22, q1 = q0 + m / 22, n = Math.max(1, Math.round((q0 + q1) * Math.PI / 34));
      for (let i = 0; i < n; i++) { const a = (i + (k % 2) * 0.5) / n * TAU, da = TAU / n - 3 / q1; g.fillStyle = `hsl(${32 + r() * 12},${24 + r() * 18}%,${(k === 8 || k === 19 ? 54 : 70) + r() * 13}%)`; g.beginPath(); g.arc(m, m, q1 - 2, a, a + da); g.arc(m, m, q0 + 2, a + da, a, true); g.fill(); }
    }
  }));
  const top = std({ map: tex, roughness: 0.65 }), side = std({ color: lin('#c8b094'), roughness: 0.8 });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 6, 64), [side, top, side]); disk.position.set(cx, 0.012 - 3, cz); disk.receiveShadow = true; group.add(disk);
  const p = [], lamps = [], r = rng(57);
  // まわりの段
  for (const [q, y] of [[R + 0.55, -0.18], [R + 1.1, -0.4]]) p.push(at(new THREE.CylinderGeometry(q, q, 0.3, 64), '#d8c0a0', [cx, y - 0.14, cz]));
  // 見上げる人たち。石工・かごを持つ人・町の人・子ども・犬
  const coats = ['#3c6c8c', '#a84c44', '#5c7c4c', '#7c5484', '#c88c3c', '#44505c', '#b86c5c'];
  const up = new THREE.Vector3(0, 1, 0);
  const figure = (kind, x, z, c) => {
    const q = [], k = kind === 'child' ? 0.68 : 1, skin = '#f0c4a4', hair = ['#5a3a2c', '#2c2430', '#8a5c38'][Math.floor(r() * 3)];
    // 2 点を結ぶ先細りの棒
    const rod = (a, b, r0, r1, color) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = pole(r1, r0, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize())); q.push(at(g, color, A.addScaledVector(d, 0.5).toArray())); };
    if (kind === 'dog') {
      const fur = '#b47c48';
      for (const [dx, dz] of [[-0.13, 0.25], [0.13, 0.25]]) rod([dx, 0, dz], [dx, 0.42, dz - 0.06], 0.05, 0.07, fur);
      for (const dx of [-0.17, 0.17]) q.push(at(ball(0.16, 8, 6), fur, [dx, 0.14, -0.22], [0, 0, 0], [0.8, 0.9, 1.3]));
      rod([0, 0.24, -0.2], [0, 0.6, 0.16], 0.2, 0.17, fur);
      q.push(at(ball(0.17, 10, 8), fur, [0, 0.78, 0.22]), at(ball(0.09, 8, 6), '#d8a878', [0, 0.76, 0.38], [-0.3, 0, 0], [1, 0.9, 1.5]), at(ball(0.035, 6, 5), '#2c2430', [0, 0.8, 0.52]));
      for (const dx of [-0.12, 0.12]) q.push(at(new THREE.ConeGeometry(0.07, 0.2, 5), '#7c5030', [dx, 0.94, 0.19], [-0.2, 0, -dx * 2]));
      rod([0, 0.18, -0.34], [0, 0.46, -0.66], 0.06, 0.02, fur);
    } else {
      const legs = '#4a3c48';
      for (const dx of [-0.14, 0.14]) { rod([dx * 1.2, 0, 0], [dx * 0.8, 0.66, 0], 0.08, 0.11, legs); q.push(at(block(0.17, 0.1, 0.3), '#3a2a2c', [dx * 1.2, 0.05, 0.06])); }
      rod([0, 0.6, 0], [0, 1.26, -0.02], 0.2, 0.27, c);
      q.push(at(ball(0.27, 10, 6), c, [0, 1.24, -0.02], [0, 0, 0], [1.1, 0.6, 0.85]), at(ball(0.2, 10, 8), skin, [0, 1.56, -0.02]), at(ball(0.215, 10, 6), hair, [0, 1.6, -0.09]));
      const arm = (s, elbow, hand) => { rod([s * 0.27, 1.22, 0], elbow, 0.085, 0.07, c); rod(elbow, hand, 0.07, 0.055, c); q.push(at(ball(0.07, 6, 5), skin, hand)); };
      if (kind === 'mason') {
        q.push(at(block(0.4, 0.62, 0.06), '#d8b888', [0, 0.82, 0.25]), at(block(0.22, 0.26, 0.05), '#d8b888', [0, 1.18, 0.25]), at(block(0.22, 0.14, 0.1), '#8a6a48', [0.1, 0.8, 0.3]));
        arm(-1, [-0.44, 0.96, 0.02], [-0.3, 0.72, 0.12]); arm(1, [0.46, 0.94, 0.04], [0.5, 0.66, 0.1]); rod([0.5, 0.72, 0.1], [0.52, 0.34, 0.14], 0.03, 0.03, '#7a4428'); q.push(at(block(0.18, 0.18, 0.3), '#a8683c', [0.52, 0.3, 0.14]));
      } else if (kind === 'basket') {
        q.push(at(new THREE.ConeGeometry(0.4, 0.72, 10), c, [0, 0.62, 0]), at(pole(0.24, 0.18, 0.24, 10), '#b8884c', [0.46, 0.78, 0.16]));
        for (const [bx, bz] of [[0.4, 0.12], [0.52, 0.18], [0.44, 0.24]]) q.push(at(ball(0.08, 6, 5), '#d99a50', [bx, 0.93, bz]));
        arm(-1, [-0.4, 0.98, 0.06], [-0.18, 0.96, 0.26]); arm(1, [0.46, 1.04, 0], [0.47, 1.0, 0.16]);
      } else if (kind === 'point' || kind === 'child') {
        arm(-1, [-0.4, 0.96, 0], [-0.42, 0.68, 0.04]); arm(1, [0.42, 1.4, 0.24], [0.48, 1.68, 0.46]);
      } else {
        arm(-1, [-0.38, 1.0, -0.1], [-0.12, 0.84, -0.26]); arm(1, [0.38, 1.0, -0.1], [0.12, 0.84, -0.26]);
      }
    }
    const yaw = Math.atan2(82.6 - x, 44.6 - z) + (r() - 0.5) * 0.4, h = k * (1.0 + r() * 0.14);
    for (const g of q) { g.scale(h, h, h); g.rotateY(yaw); g.translate(x, 0, z); p.push(g); }
  };
  [['mason', 65.0, 47.4], ['basket', 64.7, 48.4], ['child', 65.6, 48.2], ['point', 66.2, 45.0], ['coat', 67.0, 44.4], ['dog', 67.0, 45.4],
   ['point', 65.2, 56.2], ['mason', 66.0, 57.0], ['child', 66.3, 56.0], ['dog', 65.4, 54.9],
   ['coat', 76.4, 43.8], ['mason', 77.3, 43.3], ['child', 77.4, 44.4], ['basket', 78.4, 43.0],
   ['basket', 81.8, 54.6], ['point', 82.3, 53.5], ['child', 81.2, 53.8], ['coat', 70.6, 59.4], ['point', 71.6, 59.2], ['dog', 72.6, 59.0]]
    .forEach(([kind, x, z], i) => figure(kind, x, z, coats[i % coats.length]));
  // 噴水（通り道の丸い台と同じ場所）
  p.push(at(new THREE.TorusGeometry(1.34, 0.2, 8, 32), '#e8d8c8', [79, 0.5, 48], [Math.PI / 2, 0, 0]), at(pole(1.45, 1.5, 0.45, 32), '#d4c0ac', [79, 0.22, 48]), at(pole(0.18, 0.3, 1.2, 12), '#f0e4d8', [79, 1.0, 48]), at(pole(0.6, 0.25, 0.22, 20), '#f0e4d8', [79, 1.65, 48]));
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.24, 32), std({ color: lin('#58b8c4'), roughness: 0.1, metalness: 0.3 })); water.rotation.x = -Math.PI / 2; water.position.set(79, 0.47, 48); group.add(water);
  const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07), glow('#d0f4ff', 1.2), 36); drops.frustumCulled = false; group.add(drops);
  anim.push((t) => { for (let i = 0; i < 36; i++) { const a = i / 36 * TAU * 5, u = (t * 0.8 + i * 0.137) % 1; O.position.set(79 + Math.cos(a) * u * 1.05, 1.8 + u * 0.9 - u * u * 2.2, 48 + Math.sin(a) * u * 1.05); O.rotation.set(t, i, 0); O.scale.setScalar(1); O.updateMatrix(); drops.setMatrixAt(i, O.matrix); } drops.instanceMatrix.needsUpdate = true; });
  // 家が広場を囲む。手前（カメラ側）と像のまわりは空ける
  for (let ring = 0; ring < 3; ring++) for (let a = 1.35; a < 6.0; a += 0.22 - ring * 0.01) {
    const q = R + 3.2 + ring * 3 + r() * 0.8, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
    if (Math.hypot(x - 82.6, z - 44.6) < 6.5 || (x + z > cx + cz + 1) || S.cap(x, z, 1.4).near < 4.5) continue;
    house(p, lamps, x, -0.5, z, Math.atan2(cx - x, cz - z) + (r() - 0.5) * 0.3, 1.1 + r() * 1.8 + ring * 0.6, 1.8 + r() * 0.8, 1.6 + r() * 0.8, r, true);
  }
  group.add(solid(p), solid(lamps, lampMat(), false));
}

// 道ばたのもの。猫、とかげ、紙の舟
function eggs({ group, anim }) {
  const cat = (x, y, z, c) => {
    const p = [at(ball(0.42), c, [0, 0.26, 0], [0, 0, 0], [1.35, 0.7, 1]), at(ball(0.24), c, [0.46, 0.34, 0.18]), at(new THREE.ConeGeometry(0.08, 0.17, 4), c, [0.4, 0.58, 0.15]), at(new THREE.ConeGeometry(0.08, 0.17, 4), c, [0.56, 0.57, 0.24]), at(new THREE.TorusGeometry(0.42, 0.08, 6, 14, 3.4), c, [-0.06, 0.12, 0.12], [-Math.PI / 2, 0, 0.3]), at(block(0.1, 0.02, 0.02), '#3a2830', [0.56, 0.36, 0.41])];
    const m = solid(p); m.position.set(x, y, z); group.add(m); anim.push((t) => m.scale.y = 1 + Math.sin(t * 1.7) * 0.05); return m;
  };
  group.add(solid([at(block(1.7, 1.4, 1.4), '#f6eae6', [8.6, 14.6, -1.3], [0, 0.3, 0])], stoneMat()));
  cat(8.6, 15.3, -1.3, '#e8a060');
  cat(69.6, 3.2, 38.4, '#54404c');
  const lizard = solid([at(ball(0.12), '#4aa868', [0, 0, 0], [0, 0, 0], [2.6, 0.7, 1]), at(ball(0.1), '#4aa868', [0.34, 0.02, 0]), at(new THREE.ConeGeometry(0.07, 0.55, 5), '#3a8a58', [-0.52, 0, 0], [0, 0, Math.PI / 2])]);
  group.add(lizard); anim.push((t) => { const k = Math.floor(t / 3.1) % 2, u = smooth(0, 0.18, (t / 3.1) % 1); lizard.position.set(14.2 + (k ? 1 - u : u) * 1.8, 11.08, 15.6); lizard.rotation.y = k ? Math.PI : 0; });
  const boat = solid([at(new THREE.ConeGeometry(0.42, 0.5, 4), '#fffaf0', [0, 0.15, 0], [Math.PI, Math.PI / 4, 0], [1.4, 1, 0.6]), at(new THREE.ConeGeometry(0.24, 0.55, 4), '#ffb0a8', [0, 0.6, 0], [0, 0.6, 0], [1, 1, 0.2])]);
  group.add(boat); const path = new THREE.CatmullRomCurve3([[51, 5.1, 12.4], [55, 4.85, 13], [57.8, 4.6, 15.8], [58.6, 4.45, 19], [58.6, 4.25, 22], [58.5, 4.1, 24.2]].map((v) => new THREE.Vector3(...v)));
  anim.push((t) => { const u = (t * 0.045) % 1; path.getPoint(u, boat.position); boat.position.y += Math.sin(t * 3) * 0.04; const d = path.getTangent(u); boat.rotation.set(Math.sin(t * 2) * 0.1, Math.atan2(-d.z, d.x), 0); });
}

// 足場の板・水の溝を支える組み木
function supports({ group, lv }) {
  const p = [];
  for (let i = 0; i <= 4; i++) { const x = 61.3 + i * 2; for (const z of [40, 43]) p.push(at(block(0.18, 7, 0.18), '#8a5434', [x, -0.6, z])); p.push(at(block(0.14, 0.14, 3.2), '#a86c40', [x, 2.7, 41.5])); if (i < 4) for (const z of [40, 43]) p.push(at(block(2.6, 0.12, 0.12), '#a86c40', [x + 1, 1.7, z], [0, 0, i % 2 ? 0.7 : -0.7])); }
  const gutter = lv.sheets.find((s) => s.skin === 'gutter');
  if (gutter) for (let i = 1; i < 9; i++) { const q = gutter.at(i / 9, 0.5); p.push(at(block(2.6, 0.3, 0.8), '#c8a89c', [q[0], q[1] - 0.5, q[2]], [0, i > 4 ? Math.PI / 2 : 0, 0]), at(block(0.5, q[1] + 1, 0.5), '#b0948c', [q[0], (q[1] - 2) / 2, q[2]])); }
  group.add(solid(p));
}

export default {
  ground: -6, thick: 0.3, trim: null,
  skirt: (w) => (w.a[1] < 0.5 ? 0.8 : 30),
  dust: [0.25, 0.09, '#ffe4d8'],
  floor: Object.fromEntries(Object.keys(FLOOR).map((k) => [k, ['#ffffff', k === 'main' || k === 'parlor' ? '#fefaf9' : '#f7efee']])),
  mat(name) { const k = name === 'palm' ? 'straw' : name === 'gutter' ? 'leaf' : name === 'planks' ? 'table' : FLOOR[name] ? name : 'main'; return once('floor-' + k, () => std({ ...FLOOR[k](), vertexColors: true })); },
  side(name) { const k = SIDE[name] ? name : 'main', [base, vein, ang] = SIDE[k]; return once('side-' + k, () => std({ map: marble('s' + k, base, vein, ang, 1.2), roughness: 0.65, side: THREE.DoubleSide })); },
  rail: { color: '#d9a060', roughness: 0.4, metalness: 0.3 },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#5566a8'); q.addColorStop(0.42, '#c9a0c4'); q.addColorStop(0.62, '#ffc0b0'); q.addColorStop(1, '#ffe8c8'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  rails(list) {
    const g = new THREE.Group(), v = (a) => new THREE.Vector3(...a), M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    const near = (q) => q.c[1] < 0.9 && q.c[2] > 45 && q.c[0] > 65, rest = list.filter((q) => !near(q));
    const mat = once('rail', () => std({ color: '#d9a060', roughness: 0.4, metalness: 0.3 }));
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), mat, rest.length), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 14), mat, rest.length);
    rest.forEach((q, i) => {
      M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(q.e[1]), v(q.w).multiplyScalar(q.e[2])).setPosition(v(q.c)); im.setMatrixAt(i, M);
      O.position.set(...q.c).addScaledVector(v(q.v), q.e[1]); O.quaternion.setFromUnitVectors(up, v(q.u)); O.scale.set(1, q.e[0] * 2, 1); O.updateMatrix(); cap.setMatrixAt(i, O.matrix);
    });
    const posts = [];
    for (const q of list.filter(near)) { const n = Math.max(1, Math.round(q.e[0] * 2 / 1.1)); for (let k = 0; k <= n; k++) { const t = (k / n * 2 - 1) * q.e[0], x = q.c[0] + q.u[0] * t, z = q.c[2] + q.u[2] * t; posts.push(at(pole(0.1, 0.14, 0.42, 8), '#ecdcc4', [x, 0.21, z]), at(ball(0.13, 8, 6), '#ecdcc4', [x, 0.46, z])); } }
    im.castShadow = im.receiveShadow = cap.castShadow = true; g.add(im, cap); if (posts.length) g.add(solid(posts));
    return g;
  },
  check(c, i, { anim }) {
    const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: '#888' });
    for (const [x, z] of [[c.x + 0.2, c.z + 0.2], [c.x + c.w - 0.2, c.z + 0.2], [c.x + 0.2, c.z + c.d - 0.2]]) {
      g.add(solid([at(pole(0.06, 0.1, 0.55), '#8a5434', [x, c.h + 0.28, z]), at(block(0.26, 0.06, 0.26), '#c89048', [x, c.h + 0.58, z])]));
      const b = new THREE.Mesh(ball(0.12, 10, 8), lamp); b.position.set(x, c.h + 0.72, z); g.add(b);
    }
    anim.push((t, w) => { if (w.checkIndex >= i) lamp.color.setRGB(3.2, 1.9, 0.6); else lamp.color.setScalar(0.5 + 0.2 * Math.sin(t * 3)); });
    return g;
  },
  mover(m, { anim }) {
    const g = new THREE.Group();
    if (m.skin === 'sled') {
      const p = [at(block(1.92, 0.16, 1.92), '#b87840', [0, -0.09, 0])];
      for (let i = -3; i <= 3; i++) p.push(at(block(0.04, 0.012, 1.9), '#6a3c20', [i * 0.27, -0.002, 0]));
      for (const z of [-0.9, 0.9]) p.push(at(block(2.7, 0.2, 0.2), '#7a4424', [0.1, -0.34, z]), at(new THREE.TorusGeometry(0.34, 0.1, 6, 10, Math.PI / 2), '#7a4424', [1.42, -0.04, z], [0, 0, -Math.PI / 2]));
      g.add(solid(p));
      const logs = [-0.8, 0.1, 1.0].map((x) => { const o = solid([at(pole(0.17, 0.17, 2.6, 10), '#a8683c', [0, 0, 0], [Math.PI / 2, 0, 0]), at(block(0.06, 0.36, 2.62), '#e8c090')]); g.add(o); return [o, x]; });
      // そりの上の大きな石は、玉の後ろに載せる
      g.add(solid([at(block(1.5, 1.3, 0.75), '#fff0ea', [-0.1, 0.62, -1.3], [0, 0.08, 0]), at(rock(0.4), '#f4e4e4', [0.6, 0.3, -1.3])], stoneMat()));
      const rope = new THREE.Mesh(pole(0.05, 0.05, 1, 6), std({ color: '#e8cc90', roughness: 0.9 })); const A = new THREE.Vector3(m.a[0] - 1.4, m.a[1] + 0.5, m.a[2] - 1.5), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
      const R = new THREE.Group(); R.add(rope, solid([at(pole(0.14, 0.18, 1.4), '#8a5030', [A.x, A.y - 0.5, A.z]), at(pole(0.24, 0.24, 0.2), '#c89048', [A.x, A.y + 0.1, A.z])]));
      anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const [o, x] of logs) { o.position.set(x, -0.62, 0); o.rotation.z = -m.px * 4; } B.set(m.px - 1, m.py - 0.2, m.pz - 1.0); d.subVectors(B, A); const L = d.length(); rope.position.copy(A).addScaledVector(d, 0.5); rope.quaternion.setFromUnitVectors(up, d.normalize()); rope.scale.set(1, L, 1); });
      const all = new THREE.Group(); all.add(g, R); return all;
    }
    if (m.skin === 'ship') {
      const sh = new THREE.Shape(); sh.moveTo(-2.4, 1.3); sh.lineTo(1.6, 1.3); sh.quadraticCurveTo(3, 0.8, 3.4, 0); sh.quadraticCurveTo(3, -0.8, 1.6, -1.3); sh.lineTo(-2.4, -1.3); sh.quadraticCurveTo(-3, 0, -2.4, 1.3);
      const hull = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 2 });
      const p = [at(hull, '#8a4a34', [0, -1.95, 0], [-Math.PI / 2, 0, 0]), at(new THREE.ShapeGeometry(sh), '#d9a468', [0, -0.215, 0], [-Math.PI / 2, 0, 0]), at(block(5.2, 0.16, 0.14), '#f4e0c0', [-0.3, -0.5, 1.56]), at(block(5.2, 0.16, 0.14), '#3a8c94', [-0.3, -0.9, 1.56])];
      p.push(at(block(1.94, 0.22, 1.94), '#c88a4c', [0, -0.12, 0]));
      for (let i = -3; i <= 3; i++) p.push(at(block(1.9, 0.012, 0.04), '#6a3c20', [0, -0.004, i * 0.27]));
      p.push(at(pole(0.09, 0.12, 5, 8), '#7a4428', [0.2, 2.2, -1.15]), at(pole(0.06, 0.06, 3, 6), '#7a4428', [0.2, 4.2, -1.15], [0, 0, Math.PI / 2]), at(pole(0.3, 0.3, 0.5), '#9a5c38', [-1.8, 0.0, 0]), at(pole(0.26, 0.26, 0.44), '#9a5c38', [-1.8, 0.0, -0.7]));
      p.push(at(block(1, 0.7, 0.8), '#fff0ea', [2.0, 0.14, -0.5], [0, 0.4, 0]), at(ball(0.3), '#e8c8a0', [2.1, -0.1, 0.55], [0, 0, 0], [1, 0.6, 1]));
      g.add(solid(p));
      const sail = new THREE.PlaneGeometry(2.8, 2.9, 10, 10), sp = sail.attributes.position;
      for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / 1.4, y = sp.getY(i) / 1.45; sp.setZ(i, -(1 - x * x) * (1 - y * y * 0.6) * 0.6); }
      sail.computeVertexNormals();
      const st = once('sail', () => canvasTex(256, (c, s) => { c.fillStyle = '#fff4e4'; c.fillRect(0, 0, s, s); c.fillStyle = '#e8806c'; c.fillRect(0, s * 0.36, s, s * 0.14); c.fillStyle = '#3a8c94'; c.fillRect(0, s * 0.55, s, s * 0.04); c.strokeStyle = 'rgba(120,90,60,.35)'; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * s / 6, 0); c.lineTo(i * s / 6, s); c.stroke(); } }));
      const sm = new THREE.Mesh(sail, std({ map: st, side: THREE.DoubleSide, roughness: 0.9, emissive: lin('#ffb890'), emissiveIntensity: 0.12 })); sm.position.set(0.2, 2.7, -1.05); sm.castShadow = true; g.add(sm);
      anim.push((t) => { g.position.set(m.px, m.py, m.pz); sm.scale.z = 1 + Math.sin(t * 2.2) * 0.18; });
      return g;
    }
    if (m.skin === 'winch') {
      const p = [at(block(1.94, 0.3, 1.94), '#f0e4e4', [0, -0.16, 0])];
      for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) p.push(at(pole(0.07, 0.07, 0.2), '#c89048', [x, -0.02, z]));
      g.add(solid(p, stoneMat()));
      const [x, y, z] = m.a, top = y + 4.2;
      const f = [at(block(0.26, top + 1, 0.26), '#8a5030', [x - 1.35, (top - 1) / 2, z - 0.6]), at(block(0.26, top + 1, 0.26), '#8a5030', [x - 1.35, (top - 1) / 2, z + 1.0]), at(block(2.0, 0.22, 0.22), '#a86c40', [x - 0.55, top, z - 0.6]), at(block(2.0, 0.22, 0.22), '#a86c40', [x - 0.55, top, z + 1.0]), at(pole(0.1, 0.1, 1.9), '#c89048', [x, top, z + 0.2], [Math.PI / 2, 0, 0])];
      const frame = solid(f);
      const wheel = solid([at(new THREE.TorusGeometry(0.75, 0.08, 6, 24), '#a86c40'), at(block(1.5, 0.08, 0.08), '#a86c40'), at(block(0.08, 1.5, 0.08), '#a86c40')]); wheel.position.set(x - 1.6, top, z + 0.2); wheel.rotation.y = Math.PI / 2;
      const rope = new THREE.Mesh(pole(0.045, 0.045, 1, 6), std({ color: '#e8cc90' }));
      anim.push(() => { g.position.set(m.px, m.py, m.pz); wheel.rotation.z = m.py * 2.4; const L = Math.max(0.1, top - m.py - 1.8); rope.position.set(m.px - 0.95, m.py + 1.8 + L / 2 - 1.2, m.pz + 0.2); rope.scale.y = L + 1.2; });
      const all = new THREE.Group(); all.add(g, frame, wheel, rope); return all;
    }
    if (m.skin === 'barrel') {
      const o = solid([at(pole(0.36, 0.36, 0.8, 14), '#a8683c', [0, 0, 0], [0, 0, Math.PI / 2]), at(pole(0.43, 0.43, 0.14, 14), '#8a5030', [0, 0, 0], [0, 0, Math.PI / 2]), ...[-0.3, 0.3].map((x) => at(new THREE.TorusGeometry(0.39, 0.045, 5, 18), '#4a4458', [x, 0, 0], [0, Math.PI / 2, 0])), at(block(0.82, 0.06, 0.06), '#e8c090', [0, 0.36, 0]), at(block(0.82, 0.06, 0.06), '#e8c090', [0, -0.36, 0])]);
      g.add(o); anim.push(() => { g.position.set(m.px, m.py + 0.43, m.pz); o.rotation.x = m.pz / 0.43; }); return g;
    }
    if (m.skin === 'chip') {
      const o = solid([at(rock(m.r), '#f6e8e6', [0, 0.2, 0], [0.4, 0.8, 0]), at(rock(m.r * 0.5), '#e0ccd4', [0.25, 0.08, 0.15])], stoneMat()); g.add(o); g.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - (m.hit || -9); o.scale.setScalar(a < 0.5 ? 1 + Math.sin(a * 30) * 0.14 * (1 - a * 2) : 1); }); return g;
    }
    if (m.skin === 'plinth') return new THREE.Group();
    if (m.skin === 'mallet') {
      // 足もとの丸い打ち台と、後ろからふる大きな木槌
      const pad = solid([at(pole(m.r, m.r, 0.06, 28), '#c89048', [0, 0.02, 0]), at(new THREE.TorusGeometry(m.r * 0.72, 0.05, 6, 28), '#6a3c20', [0, 0.06, 0], [Math.PI / 2, 0, 0])]);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(m.r * 0.95, 0.05, 6, 36), glow('#ffd070', 2.6)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.07; ring.userData.fx = true;
      const arm = new THREE.Group();
      arm.add(solid([at(pole(0.14, 0.14, 2.2, 8), '#a8683c', [0, 1.1, 0]), at(pole(0.6, 0.6, 1.5, 16), '#c8884c', [0, 2.3, 0], [Math.PI / 2, 0, 0]), at(pole(0.63, 0.63, 0.14, 16), '#5a3424', [0, 2.3, 0.55], [Math.PI / 2, 0, 0]), at(pole(0.63, 0.63, 0.14, 16), '#5a3424', [0, 2.3, -0.55], [Math.PI / 2, 0, 0])]));
      arm.position.set(0, 0.5, -2.2);
      g.add(pad, ring, arm, solid([at(block(0.2, 1, 0.2), '#6a3c20', [-0.4, 0.2, -2.2]), at(block(0.2, 1, 0.2), '#6a3c20', [0.4, 0.2, -2.2]), at(pole(0.1, 0.1, 1.1), '#4a4458', [0, 0.5, -2.2], [0, 0, Math.PI / 2])]));
      g.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - (m.hit ?? -9); arm.rotation.x = a < 0.35 ? -0.9 + smooth(0, 0.3, a) * 2.0 : a < 1.2 ? 1.1 - (a - 0.35) * 2.3 : -0.85 + Math.sin(t * 2) * 0.05; ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06); });
      return g;
    }
    return null;
  },
  goal(G, { anim }) {
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const gold = glow('#ffe0a0', 2.2);
    for (const q of [1.15, 0.7]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(q, 0.05, 6, 48), gold); ring.rotation.x = Math.PI / 2; ring.position.set(cx, G.h + 0.04, cz); ring.userData.fx = true; g.add(ring); }
    const stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11), gold, 14); stars.frustumCulled = false; stars.userData.fx = true; g.add(stars);
    anim.push((t) => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.7; O.position.set(cx + Math.cos(a) * 1.15, G.h + 0.4 + 0.3 * Math.sin(t * 2 + i), cz + Math.sin(a) * 1.15); O.rotation.set(0, t * 2 + i, 0); O.scale.setScalar(1); O.updateMatrix(); stars.setMatrixAt(i, O.matrix); } stars.instanceMatrix.needsUpdate = true; });
    return g;
  },
  build(kit) {
    S = { done: null };
    const tops = terrain(kit);
    scenery(kit, tops);
    sea(kit);
    hero(kit);
    workshop(kit);
    statue(kit);
    sky(kit.group);
    plaza(kit);
    eggs(kit);
    supports(kit);
  },
  mood(t, w, env) {
    if (!S) return;
    const b = w.ball, { sun, haze, camera, bloom, scene } = env;
    // 夜明け → 朝 → 昼 → 午後の工房 → 夕方
    const zone = b.z > 44.5 ? 4 : b.z >= 22 ? 3 : b.x >= 45 ? 2 : b.x > 17 ? 1 : 0;
    const A = [['#9cc6f4', '#fffaf2', 3.3, 0.16], ['#b4d4f6', '#fffaf0', 3.2, 0.18], ['#c8e0ee', '#fff4e4', 3.0, 0.24], ['#d89c78', '#ffb468', 2.5, 0.42], ['#c8a074', '#ffc462', 2.7, 0.42]][zone];
    const k = 1 - Math.exp(-(env.dt || 0.016) * 1.4);
    S.haze ||= new THREE.Color(A[0]); S.sun ||= new THREE.Color(A[1]); S.si ??= A[2]; S.bl ??= A[3];
    S.haze.lerp(C.set(A[0]), k); S.sun.lerp(C.set(A[1]), k); S.si += (A[2] - S.si) * k; S.bl += (A[3] - S.bl) * k;
    haze.color.copy(S.haze); haze.near = 16; haze.far = 62; sun.color.copy(S.sun); sun.intensity = S.si; bloom.strength = S.bl;
    if (scene.backgroundIntensity !== undefined) scene.backgroundIntensity = zone === 4 ? 0.8 : 1;
    // 工房では低い位置から手と横顔を見上げる。広場では像まで引く
    const hk = smooth(31, 37, b.z) * (1 - smooth(60, 68, b.x)) * (b.z < 45 ? 1 : 0), ek = smooth(68, 75, b.x) * smooth(48, 51, b.z);
    S.hk = (S.hk ?? hk) + (hk - (S.hk ?? hk)) * k; S.ek = (S.ek ?? ek) + (ek - (S.ek ?? ek)) * k;
    const sk = zone === 0 ? 1 - smooth(2.5, 9, b.x) : 0;
    S.sk = (S.sk ?? sk) + (sk - (S.sk ?? sk)) * k;
    const h = S.hk, e = S.ek, q = S.sk, mul = 1 - 0.1 * h - 0.2 * e + 0.5 * q, d = camera.position.length() / (S.mul || 1); S.mul = mul;
    camera.position.set(1, 0.98 - 0.56 * h - 0.45 * e - 0.4 * q, 1).setLength(d * mul);
    const look = L3.set(-6 * q + (52.5 - b.x) * 0.55 * h + (79 - b.x) * 0.6 * e, (7.4 - b.y) * 0.6 * h + (5.5 - b.y) * 0.75 * e + 3.6 * q, (40.5 - b.z) * 0.55 * h + (49 - b.z) * 0.6 * e - 4 * q);
    camera.lookAt(look);
    const fov = 30 + 4 * h; if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // 山の朝は澄んだ青空
    S.sky.visible = zone < 2 && !w.done; S.sky.position.copy(b);
    // 到着。玉の光が像の目へ
    if (w.done && S.eye) {
      S.done ??= t;
      const u = smooth(0.3, 3, t - S.done), s = S.spark; s.visible = true;
      s.position.set(b.x, b.y, b.z).lerp(S.eye, u); s.position.y += Math.sin(u * Math.PI) * 2.5; s.scale.setScalar(1 + (1 - u) * 0.6);
      S.halo.visible = u > 0.98;
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t, R = 0.5 + ((t * 0.5 + i / 8) % 1) * 1.6; O.position.set(S.eye.x + Math.cos(a) * R * 0.7, S.eye.y + Math.sin(a) * R, S.eye.z - Math.cos(a) * R * 0.7); O.rotation.set(t, i, 0); O.scale.setScalar(Math.max(0, 1.8 - R)); O.updateMatrix(); S.halo.setMatrixAt(i, O.matrix); }
      S.halo.instanceMatrix.needsUpdate = true;
      const open = smooth(2.9, 3.9, t - S.done);
      S.eyes.visible = open > 0; S.eyes.scale.y = Math.max(0.01, open); S.lids.visible = open < 0.2;
      const k2 = smooth(0.2, 2.6, t - S.done), T = V3.copy(S.face).sub(b), P = W3.set(0.74, -0.14, 0.82).setLength(27).add(T);
      camera.position.lerp(P, k2);
      camera.lookAt(look.lerp(T, k2));
      haze.near = 16 + 16 * k2; haze.far = 62 + 20 * k2;
    } else if (S.done != null) { S.done = null; S.spark.visible = S.halo.visible = S.eyes.visible = false; S.lids.visible = true; }
  },
};
