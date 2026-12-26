// 「夜の遊園地」の見た目。夕焼けから灯の夜、花火、朝もやへ。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -1.4;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const S = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mats = {};
const std = (key, o) => (mats[key] ||= phys(o));
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const POST = {
  uniforms: { night: { value: 0 } },
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float night;
    void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.3,.59,.11));
    c=mix(c,c*vec3(.9,.95,1.12),night*(1.-smoothstep(.2,.6,l)));
    c*=1.-.18*smoothstep(.4,.95,distance(v,vec2(.5,.52)));gl_FragColor=vec4(c,1.);}`,
};

// 時間の進み。0 夕焼け、0.35 青い時間、0.65 真夜中、0.85 花火、1 朝もや
const state = { p: 0, t: 0, wt: 0, lit: [1, 0, 0, 0, 0, 0, 0, 0], reached: 0, top: 0, doneAt: 0, flash: 0, flashCol: new THREE.Color() };
const ZONES = 8;

const zoneReached = (w) => {
  const b = w.ball, c = w.checkIndex;
  let z = 0;
  if (b.x > 4 || c >= 0) z = 1;
  if (b.x > 12 && b.x < 18 && b.z > -1) z = 2;
  if (c >= 0) z = 3;
  if (c >= 1) z = 4;
  if (c >= 2) z = 5;
  if (w.ride || w.rode) z = 6;
  if (c >= 3 && b.y > 2) z = 7;
  if (w.done) z = 7;
  return z;
};
const phaseTarget = (w) => {
  if (w.done) return state.doneAt && w.t - state.doneAt > 9 ? 1 : 0.85;
  const z = state.reached;
  return [0, 0.08, 0.2, 0.3, 0.42, 0.52, 0.66, 0.82][z];
};

// ── 形の道具 ──
const put = (g, p, rot, s) => {
  const o = new THREE.Object3D(); o.position.set(...p); if (rot) o.rotation.set(...rot); if (s) o.scale.set(...s); o.updateMatrix(); return g.applyMatrix4(o.matrix);
};
const paint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n;
};
const vmat = () => std('vcol', { vertexColors: true, roughness: 0.62, clearcoat: 0.3 });
const vmat2 = () => std('vcol2', { vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
const joined = (list, m = vmat()) => shade(new THREE.Mesh(mergeGeometries(list), m));
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const orb = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const torus = (r, t, a = 6, b = 48) => new THREE.TorusGeometry(r, t, a, b);
const bx = (w, h, d, x, y, z, c, rot) => paint(put(block(w, h, d), [x, y, z], rot), c);
const cy = (a, b, h, x, y, z, c, n, rot) => paint(put(pole(a, b, h, n), [x, y, z], rot), c);
const ob = (r, x, y, z, c, s) => paint(put(orb(r), [x, y, z], null, s), c);
const rod = (a, b, r, c, n = 6) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = pole(r, r, d.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return paint(g, c);
};
const fx = (o) => { o.userData.fx = true; return o; };

const haloTex = () => (mats.halo ||= canvasTex(128, (g, s) => {
  const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s);
}));

// ── 電球。[x, y, z, 色, 区間, またたき, ずれ, 大きさ] ──
// またたきは 0=ともったまま 1=流れる 2=ちらちら 3=交互
const lampMeshes = [];
const bulbLevel = (t, zone, pat, ph) => {
  const l = state.lit[zone];
  if (l < 0.02) return 0.035;
  const k = pat === 1 ? 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 7 - ph * 1.6), 3) : pat === 2 ? 0.7 + 0.3 * Math.sin(t * 9 + ph * 13) * Math.sin(t * 4.3 + ph * 7) : pat === 3 ? ((Math.floor(t * 2.4) + Math.floor(ph)) % 2 ? 1 : 0.4) : 0.92;
  return 0.035 + k * l;
};
const bulbGeo = () => (mats.bulbGeo ||= new THREE.OctahedronGeometry(1, 1));
function lamps(list, parent) {
  if (!list.length) return;
  const m = new THREE.InstancedMesh(bulbGeo(), (mats.bulb ||= new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })), list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => { o.position.set(b[0], b[1], b[2]); o.scale.setScalar(b[7] || 0.055); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set('#222')); });
  m.frustumCulled = false; fx(m); parent.add(m);
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), (mats.haloM ||= new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })), list.length);
  const q = new THREE.Object3D(); q.lookAt(1, 0.98, 1);
  list.forEach((b, i) => { q.position.set(b[0] + 0.02, b[1] + 0.02, b[2] + 0.02); q.scale.setScalar((b[7] || 0.055) * 7); q.updateMatrix(); halo.setMatrixAt(i, q.matrix); halo.setColorAt(i, c.set('#000')); });
  halo.frustumCulled = false; fx(halo); halo.renderOrder = 3; parent.add(halo);
  lampMeshes.push({ m, halo, list, col: list.map((b) => lin(b[3])) });
}
const tmpC = new THREE.Color();
function lightUp(t) {
  for (const L of lampMeshes) {
    L.list.forEach((b, i) => {
      const k = bulbLevel(t, b[4], b[5], b[6]);
      L.m.setColorAt(i, tmpC.copy(L.col[i]).multiplyScalar(k * 2.1)); L.halo.setColorAt(i, tmpC.copy(L.col[i]).multiplyScalar(k > 0.1 ? k * 0.34 : 0));
    });
    L.m.instanceColor.needsUpdate = true; L.halo.instanceColor.needsUpdate = true;
  }
}
// 垂れ下がる電球の列。風で少し揺れる
function strand(out, wires, a, b, sag, n, color, zone, pat) {
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const k = i / n, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k];
    wires.push(rod(prev, p, 0.008, '#2a1c24', 4)); prev = p;
    if (i < n) out.push([p[0], p[1] - 0.06, p[2], Array.isArray(color) ? color[i % color.length] : color, zone, pat, i, 0.05]);
  }
}

// ── 床の材料。1 枚が 4×4 マス ──
const speck = (g, s, r, cols, n, max = 3, a = 0.3) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = a * (0.4 + r()); const w = 1 + r() * max; g.fillRect(r() * s, r() * s, w, w); }
  g.globalAlpha = 1;
};
const planks = (base, cols, gold) => (g, s) => {
  const r = rng(base.length * 31 + cols.length + (gold ? 7 : 0));
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  const h = s / 12;
  for (let j = 0; j < 12; j++) {
    let x = -r() * s / 2;
    while (x < s) { const w = s * (0.3 + r() * 0.35); g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x + 2, j * h + 2, w - 4, h - 4); x += w; }
    g.fillStyle = 'rgba(30,10,10,.5)'; g.fillRect(0, j * h, s, 2);
    g.fillStyle = 'rgba(255,230,190,.18)'; g.fillRect(0, j * h + 2, s, 2);
  }
  // ペンキの欠けと木の筋
  speck(g, s, r, ['#3a1c14', '#ffe0b0'], 2600, 5, 0.25);
  for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(40,15,8,.22)'; g.lineWidth = 1; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + r() * 60, y + r() * 3); g.stroke(); }
  if (gold) { g.strokeStyle = '#e8b84c'; g.lineWidth = 4; for (let i = 0; i <= 2; i++) { g.strokeRect(i * s / 2 - 8, -10, 16, s + 20); } }
};
const DRAW = {
  cloth: planks('#4a1c24', ['#a8343c', '#b8404a', '#94303a'], true),
  fair: planks('#4a3018', ['#c88a4c', '#b87c44', '#d49a58', '#a86c3c']),
  station: planks('#2c2038', ['#8a5a8c', '#7a4c80', '#96649a'], true),
  tower: planks('#4a3410', ['#e8b050', '#d89c40', '#f0c068'], true),
  parlor: (g, s) => {
    const r = rng(8), n = 8, c = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = (i + j) % 2 ? '#ffd35a' : '#6a3aa0'; g.fillRect(i * c, j * c, c, c); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(i * c + 6, j * c + 6, c - 12, 5); g.strokeStyle = 'rgba(30,10,40,.5)'; g.lineWidth = 3; g.strokeRect(i * c, j * c, c, c); }
    speck(g, s, r, ['#1c0830', '#fff4d0'], 2200, 4, 0.22);
  },
  sweets: (g, s) => {
    const r = rng(9); g.fillStyle = '#b9b4c4'; g.fillRect(0, 0, s, s);
    g.lineWidth = 2; for (let i = 0; i < 500; i++) { g.strokeStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(60,50,90,.3)'; const x = r() * s, y = r() * s; g.beginPath(); g.arc(x, y, 8 + r() * 60, r() * 6, r() * 6 + 1); g.stroke(); }
    speck(g, s, r, ['#ff8ac0', '#ffc0da'], 700, 8, 0.4);
  },
  lawn: (g, s) => {
    const r = rng(10); g.fillStyle = '#c09862'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, w = 20 + r() * 60; g.fillStyle = r() < 0.55 ? 'rgba(120,80,48,.3)' : 'rgba(232,196,132,.35)'; for (const [a, b] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { g.beginPath(); g.ellipse(x + a, y + b, w, w * 0.6, i, 0, TAU); g.fill(); } }
    speck(g, s, r, ['#f0d8a0', '#8a5c34', '#e0b878'], 5000, 6, 0.55);
    speck(g, s, r, ['#e2484a', '#ffd35a', '#6ae0d0', '#f4f0e8'], 140, 7, 0.9); // 紙ふぶき
  },
  grass: (g, s) => {
    const r = rng(11); g.fillStyle = '#5a7458'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s, w = 20 + r() * 70; g.fillStyle = r() < 0.55 ? 'rgba(146,112,76,.45)' : 'rgba(100,150,104,.4)'; for (const [a, b] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { g.beginPath(); g.ellipse(x + a, y + b, w, w * 0.6, i, 0, TAU); g.fill(); } }
    g.lineWidth = 3; for (let i = 0; i < 3200; i++) { g.strokeStyle = ['#a4cc78', '#6ca466', '#c8d884', '#3c5438'][i % 4]; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y - 4 - r() * 9); g.stroke(); }
    speck(g, s, r, ['#f4e070', '#f4a0b0', '#e8e8d8'], 120, 5, 0.9);
  },
};
const map = (name) => (mats['t_' + name] ||= canvasTex(512, DRAW[name] || DRAW.fair));
const floorMat = (name) => {
  const k = DRAW[name] ? name : 'fair';
  return std('f_' + k, { map: map(k), bumpMap: map(k), bumpScale: 1.6, vertexColors: true, roughness: k === 'sweets' ? 0.22 : k === 'lawn' ? 0.9 : 0.42, metalness: k === 'sweets' ? 0.7 : 0, clearcoat: k === 'lawn' ? 0 : 0.5 });
};

// 縞の天幕の布。灯がともると内側の光が透ける
const stripeTex = (a, b) => (mats['s_' + a + b] ||= canvasTex(256, (g, s) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * s / 8, 0, s / 8, s); const q = g.createLinearGradient(i * s / 8, 0, (i + 1) * s / 8, 0); q.addColorStop(0, 'rgba(0,0,0,.28)'); q.addColorStop(0.45, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = q; g.fillRect(i * s / 8, 0, s / 8, s); }
  speck(g, s, rng(3), ['#000000', '#ffffff'], 1500, 2, 0.14);
}));
const tentMats = [];
function tentMat(a, b, zone) {
  const t = stripeTex(a, b), m = new THREE.MeshStandardMaterial({ map: t, emissive: lin('#ffb46a'), emissiveMap: t, emissiveIntensity: 0, roughness: 0.85, side: THREE.DoubleSide });
  tentMats.push({ m, zone }); return m;
}
// 天幕。丸い胴と、とがった屋根、波形のふち
function tent(g, lampsOut, x, z, r, h, a, b, zone, roofH = r * 0.8) {
  const m = tentMat(a, b, zone), body = shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 24, 1, true), m)); body.position.set(x, GROUND + h / 2, z); g.add(body);
  const prof = [[r * 1.16, 0], [r * 0.8, roofH * 0.28], [r * 0.4, roofH * 0.55], [0.04, roofH]].map(([p, q]) => new THREE.Vector2(p, q));
  const roof = shade(new THREE.Mesh(new THREE.LatheGeometry(prof, 24), m)); roof.position.set(x, GROUND + h, z); g.add(roof);
  const extra = [cy(0.04, 0.04, 0.7, x, GROUND + h + roofH + 0.3, z, '#e8b84c'), paint(put(cone(0.22, 0.34, 3), [x + 0.2, GROUND + h + roofH + 0.55, z], [0, 0, -Math.PI / 2], [1, 1.4, 0.15]), a)];
  for (let i = 0; i < 24; i++) { const q = (i / 24) * TAU; extra.push(paint(put(new THREE.CircleGeometry(r * 0.155, 8, Math.PI, Math.PI), [x + Math.cos(q) * r * 1.16, GROUND + h, z + Math.sin(q) * r * 1.16], [0, -q + Math.PI / 2, 0]), i % 2 ? a : b)); lampsOut.push([x + Math.cos(q) * r * 1.18, GROUND + h + 0.03, z + Math.sin(q) * r * 1.18, i % 2 ? '#ffd27a' : '#ff9a6a', zone, 1, i, 0.05]); }
  // 入口
  extra.push(paint(put(new THREE.CircleGeometry(r * 0.42, 20, 0, Math.PI), [x + r * 0.76, GROUND + h * 0.4, z + r * 0.76], [0, Math.PI / 4, 0]), '#2a1020'), paint(put(new THREE.PlaneGeometry(r * 0.84, h * 0.4), [x + r * 0.76, GROUND + h * 0.2, z + r * 0.76], [0, Math.PI / 4, 0]), '#2a1020'));
  g.add(joined(extra, vmat2()));
}

// ── 乗り物の小物 ──
const HORSE_COLS = ['#f4efe4', '#3a2a40', '#e8a84c', '#f4efe4'];
function horseShape(body, saddle) {
  const gold = '#f0c050';
  const p = [ob(0.2, 0, 0.62, 0, body, [1.7, 1, 0.85]), rod([0.24, 0.66, 0], [0.44, 0.95, 0], 0.1, body, 8), ob(0.12, 0.52, 0.99, 0, body, [1.5, 0.95, 0.85]),
    ob(0.04, 0.6, 1.03, 0.09, '#1c1018'), ob(0.13, -0.02, 0.78, 0, saddle, [1.3, 0.45, 1.35]), rod([0.3, 1.04, 0], [0.16, 0.7, 0], 0.045, gold), rod([-0.32, 0.66, 0], [-0.52, 0.42, 0], 0.06, gold),
    cy(0.03, 0.03, 1.9, 0, 1.15, 0, gold)];
  for (const [x, dz, k] of [[0.2, 0.1, 0.16], [0.24, -0.1, -0.02], [-0.22, 0.1, -0.14], [-0.2, -0.1, 0.04]]) p.push(rod([x, 0.54, dz], [x + k, 0.34, dz], 0.05, body), rod([x + k, 0.34, dz], [x + k * 0.6, 0.14, dz], 0.035, body), ob(0.045, x + k * 0.6, 0.12, dz, gold));
  for (let i = 0; i < 5; i++) p.push(ob(0.06, 0.28 + i * 0.045, 0.84 + i * 0.055, 0, gold, [1, 1, 0.5]));
  return p;
}
function tubShape() { // 回転木馬に紛れこんだ浴槽
  const p = [paint(put(new THREE.CylinderGeometry(0.3, 0.22, 0.26, 16, 1, true), [0, 0.45, 0], null, [1.5, 1, 1]), '#e8f4f4'), ob(0.2, 0, 0.36, 0, '#e8f4f4', [2, 0.35, 1.3]), paint(put(torus(0.3, 0.035, 6, 24), [0, 0.59, 0], [Math.PI / 2, 0, 0], [1.5, 1, 1]), '#f0c050'), cy(0.03, 0.03, 1.9, 0, 1.15, 0, '#f0c050')];
  for (let i = 0; i < 12; i++) p.push(ob(0.05 + hash(i, 3) * 0.06, (hash(i, 1) - 0.5) * 0.7, 0.58 + hash(i, 2) * 0.1, (hash(i, 4) - 0.5) * 0.4, '#ffffff'));
  for (const [a, b] of [[-0.3, 0.18], [0.3, 0.18], [-0.3, -0.18], [0.3, -0.18]]) p.push(ob(0.06, a, 0.2, b, '#f0c050'), rod([a, 0.2, b], [a, 0.34, b], 0.03, '#f0c050'));
  return p;
}
function duckShape(body) {
  return [ob(0.24, 0, 0.3, 0, body, [1.25, 0.9, 1]), ob(0.15, 0.17, 0.57, 0, body), paint(put(cone(0.07, 0.16, 10), [0.36, 0.55, 0], [0, 0, -Math.PI / 2], [0.6, 1, 1.3]), '#ff7a2a'),
    ob(0.028, 0.27, 0.62, 0.09, '#1c1018'), ob(0.028, 0.27, 0.62, -0.09, '#1c1018'), paint(put(cone(0.1, 0.22, 8), [-0.3, 0.38, 0], [0, 0, 0.9]), body), ob(0.1, -0.04, 0.34, 0.2, body, [1.5, 0.9, 0.4]), cy(0.08, 0.1, 0.06, 0, 0.05, 0, '#2a1c24', 12)];
}

function mover(m, kit) {
  const o = new THREE.Group();
  if (m.skin === 'duck') {
    o.add(joined(duckShape('#ffd83d')));
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.rotation.y = m.vz > 0.05 ? -Math.PI / 2 : m.vz < -0.05 ? Math.PI / 2 : o.rotation.y; o.scale.set(1 + k, 1 - k, 1 + k); o.rotation.z = Math.sin(t * 5 + m.a[0]) * 0.07; });
    return o;
  }
  if (m.skin === 'horse') {
    const i = kit.world.movers.filter((q) => q.skin === 'horse').indexOf(m);
    o.add(joined(i === 2 ? tubShape() : horseShape(HORSE_COLS[i], i % 2 ? '#e2484a' : '#2e8f9c')));
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), std('shade', { color: '#000', transparent: true, opacity: 0.45, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.userData.fx = true;
    const g = new THREE.Group(); g.add(o, shadow);
    kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); o.rotation.y = m.yaw + Math.PI / 2; shadow.position.set(m.px, 0.012, m.pz); shadow.scale.setScalar(1 - (m.lift || 0) * 0.3); });
    return g;
  }
  if (m.skin === 'carousel') {
    const tx = canvasTex(1024, (g, s) => {
      const c = s / 2; g.translate(c, c);
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#c93a4c' : '#f4e2bc'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, c, i / 16 * TAU, (i + 1) / 16 * TAU); g.fill(); }
      for (const [r, col, w] of [[c * 0.98, '#e8b84c', 24], [c * 0.82, '#2e6a8c', 14], [c * 0.44, '#e8b84c', 18], [c * 0.2, '#2e6a8c', 60]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
      for (let i = 0; i < 16; i++) { g.fillStyle = '#f0c050'; g.beginPath(); g.arc(Math.cos((i + 0.5) / 16 * TAU) * c * 0.9, Math.sin((i + 0.5) / 16 * TAU) * c * 0.9, 13, 0, TAU); g.fill(); }
      g.translate(-c, -c); speck(g, s, rng(12), ['#2a0c10', '#ffffff'], 3000, 4, 0.2);
    });
    const top = shade(new THREE.Mesh(new THREE.CircleGeometry(m.r, 64), phys({ map: tx, roughness: 0.35, clearcoat: 0.7 }))); top.rotation.x = -Math.PI / 2; top.position.y = 0.002; o.add(top);
    const skirt = [paint(put(new THREE.CylinderGeometry(m.r, m.r, 0.5, 64, 1, true), [0, -0.25, 0]), '#2e6a8c'), paint(put(torus(m.r, 0.05, 6, 80), [0, 0, 0], [Math.PI / 2, 0, 0]), '#e8b84c')];
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; skirt.push(ob(0.1, Math.cos(a) * m.r * 1.01, -0.28, Math.sin(a) * m.r * 1.01, i % 2 ? '#e8b84c' : '#f4e2bc', [1, 1.5, 1])); }
    o.add(joined(skirt));
    const bl = []; for (let i = 0; i < 32; i++) { const a = (i + 0.5) / 32 * TAU; bl.push([Math.cos(a) * (m.r + 0.06), -0.08, Math.sin(a) * (m.r + 0.06), ['#ff7aa8', '#ffe28a'][i % 2], 2, 1, i, 0.055]); }
    lamps(bl, o);
    o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
    return o;
  }
  if (m.type === 'wheel') return wheelFrame(m, kit);
  if (m.skin === 'lampwheel') return gondola(m, kit);
  return null;
}

// 大観覧車の輪。かごより奥に立てる
function wheelFrame(m, kit) {
  const g = new THREE.Group(), o = new THREE.Group(), z = m.z - 1.15, R = m.r;
  const parts = [paint(torus(R, 0.09, 8, 96), '#e8dccf'), paint(torus(R * 0.62, 0.05, 6, 72), '#d8485c'), paint(torus(R * 1.1, 0.04, 6, 96), '#d8485c'), paint(put(pole(0.55, 0.55, 0.3, 24), [0, 0, 0], [Math.PI / 2, 0, 0]), '#e8b84c')];
  const bl = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, s = Math.sin(a), c = -Math.cos(a);
    parts.push(rod([0, 0, 0], [s * R * 1.1, c * R * 1.1, 0], 0.035, '#e8dccf'));
    for (let k = 1; k <= 9; k++) bl.push([s * R * k / 9.2, c * R * k / 9.2, 0.14, ['#ff6a9a', '#ffd35a', '#6ae0d0'][Math.floor((k - 1) / 3)], 7, 1, 9 - k + i * 0.5, 0.06]);
  }
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; bl.push([Math.sin(a) * R * 1.1, -Math.cos(a) * R * 1.1, 0.12, ['#fff0c0', '#ff8a5a'][i % 2], 7, 1, i * 0.4, 0.07]); }
  for (let i = 0; i < 6; i++) { // 乗り場の枝
    const a = i / 6 * TAU; parts.push(ob(0.16, Math.sin(a) * R, -Math.cos(a) * R, 0.05, '#e8b84c'));
  }
  o.add(joined(parts)); lamps(bl, o);
  o.position.set(m.x, m.y, z);
  const leg = [];
  for (const s of [-1, 1]) leg.push(rod([m.x + s * 3.6, GROUND, z - 0.5], [m.x, m.y, z - 0.2], 0.16, '#4a5a8c', 10), rod([m.x + s * 3.6, GROUND, z - 0.5], [m.x + s * 1.8, (m.y + GROUND) / 2, z - 0.4], 0.06, '#4a5a8c'));
  leg.push(rod([m.x - 1.8, (m.y + GROUND) / 2, z - 0.4], [m.x + 1.8, (m.y + GROUND) / 2, z - 0.4], 0.08, '#4a5a8c'));
  g.add(o, joined(leg));
  kit.anim.push(() => { const k = kit.world.movers.find((q) => q === m); o.rotation.z = k.yaw; });
  return g;
}
function gondola(m, kit) {
  const o = new THREE.Group(), i = m.wheel.i, col = ['#e2484a', '#2e8f9c', '#e8a83c', '#8a5cc0', '#d8628c', '#4a86c8'][i % 6], hw = m.hw, hd = m.hd;
  const floor = joined([bx(hw * 2, 0.12, hd * 2, 0, -0.06, 0, col), bx(hw * 1.4, 0.2, hd * 1.4, 0, -0.24, 0, '#e8b84c')]);
  o.add(floor);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 - 0.2, hd * 2 - 0.2), std('deck', { map: map('fair'), roughness: 0.45, clearcoat: 0.5 })); deck.rotation.x = -Math.PI / 2; deck.position.y = 0.006; deck.receiveShadow = true; o.add(deck);
  const wall = (w, d, x, z, h) => joined([bx(w, h, d, x, h / 2, z, col), bx(w + 0.06, 0.06, d + 0.06, x, h, z, '#f0c050')]);
  o.add(wall(0.1, hd * 2, -hw + 0.05, 0, 0.45), wall(0.1, hd * 2, hw - 0.05, 0, 0.22));
  const gs = wall(hw * 2, 0.1, 0, hd - 0.05, 0.22), gn = wall(hw * 2, 0.1, 0, -hd + 0.05, 0.45); o.add(gs, gn);
  // 奥の二隅の支柱と、吊り手の輪。玉の上はふさがない
  o.add(joined([rod([-hw, 0.4, -hd], [-0.2, 1.7, -1.15], 0.055, '#f0c050'), rod([hw, 0.4, -hd], [0.2, 1.7, -1.15], 0.055, '#f0c050'), paint(put(torus(0.14, 0.04, 6, 16), [0, 1.7, -1.15]), '#f0c050')]));
  const bl = []; for (let k = 0; k < 8; k++) bl.push([-hw + k * hw * 2 / 7, -0.12, hd + 0.03, col === '#e2484a' ? '#ffd35a' : '#ff9a7a', 7, 3, k + i, 0.045]);
  lamps(bl, o);
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); gs.visible = m.open !== 's'; gn.visible = m.open !== 'n'; });
  return o;
}

// ── 地面と背景 ──
const STREET = [-11, -27, 48, 15];
const cobbleTex = () => (mats.cobble ||= canvasTex(1024, (c, q) => {
  const r = rng(91), n = 18, w = q / n;
  c.fillStyle = '#6c5860'; c.fillRect(0, 0, q, q);
  for (let j = 0; j < n; j++) for (let i = 0; i <= n; i++) {
    const x = (i - (j % 2) * 0.5 + (r() - 0.5) * 0.16) * w, y = (j + (r() - 0.5) * 0.12) * w, col = ['#b09690', '#a89094', '#b8a090', '#9c8a94', '#aa927e'][Math.floor(hash(i % n, j) * 5)];
    for (const dx of [0, q]) {
      c.fillStyle = col; c.beginPath(); c.roundRect(x + dx + 2, y + 2, w * (0.86 + hash(j, i % n) * 0.12) - 2, w - 4, w * 0.3); c.fill();
      c.fillStyle = 'rgba(255,236,214,.18)'; c.beginPath(); c.ellipse(x + dx + w * 0.42, y + w * 0.32, w * 0.24, w * 0.1, -0.5, 0, TAU); c.fill();
    }
  }
  for (let i = 0; i < 46; i++) { const x = r() * q, y = r() * q, R = 40 + r() * 110, v = c.createRadialGradient(x, y, 0, x, y, R); v.addColorStop(0, i % 3 ? 'rgba(40,24,48,.34)' : 'rgba(255,208,150,.26)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(x - R, y - R, R * 2, R * 2); }
  speck(c, q, r, ['#2a1c24', '#fff0d8'], 5000, 4, 0.2);
}));
const groveMats = [];
function ground(g, anim, r) {
  const [x0, z0, x1, z1] = STREET, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const t = cobbleTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 12, d / 12);
  const street = phys({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16, roughness: 0.46, metalness: 0.1, clearcoat: 0.25, clearcoatRoughness: 0.35, bumpMap: t, bumpScale: 2.5 });
  const p = shade(new THREE.Mesh(new THREE.PlaneGeometry(w, d), street)); p.rotation.x = -Math.PI / 2; p.position.set(cx, GROUND, cz); g.add(p);
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: '#080610', fog: false })); soil.rotation.x = -Math.PI / 2; soil.position.set(cx, GROUND - 0.03, cz); fx(soil); g.add(soil);
  // 花火の一瞬は石畳がその色に染まる
  const base = lin('#ffffff'), tint = new THREE.Color();
  anim.push(() => { street.emissive.copy(base).lerp(tint.copy(state.flashCol), Math.min(1, state.flash * 1.4)); street.emissiveIntensity = (0.16 + 0.55 * state.flash) * (1 - 0.6 * S(0.9, 1, state.p)); });
  // 水たまり。ふちはにじませる
  const water = canvasTex(256, (c, q) => {
    c.save(); c.filter = 'blur(6px)'; c.beginPath();
    for (let k = 0; k <= 16; k++) { const a = (k % 16) / 16 * TAU, R = q * 0.43 * (0.6 + hash(8, k % 16) * 0.4), x = q / 2 + Math.cos(a) * R, y = q / 2 + Math.sin(a) * R; k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.fillStyle = '#fff'; c.fill(); c.restore(); c.globalCompositeOperation = 'source-in';
    const v = c.createLinearGradient(0, 0, q, q); v.addColorStop(0, '#e8e8ff'); v.addColorStop(0.5, '#5a5a90'); v.addColorStop(1, '#b8b0e0'); c.fillStyle = v; c.fillRect(0, 0, q, q);
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 14; i++) { c.fillStyle = ['rgba(255,200,100,.85)', 'rgba(255,130,190,.6)', 'rgba(130,240,220,.55)', 'rgba(255,255,255,.7)'][i % 4]; c.beginPath(); c.ellipse(hash(i, 1) * q, hash(i, 2) * q, 4, 26, -Math.PI / 4, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'source-over';
  });
  const wm = phys({ map: water, transparent: true, depthWrite: false, opacity: 0.65, roughness: 0.5, metalness: 0.15, emissive: '#ffffff', emissiveMap: water, emissiveIntensity: 0.12 });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wm, 70), o = new THREE.Object3D();
  for (let i = 0; i < 70; i++) { const k = 0.8 + r() * 1.8; o.position.set(x0 + 2 + r() * (w - 4), GROUND + 0.015 + i * 0.0001, z0 + 2 + r() * (d - 4)); o.rotation.y = r() * 6; o.scale.set(k * 1.6, 1, k); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.frustumCulled = false; fx(im); g.add(im);
  anim.push(() => { wm.emissive.copy(lin('#ff9a6a')).lerp(lin('#8a86e0'), S(0, 0.3, state.p)).lerp(lin('#d8e0f0'), S(0.88, 1, state.p)); });
  // 黒い木立。通りの外を画面の外まで閉じる
  const tree = new THREE.IcosahedronGeometry(1, 0).scale(1, 1.25, 1).translate(0, 1, 0);
  // こずえは月明かりで少し明るい
  const tv = tree.attributes.position; tree.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: tv.count }, (_, i) => 0.25 + 0.75 * (tv.getY(i) / 2.3) ** 2).flatMap((k) => [k, k, k]), 3));
  const spots = [];
  for (let z = z0 - 20; z < z1 + 20; z += 2) for (let x = x0 - 20; x < x1 + 20; x += 2) {
    const inset = hash(Math.round(x / 5), Math.round(z / 5)) * 2.6 - 0.4;
    if (x > x0 + inset && x < x1 - inset && z > z0 + inset && z < z1 - inset) continue;
    const far = Math.max(x0 - x, x - x1, z0 - z, z - z1);
    if (far > 8 && hash(x, z + 1) < 0.45) continue;
    spots.push([x + (hash(x, z) - 0.5) * 1.6, z + (hash(z, x) - 0.5) * 1.6]);
  }
  const gm = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, fog: false }); groveMats.push(gm);
  const woods = new THREE.InstancedMesh(tree, gm, spots.length);
  spots.forEach(([x, z], i) => { const k = 1 + hash(i, 3) * 0.9, front = x > x1 || z > z1; o.position.set(x, GROUND, z); o.rotation.set(0, i, 0); o.scale.set(k * 1.15, k * (front ? 0.7 : 1 + hash(i, 5) * 0.5), k * 1.15); o.updateMatrix(); woods.setMatrixAt(i, o.matrix); woods.setColorAt(i, lin(['#20244a', '#2a2c56', '#343a6a', '#1e3048'][Math.floor(hash(i, 9) * 4)])); });
  woods.frustumCulled = false; fx(woods); g.add(woods);
  anim.push(() => { gm.color.setScalar(1 + 14 * S(0.9, 1, state.p)); });
}

const near = (cells, x, z, m) => cells.some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m);
const ROAD = [[0, 0, 12, 3], [11.5, -1.5, 17.5, 4.5], [13, -12, 17, -1], [16, -13.5, 22.5, -7.5], [22, -12, 28, -9], [25, -6, 35, 1], [31, -8, 35, -2]];

// 乗り物が占めている所 [x, z, 半径]
const TAKEN = [[-2.6, -4.6, 2.6], [6.5, -6, 3.4], [3, -12.5, 2.7], [9, -16.5, 3.8], [37.5, -13, 3.2], [1, 6.6, 1.8], [22, 6, 1.9], [16.5, -20, 2.6], [38.5, -5, 2.6], [9, -8.6, 2.7], [1.4, -0.9, 1.8], [8, -1.2, 3.8], [33, -3, 6.5], [14.5, 1.5, 3.8], [23.5, -12.5, 1.2], [19.5, -10.5, 3.4]];
const free = (track, x, z, m) => !near(ROAD, x, z, m) && !TAKEN.some(([a, b, q]) => Math.hypot(x - a, z - b) < q + m) && !track.some((p) => Math.hypot(x - p[0], z - p[2]) < m + 0.6);

// 屋台と行列
function stalls(g, anim, r, track, pools) {
  const body = [], glow = [], bl = [], folk = [], spots = [];
  const CLOTH = ['#d8485c', '#2e8f9c', '#e8a83c', '#7a4ca0', '#2e8f6c'];
  for (let tries = 0; tries < 900 && spots.length < 40; tries++) {
    // 通りの縁に並べ、残りは空いた所へ
    const i = spots.length, edge = tries < 260;
    let x = STREET[0] + 3 + r() * (STREET[2] - STREET[0] - 6), z = STREET[1] + 2.5 + r() * (STREET[3] - STREET[1] - 5);
    if (edge) { if (tries % 4 === 0) z = 10.5; else if (tries % 4 === 1) z = -22.5; else if (tries % 4 === 2) x = -6.5; else x = 43.5; }
    if (!free(track, x, z, 1.4) || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 3.4)) continue;
    spots.push([x, z]);
    const dx = 17 - x, dz = -5 - z, yaw = Math.abs(dx) * 0.7 > Math.abs(dz) ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : dz > 0 ? 0 : Math.PI;
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, GROUND, z), at = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(m).toArray();
    const col = CLOTH[i % CLOTH.length], part = [bx(1.8, 0.72, 0.7, 0, 0.36, 0, '#5a3424'), bx(1.9, 0.08, 0.82, 0, 0.74, 0, '#e8b84c'), bx(0.07, 1.8, 0.07, -0.88, 0.9, 0.34, '#e8dccf'), bx(0.07, 1.8, 0.07, 0.88, 0.9, 0.34, '#e8dccf')];
    for (let k = 0; k < 6; k++) part.push(bx(0.33, 0.07, 1.15, -0.825 + k * 0.33, 1.84, 0.1, k % 2 ? col : '#f4e2bc', [0.32, 0, 0]), bx(0.33, 0.2, 0.04, -0.825 + k * 0.33, 1.56, 0.68, k % 2 ? col : '#f4e2bc'));
    for (let k = 0; k < 5; k++) part.push(paint(put(new THREE.IcosahedronGeometry(0.12, 0), [-0.66 + k * 0.33, 0.9, 0.1]), ['#ff7aa8', '#ffd35a', '#e2484a', '#9ae070', '#ffffff'][(k + i) % 5]));
    for (const q of part) body.push(q.applyMatrix4(m));
    glow.push(bx(1.72, 0.95, 0.06, 0, 1.22, -0.36, i % 3 ? '#e89448' : '#f0b860').applyMatrix4(m));
    for (let k = 0; k < 5; k++) bl.push([...at(-0.8 + k * 0.4, 1.66, 0.72), ['#ffd27a', '#fff0c8'][k % 2], i % 2, 2, i + k, 0.05]);
    pools.push([...at(0, 0, 1.3), '#ff9a48', i % 2, 3.6]);
    // 店主と、店先の行列
    folk.push([...at(0.2, 0, -0.15), 1.05]);
    const n = i % 3 === 0 ? 7 : 2 + (i % 3), side = i % 2 ? 1 : -1;
    for (let k = 0; k < n; k++) { const q = at((k < 2 ? k * 0.3 - 0.2 : side * (k - 1) * 0.42), 0, 0.82 + (k < 2 ? k * 0.4 : 0.55 + hash(i, k) * 0.2)); if (free(track, q[0], q[2], 0.35)) folk.push([...q, 0.8 + hash(k, i) * 0.35]); }
  }
  // そぞろ歩きの人
  for (let i = 0, n = 0; i < 900 && n < 110; i++) {
    const x = STREET[0] + 1.5 + r() * (STREET[2] - STREET[0] - 3), z = STREET[1] + 1.5 + r() * (STREET[3] - STREET[1] - 3);
    if (!free(track, x, z, 0.5)) continue;
    n++; folk.push([x, GROUND, z, 0.75 + r() * 0.4]);
    if (i % 3 === 0 && free(track, x + 0.4, z + 0.15, 0.5)) folk.push([x + 0.4, GROUND, z + 0.15, 0.55 + r() * 0.5]);
  }
  const booths = joined(body); booths.castShadow = false; g.add(booths, joined(glow, (mats.stallGlow ||= new THREE.MeshBasicMaterial({ vertexColors: true }))));
  lamps(bl, g);
  const person = mergeGeometries([new THREE.CylinderGeometry(0.13, 0.2, 0.55, 6).translate(0, 0.62, 0).toNonIndexed(), new THREE.IcosahedronGeometry(0.14, 0).translate(0, 1.04, 0), new THREE.BoxGeometry(0.2, 0.36, 0.12).translate(0, 0.18, 0).toNonIndexed()]);
  const im = new THREE.InstancedMesh(person, new THREE.MeshBasicMaterial({ color: '#ffffff' }), folk.length), o = new THREE.Object3D(), c = new THREE.Color();
  folk.forEach((q, i) => { o.position.set(q[0], GROUND, q[2]); o.scale.setScalar(q[3]); o.rotation.y = hash(i, 7) * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(['#1a1024', '#241428', '#101828', '#2a1820'][i % 4])); });
  im.frustumCulled = false; fx(im); g.add(im);
}

function yard(g, anim, r, track) {
  const pools = [];
  stalls(g, anim, r, track, pools);
  // 電柱と電球の列
  const posts = [], wires = [], bl = [];
  const post = (x, z, h = 2.9) => { posts.push(cy(0.06, 0.09, h, x, GROUND + h / 2, z, '#4a3448'), paint(put(new THREE.IcosahedronGeometry(0.11, 0), [x, GROUND + h + 0.06, z]), '#e8b84c')); return [x, GROUND + h, z]; };
  const run = (pts, color, zone, pat, sag = 0.45) => { const tops = pts.map(([x, z]) => post(x, z)); for (let i = 1; i < tops.length; i++) strand(bl, wires, tops[i - 1], tops[i], sag, 10, color, zone, pat); };
  run([[-1.2, -1], [2.5, -1.4], [6.5, -1.6]], ['#ffc860', '#ffe0a0'], 0, 2);
  run([[6.5, -1.6], [10, -1.6], [11.5, -2.8]], ['#ffb04a', '#ff7a4a'], 1, 1);
  run([[-1.2, 3.8], [3, 4.2], [7.5, 4], [11.5, 5.2]], ['#ffc860', '#ffe0a0'], 1, 2);
  run([[11.5, 5.2], [15, 6], [18.5, 4.4], [19, 1], [18.2, -2]], ['#ff7aa8', '#ffd0e0'], 2, 1);
  run([[11.8, -2.8], [11.6, -6], [11.6, -9.5], [12, -13]], ['#7af0c0', '#d0ff9a'], 3, 3);
  run([[18.2, -2], [18.3, -5], [18, -7.3], [22.6, -7.4]], ['#c49aff', '#7ac8ff'], 4, 2);
  run([[22.6, -7.4], [26, -7.8], [29.6, -9]], ['#fff2c8', '#ffd35a'], 5, 1);
  run([[24.5, 1.8], [28, 2.4], [32, 2.2], [36, 1.4], [36.4, -2.6]], ['#ff6a9a', '#ffd35a', '#6ae0d0'], 7, 3);
  // 通りの頭の上に渡した列
  const OVER = [[-8, 12, 8, 12], [8, 12, 26, 12.5], [26, 12.5, 46, 12], [-8, 12, -8.5, -5], [-8.5, -5, -8, -24], [-8, -24, 14, -24.5], [14, -24.5, 30, -23], [30, -23, 45, -24], [45, -24, 45, -6], [45, -6, 46, 12],
    [-8, 6, 2, 9], [28, 8, 44, 5], [27, -20, 43, -19], [-7, -9, 2, -18], [-2, -21, 12, -21], [39, 1, 45, 9], [26, -17, 34, -21]];
  OVER.forEach(([ax, az, bx2, bz], i) => {
    const n = Math.max(1, Math.round(Math.hypot(bx2 - ax, bz - az) / 8)), col = [['#ffd27a', '#fff0c8'], ['#ff7aa8', '#ffd35a'], ['#6ae0d0', '#fff0c8'], ['#ffb04a', '#ff6a5a']][i % 4];
    run(Array.from({ length: n + 1 }, (_, k) => [ax + (bx2 - ax) * k / n, az + (bz - az) * k / n]), col, i % 3 === 2 ? 1 : 0, i % 4 === 1 ? 1 : 2, 0.6);
    for (let k = 0; k < n; k++) { const x = ax + (bx2 - ax) * (k + 0.5) / n, z = az + (bz - az) * (k + 0.5) / n; pools.push([x, GROUND, z, col[0], 0, 5]); }
  });
  const lines = [joined(posts), joined(wires, std('wire', { vertexColors: true, roughness: 0.6 }))]; for (const q of lines) q.castShadow = false; g.add(...lines);
  const sway = new THREE.Group(); lamps(bl, sway); g.add(sway);
  anim.push((t) => { sway.position.set(Math.sin(t * 1.3) * 0.015, Math.sin(t * 2.1) * 0.012, 0); });
  // 濡れた地面に縦にのびる映り込み
  const streaks = [];
  for (const b of bl) streaks.push(b);
  for (let i = 0; i < 90; i++) { const x = -8 + r() * 53, z = -24 + r() * 37; if (!near(ROAD, x, z, 0.4)) streaks.push([x, 0, z, ['#ffc860', '#ff7aa8', '#7af0c0', '#7ac8ff'][i % 4], Math.min(7, Math.floor(x / 5) + 0 < 0 ? 0 : Math.floor(clamp(x / 5, 0, 7))), 2, i]); }
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), streaks.length), o = new THREE.Object3D(), c = new THREE.Color();
  streaks.forEach((b, i) => { o.position.set(b[0] + 0.5, GROUND + 0.04, b[2] + 0.5); o.rotation.set(-Math.PI / 2, 0, Math.PI / 4); o.scale.set(0.34, 2.1 + hash(i, 2), 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set('#000')); });
  fx(im); im.frustumCulled = false; g.add(im);
  const cols = streaks.map((b) => lin(b[3]));
  anim.push((t) => { streaks.forEach((b, i) => { const k = state.lit[b[4]]; im.setColorAt(i, tmpC.copy(cols[i]).multiplyScalar(k * 0.3 * (0.85 + 0.15 * Math.sin(t * 3 + i)) * (1 - S(0.9, 1, state.p)))); }); im.instanceColor.needsUpdate = true; });
  const pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), pools.length);
  pools.forEach((q, i) => { o.rotation.set(0, 0, 0); o.position.set(q[0], GROUND + 0.03, q[2]); o.scale.setScalar(q[5]); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); pm.setColorAt(i, c.set('#000')); });
  pm.frustumCulled = false; fx(pm); g.add(pm);
  const pc = pools.map((q) => lin(q[3]));
  anim.push(() => { pools.forEach((q, i) => pm.setColorAt(i, tmpC.copy(pc[i]).multiplyScalar(state.lit[q[4]] * 0.12 * (1 - S(0.9, 1, state.p))))); pm.instanceColor.needsUpdate = true; });
}

// 遠くの乗り物と出店。全部の灯がともると回りだす
function rides(g, anim, r) {
  const bl = [];
  tent(g, bl, -2.6, -4.6, 1.9, 2, '#d8485c', '#f4e2bc', 1);
  tent(g, bl, 6.5, -6, 2.6, 2.4, '#2e6a8c', '#f4e2bc', 2);
  tent(g, bl, 3, -12.5, 2, 1.8, '#8a4ca0', '#ffd35a', 3);
  tent(g, bl, 9, -16.5, 3, 2.6, '#d8485c', '#ffd35a', 4);
  tent(g, bl, 37.5, -13, 2.4, 2.2, '#2e8f6c', '#f4e2bc', 5);
  tent(g, bl, 1, 6.6, 1.3, 1, '#e8a83c', '#d8485c', 1);
  tent(g, bl, 22, 6, 1.4, 1.1, '#2e6a8c', '#ffd35a', 2);
  // 回るブランコ
  const swing = (x, z, h) => {
    const top = new THREE.Group(); top.position.set(x, GROUND + h, z); g.add(top);
    g.add(joined([cy(0.18, 0.34, h, x, GROUND + h / 2, z, '#e8dccf', 16), cy(1.3, 1.45, 0.3, x, GROUND + 0.15, z, '#2e6a8c', 24)]));
    const roof = [paint(put(cone(1.9, 0.9, 16), [0, 0.45, 0]), '#d8485c'), paint(put(torus(1.9, 0.08, 6, 48), [0, 0, 0], [Math.PI / 2, 0, 0]), '#e8b84c'), ob(0.2, 0, 1, 0, '#e8b84c')], lb = [];
    top.add(joined(roof));
    const chains = new THREE.Group(); top.add(chains); const seats = [];
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, s = new THREE.Group(); s.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75); s.rotation.y = -a;
      const inner = new THREE.Group(); inner.add(joined([rod([0, 0, 0.14], [0, -1.7, 0.14], 0.012, '#c8c8d8', 4), rod([0, 0, -0.14], [0, -1.7, -0.14], 0.012, '#c8c8d8', 4), bx(0.3, 0.07, 0.36, 0, -1.72, 0, ['#ffd35a', '#6ae0d0', '#ff7aa8'][i % 3]), bx(0.06, 0.28, 0.36, -0.14, -1.58, 0, '#e8dccf')])); s.add(inner); chains.add(s); seats.push(inner);
    }
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; lb.push([Math.cos(a) * 1.95, -0.06, Math.sin(a) * 1.95, ['#ffd35a', '#6ae0d0'][i % 2], 5, 1, i, 0.065]); }
    lamps(lb, top);
    let ang = 0, last = 0, sp = 0;
    anim.push((t) => { const dt = clamp(t - last, 0, 0.1); last = t; sp += (state.lit[6] - sp) * dt * 0.8; ang += dt * sp * 1.1; top.rotation.y = ang; for (const s of seats) s.rotation.z = sp * 0.62; });
  };
  swing(16.5, -20, 3.4); swing(38.5, -5, 3);
  // 回るカップ
  const cups = new THREE.Group(); cups.position.set(9, GROUND + 0.2, -8.6); g.add(cups);
  cups.add(joined([cy(2.1, 2.2, 0.3, 0, 0, 0, '#5a3a6c', 40), paint(put(torus(2.1, 0.07, 6, 60), [0, 0.16, 0], [Math.PI / 2, 0, 0]), '#e8b84c')]));
  const list = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, c = new THREE.Group(), col = ['#ff7aa8', '#6ae0d0', '#ffd35a', '#c49aff', '#f4f0e8'][i];
    c.position.set(Math.cos(a) * 1.3, 0.15, Math.sin(a) * 1.3);
    c.add(joined([paint(put(new THREE.LatheGeometry([[0.01, 0.05], [0.3, 0.06], [0.45, 0.3], [0.52, 0.6], [0.47, 0.6], [0.4, 0.3]].map(([p, q]) => new THREE.Vector2(p, q)), 18), [0, 0, 0]), col), paint(put(torus(0.16, 0.045, 6, 16), [0.55, 0.36, 0]), col), cy(0.6, 0.62, 0.06, 0, 0.03, 0, '#e8dccf', 20)], std('cupm', { vertexColors: true, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })));
    cups.add(c); list.push(c);
  }
  const cb = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; cb.push([Math.cos(a) * 2.2, 0.02, Math.sin(a) * 2.2, '#ff9ac0', 3, 3, i, 0.06]); } lamps(cb, cups);
  let ca = 0, cl = 0;
  anim.push((t) => { const dt = clamp(t - cl, 0, 0.1); cl = t; ca += dt * state.lit[6] * 0.9; cups.rotation.y = ca; list.forEach((c, i) => { c.rotation.y = -ca * 2.3 + i; }); });
  lamps(bl, g);
  // 風船
  const bal = [];
  for (let i = 0; i < 16; i++) bal.push(ob(0.2, -0.9 + (i % 4) * 0.22 + r() * 0.1, 0.7 + Math.floor(i / 4) * 0.2, -1.2 + (i % 3) * 0.18, ['#e2484a', '#ffd35a', '#6ae0d0', '#c49aff'][i % 4], [1, 1.2, 1]));
  for (let i = 0; i < 8; i++) bal.push(rod([-0.55, -1.4, -1.0], [-0.9 + i * 0.1, 0.7, -1.1], 0.006, '#e8dccf', 3));
  g.add(joined(bal, std('balloon', { vertexColors: true, roughness: 0.18, clearcoat: 1 })));
  const loose = joined([ob(0.24, 0, 0, 0, '#e2484a', [1, 1.2, 1]), rod([0, -0.28, 0], [0.06, -1, 0], 0.006, '#e8dccf', 3)], std('balloon', {})); g.add(loose);
  anim.push((t) => { const k = (t * 0.06) % 1; loose.position.set(1 + Math.sin(t * 0.7) * 0.4 + k * 2, 0.2 + k * 9, -2 - k * 3); });
}

// 切符売り場と、眠る猫
function booth(g, anim) {
  const p = [bx(1.5, 1.5, 1, 1.4, 0.75 - 0.1, -0.9, '#2e8f9c'), bx(1.62, 0.12, 1.12, 1.4, 0.62, -0.9, '#e8b84c'), bx(0.8, 0.55, 0.05, 1.4, 1.02, -0.38, '#1c1028'), bx(1.62, 0.1, 1.12, 1.4, 1.45, -0.9, '#e8b84c'), bx(1.5, 1.4, 1, 1.4, -0.75, -0.9, '#24687a'),
    bx(0.5, 0.05, 0.3, 1.2, 0.76, -0.28, '#f4e2bc'), bx(0.14, 0.02, 0.22, 1.62, 0.79, -0.26, '#e2484a', [0, 0.4, 0])];
  for (let i = 0; i < 9; i++) p.push(paint(put(new THREE.CircleGeometry(0.1, 10, Math.PI, Math.PI), [0.68 + i * 0.18, 1.42, -0.33]), i % 2 ? '#d8485c' : '#f4e2bc'));
  g.add(joined(p, vmat2()));
  const roof = shade(new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.8, 8), tentMat('#d8485c', '#f4e2bc', 0))); roof.position.set(1.4, 1.9, -0.9); g.add(roof);
  const bl = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; bl.push([1.4 + Math.cos(a) * 1.18, 1.52, -0.9 + Math.sin(a) * 1.18, '#ffd27a', 0, 2, i, 0.05]); } lamps(bl, g);
  // 眠る猫。乗り場の椅子で丸くなる
  const cat = (x, y, z) => {
    const c = joined([ob(0.24, 0, 0.14, 0, '#e8953c', [1.25, 0.7, 1]), ob(0.13, 0.26, 0.2, 0.06, '#e8953c'), paint(put(cone(0.05, 0.1, 4), [0.24, 0.34, 0.01]), '#e8953c'), paint(put(cone(0.05, 0.1, 4), [0.33, 0.32, 0.12]), '#e8953c'), paint(put(torus(0.2, 0.05, 6, 20), [-0.04, 0.08, 0.06], [Math.PI / 2, 0, 0]), '#f4c078'), rod([0.33, 0.21, 0.19], [0.4, 0.21, 0.14], 0.008, '#3a1c10', 3)]);
    c.position.set(x, y, z); g.add(c); anim.push((t) => { c.scale.y = 1 + Math.sin(t * 1.8) * 0.06; });
  };
  g.add(joined([bx(1, 0.1, 0.5, 23.5, 0.22, -12.45, '#a86c3c'), bx(0.08, 1.7, 0.4, 23.1, -0.6, -12.45, '#7a4c2c'), bx(0.08, 1.7, 0.4, 23.9, -0.6, -12.45, '#7a4c2c')]));
  cat(23.45, 0.27, -12.45);
}

// 的当ての棚。アヒルの列が流れ、1 羽だけ後ろ向き
function gallery(g, anim) {
  const p = [bx(6.6, 2.4, 0.15, 8, 0.2, -1.05, '#3c2458'), bx(6.8, 0.14, 0.5, 8, 0.28, -0.75, '#e8b84c'), bx(6.8, 0.14, 0.4, 8, 1.02, -0.82, '#e8b84c'), bx(0.16, 3, 0.16, 4.6, 0.3, -0.6, '#d8485c'), bx(0.16, 3, 0.16, 11.4, 0.3, -0.6, '#d8485c'), bx(7, 0.2, 0.3, 8, 1.85, -0.75, '#d8485c'), bx(6.6, 1.1, 0.4, 8, -0.8, -0.75, '#8c3b3b')];
  for (let i = 0; i < 22; i++) p.push(paint(put(new THREE.CircleGeometry(0.16, 10, Math.PI, Math.PI), [4.75 + i * 0.31, 1.75, -0.58]), i % 2 ? '#d8485c' : '#f4e2bc'));
  for (const x of [5.6, 7.2, 8.8, 10.4]) for (const [rad, c, dz] of [[0.26, '#f4f0e8', 0], [0.18, '#d8485c', 0.01], [0.1, '#f4f0e8', 0.02], [0.04, '#d8485c', 0.03]]) p.push(paint(put(new THREE.CircleGeometry(rad, 20), [x, 1.38, -0.96 + dz]), c));
  g.add(joined(p, vmat2()));
  const ducks = [];
  for (let i = 0; i < 7; i++) { const d = joined(duckShape(i === 4 ? '#6ae0d0' : '#ffd83d')); d.scale.setScalar(0.85); g.add(d); ducks.push(d); }
  anim.push((t) => { ducks.forEach((d, i) => { const k = ((t * 0.45 + i * 0.9) % 6.3); d.position.set(4.85 + k, 0.36, -0.68); d.rotation.y = i === 4 ? Math.PI : 0; d.rotation.z = Math.sin(t * 4 + i) * 0.08; d.visible = k > 0.1; }); });
  const bl = []; for (let i = 0; i < 24; i++) bl.push([4.7 + i * 0.29, 1.98, -0.68, ['#ffb04a', '#ff7a4a', '#ffe0a0'][i % 3], 1, 1, i, 0.055]); lamps(bl, g);
}

// 回転木馬の屋根。玉を隠さないよう、奥の半分だけ
function canopy(g, anim, d) {
  const x = d.x, z = d.z, R = d.r + 0.45;
  const poles = [], bl = [];
  const a0 = Math.PI * 0.82, a1 = Math.PI * 1.68; // 奥(-x, -z)側
  for (let i = 0; i <= 6; i++) {
    const a = a0 + (a1 - a0) * i / 6, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R;
    if (i % 3 === 0) poles.push(cy(0.06, 0.08, 3.9, px, GROUND + 1.95, pz, '#f0c050'));
    poles.push(rod([px, 2.5, pz], [x - 0.9, 3.7, z - 0.9], 0.035, '#f0c050'));
  }
  for (let i = 0; i <= 30; i++) { const a = a0 + (a1 - a0) * i / 30; bl.push([x + Math.cos(a) * R, 2.42, z + Math.sin(a) * R, ['#ff7aa8', '#ffe28a', '#fff4e0'][i % 3], 2, 1, i, 0.065]); }
  g.add(joined(poles));
  const m = tentMat('#d8485c', '#f4e2bc', 2);
  const roof = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.7, R + 0.05, 1.2, 24, 1, true, Math.PI * 0.5 - a1, a1 - a0), m)); roof.position.set(x, 3.1, z); g.add(roof);
  const val = []; for (let i = 0; i < 18; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / 18; val.push(paint(put(new THREE.CircleGeometry(0.19, 10, Math.PI, Math.PI), [x + Math.cos(a) * (R + 0.05), 2.52, z + Math.sin(a) * (R + 0.05)], [0, -a + Math.PI / 2, 0]), i % 2 ? '#2e6a8c' : '#e8b84c')); }
  g.add(joined(val, vmat2()));
  lamps(bl, g);
  const crown = joined([paint(put(cone(0.72, 0.7, 16), [0, 0, 0]), '#e8b84c'), ob(0.16, 0, 0.5, 0, '#f0d070')]); crown.position.set(x, 4.05, z); g.add(crown);
}

// びっくりハウス。曲がる鏡と、傾いた家
function funhouse(g, anim, lean) {
  const mirrorTex = (seed, ballCol) => canvasTex(512, (c, s) => {
    const q = c.createLinearGradient(0, 0, s, s); q.addColorStop(0, '#d8e4ff'); q.addColorStop(0.45, '#8a9ac8'); q.addColorStop(0.55, '#c8d4f4'); q.addColorStop(1, '#6a5a90'); c.fillStyle = q; c.fillRect(0, 0, s, s);
    const r = rng(seed);
    for (let j = 0; j < 9; j++) { c.fillStyle = j % 2 ? 'rgba(106,58,160,.35)' : 'rgba(255,211,90,.35)'; c.beginPath(); for (let x = 0; x <= s; x += 16) c.lineTo(x, s * 0.72 + j * 18 + Math.sin(x / 60 + j) * 14); c.lineTo(s, s); c.lineTo(0, s); c.fill(); }
    // うつった玉。ぐにゃりとのびる
    c.save(); c.translate(s / 2, s * 0.62); c.fillStyle = ballCol; c.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * TAU, w = 66 + Math.sin(t * 3 + seed) * 26; c.lineTo(Math.cos(t) * w * 0.8, Math.sin(t) * w * (seed % 2 ? 1.7 : 0.7)); } c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-20, -34, 13, 22, 0.5, 0, TAU); c.fill(); c.restore();
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,255,255,.16)'; const x = r() * s; c.fillRect(x, 0, 3 + r() * 10, s); }
  });
  const frame = [], bl = [];
  [-2.3, -4.6, -6.9].forEach((z, i) => {
    const geo = new THREE.PlaneGeometry(1.7, 2.2, 24, 24), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setZ(k, Math.sin(y * 3.4 + i * 2) * 0.11 + Math.sin(x * 3 + i) * 0.07); }
    geo.computeVertexNormals();
    const t = mirrorTex(i + 2, i === 1 ? '#3ac070' : '#f2efe4'), m = shade(new THREE.Mesh(geo, phys({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12, metalness: 0.5, roughness: 0.08, clearcoat: 1 })));
    const lz = lean(z);
    m.position.set(12.25, 1.25 - lz * 1.9, z); m.rotation.set(0, Math.PI / 2 - 0.35, lz * 0.9); g.add(m);
    m.updateMatrix();
    for (const [w, h, x, y] of [[1.9, 0.14, 0, 1.17], [1.9, 0.14, 0, -1.17], [0.14, 2.4, 0.9, 0], [0.14, 2.4, -0.9, 0]]) frame.push(paint(block(w, h, 0.18).translate(x, y, 0).applyMatrix4(m.matrix), '#e8b84c'));
    for (let k = 0; k < 9; k++) { const v = new THREE.Vector3(-0.9 + k * 0.225, 1.3, 0.1).applyMatrix4(m.matrix); bl.push([v.x, v.y, v.z, ['#7af0c0', '#d0ff9a'][k % 2], 3, 3, k + i, 0.055]); }
    frame.push(rod([12.25, GROUND, z], [12.25, 0.2, z], 0.07, '#4a3448'));
  });
  // 傾いた家の正面
  const house = new THREE.Group(); house.position.set(14.6, GROUND, -13.9); house.rotation.z = 0.12; g.add(house);
  const h = [bx(4.2, 3.2, 1.2, 0, 1.6, 0, '#7a4aa8'), paint(put(cone(3.2, 1.5, 4), [0, 3.9, 0], [0, Math.PI / 4, 0], [1, 1, 0.5]), '#e8763c'), bx(0.9, 1.5, 0.1, -0.2, 0.75, 0.62, '#2a1030', [0, 0, -0.14])];
  for (const [x, y, a] of [[-1.3, 2.3, 0.2], [0.2, 2.45, -0.25], [1.35, 1.4, 0.3]]) h.push(bx(0.82, 0.82, 0.08, x, y, 0.62, '#f4e2bc', [0, 0, a]), bx(0.62, 0.62, 0.1, x, y, 0.64, '#ffd35a', [0, 0, a]), bx(0.06, 0.62, 0.12, x, y, 0.65, '#7a4aa8', [0, 0, a]), bx(0.62, 0.06, 0.12, x, y, 0.65, '#7a4aa8', [0, 0, a]));
  house.add(joined(h, vmat2()));
  const hb = []; for (let k = 0; k < 40; k++) { const u = k / 39; hb.push([-2.2 + u * 4.4, 3.22 + (1 - Math.abs(u - 0.5) * 2) * 1.45, 0.66, ['#ffd35a', '#7af0c0', '#ff7aa8'][k % 3], 3, 3, k, 0.07]); } lamps(hb, house);
  g.add(joined(frame)); lamps(bl, g);
}

// 綿あめの鍋と雲
// 糸を巻いた筋の模様
const streakTex = (key, base, cols, wide) => (mats[key] ||= canvasTex(512, (c, q) => {
  const r = rng(61); c.fillStyle = base; c.fillRect(0, 0, q, q);
  for (let i = 0; i < 520; i++) {
    const y = r() * q, amp = 6 + r() * 22, ph = r() * TAU, x0 = r() * q, len = 90 + r() * 280;
    c.strokeStyle = cols[i % cols.length]; c.lineWidth = 0.8 + r() * wide;
    for (const dx of [0, -q]) { c.beginPath(); for (let x = x0; x < x0 + len; x += 14) c.lineTo(x + dx, y + Math.sin(x / q * TAU * 2 + ph) * amp); c.stroke(); }
  }
}));
const flossTex = () => { const t = streakTex('flossT', '#e4dce4', ['#ffffff', '#b098b0', '#fff8fc', '#c8acc4'], 3); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const flossAlpha = () => streakTex('flossA', '#000000', ['#ffffff', '#909090', '#000000'], 3.5);
// こぶのある雲の形
function flossGeo(seed) {
  const geo = new THREE.IcosahedronGeometry(1, 5), v = geo.attributes.position, r = rng(seed * 13), p = new THREE.Vector3();
  const lobes = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + r(), y = r() * 1.2 - 0.35, k = Math.sqrt(Math.max(0, 1 - y * y)); return [new THREE.Vector3(Math.cos(a) * k, y, Math.sin(a) * k).normalize(), 0.22 + r() * 0.3]; });
  for (let i = 0; i < v.count; i++) {
    p.fromBufferAttribute(v, i);
    let k = 0.74; for (const [d, h] of lobes) k += h * 1.5 * Math.max(0, p.dot(d)) ** 6;
    v.setXYZ(i, p.x * k, p.y * k * (p.y < 0 ? 0.75 : 1), p.z * k);
  }
  geo.computeVertexNormals(); return geo;
}

function candy(g, anim, r) {
  const cx = 19.5, cz = -10.5;
  const p = [paint(put(torus(2.86, 0.14, 10, 80), [cx, -0.02, cz], [Math.PI / 2, 0, 0]), '#e8b84c'), cy(2.9, 2.4, 0.9, cx, -0.9, cz, '#d8628c', 48, null), cy(0.5, 0.7, 1, cx, GROUND + 0.4, cz, '#8a4a70', 24)];
  g.add(joined(p.slice(0, 1)), joined([paint(put(new THREE.CylinderGeometry(2.92, 2.35, 0.95, 48, 1, true), [cx, -0.6, cz]), '#d8628c'), p[2]], vmat2()));
  const thread = flossTex();
  const skin = (col, op, em) => new THREE.MeshStandardMaterial({ color: col, map: thread, emissive: lin(col), emissiveMap: thread, emissiveIntensity: em, roughness: 1, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
  const wisp = (col) => new THREE.MeshBasicMaterial({ color: col, alphaMap: flossAlpha(), transparent: true, opacity: 0.75, depthWrite: false });
  const windings = [];
  const cloud = (parent, x, y, z, w, col, seed, spin = 0) => {
    const geo = flossGeo(seed), put3 = (mat, k) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.scale.set(w * k * 1.3, w * k * 0.78, w * k); q.rotation.y = spin; fx(q); parent.add(q); return q; };
    put3(skin(col, 1, 0.22), 1); put3(wisp(col), 1.13);
    for (let i = 0; i < 9; i++) {
      const k = hash(seed, i), g2 = new THREE.TorusGeometry(1, 0.014 / w, 3, 26, Math.PI * (1.1 + k * 0.8));
      g2.rotateX(Math.PI / 2 + (k - 0.5) * 0.9); g2.rotateZ((hash(i, seed) - 0.5) * 0.7); g2.rotateY(i * 2.3);
      const rad = Math.sqrt(1 - ((i / 8 - 0.5) * 1.3) ** 2) * 0.98;
      g2.scale(w * 1.3 * rad, w * 0.78, w * rad); g2.translate(x, y + (i / 8 - 0.5) * w * 1.0, z);
      if (parent === g) windings.push(paint(g2, i % 3 ? '#ffffff' : col));
    }
  };
  const puffs = new THREE.Group(); g.add(puffs);
  [[16.6, 0.9, -13.6, 0.8, '#ffa8d4'], [20.6, 1.2, -13.8, 0.9, '#fff0f8'], [23.8, 0.5, -7.2, 0.6, '#d8b8ff'], [19, -0.6, -7, 0.65, '#ffb8dc'], [26, 4.2, -18.8, 1.1, '#b8d4ff']].forEach(([x, y, z, w, col], i) => cloud(g, x, y, z, w, col, i + 1, i));
  const threads = joined(windings, std('winding', { vertexColors: true, roughness: 0.9, emissive: lin('#ff90c8'), emissiveIntensity: 0.3, transparent: true, opacity: 0.8, depthWrite: false })); threads.castShadow = false; g.add(threads);
  // 鍋のふちに巻きつく糸。道の通る左右は開ける
  const lip = skin('#ffc0e0', 1, 0.16), open = Math.acos(0.85);
  for (const a0 of [open, Math.PI + open]) {
    const geo = new THREE.TorusGeometry(2.95, 0.2, 9, 64, Math.PI - 2 * open), v = geo.attributes.position;
    for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), a = Math.atan2(y, x), cxr = Math.cos(a) * 2.95, cyr = Math.sin(a) * 2.95, k = 1 + 0.35 * Math.sin(a * 17) + 0.25 * Math.sin(a * 31 + z * 14); v.setXYZ(i, cxr + (x - cxr) * k, cyr + (y - cyr) * k, z * k); }
    geo.computeVertexNormals(); geo.rotateZ(a0); geo.rotateX(Math.PI / 2);
    const q = new THREE.Mesh(geo, lip); q.position.set(cx, 0.06, cz); fx(q); g.add(q);
  }
  const strands = new THREE.Group(); strands.position.set(cx, 0, cz); g.add(strands);
  for (let i = 0; i < 5; i++) { const s = fx(new THREE.Mesh(new THREE.TorusGeometry(0.7 + i * 0.38, 0.012, 4, 40, Math.PI * 1.3), std('thread', { color: '#ffe0f0', emissive: lin('#ff7ac0'), emissiveIntensity: 0.9, transparent: true, opacity: 0.6, depthWrite: false }))); s.rotation.set(Math.PI / 2 + (i % 2 ? 0.08 : -0.07), 0, i * 1.7); s.position.y = -0.28 + i * 0.05; strands.add(s); }
  // 棒に巻いた綿あめ
  const sticks = [];
  [[17.6, -14, '#ffc4e0'], [22.9, -6.9, '#c4e4ff'], [18, -6.7, '#ffe8a8']].forEach(([x, z, col], i) => { cloud(puffs, x, 0.55, z, 0.36, col, i + 11, i * 2); sticks.push(rod([x, GROUND, z], [x, 0.4, z], 0.035, '#e8d0a8', 6)); });
  g.add(joined(sticks));
  const bl = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; bl.push([cx + Math.cos(a) * 2.98, -0.28, cz + Math.sin(a) * 2.98, ['#c49aff', '#7ac8ff', '#ff9ad0'][i % 3], 4, 1, i, 0.06]); } lamps(bl, g);
  anim.push((t) => { thread.offset.x = (t * 0.02 * state.lit[4]) % 1; strands.rotation.y = -t * (0.4 + 1.6 * state.lit[4]); puffs.position.y = Math.sin(t * 0.8) * 0.06; });
}

// コースターの軌道と、玉を乗せる車
function coaster(g, anim, stage, world) {
  const TR = stage.track, n = TR.length;
  const side = TR.map((p, i) => {
    const a = TR[Math.max(0, i - 1)], b = TR[Math.min(n - 1, i + 1)];
    const t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    return { t, up: new THREE.Vector3(p[3], p[4], p[5]), s: new THREE.Vector3().crossVectors(t, new THREE.Vector3(p[3], p[4], p[5])).normalize() };
  });
  const pts = (off, down) => TR.map((p, i) => new THREE.Vector3(p[0], p[1], p[2]).addScaledVector(side[i].s, off).addScaledVector(side[i].up, -down));
  const tube = (list, r, col) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.filter((_, i) => i % 3 === 0 || i === list.length - 1)), Math.round(n / 1.6), r, 5, false), col);
  const rails = [tube(pts(0.3, 0.06), 0.05, '#e8404c'), tube(pts(-0.3, 0.06), 0.05, '#e8404c'), tube(pts(0, 0.26), 0.07, '#e8b84c')];
  const L = stage.trackLen, total = L[n - 1];
  let next = 0, nextPost = 0, nextLamp = 0;
  const bl = [];
  for (let i = 0; i < n; i++) {
    const p = TR[i], { s, up } = side[i], c = new THREE.Vector3(p[0], p[1], p[2]);
    const at = (a, d) => c.clone().addScaledVector(s, a).addScaledVector(up, -d).toArray();
    if (L[i] >= next) { next += 0.45; rails.push(rod(at(0.3, 0.09), at(-0.3, 0.09), 0.03, '#f4e2bc', 4), rod(at(0.3, 0.09), at(0, 0.26), 0.02, '#f4e2bc', 3), rod(at(-0.3, 0.09), at(0, 0.26), 0.02, '#f4e2bc', 3)); }
    if (L[i] >= nextPost) {
      nextPost += 1.5;
      const loopPart = p[4] < 0.97;
      // 道の上には柱を立てない
      if (!loopPart && p[1] > 0.4 && !near(ROAD, p[0], p[2], 0.2)) { const b = at(0, 0.3); rails.push(rod([b[0], GROUND, b[2] - 0.3], b, 0.06, '#e8dccf'), rod([b[0], GROUND, b[2] + 0.3], b, 0.04, '#e8dccf')); if (p[1] > 3) rails.push(rod([b[0], GROUND + p[1] * 0.45, b[2] - 0.2], [b[0], GROUND + p[1] * 0.45, b[2] + 0.2], 0.03, '#e8dccf', 4)); }
    }
    if (L[i] >= nextLamp) { nextLamp += 0.55; const q = at(0.4, 0.06); bl.push([...q, ['#fff2c8', '#ffd35a', '#ff8a6a'][bl.length % 3], 6, 1, bl.length * 0.5, 0.06]); }
  }
  // 輪を支える脚
  for (const s of [-1, 1]) rails.push(rod([22.4 + s * 3.4, GROUND, -17], [22.4 + s * 1.9, 4.9, -16.2], 0.09, '#e8dccf', 8));
  g.add(joined(rails, std('rail', { vertexColors: true, roughness: 0.3, clearcoat: 0.8 })));
  lamps(bl, g);
  // 車。玉の下と後ろだけで、手前は開ける
  const car = new THREE.Group();
  car.add(joined([bx(0.9, 0.12, 0.74, 0, -0.38, 0, '#d8485c'), bx(0.14, 0.44, 0.74, -0.46, -0.16, 0, '#d8485c'), bx(0.2, 0.26, 0.74, 0.46, -0.25, 0, '#e8b84c'), bx(0.84, 0.18, 0.08, 0, -0.26, -0.36, '#ffd35a'), bx(0.84, 0.08, 0.08, 0, -0.31, 0.36, '#ffd35a'),
    ...[-0.3, 0.3].flatMap((x) => [-0.32, 0.32].map((z) => cy(0.09, 0.09, 0.08, x, -0.45, z, '#2a1c24', 12, [Math.PI / 2, 0, 0])))]));
  g.add(car);
  const m = new THREE.Matrix4(), up = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3();
  anim.push((time, w) => {
    const ride = w.ride;
    let i = 0, pos = null;
    if (ride) {
      let lo = 0, hi = n - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (L[k] > ride.d) hi = k; else lo = k; }
      i = lo; const b = w.ball; pos = [b.x, b.y, b.z];
    } else {
      i = w.rode ? n - 1 : 0; const p = TR[i]; pos = [p[0], p[1] + 0.3, p[2]];
    }
    // 乗る前は、乗り場の脇で待っている
    t.copy(side[i].t); up.copy(side[i].up); s.crossVectors(t, up).normalize(); up.crossVectors(s, t);
    if (!ride && !w.rode) { pos = [28.1, 0.45, -10.6]; }
    m.makeBasis(t, up, s); car.quaternion.setFromRotationMatrix(m); car.position.set(...pos);
    car.visible = !!ride || !w.rode;
  });
}

// てっぺんの舞台
function summit(g, anim) {
  const p = [];
  for (const [x, z] of [[31.2, -7.8], [34.8, -7.8], [31.2, -4.6], [34.8, -4.6]]) p.push(rod([x, GROUND, z], [x, 10.8, z], 0.1, '#4a5a8c', 8));
  for (let y = 1; y < 10; y += 2.2) p.push(rod([31.2, y, -7.8], [34.8, y + 2.2, -7.8], 0.04, '#4a5a8c', 4), rod([31.2, y, -7.8], [31.2, y + 2.2, -4.6], 0.04, '#4a5a8c', 4), rod([34.8, y, -4.6], [34.8, y + 2.2, -7.8], 0.04, '#4a5a8c', 4), rod([31.2, y, -4.6], [34.8, y, -4.6], 0.04, '#4a5a8c', 4));
  p.push(rod([31.1, 11, -8], [31.1, 13.6, -8], 0.07, '#f0c050'), rod([34.9, 11, -8], [34.9, 13.6, -8], 0.07, '#f0c050'), paint(put(torus(1.9, 0.08, 6, 48), [33, 13.6, -8], null, [1, 0.6, 1]), '#f0c050'), bx(4.1, 0.45, 4.1, 33, 10.6, -6, '#d8485c'), bx(4.16, 0.08, 4.16, 33, 10.45, -6, '#f0c050'));
  g.add(joined(p));
  const bl = [];
  for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI; bl.push([33 + Math.cos(a) * 1.9, 13.6 + Math.sin(a) * 1.14, -7.93, ['#fff0c0', '#ffd35a'][i % 2], 7, 1, i, 0.085]); }
  for (let i = 0; i < 20; i++) bl.push([31 + i * 0.21, 10.7, -3.93, ['#ff6a9a', '#ffd35a', '#6ae0d0'][i % 3], 7, 3, i, 0.06]);
  lamps(bl, g);
}

// 遠くの丘と町の灯
function far(g, anim, r) {
  const hills = [];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 1.15 + Math.PI * 0.67, R = 54 + r() * 9, x = 17 + Math.cos(a) * R, z = -5 + Math.sin(a) * R;
    hills.push(paint(put(orb(1, 14, 8), [x, GROUND, z], null, [9 + r() * 6, 3 + r() * 4, 8 + r() * 4]), ['#16163a', '#1c1a40', '#121434'][i % 3]));
  }
  const hillMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  g.add(new THREE.Mesh(mergeGeometries(hills), hillMat));
  const town = [];
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 1.1 + Math.PI * 0.7, R = 41 + r() * 9, x = 17 + Math.cos(a) * R, z = -5 + Math.sin(a) * R;
    town.push([x, GROUND + 1.5 + r() * r() * 4.5, z, ['#ffc870', '#ffe0a0', '#ffffff', '#ff9a60'][i % 4]]);
  }
  const im = new THREE.InstancedMesh(bulbGeo(), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), town.length), o = new THREE.Object3D(), c = new THREE.Color();
  town.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.setScalar(0.055 + hash(i, 4) * 0.035); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(p[3])); });
  fx(im); im.frustumCulled = false; g.add(im);
  anim.push(() => {
    const dawn = S(0.9, 1, state.p);
    im.material.color.setScalar(0.25 + 1.1 * S(0, 0.35, state.p) - 0.9 * dawn);
    // 朝もやでは丘を白ませる
    hillMat.emissive.setRGB(0.12 * dawn, 0.14 * dawn, 0.2 * dawn);
  });
}

// 花火
// 花火。画面の上半分に開くように、置き場所はカメラから決める
const shells = { n: 4, m: 230, tail: 7, period: 2.8, born: [0, 0.65, 1.4, 2.05], at: [[-0.5, 0.28], [0.5, 0.34], [0.02, 0.45], [-0.12, 0.14]] };
function fireworks(g) {
  const { n, m, tail } = shells, len = n * m * tail * 3, pos = new Float32Array(len), col = new Float32Array(len), dir = [];
  const r = rng(77);
  for (let i = 0; i < m; i++) { const u = r() * 2 - 1, a = r() * TAU, k = Math.sqrt(1 - u * u), q = i < m * 0.72 ? 0.92 + r() * 0.08 : 0.35 + r() * 0.25; dir.push([Math.cos(a) * k * q, u * q, Math.sin(a) * k * q]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1, map: haloTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  pts.frustumCulled = false; fx(pts); g.add(pts);
  Object.assign(shells, { pts, pos, col, dir, group: g });
}
const HUES = ['#ff4a7a', '#ffc83a', '#4ad8ff', '#7aff7a', '#b47aff', '#ff8a3a', '#fff0d0'];
const aimAt = new THREE.Vector3(), fwd = new THREE.Vector3(), side = new THREE.Vector3(), top = new THREE.Vector3();
function burstSky(t, camera) {
  const { pts, pos, col, dir, group, n, m, tail, period } = shells;
  if (!pts) return;
  const on = S(0.74, 0.8, state.p) * (1 - S(0.9, 0.96, state.p));
  state.flash = 0; pts.visible = on > 0.01; if (!pts.visible) return;
  const D = 62, hh = D * Math.tan(camera.fov * Math.PI / 360), hw = hh * camera.aspect, R = Math.min(hh * 0.62, hw * 0.44);
  pts.material.size = R * 0.1;
  camera.updateMatrixWorld(); group.updateWorldMatrix(true, false);
  camera.getWorldDirection(fwd); side.setFromMatrixColumn(camera.matrixWorld, 0); top.setFromMatrixColumn(camera.matrixWorld, 1);
  for (let k = 0; k < n; k++) {
    const u = (t + period - shells.born[k]) / period, age = (u % 1) * period, cycle = Math.floor(u), [ax, ay] = shells.at[k], c = lin(HUES[(k * 3 + cycle * 2) % HUES.length]), c2 = lin(HUES[(k * 3 + cycle * 2 + 3) % HUES.length]);
    aimAt.copy(camera.position).addScaledVector(fwd, D).addScaledVector(side, (ax + (hash(k, cycle) - 0.5) * 0.14) * hw).addScaledVector(top, (ay + (hash(cycle, k) - 0.5) * 0.1) * hh);
    group.worldToLocal(aimAt);
    const fade = Math.min(1, age * 20) * Math.pow(Math.max(0, 1 - age / 2.8), 0.55) * on * 1.8;
    const flash = Math.pow(Math.max(0, 1 - age / 0.7), 2) * on;
    if (flash > state.flash) { state.flash = flash; state.flashCol.copy(c); }
    for (let j = 0; j < tail; j++) {
      const a = Math.max(0, age - j * 0.042), grow = R * (1 - Math.exp(-a * 3.2)), sag = a * a * R * 0.045, dim = fade * (1 - j / tail * 0.8);
      for (let i = 0; i < m; i++) {
        const q = ((k * m + i) * tail + j) * 3, d = dir[i], cc = i < m * 0.72 ? c : c2, tw = 0.75 + 0.25 * Math.sin(t * 22 + i);
        pos[q] = aimAt.x + d[0] * grow; pos[q + 1] = aimAt.y + d[1] * grow - sag; pos[q + 2] = aimAt.z + d[2] * grow;
        col[q] = cc.r * dim * tw; col[q + 1] = cc.g * dim * tw; col[q + 2] = cc.b * dim * tw;
      }
    }
  }
  pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true;
}

const tone = (cols, p) => {
  const at = [0, 0.3, 0.62, 0.85, 1];
  let i = 0; while (i < at.length - 2 && p > at[i + 1]) i++;
  return lin(cols[i]).lerp(lin(cols[i + 1]), S(at[i], at[i + 1], p));
};
const SKY = [
  ['#3a2a7a', '#c25a92', '#ffa45a'], ['#141a54', '#3a3a8c', '#9a68a8'], ['#070a26', '#141c4a', '#34306a'], ['#0a0a2c', '#1c1a50', '#4a2e66'], ['#a8c0d8', '#d8d8e0', '#f4e0c8'],
];
function drawSky(canvas, p) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, q = g.createLinearGradient(0, 0, 0, H);
  [0, 0.5, 1].forEach((at, k) => q.addColorStop(at, '#' + tone(SKY.map((s) => s[k]), p).getHexString()));
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  const stars = S(0.2, 0.5, p) * (1 - S(0.9, 1, p)), r = rng(31);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,248,230,${stars * (0.3 + r() * 0.6)})`; const s = r() < 0.08 ? 2 : 1; g.fillRect(r() * W, r() * H * 0.75, s, s); }
}

// カメラ。k は寄り引き、top は観覧車の上で低く構える度合い、peak はコースターの頂上の度合い
const cam = { k: 0, top: 0, peak: 0, d: 25, set: new THREE.Vector3() };
const HOME = new THREE.Vector3(1, 0.98, 1), eye = new THREE.Vector3(), mark = new THREE.Vector3(), v = new THREE.Vector3();
function direct(w, env, dt) {
  const r = w.ride, at = w.stage.trackTop, { camera } = env;
  const ease = (from, to, rate) => from + (to - from) * (1 - Math.exp(-rate * dt));
  cam.k = ease(cam.k, r ? -0.3 : w.done || w.ball.y > 6 ? 0 : w.ball.x > 29 && w.ball.z < 1.5 ? 0.8 : 0, 2.4);
  cam.top = ease(cam.top, !r && (w.done || w.ball.y > 6) ? 1 : 0, 1.6);
  cam.peak = ease(cam.peak, r ? S(at - 7, at - 1.5, r.d) * (1 - S(at + 2.5, at + 7, r.d)) : 0, 3.2);
  // ゲーム側が置き直した距離を覚えておく
  if (!camera.position.equals(cam.set)) cam.d = camera.position.length();
  const q = cam.d / 25;
  eye.copy(HOME).setLength(cam.d); mark.set(0, -0.4 * Math.max(0, cam.k), 0);
  eye.lerp(v.set(9.5, 3.4, 9.5).multiplyScalar(q), cam.top); mark.lerp(v.set(0, 2, 0).multiplyScalar(q), cam.top);
  eye.lerp(v.set(-4.6, 2.1, -3).multiplyScalar(q), cam.peak); mark.lerp(v.set(5.5, -3.6, 1).multiplyScalar(q), cam.peak);
  let fov = 30 + 15 * cam.k; fov += (52 - fov) * cam.top; fov += (58 - fov) * cam.peak;
  camera.position.copy(eye); cam.set.copy(eye);
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(mark);
}

export default {
  ground: GROUND, dust: [0.1, 0.045, '#ffd8a0'],
  floor: Object.fromEntries(['main', 'cloth', 'fair', 'parlor', 'sweets', 'station', 'lawn', 'tower'].map((k) => [k, ['#ffffff', '#f2ecf2']])),
  rail: { color: '#f0b848', roughness: 0.28, metalness: 0.75, clearcoat: 0.6 }, trim: { color: '#f4d488', roughness: 0.3, metalness: 0.8 }, thick: 0.3,
  skirt: () => Infinity,
  post: POST,
  mat(name) { return floorMat(name); },
  side(name) {
    // てっぺんは鉄骨を見せる。縁の帯は summit が描く
    if (name === 'tower') return std('open', { visible: false });
    if (name === 'sweets') return std('pan', { color: '#b8a8c8', metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide });
    const col = { cloth: ['#2e6a8c', '#24587a'], fair: ['#a83a44', '#8c2e3a'], parlor: ['#5a2a80', '#e8a83c'], station: ['#2e6a8c', '#f4e2bc'], lawn: ['#5a3c28', '#4a3020'], tower: ['#d8485c', '#f4e2bc'] }[name] || ['#8c3b3b', '#7a3030'];
    const t = (mats['side_' + name] ||= canvasTex(256, (g, s) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = col[i % 2]; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(i * s / 8, 0, 3, s); }
      for (const y of [6, s - 16]) { g.fillStyle = '#e8b84c'; g.fillRect(0, y, s, 9); }
      for (let i = 0; i < 8; i++) { g.fillStyle = '#f0c860'; g.beginPath(); g.arc((i + 0.5) * s / 8, s * 0.3, 7, 0, TAU); g.fill(); }
      speck(g, s, rng(name.length), ['#1c0c08', '#ffe8c0'], 900, 5, 0.3);
    }));
    return std('sd_' + name, { map: t, roughness: 0.6, side: THREE.DoubleSide });
  },
  mover,
  goal(G) {
    const o = new THREE.Group(), tx = canvasTex(256, (g, s) => {
      g.fillStyle = '#2a1c5a'; g.fillRect(0, 0, s, s); g.strokeStyle = '#f0c860'; g.lineWidth = 8; g.strokeRect(8, 8, s - 16, s - 16);
      g.fillStyle = '#ffd35a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? s * 0.17 : s * 0.4; g.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); } g.fill();
    });
    const pad = shade(new THREE.Mesh(new THREE.PlaneGeometry(G.w - 0.1, G.d - 0.1), phys({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.35, roughness: 0.3 }))); pad.rotation.x = -Math.PI / 2; pad.position.set(G.x + G.w / 2, G.h + 0.012, G.z + G.d / 2); o.add(pad);
    return o;
  },
  check(c, i, kit) {
    // 通った所は、床の四隅の豆電球がともる
    const o = new THREE.Group(), bl = [], x = c.x, z = c.z;
    for (const [a, b] of [[0.12, 0.12], [c.w - 0.12, 0.12], [0.12, c.d - 0.12], [c.w - 0.12, c.d - 0.12]]) bl.push([x + a, c.h + 0.04, z + b, '#8affd0', [3, 4, 5, 6, 7][i] || 0, 3, i, 0.05]);
    lamps(bl, o); return o;
  },
  sky(g) { drawSky(g.canvas, 0); },
  build(kit) {
    const g = new THREE.Group(), r = rng(2027), anim = kit.anim, stage = kit.world.stage;
    ground(g, anim, r); yard(g, anim, r, stage.track); booth(g, anim); gallery(g, anim); canopy(g, anim, stage.disc); funhouse(g, anim, stage.lean); candy(g, anim, r);
    coaster(g, anim, stage, kit.world); summit(g, anim); rides(g, anim, r); far(g, anim, rng(515)); fireworks(g);
    anim.push((t, w) => {
      const dt = clamp(t - state.t, 0, 0.1), jumped = Math.abs(w.t - state.wt) > 0.5; state.t = t; state.wt = w.t;
      if (w.t < 0.5) { state.reached = 0; state.doneAt = 0; }
      const z = zoneReached(w);
      state.reached = jumped || z > state.reached ? z : state.reached;
      if (w.done && !state.doneAt) state.doneAt = w.t;
      // 頂上で止まると、遊園地じゅうの灯がともる
      const all = state.reached >= 7 || w.rode || (w.ride && w.ride.top);
      state.lit.forEach((v, i) => { const want = i === 0 || i <= state.reached || all ? 1 : 0; state.lit[i] = jumped && w.t < 0.5 ? want : v + (want - v) * (1 - Math.exp(-(want ? 2.2 : 6) * dt)); });
      const want = phaseTarget(w);
      state.p = w.t < 0.5 || jumped ? want : state.p + (want - state.p) * (1 - Math.exp(-0.6 * dt));
      for (const q of tentMats) q.m.emissiveIntensity = 0.04 + state.lit[q.zone] * 0.34 * (1 - S(0.9, 1, state.p));
      lightUp(t);
    });
    kit.base.add(g);
  },
  react(e, api) { if (e.type === 'ding') { api.sound?.voice?.('glock', 1320, 0, 0.8, 0.5); } return false; },
  mood(t, w, env) {
    const p = state.p, { sun, fill, rim, haze, bloom, scene, dust } = env;
    sun.color.copy(tone(['#ffb884', '#b0b0ff', '#a8bcff', '#c0b0ff', '#ffe8d0'], p)); sun.intensity = tone(['#f0f0f0', '#d0d0d0', '#c0c0c0', '#c8c8c8', '#e8e8e8'], p).r * 2.6 + 0.6;
    sun.position.set(-16, 20 - 8 * (1 - S(0, 0.3, p)), 12);
    fill.color.copy(tone(['#e090b0', '#8a9ae8', '#7a90d8', '#9a88e0', '#e0ecf8'], p)); fill.groundColor.copy(tone(['#b07868', '#7a5a98', '#6a5890', '#90689c', '#c8bcb0'], p)); fill.intensity = 1.6;
    rim.color.copy(tone(['#ff6a4a', '#ff5ab0', '#4ac8e0', '#ff8ac0', '#ffd8a8'], p));
    haze.color.copy(tone(['#b05a82', '#2c2a6a', '#14183e', '#241c4c', '#c8ccd4'], p));
    const mist = S(0.9, 1, p);
    haze.near = 16 - 8 * mist; haze.far = 70 - 30 * mist;
    if (bloom) bloom.strength = 0.62 - 0.3 * mist;
    dust.material.opacity = 0.7;
    direct(w, env, env.dt ?? 0.016);
    burstSky(t, env.camera);
    // 花火の光が一瞬、園じゅうの色を変える
    const f = state.flash;
    if (f > 0) {
      fill.color.lerp(state.flashCol, f * 0.85); fill.groundColor.lerp(state.flashCol, f * 0.7); fill.intensity += f * 2.6;
      sun.color.lerp(state.flashCol, f * 0.7); sun.intensity += f * 1.2; haze.color.lerp(state.flashCol, f * 0.3);
    }
    POST.uniforms.night.value = S(0.05, 0.4, p) * (1 - mist);
    const sky = scene.background?.image;
    if (sky?.getContext) { const q = Math.round(p * 50); if (sky.hour !== q) { sky.hour = q; drawSky(sky, q / 50); scene.background.needsUpdate = true; } }
  },
};
