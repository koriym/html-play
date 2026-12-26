// 忘れ物の駅の見た目。青い夜の遺失物係から、朝の始発まで
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = 3.2, FACE = Math.PI / 4;
const V3 = (p) => new THREE.Vector3(...p);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, N = q.attributes.normal, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i), N.getY(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const box = (w, h, d, c) => tint(new THREE.BoxGeometry(w, h, d), c);
const rod = (r0, r1, h, c, n = 12) => tint(new THREE.CylinderGeometry(r0, r1, h, Math.min(n, r0 < 0.1 ? 5 : r0 < 0.4 ? 10 : 24)), c);
const orb = (r, c, a = 10, b = 7) => tint(new THREE.SphereGeometry(r, a, b), c);
const ringG = (r, t, c, n = 32, arc = TAU) => tint(new THREE.TorusGeometry(r, t, 4, Math.ceil(n * 0.6), arc), c);
const tube = (pts, r, c, seg = 16, k = 6) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k), c);
const soft = (w, h, d, r, c) => { // 角の丸い箱
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, TAU / 4); s.absarc(-x, y, r, TAU / 4, TAU / 2); s.absarc(-x, -y, r, TAU / 2, TAU * 0.75); s.absarc(x, -y, r, TAU * 0.75, TAU);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: r * 0.4, bevelThickness: r / 2, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -(d - r) / 2); return tint(g, c);
};
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// ───── 材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const M = {
  flat: () => M.matte(),
  knit: () => once('knitm', () => { const t = TEX.glove().clone(); t.needsUpdate = true; t.repeat.set(5, 2); return phys({ vertexColors: true, map: t, bumpMap: t, bumpScale: 4, roughness: 0.95, sheen: 0.8, sheenColor: lin('#ff9a80') }); }),
  matte: () => once('matte', () => phys({ vertexColors: true, roughness: 0.82, sheen: 0.25, sheenColor: lin('#8fa0d0') })),
  gloss: () => once('gloss', () => phys({ vertexColors: true, roughness: 0.34, clearcoat: 0.7 })),
  metal: () => once('metal', () => phys({ vertexColors: true, roughness: 0.26, metalness: 1 })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.1, 2.1, 2.1) })),
};
// 材質ごと、区画ごとにまとめて描画回数を抑える
function batch() {
  const bins = {};
  return {
    add(kind, ...gs) {
      for (const g of gs) {
        g.computeBoundingSphere(); const c = g.boundingSphere.center, k = kind + '|' + Math.floor((c.x - c.z) / 22) + ',' + Math.floor((c.x + c.z) / 22);
        (bins[k] ||= []).push(g);
      }
    },
    flush(to) {
      for (const [k, l] of Object.entries(bins)) {
        const kind = k.split('|')[0], o = new THREE.Mesh(mergeGeometries(l), M[kind]());
        o.castShadow = kind === 'matte' || kind === 'gloss' || kind === 'knit'; o.receiveShadow = kind !== 'glow'; to.add(o);
      }
    },
  };
}
// 部品の束を作り、向きと大きさを付けて置く
const thing = (B, pos, yaw, scale, parts) => { const m = place(pos, [0, yaw, 0], scale).clone(); for (const [kind, ...gs] of parts) B.add(kind, ...gs.map((g) => g.applyMatrix4(m))); };
const lone = (parts) => { const B = batch(), g = new THREE.Group(); for (const [kind, ...gs] of parts) B.add(kind, ...gs); B.flush(g); return g; };

// 灯りのにじみ
const dot = () => once('dot', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const haloMat = (c, a) => new THREE.MeshBasicMaterial({ map: dot(), color: c, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending });
const shared = (c, a) => once('h' + c + a, () => haloMat(c, a));
const halo = (c, a, r, flat = false) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), shared(c, a))); if (flat) o.rotation.x = -Math.PI / 2; else o.quaternion.copy(FACING); return o; };

// ───── 床の絵
const pic = (k, size, draw) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 977 + size))));
const planks = (g, s, r, hue, sat, lig, n) => {
  const h = s / n;
  for (let j = 0; j < n; j++) {
    g.fillStyle = `hsl(${hue + r() * 6},${sat}%,${lig + r() * 9}%)`; g.fillRect(0, j * h, s, h);
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,20,10' : '255,225,180'},${0.05 + r() * 0.13})`; g.fillRect(r() * s, j * h + r() * h, 30 + r() * 190, 1 + r() * 2.5); }
    g.fillStyle = 'rgba(30,14,6,.65)'; g.fillRect(0, j * h, s, 3);
    for (let k = 0; k < 2; k++) { const x = r() * s; g.fillRect(x, j * h, 3, h); for (const d of [-12, 14]) { g.beginPath(); g.arc(x + d, j * h + h / 2, 3, 0, TAU); g.fill(); } }
  }
};
const TEX = {
  table: () => pic('table', 512, (g, s, r) => planks(g, s, r, 26, 55, 44, 6)),
  floor: () => pic('floor', 512, (g, s, r) => planks(g, s, r, 32, 40, 48, 8)),
  // 海の底は、かばんの裏地
  bed: () => pic('bed', 512, (g, s, r) => {
    g.fillStyle = '#c9b48c'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 64) { g.fillStyle = '#7a9a9a'; g.fillRect(x, 0, 24, s); g.fillStyle = '#a8554a'; g.fillRect(x + 34, 0, 5, s); }
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,245,215' : '90,70,50'},.22)`; g.fillRect(r() * s, r() * s, 3, 3); }
  }),
  // 置き時計の中の寄せ木と真鍮の目盛り
  tower: () => pic('tower', 512, (g, s, r) => {
    const q = s / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(${14 + r() * 8},46%,${((i + j) & 1 ? 20 : 30) + r() * 5}%)`; g.fillRect(i * q, j * q, q, q); }
    g.strokeStyle = '#d9aa4e'; g.lineWidth = 5;
    for (const y of [0, s / 2]) { g.beginPath(); g.arc(s / 2, y + s / 4, s * 0.19, 0, TAU); g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(s / 2 + Math.cos(a) * s * 0.15, y + s / 4 + Math.sin(a) * s * 0.15); g.lineTo(s / 2 + Math.cos(a) * s * 0.18, y + s / 4 + Math.sin(a) * s * 0.18); g.stroke(); } }
  }),
  // 鍵盤は 1 マス 1 枚の音板
  court: () => pic('court', 512, (g, s) => {
    g.fillStyle = '#3a1f1a'; g.fillRect(0, 0, s, s);
    ['#d9624a', '#e6a23c', '#5f9a6a', '#4a78b0'].forEach((c, i) => {
      const x = i * s / 4; g.fillStyle = c; g.fillRect(x + 10, 0, s / 4 - 20, s);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 18, 0, 14, s);
      for (const y of [s * 0.08, s * 0.42, s * 0.58, s * 0.92]) { g.fillStyle = '#f4d58a'; g.beginPath(); g.arc(x + s / 8, y, 10, 0, TAU); g.fill(); g.fillStyle = '#7a5620'; g.fillRect(x + s / 8 - 7, y - 2, 14, 4); }
    });
  }),
  station: () => pic('station', 512, (g, s, r) => {
    g.fillStyle = '#8b8e99'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '235,235,245' : '40,44,60'},.25)`; g.fillRect(r() * s, r() * s, 3, 3); }
    g.strokeStyle = 'rgba(30,32,48,.6)'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
    // 黄色い点字の帯
    g.fillStyle = '#e0b23a'; g.fillRect(0, s * 0.5, s, s / 8); g.fillStyle = '#f7d670'; for (let x = 12; x < s; x += 26) for (const y of [0.53, 0.59]) { g.beginPath(); g.arc(x, s * y, 6, 0, TAU); g.fill(); }
  }),
  // 毛糸のメリヤス編み。色は頂点で付ける
  glove: () => pic('knit', 256, (g, s) => {
    g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 16; i++) for (let j = -1; j < 17; j++) {
      const x = i * 16, y = j * 16; g.strokeStyle = '#ededed'; g.lineWidth = 5.5;
      g.beginPath(); g.moveTo(x + 3, y + 1); g.lineTo(x + 7, y + 14); g.moveTo(x + 13, y + 1); g.lineTo(x + 9, y + 14); g.stroke();
    }
  }),
  // 出せなかった手紙を重ねた橋
  parlor: () => pic('letters', 1024, (g, s, r) => {
    g.fillStyle = '#d9c7a0'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 14; k++) {
      const x = (k % 2) * s / 2 + s / 4 + (r() - 0.5) * 60, y = Math.floor(k / 2) * s / 7 + s / 14, w = s * 0.44, h = s * 0.135;
      g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.18);
      g.fillStyle = 'rgba(60,40,20,.35)'; g.fillRect(-w / 2 + 6, -h / 2 + 8, w, h);
      g.fillStyle = ['#fbf3dc', '#f1e3c0', '#e4ecf2', '#f6ddd5'][k % 4]; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(120,90,50,.55)'; g.lineWidth = 3; g.strokeRect(-w / 2, -h / 2, w, h);
      if (k % 3 === 0) { g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(0, h * 0.12); g.lineTo(w / 2, -h / 2); g.stroke(); g.fillStyle = '#b3352c'; g.beginPath(); g.arc(0, h * 0.12, 17, 0, TAU); g.fill(); }
      else {
        g.fillStyle = ['#b3352c', '#3a6a9a', '#4a8a5a'][k % 3]; g.fillRect(w / 2 - 66, -h / 2 + 14, 48, 56); g.fillStyle = '#f4e4b4'; g.beginPath(); g.arc(w / 2 - 42, -h / 2 + 42, 13, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(50,50,90,.6)'; g.lineWidth = 4;
        for (let n = 0; n < 3; n++) { g.beginPath(); for (let q = 0; q <= 16; q++) g.lineTo(-w / 2 + 70 + q * (11 - n * 2), -6 + n * 26 + Math.sin(q * 2.3 + n * k) * 4); g.stroke(); }
      }
      g.restore();
    }
  }),
  side: () => pic('side', 512, (g, s, r) => {
    planks(g, s, r, 18, 45, 24, 4);
    for (let x = 0; x < s; x += s / 2) { g.strokeStyle = 'rgba(20,8,4,.7)'; g.lineWidth = 6; g.strokeRect(x + 26, 26, s / 2 - 52, s / 2 - 52); g.strokeRect(x + 26, s / 2 + 26, s / 2 - 52, s / 2 - 52); g.fillStyle = '#c99a45'; g.fillRect(x + s / 4 - 26, s / 4 - 6, 52, 14); g.fillRect(x + s / 4 - 26, s * 0.75 - 6, 52, 14); }
  }),
  brick: () => pic('brick', 512, (g, s, r) => {
    g.fillStyle = '#2b2a3a'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { g.fillStyle = `hsl(${8 + r() * 10},${24 + r() * 10}%,${30 + r() * 12}%)`; g.fillRect(i * 96 + (j & 1) * 48 + 4, j * s / 12 + 4, 88, s / 12 - 8); }
  }),
  boards: () => pic('boards', 1024, (g, s, r) => planks(g, s, r, 222, 24, 22, 12)),
  gravel: () => pic('gravel', 512, (g, s, r) => {
    g.fillStyle = '#252a3c'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 2200; k++) { g.fillStyle = `hsl(${220 + r() * 30},14%,${16 + r() * 28}%)`; g.beginPath(); g.ellipse(r() * s, r() * s, 3 + r() * 7, 2 + r() * 5, r() * 3, 0, TAU); g.fill(); }
  }),
};

// ───── 忘れ物。どれも原点が底
const items = {
  suitcase(c, r) {
    const w = 1.7, h = 1.1, d = 0.75, out = [['gloss', put(soft(w, h, d, 0.16, c), [0, h / 2, 0])]];
    for (const x of [-0.45, 0.45]) out.push(['matte', put(box(0.13, h + 0.04, d + 0.16, '#3b2417'), [x, h / 2, 0])]);
    out.push(['metal', put(ringG(0.22, 0.045, '#d9a84e', 16, Math.PI), [0, h, 0])]);
    for (const x of [-1, 1]) for (const y of [0.1, h - 0.1]) out.push(['metal', put(box(0.2, 0.2, d + 0.12, '#c99a45'), [x * (w / 2 - 0.08), y, 0])]);
    // 荷札
    out.push(['matte', put(box(0.34, 0.2, 0.03, '#f2e2b8'), [0.15 + r() * 0.3, h * 0.72, d / 2 + 0.14], [0, 0, -0.35])], ['metal', tube([[0.1, h, 0.1], [0.2, h + 0.08, d / 2 + 0.1], [0.28, h * 0.8, d / 2 + 0.14]], 0.012, '#e0c080')]);
    return out;
  },
  hatbox(c) { return [['matte', put(rod(0.7, 0.7, 0.75, c, 28), [0, 0.375, 0])], ['gloss', put(rod(0.76, 0.76, 0.2, '#efe2c4', 28), [0, 0.82, 0]), put(box(0.16, 0.02, 1.54, '#b3352c'), [0, 0.93, 0]), put(box(1.54, 0.02, 0.16, '#b3352c'), [0, 0.93, 0]), put(ringG(0.16, 0.05, '#b3352c', 12), [0.12, 1.0, 0], [1.2, 0, 0.5]), put(ringG(0.16, 0.05, '#b3352c', 12), [-0.12, 1.0, 0], [1.2, 0, -0.5])]]; },
  books(c, r) {
    const out = []; let y = 0;
    for (let i = 0; i < 4; i++) { const w = 1.3 - r() * 0.4, h = 0.18 + r() * 0.1, a = (r() - 0.5) * 0.5, col = ['#8a2f3a', '#2f5a7a', '#3f6a4a', '#c08a3a'][i]; out.push(['gloss', put(box(w, h, 0.9, col), [0, y + h / 2, 0], [0, a, 0])], ['matte', put(box(w - 0.06, h - 0.08, 0.92, '#f4ead0'), [0.02, y + h / 2, 0], [0, a, 0])]); y += h; }
    return out;
  },
  umbrella(c) { return [['matte', put(tint(new THREE.ConeGeometry(0.3, 1.9, 10), c), [0, 1.15, 0], [Math.PI, 0, 0])], ['metal', put(rod(0.035, 0.035, 0.5, '#d9a84e', 6), [0, 2.3, 0]), put(ringG(0.17, 0.05, '#8a5a32', 14, Math.PI), [0.17, 2.55, 0]), put(rod(0.02, 0.02, 0.25, '#cfd6dc', 6), [0, 0.1, 0])], ['matte', put(ringG(0.2, 0.03, '#e8d8b0', 14), [0, 1.6, 0], [Math.PI / 2, 0, 0])]]; },
  bear(c) {
    const out = [['matte', put(orb(0.55, c), [0, 0.6, 0], null, [1, 1.1, 0.9]), put(orb(0.42, c), [0, 1.45, 0]), put(orb(0.17, '#e8cfa0'), [0, 1.35, 0.37]), put(orb(0.16, c), [-0.3, 1.82, 0]), put(orb(0.16, c), [0.3, 1.82, 0])]];
    for (const s of [-1, 1]) out.push(['matte', put(orb(0.22, c), [s * 0.5, 0.8, 0.2], [0, 0, s * 0.6], [0.8, 1.5, 0.8]), put(orb(0.24, c), [s * 0.34, 0.2, 0.45], null, [1, 0.85, 1.5])]);
    out.push(['gloss', put(orb(0.055, '#14100c'), [-0.15, 1.52, 0.39]), put(orb(0.05, '#14100c'), [0, 1.42, 0.53])], ['metal', put(rod(0.08, 0.08, 0.03, '#d9a84e', 10), [0.15, 1.52, 0.39], [Math.PI / 2, 0, 0])], ['matte', put(ringG(0.29, 0.08, '#b3352c', 18), [0, 1.1, 0], [Math.PI / 2, 0, 0]), put(box(0.16, 0.5, 0.07, '#b3352c'), [0.2, 0.85, 0.45], [-0.25, 0, 0.2])]);
    return out;
  },
  cage(c) {
    const out = [['metal', put(rod(0.62, 0.66, 0.14, '#c99a45', 20), [0, 0.07, 0]), put(ringG(0.6, 0.025, '#d9a84e', 28), [0, 1.0, 0], [Math.PI / 2, 0, 0]), put(ringG(0.14, 0.035, '#d9a84e', 14), [0, 1.83, 0])]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; out.push(['metal', put(ringG(0.6, 0.016, '#d9a84e', 20, Math.PI), [0, 1.1, 0], [0, a, 0])]); for (const s of [-0.6, 0.6]) out.push(['metal', put(rod(0.016, 0.016, 1.0, '#d9a84e', 5), [Math.cos(a) * s, 0.62, -Math.sin(a) * s])]); }
    out.push(['matte', put(orb(0.09, '#f2d25a'), [0.1, 0.55, 0.05], null, [1.3, 1, 1])]);
    return out;
  },
  camera() { return [['gloss', put(soft(1.1, 0.7, 0.45, 0.1, '#2a2a30'), [0, 0.35, 0])], ['metal', put(box(1.12, 0.16, 0.47, '#cfd6dc'), [0, 0.74, 0]), put(rod(0.26, 0.26, 0.28, '#aeb6c0', 20), [0, 0.38, 0.34], [Math.PI / 2, 0, 0])], ['gloss', put(orb(0.17, '#3a5a9a'), [0, 0.38, 0.46], null, [1, 1, 0.4])]]; },
  clock(c) { return [['gloss', put(rod(0.55, 0.55, 0.36, c, 28), [0, 0.68, 0], [Math.PI / 2, 0, 0])], ['matte', put(rod(0.45, 0.45, 0.02, '#fbf3dc', 28), [0, 0.68, 0.19], [Math.PI / 2, 0, 0]), put(box(0.05, 0.32, 0.02, '#20140c'), [0, 0.82, 0.21]), put(box(0.24, 0.05, 0.02, '#20140c'), [0.1, 0.68, 0.21])], ['metal', put(orb(0.2, '#d9a84e'), [-0.34, 1.22, 0], null, [1, 0.6, 1]), put(orb(0.2, '#d9a84e'), [0.34, 1.22, 0], null, [1, 0.6, 1]), put(rod(0.05, 0.05, 0.3, '#d9a84e', 6), [-0.3, 0.14, 0], [0, 0, -0.4]), put(rod(0.05, 0.05, 0.3, '#d9a84e', 6), [0.3, 0.14, 0], [0, 0, 0.4])]]; },
  yarn(c) { const out = [['matte', put(orb(0.42, c), [0, 0.42, 0])]]; for (let i = 0; i < 6; i++) out.push(['matte', put(ringG(0.42, 0.035, c, 24), [0, 0.42, 0], [i * 0.8, i * 1.3, 0])]); out.push(['matte', tube([[0.3, 0.15, 0.2], [0.8, 0.04, 0.5], [0.6, 0.04, 1.1], [1.3, 0.04, 1.2]], 0.035, c)], ['metal', put(rod(0.02, 0.02, 1.3, '#cfd6dc', 6), [0, 0.75, 0], [0.3, 0, 0.9])]); return out; },
  horse(c) {
    const out = [['gloss', put(soft(1.0, 0.45, 0.34, 0.16, c), [0, 0.8, 0]), put(soft(0.26, 0.65, 0.28, 0.11, c), [0.45, 1.15, 0], [0, 0, -0.4]), put(soft(0.5, 0.26, 0.28, 0.11, c), [0.65, 1.45, 0])], ['matte', put(box(0.14, 0.6, 0.1, '#2a1a10'), [0.34, 1.25, 0], [0, 0, -0.4]), put(box(0.4, 0.08, 0.38, '#b3352c'), [-0.05, 1.04, 0])]];
    for (const x of [-0.35, 0.35]) for (const z of [-0.12, 0.12]) out.push(['gloss', put(rod(0.07, 0.06, 0.55, c, 8), [x, 0.4, z], [0, 0, x * 0.5])]);
    for (const z of [-0.14, 0.14]) out.push(['gloss', put(ringG(1.1, 0.055, '#b3352c', 24, 1.2), [0, 1.18, z], [0, 0, -Math.PI / 2 - 0.6])]);
    return out;
  },
  glasses() { return [['metal', put(ringG(0.3, 0.035, '#d9a84e', 24), [-0.36, 0.06, 0], [Math.PI / 2, 0, 0]), put(ringG(0.3, 0.035, '#d9a84e', 24), [0.36, 0.06, 0], [Math.PI / 2, 0, 0]), put(box(0.14, 0.04, 0.04, '#d9a84e'), [0, 0.06, 0]), put(box(0.04, 0.04, 0.8, '#d9a84e'), [-0.66, 0.06, -0.4]), put(box(0.04, 0.04, 0.8, '#d9a84e'), [0.66, 0.06, -0.4])]]; },
  drum(c) { const out = [['gloss', put(rod(0.7, 0.7, 0.6, c, 24), [0, 0.32, 0])], ['matte', put(rod(0.68, 0.68, 0.02, '#f4ead0', 24), [0, 0.63, 0])], ['metal', put(ringG(0.7, 0.05, '#d9a84e'), [0, 0.6, 0], [Math.PI / 2, 0, 0]), put(ringG(0.7, 0.05, '#d9a84e'), [0, 0.05, 0], [Math.PI / 2, 0, 0])], ['matte', put(rod(0.035, 0.035, 1.1, '#c99a5a', 6), [0.1, 0.7, 0], [Math.PI / 2, 0.5, 0.1])]]; return out; },
  lamp(c) { return [['metal', put(rod(0.34, 0.42, 0.1, '#c99a45', 20), [0, 0.05, 0]), put(rod(0.045, 0.045, 1.1, '#d9a84e', 8), [0, 0.6, 0])], ['gloss', put(tint(new THREE.CylinderGeometry(0.22, 0.52, 0.45, 20, 1, true), c), [0, 1.3, 0])], ['glow', put(orb(0.2, '#ffd08a'), [0, 1.12, 0])]]; },
};
const COLS = ['#a8433a', '#2f6a7a', '#c08a3a', '#4f7a4a', '#7a4a7a', '#b86a3a', '#3f5a9a'];
const NAMES = ['suitcase', 'hatbox', 'books', 'umbrella', 'bear', 'cage', 'camera', 'clock', 'yarn', 'horse', 'glasses', 'drum', 'lamp', 'suitcase', 'books', 'suitcase'];

// 道の点と、時刻の段（0 青い夜、1 月明かり、2 朝）
const timeAt = (x, y, z) => (x < -12 ? mix(1, 2, ease(14, 30, -x)) : ease(2, 14, -z));
const clockU = { t: 0 };

// 始発が来てからの秒
const since = (w) => w.arrive ? w.t - w.arrive : -1;
// ゴールの玉から見た画面の右 r・下 d を、世界の座標にする
const at = (r, d, y) => [-32.5 + (r + d) * 0.707, y, -26 + (d - r) * 0.707];

// ───── 動く物
const mover = {
  // 開いた古傘。玉は傘布の上に乗る
  brolly(m, kit) {
    const o = new THREE.Group(), parts = [], N = 10, R = m.r;
    for (let i = 0; i < N; i++) {
      const g = new THREE.CircleGeometry(R, 4, i / N * TAU, TAU / N); g.rotateX(-Math.PI / 2);
      parts.push(['matte', paintBy(g, (x, y, z) => (i % 2 ? '#2f4f8a' : Math.hypot(x, z) > R * 0.5 ? '#8a2f4a' : '#a0405a'))]);
      const a = (i + 0.5) / N * TAU, edge = [Math.cos(i / N * TAU) * R, -0.02, -Math.sin(i / N * TAU) * R];
      parts.push(['metal', tube([[0, 0.012, 0], [edge[0] * 0.5, 0.012, edge[2] * 0.5], [edge[0], 0.0, edge[2]]], 0.022, '#cfd6dc', 6, 5), put(orb(0.07, '#e8d8b0', 8, 6), edge)]);
      parts.push(['matte', put(tint(new THREE.CircleGeometry(R * Math.sin(Math.PI / N), 8, Math.PI, Math.PI).rotateX(-Math.PI / 2), i % 2 ? '#274070' : '#762640'), [Math.cos(a) * R * Math.cos(Math.PI / N), -0.02, -Math.sin(a) * R * Math.cos(Math.PI / N)], [0, a + Math.PI / 2, 0])]);
      // 裏の骨
      parts.push(['metal', tube([[0, -0.9, 0], [edge[0] * 0.9, -0.14, edge[2] * 0.9]], 0.025, '#8f98a8', 2, 4)]);
    }
    parts.push(['matte', put(tint(new THREE.ConeGeometry(R * 0.99, 0.55, N * 2, 1, true), '#38222f'), [0, -0.33, 0], [Math.PI, 0, 0])]);
    parts.push(['metal', put(rod(0.22, 0.26, 0.05, '#d9a84e', 16), [0, 0.02, 0])]);
    o.add(lone(parts)); o.position.set(m.x, m.y, m.z);
    const stem = lone([['gloss', put(rod(0.11, 0.11, m.y - GROUND, '#7a4a2a', 10), [0, (m.y - GROUND) / -2, 0]), put(ringG(0.5, 0.11, '#7a4a2a', 20, Math.PI), [0.5, GROUND - m.y + 0.6, 0], [Math.PI, 0, 0])]]); stem.position.set(m.x, m.y, m.z);
    kit.anim.push(() => { o.rotation.y = m.yaw; });
    const g = new THREE.Group(); g.add(o, stem); return g;
  },
  // 置き時計の振り子
  pendulum(m, kit) {
    const o = new THREE.Group(), sw = lone([
      ['metal', put(rod(0.055, 0.055, m.len, '#e0c080', 8), [0, -m.len / 2, 0]), put(rod(m.r, m.r, 0.3, '#e0a845', 32), [0, -m.len, 0], [Math.PI / 2, 0, 0]), put(ringG(m.r, 0.07, '#ffe0a0', 36), [0, -m.len, 0]), put(ringG(m.r * 0.55, 0.035, '#8a5a20', 28), [0, -m.len, 0.16])],
      ['glow', put(orb(0.09, '#ffd890'), [0, -m.len, 0.18])],
    ]);
    sw.position.set(m.x, m.y, m.z);
    // 吊るしている木の枠
    const H = m.y - GROUND, frame = [];
    for (const x of [-1.85, 1.85]) frame.push(['gloss', put(box(0.13, H + 0.3, 0.16, '#5a2f1e'), [m.x + x, GROUND + H / 2, m.z])], ['metal', put(orb(0.18, '#d9a84e'), [m.x + x, m.y + 0.45, m.z])]);
    frame.push(['gloss', put(box(3.9, 0.14, 0.2, '#6a3a24'), [m.x, m.y + 0.18, m.z])], ['metal', put(rod(0.12, 0.12, 0.5, '#d9a84e'), [m.x, m.y, m.z], [Math.PI / 2, 0, 0])]);
    o.add(sw, lone(frame));
    kit.anim.push(() => { sw.rotation.z = m.th; });
    return o;
  },
  // 片方だけの靴。かかとから蹴り上げる
  shoe(m, kit) {
    // 横顔を押し出すと靴だと分かる(u がつま先→かかと)
    const side = (pts, w, bev, c) => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? sh.quadraticCurveTo(...q) : sh.lineTo(...q); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); return tint(g, c); };
    const o = new THREE.Group(), shoe = lone([
      ['gloss', side([[-1.2, 0.2], [0.95, 0.2], [1.0, 0.75, 0.9, 1.15], [0.55, 1.12], [0.4, 0.72, 0.15, 0.82], [-0.05, 1.12], [-0.25, 1.1], [-0.5, 0.66, -0.85, 0.6], [-1.3, 0.55, -1.2, 0.2]], 0.66, 0.1, '#b4402c'),
        side([[-1.24, 0.2], [-0.7, 0.2], [-0.72, 0.6, -0.95, 0.6], [-1.32, 0.55, -1.24, 0.2]], 0.7, 0.1, '#6e2418')],
      ['matte', side([[-1.28, 0], [1.02, 0], [1.02, 0.2], [-1.3, 0.2]], 0.78, 0.07, '#f4e6c4'), put(box(0.84, 0.09, 0.62, '#3a1e14'), [0, 0.02, 0.66]), put(ringG(0.27, 0.09, '#f4c89a', 20), [0, 1.2, 0.68], [Math.PI / 2, 0, 0], [1.1, 1.35, 1]), put(rod(0.24, 0.24, 0.05, '#2a0f08', 20), [0, 1.18, 0.68], null, [1.1, 1, 1.35])],
      ['matte', ...[0, 1, 2, 3].flatMap((i) => { const z = -0.62 + i * 0.19, y = 0.74 + i * 0.14; return [-1, 1].map((k) => put(box(0.66, 0.05, 0.07, '#fff4d8'), [0, y, z], [-0.62, k * 0.34, 0])); }), tube([[0, 1.2, 0], [0.55, 1.42, -0.15], [0.62, 1.05, 0.1], [0.75, 0.3, -0.2]], 0.04, '#fff4d8'), tube([[0, 1.2, 0], [-0.5, 1.4, -0.3], [-0.62, 0.9, -0.55], [-0.8, 0.2, -0.75]], 0.04, '#fff4d8')],
    ]);
    const back = V3([-m.dir[0], 0, -m.dir[1]]), pivot = new THREE.Group(), yaw = Math.atan2(back.x, back.z);
    pivot.position.set(m.x + back.x * 1.7, m.y, m.z + back.z * 1.7); pivot.rotation.y = yaw; pivot.add(shoe); o.add(pivot);
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r * 0.85, 0.045, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.5) }))); ring.position.set(m.x, m.y + 0.04, m.z); o.add(ring);
    const arrows = [0, 1, 2].map((i) => { const a = lone([['glow', put(box(0.34, 0.03, 0.09, '#d89040'), [-0.12, 0, 0], [0, -0.7, 0]), put(box(0.34, 0.03, 0.09, '#d89040'), [0.12, 0, 0], [0, 0.7, 0])]]); a.position.set(m.x + m.dir[0] * (0.5 + i * 0.4), m.y + 0.04, m.z + m.dir[1] * (0.5 + i * 0.4)); a.rotation.y = yaw; o.add(a); return a; });
    kit.anim.push((t, w) => {
      const a = w.t - m.hit, k = a >= 0 && a < 1.2 ? (a < 0.1 ? a / 0.1 : Math.max(0, 1 - (a - 0.1) / 1.1)) : 0;
      shoe.position.set(0, k * 0.45, -k * 1.0); shoe.rotation.x = k * 0.5 + Math.sin(t * 2.2) * 0.03;
      ring.scale.setScalar(1 + 0.08 * Math.sin(t * 4)); arrows.forEach((q, i) => { q.visible = (t * 3 - i) % 3 < 2; });
    });
    return o;
  },
  // 改札の扉
  flap(m, kit) {
    const o = new THREE.Group(), side = Math.sign(m.a[2] - (-26)), g = lone([
      ['gloss', put(soft(0.26, 0.5, 0.7, 0.08, '#d9624a'), [0, 0.32, 0])],
      ['metal', put(rod(0.09, 0.09, 0.66, '#cfd6dc', 12), [0, 0.33, side * 0.38])],
      ['glow', put(orb(0.07, '#8affc0'), [0, 0.72, side * 0.38])],
    ]);
    o.add(g); kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  // 逆さに開いた大きな傘の舟
  kasa(m, kit) {
    const o = new THREE.Group(), floorParts = [['gloss', put(box(m.hw * 2, m.th * 2, m.hd * 2, '#d8a23a'), [0, -m.th, 0])], ['matte', put(box(m.hw * 1.6, 0.012, m.hd * 1.6, '#f4dc90'), [0, 0.004, 0])]];
    o.add(lone(floorParts));
    const N = 12, canopy = [];
    for (let i = 0; i < N; i++) {
      const pts = [[0.3, -1.35], [1.0, -1.05], [1.7, -0.55], [2.3, 0.12]].map(([r, y]) => new THREE.Vector2(r, y));
      canopy.push(['matte', tint(new THREE.LatheGeometry(pts, 3, i / N * TAU, TAU / N), i % 2 ? '#f2b83a' : '#e8603a')]);
      const a = i / N * TAU, x = Math.sin(a), z = Math.cos(a);
      canopy.push(['metal', tube([[x * 0.3, -1.32, z * 0.3], [x * 1.72, -0.52, z * 1.72], [x * 2.36, 0.16, z * 2.36]], 0.045, '#f4ead0', 8, 4), put(orb(0.11, '#fff4d0', 8, 6), [x * 2.36, 0.16, z * 2.36])]);
    }
    for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU; canopy.push(['gloss', put(orb(0.34, i % 2 ? '#c8862a' : '#b8402a', 10, 7), [Math.sin(a) * 2.22, 0.06, Math.cos(a) * 2.22], [0, a, 0], [1.45, 0.16, 0.36])]); }
    const bowl = lone(canopy); bowl.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); q.material.side = THREE.DoubleSide; } });
    const stick = lone([['gloss', put(rod(0.09, 0.09, 2.4, '#8a5a32', 8), [-1.5, 0.2, -1.5]), put(ringG(0.45, 0.11, '#8a5a32', 20, Math.PI), [-1.95, 1.4, -1.5])], ['metal', put(rod(0.14, 0.14, 0.2, '#d9a84e'), [-1.5, 1.35, -1.5])]]);
    // 出入口の縁の灯り
    const gates = {}; for (const [k, sx] of [['e', 1], ['w', -1]]) { gates[k] = lone([['metal', put(box(0.07, 0.07, m.hd * 2, '#e8c060'), [0, m.wall, 0]), put(box(0.07, m.wall, 0.07, '#e8c060'), [0, m.wall / 2, -m.hd]), put(box(0.07, m.wall, 0.07, '#e8c060'), [0, m.wall / 2, m.hd])]]); gates[k].position.x = sx * (m.hw - 0.05); o.add(gates[k]); }
    o.add(lone([['metal', put(box(m.hw * 2, 0.06, 0.07, '#e8c060'), [0, m.wall, -m.hd + 0.04]), put(box(m.hw * 2, 0.06, 0.07, '#e8c060'), [0, m.wall, m.hd - 0.04]), ...[-0.5, 0, 0.5].flatMap((x) => [put(box(0.05, m.wall, 0.05, '#e8c060'), [x, m.wall / 2, -m.hd + 0.04]), put(box(0.05, m.wall, 0.05, '#e8c060'), [x, m.wall / 2, m.hd - 0.04])])]]));
    o.add(bowl, stick);
    const glow = halo('#ffc870', 0.45, 2.6); glow.position.y = -0.4; o.add(glow);
    // 風の筋
    const wm = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), wind = [], r = rng(5);
    for (let i = 0; i < 18; i++) { const q = fx(new THREE.Mesh(new THREE.BoxGeometry(0.5 + r(), 0.018, 0.018), wm)); q.userData.p = [r() * 9 - 4.5, r() * 4 - 2.4, r() * 6 - 3]; o.add(q); wind.push(q); }
    const paper = new THREE.PlaneGeometry(0.5, 0.34), pm = ['#f4e8cc', '#f2b8b0', '#b8d0f4', '#f4d878'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    const notes = [...Array(14)].map((_, i) => { const q = fx(new THREE.Mesh(paper, pm[i % 4])); o.add(q); return q; });
    const under = halo('#ffd080', 0.7, 5); under.position.y = -1.2; o.add(under);
    const trail = [...Array(24)].map((_, i) => { const q = halo(i % 3 ? '#ffc860' : '#fff0d0', 0.8, 0.75); o.add(q); return q; });
    let open = 0;
    kit.anim.push((t, w) => {
      o.position.set(m.px, m.py, m.pz);
      const away = w.ball.x < -29.5 ? ease(1.2, 2.8, since(w)) : 0;
      o.position.x += away * 7; o.position.y -= away * 2.2; o.position.z -= away * 3.5; o.scale.setScalar(1 - away * 0.35);
      const on = m.s > 0.001 && m.s < 0.999; open += ((on ? 1 : 0) - open) * 0.07;
      // 飛んでいるあいだだけ大きく開く。岸に着けば道の邪魔をしない大きさに戻る
      const k = 0.72 + 0.28 * ease(0, 1, Math.max(open, m.s)) + 0.42 * open; bowl.scale.set(k, 1.25 - Math.min(1, k) * 0.25, k); under.scale.setScalar(open + 0.001);
      // 通った跡に灯りが残る
      trail.forEach((q, i) => { const back = m.s - (m.going || 1) * (i + 1) * 0.028, on2 = open > 0.05 && back > 0 && back < 1; q.visible = on2; if (!on2) return; const e = back * back * (3 - 2 * back), a = Math.sin(Math.PI * e); q.position.set(mix(m.a[0], m.b[0], e) - m.px, m.a[1] + 6.5 * a - m.py - 0.6, m.a[2] - 1.6 * a - m.pz); q.scale.setScalar((1 - i / 30) * open); }); bowl.rotation.y = Math.sin(t * 0.8) * 0.08 + open * Math.sin(t * 2) * 0.12;
      wm.opacity = open * 0.5; wind.forEach((q, i) => { const [x, y, z] = q.userData.p; q.position.set(((x - t * 9 * (m.going || 1) + i) % 9 + 9) % 9 - 4.5, y, z); q.visible = open > 0.03; });
      notes.forEach((q, i) => { const a = i / 14 * TAU + t * 1.3, rr = 2.6 + (i % 3) * 0.6; q.position.set(Math.cos(a) * rr, -0.6 + Math.sin(t * 2 + i) * 0.7 + (i % 4) * 0.4, Math.sin(a) * rr); q.rotation.set(t * 2 + i, a, i); q.visible = open > 0.08; q.scale.setScalar(Math.min(1, open * 1.4)); });
      for (const k2 of ['e', 'w']) gates[k2].visible = !m.open.includes(k2);
    });
    return o;
  },
};

// ───── 路の外の景色
function scenery(kit) {
  const { group, anim, lv, world } = kit, B = batch(), r = rng(29);
  const flat = (w, d, x, y, z, map, rep, o = {}) => { const t = map.clone(); t.needsUpdate = true; t.repeat.set(w / rep, d / rep); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), phys({ map: t, bumpMap: t, bumpScale: 1.5, roughness: 0.75, ...o })); p.position.set(x, y, z); p.receiveShadow = true; group.add(p); return p; };
  // 係の部屋の床板と、駅の地面
  flat(120, 110, 50, GROUND - 0.02, -5, TEX.boards(), 9);
  flat(100, 110, -60, GROUND - 0.02, -5, TEX.gravel(), 5);
  // 窓から床へ落ちる月の光。ここが部屋の中だと分かる
  const pane = canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); g.filter = 'blur(3px)'; g.fillStyle = '#ffffff'; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.fillRect(20 + i * 112, 14 + j * 80, 96, 68); });
  const moon = new THREE.MeshBasicMaterial({ map: pane, color: '#a8c4ff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const [x, z, k] of [[4, 22, 1], [13, 19, 1], [24, 4, 1.1], [9, 4, 0.9], [-6, -6, 1], [8, -15, 1]]) { const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(4.6 * k, 8 * k).rotateX(-Math.PI / 2), moon)); q.position.set(x, GROUND + 0.05, z); q.rotation.y = 0.5; group.add(q); }
  for (const [x, z] of [[5, 19], [15, 16], [22, 8], [11, 6], [8, -12], [-4, -12], [2, 8]]) {
    const pool = halo('#ff9a40', 0.55, 4.2, true); pool.position.set(x, GROUND + 0.07, z); const g = halo('#ffc070', 0.6, 1.4); g.position.set(x, GROUND + 1.75, z); group.add(pool, g);
    thing(B, [x, GROUND, z], 0, 1.5, items.lamp('#b3352c'));
  }

  // 線路。傘が飛び越える
  for (const x of [-17.2, -23]) {
    for (let z = -55; z < 6; z += 1.1) B.add('flat', put(box(3, 0.16, 0.42, '#4a3a34'), [x, GROUND + 0.09, z]));
    for (const s of [-0.85, 0.85]) B.add('metal', put(box(0.14, 0.2, 62, '#c4cede'), [x + s, GROUND + 0.26, -24]));
  }
  for (const [x, s] of [[-13.6, 1], [-26.6, -1]]) { B.add('matte', put(box(1.6, 1.1, 62, '#6a6c80'), [x, GROUND + 0.55, -24]), put(box(0.16, 0.04, 62, '#e8ecf4'), [x - s * 0.55, GROUND + 1.12, -24]), put(box(0.4, 0.04, 62, '#e0b23a'), [x, GROUND + 1.12, -24])); }
  // 信号と街灯。暗い中に灯の列を置く
  const lit = [];
  const post = (x, z, h, c = '#ffd08a') => {
    B.add('metal', put(rod(0.09, 0.13, h, '#59647a', 8), [x, GROUND + h / 2, z]), put(box(0.7, 0.08, 0.12, '#59647a'), [x + 0.25, GROUND + h, z]));
    B.add('glow', put(orb(0.16, c), [x + 0.55, GROUND + h - 0.16, z])); B.add('gloss', put(tint(new THREE.ConeGeometry(0.34, 0.24, 14), '#2a3248'), [x + 0.55, GROUND + h + 0.03, z]));
    const g = halo(c, 0.55, 1.2); g.position.set(x + 0.55, GROUND + h - 0.18, z); const pool = halo(c, 0.3, 2.6, true); pool.position.set(x + 0.55, GROUND + 1.16, z); group.add(g, pool); if (x < -20) lit.push(g, pool);
  };
  for (let z = -48; z <= -6; z += 7) { post(-27.4, z + 2, 3.4); if (z < -30 || z > -18) post(-14, z, 3.2); }
  anim.push((t, w) => { const off = w.arrive ? ease(0.5, 2.5, w.t - w.arrive) : 0; for (const o of lit) o.scale.setScalar(1 - off * 0.85); });
  B.add('glow', put(orb(0.22, '#ff5a4a'), [-20.3, GROUND + 3.3, -38])); B.add('metal', put(rod(0.1, 0.1, 3.3, '#59647a', 8), [-20.3, GROUND + 1.65, -38]));

  // 道の占める所を調べて、忘れ物を置く
  const road = [...lv.cells.values()].map((c) => [c.x + 0.5, c.h[0], c.z + 0.5]);
  for (const s of lv.sheets) for (const p of s.pts) road.push([p[0], p[1], p[2]]);
  for (let s = 0; s <= 1; s += 0.05) road.push([mix(-15, -27, s), 8.5 + 6.5 * Math.sin(Math.PI * s), -26 - 1.6 * Math.sin(Math.PI * s)]);
  for (const [cx, cz] of [[17.5, 12]]) for (let a = 0; a < TAU; a += 0.5) road.push([cx + Math.cos(a) * 2.4, 11.5, cz + Math.sin(a) * 2.4]);
  // 画面の手前で道を隠さない高さの上限（視線は 1 進むごとに 0.69 上がる）
  const limit = (x, z) => {
    let top = 30;
    for (const [px, py, pz] of road) {
      const dx = x - px, dz = z - pz, along = (dx + dz) * 0.707, side = Math.abs(dx - dz) * 0.707;
      if (along > -1.6 && side < 2.4) top = Math.min(top, py - 0.9 + Math.max(0, along - 0.8) * 0.69);
    }
    return top;
  };
  const near = (x, z) => road.reduce((d, p) => Math.min(d, Math.hypot(p[0] - x, p[2] - z)), 99);
  const used = [];
  const free = (x, z, q) => !used.some((u) => Math.hypot(u[0] - x, u[1] - z) < q + u[2]);
  const item = (name, x, y, z, s, yaw, col) => thing(B, [x, y, z], yaw ?? FACE + (r() - 0.5) * 1.4, s, items[name](col || COLS[Math.floor(r() * COLS.length)], r));

  // 棚。路の近くの低い所に段を作り、忘れ物を並べる
  let shelves = 0;
  for (let k = 0; k < 2600 && shelves < 46; k++) {
    const x = -9 + r() * 36, z = -30 + r() * 52, top = Math.min(limit(x, z), limit(x + 1.3, z - 1.3), limit(x - 1.3, z + 1.3)), d = near(x, z);
    if (d < 2.6 || d > 9 || top < GROUND + 2.6 || !free(x, z, 1.7)) continue;
    used.push([x, z, 1.7]); shelves++;
    const h = Math.min(top - GROUND - 1.7, 2 + r() * 5), back = r() < 0.5;
    B.add('gloss', put(box(2.9, 0.2, 1.5, '#7a4a2c'), [x, GROUND + h, z], [0, FACE, 0]));
    for (const sx of [-1.3, 1.3]) for (const sz of [-0.6, 0.6]) B.add('matte', put(box(0.16, h, 0.16, '#4a2c1c'), [x + (sx + sz) * 0.707, GROUND + h / 2, z + (sz - sx) * 0.707]));
    if (h > 2.4) { B.add('gloss', put(box(2.9, 0.14, 1.5, '#6a3e26'), [x, GROUND + h * 0.45, z], [0, FACE, 0])); for (const s of [-0.7, 0.7]) item(NAMES[Math.floor(r() * NAMES.length)], x + s * 0.707, GROUND + h * 0.45 + 0.07, z - s * 0.707, 0.62); }
    const a = NAMES[(shelves * 5 + 1) % NAMES.length];
    item(a, x + (back ? -0.45 : 0), GROUND + h + 0.1, z + (back ? 0.45 : 0), 0.85);
    if (back) item(NAMES[(shelves * 3 + 7) % NAMES.length], x + 0.6, GROUND + h + 0.1, z - 0.6, 0.55);
  }
  // 床に積んだ荷物
  for (let k = 0, n = 0; k < 3000 && n < 90; k++) {
    const x = -10 + r() * 42, z = -36 + r() * 66, top = limit(x, z);
    if (top < GROUND + 1.8 || !free(x, z, 1.1)) continue;
    used.push([x, z, 1.1]); n++;
    const s = 0.8 + r() * 0.5;
    if (r() < 0.35 && top > GROUND + 3.6) { item('suitcase', x, GROUND, z, s); item('suitcase', x, GROUND + 1.14 * s, z, s * 0.82); if (r() < 0.6) item(NAMES[2 + Math.floor(r() * 10)], x, GROUND + 2.06 * s, z, 0.6); }
    else item(NAMES[n % NAMES.length], x, GROUND, z, s);
  }
  // 床に散る手紙と切符
  for (let i = 0; i < 260; i++) { const x = -11 + r() * 44, z = -36 + r() * 66; B.add('flat', put(box(0.5, 0.012, 0.34, ['#e8dcc0', '#cfd8ea', '#e8c8c0', '#f0e0a0'][i % 4]), [x, GROUND + 0.02 + i % 7 * 0.002, z], [0, r() * TAU, 0], 0.5 + r() * 0.8)); }

  // 奥の壁。忘れ物を高く積んだ棚。影は落とさず、三角形の少ない形だけで積む
  const cheap = (x, y, z, k, c) => {
    const m = place([x, y, z], [0, FACE + (r() - 0.5) * 0.6, 0], 1).clone(), add = (g) => B.add('flat', g.applyMatrix4(m));
    if (k === 0) { add(put(box(0.95, 0.66, 0.5, c), [0, 0.33, 0])); add(put(box(0.14, 0.68, 0.52, '#efe2c4'), [-0.25, 0.33, 0])); add(put(box(0.36, 0.08, 0.08, '#2a1810'), [0, 0.74, 0])); }
    else if (k === 1) { add(put(rod(0.38, 0.38, 0.5, c, 10), [0, 0.25, 0])); add(put(rod(0.42, 0.42, 0.1, '#efe2c4', 10), [0, 0.54, 0])); }
    else if (k === 2) { for (let i = 0; i < 3; i++) add(put(box(0.8 - i * 0.1, 0.17, 0.55, i === 1 ? '#efe2c4' : c), [i * 0.06 - 0.05, 0.09 + i * 0.18, 0])); }
    else { for (let i = 0; i < 4; i++) add(put(box(0.15, 0.55 + r() * 0.3, 0.45, i % 2 ? c : '#d8c8a0'), [i * 0.19 - 0.28, 0.36, 0])); }
  };
  const tall = (x, z, h, cols) => {
    const t = Math.min(h, limit(x, z) - GROUND); if (t < 2.5 || near(x, z) < 3.2) return;
    used.push([x, z, 1.5]);
    for (const s of [-1.35, 1.35]) B.add('flat', put(box(0.18, t, 0.18, '#3a2014'), [x + s * 0.707, GROUND + t / 2, z - s * 0.707]));
    for (let y = 0.4; y < t - 0.3; y += 1.35) {
      B.add('flat', put(box(2.9, 0.14, 1.0, '#7a4a2c'), [x, GROUND + y, z], [0, FACE, 0]));
      for (const s of [-0.85, 0.2, 1.05]) if (r() < 0.88) cheap(x + s * 0.707, GROUND + y + 0.07, z - s * 0.707, Math.floor(r() * 4), cols[Math.floor(r() * cols.length)]);
    }
  };
  const RED = ['#c8403a', '#e8d8b0', '#a82a2a', '#f4ead0'], SEA = ['#3a9aa8', '#7ac8c8', '#2f6a7a', '#e8dcb0'], AMB = ['#c8862a', '#e8b050', '#8a4a20', '#d8a860'];
  for (let i = 0; i < 7; i++) { tall(20.8 - i * 0.2, 9 - i * 2.9, 9.5 + r() * 2.5, RED); tall(21.5 - i * 2.9, -11.6 - r() * 1.2, 8.5 + r() * 3, i < 3 ? RED : SEA); }
  for (let i = 0; i < 8; i++) { tall(-4.6 - (i % 2) * 0.4, 1 - i * 2.8, 8 + r() * 3.5, i < 3 ? SEA : AMB); tall(1 - i * 1.6, -24.6 - (i % 2), 7 + r() * 2, AMB); }
  // 床の敷物と、こぼれた光。青い床をそのまま残さない
  const rugMat = (c) => phys({ color: c, roughness: 0.95 });
  for (const [x, z, w, d, c, a] of [[17.5, 4, 8, 13, '#7a1f20', 0], [17.5, 4, 6.8, 11.8, '#c8b490', 0], [17.5, 4, 5.6, 10.6, '#8a2a28', 0], [1.5, -12, 9, 14, '#6a3a14', 0], [1.5, -12, 7.6, 12.6, '#a87030', 0], [-5, -18.5, 11, 8, '#7a4a1c', 0.3], [23, -5, 6, 8, '#6a2a24', 0.4], [-4, -3, 6, 9, '#1f6a70', -0.3]]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), rugMat(c)); q.position.set(x, GROUND + 0.03 + (10 - w) * 0.002, z); q.rotation.y = a; q.receiveShadow = true; group.add(q);
  }
  for (const [x, y, z, rr, c, a] of [[17.5, 0, 6, 8, '#ff5a40', 0.16], [17.5, 0, -1, 7, '#ffe0b0', 0.12], [9.5, 0, -3.5, 12, '#40e8ff', 0.3], [1.5, 0, -11, 8, '#ffa020', 0.36], [-3, 0, -18.5, 8, '#ffb030', 0.36]]) { const q = halo(c, a, rr, true); q.position.set(x, GROUND + 0.09 + y, z); group.add(q); }
  for (const [x, y, z, c, pow, far] of [[17.5, 13.5, 5, '#ff5848', 10, 11], [16, 12.5, -1, '#ffe6c0', 3, 9], [9.5, 11.2, -3.5, '#50e8ff', 60, 15], [1.5, 15, -15, '#ffa828', 90, 15], [-4, 12, -18, '#ffb840', 45, 11]]) {
    const l = new THREE.PointLight(c, pow, far, 1.8); l.position.set(x, y, z); group.add(l);
  }
  // かばんから立つ水色の光
  for (let i = 0; i < 7; i++) { const q = halo('#70f0ff', 0.2, 2.4); q.position.set(5.5 + i * 1.5, 11.2, -6.4 + (i % 2)); group.add(q); anim.push((t) => q.scale.set(0.7, 1.3 + Math.sin(t * 1.4 + i) * 0.25, 1)); }

  // 路の上の飾り。場所ごとに姿を変える
  // 1. 棚の灯りと、荷札
  item('lamp', 0.7, 13.4, 12.6, 1.2, FACE, '#2f7a5a'); item('books', 3.9, 13.4, 12.5, 0.6, 0.2); item('clock', 0.6, 13.4, 15.3, 0.65, FACE, '#b3352c');
  const l1 = halo('#ffc070', 0.7, 2.4); l1.position.set(0.9, 14.7, 12.8); group.add(l1);
  const p1 = halo('#ffb060', 0.35, 2.8, true); p1.position.set(1.8, 13.42, 13.6); group.add(p1);
  for (const [x, z] of [[0.2, 12.2], [4.8, 12.2], [0.2, 15.8], [4.8, 15.8]]) B.add('gloss', put(box(0.3, 13.2 - GROUND, 0.3, '#5a3620'), [x, (13.2 + GROUND) / 2, z]));
  for (const y of [6.4, 9.8]) { B.add('gloss', put(box(4.9, 0.16, 3.9, '#6a3e26'), [2.5, y, 14])); item(y > 8 ? 'hatbox' : 'suitcase', 1.3, y + 0.08, 14.2, 0.9, FACE); item(y > 8 ? 'yarn' : 'drum', 3.4, y + 0.08, 14, 0.9, FACE); }
  // 2. 手袋の指。帯の下から 4 本のぞき、反対側に親指
  const finger = (pts, rad, c) => {
    const end = pts[pts.length - 1];
    B.add('knit', tube(pts, rad, c, 14, 9), put(orb(rad, c, 9, 7), end));
  };
  // 掌から指までひと続きに。指は隣と触れる太さ
  { const g = soft(6.4, 3.3, 0.75, 1.3, '#d8443c'); g.rotateX(Math.PI / 2); g.rotateZ(-0.235); g.rotateY(0.26); g.translate(8.3, 12.05, 13.2); B.add('knit', g); }
  [[7.0, 0.82], [8.08, 1.04], [9.16, 1.14], [10.24, 0.86]].forEach(([x, k]) => { const y = 13.4 - (x - 5) * 0.24, z = 14 - (x - 5) * 0.27; finger([[x - 0.1, y - 0.55, z + 0.9], [x + 0.05, y - 0.55, z + 1.7], [x + 0.14, y - 0.75, z + 1.7 + 0.75 * k], [x + 0.2, y - 1.15, z + 1.8 + 1.35 * k]], 0.53, '#d8443c'); });
  finger([[6.2, 12.5, 13], [6.5, 12.3, 11.6], [7.4, 11.75, 10.8], [8.3, 11.3, 10.5]], 0.55, '#d8443c');
  B.add('matte', put(rod(1.35, 1.35, 0.9, '#efe4c8'), [4.95, 12.6, 14], [0, 0, Math.PI / 2], [1, 1, 1.15]));
  for (let i = 0; i < 5; i++) B.add('matte', put(ringG(1.37, 0.06, i % 2 ? '#d8c8a8' : '#b83a34', 40), [4.58 + i * 0.19, 12.6, 14], [0, Math.PI / 2, 0], [1.15, 1, 1]));
  // 4. 手紙の橋の脇に、赤い丸い郵便箱（印のない形）
  const post4 = (x, z, h) => { B.add('gloss', put(rod(0.55, 0.55, 1.3, '#b8322a', 20), [x, h + 0.65, z]), put(orb(0.62, '#a82a24'), [x, h + 1.32, z], null, [1, 0.6, 1])); B.add('matte', put(box(0.5, 0.1, 0.06, '#20100c'), [x + 0.39, h + 1.0, z + 0.41], [0, FACE, 0])); };
  post4(15.6, 1.3, 9.4); B.add('gloss', put(box(1.6, 9.4 - GROUND, 1.6, '#4a3020'), [15.6, (9.4 + GROUND) / 2, 1.3]));
  for (const [x, y, z] of [[16.1, 11.7, 8.1], [19.4, 10.9, 4], [15.5, 11.3, 2.6], [19.2, 11.6, 0.4]]) { const e = lone([['matte', box(0.8, 0.04, 0.55, '#f4e8cc'), put(box(0.14, 0.02, 0.17, '#b3352c'), [0.26, 0.03, -0.13])]]); e.position.set(x, y, z); group.add(e); anim.push((t) => { e.position.y = y + Math.sin(t * 1.3 + x * 3) * 0.3; e.rotation.set(Math.sin(t * 0.9 + z) * 0.35, t * 0.4 + x, Math.cos(t * 1.1 + x) * 0.25); }); }

  // 5. かばんの海。ふた、角金、灯台と紙の舟
  const leather = '#8a4a2a';
  B.add('gloss', put(box(11.6, 1.6, 0.34, leather), [9.5, 9.5, 0.2]), put(box(11.6, 0.3, 0.5, '#5a2e18'), [9.5, 10.45, 0.2]));
  B.add('gloss', put(box(11.6, 1.6, 0.34, leather), [9.5, 9.5, -7.2]));
  for (const x of [3.75, 15.25]) for (const z of [0.2, -7.2]) B.add('metal', put(box(0.55, 0.55, 0.6, '#d9a84e'), [x, 10.3, z]));
  for (const x of [6.6, 12.4]) B.add('metal', put(box(0.8, 0.5, 0.12, '#d9a84e'), [x, 10.0, 0.42]), put(ringG(0.3, 0.07, '#e8c060', 16, Math.PI), [x, 10.3, 0.44]));
  const LID = -1.25, hinge = [9.5, 10.15, -7.45], onLid = (d, lift = 0) => [hinge[0], hinge[1] + d * Math.cos(LID) + lift * -Math.sin(LID), hinge[2] + d * Math.sin(LID) + lift * Math.cos(LID)];
  B.add('gloss', put(box(11.6, 4.6, 0.3, '#6a3820'), onLid(2.3, -0.2), [LID, 0, 0]));
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 4.1), phys({ roughness: 0.6, emissive: lin('#ffffff'), emissiveIntensity: 0.32, map: canvasTex(1024, (g, s) => {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#142a5a'); q.addColorStop(0.62, '#3a6aa0'); q.addColorStop(0.63, '#1d4a70'); q.addColorStop(1, '#2a7a8a'); g.fillStyle = q; g.fillRect(0, 0, s, s);
    const rr = rng(8); g.fillStyle = '#fff4d0'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(rr() * s, rr() * s * 0.55, 1.5 + rr() * 3, 0, TAU); g.fill(); }
    g.beginPath(); g.ellipse(s * 0.72, s * 0.2, 46, 84, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(220,240,255,.45)'; g.lineWidth = 5; for (let i = 0; i < 26; i++) { const x = rr() * s, y = s * (0.66 + rr() * 0.3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 16, x + 60, y); g.stroke(); }
    // 旅先のちぎれた札。字は書かない
    for (const [x, y, c, a] of [[0.13, 0.22, '#d9624a', -0.2], [0.88, 0.45, '#e6b23c', 0.15], [0.32, 0.12, '#5f9a6a', 0.1]]) { g.save(); g.translate(x * s, y * s); g.rotate(a); g.fillStyle = c; g.fillRect(-70, -46, 140, 92); g.strokeStyle = '#fbf3dc'; g.lineWidth = 7; g.strokeRect(-58, -34, 116, 68); g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.stroke(); g.restore(); }
  }) }));
  lid.material.emissiveMap = lid.material.map; lid.position.set(...onLid(2.3, -0.02)); lid.rotation.x = LID; group.add(lid);
  // 灯台
  B.add('matte', put(orb(0.9, '#8a8a90'), [3.9, 10.4, -7], null, [1, 0.5, 1]), put(rod(0.3, 0.48, 1.9, '#f4ead8', 16), [3.9, 11.6, -7]), put(rod(0.41, 0.43, 0.3, '#c23a30', 16), [3.9, 11.35, -7]), put(rod(0.34, 0.36, 0.3, '#c23a30', 16), [3.9, 12.15, -7]));
  B.add('glow', put(orb(0.24, '#ffe0a0'), [3.9, 12.8, -7])); B.add('gloss', put(tint(new THREE.ConeGeometry(0.42, 0.42, 16), '#c23a30'), [3.9, 13.2, -7]));
  const beam = halo('#ffe0a0', 0.8, 1.6); beam.position.set(3.9, 12.8, -7); group.add(beam); anim.push((t) => beam.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(t * 2.2))));
  for (const [x, z, c, p] of [[6, -5.6, '#fbf6e8', 0], [11.6, -1.2, '#f2c8c0', 2], [9.6, -6, '#cfe0f4', 4]]) {
    const hull = new THREE.ConeGeometry(0.5, 0.34, 4); const boat = lone([['matte', put(tint(hull, c), [0, 0.02, 0], [Math.PI, 0, 0], [1.3, 1, 0.55]), put(tint(new THREE.ConeGeometry(0.3, 0.55, 4), c), [0, 0.45, 0], null, [1, 1, 0.3])]]);
    group.add(boat); anim.push((t) => { boat.position.set(x + Math.sin(t * 0.4 + p) * 0.5, 10.28 + Math.sin(t * 2 + p) * 0.05, z); boat.rotation.set(0, Math.sin(t * 0.3 + p) * 0.6, Math.sin(t * 2.3 + p) * 0.1); });
  }
  for (let i = 0; i < 9; i++) B.add('gloss', put(tint(new THREE.ConeGeometry(0.2, 0.14, 10), ['#f4c8b0', '#f0e4c0', '#c8d8f0'][i % 3]), [4.6 + i * 1.15, i % 2 ? 10.45 : 10.4, i % 2 ? 0.15 : -7.05]));

  // 6. 置き時計の大きな文字盤と歯車
  B.add('gloss', put(box(5.4, 9, 0.6, '#4a2416'), [1.5, 11.5, -22.6]));
  B.add('matte', put(rod(2.05, 2.05, 0.1, '#f4e8c8', 40), [1.5, 13.6, -22.25], [Math.PI / 2, 0, 0]));
  B.add('metal', put(ringG(2.1, 0.16, '#d9a84e', 48), [1.5, 13.6, -22.18]), put(orb(0.2, '#d9a84e'), [1.5, 13.6, -22.05]), put(tint(new THREE.ConeGeometry(0.5, 1, 4), '#d9a84e'), [1.5, 16.6, -22.6]), put(orb(0.3, '#d9a84e'), [-1.1, 16.3, -22.6]), put(orb(0.3, '#d9a84e'), [4.1, 16.3, -22.6]));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.add('matte', put(box(0.1, i % 3 ? 0.22 : 0.42, 0.04, '#3a2414'), [1.5 + Math.sin(a) * 1.68, 13.6 + Math.cos(a) * 1.68, -22.18], [0, 0, -a])); }
  const hands = [[1.0, 0.13, 0.09], [1.55, 0.09, 1.1]].map(([len, wd, sp]) => { const h = lone([['matte', put(box(wd, len, 0.04, '#20140c'), [0, len / 2 - 0.15, 0])]]); h.position.set(1.5, 13.6, -22.1); group.add(h); anim.push((t) => { h.rotation.z = -t * sp; }); return h; });
  const face = halo('#ffe4b0', 0.28, 3.4); face.position.set(1.5, 13.6, -21.9); group.add(face);
  for (const [x, y, z, rr, sp] of [[-0.5, 8.6, -8.5, 1.1, 0.4], [-0.5, 7.4, -11.8, 1.5, -0.3], [-0.5, 9, -15.6, 0.9, 0.5]]) {
    const parts = [['metal', ringG(rr, 0.14, '#c99a45', 32), ringG(rr * 0.3, 0.1, '#c99a45', 16)]]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; parts.push(['metal', put(box(0.24, 0.3, 0.2, '#c99a45'), [Math.cos(a) * (rr + 0.2), Math.sin(a) * (rr + 0.2), 0], [0, 0, a - Math.PI / 2])]); if (i % 3 === 0) parts.push(['metal', put(box(rr * 2, 0.1, 0.08, '#b08a3a'), [0, 0, 0], [0, 0, a])]); }
    const gear = lone(parts), hold = new THREE.Group(); hold.add(gear); hold.position.set(x, y, z); hold.rotation.y = -Math.PI / 2; group.add(hold); anim.push((t) => { gear.rotation.z = t * sp; });
  }

  // 7. 楽器の箱。ふたと楽器
  B.add('gloss', put(box(8.4, 1.0, 0.3, '#2a1a30'), [-4, 8.3, -16.7]), put(box(8.4, 2.3, 0.3, '#2a1a30'), [-4, 9.75, -20.45]));
  B.add('matte', put(box(7.8, 1.8, 0.08, '#8a2a4a'), [-4, 9.95, -20.27]));
  B.add('metal', put(box(8.4, 0.1, 0.36, '#d9a84e'), [-4, 10.95, -20.45]), put(box(8.4, 0.1, 0.36, '#d9a84e'), [-4, 8.85, -16.7]));
  // ホルン、笛
  B.add('metal', put(ringG(0.6, 0.11, '#e8b850', 32), [-2.4, 10.2, -20.05]), put(tint(new THREE.CylinderGeometry(0.75, 0.13, 1.1, 24, 1, true), '#e8b850'), [-1.3, 9.8, -19.95], [0, 0, -1.9]), put(rod(0.09, 0.09, 3.0, '#cfd6dc', 10), [-5.6, 10.3, -20.1], [0, 0, 1.2]));
  for (let i = 0; i < 6; i++) B.add('metal', put(orb(0.13, '#e8eef4'), [-6.6 + i * 0.37, 10.1 + i * 0.1, -20.0]));
  const keys = [...Array(8)].map((_, i) => { const x = -i - 0.5, y = 8.5 + (x + 8) / 4, m = new THREE.MeshBasicMaterial({ color: ['#ffb060', '#ffe080', '#90ffb0', '#90c0ff'][i % 4], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), p = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.9).rotateX(-Math.PI / 2), m)); p.position.set(x, y + 0.03, -18.5); p.rotation.z = Math.atan(0.25); group.add(p); return m; });
  const notes = [...Array(6)].map((_, i) => { const n = lone([['glow', put(orb(0.13, '#ffd890'), [0, 0, 0], [0, 0, 0.4], [1.3, 0.9, 1]), put(box(0.05, 0.55, 0.05, '#ffd890'), [0.15, 0.3, 0]), put(box(0.24, 0.1, 0.05, '#ffd890'), [0.27, 0.52, 0], [0, 0, -0.5])]]); n.quaternion.copy(FACING); n.visible = false; group.add(n); return { n, t: -9, x: 0, y: 0 }; });
  let last = -1, slot = 0;
  anim.push((t, w) => {
    if (w.keys >= 0 && w.keys !== last) { keys[w.keys].opacity = 0.9; const q = notes[slot++ % 6]; q.t = t; q.x = -w.keys - 0.5; q.y = 9 + (q.x + 8) / 4; }
    last = w.keys;
    for (const m of keys) m.opacity *= 0.94;
    for (const q of notes) { const a = t - q.t; q.n.visible = a >= 0 && a < 1.4; q.n.position.set(q.x + Math.sin(a * 5) * 0.2, q.y + a * 1.6, -19.2); q.n.scale.setScalar(Math.max(0.01, 1.3 - a * 0.8)); }
  });

  // 8. 改札とホーム
  for (const z of [-28.15, -23.85]) { B.add('gloss', put(soft(2.0, 1.0, 0.75, 0.16, '#3a5a7a'), [-11, 9.0, z])); B.add('metal', put(box(2.02, 0.1, 0.77, '#cfd6dc'), [-11, 9.52, z])); B.add('glow', put(box(0.34, 0.04, 0.24, '#8affc0'), [-10.35, 9.59, z])); }
  for (const [x, z] of [[-13.7, -29.7], [-6.3, -29.7]]) { B.add('metal', put(rod(0.08, 0.1, 3, '#7a86a0', 8), [x, 10, z])); B.add('glow', put(soft(0.5, 0.3, 0.5, 0.08, '#ffd8a0'), [x, 11.6, z])); const g = halo('#ffd090', 0.6, 1.6); g.position.set(x, 11.6, z); group.add(g); const p = halo('#ffc880', 0.3, 2.4, true); p.position.set(x + 0.8, 8.52, z + 0.8); group.add(p); }
  // ホームの土台
  for (const [x, z] of [[-10, -26], [-10, -18.5], [-32, -26]]) B.add('matte', put(box(6.4, 7.6 - GROUND, 6.4, '#3a3a52'), [x, (7.6 + GROUND) / 2, z]));
  // 古いベンチと置き忘れた傘
  const bench = (x, z) => { B.add('gloss', put(box(2.4, 0.14, 0.7, '#8a5a34'), [x, 9.15, z]), put(box(2.4, 0.6, 0.12, '#8a5a34'), [x, 9.7, z - 0.36])); for (const s of [-1, 1]) B.add('metal', put(box(0.1, 0.65, 0.66, '#3a4050'), [x + s, 8.82, z])); };
  bench(-8, -30.6); bench(-30, -30.6);
  // 終点。線路の向こうに駅舎と町、ホームの端に荷物と花
  for (let i = 0; i < 6; i++) {
    const x = -27 - i * 4.4, h = 3.2 + (i % 3) * 0.9, z = -37.5;
    B.add('matte', put(box(4.2, h, 2.4, ['#8a5a5a', '#5a6a8a', '#8a7a5a'][i % 3]), [x, GROUND + h / 2, z]));
    B.add('gloss', put(tint(new THREE.ConeGeometry(3.3, 1.6, 4), ['#7a3a3a', '#2a4a5a', '#5a3a5a'][i % 3]), [x, GROUND + h + 0.8, z], [0, FACE, 0], [1, 1, 0.62]));
    for (const dx of [-1.2, 0.2, 1.5]) B.add(r() < 0.65 ? 'glow' : 'gloss', put(box(0.6, 0.75, 0.05, '#c88a48'), [x + dx, GROUND + h * 0.55, z + 1.23]));
  }
  const trunk = (x, z, h) => B.add('matte', put(rod(0.11, 0.15, h, '#5a3a24', 6), [x, GROUND + h / 2, z]));
  const tree = (x, z, kind, q) => {
    if (kind === 0) { trunk(x, z, q); B.add('matte', put(tint(new THREE.SphereGeometry(q * 0.55, 8, 7), '#c8923a'), [x, GROUND + q * 2.1, z], null, [0.85, 2.3, 0.85])); } // 背の高いポプラ
    else if (kind === 1) { trunk(x, z, q * 0.6); for (let i = 0; i < 3; i++) B.add('matte', put(tint(new THREE.ConeGeometry(q * (1.05 - i * 0.24), q * 1.1, 9), ['#2f5a44', '#3a6a48', '#4a7a4c'][i]), [x, GROUND + q * (0.9 + i * 0.62), z])); } // もみ
    else { trunk(x, z, q * 1.2); for (const [dx, dy, dz, k] of [[0, 1.7, 0, 0.95], [0.75, 1.35, -0.3, 0.65], [-0.65, 1.4, 0.45, 0.7], [0.1, 2.35, 0.2, 0.6]]) B.add('matte', put(tint(new THREE.IcosahedronGeometry(q * k, 1), dy > 2 ? '#c8a050' : '#8a9a4a'), [x + dx * q, GROUND + dy * q, z + dz * q])); } // 枝を広げた木
  };
  for (let i = 0; i < 34; i++) { const [x, , z] = at(-13 + r() * 9, -9 + r() * 17, 0); if (x < -38.8) tree(x, z, i % 3, 0.6 + r() * 0.6); }
  // 草地と畑と道。一面の砂利にしない
  const noise = (base, dots) => canvasTex(256, (g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let k = 0; k < 900; k++) { g.fillStyle = dots[k % dots.length]; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 3, 0, TAU); g.fill(); } });
  const GRASS = noise('#6a7a48', ['#8a9a50', '#4a6a40', '#c8b060']), FIELD = noise('#a87a4a', ['#c89a5a', '#8a5a38', '#d8b070']), ROAD = noise('#c0a088', ['#d8b8a0', '#a08070']);
  const patch = (rr, dd, w, d, map, lift = 0) => { const t = map.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4); const q = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28).rotateX(-Math.PI / 2), phys({ map: t, roughness: 0.95 })); q.scale.set(w, 1, d); q.position.set(...at(rr, dd, GROUND + 0.03 + lift)); q.rotation.y = FACE; q.receiveShadow = true; group.add(q); };
  patch(-10, -2, 13, 15, GRASS); patch(-6, -12, 14, 7, FIELD, 0.01); patch(6, -13, 13, 6, GRASS, 0.012); patch(-3, 9, 14, 8, GRASS, 0.014); patch(-7, 4, 16, 2.2, ROAD, 0.03); patch(11, -6, 8, 6, FIELD, 0.02);
  for (let i = 0; i < 110; i++) { const [x, , z] = at(-13 + r() * 12, -6 + r() * 16, 0); if (x < -38.8) B.add('flat', put(tint(new THREE.IcosahedronGeometry(0.1 + r() * 0.08, 0), ['#f4d860', '#f49a80', '#f4f0e0', '#7a9a4a'][i % 4]), [x, GROUND + 0.1, z])); }
  // 町並み。丘の手前に小さな家と窓の灯
  for (let i = 0; i < 24; i++) {
    const [x, , z] = at(-13 + i * 1.15 + r() * 0.6, -11.5 - (i % 3) * 1.6 - r(), 0), h = 0.9 + r() * 1.3, w = 1 + r() * 0.6, turn = r() < 0.5 ? FACE : -FACE;
    B.add('matte', put(box(w, h, 1.1, ['#e8c8a8', '#c8a8b8', '#a8b0c8', '#d8b890'][i % 4]), [x, GROUND + h / 2, z], [0, turn, 0]));
    B.add('gloss', put(tint(new THREE.ConeGeometry(w * 0.82, 0.8, 4), ['#a84a3a', '#5a5a8a', '#8a4a5a'][i % 3]), [x, GROUND + h + 0.4, z], [0, turn + FACE, 0]));
    for (const [dx, dz] of [[0.566, 0.566], [-0.2, 0.75]]) B.add('glow', put(box(0.24, 0.3, 0.24, '#b88040'), [x + dx * w * 0.8 * 0.9, GROUND + h * 0.55, z + dz * 0.8]));
  }
  // 朝もやの丘。稜線を 3 段に重ね、奥ほど高く薄くする
  [[-16.5, '#4f6a58', 1.3, 0.4], [-19.5, '#8a7488', 2.6, 2.1], [-23, '#c8a0a4', 4.1, 4.4]].forEach(([dd, c, h, ph], n) => {
    const top = (u) => h * (0.68 + 0.22 * Math.sin(u * 0.42 + ph) + 0.12 * Math.sin(u * 1.07 + ph * 2)), ridge = new THREE.Shape().moveTo(-25, -0.2);
    for (let u = -25; u <= 25; u += 0.8) ridge.lineTo(u, top(u));
    ridge.lineTo(25, -0.2);
    B.add('flat', put(tint(new THREE.ExtrudeGeometry(ridge, { depth: 0.3, bevelEnabled: false }), c), at(0, dd, GROUND), [0, FACE, 0]));
    if (n < 2) for (let i = 0; i < 26; i++) { const u = -22 + i * 1.7 + r(); B.add('flat', put(tint(new THREE.ConeGeometry(0.2 + r() * 0.12, 0.7, 6), n ? '#76607a' : '#365244'), at(u, dd + 0.2, GROUND + top(u) + 0.15))); }
  });
  for (const [dd, a] of [[-15.5, 0.3], [-20.5, 0.4]]) for (let i = 0; i < 7; i++) { const q = halo('#ffd0b0', a * 0.5, 4.5); q.position.set(...at(-15 + i * 5, dd, GROUND + 0.8)); q.scale.set(1.4, 0.4, 1); group.add(q); }
  // 丘のふもとを走る、もう 1 本の始発
  const far = lone([0, 1, 2, 3].flatMap((i) => [['gloss', put(box(2.3, 0.8, 0.8, '#d8c8a0'), [i * 2.45, 0.6, 0]), put(box(2.34, 0.2, 0.84, '#a8403a'), [i * 2.45, 1.08, 0])], ['glow', put(box(1.9, 0.3, 0.82, '#c89048'), [i * 2.45, 0.68, 0])]]));
  far.rotation.y = FACE; group.add(far);
  anim.push((t) => { far.position.set(...at(-11 + (t * 0.5) % 12, -9.6, GROUND + 0.1)); });
  for (let z = -34; z < -6; z += 1.3) { B.add('gloss', put(box(0.14, 1.1, 0.5, '#d8c8a8'), [-38.2, GROUND + 0.55, z])); }
  item('suitcase', -29, 8.52, -29.2, 0.9, FACE, '#a8433a'); item('hatbox', -30.6, 8.52, -29.4, 0.6, FACE, '#2f6a7a'); item('suitcase', -33.6, 8.52, -29.4, 0.6, 1.2, '#c08a3a');
  for (const [x, z] of [[-32.2, -29.6], [-28.6, -22.6]]) {
    B.add('gloss', put(rod(0.3, 0.22, 0.45, '#b8623a', 12), [x, 8.75, z]));
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.08 + i * 0.025; B.add('matte', put(orb(0.12, ['#f4d040', '#f47a8a', '#f4f0e0'][i % 3], 7, 5), [x + Math.cos(a) * q, 9.12 + r() * 0.14, z + Math.sin(a) * q]), put(orb(0.11, '#4a8a4a', 6, 4), [x + Math.sin(a) * q, 9.0, z + Math.cos(a) * q])); }
  }
  // 駅の時計
  B.add('metal', put(rod(0.09, 0.12, 3.4, '#3a4a6a', 8), [-36.3, 10.2, -30.3]));
  B.add('gloss', put(rod(0.75, 0.75, 0.35, '#2a3a5a'), [-36.3, 12.3, -30.3], [Math.PI / 2, 0, -FACE]));
  for (const k of [1]) { B.add('glow', put(rod(0.6, 0.6, 0.02, '#d8c8a0'), [-36.17, 12.3, -30.17], [Math.PI / 2, 0, -FACE])); B.add('matte', put(box(0.07, 0.42, 0.03, '#20140c'), [-36.14, 12.46, -30.14], [0, FACE, 0]), put(box(0.07, 0.3, 0.03, '#20140c'), [-36.14, 12.17, -30.14], [0, FACE, 0])); }

  B.flush(group);
  return { world };
}

// ───── 隠し物
function eggs(kit) {
  const { group, anim } = kit;
  // a. 靴の相手。見つけると 2 足そろって踵を鳴らす
  const shoe = (c) => lone([['gloss', put(soft(0.34, 0.2, 0.62, 0.09, c), [0, 0.13, 0]), put(orb(0.2, c), [0, 0.11, 0.26], null, [0.9, 0.55, 1]), put(box(0.36, 0.05, 0.72, '#3a1e14'), [0, 0.025, 0.05])], ['matte', put(rod(0.12, 0.12, 0.04, '#2a140c', 12), [0, 0.23, -0.1])], ['metal', put(box(0.3, 0.03, 0.06, '#e8c060'), [0, 0.25, 0.1])]]);
  const a = shoe('#c8423a'), b = shoe('#c8423a'); a.position.set(-8.5, 8.5, -29.4); a.rotation.y = 0.7; b.position.set(-6.8, 8.5, -28.3); b.rotation.set(0, -0.9, 0); group.add(a, b);
  const sh = halo('#ffd890', 0.9, 1.3); sh.visible = false; sh.position.set(-8.3, 8.9, -29.3); group.add(sh);
  anim.push((t, w) => {
    const f = w.found?.shoe; sh.visible = f !== undefined;
    if (f === undefined) { a.rotation.z = 0; b.position.set(-6.8, 8.5, -28.3); b.rotation.set(0, -0.9, 0); a.position.y = 8.5; return; }
    const k = ease(0, 0.9, w.t - f), tap = w.t - f > 0.9 ? Math.abs(Math.sin((w.t - f) * 6)) * Math.max(0, 1 - (w.t - f - 0.9) / 2) : 0;
    b.position.set(mix(-6.8, -8.05, k), 8.5 + Math.sin(k * Math.PI) * 0.8 + tap * 0.18, mix(-28.3, -29.75, k)); b.rotation.set(0, mix(-0.9, 0.7, k), 0); a.position.y = 8.5 + tap * 0.18; a.rotation.z = -tap * 0.2; b.rotation.z = tap * 0.2;
  });
  // b. 折り鶴
  const wingG = () => { const g = new THREE.BufferGeometry(), v = [0, 0, -0.14, 0, 0, 0.14, 0.62, 0.16, 0]; g.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...v.slice(3, 6), ...v.slice(0, 3), ...v.slice(6)], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); return tint(g, '#fbf0d8'); };
  const crane = new THREE.Group(), wl = lone([['gloss', wingG()]]), wr = lone([['gloss', wingG().rotateY(Math.PI)]]);
  crane.add(wl, wr, lone([['gloss', put(tint(new THREE.ConeGeometry(0.14, 0.6, 4), '#fbf0d8'), [0, 0.02, 0.3], [Math.PI / 2, 0, 0]), put(tint(new THREE.ConeGeometry(0.08, 0.6, 4), '#e8604a'), [0, 0.18, -0.36], [-1.0, 0, 0])]]));
  group.add(crane);
  anim.push((t, w) => {
    const f = w.found?.crane;
    if (f === undefined) { crane.position.set(2.75, 10.75, -15.6); crane.rotation.set(0, -0.8, 0); wl.rotation.z = 0.25; wr.rotation.z = -0.25; return; }
    const q = w.t - f, k = ease(0, 1.2, q), flap = Math.sin(q * 11) * 0.7;
    crane.position.set(mix(2.75, 1.5 + Math.sin(q * 0.9) * 2.2, k), 10.75 + k * 2.6 + Math.sin(q * 3) * 0.2, mix(-15.6, -15.6 + Math.cos(q * 0.9) * 2.2, k)); crane.rotation.y = q * 0.9 + 1.2; wl.rotation.z = flap; wr.rotation.z = -flap;
  });
  // c. 鈴を鳴らすと、暗がりの猫が目を開ける
  const bell = lone([['metal', put(tint(new THREE.CylinderGeometry(0.11, 0.26, 0.32, 18, 1, false), '#f0c050'), [0, -0.22, 0]), put(ringG(0.26, 0.035, '#f0c050', 20), [0, -0.38, 0], [Math.PI / 2, 0, 0]), put(orb(0.07, '#f0c050'), [0, -0.45, 0])], ['matte', put(box(0.05, 0.14, 0.05, '#b3352c'), [0, -0.02, 0])]]);
  bell.position.set(-6.4, 9.75, -23); group.add(bell);
  group.add(lone([['metal', put(rod(0.04, 0.04, 1.3, '#8a94a8', 6), [-6.1, 9.15, -23]), put(box(0.4, 0.05, 0.05, '#8a94a8'), [-6.27, 9.8, -23])]]));
  const cat = new THREE.Group(); cat.position.set(-8.6, 10.42, -30.6);
  cat.add(lone([['matte', put(orb(0.6, '#c8844a'), [0, -0.45, 0], null, [1, 1.1, 1]), put(orb(0.34, '#f4ead8'), [0.3, -0.5, 0.3], null, [0.9, 1.2, 0.9]), put(orb(0.46, '#c8844a'), [0, 0.5, 0.05]), put(orb(0.2, '#f4ead8'), [0.26, 0.38, 0.3], null, [1, 0.7, 1]), put(tint(new THREE.ConeGeometry(0.17, 0.34, 4), '#a8683a'), [-0.27, 0.95, 0], [0, 0, 0.3]), put(tint(new THREE.ConeGeometry(0.17, 0.34, 4), '#a8683a'), [0.27, 0.95, 0], [0, 0, -0.3]), tube([[0.4, -0.95, 0], [1.0, -1.0, 0.4], [0.4, -1.0, 0.9]], 0.11, '#c8844a')]]));
  const eyes = lone([['glow', put(orb(0.1, '#c8ff60'), [0.14, 0.58, 0.44], null, [1, 1.25, 0.6]), put(orb(0.1, '#c8ff60'), [0.42, 0.58, 0.18], null, [0.6, 1.25, 1])]]);
  eyes.visible = false; cat.add(eyes); group.add(cat);
  anim.push((t, w) => { const f = w.found?.bell, q = f === undefined ? -1 : w.t - f; bell.rotation.z = q >= 0 ? Math.sin(q * 14) * Math.exp(-q * 1.4) * 0.8 : Math.sin(t * 1.3) * 0.05; eyes.visible = q > 0.6 && (q % 3.4 > 0.15); });
}

// ───── 朝の始発と、迎えに来た子
function morning(kit) {
  const { group, anim } = kit, train = new THREE.Group(), body = [];
  for (let n = 0; n < 2; n++) {
    const x = -n * 9.4;
    body.push(['gloss', put(soft(9, 1.5, 2.4, 0.28, '#2f6a52'), [x, 0.85, 0]), put(soft(9, 1.7, 2.3, 0.28, '#f0e2bc'), [x, 2.3, 0]), put(soft(9.1, 0.4, 2.5, 0.18, '#7a3a2a'), [x, 3.3, 0])], ['metal', put(box(9.04, 0.12, 2.44, '#d9a84e'), [x, 1.6, 0])]);
    for (let i = 0; i < 6; i++) { const wx = x - 3.6 + i * 1.45; if (n === 0 && i === 4) continue; body.push(['glow', put(box(0.95, 0.9, 0.04, '#d89a50'), [wx, 2.35, 1.22])], ['gloss', put(box(0.06, 0.9, 0.04, '#5a3a2a'), [wx, 2.35, 1.25]), put(box(1.05, 0.08, 0.1, '#7a3a2a'), [wx, 1.85, 1.24])]); }
    for (const wx of [-3, -1.8, 1.8, 3]) body.push(['metal', put(rod(0.45, 0.45, 2.1, '#3a4050', 20), [x + wx, 0, 0], [Math.PI / 2, 0, 0])]);
  }
  body.push(['glow', put(orb(0.2, '#fff4d0'), [4.55, 1.4, 0.6]), put(orb(0.2, '#fff4d0'), [4.55, 1.4, -0.6])]);
  train.add(lone(body));
  // 開いた扉の灯り
  const door = lone([['glow', put(box(1.1, 2.3, 0.04, '#a87038'), [2.2, 1.55, 1.23])], ['metal', put(box(0.08, 2.4, 0.1, '#d9a84e'), [1.62, 1.55, 1.26]), put(box(0.08, 2.4, 0.1, '#d9a84e'), [2.78, 1.55, 1.26])]]); train.add(door);
  group.add(train);
  // 子の影。朝日で長く伸びた青い影で、足は台の縁の外にいる子へ続く
  const shadow = fx(new THREE.Mesh(new THREE.PlaneGeometry(4, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, map: canvasTex(512, (g, s) => {
    g.clearRect(0, 0, s, s); g.save(); g.filter = 'blur(2px)';
    // 面は幅 4 × 長さ 7。座標は面の上の長さで書き、y は足元が 0
    g.translate(s / 2, 0); g.scale(s / 4, s / 7);
    const q = g.createLinearGradient(0, 0, 0, 7); q.addColorStop(0, '#141c5a'); q.addColorStop(1, '#3a4a96'); g.fillStyle = g.strokeStyle = q; g.lineCap = g.lineJoin = 'round';
    const disc = (x, y, a, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
    const limb = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
    const poly = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
    limb(0.3, -0.2, 0, -0.22, 1, -0.16, 2); limb(0.3, 0.3, 0, 0.26, 1, 0.14, 2);        // 長い脚
    disc(-0.28, 0.16, 0.26, 0.2); disc(0.4, 0.16, 0.26, 0.2);
    poly(-0.62, 1.7, 0.6, 1.7, 0.3, 3.75, -0.3, 3.75);                                   // すその広がる外套
    limb(0.22, -0.32, 3.45, -0.72, 2.8, -0.68, 2.25);                                    // 下ろした手
    limb(0.24, 0.3, 3.45, 1.15, 3.6, 1.12, 4.85); disc(1.16, 5.16, 0.32, 0.46); limb(0.17, 1.04, 4.95, 0.74, 5.05, 0.7, 5.42); // 高く振る手と親指
    disc(0, 4.55, 0.55, 0.8);                                                            // 頭
    disc(0, 5.08, 0.6, 0.55); limb(0.3, -0.56, 4.93, 0, 4.82, 0.56, 4.93); disc(-0.08, 6.1, 0.34, 0.46); // 毛糸の帽子と折り返し、ぼんぼん
    disc(0, 3.72, 0.44, 0.27);                                                           // 首に巻いたマフラー
    g.lineWidth = 0.46; g.beginPath(); g.moveTo(-0.25, 3.72); g.bezierCurveTo(-0.8, 3.95, -0.9, 3.2, -1.6, 3.62); g.stroke(); // なびく端
    for (const d of [-0.13, 0, 0.13]) limb(0.07, -1.6, 3.62 + d, -1.72, 3.66 + d, -1.88, 3.74 + d * 1.6); // ふさ
    g.restore();
  }) })));
  // 画面の上で歪まないよう、足元(玉の左下)から右上へ伸びる向きに頂点を置く。0.57 は地面の奥行きの縮み
  { const p = shadow.geometry.attributes.position, lean = 0.66, k = 0.585;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) * k * 1.18, b = (p.getZ(i) + 3.5) * k, sx = a * Math.cos(lean) + b * Math.sin(lean), sy = a * Math.sin(lean) - b * Math.cos(lean); p.setXYZ(i, ...at(-2.35 + sx, 1.1 + sy / 0.57, 8.72)); }
    shadow.geometry.computeBoundingSphere(); }
  shadow.material.side = THREE.DoubleSide; shadow.renderOrder = 4; group.add(shadow);
  // 影の青が沈まないように、まわりは朝日の色
  const sunny = halo('#ffb060', 0.3, 3.4, true); sunny.position.set(...at(-1.2, -1, 8.6)); group.add(sunny);
  // ミトンの形と、太い縞の口。肌の色を使わないので手ではなく手袋に見える
  const mitten = () => lone([
    ['knit', put(rod(0.25, 0.32, 0.5, '#d8342c', 18), [0, 0, -0.08], [Math.PI / 2, 0, 0], [1, 1, 0.42]), put(orb(0.36, '#d8342c', 18, 12), [0, 0, 0.3], null, [1, 0.38, 1.35]),
      // 外へ斜めに開いた小さな親指
      tube([[0.2, 0, -0.16], [0.38, 0, 0.0], [0.56, 0, 0.14]], 0.095, '#d8342c', 10, 10), put(orb(0.095, '#d8342c'), [0.56, 0, 0.14]),
      // 甲の大きな雪の模様と、ぎざぎざの帯
      ...[0, 1, 2].map((n) => put(box(0.46, 0.04, 0.075, '#fff4dc'), [0, 0.15, 0.3], [0, n * TAU / 6, 0])),
      ...[0, 1, 2, 3, 4].map((n) => put(box(0.16, 0.04, 0.065, '#fff4dc'), [-0.22 + n * 0.11, 0.135, -0.1], [0, n % 2 ? 0.75 : -0.75, 0])),
      // 細いゴム編みの口と、折り返し
      ...[0, 1, 2, 3, 4].map((n) => put(box(0.09, 0.22, 0.3, n % 2 ? '#d8342c' : '#f4ecd4'), [-0.184 + n * 0.092, 0, -0.48])), put(box(0.52, 0.25, 0.09, '#f4ecd4'), [0, 0, -0.66])],
  ]);
  // 右は子が持ってきた方。左は空から下りてきて、親指が触れて手をつなぐ
  const hand = mitten(), mate = mitten(); hand.scale.setScalar(1.75); mate.scale.set(-1.75, 1.75, 1.75); group.add(hand, mate);
  const gleam = halo('#ffd890', 0.6, 3.2, true), flash = halo('#fff0c0', 0.9, 2.6), link = halo('#ffe8b0', 0.8, 0.7); group.add(gleam, flash, link);
  // そろった瞬間、忘れ物が持ち主へ帰っていく
  const straw = (c) => [['matte', put(rod(0.72, 0.72, 0.08, c, 24), [0, 0, 0]), put(orb(0.45, c, 14, 8), [0, 0.1, 0], null, [1, 0.8, 1]), put(rod(0.46, 0.46, 0.16, '#c23a30', 20), [0, 0.14, 0])], ['matte', put(orb(0.13, '#fbf0d8'), [0, 0.5, 0])]];
  const parasol = (c) => [['matte', ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => tint(new THREE.SphereGeometry(1, 3, 5, i / 8 * TAU, TAU / 8, 0, 1.15), i % 2 ? '#fbf0d8' : c))], ['metal', put(rod(0.04, 0.04, 1.5, '#d9a84e', 6), [0, 0.3, 0]), put(ringG(0.16, 0.045, '#8a5a32', 14, Math.PI), [0.16, -0.45, 0], [Math.PI, 0, 0])]];
  const scarf = [['matte', tube([[-1, 0, 0], [-0.4, 0.3, 0.2], [0.3, -0.1, 0], [1, 0.25, -0.2]], 0.16, '#e8b030', 20, 6), ...[-0.1, 0.1].map((q) => put(box(0.3, 0.05, 0.05, '#c23a30'), [1.12, 0.25 + q, -0.2]))]];
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const home = [[parasol('#e8503a'), -5.4, -1.6, 2.2, 0.85], [straw('#e8c060'), -2.4, -3, 2.6, 0.9], [items.bear('#b87a44', rnd), 1.2, -3.2, 2.2, 0.8], [parasol('#3a7ab0'), 4.6, -2, 2.4, 0.8], [items.umbrella('#4f8a4a', rnd), -4.6, 1.2, 1.6, 0.75], [straw('#4a6ab0'), 4.8, 0.2, 1.4, 0.7], [scarf, -0.6, -2, 1.3, 0.9], [items.suitcase('#a8433a', rnd), 3, -3.8, 1, 0.65], [items.horse('#c8862a', rnd), -4, -2.8, 1, 0.65], [items.yarn('#d86a8a', rnd), 2.8, -1, 2.8, 0.5], [items.bear('#e8d0b0', rnd), -1.4, -3.6, 0.8, 0.55]]
    .map(([parts, rr, dd, h, k], i) => { const o = lone(parts), g = halo('#ffd890', 0.35, 1.3); g.position.y = 0.4; o.add(g); o.visible = false; group.add(o); return { o, rr, dd, h, k, i }; });
  const rise = fx(new THREE.Mesh(new THREE.PlaneGeometry(34, 16), haloMat('#ffb070', 0))); rise.quaternion.copy(FACING); rise.position.set(-50, 8, -44); group.add(rise);
  const sun = fx(new THREE.Mesh(new THREE.PlaneGeometry(16, 12), haloMat('#ffd8a0', 0))); sun.quaternion.copy(FACING); sun.position.set(-38, 8.5, -30); group.add(sun);
  // 低い朝日。地面を暖かく染め、ホームの物の影を手前へ長く伸ばす
  const warm = fx(new THREE.Mesh(new THREE.PlaneGeometry(44, 30).rotateX(-Math.PI / 2), haloMat('#ff8a3a', 0))); warm.position.set(-38, GROUND + 0.1, -36); group.add(warm);
  const sweep = fx(new THREE.Mesh(new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2), haloMat('#ffa050', 0))); sweep.position.set(-35, 8.55, -29); group.add(sweep);
  const long = canvasTex(64, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, s, s); g.filter = 'blur(3px)'; g.fillStyle = q; g.fillRect(12, 2, s - 24, s - 4); });
  const cast = new THREE.MeshBasicMaterial({ map: long, color: '#2a1040', transparent: true, depthWrite: false, opacity: 0 });
  for (const [x, z, w, l] of [[-29, -29.2, 1.0, 3.6], [-30.6, -29.4, 0.9, 2.4], [-33.6, -29.4, 0.7, 2], [-32.2, -29.6, 0.7, 2.6], [-28.6, -22.6, 0.7, 2], ...[-35.8, -34.2, -32.6, -31, -29.4].map((x) => [x, -29.9, 0.22, 3])]) {
    const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(0, 0, l / 2), cast)); q.position.set(x, 8.54, z); q.rotation.y = 0.55; q.renderOrder = 3; group.add(q);
  }
  anim.push((t, w) => {
    const dawn = w.arrive ? ease(0, 4, w.t - w.arrive) : 0; warm.material.opacity = dawn * 0.5; sweep.material.opacity = dawn * 0.22; cast.opacity = dawn * 0.6;
    const x = w.ball.x, e = since(w), p = Math.min(1, Math.max(0, e) / 3.2);
    train.position.set(mix(-62, -35.7, 1 - (1 - p) ** 2.4), 7.6, -32.6); train.visible = e > 0;
    door.visible = p > 0.96;
    shadow.material.opacity = ease(2.4, 3.2, e) * 0.84; sunny.visible = e > 2.4;
    // 片方が下り、もう片方が寄ってきて、3.8 秒でそろう
    const down = ease(2.2, 3, e), join = ease(3, 3.8, e), bob = (1 - join) * Math.sin(t * 1.6) * 0.04;
    hand.visible = mate.visible = down > 0;
    hand.position.set(...at(1.8, 2.7, 8.78 + (1 - down) * 2 + bob)); mate.position.set(...at(-0.42 - (1 - join) * 2.2, 2.7, 8.78 + (1 - join) * 2.6 + bob));
    hand.rotation.y = -Math.PI * 0.75 + 0.18; mate.rotation.y = -Math.PI * 0.75 - 0.18;
    gleam.visible = down > 0; gleam.position.set(...at(0.7, 2.7, 8.56)); gleam.scale.setScalar(0.5 + join * 0.6);
    const hit = e - 3.8;
    link.visible = hit > 0; link.position.set(...at(0.7, 2.9, 9.3)); link.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
    flash.visible = hit > 0 && hit < 2.5; flash.position.copy(link.position); flash.scale.setScalar(0.6 + Math.max(0, hit) * 1.3); flash.material.opacity = Math.max(0, 0.9 - hit * 0.36);
    for (const q of home) {
      const a = hit - q.i * 0.04; q.o.visible = a > 0; if (a <= 0) continue;
      const k = 1 - (1 - Math.min(1, a / 1.3)) ** 2;
      q.o.position.set(...at(mix(q.rr * 0.25, q.rr, k) + Math.sin(a * 0.9 + q.i) * 0.3, mix(1, q.dd, k), 9 + q.h * k + Math.min(6, Math.max(0, a - 1.3)) * 0.1));
      q.o.scale.setScalar(q.k * Math.min(1, a * 3)); q.o.rotation.set(Math.sin(a * 1.3 + q.i) * 0.25, a * 0.6 + q.i, Math.cos(a * 1.1 + q.i) * 0.25 + 0.15);
    }
    const d = ease(12, 32, -x); rise.material.opacity = d * (0.4 + dawn * 0.45); sun.material.opacity = d * (0.3 + dawn * 0.2);
  });
}

export default {
  ground: GROUND, dust: [0.055, 0.45, '#cfdcff'],
  skirt: 0.55,
  floor: { main: ['#ffffff', '#ece4da'], table: ['#ffffff', '#efe6dc'], bed: ['#ffffff', '#e8e4dc'], tower: ['#ffffff', '#f0e8e0'], court: ['#ffffff', '#ffffff'], station: ['#ffffff', '#e6e8f0'] },
  trim: { color: '#e8b866', metalness: 0.85, roughness: 0.3 }, rail: { color: '#d9a84e', metalness: 0.8, roughness: 0.3 },
  mat(n) {
    const map = (TEX[n] || TEX.floor)();
    return once('mat-' + n, () => phys({ vertexColors: true, map, bumpMap: map, bumpScale: n === 'glove' ? 5 : 1.6, roughness: n === 'glove' ? 0.92 : n === 'court' ? 0.3 : 0.6, clearcoat: n === 'table' || n === 'court' || n === 'tower' ? 0.5 : 0, sheen: n === 'glove' ? 0.8 : 0, sheenColor: lin('#ff9a80'), emissive: lin(n === 'parlor' ? '#3a2a18' : '#000000'), side: n === 'glove' || n === 'parlor' ? THREE.DoubleSide : THREE.FrontSide }));
  },
  side(k) {
    const map = (k === 'station' ? TEX.brick : TEX.side)();
    return once('side-' + (k === 'station' ? 's' : k === 'glove' ? 'g' : k === 'parlor' ? 'p' : 'w'), () => phys({ map: k === 'glove' ? TEX.glove() : k === 'parlor' ? TEX.parlor() : map, color: k === 'glove' ? '#8a2a28' : k === 'parlor' ? '#b8a888' : '#ffffff', roughness: 0.75, side: THREE.DoubleSide }));
  },
  paint(s, u, v) {
    if (s.skin !== 'glove') return lin('#ffffff');
    const k = u * 16, band = Math.floor(k);
    if (band === 2 || band === 13) return lin('#efe4c8');
    if (band === 7 || band === 8) return lin((Math.floor(v * 10) + (Math.floor(k * 3) & 1)) & 1 ? '#efe4c8' : '#2f5a9a');
    return lin(v < 0.06 || v > 0.94 ? '#8a2a28' : '#c8403a');
  },
  mover: (m, kit) => mover[m.skin]?.(m, kit) || null,
  check(c, i, kit) { // 通ると点く小さな灯り
    const g = new THREE.Group(), x = c.x + 0.22, z = c.z + 0.22;
    g.add(lone([['metal', put(rod(0.14, 0.18, 0.08, '#d9a84e', 14), [0, 0.04, 0]), put(rod(0.035, 0.035, 0.8, '#d9a84e', 8), [0, 0.44, 0]), put(tint(new THREE.ConeGeometry(0.24, 0.16, 12), '#d9a84e'), [0, 1.14, 0])]]));
    const m = new THREE.MeshStandardMaterial({ color: '#4a5070', emissive: lin('#ffb347'), emissiveIntensity: 0 }), bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), m), glow = halo('#ffb860', 0.7, 0.9), pool = halo('#ffb050', 0.4, 1.3, true);
    bulb.position.y = glow.position.y = 0.95; pool.position.set(0.5, 0.03, 0.5); g.add(bulb, glow, pool); g.position.set(x, c.h, z);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; m.emissiveIntensity = k * 3; glow.scale.setScalar(k + 0.001); pool.scale.setScalar(k + 0.001); });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 6, 56).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.7) }))), glow = halo('#ffcf80', 0.55, 2.2, true);
    ring.position.set(x, G.h + 0.05, z); glow.position.set(x, G.h + 0.06, z); g.add(ring, glow);
    kit.anim.push((t) => { ring.scale.setScalar(1 + 0.06 * Math.sin(t * 2.4)); });
    return g;
  },
  rails(list) {
    const B = batch();
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], [x, , z] = q.c;
      const look = x > 4.5 && x < 13.5 && z > 9.5 ? ['#efe4c8', 'matte'] : x > 15 && z < 7.2 && z > -1.2 ? ['#c8403a', 'matte'] : x < -10 ? ['#8fa0c0', 'metal'] : ['#d9a84e', 'metal'];
      const n = Math.max(1, Math.round(L / 1.1)), add = (kind, g) => B.add(kind, g.applyMatrix4(X));
      add(look[1], put(rod(0.05, 0.05, L + 0.06, look[0], 8), [0, h - 0.04, 0], [0, 0, Math.PI / 2]));
      for (let i = 0; i <= n; i++) { const px = -L / 2 + i * L / n; add('gloss', put(rod(0.045, 0.06, h * 2, x < -10 ? '#3a4460' : '#6a3e26', 7), [px, 0, 0])); add(look[1], put(orb(0.075, look[0], 8, 6), [px, h + 0.02, 0])); }
    }
    const g = new THREE.Group(); B.flush(g); return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#3b4f8c'], [0.4, '#243266'], [0.7, '#141c42'], [1, '#090d22']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e8eeff'; for (let k = 0; k < 160; k++) { g.globalAlpha = 0.2 + r() * 0.6; g.beginPath(); g.arc(r() * W, r() * H * 0.6, 0.5 + r() * 1.6, 0, TAU); g.fill(); } g.globalAlpha = 1;
    glow(W * 0.78, H * 0.14, W * 0.12, '190,210,255', 0.7, 0.3);
  },
  mood: (() => {
    const col = (...a) => a.map((c) => lin(c)), HAZE = col('#1c2a5e', '#2a4a7a', '#c98a72'), SUN = col('#a9bdf5', '#c4dcff', '#ffc48a'), c = new THREE.Color();
    const POW = [3.3, 3.8, 4.1], ENV = [1.0, 1.1, 1.15], BLOOM = [0.42, 0.4, 0.3]; let p = 0;
    const ZONES = [[17.5, 3, 10, '#6a2a3a', '#ffc8b0', '#4a1418'], [9, -3.5, 10, '#146a7a', '#90f4ff', '#0a3a44'], [1.5, -13, 10, '#6a4420', '#ffc870', '#402008'], [-4, -18.5, 8, '#6a4420', '#ffd080', '#402008']].map(([x, z, r, ...c]) => [x, z, r, ...col(...c)]);
    const SKY = col('#3a4f86', '#1a2450', '#3a4f86'), WARM = col('#ffd2b0', '#6a3a28', '#ff8a50'), MORN = col('#f09a70', '#ffb066');
    return (t, w, { sun, fill, rim, haze, bloom, scene, ball, dt }) => {
      const d = w.arrive ? ease(0.3, 4, w.t - w.arrive) : 0;
      const to = timeAt(ball.position.x, ball.position.y, ball.position.z); p += (to - p) * Math.min(1, (dt || 0.016) * 2);
      const i = Math.min(1, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f);
      haze.color.copy(c.copy(HAZE[i]).lerp(HAZE[i + 1], f)); sun.color.copy(c.copy(SUN[i]).lerp(SUN[i + 1], f)); sun.intensity = at(POW); if (scene) scene.environmentIntensity = at(ENV); if (bloom) bloom.strength = at(BLOOM);
      fill.color.copy(SKY[0]).lerp(WARM[0], d); fill.groundColor.copy(SKY[1]).lerp(WARM[1], d); rim.color.copy(SKY[2]).lerp(WARM[2], d);
      // 中盤は場所ごとに部屋の明かりの色を変える
      for (const [x, z, range, air, key, under] of ZONES) {
        const k = 1 - ease(range * 0.45, range, Math.hypot(ball.position.x - x, ball.position.z - z)); if (k <= 0) continue;
        haze.color.lerp(air, k); sun.color.lerp(key, k * 0.8); fill.color.lerp(key, k * 0.6); fill.groundColor.lerp(under, k);
      }
      haze.color.lerp(MORN[0], d); sun.color.lerp(MORN[1], d); sun.intensity += d * 0.6;
    };
  })(),
  react(e, { burst, world }) {
    if (e.type === 'ding') { const b = world.ball; burst?.([b.x, b.y + 0.3, b.z], '#ffe0a0', 40); return false; }
    return false;
  },
  build(kit) {
    scenery(kit); eggs(kit); morning(kit);
  },
};
