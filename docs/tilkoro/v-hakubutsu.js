// 「しまわれた宝もの」の見た目。朝の大広間、引き出しの部屋、星の部屋、修復室、夕焼けのジオラマ、夜の収蔵庫。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

const GROUND = -6, UP = new THREE.Vector3(0, 1, 0), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const flat = (color, o = {}) => phys({ color, roughness: .6, ...o });
const glow = (color, e, k = 2) => phys({ color, roughness: .45, emissive: lin(e), emissiveIntensity: k });
const unlit = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
const add = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o });
let M;
const gem = (color, edge) => {
  const x = new THREE.MeshPhysicalMaterial({ color, roughness: .06, metalness: .1, clearcoat: 1, clearcoatRoughness: .03, flatShading: true, transparent: true, opacity: .62, emissive: lin(color), emissiveIntensity: .12 });
  x.onBeforeCompile = (sh) => { sh.uniforms.edge = { value: new THREE.Color(edge) }; sh.fragmentShader = 'uniform vec3 edge;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.2);\noutgoingLight += edge * rim * 1.15;\ndiffuseColor.a = mix(diffuseColor.a, 1., rim);\n#include <opaque_fragment>'); };
  return x;
};
// 生地の「窓の光」「足元の暗さ」のうち、要らない方をその材質だけ外す
const calm = (mat, over) => { const made = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { made(s); for (const [k, v] of Object.entries(over)) s.uniforms[k] = { value: new THREE.Vector2(...v) }; }; return mat; };
const NO_FOOT = { kFoot: [-1e3, 1] };
// ジオラマの区画の中だけ、上からの暖かい展示灯が当たる所を明るく、外れた所を青みの灰色に沈める
const DUSK = { value: new THREE.Matrix4() }; // 世界座標を面の座標に戻す
const POOL = `float pool(vec3 p) {
  float k = 0.;
  ${[[-24.5, -25, 4.5], [-17.5, -30.5, 4.5], [-21, -22, 3.5], [-22, -33, 4.5], [-27.5, -33, 3.5], [-15.5, -23.5, 3]].map(([x, z, r]) => `k = max(k, smoothstep(${(r * 1.5).toFixed(2)}, ${(r * .35).toFixed(2)}, length(p.xz - vec2(${x.toFixed(2)}, ${z.toFixed(2)}))));`).join('\n  ')}
  return k * smoothstep(-6.5, 1., p.y) * .75 + k * .25;
}`;
const SHOWN = (p) => `if (${p}.x > -31.5 && ${p}.x < -11.4 && ${p}.z > -40.5 && ${p}.z < -15.5 && ${p}.y < 10.)`;
function dusk(mat, rim = 1) {
  const made = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (s, renderer) => {
    made.call(mat, s, renderer);
    s.uniforms.dInv = DUSK;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 dInv; varying vec3 vDusk;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 dp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        dp = instanceMatrix * dp;
      #endif
      vDusk = (dInv * (modelMatrix * dp)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vDusk;\n${POOL}`).replace('#include <opaque_fragment>', `
      ${SHOWN('vDusk')} {
        outgoingLight *= mix(vec3(.6, .66, .75), vec3(1.14, 1.09, 1.0), pool(vDusk));
        float edge = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.) * smoothstep(-.1, .6, normal.y);
        outgoingLight += vec3(.3, .24, .15) * edge * ${rim.toFixed(2)};
      }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => key + 'show' + rim;
  return mat;
}
// 鮮やかな色は蝶・鉱物・染付・玉だけ。ほかはくるみ、くすんだ真ちゅう、古い骨、色あせた深緑、象牙色
const mats = () => M ||= {
  bone: kiji.bone('#d2b47c', { emissive: lin('#6a4820'), emissiveIntensity: .06 }), bone2: kiji.bone('#b4935c'),
  marble: kiji.marble('#d2c4a4'),
  deep: kiji.marble('#2e5a4c', { roughness: .3, scale: .3, tone: .9, wear: 1.2 }),
  lit: kiji.bone('#e8d2a0', { emissive: lin('#a8743a'), emissiveIntensity: .2 }),
  stone: kiji.stone('#a4947a'), darkstone: kiji.stone('#66645e', { dirt: '#20242e' }),
  wood: kiji.wood('#64391e'), wood2: kiji.wood('#8a5a30'), darkwood: kiji.wood('#3c220f', { tone: 1, roughness: .34 }),
  brass: kiji.brass('#ac8844'), iron: kiji.brass('#4c4638', { roughness: .5, metalness: .7 }),
  teal: kiji.marble('#3c685a', { roughness: .2, scale: .7, tone: 1.3 }), navy: kiji.velvet('#2e4234'), red: kiji.cloth('#7c3a28'),
  green: kiji.cloth('#2c6244', { dirt: '#08241a' }), olive: kiji.cloth('#817846'), straw: kiji.cloth('#a4874c', { scale: .9 }),
  cream: kiji.paper('#e2d2a8'), paper: kiji.paper('#b49060'), white: kiji.paper('#eadfc4'),
  pot: kiji.glaze('#dedfd4'), cobalt: kiji.glaze('#1c3f94', { dirt: '#0c1430' }),
  amber: glow('#e88a18', '#b85a00', .5), amberLit: glow('#ffc050', '#ff8a10', 2.4), lamp: glow('#fff0c0', '#ffb040', 3),
  violet: gem('#3660c0', '#8ab8ff'), aqua: gem('#3cbcb4', '#b0fff0'), core: glow('#cfe8ff', '#4c90e0', 1.1),
  rose: flat('#d88a94', { roughness: .15, flatShading: true }), gold: flat('#e8bc48', { metalness: .9, roughness: .2, flatShading: true }),
  soil: kiji.stone('#665038', { tone: .15, dirt: '#3c2c1c' }),
  tuft: flat('#ffffff', { vertexColors: true, roughness: .85 }),
  shell: kiji.glaze('#ecccb4', { roughness: .25 }), leaf: kiji.cloth('#646a3a', { side: THREE.DoubleSide }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#bfe4ff', transparent: true, opacity: .12, roughness: .05, depthWrite: false }),
  skylight: new THREE.MeshBasicMaterial({ color: '#dff0ff' }),
  wall: kiji.plaster('#d4c29c'),
};

// 床に接する物の足元 [x, z, 幅, 奥行き]。床の絵に影と映りこみを描くのに使う
const feet = [];

// まとめて描く道具
function Bag() {
  const parts = new Map();
  return {
    add(mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
      kiji.edge(geo);
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z);
      g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      if (min.y > GROUND - 1 && min.y < GROUND + .45 && max.x - min.x < 14 && max.z - min.z < 14) feet.push([(min.x + max.x) / 2, (min.z + max.z) / 2, max.x - min.x, max.z - min.z]);
      (parts.get(mat) || parts.set(mat, []).get(mat)).push(g);
    },
    box(mat, w, h, d, x, y, z, ry, rx, rz) { this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz); },
    cyl(mat, a, b, h, x, y, z, n = 12, ry, rx, rz) { this.add(mat, new THREE.CylinderGeometry(a, b, h, n), x, y, z, ry, rx, rz); },
    ball(mat, r, x, y, z, sx = 1, sy = 1, sz = 1, n = 12) { this.add(mat, new THREE.SphereGeometry(r, n, Math.max(6, n - 3)).scale(sx, sy, sz), x, y, z); },
    // 点を結ぶ丸棒
    rod(mat, p, q, r, n = 8) { const d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); const c = p.clone().add(q).multiplyScalar(.5); this.add(mat, g, c.x, c.y, c.z); },
    tube(mat, pts, r, seg = 12, n = 6) { this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, n)); },
    into(group, cast = false) { for (const [mat, list] of parts) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; group.add(m); } parts.clear(); },
  };
}

// 床の絵。1 枚が 4×4 マス
const tiles = (g, s, r, n, cols, gap, line) => { g.fillStyle = line; g.fillRect(0, 0, s, s); const c = s / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = cols[(x + y) % 2 ? 1 : 0]; g.fillRect(x * c + gap, y * c + gap, c - 2 * gap, c - 2 * gap); g.globalAlpha = .12; g.strokeStyle = '#5a4030'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x * c + r() * c, y * c); g.bezierCurveTo(x * c + r() * c, y * c + c * .3, x * c + r() * c, y * c + c * .7, x * c + r() * c, y * c + c); g.stroke(); } g.globalAlpha = 1; } };
const FLOOR = {
  parlor: (g, s, r) => { tiles(g, s, r, 4, ['#a09276', '#47523e'], 3, '#8a6c38'); g.strokeStyle = '#9c7a3a'; g.lineWidth = 8; g.beginPath(); g.arc(s / 2, s / 2, s * .34, 0, 7); g.stroke(); },
  slide: (g, s, r) => { tiles(g, s, r, 8, ['#74422a', '#56301c'], 3, '#2c180c'); },
  court: (g, s, r) => { tiles(g, s, r, 8, ['#57604a', '#343e2e'], 3, '#8a6c38'); },
  station: (g, s, r) => { // 引き出しの並んだ上の面
    g.fillStyle = '#3c220f'; g.fillRect(0, 0, s, s); const c = s / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#86562c', '#754a26', '#946434'][Math.floor(r() * 3)]; g.fillRect(x * c + 4, y * c + 4, c - 8, c - 8); g.fillStyle = '#e0d0a6'; g.fillRect(x * c + c * .3, y * c + c * .22, c * .4, c * .2); g.fillStyle = '#b49048'; g.beginPath(); g.arc(x * c + c / 2, y * c + c * .65, 9, 0, 7); g.fill(); }
  },
  cloth: (g, s, r) => { g.fillStyle = '#245646'; g.fillRect(0, 0, s, s); g.strokeStyle = '#c4a662'; g.lineWidth = 4; const c = s / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate((x + .5) * c, (y + .5) * c); g.beginPath(); for (let a = 0; a < 16; a += .2) g.lineTo(Math.cos(a) * a * 3, Math.sin(a) * a * 3); g.stroke(); g.restore(); } },
  tower: (g, s, r) => { // 星図
    g.fillStyle = '#182c74'; g.fillRect(0, 0, s, s); g.strokeStyle = '#c8a040'; g.lineWidth = 3;
    for (const k of [.16, .3, .45]) { g.beginPath(); g.arc(s / 2, s / 2, s * k, 0, 7); g.stroke(); }
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(i * Math.PI / 6) * s * .48, s / 2 + Math.sin(i * Math.PI / 6) * s * .48); g.stroke(); }
    g.fillStyle = '#f0d890'; for (let i = 0; i < 80; i++) { const x = r() * s, y = r() * s, w = r() < .1 ? 8 : 3; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); if (i % 6 === 0) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 60 - 30, y + r() * 60 - 30); g.stroke(); } }
  },
  fair: (g, s) => { g.fillStyle = '#9c7c3c'; g.fillRect(0, 0, s, s); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#b08e48' : '#86682e'; g.fillRect(i * s / 16, 0, s / 16, s); g.fillStyle = '#4a3010'; for (let k = 0; k < 40; k++) g.fillRect(i * s / 16, k * s / 40, k % 5 ? 9 : 20, 2); } },
  table: (g, s, r) => { // 修復の机。緑の下敷きに方眼
    g.fillStyle = '#31634e'; g.fillRect(0, 0, s, s); g.strokeStyle = '#d8d4b4'; for (let i = 0; i <= 16; i++) { g.lineWidth = i % 4 ? 1 : 3; g.globalAlpha = i % 4 ? .35 : .7; const k = i * s / 16; g.beginPath(); g.moveTo(k, 0); g.lineTo(k, s); g.moveTo(0, k); g.lineTo(s, k); g.stroke(); } g.globalAlpha = 1;
  },
  lawn: (g, s, r) => { // 踏み固めた砂に枯れ草と小石
    g.fillStyle = '#c2ae88'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) { g.fillStyle = ['#d8c8a2', '#a08a66', '#cab690', '#8a7658'][i % 4]; g.beginPath(); g.ellipse(r() * s, r() * s, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, 7); g.fill(); }
    g.lineWidth = 2; for (let i = 0; i < 700; i++) { g.strokeStyle = ['#e2d29c', '#8c7a4c', '#c4ae72', '#776440'][i % 4]; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 10 - 5, y - 8 - r() * 14); g.stroke(); }
  },
  leaf: (g, s, r) => { tiles(g, s, r, 4, ['#66728a', '#525c72'], 3, '#222838'); g.fillStyle = '#a88c48'; const c = s / 4; for (let x = 0; x <= 4; x++) for (let y = 0; y <= 4; y++) { g.beginPath(); g.arc(x * c, y * c, 8, 0, 7); g.fill(); } },
};
function floorMat(name) {
  const k = FLOOR[name] ? name : 'parlor', map = canvasTex(512, (g, s) => FLOOR[k](g, s, rng(k.length * 37 + 5)));
  const kind = { parlor: 'marble', court: 'stone', leaf: 'stone', tower: 'velvet', cloth: 'cloth', table: 'cloth', lawn: 'stone', fair: 'brass' }[k] || 'wood';
  const metal = k === 'fair', soft = kind === 'cloth' || kind === 'velvet';
  const mat = phys({ map, bumpMap: map, bumpScale: .8, vertexColors: true, roughness: metal ? .4 : soft ? .9 : .34, metalness: metal ? .6 : 0, clearcoat: metal || soft ? 0 : .45, clearcoatRoughness: .2 });
  const dirt = { tower: '#08102c', table: '#0c2a20', cloth: '#06281c', leaf: '#1a2644' }[k];
  if (k === 'lawn') return dusk(calm(kiji.on(Object.assign(mat, { roughness: .8, clearcoat: 0 }), 'cloth', { tone: 0, bump: .3, wear: 0, up: false }), NO_FOOT), .3);
  return kiji.on(mat, kind, { scale: .3, tone: k === 'table' ? .55 : soft ? .8 : .65, wear: 0, up: false, ...(dirt && { dirt }) });
}

function pic(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), rng(w + h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// クジラの骨。curve に沿って背骨を通し、あばらは道の下まで回り込む
function whaleRibs(bag, curve, m, { n = 9, from = .12, to = .82, high = 3.1, wide = 2.3, low = -.5, full = false } = {}) {
  const at = (t) => { const p = curve.getPoint(t), d = curve.getTangent(t); return [p, d, V3(-d.z, 0, d.x).normalize()]; };
  for (let i = 0; i <= 26; i++) { const t = from - .06 + (to - from + .12) * i / 26, [p, d] = at(Math.max(0, Math.min(1, t))), ry = Math.atan2(-d.z, d.x); bag.cyl(m.bone, .24, .24, .34, p.x, p.y + high, p.z, 8, ry, 0, Math.PI / 2); bag.box(m.bone2, .12, .55, .12, p.x, p.y + high + .34, p.z, ry, 0, .35); }
  for (let i = 0; i < n; i++) {
    const t = from + (to - from) * i / (n - 1), [p, d, side] = at(t), k = .82 + .18 * Math.sin(Math.PI * i / (n - 1));
    for (const s of [-1, 1]) {
      const near = !full && side.x * s + side.z * s > .25; // カメラ側のあばらは短くして玉を隠さない
      const q = (w, h, f = 0) => p.clone().addScaledVector(side, s * w * k).addScaledVector(d, f).add(V3(0, h, 0));
      if (near) bag.tube(m.bone, [q(.1, high), q(wide * .6, high * .95, .1), q(wide * .85, high * .72, .2)], .09, 8, 5);
      else bag.tube(m.bone, [q(.1, high), q(wide * .75, high * .86, .1), q(wide, high * .45, .25), q(wide * .95, .5, .4), q(wide * .7, low, .5)], .11, 14, 5);
    }
  }
}
// 頭と尾。p は背骨の端、d は頭の向く向き
function skull(bag, p, d, m, k = 1) {
  const ry = Math.atan2(-d.z, d.x), s = V3(-d.z, 0, d.x), a = (f, h, w = 0) => p.clone().addScaledVector(d, f * k).addScaledVector(s, w * k).add(V3(0, h * k, 0));
  const c = a(.9, 0); bag.add(m.bone, new THREE.SphereGeometry(1.1 * k, 14, 10).scale(1.25, .7, .85), c.x, c.y, c.z, ry);
  for (const w of [-1, 1]) {
    bag.tube(m.bone, [a(1.2, .1, .5 * w), a(3, .05, .5 * w), a(4.6, -.35, .12 * w)], .24 * k, 12, 6);
    bag.tube(m.bone2, [a(.5, -.5, .9 * w), a(2.4, -1.25, 1.1 * w), a(4.5, -.8, .1 * w)], .16 * k, 12, 6);
    bag.tube(m.bone2, [a(.7, .1, .9 * w), a(1.1, .55, 1 * w), a(1.7, .5, .92 * w), a(2, .05, .8 * w)], .13 * k, 10, 5);
    bag.tube(m.bone2, [a(-.8, -.9, 1.3 * w), a(-1.6, -2, 2.4 * w), a(-2.8, -2.6, 2.7 * w)], .2 * k, 10, 5);
  }
}
function tail(bag, p, d, m, k = 1) {
  const s = V3(-d.z, 0, d.x), a = (f, h, w = 0) => p.clone().addScaledVector(d, f * k).addScaledVector(s, w * k).add(V3(0, h * k, 0));
  bag.tube(m.bone2, [a(0, 0), a(1.35, -.16), a(2.7, -.66), a(3.6, -1.15)], .08 * k, 12, 5);
  for (let i = 1; i <= 8; i++) { const c = a(i * .45, -i * i * .018); bag.ball(m.bone, (.24 - i * .022) * k, c.x, c.y, c.z); }
  for (const w of [-1, 1]) bag.tube(m.bone2, [a(3.6, -1.15), a(4.3, -1.2, .9 * w), a(5.1, -1.15, 1.7 * w)], .12 * k, 8, 5);
}

const end = { low: 0, stage: null };
const zones = [];
// 奥の壁。玉がその手前にいる間だけ見せる
function zone(kit, show) { const g = new THREE.Group(); kit.group.add(g); zones.push([g, show]); return g; }

function ground(kit) {
  const x0 = -90, x1 = 50, z0 = -84, z1 = 50, S = 4096;
  const map = pic(S, S, (g, r) => {
    const P = (x, z) => [(x - x0) / (x1 - x0) * S, (z - z0) / (z1 - z0) * S], k = S / (x1 - x0);
    const fill = (xa, za, xb, zb, c) => { g.fillStyle = c; const [a, b] = P(xa, za), [c2, d] = P(xb, zb); g.fillRect(a, b, c2 - a, d - b); };
    const path = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...P(...q)) : g.moveTo(...P(...q))); g.stroke(); };
    // 石のタイル: 市松の濃淡、明るい縁、筋かまだらの石の目、暗い目地
    const tile = (xa, za, xb, zb, w, cols, joint, vein, speck) => {
      fill(xa, za, xb, zb, joint);
      for (let x = xa, i = 0; x < xb; x += w, i++) for (let z = za, j = 0; z < zb; z += w, j++) {
        const xe = Math.min(xb, x + w) - .1, ze = Math.min(zb, z + w) - .1, W = xe - x, D = ze - z;
        if (W <= 0 || D <= 0) continue;
        fill(x, z, xe, ze, cols[(i + j) % 2]);
        g.globalAlpha = .08 + r() * .08; fill(x, z, xe, ze, r() < .5 ? '#000' : '#fff');
        g.globalAlpha = .3; path([[x, ze], [x, z], [xe, z]], '#fff', 2.5);
        for (let v = 0; v < 2; v++) { g.globalAlpha = .16 + r() * .2; const q = [[x + r() * W, z]]; for (let n = 1; n <= 5; n++) q.push([Math.max(x, Math.min(xe, q[n - 1][0] + (r() - .5) * W * .5)), z + D * n / 5]); path(q, vein, 1.5 + r() * 2); }
        g.globalAlpha = .2; for (let n = 0; n < 14; n++) { const a = x + r() * (W - .12), b = z + r() * (D - .12); fill(a, b, a + .09, b + .09, speck); }
        g.globalAlpha = 1;
      }
    };
    tile(x0, z0, x1, z1, 2.6, ['#4a5568', '#667286'], '#161a24', '#c8d4e8', '#10141c');
    tile(2, -4, x1, z1, 2.4, ['#2e3844', '#7c766c'], '#14161a', '#e8e0d0', '#20242c');
    tile(-13, -3, 2, z1, 1.8, ['#1e3830', '#48685a'], '#0c1814', '#c0e0c8', '#081410');
    tile(-13, -21, 2, -3, 2.6, ['#14246a', '#3c58bc'], '#070b22', '#9cb8ff', '#c8d8ff');
    tile(-70, -68, -22, -34, 3, ['#24365c', '#40588a'], '#0c1224', '#a8c0e8', '#0c1430');
    tile(-36, -38, -13, -23, 2.5, ['#2c4450', '#4c6870'], '#10181c', '#c8e0e0', '#10181c');
    // 寄せ木: z の向きに長い板。継ぎ目と、板に沿う木目
    fill(-36, -23, -13, -4, '#1c0c04');
    for (let x = -36; x < -13.1; x += 1.15) for (let z = -23 - r() * 5; z < -4;) {
      const len = 4 + r() * 4, za = Math.max(-23, z), zb = Math.min(-4, z + len - .12), xb = Math.min(-13, x + 1.04);
      if (zb > za) {
        fill(x, za, xb, zb, ['#7a441e', '#97592a', '#5e3216', '#a86a34'][Math.floor(r() * 4)]);
        for (let n = 0; n < 6; n++) { const a = x + .08 + r() * (xb - x - .16); g.globalAlpha = .35 + r() * .35; path([[a, za], [a + (r() - .5) * .12, (za + zb) / 2], [a, zb]], r() < .7 ? '#2a1204' : '#e0a864', 1.5 + r() * 1.5); }
        g.globalAlpha = .35; path([[x, zb], [x, za], [xb, za]], '#ffd8a0', 2); g.globalAlpha = 1;
      }
      z += len;
    }
    // 大広間の床の羅針の模様
    const [cx, cy] = P(14, 9);
    for (const [rr, c] of [[9, '#8a6c34'], [8.4, '#14241e'], [6, '#b0a078'], [5.4, '#182a3c']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, rr * k, 0, 7); g.fill(); }
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#b08a3c' : '#4c6c58'; g.beginPath(); g.moveTo(cx, cy); const a = i * Math.PI / 8, L = (i % 2 ? 3.4 : 5.2) * k; g.lineTo(cx + Math.cos(a - .2) * L * .3, cy + Math.sin(a - .2) * L * .3); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); g.lineTo(cx + Math.cos(a + .2) * L * .3, cy + Math.sin(a + .2) * L * .3); g.fill(); }
    // 奥の 2 辺は夜へ溶かす
    g.globalCompositeOperation = 'destination-out';
    for (const [x, y] of [[1, 0], [0, 1]]) { const q = g.createLinearGradient(0, 0, x * 30 * k, y * 30 * k); q.addColorStop(0, '#000'); q.addColorStop(.35, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); }
  });
  map.anisotropy = 8;
  const mat = kiji.on(phys({ map, transparent: true, color: '#9c9c9c', roughness: .26, clearcoat: .7, clearcoatRoughness: .1 }), 'wood', { scale: .14, tone: 0, bump: 0, wear: 0, rough: .12 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), calm(mat, NO_FOOT));
  p.userData.paint = map;
  p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, GROUND, (z0 + z1) / 2); p.receiveShadow = true; p.renderOrder = -5; kit.group.add(p);
  return { map, x0, z0, k: S / (x1 - x0) };
}

// 台の下と柱の根もとの暗さと、磨いた床に落ちるぼんやりした映りこみ
function grounding({ map, x0, z0, k }) {
  const g = map.image.getContext('2d');
  const soft = (x, z, rx, rz, rgb, a) => {
    g.save(); g.translate((x - x0) * k, (z - z0) * k); g.scale(rx * k, rz * k);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(.55, `rgba(${rgb},${a * .7})`); q.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
  };
  for (const [x, z, w, d] of feet) soft(x, z, w * .9 + .5, d * .9 + .5, '2,5,16', .7);
  g.globalCompositeOperation = 'lighter';
  for (const [x, z, w, d] of feet) if (w > .8) soft(x + d * .5 + .6, z + d * .5 + .6, w * .4, d * .9 + 1.2, '90,100,130', .14);
  g.globalCompositeOperation = 'source-over';
  map.needsUpdate = true;
}

function hall(kit, m, r) {
  const bag = Bag(), rows = [[15.1, 3, 19], [12, 2.7, 19.5], [8.6, 2.2, 18], [6.8, 1.7, 15], [7.2, 1.2, 11.6], [9.4, .8, 9.4], [10.5, .6, 7.9]];
  const curve = new THREE.CatmullRomCurve3(rows.map((p) => V3(...p)));
  const bone = { ...m, bone: m.lit, bone2: m.lit }, bones = Bag();
  whaleRibs(bones, curve, bone, { n: 7, from: .2, to: .74, high: 3.5, wide: 2.4 });
  { const p = curve.getPoint(.82), d = curve.getTangent(.82).setY(0).normalize(); skull(bones, p.clone().add(V3(0, 4.6, 0)), d, bone, .8); }
  { const p = curve.getPoint(.14), d = curve.getTangent(.14).setY(0).normalize().negate(); tail(bones, p.clone().add(V3(0, 3.1, 0)), d, bone, 1); }
  // 吊り綱
  for (const t of [.25, .5, .72]) { const p = curve.getPoint(t); bag.rod(m.iron, p.clone().add(V3(0, 3.4, 0)), p.clone().add(V3(0, 16, 0)), .03, 4); }
  // 道を支える石のアーチと柱
  for (const t of [.17, .39, .61, .83]) {
    const p = curve.getPoint(t), d = curve.getTangent(t), s = V3(-d.z, 0, d.x).normalize(), ry = Math.atan2(-d.z, d.x), h = p.y - .5 - GROUND;
    for (const q of [-1, 1]) { const c = p.clone().addScaledVector(s, q * .8); bag.cyl(m.deep, .26, .32, h, c.x, GROUND + h / 2, c.z, 10); bag.box(m.stone, .9, .4, .9, c.x, GROUND + .2, c.z, ry); }
    bag.box(m.deep, .7, .4, 2.6, p.x, p.y - .55, p.z, ry); bag.add(m.brass, new THREE.TorusGeometry(.8, .14, 6, 14, Math.PI), p.x, p.y - 1.55, p.z, ry + Math.PI / 2);
  }
  // 張り出し台の下: 標本棚。琥珀の欠けたくぼみがある
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const x = 15.5 + i, y = 2.2 - j * 1.35; bag.box(m.wood, .94, 1.25, .2, x, y, 21.05); bag.box(m.cream, .4, .2, .04, x, y + .2, 21.17); bag.ball(m.brass, .09, x, y - .2, 21.18); }
  // 見学用の柱列 (奥)
  for (let i = 0; i < 7; i++) for (const [x, z] of [[-.5 + i * 4.2, -3], [2, 1.2 + i * 4.2]]) {
    if (x === 2 && z < 9) continue; if (z === -3 && x < 5) continue;
    bag.cyl(m.deep, .55, .65, 12, x, GROUND + 6, z, 14); bag.box(m.darkwood, 1.7, .5, 1.7, x, GROUND + .25, z); bag.box(m.darkwood, 1.6, .5, 1.6, x, GROUND + 12.2, z);
  }
  // 床の小さな展示: 台と大きな巻き貝・卵
  for (const [x, z, kind] of [[20, 10, 0], [17, 4, 1], [22, 15, 1], [12, 24, 0]]) {
    bag.cyl(m.wood, 1.2, 1.35, 2, x, GROUND + 1, z, 20); bag.cyl(m.brass, 1.25, 1.25, .12, x, GROUND + 2.05, z, 20);
    if (kind) for (let i = 0; i < 9; i++) bag.add(m.stone, new THREE.TorusGeometry(.2 + i * .09, .16 + i * .045, 8, 14), x, GROUND + 3 - i * .02, z + 1 - i * .2, i * .18);
    else { bag.ball(m.teal, .8, x, GROUND + 3, z, .85, 1.15, .85, 18); bag.add(m.brass, new THREE.TorusGeometry(.62, .06, 6, 20), x, GROUND + 2.35, z, 0, Math.PI / 2); }
  }
  bag.into(kit.group);
  bones.into(kit.group, true);
  // 奥の壁と天窓
  const back = zone(kit, (b) => b.x > 4 && b.z > 2), wb = Bag();
  for (let i = 0; i < 6; i++) {
    const x = 3 + i * 6;
    wb.box(m.marble, 1.4, 20, 1.2, x - 3, GROUND + 10, -5);
    wb.add(m.brass, new THREE.TorusGeometry(2.3, .45, 6, 18, Math.PI), x, 5.5, -5);
  }
  wb.box(m.darkwood, 40, 1.1, 1.6, 18, 9.6, -5); wb.box(m.navy, 40, 8, .4, 18, GROUND + 4, -5.6);
  for (let i = 0; i < 24; i++) wb.box(m.brass, .12, 3.2, .12, .5 + i * 1.6, -.4 + 0, -5.3);
  wb.box(m.brass, 40, .16, .3, 18, 1.25, -5.3);
  wb.into(back);
  const skyMap = pic(512, 512, (g, rr) => {
    const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#79b8ee'); q.addColorStop(1, '#ffeccc'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(rr() * 512, 80 + rr() * 300, 20 + rr() * 60, 10 + rr() * 20, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#8a7458'; g.lineWidth = 12; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * 85, 0); g.lineTo(i * 85, 512); g.moveTo(0, i * 85); g.lineTo(512, i * 85); g.stroke(); }
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), unlit(skyMap, { fog: false, color: '#6c7478' })); sky.position.set(18, 7, -6.4); back.add(sky);
}

function minerals(kit, m, r) {
  const bag = Bag(), an = kit.anim;
  // 坂の手前の面から引き出しが順に開く
  const drawers = [];
  for (let i = 0; i < 6; i++) {
    const x = 7.2 - i * 1.5, top = .6 + (8 - x) / 9 * 1.6 - .5, d = new THREE.Group(), b = Bag();
    b.box(m.wood, 1.36, .18, 1.5, 0, -.3, 0); b.box(m.wood, 1.4, .72, .14, 0, -.03, .75); b.ball(m.brass, .1, 0, -.1, .88); b.box(m.cream, .46, .16, .04, 0, .14, .84);
    for (const s of [-1, 1]) b.box(m.wood, .1, .4, 1.5, s * .63, -.1, 0);
    b.box(m.wood, 1.16, .04, 1.3, 0, -.2, 0);
    for (let k = 0; k < 5; k++) { const q = [m.violet, m.aqua, m.rose, m.gold, m.shell][i % 5]; b.add(q, k % 2 ? new THREE.IcosahedronGeometry(.2, 0) : new THREE.OctahedronGeometry(.23), -.36 + (k % 2) * .72, .02, -.45 + k * .24, k); }
    b.into(d); kit.group.add(d); d.position.set(x, top, 5.4); drawers.push([d, x]);
    for (let j = 1; j < 5; j++) { const y = top - j * .95; if (y < GROUND + .5) break; bag.box(m.wood, 1.4, .84, .2, x, y, 6.05); bag.ball(m.brass, .1, x, y - .1, 6.2); bag.box(m.cream, .46, .16, .04, x, y + .18, 6.17); }
  }
  an.push((t, w) => { const b = w.ball; for (const [d, x] of drawers) { const want = b && b.z < 9 && b.x < x + 3.5 ? 1 : 0; d.userData.k = (d.userData.k || 0) + (want - (d.userData.k || 0)) * .08; d.position.z = 5.4 + d.userData.k * 1.3; } });
  // 大きな結晶の群れと巻き貝
  const crystal = (x, y, z, s, mat) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? .45 * s : 0, h = s * (i ? 1 + r() : 2.6); const g = new THREE.CylinderGeometry(0, .3 * s, h * .35, 6).translate(0, h * .5 + h * .175, 0), c = new THREE.CylinderGeometry(.3 * s, .34 * s, h * .5, 6).translate(0, h * .25, 0); for (const geo of [g, c]) { geo.rotateZ(i ? .45 : 0); geo.rotateY(a); bag.add(mat, geo, x + Math.cos(a) * q, y, z - Math.sin(a) * q); } if (mat !== m.gold) { const core = new THREE.CylinderGeometry(0, .085 * s, h * .66, 5).translate(0, h * .33, 0); core.rotateZ(i ? .45 : 0); core.rotateY(a); bag.add(m.core, core, x + Math.cos(a) * q, y, z - Math.sin(a) * q); } } bag.add(m.darkstone, new THREE.DodecahedronGeometry(s * .8, 0).scale(1.3, .6, 1.3), x, y, z); };
  const stand = (x, y, z, w) => { bag.cyl(m.wood, w, w * 1.15, y - GROUND, x, (y + GROUND) / 2, z, 16); bag.cyl(m.brass, w * 1.08, w * 1.08, .14, x, y, z, 16); };
  stand(4.5, -1, .2, 1.3); crystal(4.5, -.9, .2, 1.3, m.violet);
  stand(-.5, .2, -.2, 1); crystal(-.5, .3, -.2, .9, m.aqua);
  stand(-9.3, 1, 2.4, 1.5); crystal(-9.3, 1.1, 2.4, 1.5, m.violet);
  stand(1.4, -2, 11, 1.4); crystal(1.4, -1.9, 11, 1.2, m.gold);
  stand(-5, -2, 10.5, 1.2); for (let i = 0; i < 12; i++) bag.add(m.shell, new THREE.TorusGeometry(.14 + i * .085, .12 + i * .045, 8, 16), -5 + i * .06, -.9 - i * .01, 11.2 - i * .12, i * .2);
  stand(6, -3.5, 10, .9); for (let i = 0; i < 9; i++) bag.cyl(i % 2 ? m.rose : m.shell, .1, .22, 1.3, 6 + Math.cos(i) * .4, -2.9, 10 + Math.sin(i) * .4, 6, i, .4);
  bag.into(kit.group, true);
  // 奥の壁: 蝶の標本箱が青く光る
  const back = zone(kit, (b) => b.x > -8 && b.x < 10 && b.z > -1 && b.z < 9 && b.y < 4), wb = Bag();
  wb.box(m.navy, 22, 16, .4, -1, 0, -3); wb.box(m.darkwood, 22, .5, 1, -1, 8.2, -2.8);
  const panes = [];
  const spots = [[-.62, .48], [.62, .48], [-.62, -.46], [.62, -.46]];
  // 標本の台紙。羽の下に淡い影
  const cards = [0, 1, 2].map((k) => unlit(pic(256, 192, (g) => {
    g.fillStyle = ['#d8c8a0', '#2a4436', '#d0bc92'][k]; g.fillRect(0, 0, 256, 192);
    const v = g.createLinearGradient(0, 0, 0, 192); v.addColorStop(0, 'rgba(20,10,4,.35)'); v.addColorStop(.3, 'rgba(20,10,4,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 192);
    for (const [x, y] of spots) { const cx = 128 + x * 95, cy = 96 - y * 96; const q = g.createRadialGradient(cx + 7, cy + 9, 4, cx + 7, cy + 9, 40); q.addColorStop(0, 'rgba(20,10,4,.42)'); q.addColorStop(1, 'rgba(20,10,4,0)'); g.fillStyle = q; g.fillRect(cx - 40, cy - 34, 94, 90); g.fillStyle = '#b89c60'; g.fillRect(cx - 14, cy + 34, 28, 8); }
  }), { color: '#d0dcea' }));
  const wingSkins = [['#0c48c0', '#58c8ff'], ['#0a7c9c', '#90fff0'], ['#c05410', '#ffd060']].map(([deep, bright]) => {
    const map = pic(128, 256, (g, rr) => {
      const q = g.createRadialGradient(0, 128, 8, 0, 128, 130); q.addColorStop(0, '#140c14'); q.addColorStop(.18, deep); q.addColorStop(.62, bright); q.addColorStop(.86, deep); q.addColorStop(1, '#140c14'); g.fillStyle = q; g.fillRect(0, 0, 128, 256);
      g.strokeStyle = 'rgba(12,6,14,.75)'; g.lineWidth = 1.6; for (let i = 0; i < 11; i++) { const a = -1.3 + i * .26; g.beginPath(); g.moveTo(0, 128); g.quadraticCurveTo(60 * Math.cos(a), 128 + 46 * Math.sin(a), 150 * Math.cos(a + .1), 128 + 150 * Math.sin(a + .1)); g.stroke(); }
      for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,240,${.25 + rr() * .5})`; const a = -1.4 + rr() * 2.8, d = 96 + rr() * 26; g.beginPath(); g.arc(d * Math.cos(a), 128 + d * Math.sin(a), .8 + rr() * 1.8, 0, 7); g.fill(); }
    });
    map.repeat.set(1, .5); map.offset.set(0, .5);
    return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .17, roughness: .3, metalness: .25, side: THREE.DoubleSide });
  });
  const wing = (points) => { const shape = new THREE.Shape(); shape.moveTo(0, points[0]); for (const [a, b, c, d] of points[1]) shape.quadraticCurveTo(a, b, c, d); return new THREE.ExtrudeGeometry(shape, { depth: .035, bevelEnabled: false, curveSegments: 4 }); };
  const shapes = [wing([.04, [[.3, 1, .92, .92], [1.1, .86, .82, .42], [.66, .04, .04, -.02]]]), wing([-.02, [[.62, 0, .72, -.34], [.8, -.74, .44, -.76], [.14, -.72, .03, -.1]]])];
  // 外へ行くほど持ち上がる
  const half = (geo, side) => { const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) + .46 * x * x); if (Math.abs(n.getZ(i)) > .5) { const k = Math.sign(n.getZ(i)), len = Math.hypot(.92 * x, 1); n.setXYZ(i, -k * .92 * x / len * side, 0, k / len); } else n.setX(i, n.getX(i) * side); p.setX(i, x * side); } if (side < 0) for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const u = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = u; } return g; };
  const halves = shapes.flatMap((w) => [half(w, 1), half(w, -1)]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const x = -10 + i * 3.6, y = -.5 + j * 2.8 + (i % 2) * .5, kind = (i + j) % 3;
    wb.box(m.wood, 3, 2.3, .3, x, y, -2.75);
    for (const sx of [-1, 1]) wb.box(m.brass, .08, 2.14, .14, x + sx * 1.39, y, -2.56);
    for (const sy of [-1, 1]) wb.box(m.brass, 2.86, .08, .14, x, y + sy * 1.04, -2.56);
    wb.add(cards[kind], new THREE.PlaneGeometry(2.7, 2), x, y, -2.58);
    spots.forEach(([sx, sy], q) => {
      const tone = (kind + (q === 1 || q === 2)) % 3, size = .5 + ((i + j + q) % 3) * .05, tilt = ((i * 3 + q) % 5 - 2) * .09;
      for (const h of halves) wb.add(wingSkins[tone], h.clone().scale(size, size, size), x + sx * .95, y + sy * .96, -2.46, 0, 0, tilt);
      wb.add(m.darkwood, new THREE.CapsuleGeometry(.04, size * .8, 2, 6), x + sx * .95, y + sy * .96, -2.4, 0, 0, tilt);
      for (const a of [-1, 1]) wb.rod(m.darkwood, V3(x + sx * .95, y + sy * .96 + size * .4, -2.4), V3(x + sx * .95 + a * size * .3, y + sy * .96 + size * .95, -2.34), .012, 3);
    });
    panes.push(new THREE.PlaneGeometry(2.7, 2).translate(x, y, -2.1));
  }
  for (const [x, y] of LAMPS.filter((v) => v[2] === .5)) { wb.rod(m.brass, V3(x, y + .5, -2.8), V3(x, y + .5, -2), .06, 6); wb.cyl(m.brass, .2, .2, 1.5, x, y + .5, -2, 16, 0, 0, Math.PI / 2); wb.box(m.lamp, 1.3, .08, .2, x, y + .31, -2); }
  glint(back, panes, .2);
  for (let j = 0; j < 14; j++) { wb.box(m.wood2, 1.4, .9, .3, -12.2, GROUND + 1 + j, -2.7); wb.ball(m.brass, .09, -12.2, GROUND + 1 + j, -2.5); }
  wb.into(back);
}

function astronomy(kit, m, r) {
  const bag = Bag(), an = kit.anim;
  // 惑星儀の中心。腕の先に乗り物がつく
  const sun = V3(-9.6, 2.6, -3);
  bag.cyl(m.darkwood, 1.9, 2.2, 1, sun.x, GROUND + .5, sun.z, 24); bag.cyl(m.brass, .35, .6, sun.y - GROUND, sun.x, (sun.y + GROUND) / 2, sun.z, 16);
  for (const [y, rr] of [[GROUND + 2, 1.5], [GROUND + 3, 1.1], [0, .8]]) bag.add(m.brass, new THREE.TorusGeometry(rr, .09, 6, 36), sun.x, y, sun.z, 0, Math.PI / 2);
  bag.into(kit.group, true);
  const sunball = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 18), glow('#ffcc50', '#ff9a20', 1.4)); sunball.position.copy(sun).add(V3(0, 1, 0)); kit.group.add(sunball);
  const planets = [[2.4, .42, m.aqua, .5, 2.2], [3.2, .6, m.red, -.3, 1.2], [4.1, .5, m.cobalt, .22, 3.4]].map(([rad, size, mat, sp, h], i) => {
    const o = new THREE.Group(), b = Bag(); b.rod(m.brass, V3(0, 0, 0), V3(rad, 0, 0), .05); b.rod(m.brass, V3(rad, 0, 0), V3(rad, h * .4, 0), .05); b.ball(mat, size, rad, h * .4 + size * .6, 0, 1, 1, 1, 20); if (i === 1) b.add(m.cream, new THREE.TorusGeometry(size * 1.5, .06, 5, 30), rad, h * .4 + size * .6, 0, 0, Math.PI / 2 + .3); b.into(o, true);
    o.position.set(sun.x, sun.y - .8 - i * .9, sun.z); kit.group.add(o); an.push((t) => { o.rotation.y = t * sp + i * 2.1; });
    return o;
  });
  // 大きな地球儀と天球儀
  const globe = new THREE.Mesh(new THREE.SphereGeometry(3, 52, 36), calm(kiji.on(phys({ map: oldGlobe(), roughness: .34, clearcoat: .8, clearcoatRoughness: .12 }), 'paper', { tone: .07, bump: .08, wear: 0, dirt: '#4a3418' }), NO_FOOT)); globe.position.set(-11.5, 4, -19); globe.rotation.z = .4; kit.group.add(globe); an.push((t) => { globe.rotation.y = t * .15; });
  const g2 = Bag();
  g2.add(m.brass, new THREE.TorusGeometry(3.4, .14, 8, 64), -11.5, 4, -19, -.78, 0, 0); g2.add(m.brass, new THREE.TorusGeometry(3.7, .1, 6, 64), -11.5, 4, -19, 0, Math.PI / 2, 0);
  g2.cyl(m.darkwood, .5, 1.6, 6.4, -11.5, GROUND + 3.2, -19, 16);
  g2.cyl(m.darkwood, 1.5, .55, .55, -11.5, .75, -19, 24); g2.cyl(m.brass, .2, .2, .5, -11.5, 1.08, -19, 10); g2.cyl(m.brass, .66, .66, .14, -11.5, .42, -19, 20);
  for (let i = 0; i < 4; i++) g2.add(m.brass, new THREE.TorusGeometry(1.7, .07, 5, 40), 2.2, 4.5, -12, i * .8, i === 3 ? Math.PI / 2 : .2);
  g2.ball(m.gold, .5, 2.2, 4.5, -12); g2.cyl(m.darkwood, .3, .9, 8.6, 2.2, GROUND + 4.3, -12, 12);
  // 望遠鏡
  g2.rod(m.brass, V3(-4, 7.6, -19), V3(1, 11, -22), .55, 14); g2.rod(m.darkwood, V3(-4.6, 7.2, -18.6), V3(-4, 7.6, -19), .35, 10); g2.cyl(m.darkwood, .2, .7, 13.4, -2.5, GROUND + 6.7, -20, 10);
  g2.into(kit.group, true);
  // 乗り物への腕
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, 1, 10).translate(0, .5, 0), m.brass); arm.castShadow = true; kit.group.add(arm);
  const cage = kit.lv.movers?.find((q) => q.skin === 'orrery'); arm.userData.cage = cage;
  end.arm = (w) => { const c = w.movers?.find((q) => q.skin === 'orrery'); if (!c) return; const d = V3(c.px, c.py - .5, c.pz).sub(sun); arm.position.copy(sun); arm.quaternion.setFromUnitVectors(UP, d.clone().normalize()); arm.scale.y = d.length(); };
  an.push((t, w) => end.arm(w));
  // 丸天井と星
  const back = zone(kit, (b) => b.z < 1.2 && b.x > -13 && b.z > -15 && b.y < 8);
  const domeMap = pic(1024, 512, (g, rr) => {
    const night = g.createLinearGradient(0, 100, 0, 512); night.addColorStop(0, '#070b22'); night.addColorStop(1, '#18244f'); g.fillStyle = night; g.fillRect(0, 0, 1024, 512);
    // 真ちゅうの灯りが骨組みの根元を少し暖める
    for (let i = 0; i <= 16; i++) { g.save(); g.translate(i * 64, 420); g.scale(1, 5); const q = g.createRadialGradient(0, 0, 0, 0, 0, 30); q.addColorStop(0, 'rgba(150,96,44,.34)'); q.addColorStop(1, 'rgba(150,96,44,0)'); g.fillStyle = q; g.fillRect(-30, -30, 60, 60); g.restore(); }
    g.strokeStyle = 'rgba(232,192,100,.6)'; g.lineWidth = 3;
    for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); }
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, i * 100); g.lineTo(1024, i * 100); g.stroke(); }
    for (let i = 0; i < 800; i++) {
      const x = rr() * 1024, y = rr() * 512, big = rr() ** 6, tint = ['255,240,190', '255,252,240', '190,212,255'][i % 3];
      g.fillStyle = `rgba(${tint},${.2 + rr() * .4 + big * .4})`; g.beginPath(); g.arc(x, y, .6 + big * 3.6 + rr() * .7, 0, 7); g.fill();
      if (big > .55) { g.fillStyle = `rgba(${tint},.14)`; g.beginPath(); g.arc(x, y, 5 + big * 9, 0, 7); g.fill(); }
    }
    g.fillStyle = '#d8c488';
    for (let k = 0; k < 9; k++) { let x = rr() * 960, y = 60 + rr() * 380; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 5; i++) { x += rr() * 80 - 30; y += rr() * 80 - 40; g.lineTo(x, y); g.arc(x, y, 4, 0, 7); } g.stroke(); }
  });
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 26, 40, 1, true, Math.PI * .9, Math.PI * .7), unlit(domeMap, { side: THREE.BackSide, fog: false }));
  dome.position.set(1, 5, -10); back.add(dome);
  const wb = Bag(); for (let i = 0; i <= 8; i++) { const a = Math.PI * .9 + i / 8 * Math.PI * .7, x = 1 + Math.sin(a) * 16.6, z = -10 + Math.cos(a) * 16.6; wb.cyl(m.brass, .25, .25, 26, x, 5, z, 8); wb.box(m.darkwood, 1.4, 1.2, 1.4, x, GROUND + .6, z); } wb.into(back);
}

function restore(kit, m, r) {
  const bag = Bag(), an = kit.anim;
  // 道の下は脚のある大机と引き出し
  for (const x of [-24.6, -15.4]) for (const z of [-17.6, -11.4]) bag.cyl(m.darkwood, .3, .22, 5.2 - GROUND, x, (5.2 + GROUND) / 2, z, 10);
  for (let i = 0; i < 4; i++) { bag.box(m.wood2, 1.9, 1.1, .2, -23.4 + i * 2.2, 4.4, -11.1); bag.ball(m.brass, .12, -23.4 + i * 2.2, 4.4, -10.95); }
  // ものさし(仕切りの上)
  for (const [x, z0, z1] of [[-18, -18, -13.5], [-21, -15.5, -11]]) { bag.box(m.straw, .5, .14, z1 - z0, x, 6.12, (z0 + z1) / 2); for (let z = z0 + .25; z < z1; z += .3) bag.box(m.darkwood, .2, .02, .04, x + .12, 6.2, z); }
  // 筆立てと筆、紙箱、絵の具びん
  const brushes = (x, z, y = 5.5) => { bag.cyl(m.cobalt, .5, .42, 1, x, y + .5, z, 16); for (let i = 0; i < 6; i++) { const a = i * 1.05, p = V3(x, y + .6, z), q = V3(x + Math.cos(a) * .6, y + 2.4 + (i % 3) * .3, z + Math.sin(a) * .6); bag.rod(i % 2 ? m.wood2 : m.red, p, q, .05, 6); bag.ball(i % 2 ? m.darkwood : m.cream, .11, q.x, q.y + .1, q.z, 1, 2, 1, 8); } };
  brushes(-25.8, -13); brushes(-14.2, -19.2, 4);
  const paper = (x, y, z, w, h, d, ry) => { bag.box(m.paper, w, h, d, x, y + h / 2, z, ry); bag.box(m.cream, w * .5, h * .35, .03, x, y + h / 2, z + d / 2 + .02, ry); bag.box(m.darkwood, w + .06, .12, d + .06, x, y + h, z, ry); };
  paper(-27, 2, -15, 2.2, 1.4, 1.6, .2); paper(-27, 3.4, -15, 1.8, 1.2, 1.4, -.15); paper(-27.5, 1, -11.5, 2, 1.6, 2, .4); paper(-13.5, 0, -8.8, 2.4, 2, 2, -.2);
  for (const [x, z, h] of [[-27, -15, 2], [-27.5, -11.5, 1], [-13.5, -8.8, 0]]) for (let y = GROUND, i = 0; y < h - .1; i++) { const d = Math.min(1.3, h - y); paper(x + (i % 2) * .2, y, z, 2.3 - (i % 3) * .2, d, 1.9, (i % 3 - 1) * .2); y += d; }
  for (let i = 0; i < 5; i++) { const x = -24.4 + i * .8, mat = [m.red, m.cobalt, m.olive, m.straw, m.teal][i]; bag.cyl(mat, .28, .28, .5, x, 5.75, -10.4, 12); bag.cyl(m.brass, .3, .3, .1, x, 6.05, -10.4, 12); }
  bag.box(m.darkwood, 4.4, .3, 1.1, -22.8, 5.3, -10.5);
  // 机の灯
  bag.cyl(m.iron, .6, .8, .25, -26, 5.3, -16.4, 20); bag.rod(m.brass, V3(-26, 5.3, -16.4), V3(-26.4, 7.8, -16.6), .11); bag.rod(m.brass, V3(-26.4, 7.8, -16.6), V3(-24.9, 8.1, -15.8), .11);
  bag.add(m.green, new THREE.ConeGeometry(.85, .85, 24, 1, true), -24.6, 7.85, -15.6, 0, 0, .3); bag.ball(m.lamp, .28, -24.55, 7.6, -15.6);
  bag.cyl(m.darkwood, .8, 1.1, 5.2 - GROUND, -26, (5.2 + GROUND) / 2, -16.4, 14);
  bag.into(kit.group, true);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3, 32), add('#ffd890', { opacity: .14 })); pool.rotation.x = -Math.PI / 2; pool.position.set(-19.5, 5.53, -15.6); pool.userData.fx = true; kit.group.add(pool);
  // 大きな壺。欠けた破片が玉の進みに合わせてはまる
  const potMap = pic(1024, 512, (g) => {
    g.fillStyle = '#eef4f6'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = g.fillStyle = '#1c4a9c'; g.lineWidth = 8;
    for (const y of [40, 70, 440, 470]) g.fillRect(0, y, 1024, 10);
    for (let x = 0; x < 1024; x += 128) { g.beginPath(); g.moveTo(x, 260); g.bezierCurveTo(x + 40, 130, x + 90, 390, x + 128, 260); g.stroke(); for (const [dx, dy] of [[32, 190], [96, 330]]) { for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + dx + Math.cos(i * 1.047) * 24, dy + Math.sin(i * 1.047) * 24, 17, 9, i * 1.047, 0, 7); g.fill(); } } g.beginPath(); g.moveTo(x, 100); g.lineTo(x + 64, 140); g.lineTo(x + 128, 100); g.moveTo(x, 420); g.lineTo(x + 64, 380); g.lineTo(x + 128, 420); g.stroke(); }
  });
  const pmat = kiji.on(phys({ map: potMap, roughness: .14, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide }), 'glaze', { tone: .25, wear: 0 });
  dusk(pmat, .9, 0, 3.5);
  const profile = [[1.1, 0], [1.5, .25], [2.3, 1.3], [2.6, 2.4], [2.3, 3.4], [1.4, 4.1], [1.1, 4.6], [1.45, 5.1]];
  const lathe = new THREE.LatheGeometry(new THREE.SplineCurve(profile.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(28), 56).toNonIndexed();
  const at = V3(-24.2, 3.6, -20.8), shards = new Map(), whole = [];
  { const p = lathe.attributes.position, uv = lathe.attributes.uv, nm = lathe.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const a = Math.atan2(x, z), seg = Math.floor((a - .15) / .5), row = y < 2.2 ? 0 : 1, broken = a > .15 && a < 1.65 && y > 1;
      const key = broken ? seg + ':' + row : 'body';
      const to = broken ? (shards.get(key) || shards.set(key, []).get(key)) : whole;
      for (let k = i; k < i + 3; k++) to.push(p.getX(k), p.getY(k), p.getZ(k), uv.getX(k), uv.getY(k), nm.getX(k), nm.getY(k), nm.getZ(k));
    } }
  const mesh = (list) => { const g = new THREE.BufferGeometry(), P = [], U = [], N = []; for (let i = 0; i < list.length; i += 8) { P.push(list[i], list[i + 1], list[i + 2]); U.push(list[i + 3], list[i + 4]); N.push(list[i + 5], list[i + 6], list[i + 7]); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const o = new THREE.Mesh(g, pmat); o.castShadow = true; return o; };
  const vase = mesh(whole); vase.position.copy(at); kit.group.add(vase);
  const seam = glow('#ffd060', '#ff9a10', 2);
  const pieces = [...shards.values()].map((list, i) => { const o = mesh(list); kit.group.add(o); const a = .4 + (i % 3) * .45; return { o, from: V3(Math.sin(a) * (2.2 + i * .25), (i % 2 ? 1.5 : -.4), Math.cos(a) * (2 + i * .2)), k: 0 }; });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, .07, 6, 48), seam); ring.rotation.x = Math.PI / 2; ring.position.copy(at).add(V3(0, 5.1, 0)); kit.group.add(ring);
  an.push((t, w) => {
    const b = w.ball; if (!b) return; const reached = w.checkIndex >= 3, gone = reached ? Math.min(1, Math.max(0, (-15.5 - b.x) / 6 + (b.z < -18 ? 1 : 0))) : w.checkIndex >= 4 ? 1 : 0, prog = w.checkIndex >= 4 ? 1 : gone;
    pieces.forEach((q, i) => { const want = prog > (i + .5) / pieces.length ? 1 : 0; q.k = w.t < .3 ? 0 : q.k + (want - q.k) * .06; const s = 1 - q.k; q.o.position.copy(at).addScaledVector(q.from, s); q.o.position.y += Math.sin(t * 1.4 + i) * .16 * s; q.o.rotation.set(s * .6, s * (i % 2 ? .7 : -.5), 0); });
    ring.visible = pieces.every((q) => q.k > .95);
  });
  bag.cyl(m.darkwood, 1.6, 2.1, at.y - GROUND, at.x, (at.y + GROUND) / 2, at.z, 20); bag.cyl(m.brass, 1.75, 1.75, .14, at.x, at.y - .06, at.z, 20); bag.into(kit.group, true);
  // 漆喰の壁と昼の窓
  const back = zone(kit, (b) => b.x < -12 && b.z > -19 && b.y > 4 && b.y < 8), wb = Bag();
  wb.box(m.wall, .5, 24, 26, -30.5, 3, -15);
  for (const z of [-22, -15, -8]) { wb.box(m.darkwood, .3, 6.6, 4.6, -30.1, 9, z); wb.box(m.skylight, .1, 6, 4, -29.92, 9, z); wb.box(m.darkwood, .2, 6, .16, -29.8, 9, z); wb.box(m.darkwood, .2, .16, 4, -29.8, 9.6, z); }
  for (const y of [2.5, 4.6]) { wb.box(m.wood, 1.2, .2, 24, -29.9, y, -15); for (let i = 0; i < 16; i++) { const z = -26 + i * 1.5 + r() * .4; if (i % 3) wb.cyl([m.cobalt, m.pot, m.red, m.teal][i % 4], .28 + r() * .2, .24, .6 + r() * .7, -29.8, y + .5, z, 12); else wb.box(m.paper, .8, .9, 1.1, -29.8, y + .55, z); } }
  wb.into(back);
}

// ジオラマの地形。高さは道と台と木の足場から決め、そのほかは段になった岩の崖で床へ下りる
const hash2 = (i, j) => (Math.imul(i * 374761393 + j * 668265263, 1274126177) >>> 8) / 16777216;
const noise2 = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), L = THREE.MathUtils.lerp;
  return L(L(hash2(i, j), hash2(i + 1, j), u), L(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
};
const ROAD = new THREE.CatmullRomCurve3([[-22, -17.9], [-22, -21], [-19.8, -24], [-21, -27.5], [-22, -30]].map(([x, z]) => V3(x, 0, z))).getPoints(48);
// [x, z, 高さ, 平らな半径]
const SHELF = [[-25.3, -24.9, 3.2, 1.7], [-24.9, -28.7, 3.5, 1.2], [-16.8, -30.6, 3.6, 1.9], [-27.2, -27.2, 3.4, .8], [-16.4, -23.6, 1.6, 1.1], [-27.8, -33.6, 3.8, 1.1], [-26.3, -20.8, 3, 1], [-29, -29, 5.6, .6], [-15, -35, 2.6, 1], [-17.5, -38, 3.8, 1.2], [-28.8, -22, 4.4, .5]];
const roadDist = (x, z) => Math.min(Math.hypot(Math.max(-26 - x, 0, x + 18), Math.max(-36 - z, 0, z + 30)), Math.hypot(x + 22, Math.max(-37.5 - z, 0, z + 36)), ...ROAD.map((p) => Math.hypot(x - p.x, z - p.z) - 1.3));
// 鹿の [x, z, 大きさ, 向き, 首の高さ, 足場の高さ]
const ANIMALS = [[-25.4, -25, 1.35, .3, .9, 3.4], [-24.9, -28.7, .85, .9, .2, 3.6], [-16.3, -30.4, 1.2, Math.PI + .6, .5, 4.1]];
function heightAt(x, z) {
  const S = THREE.MathUtils.smoothstep, d = roadDist(x, z), n = noise2(x * .55 + 7, z * .55) * .7 + noise2(x * 1.5, z * 1.5 + 3) * .3;
  let h = 4.8 - Math.max(0, d - .5 - n * .9) * 2.3, flatness = 1 - S(d, .4, 1.4);
  for (const [sx, sz, sh, r] of SHELF) {
    const out = Math.hypot(x - sx, z - sz) - r, v = sh - Math.max(0, out - n * .5) * 1.9;
    if (v > h) h = v;
    flatness = Math.max(flatness, (1 - S(out, 0, .6)) * (v > h - .5 ? 1 : 0));
  }
  h = Math.max(h, -3.4 + n * 2.6 - Math.max(0, d - 6) * .2);
  const step = h / 1.25 + noise2(x * .3, z * .3) * .8, terraced = h + (Math.floor(step) + S(step - Math.floor(step), .3, .7) - step) * 1.25;
  h = THREE.MathUtils.lerp(terraced, h, flatness) + (noise2(x * 2.2, z * 2.2) - .5) * .5 * (1 - flatness);
  for (const [ax, az, s, , , pad] of ANIMALS) h = THREE.MathUtils.lerp(pad, h, S(Math.hypot(x - ax, z - az), s * .95, s * .95 + .8));
  if (d < 1.6) h = Math.min(h, 4.85);
  const edge = Math.min(S(x + 31.2 - n, 0, 1.6), S(-11.9 - x - n * .8, 0, 2.6), S(-18.1 - z - n * .4, 0, 1.3 + S(d, 0, 3) * 2), S(z + 40.6 - n, 0, 1.6));
  return THREE.MathUtils.lerp(GROUND - .3, h, edge);
}
// 地肌: 平らな所は土・枯れ草・落ち葉、急な所は地層と割れ目の岩
function earth() {
  const mat = phys({ color: '#ffffff', roughness: .92 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.dInv = DUSK;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying vec3 vUp;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
      float fb(vec2 p) { return n2(p) * .55 + n2(p * 2.7) * .3 + n2(p * 7.3) * .15; }
      vec3 rgb(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }
      ${POOL}
      float grit;`).replace('#include <map_fragment>', `#include <map_fragment>
      float top = smoothstep(.76, .9, vUp.y + (fb(vP.xz * 2.1) - .5) * .35);
      vec2 along = vec2(vP.x + vP.z, vP.x - vP.z);
      float band = vP.y * 1.25 + fb(vP.xz * .4) * 1.5 + fb(along * 1.3) * .25, layer = h2(vec2(floor(band), 3.));
      vec3 rock = mix(rgb(98., 90., 82.), rgb(182., 170., 146.), layer);
      rock = mix(rock, rgb(134., 114., 96.), step(.72, h2(vec2(floor(band), 9.))));
      rock *= .72 + .5 * fb(vec2(along.x * 2.2, vP.y * 5.));
      float seam = smoothstep(.3, .0, fract(band)), lip = smoothstep(.86, .98, fract(band));
      float crack = smoothstep(.08, .0, abs(fb(vec2(along.x * .9 + floor(band) * 5.3, vP.y * .35)) - .5)) * smoothstep(.45, .7, n2(vec2(along.x * .6, vP.y)));
      rock *= 1. - seam * .4 - crack * .35; rock += rock * lip * .25;
      rock *= .88 + .24 * n2(vec2(along.x * 7., vP.y * 6.));
      rock *= .76 + .5 * n2(vec2(along.x * .7, vP.y * .45));
      rock = mix(rock, rgb(136., 130., 88.), smoothstep(.64, .74, fb(vec2(along.x * .8, vP.y * 1.1) + 17.)) * .7);
      vec3 soil = mix(rgb(104., 90., 74.), rgb(142., 126., 102.), fb(vP.xz * 1.7));
      float turf = smoothstep(.49, .53, fb(vP.xz * .55 + 11.) + (n2(vP.xz * 8.) - .5) * .2);
      vec3 dry = mix(rgb(150., 138., 100.), rgb(188., 174., 128.), fb(vP.xz * 3.));
      dry = mix(dry, rgb(116., 114., 84.), smoothstep(.55, .7, n2(vP.xz * .9)));
      float blade = n2(vP.xz * 14.);
      vec3 ground = mix(soil * (.85 + .3 * blade), dry * (.66 + blade * .55), turf);
      for (float k = 0.; k < 2.; k++) { // 向きのまちまちな枯れ草の茎
        vec2 c = vP.xz * 5.5 + k * .5, i = floor(c), q = fract(c) - .5;
        float t = h2(i + k * 7.) * 6.28; q = mat2(cos(t), -sin(t), sin(t), cos(t)) * q;
        ground = mix(ground, rgb(204., 184., 126.), smoothstep(.06, .02, abs(q.y)) * smoothstep(.46, .3, abs(q.x)) * step(.35, h2(i + 13.)) * (.25 + .6 * turf));
      }
      vec2 cell = vP.xz * 6.5, id = floor(cell), off = fract(cell) - .5 - (vec2(h2(id + 4.), h2(id + 8.)) - .5) * .5;
      float a = h2(id + 2.) * 6.28; off = mat2(cos(a), -sin(a), sin(a), cos(a)) * off;
      float fallen = step(.8, h2(id)) * smoothstep(.34, .26, length(off * vec2(1., 2.2)));
      ground = mix(ground, mix(rgb(146., 108., 72.), rgb(192., 170., 124.), h2(id + 1.)), fallen);
      float stone = step(.9, h2(id + 31.)) * smoothstep(.24, .16, length(off));
      ground = mix(ground, rgb(176., 166., 148.), stone * (1. - fallen));
      diffuseColor.rgb = mix(rock, ground, top) * mix(.45, 1., smoothstep(-6., -2.5, vP.y));
      grit = mix(fb(vec2(along.x * 2., vP.y * 4.)) * .08, fb(vP.xz * 3.) * .05, top);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(grit) * r1 + dFdy(grit) * r2)); }`)
      .replace('#include <opaque_fragment>', `outgoingLight *= mix(vec3(.58, .64, .73), vec3(1.14, 1.09, 1.0), pool(vP));
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'hakubutsu-earth';
  return mat;
}

// 毛皮: 体の向きに流れる毛の筋と、輪郭の起毛
function fur(color) {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: .85, sheen: 1, sheenRoughness: .45, sheenColor: new THREE.Color('#b09c80') });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vF;
      float fh(vec3 q) { return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float fn(vec3 q) { vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(mix(fh(i), fh(i + vec3(1, 0, 0)), f.x), mix(fh(i + vec3(0, 1, 0)), fh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(fh(i + vec3(0, 0, 1)), fh(i + vec3(1, 0, 1)), f.x), mix(fh(i + vec3(0, 1, 1)), fh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= (.72 + .42 * fn(vF * vec3(17., 27., 27.)) + .24 * fn(vF * vec3(4., 4., 4.))) * (1. - .28 * smoothstep(1.36, 1.54, vF.y) * step(vF.x, .6));');
  };
  mat.customProgramCacheKey = () => 'hakubutsu-fur';
  return dusk(mat, .6);
}

function diorama(kit, m, r) {
  const bag = Bag(), an = kit.anim, pick = (list) => list[Math.floor(r() * list.length)];
  // 展示ケースの枠。玉はガラスの中へ入る
  bag.box(m.darkwood, .7, 16, .7, -27.6, GROUND + 8, -21.5); bag.box(m.brass, .9, .3, .9, -27.6, 10, -21.5);
  bag.box(m.darkwood, .7, 9, .7, -16, GROUND + 4.5, -19); bag.ball(m.brass, .5, -16, 3.3, -19);
  bag.box(m.darkwood, 3.4, 1.4, .9, -26, 4.4, -18.6); bag.box(m.darkwood, 3.4, 1.4, .9, -17, 4.4, -18.6);
  // 台座の額縁と真鍮の帯
  bag.box(m.darkwood, 19.8, 1.5, .6, -21.4, GROUND + .75, -17.8); bag.box(m.brass, 19.8, .12, .7, -21.4, GROUND + 1.56, -17.8);
  bag.box(m.darkwood, .6, 1.5, 21.6, -11.6, GROUND + .75, -28.3); bag.box(m.brass, .7, .12, 21.6, -11.6, GROUND + 1.56, -28.3);
  bag.into(kit.group, true);

  // 地形
  const soilMat = earth(), W = 62, D = 74, land = new THREE.PlaneGeometry(19.8, 23, W, D).rotateX(-Math.PI / 2).translate(-21.4, 0, -29.3), at = land.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, heightAt(at.getX(i), at.getZ(i)));
  land.computeVertexNormals();
  const terrain = new THREE.Mesh(land, soilMat); terrain.receiveShadow = true; kit.group.add(terrain);
  // 崖の足もとと肩の岩
  const boulder = (x, z, s) => {
    const raw = new THREE.IcosahedronGeometry(1, 2); raw.deleteAttribute('normal'); raw.deleteAttribute('uv');
    const g = mergeVertices(raw), p = g.attributes.position, v = new THREE.Vector3();
    const cuts = Array.from({ length: 9 }, (_, i) => [V3(r() - .5, r() - (i ? .35 : -.5), r() - .5).normalize(), .55 + r() * .3]); // 割れた面で削って岩にする
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(.85 + noise2(v.x * 2.3 + x, v.y * 2.3 + v.z) * .4); for (const [n, d] of cuts) v.addScaledVector(n, -Math.max(0, v.dot(n) - d) * .9); p.setXYZ(i, v.x * s, v.y * s * .75, v.z * s * .9); }
    g.computeVertexNormals();
    g.translate(x, heightAt(x, z) + s * .15, z);
    bag.add(soilMat, g);
  };
  for (const [x, z, s] of [[-18.3, -21.5, .8], [-17.6, -26.5, 1.1], [-24.8, -22.4, .7], [-14.6, -28, 1.3], [-23.8, -31.6, .5], [-28.4, -25.5, 1], [-15.2, -33.2, .9], [-13.8, -21.5, 1.2], [-19.2, -28.8, .55], [-18.5, -38.6, 1], [-13.4, -36.6, 1.4], [-29.4, -36, 1.2]]) boulder(x, z, s);
  bag.into(kit.group);
  const slope = (x, z) => Math.hypot(heightAt(x + .2, z) - heightAt(x - .2, z), heightAt(x, z + .2) - heightAt(x, z - .2)) / .4;
  // 草は土の上だけ。根もとを沈め、群れと踏み跡の差をつける
  const tuft = (() => {
    const list = [], base = new THREE.Color('#4c3c22'), tip = new THREE.Color('#ffffff'), c = new THREE.Color();
    for (let j = 0; j < 9; j++) {
      const long = .5 + r() * .55, g = new THREE.ConeGeometry(.035, long, 3, 1, true).translate(0, long / 2, 0).toNonIndexed(), p = g.attributes.position;
      g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => c.copy(base).lerp(tip, Math.min(1, p.getY(i) / long * 1.5)).toArray()).flat(), 3));
      g.rotateZ(.1 + r() * .7).rotateY(j * 2.4 + r()).translate((r() - .5) * .28, 0, (r() - .5) * .28);
      list.push(g);
    }
    return mergeGeometries(list);
  })();
  const spots = [];
  for (let k = 0; k < 9000 && spots.length < 680; k++) {
    const x = -30.6 + r() * 18.2, z = -39.8 + r() * 21.2, y = heightAt(x, z), thick = noise2(x * .55 + 11, z * .55 + 11);
    if (y < -5 || thick < .38 || slope(x, z) > .8 || roadDist(x, z) < .25) continue;
    if (ANIMALS.some(([ax, az, s]) => Math.hypot(x - ax, z - az) < s * .9)) continue;
    spots.push([x, y - .09, z, (.25 + Math.max(0, thick - .38) * 1.9) * (.6 + r() * .8)]);
  }
  const grass = new THREE.InstancedMesh(tuft, dusk(phys({ color: '#ffffff', roughness: .9, vertexColors: true }), .6), spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((_, i) => grass.setColorAt(i, c.set(pick(['#c9b274', '#ddca90', '#a8925a', '#94905a', '#b7a068']))));
  const sway = (t) => { spots.forEach(([x, y, z, h], i) => { o.position.set(x, y, z); o.rotation.set(Math.sin(t * 1.3 + x + i) * .05, i, Math.sin(t * 1.7 + z) * .07); o.scale.set(.75 + h * .5, h, .75 + h * .5); o.updateMatrix(); grass.setMatrixAt(i, o.matrix); }); grass.instanceMatrix.needsUpdate = true; };
  sway(0); grass.computeBoundingSphere(); grass.receiveShadow = true; an.push(sway);
  zone(kit, (b) => b.z < 0).add(grass); // 草は細かい。遠くて見えない間は描かない

  // 木: 曲がった幹と枝の先に、とがった葉の束
  const bunch = (() => {
    const pts = [], v = () => V3(r() - .5, (r() - .5) * .6, r() - .5);
    for (let i = 0; i < 11; i++) {
      const at = v().multiplyScalar(.85), dir = v().add(at.clone().multiplyScalar(1.2)).normalize(), side = V3().crossVectors(dir, V3(r() - .5, 1, r() - .5)).normalize().multiplyScalar(.098);
      const tip = at.clone().addScaledVector(dir, .34), mid = at.clone().addScaledVector(dir, .15);
      for (const q of [at, mid.clone().add(side), tip, at, tip, mid.clone().sub(side)]) pts.push(q.x, q.y, q.z);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals();
    const n = g.attributes.normal; // 上向きに寄せて、束の上が明るく下が暗くなるように
    for (let i = 0; i < n.count; i++) { const q = V3(pts[i * 3], pts[i * 3 + 1] * 2 + .25, pts[i * 3 + 2]).normalize(); n.setXYZ(i, q.x, q.y, q.z); }
    return g;
  })();
  const leaves = [], TRUNK = m.darkwood;
  const limb = (p, q, a, b) => { const d = q.clone().sub(p), g = new THREE.CylinderGeometry(b, a, d.length(), 7, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); const mid = p.clone().add(q).multiplyScalar(.5); bag.add(TRUNK, g, mid.x, mid.y, mid.z); };
  const tree = (x, z, s, lean) => {
    const root = V3(x, heightAt(x, z) - .2, z), fork = root.clone().add(V3(lean * .5 * s, 1.7 * s, -lean * .3 * s));
    limb(root, fork, .3 * s, .18 * s);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(); limb(root.clone().add(V3(0, .35, 0)), root.clone().add(V3(Math.cos(a) * .6 * s, -.05, Math.sin(a) * .6 * s)), .13 * s, .04 * s); }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.15 + r() * .5, far = (i ? 1.1 + r() * .9 : .2) * s, end = fork.clone().add(V3(Math.cos(a) * far, (1.1 + r() * .7 + (i ? 0 : .7)) * s, Math.sin(a) * far));
      const knee = fork.clone().lerp(end, .5).add(V3((r() - .5) * .4 * s, .25 * s, (r() - .5) * .4 * s));
      limb(fork, knee, .14 * s, .09 * s); limb(knee, end, .09 * s, .03 * s);
      for (let j = 0; j < 14; j++) {
        const q = r() * 6.28, d = Math.sqrt(r()) * .95 * s, p = end.clone().add(V3(Math.cos(q) * d, (r() - .3) * .45 * s * (1 - d / s * .5), Math.sin(q) * d));
        if (j < 3) limb(knee.clone().lerp(end, .7), p, .035 * s, .012 * s);
        leaves.push([p, s * (.55 + r() * .4)]);
      }
    }
  };
  tree(-27.2, -26.4, 1.15, .5); tree(-16, -23.4, .8, -.4); tree(-27.8, -33.6, 1, .3); tree(-26.4, -20.8, .8, -.2); tree(-15.2, -35.2, .85, -.5);
  for (const [x, z, s] of [[-24, -19.4, .8], [-20.3, -19.6, .65], [-13.6, -26, .75], [-14.2, -31.5, .6], [-29.2, -24, .8], [-17.8, -19.8, .55], [-13.4, -20.6, .6], [-29.6, -31.5, .7]]) {
    const y = heightAt(x, z);
    for (let j = 0; j < 9; j++) { const p = V3(x + (r() - .5) * 1.6 * s, y + r() * .7 * s, z + (r() - .5) * 1.2 * s); limb(V3(x, y - .2, z), p, .04, .012); leaves.push([p, s * (.6 + r() * .3)]); }
  }
  const crown = new THREE.InstancedMesh(bunch, dusk(phys({ color: '#ffffff', roughness: .7, side: THREE.DoubleSide, emissive: '#14170a' }), .8), leaves.length);
  leaves.forEach(([p, s], i) => { o.position.copy(p); o.rotation.set((r() - .5) * .5, r() * 6.3, (r() - .5) * .5); o.scale.setScalar(s); o.updateMatrix(); crown.setMatrixAt(i, o.matrix); crown.setColorAt(i, c.set(pick(['#727a45', '#8b8c50', '#5d6c40', '#a09456', '#68734a']))); });
  crown.computeBoundingSphere(); crown.castShadow = crown.receiveShadow = true; kit.group.add(crown);
  bag.into(kit.group, true);

  // おだやかな草食の模型の動物たち。足もとに影を置く
  const coat = fur('#80664a'), pale = fur('#c4b496'), dim = fur('#463628');
  const soft = pic(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 63); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.55, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const shade = new THREE.MeshBasicMaterial({ color: '#1c130a', map: soft, transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const deer = (x, z, s, ry, head) => {
    const y = heightAt(x, z), g = Bag(), body = coat;
    g.ball(body, .5, 0, 1.14, 0, 1.45, .7, .7, 14); g.ball(pale, .41, .02, 1.01, 0, 1.45, .72, .78, 12);
    g.ball(body, .37, .43, 1.11, 0, 1, 1.14, .9, 12); g.ball(body, .34, -.47, 1.19, 0, 1.08, 1.06, .93, 12); g.ball(pale, .2, .66, 1.0, 0, .9, 1.25, 1.1, 8);
    // 先の細くなる骨: x-y 面の a から b へ
    const limb = (mat, [ax, ay], [bx, by], ra, rb, z, seg = 6) => g.add(mat, new THREE.CylinderGeometry(rb, ra, Math.hypot(bx - ax, by - ay), seg, 1, true), (ax + bx) / 2, (ay + by) / 2, z, 0, 0, -Math.atan2(bx - ax, by - ay));
    for (const dz of [-.23, .23]) {
      // 前足: 肩、ひざ、すね
      g.ball(body, .2, .5, 1.02, dz * .95, 1, 1.45, .75, 8); limb(body, [.52, .98], [.55, .52], .12, .065, dz); g.ball(body, .072, .55, .52, dz, 1, 1.1, 1, 6); limb(body, [.55, .52], [.52, .1], .055, .042, dz);
      // 後ろ足: もも、かかと、すね
      g.ball(body, .27, -.48, 1.02, dz * .95, 1.05, 1.35, .68, 9); limb(body, [-.44, .95], [-.7, .55], .15, .07, dz); g.ball(body, .075, -.7, .55, dz, 1, 1.15, 1, 6); limb(body, [-.7, .55], [-.55, .1], .058, .042, dz);
      for (const hx of [.52, -.55]) g.cyl(dim, .055, .09, .13, hx + .02, .055, dz, 8);
    }
    // 首: 胸の太い根元から頭の下へ
    const h = head + .3, N0 = [.46, 1.12], N1 = [.86, 1.46 + h * .45], N2 = [1.1, 1.16 + h];
    limb(body, N0, N1, .34, .21, 0, 10); g.ball(body, .21, N1[0], N1[1], 0, 1, 1, 1, 8); limb(body, N1, N2, .21, .165, 0, 10);
    limb(pale, [N0[0] + .17, N0[1] - .08], [N1[0] + .1, N1[1] - .05], .27, .17, 0, 8); limb(pale, [N1[0] + .1, N1[1] - .05], [N2[0] + .08, N2[1] - .05], .17, .13, 0, 8); g.ball(pale, .17, N1[0] + .1, N1[1] - .05, 0, 1, 1, 1, 8);
    g.ball(body, .26, 1.18, 1.2 + h, 0, 1.4, 1, 1, 12); g.ball(pale, .13, 1.4, 1.12 + h, 0, 1.2, .9, 1, 10); g.ball(m.darkwood, .07, 1.5, 1.14 + h, 0);
    for (const dz of [-.15, .15]) { g.add(body, new THREE.ConeGeometry(.09, .32, 8), 1.04, 1.52 + h, dz * 1.3, 0, dz * 2); g.ball(m.darkwood, .045, 1.3, 1.3 + h, dz * 1.5); g.tube(m.cream, [V3(1.15, 1.4 + h, dz * .7), V3(.95, 1.85 + h, dz * 1.4), V3(1.1, 2.2 + h, dz * 2)], .04, 8, 5); g.tube(m.cream, [V3(.96, 1.82 + h, dz * 1.36), V3(1.2, 1.96 + h, dz * 1.9), V3(1.38, 2.14 + h, dz * 2.3)], .03, 6, 5); }
    g.ball(pale, .2, -.8, 1.24, 0, .8, 1.1, 1);
    // 体の輪郭から出る毛
    for (let i = 0; i < 160; i++) {
      const u = r() * 2 - 1, a = r() * 6.283, k = Math.sqrt(1 - u * u), n = V3(u, k * Math.cos(a), k * Math.sin(a)), p = V3(n.x * .76, 1.14 + n.y * .35, n.z * .34);
      const flow = V3(-1, -.35, 0).addScaledVector(n, .3).normalize(), hair = new THREE.ConeGeometry(.022, .1, 3, 1, true).translate(0, .025, 0);
      hair.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, flow)); g.add(n.y < -.28 ? pale : body, hair, p.x, p.y, p.z);
    }
    for (let i = 160; i < 190; i++) { r(); r(); } // 後ろの棚などの乱数の並びを変えない
    const grp = new THREE.Group(); g.into(grp, true); grp.position.set(x, y - .06, z); grp.rotation.y = ry; grp.scale.setScalar(s); kit.group.add(grp);
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2.8 * s, 1.7 * s).rotateX(-Math.PI / 2), shade); disc.position.set(x, y + .04, z); disc.rotation.y = ry; disc.userData.fx = true; kit.group.add(disc);
  };
  for (const a of ANIMALS) deer(...a);
  // 説明の真鍮の札
  const label = pic(512, 256, (g, rr) => {
    const q = g.createLinearGradient(0, 0, 512, 256); for (const [k, col] of [[0, '#8a6a2c'], [.35, '#f0d488'], [.55, '#b8943c'], [1, '#7a5a20']]) q.addColorStop(k, col); g.fillStyle = q; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rr() < .5 ? '255,244,200' : '70,48,12'},.14)`; g.fillRect(rr() * 512, rr() * 256, 20 + rr() * 80, 1); }
    g.strokeStyle = '#3c2808'; g.lineWidth = 8; g.strokeRect(20, 20, 472, 216); g.lineWidth = 2; g.strokeRect(34, 34, 444, 188);
    g.fillStyle = '#2c1c04'; g.textAlign = 'center'; g.font = 'bold 76px serif'; g.fillText('草原の しか', 256, 128); g.font = '32px serif'; g.fillText('夕ぐれの 水場へ向かう群れ', 256, 188);
    for (const [x, y] of [[52, 52], [460, 52], [52, 204], [460, 204]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  });
  const plate = phys({ map: label, metalness: .75, roughness: .28 });
  const placard = (x, y, z, ry, s) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), plate); face.position.set(0, 0, .09); g.add(face);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, .16), m.darkwood); back.castShadow = true; g.add(back);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 1.6, 8), m.brass); post.position.set(0, -1.4, -.05); g.add(post);
    kit.group.add(g);
  };
  placard(-16, heightAt(-16, -27.6) + 1.2, -27.6, .75, .85); placard(-11.25, GROUND + 2.4, -23, Math.PI / 2, 1.2);
  for (const mat of [m.cream, m.darkwood, m.brass]) if (!mat.userData.shown) { dusk(mat, .5); mat.userData.shown = true; }
  an.push(() => DUSK.value.copy(kit.group.matrixWorld).invert());

  // ガラスの映り。斜めの淡い帯を台座の上の面に
  const sheen = pic(512, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); for (const [x, w, a] of [[90, 60, .9], [180, 18, .5], [360, 30, .6]]) { const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, '#000'); q.addColorStop(.5, `rgba(255,255,255,${a})`); q.addColorStop(1, '#000'); g.save(); g.transform(1, 0, -.6, 1, 80, 0); g.fillStyle = q; g.fillRect(x, 0, w, 256); g.restore(); } });
  const pane = add('#cfe6f0', { map: sheen, opacity: .09 });
  for (const [w, x, z, ry] of [[15.6, -21.5, -17.75, 0], [18, -11.55, -28.5, Math.PI / 2]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, 6), pane); q.position.set(x, GROUND + 4.6, z); q.rotation.y = ry; q.userData.fx = true; kit.group.add(q); }

  // かすんだ草原の背景画
  const back = zone(kit, (b) => b.x > -28 && b.x < -12 && b.z < -17 && b.z > -36.3 && b.y < 7);
  const paint = pic(2048, 1024, (g, rr) => {
    const q = g.createLinearGradient(0, 0, 0, 1024); for (const [k, col] of [[0, '#6a889e'], [.16, '#90a8b4'], [.3, '#cccabc'], [.4, '#eadcbc'], [.42, '#b4a47c'], [1, '#8c7a54']]) q.addColorStop(k, col); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024);
    const soft = (x, y, a, b, col) => { g.save(); g.translate(x, y); g.scale(1, b / a); const gr = g.createRadialGradient(0, 0, 0, 0, 0, a); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(-a, -a, a * 2, a * 2); g.restore(); };
    soft(1180, 320, 460, 230, 'rgba(255,240,200,.85)');
    for (let i = 0; i < 13; i++) { const x = rr() * 2048, y = 60 + rr() * 190; for (let k = 0; k < 7; k++) soft(x + k * 38 + rr() * 30, y + rr() * 26 - 13, 50 + rr() * 60, 16 + rr() * 16, 'rgba(250,244,228,.5)'); }
    const ridge = (y, h, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 1024); for (let x = 0; x <= 2048; x += 8) g.lineTo(x, y - (noise2(x * .0035, seed) * .85 + noise2(x * .014, seed + 5) * .15) * h); g.lineTo(2048, 1024); g.fill(); };
    ridge(444, 150, '#94a8b0', 1); ridge(458, 80, '#879a94', 9);
    g.fillStyle = 'rgba(234,224,196,.55)'; g.fillRect(0, 418, 2048, 36);
    ridge(478, 50, '#9c9a78', 17); ridge(560, 70, '#b09c6c', 23); ridge(720, 80, '#988256', 31); ridge(880, 60, '#887450', 37);
    const acacia = (x, y, s, col) => { g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 * s, y - 46 * s); g.lineTo(x - 30 * s, y - 72 * s); g.moveTo(x + 3 * s, y - 46 * s); g.lineTo(x + 34 * s, y - 70 * s); g.stroke(); g.fillStyle = col; for (let k = 0; k < 90; k++) { const a = rr() * 6.28, d = Math.sqrt(rr()); g.beginPath(); g.ellipse(x + Math.cos(a) * d * 78 * s, y - 78 * s + Math.sin(a) * d * 17 * s, 5 * s + rr() * 9 * s, 3 * s + rr() * 4 * s, 0, 0, 7); g.fill(); } };
    for (let i = 0; i < 16; i++) acacia(rr() * 2048, 468 + rr() * 30, .35 + rr() * .25, '#6c7668');
    for (let i = 0; i < 8; i++) acacia(520 + rr() * 1100, 560 + rr() * 90, .9 + rr() * .6, '#5e5c40');
    g.fillStyle = '#6a5a40'; for (let i = 0; i < 9; i++) { const x = 760 + rr() * 520, y = 500 + rr() * 44, s = .7 + rr() * .5; g.beginPath(); g.ellipse(x, y, 17 * s, 9 * s, 0, 0, 7); g.ellipse(x + 17 * s, y - 14 * s, 6 * s, 5 * s, -.4, 0, 7); g.fill(); g.lineWidth = 3 * s; g.strokeStyle = '#6a5a40'; g.beginPath(); for (const dx of [-11, -6, 7, 12]) { g.moveTo(x + dx * s, y + 4 * s); g.lineTo(x + dx * s, y + 22 * s); } g.moveTo(x + 11 * s, y - 3 * s); g.lineTo(x + 17 * s, y - 13 * s); g.stroke(); }
    for (let i = 0; i < 5200; i++) { const y = 500 + rr() * 524, x = rr() * 2048, s = (y - 470) / 500; g.strokeStyle = ['rgba(216,198,140,.7)', 'rgba(132,112,70,.6)', 'rgba(170,152,100,.7)'][i % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr() * 8 - 4, y - 6 - rr() * 22 * s); g.stroke(); }
    for (let i = 0; i < 11; i++) { const x = 500 + rr() * 1100, y = 150 + rr() * 180, s = .5 + rr() * .5; g.strokeStyle = '#5c6468'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 18 * s, y - 7 * s); g.quadraticCurveTo(x - 6 * s, y - 11 * s, x, y); g.quadraticCurveTo(x + 6 * s, y - 11 * s, x + 18 * s, y - 7 * s); g.stroke(); }
  });
  const wall = new THREE.CylinderGeometry(15, 15, 20, 36, 1, true, Math.PI * 1.02, Math.PI * .46);
  wall.index.array.reverse(); // 内側を表にする。裏向きだと AO が後ろの棚を絵に写す
  wall.attributes.normal.array.forEach((v, i, list) => { list[i] = -v; });
  const sc = new THREE.Mesh(wall, unlit(paint, { fog: false, color: '#e4e0d8' }));
  sc.position.set(-16.5, 6, -27); back.add(sc);
  const frame = Bag(), A = Math.PI * 1.02, B = Math.PI * 1.48, on = (a, rad, y) => V3(-16.5 + Math.sin(a) * rad, y, -27 + Math.cos(a) * rad);
  const arc = (mat, rad, y, w) => frame.tube(mat, Array.from({ length: 13 }, (_, i) => on(A + (B - A) * i / 12, rad, y)), w, 24, 8);
  arc(m.darkwood, 14.8, 16.2, .55); arc(m.brass, 14.3, 15.7, .14); arc(m.darkwood, 14.8, -4, .5); arc(m.brass, 14.3, -3.6, .12);
  const curtain = kiji.velvet('#4e3430');
  for (const [a, q] of [[A, 1], [B, -1]]) {
    const p = on(a, 14.7, 0);
    frame.cyl(m.darkwood, .62, .62, 16.6 - GROUND, p.x, (16.6 + GROUND) / 2, p.z, 14);
    for (const y of [GROUND + .3, -4, 16.2]) frame.cyl(m.brass, .8, .8, .35, p.x, y, p.z, 14);
    frame.ball(m.brass, .6, p.x, 17.1, p.z, 1, 1, 1, 10);
    for (let i = 0; i < 4; i++) { const c2 = on(a + q * (.05 + i * .04), 14.45 - (i % 2) * .25, 0); frame.cyl(curtain, .28, .38 + (i % 2) * .14, 20 - i * .5, c2.x, 5.8 + i * .25, c2.z, 10); }
  }
  frame.into(back);
}

function storage(kit, m, r) {
  const bag = Bag(), an = kit.anim, amber = [];
  // 高い棚の列と吊りランプは、締めでは隠す
  const tall = Bag(), high = new THREE.Group(); kit.group.add(high); an.push(() => { high.visible = end.low < .5; });
  const shelf = (x, z, len, top, along = 'x') => {
    const dx = along === 'x' ? 1 : 0, dz = 1 - dx;
    // 背板と太い縦の仕切りで、棚板が紺の地の横すじに見えないようにする
    tall.box(m.darkwood, along === 'x' ? len : .1, top - GROUND, along === 'x' ? .1 : len, x + dx * len / 2 - dz * .55, (top + GROUND) / 2, z + dz * len / 2 - dx * .55);
    tall.box(m.brass, along === 'x' ? len + .6 : 1.3, .35, along === 'x' ? 1.3 : len + .6, x + dx * len / 2, top + .1, z + dz * len / 2);
    for (let i = 0; i <= len; i += 2) tall.box(m.wood, .34, top - GROUND, .9, x + dx * i, (top + GROUND) / 2, z + dz * i, along === 'x' ? 0 : Math.PI / 2);
    for (let y = GROUND + .4; y < top; y += 1.6) {
      tall.box(m.wood, along === 'x' ? len : 1, .1, along === 'x' ? 1 : len, x + dx * len / 2, y, z + dz * len / 2);
      for (let i = .5; i < len - .3; i += .75 + r() * .3) {
        const k = r(), px = x + dx * i, pz = z + dz * i;
        if (k < .3) tall.box([m.paper, m.teal, m.navy, m.red][Math.floor(r() * 4)], .6, .5 + r() * .6, .7, px, y + .4, pz);
        else if (k < .5) { tall.cyl(m.glass, .22, .22, .7, px, y + .4, pz, 8); tall.cyl(m.brass, .24, .24, .08, px, y + .8, pz, 8); }
        else if (k < .62) tall.ball(m.amber, .2 + r() * .14, px, y + .3, pz, 1, .8, 1, 8);
        else if (k < .7) tall.add([m.shell, m.violet, m.aqua][Math.floor(r() * 3)], new THREE.IcosahedronGeometry(.26, 0), px, y + .34, pz, r() * 6);
      }
    }
  };
  shelf(-40, -52, 16, 15); shelf(-46, -29, 14, 3.5);
  bag.into(kit.group);
  // ハンドルで開く棚の列
  for (const x of [-30]) {
    for (const s of [-1, 1]) {
      const rack = new THREE.Group(), b = Bag();
      for (const dx of [-.5, .5]) for (const dz of [-.95, .95]) b.box(m.iron, .14, 3.6, .14, dx, 1.8, dz);
      for (let y = .3; y < 3.6; y += 1) { b.box(m.wood2, 1.1, .1, 2, 0, y, 0); for (let i = 0; i < 3; i++) b.box([m.paper, m.teal, m.red, m.navy][(i + Math.floor(y) + (s > 0 ? 1 : 0)) % 4], .8, .55, .52, 0, y + .34, -.6 + i * .6); }
      b.add(m.brass, new THREE.TorusGeometry(.45, .06, 6, 20), .7, 1.4, 0, Math.PI / 2); for (let i = 0; i < 3; i++) b.box(m.brass, .06, .9, .06, .7, 1.4, 0, 0, i * 1.047);
      b.into(rack); kit.group.add(rack); rack.position.set(x, 9.2, -37 + s * 1.02);
      let k = 0; an.push((t, w) => { const want = w.ball && w.ball.y > 8.5 && w.ball.x < x + 6 ? 1 : 0; k = w.t < .3 ? 0 : k + (want - k) * .05; rack.position.z = -37 + s * (1.02 + k * 2); });
    }
    bag.box(m.iron, .2, .06, 9, x - .5, 9.23, -37); bag.box(m.iron, .2, .06, 9, x + .5, 9.23, -37);
    for (const z of [-41, -33]) {
      const cz = z + (z < -37 ? .2 : -.2);
      bag.cyl(m.darkstone, .34, .42, 9.2 - GROUND, x, (9.2 + GROUND) / 2, z, 12); bag.box(m.darkstone, 1.1, .5, 1.1, x, 5.75, z); bag.box(m.darkstone, 1, .26, 1, x, 8.62, z); bag.box(m.darkstone, 1.3, .3, 1.3, x, 8.9, z); bag.box(m.darkstone, 1.4, .24, 2.2, x, 9.1, cz + (z < -37 ? .6 : -.6));
    }
  }
  // 道の縁の灯り
  const edge = glow('#ffd890', '#ffa830', 2.2);
  for (const z of [-38.9, -35.1]) bag.box(edge, 22.6, .08, .1, -34.6, 9.26, z);
  // 床の下の支え(石積み)と吊りランプ
  for (let x = -45; x <= -24; x += 3.5) { bag.box(m.darkstone, .8, 9 - GROUND, .8, x, (9 + GROUND) / 2, -36); bag.add(m.darkstone, new THREE.TorusGeometry(1.75, .2, 5, 14, Math.PI), x + 1.75, 6.9, -35.2); }
  for (const x of [-27, -34, -41]) { tall.rod(m.iron, V3(x, 20, -40), V3(x, 13, -40), .03, 4); tall.add(m.iron, new THREE.ConeGeometry(.8, .6, 16, 1, true), x, 12.9, -40); tall.ball(m.lamp, .26, x, 12.6, -40); }
  bag.into(kit.group); tall.into(high);
  // 琥珀の棚(締め)。くぼみが順に灯る
  const N = 56, cabinet = Bag(), cx = -47.2, cz = -40.4, u = V3(1, 0, -1).normalize(), n = V3(1, 0, 1).normalize(), geo = jarGeo(n);
  const dim = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }), N), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const col = i % 14, row = Math.floor(i / 14), p = V3(cx, 9.75 + row * .85, cz).addScaledVector(u, (col - 6.5) * .78);
    o.position.copy(p).addScaledVector(n, .1); o.scale.set(1, 1.15 - (i % 3) * .14, 1); o.updateMatrix(); dim.setMatrixAt(i, o.matrix); dim.setColorAt(i, c.set('#5a2c10'));
    cabinet.cyl(m.darkwood, .13, .13, .1, p.x + n.x * .1, p.y + .32, p.z + n.z * .1, 10); cabinet.cyl(m.brass, .15, .15, .03, p.x + n.x * .1, p.y + .28, p.z + n.z * .1, 10);
    amber.push((col + row * 3) / 23);
  }
  const oak = kiji.wood('#a4642c', { scale: .75, tone: 1.7, wear: 1.2, emissive: lin('#3a1c08'), emissiveIntensity: .7 });
  const panel = kiji.wood('#6e3a1a', { scale: .55, tone: 1.8, wear: 1.2, emissive: lin('#2a1004'), emissiveIntensity: .7 });
  const gilt = kiji.brass('#d0a44c', { emissive: lin('#6a4410'), emissiveIntensity: .5 });
  for (let row = 0; row <= 4; row++) cabinet.box(oak, 11.4, .1, .8, cx, 9.3 + row * .85, cz, Math.PI / 4);
  for (let col = 0; col <= 14; col += 2) { const p = V3(cx, 11, cz).addScaledVector(u, (col - 7) * .78); cabinet.box(oak, .12, 3.6, .8, p.x, p.y, p.z, Math.PI / 4); }
  cabinet.box(panel, 11.8, 3.8, .2, cx - n.x * .45, 11, cz - n.z * .45, Math.PI / 4); cabinet.box(panel, 12, 9.2 - GROUND, 1.2, cx, (9.2 + GROUND) / 2, cz, Math.PI / 4);
  for (const [y, w, h] of [[13.02, 12.4, .24], [12.8, 12, .07], [9.12, 12.2, .12], [8.55, 12.3, .08]]) cabinet.box(gilt, w, h, 1.36, cx, y, cz, Math.PI / 4);
  for (let i = -5; i <= 5; i++) { const p = V3(cx, 8.85, cz).addScaledVector(u, i * 1.05).addScaledVector(n, .66); cabinet.ball(gilt, .11, p.x, p.y, p.z); cabinet.box(oak, .09, 2.6, .1, p.x + u.x * .52, 7.2, p.z + u.z * .52, Math.PI / 4); }
  cabinet.into(kit.group); dim.frustumCulled = false; kit.group.add(dim);
  let lit = 0;
  an.push((t, w) => {
    lit = w.done && w.checkIndex >= 5 ? Math.min(2, lit + .007) : 0;
    for (let i = 0; i < N; i++) { const k = Math.max(0, Math.min(1, (lit - amber[i]) * 5)), f = .9 + .1 * Math.sin(t * 2 + i); c.setRGB(.11 + k * 1.05 * f, .03 + k * .42 * f, .006 + k * .05); dim.setColorAt(i, c); }
    dim.instanceColor.needsUpdate = true; end.lit = lit;
  });
  // 締め: 画面に固定した舞台(mood がカメラに合わせる)。琥珀の水の中を、半分透けた骨のクジラが泳ぐ
  const stage = new THREE.Group(); stage.matrixAutoUpdate = false; kit.group.add(stage); end.stage = stage;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(46, 32), unlit(seaTex(), { transparent: true, opacity: 0, depthWrite: false, fog: false }));
  sea.position.z = -52; sea.renderOrder = 1; sea.userData.fx = true; stage.add(sea);
  const whale = ghostWhale(); stage.add(whale.group);
  const other = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 9), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false, fog: false })); stage.add(other);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 9), add('#ffb040', { opacity: .25 })); halo.userData.fx = true; halo.renderOrder = 2; other.add(halo); other.renderOrder = 2;
  an.push((t, w) => {
    stage.visible = !!(w.done && w.checkIndex >= 5);
    const k = Math.max(0, Math.min(1, (end.lit || 0) - .2));
    sea.material.opacity = Math.min(1, end.low * 1.05);
    whale.fade(k);
    whale.group.position.set(-.8 + Math.sin(t * .3) * .5, 1.45 + Math.sin(t * .9) * .2, -36); whale.tail.rotation.z = Math.sin(t * .8) * .22;
    other.visible = (end.lit || 0) > 1.2; other.position.set(14.5, -5.4 + Math.abs(Math.sin(t * 3)) * .3, -51); other.scale.setScalar(.75 + .25 * Math.sin(t * 4));
  });
}

// 古い地球儀の絵。[経度, 緯度] で手描きした大陸を、なめらかな海岸線にして塗る
const LANDS = [
  // 北米
  ['#b08a48', [-168, 66, -156, 71, -128, 70, -108, 68, -95, 72, -82, 68, -92, 63, -94, 58, -82, 55, -79, 52, -77, 62, -65, 60, -56, 52, -66, 45, -70, 42, -76, 35, -81, 31, -80, 25, -84, 30, -90, 29, -97, 27, -97, 21, -91, 19, -87, 21, -88, 16, -83, 15, -83, 10, -78, 9, -86, 12, -95, 16, -105, 20, -110, 27, -115, 31, -110, 23, -117, 32, -124, 40, -124, 48, -134, 57, -150, 61, -162, 55, -158, 59, -166, 62]],
  // 南米
  ['#7e8048', [-77, 8, -72, 12, -62, 11, -52, 5, -50, 0, -35, -6, -39, -14, -41, -22, -48, -26, -58, -35, -63, -40, -65, -47, -69, -54, -75, -50, -72, -40, -71, -30, -70, -18, -76, -14, -81, -5, -79, 2]],
  // グリーンランド
  ['#c4b488', [-45, 60, -52, 65, -55, 72, -70, 78, -55, 83, -28, 83, -18, 76, -24, 70, -35, 66]],
  // ヨーロッパとアジア
  ['#a88448', [-9, 37, -9, 43, -1, 44, -4, 48, 2, 51, 8, 54, 8, 57, 11, 56, 10, 54, 20, 55, 24, 57, 29, 60, 22, 61, 24, 65, 18, 63, 18, 59, 13, 55, 6, 58, 5, 62, 15, 69, 26, 71, 40, 66, 44, 68, 60, 69, 73, 72, 80, 73, 105, 77, 115, 73, 140, 72, 160, 70, 180, 68, 180, 65, 170, 60, 162, 55, 156, 51, 156, 57, 163, 61, 143, 59, 137, 54, 141, 48, 131, 42, 129, 35, 126, 35, 125, 39, 118, 39, 122, 31, 115, 22, 108, 21, 106, 18, 109, 12, 105, 9, 100, 13, 103, 2, 98, 8, 97, 17, 90, 22, 80, 15, 77, 8, 73, 18, 67, 25, 57, 25, 48, 30, 56, 25, 59, 22, 52, 17, 43, 13, 39, 21, 35, 28, 32, 31, 35, 36, 27, 37, 29, 41, 23, 40, 23, 36, 19, 41, 13, 45, 12, 44, 18, 40, 16, 38, 12, 42, 9, 44, 3, 43, -2, 37]],
  // アフリカ
  ['#c09a54', [-6, 36, 10, 37, 11, 33, 20, 31, 32, 31, 37, 22, 43, 11, 51, 11, 48, 4, 40, -3, 40, -15, 35, -20, 32, -29, 25, -34, 18, -34, 12, -18, 13, -8, 9, -1, 9, 4, -2, 5, -8, 4, -17, 12, -17, 21, -10, 30]],
  ['#8a7a42', [44, -25, 43, -17, 49, -12, 50, -16, 47, -25]],
  // オーストラリア
  ['#b07c44', [114, -22, 122, -18, 130, -12, 136, -12, 136, -17, 142, -11, 146, -19, 153, -26, 150, -37, 141, -38, 135, -32, 131, -31, 123, -34, 115, -34]],
  // 島々
  ['#7e8048', [-5, 50, 1, 51, 1, 53, -3, 58, -6, 57, -3, 54, -5, 52]],
  ['#7e8048', [130, 31, 135, 34, 141, 36, 141, 41, 140, 39, 136, 37, 132, 35]],
  ['#7e8048', [96, 5, 106, -6, 102, -4]], ['#6f7a44', [109, 1, 117, 7, 119, 1, 115, -4, 110, -3]], ['#7e8048', [131, -1, 141, -3, 150, -10, 140, -9, 137, -5]], ['#b08a48', [173, -35, 178, -38, 174, -41, 167, -46, 172, -41]],
  // 南極
  ['#d0c4a0', [-180, -90, -180, -76, -150, -74, -100, -73, -70, -68, -58, -63, -62, -74, -30, -77, 0, -70, 45, -68, 90, -66, 135, -66, 170, -72, 180, -76, 180, -90]],
];
const oldGlobe = () => pic(2048, 1024, (g, r) => {
  const X = (lon) => (lon + 180) / 360 * 2048, Y = (lat) => (90 - lat) / 180 * 1024;
  g.fillStyle = '#77927f'; g.fillRect(0, 0, 2048, 1024);
  const blot = (n, size, color) => { for (let i = 0; i < n; i++) { const x = r() * 2048, y = r() * 1024, q = size * (.3 + r()), f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, color); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); } };
  blot(90, 170, 'rgba(40,76,72,.2)'); blot(60, 150, 'rgba(206,186,132,.17)');
  // 海岸線: 辺を細かく割りながら少しずつ揺らし、中点を通る曲線で結ぶ
  const coast = (flat) => {
    let p = []; for (let i = 0; i < flat.length; i += 2) p.push([X(flat[i]), Y(flat[i + 1])]);
    for (let k = 0; k < 3; k++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], j = Math.abs(a[1] - b[1]) < 1 && a[1] > 1000 ? 0 : (r() - .5) * .26; return [a, [(a[0] + b[0]) / 2 - dy * j, (a[1] + b[1]) / 2 + dx * j]]; });
    const mid = (i) => { const a = p[i % p.length], b = p[(i + 1) % p.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    g.beginPath(); g.moveTo(...mid(p.length - 1)); p.forEach((a, i) => g.quadraticCurveTo(a[0], a[1], ...mid(i))); g.closePath();
  };
  g.lineJoin = 'round';
  for (const [color, flat] of LANDS) {
    coast(flat);
    for (const [w, c] of [[22, 'rgba(214,200,150,.2)'], [11, 'rgba(214,200,150,.35)']]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    g.fillStyle = color; g.fill();
    g.save(); g.clip();
    blot(26, 70, 'rgba(96,104,48,.28)'); blot(20, 50, 'rgba(120,70,30,.26)'); blot(14, 45, 'rgba(226,196,128,.3)');
    g.strokeStyle = 'rgba(86,56,24,.35)'; g.lineWidth = 9; g.stroke(); g.restore();
    g.strokeStyle = '#4a3218'; g.lineWidth = 2.4; g.stroke();
  }
  // 山なみと海の波印
  g.strokeStyle = 'rgba(74,46,20,.6)'; g.lineWidth = 1.8;
  for (const [lon, lat, to, tl, n] of [[-120, 55, -105, 33, 16], [-72, 0, -70, -40, 18], [6, 46, 16, 47, 5], [72, 35, 98, 29, 16], [58, 62, 60, 52, 6], [-6, 32, 8, 35, 6], [36, 8, 34, -8, 7]]) for (let i = 0; i < n; i++) { const k = i / n, x = X(lon + (to - lon) * k) + r() * 14 - 7, y = Y(lat + (tl - lat) * k) + r() * 10 - 5; g.beginPath(); g.moveTo(x - 9, y + 5); g.lineTo(x, y - 6); g.lineTo(x + 9, y + 5); g.stroke(); }
  g.strokeStyle = 'rgba(62,48,24,.3)'; g.lineWidth = 1.4;
  for (let lon = -180; lon <= 180; lon += 15) { g.beginPath(); g.moveTo(X(lon), 0); g.lineTo(X(lon), 1024); g.stroke(); }
  for (let lat = -75; lat <= 75; lat += 15) { g.beginPath(); g.moveTo(0, Y(lat)); g.lineTo(2048, Y(lat)); g.stroke(); }
  g.strokeStyle = 'rgba(96,30,16,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(2048, Y(0)); g.stroke();
  // 羅針盤
  for (const [lon, lat, q] of [[-140, -20, 70], [-30, 20, 46], [82, -25, 56]]) { const x = X(lon), y = Y(lat); g.strokeStyle = g.fillStyle = 'rgba(74,46,20,.7)'; g.lineWidth = 2; for (const k of [1, .6]) { g.beginPath(); g.arc(x, y, q * k * .7, 0, 7); g.stroke(); } for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? q * .65 : q; g.beginPath(); g.moveTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.lineTo(x + Math.cos(a + 1.57) * 7, y + Math.sin(a + 1.57) * 7); g.lineTo(x, y); g.fill(); } }
  // 古いニスのしみ
  blot(60, 90, 'rgba(120,78,22,.22)'); blot(240, 14, 'rgba(92,56,18,.3)');
  g.fillStyle = 'rgba(214,160,60,.14)'; g.fillRect(0, 0, 2048, 1024);
});

// 上の床の下の石積み
let ASHLAR;
const ashlar = () => ASHLAR ||= (() => {
  const t = pic(512, 512, (g, r) => {
    g.fillStyle = '#4c4a46'; g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 5; row++) for (let i = -1; i < 3; i++) { const h = 512 / 5, x = i * 256 + (row % 2) * 128, y = row * h, v = Math.floor(r() * 22); g.fillStyle = `rgb(${112 + v},${111 + v},${104 + v})`; g.fillRect(x + 3, y + 3, 250, h - 6); g.fillStyle = 'rgba(255,250,235,.22)'; g.fillRect(x + 3, y + 3, 250, 5); g.fillStyle = 'rgba(20,18,14,.3)'; g.fillRect(x + 3, y + h - 9, 250, 6); }
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? 'rgba(30,28,24,.2)' : 'rgba(220,216,200,.16)'; g.fillRect(r() * 512, r() * 512, 2 + r() * 4, 2 + r() * 3); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();

// 締めの背景: 上が藍の水、下は奥へ暗く沈む木の棚とガラスのびん。光のすじと泡
const seaTex = () => pic(2048, 1424, (g) => {
  const r = rng(52), grad = (x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, c]) => q.addColorStop(k, c)); return q; };
  const rect = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const oval = (x, y, a, b, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const stroke = (color, width, ...pts) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  g.scale(2, 2); g.lineCap = 'round';
  rect(0, 0, 1024, 712, grad(0, 0, 0, 712, [[0, '#0c1440'], [.35, '#1a2e50'], [.55, '#33424a'], [.65, '#7c4c28'], [.8, '#3c1a0c'], [1, '#0e0604']]));
  g.globalCompositeOperation = 'lighter';
  for (const [x, wide, a] of [[120, 50, .1], [330, 90, .14], [560, 40, .09], [700, 110, .12], [930, 60, .08]]) {
    g.fillStyle = grad(0, 0, 0, 600, [[0, `rgba(190,220,255,${a})`], [1, 'rgba(255,190,90,0)']]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + wide, 0); g.lineTo(x - 110 + wide * 2.2, 640); g.lineTo(x - 190, 640); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  // 木目: 板の上を波打つ細い筋と節
  const grain = (x, y, w, h, base, dim = 1) => {
    rect(x, y, w, h, base); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const flat = w > h, len = flat ? w : h, thick = flat ? h : w, at = (u, v) => flat ? [x + u, y + v] : [x + v, y + u];
    for (let i = 0; i < thick * 1.6; i++) {
      const v = r() * thick, phase = r() * 7, from = r() * len - 60, run = 60 + r() * len * .6;
      stroke(r() < .55 ? `rgba(16,6,2,${(.2 + r() * .4) * dim})` : `rgba(232,160,88,${(.12 + r() * .26) * dim})`, .5 + r() * 1.3, ...Array.from({ length: 24 }, (_, k) => at(from + run * k / 23, v + Math.sin(phase + k * .5) * 1.4)));
    }
    for (let i = 0; i < len / 220; i++) { const [px, py] = at(r() * len, thick * (.25 + r() * .5)); for (let k = 3; k > 0; k--) oval(px, py, (flat ? 5 : 2) * k * .7, (flat ? 2 : 5) * k * .7, `rgba(20,8,2,${.22 * dim})`); }
    g.restore();
  };
  const specimen = (x, y, s, kind, a) => {
    const c = [`rgba(246,220,170,${a})`, `rgba(120,230,210,${a})`, `rgba(250,130,80,${a})`, `rgba(170,190,255,${a})`][kind];
    if (kind === 0) for (let k = 0; k < 14; k++) oval(x + Math.cos(k * .8) * s * (1 - k / 16) * .7, y + Math.sin(k * .8) * s * (1 - k / 16) * .7, s * .2 * (1 - k / 18), s * .2 * (1 - k / 18), c);
    else if (kind === 1) { oval(x, y, s * .65, s * .3, c); g.fillStyle = c; g.beginPath(); g.moveTo(x + s * .5, y); g.lineTo(x + s, y - s * .35); g.lineTo(x + s, y + s * .35); g.fill(); oval(x - s * .35, y - s * .06, s * .07, s * .07, '#1a0c08'); }
    else if (kind === 2) for (let k = -3; k <= 3; k++) stroke(c, s * .12, [x, y + s], [x + k * s * .14, y], [x + k * s * .26, y - s * (.8 - Math.abs(k) * .12)]);
    else { oval(x, y - s * .25, s * .55, s * .4, c); for (let k = -2; k <= 2; k++) stroke(c, s * .07, [x + k * s * .2, y - s * .1], [x + k * s * .26, y + s * .4], [x + k * s * .18, y + s * .85]); }
  };
  // 透けるびん: 液、標本、厚いふち、縦の映りこみ、ふた
  const jar = (x, base, w, h, light, haze) => {
    const top = base - h, a = (v) => v * light;
    const body = () => { g.beginPath(); g.moveTo(x + w * .28, top); g.lineTo(x + w * .72, top); g.quadraticCurveTo(x + w, top + h * .06, x + w, top + h * .24); g.lineTo(x + w, base - w * .2); g.quadraticCurveTo(x + w, base, x + w * .8, base); g.lineTo(x + w * .2, base); g.quadraticCurveTo(x, base, x, base - w * .2); g.lineTo(x, top + h * .24); g.quadraticCurveTo(x, top + h * .06, x + w * .28, top); };
    oval(x + w / 2, base + 1, w * .75, w * .13, 'rgba(8,2,0,.6)');
    oval(x + w * .62, base + 2, w * .36, w * .06, `rgba(255,190,100,${a(.35)})`);
    body(); g.fillStyle = grad(x, 0, x + w, 0, [[0, `rgba(190,225,235,${a(.42)})`], [.2, `rgba(120,170,185,${a(.12)})`], [.6, `rgba(255,205,140,${a(.08)})`], [.85, `rgba(30,50,60,${a(.3)})`], [1, `rgba(200,235,240,${a(.4)})`]]); g.fill();
    g.save(); body(); g.clip();
    const level = top + h * (.26 + r() * .2), tone = ['255,170,60', '110,200,170', '230,120,60', '150,190,220'][Math.floor(r() * 4)];
    rect(x, level, w, base - level, grad(0, level, 0, base, [[0, `rgba(${tone},${a(.34)})`], [1, `rgba(${tone},${a(.62)})`]]));
    oval(x + w / 2, level, w * .5, w * .08, `rgba(255,235,200,${a(.35)})`);
    specimen(x + w / 2, (level + base) / 2 + h * .02, w * .34, Math.floor(r() * 4), a(.9));
    rect(x, base - h * .09, w, h * .09, `rgba(20,8,4,${a(.4)})`);
    rect(x + w * .13, top + h * .2, w * .09, h * .66, grad(0, top + h * .2, 0, base, [[0, `rgba(255,255,255,${a(.85)})`], [.6, `rgba(255,255,255,${a(.3)})`], [1, 'rgba(255,255,255,0)']]));
    rect(x + w * .27, top + h * .24, w * .035, h * .5, `rgba(255,255,255,${a(.35)})`);
    rect(x + w * .82, top + h * .3, w * .05, h * .55, `rgba(255,185,90,${a(.6)})`);
    g.restore();
    body(); g.strokeStyle = `rgba(215,240,245,${a(.55)})`; g.lineWidth = 1.2; g.stroke();
    oval(x + w / 2, top, w * .3, w * .07, `rgba(230,245,250,${a(.55)})`);
    grain(x + w * .25, top - h * .11, w * .5, h * .11, r() < .5 ? '#8a5c2c' : '#6a5428', light);
    rect(x + w * .25, top - h * .11, w * .5, 1.6, `rgba(255,222,150,${a(.8)})`);
    if (w > 26) { rect(x + w * .3, base - h * .34, w * .4, h * .15, `rgba(225,200,150,${a(.75)})`); for (let i = 0; i < 2; i++) rect(x + w * .35, base - h * (.3 - i * .05), w * (.3 - i * .08), 1.2, 'rgba(60,30,15,.7)'); }
    if (haze) { body(); g.fillStyle = `rgba(58,62,66,${haze})`; g.fill(); }
  };
  // 1 段: 奥板(上ほど板の陰)、灯り、びん、棚板
  const shelf = (base, above, size, light, haze, dim) => {
    for (let x = -10; x < 1024; x += size * .9) grain(x, base - above, size * .9 - 2, above, `rgba(${Math.round(74 * dim)},${Math.round(34 * dim)},${Math.round(16 * dim)},${haze ? .55 : .96})`, dim * .7);
    rect(0, base - above, 1024, above, grad(0, base - above, 0, base, [[0, 'rgba(10,3,2,.85)'], [.4, 'rgba(10,3,2,.25)'], [1, 'rgba(10,3,2,0)']]));
    for (let x = 70 + size; x < 1024; x += size * 6.3) { g.save(); g.translate(x, base - above * .3); g.scale(1, .6); const q = g.createRadialGradient(0, 0, 0, 0, 0, size * 2.4); q.addColorStop(0, `rgba(255,160,60,${.4 * dim})`); q.addColorStop(1, 'rgba(255,160,60,0)'); rect(-size * 2.4, -size * 2.4, size * 4.8, size * 4.8, q); g.restore(); }
    for (let x = 6; x < 1024; x += size * (.9 + r() * .35)) jar(x, base, size * (.56 + r() * .22), size * (.85 + r() * .55), light, haze);
    const board = size * .2; grain(0, base + 2, 1024, board, `rgb(${Math.round(120 * dim)},${Math.round(62 * dim)},${Math.round(26 * dim)})`, dim);
    rect(0, base + 1, 1024, 2, `rgba(255,196,112,${.85 * dim})`); rect(0, base + 2 + board, 1024, board, grad(0, base + 2 + board, 0, base + 2 + board * 2, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]));
  };
  // 遠い段ほど水に溶ける
  for (const [base, size, a] of [[336, 19, .14], [380, 22, .3], [426, 24, .55]]) { g.globalAlpha = a; shelf(base, 44, size, .5, .5, .65); }
  g.globalAlpha = 1;
  shelf(470, 46, 27, .6, .42, .8);
  shelf(575, 96, 54, 1, 0, 1);
  shelf(682, 94, 64, .5, 0, .46);
  for (let x = 236; x < 1024; x += 300) { grain(x, 420, 16, 292, '#4a220e', .9); rect(x, 420, 2, 292, 'rgba(255,170,90,.5)'); rect(x + 12, 420, 4, 292, 'rgba(0,0,0,.55)'); }
  rect(0, 560, 1024, 152, grad(0, 560, 0, 712, [[0, 'rgba(6,2,4,0)'], [1, 'rgba(6,2,4,.8)']]));
  for (const x of [0, 1024]) rect(x ? 724 : 0, 420, 300, 292, grad(x, 0, x ? 724 : 300, 0, [[0, 'rgba(6,2,6,.75)'], [1, 'rgba(6,2,6,0)']]));
  for (let i = 0; i < 90; i++) {
    const x = r() * 1024, y = r() * 660, d = 1.5 + r() * r() * 9;
    g.strokeStyle = `rgba(200,235,255,${.2 + r() * .4})`; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, d, 0, 7); g.stroke();
    oval(x - d * .35, y - d * .35, d * .2, d * .2, 'rgba(255,255,255,.6)');
  }
});

// 骨の肌: 多孔質のくぼみ、長手の筋、黄ばみ。上から象牙の光、下から琥珀の照り返し。
// 深度を手前に詰めて、背景より前に出したまま骨どうしの前後は保つ
const boneSkin = (color) => new THREE.ShaderMaterial({
  transparent: true, fog: false, uniforms: { tint: { value: new THREE.Color(color) }, o: { value: 0 } },
  vertexShader: `varying vec3 p; varying vec3 n; void main() { p = position; n = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_Position.z = (-1. - v.z * .001) * gl_Position.w; }`,
  fragmentShader: `uniform vec3 tint; uniform float o; varying vec3 p; varying vec3 n;
float h(vec3 q) { return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float nz(vec3 q) { vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  vec3 m = normalize(n);
  float age = nz(p * 1.1) * .65 + nz(p * 3.) * .35, pore = smoothstep(.6, .78, nz(p * 9.)), pit = smoothstep(.66, .82, nz(p * 4.3 + 7.)), streak = smoothstep(.55, .8, nz(p * vec3(2.2, 11., 11.)));
  vec3 c = mix(tint * vec3(.66, .5, .3), tint, smoothstep(.28, .66, age));
  c *= 1. - pore * .34 - pit * .22 - streak * .16 + (nz(p * 17.) - .5) * .22;
  float key = max(0., dot(m, normalize(vec3(-.35, .7, .6)))), under = max(0., -m.y), edge = pow(1. - abs(m.z), 2.);
  c *= .36 + .74 * key;
  c += vec3(.34, .15, .02) * under * .7 + vec3(.05, .2, .22) * edge * .5;
  gl_FragColor = vec4(c, o);
  #include <colorspace_fragment>
}`,
});

// 半透明の骨と体の膜。頭が +x(全長の 3 分の 1)
function ghostWhale() {
  const mats = [], mat = (color, max, order, blending = THREE.NormalBlending) => {
    const x = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, blending }); mats.push([x, max, order]); return x;
  };
  const skinOf = (color, max, order) => { const x = boneSkin(color); mats.push([x, max, order]); return x; };
  const bone = skinOf('#fff2cc', .96, 4), far = skinOf('#a89a84', .5, 3), dark = mat('#2a1020', .8, 5), line = mat('#4ad8c8', .42, 3, THREE.AdditiveBlending), faint = mat('#4ad8c8', .2, 3, THREE.AdditiveBlending);
  const group = new THREE.Group(), tailPivot = new THREE.Group(), body = Bag(), tb = Bag();
  // 太さが r0 から r1 へ変わる骨
  const limb = (bag, m, pts, r0, r1, seg = 18) => {
    const c = new THREE.CatmullRomCurve3(pts);
    for (let i = 0; i < seg; i++) { const p = c.getPoint(i / seg), q = c.getPoint((i + 1) / seg), rad = r0 + (r1 - r0) * (i + .5) / seg; bag.rod(m, p, q, rad, 8); bag.ball(m, rad, q.x, q.y, q.z, 1, 1, 1, 8); }
  };
  const spine = new THREE.CatmullRomCurve3([V3(5, 1.6, 0), V3(1.4, 2.7, 0), V3(-2.6, 2.2, 0), V3(-6.6, .4, 0), V3(-9.6, -.3, 0), V3(-12.6, .4, 0)]);
  for (let i = 0; i < 30; i++) {
    const u = i / 29, p = spine.getPoint(u), d = spine.getTangent(u), rad = .56 - .4 * u, angle = Math.atan2(d.y, d.x);
    const bag = u > .7 ? tb : body, o = u > .7 ? V3(-7.5, .1, 0) : V3(0, 0, 0), c = p.clone().sub(o);
    bag.cyl(bone, rad, rad, .36 - .1 * u, c.x, c.y, c.z, 10, 0, 0, angle + Math.PI / 2);
    if (i < 24) bag.rod(bone, c.clone().add(V3(0, rad, 0)), c.clone().add(V3(-.3, rad + .9 - u * .8, 0)), .09 - u * .05, 6);
  }
  const LEN = [5.2, 6.5, 7.2, 6.9, 6.3, 5.6, 4.8, 4, 3.2, 2.4];
  LEN.forEach((len, i) => {
    const p = spine.getPoint(.04 + i * .058), back = .5 + i * .16;
    for (const z of [1, -1]) {
      const q = (w, h, f) => p.clone().add(V3(-back * f, -len * h, z * len * w));
      limb(body, z > 0 ? bone : far, [q(.04, 0, 0), q(.34, .1, .2), q(.52, .42, .5), q(.44, .72, .8), q(.2, .9, 1.1)], .2, .07, 14);
    }
  });
  for (const z of [1, -1]) { // 頭: 弓なりの細長い上あごと、外へ張り出す下あご
    const m = z > 0 ? bone : far;
    limb(body, m, [V3(5.2, 2.2, .9 * z), V3(8.4, 3.7, .75 * z), V3(11.6, 3.3, .5 * z), V3(14, 1.9, .3 * z), V3(15.4, .3, .12 * z)], .46, .12, 24);
    limb(body, m, [V3(5.4, .1, 1.7 * z), V3(7.6, -1.9, 3.3 * z), V3(10.8, -2.5, 3.2 * z), V3(13.8, -1.6, 1.6 * z), V3(15.5, -.3, .15 * z)], .4, .14, 24);
    limb(body, m, [V3(5.2, 2.2, .9 * z), V3(5.3, 1.1, 1.6 * z), V3(5.4, .1, 1.7 * z)], .34, .34, 6);
  }
  body.ball(bone, 1.45, 6, 2, 0, 1.25, .85, .9, 18);
  body.add(bone, new THREE.TorusGeometry(.72, .24, 8, 22), 6.9, 1.35, 1.75);
  body.add(dark, new THREE.CircleGeometry(.55, 20), 6.9, 1.35, 1.8);
  for (const z of [1, -1]) { // 胸びれ: 指の骨が扇に開く
    const m = z > 0 ? bone : far, root = V3(3.2, -2.6, 3.1 * z), wrist = V3(2.2, -4.2, 4.2 * z);
    limb(body, m, [V3(3.8, -.6, 2 * z), root], .42, .34, 4); limb(body, m, [root, wrist], .3, .26, 4);
    for (let f = 0; f < 5; f++) {
      const a = -2.55 + f * .34, n = [3, 4, 5, 4, 3][f], len = [2.1, 3, 3.5, 3, 2.1][f];
      for (let j = 0; j < n; j++) { const at = (v) => wrist.clone().add(V3(Math.cos(a) * len * v - v * v * .5, Math.sin(a) * len * v, z * v * .8)); body.rod(m, at((j + .12) / n), at((j + .88) / n), .16 - j * .022, 6); }
    }
  }
  // 体の膜: 断面 [x, 背, 腹, 半幅]
  const PROFILE = [[16, .7, .1, .1], [14, 2.9, -1.7, 1.7], [11, 4.4, -3.7, 3.6], [7, 4.8, -5.3, 4.5], [3, 5, -6.3, 4.6], [-1, 4.6, -6, 4], [-4, 3.6, -4.2, 2.9], [-7, 1.9, -2.2, 1.7], [-10, 1.1, -1.2, .9], [-13, .8, -.3, .3]];
  const point = ([x, top, low, wide], a) => V3(x, (top + low) / 2 + (top - low) / 2 * Math.sin(a), wide * Math.cos(a));
  const N = 40, pos = [], index = [];
  for (const row of PROFILE) for (let j = 0; j <= N; j++) pos.push(...point(row, j / N * Math.PI * 2).toArray());
  for (let i = 0; i < PROFILE.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, c = a + N + 1; index.push(a, c, a + 1, c, c + 1, a + 1); }
  const skin = new THREE.BufferGeometry(); skin.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); skin.setIndex(index); skin.computeVertexNormals();
  const glowing = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float k; varying vec3 n; varying vec3 v; void main() { float e = 1. - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(.12, .62, .6, k * (.03 + .36 * pow(e, 2.2))); }',
  });
  const membrane = new THREE.Mesh(skin, glowing); membrane.renderOrder = 2; group.add(membrane);
  const along = (bag, m, a, from, to, rad) => bag.tube(m, PROFILE.slice(from, to).map((row) => point(row, a)), rad, 40, 5);
  along(body, line, Math.PI / 2, 0, 10, .09); along(body, line, -Math.PI / 2, 0, 10, .07);
  for (let i = 0; i < 9; i++) along(body, faint, -Math.PI / 2 + (i - 4) * .22 + .11, 0, 7, .06); // のどのうね
  body.tube(line, [V3(-4.6, 3.3, 0), V3(-6.4, 4.1, 0), V3(-7, 3.1, 0), V3(-6.8, 2.1, 0)], .09, 16, 5); // 背びれ
  // 尾びれの輪かく(水平)
  const fluke = [[0, 0], [-1, 1.8], [-2.2, 4.2], [-4.2, 6], [-4, 3.6], [-3.6, 1.4], [-2.8, 0]], o = V3(-4.7, .3, 0);
  for (const z of [1, -1]) tb.tube(line, fluke.map(([x, w]) => V3(o.x + x, o.y - x * .12, w * z)), .14, 40, 6);
  const shape = new THREE.Shape(); fluke.forEach(([x, w], i) => shape[i ? 'lineTo' : 'moveTo'](x, w)); for (let i = fluke.length - 2; i > 0; i--) shape.lineTo(fluke[i][0], -fluke[i][1]);
  tb.add(faint, new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), o.x, o.y, 0);
  body.into(group); tb.into(tailPivot); tailPivot.position.set(-7.5, .1, 0); tailPivot.rotation.x = .75; group.add(tailPivot);
  group.traverse((q) => { q.userData.fx = true; const hit = mats.find(([x]) => x === q.material); if (hit) q.renderOrder = hit[2]; });
  tailPivot.userData.fx = true;
  // 斜め前の下から見上げる向き
  group.rotation.set(-.12, -.75, .06, 'XYZ'); group.scale.setScalar(.9);
  return { group, tail: tailPivot, fade: (k) => { for (const [x, max] of mats) { x.opacity = max * k; if (x.uniforms) x.uniforms.o.value = x.opacity; } glowing.uniforms.k.value = k; } };
}

let streaks;
// ガラスの映りこみ: 斜めの白い帯を足し合わせで重ねる
function glint(group, list, opacity) {
  streaks ||= pic(256, 256, (g) => {
    g.fillStyle = '#050608'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.rotate(.6);
    for (const [x, w, a] of [[-90, 34, .8], [-40, 8, .5], [52, 18, .65], [110, 5, .4]]) { const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, 'rgba(220,235,255,0)'); q.addColorStop(.5, `rgba(220,235,255,${a})`); q.addColorStop(1, 'rgba(220,235,255,0)'); g.fillStyle = q; g.fillRect(x, -200, w, 400); }
  });
  const o = new THREE.Mesh(mergeGeometries(list), add('#ffffff', { map: streaks, opacity, side: THREE.FrontSide }));
  o.userData.fx = true; group.add(o);
}

// 高い窓から日の向きに沿って落ちる、ほこりの浮く光のすじ。[足元の点, 太さ, 色]
function beams(kit, sun) {
  const dust = pic(128, 512, (g, r) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 512);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { const x = 14 + r() * 100, w = 4 + r() * 22, q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, `rgba(255,255,255,${.07 + r() * .12})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - w, 0, w * 2, 512); }
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(255,255,255,${.15 + r() * .55})`; g.beginPath(); g.arc(16 + r() * 96, r() * 512, .4 + r() * r() * 1.8, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'multiply';
    const v = g.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, '#000'); v.addColorStop(.3, '#fff'); v.addColorStop(.72, '#fff'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 128, 512);
    const h = g.createLinearGradient(0, 0, 128, 0); h.addColorStop(0, '#000'); h.addColorStop(.3, '#fff'); h.addColorStop(.7, '#fff'); h.addColorStop(1, '#000'); g.fillStyle = h; g.fillRect(0, 0, 128, 512);
  });
  const axis = V3(...sun).normalize(), side = axis.clone().cross(V3(1, .8, 1)).normalize();
  const all = new THREE.Group(); kit.group.add(all);
  const list = [
    [[5, -6, 11], 4.5, '#ffd490'], [[13, -6, 7], 3, '#ffd490'], [[-3, -6, 3], 3.2, '#fff0d4'],
    [[-11, -6, -8], 4, '#ffc878'], [[-27, -2, -16], 4, '#fff4dc'], [[-27, -2, -27], 4.5, '#ffac60'],
    [[-30, -2, -39], 3.2, '#a8c4f0'], [[-42, -2, -39], 3.2, '#a8c4f0'],
  ];
  const geos = list.map(([p, wide, color]) => {
    const g = new THREE.PlaneGeometry(1, 1), a = g.attributes.position, c = new THREE.Color(color), from = V3(...p), tint = [];
    for (let i = 0; i < 4; i++) {
      const u = a.getX(i), v = a.getY(i) + .5, q = from.clone().addScaledVector(axis, v * 34).addScaledVector(side, u * wide * (1.3 - v * .5));
      a.setXYZ(i, q.x, q.y, q.z); tint.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    return g;
  });
  const o = new THREE.Mesh(mergeGeometries(geos), add('#ffffff', { map: dust, opacity: .5, vertexColors: true }));
  o.userData.fx = true; o.frustumCulled = false; all.add(o);
  kit.anim.push((t) => { all.visible = end.low < .1; o.material.opacity = .46 + .05 * Math.sin(t * .7); dust.offset.y = (t * .004) % .02; });
}

// 点いている灯り [x, 灯の高さ, z, 色]。玉に近い 4 つが本物の光になり、どれも床に光だまりを持つ
const WARM = '#ffb45c', PALE = '#ffd9a0', COOL = '#8cb4ff';
const LAMPS = [
  [20.5, 0, 13, WARM], [3, -1.5, 17.5, PALE], [12, -2, 3.5, WARM], [4, -2.5, 9, WARM], [-9, -1.5, 8, PALE], [-2, -2, 14, WARM],
  [-7.6, 7.3, .5, PALE], [3.2, 7.8, .5, PALE], [-10.5, -1, -7, WARM], [-10, -1, -21, WARM], [1.5, -1, -23, WARM], [-13, .5, -8, PALE],
  [-28, 1, -10, PALE], [-14, 1, -18.5, WARM], [-30, 1, -24, WARM], [-14.5, 1, -31, WARM],
  [-30, -.5, -31, COOL], [-43, -.5, -32, WARM], [-27, 12.2, -38.6, PALE], [-41, 12.2, -38.6, PALE],
];
function lamps(kit) {
  const m = mats(), bag = Bag(), pools = [];
  const spot = pic(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#8a8a8a'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  for (const [x, y, z, color] of LAMPS) {
    const hung = y > 10, wall = z === .5;
    if (!wall && !hung) {
      bag.cyl(m.brass, .09, .13, y - GROUND, x, (y + GROUND) / 2, z, 10); bag.cyl(m.darkwood, .6, .75, .24, x, GROUND + .12, z, 24);
      bag.add(m.brass, new THREE.ConeGeometry(.72, .5, 24, 1, true), x, y + .5, z); bag.ball(m.brass, .1, x, y + .8, z); bag.ball(m.lamp, .26, x, y + .22, z, 1, 1, 1, 16);
    }
    if (wall) continue;
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).scale(11, 1, 11).translate(x, GROUND + .03 + pools.length * .002, z), c = lin(color).multiplyScalar(x > -13 && x < 3 && z < -3 && z > -22 ? .4 : .8);
    g.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [c.r, c.g, c.b]), 3));
    pools.push(g);
  }
  bag.into(kit.group);
  const o = new THREE.Mesh(mergeGeometries(pools), add('#ffffff', { map: spot, opacity: .68, vertexColors: true, fog: true })); o.userData.fx = true; kit.group.add(o);
  // 高い窓の桟の形に落ちる光
  const pane = pic(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(2px)'; g.transform(1, 0, -.35, 1, 78, 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgb(${255 - j * 34},${255 - j * 34},${255 - j * 34})`; g.fillRect(14 + i * 62, 12 + j * 59, 52, 49); } });
  const lights = [[-13, 3, '#8cacff'], [14.5, 9, '#ffc878'], [-27, -9, '#ffd6a0']].map(([x, z, color]) => {
    const g = new THREE.PlaneGeometry(9, 11).rotateX(-Math.PI / 2).translate(x, GROUND + .08, z), c = lin(color);
    g.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [c.r, c.g, c.b]), 3));
    return g;
  });
  const sill = new THREE.Mesh(mergeGeometries(lights), add('#ffffff', { map: pane, opacity: .5, vertexColors: true, fog: true })); sill.userData.fx = true; kit.group.add(sill);
  const real = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffffff', 0, 14, 1.4); kit.group.add(l); return l; });
  kit.anim.push((t, w) => {
    const b = w.ball; if (!b) return;
    const near = LAMPS.map((v) => [Math.hypot(v[0] - b.x, (v[1] - b.y) * .5, v[2] - b.z), v]).sort((p, q) => p[0] - q[0]);
    real.forEach((l, i) => {
      const [d, [x, y, z, color]] = near[i], fade = Math.min(1, (near[4][0] - d) / 4);
      l.position.set(x, y - .1, z + (z === .5 ? .4 : 0)); l.color.set(color); l.intensity = 30 * fade * (1 - end.low * .85);
    });
  });
}

// びんの形。正面 front に向けて、ふちの影と縦の映りを頂点の色で入れる
function jarGeo(front) {
  const g = new THREE.LatheGeometry([[0, -.34], [.21, -.34], [.25, -.28], [.25, .12], [.2, .2], [.12, .24], [.12, .29]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const p = g.attributes.position, tint = [], at = Math.atan2(front.x, front.z);
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)) - at, y = p.getY(i), face = Math.max(0, Math.cos(a)), shine = Math.exp(-(((a + .65) / .17) ** 2)) * (y > -.3 && y < .2 ? 1 : .2);
    const k = (.34 + .66 * face ** 1.5) * (y < -.27 ? .5 : y > .13 ? .65 : 1.15 - (y + .27) * .9);
    tint.push(k + shine * 1.3, k + shine * 1.6, k + shine * 3);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  return g;
}

// 床の遠くまで並ぶ展示ケース。道より低く置く
function cases(kit, m, r) {
  const panes = [], bag = Bag(), keep = [...LAMPS.map(([x, , z]) => [x, z, x, z]), [1, -2, 22, 24], [-13, -5, 12, 14], [-18, -22, 4, -2], [-30, -23, -12, -6], [-31, -41, -12, -16], [-52, -47, -19, -30]];
  for (let x = -62; x <= 40; x += 6) for (let z = -60; z <= 40; z += 5) {
    const cx = x + r() * 2.8 - .6, cz = z + r() * 2 - .4, ry = (r() - .5) * .7, kind = r();
    if (kind < .12) continue;
    if (keep.some(([a, b, c, d]) => cx > a - 2 && cx < c + 2 && cz > b - 2 && cz < d + 2)) continue;
    if (kind < .24) { bag.cyl(m.wood2, .7, .55, 1.1, cx, GROUND + .55, cz, 10); for (let i = 0; i < 5; i++) bag.ball(i % 2 ? m.leaf : m.olive, .75, cx + Math.cos(i * 2.4) * .5, GROUND + 1.6 + i * .3, cz + Math.sin(i * 2.4) * .5, 1, .8, 1, 8); continue; }
    if (kind < .32) { bag.cyl(m.darkwood, .9, 1.1, .7, cx, GROUND + .35, cz, 14); bag.ball(m.teal, 1.1, cx, GROUND + 2.1, cz, 1, 1, 1, 14); bag.add(m.brass, new THREE.TorusGeometry(1.35, .07, 5, 28), cx, GROUND + 2.1, cz, ry, 1.1); continue; }
    const h = 1.1 + r() * 1.8, y = GROUND + h, what = Math.floor(r() * 4);
    bag.box(r() < .5 ? m.wood : m.wood2, 2.8, h, 1.9, cx, GROUND + h / 2, cz, ry); bag.box(m.brass, 3, .14, 2.1, cx, y, cz, ry);
    bag.box(m.navy, 2.6, .08, 1.7, cx, y + .1, cz, ry);
    panes.push(new THREE.BoxGeometry(2.8, .85, 1.9).rotateY(ry).translate(cx, y + .5, cz));
    for (const [a, b] of [[-1.36, -.91], [1.36, -.91], [-1.36, .91], [1.36, .91]]) bag.box(m.brass, .07, .9, .07, cx + a * Math.cos(ry) + b * Math.sin(ry), y + .5, cz - a * Math.sin(ry) + b * Math.cos(ry), ry);
    for (const b of [-.91, .91]) bag.box(m.brass, 2.8, .06, .06, cx + b * Math.sin(ry), y + .93, cz + b * Math.cos(ry), ry);
    if (what === 0) for (let i = 0; i < 3; i++) bag.add([m.violet, m.aqua, m.gold][i], new THREE.OctahedronGeometry(.28 + r() * .2), cx - .8 + i * .8, y + .45, cz, r() * 3);
    else if (what === 1) bag.ball(m.shell, .5, cx, y + .45, cz, 1.3, .7, 1, 8);
    else if (what === 2) { bag.cyl(m.cobalt, .2, .4, .8, cx - .5, y + .55, cz, 8); bag.cyl(m.cream, .35, .2, .6, cx + .6, y + .45, cz, 8); }
    else for (let i = 0; i < 4; i++) bag.box(m.cream, .45, .06, .6, cx - .9 + i * .6, y + .18, cz, r() - .5);
  }
  bag.into(kit.group); glint(kit.group, panes, .28);
}

// かくれた住人たち: 引き出し棚のねずみ、紙箱で眠る猫、地球儀をまわる小さなロケット
function friends(kit, m) {
  const make = (x, y, z, fill) => { const g = new THREE.Group(), b = Bag(); fill(b); b.into(g); g.position.set(x, y, z); kit.group.add(g); return g; };
  const mouse = make(17, 2.85, 21.1, (b) => { b.ball(m.stone, .3, 0, .22, 0, 1.3, .9, 1); b.ball(m.stone, .2, .42, .4, 0); b.ball(m.rose, .11, .38, .6, .14, .5, 1, 1); b.ball(m.rose, .11, .38, .6, -.14, .5, 1, 1); b.ball(m.darkwood, .045, .58, .44, .1); b.ball(m.rose, .05, .63, .37, 0); b.tube(m.rose, [V3(-.35, .12, 0), V3(-.8, .08, .1), V3(-1, -.3, .15), V3(-.9, -.7, .15)], .035, 12, 5); });
  const cat = make(-13.5, 2.12, -8.8, (b0) => { const coat = (q) => q === m.darkwood ? m.wood : q, b = { ball: (q, ...a) => b0.ball(coat(q), ...a), cyl: (q, ...a) => b0.cyl(coat(q), ...a), tube: (q, ...a) => b0.tube(coat(q), ...a), box: (...a) => b0.box(...a) }; b.ball(m.darkwood, .7, 0, .34, 0, 1.2, .6, 1); b.ball(m.darkwood, .38, .65, .42, .35); for (const s of [-.2, .2]) b.cyl(m.darkwood, 0, .14, .28, .65 + s, .8, .35, 6); b.tube(m.darkwood, [V3(-.75, .2, -.1), V3(-.7, .18, .6), V3(0, .15, .8), V3(.4, .18, .72)], .12, 14, 6); for (const s of [-.14, .14]) b.box(m.darkwood, .12, .035, .03, .72 + s, .46, .72); });
  const rocket = make(-11.5, 4, -19, (b) => { b.cyl(m.cream, .22, .22, .7, 0, 0, 0, 10); b.cyl(m.red, 0, .22, .35, 0, .52, 0, 10); for (let i = 0; i < 3; i++) b.box(m.red, .34, .25, .06, Math.cos(i * 2.1) * .25, -.28, -Math.sin(i * 2.1) * .25, i * 2.1); b.ball(m.amberLit, .13, 0, -.48, 0, 1, 1.6, 1); });
  kit.anim.push((t) => {
    mouse.position.x = 17.4 + Math.sin(t * .5) * 1.6; mouse.rotation.y = Math.cos(t * .5) > 0 ? 0 : Math.PI;
    cat.scale.y = 1 + Math.sin(t * 1.7) * .05;
    const a = t * .6; rocket.position.set(-11.5 + Math.cos(a) * 3.9, 4.6 + Math.sin(a * 2) * .8, -19 - Math.sin(a) * 3.9); rocket.rotation.set(-Math.PI / 2, a, 0, 'YXZ');
  });
}

// 乗り物
function vehicle(m, kit) {
  const mm = mats(), o = new THREE.Group(), bag = Bag(), W = m.hw * 2, D = m.hd * 2, post = (x, z, h) => bag.cyl(mm.brass, .05, .05, h, x, h / 2, z, 8);
  if (m.skin === 'orrery') { // 腕の先の丸い皿
    bag.cyl(mm.brass, 1.25, 1.05, .2, 0, -.11, 0, 32); bag.cyl(mm.navy, .95, .95, .02, 0, 0, 0, 32); bag.cyl(mm.brass, .5, .5, .03, 0, .002, 0, 24);
    for (const s of [-1, 1]) { bag.add(mm.brass, new THREE.TorusGeometry(1.22, .06, 6, 32, Math.PI * .55), 0, .12, 0, s > 0 ? -.27 * Math.PI : .73 * Math.PI, Math.PI / 2); bag.ball(mm.gold, .14, s * 1.16, .2, .4); }
  } else { // 古い荷物用の昇降機
    bag.box(mm.iron, W, .22, D, 0, -.11, 0); for (let i = 0; i < 5; i++) bag.box(mm.wood2, W - .2, .02, .28, 0, .004, -D / 2 + .25 + i * .36);
    for (const x of [-1, 1]) for (const z of [-1, 1]) post(x * (m.hw - .06), z * (m.hd - .06), 2.3);
    for (const z of [-1, 1]) { bag.box(mm.brass, W, .08, .08, 0, 2.3, z * (m.hd - .06)); bag.box(mm.brass, .08, .08, D, z * (m.hw - .06), 2.3, 0); }
    bag.rod(mm.iron, V3(0, 2.3, 0), V3(0, 14, 0), .05, 6); bag.add(mm.brass, new THREE.TorusGeometry(.4, .09, 6, 20), 0, 2.7, 0); bag.ball(mm.lamp, .16, .8, 2.05, -.8);
    for (let i = -3; i <= 3; i++) bag.box(mm.iron, .03, .5, .03, i * .27, .25, -m.hd + .02);
  }
  bag.into(o, true); kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
}
function obstacle(m, kit) {
  const mm = mats(), o = new THREE.Group(), bag = Bag(), r = m.r;
  if (m.skin === 'spool') { bag.cyl(mm.wood2, r, r, .1, 0, .05, 0, 18); bag.cyl(mm.red, r * .75, r * .75, .42, 0, .3, 0, 18); bag.cyl(mm.wood2, r, r, .1, 0, .55, 0, 18); }
  else { bag.box(mm.wood2, .6, .12, .6, 0, .18, 0); bag.box(mm.paper, .46, .34, .46, 0, .42, 0); bag.box(mm.teal, .36, .2, .36, 0, .7, 0, .3); for (const x of [-1, 1]) for (const z of [-1, 1]) bag.ball(mm.iron, .1, x * .22, .1, z * .22); }
  bag.into(o, true); kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
}

const SUN = [-22, 30, 15];
// 場所ごとの、窓の光が当たる所と影の倍率
const PANE = [[2.3, .5], [2.0, .62], [1.8, .62], [1.6, .72], [1.9, .56], [2.1, .62]];
// 場所ごとの空気: [日の色, 強さ, 空の光, 床の反射, 明るさ, 霞, 光のにじみ, 見下ろす高さ, 引き, 見上げる先, 映り込み]
const AIR = [
  ['#ffe4b8', 3.5, '#b8ccd8', '#465478', 1.05, '#282420', .2, .46, 4, 3.1, .4, 56],
  ['#e8f0f4', 3.4, '#c4e0ec', '#48587c', 1.45, '#304044', .24, .82, 2, 1, .55],
  ['#d8dcf4', 3.4, '#7488d0', '#243070', 1.6, '#0b1234', .42, .72, 4, 1, .65],
  ['#fff8ec', 3.1, '#e0ecfa', '#646e8c', 1.3, '#a8987a', .2, .8, 2, 1, .6],
  ['#fce8cc', 3.3, '#c2cace', '#6a5e4e', 1.15, '#7c7264', .2, .55, 4, 1, .55],
  ['#a8c0f4', 3.0, '#6488d0', '#2c3454', 2.2, '#0a1224', .5, .68, 3, 1, .65],
].map(([sun, sunI, up, down, fill, haze, bloom, high, out, lift, shine, deep = 100]) => ({ sun: lin(sun), sunI, up: lin(up), down: lin(down), fill, haze: lin(haze), bloom, high, out, lift, shine, deep }));
const now = {};
const place = (b) => b.y > 8.6 || (b.z < -34 && b.x < -22.5) ? 5 : b.z < -18.4 ? 4 : b.x < -14.5 && b.z < -10 ? 3 : b.z < .8 ? 2 : b.x < 8 ? 1 : 0;

export default {
  ground: GROUND,
  dust: [.14, .07, '#ffe8c0'],
  floor: Object.fromEntries(Object.keys(FLOOR).map((k) => [k, ['#ffffff', '#f4eee4']])),
  rail: kiji.params('brass', '#a8823c', { metalness: 1, roughness: .34, scale: .42, bump: .35, rough: .45 }),
  trim: kiji.params('brass', '#c29c50', { metalness: 1, roughness: .3, emissive: '#241804', scale: .42, bump: .35, rough: .45 }),
  skirt: .38,
  mat: (name) => floorMat(name === 'main' ? 'parlor' : name),
  side(name) {
    const col = { parlor: '#3c2814', slide: '#4a2412', court: '#343c2a', station: '#5e3a1c', cloth: '#523218', tower: '#202a54', fair: '#7c5c28', table: '#5c3a1c', lawn: '#7a6446', leaf: '#343a46' }[name] || '#684c2e';
    if (name === 'leaf') return kiji.stone('#e4e0d8', { map: ashlar(), side: THREE.DoubleSide });
    if (name === 'tower' || name === 'leaf') return calm(kiji.plaster(col, { side: THREE.DoubleSide, tone: .15, bump: .1 }), { kWin: [1.3, 1.3] });
    return name === 'fair' ? kiji.brass(col, { side: THREE.DoubleSide }) : kiji.wood(col, { side: THREE.DoubleSide });
  },
  mover(m, kit) {
    if (m.type === 'cage') return vehicle(m, kit);
    if (m.type === 'slider') return obstacle(m, kit);
    return null;
  },
  goal(G, kit) { // 自分のくぼみ
    const o = new THREE.Group(), m = mats(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, bag = Bag();
    bag.add(m.brass, new THREE.TorusGeometry(.62, .1, 8, 40), cx, G.h + .05, cz, 0, Math.PI / 2);
    bag.add(m.wood, new THREE.TorusGeometry(1.05, .12, 6, 40), cx, G.h + .03, cz, 0, Math.PI / 2);
    for (let i = 0; i < 12; i++) bag.ball(m.amberLit, .07, cx + Math.cos(i * Math.PI / 6) * 1.05, G.h + .14, cz + Math.sin(i * Math.PI / 6) * 1.05);
    bag.into(o);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), add('#ffb040', { opacity: .16 })); halo.rotation.x = -Math.PI / 2; halo.position.set(cx, G.h + .04, cz); halo.userData.fx = true; o.add(halo);
    kit.anim.push((t, w) => { halo.material.opacity = .12 + .06 * Math.sin(t * 3) + (w.done ? .3 : 0); });
    return o;
  },
  build(kit) {
    zones.length = 0; end.low = 0; end.lit = 0; feet.length = 0;
    const m = mats(), r = rng(1207), floor = ground(kit);
    hall(kit, m, r); minerals(kit, m, r); astronomy(kit, m, r); restore(kit, m, r); diorama(kit, m, r); storage(kit, m, r); friends(kit, m); lamps(kit); cases(kit, m, rng(88));
    grounding(floor);
    beams(kit, SUN); kiji.foot(GROUND); kit.anim.push(() => kiji.follow(kit.group));
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#141c38'); q.addColorStop(.6, '#2c3a60'); q.addColorStop(1, '#141826'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  mood(t, w, env) {
    const b = w.ball; if (!b) return;
    const dt = env.dt || .016, i = place(b), A = AIR[i], k = w.t < .3 || now.high === undefined ? 1 : Math.min(1, dt * 1.6);
    for (const key of ['sun', 'up', 'down', 'haze']) (now[key] ||= A[key].clone()).lerp(A[key], k);
    for (const key of ['sunI', 'fill', 'bloom', 'high', 'out', 'lift', 'shine', 'deep']) now[key] = (now[key] ?? A[key]) + (A[key] - (now[key] ?? A[key])) * k;
    const [lit, dark] = PANE[i];
    now.lit = (now.lit ?? lit) + (lit - (now.lit ?? lit)) * k; now.dark = (now.dark ?? dark) + (dark - (now.dark ?? dark)) * k;
    kiji.light(SUN, now.lit, now.dark + (1 - now.dark) * end.low);
    for (const [g, show] of zones) g.visible = show(b) && !(end.low > .1);
    if (env.sun) { env.sun.color.copy(now.sun); env.sun.intensity = now.sunI; }
    if (env.fill) { env.fill.color.copy(now.up); env.fill.groundColor.copy(now.down); env.fill.intensity = now.fill; }
    if (env.scene) env.scene.environmentIntensity = now.shine;
    if (env.haze) { env.haze.color.copy(now.haze); env.haze.near = 24; env.haze.far = now.deep + (180 - now.deep) * end.low; }
    if (env.bloom) env.bloom.strength = now.bloom;
    const cam = env.camera; if (!cam) return;
    // 締め: 低い所から、クジラと影を見上げる
    end.low += ((w.done && w.checkIndex >= 5 ? 1 : 0) - end.low) * Math.min(1, dt * 1.1);
    if (w.t < .3) end.low = 0;
    const low = end.low, base = (cam.userData.d ??= cam.far - 110), k2 = Math.max(1, Math.min(1.75, 1.05 / cam.aspect)), yaw = Math.atan2(Math.sin(w.yaw || 0), Math.cos(w.yaw || 0));
    const dist = base + now.out + (38 * k2 - base - now.out) * low;
    cam.position.set(1, now.high + (.27 - now.high) * low, 1).setLength(dist).applyAxisAngle(UP, yaw * low);
    cam.lookAt(0, now.lift + (10.2 - now.lift) * low, 0);
    cam.near = Math.max(1, base - 45) * (1 - low) + low; cam.far = now.deep < 99 && low < .1 ? now.deep : base + 130; cam.updateProjectionMatrix();
    if (end.stage) { cam.updateMatrixWorld(); end.stage.parent.updateWorldMatrix(true, false); end.stage.matrix.copy(end.stage.parent.matrixWorld).invert().multiply(cam.matrixWorld); end.stage.matrixWorldNeedsUpdate = true; }
  },
};
