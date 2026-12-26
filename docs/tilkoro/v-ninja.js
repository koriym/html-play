// 忍者の里の見た目。夕暮れの里、月夜の屋敷、大凧の空、夜明けの天守
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -5;
const clock = { value: 0 }, phase = { value: 0 };
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const FACING = (() => { const b = new THREE.Vector3(1, 0.98, 1).normalize(), x = new THREE.Vector3(1, 0, -1).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p = [0, 0, 0], r = null, s = 1) => { r ||= [0, 0, 0]; O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const col = new THREE.Color();
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3);
  col.set(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); return q;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 10) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 8) => new THREE.ConeGeometry(r, h, k);
const torus = (r, t, a = 6, b = 24, arc) => new THREE.TorusGeometry(r, t, a, b, arc);
const at = (g, c, p, r, s) => tint(g, c).applyMatrix4(place(p, r, s));
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = cast; return o; };
const joined = (list, m, cast = true) => mesh(mergeGeometries(list), m, cast);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const bar = (a, b, r, c, k = 6) => { // 2 点を結ぶ棒
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length(), g = tint(pole(r, r, n, k), c);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
};
// 静物をまとめる袋。画面の区画ごとに結合して、見えない区画は描かない
const bag = () => {
  const cells = {};
  return {
    add(kind, g) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = kind + '|' + (g.boundingSphere.radius > 14 ? 'big' : [Math.round(c.x / 18), Math.round(c.z / 18)]); (cells[k] ||= []).push(g); },
    flush(group, mats) { for (const [k, l] of Object.entries(cells)) { const kind = k.split('|')[0], o = joined(l, mats[kind]); if (kind === 'glow' || kind === 'far') o.castShadow = false; group.add(o); } },
  };
};

// ───── 材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  paint: () => once('paint', () => std({ vertexColors: true, roughness: 0.78 })),
  gloss: () => once('gloss', () => phys({ vertexColors: true, roughness: 0.3, clearcoat: 0.7 })),
  metal: () => once('metal', () => std({ vertexColors: true, metalness: 0.9, roughness: 0.28 })),
  glow: () => once('glow', () => std({ vertexColors: true, color: '#201008', emissive: lin('#ffffff'), emissiveIntensity: 1.5 })),
};
M.glow().onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor;'); };

// ───── 絵（1 枚 = 道の 4 マス分）
const paper = (g, s, r, base, dots, n = 2600) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.1 + r() * 0.35; const w = 1 + r() * 4; g.fillRect(r() * s, r() * s, w, w); }
  g.globalAlpha = 1;
};
const T = {
  lawn: (g, s, r) => { // 草むらに踏み固めた土と落ち葉
    paper(g, s, r, '#71813f', ['#4f6a2c', '#98a052', '#55602a', '#b6ad62'], 5200);
    for (let i = 0; i < 700; i++) { const x = r() * s, y = r() * s; g.strokeStyle = ['#a9bd5c', '#3f5a24', '#c9c272'][i % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 9, y - 6 - r() * 10); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#c9562c', '#e0902c', '#a83a24'][i % 3]; g.beginPath(); g.ellipse(r() * s, r() * s, 6, 3, r() * 6, 0, TAU); g.fill(); }
  },
  main: (g, s, r) => { // 土の道と飛び石
    paper(g, s, r, '#9a8c80', ['#776a62', '#bcae9e', '#85766a'], 3400);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = (i + 0.5 + (j % 2) * 0.25) * s / 4 + (r() - 0.5) * 16, y = (j + 0.5) * s / 4 + (r() - 0.5) * 16, w = s / 11 + r() * 8;
      for (const o of [0, -s]) { g.fillStyle = '#5c5048'; g.beginPath(); g.ellipse(x + o + 3, y + 4, w, w * 0.82, 0, 0, TAU); g.fill(); g.fillStyle = ['#d0cdc8', '#bbb9bc', '#dcd4c6'][(i + j) % 3]; g.beginPath(); g.ellipse(x + o, y, w, w * 0.82, r() * 3, 0, TAU); g.fill(); }
    }
  },
  wood: (g, s, r) => { // 幅の広い板張り。節と釘
    const n = 8, h = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = ['#8a5a34', '#9c6a3e', '#7c4e2c', '#94623a'][i % 4]; g.fillRect(0, i * h, s, h);
      g.strokeStyle = '#4a2c18'; g.globalAlpha = 0.45; g.lineWidth = 1.5;
      for (let k = 0; k < 7; k++) { const y = i * h + 6 + r() * (h - 12); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + (r() - 0.5) * 9, s * 0.7, y + (r() - 0.5) * 9, s, y); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#2c180c'; g.fillRect(0, i * h, s, 3);
      const x = (i * 0.37 % 1) * s; g.fillRect(x, i * h, 3, h);
      for (const d of [-9, 12]) { g.beginPath(); g.arc((x + d + s) % s, i * h + h / 2, 3, 0, TAU); g.fill(); }
    }
  },
  sumi: (g, s, r) => { // 墨絵の間の白い床。墨の流れと飛沫
    paper(g, s, r, '#ece8dc', ['#c9c4b6', '#fffdf4', '#aaa698'], 3000);
    g.strokeStyle = '#1c1a1c'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const y = r() * s; g.globalAlpha = 0.14 + r() * 0.2; g.lineWidth = 3 + r() * 14; g.beginPath(); g.moveTo(r() * s * 0.5, y); g.bezierCurveTo(s * 0.35, y - 60, s * 0.6, y + 60, s * (0.6 + r() * 0.4), y + (r() - 0.5) * 50); g.stroke(); }
    g.globalAlpha = 0.7; g.fillStyle = '#1c1a1c'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * r() * 8, 0, TAU); g.fill(); } g.globalAlpha = 1;
  },
  stone: (g, s, r) => { // 床下の石畳
    g.fillStyle = '#23242c'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 6; j++) for (let i = -1; i < 6; i++) {
      const w = s / 5, x = i * w + (j % 2) * w / 2, y = j * s / 6;
      g.fillStyle = ['#787c8c', '#676b7c', '#8a8a92', '#5e6474'][(i + j * 3 + 8) % 4]; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, s / 6 - 8, 14); g.fill();
      for (let k = 0; k < 40; k++) { g.fillStyle = k % 2 ? '#a2a6b4' : '#4a4c58'; g.fillRect(x + 8 + r() * (w - 20), y + 8 + r() * (s / 6 - 20), 3, 3); }
      if ((i * 7 + j) % 5 === 0) { g.fillStyle = '#4f6a45'; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(x + 20, y + 12, 22, 9, 0.3, 0, TAU); g.fill(); g.globalAlpha = 1; }
    }
  },
  deck: (g, s) => { // 凧の発着台。朱の縁の板
    for (let i = 0; i < 16; i++) { g.fillStyle = ['#b98a54', '#a87a48'][i % 2]; g.fillRect(i * s / 16, 0, s / 16, s); g.fillStyle = '#4a2c18'; g.fillRect(i * s / 16, 0, 3, s); }
    g.strokeStyle = '#b8322a'; g.lineWidth = 9; for (const q of [s / 4, s * 3 / 4]) { g.beginPath(); g.moveTo(0, q); g.lineTo(s, q); g.stroke(); }
  },
  kawara: (g, s) => { // 瓦。丸瓦の列と段の影
    g.fillStyle = '#3c4a66'; g.fillRect(0, 0, s, s);
    const n = 8, w = s / n;
    for (let i = 0; i < n; i++) {
      const q = g.createLinearGradient(i * w, 0, (i + 1) * w, 0); for (const [k, c] of [[0, '#232d44'], [0.3, '#55688c'], [0.55, '#8598b8'], [0.62, '#55688c'], [0.75, '#2a344e'], [1, '#404f6e']]) q.addColorStop(k, c);
      g.fillStyle = q; g.fillRect(i * w, 0, w, s);
      for (let j = 0; j < 8; j++) { const y = j * s / 8; g.fillStyle = '#161d30'; g.fillRect(i * w, y, w, 5); g.fillStyle = '#a7b6d0'; g.beginPath(); g.ellipse(i * w + w * 0.5, y + 8, w * 0.24, 6, 0, 0, TAU); g.fill(); }
    }
  },
  wallWood: (g, s, r) => { T.wood(g, s, r); g.fillStyle = 'rgba(30,14,6,.45)'; g.fillRect(0, 0, s, s); g.fillStyle = '#20120a'; for (let i = 0; i < 4; i++) g.fillRect(i * s / 4, 0, 14, s); g.fillRect(0, 0, s, 18); },
  ishigaki: (g, s, r) => { // 野面積みの石垣
    g.fillStyle = '#242026'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 6; j++) for (let i = -1; i < 5; i++) {
      const x = (i + (j % 2) * 0.5) * s / 4 + (r() - 0.5) * 24, y = (j + 0.5) * s / 6;
      for (const o of [0, s]) { g.fillStyle = ['#8d847c', '#736b68', '#9c9186', '#665f62'][(i * 3 + j + 12) % 4]; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, q = 0.82 + r() * 0.3; g.lineTo(x + o + Math.cos(a) * s / 8.6 * q, y + Math.sin(a) * s / 13 * q); } g.fill(); }
    }
  },
  plaster: (g, s) => { // 天守の白壁。腰板と格子窓
    g.fillStyle = '#e6e2d8'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#2b2026'; g.fillRect(0, s * 0.62, s, s * 0.38); g.fillStyle = '#4a3a3c'; for (let i = 0; i < 16; i++) g.fillRect(i * s / 16, s * 0.64, 6, s * 0.36);
    for (const x of [s * 0.12, s * 0.62]) { g.fillStyle = '#2b2026'; g.fillRect(x, s * 0.16, s * 0.26, s * 0.3); g.fillStyle = '#ffc05a'; g.fillRect(x + 8, s * 0.16 + 8, s * 0.26 - 16, s * 0.3 - 16); g.fillStyle = '#2b2026'; for (let k = 1; k < 5; k++) g.fillRect(x + k * s * 0.26 / 5, s * 0.16, 6, s * 0.3); }
  },
  plasterGlow: (g, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); for (const x of [s * 0.12, s * 0.62]) { g.fillStyle = '#ffa030'; g.fillRect(x + 8, s * 0.16 + 8, s * 0.26 - 16, s * 0.3 - 16); g.fillStyle = '#000'; for (let k = 1; k < 5; k++) g.fillRect(x + k * s * 0.26 / 5, s * 0.16, 6, s * 0.3); } },
  tatami: (g, s, r) => { // 畳 2 枚。目と黒い縁
    g.fillStyle = '#b7b064'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) { g.fillStyle = r() < 0.5 ? 'rgba(90,100,30,.35)' : 'rgba(255,240,170,.3)'; g.fillRect(0, y, s, 2); }
    g.fillStyle = '#2c2430'; g.fillRect(0, 0, s, 34); g.fillRect(0, s - 34, s, 34);
    g.fillStyle = '#c9a54c'; for (let i = 0; i < 16; i++) for (const y of [17, s - 17]) { g.beginPath(); g.arc(i * s / 16 + 16, y, 5, 0, TAU); g.fill(); }
  },
  ground: (g, s, r) => { // 遠い地面。田と畦と小川
    paper(g, s, r, '#4a5a48', ['#32402e', '#5e6e4e', '#2a3a3a'], 6000);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const w = s / 6, kind = (i * 5 + j * 3) % 6;
      if (kind < 3) { g.fillStyle = ['#6b7a3a', '#8a7c3e', '#3d5a62'][kind]; g.fillRect(i * w + 8, j * w + 8, w - 16, w - 16); g.strokeStyle = kind === 2 ? '#6a8c9c' : '#a89a52'; g.lineWidth = 3; for (let k = 16; k < w - 16; k += 14) { g.beginPath(); g.moveTo(i * w + 12, j * w + k); g.lineTo(i * w + w - 12, j * w + k); g.stroke(); } }
      else if (kind === 3) for (let k = 0; k < 14; k++) { g.fillStyle = ['#1e3a2c', '#2c4e38'][k % 2]; g.beginPath(); g.arc(i * w + 15 + r() * (w - 30), j * w + 15 + r() * (w - 30), 10 + r() * 14, 0, TAU); g.fill(); }
    }
  },
  kite: (g, s, r) => { // 大凧の絵。朱の縁に墨の「忍」
    g.fillStyle = '#f7ecd2'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#c23a28'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.4, 0, TAU); g.fill();
    g.fillStyle = '#f7ecd2'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.32, 0, TAU); g.fill();
    g.fillStyle = '#141018'; g.font = `900 ${s * 0.46}px "Hiragino Mincho ProN", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('忍', s / 2, s / 2 + s * 0.02);
    g.strokeStyle = '#22386a'; g.lineWidth = s * 0.07; g.strokeRect(s * 0.035, s * 0.035, s * 0.93, s * 0.93);
    g.fillStyle = '#e0a830'; for (const [x, y] of [[0.13, 0.13], [0.87, 0.13], [0.13, 0.87], [0.87, 0.87]]) { g.beginPath(); g.arc(x * s, y * s, s * 0.06, 0, TAU); g.fill(); }
  },
  scroll: (g, s) => { // 掛け軸。墨の山と月
    g.fillStyle = '#2f3a5c'; g.fillRect(0, 0, s, s); g.fillStyle = '#efe6cc'; g.fillRect(s * 0.08, s * 0.1, s * 0.84, s * 0.8);
    g.fillStyle = '#c23a28'; g.beginPath(); g.arc(s * 0.68, s * 0.28, s * 0.09, 0, TAU); g.fill();
    for (const [c, y, a] of [['#9a968c', 0.62, 0.18], ['#56524e', 0.72, 0.24], ['#1e1a20', 0.84, 0.15]]) { g.fillStyle = c; g.beginPath(); g.moveTo(s * 0.08, s * 0.9); for (let i = 0; i <= 12; i++) g.lineTo(s * (0.08 + 0.07 * i), s * (y - a * Math.abs(Math.sin(i * 1.3 + y * 9)))); g.lineTo(s * 0.92, s * 0.9); g.fill(); }
    g.fillStyle = '#141018'; g.font = `700 ${s * 0.11}px "Hiragino Mincho ProN", serif`; g.textAlign = 'center'; ['か', 'ら', 'く', 'り'].forEach((c, i) => g.fillText(c, s * 0.2, s * (0.22 + i * 0.12)));
  },
};
const pic = (name, size = 512) => once('t-' + name, () => canvasTex(size, (g, s) => T[name](g, s, rng(name.length * 131 + 7))));
const surf = (name, o = {}) => once(`s-${name}-${JSON.stringify(o)}`, () => { const t = pic(name); return std({ map: t, bumpMap: t, bumpScale: 1.5, vertexColors: true, roughness: 0.72, ...o }); });

const FLOOR = { main: 'main', lawn: 'lawn', tower: 'wood', belt: 'wood', parlor: 'sumi', station: 'stone', court: 'deck', fair: 'kawara', slide: 'kawara', sweets: 'deck' };
const SIDE = { main: 'ishigaki', lawn: 'ishigaki', tower: 'wallWood', belt: 'wallWood', parlor: 'wallWood', station: 'ishigaki', court: 'wallWood', fair: 'plaster', slide: 'plaster', sweets: 'plaster' };
const plasterMat = () => once('plaster', () => std({ map: pic('plaster'), emissiveMap: pic('plasterGlow'), emissive: lin('#ffffff'), emissiveIntensity: 0.9, roughness: 0.8, side: THREE.DoubleSide }));

// 縦横を世界の寸法で貼る箱。天面の絵は別の材質を使う
const slab = (x0, x1, z0, z1, y0, y1, per = 4) => {
  const g = box(x1 - x0, y1 - y0, z1 - z0), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  for (let i = 0; i < P.count; i++) U.setXY(i, (N.getX(i) ? P.getZ(i) : P.getX(i)) / per, (N.getY(i) ? P.getZ(i) : P.getY(i)) / per);
  return tint(g, '#ffffff');
};

// ───── 忍び。丸い頭と胴に、覆面の目だけ
const ninja = (robe = '#2c2a44', scarf = '#d8402a') => [
  at(new THREE.CapsuleGeometry(0.22, 0.24, 2, 8), robe, [0, 0.36, 0]),
  at(ball(0.25, 10, 8), robe, [0, 0.82, 0]),
  at(ball(0.2, 8, 6), '#f2c9a0', [0, 0.83, 0.075], null, [1, 0.42, 1]),
  ...[-0.075, 0.075].map((x) => at(ball(0.032, 4, 3), '#141018', [x, 0.84, 0.275])),
  at(torus(0.17, 0.055, 4, 10), scarf, [0, 0.62, 0], [Math.PI / 2, 0, 0]),
  at(box(0.09, 0.04, 0.34), scarf, [0.1, 0.62, -0.27], [-0.3, 0.3, 0]),
  ...[-0.24, 0.24].map((x) => bar([x * 0.9, 0.52, 0], [x * 1.45, 0.3, 0.1], 0.065, robe)),
  ...[-0.12, 0.12].map((x) => at(pole(0.08, 0.09, 0.16, 6), '#1c1a2c', [x, 0.08, 0.02])),
  bar([-0.22, 0.3, -0.22], [0.24, 0.92, -0.22], 0.028, '#8a6a3c'),
];

// ───── 里の部品
const house = (B, x, y, z, w, d, yaw, roof) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; g.updateMatrix();
  const put = (k, q) => B.add(k, q.applyMatrix4(g.matrix));
  put('paint', at(box(w, 1.3, d), '#5c4434', [0, 0.65, 0]));
  put('paint', at(box(w * 0.94, 0.5, d * 1.01), '#d8c8a8', [0, 0.95, 0]));
  put('paint', at(cone(0.72, 1, 4), roof, [0, 1.85, 0], null, [1, 1, 1]).applyMatrix4(place([0, -1.85, 0])).applyMatrix4(place([0, 1.85, 0], [0, 0, 0], [1, 1.2, 1])));
  return put;
};
const thatch = (B, x, y, z, w, d, yaw, roof = '#8a6c3e') => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));
  const put = (k, q) => B.add(k, q.applyMatrix4(m));
  put('paint', at(box(w, 1.2, d), '#4c382c', [0, 0.6, 0]));
  for (const sx of [-1, 1]) put('paint', at(box(0.14, 1.24, 0.14), '#2a1c14', [sx * w / 2, 0.6, d / 2]));
  for (let k = 0; k < 4; k++) { // 段を重ねた茅葺き
    const s = 1 - k * 0.24, q = at(new THREE.CylinderGeometry(0.5 * Math.SQRT2 * (s - 0.2), 0.5 * Math.SQRT2 * s, 0.36, 4, 1), k % 2 ? roof : '#9c7e4a', [0, 0, 0], [0, Math.PI / 4, 0]);
    q.scale(w * 1.35, 1, d * 1.45); q.translate(0, 1.38 + k * 0.34, 0); put('paint', q);
  }
  put('paint', at(pole(0.13, 0.13, w * 0.55), '#3c281c', [0, 2.62, 0], [0, 0, Math.PI / 2]));
  for (const sx of [-0.28, 0.2]) put('glow', at(box(0.34, 0.4, 0.04), '#ffb048', [sx * w, 0.66, d / 2 + 0.01]));
  put('paint', at(box(0.5, 0.86, 0.05), '#241810', [-0.02 * w, 0.43, d / 2 + 0.01]));
};
const bambooGrove = (B, x, y, z, n, r, seed) => {
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    const px = x + (q() - 0.5) * r, pz = z + (q() - 0.5) * r, h = 2.4 + q() * 2.6, lean = (q() - 0.5) * 0.6, c = ['#3f7a44', '#57904c', '#2f6440'][i % 3];
    B.add('paint', bar([px, y, pz], [px + lean, y + h, pz], 0.075, c));
    for (let k = 1; k < h; k += 0.8) B.add('paint', at(torus(0.085, 0.022, 4, 8), '#a8b86a', [px + lean * k / h, y + k, pz], [Math.PI / 2, 0, 0]));
    for (let j = 0; j < 9; j++) { const a = q() * TAU, d = 0.15 + q() * 0.55; B.add('paint', at(ball(1, 5, 3), j % 2 ? '#6aa850' : '#35683a', [px + lean + Math.cos(a) * d, y + h - q() * 1.1, pz + Math.sin(a) * d], [q() - 0.5, -a, -0.4], [0.34, 0.035, 0.09])); }
  }
};
const pine = (B, x, y, z, s) => { // 曲がった幹と、平たい葉の段。上の面を明るくして塊に見せない
  const trunk = '#4a3226', mid = [x + 0.35 * s, y + s, z - 0.1 * s], top = [x + 0.05 * s, y + 2.05 * s, z + 0.05 * s];
  B.add('paint', bar([x, y, z], mid, 0.17 * s, trunk)); B.add('paint', bar(mid, top, 0.11 * s, trunk));
  for (const [dx, dy, dz, r] of [[0.05, 2.15, 0.05, 0.62], [-0.65, 1.55, 0.2, 0.55], [0.85, 1.25, -0.2, 0.52], [0.1, 1.45, 0.65, 0.42]]) {
    B.add('paint', bar(mid, [x + dx * s, y + dy * s, z + dz * s], 0.05 * s, trunk));
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + dx * 3, d = i ? r * 0.62 : 0, q = i ? r * 0.55 : r * 0.85, c = [x + (dx + Math.cos(a) * d) * s, y + dy * s, z + (dz + Math.sin(a) * d) * s];
      B.add('paint', at(ball(q, 8, 4), '#1f4a3a', c, null, [s, 0.26 * s, s])); B.add('paint', at(ball(q * 0.7, 7, 3), i % 2 ? '#3f7a50' : '#346c48', [c[0], c[1] + q * 0.17 * s, c[2]], [0, a, 0], [s, 0.22 * s, s])); }
  }
};
const pools = [];
const lantern = (B, x, y, z, s = 1) => { // 提灯を吊った杭
  pools.push([x + 0.3 * s, z + 0.3 * s]);
  B.add('paint', bar([x, y, z], [x, y + 1.25 * s, z], 0.045 * s, '#2a1c14'));
  B.add('paint', bar([x, y + 1.25 * s, z], [x + 0.3 * s, y + 1.25 * s, z + 0.3 * s], 0.035 * s, '#2a1c14'));
  B.add('glow', at(ball(0.17 * s, 10, 8), '#ff9034', [x + 0.3 * s, y + 0.98 * s, z + 0.3 * s], null, [1, 1.3, 1]));
  for (const k of [-0.22, 0.22]) B.add('paint', at(pole(0.1 * s, 0.1 * s, 0.05 * s), '#1c1210', [x + 0.3 * s, y + (0.98 + k) * s, z + 0.3 * s]));
};
const rock = (B, x, y, z, s, c = '#6c6874') => B.add('paint', at(new THREE.IcosahedronGeometry(s, 0), c, [x, y + s * 0.4, z], [s * 3, s * 7, 0], [1.2, 0.8, 1]));

// 光の輪。合図の床印や月明かりに使う
const haloTex = () => once('halo', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const haloMat = (color, opacity) => new THREE.MeshBasicMaterial({ map: haloTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
const halo = (color, opacity, r, flat) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), haloMat(color, opacity))); if (flat) o.rotation.x = -Math.PI / 2; else o.quaternion.copy(FACING); return o; };
const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

// ───── 乗り物
const rider = (m, g, anim, walls) => {
  anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const [k, o] of Object.entries(walls)) o.visible = !m.open.includes(k); });
  g.position.set(m.px, m.py, m.pz); return g;
};
const sides = (m, g, make) => {
  const walls = {};
  for (const [k, sx, sz] of [['e', 1, 0], ['w', -1, 0], ['s', 0, 1], ['n', 0, -1]]) { const o = joined(make(sx ? m.hd * 2 : m.hw * 2, sx), M.gloss()); o.position.set(sx * (m.hw - 0.05), 0, sz * (m.hd - 0.05)); o.rotation.y = sx ? Math.PI / 2 : 0; walls[k] = o; g.add(o); }
  return walls;
};
const MOVER = {
  kumo(m, { anim }) { // 水ぐも。二つの木の輪に板を渡す
    const g = new THREE.Group(), q = [];
    for (const sz of [-0.55, 0.55]) { q.push(at(torus(0.86, 0.17, 8, 30), '#b8843c', [0, -0.3, sz], [Math.PI / 2, 0, 0], [1, 0.72, 1])); q.push(at(torus(0.86, 0.04, 5, 30), '#3c2010', [0, -0.14, sz], [Math.PI / 2, 0, 0], [1, 0.72, 1])); }
    for (let i = 0; i < 6; i++) q.push(at(box(0.29, 0.14, m.hd * 2), i % 2 ? '#c99a5c' : '#b8864a', [-0.78 + i * 0.312, -0.07, 0]));
    for (const x of [-0.6, 0.6]) q.push(at(box(0.08, 0.03, m.hd * 2), '#c23a28', [x, 0.012, 0]));
    g.add(joined(q, M.gloss()));
    const walls = sides(m, g, (w) => [at(pole(0.055, 0.055, w), '#8a5a2c', [0, m.wall - 0.05, 0], [0, 0, Math.PI / 2]), ...[-0.45, -0.15, 0.15, 0.45].map((k) => at(pole(0.045, 0.045, m.wall), '#6a4420', [k * w, m.wall / 2, 0]))]);
    const rings = [0, 1].map(() => { const o = fx(new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 40).rotateX(-Math.PI / 2), flat('#cfe4ff', 0.5))); o.position.y = -0.42; g.add(o); return o; });
    anim.push((t) => rings.forEach((o, i) => { const k = (t * 0.5 + i * 0.5) % 1; o.scale.setScalar(1.2 + k); o.material.opacity = 0.5 * (1 - k); }));
    return rider(m, g, anim, walls);
  },
  otoshi(m, { anim }) { // 落とし床。鉄の角金と四本の綱
    const g = new THREE.Group(), q = [at(box(m.hw * 2, 0.22, m.hd * 2), '#8a5c34', [0, -0.11, 0])], x = m.hw - 0.09, z = m.hd - 0.09;
    for (const k of [-0.62, 0, 0.62]) q.push(at(box(0.04, 0.02, m.hd * 2), '#3c2414', [k, 0.005, 0]));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.push(at(box(0.3, 0.03, 0.3), '#3a3c48', [sx * (m.hw - 0.16), 0.01, sz * (m.hd - 0.16)]), bar([sx * x, 0, sz * z], [sx * x * 0.55, 3.2, sz * z * 0.55], 0.028, '#d8b878'));
    q.push(at(torus(0.34, 0.02, 4, 28), '#f0c04c', [0, 0.012, 0], [Math.PI / 2, 0, 0]));
    g.add(joined(q, M.gloss()));
    const walls = sides(m, g, (w) => [at(box(w, 0.08, 0.06), '#c23a28', [0, m.wall - 0.04, 0]), ...[-0.46, 0, 0.46].map((k) => at(box(0.06, m.wall, 0.06), '#3a2416', [k * w, m.wall / 2, 0]))]);
    return rider(m, g, anim, walls);
  },
  tako(m, { anim }) { // 大凧。玉は胴の籠に乗る
    const g = new THREE.Group(), wing = new THREE.Group(), q = [], W = 2.7, Z0 = -3.1, Z1 = 2.6;
    const paperMesh = mesh(new THREE.PlaneGeometry(W * 2, Z1 - Z0).rotateX(-Math.PI / 2), std({ map: pic('kite', 1024), roughness: 0.8, emissive: lin('#ffffff'), emissiveMap: pic('kite', 1024), emissiveIntensity: 0.22, side: THREE.DoubleSide }));
    paperMesh.position.set(0, -0.19, (Z0 + Z1) / 2); wing.add(paperMesh);
    for (const [a, b] of [[[-W, -0.2, Z0], [W, -0.2, Z0]], [[-W, -0.2, Z1], [W, -0.2, Z1]], [[-W, -0.2, Z0], [-W, -0.2, Z1]], [[W, -0.2, Z0], [W, -0.2, Z1]], [[-W, -0.26, Z0], [W, -0.26, Z1]], [[W, -0.26, Z0], [-W, -0.26, Z1]]]) q.push(bar(a, b, 0.06, '#c89a54'));
    q.push(at(box(m.hw * 2, 0.1, m.hd * 2), '#d8b878', [0, -0.07, 0]), at(torus(0.5, 0.035, 5, 28), '#c23a28', [0, 0.0, 0], [Math.PI / 2, 0, 0]));
    wing.add(joined(q, M.gloss())); g.add(wing);
    const walls = sides(m, g, (w) => [at(pole(0.07, 0.07, w), '#c23a28', [0, m.wall - 0.06, 0], [0, 0, Math.PI / 2]), ...[-0.47, -0.16, 0.16, 0.47].map((k) => at(pole(0.04, 0.04, m.wall), '#8a5a2c', [k * w, m.wall / 2, 0]))]);
    const tails = [-W, 0, W].map((x, k) => { const list = []; for (let i = 0; i < 12; i++) { const o = mesh(at(box(0.3 - i * 0.012, 0.04, 0.34), k === 1 ? (i % 2 ? '#f7ecd2' : '#c23a28') : (i % 2 ? '#f0c04c' : '#22386a'), [0, 0, 0]), M.gloss()); g.add(o); list.push(o); } return [x, list]; });
    const pilots = [[-4.2, 0.5, 1.4, '#e0902c'], [4.3, -0.3, -0.4, '#2f8a7c']].map(([x, y, z, c]) => { // 供の小凧
      const p = new THREE.Group(); p.add(joined([at(box(1.5, 0.05, 1.5), c, [0, 0, 0], [0, Math.PI / 4, 0], [0.85, 1, 1.15]), at(box(1, 0.06, 1), '#f7ecd2', [0, 0.01, 0], [0, Math.PI / 4, 0], [0.85, 1, 1.15]), bar([0, 0.05, -1.2], [0, 0.05, 1.2], 0.03, '#8a5a2c'), bar([-0.9, 0.05, 0], [0.9, 0.05, 0], 0.03, '#8a5a2c'),
        ...Array.from({ length: 8 }, (_, i) => at(box(0.2, 0.03, 0.18), i % 2 ? c : '#f7ecd2', [Math.sin(i) * 0.18, -0.03 * i, 1.35 + i * 0.26])), ...ninja().map((s) => s.applyMatrix4(place([0, 0.03, 0.15], [0, 0.7, 0], 0.95)))], M.gloss()));
      p.position.set(x, y, z); g.add(p); return p;
    });
    anim.push((t, w) => {
      const fly = w.nin.flying ? 1 : 0;
      wing.rotation.z = Math.sin(t * 2.3) * 0.02 * fly;
      tails.forEach(([x, list], k) => list.forEach((o, i) => { o.position.set(x + Math.sin(t * 4 - i * 0.7 + k) * 0.05 * i, -0.3 - i * i * 0.006, Z1 + 0.2 + i * 0.36); o.rotation.y = Math.cos(t * 4 - i * 0.7 + k) * 0.35; }));
      pilots.forEach((p, i) => { p.visible = m.py > 1.2; p.position.y = (i ? -0.3 : 0.5) + Math.sin(t * 2 + i * 3) * 0.25; p.rotation.z = Math.sin(t * 1.3 + i) * 0.12; });
    });
    return rider(m, g, anim, walls);
  },
  door(m, { anim }) { // 回り戸。下は板、上は格子で、向こうが透ける
    const g = new THREE.Group(), leaf = new THREE.Group(), q = [], L = m.len;
    q.push(at(box(L * 2, 0.62, 0.18), '#6c3e24', [0, 0.33, 0]), at(box(L * 2, 0.08, 0.24), '#d8a850', [0, 0.66, 0]), at(box(L * 2, 0.1, 0.22), '#24140c', [0, 1.28, 0]));
    for (let i = 0; i <= 8; i++) q.push(at(box(i % 4 ? 0.05 : 0.12, 0.62, 0.08), '#24140c', [-L + i * L / 4, 0.97, 0]));
    for (const k of [-0.5, 0.5]) q.push(at(torus(0.17, 0.04, 5, 20), '#e8dcc0', [k * L, 0.34, 0.1]), at(torus(0.17, 0.04, 5, 20), '#e8dcc0', [k * L, 0.34, -0.1]));
    leaf.add(joined(q, M.gloss()));
    g.add(leaf, joined([at(pole(0.17, 0.2, 2.2), '#24140c', [0, 1.1, 0])], M.gloss()));
    const lamp = std({ color: '#402010', emissive: lin('#ff7a1a'), emissiveIntensity: 0.3 }), orb = mesh(ball(0.19, 12, 10), lamp, false), ring = fx(new THREE.Mesh(new THREE.RingGeometry(L - 0.12, L, 56).rotateX(-Math.PI / 2), flat('#ffb347', 0))), glow = halo('#ff9a2a', 0, 1.3);
    leaf.scale.y = 1.4; orb.position.y = glow.position.y = 2.36; ring.position.y = 0.035; g.add(orb, ring, glow); g.position.set(m.x, m.y, m.z);
    const stuck = joined(ninja('#26386a', '#f0c04c'), M.paint()); stuck.position.set(-L * 0.5, 0.16, -0.3); stuck.rotation.y = Math.PI; stuck.scale.y = 1 / 1.4; leaf.add(stuck);
    // 回る壁と分かるように、紋を描いた障子紙と鴨居を足す。玉は透けて見える
    const fusuma = once('fusuma', () => canvasTex(512, (c, n) => { c.fillStyle = '#f8ecd0'; c.fillRect(0, 0, n, n); c.strokeStyle = '#6a4a30'; c.lineWidth = n * 0.022; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * n / 4, 0); c.lineTo(i * n / 4, n); c.moveTo(0, i * n / 4); c.lineTo(n, i * n / 4); c.stroke(); } c.translate(n / 2, n / 2); c.fillStyle = '#b02c28'; c.beginPath(); c.arc(0, 0, n * 0.36, 0, TAU); c.fill(); c.fillStyle = '#fff6e0'; for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.moveTo(0, -n * 0.31); c.lineTo(n * 0.08, -n * 0.08); c.lineTo(0, 0); c.lineTo(-n * 0.04, -n * 0.1); c.fill(); } c.fillStyle = '#b02c28'; c.beginPath(); c.arc(0, 0, n * 0.05, 0, TAU); c.fill(); }));
    const paper = mesh(new THREE.PlaneGeometry(L - 0.1, 0.92), std({ map: fusuma, side: THREE.DoubleSide, transparent: true, opacity: 0.82, depthWrite: false, emissive: lin('#ffffff'), emissiveMap: fusuma, emissiveIntensity: 0.3 }), false);
    paper.position.set(-L / 2, 1.09, 0); const paper2 = paper.clone(); paper2.position.x = L / 2; leaf.add(paper, paper2, joined([at(box(L * 2 + 0.14, 0.11, 0.16), '#1c1014', [0, 1.6, 0]), ...[-1, 1].map((k) => at(box(0.09, 1.0, 0.11), '#1c1014', [k * (L - 0.02), 1.08, 0]))], M.paint()));
    const arcs = [0, Math.PI].map((a) => { const o = fx(new THREE.Mesh(new THREE.RingGeometry(L * 0.45, L * 1.12, 40, 1, a, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc040', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))); o.position.y = 0.06; g.add(o); return [o, a]; });
    const word = once('doron', () => canvasTex(512, (c, n) => { c.clearRect(0, 0, n, n); c.font = `900 ${n * 0.27}px "Hiragino Mincho ProN", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#241030'; c.lineWidth = n * 0.06; c.strokeText('ドロン', n / 2, n / 2); c.fillStyle = '#ffe070'; c.fillText('ドロン', n / 2, n / 2); }));
    const doron = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshBasicMaterial({ map: word, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }))); doron.quaternion.copy(FACING); doron.renderOrder = 5; g.add(doron);
    const smoke = Array.from({ length: 6 }, () => { const o = halo('#e8e4ff', 0, 0.6); g.add(o); return o; });
    let i = 0; const idx = () => i; i = m.z > 19 ? 0 : 1;
    anim.push((t, w) => {
      const p = (w.t + m.lag) % 4.6, e = p >= 4.3 ? p - 4.3 : p >= 1.8 ? p - 1.8 : p + 0.3, k = e < 0.5 ? 1 : Math.max(0, 1 - (e - 0.5) * 2.5);
      for (const [o, a] of arcs) { o.material.opacity = k * 0.8; o.rotation.y = m.yaw - 1.6; }
      doron.material.opacity = Math.abs(w.ball.z - m.z) > 2.6 ? 0 : e < 0.55 ? 1 : Math.max(0, 1 - (e - 0.55) * 4); doron.position.set(-1.4, 2.8 + Math.min(1, e) * 0.5, -0.4); doron.scale.setScalar(0.6 + 0.4 * ease(0, 0.18, e));
      smoke.forEach((o, j) => { const a = j * 1.05 + 0.4, d = 0.3 + Math.min(1, e) * 1.2; o.position.set(Math.cos(a) * d, 0.5 + (j % 3) * 0.3 + e * 0.3, Math.sin(a) * d); o.material.opacity = e < 1 ? (1 - e) * 0.55 : 0; o.scale.setScalar(0.6 + e); });
    });
    anim.push((t, w) => {
      leaf.rotation.y = m.yaw; const s = w.nin.walls[idx()], on = s.warn ? 0.55 + 0.45 * Math.sign(Math.sin(t * 22)) : 0;
      lamp.emissiveIntensity = 0.35 + on * 4; glow.material.opacity = on * 0.9; ring.material.opacity = on * 0.85;
    });
    return g;
  },
  shuriken(m, { anim }) { // 大手裏剣の風見。当たるのは左右の刃
    const g = new THREE.Group(), spin = new THREE.Group(), q = [], L = m.len;
    for (const s of [-1, 1]) {
      const shape = new THREE.Shape(); shape.moveTo(0.15, -0.3); shape.lineTo(L, -0.02); shape.lineTo(L, 0.02); shape.lineTo(0.15, 0.3); shape.closePath();
      const blade = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }).rotateX(-Math.PI / 2);
      q.push(at(blade, '#d8e0f0', [0, 0, 0], [0, s > 0 ? 0 : Math.PI, 0]), at(box(L * 0.55, 0.03, 0.09), '#c23a28', [s * L * 0.42, 0.18, 0]));
    }
    q.push(at(pole(0.36, 0.36, 0.3, 20), '#4a5068', [0, 0.06, 0]), at(torus(0.2, 0.06, 6, 20), '#f0c04c', [0, 0.23, 0], [Math.PI / 2, 0, 0]));
    spin.add(joined(q, M.metal())); spin.position.y = 0.3; g.add(spin, joined([at(pole(0.14, 0.2, 0.3), '#3a3c48', [0, 0.14, 0])], M.gloss()));
    const trail = fx(new THREE.Mesh(new THREE.RingGeometry(L * 0.62, L, 48, 1, 0, 1.2).rotateX(-Math.PI / 2), flat('#cfe0ff', 0.28))), t2 = trail.clone(); t2.position.y = trail.position.y = 0.32; g.add(trail, t2); g.position.set(m.x, m.y, m.z);
    anim.push(() => { spin.rotation.y = m.yaw; const dir = Math.sign(m.wy || 1); trail.rotation.y = m.yaw - (dir > 0 ? 1.25 : -0.05); t2.rotation.y = trail.rotation.y + Math.PI; });
    return g;
  },
};

// ───── 高欄・垣根
const railKit = (q, out) => {
  const mat = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c);
  const L = q.e[0] * 2, h = q.e[1], [x, y, z] = q.c, n = Math.max(1, Math.round(L / 0.9)), add = (g) => out.push(g.applyMatrix4(mat));
  if (y > 8) { // 屋根の棟。丸瓦と白漆喰
    add(at(pole(0.11, 0.11, L, 8), '#3a4866', [0, h - 0.11, 0], [0, 0, Math.PI / 2])); add(at(box(L, h * 2 - 0.16, 0.1), '#e8e4dc', [0, -0.08, 0]));
    for (let i = 0; i <= n; i++) add(at(torus(0.12, 0.035, 5, 10), '#8294b4', [-L / 2 + i * L / n, h - 0.11, 0], [0, Math.PI / 2, 0]));
  } else if (y < -0.2 || (z < 25.2 && x < 25)) { // 屋敷の腰壁。黒塗りと金の鋲
    add(at(box(L, h * 2 - 0.08, 0.1), '#4a2e24', [0, -0.04, 0])); add(at(box(L, 0.1, 0.17), '#1c1014', [0, h - 0.05, 0]));
    for (let i = 0; i <= n; i++) { add(at(box(0.13, h * 2 + 0.02, 0.15), '#2a1812', [-L / 2 + i * L / n, 0, 0])); add(at(ball(0.045, 6, 4), '#f0c04c', [-L / 2 + i * L / n, h - 0.05, 0.09])); }
  } else { // 竹垣。縄で結ぶ
    for (const k of [h - 0.07, -0.02]) add(at(pole(0.065, 0.065, L + 0.1, 8), '#b8b060', [0, k, 0], [0, 0, Math.PI / 2]));
    for (let i = 0; i <= n; i++) { const px = -L / 2 + i * L / n; add(at(pole(0.07, 0.07, h * 2 + 0.1, 8), '#8a9448', [px, 0.03, 0])); add(at(torus(0.085, 0.022, 4, 10), '#3c2814', [px, h - 0.07, 0], [Math.PI / 2, 0, 0])); }
  }
};

export default {
  ground: GROUND, dust: [0.06, 0.5, '#ffd890'],
  floor: { main: ['#ffffff', '#ece6dc'], lawn: ['#ffffff', '#e6ecd8'], tower: ['#ffffff', '#e8ded4'], parlor: ['#ffffff', '#f4f2ee'], station: ['#ffffff', '#e4e6ee'], court: ['#ffffff', '#f0e8dc'], fair: ['#ffffff', '#e4e8f2'], slide: ['#f4f8ff', '#dce4f4'], sweets: ['#fff6e8', '#f0e4d4'] },
  trim: { color: '#2a1a16', roughness: 0.5 },
  mat: (n) => surf(FLOOR[n] || 'main', n === 'fair' || n === 'slide' ? { roughness: 0.45, metalness: 0.25 } : n === 'tower' || n === 'court' ? { roughness: 0.5 } : {}),
  side: (n) => (SIDE[n] === 'plaster' ? plasterMat() : surf(SIDE[n] || 'ishigaki', { vertexColors: false, side: THREE.DoubleSide })),
  skirt: (w) => (w.a[1] > 8 ? 1.3 : w.a[1] < -0.2 ? 0.8 : 1),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  rails(list) {
    const cells = {};
    for (const q of list) railKit(q, (cells[[Math.round(q.c[0] / 16), Math.round(q.c[2] / 16)]] ||= []));
    const g = new THREE.Group(); for (const l of Object.values(cells)) g.add(joined(l, M.gloss())); return g;
  },
  crumble() { // はずれる瓦
    const q = [at(box(0.95, 0.3, 0.95), '#43547a', [0, 0, 0])];
    for (const x of [-0.3, 0, 0.3]) q.push(at(pole(0.09, 0.09, 0.96, 8), '#8ea0c4', [x, 0.09, 0], [Math.PI / 2, 0, 0]));
    q.push(at(box(0.97, 0.05, 0.1), '#e8a040', [0, 0.155, 0.42]));
    return joined(q, M.gloss());
  },
  check(c, i, kit) { // 通ると灯る石灯籠
    const g = new THREE.Group();
    g.add(joined([at(pole(0.2, 0.24, 0.12, 8), '#8a8690', [0, 0.06, 0]), at(pole(0.07, 0.09, 0.46, 8), '#8a8690', [0, 0.35, 0]), at(box(0.34, 0.06, 0.34), '#9a96a0', [0, 0.6, 0]), at(cone(0.34, 0.2, 4), '#6a6674', [0, 1.02, 0], [0, Math.PI / 4, 0]), at(ball(0.06, 8, 6), '#8a8690', [0, 1.15, 0]),
      ...[-0.13, 0.13].flatMap((x) => [-0.13, 0.13].map((z) => at(box(0.05, 0.3, 0.05), '#6a6674', [x, 0.78, z])))], M.paint()));
    const lamp = std({ color: '#3a2a20', emissive: lin('#ffb347'), emissiveIntensity: 0 }), flame = mesh(box(0.19, 0.26, 0.19), lamp, false), ring = mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 32).rotateX(Math.PI / 2), lamp, false), glow = halo('#ffb050', 0, 1.2); let k = 0;
    flame.position.y = glow.position.y = 0.78; ring.position.y = 0.03; g.add(flame, ring, glow); g.position.set(c.x + 0.36, c.h, c.z + 0.36);
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = 0.25 + k * 3; glow.material.opacity = k * (0.6 + 0.08 * Math.sin(t * 9 + i)); });
    return g;
  },
  goal(G, kit) { // 天守の大灯籠。玉が収まると灯が満ちる
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, h = G.h, bz = z - G.d / 2 + 0.55, q = [];
    for (const sx of [-1.25, 1.25]) q.push(at(pole(0.12, 0.15, 2.5), '#b8322a', [sx, 1.25, 0]));
    q.push(at(box(3.2, 0.16, 0.3), '#b8322a', [0, 2.55, 0]), at(box(3.6, 0.14, 0.4), '#1c1418', [0, 2.76, 0]), at(cone(0.7, 0.5, 4), '#3a4866', [0, 2.34, 0], [0, Math.PI / 4, 0]), at(pole(0.02, 0.02, 0.35), '#1c1418', [0, 2.55, 0]));
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; q.push(at(box(0.04, 0.92, 0.04), '#2a1812', [Math.cos(a) * 0.53, 1.6, Math.sin(a) * 0.53])); }
    for (const y of [1.14, 2.06]) q.push(at(pole(0.44, 0.44, 0.1, 20), '#c23a28', [0, y, 0]));
    const posts = joined(q, M.gloss()), lamp = std({ color: '#f8e8c0', emissive: lin('#ffae40'), emissiveIntensity: 0.55, roughness: 0.9 }), body = mesh(new THREE.SphereGeometry(0.55, 24, 16).scale(1, 0.86, 1), lamp, false); body.position.y = 1.6;
    posts.position.set(0, 0, 0); const tower = new THREE.Group(); tower.add(posts, body); tower.position.set(x, h, bz); g.add(tower);
    const ring = mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 48).rotateX(Math.PI / 2), std({ color: '#301800', emissive: lin('#ffd060'), emissiveIntensity: 2.4 }), false), floor = halo('#ffd880', 0.7, 1.9, true), glow = halo('#ffb050', 0.5, 2), beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 2.2, 32, 1, true), flat('#ffd880', 0.12))); let on = 0;
    ring.position.set(x, h + 0.05, z + 0.25); floor.position.set(x, h + 0.04, z + 0.25); glow.position.set(x + 0.4, h + 2, bz + 0.4); beam.position.set(x, h + 1.1, z + 0.25); beam.material.blending = THREE.AdditiveBlending;
    g.add(ring, floor, glow, beam);
    kit.anim.push((t, w) => { on += ((w.nin.goalT >= 0 ? 1 : 0) - on) * 0.03; lamp.emissiveIntensity = 0.55 + on * 2.6; glow.material.opacity = 0.35 + on * 0.6 + 0.04 * Math.sin(t * 8); glow.scale.setScalar(1 + on * 1.3); beam.material.opacity = 0.1 + 0.05 * Math.sin(t * 2.4) + on * 0.2; beam.scale.y = 1 + on; });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#1c1a4a'], [0.45, '#54406e'], [0.7, '#b06a6c'], [0.85, '#f0925a'], [1, '#402c4c']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 200; k++) glow(r() * W, r() * H * 0.5, 1.5 + r() * 2, '255,250,220', 0.8, 0.3);
  },
  react(e, { burst, sound, world }) {
    if (e.type === 'goal') world.nin.goalT = world.t;
    const b = world.ball;
    if (e.type === 'splash') burst({ x: b.x, y: -0.5, z: b.z }, 40, 3, ['#ffffff', '#a8d0ff'], 0.8);
    if (e.skin === 'dosun') burst({ x: 21.5, y: 0.2, z: 7 }, 26, 2.6, ['#d8c8a0', '#a89878'], 1.2);
    if (e.skin === 'takeoff') burst({ x: b.x, y: b.y, z: b.z + 1.5 }, 40, 3.4, ['#ffffff', '#ffd880', '#ff8a5a'], 1);
    return false;
  },
  mood: (() => {
    // 段: 0 夕暮れの里、1 月夜の屋敷、2 空と屋根、3 夜明け前、4 夜明け
    const c = (...a) => a.map((x) => lin(x)), HAZE = c('#96648c', '#2c3870', '#243566', '#8a4c78', '#e8a078'), SUN = c('#ffc4a0', '#c4d4ff', '#c8d6ff', '#ffc0b8', '#ffe2b0'), FILL = c('#8c80d0', '#6c86e0', '#5a70c0', '#9a70a8', '#ffc0a0'), LAND = c('#d8c0c0', '#8c9ce8', '#6878c0', '#b090c0', '#ffd8b8');
    const POW = [3.3, 2.9, 2.1, 2.2, 2.6], FIL = [0.95, 1.35, 0.7, 0.7, 0.65], ENV = [0.85, 0.66, 0.5, 0.56, 0.8], BLOOM = [0.34, 0.46, 0.42, 0.42, 0.34], tmp = new THREE.Color(); let p = 0;
    return (t, w, { sun, fill, haze, bloom, scene, ball: b, dt }) => {
      clock.value = t; const { x, y, z } = b.position;
      const to = w.nin.goalT >= 0 ? 4 : y > 6 && z < -26 ? 3 : y > 3 ? 2 : z > 24.5 && x > 19 ? 0 : x < 1 && z < 8 ? 1.6 : 1;
      p += (to - p) * Math.min(1, (dt || 0.016) * (to === 4 ? 2.2 : 1.4)); phase.value = p;
      const i = Math.min(3, Math.floor(p)), f = p - i, mix = (a) => a[i] + (a[i + 1] - a[i]) * f, shade = (a) => tmp.copy(a[i]).lerp(a[i + 1], f);
      haze.color.copy(shade(HAZE)); sun.color.copy(shade(SUN)); sun.intensity = mix(POW);
      if (fill) { fill.color.copy(shade(FILL)); fill.intensity = mix(FIL); }
      if (scene) scene.environmentIntensity = mix(ENV); if (bloom) bloom.strength = mix(BLOOM);
      if (made.farMat) made.farMat.color.copy(shade(LAND));
    };
  })(),
  build(kit) {
    const { group, anim, r } = kit, B = bag(), add = (...o) => group.add(...o);
    // ── 遠い地面
    const gt = pic('ground', 1024); gt.repeat.set(9, 9);
    made.farMat = std({ map: gt, roughness: 0.95 });
    const land = mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), made.farMat); land.position.set(12, GROUND, 4); land.castShadow = false; add(land);
    // ── 里の台地と堀
    const bank = surf('ishigaki', { vertexColors: false }), soil = surf('lawn', { vertexColors: false, color: '#8a9a80' });
    for (const [x0, x1, z0, z1] of [[34.05, 56, 17, 54], [12, 25.95, 25.05, 40]]) { add(mesh(slab(x0, x1, z0, z1, GROUND, -1.06), bank)); add(mesh(slab(x0, x1, z0, z1, -1.06, -0.98, 5), soil)); }
    const water = mesh(new THREE.PlaneGeometry(8.1, 40).rotateX(-Math.PI / 2), phys({ color: '#2c4c7c', roughness: 0.42, metalness: 0.05, clearcoat: 0.3, emissive: lin('#1a3260'), emissiveIntensity: 0.6 })); water.position.set(30, -0.62, 34); water.castShadow = false; add(water);
    add(mesh(slab(25.95, 34.05, 14, 54, GROUND, -1.6), bank));
    const ripple = []; for (let i = 0; i < 60; i++) ripple.push(at(box(0.2 + r() * 0.9, 0.005, 0.035), i % 5 ? '#6a8ac0' : '#ffb888', [26.4 + r() * 7.2, -0.605, 17 + r() * 34]));
    const rip = joined(ripple, flat('#ffffff', 0.55), false); rip.material.vertexColors = true; add(fx(rip)); anim.push((t) => { rip.position.z = Math.sin(t * 0.6) * 0.3; });
    for (let i = 0; i < 26; i++) { const x = 26.6 + r() * 6.8, z = 18 + r() * 32; if (z > 25.5 && z < 29.8) continue; B.add('paint', at(pole(0.3, 0.3, 0.02, 10), '#3f7a50', [x, -0.59, z])); if (i % 4 === 0) B.add('paint', at(cone(0.13, 0.18, 7), '#f4b8d0', [x, -0.49, z], [Math.PI, 0, 0])); }
    // 田んぼと畦
    for (const [x0, z0, w, d] of [[35, 44, 4, 3], [35, 48, 4, 4], [48.5, 30, 6, 5], [48.5, 36, 6, 5], [13, 33, 5, 5], [19, 34, 6, 5]]) {
      B.add('gloss', at(box(w, 0.04, d), '#3a5a70', [x0 + w / 2, -0.97, z0 + d / 2]));
      for (let x = x0 + 0.35; x < x0 + w - 0.2; x += 0.45) for (let z = z0 + 0.35; z < z0 + d - 0.2; z += 0.42) B.add('paint', at(cone(0.075, 0.3, 4), '#b8b450', [x + (r() - 0.5) * 0.1, -0.82, z]));
    }
    // 手前の野原: 畑の畝、野の花、忍びの稽古場。どれも床より低くして玉を隠さない
    for (const [x0, z0, w, d, c] of [[49, 40.5, 5.5, 6, '#7a5a3a'], [41, 48.5, 7, 4.5, '#6a4c34'], [48, 24.5, 6, 4, '#7a5a3a']]) {
      B.add('paint', at(box(w, 0.04, d), c, [x0 + w / 2, -0.965, z0 + d / 2]));
      for (let x = x0 + 0.5; x < x0 + w - 0.2; x += 0.8) { B.add('paint', at(box(0.34, 0.12, d - 0.4), '#8c6844', [x, -0.93, z0 + d / 2]));
        for (let z = z0 + 0.45; z < z0 + d - 0.3; z += 0.55) B.add('paint', at(ball(0.16, 6, 4), r() < 0.5 ? '#6aa850' : '#4c8c48', [x, -0.83, z], [0, r() * 3, 0], [1, 0.7, 1])); }
    }
    for (const [x, z] of [[46.5, 47.5], [47.2, 48.6], [48.6, 47.6]]) { B.add('paint', at(cone(0.55, 1, 9), '#c8a050', [x, -0.5, z])); B.add('paint', at(torus(0.3, 0.05, 4, 10), '#7a5028', [x, -0.4, z], [Math.PI / 2, 0, 0])); }
    for (const [x, z] of [[49.5, 49], [46, 36.5], [47.5, 29.5]]) { // 手裏剣の的と打ち込み杭
      B.add('paint', bar([x, -1, z], [x, -0.35, z], 0.07, '#4a3020'));
      for (const [rr, c, o] of [[0.46, '#e8d8b0', 0], [0.3, '#c23a28', 0.02], [0.13, '#f4ecd8', 0.04]]) B.add('paint', at(pole(rr, rr, 0.08, 14), c, [x + o, -0.3 + o, z + o], [0.9, 0, -0.7]));
      for (let i = 0; i < 4; i++) B.add('metal', at(cone(0.05, 0.22, 4), '#c8d0e0', [x + 0.18 + Math.cos(i * 1.57) * 0.09, -0.12, z + 0.02 + Math.sin(i * 1.57) * 0.09], [Math.sin(i * 1.57) * 1.57, 0, -Math.cos(i * 1.57) * 1.57]));
      for (let i = 0; i < 4; i++) B.add('paint', at(pole(0.13, 0.15, 0.35 + 0.12 * (i % 2), 8), '#8a6038', [x - 1.3 + i * 0.5, -0.82 + 0.06 * (i % 2), z + 1.1 - i * 0.25]));
    }
    { const x = 48.2, z = 41.5; B.add('paint', at(pole(0.55, 0.6, 0.5, 12), '#7a7480', [x, -0.75, z])); B.add('paint', at(pole(0.42, 0.42, 0.02, 12), '#101828', [x, -0.49, z])); for (const k of [-0.55, 0.55]) B.add('paint', bar([x + k, -1, z - k], [x + k, 0.1, z - k], 0.05, '#4a3020')); B.add('paint', bar([x - 0.55, 0.1, z + 0.55], [x + 0.55, 0.1, z - 0.55], 0.05, '#4a3020')); }
    for (let i = 0; i < 1100; i++) { const x = 34.6 + r() * 21, z = 17.5 + r() * 36; if (x < 48 && z > 23.5 && z < 47) continue; // 道のある台地の下はよける
      if (i % 4) B.add('paint', at(cone(0.09, 0.2 + r() * 0.16, 3), i % 8 < 4 ? '#8a9c3c' : '#5c7c34', [x, -0.9, z], [0, r() * 3, 0]));
      else { const c = ['#ffe0e8', '#ffd060', '#b8a0ff'][(i / 4 | 0) % 3]; for (let k = 0; k < 4; k++) B.add('paint', at(ball(0.065, 5, 3), c, [x + (r() - 0.5) * 0.6, -0.9 + r() * 0.06, z + (r() - 0.5) * 0.6])); } }
    for (let i = 0; i < 26; i++) { const k = i / 25; B.add('paint', at(pole(0.34, 0.36, 0.05, 9), '#a89880', [44 + k * 10 + Math.sin(k * 9) * 0.6, -0.95, 47.2 + Math.sin(k * 5) * 0.7 - k * 1.5])); }
    // 茅葺きの家と火の見やぐら
    thatch(B, 37.3, -1, 37.5, 2.6, 2, 0.5); thatch(B, 37, -1, 42.6, 2.2, 1.8, 0.2, '#7a5c36'); thatch(B, 36, -1, 33.5, 1.8, 1.6, 0.9);
    thatch(B, 49, -1, 25, 2.6, 2, -0.2); thatch(B, 45.5, -1, 20.5, 2.4, 2, 0.4, '#7a5c36'); thatch(B, 40, -1, 19.5, 2.2, 1.8, 0.1); thatch(B, 18, -1, 29, 2.2, 1.8, 0.7); thatch(B, 15.5, -1, 37, 2, 1.6, 0.3);
    { const x = 37.2, z = 22.5; for (const sx of [-0.7, 0.7]) for (const sz of [-0.7, 0.7]) B.add('paint', bar([x + sx, -1, z + sz], [x + sx * 0.55, 2.6, z + sz * 0.55], 0.07, '#4a3020'));
      B.add('paint', at(box(1.3, 0.1, 1.3), '#6a4428', [x, 2.6, z])); B.add('paint', at(cone(1.15, 0.6, 4), '#3a3450', [x, 3.9, z], [0, Math.PI / 4, 0]));
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.55, 0.55]) B.add('paint', bar([x + sx, 2.6, z + sz], [x + sx, 3.6, z + sz], 0.04, '#4a3020'));
      for (const q of ninja('#3a3050', '#f0c04c')) B.add('paint', q.applyMatrix4(place([x, 2.65, z], [0, 0.8, 0], 0.9))); }
    // 竹林・松・提灯・石
    for (const [x, z, n, rr, s] of [[39.2, 39.5, 14, 2, 2], [38.8, 45, 12, 2.4, 3], [33, 23, 0, 0, 4], [31.5, 19, 9, 2, 5], [35.2, 18.5, 14, 3, 6], [43, 24, 12, 3, 7], [47.5, 22, 10, 3, 8], [51, 45, 8, 3, 9], [17.5, 25, 12, 3, 11], [13, 22, 10, 3, 12]]) if (n) bambooGrove(B, x, -1.1, z, n, rr, s);
    for (const [x, z, s] of [[35, 40, 1.4], [44, 18, 1.8], [52, 33, 1.3], [52, 21, 1.6], [15, 30, 1.5], [24.5, 38, 1.2], [39, 50, 1.2]]) pine(B, x, -1, z, s);
    for (const [x, z] of [[39.7, 42], [39.8, 33], [46.2, 33.5], [45, 27.5], [34.6, 31], [38.6, 24.2], [24.5, 31], [19.3, 27]]) lantern(B, x, -1, z, 1.5);
    for (let i = 0; i < 46; i++) { const z = 24 + r() * 22; rock(B, i % 2 ? 34.3 + r() * 0.3 : 25.7 - r() * 0.3, -1.05, z < 25.5 || z > 30 ? z : z + 6, 0.2 + r() * 0.3); }
    // かかし・鳥居
    { const q = [bar([39.5, -1, 30.8], [39.5, 0.5, 30.8], 0.05, '#6a4428'), bar([39, 0.15, 30.8], [40, 0.15, 30.8], 0.04, '#6a4428'), at(ball(0.2), '#e8d8b0', [39.5, 0.6, 30.8]), at(cone(0.4, 0.24, 10), '#c89c4a', [39.5, 0.84, 30.8])]; q.forEach((o) => B.add('paint', o)); }
    for (const sx of [-1, 1]) B.add('gloss', at(pole(0.11, 0.13, 2.6), '#c23a28', [34.55, 0.3 + 0, 27.5 + sx * 1.45]));
    B.add('gloss', at(box(0.3, 0.16, 3.6), '#c23a28', [34.55, 1.75, 27.5])); B.add('gloss', at(box(0.38, 0.14, 4), '#1c1418', [34.55, 1.98, 27.5]));
    // 隠れ身の術: 岩のふりをした忍び
    { const x = 40.1, z = 36.6; rock(B, x, 0 - 1, z, 0.55, '#7a7480'); const g = new THREE.Group(); g.position.set(x + 0.2, -0.35, z + 0.2);
      g.add(joined([at(new THREE.IcosahedronGeometry(0.62, 0), '#85808c', [0, 0.55, 0], [1, 2, 0], [1.1, 0.9, 1]), at(box(0.42, 0.13, 0.06), '#f2c9a0', [0.22, 0.66, 0.55], [0, 0.4, 0]), at(ball(0.035, 6, 5), '#141018', [0.15, 0.66, 0.6]), at(ball(0.035, 6, 5), '#141018', [0.3, 0.66, 0.54]), at(ball(0.11), '#1c1a2c', [-0.25, 0.04, 0.55], null, [1, 0.6, 1.4]), at(ball(0.11), '#1c1a2c', [0.2, 0.04, 0.62], null, [1, 0.6, 1.4])], M.paint())); add(g);
      anim.push((t, w) => { const near = Math.hypot(w.ball.x - x, w.ball.z - z) < 3.2; g.position.y += ((near ? -0.7 : -0.35) - g.position.y) * 0.15; }); }
    // 水遁の術: 堀の竹筒と泡、ときどき目だけ出す
    { const x = 31.5, z = 31.2; const g = new THREE.Group(); g.position.set(x, -0.62, z);
      const head = joined([at(ball(0.27, 14, 10), '#2c2a44', [0, -0.05, 0]), at(box(0.34, 0.09, 0.08), '#f2c9a0', [0.12, 0.05, 0.23], [0, 0.45, 0]), at(ball(0.03, 6, 5), '#141018', [0.07, 0.05, 0.28]), at(ball(0.03, 6, 5), '#141018', [0.21, 0.05, 0.24])], M.paint());
      const tube = joined([at(pole(0.06, 0.06, 0.8), '#a8b050', [-0.2, 0.34, 0]), at(torus(0.065, 0.015, 4, 10), '#3c4820', [-0.2, 0.55, 0], [Math.PI / 2, 0, 0])], M.gloss());
      const bubbles = [0, 1, 2, 3].map(() => { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 4, 16).rotateX(Math.PI / 2), flat('#cfe4ff', 0.6))); g.add(o); return o; });
      g.add(head, tube); add(g);
      anim.push((t) => { const up = ease(0.55, 0.9, Math.sin(t * 0.7)); head.position.y = -0.35 + up * 0.42; bubbles.forEach((o, i) => { const k = (t * 0.6 + i / 4) % 1; o.position.set(-0.2 + Math.sin(i * 9) * 0.3, 0.02, Math.cos(i * 7) * 0.3); o.scale.setScalar(0.4 + k * 2); o.material.opacity = 0.6 * (1 - k); }); }); }
    { // まっすぐな縁を石と草で崩す。[x0, z0, x1, z1, 外向き x, z]
      const tuft = (x, y, z, k) => { for (let j = 0; j < 5; j++) B.add('paint', at(cone(0.055 * k, (0.24 + r() * 0.2) * k, 3), j % 2 ? '#9cae44' : '#5e8036', [x + (r() - 0.5) * 0.34, y + 0.12 * k, z + (r() - 0.5) * 0.34], [(r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6])); };
      for (const [x0, z0, x1, z1, ox, oz] of [[40, 46, 47, 46, 0, 1], [47, 40, 47, 46, 1, 0], [40, 40, 40, 46, -1, 0], [44, 40, 47, 40, 0, -1], [44, 32, 44, 40, 1, 0], [41, 32, 41, 40, -1, 0], [45, 29, 45, 32, 1, 0], [39, 29, 45, 29, 0, -1], [39, 25, 39, 29, 1, 0], [34, 25, 39, 25, 0, -1], [36, 29, 36, 32, -1, 0], [36, 32, 41, 32, 0, 1], [20, 30, 26, 30, 0, 1]]) {
        const len = Math.hypot(x1 - x0, z1 - z0);
        for (let d = 0.2; d < len; d += 0.46) {
          const x = x0 + (x1 - x0) * d / len, z = z0 + (z1 - z0) * d / len, out = 0.1 + r() * 0.3, sz = 0.2 + r() * 0.24;
          rock(B, x + ox * out, -1.12, z + oz * out, sz, ['#77727c', '#8c8690', '#66626c', '#6a7058'][r() * 4 | 0]);
          if (r() < 0.55) rock(B, x + ox * (0.12 + r() * 0.08), -0.62 + r() * 0.2, z + oz * (0.12 + r() * 0.08), 0.12 + r() * 0.1, '#807a84');
          if (r() < 0.6) tuft(x + ox * (out + 0.3), -1, z + oz * (out + 0.3), 1.3);
          if (r() < 0.45) tuft(x + ox * 0.16, -0.14, z + oz * 0.16, 0.8);
        }
      }
      for (const [x, ox] of [[34.05, -1], [25.95, 1]]) for (let z = 17; z < 48; z += 0.85) {
        if (z > 25 && z < 30.5) continue;
        rock(B, x + ox * r() * 0.8, -1, z + r() * 0.4, 0.22 + r() * 0.42, r() < 0.5 ? '#6c6874' : '#5c6458');
        if (r() < 0.4) for (let j = 0; j < 6; j++) { const px = x + ox * (0.5 + r() * 0.7), pz = z + r() * 0.6, h = 0.5 + r() * 0.5; B.add('paint', at(cone(0.04, h, 3), '#7c9440', [px, -0.62 + h / 2, pz])); if (j % 3 === 0) B.add('paint', at(pole(0.05, 0.05, 0.2, 6), '#6a4020', [px, -0.62 + h, pz])); }
      }
    }
    // 忍びの稽古場: のぼり、大きな的、わら人形、物見の台、手裏剣を投げる忍び
    {
      const put = (k, g, m) => B.add(k, g.applyMatrix4(m));
      const cloth = canvasTex(512, (g, n) => { g.fillStyle = '#b02c28'; g.fillRect(0, 0, n, n); g.fillStyle = '#f7ecd2'; g.fillRect(n * 0.06, n * 0.015, n * 0.88, n * 0.97); g.save(); g.scale(2.6, 1); g.fillStyle = '#1c1428'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${n * 0.19}px "Hiragino Mincho ProN", serif`; ['忍', '者', 'の', '里'].forEach((c, i) => g.fillText(c, n / 5.2, n * (0.14 + i * 0.235))); g.restore(); });
      const flagMat = std({ map: cloth, side: THREE.DoubleSide, roughness: 0.9, emissive: lin('#ffffff'), emissiveMap: cloth, emissiveIntensity: 0.22 });
      for (const [x, z] of [[39.3, 44.6], [45.6, 37.8]]) { const f = mesh(new THREE.PlaneGeometry(0.95, 2.45).translate(0, 0, 0), flagMat); f.position.set(x, 1.05, z); f.rotation.y = Math.PI / 4; add(f); anim.push((t) => { f.rotation.y = Math.PI / 4 + Math.sin(t * 1.4 + x) * 0.09; }); B.add('paint', bar([x - 0.38, -1, z + 0.38], [x - 0.38, 2.45, z + 0.38], 0.055, '#4a3020')); B.add('paint', bar([x - 0.38, 2.32, z + 0.38], [x + 0.36, 2.32, z - 0.36], 0.035, '#4a3020')); }
      const star = (m, c = '#d8e0f0') => { for (let i = 0; i < 4; i++) put('metal', at(cone(0.07, 0.26, 4), c, [Math.cos(i * 1.571) * 0.13, Math.sin(i * 1.571) * 0.13, 0], [0, 0, i * 1.571 - 1.571], [1, 1, 0.3]), m); };
      const target = (x, z, y, rr) => { const m = new THREE.Matrix4().copy(place([x, y, z], [0, -0.75, 0]));
        [['#7a5028', 1.12, -0.04], ['#f4ecd8', 1, 0], ['#c23a28', 0.68, 0.02], ['#f4ecd8', 0.4, 0.04], ['#c23a28', 0.16, 0.06]].forEach(([c, k, o]) => put('paint', at(pole(rr * k, rr * k, 0.09, 18), c, [0, 0, o], [Math.PI / 2, 0, 0]), m));
        star(new THREE.Matrix4().copy(m).multiply(place([rr * 0.28, rr * 0.2, 0.14], [0, 0, 0.4]))); star(new THREE.Matrix4().copy(m).multiply(place([-rr * 0.45, -rr * 0.15, 0.14], [0, 0, 1])));
        B.add('paint', bar([x, -1, z], [x, y - rr * 0.6, z], 0.1, '#4a3020')); };
      target(48.1, 41.3, 0.2, 0.72); target(48.3, 44.4, -0.05, 0.62);
      for (const [x, z, y] of [[47.8, 39.3, -1], [49.3, 42.7, -1], [40.6, 47.1, -1]]) { // わら人形
        B.add('paint', bar([x, y, z], [x, y + 0.7, z], 0.07, '#4a3020')); B.add('paint', at(pole(0.24, 0.3, 0.72, 9), '#d4ac54', [x, y + 0.95, z])); B.add('paint', bar([x - 0.45, y + 1.1, z + 0.45], [x + 0.45, y + 1.1, z - 0.45], 0.1, '#c89c48'));
        B.add('paint', at(ball(0.23, 10, 8), '#e0bc64', [x, y + 1.52, z])); B.add('paint', at(torus(0.22, 0.04, 4, 14), '#c23a28', [x, y + 1.57, z], [Math.PI / 2, 0, 0])); for (const h of [0.78, 1.12]) B.add('paint', at(torus(0.28, 0.035, 4, 12), '#6a4428', [x, y + h, z], [Math.PI / 2, 0, 0]));
        star(new THREE.Matrix4().copy(place([x + 0.2, y + 1.0, z + 0.22], [0, 0.75, 0.5]))); }
      { const x = 38.6, z = 42.2; for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) B.add('paint', bar([x + sx, -1, z + sz], [x + sx * 0.7, 1.4, z + sz * 0.7], 0.065, '#5a3a22')); B.add('paint', at(box(1.1, 0.12, 1.1), '#7a5230', [x, 1.45, z])); for (const k of [-0.5, 0.5]) { B.add('paint', at(box(1.1, 0.07, 0.07), '#c23a28', [x, 1.85, z + k])); B.add('paint', at(box(0.07, 0.07, 1.1), '#c23a28', [x + k, 1.85, z])); }
        const g = joined([...ninja('#26386a', '#f0c04c'), bar([0.2, 0.55, 0.1], [0.12, 0.86, 0.28], 0.05, '#26386a'), at(pole(0.06, 0.09, 0.4, 8), '#d8a850', [0.06, 0.86, 0.45], [Math.PI / 2, 0, 0])], M.paint()); g.position.set(x, 1.5, z); g.scale.setScalar(1.15); add(g); anim.push((t) => { g.rotation.y = 0.8 + Math.sin(t * 0.8) * 0.9; }); }
      { // 投げる稽古。手裏剣は弧を引いて的へ
        const from = new THREE.Vector3(49.4, 0.25, 46.2), to = new THREE.Vector3(48.3, -0.05, 44.55), x = 49.5, z = 46.4;
        B.add('paint', at(pole(0.5, 0.62, 0.55, 8), '#77727c', [x, -0.75, z]));
        const g = joined(ninja('#4a2c44', '#2f8a7c'), M.paint()), s = joined([0, 1, 2, 3].map((i) => at(cone(0.08, 0.32, 4), '#e8f0ff', [Math.cos(i * 1.571) * 0.16, 0, Math.sin(i * 1.571) * 0.16], [Math.sin(i * 1.571) * 1.571, 0, -Math.cos(i * 1.571) * 1.571], [1, 1, 0.4])), M.metal(), false);
        g.position.set(x, -0.48, z); g.rotation.y = -2.6; add(g, s);
        anim.push((t) => { const k = (t * 0.9) % 1, f = Math.min(1, k / 0.55); s.position.lerpVectors(from, to, f); s.position.y += Math.sin(f * Math.PI) * 0.6; s.rotation.y = t * 24; g.rotation.x = k < 0.15 ? 0.35 * Math.sin(k / 0.15 * Math.PI) : 0; });
      }
      // 広場の土に描いた手裏剣の印
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; B.add('paint', at(cone(0.28, 1.25, 3), '#c8b888', [43.5 + Math.cos(a) * 0.7, 0.004, 43.6 + Math.sin(a) * 0.7], [0, -a, -1.571], [0.02, 1, 1])); }
    }
    // ── 屋敷。石の基壇、奥の高い壁
    add(mesh(slab(16.05, 25, -4, 22, GROUND, -1.02), bank)); add(mesh(slab(-6, 16, -3.6, 4, GROUND, -2.65), bank));
    const wall = (x0, z0, x1, z1, h = 1.9, y = 0) => { // 障子のある奥の壁
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.4)), ry = Math.atan2(-(z1 - z0), x1 - x0), len = Math.hypot(x1 - x0, z1 - z0) / n;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, p = [x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k], m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)), put = (kind, g) => B.add(kind, g.applyMatrix4(m));
        put('paint', at(box(len, h + 1, 0.16), '#4a2e22', [0, (h - 1) / 2, 0]));
        put('paint', at(box(0.14, h + 0.3, 0.26), '#24140e', [-len / 2, h / 2, 0]));
        put('paint', at(box(len, 0.16, 0.34), '#24140e', [0, h, 0])); put('paint', at(box(len + 0.05, 0.1, 0.6), '#3a4866', [0, h + 0.14, 0]));
        if (i % 2) { for (const s of [-1, 1]) { put('glow', at(box(len * 0.66, h * 0.44, 0.02), '#8a6430', [0, h * 0.54, s * 0.09])); for (const q of [-0.17, 0.17]) put('paint', at(box(0.04, h * 0.44, 0.03), '#2a1812', [q * len, h * 0.54, s * 0.11])); put('paint', at(box(len * 0.66, 0.04, 0.03), '#2a1812', [0, h * 0.54, s * 0.11])); } }
        else for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + i; put('metal', at(cone(0.055, 0.26, 4), '#c8d0e0', [Math.cos(a) * 0.13 - 0.1, h * 0.6 + Math.sin(a) * 0.13, 0.1], [0, 0, a - Math.PI / 2])); }
      }
    };
    wall(18.8, 15, 18.8, 10, 1.7); wall(19.85, 9.8, 19.85, 3.2);
    for (const [x, z] of [[23.6, 24], [23.6, 17], [19.4, 20], [24.6, 13], [23.6, 9.6], [23.6, 4.4]]) lantern(B, x, -1, z, 1.35);
    { // 廊下の奥は月を透かす障子。床に格子の形の月明かりが落ちる
      const moonlit = std({ color: '#203058', emissive: lin('#6a98ff'), emissiveIntensity: 1.1, roughness: 0.9 });
      const light = new THREE.MeshBasicMaterial({ color: '#2070e0', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
      const panes = [], frame = [], beams = [];
      for (let i = 0; i < 6; i++) {
        const z = 16.05 + i * 1.6;
        panes.push(at(box(0.04, 1.3, 1.36), '#ffffff', [19.9, 0.83, z]));
        for (const dz of [-0.68, -0.23, 0.23, 0.68]) frame.push(at(box(0.04, 1.34, 0.045), '#1c1014', [19.94, 0.83, z + dz]));
        for (const y of [0.18, 0.62, 1.06, 1.5]) frame.push(at(box(0.04, 0.045, 1.4), '#1c1014', [19.94, y, z]));
        for (const [x0, x1] of [[20.08, 20.95], [21.05, 21.9], [22, 22.75]]) for (const dz of [-0.33, 0.33]) { const q = new THREE.BufferGeometry(), a = z + dz - 0.27 + (x0 - 20) * 0.3, b = z + dz - 0.27 + (x1 - 20) * 0.3; q.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0.014, a, x0, 0.014, a + 0.54, x1, 0.014, b + 0.54, x0, 0.014, a, x1, 0.014, b + 0.54, x1, 0.014, b], 3)); beams.push(q); }
        B.add('paint', at(box(0.18, 1.7, 0.16), '#24140e', [19.85, 0.7, z - 0.8]));
      }
      B.add('paint', at(box(0.16, 1.2, 9.7), '#4a2e22', [19.82, -0.45, 20.05])); B.add('paint', at(box(0.34, 0.16, 9.8), '#24140e', [19.85, 1.66, 20.05])); B.add('paint', at(box(0.6, 0.1, 9.9), '#3a4866', [19.85, 1.8, 20.05]));
      add(joined(panes, moonlit, false), joined(frame, M.paint(), false)); const floorLight = fx(new THREE.Mesh(mergeGeometries(beams), light)); add(floorLight);
      anim.push(() => { light.opacity = 0.45 * ease(0.2, 1, phase.value); });
    }
    { // 畳の間の金屏風とろうそく
      const byobu = canvasTex(512, (g, n) => { const q = rng(19); g.fillStyle = '#d8a43c'; g.fillRect(0, 0, n, n); for (let x = 0; x < n; x += 64) for (let y = 0; y < n; y += 64) { g.fillStyle = `rgba(255,232,150,${q() * 0.3})`; g.fillRect(x, y, 62, 62); }
        g.strokeStyle = '#3a2412'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(n * 0.02, n * 0.85); g.quadraticCurveTo(n * 0.3, n * 0.35, n * 0.62, n * 0.45); g.stroke();
        for (const [x, y, r] of [[0.22, 0.42, 0.11], [0.45, 0.3, 0.13], [0.66, 0.42, 0.1], [0.34, 0.62, 0.08]]) { g.fillStyle = '#2e5a3a'; g.beginPath(); g.ellipse(x * n, y * n, r * n, r * n * 0.42, 0, 0, TAU); g.fill(); }
        g.fillStyle = '#c23a28'; g.beginPath(); g.arc(n * 0.82, n * 0.22, n * 0.09, 0, TAU); g.fill(); });
      const mat = std({ map: byobu, roughness: 0.45, metalness: 0.3, emissive: lin('#ffffff'), emissiveMap: byobu, emissiveIntensity: 0.3 });
      for (let i = 0; i < 6; i++) { const z = 10.4 + i * 0.84, p = mesh(new THREE.PlaneGeometry(0.88, 1.55), mat); const u = p.geometry.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (5 - i + u.getX(k)) / 6); p.position.set(18.9 + (i % 2) * 0.02, 0.78, z); p.rotation.y = Math.PI / 2 + (i % 2 ? 0.28 : -0.28); add(p); B.add('paint', at(box(0.1, 0.07, 0.88), '#24140e', [18.9, 1.59, z], [0, (i % 2 ? 0.28 : -0.28), 0])); }
      const flames = [], pool = [];
      for (const [x, z, y0] of [[19.2, 10.25, 0], [19.2, 14.75, 0], [23.8, 10.25, 0], [23.8, 14.75, 0], [20.2, 8.9, 0], [20.2, 5.2, 0], [19.4, 12.5, 0]]) {
        const x1 = x, top = y0 + 0.82;
        B.add('metal', at(pole(0.14, 0.19, 0.07), '#d8a850', [x1, y0 + 0.04, z])); B.add('metal', at(pole(0.03, 0.03, 0.62), '#d8a850', [x1, y0 + 0.36, z])); B.add('paint', at(pole(0.065, 0.065, 0.22), '#f7ecd2', [x1, y0 + 0.72, z]));
        const f = mesh(ball(0.07, 8, 6), flat('#ffd878', 1), false), h = halo('#ffa830', 0.6, 0.75); f.scale.y = 1.8; f.position.set(x1, top + 0.1, z); h.position.copy(f.position); add(f, h); flames.push([f, h]);
      }
      for (const [x, z, r] of [[20, 11, 1.7], [20, 14, 1.7], [22.6, 11.2, 1.5], [22.6, 13.8, 1.5], [21, 8, 1.6], [21, 5.4, 1.6]]) { const h = halo('#ffa020', 0.34, r, true); h.position.set(x, 0.03, z); add(h); pool.push(h); }
      anim.push((t) => { flames.forEach(([f, h], i) => { const k = 1 + 0.13 * Math.sin(t * 11 + i * 2.6) + 0.07 * Math.sin(t * 23 + i); f.scale.set(k, 1.8 * k, k); h.material.opacity = 0.55 * k; }); pool.forEach((h, i) => { h.material.opacity = (0.2 + 0.03 * Math.sin(t * 9 + i)) * (0.5 + 0.5 * ease(0.2, 1, phase.value)); }); });
    }
    // 廊下の手前の坪庭と屋根の端
    for (let i = 0; i < 40; i++) rock(B, 23.5 + r() * 1.4, -1.05, -2 + r() * 23, 0.08 + r() * 0.2, i % 3 ? '#8a8690' : '#4f6a45');
    pine(B, 26.5, GROUND, 9, 2.3); pine(B, 27.5, GROUND, 18, 2); bambooGrove(B, 16.5, GROUND, 18, 16, 3.4, 31); bambooGrove(B, 14.5, GROUND, 10, 16, 3.4, 33);
    // 屋敷の下の夜の野: 月を映す水田、灯りの小道、見回りの提灯。低いので玉を隠さない
    { const yard = (x, z) => x > -14 && x < 24 && z > -8 && z < 34 && !(x > 11 && x < 26.5 && z > 24) && !(x > 15 && z < 23) && !(z < 5 && x > -7);
      for (let x = -13; x < 15; x += 6.2) for (let z = 7; z < 32; z += 5.4) {
        if (!yard(x + 2.6, z + 2.2) || (x + z * 3 | 0) % 4 === 0) continue;
        B.add('gloss', at(box(5.2, 0.05, 4.4), '#34588c', [x + 2.6, GROUND + 0.04, z + 2.2])); B.add('paint', at(box(5.6, 0.04, 4.8), '#56683c', [x + 2.6, GROUND + 0.02, z + 2.2]));
        for (let i = 0.5; i < 5; i += 0.62) for (let j = 0.4; j < 4.2; j += 0.55) B.add('paint', at(cone(0.07, 0.3, 3), '#8cb058', [x + i, GROUND + 0.18, z + j]));
        for (let i = 0; i < 3; i++) B.add('glow', at(box(0.5 + r() * 1.1, 0.01, 0.045), '#6088c8', [x + 1 + r() * 3.2, GROUND + 0.08, z + 0.6 + r() * 3]));
      }
      for (let i = 0; i < 60; i++) { const k = i / 59, x = -12 + k * 27, z = 17.4 + Math.sin(k * 8) * 3.2; if (!yard(x, z)) continue;
        B.add('paint', at(pole(0.42, 0.44, 0.08, 8), '#8c8898', [x, GROUND + 0.1, z]));
        if (i % 6 === 2) { B.add('paint', bar([x, GROUND, z + 0.8], [x, GROUND + 1, z + 0.8], 0.06, '#3a2418')); B.add('glow', at(ball(0.24, 8, 6), '#ffb050', [x, GROUND + 1.15, z + 0.8])); const h = halo('#ff9830', 0.34, 1.7, true); h.position.set(x, GROUND + 0.16, z + 0.8); add(h); } }
      for (let i = 0; i < 3; i++) { const g = new THREE.Group(), body = joined(ninja(['#2a2450', '#20343c', '#402838'][i], '#c23a28'), M.gloss()), lamp = mesh(ball(0.2, 8, 6), flat('#ffc060', 1)), h = halo('#ff9830', 0.45, 1.5, true);
        lamp.position.set(0.55, 0.7, 0); h.position.y = 0.14; g.add(body, lamp, h); add(g);
        anim.push((t) => { const k = 0.5 + 0.46 * Math.sin(t * 0.13 + i * 2.1); g.position.set(-10 + k * 23, GROUND + 0.1, 17.4 + Math.sin((k * 23 + 2) / 27 * 8) * 3.2); g.rotation.y = Math.cos(t * 0.13 + i * 2.1) > 0 ? 0 : Math.PI; }); }
    }
    // すべる畳。向きの矢羽根が合図で点滅して返る
    {
      const mat = surf('tatami', { vertexColors: false, roughness: 0.85 }), floor = mesh(slab(19, 24, 10, 15, -0.03, 0.012, 2.5), mat); add(floor);
      const lamp = std({ color: '#201008', emissive: lin('#2ad8c0'), emissiveIntensity: 1.2 }), arrows = [];
      const shape = new THREE.Shape(); shape.moveTo(0.32, 0); shape.lineTo(-0.08, 0.32); shape.lineTo(-0.28, 0.32); shape.lineTo(0.1, 0); shape.lineTo(-0.28, -0.32); shape.lineTo(-0.08, -0.32); shape.closePath();
      const geo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
      for (let z = 10.5; z < 15; z += 1.33) for (let k = 0; k < 4; k++) { const o = fx(new THREE.Mesh(geo, lamp)); add(o); arrows.push([o, k, z]); }
      let phaseX = 0, last = 0;
      anim.push((t, w) => {
        const d = w.nin.belt, warn = w.nin.beltWarn, dt = Math.min(0.05, Math.max(0, t - last)); last = t; phaseX = (phaseX + dt * d * 1.1 + 5) % 1.25;
        lamp.emissive.set(warn ? '#ff5a1a' : d > 0 ? '#2ad8c0' : '#ff5a90'); lamp.emissiveIntensity = warn ? (Math.sin(t * 20) > 0 ? 3 : 0.2) : 1.1;
        for (const [o, k, z] of arrows) { o.position.set(19.35 + k * 1.25 + phaseX, 0.025, z); o.rotation.y = d > 0 ? 0 : Math.PI; o.visible = o.position.x < 23.75; }
      });
    }
    // つり天井。格子なので玉が透ける
    {
      const g = new THREE.Group(), q = [];
      for (let i = 0; i <= 4; i++) q.push(at(box(0.2, 0.22, 3), '#5a3420', [-1.45 + i * 0.725, 0.11, 0]));
      for (let i = 0; i <= 4; i++) q.push(at(box(3.1, 0.16, 0.14), '#3c2012', [0, 0.2, -1.43 + i * 0.715]));
      for (const x of [-1.45, 1.45]) for (const z of [-1.43, 1.43]) q.push(at(box(0.3, 0.3, 0.3), '#8a909c', [x, 0.16, z]));
      for (let x = -1.45; x < 1.5; x += 0.725) for (const z of [-1.43, 0, 1.43]) q.push(at(cone(0.07, 0.16, 6), '#b8c0cc', [x, -0.06, z], [Math.PI, 0, 0]));
      g.add(joined(q, M.gloss()));
      const ropes = [-1.3, 1.3].map((x) => { const o = mesh(at(pole(0.04, 0.04, 1), '#d8b878', [0, 0.5, 0]), M.paint()); o.position.set(x, 0.25, -1.3); g.add(o); return o; });
      g.position.set(21.5, 2.6, 7.1); add(g);
      const mark = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3).rotateX(-Math.PI / 2), flat('#ff6a20', 0))); mark.position.set(21.5, 0.02, 7.1); add(mark);
      const edge = []; for (const z of [5.62, 8.58]) for (let x = 20.2; x < 22.9; x += 0.5) edge.push(at(box(0.3, 0.012, 0.13), '#f0c040', [x, 0.02, z]));
      add(joined(edge, M.paint(), false));
      const lamps = [5.4, 8.8].map((z) => { const m = std({ color: '#301808', emissive: lin('#ff5a10'), emissiveIntensity: 0.4 }), o = mesh(ball(0.17, 10, 8), m, false), h = halo('#ff7a20', 0, 1.1); o.position.set(23.1, 1.05, z); h.position.copy(o.position); add(o, h); return [m, h]; });
      for (const z of [5.4, 8.8]) B.add('paint', bar([23.1, -1, z], [23.1, 0.95, z], 0.06, '#2a1812'));
      for (const x of [20, 23]) for (const z of [5.4, 8.8]) B.add('paint', bar([x, -1, z - (x > 21 ? 0.3 : 0)], [x, x > 21 ? 0.5 : 3.6, z - (x > 21 ? 0.3 : 0)], 0.09, '#3a2214'));
      B.add('paint', bar([20, 3.6, 5.4], [20, 3.6, 8.8], 0.11, '#3a2214'));
      anim.push((t, w) => {
        const c = w.nin.ceil, shake = c.warn ? Math.sin(t * 60) * 0.05 : 0, on = c.warn ? (Math.sin(t * 22) > 0 ? 1 : 0.15) : c.h < 1 ? 0.6 : 0;
        g.position.set(21.5 + shake, c.h + 0.02, 7.1); for (const o of ropes) o.scale.y = Math.max(0.1, 3.9 - c.h);
        mark.material.opacity = on * 0.55; for (const [m, h] of lamps) { m.emissiveIntensity = 0.4 + on * 4; h.material.opacity = on * 0.8; }
      });
      // 逆さにのぞく忍び
      const peek = joined(ninja('#2c2a44', '#2f8a7c'), M.paint()); peek.rotation.set(Math.PI, 0.9, 0); peek.scale.setScalar(0.95); add(peek);
      anim.push((t, w) => { const near = w.ball.z < 12 && w.ball.z > 3; peek.position.set(20.1, 3.6 + (near ? 0 : 0.7) + Math.sin(t * 1.6) * 0.05, 8); });
    }
    // 掛け軸の裏の抜け穴
    {
      for (const x of [19.85, 23.15]) B.add('paint', at(box(0.3, 3.3, 0.3), '#2a1812', [x, 1.1, 3.55]));
      B.add('paint', at(box(3.6, 0.22, 0.36), '#2a1812', [21.5, 2.8, 3.55]));
      const t = pic('scroll', 512).clone(); t.needsUpdate = true;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 2.6).translate(0, -1.3, 0), std({ map: t, emissive: lin('#ffffff'), emissiveMap: t, emissiveIntensity: 0.18, side: THREE.DoubleSide, roughness: 0.9 })), roll = mesh(pole(0.11, 0.11, 3.1, 12).rotateZ(Math.PI / 2), std({ color: "#c89c4a", metalness: 0.7, roughness: 0.3 }));
      pane.position.set(21.5, 2.65, 3.57); pane.castShadow = true; add(pane, roll);
      anim.push((time, w) => { const k = Math.max(0.04, 1 - w.nin.scroll * 0.96); pane.scale.y = k; t.repeat.set(1, k); t.offset.set(0, 1 - k); roll.position.set(21.5, 2.65 - 2.6 * k, 3.58); });
    }
    // 墨絵の間。色は玉と合図だけ
    {
      const ink = (x0, z0, x1, z1) => {
        const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0))), ry = Math.atan2(-(z1 - z0), x1 - x0), len = Math.hypot(x1 - x0, z1 - z0);
        const m = new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)), put = (g) => B.add('paint', g.applyMatrix4(m));
        put(at(box(len, 2.9, 0.14), '#e8e4d8', [0, 0.45, 0])); put(at(box(len, 0.14, 0.26), '#141216', [0, 1.95, 0])); put(at(box(len, 0.1, 0.24), '#141216', [0, 0.05, 0]));
        for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * len / n, h = 0.45 + r() * 0.8; for (const s of [-1, 1]) { put(at(cone(0.5, h, 3), ['#2a282e', '#5a5860', '#8a8890'][i % 3], [x, 0.1 + h / 2, s * 0.07], null, [1, 1, 0.06])); if (i % 2) put(at(ball(0.16, 12, 8), '#1c1a20', [x + 0.2, 1.55, s * 0.07], null, [1, 1, 0.1])); } put(at(box(0.05, 2.9, 0.2), '#141216', [x + len / n / 2, 0.45, 0])); }
      };
      ink(16, -3.15, 23.2, -3.15); ink(15.85, -3, 15.85, -1.1); ink(15.85, 1.1, 15.85, 2.2);
      // 墨の松と大筆
      for (const [x, z] of [[16.7, -2.4], [22.3, -2.3]]) { B.add('paint', bar([x, 0, z], [x + 0.15, 0.9, z], 0.1, '#1c1a20')); for (const [dx, dy, s] of [[0.15, 1.1, 0.55], [-0.25, 0.75, 0.35]]) B.add('paint', at(ball(s, 10, 6), '#2e2c34', [x + dx, dy, z], null, [1, 0.3, 1])); }
      for (const q of ninja('#e8e4d8', '#1c1a20')) B.add('paint', q.applyMatrix4(place([18.4, 0, -2.55], [0, 0.5, 0], 0.85)));
      B.add('paint', bar([18.9, 0.05, -2.2], [19.7, 0.9, -2.7], 0.06, '#1c1a20')); B.add('paint', at(cone(0.13, 0.36, 8), '#1c1a20', [18.83, 0.0, -2.16], [0.4, 0, 2.3]));
    }
    // 床下。柱と梁、行灯、蜘蛛の巣
    for (let x = 1.5; x < 14.5; x += 2.1) {
      B.add('paint', bar([x, -2.65, -1.55], [x, 0.55, -1.55], 0.14, '#4a3022')); B.add('paint', at(pole(0.3, 0.36, 0.25, 7), '#6c6874', [x, -2.55, -1.55]));
      B.add('paint', bar([x, 0.45, -1.55], [x, 0.45, -0.3], 0.11, '#3a2418'));
      B.add('paint', bar([x, -2.65, 2.7], [x, -1.9, 2.7], 0.13, '#4a3022'));
    }
    B.add('paint', bar([1.5, 0.55, -1.55], [14.2, 0.55, -1.55], 0.13, '#3a2418'));
    for (const x of [13, 9.2, 5, 1.8]) { const y = x > 9 ? -1.8 : -1.8 + (9 - x) / 8 * 1.4; B.add('paint', at(box(0.5, 0.1, 0.5), '#24140e', [x, y + 0.05, -1.45])); B.add('glow', at(box(0.36, 0.55, 0.36), '#d88a30', [x, y + 0.4, -1.45])); B.add('paint', at(box(0.48, 0.07, 0.48), '#24140e', [x, y + 0.72, -1.45])); const h = halo('#ff9a30', 0.35, 1.2); h.position.set(x + 0.2, y + 0.55, -1.2); add(h); }
    { const web = []; for (const [x, y] of [[3.6, 0.45], [11.9, 0.45]]) { for (let i = 0; i <= 5; i++) { const a = -i / 5 * Math.PI; web.push(bar([x, y, -1.45], [x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, -1.45], 0.008, '#e8ecff', 3)); } for (const q of [0.3, 0.55, 0.75]) web.push(at(torus(q, 0.008, 3, 14, Math.PI), '#e8ecff', [x, y, -1.45], [Math.PI, 0, 0])); } add(joined(web, M.paint(), false)); }
    // ── 凧の発着台
    for (const x of [-3.7, -1.5, 0.7]) for (const z of [-1.7, 2.7]) B.add('paint', bar([x, -2.65, z], [x, -0.5, z], 0.14, '#6a4428'));
    for (const [x, z] of [[-4.45, -2.2], [-4.45, 3.3], [1.4, 3.3]]) { B.add('paint', bar([x, -2.65, z], [x, 2.2, z], 0.06, '#d8b878')); B.add('gloss', at(box(0.04, 1.6, 0.55), '#c23a28', [x, 1.3, z + 0.3])); B.add('gloss', at(box(0.06, 0.2, 0.2), '#f7ecd2', [x, 1.5, z + 0.3])); }
    for (const q of ninja()) B.add('paint', q.applyMatrix4(place([-3.5, -0.4, 2.3], [0, 2.4, 0], 0.95)));
    // ── 空。大きな月、雲、眼下の灯
    {
      const moon = canvasTex(512, (g, s) => { g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); g.fill(); const q = rng(8); g.fillStyle = 'rgba(190,170,130,.28)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(s * (0.2 + q() * 0.6), s * (0.2 + q() * 0.6), 8 + q() * 46, 0, TAU); g.fill(); } });
      const mid = new THREE.Vector3(-5.2, 7.6, -6.6), dir = new THREE.Vector3(1, 0.98, 1).normalize(), pos = mid.clone().addScaledVector(dir, -9);
      const disc = fx(new THREE.Mesh(new THREE.CircleGeometry(4.1, 64), new THREE.MeshBasicMaterial({ map: moon, fog: false, transparent: true }))), aura = halo('#ffe8a8', 0.45, 7.4);
      disc.position.copy(pos); disc.quaternion.copy(FACING); aura.position.copy(pos).addScaledVector(dir, 0.1); add(disc, aura);
      anim.push((t, w) => { const k = Math.max(0, Math.min(1, (w.ball.y - 1) / 3)) * (w.ball.z > -26 ? 1 : 0) * (w.ball.x > -13 ? 1 : 0); disc.visible = aura.visible = k > 0.01; disc.material.opacity = k; aura.material.opacity = 0.45 * k; });
    }
    {
      const kasumi = canvasTex(256, (g) => { // 絵巻のすやり霞。丸い端の帯を 3 段ずらし、金の縁を引く
        g.clearRect(0, 0, 256, 256);
        for (const [x, y, w] of [[34, 82, 160], [4, 112, 236], [62, 142, 186]]) { // 端はほどけて空に溶ける
          const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, 'rgba(180,188,240,0)'); q.addColorStop(0.3, 'rgba(216,216,250,.85)'); q.addColorStop(0.6, 'rgba(244,238,255,1)'); q.addColorStop(1, 'rgba(180,188,240,0)');
          g.fillStyle = q; g.beginPath(); g.roundRect(x, y, w, 26, 13); g.fill();
          const e = g.createLinearGradient(x, 0, x + w, 0); e.addColorStop(0, 'rgba(232,184,96,0)'); e.addColorStop(0.5, 'rgba(232,184,96,.9)'); e.addColorStop(1, 'rgba(232,184,96,0)'); g.fillStyle = e; g.fillRect(x + 8, y + 26, w - 16, 2);
        }
      });
      const mist = new THREE.MeshBasicMaterial({ map: kasumi, transparent: true, opacity: 0.42, depthWrite: false }), clouds = [[-9, 1.5, -8, 1.5], [6, 2.5, -13, 1.6], [-12, 3.5, -16, 1.3], [7, 0, -5, 1.2], [-9, -0.8, -2, 1], [8, 4, -19, 1.3], [-20, 2, -7, 1.9], [12, 3, -25, 1.7], [-28, 6, -27, 2.1], [-6, 5, -38, 1.8], [-29, 7, -43, 2.2], [0, 6, -40, 1.6]].map(([x, y, z, k], i) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(4.6 * k, 4.6 * k), mist)); o.quaternion.copy(FACING); o.position.set(x, y, z); add(o); return [o, x, i]; });
      anim.push((t) => clouds.forEach(([o, x, i]) => { o.position.x = x + Math.sin(t * 0.2 + i) * 0.8; }));
      for (let i = 0; i < 70; i++) { const x = -20 + r() * 34, z = -16 + r() * 13; if (x > 9 && z > -6) continue; thatch(B, x, GROUND, z, 1.2 + r() * 0.8, 1 + r() * 0.5, r() * 2, '#5a5878'); if (i > 30) i += 2; }
      for (let i = 0; i < 90; i++) { const x = -30 + r() * 52, z = -30 + r() * 26; B.add('glow', at(box(0.18, 0.18, 0.18), i % 3 ? '#e89030' : '#f0c860', [x, GROUND + 0.2, z])); }
      for (let i = 0; i < 22; i++) pine(B, -28 + r() * 46, GROUND, -36 + r() * 30, 1 + r() * 1.2);
    }
    // ── 天守。白壁の胴と、段ごとの瓦の庇
    const keep = (x0, x1, z0, z1, top, eaves) => {
      add(mesh(slab(x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05, GROUND, top), plasterMat()));
      for (const y of eaves) {
        for (const [ax, az, len, ry] of [[(x0 + x1) / 2, z1, x1 - x0, 0], [x1, (z0 + z1) / 2, z1 - z0, Math.PI / 2], [(x0 + x1) / 2, z0, x1 - x0, Math.PI], [x0, (z0 + z1) / 2, z1 - z0, -Math.PI / 2]]) {
          const m = new THREE.Matrix4().compose(new THREE.Vector3(ax, y, az), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)), put = (k, g) => B.add(k, g.applyMatrix4(m));
          put('gloss', at(box(len + 1.3, 0.09, 1.05), '#41527a', [0, 0, 0.38], [0.45, 0, 0]));
          for (let x = -len / 2 - 0.4; x <= len / 2 + 0.4; x += 0.42) put('gloss', at(pole(0.07, 0.07, 1.08, 6), '#7486ac', [x, 0.07, 0.4], [Math.PI / 2 + 0.45, 0, 0]));
          put('gloss', at(box(len + 1.35, 0.1, 0.1), '#d8a850', [0, -0.25, 0.86]));
        }
      }
    };
    keep(-6, 3, -24, -17, 7.75, [7.1, 3.4, -0.3]); keep(-19, -14, -23, -18, 9.25, [8.4, 4.6, 0.8]); keep(-14, -6, -21.6, -19.4, 7.8, [6.9]); keep(-21, -12, -38, -32, 10.75, [9.9, 6.2, 2.5, -1.2]); keep(-18, -15, -32, -25, 9.4, [8.6]);
    const shachi = (x, y, z, yaw) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1)), put = (g) => B.add('metal', g.applyMatrix4(m));
      put(at(ball(0.3, 12, 8), '#f0c04c', [0, 0.3, 0], null, [1.3, 1, 0.8])); put(at(torus(0.42, 0.14, 8, 16, Math.PI * 0.75), '#f0c04c', [0, 0.75, 0], [0, 0, -0.7])); put(at(cone(0.24, 0.5, 4), '#e0a830', [-0.12, 1.35, 0], [0, 0, 0.4], [1, 1, 0.3])); put(at(ball(0.06, 6, 5), '#141018', [0.3, 0.42, 0.2])); };
    shachi(-20.6, 12.4, -37.6, 0); shachi(-12.4, 12.4, -37.6, Math.PI); shachi(-5.5, 9.4, -23.6, 0.6);
    for (const [x, y, z] of [[-21.4, 10.6, -31.6], [-11.6, 10.6, -31.6], [3.5, 7.8, -16.6], [-6.4, 7.8, -16.6], [-19.5, 9.2, -17.6]]) lantern(B, x, y, z, 1.1);
    // 屋根の猫
    { const g = new THREE.Group(); g.position.set(2.45, 9, -23.4); g.add(joined([at(ball(0.34, 14, 10), '#f4ecd8', [0, 0.26, 0], null, [1.25, 0.8, 1]), at(ball(0.2, 14, 10), '#f4ecd8', [-0.12, 0.42, 0.34]), ...[-0.1, 0.1].map((x) => at(cone(0.075, 0.14, 4), '#d8802c', [-0.12 + x, 0.62, 0.34])), at(torus(0.34, 0.07, 6, 18, 3.6), '#d8802c', [0.04, 0.1, 0.06], [Math.PI / 2, 0, -0.4]), at(ball(0.15, 8, 6), '#d8802c', [0.18, 0.46, -0.05], null, [1, 0.5, 1]), ...[-0.07, 0.07].map((x) => at(box(0.07, 0.014, 0.02), '#2a1812', [-0.12 + x, 0.45, 0.535]))], M.paint())); add(g);
      anim.push((t) => { g.scale.y = 1 + 0.05 * Math.sin(t * 1.6); }); }
    // 天守の灯籠を画面の中心にしたときの、奥行き d・右 a・上 v の点
    const behind = (d, a, v) => { const B = new THREE.Vector3(1, 0.98, 1).normalize(), R = new THREE.Vector3(1, 0, -1).normalize(), U = B.clone().cross(R); return new THREE.Vector3(-16.5, 12.3, -36).addScaledVector(B, -d).addScaledVector(R, a).addScaledVector(U, v).toArray(); };
    // 朝日。ゴールで昇り、光の筋がゆっくり回る
    { const p = behind(23.5, -6.5, 3.7), sun = fx(new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.MeshBasicMaterial({ color: '#ff9440', fog: false, transparent: true, opacity: 0 }))), aura = halo('#ffa060', 0, 8.5); sun.quaternion.copy(FACING);
      const burst = canvasTex(512, (g, s) => { g.translate(s / 2, s / 2); const q = g.createRadialGradient(0, 0, s * 0.12, 0, 0, s / 2); q.addColorStop(0, 'rgba(255,214,140,.95)'); q.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = q; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s / 2, i * TAU / 18, i * TAU / 18 + TAU / 46); g.fill(); } });
      const rays = fx(new THREE.Mesh(new THREE.PlaneGeometry(28, 28), new THREE.MeshBasicMaterial({ map: burst, fog: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))), spin = new THREE.Quaternion(), axis = new THREE.Vector3(0, 0, 1);
      const back = new THREE.Vector3(1, 0.98, 1).normalize().multiplyScalar(-0.3); let k = 0, last = 0; add(sun, aura, rays);
      anim.push((t, w) => { k += ((w.nin.goalT >= 0 ? 1 : w.ball.z < -27 && w.ball.y > 6 ? 0.35 : 0) - k) * Math.min(1, Math.max(0, t - last) * 0.9); last = t; sun.visible = aura.visible = rays.visible = k > 0.02; sun.position.set(p[0], p[1] + k * 2.5, p[2]); aura.position.copy(sun.position); rays.position.copy(sun.position).add(back); rays.quaternion.copy(FACING).multiply(spin.setFromAxisAngle(axis, t * 0.05)); sun.material.opacity = Math.min(1, k * 1.6); aura.material.opacity = k * 0.8; rays.material.opacity = Math.max(0, k - 0.3) * 1.3; }); sun.material.depthWrite = false; sun.renderOrder = 2.1; aura.renderOrder = 2.11; rays.renderOrder = 2.12; }
    // 天守の下の雲海と、雲から出る峰。高い所にいると分かるように遠くまで続ける
    {
      const puff = canvasTex(256, (g, s) => { const q = rng(31); for (let i = 0; i < 46; i++) { const a = q() * TAU, d = Math.sqrt(q()) * s * 0.3, x = s / 2 + Math.cos(a) * d * 1.15, y = s / 2 + Math.sin(a) * d * 0.7, rr = s * (0.07 + q() * 0.1), c = g.createRadialGradient(x, y - rr * 0.3, 0, x, y, rr); c.addColorStop(0, 'rgba(255,255,255,.75)'); c.addColorStop(0.7, 'rgba(225,228,245,.35)'); c.addColorStop(1, 'rgba(200,205,235,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); } });
      const sea = new THREE.MeshBasicMaterial({ map: puff, fog: false, transparent: true, opacity: 0, depthWrite: false }), gold = sea.clone(), q = rng(57), clouds = [], peaks = new THREE.Group();
      for (let x = -58; x < 6; x += 6.5) for (let z = -76; z < -6; z += 6) { if (x > -11 && z > -30) continue; const k = 7 + q() * 6, o = fx(new THREE.Mesh(new THREE.PlaneGeometry(k, k).rotateX(-Math.PI / 2), sea)); o.position.set(x + q() * 4, -0.6 + q() * 1.6, z + q() * 4); o.rotation.y = -Math.PI / 4; o.renderOrder = 1; if (Math.hypot(o.position.x + 36, o.position.z + 55) < 25) o.material = gold; add(o); clouds.push([o, o.position.x]); }
      gold.map = puff;
      const ridge = (seed) => canvasTex(1024, (g, n) => { // 尾根は濃く、裾は霧に消える墨のにじみ
        const q = rng(seed), bumps = Array.from({ length: 11 }, (_, i) => [(i + q()) / 11, 0.05 + q() * 0.2, 0.025 + q() * 0.05]);
        const wave = (k, x) => { const at = (i) => { const v = Math.sin(i * 127.1 + k * 31.7 + seed) * 43758.5; return v - Math.floor(v) - 0.5; }, i = Math.floor(x), f = x - i; return at(i) + (at(i + 1) - at(i)) * f * f * (3 - 2 * f); }; // なだらかで不ぞろいな起伏
        const crest = (u) => n * (0.5 - bumps.reduce((m, [c, h, w]) => Math.max(m, h * Math.exp(-((((u - c) / w) ** 2) ** 0.8))), 0) - 0.05 * wave(1, u * 13) - 0.022 * wave(2, u * 37) - 0.007 * wave(3, u * 110));
        g.clearRect(0, 0, n, n);
        for (let x = 0; x < n; x++) { const y = crest(x / n), edge = Math.min(1, Math.min(x, n - x) / (n * 0.08)), f = g.createLinearGradient(0, y, 0, y + n * 0.34);
          f.addColorStop(0, `rgba(205,205,205,0)`); f.addColorStop(0.012, `rgba(185,185,185,${edge})`); f.addColorStop(0.05, `rgba(225,225,225,${edge})`); f.addColorStop(0.3, `rgba(255,255,255,${0.86 * edge})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(x, y, 1, n * 0.34); }
        g.globalCompositeOperation = 'source-atop'; // 山肌にたらした墨
        for (let i = 0; i < 70; i++) { const u = q(), y = crest(u) + n * (0.01 + q() * 0.04), rx = n * (0.004 + q() * 0.01), ry = n * (0.03 + q() * 0.07), a = 0.16 + q() * 0.22; g.save(); g.translate(u * n, y + ry * 0.7); g.scale(rx, ry); const f = g.createRadialGradient(0, -0.4, 0, 0, 0, 1); f.addColorStop(0, `rgba(80,80,80,${a})`); f.addColorStop(1, 'rgba(80,80,80,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
        g.globalCompositeOperation = 'source-over';
      });
      const RIDGE = [[25, 8.2, 41, '#5c6cb4', '#e8aab8'], [22, 3.6, 77, '#45559c', '#a2689a'], [19, -0.6, 23, '#303d80', '#5a3c80'], [16, -5, 59, '#202a60', '#2a2450']].map(([d, v, seed, a, b], i) => {
        const m = new THREE.MeshBasicMaterial({ map: ridge(seed), fog: false, transparent: true, opacity: 0, depthWrite: false }), o = fx(new THREE.Mesh(new THREE.PlaneGeometry(68, 24), m));
        o.position.set(...behind(d, i % 2 ? 3 : -2, v)); o.quaternion.copy(FACING); o.renderOrder = i ? 2 + i * 0.2 : 2; peaks.add(o); return [m, new THREE.Color(a), new THREE.Color(b)];
      });
      add(peaks);
      const glow = halo('#ffb050', 0, 30, true); glow.position.set(-34, 1.4, -52); glow.renderOrder = 2; add(glow);
      const night = new THREE.Color('#8494dc'), pre = new THREE.Color('#d494c0'), day = new THREE.Color('#ffd4a8'), dawnGold = new THREE.Color(2.2, 1.5, 0.6); let k = 0;
      anim.push((t, w) => { const on = w.ball.y > 6 && (w.ball.z < -18 || w.ball.x < -8); k += ((on ? 1 : 0) - k) * 0.03; const vis = k > 0.02, ph = phase.value;
        peaks.visible = vis; sea.opacity = k * (ph < 3 ? 0.8 : 0.8 - (ph - 3) * 0.3); if (ph < 3) sea.color.copy(night).lerp(pre, Math.max(0, ph - 2)); else sea.color.copy(pre).lerp(day, ph - 3);
        gold.opacity = sea.opacity; gold.color.copy(sea.color).lerp(dawnGold, Math.max(0, ph - 3)); for (const [m, a, b] of RIDGE) { m.opacity = k; m.color.copy(a).lerp(b, Math.min(1, Math.max(0, ph - 2.6) / 1.4)); } glow.visible = vis && ph > 3.05; glow.material.opacity = k * Math.max(0, ph - 3) * 0.4;
        clouds.forEach(([o, x], i) => { o.visible = vis; o.position.x = x + Math.sin(t * 0.15 + i) * 0.7; }); });
    }
    // 天守の上の緋毛氈と紋。広い板を儀式の場にする
    {
      for (const [x0, x1] of [[-20.8, -19.2], [-13.9, -12.2]]) { B.add('paint', at(box(x1 - x0, 0.02, 5.4), '#b02c28', [(x0 + x1) / 2, 12.005, -35])); for (const x of [x0 + 0.08, x1 - 0.08]) B.add('metal', at(box(0.09, 0.022, 5.4), '#f0c04c', [x, 12.008, -35])); }
      const crest = canvasTex(512, (g, n) => { g.translate(n / 2, n / 2); const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, n * r, 0, TAU); g.fill(); }; disc(0.49, '#e8b64a'); disc(0.455, '#22305c'); disc(0.36, '#f4ead0'); disc(0.33, '#22305c');
        g.fillStyle = '#f4ead0'; for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(0, -n * 0.3); g.quadraticCurveTo(n * 0.035, -n * 0.08, n * 0.12, -n * 0.06); g.lineTo(0, 0); g.lineTo(-n * 0.05, -n * 0.09); g.fill(); } disc(0.065, '#b02c28'); });
      const o = mesh(new THREE.CircleGeometry(2.45, 64).rotateX(-Math.PI / 2), std({ map: crest, roughness: 0.6, emissive: lin('#ffffff'), emissiveMap: crest, emissiveIntensity: 0.12 })); o.position.set(-16.55, 12.012, -34.6); o.castShadow = false; add(o);
    }
    // 灯籠がともると里じゅうの忍びが屋根に現れて手を振り、鶴が飛び立つ
    {
      const robes = ['#2c2a44', '#20444c', '#4a2c44', '#26386a'], scarves = ['#d8402a', '#f0c04c', '#2f8a7c', '#f4ecd8'];
      const crew = [[-20, 12, -36.6], [-19.9, 12, -34.4], [-19.9, 12, -32.7], [-13, 12, -37], [-13.1, 12, -34.8], [-13, 12, -32.8], [-14.3, 12, -33], [-18.8, 12, -32.6], [-18.3, 10.5, -19], [-14.8, 10.5, -19.2], [-21, 12, -37.8], [-12.2, 12, -37.9]].map(([x, y, z], i) => {
        const g = new THREE.Group(), arm = new THREE.Group(), robe = robes[i % 4];
        g.add(joined(ninja(robe, scarves[(i + (i / 4 | 0)) % 4]), M.paint(), false)); arm.add(joined([bar([0, 0, 0], [0.16, 0.56, 0.05], 0.07, robe), at(ball(0.09, 8, 6), '#f2c9a0', [0.18, 0.64, 0.06])], M.paint(), false)); arm.position.set(0.2, 0.52, 0.05); g.add(arm);
        const puff = halo('#fff4e0', 0, 0.9); puff.position.set(x, y + 0.6, z); g.position.set(x, y, z); g.rotation.y = 0.78; g.visible = false; add(g, puff); return [g, arm, puff, y, 0.08 + (i % 7) * 0.1];
      });
      const R = new THREE.Vector3(1, 0, -1).normalize(), U = new THREE.Vector3(-0.404, 0.825, -0.404);
      const cranes = Array.from({ length: 9 }, (_, i) => {
        const g = new THREE.Group(), body = joined([at(ball(0.2, 10, 8), '#ffffff', [0, 0, 0], null, [0.8, 0.8, 1.7]), bar([0, 0.02, 0.25], [0, 0.22, 0.66], 0.045, '#ffffff'), at(ball(0.085, 8, 6), '#ffffff', [0, 0.23, 0.69]), at(ball(0.045, 6, 4), '#d8302a', [0, 0.31, 0.68]), at(cone(0.03, 0.2, 4), '#3a3440', [0, 0.21, 0.85], [Math.PI / 2, 0, 0]), at(cone(0.13, 0.4, 4), '#24202c', [0, 0, -0.45], [-Math.PI / 2, 0, 0], [1, 1, 0.3])], M.paint(), false);
        const wings = [-1, 1].map((s) => { const w = new THREE.Group(), shape = new THREE.Shape(); shape.moveTo(0, 0.2); shape.quadraticCurveTo(s * 0.6, 0.32, s * 1.15, -0.05); shape.lineTo(s * 0.7, -0.12); shape.lineTo(0, -0.2); w.add(mesh(tint(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), '#ffffff'), std({ vertexColors: true, side: THREE.DoubleSide, emissive: lin('#ffffff'), emissiveIntensity: 0.18 }), false)); g.add(w); return [w, s]; });
        g.add(body); g.visible = false; add(g); return [g, wings];
      });
      anim.push((t, w) => {
        const d = w.nin.goalT < 0 ? -1 : w.t - w.nin.goalT;
        crew.forEach(([g, arm, puff, y, lag], i) => { const k = ease(lag, lag + 0.3, d); g.visible = k > 0.01; g.scale.setScalar(k * 1.15); g.position.y = y + Math.sin(k * Math.PI) * 0.8 + Math.abs(Math.sin(d * 5 + i * 1.3)) * 0.16 * k; arm.rotation.z = -0.15 + Math.sin(d * 11 + i) * 0.45; const q = (d - lag) / 0.6; puff.material.opacity = d > 0 && q > 0 && q < 1 ? (1 - q) * 0.8 : 0; puff.scale.setScalar(0.5 + Math.max(0, q)); });
        cranes.forEach(([g, wings], i) => { const e = d - 0.15 - i * 0.13; g.visible = e > 0; if (e <= 0) return;
          const rise = 1 - Math.exp(-e * 0.7), side = (i % 3 - 1) * 2.6 - 2.5 * rise * (i % 2 ? 1 : 1.8), up = 1.6 + rise * (3.2 + (i * 1.7) % 2.2);
          g.position.set(-16.5, 12, -37.6).addScaledVector(R, side + (i - 4) * 0.45 + Math.sin(e * 1.3 + i) * 0.3).addScaledVector(U, up + Math.sin(e * 2 + i) * 0.2); g.rotation.set(-0.25, -1.2 + Math.sin(e + i) * 0.2, 0); g.scale.setScalar(Math.min(1, e * 3) * 1.35);
          for (const [wg, s] of wings) wg.rotation.z = s * Math.sin(e * 9 + i) * 0.6; });
      });
    }
    // 夜の玉は小さいので、足元に淡い輪を添える
    { const ring = halo('#ffd890', 0.34, 0.85, true); add(ring); anim.push((t, w) => { const b = w.ball; ring.visible = phase.value > 0.6 && !b.dead && b.ground; ring.position.set(b.x, b.y - 0.27, b.z); }); }
    // 夜の玉の縁を青白く光らせる
    { const rim = fx(new THREE.Mesh(ball(0.335, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = -p.xyz; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'varying vec3 n; varying vec3 v; void main() { float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.0); gl_FragColor = vec4(vec3(0.6, 0.85, 1.0) * f * 1.8, f); }' })));
      add(rim); anim.push((t, w) => { const b = w.ball; rim.visible = phase.value > 0.5 && phase.value < 3.4 && !b.dead; rim.position.set(b.x, b.y, b.z); }); }
    // 蛍
    { const n = 90, geo = new THREE.SphereGeometry(0.035, 5, 4), flies = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.6, 0.7) }), n), base = Array.from({ length: n }, (_, i) => (i < 60 ? [24 + r() * 26, -0.4 + r() * 2.2, 20 + r() * 26] : [1 + r() * 13, -1.5 + r() * 1.5, -2.6 + r() * 1])); flies.frustumCulled = false; add(fx(flies));
      anim.push((t) => { base.forEach(([x, y, z], i) => { flies.setMatrixAt(i, place([x + Math.sin(t * 0.7 + i) * 0.5, y + Math.sin(t * 1.3 + i * 2) * 0.25, z + Math.cos(t * 0.6 + i * 3) * 0.5], [0, 0, 0], 0.4 + Math.max(0, Math.sin(t * 2 + i * 1.7)))); }); flies.instanceMatrix.needsUpdate = true; }); }
    for (const [x, z] of pools.splice(0)) for (const [y, rr, op] of [[-0.95, 2.2, 0.3], [0.03, 1.3, 0.16]]) { if (y > 0 && z < 0) continue; const h = halo('#ff9a3c', op, rr, true); h.position.set(x, y, z); add(h); }
    B.flush(group, { paint: M.paint(), gloss: M.gloss(), metal: M.metal(), glow: M.glow() });
  },
};
