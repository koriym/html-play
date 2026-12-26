// L36「人形の家、扉がひらく」の見た目。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';

const PI = Math.PI, S = Math.SQRT1_2, FH = 3.4, HALF = 1.6, END = 9.2;
const mid = (k) => -3.3 * k, wallD = (k) => mid(k) - HALF - 0.05;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);

// ---- 模様 ----
const pics = {};
const pic = (name, draw, size = 256) => (pics[name] ||= canvasTex(size, (g, s) => draw(g, s, rng(name.length * 313 + name.charCodeAt(0)))));
const fill = (g, s, c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
const tiles = (c1, c2, grout) => (g, s) => { fill(g, s, grout); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) & 1 ? c2 : c1; g.fillRect(i * s / 4 + 2, j * s / 4 + 2, s / 4 - 4, s / 4 - 4); g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(i * s / 4 + s / 8, j * s / 4 + s / 8, s / 14, 0, PI * 2); g.stroke(); } };
const planks = (base, dark) => (g, s, r) => { for (let j = 0; j < 6; j++) { g.fillStyle = base[j % base.length]; g.fillRect(0, j * s / 6, s, s / 6); g.strokeStyle = dark; g.lineWidth = 2; g.strokeRect(-2, j * s / 6, s + 4, s / 6); const x = r() * s; g.beginPath(); g.moveTo(x, j * s / 6); g.lineTo(x, (j + 1) * s / 6); g.stroke(); for (let i = 0; i < 5; i++) { g.lineWidth = 1; g.beginPath(); const y = j * s / 6 + r() * s / 6, x0 = r() * s; g.moveTo(x0, y); g.quadraticCurveTo(x0 + 30, y + 3, x0 + 60, y); g.stroke(); } } };
const parquet = (g, s) => { fill(g, s, '#b97c46'); const q = s / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { g.fillStyle = ['#c98d52', '#a96c3a', '#d69d63', '#b57844'][(k + i * 2 + j) % 4]; if ((i + j) & 1) g.fillRect(i * q + k * q / 4 + 1, j * q + 1, q / 4 - 2, q - 2); else g.fillRect(i * q + 1, j * q + k * q / 4 + 1, q - 2, q / 4 - 2); } };
const stripes = (a, b, c) => (g, s) => { fill(g, s, a); for (let i = 0; i < 4; i++) { g.fillStyle = b; g.fillRect(i * s / 4 + s / 16, 0, s / 10, s); g.fillStyle = c; g.fillRect(i * s / 4 + s / 5, 0, 3, s); } };
const motif = (bg, ink, kind) => (g, s) => {
  fill(g, s, bg); g.fillStyle = g.strokeStyle = ink; g.lineWidth = 3;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const x = (i + (j & 1) * 0.5) * s / 4, y = j * s / 4, q = s / 16;
    if (kind === 'dot') { g.beginPath(); g.arc(x, y, q * 0.45, 0, PI * 2); g.fill(); }
    else if (kind === 'flower') { for (let k = 0; k < 5; k++) { const t = k * PI * 0.4; g.beginPath(); g.arc(x + Math.cos(t) * q * 0.55, y + Math.sin(t) * q * 0.55, q * 0.38, 0, PI * 2); g.fill(); } }
    else if (kind === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const t = k * PI / 5 - PI / 2, e = k & 1 ? q * 0.4 : q; g.lineTo(x + Math.cos(t) * e, y + Math.sin(t) * e); } g.fill(); }
    else if (kind === 'leaf') { g.beginPath(); g.ellipse(x, y, q, q * 0.4, 0.7, 0, PI * 2); g.fill(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + q, y + q, x + q * 0.3, y + q * 2); g.stroke(); }
    else if (kind === 'note') { g.beginPath(); g.ellipse(x, y, q * 0.5, q * 0.35, -0.4, 0, PI * 2); g.fill(); g.beginPath(); g.moveTo(x + q * 0.45, y); g.lineTo(x + q * 0.45, y - q * 1.4); g.quadraticCurveTo(x + q * 1.3, y - q, x + q, y - q * 0.4); g.stroke(); }
    else if (kind === 'drop') { g.beginPath(); g.arc(x, y, q * 0.6, 0, PI * 2); g.stroke(); }
  }
};
const quilt = (g, s, r) => { const c = ['#f2a7a0', '#ffd98a', '#9fd0c4', '#c9b3e6', '#fff1dd', '#8fb8e8']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = c[(i * 3 + j * 5) % 6]; g.fillRect(i * s / 4, j * s / 4, s / 4, s / 4); g.fillStyle = 'rgba(255,255,255,.55)'; if ((i + j) & 1) { g.beginPath(); g.arc(i * s / 4 + s / 8, j * s / 4 + s / 8, s / 20, 0, PI * 2); g.fill(); } g.setLineDash([6, 5]); g.strokeStyle = '#8a5a50'; g.strokeRect(i * s / 4 + 5, j * s / 4 + 5, s / 4 - 10, s / 4 - 10); g.setLineDash([]); } };
const clapboard = (g, s) => { fill(g, s, '#e9a58c'); for (let j = 0; j < 16; j++) { g.fillStyle = 'rgba(120,50,50,.28)'; g.fillRect(0, j * s / 16, s, 3); g.fillStyle = 'rgba(255,240,220,.25)'; g.fillRect(0, j * s / 16 + 3, s, 3); } };

// 部屋ごとの床・壁・縁・灯りの色と、窓の外の時間
const STYLE = {
  hall: { floor: ['pl1', planks(['#d9b27c', '#cda470'], '#9a6c42')], wall: ['wHall', stripes('#f6e2bd', '#e8b98a', '#c9774f')], trim: '#8a4f34', lamp: '#ffd9a0', sky: '#ffd7b0' },
  kitchen: { floor: ['tK', tiles('#f4f8ff', '#5f93cf', '#dfe8f4')], wall: ['wK', tiles('#ffffff', '#cfe3fa', '#86a9d6')], trim: '#3f6fae', lamp: '#f4fbff', sky: '#bfe6ff' },
  dining: { floor: ['par', parquet], wall: ['wD', motif('#b8343c', '#f2c56a', 'dot')], trim: '#6e2f28', lamp: '#ffc46a', sky: '#fff0c4' },
  sewing: { floor: ['pl2', planks(['#c9a0b8', '#bd90ac'], '#7d5a78')], wall: ['wS', motif('#e4d3f4', '#8d6cb8', 'flower')], trim: '#6e528e', lamp: '#f0dcff', sky: '#cfeaff' },
  music: { floor: ['pl3', planks(['#5a3726', '#6a4330'], '#2c170e')], wall: ['wM', motif('#14503f', '#d9b05a', 'note')], trim: '#c99a48', lamp: '#ffdf90', sky: '#27316e' },
  nursery: { floor: ['tN', tiles('#ffe6a8', '#ffcf7e', '#f4dba0')], wall: ['wN', motif('#a9dcf2', '#fff6c8', 'star')], trim: '#e08a4a', lamp: '#fff2b0', sky: '#8ad0ff' },
  bath: { floor: ['tB', tiles('#eafff6', '#8fd9c4', '#c4ecdf')], wall: ['wB', motif('#d6f4ee', '#4fb4ac', 'drop')], trim: '#2f8a86', lamp: '#d8fff6', sky: '#ffe3ee' },
  bed: { floor: ['pl4', planks(['#e6c49a', '#dcb488'], '#a87c54')], wall: ['wR', stripes('#ffd6cc', '#f5a9a4', '#fff5e8')], trim: '#c0616a', lamp: '#ffc8a8', sky: '#232c66' },
  glass: { floor: ['tG', tiles('#cf7a52', '#b9633f', '#e8c8a8')], wall: ['wG', motif('#cdeed0', '#4a9a58', 'leaf')], trim: '#f4f2e6', lamp: '#fff8c8', sky: '#ffcf8a' },
  attic: { floor: ['pl5', planks(['#b98a58', '#a97a4a', '#c39662'], '#6a4426')], wall: ['wA', planks(['#8e6440', '#7e5636'], '#4a2f1c')], trim: '#5a3a22', lamp: '#ffcc78', sky: '#ff9a5a' },
};

// 色あせた部屋は、褪せた桃色か青へ沈める
function fading(m, u, tint) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = u; sh.uniforms.uTint = { value: tint };
    sh.fragmentShader = 'uniform float uLit;uniform vec3 uTint;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      '{float l=dot(outgoingLight,vec3(.3,.59,.11));vec3 f=mix((vec3(l*.4)+.05)*uTint,outgoingLight,.08);outgoingLight=mix(f,outgoingLight*vec3(1.05,1.0,.92),uLit);totalEmissiveRadiance*=1.;}\n#include <opaque_fragment>');
  };
  m.userData.fade = { u, tint };
  return m;
}
const PINK = new THREE.Vector3(1.3, 0.9, 0.9), BLUE = new THREE.Vector3(0.82, 0.98, 1.34);

// 動かない形は材料ごとに1つにまとめる。無地の色は頂点の色にする(描く回数を減らす)
const dyn = (o) => { o.userData.dyn = true; return o; };
const shared = new Map();
function weld(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), bags = new Map(), gone = [], roots = [];
  const walk = (o) => {
    for (const c of o.children) {
      if (c.userData.dyn) { roots.push(c); continue; }
      if (c.isMesh && !Array.isArray(c.material)) {
        const m = c.material, plain = m.isMeshStandardMaterial && !m.map && !m.emissiveMap && !m.transparent && m.emissive.getHex() === 0;
        const metal = m.metalness > 0.4, fd = m.userData.fade;
        let mat = m, key = m.uuid;
        if (plain) {
          key = 'v' + (fd ? fd.u.id : '') + (metal ? 'm' : 'd') + m.side;
          const id = fd ? (fd.u.id ||= Math.random().toString(36).slice(2)) : '';
          key = 'v' + id + (metal ? 'm' : 'd') + m.side;
          if (!shared.has(key)) { const n = std({ vertexColors: true, roughness: metal ? 0.3 : 0.6, metalness: metal ? 0.7 : 0, side: m.side }); shared.set(key, fd ? fading(n, fd.u, fd.tint) : n); }
          mat = shared.get(key);
        }
        const k = key + (c.userData.fx ? 'f' : '') + (c.castShadow ? 's' : '');
        let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a);
        g.applyMatrix4(inv.clone().multiply(c.matrixWorld)); g.clearGroups();
        if (plain) { const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) m.color.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
        (bags.get(k) || bags.set(k, { mat, list: [], c }).get(k)).list.push(g); gone.push(c);
      }
      walk(c);
    }
  };
  walk(root);
  for (const c of gone) { for (const q of [...c.children]) if (q.userData.dyn) c.parent.attach(q); c.removeFromParent(); }
  for (const { mat, list, c } of bags.values()) { const o = new THREE.Mesh(mergeGeometries(list), mat); o.castShadow = c.castShadow; o.receiveShadow = c.receiveShadow; o.userData.fx = c.userData.fx; root.add(o); }
  roots.forEach(weld);
}
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.7 }, o));
const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = shade(new THREE.Mesh(g, m)); o.position.set(x, y, z); p && p.add(o); return o; };
const B = (p, w, h, d, m, x, y, z) => { const o = box(w, h, d, m); o.position.set(x, y, z); p.add(o); return o; };
const C = (p, r0, r1, h, m, x, y, z, n = 18) => { const o = cyl(r0, r1, h, m, n); o.position.set(x, y, z); p.add(o); return o; };
const ball = (p, r, m, x, y, z, n = 14) => mesh(new THREE.SphereGeometry(r, n, Math.max(8, n - 4)), m, x, y, z, p);
const flat = (w, d, u = 2) => { const g = new THREE.PlaneGeometry(w, d, Math.ceil(w * 4), 14); g.rotateX(-PI / 2); const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * w / u, t.getY(i) * d / u); return g; };
const upright = (w, h, u = 2) => { const g = new THREE.PlaneGeometry(w, h); const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * w / u, t.getY(i) * h / u); return g; };

const CLOSE = { in: 0.5, hold: 2.4, out: 0.8 }, CUT = 2.6;
const state = { lit: [], u: [], rooms: [], done: 0, last: 0, base: 0, camK: 0, house: null };

function build({ group, anim, world }) {
  const house = world.stage.house, ROOMS = house.ROOMS, H = new THREE.Group(); H.rotation.y = PI / 4; group.add(H);
  shared.clear(); state.house = house; state.lit = ROOMS.map(() => 0); state.u = ROOMS.map(() => ({ value: 0 })); state.done = 0; state.end = 0; state.base = 0; state.pan = 0; state.camK = 0; state.peek = 0; state.moved = false;
  const plain = {}, P = (c, o) => (plain[c + JSON.stringify(o || '')] ||= std(Object.assign({ color: c }, o)));
  const wood = P('#a86c40', { roughness: 0.55 }), dark = P('#5c3822'), cream = P('#fff2d8'), gold = P('#e8b450', { metalness: 0.7, roughness: 0.3 }), skin = P('#eec39a');
  const bright = [];

  ROOMS.forEach(([name, k, a0, a1], i) => {
    const st = STYLE[name], w = a1 - a0, ac = (a0 + a1) / 2, y = k * FH, md = mid(k), wd = wallD(k), tint = i & 1 ? BLUE : PINK, u = state.u[i], own = {};
    const M = (c, o) => (own[c + JSON.stringify(o || '')] ||= fading(std(Object.assign({ color: c }, o)), u, tint));
    const T = (key, draw, o) => fading(std(Object.assign({ map: pic(key, draw) }, o)), u, tint);
    const R = new THREE.Group(); H.add(R);
    // 床。浴室は湯船の形にくぼみ、裁縫室は引き出しの分だけ欠ける
    const floorMat = T(...st.floor, { roughness: 0.6 }), trim = M(st.trim);
    const parts = name === 'sewing' ? [[a0, house.GAP[0]], [house.GAP[1], a1]] : name === 'music' ? [[a0, -2], [2, a1]] : [[a0, a1]];
    for (const [p0, p1] of parts) {
      const g = flat(p1 - p0, 2 * HALF, 2.2), v = g.attributes.position;
      if (name === 'bath') { for (let n = 0; n < v.count; n++) { const q = Math.hypot(v.getX(n) + (p0 + p1) / 2 - house.TUB.a, v.getZ(n)) / house.TUB.r; v.setY(n, -house.TUB.deep * Math.max(0, 1 - q * q) ** 2); } g.computeVertexNormals(); }
      mesh(g, floorMat, (p0 + p1) / 2, y, md, R);
      B(R, p1 - p0, 0.26, 0.14, trim, (p0 + p1) / 2, y - 0.14, md + HALF + 0.05);
      B(R, p1 - p0, 0.05, 0.16, gold, (p0 + p1) / 2, y - 0.04, md + HALF + 0.06);
    }
    // 奥の壁と、腰板、天井の縁
    const wm = T(...st.wall, { roughness: 0.85 });
    mesh(upright(w, FH, 2), wm, ac, y + FH / 2, wd + 0.04, R);
    B(R, w, 0.5, 0.06, trim, ac, y + 0.25, wd + 0.08); B(R, w, 0.06, 0.1, cream, ac, y + 0.53, wd + 0.1);
    B(R, w, 0.16, 0.2, trim, ac, y + FH - 0.38, wd + 0.12);
    // 部屋の境の柱と、上の飾り
    for (const a of [a0, a1]) { B(R, 0.16, FH, 0.3, trim, a, y + FH / 2, wd + 0.16); const br = mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 12, PI / 2), trim, a + (a === a0 ? 0.62 : -0.62), y + FH - 0.92, wd + 0.3, R); br.rotation.z = a === a0 ? PI / 2 : 0; }
    // 窓
    const glow = std({ color: '#40384a', emissive: lin(st.sky), emissiveIntensity: 0.05, roughness: 0.3 });
    const wins = name === 'attic' ? [] : name === 'glass' ? [a0 + 1.5, a0 + 3.6, a0 + 5.7, a0 + 7.8] : w > 7 ? [a0 + 2, a1 - 2] : [name === 'music' ? a0 + 1.1 : ac];
    for (const wa of wins) {
      const W = name === 'glass' ? 1.8 : 1.15, Ht = name === 'glass' ? 2.2 : 1.25, wy = y + (name === 'glass' ? 1.75 : 1.95);
      mesh(new THREE.PlaneGeometry(W, Ht), glow, wa, wy, wd + 0.07, R);
      for (const s of [-1, 1]) { B(R, W + 0.16, 0.09, 0.1, cream, wa, wy + s * Ht / 2, wd + 0.1); B(R, 0.09, Ht, 0.1, cream, wa + s * W / 2, wy, wd + 0.1); }
      B(R, 0.05, Ht, 0.06, cream, wa, wy, wd + 0.09); B(R, W, 0.05, 0.06, cream, wa, wy + Ht * 0.12, wd + 0.09);
      if (name !== 'glass') for (const s of [-1, 1]) { const c = C(R, 0.08, 0.26, Ht + 0.15, M(['#e2707a', '#5a9ad8', '#f0b050'][i % 3]), wa + s * (W / 2 + 0.16), wy - 0.05, wd + 0.18, 8); c.scale.z = 0.4; }
    }
    // 灯り
    const shadeM = std({ color: '#d8c8b8', emissive: lin(st.lamp), emissiveIntensity: 0.05, side: THREE.DoubleSide });
    const lx = ac + (name === 'dining' ? 0 : w > 7 ? 0 : w * 0.28);
    C(R, 0.02, 0.02, 0.45, dark, lx, y + FH - 0.65, wd + 0.55, 6); C(R, 0.14, 0.36, 0.3, shadeM, lx, y + FH - 0.98, wd + 0.55, 14);
    const pool = new THREE.MeshBasicMaterial({ map: pic('pool', (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); fill(g, s, q); }, 128), color: st.lamp, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
    for (const [pw, ph, px, py, pz, rx] of [[Math.min(w, 6), 3, lx, y + 0.03, md, -PI / 2], [3.4, 2.8, lx, y + 1.9, wd + 0.12, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), pool); m.position.set(px, py, pz); m.rotation.x = rx; m.userData.fx = true; R.add(m); }
    bright.push({ glow, shadeM, pool });

    furnish(name, { R, M, T, y, wd, md, a0, a1, ac, anim, i, house, cream, gold, wood, dark, skin, P });
  });

  // 乗り口の張り出しと、定規の橋
  {
    const tin = std({ color: '#e8b450', metalness: 0.6, roughness: 0.35 });
    for (const [s, k] of [[1, 0], [1, 1], [-1, 1], [-1, 2]]) B(H, 0.45, 0.1, 2 * HALF, tin, s * (END + 0.22), k * FH - 0.055, mid(k));
    const [g0, g1] = house.GAP, w = g1 - g0;
    B(H, w + 0.3, 0.09, HALF - 0.15, std({ color: '#ffd860', roughness: 0.4 }), (g0 + g1) / 2, FH - 0.055, mid(1) + (0.15 + HALF) / 2);
    B(H, w + 0.3, 0.09, HALF - 0.6, std({ color: '#ffd860', roughness: 0.4 }), (g0 + g1) / 2, FH - 0.055, mid(1) - (0.6 + HALF) / 2);
    for (let x = 0; x <= w + 0.01; x += 0.16) B(H, 0.02, 0.008, Math.round(x / 0.16) % 5 ? 0.16 : 0.34, std({ color: '#5a3418' }), g0 + x, FH - 0.008, mid(1) + 0.17 + (Math.round(x / 0.16) % 5 ? 0.08 : 0.17));
  }

  // 鍵盤の床。玉の下の鍵が沈む
  {
    const y = FH, md = mid(1), u = state.u[4], white = fading(std({ color: '#fbf6ea', roughness: 0.3 }), u, PINK), black = fading(std({ color: '#26202a', roughness: 0.3 }), u, PINK), keys = [];
    for (let i = 0; i < 12; i++) {
      const a = -2 + (i + 0.5) / 3, k = dyn(B(H, 0.3, 0.2, 2 * HALF, white, a, y - 0.11, md)); keys.push({ a, k, y: y - 0.11 });
      if (![2, 6, 9, 11].includes(i)) keys.push({ a: a + 0.17, k: dyn(B(H, 0.18, 0.08, 1.1, black, a + 0.17, y - 0.03, md - 1)), y: y - 0.03 });
    }
    B(H, 4, 0.26, 0.14, fading(std({ color: '#c99a48' }), u, PINK), 0, y - 0.3, md + HALF + 0.05);
    anim.push((t, w) => { const b = w.ball, a = (b.x - b.z) * S, on = Math.abs(b.y - 0.3 - y) < 0.4; for (const q of keys) q.k.position.y = q.y - (on ? 0.09 * Math.max(0, 1 - Math.abs(q.a - a) / 0.45) : 0); });
  }

  // 家の外側。段になった側板と土台
  const side = std({ map: pic('clap', clapboard), roughness: 0.75 }), roofM = std({ color: '#7a3c52', roughness: 0.6 }), roofM2 = P('#93495e');
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const h = k * FH + 1.3;
    B(H, 0.3, h, 3.3, side, s * (END + 0.3), k * FH - 0.05 - h / 2, mid(k));
    B(H, 0.44, 0.16, 3.36, cream, s * (END + 0.3), k * FH - 0.1, mid(k));
    B(H, 0.26, FH, 0.26, cream, s * (END + 0.28), k * FH + FH / 2, wallD(k) + 0.16);
  }
  B(H, 2 * END + 1.2, 0.9, 3.5, P('#6a3c34'), 0, -0.85, 0.1);
  for (let a = -9; a <= 9; a += 1.5) B(H, 0.9, 0.5, 0.08, P('#c98a5a'), a, -0.8, HALF + 0.3);
  // 端の低い柵(玉が落ちない所)
  for (const [a, k] of [[-END, 0], [END, 2], [-END, 3], [END, 3]]) { const s = Math.sign(a); B(H, 0.1, 0.08, 3.1, cream, a + s * 0.05, k * FH + 0.62, mid(k)); for (let e = -1.4; e <= 1.4; e += 0.4) C(H, 0.05, 0.06, 0.6, cream, a + s * 0.05, k * FH + 0.32, mid(k) + e, 7); }

  // 屋根。左右二枚のふたが開く
  const eave = 4 * FH, gd = wallD(3), flaps = [];
  for (const s of [-1, 1]) {
    const f = dyn(new THREE.Group()); f.position.set(s * (END + 0.5), eave, gd + 0.1); H.add(f); flaps.push({ f, s });
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-s * (END + 0.5), 0); sh.lineTo(-s * (END + 0.5), 3.7); sh.closePath();
    mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), side, 0, 0, -0.1, f);
    const len = Math.hypot(END + 0.5, 3.7), rake = Math.atan2(3.7, END + 0.5);
    for (let j = 0; j < 3; j++) { const t = B(f, len + 0.3, 0.24, 0.7 - j * 0.14, j & 1 ? roofM2 : roofM, -s * (END + 0.5) / 2, 1.85 + 0.1 + j * 0.22, 0.14); t.rotation.z = -s * rake; }
    B(f, END + 0.6, 0.22, 0.4, cream, -s * (END + 0.5) / 2, 0, 0.14);
    const ring = mesh(new THREE.TorusGeometry(0.62, 0.11, 10, 28), cream, -s * (END - 1.9), 1.3, 0.14, f);
    mesh(new THREE.CircleGeometry(0.6, 28), std({ color: '#ffd0a0', emissive: lin('#ffa050'), emissiveIntensity: 0.9 }), ring.position.x, 1.3, 0.12, f);
  }
  // 梁
  for (const a of [-8, -4, 0, 4, 8]) { B(H, 0.2, FH, 0.2, P('#6e4a2c'), a, 3 * FH + FH / 2, gd + 0.22); const q = B(H, 0.18, 0.18, 2.6, P('#6e4a2c'), a, eave - 0.3, mid(3) - 0.4); q.rotation.x = 0.12; }

  // 開いた屋根の上の夕日
  const sunM = new THREE.MeshBasicMaterial({ map: pic('sunset', (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,244,200,1)'); q.addColorStop(0.35, 'rgba(255,170,90,.95)'); q.addColorStop(1, 'rgba(255,110,110,0)'); fill(g, s, q); }), transparent: true, depthWrite: false, opacity: 0 });
  const sun = dyn(new THREE.Mesh(new THREE.PlaneGeometry(22, 16), sunM)); sun.position.set(2, eave + 3, gd - 4); sun.userData.fx = true; H.add(sun);
  anim.push(() => {
    const k = ease(state.done);
    for (const { f, s } of flaps) f.rotation.z = -s * k * 1.75;
    sunM.opacity = k; sun.visible = k > 0.01;
  });

  // 開いた正面の扉
  const doorTex = pic('door', (g, s) => { clapboard(g, s); g.strokeStyle = '#fff2d8'; g.lineWidth = 14; g.strokeRect(8, 8, s - 16, s - 16); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const x = s * (0.16 + i * 0.42), y = s * (0.08 + j * 0.23); g.fillStyle = '#fff2d8'; g.fillRect(x - 8, y - 8, s * 0.26 + 16, s * 0.14 + 16); g.fillStyle = '#3e3654'; g.fillRect(x, y, s * 0.26, s * 0.14); g.fillStyle = '#fff2d8'; g.fillRect(x + s * 0.125, y, 6, s * 0.14); g.fillRect(x, y + s * 0.065, s * 0.26, 5); g.fillStyle = '#e2707a'; g.fillRect(x - 6, y + s * 0.15, s * 0.26 + 12, 12); } }, 512);
  const lampTex = pic('doorlight', (g, s) => { fill(g, s, '#000'); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { g.fillStyle = '#ffc870'; const x = s * (0.16 + i * 0.42), y = s * (0.08 + j * 0.23); g.fillRect(x, y, s * 0.12, s * 0.06); g.fillRect(x + s * 0.14, y, s * 0.12, s * 0.06); g.fillRect(x, y + s * 0.08, s * 0.12, s * 0.06); g.fillRect(x + s * 0.14, y + s * 0.08, s * 0.12, s * 0.06); } }, 512);
  const doorM = std({ map: doorTex, emissive: lin('#fff'), emissiveMap: lampTex, emissiveIntensity: 0, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const d = new THREE.Group(); d.position.set(s * (END + 2.6), -1.3, -6); d.rotation.y = -s * 0.75; H.add(d);
    B(d, 5, 15.5, 0.3, P('#b0604e'), s * 2.5, 7.75, -0.2);
    mesh(new THREE.PlaneGeometry(5, 15.5), doorM, s * 2.5, 7.75, -0.03, d);
    for (const y of [2, 8, 13]) C(d, 0.14, 0.14, 0.9, gold, 0, y, 0, 8);
    ball(d, 0.26, gold, s * 4.5, 7, 0.15);
  }

  // 屋根裏
  const fl = std({ map: pic('attfloor', planks(['#7a5638', '#6c4a30', '#84603e'], '#3a2416')), roughness: 0.9 });
  mesh(flat(70, 60, 5), fl, 0, -1.32, -8, H);
  const back = std({ map: pic('boards', planks(['#8e6a50', '#7c5a44', '#96725a'], '#2e1c14')), color: '#b89a90', roughness: 1 });
  // トランク、帽子箱、本、大きな糸巻き
  for (const [a, d, w, h, c] of [[-15.5, -3, 3.6, 2.2, '#4f6a72'], [16, -10, 4, 2.6, '#8a4a3a'], [-17, -12, 3, 3.4, '#6a5a80']]) { B(H, w, h, 2.4, P(c), a, -1.3 + h / 2, d); B(H, w + 0.1, 0.2, 2.5, P('#d0a060'), a, -1.3 + h * 0.75, d); for (const s of [-1, 1]) B(H, 0.25, h + 0.05, 2.5, dark, a + s * w * 0.3, -1.3 + h / 2, d); }
  for (let j = 0; j < 5; j++) { const q = B(H, 3 - j * 0.2, 0.45, 2.2, P(['#b8463c', '#3c6a9a', '#d8a048', '#4a8a5a', '#8a5a98'][j]), 15, -1.05 + j * 0.46, 0.5); q.rotation.y = j * 0.23 - 0.4; }
  for (const [a, d, c] of [[-14, 3, '#e2707a'], [14, 4, '#5ab0c0'], [-19, -5, '#f0c050']]) { C(H, 0.7, 0.7, 1.5, P(c), a, -0.4, d, 24); for (const s of [-1, 1]) C(H, 1, 1, 0.24, wood, a, -0.4 + s * 0.86, d, 24); }

  // 手前の床にちらばったボタン、切手、指ぬき、ビー玉
  {
    const q = rng(77), cs = ['#e8606a', '#4aa0d8', '#f0c050', '#60b878', '#b080d0', '#f8e8d0'].map((c) => P(c, { roughness: 0.35 })), stampM = [0, 1, 2].map((k) => std({ map: pic('st' + (k + 1), (g, s) => { fill(g, s, '#fff8ea'); g.fillStyle = ['#8fd0e8', '#f4b0a0', '#f6d08a'][k]; g.fillRect(24, 24, s - 48, s - 48); g.fillStyle = '#6ab06a'; g.beginPath(); g.arc(s * 0.35, s * 0.9, s * 0.35, 0, PI * 2); g.fill(); }) }));
    for (let i = 0; i < 46; i++) {
      const a = -17 + (i % 12) * 3 + q() * 2.4, d = 4 + Math.floor(i / 12) * 3.4 + q() * 2.6, c = cs[i % 6], kind = i % 5;
      if (kind < 2) { const r = 0.45 + q() * 0.55; C(H, r, r, 0.2, c, a, -1.21, d, 24); const t = mesh(new THREE.TorusGeometry(r * 0.78, 0.07, 6, 24), c, a, -1.11, d, H); t.rotation.x = PI / 2; for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(H, r * 0.1, r * 0.1, 0.02, dark, a + dx * r * 0.2, -1.1, d + dz * r * 0.2, 8); }
      else if (kind === 2) { const s = mesh(flat(1.5, 1.9, 1), stampM[i % 3], a, -1.29 + i * 0.0006, d, H); s.rotation.y = q() * 3; }
      else if (kind === 3) { C(H, 0.34, 0.46, 0.85, P('#cfd4dc', { metalness: 0.8, roughness: 0.3 }), a, -0.88, d, 18); mesh(new THREE.TorusGeometry(0.46, 0.06, 6, 24), gold, a, -1.25, d, H).rotation.x = PI / 2; }
      else ball(H, 0.3 + q() * 0.2, c, a, -0.95, d, 18);
    }
    const rug = mesh(new THREE.CircleGeometry(5, 48), std({ map: pic('rug', (g, s) => { ['#b8505a', '#f0d0a0', '#4a7a9a', '#f0d0a0', '#b8505a', '#e8b070'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(s / 2, s / 2, s / 2 * (1 - k * 0.14), 0, PI * 2); g.fill(); }); }) }), 0, -1.305, 9, H); rug.rotation.x = -PI / 2; rug.scale.y = 0.6;
  }

  attic(H, P, { wood, dark, gold, cream, back });

  weld(H);
  state.V = endRoom(group, anim, P);

  // 灯り
  anim.push((t, w) => {
    if (w.t < state.last) { state.lit.fill(0); state.u.forEach((u) => { u.value = 0; }); state.done = 0; }
    const dt = clamp(w.t - state.last, 0, 0.1); state.last = w.t;
    state.done = w.done ? clamp(state.done + dt / 3.2) : 0;
    ROOMS.forEach((_, i) => {
      const on = state.lit[i] || w.done, v = state.u[i].value = on ? clamp(Math.max(state.u[i].value + dt / 0.7, state.lit[i] ? (w.t - state.lit[i]) / 0.7 : 0)) : 0, q = bright[i];
      q.glow.emissiveIntensity = 0.06 + v * 0.75 + state.done * 0.6; q.shadeM.emissiveIntensity = 0.05 + v * 1.6; q.pool.opacity = v * 0.24;
    });
    doorM.emissiveIntensity = ease(state.done) * 1.6;
  });
}

// ---- 人形 ----
function doll(p, M, x, y, z, k, dress, hair, live, anim, phase) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); p.add(g);
  if (k > 0.3) dyn(g);
  const skin = M('#f0c8a0'), d = M(dress), h = M(hair), eye = M('#3a2620');
  for (const s of [-1, 1]) C(g, 0.06, 0.07, 0.3, skin, s * 0.11, 0.15, 0, 8);
  C(g, 0.13, 0.3, 0.55, d, 0, 0.55, 0, 16); C(g, 0.15, 0.13, 0.12, M('#fff6e4'), 0, 0.84, 0, 12);
  const head = new THREE.Group(); head.position.y = 1.08; g.add(head);
  ball(head, 0.21, skin, 0, 0, 0); mesh(new THREE.SphereGeometry(0.23, 14, 8, 0, PI * 2, 0, PI * 0.5), h, 0, 0.02, -0.015, head).rotation.x = -0.35;
  for (const s of [-1, 1]) { ball(head, 0.027, eye, s * 0.075, -0.01, 0.198, 8); ball(head, 0.035, M('#f0948a'), s * 0.12, -0.07, 0.165, 8).scale.z = 0.4; }
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.15, 0.78, 0); g.add(a); C(a, 0.045, 0.05, 0.4, d, 0, -0.18, 0, 8); ball(a, 0.06, skin, 0, -0.4, 0, 8); a.rotation.z = s * 0.35; if (s > 0 && k > 0.3) dyn(a); return a; });
  if (k <= 0.3) return g;
  g.traverse((o) => { o.castShadow = false; });
  anim.push((t, w) => {
    if (!state.lit[live] && !w.done) return;
    const q = t * 3 + phase;
    g.position.y = y + Math.abs(Math.sin(q)) * 0.07; g.rotation.z = Math.sin(q * 0.5) * 0.07;
    arms[1].rotation.z = 2.3 + Math.sin(q * 2) * 0.4;
  });
  return g;
}

// ---- 部屋の中身 ----
function furnish(name, { R, M, T, y, wd, md, a0, a1, ac, anim, i, house, cream, gold, wood, dark, skin, P }) {
  const z = wd + 0.45, D = (x, k, dress, hair, ph, dz = 0, dy = 0) => doll(R, M, x, y + dy, z + dz, k, dress, hair, i, anim, ph);
  const live = (f) => anim.push((t, w) => f(state.lit[i] || w.done ? t : 0, state.u[i].value));
  const table = (x, w, h, c) => { B(R, w, 0.12, 0.7, M(c), x, y + h, z); for (const s of [-1, 1]) for (const e of [-1, 1]) C(R, 0.05, 0.035, h, M(c), x + s * (w / 2 - 0.12), y + h / 2, z + e * 0.25, 8); };
  const frame = (x, yy, key, draw) => { B(R, 0.86, 0.96, 0.06, gold, x, y + yy, wd + 0.12); mesh(new THREE.PlaneGeometry(0.72, 0.82), T(key, draw), x, y + yy, wd + 0.16, R); };
  const stamp = (sky, hill) => (g, s) => { fill(g, s, '#fff8ea'); g.fillStyle = sky; g.fillRect(24, 24, s - 48, s - 48); g.fillStyle = hill; g.beginPath(); g.arc(s * 0.35, s * 0.95, s * 0.4, 0, PI * 2); g.fill(); g.fillStyle = '#ffd45a'; g.beginPath(); g.arc(s * 0.68, s * 0.34, s * 0.1, 0, PI * 2); g.fill(); g.fillStyle = '#c8b8a0'; for (let k = 0; k < 12; k++) for (const [x, yy] of [[k * s / 11, 0], [k * s / 11, s], [0, k * s / 11], [s, k * s / 11]]) { g.beginPath(); g.arc(x, yy, 9, 0, PI * 2); g.fill(); } };
  if (name === 'hall') {
    // 柱時計と帽子かけ、切手の肖像
    B(R, 0.7, 2.2, 0.45, M('#8a4a2a'), -3.9, y + 1.1, z - 0.15); const dial = mesh(new THREE.CircleGeometry(0.26, 24), M('#fff4dc'), -3.9, y + 1.8, z + 0.09, R); B(dial, 0.03, 0.2, 0.02, dark, 0, 0.08, 0.01); B(dial, 0.14, 0.03, 0.02, dark, 0.06, 0, 0.01);
    const pend = dyn(new THREE.Group()); pend.position.set(-3.9, y + 1.4, z + 0.1); R.add(pend); C(pend, 0.015, 0.015, 0.6, gold, 0, -0.3, 0, 6); ball(pend, 0.11, gold, 0, -0.62, 0).scale.z = 0.3;
    live((t) => { pend.rotation.z = Math.sin(t * 3.1) * 0.28; });
    frame(-6.2, 1.55, 'st1', stamp('#8fd0e8', '#6ab06a')); frame(-7.3, 2.1, 'st2', stamp('#f4b0a0', '#7a8ac8'));
    D(-5.1, 1, '#3f7ac0', '#5a3418', 0); D(-4.5, 0.65, '#f0a030', '#c87830', 2);
    C(R, 0.05, 0.05, 1.7, wood, -8.7, y + 0.85, z - 0.2, 8); ball(R, 0.24, M('#d84a58'), -8.7, y + 1.75, z - 0.2).scale.y = 0.6;
  } else if (name === 'kitchen') {
    // かまどと湯わかし
    B(R, 1.5, 0.85, 0.7, M('#3c4a66'), -1.9, y + 0.43, z - 0.1); B(R, 0.55, 0.4, 0.04, P('#ff9a48', { emissive: lin('#d85a18'), emissiveIntensity: 0.6 }), -2.2, y + 0.38, z + 0.26);
    const kettle = new THREE.Group(); kettle.position.set(-1.75, y + 0.86, z - 0.05); R.add(kettle);
    ball(kettle, 0.33, M('#e8604a', { roughness: 0.25 }), 0, 0.25, 0, 20).scale.y = 0.8; C(kettle, 0.09, 0.09, 0.08, gold, 0, 0.55, 0); const sp = C(kettle, 0.04, 0.09, 0.4, M('#e8604a'), 0.36, 0.34, 0, 8); sp.rotation.z = -0.9; mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 20, PI), dark, 0, 0.48, 0, kettle);
    const steam = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })); m.userData.fx = true; dyn(m); R.add(m); return m; });
    live((t, v) => steam.forEach((m, k) => { const q = (t * 0.6 + k / 4) % 1; m.position.set(-1.2 + q * 0.35 + Math.sin(q * 7) * 0.08, y + 1.35 + q * 1.1, z); m.scale.setScalar(0.4 + q * 1.2); m.material.opacity = v * (1 - q) * 0.6; }));
    for (const yy of [1.5, 2.3]) { B(R, 1.6, 0.08, 0.35, wood, 1.8, y + yy, wd + 0.25); for (let k = 0; k < 4; k++) { C(R, 0.14, 0.1, 0.22, M(['#5f93cf', '#ffffff', '#e8604a', '#f0c050'][(k + (yy > 2)) % 4]), 1.2 + k * 0.4, y + yy + 0.16, wd + 0.27, 14); mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), cream, 1.34 + k * 0.4, y + yy + 0.17, wd + 0.27, R); } }
    D(-0.5, 1, '#e8706a', '#6a3a1a', 1); table(1.7, 1.5, 0.7, '#e8c090'); ball(R, 0.24, M('#e8a050'), 1.4, y + 0.9, z).scale.y = 0.55; D(2.5, 0.6, '#60a060', '#2a1a14', 3, 0.1);
  } else if (name === 'dining') {
    table(5.8, 2.6, 0.85, '#7a3e28'); B(R, 1.2, 0.02, 0.74, cream, 5.8, y + 0.93, z);
    for (const x of [4.9, 5.8, 6.7]) { C(R, 0.2, 0.2, 0.03, M('#fff'), x, y + 0.95, z + 0.1); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(R, 0.025, 0.025, 0.02, dark, x + dx * 0.05, y + 0.97, z + 0.1 + dz * 0.05, 6); }
    C(R, 0.04, 0.07, 0.4, gold, 5.3, y + 1.12, z); C(R, 0.04, 0.07, 0.4, gold, 6.3, y + 1.12, z);
    const fire = [5.3, 6.3].map((x) => dyn(ball(R, 0.07, P('#ffd070', { emissive: lin('#ffb030'), emissiveIntensity: 2 }), x, y + 1.4, z))); live((t, v) => fire.forEach((f, k) => { f.visible = v > 0.3; f.scale.set(0.8, 1.4 + Math.sin(t * 11 + k) * 0.25, 0.8); }));
    D(4, 0.95, '#2f6a8a', '#8a8a92', 2.2); D(7.6, 1, '#7a4a9a', '#4a2a18', 4); D(8.55, 0.6, '#f0b040', '#c07030', 5);
    frame(8, 2.2, 'st3', stamp('#f6d08a', '#c85a48'));
  } else if (name === 'sewing') {
    // 糸巻きの棚、指ぬき、巻き尺、はさみ
    B(R, 2.2, 0.09, 0.45, wood, 7.6, y + 1.05, wd + 0.3);
    ['#e85a6a', '#4aa0d8', '#f0b830', '#60b878', '#a068c8'].forEach((c, k) => { const x = 6.75 + k * 0.43; C(R, 0.13, 0.13, 0.32, M(c), x, y + 1.3, wd + 0.3, 14); for (const s of [-1, 1]) C(R, 0.18, 0.18, 0.05, M('#d8a878'), x, y + 1.3 + s * 0.18, wd + 0.3, 14); });
    table(7.5, 1.9, 0.7, '#8a5a8a'); const wheel = mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 24), dark, 8.1, y + 1.05, z, R); dyn(wheel); B(wheel, 0.5, 0.03, 0.03, dark, 0, 0, 0); B(wheel, 0.03, 0.5, 0.03, dark, 0, 0, 0); B(R, 0.8, 0.22, 0.3, M('#2a2a3a'), 7.6, y + 1.0, z);
    live((t) => { wheel.rotation.z = t * 5; });
    D(6.5, 0.95, '#48a0a0', '#9a9aa0', 1.5); D(4.1, 0.75, '#e07890', '#3a2414', 3.5);
    for (let k = 0; k < 3; k++) { const x = 3.6 + k * 0.6; B(R, 0.55, 1.2 - k * 0.3, 0.4, M(['#c87858', '#d89868', '#e8b878'][k]), x, y + (1.2 - k * 0.3) / 2, z - 0.25); ball(R, 0.05, gold, x, y + 0.45, z - 0.03, 8); }
  } else if (name === 'music') {
    pianist(R, M, T, y, z, anim, i);
    // 茶道具の小卓
    table(-2.45, 0.9, 0.72, '#7a4a2a');
    ball(R, 0.2, M('#f4f0e8', { roughness: 0.15 }), -2.55, y + 0.95, z, 18).scale.y = 0.85; const sp = C(R, 0.025, 0.05, 0.24, cream, -2.34, y + 0.99, z, 8); sp.rotation.z = -0.8; ball(R, 0.04, gold, -2.55, y + 1.14, z, 8);
    C(R, 0.13, 0.09, 0.02, cream, -2.18, y + 0.79, z + 0.22, 20); C(R, 0.085, 0.06, 0.11, M('#e8707a'), -2.18, y + 0.855, z + 0.22, 18); mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), cream, -2.08, y + 0.86, z + 0.22, R);
    const fig = D(2.4, 1, '#3a3a6a', '#2a1a10', 2); const violin = ball(fig, 0.17, M('#b8602a'), -0.22, 0.82, 0.22); violin.scale.set(1, 0.6, 0.35); B(violin, 0.5, 0.06, 0.1, dark, 0.28, 0, 0);
    const notes = [0, 1, 2, 3, 4].map((k) => { const n = dyn(new THREE.Group()), m = P('#ffe28a', { emissive: lin('#c8901a'), emissiveIntensity: 1 }); ball(n, 0.1, m, 0, 0, 0, 10).scale.set(1.2, 0.85, 0.6); B(n, 0.025, 0.38, 0.025, m, 0.1, 0.19, 0); B(n, 0.14, 0.05, 0.025, m, 0.15, 0.36, 0); R.add(n); return n; });
    live((t, v) => notes.forEach((n, k) => { const q = (t * 0.3 + k / 5) % 1; n.visible = v > 0.5; n.position.set(-0.6 + k * 0.6 + Math.sin(q * 6) * 0.2, y + 1.6 + q * 1.3, z); n.scale.setScalar(Math.sin(q * PI)); }));
  } else if (name === 'nursery') {
    // 人形の家の中の、小さな人形の家
    table(-6, 2.1, 0.5, '#e0905a');
    const h = new THREE.Group(); h.position.set(-6, y + 0.56, z); R.add(h);
    B(h, 1.6, 1.5, 0.08, M('#f8e0c0'), 0, 0.75, -0.3); for (const s of [-1, 1]) B(h, 0.07, 1.5, 0.55, M('#e07a6a'), s * 0.8, 0.75, -0.05);
    for (let j = 0; j < 4; j++) B(h, 1.6, 0.05, 0.55, M('#8a4a34'), 0, j * 0.5, -0.05);
    const roof = mesh(new THREE.ConeGeometry(1.2, 0.65, 4), M('#7a3c52'), 0, 1.84, -0.05, h); roof.rotation.y = PI / 4; roof.scale.z = 0.4;
    const tiny = [0, 1, 2].map((j) => std({ color: ['#c8d8f0', '#f0c8c0', '#d0e8c8'][j], emissive: lin(['#ffd890', '#ffb8a0', '#c8f0ff'][j]), emissiveIntensity: 0 })); for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { mesh(new THREE.PlaneGeometry(0.46, 0.42), tiny[(j + k) % 3], -0.52 + k * 0.52, 0.26 + j * 0.5, -0.25, h); doll(h, M, -0.62 + k * 0.52, j * 0.5 + 0.02, -0.02, 0.2, ['#e85a6a', '#4aa0d8', '#60b878'][k], '#5a3418', i, anim, j + k * 2); B(h, 0.16, 0.12, 0.14, M('#a86c40'), -0.42 + k * 0.52, j * 0.5 + 0.08, -0.08); }
    B(h, 0.14, 0.13, 0.1, M('#e07a6a'), 0.1, 0.09, 0.12); mesh(new THREE.ConeGeometry(0.11, 0.08, 4), M('#7a3c52'), 0.1, 0.2, 0.12, h);
    const doors = [-1, 1].map((s) => { const g = dyn(new THREE.Group()); g.position.set(s * 0.8, 0, 0.24); h.add(g); B(g, 0.8, 1.5, 0.04, M('#f0a890'), -s * 0.4, 0.75, 0); for (let j = 0; j < 3; j++) B(g, 0.3, 0.26, 0.02, cream, -s * 0.4, 0.3 + j * 0.46, 0.03); return { g, s }; });
    anim.push(() => { const v = ease(state.u[i].value); for (const q of doors) q.g.rotation.y = q.s * v * 2.2; for (const m of tiny) m.emissiveIntensity = v * 1.1; });
    D(-7.9, 0.75, '#f0b830', '#c07030', 1, 0.15); D(-4.3, 0.65, '#60a8e0', '#3a2414', 4, 0.2);
    const cradle = dyn(new THREE.Group()); cradle.position.set(-8.55, y + 0.3, z - 0.05); R.add(cradle); B(cradle, 0.8, 0.35, 0.5, M('#d87858'), 0, 0.1, 0); ball(cradle, 0.16, skin, -0.2, 0.34, 0); ball(cradle, 0.24, M('#a8c8f0'), 0.1, 0.24, 0).scale.set(1.4, 0.7, 1);
    live((t) => { cradle.rotation.z = Math.sin(t * 2) * 0.14; });
  } else if (name === 'bath') {
    const tub = M('#ffffff', { roughness: 0.15 }), rim = mesh(new THREE.TorusGeometry(house.TUB.r + 0.03, 0.11, 10, 48), tub, house.TUB.a, y + 0.02, md, R); rim.rotation.x = PI / 2; rim.scale.z = 0.7;
    for (const [s, e] of [[-1, 1], [1, 1]]) { const f = ball(R, 0.17, gold, house.TUB.a + s * 1.15, y - 0.12, md + e * (HALF + 0.02)); f.scale.set(0.9, 1.2, 0.6); }
    const water = new THREE.Mesh(new THREE.CircleGeometry(house.TUB.r - 0.25, 40), std({ color: '#7fd8e8', transparent: true, opacity: 0.45, roughness: 0.1 })); water.rotation.x = -PI / 2; water.position.set(house.TUB.a, y - 0.09, md); water.userData.fx = true; R.add(water);
    C(R, 0.06, 0.06, 1.1, gold, house.TUB.a, y + 0.55, wd + 0.2, 8); B(R, 0.07, 0.07, 0.45, gold, house.TUB.a, y + 1.1, wd + 0.4);
    const bubbles = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std({ color: '#eaffff', transparent: true, opacity: 0.55, roughness: 0.05, emissive: lin('#406870') })); m.userData.fx = true; dyn(m); R.add(m); return m; });
    live((t, v) => bubbles.forEach((m, k) => { const q = (t * 0.22 + k * 0.137) % 1; m.visible = v > 0.4; m.position.set(house.TUB.a + Math.sin(k * 2.4) * 1.1 + Math.sin(t + k) * 0.15, y + 0.2 + q * 2.4, md - 0.9 + (k % 3) * 0.3); m.scale.setScalar(0.4 + (k % 4) * 0.3); }));
    table(-1.6, 1.1, 0.75, '#7ac8c0'); const jug = C(R, 0.13, 0.2, 0.4, M('#f8a8b8'), -1.6, y + 1.02, z, 16);
    B(R, 0.75, 1.0, 0.05, gold, -7.4, y + 2.0, wd + 0.12); mesh(new THREE.PlaneGeometry(0.62, 0.86), M('#cfeaf8', { metalness: 0.7, roughness: 0.15 }), -7.4, y + 2.0, wd + 0.16, R);
    D(-7.3, 0.85, '#fff0a0', '#6a3a1a', 2); D(-0.8, 0.6, '#ffffff', '#c07030', 4.5);
  } else if (name === 'bed') {
    const qm = T('quilt', quilt);
    B(R, 1.6, 1.3, 0.14, M('#a85a48'), 2.2, y + 0.65, wd + 0.2); B(R, 1.5, 0.45, 0.6, qm, 2.2, y + 0.25, z); B(R, 0.6, 0.18, 0.4, cream, 1.7, y + 0.55, z - 0.05); ball(R, 0.18, skin, 1.75, y + 0.72, z);
    D(4, 1, '#c86890', '#8a8a92', 1); D(8.4, 0.7, '#70b0e0', '#2a1a14', 3);
    const moon = mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 20, PI * 1.3), P('#ffe9a0', { emissive: lin('#ffd060'), emissiveIntensity: 1.2 }), 5.9, y + 2.35, wd + 0.2, R); dyn(moon).rotation.z = 2.1;
    live((t) => { moon.rotation.z = 2.1 + Math.sin(t) * 0.12; });
    frame(8, 1.9, 'st4', stamp('#4a5a9a', '#2f6a58'));
    B(R, 0.7, 0.6, 0.45, wood, 9.0 - 0.5, y + 0.3, z - 0.2);
  } else if (name === 'glass') {
    for (let k = 0; k < 9; k++) {
      const x = 0.6 + k * 1.02; C(R, 0.22, 0.16, 0.4, M('#c8ccd4', { metalness: 0.6, roughness: 0.3 }), x, y + 0.2, z - 0.15, 14);
      const bush = new THREE.Group(); if (k % 3 === 0) dyn(bush); bush.position.set(x, y + 0.4, z - 0.15); R.add(bush);
      for (let j = 0; j < 5; j++) { const l = ball(bush, 0.15, M(['#4a9a58', '#62b060', '#38804a'][j % 3]), Math.sin(j * 2.5) * 0.14, 0.14 + j * 0.09, Math.cos(j * 2.5) * 0.1, 10); l.scale.set(1, 0.6, 0.6); l.rotation.z = Math.sin(j * 3) * 0.8; }
      if (k % 2) ball(bush, 0.1, M(['#ff7a90', '#ffd050', '#d080e8'][k % 3]), 0.04, 0.66, 0.08, 10);
      live((t) => { bush.scale.setScalar(t ? 1.25 + Math.sin(t * 2 + k) * 0.05 : 1); });
    }
    D(1.7, 0.95, '#80a850', '#9a9aa0', 2, 0.25); D(7.6, 0.7, '#f08858', '#3a2414', 4, 0.25);
    for (let k = 0; k < 4; k++) { const a = 0.8 + k * 2.4; B(R, 0.07, 0.07, 1.7, cream, a, y + FH - 0.45, wd + 0.9); }
  } else if (name === 'attic') {
    D(-3.4, 0.9, '#c05048', '#c8a060', 1); D(-8.3, 1, '#4a7ab0', '#6a3a1a', 3);
    // 切手の旗とボタンの輪
    for (let k = 0; k < 8; k++) { const f = mesh(new THREE.PlaneGeometry(0.34, 0.42), M(['#f8a0a0', '#ffe090', '#a0d8c8', '#c0b0f0'][k % 4], { side: THREE.DoubleSide }), -8.4 + k * 1.1, y + 2.5 - Math.sin(k / 7 * PI) * 0.35, wd + 0.45, R); f.rotation.z = Math.sin(k * 2) * 0.12; }
    for (const [x, c] of [[-2.2, '#60a0d8'], [-1.2, '#e86878']]) { const s = mesh(new THREE.TorusGeometry(0.42, 0.13, 10, 24), M(c), x, y + 0.55, wd + 0.25, R); }
  }
}

// 締めに、のぞきこむ女の子(1024 四方の1枚絵)
function girl(g, s) {
  const r = rng(91), X = (v) => v * s;
  const E = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), X(y), X(rx), X(ry), rot, 0, PI * 2); g.fill(); };
  // ふちのやわらかい色
  const soft = (x, y, rx, ry, c, a) => { g.save(); g.translate(X(x), X(y)); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, X(rx)); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-X(rx), -X(rx), X(2 * rx), X(2 * rx)); g.restore(); };
  const line = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = X(w); g.lineCap = 'round'; g.beginPath(); g.moveTo(X(pts[0]), X(pts[1])); g.bezierCurveTo(...pts.slice(2).map(X)); g.stroke(); };
  // 先のとがった髪の束
  const lock = (x0, y0, cx, cy, x1, y1, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(X(x0 - w), X(y0)); g.quadraticCurveTo(X(cx - w * 0.7), X(cy), X(x1), X(y1)); g.quadraticCurveTo(X(cx + w * 0.7), X(cy), X(x0 + w), X(y0)); g.fill(); };
  const browns = ['#6e3d22', '#7d482a', '#8c5330', '#5e321c'];

  // 後ろ髪
  g.fillStyle = '#5c311b'; g.beginPath(); g.moveTo(X(0.5), X(0.08)); g.bezierCurveTo(X(0.05), X(0.08), X(0.14), X(0.6), X(0.06), X(1)); g.lineTo(X(0.94), X(1)); g.bezierCurveTo(X(0.86), X(0.6), X(0.95), X(0.08), X(0.5), X(0.08)); g.fill();
  for (let i = 0; i < 70; i++) { const side = i & 1 ? 1 : -1, x = 0.5 + side * (0.2 + r() * 0.16); line([x, 0.25 + r() * 0.15, x + side * 0.06, 0.5, x - side * 0.02, 0.7, x + side * (0.03 + r() * 0.05), 0.9 + r() * 0.1], browns[i % 4], 0.006 + r() * 0.01); }
  // 首と肩、襟
  E(0.5, 0.92, 0.1, 0.1, '#e5ab88');
  E(0.5, 1.06, 0.32, 0.12, '#5c8cc0'); for (const e of [-1, 1]) E(0.5 + e * 0.09, 0.965, 0.09, 0.035, '#fff4e4', e * 0.3);
  // 顔
  const face = () => { g.beginPath(); g.moveTo(X(0.5), X(0.22)); g.bezierCurveTo(X(0.77), X(0.22), X(0.83), X(0.42), X(0.805), X(0.6)); g.bezierCurveTo(X(0.78), X(0.78), X(0.62), X(0.905), X(0.5), X(0.905)); g.bezierCurveTo(X(0.38), X(0.905), X(0.22), X(0.78), X(0.195), X(0.6)); g.bezierCurveTo(X(0.17), X(0.42), X(0.23), X(0.22), X(0.5), X(0.22)); g.closePath(); };
  for (const e of [-1, 1]) { E(0.5 + e * 0.305, 0.6, 0.04, 0.062, '#f2c09c'); E(0.5 + e * 0.308, 0.6, 0.02, 0.034, '#e29c80'); }
  face(); const skin = g.createRadialGradient(X(0.5), X(0.6), X(0.05), X(0.5), X(0.56), X(0.42)); skin.addColorStop(0, '#ffe2c6'); skin.addColorStop(0.65, '#fbd2b0'); skin.addColorStop(1, '#eaab88'); g.fillStyle = skin; g.fill();
  g.save(); face(); g.clip();
  soft(0.5, 0.33, 0.34, 0.11, '150,80,50', 0.45);
  // ほおの赤み
  for (const e of [-1, 1]) { soft(0.5 + e * 0.2, 0.69, 0.11, 0.075, '240,105,100', 0.62); for (let i = -1; i <= 1; i++) line([0.5 + e * 0.2 + i * 0.022 + 0.01, 0.668, 0.5 + e * 0.2 + i * 0.022, 0.678, 0.5 + e * 0.2 + i * 0.022 - 0.004, 0.688, 0.5 + e * 0.2 + i * 0.022 - 0.01, 0.698], 'rgba(226,96,92,.45)', 0.005); }
  // 鼻すじの影と、鼻の下の影
  soft(0.468, 0.63, 0.022, 0.075, '190,105,75', 0.34); soft(0.505, 0.695, 0.052, 0.024, '190,95,70', 0.5); soft(0.516, 0.662, 0.022, 0.02, '255,246,232', 0.95);
  line([0.475, 0.682, 0.482, 0.699, 0.515, 0.702, 0.532, 0.682], 'rgba(160,80,55,.7)', 0.006);
  // あごと口の下の影
  soft(0.5, 0.822, 0.07, 0.022, '190,100,75', 0.4);
  g.restore();

  // 目
  for (const e of [-1, 1]) {
    const x = 0.5 + e * 0.148, y = 0.55;
    soft(x, y - 0.03, 0.12, 0.07, '200,110,80', 0.28);
    const eye = () => { g.beginPath(); g.moveTo(X(x - 0.092), X(y + 0.008)); g.bezierCurveTo(X(x - 0.07), X(y - 0.082), X(x + 0.07), X(y - 0.082), X(x + 0.092), X(y + 0.008)); g.bezierCurveTo(X(x + 0.065), X(y + 0.072), X(x - 0.065), X(y + 0.072), X(x - 0.092), X(y + 0.008)); g.closePath(); };
    eye(); g.fillStyle = '#fffaf4'; g.fill(); g.save(); eye(); g.clip();
    const ix = x - e * 0.008, iy = y + 0.006, iris = g.createRadialGradient(X(ix), X(iy + 0.03), X(0.008), X(ix), X(iy), X(0.064)); iris.addColorStop(0, '#d79248'); iris.addColorStop(0.55, '#8a4e24'); iris.addColorStop(1, '#3c1e0e');
    E(ix, iy, 0.062, 0.067, iris); E(ix, iy, 0.031, 0.035, '#20100a');
    soft(x, y - 0.062, 0.12, 0.034, '110,60,40', 0.5);
    // 瞳に映る、灯りのついた窓
    g.fillStyle = '#fff3cf'; const wx = ix - 0.036, wy = iy - 0.034; g.fillRect(X(wx), X(wy), X(0.03), X(0.034)); g.fillStyle = '#b5702e'; g.fillRect(X(wx + 0.0135), X(wy), X(0.003), X(0.034)); g.fillRect(X(wx), X(wy + 0.0155), X(0.03), X(0.003));
    E(ix + 0.024, iy + 0.024, 0.009, 0.009, '#ffffff'); g.fillStyle = '#ffc870'; g.fillRect(X(ix + 0.012), X(iy + 0.036), X(0.009), X(0.011)); g.fillRect(X(ix - 0.022), X(iy + 0.04), X(0.008), X(0.009));
    g.restore();
    // まぶたとまつげ
    line([x - 0.094, y + 0.008, x - 0.07, y - 0.082, x + 0.07, y - 0.082, x + 0.094, y + 0.008], '#3a1c10', 0.013);
    for (let i = 0; i < 9; i++) { const t = i / 8, bx = x + (t - 0.5) * 0.172, by = y - 0.056 * Math.sin(PI * (0.08 + t * 0.84)) + 0.002, out = (t - 0.5) * 2 * 0.03 + e * 0.008; line([bx, by, bx + out * 0.4, by - 0.018, bx + out * 0.8, by - 0.028, bx + out * 1.2, by - 0.032], '#3a1c10', 0.0055); }
    for (let i = 0; i < 4; i++) { const bx = x + e * (0.02 + i * 0.019); line([bx, y + 0.056 - i * 0.008, bx + e * 0.003, y + 0.063 - i * 0.008, bx + e * 0.007, y + 0.067 - i * 0.008, bx + e * 0.01, y + 0.069 - i * 0.008], 'rgba(80,40,24,.75)', 0.0035); }
    line([x - 0.075, y - 0.075, x - 0.04, y - 0.102, x + 0.04, y - 0.102, x + 0.075, y - 0.075], 'rgba(170,95,65,.6)', 0.005);
    // 眉は少し上げる
    line([x - 0.078, y - 0.128 + (e > 0 ? 0 : 0.014), x - 0.035, y - 0.158, x + 0.035, y - 0.158, x + 0.078, y - 0.128 + (e < 0 ? 0 : 0.014)], 'rgba(120,66,36,.85)', 0.013);
  }
  // 「わあ」と少し開いた口。口の端は上がる
  const mouth = () => { g.beginPath(); g.moveTo(X(0.438), X(0.752)); g.bezierCurveTo(X(0.47), X(0.744), X(0.53), X(0.744), X(0.562), X(0.752)); g.bezierCurveTo(X(0.555), X(0.815), X(0.445), X(0.815), X(0.438), X(0.752)); g.closePath(); };
  mouth(); g.fillStyle = '#8c2f34'; g.fill(); g.save(); mouth(); g.clip(); E(0.5, 0.744, 0.052, 0.014, '#fff6ee'); E(0.5, 0.807, 0.038, 0.022, '#ee7e7c'); g.restore();
  g.strokeStyle = '#c4605a'; g.lineWidth = X(0.009); mouth(); g.stroke();
  soft(0.5, 0.797, 0.045, 0.013, '255,190,170', 0.8);
  for (const e of [-1, 1]) line([0.5 + e * 0.062, 0.752, 0.5 + e * 0.069, 0.75, 0.5 + e * 0.074, 0.746, 0.5 + e * 0.078, 0.74], '#c4605a', 0.007);

  // 頭の髪と前髪の束
  g.fillStyle = '#7d482a'; g.beginPath(); g.moveTo(X(0.17), X(0.5)); g.bezierCurveTo(X(0.12), X(0.02), X(0.88), X(0.02), X(0.83), X(0.5)); g.bezierCurveTo(X(0.76), X(0.3), X(0.66), X(0.27), X(0.54), X(0.27)); g.bezierCurveTo(X(0.4), X(0.27), X(0.24), X(0.3), X(0.17), X(0.5)); g.fill();
  const bang = [[0.3, 0.2, 0.2, 0.3, 0.19, 0.52], [0.34, 0.18, 0.25, 0.3, 0.27, 0.45], [0.4, 0.16, 0.31, 0.27, 0.33, 0.415], [0.46, 0.14, 0.39, 0.27, 0.385, 0.385], [0.53, 0.13, 0.46, 0.25, 0.455, 0.405], [0.58, 0.14, 0.52, 0.26, 0.53, 0.38], [0.6, 0.15, 0.62, 0.27, 0.605, 0.4], [0.64, 0.17, 0.72, 0.28, 0.685, 0.43], [0.68, 0.19, 0.8, 0.3, 0.79, 0.51]];
  bang.forEach(([x0, y0, cx, cy, x1, y1], i) => {
    lock(x0, y0, cx, cy, x1, y1, 0.052, browns[i % 3]);
    for (let j = 0; j < 7; j++) { const o = (j - 3) * 0.011; line([x0 + o * 2, y0 + 0.01, (x0 + cx) / 2 + o, (y0 + cy) / 2, cx + o * 0.7, cy, x1 + o * 0.15, y1 - 0.008 - Math.abs(o) * 0.8], j % 3 ? 'rgba(70,34,18,.55)' : 'rgba(205,140,84,.75)', j % 3 ? 0.0032 : 0.0045); }
  });
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) lock(0.5 + e * (0.3 - k * 0.012), 0.34, 0.5 + e * (0.37 - k * 0.02), 0.62, 0.5 + e * (0.3 - k * 0.012), 0.84 - k * 0.09, 0.03, browns[k]);
  // 天使の輪
  for (let i = 0; i < 46; i++) { const t = -0.95 + i / 45 * 1.9, x = 0.5 + Math.sin(t) * 0.25, y = 0.235 - Math.cos(t) * 0.085 + r() * 0.012; line([x, y, x + t * 0.008, y + 0.012, x + t * 0.014, y + 0.024, x + t * 0.018, y + 0.038], 'rgba(255,212,150,.5)', 0.0045); }
  // 赤いリボン
  for (const e of [-1, 1]) E(0.735 + e * 0.045, 0.235, 0.05, 0.03, '#e8606a', e * 0.5 + 0.35); E(0.735, 0.237, 0.022, 0.024, '#c83e50');
}

// ---- 屋根裏のまわり ----
function attic(H, P, { wood, dark, gold, cream, back }) {
  const wallD0 = -22, beam = P('#5a3a26'), slope = P('#3c2620');
  const boards = (w, h, x, y, z, ry = 0) => { const m = mesh(upright(w, h, 5), back, x, y, z, H); m.rotation.y = ry; m.castShadow = false; };
  boards(84, 40, 0, 18.7, wallD0);
  for (const s of [-1, 1]) boards(52, 40, s * 34, 18.7, wallD0 + 26, -s * PI / 2);
  // 傾いた屋根。壁の上の角を暗い板で切り、梁を渡す
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(s * 36, 3); sh.lineTo(s * 36, 40); sh.lineTo(0, 40); sh.lineTo(0, 24); sh.closePath();
    mesh(new THREE.ShapeGeometry(sh), slope, 0, 0, wallD0 + 0.1, H).castShadow = false;
    const len = Math.hypot(36, 21), t = Math.atan2(21, 36);
    for (const [dy, z, w] of [[0, 0.5, 1], [3.6, 0.35, 0.45], [8, 0.35, 0.45]]) { const q = B(H, len, w, w, beam, s * 18, 13.5 + dy, wallD0 + z); q.rotation.z = -s * t; }
    for (const a of [12.5, 27]) B(H, 0.7, 24 - a * 0.58 + 1.3, 0.7, beam, s * a, (24 - a * 0.58 - 1.3) / 2, wallD0 + 0.45);
  }
  B(H, 0.9, 1, 8, beam, 0, 24, wallD0 + 4);
  B(H, 68, 0.4, 0.4, beam, 0, 3.1, wallD0 + 0.25);

  // 丸窓と、夕焼けの町
  const town = new THREE.MeshBasicMaterial({ map: pic('town', (g, s, r) => {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#5a6ab8'); q.addColorStop(0.4, '#f29a8a'); q.addColorStop(0.68, '#ffd28a'); q.addColorStop(1, '#f0a060'); fill(g, s, q);
    g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(s * 0.62, s * 0.6, s * 0.09, 0, PI * 2); g.fill();
    g.fillStyle = 'rgba(255,225,210,.6)'; for (const [x, y, w] of [[0.3, 0.28, 0.2], [0.7, 0.38, 0.16], [0.15, 0.47, 0.12]]) { g.beginPath(); g.ellipse(x * s, y * s, w * s, 0.025 * s, 0, 0, PI * 2); g.fill(); }
    for (const [base, c, hi] of [[0.66, '#8a5a78', 0.1], [0.76, '#5c3a58', 0.13]]) for (let x = 0; x < s;) {
      const w = s * (0.07 + r() * 0.08), top = s * (base - r() * hi); g.fillStyle = c; g.fillRect(x, top, w - 1, s - top); g.beginPath(); g.moveTo(x - 3, top); g.lineTo(x + w / 2, top - w * 0.55); g.lineTo(x + w + 2, top); g.fill();
      g.fillRect(x + w * 0.65, top - w * 0.55, w * 0.14, w * 0.4);
      g.fillStyle = '#ffd87a'; for (let k = 0; k < 4; k++) if (r() > 0.45) g.fillRect(x + w * (0.15 + (k % 2) * 0.45), top + 8 + (k >> 1) * 18, w * 0.2, 9);
      x += w;
    }
    g.fillStyle = '#4a2e4a'; g.fillRect(s * 0.33, s * 0.42, s * 0.05, s * 0.4); g.beginPath(); g.moveTo(s * 0.31, s * 0.43); g.lineTo(s * 0.355, s * 0.3); g.lineTo(s * 0.4, s * 0.43); g.fill();
  }, 512) });
  const light = new THREE.MeshBasicMaterial({ map: pic('winlight', (g, s) => {
    fill(g, s, '#000'); g.filter = 'blur(5px)'; const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#fff'); q.addColorStop(1, '#666'); g.fillStyle = q; g.beginPath(); g.ellipse(s / 2, s / 2, s * 0.4, s * 0.46, 0, 0, PI * 2); g.fill();
    g.fillStyle = '#000'; g.fillRect(s * 0.47, 0, s * 0.06, s); g.fillRect(0, s * 0.47, s, s * 0.06); g.filter = 'none';
  }), color: '#ffa860', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const x = s * 18.5, y = 7.2, R = 4;
    mesh(new THREE.CircleGeometry(R, 48), town, x, y, wallD0 + 0.25, H).castShadow = false;
    mesh(new THREE.TorusGeometry(R + 0.1, 0.32, 10, 56), wood, x, y, wallD0 + 0.35, H);
    B(H, 0.22, 2 * R, 0.2, wood, x, y, wallD0 + 0.4); B(H, 2 * R, 0.22, 0.2, wood, x, y, wallD0 + 0.4);
    B(H, 2 * R + 1.4, 0.35, 1, wood, x, y - R - 0.35, wallD0 + 0.6);
    // 窓の形の光が床へ伸びる
    const g = new THREE.PlaneGeometry(7, 22); g.rotateX(-PI / 2);
    const m = new THREE.Mesh(g, light); m.position.set(x - s * 2, -1.24, -5); m.rotation.y = -s * 0.42; m.userData.fx = true; H.add(m);
  }

  // 布をかけたたんすと椅子。角の立った胴にひだを寄せ、上は平ら
  const draped = (x, z, rad, h, c, ry, chair) => {
    const o = new THREE.Group(); o.position.set(x, -1.32, z); o.rotation.y = ry; H.add(o);
    const cloth = (w, hh, d, px, pz) => {
      const pts = [[1.14, 0], [1.04, 0.14], [0.98, 0.55], [0.99, 0.94], [0.92, 1], [0.5, 1.015], [0.01, 1.02]].map(([r, y]) => new THREE.Vector2(r, y * hh));
      const g = new THREE.LatheGeometry(pts, 64), v = g.attributes.position;
      for (let n = 0; n < v.count; n++) { const vx = v.getX(n), vz = v.getZ(n), t = Math.atan2(vz, vx), box = 1 / Math.pow(Math.cos(t) ** 8 + Math.sin(t) ** 8, 0.125), k = box * (1 + 0.07 * Math.sin(t * 14) * (1 - v.getY(n) / hh * 0.9)); v.setX(n, vx * k * w); v.setZ(n, vz * k * d); }
      g.computeVertexNormals(); mesh(g, P(c, { roughness: 0.95 }), px, 0, pz, o);
    };
    if (chair) { cloth(rad, h * 0.5, rad * 0.9, 0, 0); cloth(rad, h, rad * 0.28, 0, -rad * 0.66); for (const s of [-1, 1]) cloth(rad * 0.2, h * 0.7, rad * 0.8, s * rad * 0.82, 0); }
    else cloth(rad, h, rad * 0.55, 0, 0);
    for (const s of [-1, 1]) B(o, 0.3, 0.45, 0.3, wood, s * rad * 0.85, 0.2, (chair ? rad * 0.9 : rad * 0.55) + 0.1);
  };
  draped(-15, -17, 2.6, 6.5, '#a89890', 0.3, true); draped(-23.5, -16, 2.8, 4.2, '#8f8898', 0.1); draped(14.5, -18, 2.4, 4.8, '#a8988a', -0.2); draped(25, -11, 3, 7.5, '#948888', -0.5); draped(-27, -3, 2.8, 5, '#9c8e86', 0.6, true);
  // 古い鏡
  { const x = 23, z = -18.5, o = mesh(new THREE.TorusGeometry(2.3, 0.3, 10, 48), gold, x, 5.4, z, H); o.scale.y = 1.55; mesh(new THREE.CircleGeometry(2.2, 48), P('#aebcd0', { metalness: 0.6, roughness: 0.2 }), x, 5.4, z - 0.05, H).scale.y = 1.55;
    const sh = B(H, 0.35, 5.6, 0.05, P('#e4ecf8'), x - 0.6, 5.8, z + 0.02); sh.rotation.z = -0.55;
    for (const s of [-1, 1]) B(H, 0.35, 7, 0.35, wood, x + s * 2.9, 2.2, z); B(H, 7, 0.4, 2, wood, x, -1.1, z); }
  // 木箱と本の山
  const crate = (x, z, w, ry) => { const o = new THREE.Group(); o.position.set(x, -1.32, z); o.rotation.y = ry; H.add(o); B(o, w, w * 0.8, w, P('#9a7046'), 0, w * 0.4, 0); for (const s of [-1, 1]) { for (const y of [0.04, 0.4, 0.76]) B(o, w + 0.14, w * 0.09, 0.14, P('#c09462'), 0, w * y + 0.05, s * w / 2); B(o, 0.18, w * 0.82, w + 0.16, P('#6e4a2c'), s * w * 0.42, w * 0.4, 0); } };
  crate(-21, -19, 4.2, 0.2); crate(-20.4, -19, 2.4, -0.4); crate(19.5, -19.5, 3.6, -0.15); crate(-25, 6, 3, 0.5); crate(24, 3, 3.4, -0.3);
  const books = (x, z, n, seed) => { const q = rng(seed); for (let j = 0; j < n; j++) { const b = B(H, 2.4 - q() * 0.7, 0.42, 1.7, P(['#8c3c38', '#35587e', '#a8823c', '#3c6a4c', '#6a4a76'][(j + seed) % 5]), x + q() * 0.3, -1.1 + j * 0.43, z); b.rotation.y = q() - 0.5; const l = B(H, b.geometry.parameters?.width * 0.94 || 1.8, 0.3, 0.08, cream, b.position.x, b.position.y, z + 0.86); l.rotation.y = b.rotation.y; l.visible = false; } };
  books(-12.5, -15.5, 9, 3); books(-10.8, -17, 6, 5); books(11.5, -16, 11, 8); books(20, -6, 5, 2); books(-22, 1, 4, 9);
  // 敷物、ほこりのたまり、日なた
  const rugM = std({ map: pic('rug', (g, s) => { ['#b8505a', '#f0d0a0', '#4a7a9a', '#f0d0a0', '#b8505a', '#e8b070'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(s / 2, s / 2, s / 2 * (1 - k * 0.14), 0, PI * 2); g.fill(); }); }) }), runM = std({ map: pic('runner', (g, s, r) => { fill(g, s, '#3e5a66'); for (let k = 0; k < 5; k++) { g.strokeStyle = k & 1 ? '#e8cfa0' : '#a8505a'; g.lineWidth = 9; g.strokeRect(12 + k * 22, 12 + k * 22, s - 24 - k * 44, s - 24 - k * 44); } for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(230,210,180,${r() * 0.2})`; g.fillRect(r() * s, r() * s, 3, 3); } }) });
  const rug = (m, g, x, z, ry, y) => { g.rotateX(-PI / 2); const o = mesh(g, m, x, y, z, H); o.rotation.y = ry; o.castShadow = false; };
  rug(runM, new THREE.PlaneGeometry(10, 15), -18, -3, 0.35, -1.3); rug(runM, new THREE.PlaneGeometry(9, 12), 18, -2, -0.5, -1.29); rug(rugM, new THREE.CircleGeometry(5.5, 48), 13, -12, 0, -1.28); rug(rugM, new THREE.CircleGeometry(4, 48), -11.5, 9, 0, -1.28);
  const dustM = new THREE.MeshBasicMaterial({ map: pic('dustpatch', (g, s, r) => { for (let i = 0; i < 240; i++) { const t = r() * PI * 2, d = Math.sqrt(r()) * s * 0.42, x = s / 2 + Math.cos(t) * d, y = s / 2 + Math.sin(t) * d, q = g.createRadialGradient(x, y, 0, x, y, s * 0.07); q.addColorStop(0, 'rgba(226,208,190,.08)'); q.addColorStop(1, 'rgba(226,208,190,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); } }), transparent: true, depthWrite: false });
  for (const [x, z, w] of [[-24, -10, 16], [-14, 10, 12], [15, 8, 14], [27, -6, 12], [-12, -18, 13], [12, -19, 11]]) { const g = new THREE.PlaneGeometry(w, w * 0.8); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, dustM); m.position.set(x, -1.26, z); m.userData.fx = true; H.add(m); }
  // 光の筋
  const ray = new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const [a, w, t] of [[-15.5, 3, -0.6], [-12.5, 0.9, -0.55], [15.5, 3, 0.6]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 17), ray); m.position.set(a, 4.5, -17); m.rotation.z = -t; m.userData.fx = true; H.add(m); }
}

// ---- ピアノをひく人形 ----
function pianist(R, M, T, y, z, anim, live) {
  const g = new THREE.Group(); g.position.set(-0.45, y, z + 0.22); g.rotation.y = 1.36; g.scale.setScalar(1.35); R.add(g); dyn(g);
  const grain = T('grain', (c, s, r) => { fill(c, s, '#c98c50'); for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(${r() > 0.5 ? '110,58,24' : '240,190,130'},${0.25 + r() * 0.45})`; c.lineWidth = 1 + r() * 4; const x = r() * s; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 30 - 15, s * 0.3, x + r() * 30 - 15, s * 0.7, x, s); c.stroke(); } for (let i = 0; i < 3; i++) { const x = r() * s, yy = r() * s; for (let k = 1; k < 4; k++) { c.strokeStyle = 'rgba(100,50,20,.55)'; c.beginPath(); c.ellipse(x, yy, k * 4, k * 11, 0, 0, PI * 2); c.stroke(); } } });
  const skin = M('#f4cca4'), dress = M('#e8707a'), white = M('#fff6e4'), hair = M('#8a5028'), eye = M('#3a2620'), black = M('#2a1c1c'), ivory = M('#fbf6ea', { roughness: 0.3 }), piano = M('#3a1c14', { roughness: 0.25 }), brass = M('#e8b450', { metalness: 0.7, roughness: 0.3 });
  // 椅子
  B(g, 0.52, 0.07, 0.46, grain, 0, 0.42, -0.12);
  for (const s of [-1, 1]) { C(g, 0.035, 0.028, 0.4, grain, s * 0.22, 0.2, 0.06, 8); C(g, 0.035, 0.028, 1.02, grain, s * 0.22, 0.51, -0.32, 8); ball(g, 0.045, grain, s * 0.22, 1.04, -0.32, 8); }
  for (const yy of [0.68, 0.9]) B(g, 0.46, 0.09, 0.035, grain, 0, yy, -0.32);
  // 足と胴
  for (const s of [-1, 1]) { const th = C(g, 0.065, 0.07, 0.32, dress, s * 0.1, 0.51, 0.08, 10); th.rotation.x = PI / 2; C(g, 0.045, 0.05, 0.36, white, s * 0.1, 0.3, 0.24, 8); ball(g, 0.065, black, s * 0.1, 0.11, 0.27, 10).scale.set(1, 0.6, 1.4); }
  C(g, 0.12, 0.24, 0.24, dress, 0, 0.56, -0.06, 18); C(g, 0.115, 0.135, 0.32, dress, 0, 0.82, -0.08, 18);
  C(g, 0.1, 0.16, 0.08, white, 0, 0.97, -0.08, 16); for (const yy of [0.88, 0.8]) ball(g, 0.018, brass, 0, yy, 0.05, 8);
  B(g, 0.2, 0.06, 0.06, white, 0, 0.68, 0.06);
  // 頭。灯りがつくと顔を上げて、こちらを向く
  const head = dyn(new THREE.Group()); head.position.set(0, 1.2, -0.06); g.add(head);
  ball(head, 0.22, skin, 0, 0, 0, 24);
  mesh(new THREE.SphereGeometry(0.235, 24, 12, 0, PI * 2, 0, PI * 0.52), hair, 0, 0.015, -0.012, head).rotation.x = -0.42;
  mesh(new THREE.SphereGeometry(0.232, 24, 12, PI, PI), hair, 0, 0, -0.012, head);
  ball(head, 0.11, hair, 0, 0.19, -0.14, 16); mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 20), M('#5aa0d8'), 0, 0.14, -0.1, head).rotation.x = 1;
  for (const s of [-1, 1]) {
    ball(head, 0.03, eye, s * 0.075, 0, 0.205, 12).scale.z = 0.5; ball(head, 0.01, white, s * 0.075 - 0.01, 0.012, 0.222, 8);
    const brow = mesh(new THREE.TorusGeometry(0.035, 0.007, 6, 10, PI * 0.7), hair, s * 0.075, 0.04, 0.205, head); brow.rotation.z = PI * 0.15;
    ball(head, 0.04, M('#f49a90'), s * 0.125, -0.06, 0.17, 10).scale.z = 0.35; ball(head, 0.085, hair, s * 0.19, -0.04, -0.03, 12).scale.set(0.6, 1.2, 0.9);
  }
  ball(head, 0.018, M('#eab490'), 0, -0.035, 0.222, 8);
  const lip = mesh(new THREE.TorusGeometry(0.042, 0.011, 8, 14, PI), M('#b8484a'), 0, -0.08, 0.203, head); lip.rotation.z = PI;
  // ピアノ
  B(g, 0.92, 0.62, 0.2, piano, 0, 0.55, 0.62); B(g, 1, 0.07, 0.28, brass, 0, 0.89, 0.62); B(g, 0.92, 0.1, 0.3, piano, 0, 0.55, 0.4);
  for (const s of [-1, 1]) { B(g, 0.07, 0.5, 0.07, piano, s * 0.43, 0.25, 0.3); B(g, 0.07, 0.1, 0.22, piano, s * 0.46, 0.58, 0.42); }
  const keys = []; for (let k = 0; k < 8; k++) keys.push(dyn(B(g, 0.092, 0.05, 0.22, ivory, -0.35 + k * 0.1, 0.625, 0.36)));
  for (const k of [0, 1, 3, 4, 5]) B(g, 0.05, 0.045, 0.12, black, -0.3 + k * 0.1, 0.665, 0.41);
  const sheet = B(g, 0.46, 0.3, 0.015, white, 0, 1.06, 0.55); for (let k = 0; k < 4; k++) B(g, 0.36, 0.008, 0.01, black, 0, 0.98 + k * 0.05, 0.54);
  // 腕と手
  const arms = [-1, 1].map((s) => {
    const a = dyn(new THREE.Group()); a.position.set(s * 0.15, 0.93, -0.08); g.add(a);
    const up = C(a, 0.05, 0.06, 0.26, dress, s * 0.04, -0.1, 0.05, 10); up.rotation.set(-0.5, 0, s * 0.3);
    const low = C(a, 0.038, 0.048, 0.32, dress, s * 0.04, -0.22, 0.24, 10); low.rotation.x = -1.45;
    ball(a, 0.052, skin, s * 0.03, -0.235, 0.42, 12).scale.set(1.1, 0.6, 1.1);
    for (let k = -1; k <= 1; k++) ball(a, 0.02, skin, s * 0.03 + k * 0.032, -0.25, 0.47, 8).scale.z = 1.8;
    return a;
  });
  g.traverse((o) => { o.castShadow = false; });
  anim.push((t, w) => {
    const on = state.lit[live] || w.done, v = state.u[live].value, q = on ? t * 7 : 0;
    arms.forEach((a, k) => { a.rotation.x = on ? Math.max(-0.3, Math.sin(q + k * PI)) * 0.16 : 0.1; a.position.x = (k ? 1 : -1) * 0.15 + (on ? Math.sin(q * 0.23 + k) * 0.05 : 0); });
    head.rotation.set((1 - v) * 0.45 - v * 0.05, -v * 0.9, on ? Math.sin(q * 0.5) * 0.14 : 0);
    keys.forEach((m, k) => { m.position.y = 0.625 - (on && Math.sin(q + k * 2.3) > 0.7 ? 0.03 : 0); });
  });
}

// ---- 締め:灯りの部屋から、のぞきこむ女の子を見上げる ----
const HIGH = 46;
function endRoom(group, anim, P) {
  const V = new THREE.Group(); V.position.set(0, HIGH, 0); V.rotation.y = PI / 4; V.visible = false; group.add(V);
  const lit = (o) => { const m = std(o); if (m.map) { m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.28; } return m; };
  // 夕焼けの空
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), new THREE.MeshBasicMaterial({ map: pic('dusk', (g, s, r) => {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#3a3466'); q.addColorStop(0.45, '#a86080'); q.addColorStop(0.68, '#ffa870'); q.addColorStop(1, '#ffdc9a'); fill(g, s, q);
    for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s, e = 3 + r() * 16, c = g.createRadialGradient(x, y, 0, x, y, e); c.addColorStop(0, 'rgba(255,226,180,.3)'); c.addColorStop(1, 'rgba(255,226,180,0)'); g.fillStyle = c; g.fillRect(x - e, y - e, 2 * e, 2 * e); }
  }, 512), color: '#d8c8c8' }));
  sky.position.set(0, 7, -6); sky.userData.fx = true; V.add(sky);
  // 床
  mesh(flat(22, 26, 3), lit({ map: pic('endfloor', planks(['#d9a870', '#c8965e', '#e0b47c'], '#8a5a34')), roughness: 0.6 }), 0, 0, 12.8, V);
  // 3つの部屋。壁のふちの上に指がかかる
  const cream = P('#fff2d8'), gold = P('#e8b450', { metalness: 0.7, roughness: 0.3 });
  const rooms = [[-4.2, motif('#cfe3fa', '#5f93cf', 'dot'), '#3f6fae'], [0, motif('#f8dcc0', '#d8706a', 'flower'), '#8a4f34'], [4.2, motif('#1c6450', '#f0c870', 'note'), '#c99a48']];
  rooms.forEach(([x, draw, trim], k) => {
    mesh(upright(4.2, 2.5, 1.7), lit({ map: pic('end' + k, draw), roughness: 0.9 }), x, 1.25, 0, V);
    B(V, 4.2, 0.55, 0.08, P(trim), x, 0.28, 0.05); B(V, 4.2, 0.07, 0.12, cream, x, 0.58, 0.06);
  });
  B(V, 13, 0.2, 0.36, cream, 0, 2.5, -0.02); B(V, 13, 0.1, 0.1, P('#c8803c'), 0, 2.36, 0.14);
  for (const x of [-6.3, -2.1, 2.1, 6.3]) B(V, 0.22, 2.5, 0.3, P('#8a4f34'), x, 1.25, 0.1);
  const glow = std({ color: '#40384a', emissive: lin('#ffcf80'), emissiveIntensity: 0.85 });
  for (const x of [-4.9, 4.9]) { mesh(new THREE.PlaneGeometry(0.9, 0.9), glow, x, 1.5, 0.05, V); for (const s of [-1, 1]) { B(V, 1.02, 0.08, 0.1, cream, x, 1.5 + s * 0.48, 0.08); B(V, 0.08, 1, 0.1, cream, x + s * 0.47, 1.5, 0.08); } B(V, 0.05, 0.9, 0.06, cream, x, 1.5, 0.08); B(V, 0.9, 0.05, 0.06, cream, x, 1.55, 0.08); for (const s of [-1, 1]) C(V, 0.1, 0.26, 1.1, P('#e2707a'), x + s * 0.66, 1.45, 0.14, 10).scale.z = 0.4; }
  for (const x of [-3.1, 0, 3.1]) { C(V, 0.02, 0.02, 0.3, P('#5c3822'), x, 2.22, 0.45, 6); C(V, 0.14, 0.36, 0.28, std({ color: '#f8e0c0', emissive: lin('#ffc060'), emissiveIntensity: 1.1, side: THREE.DoubleSide }), x, 1.95, 0.45, 18); }
  // 柱時計、肖像、棚の器
  B(V, 0.6, 1.7, 0.35, P('#8a4a2a'), -1.45, 0.85, 0.25); mesh(new THREE.CircleGeometry(0.21, 24), cream, -1.45, 1.4, 0.44, V);
  B(V, 0.8, 0.9, 0.06, gold, 1.35, 1.35, 0.06); mesh(new THREE.PlaneGeometry(0.66, 0.76), P('#8fd0e8'), 1.35, 1.35, 0.1, V); ball(V, 0.22, P('#6ab06a'), 1.25, 1.1, 0.08).scale.z = 0.1; ball(V, 0.08, P('#ffd45a'), 1.5, 1.55, 0.09).scale.z = 0.2;
  B(V, 1.3, 0.07, 0.35, P('#a86c40'), 3.1, 1.15, 0.2); for (let k = 0; k < 3; k++) C(V, 0.15, 0.1, 0.24, P(['#ffffff', '#e8604a', '#f0c050'][k]), 2.7 + k * 0.4, 1.31, 0.22, 16);
  const rug = mesh(new THREE.CircleGeometry(2.6, 48), P('#b8505a'), 0, 0.01, 3, V); rug.rotation.x = -PI / 2; rug.scale.y = 0.6;
  const rug2 = mesh(new THREE.RingGeometry(1.7, 2.1, 48), P('#f0d0a0'), 0, 0.02, 3, V); rug2.rotation.x = -PI / 2; rug2.scale.y = 0.6;

  // 女の子。顔の1枚絵と、ふちにかけた両手の指
  const girlG = dyn(new THREE.Group()); V.add(girlG);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 6.3), new THREE.MeshBasicMaterial({ map: pic('girl', girl, 1024), transparent: true, color: '#e6dcd6' })); face.position.set(0, 4.6, -0.9); face.userData.fx = true; girlG.add(face);
  const hands = dyn(new THREE.Group()); V.add(hands);
  const skin = P('#f2c3a0', { roughness: 0.55 }), tipM = P('#eeb094', { roughness: 0.55 }), nail = P('#f6a8a0', { roughness: 0.2 });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = s * (2.05 + k * 0.34), rad = [0.155, 0.165, 0.155, 0.13][k], drop = [0.42, 0.54, 0.48, 0.3][k];
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(x + s * 0.05, 2.45, -0.55), new THREE.Vector3(x, 2.6 + rad * 0.8, -0.12), new THREE.Vector3(x - s * 0.01, 2.6 + rad * 0.5, 0.2), new THREE.Vector3(x - s * 0.03, 2.6 - drop, 0.3)]);
      mesh(new THREE.TubeGeometry(path, 24, rad, 14), skin, 0, 0, 0, hands);
      const end = path.getPoint(1); ball(hands, rad, tipM, end.x, end.y, end.z, 16);
      ball(hands, rad * 0.6, nail, end.x, end.y + 0.05, end.z + rad * 0.82, 14).scale.set(0.95, 1.3, 0.4);
    }
    ball(hands, 0.5, skin, s * 2.55, 2.35, -0.62, 20).scale.set(1.25, 0.8, 0.6);
    const cuff = C(hands, 0.42, 0.48, 0.7, P('#5c8cc0'), s * 2.75, 1.95, -0.85, 20); cuff.rotation.z = -s * 0.4;
  }

  // 見上げる人形たちの後ろ姿
  const own = (c) => P(c);
  [[-2.45, 2.0, 1.3, '#3f7ac0', '#6a3a1a', 0, 0.25], [-1.05, 2.9, 0.95, '#f0b040', '#c07030', 2, 0.1], [2.4, 2.2, 1.25, '#c05048', '#4a2a18', 4, -0.25]].forEach(([x, z, k, dress, hair, ph, turn], n) => {
    const d = doll(V, own, x, 0, z, k, dress, hair, 0, anim, ph); d.rotation.y = PI + turn;
    ball(d, 0.2, own(hair), 0, 1.06, -0.04, 16); for (const s of [-1, 1]) { if (n !== 1) { ball(d, 0.09, own(hair), s * 0.2, 0.96, -0.05, 12); ball(d, 0.075, own(hair), s * 0.23, 0.84, -0.04, 12); ball(d, 0.045, own('#e8606a'), s * 0.24, 0.76, -0.04, 10); } }
    for (const s of [-1, 1]) ball(d, 0.09, own('#fff6e4'), s * 0.08, 0.72, -0.2, 10).scale.set(1, 0.6, 0.4); ball(d, 0.04, own('#fff6e4'), 0, 0.72, -0.22, 8);
  });
  // 真珠のボタン
  const pearl = std({ color: '#fdf4ec', roughness: 0.12, metalness: 0.3, emissive: lin('#806060'), emissiveIntensity: 0.5 });
  const bt = new THREE.Group(); bt.position.set(0.8, 0.3, 2.7); bt.rotation.x = 1; V.add(bt);
  C(bt, 0.34, 0.34, 0.12, pearl, 0, 0, 0, 32); mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 32), pearl, 0, 0.07, 0, bt).rotation.x = PI / 2;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(bt, 0.035, 0.035, 0.01, P('#8a6a6a'), x * 0.07, 0.065, z * 0.07, 8);
  weld(V);
  V.userData.girl = girlG; V.userData.hands = hands;
  return V;
}

// 低い位置から見上げる。装置の傾きと向きはカメラも一緒に受ける
function lookUp(camera, V, t) {
  const k = ease(clamp(t / 1.6));
  V.userData.girl.position.y = (k - 1) * 2.6; V.userData.hands.position.y = (ease(clamp(t / 0.5)) - 1) * 0.6;
  V.updateWorldMatrix(true, false);
  const dist = Math.max(12.6, 5.9 / (0.536 * camera.aspect)) + 0.8 + (1 - k) * 0.8;
  camera.position.set(0, 1.35, dist).applyMatrix4(V.matrixWorld);
  camera.up.set(0, 1, 0).transformDirection(V.matrixWorld);
  camera.lookAt(new THREE.Vector3(0, 3.35, 0).applyMatrix4(V.matrixWorld));
  camera.near = 1; camera.far = dist + 14; camera.updateProjectionMatrix();
}

// ---- 仕掛けの見た目 ----
function mover(m, { anim }) {
  const o = new THREE.Group(), wood = std({ color: '#a86c40', roughness: 0.5 }), gold = std({ color: '#e8b450', metalness: 0.7, roughness: 0.3 }), at = () => o.position.set(m.px, m.py, m.pz);
  o.rotation.y = PI / 4;
  if (m.skin === 'spool') {
    C(o, m.r * 0.78, m.r * 0.78, 0.44, std({ color: m.x < -3.4 ? '#e85a6a' : '#4aa0d8', roughness: 0.4 }), 0, 0.3, 0, 20);
    for (const y of [0.05, 0.56]) C(o, m.r, m.r, 0.1, wood, 0, y, 0, 20);
  } else if (m.skin === 'block') {
    B(o, 0.46, 0.46, 0.46, std({ map: pic('blk', (g, s) => { fill(g, s, '#ffd98a'); g.strokeStyle = '#d8603a'; g.lineWidth = 18; g.strokeRect(16, 16, s - 32, s - 32); g.fillStyle = '#3a78b8'; g.beginPath(); g.arc(s / 2, s / 2, s / 5, 0, PI * 2); g.fill(); }) }), 0, 0.24, 0).rotation.y = 0.3;
  } else if (m.skin === 'pot') {
    C(o, m.r * 0.75, m.r, 0.4, std({ color: '#cfd4dc', metalness: 0.8, roughness: 0.25 }), 0, 0.2, 0, 20);
    for (let k = 0; k < 4; k++) ball(o, 0.13, std({ color: '#4a9a58' }), Math.cos(k * 1.57) * 0.12, 0.48, Math.sin(k * 1.57) * 0.12, 10);
    ball(o, 0.1, std({ color: '#ff8aa0' }), 0, 0.6, 0, 10);
  } else if (m.skin === 'pin') {
    const body = std({ color: '#ffd23a', roughness: 0.35 });
    ball(o, 0.3, body, 0, 0.27, 0, 18).scale.y = 0.75; ball(o, 0.18, body, 0.14, 0.58, 0); const beak = C(o, 0.01, 0.08, 0.18, std({ color: '#f08030' }), 0.36, 0.55, 0, 8); beak.rotation.z = -PI / 2;
    for (const s of [-1, 1]) { ball(o, 0.025, std({ color: '#2a1a14' }), 0.22, 0.64, s * 0.14, 8); const wh = C(o, 0.11, 0.11, 0.07, std({ color: '#c8403a' }), 0, 0.1, s * 0.27, 14); wh.rotation.x = PI / 2; }
    anim.push(() => { o.rotation.y = PI / 4 + (m.vz + m.vx > 0 ? -0.78 : 2.36); });
  } else if (m.type === 'disc') {
    // 大きなボタンの回る台
    o.rotation.y = 0; const face = std({ color: '#f4b0b8', roughness: 0.25 });
    C(o, m.r, m.r, 0.18, face, 0, -0.095, 0, 48); const rim = mesh(new THREE.TorusGeometry(m.r - 0.12, 0.05, 8, 48), std({ color: '#fff0e8' }), 0, -0.01, 0, o); rim.rotation.x = PI / 2;
    for (const [x, z] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) C(o, 0.11, 0.11, 0.008, std({ color: '#6a3040' }), x, 0, z, 16);
    for (const s of [-1, 1]) { const th = B(o, 0.68, 0.01, 0.05, std({ color: '#c83858' }), 0, 0.008, 0); th.rotation.y = s * PI / 4; }
    o.position.set(m.x, m.y, m.z); weld(o); anim.push(() => { o.rotation.y = m.yaw; }); return o;
  } else if (m.skin === 'waiter') {
    // 手巻きの昇降機
    C(o, 1.12, 1.05, 0.16, wood, 0, -0.085, 0, 28); const rim = mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 40), gold, 0, 0, 0, o); rim.rotation.x = PI / 2;
    for (const [x, z] of [[1.02, -0.3], [0.8, -0.75]]) { C(o, 0.14, 0.11, 0.2, std({ color: '#cfd4dc', metalness: 0.8, roughness: 0.25 }), x, 0.1, z, 14); ball(o, 0.12, std({ color: '#f0a048' }), x, 0.25, z, 10); }
    for (const x of [-1.05, 1.05]) C(o, 0.025, 0.025, 2.2, gold, x * 0.75, 1.1, -0.8, 6);
    B(o, 1.7, 0.1, 0.1, gold, 0, 2.2, -0.8);
    const crank = mesh(new THREE.TorusGeometry(0.26, 0.05, 8, 20), gold, 0.95, 2.2, -0.75, o); B(crank, 0.5, 0.04, 0.04, gold, 0, 0, 0);
    dyn(crank); weld(o); anim.push(() => { at(); crank.rotation.z = m.s * 18; }); return o;
  } else if (m.skin === 'horse') {
    const body = std({ color: '#f4ead8', roughness: 0.45 }), red = std({ color: '#c8403a', roughness: 0.4 }), mane = std({ color: '#7a4a2a' });
    const rock = new THREE.Group(); o.add(rock);
    C(rock, 1.1, 1.0, 0.14, red, 0, -0.075, 0, 28); const rim = mesh(new THREE.TorusGeometry(1.08, 0.05, 8, 40), gold, 0, 0, 0, rock); rim.rotation.x = PI / 2;
    ball(rock, 0.55, body, 0, -0.55, 0, 20).scale.set(1.8, 0.85, 0.8);
    const neck = C(rock, 0.22, 0.34, 0.9, body, -1.05, -0.2, 0.55, 14); neck.rotation.z = 0.5;
    const head = ball(rock, 0.3, body, -1.4, 0.3, 0.55, 16); head.scale.set(1.35, 0.85, 0.75); ball(head, 0.055, std({ color: '#2a1a14' }), -0.12, 0.08, 0.27, 8);
    for (const s of [-1, 1]) C(rock, 0.01, 0.09, 0.22, mane, -1.25, 0.6, 0.55 + s * 0.12, 8);
    for (let k = 0; k < 5; k++) ball(rock, 0.14, mane, -0.75 - k * 0.13, -0.3 + k * 0.17, 0.55, 10);
    for (const s of [-1, 1]) { const run = mesh(new THREE.TorusGeometry(1.9, 0.09, 8, 30, 1.7), red, 0, 0.55, s * 0.45, rock); run.rotation.z = -PI / 2 - 0.85; for (const x of [-0.6, 0.6]) C(rock, 0.08, 0.08, 0.6, body, x, -0.95, s * 0.35, 10); }
    anim.push((t, w) => { at(); rock.rotation.z = m.going ? Math.sin(w.t * 7) * 0.09 : Math.sin(w.t * 1.6) * 0.02; }); dyn(rock); weld(o); return o;
  } else if (m.skin === 'drawer') {
    const inside = std({ color: '#e8c890' }), front = std({ color: '#b05a78', roughness: 0.4 });
    B(o, 2.3, 0.12, 1.9, inside, 0, -0.065, 0); for (const s of [-1, 1]) B(o, 0.1, 0.34, 1.9, front, s * 1.12, -0.2, 0); B(o, 2.34, 0.44, 0.14, front, 0, -0.23, 0.98); ball(o, 0.11, gold, 0, -0.22, 1.12);
    for (let k = -2; k <= 2; k++) B(o, 0.03, 0.006, 1.6, std({ color: '#c8a060' }), k * 0.4, 0.001, 0);
  } else if (m.type === 'striker') {
    // ふくらむベッド
    o.position.set(m.x, m.y, m.z);
    const qm = std({ map: pic('quilt', quilt), roughness: 0.85 }), puff = new THREE.Group(); o.add(puff);
    const q = new THREE.SphereGeometry(1.05, 32, 8, 0, PI * 2, 0, PI / 2); mesh(q, qm, 0, -0.16, 0, puff).scale.set(1, 0.17, 1);
    B(o, 2.1, 0.3, 2.2, std({ color: '#a85a48' }), 0, -0.34, 0);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { C(o, 0.09, 0.09, 0.7, wood, s * 1.05, -0.05, e * 1.1, 10); ball(o, 0.13, gold, s * 1.05, 0.34, e * 1.1); }
    B(o, 0.8, 0.14, 0.4, std({ color: '#fff6e8' }), 0, -0.06, 1.0);
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 0.9 ? Math.sin(a * 16) * Math.exp(-a * 4) : 0, ready = w.near === m ? 0.25 + 0.25 * Math.sin(t * 9) : 0; puff.scale.set(1 - k * 0.1, 1 + k * 3.2 + ready, 1 - k * 0.1); });
    dyn(puff); weld(o); return o;
  } else return null;
  anim.push(at); at(); weld(o);
  return o;
}

function goal(G) {
  const o = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
  o.position.set(x, G.h, z);
  const wicker = std({ color: '#c89050', roughness: 0.6 });
  for (let k = 0; k < 3; k++) { const t = mesh(new THREE.TorusGeometry(0.8 - k * 0.03, 0.06, 8, 40), wicker, 0, 0.04 + k * 0.05, 0, o); t.rotation.x = PI / 2; t.scale.z = 0.7; }
  const pad = mesh(new THREE.CircleGeometry(0.7, 32), std({ color: '#e8506a', roughness: 0.9, emissive: lin('#601020') }), 0, 0.015, 0, o); pad.rotation.x = -PI / 2;
  const ring = mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 40), std({ color: '#ffe0a0', emissive: lin('#ffc040'), emissiveIntensity: 2 }), 0, 0.03, 0, o); ring.rotation.x = PI / 2;
  return o;
}

export default {
  ground: -1.4, dust: [-0.12, 0.05, '#ffe2bc'], floor: { main: ['#d9b27c', '#c79a72'], matName: ['floor', 'floor'] },
  rail: { color: '#f4dcc0', roughness: 0.4 }, trim: null, skirt: 0.2, foe: null,
  mat(name) { return new THREE.MeshStandardMaterial({ map: pic('rail', planks(['#c8844a', '#d89858'], '#7a4a28')), roughness: 0.35, vertexColors: true, side: THREE.DoubleSide }); },
  side() { return std({ color: '#7a4a30', side: THREE.DoubleSide }); },
  sheet(s) { return s.skin === 'banister' ? null : new THREE.Group(); },
  check() { return new THREE.Group(); },
  goal, mover, build,
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#3a2c46'); q.addColorStop(0.45, '#7a5468'); q.addColorStop(0.75, '#b98478'); q.addColorStop(1, '#5a3c3c'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,224,190,${0.03 + r() * 0.08})`; g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * r() * 34, 0, PI * 2); g.fill(); }
  },
  mood(t, w, env) {
    const { camera, haze, dt } = env;
    haze.near = 40; haze.far = 140;
    const b = w.ball, a = (b.x - b.z) * S, floor = b.y - 0.3;
    if (!b.dead && t > 0.8) state.house.ROOMS.forEach(([, k, a0, a1], i) => { if (!state.lit[i] && a > a0 && a < a1 && floor > k * FH - 0.6 && floor < k * FH + 1.6) state.lit[i] = t; });
    if (!state.base || !state.moved) state.base = camera.position.length();
    // はじめと終わりは引いて家じゅうを見せ、小さな家の前では寄る
    const wide = w.done ? 1 : 1 - ease(clamp((w.t - 1.2) / 2.8));
    state.camK = w.done ? state.camK + (1 - state.camK) * (1 - Math.exp(-1.4 * dt)) : wide;
    const near = !w.done && Math.abs(b.y - FH - 0.3) < 0.5 ? ease(clamp(1 - Math.abs(a + 6) / 2.2)) : 0;
    const riding = !w.done && a < -9.6 && floor > FH + 0.2 && floor < 2 * FH - 0.2 ? 1 : 0;
    state.pan = (state.pan || 0) + (riding - (state.pan || 0)) * (1 - Math.exp(-1.6 * dt));
    state.peek = (state.peek || 0) + (near - (state.peek || 0)) * (1 - Math.exp(-3 * dt));
    const c = Math.max(state.camK, state.pan * 0.85), k = c < 0.001 ? 0 : c, p = state.peek < 0.001 ? 0 : state.peek;
    // 音楽室に灯りがついたら、ピアノの人形へ低く寄る。玉は画面に残り、向きは変えない
    const since = state.lit[4] && !w.done ? w.t - state.lit[4] : 0;
    const solo = since ? ease(clamp(since / CLOSE.in)) * (1 - ease(clamp((since - CLOSE.hold) / CLOSE.out))) : 0;
    state.end = w.done ? (state.end || 0) + dt : 0;
    const ending = state.end > CUT;
    state.V.visible = ending; camera.up.set(0, 1, 0);
    if (ending) { env.ball.visible = false; state.hidBall = true; return lookUp(camera, state.V, state.end - CUT); }
    if (state.hidBall) { env.ball.visible = true; state.hidBall = false; }
    if (!k && !p && !solo && !state.moved) return;
    state.moved = !!(k || p || solo);
    const D = state.base * (1 + k * (w.done ? 1.5 : 1.25) - p * 0.48);
    // 家の中心と、小さな家
    const cx = (-6.5) * S, cz = (-6.5) * S, hx = (mid(1) - 1 - 6) * S, hz = (mid(1) - 1 + 6) * S;
    const tx = (cx - b.x) * k + (hx - b.x) * p * 0.85, ty = ((w.done ? 9 : 6.5) - b.y) * k + (FH + 1.2 - b.y) * p * 0.85, tz = (cz - b.z) * k + (hz - b.z) * p * 0.85;
    camera.position.set(1, 0.98, 1).setLength(D); camera.lookAt(0, 0, 0);
    camera.position.x += tx; camera.position.y += ty; camera.position.z += tz;
    let near2 = Math.max(1, D - 45);
    if (solo) {
      const from = camera.position.clone(), aim = new THREE.Vector3(tx, ty, tz);
      const la = clamp(a * 0.25, -0.6, 0.6) - 0.15, d = mid(1) - 0.9;
      const to = new THREE.Vector3((d + la) * S - b.x, FH + 1.05 - b.y, (d - la) * S - b.z);
      aim.lerp(to, solo);
      const dist = 7.2 * Math.max(1, Math.min(1.9, 1.3 / camera.aspect)), at = new THREE.Vector3(1, 0.46, 1).setLength(dist).add(to);
      from.lerp(at, solo); camera.position.copy(from); camera.lookAt(aim);
      near2 = 1;
    }
    camera.far = D + 130; camera.near = near2; camera.updateProjectionMatrix();
  },
};
