// 「生きた根の橋」の見た目。苔の植え場、根の帯、竹の足場、濁流、滝の裏、二段の橋と雨上がりの谷
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const lerp = (a, b, t) => a + (b - a) * t;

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
const at = (g, c, p, r, s) => tint(g, c).applyMatrix4(place(p, r, s));
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = cast; return o; };
const joined = (list, m, cast = true) => mesh(mergeGeometries(list), m, cast);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const UP = new THREE.Vector3(0, 1, 0);
const bar = (a, b, r0, c, k = 5, r1 = r0) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length(), g = tint(new THREE.CylinderGeometry(r1, r0, n, k, 1, true), c);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
};
// 曲がった根。点の列を太さを変えながらつなぐ
const vine = (pts, r0, r1, c, k = 5, seg = 3) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = (pts.length - 1) * seg, P = curve.getSpacedPoints(n);
  return P.slice(1).map((p, i) => bar(P[i].toArray(), p.toArray(), lerp(r0, r1, i / n), c, k, lerp(r0, r1, (i + 1) / n)));
};
// 静物は区画ごとに結合して、見えない区画は描かない
const bag = () => {
  const cells = {};
  return {
    add(kind, ...gs) { for (const g of gs.flat()) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = kind + '|' + Math.round(c.x / 24) + ',' + Math.round(c.z / 24); (cells[k] ||= []).push(g); } },
    flush(group, mats) { for (const [k, l] of Object.entries(cells)) { const kind = k.split('|')[0], o = joined(l, mats[kind]); if (kind === 'glow' || kind === 'far') o.castShadow = false; group.add(o); } },
  };
};

// ───── 材質と絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const std = (o) => new THREE.MeshStandardMaterial(o);
const wrap = (s, x, y, f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) f(x + dx, y + dy); };
const speckle = (g, s, r, base, dots, n, w = 4) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.12 + r() * 0.45; const q = 1 + r() * w; g.fillRect(r() * s, r() * s, q, q); }
  g.globalAlpha = 1;
};
const leafShape = (g, x, y, len, wid, a, fill, vein) => {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = fill; g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(0, -wid, len / 2, 0); g.quadraticCurveTo(0, wid, -len / 2, 0); g.fill();
  if (vein) { g.strokeStyle = vein; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke(); } g.restore();
};
const rootStroke = (g, s, r, x, y, a, len, w, c) => {
  const pts = [[x, y]]; for (let i = 1; i <= 6; i++) pts.push([x + Math.cos(a) * len * i / 6 + (r() - 0.5) * 18, y + Math.sin(a) * len * i / 6 + (r() - 0.5) * 18]);
  wrap(s, 0, 0, (ox, oy) => {
    for (const [col2, lw, off] of [['rgba(30,14,8,.55)', w * 1.3, 2.5], [c, w, 0], ['rgba(255,220,180,.28)', w * 0.3, -w * 0.22]]) {
      g.strokeStyle = col2; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0][0] + ox, pts[0][1] + oy + off);
      for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0] + ox, pts[i][1] + oy + off, (pts[i][0] + pts[i + 1][0]) / 2 + ox, (pts[i][1] + pts[i + 1][1]) / 2 + oy + off);
      g.stroke();
    }
  });
};
const T = {
  lawn(g, s, r) { // 苔むした森の土。踏み固めた明るい筋と落ち葉
    speckle(g, s, r, '#6c7d34', ['#3f5a20', '#a0b04a', '#8a6a34', '#c4cc60'], 7000, 6);
    for (let i = 0; i < 240; i++) { const x = r() * s, y = r() * s, R = 5 + r() * 18; wrap(s, x, y, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, ['rgba(170,200,60,.6)', 'rgba(60,100,30,.55)', 'rgba(150,120,60,.45)'][i % 3]); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(a - R, b - R, R * 2, R * 2); }); }
    for (let i = 0; i < 150; i++) { const x = r() * s, y = r() * s, a = r() * TAU; wrap(s, x, y, (p, q) => leafShape(g, p, q, 16 + r() * 14, 6, a, ['#b98a2c', '#9c4a22', '#6f9030', '#d0b050'][i % 4], 'rgba(50,30,10,.5)')); }
  },
  bamboo(g, s, r) { // 割り竹を並べた床。節と縄の縛り目
    g.fillStyle = '#4a3418'; g.fillRect(0, 0, s, s);
    const n = 14, w = s / n;
    for (let i = 0; i < n; i++) {
      const base = ['#c89c50', '#b98c42', '#d8ae60', '#a8823c', '#bfa055'][Math.floor(r() * 5)], q = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      q.addColorStop(0, '#5a3e18'); q.addColorStop(0.35, base); q.addColorStop(0.6, '#e8c87c'); q.addColorStop(1, '#6a4a20'); g.fillStyle = q; g.fillRect(i * w + 1, 0, w - 2, s);
      for (let k = 0; k < 3; k++) { const y = r() * s; g.fillStyle = 'rgba(60,36,10,.75)'; g.fillRect(i * w, y, w, 3); g.fillStyle = 'rgba(255,230,170,.5)'; g.fillRect(i * w, y + 4, w, 2); }
    }
    for (const y of [s * 0.12, s * 0.62]) { g.fillStyle = '#6b4a28'; g.fillRect(0, y, s, 9); for (let x = 0; x < s; x += 12) { g.fillStyle = '#c9a870'; g.fillRect(x, y + 1, 4, 7); } }
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,20,0,.25)' : 'rgba(255,240,200,.2)'; g.fillRect(r() * s, r() * s, 1, 4 + r() * 12); }
  },
  rootDeck(g, s, r) { // 根を編んだ踏み面。すき間に土と石、ところどころ苔
    speckle(g, s, r, '#32291e', ['#1c160e', '#6a5a40', '#4e4a28'], 4000, 8);
    for (let i = 0; i < 46; i++) rootStroke(g, s, r, r() * s, r() * s, (r() - 0.5) * 0.5, s * (0.4 + r() * 0.5), 8 + r() * 17, ['#7a5e46', '#8c7052', '#62493a', '#988060'][i % 4]);
    for (let i = 0; i < 18; i++) rootStroke(g, s, r, r() * s, r() * s, (i % 2 ? 1 : -1) * (0.9 + r() * 0.5), s * 0.35, 5 + r() * 8, ['#6c523c', '#a48a68'][i % 2]);
    for (let i = 0; i < 170; i++) { const x = r() * s, y = r() * s, R = 4 + r() * 18; wrap(s, x, y, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, 'rgba(116,160,48,.88)'); q.addColorStop(1, 'rgba(90,120,30,0)'); g.fillStyle = q; g.fillRect(a - R, b - R, R * 2, R * 2); }); }
  },
  livingDeck(g, s, r) { // 橋の踏み面。太い根がうねって並び、すき間から下の霧の光がのぞく
    g.clearRect(0, 0, s, s); g.lineCap = 'round'; g.save(); g.translate(s, 0); g.rotate(Math.PI / 2);
    const root = (y, w, amp, n, ph, c) => {
      for (const [k, col, dy] of [[1, '#22170f', 0.08], [0.72, c, 0], [0.22, 'rgba(226,204,168,.5)', -0.18]]) {
        g.strokeStyle = col; g.lineWidth = w * k;
        for (const off of [-s, 0, s]) { g.beginPath(); for (let x = -16; x <= s + 16; x += 8) { const yy = y + off + Math.sin(x / s * TAU * n + ph) * amp + dy * w; if (x < 0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke(); }
      }
    };
    for (let i = 0; i < 7; i++) root((i + 0.5) * s / 7, 44 + r() * 20, 7 + r() * 12, 1 + (i % 2), r() * TAU, ['#5c4330', '#6e543c', '#4c382a'][i % 3]);
    // 根から根へ渡る細い根
    for (let i = 0; i < 9; i++) root(r() * s, 9 + r() * 10, 30 + r() * 50, 1 + (i % 3), r() * TAU, ['#806248', '#93765a'][i % 2]);
    for (let i = 0; i < 120; i++) { const x = r() * s, y = r() * s, R = 5 + r() * r() * 34; wrap(s, x, y, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, ['rgba(116,160,48,.95)', 'rgba(74,116,34,.9)'][i % 2]); q.addColorStop(0.6, 'rgba(92,134,38,.7)'); q.addColorStop(1, 'rgba(90,120,30,0)'); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = q; g.fillRect(a - R, b - R, R * 2, R * 2); g.restore(); }); }
    g.restore();
  },
  rock(g, s, r) { // 濡れた砂岩。横の層と割れ目、苔
    speckle(g, s, r, '#726658', ['#4a4038', '#a09484', '#8a7058', '#5a5a50'], 8000, 7);
    for (let i = 0; i < 26; i++) { const y = r() * s; g.strokeStyle = i % 3 ? 'rgba(40,30,22,.45)' : 'rgba(220,205,180,.35)'; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += s / 8) g.lineTo(x, x === s ? y : y + (r() - 0.5) * 18); g.stroke(); }
    for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, R = 8 + r() * 26; wrap(s, x, y, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, 'rgba(110,150,40,.7)'); q.addColorStop(1, 'rgba(80,110,30,0)'); g.fillStyle = q; g.fillRect(a - R, b - R, R * 2, R * 2); }); }
  },
  earth(g, s, r) { // 崖と地面。縞を作らないまだら
    speckle(g, s, r, '#b4ac9c', ['#7a7264', '#e0d8c4', '#988c74', '#6a7248'], 9000, 8);
    for (let i = 0; i < 130; i++) { const x = r() * s, y = r() * s, R = 8 + r() * 34; wrap(s, x, y, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, ['rgba(236,224,200,.5)', 'rgba(90,80,64,.5)', 'rgba(110,146,44,.6)'][i % 3]); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(a - R, b - R, R * 2, R * 2); }); }
  },
  water(g, s, r) { // 増水した濁り川。白い泡の筋が流れの向きに伸びる
    speckle(g, s, r, '#8c7a58', ['#5a5038', '#a89878', '#4e6450'], 2500, 10);
    for (let i = 0; i < 80; i++) { const x = r() * s, y = r() * s, R = 14 + r() * 46; wrap(s, x, y, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, ['rgba(186,170,130,.55)', 'rgba(36,52,40,.65)'][i % 2]); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(a - R, b - R, R * 2, R * 2); }); }
    g.lineCap = 'round';
    for (let i = 0; i < 240; i++) { const x = r() * s, y = r() * s, l = 16 + r() * 80, k = (r() - 0.5) * 26; g.strokeStyle = `rgba(250,246,230,${0.12 + r() * r() * 0.7})`; g.lineWidth = 1 + r() * r() * 7; wrap(s, x, y, (a, b) => { g.beginPath(); g.moveTo(a, b); g.bezierCurveTo(a + l * 0.3, b + k, a + l * 0.7, b - k, a + l, b); g.stroke(); }); }
  },
  fall(g, s, r) {
    g.clearRect(0, 0, s, s); g.fillStyle = 'rgba(220,242,255,.2)'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) { const x = r() * s, y = r() * s, l = 40 + r() * 180; g.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.6})`; g.lineWidth = 1 + r() * 5; wrap(s, x, y, (a, b) => { g.beginPath(); g.moveTo(a, b); g.lineTo(a + (r() - 0.5) * 4, b + l); g.stroke(); }); }
  },
  leaves(g, s, r) { // ひとかたまりの葉。周りは透ける
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s * 0.36, v = 150 + r() * 105; leafShape(g, s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, s * 0.2, s * 0.075, a + (r() - 0.5), `rgb(${v},${v},${v})`, 'rgba(60,60,60,.45)'); }
  },
};
const pic = (name) => once('pic_' + name, () => canvasTex(512, (g, s) => T[name](g, s, rng(name.length * 131 + 7))));
const M = {
  paint: () => once('paint', () => std({ vertexColors: true, roughness: 0.85 })),
  soft: () => once('soft', () => std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })),
  bark: () => once('bark', () => std({ vertexColors: true, map: pic('rootDeck'), color: '#fff4e4', roughness: 0.55 })),
  stone: () => once('stone', () => std({ vertexColors: true, map: pic('rock'), color: '#e8e4dc', roughness: 0.7 })),
  glow: () => once('glow', () => { const m = std({ vertexColors: true, color: '#201008', emissive: lin('#ffffff'), emissiveIntensity: 1.6 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor;'); }; return m; }),
};
const floorMat = (name, o) => once('floor_' + name, () => std({ vertexColors: true, map: pic(name), bumpMap: pic(name), bumpScale: 2.5, roughness: 0.78, ...o }));

const ROOTS = ['#b7a086', '#cbb498', '#94806a', '#bda88a'];
const MOSS = ['#7fae2e', '#5f8c24', '#a8c844', '#4a7422'];
// 雨の強さと時の段。mood が書き、水や雨が読む
const sky = { rain: 0, phase: 0, gold: 0, cave: 0, eye: new THREE.Vector3(1, 0.98, 1).normalize() };

// ───── 管。点の列を毎回書き直せるので、しなる橋にも付いていく
const tube = (n, rad, c, k = 6) => {
  const P = new Float32Array(n * (k + 1) * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), U = new Float32Array(n * (k + 1) * 2), I = [];
  col.set(c);
  for (let i = 0; i < n; i++) for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j, t = 0.85 + 0.3 * Math.abs(Math.sin(i * 2.3 + j)); C.set([col.r * t, col.g * t, col.b * t], q * 3); U.set([i * 0.14, j / k * 0.5], q * 2); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  for (const [key, arr, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(key, new THREE.BufferAttribute(arr, size));
  g.setIndex(I);
  const t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), ref = new THREE.Vector3(0.31, 1, 0.17).normalize();
  return {
    geo: g, per: k * 6,
    set(pts) {
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
        t.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); a.crossVectors(t, Math.abs(t.y) > 0.9 ? b.set(1, 0, 0) : ref).normalize(); b.crossVectors(t, a);
        const r = typeof rad === 'function' ? rad(i / (n - 1)) : rad;
        for (let j = 0; j <= k; j++) {
          const th = j / k * TAU, cx = a.x * Math.cos(th) + b.x * Math.sin(th), cy = a.y * Math.cos(th) + b.y * Math.sin(th), cz = a.z * Math.cos(th) + b.z * Math.sin(th), m = (i * (k + 1) + j) * 3;
          P[m] = p[0] + cx * r; P[m + 1] = p[1] + cy * r; P[m + 2] = p[2] + cz * r; N[m] = cx; N[m + 1] = cy; N[m + 2] = cz;
        }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    },
  };
};

// ───── 根の橋
const bridge = (s, kit) => {
  const g = new THREE.Group(), live = !!s.V, nu = live ? s.nu : s.nu * 3, nv = s.nv, r = rng(70 + s.grow * 13 + s.nu), id = s.grow || 0;
  const base = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) base.push(live ? s.pts[j * (nu + 1) + i] : s.at(i / nu, j / nv));
  const at2 = (i, v) => { const q = clamp(v, 0, 1) * nv, j = Math.min(nv - 1, Math.floor(q)), f = q - j, a = base[j * (nu + 1) + i], b = base[(j + 1) * (nu + 1) + i]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
  // 画面の奥の側(x+z の小さい側)に手すりを編む。手前は玉が隠れるので低いまま
  const mid = Math.floor(nu / 2), far = at2(mid, 0)[0] + at2(mid, 0)[2] < at2(mid, 1)[0] + at2(mid, 1)[2] ? 0 : 1, out = far ? 1 : -1;
  const len = Math.hypot(at2(nu, 0.5)[0] - at2(0, 0.5)[0], at2(nu, 0.5)[2] - at2(0, 0.5)[2]);
  // 踏み面
  const P = new Float32Array((nu + 1) * (nv + 1) * 3), C = new Float32Array(P.length).fill(1), U = new Float32Array((nu + 1) * (nv + 1) * 2), I = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) U.set([(j / nv - 0.5) * 0.65, i / nu * len / 4], (j * (nu + 1) + i) * 2);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const deck = new THREE.BufferGeometry();
  deck.setAttribute('position', new THREE.BufferAttribute(P, 3)); deck.setAttribute('color', new THREE.BufferAttribute(C, 3)); deck.setAttribute('uv', new THREE.BufferAttribute(U, 2)); deck.setIndex(I);
  const dm = mesh(deck, floorMat('livingDeck', { side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.6 })); g.add(dm);
  // 縦の根。太さと曲がりを変えて束ねる
  const strands = [], add = (rad, c, fn, k) => { const t = tube(nu + 1, rad, c, k), m = mesh(t.geo, M.bark()); m.frustumCulled = false; g.add(m); strands.push({ t, m, fn, order: strands.length }); };
  for (const [v, rr, dy] of [[0, 0.17, 0.02], [1, 0.17, 0.02], [0.015, 0.11, -0.24], [0.985, 0.11, -0.24], [0.24, 0.05, -0.02], [0.5, 0.075, -0.045], [0.74, 0.045, -0.025]]) {
    const ph = r() * TAU, amp = v === 0 || v === 1 ? 0.05 : 0.09;
    const near = Math.abs(v - (1 - far)) < 0.02; // 手前の縁は細く低く(玉を隠さない)
    add((u) => (near ? 0.65 : 1) * rr * (1 + 0.35 * Math.sin(u * 19 + ph) * 0.5 + 0.8 * Math.pow(Math.abs(u - 0.5) * 2, 4)), ROOTS[strands.length % 4], (i, u) => {
      const w = Math.sin(u * len * 2.1 + ph) * amp, p = at2(i, v + w * 0.4), q = at2(i, v < 0.5 ? 0 : 1), m = at2(i, 0.5), e = v === 0 || v === 1 ? 0.12 : 0;
      const l = Math.hypot(q[0] - m[0], q[2] - m[2]) || 1;
      return [p[0] + (q[0] - m[0]) / l * e * (v === 0 || v === 1 ? 1 : 0), p[1] + dy - (near ? 0.1 : 0) + Math.cos(u * len * 3 + ph) * 0.02 + (e ? 0.05 : 0), p[2] + (q[2] - m[2]) / l * e];
    });
  }
  const edge = (i, e, y) => { const q = at2(i, far), m = at2(i, 0.5), l = Math.hypot(q[0] - m[0], q[2] - m[2]) || 1; return [q[0] + (q[0] - m[0]) / l * e, q[1] + y, q[2] + (q[2] - m[2]) / l * e]; };
  for (const [h, rr] of [[1.05, 0.085], [0.62, 0.05]]) add(rr, ROOTS[(strands.length + 1) % 4], (i, u) => edge(i, 0.28 + h * 0.18 + Math.sin(u * len * 1.3 + h * 5) * 0.07, h * Math.min(1, Math.sin(Math.PI * u) * 2.2) + Math.sin(u * len * 2.4 + h) * 0.06), 5);
  // 若い根が、踏み面と手すりの間を思い思いに巻きながら登る
  for (const [f, ph, rr] of [[1.9, 0, 0.05], [1.35, 2.1, 0.036], [2.7, 4.0, 0.026]]) add(rr, ROOTS[(rr * 100 | 0) % 4], (i, u) => {
    const k = 0.5 - 0.5 * Math.cos(u * len * f + ph + Math.sin(u * len * 0.7 + ph) * 1.4), up = Math.min(1, Math.sin(Math.PI * u) * 2.2);
    return edge(i, 0.16 + k * 0.26 + Math.sin(u * len * f * 1.7 + ph) * 0.09, k * up * 1.02 - 0.05);
  }, 5);
  // 両岸から来た太い根が、縁でねじれ合う
  for (const v of [0, 1]) for (const ph of [0, Math.PI]) {
    const near = v !== far, amp = near ? 0.08 : 0.2;
    add((u) => (near ? 0.085 : 0.17) * (1 + 1.6 * Math.pow(Math.abs(u - 0.5) * 2, 3)), ROOTS[(v * 2 + (ph ? 1 : 0)) % 4], (i, u) => {
      const a = u * len * 1.5 + ph, q = at2(i, v), m = at2(i, 0.5), l = Math.hypot(q[0] - m[0], q[2] - m[2]) || 1, o = 0.1 + Math.cos(a) * amp;
      return [q[0] + (q[0] - m[0]) / l * o, q[1] - (near ? 0.2 : 0.08) + Math.sin(a) * amp * (near ? 0.6 : 1), q[2] + (q[2] - m[2]) / l * o];
    }, 6);
  }
  // 苔と葉と、下へ垂れる細い根
  const tufts = [], hang = [];
  for (let i = 0; i < len * 11; i++) tufts.push({ u: r(), side: r() < 0.5 ? 0 : 1, e: 0.02 + r() * 0.24, y: -0.14 + r() * 0.17, s: 0.05 + r() * r() * 0.15, c: MOSS[i % 4], flat: 0.55 });
  // 手すりの根から出た若葉
  for (let i = 0; i < len * 5; i++) { const u = r(), h = i % 2 ? 1.05 : 0.62; tufts.push({ u, side: far, rail: h, s: 0.04 + r() * 0.04, c: ['#6c9c2c', '#4f8426', '#88b038'][i % 3], flat: 0.3 }); }
  for (let i = 0; i < len * 2; i++) hang.push({ u: r(), v: r() < 0.5 ? r() * 0.15 : 0.85 + r() * 0.15, l: 0.5 + r() * r() * 2.6 });
  const moss = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std({ roughness: 1 }), tufts.length); moss.frustumCulled = false; moss.castShadow = moss.receiveShadow = true; g.add(moss);
  const hg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.006, 1, 4), std({ color: '#8a7658', roughness: 0.9 }), hang.length); hg.frustumCulled = false; g.add(hg);
  tufts.sort((a, b) => a.u - b.u); hang.sort((a, b) => a.u - b.u);
  tufts.forEach((t, n) => moss.setColorAt(n, col.set(t.c)));
  const write = () => {
    for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, n++) { const p = base[n]; P[n * 3] = p[0]; P[n * 3 + 1] = p[1] - 0.012; P[n * 3 + 2] = p[2]; }
    deck.attributes.position.needsUpdate = true; deck.computeVertexNormals();
    for (const q of strands) q.t.set(Array.from({ length: nu + 1 }, (_, i) => q.fn(i, i / nu)));
    tufts.forEach((t, n) => {
      if (t.rail) { const i = Math.round(t.u * nu), u = i / nu, q = edge(i, 0.28 + t.rail * 0.18 + Math.sin(u * len * 1.3 + t.rail * 5) * 0.07, t.rail * Math.min(1, Math.sin(Math.PI * u) * 2.2) + Math.sin(u * len * 2.4 + t.rail) * 0.06); moss.setMatrixAt(n, place([q[0] + Math.sin(n) * 0.07, q[1] + 0.05, q[2] + Math.cos(n) * 0.07], [0.5 * Math.sin(n), n * 2.4, 0.6 * Math.cos(n)], [t.s * 2.6, t.s * t.flat * 2, t.s * 1.1])); return; }
      const i = Math.round(t.u * nu), a = at2(i, t.side), m = at2(i, 0.5), l = Math.hypot(a[0] - m[0], a[2] - m[2]) || 1; moss.setMatrixAt(n, place([a[0] + (a[0] - m[0]) / l * t.e, a[1] + t.y, a[2] + (a[2] - m[2]) / l * t.e], [n, n * 2, 0], [t.s * 1.6, t.s * 1.4 * t.flat, t.s * 1.6])); });
    hang.forEach((h, n) => { const a = at2(Math.round(h.u * nu), h.v); hg.setMatrixAt(n, place([a[0], a[1] - 0.15 - h.l / 2, a[2]], [Math.sin(n) * 0.12, 0, Math.cos(n * 3) * 0.12], [1, h.l, 1])); });
    moss.instanceMatrix.needsUpdate = hg.instanceMatrix.needsUpdate = true;
  };
  write();
  const mid0 = at2(0, 0.5);
  let k = id ? 0 : 1, started = !id, shown = -1;
  kit.anim.push((t, w) => {
    if (live) { if (s.awake || t < 1) write(); }
    if (!started && Math.hypot(w.ball.x - mid0[0], w.ball.z - mid0[2]) < 7 + (id === 2 ? 2 : 0)) started = true;
    if (started) k = Math.min(1, k + 0.011);
    // 玉が先回りしても、足元の根は必ず先に生えている
    const end = at2(nu, 0.5), dx = end[0] - mid0[0], dz = end[2] - mid0[2], L = dx * dx + dz * dz, u = ((w.ball.x - mid0[0]) * dx + (w.ball.z - mid0[2]) * dz) / L;
    if (u > 0.05 && u < 1.35 && Math.abs((w.ball.x - mid0[0]) * dz - (w.ball.z - mid0[2]) * dx) / Math.sqrt(L) < 2.2 && Math.abs(w.ball.y - mid0[1]) < 2) k = Math.max(k, Math.min(1, u + 0.35));
    if (Math.abs(k - shown) < 1e-4) return;
    shown = k;
    // まず一本の根が伸び、あとから束と編み目が追いかける
    for (const q of strands) { const lead = q.order === 5 ? 1.6 : 1.25 - q.order * 0.015, a = clamp(Math.max(q.order === 5 ? 0.14 : 0, k * lead), 0, 1); q.t.geo.setDrawRange(0, Math.floor(a * nu) * q.t.per); }
    const a = clamp(k * 1.45, 0, 1);
    deck.setDrawRange(0, Math.floor(a * nu) * nv * 6);
    moss.count = tufts.filter((x) => x.u < k).length; hg.count = hang.filter((x) => x.u < k).length;
  });
  return g;
};

// ───── 土地の高さ。道の下は台地、ほかは増水する谷
// 雨で増える前の川面の高さ
const RIVER = -15.5;
// 始まりとゴールの台。縁を石積みと根としだで包む
const SHELF = [[0, 6, 34, 42, 0], [18, 23, -19, -14, 4]];
const PADS = [
  [-1, 7, 33, 43, 0], [2, 11, 17, 24, 0.6], [16, 22, 15, 23, 0.6], [17, 21, -11, -2, 0.6], [17, 22, -14, -11, 0],
  [1, 4, -14, -12, -0.4], [0, 5, -19, -15, 4], [18, 23, -19, -14, 4],
];
const noise = (x, z) => Math.sin(x * 0.37 + z * 0.21) * 0.5 + Math.sin(x * 0.13 - z * 0.47 + 2) * 0.35 + Math.sin(x * 0.91 + z * 0.77) * 0.18;
const groundH = (x, z) => {
  let h = -17 + noise(x, z) * 1.8;
  // 西と、ずっと奥は山。二段の橋の向こうは谷を開けておく
  h = Math.max(h, Math.min(7, (-4 - x) * 0.9 - 5 + noise(z, x) * 2), Math.min(3, (-40 - z) * 0.5 - 6 + noise(x * 0.6, z) * 3));
  for (const [x0, x1, z0, z1, y] of PADS) {
    const d = Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1));
    h = Math.max(h, y - 0.5 - d * d * 2.4 - d * 1.4 + (d > 0.2 ? noise(x * 3, z * 3) * 0.9 : 0));
  }
  const hump = (d) => Math.max(0, 1 - d / 7);
  // 台の背の斜面は台と同じ高さから続けて立ち上げる
  if (x < -0.35 && z > 29 && z < 47) h = Math.max(h, -0.7 + Math.min(2.6, (-x - 0.35) * 0.75) - Math.max(0, Math.abs(z - 38) - 5) * 1.5 - Math.max(0, -x - 6) * 1.6 + noise(x * 2, z * 2) * 0.35);
  if (z < -19.35 && x > 15 && x < 30) h = Math.max(h, 3.4 + Math.min(2.4, (-19.35 - z) * 0.7) * hump(Math.abs(x - 21)) - Math.max(0, Math.abs(x - 21.5) - 3.5) * 1.8 - Math.max(0, -z - 25) * 1.5 + noise(x * 2, z * 2) * 0.35);
  if (x > 23.35 && z < -13 && z > -23) h = Math.max(h, 3.3 - (x - 23.35) * 0.3 - Math.max(0, z + 14.5) * 2 - Math.max(0, x - 27) * 2);
  return h;
};
const land = () => {
  const X0 = -28, X1 = 46, Z0 = -46, Z1 = 56, S = 1.05, nx = Math.round((X1 - X0) / S), nz = Math.round((Z1 - Z0) / S);
  const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2), P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(), U = g.attributes.uv, r = rng(5);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, groundH(x, z)); U.setXY(i, (x + groundH(x, z) * 0.6) / 6, (z - groundH(x, z) * 0.9) / 6); }
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), x = P.getX(i), z = P.getZ(i), steep = 1 - N.getY(i);
    c.set(y < -13.5 ? '#8a7a62' : steep > 0.3 ? (noise(x * 2, z) > 0.25 ? '#8aa050' : noise(z * 3, x) > 0 ? '#e0b494' : '#b4a498') : ['#6a9a3a', '#8cb83c', '#4a8448', '#b8cc50'][Math.floor(clamp(noise(x * 0.8, z * 0.8) * 2 + 1.7 + r() * 0.8, 0, 3))]);
    c.toArray(C, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const q = g.toNonIndexed(), Q = q.attributes.position, V = q.attributes.uv, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < Q.count; i += 3) {
    a.fromBufferAttribute(Q, i); b.fromBufferAttribute(Q, i + 1).sub(a); d.fromBufferAttribute(Q, i + 2).sub(a); b.cross(d);
    const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z);
    for (let k = i; k < i + 3; k++) { const x = Q.getX(k) / 6, y = Q.getY(k) / 6, z = Q.getZ(k) / 6; if (ay >= ax && ay >= az) V.setXY(k, x, z); else if (ax > az) V.setXY(k, z, y); else V.setXY(k, x, y); }
  }
  const o = mesh(q, std({ vertexColors: true, map: pic('earth'), bumpMap: pic('earth'), bumpScale: 3, color: '#ffffff', emissive: '#14100a', roughness: 0.9 })); o.castShadow = false; return o;
};

// ───── 人。腰布と肩布、背をおおう編み笠
const person = (c1, c2, knup, s = 1) => {
  const g = [];
  g.push(at(pole(0.06, 0.07, 0.34, 6), '#8a5a3c', [-0.1, 0.17, 0]), at(pole(0.06, 0.07, 0.34, 6), '#8a5a3c', [0.1, 0.17, 0]));
  g.push(at(pole(0.16, 0.25, 0.42, 9), c1, [0, 0.52, 0]), at(pole(0.14, 0.18, 0.34, 9), c2, [0, 0.86, 0]));
  g.push(at(ball(0.15, 10, 8), '#b57a52', [0, 1.19, 0.03]), at(ball(0.162, 10, 8), '#1c1210', [0, 1.23, -0.015]));
  for (const d of [-1, 1]) g.push(bar([d * 0.16, 0.98, 0], [d * 0.24, 0.72, 0.22], 0.048, c2), at(ball(0.05), '#b57a52', [d * 0.24, 0.72, 0.22]));
  if (knup) {
    g.push(at(ball(0.4, 14, 10), '#c49a52', [0, 1.1, -0.23], [0.5, 0, 0], [0.82, 1.35, 0.42]));
    for (let k = -2; k <= 2; k++) g.push(at(new THREE.TorusGeometry(0.31 - Math.abs(k) * 0.035, 0.014, 4, 16), '#8a6428', [0, 1.1 + k * 0.17 - 0.0, -0.23 - k * 0.09], [Math.PI / 2 + 0.5, 0, 0], [1, 0.5, 1]));
  }
  const m = joined(g, M.paint()); m.scale.setScalar(s); return m;
};

// yaw を渡すと、壁に沿った角ばった平石になる
const rock = (x, y, z, sx, sy, sz, seed, c = '#cfc6b8', yaw) => {
  const ico = new THREE.IcosahedronGeometry(1, Math.max(sx, sy, sz) > 1.7 ? 2 : Math.max(sx, sy, sz) > 0.45 ? 1 : 0); ico.deleteAttribute('normal');
  const g = mergeVertices(ico), P = g.attributes.position, r = rng(seed), k = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), d = P.getZ(i), n = 1 + 0.22 * Math.sin(a * 3.1 + k[0]) * Math.sin(b * 2.7 + k[1]) + 0.14 * Math.sin(d * 5.3 + k[2] + a * 2); const q = (v) => (yaw === undefined ? v : Math.sign(v) * Math.abs(v) ** 0.55 * 0.82); P.setXYZ(i, q(a) * n, q(b) * n, q(d) * n); }
  g.computeVertexNormals();
  return at(g, c, [x, y, z], [0, yaw === undefined ? r() * 6 : yaw + (r() - 0.5) * 0.3, 0], [sx, sy, sz]);
};

export default {
  ground: -10, dust: [0.05, 0.28, '#eef8d8'], floor: { main: ['#ffffff', '#f0ecdc'], lawn: ['#ffffff', '#eef4d8'], straw: ['#ffffff', '#efe2c4'] },
  skirt: 0.55, thick: 0.3, trim: null,
  mat(name) {
    if (name === 'lawn') return floorMat('lawn');
    if (name === 'straw') return floorMat('bamboo', { roughness: 0.55 });
    if (name === 'root') return floorMat('rootDeck');
    return floorMat('rock', { roughness: 0.42 });
  },
  side(name) { return once('side_' + name, () => std({ map: pic(name === 'straw' ? 'bamboo' : 'rock'), color: name === 'straw' ? '#d0b070' : '#d8c4a8', roughness: 0.85, side: THREE.DoubleSide })); },
  sheet(s, kit) { return s.skin === 'root' ? bridge(s, kit) : null; },
  rails(rails) {
    const g = new THREE.Group(), B = bag(), r = rng(12);
    for (const q of rails) {
      const u = new THREE.Vector3(...q.u), c = new THREE.Vector3(...q.c), L = q.e[0] - 0.05, hh = q.e[1], a = c.clone().addScaledVector(u, -L), b = c.clone().addScaledVector(u, L), n = Math.max(1, Math.round(L * 2 / 1.3));
      const shelf = SHELF.find(([x0, x1, z0, z1, y]) => Math.abs(c.y - hh - y) < 0.8 && c.x > x0 - 0.5 && c.x < x1 + 0.5 && c.z > z0 - 0.5 && c.z < z1 + 0.5);
      // 竹は奥の一辺だけに残し、ほかは苔むした低い石組み
      if (shelf && !(shelf[4] ? c.z < shelf[2] + 0.5 : c.x < shelf[0] + 0.5)) {
        const m = Math.ceil(L * 2 / 0.42);
        for (let i = 0; i <= m; i++) {
          const p = a.clone().lerp(b, i / m), y0 = p.y - hh, gap = r() < 0.22, sy = hh * (0.3 + r() * 0.4), w = 0.17 + r() * 0.14;
          if (!gap) B.add('stone', rock(p.x + (r() - 0.5) * 0.22, y0 + sy * 0.55, p.z + (r() - 0.5) * 0.22, w, sy, w, 900 + i + c.x * 13 | 0, ['#e4e0c8', '#c8c6b0', '#d8d8b8'][i % 3]));
          if (gap || i % 3 === 0) B.add('paint', at(ball(0.2 + r() * 0.14, 6, 4), MOSS[i % 2 ? 3 : 1], [p.x, y0 + (gap ? 0.02 : sy * 1.3), p.z], [0, r() * 6, 0], [1.3, 0.4, 1.1]));
          if (gap) for (let k = 0; k < 7; k++) { const an = k * 0.9 + r(), lf = new THREE.PlaneGeometry(0.62, 0.11, 2, 1).rotateX(-Math.PI / 2).translate(0.31, 0, 0), P = lf.attributes.position; for (let v = 0; v < P.count; v++) { const u = P.getX(v) / 0.62; P.setZ(v, P.getZ(v) * (1.05 - u)); P.setY(v, Math.sin(u * 2.6) * 0.26); } lf.computeVertexNormals(); B.add('soft', at(lf, ['#5e962e', '#3f7a2c', '#6e9e30'][k % 3], [p.x, y0, p.z], [0, an, 0])); }
        }
        continue;
      }
      if (hh > 1.5) { // 上昇風の柱の囲いは、垂れた根のすだれ
        for (let i = 0; i <= n * 3; i++) { const p = a.clone().lerp(b, i / (n * 3)); B.add('bark', vine([[p.x, p.y + hh, p.z], [p.x + (r() - 0.5) * 0.3, p.y, p.z + (r() - 0.5) * 0.3], [p.x, p.y - hh - r(), p.z]], 0.06, 0.025, ROOTS[i % 4], 4, 3)); }
        continue;
      }
      const top = (p, y) => [p.x, p.y + y, p.z];
      B.add('paint', bar(top(a, hh - 0.08), top(b, hh - 0.08), 0.065, '#c8a050', 7), bar(top(a, 0), top(b, 0), 0.04, '#a8823c', 6));
      for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); B.add('paint', bar(top(p, -hh - 0.3), top(p, hh + 0.04), 0.06, '#b8903e', 6), at(pole(0.078, 0.078, 0.07, 7), '#6a4a28', top(p, hh - 0.1))); }
    }
    B.flush(g, { paint: M.paint(), soft: M.soft(), bark: M.bark(), stone: M.stone() });
    return g;
  },
  mover(m, kit) {
    if (m.type === 'slider') { // 編みかけの根の束
      const g = new THREE.Group(), l = [];
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, y = 0.42 + Math.sin(a) * 0.22, z = Math.cos(a) * 0.22; l.push(...vine([[-0.55, y + 0.1 * Math.sin(i), z], [0, y, z * 0.8], [0.55, y - 0.08 * Math.cos(i), z * 1.2]], 0.085, 0.06, ROOTS[i % 4], 5, 3)); }
      for (const x of [-0.25, 0.25]) l.push(at(new THREE.TorusGeometry(0.3, 0.045, 6, 16), '#e8cc90', [x, 0.42, 0], [0, Math.PI / 2, 0]));
      g.add(joined(l, M.bark())); kit.anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
    }
    if (m.type === 'seesaw') {
      const g = new THREE.Group(), o = new THREE.Group(), l = [];
      for (let i = 0; i < 7; i++) { const z = -m.hw + 0.15 + i * (m.hw * 2 - 0.3) / 6; l.push(bar([-m.len, -0.13, z], [m.len, -0.13, z], 0.135, i % 2 ? '#d0a855' : '#b89040', 8)); for (let x = -m.len + 0.6; x < m.len; x += 1.2) l.push(at(new THREE.TorusGeometry(0.137, 0.022, 4, 10), '#6a4a20', [x + (i % 3) * 0.1, -0.13, z], [0, Math.PI / 2, 0])); }
      for (const x of [-m.len + 0.2, 0, m.len - 0.2]) l.push(bar([x, -0.28, -m.hw - 0.1], [x, -0.28, m.hw + 0.1], 0.07, '#7a5428', 6));
      o.add(joined(l, M.paint())); g.add(o);
      const s = []; for (const d of [-1, 1]) s.push(bar([0, -0.3, d * (m.hw + 0.05)], [-0.5, -16, d * (m.hw + 0.3)], 0.12, '#8a6428'), bar([0, -0.3, d * (m.hw + 0.05)], [0.5, -16, d * (m.hw + 0.3)], 0.12, '#8a6428'));
      s.push(bar([0, -0.33, -m.hw - 0.3], [0, -0.33, m.hw + 0.3], 0.11, '#c8a050'));
      g.add(joined(s, M.paint())); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; }); return g;
    }
    if (m.type === 'disc') { // 根を丸く編んだ輪
      const g = new THREE.Group(), o = new THREE.Group(), l = [];
      const d = mesh(new THREE.CylinderGeometry(m.r, m.r * 0.86, 0.34, 56), once('disc', () => std({ map: pic('rootDeck'), bumpMap: pic('rootDeck'), bumpScale: 2.5, color: '#ffe0c8', roughness: 0.75 }))); d.position.y = -0.18; o.add(d);
      for (const [q, th] of [[0.99, 0.15], [0.7, 0.06], [0.4, 0.05]]) for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, rr = m.r * q + Math.sin(a * 9 + k * 3) * 0.07; pts.push([Math.cos(a) * rr, (q > 0.9 ? 0.02 : -0.03) + Math.cos(a * 9 + k * 3) * 0.02, Math.sin(a) * rr]); } l.push(...vine(pts, th * (k ? 0.7 : 1), th * (k ? 0.7 : 1), ROOTS[(k + (q > 0.5 ? 1 : 2)) % 4], 5, 2)); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, p = (rr, da) => [Math.cos(a + da) * rr, -0.02, Math.sin(a + da) * rr]; l.push(...vine([p(0.2, 0), p(m.r * 0.5, 0.45), p(m.r * 0.98, 0.7)], 0.07, 0.045, ROOTS[i % 4], 5, 4)); }
      o.add(joined(l, M.bark()));
      g.add(o, joined([bar([0, -0.3, 0], [0, -16, 0], 0.6, '#b07a58', 9, 0.3), ...[0, 1, 2, 3, 4].flatMap((i) => vine([[0, -1.2, 0], [Math.cos(i * 1.3) * 1.6, -3, Math.sin(i * 1.3) * 1.6], [Math.cos(i * 1.3) * 2.6, -16, Math.sin(i * 1.3) * 2.6]], 0.2, 0.1, ROOTS[i % 4]))], M.bark()));
      g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return g;
    }
    return null;
  },
  float(f, kit) { // 滝つぼから吹き上がるしぶき
    const g = new THREE.Group(), n = 260, r = rng(9), P = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [r() * TAU, Math.sqrt(r()), r(), 0.6 + r() * 0.8]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const pts = fx(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.13, color: '#e8fbff', transparent: true, opacity: 0.8, depthWrite: false }))); pts.frustumCulled = false; g.add(pts);
    const cx = f.x + f.w / 2, cz = f.z + f.d / 2, y0 = -9, H = f.y0 - y0;
    kit.anim.push((t) => { seed.forEach(([a, q, ph, v], i) => { const k = (ph + t * 0.32 * v) % 1, rr = q * f.w * 0.48 * (0.7 + 0.5 * k); P[i * 3] = cx + Math.cos(a + t * 1.5 + k * 3) * rr; P[i * 3 + 1] = y0 + H * k; P[i * 3 + 2] = cz + Math.sin(a + t * 1.5 + k * 3) * rr; }); geo.attributes.position.needsUpdate = true; });
    return g;
  },
  check(c, i, kit) { // 通ると苗が伸びて、花が灯る
    const g = new THREE.Group(), x = c.x + 0.35, z = c.z + 0.35;
    const o = new THREE.Group(), l = vine([[0, 0, 0], [0.08, 0.3, -0.05], [-0.04, 0.62, 0.04], [0.03, 0.9, 0]], 0.055, 0.025, '#c89068');
    for (let k = 0; k < 7; k++) { const a = k * 2.4; l.push(at(ball(0.13, 7, 5), MOSS[k % 4], [Math.cos(a) * 0.17, 0.42 + k * 0.08, Math.sin(a) * 0.17], [0.4, -a, 0.3], [1.3, 0.22, 0.7])); }
    o.add(joined(l, M.paint()));
    const bud = mesh(ball(0.11, 10, 8), std({ color: '#402010', emissive: lin('#ffb640'), emissiveIntensity: 0.3 })); bud.position.y = 0.98; o.add(bud);
    o.position.set(x, c.h, z); g.add(o);
    const stones = []; for (let k = 0; k < 6; k++) stones.push(rock(x + Math.cos(k) * 0.22, c.h + 0.04, z + Math.sin(k) * 0.22, 0.1, 0.07, 0.1, k + i * 7)); g.add(joined(stones, M.stone()));
    let v = 0.45;
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; v += ((on ? 1.25 : 0.55) - v) * 0.05; o.scale.setScalar(v); bud.material.emissiveIntensity = on ? 2.6 : 0.25; });
    return g;
  },
  goal(G, kit) { // 次の代の苗を植える輪
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, h = G.h, l = [];
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU + k, rr = 1.3 + Math.sin(a * 6 + k * 2) * 0.09; pts.push([x + Math.cos(a) * rr, h + 0.05 + Math.cos(a * 6 + k * 2) * 0.04, z + Math.sin(a) * rr]); } l.push(...vine(pts, 0.07, 0.07, ROOTS[k], 5, 2)); }
    g.add(joined(l, M.bark()));
    const n = 24, fl = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; fl.push(at(ball(0.07, 7, 5), i % 3 ? '#ffcf5a' : '#ff8ab0', [x + Math.cos(a) * 1.52, h + 0.08, z + Math.sin(a) * 1.52])); }
    g.add(joined(fl, M.glow(), false));
    return g;
  },
  sky(gc, W, H) { const q = gc.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#8fb8d0'); q.addColorStop(1, '#d8e0c8'); gc.fillStyle = q; gc.fillRect(0, 0, W, H); },
  react(e, { burst, world }) {
    const b = world.ball;
    if (e.type === 'gust') burst({ x: b.x, y: b.y, z: b.z }, 40, 3, ['#ffffff', '#cdeef0'], 0.4);
    if (e.type === 'goal') burst({ x: b.x, y: b.y + 2, z: b.z }, 90, 4, ['#ffcf5a', '#ff8ab0', '#a8c844', '#ffffff'], 0.8);
    return false;
  },
  mood: (() => {
    const k = [0, 0, 0, 0], last = new THREE.Vector3(), aim = new THREE.Vector3(), mid = new THREE.Vector3(), end = new THREE.Vector3(), dir = new THREE.Vector3(), inv = new THREE.Quaternion(); let d0 = 0, moved = false, p = 0, wide = 0;
    const c = (...a) => a.map((x) => lin(x));
    // 段: 0 乾いた朝、1 昼、2 雨雲、3 豪雨、4 雨のあと、5 雨上がりの夕方
    const HAZE = c('#e4d8ac', '#b8d0b8', '#8a9aa0', '#647680', '#a8c0c4', '#f0a870'), SUN = c('#ffd898', '#fff4d8', '#c8d4dc', '#94aac8', '#dceefa', '#ff9c38'), FILL = c('#e0d0a8', '#c4d8c8', '#98acc0', '#8098b4', '#b0d4e4', '#b088b8');
    const SKY0 = c('#7fb0d8', '#6ca4d8', '#6a7c8c', '#44546a', '#7aa0c0', '#6a78b8'), SKY1 = c('#f0e4c0', '#e0ecd8', '#aab4b8', '#7c8890', '#d8e4e0', '#ffd090');
    const POW = [4.2, 4.0, 2.1, 1.1, 3.0, 4.6], FIL = [1.25, 1.15, 1.35, 1.5, 1.45, 0.85], ENV = [1.0, 0.95, 0.7, 0.5, 1.0, 0.85], BLOOM = [0.22, 0.2, 0.2, 0.25, 0.32, 0.42], NEAR = [6, 6, 0, -6, 3, 8], FAR = [62, 62, 42, 32, 56, 75];
    const tmp = new THREE.Color(), DARK = lin('#0c2426');
    return (t, w, { sun, fill, haze, bloom, scene, camera, dt, dust }) => {
      const b = w.ball, snap = w.t < 0.3, step = (rate) => (snap ? 1 : 1 - Math.exp(-rate * (dt || 1 / 60)));
      const top = b.y > 3 && b.z < -14, low = b.z < -10.8 && b.z > -15 && b.y < 2.2 && b.x < 18.5, lift = b.x < 5 && b.z < -11.5 && b.y >= 2.2 && !top;
      const inside = b.x > 16 && b.z < -1.8 && b.z > -10.8 && b.y < 2.5;
      const want = [low ? 1 : 0, lift ? 1 : 0, top ? ease(6, 17, b.x) : 0, inside ? 1 : 0];
      for (let i = 0; i < 4; i++) k[i] += (want[i] - k[i]) * step(i === 2 ? 0.9 : i === 3 ? 2.2 : 1.4);
      wide += ((w.done ? 1 : 0) - wide) * step(2);
      if (!moved || camera.position.distanceTo(last) > 0.01) d0 = camera.position.length(); // aim() が置き直したら測り直す
      const [lo, li, hi, cv] = k, on = lo + li + hi + cv + wide > 0.004;
      sky.cave = cv;
      if (on || moved) {
        const d = d0 * (1 + 0.16 * lo + 0.1 * li + 0.26 * hi + 0.2 * wide - 0.3 * cv), el = 0.98 - 0.46 * lo - 0.3 * li - 0.34 * hi - 0.46 * cv;
        camera.position.set(1, on ? el - 0.14 * sky.rain : 0.98, 1).setLength(on ? d : d0);
        aim.set(on ? -1.5 * hi - 0.4 * cv : 0, on ? 2.1 * lo + 0.6 * li + 0.6 * hi + 1.0 * cv : 0, on ? -2.2 * hi - 1.0 * lo - 0.4 * cv : 0);
        // 締めは谷の中へ引き、橋と同じくらいの高さから二段を見る
        if (made.sky && wide > 0.001) {
          made.sky.parent.updateWorldMatrix(true, false);
          mid.set(11.5, 1.4, -15).applyMatrix4(made.sky.parent.matrixWorld);
          end.set(-0.28, 0.025, 1).setLength(d0 * 1.16).add(mid);
          camera.position.lerp(end, wide); aim.lerp(mid, wide);
        }
        camera.lookAt(aim);
        camera.near = Math.max(1, d - 45); camera.far = d + 150; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        last.copy(camera.position); moved = on;
      }
      const to = top ? 5 : b.z < -10.8 ? 4 : b.x > 14 && b.z < 3 ? 3 : b.x > 14 && b.z < 14.5 ? 3 : b.x > 11 && b.z < 24 ? 2 : b.z < 24.5 ? 1 : b.z < 33 ? 0.6 : 0;
      p += (to - p) * step(0.7);
      const i = Math.min(4, Math.floor(p)), f = p - i, mix = (a) => a[i] + (a[i + 1] - a[i]) * f, col2 = (a) => tmp.copy(a[i]).lerp(a[i + 1], f);
      sky.phase = p; sky.rain = clamp(1 - Math.abs(p - 3) / 1.15, 0, 1); sky.gold = ease(3.8, 5, p);
      const d = camera.position.distanceTo(aim);
      haze.color.copy(col2(HAZE)); haze.near = d + mix(NEAR); haze.far = d + mix(FAR); sun.color.copy(col2(SUN)); sun.intensity = mix(POW);
      if (fill) { fill.color.copy(col2(FILL)); fill.groundColor.set('#7a6a44'); fill.intensity = mix(FIL); }
      if (scene) scene.environmentIntensity = mix(ENV); if (bloom) bloom.strength = mix(BLOOM);
      if (dust) dust.material.opacity = 0.7 * (1 - sky.rain);
      camera.getWorldDirection(sky.eye).negate();
      // 岩屋では奥を青黒く沈め、玉を浮かせる
      haze.color.lerp(DARK, cv); haze.near = lerp(haze.near, d - 0.5, cv); haze.far = lerp(haze.far, d + 13, cv);
      sun.intensity *= 1 - 0.55 * cv; if (fill) fill.intensity *= 1 - 0.3 * cv;
      const q = made.sky;
      if (q) {
        q.material.uniforms.a.value.copy(col2(SKY0)).lerp(DARK, cv); q.material.uniforms.b.value.copy(col2(SKY1)).lerp(DARK, cv);
        camera.getWorldDirection(q.userData.dir); q.position.copy(camera.position).addScaledVector(q.userData.dir, camera.far - 6); q.quaternion.copy(camera.quaternion);
        q.parent.updateWorldMatrix(true, false); q.parent.worldToLocal(q.position); q.quaternion.premultiply(q.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
        q.scale.set(d * 9, d * 9, 1);
        // 目の前の深さ depth に、カメラを向いた物を置く
        camera.getWorldDirection(dir); q.parent.getWorldQuaternion(inv).invert();
        const hang = (o, depth) => { o.position.copy(camera.position).addScaledVector(dir, depth); q.parent.worldToLocal(o.position); o.quaternion.copy(camera.quaternion).premultiply(inv); return depth * Math.tan(camera.fov * Math.PI / 360); };
        const rd = made.ridge, ru = rd.material.uniforms, depth = d + 12 + 5 * wide, h = hang(rd, depth);
        rd.scale.set(h * camera.aspect * 2.1, h * 2.1, 1);
        ru.a.value.copy(q.material.uniforms.a.value); ru.b.value.copy(q.material.uniforms.b.value); ru.hz.value.copy(haze.color);
        // 地平線の高さ。見下ろすほど上がるので、画面の上の方で止める
        ru.hy.value = Math.min(0.83, -dir.y / Math.hypot(dir.x, dir.z) / Math.tan(camera.fov * Math.PI / 360) + 0.04);
        ru.asp.value = camera.aspect; ru.sh.value = (w.ball.x - w.ball.z) * 0.012; ru.gold.value = sky.gold;
        ru.k.value = 1 - cv; rd.visible = cv < 0.95;
        const gr = made.grade, gh = hang(gr, camera.near + 1); gr.scale.set(gh * camera.aspect * 2.1, gh * 2.1, 1);
        gr.material.uniforms.k.value = sky.gold * 0.75; gr.visible = sky.gold > 0.02;
        const f = Math.max(wide, clamp((sky.rain - 0.2) * 2, 0, 1)) * (1 - cv);
        for (const o of made.frame) {
          const fh = hang(o, d * 0.55); o.scale.setScalar(fh); o.visible = f > 0.02;
          o.translateX(o.userData.d * fh * (camera.aspect - 0.03 + (1 - f) * 0.6));
        }
      }
    };
  })(),
  build(kit) {
    const { group, anim } = kit, r = rng(2026), B = bag(), add = (...o) => group.add(...o);
    const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ fog: false, depthWrite: false, uniforms: { a: { value: lin('#7fb0d8') }, b: { value: lin('#f0e4c0') } },
      vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(.48,.66,p.y)),1.);}' })));
    q.frustumCulled = false; q.renderOrder = -10; q.userData.dir = new THREE.Vector3(); made.sky = q; add(q);
    add(land());

    // 玉より奥の一定の深さに立てる幕。それより遠い地面は、霧に重なる三段の尾根に替わる
    const rg3 = fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ fog: false, depthWrite: false, transparent: true,
      uniforms: { a: { value: lin('#7fb0d8') }, b: { value: lin('#f0e4c0') }, hz: { value: lin('#b8d0b8') }, hy: { value: 0.8 }, sh: { value: 0 }, asp: { value: 1.6 }, gold: { value: 0 }, k: { value: 1 } },
      vertexShader: 'varying vec4 c;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);c=gl_Position;}',
      fragmentShader: `varying vec4 c;uniform vec3 a,b,hz;uniform float hy,sh,asp,gold,k;
        float hs(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
        float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
        float crest(float x,float s){return (ns(vec2(x*1.6+s,s))-.5)*.34+(ns(vec2(x*4.5,s+3.))-.5)*.1+(ns(vec2(x*19.,s))-.5)*.028+(ns(vec2(x*55.,s))-.5)*.014;}
        void main(){
          vec2 p=c.xy/c.w; float x=p.x*asp*.5+sh, y=p.y;
          vec3 deep=vec3(.008,.085,.035);
          vec3 col=mix(b,a,smoothstep(hy,hy+.3,y));
          for(int i=0;i<3;i++){
            float fi=float(i), top=hy-.01-fi*.19+crest(x*(1.+fi*.2),fi*7.1+1.3)*(1.+fi*.2);
            vec3 r=mix(hz,deep,.3+fi*.27);
            float leaf=ns(vec2(x*46.,y*46.+fi*9.))*.6+ns(vec2(x*17.,y*12.))*.4;
            r*=1.+(leaf-.5)*(.2+fi*.22);
            r=mix(r,hz*1.15,smoothstep(.03,.2,top-y+(ns(vec2(x*5.,y*9.))-.5)*.08)*(.9-fi*.12));
            r=mix(r,r*mix(vec3(1.9,1.3,.5),vec3(.6,.75,1.15),smoothstep(-.3,.25,p.x+y*.3)),gold);
            col=mix(col,r,smoothstep(-.005,.005,top-y));
          }
          float al=smoothstep(hy-.82,hy-.5,y);
          gl_FragColor=vec4(mix(hz,col,smoothstep(hy-.66,hy-.48,y)),al*k);
        }` })));
    rg3.frustumCulled = false; rg3.renderOrder = -2; made.ridge = rg3; add(rg3);
    // 夕日。谷の左側だけ金色に、右側は青く沈める(掛け算の2倍)
    const grade = fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ fog: false, depthWrite: false, depthTest: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, uniforms: { k: { value: 0 } },
      vertexShader: 'varying vec4 c;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);c=gl_Position;}',
      fragmentShader: 'varying vec4 c;uniform float k;void main(){vec2 p=c.xy/c.w;float s=smoothstep(-.05,.4,p.x+p.y*.25);vec3 g=mix(vec3(.68,.6,.36),vec3(.31,.41,.55),s);gl_FragColor=vec4(mix(vec3(.5),g,k),1.);}' })));
    grade.frustumCulled = false; grade.renderOrder = 30; made.grade = grade; add(grade);
    // 手前の額縁。高い木の幹と垂れる気根と葉。画面の半分の高さを 1 とする
    const lm = std({ map: pic('leaves'), alphaTest: 0.45, side: THREE.DoubleSide, color: '#5e9c3a', emissive: '#14300c', roughness: 0.9 });
    made.frame = [-1, 1].map((d) => {
      const g = new THREE.Group(), q3 = rng(300 + d), l = [], leaves = [];
      const x = (v) => -d * v;
      l.push(...vine([[x(-0.1), -1.4, 0], [x(0.1), -0.6, 0], [x(-0.05), 0.15, 0], [x(0.03), 0.7, 0], [x(0.26), 1.25, 0]], 0.075, 0.035, '#8a6e50', 7, 7));
      l.push(...vine([[x(0.06), -1.4, 0.05], [x(-0.06), -0.5, 0.08], [x(0.09), 0.2, -0.04], [x(-0.02), 0.9, 0], [x(0.12), 1.3, 0]], 0.03, 0.018, ROOTS[1], 5, 7));
      for (let i = 0; i < 11; i++) { const u = 0.06 + i * 0.055 + q3() * 0.04, len = (0.35 + q3() * 1.2) * (1 - i * 0.06); l.push(...vine([[x(u), 1.15, 0], [x(u + (q3() - 0.5) * 0.12), 1.1 - len * 0.5, q3() * 0.06], [x(u + (q3() - 0.5) * 0.14), 1.05 - len, 0]], 0.009 + q3() * 0.008, 0.004, ROOTS[(i % 2) * 2 + 1], 4, 5)); }
      const card = (px, py, sz) => leaves.push(new THREE.PlaneGeometry(1, 1).applyMatrix4(place([x(px), py, q3() * 0.14 - 0.02], [q3() - 0.5, q3() - 0.5, q3() * 6], sz)));
      for (let i = 0; i < 22; i++) { const u = q3(); card(u * u * 0.7 - 0.02, 1.04 - q3() * 0.2 + u * u * 0.1, 0.26 + q3() * 0.22); }
      for (const [py, px] of [[-1.0, 0.02], [-0.42, 0.04], [0.22, -0.02]]) for (let i = 0; i < 5; i++) card(px + (q3() - 0.5) * 0.16, py + (q3() - 0.5) * 0.2, 0.17 + q3() * 0.13);
      g.add(joined(l, M.bark(), false), mesh(mergeGeometries(leaves), lm, false)); g.traverse(fx); g.userData.d = d; add(g); return g;
    });

    // ── 川。雨で水かさが増し、流れが速くなる
    const wt = pic('water').clone(); wt.needsUpdate = true; wt.repeat.set(9, 13);
    const water = mesh(new THREE.PlaneGeometry(90, 128, 60, 84).rotateX(-Math.PI / 2), std({ map: wt, bumpMap: wt, bumpScale: 5, roughness: 0.2, metalness: 0.08, color: '#c8b8a0' }), false);
    water.position.set(8, RIVER, -1); water.receiveShadow = true; add(water);
    const clear = lin('#70c0b0'), mud = lin('#c8a878'), dull = lin('#8a8c78'), WP = water.geometry.attributes.position, WN = water.geometry.attributes.normal;
    // うねり。増水するほど高くなる
    const wave = (t, amp) => {
      for (let i = 0; i < WP.count; i++) {
        const x = WP.getX(i), z = WP.getZ(i), a = x * 1.15 + z * 0.4 - t * 5.5, b = x * 0.5 - z * 1.3 - t * 3.7;
        WP.setY(i, (Math.sin(a) + 0.6 * Math.sin(b)) * amp);
        const nx = -(Math.cos(a) * 1.15 + 0.3 * Math.cos(b)) * amp, nz = -(Math.cos(a) * 0.4 - 0.78 * Math.cos(b)) * amp, l = Math.hypot(nx, 1, nz);
        WN.setXYZ(i, nx / l, 1 / l, nz / l);
      }
      WP.needsUpdate = WN.needsUpdate = true;
    };
    // 水面の白い泡
    const nf = 600, foam = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f4ead8', transparent: true, opacity: 0.75, depthWrite: false, roughness: 0.8 }), nf), fs = [];
    for (let i = 0; i < nf; i++) fs.push([-8 + r() * 42, -34 + r() * 74, 0.12 + r() * r() * 0.8, r()]);
    foam.frustumCulled = false; add(fx(foam));
    let off = 0, last = 0;
    anim.push((t) => {
      const dt = Math.min(0.05, t - last); last = t; const flood = Math.max(sky.rain, sky.phase > 3 ? 0.55 : 0);
      off += dt * (0.05 + flood * 0.3); wt.offset.set(-off, -off * 0.33); water.position.y = RIVER + flood * 2.4; water.material.color.copy(clear).lerp(mud, ease(0.6, 2.4, sky.phase) * (1 - 0.6 * sky.gold)).lerp(dull, sky.rain * 0.7);
      fs.forEach(([x, z, s, ph], i) => { const k = (ph + off * 1.6) % 1; foam.setMatrixAt(i, place([x + k * 9 - 4.5, water.position.y + 0.03 + Math.sin(k * 14 + ph * 30) * 0.02, z - k * 3 + Math.sin(k * 9 + ph * 20) * 0.3], [0, 0.32 + Math.cos(k * 9 + ph * 20) * 0.2, 0], [s * (1 + flood * 2.4), 1, s * (0.4 - flood * 0.18)])); });
      foam.instanceMatrix.needsUpdate = true; foam.position.y = flood * 0.35; wave(t, 0.04 + flood * 0.42);
      // 大岩にぶつかる白波
      boulders.forEach(([x, z, s], i) => { const k = (t * (0.7 + (i % 4) * 0.12) + i * 0.37) % 1; wash.setMatrixAt(i, place([x + s * 0.7 + k * 0.8, water.position.y + 0.2, z - s * 0.35 - k * 0.45], [0, i + k, 0], [s * (0.9 + k * 0.5), 0.3 + flood * (0.55 - k * 0.45), s * (0.75 + k * 0.4)])); });
      wash.instanceMatrix.needsUpdate = true;
      logs.forEach(([x, z, a, ph], i) => { const k = (ph + off * 0.7) % 1; wood.setMatrixAt(i, place([x + k * 18 - 9, water.position.y + 0.25 + Math.sin(t * 3 + i) * 0.15, z - k * 6], [Math.sin(t * 1.7 + i) * 0.1, a + Math.sin(t * 0.6 + i) * 0.3, Math.sin(t * 2.3 + i) * 0.12])); });
      wood.instanceMatrix.needsUpdate = true;
    });
    const boulders = [];
    for (let i = 0; i < 90 && boulders.length < 30; i++) {
      const x = -6 + r() * 38, z = -32 + r() * 72, s = 0.7 + r() * r() * 2.2;
      if (groundH(x, z) > -13) continue;
      boulders.push([x, z, s]);
      B.add('stone', rock(x, RIVER + 2.7 + r() * 0.8, z, s, s * (0.7 + r() * 0.5), s * (0.7 + r() * 0.4), i + 3, ['#a8a49c', '#8a8680', '#b8ac98'][i % 3]));
    }
    const wash = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std({ color: '#f6f0e4', transparent: true, opacity: 0.42, depthWrite: false, roughness: 1 }), boulders.length));
    wash.frustumCulled = false; add(wash);
    const logs = Array.from({ length: 14 }, () => [r() * 30 - 2, -18 + r() * 50, r() * TAU, r()]);
    const stick = mergeGeometries([bar([-1.9, 0, 0], [1.7, 0.1, 0], 0.26, '#8a6a4c', 8, 0.17), bar([0.3, 0, 0], [1.2, 0.5, 0.7], 0.1, '#7a5a3c', 6, 0.04), bar([-0.6, 0, 0], [-1.2, 0.3, -0.7], 0.09, '#9a7a58', 6, 0.03)]);
    const wood = new THREE.InstancedMesh(stick, M.paint(), logs.length); wood.frustumCulled = false; add(wood);
    // 谷底から立つ岩の柱。上の木が小さく見えて、橋の高さが分かる
    for (const [x, z, top, w2] of [[8, 9, -7.5, 2.2], [12.5, 1, -9.5, 1.7], [5, -3, -6.5, 2.6], [27, 4, -10, 1.6], [10, -7, -9, 1.5], [1, 6, -5.5, 2.4]]) {
      for (let y = RIVER, i = 0; y < top; y += 2.1, i++) B.add('stone', rock(x + Math.sin(i * 1.7) * 0.35, y + 1, z + Math.cos(i * 2.3) * 0.35, w2 * (1.15 - i * 0.07), 1.6, w2 * (1.05 - i * 0.06), 400 + i + x * 9, ['#b0a490', '#8a8478'][i % 2]));
      for (let k = 0; k < 7; k++) B.add('paint', at(ball(0.55, 7, 4), ['#4a7422', '#5f8c24'][k % 2], [x + Math.sin(k * 2.4) * w2 * 0.4, top + 0.15, z + Math.cos(k * 2.4) * w2 * 0.4], [0, k, 0], [1.4, 0.5, 1.3]));
    }

    // ── 岸と道の土台の岩
    for (const [x0, x1, z0, z1, y] of PADS.filter(([x0, , z0]) => !SHELF.some((q) => q[0] === x0 && q[2] === z0))) for (let i = 0; i < 16; i++) {
      const side = i % 2, x = side ? x0 + r() * (x1 - x0) : x1 - 0.2, z = side ? z1 - 0.2 : z0 + r() * (z1 - z0), yy = y - 1.3 - r() * r() * 11;
      B.add('stone', rock(x + (side ? 0 : r() * 0.5), yy, z + (side ? r() * 0.5 : 0), 0.5 + r() * 0.8, 0.5 + r() * 0.9, 0.5 + r() * 0.8, i * 31 + x0 * 7 | 0, ['#cfc6b8', '#a89a88', '#c0a890'][i % 3]));
    }
    for (const [x0, x1, z0, z1, y] of PADS) for (let i = 0; i < 12; i++) {
      const side = i % 2, x = side ? x0 + r() * (x1 - x0) : x1 + 0.45, z = side ? z1 + 0.45 : z0 + r() * (z1 - z0), l = 2 + r() * 8;
      B.add('bark', vine([[x - (side ? 0 : 0.4), y - 0.25, z - (side ? 0.4 : 0)], [x + (r() - 0.3) * 0.4, y - 1 - l * 0.3, z + (r() - 0.3) * 0.4], [x + r() * 0.6, y - 1 - l, z + r() * 0.6]], 0.07, 0.025, i % 3 ? ROOTS[i % 4] : MOSS[i % 4], 4, 2));
    }
    // ── 始まりとゴールの崖の棚。不ぞろいの石積みを三段、縁からしだと根を垂らす
    const fern = (x, y, z, ox, oz, s) => {
      const base = Math.atan2(oz, ox);
      for (let k = 0; k < 6; k++) {
        const a = base + (k - 2.5) * 0.55 + (r() - 0.5) * 0.3, l = s * (0.7 + r() * 0.5), g2 = new THREE.PlaneGeometry(l, 0.3 * s, 4, 1).rotateX(-Math.PI / 2).translate(l / 2, 0, 0), P = g2.attributes.position;
        for (let i = 0; i < P.count; i++) { const u = P.getX(i) / l; P.setZ(i, P.getZ(i) * (1.05 - u) * (i % 2 ? 1 : 0.8)); P.setY(i, Math.sin(u * 2.4) * l * 0.35 - u * u * l * 0.55); }
        g2.computeVertexNormals();
        B.add('soft', at(g2, ['#5e962e', '#3f7a2c', '#7aaa34'][k % 3], [x, y, z], [0, -a, 0]));
      }
    };
    SHELF.forEach(([x0, x1, z0, z1, y], n) => {
      // [始点, 終点, 外向き]
      const sides = [[[x0, z1], [x1, z1], [0, 1]], [[x1, z0], [x1, z1], [1, 0]], [[x0, z0], [x0, z1], [-1, 0]], [[x0, z0], [x1, z0], [0, -1]]];
      sides.forEach(([a, b, [ox, oz]], j) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), front = j < 2;
        for (let row = 0; row < (front ? 5 : 3); row++) for (let t2 = (row % 2) * 0.45; t2 <= len; t2 += 0.85 + r() * 0.3) {
          const u = t2 / len, out = 0.02 + row * 0.09 + r() * 0.07, x = lerp(a[0], b[0], u) + ox * out, z = lerp(a[1], b[1], u) + oz * out, yy = y - 0.55 - row * 0.43 - r() * 0.08;
          B.add('stone', rock(x, yy, z, 0.46 + r() * 0.2, 0.22 + r() * 0.07, 0.3, 700 + j * 50 + row * 17 + t2 * 3 | 0, ['#a4a890', '#848c74', '#aca490'][(row + (t2 * 3 | 0)) % 3], ox ? Math.PI / 2 : 0));
          if (r() < 0.45) B.add('paint', at(ball(0.3, 6, 4), MOSS[row % 2 ? 3 : 1], [x + ox * 0.16, yy + 0.17, z + oz * 0.16], [0, ox ? Math.PI / 2 : 0, 0], [1.5 + r() * 0.6, 0.22, 0.8]));
        }
        if (!(n === 0 && j === 3)) for (let t2 = 0.3; t2 < len; t2 += 1.15 + r() * 0.6) { const u = t2 / len; fern(lerp(a[0], b[0], u) + ox * 0.3, y - 0.3 - r() * 0.6, lerp(a[1], b[1], u) + oz * 0.3, ox, oz, 0.75 + r() * 0.5); }
        if (front) for (let k = 0; k < 4; k++) {
          const u = (k + 0.2 + r() * 0.6) / 4, x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u);
          B.add('bark', vine([[x - ox * 0.1, y - 0.05, z - oz * 0.1], [x + ox * 0.5, y - 0.6, z + oz * 0.5], [x + ox * 0.6 + oz * (r() - 0.5), y - 2 - r(), z + oz * 0.6 + ox * (r() - 0.5)], [x + ox * 1.1, y - 7 - r() * 5, z + oz * 1.1]], 0.13 + r() * 0.08, 0.04, ROOTS[k % 4], 5, 4));
        }
      });
      for (const [j, u] of n ? [[1, 0.55], [2, 0.7], [0, 0.2]] : [[2, 0.2], [2, 0.75], [0, 0.85], [1, 0.3]]) {
        const [a, b, [ox, oz]] = sides[j], x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u);
        B.add('bark', vine([[x - ox * 0.55 + oz * 0.5, y + 0.02, z - oz * 0.55 + ox * 0.5], [x, y + 0.24, z], [x + ox * 0.5, y - 0.3, z + oz * 0.5], [x + ox * 0.7 - oz * 0.3, y - 1.8, z + oz * 0.7 - ox * 0.3]], 0.11, 0.05, ROOTS[j % 4], 5, 4));
      }
      // 大木の根元が台の角を抱える
      const [tx, tz] = n ? [16.8, -20.8] : [-2.6, 36.6];
      for (let k = 0; k < 5; k++) {
        const to = n ? [[18, -18.9], [20.5, -19.3], [22.8, -19.2], [18.1, -14.6], [23.2, -15]][k] : [[-0.2, 34.4], [-0.25, 37], [-0.2, 39.5], [0.3, 42.2], [2.5, 42.5]][k];
        B.add('bark', vine([[tx, y + 1.1, tz], [lerp(tx, to[0], 0.4), y + 0.55, lerp(tz, to[1], 0.4) + Math.sin(k) * 0.4], [lerp(tx, to[0], 0.75) - 0.2, y + 0.2, lerp(tz, to[1], 0.75)], [to[0], y - 0.05, to[1]]], 0.3 - k * 0.02, 0.07, ROOTS[k % 4], 6, 4));
      }
      for (let i = 0; i < 16; i++) { const x = n ? 17 + r() * 8 : -0.8 - r() * 2.6, z = n ? -19.8 - r() * 2.4 : 33 + r() * 10; fern(x, groundH(x, z) + 0.15, z, r() - 0.5, r() - 0.5, 0.9 + r() * 0.5); }
    });

    // 竹の足場。村の床を支える柱と、その上の物見
    for (const [x0, x1, z0, z1, y] of [[2, 11, 17, 24, 0.6], [16, 22, 15, 23, 0.6]]) {
      for (let x = x0; x <= x1; x += 2.25) for (const z of [z1 + 0.15]) { B.add('paint', bar([x, y - 15, z + 0.3], [x, y - 0.2, z], 0.1, '#b8903e', 7)); if (x + 2.25 <= x1) B.add('paint', bar([x, y - 4, z + 0.22], [x + 2.25, y - 0.6, z], 0.055, '#c8a050'), bar([x, y - 2.3, z + 0.14], [x + 2.25, y - 2.3, z + 0.14], 0.06, '#a8823c')); }
      for (let z = z0; z <= z1; z += 2.3) B.add('paint', bar([x1 + 0.45, y - 15, z], [x1 + 0.15, y - 0.2, z], 0.1, '#b8903e', 7), bar([x1 + 0.34, y - 2.6, z], [x1 + 0.34, y - 2.6, Math.min(z1, z + 2.3)], 0.06, '#a8823c'));
    }
    // 奥の物見やぐら。干した根の束と籠
    for (const [x, z, h] of [[1.2, 18, 3.6], [1.2, 22.5, 3.0], [14.9, 15.2, 3.4]]) {
      const y = 0.6;
      for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) B.add('paint', bar([x + dx, y - 12, z + dz], [x + dx * 0.7, y + h, z + dz * 0.7], 0.09, '#c09844', 7));
      for (const yy of [h * 0.45, h - 0.1]) for (let i = 0; i < 4; i++) { const c4 = [[-0.62, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62]]; B.add('paint', bar([x + c4[i][0], y + yy, z + c4[i][1]], [x + c4[(i + 1) % 4][0], y + yy, z + c4[(i + 1) % 4][1]], 0.055, '#a8823c')); }
      for (let i = 0; i < 9; i++) B.add('bark', vine([[x - 0.6 + i * 0.15, y + h - 0.15, z + 0.66], [x - 0.6 + i * 0.15 + Math.sin(i) * 0.15, y + h - 1.1 - r(), z + 0.7]], 0.035, 0.012, ROOTS[i % 4], 4, 2));
      for (let i = 0; i < 14; i++) B.add('soft', at(new THREE.ConeGeometry(0.5, 0.45, 7, 1, true), ['#c8a858', '#b89440', '#a8883c'][i % 3], [x + Math.cos(i * 0.9) * 0.55 * (i % 2), y + h + 0.2 + (i < 4 ? 0.2 : 0), z + Math.sin(i * 0.9) * 0.55 * (i % 2)], [0, i, 0], [1.2, 0.8, 1.2]));
    }
    // 籠
    for (const [x, y, z] of [[2.5, 0.6, 18], [2.5, 0.6, 19], [21.4, 0.6, 16], [0.4, 0, 41]]) {
      B.add('soft', at(new THREE.CylinderGeometry(0.34, 0.22, 0.55, 10, 1, true), '#b88c40', [x, y + 0.28, z]));
      for (const h of [0.08, 0.3, 0.55]) B.add('paint', at(new THREE.TorusGeometry(0.22 + h * 0.21, 0.025, 4, 14), '#7a5424', [x, y + h, z], [Math.PI / 2, 0, 0]));
    }

    // ── 橋の両端を抱く古いゴムの木の根
    const stump = (x, y, z, s, n, seed) => {
      const q2 = rng(seed);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + q2(), ex = Math.cos(a), ez = Math.sin(a);
        B.add('bark', vine([[x + ex * 0.15, y + 0.3 * s, z + ez * 0.15], [x + ex * 0.8 * s, y - 0.7 * s, z + ez * 0.8 * s], [x + ex * (1.2 + q2()) * s, y - 2.4 * s, z + ez * (1.2 + q2()) * s], [x + ex * (1.5 + q2()) * s, y - 13, z + ez * (1.5 + q2()) * s]], 0.22 * s, 0.06, ROOTS[i % 4], 6, 3));
      }
    };
    // 太い幹は道より奥(x+z の小さい側)に立てる
    const fig = (x, y, z, h, s, seed) => {
      const q2 = rng(seed);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, ex = Math.cos(a) * 0.45 * s, ez = Math.sin(a) * 0.45 * s; B.add('bark', vine([[x + ex * 2.2, y - 1.5, z + ez * 2.2], [x + ex, y + h * 0.2, z + ez], [x - ez * 0.6, y + h * 0.6, z + ex * 0.6], [x + ex * 2.6, y + h, z + ez * 2.6]], 0.34 * s, 0.13 * s, ROOTS[i % 4], 7, 4)); }
      for (let i = 0; i < 16; i++) { const a = q2() * TAU, rr = (0.8 + q2() * 1.8) * s; B.add('bark', vine([[x + Math.cos(a) * rr, y + h * (0.8 + q2() * 0.2), z + Math.sin(a) * rr], [x + Math.cos(a) * rr * 1.05, y + h * 0.4, z + Math.sin(a) * rr * 1.05], [x + Math.cos(a) * rr, y - 0.6 - q2(), z + Math.sin(a) * rr]], 0.035, 0.015, '#b88a68', 4, 3)); }
      for (let i = 0; i < 11; i++) { const a = q2() * TAU, rr = q2() * 2.4 * s; crowns.push([x + Math.cos(a) * rr, y + h + q2() * 1.4 * s, z + Math.sin(a) * rr, (1.5 + q2() * 0.8) * s, i % 3 ? '#4f8a30' : '#80ac34']); }
    };
    const crowns = [];
    fig(-2.8, 0.5, 36.5, 5.4, 1.15, 3); fig(-2.5, -1, 13, 4.6, 0.9, 4); fig(13.5, -2, 27.5, 1.4, 0.55, 6); fig(-2.8, 0, -18.5, 6.5, 1.2, 8); fig(16.5, 4.4, -21.2, 5, 0.95, 9);
    stump(2.6, 4, -18.2, 1, 10, 21); stump(21, 4, -17.5, 1.15, 12, 22); stump(2.4, 0, -12.8, 0.8, 8, 23); stump(20.5, 0, -12.5, 0.8, 8, 24); stump(20.8, 0.6, 3 - 5.4, 0.7, 6, 25); stump(19, 0.5, 15.8, 0.9, 7, 26); stump(5.5, 0.4, 24, 0.7, 6, 27); stump(3, -0.2, 35, 0.7, 6, 28);
    // 両岸の大木の太い根が、橋の端をつかむ
    fig(13.6, -12, 13, 12.5, 0.9, 11); fig(13.2, -13, -0.6, 12.5, 0.8, 12);
    const grip = (from, via, to, rad, i) => { for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.28; B.add('bark', vine([[from[0] + o, from[1] - k * 0.7, from[2] + o], [via[0] + Math.sin(k * 2.1) * 0.5, via[1] - k * 0.3, via[2] + Math.cos(k * 2.1) * 0.5], [(via[0] + to[0]) / 2 - o, (via[1] + to[1]) / 2 + 0.25 * (k - 1), (via[2] + to[2]) / 2 + o], [to[0], to[1] - k * 0.08, to[2]]], rad * (1 - k * 0.22), rad * 0.3, ROOTS[(i + k) % 4], 7, 6)); } };
    grip([13.8, 0.6, 13.2], [17, 1.6, 15.4], [18.2, 0.55, 13.4], 0.34, 0); grip([13.4, 0.2, -0.4], [17.2, 1.1, 3.6], [18.2, 0.55, 5.8], 0.3, 1);
    grip([-2.6, 6, -18.4], [2, 5.6, -17.8], [6.4, 4.1, -17.4], 0.34, 2); grip([16.6, 8, -21.3], [19.4, 5.6, -18.4], [16.4, 4.1, -17.4], 0.34, 3);
    grip([20.2, 2.4, -16], [19.4, 0.8, -14], [15.8, 0.1, -13.6], 0.26, 0); grip([-1.6, 2.8, -14.5], [1.8, 0.8, -13.8], [5.4, 0.1, -13.6], 0.28, 1);

    // 上の段の二本目の支えになる、斜めの根
    for (const [a, b] of [[[1, -4, -17], [9, 4.1, -16.8]], [[22, -4, -17], [14, 4.1, -16.8]], [[1, -5, -13], [7, 0.1, -13.2]], [[21, -5, -13], [14, 0.1, -13.2]]]) for (let i = 0; i < 3; i++) B.add('bark', vine([[a[0], a[1], a[2] - i * 0.4], [(a[0] * 1.4 + b[0]) / 2.4, (a[1] + b[1]) / 2 + 1 - i * 0.4, (a[2] + b[2]) / 2 - i * 0.5], [b[0], b[1] - 0.25, b[2] - 0.8 + i * 0.2]], 0.2, 0.07, ROOTS[i], 6, 5));
    // 上の段と下の段をつなぐ吊り根
    for (let i = 0; i < 9; i++) { const x = 6 + i * 1.45 + r() * 0.5; B.add('bark', vine([[x, 4.2 + Math.sin((x - 4.8) / 13.4 * Math.PI) * 0.55, -17.5], [x + 0.3, 2.2, -15.6], [x + (r() - 0.5), 0.4, -14.1]], 0.045, 0.028, ROOTS[i % 4], 4, 5)); }

    // ── 滝の裏の岩棚。西に岩壁、上に張り出し、東側に水の幕
    const hood = [];
    for (let i = 0; i < 18; i++) hood.push(rock(15.3 + r() * 0.5, -4.6 + (i % 6) * 1.7, -8.6 + (i % 3) * 2.3 + r() * 0.6, 0.8 + r() * 0.3, 0.6 + r() * 0.35, 1.5 + r() * 0.4, 100 + i, ['#b8ac9c', '#788a88', '#c8b49c'][i % 3]));
    for (let i = 0; i < 15; i++) hood.push(rock(14.6 + (i % 3) * 1.3 + r() * 0.5, 3.9 - (i % 3) * 0.12 + r() * 0.25, -9.6 + Math.floor(i / 3) * 1.6 + r() * 0.4, 1.1, 0.6 + r() * 0.25, 1.25, 140 + i, ['#a89884', '#8a9c94'][i % 2]));
    for (let i = 0; i < 60; i++) hood.push(at(ball(0.2, 6, 4), MOSS[i % 4], [14.6 + r() * 3.4, 4.4 + r() * 0.3, -9.4 + r() * 6.6], [r(), r(), 0], [1.6, 0.6, 1.4]));
    for (let i = 0; i < 22; i++) { const x = 16 + r() * 2.4, z = -9.4 + r() * 6.4; hood.push(...vine([[x, 3.6, z], [x + 0.08, 3.1, z], [x, 2.7 - r() * 0.6, z + 0.05]], 0.025, 0.008, MOSS[i % 4], 4, 2)); }
    for (let i = 0; i < 20; i++) { const h = 0.6 + r() * r() * 1.5, w3 = 0.18 + r() * 0.26; hood.push(at(new THREE.ConeGeometry(w3, h, 7), ['#8a9a96', '#a89c88'][i % 2], [15.8 + r() * 2.2, 3.6 - h / 2, -9.4 + r() * 6.6], [Math.PI, 0, 0])); }
    const hm = std({ vertexColors: true, map: pic('rock'), color: '#9aacb0', transparent: true, roughness: 0.85 }), hm2 = joined(hood, hm); add(hm2);
    // 岩屋の奥: 遠くは縦の柱、中は横に張る棚、近くは丸い濡れ石
    // 岩屋の中にいる間だけ現れる。外からは橋と玉を隠すため
    const den = [];
    for (let i = 0; i < 22; i++) den.push(rock(13.4 + (i % 2) * 0.5 + r() * 0.3, (i < 11 ? 0.2 : 3.4) + r() * 0.8, -12 + (i % 11) * 1.05 + (i < 11 ? 0 : 0.5), 0.8 + r() * 0.3, 1.9 + r() * 0.5, 0.85, 500 + i, ['#6a8a98', '#88a4ac'][i % 2]));
    for (let i = 0; i < 10; i++) den.push(rock(14.9 + r() * 0.4, -3.2 + (i % 3) * 1.55, -11 + (i % 5) * 2.1 + (i % 3) * 0.5, 1.2, 0.42, 1.5, 520 + i, ['#8a9684', '#a49c88'][i % 2]));
    for (let i = 0; i < 8; i++) { const z = -10.5 + r() * 8; den.push(at(ball(0.3, 6, 3), ['#3f7a50', '#5e962e', '#2c6e54'][i % 3], [15.9 + r() * 0.5, -0.2 + r() * 3.4, z], [r(), r() * 6, 0.6], [1.5, 0.08, 0.5])); }
    const dm = std({ vertexColors: true, map: pic('rock'), color: '#9aacb0', transparent: true, opacity: 0, roughness: 0.85 }), dm2 = joined(den, dm, false); add(dm2);
    anim.push(() => { dm2.visible = sky.cave > 0.03; dm.opacity = sky.cave; });
    for (let i = 0; i < 34; i++) { const x = i % 3 ? 16.3 + r() * 0.5 : 21.2 + r() * 0.5, z = -10.8 + r() * 8.6, sz = 0.16 + r() * r() * 0.34; B.add('stone', rock(x, 0.45, z, sz * 1.2, sz * 0.75, sz, 540 + i, ['#8a908c', '#6a7672'][i % 2])); }
    anim.push((t, w) => { const see = w.ball.z < -10.2; hm.opacity += ((see ? 0 : 1) - hm.opacity) * 0.15; hm.depthWrite = hm.opacity > 0.9; hm2.castShadow = hm.opacity > 0.5; hm2.visible = hm.opacity > 0.2 && !(w.ball.z < -10.8 && w.ball.x < 14); });
    const ft = pic('fall').clone(); ft.needsUpdate = true;
    const front = [], curtain = (x, z, w2, y1, y0, rot, op, sp) => {
      const t2 = ft.clone(); t2.needsUpdate = true; t2.repeat.set(w2 / 3, (y1 - y0) / 6);
      const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(w2, y1 - y0, 14, 34), new THREE.MeshBasicMaterial({ map: t2, color: '#e4f6ff', transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide })));
      const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 2.1) * 0.18 + Math.pow(Math.max(0, -P.getY(i) / (y1 - y0) + 0.5), 2) * 0.9);
      const A = new Float32Array(P.count * 4);
      for (let i = 0; i < P.count; i++) { const u = m.geometry.attributes.uv.getX(i), v = m.geometry.attributes.uv.getY(i); A.set([1, 1, 1, Math.min(1, Math.min(u, 1 - u) * 4) * Math.min(1, (1 - v) * 8 + 0.15) * Math.min(1, v * 3)], i * 4); }
      m.geometry.setAttribute('color', new THREE.BufferAttribute(A, 4)); m.material.vertexColors = true;
      m.position.set(x, (y0 + y1) / 2, z); m.rotation.y = rot; add(m); m.userData.op = op; if (x > 20) front.push(m); anim.push((t) => { t2.offset.y = t * sp; });
      if (x > 20) { m.userData.base = Float32Array.from({ length: P.count }, (_, i) => A[i * 4 + 3]); m.updateMatrixWorld(); m.userData.pts = Array.from({ length: P.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(m.matrix)); }
    };
    curtain(21.7, -6.4, 4.8, 6, -14, Math.PI / 2, 0.8, 1.1); curtain(22.1, -5.6, 3.4, 5.8, -14, Math.PI / 2, 0.5, 1.6); curtain(21.55, -6.4, 4.6, 6, -14, Math.PI / 2, 0.3, 0.7);
    // 裏を抜けたあとは手前の幕を薄くする(奥の足場の玉が隠れる)
    const eye = new THREE.Vector3(), rel = new THREE.Vector3(), seat = new THREE.Vector3();
    anim.push((t, w) => {
      const k = w.ball.z < -10.5 ? 0 : 1; for (const m of front) { m.material.opacity += (m.userData.op * k * (1 - 0.6 * sky.cave) - m.material.opacity) * 0.08; m.visible = m.material.opacity > 0.03 && !(w.ball.z < -10.8 && w.ball.x < 14); }
      if (w.ball.z > 2 || w.ball.z < -12) return;
      // 玉から目へ向かう線の近くは、幕を透かす
      eye.copy(sky.eye); seat.set(w.ball.x, w.ball.y, w.ball.z);
      for (const m of [...front, film]) {
        const c4 = m.geometry.attributes.color;
        m.userData.pts.forEach((v, i) => { rel.copy(v).sub(seat); const d = rel.addScaledVector(eye, -rel.dot(eye)).length(); c4.setW(i, m.userData.base[i] * (0.12 + 0.88 * ease(0.8, 2.6, d))); });
        c4.needsUpdate = true;
      }
    });
    // 岩屋の中は、幕を通した青緑の光
    const glim = new THREE.PointLight('#c8fff0', 0, 8, 1.2); add(glim);
    const bounce = new THREE.PointLight('#48d8a8', 0, 12, 1.2); bounce.position.set(16.2, 3.2, -6); add(bounce);
    anim.push(() => { bounce.intensity = 13 * sky.cave; });
    anim.push((t, w) => { glim.intensity = 9 * sky.cave; glim.position.set(w.ball.x + 0.9, w.ball.y + 1.8, w.ball.z - 0.6); });
    const skin = canvasTex(512, (g, s) => {
      const q3 = rng(77); g.clearRect(0, 0, s, s); g.fillStyle = 'rgba(150,220,200,.3)'; g.fillRect(0, 0, s, s);
      // 外の緑と空がにじむ
      for (let i = 0; i < 60; i++) { const x = q3() * s, y = q3() * s, R = 30 + q3() * 60; wrap(s, x, y, (a, b) => { const gr = g.createRadialGradient(a, b, 0, a, b, R); gr.addColorStop(0, ['rgba(170,230,90,.6)', 'rgba(240,255,230,.65)', 'rgba(40,130,100,.55)'][i % 3]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(a - R, b - R, R * 2, R * 2); }); }
      g.lineCap = 'round';
      for (let i = 0; i < 150; i++) { const x = q3() * s, y = q3() * s, l = 60 + q3() * 220; g.strokeStyle = `rgba(225,250,245,${0.08 + q3() * 0.32})`; g.lineWidth = 0.8 + q3() * q3() * 4; wrap(s, x, y, (a, b) => { g.beginPath(); g.moveTo(a, b); g.bezierCurveTo(a - 5, b + l * 0.3, a + 6, b + l * 0.6, a, b + l); g.stroke(); }); }
    });
    skin.wrapS = skin.wrapT = THREE.RepeatWrapping; skin.repeat.set(2.6, 1.2);
    const film = fx(new THREE.Mesh(new THREE.PlaneGeometry(15, 10, 40, 26), new THREE.MeshBasicMaterial({ map: skin, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, fog: false })));
    film.position.set(21.45, 2.2, -5.5); film.rotation.y = Math.PI / 2; film.renderOrder = 3; add(film); film.updateMatrixWorld();
    { const g2 = film.geometry, P2 = g2.attributes.position, uv = g2.attributes.uv, A2 = new Float32Array(P2.count * 4);
      for (let i = 0; i < P2.count; i++) { P2.setZ(i, Math.sin(P2.getX(i) * 2.3) * 0.12); const u = uv.getX(i), v = uv.getY(i); A2.set([1, 1, 1, Math.min(1, Math.min(u, 1 - u) * 5) * Math.min(1, (1 - v) * 6, v * 4)], i * 4); }
      g2.setAttribute('color', new THREE.BufferAttribute(A2, 4));
      film.userData.base = Float32Array.from({ length: P2.count }, (_, i) => A2[i * 4 + 3]); film.userData.pts = Array.from({ length: P2.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(P2, i).applyMatrix4(film.matrix)); }
    anim.push((t) => { film.visible = sky.cave > 0.03; film.material.opacity = 0.62 * sky.cave; skin.offset.y = t * 0.75; });
    curtain(-2.4, -12, 4.5, 8, -14, 0.5, 0.85, 0.9);
    for (let i = 0; i < 12; i++) B.add('stone', rock(-4.6 + (i % 4) * 0.5 + r() * 0.6, -6 + Math.floor(i / 4) * 3.6 + r(), -15.5 + (i % 4) * 2.1, 1.8, 3.4, 1.7, 200 + i, ['#b8a894', '#9a8c7c'][i % 2]));
    // ウツボカズラ(食虫植物)
    for (const [x, y, z] of [[17.05, 0.6, -3], [17.05, 0.6, -9.4], [16.9, 0.6, -6.2]]) for (let i = 0; i < 4; i++) {
      const px = x - 0.1 - r() * 0.2, pz = z + i * 0.34, py = y + 0.15 + r() * 0.5;
      B.add('paint', at(pole(0.11, 0.07, 0.24, 8), i % 2 ? '#a8c044' : '#96884a', [px - 0.01, py + 0.1, pz], [0, 0, 0.15]), at(ball(0.13, 8, 6), i % 2 ? '#94ac3c' : '#86603c', [px + 0.04, py - 0.1, pz], [0, 0, 0.5], [1, 1.55, 1]), at(ball(0.05, 6, 4), '#86603c', [px + 0.12, py - 0.29, pz], [0, 0, 0.9], [1, 2.2, 1]), at(new THREE.TorusGeometry(0.11, 0.03, 6, 12), '#7a4038', [px - 0.03, py + 0.22, pz], [Math.PI / 2, 0, 0]), at(ball(0.14, 8, 5), '#86a838', [px - 0.1, py + 0.4, pz], [0, 0, 0.6], [1.1, 0.2, 1]));
    }

    // ── 森。葉のかたまりを束ねた樹冠と、幹
    const spotsT = [];
    const pathPts = [[3, 38], [3, 33], [5, 28], [6, 23], [6, 19], [11, 19], [18, 19], [19, 12], [19, 5], [19, 0], [19, -6], [19, -12], [12, -13], [4, -13], [3, -17], [11, -17], [20, -17]];
    const nearPath = (x, z) => pathPts.reduce((m, [px, pz]) => { const d = Math.hypot(px - x, pz - z); return d < m[0] ? [d, px, pz] : m; }, [1e9, 0, 0]);
    for (let i = 0; i < 2600 && spotsT.length < 190; i++) {
      const x = -24 + r() * 66, z = -40 + r() * 92, h = groundH(x, z), [d, px, pz] = nearPath(x, z);
      const s = 0.8 + r() * 0.9, behind = x + z < px + pz - 2;
      if (h < -10 || d < 3.6 || spotsT.some((o) => Math.hypot(o[0] - x, o[2] - z) < 1.5)) continue;
      // 手前の木は、道を隠さない高さだけ
      if (!behind && d < 14 && h + s * 2.4 > -1.2) continue;
      spotsT.push([x, h, z, s]);
    }
    const GREEN = ['#3f7a2c', '#5e962e', '#2c5e34', '#86ac30', '#487c4a', '#6a8a28'];
    spotsT.forEach(([x, h, z, s], i) => {
      const hh = s * (1 + r() * 1.3);
      B.add('paint', bar([x, h - 0.3, z], [x + (r() - 0.5) * 0.4, h + hh, z + (r() - 0.5) * 0.4], 0.14 * s, '#6a503c', 5, 0.07 * s));
      if (i % 9 === 4) { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; B.add('soft', at(new THREE.PlaneGeometry(1.5 * s, 0.34 * s, 3, 1), '#7ab43a', [x + Math.cos(a) * 0.7 * s, h + hh + 0.05, z + Math.sin(a) * 0.7 * s], [0, -a, -0.3])); } return; }
      for (let k = 0; k < 4; k++) crowns.push([x + (r() - 0.5) * 1.6 * s, h + hh + r() * 0.8 * s, z + (r() - 0.5) * 1.6 * s, s * (0.8 + r() * 0.5), GREEN[(i + (k > 2 ? 1 : 0)) % 6]]);
    });
    // 下草。大きな葉と苔の塊
    for (let i = 0, n = 0; i < 3000 && n < 205; i++) {
      const x = -10 + r() * 40, z = -30 + r() * 76, h = groundH(x, z), [d] = nearPath(x, z);
      if (h < -11 || d < 1.9) continue;
      n++;
      if (h > -1.4 && d < 3) { B.add('paint', at(ball(0.22 + r() * 0.2, 7, 5), MOSS[n % 4], [x, h + 0.05, z], [0, r() * 6, 0], [1.3, 0.55, 1.1])); continue; }
      for (let k = 0; k < 4; k++) { const a = k * 1.7 + i; B.add('soft', at(ball(0.34, 5, 2), GREEN[(n + k) % 6], [x + Math.cos(a) * 0.28, h + 0.22, z + Math.sin(a) * 0.28], [0.1, -a, 0.45], [1.4, 0.07, 0.6])); }
      if (n % 7 === 0) for (let k = 0; k < 5; k++) B.add('paint', at(ball(0.07, 6, 4), ['#ff6a8a', '#ffd04a', '#f4f0ff'][n % 3], [x + Math.cos(k * 1.3) * 0.2, h + 0.5, z + Math.sin(k * 1.3) * 0.2]));
    }
    // 道のそばの着生の花
    for (const [x, y, z] of [[1.9, 0.1, 31], [7.4, 0.5, 26.4], [20.5, 0.55, 11], [17.6, 0.55, 7], [9, 0.45, -14.4], [13, 4.4, -18], [7, 4.2, -17.9], [20.6, 0.1, -12]]) for (let k = 0; k < 9; k++) {
      const px = x + (r() - 0.5) * 0.7, py = y + (r() - 0.5) * 0.3, pz = z + (r() - 0.5) * 0.7;
      B.add('paint', at(ball(0.09, 6, 4), k % 3 ? '#f8f0ff' : '#c87ae0', [px, py, pz], [0, 0, 0], [1, 0.6, 1]), at(ball(0.2, 5, 3), MOSS[k % 4], [px, py - 0.12, pz], [0.3, k, 0.3], [1.3, 0.15, 0.45]));
    }

    // ── 人。親が植え、子が編み、孫がまた編む
    const folk = [];
    const put = (x, y, z, ry, c1, c2, knup, s, work) => { const m = person(c1, c2, knup, s); m.position.set(x, y, z); m.rotation.y = ry; add(m); folk.push([m, y, work, r() * 6]); return m; };
    put(0.6, 0, 37.6, 1.9, '#8a3a2c', '#d8a438', true, 1.05, 1); put(0.7, 0, 36.6, 1.2, '#3a5a80', '#e8e0c8', false, 0.68, 0.5);
    put(2.6, 0.6, 21.8, 1.4, '#3a5a80', '#c25438', true, 1.0, 1); put(2.6, 0.6, 17.8, 0.9, '#7a3a58', '#e0c070', false, 0.66, 0.6);
    put(1.2, 4.2, 22.5, 1.4, '#86582c', '#d8d0b8', true, 0.95, 0.7); put(21.3, 0.6, 21.6, -1.9, '#2c6a5c', '#d8a438', true, 1.0, 1); put(21.3, 0.6, 18.2, -1.4, '#8a3a2c', '#e8e0c8', true, 0.95, 1);
    put(1.7, 4, -18.4, 0.9, '#5a4a7a', '#e8e0c8', false, 0.95, 0.3); put(2.6, 4, -18.5, 0.5, '#8a3a2c', '#e8c060', false, 0.62, 1);
    put(22.4, 4, -18.4, -0.6, '#3a5a80', '#d8a438', true, 1.0, 0.3);
    // ゴールの先の、次の一本
    B.add('paint', ...vine([[22.4, 4, -14.6], [22.5, 4.35, -14.4], [22.3, 4.6, -14.1], [22.6, 4.7, -13.6]], 0.07, 0.02, '#c89068'), at(ball(0.16, 8, 5), '#a8c844', [22.3, 4.75, -14.2], [0, 0, 0.5], [1.3, 0.25, 0.8]));
    anim.push((t) => { for (const [m, y, work, ph] of folk) { const a = Math.sin(t * 3 * work + ph); m.position.y = y + Math.max(0, a) * 0.04 * work; m.rotation.x = 0.12 * work * (0.5 + 0.5 * a); } });

    // ── 小ネタ
    // 岩の上のカエル。近づくと跳ねる
    const frog = (x, y, z, leaf) => {
      const g = new THREE.Group(), l = [at(ball(0.26, 10, 8), '#8ab830', [0, 0.18, 0], [0, 0, 0], [1, 0.75, 1.2])];
      for (const d of [-1, 1]) l.push(at(ball(0.09, 8, 6), '#c8e060', [d * 0.13, 0.38, 0.17]), at(ball(0.045, 6, 4), '#101808', [d * 0.14, 0.4, 0.25]), at(ball(0.13, 7, 5), '#6a9424', [d * 0.24, 0.08, -0.14], [0, d * 0.5, 0], [0.8, 0.5, 1.4]));
      if (leaf) l.push(bar([0.2, 0.2, 0.2], [0.14, 0.95, 0], 0.022, '#5a7a20'), at(ball(0.55, 12, 6), '#4a9a34', [0.05, 0.98, 0], [0.15, 0, -0.18], [1, 0.22, 0.85]));
      g.add(joined(l, M.paint())); g.position.set(x, y, z); g.rotation.y = 0.8; add(g); return g;
    };
    const f1 = frog(1.3, -0.5, 27.6, false), f2 = frog(21.6, -0.6, 9.4, true);
    B.add('stone', rock(1.3, -1.4, 27.6, 0.8, 0.9, 0.8, 301), rock(21.7, -2.0, 9.4, 0.8, 1.4, 0.8, 302), ...[0, 1, 2, 3, 4].flatMap((i) => [rock(1.3, -4 - i * 2.6, 27.6, 1 + i * 0.12, 2, 1 + i * 0.12, 303 + i * 2), rock(21.8, -4.4 - i * 2.6, 9.5, 1 + i * 0.14, 1.8, 1 + i * 0.14, 304 + i * 2)]));
    let jump = -9;
    anim.push((t, w) => {
      if (Math.hypot(w.ball.x - 1.3, w.ball.z - 27.6) < 4.2 && t - jump > 3) jump = t;
      const a = t - jump; f1.position.y = -0.5 + (a < 0.6 ? Math.sin(a / 0.6 * Math.PI) * 1.1 : 0);
      f2.visible = sky.rain > 0.25; f2.rotation.z = Math.sin(t * 2.2) * 0.08;
    });
    // 竿のカタツムリ
    { const l = [at(ball(0.13, 10, 8), '#c8884a', [11.05, 1.34, 22.6]), at(new THREE.TorusGeometry(0.08, 0.03, 6, 12), '#8a5424', [11.18, 1.34, 22.6], [0, Math.PI / 2, 0]), at(ball(0.07, 8, 6), '#d8c0a0', [11.05, 1.24, 22.8], [0, 0, 0], [0.8, 0.7, 2.2])]; B.add('paint', ...l, bar([11.0, 1.3, 22.95], [10.92, 1.48, 23.02], 0.012, '#8a6a4a'), bar([11.1, 1.3, 22.95], [11.18, 1.48, 23.02], 0.012, '#8a6a4a')); }
    // サイチョウ。村を過ぎると木立から飛び立つ
    const bird = new THREE.Group(), wings = [];
    bird.add(joined([at(ball(0.34, 10, 8), '#1e1c20', [0, 0, 0], [0, 0, 0], [0.8, 0.8, 1.7]), at(ball(0.2, 8, 6), '#f0e8d0', [0, 0.2, 0.62]), at(new THREE.ConeGeometry(0.12, 0.75, 7), '#f0b020', [0, 0.14, 1.05], [Math.PI / 2 + 0.25, 0, 0]), at(box(0.12, 0.1, 0.4), '#e89018', [0, 0.36, 0.85]), at(box(0.34, 0.05, 0.9), '#f0e8d0', [0, 0, -0.95]), at(box(0.36, 0.06, 0.25), '#1e1c20', [0, 0, -1.05])], M.paint()));
    for (const d of [-1, 1]) { const w2 = new THREE.Group(); w2.add(joined([at(box(1.3, 0.05, 0.6), '#1e1c20', [d * 0.7, 0, 0]), at(box(1.25, 0.055, 0.16), '#f0e8d0', [d * 0.7, 0, -0.14])], M.paint())); wings.push([w2, d]); bird.add(w2); }
    add(bird); let fly = -1;
    anim.push((t, w) => {
      if (fly < 0 && w.ball.x > 9 && w.ball.z < 21 && w.ball.z > 14) fly = t;
      if (fly >= 0 && t - fly > 14) fly = -1;
      const a = fly < 0 ? 0 : t - fly;
      bird.position.set(13.5 + a * 0.3, 1.1 + Math.min(3.5, a * 1.6), 27.5 - a * 2.6); bird.rotation.y = fly < 0 ? 0.6 : Math.PI - 0.12;
      for (const [w2, d] of wings) w2.rotation.z = fly < 0 ? -d * 1.25 : d * Math.sin(t * 9) * 0.55;
    });
    B.add('bark', ...vine([[13.5, 0, 27.5], [14.3, 0.75, 27.5]], 0.1, 0.07, '#c89068'), bar([12.8, 0.72, 27.5], [14.4, 0.8, 27.5], 0.09, '#a8745a'));

    // ── 樹冠をまとめて描く
    { const card = new THREE.PlaneGeometry(1, 1), parts = [], q2 = rng(61);
      for (let i = 0; i < 16; i++) { const y = q2() * 2 - 1, a = q2() * TAU, s2 = Math.sqrt(1 - y * y), g2 = card.clone().applyMatrix4(place([Math.cos(a) * s2 * 0.6, y * 0.42, Math.sin(a) * s2 * 0.6], [-0.9 + q2() * 0.8, q2() * TAU, (q2() - 0.5)], 0.95)); const N = g2.attributes.normal; for (let k = 0; k < N.count; k++) N.setXYZ(k, Math.cos(a) * s2, y * 0.6 + 0.6, Math.sin(a) * s2); parts.push(g2); }
      const geo = mergeGeometries(parts), m = std({ map: pic('leaves'), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
      // 裏から見た葉も、同じ向きの明るさにする
      m.onBeforeCompile = (s2) => { s2.fragmentShader = s2.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.2;'); };
      const im = new THREE.InstancedMesh(geo, m, crowns.length);
      crowns.forEach(([x, y, z, s2, c], i) => { im.setMatrixAt(i, place([x, y, z], [0, q2() * TAU, 0], [s2 * 1.25, s2, s2 * 1.25])); im.setColorAt(i, col.set(c).multiplyScalar(1.25)); });
      im.castShadow = true; im.userData.fx = true; add(im); }
    B.flush(group, { paint: M.paint(), soft: M.soft(), bark: M.bark(), stone: M.stone(), glow: M.glow() });

    // ── 谷の霧
    const mt = canvasTex(256, (g, s) => { const q2 = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q2.addColorStop(0, 'rgba(255,255,255,.9)'); q2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q2; g.fillRect(0, 0, s, s); });
    const gold = lin('#ffc878'), mists = [], mm = new THREE.SpriteMaterial({ map: mt, color: '#f0f4ec', transparent: true, opacity: 0.3, depthWrite: false });
    for (let i = 0; i < 28; i++) { const s2 = fx(new THREE.Sprite(mm)); const x = -18 + r() * 56, z = -52 + r() * (i < 34 ? 30 : 100); s2.position.set(x, -5 - (i % 3) * 3.2 + r() * 1.2, z); s2.scale.set(6 + r() * 8, 1.8 + r() * 1.6, 1); add(s2); mists.push([s2, x, r() * 6]); }
    anim.push((t) => { mm.color.set('#f0f4ec').lerp(gold, sky.gold); mm.opacity = 0.1 + 0.14 * ease(1.5, 4, sky.phase); for (const [s2, x, ph] of mists) s2.position.x = x + Math.sin(t * 0.08 + ph) * 2.5; });

    // 谷に横たわる霧の層。深いほど濃い
    const layers = [[-4.6, 0.13], [-8.4, 0.24], [-11.2, 0.3]].map(([y, op], n) => {
      const tx = canvasTex(256, (g, s) => { const q3 = rng(90 + n * 7); g.clearRect(0, 0, s, s); for (let i = 0; i < 14; i++) { const x = q3() * s, yy = q3() * s, R = 16 + q3() * 34; wrap(s, x, yy, (a, b) => { const gr = g.createRadialGradient(a, b, 0, a, b, R); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(a - R, b - R, R * 2, R * 2); }); } });
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2.4, 3.4);
      const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(90, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: op, depthWrite: false })));
      m.position.set(8, y, -1); add(m); return [m.material, tx, op, n];
    });
    anim.push((t) => { for (const [m, tx, op, n] of layers) { m.color.set('#dce8e4').lerp(gold, sky.gold); m.opacity = op * (0.45 + 0.55 * ease(1.2, 3, sky.phase)) * (1 - 0.35 * sky.gold); tx.offset.set(t * 0.006 * (n + 1), -t * 0.004); } });

    // 滝つぼの水煙
    const sm = new THREE.SpriteMaterial({ map: mt, color: '#f4fcff', transparent: true, opacity: 0.6, depthWrite: false }), smoke = [];
    for (let i = 0; i < 12; i++) { const [x, z] = i < 8 ? [21.8, -6.4] : [-1.8, -12], m = fx(new THREE.Sprite(sm)); add(m); smoke.push([m, x + (r() - 0.5) * 1.6, z + (r() - 0.5) * 3.4, r()]); }
    anim.push((t) => { for (const [m, x, z, ph] of smoke) { const k = (ph + t * 0.35) % 1; m.position.set(x, RIVER + 2 + k * 4.5, z); m.scale.setScalar(1.4 + k * 3.4); } });

    // ── 雨
    const nr = 1800, rp = new Float32Array(nr * 6), rs = Array.from({ length: nr }, () => [r() * 30 - 15, r() * 16, r() * 30 - 15, 0.8 + r() * 0.4]);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    const rain = fx(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#c8dcec', transparent: true, opacity: 0, depthWrite: false }))); rain.frustumCulled = false; add(rain);
    // 雨粒が跳ねる床: [x0, x1, z0, z1, y]
    const WET = [[0, 6, 34, 42, 0], [2, 11, 17, 24, 0.6], [16, 22, 15, 23, 0.6], [18.2, 19.8, 3.4, 15.3, 0.62], [17.4, 20.6, -1, 2.4, 0.62], [17, 21, -11, -2, 0.62], [17, 22, -14, -11, 0.02], [4, 17, -13.4, -12.2, 0.4], [1, 4, -14, -11, 0.02]];
    const ns = 260, drops = Array.from({ length: ns }, (_, i) => { const [x0, x1, z0, z1, y] = WET[i % WET.length]; return [x0 + r() * (x1 - x0), y + 0.03, z0 + r() * (z1 - z0), r()]; });
    const rings = fx(new THREE.InstancedMesh(new THREE.RingGeometry(0.8, 1, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e4f2ff', transparent: true, opacity: 0, depthWrite: false }), ns)); rings.frustumCulled = false; add(rings);
    anim.push((t) => {
      rings.visible = sky.rain > 0.1; if (!rings.visible) return;
      rings.material.opacity = 0.4 * sky.rain;
      drops.forEach(([x, y, z, ph], i) => { const k = (t * 2.2 + ph) % 1; rings.setMatrixAt(i, place([x, y, z], null, 0.03 + k * 0.12)); });
      rings.instanceMatrix.needsUpdate = true;
    });
    anim.push((t, w) => {
      rain.visible = sky.rain > 0.03; if (!rain.visible) return;
      rain.material.opacity = 0.28 * sky.rain * (1 - 0.75 * sky.cave);
      const b = w.ball;
      rs.forEach(([x, y, z, v], i) => { const yy = b.y - 5 + ((y - t * 17 * v) % 16 + 16) % 16; rp.set([b.x + x, yy, b.z + z, b.x + x + 0.42 * v, yy + 1.1 * v, b.z + z - 0.1], i * 6); });
      rg.attributes.position.needsUpdate = true;
    });

    // ── 雨上がりの虹と蛍
    const bow = fx(new THREE.Mesh(new THREE.RingGeometry(13.2, 14, 90, 1, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 p;uniform float k;void main(){float u=(length(p)-13.2)/.8;vec3 c=clamp(abs(fract(vec3((1.-u)*.78)+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);float a=sin(u*3.1416)*smoothstep(0.,4.,p.y);gl_FragColor=vec4(mix(c,vec3(1.),.25)*a*k*.45,1.);}' })));
    bow.position.set(9, -4, -27); bow.rotation.y = 0.12; bow.renderOrder = 4; add(bow);
    anim.push(() => { bow.material.uniforms.k.value = sky.gold; bow.visible = sky.gold > 0.02; });
    const nl = 90, lp = new Float32Array(nl * 3), ls = Array.from({ length: nl }, () => [r() * 22 + 1, -1 + r() * 8, -22 + r() * 14, r() * 6]);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    const flies = fx(new THREE.Points(lg, new THREE.PointsMaterial({ size: 0.16, color: new THREE.Color(2.4, 2.0, 0.6), transparent: true, depthWrite: false }))); flies.frustumCulled = false; add(flies);
    anim.push((t) => { flies.visible = sky.gold > 0.1; flies.material.opacity = sky.gold; ls.forEach(([x, y, z, ph], i) => lp.set([x + Math.sin(t * 0.5 + ph) * 0.8, y + Math.sin(t * 0.9 + ph * 2) * 0.4, z + Math.cos(t * 0.4 + ph) * 0.8], i * 3)); lg.attributes.position.needsUpdate = true; });
  },
};
