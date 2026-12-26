// 港から島の灯台まで、荷物の旅の見た目。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = (r, a) => a[Math.floor(r() * a.length)];
const mats = {};
const M = (k, o) => (mats[k] ||= phys(o));
// 塗りの色から生地を決める。金属は映り込み、つやのない物は布、ほかは塗装のむら
const P = (color, rough = 0.6, extra = {}) => { const m = (mats[color + rough + JSON.stringify(extra)] ||= (extra.metalness || 0) >= 0.5
  ? kiji.brass(color, { roughness: rough, dirt: '#2a2018', tone: 0.6, ...extra })
  : rough >= 0.85 ? kiji.cloth(color, { roughness: rough, ...extra })
    : kiji.on(phys({ color, roughness: rough, ...extra }), 'plaster', { tone: 0.3, bump: 0.25, wear: 0.9, up: false })); if (rough < 0.85 && !Object.keys(extra).length) m.userData.fam = rough < 0.45 ? 0.35 : rough < 0.65 ? 0.55 : 0.75; return m; };
const family = (rough) => (mats['fam' + rough] ||= kiji.on(phys({ color: '#ffffff', vertexColors: true, roughness: rough }), 'plaster', { tone: 0.3, bump: 0.25, wear: 0.9, up: false }));
const K = (kind, color, o = {}) => (mats[kind + color + JSON.stringify(o)] ||= kiji[kind](color, o));
const glowM = (color, k = 2) => (mats['g' + color + k] ||= new THREE.MeshBasicMaterial({ color: lin(color).multiplyScalar(k) }));
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const mesh = (g, geo, mat, x, y, z, cast = true) => { const q = geo.type === 'TorusGeometry' && geo.parameters; if (q && q.radius < 0.7 && (q.radialSegments > 5 || q.tubularSegments > 14)) geo = new THREE.TorusGeometry(q.radius, q.tube, Math.min(q.radialSegments, 5), Math.min(q.tubularSegments, 14), q.arc); if (geo.type === 'BoxGeometry' || geo.type === 'CylinderGeometry') kiji.edge(geo); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const bx = (g, w, h, d, mat, x, y, z, cast) => mesh(g, boxG(w, h, d), mat, x, y, z, cast);
const rb = (g, w, h, d, mat, x, y, z, rad = 0.08, cast) => mesh(g, rad > 0.055 ? new RoundedBoxGeometry(w, h, d, 1, rad) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, cast);
const cy = (g, a, b, h, mat, x, y, z, n = 14, cast) => mesh(g, new THREE.CylinderGeometry(a, b, h, n), mat, x, y, z, cast);
const ball = (g, r, mat, x, y, z, n = 14) => { if (r < 0.09) n = Math.min(n, 8); else if (r < 0.3) n = Math.min(n, 12); else if (r < 0.7) n = Math.min(n, 20); return mesh(g, new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), mat, x, y, z); };
// 2 点を結ぶ棒
function beam(g, a, b, r, mat, n = 6) {
  const d = b.clone().sub(a), m = mesh(g, new THREE.CylinderGeometry(r, r, 1, n), mat, 0, 0, 0);
  const set = (p, q) => { d.copy(q).sub(p); m.position.copy(p).addScaledVector(d, 0.5); m.scale.y = d.length() || 0.001; m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); };
  set(a, b); m.set = set; return m;
}

// 動かない形を材質ごとにまとめる。動くものは userData.live
const live = (o) => { o.userData.live = true; return o; };
function bake(root) {
  root.updateMatrixWorld(true);
  const units = [root];
  root.traverse((o) => { if (o !== root && o.userData.live) units.push(o); });
  for (const u of units) {
    const inv = u.matrixWorld.clone().invert(), by = new Map();
    const walk = (o) => {
      for (const c of [...o.children]) {
        if (c.userData.live) continue;
        if (c.isMesh && !c.isInstancedMesh && !c.children.length && !c.material.isShaderMaterial) {
          const tint = c.material.userData.fam && c.material.color;
          if (tint) {
            const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(), n = q.attributes.position.count, col = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) col.set([tint.r, tint.g, tint.b], i * 3);
            q.setAttribute('color', new THREE.BufferAttribute(col, 3)); c.geometry = q; c.material = family(c.material.userData.fam);
          }
          const k = c.material.uuid + c.castShadow + !!c.userData.fx;
          if (!by.has(k)) by.set(k, []);
          by.get(k).push(c);
        } else walk(c);
      }
    };
    walk(u);
    for (const list of by.values()) {
      if (list.length < 2) continue;
      const worn = list.some((c) => c.geometry.attributes.kEdge);
      const geos = list.map((c) => {
        const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'kEdge', 'color'].includes(n)) q.deleteAttribute(n);
        if (worn && !q.attributes.kEdge) q.setAttribute('kEdge', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 4), 4));
        if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
        q.clearGroups();
        return q.applyMatrix4(inv.clone().multiply(c.matrixWorld));
      });
      const c = list[0], m = new THREE.Mesh(mergeGeometries(geos), c.material);
      m.castShadow = c.castShadow; m.receiveShadow = c.receiveShadow; if (c.userData.fx) m.userData.fx = true;
      for (const q of list) q.removeFromParent();
      u.add(m);
    }
  }
  return root;
}

// ---- 絵柄 ----
const texes = {};
const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function speck(g, s, r, n, cols, a, b) {
  for (let i = 0; i < n; i++) { g.fillStyle = pick(r, cols); g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, (a + r() * b) * 0.7, r() * TAU, 0, TAU); g.fill(); }
}
const T = (k) => (texes[k] ||= rep(canvasTex(512, (g, s) => {
  const r = rng(k.length * 131 + k.charCodeAt(1));
  const planks = (base, cols, n) => {
    for (let i = 0; i < n; i++) {
      const h = s / n; g.fillStyle = pick(r, cols); g.fillRect(0, i * h, s, h);
      for (let j = 0; j < 40; j++) { g.strokeStyle = 'rgba(60,30,10,.28)'; g.lineWidth = 1 + r() * 2; const y = i * h + r() * h, x = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 90, y + (r() - 0.5) * 6); g.stroke(); }
      g.fillStyle = base; g.fillRect(0, i * h, s, 4); const x = r() * s; g.fillRect(x, i * h, 5, h);
      g.fillStyle = '#3a2a20'; for (const dx of [-14, 18]) { g.beginPath(); g.arc(x + dx, i * h + h * 0.5, 3.5, 0, TAU); g.fill(); }
    }
  };
  if (k === 'cobble') {
    g.fillStyle = '#2a3040'; g.fillRect(0, 0, s, s);
    for (let row = 0; row < 10; row++) for (let i = -1; i < 8; i++) {
      const w = s / 8, h = s / 10, x = i * w + (row % 2) * w / 2, y = row * h;
      g.fillStyle = pick(r, ['#8a93a8', '#7c8498', '#98a0b0', '#6e7890', '#a09aa0']); g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 16); g.fill();
      g.fillStyle = 'rgba(255,240,220,.22)'; g.beginPath(); g.ellipse(x + w * 0.4, y + h * 0.34, w * 0.22, h * 0.12, -0.2, 0, TAU); g.fill();
    }
  } else if (k === 'girder') {
    g.fillStyle = '#e0a030'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 42) for (let x = 0; x < s; x += 42) { g.save(); g.translate(x + 21, y + 21); g.rotate(((x + y) / 42) % 2 ? 0.78 : -0.78); g.fillStyle = '#ffc858'; g.fillRect(-14, -4, 28, 8); g.fillStyle = 'rgba(90,50,0,.35)'; g.fillRect(-14, 3, 28, 3); g.restore(); }
    speck(g, s, r, 160, ['rgba(130,60,20,.35)'], 2, 7);
  } else if (k === 'deck') planks('#4a2c1c', ['#b8784a', '#a86a40', '#c4885a', '#9a603c'], 8);
  else if (k === 'pier') planks('#4a443c', ['#b8b0a0', '#a8a090', '#c4bcaa', '#988e7c'], 7);
  else if (k === 'iron') {
    g.fillStyle = '#5a4a48'; g.fillRect(0, 0, s, s); speck(g, s, r, 500, ['rgba(160,90,40,.3)', 'rgba(20,10,10,.35)'], 2, 8);
    for (let i = 0; i <= 4; i++) { g.fillStyle = '#2a2224'; g.fillRect(i * s / 4 - 3, 0, 6, s); g.fillRect(0, i * s / 4 - 3, s, 6); }
    g.fillStyle = '#c89860'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [a, b] of [[14, 14], [114, 14], [14, 114], [114, 114]]) { g.beginPath(); g.arc(i * s / 4 + a, j * s / 4 + b, 5, 0, TAU); g.fill(); }
  } else if (k === 'flag') {
    g.fillStyle = '#3a302c'; g.fillRect(0, 0, s, s);
    for (let row = 0, y = 0, h; row < 5; row++, y += h) for (let x = -(row % 2) * 50, w; x < s; x += w) {
      h = [116, 90, 110, 88, 108][row]; w = x + 200 > s ? s - x : 66 + r() * 100;
      g.fillStyle = pick(r, ['#a8906c', '#948068', '#b49c78', '#8a7c70', '#9c8260']); g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 18); g.fill();
      g.strokeStyle = 'rgba(255,246,220,.7)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 14, y + 10); g.lineTo(x + w - 16, y + 10); g.stroke();
      g.strokeStyle = 'rgba(60,40,30,.45)'; g.beginPath(); g.moveTo(x + 14, y + h - 9); g.lineTo(x + w - 16, y + h - 9); g.stroke();
    }
    speck(g, s, r, 420, ['rgba(70,52,40,.3)', 'rgba(255,240,210,.22)'], 1, 3);
    g.fillStyle = '#3a302c'; for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 20, y + r() * 6); g.lineTo(x + r() * 6, y + 8 + r() * 16); g.fill(); }
    for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s; for (let j = 0; j < 46; j++) dot(g, pick(r, ['rgba(70,100,44,.75)', 'rgba(104,132,56,.6)', 'rgba(46,72,36,.7)']), x + (r() - 0.5) * 54 * r(), y + (r() - 0.5) * 34 * r(), 2 + r() * 5); }
    for (let i = 0; i < 8; i++) { const x = r() * s, y = r() * s, a = 24 + r() * 44; dot(g, 'rgba(20,24,40,.34)', x, y, a, a * 0.55); dot(g, 'rgba(190,210,255,.5)', x - a * 0.3, y - a * 0.16, a * 0.34, 3); }
  } else if (k === 'rock') {
    g.fillStyle = '#7a6450'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { g.fillStyle = pick(r, ['#c8a880', '#b09070', '#d8bc90', '#a08468']); const x = r() * s, y = r() * s, q = 22 + r() * 30; g.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU, d = q * (0.7 + r() * 0.4); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); }
    speck(g, s, r, 240, ['#5a7a3a', '#7a9a48'], 2, 4);
  } else if (k === 'brass') {
    g.fillStyle = '#c89848'; g.fillRect(0, 0, s, s); for (let i = 16; i < s; i += 34) { g.strokeStyle = i % 68 > 34 ? '#f4d488' : '#8a6428'; g.lineWidth = 5; g.beginPath(); g.arc(s / 2, s / 2, i, 0, TAU); g.stroke(); }
  } else if (k === 'brick') {
    g.fillStyle = '#c8b8a8'; g.fillRect(0, 0, s, s);
    for (let row = 0; row < 16; row++) for (let i = -1; i < 8; i++) { g.fillStyle = pick(r, ['#9a4a3a', '#8a3e34', '#aa5a42', '#7a3a34']); g.fillRect(i * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28); }
  } else if (k === 'ridge') {
    for (let x = 0; x < s; x += 32) { const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, '#9a9a9a'); q.addColorStop(0.4, '#ffffff'); q.addColorStop(0.7, '#e0e0e0'); q.addColorStop(1, '#808080'); g.fillStyle = q; g.fillRect(x, 0, 32, s); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, s, 20); g.fillRect(0, s - 20, s, 20);
  } else if (k === 'rope') {
    g.fillStyle = '#b89058'; g.fillRect(0, 0, s, s);
    for (let i = 12; i < s * 0.72; i += 22) { g.strokeStyle = '#8a6434'; g.lineWidth = 6; g.beginPath(); g.arc(s / 2, s / 2, i, 0, TAU); g.stroke(); g.strokeStyle = '#e0bc80'; g.lineWidth = 3; for (let a = 0; a < TAU; a += 18 / i) { g.beginPath(); g.arc(s / 2, s / 2, i + 11, a, a + 7 / i); g.stroke(); } }
    for (let a = 0; a < 6; a++) { g.strokeStyle = '#5a3a1a'; g.lineWidth = 14; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(a * TAU / 6) * s / 2, s / 2 + Math.sin(a * TAU / 6) * s / 2); g.stroke(); }
  }
})));

// 色の絵と高さの絵を同じ乱数で描く
const paint = (w, h, seed, draw) => {
  const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h;
  draw(a.getContext('2d'), b.getContext('2d'), rng(seed));
  const map = rep(new THREE.CanvasTexture(a)), bump = rep(new THREE.CanvasTexture(b)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = bump.anisotropy = 8;
  return { map, bump };
};
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const dot = (g, c, x, y, rx, ry = rx) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
// さびの雨だれ
function drip(g, r, x, y, len, w, a = 0.65) {
  const q = g.createLinearGradient(0, y, 0, y + len); q.addColorStop(0, `rgba(150,72,24,${a})`); q.addColorStop(0.3, `rgba(160,84,30,${a * 0.6})`); q.addColorStop(1, 'rgba(160,90,40,0)');
  g.fillStyle = q; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.3 + (r() - 0.5) * 3, y + len); g.lineTo(x - w * 0.3, y + len); g.fill();
  dot(g, `rgba(100,40,12,${a})`, x, y, w * 1.1, w * 0.7);
}
const pics = {};
const cobblePic = () => (pics.cobble ||= paint(1024, 1024, 11, (g, b, r) => {
  rect(g, '#242a38', 0, 0, 1024, 1024); rect(b, '#202020', 0, 0, 1024, 1024);
  const w = 1024 / 9, h = 1024 / 12;
  for (let row = 0; row < 12; row++) {
    for (let i = 0; i < 9; i++) {
      const x = i * w + (row % 2) * w / 2 + (r() - 0.5) * 8, y = row * h + (r() - 0.5) * 6, col = pick(r, ['#8a93a8', '#727a90', '#9aa0ae', '#66708a', '#a0949a', '#7e8694']), ww = w - 9 - r() * 8, hh = h - 9 - r() * 6, rad0 = [10 + r() * 24, 10 + r() * 20, 10 + r() * 24, 10 + r() * 16];
      const specks = Array.from({ length: 14 }, () => [pick(r, ['rgba(20,20,30,.35)', 'rgba(255,255,255,.16)']), r(), r(), 1 + r() * 2.5]);
      for (const dx of x + w > 1024 ? [0, -1024] : [0]) {
        g.fillStyle = col; g.beginPath(); g.roundRect(x + dx + 4, y + 4, ww, hh, rad0); g.fill();
        const q = b.createRadialGradient(x + dx + w / 2, y + h / 2, 4, x + dx + w / 2, y + h / 2, w * 0.62); q.addColorStop(0, '#ffffff'); q.addColorStop(0.65, '#c0c0c0'); q.addColorStop(1, '#505050'); b.fillStyle = q; b.beginPath(); b.roundRect(x + dx + 4, y + 4, ww, hh, rad0); b.fill();
        dot(g, 'rgba(255,236,214,.2)', x + dx + w * 0.38, y + h * 0.32, w * 0.2, h * 0.1);
        for (const [c, u, v, rad] of specks) dot(g, c, x + dx + 10 + u * (ww - 12), y + 10 + v * (hh - 12), rad);
      }
    }
  }
  for (let i = 0; i < 70; i++) dot(g, pick(r, ['rgba(70,100,60,.45)', 'rgba(16,20,34,.5)']), r() * 1024, Math.floor(r() * 12) * h + 3, 4 + r() * 14, 3 + r() * 3);
}));
const brickPic = () => (pics.brick ||= paint(1024, 1024, 23, (g, b, r) => {
  rect(g, '#b4a294', 0, 0, 1024, 1024); rect(b, '#383838', 0, 0, 1024, 1024);
  for (let row = 0; row < 24; row++) for (let i = 0; i < 9; i++) {
    const w = 1024 / 9, h = 1024 / 24, x = i * w + (row % 2) * w / 2, y = row * h, col = pick(r, ['#9a4a3a', '#86392f', '#b0603f', '#723430', '#a4503a', '#90483a']), hi = pick(r, ['#d8d8d8', '#c0c0c0', '#f0f0f0']);
    for (const dx of x + w > 1024 ? [0, -1024] : [0]) {
      rect(g, col, x + dx + 4, y + 4, w - 7, h - 7); rect(g, 'rgba(255,220,190,.18)', x + dx + 4, y + 4, w - 7, 3); rect(g, 'rgba(30,8,6,.4)', x + dx + 4, y + h - 7, w - 7, 4);
      rect(b, hi, x + dx + 4, y + 4, w - 7, h - 7);
    }
    for (let k = 0; k < 10; k++) { const px = x + r() * w, py = y + r() * h, rad = 1 + r() * 3; dot(g, 'rgba(40,14,10,.3)', px, py, rad); dot(b, '#707070', px, py, rad); }
  }
  for (let i = 0; i < 40; i++) { const x = r() * 1024, y = r() * 1024, q = g.createLinearGradient(0, y, 0, y + 200); q.addColorStop(0, 'rgba(20,14,18,.35)'); q.addColorStop(1, 'rgba(20,14,18,0)'); g.fillStyle = q; g.fillRect(x, y, 6 + r() * 30, 200); }
  for (let i = 0; i < 16; i++) dot(g, 'rgba(230,224,214,.14)', r() * 1024, r() * 1024, 20 + r() * 40, 10 + r() * 30);
}));
// 船の外板。明るい灰で描き、色は材質で掛ける
const platePic = () => (pics.plate ||= paint(1024, 1024, 37, (g, b, r) => {
  rect(g, '#d8d8d8', 0, 0, 1024, 1024); rect(b, '#808080', 0, 0, 1024, 1024);
  for (let row = 0; row < 8; row++) {
    const y = row * 128;
    for (let x = (row % 2) * 130; x < 1024; x += 256) { rect(g, pick(r, ['#e4e4e4', '#d0d0d0', '#c8c8cc', '#dcdcdc']), x, y, 256, 128); rect(g, 'rgba(30,30,40,.55)', x, y, 4, 128); rect(b, '#202020', x, y, 5, 128); for (let k = 8; k < 128; k += 18) { dot(g, '#8c8c94', x + 14, y + k, 4); dot(b, '#ffffff', x + 14, y + k, 5); } }
    rect(g, 'rgba(30,30,40,.6)', 0, y, 1024, 4); rect(g, 'rgba(255,255,255,.5)', 0, y + 4, 1024, 2); rect(b, '#181818', 0, y, 1024, 6); rect(b, '#c8c8c8', 0, y + 6, 1024, 10);
    for (let x = 8; x < 1024; x += 22) { dot(g, '#94949c', x, y + 14, 4); dot(g, 'rgba(255,255,255,.6)', x - 1, y + 12.5, 2); dot(b, '#ffffff', x, y + 14, 5); }
  }
  for (let i = 0; i < 90; i++) drip(g, r, r() * 1024, Math.floor(r() * 8) * 128 + 6, 30 + r() * 150, 2 + r() * 5, 0.35 + r() * 0.4);
  for (let i = 0; i < 300; i++) dot(g, pick(r, ['rgba(120,60,20,.35)', 'rgba(40,40,50,.2)', 'rgba(255,255,255,.25)']), r() * 1024, r() * 1024, 1 + r() * 4, 1 + r() * 3);
}));

// 荷箱の絵柄（自作の印: 魚・星・波・葉・三日月）
const emblem = (i) => (texes['e' + i] ||= canvasTex(256, (g, s) => {
  g.clearRect(0, 0, s, s); g.fillStyle = '#fff8e8'; g.strokeStyle = '#fff8e8'; g.lineWidth = 16; g.lineCap = 'round'; const c = s / 2;
  g.beginPath(); g.arc(c, c, 100, 0, TAU); g.lineWidth = 10; g.stroke();
  if (i === 0) { g.beginPath(); g.ellipse(c - 10, c, 55, 32, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(c + 30, c); g.lineTo(c + 72, c - 34); g.lineTo(c + 72, c + 34); g.fill(); }
  else if (i === 1) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - TAU / 4, d = k % 2 ? 30 : 72; g.lineTo(c + Math.cos(a) * d, c + Math.sin(a) * d); } g.fill(); }
  else if (i === 2) { g.lineWidth = 16; for (const dy of [-30, 6, 42]) { g.beginPath(); for (let x = -64; x <= 64; x += 8) g.lineTo(c + x, c + dy + Math.sin(x / 20) * 11); g.stroke(); } }
  else if (i === 3) { g.beginPath(); g.moveTo(c - 60, c + 50); g.quadraticCurveTo(c - 50, c - 60, c + 62, c - 58); g.quadraticCurveTo(c + 55, c + 55, c - 60, c + 50); g.fill(); }
  else { g.beginPath(); g.arc(c, c, 62, 0.6, TAU - 1.0); g.quadraticCurveTo(c - 20, c, c + 51, c + 35); g.fill(); }
}));
const CRATE = ['#d84a3a', '#e8a030', '#2a8a8a', '#3a62b0', '#5a9a4a', '#c05a8a', '#e8d8b0', '#7a50a0'];

// 波板の荷箱。単位の大きさで作り、長さと高さは拡大で決める
function crateGeo() {
  const pos = [], uv = [], quad = (a, b, c, d, ua, ub) => { for (const [p, t] of [[a, [ua, 0]], [b, [ub, 0]], [c, [ub, 1]], [a, [ua, 0]], [c, [ub, 1]], [d, [ua, 1]]]) { pos.push(...p); uv.push(...t); } };
  const N = 10, wave = [[-0.47, 0]];
  for (let i = 0; i < N; i++) for (const [t, o] of [[0.15, 0], [0.4, 0], [0.55, 1], [0.95, 1]]) wave.push([-0.47 + (i + t) / N * 0.94, o]);
  wave.push([0.47, 0]);
  for (let i = 0; i < wave.length - 1; i++) {
    const [x0, o0] = wave[i], [x1, o1] = wave[i + 1], u0 = x0 + 0.5, u1 = x1 + 0.5;
    for (const s of [1, -1]) { const z0 = s * (0.495 - o0 * 0.035), z1 = s * (0.495 - o1 * 0.035); quad([s * x0, -0.47, z0], [s * x1, -0.47, z1], [s * x1, 0.47, z1], [s * x0, 0.47, z0], u0, u1); }
    const y0 = 0.495 - o0 * 0.03, y1 = 0.495 - o1 * 0.03;
    quad([x0, y0, 0.47], [x1, y1, 0.47], [x1, y1, -0.47], [x0, y0, -0.47], u0, u1);
  }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); body.computeVertexNormals();
  const parts = [body];
  const add = (w, h, d, x, y, z) => parts.push(boxG(w, h, d).toNonIndexed().translate(x, y, z));
  for (const y of [-0.485, 0.485]) { for (const z of [-0.485, 0.485]) add(1, 0.055, 0.04, 0, y, z); for (const x of [-0.488, 0.488]) add(0.025, 0.055, 1, x, y, 0); }
  for (const x of [-0.485, 0.485]) for (const z of [-0.48, 0.48]) add(0.035, 1, 0.05, x, 0, z);
  for (const x of [-0.466, 0.466]) { add(0.02, 0.94, 0.94, x, 0, 0); for (const z of [-0.3, -0.12, 0.12, 0.3]) add(0.022, 0.9, 0.028, x * 1.035, 0, z); for (const z of [-0.2, 0.2]) add(0.02, 0.04, 0.16, x * 1.06, -0.12, z); }
  add(0.96, 0.02, 0.96, 0, -0.47, 0);
  return mergeGeometries(parts);
}
const cratePic = () => (pics.crate ||= paint(512, 256, 5, (g, b, r) => {
  rect(g, '#e8e8e8', 0, 0, 512, 256); rect(b, '#808080', 0, 0, 512, 256);
  for (let i = 0; i < 26; i++) drip(g, r, r() * 512, r() < 0.6 ? 6 : r() * 160, 30 + r() * 110, 1.5 + r() * 4, 0.45 + r() * 0.35);
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() < 0.5 ? 226 + r() * 30 : r() < 0.5 ? r() * 24 : r() * 256; dot(g, pick(r, ['rgba(120,58,20,.75)', 'rgba(70,30,14,.6)', 'rgba(255,250,240,.8)']), x, y, 1 + r() * 7, 1 + r() * 3); dot(b, '#404040', x, y, 2 + r() * 4, 2); }
  const q = g.createLinearGradient(0, 160, 0, 256); q.addColorStop(0, 'rgba(70,50,40,0)'); q.addColorStop(1, 'rgba(70,50,40,.5)'); g.fillStyle = q; g.fillRect(0, 160, 512, 96);
}));
const crateMat = () => (mats.crate ||= (() => { const p = cratePic(); return kiji.on(phys({ color: '#ffffff', map: p.map, bumpMap: p.bump, bumpScale: 2, roughness: 0.48, metalness: 0.25 }), 'brass', { scale: 0.4, tone: 0.55, rough: 0.8, bump: 0.45, wear: 0, dirt: '#4a2410' }); })());
let crateShape;

// 荷箱。長さは x か z の向き
function containers(g) {
  const lists = {}, marks = [[], [], [], [], []];
  return {
    add(x, y, z, color, len = 3.2, alongX = true, emb = -1, faceSign = 1) {
      (lists[color] ||= []).push([x, y, z, len, alongX]);
      if (emb >= 0) marks[emb].push([x + (alongX ? 0 : faceSign * 0.77), y + 0.7, z + (alongX ? faceSign * 0.77 : 0), alongX ? (faceSign > 0 ? 0 : Math.PI) : faceSign * Math.PI / 2]);
    },
    done(cast = true) {
      const o = new THREE.Object3D(), all = Object.entries(lists).flatMap(([color, list]) => list.map((q) => [color, ...q]));
      const m = new THREE.InstancedMesh(crateShape ||= crateGeo(), crateMat(), all.length), tint = new THREE.Color(), r = rng(all.length * 7 + 3);
      all.forEach(([color, x, y, z, len, ax], i) => { o.position.set(x, y + 0.7, z); o.rotation.set(0, (ax ? 0 : Math.PI / 2) + (r() < 0.5 ? Math.PI : 0), 0); o.scale.set(len, 1.38, 1.5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, tint.set(color).offsetHSL((r() - 0.5) * 0.02, -0.08 * r(), (r() - 0.5) * 0.08)); });
      m.castShadow = cast; m.receiveShadow = true; g.add(m);
      marks.forEach((list, k) => {
        if (!list.length) return;
        const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95), mats['mark' + k] ||= new THREE.MeshStandardMaterial({ map: emblem(k), transparent: true, opacity: 0.85, alphaTest: 0.3, roughness: 0.6 }), list.length);
        list.forEach(([x, y, z, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
        g.add(m);
      });
    },
  };
}

// 顔の分かる人。高さは約 1.7
function person(g, x, y, z, ry, o = {}) {
  const p = new THREE.Group(), s = o.size || 1; p.position.set(x, y, z); p.rotation.y = ry; p.scale.setScalar(s); g.add(p);
  const skin = K('bone', o.skin || '#eab490', { tone: 0.18, bump: 0.15, wear: 0, scale: 0.8 }), coat = K('cloth', o.coat || '#35528a', { scale: 1.4, wear: 0 }), leg = K('cloth', '#3a3430', { scale: 1.4 }), dark = P('#241810', 0.3);
  for (const q of [-0.13, 0.13]) { cy(p, 0.095, 0.11, 0.55, leg, q, 0.3, 0, 12); ball(p, 0.11, dark, q, 0.07, 0.05, 12).scale.set(1, 0.65, 1.5); }
  const body = mesh(p, new THREE.LatheGeometry([[0, 0.5], [0.33, 0.52], [0.3, 0.68], [0.235, 0.9], [0.27, 1.06], [0.23, 1.18], [0.1, 1.24], [0, 1.25]].map(([a, b]) => new THREE.Vector2(a, b)), 20), coat, 0, 0, 0);
  body.scale.z = 0.82;
  mesh(p, new THREE.TorusGeometry(0.13, 0.04, 6, 18), P('#f4ecd8', 0.8), 0, 1.22, 0.01).rotation.x = Math.PI / 2;
  for (const q of [1.02, 0.86, 0.7]) ball(p, 0.028, P('#e0b050', 0.3, { metalness: 0.9 }), 0, q, q > 0.9 ? 0.222 : q > 0.8 ? 0.2 : 0.235, 8);
  mesh(p, new THREE.TorusGeometry(0.245, 0.035, 6, 18), P('#3a2418', 0.5), 0, 0.82, 0).rotation.x = Math.PI / 2;
  ball(p, 0.3, skin, 0, 1.47, 0, 28);
  for (const q of [-0.11, 0.11]) { ball(p, 0.045, dark, q, 1.5, 0.27, 10); ball(p, 0.052, P('#f08878', 0.8), q * 1.6, 1.39, 0.245, 10).scale.z = 0.4; ball(p, 0.06, skin, q * 2.6, 1.46, 0, 10).scale.x = 0.55; }
  const mouth = mesh(p, new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI), P('#8a3028'), 0, 1.385, 0.285); mouth.rotation.z = Math.PI;
  const hm = K('cloth', o.hair || '#4a2c18', { scale: 2.2, bump: 1, wear: 0 });
  const hair = mesh(p, new THREE.SphereGeometry(0.32, 28, 14, 0, TAU, 0, Math.PI * 0.42), hm, 0, 1.5, -0.02); hair.rotation.x = -0.25;
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.14 + i * 0.09); ball(p, 0.085, hm, Math.cos(a) * 0.25, 1.46 + Math.abs(i - 4) * 0.012, Math.sin(a) * 0.23, 10).scale.y = 1.2; }
  if (o.hat === 'cook') { const w = K('cloth', '#f8f6f0', { dirt: '#8a7a68' }); cy(p, 0.22, 0.2, 0.2, w, 0, 1.82, -0.03, 24); for (let i = 0; i < 6; i++) ball(p, 0.13, w, Math.cos(i * TAU / 6) * 0.13, 1.96, Math.sin(i * TAU / 6) * 0.13 - 0.03, 12); ball(p, 0.16, w, 0, 2.0, -0.03, 16); rb(p, 0.36, 0.45, 0.05, w, 0, 0.82, 0.265, 0.02); }
  else if (o.hat) { const h = K('velvet', o.hat, { scale: 1.2 }); ball(p, 0.27, h, 0, 1.68, -0.03, 24).scale.y = 0.62; cy(p, 0.36, 0.37, 0.035, h, 0, 1.685, 0.02, 32); mesh(p, new THREE.TorusGeometry(0.262, 0.028, 6, 18), P('#2a2028', 0.6), 0, 1.72, -0.025).rotation.x = Math.PI / 2; }
  const arms = [-1, 1].map((q) => {
    const a = live(new THREE.Group()); a.position.set(q * 0.27, 1.12, 0); p.add(a); ball(a, 0.095, coat, 0, 0, 0, 12).castShadow = false; cy(a, 0.075, 0.09, 0.46, coat, 0, -0.21, 0, 14, false); cy(a, 0.1, 0.1, 0.07, coat, 0, -0.43, 0, 14, false);
    ball(a, 0.072, skin, 0, -0.5, 0, 12).castShadow = false; for (let i = -1; i <= 1; i++) beam(a, V3(i * 0.035, -0.52, 0.01), V3(i * 0.045, -0.62, 0.03), 0.018, skin); beam(a, V3(-q * 0.05, -0.49, 0.03), V3(-q * 0.1, -0.55, 0.07), 0.022, skin);
    a.rotation.z = q * 0.25; return bake(a);
  });
  return { p, arms };
}

// ---- 空と海 ----
const sky = { top: { value: lin('#101a44') }, low: { value: lin('#3a3a6a') }, sunC: { value: lin('#ff9a60') }, sunDir: { value: V3(-0.3, 0.06, 0.95).normalize() }, sunK: { value: 0 }, star: { value: 1 } };
const sea = { uT: { value: 0 }, deep: { value: lin('#0a1830') }, tone: sky.low, top: sky.top, uBeam: { value: 0 }, uBeamD: { value: new THREE.Vector2(1, 0) }, sunC: sky.sunC, sunDir: sky.sunDir, sunK: sky.sunK, uBow: { value: 0 }, uSwell: { value: 0 }, uLamp: { value: V3(0, -99, 0) }, uLampK: { value: 1 } };
// 水に接する物の範囲（中心 x,z と半分の幅）。根元を暗くして白波を寄せる
const SHORE = [[-8, 2, 10, 4.3], [-26, -0.7, 3.1, 8.2], [-8, -6, 10, 1.6], 
  [27, 3, 18, 11], [36, -32, 16, 11], [-42, 22, 9, 13], [-26, -27.5, 3, 2.6]];
// 島の岩: 中心 x,z と半径、高さ
const ROCKS = [[-41, -29.5, 3, 2.3, 3], [-35, -28.5, 2.2, 1.0, 5], [-31, -28.6, 1.9, 0.6, 7], [-45, -36, 5, 3.4, 11], [-37, -36, 3.6, 2, 13], [-52, -30, 3, 1.4, 17]];
function skyDome(g) {
  const m = new THREE.ShaderMaterial({
    uniforms: sky, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,low,sunC,sunDir;uniform float sunK,star;varying vec3 vD;
void main(){vec3 d=normalize(vD);float h=clamp(d.y*2.6,0.,1.);vec3 c=mix(low,top,pow(h,.7));
float a=max(dot(d,sunDir),0.);c+=sunC*(pow(a,900.)*4.+pow(a,40.)*.5+pow(a,5.)*.18)*sunK;
float cl=sin(d.x*9.+d.z*5.)*sin(d.z*7.-d.x*3.)+.5*sin(d.x*23.+d.y*60.);c=mix(c,low*1.35+sunC*.12*sunK,smoothstep(.55,1.2,cl)*smoothstep(.01,.08,d.y)*smoothstep(.5,.15,d.y)*.8);
vec3 q=floor(d*130.);float n=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);c+=vec3(step(.9975,n))*star*smoothstep(.03,.2,d.y);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const o = fx(new THREE.Mesh(new THREE.SphereGeometry(150, 40, 20), m)); o.renderOrder = -10; o.frustumCulled = false; g.add(o); return o;
}
function water(g) {
  wetU.uT = sea.uT; wetU.uTop = sea.top; wetU.uLow = sea.tone;
  const m = new THREE.ShaderMaterial({
    uniforms: sea, fog: false,
    vertexShader: 'uniform float uT,uSwell;varying vec3 vW;varying vec2 vS,vL;void main(){vL=vec2(position.x-10.,-position.y);vec4 w=modelMatrix*vec4(position,1.);float a=w.x*.42+w.z*.16+uT*1.3,b=w.z*.55-w.x*.2+uT*1.8;w.y+=uSwell*(sin(a)+.6*sin(b)-.7);vS=uSwell*vec2(.42*cos(a)-.12*cos(b),.16*cos(a)+.33*cos(b));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,sunK,uBow,uSwell,uBeam,uLampK;uniform vec3 deep,tone,top,sunC,sunDir,uLamp;uniform vec2 uBeamD;varying vec3 vW;varying vec2 vS,vL;
float bx(vec2 p,vec4 q){vec2 d=abs(p-q.xy)-q.zw;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float hgt(vec2 p){float a=1.-abs(ns(p*.75+vec2(uT*.45,uT*.2))*2.-1.);float b=1.-abs(ns(p*1.9-vec2(uT*.4,-uT*.65))*2.-1.);return a*a*.22+b*b*.09+ns(p*5.3+vec2(uT*1.1,-uT*.8))*.035;}
vec2 wave(vec2 p,vec2 d,float f,float s){return d*f*cos(dot(p,d)*f+uT*s);}
void main(){vec3 v=normalize(cameraPosition-vW);vec2 p=vW.xz;
float far=clamp(length(cameraPosition-vW)/110.,0.,1.);
float h0=hgt(p);
vec2 gr=(vec2(hgt(p+vec2(.08,0.)),hgt(p+vec2(0.,.08)))-h0)/.08+wave(p,vec2(.9,.4),1.1,1.3)*.05+wave(p,vec2(.8,.6),.33,.8)*.22;
gr*=1.-far*.8;
vec3 n=normalize(vec3(-gr.x-vS.x,1.,-gr.y-vS.y));vec3 rf=reflect(-v,n);rf.y=abs(rf.y);float fr=pow(1.-max(dot(n,v),0.),4.);
vec3 refl=mix(tone*1.15,top,smoothstep(.02,.6,rf.y));
vec3 c=mix(deep*(.75+.8*h0),refl,clamp(.09+.9*fr+smoothstep(.55,.1,rf.y)*.22,0.,1.));
float a=max(dot(rf,sunDir),0.);c+=sunC*(pow(a,500.)*6.+pow(a,50.)*.7+pow(a,8.)*.12)*sunK;
c+=sunC*step(.8,ns(p*7.+uT*1.5))*step(.55,ns(p*11.-uT*2.))*pow(a,7.)*.9*sunK*(1.-far);
c*=1.+clamp(vS.x+vS.y,-.4,.5)*.6;
float sd=99.;${SHORE.map((q) => `sd=min(sd,bx(p,vec4(${q.map((n) => n.toFixed(2)).join(',')})));`).join('')}
if(uBow>.5)sd=min(sd,min(length((p-vec2(-26.,-9.5))*vec2(.75,1.))-3.6,bx(p,vec4(-26.,-5.,8.5,1.5))));
c*=.55+.45*smoothstep(0.,3.,sd);
vec3 white=tone*.6+top*.35+vec3(.07,.09,.12);
float lace=smoothstep(.42,.62,ns(p*4.6+vec2(uT*.5,-uT*.3))*.65+ns(p*11.-uT*.6)*.35);
float sdw=sd*1.35+(ns(p*.7)-.5)*.9+(ns(p*2.1)-.5)*.6;sdw=max(sdw,sd*.3);
float edge=smoothstep(.45,0.,sdw+(ns(p*1.7+uT*.5)-.5)*1.1);
edge*=smoothstep(-.6,0.,sd+(ns(p*1.1)-.5)*.9);
float ring=smoothstep(.2,0.,abs(fract(sdw*.8-uT*.28+ns(p*.8)*.5)-.5)-.02)*smoothstep(2.8,.6,sdw)*smoothstep(-.6,.1,sd)*smoothstep(.35,.7,ns(p*.9-uT*.2));
float cap=smoothstep(.82,.95,ns(p*.9+vec2(uT*.12,0.)))*smoothstep(.72,.98,h0*3.)*(.04+uSwell*.3);
c=mix(c,white,clamp((edge*(.1+.7*lace)*(1.-.45*uSwell)+ring*lace*.55+cap*lace)*(1.-far),0.,.92)*(.45+.55*clamp(sunK,0.,1.)));
// p は玉からの位置。vL は面の中の位置で、桟橋と島はこちらで描く
vec2 l=vL;float isle=1.-smoothstep(0.,5.,bx(l,vec4(-32.,-31.,22.,11.)));
if(isle>0.){
float h0=hgt(l);vec2 gr=(vec2(hgt(l+vec2(.08,0.)),hgt(l+vec2(0.,.08)))-h0)/.08*(1.-far*.8)+wave(l,vec2(.8,.6),.33,.8)*.22;
vec3 n=normalize(vec3(-gr.x,1.,-gr.y));vec3 rf=reflect(-v,n);rf.y=abs(rf.y);float fr=pow(1.-max(dot(n,v),0.),4.),a=max(dot(rf,sunDir),0.);
float sd=99.;${SHORE.map((q) => `sd=min(sd,bx(l,vec4(${q.map((n) => n.toFixed(2)).join(',')})));`).join('')}
${ROCKS.map(([x, z, q]) => `sd=min(sd,length(l-vec2(${x.toFixed(2)},${z.toFixed(2)}))-${(q * 1.14).toFixed(2)});`).join('')}
float sdw=sd*1.35+(ns(l*.7)-.5)*.9+(ns(l*2.1)-.5)*.6;sdw=max(sdw,sd*.3);
float lum=dot(tone,vec3(.3,.5,.2));vec3 soft=mix(top,mix(vec3(lum),tone,.3),.3);
vec3 m=mix(deep*(.9+.6*h0),soft,clamp(.08+.25*fr+.14*smoothstep(.04,.24,h0),0.,.4));
float gl=smoothstep(.6,.85,ns(l*vec2(6.,10.)+uT*vec2(1.1,-.7)))*smoothstep(.5,.82,ns(l*vec2(14.,12.)-uT*1.3));
m+=(tone*.8+sunC*.3+vec3(.1,.14,.22))*gl*(.1+.55*pow(a,6.))*smoothstep(.15,.75,h0*3.)*(1.-far);
m*=.65+.35*smoothstep(0.,3.,sd);
vec2 q=l*2.7+vec2(ns(l*2.+uT*.25),ns(l*2.3-uT*.2))*1.5,qi=floor(q),qf=fract(q);float f1=9.,f2=9.;
for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),h=vec2(hs(qi+o),hs(qi+o+37.));float d=length(o+.5+.45*sin(6.28*h+uT*.6)-qf);if(d<f1){f2=f1;f1=d;}else f2=min(f2,d);}
float wall=1.-smoothstep(.01,.17,f2-f1),reach=smoothstep(2.6,.1,sdw)*smoothstep(-.3,.1,sd);
float thin=smoothstep(.3,.8,ns(l*1.3-uT*.25)+reach*.5-.2);
float lip=smoothstep(.4,0.,sd+(ns(l*5.+uT*.4)-.5)*.5)*smoothstep(-.2,.05,sd)*(.25+.5*ns(l*13.));
m=mix(m,white*1.05,clamp(wall*reach*thin*.75+lip*.6,0.,.8));
c=mix(c,m,isle);}
if(uBeam>.001){vec2 d=l-vec2(-41.5,-31.);float al=dot(d,uBeamD),pe=length(d-uBeamD*al);
float spot=smoothstep(1.,0.,pe/(2.6+al*.17))*smoothstep(3.,8.,al)*(1.-smoothstep(28.,58.,al));
float band=pow(.5+.5*sin(al*1.5-uT*1.1+ns(l*.9)*5.),4.)*(.4+1.2*ns(l*4.+uT));
float halo=exp(-length(d)/8.);float sp=pow(ns(l*3.+uT*.9),4.)+pow(ns(l*7.-uT*1.4),5.)*2.;
c+=vec3(1.,.8,.45)*uBeam*(spot*(.14+band*.42+sp*1.5)+halo*(.08+sp*.55));}
${[[-28, 3.4, -28], [-34, 4.2, -28], [32.5, 4.6, 27.6], [16, 4.6, 28.4], [13.6, 4.6, 33]].map((q, i) => `{vec3 q=vec3(${q.map((n) => n.toFixed(1)).join(',')})-(isle>.5?vec3(l.x,vW.y,l.y):vW);vec3 d=normalize(q)-rf;c+=vec3(1.,.52,.16)*exp(-dot(d.xz,d.xz)*150.-d.y*d.y*7.-length(q)*.055)*(1.-.75*clamp(sunK,0.,1.))*(1.5+.12*sin(uT*1.4+${i}.))*(1.-far);}`).join('')}
{float sp=mix(.08+pow(ns(p*3.2+vec2(uT*.7,-uT*.5)),4.)*1.5,.025+pow(ns(p*vec2(5.,11.)+vec2(uT*.7,-uT*.5)),7.)*2.2,isle);
c+=mix(vec3(1.,.55,.18),vec3(1.,.74,.42),isle)*sp*(1.-far)*(exp(-length(vW.xz-uLamp.xz)*.5)*uLampK*1.3+exp(-length(l-vec2(-28.,-28.))*.6)+exp(-length(l-vec2(-34.,-28.))*.6));}
c=mix(c,tone,smoothstep(.45,1.,far));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 60, 60), m); o.rotation.x = -Math.PI / 2; o.position.set(-10, 0, 0); o.userData.fx = true; g.add(o);
}

// ---- 灯りの道具 ----
const spotTex = (key, w, h, draw) => (texes[key] ||= (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })());
const radial = () => spotTex('radial', 128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const t = i / 10; q.addColorStop(t, `rgba(255,255,255,${Math.max(0, (Math.exp(-t * t * 4.5) - Math.exp(-4.5)) / 0.99)})`); } c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
const softM = (color, opacity, map = radial(), blend = THREE.AdditiveBlending) => (mats['soft' + color + opacity + map.uuid + blend] ||= new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: blend, side: THREE.DoubleSide }));
// 床に落ちる灯り
const pool = (g, x, y, z, a, b, color = '#ffb466', op = 0.4) => { const m = fx(mesh(g, new THREE.PlaneGeometry(a * 2, b * 2), softM(color, op), x, y, z, false)); m.rotation.x = -Math.PI / 2; return m; };
// 物の足もとの影
const shadow = (g, x, y, z, a, b = a) => { const m = pool(g, x, y, z, a * 1.5, b * 1.5); m.material = softM('#05060c', 0.62, radial(), THREE.NormalBlending); return m; };
// ぬれた床に伸びる映り込み。光源の足もとからカメラの側へ
function streak(g, x, y, z, w, len, color, op, ang = Math.PI / 4) {
  const map = spotTex('streak', 64, 256, (c) => {
    const r = rng(9);
    for (let yy = 0; yy < 256; yy += 3) { const t = yy / 256, a = Math.pow(1 - t, 1.4) * (0.35 + r() * 0.65), ww = 8 + r() * 18, off = (r() - 0.5) * 8; const q = c.createLinearGradient(32 - ww + off, 0, 32 + ww + off, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(32 - ww + off, yy, ww * 2, 2 + r() * 2); }
  });
  const geo = new THREE.PlaneGeometry(w, len); geo.translate(0, -len / 2, 0); geo.rotateX(-Math.PI / 2); geo.rotateY(ang);
  fx(mesh(g, geo, softM(color, op, map), x, y, z, false));
}
// 玉の近くの灯りへ 2 つの点光源を移す
const SPOTS = [[32.5, 4.6, 27.6], [23.8, 4.6, 27.8], [16, 4.6, 28.4], [8.4, 4.6, 22.6], [13.6, 4.6, 33], [-3, 11, 3.5], [-14, 11, -2], [-25.6, 10.4, 3], [-28, 3.4, -28], [-34, 4.2, -28], [6.8, 18.4, 13.4], [2.4, 18.4, 13]];
function roam(g, anim) {
  const lights = [0, 1].map(() => { const l = new THREE.PointLight('#ffb060', 0, 12, 1.5); g.add(l); return l; });
  anim.push((t, w) => {
    const b = w.ball, near = SPOTS.map((q) => [Math.hypot(q[0] - b.x, q[1] - 2.5 - b.y, q[2] - b.z), q]).sort((a, c) => a[0] - c[0]);
    const night = clamp((3.1 - now.si) / 1.8, 0.2, 1);
    lights.forEach((l, i) => { const [d, q] = near[i]; l.position.set(...q); l.intensity = 26 * night * clamp((near[2][0] - d) / 3) * (1 - smooth(9, 18, d)) * (0.97 + 0.03 * Math.sin(t * 9 + i)); });
  });
}

// ---- 1 倉庫通り ----
// 面の向きから、世界の寸法に合わせた uv を貼る
function wuv(m, s) {
  const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, o = m.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + o.x, y = p.getY(i) + o.y, z = p.getZ(i) + o.z, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    if (ax > 0.7) uv.setXY(i, z * s, y * s); else if (ay > 0.7) uv.setXY(i, x * s, z * s); else uv.setXY(i, x * s, y * s);
  }
  return m;
}
const quayMat = () => (mats.quay ||= (() => { const p = cobblePic(); return phys({ color: '#646c84', map: p.map, bumpMap: p.bump, bumpScale: 3.5, roughness: 0.34, metalness: 0.25 }); })());
const brickMat = () => (mats.brick ||= (() => { const p = brickPic(); return phys({ color: '#d8c8c0', map: p.map, bumpMap: p.bump, bumpScale: 4, roughness: 0.82 }); })());
// 窓の中の絵。灯りの位置、カーテン、人影を変える
const paneM = (i) => (mats['pane' + i] ||= new THREE.MeshBasicMaterial({ map: spotTex('pane' + i, 128, 160, (c) => {
  const r = rng(i * 17 + 3), q = c.createRadialGradient(40 + i * 16, 50, 4, 64, 80, 120); q.addColorStop(0, '#fff2c8'); q.addColorStop(0.35, ['#f8b454', '#f09848', '#e8c070', '#d87838'][i % 4]); q.addColorStop(1, '#4a2014');
  c.fillStyle = q; c.fillRect(0, 0, 128, 160);
  c.fillStyle = 'rgba(70,30,20,.75)'; c.fillRect(0, 112, 128, 8); for (let x = 8; x < 120; x += 10 + r() * 14) c.fillRect(x, 112 - 10 - r() * 22, 6 + r() * 8, 40);
  if (i === 1 || i === 3) { c.fillStyle = 'rgba(40,14,12,.85)'; const x = i === 1 ? 82 : 44; c.beginPath(); c.arc(x, 76, 15, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, 130, 27, 42, 0, 0, TAU); c.fill(); }
  const cur = ['#8a2c30', '#2c5860', '#c89048', '#5a3a5c'][i % 4];
  for (const s of [0, 1]) { if (i === 2 && s) continue; c.fillStyle = cur; c.beginPath(); const e = s ? 128 : 0, d = s ? -1 : 1; c.moveTo(e, 0); c.lineTo(e + d * 52, 0); c.quadraticCurveTo(e + d * 34, 70, e + d * 12, 100); c.quadraticCurveTo(e + d * 26, 130, e + d * 30, 160); c.lineTo(e, 160); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 4; for (let k = 8; k < 40; k += 11) { c.beginPath(); c.moveTo(e + d * k, 0); c.quadraticCurveTo(e + d * k * 0.6, 70, e + d * k * 0.45, 160); c.stroke(); } }
}), color: lin('#ffffff').multiplyScalar([1.45, 1.15, 0.95, 0.75][i % 4]) }));
const glassM = () => (mats.darkglass ||= phys({ color: '#2a3c60', roughness: 0.06, metalness: 0.85 }));
// 正面向きの窓。枠、桟、まぐさ石、窓台
function windowAt(g, x, y, z, w, h, pane, frame = K('wood', '#d8ccb4', { wear: 1 }), stone = K('stone', '#b8a894')) {
  const inner = mesh(g, new THREE.PlaneGeometry(w, h), pane < 0 ? glassM() : paneM(pane), x, y, z + 0.015, false); inner.castShadow = false;
  for (const s of [-1, 1]) { rb(g, 0.07, h + 0.1, 0.14, frame, x + s * (w / 2 + 0.02), y, z + 0.06, 0.02, false); }
  for (const s of [-1, 1]) rb(g, w + 0.1, 0.07, 0.13, frame, x, y + s * (h / 2 + 0.02), z + 0.06, 0.02, false);
  bx(g, 0.035, h, 0.045, frame, x, y, z + 0.04, false); bx(g, w, 0.035, 0.045, frame, x, y + h * 0.14, z + 0.04, false);
  for (let i = -2; i <= 2; i++) rb(g, (w + 0.34) / 5 - 0.012, 0.15 + (i === 0 ? 0.07 : 0), 0.2, stone, x + i * (w + 0.34) / 5, y + h / 2 + 0.14 + (i === 0 ? 0.03 : -Math.abs(i) * 0.012), z + 0.08, 0.025, false);
  rb(g, w + 0.34, 0.11, 0.3, stone, x, y - h / 2 - 0.1, z + 0.13, 0.03, true);
}
function lampPost(g, x, z, y = 2) {
  const iron = K('brass', '#35404c', { roughness: 0.42, metalness: 0.75, wear: 1.4 });
  cy(g, 0.2, 0.24, 0.14, iron, x, y + 0.07, z, 24); cy(g, 0.11, 0.17, 0.32, iron, x, y + 0.3, z, 24); cy(g, 0.055, 0.085, 2.15, iron, x, y + 1.5, z, 16);
  for (const q of [0.48, 1.2, 2.5]) mesh(g, new THREE.TorusGeometry(0.09, 0.028, 6, 18), iron, x, y + q, z).rotation.x = Math.PI / 2;
  beam(g, V3(x - 0.3, y + 2.3, z), V3(x + 0.3, y + 2.3, z), 0.022, iron, 8);
  cy(g, 0.19, 0.11, 0.07, iron, x, y + 2.57, z, 6); fx(cy(g, 0.17, 0.12, 0.34, glowM('#ffc670', 2.1), x, y + 2.77, z, 6));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); beam(g, V3(x + c * 0.125, y + 2.6, z + s * 0.125), V3(x + c * 0.178, y + 2.94, z + s * 0.178), 0.012, iron, 4); }
  cy(g, 0.03, 0.27, 0.2, iron, x, y + 3.04, z, 24); ball(g, 0.055, iron, x, y + 3.18, z, 12);
  halo(g, x, y + 2.78, z, 1.9, '#ffac50', 0.55);
  shadow(g, x, y + 0.008, z, 0.3);
}
// 灯りのまわりのにじみ
function halo(g, x, y, z, size, color, op) {
  const s = new THREE.Sprite(mats['halo' + color + op] ||= new THREE.SpriteMaterial({ map: radial(), color, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.userData.fx = true; g.add(s); return s;
}
// 木の荷箱。面の板、角の桟、筋交い
function woodCrate(g, x, y, z, s, turn = 0) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = turn; g.add(q);
  const face = K('wood', '#b98450', { scale: 0.5 }), edge = K('wood', '#8a5a32'), iron = K('brass', '#4a4448', { metalness: 0.8, roughness: 0.45 });
  for (let i = 0; i < 4; i++) rb(q, s * 0.93, s * 0.232, s * 0.93, face, 0, -s * 0.36 + i * s * 0.24, 0, 0.012);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { rb(q, s * 0.13, s, s * 0.13, edge, a * s * 0.45, 0, b * s * 0.45, 0.02); for (const c of [-1, 1]) bx(q, s * 0.15, s * 0.1, s * 0.15, iron, a * s * 0.45, c * s * 0.46, b * s * 0.45); }
  for (const c of [-1, 1]) { for (const b of [-1, 1]) rb(q, s, s * 0.11, s * 0.1, edge, 0, c * s * 0.45, b * s * 0.46, 0.015); rb(q, s * 0.1, s * 0.11, s, edge, c * s * 0.46, s * 0.45, 0, 0.015); }
  for (const b of [-1, 1]) rb(q, s * 1.12, s * 0.09, s * 0.05, edge, 0, 0, b * s * 0.475, 0.012).rotation.z = 0.72;
}
function barrel(g, x, y, z, color) {
  const pts = [[0, -0.4], [0.22, -0.4], [0.235, -0.37], [0.29, -0.18], [0.31, 0], [0.29, 0.18], [0.235, 0.37], [0.22, 0.4], [0.19, 0.37], [0, 0.37]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(g, new THREE.LatheGeometry(pts, 32), K('wood', color, { scale: 0.7 }), x, y, z);
  const iron = K('brass', '#43403e', { metalness: 0.8, roughness: 0.5 });
  for (const [h, rad] of [[-0.3, 0.258], [-0.14, 0.298], [0.14, 0.298], [0.3, 0.258]]) mesh(g, new THREE.TorusGeometry(rad, 0.017, 6, 32), iron, x, y + h, z).rotation.x = Math.PI / 2;
  shadow(g, x, y - 0.39, z, 0.34);
}

function dock(g, anim, r) {
  const stone = quayMat(), cap = K('stone', '#7c8098', { scale: 0.5 });
  for (const [w, d, x, z] of [[12.2, 8.6, 28, 28.6], [8.2, 6.6, 18, 29.6], [6.2, 11.4, 11, 27.3], [30, 8, 27, 21.2]]) wuv(bx(g, w, 3.2, d, stone, x, 0.34, z), 0.2);
  // 岸壁の縁石と係船柱
  for (let x = 14.6; x < 33.6; x += 1.6) rb(g, 1.56, 0.24, 0.34, cap, x, 1.84, 33.0, 0.06);
  for (const x of [15.5, 19.5, 26.5, 31]) { const iron = K('brass', '#2e3644', { metalness: 0.75, roughness: 0.4, wear: 1.6 }); cy(g, 0.17, 0.22, 0.4, iron, x, 2.2, 32.72, 24); ball(g, 0.21, iron, x, 2.42, 32.72, 20).scale.y = 0.6; mesh(g, new THREE.TorusGeometry(0.2, 0.05, 6, 18), K('cloth', '#c0a070', { scale: 2 }), x, 2.13, 32.72).rotation.x = Math.PI / 2; shadow(g, x, 2.01, 32.72, 0.3); }
  const rail = K('brass', '#c0c8d8', { roughness: 0.28, metalness: 0.95 });
  for (const z of [29.5, 31.6]) for (const dz of [0, 0.5]) rb(g, 24, 0.05, 0.075, rail, 22, 2.015, z + dz - 0.25, 0.02, false);
  for (let x = 10.5; x < 34; x += 0.7) for (const z of [29.5, 31.6]) bx(g, 0.16, 0.018, 0.86, K('wood', '#3c2c24'), x + r() * 0.05, 2.006, z, false);
  // ぬれた面のつやの隣に、光を吸う乾いた巻き縄
  const hemp = K('cloth', '#d8b478', { scale: 2.5 });
  for (const [x, z] of [[28.9, 32.3], [21.6, 32.35], [17.6, 31.95]]) { for (const [rad, y] of [[0.42, 0.07], [0.34, 0.17], [0.25, 0.26]]) mesh(g, new THREE.TorusGeometry(rad, 0.072, 6, 22), hemp, x, 2 + y, z).rotation.x = Math.PI / 2; beam(g, V3(x + 0.4, 2.07, z), V3(x + 1.0, 2.05, z - 0.3), 0.07, hemp, 6); shadow(g, x, 2.01, z, 0.6); }
  ripple(stone, 1.7);
  // 水たまり
  const pud = puddle();
  for (const [x, z, a, b] of PUD) {
    const sh = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const t = i / 24 * TAU, k = 1 + 0.25 * Math.sin(t * 3 + x) + 0.15 * Math.sin(t * 5 + z); sh[i ? 'lineTo' : 'moveTo'](Math.cos(t) * a * k, Math.sin(t) * b * k); }
    mesh(g, new THREE.ShapeGeometry(sh), pud, x, 2.014, z, false).rotation.x = -Math.PI / 2;
  }
  // 倉庫。れんがの柱形、窓、屋根の形を変えて並べる
  const trim = K('stone', '#b0a290'), roofM = [K('glaze', '#44546e', { roughness: 0.4 }), K('glaze', '#6a4648', { roughness: 0.45 }), K('glaze', '#3e5c60', { roughness: 0.4 })], iron = K('brass', '#2c343e', { metalness: 0.75, roughness: 0.45 }), doorM = K('wood', '#2e5e5a', { wear: 1.5 });
  [[14.5, 4.6, 5], [20.3, 6.2, 5.6], [27, 5, 6.4], [34, 7.2, 5.6]].forEach(([x, h, w], i) => {
    const z = 24.2 - (i % 2) * 0.8, f = z + 2; wuv(bx(g, w, h, 4, brickMat(), x, 2 + h / 2, z), 0.25);
    for (const s of [-1, 1]) wuv(bx(g, 0.34, h, 0.16, brickMat(), x + s * (w / 2 - 0.17), 2 + h / 2, f + 0.08), 0.25);
    rb(g, w + 0.14, 0.5, 0.24, trim, x, 2.25, f + 0.1, 0.05);
    for (const [y, t, d] of [[4.05, 0.13, 0.22], [2 + h - 0.22, 0.14, 0.24], [2 + h - 0.04, 0.12, 0.38]]) rb(g, w + 0.1, t, d, trim, x, y, f + d / 2 - 0.02, 0.035);
    for (let k = -w / 2 + 0.3; k < w / 2 - 0.2; k += 0.34) bx(g, 0.16, 0.14, 0.2, trim, x + k, 2 + h - 0.16, f + 0.1);
    // 屋根
    const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.15, 0); shape.lineTo(0, 1.55); shape.lineTo(w / 2 + 0.15, 0); shape.closePath();
    const gable = i % 2;
    if (gable) {
      const eg = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }); mesh(g, eg, brickMat(), x, 2 + h, f - 0.3);
      for (const s of [-1, 1]) { const len = Math.hypot(w / 2 + 0.15, 1.55), a = Math.atan2(1.55, w / 2 + 0.15); rb(g, len + 0.1, 0.12, 4.5, roofM[i % 3], x + s * (w / 4 + 0.07), 2 + h + 0.83, z + 0.05, 0.03).rotation.z = -s * a; rb(g, len + 0.2, 0.16, 0.16, trim, x + s * (w / 4 + 0.09), 2 + h + 0.86, f + 0.3, 0.035).rotation.z = -s * a; }
      mesh(g, new THREE.TorusGeometry(0.34, 0.07, 6, 18), trim, x, 2 + h + 0.62, f + 0.04); mesh(g, new THREE.CircleGeometry(0.32, 32), paneM(2), x, 2 + h + 0.62, f + 0.015, false);
      for (const t of [0, Math.PI / 2]) bx(g, 0.66, 0.035, 0.05, trim, x, 2 + h + 0.62, f + 0.04).rotation.z = t;
      cy(g, 0.11, 0.11, 4.6, roofM[i % 3], x, 2 + h + 1.63, z + 0.05, 16).rotation.x = Math.PI / 2;
    } else {
      const slope = Math.hypot(2.3, 1.4), a = Math.atan2(1.4, 2.3);
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const t = (k + 0.5) / 7; rb(g, w + 0.45 - (k % 2) * 0.06, 0.09, slope / 7 + 0.07, roofM[i % 3], x, 2 + h + 0.04 + t * 1.4, z + s * 2.3 * (1 - t), 0.035).rotation.x = s * (a - 0.07); }
      const end = new THREE.Shape(); end.moveTo(-2.1, 0); end.lineTo(0, 1.35); end.lineTo(2.1, 0); end.closePath();
      for (const s of [-1, 1]) mesh(g, new THREE.ExtrudeGeometry(end, { depth: 0.2, bevelEnabled: false }), brickMat(), x + s * (w / 2 - 0.1) - 0.1, 2 + h, z).rotation.y = Math.PI / 2;
      cy(g, 0.13, 0.13, w + 0.5, roofM[i % 3], x, 2 + h + 1.46, z, 16).rotation.z = Math.PI / 2;
    }
    wuv(bx(g, 0.62, 1.5, 0.62, brickMat(), x + w * 0.27, 2 + h + 1.2, z - 0.6), 0.25); rb(g, 0.78, 0.16, 0.78, trim, x + w * 0.27, 2 + h + 2.0, z - 0.6, 0.04); for (const s of [-0.16, 0.16]) cy(g, 0.09, 0.12, 0.34, K('glaze', '#a05c40'), x + w * 0.27 + s, 2 + h + 2.25, z - 0.6, 20);
    // 戸口
    const dx = x - (i % 2) * 0.6;
    for (let k = -3; k <= 3; k++) rb(g, 0.215, 1.72 + Math.sqrt(Math.max(0, 0.64 - (k * 0.22) ** 2)), 0.08, doorM, dx + k * 0.222, 2.0 + (1.72 + Math.sqrt(Math.max(0, 0.64 - (k * 0.22) ** 2))) / 2, f + 0.04, 0.02, false);
    for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI; rb(g, 0.23, 0.34, 0.26, trim, dx + Math.cos(a) * 0.95, 3.72 + Math.sin(a) * 0.95, f + 0.12, 0.04).rotation.z = a - Math.PI / 2; }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) rb(g, k % 2 ? 0.26 : 0.36, 0.42, 0.24, trim, dx + s * 0.93, 2.23 + k * 0.43, f + 0.12, 0.04);
    for (const q of [2.55, 3.45]) { bx(g, 0.9, 0.07, 0.04, iron, dx - 0.34, q, f + 0.1, false); for (let k = 0; k < 4; k++) ball(g, 0.028, iron, dx - 0.72 + k * 0.25, q, f + 0.13, 8); }
    mesh(g, new THREE.TorusGeometry(0.09, 0.022, 6, 18), K('brass', '#d8a850'), dx + 0.42, 2.95, f + 0.13);
    rb(g, 2.1, 0.14, 0.55, trim, dx, 2.07, f + 0.3, 0.05); pool(g, dx, 2.15, f + 1.1, 1.5, 1.1, '#ffb060', 0.3); streak(g, dx + 0.2, 2.03, f + 0.8, 0.7, 3.2, '#ff9c48', 0.16);
    // 雨どい
    const px = x + w / 2 - 0.42; cy(g, 0.07, 0.07, h, iron, px, 2 + h / 2, f + 0.22, 16); for (let y = 2.4; y < h + 1.5; y += 1.1) cy(g, 0.095, 0.095, 0.08, iron, px, y, f + 0.22, 16); cy(g, 0.14, 0.08, 0.24, iron, px, 2 + h - 0.1, f + 0.24, 16);
    // 窓
    let k = i;
    for (let fy = 4.85; fy < 1.5 + h; fy += 1.45) for (let fxp = -w / 2 + 1.05; fxp < w / 2 - 0.75; fxp += 1.32) {
      const lit = r() < 0.6, wx = x + fxp;
      windowAt(g, wx, fy, f, 0.6, 0.82, lit ? k++ % 4 : -1);
      if (lit) { halo(g, wx, fy, f + 0.3, 1.5, '#ff9840', 0.13); if (fy < 5) streak(g, wx, 2.022, f + 0.7, 0.5, 4.2, '#ffa050', 0.22); } else for (const s of [-1, 1]) rb(g, 0.24, 0.86, 0.06, doorM, wx + s * 0.5, fy, f + 0.07, 0.02, false);
    }
  });
  // 巻き上げの梁と滑車(倉庫の荷揚げ口)
  { const x = 27, f = 26.2; rb(g, 0.18, 0.18, 1.1, K('wood', '#6a4428'), x + 1.7, 6.75, f + 0.5, 0.03); mesh(g, new THREE.TorusGeometry(0.12, 0.04, 6, 18), iron, x + 1.7, 6.55, f + 0.95).rotation.y = Math.PI / 2; beam(g, V3(x + 1.7, 6.5, f + 0.95), V3(x + 1.7, 5.0, f + 0.95), 0.018, K('cloth', '#c0a878'), 6); woodCrate(g, x + 1.7, 4.65, f + 0.95, 0.55, 0.5); }
  // 街灯と、ぬれた石に伸びる映り込み
  for (const [x, z] of [[32.5, 27.6], [23.8, 27.8], [16, 28.4], [8.4, 22.6], [13.6, 33]]) {
    lampPost(g, x, z);
    pool(g, x, 2.026, z, 2.7, 2.7, '#ffa858', 0.3); pool(g, x, 2.028, z, 1.0, 1.0, '#ffd090', 0.32);
    streak(g, x, 2.032, z, 0.55, 4.5, '#ffb460', 0.5);
  }
  // 積み荷
  for (const [x, y, z, s] of [[31, 2.45, 27.4, 0.9], [31.9, 2.4, 27.3, 0.8], [31.3, 3.22, 27.4, 0.65], [26, 2.4, 27.3, 0.8], [15.2, 2.35, 28.4, 0.7], [7, 2.45, 31.4, 0.9], [7.1, 3.2, 31.4, 0.6]]) { woodCrate(g, x, y, z, s, r() * 0.4 - 0.2); if (y - s / 2 < 2.1) shadow(g, x, 2.012, z, s * 0.6); }
  for (let i = 0; i < 7; i++) { const x = 28.6 + (i % 4) * 0.62, z = 27.1 + (i > 3 ? 0.55 : 0); barrel(g, x, 2.4, z, pick(r, ['#8a5a34', '#2a6a70', '#a03c30'])); }
  const sack = K('cloth', '#b89c6c', { scale: 1.6, rough: 1 });
  for (const [x, y, z, a] of [[17.6, 2.22, 27.6, 0.2], [18.3, 2.22, 27.5, -0.4], [17.95, 2.6, 27.55, 0.9], [21.5, 2.22, 27.2, 0.6]]) { const s = ball(g, 0.34, sack, x, y, z, 24); s.scale.set(1.15, 0.68, 0.82); s.rotation.y = a; mesh(g, new THREE.ConeGeometry(0.09, 0.18, 12), sack, x + Math.cos(a) * 0.4, y + 0.04, z - Math.sin(a) * 0.4).rotation.z = -1.4; if (y < 2.4) shadow(g, x, 2.012, z, 0.4); }
  // 荷を数える人
  const who = person(g, 25.6, 2, 27.5, 0.25, { coat: '#2e4c78', hat: '#c85038', size: 1.12 });
  who.arms[0].rotation.x = -1.3; rb(who.p, 0.42, 0.52, 0.04, K('paper', '#f4ecd8'), -0.2, 1.02, 0.46, 0.012).rotation.x = -0.6;
  shadow(g, 25.6, 2.014, 27.5, 0.45); shadow(g, 9, 2.014, 22.5, 0.4);
  anim.push((t) => { who.arms[1].rotation.x = -1.1 + Math.sin(t * 3) * 0.25; who.arms[1].rotation.z = -0.1; });
  // 隠し: 荷の上の猫と、灯のそばの手を振る人
  const cat = K('cloth', '#d88a3a', { scale: 2.5 }); ball(g, 0.26, cat, 26, 3.02, 27.3, 24).scale.set(1.3, 0.8, 1); ball(g, 0.17, cat, 26.34, 3.2, 27.4, 24); for (const q of [-0.09, 0.09]) { mesh(g, new THREE.ConeGeometry(0.06, 0.13, 8), cat, 26.34 + q, 3.38, 27.4); }
  const tail = mesh(g, new THREE.TorusGeometry(0.26, 0.05, 6, 18, 3.6), cat, 25.7, 2.97, 27.45); tail.rotation.x = Math.PI / 2;
  const w2 = person(g, 9, 2, 22.5, 0.9, { coat: '#8a6a30', hat: '#35528a' }); anim.push((t) => { w2.arms[1].rotation.z = 2.4 + Math.sin(t * 4) * 0.3; });
}

// ---- 見せどころ ----
// 出来上がった色の上に、世界の位置で決まる光を足す
const wetU = { uT: null, uTop: null, uLow: null, uK: { value: 0 }, uSun: { value: lin('#ffb060') }, uNight: { value: 1 } };
function lit(m, key, decl, body) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey.bind(m), base = pk();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r); Object.assign(sh.uniforms, wetU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMw,vLc;').replace('#include <project_vertex>', '#include <project_vertex>\nvMw=(modelMatrix*vec4(transformed,1.)).xyz;vLc=transformed;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMw,vLc;uniform float uT,uK,uNight;uniform vec3 uTop,uLow,uSun;\n' + decl).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + body);
  };
  m.customProgramCacheKey = () => base + key;
  return m;
}
// 水のゆれる網目の光。水ぎわほど強い
const ripple = (m, top) => (m.userData.rippled ? m : ((m.userData.rippled = true), lit(m, 'net' + top, '', `{vec2 q=vec2((vLc.x+vLc.z)*3.6,vLc.y*5.2);
q+=vec2(sin(q.y*.8+uT*.9),sin(q.x*.7-uT*.7))*.9;
float a=abs(sin(q.x+sin(q.y*1.7+uT*.6))),b=abs(sin(q.y+sin(q.x*1.3-uT*.5)));
float c=pow(1.-min(a,b),5.)*(.55+.45*sin(q.x*.31+uT*.4)*sin(q.y*.23));
float h=smoothstep(${top.toFixed(2)},.2,vLc.y)*smoothstep(-.2,.25,vLc.y);
totalEmissiveRadiance+=mix(vec3(.2,.46,.6),mix(uSun,vec3(1.,.93,.75),.5)*.5,uK)*c*h*(.3+.4*uK);}`)));
// ぬれた水たまり。空と、奥の灯りの帯を映す
const PUD = [[30, 29.0, 0.9, 0.45], [23, 32.4, 1.2, 0.4], [16.6, 30.4, 0.8, 0.4], [10, 29, 1.1, 0.8], [12.6, 24.6, 0.7, 1]];
const puddle = () => (mats.pud ||= lit(phys({ color: '#141a2a', roughness: 0.05, metalness: 0.85 }), 'pud', '', `{vec3 v=normalize(cameraPosition-vMw);
vec3 n=normalize(vec3(sin(vLc.x*9.+vLc.z*4.+uT*1.3)*.018+sin(vLc.z*23.-uT*1.7)*.008,1.,sin(vLc.z*11.-vLc.x*5.+uT*1.1)*.018));vec3 r=reflect(-v,n);
totalEmissiveRadiance+=mix(uLow*1.5+vec3(.03,.05,.1),uTop+vec3(.02,.03,.08),smoothstep(.15,.95,r.y+n.x*7.))*.8;
${PUD.map(([x, z, a]) => `{vec2 d=vLc.xz-vec2(${x.toFixed(2)},${z.toFixed(2)})+(n.xz*3.),h=normalize(v.xz);
float al=dot(d,h),pe=dot(d,vec2(-h.y,h.x));
totalEmissiveRadiance+=vec3(1.,.58,.22)*exp(-pe*pe*70.-al*al*${(2.6 / (a * a)).toFixed(2)})*uNight*1.5*(.7+.3*sin(al*38.+uT*2.));}`).join('')}}`));

// ---- 2 クレーン ----
// カメラと玉の間に入った所を網目に抜く
const seeBall = { value: V3(0, -99, 0) }, seeAt = { value: V3(0, -99, 0) };
function seeThrough(m) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r); sh.uniforms.uSee = seeBall;
    sh.fragmentShader = 'uniform vec3 uSee;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{vec3 b=(viewMatrix*vec4(uSee,1.)).xyz,p=-vViewPosition;
if(p.z>b.z+.6){float d=length(p.xy*(b.z/p.z)-b.xy);float keep=max(.16,smoothstep(1.1,2.1,d));
if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>keep)discard;}}`);
  };
  m.customProgramCacheKey = () => 'kiji-see';
  return m;
}
// 玉が支柱より奥の高い所へ移ったら、台と足ごと抜く(面の座標で 0..1)
const legsOut = (p) => THREE.MathUtils.smoothstep(p.y, 6, 7) * (1 - THREE.MathUtils.smoothstep(p.z, 8, 9.5));
const legsCut = { value: 0 };
function ghost(m) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey.bind(m), base = pk();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r); sh.uniforms.uLegs = legsCut;
    sh.fragmentShader = 'uniform float uLegs;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if(fract(52.9829189*fract(dot(gl_FragCoord.yx,vec2(.06711056,.00583715))))<uLegs)discard;`);
  };
  m.customProgramCacheKey = () => base + 'legs';
  return m;
}
const rusty = (color, o = {}) => seeThrough(kiji.on(phys({ color, roughness: 0.5, metalness: 0.45, ...o }), 'brass', { scale: 0.55, tone: 0.8, rough: 0.7, bump: 0.5, wear: 1.3, dirt: '#3a1808', up: false }));
function cranes(g, anim, world) {
  const steel = rusty('#b44a34'), dark = rusty('#323a4a', { metalness: 0.7 }), gold = rusty('#d8a43c'), white = seeThrough(kiji.on(phys({ color: '#d8ccb0', roughness: 0.6 }), 'plaster', { wear: 1.2, up: false }));
  anim.push((t, w) => { seeAt.value.copy(w.ball); g.localToWorld(seeBall.value.copy(w.ball)); });
  const thin = ghost(rusty('#b44a34')), rung = ghost(rusty('#323a4a', { metalness: 0.7 })), foot = ghost(kiji.stone('#80808c'));
  const legs = live(new THREE.Group()); g.add(legs);
  // 格子の柱。節に当て板とびょう
  const tower = (x0, z0, x1, z1, y0, y1, mat, r = 0.058, into = g) => {
    const cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    cs.forEach(([x, z], i) => {
      bx(into, r * 1.8, y1 - y0, r * 1.8, mat, x, (y0 + y1) / 2, z);
      const [u, v] = cs[(i + 1) % 4], flat = Math.abs(u - x) > Math.abs(v - z);
      for (let y = y0, k = 0; y < y1 - 0.5; y += 3.9, k++) {
        const q = Math.min(y + 3.9, y1), up = (k + i) % 2;
        beam(into, V3(x, up ? y : q, z), V3(u, up ? q : y, v), r * 0.34, mat, 6); beam(into, V3(x, q, z), V3(u, q, v), r * 0.42, mat, 6);
        for (const [px, pz, s] of [[x, z, 1], [u, v, -1]]) { const gx = px + (flat ? s * Math.sign(u - x) * r * 1.6 : 0), gz = pz + (flat ? 0 : s * Math.sign(v - z) * r * 1.6); bx(into, flat ? r * 3 : r * 0.5, r * 3.2, flat ? r * 0.5 : r * 3, mat, gx, q - r * 1.4, gz, false); }
      }
    });
  };
  // 高い通路を支える門の形の台
  for (const x0 of [0.2, 4.2]) { tower(x0, 11.0, x0 + 1.6, 11.8, 0, 15.5, thin, 0.058, legs); rb(legs, 2.0, 0.5, 1.2, foot, x0 + 0.8, 0.25, 11.4, 0.08); }
  // はしご
  for (const x of [4.75, 5.25]) beam(legs, V3(x, 0, 11.86), V3(x, 15.6, 11.86), 0.028, rung, 6);
  for (let y = 0.4; y < 15.5; y += 0.42) beam(legs, V3(4.75, y, 11.86), V3(5.25, y, 11.86), 0.018, rung, 5);
  bake(legs); anim.push((t, w) => { legsCut.value = legsOut(w.ball); legs.visible = legsCut.value < 1; });
  for (const z of [11.95, 14.05]) { rb(g, 8.4, 0.46, 0.2, steel, 2.6, 15.72, z, 0.03); for (let x = -1.4; x < 6.8; x += 0.28) ball(g, 0.03, dark, x, 15.88, z + (z > 13 ? 0.11 : -0.11), 6); }
  bx(g, 8.2, 0.1, 2.0, dark, 2.6, 15.72, 13);
  const arm = live(new THREE.Group()); g.add(arm);
  // 運転室
  rb(arm, 2.2, 1.6, 1.8, white, 4.6, 17.2, 10.4, 0.18); rb(arm, 2.45, 0.14, 2.05, steel, 4.6, 18.07, 10.4, 0.06); rb(arm, 2.45, 0.12, 2.05, steel, 4.6, 16.37, 10.4, 0.04);
  for (let i = -1; i <= 1; i++) { const x = 4.6 + i * 0.66; mesh(arm, new THREE.PlaneGeometry(0.52, 0.72), paneM(i === 0 ? 2 : 0), x, 17.35, 11.315, false); for (const s of [-1, 1]) { bx(arm, 0.05, 0.82, 0.06, dark, x + s * 0.285, 17.35, 11.33, false); bx(arm, 0.62, 0.05, 0.06, dark, x, 17.35 + s * 0.385, 11.33, false); } }
  for (let z = 9.7; z < 11.2; z += 0.6) bx(arm, 0.05, 0.6, 0.45, glassM(), 5.72, 17.35, z + 0.1, false);
  tower(6.4, 8.8, 7.6, 10.2, 0, 20.4, steel, 0.07, arm);
  for (const dx of [-0.45, 0.45]) { bx(arm, 0.16, 0.2, 20, gold, 7 + dx, 20.4, 17); bx(arm, 0.09, 0.09, 17.6, gold, 7 + dx, 21.15, 18); for (let z = 9.4; z < 26.6; z += 1.1) { beam(arm, V3(7 + dx, 20.45, z), V3(7 + dx, 21.15, z + 0.55), 0.032, gold, 5); beam(arm, V3(7 + dx, 21.15, z + 0.55), V3(7 + dx, 20.45, z + 1.1), 0.032, gold, 5); } }
  for (let z = 9.5; z < 27; z += 1.6) beam(arm, V3(6.55, 20.35, z), V3(7.45, 20.35, z + 1.6), 0.035, gold, 5);
  beam(arm, V3(7, 23.4, 9.5), V3(7, 21.15, 26.4), 0.03, dark, 6); beam(arm, V3(7, 23.4, 9.5), V3(7, 20.4, 7.4), 0.03, dark, 6); beam(arm, V3(7, 23.4, 9.5), V3(7, 20.4, 9.5), 0.12, steel, 10);
  rb(arm, 1.6, 1.2, 1.4, dark, 7, 20.4, 7.4, 0.12); for (let i = 0; i < 5; i++) bx(arm, 0.16, 1.21, 1.42, gold, 6.36 + i * 0.32, 20.4, 7.4);
  fx(ball(arm, 0.09, glowM('#ff6050', 3), 7, 23.55, 9.5, 12)); halo(arm, 7, 23.55, 9.5, 1, '#ff5040', 0.6);
  bake(arm); anim.push((t, w) => { arm.visible = w.ball.x > -1; });
  for (const x of [1.2, 4.4]) {
    beam(g, V3(x, 15.9, 11.95), V3(x, 17.7, 11.95), 0.035, dark, 6); beam(g, V3(x, 17.7, 11.95), V3(x, 17.85, 12.5), 0.03, dark, 6);
    mesh(g, new THREE.ConeGeometry(0.26, 0.2, 12), gold, x, 17.85, 12.55); fx(ball(g, 0.14, glowM('#ffc868', 3.4), x, 17.68, 12.55, 12)); pool(g, x, 16.02, 13, 1.5, 0.95);
  }
  // 遠くのクレーン。濃さを 2 段で
  const far = (mat, x, z, h, turn) => {
    const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = turn; g.add(q);
    for (const dx of [-1.6, 1.6]) for (const dz of [-1, 1]) bx(q, 0.3, h, 0.3, mat, dx, h / 2, dz, false);
    for (const dz of [-1, 1]) for (let y = 0; y < h - 2; y += 3) { beam(q, V3(-1.6, y, dz), V3(1.6, y + 3, dz), 0.07, mat, 4); beam(q, V3(1.6, y, dz), V3(-1.6, y + 3, dz), 0.07, mat, 4); }
    bx(q, 4, 0.8, 2.6, mat, 0, h, 0, false); bx(q, 1.4, 1.1, 1.4, mat, 0, h + 0.9, -0.6, false); bx(q, 0.5, 0.5, 11, mat, 0, h + 1.2, 3, false); beam(q, V3(0, h + 4, -1), V3(0, h + 1.4, 8), 0.05, mat, 4); beam(q, V3(0, h + 4, -1), V3(0, h + 1, -1), 0.2, mat); beam(q, V3(0, h + 1, 7), V3(0, h * 0.45, 7), 0.03, mat, 4); bx(q, 1.2, 0.8, 0.8, mat, 0, h * 0.45 - 0.4, 7, false);
    fx(ball(q, 0.18, glowM('#ff7060', 2), 0, h + 4.1, -1, 8));
  };
  const near = P('#5a3a58', 0.9), dim = new THREE.MeshStandardMaterial({ color: '#6a5a80', roughness: 1 });
  far(near, -20, 30, 13, 0.4); far(near, -9, 38, 11, 2.6); far(dim, -48, 42, 15, 0.9); far(dim, -60, 20, 12, 1.8); far(dim, -30, 56, 13, 3);
  // つり荷の綱と滑車
  const m = world.movers.find((q) => q.skin === 'crane');
  const rope = beam(g, V3(7, 20, 25), V3(7, 6, 25), 0.03, dark, 6);
  const trolley = live(new THREE.Group()); trolley.position.set(7, 20.15, 25); g.add(trolley);
  rb(trolley, 1.3, 0.3, 0.9, gold, 0, -0.02, 0, 0.08); for (const x of [-0.5, 0.5]) for (const z of [-0.35, 0.35]) cy(trolley, 0.14, 0.14, 0.1, dark, x, 0.2, z, 24).rotation.z = Math.PI / 2; cy(trolley, 0.22, 0.22, 0.2, dark, 0, -0.3, 0, 32).rotation.z = Math.PI / 2; bake(trolley);
  live(rope);
  anim.push(() => { trolley.position.z = m.pz; rope.set(V3(7, 20, m.pz), V3(7, m.py + 2.7, m.pz)); });
}

// 船の向こうに広がる港。倉庫、荷箱の列、引き船、遠い岸
// 岸壁の切石
const blockMat = () => (mats.block ||= (() => {
  const p = paint(512, 512, 53, (g, b, r) => {
    rect(g, '#2c2c36', 0, 0, 512, 512); rect(b, '#202020', 0, 0, 512, 512);
    for (let row = 0; row < 6; row++) for (let x = (row % 2) * -55; x < 512; x += 110) {
      const y = row * 85.4, v = 118 + r() * 55 | 0;
      g.fillStyle = `rgb(${v + 10},${v},${v - 8})`; g.beginPath(); g.roundRect(x + 3, y + 3, 104, 79, 8); g.fill();
      b.fillStyle = '#c0c0c0'; b.beginPath(); b.roundRect(x + 4, y + 4, 102, 77, 12); b.fill();
      for (let i = 0; i < 40; i++) dot(g, `rgba(${r() < 0.5 ? '20,20,30' : '230,225,240'},.2)`, x + r() * 104, y + r() * 79, 1 + r() * 3);
      if (r() < 0.35) drip(g, r, x + 20 + r() * 70, y + 4, 20 + r() * 60, 2 + r() * 4, 0.3);
    }
  });
  return phys({ color: '#d0c4b4', map: p.map, bumpMap: p.bump, bumpScale: 4, roughness: 0.7 });
})());
// 切妻の家。+z が正面
const gable = () => (mats.gableGeo ||= (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.5); s.closePath();
  const q = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); q.translate(0, 0, -0.5); return q;
})());
function house(g, x, z, w, h, d, ry, roof, r) {
  const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q);
  const stone = K('stone', '#c8b8a8'), tile = K('glaze', roof, { rough: 0.55 }), wood = K('wood', '#8a5a38');
  wuv(bx(q, w, h, d, brickMat(), 0, 1 + h / 2, 0, false), 0.34);
  rb(q, w + 0.16, 0.3, d + 0.16, stone, 0, 1.14, 0, 0.05, false); rb(q, w + 0.3, 0.2, d + 0.3, stone, 0, 1 + h, 0, 0.06, false);
  const peak = w * 0.28, top = mesh(q, gable(), brickMat(), 0, 1.09 + h, 0, false); top.scale.set(w, peak * 2, d - 0.1);
  for (const s of [-1, 1]) {
    const len = Math.hypot(w / 2, peak) + 0.3, a = Math.atan2(peak, w / 2) * -s;
    const slope = new THREE.Group(); slope.position.set(s * w / 4, 1.16 + h + peak / 2, 0); slope.rotation.z = a; q.add(slope);
    rb(slope, len, 0.14, d + 0.45, tile, 0, 0, 0, 0.05, false);
    for (let k = -len / 2 + 0.25; k < len / 2; k += 0.42) beam(slope, V3(k, 0.09, -d / 2 - 0.22), V3(k, 0.09, d / 2 + 0.22), 0.05, tile, 6);
  }
  rb(q, 0.24, 0.2, d + 0.5, stone, 0, 1.2 + h + peak, 0, 0.08, false);
  rb(q, 0.5, 1.1, 0.5, brickMat(), w * 0.28, 1.3 + h + peak * 0.7, -d * 0.2, 0.04, false); rb(q, 0.68, 0.16, 0.68, stone, w * 0.28, 1.9 + h + peak * 0.7, -d * 0.2, 0.05, false);
  const n = Math.max(2, Math.floor(w / 1.5));
  for (let i = 0; i < n; i++) {
    const wx = (i - (n - 1) / 2) * (w / n);
    windowAt(q, wx, 1 + h * 0.68, d / 2 + 0.01, 0.6, 0.72, r() < 0.8 ? Math.floor(r() * 4) : -1);
    if (i !== 1) windowAt(q, wx, 1.95, d / 2 + 0.01, 0.6, 0.66, r() < 0.5 ? Math.floor(r() * 4) : -1);
  }
  const dx = (1 - (n - 1) / 2) * (w / n);
  rb(q, 0.9, 1.35, 0.16, stone, dx, 1.72, d / 2, 0.3, false); rb(q, 0.66, 1.15, 0.12, wood, dx, 1.65, d / 2 + 0.07, 0.16, false); ball(q, 0.05, K('brass', '#d8a850'), dx + 0.18, 1.65, d / 2 + 0.16, 8);
  mesh(q, new THREE.CircleGeometry(0.26, 20), paneM(2), 0, 1.3 + h + peak * 0.35, d / 2 - 0.02, false); mesh(q, new THREE.TorusGeometry(0.28, 0.06, 6, 18), stone, 0, 1.3 + h + peak * 0.35, d / 2 - 0.01, false);
  return q;
}
// 引き船
function tug(g, color, lamp) {
  const hullShape = (s) => { const q = new THREE.Shape(); q.moveTo(-1.8 * s, -0.7 * s); q.lineTo(0.8 * s, -0.75 * s); q.quadraticCurveTo(2 * s, -0.6 * s, 2.3 * s, 0); q.quadraticCurveTo(2 * s, 0.6 * s, 0.8 * s, 0.75 * s); q.lineTo(-1.8 * s, 0.7 * s); q.quadraticCurveTo(-2.15 * s, 0, -1.8 * s, -0.7 * s); return q; };
  const deck = (s, depth, mat, y) => { const geo = new THREE.ExtrudeGeometry(hullShape(s), { depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 10 }); geo.rotateX(-Math.PI / 2); return mesh(g, geo, mat, 0, y, 0); };
  const cream = P('#f0e8d8', 0.5), dark = K('brass', '#2a2c38', { metalness: 0.7, roughness: 0.45 }), gold = K('brass', '#d0a458');
  deck(0.93, 0.25, P('#8a2c24', 0.6), 0.02); deck(1, 0.45, P(color, 0.42), 0.3); deck(1.02, 0.06, cream, 0.78); deck(0.86, 0.04, K('wood', '#b08050'), 0.88);
  for (let x = -1.5; x < 1.4; x += 0.72) for (const z of [-0.8, 0.8]) mesh(g, new THREE.TorusGeometry(0.17, 0.07, 6, 14), P('#1c1c22', 0.9), x, 0.5, z);
  rb(g, 1.45, 0.75, 1, cream, -0.45, 1.3, 0, 0.22); rb(g, 1.62, 0.12, 1.16, P(color, 0.45), -0.45, 1.72, 0, 0.05);
  for (const z of [-0.51, 0.51]) for (let k = -1; k <= 1; k++) { mesh(g, new THREE.CircleGeometry(0.13, 16), paneM((k + 2) % 4), -0.45 + k * 0.44, 1.37, z + Math.sign(z) * 0.005, false).rotation.y = z < 0 ? Math.PI : 0; mesh(g, new THREE.TorusGeometry(0.15, 0.035, 6, 16), gold, -0.45 + k * 0.44, 1.37, z); }
  cy(g, 0.2, 0.24, 0.8, P('#d8442c', 0.5), -0.75, 2.15, 0, 20); cy(g, 0.215, 0.215, 0.17, cream, -0.75, 2.3, 0, 20); cy(g, 0.23, 0.23, 0.14, dark, -0.75, 2.6, 0, 20);
  beam(g, V3(0.6, 0.9, 0), V3(0.6, 2.5, 0), 0.03, dark, 8); beam(g, V3(0.6, 2.4, 0), V3(2.15, 0.95, 0), 0.008, dark, 4);
  fx(ball(g, 0.1, lamp, 0.6, 2.55, 0, 10));
}
// 遠い山並み。手前ほど濃く、裾は靄に溶ける
function ridge(g, zz, x0, x1, base, amp, mat, seed) {
  const n = 120, geo = new THREE.PlaneGeometry(x1 - x0, 1, n, 4), p = geo.attributes.position, col = [], r = rng(seed), ph = [r() * 9, r() * 9, r() * 9];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (x0 + x1) / 2, k = p.getY(i) + 0.5;
    const h = base + amp * (0.55 * Math.abs(Math.sin(x * 0.052 + ph[0])) + 0.3 * Math.sin(x * 0.13 + ph[1]) + 0.14 * Math.abs(Math.sin(x * 0.37 + ph[2])) + 0.06 * Math.sin(x * 0.91));
    p.setXYZ(i, x, k * Math.max(h, 0.6), zz);
    const q = 1.1 - 0.22 * Math.min(1, k * 1.4) - 0.08 * Math.max(0, Math.sin(x * 0.31 + k * 5)); col.push(q, q, q, [0, 0.3, 0.72, 0.95, 1][Math.round(k * 4)]);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.computeVertexNormals();
  mesh(g, geo, mat, 0, 0, 0, false).userData.fx = true;
}
// 遠い町。家と窓はまとめて描く
function town(g, list, seed) {
  const r = rng(seed), o = new THREE.Object3D(), tint = new THREE.Color(), n = list.length;
  const make = (geo, mat, count) => { const m = new THREE.InstancedMesh(geo, mat, count); g.add(m); return m; };
  const walls = make(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n), roofs = make(gable(), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
  const lights = make(new THREE.PlaneGeometry(0.34, 0.5), glowM('#ffc870', 1.5), n * 5);
  let k = 0;
  list.forEach(([x, z, w, h, d, ry], i) => {
    o.rotation.set(0, ry, 0); o.position.set(x, h / 2, z); o.scale.set(w, h, d); o.updateMatrix(); walls.setMatrixAt(i, o.matrix); walls.setColorAt(i, tint.set(pick(r, ['#b0909c', '#8c7c9c', '#c8a898', '#7c88a4'])));
    o.position.y = h; o.scale.set(w * 1.18, w * 0.75, d * 1.1); o.updateMatrix(); roofs.setMatrixAt(i, o.matrix); roofs.setColorAt(i, tint.set(pick(r, ['#70404c', '#3c5864', '#584668', '#8a5440'])));
    for (let j = 0; j < 5; j++) if (r() < 0.6) {
      const a = (r() - 0.5) * w * 0.7, f = d / 2 + 0.04;
      o.position.set(x + a * Math.cos(ry) + f * Math.sin(ry), h * (0.25 + r() * 0.6), z - a * Math.sin(ry) + f * Math.cos(ry)); o.scale.set(1, 1, 1); o.updateMatrix(); lights.setMatrixAt(k++, o.matrix);
    }
  });
  lights.count = k;
}

function harbour(g, anim, r) {
  const stone = M('quay', {});
  const lampM = glowM('#ffd088', 2.4), roofs = ['#3a7078', '#9a4c3c', '#4c5a88', '#a07c40'];
  const c = containers(g), iron = K('brass', '#2e3644', { metalness: 0.75, roughness: 0.4 });
  for (const [x, z, w, d] of [[27, 3, 36, 22], [36, -32, 32, 22], [-42, 22, 18, 26]]) {
    wuv(bx(g, w, 2.4, d, blockMat(), x, -0.2, z, false), 0.24); wuv(bx(g, w + 0.06, 0.1, d + 0.06, stone, x, 1.0, z, false), 0.16);
    for (const s of [-1, 1]) { rb(g, w + 0.4, 0.22, 0.4, K('stone', '#a89ca8'), x, 1.02, z + s * d / 2, 0.07, false); rb(g, 0.4, 0.22, d + 0.4, K('stone', '#a89ca8'), x + s * w / 2, 1.02, z, 0.07, false); }
    for (let i = x - w / 2 + 1; i < x + w / 2; i += 4) {
      cy(g, 0.05, 0.08, 1.8, iron, i, 1.9, z + d / 2 - 0.4, 8, false); cy(g, 0.2, 0.08, 0.12, iron, i, 3.1, z + d / 2 - 0.4, 8, false); fx(ball(g, 0.15, lampM, i, 2.9, z + d / 2 - 0.4, 10));
      mesh(g, new THREE.TorusGeometry(0.4, 0.16, 6, 14), P('#1c1c22', 0.9), i + 2, 0.45, z + d / 2 + 0.1); mesh(g, new THREE.TorusGeometry(0.4, 0.16, 6, 14), P('#1c1c22', 0.9), i + 2, 0.45, z - d / 2 - 0.1);
    }
  }
  for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 3; iz++) {
    const x = 12 + ix * 4, z = -3 + iz * 4, n = Math.floor(r() * 3.4);
    for (let k = 0; k < n; k++) c.add(x, 1.05 + k * 1.4, z, CRATE[Math.floor(r() * 8)], 3.4, true, k === n - 1 && r() < 0.6 ? Math.floor(r() * 5) : -1);
  }
  for (let ix = 0; ix < 5; ix++) for (let k = 0, n = 1 + Math.floor(r() * 3); k < n; k++) c.add(-49 + ix * 3.7, 1.05 + k * 1.4, 12.5 + (ix % 2) * 3, CRATE[Math.floor(r() * 8)], 3.4, true, k === n - 1 ? Math.floor(r() * 5) : -1);
  c.done(false);
  [[-48, 3.2], [-41.5, 2.6], [-35.5, 3.6]].forEach(([x, h], i) => house(g, x, 30, 4.8, h, 5, Math.PI, roofs[i], r));
  for (let i = 0; i < 5; i++) house(g, 23 + i * 6, -27 - (i % 2) * 7, 5.2, 2.6 + r() * 1.6, 4.6, 0, roofs[i % 4], r);
  // 引き船と小舟
  [[18, -13, 0.3], [36, -15, -0.5], [2, -12, 0.2], [-6, 26, 0.8]].forEach(([x, z, a], i) => {
    const q = live(new THREE.Group()); q.position.set(x, 0, z); q.rotation.y = a; g.add(q);
    tug(q, ['#c0442e', '#2a7a9a', '#e0a030', '#5a9a50'][i], lampM); bake(q);
    anim.push((t) => { q.rotation.z = Math.sin(t * 1.3 + i) * 0.05; q.position.y = Math.sin(t * 1.1 + i * 2) * 0.08; });
  });
  // 対岸の町と山並み
  const far = [];
  for (let i = 0; i < 46; i++) far.push([-44 + i * 2.6 + r() * 1.4, -57 - r() * 8, 1.8 + r() * 1.6, 1.2 + r() * r() * 4.5, 2 + r(), (r() - 0.5) * 0.5]);
  for (let i = 0; i < 34; i++) far.push([56 + r() * 9, -52 + i * 3 + r(), 2 + r() * 1.8, 1.4 + r() * r() * 5, 2 + r(), -Math.PI / 2 + (r() - 0.5) * 0.4]);
  town(g, far, 29);
  wuv(bx(g, 130, 1, 14, blockMat(), 12, 0, -62, false), 0.24);
  wuv(bx(g, 130, 0.3, 0.7, K('stone', '#cabca8'), 12, 0.62, -55.2, false), 0.16);
  for (let x = -48; x < 40; x += 4.4) { cy(g, 0.2, 0.26, 0.55, P('#2a2c34', 0.4), x, 1.0, -55.3, 10); if (x % 3 < 1) mesh(g, new THREE.TorusGeometry(0.4, 0.14, 6, 14), P('#1c1c22', 0.8), x + 2, 0.1, -54.85); }
  const near = mats.ridgeNear ||= new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, depthWrite: false }), back = mats.ridgeFar ||= near.clone();
  ridge(g, -70, -190, 130, 3, 9, near, 5); ridge(g, -86, -220, 150, 7, 16, back, 11);
}

// 塗った鋼板の胴。外板の絵を世界の寸法で貼る
const steelM = (key, color, o = {}) => (mats['steel' + key] ||= (() => { const p = platePic(); return phys({ color, map: p.map, bumpMap: p.bump, bumpScale: 3, roughness: 0.42, metalness: 0.35, ...o }); })());
// 手すり
function rails(g, a, b, mat, h = 0.75) {
  const n = Math.max(1, Math.round(a.distanceTo(b) / 0.9)), up = V3(0, h, 0), mid = V3(0, h * 0.5, 0);
  for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); beam(g, p, p.clone().add(up), 0.035, mat, 6); ball(g, 0.055, mat, p.x, p.y + h, p.z, 8); }
  beam(g, a.clone().add(up), b.clone().add(up), 0.04, mat, 6); beam(g, a.clone().add(mid), b.clone().add(mid), 0.022, mat, 5);
}
// 浮き輪
function lifebuoy(g, x, y, z, ry = 0) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q);
  for (let i = 0; i < 4; i++) mesh(q, new THREE.TorusGeometry(0.36, 0.11, 6, 10, Math.PI / 2), P(i % 2 ? '#f4ecd8' : '#d8442c', 0.5), 0, 0, 0).rotation.z = i * Math.PI / 2;
}

// ---- 3 甲板と船体 ----
function ship(g, anim, r) {
  const hull = ripple(steelM('hull', '#2c5484'), 2.4), red = ripple(steelM('red', '#b4382a', { roughness: 0.55 }), 2.4), white = steelM('white', '#ece6d6', { metalness: 0.15 });
  const trim = K('brass', '#c8a060', { metalness: 0.85, roughness: 0.32 }), iron = K('brass', '#1c2030', { metalness: 0.8, roughness: 0.45 }), pale = P('#d8d4c8', 0.5);
  const slab = (w, h, d, m, x, y, z, rad = 0.3, cast) => wuv(rb(g, w, h, d, m, x, y, z, rad, cast), 0.22);
  // 箱の谷間の下の胴。左の 6 m は機関室の口を開ける
  for (const [w, d, x, z, h, y] of [[14, 8.4, -5, 2, 8, 4.9], [6, 5.6, -15, 0.6, 8, 4.9], [6.2, 16.4, -26, -0.7, 7.6, 3.6]]) {
    slab(w, h, d, hull, x, y, z, 0.35); slab(w + 0.1, 1.4, d + 0.1, red, x, 0.5, z, 0.2); slab(w + 0.16, 0.2, d + 0.16, white, x, 1.35, z, 0.07, false);
    for (const [q, t] of [[3.1, 0.16], [y + h / 2 - 0.55, 0.24]]) rb(g, w + 0.2, t, d + 0.2, iron, x, q, z, t * 0.45, false);
    rb(g, w + 0.22, 0.1, d + 0.22, trim, x, y + h / 2 - 0.28, z, 0.04, false);
  }
  const port = (x, y, z, ry) => {
    const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q);
    mesh(q, new THREE.CircleGeometry(0.21, 24), paneM(Math.floor(r() * 4)), 0, 0, 0.02, false);
    mesh(q, new THREE.TorusGeometry(0.26, 0.075, 6, 18), trim, 0, 0, 0.05, false);
    for (const t of [0, Math.PI / 2]) bx(q, 0.42, 0.025, 0.025, trim, 0, 0, 0.05, false).rotation.z = t;
    for (let i = 0; i < 8; i++) mesh(q, mats.rivet ||= new THREE.OctahedronGeometry(0.03), iron, Math.cos(i * TAU / 8) * 0.26, Math.sin(i * TAU / 8) * 0.26, 0.12, false);
    q.traverse((o) => { o.castShadow = false; });
  };
  for (let x = -11; x < 2; x += 1.5) port(x, 6.4, 6.21, 0);
  for (let x = -9.5; x < 1; x += 3) port(x, 4.4, 6.21, 0);
  for (let z = -8; z < 7; z += 1.5) port(-22.88, 6.2, z, Math.PI / 2);
  // 舳先の側の舷。赤い腹、白い線、帯、灯の点る丸窓
  slab(20.1, 1.6, 0.16, red, -8, 1.1, -7.54, 0.06, false); slab(20.1, 0.2, 0.2, white, -8, 1.98, -7.54, 0.07, false);
  for (const y of [3.5, 6.1, 8.3]) rb(g, 20.1, 0.18, 0.18, y > 8 ? trim : iron, -8, y, -7.53, 0.07, false);
  for (let x = -17; x < 1.5; x += 1.5) port(x, 7.2, -7.51, Math.PI);
  for (let x = -16.25; x < 1.5; x += 3) port(x, 4.8, -7.51, Math.PI);
  for (const x of [-14.7, -5.7]) lifebuoy(g, x, 4.7, -7.64, Math.PI);
  // 舷側の防舷材、浮き輪、はしご、戸、通風筒
  for (let x = -10; x < 1.5; x += 2.6) { const t = mesh(g, new THREE.TorusGeometry(0.42, 0.17, 6, 18), P('#1c1c22', 0.9), x, 2.35, 6.4); beam(g, V3(x, 2.75, 6.42), V3(x, 8.2, 6.3), 0.022, K('cloth', '#b89868'), 5); }
  lifebuoy(g, -7.4, 5.2, 6.33); lifebuoy(g, 0.8, 5.2, 6.33); lifebuoy(g, -22.76, 4.4, 1, Math.PI / 2);
  for (const x of [-2.3, -1.7]) beam(g, V3(x, 1.2, 6.34), V3(x, 8.6, 6.34), 0.035, pale, 6);
  for (let y = 1.4; y < 8.5; y += 0.4) beam(g, V3(-2.3, y, 6.34), V3(-1.7, y, 6.34), 0.022, pale, 5);
  slab(1.1, 1.9, 0.14, white, -22.86 + 0.02, 3.2, -4, 0.06).rotation.y = 0;
  for (const z of [-5, 3.5]) { cy(g, 0.2, 0.2, 1.1, white, -23.4, 7.9, z, 20); ball(g, 0.34, white, -23.4, 8.5, z, 24); mesh(g, new THREE.CircleGeometry(0.2, 24), P('#8a2018', 0.6), -23.4, 8.5, z + 0.345); }
  // 奥の箱の山と、戸の開いた箱の中の荷
  const c = containers(g);
  for (let i = 0; i < 5; i++) {
    const x = -16.4 + i * 4.1;
    if (i > 1) { // 開いた箱
      const col = P(CRATE[(i * 3) % 8], 0.55);
      bx(g, 3.3, 0.12, 2.2, col, x, 10.62, -3.55); bx(g, 3.3, 1.6, 0.1, col, x, 9.8, -4.6); for (const s of [-1.62, 1.62]) { bx(g, 0.1, 1.6, 2.2, col, x + s, 9.8, -3.55); const d = bx(g, 1.3, 1.55, 0.08, col, x + s * 1.34, 9.8, -2.1); d.rotation.y = s > 0 ? -0.9 : 0.9; }
      bx(g, 3.2, 0.1, 2.2, P('#8a6038'), x, 9.02, -3.55);
      c.add(x, 10.7, -3.7, CRATE[(i * 5 + 1) % 8], 3.3, true, i % 5);
    } else { c.add(x, 9, -3.6, CRATE[i + 3], 3.5, true, i + 1); c.add(x, 10.4, -3.8, CRATE[i], 3.5, true, i + 2); }
    c.add(x, 9, -6, pick(r, CRATE), 3.6); c.add(x, 10.4, -6, pick(r, CRATE), 3.6, true, i % 5); if (i % 2 === 0) c.add(x, 11.8, -6.1, pick(r, CRATE), 3.6, true, (i + 2) % 5);
  }
  for (let i = 1; i < 4; i++) { c.add(-15.4 + i * 4.6, 6.2, 6.9, pick(r, CRATE), 3.8, true, i); }
  c.done();
  // 楽器
  const gold = P('#e8b840', 0.25, { metalness: 0.9 }), x0 = -8.2;
  const horn = mesh(g, new THREE.ConeGeometry(0.45, 0.8, 16, 1, true), M('bell', { color: '#e8b840', metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide }), x0 - 0.8, 10, -3); horn.rotation.x = -1.9;
  mesh(g, new THREE.TorusGeometry(0.28, 0.06, 6, 18), gold, x0 - 0.8, 9.55, -3.3);
  cy(g, 0.42, 0.42, 0.6, P('#c84038', 0.4), x0 + 0.1, 9.4, -3.2); cy(g, 0.43, 0.43, 0.04, P('#f4ecd8'), x0 + 0.1, 9.72, -3.2);
  const wood = P('#a85a28', 0.3); ball(g, 0.34, wood, x0 + 1, 9.45, -3.1).scale.z = 0.45; ball(g, 0.24, wood, x0 + 1, 9.85, -3.1).scale.z = 0.45; bx(g, 0.09, 0.75, 0.08, P('#2a1808'), x0 + 1, 10.25, -3.05);
  // 果物
  for (let i = 0; i < 3; i++) {
    const x = -5.1 + i * 1.02; bx(g, 0.9, 0.5, 0.9, K('wood', '#c08a56'), x, 9.3, -3.1);
    for (let k = 0; k < 9; k++) ball(g, 0.16, P(['#f89020', '#d83030', '#e8d030'][i], 0.35), x - 0.27 + (k % 3) * 0.27, 9.62 + (k === 4 ? 0.16 : 0), -3.37 + Math.floor(k / 3) * 0.27, 10);
  }
  // 布の反物と木馬
  for (let i = 0; i < 7; i++) { const q = cy(g, 0.2, 0.2, 1.5, P(['#2a6ab0', '#e85a70', '#f0c040', '#40a080', '#8a4ab0'][i % 5], 0.9), -1.0 + (i % 4) * 0.42, 9.3 + Math.floor(i / 4) * 0.4, -3.6, 12); q.rotation.x = Math.PI / 2; }
  const horse = live(new THREE.Group()); horse.position.set(1.1, 9.1, -2.9); horse.rotation.y = 0.2; horse.scale.setScalar(0.9); g.add(horse);
  const hw = P('#e8d0a8', 0.5), mane = P('#b83a30', 0.6);
  ball(horse, 0.3, hw, 0, 0.62, 0).scale.set(1.5, 0.85, 0.8); beam(horse, V3(0.3, 0.7, 0), V3(0.55, 1.15, 0), 0.12, hw); ball(horse, 0.16, hw, 0.66, 1.18, 0).scale.x = 1.5; bx(horse, 0.08, 0.34, 0.1, mane, 0.42, 1.08, 0).rotation.z = -0.5;
  for (const x of [-0.26, 0.26]) for (const z of [-0.16, 0.16]) beam(horse, V3(x, 0.55, z), V3(x * 1.4, 0.14, z), 0.05, hw);
  for (const z of [-0.18, 0.18]) { const q = mesh(horse, new THREE.TorusGeometry(0.75, 0.05, 6, 18, 1.3), mane, 0, 0.82, z); q.rotation.z = -Math.PI / 2 - 0.65; }
  anim.push((t) => { horse.rotation.z = Math.sin(t * 1.6) * 0.14; });
  // 料理番
  const cook = person(g, -3.2, 9, 4.9, 2.6, { hat: 'cook', coat: '#f0ece0', skin: '#b87850', size: 1.1 });
  cy(cook.p, 0.2, 0.16, 0.16, P('#3a3a40', 0.3, { metalness: 0.8 }), 0.35, 0.95, 0.5);
  anim.push((t) => { cook.arms[1].rotation.x = -1.1 + Math.sin(t * 2.4) * 0.15; cook.arms[1].rotation.y = Math.cos(t * 2.4) * 0.2; });
  // 綱の輪（隠し: 中で子猫が寝る）
  for (let i = 0; i < 3; i++) mesh(g, new THREE.TorusGeometry(0.5 - i * 0.05, 0.09, 8, 22), P('#b89058', 0.9), -15.5, 9.1 + i * 0.15, 4.7).rotation.x = Math.PI / 2;
  ball(g, 0.2, P('#a8a0a8', 0.9), -15.5, 9.2, 4.7).scale.y = 0.6; ball(g, 0.12, P('#a8a0a8', 0.9), -15.3, 9.28, 4.8);
  // 煙突
  cy(g, 1.1, 1.3, 4.4, P('#e8a838', 0.5), -11, 14, -9, 24); cy(g, 1.14, 1.16, 0.9, P('#2a2a34'), -11, 16.2, -9, 24); cy(g, 1.22, 1.26, 0.6, white, -11, 14.6, -9, 24);
  slab(6, 3, 2.4, white, -11, 10.6, -9, 0.3); slab(20, 8.6, 3, hull, -8, 4.6, -6, 0.3); slab(6.4, 0.2, 2.8, red, -11, 12.2, -9, 0.08);
  rails(g, V3(-14.1, 12.3, -7.7), V3(-7.9, 12.3, -7.7), pale); lifebuoy(g, -7.9, 10.4, -7.76); rb(g, 20.2, 0.22, 3.2, iron, -8, 3.1, -6, 0.1, false);
  for (let x = -13; x < -8.4; x += 1.1) windowAt(g, x, 11.1, -7.8, 0.55, 0.6, Math.floor(r() * 4), trim, white);
}

// ---- 4 機関室 ----
function flags(g, anim) {
  const z = -2.3, x0 = -7.7, x1 = -2.1, mast = K('wood', '#8a5a30');
  for (const x of [x0, x1]) { cy(g, 0.06, 0.09, 2.9, mast, x, 10.45, z, 8); ball(g, 0.11, K('brass', '#e0b060'), x, 11.95, z, 10); }
  const sag = (k) => 11.8 - 0.34 * 4 * k * (1 - k), cord = K('cloth', '#d8c8a0');
  for (let i = 0; i < 10; i++) beam(g, V3(x0 + (x1 - x0) * i / 10, sag(i / 10), z), V3(x0 + (x1 - x0) * (i + 1) / 10, sag((i + 1) / 10), z), 0.018, cord, 5);
  const hue = ['#e8402c', '#f8c030', '#2870c8', '#f4ead8', '#2a9a68'].map(lin), all = [];
  for (let i = 0; i < 8; i++) {
    const k = (i + 0.5) / 8;
    for (const [dy, h, c] of [[-0.17, 0.34, hue[i % 5]], [-0.5, 0.32, hue[(i + 2) % 5]]]) {
      const q = new THREE.PlaneGeometry(0.56, h, 6, 2), p = q.attributes.position, n = p.count, col = new Float32Array(n * 3), hang = new Float32Array(n);
      for (let j = 0; j < n; j++) { hang[j] = -(dy + p.getY(j)); p.setZ(j, Math.sin(p.getX(j) * 7 + i) * 0.07 * (0.3 + hang[j])); col.set([c.r, c.g, c.b], j * 3); }
      q.computeVertexNormals(); q.translate(x0 + (x1 - x0) * k, sag(k) + dy, z);
      q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('aHang', new THREE.BufferAttribute(hang, 1)); all.push(q);
    }
  }
  if (!mats.flag) {
    const m = mats.flag = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), 'flag', '', 'totalEmissiveRadiance+=vColor.rgb*.34;'), prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.vertexShader = 'uniform float uT;attribute float aHang;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(uT*1.366-position.x*2.6)*aHang*.075;'); };
  }
  const cloth = mats.flag;
  fx(mesh(g, mergeGeometries(all), cloth, 0, 0, 0, false));
}
function engine(g, anim, r) {
  const iron = P('#4a3c3c', 0.45, { metalness: 0.7 }), brass = P('#d89848', 0.25, { metalness: 0.9 }), steel = P('#c8c8d0', 0.2, { metalness: 0.95 });
  bx(g, 8.4, 3.4, 6.4, P('#5a3430', 0.6, { metalness: 0.4 }), -19, 1.24, 10);
  for (const y of [0.5, 2.6]) { bx(g, 8.5, 0.18, 6.5, brass, -19, y, 10, false); }
  for (let x = -22.4; x < -15; x += 1.3) { bx(g, 0.7, 0.9, 0.05, glowM('#ff9030', 1.4), x, 1.55, 13.22, false); for (const d of [-0.18, 0.18]) bx(g, 0.07, 0.95, 0.07, iron, x + d, 1.55, 13.27, false); }
  // 機関室の奥の壁: 橙の灯の窓、配管、歯車
  bx(g, 6.4, 7.4, 0.3, P('#8a4c2c', 0.7), -15.1, 4.2, 3.5); bx(g, 6.6, 0.4, 0.9, brass, -15.1, 8.1, 3.9);
  for (const x of [-17.2, -15.1, -13]) { bx(g, 1.2, 1.5, 0.06, glowM('#ffb050', 1.3), x, 3.6, 3.68, false); mesh(g, new THREE.CylinderGeometry(0.6, 0.6, 0.06, 18, 1, false, Math.PI / 2, Math.PI), glowM('#ffb050', 1.3), x, 4.35, 3.68, false).rotation.x = Math.PI / 2; bx(g, 0.1, 2.1, 0.1, iron, x, 3.8, 3.74, false); }
  for (const y of [1.6, 5.6, 7.2]) beam(g, V3(-18.2, y, 3.8), V3(-12, y, 3.8), 0.13, brass, 10);
  for (const [x, y, q] of [[-18, 6.6, 0.8], [-12.4, 6.3, 0.55]]) { const w = live(new THREE.Group()); w.position.set(x, y, 4.1); g.add(w); mesh(w, new THREE.TorusGeometry(q, 0.12, 8, 24), steel, 0, 0, 0); for (let i = 0; i < 4; i++) bx(w, 0.1, q * 2.4, 0.1, steel, 0, 0, 0).rotation.z = i * Math.PI / 4; anim.push((t) => { w.rotation.z = t * (x < -15 ? 0.9 : -1.4); }); }
  // 回る軸と、上下するピストン
  const shaft = live(new THREE.Group()); shaft.position.set(-15.2, 2.2, 5.2); g.add(shaft);
  const rod = mesh(shaft, new THREE.CylinderGeometry(0.22, 0.22, 7.4, 12), steel, 0, 0, 0); rod.rotation.z = Math.PI / 2;
  const cranks = [];
  for (let i = 0; i < 4; i++) {
    const x = -2.7 + i * 1.8, ph = i * TAU / 4, arm = new THREE.Group(); arm.position.x = x; arm.rotation.x = ph; shaft.add(arm);
    for (const dx of [-0.28, 0.28]) { bx(arm, 0.16, 1.1, 0.42, brass, dx, 0.4, 0); cy(arm, 0.5, 0.5, 0.16, iron, dx, -0.1, 0, 16).rotation.z = Math.PI / 2; }
    cy(arm, 0.13, 0.13, 0.7, steel, 0, 0.8, 0, 10).rotation.z = Math.PI / 2;
    const wx = -15.2 + x;
    cy(g, 0.66, 0.66, 1.7, iron, wx, 5.6, 5.2, 18); cy(g, 0.72, 0.72, 0.2, brass, wx, 4.75, 5.2, 18); cy(g, 0.72, 0.72, 0.2, brass, wx, 6.45, 5.2, 18);
    const piston = cy(g, 0.46, 0.46, 0.5, steel, wx, 4, 5.2, 16), link = beam(g, V3(wx, 2, 5.2), V3(wx, 4, 5.2), 0.1, brass, 8);
    live(piston); live(link); cranks.push({ ph, piston, link, wx });
  }
  const fly = live(new THREE.Group()); fly.position.set(-26.4, 3.4, 12.4); g.add(fly);
  mesh(fly, new THREE.TorusGeometry(1.9, 0.22, 10, 40), iron, 0, 0, 0).rotation.y = Math.PI / 2;
  for (let i = 0; i < 6; i++) bx(fly, 0.14, 3.7, 0.16, brass, 0, 0, 0).rotation.x = i * Math.PI / 6;
  anim.push((t) => {
    const a = t * 1.3; shaft.rotation.x = a; fly.rotation.x = -a * 0.7;
    for (const q of cranks) { const th = a + q.ph, py = 2.2 + Math.cos(th) * 0.8, pz = 5.2 + Math.sin(th) * 0.8, top = py + 1.75; q.piston.position.y = top; q.link.set(V3(q.wx, py, pz), V3(q.wx, top, 5.2)); }
  });
  // 炉の口と配管、計器
  for (const x of [-22.2, -20.6]) { bx(g, 1.2, 1.2, 0.3, iron, x, 1.6, 13.2); bx(g, 0.8, 0.6, 0.05, glowM('#ff7a20', 2.4), x, 1.55, 13.37, false); }
  for (const [a, b] of [[V3(-23.2, 0, 7), V3(-23.2, 7.4, 7)], [V3(-23.2, 7.4, 7), V3(-23.2, 7.4, 13)], [V3(-14.8, 0, 7), V3(-14.8, 6, 7)], [V3(-14.8, 6, 7), V3(-14.8, 6, 3.5)]]) beam(g, a, b, 0.18, brass, 10);
  for (const z of [8, 9.6, 11.2]) { mesh(g, new THREE.CircleGeometry(0.34, 18), P('#f4ecd8'), -22.99, 6.2, z, false).rotation.y = Math.PI / 2; mesh(g, new THREE.TorusGeometry(0.36, 0.06, 6, 18), brass, -22.97, 6.2, z).rotation.y = Math.PI / 2; }
  const eng = person(g, -15.7, 3, 7.6, -0.3, { coat: '#3a6a78', hat: '#d8a030', size: 1.05 });
  anim.push((t) => { eng.arms[1].rotation.x = -1.4 + Math.sin(t * 2) * 0.3; });
  const lamp = new THREE.PointLight('#ffa448', 34, 17, 1.5); lamp.position.set(-19.4, 5.6, 9.8); g.add(lamp);
  beam(g, V3(-23.2, 7.4, 9.8), V3(-19.4, 7.4, 9.8), 0.07, brass, 8);
  const hang = live(new THREE.Group()); hang.position.set(-19.4, 7.4, 9.8); g.add(hang);
  cy(hang, 0.022, 0.022, 1.2, iron, 0, -0.6, 0, 6); cy(hang, 0.08, 0.46, 0.34, P('#2a6a60', 0.3, { metalness: 0.6 }), 0, -1.34, 0, 20);
  fx(ball(hang, 0.14, glowM('#ffd890', 4), 0, -1.52, 0, 10));
  const ray = new THREE.CylinderGeometry(0.34, 1.7, 2.9, 24, 1, true), rp = ray.attributes.position, rc = [];
  for (let i = 0; i < rp.count; i++) { const k = rp.getY(i) > 0 ? 0.11 : 0; rc.push(k, k * 0.62, k * 0.28); }
  ray.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
  const air = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  fx(mesh(hang, ray, mats.ray ||= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...air }), 0, -2.95, 0, false));
  const puffs = fx(live(new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), mats.puff ||= new THREE.MeshBasicMaterial({ color: '#ffb060', opacity: 0.17, ...air }), 9))), one = new THREE.Object3D();
  puffs.frustumCulled = false; g.add(puffs);
  anim.push((t) => {
    hang.rotation.z = 0.07 * Math.sin(t * TAU / 5);
    lamp.position.x = -19.4 + 1.5 * Math.sin(hang.rotation.z); lamp.intensity = 34 * (1 + 0.05 * Math.sin(t * 5.3) * Math.sin(t * 3.1));
    for (let i = 0; i < 9; i++) { const k = (t * 0.11 + i / 9) % 1; one.position.set(-19.4 + Math.sin(i * 2.4 + t * 0.4) * (0.9 - k * 0.6), 3.3 + k * 2.2, 9.8 + Math.cos(i * 3.1) * (0.9 - k * 0.6)); one.scale.setScalar(Math.sin(k * Math.PI) * (0.7 + (i % 3) * 0.3)); one.updateMatrix(); puffs.setMatrixAt(i, one.matrix); }
    puffs.instanceMatrix.needsUpdate = true;
  });
  for (const [x, z] of [[-22.6, 12.6], [-15.4, 12.6], [-18.6, 6.4]]) { fx(ball(g, 0.18, glowM('#ffb050', 3), x, 5.2, z, 10)); cy(g, 0.05, 0.05, 2, iron, x, 4, z, 6); }
  anim.push((t, w) => { shaft.visible = fly.visible = w.ball.y < 12; });   // 高い所からは見えないので描かない
}

// ---- 5 外海、6 島と灯台 ----
// 岩。層の筋と角を残し、濡れた裾は暗く、上の面は苔
const rockPic = (flat) => paint(512, 512, flat ? 83 : 71, (g, b, r) => {
  rect(g, '#dcd6d0', 0, 0, 512, 512); rect(b, '#b0b0b0', 0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { const x = r() * 512, y = r() * 512, q = 1 + r() * r() * 9, v = r() < 0.5; dot(g, v ? 'rgba(70,60,66,.14)' : 'rgba(255,250,240,.2)', x, y, q, q * 0.6); dot(b, v ? 'rgba(60,60,60,.3)' : 'rgba(255,255,255,.3)', x, y, q, q * 0.6); }
  const line = (c, col, w, x, y, dx, dy, n, j) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y); for (let i = 1; i <= n; i++) c.lineTo(x + dx * i + (r() - 0.5) * j, y + dy * i + (r() - 0.5) * j); c.stroke(); };
  if (flat) for (let i = 0; i < 40; i++) { let x = r() * 512, y = r() * 512, a = r() * 6.28; const q = [[x, y]]; for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 18; y += Math.sin(a) * 18; q.push([x, y]); }
    for (const [c, col, w] of [[g, 'rgba(36,26,34,.28)', 1 + r() * 2], [b, '#484848', 4 + r() * 6]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); q.forEach(([u, v]) => c.lineTo(u, v)); c.stroke(); } }
  else for (let y = 26; y < 500; y += 34 + r() * 40) { const s = r() * 1e6 | 0; line(g, 'rgba(48,36,44,.6)', 4, 0, y, 64, 0, 8, 14); line(b, '#303030', 8, 0, y + (s % 3), 64, 0, 8, 14); line(g, 'rgba(255,240,220,.4)', 3, 0, y + 8, 64, 0, 8, 12); }
  for (let i = 0; i < (flat ? 0 : 26); i++) { const x = r() * 512, y = r() * 480, dx = (r() - 0.5) * 16, dy = 8 + r() * 14; line(g, 'rgba(36,26,34,.75)', 1.5 + r() * 3, x, y, dx, dy, 6, 16); line(b, '#1c1c1c', 3 + r() * 4, x, y, dx, dy, 6, 16); }
});
function boulder(g, x, z, rad, top, seed, squash = 1) {
  const r = rng(seed), ph = [r() * 9, r() * 9, r() * 9, r() * 9], N = 28, H = top + 1.5, mid = (top - 1.5) / 2;
  const shape = (a, y) => 1 + 0.15 * Math.sin(a * 3 + ph[0] + y * 0.7) + 0.09 * Math.sin(a * 7 + ph[1] - y * 1.9) + 0.05 * Math.sin(a * 13 + ph[3] + y * 4)
    + 0.07 * Math.tanh(4 * Math.sin(y * 4.6 + ph[2] + 0.6 * Math.sin(a * 2))) + 0.03 * Math.sin(a * 19 + y * 9);
  const c = new THREE.Color(), wet = new THREE.Color('#12161c'), damp = new THREE.Color('#4a4448'), dry = new THREE.Color('#988678'), band = new THREE.Color('#6c5a58'), moss = new THREE.Color('#5c7c40');
  // 側面と上面。角は縁だけに立てる
  const sheet = (rows, at, uvAt, flip) => {
    const pos = [], col = [], uv = [], idx = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) {
      const a = i / N * TAU, [q, y] = at(a, j / rows), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q * squash;
      pos.push(px, y, pz); uv.push(...uvAt(a, y, px, pz));
      c.copy(dry).lerp(band, 0.5 + 0.5 * Math.sin(y * 5 + Math.sin(a * 3) + ph[2])).lerp(damp, 1 - smooth(0.45, 1.0, y + 0.12 * Math.sin(a * 9))).lerp(wet, 1 - smooth(0.18, 0.5, y + 0.1 * Math.sin(a * 11 + ph[0])));
      if (flip) c.lerp(moss, smooth(-0.2, 0.9, Math.sin(px * 2.3 + pz * 1.7) + Math.sin(px * 0.9 - pz * 2.6)) * 0.7);
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i, q = p + N + 1; if (flip) idx.push(p, q, p + 1, p + 1, q, q + 1); else idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const M2 = (mats.boulder ||= [false, true].map((top) => {
      const p = rockPic(top); wetU.uBeamL = sea.uBeam;
      return lit(phys({ vertexColors: true, map: p.map, bumpMap: p.bump, bumpScale: 5, roughness: 0.68, metalness: 0.08 }), 'rock', 'uniform float uBeamL;',
        `roughnessFactor=mix(.14,roughnessFactor,smoothstep(.25,.65,vLc.y));
totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.58,.24)*exp(-length(vLc.xz-vec2(-41.6,-31.))*.24)*smoothstep(.1,1.6,vLc.y)*(.1+.45*uBeamL);`);
    }));
    mesh(g, geo, M2[+flip], 0, 0, 0, false);
  };
  const around = Math.round(rad * 2.4), lip = (a) => rad * 0.84 * shape(a, top);
  sheet(8, (a, t) => { const y = top - t * H, k = smooth(0, 0.12, t); return [rad * (0.84 + 0.36 * t) * (shape(a, top) * (1 - k) + shape(a, y) * k), y]; }, (a, y) => [a / TAU * around, y / 3], false);
  sheet(5, (a, t) => { const k = 1 - t, q = lip(a) * k, px = Math.cos(a) * q, pz = Math.sin(a) * q, n = Math.sin(px * 2.6 + ph[1]) * Math.sin(pz * 3.1 + ph[0]) + 0.6 * Math.sin((px - pz) * 4.7 + ph[2]); return [q + 0.001, top - (0.3 * Math.abs(n) - 0.12) * smooth(0, 0.2, t) - 0.01]; }, (a, y, px, pz) => [px / 3, pz / 3], true);
}
// 枝の先が垂れた段を重ねた松
function pineTier(rad, h, y, seg, shade, r) {
  const pos = [], col = [], idx = [], jag = Array.from({ length: seg }, (_, i) => (i % 2 ? 0.5 : 1) * (0.74 + r() * 0.48)), rings = 2, c = new THREE.Color();
  for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
    const k = j / rings, a = i / seg * TAU, q = rad * Math.pow(k, 0.85) * (1 + (jag[i] - 1) * k);
    pos.push(Math.cos(a) * q, y + h * (1 - k) - h * 0.34 * Math.pow(k, 4) * jag[i] + 0.06 * k, Math.sin(a) * q);
    c.set('#08201c').lerp(new THREE.Color(i % 2 ? '#2e5c44' : '#72a468'), smooth(0.4, 1, k)).multiplyScalar(shade); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function pineTree(g, x, y, z, s, turn) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.y = turn; g.add(q);
  cy(q, 0.08, 0.14, 0.7, P('#5a3c28', 0.9), 0, 0.3, 0, 8);
  const trees = mats.pineGeo ||= [3, 8, 21].map((seed) => { const r = rng(seed); return mergeGeometries([[0.86, 0.72, 0.38, 0.62], [0.74, 0.7, 0.76, 0.72], [0.6, 0.66, 1.14, 0.84], [0.45, 0.62, 1.52, 0.95], [0.29, 0.62, 1.9, 1.08]].map(([rad, h, at, shade], i) => pineTier(rad, h, at, 12, shade, r).rotateY(i * 0.7 + r()).translate((r() - 0.5) * 0.14, 0, (r() - 0.5) * 0.14))); });
  mats.leaf ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  mesh(q, trees[Math.floor(turn * 7) % 3], mats.leaf, 0, 0, 0, false);
}
// 色だけ違う小物を 1 つの形にまとめる
function one(parent, build) {
  // 影を落とさず、置いた場所ごとに分けて、画面の外では描かない
  const q = new THREE.Group(); build(q); q.updateMatrixWorld(true);
  const list = [];
  q.traverse((o) => { if (o.isMesh) {
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), n = geo.attributes.position.count, c = o.material.color, col = new Float32Array(n * 3);
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); list.push(geo);
  } });
  const out = mesh(parent, mergeGeometries(list), mats.plain ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide }), 0, 0, 0, false); out.userData.live = true; return out;
}
function pierGear(g, r) {
  const pile = K('wood', '#6a4c34'), plank = K('wood', '#c08a56'), rope = K('cloth', '#b89868'), iron = P('#3a3440', 0.4, { metalness: 0.7 });
  const floats = [P('#d85a30', 0.3), P('#2a9a98', 0.15, { metalness: 0.4 }), P('#e8dcc0', 0.45)], scales = P('#a8d8f0', 0.2, { metalness: 0.7, side: THREE.DoubleSide });
  const coil = (x, y, z, q) => { for (const [a, h] of [[1, 0.05], [0.78, 0.13], [0.56, 0.2]]) mesh(g, new THREE.TorusGeometry(q * a, 0.055, 4, 14), rope, x, y + h, z).rotation.x = Math.PI / 2; };
  const float = (x, y, z, q, i) => { ball(g, q, floats[i % 3], x, y, z, 9); mesh(g, new THREE.TorusGeometry(q * 1.02, 0.022, 4, 12), rope, x, y, z).rotation.y = Math.PI / 4; };
  const box = (x, y, z, ry) => {
    const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q);
    bx(q, 0.8, 0.05, 0.52, plank, 0, 0.03, 0); for (const s of [-1, 1]) { bx(q, 0.8, 0.22, 0.04, plank, 0, 0.15, s * 0.26); bx(q, 0.04, 0.22, 0.52, plank, s * 0.4, 0.15, 0); }
    for (let i = 0; i < 7; i++) { const f = ball(q, 0.07, scales, -0.27 + (i % 4) * 0.18, 0.12 + (i > 3) * 0.07, (i % 2 - 0.5) * 0.16 + (r() - 0.5) * 0.08, 6); f.scale.set(2.2, 0.7, 1); f.rotation.y = (r() - 0.5) * 0.8; bx(q, 0.07, 0.02, 0.12, scales, f.position.x - 0.17, f.position.y, f.position.z).rotation.y = f.rotation.y; }
  };
  // たるんだ網: 上の縁 a-b から垂らす
  const net = (a, b, drop, out) => {
    const n = 7, m = 3, at = (i, j) => { const u = i / n, v = j / m; return a.clone().lerp(b, u).add(V3(out.x * v, -drop * v * (0.75 + 0.25 * Math.sin(u * 9)) - 0.12 * Math.sin(u * Math.PI) * (1 - v), out.z * v)); };
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { if (i < n) beam(g, at(i, j), at(i + 1, Math.min(m, j + 1)), 0.014, rope, 3); if (i > 0) beam(g, at(i, j), at(i - 1, Math.min(m, j + 1)), 0.014, rope, 3); }
    beam(g, a, b, 0.035, rope, 5); for (let i = 1; i < n; i += 2) { const p = at(i, m); ball(g, 0.075, floats[i % 3], p.x, p.y, p.z, 6); }
  };
  // 奥と右の、道の外の板の棚
  for (let x = -28.7; x < -22; x += 0.42) bx(g, 0.39, 0.12, 1.25, pile, x, 1.14, -30.82);
  for (let z = -30.0; z < -26.2; z += 0.42) bx(g, 0.95, 0.12, 0.39, pile, -22.42, 1.02, z);
  for (const [x, z] of [[-28.5, -31.3], [-25.4, -31.3], [-22.15, -31.3], [-22.05, -28], [-22.05, -26.3]]) { cy(g, 0.15, 0.18, 2.6, pile, x, 0.5, z, 8); cy(g, 0.19, 0.19, 0.1, iron, x, 1.82, z, 8); mesh(g, new THREE.TorusGeometry(0.19, 0.045, 4, 10), rope, x, 1.6, z).rotation.x = Math.PI / 2; }
  box(-28, 1.2, -30.75, 0.1); box(-27.05, 1.2, -30.85, -0.15); box(-27.55, 1.48, -30.8, 0.3);
  coil(-26, 1.2, -30.75, 0.34); barrel(g, -24.6, 1.2, -30.9, '#3a6c84'); barrel(g, -23.85, 1.2, -30.7, '#8a3830');
  float(-23.1, 1.42, -30.9, 0.22, 0); float(-22.7, 1.36, -30.55, 0.17, 1); float(-22.5, 1.38, -31.0, 0.18, 2);
  box(-22.4, 1.08, -29.4, 1.45); coil(-22.4, 1.08, -28.7, 0.3); float(-22.3, 1.28, -27.3, 0.2, 1); float(-22.55, 1.22, -26.85, 0.15, 0);
  net(V3(-22.05, 1.8, -28), V3(-22.05, 1.8, -26.3), 1.5, V3(0.35, 0, 0));
  net(V3(-28.9, 1.42, -24.86), V3(-27.2, 1.42, -24.86), 1.1, V3(0, 0, 0.3)); net(V3(-25.3, 1.42, -31.45), V3(-22.3, 1.62, -31.45), 1.2, V3(0, 0, -0.2));
  for (const [x, i] of [[-24.6, 0], [-24, 2], [-23.4, 1]]) { beam(g, V3(x, 1.4, -24.9), V3(x, 0.95 - (i % 2) * 0.12, -24.78), 0.018, rope, 4); float(x, 0.75 - (i % 2) * 0.12, -24.78, 0.2, i); }
  for (const x of [-26.9, -25.1]) { cy(g, 0.14, 0.18, 0.36, iron, x, 1.3, -24.72, 14); ball(g, 0.17, iron, x, 1.5, -24.72, 14).scale.y = 0.6; }
  gull(g, -28.5, 1.95, -31.3, 2.3, 0.9); gull(g, -22.05, 1.95, -26.3, -0.6, 0.85); gull(g, -25.4, 1.95, -31.3, 0.9, 0.8);
}
function openSea(g, anim, r) {
  const gear = one(g, (q) => pierGear(q, r));
  // 遠くからは見えない大きさ
  anim.push((t, w) => { gear.visible = Math.hypot(w.ball.x + 26, w.ball.z + 28) < 30; });
  const fish = new THREE.ConeGeometry(0.12, 0.7, 6); fish.rotateZ(-Math.PI / 2);
  const wing = new THREE.BufferGeometry().setFromPoints([V3(0.1, 0, 0), V3(-0.25, 0.04, 0.55), V3(-0.2, 0, 0), V3(0.1, 0, 0), V3(-0.2, 0, 0), V3(-0.25, 0.04, -0.55)]); wing.computeVertexNormals();
  const silver = P('#a8d8f0', 0.2, { metalness: 0.7, side: THREE.DoubleSide }), school = [], N = 18;
  const both = mergeGeometries([fish.toNonIndexed().deleteAttribute('uv'), wing]);
  const shoal = live(new THREE.InstancedMesh(both, silver, N)); shoal.frustumCulled = false; g.add(shoal);
  for (let i = 0; i < N; i++) school.push({ x: -31 - r() * 8, z: -7 + r() * 16, ph: r(), v: 0.22 + r() * 0.1, h: 1.6 + r() * 2 });
  const o = new THREE.Object3D();
  anim.push((t) => { school.forEach((f, i) => { const k = (t * f.v + f.ph) % 1, on = k < 0.62, u = k / 0.62; o.position.set(f.x + u * 3, on ? Math.sin(u * Math.PI) * f.h * 2 : -5, f.z - u * 5); o.rotation.set(0, 1.03, Math.cos(u * Math.PI) * 0.8); o.scale.setScalar(on ? 2 : 0); o.updateMatrix(); shoal.setMatrixAt(i, o.matrix); }); shoal.instanceMatrix.needsUpdate = true; });
  // 島
  for (const q of ROCKS) boulder(g, ...q);
  const grass = P('#4a7a48', 0.95);
  const lawn = new THREE.CylinderGeometry(4.1, 4.4, 0.36, 56, 1), lp = lawn.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.09 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 11) + 0.03 * Math.sin(a * 23); if (x || z) lp.setXYZ(i, x * k, lp.getY(i), z * k); }
  lawn.computeVertexNormals(); mesh(g, lawn, grass, -45, 3.42, -36);
  one(g, (q) => { for (let i = 0; i < 22; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 3.7; const m = ball(q, 0.3 + r() * 0.55, P(pick(r, ['#3a6840', '#5c8c48', '#6c7c40', '#33583c']), 0.95), -45 + Math.cos(a) * d, 3.56, -36 + Math.sin(a) * d, 6); m.scale.y = 0.14; } });
  // 裾の転石と草むら
  for (let i = 0; i < 46; i++) { const [x, z, rad] = pick(r, [[-41, -29.5, 3.5], [-35, -28.5, 2.6], [-31, -28.6, 2.3], [-45, -36, 6], [-37, -36, 4.2], [-52, -30, 3.6]]), a = r() * TAU, s = 0.25 + r() * r() * 0.8;
    const m = mesh(g, mats.pebble ||= (() => { const q = new THREE.IcosahedronGeometry(1, 1), a = q.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j), y = a.getY(j), z = a.getZ(j), k = 1 + 0.22 * Math.sin(x * 4 + y * 3) * Math.sin(z * 5 - y * 2) + 0.12 * Math.sin(x * 9 + z * 7); a.setXYZ(j, x * k, y * k, z * k); } q.computeVertexNormals(); return q; })(), P(pick(r, ['#3c3840', '#544842', '#2c3038']), 0.4), x + Math.cos(a) * rad, 0.05, z + Math.sin(a) * rad); m.scale.set(s, s * 0.6, s * 0.8); m.rotation.set(r() * 3, r() * 3, r() * 3); }
  for (let i = 0; i < 70; i++) { const x = -48.5 + r() * 7, z = -39.5 + r() * 7; if ((x + 45) ** 2 + (z + 36) ** 2 < 15) { const m = mesh(g, mats.tuft ||= new THREE.ConeGeometry(0.1, 0.34, 4), P(pick(r, ['#6a9a4c', '#88ac50', '#4a7a48']), 0.9), x, 3.72, z); m.rotation.z = (r() - 0.5) * 0.7; } }
  // 桟橋の杭
  for (let x = -28.6; x < -23; x += 1.8) for (const z of [-29.6, -27.4, -25.3]) { cy(g, 0.17, 0.2, 2.4, K('wood', '#6a4c34'), x, 0.2, z, 12); mesh(g, new THREE.TorusGeometry(0.2, 0.035, 6, 14), K('cloth', '#b89868'), x, 0.75, z).rotation.x = Math.PI / 2; }
  // 家と木
  for (const [x, z, y, ry, roof] of [[-47.5, -34, 3.4, 0.5, '#b04838'], [-44, -38.5, 3.4, 0.3, '#3a6c84'], [-37, -37, 2, 0.2, '#b06838']]) {
    const q = new THREE.Group(); q.position.set(x, y - 0.7, z); g.add(q); const h = house(q, 0, 0, 2, 1.5, 1.6, ry, roof, r); h.scale.setScalar(0.92);
  }
  for (let i = 0; i < 22; i++) { const x = -52 + r() * 15, z = -41 + r() * 7, s = 0.6 + r() * 0.7; pineTree(g, x, 3.3, z, s, r() * TAU); }
  // 灯台: 白い塗り壁に青緑の帯
  const white = K('plaster', '#f4ece0'), teal = K('glaze', '#1f7a80', { rough: 0.4 }), brass = K('brass', '#d8a450', { metalness: 0.85, roughness: 0.3 }), stone = K('stone', '#b8a898');
  const cx = -41.6, cz = -31;
  [[0, 2.2, 2.05, 1.9, white], [2.2, 3.7, 1.9, 1.8, teal], [3.7, 5.5, 1.8, 1.66, white], [5.5, 7, 1.66, 1.56, teal], [7, 8.55, 1.56, 1.45, white]].forEach(([a, b, ra, rb, m]) => { cy(g, rb, ra, b - a, m, cx, (a + b) / 2, cz, 40); mesh(g, new THREE.TorusGeometry(ra + 0.02, 0.06, 6, 40), stone, cx, a + 0.04, cz).rotation.x = Math.PI / 2; });
  rb(g, 3.5, 0.2, 3.5, stone, -41.5, 8.52, -31.5, 0.08); bx(g, 3.3, 0.4, 3.3, teal, -41.5, 8.76, -31.5);
  for (let a = 0; a < TAU; a += TAU / 16) beam(g, V3(cx + Math.cos(a) * 1.5, 7.9, cz + Math.sin(a) * 1.5), V3(cx + Math.cos(a) * 1.9, 8.5, cz + Math.sin(a) * 1.9), 0.05, stone, 6);
  for (const [y, rad] of [[1.6, 2], [4.6, 1.76], [6.2, 1.61]]) { const q = new THREE.Group(); q.position.set(cx + rad * 0.7, y, cz + rad * 0.7); q.rotation.y = Math.PI / 4; g.add(q); windowAt(q, 0, 0, 0, 0.42, 0.62, Math.floor(r() * 4), teal, stone); }
  // 灯台の子ども
  const kid = person(g, -42.4, 9, -29.6, 0.9, { size: 0.82, coat: '#e8a828', hair: '#201008' });
  live(kid.p);
  anim.push((t, w) => { kid.arms[1].rotation.z = w.done ? 2.6 + Math.sin(t * 7) * 0.3 : 0.4; kid.arms[0].rotation.z = w.done ? -2.6 - Math.sin(t * 7) * 0.3 : -0.25; kid.p.position.y = 9 + (w.done ? Math.abs(Math.sin(t * 4)) * 0.2 : 0); });
  // ともった後の屋根とレンズ
  const roof = live(new THREE.Group()); g.add(roof);
  for (const [dx, dz] of [[-1.3, -1.6], [1.3, -1.6], [-1.3, 1.6], [1.3, 1.6]]) cy(roof, 0.07, 0.07, 2.6, brass, -41.5 + dx * 0.95, 1.3, -31 + dz * 0.95, 8);
  mesh(roof, new THREE.ConeGeometry(2.3, 1.5, 12), P('#c84838', 0.4), -41.5, 3.35, -31); ball(roof, 0.22, brass, -41.5, 4.3, -31);
  for (const y of [0.5, 1.2, 1.9]) mesh(roof, new THREE.TorusGeometry(0.95 - Math.abs(y - 1.2) * 0.3, 0.05, 6, 28), glowM('#fff0b0', 1.6), -42, y, -31).rotation.x = Math.PI / 2;
  // 光の帯
  const beamM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: sea.uT },
    vertexShader: 'varying float l,f;varying vec3 q;void main(){q=position;l=position.x/60.;vec4 m=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float k,t;varying float l,f;varying vec3 q;void main(){float n=sin(q.x*.7-t*1.3+sin(q.y*2.1))*sin(q.z*2.3+q.x*.23-t*.6);gl_FragColor=vec4(vec3(1.,.86,.5)*k*(1.-l)*(1.-l)*(.5+.22*n)*(.4+.6*f*f)*2.,1.);}',
  });
  const cone = new THREE.CylinderGeometry(3.4, 0.4, 60, 20, 6, true); cone.rotateZ(-Math.PI / 2); cone.translate(30, 0, 0);
  const lights = live(new THREE.Group()); lights.position.set(-41.5, 10.6, -31); g.add(lights);
  lights.add(fx(new THREE.Mesh(cone, beamM))); const glow = live(fx(ball(lights, 0.55, glowM('#fff0b8', 4), 0, 0, 0)));
  const mist = []; for (let i = 0; i < 5; i++) { const d = 5 + i * 7.6, s = fx(halo(lights, d, -d * 0.04, 0, 3.5 + d * 0.22, '#ffe0a0', 0.13)); s.material = mats.mist ||= new THREE.SpriteMaterial({ map: radial(), color: '#ffe0a0', opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }); mist.push(s); }
  const spill = new THREE.PointLight('#ffd880', 0, 30, 1.4); spill.position.set(-39.5, 10.5, -29); g.add(spill);
  // 沖の船。灯に汽笛と灯で答える
  const ferry = live(new THREE.Group()); ferry.position.set(-66, 0, -34); ferry.rotation.y = 1.2; ferry.scale.setScalar(1.3); g.add(ferry);
  { const s = new THREE.Shape(); s.moveTo(-4.3, -1.2); s.lineTo(2.6, -1.25); s.quadraticCurveTo(4.6, -0.9, 5.3, 0); s.quadraticCurveTo(4.6, 0.9, 2.6, 1.25); s.lineTo(-4.3, 1.2); s.quadraticCurveTo(-5, 0, -4.3, -1.2);
    for (const [y, depth, k, m] of [[0, 0.5, 0.96, steelM('ferryr', '#8a2c24')], [0.5, 0.8, 1, steelM('ferryb', '#243a5c')], [1.34, 0.08, 1.02, P('#e8e4d8', 0.5)]]) { const q = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.1, bevelSegments: 2 }); q.rotateX(-Math.PI / 2); q.scale(k, 1, k); mesh(ferry, q, m, 0, y, 0); }
    const cabin = steelM('ferryw', '#e8e4d8', { metalness: 0.15 }); wuv(rb(ferry, 5, 0.8, 2, cabin, -1, 1.85, 0, 0.3), 0.3); wuv(rb(ferry, 3, 0.7, 1.6, cabin, -1.4, 2.55, 0, 0.28), 0.3);
    for (let x = -3.2; x < 1.4; x += 0.6) for (const z of [-1.01, 1.01]) bx(ferry, 0.26, 0.26, 0.03, glowM('#ffd890', 1.4), x, 1.9, z, false);
    cy(ferry, 0.42, 0.5, 1.4, P('#e8a838', 0.5), -1.6, 3.5, 0, 24); cy(ferry, 0.45, 0.45, 0.3, P('#1c2430', 0.5), -1.6, 4.1, 0, 24);
    beam(ferry, V3(2.6, 1.4, 0), V3(2.6, 3.8, 0), 0.05, P('#e8e4d8', 0.5), 8); rails(ferry, V3(-4, 1.42, 1.15), V3(2.4, 1.42, 1.15), P('#e8e4d8', 0.5), 0.45); }
  const ports = [0, 1].map(() => live(new THREE.Group())); ferry.add(...ports); for (let i = 0; i < 11; i++) for (const s of [1.32, -1.32]) fx(bx(ports[i % 2], 0.3, 0.3, 0.04, glowM('#ffd890', 2), -4 + i * 0.8, 0.9, s, false)); ports.forEach(bake);
  const steam = []; for (let i = 0; i < 7; i++) steam.push(live(fx(ball(ferry, 0.5, mats.steam ||= new THREE.MeshBasicMaterial({ color: '#c8d0e8', transparent: true, opacity: 0.45, depthWrite: false }), -1.6, 4.2, 0, 10))));
  let done = -1;
  anim.push((t, w) => {
    if (!w.done) done = -1; else if (done < 0) done = t;
    const u = done < 0 ? 0 : t - done, on = done < 0 ? 0 : smooth(0, 1.2, u);
    roof.visible = done >= 0; roof.position.y = 9 + (1 - smooth(0, 1.4, u)) * 7;
    beamM.uniforms.k.value = on; glow.visible = on > 0; glow.scale.setScalar(on * (1 + Math.sin(t * 5) * 0.05)); spill.intensity = on * 60; lights.rotation.y = -u * 0.85 + 2.6;
    mist.forEach((s) => { s.visible = on > 0.5; }); sea.uBeam.value = on; sea.uBeamD.value.set(Math.cos(lights.rotation.y), -Math.sin(lights.rotation.y));
    steam.forEach((s, i) => { const k = (u * 0.5 + i / 7) % 1; s.visible = u > 2; s.position.set(-1.6 - k * 2.4, 4.1 + k * 3, 0); s.scale.setScalar(0.4 + k * 1.6); });
    ports.forEach((p, i) => { p.visible = u < 2 || Math.sin(u * 6 - i * Math.PI) > -0.6; });
  });
}

// 主役の一枚のための、へさきと山積みの荷。小舟に乗ってからだけ現れる
// h: 喫水から甲板まで、u: 左右。丸い舳先が上ほど前へ張り出し、舷は上で開く
function bowAt(u, h, out = 0) {
  const a = Math.abs(u), w = 4.3 + 1.5 * h + 5.2 * h * h * h, tip = 1.1 + 2.7 * h * h;
  return V3(-26 + Math.sign(u) * Math.pow(a, 0.82) * w, -0.6 + h * 8.9 + 0.75 * Math.pow(h, 4) * (1 - a * a), -9.2 - tip * (1 - Math.pow(a, 1.7)) + 5.5 * Math.pow(a, 2.4) - out * (1 - 0.6 * a));
}
function bowPic() {
  return paint(2048, 1024, 71, (g, b, r) => {
    const Y = (h) => (1 - h) * 1024, X = (u) => (1 - u) / 2 * 2048, band = (c, h0, h1) => rect(g, c, 0, Y(h1), 2048, Y(h0) - Y(h1));
    const q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, '#4c88c4'); q.addColorStop(0.55, '#2c5c94'); q.addColorStop(1, '#1c3c66'); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024);
    rect(b, '#808080', 0, 0, 2048, 1024);
    band('#b83a2a', 0, 0.245); band('#e8e2d0', 0.245, 0.272); band('#e8e2d0', 0.925, 1); band('#c89c4c', 0.905, 0.925);
    // 外板の継ぎ目とびょう
    for (let row = 0; row < 10; row++) {
      const y = Y((row + 1) / 10.4);
      for (let x = (row % 2) * 140 + r() * 40; x < 2048; x += 290) {
        rect(g, `rgba(${r() < 0.5 ? '255,255,255' : '0,0,20'},${0.03 + r() * 0.08})`, x, y, 290, 98);
        rect(g, 'rgba(5,10,25,.55)', x, y, 4, 98); rect(g, 'rgba(255,255,255,.28)', x + 4, y, 2, 98); rect(b, '#202020', x, y, 5, 98);
        for (let k = 12; k < 98; k += 17) { dot(g, 'rgba(10,15,30,.5)', x + 17, y + k + 1.5, 4); dot(g, 'rgba(255,255,255,.4)', x + 16, y + k, 3); dot(b, '#ffffff', x + 16, y + k, 5); }
      }
      rect(g, 'rgba(5,10,25,.6)', 0, y, 2048, 4); rect(g, 'rgba(255,255,255,.3)', 0, y + 4, 2048, 3); rect(b, '#101010', 0, y, 2048, 6); rect(b, '#d0d0d0', 0, y + 6, 2048, 8);
      for (let x = 6; x < 2048; x += 21) { dot(g, 'rgba(10,15,30,.45)', x + 1, y + 17, 4); dot(g, 'rgba(255,255,255,.38)', x, y + 15.5, 3); dot(b, '#ffffff', x, y + 16, 5); }
    }
    // さび。錨の穴と排水口から垂れる
    for (const u of [-0.34, 0.34]) { for (let i = 0; i < 16; i++) drip(g, r, X(u) + (r() - 0.5) * 90, Y(0.66) + 20 + r() * 40, 90 + r() * 330, 2 + r() * 8, 0.5 + r() * 0.4); }
    for (let i = 0; i < 26; i++) { const x = r() * 2048, y = Y(0.895); rect(g, '#10141c', x - 9, y - 4, 18, 9); drip(g, r, x, y + 4, 40 + r() * 200, 2 + r() * 4, 0.4 + r() * 0.4); }
    for (let i = 0; i < 130; i++) drip(g, r, r() * 2048, Y(Math.floor(r() * 9 + 1) / 10.4) + 4, 14 + r() * 70, 1.5 + r() * 3, 0.3 + r() * 0.45);
    for (let i = 0; i < 1400; i++) dot(g, pick(r, ['rgba(150,80,30,.45)', 'rgba(20,20,40,.25)', 'rgba(230,236,246,.22)']), r() * 2048, r() * 1024, 1 + r() * r() * 9, 1 + r() * 3);
    // 水線の汚れと藻
    for (let x = 0; x < 2048; x += 7) { const hh = 0.075 + Math.sin(x * 0.021) * 0.012 + r() * 0.025; rect(g, 'rgba(36,58,40,.75)', x, Y(hh), 8, hh * 1024); rect(g, 'rgba(214,206,176,.5)', x, Y(hh) - 5 - r() * 6, 8, 3 + r() * 4); }
    for (let i = 0; i < 240; i++) dot(g, 'rgba(200,190,160,.7)', r() * 2048, Y(r() * 0.09), 2 + r() * 4);
    // 喫水の目盛りと船の名
    g.fillStyle = '#f0ead8'; g.textAlign = 'center';
    g.font = 'bold 30px sans-serif'; for (const u of [0.02, -0.6, 0.6]) for (let i = 2; i <= 8; i++) { g.fillText(String(i), X(u), Y(i * 0.028) + 10); rect(g, '#f0ead8', X(u) + 16, Y(i * 0.028), 18, 5); }
  });
}
// 鎖。向きを一つおきに変えた輪を並べる
function chain(g, a, b, sag, mat, size = 0.17) {
  const len = a.distanceTo(b), n = Math.ceil(len / (size * 1.45)), ring = new THREE.TorusGeometry(size, size * 0.27, 4, 9);
  ring.scale(1, 0.72, 1);
  const at = (t) => a.clone().lerp(b, t).add(V3(0, -Math.sin(t * Math.PI) * sag, 0));
  for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), d = at((i + 1) / n).sub(at(i / n)).normalize(), m = mesh(g, ring, mat, p.x, p.y, p.z); m.quaternion.setFromUnitVectors(V3(1, 0, 0), d); m.rotateX(i % 2 * Math.PI / 2); }
}
// かもめ。翼は羽ばたくときだけ動く
function gull(g, x, y, z, ry, s = 1) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; q.scale.setScalar(s); g.add(q);
  const white = P('#f4f2ea', 0.7), grey = P('#8c98ac', 0.7), yellow = P('#f0a828', 0.5);
  ball(q, 0.22, white, 0, 0, 0, 16).scale.set(0.8, 0.8, 1.6); ball(q, 0.13, white, 0, 0.16, 0.3, 14); mesh(q, new THREE.ConeGeometry(0.045, 0.17, 10), yellow, 0, 0.14, 0.47).rotation.x = Math.PI / 2; for (const d of [-0.07, 0.07]) ball(q, 0.022, P('#14141c', 0.3), d, 0.2, 0.39, 8);
  mesh(q, new THREE.ConeGeometry(0.11, 0.34, 8), grey, 0, 0.02, -0.48).rotation.x = -Math.PI / 2;
  const wings = [-1, 1].map((d) => {
    const w = live(new THREE.Group()); w.position.set(d * 0.13, 0.05, 0); q.add(w);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.14); sh.quadraticCurveTo(0.45, 0.26, 0.95, -0.08); sh.quadraticCurveTo(0.45, -0.04, 0, -0.18); sh.closePath();
    const m = mesh(w, new THREE.ShapeGeometry(sh, 8), mats.wing ||= new THREE.MeshStandardMaterial({ color: '#c8ced8', roughness: 0.8, side: THREE.DoubleSide }), 0, 0, 0); m.rotation.x = Math.PI / 2; m.scale.x = d;
    return w;
  });
  return { q, wings, flap: (a) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * a; }) };
}
function bow(g, anim, r, world) {
  const hero = live(new THREE.Group()); g.add(hero);
  const surf = (nu, nv, at) => {
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const q = at(uv.getX(i), uv.getY(i)); p.setXYZ(i, q.x, q.y, q.z); }
    geo.computeVertexNormals(); return geo;
  };
  const pic = bowPic();
  mesh(hero, surf(96, 40, (a, b) => bowAt(1 - 2 * a, b)), ripple(phys({ map: pic.map, bumpMap: pic.bump, bumpScale: 5, roughness: 0.4, metalness: 0.3, emissive: '#ffffff', emissiveMap: pic.map, emissiveIntensity: 0.1, side: THREE.DoubleSide }), 3.2), 0, 0, 0, false);
  const white = P('#f0ead8', 0.5), iron = K('brass', '#2a2e3a', { roughness: 0.42, metalness: 0.8, wear: 1.8 }), gold = K('brass', '#c8a060', { metalness: 0.85, roughness: 0.3 });
  // 小舟へ降りる張り出し甲板の腰: 塗りの鏡板、金の見切り、舵の飾り、下の腕木
  const skirt = K('glaze', '#24466e', { rough: 0.42 });
  for (const x of [-28, -26, -24]) { rb(g, 1.9, 0.62, 0.1, skirt, x, 7.6, -13.04, 0.05); rb(g, 1.55, 0.36, 0.06, K('glaze', '#2a9a98', { rough: 0.45 }), x, 7.6, -13.11, 0.06); for (const d of [-0.66, 0.66]) ball(g, 0.075, gold, x + d, 7.6, -13.15, 10); }
  for (const y of [7.22, 7.96]) beam(g, V3(-29.05, y, -13.08), V3(-22.95, y, -13.08), 0.085, gold, 12);
  const plate = paint(1024, 184, 73, (q) => {
    rect(q, '#c8a060', 0, 0, 1024, 184); rect(q, '#10182c', 10, 10, 1004, 164); rect(q, '#e0c080', 22, 22, 980, 4); rect(q, '#e0c080', 22, 158, 980, 4);
    q.fillStyle = '#fff4d8'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 120px "Hiragino Mincho ProN", serif'; q.fillText('せ か い 丸', 512, 96);
    for (const x of [90, 934]) { dot(q, '#c8a060', x, 92, 26); dot(q, '#10182c', x, 92, 17); dot(q, '#c8a060', x, 92, 8); }
  });
  mesh(hero, new THREE.PlaneGeometry(5.3, 0.95), phys({ map: plate.map, roughness: 0.45, emissive: '#ffffff', emissiveMap: plate.map, emissiveIntensity: 0.32 }), -26, 7.6, -13.21, false).rotation.y = Math.PI;
  for (const x of [-28.8, -27, -25, -23.2]) { const c = new THREE.QuadraticBezierCurve3(V3(x, 7.15, -12.85), V3(x, 6.0, -12.3), V3(x, 5.7, -10.2)); mesh(g, new THREE.TubeGeometry(c, 16, 0.11, 8), iron, 0, 0, 0); beam(g, V3(x, 7.2, -12.85), V3(x, 7.2, -10.2), 0.09, iron, 8); }
  // 張り出した帯と舳先の芯
  const strake = (h, rad, mat, out = 0.04) => mesh(hero, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => bowAt(i / 16 - 1, h, out))), 96, rad, 10), mat, 0, 0, 0, false);
  strake(0.255, 0.09, white); strake(0.915, 0.12, iron, 0.08); strake(1, 0.17, gold, 0.06);
  mesh(hero, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => bowAt(0, i / 16, 0.02))), 48, 0.1, 10), iron, 0, 0, 0, false);
  // 水面に突き出た球状の舳先
  ball(hero, 1, steelM('red', '#b4382a'), -26, -0.05, -10.7, 48).scale.set(1.05, 0.95, 2.1);
  // 丸窓
  const pane = paneM(0);
  for (const u of [-0.9, -0.76, -0.62, -0.48, -0.2, -0.09, 0.09, 0.2, 0.48, 0.62, 0.76, 0.9]) {
    const p = bowAt(u, 0.83, 0.05), n = bowAt(u + 0.01, 0.83).sub(bowAt(u - 0.01, 0.83)).cross(bowAt(u, 0.84).sub(bowAt(u, 0.82))).normalize(); if (n.z > 0) n.negate();
    const q = new THREE.Group(); q.position.copy(p).addScaledVector(n, 0.02); q.quaternion.setFromUnitVectors(V3(0, 0, 1), n); hero.add(q);
    mesh(q, new THREE.CircleGeometry(0.17, 24), pane, 0, 0, 0.02, false); mesh(q, new THREE.TorusGeometry(0.22, 0.065, 6, 18), gold, 0, 0, 0.04, false);
  }
  // 錨の穴、錨、鎖
  for (const u of [-0.34, 0.34]) {
    const p = bowAt(u, 0.66, 0.1), rim = mesh(hero, new THREE.TorusGeometry(0.5, 0.17, 6, 18), iron, p.x, p.y, p.z); rim.rotation.y = -u * 0.9;
    const hole = mesh(hero, new THREE.CircleGeometry(0.5, 32), P('#06070c', 1), p.x, p.y, p.z + 0.04); hole.rotation.y = -u * 0.9 + Math.PI;
    const a = new THREE.Group(); a.position.copy(bowAt(u, 0.42, 0.55)); a.rotation.y = -u * 0.9; hero.add(a);
    rb(a, 0.3, 2.1, 0.3, iron, 0, 0.35, 0, 0.1); mesh(a, new THREE.TorusGeometry(0.26, 0.085, 6, 18), iron, 0, 1.6, 0);
    rb(a, 0.95, 0.5, 0.55, iron, 0, -0.8, 0, 0.18);
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(0, -0.25); sh.quadraticCurveTo(s * 1.0, -0.3, s * 1.2, 0.35); sh.lineTo(s * 1.42, 1.05); sh.lineTo(s * 0.72, 0.52); sh.quadraticCurveTo(s * 0.7, 0.2, 0, 0.16); sh.closePath();
      mesh(a, new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }), iron, s * 0.15, -0.82, -0.08);
    }
    beam(a, V3(-0.55, 1.05, 0), V3(0.55, 1.05, 0), 0.075, iron, 12);
    chain(hero, p.clone().add(V3(0, -0.1, -0.1)), a.position.clone().add(V3(0, 1.75, 0)), 0.1, iron);
    chain(hero, p.clone().add(V3(Math.sign(u) * 0.3, 0, -0.15)), V3(p.x + Math.sign(u) * 3.2, -0.3, p.z - 2.6), 0.9, iron, 0.2);
  }
  // 舳先の手すりと、身を乗り出す船乗り、かもめ
  for (let i = 0; i < 32; i++) { const a = bowAt(i / 16 - 1, 1, 0.02), b = bowAt((i + 1) / 16 - 1, 1, 0.02), up = V3(0, 0.62, 0); beam(hero, a, a.clone().add(up), 0.032, white, 6); beam(hero, a.clone().add(up), b.clone().add(up), 0.04, white, 6); beam(hero, a.clone().add(V3(0, 0.34, 0)), b.clone().add(V3(0, 0.34, 0)), 0.02, white, 5); }
  const sailors = [[-0.16, '#d8442c', '#35528a'], [0.52, '#35528a', '#f0ece0']].map(([u, coat, hat]) => { const p = bowAt(u, 1, -0.35), q = person(hero, p.x, p.y - 0.12, p.z, Math.PI, { size: 0.62, coat, hat }); return q; });
  anim.push((t) => { sailors[0].arms[1].rotation.z = 2.4 + Math.sin(t * 4) * 0.35; });
  for (const [u, ry] of [[-0.62, 2.4], [0.04, 3.4], [0.3, 2.9], [0.8, 3.8]]) { const p = bowAt(u, 1, 0.02), q = gull(hero, p.x, p.y + 0.8, p.z, ry, 0.75); q.flap(-1.15); }
  const flock = [0, 1, 2, 3, 4].map((i) => gull(hero, -26, 9, -16, 0, 0.8 + i * 0.05));
  anim.push((t) => flock.forEach((k, i) => { const a = t * (0.35 + i * 0.04) + i * 1.3; k.q.position.set(-26 + Math.cos(a) * (5 + i * 1.5), 6.5 + i * 1.2 + Math.sin(a * 2) * 0.5, -14.5 + Math.sin(a) * 2.2); k.q.rotation.y = -a; k.flap(Math.sin(t * 6 + i) * 0.5); }));
  // 水面の影と映り込み
  shadow(hero, -26, 0.03, -11.5, 4.5, 2.6);
  for (const u of [-0.76, -0.48, -0.2, 0.2, 0.48, 0.76]) { const p = bowAt(u, 0.1, 0.5); streak(hero, p.x, 0.05, p.z, 0.45, 5, '#ffb060', 0.35, 2.85); }
  const c = containers(hero);
  for (let tier = 0; tier < 6; tier++) {
    const n = 8 - tier;
    for (let i = 0; i < n; i++) {
      const x = -26 + (i - (n - 1) / 2) * 2.45 + (r() - 0.5) * 0.3;
      c.add(x, 8.3 + tier * 1.42, -7.4 + tier * 0.25, CRATE[Math.floor(r() * 8)], 2.3, true, r() < 0.5 ? Math.floor(r() * 5) : -1, -1);
    }
  }
  c.done();
  beam(hero, V3(-26, 8.3, -12), V3(-26, 16.5, -12), 0.11, white, 12); fx(ball(hero, 0.24, glowM('#fff0c0', 3), -26, 16.7, -12)); halo(hero, -26, 16.7, -12, 2.4, '#ffd890', 0.5);
  beam(hero, V3(-27.1, 15, -12), V3(-24.9, 15, -12), 0.05, white, 8);
  for (const s of [-1, 1]) {
    beam(hero, V3(-26, 16.4, -12), bowAt(s, 1).add(V3(0, 0.62, 0)), 0.025, iron, 4);
    for (let i = 1; i < 9; i++) { const p = V3(-26, 16.4, -12).lerp(bowAt(s, 1).add(V3(0, 0.62, 0)), i / 9), f = mesh(hero, new THREE.ConeGeometry(0.2, 0.45, 3), P(['#d8442c', '#f0c040', '#40a080', '#f4ecd8'][i % 4], 0.8), p.x, p.y - 0.24, p.z); f.rotation.x = Math.PI; f.scale.z = 0.15; }
    const q = bowAt(s * 0.93, 1, 0.25); fx(ball(hero, 0.18, glowM(s > 0 ? '#60ff90' : '#ff5040', 2.6), q.x, q.y + 0.5, q.z)); halo(hero, q.x, q.y + 0.5, q.z, 1.6, s > 0 ? '#40ff80' : '#ff4030', 0.45);
  }
  const m = world.movers.find((q) => q.skin === 'boat');
  anim.push((t, w) => { hero.visible = w.ball.z < -15.2 && w.ball.z > -25.8 && m.pz < -15; sea.uBow.value = hero.visible ? 1 : 0; });
}

// ---- 動くもの ----
function carrier(m, kit) {
  const o = new THREE.Group(), body = live(new THREE.Group()); o.add(body);
  const skin = m.skin, wood = K('wood', '#c08a56'), brass = P('#e0a850', 0.25, { metalness: 0.9 });
  const rim = skin === 'piston' ? P('#c8c8d0', 0.25, { metalness: 0.9 }) : skin === 'lantern' ? brass : skin === 'boat' ? P('#f0ead8', 0.5) : P('#e8b838', 0.5);
  bx(body, 1.9, 0.16, 1.9, skin === 'piston' ? M('pist', { color: '#d8d0c8', map: T('iron'), metalness: 0.5, roughness: 0.4 }) : wood, 0, -0.08, 0);
  const doors = {};
  for (const [k, x, z, w, d] of [['n', 0, -0.92, 1.9, 0.1], ['s', 0, 0.92, 1.9, 0.1], ['w', -0.92, 0, 0.1, 1.9], ['e', 0.92, 0, 0.1, 1.9]]) {
    const q = live(new THREE.Group()); body.add(q); bx(q, w, 0.1, d, rim, x, 0.44, z);
    for (const s of [-0.85, 0, 0.85]) bx(q, 0.09, 0.44, 0.09, rim, x + (w > d ? s : 0), 0.22, z + (w > d ? 0 : s));
    doors[k] = q;
  }
  if (skin === 'crane') {
    const rope = P('#3a3028', 0.9);
    for (const x of [-0.9, 0.9]) for (const z of [-0.9, 0.9]) beam(body, V3(x, 0.45, z), V3(0, 2.7, 0), 0.028, rope, 4);
    mesh(body, new THREE.TorusGeometry(0.2, 0.06, 6, 16), brass, 0, 2.75, 0);
    beam(body, V3(0, 2.7, 0), V3(0, 2.2, 0), 0.02, rope, 4); fx(ball(body, 0.13, glowM('#ffc868', 3.4), 0, 2.12, 0, 12)); pool(body, 0, 0.012, 0, 1.5, 1.5, '#ffd890', 0.75);
    const fade = spotTex('shaft', 8, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 8, 128); });
    fx(mesh(body, new THREE.CylinderGeometry(0.16, 1.25, 2.1, 24, 1, true), softM('#ffd890', 0.3, fade), 0, 1.07, 0, false));
  } else if (skin === 'piston') {
    cy(o, 0.55, 0.55, 6, P('#c8c8d0', 0.15, { metalness: 1 }), 0, -3.2, 0, 18); cy(o, 0.8, 0.8, 0.3, brass, 0, -0.3, 0, 18);
  } else if (skin === 'boat') {
    const sh = new THREE.Shape(); sh.moveTo(-1.15, 1.2); sh.lineTo(1.15, 1.2); sh.quadraticCurveTo(1.3, -0.9, 0, -2); sh.quadraticCurveTo(-1.3, -0.9, -1.15, 1.2);
    const hole = new THREE.Path(); hole.moveTo(-0.98, 0.98); hole.lineTo(-0.98, -0.98); hole.lineTo(0.98, -0.98); hole.lineTo(0.98, 0.98); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.75, bevelEnabled: false, curveSegments: 12 }); geo.rotateX(Math.PI / 2);
    mesh(body, geo, K('glaze', '#2a9a98', { rough: 0.4 }), 0, 0.12, 0);
    const low = new THREE.Shape(); low.moveTo(-1.05, 1.05); low.quadraticCurveTo(0, 1.3, 1.05, 1.05); low.quadraticCurveTo(1.15, -0.8, 0, -1.75); low.quadraticCurveTo(-1.15, -0.8, -1.05, 1.05);
    const keel = new THREE.ExtrudeGeometry(low, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.16, bevelOffset: -0.16, bevelSegments: 4, curveSegments: 16 }); keel.rotateX(Math.PI / 2); mesh(body, keel, K('glaze', '#b83a2c', { rough: 0.45 }), 0, -0.82, 0);
    const edge = [[-1.15, 1.2], [1.15, 1.2], [1.18, 0.2], [0.8, -0.95], [0, -2], [-0.8, -0.95], [-1.18, 0.2], [-1.15, 1.2]];
    for (let i = 0; i < 7; i++) for (const [y, rad, mat] of [[0.14, 0.085, wood], [-0.3, 0.045, P('#f4ecd8', 0.5)], [-0.62, 0.06, wood]]) { const a = V3(edge[i][0] * 1.02, y, edge[i][1]), b = V3(edge[i + 1][0] * 1.02, y, edge[i + 1][1]); beam(body, a, b, rad, mat, 10); ball(body, rad, mat, a.x, a.y, a.z, 10); }
    for (const [x, z] of [[1.22, 0.55], [-1.22, 0.55], [1.02, -0.62], [-1.02, -0.62]]) mesh(body, new THREE.TorusGeometry(0.2, 0.08, 8, 16), P('#24242c', 0.8), x, -0.3, z).rotation.y = Math.atan2(x, z < 0 ? z * 0.8 : 0.001);
    cy(body, 0.05, 0.05, 1.7, wood, -1.05, 0.85, 0.9, 6); const lantern = fx(ball(body, 0.17, glowM('#ffc868', 3.4), -1.05, 1.8, 0.9));
    kit.anim.push((t) => { lantern.getWorldPosition(sea.uLamp.value); sea.uLampK.value = 1 + 0.08 * Math.sin(t * 1.5) * Math.sin(t * 0.9 + 1); });
    const fisher = person(body, 0.2, 0.02, 1.35, Math.PI - 0.3, { size: 0.8, coat: '#c86838', hat: '#e8d8b0', hair: '#d8d0c8' }); fisher.arms[0].rotation.x = -0.9;
  } else {
    mesh(body, new THREE.TorusGeometry(1.34, 0.05, 6, 32), brass, 0, -0.14, 0).rotation.x = Math.PI / 2;
    cy(o, 0.09, 0.09, 8, brass, 0, -4.2, 0, 8);
  }
  kit.anim.push((t) => {
    o.position.set(m.px, m.py, m.pz);
    for (const k in doors) doors[k].visible = !(m.open || '').includes(k);
    body.rotation.z = skin === 'boat' && m.py < 2 ? Math.sin(t * 1.7) * 0.03 : 0;
  });
  return bake(o);
}
function prop(m, kit) {
  const o = new THREE.Group(), wood = K('wood', '#c08a56'), iron = P('#3a3440', 0.4, { metalness: 0.7 });
  if (m.skin === 'cart') {
    bx(o, 0.8, 0.14, 0.62, wood, 0, 0.2, 0); for (const x of [-0.28, 0.28]) for (const z of [-0.33, 0.33]) cy(o, 0.13, 0.13, 0.07, iron, x, 0.13, z).rotation.x = Math.PI / 2;
    bx(o, 0.56, 0.42, 0.48, P('#2a8a8a', 0.6), 0, 0.48, 0); beam(o, V3(0.34, 0.25, 0), V3(0.5, 0.75, 0), 0.04, iron);
  } else if (m.skin === 'barrel' || m.skin === 'drum') {
    cy(o, m.r, m.r, m.tall, P(m.skin === 'drum' ? '#c84038' : '#8a5a34', 0.6), 0, m.tall / 2, 0, 18);
    for (const y of [0.12, m.tall - 0.12]) mesh(o, new THREE.TorusGeometry(m.r + 0.01, 0.035, 6, 24), iron, 0, y, 0).rotation.x = Math.PI / 2;
    cy(o, m.r * 0.88, m.r * 0.88, 0.04, P('#f0e0c0', 0.8), 0, m.tall + 0.01, 0, 18);
  } else if (m.skin === 'fruit') {
    bx(o, 0.68, 0.34, 0.68, wood, 0, 0.17, 0); for (let i = 0; i < 9; i++) ball(o, 0.13, P(i % 2 ? '#f89020' : '#d8c830', 0.35), -0.2 + (i % 3) * 0.2, 0.4 + (i === 4 ? 0.14 : 0), -0.2 + Math.floor(i / 3) * 0.2, 10);
  } else if (m.skin === 'rod') {
    cy(o, m.r, m.r, m.tall, P('#c8c8d0', 0.18, { metalness: 1 }), 0, m.tall / 2, 0, 18); cy(o, m.r * 1.1, m.r * 1.1, 0.12, P('#e0a040', 0.3, { metalness: 0.9 }), 0, m.tall, 0, 18);
  } else {
    bx(o, 0.82, 0.62, 0.82, P('#e8a030', 0.6), 0, 0.33, 0); for (const y of [0.07, 0.6]) bx(o, 0.86, 0.08, 0.86, iron, 0, y, 0);
    const p = mesh(o, new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: emblem(0), transparent: true, alphaTest: 0.3 }), 0, 0.33, 0.42, false); p.rotation.y = 0;
  }
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  return bake(o);
}
function winch(m, kit) {
  const o = new THREE.Group(), iron = P('#3a3440', 0.4, { metalness: 0.7 }), brass = P('#e0a850', 0.25, { metalness: 0.9 });
  const top = M('coil', { color: '#ffffff', map: T('rope'), bumpMap: T('rope'), bumpScale: 4, roughness: 0.85 });
  const d = mesh(o, new THREE.CircleGeometry(m.r, 56), top, 0, 0.001, 0, false); d.rotation.x = -Math.PI / 2;
  cy(o, m.r, m.r, 0.36, iron, 0, -0.19, 0, 56); mesh(o, new THREE.TorusGeometry(m.r - 0.04, 0.06, 8, 64), brass, 0, -0.03, 0).rotation.x = Math.PI / 2;
  const drum = cy(o, 0.9, 0.9, 4, P('#b89058', 0.9), 0, -2.4, 0, 20); drum.material.map = null;
  for (let i = 0; i < 9; i++) mesh(o, new THREE.TorusGeometry(0.94, 0.11, 6, 28), P('#c8a068', 0.9), 0, -0.6 - i * 0.24, 0).rotation.x = Math.PI / 2;
  cy(o, 1.3, 1.3, 0.3, iron, 0, -2.95, 0, 24);
  o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return bake(o);
}

// ---- 時刻と天気 ----
const KEYS = [
  { top: '#0c1438', low: '#4a3f6c', sunC: '#e07860', sunK: 0.15, star: 1, deep: '#081428', haze: '#43406a', hn: 26, hf: 95, sun: '#90a0e0', si: 1.25, fill: '#7080c0', ground: '#30283c', fi: 0.95, rim: '#ff9860', ri: 1.0, pos: [-20, 14, 30] },
  { top: '#3c4c9a', low: '#ffa070', sunC: '#ffb060', sunK: 1.0, star: 0, deep: '#203058', haze: '#d89080', hn: 32, hf: 130, sun: '#ffc088', si: 2.8, fill: '#a0a8e0', ground: '#604440', fi: 0.9, rim: '#ff8050', ri: 1.3, pos: [-18, 14, 30] },
  { top: '#4a7ac8', low: '#ffd8a8', sunC: '#ffe0a0', sunK: 0.8, star: 0, deep: '#1c4870', haze: '#d8c0b0', hn: 35, hf: 140, sun: '#ffe4bc', si: 2.9, fill: '#c0d0f0', ground: '#70584c', fi: 0.9, rim: '#ffb870', ri: 0.9, pos: [-6, 24, 22] },
  { top: '#241418', low: '#4a2418', sunC: '#ff9030', sunK: 0, star: 0, deep: '#100808', haze: '#3a1c18', hn: 26, hf: 70, sun: '#ffb070', si: 1.8, fill: '#ff9860', ground: '#40182c', fi: 0.8, rim: '#60b0c0', ri: 0.8, pos: [8, 20, 18] },
  { top: '#1e6ad0', low: '#b8e8f8', sunC: '#fff4d0', sunK: 0.5, star: 0, deep: '#06548a', haze: '#a8d8f0', hn: 40, hf: 150, sun: '#fff6e4', si: 3.1, fill: '#c8e8ff', ground: '#60706c', fi: 1.0, rim: '#a0f0ff', ri: 0.8, pos: [8, 30, 10] },
  { top: '#3a2a70', low: '#ff8858', sunC: '#ff9040', sunK: 1.1, star: 0.15, deep: '#241c48', haze: '#c06870', hn: 34, hf: 130, sun: '#ff9a58', si: 2.7, fill: '#9080d0', ground: '#4c2c40', fi: 0.95, rim: '#ffc060', ri: 1.1, pos: [-28, 12, 6] },
  { top: '#040a24', low: '#243468', sunC: '#8098e0', sunK: 0.25, star: 1.3, deep: '#030a1c', haze: '#1c2850', hn: 34, hf: 140, sun: '#a0b4f0', si: 1.1, fill: '#5868a8', ground: '#201c30', fi: 0.9, rim: '#ffb860', ri: 1.1, pos: [10, 26, 12] },
];
const COLS = ['top', 'low', 'sunC', 'deep', 'haze', 'sun', 'fill', 'ground', 'rim'];
const now = { sunK: 0, star: 1, hn: 26, hf: 95, si: 1.2, fi: 0.9, ri: 1, pos: V3(-20, 14, 30) };
for (const k of COLS) now[k] = lin(KEYS[0][k]);
const tc = new THREE.Color(), tv = V3(0, 0, 0);
function stageTime(w) {
  const b = w.ball, c = w.checkIndex;
  if (w.done) return 6;
  if (b.z < -15) return b.z < -26 ? 5.5 + 0.5 * smooth(-28, -40, b.x) : 5;
  if (b.z < 8 && b.x < -22.5 && b.y > 6) return 4;
  if (b.y < 5 && b.x < -14 && b.z < 16 && b.z > 3) return 3;
  if (c >= 2 || (b.x < -3 && b.y < 11)) return 2;
  if (b.y > 5) return 0.3 + 0.7 * smooth(2, 16, b.y);
  return 0;
}
let bg, dome, last = -1, far = 20, hero = 0, end = 0, high = 0, ride = 0, engineK = 0, seaK = 0, landK = 0;
const mine = V3(0, 0, 0), BASE = V3(1, 0.98, 1).normalize(), dir = V3(0, 0, 0), aim = V3(0, 0, 0);
const SHOTS = {
  ride: { dir: [1, 0.55, 0.75], len: 1.5, at: null },
  high: { dir: [1, 0.62, 1.15], len: 1.2, at: null },
  hero: { dir: [0.3, -0.21, -1], len: 0.99, at: [-26, 7.8, -11] },
  land: { dir: [0.7, 1.15, 0.5], len: 1.1, at: null },
  engine: { dir: [0.62, 0.66, 1], len: 1.02, at: null },
  sea: { dir: [0.5, 0.36, 1], len: 1.02, at: null },
  end: { dir: [0.95, -0.2, 0.5], len: 1.1, at: [-41.8, 7.6, -31] },
};

export default {
  ground: -0.5, dust: [0.01, 0.016, '#ffd8a0'], trim: null, thick: 0.4,
  skirt: (w) => (w.cell.mat === 'fair' ? 0.8 : w.cell.mat === 'sweets' ? 0.3 : w.cell.mat === 'court' ? 1.6 : 0.6),
  floor: { main: ['#ffffff', '#f4ecdc'], parlor: ['#ffffff', '#e8e8f4'], station: ['#ffffff', '#f0e4d0'], fair: ['#ffffff', '#f4e8dc'], tower: ['#ffffff', '#ece0d8'], sweets: ['#ffffff', '#f0ece4'], court: ['#ffffff', '#f4ecdc'], table: ['#ffffff', '#f8e8c8'] },
  mat(name) {
    const key = { parlor: 'cobble', station: 'girder', fair: 'deck', tower: 'iron', sweets: 'pier', court: 'flag', table: 'brass', sea: 'deck', chute: 'ridge', duct: 'deck' }[name] || 'deck';
    const map = T(key);
    if (name === 'chute') return mats['floor-chute'] ||= (() => { const p = platePic(); return phys({ vertexColors: true, map: p.map, bumpMap: p.bump, bumpScale: 2, roughness: 0.32, metalness: 0.45, side: THREE.DoubleSide }); })();
    return M('floor-' + name, { vertexColors: true, map, bumpMap: map, bumpScale: 3, roughness: key === 'flag' ? 0.42 : key === 'cobble' ? 0.28 : key === 'brass' ? 0.3 : 0.7, metalness: key === 'brass' || key === 'iron' ? 0.55 : key === 'girder' ? 0.25 : 0, side: THREE.DoubleSide });
  },
  side(name) {
    const c = { parlor: '#3a4258', station: '#b06820', fair: '#5a3424', tower: '#382c30', sweets: '#5a4a38', court: '#6a5444', table: '#8a6428', chute: '#6a7890', duct: '#8a5a30', sea: '#1c4a58' }[name] || '#3a4258';
    return M('side-' + name, { color: c, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
  },
  sheet: null,
  paint(s, u, v) {
    const e = Math.abs(v - 0.5) * 2;
    if (s.skin === 'chute') return lin('#7890b0').lerp(lin('#d8e4f0'), Math.max(0, 1 - e * 1.6)).lerp(lin('#e8a030'), smooth(0.74, 0.86, e));
    if (s.skin === 'duct') return lin('#8a6048').lerp(lin('#e8b070'), Math.max(0, 1 - e * 1.6)).lerp(lin('#c84830'), smooth(0.74, 0.86, e)).multiplyScalar(Math.sin(u * 60) > 0.85 ? 0.65 : 1);
    // 板の目は木の絵が描く。面は粗い格子なので、細かい縞を色に入れない
    return lin('#f4d4a0').lerp(lin('#2a9a98'), smooth(0.8, 0.9, e)).multiplyScalar(0.94 + 0.08 * Math.sin(u * 23 + v * 5));
  },
  rails(list) {
    const g = new THREE.Group(), post = P('#2a3448', 0.4, { metalness: 0.7 }), bar = P('#e8c060', 0.35, { metalness: 0.7 });
    for (const q of list) {
      const u = V3(...q.u), L = q.e[0] * 2, h = Math.min(0.55, q.e[1] * 2), y = q.c[1] - q.e[1];
      const a = V3(q.c[0], y, q.c[2]).addScaledVector(u, -L / 2), b = a.clone().addScaledVector(u, L);
      for (let t = 0; t <= 1.001; t += 1 / Math.max(1, Math.round(L / 1.3))) { const p = a.clone().lerp(b, t); cy(g, 0.05, 0.065, h, post, p.x, p.y + h / 2, p.z, 6); }
      beam(g, a.clone().add(V3(0, h, 0)), b.clone().add(V3(0, h, 0)), 0.055, bar, 6);
    }
    return bake(g);
  },
  mover(m, kit) {
    if (m.type === 'tray') return carrier(m, kit);
    if (m.type === 'bump' || m.type === 'slider') return prop(m, kit);
    if (m.type === 'disc') return winch(m, kit);
    return null;
  },
  check(c, i, kit) {
    const o = new THREE.Group(), post = P('#1c2430', 0.4, { metalness: 0.7 }), lamp = new THREE.MeshStandardMaterial({ color: '#402810', emissive: lin('#ffb040'), emissiveIntensity: 0.15 });
    for (const [x, z] of [[c.x + 0.14, c.z + 0.14], [c.x + c.w - 0.14, c.z + 0.14]]) { cy(o, 0.04, 0.06, 0.8, post, x, c.h + 0.4, z, 6); ball(o, 0.13, lamp, x, c.h + 0.9, z, 10); cy(o, 0.02, 0.17, 0.12, post, x, c.h + 1.06, z, 8); }
    kit.anim.push((t, w) => { lamp.emissiveIntensity = w.checkIndex >= i ? 3 + Math.sin(t * 3) * 0.3 : 0.15; });
    return bake(o);
  },
  goal(G, kit) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, brass = P('#e0a850', 0.25, { metalness: 0.9 }), ring = glowM('#ffd870', 1.8);
    for (const [r, m] of [[0.95, brass], [0.62, ring]]) mesh(o, new THREE.TorusGeometry(r, 0.07, 8, 40), m, cx, G.h + 0.06, cz, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; cy(o, 0.06, 0.09, 0.45, brass, cx + Math.cos(a) * 1.0, G.h + 0.22, cz + Math.sin(a) * 1.0, 8); fx(ball(o, 0.1, ring, cx + Math.cos(a) * 1.0, G.h + 0.52, cz + Math.sin(a) * 1.0, 8)); }
    return bake(o);
  },
  sky(g, W, H) { g.fillStyle = '#4a3f6c'; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { world, anim } = kit, g = new THREE.Group(), r = rng(51);
    kit.group.add(g);
    dome = skyDome(g); water(g);
    dock(g, anim, r); harbour(g, anim, r); cranes(g, anim, world); ship(g, anim, r); engine(g, anim, r); flags(g, anim); openSea(g, anim, r); bow(g, anim, r, world); roam(g, anim);
    g.traverse((o) => { const p = o.isMesh && o.geometry.parameters; if (p && ((o.geometry.type === 'TorusGeometry' && p.radius < 0.7) || (o.geometry.type === 'SphereGeometry' && p.radius < 0.45))) o.castShadow = false; });
    bake(g);
    g.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.count < 2600) o.castShadow = false; });   // 小物は影を落とさない(描く回数を抑える)
    // 遠くの小物は数画素にもならないので描かない(灯りと透けた物は残す)
    const small = [], at = new THREE.Vector3(); g.updateMatrixWorld(true);
    g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.material.transparent || !o.material.isMeshStandardMaterial || o.material.emissive.getHex()) return; o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * o.getWorldScale(at).x < 0.7) small.push(o); });
    anim.push(() => { for (const o of small) { const e = o.matrixWorld.elements, c = o.geometry.boundingSphere.center; at.copy(c).applyMatrix4(o.matrixWorld); if (at.x * at.x + at.z * at.z > 484) o.layers.disable(0); else o.layers.enable(0); } });
    last = -1; anim.push((t) => { sea.uT.value = t; wetU.uK.value = clamp(now.sunK); wetU.uSun.value.copy(now.sunC); wetU.uNight.value = clamp((3.1 - now.si) / 1.8); });
  },
  mood(t, w, env) {
    const b = w.ball, cut = t < last || t - last > 0.5 || w.t < 0.2, dt = Math.min(0.1, env.dt || 0.016); last = t;
    const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
    const at = stageTime(w), i = Math.min(5, Math.floor(at)), f = at - i, A = KEYS[i], Bk = KEYS[i + 1], k = ease(w.done ? 0.9 : 0.8);
    for (const n of COLS) now[n].lerp(tc.set(A[n]).lerp(new THREE.Color(Bk[n]), f), k);
    for (const n of ['sunK', 'star', 'hn', 'hf', 'si', 'fi', 'ri']) now[n] += (A[n] + (Bk[n] - A[n]) * f - now[n]) * k;
    now.pos.lerp(tv.set(...A.pos).lerp(V3(...Bk.pos), f), k);
    sky.top.value.copy(now.top); sky.low.value.copy(now.low); sky.sunC.value.copy(now.sunC); sky.sunK.value = now.sunK; sky.star.value = now.star; sea.deep.value.copy(now.deep);
    mats.ridgeNear?.color.copy(now.haze).lerp(now.top, 0.55).multiplyScalar(0.85); mats.ridgeFar?.color.copy(now.haze).lerp(now.top, 0.25).lerp(now.low, 0.35);
    env.scene.background = bg = now.low;
    env.haze.color.copy(now.haze); env.haze.near = now.hn; env.haze.far = now.hf;
    env.sun.color.copy(now.sun); env.sun.intensity = now.si; env.sun.position.copy(now.pos);
    env.fill.color.copy(now.fill); env.fill.groundColor.copy(now.ground); env.fill.intensity = now.fi;
    env.rim.color.copy(now.rim); env.rim.intensity = now.ri;
    if (env.ball.material.emissive) { env.ball.material.emissive.set('#ffcc60'); env.ball.material.emissiveIntensity = w.done ? 2.6 : 0.22 + 0.04 * Math.sin(t * 3); }

    if (!env.camera.position.equals(mine)) far = env.camera.position.length();
    const want = {
      ride: b.z > 12 && b.x > 6 && b.x < 8.5 && b.y > 2.8 ? Math.min(1, smooth(2.8, 6, b.y)) * smooth(13.5, 17, b.z) : 0,
      high: b.y > 13 && b.z > 7 ? smooth(-4, 0, b.x) * smooth(9, 13, b.z) : 0,
      hero: b.z < -15 && b.z > -23.6 && b.x < -20 && !w.done ? 1 : 0,
      engine: b.y < 5 && b.x < -14 && b.z > 5.5 && b.z < 14 ? 1 : 0,
      sea: b.y > 7 && b.x < -22 && b.z < 6.5 && b.z > -10 ? 1 : 0,
      land: b.y < 6 && b.z <= -23.6 && b.x > -33 && b.x < -20 ? 1 : 0,
      end: w.done ? 1 : 0,
    };
    hero = cut ? want.hero : hero + (want.hero - hero) * ease(want.hero ? 1.6 : 3.5);
    end = cut ? want.end : end + (want.end - end) * ease(1.3);
    high = cut ? want.high : high + (want.high - high) * ease(1.4);
    ride = cut ? want.ride : ride + (want.ride - ride) * ease(1.4);
    engineK = cut ? want.engine : engineK + (want.engine - engineK) * ease(1.4);
    landK = cut ? want.land : landK + (want.land - landK) * ease(2.5);
    seaK = cut ? want.sea : seaK + (want.sea - seaK) * ease(1.2); sea.uSwell.value = 0.75 * smooth(3.4, 4, at) * (1 - smooth(4.4, 5, at));
    const q = { ride, high, hero, engine: engineK, sea: seaK, land: landK, end };
    dir.copy(BASE); aim.set(0, 0, 0); let len = 1;
    for (const n in SHOTS) {
      const s = SHOTS[n], a = q[n]; if (a < 0.001) continue;
      if (s.at) aim.lerp(tv.set(s.at[0] - b.x, s.at[1] - b.y, s.at[2] - b.z), a);
      else if (n === 'engine') aim.addScaledVector(tv.set(0.6, 0.8, -2.6), a);
      else if (n === 'sea') aim.addScaledVector(tv.set(-1.2, 1, -2), a);
      else aim.addScaledVector(tv.set(n === 'ride' ? -1.5 : -1, n === 'ride' ? 0.5 : -1.4, n === 'ride' ? -1.5 : -1), a);
      dir.lerp(tv.set(...s.dir).normalize(), a); len += (s.len - len) * a;
    }
    const tall = clamp(1 / env.camera.aspect - 0.8, 0, 1.2);
    len *= 1 + tall * (hero * 0.4 + end * 0.3);
    env.camera.position.copy(dir.normalize()).multiplyScalar(far * len).add(aim); mine.copy(env.camera.position);
    env.camera.far = 420; env.camera.near = Math.max(0.6, far * len - 40); env.camera.updateProjectionMatrix(); env.camera.lookAt(aim); env.camera.updateMatrixWorld();
    if (dome) dome.position.copy(env.camera.position);
    // 日の出は主役の一枚で船の後ろに置く
    sky.sunDir.value.set(-0.3 - 0.0 * hero, 0.06 + hero * 0.1, 0.95).lerp(tv.set(-0.16, 0.2, 0.97), hero).lerp(tv.set(-0.8, 0.12, -0.55), end).normalize();
  },
};
