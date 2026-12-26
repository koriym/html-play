// 「目をとじると花がひらく」の見た目。黒い側も色で作り、木炭の黒は画面全体の効果が色を抜いて出す
import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const P = globalThis.KatamukiRedon;
const TAU = Math.PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V3(0, 1, 0), Z = V3(0, 0, 1);
const EYE_DIR = V3(1, 0.98, 1).normalize();
const FACE = new THREE.Quaternion().setFromUnitVectors(Z, EYE_DIR);
const FLAT = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -Math.PI / 2);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const S = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const jitter = (r, hex, h = 0.02, s = 0.08, l = 0.07) => '#' + new THREE.Color(hex).offsetHSL((r() - 0.5) * h * 2, (r() - 0.5) * s * 2, (r() - 0.5) * l * 2).getHexString();
const cache = new Map();
const once = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));
const fx = (o) => { o.userData.fx = true; return o; };

// ───── 紙と粉の絵
const tile = (g, s, x, y, r, f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) if (x + ox > -r && x + ox < s + r && y + oy > -r && y + oy < s + r) f(x + ox, y + oy); };
// 木炭: 紙の粒の上に、こすった跡と細い線
const coalTex = canvasTex(512, (g, s) => {
  const r = rng(3); g.fillStyle = '#dedede'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, w = 20 + r() * 70, k = r() < 0.6 ? 60 : 255, a = 0.05 + r() * 0.12; tile(g, s, x, y, w, (px, py) => { g.fillStyle = `rgba(${k},${k},${k},${a})`; g.beginPath(); g.ellipse(px, py, w, w * 0.22, -0.7, 0, TAU); g.fill(); }); }
  for (let i = 0; i < 900; i++) { const x = r() * s, y = r() * s, l = 8 + r() * 26; tile(g, s, x, y, l, (px, py) => { g.strokeStyle = `rgba(30,30,30,${0.1 + r() * 0.25})`; g.lineWidth = 0.6 + r() * 1.2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + l * 0.6, py - l * 0.75); g.stroke(); }); }
  for (let i = 0; i < 9000; i++) { const k = r() < 0.5 ? 40 : 255; g.fillStyle = `rgba(${k},${k},${k},.35)`; g.fillRect(r() * s, r() * s, 1.6, 1.6); }
});
// パステル: 寝かせた棒の幅広い跡と粉
const chalkTex = canvasTex(512, (g, s) => {
  const r = rng(5); g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 700; i++) { const x = r() * s, y = r() * s, l = 14 + r() * 40, a = 0.6 + (r() - 0.5) * 0.5, k = r() < 0.55 ? 255 : 150; tile(g, s, x, y, l, (px, py) => { g.strokeStyle = `rgba(${k},${k},${k},${0.12 + r() * 0.22})`; g.lineWidth = 4 + r() * 10; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py - Math.sin(a) * l); g.stroke(); }); }
  for (let i = 0; i < 7000; i++) { const k = r() < 0.7 ? 255 : 90; g.fillStyle = `rgba(${k},${k},${k},.45)`; g.fillRect(r() * s, r() * s, 1.8, 1.8); }
});
// 1 つのにじみ
const smudgeTex = canvasTex(128, (g, s) => {
  const r = rng(8); g.clearRect(0, 0, s, s);
  for (let i = 0; i < 420; i++) { const a = r() * TAU, d = r() * r() * 56, q = 4 + r() * 12; g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.07})`; g.beginPath(); g.arc(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, q, 0, TAU); g.fill(); }
});
// 花びら。根元が下
const petalTex = canvasTex(128, (g, s) => {
  const r = rng(9); g.clearRect(0, 0, s, s);
  g.beginPath(); g.moveTo(64, 126); g.bezierCurveTo(8, 92, 6, 28, 40, 8); g.quadraticCurveTo(52, 2, 64, 14); g.quadraticCurveTo(76, 2, 90, 8); g.bezierCurveTo(122, 28, 120, 92, 64, 126); g.fillStyle = '#e8e8e8'; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 46; i++) { const x = 10 + r() * 108, k = r() < 0.5 ? 255 : 165; g.strokeStyle = `rgba(${k},${k},${k},.5)`; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(64 + (x - 64) * 0.2, 122); g.quadraticCurveTo(x, 70, x + (r() - 0.5) * 20, 4 + r() * 40); g.stroke(); }
  g.restore();
});
// 木炭の顔をもつ花。花びらの輪と、まるい顔
const faceTex = (closed, seed) => canvasTex(256, (g, s) => {
  const r = rng(seed); g.clearRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + r() * 0.2; g.save(); g.translate(128, 128); g.rotate(a); g.fillStyle = i % 2 ? '#6d6a66' : '#908c85'; g.beginPath(); g.ellipse(0, -90, 20 + r() * 8, 36, 0, 0, TAU); g.fill(); g.strokeStyle = '#1b1a19'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -64); g.lineTo(r() * 8 - 4, -112); g.stroke(); g.restore(); }
  const k = g.createRadialGradient(108, 108, 10, 128, 128, 78); k.addColorStop(0, '#f4efe2'); k.addColorStop(1, '#8b867c'); g.fillStyle = k; g.beginPath(); g.arc(128, 128, 72, 0, TAU); g.fill();
  g.strokeStyle = g.fillStyle = '#161514';
  for (const x of [102, 154]) {
    g.lineWidth = 6;
    if (closed) { g.beginPath(); g.arc(x, 108, 17, 0.25, Math.PI - 0.25); g.stroke(); for (let i = 0; i < 5; i++) { g.lineWidth = 2; g.beginPath(); g.moveTo(x - 14 + i * 7, 122); g.lineTo(x - 17 + i * 8.5, 132); g.stroke(); } }
    else { g.beginPath(); g.moveTo(x - 21, 114); g.quadraticCurveTo(x, 90, x + 21, 114); g.quadraticCurveTo(x, 130, x - 21, 114); g.stroke(); g.beginPath(); g.arc(x, 110, 10, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 5, 103, 5, 5); g.fillStyle = '#161514'; }
  }
  g.lineWidth = 3; g.beginPath(); g.moveTo(128, 112); g.quadraticCurveTo(120, 142, 130, 146); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.moveTo(108, 164); g.quadraticCurveTo(128, closed ? 176 : 168, 150, 162); g.stroke();
  for (let i = 0; i < 1600; i++) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},.22)`; g.fillRect(r() * s, r() * s, 2, 2); }
});
// 沼の底と夢の野の、目をとじた大きな横顔
const sleeperTex = canvasTex(512, (g, s) => {
  const r = rng(14); g.clearRect(0, 0, s, s); g.lineCap = 'round';
  const soft = (x, y, w, h, c) => { g.save(); g.translate(x, y); g.scale(1, h / w); const k = g.createRadialGradient(0, 0, 0, 0, 0, w); k.addColorStop(0, c); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); };
  soft(256, 262, 240, 250, 'rgba(235,228,214,.95)');
  g.strokeStyle = 'rgba(20,18,18,.85)';
  for (const x of [178, 334]) { g.lineWidth = 9; g.beginPath(); g.arc(x, 188, 46, 0.3, Math.PI - 0.3); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(x - 40 + i * 10, 226); g.lineTo(x - 46 + i * 11.5, 248); g.stroke(); } g.lineWidth = 4; g.beginPath(); g.arc(x, 218, 66, 3.75, 5.67); g.stroke(); }
  g.lineWidth = 5; g.beginPath(); g.moveTo(262, 196); g.quadraticCurveTo(234, 316, 272, 328); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(208, 388); g.quadraticCurveTo(238, 370, 256, 382); g.quadraticCurveTo(276, 370, 306, 386); g.quadraticCurveTo(258, 424, 208, 388); g.stroke();
  soft(160, 310, 56, 40, 'rgba(120,70,80,.45)'); soft(356, 310, 56, 40, 'rgba(120,70,80,.45)');
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 5200; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? '30,28,28' : '255,255,255'},.14)`; g.lineWidth = 1.5; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y - 11); g.stroke(); }
});
// 蜘蛛の糸。糸だけ残して抜く
const webTex = canvasTex(512, (g, s) => {
  const r = rng(17); g.clearRect(0, 0, s, s); g.fillStyle = '#4a4648'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(r() * s, r() * s, 7 + r() * 12, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = '#f2eee6';
  const cx = 256, cy = 256;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.lineWidth = 3.2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 380, cy + Math.sin(a) * 380); g.stroke(); }
  for (let d = 26; d < 370; d += 27) { g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, m = a - TAU / 32; if (i) g.quadraticCurveTo(cx + Math.cos(m) * d * 0.9, cy + Math.sin(m) * d * 0.9, x, y); else g.moveTo(x, y); } g.stroke(); }
});

// ───── まとめて置く板
const dummy = new THREE.Object3D(), Q = new THREE.Quaternion(), C = new THREE.Color();
const PLANE = new THREE.PlaneGeometry(1, 1);
function many(geo, mat, list, shadow = false) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((d, i) => {
    dummy.position.set(...d.p); dummy.quaternion.copy(d.q || FACE); if (d.a) dummy.quaternion.multiply(Q.setFromAxisAngle(Z, d.a)); dummy.scale.set(d.w, d.h ?? d.w, d.d ?? d.w); dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, C.set(d.c || '#ffffff'));
  });
  im.computeBoundingSphere(); if (shadow) im.castShadow = true; else fx(im); return im;
}
const cut = (map, k = 'm') => once('cut' + k + map.id, () => new THREE.MeshBasicMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide }));
const mist = (opacity, additive = false) => once('mist' + opacity + additive, () => new THREE.MeshBasicMaterial({ map: smudgeTex, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));

// 花の頭。花びらは根元を中心にそろえ、n は花の向き
function bloom(out, r, p, size, hue, n = V3((r() - 0.3) * 0.9, 0.8, (r() - 0.3) * 0.9), count = 7) {
  const face = new THREE.Quaternion().setFromUnitVectors(Z, n.clone().normalize());
  for (let ring = 0; ring < 2; ring++) {
    const k = ring ? 0.62 : 1;
    for (let i = 0; i < count; i++) {
      const a = (i + ring * 0.5) / count * TAU + r() * 0.3, q = face.clone().multiply(Q.setFromAxisAngle(Z, a)).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), 0.3 + ring * 0.45));
      const at = V3(0, size * k * 0.5, 0).applyQuaternion(q).add(V3(...p));
      out.petals.push({ p: [at.x, at.y, at.z], w: size * k * (0.75 + r() * 0.3), h: size * k, c: jitter(r, ring ? '#' + new THREE.Color(hue).lerp(C.set('#fff0c0'), 0.35).getHexString() : hue), q });
    }
  }
  out.hearts.push({ p: [p[0], p[1] + 0.03, p[2]], w: size * 0.26, c: pick(r, ['#f7c531', '#3b1d52', '#e8641e']) });
}
const HUES = ['#e8432a', '#f28c28', '#f7c531', '#2450c8', '#7b3fb8', '#e65c9c', '#1ea6b4', '#fff0d8'];
function bouquet(out, r, c, rx, ry, rz, n, hues, size = 0.55) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()), x = c[0] + Math.cos(a) * d * rx, z = c[2] + Math.sin(a) * d * rz, y = c[1] + (1 - d * d) * ry * (0.4 + r() * 0.6);
    bloom(out, r, [x, y, z], size * (0.55 + r() * 0.8), pick(r, hues));
    for (let k = 0; k < 3; k++) out.leaves.push({ p: [x + (r() - 0.5), y - 0.3 - r() * 0.5, z + (r() - 0.5)], w: size * 0.5, h: size * 1.3, c: jitter(r, pick(r, ['#1f7a54', '#2f9a78', '#17506a', '#86a832'])), a: r() * TAU });
    out.stems.push({ p: [x + (c[0] - x) * 0.25, y - (y - c[1] + 1) / 2, z + (c[2] - z) * 0.25], w: 0.05, h: y - c[1] + 1, d: 0.05, c: '#2a6a48', q: new THREE.Quaternion().setFromUnitVectors(Y, V3((x - c[0]) * 0.5, y - c[1] + 1, (z - c[2]) * 0.5).normalize()) });
  }
}
const sprigs = () => ({ petals: [], hearts: [], leaves: [], stems: [] });
function plant(out, group) {
  if (out.petals.length) group.add(many(PLANE, cut(petalTex), out.petals), many(once('heart', () => new THREE.IcosahedronGeometry(0.5, 1)), once('heartm', () => new THREE.MeshBasicMaterial()), out.hearts));
  if (out.leaves.length) group.add(many(PLANE, cut(petalTex), out.leaves));
  if (out.stems.length) group.add(many(once('stem', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 5)), once('stemm', () => new THREE.MeshBasicMaterial()), out.stems));
}

// ───── 床・壁
const FLOORS = { main: ['#aaa49a', '#a39d94'], petal: ['#5a3f8e', '#543a86'], leaf: ['#ffffff', '#ffffff'], cloud: ['#7a66a8', '#725ea0'] };
const mat = (name) => once('mat' + name, () => {
  if (name === 'web') return new THREE.MeshStandardMaterial({ map: webTex, alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide, emissive: lin('#ffffff'), emissiveMap: webTex, emissiveIntensity: 0.12 });
  const night = name === 'main' || name === 'floor', map = night ? coalTex : chalkTex;
  return new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.96, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: night ? 0.015 : 0.06, side: THREE.DoubleSide });
});
const sideMat = (name) => once('side' + name, () => {
  const night = name === 'main' || name === 'floor' || name === 'web';
  return new THREE.MeshStandardMaterial({ map: night ? coalTex : chalkTex, color: { petal: '#c0487a', bloom: '#c03a5a', wings: '#1c1440', shell: '#e09a8a', cloud: '#e8a048' }[name] || '#4a4648', roughness: 1, side: THREE.DoubleSide });
});
const tone = (a, b, k) => '#' + new THREE.Color(a).lerp(C.set(b), clamp(k)).getHexString();
const wob = (x, z) => Math.sin(x * 2.3 + Math.sin(z * 1.7) * 1.6) * Math.cos(z * 2.1 - x * 0.8);
function paint(s, u, v, p) {
  const [x, , z] = p, n = wob(x, z);
  if (s.skin === 'bloom') {
    const h = P.bloom, a = Math.atan2(z - h.z, x - h.x), d = Math.hypot(x - h.x, z - h.z) / h.r, lobe = Math.abs(Math.sin(a * 4));
    const base = d < 0.2 ? '#f7b52a' : tone(tone('#4a1f6a', '#b0285a', (d - 0.2) * 2.4), '#f0683a', (d - 0.62) * 3);
    return tone(base, lobe < 0.22 && d > 0.22 ? '#f8b8a0' : n > 0 ? '#d84a7a' : '#3a2a78', lobe < 0.22 ? 0.75 : Math.abs(n) * 0.3);
  }
  if (s.skin === 'wings') {
    const e = Math.abs(v - 0.5) * 2, band = Math.sin(u * Math.PI * 5);
    return e > 0.7 ? (Math.sin(u * 52) > 0.3 ? '#fff0c8' : '#160e30') : e < 0.18 ? '#241650' : tone(band > 0 ? '#1b46c8' : '#7a2aa8', '#18a0b8', n * 0.6 + e * 0.5);
  }
  if (s.skin === 'shell') {
    const h = P.shell, dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), k = Math.sin(a * 3 - d * 1.9);
    return d < 1 ? '#fff0d8' : tone(k > 0.25 ? '#b0567a' : k > -0.4 ? '#7a4a86' : '#e89878', '#5c3a80', n * 0.35);
  }
  return '#ffffff';
}
function sheet(s, kit) {
  if (s.skin !== 'web') return null;
  return sheetMesh(s, mat('web'), sideMat('web'), kit.anim, 0.05);
}

// ───── 低い壁と高い壁
function rails(list, kit) {
  const g = new THREE.Group(), r = rng(43), dab = [], M = new THREE.Matrix4();
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), phys({ map: chalkTex, roughness: 0.9 }), list.length);
  list.forEach((q, i) => {
    const u = V3(...q.u), v = V3(...q.v), w = V3(...q.w), mid = V3(...q.c), night = q.c[0] > 3, web = night && q.e[1] > 0.5;
    const flat = web ? 0.06 : 1, lift = web ? q.e[1] * 0.92 : 0;
    M.makeBasis(u.clone().multiplyScalar(q.e[0]), v.clone().multiplyScalar(q.e[1] * flat), w.clone().multiplyScalar(q.e[2] * (web ? 0.7 : 1))).setPosition(mid.clone().addScaledVector(v, lift));
    im.setMatrixAt(i, M); im.setColorAt(i, C.set(night ? (web ? '#d8d2c6' : '#35312f') : pick(r, ['#e8a030', '#d84a6a', '#8a48b8', '#1f8fae'])));
    for (let n = 0; n < q.e[0] * 7; n++) {
      const a = r() * 2 - 1, at = mid.clone().addScaledVector(u, a * q.e[0]).addScaledVector(v, q.e[1] + (web ? 0 : 0.03));
      dab.push({ p: [at.x, at.y, at.z], w: 0.16 + r() * 0.14, c: night ? jitter(r, '#cfc8ba', 0, 0, 0.1) : jitter(r, pick(r, ['#ffd060', '#ff8a70', '#c890f0', '#70d0d8', '#fff2d8']), 0.02, 0.05, 0.05) });
      if (web && r() < 0.35) for (let k = 0; k < 6; k++) { const t = mid.clone().addScaledVector(u, a * q.e[0]).addScaledVector(v, -q.e[1] + 0.2 + k * q.e[1] * 0.3); dab.push({ p: [t.x, t.y, t.z], w: 0.07, c: '#b8b2a6' }); }
    }
  });
  im.castShadow = im.receiveShadow = true; im.computeBoundingSphere();
  g.add(im, many(once('dot', () => new THREE.IcosahedronGeometry(0.5, 0)), once('dotm', () => new THREE.MeshBasicMaterial()), dab));
  return g;
}
// 開いた縁には、白墨 (夜) と明るい粉 (昼) の線を引く
function edges(kit) {
  const r = rng(31), list = [];
  const along = (a, b) => {
    const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), n = Math.max(1, Math.round(len / 0.24)), night = a[0] > 3;
    const q = new THREE.Quaternion().setFromUnitVectors(V3(1, 0, 0), d.normalize()).multiply(FLAT);
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; list.push({ p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.022, a[2] + (b[2] - a[2]) * k], w: 0.3 + r() * 0.14, h: 0.07 + r() * 0.05, c: night ? '#f4efe2' : pick(r, ['#ffd68a', '#ffab90', '#ffe8c8']), q }); }
  };
  for (const w of kit.lv.walls) if (w.open) along(w.a, w.b);
  for (const s of kit.lv.sheets) {
    const W = s.nu + 1;
    if (s.skin === 'web') continue;
    for (let i = 0; i < s.nu; i++) for (const j of s.round ? [s.nv] : [0, s.nv]) along(s.pts[j * W + i], s.pts[j * W + i + 1]);
  }
  kit.group.add(many(PLANE, once('edge', () => new THREE.MeshBasicMaterial({ map: smudgeTex, alphaTest: 0.12, side: THREE.DoubleSide, color: '#ffffff' })), list));
}

// ───── 地面。はるか下の黒い野と、色の空
const groundU = { time: { value: 0 }, dusk: { value: 0 }, eye: { value: new THREE.Vector2() } };
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
// 盤は玉を中心に動くので、絵の座標は面の座標で取る (org は寝かせた板の中心)
const WORLD_V = 'uniform vec3 org;varying vec3 w;void main(){w=vec3(position.x+org.x,org.y,org.z-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function ground(kit) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...groundU, org: { value: V3(-12, -3.05, 4) } }, transparent: true, vertexShader: WORLD_V, fragmentShader: `varying vec3 w;uniform float time,dusk;uniform vec2 eye;${NOISE}
    void main(){
      vec2 p=w.xz; float n=fbm(p*.16), m=fbm(p*.11+31.);
      float day=smoothstep(7.,-3.,p.x+(n-.5)*9.);
      vec2 st=vec2((p.x+p.y)*.22+fbm(p*.3)*1.5,(p.x-p.y)*1.6);
      float smear=fbm(st);
      vec3 night=vec3(.085+.3*smoothstep(.36,.72,smear)*smoothstep(.26,.66,n)+.11*(fbm(p*.7)-.5));
      night+=.1*step(.72,vn(st*vec2(3.,5.)));
      night+=.2*step(.8,vn(vec2((p.x+p.y)*7.,(p.x-p.y)*1.1)))*smoothstep(.4,.7,fbm(p*.23+5.));
      vec2 q=p+vec2(fbm(p*.2+time*.02),fbm(p*.2+9.))*5.;
      float a=fbm(q*.14), b=fbm(q*.21+7.);
      vec3 c=mix(vec3(.17,.22,.46),vec3(.42,.30,.54),smoothstep(.34,.62,a));
      c=mix(c,vec3(.80,.53,.55),smoothstep(.5,.72,b));
      c=mix(c,vec3(.88,.71,.44),smoothstep(.6,.8,a*b*2.));
      c=mix(c,vec3(.24,.50,.56),smoothstep(.54,.74,m));
      vec3 e=mix(vec3(.40,.25,.46),vec3(.84,.46,.30),smoothstep(.3,.65,a));
      e=mix(e,vec3(.95,.76,.46),smoothstep(.48,.74,b));
      e=mix(e,vec3(.94,.87,.76),smoothstep(.55,.78,m));
      c=mix(c,e,dusk);
      float stroke=vn(vec2((p.x-p.y)*5.+fbm(p)*3.,(p.x+p.y)*1.3));
      c*=.88+.24*stroke;
      c=mix(c,vec3(.93,.86,.76),smoothstep(.62,.9,vn(vec2((p.x-p.y)*9.,(p.x+p.y)*2.5))*vn(p*.8+3.)*1.5)*.45);
      vec3 col=mix(night,c,day);
      col+=(h(floor(p*13.))-.5)*.09;
      float away=dot(p-eye,vec2(-.707));
      gl_FragColor=vec4(pow(max(col,0.),vec3(2.2)),1.-dusk*smoothstep(13.,30.,away+(n-.5)*14.));
    }` });
  const plane = fx(new THREE.Mesh(new THREE.PlaneGeometry(190, 190), m));
  plane.rotation.x = -Math.PI / 2; plane.position.set(-12, -3.05, 4); plane.renderOrder = -2; kit.group.add(plane);
}
function sea(kit) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...groundU, org: { value: V3(-45, 4.6, -15) } }, transparent: true, vertexShader: WORLD_V, fragmentShader: `varying vec3 w;uniform float time,dusk;${NOISE}
    void main(){
      vec2 p=w.xz; float n=fbm(p*.3+vec2(time*.05,0.));
      float wave=sin((p.x-p.y)*1.5+fbm(p*.5)*5.+time*.7);
      vec3 c=mix(vec3(.04,.12,.46),vec3(.05,.42,.7),smoothstep(.3,.7,n));
      c=mix(c,vec3(.2,.72,.68),smoothstep(.55,.75,fbm(p*.22+4.))*.8);
      float dash=step(.62,vn(vec2((p.x-p.y)*.9+time*.3,(p.x+p.y)*5.)));
      c=mix(c,vec3(.72,.86,.95),smoothstep(.55,.95,wave)*dash*.75);
      c=mix(c,vec3(1.,.74,.3),step(.8,vn(vec2((p.x-p.y)*1.3,(p.x+p.y)*6.-time)))*smoothstep(.45,.7,fbm(p*.17+11.)));
      c=mix(c,vec3(.75,.35,.45),dusk*.5);
      vec2 d=abs(p-vec2(-45.,-15.))/vec2(21.,19.);
      float a=smoothstep(1.,.62,max(d.x,d.y)+(fbm(p*.25)-.5)*.6);
      gl_FragColor=vec4(pow(c,vec3(2.2)),a);
    }` });
  const plane = fx(new THREE.Mesh(new THREE.PlaneGeometry(52, 48), m));
  plane.rotation.x = -Math.PI / 2; plane.position.set(-45, 4.6, -15); kit.group.add(plane);
}

// ───── 黒い夜の住人
function night(kit) {
  const r = rng(51), g = kit.group, G = kit.ground;
  const heads = [[], [], []], stalks = [], leaves = [];
  const flower = (x, z, top, size, kind) => {
    heads[kind].push({ p: [x, top, z], w: size, a: (r() - 0.5) * 0.5 });
    stalks.push({ p: [x, (top + G) / 2, z], w: 0.09, h: top - G, d: 0.09, c: '#4a4644', q: Q.identity().clone() });
    for (let i = 0; i < 3; i++) leaves.push({ p: [x + (r() - 0.5) * 0.5, G + (top - G) * (0.2 + r() * 0.6), z + (r() - 0.5) * 0.5], w: 0.25, h: 0.8, c: '#55514d', a: (r() < 0.5 ? 1 : -1) * (0.7 + r()) });
  };
  // 黒い丘と沼の顔の花。道より奥は高く、手前は低く
  for (const [x, z, y, s, k] of [[33, 32.6, 1.7, 1.5, 0], [28.6, 33.4, 1.2, 1.1, 1], [24, 33.2, 1.9, 1.8, 0], [18.4, 33.6, 0.8, 1.2, 2], [9, 38, 0.6, 1.4, 1], [8.4, 31, 1.4, 1.9, 0], [8, 26.5, -0.1, 1.2, 2], [7.2, 22, 1.1, 1.5, 1], [17.8, 29, -1.7, 1.2, 0], [18.2, 24, -1.9, 1, 1], [6.6, 16, 0.4, 1.3, 2], [30, 42, -1.2, 1.1, 2], [21, 41.4, -1.5, 1.4, 0], [6, 11, 1.6, 1.6, 1], [7, 4, 3.4, 1.4, 0], [19.5, -2, 5.4, 1.2, 2], [8, -7, 7.4, 1.8, 1]]) flower(x, z, y, s, k);
  for (let i = 0; i < 40; i++) { const x = 4 + r() * 8, z = 2 + r() * 40; flower(x - 2.5 * r(), z, G + 0.3 + r() * 1.2, 0.35 + r() * 0.5, Math.floor(r() * 3)); }
  const tex = [faceTex(false, 1), faceTex(true, 2), faceTex(false, 7)];
  const faces = heads.map((list, k) => many(PLANE, cut(tex[k], 'f' + k), list));
  g.add(...faces, many(once('stem', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 5)), phys({ roughness: 1 }), stalks), many(PLANE, cut(petalTex), leaves));
  // 枯れた木
  const bough = [];
  const limb = (a, dir, len, thick, depth) => {
    const b = a.clone().addScaledVector(dir, len), m = a.clone().add(b).multiplyScalar(0.5);
    bough.push({ p: [m.x, m.y, m.z], w: thick, h: len * 1.05, d: thick, c: '#1d1b1a', q: new THREE.Quaternion().setFromUnitVectors(Y, dir) });
    if (depth) for (let i = 0; i < 2; i++) limb(b, dir.clone().add(V3((r() - 0.5) * 1.5, r() * 0.3, (r() - 0.5) * 1.5)).normalize(), len * 0.72, thick * 0.62, depth - 1);
  };
  for (const [x, z, k] of [[29, 30, 1.5], [20, 30.5, 1.2], [6, 35, 1.4], [4.5, 24, 1.1], [15, 6, 1.3], [20, 9, 1], [36, 30, 1.2], [5, -10, 2.2], [17, -8, 1.8]]) limb(V3(x, G, z), V3((r() - 0.5) * 0.2, 1, (r() - 0.5) * 0.2).normalize(), 1.4 * k, 0.24 * k, 4);
  g.add(many(once('bough', () => new THREE.CylinderGeometry(0.32, 0.5, 1, 6)), phys({ roughness: 1 }), bough, true));
  // 沼に眠る大きな顔と、水の輪
  const sleeper = fx(new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: sleeperTex, transparent: true, depthWrite: false, opacity: 0.85 })));
  sleeper.position.set(17.6, G + 0.06, 25.5); sleeper.rotation.set(-Math.PI / 2, 0, 0.75); g.add(sleeper);
  const rings = [];
  for (let i = 0; i < 46; i++) { const x = 5 + r() * 17, z = 18 + r() * 19; for (let k = 0; k < 3; k++) rings.push({ p: [x, G + 0.03 + i * 0.0004, z], w: 0.4 + k * 0.5 + r() * 0.3, c: '#8c877e', q: FLAT }); }
  g.add(many(new THREE.RingGeometry(0.96, 1, 28), once('ripple', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false })), rings));
  // こすった跡の霧と、漂う粉
  const fog = [], dust = [];
  for (let i = 0; i < 70; i++) fog.push({ p: [2 + r() * 34, G + 0.4 + r() * 0.5, -4 + r() * 48], w: 3 + r() * 5, h: 1 + r() * 1.5, c: pick(r, ['#8d8780', '#3c3a3c', '#b4aca0']), q: FLAT });
  for (let i = 0; i < 700; i++) dust.push({ p: [4 + r() * 32, -1.5 + r() * 9 * r(), r() * 42], w: 0.03 + r() * 0.07, c: '#c8c2b6' });
  g.add(many(PLANE, mist(0.35), fog), many(PLANE, cut(smudgeTex, 'dust'), dust));
  // 白い蛾
  const wing = [], at = [[30.5, 2.2, 34.5], [14, 1.2, 30], [10.6, 2.6, 18], [14.8, 8.4, -5]];
  for (let k = 0; k < at.length; k++) {
    const moth = new THREE.Group(), w = [-1, 1].map((s) => { const m = many(PLANE, cut(petalTex), [{ p: [0, 0.3, 0], w: 0.45, h: 0.6, c: '#e8e2d4', q: Q.identity().clone() }]); const o = new THREE.Group(); o.add(m); o.rotation.z = -s * 1.2; moth.add(o); return o; });
    moth.position.set(...at[k]); moth.quaternion.copy(FACE); g.add(moth); wing.push({ moth, w });
  }
  kit.anim.push((t) => wing.forEach(({ moth, w }, k) => { const f = Math.sin(t * 9 + k) * 0.45; w[0].rotation.z = 1.1 + f; w[1].rotation.z = -1.1 - f; moth.position.y = at[k][1] + Math.sin(t * 1.3 + k * 2) * 0.3; }));
  // 隅で泣いている小さな蜘蛛
  const cry = spiderBody(0.34, true); cry.position.set(36.3, 0.3, 34.3); g.add(cry);
  const tear = fx(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#dfe8f0' }))); g.add(tear);
  kit.anim.push((t) => { const u = (t * 0.6) % 1; tear.position.set(36.52, 0.45 - u * u * 0.7, 34.55); tear.scale.setScalar(u < 0.9 ? 1 : 0); });
  // まぶたの門: 通路の奥に眠る大きな頭と、まつげの弧
  const head = new THREE.Group(); head.position.set(3.2, 6.2, -9.5); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 28), new THREE.MeshStandardMaterial({ map: coalTex, color: '#d8c8b8', roughness: 1 })); skull.scale.set(1, 1.18, 0.92); skull.castShadow = true; head.add(skull);
  const mask = fx(new THREE.Mesh(new THREE.PlaneGeometry(5, 5.4), new THREE.MeshBasicMaterial({ map: sleeperTex, transparent: true, depthWrite: false })));
  mask.quaternion.copy(FACE); mask.position.copy(EYE_DIR).multiplyScalar(2.75); head.add(mask);
  const lash = [];
  for (const [x, rad] of [[4.4, 3], [2.8, 3.3], [1.2, 3]]) for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, z = -2 - Math.cos(a) * rad, y = P.air + Math.sin(a) * rad * 0.75 - 0.6; if (z < -0.5) lash.push({ p: [x, y, z], w: 0.16, h: 0.7 + Math.sin(a * 9) * 0.15, c: '#141214', a: Math.cos(a) * -1.1 }); }
  g.add(many(PLANE, cut(petalTex), lash));
}
function spiderBody(R, sad) {
  const g = new THREE.Group(), black = once('spiderm', () => new THREE.MeshStandardMaterial({ color: '#161314', roughness: 0.9, map: coalTex }));
  const body = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), black); body.position.y = R * 0.9; body.castShadow = true; g.add(body);
  const face = canvasTex(128, (c) => {
    c.clearRect(0, 0, 128, 128); c.lineCap = 'round';
    for (const x of [44, 84]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 46, 15, 0, TAU); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(x, sad ? 52 : 48, 7, 0, TAU); c.fill(); }
    c.fillStyle = '#f4efe4'; c.strokeStyle = '#f4efe4'; c.lineWidth = 7; c.beginPath();
    if (sad) { c.arc(64, 108, 24, 3.7, 5.7); c.stroke(); } else { c.moveTo(28, 72); c.quadraticCurveTo(64, 122, 100, 72); c.quadraticCurveTo(64, 90, 28, 72); c.fill(); c.strokeStyle = '#161314'; c.lineWidth = 3; for (let x = 40; x < 96; x += 11) { c.beginPath(); c.moveTo(x, 74); c.lineTo(x, 108); c.stroke(); } }
  });
  const f = fx(new THREE.Mesh(new THREE.PlaneGeometry(R * 1.9, R * 1.9), new THREE.MeshBasicMaterial({ map: face, alphaTest: 0.3 })));
  f.quaternion.copy(FACE); f.position.copy(EYE_DIR).multiplyScalar(R * 1.04); f.position.y += R * 0.9; g.add(f);
  const legs = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.39, d = V3(Math.cos(a), 0, Math.sin(a)), knee = d.clone().multiplyScalar(R * 1.7); knee.y = R * 1.7;
    const foot = d.clone().multiplyScalar(R * 2.4), from = d.clone().multiplyScalar(R * 0.7); from.y = R;
    for (const [p, q] of [[from, knee], [knee, foot]]) { const v = q.clone().sub(p), m = p.clone().add(q).multiplyScalar(0.5); legs.push({ p: [m.x, m.y, m.z], w: R * 0.13, h: v.length(), d: R * 0.13, c: '#161314', q: new THREE.Quaternion().setFromUnitVectors(Y, v.normalize()) }); }
  }
  g.add(many(once('leg', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 5)), once('legm', () => new THREE.MeshStandardMaterial({ roughness: 1 })), legs, true));
  return g;
}

// ───── 色の世界
function dream(kit) {
  const r = rng(77), g = kit.group, A = P.air, B = P.sea;
  // 宙に浮く花束。道の奥と下だけに置く
  const groups = [
    [[0, A - 2.5, -9], 3, 2, 2.6, 60, ['#e8432a', '#f28c28', '#f7c531', '#fff0d8'], 0.7],
    [[-8, A - 1.5, -11], 3.4, 3.2, 3, 90, ['#2450c8', '#7b3fb8', '#e65c9c', '#fff0d8'], 0.75],
    [[-18, A - 4, -12], 5, 4.5, 4, 150, HUES, 0.95],
    [[-27, A - 4, -0.5 - 12], 2, 3, 2.5, 40, ['#e8432a', '#e65c9c', '#f7c531'], 0.7],
    [[-6, A - 4.5, 5.5], 3, 1.6, 2.4, 45, ['#1ea6b4', '#2450c8', '#fff0d8'], 0.7],
    [[-17.5, A - 4.5, 5.5], 3.6, 1.8, 2.6, 55, ['#f28c28', '#e8432a', '#7b3fb8'], 0.8],
    [[-27, B - 4.5, 6.5], 3, 1.8, 2.4, 45, ['#f7c531', '#e65c9c', '#1ea6b4'], 0.7],
    [[-33, B - 1.5, -26], 3.2, 3.2, 3, 70, HUES, 0.8],
    [[-19, B - 3.5, -24], 3, 2.6, 3, 55, ['#7b3fb8', '#2450c8', '#e65c9c'], 0.75],
    [[-15.5, A - 4.5, -20], 4, 3, 4, 60, HUES, 0.9],
    [[4, A - 4.5, 4], 2.4, 1.6, 2.2, 30, ['#7b3fb8', '#e65c9c'], 0.6],
  ];
  groups.forEach(([c, rx, ry, rz, n, hues, size], k) => {
    const out = sprigs(), bunch = new THREE.Group();
    bouquet(out, r, [0, 0, 0], rx, ry, rz, n, hues, size);
    plant(out, bunch); bunch.position.set(...c); g.add(bunch);
    kit.anim.push((t) => { bunch.position.y = c[1] + Math.sin(t * 0.6 + k * 1.7) * 0.18; });
  });
  // 大花瓶
  const vase = new THREE.LatheGeometry([[0, 0], [0.9, 0], [1.7, 0.9], [1.8, 1.9], [0.8, 3], [0.75, 3.5], [1.15, 3.9]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  for (const [x, y, z, k, hue] of [[-18, A - 7.6, -12, 1.25, '#1f8fae'], [-8, A - 5, -11, 0.85, '#d8782a']]) { const m = new THREE.Mesh(vase, new THREE.MeshStandardMaterial({ map: chalkTex, color: hue, roughness: 0.8, side: THREE.DoubleSide, emissive: lin(hue), emissiveIntensity: 0.15 })); m.position.set(x, y, z); m.scale.setScalar(k); fx(m); g.add(m); }
  // 花の上を漂う粉と花びら
  const motes = [], drift = [];
  for (let i = 0; i < 1300; i++) motes.push({ p: [-52 + r() * 54, 1 + r() * 9, -28 + r() * 36], w: 0.04 + r() * r() * 0.16, c: pick(r, ['#fff2c0', '#ffc0d0', '#c8b0ff', '#a0e8e0', '#ffd060']) });
  for (let i = 0; i < 160; i++) drift.push({ p: [-30 + r() * 32, A - 3 + r() * 3.2, -10 + r() * 18], w: 0.22, h: 0.34, c: pick(r, HUES), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)) });
  const dm = many(PLANE, cut(smudgeTex, 'dust'), motes), pm = many(PLANE, cut(petalTex), drift); g.add(dm, pm);
  kit.anim.push((t) => { dm.position.y = Math.sin(t * 0.4) * 0.3; pm.position.set(Math.sin(t * 0.25) * 0.6, Math.sin(t * 0.5) * 0.25, 0); });
  const glows = [];
  for (let i = 0; i < 70; i++) glows.push({ p: [-50 + r() * 52, -1 + r() * 4, -26 + r() * 34], w: 3 + r() * 5, c: pick(r, ['#ff9a70', '#b080ff', '#60d0e0', '#ffd060', '#ff78a8']) });
  g.add(many(PLANE, mist(0.4), glows));
  petalStage(kit, r);
  butterflies(kit, r);
  seaside(kit, r);
  heaven(kit, r);
}
// 足場は大きな花の中。縁の下から花びらが開き、床には淡い花脈
const veinTex = canvasTex(512, (g, s) => {
  const r = rng(27); g.clearRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 110; i++) { const a = i / 110 * TAU + r() * 0.1, d = 90 + r() * 160; g.strokeStyle = `rgba(255,${r() < 0.5 ? '190,200' : '222,150'},${0.12 + r() * 0.2})`; g.lineWidth = 1.5 + r() * 5; g.beginPath(); g.moveTo(256 + Math.cos(a) * 24, 256 + Math.sin(a) * 24); g.quadraticCurveTo(256 + Math.cos(a + 0.2) * d * 0.6, 256 + Math.sin(a + 0.2) * d * 0.6, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d); g.stroke(); }
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = r() * 40; g.fillStyle = `rgba(255,${190 + r() * 60},80,.6)`; g.beginPath(); g.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 2 + r() * 3, 0, TAU); g.fill(); }
});
function petalStage(kit, r) {
  const list = [], vein = new THREE.MeshBasicMaterial({ map: veinTex, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  [[-10, -6, -2, 2, P.air, ['#e65c9c', '#f08a70', '#fff0d8']], [-28, -5, -22, 1, P.sea, ['#f2a030', '#e8602a', '#ffe0a0']], [-28, -20, -22, -14, P.sea, ['#8a50c8', '#d86aa8', '#fff0d8']]].forEach(([x0, z0, x1, z1, y, hues], k) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2, rz = (z1 - z0) / 2;
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 18; i++) {
      const a = (i + ring * 0.5) / 18 * TAU, len = (ring ? 2.3 : 3.2) + r() * 0.7, edge = 1 / Math.max(Math.abs(Math.cos(a)) / rx, Math.abs(Math.sin(a)) / rz);
      const q = new THREE.Quaternion().setFromAxisAngle(Y, -a - Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -Math.PI / 2 + (ring ? 0.12 : -0.18)));
      const d = edge + len * 0.34;
      list.push({ p: [cx + Math.cos(a) * d, y - 0.3 - ring * 0.12 - (i % 3) * 0.02 - (ring ? 0 : 0.15), cz + Math.sin(a) * d], w: len * 0.62, h: len, c: jitter(r, hues[(i + ring) % 3], 0.02, 0.06, 0.05), q });
    }
    const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.2, z1 - z0 - 0.2), vein)); o.rotation.x = -Math.PI / 2; o.position.set(cx, y + 0.015, cz); kit.group.add(o);
  });
  kit.group.add(many(PLANE, cut(petalTex), list));
}
function wingTex(seed, a, b) {
  return canvasTex(256, (g) => {
    const r = rng(seed); g.clearRect(0, 0, 256, 256);
    const lobe = () => { g.beginPath(); g.moveTo(8, 130); g.bezierCurveTo(30, 0, 250, -20, 240, 70); g.bezierCurveTo(236, 120, 150, 126, 120, 132); g.bezierCurveTo(230, 150, 210, 260, 120, 236); g.bezierCurveTo(60, 224, 20, 170, 8, 130); };
    lobe(); const k = g.createRadialGradient(10, 130, 10, 60, 130, 210); k.addColorStop(0, '#241650'); k.addColorStop(0.35, a); k.addColorStop(1, b); g.fillStyle = k; g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(20,10,40,.7)'; g.lineWidth = 4; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(8, 130); g.quadraticCurveTo(120, 20 + i * 26, 250, i * 34 - 10); g.stroke(); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,245,220,${r() * 0.35})`; g.fillRect(r() * 256, r() * 256, 3, 3); } g.restore();
    lobe(); g.strokeStyle = '#1a0e34'; g.lineWidth = 12; g.stroke();
    for (const [x, y] of [[210, 40], [180, 26], [228, 72], [170, 220], [132, 228]]) { g.fillStyle = '#fff2cc'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); }
  });
}
function butterflies(kit, r) {
  const texes = [wingTex(61, '#e8501e', '#f7c531'), wingTex(62, '#2450c8', '#40d0c8'), wingTex(63, '#b0309a', '#ff9ab0')];
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0.5, 0, 0);
  const make = (x, y, z, size, k, yaw, speed) => {
    const fly = new THREE.Group(), wings = [1, -1].map((side) => { const w = fx(new THREE.Mesh(geo, cut(texes[k], 'w' + k))), o = new THREE.Group(); w.rotation.x = -Math.PI / 2; w.scale.set(side * size, size * 1.3, 1); o.add(w); fly.add(o); return o; });
    const body = fx(new THREE.Mesh(once('thorax', () => new THREE.CapsuleGeometry(0.06, 0.55, 3, 8)), once('thoraxm', () => new THREE.MeshBasicMaterial({ color: '#1a0e34' })))); body.rotation.x = Math.PI / 2; body.scale.setScalar(size); fly.add(body);
    fly.position.set(x, y, z); fly.rotation.y = yaw; kit.group.add(fly);
    kit.anim.push((t) => { const f = 0.35 + Math.sin(t * speed + x) * 0.55; wings[0].rotation.z = f; wings[1].rotation.z = -f; fly.position.set(x + Math.sin(t * 0.5 + z) * 0.4, y + Math.sin(t * 1.1 + x) * 0.3, z + Math.cos(t * 0.4 + x) * 0.4); });
  };
  // 翅の道を背にした大きな蝶
  const giant = [1, -1].map((side) => { const w = fx(new THREE.Mesh(geo, cut(texes[0], 'w0'))), o = new THREE.Group(); w.rotation.x = -Math.PI / 2; w.scale.set(side * 6.2, 9, 1); o.add(w); o.position.set(P.wings.x + side * 1.2, P.sea - 0.55, (P.wings.z0 + P.wings.z1) / 2); kit.group.add(o); return o; });
  kit.anim.push((t) => { const f = -0.2 + Math.sin(t * 1.4) * 0.12; giant[0].rotation.z = f; giant[1].rotation.z = -f; });
  const feeler = [];
  for (const side of [-1, 1]) for (let i = 0; i < 16; i++) { const u = i / 15; feeler.push({ p: [P.wings.x + side * (0.6 + u * u * 2.2), P.sea + 0.2 + Math.sin(u * 2.4) * 0.8, P.wings.z1 - 0.3 - u * 3], w: i === 15 ? 0.6 : 0.16, c: i === 15 ? '#ffd060' : '#241238' }); }
  kit.group.add(many(once('dot', () => new THREE.IcosahedronGeometry(0.5, 0)), once('dotm', () => new THREE.MeshBasicMaterial()), feeler));
  for (let i = 0; i < 46; i++) make(-34 + r() * 24, P.sea - 3 + r() * 6, -18 + r() * 24, 0.35 + r() * 0.45, i % 3, r() * TAU, 5 + r() * 5);
}
// 扇の形の貝。根元が原点
function shellGeo(R, ribs, depth) {
  const nu = ribs * 6, nv = 10, pos = [], col = [], idx = [], c = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, a = (u - 0.5) * 2.5, rib = Math.abs(Math.sin(u * ribs * Math.PI)), rad = R * v * (0.92 + 0.08 * rib);
    pos.push(Math.sin(a) * rad, Math.cos(a) * rad, depth * v * v + rib * 0.12 * v);
    c.set(['#ffd9c0', '#f59a86', '#c8689a'][Math.floor(v * 2.99)]).lerp(C.set('#fff4e4'), rib * 0.55); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const nacre = () => once('nacre', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, emissive: lin('#ff9a88'), emissiveIntensity: 0.12 }));
function seaside(kit, r) {
  const g = kit.group, h = P.shell;
  sea(kit);
  // 渦の奥に立つ大貝と、海に浮く貝
  const big = new THREE.Mesh(shellGeo(6.5, 11, 2.2), nacre()); big.position.set(h.x - 5.2, 5, h.z - 3.4); big.rotation.set(-0.28, 0.85, 0, 'YXZ'); big.rotation.set(-0.25, 0.9, 0); g.add(big);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#fff6ee', roughness: 0.15, clearcoat: 1, iridescence: 1, emissive: lin('#ffd8e0'), emissiveIntensity: 0.25 })); pearl.position.set(h.x - 3.2, 6.3, h.z - 7); g.add(pearl);
  const tiny = many(PLANE, cut(faceTex(true, 9), 'pearl'), [{ p: [h.x - 3.2 + EYE_DIR.x * 0.93, 6.3 + EYE_DIR.y * 0.93, h.z - 7 + EYE_DIR.z * 0.93], w: 0.55 }]); g.add(tiny);
  for (const [x, z, s] of [[-33, -8, 1.1], [-52, -24, 1.6], [-38, -28, 0.9], [-54, -6, 1.3], [-33, -24, 0.7]]) {
    const m = new THREE.Mesh(shellGeo(s * 1.6, 9, s * 0.6), nacre()); m.position.set(x, 4.8, z); m.rotation.set(-0.5, 0.6 + x, 0); g.add(m);
    kit.anim.push((t) => { m.position.y = 4.8 + Math.sin(t * 0.9 + x) * 0.14; });
  }
  // 渦に沿って回る泡
  const foam = [];
  for (let i = 0; i < 260; i++) { const d = 0.8 + r() * 4.6, a = r() * TAU; foam.push({ p: [Math.cos(a) * d, 5.63 + 0.9 * (d / h.r) ** 2 - 5.6, Math.sin(a) * d], w: 0.08 + r() * 0.12, c: pick(r, ['#fff4e8', '#ffd0d8', '#a8e8e8']), q: FLAT }); }
  const fm = many(PLANE, cut(smudgeTex, 'dust'), foam); fm.position.set(h.x, 5.62, h.z); g.add(fm);
  kit.anim.push((t) => { fm.rotation.y = -t * 0.5; });
}
function heaven(kit, r) {
  const g = kit.group, Yk = P.sky, puffs = [];
  const cloud = (x, y, z, s, n, hues) => { for (let i = 0; i < n; i++) puffs.push({ p: [x + (r() - 0.5) * s * 3, y + (r() - 0.5) * s * 0.7, z + (r() - 0.5) * s * 2], w: s * (0.7 + r()), h: s * (0.45 + r() * 0.5), d: s * (0.7 + r()), c: pick(r, hues), q: Q.identity().clone() }); };
  const WARM = ['#ffe2c0', '#ffc890', '#f8a888', '#fff2dc', '#d8a0c8'];
  for (let x = -51; x <= -39; x += 2.2) { cloud(x, Yk - 1.2, -31.6 - (x > -47 && x < -43 ? 2.4 : 0), 0.6, 4, WARM); cloud(x, Yk - 1.6, -42.6, 0.9, 6, WARM); }
  for (let z = -42; z <= -33; z += 2.2) { cloud(-50.6, Yk - 1.1, z, 0.8, 5, WARM); cloud(-39.4, Yk - 1.4, z, 0.8, 5, WARM); }
  for (const [x, y, z, s] of [[-60, 9, -30, 2.4], [-34, 8, -38, 2], [-52, 6, -46, 3], [-30, 11, -48, 2.2], [-64, 13, -46, 2.6], [-40, 10, -56, 2.8], [-58, 4, -12, 1.8]]) cloud(x, y, z, s, 12, WARM);
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 2), new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 1, emissive: lin('#c87898'), emissiveIntensity: 0.28 }), puffs.length);
  puffs.forEach((d, i) => { dummy.position.set(...d.p); dummy.quaternion.copy(d.q); dummy.scale.set(d.w * 1.5, d.h, d.d * 1.5); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, C.set(d.c)); });
  m.computeBoundingSphere(); m.receiveShadow = true; g.add(m);
  // 空を駆ける金の筋
  const streaks = [];
  for (let i = 0; i < 220; i++) { const u = r(); streaks.push({ p: [-45 + (r() - 0.5) * 12, 3 + u * 13, -19 - u * 14 - 3 - r() * 3], w: 0.1, h: 0.9 + r() * 1.4, c: pick(r, ['#ffd060', '#fff0c0', '#ff9a50']), a: -0.6 }); }
  g.add(many(PLANE, mist(0.8, true), streaks));
}

// ───── 動く物
const gold = () => once('gold', () => new THREE.MeshStandardMaterial({ color: '#ffd058', metalness: 0.45, roughness: 0.36, emissive: lin('#d88418'), emissiveIntensity: 0.55, map: chalkTex }));
const part = (parent, geo, m, p, s, q, shadow = true) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); if (s) o.scale.set(...s); if (q) o.rotation.set(...q); if (shadow) o.castShadow = o.receiveShadow = true; else fx(o); parent.add(o); return o; };
function carriage(m, kit, floorHue, wallMat) {
  const o = new THREE.Group(), walls = {};
  part(o, new THREE.BoxGeometry(m.hw * 2, m.th * 2, m.hd * 2), new THREE.MeshStandardMaterial({ map: coalTex, color: floorHue, roughness: 0.9 }), [0, -m.th, 0]);
  for (const k of 'nswe') {
    const [sx, sz] = { w: [-1, 0], e: [1, 0], n: [0, -1], s: [0, 1] }[k];
    walls[k] = part(o, new THREE.BoxGeometry(sx ? 0.1 : m.hw * 2, m.wall, sx ? m.hd * 2 : 0.1), wallMat, [sx * (m.hw - 0.05), m.wall / 2, sz * (m.hd - 0.05)]);
  }
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].visible = !m.open.includes(k); });
  return o;
}
function eyeBalloon(m, kit) {
  const o = carriage(m, kit, '#8d877c', new THREE.MeshStandardMaterial({ map: webTex, color: '#cfc6b4', roughness: 1 }));
  const rope = once('rope', () => new THREE.MeshStandardMaterial({ color: '#d0c8b8', roughness: 1 })), c = V3(-1.5, 3.6, -1.5);
  for (const [x, z] of [[-1, -0.9], [1, -0.9], [-1, 0.9]]) { const a = V3(x, 0.5, z), v = c.clone().add(V3(0, -1.2, 0)).sub(a), mid = a.clone().addScaledVector(v, 0.5), rod = part(o, new THREE.CylinderGeometry(0.02, 0.02, v.length(), 5), rope, [mid.x, mid.y, mid.z], null, null, false); rod.quaternion.setFromUnitVectors(Y, v.normalize()); }
  const eye = new THREE.Group(); eye.position.copy(c); o.add(eye);
  part(eye, new THREE.SphereGeometry(1.45, 40, 28), new THREE.MeshStandardMaterial({ map: coalTex, color: '#f2ecde', roughness: 0.75 }), [0, 0, 0]);
  const irisTex = canvasTex(256, (g) => {
    const r = rng(23); g.fillStyle = '#8a847a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) { const x = r() * 256; g.strokeStyle = `rgba(${r() < 0.5 ? '15,15,15' : '235,230,215'},${0.3 + r() * 0.5})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 80 + r() * 40); g.lineTo(x + (r() - 0.5) * 6, 200 + r() * 40); g.stroke(); }
    g.fillStyle = '#0c0b0b'; g.fillRect(0, 0, 256, 106); g.fillRect(0, 230, 256, 26);
  });
  const iris = part(eye, new THREE.SphereGeometry(1.465, 40, 10, 0, TAU, 0, 0.55), new THREE.MeshBasicMaterial({ map: irisTex }), [0, 0, 0], null, null, false);
  const glint = part(eye, new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [0, 0, 0], null, null, false);
  const skin = new THREE.MeshStandardMaterial({ map: coalTex, color: '#6a645c', roughness: 1, side: THREE.DoubleSide });
  const lid = part(eye, new THREE.SphereGeometry(1.5, 40, 8, 0, TAU, 0, 0.75), skin, [0, 0, 0], null, null, false);
  const lashes = [];
  for (let i = 0; i < 17; i++) { const a = i / 16 * 2.4 - 1.2; lashes.push({ p: [Math.sin(a) * 1.5, 1.2 + Math.cos(a) * 0.2, Math.cos(a) * 0.9], w: 0.1, h: 0.75, c: '#151314', a: -a * 0.7 }); }
  eye.add(many(PLANE, cut(petalTex), lashes));
  lid.quaternion.setFromUnitVectors(Y, V3(-0.35, 1, -0.35).normalize());
  kit.anim.push((t) => {
    // 目は空を見上げ、ときどき玉の方を見る
    const look = Math.sin(t * 0.45) > 0.82 ? V3(0.55, -0.55, 0.62) : V3(0.35, 0.55 + Math.sin(t * 0.7) * 0.1, 0.72);
    look.normalize(); iris.quaternion.setFromUnitVectors(Y, look); glint.position.copy(look).multiplyScalar(1.47).add(V3(-0.2, 0.22, 0));
    eye.position.y = c.y + Math.sin(t * 0.9) * 0.08;
  });
  return o;
}
function shellBoat(m, kit) {
  const o = carriage(m, kit, '#c890a0', new THREE.MeshStandardMaterial({ map: chalkTex, color: '#f4b0a0', roughness: 0.6, emissive: lin('#803040'), emissiveIntensity: 0.25 }));
  part(o, new THREE.SphereGeometry(1.5, 32, 12, 0, TAU, Math.PI / 2, Math.PI / 2), nacre().clone(), [0, -0.24, 0], [1.05, 0.75, 0.95]).material.setValues({ vertexColors: false, color: lin('#f49a8c') });
  const sail = part(o, shellGeo(2.1, 9, 0.7), nacre(), [-0.3, 0.1, -1.25], null, [-0.15, 0.55, 0]);
  kit.anim.push((t) => { sail.rotation.z = Math.sin(t * 0.8) * 0.05; });
  return o;
}
function chariot(m, kit) {
  const o = carriage(m, kit, '#d89830', gold());
  const wheel = () => { const w = new THREE.Group(); part(w, new THREE.TorusGeometry(1.08, 0.14, 8, 40), gold(), [0, 0, 0]); for (let i = 0; i < 6; i++) part(w, new THREE.BoxGeometry(2.1, 0.09, 0.09), gold(), [0, 0, 0], null, [0, 0, i * Math.PI / 6]); part(w, new THREE.SphereGeometry(0.16, 12, 8), gold(), [0, 0, 0]); o.add(w); return w; };
  const wheels = [-1, 1].map((s) => { const w = wheel(); w.position.set(s * 1.75, 0.15, 0.2); w.rotation.y = Math.PI / 2; return w; });
  part(o, new THREE.SphereGeometry(1.5, 32, 10, 0, TAU, Math.PI / 2, Math.PI / 2), gold(), [0, -0.22, 0], [0.9, 0.6, 1.05]);
  // 天へ引く 3 頭の馬。玉を隠さないよう、行く手の先に置く
  const coat = new THREE.MeshStandardMaterial({ map: chalkTex, color: '#fffaf2', roughness: 0.8, emissive: lin('#e8c8c0'), emissiveIntensity: 0.55 });
  const line = new THREE.MeshBasicMaterial({ color: '#3c1658', side: THREE.BackSide });
  const mane = [];
  const horses = [-1.35, 0, 1.35].map((x, i) => {
    const h = new THREE.Group(); h.position.set(x * 1.25, 0.6 + (i === 1 ? 0.35 : 0), -3.2 - (i === 1 ? 0.5 : 0)); h.scale.setScalar(1.45); o.add(h);
    const limb = (a, b, rad, parent = h) => { const v = V3(...b).sub(V3(...a)), mid = V3(...a).addScaledVector(v, 0.5), c = part(parent, new THREE.CapsuleGeometry(rad, v.length(), 3, 8), coat, [mid.x, mid.y, mid.z]); part(c, new THREE.CapsuleGeometry(rad + 0.045, v.length(), 3, 8), line, [0, 0, 0], null, null, false); c.quaternion.setFromUnitVectors(Y, v.normalize()); return c; };
    limb([0, 0, 0.55], [0, 0.1, -0.4], 0.27); limb([0, 0.15, -0.38], [0, 0.82, -0.82], 0.19); limb([0, 0.95, -0.88], [0, 0.55, -1.34], 0.16);
    for (const s of [-0.08, 0.08]) limb([s, 1.06, -0.82], [s * 1.8, 1.36, -0.76], 0.045);
    for (let k = 0; k < 9; k++) mane.push({ h, p: [(k % 3 - 1) * 0.08, 0.12 - k * 0.03, 0.8 + k * 0.08], w: 0.11, h2: 0.55, c: ['#ffb030', '#ff7a40', '#ffe070'][i], a: 1.9 });
    const legs = [[-0.16, -0.35], [0.16, -0.35], [-0.16, 0.5], [0.16, 0.5]].map(([lx, lz]) => { const l = new THREE.Group(); l.position.set(lx, -0.05, lz); h.add(l); limb([0, 0, 0], [0, -0.45, lz < 0 ? -0.3 : 0.15], 0.08, l); limb([0, -0.45, lz < 0 ? -0.3 : 0.15], [0, -0.75, lz < 0 ? -0.05 : 0.5], 0.06, l); return l; });
    for (let k = 0; k < 18; k++) mane.push({ h, p: [(k % 2 - 0.5) * 0.1, 0.9 - k * 0.04, -0.66 + k * 0.042], w: 0.08, h2: 0.34, c: ['#ffb030', '#ff7a40', '#ffe070'][i], a: -0.9 });
    return { h, legs, x: h.position.x, y: h.position.y };
  });
  const reins = [-1.35, 0, 1.35].map((x) => part(o, new THREE.CylinderGeometry(0.02, 0.02, 2.4, 5), gold(), [x * 0.75, 0.55, -1.9], null, [Math.PI / 2 - 0.1, 0, 0], false));
  for (const { h } of horses) h.add(many(PLANE, cut(petalTex), mane.filter((d) => d.h === h).map((d) => ({ p: d.p, w: d.w, h: d.h2, c: d.c, a: d.a }))));
  // 車の後ろに開く日輪
  const rays = [];
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, v = V3(0, 1, 0).applyAxisAngle(Z, a).applyQuaternion(FACE); rays.push({ p: [-1.9 + v.x * 1.5, 0.4 + v.y * 1.5, 0.9 + v.z * 1.5], w: 0.3, h: i % 2 ? 1.1 : 1.7, c: i % 2 ? '#ffb040' : '#ffe080', a }); }
  o.add(many(PLANE, mist(0.55, true), rays));
  kit.anim.push((t, w) => {
    const run = m.going ? 1 : 0.15;
    // 雲に着くと、馬は車を置いて空へ駆けていく
    const off = Math.max(S(0.72, 1, m.s), S(-31.8, -33, w.ball.z));
    for (const q of reins) q.visible = off < 0.1;
    horses.forEach(({ h, legs, y, x }, i) => { h.position.set(x * (1 + off), y + off * (5 + i) + Math.sin(t * 5 * run + i * 2) * 0.12, h.position.z); h.scale.setScalar(1.45 * (1 - off * 0.7)); h.visible = off < 0.98; h.rotation.x = m.going ? 0.55 : 0.42; legs.forEach((l, k) => { l.rotation.x = Math.sin(t * 9 * run + k * 1.6 + i) * 0.6 * run; }); });
    for (const q of wheels) q.rotation.z = m.s * 22;
  });
  return o;
}
// 蕊の打ち上げ台。金の蕊が束になって立ち、打つと伸びる
function stamen(m, kit) {
  const o = new THREE.Group(); o.position.set(m.x, m.y, m.z);
  part(o, new THREE.CylinderGeometry(m.r, m.r * 0.9, 0.06, 36), new THREE.MeshStandardMaterial({ map: chalkTex, color: '#f7b52a', roughness: 0.8, emissive: lin('#e86a10'), emissiveIntensity: 0.35 }), [0, 0.01, 0]);
  const bunch = new THREE.Group(); o.add(bunch);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * TAU, d = m.r * (1.02 + (i % 2) * 0.1), h = 0.34 + (i % 3) * 0.14;
    part(bunch, new THREE.CylinderGeometry(0.025, 0.035, h, 5), gold(), [Math.cos(a) * d, h / 2, Math.sin(a) * d], null, [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], false);
    part(bunch, new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff5030' : '#ffd040' }), [Math.cos(a) * (d + h * 0.14), h, Math.sin(a) * (d + h * 0.14)], null, null, false);
  }
  const arrows = [];
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) arrows.push({ p: [-0.45 + k * 0.38, 0.055, s * 0.15], w: 0.46, h: 0.09, c: '#fff6d0', q: new THREE.Quaternion().setFromAxisAngle(Y, -s * 0.75).multiply(FLAT) });
  o.add(many(PLANE, once('arrow', () => new THREE.MeshBasicMaterial()), arrows));
  kit.anim.push((t, w) => { const a = w.t - (m.hit || -9), k = a >= 0 && a < 0.7 ? Math.sin(a / 0.7 * Math.PI) : 0; bunch.scale.set(1 - k * 0.3, 1 + k * 3, 1 - k * 0.3); });
  return o;
}
function mover(m, kit) {
  if (m.type === 'tray') return { eye: eyeBalloon, boat: shellBoat, chariot }[m.skin](m, kit);
  if (m.type === 'striker') return stamen(m, kit);
  if (m.skin === 'spider') {
    const o = spiderBody(m.r * 0.92, false);
    kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); o.position.y += Math.abs(Math.sin(t * 7)) * 0.07; });
    return o;
  }
  if (m.skin === 'face') {
    const o = new THREE.Group(), head = fx(new THREE.Mesh(PLANE, cut(faceTex(false, 5), 'bump')));
    part(o, new THREE.CylinderGeometry(m.r * 0.5, m.r, m.tall * 0.75, 12), new THREE.MeshStandardMaterial({ map: coalTex, color: '#5a5652', roughness: 1 }), [0, m.tall * 0.37, 0]);
    head.quaternion.copy(FACE); head.scale.setScalar(m.r * 3.4); head.position.set(0, m.tall, 0); o.add(head);
    o.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.scale.set(1 + k, 1 - k, 1 + k); head.quaternion.copy(FACE).multiply(Q.setFromAxisAngle(Z, Math.sin(t * 1.4 + m.x) * 0.2 + k * 2)); });
    return o;
  }
  return null;
}

// ───── 中間点は、着くと開くつぼみ
function check(c, i, kit) {
  const o = new THREE.Group(), r = rng(90 + i), night = c.x > 3, spots = [[0.12, 0.12], [c.w - 0.12, 0.12], [0.12, c.d - 0.12], [c.w - 0.12, c.d - 0.12]], heads = [];
  for (const [a, b] of spots) {
    const out = sprigs(), head = new THREE.Group();
    bloom(out, r, [0, 0, 0], 0.34, night ? '#f4efe2' : HUES[i % 7], V3(0, 1, 0), 6);
    plant(out, head); head.position.set(c.x + a, c.h + 0.08, c.z + b); o.add(head); heads.push(head);
  }
  let open = 0.35;
  kit.anim.push((t, w) => { open += ((w.checkIndex >= i ? 1 : 0.35) - open) * 0.15; heads.forEach((h, k) => h.scale.set(open, 2 - open, open)); });
  return o;
}
// ゴールは雲の上の、まどろむ目の太陽
const goalU = { shut: 0 };
function goal(G, kit) {
  const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  const sun = new THREE.Group(); sun.position.set(cx - 4.4, G.h + 1.6, cz - 4.4); sun.quaternion.copy(FACE); o.add(sun);
  part(sun, new THREE.CircleGeometry(1.9, 48), new THREE.MeshBasicMaterial({ color: '#fff0c0' }), [0, 0, 0], null, null, false);
  part(sun, new THREE.CircleGeometry(1.0, 40), new THREE.MeshBasicMaterial({ color: '#e88a28' }), [0, -0.05, 0.02], null, null, false);
  part(sun, new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: '#241650' }), [0, -0.05, 0.04], null, null, false);
  part(sun, new THREE.CircleGeometry(0.14, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [-0.18, 0.16, 0.06], null, null, false);
  const skin = new THREE.MeshBasicMaterial({ color: '#f4a060', side: THREE.DoubleSide, map: chalkTex });
  const lids = [1, -1].map((s) => part(sun, new THREE.CircleGeometry(1.92, 40, s > 0 ? 0 : Math.PI, Math.PI), skin, [0, 0, 0.09], null, null, false));
  const rays = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; rays.push({ p: [-Math.sin(a) * 2.8, Math.cos(a) * 2.8, -0.1], w: 0.5, h: i % 2 ? 1.4 : 2.6, c: i % 2 ? '#ff9a40' : '#ffd860', a, q: Q.identity().clone() }); }
  const rm = many(PLANE, mist(0.85, true), rays); sun.add(rm);
  const petals = [];
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, d = Math.min(G.w, G.d) * 0.36; petals.push({ p: [cx + Math.cos(a) * d, G.h + 0.03, cz + Math.sin(a) * d], w: 0.34, h: 0.7, c: HUES[i % 7], q: new THREE.Quaternion().setFromAxisAngle(Y, -a - Math.PI / 2).multiply(FLAT) }); }
  o.add(many(PLANE, cut(petalTex), petals));
  const fall = fx(new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: petalTex, color: '#ff5a48', alphaTest: 0.35, side: THREE.DoubleSide }))); fall.scale.set(0.45, 0.65, 1); o.add(fall);
  let doneAt = 0;
  kit.anim.push((t, w) => {
    if (!w.done) doneAt = 0; else doneAt ||= t;
    const k = doneAt ? S(0.3, 2.3, t - doneAt) : 0, blink = 0.12 + Math.max(0, Math.sin(t * 0.8) - 0.95) * 10;
    const shut = Math.max(k, Math.min(0.8, blink));
    lids.forEach((l, i) => { l.scale.y = Math.max(0.001, shut); l.position.y = (i ? -1 : 1) * 1.9 * (1 - shut); });
    goalU.shut = k; rm.rotation.z = t * 0.05;
    const u = doneAt ? Math.min(1, (t - doneAt) / 4) : (t * 0.09) % 1;
    fall.position.set(cx + 1.2 + Math.sin(u * 9) * 0.5, G.h + 3.4 - u * 3.35, cz - 0.6); fall.rotation.set(-0.8 + Math.sin(u * 13) * 0.7, u * 7, Math.sin(u * 7));
  });
  return o;
}

function build(kit) {
  ground(kit); night(kit); dream(kit); edges(kit);
}
function sky(g, W, H, r, glow) {
  const k = g.createLinearGradient(0, 0, 0, H); [['#2c2a66', 0], ['#7a5a94', 0.3], ['#e8a088', 0.55], ['#f4cc8c', 0.75], ['#8a6090', 1]].forEach(([c, at]) => k.addColorStop(at, c)); g.fillStyle = k; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) glow(r() * W, r() * H, 30 + r() * 150, ['255,226,170', '240,140,120', '120,110,190', '90,170,180'][i % 4], 0.14, 0.34);
}

// ───── 時間の移り変わりと画面全体の紙・粉・まぶた
const post = {
  uniforms: { day: { value: 0 }, lid: { value: 0 }, time: { value: 0 }, at: { value: new THREE.Vector2(0.5, 0.5) } },
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px,at;uniform float day,lid,time;varying vec2 v;${NOISE}
  void main(){
    float asp=px.y/px.x;
    float d=length((v-at)*vec2(asp,1.));
    float ball=1.-smoothstep(.032,.05,d);
    vec2 pc=v/px;
    vec2 jit=(vec2(vn(pc*.22),vn(pc*.22+40.))-.5)*px*(3.+2.*day)*(1.-ball);
    vec3 src=texture2D(tDiffuse,v+jit).rgb;
    float l=dot(src,vec3(.3,.59,.11));
    float c=smoothstep(.015,.86,l);
    float grain=vn(pc*.55)*.6+vn(pc*.21)*.4;
    vec3 coal=mix(vec3(.035,.032,.038),vec3(.93,.90,.82),c);
    coal*=1.-(.5-abs(c-.5))*(grain-.5)*.95;
    coal+=(h(floor(pc*.5))-.5)*.07;
    vec3 hue=mix(vec3(l),src,1.02);
    hue=hue*.9+vec3(.07,.055,.05);
    hue*=.93+.14*grain;
    hue=mix(hue,vec3(1.,.95,.86),step(.9,h(floor(pc*.5)+7.))*.13);
    vec3 col=mix(coal,hue,day);
    col=mix(col,texture2D(tDiffuse,v).rgb,ball);
    col*=1.-.3*day*exp(-pow((d-.085)/.035,2.));
    col+=vec3(1.,.86,.6)*exp(-pow((d-.056)/.012,2.))*(.16+.16*day);
    col*=1.-smoothstep(.45,1.05,length(v-.5))*.45*(1.-day*.7);
    if(lid>.01){
      float x=v.x-.5, edge=.56-lid*.40-x*x*.55*lid;
      float y=abs(v.y-at.y);
      float shut=smoothstep(edge-.012,edge+.03,y)*(1.-ball);
      // まぶたの裏に浮かぶ残像の花
      vec2 q=v*vec2(asp,1.); float f=fbm(q*2.5+time*.1);
      vec3 inner=mix(vec3(.08,.02,.12),vec3(.42,.09,.24),smoothstep(.3,.75,f));
      for(int k=0;k<14;k++){
        float n=float(k);
        vec2 c=vec2(fract(n*.618+.07)*asp,fract(n*.381+.13)), d=q-c+(vec2(fbm(q*14.+n),fbm(q*14.+n+5.))-.5)*.05;
        float r=length(d), a=atan(d.y,d.x)+n+time*.2*(mod(n,2.)*2.-1.), size=(.05+.07*fract(n*.73))*(.4+.8*lid);
        float bloom=smoothstep(size,size*.35,r/(.7+.3*abs(cos(a*(2.5+mod(n,3.)*.5)))));
        vec3 hue=mod(n,4.)<1.?vec3(.22,.36,.92):mod(n,4.)<2.?vec3(.98,.36,.18):mod(n,4.)<3.?vec3(1.,.76,.24):vec3(.72,.34,.86);
        inner+=hue*.22*exp(-r/size*1.3); inner=mix(inner,hue,bloom*.85); inner=mix(inner,vec3(1.,.9,.6),smoothstep(size*.22,0.,r));
      }
      inner*=.75+.5*grain;
      col=mix(col,inner,shut);
      float lash=smoothstep(.55,.9,vn(vec2(v.x*asp*55.+(y-edge)*30.*sign(x),3.)))*smoothstep(edge-.05,edge,y)*(1.-shut);
      col=mix(col,vec3(.02,.01,.02),lash*lid*.9);
    }
    gl_FragColor=vec4(col,1.);
  }`,
};
const mix = (a, b, k) => C.set(a).lerp(new THREE.Color(b), k);
const projected = new THREE.Vector3();
function mood(t, world, env) {
  const b = env.ball.position;
  const day = S(5.5, 0.5, b.x), dusk = S(7.5, 13.5, b.y);
  const lid = b.y > 3 && b.z < 3 ? Math.exp(-(((b.x - P.gate) / 2.3) ** 2)) : 0;
  const u = post.uniforms;
  u.day.value = day; u.lid.value = Math.max(lid, goalU.shut * 0.55); u.time.value = t;
  groundU.time.value = t; groundU.dusk.value = dusk; groundU.eye.value.set(b.x, b.z);
  const far = env.camera.position.length();
  env.camera.position.set(1, 0.98 - 0.3 * dusk, 1).setLength(far); env.camera.lookAt(0, 0.9 * dusk, 0); env.camera.updateMatrixWorld();
  env.ball.getWorldPosition(projected).project(env.camera); u.at.value.set((projected.x + 1) / 2, (projected.y + 1) / 2);
  env.haze.color.copy(mix('#17161a', '#b898d0', day).lerp(C2.set('#f0a878'), dusk));
  env.haze.near = 9 + day * 8; env.haze.far = 34 + day * 26;
  env.sun.color.copy(mix('#d8d4e0', '#ffe4c0', day).lerp(C2.set('#ffc080'), dusk)); env.sun.intensity = 1.9 + day * 0.7;
  env.fill.color.set(day > 0.5 ? '#8890ff' : '#9a98a8'); env.fill.intensity = 0.25 + day * 0.5;
}
const C2 = new THREE.Color();

export default {
  ground: -3, dust: [0.12, 0.05, '#e8e0d0'], floor: FLOORS, trim: null, skirt: (w) => (w.cell.h[0] < 3 ? 0.9 : 0.45), thick: 0.2,
  mat, side: sideMat, paint, sheet, rails, mover, check, goal, sky, build, mood, post,
};
