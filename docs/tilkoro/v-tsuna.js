// 「草で編む橋」の見た目。霜の草原、織物の村、石積みの段々畑、綱の橋、コンドル、雪の峰の星祭り
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const RED = '#c23a2e', INDIGO = '#2e3f86', YELLOW = '#eeb02c', TEAL = '#2b8a84', CREAM = '#efe4cc', PINK = '#d9467a';
const CLOTHS = [RED, INDIGO, YELLOW, PINK, TEAL];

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
const pole = (r0, r1, h, k = 8) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 8, open) => new THREE.ConeGeometry(r, h, k, 1, open);
const torus = (r, t, a = 6, b = 20, arc) => new THREE.TorusGeometry(r, t, a, b, arc);
const at = (g, c, p, r, s) => tint(g, c).applyMatrix4(place(p, r, s));
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = cast; return o; };
const joined = (list, m, cast = true) => mesh(mergeGeometries(list), m, cast);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const UP = new THREE.Vector3(0, 1, 0);
const bar = (a, b, r, c, k = 5) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length(), g = tint(pole(r, r, n, k), c);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
};
// 静物は区画ごとに結合して、見えない区画は描かない
const bag = () => {
  const cells = {};
  return {
    add(kind, ...gs) { for (const g of gs) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = kind + '|' + Math.round(c.x / 20) + ',' + Math.round(c.z / 20); (cells[k] ||= []).push(g); } },
    flush(group, mats) { for (const [k, l] of Object.entries(cells)) { const kind = k.split('|')[0], o = joined(l, mats[kind]); if (kind === 'glow' || kind === 'far') o.castShadow = false; group.add(o); } },
  };
};

// ───── 材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  paint: () => once('paint', () => std({ vertexColors: true, roughness: 0.82 })),
  soft: () => once('soft', () => std({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide })),
  gloss: () => once('gloss', () => phys({ vertexColors: true, roughness: 0.4, clearcoat: 0.5 })),
  glow: () => once('glow', () => { const m = std({ vertexColors: true, color: '#201008', emissive: lin('#ffffff'), emissiveIntensity: 1.6 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor;'); }; return m; }),
};

// ───── 絵（1 枚 = 道の 4 マス分）
const speckle = (g, s, r, base, dots, n, w = 4) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.12 + r() * 0.4; const q = 1 + r() * w; g.fillRect(r() * s, r() * s, q, q); }
  g.globalAlpha = 1;
};
const wrap = (s, x, y, f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) f(x + dx, y + dy); };
const T = {
  lawn(g, s, r) { // 霜の降りた高原の草と踏み分け道
    speckle(g, s, r, '#a9a478', ['#7f8250', '#d6d2b4', '#6e6a3a', '#e4ecf0'], 5000);
    for (let i = 0; i < 900; i++) { const x = r() * s, y = r() * s; g.strokeStyle = ['#d8c47a', '#8c8240', '#f3ecd0', '#a49248'][i % 4]; g.lineWidth = 1.5; const dx = (r() - 0.5) * 10, l = 7 + r() * 12; wrap(s, x, y, (a, b) => { g.beginPath(); g.moveTo(a, b); g.lineTo(a + dx, b - l); g.stroke(); }); }
    for (let i = 0; i < 110; i++) { const x = r() * s, y = r() * s, R = 12 + r() * 46; wrap(s, x, y, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, 'rgba(226,240,255,.2)'); q.addColorStop(1, 'rgba(226,240,255,0)'); g.fillStyle = q; g.fillRect(a - R, b - R, R * 2, R * 2); }); }
    for (let i = 0; i < 700; i++) { g.fillStyle = '#ffffff'; g.globalAlpha = 0.3 + r() * 0.6; g.fillRect(r() * s, r() * s, 2, 2); } g.globalAlpha = 1;
  },
  stone(g, s, r) { // すき間なくかみ合う石。角は丸い
    g.fillStyle = '#5d5146'; g.fillRect(0, 0, s, s);
    const n = 4, c = s / n, pts = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pts.push([i * c + (i % n ? (r() - 0.5) * c * 0.55 : 0), j * c + (j % n ? (r() - 0.5) * c * 0.55 : 0)]);
    const tones = ['#c5b49a', '#b7a893', '#d2c2a4', '#a99a88', '#bcae9a'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = [pts[j * (n + 1) + i], pts[j * (n + 1) + i + 1], pts[(j + 1) * (n + 1) + i + 1], pts[(j + 1) * (n + 1) + i]];
      const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, k = q.map(([x, y]) => [cx + (x - cx) * 0.95, cy + (y - cy) * 0.95]);
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      g.beginPath(); g.moveTo(...mid(k[0], k[1]));
      for (let m = 1; m <= 4; m++) g.quadraticCurveTo(...k[m % 4], ...mid(k[m % 4], k[(m + 1) % 4]));
      g.fillStyle = tones[Math.floor(r() * 5)]; g.fill();
      g.save(); g.clip();
      for (let m = 0; m < 160; m++) { g.fillStyle = r() < 0.5 ? '#80705e' : '#efe3c6'; g.globalAlpha = 0.25; g.fillRect(cx - c / 2 + r() * c, cy - c / 2 + r() * c, 3, 3); }
      g.globalAlpha = 0.35; g.strokeStyle = '#fff3d6'; g.lineWidth = 7; g.beginPath(); g.moveTo(k[0][0], k[0][1] + 8); g.lineTo(k[1][0], k[1][1] + 8); g.stroke();
      g.restore(); g.globalAlpha = 1;
      if (r() < 0.25) { g.fillStyle = '#7b8a3e'; for (let m = 0; m < 30; m++) g.fillRect(k[3][0] + r() * 24, k[3][1] - r() * 10, 3, 3); }
    }
  },
  warp(g, s, r) { // 張ったたて糸
    speckle(g, s, r, '#5a3c2c', ['#3c2618', '#7a5640'], 1500);
    for (let i = 0; i < 40; i++) { const x = i * s / 40; g.fillStyle = i % 8 === 0 ? RED : i % 8 === 4 ? INDIGO : ['#e9dcbc', '#dccca4'][i % 2]; g.fillRect(x + 2, 0, s / 40 - 4, s); g.fillStyle = '#ffffff'; g.globalAlpha = 0.25; g.fillRect(x + 3, 0, 2, s); g.globalAlpha = 1; }
  },
  snow(g, s, r) {
    speckle(g, s, r, '#e9eef8', ['#c3d0ea', '#ffffff', '#d5def0'], 3200, 6);
    g.strokeStyle = '#b8c6e2'; g.globalAlpha = 0.5; g.lineWidth = 3; for (let i = 0; i < 14; i++) { const x = r() * s, y = r() * s; wrap(s, x, y, (a, b) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 30, b - 10, a + 70, b + 3); g.stroke(); }); } g.globalAlpha = 1;
  },
  water(g, s, r) {
    speckle(g, s, r, '#3a86a8', ['#2a6a90', '#6ab4c8'], 1200, 6);
    g.strokeStyle = '#d8f4f8'; g.lineWidth = 3; g.globalAlpha = 0.6; for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s; wrap(s, x, y, (a, b) => { g.beginPath(); g.moveTo(a, b); g.lineTo(a, b + 18 + r() * 20); g.stroke(); }); } g.globalAlpha = 1;
  },
  grass(g, s, r) { // 綱の橋の敷物。束ねた草
    g.fillStyle = '#8a7038'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) { const x = r() * s, y = r() * s; g.strokeStyle = ['#e2c878', '#c6a452', '#a5863c', '#6e5626', '#efdc9a'][i % 5]; g.lineWidth = 2 + r() * 2; const l = 18 + r() * 30; wrap(s, x, y, (a, b) => { g.beginPath(); g.moveTo(a, b); g.lineTo(a + l, b + (r() - 0.5) * 6); g.stroke(); }); }
  },
  // 菱と段と鳥の模様（この面のために作った柄）
  weave(g, s, r) {
    const u = 8, v_ = 4.6, cols = s / u; // 布は縦長に張るので、目は縦を詰める
    const px = (i, j, c) => { g.fillStyle = c; g.fillRect(i * u, j * v_, u, v_ + 0.6); };
    const bands = [['diamond', 16, RED, YELLOW, INDIGO], ['stripe', 4, CREAM, INDIGO, RED], ['step', 10, INDIGO, CREAM, YELLOW], ['stripe', 4, YELLOW, RED, INDIGO], ['bird', 12, PINK, CREAM, INDIGO], ['stripe', 4, TEAL, CREAM, RED]];
    const BIRD = ['......##....', '.....####...', '#...###.#...', '##.#####....', '.########...', '..#######...', '...#####....', '....#.#.....', '...##.##....'];
    let j = 0, k = 0;
    while (j < s / v_) {
      const [kind, h, a, b, c] = bands[k++ % bands.length];
      for (let y = 0; y < h; y++) for (let i = 0; i < cols; i++) {
        let v = a;
        if (kind === 'diamond') { const d = Math.abs((i % 16) - 8) + Math.abs(y - 8); v = d < 3 ? c : d < 5 ? b : d < 7 ? a : d < 8 ? CREAM : c; }
        else if (kind === 'step') { const q = Math.floor(Math.abs((i % 16) - 8) / 2); v = y > q + 3 ? a : y > q ? b : c; }
        else if (kind === 'stripe') v = y === 0 || y === 3 ? b : (i + y) % 4 < 2 ? a : c;
        else v = BIRD[y - 1]?.[i % 14] === '#' ? b : a;
        px(i, j + y, v);
      }
      j += h;
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? '#000' : '#fff'; g.globalAlpha = 0.12; g.fillRect(r() * s, r() * s, 8, 2); } g.globalAlpha = 1;
  },
};
// くり返しても継ぎ目の出ない雑音と、多角形の石の割り付け
const vnoise = (seed, n) => { const r = rng(seed), v = Array.from({ length: n * n }, () => r()); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = ((i % n) + n) % n, b = ((j % n) + n) % n, c = (a + 1) % n, d = (b + 1) % n, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (v[b * n + a] * (1 - u) + v[b * n + c] * u) * (1 - w) + (v[d * n + a] * (1 - u) + v[d * n + c] * u) * w; }; };
const masonry = (g, s, r, n, tones, joint, paint) => {
  const c = s / n, pts = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + 0.12 + r() * 0.76) * c, (j + 0.12 + r() * 0.76) * c, new THREE.Color(tones[Math.floor(r() * tones.length)])]);
  const img = g.createImageData(s, s), d = img.data, grain = vnoise(71, 64), patch = vnoise(19, 9), JOINT = new THREE.Color(joint), q = new THREE.Color();
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const wx = x + (patch(x / s, y / s) - 0.5) * c * 0.16, wy = y + (patch(y / s + 0.3, x / s) - 0.5) * c * 0.16, ci = Math.floor(wx / c), cj = Math.floor(wy / c);
    let d1 = 1e9, d2 = 1e9, a, ax, ay, bx, by;
    for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) {
      const p = pts[((j % n) + n) % n * n + ((i % n) + n) % n], px = p[0] + Math.floor(i / n) * s, py = p[1] + Math.floor(j / n) * s, q2 = (wx - px) ** 2 + (wy - py) ** 2;
      if (q2 < d1) { d2 = d1; bx = ax; by = ay; d1 = q2; a = p; ax = px; ay = py; } else if (q2 < d2) { d2 = q2; bx = px; by = py; }
    }
    const edge = (d2 - d1) / (2 * Math.hypot(ax - bx, ay - by));
    const lit = edge < 13 ? (1 - edge / 13) * ((wx - ax) + (wy - ay) < 0 ? 0.16 : -0.15) : 0;
    q.copy(a[2]); const m = 1 + lit + (grain(x / s, y / s) - 0.5) * 0.3 + (patch(x / s, y / s) - 0.5) * 0.16;
    q.setRGB(q.r * m, q.g * m, q.b * m);
    if (edge < 2.4) q.lerp(JOINT, 0.85);
    paint?.(q, x / s, y / s, edge, wx - ax, wy - ay);
    const o = (y * s + x) * 4, h = q.getHex();
    d[o] = h >> 16; d[o + 1] = h >> 8 & 255; d[o + 2] = h & 255; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
};
T.poly = (g, s, r) => masonry(g, s, r, 3, ['#b9ac98', '#a9a49c', '#c6b08e', '#9c9488', '#beb4a4', '#b09a80'], '#3c332c');
T.rock = (g, s, r) => {
  const moss = vnoise(5, 6), fine = vnoise(9, 40), crack = vnoise(13, 11), GREEN = new THREE.Color('#5f7a2c'), LIME = new THREE.Color('#93a83c'), DARK = new THREE.Color('#4a4640'), RUST = new THREE.Color('#c8903c');
  masonry(g, s, r, 2, ['#8e8c86', '#9a958a', '#83827e'], '#77736a', (q, u, v) => {
    const f = fine(u, v), k = crack(u, v) + (f - 0.5) * 0.16;
    q.multiplyScalar(0.82 + f * 0.36);
    if (Math.abs(k - 0.5) < 0.012) q.lerp(DARK, 0.7); else if (Math.abs(k - 0.53) < 0.012) q.offsetHSL(0, 0, 0.07);
    const m = moss(u, v) + (f - 0.5) * 0.42; if (m > 0.6) q.lerp(f > 0.55 ? LIME : GREEN, ease(0.6, 0.66, m));
    if (fine(u * 2 + 0.37, v * 2) > 0.8) q.lerp(RUST, 0.6);
  });
};
T.feast = (g, s, r) => {
  const drift = vnoise(23, 7), fine = vnoise(29, 48), SNOW = new THREE.Color('#e4ebfb');
  masonry(g, s, r, 3, ['#6c6a84', '#7a748a', '#5e627e'], '#e4ebfb', (q, u, v, edge, dx, dy) => {
    const m = drift(u, v) + (fine(u, v) - 0.5) * 0.3 - (dy + dx * 0.4) / s * 1.1;
    if (m > 0.6) q.lerp(SNOW, ease(0.6, 0.64, m));
    if (edge < 3.5) q.copy(SNOW);
  });
  g.globalCompositeOperation = 'source-atop';
  for (const [x, y, R] of [[0.18, 0.22, 0.24], [0.72, 0.6, 0.3], [0.3, 0.82, 0.18]]) wrap(s, x * s, y * s, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R * s); q.addColorStop(0, 'rgba(255,170,70,.55)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(a - R * s, b - R * s, R * s * 2, R * s * 2); });
  g.globalCompositeOperation = 'source-over';
};
const pic = (name, s = 512) => once('pic' + name, () => canvasTex(s, (g) => T[name](g, s, rng(name.length * 977 + s))));
const surf = (name, o = {}) => once('surf' + name + JSON.stringify(o), () => std({ map: pic(name), vertexColors: true, roughness: 0.9, ...o }));
const FLOOR = { lawn: 'lawn', floor: 'stone', cloth: 'warp', belt: 'water', snow: 'snow', vine: 'grass' };

// ───── 石。角の丸い箱
const stoneGeo = () => once('stoneGeo', () => {
  const g = box(1, 1, 1, 2, 2, 2).toNonIndexed(), b = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2).toNonIndexed(), p = b.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -0.34, 0.34), clamp(v.y, -0.3, 0.3), clamp(v.z, -0.34, 0.34)); v.sub(c); if (v.lengthSq() > 0) v.setLength(0.17).add(c); else v.copy(c); p.setXYZ(i, v.x, v.y, v.z); }
  b.computeVertexNormals(); g.dispose(); return b;
});
const STONE_TONES = ['#b9a88e', '#a89a86', '#c6b496', '#998c7c', '#b0a290', '#cbbd9e'];
const stones = (cast = true) => {
  const list = [];
  return {
    // a から b へ積む。top は上の面の高さ、bottom は下端
    wall(a, b, top, bottom, thick, r) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      for (let y = top, row = 0; y > bottom + 0.1; row++) {
        const h = Math.min(y - bottom, 0.42 + r() * 0.2);
        for (let s = row % 2 ? -0.3 : 0; s < len - 0.05;) {
          const w = 0.55 + r() * 0.5, m = clamp(s + w / 2, 0.15, len - 0.15), ww = Math.min(w, len - s);
          list.push([[a[0] + (b[0] - a[0]) * m / len, y - h / 2, a[1] + (b[1] - a[1]) * m / len], ang, [Math.max(0.25, ww) * 1.04, h * 1.06, thick * (0.85 + r() * 0.3)], STONE_TONES[Math.floor(r() * 6)]]);
          s += w;
        }
        y -= h;
      }
    },
    put(p, ang, s, c) { list.push([p, ang, s, c]); },
    flush(group) {
      const cells = {};
      for (const q of list) (cells[[Math.round(q[0][0] / 18), Math.round(q[0][2] / 18)]] ||= []).push(q);
      for (const l of Object.values(cells)) {
        const im = new THREE.InstancedMesh(stoneGeo(), once('stoneMat', () => std({ roughness: 0.92 })), l.length);
        l.forEach(([p, ang, s, c], i) => { im.setMatrixAt(i, place(p, [0, ang, 0], s)); im.setColorAt(i, col.set(c)); });
        im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); group.add(im);
      }
    },
  };
};

// ───── 人と動物
const person = (poncho, hat, o = {}) => {
  const q = [], skin = '#b8744a', sit = o.sit ? -0.22 : 0;
  if (!o.sit) for (const x of [-0.09, 0.09]) q.push(at(pole(0.055, 0.06, 0.34), '#2a2430', [x, 0.17, 0]));
  q.push(at(cone(0.34, 0.62, 10, true), poncho, [0, 0.6 + sit, 0]), at(torus(0.27, 0.025, 4, 14), YELLOW, [0, 0.42 + sit, 0], [Math.PI / 2, 0, 0]), at(torus(0.2, 0.022, 4, 14), INDIGO, [0, 0.56 + sit, 0], [Math.PI / 2, 0, 0]));
  q.push(at(ball(0.155), skin, [0, 0.99 + sit, 0]));
  for (const x of [-0.055, 0.055]) q.push(at(ball(0.022, 5, 4), '#20140c', [x, 1.01 + sit, 0.145]));
  q.push(at(ball(0.025, 5, 4), '#d8605a', [0, 0.94 + sit, 0.152]), at(ball(0.165, 8, 6), '#1c1210', [0, 1.02 + sit, -0.035]));
  if (hat === 'chullo') q.push(at(cone(0.18, 0.24, 10), RED, [0, 1.2 + sit, 0]), at(torus(0.165, 0.03, 4, 14), YELLOW, [0, 1.1 + sit, 0], [Math.PI / 2, 0, 0]), at(ball(0.05, 6, 5), CREAM, [0, 1.33 + sit, 0]), at(box(0.05, 0.18, 0.08), RED, [-0.16, 0.98 + sit, 0]), at(box(0.05, 0.18, 0.08), RED, [0.16, 0.98 + sit, 0]));
  else q.push(at(pole(0.29, 0.29, 0.035, 14), hat === 'red' ? RED : '#6a4a2e', [0, 1.12 + sit, 0]), at(pole(0.12, 0.15, 0.13, 10), hat === 'red' ? '#7a1e1a' : '#4a3220', [0, 1.19 + sit, 0]), at(torus(0.14, 0.02, 4, 12), YELLOW, [0, 1.15 + sit, 0], [Math.PI / 2, 0, 0]));
  const up = o.arms ?? 0.3;
  for (const k of [-1, 1]) q.push(bar([k * 0.19, 0.78 + sit, 0], [k * 0.3, 0.62 + sit + up * 0.3, 0.2 + up * 0.1], 0.05, poncho), at(ball(0.05, 6, 5), skin, [k * 0.3, 0.62 + sit + up * 0.3, 0.2 + up * 0.1]));
  if (o.baby) q.push(at(ball(0.2), PINK, [0, 0.72 + sit, -0.24]), at(ball(0.085), skin, [0.08, 0.92 + sit, -0.3]));
  return q;
};
const alpaca = (fur, o = {}) => {
  const q = [], dark = '#3a2a20', fluff = (p, r, s) => q.push(at(ball(r, 8, 5), fur, p, null, s));
  fluff([0, 0.62, 0], 0.34, [1, 0.95, 1.3]); fluff([0, 0.7, -0.22], 0.26); fluff([0, 0.64, 0.25], 0.27);
  q.push(at(pole(0.12, 0.17, 0.55, 9), fur, [0, 0.98, 0.34], [0.3, 0, 0]));
  fluff([0, 1.28, 0.45], 0.17); fluff([0, 1.42, 0.43], 0.11);
  q.push(at(ball(0.1, 8, 6), '#e0cdb0', [0, 1.23, 0.59], null, [0.9, 0.8, 1.2]), at(ball(0.026, 5, 4), dark, [0, 1.25, 0.72]));
  for (const k of [-1, 1]) {
    q.push(at(ball(0.024, 5, 4), dark, [k * 0.11, 1.32, 0.56]), at(cone(0.05, 0.19, 6), fur, [k * 0.1, 1.53, 0.4], [0, 0, -k * 0.3]), at(ball(0.035, 5, 4), RED, [k * 0.15, 1.58, 0.4]), at(ball(0.026, 5, 4), YELLOW, [k * 0.18, 1.52, 0.4]));
    for (const z of [-0.26, 0.27]) q.push(at(pole(0.07, 0.055, 0.42, 7), fur, [k * 0.16, 0.22, z]), at(box(0.11, 0.06, 0.13), dark, [k * 0.16, 0.03, z + 0.01]));
  }
  fluff([0, 0.66, -0.46], 0.1);
  if (o.hat) q.push(at(cone(0.16, 0.24, 9), RED, [0, 1.62, 0.43]), at(torus(0.13, 0.028, 4, 12), YELLOW, [0, 1.54, 0.43], [Math.PI / 2, 0, 0]), at(ball(0.05, 6, 5), CREAM, [0, 1.76, 0.43]));
  if (o.blanket) q.push(at(box(0.6, 0.12, 0.46), o.blanket, [0, 0.93, 0]), at(box(0.62, 0.03, 0.08), YELLOW, [0, 0.995, -0.1]), at(box(0.62, 0.03, 0.08), INDIGO, [0, 0.995, 0.12]));
  return q;
};
const tuft = (r) => {
  const q = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(), l = 0.28 + r() * 0.3, t = 0.25 + r() * 0.5; q.push(at(cone(0.022, l, 3, true), ['#d6bc6a', '#c2a552', '#e6d08a', '#a89440'][i % 4], [Math.cos(a) * t * l * 0.5, l * 0.45, Math.sin(a) * t * l * 0.5], [Math.sin(a) * t, 0, -Math.cos(a) * t])); }
  return mergeGeometries(q);
};

// ───── 地形。道の下に収まる高さ
const PADS = [[19, 31, 40, 50, 10], [21, 27, 35, 40, 10], [20, 28, 22, 35, 10], [18, 28, 16, 22, 10], [13, 18, 16, 22, 9], [8, 13, 16, 22, 8], [1, 8, 14, 22, 7], [1, 9, -8, -2, 7], [3, 7, -19, -8, 7], [1, 9, -28, -20, 17], [-12, 1, -29, -20, 17]];
const noise = (x, z) => Math.sin(x * 0.31 + z * 0.17) * 0.6 + Math.sin(x * 0.13 - z * 0.29 + 2) * 0.9 + Math.sin(x * 0.71 + z * 0.63) * 0.25;
const RIVER = (x) => 2.9 + Math.sin(x * 0.14) * 1.1;
const rawH = (x, z, k = 1) => {
  // 手前が高原と村、まん中が段々の谷、奥が雪山
  let h = 6.2 + 2.6 * ease(20, 40, z) + noise(x, z) * 1.2 * k;
  h -= ease(2, 14, -x + 14 - Math.max(0, z - 34) * 0.6) * 3.2 * ease(12, 24, z);
  h += 3.5 * ease(30, 44, x) + 5 * ease(34, 56, x) + 4 * ease(-10, -32, x) * ease(10, -6, z);
  const back = ease(-10, -24, z); h = h * (1 - back) + (13.5 + noise(x * 1.6, z * 1.6) * 2.4 + 7 * ease(-30, -46, z) + 6 * ease(-12, -26, x)) * back;
  h -= 3.6 * ease(3, 16, x + z - 75); // 始まりの視点の手前をあける
  // 峡谷
  const d = Math.abs(z - RIVER(x)), wall = z > RIVER(x) ? ease(7, 12, d) : ease(1.8, 5.2, d); h = Math.min(h, -9 + wall * (h + 9) + (d > 2.4 ? noise(x * 3, z * 3) * 0.6 : 0));
  return h;
};
const groundH = (x, z, k = 1) => {
  let h = rawH(x, z, k);
  for (const [x0, x1, z0, z1, y] of PADS) {
    const d = Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1));
    if (d < 1) h = Math.min(h, y - 1.1);
    else if (d < 7 && y < 12) h = Math.min(h, y - 1.1 + (d - 1) * 1.2);
  }
  return h;
};
const terrace = (x, z) => x > -16 && x < 18 && z > 14 && z < 38 && groundH(x, z) > -1;
// 段々畑は起伏を弱めた高さで切ると、石垣が等高線に沿ってなめらかに曲がる
// 奥へ何十段も続く段々畑。A は道の西の斜面(西へ上る)、B は織物の村の西(手前へ下る)
const FIELDS = [
  { from: 15, to: 48, n: 28, w: 1.15, y: (i) => 3.2 + i * 0.45, edge: (i, z) => -1 - i * 1.15 - 1.6 * Math.sin(z * 0.17 + 1) - 0.8 * Math.sin(z * 0.41 + i * 0.12), at: (c, a) => [c, a], inv: (x, z) => [z, x, -1] },
  { from: -1, to: 17, n: 11, w: 1.1, y: (i) => 6.9 - i * 0.45, edge: (i, x) => 23.2 + i * 1.1 + 0.8 * Math.sin(x * 0.42 + i * 0.2), at: (c, a) => [a, c], inv: (x, z) => [x, z, 1] },
];
const fieldY = (x, z) => {
  for (const f of FIELDS) { const [a, c, dir] = f.inv(x, z); if (a < f.from || a > f.to) continue; const i = Math.floor((c - f.edge(0, a)) * dir / f.w); if (i >= 0 && i < f.n) return f.y(i); }
  return null;
};
const stepH = (x, z) => fieldY(x, z) ?? (terrace(x, z) ? Math.floor(groundH(x, z, 0.2) / 1.1) * 1.1 + 0.05 : groundH(x, z));

const DEEP = new THREE.Color('#1c1a48');
const land = () => {
  const S = 0.8, X0 = -36, X1 = 58, Z0 = -58, Z1 = 68, nx = Math.round((X1 - X0) / S), nz = Math.round((Z1 - Z0) / S);
  const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2), P = g.attributes.position, C = new Float32Array(P.count * 3), r = rng(31), c = new THREE.Color(), U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), under = fieldY(x, z), h = under ?? stepH(x, z), n = noise(x * 2.3, z * 1.9);
    P.setY(i, under === null ? h : h - 0.8); U.setXY(i, x / 6, z / 6);
    const steep = Math.abs(stepH(x + S, z) - h) + Math.abs(stepH(x, z + S) - h);
    if (terrace(x, z)) c.set(['#8aa03c', '#a5b24a', '#6f8c34', '#b89a48', '#7b5a38'][((Math.floor(h / 1.1) % 5) + 5) % 5]).offsetHSL(0, 0, Math.sin(x * 4 + z) * 0.03);
    else if (h > 14.2 + n) c.set(steep > 1.5 ? '#8f98b4' : '#eef2fb');
    else if (h > 11.5) c.set(n > 0.3 ? '#8c8698' : '#a49aa4');
    else if (h < -9.4) c.set('#8a8c7c');
    else if (steep > 0.9) c.set(['#8a6c52', '#a8845e', '#94715a', '#b89874', '#7e6250'][((Math.floor(h * 1.7 + n * 0.6) % 5) + 5) % 5]);
    else c.set(z > 36 ? (n > 0.4 ? '#c9b878' : '#b4a562') : n > 0.3 ? '#97a04a' : '#8a9444');
    c.offsetHSL(0, 0, (r() - 0.5) * 0.05); if (h < 5) { if (steep > 0.9 && (((h * 0.62 + n * 0.35) % 1) + 1) % 1 < 0.3) c.multiplyScalar(0.68); c.multiplyScalar(0.3 + 0.7 * ease(-9, 5, h)).lerp(DEEP, (1 - ease(-9, 3, h)) * 0.5); } c.toArray(C, i * 3); // 谷の底ほど暗く
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
  const I = g.index.array, keep = [];
  for (let i = 0; i < I.length; i += 3) if (P.getX(I[i]) + P.getZ(I[i]) > -43) keep.push(I[i], I[i + 1], I[i + 2]); // 峰の向こうは星空
  g.setIndex(keep);
  const tex = once('landTex', () => { const t = canvasTex(256, (q) => { speckle(q, 256, rng(5), '#e8e8e8', ['#a8a8a8', '#ffffff', '#c4c4c4'], 2600, 5); }); return t; });
  const o = mesh(g, std({ map: tex, vertexColors: true, roughness: 0.96 }), false); o.receiveShadow = true; return o;
};

// ───── 仕掛けの見た目
const MOVER = {
  alpaca(m, kit) {
    const g = new THREE.Group(), body = joined(alpaca(m.a[0] > 25 ? '#d9b98a' : '#f1e9da', { hat: m.a[0] <= 25 }), M.soft()); body.scale.setScalar(1.05); g.add(body);
    kit.anim.push((t, w) => { const k = m.hit && w.t - m.hit < 0.5 ? 0.3 * Math.sin((w.t - m.hit) * 24) : 0; g.position.set(m.px, m.py, m.pz); g.rotation.y = Math.hypot(m.vx || 0, m.vz || 0) > 0.05 ? Math.atan2(m.vx, m.vz) : g.rotation.y; body.position.y = Math.abs(Math.sin(t * 5)) * 0.05 + Math.max(0, k); });
    return g;
  },
  hay(m) { // 刈った草の束
    const g = new THREE.Group(), q = [at(pole(m.r * 0.55, m.r * 0.95, m.tall, 10), '#d8bc64', [0, m.tall / 2, 0]), at(torus(m.r * 0.68, 0.045, 5, 16), RED, [0, m.tall * 0.62, 0], [Math.PI / 2, 0, 0])], r = rng(Math.round(m.x * 13));
    for (let i = 0; i < 26; i++) { const a = r() * TAU, s = r() * 0.6; q.push(at(cone(0.03, 0.34 + r() * 0.2, 3, true), ['#efd98a', '#c9a84e', '#b59a44'][i % 3], [Math.cos(a) * s * m.r, m.tall + 0.08, Math.sin(a) * s * m.r], [Math.sin(a) * s, 0, -Math.cos(a) * s])); }
    g.add(joined(q, M.soft())); g.position.set(m.x, m.y, m.z); return g;
  },
  yarn(m, kit) { // 大きな毛糸玉
    const g = new THREE.Group(), c = m.x > 24 ? RED : TEAL, q = [at(ball(m.r, 16, 12), c, [0, m.r, 0])], r = rng(Math.round(m.x * 7));
    for (let i = 0; i < 14; i++) q.push(at(torus(m.r * 0.985, 0.03, 4, 24), i % 4 ? c : YELLOW, [0, m.r, 0], [r() * 3, r() * 3, r() * 3]));
    const o = joined(q, M.soft()); g.add(o); g.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 28) * Math.exp(-a * 7) * 0.22 : 0; g.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  },
  shuttle(m, kit) { // 横糸を運ぶ杼
    const g = new THREE.Group(), c = m.a[2] > 26 ? RED : INDIGO;
    g.add(joined([at(ball(0.5, 14, 8), '#8a5230', [0, 0.22, 0], null, [1.5, 0.45, 0.62]), at(pole(0.17, 0.17, 0.62, 10), c, [0, 0.42, 0], [0, 0, Math.PI / 2]), at(torus(0.175, 0.025, 4, 14), YELLOW, [-0.2, 0.42, 0], [0, Math.PI / 2, 0]), at(torus(0.175, 0.025, 4, 14), YELLOW, [0.2, 0.42, 0], [0, Math.PI / 2, 0])], M.gloss()));
    const thread = mesh(tint(box(1, 0.03, 0.05), c), M.paint(), false); g.add(thread);
    kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); const from = (m.vx || 0) > 0 ? 20.2 : 27.8, len = from - m.px; thread.scale.x = Math.max(0.01, Math.abs(len)); thread.position.set(len / 2, 0.1, 0); });
    return g;
  },
  stone(m) { const g = new THREE.Group(), s = stones(); s.put([m.x, m.y + m.tall / 2, m.z], 0.5, [m.r * 2, m.tall, m.r * 1.8], '#a89a86'); s.flush(g); return g; },
  offer(m) { // 橋の手前の供え台。玉は上に乗れない
    const g = new THREE.Group(), s = stones(); s.put([0, 0.2, 0], 0.3, [1.3, 0.4, 1.1], '#998c7c'); s.flush(g);
    const q = [at(box(1, 0.04, 0.8), RED, [0, 0.42, 0]), at(box(1.02, 0.02, 0.1), YELLOW, [0, 0.45, -0.22]), at(box(1.02, 0.02, 0.1), INDIGO, [0, 0.45, 0.22])], r = rng(9);
    for (let i = 0; i < 40; i++) q.push(at(ball(0.05 + r() * 0.03, 6, 4), [PINK, YELLOW, '#ffffff', '#e86a2a', '#5a8a3a'][i % 5], [(r() - 0.5) * 0.8, 0.48 + r() * 0.05, (r() - 0.5) * 0.55]));
    q.push(at(pole(0.14, 0.09, 0.2, 10), '#a85a30', [0.28, 0.56, -0.05]));
    g.add(joined(q, M.paint())); g.position.set(m.x, m.y, m.z); return g;
  },
  dancer(m, kit) {
    const g = new THREE.Group(), spin = new THREE.Group(), c = m.a[0] > -3 ? RED : INDIGO;
    spin.add(joined([...person(c, 'chullo', { arms: 1.2 }), at(cone(0.42, 0.3, 12, true), PINK, [0, 0.34, 0])], M.soft()));
    const rib = []; for (let i = 0; i < 6; i++) rib.push(at(box(0.05, 0.02, 0.62), CLOTHS[i % 5], [Math.cos(i) * 0.45, 0.82 + i * 0.03, Math.sin(i) * 0.45], [0.3, -i + Math.PI / 2, 0])); spin.add(joined(rib, M.paint()));
    spin.scale.setScalar(1.15); g.add(spin);
    kit.anim.push((t, w) => { g.position.set(m.px, m.py, m.pz); spin.rotation.y = t * 3.4 * (c === RED ? 1 : -1); spin.position.y = Math.abs(Math.sin(t * 5)) * 0.14; });
    return g;
  },
  spindle(m, kit) { // 糸車。色糸を巻いた大きな輪に乗る
    const g = new THREE.Group(), turn = new THREE.Group(), R = m.r, q = [];
    q.push(at(pole(R, R, 0.26, 48), '#8a5a32', [0, -0.15, 0]), at(torus(R - 0.04, 0.07, 6, 48), '#6a4022', [0, -0.05, 0], [Math.PI / 2, 0, 0]));
    const cols = [RED, YELLOW, INDIGO, CREAM, PINK, TEAL];
    for (let i = 0; i < 15; i++) q.push(at(new THREE.RingGeometry(0.3 + i * 0.135, 0.3 + i * 0.135 + 0.125, 48).rotateX(-Math.PI / 2), cols[i % 6], [0, 0.004 + (i % 2) * 0.004, 0]));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; q.push(at(box(R - 0.3, 0.012, 0.09), '#5a3418', [Math.cos(a) * R / 2, 0.022, Math.sin(a) * R / 2], [0, -a, 0]), at(pole(0.07, 0.07, 0.3, 6), '#4a2a14', [Math.cos(a) * R, -0.1, Math.sin(a) * R])); }
    q.push(at(ball(0.28, 12, 8), '#c8943c', [0, 0, 0], null, [1, 0.35, 1]));
    turn.add(joined(q, M.paint())); g.add(turn);
    g.add(joined([at(pole(0.35, 0.6, 4.5, 10), '#5a3a20', [0, -2.55, 0])], M.paint()));
    g.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { turn.rotation.y = -w.t * m.w; });
    return g;
  },
  condor(m, kit) { // コンドルの背のかごに乗って飛ぶ
    const g = new THREE.Group(), walls = {};
    g.add(joined([at(box(1.86, 0.14, 1.86), '#c89a4a', [0, -0.08, 0]), at(box(1.5, 0.02, 1.5), RED, [0, 0.004, 0]), at(box(1.5, 0.022, 0.18), YELLOW, [0, 0.006, -0.3]), at(box(1.5, 0.022, 0.18), INDIGO, [0, 0.006, 0.3])], M.paint()));
    for (const [k, sx, sz] of [['e', 1, 0], ['w', -1, 0], ['s', 0, 1], ['n', 0, -1]]) {
      const o = joined([0.16, 0.34, 0.5].map((y, i) => at(pole(0.075, 0.075, 1.9, 7), i % 2 ? '#a87c34' : '#d8b060', [0, y, 0], [0, 0, Math.PI / 2])), M.paint()); o.position.set(sx * 0.93, 0, sz * 0.93); o.rotation.y = sx ? Math.PI / 2 : 0; walls[k] = o; g.add(o);
    }
    const bird = new THREE.Group(), body = [at(ball(1, 18, 12), '#1a1820', [0, -0.95, 0], null, [0.95, 0.75, 1.75]),
      at(torus(0.42, 0.2, 8, 20), '#f4f2ee', [0, -0.62, -1.55], [0.4, 0, 0]), at(pole(0.22, 0.32, 0.7, 10), '#b05a58', [0, -0.45, -1.95], [-1.0, 0, 0]),
      at(ball(0.34, 14, 10), '#b8605c', [0, -0.22, -2.3], null, [0.9, 0.95, 1.15]), at(cone(0.13, 0.5, 8), '#e8dcc0', [0, -0.3, -2.75], [-1.75, 0, 0]), at(ball(0.12, 8, 6), '#d88478', [0, 0.08, -2.34], null, [0.5, 1, 1.4])];
    for (const x of [-0.27, 0.27]) body.push(at(ball(0.07, 8, 6), '#f8e8b0', [x, -0.16, -2.42]), at(ball(0.038, 6, 5), '#140c08', [x * 1.14, -0.16, -2.46]));
    for (let i = -3; i <= 3; i++) body.push(at(box(0.26, 0.07, 1.3), '#141218', [i * 0.22, -0.92, 2], [0, i * 0.11, 0]));
    bird.add(joined(body, M.gloss()));
    const wings = [-1, 1].map((k) => {
      const w = new THREE.Group(), q = [at(ball(1, 14, 8), '#1c1a22', [k * 1.5, 0, 0], null, [1.7, 0.17, 0.85]), at(ball(1, 12, 6), '#e8e6e0', [k * 1.55, 0.09, 0.22], null, [1.25, 0.1, 0.34])];
      for (let i = 0; i < 7; i++) q.push(at(ball(1, 8, 5), '#121016', [k * (3.35 - i * 0.04), -0.02, -0.55 + i * 0.22], [0, k * (0.34 - i * 0.14), 0], [0.85, 0.05, 0.11]));
      for (let i = 0; i < 9; i++) q.push(at(ball(1, 8, 5), i % 2 ? '#1c1a22' : '#2a2832', [k * (0.6 + i * 0.3), -0.04, 0.72], [0, k * 0.12, 0], [0.19, 0.05, 0.55]));
      w.add(joined(q, M.gloss())); w.position.set(k * 0.55, -0.75, -0.2); bird.add(w); return w;
    });
    bird.scale.setScalar(1.15); g.add(bird);
    let spread = 0.3, last = 0;
    kit.anim.push((t, w) => {
      g.position.set(m.px, m.py, m.pz); for (const [k, o] of Object.entries(walls)) o.visible = !m.open.includes(k);
      const moving = Math.abs(m.py - last) > 0.002; last = m.py; spread += ((moving ? 1 : 0.35) - spread) * 0.04;
      wings.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.z = k * ((1 - spread) * -0.5 + Math.sin(t * (moving ? 3.2 : 1.2)) * (moving ? 0.3 : 0.05)); o.scale.x = 0.45 + spread * 0.55; });
    });
    return g;
  },
};

export default {
  ground: -12, dust: [0.05, 0.45, '#fff2cc'],
  floor: { main: ['#ffffff', '#f6f2ea'], floor: ['#ffffff', '#f6f2ea'], lawn: ['#ffffff', '#ffffff'], cloth: ['#ffffff', '#ffffff'], belt: ['#ffffff', '#ffffff'], snow: ['#ffffff', '#ffffff'] },
  trim: null, skirt: 0.9, thick: 0.18,
  // 石の床は場所(z)で3種。段々畑は多角形の石組み、コンドルの台は苔の岩、祭りは雪と灯の照り返し
  mat: (n) => FLOOR[n] ? surf(FLOOR[n], n === 'belt' ? { roughness: 0.25 } : {}) : once('paving', () => {
    const m = std({ map: pic('poly'), vertexColors: true, roughness: 0.9 });
    m.onBeforeCompile = (s) => {
      s.uniforms.mRock = { value: pic('rock') }; s.uniforms.mFeast = { value: pic('feast') };
      s.fragmentShader = 'uniform sampler2D mRock, mFeast;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= vMapUv.y < -4. ? texture2D(mFeast, vMapUv) : vMapUv.y < 0. ? texture2D(mRock, vMapUv) : texture2D(map, vMapUv);');
    };
    return m;
  }),
  side: (n) => once('side' + n, () => std({ map: pic(n === 'vine' ? 'grass' : n === 'snow' ? 'snow' : 'stone'), color: n === 'vine' ? '#a89060' : '#c8bca8', roughness: 0.95, side: THREE.DoubleSide })),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  rails(list) { // 柵の代わりに、丸い石を一列に積む
    const g = new THREE.Group(), s = stones(), r = rng(77);
    for (const q of list) {
      const len = q.e[0] * 2 - 0.12, a = [q.c[0] - q.u[0] * len / 2, q.c[2] - q.u[2] * len / 2], n = Math.max(1, Math.round(len / 0.72)), ang = Math.atan2(-q.u[2], q.u[0]), top = q.c[1] + q.v[1] * q.e[1];
      for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, h = q.e[1] * 2 * (0.85 + r() * 0.3); s.put([a[0] + q.u[0] * len * k, top - q.e[1] * 2 + h / 2, a[1] + q.u[2] * len * k], ang, [len / n * 1.05, h, 0.3], STONE_TONES[Math.floor(r() * 6)]); }
    }
    s.flush(g); return g;
  },
  sheet(s, kit) { // 両岸から編まれる橋
    if (s.skin !== 'tsunabashi') return null;
    const g = new THREE.Group(), nu = s.nu, W = nu + 1, nv = s.nv, r = rng(404);
    const rope = once('rope', () => std({ map: pic('grass'), color: '#f4dfa0', roughness: 0.95 }));
    const z0 = s.pts[0][2], z1 = s.pts[nu][2], L = z0 - z1;
    // 点と点を結ぶ綱。長さ方向に伸ばした円柱を並べる
    const seg = (n, rad) => { const im = new THREE.InstancedMesh(pole(rad, rad, 1, 7), rope, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Mx = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    const set = (im, i, a, b, k) => { if (k <= 0) { im.setMatrixAt(i, Z); return; } D.subVectors(b, a); const l = D.length(); Q.setFromUnitVectors(UP, D.multiplyScalar(1 / l)); Mx.compose(A.copy(a).add(b).multiplyScalar(0.5), Q, S.set(k, l * 1.08, k)); im.setMatrixAt(i, Mx); };
    const floor = seg(nu * 4, 0.14), hand = seg(nu * 2, 0.08), ties = seg((nu + 1) * 6, 0.026), guide = seg(nu * 2, 0.045);
    const slats = new THREE.InstancedMesh(box(1, 0.06, L / nu * 0.82), std({ map: pic('grass'), roughness: 0.95 }), nu); slats.castShadow = slats.receiveShadow = true; slats.frustumCulled = false; g.add(slats);
    const P = (i, v, lift) => { const f = v * nv, j = Math.min(nv - 1, Math.floor(f)), t = f - j, i0 = Math.floor(i), u = i - i0, i1 = u ? i0 + 1 : i0; const q = [0, 1, 2].map((k) => { const a = s.pts[j * W + i0][k] * (1 - u) + s.pts[j * W + i1][k] * u, b = s.pts[(j + 1) * W + i0][k] * (1 - u) + s.pts[(j + 1) * W + i1][k] * u; return a + (b - a) * t; }); return new THREE.Vector3(q[0], q[1] + lift, q[2]); };
    const cables = seg(nu * 2, 0.17), cords = seg((nu + 1) * 2, 0.04), strands = seg(96, 0.03), straws = seg(120, 0.052);
    straws.material = once('straw', () => std({ color: '#ffe890', emissive: lin('#d89020'), emissiveIntensity: 0.75, roughness: 0.7 }));
    const glow = once('frontGlow', () => new THREE.SpriteMaterial({ map: canvasTex(128, (c) => { const q = c.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, 'rgba(255,246,190,.95)'); q.addColorStop(0.35, 'rgba(255,200,80,.4)'); q.addColorStop(1, 'rgba(255,180,60,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const fronts = [0, 1].map(() => { const o = new THREE.Sprite(glow); o.userData.fx = true; g.add(o); return o; });
    const knots = new THREE.InstancedMesh(torus(0.12, 0.045, 4, 9), std({ color: '#e0b860', emissive: lin('#805010'), emissiveIntensity: 0.25, roughness: 0.7 }), (nu + 1) * 2); knots.frustumCulled = false; g.add(knots); for (const im of [cords, strands, straws]) im.castShadow = false;
    const loose = Array.from({ length: 96 }, () => ({ u: r(), m: r() < 0.5 ? 0 : 1, len: 0.4 + r() * r() * 1.9, ph: r() * 6.3, hi: r() < 0.3 }));
    const C = new THREE.Vector3(), E = new THREE.Vector3(), KQ = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2);
    const under = (i, m) => { const u = i / nu, p = P(i, m, -0.4 - 2.6 * 4 * u * (1 - u)); p.x += (m ? 1 : -1) * (0.25 + 0.9 * 4 * u * (1 - u)) + Math.sin(Math.PI * u) * Math.sin(made.t * 1.7) * 0.14; return p; };
    let shown = 0;
    kit.anim.push((t, w) => {
      made.t = t; g.visible = w.ball.z < 36 && w.ball.z > -24;
      const want = !(w.tsu?.bridge > 0) ? 0 : Math.max(Math.min(shown, 8.2), clamp(14.2 - w.ball.z + 1.5, 0, 8.2)); shown += (want - shown) * 0.12; if (Math.abs(want - shown) > 6) shown = want;
      const done = shown >= 8.15, sway = Math.sin(t * 1.7) * 0.05;
      for (let i = 0; i <= nu; i++) {
        const d = i / nu * L, from = Math.min(d, L - d), k = done ? 1 : clamp((shown - from) / 0.9, 0, 1), rise = (1 - k) * 1.4;
        for (let m = 0; m < 2; m++) {
          const side = m ? 1 : -1, h = P(i, m, 0.72 + 0.34 * Math.pow(Math.abs(i / nu - 0.5) * 2, 3)); h.x += side * 0.12 + sway * Math.sin(Math.PI * i / nu);
          const e = P(i, m, 0.06);
          for (let n = 0; n < 2; n++) set(ties, (i * 6) + m * 3 + n, n ? P(i, m ? 0.93 : 0.07, 0.02) : e, B.copy(h).lerp(e, n * 0.3).clone(), k);
          set(ties, i * 6 + m * 3 + 2, e, h, i % 2 ? 0 : k * 1.4);
          if (i < nu) { const h2 = P(i + 1, m, 0.72 + 0.34 * Math.pow(Math.abs((i + 1) / nu - 0.5) * 2, 3)); h2.x += side * 0.12 + sway * Math.sin(Math.PI * (i + 1) / nu); set(hand, i * 2 + m, h, h2, k); set(guide, i * 2 + m, P(i, m, -0.1), P(i + 1, m, -0.1), 1); }
        }
        if (i < nu) {
          const d2 = (i + 0.5) / nu * L, f2 = Math.min(d2, L - d2), k2 = done ? 1 : clamp((shown - f2) / 0.9, 0, 1);
          [0.04, 0.34, 0.66, 0.96].forEach((v, n) => set(floor, i * 4 + n, P(i, v, -0.12), P(i + 1, v, -0.12), k2));
          const a = P(i, 0, 0), b = P(i + 1, 1, 0), c = P(i, 1, 0), mid = P(i + 0.5, 0.5, 0); // 板は沈んだ中央の高さに
          if (k2 > 0) slats.setMatrixAt(i, Mx.compose(mid.clone().setY(mid.y - 0.035 + (1 - k2) * 1.5), Q.identity(), S.set(Math.abs(c.x - a.x) * k2 * 1.02, 1, 1))); else slats.setMatrixAt(i, Z);
        }
      }
      made.woven = done;
      const woven = (i) => { const d = i / nu * L; return done ? 1 : clamp((shown - Math.min(d, L - d)) / 0.9, 0, 1); };
      for (let i = 0; i <= nu; i++) for (let m = 0; m < 2; m++) {
        const k = woven(i), side = m ? 1 : -1;
        if (i < nu) set(cables, i * 2 + m, under(i, m), under(i + 1, m), woven(i + 1) > 0 ? 1 : 0.35);
        set(cords, i * 2 + m, P(i, m, -0.1), under(i, m), k);
        // 結び目は大きくゆるい輪から締まる
        const h = P(i, m, 0.72 + 0.34 * Math.pow(Math.abs(i / nu - 0.5) * 2, 3)); h.x += side * 0.12;
        const d0 = i / nu * L, slow = done ? 1 : clamp((shown - Math.min(d0, L - d0)) / 2.4, 0, 1);
        const loosek = k > 0 ? 1 + (1 - slow) * 3.4 * (0.85 + 0.15 * Math.sin(t * 14 + i)) : 0;
        knots.setMatrixAt(i * 2 + m, Mx.compose(h, KQ, S.set(loosek, loosek, loosek)));
      }
      loose.forEach((o, n) => {
        const i = o.u * nu, k = woven(i), a = P(i, o.m, o.hi ? 0.7 : -0.15); a.x += (o.m ? 1 : -1) * 0.14;
        const sw = Math.sin(t * 2.1 + o.ph) * 0.35, len = o.len * (o.hi ? 0.5 : 1);
        set(strands, n, a, C.set(a.x + (o.m ? 0.25 : -0.25) + sw * 0.4, a.y - len, a.z + sw), k);
      });
      // 編み手の先: 草の束がほどけて舞い、渦を巻いて縄に吸いこまれる
      for (let n = 0; n < 120; n++) {
        const end = n % 2, d = end ? L - shown : shown, q = (t * 0.85 + (n * 0.6180339) % 1) % 1, rad = (1 - q) * (1.1 + (n % 7) * 0.24), a = n * 2.4 + q * 9;
        const c = P(clamp(d / L * nu, 0, nu), n % 4 < 2 ? 0 : 1, 0.4);
        C.set(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad * 0.8 + (1 - q) * 0.7, c.z + (end ? -1 : 1) * (1 - q) * 1.6 + Math.sin(a * 0.7) * 0.3);
        E.set(Math.sin(a * 1.3), Math.cos(a * 1.7), Math.sin(a * 0.9)).multiplyScalar(0.34).add(C);
        set(straws, n, C, E, done ? 0 : 0.5 + (1 - q));
      }
      fronts.forEach((o, end) => { const p = P(clamp((end ? L - shown : shown) / L * nu, 0, nu), 0.5, 0.5); o.position.copy(p); o.visible = !done && shown > 0.05; o.scale.setScalar(2.6 + Math.sin(t * 9 + end * 2) * 0.35); });
      for (const im of [floor, hand, ties, guide, slats, cables, cords, strands, straws, knots]) im.instanceMatrix.needsUpdate = true;
    });
    return g;
  },
  check(c, i, kit) { // 通ると灯る積み石と旗
    const g = new THREE.Group(), x = c.x + 0.45, z = c.z + 0.45, s = stones();
    [[0.58, 0.2], [0.44, 0.18], [0.32, 0.16]].reduce((y, [w, h], k) => { s.put([0, y + h / 2, 0], k * 0.7, [w, h, w * 0.9], STONE_TONES[(k + i) % 6]); return y + h; }, 0); s.flush(g);
    g.add(joined([at(pole(0.025, 0.025, 1.1, 5), '#6a4a2a', [0, 0.95, 0])], M.paint()));
    const flag = joined([at(box(0.5, 0.3, 0.02), CLOTHS[i % 5], [0.27, 0, 0]), at(box(0.5, 0.06, 0.024), YELLOW, [0.27, -0.02, 0])], M.soft()); g.add(flag);
    g.position.set(x, c.h, z); let k = 0;
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; flag.position.y = 0.65 + k * 0.75; flag.rotation.y = Math.sin(t * 3 + i) * 0.25 - 0.4; flag.scale.setScalar(0.8 + k * 0.35); });
    return g;
  },
  goal(G, kit) { // 祭りの火の輪
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, h = G.h, q = [], s = stones();
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; s.put([x + Math.cos(a) * 1.5, h + 0.08, z + Math.sin(a) * 1.5], -a, [0.3, 0.16, 0.42], STONE_TONES[i % 6]); }
    s.flush(g);
    for (let i = 0; i < 40; i++) q.push(at(box(0.16, 0.012, 0.3), CLOTHS[i % 5], [x + Math.cos(i / 40 * TAU) * 1.12, h + 0.012, z + Math.sin(i / 40 * TAU) * 1.12], [0, -i / 40 * TAU, 0]));
    g.add(joined(q, M.paint()));
    const lamp = std({ color: '#301800', emissive: lin('#ffc040'), emissiveIntensity: 2 }), ring = mesh(torus(0.95, 0.05, 6, 48).rotateX(Math.PI / 2), lamp, false); ring.position.set(x, h + 0.05, z); g.add(ring);
    let on = 0;
    kit.anim.push((t, w) => { on += ((w.done ? 1 : 0) - on) * 0.03; lamp.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.4 + on * 3; });
    return g;
  },
  sky(gc, W, H, r, glow) {
    const q = gc.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#9cc0ea'); q.addColorStop(1, '#c8d8ee'); gc.fillStyle = q; gc.fillRect(0, 0, W, H);
  },
  react(e, { burst, world }) {
    const b = world.ball;
    if (e.type === 'bump' && b.z > 40) burst({ x: b.x, y: b.y + 0.3, z: b.z }, 30, 2.4, ['#efd98a', '#c9a84e'], 0.9);
    if (e.type === 'check') burst({ x: b.x, y: b.y + 0.6, z: b.z }, 26, 2.6, CLOTHS, 0.9);
    return false;
  },
  mood: (() => {
    const k = [0, 0, 0], last = new THREE.Vector3(); let d0 = 0, moved = false;
    const frame = (camera, b, dt, snap) => {
      const want = [clamp((b.z - 33) / 7, 0, 1), b.x < 9 && b.z < 23 && b.z > -4.5 && b.y < 12 ? 1 : 0, b.z < -7.5 && b.z > -20.5 && b.y > 6 ? 1 : 0];
      for (let i = 0; i < 3; i++) k[i] += (want[i] - k[i]) * (snap ? 1 : 1 - Math.exp(-(i === 2 ? 2 : 1.3) * (dt || 1 / 60)));
      if (!moved || camera.position.distanceTo(last) > 0.01) d0 = camera.position.length(); // aim() が置き直したら測り直す
      const on = k[0] + k[1] + k[2] > 0.004, off = 4.4 * k[2];
      if (!on && !moved) return;
      const [a, br, fl] = on ? k : [0, 0, 0], d = d0 * (1 + 0.1 * br + 0.25 * fl);
      camera.position.set(1, 0.98 - 0.7 * a - 0.22 * br - 0.66 * fl, 1).setLength(d); camera.position.x -= off; camera.position.z += off; camera.lookAt(-off, -3.6 * br + 2.2 * a + 1.8 * fl, off - br * clamp((b.z - 6) * 0.75, -2.5, 5));
      camera.near = Math.max(1, d - 45); camera.far = d + 110 + 30 * a + 60 * fl; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      last.copy(camera.position); moved = on;
    };
    // 段: 0 霜の朝、1 昼、2 谷の夕日、3 夕暮れ、4 星の夜
    const c = (...a) => a.map((x) => lin(x)), HAZE = c('#aac6f4', '#bcd2ec', '#eaa878', '#8a6a9a', '#27356e'), SUN = c('#ffd4c8', '#fff4dc', '#ffb060', '#ff9a78', '#aec4ff'), FILL = c('#88aaf4', '#a8c4f0', '#c08aa0', '#8a7ac0', '#5a74d0');
    const SKY0 = c('#86a8dc', '#5c94e0', '#6a70b0', '#3a3a7c', '#0a1236'), SKY1 = c('#f2e0d8', '#d4e8f8', '#ffc078', '#c87884', '#2c3c7c');
    const POW = [2.2, 3.2, 3.1, 2.3, 1.7], FIL = [1.25, 0.6, 0.55, 0.8, 1.1], ENV = [0.8, 0.8, 0.7, 0.6, 0.55], BLOOM = [0.24, 0.24, 0.34, 0.4, 0.55], tmp = new THREE.Color(); let p = 0;
    return (t, w, { sun, fill, haze, bloom, scene, camera, dt }) => {
      const b = w.ball;
      frame(camera, b, dt, w.t < 0.3);
      const to = b.y > 15 && b.z < -18 ? 4 : b.z < -8 ? 2 + clamp((b.y - 7) / 10, 0, 1) * 2 : b.z > 36 ? 0 : b.z > 19 ? 1 : 2;
      p += (to - p) * 0.03; if (w.t < 0.3) p = to;
      const i = Math.min(3, Math.floor(p)), f = p - i, mix = (a) => a[i] + (a[i + 1] - a[i]) * f, col2 = (a) => tmp.copy(a[i]).lerp(a[i + 1], f);
      haze.color.copy(col2(HAZE)); sun.color.copy(col2(SUN)); sun.intensity = mix(POW);
      if (fill) { fill.color.copy(col2(FILL)); fill.intensity = mix(FIL); }
      if (scene) scene.environmentIntensity = mix(ENV); if (bloom) bloom.strength = mix(BLOOM);
      const sky = made.sky;
      if (sky) {
        sky.material.uniforms.a.value.copy(col2(SKY0)); sky.material.uniforms.b.value.copy(col2(SKY1)); sky.material.uniforms.night.value = clamp(p - 2.6, 0, 1);
        sky.position.copy(camera.position); camera.getWorldDirection(sky.userData.dir); sky.position.addScaledVector(sky.userData.dir, camera.far - 8); sky.quaternion.copy(camera.quaternion);
        sky.parent.updateWorldMatrix(true, false); sky.parent.worldToLocal(sky.position); sky.quaternion.premultiply(sky.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
        const h = Math.tan(camera.fov * Math.PI / 360) * (camera.far - 8) * 2.4; sky.scale.set(h * Math.max(1, camera.aspect), h, 1);
      }
      if (made.glows) made.glows.opacity = clamp(p - 1.6, 0, 1);
      if (made.cones) made.cones.scale.y = 1 - 0.66 * Math.max(k[2], k[0] * 0.5);
      for (const [v, a, night] of [[made.dawn, k[0], 0], [made.sea, k[2], clamp(p - 2.3, 0, 1)]]) {
        if (!v) continue;
        v.group.visible = a > 0.01;
        for (const m of v.mats) { m.opacity = a * (m.userData.o ?? 1) * (m.userData.cloud ? clamp((b.y - 9) / 3, 0, 1) : 1); m.color.setRGB(1 - 0.45 * night, 1 - 0.4 * night, 1 - 0.15 * night); }
        v.shade?.position.set(b.x - 1.6, 9.2, b.z + 4.4);
      }
    };
  })(),
  build(kit) {
    const { group, anim, lv } = kit, r = rng(2024), B = bag(), add = (...o) => group.add(...o), S = stones(), F = stones(false);
    // ── 空。カメラの奥に置き、時刻で色を変える
    const sky = fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ fog: false, depthWrite: false, uniforms: { a: { value: lin('#86a8dc') }, b: { value: lin('#f2e0d8') }, night: { value: 0 } },
      vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 p;uniform vec3 a,b;uniform float night;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}void main(){vec3 c=mix(b,a,smoothstep(.35,.85,p.y));vec2 q=p*vec2(150.,110.);vec2 i=floor(q);float s=step(.972,h(i))*smoothstep(.45,.05,length(fract(q)-.5));c+=night*s*vec3(1.6,1.5,1.2);gl_FragColor=vec4(c,1.);}' })));
    sky.frustumCulled = false; sky.renderOrder = -10; sky.userData.dir = new THREE.Vector3(); made.sky = sky; add(sky);
    // ── 大地と川
    add(land());
    const water = mesh(new THREE.PlaneGeometry(94, 2.3, 188, 3).rotateX(-Math.PI / 2), std({ map: pic('water'), roughness: 0.14, metalness: 0.1, color: '#86bccc', emissive: lin('#3a7890'), emissiveIntensity: 0.4, fog: false }), false);
    { const P = water.geometry.attributes.position, U = water.geometry.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 11, z = P.getZ(i) + RIVER(x); P.setXYZ(i, x, -7.9, z); U.setXY(i, P.getZ(i) / 4, x / 4); } water.geometry.computeVertexNormals(); }
    add(water); anim.push((t) => { water.material.map.offset.y = -t * 0.35; });
    for (let i = 0; i < 140; i++) { const x = -30 + r() * 80, z = RIVER(x) + (r() < 0.5 ? -1 : 1) * (1.6 + r() * 2.2); F.put([x, -8.2 + r() * 0.2, z], r() * 3, [0.4 + r() * 1.3, 0.3 + r() * 0.6, 0.4 + r()], ['#8d8a82', '#a09a90', '#76746e'][i % 3]); }
    // ── 峡谷の岩肌と段々畑の石垣
    for (let i = 0; i < 150; i++) { const x = -26 + r() * 62, side = r() < 0.5 ? -1 : 1, z = RIVER(x) + side * (2.4 + r() * 5.6), y = groundH(x, z); if (y > 5.6 || (x > 1.6 && x < 8.4 && Math.abs(z - RIVER(x)) > 6)) continue; const s = 0.35 + r() * 0.75; F.put([x, y - 0.15, z], r() * 3, [s * 1.4, s * 0.7, s], ['#8c6e54', '#80644c', '#977a5e', '#74594a'][i % 4]); }
    // 崖の草むらと柱さぼてん
    for (let i = 0; i < 420; i++) { const x = -20 + r() * 52, z = RIVER(x) + (r() < 0.5 ? -1 : 1) * (2.2 + r() * 6), y = groundH(x, z); if (y > 5.4 || (x > 2 && x < 8)) continue; if (i % 9) B.add('soft', at(cone(0.16 + r() * 0.16, 0.34, 6, true), ['#a89448', '#7c8c3c', '#c0a858'][i % 3], [x, y + 0.14, z])); else for (let k = 0; k < 3; k++) B.add('soft', at(pole(0.09, 0.1, 0.5 + r() * 0.8, 7), '#5a8a5c', [x + (k - 1) * 0.24, y + 0.3, z])); }
    { // 段々畑。段ごとに緑・金・赤紫、石垣は1つずつ色を変えた切り石
      const pos = [], cl = [], CROP = [['#5c8a30', '#86b83c'], ['#c8982c', '#f4d058'], ['#8a2c60', '#c85488']], SOIL = ['#6e8a34', '#c09a40', '#82405c'], STONE = ['#c6b696', '#a89a86', '#d8c8a4', '#998c7c'];
      const quad = (p, q, t, u, color) => { col.set(color); for (const v of [p, q, t, p, t, u]) { pos.push(...v); cl.push(col.r, col.g, col.b); } };
      for (const f of FIELDS) {
        const down = f.y(1) < f.y(0), P = (c, a, y) => { const [x, z] = f.at(c, a); return [x, y, z]; };
        // 表が上と手前を向く順に並べる
        const face = (p, q, t, u, color, out) => { const e = (i) => q[i] - p[i], g = (i) => u[i] - p[i], n = [e(1) * g(2) - e(2) * g(1), e(2) * g(0) - e(0) * g(2), e(0) * g(1) - e(1) * g(0)]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0) quad(p, q, t, u, color); else quad(p, u, t, q, color); };
        for (let i = 0; i < f.n; i++) {
          const y = f.y(i), kind = i % 3;
          for (let a = f.from; a < f.to; a += 0.9) {
            const b = Math.min(f.to, a + 0.9), c0 = f.edge(i, a), c1 = f.edge(i, b), n0 = f.edge(i + 1, a), n1 = f.edge(i + 1, b);
            face(P(c0, a, y), P(c1, b, y), P(n1, b, y), P(n0, a, y), SOIL[kind], [0, 1, 0]);
            // 石垣は低い側の縁に立てる
            const w0 = down ? n0 : c0, w1 = down ? n1 : c1, low = down ? f.y(i + 1) : i ? f.y(i - 1) : y - 1.4, out = down ? [0, 0, 1] : [1, 0, 0];
            face(P(w0, a, low - 0.1), P(w1, b - 0.05, low - 0.1), P(w1, b - 0.05, y + 0.06), P(w0, a, y + 0.06), STONE[Math.floor(r() * 4)], out);
            const in0 = w0 + (down ? -0.2 : -0.2), in1 = w1 - 0.2;
            face(P(w0, a, y + 0.06), P(w1, b - 0.05, y + 0.06), P(in1, b - 0.05, y + 0.06), P(in0, a, y + 0.06), STONE[2], [0, 1, 0]);
            if (b >= f.to) face(P(c1, b, y - 3), P(n1, b, y - 3), P(n1, b, y), P(c1, b, y), STONE[1], down ? [1, 0, 0] : [0, 0, 1]);
          }
          for (let k = 0; k < (f.to - f.from) * 2.1; k++) {
            const a = f.from + r() * (f.to - f.from), c0 = f.edge(i, a), c = c0 + (f.edge(i + 1, a) - c0) * (0.2 + 0.5 * r()), [x, z] = f.at(c, a);
            if (x < -30 && r() < 0.6) continue;
            B.add('soft', at(cone(0.17, 0.42 + r() * 0.24, 3, true), CROP[kind][k % 2], [x, y + 0.24, z]));
          }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
      const o = mesh(g, std({ vertexColors: true, roughness: 0.95 }), false); o.receiveShadow = true; add(o);
    }
    // 道の下の石積み（手前と右の面）
    for (const [x0, x1, z0, z1, y] of PADS) {
      if (x0 === 3 || y === 0) continue;
      const bottom = y - 3;
      const open = (x, z) => !PADS.some(([a, b, c, d, yy]) => x > a && x < b && z > c && z < d && yy >= y - 0.5);
      for (let x = x0; x < x1; x += 1) if (open(x + 0.5, z1 + 0.5)) S.wall([x, z1 - 0.2], [Math.min(x1, x + 1), z1 - 0.2], y - 0.22, bottom, 0.5, r);
      for (let z = z0; z < z1; z += 1) if (open(x1 + 0.5, z + 0.5)) S.wall([x1 - 0.2, z], [x1 - 0.2, Math.min(z1, z + 1)], y - 0.22, bottom, 0.5, r);
    }
    // ── 高原の草
    const tufts = [tuft(r), tuft(r), tuft(r)], spots = [[], [], []];
    for (let i = 0; i < 750; i++) {
      const near = i < 800, x = near ? 8 + r() * 40 : -30 + r() * 80, z = near ? 24 + r() * 38 : -16 + r() * 76;
      if (terrace(x, z) && r() < 0.95) continue;
      const y = stepH(x, z); if (y < -3 || y > 12) continue;
      spots[i % 3].push([x, y - 0.03, z, 0.7 + r() * 0.8]);
    }
    for (let i = 0; i < 130; i++) { const x = 19.2 + r() * 11.6, z = 40.2 + r() * 9.6; if (i % 2 && x > 20 && x < 30 && z > 41 && z < 49) continue; spots[i % 3].push([x, 9.99, z, 0.35 + r() * 0.3]); }
    spots.forEach((l, k) => { const im = new THREE.InstancedMesh(tufts[k], M.soft(), l.length); l.forEach(([x, y, z, s], i) => { im.setMatrixAt(i, place([x, y, z], [0, i, 0], s)); }); im.receiveShadow = true; im.computeBoundingSphere(); add(im); });
    // ── 草を刈る人と、群れのアルパカ
    const who = (c, hat, p, ry, o, k = 1.15) => { const q = person(c, hat, o); const g = joined(q, M.soft()); g.position.set(...p); g.rotation.y = ry; g.scale.setScalar(k); add(g); return g; };
    const cutters = [[17.6, 43], [17, 47.4], [32.6, 40], [30, 52.4]].map(([x, z], i) => {
      const g = who(CLOTHS[i % 5], i % 2 ? 'chullo' : 'hat', [x, stepH(x, z), z], 0.6 + i, { arms: 0 });
      B.add('paint', at(pole(0.3, 0.45, 0.6, 8), '#d8bc64', [x + 0.9, stepH(x + 0.9, z) + 0.3, z - 0.3]), at(torus(0.34, 0.035, 4, 14), RED, [x + 0.9, stepH(x + 0.9, z) + 0.38, z - 0.3], [Math.PI / 2, 0, 0]));
      const knife = joined([at(torus(0.2, 0.022, 4, 12, 2.4), '#c8ccd4', [0.36, 0.62, 0.36], [Math.PI / 2, 0, 0])], M.gloss()); g.add(knife); return g;
    });
    anim.push((t) => cutters.forEach((g, i) => { g.rotation.x = 0.18 + Math.max(0, Math.sin(t * 2.2 + i * 1.7)) * 0.32; }));
    for (const [x, z, fur, o] of [[33, 46.5, '#f1e9da', {}], [34.6, 43.6, '#8a5a38', { blanket: RED }], [31.8, 36.4, '#d9b98a', {}], [16, 50, '#f1e9da', { blanket: INDIGO }], [23, 54, '#4a3428', {}], [26.6, 52.6, '#f1e9da', {}], [33.4, 32, '#e8d4b0', {}]]) { const m = place([x, stepH(x, z), z], [0, r() * 6, 0], 1.15).clone(); B.add('soft', ...alpaca(fur, o).map((g) => g.applyMatrix4(m))); }
    // ── 織物の村。日干しれんがの家と草屋根、干した染め布
    const house = (x, z, w, d, ry) => {
      const y = stepH(x, z) - 0.2, m = place([x, y, z], [0, ry, 0]).clone();
      const q = [at(box(w, 1.7, d), '#c98e5e', [0, 0.85, 0]), at(box(w + 0.1, 0.34, d + 0.1), '#9a8a78', [0, 0.15, 0]), at(box(0.55, 0.95, 0.08), '#4a2c1c', [-w * 0.18, 0.55, d / 2 + 0.02]), at(box(0.45, 0.4, 0.08), INDIGO, [w * 0.24, 1.05, d / 2 + 0.02]), at(box(0.62, 0.1, 0.12), '#8a5a34', [-w * 0.18, 1.08, d / 2 + 0.03])];
      for (const k of [-1, 1]) q.push(at(box(w + 0.5, 0.2, d * 0.72), '#d0a850', [0, 2.12, k * d * 0.29], [k * 0.62, 0, 0]), at(box(w + 0.56, 0.1, 0.16), '#a88438', [0, 1.8, k * d * 0.58]));
      q.push(at(pole(0.14, 0.14, w + 0.5, 7), '#b89044', [0, 2.34, 0], [0, 0, Math.PI / 2]), at(cone(d * 0.5, 0.75, 4), '#c98e5e', [0, 1.95, 0], null, [w / d * 0.98, 1, 1]));
      B.add('paint', ...q.map((g) => g.applyMatrix4(m)));
    };
    for (const [x, z, w, d, a] of [[16.6, 33.6, 2.6, 2, 0.1], [14.6, 29.4, 2.2, 1.8, -0.2], [32, 30.6, 2.8, 2.2, -0.15], [33.6, 25, 2.4, 2, 0.2], [30.8, 19.6, 2.2, 1.8, 0], [15.2, 38.4, 2.4, 2, 0.4], [37, 29, 2.4, 2, 0.1], [36.2, 36, 2.6, 2, -0.3], [33, 14.8, 2.2, 1.8, 0.2]]) house(x, z, w, d, a);
    const flags = [];
    const line = (a, b, n, w, h, sag) => {
      const pt = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * sag, a[2] + (b[2] - a[2]) * k];
      for (let i = 0; i < 12; i++) B.add('paint', bar(pt(i / 12), pt((i + 1) / 12), 0.02, '#5a4030', 3));
      for (const p of [a, b]) { const y = Math.min(stepH(p[0], p[2]), p[1] - 1); B.add('paint', bar([p[0], y, p[2]], p, 0.06, '#7a5230')); }
      for (let i = 0; i < n; i++) { const k = (i + 0.7) / (n + 0.4), q = [at(box(w, h, 0.025), CLOTHS[i % 5], [0, -h / 2, 0]), at(box(w, h * 0.14, 0.03), CLOTHS[(i + 2) % 5], [0, -h * 0.3, 0]), at(box(w, h * 0.07, 0.03), CREAM, [0, -h * 0.55, 0]), at(box(w, h * 0.14, 0.03), CLOTHS[(i + 3) % 5], [0, -h * 0.75, 0])]; const g = joined(q, M.soft()); g.position.set(...pt(k)); g.rotation.y = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); g.userData.k = i; add(g); flags.push(g); }
    };
    line([19.2, 12.3, 34], [19.2, 12.3, 24], 7, 0.9, 1, 0.3);
    line([28.9, 12.4, 33], [28.9, 12.4, 23], 7, 0.85, 0.95, 0.35);
    line([32.4, 11.2, 40], [30, 11.6, 34], 5, 0.8, 1, 0.3);
    anim.push((t) => flags.forEach((g, i) => { g.rotation.x = Math.sin(t * 2 + i * 0.9) * 0.14; }));
    // 織機の柱と、腰で糸を張る織り手
    for (const z of [22.3, 34.7]) { for (const x of [19.7, 28.3]) B.add('paint', at(pole(0.14, 0.17, 1.7, 8), '#7a4a28', [x, 10.6, z]), at(ball(0.18, 8, 6), YELLOW, [x, 11.5, z])); }
    for (const x of [19.7, 28.3]) B.add('paint', at(pole(0.09, 0.09, 12.4, 8), '#8a5a34', [x, 10.45, 28.5], [Math.PI / 2, 0, 0]));
    const weavers = [[19.2, 32], [19.2, 26], [28.9, 30], [28.9, 24.2]].map(([x, z], i) => {
      const inw = x < 24 ? 1 : -1, g = who(CLOTHS[(i + 3) % 5], 'red', [x - inw * 0.2, 10, z], inw * Math.PI / 2, { sit: 1, arms: 0.2, baby: i === 1 }, 1.2);
      B.add('paint', at(box(1.1, 0.8, 1.1), '#9a8a74', [x - inw * 0.2, 9.55, z]));
      for (let k = 0; k < 5; k++) B.add('paint', bar([x + inw * 0.25, 10.62, z - 0.2 + k * 0.1], [x + inw * 0.66, 10.46, z - 0.2 + k * 0.1], 0.012, CLOTHS[k % 5], 3));
      return g;
    });
    anim.push((t) => weavers.forEach((g, i) => { g.rotation.x = Math.sin(t * 2.6 + i) * 0.09; }));
    // 糸の山
    for (const [x, y, z] of [[18.8, 10, 17.6], [28.6, 10, 35.6], [20, 10, 36.4]]) { B.add('paint', at(box(1.3, 0.7, 1.3), '#9a8a74', [x, y - 0.4, z])); for (let i = 0; i < 7; i++) B.add('soft', at(ball(0.2, 9, 7), CLOTHS[i % 5], [x + (r() - 0.5) * 0.9, y + 0.1 + (i > 4 ? 0.28 : 0), z + (r() - 0.5) * 0.9])); }
    // ── 織り上がっていく布。玉より少し先まで1段ずつ
    const wt = pic('weave');
    const cloth = mesh(new THREE.PlaneGeometry(7.5, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), std({ map: wt, roughness: 0.92 }), false); cloth.receiveShadow = true; cloth.position.set(24, 10.012, 35); add(cloth);
    const beam = joined([at(pole(0.11, 0.11, 7.9, 10), '#8a5a34', [0, 0, 0], [0, 0, Math.PI / 2])], M.gloss()); beam.position.set(24, 10.12, 35); add(beam);
    let len = 0;
    anim.push((t, w) => { len += (Math.min(13, w.tsu?.loom || 0) - len) * 0.15; const q = Math.max(0.5, Math.floor(len * 4) / 4); cloth.scale.z = q; wt.repeat.set(1, q / 13); wt.offset.set(0, 0); beam.position.z = 35 - q; beam.visible = q < 12.9; beam.rotation.x = -len * 4; });
    // 織り上がった分は、段々畑の脇の大きな布にもなる
    const hang = mesh(new THREE.PlaneGeometry(3.4, 4.6), std({ map: pic('weave'), roughness: 0.95, side: THREE.DoubleSide })); hang.position.set(17.6, 10.6, 24.4); add(hang);
    hang.material = hang.material.clone(); hang.material.transparent = true;
    anim.push((t, w) => { const o = clamp((w.ball.z - 21) / 5, 0, 1); hang.material.opacity = o; hang.visible = o > 0.02; });
    const hangPosts = joined([...[15.8, 19.4].map((x) => at(pole(0.1, 0.12, 8, 8), '#7a4a28', [x, 9, 24.4])), at(pole(0.09, 0.09, 4, 8), '#8a5a34', [17.6, 13, 24.4], [0, 0, Math.PI / 2])], M.paint()); add(hangPosts); anim.push(() => { hangPosts.visible = hang.material.opacity > 0.5; });
    // 水路の縁
    for (const x of [9.94, 11.06]) S.wall([x, 16], [x, 22], 8.1, 7.9, 0.14, r);
    const flow = pic('water').clone(); flow.needsUpdate = true;
    const stream = mesh(new THREE.PlaneGeometry(1, 6).rotateX(-Math.PI / 2), std({ map: flow, color: '#c8f0f0', transparent: true, opacity: 0.74, roughness: 0.12, depthWrite: false }), false); stream.position.set(10.5, 8.03, 19); add(stream);
    anim.push((t) => { flow.offset.y = t * 0.7; });
    // ── 谷の底の暮らし。飛んでいる間に小さく見える家と畑とアルパカ
    for (const [x, z] of [[-9, -11], [-7, -15.5], [13, -14], [15.5, -10.5], [-13, -6.5], [20, -17]]) {
      const y = groundH(x, z) - 0.1, q = [at(box(1, 0.6, 0.75), '#c98e5e', [0, 0.3, 0]), at(box(0.2, 0.36, 0.05), '#4a2c1c', [0, 0.2, 0.39]), at(cone(0.72, 0.55, 4), '#d8ac54', [0, 0.86, 0], [0, Math.PI / 4, 0], [1.1, 1, 0.9])];
      const hm = place([x, y, z], [0, r() - 0.5, 0]).clone(); B.add('paint', ...q.map((g) => g.applyMatrix4(hm)));
      for (let i = 0; i < 4; i++) { const a = x + 1.6 + r() * 2.4, b = z + r() * 2.6 - 1.3; const m = place([a, groundH(a, b) - 0.05, b], [0, r() * 6, 0], 0.55).clone(); B.add('soft', ...alpaca(i % 2 ? '#f1e9da' : '#a8784a').map((g) => g.applyMatrix4(m))); }
      for (let i = 0; i < 22; i++) { const a = x - 2 + (i % 6) * 0.42, b = z + 1.3 + Math.floor(i / 6) * 0.46; B.add('paint', at(box(0.34, 0.12, 0.3), ['#d8b03c', '#8aa83c', '#b8683c'][Math.floor(i / 6) % 3], [a, groundH(a, b) + 0.03, b])); }
    }
    for (let i = 0; i < 170; i++) { const x = -16 + r() * 42, z = -20 + r() * 12; if (x > 0.5 && x < 9.5) continue; const y = groundH(x, z); if (y < -2) continue; B.add('soft', at(pole(0.04, 0.06, 0.3, 4), '#6a4a2a', [x, y + 0.14, z]), at(ball(0.24 + r() * 0.16, 6, 4), ['#4a6c34', '#5c7c3a', '#3c5c3c'][i % 3], [x, y + 0.45, z], null, [1, 0.85, 1])); }
    // ── 雪の頂の飾り。吹きだまり、敷物、休むアルパカ
    for (const [x, z, a] of [[1.6, -27.2, 1.3], [8.3, -27.4, 1.6], [8.5, -23.8, 1], [8.2, -20.6, 1.1], [3.6, -27.5, 0.8], [-11.4, -29, 0.9]]) B.add('soft', at(ball(0.55 * a, 12, 8), '#e8eefc', [x, 17, z], null, [1.3, 0.34, 1]));
    B.add('soft', ...alpaca('#f1e9da', { blanket: RED }).map((g) => g.applyMatrix4(place([7.4, 17, -26.4], [0, -0.5, 0]))), ...alpaca('#a8784a', { blanket: INDIGO, hat: true }).map((g) => g.applyMatrix4(place([6, 17, -27], [0, 0.4, 0]))));
    for (const [x, z, a, c] of [[7.6, -22.6, 0.3, RED], [3, -26.6, -0.2, INDIGO], [-7.6, -28, 0.1, TEAL]]) { const m = place([x, 17.015, z], [0, a, 0]).clone(); B.add('paint', ...[at(box(1.5, 0.02, 1), c, [0, 0, 0]), at(box(1.52, 0.024, 0.14), YELLOW, [0, 0.002, -0.28]), at(box(1.52, 0.024, 0.14), CREAM, [0, 0.002, 0.28]), at(box(0.34, 0.026, 0.34), PINK, [0, 0.004, 0], [0, Math.PI / 4, 0])].map((g) => g.applyMatrix4(m))); for (let i = 0; i < 4; i++) B.add('paint', at(ball(0.13, 8, 6), ['#c87838', '#a84848', '#d8a848'][i % 3], [x - 0.3 + i * 0.2, 17.14, z + (i % 2) * 0.16 - 0.08])); }
    // ── 橋のたもと。両岸で綱をなう人、編む人
    // 両岸の引き手の列。編んでいる間は腰を落として引き、つながると手を上げて跳ねる
    const pullers = [], crew = (list, anchor, face) => {
      const y = ([x, z]) => stepH(x, z);
      list.forEach(([x, z], i) => { const pair = [0.55, 2.7].map((arms) => who(CLOTHS[(pullers.length + 1) % 5], i % 3 === 2 ? 'hat' : 'chullo', [x, y([x, z]), z], face, { arms }, 1.3)); pullers.push({ pair, y: y([x, z]) }); });
      let prev = anchor; for (const [x, z] of list) { const q = [x, y([x, z]) + 0.85, z]; B.add('paint', bar(prev, q, 0.06, '#e8ca70')); prev = q; }
    };
    crew([[1.9, -3.2], [0.4, -3], [-1.1, -3.1], [-2.6, -2.9], [-4.1, -3.1], [-5.6, -2.9]], [3.25, 8.2, -2.1], Math.PI / 2);
    crew([[8.4, -3.4], [9.9, -3.1], [11.4, -3.3], [12.9, -3], [14.4, -3.2]], [6.75, 8.2, -2.1], -Math.PI / 2);
    crew([[2.2, 16.6], [0.8, 17], [-0.6, 17.4]], [3.25, 8.2, 14.5], Math.PI / 2);
    crew([[8.6, 15.4], [10.1, 15.8], [11.6, 16.2]], [6.75, 8.2, 14.5], -Math.PI / 2);
    anim.push((t, w) => { const cheer = made.woven && w.ball.z < -1.6 && w.ball.y < 12; pullers.forEach(({ pair, y }, i) => pair.forEach((g, m) => { g.visible = w.ball.z < 30 && m === (cheer ? 1 : 0); g.rotation.z = cheer ? Math.sin(t * 8 + i) * 0.08 : Math.sin(t * 3 + (i % 3) * 0.4) * 0.16; g.position.y = y + (cheer ? Math.abs(Math.sin(t * 6 + i * 1.3)) * 0.42 : 0); })); });
    for (const z of [14.3, -2.3]) for (const k of [-1, 1]) { const x = 5 + k * 1.95; S.wall([x - 0.35, z + 0.2], [x + 0.35, z + 0.2], 8.4, 3, 0.7, r); B.add('paint', at(torus(0.3, 0.07, 6, 14), '#d8bc64', [x, 8.2, z + 0.2], [Math.PI / 2, 0, 0])); }
    for (const [x, z] of [[8.9, 17.6], [9, 19.6], [-0.2 + 1.6, -6.6]]) for (let k = 0; k < 4; k++) B.add('paint', at(torus(0.42 - k * 0.05, 0.09, 6, 18), k % 2 ? '#c6a452' : '#d8bc64', [x, 7.1 + k * 0.14, z], [Math.PI / 2, 0, 0]));
    // ── 谷の下の隠し。小さな綱の橋を渡るねずみと、ハチドリ
    const mini = 17, mz = RIVER(mini);
    for (let i = 0; i < 24; i++) { const k = i / 23, z = mz - 3 + k * 6, y = -2.6 - Math.sin(Math.PI * k) * 0.6; B.add('paint', at(box(0.6, 0.06, 0.2), '#d8bc64', [mini, y, z])); for (const x of [-0.32, 0.32]) B.add('paint', at(box(0.04, 0.34, 0.04), '#c6a452', [mini + x, y + 0.17, z]), at(box(0.05, 0.05, 0.3), '#d8bc64', [mini + x, y + 0.36, z])); }
    for (const z of [mz - 3.3, mz + 3.3]) S.wall([mini - 0.7, z], [mini + 0.7, z], -2.55, -10, 0.8, r);
    const mouse = [0, 1, 2].map(() => { const g = joined([at(ball(0.16, 8, 6), '#8a7a72', [0, 0.14, 0], null, [0.8, 0.8, 1.2]), at(ball(0.09, 8, 6), '#9a8a82', [0, 0.2, 0.2]), at(ball(0.04, 6, 4), PINK, [-0.07, 0.3, 0.18]), at(ball(0.04, 6, 4), PINK, [0.07, 0.3, 0.18]), at(box(0.12, 0.12, 0.1), RED, [0, 0.3, -0.04])], M.paint()); add(g); return g; });
    anim.push((t) => mouse.forEach((g, i) => { const k = ((t * 0.07 + i * 0.12) % 1); g.position.set(mini, -2.55 - Math.sin(Math.PI * k) * 0.6 + Math.abs(Math.sin(t * 9 + i)) * 0.04, mz - 3 + k * 6); }));
    const hum = [[11, 7.6, 8], [-2, 6.8, 4]].map((p) => { const g = new THREE.Group(); g.add(joined([at(ball(0.13, 8, 6), '#1c9a7a', [0, 0, 0], null, [0.8, 0.8, 1.4]), at(ball(0.08, 8, 6), '#2a6ad0', [0, 0.07, 0.17]), at(cone(0.018, 0.26, 4), '#20181a', [0, 0.07, 0.35], [Math.PI / 2, 0, 0]), at(ball(0.05, 6, 4), RED, [0, 0, 0.17])], M.gloss())); const wings = [-1, 1].map((k) => { const o = mesh(tint(box(0.34, 0.015, 0.13).translate(k * 0.17, 0, 0), '#bfe8e0'), M.paint(), false); g.add(o); return o; }); g.userData = { p, wings }; add(g); return g; });
    anim.push((t) => hum.forEach((g, i) => { const [x, y, z] = g.userData.p; g.position.set(x + Math.sin(t * 0.7 + i) * 1.4, y + Math.sin(t * 2.3 + i) * 0.3, z + Math.cos(t * 0.9 + i) * 1.2); g.rotation.y = t * 0.8 + i; g.userData.wings.forEach((o, k) => { o.rotation.z = Math.sin(t * 60) * (k ? 0.8 : -0.8); }); }));
    // 石垣で眠るビスカチャ。玉が近づくと目をあける
    const vis = [[14.2, 9.6, 16.1], [2.2, 7.6, -7.6]].map(([x, y, z]) => {
      const g = new THREE.Group(), q = [at(ball(0.28, 12, 8), '#a89878', [0, 0.24, 0], null, [1, 0.85, 1.25]), at(ball(0.18, 10, 8), '#b4a484', [0, 0.44, 0.24]), at(ball(0.05, 6, 4), '#5a4634', [0, 0.42, 0.42])];
      for (const k of [-1, 1]) q.push(at(ball(0.07, 6, 5), '#8a7a5c', [k * 0.1, 0.68, 0.2], null, [0.6, 1.7, 0.5]));
      for (let i = 0; i < 6; i++) q.push(at(ball(0.11 - i * 0.008, 6, 5), '#6a5a44', [0.02 * i * i, 0.18 + i * 0.1, -0.36 - i * 0.03]));
      g.add(joined(q, M.soft()));
      const open = joined([-1, 1].map((k) => at(ball(0.04, 6, 4), '#140c08', [k * 0.1, 0.49, 0.39])), M.gloss()), shut = joined([-1, 1].map((k) => at(box(0.09, 0.015, 0.02), '#3a2a1a', [k * 0.1, 0.49, 0.405])), M.paint()); g.add(open, shut); g.position.set(x, y, z); g.rotation.y = 0.5; add(g);
      anim.push((t, w) => { const near = Math.hypot(w.ball.x - x, w.ball.z - z) < 4; open.visible = near; shut.visible = !near; g.scale.y = near ? 1.12 : 1 + Math.sin(t * 1.4) * 0.03; }); return g;
    });
    // ── 雲の層
    const puff = once('puff', () => canvasTex(128, (g) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.6, 'rgba(255,255,255,0.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
    const clouds = [], cm = new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0.45, color: '#f4e8f0' });
    for (let i = 0; i < 54; i++) { const o = new THREE.Sprite(cm), x = -20 + r() * 44, z = -19 + r() * 9; o.position.set(x, 6.4 + r() * 1.8, z); o.scale.set(3 + r() * 3, 1.3 + r() * 1.1, 1); if (Math.abs(x - 5) < 3.4) o.position.y -= 2.4; o.userData = { fx: true, x }; clouds.push(o); add(o); }
    anim.push((t) => clouds.forEach((o, i) => { o.position.x = o.userData.x + Math.sin(t * 0.12 + i) * 1.6; }));
    { // 雪の頂を支える岩山。上は台の下に収める
      for (const [cx, cz, w, d, seed] of [[5, -24, 7.4, 7.4, 3], [-5.5, -24.5, 12.4, 8.4, 8]]) {
        const g = new THREE.CylinderGeometry(0.84, 1.9, 20, 56, 18, true).toNonIndexed(), P = g.attributes.position, C = [], c = new THREE.Color();
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), low = (10 - y) / 20, ridge = Math.abs(Math.sin(a * 4 + seed + y * 0.12)) * 0.34 + Math.abs(Math.sin(a * 9 - y * 0.35)) * 0.14 - 0.2, j = 1 + Math.min(1, low * 2.4) * ridge + Math.sin(y * 2.1 + a * 6) * 0.025;
          P.setXYZ(i, cx + x * w * 0.74 * j, 6.4 + y, cz + z * d * 0.74 * j);
        }
        for (let i = 0; i < P.count; i += 3) {
          const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, a = Math.atan2((z - cz) / d, (x - cx) / w);
          const gully = Math.sin(a * 13 + seed) * 2.2 + Math.sin(a * 29) * 1.1;
          c.set(y > 13.8 + gully + noise(x * 2.2, z * 2.2) ? '#e6e8fa' : y > 9 + noise(x, z) * 2 ? '#74607c' : '#80606a').offsetHSL(0, 0, noise(x * 1.3 + y, z * 1.3 - y) * 0.03);
          for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
        add(mesh(g, once('massif', () => std({ vertexColors: true, roughness: 0.9, flatShading: true })), false));
      }
    }
    { // 谷底の霧
      const mm = new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0.4, color: '#dcecff', fog: false }), mist = [];
      for (let i = 0; i < 44; i++) { const o = new THREE.Sprite(mm), x = -14 + r() * 38, side = i % 2 ? 1 : -1; o.position.set(x, -6.6 + r() * 2.4, RIVER(x) + side * (0.9 + r() * 2)); o.scale.set(2.4 + r() * 3, 0.7 + r() * 0.8, 1); o.userData = { fx: true, x }; mist.push(o); add(o); }
      anim.push((t) => mist.forEach((o, i) => { o.position.x = o.userData.x + Math.sin(t * 0.25 + i) * 1.3; }));
    }
    { // 草原の霜。朝日を受けてまたたく粒
      const p = [], ph = [];
      for (let i = 0; i < 1100; i++) { const flat = i < 500, x = flat ? 19.2 + r() * 11.6 : 13 + r() * 25, z = flat ? 40.2 + r() * 9.6 : 36 + r() * 22; p.push(x, (flat ? 10 : stepH(x, z)) + 0.07 + (flat ? 0 : r() * 0.3), z); ph.push(r()); }
      for (let i = 0; i < 700; i++) { const x = -18 + r() * 44, q = r() - 0.5; p.push(x, -7.82, RIVER(x) + q * q * q * 6); ph.push(r()); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
      const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float ph; uniform float t; varying float a; void main(){ a = 0.2 + 0.8 * pow(0.5 + 0.5 * sin(t * (1.5 + ph * 3.) + ph * 60.), 6.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 2. + 6. * a * ph; }', fragmentShader: 'varying float a; void main(){ vec2 q = abs(gl_PointCoord - .5) * 2.; float k = max(0., 1. - q.x - q.y) + max(0., 1. - q.x * 6. - q.y) + max(0., 1. - q.y * 6. - q.x); gl_FragColor = vec4(vec3(.85, .93, 1.), k * a); }' });
      const pts = new THREE.Points(g, m); pts.userData.fx = true; pts.frustumCulled = false; add(pts); anim.push((t) => { m.uniforms.t.value = t; });
    }
    { // 遠くの山並み。low な視点の場面だけに出す
      const BACK = [-Math.SQRT1_2, -Math.SQRT1_2], RIGHT = [Math.SQRT1_2, -Math.SQRT1_2];
      const vista = () => { const group = new THREE.Group(); group.visible = false; add(group); return { group, mats: [] }; };
      const material = (v, o = {}) => { const m = new THREE.MeshBasicMaterial({ transparent: true, fog: false, side: THREE.DoubleSide, ...o }); v.mats.push(m); return m; };
      const ridge = (v, [cx, cz], D, base, lo, hi, top, foot, seed, snow) => {
        const rr = rng(seed), half = 45 + D, pos = [], cl = [], X = cx + BACK[0] * D, Z = cz + BACK[1] * D;
        const knots = []; for (let u = -half, up = true; u < half + 14; u += 2 + rr() * rr() * 13, up = !up) knots.push([u, up ? lo + (hi - lo) * (0.2 + rr() * 0.8) : lo + (hi - lo) * rr() * 0.45]);
        const h = (u) => { let i = 0; while (i < knots.length - 2 && knots[i + 1][0] < u) i++; const [a, ya] = knots[i], [b, yb] = knots[i + 1]; return ya + (yb - ya) * clamp((u - a) / (b - a), 0, 1) + Math.sin(u * 1.3 + seed) * 0.35 + Math.sin(u * 0.57) * 0.5 + (Math.abs(((u * 0.29 + seed) % 1 + 1) % 1 - 0.5) - 0.25) * (hi - lo) * 0.2 + Math.sin(u * 0.13 + seed * 2.7) * (hi - lo) * 0.14; };
        const put = (u, y, c, f = 0) => { pos.push(X + RIGHT[0] * u - BACK[0] * f, y, Z + RIGHT[1] * u - BACK[1] * f); cl.push(c.r, c.g, c.b); };
        const quad = (u0, u1, t0, t1, b0, b1, ct, cb, f) => { put(u0, b0, cb, f); put(u1, b1, cb, f); put(u1, t1, ct, f); put(u0, b0, cb, f); put(u1, t1, ct, f); put(u0, t0, ct, f); };
        const T0 = new THREE.Color(top), F0 = new THREE.Color(foot), S0 = snow && new THREE.Color(snow[0]), S1 = snow && new THREE.Color(snow[1]);
        for (let u = -half; u < half; u += 1.6) {
          const u1 = u + 1.6, a = h(u), b = h(u1), lit = b > a ? 1.12 : 0.86, c = T0.clone().multiplyScalar(lit);
          quad(u, u1, a, b, a - 10, b - 10, c, F0, 0); quad(u, u1, a - 10, b - 10, base, base, F0, F0, 0);
          if (snow) {
            const deep = (y, w) => y - Math.max(0, y - snow[2]) * 0.75 - (Math.sin(w * 2.9) + 1) * 0.3, cap = b > a ? S0 : S1;
            if (a > snow[2] || b > snow[2]) quad(u, u1, a, b, Math.min(a, deep(a, u)), Math.min(b, deep(b, u1)), cap, cap, 0.15);
          }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
        const o = mesh(g, material(v, { vertexColors: true }), false); o.userData.fx = true; o.frustumCulled = false; v.group.add(o);
      };
      // 朝: 桃色に染まる雪の峰
      made.dawn = vista();
      ridge(made.dawn, [27, 46], 84, -30, 14, 25, '#8a92c8', '#b4c0e4', 31, ['#ffc4c0', '#d89cc0', 15]);
      ridge(made.dawn, [27, 46], 66, -30, 9, 17, '#6a7cae', '#a8b8dc', 32, ['#f4dcec', '#b4b4dc', 12.5]);
      ridge(made.dawn, [27, 46], 50, -30, 3, 10, '#5a7090', '#b0c0da', 33);
      // コンドルの背から: 雲の海の上に峰が4層
      made.sea = vista();
      ridge(made.sea, [5, -14], 92, -20, 15, 30, '#8a80bc', '#d8b8cc', 41, ['#fff0dc', '#c8b0dc', 19]);
      ridge(made.sea, [5, -14], 70, -20, 9, 20, '#70629c', '#c094b0', 42, ['#ffd8c8', '#a890c0', 16.5]);
      ridge(made.sea, [5, -14], 52, -20, 8, 15.5, '#54487a', '#a47c98', 43);
      ridge(made.sea, [5, -14], 37, -20, 7, 12.2, '#3c3658', '#8a6478', 44);
      const flat = (map, w, h, o) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material(made.sea, { map, depthWrite: false, ...o })); q.material.userData.cloud = true; q.rotation.x = -Math.PI / 2; q.userData.fx = true; made.sea.group.add(q); return q; };
      const seaTex = once('seaTex', () => canvasTex(1024, (g) => {
        const rr = rng(77);
        g.fillStyle = 'rgba(196,160,196,1)'; g.fillRect(0, 0, 1024, 1024);
        const blob = (x, y, R, c) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(0.65, `rgba(${c},.75)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
        for (let i = 0; i < 700; i++) { const x = rr() * 1024, y = rr() * 1024, R = 14 + rr() * 34; blob(x + R * 0.3, y + R * 0.4, R, '132,104,160'); blob(x, y, R, rr() < 0.5 ? '255,236,224' : '250,212,206'); }
        for (let i = 0; i < 9; i++) blob(rr() * 1024, rr() * 1024, 60 + rr() * 80, '110,90,150');
      }));
      const sheetCloud = flat(seaTex, 230, 230, {}); sheetCloud.position.set(-22, 7.9, -41); sheetCloud.renderOrder = -1;
      for (const c of made.sea.group.children) if (c !== sheetCloud) c.renderOrder = -2;
      // 盛り上がる雲のかたまり
      const PUFF = ['#fff0e4', '#f6cfd4', '#d8b8dc'].map((c) => new THREE.SpriteMaterial({ map: puff, color: c, transparent: true, depthWrite: false, fog: false }));
      PUFF.forEach((m) => { m.userData = { o: 0.85, cloud: true }; made.sea.mats.push(m); });
      for (let i = 0; i < 64; i++) { const x = -58 + r() * 72, z = -52 + r() * 58; if (Math.hypot(x - 2.6, z + 14.6) < 4.5) continue; const o = new THREE.Sprite(PUFF[i % 3]), w = 5 + r() * 8; o.position.set(x, 8 + r() * 0.5, z); o.scale.set(w, w * (0.24 + r() * 0.16), 1); o.userData.fx = true; made.sea.group.add(o); }
      // 雲に落ちるコンドルの影
      const shadeTex = once('condorShade', () => canvasTex(256, (g) => {
        g.filter = 'blur(5px)'; g.fillStyle = '#3a2450';
        g.beginPath(); g.moveTo(128, 96); for (const [x, y] of [[150, 112], [246, 96], [252, 108], [224, 118], [246, 126], [214, 132], [232, 144], [150, 140], [140, 168], [152, 196], [128, 184], [104, 196], [116, 168], [106, 140], [24, 144], [42, 132], [10, 126], [32, 118], [4, 108], [10, 96], [106, 112]]) g.lineTo(x, y); g.closePath(); g.fill();
      }));
      made.sea.shade = flat(shadeTex, 9, 9, { depthTest: false }); made.sea.shade.material.userData.o = 0.6; made.sea.shade.renderOrder = 2; made.sea.shade.rotation.z = -Math.PI / 4; made.sea.shade.renderOrder = 1;
    }
    // ── 雪の峰
    const cones = new THREE.Group(); add(cones); made.cones = cones;
    const peak = (x, z, y, rad, h, seed) => {
      const g = new THREE.ConeGeometry(rad, h, 48, 18), P = g.attributes.position, C = [], q = rng(seed), k = Array.from({ length: 7 }, () => q() * TAU);
      for (let i = 0; i < P.count; i++) { const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), a = Math.atan2(pz, px), f = (py + h / 2) / h, m = 1 + (Math.sin(a * 5 + k[0] + f * 4) * 0.2 + Math.sin(a * 11 + k[1] - f * 9) * 0.12 + Math.sin(a * 17 + f * 23) * 0.04) * (1 - f * 0.7); P.setXYZ(i, px * m, py + Math.sin(a * 3 + k[2]) * 0.5 * (1 - f), pz * m); const snow = f > 0.52 + Math.sin(a * 7 + k[3]) * 0.14; col.set(snow ? (Math.sin(a * 9 + k[4]) > 0.3 ? '#d8e0f4' : '#f8faff') : Math.sin(a * 6 + f * 14) > 0 ? '#6c6884' : '#7e7690'); C.push(col.r, col.g, col.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.translate(x, y + h / 2, z); cones.add(mesh(g, once('peak', () => std({ vertexColors: true, roughness: 0.85 })), false));
    };
    peak(-18, -40, 9, 11, 17, 1); peak(2, -44, 10, 12, 19, 2); peak(-28, -22, 10, 10, 16, 3); peak(22, -36, 8, 11, 15, 4); peak(-30, -4, 6, 9, 13, 5); peak(38, -22, 6, 10, 12, 6);
    // ── 星の祭り
    const before = group.children.length;
    const posts = [[-11.5, -28.6], [-5, -28.8], [1.5, -28.6], [8.6, -28.2]];
    for (let i = 0; i < 3; i++) line([posts[i][0], 20.4, posts[i][1]], [posts[i + 1][0], 20.4, posts[i + 1][1]], 7, 0.55, 0.7, 0.5);
    line([-11.6, 20.2, -28.4], [-11.6, 19.6, -20.6], 6, 0.55, 0.7, 0.5);
    const fires = [[-10.6, -22], [-10, -27.6], [0.4, -28], [8, -21.4], [2, -21]].map(([x, z]) => {
      for (let i = 0; i < 5; i++) B.add('paint', at(pole(0.07, 0.07, 0.8, 6), '#5a3418', [x, 17.14, z], [Math.PI / 2, 0, i * 1.26], 1)); 
      for (let i = 0; i < 8; i++) S.put([x + Math.cos(i) * 0.48, 17.08, z + Math.sin(i) * 0.48], -i, [0.24, 0.18, 0.3], '#76746e');
      const f = new THREE.Group(); f.add(mesh(tint(cone(0.3, 0.9, 7).translate(0, 0.45, 0), '#ff7a18'), M.glow(), false), mesh(tint(cone(0.16, 0.62, 6).translate(0.04, 0.31, 0.1), '#ffd860'), M.glow(), false)); f.position.set(x, 17.2, z); add(f); return f;
    });
    anim.push((t) => fires.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 11 + i) * 0.1, 1 + Math.sin(t * 7 + i * 2) * 0.24, 1); f.rotation.y = t + i; }));
    const band = [[-8.6, -21.2, 0.2], [-7.2, -20.9, 0], [-5.8, -20.9, -0.1], [-10.4, -24.6, 1.4], [-10.4, -23.2, 1.5], [4, -27, 0], [6, -26.6, -0.4], [-2.6, -28, 0.1]].map(([x, z, a], i) => {
      const g = who(CLOTHS[i % 5], i % 3 ? 'chullo' : 'red', [x, 17, z], a, { arms: 0.6 });
      const q = i % 2 ? [at(pole(0.2, 0.2, 0.26, 12), '#c8a878', [0, 0.66, 0.34], [Math.PI / 2, 0, 0]), at(torus(0.2, 0.025, 4, 16), RED, [0, 0.66, 0.475])] : [0, 1, 2, 3, 4].map((k) => at(pole(0.022, 0.022, 0.42 - k * 0.05, 5), '#d8b860', [-0.1 + k * 0.05, 0.86 - k * 0.025, 0.26]));
      g.add(joined(q, M.paint())); return g;
    });
    anim.push((t) => band.forEach((g, i) => { g.position.y = 17 + Math.abs(Math.sin(t * 4.2 + i)) * 0.1; g.rotation.z = Math.sin(t * 2.1 + i) * 0.1; }));
    // 灯の珠と流れ星
    const gm = new THREE.SpriteMaterial({ map: puff, color: '#ffb860', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }); made.glows = gm;
    for (const [x, y, z, s] of [[-10.6, 17.8, -22, 3], [-10, 17.8, -27.6, 3], [0.4, 17.8, -28, 3], [8, 17.8, -21.4, 3], [2, 17.8, -21, 2.6], [-8.5, 17.4, -25, 3]]) { const o = new THREE.Sprite(gm); o.position.set(x, y, z); o.scale.setScalar(s); o.userData.fx = true; add(o); }
    const meteor = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#eaf4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); meteor.userData.fx = true; add(meteor);
    anim.push((t, w) => { const k = (t % 4) / 1.1; meteor.visible = w.ball.y > 14 && k < 1; meteor.position.set(-19 + k * 10, 15 - k * 3, -28 - k * 2); meteor.scale.set(2.2, 0.22, 1); meteor.material.rotation = -0.4; });
    // ゴールのあとは、焚き火の粉がのぼって星に混じる
    const em = new THREE.SpriteMaterial({ map: puff, color: '#ffd070', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const embers = Array.from({ length: 48 }, (_, i) => { const o = new THREE.Sprite(em); o.userData.fx = true; o.visible = false; add(o); return o; });
    let up = 0;
    anim.push((t, w) => { up = w.done ? up + 1 / 60 : 0; embers.forEach((o, i) => { const k = up * 0.28 - (i % 12) / 12, f = k - Math.floor(k), [x, z] = [[-10.6, -22], [-10, -27.6], [0.4, -28], [-8.5, -25]][i % 4]; o.visible = k > 0; o.position.set(x + Math.sin(i * 2.4 + t) * f * 1.6, 17.5 + f * 8, z + Math.cos(i * 1.7 + t * 0.7) * f * 1.6); o.scale.setScalar(0.45 * (1 - f) + 0.12); }); });
    { const fest = new THREE.Group(); for (const o of group.children.slice(before)) fest.add(o); group.add(fest); anim.push((t, w) => { fest.visible = w.ball.z < 16; }); }
    B.flush(group, { paint: M.paint(), soft: M.soft(), gloss: M.gloss(), glow: M.glow() });
    S.flush(group); F.flush(group);
  },
};
