// 壁紙の奥の庭の見た目。模様は「線の版」と「色の版(緑・赤・黄)」の2枚で描き、
// 色は版の台から波のように広がって1色ずつ乗る。
import * as THREE from 'three';
import { phys, lin, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PAPER = '#e9dfc6', INDIGO = '#22345c', INK = '#2c4070', CREAM = '#e6d9b8';
const SAGE = '#7f9a72', SAGE2 = '#5f7d62', RED = '#a34a3f', OCHRE = '#c79a46';
const PADS = [[11.8, 10.5, 3.5], [25.2, 8.45, 14], [32.8, 8.2, 14], [44, 6.2, 23]];
const PAD_INK = [INDIGO, SAGE, RED, OCHRE];
const TAU = Math.PI * 2;

// 版の広がり。4色で同じ uniform を全部の素材が共有する
const U = {
  uR: { value: new THREE.Vector4(-9, -9, -9, -9) },
  uC: { value: PADS.map((p) => new THREE.Vector2(p[0], p[2])) },
  uInv: { value: new THREE.Matrix4() }, // 盤は玉を中心に動くので、面の座標に戻して測る
};

/* ---------- 版を彫る ---------- */

// draw(ink, line) に線の版(黒)と色の版(R=緑, G=赤, B=黄)を渡し、端がつながるよう 9 回ずらして刷る
function plates(size, draw) {
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const mc = make(), lc = make(), m = mc.getContext('2d'), l = lc.getContext('2d');
  m.fillStyle = '#000'; m.fillRect(0, 0, size, size); l.fillStyle = '#fff'; l.fillRect(0, 0, size, size);
  for (const g of [m, l]) { g.lineCap = g.lineJoin = 'round'; }
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const g of [m, l]) { g.save(); g.translate(i * size, j * size); g.strokeStyle = g.fillStyle = '#000'; }
    draw(m, l, size, rng(97));
    for (const g of [m, l]) g.restore();
  }
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  return { mask: tex(mc), line: tex(lc) };
}

const G = '#ff0000', R = '#00ff00', Y = '#0000ff';

function leafPath(g, x, y, a, len, wid) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u * len - s * v * wid, y + s * u * len + c * v * wid];
  g.beginPath(); g.moveTo(x, y);
  g.bezierCurveTo(...at(0.2, 0.9), ...at(0.65, 0.75), ...at(1, 0));
  g.bezierCurveTo(...at(0.65, -0.55), ...at(0.3, -0.9), x, y);
  g.closePath();
  return at;
}

function leaf(m, l, x, y, a, len, wid, ink = G, lw = 3.5) {
  const at = leafPath(m, x, y, a, len, wid); m.fillStyle = ink; m.fill();
  leafPath(l, x, y, a, len, wid); l.lineWidth = lw; l.stroke();
  l.lineWidth = lw * 0.6; l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(...at(0.5, 0.12), ...at(0.88, 0)); l.stroke();
  for (const u of [0.22, 0.4, 0.58]) for (const v of [-1, 1]) { l.beginPath(); l.moveTo(...at(u, 0.02)); l.quadraticCurveTo(...at(u + 0.12, 0.22 * v), ...at(u + 0.2, 0.48 * v)); l.stroke(); }
}

function berry(m, l, x, y, r, ink = R) {
  m.fillStyle = ink; m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill();
  l.lineWidth = 2; l.beginPath(); l.arc(x, y, r, 0, TAU); l.stroke(); l.beginPath(); l.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, TAU); l.stroke();
}

function flower(m, l, x, y, r, n, ink = R) {
  for (let i = 0; i < n; i++) leaf(m, l, x, y, i / n * TAU, r, r * 0.55, ink, 2);
  berry(m, l, x, y, r * 0.26, Y);
}

function dots(m, l, s, r, n, rad) {
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s;
    m.fillStyle = Y; m.beginPath(); m.arc(x, y, rad, 0, TAU); m.fill();
    l.beginPath(); l.arc(x, y, rad * 0.45, 0, TAU); l.fill();
  }
}

function stem(m, l, pts, w) {
  const path = (g) => { g.beginPath(); g.moveTo(...pts[0]); g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); };
  path(l); l.lineWidth = w + 5; l.stroke();
  l.save(); l.strokeStyle = '#fff'; path(l); l.lineWidth = w; l.stroke(); l.restore();
  path(m); m.strokeStyle = G; m.lineWidth = w; m.stroke();
}

function bird(m, l, x, y, k, dir) {
  const p = (u, v) => [x + u * k * dir, y + v * k];
  const body = (g) => { g.beginPath(); g.moveTo(...p(1.1, -0.45)); g.bezierCurveTo(...p(0.9, -1), ...p(0.2, -0.9), ...p(0.1, -0.35)); g.bezierCurveTo(...p(-0.6, -0.4), ...p(-1.2, 0.1), ...p(-1.9, 0.75)); g.bezierCurveTo(...p(-1, 0.55), ...p(-0.4, 0.8), ...p(0.3, 0.55)); g.bezierCurveTo(...p(0.9, 0.35), ...p(1, 0), ...p(1.1, -0.45)); g.closePath(); };
  body(m); m.fillStyle = Y; m.fill(); body(l); l.lineWidth = 3; l.stroke();
  leaf(m, l, ...p(0.35, 0), dir > 0 ? 2.75 : 0.39, k * 1.2, k * 0.55, R, 2);
  l.beginPath(); l.arc(...p(0.72, -0.55), k * 0.08, 0, TAU); l.fill();
  l.beginPath(); l.moveTo(...p(1.1, -0.52)); l.lineTo(...p(1.45, -0.42)); l.lineTo(...p(1.08, -0.34)); l.stroke();
}

/* 壁紙: まん中の軸で左右が鏡になる */
const wallPlates = () => plates(1024, (m, l, s, r) => {
  dots(m, l, s, r, 320, 5);
  for (const d of [1, -1]) {
    const X = (x) => s / 2 + d * x, A = (a) => (d > 0 ? a : Math.PI - a);
    stem(m, l, [[X(60), s], [X(420), s * 0.78], [X(-40), s * 0.4], [X(230), 0]], 20);
    stem(m, l, [[X(170), s * 0.66], [X(330), s * 0.56], [X(470), s * 0.66], [X(430), s * 0.78]], 11);
    for (const [x, y, a, len] of [[120, 900, -2.4, 150], [210, 830, -0.2, 190], [260, 720, -2.9, 170], [150, 560, 3.6, 180], [130, 500, -0.7, 210], [110, 360, 3.5, 170], [130, 270, -0.3, 180], [200, 80, 2.6, 160], [240, 60, 0.6, 170], [330, 600, -1.2, 130], [440, 700, 0.4, 120]]) leaf(m, l, X(x), y, A(a), len, len * 0.3);
    flower(m, l, X(410), 800, 74, 7);
    flower(m, l, X(330), 250, 92, 8);
    for (const [x, y] of [[300, 420], [340, 440], [318, 470], [70, 700], [100, 725], [66, 745]]) berry(m, l, X(x), y, 21);
    bird(m, l, X(150), 160, 48, -d);
  }
});

const laidLines = (l, s, n) => { l.lineWidth = 1; l.globalAlpha = 0.25; for (let i = 0; i < n; i++) { l.beginPath(); l.moveTo(0, (i + 0.5) * s / n); l.lineTo(s, (i + 0.5) * s / n); l.stroke(); } l.globalAlpha = 1; };

/* 道。まん中は静かにして、玉が紛れないようにする */
const ROAD = {
  table: (m, l, s, r) => {
    for (let i = 0; i < 4; i++) { const y = i * s / 4; l.lineWidth = 5; l.beginPath(); l.moveTo(0, y); l.lineTo(s, y); l.stroke();
      l.lineWidth = 2; for (let j = 1; j < 6; j++) { l.beginPath(); l.moveTo(0, y + j * s / 24); l.bezierCurveTo(s * 0.3, y + j * s / 24 + r() * 16 - 8, s * 0.6, y + j * s / 24 + r() * 16 - 8, s, y + j * s / 24); l.stroke(); } }
  },
  floor: (m, l, s) => {
    laidLines(l, s, 40);
    for (const [x, y] of [[s * 0.25, s * 0.25], [s * 0.75, s * 0.75]]) { l.globalAlpha = 0.55; flower(m, l, x, y, 34, 6, Y); l.globalAlpha = 1; }
  },
  lawn: (m, l, s, r) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = (i + 0.25 + (j % 2) * 0.5) * s / 4, y = (j + 0.5) * s / 4;
      for (const a of [-2.3, -1.57, -0.84]) leaf(m, l, x, y, a, 40, 11, G, 1.5);
    }
    dots(m, l, s, r, 60, 3);
  },
  petal: (m, l, s, r) => {
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) { l.globalAlpha = 0.8; flower(m, l, x * s, y * s, 62, 5, R); l.globalAlpha = 1; }
    for (const [x, y] of [[0.75, 0.22], [0.25, 0.72]]) for (const a of [0.6, 3.7]) leaf(m, l, x * s, y * s, a, 64, 18);
    dots(m, l, s, r, 70, 3);
  },
  nest: (m, l, s, r) => {
    for (let i = 0; i < 170; i++) {
      const x = r() * s, y = r() * s, a = r() * TAU, len = 50 + r() * 60;
      for (const g of [m, l]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * len * 0.6, y + Math.sin(a + 0.5) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len); }
      m.strokeStyle = i % 3 ? G : Y; m.lineWidth = 11; m.stroke(); l.lineWidth = 1.6; l.stroke();
    }
  },
  cloth: (m, l, s) => {
    const n = 16, d = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { l.lineWidth = 1.2; l.globalAlpha = 0.45; l.beginPath(); if ((i + j) % 2) { l.moveTo(i * d + 4, j * d + d / 2); l.lineTo((i + 1) * d - 4, j * d + d / 2); } else { l.moveTo(i * d + d / 2, j * d + 4); l.lineTo(i * d + d / 2, (j + 1) * d - 4); } l.stroke(); l.globalAlpha = 1; }
    for (const y of [0.08, 0.92]) { m.fillStyle = R; m.fillRect(0, y * s - 14, s, 28); l.lineWidth = 2; for (let i = 0; i < 16; i++) { l.beginPath(); l.moveTo(i * d, y * s); l.lineTo(i * d + d / 2, y * s - 12); l.lineTo(i * d + d, y * s); l.lineTo(i * d + d / 2, y * s + 12); l.closePath(); l.stroke(); } }
  },
  bed: (m, l, s, r) => {
    for (let i = 0; i < 3; i++) { l.lineWidth = 4; l.beginPath(); l.moveTo(i * s / 3, 0); l.lineTo(i * s / 3, s); l.stroke(); l.lineWidth = 1.4; for (let j = 1; j < 5; j++) { const x = i * s / 3 + j * s / 15; l.beginPath(); l.moveTo(x, 0); l.bezierCurveTo(x + r() * 14 - 7, s * 0.3, x + r() * 14 - 7, s * 0.6, x, s); l.stroke(); } }
  },
  // つるの道: まん中に細い茎、両脇へ葉が交互に出る (v=0 は画像の上下の端)
  vine: (m, l, s) => {
    stem(m, l, [[0, 0], [s * 0.3, s * 0.06], [s * 0.7, -s * 0.06], [s, 0]], 12);
    for (let i = 0; i < 4; i++) { const x = (i + 0.2) * s / 4, up = i % 2 ? 1 : -1; leaf(m, l, x, 0, up * 0.75, 130, 34); berry(m, l, x + 70, up * s * 0.19, 9, Y); }
  },
  // 葉の道: 大きな一枚の葉脈
  leaf: (m, l, s) => {
    m.fillStyle = G; m.fillRect(0, 0, s, s);
    l.lineWidth = 7; l.beginPath(); l.moveTo(0, 0); l.lineTo(s, 0); l.stroke();
    for (let i = 0; i < 5; i++) for (const v of [-1, 1]) { const x = i * s / 5; l.lineWidth = 2.5; l.beginPath(); l.moveTo(x, 0); l.quadraticCurveTo(x + s * 0.1, v * s * 0.06, x + s * 0.17, v * s * 0.22); l.stroke(); }
    for (let i = 0; i < 90; i++) { l.beginPath(); l.arc((i * 137) % s, (i * 71) % s, 2.2, 0, TAU); l.fill(); }
  },
  warp: (m, l, s) => {
    for (let i = 0; i < 16; i++) { const y = i * s / 16; m.fillStyle = [R, Y, '#000', Y][i % 4]; m.fillRect(0, y, s, s / 16); l.lineWidth = 3; l.beginPath(); l.moveTo(0, y); l.lineTo(s, y); l.stroke(); }
  },
};

/* ---------- 版を刷る素材 ---------- */

// base = 藍の版を刷ったあとの地の色。green/red/yellow はその版の色。done: 最初から刷り上がり
function printMat(plate, { base, green = SAGE, red = RED, yellow = OCHRE, line = INK, paper = PAPER, done = false, rough = 0.85, side = THREE.FrontSide, vertexColors = true, shift = 0.004, zone = 0 }) {
  const m = new THREE.MeshStandardMaterial({ map: plate.mask, roughness: rough, side, vertexColors });
  const u = {
    uLine: { value: plate.line }, uPaper: { value: lin(paper) }, uBase: { value: lin(base) }, uG: { value: lin(green) }, uRd: { value: lin(red) }, uY: { value: lin(yellow) },
    uInk0: { value: lin(INK) }, uInk1: { value: lin(line) }, uDone: { value: done ? 1 : 0 }, uShift: { value: shift }, uZone: { value: zone }, uSeason: { value: (zone === 2 ? TINTS : GROUNDS).map(lin) },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nuniform mat4 uInv;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 gp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ngp = instanceMatrix * gp;\n#endif\nvGround = (uInv * modelMatrix * gp).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vGround;
uniform sampler2D uLine; uniform vec3 uPaper, uBase, uG, uRd, uY, uInk0, uInk1; uniform vec4 uR; uniform vec2 uC[4]; uniform float uDone, uShift; uniform int uZone; uniform vec3 uSeason[5];`)
      .replace('#include <map_fragment>', `
float wob = sin(vGround.x * 3.1 + vGround.y * 1.7) * 0.22 + sin(vGround.y * 5.3 - vGround.x * 2.2) * 0.12;
vec4 d = vec4(distance(vGround, uC[0]), distance(vGround, uC[1]), distance(vGround, uC[2]), distance(vGround, uC[3])) + wob;
vec4 a = max(smoothstep(vec4(0.12), vec4(-0.12), d - uR), vec4(uDone));
vec3 ink = vec3(texture2D(map, vMapUv + vec2(uShift, 0.0)).r, texture2D(map, vMapUv - vec2(0.0, uShift)).g, texture2D(map, vMapUv + vec2(-uShift, uShift)).b);
float z = vGround.x + vGround.y;
vec3 season = mix(uSeason[0], uSeason[1], smoothstep(22.0, 36.0, z));
season = mix(season, uSeason[2], smoothstep(43.0, 52.0, z));
season = mix(season, uSeason[3], smoothstep(58.0, 68.0, z));
season = mix(season, uSeason[4], smoothstep(86.0, 101.0, z));
vec3 col = mix(uPaper, uZone == 1 ? season : uBase, a.x);
col = mix(col, uG, ink.r * a.y);
col = mix(col, uRd, ink.g * a.z);
col = mix(col, uY, ink.b * a.w);
float ln = clamp((1.0 - texture2D(uLine, vMapUv).r) * mix(1.7, 1.0, a.x), 0.0, 1.0);
col = mix(col, mix(uInk0, uInk1, a.x), ln * 0.9);
vec4 rim = exp(-pow(abs(d - uR) * 2.2, vec4(2.0))) * step(vec4(0.0), uR) * (1.0 - step(vec4(40.0), uR)) * (1.0 - uDone);
col += rim.x * vec3(0.10, 0.16, 0.45) + rim.y * vec3(0.3, 0.45, 0.2) + rim.z * vec3(0.55, 0.16, 0.1) + rim.w * vec3(0.55, 0.38, 0.08);
if (uZone == 2) col *= mix(vec3(1.0), season * 2.0, a.x);
col *= 0.94 + 0.06 * sin(vGround.x * 23.0) * sin(vGround.y * 19.0);
diffuseColor.rgb *= col;`);
  };
  m.customProgramCacheKey = () => 'kabe-print';
  return m;
}

// 冬・春・夏・秋・朝の地の色と、葉の色味(0.5 が変えない)
const GROUNDS = ['#1f2f54', '#4f7f6c', '#24573f', '#3a1c2c', '#93aab4'];
const TINTS = ['#bcbcbc', '#d6e6a8', '#b4d4b4', '#e6a488', '#e8e2c0'];

let PL = null;
const plate = (k) => ((PL ||= {})[k] ||= k === 'wall' ? wallPlates() : plates(512, ROAD[k]));

const LOOK = {
  main: ['floor', { base: CREAM }],
  table: ['table', { base: '#a8744a', line: '#4a2c1c', paper: '#b8865a', done: true, rough: 0.5 }],
  lawn: ['lawn', { base: '#d8d6ac' }],
  petal: ['petal', { base: '#e3cdb0', red: '#c0705c' }],
  nest: ['nest', { base: '#8a6842', line: '#2a1c14', yellow: '#d8b36a', green: '#c9a666' }],
  cloth: ['cloth', { base: '#dcc9a6' }],
  bed: ['bed', { base: '#c59a6e', line: '#5a3a26', paper: '#d9c4a0', done: true, rough: 0.55 }],
  vine: ['vine', { base: '#d9d0a6' }],
  bigleaf: ['leaf', { base: '#c9cda0', green: '#a3b885', line: '#3f5a46' }],
  bridge: ['leaf', { base: '#c9cda0', green: '#98ae7e', line: '#3f5a46' }],
  warp: ['warp', { base: '#e4d3ae', red: RED, yellow: '#4d6699' }],
};
const SIDE = { table: '#6b4428', bed: '#6b4428', floor: '#3a4d7a', main: '#3a4d7a', nest: '#4a3524', cloth: '#8c4038', warp: '#8c4038', petal: '#8c4038' };

/* ---------- 形 ---------- */

// 葉 1 枚。根元が原点、+x へ長さ 1。まん中の葉脈で折れて先が反る
function leafGeo(wide = 0.34) {
  const n = 6, VS = [-1, 0, 1], m = VS.length, P = [], UV = [], I = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = Math.sin(Math.PI * Math.pow(u, 0.75)) * wide;
    for (const v of VS) {
      P.push(u, Math.abs(v) * w * 0.35 + u * u * 0.16, v * w);
      UV.push(u * 0.8, v * w * 0.8);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}

const flat = (color, o) => new THREE.MeshStandardMaterial({ color: lin(color), roughness: 0.8, ...o });
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const smooth = (q) => q * q * (3 - 2 * q), clamp = (q, a = 0, b = 1) => Math.max(a, Math.min(b, q));

// 胴・頭・くちばし・翼・尾の小鳥。+x を向く
function makeBird(body = '#e6d9b8', wing = INDIGO, breast = RED) {
  const g = new THREE.Group(), sph = new THREE.SphereGeometry(1, 10, 7);
  const part = (c, sx, sy, sz, x, y, z, rz = 0) => { const o = mesh(sph, flat(c)); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
  part(body, 0.34, 0.24, 0.22, 0, 0.3, 0, 0.25); part(breast, 0.24, 0.18, 0.2, 0.12, 0.25, 0);
  const head = new THREE.Group(); head.position.set(0.26, 0.5, 0); g.add(head);
  const skull = mesh(sph, flat(wing)); skull.scale.setScalar(0.16); head.add(skull);
  const beak = mesh(new THREE.ConeGeometry(0.06, 0.22, 8), flat(OCHRE)); beak.rotation.z = -Math.PI / 2; beak.position.x = 0.23; head.add(beak);
  for (const s of [-1, 1]) { head.add(at(mesh(sph, flat('#fff6e0'), false), 0.07, 0.04, s * 0.13).translateZ(0)); head.children.at(-1).scale.setScalar(0.04); head.add(at(mesh(sph, flat('#141a2c'), false), 0.085, 0.04, s * 0.158)); head.children.at(-1).scale.setScalar(0.022); }
  const wings = [-1, 1].map((s) => part(wing, 0.28, 0.07, 0.11, -0.06, 0.38, s * 0.2, -0.3));
  part(wing, 0.34, 0.045, 0.1, -0.45, 0.33, 0, -0.45); part(body, 0.26, 0.03, 0.06, -0.55, 0.3, 0, -0.55);
  for (const s of [-1, 1]) { const leg = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6), flat('#5a3a26'), false); leg.position.set(0.02, 0.06, s * 0.08); g.add(leg); }
  g.userData = { head, wings };
  return g;
}

/* ---------- 布(終わり) ---------- */

// 通ってきた道すじを、始まりを下・終わりを上にまっすぐ立て、左右の鏡にして一枚の模様にする
function clothCanvas(path) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'), r = rng(31);
  g.fillStyle = INDIGO; g.fillRect(0, 0, 1024, 1024); g.lineCap = g.lineJoin = 'round';
  const [a, b] = [path[0], path[path.length - 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  const pts = path.map((p) => { const x = p[0] - a[0], z = p[1] - a[1]; return [(x * dz - z * dx) / L, (x * dx + z * dz) / L]; });
  const wide = Math.max(...pts.map((p) => Math.abs(p[0]))) || 1;
  const P = pts.map(([s, t]) => [42 + Math.abs(s / wide) * 190 + Math.sin(t / L * TAU * 3) * 40 + 40, 930 - t / L * 840]);
  const leafAt = (x, y, ang, len, col) => {
    leafPath(g, x, y, ang, len, len * 0.32); g.fillStyle = col; g.fill(); g.strokeStyle = CREAM; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len * 0.85, y + Math.sin(ang) * len * 0.85); g.stroke();
  };
  const dot = (x, y, rad, col) => { g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fillStyle = col; g.fill(); g.strokeStyle = CREAM; g.lineWidth = 2; g.stroke(); };
  const bloom = (x, y, rad, col, n) => { for (let i = 0; i < n; i++) leafAt(x, y, i / n * TAU, rad, col); dot(x, y, rad * 0.3, OCHRE); };
  // 地の点々
  g.fillStyle = 'rgba(230,217,184,0.4)';
  for (let i = 0; i < 700; i++) { const x = r() * 512, y = r() * 1024; for (const X of [512 - x, 512 + x]) { g.beginPath(); g.arc(X, y, 2.6, 0, TAU); g.fill(); } }
  for (const d of [-1, 1]) {
    g.save(); g.translate(512, 0); g.scale(d, 1);
    const trace = (off) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x + off, y) : g.moveTo(x + off, y))); };
    // 脇の大きなつる
    g.strokeStyle = SAGE2; g.lineWidth = 14; g.beginPath(); g.moveTo(380, 1024); g.bezierCurveTo(540, 760, 250, 620, 420, 420); g.bezierCurveTo(540, 280, 330, 160, 400, 0); g.stroke();
    for (const [x, y, ang] of [[420, 910, -2.6], [425, 850, -0.4], [370, 700, 3.4], [350, 610, -0.2], [400, 450, -2.5], [450, 340, -0.6], [400, 190, 3.3], [380, 100, -0.3]]) leafAt(x, y, ang, 105, SAGE);
    for (const [x, y] of [[460, 640], [320, 300]]) bloom(x, y, 66, RED, 8);
    // 通ってきた道
    g.strokeStyle = CREAM; g.lineWidth = 30; trace(0); g.stroke();
    g.strokeStyle = SAGE; g.lineWidth = 20; trace(0); g.stroke();
    g.strokeStyle = CREAM; g.lineWidth = 3; g.setLineDash([2, 16]); trace(0); g.stroke(); g.setLineDash([]);
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 34);
      for (let k = 0; k <= n; k++) { const q = (k + 0.5) / (n + 1), x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q, side = (i + k) % 2 ? 1 : -1; leafAt(x + side * 10, y, side > 0 ? -0.5 : -2.6, 48, (i + k) % 5 ? SAGE2 : RED); if ((i + k) % 3 === 0) dot(x - side * 34, y + 6, 10, RED); }
    }
    g.restore();
  }
  // まん中の花と向かい合う鳥。右の下の1羽だけそっぽを向く
  for (const [y, rad, n] of [[930, 74, 10], [512, 100, 12], [96, 70, 9]]) { bloom(512, y, rad, RED, n); bloom(512, y, rad * 0.5, CREAM, 6); }
  const bd = (x, y, k, dir) => {
    const p = (u, v) => [x + u * k * dir, y + v * k];
    g.beginPath(); g.moveTo(...p(1.1, -0.45)); g.bezierCurveTo(...p(0.9, -1), ...p(0.2, -0.9), ...p(0.1, -0.35)); g.bezierCurveTo(...p(-0.6, -0.4), ...p(-1.2, 0.1), ...p(-1.9, 0.75)); g.bezierCurveTo(...p(-1, 0.55), ...p(-0.4, 0.8), ...p(0.3, 0.55)); g.bezierCurveTo(...p(0.9, 0.35), ...p(1, 0), ...p(1.1, -0.45));
    g.fillStyle = CREAM; g.fill(); g.strokeStyle = INDIGO; g.lineWidth = 4; g.stroke();
    leafAt(...p(0.3, 0), dir > 0 ? 2.75 : 0.39, k * 1.3, RED); dot(...p(0.7, -0.55), 4.5, INDIGO); leafAt(...p(1.05, -0.45), dir > 0 ? 0.2 : Math.PI - 0.2, k * 0.5, OCHRE);
  };
  for (const y of [720, 300]) { bd(512 - 100, y, 44, 1); bd(512 + 100, y, 44, y === 720 ? 1 : -1); }
  // 布の織り目
  g.fillStyle = 'rgba(0,0,0,0.07)'; for (let i = 0; i < 1024; i += 4) { g.fillRect(0, i, 1024, 1); g.fillRect(i, 0, 1, 1024); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// 画面に貼る終わりの一枚。高さ 1 の画面を単位にする
function makeFinale(path) {
  const root = new THREE.Group(); root.visible = false;
  const mats = [];
  const M = (o) => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthFunc: THREE.AlwaysDepth, toneMapped: false, ...o }); m.userData.o = o.opacity ?? 1; mats.push(m); return m; };
  const add = (geo, m, x, y, order) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); o.renderOrder = order; o.userData.fx = true; o.frustumCulled = false; root.add(o); return o; };
  const rect = (w, h, col, x, y, order) => add(new THREE.PlaneGeometry(w, h), M({ color: col }), x, y, order);
  // 部屋の壁と窓の外の朝
  rect(4, 1.4, '#6d5a48', 0, 0, 40);
  const sky = document.createElement('canvas'); sky.width = sky.height = 256;
  { const g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#a9c0d4'); gr.addColorStop(0.7, '#f4e3bd'); gr.addColorStop(1, '#f6d79a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#8b9d7c'; for (const [x, y, w] of [[40, 236, 90], [150, 244, 120], [230, 230, 70]]) { g.beginPath(); g.ellipse(x, y, w, 36, 0, 0, TAU); g.fill(); } }
  const skyT = new THREE.CanvasTexture(sky); skyT.colorSpace = THREE.SRGBColorSpace;
  const skyO = add(new THREE.PlaneGeometry(1, 1), M({ map: skyT }), 0, 0.06, 41);
  // カーテン: 下ほど大きく風に揺れる
  const cloth = clothCanvas(path);
  const cg = new THREE.PlaneGeometry(1, 0.8, 60, 30);
  cg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(cg.attributes.position.count * 3).fill(1), 3));
  const base = cg.attributes.position.array.slice();
  const curtain = add(cg, M({ map: cloth, vertexColors: true }), 0, 0.055, 43);
  const rod = rect(1, 0.016, '#3b2a1e', 0, 0.465, 45);
  const jambs = [-1, 1].map((s) => rect(0.028, 0.86, '#c9b48c', 0, 0.055, 44));
  const sill = rect(4, 0.05, '#c59a6e', 0, -0.385, 46), lip = rect(4, 0.012, '#5a3a26', 0, -0.414, 47), under = rect(4, 0.22, '#7c6450', 0, -0.53, 46);
  // 窓辺の玉・紅茶・猫
  const disc = (r, col, x, y, order, sy = 1) => { const o = add(new THREE.CircleGeometry(r, 36), M({ color: col }), x, y, order); o.scale.y = sy; return o; };
  const ball = new THREE.Group(); root.add(ball);
  for (const o of [disc(0.042, '#e8ad35', 0, 0, 50), rect(0.082, 0.018, '#24365f', 0, 0, 51), disc(0.012, '#fff2c8', -0.014, 0.018, 52)]) ball.add(o);
  const cup = new THREE.Group(); root.add(cup);
  for (const o of [disc(0.07, '#e6d9b8', 0, -0.035, 50, 0.25), rect(0.08, 0.06, '#efe6cf', 0, 0, 51), disc(0.04, '#8c4038', 0, 0.03, 52, 0.28), rect(0.08, 0.008, '#24365f', 0, -0.006, 52)]) cup.add(o);
  const steam = [0, 1, 2].map(() => { const o = disc(0.01, '#ffffff', 0, 0, 53); cup.add(o); o.material.userData.o = 0.35; return o; });
  const cat = new THREE.Group(); root.add(cat);
  const FUR = '#c07a3e', DARK = '#8a4d24';
  const tri = (x, y, s, col, order) => { const sh = new THREE.Shape([new THREE.Vector2(-s, 0), new THREE.Vector2(s, 0), new THREE.Vector2(0, s * 1.7)]); return add(new THREE.ShapeGeometry(sh), M({ color: col }), x, y, order); };
  const tail = add(new THREE.TorusGeometry(0.07, 0.016, 8, 30, Math.PI * 1.3), M({ color: DARK }), 0.11, -0.03, 54);
  for (const o of [tail, disc(0.085, FUR, 0.02, -0.02, 55, 0.75), ...[0, 1, 2].map((i) => rect(0.012, 0.05, DARK, 0.015 + i * 0.028, 0.012, 56)),
    tri(-0.082, 0.085, 0.022, DARK, 56), tri(-0.022, 0.085, 0.022, DARK, 56), disc(0.052, FUR, -0.05, 0.055, 57), disc(0.024, '#efdcb8', -0.052, 0.034, 58, 0.7),
    disc(0.008, '#2a2430', -0.07, 0.064, 58), disc(0.008, '#2a2430', -0.033, 0.064, 58)]) cat.add(o);

  root.userData.frame = (t, k, aspect) => {
    for (const m of mats) m.opacity = m.userData.o * k;
    const w = Math.min(aspect * 0.96, 1.25), half = w / 2;
    skyO.scale.set(w, 0.84, 1); skyO.position.y = 0.04;
    rod.scale.x = w + 0.08; jambs.forEach((o, i) => { o.position.x = (i ? 1 : -1) * (half + 0.014); });
    // 布は右端を少しあけて、朝の空をのぞかせる
    const cw = w * 0.88, P = cg.attributes.position, C = cg.attributes.color, uv = cg.attributes.uv;
    for (let n = 0; n < P.count; n++) {
      const u = base[n * 3] + 0.5, v = 0.5 - base[n * 3 + 1] / 0.8, fold = Math.sin(u * 23 + Math.sin(u * 7) * 1.5 + v * v * 2.5 * Math.sin(t * 1.3 - v * 2));
      const sway = v * v * (Math.sin(t * 1.5 - v * 3 + u * 2) * 0.035 + 0.02) * (0.3 + u);
      P.setXY(n, -half + u * cw + sway + fold * 0.006 * v, base[n * 3 + 1] + Math.sin(t * 2 - u * 6) * 0.012 * v * v);
      const s = 0.93 + fold * 0.17 * (0.25 + v * 0.75); C.setXYZ(n, s, s * 0.99, s * 0.96);
      // 柄はゆがめず、横に長い画面では左右にくり返す
      uv.setXY(n, 0.5 + (u - 0.5) * cw / 0.8, 1 - v);
    }
    P.needsUpdate = C.needsUpdate = uv.needsUpdate = true;
    ball.position.set(-half * 0.42, -0.32, 0); ball.rotation.z = Math.sin(t * 0.8) * 0.05;
    cup.position.set(half * 0.12, -0.325, 0);
    steam.forEach((o, i) => { const q = (t * 0.35 + i / 3) % 1; o.position.set(Math.sin(q * 7 + i) * 0.018, 0.05 + q * 0.1, 0); o.scale.setScalar(0.5 + q); o.material.opacity = 0.35 * (1 - q) * k; });
    const small = Math.min(1, Math.max(0.6, half * 2)); // 縦長の画面では小物を寄せて小さく
    for (const o of [ball, cup, cat]) o.scale.setScalar(small);
    cup.position.x = half * 0.02;
    cat.position.set(half * 0.62, -0.3, 0); tail.rotation.z = -0.9 + Math.sin(t * 1.7) * 0.35;
  };
  return root;
}

/* ---------- world ---------- */

let V3 = null;

export default {
  ground: 1,
  skirt: 0.45,
  trim: null,
  dust: [0.12, 0.3, '#fff4d0'],
  floor: Object.fromEntries(['main', 'table', 'lawn', 'petal', 'nest', 'cloth', 'bed'].map((k) => [k, ['#ffffff', '#ffffff']])),
  rail: { color: '#5f7d62', roughness: 0.7 },

  mat(name) {
    const [k, o] = LOOK[name] || LOOK.main;
    return printMat(plate(k), { ...o, side: THREE.DoubleSide });
  },
  side(name) { return flat(SIDE[name] || '#4e6a52', { side: THREE.DoubleSide }); },

  // 柵は細いつるの手すりと、ところどころの若葉
  rails(rails) {
    const g = new THREE.Group(), n = rails.length;
    const tube = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), flat('#5f7d62'), n), post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 6), flat('#5f7d62'), n * 2);
    const sprig = new THREE.InstancedMesh(leafGeo(0.36), flat('#8fa678', { side: THREE.DoubleSide }), n * 2);
    const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), r = rng(5);
    rails.forEach((q, i) => {
      const c = new THREE.Vector3(...q.c), u = new THREE.Vector3(...q.u), v = new THREE.Vector3(...q.v), len = q.e[0] * 2, h = q.e[1];
      o.position.copy(c).addScaledVector(v, h - 0.08); o.quaternion.setFromUnitVectors(up, u); o.scale.set(1, len, 1); o.updateMatrix(); tube.setMatrixAt(i, o.matrix);
      for (const s of [0, 1]) {
        o.position.copy(c).addScaledVector(u, (s - 0.5) * (len - 0.1)); o.quaternion.identity(); o.scale.set(1, h * 1.8, 1); o.updateMatrix(); post.setMatrixAt(i * 2 + s, o.matrix);
        o.position.copy(c).addScaledVector(u, (r() - 0.5) * len).addScaledVector(v, h - 0.08); o.rotation.set((r() - 0.5) * 0.6, r() * TAU, 0.3 + r() * 0.5); o.scale.setScalar(0.22 + r() * 0.2); o.updateMatrix(); sprig.setMatrixAt(i * 2 + s, o.matrix);
      }
    });
    for (const m of [tube, post, sprig]) { m.castShadow = true; g.add(m); }
    return g;
  },

  mover(m, kit) {
    if (m.type === 'disc') {
      // 左右対称の花の円盤
      const c = plates(512, (mm, l, s) => {
        const h = s / 2;
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; leaf(mm, l, h + Math.cos(a) * 90, h + Math.sin(a) * 90, a, 160, 48, i % 2 ? G : R); berry(mm, l, h + Math.cos(a + TAU / 24) * 215, h + Math.sin(a + TAU / 24) * 215, 17, Y); }
        flower(mm, l, h, h, 100, 8, Y);
      });
      for (const t of [c.mask, c.line]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const g = new THREE.Group(), top = new THREE.CircleGeometry(m.r, 64); top.rotateX(-Math.PI / 2);
      g.add(mesh(top, printMat(c, { base: '#d8c9a2', vertexColors: false }), false));
      g.add(at(mesh(new THREE.CylinderGeometry(m.r, m.r * 0.92, 0.3, 64, 1, true), flat(RED, { side: THREE.DoubleSide })), 0, -0.16, 0));
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, p = mesh(leafGeo(0.4), flat(i % 2 ? SAGE : RED, { side: THREE.DoubleSide }), false); p.scale.setScalar(0.55); p.position.set(Math.cos(a) * m.r, -0.22, -Math.sin(a) * m.r); p.rotation.set(0, a, -0.45); g.add(p); }
      g.position.set(m.x, m.y + 0.005, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; });
      return g;
    }
    if (m.type === 'tray') {
      // 杼(ひ)の籠: 両端のとがった木の舟と、糸を巻いた芯
      const g = new THREE.Group(), wood = flat('#8a5a34', { roughness: 0.5 }), dark = flat('#5a3a26');
      const deck = mesh(new THREE.BoxGeometry(m.hw * 2, m.th * 2, m.hd * 2), printMat(plate('cloth'), LOOK.cloth[1]), false); deck.position.y = -m.th; deck.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(deck.geometry.attributes.position.count * 3).fill(1), 3)); g.add(deck);
      for (const s of [-1, 1]) {
        const tip = mesh(new THREE.ConeGeometry(m.hw * 0.98, 0.8, 4, 1), wood); tip.rotation.x = s * Math.PI / 2; tip.rotation.y = Math.PI / 4; tip.scale.set(1, 1, 0.22); tip.position.set(0, -0.14, s * (m.hd + 0.4)); g.add(tip);
        g.add(at(mesh(new THREE.BoxGeometry(m.hw * 2, 0.22, 0.09), wood), 0, 0.11, s * (m.hd - 0.05)));
        const spool = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 12), flat(RED)); spool.rotation.z = Math.PI / 2; spool.position.set(0, -0.3, s * (m.hd + 0.1)); g.add(spool);
      }
      const gates = { w: -1, e: 1 }, bars = Object.entries(gates).map(([k, s]) => { const b = mesh(new THREE.BoxGeometry(0.07, 0.07, m.hd * 2), dark); b.position.x = s * (m.hw - 0.05); g.add(b); return [k, b]; });
      kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const [k, b] of bars) b.position.y = m.open.includes(k) ? -0.2 : 0.3; });
      return g;
    }
    return null;
  },

  goal(Gl) {
    const g = new THREE.Group();
    const ring = mesh(new THREE.TorusGeometry(1.05, 0.07, 10, 64), flat(RED), false); ring.rotation.x = Math.PI / 2; g.add(ring);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, p = mesh(leafGeo(0.36), flat(i % 2 ? SAGE : OCHRE, { side: THREE.DoubleSide }), false); p.scale.set(0.5, 0.25, 0.5); p.position.set(Math.cos(a) * 1.1, 0.01, Math.sin(a) * 1.1); p.rotation.y = -a; g.add(p); }
    g.position.set(Gl.x + Gl.w / 2, Gl.h + 0.02, Gl.z + Gl.d / 2);
    return g;
  },

  check(c, i, kit) {
    const g = new THREE.Group(), petals = [];
    const x = c.x + 0.25, z = c.z + 0.1, y = c.h ?? kit.low;
    for (let j = 0; j < 7; j++) { const hinge = new THREE.Group(), p = mesh(leafGeo(0.4), flat(i % 2 ? RED : CREAM, { side: THREE.DoubleSide }), false); p.scale.setScalar(0.42); hinge.add(p); hinge.rotation.y = j / 7 * TAU; hinge.position.y = 0.42; g.add(hinge); petals.push(p); }
    g.add(at(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 6), flat(SAGE2)), 0, 0.2, 0), at(mesh(new THREE.SphereGeometry(0.1, 12, 8), flat(OCHRE)), 0, 0.45, 0));
    g.position.set(x, y, z);
    let k = 0;
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; petals.forEach((p) => { p.rotation.z = 1.35 - k * 1.1; }); });
    return g;
  },

  sky(g, W, H) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1d2c4e'); gr.addColorStop(1, '#2d4368'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  },

  build(kit) {
    const { group, anim, lv } = kit, r = rng(11);
    PL = null;
    U.uR.value.set(-9, -9, -9, -9);
    anim.push((t, w) => {
      const k = w.kabe;
      group.updateWorldMatrix(true, false); U.uInv.value.copy(group.matrixWorld).invert();
      for (let i = 0; i < 4; i++) { const s = k && k.press[i] !== null ? w.t - k.press[i] - 0.42 : -1; U.uR.value.setComponent(i, s < 0 ? -9 : s < 3.2 ? s * 4.5 : 14.4 + (s - 3.2) * 40); }
    });

    // 道の高さの地図(下の庭を道に沿わせる)
    const marks = [];
    for (const c of lv.cells.values()) marks.push([c.x + 0.5, (c.h[0] + c.h[2]) / 2, c.z + 0.5]);
    for (const s of lv.sheets) for (let i = 0; i <= s.nu; i += 2) for (const v of [0, 0.5, 1]) { const p = s.at(i / s.nu, v); marks.push([p[0], s.skin === 'bridge' ? 10.2 : p[1], p[2]]); }
    for (let x = 45; x <= 53; x++) marks.push([x, 6.2, 22.2], [x, 6.2, 23.8]);
    for (let x = 66.5; x <= 71.5; x++) for (let z = 21; z <= 25; z++) marks.push([x, 6, z]);
    for (let x = 34; x <= 37; x += 0.7) for (let z = 16.5; z < 20; z += 0.7) marks.push([x, 8, z]);
    const near = (x, z) => { let d = 1e9, h = 0, ws = 0, hw = 0; for (const [mx, my, mz] of marks) { const q = (x - mx) ** 2 + (z - mz) ** 2; if (q < d) { d = q; h = my; } const k = 1 / (q + 3) ** 2; ws += k; hw += my * k; } return [Math.sqrt(d), h, hw / ws]; };
    const floorY = (x, z) => near(x, z)[2] - 4.2;

    // いちばん下の壁紙
    {
      const x0 = -44, x1 = 120, z0 = -48, z1 = 62, n = 74, m = 48, g = new THREE.PlaneGeometry(1, 1, n, m), P = g.attributes.position, UV = g.attributes.uv;
      for (let j = 0, i = 0; j <= m; j++) for (let q = 0; q <= n; q++, i++) { const x = x0 + (x1 - x0) * q / n, z = z0 + (z1 - z0) * j / m; P.setXYZ(i, x, floorY(x, z), z); UV.setXY(i, (x - z) / 13, (x + z) / 13); }
      g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.computeVertexNormals(); }
      group.add(mesh(g, printMat(plate('wall'), { base: '#1f2f54', green: '#4f6d5c', red: '#8a4038', yellow: '#a8864a', line: '#9fb0c8', paper: '#e4dac0', vertexColors: false, zone: 1 }), false));
    }

    const dummy = new THREE.Object3D();
    const inst = (geo, mat, list, cast = false) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0, 'YZX'); dummy.scale.setScalar(q.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (q.c) m.setColorAt(i, lin(q.c)); }); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m; };

    // 庭の大きな葉。玉が近づくと、平らな模様からめくれて起き上がる
    const big = leafGeo(0.36);
    const layers = [
      { n: 620, lo: -3.7, hi: -2.9, s: [1.3, 2.6], mat: { base: '#2f4a55', green: '#4a6a58', line: '#9db4a4' } },
      { n: 420, lo: -2.7, hi: -1.6, s: [0.8, 1.7], mat: { base: '#4d6b58', green: '#77936c', line: '#e4dcc0' } },
      { n: 150, lo: -1.7, hi: -1.2, s: [0.5, 1], mat: { base: '#6a5a4a', green: '#9a5046', line: '#ecdcbc', yellow: '#c79a46' } },
    ];
    for (const ly of layers) {
      const list = [];
      let guard = 0;
      while (list.length < ly.n && guard++ < 9000) {
        const x = -10 + r() * 104, z = -12 + r() * 48, [d, h, avg] = near(x, z);
        if (d > 15 || d < 0.4) continue;
        const s = ly.s[0] + r() * (ly.s[1] - ly.s[0]);
        const y = Math.min(avg - 4.2, h - 4.2) + 4.2 + ly.lo + r() * (ly.hi - ly.lo);
        // つるが回るように向きをそろえる
        const ry = Math.sin(x * 0.45) * 2 + Math.cos(z * 0.4) * 2 + r() * 1.2 + (list.length % 2 ? Math.PI * 0.8 : 0);
        list.push({ x, y: Math.min(y, h - 1.2), z, s, ry, rz: 0.12 + r() * 0.35, rx: (r() - 0.5) * 0.5 });
      }
      const mat = printMat(plate('leaf'), { ...ly.mat, side: THREE.DoubleSide, vertexColors: false, zone: 2 });
      const im = inst(big, mat, list);
      // 版のずれ: 一段下に赤い版を少しずらして刷る
      if (ly.n === 420) {
        const under = flat('#6f7fa6', { side: THREE.DoubleSide }), from = lin('#6f7fa6'), to = lin(RED);
        inst(big, under, list.map((q) => ({ ...q, x: q.x + 0.09, z: q.z - 0.05, y: q.y - 0.04 })));
        anim.push(() => under.color.copy(from).lerp(to, clamp(U.uR.value.z / 30)));
      }
      if (ly.n === 150) {
        const up = list.map(() => 0);
        anim.push((t, w) => {
          let dirty = false;
          list.forEach((q, i) => {
            const d = Math.hypot(q.x - w.ball.x, q.z - w.ball.z), want = d < 9 ? 1 : 0;
            if (Math.abs(up[i] - want) < 0.004) return;
            up[i] += (want - up[i]) * 0.045; dirty = true;
            const k = smooth(clamp(up[i]));
            dummy.position.set(q.x, q.y - (1 - k) * 1.4, q.z); dummy.rotation.set(q.rx * k, q.ry + (1 - k) * 1.2, q.rz + k * 0.3 - 0.3 * (1 - k), 'YZX'); dummy.scale.set(q.s, q.s * (0.1 + 0.9 * k), q.s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
          });
          if (dirty) im.instanceMatrix.needsUpdate = true;
        });
      }
    }

    // 道のへりの小さな葉(道の輪郭を場所ごとに変える)
    {
      const edge = [];
      for (const s of lv.sheets) {
        if (s.move) continue;
        const n = Math.round(s.nu * 0.9);
        for (let i = 1; i < n; i++) for (const v of [0, 1]) {
          const u = i / n, p = s.at(u, v), c = s.at(u, 0.5), a = Math.atan2(-(p[2] - c[2]), p[0] - c[0]);
          edge.push({ x: p[0], y: p[1] - 0.09, z: p[2], s: 0.38 + (i % 3) * 0.14, ry: a + (i % 2 ? 0.6 : -0.6), rz: -0.15, c: s.skin === 'bigleaf' ? '#8fa678' : i % 4 === 1 ? '#a3685a' : '#7f9a72' });
        }
      }
      const g = leafGeo(0.4);
      inst(g, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), edge, true);
      inst(g, flat(INDIGO, { side: THREE.DoubleSide }), edge.map((q) => ({ ...q, x: q.x + 0.05, z: q.z + 0.03, y: q.y - 0.035, c: undefined })));
    }

    // 大きな S のつる。道の両脇で鏡になる
    {
      const tubes = [], knots = [];
      const guide = [[10, 2.5, 10.5], [13, 9, 10], [19, 14, 9], [29, 14, 8.3], [36, 17, 7.6], [37, 23, 6.5], [49, 23, 6.2], [61, 23, 6.1], [73, 23, 6], [84, 23, 5.2]];
      for (let i = 0; i < guide.length - 1; i++) {
        const [ax, az, ah] = guide[i], [bx, bz, bh] = guide[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
        for (const s of [-1, 1]) {
          const pt = (u, off, dy) => new THREE.Vector3(ax + dx * u + nx * off * s, ah + (bh - ah) * u + dy, az + dz * u + nz * off * s);
          const curve = new THREE.CatmullRomCurve3([pt(0, 3, -2.4), pt(0.3, 5.2, -1.5), pt(0.62, 2.4, -2.1), pt(1, 3, -2.4)]);
          tubes.push(new THREE.TubeGeometry(curve, 26, 0.16, 6));
          for (let j = 1; j < 9; j++) { const p = curve.getPoint(j / 9), t = curve.getTangent(j / 9); knots.push({ x: p.x, y: p.y, z: p.z, s: 1 + (j % 3) * 0.3, ry: Math.atan2(-t.z, t.x) + (j % 2 ? 1 : -1) * 0.9 * s, rz: 0.2 }); }
          // 巻きひげ
          const c = curve.getPoint(0.45), curl = [];
          for (let k = 0; k <= 30; k++) { const a = k / 30 * TAU * 1.6, q = 1.1 * (1 - k / 36); curl.push(new THREE.Vector3(c.x + Math.cos(a * s) * q - 1.1 * s * 0, c.y + 0.15 + k * 0.008, c.z + Math.sin(a * s) * q)); }
          tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 40, 0.06, 5));
        }
      }
      const g = mergeGeometries(tubes); tubes.forEach((q) => q.dispose());
      group.add(mesh(g, flat('#718f6c'), true));
      inst(big, flat('#86a076', { side: THREE.DoubleSide }), knots);
    }

    // 花と実。版が刷られるまでは白い
    {
      const spots = [];
      let guard = 0;
      while (spots.length < 150 && guard++ < 3000) {
        const x = -4 + r() * 94, z = -6 + r() * 38, [d, h] = near(x, z);
        if (d < 2.2 || d > 7) continue;
        spots.push({ x, y: h - 1.3 - r() * 0.9, z, s: 0.55 + r() * 0.55, ry: r() * TAU, red: r() < 0.65 });
      }
      const petal = leafGeo(0.46), head = [];
      for (let j = 0; j < 7; j++) head.push(petal.clone().rotateZ(0.25).rotateY(j / 7 * TAU));
      const hg = mergeGeometries(head);
      const fm = inst(hg, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), spots.map((q) => ({ ...q, c: PAPER })));
      const hearts = inst(new THREE.SphereGeometry(0.24, 10, 5).scale(1, 0.35, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), spots.map((q) => ({ x: q.x, y: q.y + 0.14 * q.s, z: q.z, s: q.s, c: PAPER })));
      const col = new THREE.Color(), shown = spots.map(() => -1);
      anim.push(() => {
        let dirty = false;
        spots.forEach((q, i) => {
          const R4 = U.uR.value, on = (n) => Math.hypot(q.x - PADS[n][0], q.z - PADS[n][2]) < R4.getComponent(n);
          const red = q.red && on(2), yel = on(3), state = (red ? 1 : 0) + (yel ? 2 : 0) + (on(0) ? 4 : 0);
          if (shown[i] === state) return;
          shown[i] = state; dirty = true;
          fm.setColorAt(i, col.copy(lin(q.red ? (red ? '#b0584a' : PAPER) : yel ? '#d3ab58' : PAPER)));
          hearts.setColorAt(i, col.copy(lin(yel ? '#d9a948' : on(0) ? '#8b9cc0' : PAPER)));
        });
        if (dirty) { fm.instanceColor.needsUpdate = true; hearts.instanceColor.needsUpdate = true; }
      });
    }

    // 版の台と、上から押す版木
    PADS.forEach(([x, y, z], i) => {
      const pad = mesh(new THREE.TorusGeometry(0.72, 0.09, 8, 40), flat(PAD_INK[i], { emissive: lin(PAD_INK[i]), emissiveIntensity: 0.25 }), false);
      pad.rotation.x = Math.PI / 2; pad.position.set(x, y + 0.04, z); group.add(pad);
      const disc = mesh(new THREE.CircleGeometry(0.62, 32), flat(PAD_INK[i]), false); disc.rotation.x = -Math.PI / 2; disc.position.set(x, y + 0.012, z); group.add(disc);
      for (let j = 0; j < 8; j++) { const p = mesh(leafGeo(0.3), flat(CREAM, { side: THREE.DoubleSide }), false); p.scale.set(0.5, 0.05, 0.5); p.position.set(x, y + 0.025, z); p.rotation.y = j / 8 * TAU; group.add(p); }
      const block = new THREE.Group(), wood = flat('#8a5a34', { roughness: 0.55 });
      block.add(mesh(new THREE.BoxGeometry(2.1, 0.55, 2.1), wood));
      block.add(at(mesh(new THREE.BoxGeometry(1.9, 0.16, 1.9), flat(PAD_INK[i], { roughness: 0.35 })), 0, -0.34, 0));
      block.add(at(mesh(new THREE.BoxGeometry(1.3, 0.3, 0.45), wood), 0, 0.55, 0), at(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 12), flat('#5a3a26')), 0, 0.95, 0));
      const carve = leafGeo(0.4), cut = flat(CREAM, { side: THREE.DoubleSide });
      for (let j = 0; j < 6; j++) { const p = mesh(carve, cut, false); p.scale.set(0.85, 0.08, 0.85); p.position.y = -0.44; p.rotation.y = j / 6 * TAU; block.add(p); }
      const hub = mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 20), cut, false); hub.rotation.x = Math.PI / 2; hub.position.y = -0.44; block.add(hub);
      // 道をふさがないよう、画面の奥側に置く
      const off = i === 3 ? [-0.3, -3.3] : i === 0 ? [0.2, -2.6] : [-0.2, -3.1], bx = x + off[0], bz = z + off[1];
      const side = new THREE.Vector3(1, 0, -1).normalize();
      group.add(block);
      anim.push((t, w) => {
        const s = w.kabe && w.kabe.press[i] !== null ? w.t - w.kabe.press[i] : -1;
        const down = s < 0 ? 0 : s < 0.42 ? (s / 0.42) ** 2 : s < 0.9 ? 1 : 1 - smooth(clamp((s - 0.9) / 0.9));
        block.quaternion.setFromAxisAngle(side, -2.1 * (s < 0 ? 1 : 1 - smooth(clamp(s / 0.3)) + smooth(clamp((s - 1.1) / 0.8))));
        block.position.set(bx, y + 2.1 - down * 1.55 + (s < 0 ? Math.sin(t * 2 + i) * 0.12 : 0), bz);
        pad.scale.setScalar(s < 0 ? 1 + Math.sin(t * 4) * 0.05 : 1);
      });
    });

    // つついて運ぶ小鳥
    {
      const b = makeBird('#e6d9b8', '#24365f', '#a34a3f'); b.scale.setScalar(2.1); group.add(b);
      const home = new THREE.Vector3(36.6, 8.6, 13), spot = new THREE.Vector3(35.7, 8.2, 13.55);
      const stump = mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 8), flat('#5a3a26')); stump.position.set(36.6, 7.9, 13); group.add(stump);
      for (let i = 0; i < 5; i++) group.add(at(mesh(new THREE.SphereGeometry(0.16, 10, 8), flat(RED)), 36.9 + Math.cos(i * 2.4) * 0.3, 8.55 + (i % 2) * 0.2, 12.5 + Math.sin(i * 2.4) * 0.3));
      const v = new THREE.Vector3();
      anim.push((t, w) => {
        const k = w.kabe, stand = k ? k.stand : 0, s = k && k.peck !== null ? w.t - k.peck : -1;
        const come = s >= 0 ? clamp(1 - (s - 0.25) / 0.8) : smooth(clamp(stand / 0.55));
        v.lerpVectors(home, spot, come); v.y += Math.sin(come * Math.PI) * 0.7 + (come > 0.02 && come < 0.98 ? Math.abs(Math.sin(t * 9)) * 0.1 : 0);
        b.position.copy(v); b.rotation.y = come > 0.02 ? Math.atan2(-(14.6 - v.z), 35.6 - v.x) : 2.4 + Math.sin(t * 0.7) * 0.3;
        const { head, wings } = b.userData;
        head.rotation.z = stand > 0.5 || (s >= 0 && s < 0.2) ? -0.9 : Math.sin(t * 3) * 0.08;
        head.position.x = 0.26 + (stand > 0.55 || (s >= 0 && s < 0.2) ? 0.16 : 0);
        wings.forEach((q, i) => { q.rotation.x = come > 0.02 && come < 0.98 ? Math.sin(t * 24) * (i ? -0.9 : 0.9) : 0; });
      });
    }

    // 向かい合う鳥。1組だけ、片方がそっぽを向いてこちらを見ている
    {
      const pairs = [[17.5, 7.9, 9.4, 1.8], [28.5, 7.3, 10.4, 1.9], [45, 5.3, 18.5, 1.9], [64, 5, 27.5, 1.9], [8, 8.6, 8, 1.6]];
      pairs.forEach(([x, y, z, s], i) => {
        for (const d of [-1, 1]) {
          const b = makeBird(), odd = i === 1 && d > 0;
          b.position.set(x + d * 1.1, y, z - d * 1.1); b.scale.setScalar(s); b.rotation.y = d < 0 ? Math.PI / 4 : Math.PI * 1.25;
          if (odd) b.rotation.y = -Math.PI / 4;
          group.add(b);
          const perch = mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.4, 6), flat(SAGE2)); perch.rotation.z = Math.PI / 2; perch.rotation.y = Math.PI / 4; perch.position.set(x + d * 1.1, y - 0.06, z - d * 1.1); group.add(perch);
          anim.push((t, w) => { const n = Math.hypot(w.ball.x - x, w.ball.z - z) < 8; b.userData.head.rotation.y = odd && n ? Math.sin(t * 1.3) * 0.2 - 0.5 : Math.sin(t * 0.9 + i) * 0.12 * (n ? 2.5 : 1); b.position.y = y + (n && !odd ? Math.abs(Math.sin(t * 4)) * 0.08 : 0); });
        }
      });
    }

    // かたつむり: 近づくと目を引っこめる
    {
      const s = new THREE.Group(), body = mesh(new THREE.CapsuleGeometry(0.14, 0.6, 4, 10), flat('#d8c9a2')); body.rotation.z = Math.PI / 2; body.position.y = 0.14; s.add(body);
      for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(0.3 - i * 0.07, 0.09, 8, 24), flat(i % 2 ? RED : OCHRE)); t.position.set(-0.1, 0.42, i * 0.035); s.add(t); }
      const eyes = [-1, 1].map((d) => { const g = new THREE.Group(); g.add(at(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), flat('#d8c9a2')), 0, 0.15, 0), at(mesh(new THREE.SphereGeometry(0.06, 8, 6), flat(INDIGO)), 0, 0.32, 0)); g.position.set(0.36, 0.2, d * 0.09); s.add(g); return g; });
      const bed = mesh(big, flat('#8fa678', { side: THREE.DoubleSide })); bed.scale.setScalar(1.8); bed.position.set(21.9, 8.0, 17.2);
      s.position.set(22.8, 8.25, 17.2); group.add(bed, s);
      anim.push((t, w) => { const n = Math.hypot(w.ball.x - 23, w.ball.z - 15) < 4 ? 0.1 : 1; for (const e of eyes) e.scale.y += (n - e.scale.y) * 0.1; s.position.x = 22.8 + Math.sin(t * 0.12) * 0.4; });
    }

    // 版木の引き出しのねずみ
    {
      const x = 42, z = 26.4, y = 5.6, wood = flat('#8a5a34');
      group.add(at(mesh(new THREE.BoxGeometry(2, 0.8, 1.2), wood), x, y, z), at(mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), flat('#5a3a26')), x, y + 0.2, z + 0.8));
      const m = new THREE.Group(), fur = flat('#b9b0a4'), sph = new THREE.SphereGeometry(1, 12, 10);
      const part = (mat, s, px, py, pz) => { const o = mesh(sph, mat); o.scale.setScalar(s); o.position.set(px, py, pz); m.add(o); };
      part(fur, 0.26, 0, 0, 0); part(fur, 0.17, 0, 0.2, 0.2); for (const d of [-1, 1]) { part(flat('#d9a79a'), 0.09, d * 0.14, 0.38, 0.17); part(flat('#141a2c'), 0.03, d * 0.07, 0.25, 0.35); }
      group.add(m);
      anim.push((t, w) => { const up = Math.hypot(w.ball.x - 43, w.ball.z - 23) < 5 ? 1 : 0.1; m.position.set(x, y + 0.2 + (m.userData.k = (m.userData.k ?? 0) + (up - (m.userData.k ?? 0)) * 0.06) * 0.45, z + 0.75); });
    }

    // 葉の橋は、版が刷られるまで下で丸まっている(床の面そのものが起き上がる)。織り機の枠と糸
    {
      const wood = flat('#8a5a34', { roughness: 0.6 }), dark = flat('#5a3a26');
      for (const x of [44.6, 53.4]) for (const z of [20.6, 25.4]) group.add(at(mesh(new THREE.BoxGeometry(0.35, 4.4, 0.35), wood), x, 4.9, z));
      for (const z of [20.6, 25.4]) group.add(at(mesh(new THREE.BoxGeometry(9.2, 0.25, 0.25), wood), 49, 5.2, z));
      for (const x of [44.6, 53.4]) group.add(at(mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.8, 12), dark), x, 5.3, 23).rotateX(Math.PI / 2));
      const n = 36, threads = new THREE.InstancedMesh(new THREE.BoxGeometry(8.8, 0.035, 0.055), new THREE.MeshStandardMaterial({ roughness: 0.7 }), n);
      for (let i = 0; i < n; i++) threads.setColorAt(i, lin([RED, CREAM, '#4d6699', CREAM][i % 4]));
      threads.frustumCulled = false; group.add(threads);
      anim.push((t) => { for (let i = 0; i < n; i++) { dummy.position.set(49, 5.35 + (i % 2 ? 1 : -1) * Math.sin(t * 2.2) * 0.22, 20.9 + i / (n - 1) * 4.2); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); threads.setMatrixAt(i, dummy.matrix); } threads.instanceMatrix.needsUpdate = true; });
    }

    // 巣のふち(小枝を輪に編む)
    {
      const twigs = [], r2 = rng(3);
      for (let i = 0; i < 60; i++) {
        const a = i / 60 * TAU, rr = 4.3 + r2() * 0.8;
        if (Math.cos(a) > 0.82) continue;
        const pts = [0, 1, 2].map((k) => { const b = a + k * 0.28; return new THREE.Vector3(36.5 + Math.cos(b) * (rr + (r2() - 0.5) * 0.8), 6.2 + r2() * 0.55, 23 + Math.sin(b) * (rr * 0.86 + (r2() - 0.5) * 0.8)); });
        twigs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.07, 5));
      }
      const g = mergeGeometries(twigs); twigs.forEach((q) => q.dispose());
      group.add(mesh(g, flat('#8a6a42'), true));
    }

    // 始まりの部屋: 壁紙の壁、燭台、本
    {
      const wallT = plate('wall');
      const wm = printMat(wallT, { base: '#2b4272', green: '#5f7d62', red: RED, yellow: OCHRE, line: '#a9b8d4', done: true, vertexColors: false });
      for (const [x, z, ry] of [[-1.2, 2, Math.PI / 2], [2, -1.2, 0]]) {
        const p = mesh(new THREE.PlaneGeometry(6.6, 6), wm, false); p.position.set(x, 13.2, z); p.rotation.y = ry; group.add(p);
        const rail = mesh(new THREE.BoxGeometry(6.8, 0.3, 0.2), flat('#6b4428')); rail.position.set(x, 12.4, z); rail.rotation.y = ry; group.add(rail);
      }
      for (const [i, c] of [RED, SAGE2, INDIGO].entries()) group.add(at(mesh(new THREE.BoxGeometry(1.3 - i * 0.1, 0.22, 0.9), flat(c)), 0.4, 12.12 + i * 0.23, 0.5).rotateY(i * 0.25));
      group.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.5, 12), flat(OCHRE, { metalness: 0.7, roughness: 0.35 })), 0.4, 12.25, 3.4), at(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 10), flat('#f3ead2')), 0.4, 12.77, 3.4));
      const flame = mesh(new THREE.ConeGeometry(0.08, 0.24, 10), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), false); flame.position.set(0.4, 13.17, 3.4); group.add(flame);
      anim.push((t) => { flame.scale.y = 1 + Math.sin(t * 11) * 0.12; });
    }

    // 朝の窓辺: ゴールの奥に立つ窓と、風をはらむカーテン
    {
      const win = new THREE.Group(), lit = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9dbbd8'); gr.addColorStop(0.68, '#ffeac0'); gr.addColorStop(1, '#ffd38a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.fillStyle = 'rgba(255,248,220,0.95)'; g.beginPath(); g.arc(176, 150, 26, 0, TAU); g.fill();
      for (const [x, y, w, col] of [[50, 232, 100, '#8fa57c'], [190, 246, 130, '#7d9470'], [120, 262, 90, '#5f7d62']]) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, w, 40, 0, 0, TAU); g.fill(); }
      const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace;
      win.add(at(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.4), lit(sky)), 0, 2.4, 0));
      const frame = flat('#e6d9b8'), bar = (w, h, x, y) => win.add(at(mesh(new THREE.BoxGeometry(w, h, 0.2), frame), x, y, 0.08));
      bar(5, 0.24, 0, 4.7); bar(5, 0.3, 0, 0.16); bar(0.24, 4.6, -2.38, 2.4); bar(0.24, 4.6, 2.38, 2.4); bar(0.12, 4.4, 0, 2.4); bar(4.6, 0.12, 0, 3.1);
      const cloth = printMat(plate('wall'), { base: '#e6d9b8', green: SAGE, red: RED, yellow: OCHRE, line: INK, done: true, vertexColors: false, side: THREE.DoubleSide });
      const drapes = [-1, 1].map((d) => { const geo = new THREE.PlaneGeometry(1.7, 4.6, 24, 20), o = mesh(geo, cloth, false); o.position.set(d * 2.6, 2.45, 0.35); win.add(o); return { geo, base: geo.attributes.position.array.slice(), d }; });
      win.add(at(mesh(new THREE.CylinderGeometry(0.07, 0.07, 7.4, 8).rotateZ(Math.PI / 2), flat('#6b4428')), 0, 4.95, 0.35));
      win.position.set(82.2, 5.2, 19.4); group.add(win);
      anim.push((t) => { for (const { geo, base, d } of drapes) { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = base[i * 3], v = 0.5 - base[i * 3 + 1] / 4.6; P.setX(i, x * (1 - 0.35 * Math.sin(v * Math.PI * 0.9)) + d * 0.25 * v * v + Math.sin(t * 1.4 - v * 3) * 0.14 * v * v); P.setZ(i, Math.sin(x * 9) * 0.1 + Math.sin(t * 1.9 - v * 4 + d) * 0.3 * v * v); } P.needsUpdate = true; geo.computeVertexNormals(); } });
      // 窓から差す朝の光
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
      ray.position.set(82.6, 5.23, 23); ray.rotation.y = 0.12; ray.userData.fx = true; group.add(ray);
      // 紅茶と、居眠りする猫
      const cup = new THREE.Group(), china = flat('#f3ecd8', { roughness: 0.3 });
      cup.add(at(mesh(new THREE.CylinderGeometry(0.62, 0.55, 0.08, 24), china), 0, 0.04, 0), at(mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.45, 24), china), 0, 0.3, 0), at(mesh(new THREE.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2), flat('#8c4038'), false), 0, 0.53, 0), at(mesh(new THREE.TorusGeometry(0.15, 0.04, 6, 16), china), 0.45, 0.32, 0));
      cup.position.set(84.2, 5.2, 21); group.add(cup);
      const steam = [0, 1, 2].map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); o.userData.fx = true; cup.add(o); return o; });
      const cat = new THREE.Group(), fur = flat('#a8795a'), sph = new THREE.SphereGeometry(1, 14, 10);
      const part = (m, sx, sy, sz, x, y, z) => { const o = mesh(sph, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); cat.add(o); return o; };
      const belly = part(fur, 0.75, 0.45, 0.55, 0, 0.42, 0); part(fur, 0.44, 0.4, 0.4, -0.62, 0.82, 0.3); part(flat('#efe2cc'), 0.2, 0.15, 0.12, -0.6, 0.7, 0.66); part(flat('#efe2cc'), 0.4, 0.3, 0.3, -0.3, 0.36, 0.3);
      for (const e of [-1, 1]) { cat.add(at(mesh(new THREE.ConeGeometry(0.16, 0.36, 4), fur), -0.62 + e * 0.25, 1.25, 0.3)); part(flat('#3a2a22'), 0.1, 0.022, 0.03, -0.62 + e * 0.16, 0.88, 0.69); }
      for (const [x, z] of [[0.05, -0.1], [0.35, 0], [-0.25, -0.05]]) part(flat('#7d5540'), 0.09, 0.4, 0.52, x, 0.47, z);
      const tail = mesh(new THREE.TorusGeometry(0.62, 0.1, 8, 32, Math.PI * 1.1), fur); tail.rotation.x = Math.PI / 2; tail.position.set(0.1, 0.12, 0.05); cat.add(tail);
      cat.position.set(80, 5.2, 24.9); cat.rotation.y = 0.5; group.add(cat);
      anim.push((t, w) => { belly.scale.y = 0.45 + Math.sin(t * 1.6) * 0.03; tail.rotation.z = w.done ? Math.sin(t * 4) * 0.35 : Math.sin(t * 0.8) * 0.08; steam.forEach((o, i) => { const q = (t * 0.35 + i / 3) % 1; o.position.set(Math.sin(q * 7 + i) * 0.1, 0.7 + q * 0.8, 0); o.scale.setScalar(0.5 + q); o.material.opacity = 0.35 * (1 - q); }); });
    }

    // 巣の卵
    for (const [x, z] of [[34, 19.3], [35, 19], [34.6, 19.9]]) group.add(at(mesh(new THREE.SphereGeometry(0.34, 14, 10).scale(1, 1.25, 1), flat('#a9c4c0', { roughness: 0.5 })), x, 6.45, z));

    // 玉の足元の光の輪(実や花に紛れないように)
    {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.47, 40), new THREE.MeshBasicMaterial({ color: '#fff1bf', transparent: true, opacity: 0.75, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.userData.fx = true; group.add(ring);
      anim.push((t, w) => { ring.visible = w.ball.ground && !w.done; ring.position.set(w.ball.x, w.ball.y - 0.27, w.ball.z); });
    }

    // 終わりの布。道すじそのものから描く
    V3 = { finale: makeFinale(kit.world.stage.path.map((p) => [p[0], typeof p[1] === 'number' ? p[1] : 23])), done: null };
    group.add(V3.finale);
    anim.push((t, w) => { if (!w.done) V3.done = null; else if (V3.done === null) V3.done = w.t; V3.t = w.t; V3.won = w.done; });
  },

  mood(t, w, env) {
    const { sun, haze, camera, ball, scene } = env;
    // 冬 → 春 → 夏 → 秋 → 朝
    const stops = [[4, '#e6eefc', 2.0, '#8c9abc'], [24, '#f4f8ea', 2.2, '#2d4a5c'], [44, '#ffedc4', 2.6, '#35584e'], [68, '#ffb98a', 2.1, '#2a2450'], [92, '#ffd9a8', 2.1, '#4a3450'], [104, '#fff3d4', 3.6, '#d9c29a']];
    const s = w.ball.x + w.ball.z;
    let i = 0; while (i < stops.length - 2 && s > stops[i + 1][0]) i++;
    const [a, b] = [stops[i], stops[i + 1]], k = clamp((s - a[0]) / (b[0] - a[0]));
    sun.color.set(a[1]).lerp(new THREE.Color(b[1]), k); sun.intensity = a[2] + (b[2] - a[2]) * k;
    haze.color.set(a[3]).lerp(new THREE.Color(b[3]), k);
    const d = camera.position.length(), dawn = smooth(clamp((s - 88) / 14)); haze.near = d + 3 - dawn * 3; haze.far = d + 34 - dawn * 17;

    if (!V3) return;
    const since = V3.done === null || !V3.won ? -1 : w.t - V3.done;
    const fin = V3.finale;
    const fov = since < 0 ? 30 : 30 + smooth(clamp(since / 1.6)) * 22;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const show = since < 0.9 ? 0 : smooth(clamp((since - 0.9) / 1.4));
    fin.visible = show > 0.001;
    if (!fin.visible) return;
    // カメラの正面に貼る。盤が傾くぶんは親の向きで打ち消す
    camera.updateMatrixWorld();
    const dist = d, H = 2 * dist * Math.tan(camera.fov * Math.PI / 360);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), pos = camera.position.clone().addScaledVector(fwd, dist);
    // 見える範囲のまん中へ(画面の表示位置のずれを戻す)
    const centre = new THREE.Vector3(0, 0, 0.5).unproject(camera).sub(camera.position).normalize();
    pos.copy(camera.position).addScaledVector(centre, dist / Math.max(0.5, centre.dot(fwd)));
    fin.parent.updateWorldMatrix(true, false);
    fin.position.copy(fin.parent.worldToLocal(pos));
    fin.quaternion.copy(fin.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(camera.quaternion));
    fin.scale.setScalar(H);
    fin.userData.frame(w.t, show, camera.aspect);
  },
};
