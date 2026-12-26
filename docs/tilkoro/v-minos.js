// 糸をたどる迷宮。白い港の昼から暗い迷宮へ下り、夜明けの丘に出る
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, SEA = -2, C = [29, 33], Y = 2.8, TOP = 12, R = 0.3;
const WALL_R = 7.65;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };

// ───── 形
const O = new THREE.Object3D();
const put = (g, p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix(); return g.applyMatrix4(O.matrix); };
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, col = lin(c), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return q;
};
const box = (w, h, d, c, p, r, s) => tint(put(new THREE.BoxGeometry(w, h, d), p, r, s), c);
const cylg = (r0, r1, h, c, p, r, k = 12, s) => tint(put(new THREE.CylinderGeometry(r0, r1, h, k), p, r, s), c);
const ball = (rad, c, p, s = 1, a = 12, b = 9, r) => tint(put(new THREE.SphereGeometry(rad, a, b), p, r, s), c);
const cone = (rad, h, c, p, r, k = 8, s) => tint(put(new THREE.ConeGeometry(rad, h, k), p, r, s), c);
const torus = (rad, t, c, p, r, a = 6, b = 24, arc = TAU) => tint(put(new THREE.TorusGeometry(rad, t, a, b, arc), p, r), c);
const tube = (pts, rad, c, seg = 24, k = 6) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, rad, k, false), c);

const made = {};
const once = (k, f) => (made[k] ||= f());
const paint = () => once('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
const gloss = () => once('gloss', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.15 }));
const bronze = () => once('bronze', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.8 }));
const glowing = (k, color, gain) => once('glow-' + k, () => { const m = new THREE.MeshBasicMaterial({ color: lin(color).multiplyScalar(gain), fog: false }); return m; });
const solid = (list, m = paint()) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const soft = () => once('soft', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const halo = (color, size, opacity = 1) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: lin(color), opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); o.scale.setScalar(size); return fx(o); };

// ───── 床の絵
const pic = (k, size, draw) => once('pic-' + k, () => { const t = canvasTex(size, (g, s) => draw(g, s, rng(k.length * 77 + 3))); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const speckle = (g, s, r, n, dark, light, w = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? dark : light; g.beginPath(); g.arc(r() * s, r() * s, r() * w + 0.5, 0, TAU); g.fill(); } };
// 大きさの違う石を互い違いに
const ashlar = (g, s, r, rows, tone, seam, gap) => {
  g.fillStyle = seam; g.fillRect(0, 0, s, s);
  const h = s / rows;
  for (let j = 0; j < rows; j++) {
    const start = r() * s; let x = 0;
    while (x < s) {
      const w = Math.min(s - x, h * (0.9 + r() * 1.1));
      for (const off of [start, start - s]) { g.fillStyle = tone(j, x); g.beginPath(); g.roundRect(off + x + gap, j * h + gap, w - gap * 2, h - gap * 2, h * 0.16); g.fill(); }
      x += w;
    }
  }
};
const P = {
  plaster: () => pic('plaster', 512, (g, s, r) => {
    g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, s, s); speckle(g, s, r, 1400, 'rgba(150,135,100,.16)', 'rgba(255,255,255,.7)', 4);
    g.strokeStyle = 'rgba(120,110,85,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 36; y += (r() - 0.5) * 36; g.lineTo(x, y); } g.stroke(); }
  }),
  tiles: () => pic('tiles', 1024, (g, s, r) => {
    g.fillStyle = '#f2e3c4'; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, 'rgba(120,80,40,.12)', 'rgba(255,250,230,.5)', 5);
    const q = s / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.save(); g.translate(i * q + q / 2, j * q + q / 2);
      g.strokeStyle = '#b63a22'; g.lineWidth = 16; g.strokeRect(-q / 2 + 10, -q / 2 + 10, q - 20, q - 20);
      g.strokeStyle = '#1f5f8c'; g.lineWidth = 6; g.strokeRect(-q / 2 + 34, -q / 2 + 34, q - 68, q - 68);
      const kind = (i + 2 * j) % 4;
      if (kind === 0 || kind === 3) { // いるか
        g.rotate(kind ? Math.PI * 0.8 : -0.25); g.fillStyle = '#2a6f9e'; g.beginPath(); g.moveTo(-150, 30); g.bezierCurveTo(-60, -110, 90, -90, 150, 10); g.lineTo(185, 16); g.lineTo(150, 30); g.bezierCurveTo(60, -20, -50, -10, -130, 55); g.lineTo(-175, 90); g.lineTo(-155, 45); g.lineTo(-190, 25); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(-10, -72); g.lineTo(10, -130); g.lineTo(45, -66); g.fill(); g.fillStyle = '#f6efdc'; g.beginPath(); g.moveTo(-100, 20); g.bezierCurveTo(-30, -30, 70, -28, 140, 18); g.bezierCurveTo(60, -4, -30, 0, -100, 20); g.fill(); g.fillStyle = '#10202c'; g.beginPath(); g.arc(112, -16, 9, 0, TAU); g.fill();
      } else if (kind === 1) { // たこ
        g.strokeStyle = '#a8391f'; g.lineCap = 'round';
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2; g.lineWidth = 20; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(Math.cos(a) * 80, Math.sin(a) * 80, Math.cos(a + 0.6) * 130, Math.sin(a + 0.6) * 130, Math.cos(a + 0.2) * 165, Math.sin(a + 0.2) * 165); g.stroke(); }
        g.fillStyle = '#c4482a'; g.beginPath(); g.ellipse(0, -12, 56, 70, 0, 0, TAU); g.fill();
        for (const x of [-22, 22]) { g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(x, 4, 15, 0, TAU); g.fill(); g.fillStyle = '#20100a'; g.beginPath(); g.arc(x, 6, 7, 0, TAU); g.fill(); }
      } else { // 魚の群れと波
        g.strokeStyle = '#1f5f8c'; g.lineWidth = 8; for (const y of [-120, 120]) { g.beginPath(); for (let x = -160; x <= 160; x += 8) g.lineTo(x, y + Math.sin(x / 26) * 14); g.stroke(); }
        for (const [x, y, c] of [[-70, -40, '#c9861f'], [50, -5, '#2a6f9e'], [-30, 55, '#a8391f']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 58, 26, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - 46, y); g.lineTo(x - 92, y - 30); g.lineTo(x - 92, y + 30); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 32, y - 6, 8, 0, TAU); g.fill(); }
      }
      g.restore();
    }
  }),
  rough: () => pic('rough', 512, (g, s, r) => { ashlar(g, s, r, 4, () => `hsl(${28 + r() * 18},${8 + r() * 10}%,${42 + r() * 18}%)`, '#2a241f', 4); speckle(g, s, r, 2600, 'rgba(0,0,0,.28)', 'rgba(255,240,210,.22)', 2.5); }),
  grass: () => pic('grass', 512, (g, s, r) => {
    g.fillStyle = '#86a84a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) { const x = r() * s, y = r() * s; g.strokeStyle = `hsl(${70 + r() * 40},${40 + r() * 25}%,${32 + r() * 32}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y - 5 - r() * 9); g.stroke(); }
    for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, c = ['#fff7ea', '#f4d13c', '#e2452f', '#b9a0ee'][i & 3]; g.fillStyle = c; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * TAU / 5) * 4.5, y + Math.sin(k * TAU / 5) * 4.5, 3.4, 0, TAU); g.fill(); } g.fillStyle = '#5a3a10'; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
  }),
  // 迷宮の床。同心円の道に沿って石を敷く
  maze: () => pic('maze', 2048, (g, s, r) => {
    const m = s / 2, u = m / WALL_R;
    g.fillStyle = '#17131a'; g.fillRect(0, 0, s, s);
    const rings = [0, 0.9, 1.95, 3, 3.78, 4.55, 5.33, 6.1, 6.88, 7.7];
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1], b = rings[k], n = Math.max(6, Math.round(TAU * (a + b) / 2 / 0.95)), off = r();
      for (let i = 0; i < n; i++) {
        const t0 = (i + off) / n * TAU, t1 = (i + 1 + off) / n * TAU, l = 27 + r() * 17 + (k % 2) * 4;
        g.fillStyle = `hsl(${k < 4 ? 24 : 222 + r() * 22},${k < 4 ? 22 : 9}%,${l}%)`;
        g.beginPath(); g.arc(m, m, b * u - 4, t0 + 4 / (b * u), t1 - 4 / (b * u)); g.arc(m, m, Math.max(1, a * u + 4), t1 - 4 / (b * u), t0 + 4 / (b * u), true); g.fill();
      }
    }
    speckle(g, s, r, 9000, 'rgba(0,0,0,.3)', 'rgba(220,225,255,.16)', 4);
    // 中心の間の渦の模様
    g.strokeStyle = 'rgba(214,170,90,.8)'; g.lineWidth = 13; g.beginPath(); for (let t = 0; t < 4.2 * TAU; t += 0.1) g.lineTo(m + Math.cos(t) * t * u * 0.085, m + Math.sin(t) * t * u * 0.085); g.stroke();
  }),
};
const M = {
  plaster: () => once('mp', () => new THREE.MeshStandardMaterial({ map: P.plaster(), vertexColors: true, roughness: 0.85 })),
  tiles: () => once('mt', () => new THREE.MeshStandardMaterial({ map: P.tiles(), vertexColors: true, roughness: 0.5 })),
  rough: () => once('mr', () => new THREE.MeshStandardMaterial({ map: P.rough(), bumpMap: P.rough(), bumpScale: 1.2, vertexColors: true, roughness: 0.92 })),
  grass: () => once('mg', () => new THREE.MeshStandardMaterial({ map: P.grass(), vertexColors: true, roughness: 0.95 })),
  maze: () => once('mz', () => new THREE.MeshStandardMaterial({ map: P.maze(), bumpMap: P.maze(), bumpScale: 1.4, roughness: 0.82 })),
  sea: () => once('sea', () => {
    const t = pic('seaw', 512, (g, s, r) => {
      g.fillStyle = '#c8d8e0'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
      for (let i = 0; i < 420; i++) { const x = r() * s, y = r() * s, w = 8 + r() * 26; g.strokeStyle = r() < 0.45 ? 'rgba(255,255,255,.95)' : 'rgba(95,130,160,.45)'; g.lineWidth = 1.5 + r() * 3; for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { g.beginPath(); g.moveTo(x + dx - w, y + dy); g.quadraticCurveTo(x + dx, y + dy - w * 0.35, x + dx + w, y + dy); g.stroke(); } }
    });
    t.repeat.set(34, 34);
    return new THREE.MeshStandardMaterial({ map: t, color: lin('#2b8fd0'), roughness: 0.38, metalness: 0.1 });
  }),
};

// ───── 港
const house = (x, y, z, w, h, d, door) => [
  box(w, h, d, '#fbf7ee', [x, y + h / 2, z]), box(w + 0.16, 0.14, d + 0.16, '#efe6d4', [x, y + h + 0.05, z]),
  box(0.06, 0.8, 0.46, door, [x + w / 2 + 0.02, y + 0.4, z - d * 0.16]), box(0.06, 0.34, 0.34, door, [x + w / 2 + 0.02, y + h * 0.66, z + d * 0.2]),
  box(0.34, 0.34, 0.06, door, [x - w * 0.12, y + h * 0.62, z + d / 2 + 0.02]),
];
const boat = (hull, trim) => [
  tint(put(new THREE.SphereGeometry(1, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0.45, 0], [0, 0, 0], [1.5, 0.65, 0.62]), hull),
  torus(1, 0.07, trim, [0, 0.46, 0], [Math.PI / 2, 0, 0], 6, 32).scale(1.5, 1, 0.62), box(2.2, 0.06, 0.9, '#c89a62', [0, 0.36, 0]),
  cylg(0.04, 0.05, 1.7, '#8a5a30', [0.1, 1.2, 0]), tint(put(new THREE.ConeGeometry(0.7, 1.3, 3, 1, true), [0.45, 1.35, 0], [0, 0, 0], [1, 1, 0.05]), '#fff2d8'),
  ...[-1, 1].map((s) => ball(0.1, '#fdfaf0', [1.2, 0.47, s * 0.34], [1, 1, 0.3])),
];
// 赤い柱。上が太い
const column = (x, y, z, h) => [
  cylg(0.34, 0.24, h, '#b23320', [x, y + h / 2, z], undefined, 14), cylg(0.34, 0.34, 0.12, '#2a2024', [x, y + 0.06, z]),
  cylg(0.52, 0.34, 0.22, '#231c22', [x, y + h + 0.11, z], undefined, 14), box(1.0, 0.16, 1.0, '#231c22', [x, y + h + 0.3, z]), torus(0.36, 0.035, '#e8b84a', [x, y + h - 0.02, z], [Math.PI / 2, 0, 0]),
];
const pithos = (s, body = '#b8682f') => {
  const prof = [[0, 0], [0.24, 0], [0.4, 0.22], [0.47, 0.52], [0.38, 0.8], [0.24, 0.9], [0.31, 0.98], [0.2, 0.98]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
  return [tint(new THREE.LatheGeometry(prof, 16), body), ...[0.3, 0.6].map((h) => torus((h < 0.5 ? 0.43 : 0.45) * s, 0.025 * s, '#3a2016', [0, h * s, 0], [Math.PI / 2, 0, 0])),
    ...[-1, 1].map((k) => torus(0.12 * s, 0.035 * s, body, [k * 0.36 * s, 0.78 * s, 0], [0, 0, 0], 6, 14))];
};
const leaf = (c, p, r, k = 1) => tint(put(new THREE.OctahedronGeometry(0.11 * k), p, r, [1.7, 0.45, 0.8]), c);
// 葉を散らした房。中心 (x,y,z)、半径 rad
const tuft = (x, y, z, rad, n, r, tones = ['#8fa477', '#a9bb8c', '#748c5e', '#c2cfa4']) => [...Array(n)].map((_, i) => {
  const a = r() * TAU, h = r() * 2 - 1, d = rad * (0.45 + 0.55 * r()) * Math.sqrt(1 - h * h * 0.8);
  return leaf(tones[i % tones.length], [x + Math.cos(a) * d, y + h * rad * 0.65, z + Math.sin(a) * d], [r() - 0.5, r() * TAU, r() - 0.5], 0.8 + r() * 0.6);
});
const olive = (x, y, z, s, r) => {
  const q = [tube([[x, y, z], [x + 0.18 * s, y + 0.5 * s, z - 0.1 * s], [x - 0.08 * s, y + 0.95 * s, z + 0.06 * s], [x + 0.02 * s, y + 1.4 * s, z]], 0.14 * s, '#7a624a', 10, 6)];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU, p = i ? [x + Math.cos(a) * (0.5 + 0.35 * r()) * s, y + (1.3 + r() * 0.55) * s, z + Math.sin(a) * (0.5 + 0.35 * r()) * s] : [x, y + 1.95 * s, z];
    q.push(tube([[x, y + 0.9 * s, z], [(x + p[0]) / 2, p[1] - 0.15 * s, (z + p[2]) / 2], p], 0.045 * s, '#6a5440', 6, 4), ball(0.2 * s, '#6e8658', p, [1, 0.6, 1], 7, 5), ...tuft(p[0], p[1], p[2], 0.46 * s, 58, r));
  }
  return q;
};
const octopus = () => [
  ball(0.22, '#d0583a', [0, 0.2, 0], [1, 1.2, 1]), ...[-1, 1].flatMap((s) => [ball(0.075, '#fff8ea', [s * 0.09, 0.2, 0.19]), ball(0.04, '#1c1012', [s * 0.09, 0.2, 0.25])]),
  ...[...Array(8)].map((_, i) => { const a = i / 8 * TAU; return tube([[0, 0.05, 0], [Math.cos(a) * 0.24, 0.02, Math.sin(a) * 0.24], [Math.cos(a + 0.5) * 0.38, 0.08, Math.sin(a + 0.5) * 0.38]], 0.04, '#c04a30', 8, 5); }),
];
const cat = () => [
  ball(0.3, '#e0913c', [0, 0.18, 0], [1.3, 0.72, 1]), tube([[-0.34, 0.12, 0], [-0.4, 0.1, 0.3], [-0.05, 0.08, 0.36], [0.2, 0.1, 0.3]], 0.065, '#c9762a', 14, 6),
  ...[-0.16, 0.02, 0.18].map((x) => torus(0.215, 0.02, '#a85a1c', [x, 0.18, 0], [0, Math.PI / 2, 0], 4, 14, Math.PI)),
];
const catHead = () => [
  ball(0.19, '#e0913c', [0, 0, 0]), ...[-1, 1].flatMap((s) => [cone(0.07, 0.13, '#c9762a', [0, 0.19, s * 0.1], [s * 0.25, 0, 0], 4), box(0.02, 0.018, 0.08, '#3a1c08', [0.18, 0.03, s * 0.075])]),
  ball(0.035, '#f0a0a0', [0.19, -0.04, 0]),
];
const gecko = () => [ball(0.09, '#8fcf6a', [0, 0, 0], [2, 0.5, 0.8]), ball(0.07, '#a4dc7a', [0.22, 0, 0], [1.2, 0.6, 1]), tube([[-0.16, 0, 0], [-0.32, 0, 0.07], [-0.46, 0, -0.03]], 0.025, '#8fcf6a', 8, 4),
  ...[-1, 1].flatMap((s) => [-0.08, 0.12].map((x) => ball(0.035, '#6fae4c', [x, -0.02, s * 0.1], [1, 0.4, 1.6], 6, 4))), ...[-1, 1].map((s) => ball(0.022, '#111', [0.27, 0.035, s * 0.04], 1, 6, 4))];

// ───── 牛の子。前は +x
function calf() {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), legs = [];
  const HIDE = '#9a5c34', CREAM = '#f3dfbd', DARK = '#4a2c1c';
  body.add(solid([ball(0.55, HIDE, [0, 0, 0], [1.3, 0.92, 0.95], 20, 14), ball(0.4, CREAM, [0.18, -0.18, 0], [1.3, 0.7, 1.05], 14, 10), ball(0.26, HIDE, [0.55, 0.22, 0], [1, 1.1, 1]), ball(0.2, CREAM, [-0.25, 0.34, 0.22], [1.3, 0.5, 1.1])]));
  head.add(solid([ball(0.38, HIDE, [0, 0, 0], [1, 0.95, 1.05], 20, 14), ball(0.24, CREAM, [0.27, -0.12, 0], [1, 0.82, 1.15], 16, 10), ball(0.14, CREAM, [0.3, 0.12, 0], [0.7, 1.3, 0.55]),
    ...[-1, 1].flatMap((s) => [ball(0.035, DARK, [0.49, -0.1, s * 0.09]), cone(0.075, 0.26, '#f7edd2', [-0.02, 0.38, s * 0.2], [s * 0.45, 0, 0]), ball(0.16, HIDE, [-0.06, 0.16, s * 0.43], [0.6, 0.55, 1.25]), ball(0.1, '#e8a593', [-0.02, 0.16, s * 0.45], [0.5, 0.45, 1.2])]),
    ball(0.12, DARK, [0.02, 0.36, 0], [1, 0.6, 1.3])]));
  const shut = solid([-1, 1].map((s) => torus(0.07, 0.016, '#2a150a', [0.335, 0.055, s * 0.19], [0, Math.PI / 2 - s * 0.45, Math.PI], 5, 10, Math.PI)));
  const open = solid([-1, 1].flatMap((s) => [ball(0.075, '#1a0e08', [0.32, 0.06, s * 0.19]), ball(0.024, '#ffffff', [0.385, 0.095, s * 0.18])]), gloss());
  head.add(shut, open);
  for (const x of [-0.42, 0.42]) for (const s of [-1, 1]) { const leg = new THREE.Group(); leg.add(solid([cylg(0.13, 0.1, 0.44, HIDE, [0, -0.2, 0]), cylg(0.11, 0.12, 0.13, DARK, [0, -0.46, 0])])); leg.position.set(x, -0.28, s * 0.3); legs.push(leg); body.add(leg); }
  tail.add(solid([tube([[0, 0, 0], [-0.22, -0.1, 0.05], [-0.26, -0.45, 0.1]], 0.04, HIDE, 10, 5), ball(0.1, DARK, [-0.26, -0.5, 0.1], [1, 1.4, 1])])); tail.position.set(-0.68, 0.12, 0);
  head.add(solid([...[-1, 1].flatMap((s) => [ball(0.06, '#ee9a8a', [0.34, -0.07, s * 0.24], [0.45, 0.7, 1], 8, 6), ...[0, 1, 2].map((i) => box(0.012, 0.07, 0.014, '#2a150a', [0.365, 0.13 - i * 0.012, s * (0.16 + i * 0.04)], [s * (0.2 + i * 0.35), 0, 0]))]),
    torus(0.085, 0.012, '#6a3020', [0.49, -0.17, 0], [0, Math.PI / 2, Math.PI], 5, 12, Math.PI), ball(0.06, '#c4231c', [0.12, -0.36, 0], 1, 8, 6), ball(0.075, '#e8b84a', [0.16, -0.46, 0], [1, 1.2, 1], 10, 8)]));
  g.userData.head = head;
  head.position.set(0.8, 0.45, 0); body.add(head, tail); g.add(body);
  // up: 0 寝ている、1 立っている
  g.userData.pose = (t, up, walk) => {
    body.position.y = mix(0.44, 0.83, up) + (walk ? Math.abs(Math.sin(t * 8)) * 0.05 : 0);
    body.scale.y = 1 + (1 - up) * Math.sin(t * 2) * 0.035;
    legs.forEach((leg, i) => { leg.rotation.z = mix(i < 2 ? -1.45 : 1.45, walk ? Math.sin(t * 8 + (i % 3 ? Math.PI : 0)) * 0.5 : 0, up); leg.position.y = mix(-0.22, -0.28, up); });
    head.position.set(mix(0.78, 0.74, up), mix(-0.05, 0.5, up), mix(0.12, 0, up)); head.rotation.set((1 - up) * 0.3, 0, mix(-0.2, 0.04 + Math.sin(t * 1.3) * 0.05, up));
    tail.rotation.x = Math.sin(t * 2.3) * 0.5 * up;
    shut.visible = up < 0.5; open.visible = up >= 0.5 && Math.sin(t * 1.7) < 0.985;
  };
  return g;
}

// ───── 糸と、糸をたどる牛の子
function thread(kit) {
  const MAX = 3600, red = glowing('thread', '#ff2414', 3.3);
  const strip = (width, material) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 12), 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex([...Array(MAX)].flatMap((_, i) => [0, 1, 2, 2, 1, 3].map((k) => k + i * 4))); g.setDrawRange(0, 0);
    const o = new THREE.Mesh(g, material); o.frustumCulled = false; return { o, g, width };
  };
  const core = strip(0.095, red);
  core.o.material.side = THREE.DoubleSide;
  const aura = strip(0.34, new THREE.MeshBasicMaterial({ color: lin('#ff2a18'), transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  const wide = strip(0.95, new THREE.MeshBasicMaterial({ color: lin('#ff2010'), transparent: true, opacity: 0.085, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  fx(core.o); fx(aura.o); fx(wide.o); kit.group.add(core.o, aura.o, wide.o);
  let n = 0, seen = null, done = 0;
  const segment = (s, a, b, lift) => {
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), nx = l < 1e-3 ? s.width / 2 : -dz / l * s.width / 2, nz = l < 1e-3 ? 0 : dx / l * s.width / 2, y = lift - R + 0.035;
    s.g.attributes.position.array.set([a.x + nx, a.y + y, a.z + nz, a.x - nx, a.y + y, a.z - nz, b.x + nx, b.y + y, b.z + nz, b.x - nx, b.y + y, b.z - nz], n * 12);
  };
  return {
    update(w) {
      const pts = w.trail || [];
      if (pts !== seen) { seen = pts; done = n = 0; }
      for (let i = Math.max(1, done); i < pts.length && n < MAX; i++) {
        const a = pts[i - 1], p = pts[i];
        if (p.s - a.s > 2.5) continue;
        segment(core, a, p, 0.012); segment(aura, a, p, 0); segment(wide, a, p, -0.008); n++;
      }
      done = pts.length;
      for (const s of [core, aura, wide]) { s.g.attributes.position.needsUpdate = true; s.g.setDrawRange(0, n * 6); }
    },
    // 玉から dist だけうしろの糸の上の点
    behind(dist) {
      const pts = seen || [];
      if (!pts.length) return null;
      const to = pts[pts.length - 1].s - dist;
      for (let i = pts.length - 1; i >= 0; i--) if (pts[i].s <= to) return pts[i];
      return null;
    },
  };
}

function friend(kit) {
  const g = calf(), NEST = [27.05, Y, 32.1];
  const z = [...Array(3)].map(() => { const o = halo('#d8ecff', 0.3, 0.85); kit.group.add(o); return o; });
  const warm = halo('#ffb060', 4.2, 0.22); warm.position.set(NEST[0] + 0.4, Y + 0.7, NEST[2]); kit.group.add(warm);
  // 朝日でのびる大きな影
  const shade = fx(new THREE.Mesh(new THREE.CircleGeometry(0.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft(), color: lin('#10240a'), transparent: true, opacity: 0, depthWrite: false })));
  g.scale.setScalar(1.3); kit.group.add(g, shade);
  let dawn = 0;
  kit.anim.push((t, w) => {
    const c = w.calf, up = c ? c.up : 0;
    g.position.set(c ? c.x : NEST[0], c ? c.y : NEST[1], c ? c.z : NEST[2]); g.rotation.y = c ? c.face : -0.35;
    g.userData.pose(t, ease(0, 1, up), c?.walk);
    // 朝の丘では、顔をこちらへ向ける
    const turn = dawn * (-0.7 - (c ? c.face : 0));
    g.userData.head.scale.setScalar(1 + 0.26 * dawn);
    g.userData.head.rotation.y = Math.atan2(Math.sin(turn), Math.cos(turn));
    warm.visible = !w.rung;
    z.forEach((o, i) => { const k = (t * 0.35 + i / 3) % 1; o.visible = !w.rung; o.position.set(NEST[0] + 0.9 + k * 0.5, NEST[1] + 0.9 + k * 1.5, NEST[2] - 0.3); o.scale.setScalar(0.12 + 0.3 * Math.sin(k * Math.PI)); });
    dawn = c && c.up >= 1 && c.y > TOP - 0.2 ? clamp((20.5 - c.z) / 2) : 0;
    shade.visible = dawn > 0.02; shade.material.opacity = 0.7 * dawn;
    shade.position.set(g.position.x + 1.25, TOP + 0.1, g.position.z + 1.25); shade.rotation.y = -Math.PI / 4; shade.scale.set(4.6, 1, 1.7);
  });
}

// ───── 場所ごとの飾り
function harbor(add, kit) {
  const r = rng(11), q = [];
  // 港の土台
  q.push(box(5.4, 13.6, 4.4, '#e9dfca', [5.5, 5.0, 4]), box(5.6, 0.22, 4.6, '#2f6fb0', [5.5, 11.55, 4]));
  for (const [x, y, z, w, h, d, c] of [[2.0, 12, 0.4, 2.2, 1.9, 2.0, '#2468a8'], [5.2, 12, 0.0, 1.9, 1.3, 1.7, '#2a7fb8'], [0.6, 11, 3.8, 1.8, 1.7, 2.2, '#2468a8'], [8.4, 9.4, 0.4, 2.0, 1.6, 2.0, '#b23320'], [0.6, 8.6, 7.4, 2.0, 1.6, 1.9, '#2a7fb8']]) {
    q.push(...house(x, y, z, w, h, d, c), box(w + 1.1, y - SEA, d + 1.1, '#ded3bd', [x, (y + SEA) / 2 - 0.01, z]), box(w + 2.2, (y - SEA) * 0.55, d + 2.2, '#cbbd9e', [x, SEA + (y - SEA) * 0.275, z]));
  }
  for (let i = 0; i < 26; i++) q.push(ball(0.16 + r() * 0.1, i % 3 ? '#e0468a' : '#4f8a4a', [0.9 + r() * 0.5, 12.2 + r() * 1.3, 4.6 + r() * 0.4], 1, 6, 5));
  // 干しだこの綱
  q.push(cylg(0.04, 0.05, 1.3, '#8a5a30', [3.15, 12.65, 2.05]), cylg(0.04, 0.05, 1.3, '#8a5a30', [6.9, 12.65, 2.05]), box(3.8, 0.025, 0.025, '#5a4028', [5.02, 13.25, 2.05]));
  for (let i = 0; i < 4; i++) { const x = 3.8 + i * 0.82; q.push(ball(0.14, '#d9876a', [x, 13.02, 2.05], [1, 1.2, 0.5])); for (let k = -2; k <= 2; k++) q.push(cylg(0.025, 0.012, 0.3, '#c9725a', [x + k * 0.055, 12.76, 2.05], [0, 0, k * 0.2], 5)); }
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, x = 4 + Math.cos(a) * (6.2 + r() * 1.6), z = 3.5 + Math.sin(a) * (5.4 + r() * 1.6); if (x > 8 && z > 5) continue; q.push(tint(put(new THREE.DodecahedronGeometry(0.7 + r() * 0.9), [x, SEA + 0.2, z], [r() * 3, r() * 3, r() * 3], [1, 0.7 + r() * 0.7, 1]), `hsl(${32 + r() * 14},${18 + r() * 12}%,${52 + r() * 18}%)`)); }
  // 土台の石の段、窓、植木鉢、波打ちぎわの泡
  for (const [x, y, z, w, d, c] of [[2.0, 12, 0.4, 2.2, 2.0, '#2468a8'], [5.2, 12, 0.0, 1.9, 1.7, '#b23320'], [0.6, 11, 3.8, 1.8, 2.2, '#2a7fb8'], [8.4, 9.4, 0.4, 2.0, 2.0, '#2468a8'], [0.6, 8.6, 7.4, 2.0, 1.9, '#b23320']]) {
    const bw = w + 1.1, bd = d + 1.1, wx = (dx) => x + dx, front = z + bd / 2;
    q.push(box(bw + 0.14, 0.16, bd + 0.14, c, [x, y - 0.1, z]), box(bw + 0.1, 0.1, bd + 0.1, '#b9a887', [x, y - 2.6, z]));
    for (const [dy, dx] of [[1.0, -0.6], [1.0, 0.6], [2.0, 0.05], [3.6, -0.5], [3.6, 0.7]]) {
      q.push(box(0.34, 0.5, 0.06, '#31495f', [wx(dx), y - dy, front + 0.02]), box(0.48, 0.08, 0.14, '#f7f2e6', [wx(dx), y - dy - 0.3, front + 0.05]));
      q.push(box(0.06, 0.5, 0.34, '#31495f', [x + bw / 2 + 0.02, y - dy - 0.4, z + dx]), box(0.14, 0.08, 0.48, '#f7f2e6', [x + bw / 2 + 0.05, y - dy - 0.7, z + dx]));
    }
    q.push(cylg(0.16, 0.11, 0.3, '#c4773a', [wx(bw / 2 - 0.3), y + 0.15, front - 0.25]), ball(0.2, '#4f8a4a', [wx(bw / 2 - 0.3), y + 0.42, front - 0.25], 1, 7, 6), ball(0.09, '#e0468a', [wx(bw / 2 - 0.24), y + 0.56, front - 0.18], 1, 6, 5));
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; q.push(ball(0.28 + r() * 0.2, '#eef8fb', [x + Math.cos(a) * (w / 2 + 1.3), SEA, z + Math.sin(a) * (d / 2 + 1.3)], [1.4, 0.16, 1.4], 7, 4)); }
  }
  add(solid(q));
  // 帆布の風車
  const mill = solid([cylg(0.7, 0.95, 2.6, '#f4efe2', [0, 1.3, 0], [0, 0, 0], 14), cone(0.86, 0.8, '#b23320', [0, 3.0, 0], [0, 0, 0], 14), box(0.3, 0.6, 0.1, '#2468a8', [0, 0.35, 0.93]), box(1.9, 7, 1.9, '#d8ccb2', [0, -3.5, 0]), box(2.2, 0.16, 2.2, '#2468a8', [0, -0.08, 0])]);
  const sails = solid([...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = i / 6 * TAU, cs = Math.cos(a), sn = Math.sin(a); return [box(1.5, 0.05, 0.05, '#7a4a28', [cs * 0.75, sn * 0.75, 0], [0, 0, a]), cone(0.3, 1.0, i % 2 ? '#f7f2e6' : '#e8c9a0', [cs * 0.95 - sn * 0.17, sn * 0.95 + cs * 0.17, 0], [0, 0, a + Math.PI / 2], 3, [1, 1, 0.12])]; }), ball(0.16, '#7a4a28', [0, 0, 0])]);
  mill.position.set(-1.6, 10.4, 7.4); mill.rotation.y = Math.PI / 4; sails.position.set(0, 2.5, 0.95); mill.add(sails); add(mill);
  kit.anim.push((t) => { sails.rotation.z = t * 0.7; });
  // 船は波で揺れる
  for (const [x, z, hull, trim, ry, ph] of [[13.6, -1.4, '#c23a2a', '#f4efe0', 0.4, 0], [-0.6, 14.6, '#2468a8', '#f4c84a', 1.9, 2], [23.0, -2.0, '#f2eee2', '#2468a8', 1.0, 4]]) {
    const o = solid(boat(hull, trim)); o.position.set(x, SEA - 0.05, z); o.rotation.y = ry; add(o);
    kit.anim.push((t) => { o.position.y = SEA - 0.05 + Math.sin(t * 1.2 + ph) * 0.09; o.rotation.z = Math.sin(t * 0.9 + ph) * 0.06; });
  }
  // 寝ている猫。玉が来ると頭を上げる
  const c = solid(cat()), h = solid(catHead()); c.position.set(6.2, 12, 5.6); h.position.set(6.55, 12.2, 5.6); add(solid([box(1.3, 14, 0.8, '#efe6d4', [6.2, 4.98, 5.62])]), c, h); let k = 0;
  kit.anim.push((t, w) => { k += ((Math.hypot(w.ball.x - 6.2, w.ball.z - 5) < 2.6 ? 1 : 0) - k) * 0.08; h.position.y = 12.18 + k * 0.24; h.rotation.y = -k * 0.3; c.scale.y = 1 + Math.sin(t * 2.2) * 0.04; });
  // かもめ
  const gulls = [0, 1, 2].map((i) => { const g = new THREE.Group(), body = solid([ball(0.16, '#ffffff', [0, 0, 0], [1.6, 0.8, 0.8]), ball(0.1, '#ffffff', [0.24, 0.08, 0]), cone(0.035, 0.12, '#f0a020', [0.37, 0.07, 0], [0, 0, -Math.PI / 2])]); const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.add(solid([box(0.2, 0.025, 0.55, '#eef2f6', [0, 0, s * 0.3]), box(0.14, 0.03, 0.18, '#4a5868', [0, 0, s * 0.62])])); g.add(p); return [p, s]; }); g.add(body); add(g); return { g, wings, i }; });
  kit.anim.push((t) => { for (const { g, wings, i } of gulls) { const a = t * 0.34 + i * 2.1; g.position.set(8 + Math.cos(a) * (6 + i), 13.6 + i * 0.5 + Math.sin(t + i) * 0.3, 3 + Math.sin(a) * (4 + i)); g.rotation.y = -a - Math.PI / 2; for (const [p, s] of wings) p.rotation.x = s * Math.sin(t * 6 + i) * 0.45; } });
}

function court(add, kit) {
  const q = [];
  q.push(box(8.3, 10.7, 6.05, '#d6c19a', [16, 3.55, 12.9]));
  for (const x of [12.4, 14.2, 16]) q.push(...column(x, 9, 9.6, 2.5));
  q.push(box(4.8, 0.45, 0.8, '#efe0c0', [14.2, 12.1, 9.6]), box(4.8, 0.14, 0.82, '#b23320', [14.2, 12.4, 9.6]));
  for (const z of [11.6, 13.6, 15.4]) q.push(...column(11.55, 9, z, 2.2));
  q.push(box(0.8, 0.4, 4.9, '#efe0c0', [11.55, 11.75, 13.5]), box(0.82, 0.12, 4.9, '#2a6f9e', [11.55, 12.0, 13.5]));
  add(solid(q));
  // 壺の口から顔を出すたこ
  const jar = solid(pithos(1.1, '#c4773a')); jar.position.set(19.55, 9, 10.45);
  const o = solid(octopus()); o.position.set(19.55, 9.7, 10.45); o.rotation.y = Math.PI / 4; add(jar, o); let k = 0;
  kit.anim.push((t, w) => { k += ((Math.hypot(w.ball.x - 18.5, w.ball.z - 11.5) < 3 ? 1 : 0) - k) * 0.07; o.position.y = 9.55 + k * 0.62 + Math.sin(t * 3) * 0.03 * k; o.rotation.y = Math.PI / 4 + Math.sin(t * 1.4) * 0.3; });
  // 糸を結んだ杭
  add(solid([cylg(0.09, 0.11, 0.7, '#8a5a30', [12.6, 9.35, 10.5]), torus(0.13, 0.05, '#d8231a', [12.6, 9.45, 10.5], [Math.PI / 2, 0, 0]), torus(0.13, 0.05, '#d8231a', [12.6, 9.55, 10.5], [Math.PI / 2, 0, 0])]));
}

const flames = (add, kit, list) => {
  const holders = [];
  for (const [x, y, z] of list) holders.push(cylg(0.1, 0.05, 0.12, '#a8702c', [x, y, z]), cylg(0.025, 0.025, 0.3, '#3a2a20', [x, y - 0.2, z]));
  add(solid(holders, bronze()));
  const im = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), glowing('flame', '#ffb040', 2.6), list.length)), m = new THREE.Matrix4(); im.frustumCulled = false; add(im);
  list.forEach(([x, y, z]) => { const o = halo('#ff8a28', 1.5, 0.5); o.position.set(x, y + 0.14, z); add(o); });
  kit.anim.push((t) => { list.forEach(([x, y, z], i) => { const s = 1 + Math.sin(t * 11 + i * 2.4) * 0.15; m.makeScale(1, 1.8 * s, 1).setPosition(x, y + 0.15, z); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; });
};

function underground(add, kit) {
  const r = rng(23), q = [], stone = () => `hsl(${230 + r() * 30},${10 + r() * 8}%,${18 + r() * 12}%)`;
  // 階段の下を詰める石
  for (let k = 0; k < 14; k++) { const top = 9 - 0.4 * (k + 1) - 0.06; q.push(box(3.3, top - SEA, 1, stone(), [17.5, (top + SEA) / 2, 16.5 + k])); }
  // 階段の両側の低い石垣
  for (let k = 0; k < 14; k++) for (const x of [15.6, 19.4]) { const y = 9 - 0.4 * (k + 1); q.push(box(0.6, 0.5 + r() * (x < 17 ? 1.1 : 0.15), 0.96, stone(), [x, y + (x < 17 ? 0.5 : 0.1), 16.5 + k])); }
  // 地下蔵の底と壁
  q.push(box(4.4, 3.6, 5.4, '#27303c', [17, -0.25, 32.5]));
  for (let i = 0; i < 9; i++) q.push(box(0.7, 2.6 + r() * 1.4, 1, stone(), [14.6, 2.0, 30 + i * 0.62]), box(1, 1.3 + r() * 0.3, 0.6, stone(), [15 + i * 0.5, 2.4, 35.4]));
  // 岸の下
  q.push(box(3, 4.6, 4.1, '#312c36', [20.5, 0.5, 33]));
  add(solid(q));
  for (const [x, z, s] of [[15.6, 34.2, 1.5], [16.6, 34.5, 1.15], [15.5, 30.8, 1.25]]) { const o = solid(pithos(s, '#8a5838')); o.position.set(x, 2.55, z); add(o); kit.anim.push((t) => { o.position.y = 2.55 + Math.sin(t * 1.3 + x) * 0.05; }); }
  // 迷宮の岩盤。縁に切り石と柱が残る断面
  const rock = [tint(put(new THREE.CylinderGeometry(WALL_R + 0.35, WALL_R + 0.9, Y - SEA - 0.06, 48, 1, true), [C[0], (Y + SEA) / 2 - 0.03, C[1]]), '#2b2530')];
  // 大きさの違う切り石。ところどころ欠けて、足もとに落ちている
  for (let y = Y - 0.14, j = 0; y > SEA; j++) {
    const h = [0.42, 0.95, 0.62, 1.15, 0.8, 0.9][j % 6], d = WALL_R + 0.45 + j * 0.1;
    for (let a = j * 0.7, end = a + TAU; a < end - 0.02;) {
      const w = Math.min(0.55 + r() * 1.35, (end - a) * d), da = w / d, m = a + da / 2, out = d + (r() - 0.5) * 0.16;
      a += da;
      const chip = r() < 0.08, tone = `hsl(${18 + r() * 30},${12 + r() * 18}%,${18 + r() * 22 + (j ? 0 : 14)}%)`;
      if (chip) { rock.push(tint(put(new THREE.DodecahedronGeometry(0.2 + r() * 0.14), [C[0] + Math.cos(m) * (d + 0.6 + r()), SEA + 0.2, C[1] + Math.sin(m) * (d + 0.6 + r())], [r() * 3, r() * 3, 0]), tone)); continue; }
      rock.push(box(w - 0.06, h - 0.07, 0.36, tone, [C[0] + Math.cos(m) * out, y - h / 2, C[1] + Math.sin(m) * out], [0, -m + Math.PI / 2, (r() - 0.5) * 0.05]));
    }
    y -= h;
  }
  // 縁から下がるつる
  for (const deg of [8, 27, 72, 101, 134, 158, 318, 352]) {
    const a = deg * Math.PI / 180, len = 1.3 + r() * 2.8, at = (t, side) => { const d = WALL_R + 0.72 + t * len * 0.08, b = a + side / d; return [C[0] + Math.cos(b) * d, Y - 0.05 - t * len, C[1] + Math.sin(b) * d]; };
    for (const k of [0, 1]) {
      const l = k ? 0.6 : 1, sway = (t) => Math.sin(t * 7 + deg + k) * 0.22 + k * 0.45;
      rock.push(tube([0, 0.25, 0.5, 0.75, 1].map((t) => at(t * l, sway(t * l))), 0.028, '#3c5a30', 14, 4));
      for (let i = 0; i < 26 * l; i++) { const t = r() * l, p = at(t, sway(t) + (r() - 0.5) * 0.36); rock.push(leaf(['#5f8a44', '#7aa050', '#456c34'][i % 3], p, [r() * 2, r() * 3, r() * 2], 1.15)); }
    }
  }
  // 灯をともした壁がん
  const niches = [[18, 1.0], [45, -0.2], [68, 1.1], [97, 0.1], [122, 1.0], [146, -0.1], [333, 0.8]].map(([deg, y]) => {
    const a = deg * Math.PI / 180, d = WALL_R + 0.72, p = (k, up) => [C[0] + Math.cos(a) * k, y + up, C[1] + Math.sin(a) * k], turn = [0, -a + Math.PI / 2, 0];
    rock.push(box(0.66, 0.78, 0.12, '#160e10', p(d, 0), turn), box(0.9, 0.14, 0.34, '#c9a878', p(d + 0.05, -0.46), turn), torus(0.36, 0.08, '#c9a878', p(d + 0.06, 0.38), turn, 6, 14, Math.PI),
      box(0.12, 0.8, 0.24, '#a88a64', [p(d + 0.04, 0)[0] - Math.sin(a) * 0.39, y, p(d + 0.04, 0)[2] + Math.cos(a) * 0.39], turn), box(0.12, 0.8, 0.24, '#a88a64', [p(d + 0.04, 0)[0] + Math.sin(a) * 0.39, y, p(d + 0.04, 0)[2] - Math.cos(a) * 0.39], turn));
    return p(d + 0.22, -0.12);
  });
  for (let i = 0; i < 15; i++) { const a = (150 + i * 14.5) * Math.PI / 180, d = WALL_R + 0.75, h = 0.6 + r() * 1.7, x = C[0] + Math.cos(a) * d, z = C[1] + Math.sin(a) * d; if (x < 22.5 && Math.abs(z - 33) < 3) continue; rock.push(cylg(0.3, 0.38, h, stone(), [x, Y + h / 2 - 0.2, z], undefined, 8), box(0.8, 0.18, 0.8, '#6a6070', [x, Y + h - 0.1, z], [0, r(), 0])); }
  add(solid(rock));
  const lamps = [[15.7, 9.6, 17], [15.7, 7.5, 22.5], [15.7, 5.4, 27.5], [19.1, 4.1, 31]];
  for (const d of [30, 100, 195, 250, 300, 345]) { const a = d * Math.PI / 180; lamps.push([C[0] + Math.cos(a) * (WALL_R + 0.15), Y + 0.85, C[1] + Math.sin(a) * (WALL_R + 0.15)]); }
  flames(add, kit, [...lamps, ...niches]);
  // 壁を走るやもり
  const g = solid(gecko()); add(g);
  kit.anim.push((t) => { const k = t * 0.22, step = Math.floor(k), a = (step + ease(0, 0.35, k - step)) * 0.55 + 3.4; g.position.set(C[0] + Math.cos(a) * WALL_R, Y + 0.6, C[1] + Math.sin(a) * WALL_R); g.rotation.y = -a - Math.PI / 2 + Math.sin(t * 14) * (k - step < 0.35 ? 0.25 : 0); });
  // 水しずく
  const drop = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 5), glowing('drop', '#9fe0ff', 1.3), 5)), m = new THREE.Matrix4(); drop.frustumCulled = false; add(drop);
  kit.anim.push((t) => { for (let i = 0; i < 5; i++) { const k = (t * 0.8 + i * 0.37) % 1; m.makeScale(1, 1.8, 1).setPosition(15.6 + i * 0.75, 6.2 - k * k * 3, 30.5 + (i * 1.7) % 4); drop.setMatrixAt(i, m); } drop.instanceMatrix.needsUpdate = true; });
}

// 壁画。0 いるか、1 渦と波
const mural = (kind) => pic('mural' + kind, 512, (g, s, r) => {
  g.fillStyle = kind ? '#b5532f' : '#e6d3a8'; g.fillRect(0, 0, s, s);
  speckle(g, s, r, 900, 'rgba(60,30,15,.2)', 'rgba(255,245,220,.25)', 5);
  g.lineWidth = 22; g.strokeStyle = '#2a1a1c'; g.strokeRect(11, 11, s - 22, s - 22); g.lineWidth = 10; g.strokeStyle = '#d9a23c'; g.strokeRect(30, 30, s - 60, s - 60);
  if (!kind) {
    for (const [x, y, k, a] of [[210, 180, 1, -0.3], [310, 330, -1, 0.15]]) {
      g.save(); g.translate(x, y); g.scale(k * 0.9, 0.9); g.rotate(a); g.fillStyle = '#1d5f96';
      g.beginPath(); g.moveTo(-150, 30); g.bezierCurveTo(-60, -110, 90, -90, 150, 10); g.lineTo(190, 18); g.lineTo(150, 32); g.bezierCurveTo(60, -16, -50, -8, -130, 55); g.lineTo(-180, 95); g.lineTo(-155, 45); g.lineTo(-192, 22); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-12, -70); g.lineTo(8, -132); g.lineTo(46, -64); g.fill(); g.fillStyle = '#f8f0dc'; g.beginPath(); g.moveTo(-100, 22); g.bezierCurveTo(-30, -30, 70, -28, 142, 20); g.bezierCurveTo(60, -2, -30, 2, -100, 22); g.fill(); g.fillStyle = '#10202c'; g.beginPath(); g.arc(112, -16, 10, 0, TAU); g.fill(); g.restore();
    }
    g.strokeStyle = '#2a7fa8'; g.lineWidth = 8; for (const y of [66, 446]) { g.beginPath(); for (let x = 48; x <= 464; x += 8) g.lineTo(x, y + Math.sin(x / 22) * 12); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.fillStyle = '#b63a22'; g.beginPath(); g.ellipse(80 + r() * 350, 90 + r() * 330, 13, 6, r(), 0, TAU); g.fill(); }
  } else {
    g.strokeStyle = '#f3e2bc'; g.lineCap = 'round';
    for (const [x, y, d] of [[170, 170, 1], [342, 342, -1], [342, 170, -1], [170, 342, 1]]) { g.lineWidth = 17; g.beginPath(); for (let t = 0; t < 2.6 * TAU; t += 0.1) g.lineTo(x + Math.cos(t * d) * t * 4.7, y + Math.sin(t * d) * t * 4.7); g.stroke(); }
    g.fillStyle = '#1f5f8c'; g.beginPath(); g.arc(256, 256, 30, 0, TAU); g.fill();
  }
});

// 迷宮を囲む洞くつの部屋。下りてくると現れ、昇ると消える
function chamber(kit) {
  const r = rng(47), g = new THREE.Group(), add = (...o) => g.add(...o), F = SEA + 0.08, q = [];
  const stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: P.rough(), bumpMap: P.rough(), bumpScale: 1.5, color: lin('#6a5458'), roughness: 0.95 }));
  floor.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i & 1 ? 16 : 18); });
  floor.position.set(38, F, 42); floor.receiveShadow = true; add(floor);
  const crag = (x, y, z, s, sy = 1) => q.push(tint(put(new THREE.DodecahedronGeometry(s), [x, y, z], [r() * 3, r() * 3, r() * 3], [1, sy, 1]), `hsl(${8 + r() * 24},${14 + r() * 16}%,${16 + r() * 17}%)`));
  const spike = (x, y, z, h, down) => q.push(cone(0.16 + h * 0.12, h, `hsl(${18 + r() * 20},${16 + r() * 12}%,${30 + r() * 18}%)`, [x, y + (down ? -h : h) / 2, z], [down ? Math.PI : 0, r() * 3, 0], 6));
  // 奥の二面の岩壁。along は壁に沿った位置、back は奥行き
  const lamps = [], panels = [], glows = [], pools = [];
  const wall = (from, to, place, face) => {
    for (let a = from; a <= to; a += 1.5) for (let j = 0; j < 6; j++) {
      const [x, z] = place(a + (j & 1) * 0.7, -0.5 - r() * 0.5 - j * 0.35);
      crag(x, F + 0.6 + j * 1.35 + r() * 0.5, z, 1.05 + r() * 0.75, 0.9 + r() * 0.5);
      if (j === 5) { for (let k = 0; k < 2; k++) { const [px, pz] = place(a + r() * 1.4, -r() * 1.6); spike(px, F + 7.7 + r(), pz, 0.7 + r() * 1.6, false); } const [mx, mz] = place(a, -2.8); crag(mx, F + 6.6, mz, 2.3); }
    }
    let n = 0;
    for (let a = from + 1; a <= to; a += 3.4, n++) {
      const [x, z] = place(a, 0.75);
      const col = mergeGeometries(column(0, 0, 0, 5.6 )); col.scale(1.25, 1, 1.25); col.translate(x, F, z); q.push(col);
      const [bx, bz] = place(a, 0.75); q.push(box(1.7, 0.3, 1.7, '#6a5250', [bx, F + 0.15, bz]));
      if (a + 3.4 <= to + 1.7) {
        const [mx, mz] = place(a + 1.7, 0.62);
        panels.push([n % 3 === 2 ? 1 : n & 1, mx, F + 3.4, mz, face]);
        const [lx, lz] = place(a + 1.7, 0.75); q.push(box(face ? 0.3 : 3.6, 0.34, face ? 3.6 : 0.3, '#7a241c', [lx, F + 6.15, lz]), box(face ? 0.34 : 3.6, 0.1, face ? 3.6 : 0.34, '#d9a23c', [lx, F + 5.92, lz]));
      }
      const [tx, tz] = place(a, 1.35); lamps.push([tx, F + 3.1, tz]);
      const [fx2, fz] = place(a, 2.4); glows.push([fx2, fz, 2.6 + r()]);
      const [wx, wz] = place(a, 1.2); const h = halo('#ff8a30', 3.6, 0.34); h.position.set(wx, F + 3.4, wz); add(h);
    }
  };
  wall(20.6, 50, (a, b) => [a, 23.6 + b], 0);
  wall(17, 50, (a, b) => [12.2 + b, a], 1);
  wall(13, 21, (a, b) => [a, 14.6 + b], 0);
  for (let k = 0; k < 9; k++) crag(19 + r() * 1.6, F + 0.8 + k * 0.8, 21 + r() * 1.5, 1.1 + r() * 0.5);
  // 床の岩、石筍、倒れた柱と壺
  for (let i = 0; i < 260; i++) {
    const x = 13.5 + r() * 33, z = 24.5 + r() * 22, d = Math.hypot(x - C[0], z - C[1]);
    if (d < WALL_R + 1.5 || (x < 23 && z < 36.5 && x > 14)) continue;
    if (i % 4 === 0) { const h = 0.4 + r() * (d < 13 ? 0.9 : 1.6); spike(x, F, z, h, false); spike(x + 0.34, F, z + 0.2, h * 0.55, false); } else crag(x, F + 0.05, z, 0.14 + r() * r() * 0.8, 0.6);
  }
  for (const [x, z, ry, len] of [[40, 36, 0.5, 4], [21.5, 42.5, -0.7, 3], [36, 43.5, 2.2, 2.4]]) { q.push(cylg(0.55, 0.55, len, '#8a2a1e', [x, F + 0.5, z], [0, ry, Math.PI / 2], 14), cylg(0.75, 0.75, 0.3, '#231c22', [x + Math.cos(ry) * (len / 2 + 0.2), F + 0.6, z - Math.sin(ry) * (len / 2 + 0.2)], [0, ry, Math.PI / 2], 14)); }
  add(solid(q, stoneMat));
  for (const [x, z, s] of [[14.6, 38, 1.7], [15.9, 39.2, 1.2], [39.5, 27, 1.8], [40.9, 28.6, 1.3], [33, 43.6, 1.4]]) { const o = solid(pithos(s, '#a05c34')); o.position.set(x, F, z); add(o); }
  for (const [kind, x, y, z, face] of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshStandardMaterial({ map: mural(kind), emissive: lin('#ffffff'), emissiveMap: mural(kind), emissiveIntensity: 0.3, roughness: 0.85 }));
    m.position.set(x, y, z); m.rotation.y = face ? Math.PI / 2 : 0; add(m);
  }
  flames(add, kit, lamps);
  // たいまつの光の輪
  for (const d of [15, 62, 108, 155, 340]) { const a = d * Math.PI / 180, x = C[0] + Math.cos(a) * 10.8, z = C[1] + Math.sin(a) * 10.8; if (x < 23 && z < 36.5) continue; glows.push([x, z, 2.5]); const post = solid([cylg(0.08, 0.14, 1.5, '#3a241a', [0, 0.75, 0]), cylg(0.3, 0.14, 0.24, '#c98a38', [0, 1.55, 0])], bronze()); post.position.set(x, F, z); add(post); flames(add, kit, [[x, F + 1.75, z]]); }
  const ringMat = new THREE.MeshBasicMaterial({ map: soft(), color: lin('#ff7a24'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (const [x, z, s] of glows) { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s * 2).rotateX(-Math.PI / 2), ringMat)); o.position.set(x, F + 0.34, z); add(o); }
  // 水たまりと、しずくの輪
  const water = new THREE.MeshStandardMaterial({ color: lin('#1c5a78'), roughness: 0.08, metalness: 0.6 });
  for (const [x, z, s] of [[38.6, 40.4, 2.6], [22, 45, 2.1], [42, 32, 1.6], [16.5, 41.5, 1.7]]) { const o = new THREE.Mesh(new THREE.CircleGeometry(s, 24).rotateX(-Math.PI / 2), water); o.position.set(x, F + 0.02, z); o.scale.z = 0.75; add(o); pools.push([x, z, s]); }
  const rings = pools.flatMap(([x, z, s], i) => [0, 0.5].map((ph) => { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 4, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: lin('#8fe0ff'), transparent: true, depthWrite: false }))); o.position.set(x, F + 0.05, z); add(o); return { o, s, ph: ph + i * 0.27 }; }));
  const drops = pools.map(([x, z]) => { const o = fx(new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), glowing('drop', '#9fe0ff', 1.3))); o.scale.y = 2; add(o); return { o, x, z }; });
  kit.anim.push((t) => {
    for (const { o, s, ph } of rings) { const k = (t * 0.55 + ph) % 1; o.scale.set(0.1 + k * s * 0.8, 1, 0.1 + k * s * 0.6); o.material.opacity = 0.32 * (1 - k); }
    drops.forEach((d, i) => { const k = (t * 0.55 + i * 0.27) % 1; d.o.position.set(d.x, F + 6 * (1 - k * k), d.z); });
  });
  return g;
}

// 上が草地の崖。outline は上から見て時計回り、下は海まで
function cliff(outline, top, r, deep) {
  const n = outline.length, mx = outline.reduce((a, p) => a + p[0], 0) / n, mz = outline.reduce((a, p) => a + p[1], 0) / n;
  const levels = deep ? [[top, 0], [top - 0.35, 0.05], [top - 1.3, -0.45], [top - 3, -0.2], [8, -0.7], [5.5, -0.25], [2.5, -0.6], [SEA - 0.2, 0.3]] : [[top, 0], [top - 0.4, 0.05], [top - 1.6, -0.5], [top - 3.2, -1.1]];
  const rings = levels.map(([y, out], j) => outline.map(([x, z]) => {
    const dx = x - mx, dz = z - mz, l = Math.hypot(dx, dz), k = out + (j > 1 ? (r() - 0.5) * 0.7 : 0);
    // 迷宮の側(手前の z)へは張り出さない
    return [x + dx / l * k, y + (j > 1 ? (r() - 0.5) * 0.6 : 0), Math.min(z + dz / l * k, z > 23 ? 24.5 : 99)];
  }));
  const pos = [], col = [], tri = (a, b, c, color) => { pos.push(...a, ...b, ...c); const k = lin(color); for (let i = 0; i < 3; i++) col.push(k.r, k.g, k.b); };
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) {
    const a = rings[j][i], b = rings[j][(i + 1) % n], c = rings[j + 1][i], d = rings[j + 1][(i + 1) % n];
    const tone = () => j === 0 ? `hsl(${78 + r() * 14},${40 + r() * 10}%,${36 + r() * 10}%)` : `hsl(${18 + r() * 16},${14 + r() * 16}%,${(j < 2 ? 42 : 22) + r() * 20}%)`;
    tri(a, b, c, tone()); tri(b, d, c, tone());
  }
  const rock = new THREE.BufferGeometry(); rock.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rock.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); rock.computeVertexNormals();
  const side = new THREE.Mesh(rock, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, flatShading: true })); side.castShadow = side.receiveShadow = true;
  const flat = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, top, 0);
  const uv = flat.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  flat.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(0.82), 3));
  const lawn = new THREE.Mesh(flat, M.grass()); lawn.receiveShadow = true;
  return [side, lawn];
}

function meadow(add, kit) {
  const r = rng(31), q = [];
  // 崖の輪郭(左上から時計回り)。庭の四角より外へ、でこぼこに張り出す
  const rim = [[23.2, 14.6], [24.6, 13.7], [26.1, 14.5], [27.6, 14.2], [29.4, 14.0], [31.2, 14.5], [32.8, 13.8], [34.6, 14.4], [34.9, 16], [35.8, 17.4], [34.8, 19], [35.4, 20.8], [34.7, 22.2], [35.1, 23.6], [33.6, 24.4], [31.5, 24.1], [30.1, 24.2], [27.9, 24.2], [26.3, 24.5], [24.3, 24.1], [23.1, 23.3], [23.6, 21.6], [22.4, 20], [23.4, 18.2], [22.7, 16.3]];
  add(...cliff(rim, TOP - 0.06, r, true));
  // 段々の下の庭。石垣で支える
  for (const [outline, top] of [[[[25, 11.6], [27.4, 11.1], [28.6, 12.4], [28.2, 14.6], [25.4, 14.6]], TOP - 1.6], [[[34.2, 14.6], [36.6, 14.8], [37.8, 17], [36.9, 19.6], [37.4, 22.4], [35.6, 24], [34.4, 23.2]], TOP - 0.85]]) {
    add(...cliff(outline, top, r, false));
    outline.forEach(([x, z], i) => { const [u, v] = outline[(i + 1) % outline.length], n = Math.ceil(Math.hypot(u - x, v - z) / 0.62); for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const t = (k + j * 0.5) / n; q.push(box(0.42 + r() * 0.26, 0.22, 0.34, `hsl(${32 + r() * 14},${14 + r() * 14}%,${54 + r() * 24}%)`, [x + (u - x) * t, top - 0.14 + j * 0.2, z + (v - z) * t], [0, Math.atan2(z - v, u - x) + (r() - 0.5) * 0.2, 0])); } });
  }
  for (const z of [24.6, 27.4, 30.2]) q.push(torus(1.15, 0.16, '#e4d8bc', [29, TOP - 1.45, z], [0, Math.PI / 2, 0], 6, 20, Math.PI));
  for (const [x, z, s, y] of [[24.9, 16.0, 1.15, TOP], [25.4, 23.6, 0.9, TOP], [24.3, 22.4, 0.9, TOP], [36.2, 16.6, 0.9, TOP - 0.85]]) q.push(...olive(x, y, z, s, r));
  // 花。株で咲かせる
  const flower = (x, y, z, c) => q.push(cylg(0.012, 0.012, 0.18, '#5a7a30', [x, y + 0.09, z], undefined, 4), ball(0.065, c, [x, y + 0.2, z], [1, 0.55, 1], 6, 4), ball(0.025, '#f8e080', [x, y + 0.24, z], 1, 4, 3));
  const COLORS = ['#e2452f', '#fff7ea', '#f4d13c', '#b48ae8', '#f08ab0'];
  for (const [x, z, y] of [[24.6, 17.8], [25.6, 20.8], [24.9, 23.2], [26.6, 18.6], [27, 22.6], [31.4, 22.8], [32.8, 20.2], [33.4, 18.2], [33, 15.4], [26.8, 15.3], [31.2, 19.6], [28, 16.4], [26.6, 12.4, TOP - 1.6], [36, 18.8, TOP - 0.85], [35.8, 22, TOP - 0.85]]) {
    const c = COLORS[(r() * 5) | 0], top = y || TOP;
    for (let i = 0; i < 20; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.75; flower(x + Math.cos(a) * d, top, z + Math.sin(a) * d, i % 6 ? c : '#fff7ea'); }
    q.push(...tuft(x, top + 0.02, z, 0.62, 34, r, ['#6c9a3c', '#8ab450', '#4f7c30']));
  }
  for (let i = 0; i < 90; i++) flower(24.2 + r() * 9.6, TOP, 15.2 + r() * 8.6, COLORS[i % 5]);
  // 縁を崩す岩としげみ。玉が通る所と、朝日の見える奥は低く
  const boulder = (x, y, z, s) => q.push(tint(put(new THREE.DodecahedronGeometry(s), [x, y, z], [r() * 3, r() * 3, r() * 3], [1, 0.7 + r() * 0.5, 1]), `hsl(${30 + r() * 16},${12 + r() * 14}%,${56 + r() * 22}%)`));
  for (const [x, z, s] of [[23.5, 15, 0.6], [23.1, 17.4, 0.45], [23.7, 19.6, 0.38], [23.3, 23.9, 0.65], [25.9, 24.2, 0.35], [34.7, 24, 0.5], [34.7, 20.4, 0.34], [35, 15, 0.5], [31.9, 14.2, 0.28], [27.2, 14.3, 0.34], [36.8, 23.2, 0.55], [25.6, 12, 0.5]]) {
    const y = x < 22 || x > 36 ? TOP - 0.85 : z < 13 ? TOP - 1.55 : TOP;
    boulder(x, y + s * 0.2, z, s); boulder(x + s * 1.1, y, z + s * 0.4, s * 0.55);
    q.push(...tuft(x - s * 0.4, y + s * 0.5, z + s * 0.7, s * 0.85, 46, r, ['#7a9c48', '#96b45c', '#587a38']));
  }
  // 崖ぎわの白い波
  rim.forEach(([x, z], i) => { if (i % 2 === 0) q.push(ball(0.7 + r() * 0.5, '#eef8fb', [x + (x - 29) * 0.14, SEA, z + (z - 19) * 0.14], [1.5, 0.14, 1.5], 8, 4)); });
  add(solid(q));
  // 朝日と、海の上の光の道
  const SUN = [-25, SEA + 1.4, -42], sun = halo('#ffd27a', 34, 0), core = fx(new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), new THREE.MeshBasicMaterial({ color: lin('#ffe2a0').multiplyScalar(1.6), transparent: true, fog: false })));
  sun.position.set(...SUN); core.position.set(...SUN); core.rotation.y = Math.PI / 4; add(sun, core);
  const glints = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(2.8, 0.42).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: lin('#fff0b8').multiplyScalar(3.6), transparent: true, depthWrite: false, fog: false }), 240)), m = new THREE.Matrix4(); glints.frustumCulled = false; add(glints);
  const at = [...Array(240)].map((_, i) => { const k = i / 240, w = (r() - 0.5) * (7 - k * 1.5); return { x: SUN[0] + 3 + k * 47 + w * 0.7, z: SUN[2] + 3 + k * 52 - w * 0.7, s: 0.3 + r() * 1.1, ph: r() * 7 }; });
  let k = 0;
  kit.anim.push((t, w) => {
    const up = w.ball.y > 6 && w.ball.x > 23 && w.ball.z < 36 ? 1 : 0; k += (up - k) * 0.02;
    core.material.opacity = k; sun.material.opacity = k * 0.8; glints.material.opacity = k * 0.9; core.visible = sun.visible = glints.visible = k > 0.02;
    at.forEach((g, i) => { m.makeScale(g.s * (0.6 + 0.4 * Math.sin(t * 2 + g.ph)), 1, 1); m.setPosition(g.x, SEA + 0.04, g.z); glints.setMatrixAt(i, m); }); glints.instanceMatrix.needsUpdate = true;
  });
}

// ───── 壁と縁
function rails(list, { lv }) {
  const q = [], r = rng(5), X = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
  list.forEach((rail, i) => {
    if (i === lv.doorRail) return;
    const [x, y, z] = rail.c, L = rail.e[0] * 2, H = rail.e[1] * 2, D = rail.e[2] * 2;
    X.makeBasis(v(rail.u), v(rail.v), v(rail.w)).setPosition(x, y, z);
    const add = (g) => q.push(g.applyMatrix4(X));
    const maze = Math.hypot(x - C[0], z - C[1]) < 8.2 && y < 5;
    if (maze) { // 低い石の壁。上の縁を明るくして道を読みやすく
      add(box(L * 1.03, H * 0.82, 0.24, `hsl(${235 + r() * 30},14%,${24 + r() * 10}%)`, [0, -H * 0.09, 0]));
      add(box(L * 0.96, H * 0.18, 0.32, `hsl(${35 + r() * 10},${18 + r() * 10}%,${62 + r() * 10}%)`, [0, H * 0.41, 0]));
    } else if (y > 11 && x > 20) { // 庭と橋は、ふぞろいの低い石垣
      for (let a = -L / 2; a < L / 2 - 0.05;) {
        const w = Math.min(0.28 + r() * 0.34, L / 2 - a), h = H * (0.55 + r() * 0.65);
        add(box(w * 0.94, h, D + r() * 0.12, `hsl(${30 + r() * 16},${12 + r() * 16}%,${50 + r() * 26}%)`, [a + w / 2, -H / 2 + h / 2, (r() - 0.5) * 0.08], [0, (r() - 0.5) * 0.3, 0]));
        if (r() < 0.2) add(ball(0.09 + r() * 0.08, '#6f9440', [a + w / 2, -H / 2 + h, 0], [1.3, 0.6, 1.3], 6, 4));
        a += w;
      }
    } else if (y > 11) {
      add(box(L, H * 0.8, D, '#f7f1e4', [0, -H * 0.1, 0])); add(box(L, H * 0.22, D + 0.06, '#2f6fb0', [0, H * 0.4, 0]));
    } else if (y > 8.6 && z < 16.2) {
      add(box(L, H * 0.75, D, '#efe0c0', [0, -H * 0.12, 0])); add(box(L, H * 0.3, D + 0.06, '#b23320', [0, H * 0.36, 0]));
    } else {
      add(box(L, H, D, `hsl(${230 + r() * 30},10%,${24 + r() * 10}%)`, [0, 0, 0])); add(box(L, H * 0.14, D + 0.05, '#948a7c', [0, H * 0.46, 0]));
    }
  });
  const o = new THREE.Group(); o.add(solid(q));
  return o;
}

// ───── 動くもの
const MOVER = {
  spool(m, { anim }) { // 寝かせた大きな糸巻き
    const g = new THREE.Group(), q = [cylg(m.r, m.r, 0.16, '#b7793f', [0, -0.08, 0], undefined, 40), cylg(m.r * 0.55, m.r * 0.55, 0.7, '#c4231c', [0, -0.5, 0], undefined, 24), cylg(m.r, m.r, 0.16, '#96602e', [0, -0.92, 0], undefined, 40)];
    for (let k = 1; k <= 5; k++) q.push(torus(m.r * k * 0.13, 0.035, k & 1 ? '#d8231a' : '#a8140e', [0, 0.004, 0], [Math.PI / 2, 0, 0], 5, 40).scale(1, 0.3, 1));
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; q.push(cylg(0.07, 0.07, 0.03, '#f2d28a', [Math.cos(a) * m.r * 0.84, 0.006, Math.sin(a) * m.r * 0.84])); }
    g.add(solid(q)); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  },
  millstone(m, { anim }) {
    const g = new THREE.Group(), q = [cylg(m.r, m.r * 0.92, 0.26, '#a89878', [0, -0.13, 0], undefined, 32), torus(m.r * 0.94, 0.03, '#e8c470', [0, 0, 0], [Math.PI / 2, 0, 0], 5, 40)];
    const spiral = []; for (let t = 0; t <= 2.6; t += 0.1) spiral.push([Math.cos(t * TAU) * t * m.r * 0.32, 0.004, Math.sin(t * TAU) * t * m.r * 0.32 * Math.sign(-m.w)]);
    q.push(tube(spiral, 0.03, '#4a3e34', 90, 4));
    g.add(solid(q)); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  },
  jar(m, { anim }) {
    const g = solid(pithos(m.tall * 1.02)); anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); }); return g;
  },
  block(m, { anim }) { // 顔の彫られた石
    const s = m.r * 1.8, g = solid([box(s, m.tall, s, '#8d8290', [0, m.tall / 2, 0]), box(s * 1.08, 0.1, s * 1.08, '#d0bd8c', [0, m.tall - 0.03, 0]), ...[-1, 1].map((k) => ball(0.07, '#ffcf60', [k * 0.12, m.tall * 0.62, s / 2], [1, 0.6, 0.4])), box(0.26, 0.05, 0.04, '#2a2028', [0, m.tall * 0.35, s / 2])]);
    anim.push(() => { g.position.set(m.px, m.py, m.pz); g.rotation.y = Math.atan2(C[0] - m.px, C[1] - m.pz); }); return g;
  },
  bellpad(m, { anim }) { // 踏むと跳ねる鈴の台と、吊り鈴
    const g = new THREE.Group(), pad = solid([cylg(m.r, m.r, 0.1, '#c4231c', [0, 0, 0], undefined, 32), torus(m.r, 0.06, '#e0b050', [0, 0.02, 0], [Math.PI / 2, 0, 0], 6, 40), torus(m.r * 0.5, 0.03, '#ffd870', [0, 0.056, 0], [Math.PI / 2, 0, 0], 5, 32)], gloss());
    pad.position.y = 0.04;
    const bell = new THREE.Group(); bell.add(solid([tint(new THREE.LatheGeometry([[0.52, -0.95], [0.4, -0.85], [0.31, -0.45], [0.22, -0.2], [0, -0.14]].map(([a, b]) => new THREE.Vector2(a, b)), 24), '#e0ae44'), torus(0.47, 0.035, '#ffd870', [0, -0.89, 0], [Math.PI / 2, 0, 0]), ball(0.1, '#7a5424', [0, -0.95, 0]), cylg(0.02, 0.02, 0.18, '#3a2a20', [0, -0.07, 0])], bronze()));
    bell.position.set(1.2, 2.25, -0.2);
    g.add(pad, bell, solid([cylg(0.07, 0.09, 2.4, '#8a3a24', [1.75, 1.2, -0.2]), box(1.0, 0.1, 0.1, '#8a3a24', [1.35, 2.3, -0.2])]));
    g.position.set(m.x, m.y, m.z);
    anim.push((t, w) => { const a = w.t - (m.hit || -99), k = a >= 0 && a < 1 ? Math.sin(a * 24) * Math.exp(-a * 5) : 0; pad.position.y = 0.04 - k * 0.12; bell.rotation.z = (w.rung ? Math.sin(w.t * 7) * 0.45 : Math.sin(t * 1.3) * 0.04); });
    return g;
  },
  minoslift(m, { anim }) { // 渦を彫った昇り台
    const g = new THREE.Group(), o = new THREE.Group(), q = [box(m.hw * 2, m.th * 2, m.hd * 2, '#b6a386', [0, -m.th, 0]), torus(1.0, 0.04, '#e8c470', [0, 0, 0], [Math.PI / 2, 0, 0], 5, 48).scale(1, 0.4, 1), torus(0.6, 0.03, '#c4231c', [0, 0, 0], [Math.PI / 2, 0, 0], 5, 40).scale(1, 0.4, 1)];
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.push(cylg(0.1, 0.12, 0.6, '#8a7458', [x * (m.hw - 0.06), 0.3, z * (m.hd - 0.06)]), ball(0.13, '#e8b84a', [x * (m.hw - 0.06), 0.66, z * (m.hd - 0.06)]));
    o.add(solid(q));
    const shaft = solid([cylg(0.5, 0.5, 1, '#564a5a', [0, -0.5, 0], undefined, 16)]);
    g.add(o, shaft);
    anim.push(() => { o.position.set(m.px, m.py, m.pz); const h = m.py - Y; shaft.visible = h > 0.3; shaft.position.set(m.px, m.py - 0.2, m.pz); shaft.scale.y = Math.max(0.01, h - 0.1); });
    return g;
  },
};

export default {
  ground: SEA, dust: [0.05, 0.35, '#ffe2b0'],
  floor: { main: ['#ffffff', '#efe8d6'], court: ['#ffffff', '#f4e8cc'], bed: ['#d8d0d4', '#b9b0bc'], lawn: ['#f2fae4', '#f2fae4'] },
  trim: null,
  skirt: (w) => (w.cell.mat === 'lawn' || w.cell.mat === 'court' ? 0.6 : 0.5),
  mat: (n) => ({ main: M.plaster, quay: M.plaster, court: M.tiles, bed: M.rough, lawn: M.grass, maze: M.maze }[n] || M.plaster)(),
  side: (name) => new THREE.MeshStandardMaterial({ color: lin({ main: '#e8ddc6', quay: '#e8ddc6', court: '#b23320', bed: '#4a404c', lawn: '#7a6a44', maze: '#2b2530' }[name] || '#e8ddc6'), roughness: 0.8, side: THREE.DoubleSide }),
  sheet(s, kit) {
    if (s.skin === 'maze') {
      const g = new THREE.CircleGeometry(WALL_R + 0.05, 72).rotateX(-Math.PI / 2), o = new THREE.Mesh(g, M.maze()); o.position.set(C[0], Y, C[1]); o.receiveShadow = true; return o;
    }
    // 港の坂。両ふちに青い縁と、下の支え
    const g = new THREE.Group(), q = [], at = (u, v, lift) => { const p = s.at(u, v); return [p[0], p[1] + lift, p[2]]; };
    g.add(sheetMesh(s, M.plaster(), this.side('quay'), kit.anim, 0.25, () => lin('#fbf7ee')));
    for (const v of [0.015, 0.985]) q.push(tube([...Array(41)].map((_, i) => at(i / 40, v, 0.02)), 0.085, '#2f6fb0', 120, 6));
    for (let i = 1; i < 8; i++) { const p = s.at(i / 8, 0.5); q.push(box(0.9, p[1] - SEA - 0.25, 0.9, '#ded3bd', [p[0], (p[1] + SEA - 0.25) / 2, p[2]])); }
    // 蹴上げの筋
    for (let i = 1; i < 30; i++) q.push(tube([0.12, 0.5, 0.88].map((v) => at(i / 30, v, 0.004)), 0.02, '#c9bda2', 6, 4));
    g.add(solid(q));
    return g;
  },
  rails,
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  check(c, i, kit) { // 通ると灯る油皿
    const g = new THREE.Group(); g.add(solid([cylg(0.22, 0.14, 0.14, '#c98a38', [0, 0.62, 0]), cylg(0.04, 0.09, 0.56, '#8a5a24', [0, 0.28, 0]), cylg(0.18, 0.2, 0.08, '#8a5a24', [0, 0.04, 0])], bronze()));
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glowing('flame', '#ffb040', 2.6)), glow = halo('#ff9a30', 1.4, 0.7); flame.position.y = glow.position.y = 0.82; g.add(fx(flame), glow);
    g.position.set(c.x + 0.16, c.h, c.z + 0.2); let k = 0;
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; flame.scale.set(k, k * (1.7 + 0.2 * Math.sin(t * 10)), k); glow.scale.setScalar(k * 1.4 + 0.001); });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + 0.7, z = G.z + G.d / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 60).rotateX(Math.PI / 2), glowing('goal', '#ffd060', 1.8)), glow = halo('#ffcc66', 2.6, 0.45);
    ring.position.set(x, G.h + 0.06, z); glow.position.set(x, G.h + 0.3, z); g.add(fx(ring), glow);
    kit.anim.push((t) => { ring.scale.setScalar(1 + 0.06 * Math.sin(t * 2.4)); });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H);
    for (const [k, c] of [[0, '#1f78c8'], [0.35, '#6ab8e8'], [0.55, '#d8ecec'], [0.7, '#7cb8d8'], [1, '#1f5f96']]) q.addColorStop(k, c);
    g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 12; k++) glow(r() * W, H * (0.3 + r() * 0.25), W * (0.04 + r() * 0.08), '255,252,240', 0.7, 0.4);
  },
  // 0 昼の港、1 中庭、2 階段、3 迷宮の闇、4 夜明けの色
  mood: (() => {
    const col = (a) => a.map((c) => lin(c));
    const HAZE = col(['#5fa8dc', '#8ab8cc', '#4a4664', '#100c22', '#f0b490']), SUN = col(['#fff6e2', '#ffeac8', '#ffcf9a', '#8fa4e8', '#ffc690']);
    const WATER = col(['#2b95d2', '#2b86bc', '#1d3f6a', '#0a1430', '#e08a86']);
    const POW = [3.1, 3.0, 2.2, 1.65, 2.7], ENV = [0.7, 0.65, 0.52, 0.46, 0.6], RIM = [1.1, 1.1, 1.4, 1.9, 1.6], BLOOM = [0.22, 0.25, 0.45, 0.7, 0.42], c = new THREE.Color();
    let p = 0, wide = 0, near = 0, lastT = -1, low = false;
    return (t, w, { sun, rim, haze, bloom, scene, camera, dt }) => {
      const b = w.ball, m = w.movers.find((q) => q.skin === 'minoslift'), k = Math.min(1, (dt || 0.016) * 1.8);
      const inMaze = b.y < 4.5 && Math.hypot(b.x - C[0], b.z - C[1]) < 8.3, riding = m.s > 0.02 && Math.hypot(b.x - 29, b.z - 32.2) < 1.8;
      let to = b.y > 9.8 && b.x < 16 && b.z < 9 ? 0 : b.z < 16.5 && b.y > 8 ? 1 : inMaze ? 3 : b.y < 9 && b.z < 36 ? 2 + ease(8, 4, b.y) : 4;
      if (riding) to = 3 + ease(0.35, 1, m.s);
      if (b.y > 10 && b.x > 22 && b.z < 34 && !riding) to = 4;
      if (w.t < lastT) p = to;
      lastT = w.t;
      p += (to - p) * k;
      const i = Math.min(3, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f), color = (a) => c.copy(a[i]).lerp(a[i + 1], f);
      haze.color.copy(color(HAZE)); sun.color.copy(color(SUN)); sun.intensity = at(POW); if (rim) rim.intensity = at(RIM);
      if (scene) scene.environmentIntensity = at(ENV); if (bloom) bloom.strength = at(BLOOM);
      M.sea().color.copy(color(WATER));
      // 昇り台では引いて、足もとの迷宮と糸を見渡す
      // 朝の丘では寄って、玉と牛の子と海を大きく
      const home = b.y > TOP && b.z < 18.6 && b.x > 29.3;
      const tall = camera && camera.aspect < 0.8;
      const want = home ? (tall ? -9 : -12) : riding ? 24 * Math.sin(Math.PI * clamp(m.s * 0.9 + 0.08)) : inMaze ? 9 : 0;
      wide += (want - wide) * k;
      if (camera) {
        const fov = 30 + wide;
        if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
        const down = riding ? ease(0, 0.5, m.s) * (1 - ease(0.85, 1, m.s)) : 0;
        near += ((home ? 1 : 0) - near) * k;
        // camera.far は d + 110(game.js の aim)。near が 0 なら元の位置
        const d = camera.far - 110;
        if (near > 0.001 || low) {
          camera.position.set(1, mix(0.98, 0.36, near), 1).setLength(d * mix(1, camera.aspect < 0.8 ? 0.41 : 0.37, near));
          low = near > 0.001;
        }
        const side = camera.aspect < 0.8 ? 0.45 : 0; // 縦画面はゴールの輪が切れないよう右へ
        camera.lookAt((side - 0.85) * near, 1.15 * near - 3.2 * down, (0.05 - side) * near);
      }
    };
  })(),
  build(kit) {
    const { group, fixed, lv, anim } = kit, add = (...o) => group.add(...o);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), M.sea()); sea.position.set(20, SEA, 20); sea.receiveShadow = true; add(sea);
    anim.push((t) => { M.sea().map.offset.set(t * 0.006, t * 0.009); });
    const above = new THREE.Group(), up = (...o) => above.add(...o), deep = chamber(kit);
    add(above, deep);
    harbor(up, kit); court(up, kit); underground(add, kit); meadow(add, kit);
    anim.push((t, w) => {
      const b = w.ball, under = b.x > 23 && b.z > 24 ? 1 - ease(8.5, 11.4, b.y) : b.z < 36 ? ease(7.8, 5.6, b.y) : b.y < 8 ? 1 : 0;
      // 部屋は海の下からせり上がる
      deep.visible = under > 0.02; deep.position.y = (under - 1) * 9; above.visible = under < 0.6;
    });
    // 青銅の扉と、足で踏む板
    const rail = lv.rails[lv.doorRail], door = new THREE.Group(), q = [box(0.22, 1.5, 3.5, '#7d9a78', [0, 0, 0])];
    for (let i = 0; i < 4; i++) { const z = -1.3 + i * 0.87; q.push(torus(0.3, 0.045, '#e0ae44', [-0.13, 0.25, z], [0, Math.PI / 2, 0]), torus(0.14, 0.035, '#e0ae44', [-0.13, 0.25, z], [0, Math.PI / 2, 0])); for (const y of [-0.5, 0.68]) for (const k of [-0.28, 0, 0.28]) q.push(ball(0.055, '#ffd870', [-0.12, y, z + k], 1, 6, 5)); }
    door.add(solid(q, bronze())); add(door);
    add(solid([...[-1, 1].map((s) => box(0.55, 2.2, 0.55, '#544a5a', [21.35, 3.5, 33 + s * 2.05])), ...[-1, 1].map((s) => box(0.7, 0.2, 0.7, '#c8a860', [21.35, 4.7, 33 + s * 2.05]))]));
    const plate = solid([cylg(0.85, 0.85, 0.06, '#c4903a', [0, 0, 0], undefined, 32), torus(0.6, 0.04, '#ffd870', [0, 0.035, 0], [Math.PI / 2, 0, 0], 5, 32), torus(0.28, 0.035, '#ffd870', [0, 0.035, 0], [Math.PI / 2, 0, 0], 5, 24)], bronze()); add(plate);
    anim.push((t, w) => { door.position.set(rail.c[0], (rail.base ?? rail.c[1]) - 1.5 * w.door, rail.c[2]); plate.position.set(20.2, 2.87 - (w.plate ? 0.035 : 0), 34.2); });
    const trail = thread(kit);
    anim.push((t, w) => trail.update(w));
    friend(kit);
  },
};
