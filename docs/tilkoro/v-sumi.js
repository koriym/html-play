// 墨と孔雀の夜会の絵。陰影を使わず、白と黒の面と線と点で描き、玉と金のしずくだけが色を持つ。
import * as THREE from 'three';
import { canvasTex, rng } from 'tilkoro/scene.js';

const INK = '#0b0908', PAPER = '#ffffff', GOLD = '#e0a11e';
const TAU = Math.PI * 2, PI = Math.PI;
const flatMat = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color, fog: false, side: THREE.DoubleSide }, o));
const mats = {};
const ink = () => (mats.ink ||= flatMat(INK));
const paper = () => (mats.paper ||= flatMat(PAPER));
const tone = (dark) => (dark ? ink() : paper());
const drawing = (size, draw) => canvasTex(size, draw);
const cut = (map) => new THREE.MeshBasicMaterial({ map, fog: false, side: THREE.DoubleSide, alphaTest: 0.5 });
const ease = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };

// ---- 筆と点 ----
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, rx, ry, fill) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); };
const stroke = (g, w, col, pts) => {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i + 5 < pts.length; i += 6) g.bezierCurveTo(...pts.slice(i, i + 6));
  g.stroke();
};
const curl = (g, x, y, r, turns, dir, w, col) => {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= 80; i++) { const a = dir * i / 80 * turns * TAU, q = r * (1 - i / 95); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.stroke();
};
const rose = (g, x, y, r, body, line) => {
  g.fillStyle = body; for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i * TAU / 5) * r * 0.55, y + Math.sin(i * TAU / 5) * r * 0.55, r * 0.55); dot(g, x, y, r * 0.8);
  // 花びらは内側ほど小さく、ずらして重ねた三日月の線
  g.strokeStyle = line; g.lineCap = 'round';
  const petals = (n, q, span, turn, w) => { g.lineWidth = r * w; for (let i = 0; i < n; i++) { const a = i * TAU / n + turn, cx = x + Math.cos(a) * q * r * 0.45, cy = y + Math.sin(a) * q * r * 0.45; g.beginPath(); g.arc(cx, cy, q * r * 0.6, a - span, a + span); g.stroke(); } };
  petals(5, 0.98, 0.95, 0.3, 0.075); petals(4, 0.66, 1.05, 1.0, 0.07); petals(3, 0.4, 1.2, 0.2, 0.065);
  curl(g, x, y, r * 0.16, 1.4, 1, r * 0.06, line);
};

const floorTex = {
  // 白い紙。点描がまばらに寄る
  main: () => drawing(512, (g) => {
    const r = rng(3); g.fillStyle = PAPER; g.fillRect(0, 0, 512, 512); g.fillStyle = INK;
    for (const [cx, cy] of [[90, 120], [380, 70], [260, 400]]) for (let i = 0; i < 70; i++) { const a = r() * TAU, d = r() * r() * 90; dot(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.2); }
  }),
  lawn: () => drawing(512, (g) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, 512, 512); g.fillStyle = INK;
    for (const [x, y] of [[64, 64], [320, 192], [192, 384], [448, 448]]) {
      for (let i = 0; i < 5; i++) { g.save(); g.translate(x, y); g.rotate(i * TAU / 5); oval(g, 0, -19, 9, 17, INK); g.restore(); }
      oval(g, x, y, 7, 7, PAPER);
      curl(g, x + 62, y + 40, 30, 1.6, 1, 5, INK); stroke(g, 5, INK, [x + 92, y + 40, x + 90, y + 8, x + 60, y - 4, x + 26, y + 2]);
    }
  }),
  // 黒い床に白い線の菱格子
  table: () => drawing(512, (g) => {
    g.fillStyle = INK; g.fillRect(0, 0, 512, 512); g.strokeStyle = PAPER; g.lineWidth = 9;
    for (let k = -512; k <= 1024; k += 256) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); g.beginPath(); g.moveTo(k, 512); g.lineTo(k + 512, 0); g.stroke(); }
    g.fillStyle = PAPER; for (let x = 0; x <= 512; x += 128) for (let y = 0; y <= 512; y += 128) if ((x + y) % 256 === 0) dot(g, x, y, 16);
  }),
};

// ---- 線 ----
const strip = (list, a, b, inner, outer, lift) => {
  // 縁 a-b から内側へ inner..outer の帯
  const [ax, ay, az] = a, [bx, by, bz] = b, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
  const p = [[ax + nx * inner, ay + lift, az + nz * inner], [bx + nx * inner, by + lift, bz + nz * inner], [bx + nx * outer, by + lift, bz + nz * outer], [ax + nx * outer, ay + lift, az + nz * outer]];
  list.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
};
const mesh = (list, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(list.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; };

// 床の縁。太い線と細い線と点の列
function edges(lv, group) {
  const lines = { true: [], false: [] }, dots = { true: [], false: [] };
  for (const w of lv.walls) {
    if (!w.open) continue;
    const dark = w.cell.mat !== 'table';
    // walls の a→b は床を時計回りに回るので、内側は左手
    strip(lines[dark], w.a, w.b, 0, 0.11, 0.008); strip(lines[dark], w.a, w.b, 0.19, 0.225, 0.008);
    for (const t of [0.17, 0.5, 0.83]) {
      const x = w.a[0] + (w.b[0] - w.a[0]) * t, z = w.a[2] + (w.b[2] - w.a[2]) * t, y = w.a[1] + (w.b[1] - w.a[1]) * t;
      const dx = w.b[0] - w.a[0], dz = w.b[2] - w.a[2], l = Math.hypot(dx, dz) || 1;
      dots[dark].push([x - dz / l * 0.34, y + 0.009, z + dx / l * 0.34]);
    }
  }
  const disc = new THREE.CircleGeometry(0.045, 8).rotateX(-PI / 2), m = new THREE.Matrix4();
  for (const dark of [true, false]) {
    group.add(mesh(lines[dark], tone(dark)));
    const d = new THREE.InstancedMesh(disc, tone(dark), dots[dark].length);
    dots[dark].forEach((p, i) => d.setMatrixAt(i, m.makeTranslation(...p))); d.frustumCulled = false; group.add(d);
  }
}

// 曲面。上の面に u, v の絵を貼り、両わきに線を引く
function ribbonMesh(s, mat, edgeMat, anim) {
  const { nu, nv } = s, W = nu + 1, N = W * (nv + 1);
  const P = new Float32Array(N * 3), uv = new Float32Array(N * 2), index = [];
  for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, n++) { P.set(s.pts[n], n * 3); uv.set([i / nu, j / nv], n * 2); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const n = j * W + i; index.push(n, n + 1, n + W + 1, n, n + W + 1, n + W); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setIndex(index); G.computeVertexNormals();
  // 法線は上向きに。下向きや法線なしは、遮蔽の計算で真っ黒になる
  if (G.attributes.normal.array.reduce((a, q, i) => (i % 3 === 1 ? a + q : a), 0) < 0) { for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; G.setIndex(index); G.computeVertexNormals(); }
  const E = new Float32Array(nu * 2 * 2 * 18), EG = new THREE.BufferGeometry(); EG.setAttribute('position', new THREE.BufferAttribute(E, 3)); EG.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(E.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const lay = () => {
    let o = 0;
    for (const [row, next] of [[0, 1], [nv, nv - 1]]) for (let i = 0; i < nu; i++) {
      const at = (k, f) => { const a = s.pts[row * W + k], b = s.pts[next * W + k], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, q = f / l; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + 0.015, a[2] + (b[2] - a[2]) * q]; };
      for (const [f0, f1] of [[0, 0.11], [0.2, 0.245]]) {
        const p = [at(i, f0), at(i + 1, f0), at(i + 1, f1), at(i, f1)];
        for (const k of [0, 1, 2, 0, 2, 3]) { E.set(p[k], o); o += 3; }
      }
    }
    EG.attributes.position.needsUpdate = true;
  };
  lay();
  const out = new THREE.Group(), top = new THREE.Mesh(G, mat), line = new THREE.Mesh(EG, edgeMat);
  top.frustumCulled = line.frustumCulled = false; out.add(top, line);
  if (s.V) anim.push(() => { for (let n = 0; n < N; n++) P[n * 3 + 1] = s.pts[n][1]; G.attributes.position.needsUpdate = true; lay(); });
  return out;
}

// ---- 扇の絵。横が角度、縦が要からの距離 ----
const fanTex = (fan, eyeDeg) => Object.assign(canvasTex(2048, (g, S) => {
  g.fillStyle = INK; g.fillRect(0, 0, S, S);
  const span = fan.a1 - fan.a0, rad = fan.r1 - fan.r0;
  const at = (deg, r) => [(deg - fan.a0) / span * S, (r - fan.r0) / rad * S];
  const ru = (d, r) => d / (r * span * PI / 180) * S, rv = (d) => d / rad * S;
  // 羽枝
  g.strokeStyle = PAPER; g.lineCap = 'round';
  for (let k = -3; k <= 4; k++) {
    const deg = eyeDeg + k * 22;
    for (let r = 3.3; r < 10.4; r += 0.55) for (const s of [-1, 1]) {
      const [x, y] = at(deg, r), [x1, y1] = at(deg + s * 10, r + 1.25), [cx, cy] = at(deg + s * 3, r + 0.75);
      g.lineWidth = 15; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    }
    g.lineWidth = 36; g.beginPath(); g.moveTo(...at(deg, 3)); g.lineTo(...at(deg, 10.2)); g.stroke();
  }
  // 羽の目
  const eye = (deg, r, d) => {
    const [x, y] = at(deg, r), ring = (k, col) => oval(g, x, y, ru(d * k, r), rv(d * k), col);
    ring(1.32, INK); ring(1.16, PAPER); ring(0.98, INK); ring(0.86, PAPER); ring(0.52, INK);
    oval(g, x, y - rv(d * 0.1), ru(d * 0.27, r), rv(d * 0.27), PAPER); oval(g, x, y - rv(d * 0.2), ru(d * 0.22, r), rv(d * 0.22), INK);
    g.fillStyle = INK; for (let i = 0; i < 18; i++) oval(g, x + Math.cos(i * TAU / 18) * ru(d * 0.69, r), y + Math.sin(i * TAU / 18) * rv(d * 0.69), ru(d * 0.06, r), rv(d * 0.06), INK);
  };
  for (let k = -3; k <= 4; k++) { eye(eyeDeg + k * 22, 7, 0.85); eye(eyeDeg + k * 22 + 11, 9, 0.55); eye(eyeDeg + k * 22 + 11, 4.7, 0.42); }
  // 道の縁は、黒い帯と太い白で外の羽から切り離す
  const band = (r0, r1, col) => { g.fillStyle = col; const y0 = at(0, r0)[1], y1 = at(0, r1)[1]; g.fillRect(0, y0, S, y1 - y0); };
  band(fan.r1 - 0.62, fan.r1, INK); band(fan.r1 - 0.34, fan.r1 - 0.02, PAPER); band(fan.r1 - 0.52, fan.r1 - 0.46, PAPER);
  band(fan.r0, fan.r0 + 0.42, INK); band(fan.r0 + 0.02, fan.r0 + 0.24, PAPER);
  g.fillStyle = INK; for (let d = fan.a0; d <= fan.a1; d += 3) { const [x, y] = at(d, fan.r1 - 0.18); oval(g, x, y, ru(0.09, fan.r1), rv(0.09), INK); }
}), { flipY: false });

const featherTex = () => drawing(512, (g) => {
  g.clearRect(0, 0, 512, 512); g.save(); g.scale(0.5, 1);
  const body = (grow, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(512, 512); g.bezierCurveTo(380, 390, 40 - grow, 300, 130 - grow, 130); g.bezierCurveTo(190, -40 - grow, 834, -40 - grow, 894 + grow, 130); g.bezierCurveTo(984 + grow, 300, 644, 390, 512, 512); g.fill(); };
  body(36, PAPER); body(0, INK);
  g.strokeStyle = PAPER; g.lineWidth = 7;
  for (let y = 170; y < 470; y += 24) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(512, y + 46); g.quadraticCurveTo(512 + s * 150, y + 30, 512 + s * Math.min(330, (500 - y) * 1.1 + 40), y - 60); g.stroke(); }
  g.fillStyle = PAPER; g.fillRect(500, 150, 24, 362);
  oval(g, 512, 150, 260, 118, PAPER); oval(g, 512, 152, 222, 100, INK); oval(g, 512, 158, 182, 82, PAPER); oval(g, 512, 166, 118, 58, INK); oval(g, 512, 150, 56, 26, PAPER); oval(g, 512, 140, 46, 22, INK);
  g.restore();
});

// 立ち絵。下端の中央が足もと
const standee = (tex, w, h) => { const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0); const m = new THREE.Mesh(geo, cut(tex)); m.rotation.y = PI / 4; return m; };
const lying = (tex, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cut(tex)); m.rotation.x = -PI / 2; return m; };

const peacockTex = () => drawing(512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const body = (o, col) => {
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = o * 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(210, 150); g.bezierCurveTo(170, 250, 300, 250, 340, 330); g.bezierCurveTo(390, 430, 320, 470, 256, 466); g.bezierCurveTo(170, 462, 150, 390, 190, 330); g.bezierCurveTo(230, 270, 150, 240, 176, 150); g.closePath(); g.fill(); if (o) g.stroke();
    g.beginPath(); g.ellipse(196, 132, 36, 29, -0.3, 0, TAU); g.fill(); if (o) g.stroke();
    g.beginPath(); g.moveTo(168, 122); g.lineTo(112, 150); g.lineTo(170, 148); g.closePath(); g.fill(); if (o) g.stroke();
  };
  body(12, INK); body(0, PAPER);
  g.fillStyle = INK; dot(g, 188, 128, 8);
  stroke(g, 5, INK, [200, 170, 176, 250, 290, 270, 310, 340, 330, 400, 290, 440, 250, 448]);
  for (let i = 0; i < 6; i++) curl(g, 230 + (i % 3) * 38 - (i > 2 ? 14 : 0), 370 + Math.floor(i / 3) * 40, 17, 1.4, -1, 5, INK);
  for (let i = -2; i <= 2; i++) { stroke(g, 6, PAPER, [200, 105, 200 + i * 6, 80, 200 + i * 22, 60, 200 + i * 34, 50]); g.fillStyle = PAPER; dot(g, 200 + i * 34, 46, 12); }
  stroke(g, 12, PAPER, [240, 460, 236, 480, 236, 495, 222, 505]); stroke(g, 12, PAPER, [284, 462, 290, 480, 290, 495, 304, 505]);
});

const dancerTex = (seed) => drawing(512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const r = rng(seed), gown = (o, col) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(256, 190 - o); g.bezierCurveTo(300 + o, 200, 270 + o, 270, 300 + o, 300); g.bezierCurveTo(330 + o, 400, 470 + o, 460, 430 + o, 505); g.lineTo(90 - o, 505); g.bezierCurveTo(160 - o, 430, 190 - o, 380, 214 - o, 300); g.bezierCurveTo(236 - o, 260, 200 - o, 200, 256, 190 - o); g.fill();
  };
  gown(12, PAPER); gown(0, INK);
  g.fillStyle = PAPER; for (let i = 0; i < 70; i++) { const t = r(), x = 256 + (r() - 0.5) * (50 + t * 250), y = 300 + t * 190; dot(g, x, y, 4); }
  for (const s of [-1, 1]) stroke(g, 6, PAPER, [256, 280, 256 + s * 20, 360, 256 + s * 40, 420, 256 + s * 120, 500]);
  // 高い髪と白い仮面
  oval(g, 256, 112, 84, 96, PAPER); oval(g, 256, 112, 72, 84, INK); curl(g, 298, 70, 30, 1.7, 1, 7, PAPER); curl(g, 214, 70, 30, 1.7, -1, 7, PAPER);
  oval(g, 256, 140, 44, 56, PAPER);
  g.fillStyle = INK; for (const s of [-1, 1]) { g.save(); g.translate(256 + s * 18, 134); g.rotate(-s * 0.25); oval(g, 0, 0, 15, 8, INK); g.restore(); }
  oval(g, 256, 172, 10, 5, INK);
});

// 大きな夜会の人物。右向きに描き、flip で左向き。黒い形に白い細線
const lady = ({ prop, hem, flip, seed }) => drawing(1024, (g) => {
  g.clearRect(0, 0, 1024, 1024); g.save();
  if (flip) { g.translate(1024, 0); g.scale(-1, 1); }
  const r = rng(seed);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const shape = (path, w = 9) => { g.beginPath(); path(); g.closePath(); g.fillStyle = INK; g.fill(); g.lineWidth = w; g.strokeStyle = PAPER; g.stroke(); };
  const bez = (...a) => g.bezierCurveTo(...a);
  // すそ。裾の形は人ごとに変える
  // train は長いすそを道の下まで引く
  const skirt = () => {
    g.moveTo(452, 494); bez(420, 640, 300, 760, 110, 930);
    if (hem === 'train') { for (let x = 110; x < 744; x += 106) g.quadraticCurveTo(x + 53, 1030, x + 106, 940); bez(900, 970, 1010, 860, 1018, 660); bez(940, 790, 760, 800, 552, 494); return; }
    if (hem === 'points') for (let x = 110; x < 960; x += 106) { g.lineTo(x + 53, 1012); g.lineTo(x + 106, 930); }
    else if (hem === 'fork') { bez(180, 1000, 300, 1010, 390, 960); bez(440, 920, 470, 870, 500, 830); bez(580, 960, 800, 1030, 1000, 960); }
    else if (hem === 'bell') { bez(160, 860, 250, 1000, 340, 960); bez(420, 1040, 560, 1040, 640, 965); bez(760, 1040, 920, 990, 960, 900); }
    else for (let x = 110; x < 960; x += 106) g.quadraticCurveTo(x + 53, 1035, x + 106, 935 + (x > 800 ? -20 : 0));
    bez(830, 880, 660, 760, 552, 494);
  };
  shape(skirt);
  g.save(); g.beginPath(); skirt(); g.clip();
  for (const [a, b, c, d] of [[466, 500, 210, 950], [486, 500, 380, 990], [512, 500, 620, 990], [534, 500, hem === 'train' ? 990 : 850, hem === 'train' ? 780 : 955]]) stroke(g, 5, PAPER, [a, b, a, b + 180, c, d - 200, c, d]);
  // 道と同じ模様。渦、目玉、ばら
  const motif = [[470, 650, 0], [392, 742, 1], [556, 748, 2], [300, 840, 2], [468, 862, 0], [636, 850, 1], [200, 920, 0], [372, 942, 1], [556, 944, 2], [736, 920, 0], [868, 940, 1]];
  for (const [x, y, k] of motif) {
    if (k === 0) curl(g, x, y, 40, 1.8, r() < 0.5 ? 1 : -1, 8, PAPER);
    else if (k === 1) { oval(g, x, y, 36, 46, PAPER); oval(g, x, y, 27, 36, INK); oval(g, x, y + 6, 18, 23, PAPER); oval(g, x, y + 10, 9, 12, INK); }
    else rose(g, x, y, 44, PAPER, INK);
  }
  g.fillStyle = PAPER; for (let i = 0; i < 70; i++) dot(g, 130 + r() * 800, 620 + r() * 380, 3.5);
  g.restore();
  // 胴とふくらんだ袖
  shape(() => { g.moveTo(462, 356); bez(500, 376, 540, 372, 566, 356); bez(584, 420, 548, 450, 552, 498); g.lineTo(452, 498); bez(458, 450, 430, 420, 462, 356); });
  for (let i = 0; i < 4; i++) stroke(g, 5, PAPER, [478 + i * 16, 396, 484 + i * 14, 430, 486 + i * 13, 460, 478 + i * 18, 494]);
  shape(() => g.ellipse(440, 402, 70, 60, -0.4, 0, TAU));
  for (let i = -2; i <= 2; i++) stroke(g, 5, PAPER, [496, 380, 460, 382 + i * 26, 420, 390 + i * 28, 384, 410 + i * 22]);
  // 首と横顔
  stroke(g, 8, PAPER, [494, 300, 500, 330, 496, 350, 484, 368]); stroke(g, 8, PAPER, [532, 310, 526, 332, 530, 350, 546, 366]);
  // 高く結った大きな髪と飾り
  for (let i = 0; i < 5; i++) {
    const a = -2.75 + i * 0.36, x = 470 + Math.cos(a) * 252, y = 232 + Math.sin(a) * 190;
    stroke(g, 6, PAPER, [460, 190, 440, 120, x + 40, y + 30, x, y]);
    oval(g, x, y, 30, 40, PAPER); oval(g, x, y, 22, 31, INK); oval(g, x, y + 5, 13, 18, PAPER); oval(g, x, y + 8, 6, 9, INK);
  }
  shape(() => { g.moveTo(540, 196); bez(560, 90, 420, 70, 370, 130); bez(290, 160, 300, 300, 400, 320); bez(450, 340, 500, 300, 506, 260); bez(500, 230, 520, 210, 540, 196); });
  curl(g, 396, 222, 66, 2.1, 1, 8, PAPER); curl(g, 468, 140, 40, 1.8, -1, 7, PAPER); curl(g, 432, 286, 26, 1.5, -1, 6, PAPER);
  g.fillStyle = PAPER; for (let i = 0; i < 9; i++) dot(g, 372 + i * 20, 160 - Math.sin(i / 8 * PI) * 38, 7);
  g.beginPath(); g.moveTo(516, 200); bez(552, 196, 566, 220, 564, 244); g.lineTo(580, 264); g.lineTo(564, 270); bez(566, 296, 548, 314, 522, 310); bez(496, 300, 492, 230, 516, 200); g.fill();
  stroke(g, 6, INK, [532, 240, 540, 250, 550, 250, 558, 240]); stroke(g, 7, INK, [546, 286, 550, 290, 556, 290, 560, 286]);
  // 腕と持ち物
  const hand = [678, 436];
  stroke(g, 36, PAPER, [478, 420, 540, 500, 610, 480, ...hand]); stroke(g, 22, INK, [478, 420, 540, 500, 610, 480, ...hand]);
  const [hx, hy] = hand;
  if (prop === 'fan') {
    const R = 250, a0 = -2.0, a1 = 0.35;
    shape(() => { g.moveTo(hx, hy); for (let i = 0; i <= 9; i++) { const a = a0 + (a1 - a0) * i / 9, m = a - (a1 - a0) / 18; if (i) g.quadraticCurveTo(hx + Math.cos(m) * (R + 34), hy + Math.sin(m) * (R + 34), hx + Math.cos(a) * R, hy + Math.sin(a) * R); else g.lineTo(hx + Math.cos(a) * R, hy + Math.sin(a) * R); } });
    for (let i = 0; i <= 9; i++) { const a = a0 + (a1 - a0) * i / 9; stroke(g, 5, PAPER, [hx, hy, hx, hy, hx, hy, hx + Math.cos(a) * R, hy + Math.sin(a) * R]); if (i < 9) { const m = a + (a1 - a0) / 18; g.fillStyle = PAPER; dot(g, hx + Math.cos(m) * R * 0.86, hy + Math.sin(m) * R * 0.86, 13); } }
    for (const [x, y] of [[930, 250], [966, 350], [936, 460]]) { stroke(g, 7, PAPER, [x - 60, y + 20, x - 30, y + 30, x, y + 20, x + 20, y]); curl(g, x + 16, y - 6, 20, 1.3, -1, 7, PAPER); }
    g.strokeStyle = PAPER; g.lineWidth = 6; for (const q of [0.55, 0.72]) { g.beginPath(); g.arc(hx, hy, R * q, a0, a1); g.stroke(); }
  } else if (prop === 'mask') {
    stroke(g, 9, PAPER, [hx - 10, hy + 40, hx + 20, hy - 20, hx + 40, hy - 80, hx + 76, hy - 132]);
    const mx = hx + 96, my = hy - 170;
    g.fillStyle = PAPER; g.beginPath(); g.moveTo(mx - 130, my - 30); bez(mx - 70, my - 80, mx - 20, my - 20, mx, my - 20); bez(mx + 20, my - 20, mx + 70, my - 80, mx + 130, my - 30); bez(mx + 120, my + 70, mx + 30, my + 80, mx, my + 30); bez(mx - 30, my + 80, mx - 120, my + 70, mx - 130, my - 30); g.fill();
    for (const s of [-1, 1]) oval(g, mx + s * 58, my + 8, 34, 17, INK);
  } else if (prop === 'plume') {
    stroke(g, 8, PAPER, [hx, hy + 20, hx + 60, hy - 120, hx + 60, hy - 260, hx + 190, hy - 370]);
    for (let i = 1; i < 9; i++) { const t = i / 9, x = hx + 150 * t * t + 20 * t, y = hy - 370 * t; for (const s of [-1, 1]) stroke(g, 5, PAPER, [x, y, x + s * 50, y - 10, x + s * 84, y - 40, x + s * 90 * (1.1 - t), y - 80]); }
    curl(g, hx + 190, hy - 372, 34, 1.8, 1, 7, PAPER);
  } else {
    stroke(g, 26, PAPER, [hx, hy + 40, hx + 8, hy - 30, hx + 16, hy - 90, hx + 24, hy - 160]);
    g.fillStyle = PAPER; g.beginPath(); g.moveTo(hx + 28, hy - 270); bez(hx + 34, hy - 230, hx + 66, hy - 210, hx + 56, hy - 186); bez(hx + 44, hy - 162, hx + 4, hy - 162, hx, hy - 190); bez(hx - 2, hy - 214, hx + 28, hy - 236, hx + 28, hy - 270); g.fill();
    g.strokeStyle = PAPER; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(hx + 28 + Math.cos(a) * 74, hy - 210 + Math.sin(a) * 74); g.lineTo(hx + 28 + Math.cos(a) * (96 + (i % 2) * 24), hy - 210 + Math.sin(a) * (96 + (i % 2) * 24)); g.stroke(); }
  }
  g.fillStyle = PAPER; oval(g, hx, hy, 20, 16, PAPER);
  g.restore();
});

// 床に寝かせ、奥行きの縮みの分だけ引き伸ばして、画面では立ち姿に見せる
const figure = (o, size, x, y, z) => { const m = lying(lady(o), size, size / 0.57); m.position.set(x, y, z); m.rotation.z = PI / 4; return m; };

// 玉が ball にあるときの一覧の 1 枚(498x304)の点を、高さ y の面の上の位置にする
const onScreen = ([bx, by, bz], px, py, y) => {
  const u = (px - 249) / 22.6, v = ((y - by) * 0.82 - (130 - py) / 22.6) / 0.57;
  return [bx + (v + u) * Math.SQRT1_2, bz + (v - u) * Math.SQRT1_2];
};

const hedgeTex = () => drawing(512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const r = rng(11);
  // 黒い茂みの塊。上の輪郭を葉で波打たせる
  g.fillStyle = INK; g.fillRect(0, 300, 512, 212);
  for (let x = 0; x <= 512; x += 46) dot(g, x, 300 - 60 * Math.abs(Math.sin(x * 0.021)) + r() * 20, 46 + r() * 16);
  for (let i = 0; i < 30; i++) { const x = i * 18 + r() * 12, y = 250 - 60 * Math.abs(Math.sin(x * 0.021)) + r() * 30; g.save(); g.translate(x, y); g.rotate(r() * 2 - 1); oval(g, 0, -10, 9, 26, INK); g.restore(); }
  for (const [x, y, q] of [[78, 250, 62], [236, 318, 74], [396, 232, 56], [462, 390, 48], [120, 424, 46], [330, 436, 40]]) rose(g, x, y, q, INK, PAPER);
  for (let i = 0; i < 16; i++) { const x = r() * 512, y = 300 + r() * 170; stroke(g, 4, PAPER, [x, y, x + 10, y - 18, x + 30, y - 18, x + 38, y - 4]); stroke(g, 4, PAPER, [x, y, x + 14, y + 8, x + 30, y + 6, x + 38, y - 4]); }
  for (let i = 0; i < 5; i++) curl(g, 50 + i * 104, 110 + r() * 60, 34, 1.8, i % 2 ? 1 : -1, 8, INK);
});
const roseTex = (body, line) => drawing(256, (g) => { g.clearRect(0, 0, 256, 256); rose(g, 128, 128, 112, body, line); });
const catTex = () => drawing(256, (g) => {
  g.clearRect(0, 0, 256, 256);
  oval(g, 128, 190, 56, 62, INK); oval(g, 128, 108, 46, 42, INK);
  g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 44, 100); g.lineTo(128 + s * 42, 40); g.lineTo(128 + s * 8, 72); g.fill(); }
  for (const s of [-1, 1]) { oval(g, 128 + s * 17, 104, 11, 14, PAPER); oval(g, 128 + s * 17, 106, 4, 12, INK); }
  stroke(g, 14, INK, [176, 236, 250, 240, 240, 150, 214, 150]);
});
const rabbitTex = () => drawing(256, (g) => {
  g.clearRect(0, 0, 256, 256);
  oval(g, 136, 170, 62, 50, INK); oval(g, 86, 128, 36, 32, INK); g.save(); g.translate(92, 62); g.rotate(-0.25); oval(g, 0, 0, 13, 52, INK); g.restore(); g.save(); g.translate(124, 64); g.rotate(0.3); oval(g, 0, 0, 13, 50, INK); g.restore();
  oval(g, 196, 158, 20, 20, INK); oval(g, 76, 122, 6, 6, PAPER);
});
const moonTex = () => drawing(1024, (g) => {
  g.clearRect(0, 0, 1024, 1024); g.fillStyle = INK; dot(g, 512, 512, 500); g.fillStyle = PAPER; dot(g, 512, 512, 300);
  for (let k = 0; k < 4; k++) { const R = 345 + k * 45; g.fillStyle = PAPER; for (let a = 0; a < TAU; a += (26 + k * 6) / R) dot(g, 512 + Math.cos(a) * R, 512 + Math.sin(a) * R, 9 - k * 1.7); }
  for (let y = 560; y < 800; y += 40) { g.fillStyle = INK; g.fillRect(200, y, 624, 6 + (y - 560) / 24); }
});
const lilyTex = () => drawing(512, (g) => {
  g.clearRect(0, 0, 512, 512); g.fillStyle = PAPER; dot(g, 256, 256, 254); g.fillStyle = INK; dot(g, 256, 256, 232);
  for (let i = 0; i < 11; i++) { const a = i * TAU / 11; stroke(g, 8, PAPER, [256, 256, 256 + Math.cos(a) * 80, 256 + Math.sin(a) * 80, 256 + Math.cos(a + 0.2) * 150, 256 + Math.sin(a + 0.2) * 150, 256 + Math.cos(a) * 218, 256 + Math.sin(a) * 218]); }
  g.fillStyle = PAPER; dot(g, 256, 256, 26);
});
const ringTex = (col) => drawing(512, (g) => {
  g.clearRect(0, 0, 512, 512); g.strokeStyle = col; g.lineWidth = 30; g.beginPath(); g.arc(256, 256, 232, 0, TAU); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 190, 0, TAU); g.stroke(); g.fillStyle = col; for (let i = 0; i < 24; i++) dot(g, 256 + Math.cos(i * TAU / 24) * 158, 256 + Math.sin(i * TAU / 24) * 158, 9);
});

// 地に広がる墨。輪郭を揺らし、縁の外に点を打つ
function blot(group, pts, y, mat) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.6);
  const line = curve.getSpacedPoints(160), mid = line.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(line.length);
  // 縁はレースのような丸い波形
  const scallop = line.map((p, i) => { const q = p.clone().sub(mid), k = 1 + 0.55 * Math.abs(Math.sin(i / 8 * PI)) / q.length(); return new THREE.Vector2(mid.x + q.x * k, -mid.z - q.z * k); }), shape = new THREE.Shape(scallop);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-PI / 2), mat); m.position.y = y; group.add(m);
  const d = new THREE.InstancedMesh(new THREE.CircleGeometry(0.17, 10).rotateX(-PI / 2), mat, 160), M = new THREE.Matrix4(), c = mid;
  line.slice(0, 160).forEach((p, i) => { const q = p.clone().sub(c), k = 1 + (0.95 + 0.55 * Math.abs(Math.sin(i / 8 * PI))) / q.length(); d.setMatrixAt(i, M.makeTranslation(c.x + q.x * k, y, c.z + q.z * k)); });
  d.frustumCulled = false; group.add(d);
}
const tube = (pts, r, mat, seg = 200) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 5, false), mat);

// ---- 後処理。二色に分け、広間で裏返し、終わりに額を掛ける ----
const U = {
  ballUv: { value: new THREE.Vector2(0.5, 0.5) }, ballR: { value: 0.03 }, aspect: { value: 1 },
  split: { value: new THREE.Vector3(0, 0, -1) }, frame: { value: 0 },
};
const post = {
  uniforms: U,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 px; uniform vec2 ballUv; uniform float ballR, aspect, frame; uniform vec3 split;
    varying vec2 v;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, v).rgb;
      vec3 inkC = vec3(0.045, 0.036, 0.032), paperC = vec3(0.965, 0.945, 0.895);
      float lum = dot(c, vec3(0.3, 0.6, 0.1));
      vec3 col = mix(inkC, paperC, smoothstep(0.34, 0.5, lum));
      // 暖色の濃い所は金のまま残す
      float gold = smoothstep(0.2, 0.36, c.r - c.b) * step(c.b, c.g);
      float side = dot(split, vec3(v, 1.0));
      float inv = smoothstep(-0.0015, 0.0015, side);
      col = mix(col, inkC + paperC - col, inv);
      col = mix(col, inkC, (1.0 - smoothstep(0.0022, 0.0045, abs(side))) * step(-0.4, split.z));
      col = mix(col, vec3(0.86, 0.63, 0.17), gold);
      col += (hash(floor(v / px)) - 0.5) * 0.045 * step(0.5, col.r);
      // 玉だけがやわらかく光る
      vec2 d = (v - ballUv) * vec2(aspect, 1.0); float q = length(d) / ballR;
      vec3 pearl = mix(vec3(1.0, 0.97, 0.88), vec3(0.96, 0.7, 0.36), smoothstep(0.15, 1.0, length(d / ballR - vec2(-0.25, 0.3))));
      float glow = exp(-max(q - 1.0, 0.0) * 2.6) * step(1.0, q);
      col = mix(col, vec3(1.0, 0.8, 0.45), glow * 0.75 * (1.0 - step(0.6, col.g)));
      col = mix(col, inkC, (1.0 - smoothstep(0.08, 0.2, abs(q - 1.12))) * step(0.6, col.g));
      col = mix(col, pearl, (1.0 - smoothstep(0.9, 1.02, q)) * smoothstep(0.3, 0.5, lum));
      if (frame > 0.0) {
        vec2 s = v / px, size = 1.0 / px; float m = min(size.x, size.y);
        float e = min(min(s.x, size.x - s.x), min(s.y, size.y - s.y)) / m;
        float w = 0.07 * frame;
        if (e < w) {
          float t = e / w;
          col = (abs(t - 0.93) < 0.07 || abs(t - 0.66) < 0.025 || t < 0.1) ? inkC : paperC;
          vec2 g = fract(s / (m * 0.024)) - 0.5;
          if (abs(t - 0.38) < 0.16 && length(g) < 0.24) col = inkC;
        }
      }
      gl_FragColor = vec4(col, 1.0);
    }`,
};

let S;
const V3 = new THREE.Vector3(), V3b = new THREE.Vector3();
const toUv = (device, camera, x, y, z) => { device.localToWorld(V3.set(x, y, z)).project(camera); return [V3.x * 0.5 + 0.5, V3.y * 0.5 + 0.5]; };

export default {
  ground: 0,
  dust: [0.12, 0.22, '#ffffff'],
  floor: { main: ['#ffffff', '#ffffff'], lawn: ['#ffffff', '#ffffff'], table: ['#ffffff', '#ffffff'], cloth: ['#ffffff', '#ffffff'] },
  trim: null,
  skirt: 0.3,
  post,
  mat(name) { return flatMat('#ffffff', { map: (floorTex[name] || floorTex.main)(), vertexColors: true }); },
  side() { return ink(); },
  sky(g, W, H) { g.fillStyle = PAPER; g.fillRect(0, 0, W, H); },
  sheet(s, kit) {
    if (s.skin === 'fan') {
      const fan = kit.world.stage.fan, eye = kit.world.stage.eye;
      const deg = Math.atan2(eye.z - fan.z, eye.x - fan.x) * 180 / PI;
      return ribbonMesh(s, flatMat('#ffffff', { map: fanTex(fan, deg) }), paper(), kit.anim);
    }
    if (s.skin === 'train') {
      const map = drawing(512, (g) => {
        g.fillStyle = INK; g.fillRect(0, 0, 512, 512); g.fillStyle = PAPER;
        for (let x = 0; x < 512; x += 64) for (const [y, r] of [[96, 9], [416, 9], [128, 4], [384, 4]]) dot(g, x + (y % 64 ? 0 : 32), y, r);
        for (let x = 32; x < 512; x += 128) { curl(g, x, 196, 34, 1.6, 1, 8, PAPER); curl(g, x + 64, 316, 34, 1.6, -1, 8, PAPER); }
      });
      map.repeat.set(3, 1);
      return ribbonMesh(s, flatMat('#ffffff', { map }), paper(), kit.anim);
    }
    const map = drawing(512, (g) => { g.fillStyle = PAPER; g.fillRect(0, 0, 512, 512); g.fillStyle = INK; g.fillRect(0, 246, 512, 20); });
    return ribbonMesh(s, flatMat('#ffffff', { map }), ink(), kit.anim);
  },
  rails(rails, kit) {
    const out = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), sets = { true: [], false: [] }, M = new THREE.Matrix4();
    for (const r of rails) {
      const u = new THREE.Vector3(...r.u), v = new THREE.Vector3(...r.v), w = new THREE.Vector3(...r.w), c = new THREE.Vector3(...r.c);
      const cell = kit.lv.cells.get(Math.floor(c.x - 0.01) + ',' + Math.floor(c.z - 0.01)) || kit.lv.cells.get(Math.floor(c.x + 0.01) + ',' + Math.floor(c.z + 0.01));
      const dark = !!cell && cell.mat !== 'table';
      const put = (along, up, sx, sy, sz) => { const p = c.clone().addScaledVector(u, along).addScaledVector(v, up); M.makeBasis(u.clone().multiplyScalar(sx), v.clone().multiplyScalar(sy), w.clone().multiplyScalar(sz)).setPosition(p); sets[dark].push(M.clone()); };
      put(0, r.e[1], r.e[0] * 2, 0.055, 0.055);
      const n = Math.max(1, Math.round(r.e[0] * 1.3));
      for (let i = 0; i <= n; i++) put(-r.e[0] + 0.06 + (r.e[0] * 2 - 0.12) * i / n, 0, 0.045, r.e[1] * 2, 0.045);
    }
    for (const dark of [true, false]) { const m = new THREE.InstancedMesh(box, tone(dark), sets[dark].length); sets[dark].forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; out.add(m); }
    return out;
  },
  mover(m, kit) {
    const o = new THREE.Group(), anim = kit.anim;
    if (m.type === 'bump' && m.skin === 'bud') {
      const black = roseTex(INK, PAPER), white = roseTex(PAPER, INK);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), ink()); stem.position.y = 0.25;
      const head = standee(black, 1.05, 1.05); head.position.y = 0.3;
      const top = lying(black, m.r * 2.2, m.r * 2.2); top.position.y = 0.02;
      o.add(stem, head, top);
      anim.push((t, w) => { o.position.set(m.px, m.py, m.pz); const hit = m.hit > 0, k = hit ? Math.sin((w.t - m.hit) * 24) * Math.exp(-(w.t - m.hit) * 6) * 0.3 : 0; head.material.map = hit ? white : black; o.scale.set(1 + k, 1 - k, 1 + k); });
      return o;
    }
    if (m.skin === 'dancer') {
      const d = standee(dancerTex(5), 2.2, 3.6); o.add(d);
      const base = lying(ringTex(PAPER), m.r * 2.6, m.r * 2.6); base.position.y = 0.02; o.add(base);
      anim.push((t) => { o.position.set(m.px, m.py, m.pz); d.rotation.z = Math.sin(t * 2.6) * 0.07; });
      return o;
    }
    if (m.skin === 'candle') {
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, m.tall, 20), paper()); wax.position.y = m.tall / 2; o.add(wax);
      for (const y of [0.04, m.tall * 0.72]) { const band = new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.035, 6, 24), ink()); band.rotation.x = PI / 2; band.position.y = y; o.add(band); }
      const flame = standee(drawing(128, (g) => { g.clearRect(0, 0, 128, 128); oval(g, 64, 78, 34, 46, INK); g.fillStyle = INK; g.beginPath(); g.moveTo(32, 64); g.quadraticCurveTo(64, 30, 70, 2); g.quadraticCurveTo(78, 36, 96, 64); g.fill(); oval(g, 64, 80, 22, 34, PAPER); oval(g, 64, 94, 8, 14, INK); }), 0.75, 0.75);
      flame.position.y = m.tall; o.add(flame);
      o.position.set(m.x, m.y, m.z); anim.push((t) => { flame.scale.set(1, 1 + Math.sin(t * 9 + m.x) * 0.1, 1); });
      return o;
    }
    if (m.type === 'striker') {
      const eye = lying(drawing(512, (g) => { g.clearRect(0, 0, 512, 512); oval(g, 256, 256, 250, 250, PAPER); oval(g, 256, 256, 214, 214, INK); oval(g, 256, 256, 176, 176, PAPER); for (let i = 0; i < 16; i++) oval(g, 256 + Math.cos(i * TAU / 16) * 142, 256 + Math.sin(i * TAU / 16) * 142, 13, 13, INK); oval(g, 256, 256, 108, 108, INK); oval(g, 256, 236, 56, 56, PAPER); oval(g, 256, 218, 46, 46, INK); }), m.r * 2, m.r * 2);
      eye.position.y = 0.03;
      const halo = lying(ringTex(PAPER), m.r * 2.7, m.r * 2.7); halo.position.y = 0.025;
      o.add(eye, halo); o.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 1 ? Math.sin(Math.min(1, a * 3) * PI) : 0; eye.rotation.x = -PI / 2 - k * 0.7; eye.position.y = 0.03 + k * 0.6; halo.scale.setScalar(1 + Math.sin(t * 4) * 0.06); });
      return o;
    }
    if (m.skin === 'moonship') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(m.hw * 2, 0.1, m.hd * 2), paper()); deck.position.y = -0.06; o.add(deck);
      const moon = drawing(512, (g) => { g.clearRect(0, 0, 512, 512); g.fillStyle = PAPER; dot(g, 256, 256, 250); g.globalCompositeOperation = 'destination-out'; dot(g, 256, 150, 225); g.globalCompositeOperation = 'source-over'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(256, 250, 215, 0.35, PI - 0.35); g.stroke(); });
      for (const [dx, dz, ry] of [[-1, 0, PI / 2], [1, 0, PI / 2]]) { const hull = standee(moon, 3, 3); hull.rotation.y = ry; hull.position.set(dx * (m.hw + 0.03), -1.9, dz); o.add(hull); }
      for (const sx of [-1, 1]) { const rim = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, m.hd * 2), paper()); rim.position.set(sx * (m.hw - 0.05), m.wall, 0); o.add(rim); }
      anim.push(() => o.position.set(m.px, m.py, m.pz));
      return o;
    }
    if (m.skin === 'lily') {
      const d = lying(lilyTex(), m.r * 2, m.r * 2); d.position.y = 0.006; o.add(d);
      o.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; });
      return o;
    }
    return null;
  },
  float() { return null; },
  goal(G) {
    const o = new THREE.Group(), r = lying(ringTex(INK), 2.4, 2.4); o.add(r); o.position.set(G.x + G.w / 2, G.h + 0.015, G.z + G.d / 2);
    return o;
  },
  check(c, i, kit) {
    const dark = kit.lv.cells.get(c.x + ',' + c.z)?.mat !== 'table';
    const col = dark ? INK : PAPER, o = new THREE.Group();
    const bud = drawing(256, (g) => { g.clearRect(0, 0, 256, 256); curl(g, 128, 128, 100, 2.2, 1, 22, col); g.fillStyle = col; dot(g, 128, 128, 16); });
    for (const [a, b] of [[0, 0], [1, 1], [1, 0], [0, 1]]) { const m = lying(bud, 0.6, 0.6); m.position.set(c.x + 0.6 + a * (c.w - 1.2), c.h + 0.014, c.z + 0.6 + b * (c.d - 1.2)); o.add(m); kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.rotation.z = on ? t * 0.8 : 0; m.scale.setScalar(on ? 1.35 : 1); }); }
    return o;
  },
  build(kit) {
    const { group, lv, world, anim } = kit, stage = world.stage, fan = stage.fan;
    S = { win: -1, k: 60, t: 0 };
    edges(lv, group);

    // 地の墨。白の割合は場所で変わる
    blot(group, [[20, 6], [28, -1], [40, -1], [46, 8], [45, 20], [36, 25], [26, 23], [20, 17]], 7.4, ink());
    blot(group, [[36, 2], [52, 0], [62, 12], [58, 27], [46, 28], [38, 20]], 4.2, ink());
    blot(group, [[38, 24], [54, 17], [70, 23], [80, 27], [84, 40], [76, 47], [64, 46], [50, 40], [40, 34]], 1.9, ink());

    // 1 紙の上の一本の線とペン先
    const start = [[-7, 12.02, 9], [-4, 12.02, 4], [-1.5, 12.02, 5.5], [-1, 12.02, 1], [1.5, 12.02, 2], [3, 12.02, 2], [4, 12.02, 2], [7, 11.43, 2], [10, 11.23, 2], [13.2, 11.03, 2], [15, 11.03, 3], [15, 11.03, 6]];
    const line = tube(start.slice(0, 4).concat(start.slice(4, 6)), 0.06, ink(), 120); group.add(line);
    const flourish = [[13.2, 11.03, 2], [12, 11.03, -1], [9, 11, -2.5], [6, 11, -1.5], [7, 11, -4], [12, 11, -5], [17, 11, -3], [19, 11, 1], [18, 11, 4], [19.5, 11, 7], [18, 11, 9]];
    group.add(tube(flourish, 0.07, ink(), 240));
    const nib = standee(drawing(256, (g) => {
      g.clearRect(0, 0, 256, 256); g.fillStyle = INK; g.beginPath(); g.moveTo(8, 250); g.lineTo(56, 130); g.lineTo(226, 6); g.lineTo(250, 30); g.lineTo(126, 200); g.closePath(); g.fill();
      stroke(g, 8, PAPER, [20, 238, 60, 196, 86, 170, 118, 138]); g.fillStyle = PAPER; dot(g, 122, 134, 13);
    }), 2, 2);
    nib.geometry.translate(1, 0, 0); group.add(nib);
    anim.push((t, w) => { const d = ease((w.ink || 0)); nib.position.set(6.4 + 7 * d, 11.45 - 0.45 * d + (d < 1 ? Math.abs(Math.sin(t * 14)) * 0.12 : 0.7 + Math.sin(t * 2) * 0.15), 2); nib.visible = w.t < 12; });
    // 隠し: しみが猫になる
    const stain = lying(drawing(256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = INK; dot(g, 128, 128, 76); for (let i = 0; i < 13; i++) { const a = i * 2.4; dot(g, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 8 + (i % 4) * 6); } }), 1.3, 1.3);
    stain.position.set(0.8, 12.02, 3.1); group.add(stain);
    const cat = standee(catTex(), 1.4, 1.4); cat.position.set(0.3, 12, 3.3); cat.scale.setScalar(0.001); group.add(cat);

    // 2 黒ばらの垣根。奥の側だけに立てて道を隠さない
    const hedge = hedgeTex();
    const wall = (x, y, z, ry, w = 4) => { const m = standee(hedge, w, 2.6); m.rotation.y = ry; m.position.set(x, y - 0.35, z); group.add(m); };
    for (let z = 6; z < 17; z += 4) wall(12.5, 11, z, PI / 2);
    for (const x of [19, 23]) wall(x, 11, 12.4, 0);
    const roseFlat = [roseTex(INK, PAPER), roseTex(PAPER, INK)], rr = rng(7);
    for (const [x, z, s] of [[19.5, 4, 3], [21, 8.5, 2], [10, 7, 2.6], [11, 12, 1.6], [11.5, 18, 2.4], [17, 19.5, 2], [22, 20, 3], [9, -3, 1.8], [20, -1, 1.5]]) {
      const m = lying(roseFlat[0], s, s); m.position.set(x, 10.2 + rr() * 0.1, z); group.add(m);
      anim.push((t) => { m.rotation.z = t * 0.12 * (x % 2 ? 1 : -1); });
    }

    // 3 孔雀。扇の外にも羽が開く
    const bird = standee(peacockTex(), 6.4, 6.4); bird.position.set(fan.x, fan.y - 0.1, fan.z); group.add(bird);
    const feather = featherTex(), plumes = [];
    const tiers = [[15, 16.5, 2.9, 8.45], [14, 13.6, 2.5, 8.6]];
    tiers.forEach(([n, len, wide, y], k) => {
      for (let i = 0; i < n; i++) {
        const geo = new THREE.PlaneGeometry(wide, len); geo.translate(0, len / 2, 0); geo.rotateX(-PI / 2);
        const m = new THREE.Mesh(geo, cut(feather)); m.position.set(fan.x, y + i * 0.004, fan.z); group.add(m);
        plumes.push({ m, deg: -62 + (i + k * 0.5) * 264 / (n - 1 + k * 0.5) });
      }
    });
    let open = 0;
    // 板の先は -z なので、角度 deg へ向けるには y まわりに -(deg+90°)
    const spread = () => { for (const p of plumes) { const deg = 55 + (p.deg - 55) * (0.06 + 0.94 * open); p.m.rotation.y = -(deg + 90) * PI / 180; p.m.scale.setScalar(0.55 + 0.45 * open); } };
    spread();

    // 4 仮面の広間。踊り手と大きな仮面
    const guests = [];
    for (const [px, py, y, size, o] of [
      [80, 160, 7.5, 7.6, { prop: 'fan', hem: 'scallop', seed: 2 }],
      [432, 250, 5.4, 6.2, { prop: 'mask', hem: 'points', flip: true, seed: 9 }],
      [458, 84, 5.4, 6.2, { prop: 'plume', hem: 'bell', flip: true, seed: 6 }],
    ]) {
      const [x, z] = onScreen([46.4, 6.3, 15.9], px, py, y), m = figure(o, size, x, y, z); group.add(m); guests.push({ m, seed: o.seed });
    }
    anim.push((t) => { for (const g of guests) g.m.rotation.z = PI / 4 + Math.sin(t * 1.6 + g.seed) * 0.04; });
    const maskTex = (wink) => drawing(512, (g) => {
      g.clearRect(0, 0, 512, 512); g.fillStyle = PAPER; g.beginPath(); g.moveTo(20, 180); g.bezierCurveTo(90, 90, 200, 190, 256, 200); g.bezierCurveTo(312, 190, 422, 90, 492, 180); g.bezierCurveTo(470, 340, 330, 360, 256, 300); g.bezierCurveTo(182, 360, 42, 340, 20, 180); g.fill();
      for (const s of [-1, 1]) { if (wink && s > 0) stroke(g, 16, INK, [300, 250, 330, 280, 380, 280, 414, 240]); else oval(g, 256 + s * 104, 236, 66, 34, INK); curl(g, 256 + s * 200, 130, 46, 1.6, s, 13, PAPER); }
      g.fillStyle = INK; for (let i = 0; i < 9; i++) dot(g, 160 + i * 24, 180 - Math.sin(i / 8 * PI) * 26, 7);
    });
    const masks = [maskTex(false), maskTex(true)], mask = lying(masks[0], 3.4, 3.4); mask.position.set(52, 6.02, 11.6); mask.rotation.z = PI / 4; group.add(mask);

    // 5 ろうそくの列
    const flameT = drawing(128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = PAPER; g.beginPath(); g.moveTo(64, 4); g.bezierCurveTo(70, 44, 108, 66, 96, 96); g.bezierCurveTo(82, 128, 34, 124, 30, 92); g.bezierCurveTo(28, 66, 60, 42, 64, 4); g.fill(); oval(g, 62, 98, 10, 16, INK); });
    const spots = [[45.6, 22, 5], [50.6, 22, 5], [45.8, 26.5, 4.3], [51.5, 25.5, 4.3], [46.8, 31, 3.6], [53, 27.8, 3.6], [52.5, 34, 3.2], [58, 28.8, 3.4], [61, 28.6, 3.4], [65, 28.6, 3.4], [69, 28.6, 3.4], [61, 35.6, 3.4], [66, 35.6, 3.4]];
    for (const [x, z, y] of spots) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.4, 8), paper()); stick.position.set(x, y - 0.3, z);
      const foot = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 20), paper()); foot.rotation.x = PI / 2; foot.position.set(x, y - 1.4, z);
      const f = standee(flameT, 0.7, 0.7); f.position.set(x, y + 0.95, z); group.add(stick, foot, f);
      anim.push((t) => { f.scale.set(1, 1 + Math.sin(t * 8 + x * 3) * 0.14, 1); });
    }

    // 黒の中の人。長いすそが道の下へ流れこみ、月では扇で舟をあおぐ
    const [ax, az] = onScreen([55.9, 3.9, 32.1], 100, 150, 2.3);
    group.add(figure({ prop: 'candle', hem: 'train', seed: 4 }, 11.5, ax, 2.3, az));
    const [fx, fz] = onScreen([74, 3.9, 35.1], 402, 182, 2.25);
    group.add(figure({ prop: 'fan', hem: 'fork', flip: true, seed: 12 }, 11, fx, 2.25, fz));

    // 6 月の池
    const moon = lying(moonTex(), 11, 11); moon.position.set(69.5, 2.05, 39); group.add(moon);
    const rabbit = lying(rabbitTex(), 3.6, 3.6); rabbit.position.set(69.5, 2.08, 39); rabbit.rotation.z = PI / 4; rabbit.scale.setScalar(0.001); group.add(rabbit);
    const rip = [];
    for (let i = 0; i < 34; i++) { const r2 = rng(100 + i), x = 62 + r2() * 20, z = 34 + r2() * 14, m = new THREE.Mesh(new THREE.PlaneGeometry(1 + r2() * 2, 0.08).rotateX(-PI / 2).rotateY(PI / 4), paper()); m.position.set(x, 2.1, z); group.add(m); rip.push({ m, x, z, p: r2() * 6 }); }
    anim.push((t) => { for (const q of rip) { const s = Math.sin(t * 0.8 + q.p) * 0.4; q.m.position.set(q.x + s, 2.1, q.z - s); } });

    // 7 余白。金のひとしずくが輪の中へ落ちる
    const G = lv.goal, gx = G.x + G.w / 2, gz = G.z + G.d / 2;
    const drop = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.26, 0.08], [0.34, 0.3], [0.25, 0.55], [0.08, 0.85], [0, 1.05]].map(([a, b]) => new THREE.Vector2(a, b)), 20), flatMat(GOLD));
    // 金の墨。根もとから細い軸がにじみ出て、目玉を先につけた羽の扇にひらく
    const goldTex = drawing(1024, (g) => {
      g.clearRect(0, 0, 1024, 1024); g.lineCap = 'round';
      const x0 = 512, y0 = 940, r = rng(31);
      // 先の目玉が画布に収まるように、根もとを軸に縮める
      g.translate(x0, y0); g.scale(0.88, 0.88); g.translate(-x0, -y0);
      for (const [deg, len] of [[-68, 330], [-47, 500], [-24, 640], [0, 715], [24, 640], [47, 500], [68, 330]]) {
        const a = deg * PI / 180, dx = Math.sin(a), dy = -Math.cos(a), bend = deg * 0.9;
        const ex = x0 + dx * len, ey = y0 + dy * len;
        const at = (t, side) => [x0 + dx * len * t - dy * side, y0 + dy * len * t + dx * side];
        stroke(g, 14, GOLD, [x0, y0, ...at(0.35, -bend * 0.2), ...at(0.7, -bend), ex, ey]);
        g.save(); g.translate(ex, ey); g.scale(1.15, 1.45); g.rotate(a); g.strokeStyle = GOLD;
        g.lineWidth = 11; g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-92, -30, -72, -150, 0, -150); g.bezierCurveTo(72, -150, 92, -30, 0, 8); g.stroke();
        g.lineWidth = 9; g.beginPath(); g.ellipse(0, -76, 33, 42, 0, 0, TAU); g.stroke();
        oval(g, 0, -68, 21, 26, GOLD);
        g.restore();
      }
      // 根もとのしずくと、にじみの細い足
      g.fillStyle = GOLD; dot(g, x0, y0, 24);
      for (let i = 0; i < 6; i++) { const a = 0.15 + i * 0.57, q = 42 + r() * 40; stroke(g, 7, GOLD, [x0, y0, x0 + Math.cos(a) * q * 0.4, y0 + Math.sin(a) * q * 0.2 + 8, x0 + Math.cos(a) * q * 0.8, y0 + Math.sin(a) * q * 0.4, x0 + Math.cos(a) * q, y0 + Math.sin(a) * q * 0.6]); }
    });
    // 根もと(画布の下寄り)を軸にして、画面の上へひらく
    // 奥行きは画面で縮むぶん長くする
    const SPREAD = 8.6, DEEP = 1.3, splash = new THREE.Mesh(new THREE.PlaneGeometry(SPREAD, SPREAD * DEEP).translate(0, SPREAD * DEEP * (940 - 512) / 1024, 0).rotateX(-PI / 2), cut(goldTex));
    splash.rotation.y = PI / 4;
    splash.position.set(gx + 1.7, G.h + 0.03, gz + 1.7); splash.visible = false; drop.visible = false; group.add(drop, splash);
    const last = [[73, 3.6, 53], [70.6, 3.6, 55], [70.8, 3.6, 59.5], [74, 3.6, 60.4], [77, 3.6, 59], [77.3, 3.6, 55]];
    group.add(tube(last.map(([x, , z]) => [x, G.h + 0.02, z]), 0.07, ink(), 100));

    // ゴールすると、台のまわりに羽とばらが開いて絵が完成する
    const crown = [], cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    for (let i = 0; i < 24; i++) {
      const geo = new THREE.PlaneGeometry(2.3, i % 2 ? 5.2 : 6.8); geo.translate(0, (i % 2 ? 5.2 : 6.8) / 2, 0); geo.rotateX(-PI / 2);
      const m = new THREE.Mesh(geo, cut(feather)), deg = i * 15; m.position.set(cx + Math.cos(deg * PI / 180) * 4.6, G.h - 0.5 - (i % 2) * 0.02, cz + Math.sin(deg * PI / 180) * 4.6); m.rotation.y = -(deg + 90) * PI / 180; m.visible = false; group.add(m); crown.push({ m, at: 1 + i * 0.04 });
    }
    for (let i = 0; i < 10; i++) {
      const deg = i * 36 + 12, m = lying(roseFlat[0], 2.4, 2.4); m.position.set(cx + Math.cos(deg * PI / 180) * 12.4, G.h - 0.6, cz + Math.sin(deg * PI / 180) * 12.4); m.visible = false; group.add(m); crown.push({ m, at: 1.8 + i * 0.08 });
    }
    // 到着の前から、四隅にばらと唐草を置く
    for (const [dx, dz, sz] of [[-5.6, 2, 2.8], [5.8, -1, 2.2], [1, 6.4, 3], [-4.6, 6, 1.8]]) { const m = lying(roseFlat[0], sz, sz); m.position.set(cx + dx, G.h - 0.55, cz + dz); group.add(m); }
    for (const q of [[[70, 58], [66, 60], [65, 55], [67.5, 53], [68, 56]], [[78, 56], [81, 58], [82, 63], [78, 65], [77, 62]], [[71, 62], [72, 66], [68, 68], [65, 65], [67, 63]]]) group.add(tube(q.map(([x, z]) => [x, G.h - 0.55, z]), 0.07, ink(), 90));
    anim.push((t, w) => {
      const b = w.ball, since = S.win < 0 ? -1 : t - S.win;
      for (const q of crown) { q.m.visible = since >= q.at; if (q.m.visible) q.m.scale.setScalar(0.2 + 0.8 * ease((since - q.at) * 2)); }
      open = Math.max(w.t < 0.5 ? 0 : open, ease((b.x - 21) / 8)); spread();
      if (Math.hypot(b.x - 0.8, b.z - 3.1) < 1.1) S.cat = true;
      cat.scale.setScalar(Math.max(0.001, cat.scale.x + ((S.cat ? 1 : 0) - cat.scale.x) * 0.1));
      mask.material.map = b.x > 50 && b.z < 14 && b.y < 8 ? masks[1] : masks[0];
      const near = Math.hypot(b.x - 74, b.z - 50) < 1.6;
      rabbit.scale.setScalar(Math.max(0.001, rabbit.scale.x + ((near || S.rabbit ? 1 : 0) - rabbit.scale.x) * 0.06)); if (near) S.rabbit = true;
      if (w.done && S.win < 0) S.win = t;
      if (!w.done) S.win = -1;
      const a = S.win < 0 ? -1 : t - S.win;
      drop.visible = a >= 0 && a < 1; splash.visible = a >= 1;
      if (drop.visible) drop.position.set(splash.position.x, G.h + 7 * (1 - a * a), splash.position.z);
      if (splash.visible) { const k = ease((a - 1) * 0.9), wide = 0.12 + 0.88 * ease((a - 1.4) * 0.9); splash.scale.set((0.1 + 0.9 * k) * wide, 1, 0.1 + 0.9 * k); }
    });
  },
  mood(t, w, env) {
    const { camera, ball, scene } = env, device = ball.parent, b = w.ball, dt = Math.min(0.05, env.dt || 0.016);
    env.bloom && (env.bloom.strength = 0);
    // 扇と締めでは、少し引いて見せる
    const wide = b.x > 24 && b.x < 41 && b.y > 8 ? 37 : w.done ? 36 : 30;
    if (Math.abs(camera.fov - wide) > 0.01 && !S.reset) { S.fov = (S.fov || 30) + (wide - (S.fov || 30)) * (1 - Math.exp(-2 * dt)); }
    camera.fov = S.fov || 30; camera.updateProjectionMatrix();
    device.updateMatrixWorld(); camera.updateMatrixWorld();
    ball.getWorldPosition(V3b);
    const c = V3b.clone().project(camera), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.3);
    const e = V3b.clone().add(up).project(camera);
    U.ballUv.value.set(c.x * 0.5 + 0.5, c.y * 0.5 + 0.5);
    U.ballR.value = ball.visible ? Math.abs(e.y - c.y) * 0.5 : 1e-4;
    U.aspect.value = camera.aspect;
    // 広間では、斜めの線より右を裏返す。線は右から掃いて入る
    const inHall = b.x > 40 && b.x < 56 && b.z < 23 && b.y < 8.5;
    S.k += ((inHall ? 32 : 62) - S.k) * (1 - Math.exp(-(inHall ? 3 : 1.6) * dt));
    if (S.k < 58) {
      const [x0, y0] = toUv(device, camera, S.k + 9, 6, 9), [x1, y1] = toUv(device, camera, S.k + 21, 6, 21), [rx, ry] = toUv(device, camera, S.k + 18, 6, 15);
      let A = y1 - y0, B = x0 - x1, C = -(A * x0 + B * y0); const n = Math.hypot(A, B) || 1, s = Math.sign(A * rx + B * ry + C) / n;
      U.split.value.set(A * s, B * s, C * s);
    } else U.split.value.set(0, 0, -1);
    U.frame.value = S.win < 0 ? 0 : ease((t - S.win - 1.4) / 1.6);
  },
};
