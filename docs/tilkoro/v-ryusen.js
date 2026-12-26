// 「竜の船」の見た目。夜明け前の造船場から、嵐と霧を抜けて、金の夕日の竜の島へ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
const UPY = new THREE.Vector3(0, 1, 0);
const RIGHT = new THREE.Vector3(1, 0, -1).normalize(), DEEP = new THREE.Vector3(-1, -0.98, -1).normalize(), UPV = new THREE.Vector3().crossVectors(RIGHT, DEEP).normalize();
const FACING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(RIGHT, UPV, DEEP.clone().negate()));
const O = new THREE.Object3D(), C = new THREE.Color();
const stageData = globalThis.KatamukiStages.find((s) => s.id === 'ryusen');

// ───── 形の小道具
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3);
  for (let i = 0; i < A.count; i++) { const c = f(A.getX(i), A.getY(i), A.getZ(i), i); (c.isColor ? c : C.set(c)).toArray(a, i * 3); }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.count * 2), 2));
  return q;
};
const at = (g, c, p, r, s) => paintBy(g, () => c).applyMatrix4(place(p, r, s));
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 8) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 7) => new THREE.ConeGeometry(r, h, k);
const rock = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const torus = (r, t, a = 24, arc = TAU) => new THREE.TorusGeometry(r, t, 7, a, arc);
// (u, v) → [x, y, z] の面
const loft = (f, nu, nv, ru = 4, rv = 1) => {
  const P = [], U = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu * ru, j / nv * rv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
};
// 太さの変わる管
const tube = (pts, rad, nu = 24, nv = 10) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), F = curve.computeFrenetFrames(nu, false), q = new THREE.Vector3();
  return loft((u, v) => { const i = Math.round(u * nu), a = v * TAU, r = rad(u); curve.getPointAt(u, q).addScaledVector(F.normals[i], Math.cos(a) * r).addScaledVector(F.binormals[i], Math.sin(a) * r); return q.toArray(); }, nu, nv);
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const made = {};
const once = (k, f) => (made[k] ||= f());
const paint = () => once('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
const stone = () => once('stone', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, map: tex('stone') }));
const solid = (parts, mat) => { const o = new THREE.Mesh(mergeGeometries(parts), mat || paint()); o.castShadow = o.receiveShadow = true; return o; };
const dot = () => once('dot', () => canvasTex(64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.5, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
const puffMat = (color, opacity, add) => new THREE.MeshBasicMaterial({ map: dot(), color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
const puffs = (n, mat) => { const m = fx(new THREE.InstancedMesh(once('plane', () => new THREE.PlaneGeometry(1, 1)), mat, n)); m.frustumCulled = false; return m; };
const setPuff = (m, i, x, y, z, s) => { O.position.set(x, y, z); O.quaternion.copy(FACING); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };

// ───── 絵。4 マスで 1 枚
const around = (s, f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) f(ox, oy); };
const speckle = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; const q = a + r() * r() * b; g.beginPath(); g.ellipse(r() * s, r() * s, q, q * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill(); } };
const grain = (g, s, r, n, col, w) => { g.strokeStyle = col; for (let i = 0; i < n; i++) { const y = r() * s, x = r() * s, L = 40 + r() * 200, a = r() * 6; g.lineWidth = 0.6 + r() * w; around(s, (ox, oy) => { g.beginPath(); for (let k = 0; k <= 10; k++) g.lineTo(x + ox + L * k / 10, y + oy + Math.sin(a + k * 0.5) * 3); g.stroke(); }); } };
// ちょうなで削った跡。うろこ形の浅い凹みを並べる
const adze = (g, s, r, w, h, a) => { for (let y = 0; y < s; y += h) for (let x = 0; x < s; x += w) { const X = x + ((y / h) % 2) * w / 2 + (r() - 0.5) * 8, Y = y + (r() - 0.5) * 6; around(s, (ox, oy) => { g.fillStyle = `rgba(255,232,190,${a * r()})`; g.beginPath(); g.ellipse(X + ox, Y + oy, w * 0.5, h * 0.55, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(90,50,20,${a * 1.2})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(X + ox, Y + oy, w * 0.5, h * 0.55, 0, 0.15, Math.PI - 0.15); g.stroke(); }); } };
// うろこ。上の段が下の段に重なる
const scales = (g, s, r, w, cols) => { for (let y = 0; y < s; y += w / 2) for (let x = 0; x < s; x += w) { const X = x + (y / (w / 2) % 2) * w / 2, col = cols[(r() * cols.length) | 0]; around(s, (ox, oy) => { g.fillStyle = col; g.strokeStyle = 'rgba(18,28,14,.85)'; g.lineWidth = 5; g.beginPath(); g.arc(X + ox, y + oy, w * 0.52, 0, Math.PI); g.fill(); g.stroke(); g.strokeStyle = 'rgba(236,240,180,.45)'; g.lineWidth = 2.5; g.beginPath(); g.arc(X + ox, y + oy, w * 0.42, 0.5, Math.PI - 0.5); g.stroke(); }); } };
// 組みひも。2 本の帯が上下に編まれる
const braid = (g, x0, y0, len, amp, width, col, back) => {
  const n = Math.round(len / (amp * 3.2)) || 1, P = len / n;
  const strand = (ph, from, to) => { g.beginPath(); for (let x = from; x <= to + 0.5; x += 3) g.lineTo(x0 + x, y0 + Math.sin(x / P * TAU + ph) * amp); g.strokeStyle = back; g.lineWidth = width + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = width; g.stroke(); };
  strand(0, 0, len); strand(Math.PI, 0, len);
  for (let k = 0; k < n; k++) strand(0, k * P + P * 0.4, k * P + P * 0.6);
};
const PAINTS = {
  station(g, s, r) { g.fillStyle = '#c9975a'; g.fillRect(0, 0, s, s); grain(g, s, r, 260, 'rgba(120,70,30,.35)', 2.5); adze(g, s, r, 64, 42, 0.3); g.fillStyle = 'rgba(70,35,10,.8)'; for (let y = 0; y < s; y += 128) g.fillRect(0, y, s, 4); speckle(g, s, r, 120, ['#f4d8a0', '#8a5a30'], 1, 5); },
  log(g, s, r) { g.fillStyle = '#e0b472'; g.fillRect(0, 0, s, s); adze(g, s, r, 128, 64, 0.2); g.strokeStyle = 'rgba(140,85,35,.55)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, 28 + i * 56 + Math.sin(x / s * TAU * 2 + i) * 14); g.stroke(); } },
  bark(g, s, r) { g.fillStyle = '#5a3d28'; g.fillRect(0, 0, s, s); for (let i = 0; i < 420; i++) { const x = r() * s, y = r() * s, L = 20 + r() * 70; g.strokeStyle = r() < 0.5 ? 'rgba(30,16,8,.8)' : 'rgba(150,115,80,.55)'; g.lineWidth = 2 + r() * 6; around(s, (ox, oy) => { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + L, y + oy + (r() - 0.5) * 8); g.stroke(); }); } speckle(g, s, r, 60, ['rgba(150,170,110,.6)'], 4, 14); },
  court(g, s, r) { g.fillStyle = '#b98650'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 64) { const q = g.createLinearGradient(0, y, 0, y + 64); q.addColorStop(0, '#6a4222'); q.addColorStop(0.35, '#e8bc80'); q.addColorStop(0.7, '#c08a50'); q.addColorStop(1, '#4a2c14'); g.fillStyle = q; g.fillRect(0, y, s, 64); } grain(g, s, r, 200, 'rgba(90,50,20,.45)', 2); },
  slide(g, s, r) { g.fillStyle = '#a5784a'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 85.33) { g.fillStyle = 'rgba(40,20,8,.75)'; g.fillRect(0, y, s, 7); g.fillStyle = 'rgba(255,225,170,.35)'; g.fillRect(0, y + 7, s, 9); for (let x = 24 + r() * 40; x < s; x += 105) { g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(x, y + 26, 6, 0, TAU); g.fill(); g.fillStyle = '#c8b8a0'; g.beginPath(); g.arc(x - 1.5, y + 24.5, 2, 0, TAU); g.fill(); } } grain(g, s, r, 220, 'rgba(70,40,15,.4)', 2); },
  sweets(g, s, r) { g.fillStyle = '#d2a468'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 64) { g.fillStyle = `rgba(${r() < 0.5 ? '90,50,20' : '255,230,180'},.18)`; g.fillRect(x, 0, 64, s); g.fillStyle = '#4a2a14'; g.fillRect(x, 0, 5, s); g.fillRect(x, r() * s, 64, 4); } grain(g, s, r, 160, 'rgba(110,65,25,.35)', 1.8); },
  tower(g, s, r) { g.fillStyle = '#3c4650'; g.fillRect(0, 0, s, s); speckle(g, s, r, 160, ['#2a323c', '#56646e', '#1e262e', '#4a5a5e'], 8, 40); for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, R = 8 + r() * 34; around(s, (ox, oy) => { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, 'rgba(190,225,235,.34)'); q.addColorStop(1, 'rgba(190,225,235,0)'); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, R * 2, R * 2); }); } g.strokeStyle = 'rgba(10,14,18,.8)'; for (let i = 0; i < 15; i++) { let x = r() * s, y = r() * s, a = r() * 6; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += r() - 0.5; x += Math.cos(a) * 30; y += Math.sin(a) * 30; g.lineTo(x, y); } g.stroke(); } speckle(g, s, r, 250, ['rgba(235,250,255,.7)'], 0.6, 1.8); },
  parlor(g, s, r) { g.fillStyle = '#33482c'; g.fillRect(0, 0, s, s); scales(g, s, r, 64, ['#55724a', '#4a6a48', '#617a44']); speckle(g, s, r, 70, ['rgba(120,160,56,.75)', 'rgba(150,180,70,.55)', 'rgba(80,124,44,.8)'], 6, 26); speckle(g, s, r, 700, ['#a8c858', '#2e4820'], 0.8, 2.6); },
  hide(g, s, r) { g.fillStyle = '#7a8a6c'; g.fillRect(0, 0, s, s); scales(g, s, r, 64, ['#b4c498', '#a0b890', '#c0c494']); speckle(g, s, r, 40, ['rgba(110,150,60,.6)'], 8, 30); },
  cloth(g, s, r) { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 128) { g.fillStyle = '#b0483a'; g.fillRect(x, 0, 64, s); } g.strokeStyle = 'rgba(80,50,30,.25)'; for (let i = 0; i < s; i += 6) { g.lineWidth = 1; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); } g.setLineDash([10, 8]); g.lineWidth = 3; for (let y = 60; y < s; y += 140) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); } g.setLineDash([]); },
  stone(g, s, r) { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, s, s); speckle(g, s, r, 700, ['#a8a8a8', '#f4f4f4', '#989898', '#e0e0e0'], 3, 22); },
  knot(g, s) { g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, s, s); braid(g, 0, s / 2, s, s * 0.2, s * 0.13, '#e8c070', '#2a1808'); g.fillStyle = '#e8c070'; g.fillRect(0, 14, s, 16); g.fillRect(0, s - 30, s, 16); },
};
PAINTS.main = PAINTS.station;
const tex = (name) => once('tex-' + name, () => { const t = canvasTex(512, (g, s) => (PAINTS[name] || PAINTS.main)(g, s, rng(name.length * 71 + 3))); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const floorMat = (name) => once('floor-' + name, () => {
  const o = { map: tex(name), bumpMap: tex(name), bumpScale: 2, vertexColors: true, roughness: 0.62, side: THREE.DoubleSide };
  if (name === 'tower') Object.assign(o, { roughness: 0.16, metalness: 0.25 });
  if (name === 'parlor') Object.assign(o, { roughness: 0.95 });
  return new THREE.MeshStandardMaterial(o);
});
const wood = (name, color = '#ffffff') => once('wood-' + name + color, () => new THREE.MeshStandardMaterial({ map: tex(name), bumpMap: tex(name), bumpScale: 3, color, roughness: 0.7, side: THREE.DoubleSide }));
const hideMat = () => once('hide', () => new THREE.MeshStandardMaterial({ map: tex('hide'), bumpMap: tex('hide'), bumpScale: 5, color: '#668050', roughness: 0.62, side: THREE.DoubleSide }));
const SIDE = { station: ['bark', '#c8a890'], court: ['bark', '#b09070'], slide: ['slide', '#90705a'], sweets: ['slide', '#a86a48'], tower: ['tower', '#8a98a0'], parlor: ['tower', '#8aa878'] };

// ───── 空。n: 0 夜明け前, .25 朝, .5 嵐, .75 霧, 1 金の夕日
const SKY = [['#0e1c50', '#2a569c', '#8cb4dc', '#1a3054'], ['#2e6cc4', '#8cc0ec', '#d4e8f0', '#3a5c7c'], ['#27364a', '#4e6470', '#93a8a4', '#2c3e48'], ['#8a9aa8', '#b4c0c4', '#cdd4d0', '#8c9ca4'], ['#3a4a8a', '#e08a68', '#ffd070', '#6a4a60']];
const skyAt = (n, j) => { const k = Math.min(3.999, n * 4), i = k | 0; return new THREE.Color(SKY[i][j]).lerp(new THREE.Color(SKY[i + 1][j]), k - i); };
function paintSky(g, W, H, n) {
  const col = [0, 1, 2, 3].map((j) => skyAt(n, j)), css = (c, a = 1) => `rgba(${c.getStyle().match(/\d+/g).join(',')},${a})`, r = rng(21);
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, css(col[0])); q.addColorStop(0.3, css(col[1])); q.addColorStop(0.5, css(col[2])); q.addColorStop(1, css(col[3])); g.fillStyle = q; g.fillRect(0, 0, W, H);
  if (n < 0.2) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${(0.2 + r() * 0.8) * (1 - n * 5)})`; g.beginPath(); g.arc(r() * W, r() * H * 0.34, r() * r() * 2.4 + 0.5, 0, TAU); g.fill(); }
  const gold = ease(0.82, 1, n), dawn = 1 - ease(0.25, 0.45, n);
  const glow = Math.max(gold, dawn * 0.8);
  if (glow > 0) { const x = W * mix(0.2, 0.6, gold), y = H * 0.4; const o = g.createRadialGradient(x, y, 0, x, y, 460); o.addColorStop(0, `rgba(255,244,190,${glow})`); o.addColorStop(0.09, `rgba(255,214,120,${0.75 * glow})`); o.addColorStop(1, 'rgba(255,160,90,0)'); g.fillStyle = o; g.fillRect(0, 0, W, H); }
  // 雲。嵐では厚く暗く
  const storm = ease(0.3, 0.5, n) * (1 - ease(0.62, 0.75, n));
  for (let i = 0; i < 90; i++) { const x = r() * W, y = H * r() * 0.42, R = 60 + r() * 160; const dark = storm > 0.05 && i % 2; g.save(); g.translate(x, y); g.scale(1, 0.2 + storm * 0.22); const o = g.createRadialGradient(0, 0, 0, 0, 0, R); const c = dark ? '24,34,46' : n > 0.85 ? '255,170,120' : '255,236,226'; o.addColorStop(0, `rgba(${c},${dark ? 0.55 * storm : 0.22 + 0.2 * storm})`); o.addColorStop(1, `rgba(${c},0)`); g.fillStyle = o; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); }
  // 入り江の切り立った山並み
  const fog = ease(0.62, 0.75, n) * (1 - ease(0.82, 0.95, n));
  [[0.5, 150, 0.35, 5], [0.57, 120, 0.7, 9]].forEach(([base, amp, near, seed]) => {
    const p = rng(seed); const c = col[2].clone().lerp(col[3], near).lerp(new THREE.Color('#101a2c'), near * 0.35);
    g.fillStyle = css(c, 1 - fog * 0.9); g.beginPath(); g.moveTo(0, H);
    let y = H * base - amp * 0.5;
    for (let x = 0; x <= W + 30; x += 18) { const mid = 1 - 0.75 * Math.exp(-(((x - W * 0.52) / (W * 0.17)) ** 2)); y += (p() - 0.5) * 34; y = clamp(y, H * base - amp, H * base - amp * 0.1); g.lineTo(x, H * base - (H * base - y) * mid); }
    g.lineTo(W, H); g.fill();
    const m = g.createLinearGradient(0, H * base - 30, 0, H * base + 80); m.addColorStop(0, css(col[2], 0)); m.addColorStop(1, css(col[2], 0.85)); g.fillStyle = m; g.fillRect(0, H * base - 30, W, 110);
    g.fillStyle = css(col[3], 1); g.fillRect(0, H * base + 80, W, H);
    const d = g.createLinearGradient(0, H * base + 80, 0, H); d.addColorStop(0, css(col[2], 0.85)); d.addColorStop(1, css(col[3], 0)); g.fillStyle = d; g.fillRect(0, H * base + 80, W, H);
  });
}

// ───── 海。玉について回る 1 枚
const NOISE = 'float hs(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}'
  // x を波の進む向き s と、波頭に沿う向き c に分ける
  + 'vec2 along(vec2 x){return vec2(dot(x,vec2(.5,.866)),dot(x,vec2(-.866,.5)));}float phase(vec2 q,float t){return q.x*.85+ns(vec2(q.y*.13,q.x*.05))*3.4+t*1.3;}'
  + 'float swell(vec2 x,float t,float a){vec2 q=along(x);float ph=phase(q,t);return (sin(ph)*.32*(.55+.8*ns(vec2(q.y*.11,q.x*.18+t*.07)))+sin(ph*2.3+q.y*.2+t*.6)*.07+(ns(vec2(q.x*1.9+t*.5,q.y*.8))-.5)*.09)*a;}';
// 水ぎわに泡の帯を出す箱。[中心x, 中心z, 半幅x, 半幅z]
const SHORES = [[34, 30, 5.2, 4], [18, 30, 2.8, 4], [17, 10, 4, 4], [.5, 10.5, 3.4, 3.4], [8.5, 5.4, 5.6, 1.4], [-10, 10.5, 4.2, 2.6], [-19.5, 11, 4, 3.4], [-19.5, 2, 3.4, 7], [-19.5, -8, 5, 5], [-19.5, -21, 4.8, 4.2], [-39.5, -21, 4.8, 5], [-36.8, 7.4, 2.8, 2.8]];
function ocean(group) {
  const u = { t: { value: 0 }, o: { value: new THREE.Vector3() }, amp: { value: 0.7 }, deep: { value: new THREE.Color() }, lit: { value: new THREE.Color() }, skyc: { value: new THREE.Color() }, air: { value: new THREE.Color() }, mist: { value: 0.3 }, glint: { value: new THREE.Color() }, path: { value: 0 }, shore: { value: SHORES.map((q) => new THREE.Vector4(...q)) } };
  const sea = fx(new THREE.Mesh(new THREE.PlaneGeometry(110, 110, 170, 170).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true,
    vertexShader: 'uniform float t,amp;uniform vec3 o;varying vec3 p,wp;varying float h;' + NOISE + 'void main(){p=position+o;h=swell(p.xz,t,amp);vec3 q=position+vec3(0.,h,0.);p.y+=h;vec4 w=modelMatrix*vec4(q,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float t,amp,mist,path;uniform vec3 o,deep,lit,skyc,air,glint;uniform vec4 shore[${SHORES.length}];varying vec3 p,wp;varying float h;` + NOISE
      + 'void main(){float h0=swell(p.xz,t,amp);vec2 e=vec2(.18,0.);vec3 n=normalize(vec3(h0-swell(p.xz+e.xy,t,amp),.18,h0-swell(p.xz+e.yx,t,amp)));'
      + 'vec3 v=normalize(cameraPosition-wp);float fr=pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);'
      + 'float body=smoothstep(.0,.55,h/max(amp,.4));vec3 c=mix(deep,lit,body*.6+clamp(n.x+n.z,0.,.4)*.3);c=mix(c,skyc,clamp(fr*.7+(n.y-.96)*.2,0.,.4));'
      // 波頭に沿った、とぎれとぎれの細い筋
      + 'vec2 q=along(p.xz);float ph=phase(q,t)+.2;float line=pow(max(sin(ph),0.),60.)*smoothstep(.5,.72,ns(vec2(q.y*.4,floor(ph/6.2832)*7.3)))*(.55+.45*ns(vec2(q.y*3.,q.x*7.)));'
      + `float d=9.;for(int i=0;i<${SHORES.length};i++){vec2 k=abs(p.xz-shore[i].xy)-shore[i].zw;d=min(d,length(max(k,0.))+min(max(k.x,k.y),0.));}`
      + 'float band=smoothstep(.55,.05,d+(ns(p.xz*2.2+t*.7)-.5)*.9)*(.55+.45*ns(p.xz*5.-t));'
      + 'c=mix(c,vec3(.6,.8,.86),clamp(max(line*mix(.4,.85,smoothstep(.6,1.6,amp)),band*.42),0.,.85));'
      // 光の道は 1 本。画面の奥から手前へ
      + 'float lat=dot(p.xz-o.xz,vec2(.707,-.707))-6.,far=dot(p.xz,vec2(.707,.707));float fleck=smoothstep(.56,.82,ns(vec2(lat*1.4,far*5.-t*1.6)));c+=glint*path*exp(-lat*lat/9.)*(fleck*1.2+.1);'
      + 'float gl=pow(clamp(dot(reflect(-v,n),normalize(vec3(-.6,.45,-.4))),0.,1.),80.);c+=glint*gl*.4;'
      + 'float r=length(p.xz-o.xz);c=mix(c,air,clamp(mist*smoothstep(8.,40.,r),0.,1.));gl_FragColor=vec4(c,1.-smoothstep(36.,54.,r));}' })));
  sea.frustumCulled = false; group.add(sea);
  return { sea, u };
}

// ───── 竜の頭。前は +z、首は下から
function dragonHead(col, dark, mane, q = 1) {
  const p = [];
  const put = (g, c) => p.push(paintBy(g, () => c)), ball = (r) => new THREE.SphereGeometry(r, 14 * q, 10 * q);
  put(tube([[0, -5.4, -1.2], [0, -3.4, -2.0], [0, -1.2, -1.5], [0, 0.1, -0.2]], (u) => mix(1.25, 0.72, u), 20 * q, 12 * q), col);
  p.push(at(ball(1), col, [0, 0.25, 0.1], [0, 0, 0], [0.9, 0.82, 1.15]));
  p.push(at(ball(1), col, [0, 0.0, 1.45], [0.06, 0, 0], [0.56, 0.42, 1.15]));
  p.push(at(ball(1), col, [0, 0.14, 2.45], [-0.1, 0, 0], [0.5, 0.36, 0.5]));
  p.push(at(ball(1), dark, [0, -0.62, 1.15], [0.22, 0, 0], [0.45, 0.2, 1.3]));
  for (const s of [-1, 1]) {
    if (q < 3) put(tube([[s * 0.35, 0.8, 1.3], [s * 0.66, 1.0, 0.7], [s * 0.82, 0.86, 0.05], [s * 0.95, 1.05, -0.55]], (u) => 0.2 * (1 - u * 0.7), 14, 8), col);
    p.push(at(torus(0.17, 0.08, 14), col, [s * 0.24, 0.42, 2.6], [1.2, 0, 0]));
    // ひげの渦巻き
    if (q < 3) put(tube([...Array(16)].map((_, i) => { const k = i / 15, a = k * 7.5, R = 0.55 * (1 - k * 0.75); return [s * (0.55 + k * 0.5), -0.15 - R * Math.cos(a) + 0.4, 1.7 - k * 0.9 + R * Math.sin(a)]; }), (u) => 0.09 * (1 - u * 0.7), 40, 6), mane);
    // 耳の後ろへ流れるたてがみ
    for (let k = 0; k < (q < 3 ? 3 : 0); k++) put(tube([[s * 0.7, 0.4 - k * 0.4, -0.3], [s * (1.05 + k * 0.1), 0.7 - k * 0.42, -1.2], [s * (1.0 + k * 0.1), 0.45 - k * 0.45, -2.1], [s * (0.95), 0.75 - k * 0.45, -2.45]], (u) => 0.22 * (1 - u * 0.85), 16, 6), k % 2 ? col : mane);
    for (let k = 0; k < 5; k++) p.push(at(cone(0.09, 0.3, 5), '#f4ead0', [s * (0.4 - k * 0.012), -0.34, 0.75 + k * 0.38], [Math.PI, 0, 0]));
  }
  for (let k = 0; k < 7; k++) { const u = k / 7; p.push(at(cone(0.34 - u * 0.1, 1.0, 4), mane, [0, 0.95 - u * u * 5.4, -0.2 - Math.sin(u * 3.0) * 1.9 - u * 0.5], [-1.0 - u * 0.5, 0, 0], [0.35, 1, 1])); }
  const eyes = [-1, 1].map((s) => new THREE.SphereGeometry(0.2, 14, 10).applyMatrix4(place([s * 0.71, 0.5, 0.78], [0, 0, 0], [0.8, 0.9, 1.15])));
  return { body: p, eyes: mergeGeometries(eyes) };
}
function head(col, dark, mane, mat, eyeColor) {
  const h = dragonHead(col, dark, mane), g = new THREE.Group(), eye = new THREE.MeshBasicMaterial({ color: eyeColor, toneMapped: false });
  g.add(solid(h.body, mat), new THREE.Mesh(h.eyes, eye)); g.userData.eye = eye; return g;
}

// ───── うろこ 1 枚。根元は原点、先は +x。先がわずかに浮く
const plate = (len, wid, lift) => loft((u, v) => { const k = 2 * u - 1, L = len * (1 - 0.45 * k * k); return [v * L, lift * v * v + wid * 0.12 * (1 - k * k), k * wid / 2 * (1 - 0.35 * v * v)]; }, 6, 3);
// 面に沿ってうろこを置く。n は面の外向き、back は先の向く方
const M4 = new THREE.Matrix4(), V3 = () => new THREE.Vector3();
const lay = (g, pos, n, back) => { const x = back.clone().addScaledVector(n, -back.dot(n)).normalize(), z = V3().crossVectors(x, n); return g.applyMatrix4(M4.makeBasis(x, n, z).setPosition(pos)); };
const tipped = (g, col, edge, len) => { const P = g.attributes.position, t = []; for (let i = 0; i < P.count; i++) t.push(g.attributes.uv.getY(i)); return paintBy(g, (x, y, z, i) => C.set(col).lerp(new THREE.Color(edge), ease(0.55, 1, g.index ? g.attributes.uv.getY(g.index.getX(i)) : t[i]))); };
const scaleOn = (pos, n, back, len, wid, col, edge, lift = len * 0.16) => lay(tipped(plate(len, wid, lift), col, edge), pos, n, back);
// 管の表面にうろこを並べる。side(n) が偽の向きは省く
function scaleTube(out, pts, rad, len, cols, edge, r, keep = () => true) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), L = curve.getLength(), rows = Math.round(L / (len * 0.62));
  for (let i = 0; i < rows; i++) {
    const u = (i + 0.5) / rows, c = curve.getPointAt(u), T = curve.getTangentAt(u), R = rad(u), e1 = V3().set(0, 1, 0).addScaledVector(T, -T.y).normalize(), e2 = V3().crossVectors(T, e1), m = Math.max(6, Math.round(TAU * R / (len * 0.8)));
    for (let j = 0; j < m; j++) { const a = (j + (i % 2) / 2) / m * TAU, n = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); if (!keep(n)) continue; out.push(scaleOn(c.clone().addScaledVector(n, R), n, T, len, len * 0.85, cols[(r() * cols.length) | 0], edge)); }
  }
}
// 背びれ。根元が原点、後ろ(+x)へ反る
const fin = (w, h, t, col, tip) => tipped(loft((u, v) => { const a = u * TAU, k = 1 - v; return [Math.cos(a) * w / 2 * k + v * v * w * 0.55, v * h, Math.sin(a) * t / 2 * k]; }, 8, 5), col, tip);

// ───── 締め。目をさます竜の横顔を、海ぎわから見上げる。x が右、z が手前
function finale(fixed, dot) {
  const g = new THREE.Group(), r = rng(33), yaw = Math.PI / 4;
  g.position.set(-260, 0, -240); g.rotation.y = yaw; g.visible = false; fixed.add(g);
  const sunDir = new THREE.Vector3(-0.3, 0.62, -0.72).normalize().applyAxisAngle(UPY, yaw);
  const rimMat = (rim, amb) => new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, uniforms: { rim: { value: new THREE.Color(...rim) }, L: { value: sunDir }, amb: { value: amb } },
    vertexShader: 'varying vec3 n,w,c;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=mat3(modelMatrix)*normal;c=color;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: 'uniform vec3 rim,L;uniform float amb;varying vec3 n,w,c;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);if(dot(N,V)<0.)N=-N;float f=pow(1.-clamp(dot(N,V),0.,1.),2.4),b=clamp(dot(N,L),0.,1.);vec3 col=c*mix(vec3(.05,.07,.14),vec3(.42,.6,.9),clamp(N.y*.6+.45,0.,1.))*amb+c*vec3(1.6,1.05,.5)*b*.55+rim*(f*(.25+2.2*b)+pow(b,4.)*.12);gl_FragColor=vec4(col,1.);}' });
  const skin = rimMat([1.25, 0.82, 0.34], 1.25), dim = rimMat([0.7, 0.45, 0.22], 0.3);
  const mesh = (parts, mat, to = g) => { const m = new THREE.Mesh(mergeGeometries(parts.map((q) => (q.index ? q.toNonIndexed() : q))), mat); m.castShadow = m.receiveShadow = false; to.add(m); return m; };
  const cols = ['#56784a', '#466a4c', '#6a7e40', '#3c5c46'], edge = '#c8c878';

  // 頭
  const S = 3.6, HX = 1.4, HY = 5.2, hg = new THREE.Group(); hg.position.set(HX, HY, 0); hg.rotation.y = -Math.PI / 2; hg.scale.setScalar(S); g.add(hg);
  const h = dragonHead('#4c6a42', '#324a36', '#98a860', 3), sk = [];
  const ELL = [[[0, 0.25, 0.1], [0.9, 0.82, 1.15], 0, 700], [[0, 0, 1.45], [0.56, 0.42, 1.15], 0.06, 420], [[0, 0.14, 2.45], [0.5, 0.36, 0.5], -0.1, 150], [[0, -0.62, 1.15], [0.45, 0.2, 1.3], 0.22, 320]];
  const q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  const inside = (p, i) => ELL.some(([c, R, rx], k) => { if (k === i) return false; const d = p.clone().sub(V3().set(...c)).applyQuaternion(q.setFromAxisAngle(X, -rx)); return (d.x / R[0]) ** 2 + (d.y / R[1]) ** 2 + (d.z / R[2]) ** 2 < 0.96; });
  const eyeAt = [0.78, 0.5, 0.78];
  ELL.forEach(([c, R, rx, N], i) => {
    for (let k = 0; k < N; k++) {
      const y = 1 - 2 * (k + 0.5) / N, a = k * 2.39996, d = V3().set(Math.sqrt(1 - y * y) * Math.cos(a), y, Math.sqrt(1 - y * y) * Math.sin(a));
      if (d.x < -0.15) continue;
      const rot = q.setFromAxisAngle(X, rx).clone(), p = d.clone().multiply(V3().set(...R)).applyQuaternion(rot).add(V3().set(...c)), n = d.clone().divide(V3().set(...R)).normalize().applyQuaternion(rot);
      if (inside(p, i) || Math.hypot((p.z - eyeAt[2]) / 0.46, (p.y - eyeAt[1]) / 0.34) < 1) continue;
      sk.push(scaleOn(p.addScaledVector(n, -0.008), n, V3().set(0, 0, -1), 0.17 + r() * 0.04, 0.15, cols[(r() * 4) | 0], edge, 0.035));
    }
  });
  scaleTube(sk, [[0, -5.4, -1.2], [0, -3.4, -2.0], [0, -1.2, -1.5], [0, 0.1, -0.2]], (u) => mix(1.27, 0.74, u), 0.36, cols, edge, r, (n) => n.x > -0.2);
  // 口の線と、頭の上の苔
  sk.push(paintBy(tube([[0.2, -0.22, 2.82], [0.47, -0.3, 1.9], [0.5, -0.36, 1.1], [0.68, -0.22, 0.4]], () => 0.018, 30, 6), () => '#16200e'));
  for (let k = 0; k < 90; k++) { const z = -0.6 + r() * 3.2, top = z < 0.9 ? 0.25 + 0.82 * Math.sqrt(Math.max(0, 1 - ((z - 0.1) / 1.15) ** 2)) : 0.45; sk.push(at(rock(0.07 + r() * 0.08, 1), r() < 0.5 ? '#7a9a3c' : '#587c30', [(r() - 0.5) * 0.7, top - 0.02, z], [r() * 3, r() * 3, 0], [1.2, 0.55, 1.2])); }
  // たてがみ: 先が金の平たいひれを、頬から後ろへ重ねる
  for (let k = 0; k < 44; k++) { const u = (k % 22) / 21, back = (k / 22) | 0; sk.push(fin(0.4, (0.32 + 0.5 * Math.sin(Math.PI * (0.1 + u * 0.8))) * (0.75 + r() * 0.5), 0.09, back ? '#3c5830' : '#557238', back ? '#c0a860' : '#f4dc90').applyMatrix4(place([0.86 - back * 0.1 + r() * 0.06, 0.95 - u * 1.6, -0.25 - back * 0.3 - Math.sin(u * Math.PI) * 0.35], [-1.25 - u * 0.95 + (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.25]))); }
  // 角: 節のある 2 本。後ろへ反る
  for (const [x, lift] of [[0.45, 0], [-0.4, 0.15]]) {
    const pts = [[x, 0.85, 0.5], [x + 0.1, 1.45 + lift, -0.1], [x + 0.15, 1.65 + lift, -0.9], [x + 0.2, 2.15 + lift, -1.45]], c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    sk.push(paintBy(tube(pts, (u) => 0.15 * (1 - u * 0.85) * (1 + 0.14 * Math.abs(Math.sin(u * 40))), 48, 10), () => '#b89c60'));
    sk.push(paintBy(tube([c.getPointAt(0.45).toArray(), [x + 0.1, 2.15 + lift, -0.45], [x + 0.1, 2.45 + lift, -0.75]], (u) => 0.09 * (1 - u * 0.85), 20, 8), () => '#c8ac6c'));
  }
  // ひげ: 鼻先から長くなびく細い 2 筋
  for (const [dy, len] of [[0, 1], [-0.28, 0.75]]) sk.push(paintBy(tube([[0.42, 0.2 + dy, 2.75], [1.0, -0.2 + dy, 2.9], [1.2, -1.0 + dy, 2.2 + (1 - len)], [1.25, -1.05 + dy * 0.5, 1.1 + (1 - len)], [1.2, -0.65 + dy * 0.3, 0.2 + (1 - len) * 2]], (u) => 0.05 * (1 - u * 0.85), 60, 7), () => '#e8cc80'));
  mesh([...h.body, ...sk], skin, hg);

  // 首の後ろから尾へ続く背
  const BACK = [[5.2, 1.2, -0.8], [8.8, 6.0, -2.0], [13, 7.2, -3.0], [17.5, 4.0, -3.4], [22, -1, -3.4]], brad = (u) => mix(2.9, 1.7, u), bk = [];
  bk.push(paintBy(tube(BACK, brad, 60, 36), () => '#40603e'));
  scaleTube(bk, BACK, brad, 1.0, cols, edge, r, (n) => n.z > -0.3);
  const bc = new THREE.CatmullRomCurve3(BACK.map((p) => new THREE.Vector3(...p)));
  for (let i = 1; i < 12; i++) { const u = i / 12.5, c = bc.getPointAt(u); bk.push(fin(1.5 - u * 0.5, 2.1 - u, 0.3, '#5c7a3c', '#e0c870').applyMatrix4(place([c.x, c.y + brad(u) - 0.2, c.z], [0, 0, -bc.getTangentAt(u).y * -0.6]))); }
  // 首のしわ
  for (let k = 0; k < 4; k++) bk.push(at(torus(2.45 + k * 0.12, 0.16, 40, Math.PI * 1.1), '#31482e', [6.0 + k * 0.62, 2.6 + k * 0.75, -0.9 - k * 0.3], [0, Math.PI / 2 + 0.25, -0.35]));
  mesh(bk, skin);

  // 背と頭に積もった木と鳥
  const sway = [];
  const tree = (x, y, z, s) => { const t = new THREE.Group(), p = [at(pole(0.06, 0.1, 0.7), '#4a3420', [0, 0.3, 0])]; for (let k = 0; k < 3; k++) p.push(at(cone(0.46 - k * 0.11, 0.62, 8), k % 2 ? '#2c5c3c' : '#3c7444', [0, 0.72 + k * 0.34, 0], [0, k, 0])); mesh(p, skin, t); t.position.set(x, y, z); t.scale.setScalar(s); g.add(t); sway.push(t); };
  tree(1.2, 9.05, 0, 0.9); tree(2.3, 8.95, 0.4, 0.7); tree(3.2, 8.4, -0.3, 1.0);
  for (let i = 0; i < 13; i++) { const u = 0.14 + i * 0.055, c = bc.getPointAt(u); tree(c.x + (r() - 0.5), c.y + brad(u) - 0.25, c.z + (r() - 0.3) * 2, 0.7 + r() * 0.7); }
  const birds = [...Array(7)].map((_, i) => { const b = new THREE.Group(), w = [-1, 1].map((s) => { const m = mesh([at(loft((u, v) => [s * u * 0.66, Math.sin(u * 2.7) * 0.2 + (v - 0.5) * 0.17 * (1 - u), 0], 4, 2), '#181c30', [0, 0, 0])], dim, b); return m; }); b.scale.setScalar(1.8); b.userData = { w, i, x: -0.5 + r() * 11, y: 10.6 + r() * 3.4, z: -1 + r() * 2 }; g.add(b); return b; });

  // 目。苔のまぶたが上下に開く
  const eyeU = { open: { value: 0 }, t: { value: 0 } };
  const eyeGeo = new THREE.PlaneGeometry(4.0, 2.7, 40, 28), EP = eyeGeo.attributes.position;
  for (let i = 0; i < EP.count; i++) { const x = EP.getX(i) / 2, y = EP.getY(i) / 1.35; EP.setZ(i, 0.55 * Math.max(0, 1 - x * x * 0.8 - y * y * 0.6)); }
  const eye = new THREE.Mesh(eyeGeo, new THREE.ShaderMaterial({ uniforms: eyeU, transparent: true,
    vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float open,t;varying vec2 p;' + NOISE + `void main(){
      float out_=length(p*vec2(1.,1.04));if(out_>1.)discard;
      vec2 q=p*vec2(1.14,1.22);float w=max(0.,1.-q.x*q.x),arc=pow(w,.7);float base=-.16*arc+q.x*.06;
      float up=base+open*1.0*arc,lo=base-open*.64*arc;float inx=step(abs(q.x),1.);
      vec2 cell=vec2(p.x*9.+mod(floor(p.y*9.),2.)*.5,p.y*9.);float sc=smoothstep(.62,.3,length(fract(cell)-.5));
      float moss=smoothstep(.42,.68,ns(p*5.)+.25*ns(p*17.));
      vec3 lid=mix(vec3(.018,.034,.02),vec3(.05,.085,.036),sc);lid=mix(lid,vec3(.12,.2,.035)*(.6+ns(p*30.)),moss*.8);
      float fold=smoothstep(.05,.0,abs(q.y-up-.2*arc))+smoothstep(.04,.0,abs(q.y-lo+.17*arc));lid*=1.-fold*.6*inx;
      lid+=vec3(.9,.6,.2)*smoothstep(.72,.98,out_)*smoothstep(-.1,.8,p.y)*.55;
      vec3 c=lid;
      if(open>.001&&q.y<up&&q.y>lo&&inx>0.){
        vec2 e=q-vec2(.0,.04);float rr=length(e);float a=atan(e.y,e.x);
        vec3 iris=mix(vec3(1.7,1.15,.2),vec3(.8,.27,.01),smoothstep(.08,.78,rr));iris*=.72+.55*ns(vec2(a*14.,rr*3.))+.2*ns(vec2(a*40.,rr*9.));
        iris=mix(iris,vec3(.16,.06,.01),smoothstep(.7,.98,rr));
        float slit=length(vec2(e.x/(.075+.02*sin(t*.8)),e.y/.66));iris=mix(vec3(.004,.002,.0),iris,smoothstep(.82,1.08,slit));
        iris+=vec3(1.6,.9,.2)*smoothstep(1.5,1.02,slit)*smoothstep(.95,1.1,slit)*.6;
        iris+=vec3(3.)*smoothstep(.11,.04,length(e-vec2(-.24,.24)))+vec3(1.4)*smoothstep(.06,.02,length(e-vec2(.2,-.2)));
        iris*=1.-.75*smoothstep(.26,.0,up-q.y);
        c=iris;
      }
      float edge=max(smoothstep(.05,.0,abs(q.y-up)),smoothstep(.04,.0,abs(q.y-lo)))*inx;c=mix(c,vec3(1.3,.85,.3),edge*.85);
      gl_FragColor=vec4(c,smoothstep(1.,.94,out_));}` }));
  const EX = HX - eyeAt[2] * S, EY = HY + eyeAt[1] * S; eye.position.set(EX, EY, 2.95); g.add(eye);
  const brow = [paintBy(tube([[EX - 2.3, EY + 0.55, 2.7], [EX - 0.9, EY + 1.5, 3.3], [EX + 0.7, EY + 1.55, 3.25], [EX + 2.3, EY + 0.85, 2.7], [EX + 3.3, EY + 1.2, 1.9]], (u) => 0.12 + 0.34 * Math.sin(Math.PI * u), 40, 14), () => '#41603a'),
    paintBy(tube([[EX - 2.0, EY - 0.35, 2.75], [EX - 0.4, EY - 1.35, 3.2], [EX + 1.2, EY - 1.2, 3.1], [EX + 2.4, EY - 0.2, 2.6]], (u) => 0.08 + 0.2 * Math.sin(Math.PI * u), 36, 10), () => '#3a5434')];
  for (let i = 0; i < 26; i++) { const u = i / 25, x = EX - 2.1 + u * 4.3, y = EY + 0.75 + Math.sin(u * Math.PI) * 0.95 + 0.25; brow.push(scaleOn(V3().set(x, y, 3.2 - Math.abs(u - 0.5) * 1.1), V3().set(0, 0.6, 0.8).normalize(), V3().set(1, 0.3, 0), 0.6, 0.45, cols[i % 4], edge)); }
  mesh(brow, skin);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ map: dot, color: '#ffb040', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(EX, EY, 3.9); g.add(glow);

  // 鼻先の白い息
  const NB = 46, breath = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, color: '#ffffff', transparent: true, opacity: 0.34, depthWrite: false }), NB)); breath.frustumCulled = false; g.add(breath);

  // 竜頭の船と、見上げる小さな人たち
  const ship = new THREE.Group(), sp = hull(7.4, 1.1, 1.15, 1.1, ['#2a1c20', '#1c1418']).map((m) => m.applyMatrix4(place([0, 1.2, 0])));
  sp.push(paintBy(tube([[3.5, 2.1, 0], [4.3, 3.0, 0], [3.9, 3.9, 0], [4.15, 4.35, 0]], (u) => mix(0.3, 0.17, u), 24, 10), () => '#3a2418'), at(pole(0.07, 0.1, 3.6), '#2a1c14', [-0.6, 2.8, 0]), at(pole(0.14, 0.14, 2.6), '#5a3830', [-0.6, 4.2, 0], [0, 0, Math.PI / 2 - 0.08]));
  [[-2.3, 1], [-1.4, 0.86], [0.5, 1.05], [1.45, 0.75], [2.4, 0.95]].forEach(([x, s], i) => {
    sp.push(at(pole(0.14 * s, 0.27 * s, 0.85 * s, 10), '#262036', [x, 1.25 + 0.42 * s, 0.35]), at(ball(0.18 * s), '#2a2030', [x + 0.05, 1.25 + 1.03 * s, 0.35]));
    if (i === 2) sp.push(at(pole(0.055, 0.07, 0.75), '#262036', [x + 0.35, 1.25 + 0.95 * s, 0.35], [0, 0, -0.85]));
  });
  mesh(sp, dim, ship);
  const fh = dragonHead('#3a2418', '#241410', '#6a4a20', 3), sh = new THREE.Group(); mesh(fh.body.map((m) => m), dim, sh); sh.position.set(4.35, 4.6, 0); sh.rotation.y = Math.PI / 2; sh.scale.setScalar(0.34); ship.add(sh);
  ship.position.set(-5.3, -0.35, 10.2); ship.scale.setScalar(0.66); g.add(ship);

  // 海。暗い藍に、竜の下から手前へ光の道が 1 本
  const seaU = { t: { value: 0 } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: seaU,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;varying vec3 p;' + NOISE + `void main(){float z=p.z;float w=sin(z*1.7+ns(vec2(p.x*.14,z*.1))*4.+t*1.2);
      vec3 c=mix(vec3(.004,.022,.06),vec3(.012,.075,.12),smoothstep(-.2,1.,w));
      c+=vec3(.55,.72,.85)*pow(max(w,0.),50.)*smoothstep(.6,.8,ns(vec2(p.x*.35,floor(z*.27)*5.)))*.25;
      float lat=p.x+1.6,wd=1.4+max(0.,z+10.)*.1;float fl=smoothstep(.5,.85,ns(vec2(p.x*1.1,z*5.-t*2.)));
      c+=vec3(1.5,.85,.26)*exp(-lat*lat/(wd*wd))*(fl*1.1+.12)*smoothstep(30.,-6.,z);
      c+=vec3(.9,.95,1.)*smoothstep(.55,.85,ns(vec2(p.x*2.,z*4.+t)))*exp(-pow(length((p.xz-vec2(3.5,.5))*vec2(.28,.7))-1.3,2.)*3.)*.5;
      c=mix(c,vec3(.45,.36,.34),smoothstep(-18.,-140.,z));gl_FragColor=vec4(c,1.);}` }));
  g.add(sea);

  return {
    g, eyeU,
    update(t, a) {
      const open = ease(0.5, 3.6, a); eyeU.open.value = open; eyeU.t.value = t; seaU.t.value = t; glow.material.opacity = 0.12 * open;
      sway.forEach((o, i) => { const shake = 0.04 + 0.09 * Math.exp(-((a - 2) ** 2)); o.rotation.z = Math.sin(t * (2.1 + (i % 3) * 0.4) + i) * shake; });
      birds.forEach((b) => { const { i, x, y, z, w } = b.userData, fly = ease(1, 4, a); b.position.set(x + Math.sin(t * 0.6 + i) * 0.7 + fly * (i - 3) * 0.3, mix(y - 1.6, y, fly) + Math.sin(t * 1.3 + i * 2) * 0.25, z); w.forEach((m, k) => { m.rotation.z = (k ? 1 : -1) * Math.sin(t * 7 + i) * 0.45; }); });
      const nx = HX - 2.62 * S, ny = HY + 0.34 * S, strong = ease(1.2, 2.6, a);
      for (let i = 0; i < NB; i++) { const k = (t * 0.28 + i / NB) % 1, s = (i % 2 ? 1 : 0.6); O.position.set(nx - k * 2.8 * s + Math.sin(i * 5.1) * 0.35 * k, ny + Math.sin(k * 5 + i) * 0.3 * k + k * k * (0.6 + 1.6 * ((i % 3) / 3)), 2.2 + Math.sin(i * 3.3) * k); O.quaternion.identity(); O.scale.setScalar(strong * (0.3 + k * 1.7) * Math.sin(Math.PI * (0.12 + 0.88 * k))); O.updateMatrix(); breath.setMatrixAt(i, O.matrix); }
      breath.instanceMatrix.needsUpdate = true;
      ship.position.y = -0.3 + Math.sin(t * 1.1) * 0.12; ship.rotation.z = Math.sin(t * 0.8) * 0.02;
    },
  };
}
// 締めの空。朝の金と青
function dawnSky(g, W, H) {
  const r = rng(91), q = g.createLinearGradient(0, 0, 0, H * 0.67);
  q.addColorStop(0, '#123a86'); q.addColorStop(0.35, '#3a7ccc'); q.addColorStop(0.68, '#a8d0e8'); q.addColorStop(0.86, '#ffe4a0'); q.addColorStop(1, '#ffb864'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const o = g.createRadialGradient(W * 0.47, H * 0.36, 0, W * 0.47, H * 0.36, W * 0.46); o.addColorStop(0, 'rgba(255,250,214,.95)'); o.addColorStop(0.16, 'rgba(255,222,132,.7)'); o.addColorStop(0.5, 'rgba(255,190,100,.22)'); o.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = o; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = H * (0.04 + r() * 0.55), R = 40 + r() * 170; g.save(); g.translate(x, y); g.scale(1, 0.1 + r() * 0.06); const c = y > H * 0.32 ? '255,206,130' : '255,238,214', p = g.createRadialGradient(0, 0, 0, 0, 0, R); p.addColorStop(0, `rgba(${c},.5)`); p.addColorStop(1, `rgba(${c},0)`); g.fillStyle = p; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); }
}

// ───── 船の胴。x 方向に長さ L、幅の半分 W、深さ D。甲板の縁が y=0
function hull(L, Wd, D, rise, cols = ['#8a4a2c', '#6a341c']) {
  const p = [], sheer = (u) => rise * Math.pow(Math.abs(2 * u - 1), 4), wide = (u) => Wd * Math.pow(Math.max(0.02, Math.sin(Math.PI * (0.04 + u * 0.92))), 0.55);
  // よろい張り。板を 1 枚ずつ少し重ねる
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
    const a0 = k / 6 * Math.PI / 2, a1 = (k + 1.18) / 6 * Math.PI / 2;
    p.push(paintBy(loft((u, v) => { const a = mix(a0, a1, v), over = 1 + 0.045 * v; return [(u - 0.5) * L, sheer(u) - D * Math.sin(a) * (0.6 + 0.4 * Math.sin(Math.PI * u)), s * wide(u) * Math.cos(a) * over]; }, 28, 2, L / 3), () => cols[k % 2]));
  }
  for (const s of [-1, 1]) p.push(paintBy(tube([...Array(11)].map((_, i) => { const u = i / 10; return [(u - 0.5) * L, sheer(u) + 0.02, s * wide(u)]; }), () => 0.11, 40, 6), () => '#e0b060'));
  return p;
}

export default {
  ground: -2.5, trim: null, thick: 0.2,
  skirt: () => 0.8,
  dust: [0.25, 0.09, '#dff4ff'],
  floor: Object.fromEntries(['main', 'station', 'court', 'slide', 'sweets', 'tower', 'parlor'].map((k) => [k, ['#ffffff', '#f4f0ea']])),
  mat: (name) => floorMat(name === 'floor' ? 'main' : name),
  side: (name) => (name === 'parlor' ? hideMat() : once('side-' + name, () => wood(...(SIDE[name] || SIDE.station)))),
  rail: { color: '#b07c48', roughness: 0.55 },
  rails(rails) {
    const g = new THREE.Group(), r = rng(17), planks = [], rocks = [], hide = [];
    const vec = (a) => new THREE.Vector3(...a);
    for (const q of rails) {
      const [x, y, z] = q.c, U = vec(q.u), len = q.e[0] * 2, h = q.e[1], p0 = vec(q.c).addScaledVector(U, -q.e[0]), yaw = Math.atan2(-U.z, U.x), floor = y - h + 0.1;
      if (x < -15 && z < -16.5) {
        // 尾の向き(+x)へ反らす
        const turn = U.x < -0.5 ? yaw + Math.PI : yaw, along = Math.abs(U.x) > 0.5;
        hide.push(paintBy(tube([p0.toArray(), p0.clone().addScaledVector(U, len).toArray()], () => 0.14, 8, 8), () => '#4a6438').translate(0, floor - y + 0.02, 0));
        const n = Math.max(1, Math.round(len / 0.55));
        for (let i = 0; i < n; i++) { const c = p0.clone().addScaledVector(U, (i + 0.5) / n * len), big = i % 3 === 1; hide.push(fin(0.6, big ? 0.66 : 0.42, 0.17, '#587838', '#e8d080').applyMatrix4(place([c.x, floor, c.z], [0, turn, along ? 0 : -0.15]))); }
        // 角の根もと
        if (x < -42) for (const e of [-1, 1]) { const c = vec(q.c).addScaledVector(U, e * (q.e[0] - 0.35)); hide.push(paintBy(tube([[c.x, floor - 0.1, c.z], [c.x - 0.15, floor + 0.7, c.z], [c.x + 0.25, floor + 1.25, c.z + e * 0.2], [c.x + 0.85, floor + 1.45, c.z + e * 0.35]], (u) => mix(0.34, 0.04, u), 20, 9), (px, py) => (py > floor + 0.9 ? '#e8d8a0' : '#a89860'))); }
      } else if (x < -15 && z < 13) {
        const n = Math.max(1, Math.round(len / 0.42));
        for (let i = 0; i < n; i++) { const c = p0.clone().addScaledVector(U, (i + 0.5) / n * len), R = 0.25 + r() * 0.1; rocks.push(at(rock(R, 0), ['#4a5a68', '#35434f', '#5c7080'][(r() * 3) | 0], [c.x, floor + R * 0.35 + r() * 0.06, c.z], [r(), r() * 3, r()], [1.05, 0.85 + r() * 0.5, 0.72])); }
      } else planks.push(q);
    }
    const look = once('plank', () => phys({ color: '#b07c48', roughness: 0.55 })), M = new THREE.Matrix4(), o = new THREE.Object3D();
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), look, planks.length), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 14), look, planks.length);
    planks.forEach((q, i) => { M.makeBasis(vec(q.u).multiplyScalar(q.e[0]), vec(q.v).multiplyScalar(q.e[1]), vec(q.w).multiplyScalar(q.e[2])).setPosition(vec(q.c)); im.setMatrixAt(i, M); o.position.set(...q.c).addScaledVector(vec(q.v), q.e[1]); o.quaternion.setFromUnitVectors(UPY, vec(q.u)); o.scale.set(1, q.e[0] * 2, 1); o.updateMatrix(); cap.setMatrixAt(i, o.matrix); });
    im.castShadow = im.receiveShadow = cap.castShadow = cap.receiveShadow = true; g.add(im, cap, solid(hide), solid(rocks, stone()));
    return g;
  },
  sky(g, W, H) { paintSky(g, W, H, 0); },
  sheet(s, { anim }) {
    const nu = s.nu, nv = s.nv, idx = (i, j) => j * (nu + 1) + i, g = new THREE.Group();
    if (s.skin === 'oars') return new THREE.Group();
    const surf = loft((u, v) => s.pts[idx(Math.round(u * nu), Math.round(v * nv))], nu, nv, 4, 1);
    surf.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(surf.attributes.position.count * 3).fill(1), 3));
    const top = new THREE.Mesh(surf, floorMat(s.skin === 'spine' ? 'parlor' : 'log')); top.receiveShadow = true; g.add(top);
    const spine = s.skin === 'spine', deep = spine ? 3.6 : 1.0, fat = spine ? 1.45 : 1.08;
    // 下の胴。丸木は樹皮、背はうろこの胴
    const under = loft((u, v) => {
      const i = Math.round(u * nu), a = s.pts[idx(i, 0)], b = s.pts[idx(i, nv)], k = v * Math.PI, c = Math.cos(k), q = Math.sin(k), f = 1 + (fat - 1) * q;
      return [mix(a[0], b[0], 0.5) + (a[0] - b[0]) * 0.5 * c * f, mix(a[1], b[1], 0.5) - q * deep - 0.03, mix(a[2], b[2], 0.5) + (a[2] - b[2]) * 0.5 * c * f];
    }, nu, 14, spine ? 4 : 4, spine ? 3 : 1);
    const hide = new THREE.Mesh(under, spine ? hideMat() : wood('bark')); hide.castShadow = hide.receiveShadow = true; g.add(hide);
    const p = [];
    if (spine) {
      // 1 枚ずつ盛り上がるうろこ。先は尾(+x)を向く
      const r = rng(61), at3 = (i, j) => new THREE.Vector3(...s.pts[idx(clamp(i, 0, nu), clamp(j, 0, nv))]);
      for (let i = 0; i < nu; i += 2) for (let j = 0; j < 5; j++) {
        const v = (j + 0.5 + ((i / 2) % 2 ? 0.25 : -0.25)) / 5 * nv, j0 = Math.floor(v), a = at3(i, j0).lerp(at3(i, j0 + 1), v - j0), back = at3(i - 2, j0).sub(at3(i + 2, j0)).normalize(), across = at3(i, nv).sub(at3(i, 0)), n = new THREE.Vector3().crossVectors(across, back).normalize(); if (n.y < 0) n.negate();
        p.push(scaleOn(a.addScaledVector(n, 0.012), n, back, 0.62, across.length() / 4.6, ['#5c7c46', '#4c7048', '#6e8440'][(r() * 3) | 0], '#c8cc78', 0.075));
      }
      // 胴の脇の背びれ
      for (let i = 3; i < nu; i += 5) { const a = s.pts[idx(i, 0)]; p.push(fin(1.1, 1.7, 0.25, '#4e6a3c', '#d8c470').applyMatrix4(place([a[0], a[1] - 0.6, a[2] - 0.55], [-0.75, Math.PI, 0]))); }
      g.add(solid(p));
    } else {
      // 丸木の口と削りくず
      for (const i of [0, nu]) { const a = s.pts[idx(i, 0)], b = s.pts[idx(i, nv)], z = (a[2] + b[2]) / 2; p.push(at(torus(1.3, 0.1, 24, Math.PI), '#d8a868', [a[0], a[1] + 0.02, z], [Math.PI, Math.PI / 2, 0], [1, 0.82, 1])); }
      const r = rng(5);
      for (let i = 0; i < 14; i++) { const a = s.pts[idx((r() * nu) | 0, r() < 0.5 ? 0 : nv)]; p.push(at(torus(0.12 + r() * 0.08, 0.025, 12, TAU * (0.6 + r() * 0.3)), r() < 0.5 ? '#f4d49a' : '#e0b070', [a[0] + r() * 0.3, a[1] + 0.05, a[2] + (r() - 0.5) * 0.25], [r() * 3, r() * 3, 0])); }
      g.add(solid(p));
    }
    return g;
  },
  float(f, { anim }) {
    const g = new THREE.Group(), breath = f.skin === 'breath', N = breath ? 70 : 30, m = puffs(N, puffMat(breath ? '#f4fbff' : '#fff4d8', breath ? 0.08 : 0.26));
    g.add(m);
    anim.push((t) => { for (let i = 0; i < N; i++) { const k = (t * (breath ? 0.35 : 0.7) + i / N) % 1, a = i * 2.4 + t * (breath ? 0.3 : 2), R = (breath ? 1.9 : 1.2) * (0.3 + 0.7 * ((i * 0.37) % 1)); setPuff(m, i, f.x + f.w / 2 + Math.cos(a) * R, mix(f.y1 + (breath ? 3 : 1), f.y0, k), f.z + f.d / 2 + Math.sin(a) * R, Math.sin(k * Math.PI) * (breath ? 1.15 : 0.55)); } m.instanceMatrix.needsUpdate = true; });
    return g;
  },
  mover(m, { anim }) {
    if (m.skin === 'drum') {
      const g = new THREE.Group(), p = [], R = m.r * 0.92;
      p.push(paintBy(loft((u, v) => { const a = u * TAU, q = R * (1 + 0.14 * Math.sin(v * Math.PI)); return [Math.cos(a) * q, -v * 1.1, Math.sin(a) * q]; }, 32, 8), () => '#9a5a30'));
      for (const y of [-0.08, -1.0]) p.push(at(torus(R * 1.03, 0.08, 36), '#e0b860', [0, y, 0], [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; p.push(at(pole(0.025, 0.025, 1.05, 5), '#f0e0c0', [Math.cos(a) * R * 1.14, -0.54, Math.sin(a) * R * 1.14], [0, -a, i % 2 ? 0.34 : -0.34])); }
      const skin = new THREE.Mesh(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), once('hide', () => new THREE.MeshStandardMaterial({ map: canvasTex(256, (c, s) => { c.fillStyle = '#ead8b0'; c.fillRect(0, 0, s, s); speckle(c, s, rng(4), 200, ['rgba(150,110,60,.25)', 'rgba(255,250,230,.3)'], 2, 14); c.translate(s / 2, s / 2); c.strokeStyle = '#8a3a2a'; c.lineWidth = 9; for (const r of [86, 112]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.arc(0, -34, 34, -0.3, Math.PI * 1.4); c.stroke(); } }), roughness: 0.6 })));
      skin.position.y = 0.012; skin.receiveShadow = true;
      g.add(solid(p), skin); g.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - (m.hit || -9), k = m.hit && a < 0.8 ? Math.sin(a * 28) * Math.exp(-a * 5) : 0; skin.position.y = 0.012 - k * 0.22; });
      return g;
    }
    if (m.skin === 'wave') {
      // 小さな竜頭の舟と、それを押し上げる大波
      const g = new THREE.Group(), p = [], deckG = block(m.hw * 2, 0.16, m.hd * 2);
      const deck = new THREE.Mesh(deckG, wood('sweets')); deck.position.y = -0.08; deck.receiveShadow = true; g.add(deck);
      p.push(...hull(m.hw * 2 + 1.1, m.hd + 0.16, 1.5, 0.5).map((q) => q.applyMatrix4(place([0, -0.02, 0]))));
      for (const s of [-1, 1]) p.push(at(block(m.hw * 2 - 0.3, 0.46, 0.14), '#a06238', [0, 0.23, s * m.hd]), at(pole(0.09, 0.09, m.hw * 2 - 0.2), '#e0b060', [0, 0.48, s * m.hd], [0, 0, Math.PI / 2]));
      p.push(paintBy(tube([[m.hw + 0.4, -0.2, 0], [m.hw + 1.1, 0.7, 0], [m.hw + 0.8, 1.5, 0], [m.hw + 0.4, 1.2, 0]], (u) => mix(0.2, 0.08, u), 20, 8), () => '#c8803c'));
      g.add(solid(p));
      const gate = (x) => { const o = new THREE.Mesh(block(0.14, 0.45, m.hd * 2 - 0.2), wood('slide')); o.position.set(x, 0.22, 0); g.add(o); return o; };
      const east = gate(m.hw), west = gate(-m.hw);
      const prow = head('#c8803c', '#7a3a1c', '#f0c060', null, new THREE.Color('#ffd060')); prow.scale.setScalar(0.5); prow.position.set(-m.hw - 0.75, 0.5, m.hd - 0.1); prow.rotation.y = -Math.PI / 2; g.add(prow);
      const water = new THREE.Mesh(loft((u, v) => { const a = u * TAU, r = mix(1.5, 4.4, v * v) * (1 + 0.1 * Math.sin(a * 5 + v * 6)); return [Math.cos(a) * r * 1.1, -v, Math.sin(a) * r]; }, 40, 10, 6, 1), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, side: THREE.DoubleSide }));
      { const at = water.geometry.attributes.position, col = [], deep = new THREE.Color('#062e38'), mid = new THREE.Color('#13707a'), crest = new THREE.Color('#bfeee8');
        for (let i = 0; i < at.count; i++) { const v = -at.getY(i), ang = Math.atan2(at.getZ(i), at.getX(i)), streak = Math.sin(ang * 17 + v * 7) > 0.55 ? 0.35 : 0, c = mid.clone().lerp(deep, clamp(v * 1.3)).lerp(crest, clamp((v < 0.12 ? 0.8 : 0) + streak * (1 - v))); col.push(c.r, c.g, c.b); }
        water.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
      const foam = puffs(70, puffMat('#eafcff', 0.5));
      const root = new THREE.Group(); root.add(g, fx(water), foam);
      anim.push((t, w) => {
        g.position.set(m.px, m.py, m.pz); g.rotation.z = Math.sin(t * 2.1) * 0.025; g.rotation.x = Math.sin(t * 1.7) * 0.03;
        const tall = m.py - 0.9 - -1; water.position.set(m.px, m.py - 1.1, m.pz); water.scale.set(1, tall, 1);
        east.visible = m.s > 0.03; west.visible = m.s < 0.97;
        for (let i = 0; i < 70; i++) { const a = i * 2.4, k = (t * 0.6 + i * 0.137) % 1, up = i < 36; const R = up ? 1.9 + k : 3.2 + k * 2; setPuff(foam, i, m.px + Math.cos(a) * R, (up ? m.py - 1.2 + Math.sin(k * Math.PI) * 0.8 : -0.1), m.pz + Math.sin(a) * R * 0.95, Math.sin(k * Math.PI) * (up ? 0.75 : 1.2)); }
        foam.instanceMatrix.needsUpdate = true;
      });
      return root;
    }
    return null;
  },
  check(c, i, { anim }) {
    // 組みひもを彫った道しるべの柱。通ると灯がともる
    const x = c.x + 0.35, z = c.z + 0.35, g = new THREE.Group();
    const post = new THREE.Mesh(pole(0.14, 0.2, 1.1, 10), wood('knot')); post.position.set(x, c.h + 0.55, z); post.castShadow = true;
    const lamp = new THREE.MeshBasicMaterial({ color: '#555', toneMapped: false }), b = new THREE.Mesh(ball(0.17, 10, 8), lamp); b.position.set(x, c.h + 1.25, z); g.add(post, b);
    anim.push((t, w) => { if (w.checkIndex >= i) lamp.color.setRGB(3.6, 2.1, 0.5); else lamp.color.setRGB(0.25, 0.28, 0.35); });
    return g;
  },
  goal(G, { anim }) {
    // まぶたの石の輪と、琥珀がおさまると金に光る竜の目
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, p = [];
    for (const [R, t, c] of [[1.25, 0.16, '#a8b080'], [1.62, 0.2, '#7c8a5c']]) p.push(at(torus(R, t, 48), c, [cx, G.h, cz], [Math.PI / 2, 0, Math.PI / 4], [1.2, 0.78, 1]));
    const eye = new THREE.MeshBasicMaterial({ color: '#6a4a10', toneMapped: false, map: canvasTex(256, (c, s) => { const q = c.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff6c0'); q.addColorStop(0.5, '#f0a818'); q.addColorStop(1, '#5a2c00'); c.fillStyle = q; c.fillRect(0, 0, s, s); c.strokeStyle = 'rgba(90,40,0,.7)'; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; c.lineWidth = 2; c.beginPath(); c.moveTo(s / 2 + Math.cos(a) * 34, s / 2 + Math.sin(a) * 34); c.lineTo(s / 2 + Math.cos(a) * 120, s / 2 + Math.sin(a) * 120); c.stroke(); } c.fillStyle = '#1a0c00'; c.beginPath(); c.ellipse(s / 2, s / 2, 15, 70, -0.78, 0, TAU); c.fill(); }) });
    const iris = new THREE.Mesh(new THREE.CircleGeometry(1.05, 48).rotateX(-Math.PI / 2), eye); iris.position.set(cx, G.h + 0.02, cz);
    const N = 40, m = puffs(N, puffMat(new THREE.Color('#ffcc50').multiplyScalar(1.6), 0.7, true)); g.add(solid(p, stone()), iris, m);
    let lit = 0, last = 0;
    anim.push((t, w) => {
      lit = w.done ? Math.min(1, lit + 0.12) : 0; last = t;
      eye.color.set('#8a6a20').lerp(C.setRGB(2.6, 2.1, 1.1), lit);
      for (let i = 0; i < N; i++) { const k = (t * 0.3 + i / N) % 1, a = i * 2.4; const R = 0.4 + k * (lit ? 2.6 : 1.1); setPuff(m, i, cx + Math.cos(a) * R, G.h + 0.1 + k * (lit ? 4 : 1.2), cz + Math.sin(a) * R, Math.sin(k * Math.PI) * (0.14 + lit * 0.45)); }
      m.instanceMatrix.needsUpdate = true;
    });
    return g;
  },
  build({ group, fixed, anim, L, world }) {
    const r = rng(7);
    this.sea = ocean(group);
    this.end = finale(fixed, dot()); this.fin = 0; this.painted = false; this.dist = 0;
    const add = (parts, mat) => { const o = solid(parts, mat); group.add(o); return o; };
    // ───── 足元の岩。箱の下を、ふぞろいの崖にする
    {
      // 柱の形に割れて段になった崖。段の上の面は明るく、下は影に落とす
      const crag = (x0, z0, w, d, top, col, seed) => {
        const q = rng(seed), K = 36, jag = [...Array(K / 3)].map(() => [q(), q()]), cx = x0 + w / 2, cz = z0 + d / 2, se = (a) => Math.sign(a) * Math.pow(Math.abs(a), 0.55), drop = top - 0.55 + 2.6;
        const step = [[0, 0.94, 0], [0.16, 0.96, 0], [0.18, 1.12, 0], [0.45, 1.1, 1], [0.47, 1.32, 1], [1, 1.5, 1]];
        return paintBy(loft((u, v) => {
          const i = Math.round(u * K) % K, [t, f, k] = step[Math.round(v * 5)], n = jag[(i / 3) | 0], a = -u * TAU, m = f + (n[k] - 0.5) * 0.24 - (i % 3 === 0 ? 0.07 : 0);
          return [cx + se(Math.cos(a)) * w / 2 * m, top - 0.55 - drop * t + (t && t < 1 ? (n[1 - k] - 0.5) * 1.1 : 0), cz + se(Math.sin(a)) * d / 2 * m];
        }, K, 5), (x, y, z) => new THREE.Color(col[(Math.floor((y + 9) * 0.9 + x * 0.1) & 1)]).multiplyScalar((y < -0.4 ? 0.65 : 1) * (0.55 + 0.6 * clamp((y + 2.6) / drop)) * (((x * 7 + z * 5) | 0) % 3 === 0 ? 1.12 : 1)));
      };
      const brown = ['#b09478', '#8a7060'], black = ['#62788a', '#4a5c6c'];
      add([crag(30, 27, 8, 6, 6, brown, 2), crag(16, 27, 4, 6, 5.98, brown, 3), crag(14, 7, 6, 6, 1.2, brown, 4), crag(-2, 8, 5, 5, 1.2, brown, 5),
        crag(-22, 8, 6, 5, 10, black, 6), crag(-22, -4, 5, 12, 10, black, 7), crag(-23, -12, 7, 8, 14, black, 8)], stone());
    }
    // ───── 竜の背。台の下を丸い胴にして、首から尾まで 1 匹につなぐ
    {
      const skin = [], p = [], q = rng(41), cols = ['#5c7c46', '#4c7048', '#6e8440', '#587850'], edge = '#c8cc78';
      for (const [x0, z0, w, d, top] of [[-23, -24, 7, 6, 14], [-43, -25, 7, 8, 11.96]]) {
        const cx = x0 + w / 2, cz = z0 + d / 2, se = (a) => Math.sign(a) * Math.pow(Math.abs(a), 0.32);
        const prof = (v) => [1.1 + 0.2 * Math.sin(v * Math.PI * 0.9) - 0.25 * v * v, top - 0.07 - 4.4 * (1 - Math.cos(v * Math.PI / 2))];
        const f = (u, v) => { const a = -u * TAU, [m, y] = prof(v); return [cx + se(Math.cos(a)) * w / 2 * m, y, cz + se(Math.sin(a)) * d / 2 * m]; };
        skin.push(loft(f, 56, 10, 6, 2));
        // 脇に大きなうろこを段に
        for (let row = 0; row < 5; row++) for (let i = 0; i < 40; i++) {
          const u = (i + (row % 2) / 2) / 40, v = 0.1 + row * 0.15, a = new THREE.Vector3(...f(u, v)), up = new THREE.Vector3(...f(u, v - 0.06)), side = new THREE.Vector3(...f(u + 0.01, v)).sub(a), down = a.clone().sub(up), n = new THREE.Vector3().crossVectors(side, down).normalize();
          if (n.x * (a.x - cx) + n.z * (a.z - cz) < 0) n.negate();
          p.push(scaleOn(up.addScaledVector(n, 0.04), n, down, 0.85, 0.72, cols[(q() * 4) | 0], edge, 0.14));
        }
        // 床のうろこ。先は尾(+x)を向く。玉が沈んで見えない高さに抑える
        for (let i = 0; i * 0.46 < w - 0.3; i++) for (let j = 0; j * 0.62 < d - 0.2; j++) {
          const px = x0 + 0.08 + i * 0.46, pz = z0 + 0.3 + j * 0.62 + (i % 2) * 0.2;
          if (pz > z0 + d - 0.2) continue;
          p.push(scaleOn(new THREE.Vector3(px, top + 0.004, pz), UPY, new THREE.Vector3(1, 0, 0), 0.62, 0.64, cols[(q() * 4) | 0], edge, 0.055));
        }
        for (let i = 0; i < 26; i++) { const edgeZ = q() < 0.5 ? z0 + 0.25 + q() * 0.5 : z0 + d - 0.25 - q() * 0.5; p.push(at(rock(0.16 + q() * 0.18, 1), q() < 0.5 ? '#7a9c3c' : '#5a8032', [x0 + 0.3 + q() * (w - 0.6), top + 0.01, edgeZ], [0, q() * 3, 0], [1.3, 0.28, 1])); }
      }
      // 首と尾
      const NECK = [[-47.5, 10.5, -28.4], [-45, 8.8, -25.5], [-41.5, 8.6, -22], [-38, 8.4, -21]], TAIL = [[-19, 10.2, -21], [-13, 10.4, -21.4], [-8, 6.5, -23.5], [-3.5, 2.6, -25], [1, -0.4, -25]];
      for (const [pts, rad] of [[NECK, (u) => mix(3.4, 3.1, u)], [TAIL, (u) => mix(3.2, 0.3, u)]]) {
        skin.push(tube(pts, rad, 40, 24));
        scaleTube(p, pts, rad, 1.0, cols, edge, q, (n) => n.y > -0.3);
        const c = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a)));
        for (let i = 1; i < 9; i++) { const u = i / 9, a = c.getPointAt(u), t = c.getTangentAt(u); p.push(fin(1.2, 0.5 + rad(u) * 0.34, 0.26, '#587838', '#e8d080').applyMatrix4(place([a.x, a.y + rad(u) - 0.15, a.z], [0, t.x < 0 ? Math.PI : 0, 0]))); }
      }
      // 首のしわ
      for (let k = 0; k < 5; k++) p.push(at(torus(3.3 - k * 0.05, 0.24, 36), k % 2 ? '#3c5434' : '#6c8448', [-45.6 + k * 1.3, 9.4 - k * 0.22, -25.6 + k * 1.05], [0, Math.PI * 0.28 + k * 0.08, 0]));
      for (const g of skin) { const m = new THREE.Mesh(g, hideMat()); m.castShadow = m.receiveShadow = true; group.add(m); }
      add(p);
    }
    // ───── 造船場
    {
      const p = [], q = [];
      // 岸の岩は水ぎわに低く。奥は松の生えた陸
      for (let i = 0; i < 34; i++) { const x = 27 + r() * 14, z = r() < 0.5 ? 34 + r() * 3 : 22 + r() * 4, R = 0.5 + r() * r() * 1.5; q.push(at(rock(R, 0), ['#8c8884', '#6e7078', '#a09890'][i % 3], [x, -0.1 + r() * 0.5, z], [r() * 0.4, r() * 3, r() * 0.4], [1.3, 0.7, 1])); }
      q.push(at(rock(4.2, 1), '#5c7048', [40.5, -0.6, 20.5], [0, 1, 0], [1.3, 1.35, 1.2]), at(rock(3.2, 1), '#7a7268', [42.5, 0, 27], [0, 2, 0], [1, 1.7, 1]));
      for (let i = 0; i < 16; i++) { const x = 37.6 + r() * 6, z = 17.5 + r() * 6, k = 1 + r() * 0.9, y = 3.6 + r() * 0.8; q.push(at(pole(0.1, 0.14, 0.9), '#5a4028', [x, y + 0.3 * k, z], [0, 0, 0], k)); for (let j = 0; j < 3; j++) q.push(at(cone(0.66 - j * 0.15, 0.85, 7), j % 2 ? '#2f6448' : '#40804e', [x, y + (0.85 + j * 0.46) * k, z], [0, i + j, 0], k)); }
      // 奥の小屋。切妻の草屋根
      for (const x of [32, 37]) for (const z of [21.5, 25.5]) p.push(at(pole(0.18, 0.22, 3.4), '#6a4428', [x, 7.2, z]));
      for (const s of [-1, 1]) p.push(paintBy(loft((u, v) => [31 + u * 7, 10.9 - v * 2.1 + Math.sin(u * 30) * 0.05, 23.5 + s * v * 3], 14, 6), (x, y) => ((Math.floor(y * 3.3) & 1) ? '#8a7440' : '#a89052')));
      for (const x of [31, 38]) for (const s of [-1, 1]) p.push(at(pole(0.12, 0.12, 2.2), '#c8904c', [x, 11.4, 23.5 + s * 0.6], [s * 0.7, 0, 0]));
      // 建造中の船。竜骨と肋材
      p.push(paintBy(tube([[21, 7.4, 23], [23, 4.6, 23], [26, 4.2, 23], [29, 4.8, 23], [30.6, 8.2, 23]], () => 0.26, 30, 8), () => '#b0783c'));
      for (let k = 0; k < 6; k++) { const x = 23 + k * 1.2, w = 1.9 - Math.abs(k - 2.5) * 0.25; p.push(paintBy(tube([[x, 6.6, 23 - w], [x, 4.9, 23 - w * 0.7], [x, 4.35, 23], [x, 4.9, 23 + w * 0.7], [x, 6.6, 23 + w]], () => 0.12, 18, 6), () => (k % 2 ? '#d8a460' : '#c08c50'))); }
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) p.push(paintBy(tube([[22, 6.4 - k * 0.5, 23 + s * 0.7], [25.5, 5.6 - k * 0.55, 23 + s * (2.0 - k * 0.45)], [29.5, 6.2 - k * 0.5, 23 + s * 0.8]], () => 0.09, 24, 5), () => '#a8683a'));
      // 台と丸太と道具、灯
      for (let i = 0; i < 9; i++) p.push(at(pole(0.3, 0.3, 3.6, 10), i % 2 ? '#8a5c34' : '#a8743c', [33 + (i % 5) * 0.62, 6.3 + Math.floor(i / 5) * 0.55, 26.2], [Math.PI / 2, 0, 0]));
      for (const [x, z] of [[30.5, 27.4], [37.4, 27.4], [37.4, 32.6]]) { p.push(at(pole(0.07, 0.09, 1.3), '#4a2e18', [x, 6.65, z])); const b = new THREE.Mesh(ball(0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, 0.4), toneMapped: false })); b.position.set(x, 7.45, z); group.add(b); }
      // 竜の目をまだ入れていない彫りかけの頭
      const h = head('#d8a868', '#a8743c', '#c89050', null, new THREE.Color('#2a1808')); h.scale.setScalar(0.62); h.position.set(35.8, 7.3, 33.6); h.rotation.set(0, Math.PI * 1.15, 0); group.add(h);
      p.push(at(pole(0.55, 0.75, 9, 9), '#6a4426', [35.8, 1.6, 33.6]));
      // 丸太の陰で眠る猫
      p.push(at(ball(0.3), '#e89038', [30.9, 6.22, 27.6], [0, 0, 0], [1.3, 0.75, 1]), at(ball(0.19), '#f0a048', [31.3, 6.3, 27.75]), at(cone(0.07, 0.13), '#f0a048', [31.28, 6.5, 27.65]), at(cone(0.07, 0.13), '#f0a048', [31.4, 6.48, 27.85]), at(torus(0.3, 0.07, 14, Math.PI), '#c87028', [30.75, 6.12, 27.75], [Math.PI / 2, 0, 0.5]));
      add(p); add(q, stone());
    }
    // ───── 進水のころ
    {
      const p = [];
      for (let z = 13.6; z < 27; z += 1.15) { const y = 1.2 + 4.8 * (z - 13) / 14; p.push(paintBy(pole(0.26, 0.26, 5.4, 10).rotateZ(Math.PI / 2).translate(18, y - 0.3, z), () => (r() < 0.5 ? '#c89458' : '#a87840'))); }
      for (const x of [15.6, 20.4]) p.push(paintBy(tube([[x, 5.5, 27.4], [x, 3.1, 20], [x, 0.7, 12.6]], () => 0.2, 20, 8), () => '#6a4020'));
      for (let z = 14; z < 27; z += 4) for (const x of [15.6, 20.4]) p.push(at(pole(0.16, 0.2, 6), '#5a3a20', [x, 1.2 + 4.8 * (z - 13) / 14 - 3.3, z]));
      add(p);
    }
    // 水の翼。玉がころを下りきる所で両側に立つ
    {
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
      const feather = (L, ang, W) => {
        const geo = loft((u, v) => { const x = u * L, bow = Math.sin(u * 2.4) * 0.7, w = W * Math.sin(Math.PI * (0.12 + u * 0.86)) * (1 + 0.12 * Math.sin(u * 40)); return [x * Math.cos(ang), x * Math.sin(ang) + bow - u * u * 0.9 + (v - 0.5) * w, (v - 0.5) * w * 0.7]; }, 24, 4);
        const at = geo.attributes.position, col = [], white = new THREE.Color('#ffffff'), sea = new THREE.Color('#3fb8bc');
        for (let i = 0; i < at.count; i++) { const c = sea.clone().lerp(white, clamp(Math.hypot(at.getX(i), at.getY(i)) / L * 1.3 - 0.1)); col.push(c.r, c.g, c.b); }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        return geo;
      };
      const wings = [-1, 1].map((side) => {
        const parts = [];
        for (let k = 0; k < 9; k++) { const f = k / 8; parts.push(feather(3 + Math.sin(f * 2.6) * 4.2, 0.2 + f * 1.15, 1.05).translate(0, 0, (f - 0.5) * 1.6)); }
        const w = fx(new THREE.Mesh(mergeGeometries(parts), mat));
        w.position.set(18 + side * 2.3, 0.6, 13.6); w.userData.side = side; group.add(w); return w;
      });
      const N = 160, m = puffs(N, puffMat('#f2fdff', 0.7)); group.add(m);
      let t0 = -9;
      anim.push((t, w) => {
        const b = w.ball;
        if (w.t < t0) t0 = -9;
        if (b.x > 14 && b.x < 22 && b.z < 17 && b.z > 9 && b.y < 4 && w.t - t0 > 4) t0 = w.t;
        const a = w.t - t0, on = a >= 0 && a < 2.8; m.visible = on; wings.forEach((q) => { q.visible = on; }); if (!on) return;
        const up = Math.sin(clamp(a / 0.9) * Math.PI / 2), fade = 1 - ease(1.5, 2.8, a);
        mat.opacity = 0.82 * fade;
        for (const q of wings) { const side = q.userData.side; q.scale.set(side * (0.3 + 0.7 * up), up * (1 - ease(1.4, 2.8, a) * 0.6), 1); q.rotation.y = side * 0.55; }
        for (let i = 0; i < N; i++) {
          const side = i % 2 ? 1 : -1, f = (i * 0.618) % 1, ang = 0.2 + ((i * 0.37) % 1) * 1.2, L = (2 + f * 3.8) * up;
          setPuff(m, i, 18 + side * (2.3 + Math.cos(ang) * L), Math.max(-0.2, Math.sin(ang) * L - Math.max(0, a - 1.1) ** 2 * 2.2), 13.6 + Math.sin(i * 7.1) * 1.4, (0.12 + (i % 5) * 0.05) * fade);
        }
        m.instanceMatrix.needsUpdate = true;
      });
    }
    // ───── 櫂と、漕ぐ船
    {
      const O_ = stageData.OARS, oar = stageData.oar, ship = hull(12.5, 1.9, 2.0, 1.3).map((q) => q.applyMatrix4(place([8.5, 1.7, 5.4])));
      ship.push(at(block(11, 0.2, 3), '#b88450', [8.5, 1.35, 5.4]));
      const n = 19, blades = [], mat = phys({ color: '#d8a868', roughness: 0.55, side: THREE.DoubleSide });
      const blade = loft((u, v) => { const a = u * TAU, x = Math.cos(a) * 0.3 * Math.pow(Math.abs(Math.cos(a)), -0.4), z = Math.sin(a) * 1.62 * Math.pow(Math.abs(Math.sin(a)) + 1e-4, -0.35); return [x * v, -0.0, z * v]; }, 24, 3);
      for (let i = 0; i < n; i++) {
        const x = O_.x0 - 0.15 - (i / (n - 1)) * (O_.x0 - O_.x1 - 0.3), o = new THREE.Group();
        const b = new THREE.Mesh(blade, mat); b.position.set(0, 0, O_.z); b.receiveShadow = b.castShadow = true;
        const tip = new THREE.Mesh(block(0.5, 0.1, 0.2), once('tip', () => phys({ color: '#b83a2c', roughness: 0.5 }))); tip.position.set(0, 0.12, O_.z + 1.55);
        const shaft = new THREE.Mesh(pole(0.09, 0.09, 3.0), once('shaft', () => phys({ color: '#8a5a30', roughness: 0.6 }))); shaft.rotation.x = Math.PI / 2 - 0.1; shaft.position.set(0, -0.2, O_.z - 2.4);
        o.add(b, tip, shaft); o.position.x = x; group.add(o); blades.push({ o, x });
      }
      anim.push((t, w) => { for (const q of blades) q.o.position.y = O_.h - 0.02 + oar(w.t, q.x); });
      // 帆柱と帆。帆の下の風で玉が浮く
      ship.push(at(pole(0.16, 0.22, 12), '#8a5a30', [-4.6, 6, 6.2]), at(pole(0.11, 0.11, 6), '#8a5a30', [-4.6, 11.4, 6.6], [0, 0, Math.PI / 2]));
      add(ship);
      const sail = new THREE.Mesh(loft((u, v) => [-7.4 + u * 5.6, 11.3 - v * 6.4 - Math.sin(u * Math.PI) * 0.3 * v, 6.7 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.85) * 1.2], 18, 14, 2, 1), wood('cloth')); sail.castShadow = true; group.add(sail);
      anim.push((t) => { sail.scale.z = 1; sail.position.z = Math.sin(t * 1.9) * 0.12; });
      // 漕ぎ手の代わりに、船には羊が乗っている
      const s = [];
      for (const [x, y, z] of [[11.6, 1.95, 5.2]]) { for (let i = 0; i < 12; i++) s.push(at(ball(0.26, 8, 6), '#f4f0e8', [x + (r() - 0.5) * 0.7, y + r() * 0.3, z + (r() - 0.5) * 0.4])); s.push(at(ball(0.2), '#3a3030', [x + 0.55, y + 0.4, z + 0.2], [0, 0, 0], [1, 1.1, 0.9]), at(ball(0.07), '#3a3030', [x + 0.5, y + 0.62, z + 0.05]), at(ball(0.07), '#3a3030', [x + 0.5, y + 0.62, z + 0.4])); }
      add(s);
    }
    // ───── 甲板の船
    {
      const p = hull(9.4, 3.1, 3.2, 1.0).map((q) => q.applyMatrix4(place([-10, 5.2, 10.5])));
      p.push(at(block(5.8, 4.5, 4.6), '#4a2a18', [-10, 3.2, 10.5]));
      const mast = add([at(pole(0.2, 0.26, 9), '#8a5a30', [-10, 9.5, 7.4]), at(pole(0.12, 0.12, 5.4), '#8a5a30', [-10, 13.4, 7.4], [0, 0, Math.PI / 2])]);
      for (let k = 0; k < 4; k++) p.push(at(torus(0.3 - k * 0.05, 0.07, 14), '#d8b878', [-8 - k * 0.02, 6.05 + k * 0.09, 8.5], [Math.PI / 2, 0, 0]));
      add(p);
      const sail = new THREE.Mesh(loft((u, v) => [-12.6 + u * 5.2, 13.3 - v * 4.6, 7.4 - Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.9) * 1.1], 16, 12, 2, 1), wood('cloth')); group.add(sail);
      // 霧の岩場からは手前をふさぐので、たたむ
      anim.push((t, w) => { sail.position.z = Math.sin(t * 2.3) * 0.15; sail.visible = mast.visible = !(w.ball.x < -15 && w.ball.z < 14); });
    }
    // ───── 霧の黒岩
    {
      const q = [];
      for (let i = 0; i < 120; i++) {
        const z = -12 + r() * 25, s = r() < 0.5 ? -1 : 1, x = (z > 8 ? -19 : -19.5) + s * ((z > 8 ? 3.6 : z < -4 ? 4.4 : 3.2) + r() * 1.5), R = 0.5 + r() * r() * 1.3, top = z < -4 ? 14 : 10;
        if ((x > -17 && z > 7) || (x < -21 && z > 12)) continue;
        q.push(at(rock(R, 0), ['#2e3844', '#3e4a54', '#252e38'][i % 3], [x, top - 0.9 - r() * 2.5, z], [r(), r() * 3, r()], [1, 1.5 + r(), 1]));
      }
      for (let i = 0; i < 14; i++) { const a = r() * 3 - 0.5, x = -31 - r() * 9, z = 6 - r() * 10 + a, R = 1 + r() * 1.6; q.push(at(rock(R, 1), '#2a3440', [x, -0.5, z], [r(), r() * 3, r()], [0.8, 2.2 + r() * 2, 0.8])); }
      add(q, stone());
      // のぞくアザラシ
      const s = [at(ball(0.45), '#5a5048', [-24.2, 0.5, 5], [0, 0, 0], [1, 1.2, 1]), at(ball(0.2), '#8a7a68', [-23.85, 0.55, 5.3]), at(ball(0.06), '#111', [-23.8, 0.85, 5.25]), at(ball(0.06), '#111', [-24.05, 0.85, 5.45]), at(ball(0.07), '#111', [-23.68, 0.62, 5.46])];
      const seal = add(s); anim.push((t) => { seal.position.y = Math.sin(t * 0.8) * 0.25; });
    }
    // ───── 霧の中で向き合う船の竜頭
    {
      const g = new THREE.Group(), p = hull(10, 1.8, 2.2, 1.8, ['#5a2a18', '#44200f']).map((q) => q.applyMatrix4(place([0, 1.8, 0])));
      p.push(paintBy(tube([[4.6, 3.0, 0], [6.4, 6, 0], [6.0, 9.5, 0], [6.6, 11.4, 0]], (u) => mix(0.55, 0.34, u), 26, 10), () => '#b86a30'));
      for (let k = 0; k < 9; k++) p.push(at(cone(0.3, 0.9, 4), '#e8b050', [5.0 + Math.sin(k / 9 * 3) * 0.9 - 0.2, 3.8 + k * 0.82, 0], [0, 0, 1.0], [1, 1, 0.3]));
      p.push(paintBy(tube([[-4.6, 3.2, 0], [-6, 5.5, 0], [-5.2, 7, 0], [-4.6, 6.2, 0]], (u) => mix(0.45, 0.1, u), 24, 8), () => '#b86a30'));
      p.push(at(pole(0.14, 0.18, 9), '#6a3a1c', [0, 6, 0]), at(pole(0.1, 0.1, 4.6), '#6a3a1c', [0, 9.6, 0], [Math.PI / 2, 0, 0]));
      for (let k = 0; k < 5; k++) p.push(at(block(0.1, 0.55 - 0.02 * k, 4.2 - k * 0.14), k % 2 ? '#e8dcc0' : '#b0483a', [0.12, 9.2 - k * 0.55, 0]));
      g.add(solid(p));
      const h = head('#c87832', '#8a3c18', '#f4c860', null, new THREE.Color(3, 2.2, 0.6)); h.scale.setScalar(1.15); h.position.set(6.9, 11.9, 0); h.rotation.y = Math.PI / 2; g.add(h);
      // 画面の左から、右の竜を見上げる向き
      g.position.set(-36.8, -0.6, 7.4); g.rotation.y = Math.PI / 4; group.add(g);
      h.scale.setScalar(1.6);
      anim.push((t) => { g.position.y = -0.6 + Math.sin(t * 0.9) * 0.2; g.rotation.z = Math.sin(t * 0.7) * 0.02; });
    }
    // ───── 島の竜
    {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map: tex('stone') });
      const h = head('#647e4c', '#46563c', '#93a868', mat, new THREE.Color('#2a2410'));
      h.scale.setScalar(3.6); group.add(h); this.beast = h.userData.eye; this.head = h;
      const p = [], trees = [];
      // 背の下の岩と、苔の岸
      for (let i = 0; i < 110; i++) { const x = -44 + r() * 27, z = r() < 0.6 ? -24.5 - r() * 2.5 : -17 - r() * 2.5 + (r() - 0.5), far = z < -21; const R = 0.8 + r() * 1.8, y = (far ? 5 : 3) * r() + (far ? 0 : -0.5); if (x < -36 && !far) continue; p.push(at(rock(R, 1), ['#62704e', '#4c5a48', '#7a8460'][i % 3], [x, y, z], [r(), r() * 3, r()])); }
      // 首の下の岩
      for (let i = 0; i < 40; i++) p.push(at(rock(1.3 + r() * 1.6, 1), i % 2 ? '#5a6a48' : '#48564a', [-39.5 + (r() - 0.5) * 8, -0.5 + r() * 5, -21 + (r() - 0.5) * 9], [r(), r() * 3, r()]));
      // 低い木
      const tree = (x, y, z, s) => { trees.push(at(pole(0.08, 0.12, 0.8), '#5a4028', [x, y + 0.3 * s, z], [0, 0, 0], s)); for (let k = 0; k < 3; k++) trees.push(at(cone(0.6 - k * 0.14, 0.75, 8), k % 2 ? '#2f6440' : '#3e7c48', [x, y + (0.8 + k * 0.42) * s, z], [0, k, 0], s)); };
      for (const [x, y, z] of [[-19.5, 13.2, -25.3], [-13, 13.3, -22.6], [-10.5, 10.6, -23.4], [-46.5, 13.6, -25.5], [-44.6, 11.6, -24], [-41, 16.4, -29.5], [-46, 17.4, -31]]) tree(x, y, z, 0.8 + r() * 0.5);
      add(p, stone()); add(trees);
      // 鼻の上の鳥の巣
      const nest = [at(torus(0.9, 0.3, 24), '#8a6a3c', [-42.6, 16.0, -23.2], [Math.PI / 2, 0, 0]), at(ball(0.45), '#f4f4f0', [-42.7, 16.35, -23.3], [0, 0, 0], [1.2, 1, 1]), at(ball(0.26), '#f4f4f0', [-42.2, 16.75, -22.95]), at(cone(0.09, 0.3), '#f0a030', [-41.95, 16.72, -22.75], [1.4, 0, -0.8]), at(ball(0.2), '#e8d8b0', [-43.1, 16.15, -22.8], [0, 0, 0], [1, 1.3, 1])];
      add(nest);
    }
    // ───── 霧の帯
    {
      const N = 70, m = puffs(N, puffMat('#d4dee0', 0.16)); group.add(m); this.mist = m;
      const pts = [...Array(N)].map(() => [-14 - r() * 34, 3 + r() * 9, 8 - r() * 40, 5 + r() * 8]);
      anim.push((t) => { pts.forEach(([x, y, z, s], i) => setPuff(m, i, x + Math.sin(t * 0.1 + i) * 1.5, y, z, s)); m.instanceMatrix.needsUpdate = true; });
    }
  },
  mood(t, w, { sun, fill, haze, bloom, scene, camera, dt }) {
    const b = w.ball, c = w.checkIndex;
    // ゴールして少し後に、締めの場面へ切り替える。1984 の画面は fixed を隠すので切り替えない
    this.fin = w.done ? Math.max((this.fin || 0) + dt, globalThis.RYUSEN_FIN ?? 0) : 0;
    const end = this.end, show = this.fin > 0.7 && end.g.parent.visible;
    end.g.visible = show;
    // カメラの距離は、締めに入る前の値に戻す
    if (!show && this.dist) { camera.position.setLength(this.dist); this.dist = 0; }
    if (show) {
      this.dist ||= camera.position.length();
      const a = this.fin - 0.7, sky = scene.background;
      if (!this.painted && sky?.image?.getContext) { dawnSky(sky.image.getContext('2d'), sky.image.width, sky.image.height); sky.needsUpdate = true; sky.userData.n = -1; this.painted = true; }
      end.update(t, a);
      // 縦長の画面では、横幅が入るように画角を広げる
      const fov = 2 * Math.atan(Math.tan(Math.PI / 9) * Math.max(1, 1.35 / camera.aspect)) * 180 / Math.PI, base = end.g.position.clone().add(end.g.parent.position);
      const near = ease(0, 7, a), at3 = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(UPY, end.g.rotation.y).add(base);
      camera.fov = fov; camera.far = Math.max(camera.far, 420); camera.updateProjectionMatrix();
      camera.position.copy(at3(-1.7, 1.3, mix(26.5, 24, near))); camera.lookAt(at3(-1.5, 6.7, 0));
      haze.color.set('#e8c898'); haze.near = 80; haze.far = 400; bloom.strength = 0.5;
      return;
    }
    // 時間: 夜明け前 → 朝 → 嵐 → 霧 → 夕日
    const want = c < 0 ? (b.x > 23 ? 0 : 0.08) : c === 0 ? 0.2 : c <= 2 ? 0.27 : c === 3 ? 0.5 : c === 4 ? (b.x < -17 ? 0.75 : 0.55) : c === 5 ? (b.z < -15 ? 0.85 : 0.75) : 1;
    this.n = w.t < 0.3 ? want : (this.n ?? 0) + (want - (this.n ?? 0)) * (1 - Math.exp(-1.1 * dt));
    const n = this.n, sky = scene.background;
    if (sky?.image?.getContext && Math.abs((sky.userData.n ?? 0) - n) > 0.035) { sky.userData.n = n; paintSky(sky.image.getContext('2d'), sky.image.width, sky.image.height, n); sky.needsUpdate = true; }
    const lerp5 = (cols) => { const k = Math.min(3.999, n * 4), i = k | 0; return new THREE.Color(cols[i]).lerp(C.set(cols[i + 1]), k - i); };
    const num = (a) => { const k = Math.min(3.999, n * 4), i = k | 0; return mix(a[i], a[i + 1], k - i); };
    sun.color.copy(lerp5(['#ffb8a0', '#fff0d0', '#c8dce8', '#e8f0f4', '#ffc060'])); sun.intensity = num([2.3, 3.0, 1.8, 1.7, 3.2]);
    fill.color.copy(lerp5(['#6a78c8', '#a8c8f0', '#8aa8b8', '#c8d8e0', '#a070c0'])); fill.groundColor.copy(lerp5(['#402c38', '#706050', '#28404a', '#607078', '#805030'])); fill.intensity = num([0.6, 0.6, 0.8, 1.0, 0.65]);
    bloom.strength = num([0.55, 0.4, 0.35, 0.4, 0.55]);
    // 霧の岩場では、カメラを低くして向き合う 2 つの竜頭を見上げる
    const look = w.done ? 0 : ease(10, 6, b.z) * ease(-9, -3, b.z) * (b.x < -16 && b.x > -25 && b.y < 12 ? 1 : 0);
    this.up = w.t < 0.3 ? look : (this.up ?? 0) + (look - (this.up ?? 0)) * (1 - Math.exp(-1.6 * dt));
    const k = this.up, d = camera.position.length();
    this.home ||= new THREE.Vector3(1, 0.98, 1).normalize();
    camera.position.set(1, mix(0.98, 0.3, k), 1).setLength(d);
    camera.fov = 30 + 16 * k; camera.updateProjectionMatrix(); camera.lookAt(0, 4.6 * k, 0);
    haze.color.copy(skyAt(n, 2)); haze.near = d - 6 + 4 * k; haze.far = d + num([46, 60, 36, 26, 66]) + 34 * k;
    const s = this.sea; if (s) {
      s.sea.position.set(Math.round(b.x), -1.2, Math.round(b.z)); const u = s.u; u.o.value.copy(s.sea.position); u.t.value = w.t;
      u.amp.value = num([0.55, 0.7, 1.7, 0.6, 0.8]);
      u.deep.value.copy(lerp5(['#030e2c', '#032a3c', '#03221e', '#22404a', '#0a1a38'])); u.lit.value.copy(lerp5(['#0c3458', '#0c6870', '#11544a', '#4a7880', '#14465a']));
      u.path.value = num([0.6, 0.55, 0, 0, 1]);
      u.skyc.value.copy(skyAt(n, 1)); u.air.value.copy(skyAt(n, 2)); u.mist.value = num([0.55, 0.45, 0.75, 0.96, 0.55]); u.glint.value.copy(lerp5(['#ffc880', '#fff0c0', '#607880', '#808890', '#ffb040']));
    }
    if (this.mist) { this.mist.material.opacity = 0.17 * ease(0.55, 0.72, n) * (1 - ease(0.8, 0.95, n)); this.mist.visible = this.mist.material.opacity > 0.005; }
    // 霧の中では海から大きくそびえ、晴れると島の頭になる
    if (this.head) {
      this.rise = w.t < 0.3 ? 0 : b.z > -9 && b.x < -15 ? 1 : (this.rise ?? 0) * Math.exp(-0.8 * dt);
      const q = this.rise; this.head.position.set(mix(-47.5, -33, q), mix(14.2, 16, q), mix(-28, -27, q));
      this.head.scale.setScalar(mix(3.6, 5.6, q)); this.head.rotation.y = mix(Math.PI * 0.26, -Math.PI * 0.17, q);
    }
    if (this.beast) this.beast.color.set('#3a3418').lerp(C.setRGB(3.2, 2.4, 0.7), w.done ? 1 : ease(0.6, 0.75, n) * (1 - ease(0.85, 1, n)) * 0.7);
  },
};
