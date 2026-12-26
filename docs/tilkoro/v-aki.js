// 屋根いっぱいの秋の見た目。段々畑、白壁と黒い瓦の村、丸ざるに干した秋の実り。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const q = clamp((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const A = () => window.KatamukiStages.find((s) => s.id === 'aki').about;
const std = (o) => new THREE.MeshStandardMaterial(o);
const fx = (m) => { m.userData.fx = true; return m; };
const col = (c) => new THREE.Color(c);
const S = {};

// ---- 絵 ----
const cache = {};
const pic = (name, size, draw) => (cache[name] ||= canvasTex(size, (g, s) => draw(g, s, rng(name.length * 733 + 11))));
function blob(g, x, y, rx, ry, a, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); }
const pickOf = (r, list) => list[Math.floor(r() * list.length)];
const KINDS = ['chili', 'mum', 'corn', 'bean', 'pumpkin'];
const HUES = { chili: ['#c9261b', '#e0432a', '#a81712', '#ee5a22'], mum: ['#f6c21c', '#ffd93a', '#eea512', '#fbe488'], corn: ['#f2b01e', '#ffcf45', '#e88c14', '#f9dd7a'], bean: ['#7d9a34', '#a9b94a', '#5e7d2e', '#c9b45a'], pumpkin: ['#e8741a', '#f29329', '#c95c12', '#f5ae3c'] };
// ざるの上の実り。縁に竹の編み目が見える
function trayTex(kind) {
  return pic('tray-' + kind, 256, (g, s, r) => {
    g.fillStyle = '#c59a5c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 12) { g.fillStyle = 'rgba(90,55,20,.35)'; g.fillRect(i, 0, 3, s); g.fillRect(0, i, s, 3); }
    g.save(); g.beginPath(); g.arc(s / 2, s / 2, s * 0.43, 0, TAU); g.clip(); g.fillStyle = HUES[kind][2]; g.fillRect(0, 0, s, s);
    for (let k = 0; k < (kind === 'chili' ? 700 : 900); k++) {
      const x = r() * s, y = r() * s, c = pickOf(r, HUES[kind]), a = r() * TAU;
      if (kind === 'chili') { blob(g, x + 2, y + 2, 14, 3.5, a, 'rgba(60,0,0,.45)'); blob(g, x, y, 14, 3.5, a, c); blob(g, x - 2, y - 1, 7, 1, a, 'rgba(255,210,180,.6)'); }
      else if (kind === 'mum') { for (let j = 0; j < 7; j++) blob(g, x + Math.cos(j * 0.9) * 5, y + Math.sin(j * 0.9) * 5, 5, 2.2, j * 0.9, c); blob(g, x, y, 2.6, 2.6, 0, '#b86a08'); }
      else if (kind === 'corn') { blob(g, x + 1, y + 1, 5, 6, a, 'rgba(90,40,0,.35)'); blob(g, x, y, 5, 6, a, c); blob(g, x - 1, y - 2, 1.6, 1.6, 0, '#fff3c0'); }
      else { blob(g, x + 1, y + 2, 6, 4.5, a, 'rgba(20,30,0,.45)'); blob(g, x, y, 6, 4.5, a, c); blob(g, x - 1, y - 1, 1.5, 1.2, 0, 'rgba(255,255,220,.8)'); }
    }
    g.restore(); g.strokeStyle = '#8a5f2c'; g.lineWidth = 8; g.beginPath(); g.arc(s / 2, s / 2, s * 0.465, 0, TAU); g.stroke();
  });
}
const carpetTex = () => pic('aki-carpet', 512, (g, s, r) => {
  g.fillStyle = '#a81a10'; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 1700; k++) { const x = r() * s, y = r() * s, a = r() * TAU, c = pickOf(r, HUES.chili); for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { if (Math.abs(x + ox - s / 2) > s / 2 + 20 || Math.abs(y + oy - s / 2) > s / 2 + 20) continue; blob(g, x + ox + 2, y + oy + 3, 17, 4.5, a, 'rgba(50,0,0,.45)'); blob(g, x + ox, y + oy, 17, 4.5, a, c); blob(g, x + ox - 3, y + oy - 1, 8, 1.3, a, 'rgba(255,215,185,.55)'); } }
});
const millTex = () => pic('aki-mill', 512, (g, s, r) => {
  const c = s / 2;
  g.fillStyle = '#cdbfa4'; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 2500; k++) blob(g, r() * s, r() * s, 1 + r() * 3, 1 + r() * 3, 0, `rgba(${r() < 0.5 ? '80,66,50' : '255,245,220'},${r() * 0.45})`);
  for (let i = 0; i < 8; i++) {
    g.save(); g.translate(c, c); g.rotate(i / 8 * TAU); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, c * 0.9, 0, TAU / 8); g.closePath(); g.clip();
    g.rotate(TAU / 16); for (let y = -c; y < c; y += 30) { g.fillStyle = 'rgba(80,64,46,.85)'; g.fillRect(0, y, c, 9); g.fillStyle = 'rgba(255,246,220,.6)'; g.fillRect(0, y + 9, c, 4); }
    g.restore();
  }
  g.strokeStyle = '#8a7658'; g.lineWidth = 12; for (const q of [0.22, 0.93]) { g.beginPath(); g.arc(c, c, c * q, 0, TAU); g.stroke(); }
  g.fillStyle = '#e8b83a'; g.beginPath(); g.arc(c, c, c * 0.15, 0, TAU); g.fill();
  for (let k = 0; k < 900; k++) { const a = r() * TAU, q = c * (0.91 + r() * 0.09); blob(g, c + Math.cos(a) * q, c + Math.sin(a) * q, 4, 4, 0, '#f2c440'); }
});
const soilTex = () => pic('soil', 512, (g, s, r) => {
  g.fillStyle = '#d9c29c'; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 2600; k++) blob(g, r() * s, r() * s, 1 + r() * 7, 1 + r() * 4, r() * 3, `rgba(${r() < 0.5 ? '90,55,25' : '255,235,200'},${0.15 + r() * 0.3})`);
  g.lineWidth = 3; for (let k = 0; k < 1100; k++) { const x = r() * s, y = r() * s; g.strokeStyle = pickOf(r, ['#e9c566', '#b99a45', '#8f9a4a']); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 16, y - 4 - r() * 13); g.stroke(); }
});
const grassTex = () => pic('aki-grass', 512, (g, s, r) => {
  g.fillStyle = '#a9ae6c'; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 7000; k++) { const x = r() * s, y = r() * s; g.strokeStyle = pickOf(r, ['#6f8a34', '#c9c474', '#8a9a40', '#e6d58a', '#5d7430']); g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y - 5 - r() * 12); g.stroke(); }
  for (let k = 0; k < 60; k++) { const x = r() * s, y = r() * s; for (let j = 0; j < 6; j++) blob(g, x + Math.cos(j) * 5, y + Math.sin(j) * 5, 4, 2, j, '#ffe04a'); }
});
// 割り竹の縁台
const deckTex = () => pic('deck', 512, (g, s, r) => {
  const n = 16, h = s / n;
  for (let i = 0; i < n; i++) {
    const v = r(); g.fillStyle = `hsl(${34 + v * 10},${45 + v * 15}%,${56 + r() * 16}%)`; g.fillRect(0, i * h, s, h);
    g.fillStyle = 'rgba(255,250,220,.45)'; g.fillRect(0, i * h + h * 0.22, s, h * 0.18); g.fillStyle = 'rgba(60,30,5,.6)'; g.fillRect(0, i * h + h - 4, s, 4);
    for (let k = 0; k < 3; k++) { const x = r() * s; g.fillStyle = 'rgba(80,45,10,.55)'; g.fillRect(x, i * h, 5, h - 4); }
  }
});
// 黒い瓦の波。縦の列ごとに丸みがつく
const tileTex = () => pic('tiles', 512, (g, s, r) => {
  const n = 8, w = s / n;
  for (let i = 0; i < n; i++) {
    const q = g.createLinearGradient(i * w, 0, (i + 1) * w, 0); q.addColorStop(0, '#2b2f38'); q.addColorStop(0.5, '#9aa3b2'); q.addColorStop(1, '#2b2f38'); g.fillStyle = q; g.fillRect(i * w, 0, w, s);
    for (let j = 0; j < 16; j++) { g.strokeStyle = 'rgba(10,12,18,.65)'; g.lineWidth = 4; g.beginPath(); g.arc((i + 0.5) * w, j * s / 16 - 8, w * 0.55, 0.5, 2.64); g.stroke(); }
  }
  for (let k = 0; k < 500; k++) blob(g, r() * s, r() * s, 2 + r() * 5, 2 + r() * 3, r() * 3, `rgba(150,170,90,${r() * 0.3})`);
});
const stoneTex = () => pic('aki-stone', 512, (g, s, r) => {
  g.fillStyle = '#5d5a55'; g.fillRect(0, 0, s, s);
  for (let j = 0; j < 8; j++) for (let x = -(j % 2) * 50; x < s;) {
    const w = 60 + r() * 80, v = 165 + r() * 60; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.beginPath(); g.roundRect(x + 3, j * 64 + 3, w - 6, 58, 14); g.fill();
    for (let k = 0; k < 40; k++) blob(g, x + r() * w, j * 64 + r() * 60, 1 + r() * 4, 1 + r() * 3, 0, `rgba(60,55,45,${r() * 0.3})`); x += w;
  }
});
const cobbleTex = () => pic('aki-cobble', 512, (g, s, r) => {
  g.fillStyle = '#7b6450'; g.fillRect(0, 0, s, s);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const v = r() * 40; blob(g, (i + 0.5 + (j % 2) * 0.5) * s / 12, (j + 0.5) * s / 12, 19 + r() * 3, 18 + r() * 3, r(), `rgb(${190 + v},${165 + v},${135 + v})`); }
  g.strokeStyle = 'rgba(255,240,200,.5)'; g.lineWidth = 5; for (const q of [0.25, 0.75]) { g.beginPath(); g.arc(s / 2, s / 2, s * q * 0.5, 0, TAU); g.stroke(); }
});
const weaveTex = () => pic('aki-weave', 256, (g, s) => {
  g.fillStyle = '#d6ac68'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) & 1 ? '#f0cd8c' : '#b9894a'; g.fillRect(i * 16 + 1, j * 16 + 1, (i + j) & 1 ? 14 : 12, (i + j) & 1 ? 12 : 14); }
});
const woodTex = () => pic('aki-wood', 256, (g, s, r) => {
  g.fillStyle = '#a8744a'; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 220; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '60,30,10' : '240,200,150'},${r() * 0.4})`; g.lineWidth = 1 + r() * 3; const y = r() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 14 - 7, s * 0.6, y + r() * 14 - 7, s, y); g.stroke(); }
  g.fillStyle = 'rgba(40,20,5,.7)'; for (let x = 0; x < s; x += 64) g.fillRect(x, 0, 4, s);
});
const plasterTex = () => pic('aki-plaster', 256, (g, s, r) => {
  g.fillStyle = '#efece4'; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 900; k++) blob(g, r() * s, r() * s, 1 + r() * 12, 1 + r() * 8, r() * 3, `rgba(130,125,105,${r() * 0.1})`);
  for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(90,85,75,${0.05 + r() * 0.1})`; g.fillRect(r() * s, r() * s * 0.4, 3 + r() * 9, 40 + r() * 120); }
});
const mistTex = () => pic('mist', 256, (g, s, r) => {
  g.clearRect(0, 0, s, s);
  for (let k = 0; k < 70; k++) { const x = 40 + r() * 176, y = 70 + r() * 116, q = 15 + r() * 34, h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, 'rgba(255,255,255,.2)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(x - q, y - q, q * 2, q * 2); }
});

// ---- 道の高さと、道を隠さない高さ ----
const LINE = [[2, 2, 5], [2, 10, 4], [3, 15, 4], [16, 15, 4], [20, 15, 14], [40, 15, 13.9], [40, 28, 11.9], [40, 32, 11.9], [41, 38, 10.4], [46, 40, 9.6], [53, 39, 9], [76, 39, 9], [83, 39, 12], [89, 39, 7.4], [99, 40, 7], [104, 43, 7]];
const PTS = [];
for (let i = 1; i < LINE.length; i++) { const [ax, az, ay] = LINE[i - 1], [bx, bz, by] = LINE[i], n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let k = 0; k <= n; k++) PTS.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, ay + (by - ay) * k / n]); }
// カメラは (1, .98, 1) の向き。手前に立つ物は道の高さより低くする
function ceiling(x, z, half) {
  let top = Infinity;
  for (const [px, pz, py] of PTS) {
    const s = (x - px + z - pz) / 2, side = Math.abs(x - px - z + pz) / 1.414;
    if (s > -half - 1 && side < half + 1.6) top = Math.min(top, py - 0.9 + 0.98 * Math.max(0, s - half - 0.5));
  }
  return top;
}
const isField = (x, z) => x < 19 && z < 34;
function groundY(x, z) {
  let sw = 0, sy = 0, near = 1e9, nx = 0, nz = 0;
  for (const [px, pz, py] of PTS) { const d2 = (x - px) ** 2 + (z - pz) ** 2, w = 1 / (d2 * d2 + 4); sw += w; sy += w * py; if (d2 < near) { near = d2; nx = px; nz = pz; } }
  const y = sy / sw, d = Math.sqrt(near), front = x + z > nx + nz, field = isField(x, z);
  let h = field ? y - 0.55 + (front ? -Math.min(d * 0.18, 4) : Math.min(d * 0.22, 5)) : y - 3.2 + (front ? -Math.min(d * 0.42, 9) : Math.min(Math.max(0, d - 4) * 0.45, 12));
  if (d < 3) h = Math.min(h, y - (field ? 0.55 : 3));
  return Math.min(h, ceiling(x, z, 1) - (field ? 0 : 0.6));
}
const STEP = 1.5, warp = (x, z) => [x + Math.sin(z * 0.45 + x * 0.12) * 0.75, z + Math.sin(x * 0.38 - z * 0.1) * 0.75];
// ゴールの手前の地面は、低い引きの絵のために低く保つ
const level = (x, z) => {
  if (isField(x, z)) return Math.floor(paddyH(x, z) / 0.45) * 0.45;
  const cx = (Math.floor(x / 3) + 0.5) * 3, cz = (Math.floor(z / 3) + 0.5) * 3;
  return Math.min(cx + cz > 138 ? 3.6 : Infinity, Math.max(-4.8, Math.floor(groundY(cx, cz) / 1.2) * 1.2));
};

function quads() {
  const P = [], C = [], U = [], I = [];
  return {
    add(a, b, c, d, color, uv) { const n = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) C.push(color.r, color.g, color.b); U.push(...uv); I.push(n, n + 1, n + 2, n, n + 2, n + 3); },
    mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; },
  };
}

// ---- 軽い形をまとめる器。色は頂点に持たせ、区画ごとに1つのメッシュにする ----
const BLOCK = 96;
function merged() {
  const all = new Map();
  const list = (kind, p) => { const k = kind + ':' + Math.floor(p[0] / BLOCK) + ':' + Math.floor(p[2] / BLOCK); return all.get(k) || all.set(k, { kind, P: [], C: [], U: [] }).get(k); };
  const push = (b, p, c, along) => { b.P.push(...p); b.C.push(c.r, c.g, c.b); b.U.push(along ? p[along[0]] / 3 : (p[0] + p[2]) / 3, along ? p[along[1]] / 3 : p[1] / 3); };
  const tri = (kind, a, b, c, ca, cb = ca, cc = ca, along) => { const m = list(kind, a); push(m, a, ca, along); push(m, b, cb, along); push(m, c, cc, along); };
  // a-b が上の辺、d-c が下の辺
  const quad = (kind, a, b, c, d, top, bottom = top, along) => { tri(kind, a, b, c, top, top, bottom, along); tri(kind, a, c, d, top, bottom, bottom, along); };
  return {
    tri, quad,
    disc(x, y, z, r, color, n = 6) {
      const c = col(color), at = (i, q = r, h = y) => [x + Math.cos(i / n * TAU) * q, h, z + Math.sin(i / n * TAU) * q];
      for (let i = 0; i < n; i++) tri('flat', [x, y + 0.07, z], at(i), at(i + 1), c);
      // 縁は、下に敷いた少し大きい六角形
      const rim = col('#8a5c28'), edge = (i) => at(i, r * 1.17, y - 0.02);
      for (let i = 1; i < n - 1; i++) tri('flat', edge(0), edge(i), edge(i + 1), rim);
    },
    box(kind, x0, y0, z0, x1, y1, z1, color, shadeBottom = 0.7, lid = true) {
      const c = col(color), d = c.clone().multiplyScalar(shadeBottom);
      quad(kind, [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1], c, d);
      quad(kind, [x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1], c, d);
      quad(kind, [x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0], c, d);
      quad(kind, [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0], c, d);
      if (lid) quad(kind, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], c);
    },
    flush(group) {
      const m = mats(), side = THREE.DoubleSide;
      const look = {
        wall: std({ vertexColors: true, map: plasterTex(), roughness: 0.92, side }),
        roof: std({ vertexColors: true, map: tileTex(), roughness: 0.55, side }),
        flat: std({ vertexColors: true, roughness: 0.8, side }),
        win: m.win,
      };
      for (const b of all.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2));
        g.computeVertexNormals(); g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, look[b.kind]); mesh.receiveShadow = true; group.add(mesh);
      }
    },
  };
}

// 村の家。type 0 階段の妻壁の2階、1 高い3階、2 木の露台、3 屋上の晒し場つき、4 板壁で軒の深い家
function cottage(mb, r, x, z, base, top, w, d, type, far) {
  const alongX = r() < 0.55, L = alongX ? w : d, W2 = (alongX ? d : w) / 2;
  const at = (a, y, c) => (alongX ? [x + a, y, z + c] : [x + c, y, z + a]);
  const rise = Math.min(1.05, (top - base) * 0.33), eave = top - rise - (type < 2 ? 0.35 : 0);
  const wall = type === 4 ? '#b9875a' : pickOf(r, ['#f3ead6', '#eedcb8', '#f6f0e2', '#dcb583', '#c8925e']);
  mb.box('wall', x - w / 2, base, z - d / 2, x + w / 2, eave, z + d / 2, wall, 0.62, false);
  // 黒い瓦の屋根。軒の両端が反り上がる
  const tone = col(pickOf(r, ['#59606f', '#4a505e', '#666c78'])), lip = tone.clone().multiplyScalar(0.55), over = type === 4 ? 0.62 : 0.46;
  const ends = [-L / 2 - 0.12, 0, L / 2 + 0.12], lift = [0.2, -0.02, 0.2], uv = alongX ? [0, 2] : [2, 0];
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    mb.quad('roof', at(ends[i], eave + rise, 0), at(ends[i + 1], eave + rise, 0), at(ends[i + 1], eave + lift[i + 1], s * (W2 + over)), at(ends[i], eave + lift[i], s * (W2 + over)), tone, lip, uv);
  }
  const black = col('#1d2029'), white = col(wall);
  if (!far) mb.quad('flat', at(ends[0], eave + rise + 0.14, 0), at(ends[2], eave + rise + 0.14, 0), at(ends[2], eave + rise - 0.02, 0), at(ends[0], eave + rise - 0.02, 0), black);
  // 妻壁。0 と 1 は白い壁が階段になって屋根より上に出る
  for (const s of [-1, 1]) {
    const e = s * L / 2;
    if (type < 2) {
      const steps = far ? [[1, 0.32], [0.45, rise + 0.3]] : [[1, 0.26], [0.64, rise * 0.62 + 0.3], [0.28, rise + 0.36]];
      let from = 0;
      for (const [f, up] of steps) {
        const hw = (W2 + 0.04) * f;
        mb.quad('wall', at(e, eave + up, -hw), at(e, eave + up, hw), at(e, eave + from, hw), at(e, eave + from, -hw), white);
        mb.quad('flat', at(e - 0.14, eave + up + 0.03, -hw - 0.1), at(e + 0.14, eave + up + 0.03, -hw - 0.1), at(e + 0.14, eave + up + 0.03, hw + 0.1), at(e - 0.14, eave + up + 0.03, hw + 0.1), black);
        if (!far) mb.quad('flat', at(e + s * 0.14, eave + up + 0.03, -hw - 0.1), at(e + s * 0.14, eave + up + 0.03, hw + 0.1), at(e + s * 0.14, eave + up - 0.1, hw + 0.1), at(e + s * 0.14, eave + up - 0.1, -hw - 0.1), black);
        from = up;
      }
    } else mb.tri('wall', at(e, eave, -W2), at(e, eave + rise, 0), at(e, eave, W2), white);
  }
  // 窓は、カメラに向く 2 面に
  const floors = Math.min(type === 1 ? 3 : 2, Math.floor((eave - base - 0.2) / 1.05)), dark = col('#3b3230');
  for (let f = 0; f < floors; f++) {
    const wy = eave - 0.45 - f * 1.1;
    for (const t of far ? [0] : [-0.24, 0.24]) {
      const q = 0.19, h = 0.26, litX = r() < 0.55, litZ = r() < 0.55, px = x + w / 2 + 0.02, pz = z + d / 2 + 0.02, zc = z + t * d, xc = x + t * w;
      mb.quad(litX ? 'win' : 'flat', [px, wy + h, zc - q], [px, wy + h, zc + q], [px, wy - h, zc + q], [px, wy - h, zc - q], dark);
      mb.quad(litZ ? 'win' : 'flat', [xc - q, wy + h, pz], [xc + q, wy + h, pz], [xc + q, wy - h, pz], [xc - q, wy - h, pz], dark);
    }
  }
  if (far) { if (r() < 0.75) { const s = r() < 0.5 ? -1 : 1; mb.disc(x + s * w * 0.3, eave + rise * 0.75, z + d * 0.2, 0.8, pickOf(r, FRUIT)); } return; }
  // 板の露台と軒の出。実りを並べる
  const front = r() < 0.5 ? 'x' : 'z';
  const deck = (y, out, half) => {
    const x0 = front === 'x' ? x + w / 2 : x - half, x1 = front === 'x' ? x + w / 2 + out : x + half;
    const z0 = front === 'x' ? z - half : z + d / 2, z1 = front === 'x' ? z + half : z + d / 2 + out;
    mb.box('flat', x0, y - 0.12, z0, x1, y, z1, '#b07c48', 0.6);
    const n = Math.max(2, Math.floor(half * 2 / 0.75)), first = Math.floor(r() * 5);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * half * 1.8; mb.disc(front === 'x' ? x + w / 2 + out / 2 : x + t, y + 0.03, front === 'x' ? z + t : z + d / 2 + out / 2, Math.min(0.42, out * 0.42), FRUIT[(first + i) % 5]); }
  };
  if (type === 2 && eave - base > 1.6) {
    const y = eave - 1.05; deck(y, 0.9, (front === 'x' ? d : w) / 2);
    const x1 = x + w / 2 + (front === 'x' ? 0.88 : 0), z1 = z + d / 2 + (front === 'z' ? 0.88 : 0), wood = col('#8a5a30');
    if (front === 'x') mb.quad('flat', [x1, y + 0.36, z - d / 2], [x1, y + 0.36, z + d / 2], [x1, y + 0.24, z + d / 2], [x1, y + 0.24, z - d / 2], wood);
    else mb.quad('flat', [x - w / 2, y + 0.36, z1], [x + w / 2, y + 0.36, z1], [x + w / 2, y + 0.24, z1], [x - w / 2, y + 0.24, z1], wood);
  } else if (type === 3 && eave - base > 1.3) {
    const y = eave - 0.85; deck(y, 1.25, (front === 'x' ? d : w) / 2);
    mb.box('wall', front === 'x' ? x + w / 2 : x - w / 2, base, front === 'x' ? z - d / 2 : z + d / 2, front === 'x' ? x + w / 2 + 1.15 : x + w / 2, y - 0.12, front === 'x' ? z + d / 2 : z + d / 2 + 1.15, wall, 0.6, false);
  } else if (r() < 0.55) {
    for (const t of [-0.25, 0.25]) mb.disc(...at(t * L, eave + rise * 0.55 + 0.06, (r() < 0.5 ? -1 : 1) * W2 * 0.5), 0.45, pickOf(r, FRUIT));
  }
  // 軒につるす唐辛子ととうもろこし
  if (type !== 2 && r() < 0.5) {
    const c = col(pickOf(r, ['#d22a1a', '#e8401f', '#f2b01e'])), px = x + w / 2 + 0.08, pz = z + d / 2 + 0.08;
    for (let i = 0; i < 4; i++) {
      const t = (i - 1.5) * 0.2, len = 0.4 + r() * 0.5;
      if (front === 'x') mb.quad('flat', [px, eave - 0.05, z + t * d - 0.07], [px, eave - 0.05, z + t * d + 0.07], [px, eave - len, z + t * d + 0.05], [px, eave - len, z + t * d - 0.05], c);
      else mb.quad('flat', [x + t * w - 0.07, eave - 0.05, pz], [x + t * w + 0.07, eave - 0.05, pz], [x + t * w + 0.05, eave - len, pz], [x + t * w - 0.05, eave - len, pz], c);
    }
  }
}
const FRUIT = ['#d8301c', '#f7c21e', '#ef8a16', '#8aa838', '#e8561f'];

// 家の入らないすき間: 紅葉の木、竹、石段、石垣
function filler(mb, r, x, z, y, room) {
  const what = r();
  const bush = (bx, by, bz, q, color) => {
    // 正二十面体の角を揺らして、丸いこんもりにする
    const c = col(color), g = 1.618, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
    const at = V.map((v, i) => { const k = q * (0.5 + 0.14 * Math.sin(i * 5 + bx * 3 + bz)); return [bx + v[0] * k, by + v[1] * k * 0.8, bz + v[2] * k]; });
    const shadeAt = V.map((v) => c.clone().multiplyScalar(0.85 + 0.2 * v[1]));
    for (const f of [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1].reduce((a, v, i) => (i % 3 ? a[a.length - 1].push(v) : a.push([v]), a), [])) mb.tri('flat', ...f.map((v) => at[v]), ...f.map((v) => shadeAt[v]));
  };
  if (what < 0.58) {
    const h = clamp(room - 0.6, 0.4, 3.2), c = pickOf(r, ['#d0481c', '#eda21e', '#b02c18', '#e8c03a', '#7c8a34', '#c8381a']), q = 0.75 + r() * 0.6;
    mb.box('flat', x - 0.08, y - 0.6, z - 0.08, x + 0.08, y + h * 0.6, z + 0.08, '#6a4a30', 0.7, false);
    bush(x, y + h * 0.75, z, q, c); bush(x + q * 0.6, y + h * 0.45, z + q * 0.35, q * 0.7, c);
  } else if (what < 0.74) {
    const h = clamp(room, 0.8, 3.2);
    for (let i = 0; i < 5; i++) {
      const bx = x + (r() - 0.5) * 1.4, bz = z + (r() - 0.5) * 1.4, th = h * (0.7 + r() * 0.3), lean = (r() - 0.5) * 0.5;
      mb.quad('flat', [bx + lean - 0.04, y + th, bz], [bx + lean + 0.04, y + th, bz], [bx + 0.05, y - 0.5, bz], [bx - 0.05, y - 0.5, bz], col('#b4b04a'));
      for (let k = 0; k < 3; k++) { const a = r() * TAU, ly = y + th - k * 0.3, lx = bx + lean, c = col(pickOf(r, ['#8aa63a', '#b8b84a', '#6c8a30'])); mb.tri('flat', [lx, ly, bz], [lx + Math.cos(a) * 0.65, ly - 0.1, bz + Math.sin(a) * 0.65], [lx + Math.cos(a + 0.5) * 0.45, ly + 0.14, bz + Math.sin(a + 0.5) * 0.45], c); }
    }
  } else if (what < 0.88) {
    for (let i = 0; i < 5; i++) { const sx = x - 1.3 + i * 0.5; mb.box('wall', sx, y - 1.4, z - 0.55, sx + 0.5, y + 0.9 - i * 0.28, z + 0.55, '#b7ae9c', 0.6); }
    bush(x + 0.3, y + 0.35, z + 1.0, 0.45, pickOf(r, ['#c8381a', '#e8a51e', '#6f8530']));
  } else {
    mb.box('wall', x - 1.4, y - 1.6, z - 0.2, x + 1.4, y + Math.min(0.55, room), z + 0.2, '#a89c88', 0.55);
    for (let i = 0; i < 3; i++) mb.disc(x - 0.8 + i * 0.8, y + Math.min(0.55, room) + 0.04, z, 0.36, pickOf(r, FRUIT));
  }
}

const nearPath = (x, z) => { let q = 1e9; for (const p of PTS) q = Math.min(q, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(q); };
function village(kit, mb) {
  const r = rng(57), STEPV = 3.3;
  for (let j = 0; j < 39; j++) for (let i = 0; i < 48; i++) {
    const z = -52 + j * STEPV, x = -9 + i * STEPV;
    const hx = x + (r() - 0.5) * 0.7 + (j % 2) * 0.9, hz = z + (r() - 0.5) * 0.7, w = 2.3 + r() * 0.75, d = 2.3 + r() * 0.75, roll = r();
    if (isField(hx + 1.6, hz + 1.6) || isField(hx - 1.6, hz + 1.6) || isField(hx + 1.6, hz - 1.6) || (hx < 24 && hz > 8 && hz < 22)) continue;
    // 道よりずっと手前は、どの場面にもほとんど映らないので建てない
    const near = PTS.reduce((q, p) => ((p[0] - hx) ** 2 + (p[1] - hz) ** 2 < (q[0] - hx) ** 2 + (q[1] - hz) ** 2 ? p : q));
    if (hx + hz - near[0] - near[1] > 27) {
      if ((hx - 103) ** 2 + (hz - 42) ** 2 < 1600) filler(mb, () => r() * 0.57, hx, hz, level(hx, hz), 1.6);
      continue;
    }
    const dist = nearPath(hx, hz), ground = level(hx, hz), half = Math.max(w, d) / 2 + 0.3, lim = ceiling(hx, hz, half) - 0.1;
    // ゴールの手前は、低い引きの絵で玉が隠れない高さまで
    const court = hx + hz > 140 && Math.abs(hx - hz - 61) < 34 ? 6.2 + 0.2 * ((hx + hz - 145) / 2) : Infinity;
    const type = Math.floor(r() * 5), tall = [2.9, 4.4, 2.8, 3.1, 2.4][type] + r() * 0.8;
    const top = Math.min(ground + tall, lim, court);
    // 軒の間の紅葉
    const gx = hx + 1.55, gz = hz + 1.55, gy = level(gx, gz), gap = Math.min(court, ceiling(gx, gz, 0.8)) - gy;
    if (r() < 0.16 && gap > 0.5 && dist < 40 && !isField(gx, gz)) filler(mb, r, gx, gz, gy, Math.min(1.8, gap));
    if (dist < 1.8) continue;
    if (top - ground < 1.5 || roll < 0.2) { const room = Math.min(4, lim - ground, court - ground); if (room > 0.15) filler(mb, r, hx, hz, ground, room); continue; }
    cottage(mb, r, hx, hz, ground - 1.5, top, w, d, type, dist > 16);
  }
  // 出発点の奥の、灯のともる家
  for (const [x, z] of [[-4.6, -2.2], [-1.6, -5], [2.6, -6], [-7, 1.5], [7, -6.5], [-6, -6.5], [11.5, -5.5]]) {
    const base = level(x, z) - 0.2;
    cottage(mb, r, x, z, base - 0.4, Math.max(base + 1.9, Math.min(base + 2.6, ceiling(x, z, 1.3))), 2.2 + r() * 0.5, 2.2 + r() * 0.5, Math.floor(r() * 2), false);
  }
  // 棚田の上の遠い家
  for (let i = 0; i < 34; i++) {
    const x = -24 + r() * 42, z = -34 + r() * 17, base = level(x, z) - 0.3;
    cottage(mb, r, x, z, base, base + 2.4 + r() * 1.5, 2 + r(), 2 + r(), i % 2, true);
  }
}

// 出発点の棚田。高さの等しい線で切り、曲がった細い段と水面にする
const PADDY = 0.45;
const paddyH = (x, z) => Math.min(groundY(x, z) + Math.sin(x * 0.33 + z * 0.21) * 0.8 + Math.sin(z * 0.47 - x * 0.17) * 0.55 - 0.3, ceiling(x, z, 1) - 0.15);
function paddies(kit, mb, rice) {
  const top = quads(), water = quads(), r = rng(33), G0 = 0.8;
  const cut = (poly, level, keepAbove) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ia = keepAbove ? a[2] >= level : a[2] < level, ib = keepAbove ? b[2] >= level : b[2] < level;
      if (ia) out.push(a);
      if (ia !== ib) { const t = (level - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, level, 1]); }
    }
    return out;
  };
  const x0 = -26, z0 = -36, nx = Math.ceil((19 - x0) / G0), nz = Math.ceil((34 - z0) / G0), H = [];
  for (let i = 0; i <= nx; i++) { H[i] = []; for (let j = 0; j <= nz; j++) H[i][j] = paddyH(Math.min(19, x0 + i * G0), Math.min(34, z0 + j * G0)); }
  const P = (i, j) => [Math.min(19, x0 + i * G0), Math.min(34, z0 + j * G0), H[i][j]];
  const edge = col('#d9b36a'), face = col('#6e5638');
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const t of [[P(i, j), P(i, j + 1), P(i + 1, j + 1)], [P(i, j), P(i + 1, j + 1), P(i + 1, j)]]) {
    const lo = Math.floor(Math.min(t[0][2], t[1][2], t[2][2]) / PADDY), hi = Math.floor(Math.max(t[0][2], t[1][2], t[2][2]) / PADDY);
    for (let n = lo; n <= hi; n++) {
      const y = n * PADDY, poly = cut(cut(t, y, true), y + PADDY, false);
      if (poly.length < 3) continue;
      const wet = ((n % 3) + 3) % 3 !== 0, c = wet ? col('#8c92a0') : col(((n % 2) + 2) % 2 ? '#c9a23e' : '#8a983c');
      const m = wet ? water : top, v = (p) => [p[0], y, p[1]], uv = (p) => [p[0] / 14, p[1] / 14];
      for (let k = 1; k + 1 < poly.length; k += 2) { const a = poly[0], b = poly[k], d = poly[k + 1], e = poly[Math.min(k + 2, poly.length - 1)]; m.add(v(a), v(b), v(d), v(e), c, [...uv(a), ...uv(b), ...uv(d), ...uv(e)]); }
      // 段の下の端: 土の壁と、明るいあぜ
      const low = poly.filter((p) => p[3] && Math.abs(p[2] - y) < 1e-6);
      if (low.length >= 2) {
        const [a, b] = low, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        let ux = -dz / l * 0.13, uz = dx / l * 0.13;
        const mid = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
        if ((mid[0] - a[0]) * ux + (mid[1] - a[1]) * uz < 0) { ux = -ux; uz = -uz; }
        mb.quad('flat', [a[0], y + 0.07, a[1]], [b[0], y + 0.07, b[1]], [b[0], y - PADDY, b[1]], [a[0], y - PADDY, a[1]], face);
        mb.quad('flat', [a[0], y + 0.07, a[1]], [b[0], y + 0.07, b[1]], [b[0] + ux, y + 0.07, b[1] + uz], [a[0] + ux, y + 0.07, a[1] + uz], edge);
        if (r() < (wet ? 0.03 : 0.16)) rice.push([a[0] + ux * 3 + r() * 0.3, y, a[1] + uz * 3 + r() * 0.3]);
      }
    }
  }
  // 村との境目の段差をふさぐ
  for (let z = z0; z < 34; z += 1.5) mb.box('wall', 18.8, -5, z, 19.1, Math.min(paddyH(19, z), level(19.5, z)), z + 1.5, '#9a8e78', 0.6, false);
  const mirror = skyTex();
  S.water = std({ map: mirror, color: '#8890a0', roughness: 0.06, metalness: 0.3, emissive: lin('#ffffff'), emissiveMap: mirror, emissiveIntensity: 0.35 });
  kit.group.add(top.mesh(std({ vertexColors: true, map: grassTex(), roughness: 0.95, side: THREE.DoubleSide })));
  const w = water.mesh(S.water); w.material.side = THREE.DoubleSide; kit.group.add(w);
}
// 水に映る空と雲
const skyTex = () => pic('aki-skywater', 256, (g, s, r) => {
  const q = g.createLinearGradient(0, 0, s, s); for (const [at, c] of [[0, '#7f95d8'], [0.25, '#e8a8b8'], [0.5, '#ffe0b8'], [0.75, '#a8b8e8'], [1, '#7f95d8']]) q.addColorStop(at, c); g.fillStyle = q; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 60; k++) blob(g, r() * s, r() * s, 14 + r() * 40, 2 + r() * 5, -0.5, `rgba(255,250,240,${0.15 + r() * 0.35})`);
});

// 段々の地面と石垣
function land(kit, mb) {
  const up = (x, y, z) => { const [a, b] = warp(x, z); return [a, y, b]; };
  const top = quads(), wall = quads(), r = rng(31), cells = new Map(), rice = [];
  const C = 3, I0 = -4, I1 = 51, J0 = -18, J1 = 26;
  for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) if (!isField((i + 0.5) * C, (j + 0.5) * C)) cells.set(i + ',' + j, level((i + 0.5) * C, (j + 0.5) * C));
  for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) {
    const y = cells.get(i + ',' + j); if (y === undefined) continue;
    const x = i * C, z = j * C, x1 = x + C, z1 = z + C;
    const c = col(pickOf(r, ['#7c8a3c', '#b0762e', '#a85a26', '#66763a', '#c09a3c'])).multiplyScalar(0.85 + r() * 0.25);
    top.add(up(x, y, z), up(x, y, z1), up(x1, y, z1), up(x1, y, z), c, [x / 6, z / 6, x / 6, z1 / 6, x1 / 6, z1 / 6, x1 / 6, z / 6]);
    for (const [di, dj, a, b] of [[1, 0, [x1, y, z1], [x1, y, z]], [0, 1, [x, y, z1], [x1, y, z1]], [-1, 0, [x, y, z], [x, y, z1]], [0, -1, [x1, y, z], [x, y, z]]]) {
      const low = cells.get((i + di) + ',' + (j + dj)) ?? y - 3;
      if (low < y) wall.add(up(...a), up(a[0], low, a[2]), up(b[0], low, b[2]), up(...b), col('#c4baa6'), [a[0] / 4 + a[2] / 4, y / 4, a[0] / 4 + a[2] / 4, low / 4, b[0] / 4 + b[2] / 4, low / 4, b[0] / 4 + b[2] / 4, y / 4]);
    }
  }
  kit.group.add(top.mesh(std({ vertexColors: true, map: grassTex(), roughness: 0.95 })), wall.mesh(std({ vertexColors: true, map: stoneTex(), roughness: 0.9, side: THREE.DoubleSide })));
  paddies(kit, mb, rice);
  // 刈り残しの稲株
  const tuft = new THREE.ConeGeometry(0.11, 0.32, 3, 1, true).translate(0, 0.16, 0);
  const im = new THREE.InstancedMesh(tuft, std({ color: '#e0bc5c', roughness: 1, side: THREE.DoubleSide }), rice.length), o = new THREE.Object3D();
  rice.forEach((p, n) => { o.position.set(...p); o.rotation.set((r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5); o.scale.setScalar(0.6 + r() * 0.8); o.updateMatrix(); im.setMatrixAt(n, o.matrix); });
  im.receiveShadow = true; kit.group.add(im);
}

// ゴールから眺める霧の谷と、濃さの違う山並み
function ridges(kit) {
  const g = new THREE.Group(), r = rng(91), mb = [], cx = 103, cz = 42;
  const ring = (radius, base, h, amp, topColor, footColor, phase) => {
    const P = [], C = [], n = 96, a = col(topColor), b = col(footColor);
    const height = (i) => h + amp * (0.6 * Math.sin(i / n * TAU * 7 + phase) + 0.4 * Math.sin(i / n * TAU * 17 + phase * 3) + 0.2 * Math.sin(i / n * TAU * 37));
    for (let i = 0; i < n; i++) {
      const p = (k, y) => [cx + Math.cos(k / n * TAU) * radius, y, cz + Math.sin(k / n * TAU) * radius];
      const t0 = p(i, height(i)), t1 = p(i + 1, height(i + 1)), b0 = p(i, base), b1 = p(i + 1, base);
      for (const [q, c] of [[t0, a], [b0, b], [t1, a], [t1, a], [b0, b], [b1, b]]) { P.push(...q); C.push(c.r, c.g, c.b); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    // fx は陰影のパスから外す。遠景に掛かると真っ黒になる
    g.add(fx(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }))));
  };
  ring(118, -4, 14, 6, '#8c6ea6', '#e2a8ac', 1.3); ring(152, -4, 26, 8, '#b48cb4', '#f4bcae', 4.1); ring(196, -4, 41, 10, '#d6a8b8', '#ffd4ae', 2.2);
  const floor = fx(new THREE.Mesh(new THREE.CircleGeometry(196, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#a9808c', fog: false }))); floor.position.set(cx, -12, cz); g.add(floor);
  const mist = new THREE.MeshBasicMaterial({ map: mistTex(), color: '#ffd8c8', transparent: true, depthWrite: false, fog: false, opacity: 0.6 });
  const veils = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mist, 40)), o = new THREE.Object3D();
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = 92 + r() * 40; o.position.set(cx + Math.cos(a) * q, -3 + r() * 9, cz + Math.sin(a) * q); o.scale.set(34 + r() * 20, 1, 34 + r() * 20); o.updateMatrix(); veils.setMatrixAt(i, o.matrix); }
  g.add(veils);
  g.visible = false; kit.group.add(g); S.far = g;
}

// 置き場をためてから、区画ごとの instancing にする
function bag() {
  const all = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    put(key, geo, mat, pos, scale = [1, 1, 1], rot = [0, 0, 0], color = null, cast = false) {
      const k = key + ':' + Math.floor(pos[0] / 64);
      const b = all.get(k) || all.set(k, { geo, mat, cast, list: [] }).get(k);
      b.list.push({ m: m.compose(p.set(...pos), q.setFromEuler(e.set(...rot)), s.set(...scale)).clone(), color });
    },
    flush(group) {
      for (const b of all.values()) {
        const im = new THREE.InstancedMesh(b.geo, b.mat, b.list.length);
        b.list.forEach((t, i) => { im.setMatrixAt(i, t.m); if (t.color) im.setColorAt(i, col(t.color)); });
        im.computeBoundingSphere(); im.castShadow = b.cast; im.receiveShadow = true; group.add(im);
      }
    },
  };
}

// 3 段の花びら。外ほど濃く、内ほど明るい
function bloomGeo() {
  const P = [], C = [];
  const layer = (n, len, wide, y, lift, shadeIn, shadeTip, turn) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + turn, at = (q, da, h) => [Math.cos(a + da) * q, h, Math.sin(a + da) * q];
      const base = at(0.02, 0, y), l = at(len * 0.65, -wide, y + lift * 0.5), t = at(len, 0, y + lift), r = at(len * 0.65, wide, y + lift * 0.5);
      for (const [p, c] of [[base, shadeIn], [l, shadeTip], [t, shadeTip * 1.12], [base, shadeIn], [t, shadeTip * 1.12], [r, shadeTip]]) { P.push(...p); C.push(c, c, c); }
    }
  };
  layer(11, 0.43, 0.2, 0, 0.07, 0.25, 0.7, 0); layer(9, 0.31, 0.25, 0.06, 0.11, 0.4, 0.95, 0.3); layer(6, 0.18, 0.36, 0.13, 0.11, 0.65, 1.35, 0.1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}

const G = {};
function parts() {
  if (G.box) return G;
  G.box = new THREE.BoxGeometry(1, 1, 1);
  G.paneX = new THREE.PlaneGeometry(0.4, 0.55).rotateY(Math.PI / 2);
  G.paneZ = new THREE.PlaneGeometry(0.4, 0.55);
  G.flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  G.disc = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  G.rim = new THREE.CylinderGeometry(1.03, 0.94, 0.16, 12, 1, true).translate(0, -0.05, 0);
  const roof = new THREE.Shape(); roof.moveTo(-0.6, 0); roof.lineTo(0, 0.42); roof.lineTo(0.6, 0); roof.lineTo(0, 0.04);
  G.roof = new THREE.ExtrudeGeometry(roof, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  G.pole = new THREE.CylinderGeometry(1, 1, 1, 5);
  G.chili = new THREE.ConeGeometry(0.06, 0.36, 4).rotateZ(Math.PI / 2);
  G.mum = new THREE.CircleGeometry(0.15, 8);
  const mp = G.mum.attributes.position;
  for (let i = 1; i < mp.count; i++) { const k = i % 2 ? 1 : 0.45; mp.setXYZ(i, mp.getX(i) * k, mp.getY(i) * k, 0); }
  G.mum.rotateX(-Math.PI / 2);
  G.corn = new THREE.CylinderGeometry(0.055, 0.08, 0.34, 4).rotateZ(Math.PI / 2);
  G.bean = new THREE.OctahedronGeometry(0.075, 0);
  G.pumpkin = pumpkinGeo(0.15, 4, 4);
  return G;
}
function pumpkinGeo(r, seg, ring) {
  const g = new THREE.SphereGeometry(r, seg * 2, ring), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + 0.12 * Math.abs(Math.sin(Math.atan2(z, x) * seg / 2)); p.setXYZ(i, x * k, p.getY(i) * 0.72, z * k); }
  g.computeVertexNormals(); return g;
}
let M = null;
function mats() {
  if (M) return M;
  M = {
    rim: std({ color: '#b98a48', map: weaveTex(), roughness: 0.8, side: THREE.DoubleSide }),
    wall: std({ map: plasterTex(), roughness: 0.92 }),
    roof: std({ color: '#5b6170', map: tileTex(), roughness: 0.6 }),
    cap: std({ color: '#2c2f38', roughness: 0.55 }),
    wood: std({ color: '#c89a68', map: woodTex(), roughness: 0.8 }),
    bamboo: std({ color: '#c9a85a', roughness: 0.55 }),
    win: std({ color: '#3a2c22', emissive: lin('#ffb457'), emissiveIntensity: 0, roughness: 0.6 }),
    grain: std({ roughness: 0.55 }),
  };
  for (const k of KINDS.slice(0, 4)) M['t-' + k] = std({ map: trayTex(k), roughness: 0.75, emissive: lin('#fff'), emissiveMap: trayTex(k), emissiveIntensity: 0.08 });
  return M;
}
// ざる 1 枚。grains を足すと実が盛り上がる
function tray(bg, x, y, z, r, kind, o = {}) {
  const g = parts(), m = mats(), tilt = o.tilt || [0, 0, 0], k = kind === 'pumpkin' ? 'bean' : kind;
  bg.put('face' + k, g.disc, m['t-' + k], [x, y, z], [r, 1, r], tilt);
  if (o.rim || o.grains) bg.put('rim', g.rim, m.rim, [x, y, z], [r, 1, r], tilt, null, !!o.cast);
  if (!o.grains) return;
  const rand = rng(Math.floor(x * 97 + z * 31 + y * 7) >>> 0);
  for (let i = 0; i < o.grains; i++) {
    const a = rand() * TAU, q = Math.sqrt(rand()) * r * 0.8;
    bg.put('grain' + kind, g[kind], m.grain, [x + Math.cos(a) * q, y + 0.04 + (1 - q / r) * 0.13 * r * rand(), z + Math.sin(a) * q], [r, r, r], [(rand() - 0.5) * 0.4, rand() * TAU, (rand() - 0.5) * 0.4], pickOf(rand, HUES[kind]));
  }
}

// 道のすぐ脇の大きなざる。実を立体で盛る
const HERO = [
  [21, 18.6, 13.2, 1.1, 'chili'], [24.4, 18.9, 13.0, 1.0, 'mum'], [27.6, 18.4, 13.3, 0.85, 'bean'], [30, 19.2, 12.8, 1.2, 'corn'], [33.4, 18.6, 13.1, 1.0, 'chili'], [36, 19.4, 12.4, 0.8, 'pumpkin'],
  [22.6, 11.2, 13.1, 1.1, 'corn'], [26, 10.6, 13.4, 1.2, 'mum'], [29.4, 11.4, 13.0, 1.0, 'chili'], [33, 10.8, 13.6, 1.15, 'bean'], [36.6, 11, 13.4, 1.0, 'mum'], [40, 10.6, 13.5, 1.1, 'chili'],
  [35.4, 21, 12.6, 1.05, 'mum'], [35.2, 24.2, 12.1, 1.15, 'mum'], [35.6, 27.2, 11.5, 1.0, 'mum'], [44, 20.4, 11.6, 1.1, 'mum'], [44.2, 24, 11.0, 1.0, 'corn'], [43.8, 27.6, 10.5, 1.05, 'mum'],
  [36.6, 34.6, 10.4, 1.3, 'chili'], [37.6, 39.8, 9.4, 1.4, 'chili'], [41.6, 34.6, 9.6, 1.0, 'chili'], [45.6, 36, 8.9, 1.25, 'chili'], [43.8, 43.8, 8.4, 1.3, 'chili'], [48.4, 43.4, 8.2, 1.2, 'chili'], [50.4, 35.2, 8.4, 1.0, 'chili'],
  [54.4, 34.2, 8.4, 1.0, 'bean'], [58.4, 43.4, 8.0, 0.95, 'corn'], [61.4, 34.2, 8.8, 0.8, 'corn'],
  [97.6, 34.6, 6.6, 1.3, 'chili'], [101, 33.8, 6.8, 1.2, 'mum'], [104.6, 34.4, 6.9, 1.1, 'corn'], [110.2, 39, 6.3, 1.2, 'bean'], [110, 43.4, 6.0, 1.3, 'pumpkin'], [95.4, 44.4, 5.8, 1.1, 'mum'],
];
function heroRacks(kit, bg) {
  const g = parts(), m = mats();
  for (const [x, z, y, r, kind] of HERO) {
    tray(bg, x, y, z, r, kind, { grains: Math.round(r * r * (kind === 'pumpkin' ? 21 : kind === 'bean' ? 92 : 64)), cast: true });
    const floor = level(x, z), h = y - floor - 0.1; if (h <= 0.1) continue;
    for (const s of [-0.55, 0.55]) bg.put('leg', g.pole, m.bamboo, [x + s * r, floor + h / 2, z - s * r * 0.4], [0.06, h, 0.06]);
    bg.put('bar', g.pole, m.bamboo, [x, y - 0.13, z], [0.05, r * 1.9, 0.05], [0, 0.4, Math.PI / 2]);
  }
  // 菊の屋根: 花びらを重ねた大きな花を、道の両脇の瓦に寄せる
  const rand = rng(8), { roofY } = A(), bloom = bloomGeo(), petal = std({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: lin('#6a3a00'), emissiveIntensity: 0.08 });
  for (let i = 0; i < 300; i++) {
    const side = i % 2, x = side ? 36.1 + rand() * 0.9 : 42 + rand() * 0.9, z = 18 + (i / 300) * 10 + rand() * 0.2, q = 0.85 + rand() * 0.5;
    bg.put('bloom', bloom, petal, [x, roofY(side ? 37 : 42, z) + rand() * 0.16, z], [q, q, q], [(rand() - 0.5) * 0.5, rand() * TAU, side ? 0.25 : -0.25], pickOf(rand, HUES.mum));
  }
  for (let i = 0; i < 56; i++) { const x = 37.3 + rand() * 4.4, z = 18.3 + rand() * 9.5; bg.put('bloom', bloom, petal, [x, roofY(x, z) + 0.02, z], [0.75, 0.55, 0.75], [0, rand() * TAU, 0], pickOf(rand, HUES.mum)); }
  // 唐辛子の谷: 両岸に山盛り
  const curve = [[39.5, 33, 11.6], [39.7, 35.4, 11.2], [41.8, 38.8, 10.4], [45.5, 40.3, 9.7], [49, 39.8, 9.2], [50.6, 39.2, 9.05]];
  for (let i = 1; i < curve.length; i++) {
    const [ax, az, ay] = curve[i - 1], [bx, bz, by] = curve[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    for (let k = 0; k < l * 115; k++) {
      const u = rand(), s = rand() < 0.5 ? -1 : 1, e = 1.62 + rand() * rand() * 1.1;
      bg.put('chiliside', g.chili, m.grain, [ax + dx * u - dz / l * e * s, ay + (by - ay) * u + 0.6 - (e - 1.62) * 0.7 + rand() * 0.12, az + dz * u + dx / l * e * s], [1.2, 1.2, 1.2], [(rand() - 0.5), rand() * TAU, (rand() - 0.5)], pickOf(rand, HUES.chili));
    }
  }
}

// 道の下を支える家と柱。屋根の上を渡っているように見せる
function under(kit, bg) {
  const g = parts(), m = mats(), r = rng(12);
  const slab = [[19, 13, 4, 4, 14], [23, 13.4, 14, 3.2, 13.3], [37, 13, 5, 5, 13.91], [37, 18, 5, 10, 11.9], [37, 28, 5, 4, 11.91], [51, 37, 4, 4, 9], [55, 37, 5, 4, 8.4], [60, 37, 14, 4, 9], [74, 37, 4, 4, 9], [99, 37, 9, 9, 7], [14, 13, 3, 4, 4]];
  for (const [x, z, w, d, y] of slab) {
    for (let px = x + 0.3; px <= x + w - 0.2; px += (w - 0.6) / Math.max(1, Math.round(w / 2.5))) for (const pz of [z + d - 0.3, z + 0.3]) {
      const floor = level(px, pz), h = y - 0.5 - floor; if (h > 0.2) bg.put('stilt', g.pole, m.wood, [px, floor + h / 2, pz], [0.13, h, 0.13], [0, 0, 0], null, true);
    }
    bg.put('beam', g.box, m.wood, [x + w / 2, y - 0.62, z + d - 0.2], [w, 0.22, 0.22]);
    bg.put('beam', g.box, m.wood, [x + w - 0.2, y - 0.62, z + d / 2], [0.22, 0.22, d]);
  }
  // 軒下の細道の両側の家。手前は低く、奥は窓と軒がある
  for (let x = 61.6; x < 74; x += 3.8) {
    bg.put('body', g.box, m.wall, [x, 9.6, 35.3], [3.5, 5, 2], [0, 0, 0], null, true);
    bg.put('band', g.box, m.cap, [x, 12.15, 35.3], [3.7, 0.14, 2.2]);
    bg.put('roof', g.roof, m.roof, [x, 12.15, 35.3], [2.6, 1.2, 3.8], [0, Math.PI / 2, 0]);
    bg.put('eave', g.box, m.roof, [x, 11.1, 36.65], [3.6, 0.1, 0.8], [0.35, 0, 0]);
    for (const s of [-0.9, 0.9]) { bg.put('win', g.box, m.win, [x + s, 10.2, 36.32], [0.7, 0.75, 0.05]); bg.put('frame', g.box, m.wood, [x + s, 9.75, 36.36], [0.9, 0.12, 0.16]); }
    bg.put('low', g.box, m.wall, [x, 6.6, 42.3], [3.5, 4, 1.4]);
    bg.put('eave', g.box, m.roof, [x, 8.75, 42.3], [3.7, 0.12, 1.9], [-0.25, 0, 0]);
  }
  // 軒につるした唐辛子と、とうもろこしの束
  for (let x = 60.6; x < 74; x += 0.55) {
    const corn = r() < 0.35, n = 4 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) bg.put(corn ? 'hangc' : 'hangr', corn ? g.corn : g.chili, m.grain, [x + (r() - 0.5) * 0.12, 11 - i * 0.14, 36.85 + (r() - 0.5) * 0.1], [0.8, 0.9, 0.9], [0, r() * TAU, Math.PI / 2], pickOf(r, corn ? HUES.corn : HUES.chili));
  }
}

// ---- 生き物と隠し ----
const part = (geo, color, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = shade(new THREE.Mesh(geo, std({ color, roughness: 0.75 }))); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
function creatures(kit) {
  const { group, anim } = kit, ball = new THREE.SphereGeometry(1, 12, 9), cone = new THREE.ConeGeometry(1, 1, 6);
  // おんどり: 近づくと首を上げて羽ばたく
  const hen = new THREE.Group(), head = new THREE.Group(), wings = [];
  hen.add(part(ball, '#b8452a', 0, 0.42, 0, 0.34, 0.3, 0.26), part(cone, '#1f4a3a', -0.36, 0.66, 0, 0.14, 0.5, 0.14));
  head.add(part(ball, '#d9781f', 0, 0.22, 0, 0.16, 0.24, 0.16), part(cone, '#f0c02a', 0.2, 0.26, 0, 0.06, 0.18, 0.06), part(ball, '#d42a20', 0.02, 0.48, 0, 0.11, 0.09, 0.03)); head.children[1].rotation.z = -Math.PI / 2; head.position.set(0.22, 0.55, 0); hen.add(head);
  for (const s of [-1, 1]) { const w = part(ball, '#8a2f1c', 0, 0.44, s * 0.25, 0.24, 0.16, 0.06); wings.push(w); hen.add(w); hen.add(part(G.pole, '#e0a02a', 0.04, 0.09, s * 0.1, 0.025, 0.2, 0.025)); }
  hen.position.set(5.0, 4.82, 2.6); hen.rotation.y = -0.6; const hay = std({ color: '#d9a844', map: weaveTex(), roughness: 0.95 });
  for (const [geo, y, rr, h] of [[G.pole, 3.3, 0.72, 2.6], [cone, 4.75, 1.0, 0.45]]) { const m = shade(new THREE.Mesh(geo, hay)); m.position.set(5, y, 2.6); m.scale.set(rr, h, rr); group.add(m); }
  group.add(hen, part(G.pole, '#8a6426', 5, 4.4, 2.6, 0.75, 0.1, 0.75));
  // ざるで寝る猫
  const cat = new THREE.Group();
  cat.add(part(ball, '#e6e0d4', 0, 0.22, 0, 0.45, 0.24, 0.34), part(ball, '#e6e0d4', 0.38, 0.26, 0.18, 0.2, 0.18, 0.19), part(ball, '#c9843a', -0.1, 0.34, -0.05, 0.25, 0.14, 0.26));
  for (const s of [-1, 1]) cat.add(part(cone, '#c9843a', 0.4 + s * 0.09, 0.45, 0.18 - s * 0.05, 0.07, 0.13, 0.05));
  const tail = part(new THREE.TorusGeometry(0.34, 0.06, 6, 14, 3.4), '#c9843a', 0, 0.12, 0); tail.rotation.x = -Math.PI / 2; cat.add(tail);
  cat.position.set(48.6, 8.0, 34.6); const nest = new THREE.Group(); nest.add(new THREE.Mesh(G.disc, mats()['t-corn']), new THREE.Mesh(G.rim, mats().rim)); nest.scale.set(0.8, 1, 0.8); nest.position.set(48.6, 8.0, 34.6); group.add(cat, nest);
  // 臼のわきのかえる
  const frog = new THREE.Group(); frog.add(part(ball, '#5f9e3a', 0, 0.14, 0, 0.2, 0.14, 0.17)); for (const s of [-1, 1]) frog.add(part(ball, '#7cc04a', 0.12, 0.27, s * 0.09, 0.06, 0.06, 0.06), part(ball, '#16200e', 0.16, 0.29, s * 0.09, 0.028, 0.028, 0.028), part(ball, '#4c8530', -0.1, 0.06, s * 0.17, 0.14, 0.06, 0.08));
  frog.position.set(59.6, 9.0, 36.4); group.add(frog, part(G.box, '#8d8578', 59.6, 8.7, 36.4, 0.9, 0.6, 0.9));
  // 戸のある大かぼちゃ
  const home = new THREE.Group(); home.add(part(pumpkinGeo(0.85, 10, 10), '#e0701a', 0, 0.6, 0), part(G.pole, '#6a7a2a', 0, 1.3, 0, 0.09, 0.3, 0.09), part(G.box, '#5a3216', 0.62, 0.35, 0.62, 0.06, 0.55, 0.34), part(G.box, '#ffd27a', 0.6, 0.85, 0.66, 0.05, 0.16, 0.16));
  home.children[2].rotation.y = home.children[3].rotation.y = -Math.PI / 4; home.position.set(8.6, 3.55, 19.2); group.add(home);
  // 外し: 雨上がりの 1 枚にだけ、小さな赤い長靴と麦わら帽子
  const odd = new THREE.Group(); odd.add(new THREE.Mesh(G.disc, std({ map: weaveTex(), roughness: 0.8 })), new THREE.Mesh(G.rim, mats().rim)); odd.scale.set(1.3, 1, 1.3);
  const things = new THREE.Group();
  for (const s of [-0.22, 0.12]) things.add(part(G.pole, '#d7342a', s, 0.27, 0.25, 0.13, 0.46, 0.13), part(ball, '#d7342a', s + 0.04, 0.1, 0.34, 0.14, 0.11, 0.22));
  things.add(part(G.pole, '#e6c878', 0.3, 0.06, -0.38, 0.55, 0.05, 0.55), part(ball, '#e6c878', 0.3, 0.1, -0.38, 0.3, 0.24, 0.3), part(G.pole, '#3a5a9a', 0.3, 0.14, -0.38, 0.31, 0.07, 0.31));
  odd.position.set(78.6, 8.2, 43.2); things.position.copy(odd.position); group.add(odd, things, part(G.pole, '#c9a85a', 78.6, 5.6, 43.2, 0.1, 5.2, 0.1));
  // 赤の中の青い唐辛子 1 本
  const green = part(G.chili, '#4f8a22', 37.6, 9.62, 39.8, 1.7, 1.7, 1.7); green.rotation.y = 0.7; group.add(green);
  anim.push((t, w) => {
    const b = w.ball, near = Math.hypot(b.x - 5, b.z - 2.6) < 5 ? 1 : 0;
    head.rotation.z = near ? 0.5 + Math.sin(t * 9) * 0.1 : Math.sin(t * 1.3) * 0.12;
    wings.forEach((q, i) => { q.rotation.x = near ? Math.sin(t * 18) * 0.7 * (i ? 1 : -1) : 0; });
    cat.scale.y = 1 + Math.sin(t * 2) * 0.05; tail.rotation.z = Math.hypot(b.x - 48.6, b.z - 34.6) < 8 ? Math.sin(t * 5) * 0.6 : 0;
    frog.position.y = 9 + (Math.hypot(b.x - 59.6, b.z - 36.4) < 4 ? Math.abs(Math.sin(t * 6)) * 0.5 : 0);
  });
}

// 稲むら、紅葉の木、畑のかぼちゃ、とうもろこしの干し竿
function autumn(kit, bg) {
  const g = parts(), m = mats(), r = rng(19);
  const cone = new THREE.ConeGeometry(1, 1, 9), dome = new THREE.SphereGeometry(1, 8, 2, 0, TAU, 0, Math.PI / 2), leaf = new THREE.IcosahedronGeometry(1, 1), trunk = std({ color: '#7a5436', roughness: 0.9 });
  const q0 = leaf.attributes.position;
  for (let i = 0; i < q0.count; i++) { const x = q0.getX(i), y = q0.getY(i), z = q0.getZ(i), k = 1 + 0.12 * Math.sin(x * 9 + y * 7) * Math.sin(z * 8 - y * 5); q0.setXYZ(i, x * k, y * k, z * k); }
  leaf.computeVertexNormals();
  const straw = std({ color: '#d8ae58', map: grassTex(), roughness: 1 }), crown = std({ map: grassTex(), color: '#fff6e0', roughness: 0.9 }), pk = std({ roughness: 0.5 });
  let n = 0;
  for (let k = 0; k < 900 && n < 44; k++) {
    const x = -24 + r() * 42, z = -34 + r() * 66, field = isField(x, z);
    if (!field) continue;
    const wx = x, wz = z, y = level(x, z);
    if (ceiling(wx, wz, 1.2) < y + 2.4) continue;
    n++;
    const what = r();
    if (what < 0.3 && field) { bg.put('stack', g.pole, straw, [wx, y + 0.4, wz], [0.42, 0.8, 0.42], [0, 0, 0], null, true); bg.put('cap2', dome, straw, [wx, y + 0.72, wz], [0.68, 0.55, 0.68]); bg.put('tip', cone, straw, [wx, y + 1.36, wz], [0.14, 0.3, 0.14]); }
    else if (what < 0.62) {
      const c = pickOf(r, ['#d0481c', '#eda21e', '#e8c03a', '#7c8a34']), q = 0.5 + r() * 0.5;
      bg.put('trunk', g.pole, trunk, [wx, y + 0.6, wz], [0.11, 1.2, 0.11]);
      bg.put('crown', leaf, crown, [wx, y + 1.35, wz], [q, q * 0.85, q], [r(), r() * 3, 0], c, true);
      bg.put('crown', leaf, crown, [wx + q * 0.45, y + 1.0, wz + q * 0.2], [q * 0.6, q * 0.55, q * 0.6], [r(), r() * 3, 0], c);
    } else if (field) {
      for (let i = 0; i < 4; i++) { const px = wx + (r() - 0.5) * 1.6, pz = wz + (r() - 0.5) * 1.6; bg.put('field-pk', g.pumpkin, pk, [px, y + 0.14, pz], [1.6, 1.6, 1.6], [0, r() * 3, 0], pickOf(r, HUES.pumpkin)); bg.put('pkleaf', g.disc, crown, [px + 0.2, y + 0.06, pz - 0.15], [0.26, 1, 0.26], [0, 0, 0], '#567a28'); }
    }
  }
  // 出発点のまわりの干し竿
  for (const [x, z] of [[-3.5, 4], [-2.5, 10.5], [10.5, 2.5], [7.5, 8.2]]) {
    const y = level(x, z), top = Math.min(y + 2.1, ceiling(x, z, 1.2));
    if (top - y < 1) continue;
    for (const s of [-1.1, 1.1]) bg.put('leg', g.pole, m.bamboo, [x + s, (y + top) / 2, z - s * 0.5], [0.07, top - y, 0.07]);
    bg.put('bar', g.pole, m.bamboo, [x, top, z], [0.05, 2.6, 0.05], [0, 0.43, Math.PI / 2]);
    for (let i = 0; i < 11; i++) { const s = i / 10 * 2 - 1; for (let k = 0; k < 3; k++) bg.put('hangc', g.corn, m.grain, [x + s, top - 0.2 - k * 0.2, z - s * 0.45], [1.1, 1.2, 1.2], [0, r() * 3, Math.PI / 2], pickOf(r, HUES.corn)); }
  }
}

// 村の人。雨になると、ざるを抱えて軒へ入る
function people(kit) {
  const body = new THREE.ConeGeometry(0.3, 0.75, 8), head = new THREE.SphereGeometry(0.17, 8, 6), hat = new THREE.ConeGeometry(0.36, 0.2, 10), m = mats();
  const list = [[26.5, 9.4, 13.05, '#3c6e8a'], [41.2, 16.2, 13.91, '#8a4a5a'], [57.6, 35.2, 9.2, '#4a7a4a'], [63.5, 36.4, 9, '#3c6e8a', 1], [68, 41.6, 9, '#a05a30', 1], [72.3, 36.5, 9, '#5a5a8a', 1], [101.6, 45.2, 7, '#a05a30'], [105.5, 38, 7, '#3c6e8a']];
  list.forEach(([x, z, y, c, rain], i) => {
    const who = new THREE.Group(), load = new THREE.Group();
    who.add(part(body, c, 0, 0.38, 0), part(head, '#e8b890', 0, 0.86, 0), part(hat, '#e6c878', 0, 1.04, 0));
    load.add(new THREE.Mesh(G.disc, m['t-' + KINDS[i % 4]]), new THREE.Mesh(G.rim, m.rim)); load.scale.set(0.45, 1, 0.45); load.position.set(0.28, 0.62, 0.28); who.add(load);
    who.position.set(x, y, z); who.rotation.y = -0.8; kit.group.add(who);
    if (y > 9.5 || (x < 30 && z < 10) || x === 57.6) kit.group.add(part(G.pole, '#9a6a3a', x, y - 2.5, z, 0.12, 5, 0.12), part(G.box, '#a8743e', x, y - 0.06, z, 1.1, 0.12, 1.1));
    kit.anim.push((t) => { const hop = Math.abs(Math.sin(t * (rain ? 7 : 2.2) + i)) * (rain ? 0.12 : 0.05); who.position.set(x + (rain ? Math.sin(t * 1.6 + i) * 0.45 : 0), y + hop, z); });
  });
}

// 霧、雨、舞う葉
function weather(kit) {
  const { group, anim } = kit, r = rng(71), mist = new THREE.MeshBasicMaterial({ map: mistTex(), color: '#b9c4e4', transparent: true, depthWrite: false, opacity: 0.7 });
  const veil = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mist, 46), o = new THREE.Object3D(), at = [];
  for (let i = 0; i < 46; i++) { const x = -18 + r() * 34, z = -18 + r() * 52; at.push([x, level(x, z) + 0.45 + r() * 0.5, z, 5 + r() * 7, r() * TAU]); }
  veil.frustumCulled = false; group.add(fx(veil));
  const N = 420, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.55, 0.018), new THREE.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: 0, depthWrite: false }), N), drop = [];
  for (let i = 0; i < N; i++) drop.push([r() * 22 - 11, r() * 9, r() * 18 - 9, 9 + r() * 5]);
  rain.frustumCulled = false; group.add(fx(rain));
  const leaf = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 5), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 90), falling = [];
  for (let i = 0; i < 90; i++) { falling.push([r() * 24 - 12, r() * 10, r() * 24 - 12, r() * TAU]); leaf.setColorAt(i, col(pickOf(r, ['#d8561e', '#eda42a', '#b8361c', '#f2c94a']))); }
  leaf.frustumCulled = false; group.add(leaf);
  anim.push((t, w) => {
    const b = w.ball;
    mist.opacity = 0.75 * (S.dawn ?? 1); veil.visible = mist.opacity > 0.02;
    at.forEach(([x, y, z, s, p], i) => { o.position.set(x + Math.sin(t * 0.12 + p) * 1.6, y, z); o.rotation.set(0, 0, 0); o.scale.set(s, 1, s * 0.7); o.updateMatrix(); veil.setMatrixAt(i, o.matrix); });
    veil.instanceMatrix.needsUpdate = true;
    rain.material.opacity = 0.55 * (S.rain || 0); rain.visible = rain.material.opacity > 0.02;
    if (rain.visible) { drop.forEach(([x, y, z, v], i) => { o.position.set(b.x + x, b.y - 2 + ((y - t * v) % 9 + 9) % 9, b.z + z); o.rotation.set(0.12, 0, 0.12); o.scale.set(1, 1, 1); o.updateMatrix(); rain.setMatrixAt(i, o.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    falling.forEach(([x, y, z, p], i) => { o.position.set(b.x + ((x + t * 0.5 - b.x) % 24 + 36) % 24 - 12, b.y - 3 + ((y - t * 0.6) % 10 + 10) % 10, b.z + z + Math.sin(t + p) * 0.6); o.rotation.set(t * 1.7 + p, t + p, p); o.scale.setScalar(1 - (S.rain || 0)); o.updateMatrix(); leaf.setMatrixAt(i, o.matrix); });
    leaf.instanceMatrix.needsUpdate = true;
  });
}

// 時間: 夜明け前, 朝, 昼, にわか雨, 夕焼け
const HOURS = [
  { sun: '#ffc6c0', p: 1.7, at: [-22, 12, 16], sky: '#97a4e0', g: '#76586a', haze: '#6a6c9c', fill: 1.8, win: 2.8, env: 0.55, near: 18, far: 58 },
  { sun: '#ffdcae', p: 2.8, at: [22, 24, 6], sky: '#bcd4f0', g: '#8a6a4a', haze: '#d6c4ae', fill: 1.2, win: 0.2, env: 0.6, near: 20, far: 80 },
  { sun: '#fff3dc', p: 3.1, at: [8, 34, 16], sky: '#c8dcff', g: '#96784e', haze: '#cfd6de', fill: 1.15, win: 0, env: 0.7, near: 24, far: 95 },
  { sun: '#8ea2c4', p: 0.9, at: [-8, 30, 10], sky: '#8b9cbc', g: '#444452', haze: '#66718a', fill: 1.7, win: 2.4, env: 0.5, near: 14, far: 55 },
  { sun: '#ffb06a', p: 3.1, at: [28, 19, -2], sky: '#aaa6e0', g: '#805060', haze: '#b87c94', fill: 1.25, win: 2.4, env: 0.6, near: 30, far: 110 },
];
const hour = (b) => (b.x > 76 ? 4 : b.x > 59 && b.z > 33 ? 3 : b.x < 17.5 && b.y < 9 ? 0 : b.x > 36 ? 1 + smooth(14, 30, b.z) : 1);

function trayTopper(m, kind, n) {
  const list = [], r = rng(n);
  for (let i = 0; i < 70; i++) {
    const s = r() < 0.5 ? -1 : 1, x = (r() - 0.5) * 1.6 * m.len, z = s * (m.hw * (0.74 + r() * 0.2)) * Math.sqrt(1 - (x / (m.len * 1.08)) ** 2);
    list.push([x, 0.04 + r() * 0.09, z, r() * TAU, pickOf(r, HUES[kind])]);
  }
  const g = parts(), im = new THREE.InstancedMesh(g[kind], mats().grain, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, a, c], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col(c)); });
  return im;
}

export default {
  ground: -6,
  dust: [0.04, 0.22, '#ffe6b8'],
  floor: { main: ['#d8b98a', '#cfae7c'], station: ['#c9a274', '#bf976a'], parlor: ['#dfe0b0', '#d4d6a2'], fair: ['#f2d8a6', '#e8cb96'], sweets: ['#c3ccdc', '#b4bdd0'], tower: ['#d8d3c6', '#ccc7ba'], court: ['#f0cfa4', '#e6c296'] },
  trim: { color: '#8a5f30', roughness: 0.6 },
  skirt: (w) => ({ station: 1.4, parlor: 1.4, sweets: 0.5, tower: 1.0, court: 0.8 }[w.cell.mat] ?? 0.45),
  mat(name) {
    const look = { station: [soilTex, 0.95], parlor: [grassTex, 0.95], fair: [deckTex, 0.6], sweets: [tileTex, 0.42], tower: [stoneTex, 0.7], court: [cobbleTex, 0.75], valley: [carpetTex, 0.55], plank: [woodTex, 0.7], winnow: [weaveTex, 0.65] }[name] || [deckTex, 0.7];
    const map = look[0](); return phys({ map, bumpMap: map, bumpScale: name === 'sweets' ? 5 : 2, vertexColors: true, roughness: look[1], clearcoat: name === 'sweets' || name === 'tower' ? 0.25 : 0 });
  },
  side(name) {
    const stone = name === 'station' || name === 'parlor' || name === 'tower' || name === 'court';
    return std({ color: stone ? '#b4a48c' : name === 'sweets' ? '#3a3e4a' : '#a4743e', map: stone ? stoneTex() : woodTex(), roughness: 0.85, side: THREE.DoubleSide });
  },
  paint(s, u, v, pos) {
    if (s.skin === 'valley') return Math.abs(v - 0.5) < 0.22 ? '#ffd2b0' : Math.abs(v - 0.5) < 0.4 ? '#ffffff' : '#ffd27a';
    if (s.skin === 'winnow') {
      const dx = pos[0] - 89.2, dz = pos[2] - 39, q = Math.hypot(dx, dz);
      if (q < 1.1) return '#ffdc80';
      if (q > 3.75) return '#c98a48';
      const n = ((Math.floor((Math.atan2(dz, dx) + q * 0.22) / TAU * 10) % 10) + 10) % 10;
      return ['#e8503a', '#ffd23a', '#9fbc4e', '#ff8a2a', '#fff0d0'][n % 5];
    }
    return '#f0d4a8';
  },
  // 手すりは竹の横木と杭。軒下と見晴らしは瓦をのせた低い塀
  rails(rails) {
    const g = new THREE.Group(), bg = bag(), p = parts(), m = mats(), v = (a) => new THREE.Vector3(...a), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const t of rails) {
      const c = v(t.c), u = v(t.u).normalize(), len = t.e[0] * 2, h = t.e[1], rot = () => { q.setFromUnitVectors(up, u); e.setFromQuaternion(q); return [e.x, e.y, e.z]; };
      const wallish = (c.x > 59 && c.x < 74.5) || c.x > 98.8;
      if (wallish) {
        q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), u); e.setFromQuaternion(q);
        bg.put('pw', p.box, m.wall, [c.x, c.y, c.z], [len, h * 1.7, 0.14], [e.x, e.y, e.z]);
        bg.put('pc', p.box, m.cap, [c.x, c.y + h * 0.92, c.z], [len + 0.1, 0.12, 0.3], [e.x, e.y, e.z]);
      } else {
        for (const k of [0.95, 0.1]) bg.put('pr', p.pole, m.bamboo, [c.x, c.y + h * k, c.z], [0.065, len, 0.065], rot(), null, true);
        const n = Math.max(1, Math.round(len / 1.1));
        for (let i = 0; i <= n; i++) { const d = (i / n - 0.5) * len; bg.put('pp', p.pole, m.wood, [c.x + u.x * d, c.y + u.y * d, c.z + u.z * d], [0.085, h * 2.3, 0.085]); }
      }
    }
    bg.flush(g); return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), p = parts(), mt = mats();
    if (m.type === 'seesaw') {
      const i = +m.skin.slice(4), kind = ['chili', 'mum', 'corn'][i];
      const face = shade(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.9, 0.2, 36), [mt.rim, std({ map: weaveTex(), color: ['#ffc9a0', '#fff0a8', '#ffe0a0'][i], roughness: 0.65 }), mt.rim])); face.scale.set(m.len * 1.04, 1, m.hw); face.position.y = -0.1;
      const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 6, 40).rotateX(Math.PI / 2), std({ color: ['#c9361f', '#e8a712', '#e07a14'][i], roughness: 0.6 }))); rim.scale.set(m.len * 1.04, 1, m.hw);
      g.add(face, rim, trayTopper(m, kind, 40 + i)); g.position.set(m.x, m.y, m.z);
      const axle = shade(new THREE.Mesh(p.pole, mt.wood)); axle.scale.set(0.16, m.hw * 2.5, 0.16); axle.rotation.x = Math.PI / 2; axle.position.set(m.x, m.y - 0.34, m.z); kit.base.add(axle);
      for (const s of [-1.15, 1.15]) { const leg = shade(new THREE.Mesh(p.pole, mt.wood)), h = m.y - 0.3 - level(m.x, m.z + s * m.hw); leg.scale.set(0.14, h, 0.14); leg.position.set(m.x, m.y - 0.3 - h / 2, m.z + s * m.hw); kit.base.add(leg); }
      kit.anim.push(() => { g.rotation.z = m.a; }); return g;
    }
    if (m.skin === 'pumpkin') {
      const big = shade(new THREE.Mesh(pumpkinGeo(m.r, 10, 10), std({ color: m.type === 'slider' ? '#ee7a18' : '#d99a22', roughness: 0.5 }))); big.position.y = m.r * 0.72;
      g.add(big, part(p.pole, '#63752a', 0, m.r * 1.5, 0, 0.07, 0.24, 0.07), part(p.disc, '#7a9a32', 0.2, m.r * 1.42, 0.05, 0.24, 1, 0.16));
      let last = null, roll = 0;
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); if (last !== null) roll += m.px - last; last = m.px; big.rotation.y = roll * 1.4; });
      return g;
    }
    if (m.skin === 'carry') {
      const out = Math.sign(m.a[2] - m.b[2]), face = new THREE.Mesh(p.disc, mt['t-' + (m.a[0] < 65 ? 'chili' : m.a[0] < 69 ? 'mum' : 'corn')]), rim = shade(new THREE.Mesh(p.rim, mt.rim));
      face.scale.set(m.r, 1, m.r); rim.scale.set(m.r, 2.2, m.r); face.position.y = rim.position.y = m.tall; g.add(face, rim);
      for (const s of [-0.3, 0.3]) { const pole = part(p.pole, '#c9a85a', s, m.tall - 0.14, out * 1.3, 0.05, 2.6, 0.05); pole.rotation.x = Math.PI / 2; g.add(pole); }
      g.add(part(p.pole, '#a8824a', 0, m.tall / 2, 0, m.r * 0.6, m.tall, m.r * 0.6));
      kit.anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
    }
    if (m.skin === 'hoist') {
      const floor = shade(new THREE.Mesh(new THREE.BoxGeometry(m.hw * 2, m.th * 2, m.hd * 2), std({ map: weaveTex(), roughness: 0.8 }))); floor.position.y = -m.th; g.add(floor);
      const rope = std({ color: '#e0c690', roughness: 0.9 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const rr = new THREE.Mesh(p.pole, rope); rr.scale.set(0.03, 2.4, 0.03); rr.position.set(sx * 0.48, 1.15, sz * 0.48); rr.rotation.set(sz * -0.4, 0, sx * 0.4); g.add(rr); }
      for (const sz of [-1, 1]) g.add(part(p.box, '#a8743e', 0, 0.17, sz * (m.hd - 0.05), m.hw * 2, 0.34, 0.1));
      const x = m.a[0], z = m.a[2], top = m.b[1] + 3.1, wheel = new THREE.Group();
      for (const sz of [-1.5, 1.5]) { const h = top - m.a[1] + 0.6; kit.base.add(part(p.pole, '#9a6a3a', x, top - h / 2, z + sz, 0.13, h, 0.13)); }
      kit.base.add(part(p.box, '#9a6a3a', x, top, z, 0.26, 0.26, 3.4), part(p.box, '#2c2f38', x, top + 0.34, z, 1.2, 0.12, 3.8));
      wheel.add(shade(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 8, 24), mt.wood)), part(p.box, '#9a6a3a', 0, 0, 0, 0.7, 0.07, 0.07), part(p.box, '#9a6a3a', 0, 0, 0, 0.07, 0.7, 0.07)); wheel.position.set(x, top - 0.45, z); kit.base.add(wheel);
      const line = new THREE.Mesh(p.pole, rope); kit.base.add(line);
      kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); const y0 = m.py + 2.2, y1 = top - 0.5; line.position.set(m.px, (y0 + y1) / 2, m.pz); line.scale.set(0.035, Math.max(0.01, y1 - y0), 0.035); wheel.rotation.z = m.py * 2.4; });
      return g;
    }
    if (m.skin === 'mill') {
      const stone = std({ color: '#c6b69c', map: stoneTex(), roughness: 0.85 });
      const top = shade(new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 0.4, 40), [stone, std({ map: millTex(), roughness: 0.8 }), stone])); top.position.y = -0.2; g.add(top);
      const low = shade(new THREE.Mesh(new THREE.CylinderGeometry(m.r * 1.12, m.r * 1.2, 0.55, 48), stone)); low.position.set(m.x, m.y - 0.7, m.z); kit.base.add(low);
      const trough = new THREE.Mesh(new THREE.TorusGeometry(m.r * 1.18, 0.16, 6, 48).rotateX(Math.PI / 2), std({ color: '#f0c24a', roughness: 1 })); trough.position.set(m.x, m.y - 0.42, m.z); kit.base.add(trough);
      const h = m.y - 0.9 - level(m.x, m.z), foot = part(p.pole, '#8d8578', m.x, m.y - 0.9 - h / 2, m.z, 1.4, h, 1.4); kit.base.add(foot);
      // 引き木は玉の上を回る
      const arm = new THREE.Group(); arm.add(part(p.box, '#9a6a3a', m.r * 0.75, 1.15, 0, m.r * 1.7, 0.14, 0.14), part(p.pole, '#9a6a3a', m.r * 1.55, 0.85, 0, 0.07, 0.7, 0.07)); g.add(arm);
      arm.add(part(p.pole, '#9a6a3a', 0, 0.6, 0, 0.1, 1.2, 0.1)); arm.children[2].visible = false;
      g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; }); return g;
    }
    if (m.skin === 'board') {
      const face = shade(new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.9, 0.16, 32), [mt.rim, std({ map: weaveTex(), color: '#ffb080', roughness: 0.7 }), mt.rim])); face.position.y = -0.08;
      const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.07, 8, 40).rotateX(Math.PI / 2), std({ color: '#c8341e', roughness: 0.5 })));
      const arrow = fx(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 3), new THREE.MeshBasicMaterial({ color: '#ffd45a', transparent: true, opacity: 0.85 }))); arrow.rotation.z = -Math.PI / 2;
      g.add(face, rim, arrow); g.position.set(m.x, m.y, m.z);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a > 0 && a < 0.7 ? Math.exp(-a * 5) : 0; face.position.y = -0.08 + Math.sin(a * 26) * k * 0.3; rim.position.y = face.position.y + 0.08; arrow.position.set(m.r + 0.5 + Math.sin(t * 4) * 0.15, 0.2, 0); });
      return g;
    }
    return null;
  },
  // ゴールの脇に、まだ空いているざるが 1 枚
  goal(Gl, kit) {
    const g = new THREE.Group(), x = Gl.x + Gl.w / 2, z = Gl.z + Gl.d / 2, mt = mats(), p = parts();
    const face = new THREE.Mesh(p.disc, std({ map: weaveTex(), roughness: 0.7, emissive: lin('#ffb347'), emissiveIntensity: 0.25 })), rim = new THREE.Mesh(p.rim, mt.rim);
    face.scale.set(1.15, 1, 1.15); rim.scale.set(1.15, 1, 1.15); face.position.set(x, Gl.h + 0.03, z); rim.position.set(x, Gl.h + 0.06, z); g.add(face, rim);
    const spots = [[100.6, 38.2, 'chili'], [103.2, 38.4, 'mum'], [105.9, 38.5, 'corn'], [106.2, 41.2, 'bean'], [106.1, 44.2, 'chili'], [100.6, 44.6, 'mum']];
    for (const [sx, sz, k] of spots) {
      const a = new THREE.Mesh(p.disc, mt['t-' + k]), b = shade(new THREE.Mesh(p.rim, mt.rim)); a.scale.set(1.15, 1, 1.15); b.scale.set(1.15, 1, 1.15); a.position.set(sx, Gl.h + 0.02, sz); b.position.set(sx, Gl.h + 0.05, sz); g.add(a, b);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.04, 8, 64).rotateX(Math.PI / 2), std({ color: '#000', emissive: lin('#ffb347'), emissiveIntensity: 3 })); g.add(ring);
    kit.anim.push((t) => ring.position.set(x, Gl.h + 0.4 + Math.sin(t * 2) * 0.22, z));
    return g;
  },
  // 中間点は軒先の丸いちょうちん。通ると灯る
  check(c, i, kit) {
    const g = new THREE.Group(), p = parts(), mats2 = [];
    for (const [dx, dz] of [[0.25, 0.25], [c.w - 0.25, 0.25]]) {
      const m = std({ color: '#b8322a', emissive: lin('#ff7a30'), emissiveIntensity: 0.1 }); mats2.push(m);
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), m); o.scale.y = 0.8; o.position.set(c.x + dx, c.h + 1.25, c.z + dz);
      g.add(o, part(p.pole, '#7a5a3a', c.x + dx, c.h + 0.6, c.z + dz, 0.04, 1.2, 0.04));
    }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; for (const m of mats2) m.emissiveIntensity = on ? 2.6 : 0.15 + 0.08 * Math.sin(t * 3); });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [at, c] of [[0, '#4a4c86'], [0.14, '#8a6c9c'], [0.26, '#e69a86'], [0.36, '#ffca88'], [0.45, '#ffe2ac'], [1, '#f0b890']]) q.addColorStop(at, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    S.h = null; S.fov = 37; S.low = 0;
    const bg = bag(); parts(); mats();
    const mb = merged(); land(kit, mb); village(kit, mb); mb.flush(kit.group); ridges(kit); heroRacks(kit, bg); under(kit, bg); autumn(kit, bg); bg.flush(kit.group);
    creatures(kit); people(kit); weather(kit);
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, ball, camera, dt } = env, b = w.ball;
    const want = hour(b); S.h = S.h === null ? want : S.h + (want - S.h) * (1 - Math.exp(-1.8 * dt));
    const i = clamp(Math.floor(S.h), 0, 3), k = clamp(S.h - i, 0, 1), P = HOURS[i], Q = HOURS[i + 1];
    const mix = (key) => col(P[key]).lerp(col(Q[key]), k), num = (key) => P[key] + (Q[key] - P[key]) * k;
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(...P.at.map((v, n) => v + (Q.at[n] - v) * k));
    fill.color.copy(mix('sky')); fill.groundColor.copy(mix('g')); fill.intensity = num('fill'); rim.color.copy(mix('sky'));
    haze.color.copy(mix('haze')); haze.near = num('near'); haze.far = num('far');
    scene.environmentIntensity = num('env');
    mats().win.emissiveIntensity = num('win');
    S.dawn = 1 - smooth(0.2, 1, S.h); if (S.water) { S.water.emissive.copy(lin('#3a3050')).lerp(lin('#c8808c'), S.dawn); S.water.emissiveIntensity = 0.16 + 0.12 * S.dawn; } S.rain = 1 - smooth(0, 0.8, Math.abs(S.h - 3));
    // 棚では少し、空と見晴らしでは大きく引いて村を見せる
    const wide = w.done ? 44 : b.x > 98 ? 46 : b.x < 9 && b.z < 9 && b.y < 6 ? 37 : b.fly ? 40 : b.y > 10 ? 34 : 30;
    S.fov += (wide - S.fov) * (1 - Math.exp(-(b.x > 98 ? 1 : 2) * dt));
    // ゴールしたら視点を下げ、村の屋根越しに山並みと空を見る
    S.low += ((w.done ? 1 : 0) - S.low) * (1 - Math.exp(-1.3 * dt));
    const low = S.low > 0.002 ? S.low : 0;
    S.far.visible = low > 0;
    if (low || S.lowered) {
      const d = camera.position.length(), k = smooth(0, 1, low);
      camera.position.set(1, 0.98 - 0.56 * k, 1).setLength(d); camera.lookAt(0, 0, 0); camera.lookAt(0, 9 * k, 0); camera.far = d + 110 + 320 * k;
      haze.far += 90 * k; S.lowered = low > 0;
    }
    if (low || S.lowered || Math.abs(camera.fov - S.fov) > 0.02) { camera.fov = S.fov; camera.updateProjectionMatrix(); }
  },
};
