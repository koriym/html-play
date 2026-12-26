// 水の都、仮面の夜の見た目。建物は色を焼き込んで 1 枚にまとめ、水と鏡の広場には床下に折り返した写しを描く
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PLAN = () => window.KatamukiMaschera;
const SEA = -0.45, SQ = { x0: -7, z0: 9, x1: 9, z1: 22 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mixv = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- 形の道具。色は頂点に焼く ----
const dummy = new THREE.Object3D();
const tint = (g, hex) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.deleteAttribute('uv'); return q; };
const put = (g, p, rot, sc) => { dummy.position.set(...p); dummy.rotation.set(...(rot || [0, 0, 0])); dummy.scale.set(...(sc || [1, 1, 1])); dummy.updateMatrix(); return g.applyMatrix4(dummy.matrix); };
const ball = (hex, p, sc, rot, a = 8, b = 6) => put(tint(new THREE.SphereGeometry(1, a, b), hex), p, rot, sc);
const pole = (hex, p, r0, r1, h, rot, n = 7) => put(tint(new THREE.CylinderGeometry(r0, r1, h, n), hex), p, rot);
const cone = (hex, p, r, h, n = 8, rot) => put(tint(new THREE.ConeGeometry(r, h, n), hex), p, rot);
const block = (hex, p, s, rot) => put(tint(new THREE.BoxGeometry(...s), hex), p, rot);
const bar = (hex, a, b, r, n = 5) => { const d = V3(...b).sub(V3(...a)), g = tint(new THREE.CylinderGeometry(r, r, d.length(), n), hex); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
const mesh = (list, m = vmat(), shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };

// 尖ったアーチ形の板。壁の面に貼る窓や扉（+z を向く）
function arch(hex, w, h) {
  const s = new THREE.Shape(), y = h - w * 0.62;
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h - w * 0.15, 0, h); s.quadraticCurveTo(-w / 2, h - w * 0.15, -w / 2, y);
  return tint(new THREE.ShapeGeometry(s, 3), hex);
}

// ---- 灯り: 窓、ランタン。夜になるほど光る ----
const lampMat = () => new THREE.MeshStandardMaterial({ color: '#4c3c34', emissive: lin('#ffb040'), emissiveIntensity: 0.0, roughness: 0.4 });

// ---- 家 ----
const WALLS = ['#c46e50', '#d8a070', '#cf9a94', '#98ac8c', '#e8d4ac', '#a85848', '#d4b060'];
const ROOF = '#a85038', STONE = '#e8e0d0', TRIM = '#f4ecdc', SHUT = ['#3c6458', '#6c3c30', '#40547c'];
// 正面が +z を向く家。front は正面の壁の z
function house(out, lit, r, x, front, w, h, d, kind, y0 = -1.2) {
  const wall = WALLS[(kind * 3 + (r() * 2 | 0)) % WALLS.length], cz = front - d / 2, top = y0 + h, shut = SHUT[kind % 3];
  out.push(block(wall, [x, y0 + h / 2, cz], [w, h, d]));
  out.push(block(STONE, [x, y0 + 0.55, cz], [w + 0.06, 1.1, d + 0.06]));
  // はげた漆喰の下のれんが
  for (let i = 0; i < 4; i++) { const px = x + (r() - 0.5) * (w - 0.5), py = 0.2 + r() * (h - 2); out.push(block('#9c5440', [px, py, front + 0.012], [0.3 + r() * 0.35, 0.16 + r() * 0.3, 0.02])); }
  const floors = Math.max(1, Math.floor((top - 0.9) / 1.15)), n = Math.max(2, Math.floor(w / 0.72));
  for (let f = 0; f < floors; f++) {
    const y = 0.45 + f * 1.15;
    for (let i = 0; i < n; i++) {
      const px = x - w / 2 + (i + 0.5) * w / n, glow = r() < 0.55;
      const frame = put(arch(TRIM, 0.4, 0.74), [px, y - 0.04, front + 0.02]);
      const pane = put(arch('#2c3040', 0.28, 0.62), [px, y, front + 0.034]);
      out.push(frame); (glow ? lit : out).push(pane);
      if (kind !== 2 && r() < 0.6) out.push(block(shut, [px - 0.24, y + 0.26, front + 0.05], [0.1, 0.5, 0.03]), block(shut, [px + 0.24, y + 0.26, front + 0.05], [0.1, 0.5, 0.03]));
      if (r() < 0.35) { out.push(block('#8c5c40', [px, y - 0.1, front + 0.12], [0.46, 0.12, 0.18])); for (let k = 0; k < 5; k++) out.push(ball(['#e8506c', '#f4c440', '#f4f0e8', '#d860a0'][r() * 4 | 0], [px - 0.18 + k * 0.09, y, front + 0.14 + r() * 0.05], [0.055, 0.055, 0.055], null, 5, 4)); out.push(ball('#4c7c40', [px, y - 0.04, front + 0.12], [0.22, 0.07, 0.1], null, 6, 4)); }
    }
    if (kind === 1 && f === 1) { out.push(block(STONE, [x, y - 0.14, front + 0.2], [w * 0.8, 0.1, 0.42])); for (let i = 0; i <= 8; i++) out.push(pole(STONE, [x - w * 0.38 + i * w * 0.095, y + 0.08, front + 0.38], 0.028, 0.04, 0.34, null, 5)); out.push(block(STONE, [x, y + 0.27, front + 0.38], [w * 0.8, 0.06, 0.07])); }
  }
  // 屋根の縁と屋根
  out.push(block(STONE, [x, top + 0.05, cz], [w + 0.16, 0.12, d + 0.16]));
  if (kind === 3) out.push(put(tint(new THREE.CylinderGeometry(0.02, d * 0.62, 0.8, 4), ROOF), [x, top + 0.5, cz], [0, Math.PI / 4, 0], [w / d, 1, 1]));
  else out.push(block(ROOF, [x, top + 0.2, cz], [w - 0.1, 0.22, d - 0.1]));
  // ラッパ形の煙突
  for (let i = 0; i < 1 + (kind % 2); i++) { const px = x - w * 0.3 + i * w * 0.55; out.push(block(wall, [px, top + 0.55, cz - 0.1], [0.22, 0.8, 0.22]), put(tint(new THREE.CylinderGeometry(0.26, 0.11, 0.34, 8), kind % 2 ? STONE : '#b86048'), [px, top + 1.1, cz - 0.1])); }
}
// 側面が +x を向くように回した家
function sideHouse(out, lit, r, front, z, w, h, d, kind, y0) {
  const a = [], b = [];
  house(a, b, r, 0, 0, w, h, d, kind, y0);
  for (const [src, dst] of [[a, out], [b, lit]]) for (const g of src) { g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(front, 0, z)); dst.push(g); }
}

// 裾。縦じまとひだがあるので、回ると水鏡の上でも回って見える。prof は下から [半径, 高さ]
function hem(prof, c1, c2, pleat = 8) {
  const seg = pleat * 2, g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), fine ? seg * 2 : seg).toNonIndexed(), q = g.attributes.position, col = new Float32Array(q.count * 3), a = new THREE.Color(c1), b = new THREE.Color(c2), low = prof[0][1];
  for (let i = 0; i < q.count; i++) {
    const j = i - (i % 3), mx = (q.getX(j) + q.getX(j + 1) + q.getX(j + 2)) / 3, mz = (q.getZ(j) + q.getZ(j + 1) + q.getZ(j + 2)) / 3;
    (Math.floor((Math.atan2(mx, mz) / TAU + 1) * seg) % 2 ? b : a).toArray(col, i * 3);
    const y = q.getY(i), k = 1 + 0.13 * Math.cos(Math.atan2(q.getX(i), q.getZ(i)) * pleat) * clamp(1 - (y - low) / 0.6, 0, 1);
    q.setXYZ(i, q.getX(i) * k, y, q.getZ(i) * k);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  return g;
}
const GOLD = '#f0c250', FACE = '#fbf6ee';
let fine = false; // 寄って見せる 1 人だけ細かく作る
const drop = (out, c, x, y, z, r) => out.push(ball(c, [x, y, z], [r, r, r * 0.7], null, fine ? 10 : 5, fine ? 7 : 3), cone(c, [x, y + r * 1.5, z], r * 0.82, r * 1.9, fine ? 10 : 4));
const curl = (out, x, y, z, r, rot, arc = 4.4, t = 0.008) => out.push(put(tint(new THREE.TorusGeometry(r, t, fine ? 4 : 3, fine ? 16 : 5, arc), GOLD), [x, y, z], [0, 0, rot]));
const plume = (out, c, x, y, z, len, lean) => { const at = (u) => [x + Math.sin(lean) * len * u, y + Math.cos(lean) * len * u, z - 0.08 * u * u]; out.push(bar(GOLD, at(0), at(0.9), 0.008), put(tint(new THREE.SphereGeometry(1, fine ? 8 : 5, fine ? 6 : 3), c), at(0.68), [0, 0, -lean], [0.06, len * 0.34, 0.025]), ball(GOLD, at(0.86), [0.022, 0.034, 0.03], [0, 0, -lean], 5, 3)); };

// 仮面の人の上半身。足元が原点で +z を向く。0: 三角帽とマント 1: 羽根の半仮面 2: 頭巾 3: 鈴の帽子と襟
function masker(c1, c2, kind) {
  const out = [];
  out.push(put(tint(new THREE.CylinderGeometry(0.14, 0.24, 0.42, 10), c2), [0, 0.95, 0]));
  out.push(ball(FACE, [0, 1.34, 0.01], [0.17, 0.21, 0.15], null, fine ? 20 : 9, fine ? 14 : 6));
  // 仮面: 切れ長の目を金で縁取り、口は小さな紅
  for (const s of [-1, 1]) { out.push(ball(GOLD, [s * 0.064, 1.37, 0.144], [0.048, 0.027, 0.014], [0, 0, s * 0.2], 6, 4), ball('#2c2430', [s * 0.064, 1.37, 0.154], [0.034, 0.015, 0.01], [0, 0, s * 0.2], 6, 4)); curl(out, s * 0.068, 1.395, 0.146, 0.052, 0.5 - s * 0.15, 2.1); curl(out, s * 0.1, 1.3, 0.128, 0.03, s > 0 ? 2.4 : -1.6); }
  curl(out, 0, 1.47, 0.12, 0.035, -0.6); drop(out, c1, 0, 1.452, 0.142, 0.018); drop(out, '#50c8e0', -0.082, 1.302, 0.14, 0.014); drop(out, '#e84870', 0.082, 1.302, 0.14, 0.014);
  out.push(ball('#c8506c', [0, 1.245, 0.14], [0.032, 0.014, 0.012], null, 8, 4));
  if (kind === 0) {
    out.push(pole('#241c30', [0, 1.6, -0.02], 0.19, 0.2, 0.12, null, 3), pole('#241c30', [0, 1.53, -0.02], 0.33, 0.33, 0.035, null, 3), put(tint(new THREE.TorusGeometry(0.29, 0.012, 4, 3), GOLD), [0, 1.55, -0.02], [-Math.PI / 2, 0, Math.PI / 2]));
    plume(out, c2, 0.1, 1.62, 0, 0.34, 0.8); plume(out, '#f4f0e8', 0.08, 1.63, -0.03, 0.3, 0.45);
  } else if (kind === 1) {
    for (let i = -3; i <= 3; i++) plume(out, i % 2 ? c2 : '#f8f4ec', i * 0.04, 1.5, -0.04, 0.46 - Math.abs(i) * 0.05, i * 0.34);
    for (let i = -2; i <= 2; i++) drop(out, i % 2 ? '#50c8e0' : GOLD, i * 0.062, 1.52 - Math.abs(i) * 0.018, 0.11 - Math.abs(i) * 0.012, 0.018);
  } else if (kind === 2) {
    out.push(put(tint(new THREE.SphereGeometry(0.24, 14, 10, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.72), c1), [0, 1.38, -0.02], null, [1, 1.12, 1.05]), put(tint(new THREE.TorusGeometry(0.21, 0.022, 5, 24, Math.PI * 1.3), GOLD), [0, 1.36, 0.075], [0, 0, -Math.PI * 0.15], [0.98, 1.16, 1]));
    for (let i = -4; i <= 4; i++) { const a = i * 0.3, x = Math.sin(a), y = Math.cos(a); out.push(put(tint(new THREE.ConeGeometry(0.026, 0.17 - (i & 1) * 0.06, 5), GOLD), [x * 0.31, 1.38 + y * 0.36, 0.0], [0, 0, -a])); }
    drop(out, c2, 0, 1.63, 0.15, 0.035);
  } else {
    for (const [s, c] of [[-1, c1], [1, c2], [0, GOLD]]) { const tip = [s * 0.34, s ? 1.6 : 1.82, s ? 0 : -0.06]; out.push(bar(c, [s * 0.06, 1.52, -0.03], [s * 0.22, 1.72, -0.04], 0.055, 6), bar(c, [s * 0.22, 1.72, -0.04], tip, 0.03, 5), ball(GOLD, tip, [0.045, 0.045, 0.045])); }
    out.push(put(tint(new THREE.TorusGeometry(0.15, 0.03, 5, 16), c1), [0, 1.5, -0.02], [Math.PI / 2 - 0.25, 0, 0]));
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; out.push(ball(i % 2 ? '#f8f4ec' : c2, [Math.sin(a) * 0.19, 1.13, Math.cos(a) * 0.17], [0.07, 0.035, 0.07], null, 6, 4)); }
  }
  // 襟の金の縁と胸の石
  out.push(put(tint(new THREE.TorusGeometry(0.15, 0.016, 3, fine ? 24 : 10), GOLD), [0, 1.12, 0], [Math.PI / 2, 0, 0])); drop(out, '#e84870', 0, 1.02, 0.19, 0.028);
  // 扇
  if (kind % 2) out.push(put(tint(new THREE.CircleGeometry(0.2, 8, 0.4, 2.3), '#f4d484'), [0.34, 0.9, 0.16], [0, 0.4, 0]));
  out.push(bar(c1, [0.16, 1.06, 0], [0.34, 0.9, 0.14], 0.045), bar(c1, [-0.16, 1.06, 0], [-0.36, 1.12, 0.1], 0.045), ball(FACE, [0.34, 0.9, 0.15], [0.035, 0.035, 0.035]), ball(FACE, [-0.37, 1.13, 0.1], [0.035, 0.035, 0.035]));
  return mergeGeometries(out);
}
const HEMS = [
  [[0.4, 0.02], [0.37, 0.14], [0.3, 0.45], [0.19, 0.86]],
  [[0.52, 0.02], [0.53, 0.18], [0.44, 0.42], [0.24, 0.62], [0.15, 0.86]],
  [[0.34, 0.02], [0.26, 0.5], [0.24, 0.9], [0.2, 1.14]],
  [[0.46, 0.16], [0.34, 0.28], [0.21, 0.55], [0.15, 0.86]],
];
function dancer(c1, c2, kind, mat) {
  const o = new THREE.Group(), body = new THREE.Mesh(masker(c1, c2, kind), mat), list = [hem(HEMS[kind], c1, c2, kind === 2 ? 6 : 8)];
  list.push(put(tint(new THREE.TorusGeometry(HEMS[kind][0][0], 0.014, 3, fine ? 32 : 14), GOLD), [0, HEMS[kind][0][1] + 0.015, 0], [Math.PI / 2, 0, 0]));
  if (kind === 0) list.push(hem([[0.37, 0.66], [0.3, 0.9], [0.17, 1.14]], '#2c2438', '#3c2c4c', 6));
  if (kind === 3) for (const s of [-1, 1]) list.push(pole(c2, [s * 0.09, 0.14, 0], 0.045, 0.035, 0.28, null, 6), ball('#2c2438', [s * 0.09, 0.03, 0.04], [0.06, 0.035, 0.1]));
  const skirt = new THREE.Mesh(mergeGeometries(list), mat);
  body.castShadow = skirt.castShadow = true; o.add(body, skirt);
  return { o, body, skirt };
}
function cat(c, sit = true) {
  const out = [ball(c, [0, 0.17, 0], [0.17, 0.18, 0.21]), ball(c, [0, 0.4, 0.12], [0.13, 0.12, 0.12])];
  for (const s of [-1, 1]) out.push(cone(c, [s * 0.08, 0.53, 0.12], 0.045, 0.1, 4), ball('#e8d030', [s * 0.05, 0.42, 0.232], [0.022, 0.028, 0.012], null, 5, 4));
  out.push(bar(c, [0, 0.1, -0.2], [0.22, 0.08, -0.26], 0.035), bar(c, [0.22, 0.08, -0.26], [0.3, 0.34, -0.18], 0.032));
  return mergeGeometries(out);
}
const pigeon = () => mergeGeometries([ball('#8c94a8', [0, 0.12, 0], [0.11, 0.09, 0.16]), ball('#687890', [0, 0.22, 0.12], [0.06, 0.065, 0.06]), cone('#f0a030', [0, 0.215, 0.2], 0.022, 0.07, 5, [Math.PI / 2, 0, 0]), cone('#70788c', [0, 0.12, -0.2], 0.07, 0.16, 4, [-Math.PI / 2, 0, 0])]);
const wing = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.08, 0.28, 0, 0, 0, 0, -0.08], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0.42, 0.46, 0.56, 0.42, 0.46, 0.56, 0.42, 0.46, 0.56], 3)); g.computeVertexNormals(); return g; };

// ---- 水と鏡に映る写し ----
// h の高さの面で上下に折り返し、奥行きは面の上に置く。rect を渡すと、その範囲の面にだけ映る
function mirrorMat(h, rect, U) {
  return new THREE.ShaderMaterial({
    vertexColors: true, side: THREE.DoubleSide,
    uniforms: { board: { value: new THREE.Matrix4() }, boardInv: { value: new THREE.Matrix4() }, h: { value: h }, water: U.water, glow: U.glow, time: U.time, mix_: U[rect ? 'mirror' : 'sea'], rect: { value: new THREE.Vector4(...(rect || [-999, -999, 999, 999])) } },
    vertexShader: `uniform mat4 board, boardInv; uniform float h; varying vec3 vC, vQ, vCam; varying float vH;
      void main(){ vC = color; vec4 p = vec4(position,1.);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        #endif
        vec3 q = (boardInv * modelMatrix * p).xyz; vH = q.y - h; q.y = 2.*h - q.y; vQ = q;
        vec3 c = (boardInv * vec4(cameraPosition,1.)).xyz; vCam = c;
        float t = (h - c.y) / (q.y - c.y); vec3 hit = c + (q - c) * t;
        vec4 P = projectionMatrix * viewMatrix * board * vec4(q,1.), H = projectionMatrix * viewMatrix * board * vec4(hit,1.);
        P.z = (H.z / H.w - clamp(t,0.,1.) * 4e-5) * P.w; gl_Position = P; }`,
    fragmentShader: `uniform float h, time, mix_; uniform vec3 water, glow; uniform vec4 rect; varying vec3 vC, vQ, vCam; varying float vH;
      void main(){ if (vH < -0.02) discard;
        float t = (h - vCam.y) / (vQ.y - vCam.y); vec3 hit = vCam + (vQ - vCam) * t;
        if (hit.x < rect.x || hit.z < rect.y || hit.x > rect.z || hit.z > rect.w) discard;
        float w = sin(hit.z*7. + sin(hit.x*2.3 + time*.7)*1.6 + time*1.3) * sin((hit.x - hit.z)*3.1 - time);
        float k = clamp(mix_ * (1. - vH*.045) - smoothstep(.45,.9,w)*(mix_<.8?.4:.1), 0., 1.);
        gl_FragColor = vec4(mix(water, vC * glow, k), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

let S = null;
function state(kit) {
  if (S && S.world === kit.world) return S;
  S = { world: kit.world, U: { water: { value: new THREE.Color('#aab8bc') }, glow: { value: new THREE.Color('#fff') }, time: { value: 0 }, mirror: { value: 0.94 }, sea: { value: 0.62 } } };
  S.lit = lampMat(); S.paint = vmat(); S.cloth = vmat({ side: THREE.DoubleSide, roughness: 0.55 }); S.seaRef = mirrorMat(SEA, null, S.U); S.sqRef = mirrorMat(0.015, [SQ.x0, SQ.z0, SQ.x1, SQ.z1], S.U);
  return S;
}
// 写しを 1 枚足す。元の形を使い回し、位置も元に合わせる
function reflect(src, mat, parent) {
  const m = src.isInstancedMesh ? new THREE.InstancedMesh(src.geometry, mat, src.count) : new THREE.Mesh(src.geometry, mat);
  if (src.isInstancedMesh) m.instanceMatrix = src.instanceMatrix;
  m.frustumCulled = false; m.userData.modern = true; m.userData.fx = true;
  m.onBeforeRender = () => { const b = parent.matrixWorld; mat.uniforms.board.value.copy(b); mat.uniforms.boardInv.value.copy(b).invert(); };
  m.matrixAutoUpdate = false; m.matrix = src.matrix; src.parent.add(m);
  return m;
}

// ---- 空 ----
const KEY = {
  sun: ['#fff4e4', '#fff4dc', '#ffc878', '#ff9868', '#98acff'],
  power: [2.0, 2.6, 2.7, 1.9, 1.0],
  env: [0.75, 0.8, 0.7, 0.6, 0.45],
  water: ['#a8b8bc', '#4c9498', '#a87884', '#544880', '#132454'],
  haze: ['#e4e0dc', '#c4dce4', '#f0b098', '#846098', '#1c2858'],
  top: ['#c4d0dc', '#5ca4d8', '#8884bc', '#2c3070', '#0a0e2c'],
  mid: ['#e4e0da', '#b0d8e8', '#ffac8c', '#8c5898', '#1a2864'],
  low: ['#f4ecdc', '#f4ecd8', '#ffd890', '#f88c68', '#3c4c88'],
  bloom: [0.2, 0.22, 0.34, 0.55, 0.85],
  glow: ['#e8e4e4', '#f4f4f4', '#ffdcc4', '#c8a0b4', '#8088b8'],
};
const _c = new THREE.Color();
const mixC = (list, ph, out) => { const i = Math.floor(ph), t = ph - i; out.set(list[Math.min(i, list.length - 1)]); if (t > 0 && i + 1 < list.length) out.lerp(_c.set(list[i + 1]), t); return out; };
const mixN = (list, ph) => { const i = Math.floor(ph), t = ph - i, a = list[Math.min(i, list.length - 1)]; return a + ((list[Math.min(i + 1, list.length - 1)]) - a) * t; };
function sky(g, W, H, ph) {
  const c = new THREE.Color(), col = (k) => mixC(KEY[k], ph, c).getStyle(), q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, col('top')); q.addColorStop(0.55, col('mid')); q.addColorStop(1, col('low')); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(5), night = ease(3.2, 4, ph), mist = 1 - ease(0, 1, ph);
  g.fillStyle = '#fff'; if (night > 0) for (let i = 0; i < 260; i++) { g.globalAlpha = night * (0.3 + r() * 0.7); g.fillRect(r() * W, r() * H * 0.8, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 26; i++) { g.globalAlpha = 0.1 + mist * 0.18; g.fillStyle = ph > 2 && ph < 3.6 ? '#ffc8b0' : '#ffffff'; g.beginPath(); g.ellipse(r() * W, H * (0.1 + r() * 0.7), 40 + r() * 140, 5 + r() * 12, 0, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}

// ---- 床の絵 ----
const floorTex = (draw, size = 512) => { const t = canvasTex(size, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function plankTex(base, lines, n = 8) { return floorTex((g, s) => { const r = rng(7); g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { const y = i * s / n; g.fillStyle = lines[i % lines.length]; g.fillRect(0, y, s, s / n - 3); for (let k = 0; k < 18; k++) { g.fillStyle = 'rgba(40,20,10,.16)'; g.fillRect(r() * s, y + r() * s / n, 20 + r() * 90, 1.6); } g.fillStyle = '#4c342855'; for (const x of [r() * s, r() * s]) g.fillRect(x, y, 3, s / n); } }); }
const pavers = () => floorTex((g, s) => { const r = rng(9); g.fillStyle = '#948878'; g.fillRect(0, 0, s, s); const h = s / 8; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const x = i * s / 4 + (j % 2) * s / 8, k = 208 + r() * 34 | 0; g.fillStyle = `rgb(${k},${k - 8},${k - 24})`; g.fillRect(x + 2, j * h + 2, s / 4 - 4, h - 4); g.fillStyle = 'rgba(120,100,80,.2)'; for (let q = 0; q < 8; q++) g.fillRect(x + r() * s / 4, j * h + r() * h, 3, 3); } });
const tiles = () => floorTex((g, s) => { const r = rng(11); g.fillStyle = '#7c3424'; g.fillRect(0, 0, s, s); const n = 8, w = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = ['#c86844', '#b85838', '#d47c50', '#a84c34', '#cc7448'][r() * 5 | 0]; g.fillStyle = c; g.beginPath(); g.roundRect(i * w + 3, j * w, w - 6, w - 5, [3, 3, w / 2.4, w / 2.4]); g.fill(); g.fillStyle = 'rgba(255,220,180,.25)'; g.fillRect(i * w + w * 0.3, j * w, 5, w - 14); } });
const leadTex = () => floorTex((g, s) => { g.fillStyle = '#7c9490'; g.fillRect(0, 0, s, s); const r = rng(13); for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(160,200,190,.2)' : 'rgba(60,80,90,.2)'; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 16, 0, TAU); g.fill(); } g.fillStyle = '#c4d4cc'; for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4, 0, 5, s); g.fillRect(0, i * s / 4, s, 3); } });
const stageTex = () => floorTex((g, s) => { g.fillStyle = '#70283c'; g.fillRect(0, 0, s, s); const w = s / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? '#8c3048' : '#5c2040'; g.fillRect(i * w, j * w, w, w); g.strokeStyle = '#d8a850'; g.lineWidth = 6; g.beginPath(); g.moveTo(i * w + w / 2, j * w + 18); g.lineTo(i * w + w - 18, j * w + w / 2); g.lineTo(i * w + w / 2, j * w + w - 18); g.lineTo(i * w + 18, j * w + w / 2); g.closePath(); g.stroke(); } });
const moltenTex = () => floorTex((g, s) => { const r = rng(17); const q = g.createLinearGradient(0, 0, s, s); q.addColorStop(0, '#ff6c10'); q.addColorStop(0.5, '#e82c10'); q.addColorStop(1, '#ff6c10'); g.fillStyle = q; g.fillRect(0, 0, s, s); g.lineCap = 'round'; for (let i = 0; i < 46; i++) for (const o of [0, -s]) { g.strokeStyle = ['#ffd050', '#ffa030', '#c01c18', '#ffe890'][i % 4]; g.lineWidth = 3 + r() * 14; g.beginPath(); const y = i * s / 46 + o; for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + i) * 30 + Math.sin(x / s * TAU * 3 + i * 3) * 14); g.stroke(); } });
const stepTex = () => floorTex((g, s) => { g.fillStyle = '#d8ccb8'; g.fillRect(0, 0, s, s); const r = rng(19); for (let i = 0; i < 16; i++) { const x = i * s / 16; g.fillStyle = 'rgba(80,60,50,.45)'; g.fillRect(x, 0, 4, s); g.fillStyle = '#fff6e4'; g.fillRect(x + 4, 0, 6, s); } for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(140,110,90,.2)'; g.fillRect(r() * s, r() * s, 4, 4); } });
// 踊りの床。花の形のモザイク
const flowerTex = () => canvasTex(1024, (g, s) => {
  const c = s / 2; g.fillStyle = '#f0e4cc'; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
  const ring = (r, n, len, wid, col, off = 0) => { for (let i = 0; i < n; i++) { g.save(); g.translate(c, c); g.rotate((i + off) / n * TAU); g.fillStyle = col; g.beginPath(); g.ellipse(r, 0, len, wid, 0, 0, TAU); g.fill(); g.strokeStyle = '#d8a848'; g.lineWidth = 7; g.stroke(); g.restore(); } };
  g.lineWidth = 34; g.strokeStyle = '#2c4c74'; g.beginPath(); g.arc(c, c, c - 20, 0, TAU); g.stroke();
  ring(c * 0.7, 16, 62, 30, '#3c7c80'); ring(c * 0.52, 12, 118, 62, '#c83c54'); ring(c * 0.32, 8, 112, 58, '#e8a0a0', 0.5); ring(c * 0.18, 6, 78, 42, '#f4c448');
  g.fillStyle = '#7c2444'; g.beginPath(); g.arc(c, c, 54, 0, TAU); g.fill();
});
// 水の張った広場。空の雲の筋と、沈んだ敷石の目地がうっすら見える
const wetTex = () => floorTex((g, s) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, s, s); const r = rng(23); g.strokeStyle = 'rgba(90,90,100,.16)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); } for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, w = 30 + r() * 120; const q = g.createRadialGradient(0, 0, 0, 0, 0, w); q.addColorStop(0, r() < 0.6 ? 'rgba(255,255,255,.7)' : 'rgba(120,130,170,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); for (const ox of [0, -s, s]) for (const oy of [0, -s, s]) { g.save(); g.translate(x + ox, y + oy); g.scale(1, 0.18); g.fillStyle = q; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); } } });

// ---- 足場の縁と側面 ----
// 側面の絵は上の端が床。水面までの 0.45 は画像の上から 58px
const wallTex = (kind) => floorTex((g, s) => {
  const r = rng(31 + kind.length), course = (y0, y1, w, cols) => { for (let y = y0, j = 0; y < y1; y += 16, j++) for (let x = -w + (j % 2) * w / 2; x < s; x += w) { g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(x + 1.5, y + 1.5, w - 3, 13); } };
  if (kind === 'quay') {
    g.fillStyle = '#8c8880'; g.fillRect(0, 0, s, s); course(12, s, 64, ['#d8d0c0', '#c8c0b4', '#e4dccc', '#bcb8ac']);
    g.fillStyle = '#f8f2e4'; g.fillRect(0, 0, s, 12); g.fillStyle = 'rgba(90,80,70,.45)'; g.fillRect(0, 12, s, 3);
    g.fillStyle = 'rgba(30,60,50,.55)'; g.fillRect(0, 50, s, s - 50);
    for (let x = 0; x < s; x += 5) { g.fillStyle = ['#5c8c3c', '#3c7048', '#7c9c48'][r() * 3 | 0]; g.beginPath(); g.ellipse(x, 48 + r() * 5, 5 + r() * 5, 4 + r() * 6, 0, 0, TAU); g.fill(); }
  } else if (kind === 'brick') {
    g.fillStyle = '#c8b4a0'; g.fillRect(0, 0, s, s); course(0, s, 40, ['#c06848', '#b05c44', '#cc7c54', '#a85440']);
    for (let y = 0; y < s; y += 128) { g.fillStyle = '#f4ecdc'; g.fillRect(0, y, s, 11); for (let x = 8; x < s; x += 32) { g.beginPath(); g.arc(x, y + 11, 7, 0, Math.PI); g.fill(); } }
  } else if (kind === 'deck') {
    g.fillStyle = '#3c281c'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 32) { g.fillStyle = ['#8c6444', '#7c5438', '#9c7450'][r() * 3 | 0]; g.fillRect(x + 2, 0, 28, s); }
    g.fillStyle = '#b88c5c'; g.fillRect(0, 0, s, 14); g.fillStyle = 'rgba(30,60,44,.6)'; g.fillRect(0, 48, s, s - 48);
  } else {
    g.fillStyle = '#7c2444'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 32) { g.fillStyle = 'rgba(30,0,20,.35)'; g.fillRect(x, 0, 12, s); g.fillStyle = '#f0c250'; g.beginPath(); g.arc(x + 16, 14, 16, 0, Math.PI); g.fill(); g.beginPath(); g.arc(x + 16, 38, 4, 0, TAU); g.fill(); }
    g.fillStyle = '#f8d878'; g.fillRect(0, 0, s, 14);
  }
});
// 水ぎわでは、ゆれる照り返しが壁をのぼる
function sideMat(kind, color, U) {
  const m = new THREE.MeshStandardMaterial({ map: wallTex(kind), color, roughness: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.time = U.time;
    sh.vertexShader = 'varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;');
    sh.fragmentShader = 'varying vec3 vP; uniform float time;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float u = vP.x + vP.z, c = sin(u*7. + sin(vP.y*19. + time*1.6)*1.7 + time*1.1) * sin(u*4.3 - time*1.4 + sin(vP.y*11. - time)*1.5);
      totalEmissiveRadiance += vec3(.9,.82,.62) * smoothstep(.35,.95,c) * smoothstep(-.5,-.38,vP.y) * (1. - smoothstep(-.3,-.06,vP.y)) * .7;`);
  };
  m.customProgramCacheKey = () => 'maschera-side';
  return m;
}
// 紅白に巻いた舫い杭
const striped = (out, x, z, y0, y1, c = '#b83c3c') => { const n = Math.max(3, Math.round((y1 - y0) / 0.13)), h = (y1 - y0) / n; for (let i = 0; i < n; i++) out.push(pole(i % 2 ? '#f4ecdc' : c, [x, y0 + (i + 0.5) * h, z], 0.085, 0.085, h, null, 8)); out.push(ball('#f0c250', [x, y1 + 0.07, z], [0.1, 0.09, 0.1])); };
// 縁: 広場は白い石の手すり、船着きは杭と綱、水路は白い笠石、高い所は素焼き、舞台は金
function edgeRails(rails) {
  const list = [];
  for (const q of rails) {
    const [cx, cy, cz] = q.c, [L, hh] = q.e, M = new THREE.Matrix4().makeBasis(V3(...q.u), V3(...q.v), V3(...q.w)).setPosition(...q.c), part = [];
    const high = cy > 2, stage = !high && cz > 22.5, square = !high && !stage && cx < 9.2 && cz > 8.5, dock = !high && !square && !stage && cx > 16.5;
    const cap = high ? '#f4ecdc' : stage ? '#f0c250' : dock ? '#c8a878' : '#f6f0e2';
    if (dock) {
      part.push(bar(cap, [-L, hh - 0.08, 0], [L, hh - 0.08, 0], 0.035), bar(cap, [-L, 0, 0], [L, 0, 0], 0.025), block('#8c6444', [0, -hh + 0.05, 0], [L * 2, 0.1, 0.2]));
    } else {
      part.push(block(cap, [0, hh - 0.045, 0], [L * 2, 0.09, 0.2]), block(high ? '#b86048' : stage ? '#7c2444' : '#d8d0c0', [0, -hh + 0.06, 0], [L * 2, 0.12, 0.17]));
    }
    const n = Math.max(1, Math.round(L * 2 / (dock ? 1.3 : 0.34)));
    for (let i = 0; i <= n; i++) {
      const x = -L + 0.08 + (L * 2 - 0.16) * i / n;
      if (dock) striped(part, x, 0, -hh, hh + 0.12);
      else part.push(pole(high ? '#d88c68' : stage ? '#f8d878' : '#ece6d8', [x, -0.02, 0], 0.035, 0.065, hh * 2 - 0.16, null, 6));
    }
    for (const g of part) list.push(g.applyMatrix4(M));
  }
  return mesh(list, S.paint);
}
// 水に下りる石段と、縁に立つ舫い杭。どれも手すりの外
function quaySteps(out) {
  const run = (x0, z0, x1, z1, nx, nz) => { const along = x0 !== x1, len = along ? x1 - x0 : z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; [[0.22, -0.16], [0.42, -0.31]].forEach(([d, y], i) => out.push(block(i ? '#c4c0b0' : '#eee8da', [mx + nx * d, y - 0.09, mz + nz * d], along ? [len, 0.18, 0.22] : [0.22, 0.18, len]))); out.push(block('#4c7c48', [mx + nx * 0.54, SEA + 0.02, mz + nz * 0.54], along ? [len, 0.06, 0.04] : [0.04, 0.06, len])); };
  run(-7, 22, -4.4, 22, 0, 1); run(4.4, 22, 9, 22, 0, 1); run(9, 17.2, 9, 22, 1, 0); run(9, 9.2, 9, 13.4, 1, 0); run(13, 14.2, 13, 17, 1, 0); run(13, 7, 13, 9, 1, 0); run(17.4, 2, 20.6, 2, 0, 1); run(9, 3, 9.6, 3, 0, 1);
  for (const [x, z] of [[-4.2, 22.55], [4.2, 22.55], [9.6, 22.4], [9.6, 17.4], [9.6, 13.2], [13.6, 16.8], [13.6, 14.2], [13.6, 7.2], [-7.5, 22.5], [33.6, -1.4], [33.6, 1.4], [30.5, 2.55]]) striped(out, x, z, SEA - 0.1, 0.62, '#2c4c8c');
}

// ---- 町と置き物 ----
function build(kit) {
  state(kit);
  const g = kit.group, r = rng(41), town = [], lit = [], near = [], nearLit = [], front = [];
  const lantern = (x, y, z, to = nearLit, o = near) => { to.push(ball('#ffd890', [x, y, z], [0.11, 0.15, 0.11], null, 8, 6)); o.push(cone('#3c2c28', [x, y + 0.19, z], 0.13, 0.1, 6)); };
  const stake = (x, z, y = 0.9) => { front.push(pole('#5c4434', [x, (y + SEA - 0.6) / 2, z], 0.09, 0.11, y - SEA + 0.6), pole('#e8e0d0', [x, y - 0.12, z], 0.095, 0.095, 0.12), pole('#b83c3c', [x, y - 0.3, z], 0.1, 0.1, 0.14)); };

  // 潟: 杭、葦の浅瀬、遠くの島
  for (const [x, z] of [[32.6, -2.6], [29, -2.6], [33.3, 2.6], [28, 2.9], [23, -2.4], [25, -2.4], [23.4, 2.8], [25.6, 2.8], [20.5, 2.5]]) stake(x, z);
  for (const [x, z, n] of [[25, -6, 26], [33, -6, 18], [31, 7, 20], [22, 8, 14]]) { town.push(ball('#8c9468', [x, SEA, z], [2.2, 0.16, 1.4], null, 14, 6)); for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 3.4, pz = z + (r() - 0.5) * 2; town.push(cone('#a8a468', [px, SEA + 0.4, pz], 0.05, 0.8 + r() * 0.5, 4)); } }
  for (let i = 0; i < 12; i++) { const x = 20 + r() * 26, z = -22 - r() * 9; house(town, lit, r, x, z, 1.6 + r() * 1.4, 2 + r() * 2.2, 1.6, i % 5); }
  // 遠い鐘楼
  const belfry = (x, z, h, col) => { town.push(block(col, [x, h / 2 - 1.2, z], [1.4, h, 1.4]), block(STONE, [x, h - 1.05, z], [1.7, 0.3, 1.7])); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) town.push(pole(STONE, [x + a * 0.55, h - 0.3, z + b * 0.55], 0.11, 0.11, 1.3)); town.push(block(STONE, [x, h + 0.45, z], [1.6, 0.25, 1.6]), put(tint(new THREE.ConeGeometry(1.05, 2.2, 4), '#6c9c8c'), [x, h + 1.65, z], [0, Math.PI / 4, 0]), ball('#f0c850', [x, h + 2.9, z], [0.16, 0.16, 0.16])); };
  belfry(34, -16, 8, '#b85c44');

  // 水路の町: 奥は 2 段、手前は低い手すりと杭だけ
  { let x = 8.6, i = 0; while (x < 23) { const w = 1.6 + r() * 1.2; house(town, lit, r, x + w / 2, -3.3 - (i % 2) * 0.25, w, 3.2 + r() * 2.2 + (i % 3) * 0.5, 2.2, i % 5); x += w + 0.02; i++; } }
  { let x = 6; let i = 0; while (x < 26) { const w = 2 + r() * 1.4; house(town, lit, r, x + w / 2, -8.5 - r(), w, 4.5 + r() * 3, 2.4, (i + 2) % 5); x += w + 0.05; i++; } }
  { let x = -12, i = 0; while (x < 8) { const w = 2 + r() * 1.4; house(town, lit, r, x + w / 2, -4 - r() * 2, w, 4 + r() * 2.4, 2.4, (i + 4) % 5); x += w + 0.05; i++; } }
  // 水路の手前の飛び石と舟
  for (const [x, z] of [[18.5, 3.4], [15.5, 4.2], [14.6, -2.3], [13.2, 2.6]]) stake(x, z, 0.5);
  const boat = (x, z, ry, col) => { const a = []; a.push(ball(col, [0, 0, 0], [1.2, 0.24, 0.4], null, 14, 8), block('#c8a070', [0, 0.17, 0], [1.3, 0.06, 0.5]), cone('#c8c8d0', [1.2, 0.3, 0], 0.07, 0.46, 5, [0, 0, -0.5])); for (const q of a) { q.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, SEA + 0.12, z)); front.push(q); } };
  boat(16, 4.6, 0.2, '#3c6c80'); boat(19.8, 5.2, -0.3, '#a84438'); boat(15, -2.7, 0, '#24202c');
  // 洗濯物の綱
  S.laundry = [];
  for (const [a, b] of [[[10, 3.1, -3.2], [14.4, 3.4, -3.2]], [[16.2, 2.6, -3.2], [20.4, 3.0, -3.2]]]) {
    near.push(bar('#8c7c6c', a, [(a[0] + b[0]) / 2, a[1] - 0.22, a[2] + 0.5], 0.012), bar('#8c7c6c', [(a[0] + b[0]) / 2, a[1] - 0.22, a[2] + 0.5], b, 0.012));
    const cl = ['#f4f0e8', '#d85c5c', '#5c8cc0', '#f0c050', '#f4f0e8', '#78a878'];
    for (let i = 0; i < 6; i++) { const u = (i + 0.7) / 7, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - 0.22 * (1 - Math.abs(u - 0.5) * 2); const o = mesh([block(cl[i], [0, -0.28 - (i % 2) * 0.05, 0], [0.34, 0.5 + (i % 2) * 0.12, 0.03])], S.paint); o.position.set(x, y, a[2] + 0.5 - Math.abs(u - 0.5) * 0.9); g.add(o); S.laundry.push(o); }
  }
  // 猫: 窓辺と橋のたもと
  for (const [x, y, z, ry, c] of [[10.7, 0.9, -3.1, 0.5, '#e8983c'], [20.2, 0.02, -1.6, -0.7, '#2c2830']]) { const o = new THREE.Mesh(cat(c), S.paint); o.castShadow = true; o.position.set(x, y, z); o.rotation.y = ry; g.add(o); (S.cats || (S.cats = [])).push(o); }
  near.push(block(STONE, [10.7, 0.83, -3.15], [0.9, 0.12, 0.4]));
  // 仮面の店。窓の仮面が玉を目で追う
  near.push(block('#5c3c5c', [8.1, 0.95, -2.55], [1.7, 1.9, 0.5]), block('#2c1c30', [8.1, 1.0, -2.29], [1.3, 1.1, 0.04]), block('#c84c5c', [8.1, 1.95, -2.2], [1.9, 0.1, 0.8], [0.3, 0, 0]));
  S.masks = [[-0.35, 1.2, '#f8f4ec'], [0.3, 1.25, '#f0c858'], [-0.02, 0.75, '#e8a8b8']].map(([dx, y, c]) => { const o = mesh([ball(c, [0, 0, 0], [0.2, 0.25, 0.09], null, 12, 8), ball('#241c28', [-0.07, 0.04, 0.085], [0.045, 0.025, 0.02], null, 6, 4), ball('#241c28', [0.07, 0.04, 0.085], [0.045, 0.025, 0.02], null, 6, 4), cone('#d8a040', [0, 0.3, 0], 0.07, 0.22, 5)], S.paint, false); o.position.set(8.1 + dx, y, -2.2); g.add(o); return o; });
  for (const x of [21.2, 17, 13, 9.2]) { near.push(pole('#3c3438', [x, 0.7, -2.15], 0.035, 0.05, 1.4)); lantern(x, 1.5, -2.15); }

  // ガラス工房: 手前に低い窯、奥に煙突
  near.push(block('#8c4434', [14.6, 0.05, 11.4], [1.8, 1.6, 2.8]), put(tint(new THREE.SphereGeometry(0.9, 14, 8, 0, TAU, 0, Math.PI / 2), '#a85840'), [14.6, 0.85, 11.4], null, [1, 0.7, 1.4]), ...[0, 1, 2, 3, 4, 5].map((i) => put(tint(new THREE.TorusGeometry(0.9, 0.035, 4, 24, Math.PI), '#d89070'), [14.6, 0.85, 11.4], [0, i * Math.PI / 6, 0], [1, 0.7, 1.4])), block(STONE, [14.6, 0.88, 11.4], [2, 0.14, 3.1]), pole('#7c3c30', [14.9, 1.75, 11.4], 0.16, 0.24, 0.9, null, 8), ball('#ffb040', [14.9, 2.25, 11.4], [0.13, 0.2, 0.13]), put(arch('#ffb030', 0.9, 0.85), [13.68, 0.0, 11.4], [0, -Math.PI / 2, 0]));
  nearLit.push(put(arch('#ffd060', 0.6, 0.6), [13.66, 0.05, 11.4], [0, -Math.PI / 2, 0]));
    // 工房の棚の色ガラス
  S.glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.78, emissive: lin('#402018'), emissiveIntensity: 0.5 });
  const vases = [];
  near.push(block('#7c5c40', [14.4, 0.05, 15.2], [1.5, 0.12, 2]), block('#7c5c40', [14.4, -0.6, 14.3], [1.5, 1.2, 0.1]), block('#7c5c40', [14.4, -0.6, 16.1], [1.5, 1.2, 0.1]));
  ['#40c8d0', '#e84c80', '#f0c040', '#6c70e8', '#50d890', '#f07030'].forEach((c, i) => { const x = 14 + (i % 2) * 0.7, z = 14.5 + Math.floor(i / 2) * 0.6; vases.push(ball(c, [x, 0.34, z], [0.2, 0.22, 0.2], null, 12, 8), pole(c, [x, 0.6, z], 0.11, 0.05, 0.22, null, 10)); });
  g.add(mesh(vases, S.glass, false));
  // ガラスの風鈴
  S.chime = new THREE.Group(); { const a = [pole('#5c4434', [0, 0, 0], 0.03, 0.03, 0.9, [Math.PI / 2, 0, 0])]; ['#60d0e0', '#f07890', '#f4d050', '#90a0f8', '#70e0a0'].forEach((c, i) => a.push(bar('#c8c0b0', [0, 0, -0.36 + i * 0.18], [0, -0.2 - (i % 2) * 0.12, -0.36 + i * 0.18], 0.006), ball(c, [0, -0.3 - (i % 2) * 0.12, -0.36 + i * 0.18], [0.07, 0.11, 0.07]))); S.chime.add(mesh(a, S.glass, false)); }
  S.chime.position.set(13.35, 1.75, 14.5); g.add(S.chime); near.push(pole('#5c4434', [13.35, 0.85, 15.05], 0.04, 0.05, 1.9));

  // 柱廊: 広場の奥の辺と左の辺
  const colonnade = (along, a0, a1, fix) => {
    const n = Math.round((a1 - a0) / 1.45), step = (a1 - a0) / n, P = (a, b, y) => (along === 'x' ? [a, y, fix + b] : [fix + b, y, a]), sz = (w, h, d) => (along === 'x' ? [w, h, d] : [d, h, w]);
    for (let i = 0; i <= n; i++) { const a = a0 + i * step; near.push(pole(STONE, P(a, 0, 0.85), 0.11, 0.14, 1.7, null, 10), block(STONE, P(a, 0, 1.75), sz(0.36, 0.14, 0.36)), block(STONE, P(a, 0, 0.07), sz(0.34, 0.14, 0.34))); }
    const ry = along === 'x' ? 0 : Math.PI / 2;
    for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * step; near.push(put(tint(new THREE.TorusGeometry(step / 2 - 0.06, 0.09, 5, 10, Math.PI), STONE), P(a, 0, 1.72), [0, ry, 0], [1, 1.05, 1])); nearLit.push(put(arch('#e8b870', 0.52, 0.9), P(a, -0.78, 0.2), [0, ry, 0])); }
    const len = a1 - a0 + 0.4, mid = (a0 + a1) / 2;
    near.push(block('#f0dcd0', P(mid, -0.45, 3.0), sz(len, 1.1, 1.1)), block(STONE, P(mid, -0.4, 2.45), sz(len + 0.1, 0.14, 1.25)), block(STONE, P(mid, -0.4, 3.6), sz(len + 0.1, 0.16, 1.3)), block('#c87868', P(mid, -0.9, 1.1), sz(len, 2.6, 0.16)));
    for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * step; (i % 2 ? nearLit : near).push(put(arch('#4c3848', 0.42, 0.72), P(a, 0.115, 2.6), [0, ry, 0])); for (const k of [-0.5, 0.5]) near.push(put(tint(new THREE.CircleGeometry(0.11, 4), '#d88c80'), P(a + k * step * 0.9, 0.115, 3.25), [0, ry, 0])); }
    for (let a = a0; a <= a1; a += 0.48) near.push(cone(STONE, P(a, 0.1, 3.82), 0.09, 0.3, 4));
  };
  colonnade('x', -0.2, 7.8, 8.3);
  colonnade('z', 9.6, 21.6, -7.6);
  // 広場の角の柱と翼のない獅子はいらないので、灯りの柱を 2 本
  for (const [x, z] of [[-6.4, 21.4], [8.4, 21.4]]) { near.push(pole(STONE, [x, 0.12, z], 0.34, 0.4, 0.24), pole('#8c5c6c', [x, 1.4, z], 0.1, 0.13, 2.6, null, 10)); lantern(x, 2.85, z); lantern(x + 0.28, 2.55, z); lantern(x - 0.28, 2.55, z); }

  // 時計塔: 打ち上げ台の上の正面に文字盤と扉
  const face = canvasTex(512, (c, s) => { const h = s / 2; c.fillStyle = '#1c3c78'; c.beginPath(); c.arc(h, h, h, 0, TAU); c.fill(); c.strokeStyle = '#f0c858'; c.lineWidth = 22; c.beginPath(); c.arc(h, h, h - 14, 0, TAU); c.stroke(); c.lineWidth = 8; c.beginPath(); c.arc(h, h, h * 0.62, 0, TAU); c.stroke(); c.fillStyle = '#f8e8b0'; for (let i = 0; i < 24; i++) { c.save(); c.translate(h, h); c.rotate(i / 24 * TAU); c.fillRect(-4, -h * 0.86, 8, i % 2 ? 20 : 42); c.restore(); } c.beginPath(); c.arc(h, h, 46, 0, TAU); c.fill(); for (let i = 0; i < 12; i++) { c.save(); c.translate(h, h); c.rotate(i / 12 * TAU); c.beginPath(); c.moveTo(-9, -46); c.lineTo(0, -88); c.lineTo(9, -46); c.fill(); c.restore(); } });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.4, emissive: lin('#fff'), emissiveMap: face, emissiveIntensity: 0.15 })); clock.position.set(-6, 3.0, 9.03); g.add(clock); S.clock = clock;
  const hand = (len, w) => { const o = mesh([block('#f4d878', [0, len / 2 - 0.08, 0], [w, len, 0.03])], S.paint, false); o.position.set(-6, 3.0, 9.07); g.add(o); return o; };
  S.hands = [hand(0.62, 0.11), hand(0.9, 0.07)];
  near.push(put(arch(STONE, 1.5, 2.1), [-2.5, 0, 9.02]), put(arch('#3c2830', 1.2, 1.9), [-2.5, 0, 9.04]), block(STONE, [-4.5, 4.35, 9.04], [7.1, 0.2, 0.16]), block(STONE, [-4.5, 1.95, 9.04], [7.1, 0.1, 0.1]));
  for (const x of [-7.3, -4.3, -3.3, -1.7]) nearLit.push(put(arch('#ffd890', 0.36, 0.7), [x, 2.7, 9.03]));
  for (let x = -7.8; x <= -1.2; x += 0.55) near.push(cone('#e8d8c0', [x, 4.62, 9.1], 0.11, 0.26, 4));

  // 屋根の下の家々と、塔の高み
  for (const [x, z, w, h] of [[-10.5, 8.1, 3.6, 5.2], [-13, 3.9, 0.1, 1]]) if (w > 1) near.push(block('#d4a874', [x, h / 2 - 1.2, z - 0.1], [w, h, 0.2]));
  for (let z = 4.7; z < 17; z += 1.15) { for (const y of [0.6, 2.2]) (r() < 0.5 ? nearLit : near).push(put(arch(r() < 0.5 ? '#4c3c48' : '#e8c890', 0.44, 0.85), [-8.97, y, z], [0, Math.PI / 2, 0])); }
  near.push(block(STONE, [-8.95, 1.9, 10.5], [0.1, 0.1, 13]));
  // 屋根と鐘の塔の下がりの壁の窓と帯
  const win = (x, y, z, ry, i) => { near.push(put(arch(STONE, 0.6, 0.98), [x, y - 0.06, z], [0, ry, 0])); (i % 3 ? nearLit : near).push(put(arch(i % 3 ? '#ffd890' : '#4c3440', 0.42, 0.8), [x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02], [0, ry, 0])); };
  for (let i = 0; i < 4; i++) win(-7.98, 3.15 + i * 0.22, 9.8 + i * 1.15, Math.PI / 2, i);
  for (let i = 0; i < 3; i++) { win(-8.98, 4.35, 14.55 + i * 0.95, Math.PI / 2, i + 1); win(-12.3 + i * 1.3, 4.35, 17.02, 0, i); }
  near.push(block(STONE, [-11, 5.45, 17.04], [4, 0.12, 0.08]), block(STONE, [-8.98, 5.45, 15.5], [0.08, 0.12, 3]));
  for (let i = 0; i < 6; i++) sideHouse(town, lit, r, -14.2 - (i % 2) * 0.3, -1 + i * 3.6, 3.4, 4.6 + r() * 1.4 + (i % 3) * 0.6, 2, i % 5);
  for (let i = 0; i < 9; i++) sideHouse(town, lit, r, -20 - r() * 2, -6 + i * 4, 3.6, 5 + r() * 3, 2, (i + 2) % 5);
  { // 鐘の塔の上の屋根と鐘
    const cx = -11, cz = 14.3;
    for (const [a, b] of [[-1.85, 0], [1.85, 0]]) near.push(pole(STONE, [cx + a, 7.1, cz], 0.13, 0.16, 2.8, null, 10));
    near.push(block(STONE, [cx, 8.55, cz], [4.3, 0.28, 0.7]), put(tint(new THREE.ConeGeometry(0.9, 2.6, 4), '#5c9484'), [cx, 10, cz], [0, Math.PI / 4, 0]), ball('#f0c850', [cx, 11.4, cz], [0.18, 0.18, 0.18]));
    S.bell = mesh([put(tint(new THREE.CylinderGeometry(0.22, 0.48, 0.7, 14, 1, true), '#d8a848'), [0, -0.6, 0]), ball('#d8a848', [0, -0.24, 0], [0.23, 0.2, 0.23], null, 12, 8), ball('#8c6428', [0, -0.95, 0], [0.1, 0.1, 0.1])], vmat({ metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }));
    S.bell.position.set(cx, 8.5, cz); g.add(S.bell);
  }
  // 塔の打ち上げ台の上: 手すりの角の金の玉
  for (const [x, z] of [[-8, 3], [-1, 3], [-1, 9]]) near.push(ball('#f0c850', [x, 5.15, z], [0.17, 0.17, 0.17]), pole(STONE, [x, 4.8, z], 0.09, 0.12, 0.6));

  // 綱と灯。鐘の塔から水の舞台まで
  const A = [-11, 9.0, 16.9], B = [-4.95, 3.0, 26];
  near.push(bar('#3c3030', A, B, 0.035), pole('#8c5c48', [-4.95, 1.2, 27.3], 0.1, 0.12, 3.6), bar('#3c3030', B, [-4.95, 3.0, 27.3], 0.035), pole(STONE, [-11, 7.6, 17], 0.08, 0.1, 3));
  for (let i = 1; i < 10; i++) { const u = i / 10, p = A.map((a, k) => a + (B[k] - a) * u); lantern(p[0], p[1] - 0.3, p[2]); near.push(cone(['#e8506c', '#f4c440', '#40b0a8'][i % 3], [p[0] + 0.3, p[1] - 0.6, p[2] + 0.4], 0.14, 0.36, 3, [Math.PI, 0, 0])); }

  // 水の舞台: 灯の柱、花の輪、楽師
  for (let i = 0; i < 14; i++) { const x = -3.7 + i % 7 * 1.23, z = i < 7 ? 22.75 : 29.25; front.push(ball(['#f4d060', '#e86c80', '#f4f0e0'][i % 3], [x, 0.06, z], [0.2, 0.09, 0.2])); }
  for (const [x, z, h] of [[-3.8, 23.2, 2.4], [3.8, 23.2, 2.4], [3.8, 28.8, 1.0], [-3.8, 28.8, 1.0]]) { near.push(pole('#d8a848', [x, h / 2, z], 0.05, 0.07, h)); lantern(x, h + 0.12, z); }
  near.push(put(tint(new THREE.TorusGeometry(1.7, 0.14, 6, 26, Math.PI), '#7c2444'), [0, 1.0, 23.15]), block('#7c2444', [-1.7, 0.5, 23.15], [0.26, 1, 0.26]), block('#7c2444', [1.7, 0.5, 23.15], [0.26, 1, 0.26]));
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; lantern(Math.cos(a) * 1.7, 1.0 + Math.sin(a) * 1.7 + 0.1, 23.32); }
  S.players = [[-3, 23.9, '#2c4c8c', '#f0c858', 2], [3, 23.9, '#8c2c4c', '#40a898', 1], [3.3, 28, '#2c6c58', '#e8708c', 0]].map(([x, z, a, b, k]) => { const { o } = dancer(a, b, k, S.cloth); o.position.set(x, 0, z); o.rotation.y = Math.atan2(-x, 26 - z); g.add(o); return o; });

  // 仮面の踊りの輪。玉の通り道（東と西）は空ける
  const P = PLAN().disc, cols = [['#c8304c', '#f4c440'], ['#2c3c84', '#e8e0f0'], ['#207c70', '#f08c40'], ['#7c2c80', '#60c8d0'], ['#201c30', '#c83c54'], ['#e8a030', '#8c2c50'], ['#3c70c0', '#f4d8e0'], ['#e86c8c', '#40507c']];
  S.dancers = [];
  [0.72, 1.18, 1.64, 2.1, 2.56, 3.72, 4.18, 4.64, 5.1, 5.56].forEach((a, i) => { const d = dancer(...cols[i % 8], i % 4, S.cloth); g.add(d.o); S.dancers.push({ ...d, a, r: 3.35 + (i % 2) * 0.12 }); });
  // 近づいて仮面を見せる踊り手
  fine = true; S.hero = dancer('#a82850', '#2c7c8c', 1, S.cloth); fine = false; g.add(S.hero.o); S.board = g;
  // その奥に連なる灯。仮面を見上げる間だけ灯る
  { const a = [], b = []; for (const [p0, p1, n] of [[[-1.5, 2.7, 9.5], [8.8, 2.9, 12.6], 14], [[-4, 2.9, 9.6], [7, 3.9, 8.8], 16], [[-6.5, 2.5, 12], [1, 2.7, 9.4], 10]]) { let prev; for (let i = 0; i <= n; i++) { const u = i / n, q = p0.map((v, k) => v + (p1[k] - v) * u); q[1] -= Math.sin(u * Math.PI) * 0.45; if (prev) a.push(bar('#3c2c30', prev, q, 0.008, 3)); b.push(ball(['#ffd060', '#ff8c60', '#fff0c0'][i % 3], [q[0], q[1] - 0.12, q[2]], [0.09, 0.12, 0.09], null, 8, 6)); prev = q; } }
    S.garland = new THREE.Group(); S.garland.add(mesh(a, S.paint, false), new THREE.Mesh(mergeGeometries(b), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) }))); S.garland.visible = false; g.add(S.garland); }

  // 鳩
  S.pigeons = []; const pg = pigeon(), wg = wing();
  for (let i = 0; i < 16; i++) { const o = new THREE.Group(), body = new THREE.Mesh(pg, S.paint), l = new THREE.Mesh(wg, vmat({ side: THREE.DoubleSide })), q = l.clone(); l.position.set(0.08, 0.16, 0); q.position.set(-0.08, 0.16, 0); q.rotation.y = Math.PI; o.add(body, l, q);
    const x = 4.6 + r() * 3.8, z = 11 + r() * 8.6; o.position.set(x, 0, z < 17 && z > 13.5 ? z + 4 : z); o.rotation.y = r() * TAU; g.add(o); S.pigeons.push({ o, l, q, home: o.position.clone(), a: r() * TAU, up: 0 }); }

  // 渡し板: 鏡の上の細い板と脚
  const planks = [];
  const boardwalk = (x0, x1, z) => { for (let x = x0; x < x1; x += 0.42) planks.push(block(['#a8784c', '#b88c5c', '#94683c'][r() * 3 | 0], [x, 0.045, z + (r() - 0.5) * 0.04], [0.36, 0.05, 1.5])); for (let x = x0; x <= x1; x += 1.3) for (const s of [-0.7, 0.7]) planks.push(block('#5c4030', [x, 0.03, z + s], [0.14, 0.09, 0.14])); };
  boardwalk(5, 9, 15); boardwalk(-5.2, -1.2, 15);

  // 水の舞台と桟橋の下の杭
  for (let x = -3.5; x <= 3.5; x += 1.4) front.push(pole('#5c4434', [x, -0.5, 29.05], 0.12, 0.14, 1));

  quaySteps(front);

  const meshes = [mesh(town, S.paint, false), mesh(near, S.paint), mesh(front, S.paint), mesh(planks, S.paint, false), mesh(lit, S.lit, false), mesh(nearLit, S.lit, false)];
  g.add(...meshes);
  S.square = [meshes[1], meshes[5]];
  for (const o of meshes) if (o !== meshes[3]) reflect(o, S.seaRef, g);
  reflect(meshes[1], S.sqRef, g); reflect(meshes[5], S.sqRef, g);
  reflect(clock, S.sqRef, g).material = S.sqRef;
  clock.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(clock.geometry.attributes.position.count * 3).fill(0.55), 3));
  for (const d of [...S.dancers, S.hero]) { reflect(d.body, S.sqRef, g); reflect(d.skirt, S.sqRef, g); }
  if (S.rails) reflect(S.rails, S.sqRef, g);
  // 玉の写し
  const orb = new THREE.Mesh(tint(new THREE.SphereGeometry(0.3, 16, 12), '#f8f0dc'), S.paint); orb.visible = false; g.add(orb); S.orb = orb; S.orbRef = reflect(orb, S.sqRef, g);
  // ガラス玉の中の色の帯
  const swirl = [];
  ['#ff4c7c', '#30c8d8', '#ffc830'].forEach((c, i) => swirl.push(put(tint(new THREE.TorusGeometry(0.15, 0.045, 6, 24, 4.2), c), [0, 0, 0], [i * 1.9, i * 1.1, i * 2.3])));
  S.swirl = mesh(swirl, vmat({ emissive: lin('#301808'), roughness: 0.2 }), false); g.add(S.swirl);
  S.halo = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.82, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, depthWrite: false })); g.add(S.halo);

  // 海
  const nm = floorTex((c, s) => { c.fillStyle = '#808080'; c.fillRect(0, 0, s, s); const q = rng(29); for (let i = 0; i < 900; i++) { const x = q() * s, y = q() * s, v = q() < 0.5 ? 255 : 0; c.fillStyle = `rgba(${v},${v},${v},.16)`; c.beginPath(); c.ellipse(x, y, 10 + q() * 30, 2 + q() * 4, 0, 0, TAU); c.fill(); } });
  nm.colorSpace = THREE.NoColorSpace; nm.repeat.set(14, 14);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a8b8bc', roughness: 0.18, metalness: 0.15, bumpMap: nm, bumpScale: 1.6, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 }));
  sea.position.set(6, SEA, 8); sea.receiveShadow = true; g.add(sea); S.sea = sea; S.nm = nm;

  // 夜の水に浮かぶ紙の灯と、灯をともした小舟
  { const q = rng(41), glow = [], boats = [], HUE = ['#ffd070', '#ff8c5c', '#ff7090', '#ffe8b0', '#70e0c8'];
    for (let i = 0; i < 90; i++) {
      const x = -20 + q() * 32, z = 19 + q() * 22; if (x > -5.5 && x < 5.5 && z < 30.5) continue;
      glow.push(pole(HUE[i % 5], [x, SEA + 0.14, z], 0.13, 0.09, 0.22, null, 8), put(tint(new THREE.CircleGeometry(0.24, 8).rotateX(-Math.PI / 2), '#8c6438'), [x, SEA + 0.03, z]));
    }
    for (const [x, z, a] of [[-9.5, 27, 0.5], [-7, 34, -0.7], [7.5, 30, 1.2], [-15, 22, 0.2]]) {
      boats.push(ball('#2c1c24', [x, SEA + 0.12, z], [1.3, 0.2, 0.4], [0, a, 0], 12, 6), ball('#e8b850', [x, SEA + 0.24, z], [0.9, 0.07, 0.24], [0, a, 0], 12, 4), bar('#6c4c34', [x, SEA, z], [x, SEA + 1.3, z], 0.03));
      glow.push(ball('#ffd890', [x, SEA + 1.42, z], [0.17, 0.2, 0.17]));
    }
    S.floats = new THREE.Group(); S.floats.add(mesh(glow, new THREE.MeshBasicMaterial({ vertexColors: true }), false), mesh(boats, S.paint, false)); g.add(S.floats);
  }
  // 朝もや
  { const puff = canvasTex(128, (c, s) => { const h = s / 2, k = c.createRadialGradient(h, h, 0, h, h, h); k.addColorStop(0, 'rgba(255,252,246,.85)'); k.addColorStop(1, 'rgba(255,252,246,0)'); c.fillStyle = k; c.fillRect(0, 0, s, s); });
    const q = rng(43), m = new THREE.MeshBasicMaterial({ map: puff, transparent: true, opacity: 0.6, depthWrite: false, fog: false }); S.mist = new THREE.Group();
    for (let i = 0; i < 26; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); const x = 8 + q() * 34, z = -14 + q() * 26; o.position.set(x, SEA + 0.08 + q() * 0.2, z); o.scale.set(4 + q() * 7, 1, 2 + q() * 4); o.userData.fx = true; o.userData.modern = true; S.mist.add(o); }
    S.mist.userData.m = m; g.add(S.mist);
  }

  // 花火
  const N = 7 * 90, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), dirs = [], q = rng(31);
  for (let i = 0; i < N; i++) { const a = q() * TAU, b = Math.acos(2 * q() - 1), v = 0.75 + q() * 0.25; dirs.push([Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v]); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = canvasTex(64, (c) => { const h = c.createRadialGradient(32, 32, 0, 32, 32, 32); h.addColorStop(0, '#fff'); h.addColorStop(0.35, '#fffc'); h.addColorStop(1, '#fff0'); c.fillStyle = h; c.fillRect(0, 0, 64, 64); });
  const fw = new THREE.Points(fg, new THREE.PointsMaterial({ map: dot, size: 0.62, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  fw.userData.fx = true; fw.frustumCulled = false; g.add(fw);
  S.fire = { fw, pos, col, dirs, at: [[-9, 6.5, 27], [-3, 8, 17], [5, 7, 22], [-12, 6, 33], [-6, 9, 20], [9, 5, 30], [1, 9, 14]], cols: ['#ff5c8c', '#ffd050', '#50e0d0', '#c080ff', '#ff8c40', '#80c0ff', '#ffffff'] };
}

// ---- 動くもの ----
function deck(kit, m) {
  const o = new THREE.Group(), list = [], angel = m.skin === 'angel';
  if (!angel) {
    // 黒い小舟。船頭は舳先で居眠り
    list.push(block('#1c1824', [0, -0.09, 0], [m.hw * 2, 0.16, m.hd * 2]), ball('#14101c', [0, -0.28, 0], [m.hw + 0.9, 0.34, m.hd * 0.9], null, 18, 8));
    for (let i = -4; i <= 4; i++) list.push(block('#8c5438', [i * 0.24, -0.005, 0], [0.19, 0.02, m.hd * 2 - 0.2]));
    for (const s of [-1, 1]) list.push(block('#141018', [0, 0.14, s * m.hd], [m.hw * 2 + 0.1, 0.3, 0.1]), block('#d8a848', [0, 0.3, s * m.hd], [m.hw * 2 + 0.1, 0.035, 0.12]));
    list.push(cone('#c8ccd8', [-m.hw - 0.95, 0.12, 0], 0.11, 0.85, 4, [0, 0, 0.4]), cone('#141018', [m.hw + 0.95, 0.02, 0], 0.12, 0.6, 4, [0, 0, -0.7]));
    const man = mesh([ball('#e8e4dc', [0, 0.34, 0], [0.2, 0.3, 0.18]), ball('#304c80', [0, 0.36, 0], [0.205, 0.07, 0.19]), ball('#f0c8a0', [0.02, 0.72, 0], [0.14, 0.14, 0.14]), pole('#e8c868', [0.04, 0.84, 0], 0.22, 0.24, 0.04), pole('#e8c868', [0.04, 0.9, 0], 0.11, 0.13, 0.12), bar('#8c5c38', [0.1, 0.4, 0.22], [0.9, 0.05, 0.4], 0.028)], S.paint);
    man.position.set(-m.hw - 0.4, -0.02, 0); man.rotation.z = -0.2; o.add(man); S.man = man;
    const zz = [0, 1, 2].map(() => { const s = mesh([block('#ffffff', [0, 0.05, 0], [0.12, 0.022, 0.022]), block('#ffffff', [0, 0, 0], [0.022, 0.13, 0.022], [0, 0, -0.85]), block('#ffffff', [0, -0.05, 0], [0.12, 0.022, 0.022])], S.paint, false); o.add(s); return s; });
    kit.anim.push((t) => { zz.forEach((s, i) => { const u = (t * 0.35 + i / 3) % 1, idle = !m.going && m.s === 0; s.visible = idle; s.position.set(-m.hw - 0.3 + u * 0.4, 1.0 + u * 0.9, 0); s.scale.setScalar(0.6 + u * 0.7); }); });
  } else {
    // 花飾りの空の舟。綱の滑車から 4 本の綱で吊る
    list.push(block('#d8a848', [0, -0.09, 0], [m.hw * 2, 0.16, m.hd * 2]), ball('#7c2444', [0, -0.24, 0], [m.hw * 1.1, 0.28, m.hd * 1.1], null, 14, 8));
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { list.push(bar('#e8d8a8', [a * m.hw, 0.3, b * m.hd], [0, 3.15, 0], 0.016)); list.push(ball(a * b > 0 ? '#f4f0e8' : '#e86c8c', [a * m.hw, 0.36, b * m.hd], [0.13, 0.13, 0.13])); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; list.push(ball(['#f4c440', '#f4f0e8', '#e8506c', '#40b0a8'][i % 4], [Math.cos(a) * m.hw * 1.05, -0.05, Math.sin(a) * m.hd * 1.05], [0.1, 0.09, 0.1], null, 6, 4)); }
    for (const s of [-1, 1]) list.push(put(tint(new THREE.SphereGeometry(1, 8, 6), '#f8f4ec'), [s * (m.hw + 0.45), 0.1, 0], [0, 0, s * 0.35], [0.55, 0.07, 0.4]));
    list.push(ball('#d8a848', [0, 3.15, 0], [0.14, 0.14, 0.14]));
  }
  // 乗り降りできる辺は開け、閉じている辺には低い柵
  const rails = {};
  for (const [s, x, z, w, d] of [['e', m.hw, 0, 0.08, m.hd * 2], ['w', -m.hw, 0, 0.08, m.hd * 2], ['n', 0, -m.hd, m.hw * 2, 0.08], ['s', 0, m.hd, m.hw * 2, 0.08]]) { const e = mesh([block('#e8c868', [x, 0.32, z], [w, 0.09, d]), block('#e8c868', [x, 0.16, z], [w * 0.6 + 0.03, 0.3, d * 0.6 + 0.03])], S.paint, false); o.add(e); rails[s] = e; }
  o.add(mesh(list, S.paint));
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const s in rails) rails[s].visible = !(m.open || '').includes(s); });
  return o;
}
const movers = {
  tray: (m, kit) => deck(kit, m),
  disc: (m, kit) => {
    const o = new THREE.Group(), map = flowerTex();
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 56).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.22, metalness: 0.05 })); top.position.y = 0.01; top.receiveShadow = true;
    const rim = mesh([put(tint(new THREE.TorusGeometry(m.r, 0.07, 6, 56), '#d8a848'), [0, 0, 0], [Math.PI / 2, 0, 0]), pole('#5c3c48', [0, -0.12, 0], m.r, m.r, 0.2, null, 40)], S.paint, false);
    o.add(top, rim); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  },
  // 鐘つきの人形。大きな槌を振り上げて、台ごと玉を打ち上げる
  striker: (m, kit) => {
    const o = new THREE.Group();
    const pad = mesh([pole('#d8a848', [0, 0.02, 0], m.r, m.r, 0.04, null, 36), pole('#1c3c78', [0, 0.035, 0], m.r * 0.78, m.r * 0.78, 0.04, null, 36), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => block('#f8e8b0', [Math.cos(i * TAU / 8) * 0.45, 0.06, Math.sin(i * TAU / 8) * 0.45], [0.34, 0.02, 0.06], [0, -i * TAU / 8, 0])), cone('#f4c440', [0, 0.065, -0.55], 0.2, 0.34, 3, [-Math.PI / 2, 0, 0])], S.paint, false);
    const figure = mesh([cone('#2c5c50', [0, 0.55, 0], 0.5, 1.1, 12), ball('#2c5c50', [0, 1.15, 0], [0.28, 0.34, 0.24]), ball('#3c7c68', [0, 1.6, 0], [0.2, 0.22, 0.2]), pole('#d8a848', [0, 1.82, 0], 0.22, 0.24, 0.07), cone('#d8a848', [0, 1.98, 0], 0.15, 0.28)], vmat({ metalness: 0.5, roughness: 0.35 }));
    figure.position.set(1.35, 0, 0.45); figure.rotation.y = -1.9;
    const arm = new THREE.Group(); arm.add(mesh([bar('#2c5c50', [0, 0, 0], [-0.3, 0.2, 0.55], 0.08), bar('#8c5c38', [-0.3, 0.2, 0.3], [-0.5, 0.2, 1.35], 0.05), pole('#d8a848', [-0.52, 0.2, 1.38], 0.22, 0.22, 0.5, [0, 0, Math.PI / 2], 14)], S.paint));
    arm.position.set(1.2, 1.3, 0.4); arm.rotation.y = 2.0; o.add(pad, figure, arm); o.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 1 ? (a < 0.16 ? -a / 0.16 * 0.9 : Math.min(0.5, -0.9 + (a - 0.16) * 9)) : Math.sin(t * 1.4) * 0.08; arm.rotation.x = k; pad.position.y = w.near === m ? 0.02 + Math.sin(t * 12) * 0.012 : 0; });
    return o;
  },
  slider: (m, kit) => {
    const o = new THREE.Mesh(cat('#e8983c'), S.paint); o.scale.setScalar(1.15); o.castShadow = true;
    kit.anim.push(() => { const vx = m.vx || 0, vz = m.vz || 0; o.position.set(m.px, m.py, m.pz); if (Math.hypot(vx, vz) > 0.1) o.rotation.y = Math.atan2(vx, vz); }); return o;
  },
  bump: (m, kit) => {
    const o = mesh([block('#b86048', [0, 0.3, 0], [0.34, 0.6, 0.34]), pole(STONE, [0, 0.75, 0], 0.36, 0.17, 0.34, null, 10), pole('#3c2c28', [0, 0.94, 0], 0.3, 0.3, 0.04, null, 10)], S.paint);
    o.position.set(m.x, m.y, m.z); kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; o.scale.set(1 + k, 1 - k, 1 + k); }); return o;
  },
};

// 床の下の壁。場所ごとに [絵, 色] を変える
const SIDE = { main: ['quay', '#ffffff'], petal: ['deck', '#ffffff'], table: ['quay', '#fff6f0'], bridge: ['quay', '#f0d8c8'], molten: ['brick', '#ffb890'], vine: ['brick', '#ffffff'], nest: ['brick', '#e8d8c8'], cloud: ['brick', '#f4c8c0'], bed: ['drape', '#ffffff'] };
const maps = {};
const world = {
  ground: -1.3, dust: [0.06, 0.45, '#fff4e0'],
  floor: { main: ['#f0e8dc', '#e4dccc'], petal: ['#f4e8d8', '#e8dcc8'], table: ['#e8ecf0', '#dce4e8'], vine: ['#f8ece4', '#ecdcd4'], nest: ['#e8f0ec', '#dce4e0'], cloud: ['#f4ece0', '#e8e0d4'], bed: ['#f8f0f0', '#ece0e4'], bridge: ['#fff4e8', '#fff4e8'], molten: ['#ffffff', '#ffffff'] },
  rails: (rails, early) => { state(early); return (S.rails = edgeRails(rails)); }, trim: { color: '#f4ecdc', roughness: 0.4 }, skirt: () => 1.9, thick: 0.2,
  mat(k) {
    const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
    if (k === 'molten') { const t = moltenTex(); return std({ map: t, emissive: lin('#ffffff'), emissiveMap: t, emissiveIntensity: 0.75, roughness: 0.12, side: THREE.DoubleSide }); }
    if (k === 'table') return maps.table = std({ map: wetTex(), roughness: 0.3, metalness: 0, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 });
    const map = { petal: () => plankTex('#5c3c28', ['#b08460', '#9c7050', '#bc946c']), vine: tiles, nest: leadTex, cloud: pavers, bed: stageTex, bridge: stepTex }[k] || pavers;
    return std({ map: map(), side: THREE.DoubleSide, roughness: k === 'bed' ? 0.4 : 0.75 });
  },
  side(k, early) { state(early); return sideMat(...(SIDE[k] || SIDE.main), S.U); },
  sky: (g, W, H) => sky(g, W, H, 0),
  mover: (m, kit) => { state(kit); return movers[m.type]?.(m, kit) || null; },
  // 中間点は灯の消えた街灯。通ると灯る
  check(c, i, kit) {
    state(kit);
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#c8c0b0', emissive: lin('#ffb840'), emissiveIntensity: 0 });
    const x = c.x + 0.16, z = c.z + 0.16;
    g.add(mesh([pole('#d8a848', [x, c.h + 0.55, z], 0.03, 0.045, 1.1), cone('#7c2444', [x, c.h + 1.42, z], 0.16, 0.14, 6)], S.paint));
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), m); lamp.position.set(x, c.h + 1.22, z); g.add(lamp);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.color.set(on ? '#fff0c0' : '#b8b0a8'); m.emissiveIntensity = on ? 2 + Math.sin(t * 4) * 0.3 : 0; });
    return g;
  },
  // ゴール: 舞台の中ほどの金の花の輪
  goal(G, kit) {
    state(kit);
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, list = [];
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; list.push(ball(i % 2 ? '#f4c440' : '#f4f0e8', [Math.cos(a) * 1.25, 0.04, Math.sin(a) * 1.25], [0.14, 0.07, 0.14], null, 8, 5)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; list.push(put(tint(new THREE.SphereGeometry(1, 8, 5), '#e8b040'), [Math.cos(a) * 0.55, 0.012, Math.sin(a) * 0.55], [0, -a, 0], [0.5, 0.008, 0.2])); }
    const o = mesh(list, vmat({ emissive: lin('#402800'), roughness: 0.3 }), false); o.position.set(cx, G.h, cz); g.add(o);
    return g;
  },
  build,
  mood(t, w, e) {
    if (!S) return;
    const b = w.ball, dt = e.dt ?? 0.016, k = window.K ? 1 : Math.min(1, dt * 1.8);
    const ci = w.checkIndex;
    let target = ci < 0 ? 0 : ci === 0 ? 0.6 : ci === 1 ? 1 : ci === 2 ? 1 + ease(12.5, 9.5, b.x) * 1.05 : ci === 3 ? 2.15 : ci === 4 ? 2.1 + ease(14, 7, b.z) * 0.3 : ci === 5 ? 2.6 + ease(4, 14, b.z) * 0.5 : 3 + (tray(w, 'angel')?.s ?? 0);
    if (w.done) target = 4;
    if (S.ph === undefined || window.K || Math.abs(target - S.ph) > 1.4) S.ph = target; else S.ph += (target - S.ph) * Math.min(1, dt * 1.5);
    const ph = S.ph;
    mixC(KEY.sun, ph, e.sun.color); e.sun.intensity = mixN(KEY.power, ph);
    e.scene.environmentIntensity = mixN(KEY.env, ph);
    if (e.bloom) e.bloom.strength = mixN(KEY.bloom, ph);
    if (e.haze) { mixC(KEY.haze, ph, e.haze.color); const mist = 1 - ease(0, 1, ph); e.haze.near = 30 - mist * 8; e.haze.far = 82 - mist * 30; }
    mixC(KEY.water, ph, S.U.water.value); mixC(KEY.glow, ph, S.U.glow.value); S.U.time.value = t;
    S.sea.material.color.copy(S.U.water.value); maps.table?.color.copy(S.U.water.value).multiplyScalar(0.86); S.nm.offset.set(t * 0.006, t * 0.011);
    const night = ease(2.0, 3.6, ph);
    const dusk = ease(1.2, 2, ph) * (1 - ease(2.9, 3.5, ph)); S.U.sea.value = 0.62 + 0.24 * dusk; S.U.mirror.value = 0.94 + 0.05 * dusk;
    S.lit.emissiveIntensity = night * 1.7; S.lit.color.set('#4c3c34').lerp(_c.set('#ffd8a0'), night * 0.7);
    const bg = e.scene.background, step = Math.round(ph * 10);
    if (bg?.image?.getContext && bg.userData.step !== step) { bg.userData.step = step; sky(bg.image.getContext('2d'), bg.image.width, bg.image.height, step / 10); bg.needsUpdate = true; }

    // ガラス工房を抜けた玉は、透けるガラス玉になる
    const glass = ci >= 2 || (ci === 1 && b.z > 11 && b.x > 8.5), mt = e.ball.material;
    if (mt.userData.glass !== glass && !mt.isShaderMaterial) {
      mt.userData.glass = glass; mt.transparent = glass; mt.opacity = glass ? 0.68 : 1; mt.depthWrite = !glass; mt.needsUpdate = true;
      if (glass) { mt.userData.keep = [mt.roughness, mt.color.getHex()]; mt.roughness = 0.02; mt.color.set('#d8f4ff'); } else if (mt.userData.keep) { mt.roughness = mt.userData.keep[0]; mt.color.setHex(mt.userData.keep[1]); }
    }
    S.swirl.visible = glass && !b.smashed; S.swirl.position.set(b.x, b.y, b.z); S.swirl.quaternion.copy(e.ball.quaternion);
    const inSq = b.x > SQ.x0 - 2 && b.x < SQ.x1 + 2 && b.z > SQ.z0 - 1 && b.z < SQ.z1 + 3;
    S.orbRef.visible = inSq; S.orb.position.set(b.x, b.y, b.z); S.orbRef.updateMatrix(); S.orb.updateMatrix();

    // 踊り手は輪を保ったまま揺れ、玉が来ると回る
    const P = PLAN().disc, close = ease(6, 2.5, Math.hypot(b.x - P.x, b.z - P.z));
    S.spin = (S.spin || 0) + dt * close * 3;
    const swing = (d, i, near) => { const turn = Math.sin(S.spin * 1.4 + i) * near * 2.6 + Math.sin(t * 1.2 + i) * 0.35; d.skirt.rotation.y = turn * 1.7; const f = 1 + near * 0.12 + Math.abs(Math.cos(t * 1.2 + i)) * 0.06; d.skirt.scale.set(f, 1, f); return turn; };
    S.dancers.forEach((d, i) => { const a = d.a + Math.sin(t * 0.9) * 0.1; d.o.position.set(P.x + Math.cos(a) * d.r, Math.abs(Math.sin(t * 2.4 + i * 1.7)) * 0.12, P.z + Math.sin(a) * d.r); d.o.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)) + swing(d, i, close) * 0.5; });
    // 輪に入ると 1 人が寄ってきて、玉をのぞき込む
    const H = w.done || b.y > 2 || !(ci === 3 || (ci === 2 && b.x < 7)) ? 0 : ease(5.9, 4.9, b.x) * ease(0.5, 1.6, b.x) * ease(3.5, 2, Math.abs(b.z - P.z));
    S.H = (S.H || 0) + (H - (S.H || 0)) * (window.K ? 1 : Math.min(1, dt * 5));
    { const d = S.hero, a = 3.45, near = ease(0, 1, S.H); swing(d, 1, close * (1 - near * 0.7));
      d.o.position.set(mixv(P.x + Math.cos(a) * 3.4, b.x - 0.45, near), 0, mixv(P.z + Math.sin(a) * 3.4, b.z - 1.85, near));
      d.o.rotation.set(0.1 * near, mixv(Math.atan2(-Math.cos(a), -Math.sin(a)), 0.72, near) + Math.sin(t * 1.4) * 0.08, Math.sin(t * 1.9) * 0.07 * near, 'YXZ'); d.o.scale.setScalar(1 + 0.22 * near); }
    S.garland.visible = S.H > 0.05;
    S.players.forEach((o, i) => { o.position.y = w.done ? Math.abs(Math.sin(t * 5 + i * 2)) * 0.3 : 0; o.rotation.z = Math.sin(t * 2.2 + i) * 0.08; });
    S.laundry.forEach((o, i) => { o.rotation.x = Math.sin(t * 1.6 + i * 0.9) * 0.18; });
    S.masks.forEach((o) => { o.rotation.y = clamp((b.x - o.position.x) * 0.3, -0.8, 0.8); });
    S.cats?.forEach((o, i) => { const d = Math.hypot(b.x - o.position.x, b.z - o.position.z), hop = ease(3, 1.6, d); o.position.y = (i ? 0.02 : 0.9) + Math.abs(Math.sin(t * 9)) * hop * 0.18; o.scale.y = 1 + Math.sin(t * 2 + i) * 0.03; });
    const ring = Math.hypot(b.x + 4, b.z - 14) < 1.5 || ci >= 6 || w.done;
    S.bell.rotation.z = Math.sin(t * 5) * (ring ? 0.45 : 0.04);
    S.hands[0].rotation.z = -2.2 - ph * 1.1; S.hands[1].rotation.z = -t * 0.3;
    S.chime.rotation.x = Math.sin(t * 2) * 0.06 + (Math.hypot(b.x - 12.5, b.z - 14.5) < 2 ? Math.sin(t * 11) * 0.3 : 0);
    if (S.man) S.man.rotation.x = Math.sin(t * 1.3) * 0.08;
    // 鳩は玉が近づくと舞い上がる
    for (const p of S.pigeons) {
      const near = Math.hypot(b.x - p.home.x, b.z - p.home.z) < 3.2 && b.y < 2;
      if (near) p.fly = true;
      if (ci < 2 || (ci >= 6 && !w.done)) { p.fly = false; p.up = 0; }
      p.up = p.fly ? Math.min(1, p.up + dt * 0.28) : 0;
      const u = p.up, a = p.a + u * 7, rr = Math.sin(u * Math.PI * 0.9) * 2.6;
      p.o.position.set(p.home.x + Math.cos(a) * rr - u * 3, p.home.y + Math.sin(u * Math.PI / 2) * 5.5 + (u ? Math.sin(t * 6 + p.a) * 0.15 : 0), p.home.z + Math.sin(a) * rr - u * 4);
      p.o.visible = u < 0.98;
      const flap = u > 0 ? Math.sin(t * 22 + p.a * 3) * 0.9 : -1.3; p.l.rotation.z = flap; p.q.rotation.z = flap;
      if (u > 0) p.o.rotation.y = -a;
    }
    S.floats.visible = night > 0.45; S.floats.position.y = Math.sin(t * 1.3) * 0.025;
    const mist = 1 - ease(0.1, 0.9, ph); S.mist.visible = mist > 0.02; S.mist.userData.m.opacity = mist * 0.6; S.mist.position.x = Math.sin(t * 0.15) * 1.2;
    // 花火
    const F = S.fire, on = night > 0.6 && (ci >= 6 || w.done); F.fw.visible = on;
    if (on) {
      const c = new THREE.Color();
      for (let s = 0; s < 7; s++) {
        const u = (t * (w.done ? 0.75 : 0.5) + s * 0.29) % 1, [x, y, z] = F.at[s], rr = 3.8 * (1 - Math.exp(-u * 5)), fade = (1 - u) * (w.done || s < 4 ? 1 : 0); c.set(F.cols[s]).multiplyScalar(fade * 2.4);
        for (let i = 0; i < 90; i++) { const n = (s * 90 + i), d = F.dirs[n]; const k = rr * (i % 3 ? 1 : 0.62); F.pos[n * 3] = x + d[0] * k; F.pos[n * 3 + 1] = y + d[1] * k - u * u * 1.6; F.pos[n * 3 + 2] = z + d[2] * k; c.toArray(F.col, n * 3); }
      }
      F.fw.geometry.attributes.position.needsUpdate = F.fw.geometry.attributes.color.needsUpdate = true;
    }

    // 引き: 潟の出発、鏡の広場（低く）、踊りの輪（真上寄り）、塔の打ち上げ、綱すべり、ゴール
    const cam = e.camera;
    if (!this.set || cam.position.distanceTo(this.set) > 1e-3) this.dist = cam.position.length();
    const inDance = ci >= 2 && ci < 4 ? ease(2.2, 0.9, b.x) * ease(-3.4, -2, b.x) * ease(3, 2, Math.abs(b.z - P.z)) : 0;
    const mirror = ci >= 2 && ci < 4 && b.y < 2 ? ease(10.5, 8, b.x) * ease(-6.5, -4, b.x) * (1 - inDance) : 0;
    const up = ci === 4 && !b.dead ? ease(0.6, 3, b.y) * ease(2, 6, b.z) : 0;
    const angel = tray(w, 'angel'), fly = ci >= 6 && !w.done && angel ? ease(0, 0.25, angel.s) * (1 - ease(0.85, 1, angel.s)) : 0;
    const start = ci < 0 ? ease(22, 29, b.x) : 0, end = w.done ? 1 : 0;
    const q = window.K ? 1 : Math.min(1, dt * 1.6), slow = (key, v) => { this[key] = (this[key] || 0) + (v - (this[key] || 0)) * q; return this[key]; };
    const M = slow('m', mirror), D = slow('d', inDance), U = slow('u', up), Fl = slow('f', fly), St = slow('s', start);
    S.halo.position.set(b.x, b.y - 0.18, b.z); S.halo.material.opacity = M; S.halo.visible = M > 0.05;
    this.g = end ? (window.K ? 1 : Math.min(1, (this.g || 0) + dt / 2.5)) : 0; const E = ease(0, 1, this.g);
    const dir = V3(1, 0.98, 1).lerp(V3(0.75, 0.5, 1.15), St).lerp(V3(0.95, 0.34, 1.0), M).lerp(V3(0.45, 1.6, 0.55), D).lerp(V3(0.8, 0.9, 1.25), U).lerp(V3(1.2, 0.6, 0.7), Fl).lerp(V3(0.55, 0.55, 1.2), E).normalize();
    cam.position.copy(dir.multiplyScalar(this.dist * (1 + 0.25 * St - 0.08 * M - 0.05 * D + 0.4 * U + 0.55 * Fl + 0.5 * E)));
    this.set = (this.set || V3()).copy(cam.position);
    const look = V3(-2 * St, 0.4 * St, -2 * St).add(V3(-1.8 * M, 1.5 * M, -1.7 * M)).add(V3(0, -1.2 * Fl, 0)).add(V3(-1.0 * E, 1.6 * E, -2.6 * E));
    // 見上げ: 仮面を画面の上寄りに大きく、玉は手前の下に置く
    if (S.H > 0.001) {
      const h = ease(0, 1, S.H), face = V3(0, 1.36, 0).multiply(S.hero.o.scale).add(S.hero.o.position).add(V3(0.1, -0.5, 0.1)).applyMatrix4(S.board.matrixWorld);
      const low = V3(0.55, -0.19, 0.83).normalize().multiplyScalar(4.7).add(face);
      cam.position.lerp(low, h); look.lerp(face, h);
    }
    cam.lookAt(look);
    cam.far = cam.position.length() + 160; cam.updateProjectionMatrix();
  },
  react(e, { burst, world: w }) {
    const b = w.ball;
    if (e.type === 'strike') { burst({ x: b.x, y: b.y, z: b.z }, 60, 5, ['#fff0b0', '#ffc040', '#ffffff'], 2); }
    if (e.type === 'ride' && e.skin === 'angel') burst({ x: b.x, y: b.y, z: b.z }, 90, 3.5, ['#ff6c8c', '#ffd050', '#50d8c8', '#ffffff'], 1.2, 1.2, 2.5);
    return false;
  },
};
const tray = (w, skin) => w.movers.find((m) => m.type === 'tray' && m.skin === skin);
export default world;
