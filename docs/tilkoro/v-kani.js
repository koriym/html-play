// 「赤いカニの島」の見た目。配置は l-kani.js の KatamukiKani、時間は道のりで進む
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const P = () => window.KatamukiKani;

// 道の順。[x, z, 時間] 0 乾いた昼 / 1 雨 / 2 夕暮れ / 3 半月の夜 / 4 夜明け
const ROUTE = [[1.5, 2, 0], [4.5, 2.2, 0.15], [8, 2.5, 1], [8, 10, 1], [2, 10, 1], [2, 18, 1], [15, 18, 1.1], [27, 18, 1.35], [28, 25, 1.9], [22, 29.5, 2], [18, 35, 2.3], [17.5, 40.5, 2.7], [29, 41, 3], [36, 44, 3], [36, 50, 3.3], [38, 53, 3.9], [33, 55.5, 4]];
const U = { phase: 0, wake: 0, t: 0, night: 0, rain: 0, dawn: 0 };
const herdU = { uT: { value: 0 }, uBall: { value: V3(0, -99, 0) }, uWake: { value: 0 }, uDawn: { value: 0 } };
const along = (x, z) => {
  let best = 1e9, p = 0, s = 0, at = 0;
  for (let i = 0; i + 1 < ROUTE.length; i++) {
    const [ax, az, a] = ROUTE[i], [bx, bz, c] = ROUTE[i + 1], vx = bx - ax, vz = bz - az, len = Math.hypot(vx, vz), q = clamp(((x - ax) * vx + (z - az) * vz) / (len * len)), d = Math.hypot(x - ax - vx * q, z - az - vz * q);
    if (d < best) { best = d; p = a + (c - a) * q; at = s + len * q; }
    s += len;
  }
  return { phase: p, s: at, d: best };
};

// ───── 絵
const pics = {};
const pic = (key, size, draw) => (pics[key] ||= canvasTex(size, (g, s) => draw(g, s, rng(key.length * 97 + 13))));
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const x = r() * s, y = r() * s, w = a + r() * (b - a); g.beginPath(); g.ellipse(x, y, w, w * (0.45 + r() * 0.5), r() * TAU, 0, TAU); g.fill(); } };
const FLOOR = {
  leaf: () => pic('leaf', 512, (g, s, r) => {
    g.fillStyle = '#e8dccb'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      g.save(); g.translate(r() * s, r() * s); g.rotate(r() * TAU); const w = 14 + r() * 18;
      g.fillStyle = ['#fff0c8', '#e8b878', '#c89060', '#f8d898', '#b8c890'][i % 5]; g.beginPath(); g.ellipse(0, 0, w, w * 0.42, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(90,50,20,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w, 0); g.lineTo(w, 0); g.stroke(); g.restore();
    }
  }),
  court: () => pic('limestone', 512, (g, s, r) => { g.fillStyle = '#f0ede4'; g.fillRect(0, 0, s, s); speck(g, s, r, 240, ['#d8d4c8', '#fffdf4', '#c4c0b4'], 4, 20); speck(g, s, r, 90, ['#8c887c'], 1, 5); }),
  station: () => pic('wetrock', 512, (g, s, r) => { g.fillStyle = '#dfe4e8'; g.fillRect(0, 0, s, s); speck(g, s, r, 200, ['#b4bcc4', '#f4fbff', '#98a0a8'], 5, 26); speck(g, s, r, 60, ['#ffffff'], 1, 4); }),
  sweets: () => pic('sand', 512, (g, s, r) => {
    g.fillStyle = '#f4ead6'; g.fillRect(0, 0, s, s); speck(g, s, r, 1600, ['#dcc8a4', '#fffaf0', '#c8b490'], 1, 3);
    g.strokeStyle = 'rgba(170,140,100,0.22)'; g.lineWidth = 6; for (let y = 20; y < s; y += 46) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 3 + y) * 8); g.stroke(); }
    speck(g, s, r, 26, ['#fffdf8', '#f0b8a0'], 4, 8);
  }),
  bridge: () => pic('planks', 512, (g, s, r) => {
    g.fillStyle = '#caa274'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 42) { g.fillStyle = ['#e8c898', '#d8b080', '#f0d4a8'][(x / 42) % 3]; g.fillRect(x + 3, 0, 36, s); }
    speck(g, s, r, 70, ['#7a5434'], 2, 5);
  }),
};
FLOOR.fair = FLOOR.sweets; FLOOR.river = FLOOR.court; FLOOR.straw = FLOOR.bridge;

// ───── 形
const tint = (g, hex) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.deleteAttribute('uv'); return q; };
const dummy = new THREE.Object3D();
const put = (g, p, rot, sc) => { dummy.position.set(...p); dummy.rotation.set(...(rot || [0, 0, 0])); dummy.scale.set(...(sc || [1, 1, 1])); dummy.updateMatrix(); return g.applyMatrix4(dummy.matrix); };
const ball = (hex, p, sc, rot, a = 10, b = 7) => put(tint(new THREE.SphereGeometry(1, a, b), hex), p, rot, sc);
const rock = (hex, p, sc, rot, d = 0) => put(tint(new THREE.IcosahedronGeometry(1, d), hex), p, rot, sc);
const pole = (hex, p, r0, r1, h, rot, n = 7) => put(tint(new THREE.CylinderGeometry(r0, r1, h, n), hex), p, rot);
const block = (hex, p, s, rot) => put(tint(new THREE.BoxGeometry(...s), hex), p, rot);
const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
const mesh = (list, m = vmat(), shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
function many(geo, m, list, shadow = false) {
  const o = new THREE.InstancedMesh(geo, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { dummy.position.set(...q.p); dummy.rotation.set(...(q.r || [0, 0, 0])); if (Array.isArray(q.s)) dummy.scale.set(...q.s); else dummy.scale.setScalar(q.s ?? 1); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = shadow; o.receiveShadow = false; return o;
}

// カニ 1 匹。前(はさみ)は +z。aLeg は歩くときに上下する脚の印
const flat = (hex, pts) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return tint(g, hex); };
const legged = (g, k) => { g.setAttribute('aLeg', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };
function crab(fine) {
  const out = [];
  out.push(legged(fine ? ball('#ffffff', [0, 0.1, 0], [0.14, 0.075, 0.11], null, 12, 8) : rock('#ffffff', [0, 0.095, 0], [0.14, 0.08, 0.115]), 0));
  for (const s of [-1, 1]) {
    out.push(legged(fine ? ball('#f0c8c0', [s * 0.09, 0.075, 0.14], [0.05, 0.04, 0.072], [0, s * -0.5, 0], 8, 6) : put(tint(new THREE.TetrahedronGeometry(0.07), '#f4d0c8'), [s * 0.095, 0.075, 0.135], [0.6, s * 0.5, 0]), s * 0.4));
    for (let i = 0; i < 3; i++) {
      const z = 0.06 - i * 0.065, k = (i & 1 ? -1 : 1) * s;
      if (fine) out.push(legged(pole('#e8a8a0', [s * 0.17, 0.11, z], 0.014, 0.018, 0.12, [0, 0, s * -1.1], 5), k), legged(pole('#e8a8a0', [s * 0.245, 0.065, z], 0.006, 0.014, 0.14, [0, 0, s * -0.45 + Math.PI * (s > 0 ? 0 : 0)], 5), k));
      else out.push(legged(flat('#e8a8a0', s > 0 ? [[0.08, 0.1, z - 0.02], [0.08, 0.1, z + 0.02], [0.25, 0.1, z]] : [[-0.08, 0.1, z + 0.02], [-0.08, 0.1, z - 0.02], [-0.25, 0.1, z]]), k), legged(flat('#c88880', s > 0 ? [[0.19, 0.11, z - 0.012], [0.25, 0.1, z], [0.27, 0.0, z]] : [[-0.25, 0.1, z], [-0.19, 0.11, z - 0.012], [-0.27, 0.0, z]]), k));
    }
    if (fine) out.push(legged(ball('#fff8f0', [s * 0.04, 0.185, 0.085], [0.024, 0.03, 0.024], null, 8, 6), 0));
    out.push(legged(fine ? ball('#101014', [s * 0.04, 0.2, 0.103], [0.012, 0.014, 0.012], null, 6, 4) : put(tint(new THREE.TetrahedronGeometry(0.018), '#101014'), [s * 0.04, 0.19, 0.11]), 0));
  }
  return mergeGeometries(out);
}
const REDS = ['#d8201c', '#c01418', '#e83424', '#a81018', '#f04828', '#cc2430'];

// 群れの材質。歩く・玉をよける・雨で出てくる、を頂点の側でする
function herdMat(dawn = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.05, emissive: lin('#3c0000'), emissiveIntensity: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, herdU);
    sh.vertexShader = 'uniform float uT, uWake, uDawn; uniform vec3 uBall; attribute vec4 aFlow; attribute vec2 aSeed; attribute float aLeg;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += abs(aLeg) * sin(uT * 13.0 + aSeed.x * 40.0 + sign(aLeg) * 1.6) * 0.028;')
      .replace('#include <project_vertex>', `
        vec3 base = instanceMatrix[3].xyz;
        float u = fract(uT * aFlow.w + aSeed.x);
        vec3 off = aFlow.xyz * (u - 0.5);
        float fade = aFlow.w > 0.0 ? smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.9, u) : 1.0;
        float show = ${dawn ? 'step(aSeed.y, uDawn)' : 'step(aSeed.y, uWake)'};
        vec3 at = base + off; vec2 d = at.xz - uBall.xz; float l = length(d), R = ${dawn ? '0.85' : '1.05'};
        if (abs(at.y - uBall.y + 0.3) < 1.1 && l < R) off.xz += d / max(l, 0.001) * (R - l) * 0.9;
        vec4 wp = instanceMatrix * vec4(transformed, 1.0);
        wp.xyz = base + (wp.xyz - base) * fade * show + off;
        vec4 mvPosition = modelViewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => 'kani-herd' + dawn;
  return m;
}
function herd(geo, m, list) {
  const g = geo.clone(), flow = new Float32Array(list.length * 4), seed = new Float32Array(list.length * 2);
  list.forEach((q, i) => { flow.set(q.f || [0, 0, 0, 0], i * 4); seed.set(q.seed, i * 2); });
  g.setAttribute('aFlow', new THREE.InstancedBufferAttribute(flow, 4)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 2));
  const o = many(g, m, list); o.frustumCulled = false; return o;
}

// 2 点を結ぶ先細りの棒
const limb = (hex, a, b, r0, r1, n = 6) => {
  const d = V3(...b).sub(V3(...a)), g = new THREE.CylinderGeometry(r1, r0, d.length(), n, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return tint(g, hex);
};
const part = (g, k) => { g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };
// 顔の見える大きいカニ。前は +z。aPart は 0 胴、±1 はさみ、±2 以上は脚
function bigCrab(q = 1) {
  const n = (v) => Math.round(v * q), out = [];
  const shell = tint(new THREE.SphereGeometry(1, n(20), n(13)), '#ffffff'), p = shell.attributes.position, col = shell.attributes.color, c = new THREE.Color(), hi = new THREE.Color('#ff7a4c');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    c.set('#e82c1c').lerp(new THREE.Color('#a80c14'), ease(0.2, 0.95, y) * 0.8).lerp(hi, ease(0.45, 0.05, y) * ease(-0.5, 0, y));
    if (y < -0.25) c.set('#f8b090');
    if (Math.abs(Math.abs(x) - 0.38) < 0.09 && y > 0.5 && z < 0.4) c.multiplyScalar(0.62);
    c.toArray(col.array, i * 3);
  }
  out.push(part(put(shell, [0, 0.19, -0.02], null, [0.235, 0.135, 0.17]), 0));
  for (const [x, z, a] of [[0.085, 0.02, 0.034], [0.13, 0.055, 0.014]]) out.push(part(ball('#ffe4dc', [x, 0.314 - z * 0.12, z], [a, a * 0.3, a * 0.7], [0, 0.6, -0.3], 6, 4), 0));
  // 口と目
  out.push(part(put(tint(new THREE.TorusGeometry(0.05, 0.009, 5, n(12), Math.PI), '#500808'), [0, 0.183, 0.146], [0.2, 0, Math.PI]), 0));
  for (const s of [-1, 1]) {
    out.push(part(limb('#c81c18', [s * 0.06, 0.25, 0.1], [s * 0.078, 0.34, 0.145], 0.022, 0.016), 0));
    out.push(part(ball('#fffaf2', [s * 0.08, 0.37, 0.15], [0.052, 0.056, 0.05], null, n(12), n(9)), 0));
    out.push(part(ball('#0c0c10', [s * 0.078, 0.372, 0.19], [0.028, 0.033, 0.018], null, n(10), n(7)), 0));
    out.push(part(ball('#ffffff', [s * 0.068, 0.386, 0.208], [0.009, 0.009, 0.005], null, 5, 3), 0));
    // はさみ
    out.push(part(limb('#e02818', [s * 0.16, 0.14, 0.09], [s * 0.285, 0.14, 0.17], 0.04, 0.046), s), part(limb('#e83420', [s * 0.285, 0.14, 0.17], [s * 0.24, 0.155, 0.25], 0.044, 0.05), s));
    out.push(part(ball('#f4482c', [s * 0.235, 0.165, 0.285], [0.072, 0.062, 0.085], [0, s * -0.25, 0], n(12), n(9)), s));
    out.push(part(limb('#ffd8c0', [s * 0.245, 0.2, 0.34], [s * 0.19, 0.205, 0.43], 0.032, 0.004), s), part(limb('#ffc0a0', [s * 0.225, 0.13, 0.34], [s * 0.18, 0.168, 0.42], 0.026, 0.004), s));
    for (let i = 0; i < 4; i++) {
      const z = 0.05 - i * 0.062, k = s * (i + 2), hip = [s * 0.18, 0.16, z], knee = [s * (0.33 + (i % 3) * 0.015), 0.25, z - i * 0.018], ankle = [s * 0.41, 0.11, z - i * 0.03], tip = [s * (0.43 + (i === 3 ? -0.03 : 0)), 0.005, z - i * 0.04];
      out.push(part(limb('#d82418', hip, knee, 0.03, 0.026), k), part(limb('#e83820', knee, ankle, 0.028, 0.017), k), part(limb('#8c1410', ankle, tip, 0.017, 0.003, 5), k));
    }
  }
  return mergeGeometries(out);
}
// はさみを上げる、脚を横へ踏み出す
function poseMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.08, emissive: lin('#400400'), emissiveIntensity: 0.35 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = herdU.uT;
    const turn = (v) => `if (abs(abs(aPart) - 1.0) < 0.5) { float a = aPose.x * 1.15; ${v}.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * ${v}.yz; }`;
    sh.vertexShader = 'uniform float uT; attribute float aPart; attribute vec2 aPose;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + turn('objectNormal'))
      .replace('#include <begin_vertex>', `vec3 transformed = position;
        if (abs(abs(aPart) - 1.0) < 0.5) {
          vec3 o = vec3(sign(aPart) * 0.16, 0.14, 0.09), d = transformed - o;
          ${turn('d')}
          transformed = o + d; transformed.x += sign(aPart) * aPose.x * 0.07 * step(0.001, d.y + d.z);
        } else if (abs(aPart) > 1.5) {
          float w = clamp((abs(position.x) - 0.18) / 0.2, 0.0, 1.0), ph = aPose.y + abs(aPart) * 3.14159 + step(0.0, aPart) * 1.6;
          transformed.x += sin(ph) * 0.05 * w; transformed.y += max(0.0, cos(ph)) * 0.07 * w;
        }`);
  };
  m.customProgramCacheKey = () => 'kani-pose';
  return m;
}
function bigCrabs(n, q = 1) {
  const g = bigCrab(q), pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  pose.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aPose', pose);
  const o = new THREE.InstancedMesh(g, poseMat(), n); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { o, set(i, x, y, z, ry, s, raise, phase, rx = 0, rz = 0) { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.setScalar(s); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); pose.setXY(i, raise, phase); }, done() { o.instanceMatrix.needsUpdate = pose.needsUpdate = true; } };
}

// 水と霧の粒。点 1 つが丸い綿で、月の側の縁が光る
function puffs(n, { add = false, soft = 0.55, rim = '#c8f4ff' } = {}) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), dat = new Float32Array(n * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aDat', new THREE.BufferAttribute(dat, 3).setUsage(THREE.DynamicDrawUsage));
  const u = { uH: { value: 400 }, uCol: { value: new THREE.Color('#ffffff') }, uRim: { value: lin(rim) }, uSoft: { value: soft } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'uniform float uH; attribute vec3 aDat; varying float vA, vS; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aDat.x * projectionMatrix[1][1] * uH / -mv.z; vA = aDat.y; vS = aDat.z; }',
    fragmentShader: 'uniform vec3 uCol, uRim; uniform float uSoft; varying float vA, vS; void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float a = atan(q.y, q.x); float d = length(q) * (1.0 + 0.13 * sin(a * 5.0 + vS * 31.0) + 0.08 * sin(a * 11.0 + vS * 17.0)); float al = smoothstep(1.0, uSoft, d) * vA; if (al < 0.01) discard; vec3 c = mix(uCol * (0.62 + 0.38 * smoothstep(0.9, -0.6, q.y - q.x * 0.5)), uRim, smoothstep(0.45, 0.85, d) * smoothstep(0.1, 0.8, q.x * 0.6 - q.y * 0.8)); gl_FragColor = vec4(c, al); }',
  });
  const o = new THREE.Points(g, m), size = new THREE.Vector2(); o.frustumCulled = false; o.userData.fx = true; o.renderOrder = 3;
  o.onBeforeRender = (r) => { const t = r.getRenderTarget(); u.uH.value = (t ? t.height : r.getDrawingBufferSize(size).y) / 2; };
  return { o, color: u.uCol.value, set(i, x, y, z, s, a) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; dat[i * 3] = s; dat[i * 3 + 1] = a; dat[i * 3 + 2] = (i * 0.618) % 1; }, done() { g.attributes.position.needsUpdate = g.attributes.aDat.needsUpdate = true; } };
}

// ───── 地形。道の高さに寄り添い、道より上には出ない
function land(lv) {
  const pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, c.z + 0.5, Math.min(...c.h)]);
  for (const s of lv.sheets) if (s.skin !== 'bridge') for (const p of s.pts) pts.push([p[0], p[2], p[1]]);
  const grid = new Map(), key = (x, z) => Math.floor(x / 3) * 1000 + Math.floor(z / 3);
  for (const p of pts) { const k = key(p[0], p[1]); (grid.get(k) || grid.set(k, []).get(k)).push(p); }
  const coarse = pts.filter((_, i) => i % 3 === 0);
  const road = (x, z, y = null) => {
    let best = 0.95, h = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(key(x + i * 3, z + j * 3)) || []) { const d = Math.hypot(p[0] - x, p[1] - z) + (y === null ? 0 : Math.abs(p[2] - y) * 0.2); if (d < best) { best = d; h = p[2]; } }
    return h;
  };
  // 島のまわりはすべて海
  const sea = (x, z) => Math.max(ease(0.93, 1.07, Math.hypot((x - 16) / 29, (z - 27) / 40) + 0.04 * Math.sin(x * 0.5) + 0.04 * Math.sin(z * 0.37)), ease(57.8, 60, z), ease(41.6, 44, x) * ease(30, 36, z), ease(47, 49.5, z) * (1 - ease(27.5, 29.5, x)));
  // 浜と最後の台の縁から海へ下る砂。いかだの水路は空ける
  const out = (x, z, x0, z0, x1, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  const sand = (x, z) => -0.1 - Math.min(out(x, z, 24, 36, 40, 46), out(x, z, 30, 51, 40, 58)) * (0.23 + 0.06 * Math.sin(x * 1.3 + z * 0.9));
  const height = (x, z) => {
    let sum = 0, w = 0, cap = 1e9, near = 1e9;
    for (const p of coarse) { const d = Math.hypot(p[0] - x, p[1] - z), k = 1 / (d * d * d + 1); sum += p[2] * k; w += k; near = Math.min(near, d); }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(key(x + i * 3, z + j * 3)) || []) { const d = Math.hypot(p[0] - x, p[1] - z); cap = Math.min(cap, p[2] - 0.3 + Math.max(0, d - 0.9) * 0.9); }
    let y = Math.min(cap, sum / w - 0.5 - Math.min(2, near * 0.12) + Math.sin(x * 0.9) * Math.cos(z * 0.7) * Math.min(0.5, near * 0.15));
    // 橋の下の道は切り通し
    const cut = ease(3.4, 2.2, Math.abs(x - 20.5)) * ease(8, 6, Math.abs(z - 18));
    y = y * (1 - cut) + Math.min(y, 7.3) * cut;
    y = y * (1 - sea(x, z)) - 1.3 * sea(x, z);
    if (z > 33 && x > 21) y = Math.max(y, sand(x, z));
    return x > 33.4 && x < 38.6 && z > 46.4 && z < 50.6 ? Math.min(y, -0.8) : y;
  };
  return { road, height, sea, near: (x, z) => { let d = 1e9, p = null; for (const q of pts) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; p = q; } } return { d, p }; }, pts };
}

let state = null;

function build(kit, V) {
  const G = kit.base, r = rng(17), anim = kit.anim, L = land(kit.lv), Q = P();
  state = { L, anim, floors: state?.floors || [] };
  const rand = (a, b) => a + r() * (b - a), pick = (l) => l[Math.floor(r() * l.length)];

  // 地面。森は落ち葉の土(雨で濃くなる)、崖は石灰岩、浜は白砂
  {
    const x0 = -16, x1 = 58, z0 = -18, z1 = 74, nx = 100, nz = 124, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, dry = new Float32Array(p.count * 3), wet = new Float32Array(p.count * 3), col = new Float32Array(p.count * 3), c = new THREE.Color(), w = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = L.height(x, z); p.setY(i, y);
      const n = Math.sin(x * 1.7 + Math.cos(z * 1.3) * 2) * 0.5 + Math.sin(z * 2.3 + x * 0.6) * 0.5;
      const forest = 1 - ease(23, 27, z + Math.max(0, x - 20) * 0.6), beach = ease(1.8, 0.4, y) * Math.max(ease(33, 36, z), ease(0.1, 0.5, L.sea(x, z)));
      c.set(n > 0.2 ? '#b08a50' : n > -0.3 ? '#8c7c3c' : '#6c7434'); w.set(n > 0.2 ? '#4c5c24' : n > -0.3 ? '#2c5428' : '#1c4020');
      const stone = new THREE.Color(n > 0.25 ? '#c8c4b4' : n > -0.4 ? '#a4a294' : '#748058');
      c.lerp(stone, 1 - forest); w.lerp(stone, 1 - forest);
      const sand = new THREE.Color(n > 0 ? '#e8d6ac' : '#dcc696'); c.lerp(sand, beach); w.lerp(sand, beach);
      const sk = L.sea(x, z) * ease(-0.2, -0.55, y); c.lerp(new THREE.Color('#1c5874'), ease(0.05, 0.6, sk)); w.lerp(new THREE.Color('#1c5874'), ease(0.05, 0.6, sk));
      c.toArray(dry, i * 3); w.toArray(wet, i * 3);
    }
    col.set(dry); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const tex = FLOOR.court().clone(); tex.repeat.set(20, 24); tex.needsUpdate = true;
    const o = new THREE.Mesh(g, vmat({ map: tex, roughness: 0.9 })); o.receiveShadow = true; G.add(o);
    let soak = 0;
    state.ground = o.material;
    state.soil = (k) => { if (Math.abs(k - soak) < 0.03 && !(k === 0 || k === 1) || k === soak) return; soak = k; for (let i = 0; i < col.length; i++) col[i] = dry[i] + (wet[i] - dry[i]) * k; g.attributes.color.needsUpdate = true; };
  }

  // 海と、夜に青く光る波
  {
    const m = new THREE.MeshStandardMaterial({ color: '#2496b8', transparent: true, opacity: 0.82, roughness: 0.16, metalness: 0.2 });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), m); o.position.set(20, -0.5, 30); G.add(o); state.sea = m;
    const shore = [[22.4, 44], [24, 47.6], [28.2, 48.8], [28.2, 53], [28, 58], [31, 60], [36, 59.8], [40.6, 59.4], [42, 56], [41.8, 50], [42, 42], [42.4, 34]];
    const curve = new THREE.CatmullRomCurve3(shore.map(([x, z]) => V3(x, -0.4, z)));
    const waves = [0, 1, 2].map((k) => {
      const n = 120, pos = new Float32Array((n + 1) * 6), idx = [];
      for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
      const mm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const w = new THREE.Mesh(g, mm); w.userData.fx = true; w.frustumCulled = false; G.add(w); return { g, mm, k };
    });
    const normals = Array.from({ length: 121 }, (_, i) => { const p = curve.getPoint(i / 120), t = curve.getTangent(i / 120); let nx = -t.z, nz = t.x; if (L.sea(p.x + nx, p.z + nz) < L.sea(p.x - nx, p.z - nz)) { nx = -nx; nz = -nz; } return [p.x, p.z, nx, nz]; });
    anim.push((t) => {
      for (const w of waves) {
        const u = (t * 0.16 + w.k / 3) % 1, out = (1 - u) * 3.2, a = w.g.attributes.position.array;
        normals.forEach(([x, z, nx, nz], i) => { const j = Math.sin(i * 0.55 + w.k * 2 + t) * 0.25 + Math.sin(i * 0.19 - t * 0.7) * 0.3, d = out + j - 0.5, wd = 0.22 + u * 0.35; a.set([x + nx * d, -0.42 + u * 0.06, z + nz * d, x + nx * (d + wd), -0.46, z + nz * (d + wd)], i * 6); });
        w.g.attributes.position.needsUpdate = true;
        w.mm.color.set('#d8f0ff').lerp(lin('#1890ff'), U.night).multiplyScalar(1 + U.night * 1.6); w.mm.opacity = Math.sin(u * Math.PI) * (0.4 + 0.45 * U.night);
      }
    });
    // 夜の波打ち際に散る青い光
    const dots = []; for (let i = 0; i < 420; i++) { const [x, z, nx, nz] = pick(normals), d = rand(-0.5, 2.4); dots.push({ p: [x + nx * d + rand(-0.3, 0.3), -0.36, z + nz * d + rand(-0.3, 0.3)], s: rand(0.4, 1.4) }); }
    const glow = new THREE.MeshBasicMaterial({ color: '#40d8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const o2 = many(new THREE.OctahedronGeometry(0.045), glow, dots); o2.userData.fx = true; G.add(o2);
    anim.push((t) => { o2.visible = U.night > 0.05; glow.opacity = U.night * (0.55 + 0.35 * Math.sin(t * 3)); glow.color.set('#40d8ff').multiplyScalar(2); });
  }

  // 夜の波打ち際。浜の縁で青い光が寄せては返す
  {
    const m = new THREE.MeshBasicMaterial({ color: '#30d0ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const spots = [];
    for (const [x0, z0, x1, z1, nx, nz] of [[41.6, 36, 41.6, 57, 1, 0], [24, 47.6, 33.4, 47.8, 0, 1], [28.4, 49.5, 28.4, 58, -1, 0], [30, 59.6, 40, 59.6, 0, 1]]) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      for (let i = 0; i < len * 14; i++) { const u = r(); spots.push({ x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, nx, nz, d: rand(0.05, 0.9), k: u * len }); }
    }
    const foam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 0), m, spots.length); foam.userData.fx = true; foam.frustumCulled = false; G.add(foam);
    const o = new THREE.Object3D();
    anim.push((t) => {
      foam.visible = U.night > 0.05; if (!foam.visible) return;
      m.opacity = U.night * 0.9;
      for (let i = 0; i < spots.length; i++) { const q = spots[i], u = Math.sin(t * 1.3 - q.k * 0.7) * 0.5 + 0.5, d = q.d * (0.25 + u); o.position.set(q.x + q.nx * d, -0.12, q.z + q.nz * d); o.scale.setScalar((1.5 - q.d) * (0.5 + u)); o.updateMatrix(); foam.setMatrixAt(i, o.matrix); }
      foam.instanceMatrix.needsUpdate = true;
    });
  }

  // 浜と台の縁を隠す砂の傾斜。床と同じ絵と色にする
  {
    const nx = 44, nz = 56, pos = [], uv = [], col = [], idx = [], keep = [], tone = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = 21 + i * 0.5, z = 33 + j * 0.5, d = Math.hypot(Math.max(24 - x, 0, x - 40), Math.max(36 - z, 0, z - 46)), e = Math.hypot(Math.max(30 - x, 0, x - 40), Math.max(51 - z, 0, z - 58)), o = Math.min(d, e);
      const y = o === 0 ? -0.004 : Math.max(-0.75, L.height(x, z) + 0.02, -0.004 - o * o * 0.1 - o * (0.08 + 0.05 * Math.sin(x * 2.1 + z * 1.7)));
      const gap = x > 33.6 && x < 38.4 && z > 46 && z < 51, hill = z < 36 || (x < 24 && z < 46);
      pos.push(x, gap && o > 0 ? -0.75 : y, z); uv.push(x / 4, z / 4);
      tone.set('#f8e4b4').lerp(new THREE.Color('#c09a6c'), ease(0.7, 1.9, o)); tone.toArray(col, col.length);
      keep.push(o > 0 && !hill && !(gap && o > 0.6));
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, q = [a, a + nx + 1, a + 1, a + nx + 2];
      if (q.some((v) => keep[v] && pos[v * 3 + 1] > -0.7)) idx.push(q[0], q[1], q[2], q[2], q[1], q[3]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = V.mat('sweets'), o = new THREE.Mesh(g, m); o.receiveShadow = true; G.add(o);
  }

  // 朝の濡れた砂。波打ち際が空を映し、朝日が帯になって光る
  {
    const curve = new THREE.CatmullRomCurve3([[22.4, 44], [24, 47.6], [28.2, 48.8], [28.2, 53], [28, 58], [31, 60], [36, 59.8], [40.6, 59.4], [42, 56], [41.8, 50], [42, 42], [42.4, 34]].map(([x, z]) => V3(x, 0, z)));
    const n = 110, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const p = curve.getPoint(i / n), t = curve.getTangent(i / n); let nx = -t.z, nz = t.x; if (L.sea(p.x + nx, p.z + nz) < L.sea(p.x - nx, p.z - nz)) { nx = -nx; nz = -nz; }
      for (const d of [-1.5, -0.7, 0.3]) { const x = p.x + nx * d, z = p.z + nz * d; pos.push(x, Math.max(-0.47, L.height(x, z) + 0.06), z); }
      if (i < n) for (const k of [0, 1]) { const a = i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const wet = new THREE.MeshStandardMaterial({ color: '#8c6c50', roughness: 0.07, metalness: 0.55, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    const o = new THREE.Mesh(g, wet); o.userData.fx = true; G.add(o);
    const gm = new THREE.MeshBasicMaterial({ color: '#ffb850', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    // 朝日の帯は画面の左を、手前へ向かって伸びる
    const glint = Array.from({ length: 320 }, () => { const u = r(), w = (rand(-1, 1) ** 3) * (0.5 + u * 2.2), x = 23.5 + u * 10 + w, z = 50.5 + u * 10 - w; return { x, z, y: Math.max(-0.4, L.height(x, z) + 0.1), l: rand(0.5, 1.8) * (1 - Math.abs(w) * 0.2), k: r() * 9 }; });
    const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.16).rotateX(-Math.PI / 2), gm, glint.length); dash.userData.fx = true; dash.frustumCulled = false; G.add(dash);
    const glow = puffs(26, { add: true, soft: 0.02 }); G.add(glow.o);
    anim.push((t) => {
      wet.color.set('#8c6c50').lerp(new THREE.Color('#d0704c'), U.dawn); wet.opacity = 0.4 + 0.45 * U.dawn;
      glow.o.visible = U.dawn > 0.05; glow.color.set('#ff9830'); for (let i = 0; i < 26; i++) { const u = i / 25; glow.set(i, 23.5 + u * 10 + Math.sin(i * 2.4) * 0.3, 0.05, 50.5 + u * 10 - Math.sin(i * 2.4) * 0.3, 1.6 + u * 1.6, U.dawn * 0.34); } glow.done();
      dash.visible = U.dawn > 0.05; if (!dash.visible) return; gm.opacity = U.dawn * 0.85; gm.color.set('#ffb850').multiplyScalar(1.5);
      glint.forEach((q, i) => { dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, Math.PI / 4, 0); dummy.scale.set(q.l * (0.6 + 0.4 * Math.sin(t * 2 + q.k)), 1, 1 + Math.sin(q.k + t) * 0.4); dummy.updateMatrix(); dash.setMatrixAt(i, dummy.matrix); });
      dash.instanceMatrix.needsUpdate = true;
    });
    const logs = [];
    for (const [x, z, a, len] of [[22.8, 45.6, 0.6, 2.6], [26.5, 47.5, 1.7, 2.2], [29.2, 56.5, 0.25, 2.8], [41.2, 39, -0.3, 2.4], [41, 54.5, 0.4, 2], [33, 59.2, 1.45, 2.2], [27.6, 50.4, 2.3, 1.6]]) {
      const y = L.height(x, z) + 0.12, dx = Math.sin(a) * len / 2, dz = Math.cos(a) * len / 2;
      logs.push(limb('#d0b490', [x - dx, y, z - dz], [x + dx, y + 0.08, z + dz], 0.2, 0.13, 7), limb('#b89870', [x, y, z], [x + dz * 0.5, y + 0.45, z - dx * 0.5], 0.09, 0.03, 5), limb('#e0c8a4', [x + dx * 0.5, y, z + dz * 0.5], [x + dx * 0.5 - dz * 0.4, y + 0.25, z + dz * 0.5 + dx * 0.4], 0.07, 0.02, 5));
    }
    G.add(mesh(logs, vmat({ side: THREE.DoubleSide })));
  }

  // 橋の下の道路と、道があくのを待つおもちゃの車
  {
    const road = [block('#4a4c54', [20.5, 7.34, 18], [3.6, 0.08, 16])];
    for (let z = 11; z < 26; z += 1.6) road.push(block('#f4f0e0', [20.5, 7.39, z], [0.14, 0.02, 0.8]));
    G.add(mesh(road, vmat(), false));
    const car = (hex, x, z, ry) => { const g = mesh([block(hex, [0, 0.34, 0], [0.9, 0.34, 1.5]), block(hex, [0, 0.66, -0.12], [0.8, 0.34, 0.8]), block('#cfeeff', [0, 0.68, 0.29], [0.66, 0.22, 0.03]), ...[[-0.46, 0.45], [0.46, 0.45], [-0.46, -0.45], [0.46, -0.45]].map(([a, b]) => pole('#202024', [a, 0.2, b], 0.2, 0.2, 0.14, [0, 0, Math.PI / 2], 10)), ball('#fff4a0', [-0.28, 0.36, 0.76], [0.09, 0.09, 0.04]), ball('#fff4a0', [0.28, 0.36, 0.76], [0.09, 0.09, 0.04])]); g.position.set(x, 7.38, z); g.rotation.y = ry; G.add(g); return g; };
    car('#f4b428', 20, 21.6, Math.PI); car('#3c84d8', 21, 13.4, 0);
    // 橋の柱と手すり
    const Qb = Q.bridge, rail = [];
    for (const x of [17.6, 23.4]) for (const s of [-1, 1]) rail.push(pole('#8c9298', [x, 8.4, Qb.z + s * 0.75], 0.11, 0.11, 2.4));
    const high = (x) => Qb.y + Qb.rise * clamp(Math.min((x - Qb.x0) / 4, (Qb.x1 - x) / 4));
    for (const s of [-1, 1]) for (let x = Qb.x0; x <= Qb.x1 + 0.01; x += 0.75) rail.push(block('#d8dde2', [x, high(x) + 0.3, Qb.z + s * (Qb.hw + 0.05)], [0.07, 0.62, 0.07]));
    for (const s of [-1, 1]) for (const [a, b] of [[16, 20], [20, 21], [21, 25]]) { const dy = high(b) - high(a), len = Math.hypot(b - a, dy); rail.push(block('#d8dde2', [(a + b) / 2, (high(a) + high(b)) / 2 + 0.62, Qb.z + s * (Qb.hw + 0.05)], [len, 0.1, 0.1], [0, 0, Math.atan2(dy, b - a)])); }
    G.add(mesh(rail, vmat({ metalness: 0.5, roughness: 0.35 })));
  }

  // 森の木と下草。道より手前には立てない
  {
    const clear = (x, z, top) => L.sea(x, z) < 0.3 && !L.pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.1 || (x + z > p[0] + p[1] && Math.abs((x - z) - (p[0] - p[1])) < 3 && top > p[2] + 0.4 && x + z - p[0] - p[1] < (top - p[2]) * 2.4));
    // 板根のある幹
    const bole = [limb('#6c5440', [0, 0.1, 0], [0, 1, 0], 0.18, 0.095, 8)];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + (i & 1) * 0.3, c = Math.cos(a), n = Math.sin(a), R = 0.55 + (i % 3) * 0.14;
      const at = (d, y) => [c * d, y, n * d];
      bole.push(flat(i & 1 ? '#544030' : '#7c6048', [at(0.11, 0), at(R, 0), at(0.24, 0.13), at(0.11, 0), at(0.24, 0.13), at(0.11, 0.5)]), limb('#5c4834', [c * R * 0.8, 0.02, n * R * 0.8], [c * (R + 0.25) - n * 0.2, 0, n * (R + 0.25) + c * 0.2], 0.035, 0.008, 4));
    }
    // 葉の固まりは、薄い葉を段に重ねる
    const leaves = [], lr = rng(41);
    for (let i = 0; i < 46; i++) {
      const tier = i % 3, a = lr() * TAU, d = Math.sqrt(lr()) * (1 - tier * 0.2), x = Math.cos(a) * d, z = Math.sin(a) * d, y = tier * 0.22 - d * d * 0.25 + lr() * 0.1, w = 0.2 + lr() * 0.12, ca = Math.cos(a), sa = Math.sin(a);
      const shade = ['#8ca890', '#c4d8c0', '#ffffff'][tier];
      leaves.push(flat(shade, [[x - ca * w, y, z - sa * w], [x - sa * w * 0.6, y + 0.06, z + ca * w * 0.6], [x + ca * w * 1.3, y - 0.1, z + sa * w * 1.3], [x - ca * w, y, z - sa * w], [x + ca * w * 1.3, y - 0.1, z + sa * w * 1.3], [x + sa * w * 0.6, y + 0.06, z - ca * w * 0.6]]));
    }
    const vine = mergeGeometries([0, 1, 2].map((i) => { const x = i * 0.04; return flat('#ffffff', [[x, 0, 0], [x + 0.035, 0, -0.035], [x + 0.08, -0.34 - i * 0.02, 0.02], [x + 0.08, -0.34 - i * 0.02, 0.02], [x + 0.02, -0.72 + i * 0.03, -0.02], [x, -0.34, 0]]); }).map((g, i) => g.translate(i * 0.02, -i * 0.3, 0)));
    const boles = [], stems = [], clumps = [], vines = [], ferns = [], fallen = [], rocks = [];
    for (let n = 0, k = 0; k < 6000 && n < 100; k++) {
      // 道の奥側に寄せて、近い木ほど太く高い
      const far = n > 62, x = far ? rand(-11, 33) : rand(-7, 27), z = far ? rand(-12, 27) : rand(-7, 25), y = L.height(x, z), h = rand(2.6, far ? 3.4 : 4.4);
      if (!clear(x, z, y + h + 0.6) || Math.abs(x - 20.5) < 3.2 || (!far && L.near(x, z).d > 6)) continue; n++;
      const th = rand(1.1, 1.7), lean = [rand(-0.2, 0.2), rand(-0.2, 0.2)], top = [x + lean[0], y + h, z + lean[1]];
      boles.push({ p: [x, y - 0.05, z], s: [th, h * 0.62, th], r: [0, rand(0, 6), 0] });
      stems.push({ p: [x + lean[0] / 2, y + h * 0.78, z + lean[1] / 2], s: [th, h * 0.46, th], r: [lean[1] * 0.3, 0, -lean[0] * 0.3] });
      const tone = pick(far ? ['#3c7070', '#2c5c64', '#4c7c6c'] : ['#2e8c3c', '#4ca440', '#1f7034', '#74b43c', '#2c8854']);
      clumps.push({ p: top, s: [rand(1.3, 1.9), 1, rand(1.3, 1.9)], r: [0, rand(0, 6), 0], c: tone });
      clumps.push({ p: [top[0] + rand(-0.9, 0.9), top[1] - rand(0.5, 0.9), top[2] + rand(-0.9, 0.9)], s: [rand(0.8, 1.2), 0.9, rand(0.8, 1.2)], r: [0, rand(0, 6), 0], c: tone });
      clumps.push({ p: [top[0] + rand(-0.7, 0.7), top[1] + rand(0.3, 0.55), top[2] + rand(-0.7, 0.7)], s: [rand(0.7, 1), 0.9, rand(0.7, 1)], r: [0, rand(0, 6), 0], c: far ? '#5c8c80' : '#94c848' });
      if (!far) for (let j = 0; j < 3; j++) vines.push({ p: [top[0] + rand(-1, 1), top[1] - 0.15, top[2] + rand(-1, 1)], s: [1.3, rand(0.8, 1.6), 1.3], r: [0, rand(0, 6), 0], c: pick(['#8c8c3c', '#6c7c34']) });
    }
    for (let n = 0, k = 0; k < 9000 && n < 520; k++) {
      const x = rand(-10, 40), z = rand(-10, 34), y = L.height(x, z), near = L.near(x, z);
      if (near.d < 0.75 || y > (near.p?.[2] ?? 99) || near.d > 8 || Math.abs(x - 20.5) < 2.4 || L.sea(x, z) > 0.2) continue; n++;
      if (z < 25) ferns.push({ p: [x, y, z], s: rand(0.5, 1.1), r: [0, rand(0, 6), 0], c: pick(['#4c9c3c', '#7cb048', '#347c34', '#a0a844']) });
      else rocks.push({ p: [x, y, z], s: [rand(0.2, 0.7), rand(0.3, 1.1), rand(0.2, 0.7)], r: [rand(-0.3, 0.3), rand(0, 6), rand(-0.3, 0.3)], c: pick(['#dcd8c8', '#bcb8a8', '#eee9da']) });
    }
    for (const c of kit.lv.cells.values()) if (c.mat === 'leaf') for (let i = 0; i < 4; i++) fallen.push({ p: [c.x + r(), c.h[0] + 0.02 + r() * 0.02, c.z + r()], r: [rand(-0.2, 0.2), rand(0, 6), rand(-0.2, 0.2)], s: rand(0.6, 1.1), c: pick(['#c8782c', '#e0a840', '#98582c', '#a8943c']) });
    const two = () => vmat({ side: THREE.DoubleSide });
    G.add(many(mergeGeometries(bole), two(), boles, true));
    G.add(many(limb('#6c5440', [0, -0.5, 0], [0, 0.5, 0], 0.095, 0.06, 6), vmat(), stems));
    G.add(many(mergeGeometries(leaves), two(), clumps), many(vine, two(), vines));
    const frond = mergeGeometries(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU; return flat('#ffffff', [[0, 0, 0], [Math.cos(a - 0.3) * 0.35, 0.34, Math.sin(a - 0.3) * 0.35], [Math.cos(a) * 0.7, 0.16, Math.sin(a) * 0.7], [0, 0, 0], [Math.cos(a) * 0.7, 0.16, Math.sin(a) * 0.7], [Math.cos(a + 0.3) * 0.35, 0.34, Math.sin(a + 0.3) * 0.35]]); }));
    G.add(many(frond, two(), ferns));
    G.add(many(tint(new THREE.ConeGeometry(0.8, 1.5, 5), '#ffffff'), vmat({ flatShading: true }), rocks, true));
    G.add(many(flat('#ffffff', [[-0.14, 0, 0], [0, 0.02, 0.07], [0.14, 0, 0], [0.14, 0, 0], [0, 0.02, -0.07], [-0.14, 0, 0]]), two(), fallen));
    // 木の間の雨の霧。道の奥にだけ漂わせる
    const spots = [];
    for (let k = 0; k < 6000 && spots.length < 90; k++) {
      const x = rand(-12, 30), z = rand(-12, 24), d = L.near(x, z).d;
      if (d < 3 || !clear(x, z, L.height(x, z) + 2.6)) continue;
      spots.push({ x, z, y: L.height(x, z) + rand(0.5, 1.6), s: rand(2.2, 4), k: r() * 9 });
    }
    const mist = puffs(spots.length, { soft: 0.05, rim: '#c8dcdc' }); mist.color.copy(lin('#c4d8d8')); G.add(mist.o);
    anim.push((t) => { mist.o.visible = U.night < 0.9; spots.forEach((q, i) => mist.set(i, q.x + Math.sin(t * 0.2 + q.k) * 0.8, q.y, q.z, q.s, (0.05 + 0.22 * U.rain) * (1 - U.night))); mist.done(); });
  }

  // 崖の尖った石灰岩。川の手前は低く、奥は高い
  {
    const list = [], river = kit.lv.sheets.find((q) => q.skin === 'river');
    for (let k = 0; k < 3000 && list.length < 150; k++) {
      const p = pick(river.pts), a = rand(0, TAU), d = rand(1.9, 3.8), x = p[0] + Math.cos(a) * d, z = p[2] + Math.sin(a) * d, near = L.near(x, z);
      if (near.d < 1.5 || (x > 16 && z > 36)) continue;
      const front = x + z > p[0] + p[2], y = L.height(x, z), h = front ? rand(0.3, 0.7) : rand(0.6, 2);
      list.push({ p: [x, y + h * 0.3, z], s: [rand(0.55, 1), h, rand(0.55, 1)], r: [rand(-0.15, 0.15), rand(0, 6), rand(-0.15, 0.15)], c: pick(['#eeeadc', '#cfcbbb', '#b4b0a2', '#dedac8']) });
    }
    G.add(many(tint(new THREE.CylinderGeometry(0.12, 0.66, 1.2, 5), '#ffffff'), vmat({ flatShading: true }), list, true));
  }

  // 浜の潮だまり、流木、巣穴の砂山。月夜には潮だまりが青く光る
  {
    const pool = new THREE.MeshStandardMaterial({ color: '#3ca8c0', roughness: 0.1, metalness: 0.3, emissive: lin('#1080c0'), emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
    const disc = new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2), pools = [[26, 38.4, 1.1, 0.8], [38, 37.6, 1.3, 0.9], [27.2, 43.8, 0.9, 0.7], [32.6, 44.6, 1.2, 0.6], [39, 43.4, 0.7, 1], [31.4, 36.9, 0.7, 0.5], [33.2, 52.4, 0.8, 0.6], [30.8, 56.6, 0.6, 0.9]];
    G.add(many(disc, pool, pools.map(([x, z, a, b]) => ({ p: [x, 0.012, z], s: [a, 1, b], r: [0, x, 0] }))));
    const rims = [], logs = [];
    for (const [x, z, a, b] of pools) for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, c = Math.cos(x), n = Math.sin(x), px = Math.cos(t) * a, pz = Math.sin(t) * b; rims.push({ p: [x + px * c + pz * n, 0.02, z - px * n + pz * c], s: rand(0.07, 0.15), r: [rand(0, 3), rand(0, 3), 0], c: pick(['#e8e0c8', '#b8a888', '#d8c8a0']) }); }
    G.add(many(tint(new THREE.IcosahedronGeometry(1, 0), '#ffffff'), vmat({ flatShading: true }), rims));
    for (const [x, z, a, len] of [[24.6, 41.2, 1.5, 1.8], [35.5, 36.4, 0.3, 2.4], [39.4, 46.5, 1.2, 1.6], [30.4, 52.4, 1.4, 1.4]]) { logs.push(pole('#b09878', [x, 0.13, z], 0.11, 0.16, len, [Math.PI / 2, 0, a]), pole('#b09878', [x + 0.2, 0.3, z], 0.04, 0.07, 0.6, [0.5, 0, -0.7])); }
    G.add(mesh(logs));
    anim.push((t) => { pool.emissiveIntensity = U.night * (0.45 + 0.15 * Math.sin(t * 2)); });
  }

  // 浜: ヤシ、流木、貝
  {
    const palm = (x, z, h, lean) => {
      const y = L.height(x, z), list = [];
      for (let i = 0; i < 7; i++) list.push(pole(i & 1 ? '#a8845c' : '#96744c', [x + lean * (i / 7) ** 2, y + (i + 0.5) * h / 7, z], 0.13, 0.17, h / 7 + 0.04, [0, 0, -lean * i * 0.04], 7));
      const tx = x + lean, ty = y + h;
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; list.push(ball(i & 1 ? '#2c8c4c' : '#48a854', [tx + Math.cos(a) * 0.9, ty - 0.1, z + Math.sin(a) * 0.9], [1.05, 0.05, 0.28], [0, -a, -0.34], 8, 4)); }
      for (let i = 0; i < 3; i++) list.push(ball('#785028', [tx + Math.cos(i * 2.1) * 0.22, ty - 0.25, z + Math.sin(i * 2.1) * 0.22], [0.17, 0.2, 0.17]));
      G.add(mesh(list));
    };
    palm(25, 33.6, 3.6, 0.9); palm(22.6, 46.8, 2.6, -0.8); palm(28.4, 50, 3, -0.6); palm(33.5, 33.4, 3.2, 1.1); palm(39, 33.8, 2.8, 0.6);
    const shells = []; for (let i = 0; i < 240; i++) { const x = rand(23, 42), z = rand(34, 59); if (L.sea(x, z) > 0.1 || L.near(x, z).d < 0.8) continue; shells.push({ p: [x, L.height(x, z) + 0.04, z], s: rand(0.5, 1.3), r: [rand(-0.4, 0.4), rand(0, 6), 0], c: pick(['#fff4e8', '#f4b8a0', '#d8c8f0', '#f8e0a0']) }); }
    G.add(many(put(tint(new THREE.SphereGeometry(0.11, 8, 4, 0, TAU, 0, Math.PI / 2), '#ffffff'), [0, 0, 0], null, [1, 0.6, 0.8]), vmat(), shells));
  }

  // 道ごとの高さと向きに沿って歩く群れ
  const geo = crab(false), flowOf = (x, z) => {
    let best = 1e9, v = [0, 1];
    for (let i = 0; i + 1 < ROUTE.length; i++) { const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1], vx = bx - ax, vz = bz - az, len = Math.hypot(vx, vz), q = clamp(((x - ax) * vx + (z - az) * vz) / (len * len)), d = Math.hypot(x - ax - vx * q, z - az - vz * q); if (d < best) { best = d; v = [vx / len, vz / len]; } }
    return v;
  };
  const walker = (x, y, z, x2, y2, z2, v, s) => ({ p: [x, y, z], r: [0, Math.atan2(v[0], v[1]) + Math.PI / 2 + rand(-0.35, 0.35), 0], s, c: pick(REDS), f: [x2, y2, z2, rand(0.16, 0.34)], seed: [r(), r()] });
  {
    const list = [];
    const on = (x, y, z, hgt) => {
      const v = flowOf(x, z), len = rand(0.7, 1.5); let dx = v[0] * len + rand(-0.15, 0.15), dz = v[1] * len + rand(-0.15, 0.15);
      const a = hgt(x - dx / 2, z - dz / 2), b = hgt(x + dx / 2, z + dz / 2); if (a === null || b === null || Math.abs(b - a) > 1.2) { dx *= 0.15; dz *= 0.15; }
      list.push(walker(x, y, z, dx, a === null || b === null ? 0 : Math.abs(b - a) > 1.2 ? 0 : b - a, dz, v, rand(0.95, 1.3)));
    };
    for (const c of kit.lv.cells.values()) { const sand = c.mat === 'sweets' || c.mat === 'fair', n = sand ? (r() < 0.75 ? 1 : 2) : 2; for (let i = 0; i < n; i++) { const x = c.x + rand(0.12, 0.88), z = c.z + rand(0.12, 0.88); on(x, L.road(x, z, c.h[0]) ?? c.h[0], z, (a, b) => L.road(a, b, c.h[0])); } }
    for (const s of kit.lv.sheets) {
      const n = s.skin === 'bridge' ? 70 : 300;
      for (let i = 0; i < n; i++) {
        const u = Math.floor(r() * s.nu), v = Math.floor(r() * s.nv), at = (a, b) => s.pts[b * (s.nu + 1) + a], k = r(), l = r();
        const mix = [0, 1, 2].map((j) => (at(u, v)[j] * (1 - k) + at(u + 1, v)[j] * k) * (1 - l) + (at(u, v + 1)[j] * (1 - k) + at(u + 1, v + 1)[j] * k) * l);
        const a = at(u, v), b = at(u + 1, v), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(d[0], d[2]) || 1, len = 0.8;
        list.push(walker(mix[0], mix[1] + 0.01, mix[2], d[0] / m * len, d[1] / m * len, d[2] / m * len, [d[0] / m, d[2] / m], rand(0.9, 1.15)));
      }
    }
    for (let k = 0; k < 16000 && list.length < 2150; k++) {
      const x = rand(-4, 42), z = rand(-4, 58), near = L.near(x, z), y = L.height(x, z);
      if (near.d < 0.8 || near.d > 4.5 || L.sea(x, z) > 0.15 || r() < (near.d - 1.5) * 0.25 || Math.abs(x - 20.5) < 1.9) continue;
      on(x, y, z, (a, b) => L.height(a, b));
    }
    // 道の切り通しを横切る列
    for (let i = 0; i < 110; i++) { const x = rand(18.9, 22.1), z = rand(14.6, 20); list.push(walker(x, 7.39, z, 1.2, 0, 0, [1, 0], rand(0.9, 1.15))); }
    G.add(herd(geo, herdMat(), list));
  }

  // 夜明け: 海から森へ帰る小さな子ガニの赤い帯
  {
    const way = [[34, 61], [34.5, 55], [36, 50], [36, 45], [30, 41], [20, 41], [18, 35], [22, 29.5], [28, 25], [28, 18], [15, 18], [2, 18], [2, 10], [8, 10], [8, 2], [0, 1], [-7, -4]];
    const curve = new THREE.CatmullRomCurve3(way.map(([x, z]) => V3(x, 0, z)), false, 'centripetal'), total = curve.getLength(), list = [];
    const at = (x, z) => L.road(x, z) ?? Math.max(-0.45, L.height(x, z));
    const tiny = mergeGeometries([legged(put(tint(new THREE.OctahedronGeometry(1), '#ffffff'), [0, 0.04, 0], null, [0.08, 0.045, 0.07]), 1)]);
    for (let i = 0; i < 3600; i++) {
      const u = r(), p = curve.getPointAt(u), t = curve.getTangentAt(u), w = rand(-1, 1) ** 3 * 1.8 + rand(-0.35, 0.35), x = p.x - t.z * w, z = p.z + t.x * w, y = at(x, z);
      const len = -0.9, b = at(x + t.x * len / 2, z + t.z * len / 2), a = at(x - t.x * len / 2, z - t.z * len / 2), dy = Math.abs(b - a) > 1 ? 0 : b - a;
      list.push({ p: [x, y + 0.012, z], r: [0, r() * 6, 0], s: rand(0.7, 1.15), c: pick(['#ff2818', '#f01c10', '#ff4020']), f: [t.x * len, dy, t.z * len, rand(0.25, 0.5)], seed: [r(), u * total / total * 0.75 + r() * 0.25] });
    }
    G.add(herd(tiny, herdMat(true), list));
  }

  // 玉の近くの大きいカニ。玉が寄るとはさみを上げ、横歩きで道を空ける
  {
    const n = 14, herds = bigCrabs(n); G.add(herds.o);
    const blob = new THREE.InstancedMesh(new THREE.CircleGeometry(0.34, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#200400', transparent: true, opacity: 0.32, depthWrite: false }), n); blob.userData.fx = true; blob.frustumCulled = false; G.add(blob);
    const list = Array.from({ length: n }, (_, i) => ({ x: 0, z: -99, y: null, a: i * 2.399, k: rand(0.92, 1.18), ph: r() * 9, raise: 0, ry: 0 }));
    const spot = (q, b, v) => {
      for (let j = 0; j < 8; j++) {
        const a = q.a + j * 1.7, d = 1 + (j % 4) * 0.4, x = b.x + v[0] * 0.8 + Math.cos(a) * d, z = b.z + v[1] * 0.8 + Math.sin(a) * d, y = L.road(x, z, b.y - 0.3);
        if (y !== null && Math.hypot(x - b.x, z - b.z) > 1 && !list.some((o) => o !== q && o.y !== null && Math.hypot(o.x - x, o.z - z) < 0.62)) { q.x = x; q.z = z; q.y = y; return; }
      }
      q.y = null;
    };
    let last = -1;
    anim.push((t, w) => {
      const b = w.ball, dt = clamp(t - last, 0, 0.05), v = flowOf(b.x, b.z); last = t;
      list.forEach((q, i) => {
        if (q.y === null || Math.hypot(q.x - b.x, q.z - b.z) > 3.4 || Math.abs(q.y - b.y + 0.3) > 1.4) spot(q, b, v);
        let show = q.y !== null && U.wake > (i / n) * 0.9 && !b.dead, step = 0, s = 0;
        if (show) {
          const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz) || 1e-3, near = clamp((1.9 - d) / 0.7);
          // 道の向きに横歩き。玉が近いときは外へ退く
          let mx = v[0] * 0.3 * Math.sin(t * 0.7 + q.ph), mz = v[1] * 0.3 * Math.sin(t * 0.7 + q.ph);
          if (d < 1.25) { mx += dx / d * (1.25 - d) * 9; mz += dz / d * (1.25 - d) * 9; }
          for (const o of list) if (o !== q && o.y !== null) { const ex = q.x - o.x, ez = q.z - o.z, e = Math.hypot(ex, ez); if (e < 0.6 && e > 1e-3) { mx += ex / e * (0.6 - e) * 3; mz += ez / e * (0.6 - e) * 3; } }
          const y = L.road(q.x + mx * dt, q.z + mz * dt, q.y);
          if (y !== null) { q.x += mx * dt; q.z += mz * dt; q.y = y; }
          if (d < 0.8) { q.x = b.x + dx / d * 0.8; q.z = b.z + dz / d * 0.8; }
          q.raise += (near - q.raise) * Math.min(1, dt * 8); q.ph += dt * (4 + Math.hypot(mx, mz) * 12);
          // 顔は手前寄り。玉が近いと玉を見る
          const face = near > 0.3 ? Math.atan2(-dx, -dz) * 0.55 + (Math.PI / 4) * 0.45 : Math.PI / 4 + Math.sin(q.a * 7) * 0.45;
          q.ry += Math.atan2(Math.sin(face - q.ry), Math.cos(face - q.ry)) * Math.min(1, dt * 6);
          s = q.k; step = q.ph;
        }
        herds.set(i, q.x, show ? q.y + 0.01 : -99, q.z, q.ry, s, q.raise, step);
        dummy.position.set(q.x, show ? q.y + 0.015 : -99, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); blob.setMatrixAt(i, dummy.matrix);
      });
      herds.done(); blob.instanceMatrix.needsUpdate = true;
    });
  }

  // 遊び: 葉っぱの傘、実を抱えたヤシガニ、貝を試すヤドカリ
  {
    const fine = crab(true).deleteAttribute('aLeg'), big = (hex, x, y, z, s, ry) => { const o = new THREE.Mesh(fine, vmat({ color: hex, roughness: 0.4 })); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; o.castShadow = true; G.add(o); return o; };
    // 1 匹目。落ち葉を持ち上げて顔を出し、葉を傘にする
    const first = bigCrabs(1, 1.6), half = (k, hex) => flat(hex, Array.from({ length: 8 }, (_, i) => { const at = (j) => { const u = j / 8; return [u - 0.5, 0.02 - (u - 0.5) ** 2 * 0.2, k * Math.sin(u ** 0.8 * Math.PI) * 0.36]; }; return [[i / 8 - 0.5, 0.05 - (i / 8 - 0.5) ** 2 * 0.3, 0], at(i), at(i + 1), [i / 8 - 0.5, 0.05 - (i / 8 - 0.5) ** 2 * 0.3, 0], at(i + 1), [(i + 1) / 8 - 0.5, 0.05 - ((i + 1) / 8 - 0.5) ** 2 * 0.3, 0]]; }).flat()), leafU = mesh([half(1, '#d89838'), half(-1, '#c07c28'), limb('#8c5c28', [-0.5, -0.02, 0], [0.5, 0, 0], 0.016, 0.006, 4), pole('#8c5c28', [0, -0.18, 0], 0.02, 0.02, 0.4)], vmat({ side: THREE.DoubleSide })); G.add(leafU, first.o);
    anim.push((t) => { const k = ease(0.02, 0.35, U.wake), up = Math.max(ease(0.2, 1.2, t), k); first.set(0, 4.6, 10.6 + up * 0.42 + Math.abs(Math.sin(t * 3)) * 0.03, 1.0, 0.72 + Math.sin(t * 1.3) * 0.06, 2.1, ease(1.3, 1.9, t) * (1 - ease(3.2, 4, t)), t * 2); first.done(); leafU.position.set(4.6, 11.32 + up * 0.85, 0.82); leafU.rotation.set(0.15, 0.4, Math.sin(t * 2) * 0.05 * k + (1 - k) * 0.1); });
    const robber = big('#6c4cb0', 24.4, L.height(24.4, 30.2) + 0.05, 30.2, 3.2, 0.9), nut = mesh([ball('#8c5c30', [0, 0, 0], [0.34, 0.38, 0.34], null, 14, 10)]); nut.position.set(robber.position.x + 0.55, robber.position.y + 0.45, 30.6); G.add(nut);
    anim.push((t) => { nut.rotation.z = Math.sin(t * 2.3) * 0.25; robber.rotation.z = Math.sin(t * 2.3) * 0.06; });
    const hermit = big('#f07830', 33.4, 0.02, 37.1, 1.5, 0.4), home = mesh([put(tint(new THREE.ConeGeometry(0.28, 0.55, 12), '#f8e4c8'), [0, 0.12, 0], [-1, 0, 0]), ball('#e8a890', [0, 0.02, 0.14], [0.22, 0.18, 0.18])]), spare = mesh([put(tint(new THREE.ConeGeometry(0.36, 0.7, 12), '#c8b0f0'), [0, 0.18, 0], [-1.2, 0, 0.4])]);
    G.add(home); spare.position.set(34.2, 0, 36.6); G.add(spare);
    anim.push((t) => { const k = Math.max(0, Math.sin(t * 1.1)); hermit.position.x = 33.4 + k * 0.4; home.position.set(hermit.position.x - 0.05, 0.14 + k * 0.1, 36.98); });
  }

  // 雨。玉のまわりにだけ降らせる
  {
    const drops = Array.from({ length: 260 }, () => ({ x: rand(-9, 9), z: rand(-9, 9), y: r() }));
    const m = new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.6, depthWrite: false });
    const o = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 3, 1, true), m, drops.length); o.userData.fx = true; o.frustumCulled = false; G.add(o);
    const rm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.1, 0.13, 10).rotateX(-Math.PI / 2), rm, 60); rings.userData.fx = true; rings.frustumCulled = false; G.add(rings);
    anim.push((t, w) => {
      const b = w.ball, k = U.rain; o.visible = rings.visible = k > 0.02; if (!o.visible) return;
      o.count = Math.round(drops.length * k);
      drops.forEach((d, i) => { dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.position.set(b.x + d.x, b.y + 6 - ((d.y + t * 1.5) % 1) * 8, b.z + d.z); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); });
      for (let i = 0; i < 60; i++) { const d = drops[i], u = (t * 1.9 + d.y * 7) % 1, x = b.x + d.x * 0.45 + Math.floor(t * 1.9 + d.y * 7) % 3 * 0.7, z = b.z + d.z * 0.45, y = L.road(x, z, b.y - 0.3); dummy.position.set(x, y === null ? -99 : y + 0.04, z); dummy.scale.setScalar(0.3 + u * 1.6); dummy.updateMatrix(); rings.setMatrixAt(i, dummy.matrix); }
      o.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    });
  }
}

// ───── 動く物
const mover = {
  bump(m) {
    const g = new THREE.Group();
    g.add(m.skin === 'coco' ? mesh([ball('#7c5028', [0, 0.3, 0], [0.36, 0.33, 0.36], null, 16, 12), ball('#3c2410', [0.09, 0.57, 0.16], [0.05, 0.03, 0.05]), ball('#3c2410', [-0.06, 0.58, 0.14], [0.05, 0.03, 0.05]), ball('#3c2410', [0.04, 0.6, 0.02], [0.05, 0.03, 0.05])])
      : mesh([rock('#d8d4c4', [0, 0.22, 0], [0.4, 0.36, 0.38], [0.3, 0.8, 0]), rock('#f0ecdc', [0.12, 0.4, 0.05], [0.2, 0.2, 0.2])], vmat({ flatShading: true })));
    g.position.set(m.x, m.y, m.z); return g;
  },
  striker(m) {
    const g = new THREE.Group(), list = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; list.push(rock(i & 1 ? '#78746c' : '#948e82', [Math.cos(a) * 0.95, 0.05, Math.sin(a) * 0.95], [0.28, 0.2 + (i % 3) * 0.07, 0.28], [a, a * 2, 0])); }
    list.push(pole('#0c2c44', [0, 0.012, 0], 0.72, 0.72, 0.02, null, 28));
    g.add(mesh(list, vmat({ flatShading: true })));
    const foam = puffs(46, { soft: 0.7 }), body = puffs(230, { soft: 0.5 }), mist = puffs(60, { soft: 0.02 }), spray = puffs(420, { add: true, soft: 0.6 });
    for (const q of [foam, mist, body, spray]) g.add(q.o);
    foam.color.set('#ffffff').multiplyScalar(1.25); body.color.copy(lin('#d0ecff')); mist.color.copy(lin('#a8c8f0')); spray.color.set('#c8ecff').multiplyScalar(1.4);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.6 })); ring.userData.fx = true; g.add(ring);
    const flung = bigCrabs(5); g.add(flung.o);
    // 水の筋。傘のように開いて落ちると水柱に読める
    const N = 340, sp = new Float32Array(N * 6), sc = new Float32Array(N * 6), sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    const strands = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    strands.userData.fx = true; strands.frustumCulled = false; g.add(strands);
    const h = (i, k) => (i * k) % 1;
    state.anim.push((t, w) => {
      const a = m.hit > 0 ? w.t - m.hit : 99, k = ease(0, 0.22, a) * (1 - ease(1.7, 3, a)), puff = Math.max(0, Math.sin(t * 1.7)) ** 6;
      const H = k > 0.01 ? 1 + 7.5 * k : 0.3 + puff * 1.6, on = Math.max(k, puff * 0.5);
      // 風は画面の右奥へ。上ほど流される
      const wx = (u) => u * u * H * 0.14, wz = (u) => -u * u * H * 0.3;
      for (let i = 0; i < 46; i++) { const q = i * 2.399, u = (h(i, 0.618) + t * 1.6) % 1, d = 0.2 + h(i, 0.37) * (0.55 + k * 0.7) + u * 0.25; foam.set(i, Math.cos(q) * d, 0.1 + Math.sin(u * Math.PI) * (0.2 + k * 0.9) * h(i, 0.73), Math.sin(q) * d, (0.35 + h(i, 0.29) * 0.4) * (0.7 + k * 0.8), (0.45 + 0.5 * on) * (1 - u * 0.4)); }
      for (let i = 0; i < 230; i++) {
        const streak = i >= 170, u = (h(i, 0.618) + t * (streak ? 2.4 : 1.25)) % 1, q = i * 2.399 + Math.sin(t * 3 + i) * 0.4, wide = 0.95 - 0.5 * Math.sin(u * Math.PI) + u ** 3 * 1.9, d = Math.sqrt(h(i, 0.37)) * wide * (0.4 + 0.6 * on);
        body.set(i, Math.cos(q) * d + wx(u), u * H + Math.sin(i + t * 9) * 0.12, Math.sin(q) * d + wz(u), (streak ? 0.45 : 1.45 - u * 0.95 + h(i, 0.53) * 0.6) * (0.3 + 0.7 * on), (on > 0.02 ? (streak ? 1 : 0.68) - u * u * 0.55 : 0));
      }
      // 頂上から細かいしぶきが割れて落ちる
      for (let i = 0; i < 420; i++) {
        const u = (h(i, 0.618) + t * (0.55 + h(i, 0.17) * 0.3)) % 1, q = i * 2.399, edge = i % 3 === 0;
        if (edge) { const v = (h(i, 0.43) + t * 1.1) % 1, side = 0.85 - 0.35 * Math.sin(v * Math.PI) + v ** 3 * 2; spray.set(i, wx(v) + side * 0.75 + Math.sin(i) * 0.12, v * H, wz(v) + side * 0.7 + Math.cos(i * 3) * 0.12, 0.13 + h(i, 0.29) * 0.13, on * 0.9); continue; }
        const out = u * (0.6 + h(i, 0.37) * 2.2) * (0.4 + k);
        spray.set(i, Math.cos(q) * out + wx(1) + u * u * 1.2, H - 0.3 + u * (1.8 + h(i, 0.73) * 1.4) * k - u * u * (3.5 + H * 0.35), Math.sin(q) * out + wz(1) - u * u * 2.4, 0.1 + h(i, 0.29) * 0.18, on * (1 - u) * 0.95);
      }
      const late = ease(0.25, 0.7, a) * (1 - ease(2.4, 4.6, a));
      for (let i = 0; i < 60; i++) { const u = (h(i, 0.618) + t * 0.22) % 1, q = i * 2.399, d = 0.5 + h(i, 0.37) * 1.6 + u * 1.5; mist.set(i, Math.cos(q) * d + wx(1) * (0.6 + u), H * (0.62 + h(i, 0.73) * 0.42) - u * 1.4, Math.sin(q) * d + wz(1) * (0.6 + u), 1.2 + u * 2.4, late * 0.34 * (1 - u)); }
      foam.done(); body.done(); spray.done(); mist.done();
      for (let i = 0; i < N; i++) {
        const q = i * 2.399, up = i % 4 === 0, u = (h(i, 0.618) + t * (up ? 1.9 : 0.8 + h(i, 0.17) * 0.35)) % 1, R = 1 + h(i, 0.37) * 2.4, V = H * (0.2 + h(i, 0.73) * 0.22);
        for (let j = 0; j < 2; j++) {
          const v = Math.max(0, u - j * (up ? 0.09 : 0.055)), side = up ? 0.4 + h(i, 0.29) * 0.45 : 0.3 + v * R;
          sp.set([Math.cos(q) * side + wx(up ? v : 1) + (up ? 0 : v * v), up ? v * H : H * 0.95 + v * V * 3 - v * v * (V * 3 + H * 0.55), Math.sin(q) * side + wz(up ? v : 1) - (up ? 0 : v * v * 1.4)], i * 6 + j * 3);
          const c = k * (j ? 0.05 : 0.95) * (1 - u * 0.7); sc.set([c * 0.75, c * 0.92, c], i * 6 + j * 3);
        }
      }
      sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true; strands.visible = k > 0.02;
      // カニも数匹いっしょに飛ぶ。足から降りて、歩いて残る
      for (let i = 0; i < 5; i++) {
        const q = 2.2 + i * 1.35, T = 1.5 + i * 0.14, v = clamp(a / T), fly = a < T, land = [Math.cos(q) * 1.9, Math.sin(q) * 1.6];
        const x = land[0] * v + wx(0.6) * Math.sin(v * Math.PI) * 0.5 + Math.cos(q) * Math.sin(v * Math.PI) * 0.6, z = land[1] * v + wz(0.6) * Math.sin(v * Math.PI) * 0.5 + Math.sin(q) * Math.sin(v * Math.PI) * 0.6, y = 0.05 + Math.sin(v * Math.PI) * (2.6 + i * 1.05);
        flung.set(i, m.hit > 0 ? x : 0, m.hit > 0 ? y : -99, z, Math.PI / 4 + (fly ? v * TAU * (i & 1 ? 1 : -1) : 0), 1.7, fly ? 1 : Math.max(0, 1 - (a - T)), t * (fly ? 14 : 5) + i, 0, fly ? Math.sin(v * TAU) * 0.6 : 0);
      }
      flung.done();
      const u = (t * 0.9) % 1; ring.position.y = 0.1 + u * 0.3; ring.scale.setScalar(0.6 + u * (0.8 + k));
    });
    g.position.set(m.x, m.y, m.z); return g;
  },
  slider(m) {
    const g = new THREE.Group(), o = new THREE.Group();
    const shell = [put(tint(new THREE.ConeGeometry(0.36, 0.72, 9), '#8c6cc8'), [0, 0.44, -0.08], [-0.75, 0, 0]), ball('#a888e0', [0, 0.26, 0.06], [0.3, 0.26, 0.28], null, 10, 7)];
    for (const k of [0.16, 0.34]) shell.push(put(tint(new THREE.TorusGeometry(0.3 - k * 0.55, 0.035, 5, 14), '#f4e8ff'), [0, 0.3 + k, 0.02 - k * 0.55], [Math.PI / 2 - 0.75, 0, 0]));
    for (const s of [-1, 1]) { shell.push(ball('#f88830', [s * 0.17, 0.13, 0.34], [0.09, 0.08, 0.14], [0, s * -0.4, 0]), pole('#f88830', [s * 0.07, 0.33, 0.33], 0.02, 0.02, 0.2), ball('#101014', [s * 0.07, 0.45, 0.33], [0.045, 0.045, 0.045])); for (let i = 0; i < 2; i++) shell.push(pole('#e87428', [s * 0.34, 0.09, 0.14 - i * 0.2], 0.02, 0.04, 0.28, [0, 0, s * -0.9], 5)); }
    o.add(mesh(shell, vmat({ flatShading: true, roughness: 0.4 }))); g.add(o);
    state.anim.push((t) => { g.position.set(m.px, m.py, m.pz); o.rotation.set(0, m.vz < 0 ? Math.PI : 0, Math.sin(t * 9) * 0.08); });
    return g;
  },
  tray(m) {
    const g = new THREE.Group(), list = [];
    for (let i = -3; i <= 3; i++) list.push(pole(i & 1 ? '#a07c54' : '#b89468', [i * m.hw / 3.5, -0.14, 0], m.hw / 7, m.hw / 7.4, m.hd * 2 - 0.04 - Math.abs(i) * 0.04, [Math.PI / 2, 0, 0], 10));
    for (const s of [-1, 1]) list.push(block('#e0c090', [0, -0.02, s * m.hd * 0.7], [m.hw * 1.9, 0.05, 0.12]));
    for (const s of [-1, 1]) list.push(pole('#8c6c48', [s * m.hw, 0.12, 0], 0.1, 0.11, m.hd * 1.7, [Math.PI / 2, 0, 0]));
    g.add(mesh(list));
    state.anim.push((t) => { g.position.set(m.px, m.py + Math.sin(t * 2) * 0.015, m.pz); });
    return g;
  },
};

// ───── 空と時間
const SKY = {
  top: ['#6cb4e8', '#5c7488', '#4c3c7c', '#0a1438', '#6c80c8'], mid: ['#bcdcec', '#90a4ac', '#e8785c', '#183060', '#f4a8a0'], low: ['#f8e8c4', '#b8c4c0', '#ffc868', '#2c5480', '#ffe0a0'],
  haze: ['#dce4d4', '#9cb0b0', '#c87868', '#142850', '#f0b4a0'], near: [15, 10, 13, 12, 14], far: [34, 28, 30, 30, 32],
  sun: ['#fff0c8', '#c8dcf0', '#ffa060', '#7c9cff', '#ffc890'], power: [3, 1.7, 2.2, 0.8, 2.4], env: [0.85, 0.7, 0.55, 0.25, 0.75], bloom: [0.25, 0.3, 0.45, 0.75, 0.5],
};
const A = new THREE.Color(), B = new THREE.Color();
const mixCol = (l, ph) => { const i = Math.min(3, Math.floor(ph)), k = ph - i; return A.set(l[i]).lerp(B.set(l[i + 1]), k); };
const mixNum = (l, ph) => { const i = Math.min(3, Math.floor(ph)), k = ph - i; return l[i] + (l[i + 1] - l[i]) * k; };
function sky(g, W, H, ph) {
  const grd = g.createLinearGradient(0, 0, 0, H);
  ['top', 'mid', 'low'].forEach((k, i) => grd.addColorStop(i * 0.5, '#' + mixCol(SKY[k], ph).getHexString()));
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const night = ease(2.3, 2.9, ph) * (1 - ease(3.4, 3.9, ph)), r = rng(5);
  if (night > 0) {
    g.globalAlpha = night; g.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) { g.beginPath(); g.arc(r() * W, r() * H * 0.55, r() * 1.4 + 0.4, 0, TAU); g.fill(); }
    // 下弦の月。左半分が光る
    const x = W * 0.8, y = H * 0.1, R = Math.min(W, H) * 0.06;
    g.fillStyle = '#fff6cc'; g.beginPath(); g.arc(x, y, R, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
  if (ph > 3.5) { const k = ease(3.5, 4, ph), x = W * 0.2, y = H * 0.2, s = g.createRadialGradient(x, y, 4, x, y, H * 0.3); s.addColorStop(0, `rgba(255,240,190,${k})`); s.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H); }
}

export default {
  ground: -2.2, dust: [0.15, 2, '#fff4d8'],
  floor: {
    main: ['#d8d4c4', '#ccc8b8'], leaf: ['#b4844c', '#a87a44'], court: ['#e4e0d0', '#d8d2c0'], station: ['#8c98a4', '#828e9c'],
    sweets: ['#f8e4b4', '#f0daa6'], fair: ['#fce4c4', '#f4d8b4'], bridge: ['#e8c490', '#dcb884'], river: ['#d4d0c0', '#c8c4b4'], wall: ['#b8ac94', '#aca088'],
  },
  rail: null, trim: null, skirt: () => 1.4, thick: 0.22,
  mat(k) {
    const map = (FLOOR[k] || FLOOR.court)();
    const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: k === 'station' ? 0.3 : 0.78, side: THREE.DoubleSide });
    (state ||= { floors: [] }).floors.push(m);
    return m;
  },
  side(k) { return new THREE.MeshStandardMaterial({ color: k === 'leaf' ? '#7c5434' : k === 'sweets' || k === 'fair' ? '#c8a878' : k === 'bridge' || k === 'straw' ? '#8c6840' : '#9c968a', roughness: 0.9, map: FLOOR.court(), side: THREE.DoubleSide }); },
  sky: (g, W, H) => sky(g, W, H, 0),
  mover: (m, kit) => { if (!state || state.anim !== kit.anim) state = { anim: kit.anim, floors: state?.floors }; return mover[m.type]?.(m, kit) || null; },
  float(f, kit) {
    const r = rng(8), list = Array.from({ length: 90 }, () => ({ x: f.x + r() * f.w * 0.55, z: f.z + 1.5 + r() * (f.d - 3), y: r(), s: 0.4 + r() }));
    const m = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const o = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06), m, list.length); o.userData.fx = true; o.frustumCulled = false;
    kit.anim.push((t) => { list.forEach((q, i) => { const u = (q.y + t * 0.35) % 1; dummy.position.set(q.x, 2.6 + u * 6, q.z); dummy.rotation.set(t, i, 0); dummy.scale.setScalar(q.s * Math.sin(u * Math.PI)); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); }); o.instanceMatrix.needsUpdate = true; });
    return o;
  },
  // 通過点は、開くと色のつく白い貝の列
  check(c, i) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#fff4e4', emissive: lin('#ffb060'), emissiveIntensity: 0, roughness: 0.3 });
    const geo = new THREE.SphereGeometry(0.16, 10, 5, 0, TAU, 0, Math.PI / 2).scale(1, 0.6, 1);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const s = new THREE.Mesh(geo, m); s.position.set(c.x + 0.25 + a * (c.w - 0.5), c.h + 0.01, c.z + 0.25 + b * (c.d - 0.5)); s.castShadow = true; g.add(s); }
    (this.checks ||= [])[i] = m; return g;
  },
  // ゴールは貝を並べた輪
  goal(G) {
    const g = new THREE.Group(), r = rng(3), list = [];
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; list.push(ball(['#ffffff', '#ffc8b0', '#ffe8a0', '#d8c8ff'][i % 4], [Math.cos(a) * 1.75, 0.05, Math.sin(a) * 1.75], [0.17 + r() * 0.05, 0.09, 0.15], [0, r() * 6, 0])); }
    g.add(mesh(list, vmat({ roughness: 0.3, emissive: lin('#503820') }))); g.position.set(G.x + G.w / 2, G.h, G.z + G.d / 2); return g;
  },
  rails: () => new THREE.Group(),
  build(kit) { build(kit, this); },
  mood(t, w, e) {
    const b = w.ball, a = along(b.x, b.z), dt = e.dt ?? 0.016;
    const ph0 = w.done ? 4 : a.phase, jump = Math.abs(ph0 - U.phase) > 0.35;
    U.phase = jump ? ph0 : U.phase + (ph0 - U.phase) * Math.min(1, dt * 2);
    const ph = U.phase;
    U.t = t; U.wake = w.done ? 1 : clamp((a.s - 4) / 14);
    U.rain = ease(0.1, 0.7, ph) * (1 - ease(1.4, 1.9, ph)); U.night = ease(2.4, 3, ph) * (1 - ease(3.4, 3.9, ph));
    U.dawn = w.done ? 1 : ease(3.4, 3.95, ph);
    herdU.uT.value = t; herdU.uBall.value.set(b.x, b.y, b.z); herdU.uWake.value = U.wake * 1.001; herdU.uDawn.value = U.dawn * 1.001;
    this.checks?.forEach((m, i) => { m.emissiveIntensity = i <= w.checkIndex ? 1.4 : 0; });
    state.soil?.(ease(0.15, 0.9, ph));
    for (const m of state.floors || []) m.color.set('#ffffff').lerp(lin('#a8b8ec'), U.night);
    state.ground?.color.set('#ffffff').lerp(lin('#b4c4f0'), U.night);
    if (state.sea) state.sea.color.copy(mixCol(['#28a8c4', '#3c7c8c', '#8c5c84', '#0c2c5c', '#48a0c0'], ph));
    if (e.haze) { e.haze.color?.copy(mixCol(SKY.haze, ph)); e.haze.near = mixNum(SKY.near, ph); e.haze.far = e.haze.near + mixNum(SKY.far, ph); }
    const bg = e.scene.background, step = Math.round(ph * 12);
    if (bg?.image?.getContext && bg.userData.step !== step) { bg.userData.step = step; sky(bg.image.getContext('2d'), bg.image.width, bg.image.height, step / 12); bg.needsUpdate = true; }
    e.sun.color.copy(mixCol(SKY.sun, ph)); e.sun.intensity = mixNum(SKY.power, ph);
    e.scene.environmentIntensity = mixNum(SKY.env, ph);
    if (e.bloom) e.bloom.strength = mixNum(SKY.bloom, ph);
    // 寄り: 始まりの 1 匹目の顔。引き: 潮吹きの頂点と、ゴール
    const cam = e.camera;
    if (!this.set || cam.position.distanceTo(this.set) > 1e-3) this.dist = cam.position.length();
    // 撮影の道具(window.K)はゴールで時間を止めるので、そのときは引き切る
    this.cine = w.done ? (window.K ? 1 : Math.min(1, (this.cine || 0) + dt / 1.8)) : 0;
    const flying = !w.done && b.x > 17 && b.x < 34 && Math.abs(b.z - 41) < 4 && !b.ground && !b.dead;
    this.fly = (this.fly || 0) + ((flying ? ease(4, 6.5, b.y) : 0) - (this.fly || 0)) * Math.min(1, dt * 3);
    const g = ease(0, 1, this.cine), f = this.fly, face = (1 - ease(2.2, 3.1, w.t)) * (1 - ease(3.5, 5, Math.hypot(b.x - 1.5, b.z - 2)));
    if (g > 0.001 || f > 0.001 || face > 0.001) {
      const dir = V3(1, 0.98, 1).lerp(V3(0.5, 0.68, 1.2), g).lerp(V3(1, 0.8, 1), f).lerp(V3(0.72, 0.42, 0.9), face);
      const to = V3(-4.5 * g, 3 * g, -10 * g).lerp(V3(-5, -3, -4), f).lerp(V3(4.62 - b.x, 11.62 - b.y, 1.02 - b.z), face);
      const len = this.dist * (1 + 1.05 * g + 1.7 * f) * (1 - face) + 4.6 * face;
      cam.position.copy(dir).setLength(len).add(to); cam.lookAt(to.x, to.y, to.z); this.moved = true;
      if (e.haze) { e.haze.near += 14 * g + 34 * f; e.haze.far += 40 * g + 80 * f; }
    } else if (this.moved) { cam.position.set(1, 0.98, 1).setLength(this.dist); cam.lookAt(0, 0, 0); this.moved = false; }
    this.set = cam.position.clone();
  },
};
