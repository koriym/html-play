// 空にのぼる田んぼ。山の等高線に沿う棚田が、下るほど春の水鏡・初夏の苗・秋の稲・冬の刈り跡になる。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = [-30, -30], Q = 0.7, UP = new THREE.Vector3(0, 1, 0);
const HT = [[0, 44], [30, 35], [45, 29], [63, 25.2], [83, 22.8], [89, 21], [97, 19.3], [113, 17.5], [125, 16.2], [136, 11.8], [152, 9], [174, 5.4], [200, 2], [250, -6]];
// 季節は山の中心からの距離で決まる
const SEASON = { forest: 50, mirror: 92, seed: 123, gold: 157, stubble: 205 };
const TH0 = -0.25, TH1 = 1.82;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const hs = (r) => { let i = 1; while (i < HT.length - 1 && r > HT[i][0]) i++; const [a, b] = [HT[i - 1], HT[i]]; return lerp(a[1], b[1], clamp((r - a[0]) / (b[0] - a[0]), 0, 1)); };
const hinv = (y) => { if (y >= HT[0][1]) return 0; for (let i = 1; i < HT.length; i++) if (y >= HT[i][1]) return lerp(HT[i - 1][0], HT[i][0], (HT[i - 1][1] - y) / (HT[i - 1][1] - HT[i][1])); return HT.at(-1)[0]; };
const wob = (a) => 5 * Math.sin(a * 3 + 1) + 2.6 * Math.sin(a * 7 + 2) + 1.3 * Math.sin(a * 17) + 0.6 * Math.sin(a * 37 + 4);
const region = (r) => (r < SEASON.forest ? 'forest' : r < SEASON.mirror ? 'mirror' : r < SEASON.seed ? 'seed' : r < SEASON.gold ? 'gold' : r < SEASON.stubble ? 'stubble' : 'forest');
const col = (c) => lin(c);

// 道のすぐ下の高さ。地面はここより上に出ない。
let ceil = null;
const buildCeil = (world) => {
  const map = new Map(), put = (x, y, z, rad) => {
    for (let i = Math.floor(x - rad); i <= x + rad; i++) for (let j = Math.floor(z - rad); j <= z + rad; j++) {
      if (Math.hypot(i - x, j - z) > rad) continue;
      const k = i + ',' + j, v = y - 0.45; if (!map.has(k) || map.get(k) > v) map.set(k, v);
    }
  };
  const L = world.level;
  for (const c of L.cells.values()) put(c.x + 0.5, Math.min(...c.h), c.z + 0.5, 2.4);
  for (const s of L.sheets) { const o = s.at; if (!o) continue; for (let i = 0; i <= 60; i++) for (let j = 0; j <= 4; j++) { const p = o.call(s, i / 60, j / 4); put(p[0], p[1], p[2], 2.2); } }
  ceil = map;
};
const clampCeil = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, g = (a, b) => ceil?.get(a + ',' + b) ?? 99;
  const m = Math.min(g(i, j), g(i + 1, j), g(i, j + 1), g(i + 1, j + 1)); return Math.min(y, m);
};
// 鳥よけと綱で越える谷
const gully = (x, z) => 4.5 * Math.exp(-(((x - 55) / 3.2) ** 2) - (((z - 34) / 9) ** 2)) + 4.5 * smooth(40, 44, z) * smooth(55, 50, z) * Math.exp(-(((x - 76) / 8) ** 2));
const groundAt = (x, z) => {
  const dx = x - C[0], dz = z - C[1], r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), y = Math.floor(hs(r + wob(a)) / Q) * Q;
  return clampCeil(x, y - gully(x, z), z);
};

/* 絵 */
const speckle = (base, dots, n, size) => canvasTex(512, (g, s) => {
  const r = rng(n + size); g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.25 + r() * 0.55; g.beginPath(); g.ellipse(r() * s, r() * s, size * (0.4 + r()), size * (0.3 + r() * 0.6), r() * 3, 0, 7); g.fill(); }
});
const stones = () => canvasTex(512, (g, s) => {
  const r = rng(71); g.fillStyle = '#4e463c'; g.fillRect(0, 0, s, s);
  for (let y = 0, row = 0; y < s; y += 64, row++) for (let x = -(row % 2) * 40; x < s;) {
    const w = 50 + r() * 60, h = 58, t = 130 + r() * 70; g.fillStyle = `rgb(${t},${t - 8},${t - 22})`; g.beginPath(); g.roundRect(x + 3, y + 3 + r() * 5, w - 6, h - r() * 8, 18); g.fill();
    if (r() < 0.35) { g.fillStyle = 'rgba(96,130,58,.6)'; g.beginPath(); g.ellipse(x + r() * w, y + 8, 18, 8, 0, 0, 7); g.fill(); }
    x += w;
  }
});
const straw = (base, lines) => canvasTex(512, (g, s) => {
  const r = rng(5 + lines.length); g.fillStyle = base; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 1400; i++) { g.strokeStyle = lines[i % lines.length]; g.lineWidth = 2 + r() * 3; const x = r() * s, y = r() * s, a = r() * 0.8 - 0.4 + (i % 7 ? 0 : 1.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke(); }
});
const bamboo = () => canvasTex(256, (g, s) => {
  g.fillStyle = '#b9a552'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 32) { g.fillStyle = y % 64 ? '#a8933f' : '#cdb966'; g.fillRect(0, y, s, 30); g.fillStyle = '#6e5c24'; g.fillRect(0, y + 29, s, 3); g.fillStyle = '#7d6a2c'; for (let x = (y * 3) % 90; x < s; x += 120) g.fillRect(x, y, 5, 30); g.fillStyle = 'rgba(255,240,180,.35)'; g.fillRect(0, y + 7, s, 5); }
});
const planks = () => canvasTex(512, (g, s) => {
  const r = rng(9); for (let x = 0; x < s; x += 56) { const t = 100 + r() * 45; g.fillStyle = `rgb(${t + 30},${t},${t - 35})`; g.fillRect(x, 0, 54, s); g.fillStyle = 'rgba(60,35,15,.45)'; g.fillRect(x + 54, 0, 2, s); for (let i = 0; i < 8; i++) g.fillRect(x + r() * 50, r() * s, 2, 30 + r() * 60); }
});

const S = {};
const MATS = {};
const std = (o) => new THREE.MeshStandardMaterial(o);
const wrap = (t, rx = 1, ry = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
function mats() {
  if (MATS.main) return MATS;
  const earth = wrap(speckle('#b08a62', ['#8a6844', '#cfae85', '#6f7a3a', '#96724c'], 2600, 6));
  const path = wrap(speckle('#a98660', ['#7d5f40', '#d2b48c', '#5f8a34', '#93714e'], 2200, 7));
  const m = (map, o = {}) => std({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.9, vertexColors: true, ...o });
  MATS.main = m(path);
  MATS.station = m(wrap(stones()), { color: '#d8cdb8' });
  MATS.fair = m(wrap(planks()));
  MATS.court = m(wrap(speckle('#c09a70', ['#9c7650', '#e0c196', '#f0d488', '#8a6a48'], 2400, 6)));
  MATS.aze = m(wrap(speckle('#8c8450', ['#a98660', '#5e8a30', '#b9a070', '#6f9c38'], 2600, 7), 1, 1));
  MATS.lawn = m(wrap(speckle('#a08a58', ['#c9ad6e', '#77603c', '#e0c888', '#5c4a30'], 2000, 7)));
  MATS.straw = m(wrap(straw('#c9a350', ['#f0d27c', '#a97f34', '#e8c060', '#8a6a2c'])));
  MATS.gold = m(wrap(straw('#eadcaa', ['#fff4cc', '#cbb676', '#f6e6ae', '#b8a468']), 1.4, 1.4));
  MATS.stubble = m(wrap(speckle('#8c6e4a', ['#c4a468', '#5e4830', '#dcc080', '#3e3024'], 2000, 8)));
  MATS.bamboo = m(wrap(bamboo(), 2, 2), { roughness: 0.55, side: THREE.DoubleSide });
  MATS.chute = MATS.bamboo; MATS.plank = MATS.fair; MATS.table = MATS.fair; MATS.gate = MATS.fair; MATS.yard = m(wrap(straw('#cda45c', ['#f0d490', '#a57a38', '#ddb468'])), { side: THREE.DoubleSide });
  return MATS;
}

/* 水鏡。空と雲を映す */
function waterMat(uni) {
  return new THREE.ShaderMaterial({
    fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uFire: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3()) } }]), vertexShader: `
      attribute float edge; attribute float mud; varying float vE; varying float vM; varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vE = edge; vM = mud; vW = (modelMatrix * vec4(position,1.)).xyz; vec4 mvPosition = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`, fragmentShader: `
      uniform float uT, uNight; uniform vec3 uFire[5]; uniform vec3 uLow, uHigh, uCloud, uDeep; varying float vE; varying float vM; varying vec3 vW;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
      void main(){
        // 空の像は画面の斜め方向に伸びる
        vec2 q = vec2(vW.x - vW.z, vW.x + vW.z) * .7071;
        float ripple = n(q * 2.3 + uT * .5) - .5;
        float c = n(q * vec2(.11,.23) + vec2(uT * .03, 7.) + ripple * .08) * .65 + n(q * vec2(.3,.6) + uT * .05) * .35;
        float band = .5 + .5 * sin(q.y * .16 + n(q * .05) * 4.);
        vec3 sky = mix(uHigh, uLow, smoothstep(.15, .85, band));
        sky = mix(sky, uCloud, smoothstep(.5, .75, c) * .9);
        // 山側は石垣の影が映る
        vec3 col = mix(uDeep, sky, smoothstep(.02, .42, vE + ripple * .06));
        col = mix(col, vec3(.09,.08,.035), vM * .55);
        col += uCloud * smoothstep(.86, 1., vE) * .18;
        // 一枚だけ年の終わりの星空
        float past = 1. - smoothstep(2.6, 3.4, length(vW.xz - vec2(24.5, 16.5)));
        float nightK = max(uNight, past);
        col = mix(col, vec3(.012,.02,.07), past * .92);
        vec2 sp = q * 3.4; float st = step(.955, h(floor(sp))) * smoothstep(.42, .06, length(fract(sp) - .5));
        col += vec3(2.2,2.1,1.7) * st * nightK * (.6 + .4 * sin(uT * 2. + h(floor(sp)) * 30.));
        // 焚き火は手前へ細長く映る
        for(int i = 0; i < 5; i++){
          vec2 d = vW.xz - uFire[i].xz;
          float across = (d.x - d.y) * .7071 + ripple * .5, along = (d.x + d.y) * .7071;
          float f = exp(-across * across * .9) * smoothstep(-1.5, 1.5, along) * exp(-max(along, 0.) * .11) * step(abs(vW.y - uFire[i].y), 4.);
          col += vec3(3.,1.15,.25) * f * uNight * (.55 + .9 * smoothstep(-.2, .35, n(vec2(across * 2., along * 3.5 - uT * 1.5)) - .5));
        }
        gl_FragColor = vec4(col, 1.);
        #include <fog_fragment>
      }`,
  });
}

/* 山 */
function terrain(group) {
  const water = { p: [], e: [], m: [], i: [] }, land = { p: [], c: [], u: [], i: [] }, wall = { p: [], c: [], u: [], i: [] };
  const r0 = rng(31);
  const tint = { forest: '#4f7a3c', gold: '#e2b62c', stubble: '#9a7a4a', mirror: '#4a5a48', seed: '#56683a' };
  const vert = (B, x, y, z, c, u, v) => { B.p.push(x, y, z); if (c) B.c.push(c.r, c.g, c.b); B.u?.push(u, v); return B.p.length / 3 - 1; };
  const quad = (B, a, b, c, d) => B.i.push(a, c, b, b, c, d);
  const kMax = Math.floor(hs(0) / Q), kMin = Math.floor(HT.at(-1)[1] / Q);
  S.bands = [];
  for (let k = kMin; k <= kMax; k++) {
    const y = k * Q, ri = hinv(y + Q), ro = hinv(y);
    if (ro - ri < 0.05 || ro < 18) continue;
    const rm = (ri + ro) / 2, reg = region(rm), wet = reg === 'mirror' || reg === 'seed' || (reg === 'stubble' && k % 3 === 0);
    S.bands.push({ y, ri, ro, rm, reg, wet });
    const base = col(tint[reg]).offsetHSL(0, 0, (r0() - 0.5) * 0.09);
    // 広い棚は中あぜで何枚にも分ける
    const parts = Math.max(1, Math.round((ro - ri) / 4.6));
    for (let part = 0; part < parts; part++) {
      const f0 = part / parts, f1 = (part + 1) / parts;
      const inner = (a) => Math.max(1, ri - wob(a) + (ro - ri) * f0 + (part ? Math.sin(a * 23 + k) * 0.8 : 0)), outer = (a) => Math.max(1.2, ri - wob(a) + (ro - ri) * f1 + (part < parts - 1 ? Math.sin(a * 23 + k) * 0.8 : 0));
      const n = clamp(Math.round(rm * (TH1 - TH0) / 2.2), 20, 150), lip = 0.34;
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const a = TH0 + (TH1 - TH0) * i / n, c = Math.cos(a), s = Math.sin(a), a0 = inner(a), a1 = Math.max(a0 + 0.5, outer(a));
        const at = (r, up) => { const x = C[0] + c * r, z = C[1] + s * r; return [x, clampCeil(x, y + up - gully(x, z), z), z]; };
        const now = { water: [], lip: [], land: [], wall: [] };
        const top = at(a0, 0), hi = at(a0, part ? 0.02 : Q + 0.1);
        const wc = col(reg === 'gold' ? '#6c70a8' : part ? '#8a7a5c' : '#b7a68a').multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(a * 29 + k * 2.3)));
        if (!part) now.wall.push(vert(wall, hi[0], hi[1], hi[2], wc, a * rm / 4, hi[1] / 2.2), vert(wall, top[0], top[1] - 0.15, top[2], wc.clone().multiplyScalar(0.6), a * rm / 4, (top[1] - 0.15) / 2.2));
        const mids = 3;
        for (let j = 0; j <= mids; j++) {
          const q = at(lerp(a0, a1 - lip, j / mids), 0);
          if (wet) { now.water.push(vert(water, q[0], q[1], q[2])); water.e.push(j / mids); water.m.push(reg === 'seed' ? 1 : 0); }
          else { const t = base.clone().offsetHSL(0, 0, Math.sin(a * 41 + j * 2 + k) * 0.035 - (j === 0 ? 0.07 : 0)); now.land.push(vert(land, q[0], q[1], q[2], t, q[0] / 5, q[2] / 5)); }
        }
        const lc = col(reg === 'gold' ? '#3f9a34' : reg === 'stubble' ? '#6c5636' : reg === 'mirror' ? '#6e8a36' : '#5d8c2e').offsetHSL(0, 0, Math.sin(a * 53 + k) * 0.05);
        for (const [r, up, dim] of [[a1 - lip, 0, 0.65], [a1 - lip * 0.55, 0.17, 1.15], [a1, 0.1, 0.9]]) { const q = at(r, up); now.lip.push(vert(land, q[0], q[1], q[2], lc.clone().multiplyScalar(dim), q[0] / 3, q[2] / 3)); }
        if (part < parts - 1) { const q = at(a1, -0.1); now.lip.push(vert(land, q[0], q[1], q[2], lc.clone().multiplyScalar(0.5), q[0] / 3, q[2] / 3)); }
        if (prev) {
          for (let j = 0; j + 1 < now.water.length; j++) quad(water, prev.water[j], prev.water[j + 1], now.water[j], now.water[j + 1]);
          for (let j = 0; j + 1 < now.land.length; j++) quad(land, prev.land[j], prev.land[j + 1], now.land[j], now.land[j + 1]);
          for (let j = 0; j + 1 < now.lip.length; j++) quad(land, prev.lip[j], prev.lip[j + 1], now.lip[j], now.lip[j + 1]);
          if (!part) quad(wall, prev.wall[0], prev.wall[1], now.wall[0], now.wall[1]);
        }
        prev = now;
      }
    }
  }
  const mesh = (B, mat) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    if (B.c) g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    if (B.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
    if (B.e) { g.setAttribute('edge', new THREE.Float32BufferAttribute(B.e, 1)); g.setAttribute('mud', new THREE.Float32BufferAttribute(B.m, 1)); }
    g.setIndex(B.i); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; group.add(o); return o;
  };
  S.water = waterMat();
  Object.assign(S.water.uniforms, { uT: { value: 0 }, uNight: { value: 0 }, uLow: { value: col('#ffb99a') }, uHigh: { value: col('#6a86c8') }, uCloud: { value: col('#ffe6d8') }, uDeep: { value: col('#1c3438') } });
  S.water.side = THREE.DoubleSide;
  mesh(water, S.water);
  mesh(land, S.landMat = std({ vertexColors: true, map: wrap(speckle('#d8d4c4', ['#a8a494', '#ffffff', '#8c8878'], 2600, 6)), roughness: 0.95, side: THREE.DoubleSide }));
  const wt = wrap(stones()); mesh(wall, std({ vertexColors: true, map: wt, bumpMap: wt, bumpScale: 3, roughness: 0.9, side: THREE.DoubleSide }));
}

// 山の裏側の棚。引いたときに指紋の輪が閉じる
function farRing(landMat) {
  const L = { p: [], c: [], u: [], i: [] }, Wt = { p: [], e: [], m: [], i: [] };
  const tint = { forest: '#4f7a3c', gold: '#d9a93c', stubble: '#9a7a4a', mirror: '#4a5a48', seed: '#56683a' };
  S.bands.forEach((b) => {
    const n = 96, k = col(tint[b.reg]), line = col('#56702c');
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const a = TH1 + (TH0 + Math.PI * 2 - TH1) * i / n;
      const at = (r, up) => { const q = r - wob(a); return [C[0] + Math.cos(a) * q, b.y + up, C[1] + Math.sin(a) * q]; };
      const now = { w: [], l: [] };
      const surf = [at(b.ri, 0), at(b.ro - 0.8, 0)];
      if (b.wet) surf.forEach((q, j) => { now.w.push(Wt.p.length / 3); Wt.p.push(...q); Wt.e.push(j); Wt.m.push(b.reg === 'seed' ? 1 : 0); });
      else surf.forEach((q) => { now.l.push(L.p.length / 3); L.p.push(...q); L.c.push(k.r, k.g, k.b); L.u.push(q[0] / 5, q[2] / 5); });
      const lip = [at(b.ro - 0.8, 0.1), at(b.ro, 0.1)], li = lip.map((q) => { L.p.push(...q); L.c.push(line.r, line.g, line.b); L.u.push(q[0] / 3, q[2] / 3); return L.p.length / 3 - 1; });
      now.lip = li;
      if (prev) for (const [B, key] of [[Wt, 'w'], [L, 'l'], [L, 'lip']]) if (now[key].length) { const [u, v] = prev[key], [x, y] = now[key]; B.i.push(u, x, v, v, x, y); }
      prev = now;
    }
  });
  const o = new THREE.Group();
  for (const [B, m] of [[L, landMat], [Wt, S.water]]) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    if (B.c) { g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); }
    else { g.setAttribute('edge', new THREE.Float32BufferAttribute(B.e, 1)); g.setAttribute('mud', new THREE.Float32BufferAttribute(B.m, 1)); }
    g.setIndex(B.i); g.computeVertexNormals(); o.add(new THREE.Mesh(g, m));
  }
  // 頂の森。上から一本ずつ見えるように間をあける
  const top = new THREE.ConeGeometry(36, 14, 48, 4);
  const cap = new THREE.Mesh(top, std({ color: lin('#16301f'), roughness: 1, flatShading: true })); cap.position.set(C[0], 33, C[1]); o.add(cap);
  const q = rng(12), trees = [];
  for (let i = 0; i < 4000 && trees.length < 130; i++) {
    const a = q() * 6.283, rr = Math.sqrt(q()) * 47, x = C[0] + Math.cos(a) * rr, z = C[1] + Math.sin(a) * rr;
    if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 30)) continue;
    trees.push({ x, z, y: rr < 36 ? 40 - rr * 0.39 : hs(rr) + 1, a: q() * 6, s: 0.8 + q() * 0.45, k: 0.7 + q() * 0.55 });
  }
  scatter(o, mergeGeometries([piece(CYL(0.3, 0.4, 2, 5), '#3a2a1c', 0, 1, 0), piece(CONE(2.6, 4.6, 7), '#5c9a40', 0, 3.8, 0), piece(CONE(1.5, 2.8, 7), '#96c85c', 0, 5.8, 0)]), trees);
  o.visible = false; return o;
}

/* 締めの絵。段の色分け、歩いた道の金の線、まわりの谷と雲 */
const TIERS = [[50, '#ff9484'], [92, '#58b4f4'], [126, '#f8c428'], [162, '#1c2668'], [214, null]];
function finale(lv) {
  const o = new THREE.Group(), fade = [];
  const flat = (p) => { const m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...p }); fade.push([m, p.opacity ?? 1]); return m; };
  const pos = [], cs = [], stars = [], q = rng(41);
  const ring = (ri, ro, y, c, n = 84) => {
    for (let i = 0; i < n; i++) {
      const v = [i, i + 1].flatMap((j) => { const a = j / n * Math.PI * 2; return [ri, ro].map((r) => { const rr = r - wob(a); return [C[0] + Math.cos(a) * rr, y, C[1] + Math.sin(a) * rr]; }); });
      for (const k of [0, 1, 2, 2, 1, 3]) { pos.push(...v[k]); cs.push(c.r, c.g, c.b); }
    }
  };
  S.bands.forEach((b, i) => {
    const t = TIERS.findLast(([r]) => b.rm >= r); if (!t || !t[1]) return;
    ring(b.ri, b.ro - Math.min(1.1, (b.ro - b.ri) * 0.3), b.y + 0.6, col(t[1]).offsetHSL(0, 0, i % 2 ? 0.05 : -0.04));
    ring(b.ro - Math.min(1.1, (b.ro - b.ri) * 0.3), b.ro, b.y + 0.6, col('#1e3a2c'));
    if (t[0] === 162) for (let k = 0; k < 34; k++) { const a = q() * 6.283, rr = lerp(b.ri, b.ro, q()) - wob(a); stars.push(C[0] + Math.cos(a) * rr, b.y + 1, C[1] + Math.sin(a) * rr); }
  });
  ring(214, 520, hs(214) + 3, col('#2c3864'), 72);
  for (const [ri, w, c] of [[268, 12, '#3a4a7c'], [312, 20, '#1c2850'], [364, 16, '#44528a']]) ring(ri, ri + w, hs(214) + 4, col(c), 72);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  const tiers = new THREE.Mesh(g, flat({ vertexColors: true })); tiers.renderOrder = 3; o.add(tiers);
  const points = (list, p) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const m = new THREE.Points(geo, p); m.renderOrder = 4; m.frustumCulled = false; o.add(m); };
  const sm = new THREE.PointsMaterial({ color: '#fff4c8', size: 3.2, fog: false, toneMapped: false, transparent: true, depthWrite: false }); fade.push([sm, 1]); points(stars, sm);
  const puff = canvasTex(128, (g2, n) => { const k = g2.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); k.addColorStop(0, 'rgba(255,255,255,.9)'); k.addColorStop(0.55, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = k; g2.fillRect(0, 0, n, n); });
  const clouds = [];
  for (let i = 0; i < 420; i++) { const a = q() * 6.283, gap = Math.sin(a * 7) * 9, rr = 218 + gap + q() ** 2 * 48; clouds.push(C[0] + Math.cos(a) * rr, hs(214) + 6, C[1] + Math.sin(a) * rr); }
  const cm = new THREE.PointsMaterial({ map: puff, color: '#f4dce4', size: 58, fog: false, transparent: true, depthWrite: false }); fade.push([cm, 0.32]); points(clouds, cm);
  // 頂から里の広場まで
  const way = [[-30, 44, -30], [-19, 41, -24], [-13, 36, -10], [0, 31, 0]];
  for (const s of lv.sheets) if (s.skin !== 'yard') for (let i = 0; i <= 6; i++) way.push(s.at(i / 6, 0.5));
  way.push([105.5, 6.7, 81.5]);
  const curve = new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(p[0], p[1] + 1.5, p[2])), false, 'centripetal');
  for (const [rad, c, a, order] of [[2.6, '#ffb420', 0.45, 5], [0.95, '#fff2a0', 1, 6]]) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 420, rad, 5), flat({ color: c, opacity: a, depthTest: false })); m.renderOrder = order; o.add(m);
  }
  o.traverse((m) => { m.userData.fx = true; });
  o.userData.fade = fade; o.visible = false; return o;
}

/* 小物 */
const piece = (g, c, x = 0, y = 0, z = 0, o = {}) => {
  const q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv');
  if (o.s) q.scale(...o.s);
  if (o.r) { q.rotateX(o.r[0]); q.rotateY(o.r[1]); q.rotateZ(o.r[2]); }
  q.translate(x, y, z);
  const k = col(c), n = q.attributes.position.count; q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [k.r, k.g, k.b]).flat(), 3)); return q;
};
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d), BALL = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), CYL = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), CONE = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const paint = () => (S.paint ||= std({ vertexColors: true, roughness: 0.82, flatShading: true }));
const solid = (parts, cast = true) => { const o = new THREE.Mesh(mergeGeometries(parts), paint()); o.castShadow = cast; o.receiveShadow = true; return o; };
const glow = (c, k) => std({ color: '#000', emissive: lin(c), emissiveIntensity: k });
const scatter = (group, geo, list, mat = paint(), cast = false) => {
  const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.a || 0, 0); o.scale.setScalar(p.s || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setScalar(p.k || 1)); });
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; group.add(im); return im;
};

const house = () => [
  ...[-1, 1].flatMap((i) => [-1, 1].map((j) => piece(CYL(0.11, 0.13, 1, 6), '#6a4a30', i * 0.8, 0.5, j * 0.7))),
  piece(BOX(2, 0.14, 1.8), '#8a6440', 0, 1.02, 0), piece(BOX(1.6, 0.7, 1.4), '#a87c4e', 0, 1.45, 0),
  piece(CONE(1.75, 1.75, 4), '#a89060', 0, 2.55, 0, { r: [0, Math.PI / 4, 0] }), piece(CONE(1.9, 0.55, 4), '#7e6844', 0, 1.96, 0, { r: [0, Math.PI / 4, 0] }),
  piece(BOX(0.5, 0.06, 0.4), '#8a6440', 0, 0.8, 1.15), piece(BOX(0.5, 0.06, 0.4), '#8a6440', 0, 0.45, 1.4),
];
// 働く人。編み笠と無地の服
const person = (shirt, bend) => [
  piece(BOX(0.11, 0.4, 0.13), '#3c3630', -0.1, 0.2, 0), piece(BOX(0.11, 0.4, 0.13), '#3c3630', 0.1, 0.2, 0),
  piece(BOX(0.36, 0.46, 0.22), shirt, 0, 0.6, bend * 0.1, { r: [0, 0, 0] }), piece(BALL(0.13, 1), '#b9805a', 0, 0.95, bend * 0.24), piece(CONE(0.3, 0.15, 10), '#e4c877', 0, 1.08, bend * 0.24),
  piece(BOX(0.08, 0.4, 0.08), '#b9805a', -0.23, 0.55, 0.14 + bend * 0.12, { r: [-0.5 * bend, 0, 0] }), piece(BOX(0.08, 0.4, 0.08), '#b9805a', 0.23, 0.55, 0.14 + bend * 0.12, { r: [-0.5 * bend, 0, 0] }),
];
const carabao = () => [
  piece(BALL(0.6, 1), '#555058', 0, 0.75, 0, { s: [1, 0.85, 1.5] }),
  ...[-1, 1].flatMap((i) => [-1, 1].map((j) => piece(CYL(0.13, 0.11, 0.55, 6), '#48434c', i * 0.33, 0.27, j * 0.55))),
  piece(BALL(0.32, 1), '#59545c', 0, 0.95, 1.05, { s: [1, 0.9, 1.15] }), piece(BALL(0.18, 0), '#7a6a68', 0, 0.82, 1.35),
  ...[-1, 1].flatMap((i) => [piece(CONE(0.09, 0.55, 6), '#e0d4b8', i * 0.45, 1.2, 0.9, { r: [-0.5, 0, -i * 1.25] }), piece(BALL(0.035, 0), '#111111', i * 0.17, 1.05, 1.34)]),
];

export default {
  ground: -12,
  dust: [0.12, 0.028, '#fff4d8'],
  floor: { main: ['#ffffff', '#efe6d6'], station: ['#ffffff', '#e8e0d0'], fair: ['#ffffff', '#efe4d0'], court: ['#ffffff', '#f0e4cc'], straw: ['#ffffff', '#f0e4c4'] },
  trim: null,
  rail: { color: '#c2a64e', roughness: 0.45, clearcoat: 0.4 },
  // 床の下は棚の地面まで石を積む
  skirt: (w) => { const p = w.a, top = Math.min(w.a[1], w.b[1]); return clamp(top - groundAt(p[0], p[2]) + 0.3, 0.4, 7); },
  thick: 0.22,
  mat: (name, kit) => { if (!ceil) buildCeil(kit.world); return mats()[name] || mats().main; },
  side: () => { if (!MATS.side) { const t = wrap(stones()); MATS.side = std({ map: t, bumpMap: t, bumpScale: 3, color: '#c8b89c', roughness: 0.92, side: THREE.DoubleSide }); } return MATS.side; },
  paint: (s, u, v, p) => {
    const edge = Math.abs(v - 0.5) * 2, n = 0.9 + 0.1 * Math.sin(p[0] * 2.1) * Math.sin(p[2] * 2.7);
    if (s.skin === 'yard') { const q = Math.hypot(p[0] - 63.2, p[2] - 34); return '#' + col('#ffffff').multiplyScalar(Math.floor(q * 1.5) % 2 ? n : n * 0.82).getHexString(); }
    if (s.skin === 'aze' || s.skin === 'stubble') return edge > 0.66 ? '#98c868' : '#ffffff';
    if (s.skin === 'gold') return edge > 0.66 ? '#58b040' : '#ffffff';
    return '#' + col('#ffffff').multiplyScalar(edge > 0.7 ? 0.8 : n).getHexString();
  },
  float: () => null,
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#46588c'); q.addColorStop(0.5, '#c89aac'); q.addColorStop(1, '#f4cfa8'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let n = 0; n < 5; n++) {
      const y = H * (0.3 + n * 0.14); g.fillStyle = `rgba(${70 - n * 8},${96 - n * 6},${110 - n * 10},${0.45 + n * 0.1})`; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 64) g.lineTo(x, y + Math.sin(x * 0.006 + n * 2) * 50 + r() * 30); g.lineTo(W, H); g.fill();
    }
  },
  build(kit) {
    const { group, anim, world, lv } = kit, r = rng(2024);
    if (!ceil) buildCeil(world);
    S.h = null; S.cloudY = 0; S.cloud = 0; S.end = 0; S.fov = 0; S.wrote = 0; S.base = 0; S.night = 0; S.rain = 0;
    terrain(group);
    S.ring = farRing(S.landMat); group.add(S.ring);
    const M = mats();

    // 曲がった道の両側を、棚の地面まで石積みで支える
    const bank = { p: [], u: [], i: [] };
    for (const s of lv.sheets) {
      if (s.skin === 'bamboo' || s.skin === 'yard') continue;
      for (const v of [0, 1]) {
        let prev = null;
        for (let i = 0; i <= 50; i++) {
          const p = s.at(i / 50, v), g = Math.min(groundAt(p[0], p[2]), p[1] - 0.3), n = bank.p.length / 3, mid = s.at(i / 50, 0.5), ox = (p[0] - mid[0]) * 0.18, oz = (p[2] - mid[2]) * 0.18;
          bank.p.push(p[0], p[1] - 0.04, p[2], p[0] + ox, g - 0.15, p[2] + oz); bank.u.push(i / 6, p[1] / 2.2, i / 6, g / 2.2);
          if (prev !== null) bank.i.push(prev, n, prev + 1, n, n + 1, prev + 1);
          prev = n;
        }
      }
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bank.p, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bank.u, 2)); bg.setIndex(bank.i); bg.computeVertexNormals();
    const bm = new THREE.Mesh(bg, this.side()); bm.receiveShadow = bm.castShadow = true; group.add(bm);

    // 竹の樋の支えと縁、皿の脚
    const posts = [];
    const fl = lv.sheets.find((s) => s.skin === 'bamboo');
    for (let i = 1; i < 12; i++) for (const v of [0.03, 0.97]) { const p = fl.at(i / 12, v), g = groundAt(p[0], p[2]); posts.push(piece(CYL(0.1, 0.12, p[1] - g + 0.6, 6), '#9a8438', p[0], (p[1] + g) / 2 + 0.1, p[2])); }
    for (const v of [0, 1]) { const pts = Array.from({ length: 30 }, (_, i) => new THREE.Vector3(...fl.at(i / 29, v))); pts.forEach((p) => { p.y += 0.06; }); posts.push(piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.13, 6), '#c8ae4c')); }
    const Y = lv.sheets.find((s) => s.skin === 'yard');
    { const pts = Array.from({ length: 49 }, (_, i) => new THREE.Vector3(...Y.at(i / 48 % 1, 1))); posts.push(piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.11, 6), '#8a6a3c'));
      for (let i = 0; i < 9; i++) { const p = pts[i * 5], g = groundAt(p.x, p.z); posts.push(piece(CYL(0.14, 0.18, Math.max(0.5, p.y - g), 6), '#7a5a38', p.x, (p.y + g) / 2, p.z)); } }
    group.add(solid(posts));

    // 道の近くに稲と苗と切り株
    const path = [];
    for (const c of lv.cells.values()) path.push([c.x + 0.5, c.z + 0.5]);
    for (const s of lv.sheets) for (let i = 0; i <= 40; i++) path.push([s.at(i / 40, 0.5)[0], s.at(i / 40, 0.5)[2]]);
    const near = (x, z) => { let d = 1e9; for (const [a, b] of path) { const q = (a - x) ** 2 + (b - z) ** 2; if (q < d) d = q; } return Math.sqrt(d); };
    const plants = { seed: [], gold: [], stubble: [] };
    const gap = { seed: 0.62, gold: 0.6, stubble: 0.95 };
    for (const [name, list] of Object.entries(plants)) {
      // 等高線に沿う列に植える
      const step = gap[name];
      for (const b of S.bands) {
        if (b.reg !== name || (b.wet && name === 'stubble')) continue;
        for (let rr = b.ri + 0.6; rr < b.ro - 0.6; rr += step * 1.25) for (let a = TH0; a < TH1; a += step / rr) {
          const q = rr - wob(a), x = C[0] + Math.cos(a) * q, z = C[1] + Math.sin(a) * q;
          const d = near(x, z); if (d < 1.7 || d > 17) continue;
          if (gully(x, z) > 0.6 || (name === 'gold' && Math.sin(a * 31 + rr) > 0.86)) continue;
          list.push({ x, y: clampCeil(x, b.y - gully(x, z), z), z, a: r() * 6, s: 0.8 + r() * 0.4, k: 0.85 + r() * 0.3 });
        }
      }
    }
    const thin = (list, max) => (list.length > max ? list.filter((_, i) => Math.floor(i * max / list.length) !== Math.floor((i - 1) * max / list.length)) : list);
    const sown = scatter(group, mergeGeometries([-1, 0, 1].map((i) => piece(CONE(0.045, 0.34, 3), i ? '#8fd04a' : '#b4e860', i * 0.07, 0.15, i * 0.03, { r: [0, 0, -i * 0.4] }))), thin(plants.seed, 2400));
    const ripe = scatter(group, mergeGeometries([[0, 0], [0.19, 0.12]].flatMap(([x, z], i) => [piece(CONE(0.13, 0.5, 3), i ? '#dba42c' : '#f0c040', x, 0.24, z), piece(CONE(0.07, 0.22, 3), '#ffe07a', x + 0.09, 0.47, z, { r: [0, 0, -1.9] })])), thin(plants.gold, 1500));
    const cut = scatter(group, mergeGeometries([-1, 1].map((i) => piece(CONE(0.11, 0.2, 4), '#e0c47c', i * 0.11, 0.08, 0))), thin(plants.stubble, 2000));

    anim.push(() => { sown.visible = ripe.visible = cut.visible = (S.end || 0) < 0.55; });

    // 山の上と脇の森
    const trees = [], palms = [];
    for (let k = 0; k < 9000 && trees.length < 1100; k++) {
      const a = TH0 + r() * (TH1 - TH0), rr = 8 + r() * 215, x = C[0] + Math.cos(a) * rr, z = C[1] + Math.sin(a) * rr, q = rr + wob(a);
      const wood = q < 50 || rr > 203 || Math.sin(a * 9.3 + rr * 0.061) * Math.sin(a * 4.1 - rr * 0.11) > 0.62;
      if (!wood) continue;
      const d = near(x, z); if (d < 4.2) continue;
      const y = groundAt(x, z); (r() < 0.08 ? palms : trees).push({ x, y, z, a: r() * 6, s: 0.75 + r() * 0.8, k: 0.75 + r() * 0.5 });
    }
    const woods = scatter(group, mergeGeometries([piece(CYL(0.12, 0.18, 0.7, 5), '#5a4430', 0, 0.35, 0), piece(BALL(0.75, 0), '#3f6e38', 0, 1.15, 0, { s: [1, 0.9, 1] }), piece(BALL(0.5, 0), '#5a8c42', 0.3, 1.6, 0.2)]), trees);
    anim.push(() => { woods.visible = (S.end || 0) < 0.55; });
    scatter(group, mergeGeometries([piece(CYL(0.08, 0.13, 2.2, 5), '#8a7450', 0, 1.1, 0), ...[0, 1, 2, 3, 4, 5].map((i) => piece(CONE(0.22, 1.3, 4), '#6aa444', Math.cos(i * 1.05) * 0.55, 2.2, Math.sin(i * 1.05) * 0.55, { r: [Math.sin(i * 1.05) * 1.8, 0, -Math.cos(i * 1.05) * 1.8] }))]), palms);

    // 高床の草ぶきの家と灯
    const lamp = S.lamp = glow('#ffb45a', 0.4);
    const hs2 = [[96, 75], [113.5, 75], [96, 91.5], [7, -7], [11, -5], [8, -11], [38, 24], [42, 20], [20, 43], [16, 46], [68, 22], [72, 25], [66, 17], [62, 50], [66, 53], [84, 70], [80, 74], [116, 72], [118, 78], [113, 68], [95, 87], [91, 84], [55, 4], [104, 45]];
    const hg = mergeGeometries(house()), placed = [];
    for (const [x, z] of hs2) if (near(x, z) > 3.6) placed.push({ x, y: groundAt(x, z) - 0.05, z, a: -0.4 + r() * 0.9, s: 0.9 + r() * 0.2 });
    scatter(group, hg, placed, paint(), true);
    const wins = placed.map((p) => ({ x: p.x + Math.sin(p.a) * 0.72 * p.s, y: p.y + 1.45 * p.s, z: p.z + Math.cos(p.a) * 0.72 * p.s, a: p.a, s: p.s }));
    scatter(group, BOX(0.42, 0.36, 0.05), wins, lamp);

    // 水牛と人
    const bull = solid(carabao()), bx = 27.5, bz = 6; bull.position.set(bx, groundAt(bx, bz), bz); bull.rotation.y = 0.9; group.add(bull);
    anim.push((t, w) => { const k = smooth(8, 4, Math.hypot(w.ball.x - bx, w.ball.z - bz)); bull.rotation.x = -k * 0.08 + Math.sin(t * 0.8) * 0.012; });
    const folk = [[26, 17, '#5a7a9a', 1], [24, 28, '#8a5a4a', 1], [39, 27.5, '#4a6a58', 1], [43, 40, '#8a7a4a', 1], [46.5, 39, '#5a7a9a', 1], [63, 41, '#8a5a4a', 0], [86, 62, '#4a6a58', 1], [85, 51, '#5a6a9a', 1], [88, 50, '#8a7a4a', 0], [103, 86, '#8a5a4a', 0], [112, 82, '#5a7a9a', 0]];
    folk.forEach(([x, z, shirt, bend], i) => {
      if (near(x, z) < 1.6) return;
      const o = solid(person(shirt, bend)); o.position.set(x, groundAt(x, z), z); o.rotation.y = 0.8 + i * 1.9; o.scale.setScalar(1.1); group.add(o);
      if (bend) anim.push((t) => { o.rotation.x = Math.max(0, Math.sin(t * 1.6 + i)) * 0.22; });
    });

    // 干した稲束と稲むら
    const sheaf = mergeGeometries([piece(CONE(0.55, 1.1, 8), '#d8ac40', 0, 0.55, 0), piece(CONE(0.34, 0.4, 8), '#f0cc60', 0, 1.15, 0), piece(CYL(0.2, 0.2, 0.08, 8), '#8a6a28', 0, 0.92, 0)]);
    scatter(group, sheaf, [[80, 53], [82.5, 61], [87, 60], [95, 62], [89, 70], [99, 65], [108, 73], [97, 75], [110, 86], [99, 85], [70, 41], [68, 30]].filter(([x, z]) => near(x, z) > 2).map(([x, z]) => ({ x, y: groundAt(x, z), z, s: 0.9 + r() * 0.5 })), paint(), true);

    // 手前の大きな稲穂。風が帯を渡る
    const ear = mergeGeometries([0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
      const a = i * 2.4, x = Math.cos(a) * 0.22, z = Math.sin(a) * 0.22, h = 1.1 + (i % 3) * 0.22, l = 0.14 + (i % 4) * 0.05;
      return [piece(CYL(0.018, 0.03, h, 3), '#8fae34', x, h / 2, z), piece(CONE(0.085, 0.5, 4), i % 2 ? '#f6c62c' : '#ffdf5c', x + l + 0.1, h - 0.06, z, { r: [0, 0, 0] }),
        piece(CYL(0.02, 0.02, l + 0.14, 3), '#c8b838', x + (l + 0.14) / 2, h + 0.17, z, { r: [0, 0, 1.57] })];
    }));
    const clumps = [];
    for (let i = 0; i < 90 && clumps.length < 34; i++) {
      const u = (i % 30) / 29 * 22 - 11, v = 4.6 + Math.floor(i / 30) * 1.3 + r() * 0.6, x = 75.5 + (v + u) * 0.707, z = 54 + (v - u) * 0.707;
      if (near(x, z) < 2) continue;
      const o = new THREE.Mesh(ear, paint()); o.position.set(x, groundAt(x, z), z); o.scale.setScalar(1 + r() * 0.3); o.rotation.y = r() * 0.6 - 0.3; o.castShadow = true; group.add(o); clumps.push(o);
    }
    anim.push((t) => { clumps.forEach((o) => { o.visible = (S.end || 0) < 0.55; o.rotation.z = -0.08 - 0.16 * Math.max(0, Math.sin(t * 1.7 - (o.position.x - o.position.z) * 0.35)) - Math.sin(t * 3 + o.position.x) * 0.02; }); });

    // 奥の青い尾根2段。カメラの少し先に立てて、遠い段だけを隠す
    const rt = canvasTex(1024, (g, n) => {
      const layer = (base, amp, c, phase) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, n); for (let x = 0; x <= n; x += 16) g.lineTo(x, n * (base + amp * (Math.sin(x * 0.0085 + phase) * 0.6 + Math.sin(x * 0.023 + phase * 2) * 0.4))); g.lineTo(n, n); g.fill(); };
      const sky = g.createLinearGradient(0, 0, 0, n * 0.4); sky.addColorStop(0, '#f4d8a0'); sky.addColorStop(1, '#c8c4e0'); g.fillStyle = sky; g.fillRect(0, 0, n, n);
      layer(0.34, 0.13, '#7e9ad0', 1); layer(0.64, 0.14, '#38488c', 4);
      g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, n * 0.82, 0, n); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, n * 0.82, n, n * 0.18);
      // 右上の石垣の台は隠さない
      const side = g.createLinearGradient(n * 0.72, 0, n * 0.82, 0); side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(1, '#000'); g.fillStyle = side; g.fillRect(n * 0.72, 0, n * 0.28, n);
    });
    const rm = new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false, fog: false, opacity: 0 });
    const ridge = S.ridge = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.25).translate(0, 0.38, 0), rm); ridge.frustumCulled = false; ridge.userData.fx = true; ridge.visible = false; group.add(ridge);
    S.group = group;

    // 焚き火
    const dry = (x, z) => {
      const dx = x - C[0], dz = z - C[1], a = Math.atan2(dz, dx); let q = Math.hypot(dx, dz) + wob(a);
      for (let b; (b = S.bands.find((o) => q >= o.ri && q < o.ro)) && b.wet;) q = b.ri - 1;
      const rr = q - wob(a), px = C[0] + Math.cos(a) * rr, pz = C[1] + Math.sin(a) * rr; return { x: px, y: groundAt(px, pz), z: pz };
    };
    // 前の3つは広場の両脇の段の上
    const fires = [{ x: 98.8, y: 5.95, z: 87.7 }, { x: 95.6, y: 5.6, z: 90.8 }, { x: 112.9, y: 5.9, z: 74.5 }, dry(98, 79), dry(113.5, 87)];
    S.water.uniforms.uFire.value.forEach((v, i) => v.set(fires[i].x, fires[i].y, fires[i].z));
    scatter(group, mergeGeometries([0, 1, 2].map((i) => piece(CYL(0.08, 0.08, 1, 5), '#4a3424', 0, 0.1, 0, { r: [0, i * 1.05, 1.45] }))), fires);
    const fm = [glow('#ff7a1a', 3), glow('#ffd050', 3.4)], flames = fires.map((f) => {
      const g = new THREE.Group(); [[0.34, 0.9], [0.18, 0.6]].forEach(([a, h], i) => { const m = new THREE.Mesh(CONE(a, h, 6), fm[i]); m.position.set(i * 0.08, h / 2 + i * 0.05, i * 0.1); m.userData.fx = true; g.add(m); });
      g.position.set(f.x, f.y + 0.1, f.z); group.add(g); return g;
    });
    const emberGeo = new THREE.BufferGeometry(), em = new Float32Array(90 * 3); emberGeo.setAttribute('position', new THREE.BufferAttribute(em, 3));
    const embers = new THREE.Points(emberGeo, new THREE.PointsMaterial({ color: '#ffb040', size: 0.14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); embers.frustumCulled = false; embers.userData.fx = true; group.add(embers);
    anim.push((t) => {
      const on = S.night || 0;
      flames.forEach((f, i) => { f.visible = on > 0.1; f.scale.set(1.7 * on, 1.7 * on * (1 + 0.25 * Math.sin(t * 11 + i * 2) + 0.15 * Math.sin(t * 23 + i)), 1.7 * on); f.rotation.y = t * 2 + i; });
      embers.visible = on > 0.3;
      for (let i = 0; i < 90; i++) { const f = fires[i % fires.length], k = (t * 0.35 + i * 0.137) % 1; em.set([f.x + Math.sin(i * 7 + t) * 0.5 * k, f.y + 0.6 + k * 3.5, f.z + Math.cos(i * 5 + t) * 0.5 * k], i * 3); }
      emberGeo.attributes.position.needsUpdate = true;
    });

    // 樋と水門の水
    const fw = std({ color: lin('#9fd8e8'), transparent: true, opacity: 0.75, roughness: 0.08, emissive: lin('#3a6a80'), emissiveIntensity: 0.4, side: THREE.DoubleSide });
    const sluice = new THREE.PlaneGeometry(2.3, 6.8, 2, 10); const sf = new THREE.Mesh(sluice, fw); sf.position.set(31, 22.9, 28.3); sf.rotation.x = -0.99; sf.userData.fx = true; group.add(sf);
    const sp = sluice.attributes.position, sb = Float32Array.from(sp.array);
    anim.push((t) => { for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin(sb[i * 3 + 1] * 5 + t * 9 + sb[i * 3] * 4) * 0.07); sp.needsUpdate = true; });
    group.add(solid([-1, 1].flatMap((i) => [piece(CYL(0.14, 0.16, 3, 7), '#7a5a34', 31 + i * 1.35, 26.6, 24.9)]).concat([piece(BOX(3.2, 0.2, 0.2), '#8a6a40', 31, 28, 24.9)])));

    // かえる
    const frogG = mergeGeometries([piece(BALL(0.13, 1), '#5ab03a', 0, 0.09, 0, { s: [1, 0.75, 1.2] }), piece(BALL(0.045, 0), '#eaf6a0', -0.07, 0.2, 0.09), piece(BALL(0.045, 0), '#eaf6a0', 0.07, 0.2, 0.09)]);
    for (const [x, y, z, i] of [[24.2, 25.96, 8.6, 0], [32.2, 25.7, 14, 1], [28.2, 25.9, 11.9, 2]]) {
      const f = new THREE.Mesh(frogG, paint()); group.add(f); let j = -9;
      anim.push((t, w) => { if (t - j > 3 && Math.hypot(w.ball.x - x, w.ball.z - z) < 2.4) j = t; const a = t - j, k = a < 0.8 ? a / 0.8 : a < 3 ? 1 : 0; f.position.set(x + k * (i % 2 ? 1 : -0.4), y + (a < 0.8 ? Math.sin(a / 0.8 * Math.PI) * 0.9 : k ? -0.7 : 0), z - k * (i % 2 ? 0.2 : 1.1)); f.rotation.y = i * 2; });
    }
    // 鴨の親子
    const duck = mergeGeometries([piece(BALL(0.2, 1), '#f4ead0', 0, 0.1, 0, { s: [1, 0.75, 1.4] }), piece(BALL(0.11, 1), '#f4ead0', 0, 0.34, 0.2), piece(CONE(0.05, 0.14, 5), '#f0901c', 0, 0.32, 0.34, { r: [1.57, 0, 0] })]);
    const ducks = [0, 1, 2, 3, 4].map((i) => { const d = new THREE.Mesh(duck, paint()); d.scale.setScalar(i ? 0.65 : 1.15); group.add(d); return d; });
    anim.push((t) => { ducks.forEach((d, i) => { const a = t * 0.22 - i * 0.28, x = 20 + Math.cos(a) * 2.6, z = 18 + Math.sin(a) * 1.9; d.position.set(x, groundAt(x, z) + Math.sin(t * 3 + i) * 0.02, z); d.rotation.y = -a; }); });

    // 玉の連れの一滴
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14), phys({ color: '#aee6ff', roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.82, emissive: lin('#3a90c8'), emissiveIntensity: 0.55 })); drop.userData.fx = true; group.add(drop);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 16), drop.material); tip.position.y = 0.22; drop.add(tip);
    const hist = [];
    anim.push((t, w) => {
      const b = w.ball, last = hist.at(-1);
      if (last && Math.hypot(b.x - last.x, b.y - last.y, b.z - last.z) > 5) hist.length = 0;
      if (!last || Math.hypot(b.x - last.x, b.z - last.z) > 0.12) hist.push({ x: b.x, y: b.y, z: b.z });
      while (hist.length > 9) hist.shift();
      const p = hist[0] || b, side = Math.hypot(b.x - p.x, b.z - p.z) < 0.6 ? 0.6 : 0;
      drop.position.lerp(new THREE.Vector3(p.x - side, p.y - 0.08 + Math.abs(Math.sin(t * 5)) * 0.16, p.z + side * 0.4), 0.2);
      drop.scale.set(1, 1 + Math.sin(t * 10) * 0.1, 1);
      if (drop.position.distanceTo(new THREE.Vector3(b.x, b.y, b.z)) > 8) drop.position.set(b.x - 0.5, b.y, b.z);
    });

    // 雲の海。低い段を隠し、高い段が階段のように残る
    const puff = canvasTex(128, (g, n) => {
      const q = rng(3);
      for (let i = 0; i < 22; i++) { const x = n / 2 + (q() - 0.5) * n * 0.5, y = n / 2 + (q() - 0.5) * n * 0.22, rad = n * (0.1 + q() * 0.14); const k = g.createRadialGradient(x, y, 0, x, y, rad); k.addColorStop(0, 'rgba(255,255,255,.75)'); k.addColorStop(0.6, 'rgba(255,255,255,.35)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    });
    const way = [];
    for (const c of lv.cells.values()) way.push([c.x + 0.5, c.h[0], c.z + 0.5]);
    for (const s of lv.sheets) for (let i = 0; i <= 40; i++) way.push(s.at(i / 40, 0.5));
    const banks = [{ x: [34, 92], z: [6, 66], level: 17.8 }].map((bk) => {
      const pos = [];
      for (let k = 0; k < 9000 && pos.length < 2700; k++) {
        const x = lerp(...bk.x, r()), z = lerp(...bk.z, r()); if (groundAt(x, z) > bk.level - 0.3) continue;
        // 玉の通る所は空ける
        if (way.some(([a, y, c]) => y < bk.level + 2.5 && Math.hypot(a - x, c - z) < 4)) continue;
        pos.push(x, bk.level - 0.5 + r() * 0.5, z);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const m = new THREE.PointsMaterial({ map: puff, size: 13, transparent: true, depthWrite: false, opacity: 0 });
      const o = new THREE.Points(geo, m); o.frustumCulled = false; o.userData.fx = true; o.renderOrder = 2; group.add(o);
      return { o, k: 0 };
    });
    anim.push((t, w) => {
      const b = w.ball, a = smooth(45.5, 49, b.x) * smooth(73, 66, b.x) * smooth(46, 40, b.z);
      [a].forEach((want, i) => {
        const q = banks[i]; q.k = q.k + (want - q.k) * 0.04;
        q.o.visible = q.k > 0.02; q.o.material.opacity = 0.45 * q.k; q.o.material.color.copy(S.cloudCol || col('#ffffff'));
        q.o.position.set(Math.sin(t * 0.15 + i) * 1.2, -4.5 * (1 - q.k) ** 2 + Math.sin(t * 0.5 + i) * 0.15, Math.cos(t * 0.12 + i) * 0.8);
      });
      S.cloud = banks[0].k;
    });

    // 雨
    const rg = new THREE.BufferGeometry(), rp = new Float32Array(500 * 6); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#cfe0f0', transparent: true, opacity: 0.45 })); rain.frustumCulled = false; rain.userData.fx = true; group.add(rain);
    const seeds = Array.from({ length: 500 }, () => [r() * 30 - 15, r(), r() * 30 - 15]);
    anim.push((t, w) => {
      rain.visible = (S.rain || 0) > 0.03; if (!rain.visible) return;
      rain.material.opacity = 0.5 * S.rain;
      seeds.forEach(([x, k, z], i) => { const y = w.ball.y + 10 - ((t * 1.6 + k) % 1) * 16; rp.set([w.ball.x + x, y, w.ball.z + z, w.ball.x + x - 0.05, y - 0.55, w.ball.z + z - 0.05], i * 6); });
      rg.attributes.position.needsUpdate = true;
    });

    // 焚き火の照り返し
    const gt = canvasTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,170,70,1)'); q.addColorStop(0.45, 'rgba(255,110,30,.35)'); q.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
    const gm = new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const halos = scatter(group, new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), fires.map((f) => ({ x: f.x, y: f.y + 0.25, z: f.z })), gm); halos.userData.fx = true;
    anim.push((t) => { gm.opacity = (S.night || 0) * (0.55 + 0.1 * Math.sin(t * 9) + 0.06 * Math.sin(t * 17)); halos.visible = gm.opacity > 0.02; });
    // 火を囲んで休む人の影
    const dark = '#120c10';
    const shadow = mergeGeometries(person(dark, 0)), sc = shadow.attributes.color, k = col(dark);
    for (let i = 0; i < sc.count; i++) sc.setXYZ(i, k.r, k.g, k.b);
    scatter(group, shadow, fires.flatMap((f, i) => [0, 1, 2].map((j) => { const a = i + j * 2.1, x = f.x + Math.cos(a) * 1.3, z = f.z + Math.sin(a) * 1.3; return { x, y: f.y, z, a: Math.atan2(f.x - x, f.z - z), s: 1.35 + j * 0.12 }; })));

    // 広場のまわりは石積みの段と草で山につなぐ
    const rocks = [], tufts = [];
    for (let e = 0; e < 4; e++) for (let t = 0; t <= 9; t += 0.45) {
      const [ex, ez, nx, nz] = [[101 + t, 77, 0, -1], [101 + t, 86, 0, 1], [101, 77 + t, -1, 0], [110, 77 + t, 1, 0]][e];
      const road = e === 0 && t > 2.5 && t < 7;
      if (road) continue;
      const low = groundAt(ex + nx * 2, ez + nz * 2);
      rocks.push({ x: ex + nx * 0.12, y: 6.72 + r() * 0.16, z: ez + nz * 0.12, a: r() * 6, s: 0.75 + r() * 0.5, k: 0.8 + r() * 0.35 });
      if (r() < 0.6) tufts.push({ x: ex + nx * 0.15, y: 6.9, z: ez + nz * 0.15, a: r() * 6, s: 0.8 + r() * 0.6 });
      for (let k = 1, y = 5.95; y > low - 0.2; k++, y -= 0.62) {
        const out = k * 0.22 + r() * 0.2, x = ex + nx * out + r() * 0.3, z = ez + nz * out + r() * 0.3;
        rocks.push({ x, y, z, a: r() * 6, s: 1 + r() * 0.5, k: 0.6 + r() * 0.4 });
        if (r() < 0.3) tufts.push({ x, y: y + 0.35, z, a: r() * 6, s: 1 + r() * 0.8 });
      }
    }
    scatter(group, piece(BALL(0.46, 0), '#a8906c', 0, 0, 0, { s: [1, 0.72, 1] }), rocks, paint(), true);

    const st = wrap(stones()), face = std({ map: st, bumpMap: st, bumpScale: 3, color: '#b09878', roughness: 0.92, side: THREE.DoubleSide });
    const grass = std({ color: lin('#4a6a2c'), roughness: 1, side: THREE.DoubleSide });
    for (const [sx, sz, dx, dz] of [[109.6, 77.8, 0.707, -0.707], [101.4, 85.2, -0.707, 0.707]]) {
      const top = [], wall = [], uv = [], n = 24; let prev = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n * 15, bend = -t * t * 0.018, x = sx + dx * t + bend * 0.707, z = sz + dz * t + bend * 0.707;
        const w = 2 * (1 - (i / n) * 0.6), y = 6.3 - 1.4 * i / n, low = groundAt(x, z) - 0.4;
        const now = [-1, 1].map((k) => [x + k * w * 0.707, z + k * w * 0.707]);
        if (prev) {
          const [a, b] = prev.now, [c, e] = now;
          for (const q of [[a, prev.y], [c, y], [b, prev.y], [b, prev.y], [c, y], [e, y]]) top.push(q[0][0], q[1], q[0][1]);
          for (const [p0, p1] of [[a, c], [b, e]]) for (const [q, h, u] of [[p0, prev.y, prev.t], [p0, prev.low, prev.t], [p1, y, t], [p1, y, t], [p0, prev.low, prev.t], [p1, low, t]]) { wall.push(q[0], h, q[1]); uv.push(u / 3, h / 2.2); }
        }
        if (i % 2) tufts.push({ x: now[1][0], y, z: now[1][1], a: i, s: 1.1 });
        prev = { now, y, low, t };
      }
      for (const [p, m, u] of [[top, grass], [wall, face, uv]]) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; group.add(o);
      }
    }
    scatter(group, mergeGeometries([0, 1, 2, 3, 4].map((i) => piece(CONE(0.07, 0.55, 3), i % 2 ? '#4f8a34' : '#74a844', Math.cos(i * 1.3) * 0.18, 0.18, Math.sin(i * 1.3) * 0.18, { r: [Math.sin(i * 1.3) * 0.6, 0, -Math.cos(i * 1.3) * 0.6] }))), tufts);
    S.finale = finale(lv); group.add(S.finale);
  },
  mover(m, kit) {
    const { anim } = kit, o = new THREE.Group();
    if (m.type === 'tray') {
      const gate = m.skin === 'gate', W = m.hw, D = m.hd;
      o.add(solid(gate
        ? [piece(BOX(W * 2, 0.2, D * 2), '#8a6a40', 0, -0.12, 0), ...[-3, -1, 1, 3].map((i) => piece(CYL(0.2, 0.2, D * 2.15, 8), '#c2a648', i * 0.23, -0.34, 0, { r: [Math.PI / 2, 0, 0] })),
          ...[-1, 1].flatMap((i) => [piece(BOX(0.14, 0.45, D * 2), '#b4973e', i * (W - 0.05), 0.2, 0)])]
        : [piece(BOX(W * 2, 0.16, D * 2), '#a88448', 0, -0.1, 0), piece(CYL(0.1, 0.1, D * 2.2, 7), '#c2a648', -W, -0.15, 0, { r: [Math.PI / 2, 0, 0] }), piece(CYL(0.1, 0.1, D * 2.2, 7), '#c2a648', W, -0.15, 0, { r: [Math.PI / 2, 0, 0] }),
          ...[-1, 1].flatMap((i) => [-0.55, 0, 0.55].map((z) => piece(CONE(0.28, 0.75, 7), '#e8bc48', i * (W + 0.12), 0.18, z))),
          ...[-1, 1].flatMap((i) => [-1, 1].map((j) => piece(CYL(0.03, 0.03, 3.1, 5), '#e0d0a0', i * W * 0.55, 1.45, j * D * 0.55, { r: [-j * 0.36, 0, i * 0.32] })))]));
      const boards = ['n', 's'].map((k) => { const b = solid([piece(BOX(W * 2, 0.45, 0.12), '#b4973e', 0, 0, 0)]); o.add(b); return [k, b, (k === 'n' ? -1 : 1) * (D - 0.05)]; });
      anim.push((t, w) => { o.position.set(m.px, m.py, m.pz); for (const [k, b, z] of boards) { const down = m.open.includes(k); b.position.set(0, down ? -0.3 : 0.2, z); } });
      const all = new THREE.Group(); all.add(o);
      if (!gate) {
        const a = new THREE.Vector3(75.5, m.a[1] + 3.2, m.a[2] - 2), b = new THREE.Vector3(75.5, m.b[1] + 3.2, m.b[2] + 2);
        const rope = (p, q, c, rad) => piece(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 1, rad, 5), c);
        const frame = (p) => [-1, 1].map((i) => rope(new THREE.Vector3(p.x + i * 2, p.y - 6.5, p.z), new THREE.Vector3(p.x - i * 0.3, p.y + 0.4, p.z), '#b09440', 0.14));
        all.add(solid([rope(a, b, '#d8c690', 0.05), ...frame(a), ...frame(b)]));
        const hook = solid([piece(CYL(0.28, 0.28, 0.14, 10), '#7a5a30', 0, 0, 0, { r: [0, 0, 1.57] })]); all.add(hook);
        anim.push(() => { const k = (m.pz - (a.z)) / (b.z - a.z); hook.position.set(75.5, lerp(a.y, b.y, k), m.pz); });
      }
      return all;
    }
    if (m.type === 'striker') {
      // 竹の鳥よけ。はじくと板が起き、筒が鳴る
      const g = new THREE.Group(), board = solid([-3, -2, -1, 0, 1, 2, 3].map((i) => piece(CYL(0.1, 0.1, 1.5, 7), i % 2 ? '#d4bc58' : '#b8a044', 0, -0.05, i * 0.21, { r: [0, 0, 1.57] })));
      board.position.set(-0.7, 0.07, 0); const inner = new THREE.Group(); inner.add(board); board.position.x = 0.7; inner.position.set(m.x - 0.7, m.y, m.z); g.add(inner);
      const rattles = [-1, 1].map((k) => {
        g.add(solid([piece(CYL(0.09, 0.11, 2.4, 7), '#a89040', m.x, m.y + 1.2, m.z + k * 1.55), piece(CYL(0.06, 0.06, 0.7, 6), '#a89040', m.x, m.y + 2.3, m.z + k * 1.3, { r: [1.57, 0, 0] })]));
        const h = solid([-1, 0, 1].map((i) => piece(CYL(0.09, 0.09, 0.6 + i * 0.12, 7), '#d8c464', i * 0.2, -0.45, 0))); h.position.set(m.x, m.y + 2.3, m.z + k * 1.05); g.add(h); return h;
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(m.r * 0.85, 0.05, 6, 32), glow('#ffd070', 1.4)); ring.rotation.x = Math.PI / 2; ring.position.set(m.x, m.y + 0.15, m.z); g.add(ring);
      anim.push((t, w) => {
        const a = w.t - m.hit, k = a >= 0 && a < 1.6 ? (a < 0.12 ? a / 0.12 : Math.max(0, 1 - (a - 0.12) / 1.2)) : 0;
        inner.rotation.z = k * 0.75; ring.material.emissiveIntensity = 1 + Math.sin(t * 4) * 0.6;
        rattles.forEach((h, i) => { h.rotation.x = Math.sin(t * 1.7 + i) * 0.06 + (a >= 0 && a < 2.5 ? Math.sin(a * 22 + i) * Math.exp(-a * 2) * 0.7 : 0); });
      });
      return g;
    }
    if (m.type === 'bump') {
      const g = solid([piece(CYL(0.09, 0.11, m.tall + 0.5, 7), '#a89040', 0, (m.tall + 0.5) / 2, 0), ...[-1, 1].map((i) => piece(CYL(0.13, 0.13, 0.55, 8), '#dcc868', i * 0.2, 0.45, 0)), piece(BOX(0.66, 0.08, 0.1), '#8a6a30', 0, 0.78, 0), ...[0, 1, 2].map((i) => piece(CONE(0.09, 0.4, 5), ['#f4f0e0', '#e86a4a', '#f4f0e0'][i], (i - 1) * 0.22, m.tall + 0.35, 0, { r: [Math.PI, 0, 0] }))]);
      anim.push((t, w) => { const a = w.t - m.hit; g.position.set(m.px, m.py, m.pz); g.rotation.z = a >= 0 && a < 1.5 ? Math.sin(a * 24) * Math.exp(-a * 3) * 0.45 : Math.sin(t * 2 + m.pz) * 0.04; });
      return g;
    }
    if (m.type === 'slider') {
      const g = solid([piece(CYL(m.r * 0.8, m.r, 0.55, 10), '#e0b444', 0, 0.3, 0), piece(CONE(m.r * 0.9, 0.35, 10), '#f4d468', 0, 0.74, 0), piece(CYL(m.r * 0.86, m.r * 0.86, 0.08, 10), '#8a5a24', 0, 0.42, 0)]);
      anim.push(() => { g.position.set(m.px, m.py, m.pz); }); return g;
    }
    return null;
  },
  goal(G, kit) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 8, 40), std({ color: '#d8ac40', roughness: 0.9, emissive: lin('#ffb040'), emissiveIntensity: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.set(cx, G.h + 0.06, cz); o.add(ring);
    o.add(solid([-1, 1].flatMap((i) => [piece(CYL(0.08, 0.1, 2.2, 6), '#a89040', cx + i * 1.8, G.h + 1.1, cz - 1.4), piece(CONE(0.5, 1, 8), '#d8ac40', cx + i * 2.4, G.h + 0.5, cz + 1.2)])));
    const mt = canvasTex(256, (g, n) => { g.fillStyle = '#c8a452'; g.fillRect(0, 0, n, n); for (let q = 126; q > 4; q -= 9) { g.strokeStyle = q % 2 ? '#8e6c2c' : '#e8cc78'; g.lineWidth = 5; g.beginPath(); g.arc(n / 2, n / 2, q, 0, 7); g.stroke(); } });
    const mat = new THREE.Mesh(new THREE.CircleGeometry(3.6, 40).rotateX(-Math.PI / 2), std({ map: mt, roughness: 0.95 })); mat.position.set(cx, G.h + 0.02, cz); mat.receiveShadow = true; o.add(mat);
    const lanterns = [-1, 1].map((i) => { const l = new THREE.Mesh(BALL(0.26, 1), glow('#ffa840', 2.4)); l.position.set(cx + i * 1.8, G.h + 2.35, cz - 1.4); o.add(l); return l; });
    kit.anim.push((t) => { lanterns.forEach((l, i) => l.scale.setScalar(1 + Math.sin(t * 3 + i * 2) * 0.06)); });
    return o;
  },
  check(c, i, kit) {
    const x = c.x + 0.35, z = c.z + 0.35, m = glow('#ffc060', 0.1);
    const o = solid([piece(CYL(0.07, 0.09, 1.3, 6), '#a89040', x, c.h + 0.65, z), piece(CONE(0.3, 0.22, 8), '#7a6238', x, c.h + 1.62, z)], false), g = new THREE.Group();
    const l = new THREE.Mesh(BOX(0.24, 0.26, 0.24), m); l.position.set(x, c.h + 1.38, z); g.add(o, l);
    kit.anim.push((t, w) => { m.emissiveIntensity = w.checkIndex >= i ? 3 : 0.15 + 0.1 * Math.sin(t * 3); });
    return g;
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, camera, dt } = env, b = w.ball;
    const rad = Math.hypot(b.x - C[0], b.z - C[1]);
    // 0 夜明け、1 初夏の雨、2 収穫の夕方、3 星の夜
    const want = smooth(80, 96, rad) + smooth(117, 129, rad) + smooth(151, 164, rad);
    S.h = S.h === null ? want : S.h + (want - S.h) * (1 - Math.exp(-1.6 * dt));
    // ゴールのあとは次の年の夜明けへ
    const dawn = smooth(0.15, 0.8, S.end);
    const hour = lerp(S.h, 4, dawn), i = clamp(Math.floor(hour), 0, 3), k = clamp(hour - i, 0, 1), P = HOURS[i], N = HOURS[i + 1];
    const mix = (key) => col(P[key]).lerp(col(N[key]), k), num = (key) => lerp(P[key], N[key], k);
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(...P.at.map((v, n) => lerp(v, N.at[n], k)));
    fill.color.copy(mix('fc')); fill.groundColor.copy(mix('g')); fill.intensity = num('fill'); rim.color.copy(mix('fc'));
    haze.color.copy(mix('haze')); haze.near = num('near'); haze.far = num('far');
    scene.environmentIntensity = num('env');
    S.night = smooth(2.2, 3, S.h) * (1 - dawn); S.rain = 1 - smooth(0.1, 0.7, Math.abs(S.h - 1));
    S.cloudCol = mix('cl');
    S.lamp.emissiveIntensity = num('win');
    const u = S.water.uniforms; u.uT.value = t; u.uNight.value = S.night; u.uLow.value.copy(mix('wl')); u.uHigh.value.copy(mix('wh')); u.uCloud.value.copy(mix('wc')); u.uDeep.value.copy(mix('wd'));

    // ゴールのあとは真上へ引き、山ぜんたいを一枚の絵にする
    S.end = w.done ? Math.min(1, S.end + dt / 5) : 0;
    const e = smooth(0.1, 1, S.end);
    // 鏡の田と、飛ぶとき・渡るときは少し引く
    const fov = rad < 92 ? 36 : 33, wide = b.fly ? 40 : fov;
    S.fov = S.fov ? S.fov + (wide - S.fov) * (1 - Math.exp(-1.6 * dt)) : wide;
    const low = 0.98 - 0.3 * smooth(96, 80, rad);
    const len = camera.position.length(); if (Math.abs(len - S.wrote) > 1e-3 || !S.base) S.base = len;
    const d = S.base, near = d * (1 + 0.5 * (S.cloud || 0));
    const dir = new THREE.Vector3(1, low, 1).normalize(), top = new THREE.Vector3(0.2, 1, 0.2).normalize();
    // 世界は回っているので、山の中心への向きも一緒に回す
    const aim = new THREE.Vector3(C[0] + 36 - b.x, 12 - b.y, C[1] + 36 - b.z).applyAxisAngle(UP, w.yaw || 0).multiplyScalar(e);
    const portrait = Math.max(1, 0.95 / camera.aspect);
    camera.position.copy(dir.lerp(top, e).normalize().multiplyScalar(lerp(near, 505 * portrait, e * e))).add(aim);
    S.wrote = camera.position.length();
    camera.lookAt(0, 0, 0); camera.lookAt(aim);
    camera.fov = lerp(S.fov, 40, e); camera.near = e > 0.01 ? 2 : Math.max(1, d - 45); camera.far = near + 110 + 1100 * e; camera.updateProjectionMatrix();
    haze.near += near - d + 900 * e; haze.far += near - d + 1800 * e;
    S.ring.visible = e > 0.01;

    const golden = clamp(1.6 - Math.abs(S.h - 2) * 2.4, 0, 1) * (1 - smooth(0, 0.2, S.end)), R = S.ridge;
    R.visible = golden > 0.02; R.material.opacity = golden;
    if (R.visible) {
      const dist = d + 6.5, h = 2 * dist * Math.tan(camera.fov * Math.PI / 360), g = S.group;
      camera.updateMatrixWorld(); g.updateWorldMatrix(true, false);
      R.position.set(0, 0, -dist).applyMatrix4(camera.matrixWorld); g.worldToLocal(R.position);
      g.getWorldQuaternion(R.quaternion).invert().multiply(camera.quaternion); R.scale.set(h * camera.aspect, h, 1);
    }
    S.finale.visible = e > 0.01; S.finale.userData.fade.forEach(([m, a]) => { m.opacity = a * smooth(0.15, 0.75, e); });
  },
};

// near/far は霧の始まりと終わり
const HOURS = [
  { sun: '#ffc08a', p: 2.3, at: [-14, 13, 4], fc: '#b8b4e0', g: '#5a5048', fill: 0.75, haze: '#d8aab0', near: 15, far: 60, env: 0.55, win: 1.6, cl: '#ffe4dc', wl: '#ffac88', wh: '#5a7ac0', wc: '#ffd8c4', wd: '#1a2c3c' },
  { sun: '#e4ecf4', p: 1.7, at: [-6, 18, 6], fc: '#c0d8e0', g: '#586048', fill: 1.0, haze: '#a8c0c4', near: 14, far: 52, env: 0.55, win: 0.4, cl: '#e8f0f4', wl: '#a8ccd0', wh: '#7aa0b0', wc: '#e8f4f4', wd: '#2a4038' },
  { sun: '#ffd060', p: 2.5, at: [16, 9, -6], fc: '#7488e0', g: '#2c2c68', fill: 1.0, haze: '#5868a8', near: 30, far: 130, env: 0.3, win: 1, cl: '#ffd8b0', wl: '#ffb050', wh: '#a87890', wc: '#ffe0a0', wd: '#4a3020' },
  { sun: '#8ca0e8', p: 1.0, at: [8, 16, 10], fc: '#7888d0', g: '#3a3038', fill: 1.0, haze: '#1c2450', near: 16, far: 62, env: 0.25, win: 3, cl: '#6878a8', wl: '#2c3c78', wh: '#0c1438', wc: '#5868a0', wd: '#060a1c' },
  { sun: '#ffd0a0', p: 2.8, at: [-12, 18, 6], fc: '#d8d0f0', g: '#6a5c48', fill: 1.1, haze: '#e8c0c0', near: 15, far: 60, env: 0.7, win: 1, cl: '#ffece4', wl: '#ffb090', wh: '#6c94d8', wc: '#fff0e0', wd: '#2a4458' },
];
