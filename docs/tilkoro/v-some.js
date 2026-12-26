// 色の壺の町の見た目。町は段に積んだ家で埋め、玉は染め壺の色に染まる。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const stage = () => window.KatamukiStages.find((s) => s.id === 'some');
const A = () => stage().look && stage().about;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const q = clamp((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const CAM = new THREE.Vector3(1, 0.98, 1).normalize();
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const flat = (o) => { o.rotation.x = -Math.PI / 2; return o; };

// 共有する絵。どれも自分で作図する
const T = {};
function tile(name) {
  if (T[name]) return T[name];
  const draw = {
    plaster(g, s, r) {
      g.fillStyle = '#e9e4dc'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? `rgba(120,90,60,${0.03 + r() * 0.06})` : `rgba(255,255,255,${0.04 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * s, r() * s, 2 + r() * 22, 2 + r() * 14, r() * 3, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(80,55,35,.22)'; g.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; y += r() * 18; g.lineTo(x, y); } g.stroke(); }
    },
    cobble(g, s, r) {
      g.fillStyle = '#6d675f'; g.fillRect(0, 0, s, s);
      const n = 12, q = s / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = (i + (j % 2) / 2) * q, y = j * q, c = 190 + r() * 55 | 0;
        for (const o of [0, -s]) { g.fillStyle = `rgb(${c},${c - 6},${c - 14})`; g.beginPath(); g.roundRect(x + o + 2, y + 2, q - 4, q - 4, q * 0.28); g.fill(); }
      }
    },
    brick(g, s, r) {
      g.fillStyle = '#8a6450'; g.fillRect(0, 0, s, s);
      const rows = 16, h = s / rows, w = s / 8;
      for (let j = 0; j < rows; j++) for (let i = -1; i < 9; i++) { const c = 205 + r() * 50 | 0; g.fillStyle = `rgb(${c},${c - 12},${c - 22})`; g.fillRect(i * w + (j % 2) * w / 2 + 2, j * h + 2, w - 3, h - 3); }
    },
    zellige(g, s) {
      g.fillStyle = '#efe6d0'; g.fillRect(0, 0, s, s);
      const n = 4, q = s / n;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) star(g, i * q, j * q, q * 0.46, ['#1f4f8f', '#2f8f6a'][(i + j) % 2]);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { star(g, (i + 0.5) * q, (j + 0.5) * q, q * 0.3, '#c98a22'); star(g, (i + 0.5) * q, (j + 0.5) * q, q * 0.13, '#a8323a'); }
      g.strokeStyle = 'rgba(60,45,30,.35)'; g.lineWidth = 2;
      for (let k = 0; k <= n * 2; k++) { g.beginPath(); g.moveTo(k * q / 2, 0); g.lineTo(k * q / 2, s); g.moveTo(0, k * q / 2); g.lineTo(s, k * q / 2); g.stroke(); }
    },
    stone(g, s, r) {
      g.fillStyle = '#ded6c6'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,70,50' : '255,250,240'},${r() * 0.2})`; g.fillRect(r() * s, r() * s, 1 + r() * 5, 1 + r() * 4); }
      g.strokeStyle = 'rgba(90,70,50,.45)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); for (let k = 0; k < 4; k++) { const x = (k + r()) * s / 4; g.beginPath(); g.moveTo(x, i * s / 4); g.lineTo(x, (i + 1) * s / 4); g.stroke(); } }
    },
    wood(g, s, r) {
      for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(28,45%,${38 + r() * 14}%)`; g.fillRect(0, j * s / 8, s, s / 8 - 3); }
      g.strokeStyle = 'rgba(40,20,8,.3)'; for (let i = 0; i < 180; i++) { const y = r() * s; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(r() * s, y); g.lineTo(r() * s, y + (r() - 0.5) * 6); g.stroke(); }
    },
    weave(g, s, r) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < s; i += 4) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.09})`; g.fillRect(i, 0, 2, s); g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.08})`; g.fillRect(0, i, s, 2); }
    },
    lattice(g, s) { // 真ちゅうの灯の透かし
      g.clearRect(0, 0, s, s); g.translate(s / 2, s / 2); g.fillStyle = g.strokeStyle = '#ffd68a';
      for (let ring = 1; ring <= 3; ring++) { const rr = s * 0.14 * ring, n = 8 * ring; for (let i = 0; i < n; i++) { const a = i / n * TAU; star(g, Math.cos(a) * rr, Math.sin(a) * rr, s * 0.028, '#ffd68a'); } g.lineWidth = 2; g.beginPath(); g.arc(0, 0, rr + s * 0.045, 0, TAU); g.stroke(); }
      star(g, 0, 0, s * 0.09, '#ffd68a'); g.setTransform(1, 0, 0, 1, 0, 0);
    },
    rosette(g, s) { // 足あとから広がる模様
      g.clearRect(0, 0, s, s); g.translate(s / 2, s / 2); g.lineWidth = s * 0.018; g.strokeStyle = '#fff';
      for (const [rr, n] of [[0.46, 16], [0.33, 8], [0.18, 8]]) { g.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, q = s * rr * (i % 2 ? 0.74 : 1); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; star(g, Math.cos(a) * s * 0.255, Math.sin(a) * s * 0.255, s * 0.045, '#fff'); }
      star(g, 0, 0, s * 0.1, '#fff'); g.setTransform(1, 0, 0, 1, 0, 0);
    },
    dot(g, s) { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.6, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); },
  }[name];
  const t = canvasTex(name === 'dot' ? 64 : 512, (g, s) => draw(g, s, rng(name.length * 331 + 7)));
  return (T[name] = t);
}
function star(g, x, y, r, col) {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? r * 0.72 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath(); g.fill();
}

const FLOORS = {
  main: ['plaster', ['#d6a074', '#cb956a']], station: ['cobble', ['#b9bac4', '#adaeba']], fair: ['brick', ['#d98a5c', '#cd7e52']],
  parlor: ['plaster', ['#efdcbc', '#e5d0ae']], tower: ['stone', ['#d9c9a8', '#cdbd9c']], slide: ['brick', ['#e8a882', '#de9c78']], court: ['stone', ['#d9d2c4', '#cfc6b6']], sweets: ['stone', ['#d9c9a8', '#cdbd9c']],
};
const SHEET_LOOK = {
  vat: ['stone', '#cbb89a'], spout: ['wood', '#c99a66'], drape0: ['weave', '#ffffff'], drape1: ['weave', '#ffffff'], awning: ['weave', '#ffffff'], stairroad: ['stone', '#e8ddc8'], mosaic: ['plaster', '#e7c9a6'],
};
const STRIPES = {
  drape0: ['#c8343c', '#c8343c', '#f3e3c0', '#e8a228', '#f3e3c0'], drape1: ['#24458f', '#24458f', '#f3e3c0', '#2f9d6a', '#f3e3c0'], awning: ['#b92f48', '#f0d9ac', '#d8862a', '#f0d9ac'],
};

// 道の上の点。建物の高さと時刻の進みを決めるのに使う
function pathPoints(world) {
  const pts = [];
  const add = (x, y, z) => pts.push([x, y, z]);
  for (const c of world.level.cells.values()) add(c.x + 0.5, c.h[0], c.z + 0.5);
  for (const s of world.level.sheets) s.pts.forEach((p, i) => { if (i % 2 === 0) add(p[0], p[1], p[2]); });
  return pts;
}
// (x, z) に半幅 w の建物を置くとき、道の上の玉を隠さない高さの上限
function ceiling(pts, x, z, w) {
  let h = 1e9;
  for (const [px, py, pz] of pts) {
    const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
    if (d < w * 1.45 + 0.8) h = Math.min(h, py - 0.7);
    const t = (dx + dz) / 2, off = Math.abs(dx - dz) / 2;
    if (t > 0 && off < w + 0.9) h = Math.min(h, py + 0.98 * Math.max(0, t - w) - 0.3);
  }
  return h;
}

const S = { veil: [] }; // 町の時刻と色の状態
function waveMat(o) { // ゴールのあと、町じゅうに模様が広がる材質
  const m = phys(o);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWave = S.wave;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wq = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      wq = instanceMatrix * wq;
      #endif
      vW = wq.xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec4 uWave;').replace('#include <color_fragment>', `#include <color_fragment>
      float wd = distance(vW.xz, uWave.xy);
      float st = 0.;
      if (wd < uWave.z) {
        vec2 q = fract((vW.xz + vW.y * .7) / 2.2) - .5; float a = atan(q.y, q.x), r = length(q);
        st = step(r, .34 + .09 * cos(a * 8.)); float st2 = step(r, .17 + .04 * cos(a * 8.));
        float k = fract(floor(wd / 2.6) * .25);
        vec3 c = k < .2 ? vec3(.85,.5,.04) : k < .4 ? vec3(.55,.03,.05) : k < .6 ? vec3(.02,.06,.36) : vec3(.02,.3,.14);
        diffuseColor.rgb = mix(c, mix(vec3(.85,.75,.55), c * .5, st2), st) * 1.1;
        diffuseColor.rgb += vec3(1., .7, .3) * smoothstep(1.2, 0., uWave.z - wd);
      }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (wd < uWave.z) totalEmissiveRadiance += diffuseColor.rgb * (.08 + .4 * st) + vec3(1., .62, .2) * .55 * smoothstep(2., 0., uWave.z - wd);`);
  };
  return m;
}

// 場所ごとの主役の色と、家の型の出やすさ(土の箱, 高い塔, 吹き抜け, 物干しと敷物, 崩れた土壁, 緑の瓦)
const ZONES = {
  alley: { wall: ['#2a4f96', '#3a66ae', '#5f8cc4', '#1f3d7a', '#dfe4ea'], mix: [4, 1, 2, 2, 0, 2] },
  market: { wall: ['#eaa628', '#c93a2c', '#f2c24a', '#d9552e', '#ecd3a6'], mix: [2, 1, 1, 4, 1, 1] },
  cloth: { wall: ['#e4b27e', '#d99c6c', '#efd2a8', '#c9815a'], mix: [2, 1, 2, 3, 2, 1] },
  dye: { wall: ['#f4f0e4', '#e9e3d2', '#ded5c2', '#fbf8f0', '#cdbf9f'], mix: [3, 1, 1, 2, 3, 0] },
  roof: { wall: ['#e0788a', '#b0649c', '#f08a62', '#8a68a8', '#f4ac7c'], mix: [2, 2, 2, 3, 1, 1] },
  night: { wall: ['#6474bc', '#8494d4', '#d0a060', '#8068ac', '#5a8cc0'], mix: [2, 1, 3, 2, 0, 2] },
};
function zoneOf(x, z) {
  if (x > 37 && z > 14) return 'night';
  if (x < 17 && z > 27) return 'dye';
  if (x < 15.5 && z < 15) return 'alley';
  if (z < 16) return 'market';
  return x > 22 ? 'roof' : 'cloth';
}
// 葉の房。小さな葉を球のまわりに散らす
function tuft(n, rad, size, r) {
  const sh = new THREE.Shape([[0, -1], [0.45, 0], [0, 1], [-0.45, 0]].map((q) => new THREE.Vector2(q[0] * size, q[1] * size))), list = [];
  const e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const y = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - y * y), d = rad * (0.45 + r() * 0.55);
    list.push(new THREE.ShapeGeometry(sh).applyQuaternion(new THREE.Quaternion().setFromEuler(e.set(-Math.PI / 2 + (r() - 0.5) * 1.6, a, r() * TAU, 'YXZ'))).translate(Math.cos(a) * q * d, y * d * 0.8, Math.sin(a) * q * d));
  }
  return mergeGeometries(list);
}
const leafMat = () => new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide });

function houses(kit, pts) {
  const { group, x0, x1, z0, z1 } = kit, r = rng(91), ground = 1.5, list = [];
  const step = 2.3, EXTRA = [0.2, 0.4, 0.8, 0.4, 0.7, 1];
  for (let x = x0 - 16; x < x1 + 14; x += step) for (let z = z0 - 16; z < z1 + 14; z += step) {
    const px = x + (r() - 0.5) * 0.7, pz = z + (r() - 0.5) * 0.7;
    let w = 1.7 + r() * 0.9;
    if (px > -5.8 && px < 18 && pz > 29 && pz < 46) continue; // 染め場は空ける
    const zone = ZONES[zoneOf(px + (r() - 0.5) * 3, pz + (r() - 0.5) * 3)];
    let type = 0;
    for (let q = r() * zone.mix.reduce((a, b) => a + b, 0); (q -= zone.mix[type]) > 0; type++);
    const lim = ceiling(pts, px, pz, w / 2) - EXTRA[type];
    // 奥ほど高く積み、町が画面の外まで続くようにする
    const far = smooth(34, -14, px + pz);
    const top = Math.min(lim, ground + 1.2 + r() * 3.4 + far * 9 + (type === 1 ? 3.5 : 0));
    if (type === 1) w *= 0.74;
    if (top < ground + 0.8) continue;
    list.push({ x: px, z: pz, w, top, type, col: zone.wall[r() * zone.wall.length | 0] });
  }
  const map = tile('plaster'), mat = waveMat({ map, bumpMap: map, bumpScale: 2.4, roughness: 0.92 });
  const unit = new THREE.BoxGeometry(1, 1, 1), m = new THREE.Matrix4(), c = new THREE.Color();
  const inst = (geo, material, items, cast = true) => {
    const im = new THREE.InstancedMesh(geo, material, items.length);
    items.forEach((it, i) => { m.compose(new THREE.Vector3(...it.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, it.ry || 0, 0)), new THREE.Vector3(...(it.s || [1, 1, 1]))); im.setMatrixAt(i, m); if (it.col) im.setColorAt(i, c.set(it.col)); });
    im.castShadow = cast; im.receiveShadow = true; group.add(im); return im;
  };
  const body = [], lips = [], wins = [], doors = [], pots = [], leaves = [], sticks = [], inner = [], rugs = [], ruins = [], roofs = [], knobs = [];
  const CLOTH = ['#c8343c', '#24458f', '#e8a228', '#2f9d6a', '#f3e3c0'];
  const plant = (x, y, z, s) => { pots.push({ p: [x, y + 0.2 * s, z], s: [s, s, s], col: '#b4552f' }); leaves.push({ p: [x, y + 0.62 * s, z], s: [s, s, s], ry: r() * TAU, col: ['#3f8a45', '#5a9a3a', '#2f6f4a'][r() * 3 | 0] }); };
  for (const h of list) {
    const { x, z, w, top, col, type } = h, half = w / 2;
    body.push({ p: [x, (top + ground) / 2, z], s: [w, top - ground, w], col });
    const ring = (height, thick, c2) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lips.push({ p: [x + dx * (half - thick / 2), top + height / 2, z + dz * (half - thick / 2)], s: [dx ? thick : w, height, dz ? thick : w], col: c2 }); };
    const n = Math.floor((top - ground) / 1.7);
    for (let k = 0; k < n; k++) for (const face of [0, 1]) {
      if (r() < 0.45) continue;
      const u = (r() - 0.5) * (w - 0.8), y = top - 0.8 - k * 1.6, p = face ? [x + u, y, z + half + 0.012] : [x + half + 0.012, y, z + u];
      (r() < 0.7 ? wins : doors).push({ p, ry: face ? 0 : Math.PI / 2 });
    }
    if (type === 0) { ring(0.22, 0.14, col); if (r() < 0.5) plant(x + (r() - 0.5) * half, top, z + (r() - 0.5) * half, 1); }
    else if (type === 1) { // 塔: 軒と、見張りの小部屋の尖り屋根
      lips.push({ p: [x, top + 0.06, z], s: [w + 0.34, 0.13, w + 0.34], col: '#efe4c8' }, { p: [x, top + 0.45, z], s: [w * 0.6, 0.7, w * 0.6], col });
      wins.push({ p: [x, top + 0.45, z + w * 0.3 + 0.012] });
      roofs.push({ p: [x, top + 1.15, z], s: [w * 0.55, 0.75, w * 0.55], col: ['#2f8a68', '#c98a2c', '#2a5a9c'][r() * 3 | 0] });
      knobs.push({ p: [x, top + 1.55, z] });
    } else if (type === 2) { // 中庭の吹き抜け
      ring(0.8, 0.3, col);
      inner.push({ p: [x, top + 0.02, z], s: [w - 0.6, 1, w - 0.6] });
      lips.push({ p: [x, top + 0.08, z], s: [w * 0.22, 0.14, w * 0.22], col: '#2f9fc4' });
      for (const d of [-1, 1]) plant(x + d * w * 0.2, top, z - d * w * 0.2, 1.25);
    } else if (type === 3) { // 屋上の敷物と物干し
      ring(0.14, 0.12, col);
      rugs.push({ p: [x - w * 0.12, top + 0.03, z + w * 0.08], s: [w * 0.5, 1, w * 0.7], ry: (r() - 0.5) * 0.7, col: CLOTH[r() * 5 | 0] });
      sticks.push({ p: [x + w * 0.15, top + 0.8, z - w * 0.15], ry: r() * 3, col: '#6b4426' });
    } else if (type === 4) { // 崩れた土壁
      for (let i = 0; i < 9; i++) { const a = i / 9 * 4, side = a | 0, u = (a - side - 0.5) * w * 0.9, hh = 0.1 + r() * r() * 0.65, e = half - 0.13; lips.push({ p: [x + [u, e, -u, -e][side], top + hh / 2, z + [e, -u, -e, u][side]], s: [0.34 + r() * 0.3, hh, 0.26], col }); }
      ruins.push({ p: [x + (r() - 0.5) * w * 0.4, top - 0.5 - r(), z + half + 0.014], s: [0.5 + r() * 0.6, 0.4 + r() * 0.7, 1] }, { p: [x + half + 0.014, top - 0.5 - r(), z + (r() - 0.5) * w * 0.4], s: [0.5 + r() * 0.6, 0.4 + r() * 0.7, 1], ry: Math.PI / 2 });
    } else { // 緑の瓦の屋根
      lips.push({ p: [x, top + 0.07, z], s: [w + 0.3, 0.14, w + 0.3], col: '#e8dcc0' });
      roofs.push({ p: [x, top + 0.55, z], s: [w * 0.82, 0.85, w * 0.82], col: ['#2f8a68', '#3aa078', '#256f5a'][r() * 3 | 0] });
      knobs.push({ p: [x, top + 1.02, z] });
    }
  }
  inst(unit, mat, body); inst(unit, mat, lips, false);
  const arch = new THREE.Shape(); arch.moveTo(-0.2, -0.35); arch.lineTo(0.2, -0.35); arch.lineTo(0.2, 0.12); arch.absarc(0, 0.12, 0.2, 0, Math.PI); arch.lineTo(-0.2, -0.35);
  S.winMat = new THREE.MeshStandardMaterial({ color: '#2b1c16', emissive: lin('#ffb050'), emissiveIntensity: 0 });
  const ag = new THREE.ShapeGeometry(arch, 8);
  inst(ag, S.winMat, wins, false);
  inst(ag.clone().scale(1.5, 1.6, 1), new THREE.MeshStandardMaterial({ color: '#1f5f7a', roughness: 0.7 }), doors, false);
  inst(new THREE.CylinderGeometry(0.22, 0.15, 0.4, 7), new THREE.MeshStandardMaterial({ roughness: 0.7 }), pots, false);
  inst(tuft(12, 0.36, 0.2, rng(31)), leafMat(), leaves, false);
  const lie = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  inst(lie(), waveMat({ color: '#4a3a3c', map: tile('brick'), roughness: 0.9 }), inner, false);
  inst(lie(), waveMat({ map: tile('zellige'), roughness: 0.8 }), rugs, false);
  inst(new THREE.PlaneGeometry(1, 1), waveMat({ map: tile('brick'), color: '#b0744c', roughness: 0.95 }), ruins, false);
  inst(new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4), waveMat({ map: tile('brick'), roughness: 0.25, clearcoat: 1 }), roofs);
  inst(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ color: '#e0a83a', metalness: 0.9, roughness: 0.3 }), knobs, false);
  // 屋上の物干し
  inst(mergeGeometries([new THREE.BoxGeometry(0.05, 1.6, 0.05).translate(-0.7, 0, 0), new THREE.BoxGeometry(0.05, 1.6, 0.05).translate(0.7, 0, 0), new THREE.BoxGeometry(1.4, 0.03, 0.03).translate(0, 0.72, 0)]), new THREE.MeshStandardMaterial({ roughness: 0.8 }), sticks, false);
  const cloths = [];
  sticks.forEach((q, i) => { for (let j = 0; j < 2; j++) { const e = -0.34 + j * 0.68; cloths.push({ p: [q.p[0] + Math.cos(q.ry) * e, q.p[1] + 0.34, q.p[2] - Math.sin(q.ry) * e], ry: q.ry, s: [0.55, 0.55 + ((i + j) % 3) * 0.2, 1], col: CLOTH[(i + j * 2) % 5] }); } });
  inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85, map: tile('weave') }), cloths, false);
  // 町の地面
  const gm = waveMat({ map: tile('cobble').clone(), color: '#8d6a52', roughness: 0.95 }); gm.map.repeat.set(40, 40); gm.map.needsUpdate = true;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), gm); g.rotation.x = -Math.PI / 2; g.position.set((x0 + x1) / 2, ground, (z0 + z1) / 2); g.receiveShadow = true; group.add(g);
  return { inst, list };
}

// ---- 遠景: 丘と町の輪郭を霞で 3 段に重ね、画面の上の端に置く ----
function backdrop(kit) {
  const tex = canvasTex(1024, (g, s) => {
    const r = rng(63);
    g.clearRect(0, 0, s, s);
    const sky = g.createLinearGradient(0, 0, 0, s); sky.addColorStop(0, 'rgba(255,255,255,1)'); sky.addColorStop(0.55, 'rgba(255,255,255,.95)'); sky.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sky; g.fillRect(0, 0, s, s);
    const layer = (base, gray, draw) => {
      const q = g.createLinearGradient(0, base - 200, 0, s); q.addColorStop(0, `rgba(${gray},${gray},${gray},1)`); q.addColorStop(Math.min(0.9, 220 / (s - base + 200)), `rgba(${gray},${gray},${gray},.95)`); q.addColorStop(1, `rgba(255,255,255,0)`);
      g.fillStyle = q; g.beginPath(); g.moveTo(0, s); draw(base); g.lineTo(s, s); g.fill();
    };
    layer(360, 240, (b) => { for (let x = 0; x <= s; x += 16) g.lineTo(x, b - 110 - 130 * Math.sin(x / 120) - 60 * Math.sin(x / 47 + 2)); });
    const town = (h) => (b) => { let x = 0; while (x < s) { const w = 26 + r() * 48, y = b - r() * h; g.lineTo(x, y); if (r() < 0.14) { g.lineTo(x + w * 0.3, y); g.lineTo(x + w * 0.3, y - h); g.lineTo(x + w * 0.5, y - h - 50); g.lineTo(x + w * 0.7, y - h); g.lineTo(x + w * 0.7, y); } else if (r() < 0.2) { g.quadraticCurveTo(x + w / 2, y - w * 1.6, x + w, y); } g.lineTo(x + w, y); x += w; } };
    layer(560, 220, town(150));
    layer(780, 194, town(180));
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat));
  o.frustumCulled = false; o.renderOrder = 8; o.matrixAutoUpdate = false;
  const pos = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), scale = new THREE.Vector3();
  o.onBeforeRender = (renderer, scene, camera) => {
    const half = 10 * Math.tan((camera.fov || 30) * Math.PI / 360), h = half * 2 * 0.25;
    camera.getWorldDirection(fwd); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    pos.copy(camera.position).addScaledVector(fwd, 10).addScaledVector(up, half * 0.88 - h / 2);
    o.matrixWorld.compose(pos, camera.quaternion, scale.set(half * 2 * Math.max(1.1, camera.aspect * 1.05), h, 1));
  };
  o.updateMatrixWorld = () => {};
  kit.group.add(o); S.backdrop = mat;
}

// ---- 市と路地の小物 ----
function spiceHeap(x, y, z, col, s = 1) {
  const g = new THREE.Group(), r = 0.42 * s;
  const pot = cyl(r, r * 0.8, 0.3 * s, phys({ color: '#9a6a3c', roughness: 0.8, map: tile('weave') }), 18); pot.position.y = 0.15 * s;
  const cone = shade(new THREE.Mesh(new THREE.ConeGeometry(r * 0.94, 0.75 * s, 24), phys({ color: col, roughness: 0.95, sheen: 0.7, sheenColor: lin(col) }))); cone.position.y = 0.3 * s + 0.37 * s;
  g.add(pot, cone); g.position.set(x, y, z); return g;
}
function lantern(x, y, z, s = 1) {
  const g = new THREE.Group(), brass = phys({ color: '#c98f3a', metalness: 1, roughness: 0.3 });
  const glow = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: lin('#ffae45'), emissiveIntensity: 0.4 });
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * s, 0), glow); body.scale.y = 1.35;
  const cap = cyl(0.04, 0.15 * s, 0.14 * s, brass, 8); cap.position.y = 0.33 * s; const foot = cyl(0.14 * s, 0.05, 0.1 * s, brass, 8); foot.position.y = -0.32 * s;
  g.add(body, cap, foot); g.position.set(x, y, z); S.lamps.push(glow); return g;
}
function palm(x, y, z, h, r) {
  const g = new THREE.Group(), trunk = cyl(0.12, 0.22, h, phys({ color: '#8b6237', roughness: 0.9 }), 8); trunk.position.y = h / 2; g.add(trunk);
  const leaf = new THREE.PlaneGeometry(2.1, 0.45, 6, 1).translate(1.05, 0, 0);
  const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.1; p.setZ(i, 0); p.setY(i, p.getY(i) * (1 - u * u * 0.85)); p.setZ(i, -u * u * 0.9); }
  leaf.rotateX(-Math.PI / 2); leaf.computeVertexNormals();
  const gs = []; for (let i = 0; i < 9; i++) gs.push(leaf.clone().rotateZ(0.35).rotateY(i / 9 * TAU + r()));
  const crown = new THREE.Mesh(mergeGeometries(gs), phys({ color: '#3f7f3c', roughness: 0.8, side: THREE.DoubleSide })); crown.position.y = h; crown.castShadow = true; g.add(crown);
  g.position.set(x, y, z); return g;
}
function critter(kind, col) { // 猫、ロバ、ヤギ
  const g = new THREE.Group(), m = phys({ color: col, roughness: 0.85 }), dark = phys({ color: '#2b1c12', roughness: 0.8 });
  const add = (geo, mm, x, y, z, s) => { const o = shade(new THREE.Mesh(geo, mm)); o.position.set(x, y, z); if (s) o.scale.set(...s); g.add(o); return o; };
  const big = kind !== 'cat';
  add(new THREE.SphereGeometry(0.3, 14, 10), m, 0, big ? 0.55 : 0.24, 0, big ? [1.5, 0.95, 0.85] : [1.3, 0.8, 1]);
  const head = new THREE.Group(); head.position.set(0.42, big ? 0.85 : 0.34, 0); g.add(head);
  const h = shade(new THREE.Mesh(new THREE.SphereGeometry(big ? 0.17 : 0.17, 12, 10), m)); if (kind === 'donkey') h.scale.set(1.5, 0.95, 0.85); head.add(h);
  for (const s of [-1, 1]) {
    const e = shade(new THREE.Mesh(new THREE.ConeGeometry(0.055, kind === 'donkey' ? 0.34 : 0.14, 8), m)); e.position.set(-0.02, kind === 'donkey' ? 0.28 : 0.17, s * 0.09); head.add(e);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), dark); eye.position.set(kind === 'donkey' ? 0.18 : 0.14, 0.04, s * 0.08); head.add(eye);
    if (kind === 'goat') { const horn = shade(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 6), dark)); horn.position.set(-0.08, 0.2, s * 0.05); horn.rotation.z = 0.6; head.add(horn); }
    if (big) for (const t of [-0.28, 0.28]) add(new THREE.CylinderGeometry(0.045, 0.035, 0.45, 6), m, t, 0.24, s * 0.15);
  }
  add(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 6), m, -0.44, big ? 0.6 : 0.2, big ? 0 : 0.14).rotation.set(big ? 0 : Math.PI / 2 - 0.4, 0, big ? -0.5 : 0.7);
  g.userData.head = head; return g;
}

function furnish(kit, pts) {
  const { group, anim, world } = kit, r = rng(17), a = A();
  const put = (o, x, y, z) => { if (x !== undefined) o.position.set(x, y, z); group.add(o); return o; };
  const wood = phys({ color: '#8d5a32', roughness: 0.7, map: tile('wood') }), plasterW = waveMat({ color: '#e3b184', map: tile('plaster'), bumpMap: tile('plaster'), bumpScale: 2.4, roughness: 0.92 });

  // 路地: すだれの天井と、奥の壁
  for (let x = 3.4; x < 9.8; x += 0.62) { const s = box(0.07, 0.04, 3, wood); s.receiveShadow = false; put(s, x + (r() - 0.5) * 0.12, 14.4, 0.8); }
  for (let z = 2.6; z < 7.4; z += 0.62) { const s = box(3, 0.04, 0.07, wood); s.receiveShadow = false; put(s, 10.8, 14.4, z + (r() - 0.5) * 0.12); }
  const light = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 });
  const sunline = (x, z, w, d) => { const o = fx(flat(new THREE.Mesh(new THREE.PlaneGeometry(w, d), light))); o.receiveShadow = false; put(o, x, 12.015, z); };
  for (let x = 3.7; x < 9.8; x += 0.62) sunline(x, 1, 0.24, 2);
  for (let z = 2.9; z < 7.4; z += 0.62) sunline(11, z, 2, 0.24);
  for (const [x, z] of [[3.3, -0.4], [9.8, -0.4]]) { put(box(0.14, 2.6, 0.14, wood), x, 13.3, z); }
  put(box(6.6, 0.12, 0.12, wood), 6.6, 14.55, -0.4);
  // 路地の奥の高い壁と、尖ったアーチの扉
  const wall = (x, y, z, w, h, d) => { const b = box(w, h, d, plasterW); put(b, x, y + h / 2, z); const cap = box(w + 0.2, 0.2, d + 0.2, plasterW); put(cap, x, y + h + 0.1, z); return b; };
  wall(4.5, 1.5, -1.9, 11, 14, 1.6); wall(-1.4, 1.5, 1.6, 1.6, 14.4, 6);
  const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.quadraticCurveTo(w / 2, h + w * 0.42, 0, h + w * 0.62); s.quadraticCurveTo(-w / 2, h + w * 0.42, -w / 2, h); s.closePath(); return s; };
  const flatArch = (w, h, col, x, y, z, ry, em = 0) => { const o = new THREE.Mesh(new THREE.ShapeGeometry(arch(w, h), 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, emissive: lin(col), emissiveIntensity: em, side: THREE.DoubleSide })); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; group.add(o); return o; };
  for (const [x, col] of [[2.2, '#1f6f8f'], [5.4, '#2f7a52'], [8.6, '#1f4f9a']]) { flatArch(1.15, 1.5, '#e8c9a0', x, 12, -1.07, 0); flatArch(0.9, 1.35, col, x, 12, -1.05, 0); }
  const rug = (main, edge) => canvasTex(128, (g) => { g.fillStyle = edge; g.fillRect(0, 0, 128, 128); g.fillStyle = main; g.fillRect(12, 12, 104, 104); for (const [x, y, q] of [[64, 36, 16], [64, 64, 22], [64, 92, 16]]) { star(g, x, y, q, '#efe0bd'); star(g, x, y, q * 0.45, edge); } for (let i = 16; i < 112; i += 12) { star(g, 22, i, 4, '#efe0bd'); star(g, 106, i, 4, '#efe0bd'); } });
  [['#a8323a', '#24408f', 1.2], ['#24408f', '#c98a22', 3.9], ['#2f7a52', '#a8323a', 7.1]].forEach(([m, e, x]) => { const o = shade(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), new THREE.MeshStandardMaterial({ map: rug(m, e), roughness: 0.95 }))); put(o, x, 14.55, -1.06); });
  for (const x of [-0.2, 5.6, 9.6]) { const y = 15.2; put(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.8), S.winMat), x, y, -1.085); for (let i = -2; i <= 2; i++) { put(box(0.05, 0.8, 0.05, wood), x + i * 0.24, y, -1.05); put(box(1.1, 0.05, 0.05, wood), x, y + i * 0.2, -1.04); } }
  put(lantern(3.8, 13.9, -0.8), 3.8, 13.9, -0.8); put(lantern(7, 13.9, -0.8), 7, 13.9, -0.8);
  const cat = critter('cat', '#e08a3a'); put(cat, 6.4, 14.5, -0.6); cat.userData.head.position.x = 0.36;
  anim.push((t) => { cat.userData.head.rotation.x = Math.sin(t * 0.7) * 0.4; });
  // ひとりで歩くスリッパ
  const slip = [0, 1].map((i) => { const g = new THREE.Group(), m = phys({ color: '#f2c11f', roughness: 0.4, clearcoat: 0.5 }); const sole = shade(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), m)); sole.scale.set(1.5, 0.35, 0.8); const toe = shade(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), m)); toe.position.set(0.32, 0.04, 0); toe.rotation.z = -1.2; g.add(sole, toe); return put(g, 3 + i * 0.3, 12.08, -0.35 - i * 0.2); });
  anim.push((t) => slip.forEach((s, i) => { const x = 2.6 + ((t * 0.55 + i * 0.35) % 6.8); s.position.set(x, 12.08 + Math.max(0, Math.sin(t * 7 + i * 3.14)) * 0.14, -0.3 - i * 0.22); }));

  // 香辛料の市: 奥の高い棚と山、革、天幕
  const SPICE = ['#d5482a', '#e8a11c', '#8c9a2c', '#b9622a', '#d9c23a', '#7a3a28', '#c22c55'];
  const heaps = [], heapAt = (x, y, z, i, s) => heaps.push({ x, y, z, s, col: SPICE[i % SPICE.length] });
  for (let i = 0; i < 7; i++) heapAt(17.5 + i * 0.85, 11.05, 3.3, i, 1);
  for (let i = 0; i < 6; i++) heapAt(23.55, 11.05, 4.4 + i * 1.05, i + 3, 1.1);
  put(box(6.4, 0.4, 1, wood), 20, 10.85, 3.3); put(box(1, 0.4, 7, wood), 23.6, 10.85, 7.4);
  for (let i = 0; i < 6; i++) heapAt(17.8 + i * 0.95, 11.8, 2.35, i + 5, 0.8);
  put(box(6.4, 0.2, 0.8, wood), 20, 11.7, 2.35);
  const heapPart = (geo, mat) => { const im = shade(new THREE.InstancedMesh(geo, mat, heaps.length)), m4 = new THREE.Matrix4(); heaps.forEach((h, i) => im.setMatrixAt(i, m4.makeScale(h.s, h.s, h.s).setPosition(h.x, h.y, h.z))); return put(im); };
  heapPart(new THREE.CylinderGeometry(0.42, 0.336, 0.3, 18).translate(0, 0.15, 0), phys({ color: '#9a6a3c', roughness: 0.8, map: tile('weave') }));
  const cones = heapPart(new THREE.ConeGeometry(0.395, 0.75, 16).translate(0, 0.67, 0), phys({ roughness: 0.95, sheen: 0.4, sheenColor: lin('#ffd9a0') })), hc = new THREE.Color();
  heaps.forEach((h, i) => cones.setColorAt(i, hc.set(h.col)));
  for (const x of [17, 20.2, 23.4]) put(box(0.14, 3.4, 0.14, wood), x, 12.6, 2.0);
  const stripe = (cols) => canvasTex(128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(i * 16, 0, 16, 128); } });
  const awn = (x, y, z, w, d, cols, rx) => { const o = shade(new THREE.Mesh(new THREE.PlaneGeometry(w, d, 12, 4), phys({ map: stripe(cols), side: THREE.DoubleSide, roughness: 0.9 }))); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(Math.sin(p.getX(i) * 2.4)) * -0.12); o.geometry.computeVertexNormals(); o.rotation.x = -Math.PI / 2 + rx; return put(o, x, y, z); };
  awn(20.2, 14.3, 2.6, 6.8, 1.6, ['#b92f48', '#f0d9ac'], 0.28);
  // 天幕と渡した布が床に落とす影
  const shadeMat = new THREE.MeshBasicMaterial({ color: '#4a1840', transparent: true, opacity: 0.36, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  for (const [x, z, w, d] of [[20, 4.55, 5.6, 0.55], [20, 5.7, 5.6, 0.4], [20, 8.7, 5.6, 0.7], [20, 10.25, 5.6, 0.3]]) put(fx(flat(new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadeMat))), x, 11.014, z);
  // 革の干し場
  for (let i = 0; i < 6; i++) { const s = new THREE.Shape([[-0.35, -0.45], [-0.12, -0.3], [0.12, -0.3], [0.35, -0.45], [0.3, 0], [0.42, 0.4], [0.1, 0.3], [-0.1, 0.3], [-0.42, 0.4], [-0.3, 0]].map((q) => new THREE.Vector2(...q))); const o = shade(new THREE.Mesh(new THREE.ShapeGeometry(s), phys({ color: ['#a8522a', '#c98c3a', '#8f2f2f', '#d8b070'][i % 4], roughness: 0.6, side: THREE.DoubleSide }))); o.rotation.y = -Math.PI / 2; put(o, 16.2, 12.45, 0.6 + i * 0.72); }
  put(box(0.08, 0.08, 4.6, wood), 16.2, 12.95, 2.4);
  for (const [x, z] of [[18.2, 3.2], [23.3, 10.4]]) put(lantern(x, 13.2, z), x, 13.2, z);
  // くしゃみするロバ
  const donkey = critter('donkey', '#8d8478'); put(donkey, 24.6, 11.0, 9.6); donkey.rotation.y = Math.PI * 0.9;
  put(box(1.4, 0.25, 1.4, wood), 24.6, 10.87, 9.6);
  const puff = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: '#e8a11c', transparent: true, opacity: 0.75, depthWrite: false }), 30)); group.add(puff);
  const m4 = new THREE.Matrix4();
  anim.push((t) => {
    const k = (t % 5) / 5, on = k < 0.22, q = k / 0.22;
    donkey.userData.head.rotation.z = k > 0.85 ? (k - 0.85) * 3 : on ? -0.5 * (1 - q) : 0;
    for (let i = 0; i < 30; i++) { const s = on ? (1 - q) * 1.4 : 0, an = i * 2.4; m4.makeScale(s, s, s).setPosition(23.7 - q * (1 + (i % 5) * 0.25), 11.85 + Math.sin(an) * 0.45 * q + q * 0.3, 9.9 + Math.cos(an) * 0.5 * q); puff.setMatrixAt(i, m4); }
    puff.instanceMatrix.needsUpdate = true;
  });

  // 布の屋根のまわりの、染め糸の束
  const skein = new THREE.TorusGeometry(0.24, 0.09, 6, 12).scale(0.8, 1.9, 0.8);
  const DC = Object.values(a.DYES);
  const hang = (x, y, z, n, dx, dz) => {
    const im = new THREE.InstancedMesh(skein, phys({ roughness: 0.9, sheen: 1, sheenColor: lin('#ffffff') }), n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { m4.makeRotationY(Math.atan2(dx, dz) + Math.PI / 2).setPosition(x + dx * i * 0.55, y, z + dz * i * 0.55); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(DC[(i >> 1) % 4])); }
    im.castShadow = true; group.add(im);
    const rod = box(Math.abs(dx) ? n * 0.55 + 0.3 : 0.07, 0.07, Math.abs(dz) ? n * 0.55 + 0.3 : 0.07, wood); put(rod, x + dx * (n - 1) * 0.275, y + 0.46, z + dz * (n - 1) * 0.275);
    for (const e of [-0.4, n - 0.6]) put(box(0.09, 3, 0.09, wood), x + dx * e * 0.55, y - 1.04, z + dz * e * 0.55);
  };
  hang(17.8, 11.5, 13.6, 10, 0, 1); hang(7.5, 9.6, 21.3, 16, 0.66, 0); hang(1.2, 8.6, 25, 9, 0, 1);

  // 夕焼けの空を横切って風になびく長い布。夕方だけ見せる
  const flags = [['#e8323c', 41, 14.4, 30, 0.9], ['#ffb020', 47.7, 14.5, 21.2, 0.6], ['#8a3ab0', 43, 13, 25, 0.7], ['#20b098', 35, 12.8, 24, 0.6], ['#f0568a', 29.5, 12.4, 28.5, 0.75]].map(([col, x, fy, z, w], i) => {
    const geo = new THREE.PlaneGeometry(11, w, 36, 2), base = geo.attributes.position.array.slice();
    const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, map: tile('weave'), emissive: lin(col), emissiveIntensity: 0.25, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    o.position.set(x, fy, z); o.rotation.y = Math.PI / 4 + (i % 2 ? 0.2 : -0.15); o.frustumCulled = false; group.add(o);
    return { o, geo, base, i };
  });
  anim.push((t) => { const on = S.h > 1.6 && S.h < 2.4; for (const f of flags) { f.o.visible = on; if (!on) continue; const p = f.geo.attributes.position; for (let k = 0; k < p.count; k++) { const x = f.base[k * 3], y = f.base[k * 3 + 1], u = x / 11 + 0.5, a = x * 0.9 - t * 4 + f.i; p.setXYZ(k, x, y + Math.sin(a) * 0.6 * u + Math.sin(x * 0.4 - t * 1.7) * 0.5, Math.cos(a * 0.8) * 0.5 * u); } p.needsUpdate = true; f.geo.computeVertexNormals(); } });

  // 染め場: 蜂の巣のように並ぶ石の壺
  dyeYard(kit, pts, put);

  // 屋上の太鼓のまわりと、町の遠くの塔(遠景だけ)
  const minaret = new THREE.Group(), mm = waveMat({ color: '#c9845c', map: tile('brick'), roughness: 0.9 });
  const t1 = box(3.2, 17, 3.2, mm); t1.position.y = 8.5; const t2 = box(3.6, 0.5, 3.6, mm); t2.position.y = 17.2; const t3 = box(1.7, 2.6, 1.7, mm); t3.position.y = 18.7;
  const dome = shade(new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.1, 4), phys({ color: '#2f7a62', roughness: 0.4 }))); dome.position.y = 20.55; dome.rotation.y = Math.PI / 4;
  minaret.add(t1, t2, t3, dome); put(minaret, 16, 1, -12);
  for (const [x, y, z, h] of [[33.5, 8, 17, 6], [23, 7, 37.5, 5.5], [55, 6.5, 27, 5], [-3, 7, 18, 6.5], [38, 6, 37, 5], [14, 7, 17, 5]]) if (ceiling(pts, x, z, 1.5) > y + h - 1) put(palm(x, y - 2, z, h + 1, r));
  for (const [x, z] of [[27.4, 22.4], [30.6, 25.6], [17.5, 31.5], [20.5, 34.5]]) { const y = x > 24 ? 12.47 : 12; put(box(0.1, 1.4, 0.1, wood), x, y + 0.7, z); put(lantern(x, y + 1.55, z, 0.9), x, y + 1.55, z); }

  courtyard(kit, put, wall, flatArch);
}

function wet(m) { // ぬれた照りと、輪になって広がるさざ波
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = S.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vL = position.xz;
      #ifdef USE_INSTANCING
      vL += instanceMatrix[3].xz * 3.7;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;uniform float uT;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vL - floor(vL / 4.) * 4. - 2.;
      float ring = sin(length(vL - floor(vL / 1.9) * 1.9 - .95) * 17. - uT * 3.5);
      diffuseColor.rgb *= 1. + .28 * smoothstep(.55, 1., ring) - .12 * smoothstep(.5, 1., -ring);
      float glint = max(0., sin(vL.x * 7. + uT * 1.3 + sin(vL.y * 3.)) * sin(vL.y * 9. - uT));
      diffuseColor.rgb += .35 * pow(glint, 8.);`);
  };
  return m;
}

function dyeYard(kit, pts, put) {
  const { group, anim } = kit, r = rng(5), a = A();
  const DC = Object.values(a.DYES), list = [];
  const stone = phys({ color: '#cdbb9b', map: tile('stone'), bumpMap: tile('stone'), bumpScale: 3, roughness: 0.85 });
  const D = 2.28;
  for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) {
    const x = -3.4 + i * D + (j % 2) * D / 2 + (r() - 0.5) * 0.12, z = 29.6 + j * D * 0.866 + (r() - 0.5) * 0.12;
    const k = 0.68 + r() * 0.32;
    if (a.VATS.some((v) => Math.hypot(v.x - x, v.z - z) < 2.35 + 1.2 * k) || (x > 10.9 && z < 36.4) || (z < 31.6 && x < 6.8 && x > 0.8)) continue;
    const lim = ceiling(pts, x, z, 1.1), y = Math.min(lim - 0.2, 4.9 + r() * 0.8);
    if (y < 3) continue;
    list.push({ x, z, y, k, col: DC[(i + j * 2 + (r() * 2 | 0)) % 4] });
  }
  const m4 = new THREE.Matrix4(), c = new THREE.Color(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const ringG = new THREE.LatheGeometry([[1.22, -3.6], [1.22, 0.02], [1.12, 0.12], [0.98, 0.1], [0.9, -0.1], [0.82, -0.6]].map((q) => new THREE.Vector2(...q)), 14);
  const rings = new THREE.InstancedMesh(ringG, stone, list.length);
  const liquid = new THREE.InstancedMesh(new THREE.CircleGeometry(0.93, 16).rotateX(-Math.PI / 2), wet(phys({ roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 })), list.length);
  const swirl = fx(new THREE.InstancedMesh(new THREE.RingGeometry(0.35, 0.42, 8, 1, 0, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.22, depthWrite: false }), list.length));
  const place = (im, i, x, y, z, sx, sy, sz, ry = 0) => im.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, ry), s3.set(sx, sy, sz)));
  list.forEach((v, i) => { place(rings, i, v.x, v.y, v.z, v.k, 1, v.k); place(liquid, i, v.x, v.y - 0.07, v.z, v.k, 1, v.k); liquid.setColorAt(i, c.set(v.col)); });
  rings.receiveShadow = liquid.receiveShadow = true; group.add(rings, liquid, swirl);
  anim.push((t) => { list.forEach((v, i) => place(swirl, i, v.x, v.y - 0.06, v.z, v.k, 1, v.k, t * 0.5 + i)); swirl.instanceMatrix.needsUpdate = true; });
  // 縁から流れた染料の垂れ。見える側(手前)に寄せる
  const drips = [];
  for (const v of list) for (let i = 0; i < 4; i++) drips.push({ x: v.x, z: v.z, y: v.y, q: 1.235 * v.k, col: v.col, w: 0.6 + r(), h: 0.25 + r() * r() * 1.4 });
  for (const v of a.VATS) for (let i = 0; i < 16; i++) drips.push({ x: v.x, z: v.z, y: v.y - 0.05, q: 2.28, col: a.DYES[v.dye], w: 0.8 + r() * 1.6, h: 0.3 + r() * r() * 2.2 });
  const dg = new THREE.CylinderGeometry(0.06, 0.025, 1, 4, 1, true).translate(0, -0.5, 0);
  const drip = new THREE.InstancedMesh(dg, phys({ roughness: 0.15, clearcoat: 1 }), drips.length);
  drips.forEach((d, i) => { const an = Math.PI / 4 + (r() - 0.5) * 3; place(drip, i, d.x + Math.sin(an) * d.q, d.y + 0.08, d.z + Math.cos(an) * d.q, d.w, d.h, 0.35, an); drip.setColorAt(i, c.set(d.col)); });
  group.add(drip);
  // 壺の中で働く人。腰まで浸かって布を踏み、身をかがめる
  const crew = list.filter((v) => v.k > 0.82 && a.VATS.every((q) => Math.hypot(v.x - q.x, v.z - q.z) > 3.6) && v.x > -2 && v.z > 31).filter((v, i) => i % 3 === 0).slice(0, 8);
  const man = (geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, crew.length); im.castShadow = true; im.frustumCulled = false; group.add(im); return im; };
  const cloth = man(mergeGeometries([new THREE.CylinderGeometry(0.15, 0.24, 0.6, 8).translate(0, 0.3, 0), new THREE.BoxGeometry(0.08, 0.08, 0.42).translate(-0.17, 0.42, 0.2), new THREE.BoxGeometry(0.08, 0.08, 0.42).translate(0.17, 0.42, 0.2)]), phys({ roughness: 0.85 }));
  const face = man(new THREE.SphereGeometry(0.13, 8, 6).translate(0, 0.73, 0), phys({ color: '#b97f57', roughness: 0.7 }));
  const hat = man(new THREE.SphereGeometry(0.15, 10, 6, 0, TAU, 0, 1.4).translate(0, 0.76, 0), phys({ color: '#f4efe0', roughness: 0.8 }));
  const wrung = man(new THREE.TorusGeometry(0.17, 0.07, 6, 12).rotateX(Math.PI / 2).translate(0, 0.3, 0.45), phys({ roughness: 0.7 }));
  crew.forEach((v, i) => { cloth.setColorAt(i, c.set(['#fdf8ea', '#3a70c0', '#fdf8ea', '#d8483a'][i % 4])); wrung.setColorAt(i, c.set(v.col)); });
  const e = new THREE.Euler();
  anim.push((t) => { crew.forEach((v, i) => { const k = Math.sin(t * 2.2 + i * 1.7); m4.compose(v3.set(v.x, v.y - 0.2 + Math.abs(k) * 0.09, v.z), q4.setFromEuler(e.set(0.25 + k * 0.25, i * 2.1 + Math.sin(t * 0.4 + i) * 0.4, k * 0.12, 'YXZ')), s3.set(1.5, 1.5, 1.5)); for (const im of [cloth, face, hat, wrung]) im.setMatrixAt(i, m4); }); for (const im of [cloth, face, hat, wrung]) im.instanceMatrix.needsUpdate = true; });
  // 匂い立つ湯気
  const puffs = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tile('dot'), transparent: true, opacity: 0.17, depthWrite: false }), 90)); puffs.frustumCulled = false; group.add(puffs);
  const face2 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(CAM, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP));
  anim.push((t) => { for (let i = 0; i < 90; i++) { const v = list[(i * 7) % list.length], k = (t * 0.16 + i * 0.137) % 1, sc = Math.sin(k * Math.PI) * (0.8 + k * 1.3); puffs.setMatrixAt(i, m4.compose(v3.set(v.x + Math.sin(t * 0.7 + i) * 0.3 - k * 0.6, v.y + 0.2 + k * 2.4, v.z + Math.cos(i * 2.3) * 0.3), face2, s3.set(sc, sc * 1.15, 1))); } puffs.instanceMatrix.needsUpdate = true; });
  // 干した革の色の列を掛けた、白い石灰の壁
  const lime = waveMat({ color: '#f2eee0', map: tile('plaster'), bumpMap: tile('plaster'), bumpScale: 2.4, roughness: 0.95 });
  const wallX = -5.2, wall = box(0.8, 8.4, 17, lime); put(wall, wallX, 5.7, 37.5); put(box(1.1, 0.25, 17.2, lime), wallX, 10, 37.5);
  const skin = new THREE.Shape([[-0.1, 0.52], [0.1, 0.52], [0.13, 0.36], [0.28, 0.33], [0.5, 0.46], [0.52, 0.32], [0.34, 0.18], [0.3, 0], [0.34, -0.2], [0.52, -0.36], [0.46, -0.48], [0.25, -0.36], [0.06, -0.4], [0, -0.55], [-0.06, -0.4], [-0.25, -0.36], [-0.46, -0.48], [-0.52, -0.36], [-0.34, -0.2], [-0.3, 0], [-0.34, 0.18], [-0.52, 0.32], [-0.5, 0.46], [-0.28, 0.33], [-0.13, 0.36]].map((q) => new THREE.Vector2(...q)));
  const HIDE = ['#f0b020', '#c2303a', '#2b4a9c', '#2f9d6a', '#a8602c'], hides = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 16; i++) hides.push({ p: [wallX + 0.43, 9.2 - row * 1.12 + (i % 2) * 0.07, 29.9 + i * 1.02], ry: Math.PI / 2, col: HIDE[(row + (i / 4 | 0)) % 5] });
  for (let i = 0; i < 3; i++) hides.push({ p: [12.6 + i, 4.9, 35.03], ry: 0, col: HIDE[i] });
  const hg = new THREE.InstancedMesh(new THREE.ShapeGeometry(skin), phys({ map: tile('weave'), roughness: 0.6, side: THREE.DoubleSide }), hides.length);
  hides.forEach((h, i) => { place(hg, i, ...h.p, 1.05, 1.05, 1, h.ry); hg.setColorAt(i, c.set(h.col)); });
  hg.receiveShadow = true; group.add(hg);

  // 道の壺の液と、縁の色の跡
  for (const v of a.VATS) {
    const col = a.DYES[v.dye];
    const liq = fx(new THREE.Mesh(new THREE.CircleGeometry(1.35, 40).rotateX(-Math.PI / 2), wet(new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.86, depthWrite: false }))));
    put(liq, v.x, v.y + 0.11, v.z);
    const lip = shade(new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.17, 6, 40).rotateX(Math.PI / 2), stone)); put(lip, v.x, v.y - 0.02, v.z);
    const base = cyl(2.15, 2.3, v.y - 2.2, stone, 32, true); put(base, v.x, (v.y - 0.2 + 1.8) / 2, v.z);
    const splat = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 8).rotateX(-Math.PI / 2), phys({ color: col, roughness: 0.25, clearcoat: 1 }), 26);
    for (let i = 0; i < 26; i++) { const an = r() * TAU, q = 1.45 + r() * 0.45, s = 0.4 + r(); m4.makeScale(s, 1, s).setPosition(v.x + Math.cos(an) * q, v.y + 0.22 * (q / 2) ** 2 + 0.025, v.z + Math.sin(an) * q); splat.setMatrixAt(i, m4); }
    group.add(splat);
    const ripple = fx(new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })));
    put(ripple, v.x, v.y + 0.13, v.z); v.ripple = ripple;
  }
  anim.push((t, w) => { for (const v of a.VATS) { const d = Math.hypot(w.ball.x - v.x, w.ball.z - v.z), on = d < 1.7 && w.ball.y < v.y + 1, k = (t * 1.6) % 1; v.ripple.scale.setScalar(on ? 0.35 + k * 1.1 : 0.01); v.ripple.material.opacity = on ? 0.75 * (1 - k) : 0; v.ripple.position.x = on ? w.ball.x : v.x; v.ripple.position.z = on ? w.ball.z : v.z; } });
  // 藍に染まって眠る猫
  const cat = critter('cat', '#3152b8'); put(cat, 12.3, 5.75, 39.6); cat.rotation.y = -2.2;
  const paw = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 8).rotateX(-Math.PI / 2), phys({ color: '#24408f', roughness: 0.3 }), 9);
  for (let i = 0; i < 9; i++) { m4.makeTranslation(12.4 + i * 0.3, 6.29, 34.7 - i * 0.1 + (i % 2) * 0.18); paw.setMatrixAt(i, m4); }
  group.add(paw);
}

function courtyard(kit, put, wall, flatArch) {
  const { group, anim } = kit, a = A(), C = a.COURT, F = a.FOUNTAIN, y = C.y;
  // 奥の 2 面は高い壁、手前は低く
  wall(C.x + C.w / 2, 1.5, C.z - 1.3, C.w + 2, y + 3.2 - 1.5, 1);
  const west = (z, d) => wall(C.x - 0.75, 1.5, z, 0.9, y + 1.3 - 1.5, d);
  west(31.7, 1.8); west(38.6, 2.8);
  for (let i = 0; i < 4; i++) { const x = C.x + 1.2 + i * 2.2; flatArch(1.5, 1.45, '#1f4f8f', x, y, C.z - 0.79, 0); flatArch(1.2, 1.3, '#3a2012', x, y, C.z - 0.775, 0); put(lantern(x + 1.1, y + 2.3, C.z - 0.6), x + 1.1, y + 2.3, C.z - 0.6); }
  const band = new THREE.Mesh(new THREE.PlaneGeometry(C.w + 2, 0.7), phys({ map: tile('zellige').clone(), roughness: 0.3 })); band.material.map.repeat.set(9, 0.6); band.material.map.needsUpdate = true; put(band, C.x + C.w / 2, y + 2.75, C.z - 0.79);
  // 壁を回る灯の透かし模様
  S.patterns = [];
  for (let i = 0; i < 4; i++) {
    const p = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: tile('lattice'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
    put(p, C.x + 1 + i * 2.4, y + 1.6, C.z - 0.76 + i * 0.004); S.patterns.push(p);
    const f = fx(flat(new THREE.Mesh(p.geometry, p.material.clone()))); put(f, C.x + 1.5 + (i % 2) * 6, y + 0.02 + i * 0.003, C.z + 1.6 + (i >> 1) * 5.4); S.patterns.push(f);
  }
  anim.push((t) => S.patterns.forEach((p, i) => { p.rotation.z = t * 0.25 * (i % 3 ? 1 : -1) + i; }));
  // ざくろの木と、ヤギが登った木
  const tree = (x, ty, z, s, fruit) => {
    const g = new THREE.Group(), bark = phys({ color: '#6f4a2c', roughness: 0.9 }), leaf = leafMat();
    const trunk = cyl(0.14 * s, 0.3 * s, 2 * s, bark, 7); trunk.position.y = s; g.add(trunk);
    const r = rng(3 + x | 0), n = [];
    const crown = new THREE.InstancedMesh(tuft(90, 0.66 * s, 0.17 * s, r), leaf, 9), m9 = new THREE.Matrix4(), tint = new THREE.Color();
    for (let i = 0; i < 9; i++) { const p = new THREE.Vector3((r() - 0.5) * 2 * s, (2 + r() * 0.8) * s, (r() - 0.5) * 2 * s); crown.setMatrixAt(i, m9.makeRotationY(r() * TAU).setPosition(p)); crown.setColorAt(i, tint.set(['#4d8a36', '#6aa03c', '#37703a'][i % 3])); n.push(p); }
    crown.castShadow = true; g.add(crown);
    if (fruit) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), phys({ color: '#d0332c', roughness: 0.35, clearcoat: 0.6 }), 24), m4 = new THREE.Matrix4(); for (let i = 0; i < 24; i++) { const p = n[i % 7]; m4.makeTranslation(p.x + (r() - 0.3) * s, p.y + (r() - 0.2) * 0.8 * s, p.z + (r() - 0.3) * s); im.setMatrixAt(i, m4); } g.add(im); }
    g.position.set(x, ty, z); group.add(g); return g;
  };
  tree(C.x + 9.6, y - 2.4, C.z + 1, 1, true);
  const gt = tree(C.x + 11.5, y - 4, C.z + 6.5, 1.5);
  [[-0.9, 4.1, 0.9], [0.8, 4.5, -0.2], [0.2, 3.2, 1.5]].forEach(([gx, gy, gz], i) => { const goat = critter('goat', ['#f1ead8', '#3a2a20', '#b98a58'][i]); goat.position.set(gx, gy, gz); goat.rotation.y = 2 + i * 1.9; goat.scale.setScalar(0.85); gt.add(goat); anim.push((t) => { goat.userData.head.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.3; }); });
  // ミント茶が高いところから注がれる
  const silver = phys({ color: '#d9dde0', metalness: 1, roughness: 0.18 });
  const tx = C.x + 8, tz = C.z + 1.1;
  const table = cyl(0.75, 0.75, 0.08, phys({ color: '#ffffff', map: tile('zellige'), roughness: 0.3 }), 8); put(table, tx, y + 0.4, tz); put(cyl(0.12, 0.3, 0.4, silver, 8), tx, y + 0.2, tz);
  const pot = new THREE.Group(); const body = shade(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), silver)); const lid = shade(new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.3, 14), silver)); lid.position.y = 0.34; const spout = cyl(0.03, 0.06, 0.45, silver, 8); spout.position.set(-0.32, 0.07, 0); spout.rotation.z = 1.0; pot.add(body, lid, spout); put(pot, tx + 0.55, y + 2.2, tz); pot.rotation.z = 0.55;
  const glasses = [[-0.05, 0], [0.3, 0.3], [-0.35, 0.3]];
  for (const [gx, gz] of glasses) { const g = cyl(0.11, 0.08, 0.25, new THREE.MeshPhysicalMaterial({ color: '#d8a93a', roughness: 0.05, transparent: true, opacity: 0.75 }), 12); put(g, tx + gx, y + 0.57, tz + gz); }
  const stream = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 1.45, 8), new THREE.MeshBasicMaterial({ color: '#e0a830', transparent: true, opacity: 0.85 }))); put(stream, tx + 0.02, y + 1.35, tz);
  anim.push((t) => { const k = 1 + 0.4 * Math.sin(t * 17); stream.scale.set(k, 1, k); pot.position.y = y + 2.2 + Math.sin(t * 1.7) * 0.05; });
  // 噴水の水柱
  const drops = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 4), new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.85 }), 120)); group.add(drops);
  const m4 = new THREE.Matrix4();
  anim.push((t) => { for (let i = 0; i < 120; i++) { const k = (t * 0.8 + i / 120 * 7) % 1, an = i * 0.524, q = 0.15 + k * 0.85; m4.makeTranslation(F.x + Math.cos(an) * q, y + 0.6 + 2.2 * k * (1 - k) * (i % 2 ? 1 : 0.6), F.z + Math.sin(an) * q); drops.setMatrixAt(i, m4); } drops.instanceMatrix.needsUpdate = true; });
}

// ---- 玉の色、通った跡、時刻 ----
function paintBall(kit) {
  const { group, world } = kit, a = A();
  const N = 700, marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tile('dot'), transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), N);
  fx(marks); marks.frustumCulled = false; group.add(marks);
  const M = 36, blooms = [];
  for (let i = 0; i < M; i++) { const o = fx(flat(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tile('rosette'), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })))); o.visible = false; group.add(o); blooms.push(o); }
  const big = fx(flat(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tile('rosette'), transparent: true, opacity: 0, depthWrite: false, color: '#ffd45a', blending: THREE.AdditiveBlending })))); big.visible = false; group.add(big);
  S.paint = { marks, blooms, big, m4: new THREE.Matrix4(), c: new THREE.Color(), col: new THREE.Color('#ffffff') };
  S.reset();
  // 染まった玉は壺の色に紛れるので、白い輪で囲む
  const rc = document.createElement('canvas'); rc.width = rc.height = 128;
  const rg = rc.getContext('2d');
  for (const [lw, style] of [[14, 'rgba(40,20,10,0.55)'], [7, '#ffffff']]) { rg.lineWidth = lw; rg.strokeStyle = style; rg.beginPath(); rg.arc(64, 64, 52, 0, 7); rg.stroke(); }
  const halo = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(rc), transparent: true, depthTest: false, depthWrite: false })));
  halo.material.map.colorSpace = THREE.SRGBColorSpace; halo.scale.setScalar(0.88); halo.renderOrder = 10; halo.visible = false; group.add(halo);
  const hex = [a.DYES.saffron, a.DYES.pomegranate, a.DYES.indigo, a.DYES.mint];
  S.ticks.push((t, w) => {
    const p = S.paint, b = w.ball;
    if (w !== S.world) { S.world = w; S.reset(); }
    for (const v of a.VATS) if (Math.hypot(b.x - v.x, b.z - v.z) < 1.5 && b.y < v.y + 0.9 && S.dye !== a.DYES[v.dye]) { S.dye = a.DYES[v.dye]; S.dyedAt = t; }
    const inCourt = b.x > a.COURT.x && b.z > a.COURT.z && b.y > a.COURT.y - 0.5;
    if (inCourt && S.unravel === null) S.unravel = t;
    const dt = Math.min(0.1, Math.max(0, t - (S.last ?? t))); S.last = t;
    const want = p.c.set(S.unravel !== null ? '#ffffff' : S.dye || '#ffffff');
    p.col.lerp(want, 1 - Math.exp(-(S.unravel !== null ? 0.7 : 5) * dt));
    halo.visible = !!S.dye && S.unravel === null && !b.dead; halo.position.set(b.x, b.y, b.z);
    // 通った跡に色の筋を残す
    if (S.dye && b.ground && !b.dead && S.unravel === null && Math.hypot(b.x - S.mx, b.z - S.mz) > 0.16) {
      S.mx = b.x; S.mz = b.z;
      p.m4.compose(new THREE.Vector3(b.x, b.y - 0.28 + (S.n % 5) * 0.001, b.z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1).setScalar(0.8 + (S.n % 3) * 0.18));
      p.marks.setMatrixAt(S.n % N, p.m4); p.marks.setColorAt(S.n % N, p.col); S.n++; p.marks.count = Math.min(S.n, N); p.marks.instanceMatrix.needsUpdate = true; p.marks.instanceColor.needsUpdate = true;
    }
    // 中庭では、足あとから模様が開く
    if (S.unravel !== null && b.ground && Math.hypot(b.x - S.bx, b.z - S.bz) > 0.95) {
      S.bx = b.x; S.bz = b.z; const i = S.k++ % M, o = blooms[i];
      o.visible = true; o.material.color.set(hex[i % 4]); o.position.set(b.x, b.y - 0.285 + (i % 9) * 0.002, b.z); o.userData.born = t;
    }
    for (const o of blooms) { if (!o.visible) continue; const k = smooth(0, 2.2, t - o.userData.born); o.scale.setScalar(0.4 + k * 3.4); o.material.opacity = 0.9 - k * 0.2; o.rotation.z = (1 - k) * 2; }
    if (w.done && S.doneAt === null) S.doneAt = t;
    const g = stage().build && w.level.goal, gx = g.x + g.w / 2, gz = g.z + g.d / 2;
    const k = S.doneAt === null ? 0 : t - S.doneAt;
    S.wave.value.set(gx, gz, S.doneAt === null ? -1 : k * 11, 0);
    big.visible = S.doneAt !== null; if (big.visible) { big.position.set(gx, a.COURT.y + 0.06, gz); big.scale.setScalar(1 + k * 9); big.rotation.z = k * 0.4; big.material.opacity = Math.max(0, 0.8 - k * 0.2); }
    S.time.value = t;
  });
}

// 進みに応じた時刻。0 早朝、1 昼、2 夕焼け、3 夜
function hour(b) {
  if (b.y > 11.5 && b.z < 14 && b.x < 16) return 0;
  if (b.x > 36 && b.z > 25.5) return 2.3 + smooth(27, 35, b.z) * 0.7;
  if (b.x > 16.5 && b.z > 20 && b.y > 9.5) return 2;
  if (b.z > 20.5) return 1;
  return 0.55 + smooth(6, 16, b.z) * 0.45;
}
const HOURS = [
  { sun: '#8aa8ff', p: 1.7, at: [-20, 22, 6], sky: '#5f8cff', g: '#27305a', haze: '#5670b8', fill: 1.3, win: 0.5, lamp: 2.6, env: 0.28 },
  { sun: '#fff2d8', p: 3.6, at: [-10, 44, 8], sky: '#cfe6ff', g: '#d9a878', haze: '#f3dcb4', fill: 0.35, win: 0, lamp: 0.2, env: 0.75 },
  { sun: '#ffb070', p: 3.8, at: [-18, 22, 26], sky: '#b09ae8', g: '#8a4a5c', haze: '#e8927c', fill: 1.3, win: 1.1, lamp: 2, env: 0.32 },
  { sun: '#9ab0ff', p: 1.7, at: [-12, 30, -4], sky: '#6a86e8', g: '#6a4050', haze: '#3a4a92', fill: 1.55, win: 2.8, lamp: 3.6, env: 0.45 },
];

export default {
  ground: 1.5,
  dust: [0.06, 0.32, '#ffe2ae'],
  floor: Object.fromEntries(Object.entries(FLOORS).map(([k, v]) => [k, v[1]])),
  trim: { color: '#efd9b4', roughness: 0.7 },
  rail: { color: '#e9c493', roughness: 0.8 },
  skirt: Infinity,
  mat(name) {
    if (name === 'sweets') { const map = tile('stone'), m = phys({ map, bumpMap: map, bumpScale: 2.2, vertexColors: true, roughness: 0.85, transparent: true }); S.veil.push(m); return m; }
    if (FLOORS[name]) { const map = tile(FLOORS[name][0]); return (name === 'court' ? waveMat : phys)({ map, bumpMap: map, bumpScale: name === 'court' ? 0.6 : 2.2, vertexColors: true, roughness: name === 'court' ? 0.28 : 0.85, clearcoat: name === 'court' ? 0.7 : 0 }); }
    const [t] = SHEET_LOOK[name] || ['plaster'], map = tile(t);
    return phys({ map, bumpMap: map, bumpScale: 2, vertexColors: true, roughness: name === 'stairroad' ? 0.3 : 0.82 });
  },
  // 吊り籠の手前に立つ建物。籠が昇るあいだは透かす
  side(name) { const m = waveMat({ color: '#d79a6e', map: tile('plaster'), bumpMap: tile('plaster'), bumpScale: 2.4, roughness: 0.92, side: THREE.DoubleSide, transparent: name === 'sweets' }); if (name === 'sweets') S.veil.push(m); return m; },
  paint(s, u, v) {
    const stripes = STRIPES[s.skin];
    if (stripes) return stripes[Math.floor((s.skin === 'awning' ? u * 24 : v * 11)) % stripes.length];
    if (s.skin === 'stairroad' && (v < 0.2 || v > 0.8)) return Object.values(A().DYES)[Math.floor(u * 22) % 4];
    if (s.skin === 'vat') {
      const vat = A().VATS.reduce((best, q) => { const p = s.pts[0]; return Math.hypot(p[0] - q.x, p[2] - q.z) < Math.hypot(p[0] - best.x, p[2] - best.z) ? q : best; });
      return v < 0.62 ? '#' + new THREE.Color(A().DYES[vat.dye]).lerp(new THREE.Color('#d8c8aa'), smooth(0.4, 0.62, v)).getHexString() : '#d8c8aa';
    }
    return SHEET_LOOK[s.skin]?.[1] || '#e0b890';
  },
  // タイルの道。玉が近づくと、まわりを回っていたタイルが降りて並ぶ
  sheet(s, kit) {
    if (s.skin !== 'mosaic') return null;
    const line = s.line, tiles = [], COL = ['#1f4f8f', '#efe4c8', '#2f8f6a', '#c98a22', '#a8323a', '#efe4c8'], r = rng(77);
    for (let u = 0.008; u < 1; u += 0.034) {
      const p = line(u), q = line(u + 0.01), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1;
      for (let j = -2; j <= 2; j++) { const e = j * 0.47; tiles.push({ home: new THREE.Vector3(p[0] - dz / l * e, p[1] + p[5] * e * e + 0.02, p[2] + dx / l * e), yaw: Math.atan2(dx, dz), col: COL[(j + 2 + tiles.length) % COL.length], a: r() * TAU, q: 0.8 + r() * 1.3, h: 0.2 + r() * 1.3, k: 0 }); }
    }
    const shape = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.26, Math.sin(a) * 0.26); }
    const im = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }).rotateX(Math.PI / 2), phys({ roughness: 0.2, clearcoat: 1 }), tiles.length), c = new THREE.Color();
    tiles.forEach((t, i) => im.setColorAt(i, c.set(t.col)));
    im.receiveShadow = true; im.frustumCulled = false;
    const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    let last = 0, seen = null;
    im.count = tiles.length;
    S.mosaic = (t, w) => {
      const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
      if (w !== seen) { seen = w; for (const q of tiles) q.k = 0; }
      const b = w.ball;
      tiles.forEach((q, i) => {
        const d = Math.hypot(b.x - q.home.x, b.z - q.home.z), near = d < 5.5 && Math.abs(b.y - q.home.y) < 3;
        q.k = clamp(q.k + (near ? dt * 2.4 * clamp(1.8 - d / 5.5, 0.5, 1.5) : 0), 0, 1);
        if (near && d < 1.5) q.k = Math.max(q.k, 0.985);
        const k = smooth(0, 1, q.k), off = 1 - k, an = q.a + t * 1.4 + off * 5;
        pos.set(q.home.x + Math.cos(an) * q.q * off, q.home.y + q.h * off + Math.sin(off * Math.PI) * 0.5, q.home.z + Math.sin(an) * q.q * off);
        // 遠いタイルは見せない。近づくと現れて回りながら降りる
        one.setScalar(q.k > 0.98 ? 1 : Math.max(q.k, smooth(7.5, 5.5, d)) * (q.k * 0.45 + 0.55));
        quat.setFromEuler(e.set(off * 2.2 * Math.sin(q.a), q.yaw + off * 6, off * 2.2 * Math.cos(q.a)));
        m4.compose(pos, quat, one); im.setMatrixAt(i, m4);
      });
      im.instanceMatrix.needsUpdate = true;
    };
    return im;
  },
  mover(m, kit) {
    const g = new THREE.Group(), wood = phys({ color: '#8d5a32', roughness: 0.7, map: tile('wood') });
    if (m.skin === 'spice') { g.add(spiceHeap(0, 0, 0, ['#e8a11c', '#d5482a', '#8c9a2c'][Math.floor(m.x) % 3], 1.15)); kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); }); return g; }
    if (m.skin === 'cart') {
      const bed = box(1.05, 0.28, 0.75, wood); bed.position.y = 0.32; g.add(bed);
      for (const s of [-1, 1]) { const wh = shade(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20), wood)); wh.position.set(0, 0.26, s * 0.45); g.add(wh); }
      const r = rng(9), mint = phys({ color: '#3fae5a', roughness: 0.9, flatShading: true });
      for (let i = 0; i < 16; i++) { const l = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 + r() * 0.08, 0), mint)); l.position.set((r() - 0.5) * 0.8, 0.55 + r() * 0.2, (r() - 0.5) * 0.5); g.add(l); }
      kit.anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
    }
    if (m.skin === 'drum') {
      const shell = cyl(m.r, m.r * 0.78, 0.45, phys({ color: '#a8522a', map: tile('wood'), roughness: 0.6 }), 24); shell.position.y = -0.23; g.add(shell);
      const skin = cyl(m.r * 0.96, m.r * 0.96, 0.02, phys({ color: '#f1dfb8', map: tile('weave'), roughness: 0.7 }), 32); skin.position.y = 0.002; g.add(skin);
      const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.06, 8, 40).rotateX(Math.PI / 2), phys({ color: '#c98f3a', metalness: 1, roughness: 0.3 }))); g.add(rim);
      const mallet = new THREE.Group(); const stick = box(1.2, 0.1, 0.1, wood); stick.position.x = 0.6; const head = cyl(0.2, 0.2, 0.45, wood, 16); head.position.x = 0; head.rotation.x = Math.PI / 2; mallet.add(stick, head); mallet.position.set(-1.5, 0.45, 0); g.add(mallet);
      const arrow = fx(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 3), new THREE.MeshBasicMaterial({ color: '#ffd45a', transparent: true, opacity: 0.8 }))); arrow.rotation.z = -Math.PI / 2; g.add(arrow);
      g.position.set(m.x, m.y, m.z);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = a > 0 && a < 0.6 ? Math.exp(-a * 6) : 0; skin.position.y = 0.002 - Math.sin(a * 30) * k * 0.08; mallet.rotation.z = a > 0 && a < 0.3 ? 0.1 : 0.9 + Math.sin(t * 2) * 0.1; arrow.position.set(m.r + 0.5 + Math.sin(t * 4) * 0.15, 0.15, 0); });
      return g;
    }
    if (m.skin === 'hoist') {
      const floor = box(m.hw * 2, m.th * 2, m.hd * 2, phys({ color: '#c99a5a', map: tile('weave'), roughness: 0.8 })); floor.position.y = -m.th; g.add(floor);
      const rope = phys({ color: '#d9c190', roughness: 0.9 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const rr = cyl(0.025, 0.025, 2.4, rope, 6); rr.position.set(sx * 0.46, 1.15, sz * 0.46); rr.rotation.set(sz * -0.38, 0, sx * 0.38); g.add(rr); }
      for (const sz of [-1, 1]) { const e = box(m.hw * 2, 0.34, 0.1, wood); e.position.set(0, 0.17, sz * (m.hd - 0.05)); g.add(e); }
      const top = new THREE.Group(); const beam = box(0.18, 0.18, 3, wood); top.add(beam); for (const sz of [-1.45, 1.45]) { const p = box(0.18, 12, 0.18, wood); p.position.set(0, -6, sz); top.add(p); }
      const wheel = shade(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 24), wood)); wheel.position.y = -0.1; top.add(wheel); top.position.set(m.a[0], m.b[1] + 2.9, m.a[2]); kit.base.add(top);
      const line = cyl(0.03, 0.03, 1, rope, 6); kit.base.add(line);
      kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); const y0 = m.py + 2.2, y1 = m.b[1] + 2.6; line.position.set(m.px, (y0 + y1) / 2, m.pz); line.scale.y = Math.max(0.01, y1 - y0); wheel.rotation.z = m.py * 2.6; });
      return g;
    }
    if (m.skin === 'fountain') {
      const zel = phys({ color: '#ffffff', map: tile('zellige'), roughness: 0.2, clearcoat: 1 }), marble = phys({ color: '#f1ece0', map: tile('stone'), roughness: 0.3, clearcoat: 0.6 });
      const basin = cyl(m.r, m.r, m.tall, zel, 8, true); basin.position.y = m.tall / 2; basin.material.side = THREE.DoubleSide; g.add(basin);
      const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.09, 8, 8).rotateX(Math.PI / 2), marble)); rim.position.y = m.tall; g.add(rim);
      const water = cyl(m.r * 0.93, m.r * 0.93, 0.02, phys({ color: '#3a9fc4', roughness: 0.05, clearcoat: 1, emissive: lin('#1a6a9a'), emissiveIntensity: 0.35 }), 8); water.position.y = m.tall - 0.1; g.add(water);
      const stem = cyl(0.09, 0.16, 0.55, marble, 10); stem.position.y = m.tall + 0.1; const bowl = cyl(0.34, 0.16, 0.14, marble, 16); bowl.position.y = m.tall + 0.42; g.add(stem, bowl);
      g.position.set(m.x, m.y, m.z); return g;
    }
    return null;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const p = fx(flat(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tile('rosette'), color: '#ffd45a', transparent: true, depthWrite: false })))); p.position.set(x, G.h + 0.03, z); g.add(p);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 64).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffcf5a'), emissiveIntensity: 3 })); g.add(ring);
    kit.anim.push((t) => { p.rotation.z = t * 0.4; ring.position.set(x, G.h + 0.35 + Math.sin(t * 2) * 0.2, z); });
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), y = c.h;
    const mats = [];
    for (const [dx, dz] of [[0.2, 0.2], [c.w - 0.2, c.d - 0.2], [0.2, c.d - 0.2], [c.w - 0.2, 0.2]]) {
      const m = new THREE.MeshStandardMaterial({ color: '#7a5a2a', emissive: lin('#ffae45'), emissiveIntensity: 0.1 }); mats.push(m);
      const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), m); o.position.set(c.x + dx, y + 0.12, c.z + dz); g.add(o);
    }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; for (const m of mats) m.emissiveIntensity = on ? 2.4 : 0.15 + 0.1 * Math.sin(t * 3); });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#8d6a68'); q.addColorStop(1, '#4a2c22'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    S.wave = S.wave || { value: new THREE.Vector4(0, 0, -1, 0) };
    S.lamps = []; S.world = null; S.ticks = []; S.time = S.time || { value: 0 }; S.peek = 0; S.dist = 0;
    S.reset = () => { S.dye = null; S.unravel = null; S.doneAt = null; S.n = 0; S.k = 0; S.mx = S.bx = 0; S.mz = S.bz = 0; S.last = null; S.h = null; if (S.paint) { S.paint.marks.count = 0; S.paint.col.set('#ffffff'); for (const o of S.paint.blooms) o.visible = false; } };
    const pts = pathPoints(kit.world);
    houses(kit, pts); furnish(kit, pts); paintBall(kit); backdrop(kit);
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, ball, camera, dt } = env, b = w.ball;
    for (const f of S.ticks) f(t, w);
    S.mosaic?.(t, w);
    const hidden = b.x > 13.5 && b.x < 17 && b.z > 30 && b.z < 36 && b.y < 12.1;
    for (const m of S.veil) { m.opacity += ((hidden ? 0.22 : 1) - m.opacity) * Math.min(1, dt * 7); m.depthWrite = m.opacity > 0.9; }
    const want = hour(b); S.h = S.h === null || S.h === undefined ? want : S.h + (want - S.h) * (1 - Math.exp(-1.6 * dt));
    const i = clamp(Math.floor(S.h), 0, 2), k = clamp(S.h - i, 0, 1), P = HOURS[i], Q = HOURS[i + 1];
    const mix = (key) => new THREE.Color(P[key]).lerp(new THREE.Color(Q[key]), k), num = (key) => P[key] + (Q[key] - P[key]) * k;
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(...P.at.map((v, n) => v + (Q.at[n] - v) * k));
    fill.color.copy(mix('sky')); fill.groundColor.copy(mix('g')); fill.intensity = num('fill'); rim.color.copy(mix('sky'));
    haze.color.copy(mix('haze')); haze.near = 16; haze.far = 75;
    scene.environmentIntensity = num('env');
    if (S.winMat) S.winMat.emissiveIntensity = num('win');
    for (const m of S.lamps) m.emissiveIntensity = num('lamp') * 0.8;
    if (S.patterns) S.patterns.forEach((p, n) => { p.material.opacity = smooth(2.3, 3, S.h) * (n % 2 ? 0.55 : 0.8); });
    // 染め場では引いて、壺の並びを見せる
    const yard = smooth(20, 6, b.x) * smooth(27, 31, b.z), fly = b.fly ? 1 : 0;
    S.fov = (S.fov || 30) + (30 + yard * 8 + fly * 6 - (S.fov || 30)) * (1 - Math.exp(-2 * dt));
    if (Math.abs(camera.fov - S.fov) > 0.02) { camera.fov = S.fov; camera.updateProjectionMatrix(); }
    S.backdrop?.color.copy(mix('haze'));
    // 藍の壺では、身を乗り出してのぞき込むように寄る。向きは変えないので操作は同じ
    const v = A().VATS[2], near = Math.hypot(b.x - v.x, b.z - v.z) < 2 && Math.abs(b.y - v.y) < 1.6 ? 1 : 0;
    if (!S.peek) S.dist = camera.position.length();
    if (near || S.peek) {
      S.peek += (near - S.peek) * (1 - Math.exp(-3 * dt)); if (S.peek < 0.002) S.peek = 0;
      camera.position.set(1, 0.98 - 0.08 * S.peek, 1).setLength(S.dist * (1 - 0.36 * S.peek)); camera.lookAt(0, 0, 0);
    }
    const m = ball.userData.rich;
    if (m && S.paint) { m.color.copy(S.paint.col); m.emissive.copy(S.paint.col).multiplyScalar(S.dye || S.unravel !== null ? 0.12 + (S.h > 2.5 ? 0.18 : 0) : 0.06); }
  },
};
