// 「色が鳴る絵」の見た目。前半は厚い絵の具のにじみ、後半は生成りの紙の線と透ける色。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const H = globalThis.KatamukiHibiki;
const TAU = Math.PI * 2;
const BLUE = '#2b4fb0', YEL = '#f2c22c', VER = '#e2452c', GRN = '#3c9470', VIO = '#6c4aa4', ROSE = '#e27f96', SKY = '#6fb0d8', CREAM = '#f1e8d2', INK = '#17151d';
const PAINTS = [BLUE, YEL, VER, GRN, VIO, ROSE, SKY];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const beatOf = (t) => t * H.KEYS.bpm / 60;
const pulse = (t, phase = 0) => Math.exp(-5 * ((beatOf(t) + phase) % 1));

// ───── 筆づかい
function blot(g, r, x, y, R, col, a = 0.8) {
  g.fillStyle = col;
  for (let k = 0; k < 4; k++) {
    g.globalAlpha = a * 0.35; g.beginPath();
    for (let i = 0; i <= 14; i++) { const q = i / 14 * TAU, d = R * (0.7 + r() * 0.45) * (1 - k * 0.12); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * d, y + Math.sin(q) * d); }
    g.fill();
  }
  g.globalAlpha = 1;
}
// 端がつながる絵にするため、縁をまたぐ形は反対側にも描く
function wrapped(s, x, y, R, f) {
  for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) if (x + dx > -R && x + dx < s + R && y + dy > -R && y + dy < s + R) f(x + dx, y + dy);
}
function grain(g, s, r, n, a = 0.07) {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? '#000' : '#fff'; g.globalAlpha = r() * a; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 6); }
  g.globalAlpha = 1;
}
function stroke(g, x0, y0, x1, y1, w, col = INK, a = 1) { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = 1; }
function ringC(g, x, y, R, w, col, a = 1) { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.globalAlpha = 1; }
function disc(g, x, y, R, col, a = 1) { g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.globalAlpha = 1; }
function tri(g, p, col, a = 1) { g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.lineTo(...p[2]); g.fill(); g.globalAlpha = 1; }

const FLOORS = {
  // 楽譜の紙
  table(g, s, r) {
    g.fillStyle = '#f3ecd9'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) blot(g, r, r() * s, r() * s, s * 0.08, pick(r, ['#e8dcc0', '#d8d0e8', '#f0d8b0']), 0.5);
    for (let k = 0; k < 4; k++) for (let l = 0; l < 5; l++) stroke(g, 0, s * (0.08 + k * 0.25) + l * s * 0.026, s, s * (0.08 + k * 0.25) + l * s * 0.026, 3, '#38303c', 0.75);
    for (let i = 0; i < 26; i++) {
      const x = r() * s, k = Math.floor(r() * 4), y = s * (0.08 + k * 0.25) + Math.floor(r() * 9) * s * 0.013;
      g.save(); g.translate(x, y); g.rotate(-0.35); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, s * 0.017, s * 0.012, 0, 0, TAU); g.fill(); g.restore();
      stroke(g, x + s * 0.015, y, x + s * 0.015, y - s * 0.08, 4);
    }
    grain(g, s, r, 5000);
  },
  // 夜明けの厚塗り。大きな青と緑の面に、黄と朱を少し
  lawn(g, s, r) {
    g.fillStyle = '#6f9a72'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 34; i++) {
      const x = r() * s, y = r() * s, R = s * (0.1 + r() * 0.13), c = pick(r, ['#3a66a8', '#3a66a8', '#4c8c5c', '#8cb060', '#8cb060', '#a8b8d8', '#e4c66c']);
      wrapped(s, x, y, R * 1.2, (px, py) => blot(g, rng(i + 3), px, py, R, c, 0.95));
    }
    for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, c = pick(r, ['#e9bd3a', '#dc5236']); wrapped(s, x, y, s * 0.08, (px, py) => blot(g, rng(i + 60), px, py, s * 0.055, c, 1)); }
    for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s; stroke(g, x, y, x + s * 0.09, y - s * 0.025 * (r() * 2), 8 + r() * 14, pick(r, ['#f4e8b0', '#2c4c94', '#c8e080']), 0.3); }
    grain(g, s, r, 9000, 0.1);
  },
  // ほどけていく線の台
  parlor(g, s, r) {
    g.fillStyle = '#efe6cf'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 24; i++) { const x = r() * s, y = r() * s, R = s * (0.06 + r() * 0.1), c = pick(r, PAINTS); wrapped(s, x, y, R * 1.2, (px, py) => blot(g, rng(i + 40), px, py, R, c, 0.75)); }
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, a = r() * TAU, l = s * (0.1 + r() * 0.25); stroke(g, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 2 + r() * 5, INK, 0.85); }
    for (let i = 0; i < 7; i++) ringC(g, r() * s, r() * s, s * (0.03 + r() * 0.08), 3 + r() * 6, pick(r, [INK, BLUE, VER]));
    grain(g, s, r, 5000);
  },
  // 昼の爆発する色。大きな色の面と、太い黒の線を数本
  court(g, s, r) {
    g.fillStyle = '#eebc3c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 22; i++) {
      const x = r() * s, y = r() * s, R = s * (0.09 + r() * 0.14), c = pick(r, [BLUE, VER, '#f28c2a', '#f6da60', '#f6da60', ROSE, SKY, GRN]);
      wrapped(s, x, y, R * 1.2, (px, py) => blot(g, rng(i + 90), px, py, R, c, 0.92));
    }
    for (let i = 0; i < 5; i++) { const x = r() * s, y = r() * s; stroke(g, x, y, x + (r() - 0.5) * s * 0.7, y + (r() - 0.5) * s * 0.7, 9 + r() * 9, INK, 0.9); }
    for (let i = 0; i < 4; i++) { const x = r() * s, y = r() * s; ringC(g, x, y, s * (0.05 + r() * 0.06), 7, INK, 0.85); disc(g, x, y, s * 0.028, pick(r, [BLUE, VER, VIO])); }
    grain(g, s, r, 8000, 0.12);
  },
  // 太鼓の皮
  bed(g, s, r) {
    g.fillStyle = '#ecd9b0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) blot(g, r, r() * s, r() * s, s * 0.09, pick(r, ['#d8b880', '#f4ead0', '#c89c68']), 0.5);
    grain(g, s, r, 9000, 0.14);
  },
  // 静かな宇宙の生成りの紙
  station(g, s, r) {
    g.fillStyle = '#ebe3cd'; g.fillRect(0, 0, s, s);
    for (let i = 0; i <= 8; i++) { stroke(g, i * s / 8, 0, i * s / 8, s, 1.5, '#8c90a8', 0.45); stroke(g, 0, i * s / 8, s, i * s / 8, 1.5, '#8c90a8', 0.45); }
    for (let i = 0; i < 14; i++) { const x = r() * s, y = r() * s, R = s * (0.03 + r() * 0.1); if (i < 9) disc(g, x, y, R, pick(r, PAINTS), 0.5); else ringC(g, x, y, R, 4, INK, 0.9); }
    for (let i = 0; i < 12; i++) { const x = r() * s, y = r() * s, a = r() * TAU, l = s * (0.15 + r() * 0.35); stroke(g, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 2 + r() * 3, INK, 0.8); }
    for (let i = 0; i < 6; i++) { const x = r() * s, y = r() * s, d = s * 0.08; tri(g, [[x, y - d], [x + d * 0.8, y + d * 0.6], [x - d * 0.9, y + d * 0.4]], pick(r, PAINTS), 0.6); }
    grain(g, s, r, 4000);
  },
  // 拍手の舞台。大きな輪の重なり
  fair(g, s, r) {
    g.fillStyle = '#f1e8d2'; g.fillRect(0, 0, s, s);
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.75, 0.25], [0.25, 0.75]]) for (let k = 6; k > 0; k--) disc(g, x * s, y * s, k * s * 0.042, PAINTS[(k + Math.floor(x * 4)) % PAINTS.length], 0.9);
    for (let i = 0; i < 16; i++) { const x = r() * s, y = r() * s; stroke(g, x, y, x + (r() - 0.5) * s * 0.5, y + (r() - 0.5) * s * 0.5, 4, INK); }
    grain(g, s, r, 4000);
  },
};
const cache = new Map();
const once = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));
const floorTex = (name) => once('tex:' + name, () => canvasTex(768, (g, s) => (FLOORS[name] || FLOORS.station)(g, s, rng(name.length * 131 + 7))));

function mat(name) {
  return once('mat:' + name, () => {
    if (name === 'petal' || name === 'keys') {
      // 鍵は 1 本が 1.02 の長さ。白鍵の境目と黒鍵を 1 枚で繰り返す
      const map = canvasTex(256, (g, s) => {
        g.fillStyle = '#f6efdc'; g.fillRect(0, 0, s, s); g.fillStyle = INK; g.fillRect(0, 0, s * 0.06, s); g.fillRect(s * 0.94, 0, s * 0.06, s);
        g.fillRect(0, 0, s * 0.3, s * 0.56); g.fillRect(s * 0.7, 0, s * 0.3, s * 0.56); g.fillStyle = VER; g.fillRect(s * 0.3, s * 0.93, s * 0.4, s * 0.04);
      });
      map.repeat.set(4 / 1.02, 1 / 0.7); map.offset.set(0, 0.5);
      return phys({ map, vertexColors: true, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15 });
    }
    const map = floorTex(name === 'main' ? 'table' : name);
    return phys({ map, bumpMap: map, bumpScale: name === 'lawn' || name === 'court' ? 2.2 : 0.5, vertexColors: true, roughness: 0.62, clearcoat: name === 'fair' ? 0.5 : 0.12 });
  });
}
const sideMat = () => once('side', () => phys({ map: canvasTex(512, (g, s) => {
  const r = rng(5); g.fillStyle = '#2c2a44'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s, c = pick(r, ['#3c4c8c', '#5c3c6c', '#7c3c44', '#2c6458', '#8c6c30']); wrapped(s, x, y, s * 0.12, (px, py) => blot(g, rng(i + 8), px, py, s * 0.09, c, 0.8)); }
  grain(g, s, r, 3000);
}), roughness: 0.75, side: THREE.DoubleSide }));

const paint = () => '#ffffff';

// ───── 形を色ごとにまとめて、描画を減らす
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
function bin() {
  const list = [];
  return {
    add(geo, color, at = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(M.compose(P.set(...at), Q.setFromEuler(E.set(...rot)), S.set(...scl)));
      C.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); list.push(g);
    },
    mesh(material, shadow = true) {
      const m = new THREE.Mesh(list.length ? mergeGeometries(list) : new THREE.BufferGeometry(), material);
      m.castShadow = m.receiveShadow = shadow; return m;
    },
  };
}
const solid = () => once('solid', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.02, side: THREE.DoubleSide }));
const veil = (op) => once('veil' + op, () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Cyl = (r0, r1, h, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);
const Ball = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.6));
const Disc = (r, n = 40) => new THREE.CircleGeometry(r, n);
const Ring = (r, w, n = 48, len = TAU) => new THREE.RingGeometry(r - w, r, n, 1, 0, len);
const Torus = (r, t, n = 64) => new THREE.TorusGeometry(r, t, 6, n);
const Tri = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return g; };
const tube = (pts, t, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, t, 6);
// 立てた面をカメラの向きに合わせる
const FACE = [0, Math.PI / 4, 0];
const fx = (m) => { m.userData.fx = true; return m; };

// ───── 仕掛け
function note(o, col) {
  const b = bin();
  b.add(Ball(0.3), INK, [0, 0.2, 0], [0, 0.6, 0], [1.1, 0.75, 0.9]);
  b.add(Cyl(0.035, 0.035, 1.1, 8), INK, [0.27, 0.75, -0.1]);
  b.add(tube([[0.27, 1.3, -0.1], [0.55, 1.1, -0.1], [0.62, 0.85, -0.1], [0.5, 0.7, -0.1]], 0.05), col);
  b.add(Torus(0.36, 0.045, 32), col, [0, 0.05, 0], [Math.PI / 2, 0, 0]);
  o.add(b.mesh(solid()));
}
function mover(m, kit) {
  const o = new THREE.Group(), b = bin();
  if (m.type === 'bump') {
    if (m.skin === 'note') note(o, m.x > -2 ? VER : BLUE);
    else if (m.skin === 'tower') {
      b.add(Cyl(0.3, 0.42, 1.1, 6), '#e8dcc0', [0, 0.55, 0]); b.add(Cyl(0.34, 0.3, 0.3, 6), VER, [0, 1.25, 0]); b.add(Cyl(0, 0.4, 0.85, 6), BLUE, [0, 1.82, 0]);
      b.add(Box(0.14, 0.24, 0.05), INK, [0.2, 0.7, 0.28], [0, 0.6, 0]); b.add(Ball(0.09), YEL, [0, 2.3, 0]); o.add(b.mesh(solid()));
    } else {
      b.add(Ball(m.r, 20), YEL, [0, 0.05, 0], [0, 0, 0], [1, m.tall / m.r, 1]); b.add(Torus(m.r * 0.72, 0.05, 32), INK, [0, m.tall * 0.72, 0], [Math.PI / 2, 0, 0]);
      b.add(Ball(m.r * 0.3), VER, [0, m.tall + 0.06, 0]); o.add(b.mesh(solid()));
    }
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 28) * Math.exp(-a * 7) * 0.35 : pulse(w.t) * 0.04; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  }
  if (m.type === 'tray') {
    // 半円の舟。床板、弧の船腹、弓なりの帆
    b.add(Box(m.hw * 2, 0.12, m.hd * 2), CREAM, [0, -0.06, 0]);
    b.add(new THREE.CylinderGeometry(m.hd, m.hd, m.hw * 2, 24, 1, false, Math.PI, Math.PI), VER, [0, -0.12, 0], [0, 0, Math.PI / 2], [0.8, 1, 1]);
    for (const [k, c] of [[0.66, YEL], [0.36, BLUE]]) b.add(new THREE.CylinderGeometry(m.hd * k, m.hd * k, m.hw * 2 + 0.04 + (1 - k) * 0.1, 24, 1, false, Math.PI, Math.PI), c, [0, -0.12, 0], [0, 0, Math.PI / 2], [0.8, 1, 1]);
    b.add(tube([[-m.hw, 0, -m.hd], [-m.hw - 0.3, 1.3, -m.hd * 0.3], [-m.hw, 2.1, m.hd * 0.4]], 0.05), INK);
    b.add(Tri([-m.hw, 2.1, m.hd * 0.4], [-m.hw - 0.22, 0.9, -m.hd * 0.5], [-m.hw - 0.1, 0.7, m.hd * 0.8]), BLUE);
    o.add(b.mesh(solid()));
    const rims = [['n', m.hw * 2, 0.08, 0, -m.hd], ['s', m.hw * 2, 0.08, 0, m.hd], ['e', 0.08, m.hd * 2, m.hw, 0], ['w', 0.08, m.hd * 2, -m.hw, 0]].map(([k, w, d, x, z]) => {
      const r = new THREE.Mesh(Box(w, 0.3, d), phys({ color: INK, roughness: 0.3 })); r.position.set(x, 0.15, z); r.castShadow = true; o.add(r); return [k, r];
    });
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const [k, r] of rims) r.position.y = (m.open || '').includes(k) ? -0.14 : 0.15; });
    return o;
  }
  if (m.type === 'disc') {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU, c = [VER, CREAM, BLUE, YEL, GRN, CREAM][i];
      b.add(new THREE.CircleGeometry(m.r, 8, a, TAU / 6), c, [0, 0.004, 0], [-Math.PI / 2, 0, 0]);
      b.add(Tri([Math.cos(a) * m.r, -0.02, -Math.sin(a) * m.r], [Math.cos(a + TAU / 6) * m.r, -0.02, -Math.sin(a + TAU / 6) * m.r], [0, -1.6, 0]), c);
      b.add(Box(m.r, 0.02, 0.07), INK, [Math.cos(a) * m.r / 2, 0.016, -Math.sin(a) * m.r / 2], [0, a, 0]);
    }
    b.add(Torus(m.r, 0.07), INK, [0, 0, 0], [Math.PI / 2, 0, 0]);
    o.add(b.mesh(solid())); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  }
  if (m.type === 'seesaw') {
    const L = m.len;
    b.add(Box(L * 2, 0.16, m.hw * 2), CREAM, [0, -0.09, 0]);
    for (const z of [-m.hw, m.hw]) b.add(Box(L * 2 + 0.5, 0.2, 0.14), INK, [0, -0.06, z]);
    for (let i = 0; i < 9; i++) b.add(Box(0.1, 0.012, m.hw * 1.8), PAINTS[i % PAINTS.length], [-L + 0.4 + i * (L * 2 - 0.8) / 8, -0.004, 0], [0, (i - 4) * 0.08, 0]);
    b.add(Ball(0.3), VER, [L + 0.3, -0.06, m.hw]); b.add(Ball(0.22), BLUE, [-L - 0.3, -0.06, -m.hw]);
    o.add(b.mesh(solid()));
    const prop = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 3), phys({ color: YEL, roughness: 0.4 })); prop.position.set(m.x, m.y - 0.9, m.z); prop.castShadow = true;
    const all = new THREE.Group(); o.position.set(m.x, m.y, m.z); all.add(o, prop); kit.anim.push(() => { o.rotation.z = m.a; }); return all;
  }
  return null;
}

// 中間点は譜面台。通ると音符に色がつく
function check(c, i, kit) {
  const g = new THREE.Group(), x = c.x + 0.35, z = c.z + 0.35, b = bin();
  b.add(Cyl(0.04, 0.06, 1.2, 8), INK, [x, c.h + 0.6, z]); b.add(Box(0.8, 0.6, 0.05), CREAM, [x, c.h + 1.45, z], FACE); g.add(b.mesh(solid()));
  const on = bin(), off = bin(), col = PAINTS[i % PAINTS.length];
  for (const [set, c1] of [[on, col], [off, '#8c8494']]) { set.add(Ball(0.11), c1, [x + 0.06, c.h + 1.35, z + 0.06], [0, 0, 0], [1.2, 0.8, 1]); set.add(Box(0.04, 0.4, 0.04), c1, [x + 0.15, c.h + 1.55, z - 0.02]); }
  const a = on.mesh(solid()), d = off.mesh(solid()); g.add(a, d);
  kit.anim.push((t, w) => { const p = w.checkIndex >= i; a.visible = p; d.visible = !p; a.position.y = p ? pulse(w.t) * 0.08 : 0; });
  return g;
}

function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, rings = [];
  [VER, YEL, BLUE, INK, GRN].forEach((c, i) => {
    const m = new THREE.Mesh(Ring(1.9 - i * 0.34, i === 3 ? 0.1 : 0.24), new THREE.MeshStandardMaterial({ color: c, emissive: lin(c), emissiveIntensity: 0.25, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(cx, G.h + 0.02 + i * 0.003, cz); g.add(m); rings.push(m);
  });
  kit.anim.push((t, w) => rings.forEach((m, i) => m.scale.setScalar(1 + pulse(w.t, i * 0.2) * (w.done ? 0.35 : 0.06))));
  return g;
}

// ───── 玉が鳴らした輪。react が足す
const ripples = [];
function ring(at, col, size) { ripples.push({ at, col, size, t: null }); if (ripples.length > 14) ripples.shift(); }
let hue = 0;
function react(e, api) {
  if (!ringHook.world) return false;
  const b = ringHook.world.ball, at = [b.x, b.y - 0.27, b.z];
  if (['bump', 'spring', 'ding', 'check', 'goal', 'ride', 'tip', 'sink'].includes(e.type)) {
    const n = e.type === 'spring' || e.type === 'goal' ? 4 : 1;
    for (let i = 0; i < n; i++) ring(at, PAINTS[hue++ % PAINTS.length], 2.2 + i * 1.6);
  }
  return false;
}
const ringHook = { world: null };

// ───── 風景
function build(kit) {
  const { group, anim, lv, world, r } = kit;
  ringHook.world = world; ripples.length = 0;
  const add = (m) => { group.add(m); return m; };
  // 空。場所で色が変わる大きな球
  const domeU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } };
  const dome = fx(new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), new THREE.ShaderMaterial({ uniforms: domeU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,low;varying vec3 p;void main(){float k=smoothstep(-45.,25.,p.y+7.*sin(p.x*.09)+5.*sin(p.z*.13));gl_FragColor=vec4(mix(low,top,k),1.);}' })));
  dome.renderOrder = -10; dome.frustumCulled = false; add(dome); ringHook.dome = domeU;

  // 夜の客席。手前は低く並べる
  {
    const seat = bin(); seat.add(Box(0.7, 0.18, 0.6), '#8c2c40', [0, 0, 0]); seat.add(Box(0.7, 0.8, 0.14), '#a83448', [0, 0.4, 0.3]);
    const geo = seat.mesh(solid()).geometry, spots = [];
    for (let row = 0; row < 7; row++) for (let i = -9; i <= 9; i++) {
      const a = i * 0.075 - Math.PI * 0.42, d = 7.5 + row * 1.35;
      const x = Math.sin(a) * d, z = 36 + Math.cos(a) * d; spots.push([x, -0.6 + row * 0.35, z, a]);
    }
    const im = new THREE.InstancedMesh(geo, solid(), spots.length), o = new THREE.Object3D();
    spots.forEach(([x, y, z, a], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    add(im);
    const heads = new THREE.InstancedMesh(Ball(0.22, 10), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 60);
    for (let i = 0; i < 60; i++) { const [x, y, z] = spots[Math.floor(r() * spots.length)]; o.position.set(x, y + 0.75, z); o.rotation.set(0, 0, 0); o.updateMatrix(); heads.setMatrixAt(i, o.matrix); heads.setColorAt(i, C.set(pick(r, [INK, '#34406c', '#5c3c54', '#c8a080', '#6c5c48']))); }
    add(heads);
    // 舞台の脇の譜面台と、宙に浮かぶ灯り
    const b = bin(), glow = bin();
    for (const [x, z] of [[-5, 35], [-5, 39], [5.6, 33]]) { b.add(Cyl(0.05, 0.05, 2.6, 8), '#b8943c', [x, 1.2, z]); b.add(Box(1.3, 0.9, 0.06), INK, [x, 2.7, z], FACE); b.add(Box(1.1, 0.75, 0.02), CREAM, [x + 0.05, 2.7, z + 0.05], FACE); }
    for (let i = 0; i < 26; i++) glow.add(Disc(0.12 + r() * 0.22, 16), pick(r, ['#ffe6a0', '#ffc870', '#fff4d0']), [-12 + r() * 14 - 4, 6 + r() * 6, 27 + r() * 14 - 6], FACE);
    add(b.mesh(solid())); add(fx(glow.mesh(veil(0.8), false)));
    // 舞台を照らす丸い明かりと、宙に浮く音符
    const spot = bin(), tune = bin();
    for (const [x, y, z, R, c] of [[0.5, -5, 37, 6.5, '#e8b060'], [6, -6, 30, 4, '#5868c0'], [-1, -7, 29, 3.4, '#c85878'], [9, -6.5, 39, 2.6, '#48a080']]) {
      spot.add(Disc(R, 48), c, [x, y, z], [-Math.PI / 2, 0, 0]); spot.add(Ring(R * 1.18, 0.09, 64), '#f4e0b0', [x, y, z], [-Math.PI / 2, 0, 0]);
    }
    for (let i = 0; i < 9; i++) { const x = 3 + r() * 6, y = -1 + r() * 4, z = 29 + r() * 10, c = pick(r, [YEL, CREAM, ROSE, SKY]); tune.add(Ball(0.2, 10), c, [x, y, z], [0, 0.6, 0], [1.2, 0.8, 1]); tune.add(Box(0.05, 0.8, 0.05), c, [x + 0.2, y + 0.4, z - 0.1]); tune.add(Box(0.3, 0.14, 0.05), c, [x + 0.33, y + 0.72, z - 0.18], FACE); }
    add(fx(spot.mesh(veil(0.38), false))); const tm = add(tune.mesh(solid(), false)); anim.push((t, w) => { tm.position.y = Math.sin(t * 1.1) * 0.25 + pulse(w.t) * 0.12; });
    // 客席で眠るひとり
    const z = bin(); for (let i = 0; i < 3; i++) { const s = 0.16 + i * 0.08, x = 8.2 + i * 0.5, y = 1.2 + i * 0.55; z.add(Box(s * 2, 0.05, 0.05), CREAM, [x, y + s, 42], FACE); z.add(Box(s * 2, 0.05, 0.05), CREAM, [x, y - s, 42], FACE); z.add(Box(s * 2.6, 0.05, 0.05), CREAM, [x, y, 42], [0, Math.PI / 4, 0.75]); }
    const zz = add(z.mesh(solid(), false)); anim.push((t) => { zz.position.y = Math.sin(t * 0.9) * 0.2; });
  }

  // 夜明けの丘と塔
  {
    const b = bin();
    // 丘はカメラを向いた切り絵。稜線を黒く引き、面に絵の具を置く
    const hill = (x, z, rx, ry, col) => {
      const top = (u) => -3 + ry * Math.pow(Math.max(0, 1 - u * u), 0.7) * (1 + 0.16 * Math.sin(u * 7 + x));
      const sh = new THREE.Shape(); sh.moveTo(-rx, -9);
      const ridge = [];
      for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; sh.lineTo(u * rx, top(u)); ridge.push([u * rx, top(u), 0.06]); }
      sh.lineTo(rx, -9);
      const at = (u, y, d) => [x + (u + d) * 0.707, y, z + (d - u) * 0.707], yaw = [0, Math.PI / 4, 0];
      b.add(new THREE.ShapeGeometry(sh), col, at(0, 0, 0), yaw);
      b.add(tube(ridge, 0.13), INK, at(0, 0, 0), yaw);
      for (let i = 0; i < 9; i++) { const u = r() * 1.3 - 0.65, q = 0.4 + r() * 0.9; b.add(Disc(q, 14), pick(r, PAINTS), at(u * rx, top(u) - q - r() * 2.2, 0.03 + i * 0.004), yaw, [1.5, 0.6, 1]); }
    };
    for (const [x, z, rx, ry, c] of [[-16, 22, 8, 7, '#3458a0'], [-17, 25, 6, 4.4, '#c85a40'], [-22, 16, 9, 5.6, '#3c8c68'], [13, 17, 6, 3.8, '#d8a830'], [11, 26, 5, 3, '#5c4c94'], [-30, 27, 8, 8, '#6c4c8c']]) hill(x, z, rx, ry, c);
    for (const [x, z, h, c] of [[-10, 17, 8, '#e8dcc0'], [-12.4, 18.6, 5.4, '#e2806c'], [9, 14, 4, '#e8dcc0']]) {
      b.add(Cyl(0.75, 0.95, h, 6), c, [x, h / 2 - 1, z]); b.add(Cyl(0, 1.05, 2, 6), VER, [x, h, z]); b.add(Ball(0.18), YEL, [x, h + 1.15, z]);
      for (let k = 0; k < 3; k++) b.add(Box(0.3, 0.55, 0.06), BLUE, [x + 0.62, 1 + k * (h - 2) / 3, z + 0.62], FACE);
    }
    const land = add(b.mesh(solid()));
    // 終わりの真上の絵では、丘と塔は平らな色の形になる
    anim.push(() => { const k = 1 - 0.95 * (ringHook.z || 0); land.scale.y = k; land.position.y = -5 * (1 - k); });
    // かすかに残る馬。跳ねる形を線と淡い面で
    const h = new THREE.Group(), l = bin(), v = bin(), body = new THREE.Shape();
    const rim = [[-2.2, 0.9], [-0.9, 1.1], [0.5, 1], [1.3, 1.9], [1.9, 3], [2.2, 3.5], [2.4, 3], [3, 2.6], [3.6, 1.8], [3.2, 1.5], [2.5, 2], [2.1, 1.3], [2, 0.4], [2.9, 0.1], [3.3, -1.1], [2.9, -1.2], [2.5, -0.3], [1.4, -0.4], [0.4, -0.3], [-1, -0.4], [-1.4, -1.2], [-0.9, -2.1], [-1.4, -2.2], [-2.1, -1.2], [-2.3, -0.4]];
    body.moveTo(...rim[0]); for (const p of rim.slice(1)) body.lineTo(...p);
    v.add(new THREE.ShapeGeometry(body), BLUE, [0, 0, 0]);
    const line = (pts, t = 0.1) => l.add(tube(pts, t), INK);
    line([...rim, rim[0]].map(([x, y]) => [x, y, 0.04]));
    line([[1.9, 3, 0.05], [1.1, 2.9, 0.05], [0.5, 2.1, 0.05], [-0.4, 2, 0.05]], 0.09);
    line([[-2.2, 0.9, 0], [-3.3, 1.5, 0], [-4, 0.5, 0]], 0.16); line([[1.1, -0.4, 0], [1.7, -1.3, 0], [1.2, -2, 0]], 0.13); line([[-1.8, -0.4, 0], [-3, -0.9, 0], [-3.1, -1.9, 0]], 0.13);
    v.add(Disc(0.55), YEL, [-0.2, 0.4, 0.02]); v.add(Disc(0.14), INK, [2.75, 2.35, 0.03]);
    h.add(l.mesh(solid()), v.mesh(solid())); h.position.set(-9, 4.6, 23.5); h.rotation.y = Math.PI / 4; add(h);
    anim.push((t) => { h.position.y = 4.6 + Math.sin(t * 1.2) * 0.3; h.rotation.z = Math.sin(t * 0.8) * 0.05; });
    // 音叉。ときどき震える
    const f = bin(); f.add(tube([[-0.25, 2, 0], [-0.25, 0.8, 0], [0, 0.55, 0], [0.25, 0.8, 0], [0.25, 2, 0]], 0.08), '#c8ccd8'); f.add(Cyl(0.08, 0.08, 1.4, 10), '#c8ccd8', [0, -0.15, 0]);
    const fk = add(f.mesh(solid())); fk.position.set(7.6, 4, 24); anim.push((t) => { fk.rotation.z = Math.sin(t * 40) * 0.03 * Math.max(0, Math.sin(t * 0.9)); });
  }

  // 風景がほどける。三角、四角、弧が離れて漂う
  const floaters = [];
  const scatter = (n, cx, cy, cz, sx, sy, sz, size, seed) => {
    const q = rng(seed), shapes = [new THREE.CircleGeometry(1, 3), new THREE.PlaneGeometry(1.4, 1.4), Ring(1, 0.22, 24, Math.PI * 1.3), Disc(0.8, 24), new THREE.PlaneGeometry(2.6, 0.14)];
    shapes.forEach((geo, k) => {
      const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.04 }), n);
      const items = [];
      for (let i = 0; i < n; i++) { items.push([cx + (q() - 0.5) * sx, cy + (q() - 0.5) * sy, cz + (q() - 0.5) * sz, size * (0.5 + q()), q() * TAU, q() - 0.5]); im.setColorAt(i, C.set(k === 4 ? INK : pick(q, PAINTS))); }
      im.frustumCulled = false; add(im); floaters.push({ im, items });
    });
  };
  // 道の奥と脇にだけ置き、玉を隠さない
  scatter(5, -3, 1, -5, 18, 5, 8, 1.1, 12);
  scatter(9, -50, 6, -20, 34, 12, 8, 0.9, 14);
  scatter(4, 8, 0, 8, 6, 5, 8, 0.8, 15);
  {
    const o = new THREE.Object3D();
    anim.push((t, w) => {
      const k = pulse(w.t);
      for (const { im, items } of floaters) {
        items.forEach(([x, y, z, s, a, sp], i) => {
          o.position.set(x, y + Math.sin(t * 0.6 + a) * 0.5, z); o.rotation.set(0, Math.PI / 4, a + beatOf(w.t) * sp * 0.6); o.scale.setScalar(s * (1 + k * 0.14)); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    });
  }

  // 昼の色。大きな円と放射する線
  {
    const solidB = bin(), v = bin();
    // 主役は 3 つ。巨大な円、長い斜めの線、三角。小さな形は線に沿わせる
    const sunAt = [-27, -3, -15];
    [[9, VER], [7.6, CREAM], [6.8, YEL], [4.6, BLUE], [2.2, INK]].forEach(([R, c], i) => v.add(Disc(R, 72), c, [sunAt[0] + i * 0.08, sunAt[1], sunAt[2] + i * 0.08], FACE));
    solidB.add(tube([[-4, -2.5, 17], [-40, -2.5, -13]], 0.22, 2), INK);
    solidB.add(tube([[-6, -3, 19.5], [-42, -3, -10.5]], 0.07, 2), INK);
    solidB.add(tube([[-34, -3.5, 16], [-10, -3.5, -10]], 0.12, 2), INK);
    const big = [[-20, -3.2, 20], [-9, -3.2, 12], [-21, -3.2, 10]];
    solidB.add(Tri(big[0], big[1], big[2]), BLUE);
    big.forEach((p, i) => solidB.add(tube([p, big[(i + 1) % 3]], 0.14, 2), INK));
    for (let i = 0; i < 7; i++) { const k = i / 6; v.add(Disc(1.3 - k, 32), [BLUE, VER, INK][i % 3], [-12 - 24 * k, -2.3, 10.2 - 20 * k], [-Math.PI / 2, 0, 0]); }
    add(solidB.mesh(solid(), false)); add(fx(v.mesh(veil(0.9), false)));
    // 玉の通り道は床の模様を静かにする
    const band = canvasTex(128, (g, s) => { const k = g.createLinearGradient(0, 0, 0, s); k.addColorStop(0, 'rgba(250,242,222,0)'); k.addColorStop(0.3, 'rgba(250,242,222,0.82)'); k.addColorStop(0.7, 'rgba(250,242,222,0.82)'); k.addColorStop(1, 'rgba(250,242,222,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); });
    const calm = new THREE.MeshBasicMaterial({ map: band, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const [x0, x1] of [[-22, -13], [-33, -26]]) { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 3.2), calm)); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 5.006, 4); add(m); }
    // ひとつだけ本物らしい木のメトロノーム
    const mt = bin(); mt.add(Cyl(0.28, 0.75, 1.8, 4), '#8c5a30', [0, 0.9, 0], [0, Math.PI / 4, 0]); mt.add(Box(0.28, 1.2, 0.05), '#e8dcc0', [0.27, 0.95, 0.27], [0, Math.PI / 4, 0]);
    const g = new THREE.Group(), arm = new THREE.Group(), a = bin(); a.add(Box(0.04, 1.5, 0.04), '#c8ccd0', [0, 0.75, 0]); a.add(Box(0.18, 0.2, 0.1), '#c8a040', [0, 1.1, 0]);
    arm.add(a.mesh(solid())); arm.position.set(0.36, 0.4, 0.36); g.add(mt.mesh(solid()), arm); g.position.set(-14.6, 5, 1); add(g);
    anim.push((t, w) => { arm.rotation.z = Math.sin(beatOf(w.t) * Math.PI) * 0.55; });
  }

  // 大太鼓。縁と胴と、震える膜の輪
  {
    const D = H.DRUM, b = bin();
    b.add(new THREE.CylinderGeometry(3.4, 3.4, 3.2, 40, 1, true), VER, [D.x, D.y - 1.75, D.z]);
    b.add(Torus(3.4, 0.2), INK, [D.x, D.y - 0.22, D.z], [Math.PI / 2, 0, 0]); b.add(Torus(3.4, 0.2), INK, [D.x, D.y - 3.3, D.z], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, a2 = (i + 0.5) / 14 * TAU; b.add(tube([[D.x + Math.cos(a) * 3.45, D.y - 0.3, D.z + Math.sin(a) * 3.45], [D.x + Math.cos(a2) * 3.55, D.y - 3.2, D.z + Math.sin(a2) * 3.55]], 0.06, 2), CREAM); }
    add(b.mesh(solid()));
    const rings = [[2.75, BLUE], [2.2, INK], [1.65, YEL], [1.15, VER], [0.6, BLUE]].map(([R, c]) => {
      const m = new THREE.Mesh(Torus(R, 0.07), new THREE.MeshStandardMaterial({ color: c, emissive: lin(c), emissiveIntensity: 0.2 })); m.rotation.x = Math.PI / 2; m.position.set(D.x, D.y + 0.02, D.z); add(m); return m;
    });
    anim.push((t, w) => {
      const q = w.hib, on = q?.on || 0, out = q ? w.t - q.t0 : 9;
      rings.forEach((m, i) => {
        const shake = on * 0.12 + (out < 1.6 ? Math.exp(-out * 2.5) * 0.5 : 0) + pulse(w.t, i * 0.25) * 0.015;
        m.position.y = D.y + 0.03 + Math.abs(Math.sin(t * 24 - i * 1.3)) * shake; m.scale.setScalar(1 + Math.sin(t * 19 - i) * shake * 0.12);
      });
    });
  }

  // 静かな宇宙。重なる輪と細い線
  {
    const line = bin(), v = bin();
    for (const [x, y, z, R, c] of [[-46, 7, -19, 5, BLUE], [-30, 4, -18, 3.4, VER], [-60, 6, -24, 6, VIO], [-38, -3, 8, 3, GRN], [-52, 0, 0, 4, YEL]]) {
      v.add(Disc(R), c, [x, y, z], FACE); v.add(Disc(R * 0.55), pick(r, PAINTS), [x + 0.5, y + 0.3, z + 0.3], FACE);
      line.add(Ring(R * 1.22, 0.09, 64), INK, [x, y, z], FACE); line.add(Ring(R * 1.4, 0.05, 64), INK, [x, y, z], FACE);
    }
    for (let i = 0; i < 16; i++) line.add(Box(5 + r() * 12, 0.06, 0.06), INK, [-62 + r() * 34, -3 + r() * 14, -16 - r() * 8], [0, Math.PI / 4, (r() - 0.5) * 2]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2 === 0) v.add(new THREE.PlaneGeometry(1.1, 1.1), pick(r, PAINTS), [-52 + i * 1.15 * 0.707, 7 + j * 1.15, -16 - i * 1.15 * 0.707], FACE);
    add(line.mesh(solid(), false)); add(fx(v.mesh(veil(0.6), false)));
    // 紙飛行機
    const pl = bin(); pl.add(Tri([0, 0, -0.9], [-0.55, 0, 0.5], [0, -0.12, 0.35]), CREAM); pl.add(Tri([0, 0, -0.9], [0, -0.12, 0.35], [0.55, 0, 0.5]), '#d8d0c0');
    const air = add(pl.mesh(solid())); anim.push((t) => { const a = t * 0.35; air.position.set(-40 + Math.cos(a) * 7, 12 + Math.sin(t * 0.8), -8 + Math.sin(a) * 4); air.rotation.set(0, -a, 0.25); });
  }

  // 拍手の舞台の大きな円と、はねる聴衆の三角
  {
    const b = bin(), at = [-69, 13, -13];
    [[6.5, BLUE], [5.4, CREAM], [4.6, VER], [3.5, YEL], [2.4, GRN], [1.4, INK], [0.6, ROSE]].forEach(([R, c], i) => b.add(Disc(R, 64), c, [at[0] + i * 0.06, at[1], at[2] + i * 0.06], FACE));
    const big = add(b.mesh(solid(), false)); big.position.set(0, 0, 0);
    const N = 70, im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.35, 0.9, 3), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N), o = new THREE.Object3D(), pos = [];
    for (let i = 0; i < N; i++) { const row = i % 3, a = Math.PI * (0.6 + 0.8 * Math.floor(i / 3) / (N / 3)), d = 12 + row * 1.7; pos.push([-61 + Math.cos(a) * d, 5 + row * 0.7, -7 + Math.sin(a) * d, r() * TAU]); im.setColorAt(i, C.set(pick(r, PAINTS))); }
    im.frustumCulled = false; add(im);
    anim.push((t, w) => { pos.forEach(([x, y, z, a], i) => { o.position.set(x, y + (w.done ? Math.abs(Math.sin(t * 7 + a)) * 1.2 : pulse(w.t, a) * 0.15), z); o.rotation.set(0, a, w.done ? Math.sin(t * 9 + a) * 0.4 : 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
  }

  // 台の輪郭を場所ごとに変える。当たりはそのままで、縁の外か床の下だけに色の形を足す
  {
    const b = bin();
    const slab = (shape, c, y, lift = 0, depth = 0.45) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
      g.rotateX(Math.PI / 2); b.add(g, c, [0, y - 0.04 + lift, 0]); g.dispose();
    };
    const poly = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
    // 辺の中点 (x, z) から外向き (nx, nz) へ出る
    const out = (x, z, nx, nz) => (u, v) => [x - nz * u + nx * v, z + nx * u + nz * v];
    const arc = (at, r, deep = r, n = 32) => Array.from({ length: n + 1 }, (_, i) => at(r * Math.cos(Math.PI * i / n), deep * Math.sin(Math.PI * i / n)));
    const half = (x, y, z, nx, nz, r, c, c2) => {
      const at = out(x, z, nx, nz);
      slab(poly(arc(at, r)), c, y);
      if (c2) slab(poly(arc(at, r * 0.6)), c2, y, 0.015, 0.02);
      b.add(tube(arc(at, r * 1.14).map(([px, pz]) => [px, y - 0.3, pz]), 0.07, 40), INK);
    };
    const moon = (x, y, z, nx, nz, r, c) => { const at = out(x, z, nx, nz); slab(poly([...arc(at, r), ...arc(at, r, r * 0.42).reverse().slice(1, -1)]), c, y); };
    const wedge = (x, y, z, nx, nz, w, h, c, skew = 0) => { const at = out(x, z, nx, nz); slab(poly([at(-w / 2, 0), at(w / 2, 0), at(skew, h)]), c, y); };
    const round = (x, y, z, r, c, ring) => {
      const s = new THREE.Shape(); s.absarc(x, z, r, 0, TAU, false); slab(s, c, y, -0.02);
      b.add(Torus(r * 1.1, 0.07), ring, [x, y - 0.35, z], [Math.PI / 2, 0, 0]);
    };
    // 楽譜の台
    half(-3, 2, 37, -1, 0, 2.9, BLUE, CREAM); wedge(3, 2, 37, 1, 0, 5.4, 3.2, YEL, 1.4); moon(0, 2, 40, 0, 1, 2.9, CREAM);
    // 丘
    half(5, 3, 23, 1, 0, 4.6, GRN, YEL); moon(-6, 3, 22.6, -1, 0, 4.4, VER); wedge(-3.6, 3, 28, 0, 1, 4, 2.8, BLUE, -1); half(3.2, 3, 28, 0, 1, 1.6, ROSE);
    // ほどける台
    half(-3, 5, 2, 0, -1, 4.4, YEL, VER); half(2, 5, 5, 1, 0, 3, ROSE, CREAM); wedge(-6.2, 5, 8, 0, 1, 3.4, 3, BLUE, 1.2);
    // 昼の色
    half(-17.5, 5, 0, 0, -1, 4.4, VER, CREAM); moon(-17.5, 5, 8, 0, 1, 4.5, BLUE);
    wedge(-29.5, 5, 0, 0, -1, 7, 4.6, BLUE, -2); half(-29.5, 5, 8, 0, 1, 3.5, INK, VER);
    // 太鼓と宇宙は丸い台
    round(-36, 5, 4, 4.4, CREAM, VER); round(-36, 8, -7, 6.7, '#2450b8', CREAM);
    // 拍手の舞台
    half(-66, 9, -7, -1, 0, 5, YEL, VER); moon(-61, 9, -12, 0, -1, 5, BLUE); wedge(-63.5, 9, -2, 0, 1, 5, 3.4, VER); wedge(-58.5, 9, -2, 0, 1, 5, 2.4, CREAM, 1);
    add(b.mesh(solid()));
  }

  // 舟を吊る線と、振り子の弧
  {
    const { a, b: z, swing, dip } = H.BOAT, l = bin(), pts = [];
    for (let i = 0; i <= 20; i++) { const k = smooth(i / 20), s = Math.sin(k * Math.PI); pts.push([a[0] + swing * s, a[1] - 1.6 - dip * s, a[2] + (z[2] - a[2]) * k]); }
    l.add(tube(pts, 0.11, 48), VER); l.add(tube(pts.map(([x, y, pz]) => [x + 0.5, y - 0.6, pz]), 0.05, 48), INK);
    add(l.mesh(solid(), false));
    const rope = [0, 1].map(() => add(fx(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), new THREE.MeshBasicMaterial({ color: INK })))));
    const up = new THREE.Vector3(0, 1, 0), top = new THREE.Vector3(), end = new THREE.Vector3(), d = new THREE.Vector3();
    anim.push((t, w) => {
      const m = w.movers.find((q) => q.skin === 'halfboat');
      rope.forEach((q, i) => {
        // 舟のそばでだけ見せる。ほかの場面では視界を横切る
        q.visible = w.ball.z > 6 && w.ball.z < 19;
        top.set(a[0], a[1] + 13, (a[2] + z[2]) / 2 + (i ? 1.5 : -1.5)); end.set(m.px - 1.2, m.py, m.pz + (i ? 1.2 : -1.2)); d.copy(top).sub(end);
        q.position.copy(end).addScaledVector(d, 0.5); q.scale.y = d.length(); q.quaternion.setFromUnitVectors(up, d.normalize());
      });
    });
  }

  // 太鼓で飛ぶと現れる星と輪
  {
    const s = bin();
    for (let i = 0; i < 90; i++) s.add(new THREE.OctahedronGeometry(0.06 + r() * r() * 0.22), pick(r, [CREAM, CREAM, YEL, ROSE]), [-52 + r() * 30, -1 + r() * 13, -18 + r() * 22]);
    const stars = fx(s.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false));
    const rings = new THREE.Group();
    [[4.9, CREAM], [6.4, YEL], [8.2, VER], [10.4, CREAM]].forEach(([R, c]) => { const m = fx(new THREE.Mesh(Ring(R, 0.42, 96), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false }))); m.rotation.x = -Math.PI / 2; rings.add(m); });
    rings.position.set(-36, 5.15, 4); add(stars); add(rings);
    // 飛ぶ玉を深い青の中で読めるようにする輪と、色の尾
    const glow = fx(new THREE.Mesh(Ring(0.72, 0.16, 40), new THREE.MeshBasicMaterial({ color: CREAM, side: THREE.DoubleSide, fog: false }))); add(glow);
    const tail = Array.from({ length: 14 }, (_, i) => add(fx(new THREE.Mesh(Disc(0.24 - i * 0.013, 16), new THREE.MeshBasicMaterial({ color: [CREAM, YEL, VER, ROSE][i % 4], side: THREE.DoubleSide, fog: false }))))), past = [];
    anim.push((t, w) => {
      const b = w.ball, fly = !!w.hib?.air;
      glow.visible = fly; glow.position.set(b.x, b.y, b.z); glow.rotation.set(-0.6, Math.PI / 4, 0, 'YXZ');
      if (!fly) past.length = 0; else { past.unshift([b.x, b.y, b.z]); past.length = Math.min(past.length, 60); }
      tail.forEach((m, i) => { const p = past[(i + 1) * 4]; m.visible = !!p; if (p) { m.position.set(...p); m.rotation.copy(glow.rotation); } });
    });
    anim.push((t, w) => {
      const q = w.hib, age = q && q.t0 > 0 ? w.t - q.t0 : -1;
      stars.visible = !w.done && (age > 0.3 || w.ball.z < -1);
      rings.visible = age >= 0 && age < 3.4;
      rings.children.forEach((m, i) => { const k = Math.max(0, Math.min(1, (age - i * 0.22) / 0.9)); m.scale.setScalar(0.2 + 0.8 * smooth(k)); m.material.opacity = k * Math.min(1, (3.4 - age) * 1.4); });
    });
  }

  // 上から見たとき、台と背景がつながる大きな線と円
  {
    const l = bin(), y = -4.6, flat = [-Math.PI / 2, 0, 0];
    l.add(tube([[5, y, 42], [-1, y, 33], [3, y, 21], [-9, y, 9], [-3, y, -2], [-19, y, -3], [-24, y, 11], [-38, y, 9], [-30, y, -8], [-48, y, -13], [-60, y, -2], [-74, y, -10]], 0.34, 240), INK);
    for (const [x, z, R, w] of [[0, 37, 6.5, 0.2], [-0.5, 23, 10, 0.3], [-17.5, 4, 9, 0.18], [-36, 4, 8, 0.4], [-36, -7, 10.5, 0.25], [-61, -7, 11, 0.45]]) l.add(Ring(R, w, 96), INK, [x, y, z], flat);
    for (const [p, q, t] of [[[12, 30], [-44, -12], 0.14], [[-2, 45], [-30, -16], 0.08], [[-70, 6], [-28, -18], 0.2]]) l.add(tube([[p[0], y, p[1]], [q[0], y, q[1]]], t, 2), INK);
    l.add(tube([[-8, y, 30], [-46, y, -1]], 0.3, 2), VER); l.add(tube([[-44, y, 14], [-66, y, -20]], 0.3, 2), BLUE);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const m = fx(l.mesh(mat, false)); m.visible = false; m.renderOrder = 1; add(m); ringHook.web = m;
  }

  // 道の下を支える線。床が宙に浮いて見えないようにする
  {
    const b = bin();
    const post = (x, y, z, c) => { b.add(Cyl(0.12, 0.12, 9, 6), INK, [x, y - 4.7, z]); b.add(Disc(0.55, 24), c, [x + 0.12, y - 2.4, z + 0.12], FACE); };
    [[-5, 3, 19], [4, 3, 19], [4, 3, 27], [-7, 5, 3], [1, 5, 3], [-21, 5, 7], [-14, 5, 7], [-32, 5, 7], [-27, 5, 7], [-40, 8, -4], [-32, 8, -4], [-46, 8, -6], [-65, 9, -3], [-57, 9, -3]].forEach(([x, y, z], i) => post(x, y, z, PAINTS[i % PAINTS.length]));
    add(b.mesh(solid()));
  }

  // 玉が通った跡に絵の具が残る。終わりに上から見ると 1 枚の線になる
  {
    const N = 900, im = new THREE.InstancedMesh(Disc(1, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), N), o = new THREE.Object3D();
    let n = 0, last = null, clock = 0;
    for (let i = 0; i < N; i++) im.setColorAt(i, C.set(BLUE));
    im.count = 0; im.frustumCulled = false; im.renderOrder = 3; add(fx(im));
    ringHook.trail = (w) => {
      const b = w.ball;
      if (w.t < clock - 0.5) { n = 0; im.count = 0; last = null; }
      clock = w.t;
      if (!b.ground || b.dead || (b.z > 9.1 && b.z < 16.9)) return;
      if (last && Math.hypot(b.x - last[0], b.z - last[1]) < 0.42) return;
      last = [b.x, b.z];
      const k = n % N; n++;
      o.position.set(b.x + (r() - 0.5) * 0.12, b.y - 0.285, b.z + (r() - 0.5) * 0.12); o.rotation.set(-Math.PI / 2, 0, r() * TAU); o.scale.set(0.24 + r() * 0.14, 0.18 + r() * 0.1, 1); o.updateMatrix();
      im.setMatrixAt(k, o.matrix); im.setColorAt(k, C.set(PAINTS[Math.floor(n / 16) % PAINTS.length]));
      im.count = Math.min(n, N); im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    };
  }

  // 玉の足もとの生成りの輪
  {
    const halo = fx(new THREE.Mesh(Ring(0.56, 0.17, 40), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })));
    halo.rotation.x = -Math.PI / 2; halo.renderOrder = 4; add(halo);
    anim.push((t, w) => { const b = w.ball; halo.visible = b.ground && !b.dead && !w.done; halo.position.set(b.x, b.y - 0.278, b.z); halo.scale.setScalar(1 + pulse(w.t) * 0.12); });
  }

  // はじめの音でにじみ出す青い円
  {
    const m = fx(new THREE.Mesh(Disc(1, 64), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })));
    m.rotation.x = -Math.PI / 2; m.position.set(0, 2.012, 37); add(m);
    let go = null;
    anim.push((t, w) => {
      const b = w.ball, moving = Math.hypot(b.vx, b.vz) > 0.3;
      if (w.t < 0.1) go = null;
      if (go === null && moving) go = w.t;
      m.visible = go !== null; if (go !== null) m.scale.setScalar(0.05 + smooth((w.t - go) / 2.5) * 2.2 + pulse(w.t) * 0.08);
    });
  }

  // 鳴った輪
  {
    const pool = Array.from({ length: 14 }, () => { const m = fx(new THREE.Mesh(Ring(1, 0.12), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.visible = false; add(m); return m; });
    anim.push((t, w) => {
      pool.forEach((m, i) => {
        const q = ripples[i];
        if (!q) { m.visible = false; return; }
        q.t ??= w.t;
        const a = (w.t - q.t) / 1.3; m.visible = a >= 0 && a < 1;
        if (!m.visible) return;
        m.position.set(q.at[0], q.at[1] + 0.02 + i * 0.001, q.at[2]); m.scale.setScalar(0.3 + q.size * smooth(a)); m.material.color.set(q.col); m.material.opacity = 1 - a;
      });
    });
  }

  // 終わりに真上から見る 1 枚の絵。道の下に広がる生成りのキャンバス
  const canvas = fx(new THREE.Mesh(new THREE.PlaneGeometry(200, 150), new THREE.MeshBasicMaterial({ map: canvasTex(1024, (g, s) => {
    const q = rng(23); g.fillStyle = '#efe6d0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) blot(g, q, q() * s, q() * s, s * (0.04 + q() * 0.1), pick(q, PAINTS), 0.6);
    for (let i = 0; i < 16; i++) disc(g, q() * s, q() * s, s * (0.015 + q() * 0.06), pick(q, PAINTS), 0.55);
    for (let i = 0; i < 9; i++) ringC(g, q() * s, q() * s, s * (0.04 + q() * 0.12), 3 + q() * 6, INK, 0.85);
    for (let i = 0; i < 24; i++) { const x = q() * s, y = q() * s; stroke(g, x, y, x + (q() - 0.5) * s * 0.5, y + (q() - 0.5) * s * 0.5, 2 + q() * 5, INK, 0.8); }
    for (let i = 0; i < 12; i++) { const x = q() * s, y = q() * s, d = s * (0.02 + q() * 0.05); tri(g, [[x, y - d], [x + d, y + d], [x - d * 0.8, y + d * 0.7]], pick(q, PAINTS), 0.85); }
    grain(g, s, q, 6000);
  }), transparent: true, opacity: 0, depthWrite: false, fog: false })));
  // 画面の横が道の向きになる
  canvas.rotation.set(-Math.PI / 2, 0, Math.atan2(0.6, -0.8)); canvas.position.set(-30, -5.5, 14); canvas.visible = false; add(canvas);
  ringHook.canvas = canvas; ringHook.dome0 = dome;
}

// ───── 時刻。夜の客席 → 夜明け → 昼の色 → 静かな宇宙 → 拍手
const HOURS = [
  { top: '#10143a', low: '#4a2c54', sun: '#ffdcae', power: 2.0, fill: '#7c84c8', floor: '#4c3450', haze: '#241c44', near: 26, far: 70 },
  { top: '#6c8ccc', low: '#f4bc94', sun: '#ffd8ac', power: 2.7, fill: '#b0c0f0', floor: '#9c7c88', haze: '#d8b4ac', near: 28, far: 75 },
  { top: '#88a0d0', low: '#f4e0b8', sun: '#fff0cc', power: 2.6, fill: '#c0c8ec', floor: '#a89c90', haze: '#e4d4c0', near: 27, far: 72 },
  { top: '#2c74c8', low: '#f8d860', sun: '#fff4d8', power: 3.0, fill: '#c8d4ff', floor: '#b08c70', haze: '#e8d490', near: 30, far: 80 },
  { top: '#061040', low: '#163a9c', sun: '#dce4ff', power: 2.2, fill: '#8c9ce0', floor: '#4c4870', haze: '#0e2064', near: 30, far: 80 },
  { top: '#5c2c6c', low: '#f09c70', sun: '#ffe4bc', power: 2.8, fill: '#c8b4f0', floor: '#94687c', haze: '#a86c84', near: 30, far: 85 },
];
const hourOf = (p) => (p.z < -1 ? (p.x < -52 ? 5 : 4) : p.x < -11 ? 3 : p.z < 12 ? 2 : p.z < 30 ? 1 : 0);
const mood = (() => {
  const now = { top: new THREE.Color(), low: new THREE.Color(), sun: new THREE.Color(), fill: new THREE.Color(), floor: new THREE.Color(), haze: new THREE.Color(), power: 2, near: 26, far: 70 };
  const to = new THREE.Color(), look = new THREE.Vector3(), eye = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3();
  let last = null, done = null, from = null;
  return (t, world, env) => {
    ringHook.trail?.(world);
    const q = world.hib, flying = !!q?.air && world.t - q.t0 > 0.1;
    const h = HOURS[flying ? 4 : hourOf(world.ball)], jump = last === null || world.t < last || world.t - last > 0.5, k = jump ? 1 : Math.min(1, env.dt * (flying ? 3.5 : 1.2));
    last = world.t;
    for (const key of ['top', 'low', 'sun', 'fill', 'floor', 'haze']) now[key].lerp(to.set(h[key]), k);
    for (const key of ['power', 'near', 'far']) now[key] += (h[key] - now[key]) * k;
    env.sun.color.copy(now.sun); env.sun.intensity = now.power;
    env.fill.color.copy(now.fill); env.fill.groundColor.copy(now.floor); env.fill.intensity = 1.15;
    env.haze.color.copy(now.haze); env.haze.near = now.near; env.haze.far = now.far;
    if (ringHook.dome) { ringHook.dome.top.value.copy(now.top); ringHook.dome.low.value.copy(now.low); }
    const cam = env.camera, dome = ringHook.dome0, canvas = ringHook.canvas;
    if (dome) { dome.position.set(world.ball.x, world.ball.y, world.ball.z); dome.visible = !world.done; }
    if (!world.done) {
      if (from) { cam.up.copy(from.up); cam.far = from.far; done = null; from = null; cam.updateProjectionMatrix(); }
      if (canvas) canvas.visible = false;
      if (ringHook.web) ringHook.web.visible = false;
      ringHook.z = 0;
      return;
    }
    // 終わり: 真上へ上がり、通ってきた道の全体を 1 枚の絵にする
    if (done === null) { done = world.t; from = { up: cam.up.clone(), far: cam.far, pos: cam.position.clone() }; }
    const z = smooth((world.t - done - 0.3) / 4);
    if (!canvas?.parent) return;
    canvas.visible = z > 0.01; canvas.material.opacity = z; ringHook.z = z;
    if (ringHook.web) { ringHook.web.visible = canvas.visible; ringHook.web.material.opacity = z * 0.9; }
    // 原点は玉。道の真ん中を玉からの差で求める
    canvas.parent.updateWorldMatrix(true, false);
    const tall = cam.aspect < 1;
    mid.set(tall ? -28 : -30, 4, tall ? 2 : 14).applyMatrix4(canvas.parent.matrixWorld);
    // 縦長の画面では、道の長い向きを縦にする
    up.set(tall ? -0.8 : -0.6, 0, tall ? -0.6 : 0.8).transformDirection(canvas.parent.matrixWorld);
    const half = Math.tan(cam.fov * Math.PI / 360), high = tall ? Math.max(47 / half, 22 / (half * cam.aspect)) : Math.max(53 / (half * cam.aspect), 30 / half);
    eye.copy(mid).addScaledVector(up, -0.01); eye.y += high;
    cam.position.copy(from.pos).lerp(eye, z);
    look.set(0, 0, 0).lerp(mid, z);
    cam.up.copy(from.up).lerp(up, z).normalize(); cam.far = high * 2 + 120; cam.updateProjectionMatrix(); cam.lookAt(look);
    env.haze.near = now.near + z * high * 2; env.haze.far = now.far + z * high * 3;
  };
})();

// 枠の当たりはそのまま。上に太さの変わる筆の線を重ねる
const railColor = ([x, , z]) => {
  if (z > 33) return [BLUE, CREAM];
  if (z > 17) return [VER, CREAM];
  if (z > 1 && x > -13.5) return [BLUE, VER];
  if (z > -0.5 && x > -23) return [VER, BLUE];
  if (z > -0.5 && x > -34) return [BLUE, CREAM];
  if (z > -0.5) return [VER, VER];
  if (x > -52) return [CREAM, CREAM];
  return [BLUE, VER];
};
function rails(list) {
  const b = bin(), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), u = new THREE.Vector3(), M3 = new THREE.Matrix4();
  list.forEach((q) => {
    const [main, sub] = railColor(q.c), along = Math.abs(q.u[0]) > Math.abs(q.u[2]);
    const [ux, uy, uz] = q.u, [eu, ev, ew] = q.e;
    M3.makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w));
    const e = new THREE.Euler().setFromRotationMatrix(M3);
    b.add(Box(eu * 2, ev * 2, ew * 2), along ? INK : main, q.c, [e.x, e.y, e.z]);
    const n = Math.max(1, Math.round(eu * 2 / 1.1));
    const rad = (s) => 0.07 + 0.17 * Math.abs(Math.sin(s * 0.9 + q.c[0] * 0.7 + q.c[2] * 0.5));
    for (let i = 0; i < n; i++) {
      const s0 = -eu + 2 * eu * i / n, s1 = -eu + 2 * eu * (i + 1) / n, mid = (s0 + s1) / 2;
      o.position.set(q.c[0] + ux * mid + q.v[0] * ev, q.c[1] + uy * mid + q.v[1] * ev, q.c[2] + uz * mid + q.v[2] * ev);
      o.quaternion.setFromUnitVectors(up, u.set(ux, uy, uz));
      b.add(new THREE.CylinderGeometry(rad(s1), rad(s0), s1 - s0, 8), along ? main : sub, [o.position.x, o.position.y, o.position.z], new THREE.Euler().setFromQuaternion(o.quaternion).toArray().slice(0, 3));
    }
  });
  return b.mesh(solid());
}

function sky(g, W, Hh, r) {
  const back = g.createLinearGradient(0, 0, 0, Hh); back.addColorStop(0, '#14183a'); back.addColorStop(1, '#5a3a62'); g.fillStyle = back; g.fillRect(0, 0, W, Hh);
}

export default {
  ground: -9, dust: [0.06, 0.09, '#fff0c8'],
  floor: Object.fromEntries(['main', 'table', 'lawn', 'parlor', 'court', 'bed', 'station', 'petal', 'fair'].map((k) => [k, ['#ffffff', '#ffffff']])),
  rails,
  trim: null, skirt: 0.55, thick: 0.25,
  mat, side: sideMat, paint, mover, check, goal, sky, build, mood, react,
};
