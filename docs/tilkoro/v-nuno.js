// はぎれを縫い合わせる家の見た目。麻の布は日の光を通し、色の影を落とす。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = (r, a) => a[Math.floor(r() * a.length)];
// もえぎ・からし・桃・藍・生成り
const CLOTH = ['#a9c96a', '#d9a52c', '#f09c96', '#2f4f86', '#f2ead2', '#f2ead2', '#7fb6a4', '#e06a5a', '#c8b4dc'];
const PADS = [[9.4, 23.6, 0], [6.8, 23.6, 0.9]], BEAT = 1.8;
const LIDS = [[17.8, 38.2, 1.55], [15.7, 36.6, 1.45], [15.5, 33.9, 1.55], [17.2, 31.8, 1.4], [16.6, 29.2, 1.6], [14.2, 27.9, 1.45], [13.6, 25.3, 1.55]];

// ---- 絵柄 ----
const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// 四角を斜めに切り分け続けて、大きさも形も不ぞろいなはぎれにする
function pieces(r, q, out, depth = 0) {
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const w = (len(q[0], q[1]) + len(q[3], q[2])) / 2, h = (len(q[0], q[3]) + len(q[1], q[2])) / 2;
  if (depth > 1 && (Math.max(w, h) < 200 + r() * 130 || depth > 6)) return out.push(q);
  const t = 0.3 + r() * 0.4, u = clamp(t + (r() - 0.5) * 0.24, 0.22, 0.78);
  if (w > h) { const a = lerpP(q[0], q[1], t), b = lerpP(q[3], q[2], u); pieces(r, [q[0], a, b, q[3]], out, depth + 1); pieces(r, [a, q[1], q[2], b], out, depth + 1); }
  else { const a = lerpP(q[0], q[3], t), b = lerpP(q[1], q[2], u); pieces(r, [q[0], q[1], b, a], out, depth + 1); pieces(r, [a, b, q[2], q[3]], out, depth + 1); }
}
function patchwork(seed, pale = 0, fine = 1) {
  return canvasTex(1024, (g, s) => {
    const r = rng(seed), list = [];
    pieces(r, [[0, 0], [s / fine, 0], [s / fine, s / fine], [0, s / fine]], list);
    for (const q of list) q.forEach((p, i) => { q[i] = [p[0] * fine, p[1] * fine]; });
    let last = '';
    for (const q of list) {
      let c = pick(r, CLOTH); if (c === last) c = pick(r, CLOTH); last = c;
      g.fillStyle = '#' + lin(c).lerp(lin('#fff4e0'), pale).getHexString(); g.beginPath(); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fill();
      g.save(); g.clip();
      // 麻の織り目
      for (let i = 0; i < 90; i++) {
        const x = q[0][0] + (r() - 0.3) * 320, y = q[0][1] + (r() - 0.3) * 320, v = r() < 0.5;
        g.strokeStyle = r() < 0.55 ? 'rgba(255,255,245,.2)' : 'rgba(60,45,20,.12)'; g.lineWidth = 1 + r() * 2.5;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (v ? r() * 6 : 60 + r() * 120), y + (v ? 60 + r() * 120 : r() * 6)); g.stroke();
      }
      g.restore();
    }
    // 重ねた布端は透けにくい
    for (const q of list) { g.strokeStyle = 'rgba(80,45,40,.2)'; g.lineWidth = 26; g.beginPath(); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.stroke(); }
    // 麻の糸目としわ
    for (let i = 0; i < s; i += 6) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,240,.13)' : 'rgba(70,50,30,.11)'; g.fillRect(i, 0, 2, s); g.fillStyle = r() < 0.5 ? 'rgba(255,255,240,.13)' : 'rgba(70,50,30,.11)'; g.fillRect(0, i + 3, s, 2); }
    for (let i = 0; i < 34; i++) {
      const x = r() * s, y = r() * s, a = r() * TAU, n = 80 + r() * 200;
      for (const [d, col] of [[0, 'rgba(255,250,230,.16)'], [14, 'rgba(70,40,40,.13)']]) { g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 14; g.beginPath(); g.moveTo(x, y + d); g.quadraticCurveTo(x + Math.cos(a) * n / 2 + 18, y + Math.sin(a) * n / 2 + d, x + Math.cos(a) * n, y + Math.sin(a) * n + d); g.stroke(); }
    }
    // 縫い目は細く二重に
    for (const q of list) {
      const c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
      for (const [k, lw, col] of [[0, 4.5, '#4a3424'], [11, 2, 'rgba(70,45,30,.85)']]) {
        g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(k ? [13, 6] : []); g.beginPath();
        q.forEach((p, i) => { const d = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, x = p[0] + (c[0] - p[0]) / d * k, y = p[1] + (c[1] - p[1]) / d * k; g[i ? 'lineTo' : 'moveTo'](x, y); });
        g.closePath(); g.stroke();
      }
      g.setLineDash([]);
    }
  });
}
const texes = {};
const T = (k) => (texes[k] ||= k === 'quilt' ? patchwork(11) : k === 'soft' ? patchwork(11, 0.3) : k === 'sailq' ? patchwork(43, 0, 0.55) : k === 'quilt2' ? patchwork(29) : k === 'white' ? patchwork(7, 0.82) : canvasTex(512, (g, s) => {
  const r = rng(k.length * 97 + k.charCodeAt(0));
  const speck = (n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(r, cols); g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, (a + r() * b) * 0.6, r() * TAU, 0, TAU); g.fill(); } };
  if (k === 'wood') {
    for (let i = 0; i < 6; i++) {
      g.fillStyle = pick(r, ['#c89058', '#b88048', '#d09a62', '#bd8a54']); g.fillRect(0, i * s / 6, s, s / 6);
      for (let j = 0; j < 26; j++) { g.strokeStyle = 'rgba(90,50,20,.28)'; g.lineWidth = 1 + r() * 2; const y = i * s / 6 + r() * s / 6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s / 3, y + r() * 8 - 4, s * 0.66, y + r() * 8 - 4, s, y); g.stroke(); }
      g.fillStyle = 'rgba(60,30,10,.65)'; g.fillRect(0, i * s / 6, s, 3); g.fillRect(r() * s, i * s / 6, 3, s / 6);
    }
  } else if (k === 'sand') { g.fillStyle = '#d8bc8c'; g.fillRect(0, 0, s, s); speck(1600, ['#c4a474', '#e8d0a0', '#a88c60'], 1, 3); }
  else if (k === 'stone') {
    g.fillStyle = '#5c5c62'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 128) for (let x = -(y % 256) / 2; x < s; x += 170) { g.fillStyle = pick(r, ['#8e8a86', '#9c968c', '#807e80', '#a49e94']); g.beginPath(); g.roundRect(x + 5, y + 5, 160, 118, 34); g.fill(); }
    speck(900, ['rgba(40,40,40,.3)', 'rgba(240,240,230,.25)'], 1, 3);
  } else if (k === 'snow') { g.fillStyle = '#eef0f4'; g.fillRect(0, 0, s, s); speck(500, ['#dde2ee', '#ffffff', '#ccd4e6'], 2, 9); }
  else if (k === 'grass') { g.fillStyle = '#b89a48'; g.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { g.strokeStyle = pick(r, ['#8a8a34', '#d8b85a', '#a89040', '#e8cc70']); g.lineWidth = 2; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - 8 - r() * 14); g.stroke(); } }
  else if (k === 'glaze') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); speck(500, ['rgba(60,30,10,.25)', 'rgba(255,200,120,.2)'], 2, 12); }
}));

const mats = {};
const M = (k, o) => (mats[k] ||= phys(o));

// 質感の下地。R=色むら G=粗さむら B=凹凸
const DETAIL = {};
const detail = (k) => (DETAIL[k] ||= canvasTex(256, (g, s) => {
  const r = rng(k.charCodeAt(0) * 31 + k.length);
  g.fillStyle = 'rgb(160,200,128)'; g.fillRect(0, 0, s, s);
  const rgb = (a, b, c, o) => `rgba(${a | 0},${b | 0},${c | 0},${o})`;
  const dots = (n, a, b, o) => { for (let i = 0; i < n; i++) { const v = r(); g.fillStyle = rgb(70 + v * 185, 140 + r() * 115, 40 + v * 180, o); g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, a + r() * b * 0.7, r() * TAU, 0, TAU); g.fill(); } };
  dots(60, 10, 30, 0.22);
  const line = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  if (k === 'wood') {
    for (let x = 0; x < s; x += 3 + r() * 7) { const v = r(), x1 = x + r() * 10 - 5; line(x, 0, x1, s, 1 + r() * 2.5, rgb(40 + v * 200, 120 + v * 130, 40 + v * 170, 0.75)); }
    for (let i = 0; i < 5; i++) { const x = r() * s, y = r() * s; for (let q = 3; q < 14; q += 3) { g.strokeStyle = 'rgba(60,160,60,.7)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, q * 0.5, q * 1.6, 0, 0, TAU); g.stroke(); } }
  } else if (k === 'cloth') {
    for (let i = 0; i < s; i += 5) { line(i, 0, i + r() * 3, s, 2, rgb(r() < 0.5 ? 100 : 220, 220, 190, 0.45)); line(0, i, s, i + r() * 3, 2, rgb(r() < 0.5 ? 100 : 220, 230, 70, 0.45)); }
    for (let i = 0; i < 14; i++) line(r() * s, r() * s, r() * s, r() * s, 6 + r() * 10, rgb(110, 210, r() < 0.5 ? 60 : 200, 0.18));
  } else if (k === 'metal') { for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, v = r(); line(x, y, x + 4 + r() * 30, y + r() * 4 - 2, 1, rgb(80 + v * 170, 60 + v * 190, 90 + v * 90, 0.6)); } }
  else {
    dots(1500, 0.7, 2.2, 0.55);
    for (let i = 0; i < 12; i++) { let x = r() * s, y = r() * s; for (let j = 0; j < 7; j++) { const a = x + r() * 24 - 12, b = y + r() * 24 - 8; line(x, y, a, b, 1.4, 'rgba(70,240,40,.55)'); x = a; y = b; } }
  }
}, false));

// どの形にも同じ細かさで質感を貼り、角はすれて明るくする
function textured(m, k, scale = 0.45, bump = 0.035) {
  if (k === 'none') return m;
  const map = detail(k);
  m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { det: { value: map }, detScale: { value: scale }, detBump: { value: bump } });
    sh.vertexShader = 'varying vec3 vOP, vON;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vOP = position; vON = normal;
      #ifdef USE_INSTANCING
      vOP *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      #endif`);
    sh.fragmentShader = 'uniform sampler2D det; uniform float detScale, detBump; varying vec3 vOP, vON;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 bw = pow(abs(normalize(vON)), vec3(4.0)); bw /= bw.x + bw.y + bw.z;
        vec3 q = vOP * detScale;
        vec3 dt = texture2D(det, q.zy).rgb * bw.x + texture2D(det, q.xz).rgb * bw.y + texture2D(det, q.xy).rgb * bw.z;
        diffuseColor.rgb *= 0.55 + dt.r * 0.72;
        diffuseColor.rgb *= 0.78 + 0.4 * texture2D(det, q.xy * 0.17 + q.zz * 0.11).r;
        vec2 ed = min(vUv, 1.0 - vUv) / max(fwidth(vUv), vec2(1e-5));
        diffuseColor.rgb *= 1.0 + (1.0 - smoothstep(1.0, 3.5, min(ed.x, ed.y))) * (dt.r - 0.25) * 0.7;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (0.45 + dt.g * 0.75), 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float fd = dot(sx, r1);
          normal = normalize(abs(fd) * normal - sign(fd) * (dFdx(dt.b) * r1 + dFdy(dt.b) * r2) * detBump); }`);
  };
  m.customProgramCacheKey = () => 'nuno-detail';
  return m;
}
const hsl = {};
function kindOf(c, o) {
  if (o?.metalness) return 'metal';
  lin(c).getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.l > 0.82 || hsl.s < 0.22) return 'stone';
  return hsl.h > 0.04 && hsl.h < 0.13 && hsl.l < 0.62 ? 'wood' : 'cloth';
}
const flatM = (c, { kind, ...o } = {}) => { const k = kind || kindOf(c, o); return mats['c' + c + k + JSON.stringify(o)] ||= textured(phys({ color: c, roughness: 0.8, ...o }), k, k === 'cloth' ? 0.9 : 0.45); };
const fx = (m) => { m.userData.fx = true; m.castShadow = m.receiveShadow = false; return m; };
// 光を通す布
const clothMat = (k, tex, glow = 0.42, opacity = 0.94) => M(k, { color: '#ffffff', vertexColors: false, map: T(tex), emissive: lin('#ffffff'), emissiveMap: T(tex), emissiveIntensity: glow, roughness: 0.92, bumpMap: T(tex), bumpScale: 2.5, side: THREE.DoubleSide, transparent: opacity < 1, opacity });
// 石。法線を中心から外へ向け、面の角で光が割れないようにする
const pebbleGeo = () => { const q = new THREE.IcosahedronGeometry(1); q.setAttribute('normal', q.attributes.position.clone()); return q; };
const add = (g, geo, m, x = 0, y = 0, z = 0, ry = 0) => { const q = shade(new THREE.Mesh(geo, m)); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); return q; };
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const CYL = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const BALL = (r, n = 18) => new THREE.SphereGeometry(r, n, Math.max(8, n * 0.7 | 0));
const moved = (g, x, y, z) => { g.translate(x, y, z); return g; };
function scatter(geo, mat, list, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, col, rx = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (col) im.setColorAt(i, lin(col)); });
  im.castShadow = im.receiveShadow = shadow; return im;
}

// 動かないメッシュを材質ごとに 1 つへまとめる(描く回数を減らす)。userData.live の下は残す
const live = (o) => { o.userData.live = true; return o; };
function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), bins = new Map(), gone = [];
  const walk = (o) => {
    for (const q of o.children) {
      if (q.userData.live) continue;
      if (q.isMesh && !q.isInstancedMesh && !q.userData.fx) {
        const k = q.material.uuid + q.castShadow + q.receiveShadow;
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push(q); gone.push(q);
      }
      walk(q);
    }
  };
  walk(root);
  const merged = [...bins.values()].map((list) => {
    const geo = mergeGeometries(list.map((q) => { const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); return g.applyMatrix4(inv.clone().multiply(q.matrixWorld)); }));
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; return m;
  });
  // 子を持つメッシュ(頭と髪)は親ごと外れる
  for (const q of gone) q.removeFromParent();
  if (merged.length) root.add(...merged);
  return root;
}

// ---- 人 ----
function face(old) {
  return canvasTex(256, (g, s) => {
    g.fillStyle = '#f6cfa8'; g.fillRect(0, 0, s, s);
    // 球の正面は u=0.25 のあたり
    const cx = s * 0.25, cy = s * 0.5;
    g.strokeStyle = '#4a2c1c'; g.lineWidth = 5; g.lineCap = 'round';
    for (const e of [-1, 1]) { g.beginPath(); g.arc(cx + e * 17, cy - 2, 8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = 'rgba(240,110,100,.45)'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(cx + e * 28, cy + 14, 9, 7, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#a8342c'; g.beginPath(); g.arc(cx, cy + 18, 13, 0.05, Math.PI - 0.05); g.fill();
    if (old) { g.lineWidth = 2; g.strokeStyle = 'rgba(150,90,60,.6)'; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(cx + e * 28, cy - 6); g.lineTo(cx + e * 36, cy - 10); g.moveTo(cx + e * 18, cy + 20); g.lineTo(cx + e * 22, cy + 30); g.stroke(); } }
  });
}
// 顔は +x を向く。arm は手を伸ばす先の高さ
function person({ top, bottom, old, size = 1, sit = false, arm = 0.5, pull = false }) {
  const g = new THREE.Group(), skin = flatM('#f6cfa8', { kind: 'none' }), hair = flatM(old ? '#d8d4d0' : '#2a1c18'), cloth = flatM(top), low = flatM(bottom), h = sit ? 0.35 : 0.85;
  const skirt = new THREE.CylinderGeometry(0.27, sit ? 0.55 : 0.4, h, 30, 2), sp = skirt.attributes.position;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), k = 1 + 0.08 * Math.sin(Math.atan2(z, x) * 11) * (0.5 - sp.getY(i) / h); sp.setXYZ(i, x * k, sp.getY(i), z * k); }
  skirt.computeVertexNormals();
  const base = add(g, skirt, low, 0, h / 2);
  add(g, new THREE.CapsuleGeometry(0.3, 0.3, 5, 22), cloth, 0, h + 0.33);
  add(g, new THREE.TorusGeometry(0.15, 0.035, 8, 28), flatM('#f4ecd8'), 0, h + 0.73).rotation.x = Math.PI / 2;
  for (const y of [0.5, 0.33]) add(g, BALL(0.035, 10), flatM('#f4ecd8'), 0.3, h + y);
  const head = add(g, BALL(0.36, 30), M('face' + old, { map: face(old), roughness: 0.55, emissive: lin('#ffffff'), emissiveMap: face(old), emissiveIntensity: 0.1 }), 0, h + 1.05);
  head.rotation.y = Math.PI / 2; head.scale.set(0.96, 1.03, 0.98);
  const cap = add(head, new THREE.SphereGeometry(0.39, 32, 16, 0, TAU, 0, Math.PI * 0.4), hair); cap.rotation.x = -0.42;
  const back = add(head, new THREE.SphereGeometry(0.385, 32, 16, Math.PI * 0.65, Math.PI * 1.5, 0, Math.PI * 0.72), hair);
  back.rotation.y = Math.PI * 0.1;
  add(head, BALL(old ? 0.17 : 0.13, 20), hair, 0, old ? -0.05 : 0.1, -0.36);
  add(head, BALL(0.045, 12), skin, 0, -0.03, 0.355);
  for (const e of [-1, 1]) add(head, BALL(0.075, 14), skin, e * 0.36, -0.04, 0.02).scale.set(0.5, 1.1, 0.8);
  // 前髪の束
  for (let i = -2; i <= 2; i++) { const q = add(head, new THREE.CapsuleGeometry(0.038, 0.12, 3, 8), hair, i * 0.085, 0.255 - Math.abs(i) * 0.018, 0.27 - Math.abs(i) * 0.025); q.rotation.set(0.5, 0, 1.15 + i * 0.1); }
  if (!old) { for (let i = 0; i < 5; i++) add(head, BALL(0.085 - i * 0.008, 12), hair, 0, -0.14 - i * 0.11, -0.4 - i * 0.012); add(head, new THREE.TorusGeometry(0.05, 0.022, 8, 16), flatM('#e06a5a'), 0, -0.69, -0.46).rotation.x = Math.PI / 2; }
  for (const e of [-1, 1]) {
    const a = V3(0, h + 0.5, e * 0.3), b = pull ? V3(0.82, h + 0.36, e * 0.1) : V3(0.48, h + arm, e * 0.3), d = b.clone().sub(a), len = d.length(); d.normalize();
    const q = add(g, new THREE.CylinderGeometry(0.075, 0.12, len, 20), cloth, 0, 0); q.position.copy(a).addScaledVector(d, len / 2); q.quaternion.setFromUnitVectors(V3(0, 1, 0), d);
    add(g, BALL(0.12, 12), cloth, a.x, a.y, a.z);
    const cuff = add(g, new THREE.TorusGeometry(0.075, 0.028, 8, 20), flatM('#f4ecd8'), b.x, b.y, b.z); cuff.quaternion.setFromUnitVectors(V3(0, 0, 1), d);
    const hand = new THREE.Group(); hand.position.copy(b).addScaledVector(d, 0.09); hand.quaternion.setFromUnitVectors(V3(0, 1, 0), d); g.add(hand);
    add(hand, BALL(0.085, 10), skin).scale.set(0.6, 1.1, 1);
    for (let i = 0; i < 4; i++) { const f = add(hand, new THREE.CapsuleGeometry(0.02, 0.085 - Math.abs(i - 1.5) * 0.015, 3, 8), skin, 0, 0.125, -0.058 + i * 0.039); f.rotation.x = (i - 1.5) * 0.13; }
    add(hand, new THREE.CapsuleGeometry(0.025, 0.06, 3, 8), skin, 0, 0.04, -e * 0.1).rotation.x = -e * 0.8;
  }
  if (pull) braced(g, base, low, h);
  g.scale.setScalar(size); return g;
}

// 布を引く姿勢。上体を後ろへ反らし、前の足を踏んばってひざを曲げる。手は前 0.62、高さ 1.31
function braced(g, skirt, low, h) {
  g.remove(skirt);
  const upper = new THREE.Group(); upper.position.set(-0.15, h, 0); upper.rotation.z = 0.28;
  for (const q of [...g.children]) { q.position.y -= h; upper.add(q); }
  g.add(upper);
  const shoe = flatM('#3a2a24'), limb = (a, b, r0, r1) => { const d = b.clone().sub(a), q = add(g, CYL(r1, r0, d.length(), 16), low, 0, 0); q.position.copy(a).addScaledVector(d, 0.5); q.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); add(g, BALL(r1 * 1.05, 14), low, b.x, b.y, b.z); };
  add(g, BALL(0.27, 20), low, -0.15, h, 0);
  for (const [z, knee, foot] of [[0.15, [0.3, 0.52], [0.48, 0.1]], [-0.15, [0.04, 0.34], [-0.44, 0.1]]]) {
    const k = V3(knee[0], knee[1], z), f = V3(foot[0], foot[1], z * 1.15);
    limb(V3(-0.15, h, z), k, 0.17, 0.13); limb(k, f, 0.13, 0.09);
    add(g, BALL(0.11, 14), shoe, f.x + 0.07, 0.06, f.z).scale.set(1.5, 0.65, 1);
  }
}

// 足もとのぼかした影。list は [x, y, z, 半径x, 半径z]
function contact(g, list) {
  const map = canvasTex(64, (c, s) => { const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(30,16,30,.7)'); q.addColorStop(0.55, 'rgba(30,16,30,.45)'); q.addColorStop(1, 'rgba(30,16,30,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
  const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
  g.add(fx(scatter(geo, M('contact', { color: '#000', map, transparent: true, depthWrite: false, roughness: 1 }), list.map(([x, y, z, rx, rz]) => [x, y, z, rx, 1, rz, 0]), false)));
}

// 灯りの置き場所。玉に近い 4 つを点光源にする
const LAMPS = [[40.6, 2, 37], [12, 4.1, 26.4], [5.4, 4.1, 26.4], [14.6, 4.1, 20.4]];
function lamps(g, anim) {
  const lights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffb560', 0, 12, 1.5); g.add(l); return l; });
  anim.push((t, w) => {
    const b = w.ball, near = [...LAMPS].sort((p, q) => Math.hypot(p[0] - b.x, p[2] - b.z) - Math.hypot(q[0] - b.x, q[2] - b.z));
    const k = b.x > 34 ? 7 : b.x > 22 ? 4 : 15;
    lights.forEach((l, i) => { l.position.set(...near[i]); l.intensity = k * (1 + Math.sin(t * 7 + near[i][0]) * 0.05); });
  });
}

// 干した布。幅 w・高さ h で、(1,0,-1) の向きに張って手前を向く
function hanging(w, h, tex, seed, sag = 0.25) {
  const geo = new THREE.PlaneGeometry(w, h, 28, 20), p = geo.attributes.position, uv = geo.attributes.uv, r = rng(seed), off = r();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), k = (h / 2 - y) / h;
    p.setXYZ(i, x, y - sag * (1 - (2 * x / w) ** 2) * (y > 0 ? 1 : 0.5), Math.sin(x * 1.7 + seed) * 0.22 * k + Math.sin(x * 4.1) * 0.05);
    uv.setXY(i, x / 6.5 + off, y / 6.5 + off);
  }
  geo.computeVertexNormals(); return geo;
}

// はぎれの上で丸くなって眠る猫
function cat(g, anim, x, y, z) {
  const o = new THREE.Group(), fur = flatM('#e8a050', { kind: 'cloth' }), cream = flatM('#fff0d8'), line = flatM('#5a3420');
  const body = add(o, BALL(0.45, 20), fur, 0, 0.27); body.scale.set(1.15, 0.6, 0.9);
  add(o, BALL(0.25, 20), fur, 0.42, 0.3, 0.2);
  add(o, BALL(0.11, 12), cream, 0.56, 0.24, 0.33).scale.set(1, 0.7, 1);
  for (const e of [-1, 1]) { add(o, new THREE.ConeGeometry(0.08, 0.16, 12), fur, 0.42 + e * 0.13, 0.54, 0.2 - e * 0.07); add(o, BOX(0.09, 0.016, 0.016), line, 0.52 + e * 0.09, 0.33, 0.42 - e * 0.07, Math.PI / 4); }
  add(o, new THREE.TorusGeometry(0.47, 0.09, 8, 28, Math.PI * 1.1), fur, 0, 0.11).rotation.x = Math.PI / 2;
  live(o); o.position.set(x, y, z); o.scale.setScalar(1.2); g.add(o);
  anim.push((t) => { body.scale.y = 0.6 + Math.sin(t * 2) * 0.03; });
}

// 岸の石の蛙。ときどき跳ねる
function frog(g, anim, x, y, z) {
  const o = new THREE.Group(), skin = flatM('#6cb04a'), white = flatM('#ffffff'), black = flatM('#14180c');
  add(o, BALL(0.3, 18), skin, 0, 0.2).scale.set(1.1, 0.75, 1);
  for (const e of [-1, 1]) { add(o, BALL(0.11, 12), skin, 0.18, 0.43, e * 0.15); add(o, BALL(0.07, 10), white, 0.25, 0.46, e * 0.16); add(o, BALL(0.035, 8), black, 0.31, 0.47, e * 0.16); add(o, BALL(0.14, 10), skin, -0.12, 0.1, e * 0.28).scale.set(1.4, 0.6, 0.8); }
  live(o); o.position.set(x, y, z); o.rotation.y = -Math.PI / 4; o.scale.setScalar(1.3); g.add(o);
  anim.push((t) => { o.position.y = y + Math.max(0, Math.sin(t * 1.7)) ** 12 * 0.9; });
}

// 指ぬきを帽子にした雪だるま
function snowman(g, x, y, z) {
  const snow = flatM('#f4f6fc'), black = flatM('#1a1c28');
  add(g, BALL(0.34, 20), snow, x, y + 0.28, z); add(g, BALL(0.23, 20), snow, x, y + 0.74, z);
  add(g, CYL(0.13, 0.17, 0.24, 24), flatM('#e0b048', { metalness: 0.85, roughness: 0.25 }), x, y + 1.04, z);
  add(g, new THREE.TorusGeometry(0.22, 0.05, 8, 24), flatM('#d85a50', { kind: 'cloth' }), x, y + 0.57, z).rotation.x = Math.PI / 2;
  for (const e of [-1, 1]) add(g, BALL(0.03, 8), black, x + 0.19 - e * 0.02, y + 0.79, z + 0.11 + e * 0.07);
  add(g, new THREE.ConeGeometry(0.035, 0.16, 8), flatM('#f09040'), x + 0.2, y + 0.72, z + 0.16).rotation.set(Math.PI / 2, 0, -0.9);
}

// ---- 場面 ----
// 花や葉の房を描いた板。どれも画面の手前を向く
function cards(key, draw, list) {
  const map = texes[key] ||= canvasTex(256, draw), geo = new THREE.PlaneGeometry(1.25, 1.25).rotateX(-0.45).rotateY(Math.PI / 4);
  return scatter(geo, M(key, { map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.2 }), list, false);
}
function blossoms(g, s) {
  const r = rng(17);
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU, q = Math.sqrt(r()) * s * 0.4, x = s / 2 + Math.cos(a) * q, y = s / 2 + Math.sin(a) * q, w = s * (0.034 + r() * 0.022), turn = r() * TAU;
    g.fillStyle = pick(r, ['#fff4f6', '#ffdbe4', '#ffc2d2', '#f7a8c0', '#ffe9ee']);
    for (let k = 0; k < 5; k++) { const b = turn + k / 5 * TAU; g.beginPath(); g.ellipse(x + Math.cos(b) * w * 0.8, y + Math.sin(b) * w * 0.8, w * 0.8, w * 0.55, b, 0, TAU); g.fill(); }
    g.fillStyle = '#d8607c'; g.beginPath(); g.arc(x, y, w * 0.3, 0, TAU); g.fill();
  }
}
function leaves(g, s) {
  const r = rng(23);
  for (let i = 0; i < 150; i++) {
    const a = r() * TAU, q = Math.sqrt(r()) * s * 0.44, x = s / 2 + Math.cos(a) * q, y = s / 2 + Math.sin(a) * q * 0.75 + s * 0.08;
    g.fillStyle = pick(r, ['#4c5a24', '#66702c', '#7c7a30', '#3c4a20', '#8c8438']);
    g.beginPath(); g.ellipse(x, y, s * 0.045, s * 0.018, -Math.PI / 2 + (x - s / 2) / s * 2 + (r() - 0.5), 0, TAU); g.fill();
  }
}

function room(g, anim) {
  const paper = M('paper', { color: '#fff2d6', emissive: lin('#ffe2a8'), emissiveIntensity: 0.75, roughness: 0.9 }), dark = flatM('#6a442a'), mid = flatM('#9a6a42');
  // 日の差す障子。細い縦の桟と、上中下の横の帯
  const bars = [], sheet = [];
  for (const x of [37.4, 39.6, 41.8, 44]) {
    sheet.push(moved(BOX(1.9, 2.5, 0.06), x, 1.35, 35.75));
    for (let i = 0; i <= 10; i++) bars.push(moved(BOX(0.035, 2.5, 0.05), x - 0.93 + i * 0.186, 1.35, 35.81));
    for (const y of [0.12, 0.55, 0.72, 1.55, 1.72, 2.58]) bars.push(moved(BOX(1.9, 0.045, 0.06), x, y, 35.82));
  }
  add(g, mergeGeometries(sheet), paper); add(g, mergeGeometries(bars), dark);
  for (const x of [36.2, 38.5, 40.7, 42.9, 45.1]) add(g, BOX(0.24, 3.1, 0.24), mid, x, 1.5, 35.75);
  add(g, BOX(9.4, 0.34, 0.38), mid, 40.6, 2.95, 35.75);
  // 障子の光が板の間に格子の形で落ちる
  const light = canvasTex(256, (c, s) => { c.fillStyle = '#000'; c.fillRect(0, 0, s, s); c.fillStyle = '#ffd890'; for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) c.fillRect(8 + i * 35, 14 + j * 82, 29, 68); });
  const lm = new THREE.MeshBasicMaterial({ map: light, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const x of [38, 41.6]) { const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), lm)); q.rotation.set(-Math.PI / 2, 0, 0.45); q.position.set(x, 0.03, 38.4); g.add(q); }
  // 縁の下の石と土の庭
  add(g, mergeGeometries([[36.5, 36.5], [44.5, 36.5], [44.5, 44.5], [36.5, 44.5], [40.5, 44.5], [44.5, 40.5]].map(([x, z]) => moved(CYL(0.4, 0.5, 1.1, 28), x, -1.05, z))), flatM('#8a847c'));
  // 針箱
  const lac = M('lacquer', { color: '#8a2030', roughness: 0.2, clearcoat: 1 });
  add(g, new RoundedBoxGeometry(1.7, 0.7, 1.2, 3, 0.09), lac, 43.6, 0.35, 44.2, -0.3);
  const front = new THREE.Group(); front.position.set(43.6, 0.35, 44.2); front.rotation.y = -0.3; g.add(front);
  const brass = flatM('#e8c070', { metalness: 0.85, roughness: 0.25 });
  for (const x of [-0.4, 0.4]) { add(front, BOX(0.68, 0.02, 0.02), brass, x, 0.02, 0.605); add(front, BALL(0.065, 16), brass, x, -0.13, 0.62); add(front, BOX(0.1, 0.18, 0.02), brass, x * 2, 0.24, 0.605); } add(g, BOX(1.72, 0.08, 1.22), flatM('#d8a850', { metalness: 0.6, roughness: 0.3 }), 43.6, 0.72, 44.2, -0.3);
  const lid = add(g, new RoundedBoxGeometry(1.7, 0.12, 1.2, 2, 0.05), lac, 44.6, 0.65, 43.6, -0.3); lid.rotation.z = -1.1;
  const r = rng(5), spools = [], caps = [];
  for (let i = 0; i < 16; i++) { const x = i < 8 ? 36.7 + r() * 2.5 : 43 + r() * 1.7, z = i < 8 ? 43.4 + r() * 1.3 : 36.6 + r() * 1.6, c = pick(r, CLOTH); spools.push([x, 0.25, z, 1, 1, 1, 0, c]); caps.push([x, 0.47, z], [x, 0.03, z]); }
  g.add(scatter(CYL(0.19, 0.19, 0.4, 24), flatM('#ffffff', { kind: 'cloth' }), spools), scatter(CYL(0.25, 0.25, 0.07, 24), mid, caps));
  contact(g, [...spools.map(([x, , z]) => [x, 0.014, z, 0.45, 0.45]), [43.6, 0.016, 44.2, 1.5, 1.2], [37.8, 0.018, 37.2, 1.2, 1.2], [44.4, 0.02, 41.4, 0.4, 0.4], [37.2, 0.02, 42.4, 0.4, 0.4]]);
  // 指ぬきと針山と、はぎれの山
  for (const [x, z] of [[44.4, 41.4], [37.2, 42.4]]) add(g, CYL(0.17, 0.22, 0.32, 14), flatM('#e0b048', { metalness: 0.9, roughness: 0.25 }), x, 0.16, z);
  for (let i = 0; i < 12; i++) { const q = add(g, BOX(0.5 + r() * 0.7, 0.03, 0.4 + r() * 0.6), flatM(pick(r, CLOTH)), (i % 2 ? 44 : 37.4) + r() * 0.8 - 0.4, 0.03 + i * 0.012, (i % 2 ? 40 : 40.6) + r() * 1.6 - 0.8, r() * 3); q.castShadow = false; }
  cat(g, anim, 44.1, 0.15, 39.9);
  const granny = person({ top: '#7a8aa8', bottom: '#4a4a5c', old: true, sit: true, size: 1.45, arm: 0.2 }); granny.position.set(37.8, 0, 37.2); granny.rotation.y = -0.75; g.add(granny);
  const work = add(g, BOX(1.5, 0.08, 1.2), clothMat('lap', 'quilt2', 0.25, 1), 38.7, 0.5, 38); work.rotation.set(0.15, -0.75, 0.1);
}

// 細い葉の束。原点を中ほどに置き、高さは約 0.4
let BLADES;
function blades() {
  if (BLADES) return BLADES;
  const r = rng(303), pos = [], nor = [];
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU, out = 0.04 + r() * 0.2, h = 0.22 + r() * 0.24, bx = Math.cos(a) * r() * 0.09, bz = Math.sin(a) * r() * 0.09, w = 0.014 + r() * 0.01;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w, p = [bx - px, -0.2, bz - pz], q = [bx + px, -0.2, bz + pz], t = [bx + Math.cos(a) * out, h - 0.2, bz + Math.sin(a) * out];
    pos.push(...p, ...q, ...t);
    for (let k = 0; k < 3; k++) nor.push(Math.cos(a) * 0.3, 0.95, Math.sin(a) * 0.3);
  }
  BLADES = new THREE.BufferGeometry();
  BLADES.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); BLADES.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  BLADES.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return BLADES;
}
const meadow = (list) => scatter(blades(), flatM('#ffffff', { kind: 'cloth', roughness: 0.9, side: THREE.DoubleSide }), list, false);
// 線ぞいに、むらのある株立ちで生やす
function patches(list, r, n, spot, spread, y, size, cols) {
  for (let i = 0; i < n; i++) {
    const [x, z] = spot(r()), m = 1 + (r() * 4 | 0);
    for (let j = 0; j < m; j++) { const k = size * (0.6 + r() * 0.8); list.push([x + (r() - 0.5) * spread, y, z + (r() - 0.5) * spread, k, k * (0.7 + r() * 0.6), k, r() * TAU, pick(r, cols)]); }
  }
}

function litter(g) {
  const r = rng(91), pebbles = [], tufts = [], steps = [];
  for (let i = 0; i < 340; i++) { const x = 16 + r() * 34, z = 24 + r() * 27; if (x < 23.5 && z < 44) continue; if (i % 3) pebbles.push([x, -1.57, z, 0.06 + r() * 0.16, 0.05 + r() * 0.06, 0.06 + r() * 0.16, r() * 3, pick(r, ['#a89c8c', '#8a8076', '#c0b4a0'])]); else if (r() < 0.5) patches(tufts, r, 1, () => [x, z], 0.6, -1.45, 0.8, ['#6a7a40', '#8a9450', '#a8a060']); }
  const sunk = [], moss = [];
  for (let i = 0; i < 15; i++) {
    const x = 34 + Math.sin(i * 1.3) * 0.5 + i * 0.55, z = 34 + i * 1.05, a = 0.55 + r() * 0.25, b = 0.45 + r() * 0.2;
    steps.push([x, -1.615, z, a, 0.09, b, r() * 3, pick(r, ['#b0aca2', '#9a968e'])]); sunk.push([x + 0.06, -1.592, z + 0.06, a * 1.45, b * 1.55]);
    patches(moss, r, 2, (k) => [x + Math.cos(k * TAU) * a * 1.25, z + Math.sin(k * TAU) * b * 1.25], 0.3, -1.5, 0.55, ['#6a8a38', '#8a9c48', '#54702c']);
  }
  // 縁の下と塀ぎわの、草の縁
  for (const [x0, z0, x1, z1, n] of [[36, 45.8, 45.8, 45.8, 22], [46, 36, 46, 45.8, 20], [23.4, 28.4, 39, 28.4, 30], [35.8, 35.2, 35.8, 45.6, 16]]) patches(moss, r, n, (k) => [x0 + (x1 - x0) * k + (r() - 0.5) * 1.6, z0 + (z1 - z0) * k + (r() - 0.5) * 1.6], 0.7, -1.43, 1, ['#6a8a38', '#a0a850', '#54702c', '#c0b060']);
  contact(g, sunk);
  g.add(meadow(moss), meadow(tufts));
  g.add(scatter(pebbleGeo(), flatM('#ffffff'), pebbles, false), scatter(CYL(1, 1.1, 1, 14), flatM('#ffffff'), steps, false));
}

// 韓国の家の低い土塀。石をまぜた土の胴に、瓦の笠
function earthWall(g, x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = rng(len * 9 + x0), stones = [], caps = [];
  add(g, new RoundedBoxGeometry(len, 1.45, 0.55, 2, 0.1), flatM('#dcccac', { kind: 'stone', roughness: 0.95 }), cx, -0.9, cz, a);
  add(g, BOX(len + 0.2, 0.14, 0.85), flatM('#46464a', { roughness: 0.6 }), cx, -0.12, cz, a);
  for (let t = 0.2; t < len; t += 0.34) { const x = x0 + (x1 - x0) * t / len, z = z0 + (z1 - z0) * t / len; caps.push([x, -0.01, z, 0.12, 0.08, 0.44, a, '#55555a']); }
  for (let i = 0; i < len * 3; i++) { const t = r(), s = r() < 0.5 ? -1 : 1; stones.push([x0 + (x1 - x0) * t + Math.sin(a) * s * 0.27, -1.45 + r() * 0.95, z0 + (z1 - z0) * t + Math.cos(a) * s * 0.27, 0.12 + r() * 0.13, 0.08 + r() * 0.07, 0.07, a, pick(r, ['#8c8478', '#a89c8a', '#766e64'])]); }
  g.add(scatter(pebbleGeo(), flatM('#ffffff', { kind: 'stone' }), stones, false), scatter(BOX(1.6, 1.4, 1), flatM('#ffffff', { kind: 'stone' }), caps, false));
}

function yard(g, anim, hang) {
  litter(g);
  const wood = flatM('#8a5c38'), rope = flatM('#e8dcb8');
  // 主役の大布。下から日が透ける
  const big = new THREE.Group(); big.position.set(28.2, 0, 33.6);
  const bm = clothMat('bighang', 'quilt', 0.62, 0.95).clone();
  live(big);
  const cloth = add(big, hanging(11.5, 7.6, 'quilt', 3, 0.35), bm, 0, 4.9, 0, Math.PI / 4); cloth.castShadow = false;
  const ax = Math.SQRT1_2;
  for (const s of [-1, 1]) add(big, CYL(0.13, 0.17, 12.5, 9), wood, s * 5.9 * ax, 2.7, -s * 5.9 * ax);
  const line = add(big, CYL(0.035, 0.035, 12, 6), rope, 0, 8.75, 0); line.rotation.set(0, Math.PI / 4, Math.PI / 2);
  g.add(big); hang.big = big; hang.mat = bm;
  const small = [[36.2, 31.6, 4, 3.6, 'quilt2'], [21.8, 41.8, 2.6, 2.6, 'white'], [33.8, 29.6, 3, 4.4, 'white']];
  const sways = small.map(([x, z, w, h, t], i) => {
    const q = add(g, hanging(w, h, t, i + 8, 0.2), clothMat('hang' + t, t, 0.45, 0.94), x, h / 2 + 0.2, z, Math.PI / 4);
    for (const s of [-1, 1]) add(g, CYL(0.09, 0.11, h + 3.2, 8), wood, x + s * w / 2 * ax, h / 2 - 0.9, z - s * w / 2 * ax);
    return live(q);
  });
  anim.push((t) => sways.forEach((q, i) => { q.scale.z = 1 + Math.sin(t * 1.4 + i * 2) * 0.6; }));
  // 布を通った日の色は、浮いた布の真下にだけ、布の形で落ちる
  const glowMap = canvasTex(256, (c, n) => {
    const q = rng(44), part = document.createElement('canvas'); part.width = part.height = n;
    const p = part.getContext('2d'); p.filter = 'blur(3px)';
    for (let row = 0, y = 0; row < 4; row++, y += n / 4) for (let x = -20 + row * 17; x < n;) { const w = 24 + q() * 34; p.fillStyle = pick(q, ['#ff5a6a', '#ffc020', '#30c8a0', '#4a7cff', '#c870ff', '#fff0c8', '#90e040']); p.beginPath(); p.moveTo(x + q() * 6, y + q() * 8); p.lineTo(x + w - 4, y + q() * 8); p.lineTo(x + w - q() * 8, y + n / 4 - 4); p.lineTo(x + q() * 8, y + n / 4 - 4); p.fill(); x += w; }
    c.filter = 'blur(14px)'; c.fillStyle = '#000'; c.fillRect(24, 24, n - 48, n - 48);
    c.filter = 'none'; c.globalCompositeOperation = 'source-in'; c.drawImage(part, 0, 0);
  });
  const glow = mats.glow = new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
  // 道の布の下 [x, z, 半幅]
  const line0 = [[36.6, 38.8, 1.6], [33.5, 39.3, 1.6], [31, 38.7, 1.8], [29.4, 38, 1.9], [27.6, 38, 2.05]], fp = [], fuv = [], fi = [];
  line0.forEach(([x, z, w], i) => { fp.push(x, -1.57, z - w, x, -1.57, z + w); fuv.push(i / 4, 1, i / 4, 0); if (i) fi.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
  const foot = new THREE.BufferGeometry(); foot.setIndex(fi); foot.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); foot.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  const under = [[28.2, 33.6, 11.5, 2], ...small.map(([x, z, w]) => [x, z, w, 1.1])].map(([x, z, w, d]) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(x, -1.565, z));
  foot.computeVertexNormals();
  g.add(live(fx(new THREE.Mesh(mergeGeometries([foot, ...under]), glow))));
  // 春の花の木と、瓦をのせた低い塀
  const r = rng(12), bloom = [], bark = flatM('#5c4030'), up = V3(0, 1, 0);
  for (const [x, z] of [[41, 31], [22.5, 45]]) {
    add(g, CYL(0.18, 0.32, 3.4, 8), bark, x, 0, z);
    for (let k = 0; k < 8; k++) {
      const a = k * 2.4, q = k < 6 ? 1.2 + r() * 0.6 : 0.4, from = V3(x, 0.9 + r() * 0.8, z), to = V3(x + Math.cos(a) * q, 2.3 + r() * 0.9, z + Math.sin(a) * q), d = to.clone().sub(from);
      const b = add(g, new THREE.CylinderGeometry(0.025, 0.1, d.length(), 5, 1, true), bark); b.position.copy(from).addScaledVector(d, 0.5); b.quaternion.setFromUnitVectors(up, d.normalize());
      // 枝先の房
      for (let i = 0; i < 9; i++) { const w = 0.55 + r() * 0.45; bloom.push([to.x + (r() - 0.5) * 1.1, to.y + (r() - 0.45) * 0.8, to.z + (r() - 0.5) * 1.1, w, w, w, (r() - 0.5) * 1.1, pick(r, ['#ffffff', '#ffe4ea', '#ffd0da']), (r() - 0.5) * 0.9]); }
    }
  }
  g.add(cards('sakura', blossoms, bloom));
  add(g, BOX(16, 1.4, 0.5), flatM('#c8b498'), 31, -0.9, 27.6); add(g, BOX(16.3, 0.22, 0.9), flatM('#46464a'), 31, -0.1, 27.6);
  earthWall(g, 39.6, 29.6, 52, 29.6); earthWall(g, 52, 29.6, 52, 46);
  const pot = new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.86, 0.25], [1.05, 0.56], [0.94, 0.82], [0.6, 0.94], [0.66, 1], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  const pots = [[44.6, 30.8, 0.75, 1.5], [46, 31, 0.55, 1.1], [47.2, 30.7, 0.66, 1.3], [50.6, 34, 0.7, 1.4], [50.8, 35.5, 0.5, 0.9], [25.2, 29.2, 0.65, 1.2]];
  g.add(scatter(pot, M('yardpot', { color: '#ffffff', roughness: 0.22, clearcoat: 1 }), pots.map(([x, z, w, h]) => [x, -1.6, z, w, h, w, 0, pick(r, ['#4a2e20', '#5c3c28', '#342218'])])));
  contact(g, pots.map(([x, z, w]) => [x, -1.56, z, w * 1.5, w * 1.5]));
}

// 雨あがりの水たまり。ぬれた石の縁、空の映り、頭を出した石
const puddle = (seed) => (g, s) => {
  const r = rng(seed * 7 + 3), waves = [2, 3, 5].map((f, i) => [f, [0.17, 0.11, 0.07][i], r() * TAU]);
  const blob = (k) => {
    g.beginPath();
    for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, q = s * 0.37 * k * (1 + waves.reduce((t, [f, h, o]) => t + Math.sin(a * f + o) * h, 0)); g.lineTo(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q); }
    g.closePath();
  };
  g.filter = 'blur(5px)'; g.fillStyle = 'rgba(24,22,28,0.55)'; blob(1.12); g.fill(); g.filter = 'blur(1px)';
  const sky = g.createLinearGradient(s * 0.2, s * 0.15, s * 0.8, s * 0.9);
  [[0, '#b8a894'], [0.35, '#6c849c'], [0.7, '#35455e'], [1, '#1c2434']].forEach(([i, c]) => sky.addColorStop(i, c));
  g.globalAlpha = 0.82; g.fillStyle = sky; blob(0.9); g.fill(); g.globalAlpha = 1;
  g.save(); blob(0.9); g.clip(); g.filter = 'blur(3px)';
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,250,236,${0.18 + r() * 0.3})`; g.beginPath(); g.ellipse(s * (0.2 + r() * 0.5), s * (0.2 + r() * 0.5), s * (0.04 + r() * 0.12), s * 0.012, -0.35, 0, TAU); g.fill(); }
  g.filter = 'none'; g.strokeStyle = 'rgba(230,240,250,0.22)'; g.lineWidth = 1.5;
  const x = s * (0.4 + r() * 0.2), y = s * (0.45 + r() * 0.2);
  for (const k of [0.05, 0.11]) { g.beginPath(); g.ellipse(x, y, s * k, s * k * 0.8, 0, 0, TAU); g.stroke(); }
  g.restore(); g.filter = 'none';
  g.strokeStyle = 'rgba(235,240,248,0.5)'; g.lineWidth = 2; blob(0.9); g.stroke();
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let i = 0; i < 3; i++) { const a = r() * TAU, q = s * (0.24 + r() * 0.1); g.beginPath(); g.roundRect(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q, s * (0.08 + r() * 0.08), s * (0.07 + r() * 0.06), s * 0.025); g.fill(); }
  g.globalCompositeOperation = 'source-over';
};

// かめにかぶせた布。すそはひだになって下がり、てっぺんに結び目の耳が 2 つ立つ
function jarCloth() {
  const cap = new THREE.SphereGeometry(1, 18, 5, 0, TAU, 0, Math.PI * 0.6), p = cap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), hem = clamp((0.6 - y) / 0.9), a = Math.atan2(z, x), k = 1 + Math.sin(a * 6) * 0.16 * hem;
    p.setXYZ(i, x * k, y - Math.max(0, Math.cos(a * 6)) * 0.22 * hem, z * k);
  }
  cap.computeVertexNormals();
  return mergeGeometries([cap, ...[-1, 1].map((s) => new THREE.ConeGeometry(0.2, 0.75, 4).scale(1, 1, 0.45).rotateZ(-s * 0.9).translate(s * 0.28, 1.28, 0))]);
}

function jars(g, anim) {
  const glaze = M('jar', { color: '#ffffff', map: T('glaze'), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, emissive: lin('#140804'), roughnessMap: T('glaze'), bumpMap: T('glaze'), bumpScale: 1.5 });
  const jar = new THREE.LatheGeometry([[0, 0], [0.55, 0], [0.82, 0.25], [1.02, 0.62], [0.98, 0.84], [0.8, 0.96], [0.82, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
  const r = rng(31), list = [], others = [], colors = ['#432a1e', '#54382a', '#2e1e16', '#5c4434', '#1e1612'];
  for (const [x, z, rr] of LIDS) list.push([x, -0.1, z, rr * 0.98, 2.42, rr * 0.98, 0, pick(r, colors)]);
  for (let i = 0; i < 400 && others.length < 45; i++) {
    const x = 9 + r() * 14, z = 24 + r() * 19, kind = others.length % 3, s = [0.62, 0.45, 0.55][kind] + r() * [0.36, 0.2, 0.34][kind];
    if (LIDS.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + s + 0.15) || (x > 12 && x < 16 && z < 26) || (x > 19 && z > 35 && z < 41) || Math.hypot(x - 9, z - 29) < s + 1 || others.some((q) => Math.hypot(q.x - x, q.z - z) < q.s + s)) continue;
    const h = ([0.7, 1.35, 1][kind] + r() * [0.4, 0.6, 0.55][kind]) * (x + z > 52 ? 0.6 : 1);
    others.push({ x, z, s, h, kind, c: pick(r, ['#3a2418', '#7a4a28', '#1c1816', '#54503a', '#8a6a44', '#2e2a2c', '#5a2c1c']) });
  }
  // 口の広いもの、背の高いもの、胴の張ったもの。[胴の形, 口の半径]
  const shapes = [
    [[[0, 0], [0.6, 0], [0.9, 0.22], [1.05, 0.55], [0.96, 0.82], [0.84, 0.95], [0.89, 1]], 0.86],
    [[[0, 0], [0.45, 0], [0.7, 0.2], [0.9, 0.55], [0.86, 0.74], [0.56, 0.9], [0.48, 0.95], [0.58, 1]], 0.55],
    [[[0, 0], [0.48, 0], [0.9, 0.18], [1.12, 0.45], [0.98, 0.72], [0.62, 0.92], [0.54, 0.95], [0.66, 1]], 0.62],
  ];
  shapes.forEach(([pts], k) => g.add(scatter(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 16), glaze, others.filter((q) => q.kind === k).map((q) => [q.x, -0.1, q.z, q.s, q.h, q.s, 0, q.c]))));
  const dome = [], knobs = [], plate = [], cover = [], ties = [];
  others.forEach((q, i) => {
    const m = shapes[q.kind][1] * q.s, y = q.h - 0.1, lid = i % 5;
    if (lid === 0 || lid === 4) { dome.push([q.x, y + 0.02, q.z, m * 1.08, q.s, m * 1.08, 0, q.c]); knobs.push([q.x, y + 0.14 * q.s + 0.05, q.z, 1, 1, 1, 0, q.c]); }
    if (lid === 1) { plate.push([q.x, y + 0.05, q.z, m * 1.18, 1, m * 1.18, 0, pick(r, ['#8a847c', '#54382a', '#a89478'])]); knobs.push([q.x, y + 0.14, q.z, 1.3, 0.8, 1.3, 0, q.c]); }
    if (lid === 2) { cover.push([q.x, y - 0.05, q.z, m * 1.2, m * 0.55, m * 1.2, r() * 3, pick(r, ['#e8dcc0', '#56709c', '#b89464', '#a85848'])]); ties.push([q.x, y - 0.03, q.z, m * 1.12, m * 1.12, m * 1.12, 0, '#8a5a34', Math.PI / 2]); }
    if (lid === 3) { plate.push([q.x, y + 0.05, q.z, m * 1.1, 0.8, m * 1.1, 0, '#3a2a22']); for (let j = 0; j < 4; j++) { const w = q.s * [1.03, 1.06, 1.06, 1.05][j]; ties.push([q.x, y - q.h * (0.36 + j * 0.055), q.z, w, w, w, 0, j % 2 ? '#d8b870' : '#b09050', Math.PI / 2]); } }
  });
  g.add(scatter(new THREE.SphereGeometry(1, 20, 5).scale(1, 0.14, 1), glaze, dome, false), scatter(BALL(0.13, 8), glaze, knobs, false), scatter(CYL(1, 0.94, 0.12, 20), glaze, plate, false),
    scatter(jarCloth(), flatM('#ffffff', { kind: 'cloth' }), cover, false), scatter(new THREE.TorusGeometry(1, 0.065, 3, 14), flatM('#ffffff', { kind: 'cloth' }), ties, false));
  contact(g, [...list.map(([x, , z, s]) => [x, -0.085, z, s * 1.4, s * 1.4]), ...others.map((q) => [q.x, -0.085, q.z, q.s * 1.4, q.s * 1.4])]);
  g.add(scatter(jar, glaze, list));
  // 石を敷いた台と、雨あがりの水たまり
  const top = T('stone').clone(); top.repeat.set(4, 6); top.needsUpdate = true;
  add(g, BOX(15, 0.7, 22), M('terrace', { map: top, color: '#b8b0a8', roughness: 0.55, clearcoat: 0.4 }), 15.5, -0.45, 32.5);
  [[11.5, 33, 1.5, 0.3], [20.6, 30, 1.15, 2.1], [12.4, 40.6, 1.7, 4], [21, 42.4, 0.95, 1], [10.8, 28, 1.05, 5.2]].forEach(([x, z, w, turn], i) => {
    const map = canvasTex(256, puddle(i)), m = M('puddle' + i, { map, transparent: true, depthWrite: false, roughness: 0.08, metalness: 0.15, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.1 });
    const q = add(g, new THREE.PlaneGeometry(w * 2.6, w * 2.1).rotateX(-Math.PI / 2), m, x, -0.092, z, turn); q.castShadow = false;
  });
}

const shoreK = (a) => 1 + Math.sin(a * 5) * 0.08 + Math.sin(a * 11 + 2) * 0.05;

// 川の土手。水ぎわの濡れた帯、草の肩、外の土の斜面
// 世界座標は玉が原点なので、地面と水は面の座標 (vSt) で塗る
const NOISE = `
float nh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nh(i), nh(i + vec2(1, 0)), f.x), mix(nh(i + vec2(0, 1)), nh(i + 1.0), f.x), f.y); }
float fbm(vec2 p) { return nz(p) * 0.55 + nz(p * 2.3) * 0.3 + nz(p * 5.1) * 0.15; }`;
// 草むら・裸の土・湿った水際・小石・踏み跡を塗り分ける。stage は position から面の座標を作る式
function earthy(m, key, stage) {
  const prev = m.onBeforeCompile;
  m.userData.snow = { value: 0 };
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.uSnow = m.userData.snow;
    sh.vertexShader = 'varying vec3 vSt;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvSt = ${stage};`);
    sh.fragmentShader = 'varying vec3 vSt;\nuniform float uSnow;\n' + NOISE + `
float pebble(vec2 p, out float tone) { vec2 i = floor(p), f = fract(p); tone = nh(i + 7.3); if (nh(i) < 0.74) return 0.0;
  vec2 c = 0.3 + 0.4 * vec2(nh(i + 1.7), nh(i + 4.1)); float r = 0.14 + 0.17 * nh(i + 2.9); vec2 d = (f - c) * vec2(1.0, 1.25); return max(0.0, 1.0 - dot(d, d) / (r * r)); }
// 草の株。葉が放射に開き、先ほど明るい
float clump(vec2 p, out float tip) { vec2 i = floor(p), f = fract(p); vec2 d = f - 0.5 - 0.24 * vec2(nh(i + 3.7) - 0.5, nh(i + 8.2) - 0.5);
  float r = length(d), a = atan(d.y, d.x), leaf = 0.5 + 0.5 * cos(a * (5.0 + floor(nh(i) * 3.0)) + nh(i + 5.5) * 6.3);
  float reach = (0.2 + 0.28 * nh(i + 1.3)) * (0.45 + 0.55 * leaf * leaf); tip = r / reach; return 1.0 - smoothstep(0.75, 1.0, tip); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gH; ${key === 'soil' ? 'vec3 sand = diffuseColor.rgb; float yard = smoothstep(19.0, 24.0, vSt.x + (nz(vSt.xz * 0.45) - 0.5) * 4.0);' : ''} {
        vec2 q = vSt.xz; vec3 tint = diffuse;
        float big = fbm(q * 0.33), mid = fbm(q * 1.1 + 4.0), fine = nz(q * 7.0), tone;
        vec3 soil = mix(vec3(0.115, 0.062, 0.028), vec3(0.27, 0.165, 0.075), smoothstep(0.3, 0.7, mid));
        float grit = nz(q * 17.0), tip, tip2, blade = clump(q * 3.4, tip), blade2 = clump(q * 5.3 + 0.37, tip2);
        soil *= 0.72 + 0.56 * grit;
        vec3 grass = mix(vec3(0.03, 0.07, 0.016), vec3(0.085, 0.14, 0.035), smoothstep(0.25, 0.75, mid * 0.6 + grit * 0.4));
        grass = mix(grass, mix(vec3(0.07, 0.13, 0.03), vec3(0.34, 0.42, 0.11), tip2), blade2);
        grass = mix(grass, mix(vec3(0.05, 0.11, 0.025), vec3(0.27, 0.37, 0.09), tip), blade);
        grass = mix(grass, vec3(0.31, 0.25, 0.07), smoothstep(0.55, 0.75, nz(q * 0.8 + 11.0)));
        float green = smoothstep(0.47, 0.56, big + (mid - 0.5) * 0.5 + (fine - 0.5) * 0.12);
        vec3 c = mix(soil, grass, green);
        // 草むらの外にも、まばらな株
        c = mix(c, mix(vec3(0.06, 0.1, 0.022), vec3(0.3, 0.33, 0.09), tip), blade * (1.0 - green) * step(0.6, nz(q * 0.9 + 21.0)));
        float wet = smoothstep(-0.68, -0.86, vSt.y + (mid - 0.5) * 0.12) * step(-1.3, vSt.y);
        c = mix(c, vec3(0.04, 0.026, 0.016), wet * 0.85);
        vec2 e = (q - vec2(3.0, 13.0)) / vec2(16.0, -18.0); float a = atan(e.y, e.x);
        float ring = length(e) / (1.0 + sin(a * 5.0) * 0.08 + sin(a * 11.0 + 2.0) * 0.05);
        float path = (1.0 - smoothstep(0.006, 0.042, abs(ring - 1.14 - (nz(q * 0.33) - 0.5) * 0.13) + (fine - 0.5) * 0.03)) * smoothstep(0.25, 0.6, nz(q * 0.23 + 3.0));
        c = mix(c, vec3(0.38, 0.27, 0.13) * (0.8 + 0.4 * nz(q * 3.5)), path * 0.85);
        float pb = pebble(q * 3.1, tone), ps = smoothstep(0.0, 0.3, pb) * (1.0 - green * 0.7);
        c = mix(c, mix(vec3(0.12, 0.12, 0.13), vec3(0.3, 0.28, 0.23), tone) * (0.7 + 0.5 * sqrt(pb)), ps);
        c *= 0.8 + 0.4 * fine;
        diffuseColor.rgb = c * tint * 1.25;
        gH = sqrt(pb) * ps * 0.09 + max(blade, blade2) * (0.015 + green * 0.035) + green * 0.04 + mid * 0.14 + grit * 0.012 - path * 0.04;
        ${key === 'soil' ? 'diffuseColor.rgb *= vColor.rgb;' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, tint * vec3(0.85, 0.9, 1.0) * (0.8 + 0.25 * mid), uSnow * (0.7 + 0.3 * smoothstep(0.35, 0.6, big + fine * 0.2)));
        ${key === 'soil' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, sand, yard); gH *= 1.0 - yard;' : ''}
      }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(gH) * r1 + dFdy(gH) * r2)); }`);
  };
  m.customProgramCacheKey = () => 'earth-' + key;
  return m;
}

function banks(g) {
  const at = (a, f, y) => { const k = shoreK(a) * f; return [3 + Math.cos(a) * 16 * k, y, 13 - Math.sin(a) * 18 * k]; };
  const rows = [[0.9, -1.4, '#2a2420'], [0.95, -1.05, '#2a2420'], [0.985, -0.82, '#3c342a'], [1.015, -0.66, '#8a7454'], [1.05, -0.5, '#6c8040'], [1.12, -0.52, '#8a9450'], [1.17, -0.85, '#7a6c40'], [1.28, -1.62, '#8a7050']];
  const pos = [], col = [], uv = [], index = [], N = 144, r = rng(63);
  for (let i = 0; i <= N; i++) {
    const a = i / N * TAU, lump = Math.sin(a * 23) * 0.09 + Math.sin(a * 41 + 1) * 0.07;
    rows.forEach(([f, y, c], j) => { const own = i === N ? 0 : i; pos.push(...at(a, f * (j > 0 && j < 6 ? 1 + Math.sin(own * 2.3 + j * 1.9) * 0.008 : 1), y + (j > 3 && j < 7 ? lump + Math.sin(own * 1.7 + j * 4) * 0.05 : 0))); const q = lin(c); col.push(q.r, q.g, q.b); uv.push(i / 3, j * 0.4); });
    if (i) for (let j = 0; j < rows.length - 1; j++) { const p = (i - 1) * rows.length + j, q = i * rows.length + j; index.push(p, p + 1, q, q, p + 1, q + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setIndex(index);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals(); add(g, geo, (mats.farbank ||= earthy(phys({ vertexColors: true, color: '#ffffff', roughness: 0.95, fog: false }), 'bank', 'position'))).castShadow = false;
  const stones = [], tufts = [];
  for (let i = 0; i < 190; i++) { const a = i / 190 * TAU + r() * 0.03, s = 0.16 + r() * r() * 0.5; stones.push([...at(a, 0.985 + r() * 0.025, -0.82), s, s * 0.65, s * (0.7 + r() * 0.5), r() * 3, pick(r, ['#8a8c92', '#6a6c74', '#a09a90', '#585a62'])]); }
  // 水際へ垂れる根と、肩に寄った岩
  const roots = [];
  for (let i = 0; i < 30; i++) {
    const a = r() * TAU;
    for (let k = 0; k < 3; k++) {
      const b = a + (k - 1) * 0.012 + (r() - 0.5) * 0.01, sway = (r() - 0.5) * 0.02;
      const pts = [at(b, 1.07, -0.5), at(b + sway, 1.035, -0.5), at(b - sway, 1.01, -0.66), at(b + sway, 0.985 - r() * 0.01, -0.95)].map((q) => V3(...q));
      roots.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 4, 0.045 - k * 0.008, 3));
    }
  }
  add(g, mergeGeometries(roots), flatM('#8a6238', { kind: 'wood', roughness: 0.9, fog: false })).castShadow = false;
  for (let i = 0; i < 26; i++) { const a = r() * TAU; for (let k = 0; k < 3; k++) { const s = 0.42 - k * 0.11 + r() * 0.12; stones.push([...at(a + k * 0.022, 1.06 + r() * 0.04, -0.5 + s * 0.2), s, s * 0.7, s * 0.85, r() * 3, pick(r, ['#8a8c92', '#77736a', '#a09a90'])]); } }
  patches(tufts, r, 130, (k) => { const q = at(k * TAU, 1.03 + r() * 0.2, 0); return [q[0], q[2]]; }, 0.9, -0.42, 1.25, ['#8a9c48', '#b0a860', '#5c7438']);
  g.add(scatter(pebbleGeo(), flatM('#ffffff', { kind: 'stone' }), stones, false), meadow(tufts));
  farBank(g, at);
}

// 対岸の地面。土の起伏に、石と草むら
function farBank(g, at) {
  const rise = (a, f) => smooth(1.27, 1.45, f) * Math.max(0, Math.sin(a * 7 + f * 4) * 0.5 + Math.sin(a * 17 - f * 9) * 0.3 + 0.45) * 1.1;
  const height = (a, f) => { const [x, , z] = at(a, f, 0); return x > 10 && z > 15 ? -1.72 : -1.64 + rise(a, f); };
  const pos = [], col = [], uv = [], index = [], N = 144, F = 18, r = rng(167), stones = [], tufts = [];
  for (let i = 0; i <= N; i++) {
    const a = i / N * TAU;
    for (let j = 0; j <= F; j++) {
      const f = 1.27 + j / F * 1.5, p = at(a, f, height(a, f)), n = Math.sin(p[0] * 0.7 + p[2] * 0.4) * Math.sin(p[2] * 0.9 - p[0] * 0.3), up = rise(a, f);
      pos.push(...p); uv.push(p[0] / 5, p[2] / 5);
      const c = lin(up > 0.45 ? '#5c6a3c' : '#6e5a40').lerp(lin(n > 0 ? '#8a8a4c' : '#4a3c2c'), Math.abs(n)); col.push(c.r, c.g, c.b);
      if (i && j < F) { const q = i * (F + 1) + j, o = q - F - 1; index.push(o, o + 1, q, q, o + 1, q + 1); }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setIndex(index);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const o = live(new THREE.Group()); g.add(o); hang.farBank = o;
  add(o, geo, mats.farbank).castShadow = false;
  for (let i = 0; i < 150; i++) { const a = r() * TAU, f = 1.28 + r() * r() * 0.9, p = at(a, f, height(a, f) + 0.05), s = 0.14 + r() * r() * 0.6; if (p[1] > -1.7) stones.push([...p, s, s * 0.6, s * (0.7 + r() * 0.5), r() * 3, pick(r, ['#8a8c92', '#6a6c74', '#8a8070', '#585a62'])]); }
  for (let i = 0; i < 200; i++) { const a = r() * TAU, f = 1.29 + r() * 0.8; if (height(a, f) < -1.7) continue; patches(tufts, r, 1, () => { const q = at(a, f, 0); return [q[0], q[2]]; }, 0.9, height(a, f) + 0.25, 1.5, ['#6c8040', '#a89c58', '#4c6434']); }
  const rock = flatM('#ffffff', { kind: 'stone', fog: false }), grass = flatM('#ffffff', { kind: 'cloth', roughness: 0.9, side: THREE.DoubleSide, fog: false });
  hang.far = [rock, grass];
  o.add(scatter(pebbleGeo(), rock, stones, false), scatter(blades(), grass, tufts, false));
}

// 水に映る家の影と、灯り・窓の光のすじ。見る向き (0.57, 0.82) へ伸びる
function reflections(g, anim) {
  // 波に切れた光のにじみと、ゆらぐ影
  const soft = (c, x, y, rx, ry, rgb, o) => { c.save(); c.translate(x, y); c.scale(rx, ry); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${rgb},${o})`); q.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); };
  const streak = canvasTex(128, (c, n) => {
    const r = rng(29);
    for (let y = 3; y < n; y += 3 + r() * 6) { const k = y / n; soft(c, n / 2 + (r() - 0.5) * n * 0.3 * k, y, n * (0.07 + r() * 0.16 * (0.4 + k)), 1.6 + r() * 3, '255,190,100', (1 - k) * (0.6 + r() * 0.4)); }
  });
  const shade = canvasTex(128, (c, n) => {
    const r = rng(31);
    for (let i = 0; i < 70; i++) { const k = r() * r(); soft(c, n / 2 + (r() - 0.5) * n * 0.55, 6 + k * n * 0.85, n * (0.12 + r() * 0.16), 3 + r() * 6, '6,8,20', 0.45 * (1 - k)); }
  });
  const lay = (map, x, z, w, len, y, blending) => {
    const geo = new THREE.PlaneGeometry(w, len); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, len / 2);
    const q = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending })); q.position.set(x, y, z); q.rotation.y = 0.61; q.renderOrder = blending === THREE.AdditiveBlending ? 2 : 1; live(fx(q)); g.add(q); return q;
  };
  const merged = (map, spots, y, blending) => {
    const parts = spots.map(([x, z, w, len]) => new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2).translate(0, 0, len / 2).rotateY(0.61).translate(x, y, z));
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending });
    const q = new THREE.Mesh(mergeGeometries(parts), m); q.renderOrder = blending === THREE.AdditiveBlending ? 2 : 1; live(fx(q)); g.add(q); return q;
  };
  const dark = merged(shade, [[2.9, 21, 4.6, 5.5], [2.8, 3, 4.8, 5], [-6.6, 21.5, 3.6, 3.4], [9.9, 9, 3.8, 3.4]], -0.89, THREE.NormalBlending);
  const lit = merged(streak, [[12.5, 27.1, 0.9, 4.2], [5.9, 27.1, 0.9, 4.2], [15.1, 21.1, 0.9, 3.6], [3.6, 20.4, 1.4, 6], [3.5, 3.6, 1.4, 5], [-6.2, 20.6, 1.1, 3.6], [10.4, 8.8, 1.1, 3.6]], -0.87, THREE.AdditiveBlending);
  anim.push((t, w) => { dark.visible = lit.visible = w.checkIndex < 5 && w.ball.x < 26; lit.material.opacity = 0.85 + Math.sin(t * 2.3) * 0.15; });
}

// 川の水。深さの色、岸と島のまわりの泡、ゆるい波、空の映り
function water() {
  if (mats.river) return mats.river;
  const m = phys({ color: '#1c3560', metalness: 0.1, roughness: 0.2, emissive: lin('#06101e') });
  const u = (m.userData.u = { uT: { value: 0 }, uSky: { value: new THREE.Color('#5a78b0') }, uIsle: { value: [...HOUSES.map(([cx, z0, z1, , half]) => new THREE.Vector4(cx, (z0 + z1) / 2, half * 1.225, (z1 - z0 + 1.2) / 2)), new THREE.Vector4(15.5, 32.5, 7.5, 11)] } });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec2 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz;');
    sh.fragmentShader = 'varying vec2 vQ;\nuniform float uT;\nuniform vec3 uSky;\nuniform vec4 uIsle[5];\nuniform mat3 normalMatrix;\n' + NOISE + `
float swell(vec2 q) { return nz(q * 0.75 + vec2(uT * 0.22, uT * 0.13)) * 0.6 + nz(q * 1.7 - vec2(uT * 0.17, -uT * 0.31)) * 0.28 + nz(q * 3.9 + vec2(-uT * 0.5, uT * 0.4)) * 0.09; }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      // bake() が面の座標に焼くので、position.xz がそのまま面の位置
      vec2 q = vQ, vL = (q - vec2(3.0, 13.0)) / vec2(16.0, -18.0);
      float wa = atan(vL.y, vL.x), shore = (1.0 - length(vL) / (1.0 + sin(wa * 5.0) * 0.08 + sin(wa * 11.0 + 2.0) * 0.05)) * 17.0 - 0.45;
      for (int i = 0; i < 5; i++) { vec2 d = abs(q - uIsle[i].xy) - uIsle[i].zw; shore = min(shore, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0)); }
      float torn = nz(q * 2.6 + vec2(uT * 0.3, 0.0)), shallow = 1.0 - smoothstep(0.0, 2.6, shore + (torn - 0.5) * 0.7);
      vec3 deep = diffuse * mix(0.35, 0.9, nz(q * 0.22 + 5.0));
      diffuseColor.rgb = mix(deep, diffuse * 0.6 + vec3(0.015, 0.14, 0.11), shallow * shallow);
      float lace = nz(q * 5.5 - vec2(0.0, uT * 0.6)) * 0.6 + nz(q * 11.0 + uT) * 0.4;
      float edge = 1.0 - smoothstep(0.08, 0.5, shore - (torn - 0.5) * 0.55 - sin(uT * 1.3 + q.x + q.y) * 0.06);
      float second = (1.0 - smoothstep(0.03, 0.16, abs(shore - 0.95 - (torn - 0.5) * 0.6 + sin(uT * 0.9 + q.x * 0.7) * 0.14))) * smoothstep(0.45, 0.7, nz(q * 0.9 + uT * 0.1));
      float foam = clamp(edge * smoothstep(0.3, 0.62, lace) + second * smoothstep(0.42, 0.66, lace) * 0.7, 0.0, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.47, 0.6), foam * 0.75);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float h0 = swell(q); vec2 slope = vec2(swell(q + vec2(0.08, 0.0)) - h0, swell(q + vec2(0.0, 0.08)) - h0) / 0.08 * 0.22;
      normal = normalize(normalMatrix * vec3(-slope.x, 1.0, -slope.y));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 view = normalize(vViewPosition); float fres = 0.12 + 0.88 * pow(1.0 - clamp(dot(view, normal), 0.0, 1.0), 2.0);
        float cloud = smoothstep(0.42, 0.78, fbm(q * vec2(0.16, 0.34) + slope * 1.6 + vec2(uT * 0.025, 0.0)));
        float glint = smoothstep(0.80, 0.92, nz(q * 4.5 + slope * 4.0 + vec2(uT * 0.7, -uT * 0.5))) * smoothstep(0.55, 0.8, nz(q * 0.7 - uT * 0.08));
        totalEmissiveRadiance += uSky * (fres * (0.22 + 0.9 * cloud) + glint * 0.55) * (1.0 - foam); }`);
  };
  m.customProgramCacheKey = () => 'water';
  return (mats.river = m);
}

function river(g, anim, mallets) {
  banks(g); reflections(g, anim);
  const wm = water();
  anim.push((t) => { wm.userData.u.uT.value = t; });
  const shore = new THREE.CircleGeometry(1, 144), sp = shore.attributes.position;
  // 頂点 0 は中心。角は (i - 1) 番目。ずれると岸との間にすき間があく
  for (let i = 1; i < sp.count; i++) { const k = shoreK((i - 1) / 144 * TAU); sp.setXY(i, sp.getX(i) * k, sp.getY(i) * k); }
  const w = add(g, shore, wm, 3, -0.9, 13); w.rotation.x = -Math.PI / 2; w.scale.set(16, 18, 1); w.castShadow = false;
  // 月の道
  const r = rng(17), glints = [];
  for (let i = 0; i < 90; i++) { const k = r(); const s = 0.04 + r() * r() * 0.12; glints.push([11 - k * 14 + (r() - 0.5) * 2.6 * (1.2 - k), -0.87, 29 - k * 14 + (r() - 0.5) * 2.6 * (1.2 - k), s * (1.4 + r()), 0.01, s * 0.7, Math.PI / 4]); }
  const gm = scatter(new THREE.OctahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: lin('#ffe8b0').multiplyScalar(1.3) }), glints, false); g.add(fx(gm));
  anim.push((t) => { gm.position.x = Math.sin(t * 0.8) * 0.12; });
  // 水に映る月。雪の朝には消える
  const reflect = canvasTex(256, (c, n) => {
    const q = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,240,192,1)'); q.addColorStop(0.55, 'rgba(255,236,180,.9)'); q.addColorStop(0.68, 'rgba(255,220,150,.22)'); q.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = q; c.fillRect(0, 0, n, n);
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.8)';
    const cut = rng(41); for (let i = 0; i < 46; i++) { c.beginPath(); c.ellipse(cut() * n, n * (0.2 + cut() * 0.65), 8 + cut() * 26, 1 + cut() * 3, (cut() - 0.5) * 0.2, 0, TAU); c.fill(); }
  });
  const moon = add(g, new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: reflect, transparent: true, depthWrite: false }), 4.6, -0.86, 25.8); moon.rotation.set(-Math.PI / 2, 0, Math.PI / 4); fx(moon); live(moon);
  anim.push((t, wld) => { moon.visible = wld.ball.y < 6 && wld.checkIndex < 5; moon.scale.y = 1 + Math.sin(t * 2.6) * 0.07; });
  // 岸の岩と葦
  const rocks = [], reeds = [];
  for (let i = 0; i < 46; i++) { const x = 4 + r() * 10, z = r() < 0.5 ? 18 + r() * 2.4 : 27 + r() * 2; rocks.push([x, -0.8, z, 0.25 + r() * 0.6, 0.2 + r() * 0.35, 0.25 + r() * 0.6, r() * 3, pick(r, ['#6a7284', '#565e70', '#7a8090'])]); }
  for (let i = 0; i < 160; i++) { const x = 2 + r() * 13, z = 17 + r() * 2.6; reeds.push([x, -0.45, z, 1, 0.5 + r(), 1, 0, pick(r, ['#4a6a58', '#6a8a6a'])]); }
  frog(g, anim, 9, -0.1, 29);
  g.add(scatter(pebbleGeo(), flatM('#ffffff'), rocks, false), scatter(new THREE.CylinderGeometry(0.01, 0.035, 1.4, 4, 1, true), flatM('#ffffff'), reeds, false));
  // 砧の石と布、打つ木づち
  const stone = flatM('#4a4a52', { roughness: 0.4 }), wood = flatM('#b07840', { roughness: 0.5 }), linen = clothMat('linen', 'white', 0.35, 1);
  for (const [x, z, off] of PADS) {
    add(g, CYL(1.05, 1.15, 0.16, 28), stone, x, 2.32, z);
    const c = add(g, CYL(0.82, 0.82, 0.05, 28), linen, x, 2.42, z); c.castShadow = false;
    const pivot = live(new THREE.Group()); pivot.position.set(x, 3.9, z - 1.9); g.add(pivot);
    add(pivot, CYL(0.07, 0.07, 2, 8), wood, 0, -0.35, 0.95).rotation.x = Math.PI / 2 + 0.35;
    add(pivot, CYL(0.2, 0.2, 0.95, 14), wood, 0, -0.7, 1.9);
    for (const s of [-1, 1]) add(g, CYL(0.08, 0.1, 2.2, 7), wood, x + s * 0.4, 2.9, z - 1.9);
    mallets.push([pivot, off]);
  }
  anim.push((t, wld) => { for (const [p, off] of mallets) { const k = ((wld.t + off) % BEAT) / BEAT; p.rotation.x = k < 0.12 ? 0.55 : k < 0.45 ? 0.55 - smooth(0.12, 0.45, k) * 1.55 : k < 0.9 ? -1 : -1 + smooth(0.9, 1, k) * 1.55; } });
  const woman = person({ top: '#c88890', bottom: '#3a4468', size: 1.2, sit: true, arm: 0.45 }); woman.position.set(8.1, 2.3, 20); woman.rotation.y = -Math.PI / 2; g.add(woman);
  add(g, BOX(3.6, 3.2, 1.6), flatM('#3c3a48'), 8.1, 0.7, 20.2);
  // 川辺の灯り
  for (const [x, z] of [[12, 26.4], [5.4, 26.4], [14.6, 20.4]]) { add(g, CYL(0.05, 0.05, 1.5, 6), wood, x, 3, z); add(g, CYL(0.25, 0.25, 0.45, 10), M('lantern', { color: '#ffd090', emissive: lin('#ffb050'), emissiveIntensity: 1.8 }), x, 3.9, z); for (const y of [3.66, 4.14]) add(g, CYL(0.3, 0.3, 0.07, 24), wood, x, y, z); for (let i = 0; i < 4; i++) add(g, BOX(0.035, 0.46, 0.035), wood, x + Math.cos(i * 1.57 + 0.6) * 0.255, 3.9, z + Math.sin(i * 1.57 + 0.6) * 0.255); }
}

// 瓦の筋に沿う雪。解けた所は筋の頭だけが細長くのぞき、軒先では丸く垂れる
function roofSnow(g, at, z0, len, r) {
  // 3 列で 1 筋。真ん中の列が丸瓦の頭に重なり、下の瓦の並びがうっすら出る
  const n = Math.floor((len - 0.14) / 0.14), ts = [0.03, 0.2, 0.4, 0.6, 0.79, 0.93, 1.0, 1.045, 1.058, 1.015];
  // 軒先の丸み。[持ち上げる高さの倍率, 垂れる量]
  const lip = [[1.12, 0], [1.1, 0.01], [0.75, 0.04], [0.2, 0.1], [0, 0.11]];
  const parts = [-1, 1].map((s) => {
    const pos = [], col = [], index = [];
    for (let i = 0; i <= n; i++) {
      const z = z0 + 0.06 + 0.14 * i, peak = i % 3 === 1, end = i === 0 || i === n;
      const swell = Math.sin(z * 2.3 + s * 1.7) * 0.022 + Math.sin(z * 5.9 + s) * 0.012;
      ts.forEach((t, j) => {
        const [k, drop] = j < 5 ? [1, 0] : lip[j - 5];
        const thick = (0.21 + (peak ? 0.034 : -0.018) * (0.25 + t) + swell + Math.sin(t * 7 + z * 1.9 + s) * 0.024 + Math.sin(t * 13 - z * 3.7) * 0.016) * (end ? 0.35 : 1);
        const lift = thick * k - drop * (peak ? 1.35 : 0.85);
        const q = at(s, t + (j > 5 && peak ? 0.012 : 0), z, lift, 7.4 + Math.max(0, lift));
        const v = (peak ? 1 : 0.97 - 0.04 * t) * (0.97 + 0.03 * Math.sin(t * 9 + z * 2.6)) * (j > 7 ? 0.8 : 1);
        pos.push(q.x, q.y, q.z); col.push(v, v * 1.005, Math.min(1, v * 1.04));
        if (i && j) { const a = i * ts.length + j, o = a - ts.length; index.push(...(s > 0 ? [o - 1, a - 1, o, o, a - 1, a] : [o - 1, o, a - 1, a - 1, o, a])); }
      });
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(index); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    geo.computeVertexNormals(); return geo;
  });
  add(g, mergeGeometries(parts), M('roofsnow', { vertexColors: true, color: '#e2e4ea', roughness: 0.85, emissive: lin('#242a3c') })).castShadow = false;
}

// 壁と妻側。軒の下は影を焼き、妻の三角は土壁に梁・束・破風板、軒には垂木の端
function gable(g, at, cx, z0, z1, top, half, drop) {
  const w = half * 1.5, mid = (z0 + z1) / 2, wide = z1 - z0 - 0.6, N = 14, pos = [], col = [], index = [];
  const under = (x) => { const t = Math.abs(x - cx) / half; return top - drop * t - 0.14 * Math.sin(Math.PI * t) - 0.08; };
  const plaster = '#e8e0d0', earth = '#c09060';
  const rows = (x) => { const u = under(x), e = top - 1.8; return [[-0.3, plaster, 0.8], [0.6, plaster, 1], [e - 0.55, plaster, 1], [e, plaster, 0.72], [e, earth, 1], [Math.max(e, u - 0.45), earth, 0.85], [u, earth, 0.3]]; };
  const strip = (points, flip) => {
    const first = pos.length / 3, h = rows(cx).length;
    points.forEach(([x, z], i) => {
      for (const [y, c, k] of rows(x)) { pos.push(x, y, z); const q = lin(c); col.push(q.r * k, q.g * k, q.b * k); }
      if (i) for (let j = 1; j < h; j++) { const q = first + i * h + j, o = q - h; index.push(...(flip ? [o - 1, o, q - 1, q - 1, o, q] : [o - 1, q - 1, o, o, q - 1, q])); }
    });
  };
  const across = Array.from({ length: N + 1 }, (_, i) => cx + w * (i / N - 0.5));
  strip(across.map((x) => [x, mid + wide / 2]), false); strip(across.map((x) => [x, mid - wide / 2]), true);
  strip([[cx + w / 2, mid - wide / 2], [cx + w / 2, mid + wide / 2]], true); strip([[cx - w / 2, mid - wide / 2], [cx - w / 2, mid + wide / 2]], false);
  const geo = new THREE.BufferGeometry(); geo.setIndex(index);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  const flat = geo.toNonIndexed(); flat.computeVertexNormals(); flat.setIndex([...Array(flat.attributes.position.count).keys()]);
  add(g, flat, flatM('#ffffff', { kind: 'stone', vertexColors: true }));

  const timber = [], ends = [], barge = [], lattice = [], tall = top - 2.95;
  const rails = (ww, x, z, turn) => { const n = Math.max(1, Math.round(tall / 0.72)); for (let j = 1; j <= n; j++) lattice.push(moved(turn ? BOX(0.05, 0.045, ww) : BOX(ww, 0.045, 0.05), x, 1.3 + tall * j / (n + 1), z)); lattice.push(moved(BOX(0.045, tall, 0.045), x, 1.3 + tall / 2, z)); };
  for (const s of [-1, 1]) {
    for (const d of [-0.335, 0, 0.335]) rails(w * 0.3, cx + d * w, mid + s * (wide / 2 + 0.03), false);
    for (let k = 0; k < 3; k++) rails(wide / 3 - 0.2, cx + s * (w / 2 + 0.03), mid + wide * (k - 1) / 3, true);
  }
  add(g, mergeGeometries(lattice), flatM('#8a6a50', { kind: 'wood', roughness: 0.7 })).castShadow = false;
  for (const s of [-1, 1]) {
    const z = mid + s * (wide / 2 + 0.05);
    const post = (x, th) => { const y0 = top - 1.75, y1 = under(x) - 0.05; if (y1 > y0 + 0.1) timber.push(moved(BOX(th, y1 - y0, 0.12), x, (y0 + y1) / 2, z)); };
    post(cx, 0.22); for (const k of [-0.42, 0.42]) post(cx + k * half, 0.14);
    timber.push(moved(BOX(half * 1.05, 0.17, 0.16), cx, top - 1.02, z));
    for (const x of [cx, cx - 0.55 * half, cx + 0.55 * half]) { const end = CYL(0.13, 0.13, 0.55, 8).rotateX(Math.PI / 2); ends.push(moved(end, x, under(x) - 0.2, mid + s * (wide / 2 + 0.22))); }
    const ze = mid + s * ((z1 - z0) / 2 + 0.03);
    for (const side of [-1, 1]) barge.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => at(side, i / 6 * 1.06, ze, -0.13, 7.38))), 8, 0.11, 4));
    ends.push(moved(new THREE.ConeGeometry(0.2, 0.42, 6).rotateX(Math.PI), cx, Math.min(7.2, top - 0.34), ze + s * 0.06));
  }
  for (const side of [-1, 1]) {
    for (let z = z0 + 0.41; z < z1 - 0.2; z += 0.42) { const a = at(side, 0.62, z, -0.17, 7.3), b = at(side, 0.98, z, -0.17, 7.3), d = b.clone().sub(a), rafter = BOX(d.length(), 0.11, 0.13).rotateZ(Math.atan(d.y / d.x)); ends.push(moved(rafter, (a.x + b.x) / 2, (a.y + b.y) / 2, z)); }
    timber.push(moved(BOX(0.18, 0.22, wide + 0.3), cx + side * (w / 2 + 0.03), top - 1.34, mid));
  }
  add(g, mergeGeometries(timber), flatM('#4a3428')).castShadow = false; add(g, mergeGeometries(barge), flatM('#6a3c28', { kind: 'wood', roughness: 0.6 })).castShadow = false;
  add(g, mergeGeometries(ends), flatM('#d0a068', { kind: 'wood', roughness: 0.7 })).castShadow = false;
}

// 瓦の屋根。棟 (cx) に沿って z0〜z1、両側へ half だけ下る
// [中心 x, z の手前, z の奥, 棟の高さ, 半幅]
const HOUSES = [[0.5, 13.6, 25.6, 7.45, 3.2], [-0.2, -0.6, 7.2, 7.4, 3.4], [-8.5, 16, 23, 4.6, 2.6], [8, 4, 12, 4.2, 2.8]];

// 家が建つ石積みの島
function isle(g, cx, cz, w, d, stones, tufts) {
  const r = rng(Math.round(cx * 13 + cz) + 211);
  add(g, new RoundedBoxGeometry(w, 0.7, d, 3, 0.28), (mats.isle ||= earthy(phys({ color: '#a8a49a', roughness: 0.95 }), 'isle', 'position')), cx, -0.92, cz).castShadow = false;
  const rim = (k) => { const l = k * 2 * (w + d); return l < w ? [l - w / 2, -d / 2] : l < w + d ? [w / 2, l - w - d / 2] : l < 2 * w + d ? [w / 2 - (l - w - d), d / 2] : [-w / 2, d / 2 - (l - 2 * w - d)]; };
  for (let i = 0; i < 64; i++) { const [x, z] = rim(i / 64), s = 0.2 + r() * 0.2; stones.push([cx + x, -0.85 + (i % 2) * 0.16, cz + z, s, s * 0.75, s, r() * 3, pick(r, ['#8a8c92', '#a8a296', '#6a6c74'])]); }
  patches(tufts, r, 14, (k) => { const [x, z] = rim(k); return [cx + x * 0.88, cz + z * 0.9]; }, 0.7, -0.42, 1, ['#6c8040', '#a89c58']);
}

// 玉が乗る板の範囲 [x0, z0, x1, z1]。屋根はこの中で板より下に収める
const RIDE = [[-1, 14, 2, 21], [-2, 0, 2, 7], [-1, 21, 3, 25]];
function roof(g, cx, z0, z1, top, half) {
  const r = rng(z0 * 7 + 99), drop = 1.5, mid0 = (z0 + z1) / 2, len = z1 - z0;
  // s は左右、t は棟(0)から軒(1)、z は棟の向き
  const at = (s, t, z, lift = 0, cap = 7.4) => {
    const u = Math.min(1, Math.abs(z - mid0) / (len / 2)) ** 4, x = cx + s * (half * t + 0.25 * u * t ** 3);
    let y = top - drop * t - 0.14 * Math.sin(Math.PI * t) + u * (0.32 + 0.3 * t * t) + lift;
    if (RIDE.some(([a, b, c, d]) => x > a - 0.2 && x < c + 0.2 && z > b - 0.2 && z < d + 0.2)) y = Math.min(y, cap);
    return V3(x, y, z);
  };
  const tube = (pts, rad, m, sides = 5) => { const q = add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.ceil(pts.length * 1.3), rad, sides), m); q.castShadow = false; return q; };
  const tile = flatM('#4a4846', { roughness: 0.5 }), ridge = flatM('#2e2c2c', { roughness: 0.55 }), tiles = [];
  const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  for (const s of [-1, 1]) {
    const sheet = new THREE.PlaneGeometry(1, 1, 6, 16), p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) { const q = at(s, s * (p.getX(i) + 0.5) + (s < 0 ? 1 : 0), z0 + len * (p.getY(i) + 0.5), -0.05); p.setXYZ(i, q.x, q.y, q.z); }
    sheet.computeVertexNormals();
    add(g, sheet, flatM('#34322f', { roughness: 0.65, side: THREE.DoubleSide }));
    for (let z = z0 + 0.2; z < z1; z += 0.42) {
      tiles.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(span(3, (t) => at(s, t * 1.11, z))), 2, 0.1, 4));
      tiles.push(new THREE.CircleGeometry(0.11, 5).rotateY(s * Math.PI / 2).translate(...at(s, 1.11, z).toArray()));
    }
    tube(span(12, (k) => at(s, 1, z0 + len * k, -0.02)), 0.11, ridge);
    for (const z of [z0 + 0.06, z1 - 0.06]) tube(span(4, (t) => at(s, t, z, 0.07)), 0.13, ridge);
  }
  add(g, mergeGeometries(tiles), tile).castShadow = false;
  tube(span(14, (k) => at(1, 0, z0 - 0.1 + (len + 0.2) * k, 0.02)), 0.14, ridge, 8);
  roofSnow(g, at, z0, len, r);
  gable(g, at, cx, z0, z1, top, half, drop);
  // 白い壁と黒い柱
  const post = flatM('#4a3428');
  add(g, BOX(half * 1.75, 1.5, z1 - z0), flatM('#8e8880', { kind: 'stone' }), cx, -1.05, (z0 + z1) / 2);
  const posts = [];
  for (let z = z0 + 0.3; z <= z1 - 0.3; z += (z1 - z0 - 0.6) / 3) for (const s of [-1, 1]) posts.push(moved(BOX(0.22, top - 1.6, 0.22), cx + s * half * 0.76, (top - 1.6) / 2 - 0.3, z));
  add(g, mergeGeometries(posts), post).castShadow = false;
  // 梁、腰板、石積みの土台、戸
  const beams = [], blocks = [], mid = (z0 + z1) / 2, wide = z1 - z0 - 0.6, br = rng(Math.round(cx * 7 + z0 * 3) + 101);
  for (const s of [-1, 1]) {
    const x = cx + s * half * 0.76;
    for (const [y, h] of [[top - 1.75, 0.2], [1.25, 0.11], [-0.2, 0.16]]) beams.push(moved(BOX(0.14, h, wide), x, y, mid));
    for (let z = z0 + 0.55; z < z1 - 0.5; z += 0.42) beams.push(moved(BOX(0.07, 1.4, 0.3), x, 0.55, z));
    for (let z = z0 + 0.35; z < z1 - 0.3; z += 0.62) for (let j = 0; j < 3; j++) blocks.push([cx + s * half * 0.875, -1.5 + j * 0.46, z + (j % 2) * 0.3, 0.09, 0.18 + br() * 0.05, 0.25 + br() * 0.05, 0, pick(br, ['#a8a296', '#8a847c', '#77726c'])]);
  }
  for (const s of [-1, 1]) {
    const z = mid + s * (wide / 2 + 0.02), w = half * 1.5;
    for (const [y, h] of [[top - 1.75, 0.2], [1.25, 0.11], [-0.2, 0.16]]) beams.push(moved(BOX(w, h, 0.12), cx, y, z));
    for (const d of [-0.5, -0.17, 0.17, 0.5]) beams.push(moved(BOX(0.13, top - 1.6, 0.14), cx + d * w, (top - 1.6) / 2 - 0.3, z));
    for (const d of [-0.11, 0, 0.11]) beams.push(moved(BOX(w * 0.1, 1.45, 0.08), cx + d * w, 0.52, z));
    add(g, new THREE.TorusGeometry(0.09, 0.022, 6, 12), flatM('#d8a850', { metalness: 0.8, roughness: 0.3 }), cx, 0.6, z + s * 0.08).castShadow = false;
  }
  add(g, mergeGeometries(beams), post).castShadow = false;
  g.add(scatter(pebbleGeo(), flatM('#ffffff', { kind: 'stone' }), blocks, false));
  for (const s of [-1, 1]) { const win = add(g, BOX(0.08, 1.1, 1.2), M('win', { color: '#ffd890', emissive: lin('#ffb858'), emissiveIntensity: 1.3 }), cx + s * half * 0.76, 2.2, (z0 + z1) / 2); win.castShadow = false; }
  const frame = [];
  for (const s of [-1, 1]) {
    const x = cx + s * (half * 0.76 + 0.08), z = (z0 + z1) / 2;
    for (const y of [1.62, 2.78]) frame.push(moved(BOX(0.2, 0.12, 1.45), x, y, z));
    for (const d of [-0.66, -0.22, 0.22, 0.66]) frame.push(moved(BOX(0.1, 1.16, Math.abs(d) > 0.5 ? 0.12 : 0.04), x, 2.2, z + d));
    for (const y of [1.98, 2.42]) frame.push(moved(BOX(0.1, 0.04, 1.3), x, y, z));
    LAMPS.push([x + s * 0.7, 2.2, z]);
  }
  add(g, mergeGeometries(frame), post).castShadow = false;
}

function roofs(g, anim) {
  for (const h of HOUSES) roof(g, ...h);
  const stones = [], tufts = [];
  for (const [cx, z0, z1, , half] of HOUSES) isle(g, cx, (z0 + z1) / 2, half * 2.45, z1 - z0 + 1.2, stones, tufts);
  g.add(scatter(pebbleGeo(), flatM('#ffffff', { kind: 'stone' }), stones, false), meadow(tufts));
  // 床下の暖房の煙突と、けむり
  const brick = flatM('#8a6a60'), puffs = [], wisp = canvasTex(128, (c, n) => {
    const q = rng(5);
    for (let i = 0; i < 16; i++) {
      const x = n / 2 + (q() - 0.5) * n * 0.45, y = n / 2 + (q() - 0.5) * n * 0.45, rad = n * (0.12 + q() * 0.13), fade = c.createRadialGradient(x, y, 0, x, y, rad);
      fade.addColorStop(0, 'rgba(255,255,255,0.3)'); fade.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = fade; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
  for (const [x, z] of [[4.6, 17.4], [-5.2, 6.5]]) {
    add(g, BOX(0.8, 6.6, 0.8), brick, x, 3, z); add(g, BOX(1.1, 0.2, 1.1), flatM('#3a3836'), x, 6.4, z);
    for (let i = 0; i < 14; i++) { const q = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: wisp, color: '#d8dce8', transparent: true, depthWrite: false }))); g.add(q); puffs.push([q, x, z, i / 14]); }
  }
  anim.push((t) => { for (const [q, x, z, p] of puffs) {
    const k = (t * 0.1 + p) % 1;
    q.position.set(x + k * k * 2.2 + Math.sin(t * 0.9 + k * 7) * 0.3 * k, 6.55 + k * 4.2, z - k * k);
    q.scale.setScalar(0.5 + k * 2.3); q.material.rotation = p * 9 + t * 0.25 * (p > 0.5 ? 1 : -1); q.material.opacity = 0.85 * Math.min(1, k * 9) * (1 - k) ** 1.3;
  } });
  add(g, new RoundedBoxGeometry(0.9, 0.16, 1, 2, 0.07), flatM('#e8ecf6'), 2.35, 7.6, 16.2);
  snowman(g, 2.3, 7.7, 16.2);
  // かささぎ
  const black = flatM('#1a1c28', { roughness: 0.35 }), white = flatM('#ffffff');
  [[2.3, 7.75, 19.4, 0.6], [-1.6, 7.6, 12.2, 2.6], [2.2, 7.6, 2.4, -0.4]].forEach(([x, y, z, a], i) => {
    const b = new THREE.Group();
    add(b, BALL(0.24, 12), black, 0, 0.24).scale.set(1.3, 0.9, 0.9); add(b, BALL(0.18, 10), white, 0.06, 0.18).scale.set(1.2, 0.8, 1.05);
    add(b, BALL(0.14, 10), black, 0.3, 0.45); add(b, new THREE.ConeGeometry(0.05, 0.18, 6), black, 0.48, 0.45).rotation.z = -Math.PI / 2;
    const tail = add(b, BOX(0.6, 0.05, 0.14), flatM('#24406a'), -0.55, 0.38); tail.rotation.z = -0.4;
    live(b); b.position.set(x, y, z); b.rotation.y = a; b.scale.setScalar(1.15); g.add(b);
    anim.push((t) => { b.position.y = y + Math.max(0, Math.sin(t * 3 + i * 2)) ** 6 * 0.25; tail.rotation.z = -0.4 + Math.sin(t * 5 + i) * 0.15; });
  });
  // 雪
  const r = rng(61), flakes = scatter(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: '#ffffff' }), Array.from({ length: 160 }, () => [0, 0, 0]), false), seeds = Array.from({ length: 160 }, () => [-7 + r() * 16, r(), -1 + r() * 26]);
  flakes.frustumCulled = false; g.add(fx(flakes));
  const o = new THREE.Object3D();
  anim.push((t) => { seeds.forEach(([x, p, z], i) => { const k = (p + t * 0.07) % 1; o.position.set(x + Math.sin(t + i) * 0.3, 14 - k * 9, z); o.updateMatrix(); flakes.setMatrixAt(i, o.matrix); }); flakes.instanceMatrix.needsUpdate = true; });
}

// ゆるくうねる丘
function knoll() {
  const geo = new THREE.SphereGeometry(1, 36, 12, 0, TAU, 0, Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (Math.sin(x * 7 + z * 3) * Math.sin(z * 6 - x * 2) * 0.09 + Math.sin(x * 15) * Math.sin(z * 13) * 0.025) * (1 - y ** 6);
    p.setXYZ(i, x * k, y < 0.01 ? -0.03 : y, z * k);
  }
  const c = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 9 + z * 5) * Math.sin(z * 7 - x * 4), v = 0.72 + 0.3 * y + 0.16 * Math.sin(x * 4 - z * 6);
    c.push(v * (n > 0.35 ? 1.35 : 1), v * (n > 0.35 ? 1.08 : 1), v * (n < -0.45 ? 1.25 : 0.95));
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  geo.computeVertexNormals(); return geo;
}

// 丘の上の松。幹を曲げ、葉は平たい段にする
function pines(g, list) {
  const trunk = [], crown = [], r = rng(83);
  for (const [x, y, z, s] of list) {
    trunk.push([x, y + 0.9 * s, z, s, s, s, 0, '#6a4a36']);
    for (let i = 0; i < 4; i++) crown.push([x + (r() - 0.5) * 1.1 * s, y + (1.5 + i * 0.38) * s, z + (r() - 0.5) * 1.1 * s, (1.05 - i * 0.18) * s, 0.3 * s, (1.05 - i * 0.18) * s, r() * 3, pick(r, ['#2e4a34', '#3c5a3a', '#2a4030'])]);
  }
  g.add(scatter(CYL(0.1, 0.2, 2, 6), flatM('#ffffff', { kind: 'wood' }), trunk), scatter(BALL(1, 10), flatM('#ffffff', { kind: 'stone' }), crown));
}

// 丘の裾の半径。崖の上の縁をこれに合わせないと、すき間から空が見える
const rimK = (x, z) => 1 + Math.sin(x * 7 + z * 3) * Math.sin(z * 6 - x * 2) * 0.09 + Math.sin(x * 15) * Math.sin(z * 13) * 0.025;
// 縦の割れ目で分かれた丸い岩の塊。カメラから見えない裏側は作らない
const ARC0 = -1.5, ARC = 4.6;
function crag(h, foot, R, seed) {
  const N = Math.round(R * ARC * 1.6), ROWS = 9, r = rng(seed), cols = [];
  for (let i = 0; i <= N;) {
    const w = 3 + (r() * 6 | 0), cracks = [2 + (r() * 3 | 0)];
    if (r() < 0.6) cracks.push(cracks[0] + 2 + (r() * 3 | 0));
    cols.push({ i, w, cracks, d: (r() - 0.45) * 0.9, step: [0, 1, 2].map(() => (r() - 0.5) * 0.75), tint: [0, 1, 2].map(() => 0.78 + r() * 0.45), lift: (r() - 0.5) * 0.7 });
    i += w;
  }
  const geo = new THREE.CylinderGeometry(1, foot, h, N, ROWS, true, ARC0, ARC), p = geo.attributes.position, col = [];
  for (let n = 0; n < p.count; n++) {
    const i = n % (N + 1), j = ROWS - (n / (N + 1) | 0), y = j / ROWS, c = cols.findLast((q) => q.i <= i), t = (i - c.i) / c.w;
    const block = c.cracks.filter((k) => j > k).length, groove = i === c.i, crack = c.cracks.includes(j), th = ARC0 + i / N * ARC;
    let off = groove ? -0.55 : c.d + c.step[block] + 0.55 * Math.sin(Math.PI * t) ** 0.35 - 0.3 + (r() - 0.5) * 0.1;
    if (crack) off = Math.min(off, c.d) - 0.45;
    const top = j === ROWS, k = top ? rimK(Math.sin(th), Math.cos(th)) - 0.012 : foot + (1 - foot) * y + off / R * (j === ROWS - 1 ? 0.5 : 1);
    p.setXYZ(n, Math.sin(th) * k, p.getY(n) + (top || j === 0 ? 0 : c.lift * h / ROWS * 0.6), Math.cos(th) * k);
    const v = (groove || crack ? 0.5 : c.tint[block]) * (0.72 + 0.34 * y), moss = y > 0.74 + r() * 0.22 || (crack && r() < 0.3);
    col.push(...(moss ? [v * 0.55, v * 0.82, v * 0.36] : [v * 1.02, v, v * (block % 2 ? 0.94 : 1.08)]));
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals(); return geo;
}

// 崖の縁から垂れる草と、足もとに崩れて積もった石
function cliffTrim(g, list) {
  const r = rng(91), hang = [], tufts = [], fallen = [];
  for (const [x, z, rx, rz, h, foot] of list) {
    const at = (th, k) => [x + Math.sin(th) * k * rx, z + Math.cos(th) * k * rz];
    for (let i = 0; i < 16; i++) {
      const th = -0.9 + (i + r() * 0.8) / 16 * 3.4, k = rimK(Math.sin(th), Math.cos(th)), [px, pz] = at(th, k + 0.02);
      for (let j = 0; j < 4; j++) {
        const len = 0.3 + r() * r() * 1.3, [qx, qz] = at(th + (r() - 0.5) * 0.14, k + 0.01 + r() * 0.03);
        hang.push([qx, h - len / 2 + 0.08, qz, 1, len, 1, 0, pick(r, ['#8a8c34', '#a89440', '#687a2c', '#c4aa58'])]);
      }
      if (i % 2 === 0) tufts.push([px, h - 0.15, pz, 0.9 + r() * 0.5, 0.8, 0.9 + r() * 0.5, (r() - 0.5) * 0.9, pick(r, ['#d8e0b0', '#ffe8b8', '#ffffff'])]);
    }
    for (let i = 0; i < 8; i++) {
      const th = -0.6 + r() * 2.8, big = i < 4, w = big ? 0.8 + r() * 0.7 : 0.25 + r() * 0.4, [px, pz] = at(th, foot + (big ? 0 : 0.5) / rx);
      fallen.push([px, -1.5 + (big ? r() * 0.9 : r() * 0.3), pz, w * (0.8 + r() * 0.6), w * (0.6 + r() * 0.3), w, r() * TAU, pick(r, ['#8c7a66', '#a08e78', '#76685a'])]);
    }
  }
  const stone = new THREE.SphereGeometry(1, 7, 5), p = stone.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * Math.sin(x * 4 + z * 3) * Math.sin(y * 5 - z * 2); p.setXYZ(i, x * k, y * k, z * k); }
  stone.computeVertexNormals();
  g.add(scatter(new THREE.CylinderGeometry(0.05, 0.004, 1, 3, 1, true), flatM('#ffffff', { kind: 'cloth', side: THREE.DoubleSide }), hang, false), cards('bush', leaves, tufts), scatter(stone, flatM('#ffffff', { kind: 'stone', roughness: 0.95 }), fallen, false));
}

// 丘の草と崖の色むら。座標は bake 後の面の座標
function mottle(m, key, code) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.vertexShader = 'varying vec3 vHs;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHs = position;');
    sh.fragmentShader = 'varying vec3 vHs;\n' + NOISE + `
vec3 tw;
float tf(float k, float o) { return dot(tw, vec3(fbm(vHs.zy * k + o), fbm(vHs.xz * k + o), fbm(vHs.xy * k + o))); }
float tn(float k, float o) { return dot(tw, vec3(nz(vHs.zy * k + o), nz(vHs.xz * k + o), nz(vHs.xy * k + o))); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{ ${code} }`);
  };
  m.customProgramCacheKey = () => 'mottle-' + key;
  return m;
}

function hill(g, anim, hang) {
  const turf = T('grass').clone(); turf.repeat.set(7, 3); turf.wrapS = turf.wrapT = THREE.RepeatWrapping; turf.needsUpdate = true;
  const grass = M('hill', { vertexColors: true, color: '#a4a890', map: turf, bumpMap: turf, bumpScale: 5, roughness: 0.95 });
  const rock = flatM('#92806c', { kind: 'stone', roughness: 0.95, vertexColors: true }), cliffs = [];
  if (!grass.userData.mottled) {
    grass.userData.mottled = true;
    mottle(grass, 'turf', `tw = pow(abs(normalize(cross(dFdx(vHs), dFdy(vHs)))), vec3(4.0)); tw /= tw.x + tw.y + tw.z;
      float big = tf(0.42, 0.0), mid = tf(1.5, 7.0), fine = tn(9.0, 0.0);
      diffuseColor.rgb *= 0.68 + 0.44 * mid + 0.3 * fine;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.7, 1.45, 0.8), smoothstep(0.5, 0.68, mid) * 0.7);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.75, 0.6), smoothstep(0.5, 0.62, tf(0.8, 19.0)));
      float soil = smoothstep(0.56, 0.64, big + (fine - 0.5) * 0.14);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.085, 0.036) * (0.6 + 0.8 * tn(5.0, 0.0)), soil * 0.85);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.3, 0.24), smoothstep(0.7, 0.78, tn(4.5, 3.0)) * soil);`);
    mottle(rock, 'crag', `float u = (vHs.x + vHs.z) * 0.9, warp = fbm(vec2(u * 0.35, vHs.y * 0.3));
      float band = vHs.y * 1.35 + warp * 2.6, seam = smoothstep(0.0, 0.16, abs(fract(band) - 0.5) - 0.3);
      diffuseColor.rgb *= 0.72 + 0.5 * nh(vec2(floor(band), 3.0)) + 0.22 * (nz(vec2(u, vHs.y) * 4.0) - 0.5);
      diffuseColor.rgb *= 1.0 - 0.14 * seam;
      diffuseColor.rgb *= 1.0 - 0.18 * smoothstep(0.8, 0.95, 1.0 - abs(nz(vec2(u * 1.7 + warp * 2.0, vHs.y * 0.35)) * 2.0 - 1.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.1, 0.025), smoothstep(0.55, 0.68, fbm(vec2(u * 0.8, vHs.y * 1.6) + 31.0)) * 0.8);`);
  }
  for (const [x, z, rx, ry, rz, y] of [[-6, 0.5, 6.5, 4, 4, 7.45], [-16, -6, 10, 6, 9, 5.9], [-27, 4, 8, 4, 8, 4], [-22.5, -12.5, 9, 4.2, 9, 6.2]]) {
    const h = y - (rx === 10 || rx === 8 ? 1 : 0);
    const mound = add(g, knoll(), grass, x, h, z); mound.scale.set(rx, ry, rz); mound.castShadow = false;
    const foot = rz === 4 ? 0.8 : 1.3;
    const cliff = add(g, crag(h + 1.8, foot, (rx + rz) / 2, 70 + rx * 3 | 0), rock, x, (h - 1.8) / 2, z); cliff.scale.set(rx, 1, rz); cliff.castShadow = false;
    cliffs.push([x, z, rx, rz, h, foot]);
  }
  const r = rng(71), tufts = [], flowers = [];
  // 丘の面の向きがカメラに背を向けているか
  const behind = (px, py, pz, x, z, rx, ry, rz, h) => (px - x) / rx ** 2 + 0.98 * (py - h) / ry ** 2 + (pz - z) / rz ** 2 < -0.02;
  for (let i = 0; i < 420; i++) {
    const a = r() * TAU, q = Math.sqrt(r()), x = -16 + Math.cos(a) * q * 9.6, z = -6 + Math.sin(a) * q * 8.6, y = 4.9 + Math.sqrt(Math.max(0, 1 - q * q)) * 6;
    if (Math.hypot(x + 16.4, z + 6.8) < 4.6 || behind(x, y, z, -16, -6, 10, 6, 9, 4.9)) continue;
    (i % 4 ? tufts : flowers).push(i % 4 ? [x, y + 0.2, z, 1, 0.5 + r(), 1, r() * 3, pick(r, ['#d8b860', '#f0d488', '#a89848'])] : [x, y + 0.25, z, 0.1, 0.1, 0.1, 0, pick(r, ['#ffffff', '#f0a0b8', '#c8a8e8'])]);
  }
  g.add(meadow(tufts.map(([x, y, z, sx, sy, sz, ry, c]) => [x, y, z, 1.5, sy * 1.5, 1.5, ry, c])), scatter(new THREE.OctahedronGeometry(1), flatM('#ffffff'), flowers, false));
  const reeds = [], plumes = [], stones = [];
  for (const [x, z, rx, ry, rz, h, n] of [[-6, 0.5, 6.5, 4, 4, 7.45, 36], [-16, -6, 10, 6, 9, 4.9, 46], [-27, 4, 8, 4, 8, 3, 40], [-22.5, -12.5, 9, 4.2, 9, 6.2, 36]]) {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, q = 0.55 + r() * 0.43, px = x + Math.cos(a) * q * rx, pz = z + Math.sin(a) * q * rz, py = h + ry * Math.sqrt(1 - q * q);
      if (Math.hypot(px + 16.4, pz + 6.8) < 5 || Math.hypot(px + 6, pz - 0.5) < 2.6 || behind(px, py, pz, x, z, rx, ry, rz, h)) continue;
      if (i % 9 === 0) { stones.push([px, py, pz, 0.25 + r() * 0.4, 0.2 + r() * 0.2, 0.25 + r() * 0.4, r() * 3, pick(r, ['#8a8076', '#a09482'])]); continue; }
      for (let k = 0; k < 2; k++) { const dx = (r() - 0.5) * 0.4, dz = (r() - 0.5) * 0.4, t = 0.6 + r() * 0.6; reeds.push([px + dx, py + t / 2, pz + dz, 1, t, 1, 0, '#c8aa66']); plumes.push([px + dx, py + t + 0.12, pz + dz, 0.08, 0.22, 0.08, 0, pick(r, ['#f4e8cc', '#e8d4b0'])]); }
    }
  }
  g.add(scatter(new THREE.CylinderGeometry(0.012, 0.03, 1, 3, 1, true), flatM('#ffffff'), reeds, false), scatter(new THREE.OctahedronGeometry(1), flatM('#ffffff', { emissive: lin('#302418') }), plumes, false), scatter(pebbleGeo(), flatM('#ffffff', { kind: 'stone' }), stones));
  const bush = [], br = rng(57);
  for (const [x, z, rx, ry, rz, h, n] of [[-6, 0.5, 6.5, 4, 4, 7.45, 22], [-16, -6, 10, 6, 9, 4.9, 44], [-27, 4, 8, 4, 8, 3, 24], [-22.5, -12.5, 9, 4.2, 9, 6.2, 26]]) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + br() * 0.4, q = 0.72 + br() * 0.27, px = x + Math.cos(a) * q * rx, pz = z + Math.sin(a) * q * rz, py = h + ry * Math.sqrt(1 - q * q);
      if (Math.hypot(px + 16.4, pz + 6.8) < 5.2 || (px > -11.5 && px < 0 && pz > -1.5 && pz < 6)) continue;
      for (let k = 0; k < 3; k++) { const w = 0.7 + br() * 0.9; bush.push([px + (br() - 0.5) * 1.2, py + 0.15 + br() * 0.35, pz + (br() - 0.5) * 1.2, w, w * 0.85, w, (br() - 0.5) * 0.9, pick(br, ['#ffffff', '#d8e0b0', '#ffe8b8']), (br() - 0.5) * 0.5]); }
    }
  }
  g.add(cards('bush', leaves, bush));
  pines(g, [[-29, 6.6, 2, 1.5], [-31, 5.6, 6, 1.1], [-27.5, 6.8, -0.5, 1]]);
  // 風をはらんだ大きな布
  const sail = new THREE.PlaneGeometry(15, 8.5, 40, 24), p = sail.attributes.position, uv = sail.attributes.uv, base = [];
  for (let i = 0; i < p.count; i++) { base.push([p.getX(i), p.getY(i)]); uv.setXY(i, p.getX(i) / 15 + 0.5, p.getY(i) / 15 + 0.5); }
  const big = live(add(g, sail, clothMat('sail', 'sailq', 0.36, 0.97), -20.8, 16.6, -11.2, Math.PI / 4)); big.castShadow = false;
  const puff = (x, y, t) => { const u = x / 7.5, v = y / 4.25; return 4.6 * (1 - u * u) * (1 - v * v * 0.6) + Math.sin(t * 2.2 + x * 0.9 + y * 0.6) * 0.22 * (1 - u * u * u * u); };
  const wave = (t) => { for (let i = 0; i < p.count; i++) { const [x, y] = base[i], u = x / 7.5; p.setXYZ(i, x * (1 + 0.14 * (1 - (y / 4.25) ** 2)), y + (y > 0 ? 2.2 : -0.2) * (1 - u * u) * (y / 4.25) + 0.9 * (1 - u * u), puff(x, y, t)); } p.needsUpdate = true; sail.computeVertexNormals(); };
  hang.sail = big;
  // 両はしを引いて笑う、おばあさんと孫。布の下の角は、手の位置へ合わせる
  const ax = Math.SQRT1_2, TOP = 10.9, grips = [], trod = [], lying = [], feet = [];
  for (const [s, o, size] of [[-1, true, 2.5], [1, false, 2]]) {
    const lat = s * (7.4 + 0.57 * size), x = -20.8 + lat * ax + 2.3 * ax, z = -11.2 - lat * ax + 2.3 * ax, turn = s < 0 ? Math.PI / 4 - 0.4 : Math.PI * 1.25 + 0.4;
    add(g, knoll(), grass, x, TOP - 5, z).scale.set(4.5, 5, 4.5);
    const cliff = add(g, crag(TOP - 3.2, 1.3, 4.4, 85 + s), rock, x, (TOP - 6.8) / 2, z); cliff.scale.set(4.4, 1, 4.4); cliff.castShadow = false;
    cliffs.push([x, z, 4.4, 4.4, TOP - 5, 1.2]);
    const q = person({ top: o ? '#7a8aa8' : '#f0a838', bottom: o ? '#4a4a5c' : '#4a7a6a', old: o, size, pull: true });
    live(q); bake(q); q.position.set(x, TOP - 0.1, z); q.rotation.y = turn; g.add(q);
    const cx = Math.cos(turn), cz = -Math.sin(turn), hand = V3(x + cx * 0.92 * size, TOP - 0.1 + 1.41 * size, z + cz * 0.92 * size);
    const dx = hand.x + 20.8, dz = hand.z + 11.2; grips[s < 0 ? 0 : 1] = V3((dx - dz) * ax, hand.y - 16.6, (dx + dz) * ax);
    for (const f of [0.55, -0.44]) feet.push([x + cx * f * size, TOP + 0.02, z + cz * f * size, 0.38 * size, 0.3 * size]);
    feet.push([x, TOP, z, 0.8 * size, 0.7 * size]);
    trod.push([x, TOP - 0.03, z, 2.1, 1, 1.8]);
    const rr = rng(131 + s);
    for (let i = 0; i < 130; i++) { const a = rr() * TAU, d = 0.5 + Math.sqrt(rr()) * 2.3, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = TOP - 5 + 5 * Math.sqrt(1 - d * d / 20.25);
      if (d < 1.9) lying.push([px, py + 0.04, pz, 1, 0.8 + rr(), 1, a, pick(rr, ['#e8d088', '#c8b060', '#a89848']), Math.PI / 2]); else lying.push([px, py + 0.2, pz, 1.1, 0.7 + rr() * 0.6, 1.1, a, pick(rr, ['#d8b860', '#a89848', '#f0d488'])]); }
  }
  const pressed = new THREE.CircleGeometry(1, 32); pressed.rotateX(-Math.PI / 2);
  g.add(fx(scatter(pressed, M('pressed', { color: '#b8a060', transparent: true, opacity: 0.55, depthWrite: false, roughness: 1 }), trod, false)), meadow(lying.map(([x, y, z, sx, sy, sz, ry, c, rx]) => [x, y, z, 1.4, sy * 1.3, 1.4, ry, c, rx])));
  contact(g, feet);
  cliffTrim(g, cliffs);
  // 布のふちの藍の縁取り。角は手の中で交わる
  const rim = [];
  for (let c = 0; c < 40; c++) rim.push([c, c + 1], [24 * 41 + c, 24 * 41 + c + 1]);
  for (let r = 0; r < 24; r++) rim.push([r * 41, (r + 1) * 41], [r * 41 + 40, (r + 1) * 41 + 40]);
  const hem = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), flatM('#34406e', { kind: 'cloth' }), rim.length), seg = new THREE.Object3D();
  hem.frustumCulled = false; big.add(hem);
  // 角に近いほど手の位置へ寄せる
  const puffed = (t) => {
    wave(t);
    for (let i = 0; i < p.count; i++) {
      const [x, y] = base[i], v = (1 - y / 4.25) / 2;
      for (const s of [-1, 1]) {
        const k = ((1 + s * x / 7.5) / 2) ** 4 * v ** 3, grip = grips[s < 0 ? 0 : 1];
        p.setXYZ(i, p.getX(i) + k * (grip.x - s * 7.5), p.getY(i) + k * (grip.y + 4.25), p.getZ(i) + k * grip.z);
      }
    }
    sail.computeVertexNormals();
    rim.forEach(([i, j], n) => {
      const from = V3().fromBufferAttribute(p, i), d = V3().fromBufferAttribute(p, j).sub(from), len = d.length();
      seg.position.copy(from).addScaledVector(d, 0.5); seg.quaternion.setFromUnitVectors(V3(0, 1, 0), d.divideScalar(len)); seg.scale.set(0.17, len * 1.25, 0.17); seg.updateMatrix(); hem.setMatrixAt(n, seg.matrix);
    });
    hem.instanceMatrix.needsUpdate = true;
  };
  puffed(0); anim.push(puffed);
}

// 遠くの山。濃さの違う 2 段
function mountains(g) {
  // なだらかな稜線を 4 重に。尾根の下は透けて、空の色が霧になる
  return [[11, -23, 71], [12.5, -17.8, 57], [14.5, -12.6, 3], [17, -11.2, 11], [20, -9.6, 23], [23.5, -8, 41]].map(([far, high, seed], n) => {
    const r = rng(seed), waves = [[0.11 + r() * 0.05, 1.3], [0.27 + r() * 0.08, 0.6], [0.73, 0.16]].map(([f, a]) => [f, a, r() * TAU]);
    const pos = [], col = [], index = [], rows = [[0, 1, 1], [1, 0.97, 1.03], [2.4, 0.62, 1.14], [4, 0.2, 1.25], [34, 0.2, 1.25]];
    for (let i = 0; i <= 150; i++) {
      const x = -45 + i * 0.6, y = high + waves.reduce((t, [f, a, o]) => t + Math.sin(x * f + o) * a, 0);
      for (const [drop, alpha, v] of rows) { pos.push(x, y - drop, 0); col.push(v, v, v, alpha); }
      if (i) for (let j = 0; j < rows.length - 1; j++) { const a = (i - 1) * rows.length + j, b = i * rows.length + j; index.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    // 稜線の松。まばらな林にして、手前の段ほど大きい
    const ridge = (x) => high + waves.reduce((t, [f, a, o]) => t + Math.sin(x * f + o) * a, 0);
    for (let x = -45; x < 45; x += 0.3 + r() * 0.25) {
      if (Math.sin(x * 0.9 + seed) + Math.sin(x * 0.37) < 0.1) continue;
      const h = (0.45 + r() * 0.65) * (1 - n * 0.1), y = ridge(x) - 0.12;
      for (const [base, top, w] of [[0, 0.65, 0.2], [0.35, 1, 0.14]]) {
        const k = pos.length / 3;
        pos.push(x - w * h, y + base * h, 0, x + w * h, y + base * h, 0, x, y + top * h, 0);
        for (let i = 0; i < 3; i++) col.push(0.86, 0.86, 0.9, 0.85);
        index.push(k, k + 1, k + 2);
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(index);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    const m = new THREE.MeshBasicMaterial({ fog: false, vertexColors: true, transparent: true });
    const q = new THREE.Mesh(geo, m); q.position.set(-far, 0, -far); q.rotation.y = Math.PI / 4; q.renderOrder = -4 - n; fx(q); g.add(q); return m;
  });
}

// 庭を行き来して踏み固めた筋
const TRODDEN = [[47, 46], [41, 43], [37.5, 39], [34, 36], [29, 39.5], [23.5, 39]];
const toLine = (x, z, [ax, az], [bx, bz]) => { const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); };

// 中庭の土
function soil() {
  const map = T('sand').clone(); map.repeat.set(9, 7); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true;
  const m = textured(phys({ vertexColors: true, map, bumpMap: map, bumpScale: 2, color: '#a8a49a', roughness: 0.95 }), 'stone', 0.03, 0.05);
  return (mats.soil = earthy(m, 'soil', 'vec3(36.0 + position.x, -1.6, 36.0 - position.y)'));
}

// ---- 道具 ----
function hoop(m, kit) {
  const o = new THREE.Group(), wood = flatM('#c8904c', { roughness: 0.4 });
  const ring = add(o, new THREE.TorusGeometry(0.9, 0.09, 10, 40), wood, 0, 0.09); ring.rotation.x = Math.PI / 2;
  const skin = add(o, CYL(0.86, 0.86, 0.06, 32), M('drum', { color: '#fffaf0', emissive: lin('#fff0d0'), emissiveIntensity: 0.5, roughness: 0.8 }), 0, 0.06);
  const star = add(o, new THREE.RingGeometry(0.3, 0.42, 8), flatM('#e06a5a'), 0, 0.1); star.rotation.x = -Math.PI / 2;
  o.position.set(m.x, m.y, m.z);
  kit.anim.push((t, w) => { const q = w.movers.find((v) => v.type === 'spring'), a = w.t - q.hit, k = q.hit > 0 && a < 1 ? Math.sin(a * 26) * Math.exp(-a * 5) : 0; skin.position.y = 0.06 + k * 0.4; star.position.y = 0.1 + k * 0.4; });
  return o;
}
function spool(m, kit) {
  const o = new THREE.Group(), turn = new THREE.Group(), wood = flatM('#c8985c', { roughness: 0.45 }); o.add(turn); o.position.set(m.x, m.y, m.z);
  if (m.type === 'disc') {
    add(turn, CYL(m.r, m.r, 0.1, 40), wood, 0, -0.05);
    for (let i = 0; i < 6; i++) { const t = add(turn, new THREE.TorusGeometry(m.r * (0.2 + i * 0.13), 0.035, 5, 48, TAU * 0.86), flatM(CLOTH[i]), 0, 0.01); t.rotation.set(Math.PI / 2, 0, i * 1.3); }
    kit.anim.push((t, w) => { turn.rotation.y = w.t * m.w; });
  } else {
    add(turn, CYL(m.r * 0.75, m.r * 0.75, m.tall, 20), flatM('#e06a5a'), 0, m.tall / 2);
    for (const y of [0.05, m.tall - 0.05]) add(turn, CYL(m.r, m.r, 0.1, 24), wood, 0, y);
    kit.anim.push((t, w) => { const q = w.movers.find((v) => v.skin === 'spool2'), a = w.t - q.hit, k = q.hit > 0 && a < 0.6 ? Math.sin(a * 28) * Math.exp(-a * 6) * 0.2 : 0; turn.scale.set(1 + k, 1 - k, 1 + k); });
  }
  return o;
}
// つるべの桶。上の滑車から縄で吊る
function tub(m, kit) {
  const o = new THREE.Group(), car = new THREE.Group(), wood = flatM('#a86c3c'), iron = flatM('#3a3430', { metalness: 0.6, roughness: 0.4 }), rope = flatM('#d8c088');
  add(car, BOX(m.hw * 2, 0.14, m.hd * 2), wood, 0, -0.07);
  const sides = {};
  for (const [k, x, z, w, d] of [['e', 1, 0, 0.1, 1.9], ['w', -1, 0, 0.1, 1.9], ['n', 0, -1, 1.9, 0.1], ['s', 0, 1, 1.9, 0.1]]) sides[k] = add(car, BOX(w, 0.42, d), wood, x * m.hw, 0.18, z * m.hd);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = V3(x * m.hw, 0.3, z * m.hd), b = V3(0, 3, 0), d = b.clone().sub(a); const q = add(car, CYL(0.03, 0.03, d.length(), 5), rope, 0, 0); q.position.copy(a).addScaledVector(d, 0.5); q.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); }
  const top = m.b[1] + 3.6, long = add(o, CYL(0.035, 0.035, 1, 6), rope, m.x, 0, m.z);
  const wheel = add(o, new THREE.TorusGeometry(0.45, 0.1, 8, 24), iron, m.x, top, m.z); wheel.rotation.y = Math.PI / 4;
  for (const s of [-1, 1]) add(o, CYL(0.13, 0.16, top + 1.4, 8), wood, m.x + s * 1.35, (top - 0.9) / 2, m.z - s * 1.35);
  add(o, BOX(3.9, 0.2, 0.2), wood, m.x, top + 0.55, m.z, Math.PI / 4);
  o.add(car);
  kit.anim.push(() => { car.position.set(m.px, m.py, m.pz); const a = m.py + 3; long.position.y = (a + top) / 2; long.scale.y = Math.max(0.01, top - a); wheel.rotation.z = m.py * 2; for (const k in sides) sides[k].position.y = (m.open || '').includes(k) ? -0.2 : 0.18; });
  return o;
}

// 雪の残る屋根瓦。丸い瓦の筋と、その間の溝に詰まった雪
function roofPath(g, s) {
  const r = rng(33), w = s / 4, h = s / 6, tile = w * 0.6, gap = w - tile;
  g.fillStyle = '#e6ebf5'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) {
    const x = i * w, L = x + gap;
    // 雪の下の平瓦の重なりと、丸瓦が落とす影
    g.strokeStyle = 'rgba(104,116,146,0.55)'; g.lineWidth = 4;
    for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(x + gap / 2, j * h - gap * 0.32, gap * 0.62, 0.5, Math.PI - 0.5); g.stroke(); }
    g.fillStyle = '#8f9bb6'; g.fillRect(L - 7, 0, 7, s); g.fillStyle = '#b4bfd6'; g.fillRect(x, 0, 6, s);
    const shade = g.createLinearGradient(L, 0, x + w, 0);
    for (const [o, c] of [[0, '#565a62'], [0.3, '#7a7e86'], [0.48, '#8c9098'], [0.72, '#70747c'], [1, '#484b53']]) shade.addColorStop(o, c);
    g.fillStyle = shade; g.fillRect(L, 0, tile, s);
    for (let j = 0; j < 7; j++) {
      const y = j * h + (i % 2) * h * 0.3 - h * 0.3;
      // 瓦の丸い端と、その下の段の影
      g.lineWidth = 5; g.strokeStyle = '#1c1e24'; g.beginPath(); g.ellipse(L + tile / 2, y, tile / 2 - 1, 11, 0, 0.1, Math.PI - 0.1); g.stroke();
      g.lineWidth = 3; g.strokeStyle = '#a8b0bc'; g.beginPath(); g.ellipse(L + tile / 2, y - 5, tile / 2 - 4, 10, 0, 0.35, Math.PI - 0.35); g.stroke();
      // 段の目地にたまった雪
      if (r() < 0.75) { g.fillStyle = '#f4f7fd'; g.beginPath(); g.ellipse(L + tile * (0.35 + r() * 0.3), y + 16, tile * (0.22 + r() * 0.26), 5 + r() * 5, 0, 0, TAU); g.fill(); }
    }
    // 溝から瓦へはみ出す雪のふち
    g.fillStyle = '#e6ebf5';
    for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(k % 2 ? L : x + w, r() * s, 3 + r() * 5, 6 + r() * 12, 0, 0, TAU); g.fill(); }
    // 溝の雪からのぞく平瓦の重なり(弧)
    for (let j = 0; j < 12; j++) {
      const y = j * h / 2 + r() * 6;
      g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(62,68,86,0.8)'; g.beginPath(); g.ellipse(x + gap / 2, y, gap / 2 - 5, 13, 0, 0.25, Math.PI - 0.25); g.stroke();
    }
  }
}

// 丘の上の床を支える石積みと木の柱。1 枚が 4 四方
function masonry(g, s) {
  const r = rng(91);
  g.fillStyle = '#5c4a34'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += s / 10) for (let x = -r() * 60, first = x; x < s + first;) {
    const w = 46 + r() * 48, c = pick(r, ['#a89c88', '#948878', '#b4a488', '#82786a', '#a09074']);
    for (const dx of [0, s]) { g.fillStyle = c; g.beginPath(); g.roundRect((x + dx) % (2 * s) - (x + dx >= s ? s : 0), y + 3 + r() * 3, w - 5, s / 10 - 9, 13); g.fill(); }
    x += w;
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,30,20,0.25)' : 'rgba(255,244,220,0.18)'; g.fillRect(r() * s, r() * s, 2 + r() * 3, 2 + r() * 2); }
  for (let x = 40; x < s; x += s / 2) {
    g.fillStyle = 'rgba(20,12,6,0.45)'; g.fillRect(x + 30, 0, 9, s);
    g.fillStyle = '#6a4426'; g.fillRect(x, 0, 32, s);
    g.strokeStyle = '#4a2c16'; g.lineWidth = 2;
    for (let k = 4; k < 32; k += 6) { g.beginPath(); g.moveTo(x + k, 0); for (let y = 0; y <= s; y += 64) g.lineTo(x + k + (y % s ? (r() - 0.5) * 5 : 0), y); g.stroke(); }
    g.fillStyle = '#b08450'; g.fillRect(x + 1, 0, 4, s);
  }
}

const SHEETS = ['cloth', 'yard', 'bridge', 'path', 'quilt'];
const PARTS = {};
let PEAKS, last = 0, base = 25;
const hang = {}, dir = new THREE.Vector3(), aim = new THREE.Vector3(), tmp = new THREE.Vector3(), BASE = V3(1, 0.98, 1).normalize(), col = new THREE.Color(), col2 = new THREE.Color(), col3 = new THREE.Color(), bg = new THREE.Color(), mine = new THREE.Vector3();
const cam = {};
// 時刻ごとの色。順に 朝・昼・雨あがり・夜・雪・夕方
const HOURS = {
  back: ['#e8d2ac', '#b4daf0', '#c4d8dc', '#1a2448', '#b8c0d4', '#f0a878'],
  sun: ['#ffe2b4', '#fff8e8', '#fff0d4', '#a8c0ff', '#e8eeff', '#ffb060'],
  fill: ['#fff0d8', '#d8ecff', '#d0e4f0', '#6a80c8', '#d8e0f8', '#e8b0c8'],
  near: ['#9a9a70', '#6c9468', '#6a8878', '#2a3660', '#8890ac', '#8a5a6c'],
  far: ['#c4bc98', '#98b8b8', '#a0b8c0', '#38487c', '#a8b0c8', '#c07880'],
};
const POWER = { sun: [2.6, 2.7, 2.4, 1.2, 1.9, 2.7], fill: [0.5, 0.55, 0.55, 0.65, 0.65, 0.5], sx: [-10, -16, 8, -6, 14, -30], sy: [26, 40, 34, 24, 30, 14], sz: [-6, 8, 14, -18, 4, -14] };
const zone = (b, w) => (b.y > 10 ? 5 : w.checkIndex >= 5 || (b.y > 6 && b.x < 4.5) ? 4 : b.x < 13.2 && b.z < 27 ? 3 : b.x < 22 && b.z > 22 ? 2 : b.x < 36 ? 1 : 0);
const weight = [1, 0, 0, 0, 0, 0];

export default {
  ground: -1.6, dust: [0.01, 0.018, '#f0d8a0'], trim: null, thick: 0.05,
  skirt: (w) => ({ parlor: 0.45, court: 0.3, fair: 1.2, station: 0.8, snow: 0.35, tower: 0.35 }[w.cell.mat] ?? 0.4),
  floor: { main: ['#ffffff', '#fdfaf4'], parlor: ['#f0e4d4', '#eee0ce'], court: ['#f0dcc0', '#ecd8bc'], fair: ['#ffffff', '#e4e0dc'], tower: ['#e4e6ee', '#d8dae4'], snow: ['#ffffff', '#f0f2fa'], station: ['#ffffff', '#f4ecd0'] },
  mat(name) {
    if (SHEETS.includes(name)) return clothMat('path', 'soft', 0.22, 0.96);
    if (name === 'table' || name === 'lid') return M('lidtop', { color: '#ffffff', vertexColors: true, map: T('glaze'), roughness: 0.14, clearcoat: 1, side: THREE.DoubleSide });
    const map = name === 'tower' ? texes.roofpath ||= canvasTex(512, roofPath) : T(name === 'parlor' ? 'wood' : name === 'court' || name === 'fair' ? 'stone' : name === 'snow' ? 'snow' : name === 'station' ? 'grass' : 'sand');
    // 板の間は、筋の 1 本ずつが光って白い粒にならない照り
    const gloss = name === 'parlor' ? { bumpScale: 0.6, roughness: 0.62 } : name === 'tower' ? { bumpScale: 2.5, roughness: 1, envMapIntensity: 0.3 } : { bumpScale: 3, roughnessMap: map, roughness: name === 'fair' ? 0.8 : 1 };
    return M('floor-' + name, { vertexColors: true, map, bumpMap: map, ...gloss });
  },
  side(name) {
    if (SHEETS.includes(name)) return clothMat('under', 'soft', 0.4, 0.96);
    if (name === 'station') {
      const map = texes.masonry ||= canvasTex(512, masonry); map.wrapS = map.wrapT = THREE.RepeatWrapping;
      return M('side-station', { map, bumpMap: map, bumpScale: 4, roughness: 0.95, side: THREE.DoubleSide });
    }
    const c = { parlor: '#7a4c2c', court: '#b09468', fair: '#565660', tower: '#8c909c', snow: '#aab2c6', station: '#8a6c38', table: '#4a2410', lid: '#4a2410' }[name] || '#7a5a3c';
    return mats['side-' + name] ||= textured(phys({ color: c, roughness: 0.7, side: THREE.DoubleSide }), name === 'parlor' ? 'wood' : 'stone');
  },
  paint(s, u, v) {
    if (s.skin === 'lid') return lin('#8a4a22').lerp(lin('#c07a3c'), Math.max(0, Math.sin(v * 10)) ** 12 * 0.35).lerp(lin('#3e200e'), smooth(0.86, 0.94, v));
    return lin('#ffffff');
  },
  rails(list) {
    const g = new THREE.Group();
    for (const q of list) {
      if (q.e[1] > 1) continue;
      const [x, y, z] = q.c, m = y > 7 && y < 9 ? flatM('#4a4846') : y > 10 ? flatM('#c89858') : x > 34 ? flatM('#8a5a34') : y < 1 ? flatM('#b89468') : flatM('#8a867e');
      const b = add(g, BOX(q.e[0] * 2, q.e[1] * 1.1, 0.14), m, x, y - q.e[1] * 0.3, z); b.quaternion.setFromUnitVectors(V3(1, 0, 0), V3(...q.u));
    }
    return bake(g);
  },
  mover(m, kit) {
    if (m.type === 'spring') return hoop(m, kit);
    if (m.skin === 'tsurube') return tub(m, kit);
    if (m.skin === 'spool' || m.skin === 'spool2') return spool(m, kit);
    return null;
  },
  float(f, kit) {
    const r = rng(83), o = new THREE.Group(), cx = f.x + f.w / 2, cz = f.z + f.d / 2, seeds = [];
    const scraps = scatter(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), Array.from({ length: 70 }, () => [cx, f.y1, cz, 1, 1, 1, 0, pick(r, CLOTH)]), false);
    for (let i = 0; i < 70; i++) seeds.push([r() * TAU, 0.3 + r() * 1.2, r()]);
    scraps.frustumCulled = false; o.add(fx(scraps));
    const d = new THREE.Object3D();
    kit.anim.push((t) => { seeds.forEach(([a, q, p], i) => { const k = (p + t * 0.16) % 1; d.position.set(cx + Math.cos(a + t + k * 6) * q, f.y1 + k * (f.y0 - f.y1 + 2), cz + Math.sin(a + t + k * 6) * q); d.rotation.set(t * 3 + i, a + t * 2, i); d.updateMatrix(); scraps.setMatrixAt(i, d.matrix); }); scraps.instanceMatrix.needsUpdate = true; });
    return o;
  },
  // 針山。通ると針の頭が灯る
  check(c, i, kit) {
    const o = new THREE.Group(), head = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: lin('#ffb840'), emissiveIntensity: 0.1, roughness: 0.3 });
    const x = c.x + 0.3, z = c.z + 0.3;
    add(o, new THREE.SphereGeometry(0.24, 16, 8, 0, TAU, 0, Math.PI / 2), flatM(CLOTH[i % CLOTH.length]), x, c.h, z);
    for (let k = 0; k < 4; k++) { const a = k * 1.7, p = add(o, CYL(0.012, 0.012, 0.34, 4), flatM('#c8c8d0', { metalness: 1, roughness: 0.2 }), x + Math.cos(a) * 0.09, c.h + 0.33, z + Math.sin(a) * 0.09); add(p, BALL(0.055, 8), head, 0, 0.19); }
    bake(o);
    kit.anim.push((t, w) => { head.emissiveIntensity = w.checkIndex >= i ? 2 + Math.sin(t * 3) * 0.4 : 0.1; });
    return o;
  },
  goal(G, kit) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, gold = new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffd878'), emissiveIntensity: 2.2 });
    const stitches = [];
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, q = i % 2 ? 1.35 : 1.6; stitches.push([cx + Math.cos(a) * q, G.h + 0.12, cz + Math.sin(a) * q, 0.3, 0.03, 0.07, -a]); }
    const s = scatter(BOX(1, 1, 1), gold, stitches, false); o.add(fx(s));
    kit.anim.push((t, w) => { gold.emissiveIntensity = w.done ? 3.4 + Math.sin(t * 6) : 2 + Math.sin(t * 3) * 0.6; });
    return o;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); [[0, '#a8c8e8'], [0.2, HOURS.back[0]], [1, HOURS.back[0]]].forEach(([i, c]) => q.addColorStop(i, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { anim } = kit, g = kit.group;
    for (const f of [room, yard, jars, river, roofs, hill]) { const part = new THREE.Group(); g.add(part); f(part, anim, f === river ? [] : hang); bake(part); PARTS[f.name] = part; }
    const earth = new THREE.PlaneGeometry(50, 40, 40, 32), ep = earth.attributes.position, ec = [];
    for (let i = 0; i < ep.count; i++) {
      const x = ep.getX(i), y = ep.getY(i), wx = 36 + x, wz = 36 - y;
      const n = Math.sin(x * 0.45 + y * 0.22) * Math.sin(y * 0.5 - x * 0.13) + 0.35 * Math.sin(x * 1.3) * Math.sin(y * 1.1);
      const walk = 1 - smooth(0.7, 2.1, Math.min(...TRODDEN.slice(1).map((q, j) => toLine(wx, wz, TRODDEN[j], q))) + Math.sin(wx * 2.1 + wz * 1.3) * 0.3);
      const v = 0.92 + 0.07 * n + 0.22 * walk;
      ec.push(v, v * (0.985 + 0.015 * walk), v * (0.96 + 0.07 * walk));
    }
    earth.setAttribute('color', new THREE.Float32BufferAttribute(ec, 3));
    { const q = add(g, earth, soil(), 36, -1.6, 36); q.rotation.x = -Math.PI / 2; q.castShadow = false; }
    lamps(g, anim);
    const far = new THREE.Group(); g.add(far); PEAKS = mountains(far); hang.peaks = far;
    anim.push((t, w) => { far.position.set(w.ball.x, w.ball.y + 7.5 * (cam.end || 0), w.ball.z); });
  },
  mood(t, w, env) {
    const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || t - last > 0.5 || w.t < 0.2; last = t;
    const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
    const z = zone(b, w);
    let sum = 0;
    for (let i = 0; i < 6; i++) { weight[i] += ((i === z) - weight[i]) * ease(0.9); sum += weight[i]; }
    const mix = (list, out) => { out.setRGB(0, 0, 0); list.forEach((c, i) => { col3.set(c); out.r += col3.r * weight[i] / sum; out.g += col3.g * weight[i] / sum; out.b += col3.b * weight[i] / sum; }); return out; };
    const num = (list) => list.reduce((s, v, i) => s + v * weight[i] / sum, 0);
    env.scene.background = bg.copy(mix(HOURS.back, col));
    env.haze.color.copy(bg); env.haze.near = 7; env.haze.far = 34;
    env.sun.color.copy(mix(HOURS.sun, col)); env.fill.color.copy(mix(HOURS.fill, col)); env.fill.groundColor.set('#6a543c'); env.rim.color.copy(env.sun.color);
    env.sun.intensity = num(POWER.sun); env.fill.intensity = num(POWER.fill); env.rim.intensity = 0.6;
    env.sun.position.set(num(POWER.sx), num(POWER.sy), num(POWER.sz));
    const snowy = (weight[4] + weight[5]) / sum;
    mats.river?.color.set('#1c3560').lerp(col2.set('#5f7cae'), snowy);
    mats.river?.userData.u.uSky.value.copy(bg).lerp(col2.set('#5a7cc0'), 0.6).multiplyScalar(0.45 - 0.2 * snowy);
    mats.soil?.color.set('#a8a49a').lerp(col2.set('#d8dce8'), weight[4] / sum);
    if (mats.soil) mats.soil.userData.snow.value = weight[4] / sum;
    PEAKS?.forEach((m, i) => { m.color.copy(mix(HOURS.near, col)).lerp(mix(HOURS.far, col2), clamp((i - 2) / 2)); if (i === 5) m.color.lerp(bg, 0.45); });
    mix(['#ffffff', '#ffffff', '#c0b4b4', '#96a0cc', '#b4bcd0', '#c0a890'], col2);
    mats.farbank?.color.copy(col2); mats.isle?.color.copy(col2); if (mats.isle) mats.isle.userData.snow.value = weight[4] / sum; hang.far?.forEach((m) => m.color.copy(col2));
    if (mats.glow) mats.glow.visible = weight[4] + weight[5] < 0.5;

    if (!env.camera.position.equals(mine)) base = env.camera.position.length();
    const SHOTS = {
      room: { q: b.x > 36 ? 1 : 0, dir: [1, 0.85, 1.1], len: 0.9, at: [b.x - 1, b.y + 0.6, b.z - 1.5], k: 0.6 },
      // 大布を下から見上げる
      yard: { q: smooth(36.5, 33.5, b.x) * smooth(26, 29, b.x) * (b.z > 35 ? 1 : 0), dir: [1, 0.2, 1], len: 0.98, at: [29.4, 3.4, 37], k: 0.72 },
      jars: { q: z === 2 ? 1 : 0, dir: [1.1, 0.95, 0.75], len: 1.08, at: [b.x - 1, b.y - 0.5, b.z - 1], k: 0.5 },
      river: { q: z === 3 ? 1 : 0, dir: [0.8, 0.62, 1.15], len: 1.0, at: [b.x - 0.5, b.y + 0.3, b.z - 1.2], k: 0.6 },
      roofs: { q: z === 4 ? 1 : 0, dir: [1.25, 0.72, 0.7], len: 1.12, at: [b.x, b.y - 0.8, b.z - 1.5], k: 0.6 },
      // 風の布を低く見上げる
      end: { q: z === 5 ? (w.done ? 1 : smooth(-3, -10.5, b.x)) : 0, dir: [1, 0.17, 1], len: 1.08, at: [-19, 15.6, -9.4], k: 0.85 },
    };
    dir.copy(BASE); aim.set(0, 0, 0); let len = 1;
    for (const n in SHOTS) {
      const s = SHOTS[n], q = (cam[n] = cut ? s.q : (cam[n] || 0) + (s.q - (cam[n] || 0)) * ease(1.6));
      aim.addScaledVector(tmp.set(s.at[0] - b.x, s.at[1] - b.y, s.at[2] - b.z), q * s.k);
      dir.addScaledVector(tmp.set(...s.dir).normalize().sub(BASE), q); len += (s.len - 1) * q;
    }
    const tall = clamp(1 / env.camera.aspect - 0.8, 0, 1.2);
    len *= 1 + tall * (cam.end * 1.02 + cam.yard * 0.1); aim.multiplyScalar(1 - tall * 0.3);
    env.camera.position.copy(dir.normalize()).multiplyScalar(base * len).add(aim); mine.copy(env.camera.position);
    env.camera.far = base * len + 180; env.camera.near = 1; env.camera.updateProjectionMatrix(); env.camera.lookAt(aim); env.camera.updateMatrixWorld();

    // 遠くて写らない場面は描かない
    PARTS.room.visible = b.x > 18; PARTS.roofs.visible = b.x < 24; PARTS.hill.visible = b.x < 12; PARTS.yard.visible = b.x > 12;
    // 縦の締めは引くぶん描くものが増えるので、遠い下の町の影を省く
    const distant = env.camera.aspect < 1 && b.x < 0;
    if (distant !== hang.distant) { hang.distant = distant; for (const part of [PARTS.river, PARTS.roofs]) part.traverse((o) => { if (o.isMesh && !o.userData.fx) { o.userData.cast ??= o.castShadow; o.castShadow = o.userData.cast && !distant; } }); }

    // 下の場面は対岸の地面、高い場面は遠山。重ねると山の裾が地面を覆う
    hang.farBank.visible = b.y < 6; hang.peaks.visible = b.y >= 6;

    // 大布は、玉が先へ進んだら薄れて道を隠さない
    if (hang.big) {
      const fade = smooth(24, 28, b.x) * (b.y < 2.2 ? 1 : 0);
      hang.mat.opacity += (fade * 0.95 - hang.mat.opacity) * ease(3); hang.big.visible = hang.mat.opacity > 0.03;
    }
    if (env.ball.material.emissive) { env.ball.material.emissive.set('#60b0ff'); env.ball.material.emissiveIntensity = 0.12 + weight[3] * 0.25; }
  },
};
