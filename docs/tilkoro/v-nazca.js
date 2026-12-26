// 空からしか読めない手紙の見た目。赤い荒れ地、川石の井戸、一本の白い線
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, K = Math.SQRT1_2, GY = 1.75;
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
const mix = (a, b, t) => a + (b - a) * t;
const P = () => globalThis.NAZCA;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// なめらかな乱れ
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};

// 点から折れ線まで
const nearest = (pts, x, z) => {
  let d = 1e9, cx = 0, cz = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
    const q = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (q < d) { d = q; cx = ax + dx * t; cz = az + dz * t; }
  }
  return { d, cx, cz };
};

// 地面の高さ。井戸は漏斗、水路は手前の壁をゆるくして底が見えるようにする
const groundAt = (x, z) => {
  const { WELL, trench, line, PADS } = P();
  let h = GY + (noise(x * 0.14, z * 0.14) - 0.5) * 0.16;
  const r = Math.hypot(x - WELL.x, z - WELL.z);
  if (r < 9) h = Math.min(h, Math.max(-3.1, -7.95 + 1.48 * r));
  const t = nearest(trench, x, z), near = (x - t.cx) + (z - t.cz) > 0;
  h = Math.min(h, -2.7 + Math.max(0, t.d - 1.45) * (near ? 0.72 : 3.4));
  const pad = PADS[2], end = PADS[3];
  for (const p of [pad, end]) h = Math.max(h, GY - Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r - 0.2) * 5);
  const l = nearest(line, x, z).d;
  if (l < 6) h = Math.max(h, GY - Math.max(0, l - 1.7) * 3);
  return h;
};

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), col = lin(c);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv');
  return q;
};
const made = {};
const once = (k, f) => (made[k] ||= f());
const solid = () => once('solid', () => phys({ vertexColors: true, roughness: 0.85, flatShading: true }));
const joined = (list, m = solid()) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; return o; };
const many = (g, m, list, live) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.frustumCulled = !live; o.castShadow = o.receiveShadow = true; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const pebbleGeo = () => once('pebble', () => new THREE.IcosahedronGeometry(1, 0));
const riverGeo = () => once('river', () => new THREE.SphereGeometry(1, 8, 5));
const stoneMat = () => once('stone', () => phys({ color: '#ffffff', roughness: 0.82, flatShading: true }));
const wetMat = () => once('wet', () => phys({ color: '#ffffff', roughness: 0.42, clearcoat: 0.5 }));

// ───── 絵
const speckle = (k, base, dots, n, size) => once('tex-' + k, () => {
  const t = canvasTex(512, (g, s) => {
    const r = rng(k.length * 97 + n);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) {
      const x = r() * s, y = r() * s, q = size * (0.3 + r() ** 2);
      g.fillStyle = dots[Math.floor(r() * dots.length)];
      for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + dx, y + dy, q, q * 0.72, i, 0, TAU); g.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});
const sandTex = () => speckle('sand', '#f4ecdc', ['#ffffff', '#d8c8a8', '#c9b291', '#fffaf0', '#b59a7c'], 2600, 4);
const gravelTex = () => speckle('gravel', '#d8e0dc', ['#8fa6a4', '#c4d0cc', '#6f8688', '#f4fbf8', '#a9a58f'], 700, 17);

const mat = (name) => once('mat-' + name, () => {
  if (name === 'chute') {
    const t = gravelTex();
    return phys({ map: t, bumpMap: t, bumpScale: 1.6, vertexColors: true, roughness: 0.18, clearcoat: 1 });
  }
  const t = sandTex();
  return phys({ map: t, bumpMap: t, bumpScale: 1.2, vertexColors: true, roughness: 0.86 });
});
const side = () => once('side', () => phys({ color: '#6e3b2e', roughness: 0.9, side: THREE.DoubleSide }));
// 鳥の座標（l-nazca の bird の逆）
const toBird = (x, z) => { const U = (z - x) * Math.SQRT1_2, V = (x + z - 66) * Math.SQRT1_2; return [U / 0.84, (V + 18) / 0.84 - 18]; };
// 地面は場所ごとに1色。井戸は朝の薄墨、左の翼は白い砂、右の翼は黄土、帰り道は暗い土
const groundCol = (x, z) => once('gc', () => {
  const c = new THREE.Color(), C = ['#a99a90', '#cbb08a', '#d4bf9e', '#bb8450', '#8c6a54', '#b29372'].map(lin);
  return (x, z) => {
    const [u, v] = toBird(x, z), { WELL } = P(), j = (noise(x * 0.16, z * 0.16) - 0.5) * 5;
    const well = 1 - ease(10, 15, Math.hypot(x - WELL.x, z - WELL.z) + j), head = ease(7, 12, v + j), left = ease(2, 8, -u + j) * (1 - head), right = ease(2, 8, u + j) * (1 - head), tail = ease(1, 6, -v + j) * ease(-3, 2, u + j);
    const k = [well, left * (1 - well), head * (1 - well), right * (1 - tail) * (1 - well), right * tail * (1 - well) + (1 - right) * tail * (1 - left) * (1 - well)];
    k.push(Math.max(0, 1 - k.reduce((a, b) => a + b, 0)));
    const sum = k.reduce((a, b) => a + b, 0); c.setRGB(0, 0, 0);
    k.forEach((q, i) => { c.r += C[i].r * q / sum; c.g += C[i].g * q / sum; c.b += C[i].b * q / sum; });
    return c;
  };
})(x, z);
// 鳥の部位。左の翼は赤、頭は白、右の翼は紫の石
const part = (x, z) => { const u = (z - x) * Math.SQRT1_2, v = (x + z - 66) * Math.SQRT1_2; return v > 10.5 ? 'head' : u < -5 ? 'left' : u > 5 ? 'right' : 'body'; };
const FLOOR = { body: ['#f8ead0', '#ecd8b4'], left: ['#fff8ea', '#f0e2c6'], head: ['#fffaec', '#ece4d2'], right: ['#fbe4bc', '#f0cc94'] };
const EDGE = { left: ['#8c3424', '#b0522c', '#6c261c', '#c4703c', '#983c28'], head: ['#d8ccb4', '#f0e6d0', '#b8aa96', '#e6d8bc', '#c8bca8'], right: ['#6c5058', '#86666c', '#543e44', '#9c7c7a', '#745a62'] };

const paint = (s, u, v, p) => {
  const n = noise(p[0] * 0.8, p[2] * 0.8), c = new THREE.Color();
  if (s.kind === 'water') c.set('#6fc4c0');
  else if (s.kind === 'well' || p[1] < -1) c.set('#c9b59c').lerp(new THREE.Color('#78a4a4'), ease(1.5, -2.5, p[1]));
  else { const [a, b] = FLOOR[part(p[0], p[2])]; c.set(a).lerp(new THREE.Color(b), ease(0.3, 0.7, n)); }
  // 縁に寄るほど土が混じる
  return c.lerp(new THREE.Color('#b8825c'), ease(0.62, 1, Math.abs(v - 0.5) * 2) * 0.55);
};

// 床は物理の分割のまま張る（三角形を抑える）
const sheet = (s) => sheetMesh({ ...s, V: true, soft: null }, mat(s.mat), side(), [], 0.22, (u, v, p) => paint(s, u, v, p));

// 縁の石積み。場所で石を変える
const rails = (list) => {
  const { WELL } = P(), r = rng(31), dry = [], river = [];
  const DRY = ['#5e2c22', '#743526', '#4a241f', '#8a4630', '#63332c'], RIVER = ['#b09a80', '#cdb694', '#8e7464', '#e0cba8', '#9a826c'];
  for (const q of list) {
    const [x, y, z] = q.c, len = q.e[0] * 2, n = Math.max(1, Math.round(len / 0.42)), a = Math.atan2(-q.u[2], q.u[0]);
    const wet = y < 1 || Math.hypot(x - WELL.x, z - WELL.z) < 9.2, out = wet ? river : dry, base = y - q.e[1] * q.v[1], pal = wet ? RIVER : EDGE[part(x, z)] || DRY;
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5) / n - 0.5) * len, h = 0.14 + r() * 0.1, w = 0.2 + r() * 0.12;
      out.push({ p: [x + q.u[0] * k, base + q.u[1] * k + h * 0.7, z + q.u[2] * k], r: [r() * 0.4, a + r() * 0.5, r() * 0.4], s: [w * 1.15, h, w * 0.85], c: pal[Math.floor(r() * 5)] });
      if (r() < 0.32) out.push({ p: [x + q.u[0] * k, base + q.u[1] * k + h * 1.9, z + q.u[2] * k], r: [r(), r() * 6, r()], s: [w * 0.6, h * 0.7, w * 0.6], c: pal[Math.floor(r() * 5)] });
    }
  }
  const g = new THREE.Group();
  g.add(many(pebbleGeo(), stoneMat(), dry.concat(river)));
  return g;
};

// ───── 景色
const land = () => {
  const { WELL } = P(), X0 = -26, X1 = 90, step = 0.8, n = Math.ceil((X1 - X0) / step);
  const g = new THREE.PlaneGeometry(X1 - X0, X1 - X0, n, n); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (X0 + X1) / 2);
  const A = g.attributes.position, col = new Float32Array(A.count * 3), c = new THREE.Color();
  const STONE = lin('#4f6e70'), DUG = lin('#8e6a52'), DEEPC = lin('#56737a');
  for (let i = 0; i < A.count; i++) {
    const x = A.getX(i), z = A.getZ(i), h = groundAt(x, z); A.setY(i, h);
    c.copy(groundCol(x, z));
    if (h <= 1.4) {
      // 掘った壁。水路のまわりは青緑の石
      const nearT = 1 - ease(3, 6, nearest(P().trench, x, z).d), k = ease(1.4, -0.4, h);
      c.lerp(DUG, k * 0.6).lerp(DEEPC, ease(0.6, -2.4, h) * 0.7).lerp(STONE, nearT * k);
      if (Math.hypot(x - WELL.x, z - WELL.z) < 9) c.multiplyScalar(0.84);
    }
    c.multiplyScalar(0.96 + hash(x * 7.1, z * 3.3) * 0.08).toArray(col, i * 3);
  }
  // 外周の頂点を遠くへ伸ばし、引いた絵で地面の端が見えないようにする
  const far = (v) => v < X0 + 0.01 ? -260 : v > X1 - 0.01 ? 320 : v;
  for (let i = 0; i < A.count; i++) { A.setX(i, far(A.getX(i))); A.setZ(i, far(A.getZ(i))); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const q = g.toNonIndexed(); q.computeVertexNormals();
  const m = new THREE.Mesh(q, phys({ vertexColors: true, roughness: 0.96, flatShading: true })); m.receiveShadow = true;
  return m;
};

const hill = (x, z, R, H, col0, seed) => {
  // 曲がった尾根から両側へ、谷の刻まれた斜面が下りる
  const NU = 26, NV = 10, turn = 0.5 + (hash(seed, 3) - 0.5) * 1.1, c = Math.cos(turn), sn = Math.sin(turn), base = lin(col0), P0 = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const u = i / NU * 2 - 1, v = j / NV * 2 - 1, end = Math.max(0, 1 - u * u), spine = Math.sin(u * 2.6 + seed) * R * 0.22;
    const gully = Math.abs(Math.sin(u * 8 + Math.abs(v) * 2.4 + noise(u * 3 + seed, v * 3) * 4 + (v > 0 ? 1.7 : 0)));
    const h = H * Math.pow(end, 0.7) * Math.pow(1 - Math.abs(v), 1.15) * (0.75 + noise(u * 2.3 + seed, 4) * 0.5) * (1 - (1 - gully) * 0.55 * Math.min(1, Math.abs(v) * 3));
    const px = u * R * 1.7 + (noise(i * 0.7 + seed, j * 0.9) - 0.5) * R * 0.15, pz = spine + v * R * 0.95 * (0.35 + 0.65 * Math.pow(end, 0.5)) * (0.85 + noise(u * 4 + seed, v > 0 ? 1 : 9) * 0.35);
    P0.push({ p: [x + px * c - pz * sn, GY - 0.2 + h, z + px * sn + pz * c], k: base.clone().multiplyScalar((0.82 + gully * 0.3) * (v > 0 ? 0.78 : 1.08)) });
  }
  const pos = [], col = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j;
    for (const n of [a, a + 1, a + NV + 1, a + NV + 1, a + 1, a + NV + 2]) { pos.push(...P0[n].p); col.push(P0[n].k.r, P0[n].k.g, P0[n].k.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
};

const critters = (group, anim) => {
  const { bird } = P();
  const at = (u, v) => { const [x, z] = bird(u, v); return [x, groundAt(x, z), z]; };
  const nearBall = (w, o, d) => Math.hypot(w.ball.x - o.position.x, w.ball.z - o.position.z) < d;
  const rock = (p, s) => { const m = joined([put(tint(new THREE.IcosahedronGeometry(1, 0), '#7a5a52'), [0, 0.3, 0], [0.3, 1, 0.1], [s, s * 0.6, s * 0.8])]); m.position.set(...p); group.add(m); };

  // ヴィスカチャ。岩の上で、玉が来ると顔を向ける
  const vis = (p) => {
    rock(p, 0.9);
    const o = new THREE.Group(), body = [put(tint(riverGeo().clone(), '#a89a8a'), [0, 0.28, 0], null, [0.3, 0.32, 0.42])];
    for (let i = 0; i < 7; i++) body.push(put(tint(riverGeo().clone(), i < 5 ? '#8f8073' : '#4c4038'), [0, 0.2 + Math.sin(i * 0.55) * 0.34, -0.42 - i * 0.09], null, 0.1));
    const head = new THREE.Group(), h = [put(tint(riverGeo().clone(), '#b3a494'), [0, 0, 0.05], null, [0.21, 0.2, 0.23])];
    for (const s of [-1, 1]) h.push(put(tint(riverGeo().clone(), '#8f8073'), [s * 0.1, 0.25, -0.03], [0, 0, -s * 0.25], [0.055, 0.19, 0.04]), put(tint(riverGeo().clone(), '#1c1412'), [s * 0.12, 0.04, 0.22], null, 0.038));
    head.add(joined(h)); head.position.set(0, 0.62, 0.25); o.add(joined(body), head); o.position.set(p[0], p[1] + 0.48, p[2]); o.scale.setScalar(1.15); group.add(o);
    anim.push((t, w) => { const want = nearBall(w, o, 9) ? Math.atan2(w.ball.x - p[0], w.ball.z - p[2]) : 0.8 + Math.sin(t * 0.4) * 0.3; head.rotation.y += (Math.atan2(Math.sin(want - head.rotation.y), Math.cos(want - head.rotation.y))) * 0.08; });
  };
  vis(at(-13, 14));
  // 穴掘りフクロウ。近づくと身をすくめる
  const owl = (p) => {
    rock(p, 0.6);
    const o = new THREE.Group(), l = [put(tint(riverGeo().clone(), '#9a7450'), [0, 0.36, 0], null, [0.26, 0.36, 0.24]), put(tint(riverGeo().clone(), '#e8d8b8'), [0, 0.28, 0.13], null, [0.17, 0.22, 0.13]), put(tint(riverGeo().clone(), '#8a6444'), [0, 0.78, 0], null, [0.27, 0.22, 0.23])];
    for (const s of [-1, 1]) l.push(put(tint(riverGeo().clone(), '#ffd23a'), [s * 0.11, 0.8, 0.2], null, 0.085), put(tint(riverGeo().clone(), '#17100c'), [s * 0.11, 0.8, 0.27], null, 0.04), put(tint(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 5), '#c9a46a'), [s * 0.1, 0.02, 0]));
    l.push(put(tint(new THREE.ConeGeometry(0.05, 0.12, 4), '#d8a648'), [0, 0.72, 0.25], [Math.PI, 0, 0]));
    o.add(joined(l)); o.position.set(p[0], p[1] + 0.3, p[2]); o.rotation.y = 0.7; group.add(o);
    let k = 1;
    anim.push((t, w) => { k += ((nearBall(w, o, 4.5) ? 0.55 : 1) - k) * 0.12; o.scale.set(1.2, 1.2 * k, 1.2); o.rotation.y = 0.7 + (Math.sin(t * 0.9) > 0.8 ? 1.1 : 0); });
  };
  owl(at(17, -13));
  // 井戸の底のカエル
  const { WELL, DEEP } = P(), frog = new THREE.Group(), f = [put(tint(riverGeo().clone(), '#5aa84a'), [0, 0.16, 0], null, [0.24, 0.17, 0.3])];
  for (const s of [-1, 1]) f.push(put(tint(riverGeo().clone(), '#6ec25a'), [s * 0.12, 0.32, 0.16], null, 0.09), put(tint(riverGeo().clone(), '#10200c'), [s * 0.13, 0.34, 0.23], null, 0.042), put(tint(riverGeo().clone(), '#3f8a3a'), [s * 0.24, 0.07, -0.08], [0, s * 0.5, 0], [0.09, 0.06, 0.24]));
  frog.add(joined(f)); frog.rotation.y = 0.8; group.add(frog);
  const spot = [WELL.x - 2.5, DEEP + 0.1, WELL.z + 2.2];
  anim.push((t, w) => { const hop = Math.hypot(w.ball.x - spot[0], w.ball.z - spot[2]) < 3.5 && w.ball.y < 0, j = hop ? Math.abs(Math.sin(t * 5)) * 0.7 : 0; frog.position.set(spot[0], spot[1] - 0.2 + j, spot[2]); frog.scale.setScalar(1.25); });
  group.add(joined([put(tint(new THREE.CylinderGeometry(0.6, 0.75, 0.5, 9), '#77807c'), [spot[0], spot[1] - 0.35, spot[2]])]));

  // 荒れ地にぽつんと赤いポスト。着いたら旗が上がる
  const post = at(8, -17.5), box = [put(tint(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 8), '#6b4a34'), [0, 0.45, 0]), put(tint(new THREE.BoxGeometry(0.75, 0.6, 0.55), '#d8382c'), [0, 1.15, 0]),
    put(tint(new THREE.CylinderGeometry(0.3, 0.3, 0.74, 14, 1, false, 0, Math.PI), '#e8483a'), [0, 1.45, 0], [0, 0, Math.PI / 2], [1, 1, 0.92]), put(tint(new THREE.BoxGeometry(0.44, 0.06, 0.02), '#2a1410'), [0, 1.28, 0.285])];
  const mail = joined(box); mail.position.set(...post); mail.rotation.y = 0.7; mail.scale.setScalar(1.25);
  const flag = new THREE.Group(); flag.add(joined([put(tint(new THREE.BoxGeometry(0.05, 0.62, 0.05), '#f4ead0'), [0, 0.31, 0]), put(tint(new THREE.BoxGeometry(0.04, 0.24, 0.36), '#ffd23a'), [0, 0.52, 0.18])]));
  flag.position.set(0.41, 1.1, 0); flag.rotation.x = Math.PI / 2; mail.add(flag); group.add(mail);
  anim.push((t, w) => { flag.rotation.x += ((w.done ? 0 : Math.PI / 2) - flag.rotation.x) * 0.08; });
  // 紙飛行機。地上に出た先で待っていて、着くと飛び立つ
  const plane = new THREE.BufferGeometry();
  plane.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.8, -0.6, 0.12, -0.45, 0, 0.02, -0.35, 0, 0, 0.8, 0, 0.02, -0.35, 0.6, 0.12, -0.45, 0, 0, 0.8, 0, 0.02, -0.35, 0, -0.24, -0.42], 3));
  plane.computeVertexNormals();
  const paper = new THREE.Mesh(plane, phys({ color: '#fffdf4', roughness: 0.8, side: THREE.DoubleSide, emissive: lin('#fff3d0'), emissiveIntensity: 0.15 })); paper.castShadow = true; group.add(paper);
  const home = at(5, -21); let gone = 0;
  anim.push((t, w) => {
    gone = w.done ? gone + 1 / 60 : 0;
    paper.position.set(home[0] + Math.sin(gone * 1.2) * 5, home[1] + 0.3 + Math.min(10, gone * 2.2), home[2] + gone * 1.5); paper.rotation.set(gone ? -0.25 : 0.1, 0.9 + gone * 1.2, gone ? 0.35 : 0.2);
  });
};

// ───── 通った線が光る
const trail = (group, anim) => {
  const { line, LINE_Y } = P();
  const seg = line.slice(1).map((b, i) => { const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, a: Math.atan2(-dz, dx), l }; });
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const glow = canvasTex(64, (c, s) => { const q = c.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#000'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
  const m = new THREE.MeshBasicMaterial({ color: '#ffc222', alphaMap: glow, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const o = fx(new THREE.InstancedMesh(g, m, seg.length)); o.frustumCulled = false; group.add(o);
  const k = new Float32Array(seg.length); let top = -1;
  const reached = P().CHECKS.map(([x, , z], n) => n < 3 ? -1 : seg.reduce((m, s, i) => Math.hypot(s.x - x, s.z - z) < Math.hypot(seg[m].x - x, seg[m].z - z) ? i : m, 0));
  anim.push((t, w) => {
    const b = w.ball;
    if (w.checkIndex < 2 && !w.done) top = -1;
    else for (let i = Math.max(0, top = Math.max(top, reached[w.checkIndex] ?? -1)); i < Math.min(seg.length, top + 24); i++) if (Math.hypot(seg[i].x - b.x, seg[i].z - b.z) < 2.3 && b.y > 1) top = Math.max(top, i);
    seg.forEach((s, i) => {
      k[i] += ((i <= top || w.done ? 1 : 0) - k[i]) * 0.06;
      o.setMatrixAt(i, place([s.x, LINE_Y + 0.015, s.z], [0, s.a, 0], [s.l * 1.05 * (k[i] > 0.01 ? 1 : 0), 1, (w.done ? 2.2 : w.checkIndex >= 5 ? 1.9 : 0.8) * k[i]]));
    });
    o.instanceMatrix.needsUpdate = true; m.opacity = w.done ? 0.95 : 0.75 + Math.sin(t * 3) * 0.1;
  });
};

// 雨と虹と、線に沿う芽
const bloomScene = (group, anim) => {
  const { line, bird, HW, LINE_Y } = P(), r = rng(77), sprouts = [], flowers = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    for (let n = 0; n < 8; n++) {
      const s = (n & 1 ? 1 : -1) * (HW + 0.25 + r() * r() * 1.1), x = p[0] - dz / l * s + (r() - 0.5) * 0.8, z = p[1] + dx / l * s + (r() - 0.5) * 0.8;
      if (nearest(line, x, z).d < HW + 0.15) continue;
      (n === 6 && r() < 0.6 ? flowers : sprouts).push({ x, y: groundAt(x, z), z, a: r() * 6, s: 0.6 + r() * 0.8, late: i / line.length + r() * 0.4 });
    }
  });
  const blade = mergeGeometries([0, 1, 2].map((i) => put(new THREE.ConeGeometry(0.09, 0.55, 3), [Math.cos(i * 2.1) * 0.11, 0.24, Math.sin(i * 2.1) * 0.11], [Math.sin(i * 2.1) * 0.4, 0, -Math.cos(i * 2.1) * 0.4])));
  const green = new THREE.InstancedMesh(blade, phys({ color: '#6fcf4a', roughness: 0.7, emissive: lin('#1f5a14'), emissiveIntensity: 0.35 }), sprouts.length);
  const bud = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.17, 0), phys({ color: '#ffd93a', roughness: 0.6, emissive: lin('#8a6a00'), emissiveIntensity: 0.5 }), flowers.length);
  for (const o of [green, bud]) { o.frustumCulled = false; group.add(o); }

  const drops = 700, rain = new THREE.BufferGeometry(), rp = new Float32Array(drops * 6), home = [];
  for (let i = 0; i < drops; i++) home.push([bird((r() - 0.5) * 56, (r() - 0.5) * 48), r() * 18]);
  rain.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rm = new THREE.LineBasicMaterial({ color: '#d8f0ff', transparent: true, opacity: 0 }), wet = fx(new THREE.LineSegments(rain, rm)); wet.frustumCulled = false; group.add(wet);

  // 虹。鳥の尾の下をくぐる弧
  const bow = new THREE.Group(), BOWS = ['#ff5a4a', '#ff9a30', '#ffe23a', '#58d060', '#3aa8ff', '#6a5ae0', '#b060e0'];
  const bm = BOWS.map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  bm.forEach((m, i) => { const g = fx(new THREE.Mesh(new THREE.RingGeometry(21.6 - i * 0.55, 22.15 - i * 0.55, 96, 1, 0, Math.PI), m)); bow.add(g); });
  const [bx, bz] = bird(-22, 13); bow.position.set(bx, 3, bz); bow.scale.setScalar(0.42);
  bow.rotation.set(-Math.PI / 2, 0, -Math.PI * 0.75, 'XYZ'); group.add(bow);

  let done = 0, last = -1;
  anim.push((t, w) => {
    const dt = last < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - last)); last = t;
    done = w.done ? done + dt : 0;
    green.visible = bud.visible = done > 2.8; wet.visible = done > 2; bow.visible = done > 4;
    if (green.visible) for (const [o, list] of [[green, sprouts], [bud, flowers]]) {
      list.forEach((q, i) => { const k = ease(0, 1, (done - 3 - q.late * 2.5) * 0.8); o.setMatrixAt(i, place([q.x, q.y + (o === bud ? 0.3 * k : 0), q.z], [0, q.a, 0], k * q.s * 1.35 + 1e-4)); });
      o.instanceMatrix.needsUpdate = true;
    }
    if (wet.visible) {
      rm.opacity = 0.55 * ease(2, 3.5, done) * (1 - ease(7, 10, done) * 0.75);
      home.forEach(([[x, z], o], i) => { const y = LINE_Y + ((o - t * 14) % 18 + 18) % 18; rp.set([x, y, z, x + 0.12, y + 0.9, z + 0.12], i * 6); });
      rain.attributes.position.needsUpdate = true;
    }
    for (const m of bm) m.opacity = 0.28 * ease(4.5, 7.5, done);
  });
};

// 荒れ地の目印。干上がった川床（雨で水が戻る）、ワランゴの木、赤い大岩、紙の舟、鳥の目になる石の輪
const plain = (group, anim) => {
  const { line, bird } = P(), r = rng(31);
  const free = (x, z, d) => nearest(line, x, z).d > d && groundAt(x, z) > 1.5;
  const course = [[-36, -1], [-27, 4], [-19, 1], [-12, 4], [-6, -1], [0, 1], [6, -3], [12, 0], [19, -6], [27, -2], [38, -8]];
  const curve = new THREE.CatmullRomCurve3(course.map(([u, v]) => { const [x, z] = bird(u, v); return V3(x, 0, z); }));
  const band = (w, lift, mat) => {
    const n = 150, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n), d = curve.getTangentAt(i / n), k = w * (0.7 + noise(i * 0.11, w) * 0.7);
      for (const j of [-1, -0.5, 0, 0.5, 1]) { const x = p.x - d.z * k * j, z = p.z + d.x * k * j; pos.push(x, groundAt(x, z) + lift, z); uv.push(x / 5.5, z / 5.5); }
      if (i < n) for (let j = 0; j < 4; j++) { const a = i * 5 + j; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.receiveShadow = true; group.add(o); return o;
  };
  const cracks = canvasTex(256, (g, S) => {
    // 大きさの違う泥の板。縁はそり返って明るく、割れ目は深い
    const q = rng(9), seeds = [], img = g.createImageData(S, S);
    for (let i = 0; i < 30; i++) seeds.push([q() * S, q() * S, i < 7 ? 1.7 : 0.55 + q() * 0.7, 0.9 + q() * 0.2]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const wx = x + (noise(x / 13, y / 13) - 0.5) * 9, wy = y + (noise(x / 13 + 7, y / 13) - 0.5) * 9;
      let a = 1e9, b = 1e9, A = null;
      for (const p of seeds) { let dx = Math.abs(wx - p[0]), dy = Math.abs(wy - p[1]); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = Math.hypot(dx, dy) / p[2]; if (d < a) { b = a; a = d; A = p; } else if (d < b) b = d; }
      const e = b - a, lit = ((wx - A[0] + S * 1.5) % S - S / 2) + ((wy - A[1] + S * 1.5) % S - S / 2) < 0 ? 1.25 : 0.95;
      const k = e < 2.2 ? 0.56 : e < 8 ? lit : A[3] * (0.94 + hash(x, y) * 0.08);
      const i = (y * S + x) * 4; img.data[i] = Math.min(255, 196 * k); img.data[i + 1] = Math.min(255, 160 * k); img.data[i + 2] = Math.min(255, 126 * k); img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
  cracks.wrapS = cracks.wrapT = THREE.RepeatWrapping;
  band(3.2, 0.06, phys({ map: cracks, roughness: 0.95, side: THREE.DoubleSide }));
  const water = band(1.3, 0.08, phys({ color: '#2f7f98', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const banks = [];
  for (let i = 0; i < 260; i++) {
    const q = r(), p = curve.getPointAt(q), d = curve.getTangentAt(q), k = (i & 1 ? 1 : -1) * (2.2 + r() * 0.8), x = p.x - d.z * k, z = p.z + d.x * k, s = 0.14 + r() * r() * 0.34;
    if (free(x, z, 1.9)) banks.push({ p: [x, groundAt(x, z) + s * 0.3, z], r: [r(), r() * 6, r()], s: [s * 1.2, s * 0.7, s], c: ['#cdb292', '#a98a78', '#e2cdaa'][i % 3] });
  }
  group.add(many(pebbleGeo(), stoneMat(), banks));

  // 赤い大岩は、かたまりで
  const rocks = [];
  for (const [u, v] of [[-30, 11], [-12, 17], [-13, -15], [14, -17], [30, 9], [20, 16], [-30, -12], [0, -6], [29, -13], [-8, 4], [9, 4], [0, -13]]) {
    for (let i = 0; i < 5; i++) {
      const [x, z] = bird(u + (r() - 0.5) * 4, v + (r() - 0.5) * 3), big = i ? 0.3 + r() * 0.45 : 0.9 + r() * 0.5;
      if (free(x, z, 2 + big)) rocks.push({ p: [x, groundAt(x, z) + big * 0.35, z], r: [r() * 0.6, r() * 6, r() * 0.6], s: [big, big * (0.6 + r() * 0.6), big * 0.85], c: ['#8c3e30', '#a85a3c', '#5e3848', '#c98a5a'][Math.floor(r() * 4)] });
    }
  }
  const rock = new THREE.IcosahedronGeometry(1, 1), A = rock.attributes.position;
  for (let i = 0; i < A.count; i++) { const k = 0.65 + noise(A.getX(i) * 2.3 + 5, (A.getY(i) - A.getZ(i)) * 2.3) * 0.7; A.setXYZ(i, A.getX(i) * k, A.getY(i) * k, A.getZ(i) * k); }
  rock.computeVertexNormals();
  group.add(many(rock, stoneMat(), rocks));

  // ワランゴ。ねじれた幹と、平たく広がるとげの葉
  const trees = [];
  const limb = (a, b, r0, r1) => { const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.CylinderGeometry(r1, r0, d.length() * 1.08, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())); g.translate(a[0] + d.x / 2, a[1] + d.y / 2, a[2] + d.z / 2); return tint(g, '#4e3426'); };
  for (const [u, v] of [[-27, -2], [-29, 2], [-25, 14], [27, -10], [31, -4], [26, 15], [-15, -16], [12, -12], [-9, 19], [17, 3], [-14, 2], [9, 17]]) {
    const [x, z] = bird(u, v); if (!free(x, z, 2.6)) continue;
    const y = groundAt(x, z), a0 = r() * TAU, k = 0.8 + r() * 0.45, at = (a, d, h) => [x + Math.cos(a) * d * k, y + h * k, z + Math.sin(a) * d * k];
    const t0 = at(a0, 0, 0), t1 = at(a0, 0.35, 0.45), t2 = at(a0 + 1.9, 0.18, 0.85);
    trees.push(limb(t0, t1, 0.24, 0.18), limb(t1, t2, 0.18, 0.13));
    for (let i = 0; i < 4; i++) {
      const a = a0 + i * 1.6 + r() * 0.5, mid = at(a, 0.65, 1.2 + r() * 0.15), end = at(a + 0.4, 1.3, 1.38 + r() * 0.12);
      trees.push(limb(t2, mid, 0.11, 0.07), limb(mid, end, 0.07, 0.035));
      for (let j = 0; j < 9; j++) trees.push(put(tint(new THREE.IcosahedronGeometry(1, 0), ['#6c7a3a', '#8a9450', '#556230'][(i + j) % 3]), [end[0] + (r() - 0.5) * 1.3 * k, end[1] + r() * 0.12, end[2] + (r() - 0.5) * 1.3 * k], [(r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5], [0.36 * k, 0.05 * k, 0.17 * k]));
      for (let j = 0; j < 9; j++) trees.push(put(tint(new THREE.ConeGeometry(0.028, 0.34, 3), '#ead8a8'), [end[0] + (r() - 0.5) * 1.6 * k, end[1] + 0.06, end[2] + (r() - 0.5) * 1.6 * k], [(r() < 0.5 ? -1 : 1) * (1 + r() * 0.6), r() * 6, 0]));
    }
  }
  group.add(joined(trees));

  // 川床で雨を待つ紙の舟
  const [bx, bz] = bird(-6.5, -1), boat = joined([
    put(tint(new THREE.CylinderGeometry(0.62, 0.3, 0.34, 4), '#fff6e4'), [0, 0.17, 0], [0, Math.PI / 4, 0], [1.3, 1, 0.6]),
    put(tint(new THREE.ConeGeometry(0.3, 0.62, 3), '#ffffff'), [0, 0.62, 0], [0, 0, 0], [1, 1, 0.3]),
  ]);
  group.add(boat);

  // 目。石の輪に雨がたまる
  const [ex, ez] = bird(1, 15.8), ey = groundAt(ex, ez), eye = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; eye.push({ p: [ex + Math.cos(a) * 1.35, ey + 0.12, ez + Math.sin(a) * 1.35], r: [r(), r() * 6, r()], s: [0.3, 0.2, 0.3], c: i & 1 ? '#f0dcb8' : '#d8b890' }); }
  group.add(many(pebbleGeo(), stoneMat(), eye));
  const iris = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28), phys({ color: '#6e4436', roughness: 0.9 })), pupil = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), phys({ color: '#3a2430', roughness: 0.5 }));
  for (const [i, o] of [iris, pupil].entries()) { o.rotation.x = -Math.PI / 2; o.position.set(ex, ey + 0.05 + i * 0.02, ez); o.receiveShadow = true; group.add(o); }

  let done = 0, last = -1;
  anim.push((t, w) => {
    const dt = last < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - last)); last = t;
    done = w.done ? done + dt : 0;
    const full = ease(2.6, 5.5, done);
    water.material.opacity = 0.7 * full; water.visible = full > 0;
    iris.material.color.set('#6e4436').lerp(lin('#3fc8e0'), full);
    boat.position.set(bx, groundAt(bx, bz) + 0.05 + full * (0.14 + Math.sin(t * 2.4) * 0.05), bz);
    boat.rotation.set(0, 0.7, (1 - full) * 0.3 + Math.sin(t * 1.7) * 0.08 * full);
  });
};

const build = ({ group, anim, lv }) => {
  const N = P(), { line, bird, WELL, trench, spiral, DEEP, HW, PADS, WIND } = N, r = rng(5);
  group.add(land());

  // 荒れ地の石は、ところどころのまとまりで
  const stones = [], STONE = ['#76564a', '#8a6450', '#665050', '#a07c60'];
  const open = (x, z, d) => groundAt(x, z) > 1.6 && nearest(line, x, z).d > HW + d && !PADS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + d);
  for (let i = 0, n = 0; i < 600 && n < 34; i++) {
    const [x, z] = bird((r() - 0.5) * 66, (r() - 0.55) * 74); if (!open(x, z, 1.6)) continue;
    n++; const c = STONE[Math.floor(r() * 4)];
    for (let j = 0; j < 7; j++) { const px = x + (r() - 0.5) * 1.8 + j * 0.12, pz = z + (r() - 0.5) * 1.1, s = j ? 0.09 + r() ** 2 * 0.2 : 0.38 + r() * 0.22; stones.push({ p: [px, groundAt(px, pz) + s * 0.3, pz], r: [r() * 6, r() * 6, r() * 6], s: [s, s * 0.6, s * 0.85], c }); }
  }
  // 風の向きにそろった砂の筋
  const soft = canvasTex(64, (g, S) => { const q = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, S, S); });
  const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
  for (const [color, opacity, count] of [['#fff2d4', 0.6, 460], ['#4a2c28', 0.34, 300]]) {
    const list = [];
    for (let i = 0; i < 4000 && list.length < count; i++) {
      const [x, z] = bird((r() - 0.5) * 70, (r() - 0.55) * 80); if (!open(x, z, 0.6)) continue;
      list.push({ p: [x, groundAt(x, z) + 0.05 + r() * 0.02, z], r: [0, 0.5 + (noise(x * 0.07, z * 0.07) - 0.5) * 0.9, 0], s: [1.4 + r() * 3.2, 1, 0.1 + r() * 0.22] });
    }
    const o = fx(many(flat, new THREE.MeshStandardMaterial({ color, alphaMap: soft, transparent: true, opacity, depthWrite: false, roughness: 1 }), list)); o.receiveShadow = true; group.add(o);
  }
  // 水路の斜面に崩れた石
  for (let i = 0, n = 0; i < 4000 && n < 90; i++) {
    const t = trench[1 + Math.floor(r() * (trench.length - 1))], x = t[0] + (r() - 0.5) * 12, z = t[1] + (r() - 0.5) * 12, h = groundAt(x, z);
    if (h > 1.4 || nearest(trench, x, z).d < 1.6) continue;
    const s = 0.14 + r() ** 2 * 0.36; n++;
    stones.push({ p: [x, h + s * 0.2, z], r: [r() * 6, r() * 6, r() * 6], s: [s, s * 0.7, s * 0.85], c: ['#8a5a48', '#a27862', '#6d4a4a', '#b8926e'][n % 4] });
  }
  group.add(many(pebbleGeo(), stoneMat(), stones));

  // 井戸の石積み。道の下を、川の丸石で底まで積む
  const wall = [], RIVER = ['#a8907a', '#c6ad8c', '#86705f', '#d6c09c', '#94786a', '#b7a590'];
  for (let i = 0; i < spiral.length - 1; i++) {
    const a = spiral[i], b = spiral[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 0.55));
    for (let j = 0; j < n; j++) for (const sd of [-1.02, 1.02]) {
      const q = (j + 0.5) / n, x = a[0] + dx * q - dz / l * sd, z = a[2] + dz * q + dx / l * sd, y = mix(a[1], b[1], q), low = Math.max(DEEP - 0.3, groundAt(x, z) - 0.2);
      for (let h = y - 0.42, k = 0; h > low && k < ((x - WELL.x) + (z - WELL.z) > 0 ? 2 : 9); h -= 0.42, k++) { const q = 0.7 + r() * 0.65; wall.push({ p: [x + (r() - 0.5) * 0.3, h + (r() - 0.5) * 0.18, z + (r() - 0.5) * 0.3], r: [r() * 0.9, r() * 6, r() * 0.9], s: [0.37 * q, 0.27 * (1.5 - q * 0.5), 0.37 * q], c: RIVER[Math.floor(r() * 6)] }); }
    }
  }
  // 井戸の口と、底の水ぎわを丸石で縁取る
  for (const [rr, y, n, s] of [[9, GY, 96, 0.48], [3.35, DEEP - 0.35, 42, 0.34]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU, x = WELL.x + Math.cos(a) * rr, z = WELL.z + Math.sin(a) * rr;
    if (nearest(trench, x, z).d < 1.9) continue;
    if (y > 0 && spiral.some((p) => Math.hypot(p[0] - x, p[2] - z) < 1.5 && Math.abs(p[1] - y) < 1.2)) continue;
    wall.push({ p: [x, y, z], r: [r() * 0.4, r() * 6, r() * 0.4], s: [s * 1.1, s * 0.75, s], c: RIVER[Math.floor(r() * 6)] });
  }
  group.add(many(pebbleGeo(), stoneMat(), wall));
  // 底の水と、水路の流れ
  const water = canvasTex(256, (g, s) => {
    const q = rng(9); g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.strokeStyle = '#fff'; g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const x = q() * s, y = q() * s, len = 14 + q() * 40; g.globalAlpha = 0.25 + q() * 0.6; g.lineWidth = 1 + q() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + (q() - 0.5) * 10, x + len, y); g.stroke(); }
  });
  water.wrapS = water.wrapT = THREE.RepeatWrapping;
  const pool = fx(new THREE.Mesh(new THREE.CircleGeometry(3.5, 48), phys({ color: '#1f8a96', roughness: 0.04, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.82, emissive: lin('#0c4a55'), emissiveIntensity: 0.6 })));
  pool.rotation.x = -Math.PI / 2; pool.position.set(WELL.x, DEEP - 0.3, WELL.z); group.add(pool);
  const ring = [0, 1, 2].map(() => { const m = fx(new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), new THREE.MeshBasicMaterial({ color: '#c8fff4', transparent: true, depthWrite: false }))); m.rotation.x = -Math.PI / 2; m.position.set(WELL.x, DEEP - 0.02, WELL.z); group.add(m); return m; });
  anim.push((t) => ring.forEach((m, i) => { const k = (t * 0.35 + i / 3) % 1; m.scale.setScalar(0.5 + k * 2.4); m.material.opacity = (1 - k) * 0.6; }));
  const flowPos = [], flowUv = []; let dist = 0;
  for (let i = 0; i < trench.length - 1; i++) {
    const at = (k) => { const a = trench[Math.max(0, k - 1)], b = trench[Math.min(trench.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 1.05, nz = (b[0] - a[0]) / l * 1.05; return [[trench[k][0] + nx, DEEP + 0.03, trench[k][1] + nz], [trench[k][0] - nx, DEEP + 0.03, trench[k][1] - nz]]; };
    const [a, b] = at(i), [c, d] = at(i + 1), l = Math.hypot(trench[i + 1][0] - trench[i][0], trench[i + 1][1] - trench[i][1]), u0 = dist / 3, u1 = (dist += l) / 3;
    flowPos.push(...a, ...c, ...b, ...b, ...c, ...d); flowUv.push(u0, 0, u1, 0, u0, 0.7, u0, 0.7, u1, 0, u1, 0.7);
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(flowPos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(flowUv, 2));
  group.add(fx(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#9ffff0', map: water, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.8 }))));
  group.add(fx(new THREE.Mesh(fg.clone().translate(0, -0.012, 0), new THREE.MeshBasicMaterial({ color: '#12a8a8', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }))));
  // 石の梁の天井。水の光が揺れる
  const ripple = canvasTex(256, (g, S) => { const q = rng(21); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 46; i++) { const x = q() * S, y = q() * S, R = 12 + q() * 26; g.globalAlpha = 0.35 + q() * 0.5; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.ellipse(x + dx, y + dy, R, R * 0.6, i, 0, TAU); g.stroke(); } } });
  ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping;
  const beamMat = phys({ color: '#5f7e80', roughness: 0.7, flatShading: true, emissive: lin('#8ffff0'), emissiveMap: ripple, emissiveIntensity: 0.55 });
  const beams = [];
  for (let i = 3; i < trench.length - 2; i += 3) {
    const a = trench[i - 1], b = trench[i + 1], yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    beams.push(put(new THREE.BoxGeometry(0.34, 0.34, 3.4), [trench[i][0], -0.55, trench[i][1]], [0, yaw, 0]));
  }
  show.beams = joined(beams, beamMat); group.add(show.beams);
  anim.push((t) => { ripple.offset.set((t * 0.12) % 1, Math.sin(t * 0.8) * 0.2); });
  anim.push((t) => { water.offset.x = -(t * 0.8) % 1; });

  // 風の穴。奥の半分だけ石を積み上げる
  const chimney = [];
  for (let y = -2.6, row = 0; y < 2.4; y += 0.45, row++) for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.78 + (i + (row & 1) * 0.5) / 9 * 0.94), x = WIND.x + Math.cos(a) * 2, z = WIND.z + Math.sin(a) * 2;
    if (nearest(trench, x, z).d < 1.4 && y < 0) continue;
    chimney.push({ p: [x, y, z], r: [r() * 0.3, -a, r() * 0.3], s: [0.34, 0.26, 0.44], c: RIVER[Math.floor(r() * 6)] });
  }
  group.add(many(pebbleGeo(), stoneMat(), chimney));

  // 遠くの丘を三段。赤、紫、灰
  const hills = [];
  const RED = '#9c5e42', VIO = '#8a6c60', GREY = '#90867c';
  const clear = (x, z, R) => nearest(line, x, z).d > R + 2.5 && Math.hypot(x - WELL.x, z - WELL.z) > R + 8.5 && nearest(trench, x, z).d > R + 5;
  for (let i = 0; i < 42; i++) {
    const tier = i % 3, a = i * 2.39996, rad = 27 + tier * 7 + r() * 6, x = 33.7 + Math.cos(a) * rad, z = 33.7 + Math.sin(a) * rad;
    const toward = (x - 33.7 + z - 33.7) * K, R = 3 + r() * 3 + tier;
    if (!clear(x, z, R)) continue;
    hills.push(hill(x, z, R, (1 + r() * 2.4 + tier * 1.3) * (toward > 8 ? 0.35 : 1), [RED, VIO, GREY][tier], i));
  }
  // 井戸の奥にも山なみ
  for (let i = 0; i < 16; i++) {
    const tier = i % 3, a = Math.PI * (0.72 + i / 16 * 1.06), rad = 13 + tier * 4.5 + r() * 2, x = WELL.x + Math.cos(a) * rad, z = WELL.z + Math.sin(a) * rad, R = 2.6 + tier + r() * 2;
    hills.push(hill(x, z, R, 1.6 + tier * 1.6 + r() * 1.5, [RED, VIO, GREY][tier], i + 50));
  }
  const mountains = joined(hills, phys({ vertexColors: true, roughness: 0.98, side: THREE.DoubleSide })); mountains.castShadow = false; group.add(mountains);

  // 低い雲の影が荒れ地を流れる
  const shadow = canvasTex(128, (g, s) => { const q = rng(3); for (let i = 0; i < 14; i++) { const x = s / 2 + (q() - 0.5) * s * 0.5, y = s / 2 + (q() - 0.5) * s * 0.3, R = s * (0.12 + q() * 0.13), k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, 'rgba(30,14,40,.3)'); k.addColorStop(1, 'rgba(30,14,40,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); } });
  const clouds = Array.from({ length: 7 }, (_, i) => {
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(13 + r() * 8, 9 + r() * 5), new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; const [x, z] = bird((r() - 0.5) * 60, -30 + i * 9); m.position.set(x, 2.04 + i * 0.004, z); group.add(m); return { m, x, z };
  });
  anim.push((t) => clouds.forEach((c) => { const k = ((t * 0.6 + c.x) % 30) - 15; c.m.position.set(c.x + k, c.m.position.y, c.z - k * 0.6); }));

  critters(group, anim);
  vistas(group, anim);
  trail(group, anim);
  plain(group, anim);
  bloomScene(group, anim);
};

// ───── 仕掛け
const float = (f, { anim }) => {
  const g = new THREE.Group(), r = rng(f.skin === 'hole' ? 4 : 8), hole = f.skin === 'hole';
  const x = f.x + f.w / 2, z = f.z + f.d / 2, y0 = Math.min(f.y0, f.y1), y1 = Math.max(f.y0, f.y1), n = hole ? 90 : 220;
  const geo = hole ? new THREE.BoxGeometry(0.035, 0.7, 0.035) : new THREE.IcosahedronGeometry(0.085, 0);
  const m = new THREE.MeshBasicMaterial({ color: hole ? '#e8fbff' : '#f6c890', transparent: true, opacity: hole ? 0.5 : 0.7, depthWrite: false });
  const o = fx(new THREE.InstancedMesh(geo, m, n)); o.frustumCulled = false; g.add(o);
  const seed = Array.from({ length: n }, () => [r(), r() * TAU, 0.35 + r() * 0.65]);
  anim.push((t) => {
    seed.forEach(([p, a, q], i) => {
      const k = (p + t * (hole ? 0.55 : 0.3)) % 1, A = a + t * (hole ? 1.2 : 4.5), rad = hole ? q * 1.15 : (0.35 + k * 1.25) * q;
      o.setMatrixAt(i, place([x + Math.cos(A) * rad, y0 + k * (y1 - y0 + (hole ? 0.6 : 0.8)), z + Math.sin(A) * rad], null, Math.sin(k * Math.PI) * (hole ? 1 : 0.5 + q) + 1e-4));
    });
    o.instanceMatrix.needsUpdate = true;
  });
  // 地面の渦
  if (!hole) for (let i = 0; i < 3; i++) {
    const s = fx(new THREE.Mesh(new THREE.TorusGeometry(0.45 + i * 0.35, 0.04, 6, 30, 4.4), m)); s.rotation.x = -Math.PI / 2; s.position.set(x, P().LINE_Y + 0.04 + i * 0.002, z); g.add(s); anim.push((t) => { s.rotation.z = -t * (4 - i) + i * 2; });
  }
  return g;
};

const mover = (m, { anim }) => {
  if (m.type === 'disc') {
    const face = canvasTex(512, (g, s) => {
      const c = s / 2; g.fillStyle = '#8c8580'; g.fillRect(0, 0, s, s); g.strokeStyle = '#f8ecd0'; g.lineCap = 'round'; g.lineWidth = 26; g.beginPath();
      for (let a = 0; a < TAU * 2.6; a += 0.1) { const q = 14 + a * 13; g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } g.stroke();
      g.fillStyle = '#4a2a22'; g.beginPath(); g.arc(c, c, 24, 0, TAU); g.fill();
    });
    const o = new THREE.Group(), stone = phys({ color: '#7c6a62', roughness: 0.8, flatShading: true });
    const d = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 1.05, 0.24, 40), [stone, phys({ map: face, roughness: 0.7 }), stone]); d.position.y = -0.121; d.castShadow = d.receiveShadow = true; o.add(d);
    o.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; });
    return o;
  }
  if (m.type === 'bump') {
    const o = new THREE.Group(), stack = [put(tint(riverGeo().clone(), '#6e5850'), [0, 0.22, 0], null, [0.42, 0.26, 0.4]), put(tint(riverGeo().clone(), '#a48e7c'), [0.02, 0.56, -0.02], [0, 1, 0.08], [0.33, 0.19, 0.31]), put(tint(riverGeo().clone(), '#d8c4a4'), [0, 0.82, 0], null, [0.2, 0.14, 0.2])];
    o.add(joined(stack));
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  }
  return null;
};

const cairn = (list, x, y, z, s, c) => { [[0.26, 0.12], [0.2, 0.32], [0.14, 0.48]].forEach(([w, h], i) => list.push(put(tint(new THREE.IcosahedronGeometry(1, 0), c[i]), [x, y + h * s, z], [0, i * 1.3, 0.1 * i], [w * s, 0.13 * s, w * s * 0.85]))); };

const check = (c, i, { anim }) => {
  const g = new THREE.Group(), y = P().CHECKS[i][1], list = [], pos = [[c.x, c.z], [c.x + c.w, c.z + c.d]];
  if (Math.abs(y - P().LINE_Y) > 0.1) { pos.length = 0; }
  const lamp = phys({ color: '#d8d0c0', emissive: lin('#ffb430'), emissiveIntensity: 0, roughness: 0.4 });
  for (const [x, z] of pos) {
    cairn(list, x, y, z, 1.2, ['#6e4a40', '#8a685a', '#b09a86']);
    const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), lamp); top.position.set(x, y + 0.86, z); g.add(top);
  }
  if (list.length) g.add(joined(list));
  const halo = fx(new THREE.Mesh(new THREE.RingGeometry(0.82, 0.92, 48), new THREE.MeshBasicMaterial({ color: '#ffd86a', transparent: true, depthWrite: false })));
  halo.rotation.x = -Math.PI / 2; halo.position.set(c.x + c.w / 2, y + 0.03, c.z + c.d / 2); g.add(halo);
  anim.push((t, w) => { const on = w.checkIndex >= i; lamp.emissiveIntensity = on ? 2.2 : 0; halo.material.opacity = on ? 0.7 : 0.22 + Math.sin(t * 3) * 0.1; });
  return g;
};

const goal = (G, { anim }) => {
  const { LINE_Y } = P(), g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, list = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cairn(list, x + Math.cos(a) * 1.85, LINE_Y, z + Math.sin(a) * 1.85, i % 2 ? 0.8 : 1.15, ['#d8c8a8', '#c0a488', '#f4e8d0']); }
  g.add(joined(list));
  const rings = [0.45, 0.85, 1.25].map((r, i) => { const m = fx(new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 48), new THREE.MeshBasicMaterial({ color: '#8fe8ff', transparent: true, depthWrite: false }))); m.rotation.x = Math.PI / 2; m.position.set(x, LINE_Y + 0.05, z); g.add(m); return m; });
  anim.push((t, w) => rings.forEach((m, i) => {
    const open = w.checkIndex >= P().CHECKS.length - 1, k = (t * 0.6 + i / 3) % 1;
    m.position.y = LINE_Y + 0.05 + (open ? k * 3.2 : i * 0.002); m.material.opacity = open ? (1 - k) * 0.9 : 0.25; m.visible = !w.done;
  }));
  return g;
};

// 空。山の端と、低くたなびく雲
const sky = (g, W, H, r, glow, disc) => {
  glow(W * 0.16, H * 0.2, 520, '255,236,190', 0.7); disc(W * 0.16, H * 0.2, 56, 'rgba(255,250,228,.95)');
  for (let i = 0; i < 60; i++) glow(r() * W, H * (0.06 + r() * 0.34), 40 + r() * 130, '255,250,240', 0.3, 0.22);
  for (const [y, c, h] of [[0.6, '#a59ab0', 90], [0.7, '#94607a', 110], [0.82, '#8c4434', 130]]) {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 48) g.lineTo(x, H * y - noise(x / 190, y * 31) * h);
    g.lineTo(W, H); g.fill();
  }
};

// ───── 低いカメラと、井戸の底から見上げる絵のためだけの景色
const show = { sky: null, far: null, shaft: null, beams: null };
const vistas = (group, anim) => {
  const { WELL, DEEP } = P(), r = rng(61);
  // 空。上と地平の色を時刻で変える
  const sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: lin('#1c4ea8') }, low: { value: lin('#ffd2a8') }, cloud: { value: lin('#fff4e4') } },
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 top, low, cloud; varying vec3 d;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float y = clamp(d.y, 0., 1.); vec2 q = d.xz / (y + .12);
        float c = n(q * 1.3) * .6 + n(q * 3.1) * .3 + n(q * 7.) * .1;
        vec3 col = mix(low, top, pow(y, .45)); col = mix(col, cloud, smoothstep(.56, .76, c) * smoothstep(.02, .12, y) * .8);
        gl_FragColor = vec4(col, 1.); }` }));
  sky.position.set(WELL.x, 0, WELL.z); fx(sky); sky.visible = false; group.add(sky); show.sky = sky;

  // 井戸の奥へ続く砂丘のひだと、遠い山なみ
  const far = new THREE.Group(), at = (a, s) => [WELL.x - (a - s) * K, WELL.z - (a + s) * K];
  const NA = 70, NS = 110, pos = [], idx = [];
  for (let i = 0; i <= NA; i++) for (let j = 0; j <= NS; j++) {
    const a = 14 + i / NA * 120, s = -110 + j / NS * 220, w = a + noise(s * 0.035, a * 0.02) * 26 + Math.sin(s * 0.05) * 7;
    const crest = (w * 0.038) % 1, ridge = crest < 0.8 ? ease(0, 0.8, crest) : 1 - ease(0.8, 1, crest), [x, z] = at(a, s);
    pos.push(x, GY - 0.35 + ease(16, 40, a) * (ridge * (0.9 + a * 0.02) + noise(s * 0.08, a * 0.08) * 0.4), z);
    if (i < NA && j < NS) { const p = i * (NS + 1) + j; idx.push(p, p + 1, p + NS + 1, p + 1, p + NS + 2, p + NS + 1); }
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); dg.setIndex(idx);
  const dunes = dg.toNonIndexed(); dunes.computeVertexNormals();
  const dm = new THREE.Mesh(dunes, phys({ color: '#c9a070', roughness: 0.96, flatShading: true, side: THREE.DoubleSide })); dm.receiveShadow = true; far.add(dm);
  const hills = [];
  for (const [a, n, H, R, col] of [[105, 11, 6, 13, '#a87458'], [150, 11, 14, 22, '#98707c'], [195, 12, 24, 28, '#9c90ac']]) for (let i = 0; i < n; i++) {
    const [x, z] = at(a + r() * 14, (i / (n - 1) - 0.5) * 230 + r() * 10); hills.push(hill(x, z, R * (0.8 + r() * 0.5), H * (0.6 + r() * 0.7), col, i + a));
  }
  far.add(joined(hills, phys({ vertexColors: true, roughness: 0.98, flatShading: true, side: THREE.DoubleSide })));
  far.visible = false; group.add(far); show.far = far;

  // 井戸の底から空まで、何重にも上る渦の石段
  const shaft = new THREE.Group(), walls = [], steps = [];
  const rad = (y) => 4.3 + (y - DEEP) * 0.16;
  for (let row = 0; row < 25; row++) {
    const y = DEEP - 0.6 + row * 0.42, n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i + (row & 1) * 0.5) / n * TAU, R = rad(y) + 0.25 + r() * 0.15, k = 0.5 + row / 34;
      walls.push({ p: [WELL.x + Math.cos(a) * R, y + (r() - 0.5) * 0.08, WELL.z + Math.sin(a) * R], r: [r() * 0.2, -a + Math.PI / 2, r() * 0.2], s: [rad(y) * 0.092, 0.22 + r() * 0.04, 0.32], c: '#' + new THREE.Color(['#8c7462', '#a08872', '#746458', '#b49c82'][Math.floor(r() * 4)]).multiplyScalar(k).getHexString() });
    }
  }
  for (let i = 0; i < 252; i++) {
    const a = i / 36 * TAU + 1, y = DEEP + 0.35 + i * 0.034, R = rad(y) - 0.32;
    steps.push({ p: [WELL.x + Math.cos(a) * R, y, WELL.z + Math.sin(a) * R], r: [0, -a, 0], s: [1.0, 0.2, 0.74], c: '#' + new THREE.Color(i % 2 ? '#e6d4b4' : '#d4bc9a').multiplyScalar(0.6 + i / 420).getHexString() });
  }
  shaft.add(many(pebbleGeo(), stoneMat(), walls), many(new THREE.BoxGeometry(1, 1, 1), stoneMat(), steps));
  // 丸い空から落ちる光の帯
  const beam = canvasTex(64, (g, S) => { const q = g.createLinearGradient(0, 0, S, 0); q.addColorStop(0, '#000'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, S, S); });
  const bm = new THREE.MeshBasicMaterial({ color: '#fff2c8', alphaMap: beam, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const shafts = [[-1.6, -0.6, 1.5], [0.2, -2.2, 0.9], [-2.6, 1.0, 0.7]].map(([x, z, w]) => {
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, 11), bm)); m.position.set(WELL.x + x, DEEP + 5, WELL.z + z); m.rotation.set(0, Math.PI / 4, -0.3, 'YXZ'); shaft.add(m); return m;
  });
  // 底の水に映るしずく
  const twin = fx(new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshBasicMaterial({ color: '#aeeeff', transparent: true, opacity: 0.38, depthTest: false }))); twin.renderOrder = 9; twin.scale.set(1.05, 0.4, 1.05); shaft.add(twin); show.twin = twin;
  shaft.visible = false; group.add(shaft); show.shaft = shaft;
  anim.push((t) => shafts.forEach((m, i) => { m.scale.x = 1 + Math.sin(t * 1.3 + i * 2) * 0.18; }));
};

// ───── 時刻の移り変わりと、締めの引き
const mood = (() => {
  // 朝、真昼、地下、夕の金色、雨の前の藍、雨
  const col = (a) => a.map((c) => lin(c));
  const SUN = col(['#ffc488', '#fffdf6', '#7ad8d0', '#ffae28', '#93a4ff', '#dcecff']), HAZE = col(['#a9b0d0', '#e6dcc4', '#0f4a55', '#d98c4a', '#232a68', '#9ab0c8']);
  const FILL = col(['#6a8ce0', '#cfe4ff', '#2a9aa0', '#a0663c', '#3444c0', '#cfe4ff']), FPOW = [0.95, 0.3, 0.6, 0.55, 1.5, 0.2];
  const POW = [3.4, 3.7, 2.4, 5.2, 1.3, 2.7], ENV = [0.45, 0.72, 0.5, 0.42, 0.26, 0.85], AT = [[-18, 10, 9], [-3, 30, 2], [-6, 24, -2], [-24, 7.5, -3], [-12, 14, 8], [-10, 20, 8]];
  const TOP = col(['#2456b0', '#2a7ad0', '#2a7ad0', '#3a4a90', '#0c1246', '#4a6a98']), LOW = col(['#ffc9a0', '#d8ecf4', '#d8ecf4', '#ffac4a', '#4a4a98', '#c0d4e4']), CLOUD = col(['#ffe4d8', '#ffffff', '#ffffff', '#ff8a5a', '#1c2058', '#e8f0f8']);
  const W = [1, 0, 0, 0, 0, 0], c = new THREE.Color(), h = new THREE.Color(), v = V3(0, 0, 0);
  let done = 0, saved = null, deep = 0, up = 0, seen = false, indigo = false;
  const mixed = (list, out, sum) => { out.setRGB(0, 0, 0); for (let i = 0; i < 6; i++) { const q = W[i] / sum; out.r += list[i].r * q; out.g += list[i].g * q; out.b += list[i].b * q; } return out; };
  const num = (list, sum) => list.reduce((a, x, i) => a + x * W[i] / sum, 0);
  return (t, w, { sun, fill, haze, bloom, scene, ball, camera, dt }) => {
    const b = ball.position, step = dt || 0.016, under = clamp((0.6 - b.y) / 2.4), n = w.checkIndex;
    done = w.done ? done + step : 0;
    if (n < 5) indigo = false; else if (toBird(b.x, b.z)[1] < -5) indigo = true;
    const gold = n >= 4 && !indigo ? 1 : 0, noonK = n >= 2 && n < 4 ? 1 : 0, rain = ease(1.5, 4, done), dry = 1 - rain;
    const want = [(n < 2 ? 1 : 0) * (1 - under) * dry, noonK * (1 - under) * dry, under * dry, gold * (1 - under) * dry, (indigo ? 1 : 0) * (1 - under) * dry, rain];
    const k = Math.min(1, step * 1.8 + 0.004);
    let sum = 0; for (let i = 0; i < 6; i++) { W[i] += (want[i] - W[i]) * k; sum += W[i]; }
    sum ||= 1;
    sun.color.copy(mixed(SUN, c, sum)); sun.intensity = num(POW, sum); haze.color.copy(mixed(HAZE, h, sum));
    v.set(0, 0, 0); for (let i = 0; i < 6; i++) v.addScaledVector(V3(...AT[i]), W[i] / sum); sun.position.copy(v);
    if (fill) { fill.color.copy(mixed(FILL, c, sum)); fill.groundColor.copy(fill.color).multiplyScalar(0.5); fill.intensity = num(FPOW, sum); }
    if (scene) scene.environmentIntensity = num(ENV, sum);
    if (bloom) bloom.strength = 0.3 + W[2] * 0.25 + W[4] * 0.2;

    const { WELL, DEEP, bird } = P(), near = Math.hypot(b.x - WELL.x, b.z - WELL.z), dev = ball.parent;
    if (saved) { camera.position.copy(saved.p); camera.quaternion.copy(saved.q); camera.fov = saved.fov; camera.near = saved.near; camera.far = saved.far; camera.updateProjectionMatrix(); saved = null; }
    const keep = () => { saved ||= { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, near: camera.near, far: camera.far }; };
    const paintSky = () => { const u = show.sky.material.uniforms; mixed(TOP, u.top.value, sum); mixed(LOW, u.low.value, sum); mixed(CLOUD, u.cloud.value, sum); };
    haze.near = 8; haze.far = 34;
    if (show.sky) show.sky.visible = show.far.visible = show.shaft.visible = false;
    if (show.beams) show.beams.visible = true;
    if (!w.done) {
      // 井戸の底に着いたら、一度だけ空を見上げる
      if (n < 1) { seen = false; up = 0; }
      if (n === 1 && !seen && b.y < -1.5 && near < 4.2) { up += step; if (up > 3.2) seen = true; }
      else if (up > 0) seen = true;
      // 井戸の底では、見下ろす角度を深くして石の渦を見せる
      deep += ((near < 9.5 ? ease(4.5, -1.5, b.y) : 0) - deep) * Math.min(1, step * 1.5);
      if (n === 1 && !seen && up > 0 && show.sky) {
        keep(); paintSky(); show.sky.visible = show.shaft.visible = true; if (show.beams) show.beams.visible = false;
        show.twin.position.set(b.x, b.y - 0.46, b.z);
        const a = ease(0, 2.6, up), eye = dev.localToWorld(V3(WELL.x + 2.7, DEEP + 0.8, WELL.z + 2.7)), look = dev.localToWorld(V3(WELL.x - 0.4, DEEP + 2.0 + a * 1.1, WELL.z - 0.4));
        camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(look);
        camera.fov = 84; camera.near = 0.1; camera.far = 700; camera.updateProjectionMatrix();
        haze.near = 300; haze.far = 600; sun.position.set(-3, 22, 2); sun.color.set('#fff0d0'); sun.intensity = 2.6;
        return;
      }
      // 始まりは低い目線で、地平の砂丘と山なみを見せてから下りる
      const low = n < 0 ? 1 - ease(2.6, 4.6, w.t) : 0;
      if (low > 0.001 && show.sky) {
        keep(); paintSky(); show.sky.visible = show.far.visible = true;
        const d0 = camera.position.length(), e = mix(Math.asin(0.98 / Math.hypot(1, 0.98, 1)), 0.17, low), d = mix(d0, 27, low), look = V3(0, mix(0, 1.4, low), 0);
        camera.position.set(Math.cos(e) * K * d, Math.sin(e) * d, Math.cos(e) * K * d).add(look); camera.lookAt(look);
        camera.fov = mix(30, 44, low); camera.far = 700; camera.updateProjectionMatrix();
        haze.near = mix(8, 60, low); haze.far = mix(34, 420, low);
        return;
      }
      if (deep > 0.002) { keep(); const d = camera.position.length(); camera.position.set(1, 0.98 + 2.4 * deep, 1).setLength(d); camera.lookAt(0, 0, 0); }
      return;
    }
    // 真上へ引きながら半回りして、鳥の頭を上にする
    keep();
    const over = ease(0.3, 4.2, done), [bx, bz] = bird(0, 1.5), target = dev.localToWorld(V3(bx, 2, bz));
    const head = V3(K, 0, K).applyQuaternion(dev.quaternion), eye = V3(0, 1, 0);
    const end = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, V3(0, 0, 0), head));
    const height = Math.max(90, 122 / camera.aspect);
    camera.quaternion.slerp(end, over);
    const look = target.multiplyScalar(over), dist = mix(saved.p.length(), height, over);
    camera.position.set(0, 0, 1).applyQuaternion(camera.quaternion).multiplyScalar(dist).add(look);
    camera.far = dist + 120; camera.updateProjectionMatrix(); haze.near = mix(8, dist * 0.6, over); haze.far = mix(34, dist * 0.6 + 60, over);
  };
})();

export default {
  ground: -3.2, dust: [0.14, 0.24, '#ffe2b4'], thick: 0.22, skirt: 1.2,
  floor: { main: ['#f0ddb4', '#ead3a8'], floor: ['#f0ddb4', '#ead3a8'] },
  mat, side, paint, sheet, rails, float, mover, check, goal, sky, build, mood,
};
