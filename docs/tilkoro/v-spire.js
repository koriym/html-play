// 石の森と空の塔の見た目。高い物は奥(-x,-z)に置き、玉の手前は透ける材質にする
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const GROUND = -15;
const clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const once = (make) => { let v; return () => (v ||= make()); };
const std = (o) => new THREE.MeshStandardMaterial(o);
const fx = (o) => { o.userData.fx = true; return o; };

// 玉の手前に重なる背の高い物は、点々に抜いて玉を見せる。面全体はずらして置かれるので、面の座標のまま比べる
const BALL = { value: new THREE.Vector3() };
function seeThrough(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uBall = BALL;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vW = wp.xyz;`);
    s.fragmentShader = 'uniform vec3 uBall;\nvarying vec3 vW;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec3 c = normalize(vec3(1.0, 0.98, 1.0)), d = vW - uBall; float f = dot(d, c), l = length(d - c * f);
        if (f > 0.3 && l < 2.6 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y) * 2.0, 5.0) < 5.0 - smoothstep(0.7, 2.6, l) * 5.0) discard; }`);
  };
  m.customProgramCacheKey = () => 'spire-see';
  return m;
}

// 絵
const noise = (g, s, r, n, a, size = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(20,20,40,${a * r()})` : `rgba(255,250,235,${a * r()})`; g.fillRect(r() * s, r() * s, 1 + r() * size, 1 + r() * size); } };
function blocks(g, s, { base, rows = 4, cols = 3, seed = 1, gap = 'rgba(30,30,50,.55)', vary = 18 }) {
  const r = rng(seed), h = s / rows, w = s / cols;
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
    const x = i * w + (j % 2) * w / 2, v = (r() - 0.5) * vary * 2;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 100})` : `rgba(0,0,30,${-v / 100})`; g.fillRect(x, j * h, w, h);
    g.strokeStyle = gap; g.lineWidth = 4; g.strokeRect(x, j * h, w, h);
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, j * h + h - 5); g.lineTo(x + 4, j * h + 4); g.lineTo(x + w - 5, j * h + 4); g.stroke();
  }
  noise(g, s, r, 2600, 0.16);
}
// 砕きタイル。点をばらまいて、その周りの不ぞろいな多角形で敷きつめる
function mosaic(g, s, colors, grout, seed, n = 9) {
  const r = rng(seed), c = s / n; g.fillStyle = grout; g.fillRect(0, 0, s, s);
  const pt = (i, j) => { const q = rng(seed + ((i + n) % n) * 31 + ((j + n) % n) * 977 + 5); q(); return [i * c + (q() - 0.5) * c * 0.7, j * c + (q() - 0.5) * c * 0.7]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const P = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], cx = P.reduce((a, p) => a + p[0], 0) / 4, cy = P.reduce((a, p) => a + p[1], 0) / 4;
    for (const tri of r() < 0.45 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2, 3]]) {
      const tx = tri.reduce((a, k) => a + P[k][0], 0) / tri.length, ty = tri.reduce((a, k) => a + P[k][1], 0) / tri.length;
      g.fillStyle = colors[Math.floor(r() * colors.length)]; g.beginPath();
      tri.forEach((k, m) => { const x = tx + (P[k][0] - tx) * 0.9, y = ty + (P[k][1] - ty) * 0.9; m ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fill();
    }
  }
  noise(g, s, r, 1200, 0.12);
}
const PIC = {
  crypt: (g, s) => blocks(g, s, { base: '#8f97b0', rows: 4, cols: 3, seed: 3 }),
  earth: (g, s) => {
    const r = rng(8); g.fillStyle = '#c49a6a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,60,30' : '235,200,150'},${0.15 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 30, 4 + r() * 16, r() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(80,55,30,.4)'; g.lineWidth = 9; for (const y of [s * 0.3, s * 0.7]) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2) * 8); g.stroke(); }
    noise(g, s, r, 3500, 0.3);
  },
  plank: (g, s) => {
    const r = rng(5); g.fillStyle = '#d9b27c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      const y = i * s / 8; g.fillStyle = `rgba(${r() < 0.5 ? '110,70,30' : '255,225,170'},${r() * 0.3})`; g.fillRect(0, y, s, s / 8);
      g.strokeStyle = 'rgba(90,60,30,.35)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); const v = y + r() * s / 8; for (let x = 0; x <= s; x += 32) g.lineTo(x, v + Math.sin(x * 0.02 + k) * 3); g.stroke(); }
      g.fillStyle = 'rgba(60,35,15,.7)'; g.fillRect(0, y, s, 3); const e = r() * s; g.fillRect(e, y, 3, s / 8); for (const d of [-9, 12]) { g.beginPath(); g.arc(e + d, y + s / 16, 3.5, 0, TAU); g.fill(); }
    }
    noise(g, s, r, 1500, 0.2);
  },
  wet: (g, s) => { mosaic(g, s, ['#4f7d86', '#66969c', '#7fabac', '#59807a'], '#2c464e', 4, 8); },
  // 堂内は色の光が映えるように、灰青の大きな石に放物線の象眼
  hall: (g, s) => {
    blocks(g, s, { base: '#72749a', rows: 2, cols: 2, seed: 9, gap: 'rgba(60,60,90,.45)', vary: 8 });
    g.strokeStyle = 'rgba(80,80,120,.5)'; g.lineWidth = 7;
    for (let k = 0; k < 4; k++) { g.save(); g.translate(s / 2, s / 2); g.rotate(k * Math.PI / 2); g.beginPath(); for (let x = -s / 2; x <= s / 2; x += 16) g.lineTo(x, -s / 2 + 8 + (1 - (2 * x / s) ** 2) * s * 0.3); g.stroke(); g.restore(); }
    g.fillStyle = '#d8d4c8'; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, q = i % 2 ? 24 : 62; g.lineTo(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q); } g.fill();
  },
  tile: (g, s) => mosaic(g, s, ['#d96c4a', '#e8a23c', '#3f9c94', '#5478b8', '#efe6d0', '#efe6d0', '#8a5a9c'], '#d8d0bc', 21),
  sky: (g, s) => {
    const r = rng(12); g.fillStyle = '#c8d2e8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s, q = 20 + r() * 60, l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, r() < 0.5 ? 'rgba(255,255,255,.7)' : 'rgba(130,140,200,.45)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x - q, y - q, q * 2, q * 2); }
    g.strokeStyle = 'rgba(90,100,150,.5)'; g.lineWidth = 4; g.strokeRect(0, 0, s, s); g.strokeRect(s / 2, 0, s / 2, s / 2); g.strokeRect(0, s / 2, s / 2, s / 2);
  },
  marble: (g, s) => {
    const r = rng(15); g.fillStyle = '#8f9dbe'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(240,244,255,${0.12 + r() * 0.3})`; g.lineWidth = 1 + r() * 3; g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 8; k++) g.lineTo((x += r() * 60 - 20), (y += r() * 60 - 30)); g.stroke(); }
    g.strokeStyle = '#e8c068'; g.lineWidth = 6; g.strokeRect(0, 0, s, s); for (const q of [0.42, 0.24]) { g.beginPath(); g.arc(s / 2, s / 2, s * q, 0, TAU); g.stroke(); }
    g.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, q = s * (i % 2 ? 0.24 : 0.42); g.lineTo(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q); } g.stroke();
    noise(g, s, r, 900, 0.1);
  },
  wall: (g, s) => blocks(g, s, { base: '#b6ae9e', rows: 6, cols: 4, seed: 17 }),
  stripe: (g, s) => {
    const r = rng(2); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8dcc0' : '#b8684c'; g.fillRect(0, i * s / 8, s, s / 8); }
    g.strokeStyle = 'rgba(60,30,20,.25)'; g.lineWidth = 1; for (let x = 0; x < s; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); }
    noise(g, s, r, 2000, 0.2);
  },
  street: (g, s) => {
    const r = rng(33); g.fillStyle = '#545c78'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const c = s / 4; g.fillStyle = ['#6a6a80', '#607080', '#726a7c', '#5e6482'][(i + j * 3) % 4]; g.fillRect(i * c + 12, j * c + 12, c - 24, c - 24);
      for (let k = 0; k < 9; k++) { g.fillStyle = r() < 0.6 ? 'rgba(60,110,90,.6)' : 'rgba(200,180,160,.5)'; g.beginPath(); g.arc(i * c + 20 + r() * (c - 40), j * c + 20 + r() * (c - 40), 4 + r() * 8, 0, TAU); g.fill(); }
    }
    noise(g, s, r, 3000, 0.2);
  },
};
const tx = {}; const pic = (n) => (tx[n] ||= canvasTex(512, PIC[n]));
const floorM = (name, o) => once(() => std({ map: pic(name), bumpMap: pic(name), bumpScale: 1.5, vertexColors: true, roughness: 0.6, ...o }));
const FLOORS = {
  main: floorM('crypt'), parlor: floorM('earth', { roughness: 0.9 }), station: floorM('plank'), bed: floorM('wet', { roughness: 0.25 }), fair: floorM('hall', { roughness: 0.35 }),
  tower: floorM('tile', { roughness: 0.3 }), sweets: floorM('sky', { roughness: 0.8 }), court: floorM('marble', { roughness: 0.2 }), wall: floorM('wall'), cloth: floorM('stripe', { side: THREE.DoubleSide }),
};
const M = {
  stone: once(() => seeThrough(std({ map: pic('wall'), color: '#d8d0c0', roughness: 0.75 }))),
  dim: once(() => std({ map: pic('wall'), color: '#8a8ca4', roughness: 0.85 })),
  side: once(() => std({ map: pic('wall'), color: '#b8aea0', roughness: 0.8, side: THREE.DoubleSide })),
  column: once(() => seeThrough(std({ map: pic('wall'), color: '#f0e6d4', roughness: 0.55 }))),
  tile: once(() => seeThrough(std({ map: pic('tile'), roughness: 0.3 }))),
  wood: once(() => std({ map: pic('plank'), color: '#c8985c', roughness: 0.6 })),
  dark: once(() => std({ color: '#3a3440', roughness: 0.6, metalness: 0.4 })),
  iron: once(() => seeThrough(std({ color: '#5a6a80', roughness: 0.35, metalness: 0.8 }))),
  gold: once(() => std({ color: '#f0c060', roughness: 0.25, metalness: 0.95 })),
  bronze: once(() => std({ color: '#b87840', roughness: 0.3, metalness: 0.9 })),
  rope: once(() => std({ color: '#d8c090', roughness: 0.9 })),
  cloud: once(() => std({ color: '#f4f0ff', roughness: 1, emissive: lin('#8890c0'), emissiveIntensity: 0.25 })),
  candle: once(() => std({ color: '#000', emissive: lin('#ffb050'), emissiveIntensity: 3 })),
};

// 形をまとめる道具
const at = (g, x, y, z) => g.translate(x, y, z);
const joined = (list, mat, cast = true) => { const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const tube = (pts, r, seg = 16, n = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, n);
// a から b へ太さの変わる棒
function limb(a, b, r0, r1, n = 8) {
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, n, 1, true);
  g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); return g.translate(...a);
}
function many(geo, mat, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color();
  list.forEach((q, i) => {
    const s = typeof q.s === 'number' ? [q.s, q.s, q.s] : q.s || [1, 1, 1];
    Q.setFromEuler(E.set(...(q.e || [0, 0, 0])));
    m.setMatrixAt(i, M4.compose(V3(...q.p), Q, V3(...s))); if (q.c) m.setColorAt(i, c.set(q.c));
  });
  m.castShadow = cast; m.receiveShadow = true; return m;
}
// ひねった星形の柱
function twist(x, z, y0, y1, r0, r1, turns, points = 6) {
  const g = new THREE.CylinderGeometry(1, 1, 1, points * 4, 24, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), q = (r0 + (r1 - r0) * k) * (1 + 0.18 * Math.cos(a * points)), b = a + k * turns * TAU;
    p.setXYZ(i, x + Math.cos(b) * q, y0 + (y1 - y0) * k, z + Math.sin(b) * q);
  }
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * (y1 - y0) / 2.6);
  g.computeVertexNormals(); return g;
}
// 放物線の弧。a と b は足元
const arch = (a, b, h, r = 0.22) => tube([...Array(17)].map((_, i) => { const k = i / 16; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + h * (1 - (2 * k - 1) ** 2), a[2] + (b[2] - a[2]) * k]; }), r, 24, 8);
// 枝分かれする柱。幹が 3 本に、枝がさらに 2 本に分かれて天井の星を支える
function tree(x, z, y, h, r, out, stars) {
  const fork = y + h * 0.55;
  out.push(twist(x, z, y, fork, r, r * 0.7, 0.18, 8));
  out.push(at(new THREE.SphereGeometry(r * 0.95, 10, 8), x, fork, z));
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + x * 0.7, m = [x + Math.cos(a) * h * 0.14, y + h * 0.8, z + Math.sin(a) * h * 0.14];
    out.push(limb([x, fork, z], m, r * 0.55, r * 0.36), at(new THREE.SphereGeometry(r * 0.42, 8, 6), ...m));
    for (const d of [-0.6, 0.6]) {
      const e = [m[0] + Math.cos(a + d) * h * 0.1, y + h, m[2] + Math.sin(a + d) * h * 0.1];
      out.push(limb(m, e, r * 0.3, r * 0.14, 6)); stars.push({ p: e, s: r * 0.72, e: [0, a + d, 0], c: ['#f0d890', '#a8d890', '#f0b0a0', '#a8c8e8'][stars.length % 4] });
    }
  }
}
function textPlate(lines, w, h, bg = '#d8ccb0', fg = '#3a2c20') {
  const c = canvasTex(512, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s); noise(g, s, rng(7), 2500, 0.25);
    g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(18, 18, s - 36, s - 36);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((t, i) => { g.save(); g.translate(s / 2, s * (i + 0.5) / lines.length); g.scale(h / w, 1); g.font = `bold ${Math.min(s * 0.8 / lines.length, s * 0.86 * w / h / t.length)}px serif`; g.fillText(t, 0, 0); g.restore(); });
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: c, roughness: 0.7 }));
}
const haloTex = once(() => canvasTex(128, (g, s) => { const l = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.3, 'rgba(255,255,255,.4)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, s, s); }));
const halo = (color, size, opacity) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar(size); return fx(m); };
// 色ガラスの光。丸い色のにじみを花びら状に並べる
const lightTex = (hues, seed) => canvasTex(512, (g, s) => {
  const r = rng(seed);
  for (let i = 0; i < 60; i++) {
    const x = 40 + r() * (s - 80), y = 40 + r() * (s - 80), q = 18 + r() * 40, c = hues[i % hues.length];
    g.save(); g.translate(x, y); g.rotate(-0.8); g.scale(1, 0.62); const l = g.createRadialGradient(0, 0, 0, 0, 0, q); l.addColorStop(0, c + 'ff'); l.addColorStop(0.7, c + 'cc'); l.addColorStop(1, c + '00');
    g.fillStyle = l; g.fillRect(-q, -q, q * 2, q * 2); g.restore();
  }
});
const AM = ['#1080ff', '#00c8d0', '#20c060', '#4050e8', '#80e8ff'], PM = ['#ff2838', '#ff8000', '#ffc000', '#e81878', '#ff5820'];
const glassTex = (hues, seed) => canvasTex(512, (g, s) => {
  const r = rng(seed); g.fillStyle = '#181828'; g.fillRect(0, 0, s, s);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 7; i++) {
    const x = i * s / 7 + (j % 2) * s / 14, y = j * s / 12; g.fillStyle = hues[Math.floor(r() * hues.length)]; g.globalAlpha = 0.7 + r() * 0.3;
    g.beginPath(); g.ellipse(x + r() * 8, y + s / 24, s / 16, s / 26, r(), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
});

const YEARS = ['一八八二', '一八九〇', '一九〇〇', '一九一〇', '一九二五', '一九四〇', '一九六〇', '一九八〇', '一九九五', '二〇一〇', '二〇二六'];

// 足元の道と影になる形の小物
const animal = (parts, mat) => joined(parts, mat);
function cat() {
  const g = new THREE.Group(), fur = std({ color: '#e89848', roughness: 0.9 });
  g.add(animal([at(new THREE.SphereGeometry(0.42, 16, 10).scale(1.3, 0.62, 1), 0, 0.26, 0), at(new THREE.SphereGeometry(0.25, 14, 10), 0.5, 0.34, 0.12),
    at(new THREE.ConeGeometry(0.09, 0.18, 6), 0.46, 0.6, 0.02), at(new THREE.ConeGeometry(0.09, 0.18, 6), 0.62, 0.58, 0.2),
    tube([[-0.5, 0.2, 0], [-0.62, 0.14, 0.34], [-0.2, 0.12, 0.5], [0.2, 0.12, 0.46]], 0.09, 12, 6)], fur));
  return g;
}
function snail() {
  const g = new THREE.Group();
  g.add(joined([0, 1, 2].map((i) => at(new THREE.TorusGeometry(0.28 - i * 0.09, 0.11, 8, 18), -i * 0.02, 0.4, i * 0.03)), M.tile()));
  g.add(joined([at(new THREE.SphereGeometry(0.14, 10, 8).scale(3.2, 0.7, 1), 0.08, 0.08, 0), limb([0.45, 0.1, 0.05], [0.56, 0.4, 0.1], 0.03, 0.02), limb([0.45, 0.1, -0.05], [0.56, 0.4, -0.1], 0.03, 0.02), at(new THREE.SphereGeometry(0.05, 8, 6), 0.56, 0.42, 0.1), at(new THREE.SphereGeometry(0.05, 8, 6), 0.56, 0.42, -0.1)], std({ color: '#a8d070', roughness: 0.5 })));
  return g;
}
function pigeon() {
  const white = std({ color: '#e8ecf8', roughness: 0.6 });
  return joined([at(new THREE.SphereGeometry(0.2, 12, 8).scale(1.4, 1, 1), 0, 0.2, 0), at(new THREE.SphereGeometry(0.11, 10, 8), 0.24, 0.42, 0), limb([-0.2, 0.22, 0], [-0.52, 0.3, 0], 0.09, 0.03), limb([0.32, 0.42, 0], [0.45, 0.39, 0], 0.035, 0.005)], white);
}
function mouse() {
  return joined([at(new THREE.SphereGeometry(0.14, 10, 8).scale(1.4, 1, 1), 0, 0.14, 0), at(new THREE.SphereGeometry(0.09, 8, 6), 0.2, 0.2, 0), at(new THREE.SphereGeometry(0.06, 8, 6), 0.2, 0.31, 0.06), at(new THREE.SphereGeometry(0.06, 8, 6), 0.2, 0.31, -0.06), tube([[-0.18, 0.12, 0], [-0.36, 0.05, 0.08], [-0.52, 0.1, -0.04]], 0.02, 10, 4)], std({ color: '#d8d4e0', roughness: 0.8 }));
}
function horse() {
  const g = new THREE.Group(), coat = std({ color: '#7a4a30', roughness: 0.7 }), legs = [];
  for (const [x, z] of [[-0.3, -0.16], [-0.3, 0.16], [0.3, -0.16], [0.3, 0.16]]) legs.push(limb([x, 0, z], [x, 0.55, z], 0.05, 0.09, 6));
  g.add(joined([...legs, at(new THREE.SphereGeometry(0.3, 14, 10).scale(1.55, 0.95, 0.95), 0, 0.7, 0), limb([0.32, 0.8, 0], [0.62, 1.2, 0], 0.17, 0.11), at(new THREE.SphereGeometry(0.14, 10, 8).scale(1.7, 1, 1).rotateZ(-0.5), 0.72, 1.2, 0), tube([[-0.44, 0.8, 0], [-0.66, 0.66, 0], [-0.68, 0.34, 0]], 0.06, 8, 6)], coat));
  // 馬の麦わら帽子
  const hat = joined([at(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 16), 0.6, 1.38, 0), at(new THREE.CylinderGeometry(0.1, 0.13, 0.14, 12), 0.6, 1.45, 0)], std({ color: '#f0d070', roughness: 0.9 }));
  g.add(hat); return g;
}

// 乗り物と仕掛け
function trayParts(m, kit) {
  const g = new THREE.Group();
  if (m.stair) {
    const w = m.hw * 2 - 0.04, d = m.hd * 2 - 0.04, stone = m.skin === 'stone';
    const step = box(w, 0.5, d, stone ? M.stone() : M.tile()); step.position.y = -0.25; g.add(step);
    const lip = box(m.stair.dir[0] ? 0.1 : w, 0.05, m.stair.dir[0] ? d : 0.1, M.gold()); lip.position.set(-m.stair.dir[0] * 0.42, 0.005, -m.stair.dir[1] * 0.42); g.add(lip);
    kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); });
    return g;
  }
  const crane = m.skin === 'crane', frame = crane ? M.iron() : M.wood(), W = m.hw * 2, top = crane ? 2.2 : 2.5;
  const floor = box(W, 0.18, W, crane ? M.gold() : M.wood()); floor.position.y = -0.09; g.add(floor);
  const SIDES = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  for (const k in SIDES) {
    const [x, z] = SIDES[k], q = [];
    for (const i of [-0.66, -0.22, 0.22, 0.66]) q.push(at(new THREE.BoxGeometry(0.07, m.wall, 0.07), x * (m.hw - 0.04) + (z ? i : 0), m.wall / 2, z * (m.hd - 0.04) + (x ? i : 0)));
    q.push(at(new THREE.BoxGeometry(z ? W : 0.1, 0.1, x ? W : 0.1), x * (m.hw - 0.04), m.wall, z * (m.hd - 0.04)));
    const side = joined(q, crane ? M.dark() : M.bronze()); g.add(side); kit.anim.push(() => { side.visible = !m.open.includes(k); });
  }
  const ropes = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) ropes.push(limb([x * 0.9, 0.4, z * 0.9], [0, top, 0], 0.025, 0.025, 4));
  ropes.push(at(new THREE.TorusGeometry(0.16, 0.05, 6, 16), 0, top + 0.1, 0));
  g.add(joined(ropes, frame === M.iron() ? M.dark() : M.rope(), false));
  // 上の滑車まで伸びる綱。籠が昇るほど短くなる
  const beam = m.b[1] + 4.6, line = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, 0.5, 0), crane ? M.dark() : M.rope())); g.add(line);
  kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); line.position.y = top; line.scale.y = Math.max(0.1, beam - m.py - top); });
  return g;
}
function mover(m, kit) {
  if (m.type === 'tray') return trayParts(m, kit);
  if (m.type === 'spring') {
    const g = new THREE.Group(), prof = [[0.02, 0.02], [m.r, 0], [m.r * 0.92, -0.14], [m.r * 0.66, -0.34], [m.r * 0.56, -0.7], [0.14, -0.86]].map(([x, y]) => new THREE.Vector2(x, y));
    const bell = shade(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), std({ color: '#d89840', roughness: 0.22, metalness: 0.95, side: THREE.DoubleSide })));
    const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.08, 8, 40).rotateX(Math.PI / 2), M.gold())), eye = shade(new THREE.Mesh(new THREE.RingGeometry(0.2, m.r * 0.6, 8).rotateX(-Math.PI / 2), std({ color: '#c02840', roughness: 0.3 })));
    eye.position.y = 0.035; bell.position.y = 0.02; g.add(bell, rim, eye);
    g.add(joined([at(new THREE.BoxGeometry(0.16, 1, 0.16), -m.r - 0.16, -0.4, 0), at(new THREE.BoxGeometry(0.16, 1, 0.16), m.r + 0.16, -0.4, 0), at(new THREE.BoxGeometry(m.r * 2 + 0.6, 0.16, 0.16), 0, -0.9, 0)], M.wood()));
    g.position.set(m.x, m.y + 0.04, m.z);
    kit.anim.push((t, w) => { const a = w.t - (m.hit || -9), k = m.hit && a < 0.9 ? Math.sin(a * 36) * Math.exp(-a * 5) : 0; bell.rotation.z = rim.rotation.z = k * 0.14; bell.position.y = 0.02 - Math.abs(k) * 0.2; });
    return g;
  }
  if (m.type === 'slider') {
    // 荷馬車。進む向きへ馬が向く
    const g = new THREE.Group(), turn = new THREE.Group(), cart = new THREE.Group(); g.add(turn);
    cart.add(joined([at(new THREE.BoxGeometry(0.95, 0.34, 0.8), -0.2, 0.55, 0)], M.wood()));
    cart.add(joined([-1, 1].flatMap((s) => [at(new THREE.TorusGeometry(0.28, 0.055, 8, 20), -0.3, 0.3, s * 0.48), at(new THREE.BoxGeometry(0.5, 0.05, 0.05), -0.3, 0.3, s * 0.48), at(new THREE.BoxGeometry(0.05, 0.5, 0.05), -0.3, 0.3, s * 0.48)]), M.dark()));
    cart.add(joined([at(new THREE.BoxGeometry(0.42, 0.3, 0.42), -0.42, 0.87, -0.12), at(new THREE.BoxGeometry(0.36, 0.26, 0.36), 0.02, 0.85, 0.14)], M.stone()));
    const h = horse(); h.scale.setScalar(0.72); h.position.x = 0.55; cart.add(h); turn.add(cart);
    let face = -Math.PI / 2;
    kit.anim.push((t, w) => {
      g.position.set(m.px, m.py, m.pz);
      const u = (w.t / m.period + (m.ph || 0)) % 1, v = Math.sin(u * TAU); if (Math.abs(v) > 0.15) face = v > 0 ? -Math.PI / 2 : Math.PI / 2;
      turn.rotation.y += (face - turn.rotation.y) * 0.12;
    });
    return g;
  }
  if (m.type === 'bump' && m.skin === 'block') {
    const g = new THREE.Group(), a = cyl(m.r, m.r * 1.05, m.tall * 0.8, M.stone(), 8); a.position.y = m.tall * 0.4; const c = cyl(0.06, m.r * 1.1, m.tall * 0.3, M.bronze(), 8); c.position.y = m.tall * 0.92; g.add(a, c);
    kit.anim.push((t, w) => { const q = w.t - (m.hit || -9), k = m.hit && q < 0.5 ? Math.sin(q * 30) * Math.exp(-q * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  }
  if (m.type === 'arm') {
    const g = new THREE.Group(), o = new THREE.Group();
    o.add(box(m.len * 2, 0.3, 0.24, M.wood()));
    for (const s of [-1, 1]) { const e = box(0.34, 0.42, 0.34, s > 0 ? M.stone() : M.bronze()); e.position.x = s * m.len; o.add(e); }
    const band = box(0.14, 0.34, 0.28, std({ color: '#d04038', roughness: 0.4 })); band.position.x = m.len * 0.55; o.add(band); const band2 = band.clone(); band2.position.x = -m.len * 0.55; o.add(band2);
    o.position.y = 0.3; g.add(o); const post = cyl(0.14, 0.22, 0.5, M.iron(), 12); post.position.y = 0.2; g.add(post);
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
    return g;
  }
  return null;
}

function avenues() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'), m = 512;
  const line = (color, width, draw) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); draw(); g.stroke(); };
  for (const [color, width] of [['rgba(255,150,50,.22)', 30], ['rgba(255,196,96,.75)', 9], ['#fff0c8', 3]]) {
    line(color, width, () => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; g.moveTo(m + Math.cos(a) * 80, m + Math.sin(a) * 80); g.lineTo(m + Math.cos(a) * 500, m + Math.sin(a) * 500); } });
    for (const radius of [170, 320, 470]) line(color, width * 0.7, () => g.arc(m, m, radius, 0, Math.PI * 2));
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 町。足元に広がり、玉が収まると塔の下から順に灯る
function city(kit) {
  const { group, anim } = kit, r = rng(61), C = [-37, -17];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760).rotateX(-Math.PI / 2), std({ map: pic('street'), roughness: 0.95 }));
  const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 52, uv.getY(i) * 52);
  ground.position.set(0, GROUND, 0); ground.receiveShadow = true; group.add(ground);
  const houses = [], roofs = [], wins = [], trees = [];
  for (let gx = -78; gx < 58; gx += 3.4) for (let gz = -58; gz < 52; gz += 3.4) {
    const x = gx + r() * 0.9, z = gz + r() * 0.9, w = 1.3 + r() * 1.3, d = 1.3 + r() * 1.3, h = 0.8 + r() * r() * 3.4;
    if (r() < 0.12) { trees.push({ p: [x, GROUND + 0.7, z], s: [0.7 + r() * 0.5, 0.9 + r(), 0.7 + r() * 0.5], c: ['#466a6c', '#587862', '#38586c'][Math.floor(r() * 3)] }); continue; }
    houses.push({ p: [x, GROUND + h / 2, z], s: [w, h, d], c: ['#a8a4b0', '#9c949c', '#848ca4', '#a89c98', '#948c98'][Math.floor(r() * 5)] });
    roofs.push({ p: [x, GROUND + h + 0.3, z], s: [w * 0.78, 0.6, d * 0.78], e: [0, Math.PI / 4, 0], c: ['#80606c', '#645470', '#4e6080', '#786068'][Math.floor(r() * 4)] });
    const k = Math.hypot(x - C[0], z - C[1]);
    wins.push({ p: [x + w / 2 + 0.02, GROUND + h * 0.55, z], s: [0.04, 0.34, d * 0.55], k }, { p: [x, GROUND + h * 0.55, z + d / 2 + 0.02], s: [w * 0.55, 0.34, 0.04], k });
  }
  // 格子の外は、遠い家並みと、まばらな灯り
  for (let i = 0; i < 900; i++) {
    const x = -230 + r() * 300, z = -230 + r() * 290; if (x > -80 && z > -60) continue;
    const w = 2 + r() * 3, h = 1 + r() * r() * 5;
    houses.push({ p: [x, GROUND + h / 2, z], s: [w, h, w], c: ['#8c889c', '#807c90', '#6c7490'][i % 3] });
    roofs.push({ p: [x, GROUND + h + 0.3, z], s: [w * 0.78, 0.6, w * 0.78], e: [0, Math.PI / 4, 0], c: ['#70586c', '#584c68', '#485874'][i % 3] });
    if (i % 3 === 0) wins.push({ p: [x + w / 2 + 0.02, GROUND + h * 0.55, z], s: [0.05, 0.5, w * 0.5], k: Math.hypot(x - C[0], z - C[1]) });
  }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  group.add(many(unit, std({ roughness: 0.85 }), houses, false), many(new THREE.ConeGeometry(1, 1, 4), std({ roughness: 0.7 }), roofs, false), many(new THREE.IcosahedronGeometry(0.8, 1), std({ roughness: 0.9 }), trees, false));
  const lamps = many(unit, new THREE.MeshBasicMaterial({ toneMapped: false }), wins.map((q) => ({ p: q.p, s: q.s, c: '#506088' })), false); group.add(lamps);
  // ゴールで町に広がる灯り。屋根の上に寝かせた光の板を足し合わせる
  const dots = wins.filter((q, i) => i % 2 === 0), glows = fx(many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }), dots.map((q) => ({ p: [q.p[0] + 0.2, GROUND + 4.8, q.p[2] + 0.2], s: 2.6, c: '#000000' })), false)); group.add(glows);
  const rings = [0, 1, 2].map(() => { const o = fx(new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd080', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); o.position.set(C[0], GROUND + 4.6, C[1]); group.add(o); return o; });
  // 塔から八方へ延びる大通りと環状の道。塔の下から外へ伸びて灯る
  const ways = fx(new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: avenues(), transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending })));
  ways.position.set(C[0], GROUND + 5.2, C[1]); ways.visible = false; group.add(ways);
  const sky = new THREE.Color(), off = new THREE.Color('#506088'), dusk = new THREE.Color('#ffc870');
  let won = -1, last = 0;
  anim.push((t, w) => {
    if (w.done && won < 0) won = t; if (!w.done) won = -1;
    if (t - last < 0.06 && t >= last) return; last = t;
    // 夕方からは少しずつ窓がともる
    const night = smooth((w.ball.y - 15) / 12), front = won < 0 ? -1 : (t - won) * 36;
    wins.forEach((q, i) => {
      if (front > q.k) sky.copy(dusk).multiplyScalar(1.7 + 0.3 * Math.sin(t * 2 + i));
      else if ((i * 7919) % 11 < night * 3) sky.copy(dusk); else sky.copy(off);
      lamps.setColorAt(i, sky);
    });
    lamps.instanceColor.needsUpdate = true;
    glows.visible = ways.visible = won >= 0;
    ways.scale.setScalar(Math.max(0.01, clamp(front / 105)));
    if (won >= 0) { dots.forEach((q, i) => { const k = clamp((front - q.k) / 6) * (0.75 + 0.25 * Math.sin(t * 3 + i * 1.7)); glows.setColorAt(i, sky.setRGB(k, k * (i % 5 ? 0.6 : 0.9), k * (i % 5 ? 0.22 : 0.9))); }); glows.instanceColor.needsUpdate = true; }
    rings.forEach((o, i) => { const k = won < 0 ? 0 : (t - won) * 0.45 - i * 0.33; o.visible = k > 0 && k < 1; o.scale.setScalar(Math.max(0.01, k * 60)); o.material.opacity = 0.7 * (1 - clamp(k)); });
  });
}

function build(kit) {
  const { group, anim, lv } = kit, r = rng(47), add = (...o) => group.add(...o);
  city(kit);
  anim.push((t, w) => BALL.value.set(w.ball.x, w.ball.y, w.ball.z));
  const stone = [], dim = [], column = [], tile = [], wood = [], gold = [], dark = [], iron = [], stars = [], flames = [], ropes = [];
  const bx = (list, w, h, d, x, y, z, ry = 0) => list.push(at(new THREE.BoxGeometry(w, h, d).rotateY(ry), x, y, z));
  // 床を支える柱。下の町から立ち上がる
  const pier = (x, z, y, q = 0.7) => { column.push(twist(x, z, GROUND, y - 0.6, q * 1.25, q * 0.8, (y - GROUND) / 26, 6), at(new THREE.CylinderGeometry(q * 2, q * 0.8, 0.9, 12, 1, true), x, y - 0.95, z)); };
  for (const [x, z, y, q] of [[31, 31.5, 0, 0.9], [36, 31.5, 0, 0.9], [14, 30.5, 3.2, 1], [19, 30.5, 3.2, 1], [13, 20.5, 9.7, 0.9], [17, 22, 9.7, 0.9], [-6, 20, 10, 1.3], [2, 19, 10, 1.3], [-6, 5, 13.2, 1], [-18.5, 5, 16.4, 1.1], [-18.5, -1.5, 21.4, 1.2], [-32.5, -2, 21.4, 1.2], [-39, -16, 29.6, 1.5], [-35, -16, 29.6, 1.5]]) pier(x, z, y, q);

  // 地下の石室。掘った穴の底なので、まわりは土と基礎の石、奥は土の崖
  const soil = [], grass = [];
  soil.push(at(new THREE.BoxGeometry(19, 1, 13), 34.5, -1.5, 32.5), at(new THREE.BoxGeometry(19, 6.4, 2.4), 34.5, 1.2, 26.4));
  for (let i = 0; i < 40; i++) { const x = 25.5 + r() * 18, z = i < 24 ? 27.7 + r() * 0.5 : 34.6 + r() * 4, q = 0.25 + r() * 0.6; soil.push(at(new THREE.DodecahedronGeometry(q, 0).rotateY(r() * 6), x, i < 24 ? r() * 4 : -1, z)); }
  for (let x = 25.5; x < 44; x += 1.1) grass.push(at(new THREE.SphereGeometry(0.55 + r() * 0.35, 8, 5).scale(1.2, 0.5, 1.6), x, 4.4, 26.4 + r() * 0.4));
  for (let i = 0; i < 14; i++) bx(dim, 1.4, 0.7, 0.9, 26 + r() * 17, -0.75, 35 + r() * 3.4, r() * 0.6);
  const dirt = [];
  for (let i = 0; i < 130; i++) { const x = 25.5 + r() * 18, z = 34.3 + r() * 4.4; dirt.push({ p: [x, -0.94, z], s: 0.06 + r() * 0.14, e: [r() * 3, r() * 3, 0], c: ['#c8a880', '#8a6a58', '#a89a90'][i % 3] }); }
  add(many(new THREE.DodecahedronGeometry(1, 0), std({ roughness: 0.9 }), dirt));
  for (const [x, z] of [[39.6, 31], [40.4, 34.8], [28, 36]]) { wood.push(at(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 6), x, -0.2, z)); flames.push({ p: [x, 0.75, z] }); const p = halo('#ff9a40', 5, 0.22); p.position.set(x, -0.4, z); add(p); }
  // つるはし、手押し車、図面
  for (const [x, z, a] of [[39, 28.6, 0.5], [31, 35.4, 2.2]]) { wood.push(limb([x, -0.9, z], [x + Math.cos(a) * 0.9, 0.3, z + Math.sin(a) * 0.3], 0.05, 0.05, 6)); iron.push(tube([[x + Math.cos(a) * 0.9 - 0.4, 0.12, z + Math.sin(a) * 0.3], [x + Math.cos(a) * 0.9, 0.34, z + Math.sin(a) * 0.3], [x + Math.cos(a) * 0.9 + 0.4, 0.12, z + Math.sin(a) * 0.3]], 0.06, 8, 5)); }
  bx(wood, 1.3, 0.45, 0.8, 39.8, -0.4, 33, 0.3); iron.push(at(new THREE.TorusGeometry(0.3, 0.06, 6, 16), 40.6, -0.7, 33.2)); wood.push(limb([39.4, -0.4, 32.6], [38.4, -0.55, 32.3], 0.05, 0.05, 5));
  const plan = textPlate(['石の森の図面'], 2, 1.3, '#e8dcb8'); plan.rotation.set(-Math.PI / 2, 0, 0.35); plan.position.set(35.5, -0.93, 36); add(plan);
  add(joined(soil, std({ map: pic('earth'), color: '#8a6a58', roughness: 0.95 })), joined(grass, std({ color: '#3c5a50', roughness: 1 })));
  for (let x = 30; x < 38; x += 2.6) { stone.push(arch([x, 0, 28.6], [x + 2.6, 0, 28.6], 3.2, 0.24), at(new THREE.CylinderGeometry(0.3, 0.4, 1.1, 10), x, 0.55, 28.6)); bx(dim, 2.6, 1.3, 0.4, x + 1.3, 0.65, 28.2); }
  bx(stone, 2.3, 0.2, 0.9, 34, 0.1, 28.6);
  const first = textPlate(['最初の石', '一八八二'], 2, 1.5); first.position.set(34, 1.0, 28.95); add(first);
  bx(stone, 2.2, 1.7, 0.45, 34, 0.95, 28.65);
  for (const [x, z, h] of [[32.6, 29.3, 0.5], [35.4, 29.3, 0.7], [35.8, 29.3, 0.4], [29.5, 29.4, 0.6], [37.5, 33.5, 0.5], [29.4, 33.6, 0.4]]) { column.push(at(new THREE.CylinderGeometry(0.09, 0.11, h, 8), x, h / 2, z)); flames.push({ p: [x, h + 0.14, z] }); }
  const sleeper = cat(); sleeper.position.set(37.2, 0, 29.6); sleeper.rotation.y = 2.6; add(sleeper);
  anim.push((t) => { sleeper.scale.y = 1 + Math.sin(t * 1.8) * 0.05; });

  // 地下にいる間は、まわりを掘った土で埋めて、下の町を見せない
  const depth = new THREE.Group(), floor = [], rubble = [], props = [];
  floor.push(at(new THREE.BoxGeometry(46, 0.6, 34), 38, -2, 42), at(new THREE.BoxGeometry(14, 0.6, 14), 20, -2.02, 42));
  for (let i = 0; i < 220; i++) { const x = 18 + r() * 40, z = 36 + r() * 22; if (x < 43 && z < 39) continue; rubble.push({ p: [x, -1.65, z], s: 0.1 + r() * r() * 0.8, e: [r() * 3, r() * 3, 0], c: ['#7a5a48', '#5e4438', '#8a7464', '#6a6670'][i % 4] }); }
  for (let i = 0; i < 16; i++) props.push(at(new THREE.BoxGeometry(1.6, 0.7, 1).rotateY(r() * 6), 44 + r() * 8, -1.35, 24 + r() * 22));
  for (let i = 0; i < 5; i++) { const x = 45.5 + r() * 5, z = 27 + i * 4.5; props.push(at(new THREE.CylinderGeometry(0.22, 0.26, 3.2 + r() * 2, 10), x, 0, z)); }
  depth.add(joined(floor, std({ map: pic('earth'), color: '#6a5046', roughness: 1 })), many(new THREE.DodecahedronGeometry(1, 0), std({ roughness: 0.95 }), rubble), joined(props, std({ map: pic('crypt'), color: '#8a86a0', roughness: 0.9 })));
  add(depth);
  anim.push((t, w) => { depth.visible = w.ball.y < 5 && w.ball.x > 22; });

  // 馬車の現場。足場の木組み、踏み車、石材
  const scaffold = (x0, x1, z, y0, y1) => {
    for (let x = x0; x <= x1; x += 2.2) bx(wood, 0.16, y1 - y0, 0.16, x, (y0 + y1) / 2, z);
    for (let y = y0 + 1.6; y <= y1; y += 1.8) { bx(wood, x1 - x0 + 0.3, 0.12, 0.12, (x0 + x1) / 2, y, z); for (let x = x0; x < x1 - 1; x += 2.2) wood.push(limb([x, y - 1.6, z + 0.05], [x + 2.2, y, z + 0.05], 0.05, 0.05, 4)); }
  };
  scaffold(12, 21, 26.6, 0, 3); scaffold(6.6, 11, 18.4, 3.2, 13.8);
  const wheel = new THREE.Group(), rim = [];
  for (const s of [-0.35, 0.35]) rim.push(at(new THREE.TorusGeometry(1.5, 0.11, 8, 36), 0, 0, s), at(new THREE.BoxGeometry(3, 0.1, 0.1), 0, 0, s), at(new THREE.BoxGeometry(0.1, 3, 0.1), 0, 0, s));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; rim.push(at(new THREE.BoxGeometry(0.3, 0.07, 0.8).rotateZ(a + Math.PI / 2), Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0)); }
  wheel.add(joined(rim, M.wood())); wheel.position.set(11.6, 5, 27.6); wheel.rotation.y = Math.PI / 2; add(wheel);
  const runner = mouse(); runner.scale.setScalar(1.6); add(runner);
  for (const s of [-0.6, 0.6]) wood.push(limb([11.6 + s, 3.2, 28.6], [11.6 + s, 5, 27.6], 0.09, 0.09, 6), limb([11.6 + s, 3.2, 26.6], [11.6 + s, 5, 27.6], 0.09, 0.09, 6));
  const winch = kit.world.movers.find((m) => m.skin === 'winch');
  anim.push((t) => { const a = winch.s * 14 + (winch.going ? 0 : Math.sin(t * 0.8) * 0.05); wheel.children[0].rotation.z = a; runner.position.set(11.6, 3.55, 27.6); runner.rotation.y = Math.PI / 2; runner.position.y = 3.55 + Math.abs(Math.sin(t * (winch.going ? 18 : 3))) * (winch.going ? 0.12 : 0.02); });
  ropes.push(limb([11.6, 6.4, 27.6], [11.6, 14.4, 27.6], 0.035, 0.035, 4), limb([11.6, 14.4, 27.6], [14.5, 14.6, 26], 0.035, 0.035, 4));
  wood.push(limb([11.6, 5, 27.6], [11.6, 14.4, 27.6], 0.1, 0.1, 6), limb([11.2, 14.5, 27.8], [15, 14.7, 25.8], 0.14, 0.14, 8));
  gold.push(at(new THREE.TorusGeometry(0.3, 0.09, 8, 20).rotateY(-0.5), 14.5, 14.6, 26));
  for (let i = 0; i < 9; i++) bx(stone, 0.8, 0.55, 0.6, 20 - (i % 3) * 0.9 + (i > 5 ? 0.45 : 0), 3.5 + Math.floor(i / 3) * 0.56, 27.45, (i % 2) * 0.08);
  for (const [x, z] of [[12.5, 33.5], [13.4, 33.5], [12.5, 32.6]]) { wood.push(at(new THREE.CylinderGeometry(0.34, 0.34, 0.8, 12), x, 3.6, z)); dark.push(at(new THREE.TorusGeometry(0.35, 0.03, 6, 16).rotateX(Math.PI / 2), x, 3.8, z), at(new THREE.TorusGeometry(0.35, 0.03, 6, 16).rotateX(Math.PI / 2), x, 3.4, z)); }

  // 高い足場。樋を支える弧と、職人の弁当
  for (let x = 5; x < 11; x += 2) stone.push(arch([x, 5.2, 19.1], [x + 2, 5.2, 19.1], 3.6, 0.22), arch([x, 5.2, 21.9], [x + 2, 5.2, 21.9], 3.6, 0.22));
  for (let x = 5; x <= 11; x += 2) for (const z of [19.1, 21.9]) column.push(at(new THREE.CylinderGeometry(0.22, 0.34, 10.4, 10), x, 0.2, z));
  scaffold(12, 18.8, 17.6, 9.7, 15.2);
  const lunch = new THREE.Group();
  lunch.add(joined([at(new THREE.BoxGeometry(0.6, 0.28, 0.45), 0, 0.14, 0)], M.bronze()), joined([at(new THREE.SphereGeometry(0.14, 10, 8).scale(1, 0.8, 1), -0.12, 0.33, 0), at(new THREE.SphereGeometry(0.12, 10, 8), 0.16, 0.32, 0.05)], std({ color: '#e8b060', roughness: 0.8 })), joined([at(new THREE.CylinderGeometry(0.13, 0.1, 0.26, 12), 0.55, 0.13, 0.1)], std({ color: '#e8e8f8', roughness: 0.3 })));
  const steam = [0, 1, 2].map(() => { const o = halo('#ffffff', 0.3, 0.3); lunch.add(o); return o; }); lunch.position.set(17.8, 9.7, 18.7); add(lunch);
  anim.push((t) => steam.forEach((o, i) => { const k = (t * 0.45 + i / 3) % 1; o.position.set(0.55 + Math.sin(t * 2 + i * 2) * 0.08, 0.3 + k * 0.8, 0.1); o.material.opacity = 0.45 * (1 - k); o.scale.setScalar(0.2 + k * 0.5); }));

  // 石の森
  for (const [x, z] of [[3, 17], [0, 18], [-3, 16], [-8, 19]]) tree(x + 0.5, z + 0.5, 10.7, 6.2 - (x + z - 20) * 0.08, 0.42, column, stars);
  for (const [x, z] of [[3, 23], [0, 22], [-3, 22], [-6, 23]]) tree(x + 0.5, z + 0.5, 10.7, 4.2, 0.3, column, stars);
  for (const [x, z, h] of [[-9, 14.2, 7.4], [-2.5, 13.6, 8], [1.5, 13.2, 8.4], [5.5, 13.8, 7], [-9.4, 17, 7.6], [-9.4, 23, 6]]) tree(x, z, 10, h, 0.5, column, stars);
  const am = glassTex(AM, 3), pm = glassTex(PM, 4), windows = [];
  const win = (x, z, y, w, h, ry) => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); for (let i = 0; i <= 16; i++) { const k = i / 16 * 2 - 1; s.lineTo(k * w / 2, h * (1 - k * k)); }
    const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h);
    g.rotateY(ry); windows.push(at(g, x, y, z));
    const e = [Math.cos(ry) * w / 2, Math.sin(ry) * w / 2];
    stone.push(arch([x - e[0], y, z + e[1]], [x + e[0], y, z - e[1]], h, 0.17));
    bx(stone, w + 0.5, 0.25, 0.5, x, y - 0.1, z, ry);
  };
  for (const [x, h] of [[-0.6, 5], [2, 4.2], [4.2, 3.4], [-2.8, 3.8]]) win(x, 14.55, 10.3, 1.7, h, 0);
  for (const [z, h] of [[17.6, 4.6], [20.4, 5.4], [23.2, 4]]) win(-8.5, z, 10.3, 2, h, Math.PI / 2);
  const winMat = [new THREE.MeshBasicMaterial({ map: am, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ map: pm, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false })];
  add(new THREE.Mesh(mergeGeometries(windows), winMat[0])); const warm = fx(new THREE.Mesh(mergeGeometries(windows.map((g) => g.clone().translate(0.02, 0, 0.02))), winMat[1])); add(warm);
  // 床に落ちる光。柱の台を避けて、堂の床いっぱいに敷く
  const pools = [lightTex(AM, 11), lightTex(PM, 12)].map((map, i) => {
    const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(13, 9.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.9, depthWrite: false }))); o.position.set(-1.5, 10.02 + i * 0.004, 20); add(o); return o;
  });
  const shafts = [];
  for (const [x, z, h] of [[-5.5, 18, 8], [-2, 20.5, 7], [1.2, 17.5, 7.5], [-4, 23, 6], [3.5, 20, 5.5]]) {
    const m = new THREE.MeshBasicMaterial({ color: AM[0], transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const o = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.9, h, 16, 1, true), m)); o.position.set(x - 1.4, 10 + h * 0.46, z - 1.4); o.quaternion.setFromUnitVectors(UP, V3(-0.32, 0.9, -0.32).normalize()); add(o); shafts.push(o);
  }
  const tint = halo(AM[0], 2.2, 0); add(tint);
  const colA = new THREE.Color(), colB = new THREE.Color(); let dusk = 0;
  anim.push((t, w) => {
    const b = w.ball, inside = b.y > 9.8 && b.y < 12 && b.x > -8 && b.x < 5 && b.z > 14.8 && b.z < 25;
    // 堂の半ばを越えると、朝の光が夕の光に替わる
    const want = b.y > 12 || (b.y > 9.8 && b.x < -1.2) ? 1 : 0; dusk += (want - dusk) * 0.04;
    pools[0].material.opacity = 0.9 * (1 - dusk); pools[1].material.opacity = 0.9 * dusk; winMat[1].opacity = dusk;
    pools.forEach((o) => { o.position.x = -1.5 + Math.sin(t * 0.21) * 0.18; o.position.z = 20 + Math.cos(t * 0.17) * 0.18; });
    colA.set(AM[0]).lerp(colB.set(PM[1]), dusk); shafts.forEach((o, i) => { o.material.color.copy(colA); o.material.opacity = 0.09 + 0.04 * Math.sin(t * 0.8 + i * 1.7); });
    const hues = dusk < 0.5 ? AM : PM, k = (b.x * 0.9 + b.z * 0.7) % hues.length, i = Math.floor((k + hues.length) % hues.length);
    tint.material.color.lerp(colB.set(hues[i]), 0.12); tint.material.opacity += ((inside ? 0.55 : 0) - tint.material.opacity) * 0.1; tint.position.set(b.x - 0.3, b.y - 0.1, b.z - 0.3);
  });

  // ねじれた階段の塔。階段の奥に弧、踊り場の角にねじれ柱と砕きタイルの帽子
  const cap = (x, z, y, q) => { const prof = [[q, 0], [q * 1.15, q * 0.5], [q * 0.7, q * 1.6], [q * 0.3, q * 2.6], [0.04, q * 3.2]].map(([a, b]) => new THREE.Vector2(a, b)); tile.push(at(new THREE.LatheGeometry(prof, 12), x, y, z)); gold.push(at(new THREE.SphereGeometry(q * 0.2, 8, 6), x, y + q * 3.3, z)); };
  const turret = (x, z, y0, y1, q) => { column.push(twist(x, z, y0, y1, q, q * 0.72, 0.6, 5)); cap(x, z, y1, q * 0.95); };
  for (const [x, z, y] of [[-9.6, 1.6, 17.6], [-3, 1.6, 16], [-9.6, 8.4, 15.4], [-22.6, 1.6, 20.4], [-22.6, 8.6, 18.6], [-15, 1.4, 20]]) turret(x, z, GROUND, y, 0.55);
  for (let k = 0; k < 3; k++) stone.push(arch([-7.9, 8.6 + k * 1.15, 14.6 - k * 2.6], [-7.9, 9.4 + k * 1.15, 12 - k * 2.6], 2.8, 0.2));
  for (let k = 0; k < 3; k++) stone.push(arch([-9 - k * 2.3, 11.8 + k * 1.1, 3.5], [-11.3 - k * 2.3, 12.6 + k * 1.1, 3.5], 3, 0.2));
  const sn = snail(); sn.position.set(-20.8, 16.4, 7.4); add(sn);
  anim.push((t) => { sn.position.x = -20.8 + Math.sin(t * 0.09) * 1.2; });

  // 雲の上。足場の下を流れる雲、鳩の巣
  const puffs = [];
  for (let c = 0; c < 46; c++) {
    const x = -52 + r() * 46, z = -22 + r() * 30, y = 13 + r() * 5.5;
    if (x > -25 && z > 0) continue;
    for (let i = 0; i < 5; i++) puffs.push({ p: [x + (r() - 0.5) * 2.6, y + r() * 0.5, z + (r() - 0.5) * 2.2], s: [0.7 + r() * 0.8, 0.45 + r() * 0.4, 0.7 + r() * 0.8] });
  }
  const clouds = many(new THREE.IcosahedronGeometry(1, 2), M.cloud(), puffs, false); add(clouds);
  anim.push((t) => { clouds.position.x = Math.sin(t * 0.05) * 2; });
  // 雲の段にいる間だけ、足場の下を雲の海にして町を隠す
  const sea = [];
  for (let i = 0; i < 300; i++) { const x = -80 + r() * 72, z = -48 + r() * 76, w = 7 + r() * 8; sea.push({ p: [x, 9 + r() * 4, z], s: [w, 1, w], c: ['#fff4f0', '#e8d0e4', '#f8d8d0', '#d0c4e8'][Math.floor(r() * 4)] }); }
  const seaMat = new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, opacity: 0, depthWrite: false });
  const ocean = fx(many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), seaMat, sea, false)); add(ocean);
  anim.push((t, w) => {
    const y = w.ball.y;
    seaMat.opacity = 0.85 * clamp((y - 15.5) / 3) * (1 - clamp((y - 25) / 3.5));
    ocean.visible = seaMat.opacity > 0.01; ocean.position.x = Math.sin(t * 0.07) * 3;
  });
  const nest = new THREE.Group();
  nest.add(joined([0, 1, 2].map((i) => at(new THREE.TorusGeometry(0.45 - i * 0.03, 0.09, 6, 20).rotateX(Math.PI / 2 + (i - 1) * 0.1), 0, 0.08 + i * 0.07, 0)), M.rope()), joined([at(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 1.25, 1), -0.1, 0.18, 0.05), at(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 1.25, 1), 0.12, 0.18, -0.05)], std({ color: '#fff8e8', roughness: 0.4 })));
  nest.position.set(-35.4, 21.4, -5.4); add(nest);
  const birds = [[-35.4, 21.4, -4.6], [-21, 21.4, -4.6], [-15.4, 16.4, 7.5]].map(([x, y, z], i) => { const b = pigeon(); b.position.set(x, y, z); b.rotation.y = i * 2 + 0.4; add(b); return b; });
  anim.push((t) => birds.forEach((b, i) => { b.rotation.z = Math.max(0, Math.sin(t * 2.3 + i * 2)) * -0.25; }));
  scaffold(-36, -29.4, -6.6, 21.4, 25); scaffold(-22, -15.4, -5.6, 21.4, 24.2);
  // 帆布の橋を吊る柱と綱
  for (const x of [-21.9, -29.1]) for (const z of [-3.4, 0.4]) { bx(wood, 0.24, 3, 0.24, x, 22.6, z); gold.push(at(new THREE.SphereGeometry(0.18, 10, 8), x, 24.2, z)); }
  for (const z of [-3.4, 0.4]) ropes.push(tube([[-21.9, 24, z], [-25.5, 22.4, z], [-29.1, 24, z]], 0.05, 24, 5));

  const helmet = [], crate = [];
  for (const [x, y, z] of [[-35.6, 21.4, 1.5], [-15.6, 21.4, -4.4], [-33.4, 29.6, -18.6]]) helmet.push(at(new THREE.SphereGeometry(0.24, 12, 8, 0, TAU, 0, Math.PI / 2), x, y + 0.04, z), at(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 14), x, y + 0.05, z));
  for (const [x, y, z] of [[-15.6, 21.4, 1.4], [-16.3, 21.4, 1.5], [-15.7, 21.4, 0.6], [-30, 21.4, -5.4], [-29.9, 21.4, 1.4], [-40.4, 29.6, -18.4]]) { crate.push(at(new THREE.BoxGeometry(0.62, 0.5, 0.62), x, y + 0.25, z)); dark.push(at(new THREE.BoxGeometry(0.66, 0.07, 0.66), x, y + 0.36, z)); }
  add(joined(helmet, std({ color: '#ffd020', roughness: 0.25 })), joined(crate, std({ color: '#3890c8', roughness: 0.4 })));
  for (const [x, y, z] of [[-35.6, 21.4, -5.6], [-15.6, 21.4, 1.6], [-22, 16.4, 7.6]]) { dark.push(at(new THREE.CylinderGeometry(0.05, 0.07, 1.8, 6), x, y + 0.9, z)); bx(gold, 0.45, 0.28, 0.14, x, y + 1.85, z, Math.PI / 4); const h = halo('#e0f0ff', 1.8, 0.45); h.position.set(x + 0.1, y + 1.85, z + 0.1); add(h); }

  // 新しい起重機。格子の塔と長い腕
  const lattice = (x, z, y0, y1, q) => {
    for (const i of [-1, 1]) for (const j of [-1, 1]) bx(iron, 0.14, y1 - y0, 0.14, x + i * q, (y0 + y1) / 2, z + j * q);
    for (let y = y0; y < y1 - 1.4; y += 1.5) for (const s of [-1, 1]) iron.push(limb([x - q, y, z + s * q], [x + q, y + 1.5, z + s * q], 0.05, 0.05, 4), limb([x + s * q, y, z - q], [x + s * q, y + 1.5, z + q], 0.05, 0.05, 4));
  };
  lattice(-41.6, -7, GROUND, 36, 0.6);
  for (const y of [34.6, 35.6]) bx(iron, 9, 0.12, 0.12, -37.4, y, -7);
  for (let x = -41.6; x < -33.4; x += 1) iron.push(limb([x, 34.6, -7], [x + 0.5, 35.6, -7], 0.04, 0.04, 4), limb([x + 0.5, 35.6, -7], [x + 1, 34.6, -7], 0.04, 0.04, 4));
  iron.push(limb([-37.02, 34.6, -13.5], [-37.02, 34.6, -1], 0.12, 0.12, 6), limb([-41.6, 37.6, -7], [-37.02, 34.6, -12], 0.04, 0.04, 4), limb([-41.6, 37.6, -7], [-37.02, 34.6, -2], 0.04, 0.04, 4));
  bx(iron, 0.14, 2, 0.14, -41.6, 36.8, -7);
  const beacon = halo('#ff5040', 1.6, 0.8); beacon.position.set(-41.6, 38, -7); add(beacon);
  anim.push((t) => { beacon.material.opacity = 0.25 + 0.6 * Math.max(0, Math.sin(t * 3)); });

  // 頂。奥に 4 本の尖塔と弧、中央に星の灯
  const spire = (x, z, h, q) => {
    const prof = [...Array(25)].map((_, i) => { const k = i / 24; return new THREE.Vector2(q * (1 - k * k) * (1 + 0.07 * Math.sin(k * 40)) + 0.06, k * h); });
    column.push(at(new THREE.LatheGeometry(prof, 16), x, 27, z), at(new THREE.CylinderGeometry(q * 1.02, q * 0.8, 27 - GROUND, 16, 1, true), x, (27 + GROUND) / 2, z));
    for (let i = 3; i < 15; i += 2) { const k = i / 24, rr = q * (1 - k * k) + 0.09; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + i * 0.3; dark.push(at(new THREE.BoxGeometry(0.16, 0.45, 0.06).rotateY(Math.PI / 2 - a), x + Math.cos(a) * rr, 27 + k * h, z + Math.sin(a) * rr)); } }
    cap(x, z, 27 + h - 0.6, 0.32); const g = halo('#ffe8b0', 1.6, 0.35); g.position.set(x, 27 + h + 0.5, z); add(g);
  };
  spire(-42.6, -16.6, 10, 1.2); spire(-42, -20.6, 13, 1.4); spire(-37.8, -21.2, 11.4, 1.25); spire(-33.4, -21, 8, 1);
  stone.push(arch([-41.5, 29.6, -19.3], [-33.5, 29.6, -19.3], 4.4, 0.26), arch([-41.3, 29.6, -19], [-41.3, 29.6, -13.4], 3, 0.2));
  const year = textPlate(['二〇二六'], 2.4, 0.8, '#e8e0c8', '#4a3818'); year.position.set(-37.5, 31.4, -19.05); add(year);
  const star = new THREE.Group(), glass = std({ color: '#d8f0ff', emissive: lin('#80c0ff'), emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.3, flatShading: true });
  star.add(shade(new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), glass)));
  const rays = []; for (const d of [[1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, -1]]) rays.push(limb([0, 0, 0], d.map((q) => q * 0.72), 0.2, 0.01, 4));
  star.add(joined(rays, glass, false)); star.position.set(-39.4, 32.2, -19.5); add(star);
  const bloom = halo('#fff0c0', 6, 0.35); bloom.position.copy(star.position); add(bloom);
  const beams = [...Array(8)].map((_, i) => { const o = fx(new THREE.Mesh(new THREE.ConeGeometry(1.1, 26, 12, 1, true).translate(0, -13, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ['#ffd070', '#80c8ff', '#ff90a0', '#90f0c0'][i % 4], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); o.position.copy(star.position); add(o); return o; });
  let lit = -1;
  anim.push((t, w) => {
    if (w.done && lit < 0) lit = t; if (!w.done) lit = -1;
    const k = lit < 0 ? 0 : smooth((t - lit) / 1.6);
    star.rotation.y = t * 0.6; glass.emissiveIntensity = 0.5 + k * 2.8; bloom.material.opacity = 0.35 + k * 0.55; bloom.scale.setScalar(6 + k * 10);
    beams.forEach((o, i) => { o.visible = k > 0; o.rotation.set(0.25 + 0.2 * Math.sin(t + i), i / 8 * TAU + t * 0.25, 0, 'YXZ'); o.material.opacity = 0.16 * k; });
  });

  // 炎と、柱の先の星
  add(many(new THREE.ConeGeometry(0.07, 0.24, 8), M.candle(), flames, false));
  const glows = flames.map((f) => { const o = halo('#ff9030', 1.4, 0.6); o.position.set(...f.p); add(o); return o; });
  anim.push((t) => glows.forEach((o, i) => { o.material.opacity = 0.5 + 0.14 * Math.sin(t * 9 + i * 2.1); }));
  const petal = new THREE.OctahedronGeometry(1, 0).scale(1.15, 0.42, 0.34), flower = mergeGeometries([0, 1, 2, 3].map((i) => petal.clone().rotateY(i * Math.PI / 4)));
  add(many(flower, seeThrough(std({ color: '#d8d0c0', emissive: lin('#806850'), emissiveIntensity: 0.18, roughness: 0.3, flatShading: true })), stars));
  add(joined(stone, M.stone()), joined(dim, M.dim()), joined(column, M.column()), joined(tile, M.tile()), joined(wood, M.wood()), joined(gold, M.gold()), joined(dark, M.dark()), joined(iron, M.iron()), joined(ropes, M.rope(), false));
}

// 中間点は年号の札と灯り
function check(c, i) {
  const g = new THREE.Group(), x = c.x + 0.2, z = c.z + 0.2, lamp = std({ color: '#504838', emissive: lin('#ffc860'), emissiveIntensity: 0 });
  g.add(joined([at(new THREE.CylinderGeometry(0.05, 0.08, 1.2, 8), x, c.h + 0.6, z)], M.dark()));
  const plate = textPlate([YEARS[i] || ''], 1.6, 0.52); plate.position.set(x + 0.06, c.h + 0.92, z + 0.06); plate.rotation.y = Math.PI / 4;
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lamp); bulb.position.set(x, c.h + 1.36, z);
  const glow = halo('#ffc860', 1.6, 0); glow.position.copy(bulb.position); g.add(plate, bulb, glow);
  let k = 0; const anim = (t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = k * 3; glow.material.opacity = k * 0.7; bulb.rotation.y = t; };
  return { g, anim };
}

function goal(G, kit) {
  const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
  const seat = [1.35, 1.05].map((q, i) => at(new THREE.TorusGeometry(q, 0.09 - i * 0.02, 8, 48).rotateX(Math.PI / 2), 0, 0.06, 0));
  g.add(joined(seat, M.gold()));
  const petals = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; petals.push({ p: [Math.cos(a) * 1.55, 0.2, Math.sin(a) * 1.55], s: [0.16, 0.36, 0.16], c: [...AM, ...PM][i % 10] }); }
  g.add(many(new THREE.OctahedronGeometry(1, 0), std({ roughness: 0.1, emissive: lin('#ffffff'), emissiveIntensity: 0.2 }), petals));
  const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0b0' }))); g.add(ring);
  const glow = halo('#ffe0a0', 3, 0.45); glow.position.y = 0.3; g.add(glow);
  g.position.set(x, G.h, z);
  kit.anim.push((t, w) => { ring.position.y = w.done ? 0.1 : 0.45 + 0.25 * Math.sin(t * 2.4); glow.scale.setScalar((w.done ? 7 : 3) + 0.3 * Math.sin(t * 3)); });
  return g;
}

// 高さで時刻が進む [高さ, 空気の色, 日の色, 日の強さ, まわりの明るさ, 遠さ]
const DAY = [[0, '#1c2444', '#8090d0', 1.3, 0.45, 48], [3, '#c8b0b0', '#ffd8b0', 2.7, 0.75, 62], [10, '#a8c8e8', '#fff4e0', 3, 0.85, 70], [15, '#e8b090', '#ffb070', 2.8, 0.75, 70], [21, '#8a78b0', '#ffa890', 2.3, 0.7, 72], [30, '#223060', '#a0b8ff', 1.7, 0.6, 90]]
  .map(([y, air, sun, p, env, far]) => ({ y, air: new THREE.Color(air), sun: new THREE.Color(sun), p, env, far }));
const air = new THREE.Color(), light = new THREE.Color();
function mood(t, w, { sun, haze, scene, bloom, ball }) {
  const b = w.ball;
  const y = Math.min(30, Math.max(0, b.lastY ?? b.y));
  let i = 1; while (i < DAY.length - 1 && DAY[i].y < y) i++;
  const p = DAY[i - 1], q = DAY[i], k = smooth((y - p.y) / (q.y - p.y));
  haze.color.lerp(air.copy(p.air).lerp(q.air, k), 0.05); haze.near = 22; haze.far += (p.far + (q.far - p.far) * k - haze.far) * 0.05;
  sun.color.lerp(light.copy(p.sun).lerp(q.sun, k), 0.05); sun.intensity += (p.p + (q.p - p.p) * k - sun.intensity) * 0.05;
  if (scene) scene.environmentIntensity = p.env + (q.env - p.env) * k;
  if (bloom) bloom.strength = w.done ? 0.7 : 0.35;
}

export default {
  ground: GROUND, dust: [0.1, 0.06, '#ffe8c0'],
  floor: { main: ['#ffffff', '#d8dcea'], parlor: ['#ffffff', '#e8dccc'], station: ['#ffffff', '#e8dccc'], bed: ['#ffffff', '#e0ecec'], fair: ['#ffffff', '#e4e4ee'], tower: ['#ffffff', '#ece4dc'], sweets: ['#ffffff', '#dce0f4'], court: ['#ffffff', '#dce4f8'], wall: ['#ffffff', '#ece8e0'], cloth: ['#ffffff', '#ffffff'] },
  trim: { color: '#e8c478', metalness: 0.8, roughness: 0.3 }, rail: { color: '#c89858', metalness: 0.7, roughness: 0.35 }, skirt: 0.9,
  mat: (n) => (FLOORS[n] || FLOORS.main)(),
  side: () => M.side(),
  sheet(s, kit) { return sheetMesh(s, FLOORS.cloth(), FLOORS.cloth(), kit.anim, 0.16); },
  mover,
  goal,
  check(c, i, kit) { const { g, anim } = check(c, i); kit.anim.push(anim); return g; },
  sky(g, W, H, r, glow) {
    for (let i = 0; i < 40; i++) glow(r() * W, r() * H, 50 + r() * 170, ['220,230,255', '140,160,230', '255,200,190', '90,120,200'][i % 4], 0.08 + r() * 0.14);
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 160; i++) g.fillRect(r() * W, r() * H * 0.4, 1 + r() * 2, 1 + r() * 2);
  },
  build,
  mood,
};
