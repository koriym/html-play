// 「砂の下の川」の見た目。夜明けの雪山、光の柱の地下水路、昼の土の町、夕方から星の庭。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const P = window.KatamukiKanato;
const TAU = Math.PI * 2, mats = {};
const std = (key, o) => (mats[key] ||= phys(o));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const C = (c) => new THREE.Color(c);

const speckle = (g, s, r, base, dots, n, big = 3) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.25 + r() * 0.45; const w = 1 + r() * big; g.fillRect(r() * s, r() * s, w, w * (0.5 + r())); }
  g.globalAlpha = 1;
};
const wrap = (g, s, fn) => { for (const x of [-s, 0, s]) for (const y of [-s, 0, s]) { g.save(); g.translate(x, y); fn(); g.restore(); } };
const tex = {};
const T = (name) => (tex[name] ||= PAINT[name]());
const PAINT = {
  // 雪。青い影の風紋
  snow: () => canvasTex(512, (g, s) => {
    const r = rng(3); speckle(g, s, r, '#eef4ff', ['#ffffff', '#c6d6f4'], 2600);
    g.strokeStyle = 'rgba(130,160,215,.34)'; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, w = 30 + r() * 90; wrap(g, s, () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 18, x + w, y + 6); g.stroke(); }); }
  }),
  // 掘った土。鶴嘴の跡と、水で濡れた筋
  earth: () => canvasTex(512, (g, s) => {
    const r = rng(5); speckle(g, s, r, '#a8754f', ['#d5a376', '#6f4a33', '#c08b60'], 5200, 4);
    g.lineCap = 'round';
    for (let i = 0; i < 150; i++) { const x = r() * s, y = r() * s; wrap(g, s, () => { g.strokeStyle = 'rgba(70,40,24,.45)'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 14, 0.4, 2.2); g.stroke(); g.strokeStyle = 'rgba(255,214,170,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y + 4, 14, 0.5, 2); g.stroke(); }); }
  }),
  // 藁まじりの塗り土
  clay: () => canvasTex(512, (g, s) => {
    const r = rng(7); speckle(g, s, r, '#e6b489', ['#f8d3a6', '#c48a62'], 3400);
    for (let i = 0; i < 900; i++) { const x = r() * s, y = r() * s, a = r() * 3, l = 5 + r() * 14; g.strokeStyle = r() < 0.6 ? 'rgba(255,236,170,.75)' : 'rgba(140,90,50,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }),
  // 地層の断面
  strata: () => canvasTex(1024, (g, s) => {
    const r = rng(9), cols = ['#c99162', '#b87c52', '#d8a873', '#a26845', '#c58a5c', '#8e5a3f', '#b47650', '#d0996a'];
    cols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); const y = i * s / 8; g.moveTo(0, y); for (let x = 0; x <= s; x += 64) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + i) * 12); g.lineTo(s, s); g.lineTo(0, s); g.fill(); });
    for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,226,190,.55)' : 'rgba(70,40,28,.45)'; g.beginPath(); g.ellipse(r() * s, r() * s, 3 + r() * 9, 2 + r() * 5, r(), 0, TAU); g.fill(); }
  }),
  sand: () => canvasTex(512, (g, s) => {
    const r = rng(13); speckle(g, s, r, '#dfaa74', ['#f4cf98', '#b98256'], 3000);
    g.lineWidth = 9; for (let i = 0; i < 16; i++) { const y = i * 32; g.strokeStyle = i % 2 ? 'rgba(255,224,170,.4)' : 'rgba(150,92,60,.28)'; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 3 + i * 0.6) * 9); g.stroke(); }
  }),
  // 青いタイル。星と十字
  tile: () => canvasTex(512, (g, s) => {
    g.fillStyle = '#f0e2c4'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 128 + 64, y = j * 128 + 64; g.fillStyle = (i + j) % 2 ? '#1d8fa6' : '#24529a';
      g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * TAU / 16, q = k % 2 ? 42 : 60; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill();
      g.fillStyle = '#e9b84c'; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill();
      g.fillStyle = '#37b7b0'; g.fillRect(x + 54, y + 54, 20, 20);
    }
  }),
  // 絨毯の柄の花壇
  carpet: () => canvasTex(1024, (g, s) => {
    const r = rng(17); g.fillStyle = '#8e2436'; g.fillRect(0, 0, s, s);
    const band = (m, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(m, m, s - 2 * m, s - 2 * m); };
    band(14, 28, '#1f4d6a'); band(44, 16, '#e8c27a'); band(72, 26, '#2f7a54'); band(96, 10, '#f4e3bd');
    const flower = (x, y, q, c, c2) => { g.fillStyle = c; for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.beginPath(); g.ellipse(x + Math.cos(a) * q * 0.6, y + Math.sin(a) * q * 0.6, q * 0.45, q * 0.26, a, 0, TAU); g.fill(); } g.fillStyle = c2; g.beginPath(); g.arc(x, y, q * 0.34, 0, TAU); g.fill(); };
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const x = 160 + i * 117, y = 160 + j * 117; flower(x, y, (i + j) % 2 ? 40 : 28, ['#f08a8a', '#f4d37a', '#7fc3c0', '#fbeee0'][(i * 3 + j) % 4], '#c8324c'); g.fillStyle = '#3f8a5a'; for (const [a, b] of [[56, 0], [0, 56]]) { g.beginPath(); g.ellipse(x + a, y + b, 18, 9, a ? 0.7 : -0.7, 0, TAU); g.fill(); } }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.12)' : 'rgba(30,0,10,.16)'; g.fillRect(r() * s, r() * s, 2, 5); }
  }),
  ripple: () => canvasTex(512, (g, s) => {
    const r = rng(19); g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 120; i++) { const x = r() * s, y = r() * s, w = 14 + r() * 50; g.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.55})`; g.lineWidth = 1 + r() * 3; wrap(g, s, () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + 9, x + w, y); g.stroke(); }); }
  }),
  beam: () => canvasTex(128, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,.15)'); q.addColorStop(0.5, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }),
  spot: () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, '#fff'); q.addColorStop(0.35, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }),
};
const repeat = (name, x, y) => { const t = T(name).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

const M = {
  snow: () => std('snow', { map: T('snow'), bumpMap: T('snow'), bumpScale: 3, roughness: 0.8, sheen: 1, sheenColor: lin('#bcd4ff'), vertexColors: true, side: THREE.DoubleSide }),
  earth: () => std('earth', { map: T('earth'), bumpMap: T('earth'), bumpScale: 5, roughness: 0.6, clearcoat: 0.45, clearcoatRoughness: 0.35, vertexColors: true, side: THREE.DoubleSide }),
  roof: () => std('roof', { map: T('clay'), bumpMap: T('clay'), bumpScale: 3, roughness: 0.82, vertexColors: true, side: THREE.DoubleSide }),
  ice: () => std('icef', { map: repeat('snow', 1, 1), color: '#8fdcf2', roughness: 0.06, clearcoat: 1, metalness: 0.15, emissive: lin('#0e5c86'), emissiveIntensity: 0.3, vertexColors: true }),
  clay: () => std('clay', { map: T('clay'), bumpMap: T('clay'), bumpScale: 2.5, roughness: 0.85, color: '#f3d0ae', side: THREE.DoubleSide }),
  clay2: () => std('clay2', { map: T('clay'), roughness: 0.9, color: '#c99372', side: THREE.DoubleSide }),
  tile: () => std('tile', { map: T('tile'), roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide }),
  strata: () => std('strata', { map: repeat('strata', 5, 1), bumpMap: repeat('strata', 5, 1), bumpScale: 4, roughness: 0.92, side: THREE.DoubleSide }),
};

const put = (g, p, rot, s) => {
  const o = new THREE.Object3D(); o.position.set(...p); if (rot) o.rotation.set(...rot); if (s) o.scale.set(...s); o.updateMatrix(); return g.applyMatrix4(o.matrix);
};
const paint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n;
};
const vmat = () => std('vcol', { vertexColors: true, roughness: 0.65 });
const joined = (list, m = vmat()) => shade(new THREE.Mesh(mergeGeometries(list), m));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const orb = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
const dome = (r, a = 12, b = 5) => new THREE.SphereGeometry(r, a, b, 0, TAU, 0, Math.PI / 2);
const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
const ring = (r, t, a = 5, b = 24) => new THREE.TorusGeometry(r, t, a, b);
const inst = (geo, mat, spots, cast = true) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3] || 0, 0); const k = s[4] || [1, 1, 1]; o.scale.set(...k); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (s[5]) m.setColorAt(i, c.set(s[5]));
  });
  m.castShadow = cast; m.receiveShadow = true; return m;
};
const fx = (o) => { o.userData.fx = true; return o; };
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
const lit = (color, k) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(color), emissiveIntensity: k });
// 地下で日が落ちても灯る明かり、夜だけの明かり
const NIGHT = [];
const nightLit = (color, k) => { const m = lit(color, 0); m.color.set('#b07a4a'); NIGHT.push([m, k]); return m; };

const rowAt = (rows, z) => {
  for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1]; if ((z - a[2]) * (z - b[2]) <= 0) { const t = (z - a[2]) / (b[2] - a[2] || 1); return a.map((v, k) => v + (b[k] - v) * t); } }
  return rows[rows.length - 1];
};
// 帯の上に浮く薄い水の筋
const stream = (rows, z0, z1, w, lift) => {
  const n = 90, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, [x, y] = rowAt(rows, z); pos.push(x - w, y + lift, z, x + w, y + lift, z); uv.push(0, z / 3, w * 2 / 3, z / 3); if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const water = (g, geo, anim, speed, color = '#2aa9c2', op = 0.55) => {
  const map = repeat('ripple', 1, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.03, metalness: 0.35, transparent: true, opacity: op, depthWrite: false, clearcoat: 1, emissive: lin('#9fe8ff'), emissiveMap: map, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  m.receiveShadow = true; fx(m); g.add(m); anim.push((t) => { map.offset.set(Math.sin(t * 0.4) * 0.1, -t * speed); });
  return m;
};

const FLAKES = {};
// 角を丸めた岩。頂点を共有させて面の境目を消す
const roundRock = () => {
  const geo = new THREE.IcosahedronGeometry(1.1, 1), p = geo.attributes.position, v = new THREE.Vector3(), a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 3.1 + v.y * 1.7) * Math.sin(v.z * 2.6 + v.x) * 0.16); p.setXYZ(i, v.x, v.y * 0.85, v.z); v.normalize(); a.set([v.x, v.y, v.z], i * 3); }
  geo.setAttribute('normal', new THREE.BufferAttribute(a, 3)); return geo;
};
// ---- 雪山と立て坑の口 ----
function snowfield(g, anim, r) {
  const banks = [], rocks = [], shrubs = [];
  for (let z = 27; z <= 49; z += 0.75) {
    const [x, y] = rowAt(P.snow, clamp(z, 29, 45));
    for (const s of [-1, 1]) {
      if (z < 30.5) continue;
      const near = s > 0;
      const q = 0.6 + r() * 0.8; if (r() < 0.85) banks.push([x + s * (2.3 + r() * 0.7), y - 0.3 - (near ? 0.3 : 0), z + r() * 0.5, r() * 6, [q * 1.3, q * (near ? 0.4 : 0.75), q]]);
      for (let k = 0; k < 2; k++) rocks.push([x + s * (2.4 + k * 1.5 + r()), y - 1.5 - k * 2.3 - r(), z + r() - 0.5, r() * 6, [1.3 + r() * 0.6, 1.2 + r() * 0.8, 1.3 + r() * 0.5], k === 0 ? '#c4bcd6' : r() < 0.4 ? '#9a8a9e' : '#85788e']);
      if (r() < 0.22) shrubs.push([x + s * (2.5 + r()), y - 0.1, z, r() * 6]);
    }
  }
  g.add(inst(orb(0.7, 10, 6), std('drift', { color: '#f2f6ff', roughness: 0.85, sheen: 1, sheenColor: lin('#b8ccff') }), banks, false));
  g.add(inst(roundRock(), std('rock', { color: '#ffffff', roughness: 0.95 }), rocks, false));
  g.add(inst(mergeGeometries([0, 1, 2, 3, 4].map((i) => put(cone(0.05, 0.6, 5), [Math.sin(i * 2) * 0.12, 0.25, Math.cos(i * 2) * 0.12], [Math.cos(i * 2) * 0.5, 0, -Math.sin(i * 2) * 0.5]))), std('shrub', { color: '#5a4238', roughness: 1 }), shrubs));
  // 雪どけの細い流れ
  water(g, stream(P.snow, 29.2, 45, 0.28, 0.035), anim, 0.5, '#7ac8ff', 0.5);
  // 峰。下は岩、上は雪
  const peak = (x, z, rad, h, seed) => {
    const geo = new THREE.ConeGeometry(rad, h, 26, 9), p = geo.attributes.position, q = rng(seed), memo = {}, col = [];
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), j = memo[k] || (memo[k] = 0.88 + q() * 0.24), y = p.getY(i);
      p.setXYZ(i, p.getX(i) * j, y + (j - 1) * 2, p.getZ(i) * j);
      const c = y + (j - 1) * 9 > h * 0.17 ? C('#e8eeff') : C('#5c5470').lerp(C('#8d6f7e'), q() * 0.5); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, std('peak', { vertexColors: true, roughness: 0.9, color: '#d4ccf0', emissive: '#7a86b8', emissiveIntensity: 0, fog: false })); m.position.set(x, -3 + h / 2, z); m.receiveShadow = true; g.add(m);
  };
  peak(5, 53, 11, 19, 1); peak(-9, 47, 9, 14, 2); peak(18, 60, 8, 13, 3); peak(-52, -40, 26, 30, 4); peak(-30, -66, 22, 24, 5); peak(-70, -8, 24, 26, 6); peak(2, -76, 20, 19, 7);
  // 舞う雪
  const n = 420, pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [10 + r() * 22, r() * 10, 27 + r() * 24, r()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flakes = FLAKES.o = fx(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.13, map: T('spot'), transparent: true, opacity: 0.85, depthWrite: false }))); flakes.frustumCulled = false; g.add(flakes);
  anim.push((t) => { seed.forEach(([x, y, z, k], i) => { pos[i * 3] = x + Math.sin(t * 0.7 + k * 9) * 0.5; pos[i * 3 + 1] = 5 + ((y - t * (0.5 + k * 0.5)) % 10 + 10) % 10; pos[i * 3 + 2] = z; }); geo.attributes.position.needsUpdate = true; });
}

// ---- 地下。断面の壁、縦穴、光の柱 ----
const SHAFTS = [24.6, 20.8, 17, 13.2];
const BEAMS = [];
function underground(g, anim, r) {
  // 西の断面。上は砂漠の地面
  const face = shade(new THREE.Mesh(box(0.6, 7.4, 34), M.strata())); face.position.set(16.4, 0.3, 11); g.add(face);
  const cap = shade(new THREE.Mesh(box(3.4, 0.35, 34), std('captop', { map: repeat('sand', 1, 8), roughness: 1 }))); cap.position.set(14.9, 4.15, 11); g.add(cap);
  const foot = shade(new THREE.Mesh(box(6.6, 3, 39), M.clay2())); foot.position.set(20, -2.5 - 0.02, 9.5); g.add(foot);
  // 壁のくぼみと灯り皿、道具
  const niche = [], lamp = [], flame = [], stones = [];
  for (let z = -1; z <= 27; z += 3.8) {
    niche.push(put(new THREE.CircleGeometry(0.42, 12, 0, Math.PI), [16.72, 1.35, z], [0, Math.PI / 2, 0]), put(new THREE.PlaneGeometry(0.84, 0.55), [16.72, 1.08, z], [0, Math.PI / 2, 0]));
    lamp.push(put(pole(0.15, 0.08, 0.1), [16.83, 0.86, z])); flame.push(put(orb(0.07, 8, 6), [16.83, 1.02, z], null, [1, 1.9, 1]));
  }
  g.add(joined(niche.map((x) => paint(x, '#3d2318')))); g.add(joined(lamp.map((x) => paint(x, '#c8783a')))); g.add(fx(new THREE.Mesh(mergeGeometries(flame), lit('#ffa63a', 5))));
  // 道の両わきの丸い石
  for (let z = -3; z < 27; z += 0.55) { const [x, y, , hw] = rowAt(P.tunnel, z); for (const s of [-1, 1]) { if (s < 0 && r() < 0.3) continue; stones.push([x + s * (hw + 0.18), y + (s > 0 ? 0.08 : 0.2), z + r() * 0.3, r() * 6, [1, 0.7 + r() * 0.6, 1], ['#b98a68', '#98705a', '#c79a74'][Math.floor(r() * 3)]]); } }
  g.add(inst(new THREE.IcosahedronGeometry(0.27, 0), std('cobble', { roughness: 0.8 }), stones, false));
  water(g, stream(P.tunnel, -3, 27, 0.75, 0.04), anim, 0.45);
  // 縦穴の口と光の柱
  SHAFTS.forEach((z, i) => {
    const [x, y] = rowAt(P.tunnel, z), top = 5.4;
    const lumps = [];
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; lumps.push([x + Math.cos(a) * 1.05, top + r() * 0.12, z + Math.sin(a) * 1.05, -a, [1, 0.8 + r() * 0.4, 1]]); }
    g.add(inst(new THREE.IcosahedronGeometry(0.25, 0), M.clay2(), lumps, false));
    const tube = shade(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1, 22, 1, true, Math.PI * 0.95, Math.PI * 0.95), M.strata())); tube.position.set(x, top - 0.55, z); g.add(tube);
    // 穴から断面の壁へ渡した梁
    const beam = shade(new THREE.Mesh(box(x - 1.05 - 16.6, 0.16, 0.2), std('beamwood', { color: '#6a4228', roughness: 0.8 }))); beam.position.set((x - 1.05 + 16.6) / 2, top - 0.1, z); g.add(beam);
    const H = top - y;
    const col = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.1, H, 24, 1, true), glow('#ffd9a0', { opacity: 0.24, map: T('beam'), fog: false }))); col.position.set(x, y + H / 2, z); g.add(col);
    const core = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, H, 16, 1, true), glow('#fff2d0', { opacity: 0.22, map: T('beam'), fog: false }))); core.position.copy(col.position); g.add(core);
    const pool = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), glow('#ffdfa8', { map: T('spot'), opacity: 0.85 }))); pool.rotation.x = -Math.PI / 2; pool.position.set(x, y + 0.07, z); g.add(pool);
    const mote = new Float32Array(40 * 3), seed = Array.from({ length: 40 }, () => [r() * TAU, Math.sqrt(r()) * 0.7, r()]);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mote, 3));
    const dust = fx(new THREE.Points(mg, new THREE.PointsMaterial({ color: '#ffe8b8', size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); g.add(dust);
    anim.push((t) => { seed.forEach(([a, q, k], n) => { mote.set([x + Math.cos(a + t * 0.2) * q, y + ((k * H - t * 0.18) % H + H) % H, z + Math.sin(a + t * 0.2) * q], n * 3); }); mg.attributes.position.needsUpdate = true; pool.material.opacity = 0.75 + Math.sin(t * 2 + i) * 0.1; });
    BEAMS.push([col, core]);
    // 地上の穴。掘った土の輪
    g.add(joined([paint(put(ring(0.8, 0.36, 6, 16), [13.9, 4.35, z], [Math.PI / 2, 0, 0], [1, 1, 0.7]), '#e7bb86'), paint(put(new THREE.CircleGeometry(0.55, 20), [13.9, 4.45, z], [-Math.PI / 2, 0, 0]), '#2c1a14')]));
  });
  // 目の無い白い魚
  const fish = [];
  for (let i = 0; i < 5; i++) {
    const f = joined([paint(put(orb(0.11, 10, 8), [0, 0, 0], null, [0.6, 0.45, 1.9]), '#fbf0ee'), paint(put(cone(0.09, 0.2, 4), [0, 0, -0.27], [Math.PI / 2, 0, 0], [0.3, 1, 1]), '#f4cfd0')]); f.castShadow = false; g.add(f);
    fish.push([f, 14 + i * 2.4 + r(), r() * TAU]);
  }
  anim.push((t, w) => { for (const [f, z, k] of fish) { const zz = z + Math.sin(t * 0.5 + k) * 1.6, [x, y] = rowAt(P.tunnel, zz), flee = Math.hypot(w.ball.x - x, w.ball.z - zz) < 2.2 ? 0.7 : 0; f.position.set(x + Math.sin(t * 1.1 + k) * 0.35 - flee, y + 0.11, zz); f.rotation.y = Math.cos(t * 0.5 + k) > 0 ? 0 : Math.PI; } });
  // 地下の水車の石臼まわり。軸と粉の袋
  const sacks = [[17.4, -0.3, 11.8], [17.5, -0.3, 10.9], [17.3, 0.1, 11.3]].map(([x, y, z]) => paint(put(orb(0.45), [x, y, z], null, [0.85, 0.95, 0.85]), '#dcc9a0'));
  g.add(joined(sacks));
}

// ---- 水時計の部屋 ----
function clockroom(g, anim, r) {
  const wall = shade(new THREE.Mesh(box(0.25, 2.4, 7), std('tilewall', { map: repeat('tile', 3, 1), roughness: 0.15, clearcoat: 1 }))); wall.position.set(16.85, 0.4, 3.6); g.add(wall);
  const basin = joined([paint(put(new THREE.CylinderGeometry(1.2, 0.95, 0.8, 32, 1, true), [0, 0, 0]), '#c9793f'), paint(put(ring(1.2, 0.1, 8, 40), [0, 0.4, 0], [Math.PI / 2, 0, 0]), '#e9b45a'), paint(put(new THREE.CircleGeometry(0.95, 32), [0, -0.38, 0], [-Math.PI / 2, 0, 0]), '#145a78')], std('copperv', { vertexColors: true, metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide }));
  const BX = 17.7, BZ = 3.3; basin.position.set(BX, -0.2, BZ); g.add(basin);
  water(g, put(new THREE.CircleGeometry(1.12, 40), [BX, 0.1, BZ], [-Math.PI / 2, 0, 0]), anim, 0.05, '#2b9ab8', 0.6);
  // 穴のあいた銅の椀。沈みきると門が開く
  const bowl = joined([paint(new THREE.SphereGeometry(0.5, 28, 10, 0, TAU, Math.PI * 0.55, Math.PI * 0.45), '#ffb45c'), paint(put(ring(0.49, 0.045, 8, 36), [0, -0.08, 0], [Math.PI / 2, 0, 0]), '#ffd98a'), paint(put(ring(0.1, 0.035, 8, 20), [0, -0.47, 0], [Math.PI / 2, 0, 0]), '#5a2a12')], mats.copperv);
  g.add(bowl);
  anim.push((t, w) => { const f = w.st?.fill || 0; bowl.position.set(BX, 0.54 - f * 0.55 + Math.sin(t * 2.3) * 0.02 * (1 - f), BZ); bowl.rotation.z = f * 0.12; });
  // 水番のおじいさん。こっくり舟をこぐ
  const man = new THREE.Group();
  man.add(joined([
    paint(put(orb(0.55), [0, 0.2, 0], null, [1.1, 0.55, 1.1]), '#3a5a8a'), paint(put(pole(0.26, 0.45, 0.8, 14), [0, 0.7, 0]), '#e9dcc0'), paint(put(ring(0.36, 0.06), [0, 0.55, 0], [Math.PI / 2, 0, 0]), '#b8442e'),
    ...[-1, 1].map((s) => paint(put(pole(0.09, 0.12, 0.55), [s * 0.3, 0.72, 0.18], [-0.9, 0, -s * 0.25]), '#e9dcc0')),
  ]));
  const head = new THREE.Group(); head.add(joined([paint(orb(0.24, 16, 12), '#d9a47c'), paint(put(cone(0.19, 0.42, 14), [0, -0.19, 0.14], [Math.PI + 0.35, 0, 0]), '#f4f0e8'), paint(put(orb(0.27, 16, 10), [0, 0.15, -0.02], null, [1, 0.6, 1]), '#f6efe0'), paint(put(ring(0.22, 0.07), [0, 0.13, 0], [Math.PI / 2, 0, 0]), '#2f7d8c'),
    ...[-1, 1].map((s) => paint(put(box(0.08, 0.018, 0.02), [s * 0.09, 0.02, 0.225]), '#4a3020'))]));
  head.position.set(0, 1.32, 0); man.add(head); man.position.set(17.6, -0.55, 5.2); man.rotation.y = 0.9; g.add(man);
  anim.push((t, w) => { const awake = (w.st?.fill || 0) >= 1; head.rotation.x = awake ? -0.08 : 0.22 + Math.sin(t * 1.3) * 0.1; });
  // 小石をためる壺。刻が 1 つ進むたびに小石が 1 つ
  const jar = joined([paint(new THREE.LatheGeometry([[0.01, 0], [0.26, 0.05], [0.34, 0.26], [0.24, 0.46], [0.2, 0.5], [0.24, 0.55]].map(([x, y]) => new THREE.Vector2(x, y)), 18), '#2f86a0')], std('jarv', { vertexColors: true, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide })); jar.position.set(17.7, -0.6, 1.8); g.add(jar);
  const peb = []; for (let i = 0; i < 16; i++) peb.push([17.35 + r() * 0.9, -0.55, 2.2 + r() * 0.5, r() * 6, [1, 0.7, 1.2], '#e8ddc8']);
  g.add(inst(orb(0.07, 8, 6), std('peb', { roughness: 0.4 }), peb));
}

// ---- 風の塔 ----
function tower(g, anim, r) {
  // 吹き上げの筋
  const lines = [];
  for (let i = 0; i < 26; i++) {
    const m = fx(new THREE.Mesh(new THREE.TorusGeometry(0.5 + r() * 1.1, 0.018, 5, 30, Math.PI * (0.5 + r() * 0.7)), glow('#d8fbff', { opacity: 0.6 }))); m.rotation.x = Math.PI / 2; g.add(m); lines.push([m, r() * 11, r() * TAU, 2 + r() * 2]);
  }
  anim.push((t) => { for (const [m, y, a, v] of lines) { const h = (y + t * v) % 11; m.position.set(20, -0.4 + h, -6); m.rotation.z = a + t * 2.2; m.material.opacity = 0.55 * Math.sin(h / 11 * Math.PI); } });
  // 塔の頭。四方に風の口。上を向いた羽根の屋根
  const head = [];
  for (const [x, z] of [[18, -8], [22, -8], [22, -4], [18, -4]]) head.push(paint(put(pole(0.3, 0.34, 2.6), [x, 11.4, z]), '#eac09a'), paint(put(dome(0.42), [x, 12.7, z]), '#f2d2ac'), paint(put(cone(0.08, 0.6), [x, 13.3, z]), '#b9793f'));
  for (let i = 0; i <= 4; i++) head.push(paint(put(box(0.16, 1.6, 0.2), [18 + i, 11.2, -8]), '#d8a880'), paint(put(box(0.2, 1.6, 0.16), [18, 11.2, -8 + i]), '#d8a880'));
  head.push(paint(put(box(4.5, 0.28, 0.45), [20, 12.15, -8]), '#f2d2ac'), paint(put(box(0.45, 0.28, 4.5), [18, 12.15, -6]), '#f2d2ac'));
  // 壁から突き出た足場の丸太
  for (let y = 1.6; y < 10; y += 2.1) for (let k = 0; k < 4; k++) head.push(paint(put(pole(0.07, 0.07, 0.7), [18.5 + k, y, -8.3], [Math.PI / 2, 0, 0]), '#7a4c2c'));
  g.add(joined(head));
  // 塔の布。風にはためく
  const cloth = []; for (const [x, c] of [[18.2, '#c8324c'], [21.8, '#1d8fa6']]) { const m = shade(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.2, 1, 8), phys({ color: c, side: THREE.DoubleSide, roughness: 0.7 }))); m.position.set(x, 11.2, -3.9); g.add(m); cloth.push(m); }
  anim.push((t) => cloth.forEach((m, i) => { const p = m.geometry.attributes.position; for (let v = 0; v < p.count; v++) p.setZ(v, Math.sin(t * 6 - p.getY(v) * 3 + i) * 0.16 * (1.1 - p.getY(v))); p.needsUpdate = true; }));
}

// ---- 氷の蔵 ----
function icehouse(g, anim, r) {
  // 切り取った土の丸屋根。奥の半分だけ
  const shell = (rad, m) => { const d = shade(new THREE.Mesh(new THREE.SphereGeometry(rad, 36, 14, Math.PI * 1.25, Math.PI, 0.12, Math.PI / 2 - 0.12), m)); d.position.set(13, 7.3, -6); d.scale.y = 0.82; g.add(d); return d; };
  const out = shell(7.1, M.clay()), inner = shell(6.85, std('icewall', { map: repeat('snow', 5, 3), color: '#5fb8e0', roughness: 0.15, emissive: lin('#0a4a78'), emissiveIntensity: 0.55, side: THREE.BackSide })); out.material = M.clay(); inner.castShadow = false;
  // 丸屋根の段
  for (let i = 1; i < 5; i++) { const a = 0.22 + i * 0.3, m = shade(new THREE.Mesh(new THREE.TorusGeometry(Math.sin(a) * 7.14, 0.1, 6, 40, Math.PI), M.clay2())); m.position.set(13, 7.3 + Math.cos(a) * 7.14 * 0.82, -6); m.rotation.set(Math.PI / 2, 0, Math.PI * 0.75); g.add(m); }
  const base = shade(new THREE.Mesh(box(10.4, 10.3, 8.4), M.clay2())); base.position.set(13, 2.1, -6.1); g.add(base);
  const blocks = [], straw = [], icicle = [];
  for (let i = 0; i < 46; i++) { const a = Math.PI * (0.55 + r() * 1.15) + 0.2, q = 5.6 + r() * 0.5, x = 13 + Math.cos(a) * q, z = -6 + Math.sin(a) * q; if (x > 17.6 || (x > 8 && x < 18 && z > -10 && z < -2 && Math.abs(x - 13) < 4.6 && Math.abs(z + 6) < 3.6)) continue; blocks.push([x, 7.85 + (i % 3) * 0.7, z, -a, [0.9 + r() * 0.5, 0.75, 0.9], ['#bfeeff', '#8fd4f4', '#e4fbff'][i % 3]]); }
  g.add(inst(box(1, 1, 1), std('iceb', { roughness: 0.04, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.82, emissive: lin('#1a6a9a'), emissiveIntensity: 0.35 }), blocks));
  for (let i = 0; i < 90; i++) straw.push([8 + r() * 10, 7.53, -9.9 + r() * 7.8, r() * 6, [1, 1, 1]]);
  g.add(inst(box(0.34, 0.02, 0.03), std('straw', { color: '#f0c868', roughness: 0.9 }), straw, false));
  for (let i = 0; i < 60; i++) { const a = Math.PI * (0.75 + r()), h = 0.3 + r() * 0.9, ph = 0.7 + r() * 0.35, q = Math.sin(ph) * 6.6; icicle.push(put(cone(0.09, h, 6), [13 + Math.cos(a) * q, 7.3 + Math.cos(ph) * 6.6 * 0.82 - h / 2, -6 + Math.sin(a) * q], [Math.PI, 0, 0])); }
  g.add(new THREE.Mesh(mergeGeometries(icicle), mats.iceb));
  // わざと違うもの。麦わら帽の雪だるま
  const man = joined([
    paint(put(orb(0.5, 18, 14), [0, 0.42, 0]), '#ffffff'), paint(put(orb(0.33, 16, 12), [0, 1.1, 0]), '#ffffff'),
    paint(put(cone(0.06, 0.34, 8), [0, 1.08, 0.4], [Math.PI / 2, 0, 0]), '#ff7a1a'), ...[-1, 1].map((s) => paint(put(orb(0.045), [s * 0.12, 1.2, 0.29]), '#1a1a22')),
    paint(put(pole(0.55, 0.55, 0.05, 24), [0, 1.36, 0]), '#e8bc54'), paint(put(dome(0.26), [0, 1.37, 0]), '#e8bc54'), paint(put(ring(0.26, 0.035), [0, 1.42, 0], [Math.PI / 2, 0, 0]), '#c8324c'),
    paint(put(ring(0.27, 0.08), [0, 0.86, 0], [Math.PI / 2, 0, 0]), '#2f7d8c'),
  ]);
  man.position.set(8.9, 7.5, -9.1); man.rotation.y = 0.8; g.add(man);
  anim.push((t, w) => { const near = Math.hypot(w.ball.x - 8.9, w.ball.z + 9.1) < 5; man.rotation.z = near ? Math.sin(t * 7) * 0.08 : 0; });
  const cold = fx(new THREE.Mesh(new THREE.PlaneGeometry(14, 12), glow('#3fb4ff', { map: T('spot'), opacity: 0.3 }))); cold.rotation.x = -Math.PI / 2; cold.position.set(13, 7.56, -6); g.add(cold);
}

// ---- 土の町 ----
function town(g, anim, r) {
  const bodies = [], domes = [], rims = [], wins = [], lamps = [], towers = [], doors = [];
  const house = (x, z, top, w, far) => {
    const H = top + 3, rot = far ? r() * 0.3 : 0;
    bodies.push([x, -3 + H / 2, z, rot, [w, H, w], ['#e8b48a', '#d9a07a', '#f0c69a', '#cf9474'][Math.floor(r() * 4)]]);
    rims.push([x, top, z, rot, [w * 1.06, 0.16, w * 1.06]]);
    if (r() < 0.75) domes.push([x, top, z, 0, [w * 0.42, w * (0.22 + r() * 0.18), w * 0.42], r() < 0.12 ? '#3fa0a8' : '#f2caa0']);
    for (const [a, dx, dz] of [[0, 0, 1], [Math.PI / 2, 1, 0]]) if (r() < 0.8) (r() < 0.55 ? wins : doors).push([x + dx * (w / 2 + 0.02), top - 0.9 - r() * Math.min(2, H - 2), z + dz * (w / 2 + 0.02), a, [1, 1, 1]]);
  };
  // 道を支える家並み
  for (let z = -1; z < 14; z += 1.9) { const [x, y] = rowAt(P.roof, z); house(x, z, y - 0.55, 2.8); }
  house(9.5, 15, 4.5, 2.6);
  for (let z = -1; z < 14; z += 2.7) { const [x, y] = rowAt(P.roof, z); house(x - 3.9 - r(), z, y - 1.6 - r() * 2.4, 2 + r() * 0.8); if (r() < 0.8) house(x + 3.6 + r() * 0.5, z + 1, 0.2 + r() * 2, 1.7 + r() * 0.6); }
  // 遠くの町。西と北へ画面の外まで
  for (let i = 0; i < 230; i++) {
    const x = -34 + r() * 48, z = -46 + r() * 58; if (x > 1 && z > -13) continue; if (x > 6 && z > -14) continue;
    house(x, z, -1.2 + r() ** 2 * 5, 1.8 + r() * 1.8, true);
  }
  for (const [x, z, h] of [[2.5, 1, 8.6], [-3, 9, 7], [3, -13, 10], [-9, -6, 8], [-14, 6, 9.5], [-6, -22, 11], [8, -20, 8.5], [-20, -12, 7.5]]) {
    towers.push(paint(put(box(1.3, h + 3, 1.3), [x, -3 + (h + 3) / 2, z]), '#e9bd95'), paint(put(box(1.55, 0.18, 1.55), [x, h, z]), '#f6dab6'), paint(put(box(1.55, 0.18, 1.55), [x, h - 1.9, z]), '#f6dab6'), paint(put(cone(0.9, 0.5, 4), [x, h + 0.34, z], [0, Math.PI / 4, 0]), '#d9a27a'));
    for (let k = -1; k <= 1; k++) towers.push(paint(put(box(0.16, 1.5, 0.06), [x + k * 0.36, h - 0.95, z + 0.66]), '#5a3428'), paint(put(box(0.06, 1.5, 0.16), [x + 0.66, h - 0.95, z + k * 0.36]), '#5a3428'));
    lamps.push([x + 0.7, h - 2.4, z + 0.7]);
  }
  g.add(inst(box(1, 1, 1), M.clay(), bodies)); g.add(inst(box(1, 1, 1), M.clay2(), rims)); g.add(inst(dome(1, 10, 5), std('domes', { map: T('clay'), roughness: 0.8 }), domes, false));
  g.add(joined(towers));
  const arch = () => mergeGeometries([put(new THREE.CircleGeometry(0.22, 10, 0, Math.PI), [0, 0.2, 0]), put(new THREE.PlaneGeometry(0.44, 0.4), [0, 0, 0])]);
  g.add(inst(arch(), std('door', { color: '#6a3a30', roughness: 0.9 }), doors, false));
  const winMat = std('win', { color: '#4a2c34', roughness: 0.4, emissive: lin('#ffb24a'), emissiveIntensity: 0 }); NIGHT.push([winMat, 2.6]);
  g.add(inst(arch(), winMat, wins, false));
  g.add(inst(orb(0.14, 8, 6), nightLit('#ffcf6a', 5), lamps.concat([[5.6, 1.9, 16], [13.4, 1.9, 16], [5.6, 1.9, 23], [13.4, 1.9, 23], [5.6, 1.9, 30], [13.4, 1.9, 30], [9.5, 1.9, 30.2]]), false));
  // 屋根の上の暮らし。布と壺と、干した果物
  const stuff = [];
  for (let i = 0; i < 26; i++) { const z = -1 + r() * 14, [x, y] = rowAt(P.roof, z), s = r() < 0.5 ? -1 : 1, X = x + s * (2.45 + r() * 0.4), Y = y - 0.55; if (r() < 0.5) stuff.push(paint(put(pole(0.1, 0.24, 0.5), [X, Y + 0.3, z]), ['#c8683c', '#2f86a0', '#e0a050'][i % 3])); else stuff.push(paint(put(box(0.75, 0.05, 0.55), [X, Y + 0.12, z], [0, r(), 0]), ['#c8324c', '#e8b84c', '#2f7a54', '#24529a'][i % 4])); }
  g.add(joined(stuff));
}

// ---- 四分割の庭 ----
function garden(g, anim, r) {
  const L = P.pool, x1 = L.x + L.w, z1 = L.z + L.d;
  const bed = std('bed', { map: T('carpet'), roughness: 0.92, sheen: 0.7, sheenColor: lin('#ffb0a0') });
  for (const [x, z, w, d] of [[-4, 16.4, 8.8, 6.2], [-4, 24, 8.8, 7], [14.2, 24, 1.8, 7], [14.2, 16.4, 1.8, 6.2], [5.5, 30.7, 8, 3.6]]) { const m = shade(new THREE.Mesh(box(w, 3.6, d), [M.clay(), M.clay(), bed, M.clay(), M.clay(), M.clay()])); m.position.set(x + w / 2, -0.5, z + d / 2); g.add(m); }
  // 池の底のタイルと、庭を分ける水路
  const floor = shade(new THREE.Mesh(box(L.w, 0.3, L.d), std('poolfloor', { map: repeat('tile', 2, 3.5), roughness: 0.2, clearcoat: 1 }))); floor.position.set(L.x + L.w / 2, -0.7, L.z + L.d / 2); g.add(floor);
  water(g, put(new THREE.PlaneGeometry(9, 1.3), [0.5, 1.32, 23.3], [-Math.PI / 2, 0, 0]), anim, 0.1);
  water(g, put(new THREE.PlaneGeometry(4.6, 1.3), [16.5, 1.32, 23.3], [-Math.PI / 2, 0, 0]), anim, 0.1);
  // ばら、柘榴、糸杉
  const roses = [], leaves = [], trunk = [], crown = [], fruit = [], cypress = [], stems = [];
  const bedAt = () => { const [x, z, w, d] = [[-4, 16.6, 8.6, 5.8], [-4, 24.2, 8.6, 6.6], [14.4, 24.2, 1.4, 6.6], [14.4, 16.6, 1.4, 5.8], [5.6, 31, 7.8, 3]][Math.floor(r() * 5)]; return [x + r() * w, z + r() * d]; };
  for (let i = 0; i < 190; i++) { const [x, z] = bedAt(); const c = ['#e8304f', '#ff7a9a', '#fff2e8', '#ffb03a'][Math.floor(r() * 4)]; for (let k = 0; k < 2; k++) roses.push([x + r() * 0.4 - 0.2, 1.52 + r() * 0.16, z + r() * 0.4 - 0.2, r() * 6, [1, 0.75, 1], c]); leaves.push([x, 1.4, z, r() * 6, [1.4, 0.7, 1.4]]); }
  g.add(inst(new THREE.IcosahedronGeometry(0.12, 0), std('rose', { roughness: 0.6, sheen: 0.5 }), roses, false));
  g.add(inst(new THREE.IcosahedronGeometry(0.2, 0), std('leaf', { color: '#2f7a48', roughness: 0.8, flatShading: true }), leaves, false));
  for (const [x, z] of [[3.6, 17.8], [3.8, 28.6], [15.6, 18], [1, 20.5], [1.2, 27], [17, 28.5]]) {
    trunk.push(paint(put(pole(0.1, 0.18, 1.3), [x, 1.9, z]), '#7a4a30'));
    for (let k = 0; k < 9; k++) { const a = r() * TAU, q = r() * 0.7; crown.push(paint(put(new THREE.IcosahedronGeometry(0.45 + r() * 0.2, 0), [x + Math.cos(a) * q, 2.7 + r() * 0.6, z + Math.sin(a) * q]), ['#3f8a4a', '#569c4e', '#2f7248'][k % 3])); }
    for (let k = 0; k < 11; k++) { const a = r() * TAU; fruit.push([x + Math.cos(a) * 0.95, 2.5 + r() * 0.8, z + Math.sin(a) * 0.95]); }
  }
  g.add(joined(trunk)); g.add(joined(crown));
  g.add(inst(mergeGeometries([orb(0.15, 7, 5), put(cone(0.06, 0.1, 5), [0, 0.17, 0])]), std('pome', { color: '#d5222f', roughness: 0.25, clearcoat: 1 }), fruit, false));
  for (let z = 16.8; z <= 34; z += 2.1) { const k = 0.45 + r() * 0.1; cypress.push([-3.6, 1.3 + 2.4 * k, z, 0, [k, k, k]]); }
  for (let x = -1.5; x <= 4; x += 2.1) cypress.push([x, 3.7, 16.2, 0, [1, 1 + r() * 0.25, 1]]);
  g.add(inst(put(orb(0.55, 10, 8), [0, 0, 0], null, [1, 4.6, 1]), std('cypress', { color: '#1f5a46', roughness: 0.9 }), cypress, false));
  // 四阿。柱と尖った丸屋根
  const kiosk = [];
  for (const [x, z] of [[-2, 25], [1, 25], [-2, 28], [1, 28]]) kiosk.push(paint(put(pole(0.13, 0.16, 2.6), [x, 2.6, z]), '#f4e6cc'));
  kiosk.push(paint(put(box(3.8, 0.3, 3.8), [-0.5, 4, 26.5]), '#e9c79c'), paint(put(new THREE.LatheGeometry([[1.7, 0], [1.75, 0.5], [1.35, 1.05], [0.6, 1.45], [0.16, 1.75], [0.02, 2.2]].map(([a, b]) => new THREE.Vector2(a, b)), 28), [-0.5, 4.15, 26.5]), '#2f9aa6'), paint(put(orb(0.14), [-0.5, 6.45, 26.5]), '#f0b840'), paint(put(box(3.2, 0.06, 3.2), [-0.5, 1.34, 26.5]), '#8e2436'));
  g.add(joined(kiosk));
  // 柘榴をはこぶ針ねずみ
  const hog = [paint(put(orb(0.3), [0, 0.22, 0], null, [1, 0.8, 1.25]), '#7a5a44'), paint(put(cone(0.13, 0.3, 10), [0, 0.18, 0.42], [Math.PI / 2, 0, 0]), '#e8c8a4'), paint(put(orb(0.045), [0, 0.18, 0.58]), '#1a1418'), paint(put(orb(0.16), [0, 0.55, -0.05]), '#d5222f')];
  for (let i = 0; i < 90; i++) { const a = r() * TAU, b = r() * 1.3, v = new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)); if (v.z > 0.55) continue; const s = cone(0.025, 0.2, 4); s.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); hog.push(paint(put(s, [v.x * 0.31, 0.24 + v.y * 0.25, v.z * 0.37]), i % 3 ? '#54382a' : '#c8a884')); }
  const h = joined(hog); g.add(h);
  anim.push((t) => { const a = t * 0.25; h.position.set(15.3 + Math.sin(a) * 0.3, 1.3, 26.5 + Math.cos(a) * 2); h.rotation.y = Math.sin(a) > 0 ? 0 : Math.PI; });
  // 夜に浮かぶ灯籠と花びら
  const float = [], mirror = glow('#ffb04a', { map: T('spot'), opacity: 0, fog: false, toneMapped: false });
  const shine = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 2.8).rotateX(-Math.PI / 2).translate(0, 0.03, 1.2), mirror, 16)), at = new THREE.Matrix4();
  shine.renderOrder = 2; shine.frustumCulled = false; g.add(shine);
  for (let i = 0; i < 16; i++) { const o = new THREE.Group(), base = joined([paint(pole(0.18, 0.12, 0.1, 8), '#d9486a')]), f = fx(new THREE.Mesh(orb(0.11, 8, 6), nightLit('#ffc25a', 6))); f.position.y = 0.14; o.add(base, f); g.add(o); float.push([o, L.x + 0.5 + r() * (L.w - 1), L.z + 2 + r() * (L.d - 2.5), r() * TAU]); }
  anim.push((t, w) => { for (const [o, x, z, k] of float) { const dx = x + Math.sin(t * 0.3 + k) * 0.3 - w.ball.x, dz = z + Math.cos(t * 0.23 + k) * 0.4 - w.ball.z, d = Math.hypot(dx, dz) || 1, push = Math.max(0, 1.6 - d); o.position.set(w.ball.x + dx * (1 + push / d), L.y + 0.05 + Math.sin(t * 2 + k) * 0.03, w.ball.z + dz * (1 + push / d)); o.visible = w.ball.z > 14 || w.t > 40; } float.forEach(([o], n) => shine.setMatrixAt(n, at.makeTranslation(o.position.x, o.position.y, o.position.z))); shine.instanceMatrix.needsUpdate = true; mirror.opacity = NIGHTK.v * 0.95; shine.visible = float[0][0].visible && NIGHTK.v > 0.01; });
}

// ---- 塊の足もとの砂の斜面 ----
// [x0, x1, z0, z1, 縁の高さ, 裾の幅]
const BANKS = [[16.8, 23.2, -9, 28, -0.95, 10], [13.4, 16.4, -5, 13, 3.7, 9], [8, 18, -10, -2.2, 2, 10], [-4, 5, 17, 33, -0.2, 9], [6, 13.4, 31, 34, -0.4, 8], [17, 23, 29, 42, -1.2, 10]];
function apron(g) {
  const nx = 42, nz = 52, x0 = -26, x1 = 40, z0 = -30, z1 = 56, pos = [], uv = [], idx = [], h = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
    let y = -3;
    for (const [a, b, c, d, top, w] of BANKS) {
      const q = Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d)) * (1 + Math.sin(x * 0.55 + z * 0.3) * 0.18);
      y = Math.max(y, -3 + (top + 3) * smooth(1 - q / w));
    }
    const rise = clamp(y + 3);
    // 池の底は砂に埋めない
    if (x > 5.2 && x < 13.8 && z > 15.6 && z < 30.3) y = Math.min(y, -0.9);
    y += Math.sin(x * 1.3 + Math.sin(z * 0.4) * 2) * 0.13 * rise;
    // 水路と水時計の側(壁の東)には砂を盛らない
    if (x > 16 && z > -13 && z < 29.5) y = Math.min(y, -1.05);
    h.push(y); pos.push(x, y - 0.02, z); uv.push((x + 130) / 260, (130 - z) / 260);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1;
    if (Math.max(h[a], h[a + 1], h[b], h[b + 1]) > -2.95) idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mats.desert); m.receiveShadow = true; g.add(m);
}

// ---- 砂漠と縦穴の列、空の星 ----
function desert(g, anim, r) {
  const sand = shade(new THREE.Mesh(new THREE.PlaneGeometry(260, 260), std('desert', { map: repeat('sand', 26, 26), bumpMap: repeat('sand', 26, 26), bumpScale: 4, roughness: 1, color: '#e2bc9c' }))); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -3, 0); sand.castShadow = false; g.add(sand);
  const dunes = [];
  for (let i = 0; i < 110; i++) { const a = r() * TAU, q = 34 + r() * 70; dunes.push([Math.cos(a) * q, -2.98, Math.sin(a) * q + 6, r() * 0.5 + 0.6, [5 + r() * 7, 2 + r() * 3.6, 3 + r() * 4]]); }
  const du = new THREE.PlaneGeometry(2, 2, 11, 8); du.rotateX(-Math.PI / 2);
  const dp = du.attributes.position;
  // 四角い板の角が出ないよう、足もとを丸くすぼめる
  for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), z = dp.getZ(i), ox = x * Math.sqrt(1 - z * z / 2), oz = z * Math.sqrt(1 - x * x / 2), side = clamp(1 - ox * ox), crest = 0.25 - ox * ox * 0.7, end = Math.sqrt(side), k = oz < crest ? smooth((oz + end) / (crest + end || 1)) : smooth(1 - (oz - crest) / 0.45); dp.setXYZ(i, ox, k * side, oz); }
  du.computeVertexNormals();
  const lee = []; // 風下の急な面を濃くして、砂山の稜線を立てる
  for (let i = 0; i < dp.count; i++) { const ox = dp.getX(i), c = dp.getZ(i) > 0.25 - ox * ox * 0.7 ? C('#d08a72') : C('#fff6e8').lerp(C('#ffffff'), clamp(dp.getY(i))); lee.push(c.r, c.g, c.b); }
  du.setAttribute('color', new THREE.Float32BufferAttribute(lee, 3));
  g.add(inst(du, std('dune', { map: T('sand'), roughness: 1, vertexColors: true }), dunes, false));
  // 山のふもとから町まで点々と続く縦穴
  const mounds = [], holes = [];
  const line = (a, b, n) => { for (let i = 0; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k + Math.sin(k * 9) * 1.2, z = a[1] + (b[1] - a[1]) * k + Math.cos(k * 7); mounds.push([x, -2.8, z, 0, [1.15, 0.8, 1.15]]); holes.push([x, -2.36, z]); } };
  line([-52, -36], [-12, -10], 15); line([-30, -60], [4, -24], 15); line([-62, -6], [-20, 2], 12);
  g.add(inst(put(ring(0.9, 0.5, 5, 12), [0, 0, 0], [Math.PI / 2, 0, 0]), std('mound', { color: '#f6d6a6', roughness: 1 }), mounds, false));
  g.add(inst(put(new THREE.CircleGeometry(0.65, 16), [0, 0, 0], [-Math.PI / 2, 0, 0]), std('hole', { color: '#241410', roughness: 1 }), holes, false));
  apron(g);
  nightSky(g, anim, r);
}

// 夜だけの空。地平の群青から天頂の紺へ、星と天の川
function nightSky(g, anim, r) {
  const CX = 9, CZ = 20, fade = [];
  const dome = new THREE.SphereGeometry(92, 24, 10, 0, TAU, 0, Math.PI * 0.56), dp = dome.attributes.position, col = [];
  for (let i = 0; i < dp.count; i++) { const k = clamp(dp.getY(i) / 45), c = C('#34479a').lerp(C('#0d1440'), smooth(k * 1.6)).lerp(C('#05071c'), smooth(k - 0.4)); col.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const sky = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
  const d = fx(new THREE.Mesh(dome, sky)); d.position.set(CX, -3, CZ); d.renderOrder = -3; g.add(d); fade.push([sky, 1, d]);
  const points = (list, color, size, op, order, atten = false) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    const m = new THREE.PointsMaterial({ color, size, sizeAttenuation: atten, map: T('spot'), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = fx(new THREE.Points(geo, m)); p.renderOrder = order; p.frustumCulled = false; g.add(p); fade.push([m, op, p]); return m;
  };
  const at = (a, el, q = 86) => [CX + Math.cos(a) * Math.cos(el) * q, -1 + Math.sin(el) * q, CZ + Math.sin(a) * Math.cos(el) * q];
  const faint = [], mid = [], bright = [], milk = [];
  for (let i = 0; i < 3400; i++) faint.push(...at(r() * TAU, r() ** 1.7 * 1.1));
  for (let i = 0; i < 700; i++) mid.push(...at(r() * TAU, r() ** 1.6));
  for (let i = 0; i < 110; i++) bright.push(...at(r() * TAU, 0.03 + r() ** 1.5 * 0.8));
  // 天の川。北の地平から斜めに立ち上がる
  for (let i = 0; i < 2600; i++) { const k = r(), w = (r() + r() + r() - 1.5) * 0.11; milk.push(...at(Math.PI * (1.28 + k * 0.45) + w, 0.02 + k * 0.62 - w, 84)); }
  points(faint.concat(milk), '#bfc4ff', 2.1, 0.75, -2); points(mid, '#fff4d8', 3.6, 1, -2);
  const big = points(bright, '#ffffff', 9, 1, -2);
  // 水面。暗い鏡にして、星と灯りの映りを置く
  const L = P.pool, glass = new THREE.MeshBasicMaterial({ color: '#0b1548', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const sheet = fx(new THREE.Mesh(new THREE.PlaneGeometry(L.w - 0.1, L.d - 0.1), glass)); sheet.rotation.x = -Math.PI / 2; sheet.position.set(L.x + L.w / 2, L.y + 0.045, L.z + L.d / 2); sheet.renderOrder = 1; g.add(sheet); fade.push([glass, 0.86, sheet]);
  const onWater = (n) => { const l = []; for (let i = 0; i < n; i++) l.push(L.x + 0.15 + r() * (L.w - 0.3), L.y + 0.07, L.z + 0.15 + r() * (L.d - 0.3)); return l; };
  points(onWater(460), '#e8ecff', 2.8, 0.95, 3);
  const glint = points(onWater(48), '#fff6dc', 8, 1, 3);
  // 星あかりの筋と、対岸の窓明かりが水に伸びる帯
  const bands = [[3.2, 13, L.x + 2.6, L.z + 6, '#6a5cc8', 0.4], ...[[6.2, '#ffb050'], [7.1, '#ffd890'], [8.9, '#ff9a48'], [11.3, '#ffc060'], [12.6, '#ff8a58']].map(([x, c]) => [0.3, 4.6, x, L.z + 2.2, c, 0.9])]
    .map(([w, len, x, z, color, k]) => paint(put(new THREE.PlaneGeometry(w, len), [x, L.y + 0.065, z], [-Math.PI / 2, 0, 0]), C(color).multiplyScalar(k)));
  const band = glow('#ffffff', { map: T('spot'), vertexColors: true, opacity: 0, fog: false, toneMapped: false }), streaks = fx(new THREE.Mesh(mergeGeometries(bands), band)); streaks.renderOrder = 2; g.add(streaks); fade.push([band, 1, streaks]);
  anim.push((t) => {
    for (const [m, op, o] of fade) { m.opacity = NIGHTK.v * op; o.visible = NIGHTK.v > 0.01; }
    big.size = 9 + Math.sin(t * 2.1); glint.opacity = NIGHTK.v * (0.6 + 0.4 * Math.sin(t * 3));
  });
}
const NIGHTK = { v: 0 };

// ---- 装置 ----
function bucket(m) {
  const o = new THREE.Group(), l = [];
  l.push(paint(put(box(1.9, 0.12, 1.9), [0, -0.06, 0]), '#8a5a32'), paint(put(ring(0.9, 0.05, 8, 36), [0, -0.01, 0], [Math.PI / 2, 0, 0]), '#e0a648'));
  for (const s of [-1, 1]) {
    l.push(paint(put(box(0.1, 0.1, 1.9), [s * 0.95, 0.46, 0]), '#e0a648'));
    for (let i = -3; i <= 3; i++) l.push(paint(put(box(0.09, 0.5, 0.2), [s * 0.95, 0.22, i * 0.27]), i % 2 ? '#9c6a3c' : '#b07c48'));
    for (const z of [-0.95, 0.95]) l.push(paint(put(pole(0.025, 0.025, 2.3, 6), [s * 0.48, 1.55, z / 2], [-z * 0.4, 0, s * 0.4]), '#d8c090'));
  }
  o.add(joined(l));
  const rope = shade(new THREE.Mesh(pole(0.035, 0.035, 1, 6), std('rope', { color: '#d8c090', roughness: 1 }))); o.add(rope);
  return { o, rope };
}
function windlass(g, anim, world) {
  const frame = [];
  for (const s of [-1, 1]) frame.push(paint(put(pole(0.12, 0.17, 5.2), [20 + s * 1.5, 9.4, 28], [0, 0, s * 0.06]), '#7a4a2a'), paint(put(pole(0.08, 0.08, 1.4), [20 + s * 1.3, 11.3, 28], [0, 0, s * 0.8]), '#7a4a2a'));
  frame.push(paint(put(box(3.4, 0.24, 0.24), [20, 12, 28]), '#8a5a32'));
  g.add(joined(frame));
  // 縦穴の石積み
  const stones = [];
  for (let y = -0.2; y < 7; y += 0.45) for (let k = 0; k < 17; k++) { const a = Math.PI * 0.72 + (k + (Math.round(y / 0.45) % 2) / 2) / 17 * Math.PI; if (y < 2.2 && a > Math.PI * 1.4) continue; stones.push([20 + Math.cos(a) * 1.55, y, 28 + Math.sin(a) * 1.45, -a, [0.34, 0.4, 0.5], ['#b98a68', '#a4765a', '#c99c78'][Math.floor((k * 7 + y * 13) % 3)]]); }
  g.add(inst(box(1, 1, 1), std('shaft', { map: T('earth'), roughness: 0.9 }), stones));
  const wheel = joined([paint(ring(0.55, 0.09, 8, 28), '#c88a3a'), ...[0, 1, 2].map((i) => paint(put(box(1.05, 0.07, 0.07), [0, 0, 0], [0, 0, i * Math.PI / 3]), '#a86a30'))]); wheel.position.set(20, 11.55, 28); g.add(wheel);
  const m = world.movers.find((o) => o.skin === 'bucket');
  anim.push(() => { wheel.rotation.z = m.y * 1.8; });
}

// ---- カメラ ----
const BASE = new THREE.Vector3(1, 0.98, 1).normalize();
const SHOTS = {
  snow: { dir: [0.95, 0.85, 1], len: 1.05, fov: 31, aim: [-0.6, 0, -1.6] },
  under: { dir: [0.5, 0.56, 1], len: 0.98, fov: 36, aim: [-0.8, 1.2, -3.4] },
  well: { dir: [1, 0.62, 0.1], len: 0.92, fov: 36, aim: [0, 1, -3] },
  clock: { dir: [0.85, 0.72, 0.8], len: 0.82, fov: 31, aim: [-1.2, 0.4, -0.8] },
  sky: { dir: [0.9, 0.5, 0.75], len: 1.3, fov: 42, aim: [-2.2, -1.6, -1] },
  ice: { dir: [0.8, 0.9, 1], len: 1.0, fov: 31, aim: [-0.6, 0.5, -0.8] },
  roof: { dir: [1, 0.85, 0.85], len: 1.25, fov: 32, aim: [-1, -0.5, 2] },
  pool: { dir: [0.85, 0.85, 1], len: 1.3, fov: 33, aim: [-1.2, 0, -0.5] },
  end: { dir: [0.05, 0.14, 1], len: 0.92, fov: 48, aim: [-2, 3, -7.5] }, endTall: { dir: [0.02, 0.2, 1], len: 0.74, fov: 50, aim: [0, 4.8, -7] },
};
const eye = new THREE.Vector3(), dir = new THREE.Vector3(), aim = new THREE.Vector3(), tmp = new THREE.Vector3(), mine = new THREE.Vector3(1e9, 0, 0);
let far = 25, last = -1, ks = {};
const shotOf = (w, tall) => {
  const b = w.ball;
  if (w.done) return tall ? 'endTall' : 'end';
  if (b.x > 17 && b.z < -3.5) return b.y > 2.6 ? 'sky' : 'under';
  if (b.z > 29.2 && b.y > 5) return 'snow';
  if (b.x > 16 && b.z > 7) return b.z > 21 ? 'well' : 'under';
  if (b.x > 16) return b.y > 5 ? 'sky' : 'clock';
  if (b.z < -1.5) return 'ice';
  return b.z > 14.5 && b.y < 4 ? 'pool' : 'roof';
};
function view(w, camera, dt) {
  if (!camera.position.equals(mine)) far = camera.position.length();
  const cut = w.t < last || w.t < 0.2; last = w.t;
  const want = shotOf(w, camera.aspect < 0.8), step = cut ? 1 : 1 - Math.exp(-1.7 * Math.min(0.1, dt || 0.016));
  let len = 0, fov = 0, sum = 0; dir.set(0, 0, 0); aim.set(0, 0, 0);
  for (const n in SHOTS) {
    ks[n] = cut ? (n === want ? 1 : 0) : (ks[n] || 0) + ((n === want ? 1 : 0) - (ks[n] || 0)) * step;
    const k = ks[n], s = SHOTS[n]; sum += k;
    dir.addScaledVector(tmp.set(...s.dir).normalize(), k); aim.addScaledVector(tmp.set(...s.aim), k); len += s.len * k; fov += s.fov * k;
  }
  if (sum < 1e-3) return;
  aim.divideScalar(sum);
  camera.position.copy(dir.normalize()).multiplyScalar(far * len / sum).add(aim); mine.copy(camera.position);
  camera.fov = fov / sum; camera.updateProjectionMatrix(); camera.lookAt(aim);
}

// 空気の色と光。[日の色, 日の強さ, 空の光, 地の照り返し, 環境の強さ, 霞]
const HOURS = {
  dawn: ['#ffc6a8', 1.9, '#9fb2ff', '#8a5a6a', 0.75, '#8a7aa8'],
  under: ['#ffd2a0', 0.45, '#6a80e0', '#4a241c', 0.55, '#2a1a2e'],
  noon: ['#fff0d4', 2.6, '#c0c8ff', '#8a5a8c', 0.7, '#ecc9b4'],
  evening: ['#ff9a70', 1.9, '#b8a0ff', '#8a4a4a', 0.65, '#d88a7a'],
  night: ['#8aa8ff', 0.7, '#4a60d8', '#2a1c48', 0.7, '#161a44'],
};
const blend = { k: {} };
const hourOf = (w) => {
  const s = shotOf(w);
  if (s === 'snow') return 'dawn';
  if (s === 'under' || s === 'well' || s === 'clock') return 'under';
  if (s === 'end') return 'night';
  if (s === 'pool') return 'evening';
  return 'noon';
};
let night = 0, doneAt = -1;

export default {
  ground: -3, dust: [0.05, 0.04, '#ffe4c0'],
  floor: { main: ['#ffffff', '#ffffff'], ice: ['#ffffff', '#cfeeff'] },
  rail: { color: '#d9a27a', roughness: 0.85 }, trim: null, skirt: 1.2, thick: 0.35,
  mat(name) { return name === 'ice' ? M.ice() : name === 'snow' ? M.snow() : name === 'earth' ? M.earth() : M.roof(); },
  side(k) { return k === 'snow' ? M.snow() : M.clay2(); },
  paint(s, u, v) {
    const edge = Math.abs(v - 0.5) * 2;
    if (s.skin === 'snow') return edge > 0.72 ? '#a8bcee' : edge < 0.3 ? '#cfe4ff' : (Math.floor(u * 17 + v * 3) % 3 ? '#ffffff' : '#e2e8ff');
    if (s.skin === 'earth') return edge > 0.7 ? '#d8b49a' : edge < 0.35 ? '#8fa4a8' : '#f2dccc';
    return edge > 0.74 ? '#c98f72' : (Math.floor(u * 22) % 2 ? '#fff2e2' : '#f6e0c8');
  },
  rails(list) {
    const g = new THREE.Group(), low = [], rim = [], bars = [], wall = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), len = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(len / 0.8));
      const [x, , z] = q.c, pool = z > 15 && x < 15, tall = h > 3;
      if (tall) {
        // 手前の 2 面は格子にして、中の玉が見えるようにする
        if (x > 21.5 || z > -4.5) { for (let i = 0; i <= n; i++) bars.push(put(pole(0.045, 0.045, h * 2, 6), [-len / 2 + i * len / n, 0, 0]).applyMatrix4(X)); for (let y = -h + 0.4; y <= h; y += 1.5) bars.push(put(box(len, 0.07, 0.09), [0, y, 0]).applyMatrix4(X)); }
        else wall.push(put(box(len, h * 2, 0.3), [0, 0, 0]).applyMatrix4(X));
      } else if (pool) {
        rim.push(put(box(len + 0.3, 0.3, 0.45), [0, h - 0.15, 0]).applyMatrix4(X), put(box(len, h * 2 - 0.3, 0.16), [0, -0.15, 0]).applyMatrix4(X));
      } else {
        low.push(put(pole(0.13, 0.13, len, 10), [0, h, 0], [0, 0, Math.PI / 2]).applyMatrix4(X));
        for (let i = 0; i <= n; i++) low.push(put(pole(0.11, 0.15, h * 2, 8), [-len / 2 + i * len / n, 0, 0]).applyMatrix4(X), put(orb(0.14, 6, 4), [-len / 2 + i * len / n, h + 0.06, 0]).applyMatrix4(X));
      }
    }
    const add = (l, m) => { if (l.length) g.add(shade(new THREE.Mesh(mergeGeometries(l), m))); };
    add(low, M.clay()); add(wall, M.clay()); add(bars, std('lattice', { color: '#8a5630', roughness: 0.7 })); add(rim, M.tile());
    return g;
  },
  mover(m, kit) {
    if (m.type === 'tray') {
      const { o, rope } = bucket(m); o.position.set(m.x, m.y, m.z);
      kit.anim.push(() => { o.position.set(m.x, m.y, m.z); const len = Math.max(0.1, 11.4 - m.y - 2.6); rope.scale.y = len; rope.position.y = 2.6 + len / 2; });
      return o;
    }
    if (m.skin === 'millstone') {
      const o = new THREE.Group(), l = [paint(put(pole(m.r, m.r, 0.16, 40), [0, -0.075, 0]), '#b9a695')];
      for (let i = 0; i < 10; i++) l.push(paint(put(box(m.r * 0.72, 0.012, 0.09), [Math.cos(i * TAU / 10) * m.r * 0.6, 0.008, -Math.sin(i * TAU / 10) * m.r * 0.6], [0, i * TAU / 10 + 0.3, 0]), '#6a5648'));
      l.push(paint(put(ring(m.r - 0.05, 0.045, 8, 48), [0, 0.01, 0], [Math.PI / 2, 0, 0]), '#e0a648'), paint(put(ring(0.3, 0.07), [0, 0.03, 0], [Math.PI / 2, 0, 0]), '#8a5a32'));
      o.add(joined(l)); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
      return o;
    }
    if (m.skin === 'sluice') {
      const o = joined([paint(put(pole(0.44, 0.48, 1.5, 12), [0, 0.75, 0]), '#8a5830'), paint(put(ring(0.47, 0.055, 8, 24), [0, 0.35, 0], [Math.PI / 2, 0, 0]), '#e0903a'), paint(put(ring(0.45, 0.055, 8, 24), [0, 1.15, 0], [Math.PI / 2, 0, 0]), '#e0903a'), paint(put(dome(0.44), [0, 1.5, 0], null, [1, 0.6, 1]), '#2f9aa6')]);
      kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); });
      return o;
    }
    if (m.skin === 'iceblock') {
      const o = new THREE.Group(), c = shade(new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), std('iceblk', { color: '#c8f4ff', roughness: 0.03, metalness: 0.25, clearcoat: 1, flatShading: true, emissive: lin('#1f86b8'), emissiveIntensity: 0.45 }))); c.position.y = 0.45; o.add(c, joined([paint(put(ring(0.56, 0.05, 6, 24), [0, 0.45, 0], [Math.PI / 2, 0, 0]), '#d8a850')]));
      kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); c.rotation.y = m.pz * 0.9; });
      return o;
    }
    return null;
  },
  float() { return new THREE.Group(); },
  check(c, i, kit) {
    // 素焼きの灯り。通ると火がつく
    const o = new THREE.Group(), x = c.z < -3 && c.x < 17 ? c.x + 0.3 : c.x + c.w - 0.35, z = c.z + 0.35;
    const flame = fx(new THREE.Mesh(orb(0.1, 8, 6), lit('#ffa63a', 0))); flame.position.set(x, c.h + 0.66, z); flame.scale.y = 1.8;
    const body = joined([paint(put(pole(0.07, 0.14, 0.45), [x, c.h + 0.22, z]), '#c8683c'), paint(put(pole(0.2, 0.09, 0.14), [x, c.h + 0.5, z]), '#e0904c')]);
    o.add(body, flame); kit.anim.push((t, w) => { const on = w.checkIndex >= i; flame.visible = on; flame.material.emissiveIntensity = 5 + Math.sin(t * 9 + i) * 1.5; });
    return o;
  },
  goal(G) {
    const o = new THREE.Group(), l = [];
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; l.push(paint(put(orb(0.14, 8, 6), [G.x + G.w / 2 + Math.cos(a) * 1.7, P.pool.y + 0.05, G.z + G.d / 2 + Math.sin(a) * 1.7], [0, -a, 0], [1.6, 0.35, 0.9]), i % 3 ? '#ff5a7a' : '#ffe0c0')); }
    o.add(joined(l)); return o;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#4670b4'); q.addColorStop(0.4, '#8fa6d4'); q.addColorStop(0.7, '#eab8a4'); q.addColorStop(1, '#f6c890'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    const g = new THREE.Group(), r = rng(41), a = kit.anim; NIGHT.length = 0; BEAMS.length = 0; ks = {}; night = 0; doneAt = -1;
    kit.base.add(g);
    desert(g, a, r); snowfield(g, a, r); windlass(g, a, kit.world); underground(g, a, r); clockroom(g, a, r); tower(g, a, r); icehouse(g, a, r); town(g, a, r); garden(g, a, r);
  },
  mood(t, w, env) {
    const want = hourOf(w), cut = w.t < 0.3, step = cut ? 1 : 1 - Math.exp(-1.6 * Math.min(0.1, env.dt || 0.016));
    let sum = 0, sp = 0, hp = 0; const sc = [0, 0, 0], sk = [0, 0, 0], gc = [0, 0, 0], hz = [0, 0, 0];
    for (const n in HOURS) {
      const k = (blend.k[n] = cut ? (n === want ? 1 : 0) : (blend.k[n] || 0) + ((n === want ? 1 : 0) - (blend.k[n] || 0)) * step), h = HOURS[n]; sum += k; sp += h[1] * k; hp += h[4] * k;
      for (const [acc, c] of [[sc, h[0]], [sk, h[2]], [gc, h[3]], [hz, h[5]]]) { const q = C(c); acc[0] += q.r * k; acc[1] += q.g * k; acc[2] += q.b * k; }
    }
    const set = (col, a) => col.setRGB(a[0] / sum, a[1] / sum, a[2] / sum);
    set(env.sun.color, sc); env.sun.intensity = sp / sum; set(env.fill.color, sk); set(env.fill.groundColor, gc); env.fill.intensity = hp / sum; set(env.haze.color, hz);
    // 日は 1 日をかけて東から西へ
    const hour = clamp((45 - w.ball.z) / 55);
    env.sun.position.set(30 - hour * 20, 34, 6 + hour * 22);
    env.rim.color.set('#ffb08a'); env.rim.intensity = 0.8;
    const dark = (blend.k.night || 0) + (blend.k.evening || 0) * 0.45;
    night += (dark - night) * step; NIGHTK.v = clamp((night - 0.3) * 1.5);
    for (const [m, k] of NIGHT) m.emissiveIntensity = k * clamp(night * 1.3);
    const deep = (blend.k.under || 0) / sum;
    for (const n of ['desert', 'dune', 'mound', 'captop']) if (mats[n]) { mats[n].userData.base ||= mats[n].color.clone(); mats[n].color.copy(mats[n].userData.base).lerp(C('#8a5048'), deep * 0.6); mats[n].envMapIntensity = 1 - deep * 0.4; }
    FLAKES.o.visible = deep < 0.4 && NIGHTK.v < 0.5;
    env.scene.environmentIntensity = 1 - 0.7 * Math.max(deep, clamp(night));
    if (mats.peak) mats.peak.emissiveIntensity = 0.55 * (1 - clamp(night)) * (1 - deep);
    env.scene.backgroundIntensity = 1 - 0.82 * clamp(night);
    // 地下の光の柱は、昼の傾きでゆれる
    for (const [a, b] of BEAMS) { a.material.opacity = 0.17 + Math.sin(t * 0.9) * 0.03; b.material.opacity = 0.17; }
    view(w, env.camera, env.dt);
  },
};
