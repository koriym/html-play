// 「宝石の洞くつ、トロッコ急行」の見た目。夜明けの駅、坑道、水晶の広間、水の樋、青い湖、赤い川、夕焼けの村。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const P = window.KatamukiKouseki;
const TAU = Math.PI * 2, mats = {}, tex = {};
const std = (key, o) => (mats[key] ||= phys(o));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const C = (c) => new THREE.Color(c);
const wrap = (g, s, fn) => { for (const x of [-s, 0, s]) for (const y of [-s, 0, s]) { g.save(); g.translate(x, y); fn(); g.restore(); } };
const speckle = (g, s, r, base, dots, n, big = 3) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.25 + r() * 0.45; const w = 1 + r() * big; g.fillRect(r() * s, r() * s, w, w * (0.5 + r())); }
  g.globalAlpha = 1;
};
const pebbles = (g, s, r, n, cols, a, b) => {
  for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, q = a + r() * (b - a), t = r() * 3, c = cols[i % cols.length]; wrap(g, s, () => { g.fillStyle = 'rgba(20,10,20,.45)'; g.beginPath(); g.ellipse(x + 2, y + 3, q, q * 0.75, t, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, q, q * 0.72, t, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(x - q * 0.25, y - q * 0.25, q * 0.4, q * 0.22, t, 0, TAU); g.fill(); }); }
};
const PAINT = {
  plank: () => canvasTex(512, (g, s) => {
    const r = rng(3); g.fillStyle = '#c38d52'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 6; i++) { const y = i * s / 6; g.fillStyle = ['#d09a5c', '#b88046', '#c99056'][i % 3]; g.fillRect(0, y, s, s / 6); g.strokeStyle = 'rgba(90,48,20,.45)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { const q = y + 8 + r() * 68; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(s * 0.3, q + 8 - r() * 16, s * 0.6, q + 8 - r() * 16, s, q); g.stroke(); } g.fillStyle = '#4a2a14'; g.fillRect(0, y, s, 5); const x = r() * s; g.fillRect(x, y, 5, s / 6); for (const dx of [-14, 18]) { g.beginPath(); g.arc(x + dx, y + 26, 5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + dx, y + 62, 5, 0, TAU); g.fill(); } }
  }),
  // 砂利と枕木の跡
  gravel: () => canvasTex(512, (g, s) => { const r = rng(5); speckle(g, s, r, '#9a7460', ['#c8a080', '#5a4038'], 3000); pebbles(g, s, r, 260, ['#b89078', '#8a6a62', '#d0aa84', '#77606a'], 5, 14); }),
  // 紫水晶を磨いた床。面ごとに明るさが違う
  facet: () => canvasTex(512, (g, s) => {
    const r = rng(7), n = 7, q = s / n, pt = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pt[j * (n + 1) + i] = [i * q + (i % n ? (r() - 0.5) * q * 0.7 : 0), j * q + (j % n ? (r() - 0.5) * q * 0.7 : 0)];
    const cols = ['#c9a2f0', '#a678e0', '#e2c4ff', '#8f62d0', '#b88cf4', '#f0b0e8', '#98b8ff'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = pt[j * (n + 1) + i], b = pt[j * (n + 1) + i + 1], c = pt[(j + 1) * (n + 1) + i + 1], d = pt[(j + 1) * (n + 1) + i];
      for (const tri of (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
        g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); tri.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,240,255,.85)'; g.lineWidth = 2.5; g.stroke();
      }
    }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; for (let i = 0; i < 14; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y - 40); g.stroke(); }
  }),
  wetrock: () => canvasTex(512, (g, s) => {
    const r = rng(9); speckle(g, s, r, '#3f6e72', ['#8ac8c0', '#24484e'], 2600, 4); pebbles(g, s, r, 90, ['#5a9498', '#4a7a86', '#78aaa0', '#38606c'], 16, 40);
    g.strokeStyle = 'rgba(210,255,250,.4)'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 18, x + 2, y + 34 + r() * 20); g.stroke(); }
  }),
  // 鉄の枠の網。下が透けて見える色
  grate: () => canvasTex(256, (g, s) => {
    g.fillStyle = '#241a2e'; g.fillRect(0, 0, s, s); g.strokeStyle = '#aab4c8'; g.lineWidth = 9;
    for (let i = -8; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + s, s); g.stroke(); g.beginPath(); g.moveTo(i * 32, s); g.lineTo(i * 32 + s, 0); g.stroke(); }
    g.lineWidth = 16; g.strokeStyle = '#e8b04c'; g.strokeRect(0, 0, s, s);
  }),
  // 濡れた石の上に渡した、長さのそろわない歩み板
  walk: () => canvasTex(512, (g, s) => {
    const r = rng(11); speckle(g, s, r, '#35666c', ['#8ac8c0', '#1c3c44'], 2000, 4); pebbles(g, s, r, 120, ['#5a9498', '#4a7a86', '#78aaa0', '#38606c'], 14, 36);
    for (let i = 0; i < 5; i++) {
      const y = i * s / 5 + 10 + r() * 14, x = r() * s, w = s * (0.5 + r() * 0.35), h = 54 + r() * 18;
      wrap(g, s, () => { g.fillStyle = 'rgba(10,20,30,.5)'; g.fillRect(x + 5, y + 9, w, h); g.fillStyle = ['#b8854c', '#9c6c40', '#c89458'][i % 3]; g.beginPath(); g.roundRect(x, y, w, h, 9); g.fill(); g.strokeStyle = 'rgba(70,36,16,.6)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + 8, y + k * h / 4); g.bezierCurveTo(x + w * 0.3, y + k * h / 4 + 7, x + w * 0.7, y + k * h / 4 - 7, x + w - 8, y + k * h / 4); g.stroke(); } g.fillStyle = '#3a2416'; for (const dx of [16, w - 16]) { g.beginPath(); g.arc(x + dx, y + h / 2, 6, 0, TAU); g.fill(); } });
    }
  }),
  // 磨いた岩の岸。まばらな筋と、映る星の粒
  shore: () => canvasTex(512, (g, s) => {
    const r = rng(12); speckle(g, s, r, '#34488a', ['#6a8cd0', '#1c2450'], 1800, 5);
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, q = 30 + r() * 70, c = ['rgba(130,170,240,', 'rgba(150,120,220,', 'rgba(30,40,90,'][i % 3]; wrap(g, s, () => { const gr = g.createRadialGradient(x, y, 2, x, y, q); gr.addColorStop(0, c + '.6)'); gr.addColorStop(1, c + '0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }); }
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, p = [r(), r(), r(), r()].map((v) => (v - 0.5) * 260); g.strokeStyle = i % 2 ? 'rgba(190,225,255,.55)' : 'rgba(20,24,60,.6)'; g.lineWidth = 1.5 + r() * 3; wrap(g, s, () => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + p[0], y + p[1], x + p[2], y + p[3], x + p[0] + p[2], y + p[1] + p[3]); g.stroke(); }); }
    for (let i = 0; i < 70; i++) { g.fillStyle = ['#fff6c8', '#a8f0ff', '#ffb8e8'][i % 3]; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * r() * 4, 0, TAU); g.fill(); }
  }),
  // 水に映る天井の宝石。結晶の房と星
  ceiling: () => canvasTex(512, (g, s) => {
    const r = rng(13), col = ['96,216,255', '170,130,255', '255,128,208', '255,216,112', '96,255,208'];
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) {
      const x = r() * s, y = r() * s, c = col[i % 5];
      wrap(g, s, () => {
        const gr = g.createRadialGradient(x, y, 2, x, y, 60); gr.addColorStop(0, `rgba(${c},.55)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - 60, y - 60, 120, 120);
        for (let k = 0; k < 5; k++) { const a = -0.785 + (k - 2) * 0.22, len = 26 + ((i * 7 + k * 5) % 30); g.save(); g.translate(x + (k - 2) * 9, y - (k - 2) * 9); g.rotate(a); g.fillStyle = `rgba(${c},${k % 2 ? 0.5 : 0.85})`; g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -len); g.lineTo(5, 0); g.lineTo(0, len * 0.4); g.fill(); g.restore(); }
      });
    }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${col[i % 5]},.9)`; g.beginPath(); g.arc(r() * s, r() * s, 0.8 + r() * r() * 3, 0, TAU); g.fill(); }
  }),
  grass: () => canvasTex(512, (g, s) => {
    const r = rng(13); speckle(g, s, r, '#6aa848', ['#a8d860', '#3f7a38', '#d8c850'], 5200, 4);
    for (let i = 0; i < 80; i++) { const x = r() * s, y = r() * s; wrap(g, s, () => { g.fillStyle = ['#ff8aa0', '#ffe070', '#fff6f0'][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * TAU / 5) * 5, y + Math.sin(k * TAU / 5) * 5, 4, 0, TAU); g.fill(); } g.fillStyle = '#c86020'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }); }
  }),
  cobble: () => canvasTex(512, (g, s) => { const r = rng(15); g.fillStyle = '#6a524c'; g.fillRect(0, 0, s, s); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + (j % 2) * 32 + 4, y = j * 64 + 4; wrap(g, s, () => { g.fillStyle = ['#e0c4a0', '#c8a890', '#d8b4a0', '#b89c88'][Math.floor(r() * 4)]; g.beginPath(); g.roundRect(x, y, 56, 56, 18); g.fill(); }); } speckle2(g, s, r); }),
  lava: () => canvasTex(512, (g, s) => {
    const r = rng(17), q = g.createLinearGradient(0, 0, s, s); q.addColorStop(0, '#ff8a20'); q.addColorStop(0.5, '#ffb838'); q.addColorStop(1, '#ff8a20'); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      const x = r() * s, y = r() * s, size = 14 + r() * r() * 62, rad = [...Array(9)].map(() => size * (0.6 + r() * 0.7)), turn = r() * TAU;
      wrap(g, s, () => { for (const [k, c] of [[1.2, 'rgba(230,60,20,.75)'], [0.95, '#8a2420'], [0.68, '#541828']]) { g.fillStyle = c; g.beginPath(); rad.forEach((d, n) => g.lineTo(x + Math.cos(turn + n * TAU / 9) * d * k * 1.5, y + Math.sin(turn + n * TAU / 9) * d * k * 0.8)); g.fill(); } });
    }
    g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s; wrap(g, s, () => { g.strokeStyle = i % 2 ? 'rgba(255,240,150,.8)' : 'rgba(255,180,60,.7)'; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y - 14, x + 44, y + 14, x + 70, y); g.stroke(); }); }
  }),
  rock: () => canvasTex(512, (g, s) => {
    const r = rng(19); speckle(g, s, r, '#7a5a70', ['#b08898', '#46324e'], 3600, 4);
    for (let i = 0; i < 9; i++) { const y = i * s / 9; g.strokeStyle = i % 2 ? 'rgba(255,200,170,.3)' : 'rgba(40,20,50,.45)'; g.lineWidth = 6 + r() * 10; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + i * 2) * 12); g.stroke(); }
  }),
  spot: () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }),
  ripple: () => canvasTex(512, (g, s) => {
    const r = rng(23); g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 120; i++) { const x = r() * s, y = r() * s, w = 14 + r() * 50; g.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.55})`; g.lineWidth = 1 + r() * 3; wrap(g, s, () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + 9, x + w, y); g.stroke(); }); }
  }),
};
const speckle2 = (g, s, r) => { for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.3)' : 'rgba(40,20,20,.25)'; g.fillRect(r() * s, r() * s, 3, 3); } };
const T = (n) => (tex[n] ||= PAINT[n]());
const repeat = (n, x, y) => { const t = T(n).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

const floorOf = (name, map, o) => () => std(name, { map: T(map), bumpMap: T(map), bumpScale: 2.5, roughness: 0.6, vertexColors: true, side: THREE.DoubleSide, ...o });
const M = {
  station: floorOf('station', 'plank', { roughness: 0.5, clearcoat: 0.4 }),
  main: floorOf('main', 'gravel', { roughness: 0.8, bumpScale: 4 }),
  boost: floorOf('boost', 'plank', { color: '#ffcf50', emissive: lin('#c86a10'), emissiveIntensity: 0.5 }),
  court: floorOf('court', 'facet', { roughness: 0.08, clearcoat: 1, metalness: 0.15, emissive: lin('#ffffff'), emissiveMap: T('facet'), emissiveIntensity: 0.22, bumpScale: 1 }),
  stream: floorOf('stream', 'wetrock', { roughness: 0.15, clearcoat: 1, emissive: lin('#ffffff'), emissiveMap: T('wetrock'), emissiveIntensity: 0.12 }),
  table: floorOf('table', 'walk', { roughness: 0.3, clearcoat: 0.8, bumpScale: 4 }),
  belt: floorOf('belt', 'grate', { roughness: 0.3, metalness: 0.45, emissive: lin('#ffffff'), emissiveMap: T('grate'), emissiveIntensity: 0.12 }),
  tower: floorOf('tower', 'shore', { roughness: 0.14, clearcoat: 1, emissive: lin('#ffffff'), emissiveMap: T('shore'), emissiveIntensity: 0.16 }),
  express: floorOf('express', 'plank', { color: '#e8a878', roughness: 0.45 }),
  fair: floorOf('fair', 'grass', { roughness: 0.85 }),
  parlor: floorOf('parlor', 'cobble', { roughness: 0.6, bumpScale: 4 }),
};
const rockMat = () => std('rock', { map: T('rock'), bumpMap: T('rock'), bumpScale: 5, roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
const vmat = () => std('vcol', { vertexColors: true, roughness: 0.6, clearcoat: 0.3 });

const put = (g, p, rot, s) => {
  const o = new THREE.Object3D(); o.position.set(...p); if (rot) o.rotation.set(...rot); if (s) o.scale.set(...s); o.updateMatrix(); return g.applyMatrix4(o.matrix);
};
const paint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n;
};
const joined = (list, m = vmat()) => shade(new THREE.Mesh(mergeGeometries(list), m));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const orb = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
const dome = (r, a = 10, b = 4) => new THREE.SphereGeometry(r, a, b, 0, TAU, 0, Math.PI / 2);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const ring = (r, t, a = 5, b = 18) => new THREE.TorusGeometry(r, t, a, b);
const stick = (a, b, r, c) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = pole(r, r, d.length(), 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return paint(g, c);
};
const inst = (geo, mat, spots, cast = false) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(s[0], s[1], s[2]); o.rotation.set(...(s[3] || [0, 0, 0])); o.scale.set(...(s[4] || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (s[5]) m.setColorAt(i, c.set(s[5]));
  });
  m.castShadow = cast; m.receiveShadow = true; return m;
};
const fx = (o) => { o.userData.fx = true; return o; };
const glowMat = (color, op = 1, o = {}) => new THREE.MeshBasicMaterial({ color, map: T('spot'), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, ...o });
const lit = (color, k) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(color), emissiveIntensity: k });
const points = (g, list, color, size, op = 1) => {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
  const m = new THREE.PointsMaterial({ color, size, sizeAttenuation: false, map: T('spot'), transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const p = fx(new THREE.Points(geo, m)); p.frustumCulled = false; p.renderOrder = 3; g.add(p); return m;
};

// ---- 生き物 ----
// もぐらの坑夫。丸い体、ランプつきのかぶと、まばたきする目
function mole(body, hat, hold) {
  const o = new THREE.Group(), l = [
    paint(put(orb(0.36, 12, 9), [0, 0.38, 0], null, [1, 1.15, 0.95]), body), paint(put(orb(0.24, 10, 7), [0, 0.3, 0.16]), '#f4d0b0'),
    paint(put(orb(0.27, 12, 8), [0, 0.86, 0.03]), body), paint(put(orb(0.13, 8, 6), [0, 0.8, 0.26], null, [1.1, 0.8, 1]), '#f4d0b0'), paint(put(orb(0.055, 8, 5), [0, 0.84, 0.39]), '#e05a78'),
    paint(put(dome(0.29, 14), [0, 0.98, 0.02]), hat), paint(put(ring(0.29, 0.035), [0, 0.98, 0.02], [Math.PI / 2, 0, 0]), hat),
    paint(put(orb(0.11, 7, 5), [-0.16, 0.05, 0.1], null, [1, 0.55, 1.4]), '#6a3a2a'), paint(put(orb(0.11, 7, 5), [0.16, 0.05, 0.1], null, [1, 0.55, 1.4]), '#6a3a2a'),
  ];
  o.add(joined(l));
  const eyes = new THREE.Group();
  for (const s of [-1, 1]) eyes.add(joined([paint(put(orb(0.05, 7, 5), [s * 0.11, 0, 0.26]), '#20141c'), paint(put(orb(0.018, 5, 4), [s * 0.09, 0.022, 0.3]), '#ffffff')]));
  eyes.position.y = 0.91; o.add(eyes);
  const lamp = new THREE.Mesh(orb(0.07, 8, 6), lit('#ffe090', 4)); lamp.position.set(0, 1.12, 0.28); o.add(lamp);
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.add(joined([paint(put(pole(0.07, 0.06, 0.34), [0, -0.16, 0]), body), paint(put(orb(0.09, 7, 5), [0, -0.34, 0]), '#f4d0b0')])); a.position.set(s * 0.34, 0.58, 0.04); a.rotation.z = s * 0.45; o.add(a); return a; });
  if (hold) { arms[1].add(joined(hold)); }
  o.userData = { eyes, arms };
  return o;
}
const addMole = (g, anim, at, yaw, k, act = 'wave', hold = null, scale = 1) => {
  const o = mole(['#8a6a8a', '#a0745a', '#6a7aa0', '#b08468'][k % 4], ['#ffc030', '#e85a4a', '#38b0a0', '#f0903a'][k % 4], hold);
  o.position.set(...at); o.rotation.y = yaw; o.scale.setScalar(scale); g.add(o);
  anim.push((t) => {
    const { eyes, arms } = o.userData; eyes.scale.y = (t + k * 1.7) % 3.3 < 0.12 ? 0.15 : 1;
    o.position.y = at[1] + (act === 'dance' ? Math.abs(Math.sin(t * 4 + k)) * 0.25 : 0);
    if (act === 'wave') arms[0].rotation.z = -2.3 + Math.sin(t * 6 + k) * 0.45;
    else if (act === 'work') arms[1].rotation.x = -0.9 + Math.sin(t * 4 + k) * 0.7;
    else if (act === 'dance') { arms[0].rotation.z = -2.2 + Math.sin(t * 4 + k) * 0.4; arms[1].rotation.z = 2.2 + Math.sin(t * 4 + k) * 0.4; o.rotation.y = yaw + Math.sin(t * 2 + k) * 0.6; }
  });
  return o;
};
function donkey(g, anim, at, yaw) {
  const o = new THREE.Group(), fur = '#a89a98', l = [
    paint(put(orb(0.55, 14, 10), [0, 0.45, 0], null, [1.35, 0.8, 1]), fur), paint(put(orb(0.4, 10, 8), [0.1, 0.35, 0], null, [1.4, 0.7, 1.05]), '#e8dcd0'),
    paint(put(orb(0.3, 12, 9), [0.82, 0.55, 0.22], null, [1.05, 1, 0.95]), fur), paint(put(orb(0.18, 10, 7), [1.06, 0.44, 0.3], null, [1.1, 0.85, 1]), '#e8dcd0'),
    ...[-1, 1].map((s) => paint(put(cone(0.1, 0.55), [0.66, 0.95, 0.22 + s * 0.18], [s * 0.45, 0, 0.35]), fur)),
    ...[-1, 1].map((s) => paint(put(pole(0.012, 0.012, 0.16, 4), [1.06, 0.62, 0.3 + s * 0.14], [0, 0, 1.2]), '#30202a')),
    paint(put(pole(0.04, 0.07, 0.6), [-0.78, 0.3, 0.2], [0, 0, 1.2]), '#5a4a50'), paint(put(box(0.5, 0.06, 0.9), [-0.05, 0.88, 0], [0, 0, 0.05]), '#c8404a'), paint(put(box(0.14, 0.07, 0.92), [-0.05, 0.9, 0]), '#ffd060'),
    ...[[0.5, 0.45], [-0.4, 0.45], [0.55, -0.35]].map(([x, z]) => paint(put(pole(0.1, 0.12, 0.5), [x, 0.1, z], [0, 0, 1.45]), fur)),
  ];
  const b = joined(l); o.add(b); o.position.set(...at); o.rotation.y = yaw; g.add(o);
  // 寝息の泡
  const bub = [0, 1, 2].map(() => { const m = fx(new THREE.Mesh(orb(0.09, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: 0.6, roughness: 0.05, depthWrite: false }))); o.add(m); return m; });
  anim.push((t) => { b.scale.y = 1 + Math.sin(t * 2) * 0.03; bub.forEach((m, i) => { const k = (t * 0.4 + i / 3) % 1; m.position.set(1.2 + k * 0.3, 0.6 + k * 1.1, 0.35); m.scale.setScalar(0.4 + k * 1.4); }); });
}
// こうもり。逆さにぶら下がり、ひとりだけ灯りを持つ
function bats(g, anim, spots) {
  spots.forEach(([x, y, z], i) => {
    const o = new THREE.Group();
    o.add(joined([paint(put(orb(0.2, 10, 8), [0, -0.3, 0], null, [1, 1.3, 0.9]), '#4a3466'), ...[-1, 1].map((s) => paint(put(cone(0.07, 0.2), [s * 0.11, -0.6, 0.04], [Math.PI, 0, s * 0.25]), '#6a4a86')), ...[-1, 1].map((s) => paint(put(orb(0.06, 7, 5), [s * 0.08, -0.4, 0.17]), '#fff2a0')), ...[-1, 1].map((s) => paint(put(orb(0.028, 5, 4), [s * 0.08, -0.4, 0.22]), '#201020')), ...[-1, 1].map((s) => paint(put(pole(0.02, 0.02, 0.2, 4), [s * 0.08, -0.05, 0]), '#2a1a30'))]));
    const wings = [-1, 1].map((s) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(s * 0.35, 0.18, s * 0.55, -0.1); sh.quadraticCurveTo(s * 0.42, -0.12, s * 0.36, -0.32); sh.quadraticCurveTo(s * 0.24, -0.22, s * 0.16, -0.4); sh.lineTo(0, -0.3); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 4), std('wing', { color: '#7a4a90', side: THREE.DoubleSide, roughness: 0.7 })); m.position.set(s * 0.14, -0.2, 0); o.add(m); return m; });
    if (i === 2) { const lamp = new THREE.Mesh(orb(0.11, 10, 7), lit('#ffd060', 6)); lamp.position.set(0, -0.82, 0.2); o.add(lamp); const h = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), glowMat('#ffb040', 0.55))); h.position.set(0, -0.82, 0.22); h.rotation.y = Math.PI / 4; o.add(h); }
    o.position.set(x, y, z); o.rotation.y = 0.7; g.add(o);
    anim.push((t) => { const open = Math.max(0, Math.sin(t * 1.3 + i * 2.2)) ** 6; wings.forEach((w, k) => { w.scale.x = 0.45 + open * 0.55 + Math.sin(t * 14) * open * 0.2; }); o.rotation.z = Math.sin(t * 1.1 + i) * 0.1; });
  });
}

// ---- 部品 ----
// 六角の水晶。根元は濃く、先は白く光る
const crystalGeo = () => {
  const g = mergeGeometries([new THREE.CylinderGeometry(0.5, 0.42, 1, 6, 1, true).translate(0, 0.5, 0), new THREE.ConeGeometry(0.5, 0.42, 6, 1, true).translate(0, 1.21, 0)]).toNonIndexed();
  const p = g.attributes.position, a = new Float32Array(p.count * 3), tone = [1.5, 0.3, 1.0, 0.18, 1.2, 0.55];
  for (let i = 0; i < p.count; i++) {
    // 筒は 1 面 6 頂点、先の錐は 1 面 3 頂点
    const face = i < 36 ? Math.floor(i / 6) : Math.floor((i - 36) / 3), k = clamp(p.getY(i) / 1.4), v = (0.3 + k * k * 0.95) * tone[face % 6];
    a.set([v, v, v], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
function crystals(g, list) {
  const core = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.3, clearcoat: 1, flatShading: true });
  core.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGem;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGem = position;');
    // 中ほどの芯の光と、稜に走る屈折の筋
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGem;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float inner = exp(-pow((vGem.y - 0.42) * 3.2, 2.0));
float side = atan(vGem.x, vGem.z) * 0.95493;
float rim = 1.0 - smoothstep(0.02, 0.09, abs(fract(side + 0.5) - 0.5));
totalEmissiveRadiance += diffuseColor.rgb * (0.08 + 1.8 * inner * (1.0 - abs(fract(side) - 0.5))) + vec3(1.0, 0.92, 1.0) * (rim * (0.1 + 0.3 * inner) + 0.16 * pow(inner, 4.0));`);
  };
  core.customProgramCacheKey = () => 'crystal';
  const geo = crystalGeo(), spots = [], halo = [];
  for (const [x, y, z, h, w, col, tx = 0, tz = 0] of list) {
    spots.push([x, y, z, [tx, x * 1.7, tz], [w, h / 1.4, w], col]);
    for (let k = 0; k < 3; k++) { const a = k * 2.2 + x, q = w * 0.55; spots.push([x + Math.cos(a) * q, y - 0.1, z + Math.sin(a) * q, [Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5], [w * 0.45, h * (0.2 + 0.07 * k), w * 0.45], col]); }
    halo.push([x, y + 0.12, z, [-Math.PI / 2, 0, 0], [w * 3.6, w * 3.6, 1], col]);
  }
  g.add(inst(geo, core, spots, true));
  g.add(fx(inst(new THREE.PlaneGeometry(1, 1), glowMat('#ffffff', 0.55), halo)));
}
// 吊り灯り。柱の先の玉と、まわりのにじみ
function lamps(g, anim, list, color = '#ffc868') {
  const l = [], halo = [];
  for (const [x, y, z, h] of list) {
    l.push(stick([x, y, z], [x, y + h, z], 0.07, '#7a4a30'), stick([x, y + h, z], [x + 0.3, y + h, z + 0.3], 0.045, '#7a4a30'), paint(put(cone(0.18, 0.16), [x + 0.3, y + h - 0.02, z + 0.3]), '#3a2a3a'));
    halo.push([x + 0.3, y + h - 0.2, z + 0.3, [0, Math.PI / 4, 0], [1.7, 1.7, 1]]);
  }
  g.add(joined(l));
  g.add(inst(orb(0.12, 10, 7), lit(color, 5), list.map(([x, y, z, h]) => [x + 0.3, y + h - 0.2, z + 0.3])));
  const m = glowMat(color, 0.55); g.add(fx(inst(new THREE.PlaneGeometry(1, 1), m, halo))); anim.push((t) => { m.opacity = 0.5 + Math.sin(t * 7) * 0.05 + Math.sin(t * 2.3) * 0.05; });
}
// 線路。2 本の鉄と枕木、下は木の脚
function track(g, a, b, legs = true, ground = -6) {
  const l = [], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.round(Math.hypot(...d) / 0.6), side = Math.abs(d[0]) > Math.abs(d[2]) ? [0, 0, 1] : [1, 0, 0];
  const at = (k, s, dy = 0) => [a[0] + d[0] * k + side[0] * s, a[1] + d[1] * k - 0.24 + dy, a[2] + d[2] * k + side[2] * s];
  for (const s of [-0.66, 0.66]) l.push(stick(at(0, s), at(1, s), 0.07, '#c8d0e0'));
  for (let i = 0; i <= n; i++) l.push(stick(at(i / n, -1.05, -0.1), at(i / n, 1.05, -0.1), 0.09, i % 3 ? '#8a5a34' : '#a87040'));
  if (legs) for (let i = 1; i < n; i += 4) { const k = i / n, top = at(k, 0, -0.2)[1]; if (top - ground < 0.6) continue; for (const s of [-0.75, 0.75]) { const p = at(k, s, -0.15); l.push(stick(p, [p[0] + side[0] * s * 0.5, ground, p[2] + side[2] * s * 0.5], 0.1, '#6a4028')); } l.push(stick(at(k, -0.8, -0.5), at(k, 0.8, -1.8), 0.05, '#8a5a34'), stick(at(k, 0.8, -0.5), at(k, -0.8, -1.8), 0.05, '#8a5a34')); }
  g.add(joined(l));
}
// 切り立った岩。通り道の奥と下に置く
function rocks(g, r, list, color = ['#ffffff', '#d8b8c8', '#b8a0c8']) {
  const spots = list.map(([x, y, z, sx, sy, sz], i) => [x, y, z, [r() * 0.4 - 0.2, r() * TAU, r() * 0.4 - 0.2], [sx, sy, sz], color[i % color.length]]);
  g.add(inst(new THREE.DodecahedronGeometry(1, 0), rockMat(), spots, true));
}
const water = (g, geo, anim, speed, color, op) => {
  const map = repeat('ripple', 1, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.03, metalness: 0.35, transparent: true, opacity: op, depthWrite: false, clearcoat: 1, emissive: lin('#9fe8ff'), emissiveMap: map, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
  m.receiveShadow = true; fx(m); g.add(m); anim.push((t) => { map.offset.set(Math.sin(t * 0.4) * 0.08, -t * speed); });
  return m;
};
const rowAt = (rows, z) => {
  for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1]; if ((z - a[2]) * (z - b[2]) <= 0) { const t = (z - a[2]) / (b[2] - a[2] || 1); return a.map((v, k) => v + (b[k] - v) * t); } }
  return rows[rows.length - 1];
};
const streamGeo = (rows, z0, z1, lift) => {
  const n = 80, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, [x, y, , hw] = rowAt(rows, z), w = hw * 0.6; pos.push(x - w, y + lift, z, x + w, y + lift, z); uv.push(0, z / 3, w * 2 / 3, z / 3); if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};

// ---- 場所 ----
// 雪の尾根。視線に直交して続き、両側に裾を引く。back は駅から奥への距離
function ridge(r, back, high, base, snow, rock) {
  const n = 30, len = 110, pos = [], col = [], rows = [], tri = (c, ...v) => { const q = lin(c); for (const p of v) { pos.push(...p); col.push(q.r, q.g, q.b); } };
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * len, h = high * (0.72 + 0.22 * Math.sin(i * 0.5 + back) + 0.14 * Math.sin(i * 1.3 + back * 2) + 0.1 * r());
    const d = back + Math.sin(i * 0.37 + back) * 3 + r() * 1.5;
    const at = (off, y) => [3 - (d + off) * 0.707 + u * 0.707, base + y, 3.5 - (d + off) * 0.707 - u * 0.707];
    rows.push([at(-high, 0), at(-h * 0.42, h * (0.5 + r() * 0.2)), at(0, h), at(h * 0.42, h * (0.5 + r() * 0.2)), at(high, 0)]);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1], k = j === 1 || j === 2 ? snow[j - 1] : rock[j % 2];
    tri(k, a, b, c); tri(k, a, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
// 駅を載せる岩棚、線路ぞいの土手とランプ、坑道の口、朝の霧
function mountain(g, a, r) {
  const rock = [], tuft = [], stone = [];
  const boulder = (x, y, z, s) => { rock.push([x, y, z, s * (0.85 + r() * 0.3), s * (0.75 + r() * 0.3), s * (0.85 + r() * 0.3)]); };
  const green = (x, y, z, spread, n) => { for (let i = 0; i < n; i++) { const k = 0.7 + r() * 0.8, p = [x + (r() - 0.5) * spread, y + 0.1 * k, z + (r() - 0.5) * spread]; (i % 4 ? tuft : stone).push([...p, [r() * 0.4, r() * 3, r() * 0.4], [k, k, k], i % 4 ? ['#8aa858', '#5a7a44', '#c8b858'][i % 3] : ['#c8a890', '#9a8090'][(i >> 2) % 2]]); } };
  // 下へ行くほど張り出す
  for (let lv = 0; lv < 7; lv++) {
    const y = 8.5 - lv * 2.2, out = 0.4 + lv * 0.9, s = 1.25 + lv * 0.18;
    for (let z = -2 - out; z <= 7 + out * 0.5; z += s * 1.25) { boulder(6 + out + r() * 0.6, y - r() * 0.5, z, s); if (lv < 3) green(6 + out + 0.2, y + s * 0.72, z, 1.3, 7); boulder(-out - 0.2, y + r() * 0.6, z, s); }
    for (let x = -out; x <= 6 + out; x += s * 1.25) { if (lv === 0 && x > 0.6 && x < 5.4) continue; boulder(x, y - r() * 0.4 - (x > 0.8 && x < 5.2 ? 1.6 : 0), 7 + out * 0.7 + 0.5, s); if (lv < 2 && (x < 0.8 || x > 5.2)) green(x, y + s * 0.72, 7.6 + out * 0.7, 1.2, 8); }
  }
  // 線路ぞいの土手
  const lampsAt = [];
  for (let z = 9; z < 19; z += 1.25) {
    const y = 10 - (z - 8) * 0.3;
    boulder(0.4 - r() * 0.3, y - 1.9, z, 1.05); boulder(-1.2, y - 2.4 - r(), z + 0.5, 1.4); boulder(6 + r() * 0.5, y - 3.2, z, 1.2);
    green(0.7, y - 1.05, z, 1.1, 12); green(5.7, y - 2.3, z, 1.2, 8);
  }
  for (let z = 9.6; z < 18; z += 2.7) lampsAt.push([0.3, 10 - (z - 8) * 0.3 - 1.2, z, 2]);
  // 坑道の口。高い岩は奥の側だけ
  const l = [];
  for (const x of [0.7, 5.3]) l.push(stick([x, 5.8, 13.6], [x, 11, 13.6], 0.24, '#b87c48'), stick([x, 9.7, 13.6], [x + (x < 3 ? 1.1 : -1.1), 11, 13.6], 0.13, '#c89058'));
  l.push(stick([0.1, 11, 13.6], [5.9, 11, 13.6], 0.24, '#c89058'), paint(put(box(2.2, 0.7, 0.14), [3, 11.5, 13.65]), '#e0b078'), paint(put(new THREE.OctahedronGeometry(0.28), [3, 11.5, 13.8]), '#ff6ab0'), ...[2.3, 3.7].map((x) => paint(put(new THREE.OctahedronGeometry(0.16), [x, 11.5, 13.79]), '#50e0d0')));
  g.add(joined(l));
  for (let k = 0; k < 4; k++) { boulder(-1 - r() * 0.5, 6.2 + k * 1.5, 13.2, 1.25); boulder(-2.6, 5.8 + k * 1.4, 12.4 + r(), 1.3); }
  for (let x = -0.6; x < 1.6; x += 1.1) boulder(x, 12.2 - (x + 0.6) * 0.3, 12.7, 0.75);
  for (let k = 0; k < 3; k++) boulder(6.8 + k * 0.5, 6.4 - k * 1.6, 13.4, 1.2);
  green(-1, 12.8, 13, 1.6, 16);
  lampsAt.push([6, 7.4, 14.2, 2]);
  rocks(g, r, rock, ['#f0d0b0', '#c8a8a0', '#a89898']);
  const soft = std('leaf', { roughness: 0.8, flatShading: true });
  g.add(inst(cone(0.13, 0.36, 4), soft, tuft), inst(new THREE.IcosahedronGeometry(0.17, 0), soft, stone));
  lamps(g, a, lampsAt);
  // 谷の朝霧。ゆっくり流れる
  const mist = [];
  for (let i = 0; i < 46; i++) { const k = 8 + r() * 11; mist.push([-18 + r() * 40, -4 + r() * 5, -22 + r() * 44, [-Math.PI / 2, 0, r() * 3], [k, k * 0.6, 1]]); }
  const mm = new THREE.MeshBasicMaterial({ color: '#ffd8d0', map: T('spot'), transparent: true, opacity: 0.3, depthWrite: false });
  const m = fx(inst(new THREE.PlaneGeometry(1, 1), mm, mist)); g.add(m); a.push((t) => { m.position.x = Math.sin(t * 0.12) * 2; });
}
function station(g, a, r) {
  const l = [];
  // 駅舎は奥に
  l.push(paint(put(box(5, 3, 2.4), [2, 11.5, -2.4]), '#d89868'), paint(put(box(5.2, 0.3, 2.6), [2, 10.1, -2.4]), '#8a5a3a'));
  for (const s of [-1, 1]) l.push(paint(put(box(5.6, 0.2, 1.9), [2, 13.55, -2.4 + s * 0.78], [s * 0.6, 0, 0]), '#b8404a'));
  for (const x of [0.6, 3.4]) l.push(paint(put(box(0.9, 0.9, 0.1), [x, 11.8, -1.16]), '#6a3a2a'), paint(put(box(0.74, 0.74, 0.12), [x, 11.8, -1.14]), '#ffe8a0'), paint(put(box(0.06, 0.74, 0.14), [x, 11.8, -1.13]), '#6a3a2a'));
  l.push(paint(put(pole(0.45, 0.45, 0.12, 20), [2, 12.9, -1.12], [Math.PI / 2, 0, 0]), '#fff4d8'), paint(put(box(0.05, 0.32, 0.04), [2, 13.03, -1.03]), '#30202a'), paint(put(box(0.22, 0.05, 0.04), [2.09, 12.9, -1.03]), '#30202a'));
  // 駅の鐘と荷物
  l.push(stick([-0.6, 10, 1], [-0.6, 12, 1], 0.08, '#7a4a30'), stick([-0.6, 12, 1], [0.1, 12, 1], 0.06, '#7a4a30'), paint(put(dome(0.25, 14), [0.05, 11.55, 1], null, [1, 1.4, 1]), '#e8b840'), paint(put(ring(0.25, 0.04), [0.05, 11.55, 1], [Math.PI / 2, 0, 0]), '#c89830'));
  for (const [x, z, s, c] of [[-0.9, 3, 0.7, '#3a7aa0'], [-0.8, 3.9, 0.5, '#c86a3a'], [-1.0, 5.2, 0.8, '#8a5a34']]) l.push(paint(put(box(s, s, s), [x, 10 + s / 2, z]), c), paint(put(box(s + 0.04, s * 0.12, s + 0.04), [x, 10 + s * 0.6, z]), '#f0d090'));
  g.add(joined(l));
  // 朝の山並みと、のぼる日。雪をかぶった尾根が続く
  const farMat = std('far', { vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide, emissive: lin('#3a3060'), emissiveIntensity: 0.55 });
  [[17, 8], [30, 10], [44, 13]].forEach(([back, h], i) => g.add(new THREE.Mesh(ridge(r, back, h, -13, [['#fff2ea', '#e4c8e0'], ['#f4d8e4', '#d4bce0'], ['#e4ccec', '#c4b0e0']][i], [['#4a5a68', '#66607c'], ['#5a5c84', '#76709c'], ['#706ca0', '#8880b0']][i]), farMat)));
  const far = [];
  for (let j = 0; j < 170; j++) { const u = (r() - 0.5) * 60, d = 9 + r() * 5, th = 0.9 + r() * 1.3; far.push(paint(put(cone(th * 0.34, th, 5), [3 - d * 0.707 + u * 0.707, -13 + (d - 9) * 0.9 + th / 2, 3.5 - d * 0.707 - u * 0.707]), ['#2e4a5a', '#3a5c62'][j % 2])); }
  g.add(joined(far, farMat));
  const sun = fx(new THREE.Mesh(new THREE.PlaneGeometry(14, 14), glowMat('#ffb070', 0.9, { fog: false }))); sun.position.set(-14, 16, -18); sun.rotation.y = Math.PI / 4; g.add(sun);
  donkey(g, a, [-1.6, 10, 5.6], -0.2);
  g.add(joined([paint(put(box(2.6, 0.2, 2.2), [-1.6, 9.9, 5.6]), '#a87848'), ...Array.from({ length: 70 }, () => stick([-2.6 + r() * 2, 10.02, 4.7 + r() * 1.8], [-2.6 + r() * 2.2, 10.1 + r() * 0.1, 4.7 + r() * 1.8], 0.02, '#ffd860'))]));
  addMole(g, a, [5.2, 10, 0.9], -0.4, 0, 'wave');
  addMole(g, a, [1, 10, 0.8], 0.6, 1, 'none', [paint(put(box(0.3, 0.2, 0.3), [0, -0.46, 0.1]), '#e0c090')]);
  lamps(g, a, [[0.1, 10, 0.2, 2], [5.4, 10, 3.6, 2], [0.1, 10, 6.6, 1.8]]);
  mountain(g, a, r);
}
function tunnel(g, a, r) {
  const frame = [], lp = [];
  track(g, P.cart1[0], P.cart1[1]);
  // 木組み。柱は奥を高く、手前は低く
  for (let z = 19.4; z < 36; z += 2.8) {
    const y = z > 28 ? 6.2 : 7;
    frame.push(stick([-0.35, y - 1, z], [-0.35, y + 2.7, z], 0.17, '#9a6236'), stick([-0.35, y + 2.7, z], [1.3, y + 3.1, z], 0.14, '#b07844'), stick([-0.35, y + 1.9, z], [0.7, y + 2.95, z], 0.08, '#7a4a2a'), stick([z > 28 ? 7.35 : 6.35, y - 1, z], [z > 28 ? 7.35 : 6.35, y + 0.7, z], 0.15, '#9a6236'));
    lp.push([-0.3, y + 0.2, z + 1.2, 1.7]);
  }
  g.add(joined(frame)); lamps(g, a, lp);
  // 床に敷いた線路と、こぼれた原石
  const bed = [];
  for (const [x, y, z0, z1] of [[3, 7, 19, 25], [3, 6.2, 29, 35.6], [5.8, 6.2, 36.5, 44]]) {
    for (const s of [-0.5, 0.5]) bed.push(stick([x + s, y + 0.015, z0], [x + s, y + 0.015, z1], 0.035, '#d8e0f0'));
    for (let z = z0 + 0.3; z < z1; z += 0.7) bed.push(paint(put(box(1.5, 0.02, 0.22), [x, y + 0.008, z]), '#5a3420'));
  }
  g.add(joined(bed));
  // 切れた線路
  g.add(joined([...[-0.66, 0.66].flatMap((s) => [stick([3 + s, 6.8, 26.9], [3 + s * 1.4, 6.0, 27.9], 0.07, '#c8d0e0'), stick([3 + s, 6.8, 24], [3 + s, 6.8, 26.9], 0.07, '#c8d0e0')]), ...[24.4, 25.2, 26, 26.7].map((z) => stick([1.95, 6.72, z], [4.05, 6.72, z], 0.08, '#8a5a34'))]));
  const wall = [];
  for (let z = 8; z < 46; z += 1.6) for (let k = 0; k < 4; k++) wall.push([-3.6 - r() * 1.6 - (k > 2 ? 1 : 0), 1 + k * 2.6 + r(), z + r(), 1.5 + r(), 1.7 + r(), 1.4 + r()]);
  rocks(g, r, wall);
  // 壁の中の宝石
  const gem = [];
  for (let i = 0; i < 110; i++) gem.push([-2.6 + r() * 0.8, 3 + r() * 9, 9 + r() * 36, [r() * 3, r() * 3, r() * 3], [1, 1.5, 1], ['#ff5a9a', '#40e0d0', '#ffd040', '#90a0ff'][i % 4]]);
  g.add(inst(new THREE.OctahedronGeometry(0.16), new THREE.MeshPhysicalMaterial({ roughness: 0.05, metalness: 0.6, emissive: lin('#705080'), emissiveIntensity: 0.6, flatShading: true }), gem));
  bats(g, a, [[-0.1, 9.4, 21.2], [0.5, 9.7, 24], [0.2, 9.5, 26.8], [0.3, 9.0, 29.8]]);
  // 壁の根と、道の手前の下に生えた鉱脈の結晶
  crystals(g, [...[10, 15, 21.5, 27, 32.5, 38].map((z, i) => [-1.9, 3.2 + (i % 3) * 0.9, z, 2.4 + (i % 2) * 1.2, 0.42, ['#40e0d0', '#ff5ac0', '#ffc040', '#9878ff'][i % 4], 0.12, -0.35]), ...[13, 20, 26.5, 33].map((z, i) => [9 + (i % 2), 0.2, z, 2.6 + (i % 2), 0.5, ['#ffc040', '#9878ff', '#40e0d0', '#ff5ac0'][i % 4], 0.1, 0.25])]);
  addMole(g, a, [-1.3, 6.9, 20.8], 1.1, 2, 'work', [stick([0, -0.34, 0], [0, -0.3, 0.5], 0.035, '#8a5a34'), paint(put(box(0.4, 0.08, 0.1), [0, -0.3, 0.52]), '#c8d0e0')]);
  g.add(joined([paint(put(box(1.4, 0.5, 1.4), [-1.3, 6.6, 20.8]), '#8a5a3a'), paint(put(box(1.2, 0.3, 1.2), [-1.4, 6.0, 34]), '#8a5a3a')]));
  // 手押し車の番
  addMole(g, a, [-0.9, 6.3, 40], 1.57, 3, 'wave');
}
function hall(g, a, r) {
  track(g, P.cart2[0], P.cart2[1], true);
  const list = [], col = ['#a060ff', '#ff5ac0', '#30d8e8', '#ffb030', '#6080ff', '#c878ff'];
  // 奥の大結晶。柱ほど
  [[9, 33, 11, 2.2, 0, 0.12, -0.1], [13.5, 36, 9, 1.8, 2, -0.08, 0.14], [17.5, 33.5, 12.5, 2.5, 1, 0.05, 0.08], [22, 35.5, 8.5, 1.7, 3, -0.16, -0.06], [26, 31, 11.5, 2.3, 4, 0.1, -0.12], [31, 35, 9, 1.9, 5, -0.06, -0.18], [19, 27.5, 13, 2.4, 0, -0.1, 0.05], [34, 41, 7.5, 1.5, 2, 0.1, 0.2], [11, 27, 9, 1.7, 3, 0.2, 0]]
    .forEach(([x, z, h, w, c, tx, tz]) => list.push([x, -1, z, h, w, col[c], tx, tz]));
  // 線路のすぐ奥に、橋より高くそびえる色ちがいの結晶
  [[9.5, 38.6, 9, 1.1, 1, 0.14, -0.08], [12.6, 39.4, 10.5, 1.35, 2, -0.06, 0.05], [15.8, 38, 12, 1.6, 0, 0.04, -0.14], [18.8, 39.6, 9.6, 1.2, 3, -0.12, -0.04], [21.6, 37.6, 11, 1.4, 4, 0.1, -0.1]]
    .forEach(([x, z, h, w, c, tx, tz]) => list.push([x, -2.4, z, h, w, col[c], tx, tz]));
  // 橋の下と手前の低い結晶
  for (let i = 0; i < 34; i++) { const x = 9 + r() * 14, z = r() < 0.5 ? 38 + r() * 3.6 : 45.5 + r() * 9; list.push([x, -2.4, z, 1.4 + r() * (z > 45 ? 2.8 : 3.6), 0.5 + r() * 0.6, col[i % 6], r() * 0.6 - 0.3, r() * 0.6 - 0.3]); }
  crystals(g, list);
  const floorRocks = [];
  for (let i = 0; i < 60; i++) floorRocks.push([8 + r() * 24, -3 - r(), 28 + r() * 28, 1.5 + r(), 1.2, 1.5 + r()]);
  rocks(g, r, floorRocks, ['#9878b8', '#705890', '#584878']);
  const dust = [];
  for (let i = 0; i < 160; i++) dust.push(8 + r() * 24, r() * 10, 28 + r() * 24);
  const m = points(g, dust, '#f0d0ff', 5, 0.8); a.push((t) => { m.opacity = 0.55 + Math.sin(t * 2.2) * 0.3; });
  // 水晶の中のあひる
  const duck = joined([paint(put(orb(0.34, 12, 9), [0, 0, 0], null, [1.2, 0.9, 1]), '#ffd820'), paint(put(orb(0.22, 10, 8), [0.25, 0.34, 0.1]), '#ffd820'), paint(put(cone(0.09, 0.24), [0.46, 0.32, 0.18], [0, -0.4, -1.57]), '#ff8020'), ...[-1, 1].map((s) => paint(put(orb(0.04, 6, 4), [0.36, 0.42, 0.1 + s * 0.13]), '#201020'))]);
  duck.position.set(32.2, 6.4, 41.5); duck.rotation.y = -0.8; g.add(duck);
  const shell = fx(new THREE.Mesh(crystalGeo(), new THREE.MeshPhysicalMaterial({ color: '#c8f4ff', transparent: true, opacity: 0.3, roughness: 0.02, depthWrite: false, clearcoat: 1, flatShading: true }))); shell.position.set(32.2, 5, 41.5); shell.scale.set(1.6, 2.1, 1.6); g.add(shell);
  crystals(g, [[33, -1, 40.4, 6, 1.6, '#60b0d0']]);
  a.push((t) => { duck.position.y = 6.4 + Math.sin(t * 1.4) * 0.1; });
  // 水晶を磨くもぐら
  addMole(g, a, [23.6, 5, 38.4], 0.5, 2, 'work', [paint(put(box(0.3, 0.06, 0.3), [0, -0.44, 0.06]), '#fff0f4')]);
  addMole(g, a, [30.3, 5, 38.4], -0.3, 1, 'wave');
  g.add(joined([paint(put(box(8, 0.4, 0.8), [27, 4.6, 38.6]), '#8a5a7a')]));
  lamps(g, a, [[23.2, 5, 39.3, 1.8], [30.6, 5, 39.3, 1.8], [23.1, 5, 47.6, 1.6]], '#e8a0ff');
}
function chute(g, a, r) {
  water(g, streamGeo(P.stream, 55.8, 76, 0.05), a, 0.5, '#38c8d0', 0.42);
  const wall = [];
  for (let z = 50; z < 76; z += 1.7) for (let k = 0; k < 3; k++) wall.push([20 - r() * 2 - k * 0.8, -1 + k * 2.4 + r(), z + r(), 1.5 + r(), 1.6 + r(), 1.4 + r()]);
  for (let i = 0; i < 46; i++) wall.push([24 + r() * 6, -1.5 - r() * 2 + (70 - 56) * 0, 56 + r() * 20, 1.2 + r() * 0.6, 1.2, 1.2 + r()]);
  rocks(g, r, wall, ['#7ab0b8', '#5a8898', '#90a8c0']);
  const pool = new THREE.PlaneGeometry(14, 26).rotateX(-Math.PI / 2).translate(25, -2.6, 66); water(g, pool, a, 0.08, '#1a5a70', 0.85);
  // 水車
  const wheel = new THREE.Group(), l = [];
  for (const s of [-0.6, 0.6]) l.push(paint(put(ring(2.6, 0.12, 6, 32), [s, 0, 0], [0, Math.PI / 2, 0]), '#b07844'));
  for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; l.push(stick([0, 0, 0], [0, Math.cos(q) * 2.6, Math.sin(q) * 2.6], 0.08, '#8a5a34'), paint(put(box(1.3, 0.1, 0.55), [0, Math.cos(q) * 2.75, Math.sin(q) * 2.75], [q, 0, 0]), '#c89058')); }
  l.push(paint(put(pole(0.3, 0.3, 1.8, 10), [0, 0, 0], [0, 0, Math.PI / 2]), '#e8b040'));
  wheel.add(joined(l)); wheel.position.set(22.6, 2.4, 63); g.add(wheel); a.push((t) => { wheel.rotation.x = t * 0.9; });
  g.add(joined([stick([21.6, -2.6, 63], [21.6, 2.4, 63], 0.2, '#7a4a2a'), stick([23.6, -2.6, 63], [23.6, 2.4, 63], 0.14, '#7a4a2a'), paint(put(box(0.9, 0.5, 6), [22.4, 5.4, 59.8]), '#8a5a34'), paint(put(box(0.6, 0.08, 6), [22.4, 5.68, 59.8]), '#58d0e0')]));
  const fall = new THREE.PlaneGeometry(0.6, 1.8).rotateY(Math.PI / 4).translate(22.5, 4.6, 63); water(g, fall, a, 2.2, '#80e8f0', 0.6);
  addMole(g, a, [23.6, 4.1, 69], 1.4, 2, 'work', [paint(put(pole(0.22, 0.18, 0.08, 14), [0, -0.46, 0.2]), '#c8a060')]);
  g.add(joined([paint(put(box(1.2, 0.3, 1.2), [23.6, 3.9, 69]), '#6a8a90'), paint(put(box(1.2, 8, 1.2), [23.6, -0.2, 69]), '#4a6a78')]));
  lamps(g, a, [[24.4, 4.8, 57, 1.8], [23.4, 4.0, 66, 1.8], [24.3, 3.6, 73, 1.8]], '#80ffe0');
  crystals(g, [[21, -1, 56, 4, 0.9, '#30d8e8'], [23, -2, 72, 3.4, 0.8, '#40e0a0'], [31, -2.5, 61, 2.4, 0.6, '#30d8e8'], [31.5, -2.5, 70, 2, 0.6, '#6080ff']]);
}
// 四角い床のふちを回る点と、外向きの向き
const rim = (x0, z0, w, d, step) => {
  const out = [];
  for (let x = x0; x <= x0 + w + 0.01; x += step) out.push([x, z0, 0, -1], [x, z0 + d, 0, 1]);
  for (let z = z0 + step / 2; z < z0 + d; z += step) out.push([x0, z, -1, 0], [x0 + w, z, 1, 0]);
  return out;
};
function sorting(g, a, r) {
  // ゆれるふるい
  const sieve = new THREE.Group(), l = [];
  for (const s of [-1, 1]) l.push(paint(put(box(0.16, 0.5, 3), [s * 1.1, 0, 0]), '#b07844'), paint(put(box(2.3, 0.5, 0.16), [0, 0, s * 1.5]), '#b07844'));
  for (let i = -3; i <= 3; i++) l.push(paint(put(box(0.07, 0.07, 3), [i * 0.3, -0.2, 0]), '#c8d0e0'));
  for (let i = 0; i < 26; i++) l.push(paint(put(new THREE.OctahedronGeometry(0.12 + r() * 0.12), [r() * 1.8 - 0.9, r() * 0.14 - 0.08, r() * 2.6 - 1.3]), ['#ff5a9a', '#40e0d0', '#ffd040', '#a080ff'][i % 4]));
  sieve.add(joined(l)); sieve.position.set(22.2, 4.2, 78.5); g.add(sieve); a.push((t) => { sieve.position.z = 78.5 + Math.sin(t * 9) * 0.14; sieve.rotation.z = Math.sin(t * 9) * 0.03; });
  addMole(g, a, [20.6, 3.6, 78.5], 1.57, 1, 'work');
  g.add(joined([paint(put(box(1, 0.4, 1), [20.6, 3.4, 78.5]), '#8a5a3a'), ...[[20.8, 77.4], [20.8, 79.6], [23.6, 77.4], [23.6, 79.6]].map(([x, z]) => stick([x, -2.6, z], [x, 4, z], 0.1, '#6a4028'))]));
  // ベルトの奥を流れる原石
  const belt = [];
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), new THREE.MeshPhysicalMaterial({ color: ['#ff5a9a', '#40e0d0', '#ffd040'][i % 3], emissive: lin(['#ff5a9a', '#40e0d0', '#ffd040'][i % 3]), emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.4, flatShading: true })); g.add(m); belt.push(m); }
  a.push((t) => belt.forEach((m, i) => { m.position.set(29 + (t * 1.2 + i * 0.6) % 5, 3.95, 76.3); m.rotation.y = t + i; }));
  g.add(joined([paint(put(box(5.2, 0.14, 0.7), [31.5, 3.6, 76.3]), '#4a4460'), ...[29.2, 31.5, 33.8].map((x) => paint(put(pole(0.3, 0.3, 3.3, 10), [x, 3.25, 78.5], [Math.PI / 2, 0, 0]), '#8a90a8')), ...[29.3, 33.7].flatMap((x) => [77.1, 79.9].map((z) => stick([x, -5, z], [x, 3.2, z], 0.11, '#6a4a60')))]));
  // 床のふちを濡れた石と板の端でくずし、下は岩の床
  const wet = [], ends = [];
  for (const [x0, z0, w, d] of [[24, 76, 5, 5], [34, 75, 4, 6]]) for (const [x, z, nx, nz] of rim(x0, z0, w, d, 0.85)) {
    if (x0 === 24 && x > 25 && x < 28.6 && z < 76.5) continue;
    const s = 0.35 + r() * r() * 1.25, o = s * 0.6 + r() * 0.5;
    wet.push(paint(put(new THREE.IcosahedronGeometry(1, 0), [x + nx * o, 2.7 - r() * 0.8, z + nz * o], [r() * 0.5, r() * 3, r() * 0.5], [s, s * 0.55, s * (0.7 + r() * 0.6)]), ['#3a6870', '#2c5058', '#4a7c80', '#54606c'][wet.length % 4]));
    if (r() < 0.45) { const out = 0.5 + r() * 0.8; ends.push(paint(put(box(nx ? out : 0.55, 0.12, nz ? out : 0.55), [x + nx * out / 2, 3.5 - r() * 0.05, z + nz * out / 2]), ['#b8854c', '#9c6c40'][ends.length % 2])); }
  }
  for (let z = 56; z < 76; z += 0.9) { const [x, y, , hw] = rowAt(P.stream, z); for (const d of [-1, 1]) { const s = 0.5 + r() * 0.55; wet.push(paint(put(new THREE.IcosahedronGeometry(1, 1), [x + d * (hw + 0.35 + r() * 0.3), y - 0.45, z + r() * 0.4], [0, r() * 3, 0], [s, s * 0.65, s]), ['#4a8088', '#38606c', '#6aa0a0'][wet.length % 3])); } }
  for (let i = 0; i < 110; i++) { const s = 0.8 + r() * 1.1; wet.push(paint(put(new THREE.IcosahedronGeometry(1, 0), [20 + r() * 21, -2.6 + r() * 1.6, 73 + r() * 9], [r(), r() * 3, r()], [s, s * 0.6, s]), ['#2c5058', '#3a6a70', '#244048'][i % 3])); }
  g.add(joined(wet, std('wetstone', { vertexColors: true, roughness: 0.18, clearcoat: 1, flatShading: true })), joined(ends));
  // 昇降機の滑車とおもり
  const [a0, b0] = P.lift, fr = [];
  for (const s of [-1.4, 1.4]) fr.push(stick([a0[0] + s, -2, 81.6], [a0[0] + s, 6.6, 81.6], 0.14, '#8a5a34'));
  fr.push(stick([34.4, 6.5, 81.6], [37.8, 6.5, 81.6], 0.14, '#8a5a34'), stick([36, 6.5, 81.6], [36, 6.5, 82.6], 0.1, '#8a5a34'));
  g.add(joined(fr));
  const gear = joined([paint(ring(0.55, 0.1, 6, 20), '#e8b040'), ...[0, 1, 2].map((i) => paint(put(box(1.05, 0.08, 0.08), [0, 0, 0], [0, 0, i * Math.PI / 3]), '#c88a30'))]); gear.position.set(36, 6.5, 81.9); g.add(gear);
  const weight = joined([paint(put(pole(0.45, 0.55, 0.9, 10), [0, 0, 0]), '#6a7088'), paint(put(ring(0.18, 0.05), [0, 0.55, 0]), '#e8b040')]); g.add(weight);
  const rope = new THREE.Mesh(pole(0.035, 0.035, 1, 5), std('rope', { color: '#e8d0a0', roughness: 1 })); g.add(rope);
  return { gear, weight, rope };
}
const STARK = { v: 0 };
function lake(g, a, r, world) {
  const L = P.lake;
  water(g, new THREE.PlaneGeometry(L.w, L.d).rotateX(-Math.PI / 2).translate(L.x + L.w / 2, L.y, L.z + L.d / 2), a, 0.05, '#1a4ab8', 0.8);
  water(g, new THREE.PlaneGeometry(10, 26).rotateX(-Math.PI / 2).translate(36, L.y - 0.04, 93), a, -0.04, '#2050c0', 0.7);
  // 岸は丸い石の棚が段になって水に下りる
  const shelf = [], stone = (x, y, z, s, t, c) => shelf.push([x, y, z, [0, r() * 3, 0], [s, t, s * (0.8 + r() * 0.3)], c]);
  for (const [x0, z0, w, d] of [[32, 83, 8, 7], [32, 93, 8, 9]]) {
    for (const [x, z, nx, nz] of rim(x0, z0, w, d, 1)) {
      const gap = (nz > 0 && z0 === 83) || (nz < 0 && z0 === 93) || (nx > 0 && z0 === 93 && z > 95.5 && z < 100.5);
      stone(x + nx * 0.3, 0.3 + r() * 0.2, z + nz * 0.3, 0.7 + r() * 0.35, 0.36, ['#7088c0', '#8898d0', '#5a6ca8'][shelf.length % 3]);
    }
    // 角と辺から丸い石棚が張り出す
    for (const [dx, dz, q, y] of [[0, 0, 2.1, 0.2], [1, 0.1, 1.5, -0.1], [1.05, 0.55, 2.4, -0.35], [1, 1, 1.7, 0.15], [0.05, 0.95, 2.2, -0.2], [-0.05, 0.4, 1.8, -0.4], [0.5, 1.12, 1.2, -0.5]]) {
      const x = x0 + dx * w, z = z0 + dz * d;
      if ((z0 === 83 && dz > 0.9) || (z0 === 93 && (dz < 0.2 || dx > 0.9))) continue;
      stone(x + (dx - 0.5) * q, y, z + (dz - 0.5) * q, q, 0.42, '#5870b0');
      for (let i = 0; i < 4; i++) { const k = r() * TAU; stone(x + (dx - 0.5) * q + Math.cos(k) * q, y - 0.3, z + (dz - 0.5) * q + Math.sin(k) * q, 0.4 + r() * 0.6, 0.3, ['#465488', '#687cb4'][i % 2]); }
    }
    for (let x = x0 + 1; x < x0 + w; x += 2) for (let z = z0 + 1; z < z0 + d; z += 2) stone(x, -1.2, z, 1.7, 1.2, '#384878');
  }
  g.add(inst(orb(1, 9, 6), std('shelf', { roughness: 0.2, clearcoat: 1, flatShading: true, emissive: lin('#0c1438') }), shelf, true));
  // 水面に映る、光る天井。見る向きに長く伸びる
  const skyMap = repeat('ceiling', 1.5, 2), skyMat = new THREE.MeshBasicMaterial({ map: skyMap, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  g.add(fx(new THREE.Mesh(new THREE.PlaneGeometry(30, 34).rotateX(-Math.PI / 2).translate(36, L.y + 0.05, 94), skyMat)));
  a.push((t) => { skyMat.opacity = 0.45 + STARK.v * 0.55; skyMap.offset.set(Math.sin(t * 0.3) * 0.01, Math.cos(t * 0.23) * 0.01); });
  const glint = [];
  for (let i = 0; i < 150; i++) glint.push([L.x + r() * 18, L.y + 0.07, L.z + r() * L.d, [0, Math.PI / 4, 0], [0.3 + r() * 0.6, 1, 1.8 + r() * 4], ['#60d8ff', '#a080ff', '#ff80d0', '#ffd870', '#60ffd0', '#80a0ff'][i % 6]]);
  const gm = glowMat('#ffffff', 0.3); glint.length = 70; g.add(fx(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), gm, glint)));
  a.push((t) => { gm.opacity = 0.34 + STARK.v * 0.5 + Math.sin(t * 1.7) * 0.05; });
  rocks(g, r, Array.from({ length: 30 }, (_, i) => [41.6 + r() * 1.6, -3.4 + (i % 2) * 1.4, 80 + i * 1.0, 1.2 + r() * 0.5, 1.3, 1.2 + r() * 0.5]), ['#6a5078', '#8a5a68']);
  // 鍾乳石と石筍
  const st = [];
  for (let i = 0; i < 44; i++) { const x = 19 + r() * 9, z = 82 + r() * 24, h = 1.6 + r() * 3.4; st.push([x, -0.4 + h / 2, z, [0, r() * 3, 0], [0.5 + r() * 0.6, h, 0.5 + r() * 0.6], ['#8aa0d8', '#6a80c0', '#a8b8e8'][i % 3]]); }
  const ledge = [];
  for (let i = 0; i < 13; i++) {
    const x = 16 + r() * 3, z = 81 + i * 2 + r(), y = 7.5 + r() * 1.5; ledge.push([x, y, z, 1.6, 0.9, 1.6]);
    for (let k = 0; k < 3; k++) { const h = 0.9 + r() * 2.4; st.push([x + r() * 1.6 - 0.4, y - 0.4 - h / 2, z + r() * 1.6 - 0.8, [Math.PI, r() * 3, 0], [0.3 + r() * 0.35, h, 0.3 + r() * 0.35], ['#8aa0d8', '#6a80c0', '#a8b8e8'][k]]); }
  }
  rocks(g, r, ledge, ['#5868a0', '#485488']);
  g.add(inst(cone(0.6, 1, 7), std('stal', { roughness: 0.25, clearcoat: 1, flatShading: true, emissive: lin('#0c1438') }), st, true));
  rocks(g, r, Array.from({ length: 40 }, (_, i) => [15 - r() * 2, -1 + (i % 4) * 2.4, 80 + r() * 28, 2 + r(), 2, 2 + r()]), ['#6a80c0', '#506098', '#8090c8']);
  // 灯り台
  const flames = P.lamps.map(([x, y, z]) => {
    g.add(joined([paint(put(pole(0.3, 0.45, 0.5, 10), [x, y + 0.25, z - 0.85]), '#c8b080'), paint(put(pole(0.1, 0.1, 0.9), [x, y + 0.9, z - 0.85]), '#8a6a40'), paint(put(pole(0.42, 0.2, 0.3, 12), [x, y + 1.45, z - 0.85]), '#e8b040'), paint(put(ring(0.5, 0.06), [x, y + 0.05, z], [Math.PI / 2, 0, 0]), '#ffe080')]));
    const f = new THREE.Mesh(orb(0.24, 10, 8), lit('#ffd870', 0)); f.position.set(x, y + 1.75, z - 0.85); f.scale.y = 1.4; g.add(f);
    const h = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), glowMat('#ffc860', 0))); h.position.set(x, y + 1.75, z - 0.85); h.rotation.y = Math.PI / 4; g.add(h);
    return { f, h };
  });
  // 天井の宝石の星空と、水への映り
  const sky = [], big = [], refl = [];
  for (let i = 0; i < 1100; i++) { const x = 14 + r() * 19, y = -0.2 + r() * r() * 12, z = 80 + r() * 28; (i % 9 ? sky : big).push(x, y, z); }
  for (let i = 0; i < 240; i++) refl.push(L.x + r() * 14, L.y + 0.06, L.z + r() * L.d);
  const s0 = points(g, sky, '#d8e4ff', 6, 0), s1 = points(g, big, '#fff0b0', 18, 0), s2 = points(g, refl, '#e0f0ff', 19, 0);
  const s3 = points(g, refl.filter((_, i) => i % 24 < 3), '#ffd870', 40, 0), s4 = points(g, refl.filter((_, i) => i % 33 >= 6 && i % 33 < 9), '#ff90d8', 32, 0);
  let lift0 = -1;
  const beams = P.lamps.map(([x, y, z]) => { const m = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.2, 9, 14, 1, true), glowMat('#ffd890', 0, { map: null }))); m.position.set(x - 2.4, y + 5.8, z - 3.2); m.rotation.set(-0.45, 0, 0.34); g.add(m); return m; });
  a.push((t, w) => {
    const n = w.st.lit ? w.st.lit.filter(Boolean).length / 2 : 0;
    if (!n) lift0 = -1; else if (lift0 < 0) lift0 = w.t;
    STARK.v = n ? n * clamp((w.t - lift0) / 1.2 + 0.3) : 0;
    flames.forEach(({ f, h }, i) => { const on = w.st.lit && w.st.lit[i]; f.material.emissiveIntensity = on ? 6 + Math.sin(t * 9 + i) : 0.15; h.material.opacity = on ? 0.6 : 0; beams[i].material.opacity = on ? 0.07 : 0; });
    s0.opacity = 0.12 + STARK.v * 0.88; s1.opacity = STARK.v * (0.75 + 0.25 * Math.sin(t * 3)); s2.opacity = STARK.v * 0.9; s3.opacity = STARK.v * (0.7 + 0.3 * Math.sin(t * 2.2)); s4.opacity = STARK.v * (0.7 + 0.3 * Math.sin(t * 2.7 + 2));
  });
  crystals(g, [[22, -1, 88, 5, 1.2, '#6080ff'], [24, -1, 98, 6.5, 1.5, '#40c0ff'], [20, -1, 104, 4, 1.1, '#a060ff'], [30, -1.5, 106, 2.5, 0.8, '#40c0ff']]);
  // 大づちの番
  addMole(g, a, [34.3, 1, 87.3], 1.2, 0, 'wave', null, 1.25);
}
function express(g, a, r) {
  const map = repeat('lava', 3, 2.5);
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(36, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#300', emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.95, roughness: 1 }));
  lava.position.set(56, -4.6, 96); g.add(lava); a.push((t) => { map.offset.set(-t * 0.06, Math.sin(t * 0.3) * 0.05); });
  const bub = Array.from({ length: 14 }, () => [42 + r() * 28, 88 + r() * 24, r()]), bm = new THREE.InstancedMesh(dome(0.5, 10, 4), lit('#ffb030', 2.2), bub.length), o = new THREE.Object3D(); g.add(bm);
  a.push((t) => { bub.forEach(([x, z, p], i) => { const k = (t * 0.45 + p) % 1; o.position.set(x, -4.6, z); o.scale.setScalar(k < 0.85 ? k * 1.3 : 0.01); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); }); bm.instanceMatrix.needsUpdate = true; });
  const heat = []; for (let i = 0; i < 90; i++) heat.push(40 + r() * 32, -4 + r() * 6, 90 + r() * 20);
  const hm = points(g, heat, '#ffb040', 6, 0.9); a.push((t) => { hm.opacity = 0.6 + Math.sin(t * 5) * 0.3; });
  const wall = [];
  for (let x = 45; x < 72; x += 1.8) for (let k = 0; k < 3; k++) wall.push([x + r(), -5.2 + k * 2.3 + r(), 89 - r() * 2 - k, 1.5 + r(), 1.7 + r(), 1.5 + r()]);
  rocks(g, r, wall, ['#d86858', '#a84858', '#e88860']);
  // 急行の下の脚
  const legs = [];
  for (const [x, y, z] of P.express) legs.push(stick([x, y - 0.4, z - 1.4], [x, -5, z - 1.8], 0.16, '#8a5030'), stick([x, y - 0.4, z + 1.4], [x, -5, z + 1.8], 0.16, '#8a5030'), stick([x, y - 0.6, z - 1.5], [x, -3, z + 1.6], 0.07, '#a86a3a'), stick([x, y - 0.4, z - 1.6], [x, y - 0.4, z + 1.6], 0.14, '#a86a3a'));
  g.add(joined(legs));
  // 溶けた川でマシュマロを焼く
  g.add(joined([paint(put(pole(1.2, 1.5, 6, 9), [52, -3.6, 93.5]), '#7a3848')]));
  addMole(g, a, [52, -0.6, 93.4], 0, 3, 'none', [stick([0, -0.34, 0], [0, -0.5, 1.1], 0.03, '#8a5a34'), paint(put(pole(0.14, 0.14, 0.22, 10), [0, -0.5, 1.12]), '#fff6ec'), paint(put(orb(0.1, 8, 6), [0, -0.55, 1.15], null, [1.2, 0.6, 1.2]), '#d88a40')]);
  lamps(g, a, [[66.6, -1, 96.2, 1.8], [72.6, -1, 96.2, 1.8]]);
}
function village(g, a, r) {
  const l = [], win = [];
  const house = (x, z, y, w, h, wall, roof) => {
    l.push(paint(put(box(w, h, w * 0.8), [x, y + h / 2, z]), wall), paint(put(cone(w * 0.82, h * 0.75, 4), [x, y + h + h * 0.37, z], [0, Math.PI / 4, 0], [1, 1, 0.85]), roof), paint(put(box(0.3, 0.8, 0.3), [x + w * 0.25, y + h * 1.6, z]), '#8a5a4a'));
    for (const dx of [-w * 0.22, w * 0.22]) win.push([x + dx, y + h * 0.55, z + w * 0.41]);
    win.push([x + w * 0.51, y + h * 0.55, z, [0, Math.PI / 2, 0]]);
    l.push(paint(put(box(w * 0.2, h * 0.4, 0.06), [x, y + h * 0.2, z + w * 0.4]), '#6a3a2a'));
  };
  house(81, 90, -3.2, 2.4, 2, '#f4dcc0', '#c84a4a'); house(85, 88.4, -3.2, 2, 2.6, '#f0c8a0', '#4a7ab0'); house(90, 90.4, -3.2, 2.6, 1.8, '#fff0d8', '#d87a30'); house(95.5, 88.6, -3.2, 2.2, 3, '#f4dcc0', '#8a4a8a'); house(101, 89.6, -3.2, 2.8, 2.2, '#f0c8a0', '#c84a4a'); house(107, 90.6, -3.2, 2.2, 1.8, '#fff0d8', '#4a9a7a');
  g.add(joined(l));
  g.add(inst(box(0.45, 0.5, 0.06), lit('#ffd060', 2.6), win.map(([x, y, z, rot]) => [x, y, z, rot])));
  g.add(joined([paint(put(box(34, 0.8, 8), [92, -3.75, 89.6]), '#7a9a48'), paint(put(box(10, 0.8, 10.4), [84, -3.5, 98]), '#8a6a48'), paint(put(box(9.4, 0.8, 10.4), [101.5, -3.5, 98]), '#8a6a48')]));
  // 地面の草むらと花、土の上の小石
  const tuft = [], bloom = [], pebble = [];
  for (let i = 0; i < 420; i++) { const x = 75 + r() * 34, z = 85.8 + r() * 7.6, k = 0.7 + r() * 0.7; (i % 4 ? tuft : bloom).push([x, -3.35 + 0.12 * k, z, [r() * 0.3, r() * 3, r() * 0.3], [k, k, k], i % 4 ? ['#a8c050', '#5a8038', '#c8b848'][i % 3] : ['#fff0d0', '#ff7080', '#ffd040', '#c080ff'][(i >> 2) % 4]]); }
  for (const x0 of [79.2, 96.9]) for (let i = 0; i < 90; i++) { const z = i % 2 ? 93 + r() * 2.4 : 100.8 + r() * 2.2, k = 0.5 + r(); pebble.push([x0 + r() * 9.2, -3.08, z, [r(), r() * 3, r()], [k, k * 0.6, k], ['#c8a880', '#6a4a38', '#a88868'][i % 3]]); }
  const soft = std('leaf', { roughness: 0.8, flatShading: true });
  g.add(inst(cone(0.14, 0.34, 4), soft, tuft), inst(orb(0.09, 6, 4), soft, bloom), inst(new THREE.IcosahedronGeometry(0.16, 0), soft, pebble));
  // 石の橋のアーチと、下の小川
  const br = [];
  for (const z of [96.4, 99.6]) { br.push(paint(put(new THREE.TorusGeometry(2.5, 0.45, 6, 20, Math.PI), [93, -5.8, z]), '#c8a890'), paint(put(box(8.4, 0.3, 0.4), [93, -3.25, z]), '#e0c4a0')); }
  for (let x = 89.4; x < 97; x += 1.2) br.push(paint(put(box(0.3, 0.5, 0.3), [x, -2.8, 96.3]), '#e0c4a0'));
  g.add(joined(br));
  water(g, new THREE.PlaneGeometry(7.6, 24).rotateX(-Math.PI / 2).translate(93, -5.4, 98), a, 0.25, '#e88860', 0.8);
  // 橋の下の谷。畑と川と森
  const field = [];
  for (let x = 72; x < 140; x += 6) for (let z = 66; z < 150; z += 6) {
    if (Math.abs(z - x - 6) < 3.4) continue;
    field.push(paint(put(box(5.6, 1 + r() * 1.2, 5.6), [x + r() * 0.6, -13 + r() * 0.5, z + r() * 0.6]), ['#8aa848', '#c8a040', '#6a9050', '#b87048', '#a0b050'][Math.floor(r() * 5)]));
  }
  for (let i = 0, n = field.length; i < n; i += 2) {
    const p = field[i]; p.computeBoundingBox(); const b = p.boundingBox;
    for (let k = 1; k < 6; k++) field.push(paint(put(box(0.3, 0.18, 5), [b.min.x + k * 0.93, b.max.y, (b.min.z + b.max.z) / 2]), k % 2 ? '#e8d070' : '#5a7a3a'));
  }
  g.add(joined(field));
  water(g, new THREE.PlaneGeometry(9, 130).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(103, -12.2, 109), a, 0.15, '#f09870', 0.95);
  const wood = [], trunk = [];
  for (let i = 0; i < 220; i++) { const x = 72 + r() * 66, z = 66 + r() * 80, k = 0.6 + r() * 0.8; if (Math.abs(z - x - 6) < 6) continue; wood.push([x, -11.4 + k, z, [r(), r() * 3, r()], [k, k * 1.3, k], ['#e8703a', '#f0b040', '#c85848', '#5a8850'][i % 4]]); }
  g.add(inst(new THREE.IcosahedronGeometry(1, 0), std('leaf', { roughness: 0.8, flatShading: true }), wood));
  // 木
  const tr = [], leaf = [];
  for (let i = 0; i < 26; i++) { const x = 76 + r() * 36, z = r() < 0.6 ? 84 + r() * 3.6 : 105 + r() * 5, s = 0.6 + r() * 0.5; if (z > 104 && x > 92 && x < 100) continue; tr.push([x, -3 + s * 0.5, z, null, [s, s, s]]); leaf.push([x, -3 + s * 1.7, z, [r(), r() * 3, r()], [s, s * 1.1, s], ['#e8703a', '#f0a040', '#c85848', '#88a848'][i % 4]]); }
  g.add(inst(pole(0.14, 0.2, 1), std('trunk', { color: '#8a5a3a' }), tr, true), inst(new THREE.IcosahedronGeometry(0.95, 0), std('leaf', { roughness: 0.8, flatShading: true }), leaf, true));
  // 旗の綱と提灯
  const flags = [], lan = [];
  for (const [x0, x1, z, y] of [[79, 89, 93, 0.4], [89, 97, 96.2, -0.2], [97, 106, 93, 0.6]]) {
    flags.push(stick([x0, -3, z], [x0, y + 0.2, z], 0.08, '#8a5a34'), stick([x1, -3, z], [x1, y + 0.2, z], 0.08, '#8a5a34'));
    for (let i = 0; i <= 16; i++) { const k = i / 16, x = x0 + (x1 - x0) * k, yy = y - Math.sin(k * Math.PI) * 0.6; if (i < 16) flags.push(stick([x, yy, z], [x0 + (x1 - x0) * (k + 1 / 16), y - Math.sin((k + 1 / 16) * Math.PI) * 0.6, z], 0.015, '#6a4a3a')); if (i % 3 === 1) lan.push([x, yy - 0.3, z, null, [1, 1.25, 1], ['#ff7040', '#ffd050', '#ff5a80'][i % 3 === 1 ? (i / 3 | 0) % 3 : 0]]); else flags.push(paint(put(cone(0.18, 0.38, 3), [x, yy - 0.2, z], [Math.PI, 0, 0]), ['#e85a4a', '#38a0c0', '#ffd050', '#70b860'][i % 4])); }
  }
  g.add(joined(flags));
  const lm = new THREE.MeshStandardMaterial({ roughness: 0.6 }); lm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 1.4;'); }; lm.customProgramCacheKey = () => 'lantern';
  g.add(inst(orb(0.2, 10, 7), lm, lan));
  // 祭りのひとたち
  [[81, -3, 93.4], [86.5, -3, 93.6], [99, -3, 93.6], [104.6, -3, 95], [104.4, -3, 101], [83, -3, 102.4]].forEach((p, i) => addMole(g, a, p, i > 3 ? 2.4 : 0.2, i, 'dance'));
  // 太鼓と屋台
  g.add(joined([paint(put(pole(0.6, 0.6, 0.8, 16), [101.8, -2.5, 93.8]), '#c8404a'), paint(put(pole(0.62, 0.62, 0.08, 16), [101.8, -2.06, 93.8]), '#fff0d0'), paint(put(box(2.4, 0.8, 1), [83.5, -2.6, 93.8]), '#a86a3a'), ...[82.4, 84.6].map((x) => stick([x, -3, 93.4], [x, -0.9, 93.4], 0.06, '#8a5a34')), ...Array.from({ length: 6 }, (_, i) => paint(put(box(0.45, 0.1, 1.4), [82.4 + i * 0.44, -0.8, 93.7], [0.35, 0, 0]), i % 2 ? '#fff0d8' : '#e85a4a')), ...Array.from({ length: 8 }, (_, i) => paint(put(orb(0.16, 8, 6), [82.6 + i * 0.26, -2.1, 93.9]), ['#ffb030', '#e85a4a', '#88c050'][i % 3]))]));
}
// はるか下の底。岩と原石、朝と夕の側は雪の峰と森
function depths(g, r) {
  const rock = [], gem = [];
  for (let x = -14; x < 114; x += 4.2) for (let z = -6; z < 118; z += 4.2) {
    if (x > 40 && x < 72 && z > 82) continue;
    if (x > 70 && z > 78) continue;
    const px = x + r() * 3, pz = z + r() * 3, h = 0.8 + r() * 2.6;
    // 引きの画で地層の縞に見えるよう、奥行きの帯ごとに色と高さを変える
    const band = Math.floor((px * 0.45 + pz + Math.sin(px * 0.13) * 6) / 11), tone = ['#d89870', '#6a4060', '#c87868', '#8a58c0', '#3a3468', '#38a0a8', '#284858', '#6a80d0', '#2a2c58', '#d85848', '#602830'][((band % 11) + 11) % 11];
    rock.push([px, -10 + r() * 1.2 + (band & 1) * 0.9, pz, [r() * 0.5, r() * 6, r() * 0.5], [1.9 + r() * 1.6, h * (band & 1 ? 1 : 0.6), 1.9 + r() * 1.6], tone]);
    if (r() < 0.5) gem.push([px + 1.6, -8.2 + r(), pz + 1, [r() * 0.8 - 0.4, r() * 6, r() * 0.8 - 0.4], [0.35 + r() * 0.3, 1 + r() * 1.6, 0.35 + r() * 0.3], ['#ff5ac0', '#40e0d0', '#ffc040', '#9878ff'][Math.floor(r() * 4)]]);
  }
  g.add(inst(new THREE.DodecahedronGeometry(1, 0), rockMat(), rock), inst(crystalGeo(), std('deepgem', { vertexColors: true, roughness: 0.1, metalness: 0.3, flatShading: true, emissive: lin('#806090') }), gem));
}
// ---- 締めの断面 ----
// 山を縦に割った一枚。本編から遠い所に置き、ゴールのあとにだけ見せる。x は右、y は上、z は手前
const CUT = { at: [60, -220, 60], w: 68, h: 46 };
// 洞 [x, y, 横の半径, 縦の半径, 奥の色]
const CAVES = { hall: [3, 8, 14, 5.6, '#8a48d8'], lake: [-13, -2.5, 14, 5, '#2a58c8'], fire: [3, -11.5, 17, 4.4, '#e85a18'] };
const sectionTex = () => canvasTex(1024, (g, s) => {
  const r = rng(61), X = (x) => (x / CUT.w + 0.5) * s, Y = (y) => (0.5 - y / CUT.h) * s;
  const path = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.closePath(); };
  g.clearRect(0, 0, s, s);
  const hill = [[-33, -23], [-32, -4], [-28, 4], [-26, 10], [-22, 14], [-18.5, 20], [-15, 16.5], [-11, 18.5], [-5, 14], [0, 16.5], [5, 13.5], [11, 14.5], [16, 8], [20, 2], [23, -7], [26, -23]];
  g.save(); path(hill); g.clip();
  ['#b8788a', '#8a5478', '#c07868', '#6a4478', '#4c3a70', '#3a5478', '#5a3458', '#8a3c40', '#4a2038'].forEach((c, i) => {
    const top = 24 - i * 5.2;
    g.fillStyle = c; path([[-34, -24], ...Array.from({ length: 35 }, (_, k) => [-34 + k * 2, top + Math.sin(k * 0.45 + i) * 1.1 + (r() - 0.5) * 0.7]), [34, -24]]); g.fill();
    g.strokeStyle = 'rgba(255,220,200,.4)'; g.lineWidth = 3; g.stroke();
  });
  for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? 'rgba(255,230,220,.2)' : 'rgba(30,10,40,.28)'; const x = r() * s, y = r() * s, q = 2 + r() * 9; g.beginPath(); g.ellipse(x, y, q, q * 0.6, r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 90; i++) { const x = r() * s, y = s * 0.2 + r() * s * 0.75, q = 3 + r() * 7; g.fillStyle = ['#ff7ac8', '#60f0e0', '#ffd060', '#b898ff'][i % 4]; path([[0, 1.6], [0.7, 0], [0, -1.6], [-0.7, 0]].map(([a, b]) => [(x + a * q) / s * CUT.w - CUT.w / 2, CUT.h / 2 - (y + b * q) / s * CUT.h])); g.fill(); }
  // 雪の頂
  g.fillStyle = '#fff0f0'; path([[-28, 9], [-22, 14], [-18.5, 21], [-15, 16.5], [-11, 19], [-5, 14], [0, 17], [5, 13.5], [11, 15], [15, 9], [11, 11.5], [8, 10], [4, 12], [0, 13], [-4, 10.5], [-8, 14], [-12, 13.5], [-15, 14], [-18.5, 16.5], [-21, 11.5], [-24, 11]]); g.fill();
  g.restore();
  g.lineJoin = 'round';
  // 洞は縁を明るく、奥ほど暗く
  for (const [x, y, rx, ry, c] of Object.values(CAVES)) {
    const edge = Array.from({ length: 30 }, (_, k) => { const a = k / 30 * TAU, q = 0.88 + r() * 0.24; return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]; });
    path(edge); g.strokeStyle = '#e8b0a8'; g.lineWidth = 17; g.stroke(); g.strokeStyle = '#3a1c38'; g.lineWidth = 7; g.stroke();
    const q = g.createRadialGradient(X(x), Y(y - ry * 0.4), 8, X(x), Y(y), rx / CUT.w * s); q.addColorStop(0, c); q.addColorStop(0.6, '#2a1448'); q.addColorStop(1, '#140a28'); g.fillStyle = q; g.fill();
  }
  // 洞をつなぐ坑道
  g.lineCap = 'round';
  for (const [w, c] of [[52, '#e8b0a8'], [38, '#2a1430']]) { g.strokeStyle = c; g.lineWidth = w; for (const [a, b, d] of [[[-17, 14.5], [-12, 8], [-7, 9]], [[-6, 4], [-12, 2.5], [-15, 0]], [[-10, -5], [-12, -10], [-8, -11.5]], [[17, -12], [21, -13], [24, -17]]]) { g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.quadraticCurveTo(X(b[0]), Y(b[1]), X(d[0]), Y(d[1])); g.stroke(); } }
});
// 洞の底にたまる水や溶岩の形。level より下を埋める
const pool = ([x, y, rx, ry], level) => {
  const from = Math.asin((level - y) / (ry * 0.9)), pts = [];
  for (let i = 0; i <= 28; i++) { const a = Math.PI - from + (Math.PI + 2 * from) * i / 28; pts.push(new THREE.Vector2(x + Math.cos(a) * rx * 0.9, y + Math.sin(a) * ry * 0.9)); }
  return new THREE.ShapeGeometry(new THREE.Shape(pts));
};
let diorama;
function section(g, a, r) {
  const o = diorama = new THREE.Group(); o.position.set(...CUT.at); o.visible = false; g.add(o);
  const flat = (geo, mat, z = 0) => { const m = fx(new THREE.Mesh(geo, mat)); m.position.z = z; o.add(m); return m; };
  // 夕焼けの空
  const sg = new THREE.PlaneGeometry(520, 420, 1, 24), sp = sg.attributes.position, sc = [];
  for (let i = 0; i < sp.count; i++) { const y = sp.getY(i), c = C('#ffb468').lerp(C('#e86c80'), clamp((y + 18) / 20)).lerp(C('#32246c'), clamp((y - 2) / 28)); sc.push(c.r, c.g, c.b); }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  flat(sg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }), -14);
  const sun = flat(new THREE.PlaneGeometry(30, 30), glowMat('#ffc070', 0.9, { fog: false }), -13); sun.position.set(30, -2, -13);
  flat(new THREE.PlaneGeometry(CUT.w, CUT.h), new THREE.MeshBasicMaterial({ map: sectionTex(), transparent: true, alphaTest: 0.5, fog: false, toneMapped: false }));
  // 上の駅
  const l = [], house = (x, y, z, w, h, wall, roof) => l.push(paint(put(box(w, h, w * 0.7), [x, y + h / 2, z]), wall), paint(put(cone(w * 0.82, h * 0.8, 4), [x, y + h * 1.4, z], [0, Math.PI / 4, 0], [1, 1, 0.8]), roof), paint(put(box(w * 0.2, h * 0.5, 0.1), [x, y + h * 0.25, z + w * 0.36]), '#6a3a2a'), paint(put(box(w * 0.22, h * 0.3, 0.1), [x - w * 0.3, y + h * 0.62, z + w * 0.36]), '#fff0a0'), paint(put(box(w * 0.22, h * 0.3, 0.1), [x + w * 0.3, y + h * 0.62, z + w * 0.36]), '#fff0a0'));
  house(-23, 14.6, 1, 4, 2.6, '#f0b080', '#c8404a');
  l.push(paint(put(box(10, 0.6, 3.4), [-20, 14.3, 1.6]), '#b88050'), ...[-24, -20, -16].map((x) => stick([x, 14, 2.6], [x, 11.5, 0.2], 0.18, '#7a4a30')), stick([-17, 14.6, 2.4], [-13, 10.5, 1.6], 0.14, '#c8d0e0'), paint(put(box(1.7, 0.9, 1.5), [-17.4, 15.3, 2.4]), '#d84a40'), paint(put(box(1.9, 0.18, 1.7), [-17.4, 15.8, 2.4]), '#ffd060'));
  // 紫の広間の橋
  l.push(paint(put(box(24, 0.45, 1.6), [3, 5.6, 2.2]), '#d8b8f8'), ...[-7, -2, 3, 8, 13].map((x) => stick([x, 5.4, 2.2], [x, 3, 1.6], 0.2, '#8a5a8a')));
  // 湖の舞台の灯
  l.push(paint(put(box(7, 0.6, 2.6), [-13, -4.4, 2.2]), '#8898d0'), ...[-15.5, -10.5].map((x) => stick([x, -4.2, 2.2], [x, -2.4, 2.2], 0.16, '#e8b040')));
  // 急行の線路と脚
  l.push(paint(put(box(30, 0.35, 1.5), [3, -12.3, 2.2]), '#d89060'));
  for (let x = -10; x <= 16; x += 2.6) l.push(stick([x, -12.4, 2.8], [x, -15, 2.2], 0.17, '#8a4a30'), paint(put(box(0.5, 0.12, 1.8), [x, -12.06, 2.2]), '#fff0d8'));
  l.push(paint(put(box(1.9, 1, 1.5), [8, -11.4, 2.3]), '#d84a40'), paint(put(box(2.1, 0.2, 1.7), [8, -10.85, 2.3]), '#ffd060'), ...[7.3, 8.7].map((x) => paint(put(pole(0.34, 0.34, 0.2, 12), [x, -11.95, 3.1], [Math.PI / 2, 0, 0]), '#3a3450')));
  // 手前の村。祭りの広場と家並み
  const isle = (cx, cz, rx, rz, top, depth, color) => {
    const pts = Array.from({ length: 36 }, (_, i) => { const k = i / 36 * TAU, q = 1 + Math.sin(k * 5) * 0.05 + Math.sin(k * 9 + 1) * 0.03; return new THREE.Vector2(Math.cos(k) * rx * q, -Math.sin(k) * rz * q); });
    return paint(put(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: true, bevelSize: 1, bevelThickness: 0.7, bevelSegments: 1 }).rotateX(-Math.PI / 2), [cx, top - depth - 0.7, cz]), color);
  };
  l.push(isle(7, 6, 32, 7.5, -20.95, 2, '#8aa858'), isle(5, 5.6, 28, 6, -23.5, 1.6, '#7a5060'), isle(12, 8, 15, 3.2, -20.85, 0.2, '#e0b890'));
  [[-15, 3, 3.2, 2.2, '#f4dcc0', '#4a7ab0'], [-8, 2.6, 2.6, 2.8, '#f0c8a0', '#c84a4a'], [2, 2.4, 3, 2.1, '#fff0d8', '#d87a30'], [20, 3, 3.6, 2.6, '#f4dcc0', '#8a4a8a'], [26, 4.5, 3, 2.1, '#f0c8a0', '#c84a4a'], [31, 2.8, 2.6, 2.6, '#fff0d8', '#4a9a7a']].forEach(([x, z, w, h, wall, roof]) => house(x, -20.9, z, w, h, wall, roof));
  l.push(paint(put(pole(1.1, 1.1, 1.3, 18), [13, -20, 7]), '#c8404a'), paint(put(pole(1.14, 1.14, 0.14, 18), [13, -19.3, 7]), '#fff0d0'));
  const lan = [];
  for (const [x0, x1] of [[-2, 9], [9, 18], [18, 28]]) {
    l.push(stick([x0, -20.8, 7], [x0, -16.6, 7], 0.13, '#8a5a34'), stick([x1, -20.8, 7], [x1, -16.6, 7], 0.13, '#8a5a34'));
    for (let i = 1; i < 8; i++) { const k = i / 8, x = x0 + (x1 - x0) * k, y = -16.7 - Math.sin(k * Math.PI) * 0.9; lan.push([x, y - 0.4, 7, null, [1, 1.3, 1], ['#ff7040', '#ffd050', '#ff5a80'][i % 3]]); l.push(stick([x0 + (x1 - x0) * (k - 0.125), -16.7 - Math.sin((k - 0.125) * Math.PI) * 0.9, 7], [x, y, 7], 0.04, '#5a3a2a')); }
  }
  o.add(joined(l));
  const lm = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }); o.add(inst(orb(0.36, 10, 7), lm, lan));
  [[5, -20.3, 8.6], [10, -20.3, 9], [15.5, -20.3, 8.8], [22, -20.3, 8.4]].forEach((p, i) => addMole(o, a, p, 0, i, 'dance', null, 1.5));
  addMole(o, a, [-21, 15, 3], 0.2, 0, 'wave', null, 1.3); addMole(o, a, [-4, -4.8, 3], 0.3, 2, 'wave', null, 1.2);
  const tree = [];
  for (let i = 0; i < 60; i++) { const x = -26 + r() * 62, z = r() < 0.75 ? 0.8 + r() * 1.6 : 10 + r() * 1.5, k = 0.6 + r() * 0.6; if (z > 9 && x > -2 && x < 28) continue; tree.push([x, -20.9 + k, z, [r(), r() * 3, r()], [k, k * 1.2, k], ['#e8703a', '#f0b040', '#c85848', '#5a8850'][i % 4]]); }
  o.add(inst(new THREE.IcosahedronGeometry(1, 0), std('leaf', { roughness: 0.8, flatShading: true }), tree));
  // 結晶
  const gems = [], col = ['#a060ff', '#ff5ac0', '#30d8e8', '#ffb030', '#6080ff', '#c878ff'];
  for (let i = 0; i < 13; i++) { const x = -8 + i * 1.8 + r(), up = i % 4 === 3; gems.push([x, up ? 13 : 2.9, 1 + r() * 0.6, up ? -2.5 - r() * 2 : 4 + r() * 6 * (1 - Math.abs(i - 6) / 10), 1.1 + r(), col[i % 6], 0, (r() - 0.5) * 0.4]); }
  for (const [x, y] of [[-24, -6], [-3, -6], [-1, -15], [17, -14]]) gems.push([x, y, 1, 2.2, 0.6, col[(x + 30) % 6 | 0], 0, x < 0 ? -0.3 : 0.3]);
  crystals(o, gems);
  // 湖と溶岩
  flat(pool(CAVES.lake, -4.4), new THREE.MeshBasicMaterial({ color: '#2868d8', transparent: true, opacity: 0.88, toneMapped: false }), 1.2);
  const glint = [];
  for (let i = 0; i < 70; i++) glint.push([-24 + r() * 22, -4.6 - r() * 2.4, 1.4, null, [0.5 + r() * 1.6, 0.25, 1], ['#a8f0ff', '#ff90d8', '#ffd870', '#a080ff'][i % 4]]);
  o.add(fx(inst(new THREE.PlaneGeometry(1, 1), glowMat('#ffffff', 0.9), glint)));
  const map = repeat('lava', 1 / 7, 1 / 3);
  flat(pool(CAVES.fire, -12.9), new THREE.MeshBasicMaterial({ map, toneMapped: false }), 1.3); a.push((t) => { map.offset.x = -t * 0.04; });
  const heat = flat(new THREE.PlaneGeometry(36, 9), glowMat('#ff7020', 0.4), 1.5); heat.position.set(3, -13.5, 1.5);
  const stars = [], beam = [];
  for (let i = 0; i < 130; i++) { const k = r() * TAU, q = Math.sqrt(r()); stars.push(-13 + Math.cos(k) * q * 12, -1 + Math.abs(Math.sin(k)) * q * 3, 1.6); }
  const sm = points(o, stars, '#fff6d0', 7, 1);
  for (const x of [-15.5, -10.5]) beam.push([x, -2.2, 2.4, null, [2.6, 2.6, 1]]);
  o.add(fx(inst(new THREE.PlaneGeometry(1, 1), glowMat('#ffd870', 0.95), beam)));
  // 通ってきた道の光
  const pts = [[-17.4, 15.4, 3.4], [-13, 10.5, 3], [-7, 7, 3.4], [3, 6.4, 3.6], [11, 6.4, 3.4], [2, 3.2, 3], [-7, 2.6, 2.6], [-14, 0, 2.8], [-13, -3.6, 3.8], [-10.5, -8, 2.8], [-10, -11.4, 3.4], [3, -11.5, 3.8], [16, -11.6, 3.4], [23, -15, 4], [21, -19.4, 8], [13, -18.6, 8.6]];
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const tube = (rad, color, op) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }); flat(new THREE.TubeGeometry(curve, 240, rad, 6), m).renderOrder = 5; return m; };
  const glow = tube(0.55, '#ff9a30', 0.35); tube(0.16, '#fff4b0', 0.95);
  const bead = []; for (let i = 0; i < 4; i++) bead.push(0, 0, 0);
  const bm = points(o, bead, '#ffffff', 22, 1), bp = o.children[o.children.length - 1].geometry.attributes.position; bm.depthTest = false;
  a.push((t) => { glow.opacity = 0.3 + 0.12 * Math.sin(t * 3); sm.opacity = 0.75 + 0.25 * Math.sin(t * 2); for (let i = 0; i < 4; i++) { const p = curve.getPoint((t * 0.09 + i / 4) % 1); bp.setXYZ(i, p.x, p.y, p.z); } bp.needsUpdate = true; });
  a.push((t, w) => { o.visible = OVER.v > 0; o.rotation.y = Math.PI / 4 - w.yaw; });
}

// ---- 空と光 ----
const BASE = new THREE.Vector3(1, 0.98, 1).normalize();
// [日の色, 日の強さ, 空の光, 地の照り返し, 環境の強さ, 霞, 霞の近く, 霞の遠く]
const HOURS = {
  dawn: ['#ffc8a0', 2.4, '#b0b8ff', '#8a5a6a', 0.75, '#b88aa8', 28, 70],
  tunnel: ['#ffc080', 1.5, '#8a80d8', '#7a4a30', 0.55, '#2c1a30', 26, 52],
  hall: ['#f0d0ff', 1.5, '#a878ff', '#5a3a90', 0.7, '#3a1c66', 28, 66],
  chute: ['#d0fff0', 1.6, '#60c0d8', '#2a5a60', 0.65, '#103c48', 27, 60],
  lake: ['#a8c0ff', 1.3, '#5878e8', '#242c70', 0.7, '#101848', 28, 68],
  fire: ['#ffd0a0', 1.3, '#9878c0', '#e85a20', 0.6, '#551c28', 27, 62],
  fair: ['#ffb070', 2.6, '#c0a0ff', '#c87040', 0.8, '#e89070', 30, 100],
};
const hourOf = (b) => (b.z > 90 && b.x > 70 ? 'fair' : b.z > 92 && b.x > 40.5 ? 'fire' : b.z > 80.5 ? 'lake' : b.z > 47 ? 'chute' : b.z > 37.5 && b.x > 8 ? 'hall' : b.z > 7.5 ? 'tunnel' : 'dawn');
const blend = {}, OVER = { v: 0 };
let doneAt = -1;
const eye = new THREE.Vector3(), low = new THREE.Vector3(), aim = new THREE.Vector3(), mine = new THREE.Vector3(1e9, 0, 0), sunset = { m: null };
// 大広間を渡るあいだは、低く寄って結晶を見上げる
function ride(w, camera) {
  const b = w.ball, k = Math.abs(b.z - 43) < 1.5 && b.y > 4 ? clamp((b.x - 9) / 3.5) * clamp((22.5 - b.x) / 3.5) : 0;
  if (!camera.position.equals(mine)) eye.copy(camera.position);
  else if (!k) { camera.position.copy(eye); camera.lookAt(0, 0, 0); mine.set(1e9, 0, 0); }
  if (!k) return;
  const s = k * k * (3 - 2 * k), dist = eye.length() * (1 - 0.26 * s);
  low.copy(BASE); low.y *= 1 - 0.62 * s;
  camera.position.copy(low.normalize()).multiplyScalar(dist); mine.copy(camera.position);
  aim.set(0, 1.7 * s, 0); camera.lookAt(aim);
}
// ゴールのあと、しばらくして山の断面へ切り替え、少し引きながら見せる
const FRONT = new THREE.Vector3(1, 0.24, 1).normalize();
function view(t, w, camera) {
  if (!w.done) { doneAt = -1; OVER.v = 0; ride(w, camera); return; }
  if (doneAt < 0) doneAt = t;
  const k = clamp((t - doneAt - 3) / 3.5);
  OVER.v = k; if (!k) return;
  if (!camera.position.equals(mine)) eye.copy(camera.position);
  const s = 1 - (1 - k) * (1 - k), fit = Math.max(55 / 0.536, 76 / (0.536 * camera.aspect)), dist = fit * (0.82 + 0.18 * s);
  diorama.updateWorldMatrix(true, false); diorama.localToWorld(aim.set(1.5, -0.6, 0));
  camera.position.copy(FRONT).multiplyScalar(dist).add(aim); mine.copy(camera.position);
  camera.near = 2; camera.far = dist + 260; camera.updateProjectionMatrix(); camera.lookAt(aim);
}

export default {
  ground: -6, dust: [0.05, 0.035, '#ffe8c0'],
  floor: Object.fromEntries(['main', 'station', 'boost', 'court', 'stream', 'table', 'belt', 'tower', 'express', 'fair', 'parlor'].map((k) => [k, ['#ffffff', '#e8e0e8']])),
  rail: { color: '#b07844', roughness: 0.7 }, trim: null, skirt: 2.2, thick: 0.45,
  mat(name) { return (M[name] || M.main)(); },
  side() { return rockMat(); },
  paint(s, u, v) {
    const edge = Math.abs(v - 0.5) * 2;
    if (s.skin === 'express') return edge > 0.72 ? '#8a94ac' : Math.floor(u * 60) % 2 ? '#fff2e0' : edge < 0.2 ? '#ffc850' : '#a87860';
    return edge > 0.74 ? '#d8a878' : edge < 0.35 ? '#d8ffff' : '#a8d8d8';
  },
  rails(list) {
    const g = new THREE.Group(), l = [], cap = [], peb = [];
    for (const q of list) {
      const [cx, , cz] = q.c;
      if (cx > 23 && cx < 41 && cz > 74 && cz < 103) {
        const k = Math.max(1, Math.round(q.e[0] * 2 / 0.8)), tone = cz > 82 ? ['#a8b8e8', '#7890c8', '#c8d0f0'] : ['#78b0a8', '#5a8890', '#98c8b8'];
        for (let i = 0; i <= k; i++) {
          const h = Math.abs(Math.sin((i + 1) * 12.9 + cx * 3.1 + cz * 5.7)), d = -q.e[0] + i * 2 * q.e[0] / k + (h - 0.5) * 0.35, s = 0.2 + h * h * 0.45;
          peb.push(paint(put(new THREE.IcosahedronGeometry(1, 0), [cx + q.u[0] * d, q.c[1] - q.e[1] * (0.65 - h * 0.35), cz + q.u[2] * d], [h, i * 2.1, 0], [s, q.e[1] * (0.4 + h * 0.55), s]), tone[i % 3]));
        }
        continue;
      }
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), len = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(len / 0.9));
      l.push(paint(put(pole(0.11, 0.11, len, 7), [0, h - 0.06, 0], [0, 0, Math.PI / 2]), '#c08850').applyMatrix4(X));
      for (let i = 0; i <= n; i++) l.push(paint(put(pole(0.09, 0.12, h * 2, 6), [-len / 2 + i * len / n, 0, 0]), '#8a5a34').applyMatrix4(X)), cap.push(paint(put(orb(0.12, 6, 4), [-len / 2 + i * len / n, h + 0.03, 0]), '#ffd060').applyMatrix4(X));
    }
    if (l.length) g.add(joined(l), joined(cap, std('cap', { vertexColors: true, metalness: 0.5, roughness: 0.25 })));
    if (peb.length) g.add(joined(peb, std('pebble', { vertexColors: true, roughness: 0.2, clearcoat: 1, flatShading: true })));
    return g;
  },
  mover(m, kit) {
    if (m.type === 'tray') {
      const o = new THREE.Group(), l = [], alongX = m.skin === 'cart2', red = m.skin === 'lift' ? '#8a90b0' : '#d84a40';
      l.push(paint(put(box(1.9, 0.14, 1.9), [0, -0.075, 0]), m.skin === 'lift' ? '#9aa0b8' : '#c88a50'));
      for (const s of [-1, 1]) {
        l.push(paint(put(box(0.14, 0.5, 1.9), [s * 0.97, 0.22, 0]), red), paint(put(box(0.2, 0.09, 2), [s * 0.97, 0.5, 0]), '#ffd060'), paint(put(box(0.2, 0.09, 2), [s * 0.97, -0.02, 0]), '#ffd060'));
        for (const z of [-0.7, 0.7]) l.push(paint(put(pole(0.23, 0.23, 0.14, 14), [s * 0.82, -0.2, z], [0, 0, Math.PI / 2]), '#4a4460'), paint(put(pole(0.08, 0.08, 0.18, 8), [s * 0.84, -0.2, z], [0, 0, Math.PI / 2]), '#e8b040'));
        for (let i = -2; i <= 2; i++) l.push(paint(put(orb(0.045, 6, 4), [s * 1.05, 0.22, i * 0.36]), '#fff0b0'));
      }
      const car = joined(l); if (alongX) car.rotation.y = Math.PI / 2; o.add(car);
      if (m.skin === 'lift') for (const s of [-1, 1]) o.add(joined([stick([s, 0.5, 0], [0, 2.6, 0], 0.035, '#e8d0a0')]));
      o.position.set(m.px, m.py, m.pz);
      kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); });
      return o;
    }
    if (m.type === 'striker') {
      // 打ち台と、後ろから振る大づち
      const o = new THREE.Group(), pad = joined([paint(put(pole(m.r, m.r, 0.08, 28), [0, -0.03, 0]), '#c85a40'), paint(put(ring(m.r - 0.06, 0.07, 6, 36), [0, 0.02, 0], [Math.PI / 2, 0, 0]), '#ffd060'), paint(put(ring(m.r * 0.45, 0.05, 6, 24), [0, 0.02, 0], [Math.PI / 2, 0, 0]), '#fff4c0'), ...[-1, 1].map((s) => stick([s * 1.25, 0, -1.2], [s * 1.25, 1.5, -1.2], 0.13, '#8a5a34')), stick([-1.3, 1.45, -1.2], [1.3, 1.45, -1.2], 0.11, '#b07844')]);
      const arm = new THREE.Group(); arm.add(joined([stick([0, 0, 0], [0, -1.15, 0], 0.09, '#c89058'), paint(put(pole(0.42, 0.42, 0.85, 14), [0, -1.3, 0], [Math.PI / 2, 0, 0]), '#a86a3a'), ...[-1, 1].map((s) => paint(put(ring(0.43, 0.05, 6, 24), [0, -1.3, s * 0.3]), '#ffd060'))]));
      arm.position.set(0, 1.45, -1.2); o.add(pad, arm); o.position.set(m.x, m.y, m.z); o.rotation.y = Math.atan2(m.dir[0], m.dir[1]);
      kit.anim.push((t, w) => { const q = w.t - m.hit; arm.rotation.x = q >= 0 && q < 1.2 ? -Math.sin(Math.min(1, q * 5) * Math.PI / 2) * 1.1 * (1 - clamp((q - 0.4) / 0.8)) : 0.75 + Math.sin(t * 2) * 0.05; });
      return o;
    }
    if (m.skin === 'handcart') {
      const o = joined([paint(put(box(0.84, 0.5, 0.84), [0, 0.45, 0]), '#3aa0a8'), paint(put(box(0.94, 0.09, 0.94), [0, 0.72, 0]), '#ffd060'), ...[-1, 1].flatMap((s) => [-0.3, 0.3].map((z) => paint(put(pole(0.18, 0.18, 0.1, 12), [z, 0.18, s * 0.44], [Math.PI / 2, 0, 0]), '#4a4460'))), ...Array.from({ length: 6 }, (_, i) => paint(put(new THREE.OctahedronGeometry(0.17), [Math.cos(i) * 0.24, 0.82, Math.sin(i * 2) * 0.24]), ['#ff5a9a', '#40e0d0', '#ffd040'][i % 3]))]);
      kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); });
      return o;
    }
    if (m.skin === 'crystaldisc') {
      const o = new THREE.Group(), top = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.9, 0.14, 24), std('dtop', { map: T('facet'), emissive: lin('#ffffff'), emissiveMap: T('facet'), emissiveIntensity: 0.55, roughness: 0.05, clearcoat: 1 })); top.position.y = -0.065; top.receiveShadow = true;
      o.add(top, joined([paint(put(ring(m.r - 0.04, 0.06, 6, 40), [0, 0.02, 0], [Math.PI / 2, 0, 0]), '#ffd060'), ...[0, 1, 2].map((i) => paint(put(box(m.r * 0.7, 0.015, 0.14), [Math.cos(i * TAU / 3) * m.r * 0.55, 0.012, -Math.sin(i * TAU / 3) * m.r * 0.55], [0, i * TAU / 3, 0]), '#fff6c0'))]));
      o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
      return o;
    }
    return null;
  },
  float() { return new THREE.Group(); },
  check(c, i, kit) {
    const o = new THREE.Group(), x = c.x + 0.3, z = c.z + 0.3;
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), lit('#60ffb0', 0)); flame.position.set(x, c.h + 1.25, z);
    const body = joined([paint(put(pole(0.06, 0.1, 1), [x, c.h + 0.5, z]), '#e8b040'), paint(put(pole(0.2, 0.08, 0.12, 8), [x, c.h + 1.03, z]), '#c89030')]);
    o.add(body, flame); kit.anim.push((t, w) => { const on = w.checkIndex >= i; flame.material.emissiveIntensity = on ? 3.5 : 0; flame.material.color.set(on ? '#000000' : '#8a80a0'); flame.rotation.y = t * 2; });
    return o;
  },
  goal(G) {
    const o = new THREE.Group(), l = [], cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; l.push(paint(put(new THREE.OctahedronGeometry(0.2), [cx + Math.cos(a) * 1.8, G.h + 0.08, cz + Math.sin(a) * 1.8], [0, -a, 0], [1.3, 0.5, 1]), ['#ff5a9a', '#40e0d0', '#ffd040', '#a080ff'][i % 4])); }
    for (const [dx, dz] of [[-2.2, 1], [1, -2.2]]) l.push(stick([cx + dx, G.h, cz + dz], [cx + dx, G.h + 3.4, cz + dz], 0.12, '#c84a4a'), paint(put(orb(0.24, 10, 7), [cx + dx, G.h + 3.5, cz + dz]), '#ffd050'));
    for (let i = 0; i <= 14; i++) { const k = i / 14; l.push(paint(put(cone(0.2, 0.42, 3), [cx - 2.2 + 3.2 * k, G.h + 3.2 - Math.sin(k * Math.PI) * 0.6, cz + 1 - 3.2 * k], [Math.PI, 0, 0]), ['#e85a4a', '#38a0c0', '#ffd050', '#70b860'][i % 4])); }
    o.add(joined(l)); return o;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#171440'); q.addColorStop(0.45, '#3c2858'); q.addColorStop(0.75, '#8a4a6a'); q.addColorStop(1, '#e09070'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    const g = new THREE.Group(), r = rng(41), a = kit.anim; for (const k in blend) delete blend[k]; STARK.v = 0; OVER.v = 0; doneAt = -1;
    kit.base.add(g);
    station(g, a, r); tunnel(g, a, r); hall(g, a, r); chute(g, a, r);
    depths(g, r); const lift = sorting(g, a, r); lake(g, a, r, kit.world); express(g, a, r); village(g, a, r); section(g, a, r);
    const car = kit.world.movers.find((o) => o.skin === 'lift');
    a.push(() => { lift.gear.rotation.z = car.y * 2; const wy = 2.2 + (3.6 - car.y) * 0.9; lift.weight.position.set(37.5, wy, 81.9); const len = Math.max(0.1, 6.5 - wy - 0.55); lift.rope.scale.y = len; lift.rope.position.set(37.5, 6.5 - len / 2, 81.9); });
    // 夕焼けの空。村に着くころに広がる
    const dg = new THREE.SphereGeometry(80, 24, 12), dp = dg.attributes.position, col = [];
    for (let i = 0; i < dp.count; i++) { const k = clamp((dp.getY(i) + 25) / 70), c = C('#ffb060').lerp(C('#e86a78'), clamp(k * 2.2)).lerp(C('#3a2a78'), clamp(k * 1.8 - 0.7)); col.push(c.r, c.g, c.b); }
    dg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    sunset.m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
    const dm = fx(new THREE.Mesh(dg, sunset.m)); dm.position.set(92, -4, 92); dm.renderOrder = -3; g.add(dm);
  },
  mood(t, w, env) {
    const want = w.done ? 'fair' : hourOf(w.ball), cut = w.t < 0.3, step = cut ? 1 : 1 - Math.exp(-1.6 * Math.min(0.1, env.dt || 0.016));
    let sum = 0, sp = 0, hp = 0, hn = 0, hf = 0; const acc = [C(0), C(0), C(0), C(0)];
    for (const n in HOURS) {
      const k = (blend[n] = cut ? (n === want ? 1 : 0) : (blend[n] || 0) + ((n === want ? 1 : 0) - (blend[n] || 0)) * step), h = HOURS[n];
      sum += k; sp += h[1] * k; hp += h[4] * k; hn += h[6] * k; hf += h[7] * k;
      [h[0], h[2], h[3], h[5]].forEach((c, i) => { const q = C(c); acc[i].r += q.r * k; acc[i].g += q.g * k; acc[i].b += q.b * k; });
    }
    acc.forEach((c) => c.multiplyScalar(1 / sum));
    env.sun.color.copy(acc[0]); env.sun.intensity = sp / sum; env.fill.color.copy(acc[1]); env.fill.groundColor.copy(acc[2]); env.fill.intensity = hp / sum; env.haze.color.copy(acc[3]);
    const cutaway = OVER.v > 0 ? 1 : 0;
    env.haze.near = hn / sum + cutaway * 230; env.haze.far = hf / sum + cutaway * 420;
    env.sun.position.set(-8 + (blend.fair || 0) * 30, 30 - (blend.fair || 0) * 14, 22);
    if (cutaway) env.sun.position.set(14, 18, 30);
    env.rim.color.set('#ffa080'); env.rim.intensity = 0.8;
    if (sunset.m) sunset.m.opacity = clamp(((blend.fair || 0) / sum) * 1.1) * (1 - OVER.v);
    env.scene.environmentIntensity = 0.75;
    view(t, w, env.camera);
  },
};
