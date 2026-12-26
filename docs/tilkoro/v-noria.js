// 「歌う水車の町」の見た目。川、大水車、水道橋、果樹園、染め物の中庭。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng, shade } from 'tilkoro/scene.js';

const WL = -1.3;                       // 川の水面の高さ
const C = (c) => new THREE.Color(c);
const V3 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M4 = new THREE.Matrix4(), S3 = new THREE.Vector3(1, 1, 1);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 形と色をまとめて 1 枚にする ---------- */
const geos = {};
const base = (key, make) => geos[key] || (geos[key] = (() => { const g = make(); return g.index ? g.toNonIndexed() : g; })());
const BOX = () => base('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n = 10, top = 1) => base(`cyl${n}_${top}`, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = (d = 0) => base(`ball${d}`, () => new THREE.IcosahedronGeometry(1, d));
const GEM = () => base('gem', () => new THREE.TetrahedronGeometry(1.3));
class Bag {
  constructor() { this.list = []; }
  put(geo, color, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    M4.compose(V3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S3.set(sx, sy, sz));
    return this.raw(geo, color, M4);
  }
  raw(geo, color, matrix) {
    const g = geo.clone().applyMatrix4(matrix), n = g.attributes.position.count, c = new Float32Array(n * 3), col = C(color);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.list.push(g); return this;
  }
  box(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.put(BOX(), color, x, y, z, w, h, d, rx, ry, rz); }
  cyl(color, x, y, z, r, h, n = 10, top = 1, rx = 0, rz = 0) { return this.put(CYL(n, top), color, x, y, z, r, h, r, rx, 0, rz); }
  ball(color, x, y, z, rx, ry = rx, rz = rx, d = 1) { return this.put(BALL(d), color, x, y, z, rx, ry, rz); }
  // a から b へ渡す角材
  beam(color, a, b, t, t2 = t) {
    const d = new THREE.Vector3().subVectors(V3.set(...b), new THREE.Vector3(...a)), len = d.length();
    M4.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(t, len, t2));
    return this.raw(BOX(), color, M4);
  }
  // 画面の外を描かずに済むよう、場所ごとに分けて束ねる
  tiles(mat, cast = true) {
    const cells = new Map();
    for (const g of this.list) { g.computeBoundingBox(); const k = Math.floor((g.boundingBox.min.x + 14) / 22) + '_' + Math.floor((g.boundingBox.min.z + 56) / 34); (cells.get(k) || cells.set(k, []).get(k)).push(g); }
    const o = new THREE.Group();
    for (const list of cells.values()) { this.list = list; o.add(this.mesh(mat, cast)); }
    this.list = []; return o;
  }
  mesh(mat, cast = true) {
    if (!this.list.length) return new THREE.Group();
    const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.castShadow = cast; m.receiveShadow = true; this.list = []; return m;
  }
}

let matte, wetwood, metal, glow;
function sharedMats() {
  matte = phys({ vertexColors: true, roughness: 0.85 });
  wetwood = phys({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  metal = phys({ vertexColors: true, roughness: 0.28, metalness: 0.85 });
  glow = new THREE.MeshStandardMaterial({ color: '#000', emissive: C('#ffb45a'), emissiveIntensity: 0 });
}

/* ---------- 絵 ---------- */
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, a + r() * b * 0.6, r() * 3, 0, 7); g.fill(); } };
const PAINT = {
  // 濡れた板。板の継ぎ目と木目と、光る水たまり
  plank(g, s, r) {
    for (let i = 0; i < 8; i++) {
      const y = i * s / 8, l = 62 + r() * 20; g.fillStyle = `hsl(30,32%,${l}%)`; g.fillRect(0, y, s, s / 8);
      g.strokeStyle = 'rgba(60,34,14,.28)'; g.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) { const yy = y + 4 + r() * (s / 8 - 8); g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(s * 0.3, yy + r() * 8 - 4, s * 0.6, yy + r() * 8 - 4, s, yy); g.stroke(); }
      g.fillStyle = 'rgba(40,22,10,.85)'; g.fillRect(0, y, s, 3);
      const cut = r() * s; g.fillRect(cut, y, 3, s / 8);
      g.fillStyle = '#2a1a10'; for (const dx of [8, -8]) { g.beginPath(); g.arc((cut + dx + s) % s, y + s / 16, 2.5, 0, 7); g.fill(); }
    }
    speck(g, s, r, 14, ['rgba(255,255,255,.14)', 'rgba(30,60,80,.14)'], 8, 26);
  },
  // 苔の土手。丸石と草
  moss(g, s, r) {
    g.fillStyle = '#b9b48a'; g.fillRect(0, 0, s, s);
    speck(g, s, r, 900, ['#8f9e55', '#a8b060', '#7d8a48', '#cfc498'], 3, 9);
    speck(g, s, r, 60, ['#d8d0b8', '#bcb29a', '#a39a84'], 7, 9);
    speck(g, s, r, 70, ['#fff6d0', '#f2a0b0'], 1.5, 1.5);
  },
  // 石の水の道。大きさの違う切石と苔
  channel(g, s, r) {
    g.fillStyle = '#6d7568'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s;) {
      const h = 40 + r() * 30; for (let x = -r() * 40; x < s;) { const w = 50 + r() * 60; g.fillStyle = `hsl(${40 + r() * 20},${14 + r() * 10}%,${66 + r() * 16}%)`; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 10); g.fill(); x += w; } y += h;
    }
    speck(g, s, r, 160, ['rgba(92,130,70,.55)', 'rgba(70,110,60,.45)'], 3, 8);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const y = r() * s, x = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y - 8, x + 40, y + 8, x + 64, y); g.stroke(); }
  },
  // 果樹園の土と、水の筋
  soil(g, s, r) {
    g.fillStyle = '#b98a62'; g.fillRect(0, 0, s, s);
    speck(g, s, r, 700, ['#a5724c', '#c99c72', '#8e5f3e'], 2, 5);
    for (const y0 of [0.22, 0.72]) {
      g.strokeStyle = '#6a4630'; g.lineWidth = 26; g.beginPath(); g.moveTo(0, s * y0); g.bezierCurveTo(s * 0.3, s * (y0 - 0.1), s * 0.7, s * (y0 + 0.1), s, s * y0); g.stroke();
      g.strokeStyle = '#7fc2c8'; g.lineWidth = 9; g.stroke();
    }
    speck(g, s, r, 80, ['#7f9a44', '#98b256'], 4, 6); speck(g, s, r, 40, ['#e8607a', '#f6a35c', '#fff0e0'], 3, 3);
  },
  // 模様の石畳。八角と菱形の組み合わせ
  tile(g, s) {
    g.fillStyle = '#e9ddc4'; g.fillRect(0, 0, s, s); const n = 4, c = s / n;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const x = i * c, y = j * c;
      g.fillStyle = (i + j) % 2 ? '#2f6f7e' : '#a8432f'; g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.lineTo(x + Math.cos(a) * c * 0.22, y + Math.sin(a) * c * 0.22); } g.fill();
      const cx = x + c / 2, cy = y + c / 2;
      for (const [rad, col] of [[0.34, '#3a3432'], [0.29, '#f3e8ce'], [0.18, '#d99a46'], [0.08, '#3a3432']]) { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; g.lineTo(cx + Math.cos(a) * c * rad, cy + Math.sin(a) * c * rad); } g.fill(); }
      g.strokeStyle = 'rgba(90,70,50,.4)'; g.lineWidth = 2; g.strokeRect(x, y, c, c);
    }
  },
  // 玄武岩と白い石の縞
  ablaq(g, s, r) {
    const rows = 8, h = s / rows;
    for (let j = 0; j < rows; j++) {
      const dark = j === 1 || j === 3; for (let x = -(j % 3) * 30; x < s;) { const w = 56 + r() * 40; g.fillStyle = dark ? `hsl(20,8%,${19 + r() * 8}%)` : `hsl(36,${24 + r() * 10}%,${66 + r() * 16}%)`; g.fillRect(x, j * h, w, h); g.fillStyle = 'rgba(30,22,16,.6)'; g.fillRect(x, j * h, 2.5, h); x += w; }
      g.fillStyle = 'rgba(30,22,16,.55)'; g.fillRect(0, j * h, s, 2.5);
    }
    speck(g, s, r, 250, ['rgba(255,255,255,.12)', 'rgba(0,0,0,.14)'], 1, 4);
    speck(g, s, r, 26, ['rgba(80,110,60,.35)'], 6, 12);
  },
  // 水の流れる筋(落ちる水の幕)
  streak(g, s, r) {
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 80; i++) { const x = r() * s, y = r() * s, h = 30 + r() * 110, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.7, `rgba(255,255,255,${0.35 + r() * 0.5})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; for (const dy of [0, -s]) g.fillRect(x, y + dy, 1.5 + r() * 3, h); }
  },
};
const texes = {};
const pic = (name, size = 512) => texes[name] || (texes[name] = canvasTex(size, (g, s) => PAINT[name](g, s, rng(name.length * 131 + 7))));

const FLOOR = {
  parlor: ['plank', 0.4, 0.5], station: ['plank', 0.45, 0.4], slide: ['plank', 0.4, 0.5],
  lawn: ['moss', 0.8, 0], leaf: ['moss', 0.8, 0], table: ['channel', 0.3, 0.7], fair: ['soil', 0.85, 0],
  court: ['tile', 0.35, 0.6], tower: ['channel', 0.6, 0.2], sweets: ['channel', 0.55, 0.3], main: ['channel', 0.6, 0.2], wall: ['ablaq', 0.6, 0.2],
};

/* ---------- 空と水の色 ---------- */
// p: 0 夜明け / 0.42 昼 / 0.85 夕焼け / 1.15 灯ともし
const HOURS = [
  { p: 0, sun: '#e6cfe0', power: 2.6, deep: '#23486e', lit: '#d9a4b4', haze: '#8290b8', lamp: 0.7 },
  { p: 0.42, sun: '#f6fbff', power: 3.5, deep: '#1f6470', lit: '#b8ece4', haze: '#b4d4da', lamp: 0 },
  { p: 0.85, sun: '#ffa050', power: 3.2, deep: '#3a3553', lit: '#ff9a4a', haze: '#b9715c', lamp: 0.8 },
  { p: 1.15, sun: '#c98a8a', power: 1.7, deep: '#141d3c', lit: '#c4607a', haze: '#3a3560', lamp: 2.6 },
];
const hour = { p: 0 };
const water = { uClear: { value: 0 }, uT: { value: 0 }, uDeep: { value: C(HOURS[0].deep) }, uLit: { value: C(HOURS[0].lit) } };
const waterMat = () => new THREE.ShaderMaterial({
  uniforms: water, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=(position).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 p;uniform float uT,uClear;uniform vec3 uDeep,uLit;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){
    // 画面の横方向に長いさざ波
    vec2 q=vec2((p.x-p.z)*.28,(p.x+p.z)*1.25);
    float a=n(q+vec2(uT*.35,uT*.6)),b=n(q*2.3-vec2(uT*.5,-uT*.2)),w=a*.65+b*.35;
    float band=smoothstep(.56,.74,w);
    float broad=n((p.xz)*.055+7.);
    vec3 c=mix(uDeep,uLit,band*.55+smoothstep(.45,.95,broad)*.3);
    c+=uLit*pow(smoothstep(.72,.9,n(q*3.1+uT*.9)*.5+w*.5),2.)*.9;
    c=mix(c,uDeep*.55,uClear*.6);
    gl_FragColor=vec4(c,mix(.74-band*.12,.4+band*.3,uClear));
  }`,
});

/* ---------- 水車 ---------- */
// 輪は中心が原点。内の輪は桶を吊り、外の輪は水をくみ上げる。2 枚の輪の間を桶が通る
function wheelBag(r, R, z, detail) {
  const bag = new Bag(), wood = ['#6a4a34', '#553a28', '#7b5a40', '#4a3626'], w = (i) => wood[((i % 4) + 4) % 4];
  const ring = (rad, zz, n, t, col) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; bag.box(col ?? w(i), Math.cos(a) * rad, Math.sin(a) * rad, zz, t, rad * Math.PI * 2 / n * 1.04, t * 0.8, 0, 0, a); } };
  const at = (rad, a, zz) => [Math.cos(a) * rad, Math.sin(a) * rad, zz];
  const spokes = detail ? 24 : 12;
  for (const s of [-1, 1]) {
    // 手前の面は中の玉が見えるように骨を半分にする
    const zz = s * z, open = detail && s > 0;
    ring(R, zz, detail ? 60 : 28, 0.34); ring(R - 0.75, zz, detail ? 48 : 20, 0.2, '#47301f'); if (!open) ring(r, zz, detail ? 40 : 16, 0.24);
    for (let i = 0; i < (open ? spokes / 2 : spokes); i++) {
      const a = (i + 0.5) / (open ? spokes / 2 : spokes) * Math.PI * 2;
      bag.beam(w(i), at(0.5, a, zz), at(R, a, zz), open ? 0.13 : detail ? 0.2 : 0.26, 0.14);
      if (open) continue;
      // すじかい。放射の間を X に結ぶ
      const b = (i + 1.5) / spokes * Math.PI * 2;
      bag.beam(w(i + 1), at(r, a, zz), at(R - 0.75, b, zz), 0.09); if (detail) bag.beam(w(i + 2), at(r, b, zz), at(R - 0.75, a, zz), 0.09);
    }
    bag.cyl('#4a2e1e', 0, 0, zz, 0.8, 0.45, 16, 1, Math.PI / 2);
    bag.cyl('#c98545', 0, 0, zz + s * 0.26, 0.34, 0.14, 12, 1, Math.PI / 2);
    // 外の輪の水箱。口は回る向きの先へ開く
    const n = detail ? 40 : 18;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, [x, y] = at(R + 0.36, a, 0);
      bag.box(w(i), x, y, zz + s * 0.12, 0.44, 0.62, 0.46, 0, 0, a + 0.22);
      bag.box('#c9783c', ...at(R + 0.6, a - 0.015, zz + s * 0.12), 0.07, 0.66, 0.5, 0, 0, a + 0.22);
      if (detail) bag.box('#4a2e1e', ...at(R + 0.3, a + Math.PI / n, zz), 0.8, 0.09, 0.2, 0, 0, a + Math.PI / n);
    }
  }
  // 輪と輪をつなぐ棒は桶の通る所より外だけ
  for (let i = 0; i < (detail ? 24 : 8); i++) { const a = i / (detail ? 24 : 8) * Math.PI * 2; bag.cyl(w(i), Math.cos(a) * (R - 0.75), Math.sin(a) * (R - 0.75), 0, 0.07, z * 2, 6, 1, Math.PI / 2); }
  bag.cyl('#3d2618', 0, 0, -0.5, 0.36, z * 2 + 1.4, 12, 1, Math.PI / 2);
  return bag;
}
// 軸を受ける石の塔。道の向こう側にだけ立てる
function pier(bag, x, yc, z) {
  const h = yc - WL + 1;
  bag.box('#d9cdb4', x, WL - 0.6 + h * 0.2, z - 0.3, 3, h * 0.4, 1.5);
  for (let k = 0, y = WL - 0.6; y < yc - 0.1; k++, y += 0.55) { const t = (y - WL) / h; bag.box(k % 2 ? '#3a3432' : '#e3d6bc', x, y + 0.27, z, 2.3 - t * 1.1, 0.55, 1.2 - t * 0.3); }
  bag.box('#5c3a26', x, yc - 0.3, z + 0.1, 1.5, 0.35, 1.1);
}

// 水箱からこぼれる水のしずくと、落ちる水の幕、根元のしぶき
function spill(group, anim, x, yc, z, R, n, seed) {
  const r = rng(seed);
  const drop = new THREE.InstancedMesh(BOX(), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.75, depthWrite: false }), n);
  drop.userData.fx = true; drop.frustumCulled = false;
  const src = [];
  for (let i = 0; i < n; i++) {
    const a = 1.25 + r() * r() * 2.4, side = r() < 0.5 ? -1 : 1, y0 = yc + Math.sin(a) * (R + 0.3);
    src.push({ x: x + Math.cos(a) * (R + 0.3), y: y0, z: z + side * (1.3 + r() * 0.5), T: Math.sqrt(Math.max(0.1, y0 - WL) / 4), ph: r(), len: 0.08 + r() * 0.3, vx: -0.1 - r() * 0.5 });
  }
  group.add(drop);
  anim.push((t) => {
    for (let i = 0; i < n; i++) {
      const s = src[i], k = (t / s.T + s.ph) % 1, tt = k * s.T;
      M4.makeScale(0.045, s.len * (0.3 + k), 0.045).setPosition(s.x + s.vx * tt, s.y - 4 * tt * tt, s.z); drop.setMatrixAt(i, M4);
    }
    drop.instanceMatrix.needsUpdate = true;
  });
  const tx = pic('streak', 256).clone(); tx.needsUpdate = true; tx.repeat.set(1, 3);
  const veil = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0.8, side: THREE.DoubleSide, color: '#d8f4ff' });
  for (const [a, side, wd] of [[1.75, -1, 0.9], [2.35, 1, 0.7], [2.9, -1, 0.6], [1.45, 1, 0.5]]) {
    const y0 = yc + Math.sin(a) * R, h = y0 - WL, p = new THREE.Mesh(new THREE.PlaneGeometry(wd, h, 1, 1), veil);
    p.position.set(x + Math.cos(a) * (R + 0.35), WL + h / 2, z + side * 1.55); p.rotation.y = Math.PI / 4; p.userData.fx = true; group.add(p);
  }
  anim.push((t) => { tx.offset.y = t * 1.3; });
  const foam = new THREE.InstancedMesh(BALL(0), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), 60);
  foam.userData.fx = true; foam.frustumCulled = false; group.add(foam);
  const f = []; for (let i = 0; i < 60; i++) f.push({ dx: (r() - 0.5) * R * 1.5, dz: (r() - 0.5) * 3.6, ph: r(), s: 0.05 + r() * 0.2 });
  anim.push((t) => {
    f.forEach((q, i) => { const k = (t * 0.7 + q.ph) % 1, s = q.s * (1 - k * 0.5); M4.makeScale(s * 1.8, s * 0.7, s * 1.8).setPosition(x + q.dx, WL + Math.sin(k * Math.PI) * 0.55 * q.s * 4, z + q.dz); foam.setMatrixAt(i, M4); });
    foam.instanceMatrix.needsUpdate = true;
  });
}

// 夜明けと夕方に斜めから差す光の筋
function shafts(group, anim, x, yc, z, R) {
  const tx = canvasTex(64, (g, s) => { const q = g.createLinearGradient(0, 0, s, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-out'; const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = v; g.fillRect(0, 0, s, s); });
  const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: '#ffd9a0', opacity: 0.2, side: THREE.DoubleSide });
  for (const [dx, wd, tilt] of [[-R * 0.9, 1.6, -0.55], [-R * 0.35, 0.9, -0.6], [-R * 0.65, 0.5, -0.5]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(wd, R * 2.6), m); p.position.set(x + dx + 2.2, yc + 1, z + 2.2); p.rotation.set(0, Math.PI / 4, tilt); p.userData.fx = true; group.add(p);
  }
  anim.push((t) => { m.opacity = (0.1 + 0.04 * Math.sin(t * 0.8)) * (hour.p < 0.6 ? 1 : 1.6); });
}

function noriaMover(m, kit) {
  const big = m.skin === 'noriaB', R = m.r + 3, o = new THREE.Group();
  const spin = new THREE.Group(); spin.position.set(m.x, m.y, m.z);
  const wheel = wheelBag(m.r, R, 1.28, true).mesh(wetwood); spin.add(wheel);
  // 軸受けは開いた木の脚。回る輪の向こうが透けて見える
  const still = new Bag(), back = m.z - 2.35;
  for (const side of [-1, 1]) {
    const foot = m.x + side * R * 0.48;
    still.box('#d9cdb4', foot, WL, back, 1.5, 1.1, 1.4); still.box('#3a3432', foot, WL + 0.66, back, 1.55, 0.22, 1.45);
    still.beam('#8a5a34', [foot, WL + 0.6, back], [m.x + side * 0.3, m.y, back + 0.6], 0.42);
  }
  still.box('#5c3a26', m.x, m.y, back + 0.6, 1.4, 0.45, 1);
  const stone = still.mesh(matte);
  o.add(spin, stone);
  // 水面の下に逆さの写しを置くと、波ごしに映り込みに見える
  const mirror = new THREE.Group(); mirror.scale.y = -1; mirror.position.y = WL * 2;
  const spin2 = new THREE.Group(); spin2.position.copy(spin.position);
  spin2.add(wheelBag(m.r, R, 1.28, false).mesh(wetwood, false)); mirror.add(spin2, new THREE.Mesh(stone.geometry, stone.material)); o.add(mirror);
  if (big) { // 灯の時間に輪の形が水面にも浮かぶ
    const lit = new Bag();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; lit.ball('#ffd28a', Math.cos(a) * (R + 0.45), Math.sin(a) * (R + 0.45), 1.45, 0.15); }
    const beads = lit.mesh(glow, false); spin.add(beads); spin2.add(new THREE.Mesh(beads.geometry, glow));
  }
  kit.anim.push(() => { spin.rotation.z = spin2.rotation.z = m.yaw; });
  spill(o, kit.anim, m.x, m.y, m.z, R, big ? 520 : 300, big ? 11 : 3);
  shafts(o, kit.anim, m.x, m.y, m.z, R);
  return o;
}

/* ---------- 乗り物と小さな仕掛け ---------- */
function bucketTray(m, kit) {
  const o = new THREE.Group(), bag = new Bag();
  bag.box('#8a5a34', 0, -0.09, 0, 1.9, 0.18, 1.9);
  for (let i = -3; i <= 3; i++) bag.box('#4a2e1e', i * 0.27, 0.004, 0, 0.025, 0.008, 1.86);
  bag.box('#66402a', 0, -0.3, 0, 1.6, 0.24, 1.6);
  for (const s of [-1, 1]) {
    bag.box('#9b6a3e', s * 0.95, 0.2, 0, 0.12, 0.44, 1.96); bag.box('#c9783c', s * 0.95, 0.44, 0, 0.17, 0.08, 2);
    for (const q of [-1, 1]) bag.box('#c9783c', s * 0.95, 0.14, q * 0.95, 0.17, 0.6, 0.12);
    bag.beam('#d8c39a', [s * 0.98, 0.4, 0.7], [s * 0.98, 1.7, 0], 0.05); bag.beam('#d8c39a', [s * 0.98, 0.4, -0.7], [s * 0.98, 1.7, 0], 0.05);
  }
  bag.cyl('#3d2618', 0, 1.7, 0, 0.07, 2.56, 8, 1, 0, Math.PI / 2);
  o.add(bag.mesh(wetwood));
  const gates = [-1, 1].map((s) => { const g = new Bag().box('#9b6a3e', 0, 0.2, 0, 1.84, 0.4, 0.09).box('#c9783c', 0, 0.4, 0, 1.9, 0.07, 0.13).mesh(wetwood); g.position.z = s * 0.95; o.add(g); return g; });
  let a = 0, b = 0, last = 0;
  kit.anim.push((t) => {
    const dt = clamp(t - last, 0, 0.1); last = t;
    a += ((m.open === 'n' ? 1 : 0) - a) * Math.min(1, dt * 14); b += ((m.open === 's' ? 1 : 0) - b) * Math.min(1, dt * 14);
    gates[0].position.y = -a * 0.42; gates[1].position.y = -b * 0.42; o.position.set(m.px, m.py, m.pz);
  });
  return o;
}
function raft(m, kit) {
  const o = new THREE.Group(), bag = new Bag();
  for (let i = 0; i < 6; i++) { const x = -0.79 + i * 0.316; bag.cyl(i % 2 ? '#a5713f' : '#8a5a34', x, -0.17, 0, 0.165, 1.96, 9, 1, Math.PI / 2); for (const s of [-1, 1]) bag.cyl('#d8b27a', x, -0.17, s * 0.985, 0.14, 0.02, 9, 1, Math.PI / 2); }
  for (const z of [-0.65, 0.65]) bag.box('#d8c39a', 0, -0.012, z, 1.94, 0.03, 0.09);
  for (const s of [-1, 1]) { for (const z of [-0.85, 0, 0.85]) bag.cyl('#66402a', s * 0.93, 0.2, z, 0.06, 0.46, 6); bag.box('#d8c39a', s * 0.93, 0.42, 0, 0.05, 0.05, 1.8); }
  bag.ball('#e8b45a', 0.93, 0.6, 0.85, 0.12, 0.16, 0.12);
  o.add(bag.mesh(wetwood)); kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); });
  return o;
}
function copperBucket(m, kit) {
  const o = new THREE.Group(), car = new THREE.Group(), bag = new Bag();
  bag.box('#c96f3a', 0, -0.1, 0, 1.9, 0.2, 1.9); bag.cyl('#a5542c', 0, -0.45, 0, 1.15, 0.5, 8, 1.15);
  for (const s of [-1, 1]) { bag.box('#d98a4a', s * 0.95, 0.2, 0, 0.1, 0.44, 1.96); bag.box('#f0b070', s * 0.95, 0.44, 0, 0.16, 0.07, 2); for (let i = -3; i <= 3; i++) bag.ball('#f0c080', s * 1.02, 0.18, i * 0.27, 0.04); bag.beam('#e8d5a8', [s * 0.95, 0.45, 0], [0, 2.7, 0], 0.05); }
  car.add(bag.mesh(metal)); o.add(car);
  const gates = [-1, 1].map((s) => { const g = new Bag().box('#d98a4a', 0, 0.2, 0, 1.84, 0.4, 0.08).box('#f0b070', 0, 0.4, 0, 1.9, 0.06, 0.12).mesh(metal); g.position.z = s * 0.95; car.add(g); return g; });
  // つるべの櫓と滑車
  const fr = new Bag(), top = m.a[1] + 3.6, x = m.a[0], z = m.a[2];
  for (const s of [-1, 1]) for (const q of [-1, 1]) fr.beam('#74482a', [x + s * 1.45, WL, z + q * 0.9], [x + s * 1.25, top, z], 0.17);
  fr.box('#66402a', x, top, z, 2.9, 0.22, 0.22); fr.cyl('#c9783c', x, top - 0.3, z, 0.34, 0.16, 16, 1, Math.PI / 2);
  o.add(fr.mesh(wetwood));
  const rope = shade(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.06), matte.clone())); rope.material.vertexColors = false; rope.material.color.set('#e8d5a8'); o.add(rope);
  kit.anim.push((t) => {
    car.position.set(m.px, m.py, m.pz); gates[0].position.y = m.open === 'n' ? -0.42 : 0; gates[1].position.y = m.open === 's' ? -0.42 : 0;
    const h = Math.max(0.1, top - 0.3 - (m.py + 2.7)); rope.scale.y = h; rope.position.set(x, m.py + 2.7 + h / 2, z);
  });
  return o;
}
function basin(m, kit) {
  const o = new THREE.Group(), spin = new THREE.Group(), bag = new Bag(), n = 24;
  bag.cyl('#e3d6bc', 0, -0.16, 0, m.r, 0.3, 40);
  bag.cyl('#3a3432', 0, -0.45, 0, m.r * 0.96, 0.3, 32);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    bag.box('#4fb4c4', Math.cos(a) * m.r * 0.52, 0.006, -Math.sin(a) * m.r * 0.52, m.r * 0.9, 0.012, 0.34, a);
    for (const s of [-1, 1]) bag.box('#8a7f6a', Math.cos(a) * m.r * 0.52 + Math.sin(a) * 0.23 * s, 0.01, -Math.sin(a) * m.r * 0.52 + Math.cos(a) * 0.23 * s, m.r * 0.9, 0.016, 0.07, a);
  }
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; bag.box(i % 2 ? '#3a3432' : '#f0e6cc', Math.cos(a) * m.r * 0.9, 0.006, Math.sin(a) * m.r * 0.9, 0.3, 0.012, m.r * 0.22, -a); }
  bag.cyl('#4fb4c4', 0, 0.008, 0, 0.55, 0.012, 24); bag.cyl('#c9783c', 0, 0.012, 0, 0.22, 0.014, 16);
  spin.add(bag.mesh(wetwood)); spin.position.set(m.x, m.y, m.z); o.add(spin);
  const st = new Bag(); st.cyl('#e3d6bc', m.x, (m.y - 0.6 + WL) / 2, m.z, 0.9, m.y - 0.6 - WL, 12, 0.8);
  for (let k = 1; k < 5; k++) st.cyl('#3a3432', m.x, WL + k * 1.3, m.z, 0.93, 0.35, 12);
  o.add(st.mesh(matte));
  kit.anim.push(() => { spin.rotation.y = m.yaw; });
  return o;
}

// ぶつかると弾む小さなもの
function critter(m) {
  const bag = new Bag(), s = m.skin;
  if (s === 'frog') { bag.ball('#5fa83c', 0, 0.17, 0, 0.27, 0.18, 0.25); bag.ball('#e8e0a0', 0.1, 0.12, 0.08, 0.17, 0.11, 0.17); for (const q of [-1, 1]) { bag.ball('#6fbc46', 0.08, 0.34, q * 0.12, 0.09); bag.ball('#1a1a10', 0.15, 0.36, q * 0.13, 0.04); bag.ball('#4c8c30', -0.14, 0.08, q * 0.24, 0.16, 0.08, 0.09); } }
  else if (s === 'jar') { bag.ball('#b5653a', 0, 0.3, 0, 0.3, 0.32, 0.3, 2); bag.cyl('#c97a48', 0, 0.62, 0, 0.13, 0.18, 12, 1.25); bag.cyl('#e3d6bc', 0, 0.3, 0, 0.305, 0.07, 16); }
  else if (s === 'basket') { bag.cyl('#c89a54', 0, 0.2, 0, 0.34, 0.38, 14, 1.28); bag.cyl('#8a6430', 0, 0.39, 0, 0.45, 0.06, 14); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.1 + (i % 3) * 0.09; bag.ball(i % 3 ? '#c22f36' : '#e8892f', Math.cos(a) * q, 0.46 + (i < 4 ? 0.14 : 0), Math.sin(a) * q, 0.12); } }
  else if (s === 'hedgehog') { bag.ball('#7a5a3c', 0, 0.17, 0, 0.26, 0.19, 0.22); for (let i = 0; i < 46; i++) { const a = i * 2.399, q = Math.sqrt(i / 46), x = Math.cos(a) * q * 0.22, z = Math.sin(a) * q * 0.2, y = 0.2 + 0.17 * (1 - q * q); bag.beam('#4a3424', [x, y, z], [x * 1.45 - 0.05, y + 0.1, z * 1.45], 0.025); } bag.ball('#e8c9a0', 0.24, 0.12, 0, 0.11, 0.09, 0.09); bag.ball('#1a1010', 0.35, 0.12, 0, 0.035); }
  else if (s === 'copperdrum') { bag.cyl('#c9703a', 0, 0.2, 0, 0.5, 0.38, 24); bag.cyl('#f0b070', 0, 0.41, 0, 0.52, 0.05, 24); bag.cyl('#e0915a', 0, 0.445, 0, 0.3, 0.03, 24); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; bag.ball('#ffd090', Math.cos(a) * 0.5, 0.22, Math.sin(a) * 0.5, 0.055); } }
  else if (s === 'cat') { bag.ball('#e8953c', 0, 0.16, 0, 0.3, 0.17, 0.22); bag.ball('#f2a850', 0.22, 0.27, 0.06, 0.15); for (const q of [-1, 1]) bag.cyl('#c87420', 0.24, 0.43, 0.06 + q * 0.08, 0.055, 0.12, 4, 0.05); for (let i = 0; i < 3; i++) bag.box('#b86418', -0.1 + i * 0.1, 0.32, 0, 0.04, 0.03, 0.3); bag.beam('#e8953c', [-0.27, 0.1, 0], [-0.08, 0.06, 0.3], 0.09); }
  else if (s === 'duck') { bag.ball('#f6efd8', 0, 0.17, 0, 0.27, 0.17, 0.2); bag.ball('#2f7a5a', 0.2, 0.37, 0, 0.12); bag.ball('#f2a32c', 0.34, 0.35, 0, 0.09, 0.035, 0.07); bag.ball('#d8cfb4', -0.06, 0.2, 0.17, 0.17, 0.09, 0.05); bag.ball('#d8cfb4', -0.06, 0.2, -0.17, 0.17, 0.09, 0.05); bag.ball('#141414', 0.26, 0.41, 0.08, 0.025); }
  else if (s === 'turtle') { bag.ball('#4f7a3a', 0, 0.13, 0, 0.26, 0.16, 0.22); for (let i = 0; i < 6; i++) bag.ball('#83a052', Math.cos(i) * 0.13, 0.25, Math.sin(i) * 0.11, 0.07, 0.035, 0.07); bag.ball('#9fbc6a', 0.29, 0.13, 0, 0.09); for (const a of [-1, 1]) for (const b of [-1, 1]) bag.ball('#9fbc6a', a * 0.17, 0.05, b * 0.19, 0.07); }
  else { bag.cyl('#4a3424', 0, 0.3, 0, 0.3, 0.56, 14, 1.15); bag.cyl('#c9783c', 0, 0.12, 0, 0.33, 0.06, 14); bag.cyl('#c9783c', 0, 0.48, 0, 0.36, 0.06, 14); bag.cyl('#3a4f9c', 0, 0.585, 0, 0.3, 0.02, 14); bag.beam('#d8b27a', [0.1, 0.5, 0], [0.4, 0.95, 0.1], 0.07); }
  return bag.mesh(s === 'copperdrum' ? metal : matte);
}

/* ---------- 町 ---------- */
function house(bag, lamps, r, x, y, z, s) {
  const w = (1.6 + r() * 1.4) * s, d = (1.5 + r() * 1.1) * s, floors = 1 + (r() < 0.55 ? 1 : 0), h = floors * 1.15 * s;
  const wall = ['#efe3c8', '#e6cfa6', '#d9b98c', '#f2e8d4'][(r() * 4) | 0];
  bag.box(wall, x, y + h / 2, z, w, h, d);
  // 下の段は玄武岩の縞
  for (let k = 0; k < 3; k++) bag.box('#3a3432', x, y + 0.12 + k * 0.26 * s, z, w + 0.04, 0.12 * s, d + 0.04);
  bag.box('#c9a878', x, y + h + 0.08, z, w + 0.18, 0.16, d + 0.18); bag.box('#b08c5c', x, y + h + 0.2, z, w - 0.2, 0.1, d - 0.2);
  for (let f = 0; f < floors; f++) {
    const yy = y + 0.75 * s + f * 1.1 * s;
    for (const [face, len] of [['x', d], ['z', w]]) {
      const n = Math.max(1, Math.floor(len / 0.75));
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n * len - len / 2, px = face === 'x' ? x + w / 2 + 0.015 : x + q, pz = face === 'x' ? z + q : z + d / 2 + 0.015;
        const lit = r() < 0.45, to = lit ? lamps : bag, col = lit ? '#ffcf80' : '#27303c', ww = face === 'x' ? 0.04 : 0.28 * s, dd = face === 'x' ? 0.28 * s : 0.04;
        to.box(col, px, yy, pz, ww, 0.4 * s, dd); to.cyl(col, px, yy + 0.2 * s, pz, 0.14 * s, 0.04, 6, 1, face === 'x' ? 0 : Math.PI / 2, face === 'x' ? Math.PI / 2 : 0);
        bag.box('#8a5a34', px, yy - 0.23 * s, pz, face === 'x' ? 0.09 : 0.38 * s, 0.05, face === 'x' ? 0.38 * s : 0.09);
      }
    }
  }
  if (r() < 0.6) { // 張り出しの木の露台と日よけ
    const c = ['#c0392b', '#2f6f7e', '#e8a03c', '#7a3f6e'][(r() * 4) | 0], yy = y + h * 0.55;
    bag.box('#74482a', x + w / 2 + 0.22, yy - 0.1, z, 0.44, 0.08, d * 0.7); bag.box('#74482a', x + w / 2 + 0.42, yy + 0.08, z, 0.05, 0.3, d * 0.7);
    bag.box(c, x + w / 2 + 0.3, yy + 0.62, z, 0.66, 0.05, d * 0.76, 0, 0, -0.35);
  }
  if (r() < 0.5) for (let i = 0; i < 3; i++) { const px = x - w / 3 + i * w / 3, pz = z - d / 3; bag.cyl('#b5653a', px, y + h + 0.36, pz, 0.11, 0.22, 8, 1.3); bag.ball('#6f9a44', px, y + h + 0.56, pz, 0.17); }
}
function fruitTree(bag, r, x, y, z, s, kind) {
  bag.cyl('#7a5030', x, y + 0.45 * s, z, 0.13 * s, 0.9 * s, 7, 0.7);
  const leaf = ['#4f7d34', '#6a9440', '#3f6a30'], crown = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(), q = i ? 0.5 * s : 0; crown.push([x + Math.cos(a) * q, y + (1.15 + (i ? r() * 0.25 : 0.4)) * s, z + Math.sin(a) * q]); }
  crown.forEach((c, i) => bag.ball(leaf[i % 3], c[0], c[1], c[2], 0.58 * s, 0.48 * s, 0.58 * s, i ? 0 : 1));
  for (let i = 0; i < 9; i++) { const c = crown[i % 5], a = r() * 6.3, b = r() * 1.3; bag.put(GEM(), kind === 'apricot' ? '#ffa02c' : '#e0283a', c[0] + Math.cos(a) * Math.cos(b) * 0.52 * s, c[1] + Math.sin(b) * 0.42 * s, c[2] + Math.sin(a) * Math.cos(b) * 0.52 * s, 0.1 * s, 0.1 * s, 0.1 * s, a, b, 0); }
}
function poplar(bag, r, x, y, z, s) { bag.cyl('#7a5030', x, y + 0.4, z, 0.09, 0.8, 6); for (let i = 0; i < 3; i++) bag.ball(i % 2 ? '#587f3a' : '#47702f', x + (r() - 0.5) * 0.1, y + (1 + i * 0.75) * s, z, (0.42 - i * 0.09) * s, 0.7 * s, (0.42 - i * 0.09) * s); }
function palm(bag, r, x, y, z, s) {
  let px = x, pz = z; const lean = r() - 0.5;
  for (let i = 0; i < 6; i++) { bag.cyl(i % 2 ? '#8a6a44' : '#76583a', px, y + (i + 0.5) * 0.45 * s, pz, 0.15 * s, 0.47 * s, 7, 0.85); px += lean * 0.07; }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + r(), top = y + 2.75 * s; bag.beam('#5d8c3a', [px, top, pz], [px + Math.cos(a) * 0.8 * s, top + 0.25 * s, pz + Math.sin(a) * 0.8 * s], 0.3 * s, 0.05); bag.beam('#4a7830', [px + Math.cos(a) * 0.8 * s, top + 0.25 * s, pz + Math.sin(a) * 0.8 * s], [px + Math.cos(a) * 1.45 * s, top - 0.35 * s, pz + Math.sin(a) * 1.45 * s], 0.2 * s, 0.04); }
}
function lantern(bag, lamps, x, y, z, h = 1) { bag.cyl('#3a3432', x, y + h / 2, z, 0.05, h, 6); bag.cyl('#c9783c', x, y + h + 0.26, z, 0.17, 0.1, 8, 0.2); lamps.cyl('#ffd28a', x, y + h + 0.1, z, 0.11, 0.22, 8); }
function roses(bag, r, x, y, z, n, spread) {
  for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * spread, pz = z + (r() - 0.5) * spread, hh = 0.22 + r() * 0.28; bag.ball('#4a7a32', px, y + hh * 0.6, pz, 0.18, hh * 0.7, 0.18, 0); bag.ball(['#e0405a', '#f2889a', '#c8234a', '#ffe0d8'][(r() * 4) | 0], px + 0.05, y + hh * 1.25, pz + 0.05, 0.11, 0.09, 0.11, 0); }
}

export default {
  ground: -16,
  dust: [0.12, 0.2, '#fff1d0'],
  floor: {
    main: ['#f0e4cc', '#e8dcc2'], parlor: ['#e0ac72', '#d49f66'], station: ['#d99c64', '#cd9058'], slide: ['#f0b878', '#e4aa6a'], tower: ['#f6ead0', '#eadcc0'],
    lawn: ['#e4f0b8', '#d8e8aa'], leaf: ['#ffffff', '#ffffff'], table: ['#ffffff', '#ffffff'], fair: ['#f4d8c0', '#ecceb4'], court: ['#ffffff', '#f2ece2'], sweets: ['#ffffff', '#ffffff'],
  },
  rail: { color: '#c9783c', roughness: 0.3, metalness: 0.8 },
  trim: { color: '#f4e8cc', roughness: 0.55 },
  skirt: (w) => w.a[1] - (WL - 0.3),
  thick: 0.3,
  mat(name) {
    if (!matte) sharedMats();
    const [p, rough, coat] = FLOOR[name] || FLOOR.main;
    return phys({ map: pic(p), bumpMap: pic(p), bumpScale: 1.2, vertexColors: true, roughness: rough, clearcoat: coat, clearcoatRoughness: 0.2 });
  },
  // てっぺんの舞台(slide)は石の壁を消して木組みで支え、後ろの水車と映り込みを隠さない
  side(name) {
    if (name === 'slide') return new THREE.MeshBasicMaterial({ visible: false });
    return phys({ map: pic('ablaq'), bumpMap: pic('ablaq'), bumpScale: 1.5, roughness: 0.75, side: THREE.DoubleSide });
  },
  rails(rails, kit) {
    if (!matte) sharedMats();
    const bag = new Bag(), o = new THREE.Group();
    for (const q of rails) {
      const u = new THREE.Vector3(...q.u), v = new THREE.Vector3(...q.v), w = new THREE.Vector3(...q.w), c = new THREE.Vector3(...q.c), len = q.e[0] * 2, h = q.e[1] * 2;
      const part = (col, along, up, L, H, T) => { M4.makeBasis(u.clone().multiplyScalar(L), v.clone().multiplyScalar(H), w.clone().multiplyScalar(T)).setPosition(c.clone().addScaledVector(u, along).addScaledVector(v, up)); bag.raw(BOX(), col, M4); };
      // 低い石の胸壁。黒い石の上に白い笠石
      const n = Math.max(1, Math.round(len / 0.5));
      for (let i = 0; i < n; i++) part(i % 2 ? '#3a3432' : '#d9cdb4', -len / 2 + (i + 0.5) * len / n, -0.05, len / n, h - 0.1, q.e[2] * 2);
      part('#f4e8cc', 0, h / 2 - 0.05, len + 0.06, 0.1, q.e[2] * 2 + 0.07);
    }
    o.add(bag.mesh(wetwood));
    return o;
  },
  mover(m, kit) {
    if (!matte) sharedMats();
    if (m.type === 'wheel') return noriaMover(m, kit);
    if (m.type === 'tray') return m.wheel ? bucketTray(m, kit) : m.skin === 'raft' ? raft(m, kit) : copperBucket(m, kit);
    if (m.type === 'disc') return basin(m, kit);
    if (m.type === 'bump' || m.type === 'slider') {
      const o = new THREE.Group(), body = critter(m); o.add(body);
      let lx = m.px, heading = 0;
      kit.anim.push((t, w) => {
        const a = w.t - m.hit, k = m.hit && a < 0.8 ? Math.exp(-a * 4) : 0;
        o.position.set(m.px, m.py, m.pz);
        body.scale.set(1 + Math.sin(a * 24) * k * 0.2, 1 - Math.sin(a * 24) * k * 0.2, 1 + Math.sin(a * 24) * k * 0.2);
        // ぶつかると、蛙は跳び、猫は伸び上がり、はりねずみは転がる
        body.position.y = (m.skin === 'frog' ? 1.1 : m.skin === 'cat' ? 0.35 : 0) * (m.hit && a < 0.7 ? Math.sin(a / 0.7 * Math.PI) : 0);
        if (m.skin === 'hedgehog') body.rotation.y = m.hit && a < 1.2 ? a * 10 : Math.sin(t * 0.5) * 0.4;
        else if (m.skin === 'duck' || m.skin === 'turtle') { const v = m.type === 'slider' ? (m.skin === 'duck' ? (m.vx || 0) : (m.vz || 0)) : 0; if (Math.abs(v) > 0.05) heading = m.skin === 'duck' ? (v > 0 ? 0 : Math.PI) : (v > 0 ? -Math.PI / 2 : Math.PI / 2); body.rotation.y = heading; }
        else if (m.skin === 'frog') body.rotation.y = 0.6;
      });
      return o;
    }
    return null;
  },
  goal(G) {
    if (!matte) sharedMats();
    const o = new THREE.Group(), bag = new Bag(), lamps = new Bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const rings = [[1.45, '#2f6f7e'], [1.2, '#f3e8ce'], [0.95, '#a8432f'], [0.7, '#f3e8ce'], [0.45, '#d99a46']];
    rings.forEach(([rad, col], i) => bag.cyl(col, cx, G.h + 0.004 + i * 0.002, cz, rad, 0.006, i % 2 ? 40 : 8));
    for (const [dx, dz] of [[-2.7, -2.2], [2.7, -2.2], [-2.7, 1.4]]) lantern(bag, lamps, cx + dx, G.h, cz + dz, 1.1);
    o.add(bag.mesh(wetwood), lamps.mesh(glow, false));
    return o;
  },
  check(c, i, kit) {
    if (!matte) sharedMats();
    const o = new THREE.Group(), bag = new Bag(), x = c.x + 0.18, z = c.z + 0.18;
    bag.cyl('#3a3432', x, c.h + 0.3, z, 0.05, 0.6, 6); bag.cyl('#c9783c', x, c.h + 0.86, z, 0.17, 0.1, 8, 0.2);
    o.add(bag.mesh(metal));
    const m = new THREE.MeshStandardMaterial({ color: '#8a7a5a', emissive: C('#ffb347'), emissiveIntensity: 0 });
    const l = new THREE.Mesh(CYL(8), m); l.scale.set(0.12, 0.22, 0.12); l.position.set(x, c.h + 0.71, z); o.add(l);
    kit.anim.push((t, w) => { m.emissiveIntensity = w.checkIndex >= i ? 2.6 : 0; });
    return o;
  },
  sky(g, W0, H) {
    const q = g.createLinearGradient(0, 0, 0, H); [[0, '#24405e'], [0.5, '#35607a'], [1, '#c98a6a']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, W0, H);
  },
  build(kit) {
    if (!matte) sharedMats();
    const { lv, group, anim } = kit, r = rng(41);
    const bag = new Bag(), wet = new Bag(), lamps = new Bag(), flora = new Bag();
    hour.p = 0;

    // 川
    const river = new THREE.Mesh(new THREE.PlaneGeometry(240, 220).rotateX(-Math.PI / 2).translate(30, WL, 0), waterMat()); river.userData.fx = true; river.renderOrder = 1; group.add(river);
    anim.push((t) => { water.uT.value = t; });

    // 道の通る所を控える
    const way = [];
    for (const c of lv.cells.values()) way.push([c.x + 0.5, c.z + 0.5, c.h[0]]);
    for (const s of lv.sheets) for (let i = 0; i <= 40; i++) { const p = s.line(i / 40); way.push([p[0], p[2], p[1]]); }
    for (let z = 14; z <= 22; z++) way.push([13, z, 0]);
    way.push([44.5, -7, 5.4], [52, -19, 3]);
    const near = (x, z) => { let d = 1e9, q = way[0]; for (const p of way) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; q = p; } } return [d, q]; };
    const wheels = [[19, 10, 7.6], [66, -30, 9.8]];

    // 道の下の土台。水道橋はアーチ、土手は石積み
    for (const s of lv.sheets) {
      const duct = s.skin === 'duct';
      let len = 0, prev = s.line(0);
      const pts = []; for (let i = 0; i <= 300; i++) { const p = s.line(i / 300); len += Math.hypot(p[0] - prev[0], p[2] - prev[2]); prev = p; pts.push([p, len]); }
      const at = (d) => pts.find((q) => q[1] >= d)?.[0] || pts[pts.length - 1][0];
      const span = duct ? 3.6 : 0.8;
      for (let d = duct ? 1.2 : 0.2; d < len; d += span) {
        const p = at(d), q = at(Math.min(len, d + 0.3)), yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]), top = p[1] - 0.3, hw = p[3];
        if (!duct) { for (let y = WL - 0.3, k = 0; y < top; y += 0.4, k++) bag.box(k % 2 ? '#4a423c' : '#c7b48e', p[0], y + 0.2, p[2], 0.9, 0.4, hw * 2 - 0.15, yaw); continue; }
        for (let y = WL - 0.3, k = 0; y < top - 0.02; y += 0.6, k++) { const h = Math.min(0.6, top - y); bag.box(k % 9 === 7 ? '#4a423c' : k % 2 ? '#dccbaa' : '#e3d6bc', p[0], y + h / 2, p[2], 0.75, h, hw * 1.7, yaw); }
        // 次の柱へ渡すアーチ
        bag.box('#3a3432', p[0], WL + 0.2, p[2], 1.3, 0.8, hw * 1.9, yaw);
        const rise = Math.min(2.6, (top - WL) * 0.55);
        if (d + span > len) continue;
        for (let k = 0; k < 12; k++) {
          const u = (k + 0.5) / 12, m = at(d + span * u), v = u * 2 - 1, drop = rise * (1 - Math.sqrt(1 - v * v)) + 0.22, yy = m[1] - 0.3;
          bag.box('#e3d6bc', m[0], yy - drop / 2, m[2], span / 12 + 0.03, drop, hw * 1.55, yaw);
          // アーチの縁は玄武岩、頂の石だけ白
          bag.box(k === 5 || k === 6 ? '#fbf3de' : '#3a3432', m[0], yy - drop, m[2], span / 12 + 0.02, 0.3, hw * 1.76, yaw);
        }
      }
      // 水の道の両縁の笠石と、流れる水の筋
      if (duct) for (let d = 0.2; d < len - 1.4; d += 0.36) {
        const p = at(d), q = at(d + 0.3), yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1;
        for (const side of [-1, 1]) { const e = side * p[3]; if (p[5] > 0.05) wet.box((d * 3 | 0) % 2 ? '#e3d6bc' : '#cbbd9e', p[0] - dz / l * e, p[1] + p[5] * e * e + 0.03, p[2] + dx / l * e, 0.38, 0.14, 0.2, yaw); }
      }
      if (duct) {
        const tx = pic('streak', 256).clone(); tx.needsUpdate = true; tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
        const pos = [], uv = [], idx = [];
        for (let i = 0; i <= 160; i++) { const d = len * i / 160, p = at(d), q = at(Math.min(len, d + 0.3)), o = at(Math.max(0, d - 0.3)), dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz) || 1; for (const side of [-1, 1]) { const e = side * p[3] * 0.82; pos.push(p[0] - dz / l * e, p[1] + p[5] * e * e + 0.035, p[2] + dx / l * e); uv.push(side * 0.5 + 0.5, d / 3); } if (i) { const n = i * 2; idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        const stream = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, color: '#bff4ff', transparent: true, depthWrite: false, opacity: 0.8, side: THREE.DoubleSide })); stream.userData.fx = true; group.add(stream);
        anim.push((t) => { tx.offset.y = -t * 0.75; });
      }
    }

    // 川の中の台地と、その上の町。手前側は低い草木だけ
    const taken = [];
    for (let x = -14; x <= 84; x += 3.6) for (let z = -54; z <= 46; z += 3.6) {
      const px = x + (r() - 0.5) * 2, pz = z + (r() - 0.5) * 2, [d, q] = near(px, pz);
      if (d < 4.2 || d > 17) continue;
      if (wheels.some(([wx, wz, R]) => Math.abs(pz - wz) < 4.5 && Math.abs(px - wx) < R + 2)) continue;
      // 大水車の映り込む水は空けておく
      if (px > 60 && pz > -28 && pz < -6 && px - pz > 74) continue;
      const far = px + pz < q[0] + q[1] - 1.5;
      if (!far && r() < 0.62) continue;
      const rad = far ? 2.2 + r() * 0.8 : 1 + r() * 0.8;
      if (!far && d < rad + 3.4) continue;
      if (px > 50 && pz > -30) continue; // ゴールから見る水面の映り込みは空けておく
      taken.push([px, pz]);
      const gy = WL + (far ? 0.45 + (r() < 0.3 ? 0.8 : 0) : 0.28);
      bag.cyl('#8d7b62', px, (gy + WL - 1) / 2, pz, rad, gy - WL + 1, 9, 0.9); flora.cyl(r() < 0.5 ? '#8aa04c' : '#a89a5c', px, gy + 0.03, pz, rad * 0.9, 0.08, 9);
      if (far) {
        const dist = d;
        if (dist > 6 && r() < 0.78) { house(bag, lamps, r, px - 0.3, gy, pz - 0.3, 0.85 + r() * 0.3); if (r() < 0.6) fruitTree(flora, r, px + 1.4, gy, pz + 0.6, 0.6 + r() * 0.3, r() < 0.5 ? 'apricot' : 'pom'); if (r() < 0.45) poplar(flora, r, px + 0.3, gy, pz + 1.7, 0.9); }
        else { r() < 0.5 ? palm(flora, r, px, gy, pz, 0.8 + r() * 0.4) : poplar(flora, r, px, gy, pz, 1 + r() * 0.4); fruitTree(flora, r, px + 0.9, gy, pz - 0.5, 0.7, 'pom'); roses(flora, r, px - 0.7, gy, pz + 0.7, 7, 1.4); }
      } else {
        roses(flora, r, px, gy, pz, 5, rad * 1.3);
        for (let i = 0; i < 9; i++) { const a = r() * 6.3, k = rad * (0.6 + r() * 0.5); flora.cyl(i % 3 ? '#7f9a44' : '#c8b46a', px + Math.cos(a) * k, gy + 0.3, pz + Math.sin(a) * k, 0.03, 0.6 + r() * 0.5, 4, 0.2); }
        flora.ball('#b8ac94', px + rad * 0.4, gy + 0.1, pz - rad * 0.2, 0.4, 0.25, 0.35);
      }
    }
    // 遠くの水車。町じゅうで大小の輪が回る
    const small = [[2, 16, 2.6], [27, -13, 3.4], [33, -19, 2.2], [47, -28, 4.2], [57, -40, 3], [13, -2, 2.4], [75, -41, 3.6]];
    small.forEach(([x, z, R], i) => {
      const spin = wheelBag(R * 0.45, R, 0.5, false).mesh(wetwood, false); const yc = WL + R * 0.9; spin.position.set(x, yc, z); group.add(spin);
      anim.push((t) => { spin.rotation.z = t * (0.5 - R * 0.07) + i; });
      pier(bag, x, yc, z - 1.3);
      if (i % 2) return;
      const m = new THREE.Mesh(spin.geometry, spin.material); m.scale.y = -1; m.position.set(x, WL * 2 - yc, z); group.add(m); anim.push(() => { m.rotation.z = spin.rotation.z; });
      for (let k = 0; k < 14; k++) wet.box('#e8fbff', x - R - 0.3 + r() * 0.5, WL + r() * R * 0.9, z + (r() - 0.5), 0.04, 0.25 + r() * 0.5, 0.04);
    });

    // 船着き場: 杭、舟、灯
    for (let x = 0; x <= 5; x += 1.25) for (const z of [29.8, 34.2]) { wet.cyl('#66402a', x, -0.35, z, 0.12, 1.9, 8); wet.cyl('#d8c39a', x, 0.45, z, 0.135, 0.12, 8); }
    lantern(bag, lamps, -0.35, 0, 29.8, 1.3); lantern(bag, lamps, 5.2, 0, 34.3, 1.3);
    const boat = (x, z, yaw, col) => { const b = new Bag(); b.ball(col, 0, 0, 0, 1.5, 0.34, 0.55, 2); b.ball('#4a2e1e', 0, 0.2, 0, 1.25, 0.16, 0.4, 2); for (const s of [-1, 1]) b.beam('#d8b27a', [s * 1.35, 0.05, 0], [s * 1.7, 0.55, 0], 0.09); b.box('#d8c39a', 0, 0.36, 0, 0.14, 0.05, 0.8); const m = b.mesh(wetwood); m.position.set(x, WL + 0.14, z); m.rotation.y = yaw; group.add(m); anim.push((t) => { m.position.y = WL + 0.14 + Math.sin(t * 1.3 + x) * 0.05; m.rotation.z = Math.sin(t + z) * 0.04; }); };
    boat(-2.4, 33.5, 0.4, '#2f6f7e'); boat(7, 37, -0.2, '#a8432f'); boat(8.6, 17.5, 1.3, '#8a5a34'); boat(58, -23, 0.9, '#2f6f7e'); boat(72, -20, -0.5, '#a8432f');
    // 流し灯籠
    for (const [x, z] of [[55.5, -22], [57.5, -17], [54, -12.5], [74, -26], [76.5, -18], [72.5, -11], [79, -31], [60, -8], [70, -3]]) { wet.box('#8a5a34', x, WL + 0.05, z, 0.5, 0.08, 0.5); lamps.ball('#ffd28a', x, WL + 0.27, z, 0.17, 0.22, 0.17); }
    // 葦
    for (let i = 0; i < 260; i++) { const k = r() < 0.55, x = k ? 4 + r() * 12 : 8 + r() * 9, z = k ? 34.5 + r() * 2.5 : 15 + r() * 7; if (Math.abs(x - 13) < 1.7) continue; const h = 0.6 + r() * 0.9; flora.cyl(i % 3 ? '#8a9a46' : '#b9a45a', x, WL + h / 2, z, 0.028, h, 4, 0.3); if (!(i % 5)) flora.cyl('#7a4a28', x, WL + h, z, 0.055, 0.22, 5); }
    // 蓮の葉
    for (let i = 0; i < 46; i++) { const x = r() * 16 - 4, z = 16 + r() * 8; if (Math.abs(x - 13) < 2) continue; flora.cyl('#5f8c3c', x, WL + 0.02, z, 0.2 + r() * 0.25, 0.015, 9); if (!(i % 4)) flora.ball('#f2a0b0', x, WL + 0.14, z, 0.12, 0.12, 0.12, 0); }

    // 果樹園と薔薇の庭
    for (const [x, z, k, s] of [[35.2, -11.2, 'apricot', 1.1], [37.8, -11.5, 'pom', 1], [40.6, -11.3, 'apricot', 1.2], [34.9, -8.2, 'pom', 0.9], [35, -5.2, 'apricot', 0.75], [43.5, -11.8, 'pom', 0.8], [33.5, -13.5, 'apricot', 1.3], [39, -14.5, 'pom', 1.2]]) {
      bag.cyl('#c7b48e', x, (5.2 + WL) / 2, z, 0.85, 5.2 - WL, 10, 0.95); bag.cyl('#3a3432', x, 5.2, z, 0.9, 0.25, 10); flora.cyl('#8a6a44', x, 5.36, z, 0.82, 0.08, 10); fruitTree(flora, r, x, 5.36, z, s, k);
    }
    for (let i = 0; i < 22; i++) { const x = 36.2 + i * 0.27; roses(flora, r, x, 5.3, -10.32, 2, 0.3); }
    for (let i = 0; i < 18; i++) roses(flora, r, 35.7, 5.3, -10 + i * 0.32, 2, 0.3);

    // 染め物の中庭: 干した布、染め桶、銅の器、店の日よけ
    const cloths = ['#c8323c', '#f0a53a', '#2f6f7e', '#3a4f9c', '#8a3f7a', '#6f9a44', '#e8607a'];
    const hang = (x0, z0, x1, z1, y, seed) => {
      const q = rng(seed), dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx);
      for (const k of [0, 1]) { const px = x0 + dx * k, pz = z0 + dz * k; bag.cyl('#74482a', px, (y + WL) / 2, pz, 0.1, y - WL, 7); bag.ball('#c9783c', px, y + 0.08, pz, 0.14); }
      bag.beam('#d8c39a', [x0, y, z0], [x1, y, z1], 0.05);
      const n = Math.floor(len / 0.95);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, h = 1.3 + q() * 1.5, g = new THREE.PlaneGeometry(len / n * 0.86, h, 4, 6).translate(0, -h / 2, 0);
        const m = new THREE.Mesh(g, phys({ color: cloths[(q() * cloths.length) | 0], roughness: 0.75, side: THREE.DoubleSide, sheen: 0.6 })); m.castShadow = true;
        m.position.set(x0 + dx * u, y - 0.03, z0 + dz * u); m.rotation.y = yaw; group.add(m);
        const p = g.attributes.position, rest = p.array.slice(), ph = q() * 6;
        anim.push((t) => { for (let j = 0; j < p.count; j++) { const yy = rest[j * 3 + 1]; p.array[j * 3 + 2] = Math.sin(t * 1.7 + ph + yy * 2.2 + rest[j * 3] * 3) * -yy * 0.09; } p.needsUpdate = true; });
      }
    };
    hang(46.5, -11.2, 49.6, -11.2, 8.6, 5); hang(49.4, -11.6, 49.4, -17.4, 8.9, 9); hang(47, -12.8, 47, -17, 8, 3);
    for (const [x, z, col] of [[47.6, -11.9, '#c8323c'], [48.6, -13.4, '#3a4f9c'], [47.8, -15, '#f0a53a'], [48.7, -16.6, '#2f6f7e']]) {
      bag.cyl('#c7b48e', x, (4.6 + WL) / 2, z, 0.62, 4.6 - WL, 10); wet.cyl('#8a5a34', x, 4.95, z, 0.55, 0.7, 14, 1.08); wet.cyl('#3a3432', x, 5.2, z, 0.62, 0.09, 14); wet.cyl(col, x, 5.3, z, 0.52, 0.03, 14);
    }
    // 中庭の手前と奥の縁に、銅の壺と盆
    const copper = new Bag();
    const pot = (x, y, z, s) => { copper.ball('#c9703a', x, y + 0.24 * s, z, 0.26 * s, 0.24 * s, 0.26 * s, 1); copper.cyl('#d98a4a', x, y + 0.52 * s, z, 0.1 * s, 0.18 * s, 10, 1.5); copper.cyl('#f0b070', x, y + 0.63 * s, z, 0.17 * s, 0.03 * s, 10); copper.beam('#f0b070', [x + 0.2 * s, y + 0.3 * s, z], [x + 0.45 * s, y + 0.55 * s, z], 0.05 * s); };
    bag.box('#d4c2a0', 54.6, 5.1, -11, 1.1, 0.22, 10); bag.box('#3a3432', 54.6, 4.94, -11, 0.9, 0.12, 10);
    for (let z = -15.5; z < -6; z += 1.9) { bag.beam('#74482a', [54, 3.6, z], [55, 5, z], 0.14); bag.box('#8d7b62', 54.05, 4.2, z, 0.2, 1.5, 0.3); }
    for (let z = -15.6; z < -6.4; z += 0.85) pot(54.7 + (r() - 0.5) * 0.4, 5.22, z, 0.75 + r() * 0.6);
    for (let x = 47.6; x < 49.8; x += 0.8) pot(x, 5.22, -3.6, 0.8 + r() * 0.4);
    bag.box('#d4c2a0', 48.6, 5.1, -3.6, 2.6, 0.22, 0.7); for (const x of [47.6, 49.6]) bag.beam('#74482a', [x, 3.8, -4], [x, 5, -3.4], 0.14);
    for (let i = 0; i < 5; i++) { const x = 47.4 + i * 1.5; copper.cyl('#e0915a', x, 6.7 + (i % 2) * 0.15, -10.35, 0.55, 0.07, 24, 1, Math.PI / 2); copper.cyl('#f0b070', x, 6.7 + (i % 2) * 0.15, -10.29, 0.3, 0.03, 16, 1, Math.PI / 2); bag.cyl('#74482a', x, 6, -10.45, 0.05, 1.4, 5); }
    group.add(copper.mesh(metal));

    // 水道橋の乗り口と、てっぺんの舞台の飾り
    for (const x of [17.3, 20.7]) { lantern(bag, lamps, x, 8.4, 5.3, 1); pot(x, 8.4, 6.2, 0.9); }
    group.add(copper.mesh(metal));
    for (const [x, z] of [[63.5, -36.5], [68.5, -36.5]]) { bag.cyl('#8a5a34', x, 13.05, z, 0.45, 0.5, 8, 0.8); roses(flora, r, x, 13.2, z, 6, 0.6); }
    for (let i = 0; i < 17; i++) { const u = i / 16, x = 63 + u * 6, y = 15.6 - Math.sin(u * Math.PI) * 0.6; lamps.ball(i % 2 ? '#ffd28a' : '#ff9a6a', x, y, -37, 0.11); if (i) bag.beam('#3a3432', [63 + (i - 1) / 16 * 6, 15.7 - Math.sin((i - 1) / 16 * Math.PI) * 0.6, -37], [x, y + 0.1, -37], 0.025); }
    for (const x of [63, 69]) bag.cyl('#74482a', x, 14.3, -37, 0.08, 3, 7);

    for (const x of [63.6, 68.4]) for (const z of [-38.2, -35.8]) wet.cyl('#66402a', x, (12.2 + WL) / 2, z, 0.16, 12.2 - WL, 7);
    for (let y = 0.4; y < 11; y += 3.6) for (const z of [-38.2, -35.8]) { wet.beam('#74482a', [63.6, y, z], [68.4, y + 3.4, z], 0.09); wet.beam('#74482a', [63.6, y + 3.4, z], [68.4, y + 3.4, z], 0.11); }
    for (const z of [-37, -31]) bag.box('#d4c2a0', 66, 12.45, z, 6.1, 0.66, 0.24);
    for (const x of [63, 69]) bag.box('#d4c2a0', x, 12.45, -34, 0.24, 0.66, 6.1);
    group.add(bag.tiles(matte), wet.tiles(wetwood, false), flora.tiles(matte, false), lamps.tiles(glow, false));

    // 鳥の群れ
    const birds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.6, 3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f6f2e8' }), 36); birds.frustumCulled = false; group.add(birds);
    anim.push((t, w) => {
      for (let i = 0; i < 36; i++) {
        const k = i % 12, f = (i / 12) | 0, cx = [10, 36, 62][f], cz = [8, -14, -34][f], a = t * 0.35 + f * 2 + k * 0.09, rad = 7 + (k % 4) * 0.5, side = i % 2 ? 1 : -1;
        M4.compose(V3.set(cx + Math.cos(a) * rad, 7 + f * 3 + Math.sin(t + k) * 0.3, cz + Math.sin(a) * rad), Q.setFromEuler(E.set(0, -a, side * Math.sin(t * 9 + k) * 0.6)), S3.set(1, 1, 1)); birds.setMatrixAt(i, M4);
      }
      birds.instanceMatrix.needsUpdate = true;
    });
  },
  mood(t, w, env) {
    const b = w.ball, dt = env.dt || 0.016, cam = env.camera;
    // 時刻は旅の進みで決まり、ゴールのあとは灯ともしまで進む
    const x = b.x, stops = [[0, 0], [12, 0.06], [22, 0.36], [30, 0.42], [42, 0.45], [52, 0.66], [64, 0.85]];
    let want = 0.85;
    for (let i = 1; i < stops.length; i++) if (x < stops[i][0]) { const [a, pa] = stops[i - 1], [c, pc] = stops[i]; want = pa + (pc - pa) * clamp((x - a) / (c - a), 0, 1); break; }
    if (w.done) want = 1.15;
    hour.p += (want - hour.p) * Math.min(1, dt * (w.done ? 0.35 : 0.8));
    let i = 1; while (i < HOURS.length - 1 && hour.p > HOURS[i].p) i++;
    const a = HOURS[i - 1], c = HOURS[i], k = clamp((hour.p - a.p) / (c.p - a.p), 0, 1);
    const mix = (key) => C(a[key]).lerp(C(c[key]), k);
    water.uDeep.value.copy(mix('deep')); water.uLit.value.copy(mix('lit'));
    env.sun.color.copy(mix('sun')); env.sun.intensity = a.power + (c.power - a.power) * k; env.haze.color.copy(mix('haze'));
    env.haze.near = 14; env.haze.far = 52;
    const lamp = a.lamp + (c.lamp - a.lamp) * k;
    if (glow) glow.emissiveIntensity = lamp;

    // 大水車の前では引いて見上げ、桶に乗っている間は輪の全体へ寄せる。ゴールでは水に映る輪まで入れる
    if (!cam) return;
    const s = this.shot || (this.shot = { fov: 30, x: 0, y: 0, z: 0 });
    let fov = 30, tx = 0, ty = 0, tz = 0;
    const tall = cam.aspect < 1;
    const look = (wx, wy, wz, f, amt) => { fov = 30 + (f - 30) * amt; tx = (wx - b.x) * amt; ty = (wy - b.y) * amt; tz = (wz - b.z) * amt; };
    const onA = Math.abs(b.z - 10) < 3.5 && b.x > 14 && b.x < 24, onB = Math.abs(b.z + 30) < 4 && b.x > 58;
    if (onB) look(66, clamp(b.y, 5, 9), -30, tall ? 56 : 47, 0.75);
    else if (onA) look(19, clamp(b.y, 4, 6.5), 10, tall ? 48 : 41, 0.7);
    else if (b.x > 55 && b.z < -24) look(66, 7, -30, tall ? 56 : 48, clamp((b.x - 55) / 6, 0, 0.55));
    if (w.done) { fov = 30; tx = ty = tz = 0; }
    const e = Math.min(1, dt * 1.8);
    s.fov += (fov - s.fov) * e; s.x += (tx - s.x) * e; s.y += (ty - s.y) * e; s.z += (tz - s.z) * e;
    s.r = clamp((s.r || 0) + (w.done ? dt / 3.5 : -dt), 0, 1);
    const R = s.r * s.r * (3 - 2 * s.r);
    water.uClear.value = R; env.haze.near += 60 * R; env.haze.far += 90 * R;
    let vfov = s.fov;
    if (R > 0) {
      this.from = this.from || cam.position.clone();
      const D = 70, ox = 66 - b.x, oy = 0.2 - b.y, oz = -30 - b.z;
      const side = V3.set(-0.16, 0.13, 1).setLength(D); side.x += ox; side.y += oy; side.z += oz;
      cam.position.copy(this.from).lerp(side, R);
      cam.lookAt(s.x + (ox - s.x) * R, s.y + (oy - s.y) * R, s.z + (oz - s.z) * R);
      const wide = 2 * Math.atan(Math.max(14 / (D * cam.aspect), 20.5 / D)) * 180 / Math.PI;
      vfov += (wide - vfov) * R;
    } else {
      if (this.from) { cam.position.copy(this.from); this.from = null; }
      cam.lookAt(s.x, s.y, s.z);
    }
    cam.updateMatrixWorld();
    if (Math.abs(cam.fov - vfov) > 0.02) { cam.fov = vfov; cam.updateProjectionMatrix(); }
  },
};
