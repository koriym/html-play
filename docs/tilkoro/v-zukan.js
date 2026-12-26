// かたちの図鑑の見た目。石版画の頁: 生成りの紙と漆黒の地に、点と細い線、放射の対称、金と珊瑚と青緑。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, C = 12.5; // 締めの円の中心。対角線 x = z が図版の鏡の線
const INK = '#2b2118', GOLD = '#c9a043', CORAL = '#d9674f', TEAL = '#2f9c97', CREAM = '#efe3c4', NIGHT = '#0c1116';
const V3 = THREE.Vector3;

/* ---------- 石版の線画(canvas) ---------- */
const line = (g, pts, w, col, a = 1) => { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = a; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); g.globalAlpha = 1; };
const ring = (g, x, y, r, w, col, a = 1) => { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.globalAlpha = 1; };
const dot = (g, x, y, r, col, a = 1) => { g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };
const at = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
function stipple(g, q, x, y, r, n, col, a, size) { for (let i = 0; i < n; i++) { const t = Math.sqrt(q()) , u = q() * TAU, k = 0.35 + 0.65 * t; dot(g, x + Math.cos(u) * r * k, y + Math.sin(u) * r * k, size * (0.5 + q()), col, a * (0.4 + 0.6 * q())); } }
// 放射の生き物を1つ。kind 0 放散虫 1 珪藻 2 クラゲ(上から) 3 イソギンチャク
function figure(g, q, x, y, r, kind, col, ac, lw) {
  const n = [8, 12, 8, 16][kind];
  if (kind === 0) {
    ring(g, x, y, r * 0.62, lw * 2.4, col); ring(g, x, y, r * 0.5, lw, col); ring(g, x, y, r * 0.22, lw * 1.6, ac);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; line(g, [at(x, y, a, r * 0.22), at(x, y, a, r)], lw * 1.6, col); line(g, [at(x, y, a - 0.09, r * 0.72), at(x, y, a, r * 0.86), at(x, y, a + 0.09, r * 0.72)], lw, ac); dot(g, ...at(x, y, a, r), lw * 2.2, ac); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < n * 2; i++) ring(g, ...at(x, y, (i + k / 2) / (n * 2) * TAU, r * (0.3 + k * 0.1)), r * 0.04, lw * 0.8, col);
  } else if (kind === 1) {
    for (const [k, w] of [[1, 2.6], [0.94, 0.8], [0.66, 1.4], [0.3, 1.4]]) ring(g, x, y, r * k, lw * w, col);
    for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU; line(g, [at(x, y, a, r * 0.94), at(x, y, a, r)], lw, col); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU, p = []; for (let t = 0; t <= 10; t++) { const s = t / 10; p.push(at(x, y, a + Math.sin(s * Math.PI) * 0.16, r * (0.3 + 0.36 * s))); } line(g, p, lw * 1.4, ac); line(g, p.map((_, t) => at(x, y, a - Math.sin(t / 10 * Math.PI) * 0.16, r * (0.3 + 0.036 * t))), lw * 1.4, ac); for (let k = 0; k < 4; k++) dot(g, ...at(x, y, a + TAU / n / 2, r * (0.71 + k * 0.06)), lw * (1.7 - k * 0.25), col); }
    stipple(g, q, x, y, r * 0.3, 90, col, 0.8, lw * 0.7);
  } else if (kind === 2) {
    ring(g, x, y, r * 0.74, lw * 2.2, col); ring(g, x, y, r * 0.66, lw, ac);
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU; ring(g, ...at(x, y, a, r * 0.74), r * 0.09, lw, col); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU; const p = []; for (let t = 0; t <= 16; t++) p.push(at(x, y, a + Math.sin(t * 0.9) * 0.07, r * (0.74 + t * 0.022))); line(g, p, lw, col, 0.85);
      line(g, [at(x, y, a, 0), at(x, y, a + 0.3, r * 0.36), at(x, y, a, r * 0.5), at(x, y, a - 0.3, r * 0.36), [x, y]], lw * 1.3, ac); }
    stipple(g, q, x, y, r * 0.66, 260, col, 0.55, lw * 0.6);
  } else {
    for (let i = 0; i < n; i++) for (const [k, len, c] of [[0, 1, col], [0.5, 0.7, ac]]) { const a = (i + k) / n * TAU; const p = []; for (let t = 0; t <= 9; t++) p.push(at(x, y, a + Math.sin(t / 9 * 2.4) * 0.13, r * (0.28 + t / 9 * (len - 0.28)))); line(g, p, lw * 2, c); dot(g, ...p[9], lw * 2.4, c); }
    ring(g, x, y, r * 0.28, lw * 2.2, col); stipple(g, q, x, y, r * 0.26, 80, ac, 0.9, lw);
  }
}
const grain = (g, q, s, n, col, a) => { for (let i = 0; i < n; i++) dot(g, q() * s, q() * s, 0.6 + q() * 1.1, col, a * q()); };

// 床の紙。1枚が 4×4 マス
function floorTex(name) {
  return canvasTex(1024, (g, s) => {
    const q = rng(name.length * 331 + name.charCodeAt(0));
    const P = { paper: [CREAM, '#7a6540', INK, CORAL], drop: ['#10161b', '#8a7a52', '#8fd9cf', GOLD], rad: ['#141222', '#6a5a8a', GOLD, '#8fd9cf'], coral: ['#10312f', '#0a1f1f', '#e98a70', '#e9c878'], plate: ['#f3e9cf', '#9a7f4a', '#8a641c', TEAL] }[name];
    const [base, speck, col, ac] = P, paper = name === 'paper' || name === 'plate';
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) { const x = q() * s, y = q() * s, r = 40 + q() * 150, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, paper ? 'rgba(160,122,62,.13)' : 'rgba(120,200,190,.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    grain(g, q, s, 9000, speck, 0.55);
    // 並べた継ぎ目で絵が切れないよう、端をまたぐ図は描かない
    figure(g, q, 512, 512, 330, { paper: 1, drop: 3, rad: 0, coral: 3, plate: 2 }[name], col, ac, name === 'paper' ? 3.2 : 3.8);
    for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) figure(g, q, x, y, 190, name === 'coral' ? 2 : 0, col, ac, 2.4);
    for (const [x, y] of [[512, 0], [512, s], [0, 512], [s, 512]]) { ring(g, x, y, 46, 3, col, 0.8); ring(g, x, y, 30, 1.6, ac); for (let i = 0; i < 8; i++) dot(g, ...at(x, y, i / 8 * TAU, 62), 5, col); }
    g.setLineDash([2, 12]); ring(g, 512, 512, 440, 4, col, 0.7); g.setLineDash([]);
  });
}
// 下に敷く大きな図版。世界の座標で描く。全体が対角線で折り返して同じ
const G0 = -14, GS = 53;
function plateTex() {
  return canvasTex(2048, (g, s) => {
    const k = s / GS, px = (x) => (x - G0) * k, q = rng(77);
    g.fillStyle = CREAM; g.fillRect(0, 0, s, s);
    const blot = (x, z, r, col, a = 1) => { for (const [u, v] of [[x, z], [z, x]]) { const gr = g.createRadialGradient(px(u), px(v), 0, px(u), px(v), r * k); gr.addColorStop(0, col); gr.addColorStop(0.62, col); gr.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(px(u - r), px(v - r), 2 * r * k, 2 * r * k); g.globalAlpha = 1; } };
    blot(1, 17, 11, NIGHT); blot(3, 3, 13, NIGHT); blot(12, -3, 9, '#0f2d2c');
    grain(g, q, s, 26000, '#8a6f42', 0.5);
    // 大きな円の枠と目盛り
    for (const [r, w] of [[19.6, 9], [19.1, 2.5], [8.6, 4], [8.2, 1.6]]) ring(g, px(C), px(C), r * k, w, GOLD);
    for (let i = 0; i < 240; i++) { const a = i / 240 * TAU; line(g, [at(px(C), px(C), a, 19.1 * k), at(px(C), px(C), a, (i % 10 ? 18.75 : 18.3) * k)], i % 10 ? 1.5 : 3, GOLD); }
    for (let i = 0; i < 16; i++) line(g, [at(px(C), px(C), i / 16 * TAU + Math.PI / 4, 3.6 * k), at(px(C), px(C), i / 16 * TAU + Math.PI / 4, 8.2 * k)], 1.4, GOLD, 0.7);
    const both = (x, z, r, kind, col, ac) => { for (const [u, v] of [[x, z], [z, x]]) { ring(g, px(u), px(v), r * k * 1.16, 2, col, 0.6); figure(g, q, px(u), px(v), r * k, kind, col, ac, 2.6); } };
    // 紙の上は墨、黒い地の上は光る線
    both(17, 27.5, 3.1, 1, INK, CORAL); both(8.5, 28, 2.4, 3, INK, TEAL); both(27.5, 27.5, 3.6, 2, INK, CORAL); both(27, 17, 2.6, 0, INK, TEAL);
    both(-5.5, 25, 3, 0, '#8fd9cf', GOLD); both(-7, 14, 3.6, 2, '#e9c878', '#8fd9cf'); both(-5, 3, 3.2, 1, '#8fd9cf', GOLD); both(-6, -6, 4.2, 3, '#e98a70', GOLD);
    both(8, 17, 2.2, 1, INK, TEAL); both(8.2, 8.2, 2, 3, '#e98a70', GOLD); both(17.5, 17.5, 2.3, 0, INK, CORAL); both(5, 34, 2.6, 0, INK, CORAL); both(33, 8, 2.2, 3, INK, CORAL);
    both(C, C, 3.4, 2, '#8a641c', TEAL);
  });
}

/* ---------- 立体 ---------- */
const UP = new V3(0, 1, 0);
function rod(a, b, r0, r1 = r0, seg = 5) {
  const d = new V3().subVectors(b, a), n = d.length(), g = new THREE.CylinderGeometry(r1, r0, n, seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
}
const bead = (p, r, w = 8) => { const g = new THREE.SphereGeometry(r, w, w - 2); g.translate(p.x, p.y, p.z); return g; };
const torus = (r, t, y = 0, seg = 48) => { const g = new THREE.TorusGeometry(r, t, 5, seg); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; };
const mesh = (geos, m) => { const o = new THREE.Mesh(mergeGeometries(geos), m); geos.forEach((x) => x.dispose()); return o; };
const mats = {};
const glow = (name, color, k = 0.55, o = {}) => (mats[name] ||= phys({ color, roughness: 0.3, metalness: 0.2, clearcoat: 1, emissive: lin(color), emissiveIntensity: k, ...o }));
const veil = (name, color, opacity) => (mats[name] ||= new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.2, emissive: lin(color), emissiveIntensity: 0.35, side: THREE.DoubleSide, depthWrite: false }));

// 透ける体と光る縁。正面はほぼ透明で、輪郭だけが明るい
const glass = (name, body, rim, k = 0.85) => (mats[name] ||= (() => {
  const m = new THREE.MeshBasicMaterial({ color: lin(body), transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: lin(rim) };
    sh.vertexShader = 'varying vec3 vN, vV;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vN = normalize(normalMatrix * normal); vV = -mvPosition.xyz;');
    sh.fragmentShader = 'uniform vec3 rimColor; varying vec3 vN, vV;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float e = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6);
      gl_FragColor = vec4(mix(gl_FragColor.rgb, rimColor, e), 0.07 + e * ${k.toFixed(2)});`);
  };
  m.customProgramCacheKey = () => 'glass' + k.toFixed(2);
  return m;
})());
// ガラスの放散虫。殻と核と、先の光る短い針
function radio(r, spikes = 12) {
  const g = new THREE.Group(), pins = [], tips = [], q = new V3();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), glass('body', '#3f8fa6', '#d6fff6')));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 20, 14), glass('core', '#c98b6a', '#ffe2b0', 0.7)));
  for (let i = 0; i < spikes; i++) {
    const y = 1 - (i + 0.5) / spikes * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y); q.set(Math.cos(a) * k, y, Math.sin(a) * k);
    pins.push(rod(q.clone().multiplyScalar(r), q.clone().multiplyScalar(r * 1.34), r * 0.035, 0.004, 4)); tips.push(bead(q.clone().multiplyScalar(r * 1.35), r * 0.035, 6));
  }
  g.add(mesh(pins, glass('pin', '#8fd9cf', '#e8fffa', 0.9)), mesh(tips, glow('tipglow', '#bff6ea', 0.9)));
  return g;
}
// ガラスの骨組みの球。辺と節と、外へ伸びる針
function lattice(r, detail, t, m, spike = 0.28) {
  const ico = new THREE.IcosahedronGeometry(r, detail), p = ico.attributes.position, seen = new Map(), edges = new Set(), pts = [], out = [];
  const idx = (i) => { const v = new V3().fromBufferAttribute(p, i), k = v.toArray().map((x) => x.toFixed(2)).join(); if (!seen.has(k)) { seen.set(k, pts.length); pts.push(v); } return seen.get(k); };
  for (let i = 0; i < p.count; i += 3) { const a = idx(i), b = idx(i + 1), c = idx(i + 2); for (const [u, w] of [[a, b], [b, c], [c, a]]) edges.add(u < w ? u + ',' + w : w + ',' + u); }
  for (const e of edges) { const [a, b] = e.split(',').map(Number); out.push(rod(pts[a], pts[b], t, t, 4)); }
  for (const v of pts) { out.push(bead(v, t * 2.1, 6)); if (spike) out.push(rod(v, v.clone().multiplyScalar(1 + spike), t * 1.3, 0.003, 4)); }
  ico.dispose(); return mesh(out, m);
}
// クラゲの傘。n 本の肋と触手
function medusa(r, n, veilM, ribM) {
  const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 14, 0, TAU, 0, Math.PI * 0.5), veilM); dome.scale.y = 0.7; dome.userData.fx = true; g.add(dome);
  const skin = new THREE.Mesh(dome.geometry, glass('jelly', '#6fc4c8', '#f0fff9', 0.8)); skin.scale.set(1.01, 0.71, 1.01); skin.userData.fx = true; g.add(skin);
  const out = [torus(r, r * 0.035), torus(r * 0.62, r * 0.012, r * 0.55)];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), rib = [], tail = [];
    for (let t = 0; t <= 8; t++) { const u = t / 8 * Math.PI / 2; rib.push(new V3(c * Math.sin(u) * r, Math.cos(u) * r * 0.7, s * Math.sin(u) * r)); }
    for (let t = 0; t <= 12; t++) { const w = Math.sin(t * 0.8) * 0.12 * r * (t / 12); tail.push(new V3(c * (r + w), -t * r * 0.13, s * (r + w))); }
    out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rib), 10, r * (i % 2 ? 0.005 : 0.011), 4), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tail), 16, r * 0.008, 3));
    out.push(bead(new V3(c * r, -0.02, s * r), r * 0.05, 6));
  }
  g.add(mesh(out.map((x) => x.index ? x.toNonIndexed() : x), ribM)); return g;
}
// 枝珊瑚。6回対称で二股に分かれる
function coral(h, m) {
  const out = [];
  const grow = (p, dir, len, t, depth) => {
    const e = p.clone().addScaledVector(dir, len); out.push(rod(p, e, t, t * 0.7, 5));
    if (!depth) { out.push(bead(e, t * 1.3, 6)); return; }
    const side = new V3(-dir.z, 0, dir.x); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize();
    for (const k of [-1, 1]) grow(e, dir.clone().addScaledVector(side, k * 0.55).add(new V3(0, 0.35, 0)).normalize(), len * 0.72, t * 0.7, depth - 1);
  };
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; grow(new V3(), new V3(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55).normalize(), h * 0.4, h * 0.035, 3); }
  return mesh(out, m);
}
function anemone(r, h, tip, body) {
  const g = new THREE.Group(), col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.82, h, 24), body); col.position.y = h / 2; g.add(col);
  const arms = [], tips = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) {
    const a = (i + k / 2) / 14 * TAU, c = Math.cos(a), s = Math.sin(a), q = r * (0.55 - k * 0.22), p = [new V3(c * q, h, s * q), new V3(c * (q + 0.16), h + 0.22 + k * 0.12, s * (q + 0.16)), new V3(c * (q + 0.3 - k * 0.1), h + 0.32 + k * 0.3, s * (q + 0.3 - k * 0.1))];
    arms.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 6, 0.035, 4)); tips.push(bead(p[2], 0.06, 6));
  }
  g.add(mesh(arms, body), mesh(tips, tip)); return g;
}
// 珪藻の皿。面の絵は canvas
function discTex(seed, base, col, ac, kind) {
  return canvasTex(512, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s); const q = rng(seed);
    stipple(g, q, 256, 256, 250, 1400, col, 0.35, 1.6); figure(g, q, 256, 256, 236, kind, col, ac, 3);
    ring(g, 256, 256, 248, 9, ac);
    // 回っていることが分かる1点
    dot(g, 256 + 190, 256, 15, ac);
  });
}

// コースの mat 名と紙の種類
const MATS = { parlor: 'drop', station: 'rad', fair: 'coral', court: 'plate' };


/* ---------- 締めの頁 ---------- */
const PW = 30, PH = 40, PX = 48; // 頁の大きさ(世界の長さ)と 1 あたりの画素
function paintPage(g, trail) {
  const W = PW * PX, H = PH * PX, q = rng(91), X = (u) => W / 2 + u * PX, Y = (v) => H / 2 - v * PX;
  g.fillStyle = '#f1e6c8'; g.fillRect(0, 0, W, H);
  grain(g, q, W, 14000, '#8a6d3c', 0.5);
  for (const [k, w] of [[0.7, 7], [1.05, 2]]) { g.strokeStyle = INK; g.lineWidth = w; g.strokeRect(k * PX, k * PX, W - 2 * k * PX, H - 2 * k * PX); }
  // 1 体。黒地の円に置くものと、紙に墨で描くもの。右を描いて左へ折り返す
  const one = (u, v, r, kind, dark, seed) => {
    for (const side of u ? [1, -1] : [1]) {
      g.save(); g.translate(X(u * side), Y(v)); g.scale(side, 1);
      if (dark) { dot(g, 0, 0, r * PX * 1.12, dark); ring(g, 0, 0, r * PX * 1.12, 4, GOLD); ring(g, 0, 0, r * PX * 1.2, 1.5, INK); }
      figure(g, rng(seed), 0, 0, r * PX, kind, dark ? '#bfeee6' : INK, dark ? '#e9c878' : CORAL, Math.max(1.4, r * 1.1));
      g.restore();
    }
  };
  one(0, 0, 4.6, 0, '#101a2a', 5);
  one(0, 14.6, 3.3, 2, '#14343a', 7); one(0, -14.8, 3, 3, '#3a1c22', 9);
  one(9.7, 9.2, 2.9, 1, '#171430', 11); one(10.2, -9, 2.6, 2, '#10312f', 13);
  one(11.6, 0.2, 2.1, 3, null, 15); one(8.6, 16.6, 1.6, 0, null, 17); one(8.8, -16.4, 1.6, 1, null, 19);
  one(5.4, 8.2, 1.2, 3, null, 21); one(5.4, -7.6, 1.2, 0, null, 23); one(12.4, 4.6, 0.8, 1, null, 25); one(12.4, -3.9, 0.8, 0, null, 27);
  // 通った道と、その鏡。画面の上は世界の (-1,-1) の向き
  const put = (x, z, r, col) => dot(g, X((x - z) * Math.SQRT1_2), Y(-((x - C) + (z - C)) * Math.SQRT1_2 - 0.7), r * PX, col);
  for (const [r, col] of [[0.22, '#f1e6c8'], [0.12, '#d5541e']]) for (const [x, , z] of trail) { put(x, z, r, col); put(z, x, r, col); }
  const end = -0.7; dot(g, X(0), Y(end), 0.75 * PX, '#f6ecd2'); ring(g, X(0), Y(end), 0.75 * PX, 6, GOLD); dot(g, X(0), Y(end), 0.34 * PX, '#d5541e');
}
function pageMesh() {
  const tex = canvasTex(64, () => {}), c = document.createElement('canvas'); c.width = PW * PX; c.height = PH * PX; tex.image = c;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, toneMapped: false }));
  m.renderOrder = 20; m.visible = false; m.userData.fx = true;
  return m;
}

export default {
  ground: -6,
  dust: [0.12, 0.5, '#e8c87a'],
  floor: { main: ['#ffffff', '#fdfbf5'] },
  rail: { color: '#27434a', metalness: 0.55, roughness: 0.28 },
  trim: { color: '#c9a043', metalness: 1, roughness: 0.28 },
  skirt: 0.45,
  // 道の縁。紙はめくれた紙と銅の針、しずくは光るガラス、広間は珊瑚、締めの台は金の輪
  rails(list) {
    const q = rng(77), parts = {}, add = (k, g) => (parts[k] ||= []).push(g.index ? g.toNonIndexed() : g);
    const M = new THREE.Matrix4(), v3 = (a) => new V3(...a);
    for (const e of list) {
      if (Number.isNaN(e.u[0])) continue; // 長さ 0 の縁
      const c = v3(e.c), u = v3(e.u), v = v3(e.v), w = v3(e.w), [len, h] = e.e;
      const P = (a, b, d = 0) => c.clone().addScaledVector(u, a).addScaledVector(v, b).addScaledVector(w, d);
      const x = c.x, y = c.y, z = c.z;
      const kind = y > 5 ? 'coral' : x > 9.5 && x < 15.5 && z > 9.5 && z < 15.5 ? 'gold' : (z < 17.5 && x < 8.5) || (x < 8.5 && z > 18) ? 'sea' : 'paper';
      const slab = (k, b, tall, thick) => { const g = new THREE.BoxGeometry(len * 2, tall, thick); M.makeBasis(u, v, w).setPosition(P(0, b)); g.applyMatrix4(M); add(k, g); };
      const n = Math.max(2, Math.round(len * 2 / 0.55)), along = (i) => -len + (i / n) * len * 2;
      if (kind === 'paper') {
        // 上の端が波打ち、外へ少し反る紙
        const g = new THREE.PlaneGeometry(len * 2, 1, n, 3), p = g.attributes.position, lift = Array.from({ length: n + 1 }, () => q());
        for (let i = 0; i < p.count; i++) { const a = p.getX(i), t = p.getY(i) + 0.5, j = Math.round((a + len) / (len * 2) * n), top = h * (0.55 + lift[j] * 0.7); const at = P(a, -h + t * (h + top), Math.sin(a * 2.3 + x) * 0.14 * t * t); p.setXYZ(i, at.x, at.y, at.z); }
        g.computeVertexNormals(); add('leaf', g);
        for (let i = 0; i < n; i++) { const top = (j) => P(along(j), h * (0.55 + lift[j] * 0.7), Math.sin(along(j) * 2.3 + x) * 0.14); add('ink', rod(top(i), top(i + 1), 0.026, 0.026, 4)); }
        for (const a of len > 1.4 ? [-len, 0, len] : [-len, len]) { add('copper', rod(P(a, -h), P(a, h + 0.24), 0.04, 0.04, 6)); add('copper', bead(P(a, h + 0.3), 0.13, 10)); }
      } else if (kind === 'sea') {
        slab('pane', 0, h * 2, 0.06); add('light', rod(P(-len, h), P(len, h), 0.05, 0.05, 6));
        for (let i = 0; i <= n; i++) add('light', bead(P(along(i), h), i % 3 ? 0.07 : 0.14, 8));
      } else if (kind === 'coral') {
        slab('reef', -h * 0.45, h * 1.1, 0.12);
        for (let i = 0; i <= n; i++) {
          // 枝ごとに高さと曲がる向きを崩して、珊瑚の藪にする
          const col = i % 4 ? 'red' : 'pink';
          let a = P(along(i) + (q() - 0.5) * 0.3, -0.05, (q() - 0.5) * 0.14), r = 0.075;
          for (let k = 0; k < 3; k++, r *= 0.7) {
            const b = a.clone().addScaledVector(v, h * 0.35 + q() * 0.16).addScaledVector(u, (q() - 0.5) * 0.34).addScaledVector(w, (q() - 0.5) * 0.16);
            add(col, rod(a, b, r, r * 0.75, 5)); add(col, bead(b, r * 0.95, 6));
            if (q() < 0.6) { const end = b.clone().addScaledVector(u, (q() - 0.5) * 0.44).addScaledVector(v, q() * 0.14); add(col, rod(b, end, r * 0.6, r * 0.35, 4)); add(col, bead(end, r * 0.55, 6)); }
            a = b;
          }
        }
      } else {
        slab('gilt', -h * 0.4, h * 1.2, 0.1); add('gilt', rod(P(-len, h), P(len, h), 0.07, 0.07, 8));
        for (let i = 0; i <= n; i++) add('gilt', bead(P(along(i), h + 0.1), 0.09, 8));
      }
    }
    const look = {
      leaf: () => phys({ color: '#d8bb84', roughness: 0.85, side: THREE.DoubleSide, emissive: lin('#d8bb84'), emissiveIntensity: 0.12 }),
      ink: () => phys({ color: '#3a2a1a', roughness: 0.7 }),
      copper: () => phys({ color: '#c0653a', metalness: 1, roughness: 0.25 }),
      pane: () => veil('pane', '#6fd6e0', 0.26), light: () => glow('light', '#bff8ff', 1.1),
      reef: () => phys({ color: '#7a3a34', roughness: 0.7 }), red: () => glow('red', '#e5664f', 0.4), pink: () => glow('pink', '#f3a58c', 0.45),
      gilt: () => glow('gilt', '#e0b552', 0.3, { metalness: 0.95 }),
    };
    const g = new THREE.Group();
    for (const [k, geos] of Object.entries(parts)) { const o = mesh(geos, look[k]()); o.castShadow = k !== 'pane'; o.receiveShadow = true; g.add(o); }
    return g;
  },
  mat(name) {
    if (name === 'wall') return phys({ color: '#4a3a66', vertexColors: true, roughness: 0.35, clearcoat: 0.8, emissive: '#1a1430', emissiveIntensity: 0.5 });
    const n = MATS[name] || 'paper', map = floorTex(n);
    return phys({ map, vertexColors: true, roughness: n === 'paper' || n === 'plate' ? 0.85 : 0.62, clearcoat: n === 'drop' || n === 'rad' ? 0.12 : 0, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: n === 'paper' ? 0.06 : n === 'plate' ? 0.14 : 0.3 });
  },
  side(name) {
    const col = { paper: '#8d6f45', drop: '#1b3236', rad: '#2a2444', coral: '#8c4436', plate: '#a8843f' }[MATS[name] || 'paper'];
    return phys({ color: col, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide, emissive: lin(col), emissiveIntensity: 0.12 });
  },
  sky(g, W, H, r) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d9c8a0'); gr.addColorStop(0.5, '#e9dcba'); gr.addColorStop(1, '#b89c6a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const q = rng(5); for (let i = 0; i < 2600; i++) dot(g, q() * W, q() * H, 0.5 + q(), '#7a5f36', 0.3 * q());
    for (let i = 0; i < 9; i++) figure(g, q, q() * W, q() * H, 40 + q() * 90, i % 4, '#a8905f', '#b8977a', 1);
  },
  float(f, kit) {
    const g = new THREE.Group(); g.position.set(f.x + f.w / 2, 0, f.z + f.d / 2);
    const rings = Array.from({ length: 7 }, (_, i) => { const o = new THREE.Mesh(torus(1.5, 0.025), veil('updraft', '#9fe8df', 0.55)); o.userData.fx = true; g.add(o); return o; });
    kit.anim.push((t) => rings.forEach((o, i) => { const k = (t * 0.22 + i / 7) % 1; o.position.y = 1.1 + k * 6.4; o.scale.setScalar(1.25 - k * 0.55 + Math.sin(t * 3 + i) * 0.04); }));
    const m = medusa(2.9, 16, veil('bell', '#7fd8d0', 0.26), glow('rib', '#e9c878', 0.7)); m.position.y = 8.9; g.add(m);
    kit.anim.push((t) => { const k = Math.sin(t * 2.2); m.scale.set(1 - k * 0.07, 1 + k * 0.12, 1 - k * 0.07); m.position.y = 8.9 + k * 0.18; });
    return g;
  },
  mover(m, kit) {
    if (m.type === 'disc') {
      const o = new THREE.Group(), rad = m.z > 13, map = discTex(rad ? 3 : m.z > 8 ? 4 : 9, rad ? '#171430' : m.z > 8 ? '#123a3c' : '#3a1f1a', rad ? GOLD : '#bfeee6', rad ? '#8fd9cf' : '#f0a58c', rad ? 0 : 1);
      const face = new THREE.Mesh(new THREE.CircleGeometry(m.r, 72), phys({ map, roughness: 0.2, clearcoat: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 })); face.rotation.x = -Math.PI / 2; face.receiveShadow = true; o.add(face);
      const rim = [torus(m.r, 0.08, -0.03, 96), torus(m.r * 0.96, 0.04, -0.34, 72)];
      const teeth = rad ? 16 : 24;
      for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU, c = Math.cos(a), s = Math.sin(a); rim.push(rod(new V3(c * m.r, -0.05, s * m.r), new V3(c * (m.r + 0.3), -0.05, s * (m.r + 0.3)), 0.1, 0.02), rod(new V3(c * m.r, -0.03, s * m.r), new V3(c * m.r * 0.96, -0.34, s * m.r * 0.96), 0.035), bead(new V3(c * (m.r + 0.3), -0.05, s * (m.r + 0.3)), 0.05, 6)); }
      o.add(mesh(rim, glow('rim', '#d9b45c', 0.3, { metalness: 0.9 })));
      const under = new THREE.Mesh(new THREE.SphereGeometry(m.r * 0.72, 32, 20), glass('under', '#4f9fb0', '#bff6ea', 0.75)); under.scale.y = 0.5; under.position.y = -0.95; o.add(under);
      o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
      return o;
    }
    if (m.type === 'bump') {
      const o = anemone(m.r, m.tall - 0.25, glow('tip', '#ffd9a0', 0.9), glow('flesh', '#e27258', 0.35));
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 26) * Math.exp(-a * 7) * 0.4 : Math.sin(t * 2 + m.x) * 0.03; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); o.rotation.y = Math.sin(t * 0.6 + m.z) * 0.15; });
      return o;
    }
    return null;
  },
  goal(G, kit) {
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2; g.position.set(cx, G.h + 0.03, cz);
    const out = [torus(1.45, 0.05), torus(1.15, 0.025), torus(0.5, 0.035)];
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; out.push(rod(new V3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5), new V3(Math.cos(a) * (i % 2 ? 1.15 : 1.45), 0, Math.sin(a) * (i % 2 ? 1.15 : 1.45)), 0.02)); }
    g.add(mesh(out, glow('goal', '#f0c868', 0.9)));
    kit.anim.push((t) => { g.rotation.y = t * 0.25; });
    return g;
  },
  check(c) {
    const g = new THREE.Group(), x = c.x + c.w / 2, z = c.z + c.d / 2; g.position.set(x, c.h + 0.02, z);
    const o = mesh([torus(0.55, 0.028), torus(0.34, 0.018), ...Array.from({ length: 8 }, (_, i) => bead(new V3(Math.cos(i / 8 * TAU) * 0.72, 0, Math.sin(i / 8 * TAU) * 0.72), 0.05, 6))], new THREE.MeshStandardMaterial({ color: '#8a6a2a', metalness: 0.8, roughness: 0.3, emissive: lin('#ffcf6a'), emissiveIntensity: 0 }));
    g.add(o); return g;
  },
  build(kit) {
    const { group, anim, world, lv } = kit, q = rng(2025);

    // 下に敷く大きな図版
    const pm = plateTex(), ground = new THREE.Mesh(new THREE.PlaneGeometry(GS, GS), phys({ map: pm, roughness: 0.9, emissive: '#ffffff', emissiveMap: pm, emissiveIntensity: 0.1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(G0 + GS / 2, -3.6, G0 + GS / 2); ground.receiveShadow = true; group.add(ground);
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), phys({ color: '#4a2f1d', roughness: 0.6 })); desk.rotation.x = -Math.PI / 2; desk.position.set(C, -3.9, C); group.add(desk);

    const put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); group.add(o); return o; };
    // 1 紙の上の線画が、玉が近づくと立ち上がる
    const ink = glow('ink', '#3a2c1c', 0.05, { metalness: 0.1 }), gold = glow('gold', '#d4a84a', 0.45, { metalness: 0.9 });
    const rise = [];
    for (const [x, z, y, r, k] of [[18, 17.4, 3, 1.3, 0], [11.5, 26.3, 1.6, 1.2, 1], [26.6, 23, 3, 1.3, 2], [17.5, 26.4, 3, 0.9, 3], [9, 17.2, 1.2, 1.1, 2], [26.4, 17.5, 3, 1.1, 1]]) {
      const o = k === 0 ? lattice(r, 1, 0.03, ink) : k === 1 ? coral(r * 1.7, ink) : k === 2 ? medusa(r, 12, veil('paperbell', '#c9905c', 0.2), gold) : anemone(r * 0.8, 0.5, gold, ink);
      const h = new THREE.Group(); h.add(o); o.position.y = k === 0 ? r : k === 2 ? r * 1.6 : 0; put(h, x, y - 0.4, z); rise.push({ h, x, z, k: 0 });
    }
    anim.push((t, w) => rise.forEach((e) => { const near = Math.hypot(w.ball.x - e.x, w.ball.z - e.z) < 8.5; e.k += ((near ? 1 : 0.04) - e.k) * 0.04; e.h.scale.set(1, Math.max(0.04, e.k), 1); e.h.rotation.y = t * 0.12 + e.x; }));
    // 2 黒い一滴: 光る縁の水滴の輪と、漂う小さな生き物
    const rimGlow = glow('drip', '#8fe6da', 0.9);
    put(mesh([torus(5.4, 0.07, 0, 120), torus(5.8, 0.025, 0, 120)], rimGlow), 3.5, -0.6, 21.5);
    const drift = [];
    for (let i = 0; i < 16; i++) {
      const x = -3 + q() * 12, z = 17 + q() * 11, y = -1.6 + q() * 1.6; if (x > -0.6 && x < 8.6 && z > 18.4 && z < 24.6 && y > -0.2) continue;
      const o = i % 3 === 0 ? medusa(0.35 + q() * 0.25, 8, veil('tiny', '#7fd8d0', 0.3), rimGlow) : i % 3 === 1 ? radio(0.3 + q() * 0.3, 10) : mesh([torus(0.4, 0.03), torus(0.24, 0.02), bead(new V3(), 0.1)], rimGlow);
      put(o, x, y, z); drift.push({ o, x, y, z, p: q() * TAU });
    }
    anim.push((t) => drift.forEach((e) => { e.o.position.set(e.x + Math.sin(t * 0.4 + e.p) * 0.6, e.y + Math.sin(t * 0.9 + e.p) * 0.25, e.z + Math.cos(t * 0.3 + e.p) * 0.6); e.o.rotation.y = t * 0.3 + e.p; e.o.rotation.x = Math.sin(t * 0.5 + e.p) * 0.3; }));
    // 3 放散虫の球。玉は内側を通る。内側の小さい球は逆に回る
    const big = new THREE.Group(), skin = new THREE.Mesh(new THREE.SphereGeometry(5.6, 64, 44), glass('bigshell', '#4f9fc0', '#c8f4ff', 0.6));
    const rings = [0, 1.05, -1.05].map((a) => { const o = mesh([torus(5.6, 0.035, 0, 96)], glow('hoop', '#aee8e0', 0.7)); o.rotation.z = a; return o; });
    const thorns = [], tips = [], q0 = new V3();
    for (let i = 0; i < 34; i++) { const y = 1 - (i + 0.5) / 34 * 1.5, a = i * 2.39996, k = Math.sqrt(Math.max(0, 1 - y * y)); q0.set(Math.cos(a) * k, y, Math.sin(a) * k); thorns.push(rod(q0.clone().multiplyScalar(5.6), q0.clone().multiplyScalar(6.5), 0.07, 0.008, 5)); tips.push(bead(q0.clone().multiplyScalar(6.55), 0.07, 8)); }
    big.add(skin, ...rings, mesh(thorns, glass('thorn', '#8fd9cf', '#e8fffa', 0.9)), mesh(tips, glow('tipglow', '#bff6ea', 0.9))); put(big, 2, 1.6, 14.8);
    const eggs = [[-4.5, 4.2, 11, 1.3], [-5.2, 0.5, 19, 1], [8, -0.5, 14, 0.8]].map(([x, y, z, r]) => put(radio(r, 16), x, y, z));
    anim.push((t) => { big.rotation.y = t * 0.1; eggs.forEach((e, i) => { e.rotation.set(t * 0.1 + i, t * 0.17, 0); }); });
    // 玉の居場所を示す光の輪
    const halo = this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, (g, n) => { const h = n / 2, gr = g.createRadialGradient(h, h, 0, h, h, h); [[0, 0], [0.2, 0], [0.34, 0.9], [0.46, 0.22], [1, 0]].forEach(([k, v]) => gr.addColorStop(k, `rgba(255,238,200,${v})`)); g.fillStyle = gr; g.fillRect(0, 0, n, n); }), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.scale.setScalar(2.6); halo.userData.fx = true; group.add(halo);
    anim.push((t, w) => { halo.position.set(w.ball.x, w.ball.y, w.ball.z); halo.visible = !w.ball.dead; });
    // 締めの図鑑の頁。着いたときに通った道を描き込んで、上に広げる
    this.page = pageMesh(); group.add(this.page); this.painted = false;
    // 4 珪藻の歯車の両脇に、かみ合う飾りの皿
    for (const [x, z, r, w, y, seed] of [[-2.4, 8.6, 1.9, 0.45, 0.2, 11], [6.2, 8, 1.8, -0.4, -0.4, 13], [-2.2, 4.4, 1.4, -0.6, 1.6, 17], [6, 12.4, 1.2, 0.7, 0.6, 19]]) {
      const map = discTex(seed, '#14393a', '#bfeee6', GOLD, 1), o = new THREE.Group();
      const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48), phys({ map, roughness: 0.2, clearcoat: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4 })); f.rotation.x = -Math.PI / 2; o.add(f);
      o.add(mesh([torus(r, 0.06), ...Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return rod(new V3(Math.cos(a) * r, 0, Math.sin(a) * r), new V3(Math.cos(a) * (r + 0.28), 0, Math.sin(a) * (r + 0.28)), 0.09, 0.02); })], gold));
      put(o, x, y, z); anim.push((t) => { o.rotation.y = t * w; });
    }
    // 5 珊瑚の広間。左右対称に並べる
    const red = glow('coral', '#e27258', 0.35), teal = glow('teal', '#3fb8ae', 0.45);
    for (const x of [8, 12.5, 17]) { put(coral(2.6, x === 12.5 ? teal : red), x, 5.2, -2.3); put(coral(1.3, x === 12.5 ? red : teal), x, 5.2, 6.8); }
    for (const x of [10.2, 14.8]) { put(anemone(0.8, 0.8, gold, teal), x, 5.1, -2.1); put(anemone(0.55, 0.5, gold, red), x, 5.2, 6.6); }
    // 高い道を支える柱
    const col = [];
    for (const [x, z] of [[6, 0.3], [9.5, -0.6], [15.5, -0.6], [19, 0.3], [24.6, 0.3], [6, 4.7], [9.5, 5.6], [15.5, 5.6], [19, 4.7], [24.6, 4.7]]) { col.push(rod(new V3(x, -3.6, z), new V3(x, 5.6, z), 0.16, 0.12, 10)); for (const y of [-3.4, 1, 5.4]) col.push(bead(new V3(x, y, z), 0.26, 10)); }
    group.add(mesh(col, glow('pillar', '#a98545', 0.15, { metalness: 0.8 })));
    // 6 下り道の脇の傘と、締めの円を囲む8体
    for (const [x, z, r, y] of [[27, 6, 1.4, 4.5], [27.4, 12, 1, 3], [18.6, 6.6, 0.9, 3.6]]) { const o = put(medusa(r, 12, veil('dawnbell', '#e79a80', 0.3), gold), x, y, z); anim.push((t) => { const k = Math.sin(t * 2 + x); o.scale.set(1 - k * 0.08, 1 + k * 0.14, 1 - k * 0.08); o.position.y = y + k * 0.2; }); }
    const eight = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + Math.PI / 8 + Math.PI / 4, x = C + Math.cos(a) * 6.2, z = C + Math.sin(a) * 6.2;
      if (x > 14 && z > 8 && z < 16) continue;
      const o = i % 2 ? radio(0.75, 14) : medusa(0.8, 8, veil('dawnbell', '#e79a80', 0.3), gold);
      put(o, x, i % 2 ? -0.4 : 0.6, z); eight.push(o);
    }
    // 隠し: 余白のクマムシ、1匹だけ片方に巻いた貝、虫めがね
    const bear = [];
    for (let i = 0; i < 4; i++) { bear.push(bead(new V3(i * 0.22 - 0.33, 0.24, 0), 0.2 - Math.abs(i - 1.5) * 0.02, 10)); for (const s of [-1, 1]) bear.push(rod(new V3(i * 0.22 - 0.33, 0.18, s * 0.12), new V3(i * 0.22 - 0.3, 0, s * 0.26), 0.05, 0.03)); }
    put(mesh(bear, glow('bear', '#e8b7a0', 0.25)), 15.5, 3, 18);
    const shell = [];
    for (let i = 0; i < 40; i++) { const a = i * 0.42, r = 0.55 * Math.exp(-i * 0.065); shell.push(bead(new V3(Math.cos(a) * r, 0.14 + i * 0.006, Math.sin(a) * r), 0.03 + r * 0.28, 8)); }
    put(mesh(shell, glow('shellm', '#e8c8b0', 0.2)), 23.6, 6, 0.8);
    put(mesh([torus(0.55, 0.07), rod(new V3(0.55, 0, 0), new V3(1.4, 0, 0), 0.08, 0.1, 8)], gold), 6.4, 1.08, 23.4);
    const lens = put(new THREE.Mesh(new THREE.CircleGeometry(0.52, 32), veil('lens', '#cfeeff', 0.22)), 6.4, 1.1, 23.4); lens.rotation.x = -Math.PI / 2; lens.userData.fx = true;

    // 鏡の玉と、両方が描く線。通った点は step が w.zk.trail に残す
    const N = 2400, trail = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: lin('#ff8a2a') }), N);
    trail.count = 0; trail.frustumCulled = false; group.add(trail);
    const twin = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), veil('twin', '#ffb45a', 0.3)); twin.userData.fx = true; group.add(twin);
    const dummy = new THREE.Object3D(); let drawn = 0, src = null;
    anim.push((t, w) => {
      const b = w.ball, pts = w.zk?.trail; twin.visible = !b.dead; twin.position.set(b.z, b.y, b.x);
      if (!pts) return;
      if (pts !== src) { src = pts; drawn = 0; }
      if (drawn === pts.length) { trail.count = Math.min(drawn * 2, N); return; }
      for (; drawn < pts.length; drawn++) { const [x, y, z] = pts[drawn]; [[x, z], [z, x]].forEach(([u, v], i) => { dummy.position.set(u, y, v); dummy.updateMatrix(); trail.setMatrixAt((drawn * 2 + i) % N, dummy.matrix); }); }
      trail.count = Math.min(drawn * 2, N); trail.instanceMatrix.needsUpdate = true;
    });
    this.fin = 0; this.moved = false;
  },
  // 場所ごとに光と地の色を変え、着いたら真上へ引いて図版を見せる
  mood(t, w, env) {
    const b = w.ball, { sun, fill, haze, camera, dt, bloom } = env;
    const dark = b.z < 17 && b.x < 6 ? 1 : b.x < 9 && b.z > 17 ? 0.7 : b.y > 5 ? 0.6 : 0;
    this.dark = (this.dark || 0) + (dark - (this.dark || 0)) * Math.min(1, dt * 1.5);
    const k = this.dark;
    sun.intensity = 1.9 - k * 1.1; fill.intensity = 0.25 + k * 0.1; if (bloom) bloom.strength = 0.2 + k * 0.45;
    this.fin = w.done ? Math.min(1, this.fin + dt / 1.8) : Math.max(0, this.fin - dt * 2);
    const f = this.fin * this.fin * (3 - 2 * this.fin);
    haze.near = 5 + f * 60 + 6 * (1 - k) - k * 5; haze.far = 30 + f * 120 + 10 * (1 - k) - k * 13;
    haze.color.copy(this.c0 || (this.c0 = lin('#cdb98c'))).lerp(this.c1 || (this.c1 = lin('#3d7696')), k);
    if (bloom) bloom.strength *= 1 - f;
    this.halo.material.opacity = (0.25 + 0.65 * k) * (1 - f);
    if (f > 0 && !this.painted) { this.painted = true; paintPage(this.page.material.map.image.getContext('2d'), w.zk?.trail || []); this.page.material.map.needsUpdate = true; }
    this.page.visible = f > 0.01; this.page.material.opacity = f * f;
    if (f > 0 || this.moved) {
      this.moved = f > 0;
      // 頁の中心は玉の真上。縦でも横でも全体が入る画角にする
      this.page.position.set(C, b.y + 12, C);
      const d = camera.position.length(), aspect = camera.aspect;
      this.page.updateWorldMatrix(true, false);
      const aim = this.page.getWorldPosition(this.aim || (this.aim = new V3())).add(new V3(-1.2, 0, -1.2)).multiplyScalar(f); // 上の端の帯のぶん下げる
      camera.position.set(1, 0.98, 1).normalize().lerp(new V3(0.001, 1, 0.001).normalize(), f).normalize().multiplyScalar(d).add(aim);
      const half = Math.max(PH / 2 + 2.6, (PW / 2 + 1.5) / aspect), want = 2 * Math.atan(half / d) * 180 / Math.PI;
      camera.fov = 30 + (Math.min(110, want) - 30) * f; camera.far = d + 160; camera.updateProjectionMatrix(); camera.lookAt(aim);
    }
  },
};
