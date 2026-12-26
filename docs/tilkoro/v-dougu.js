// なつかしい道具の部屋の見た目。灰色の屋根裏が、道具が起きるたびに色を取り戻し、終いに夕日が差す
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = 3, FACE = Math.PI / 4;
const V3 = (p) => new THREE.Vector3(...p);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };

// ───── 眠りと目覚め。色は起きた所から戻る
const NAMES = ['desk', 'record', 'horn', 'type', 'radio', 'lantern', 'box'];
const PLACES = [[2, -3, 11], [0, -12, 9], [-10, -20, 11], [-20, -30, 10], [-33, -41, 10], [-43, -51, 11], [-52, -57, 12]];
const U = { zone: { value: PLACES.map(([x, z, r]) => new THREE.Vector4(x, z, r, 0)) }, all: { value: 0 }, sun: { value: 0 }, inv: { value: new THREE.Matrix4() } };
const woke = (w, k) => (w.woke?.[k] === undefined ? 0 : ease(0, 1.6, w.t - w.woke[k]));
function sleepy(m) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uZone: U.zone, uAll: U.all, uSun: U.sun, uInv: U.inv });
    sh.vertexShader = 'uniform mat4 uInv;\nvarying vec3 vAt;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 p = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      #endif
      vAt = (uInv * modelMatrix * p).xyz; }`);
    sh.fragmentShader = 'uniform vec4 uZone[7];\nuniform float uAll;\nuniform float uSun;\nvarying vec3 vAt;\nfloat awake;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      awake = max(uAll, 0.14);
      for (int i = 0; i < 7; i++) awake = max(awake, uZone[i].w * (1.0 - smoothstep(uZone[i].z * 0.75, uZone[i].z * 1.15, distance(vAt.xz, uZone[i].xy))));
      float ash = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
      diffuseColor.rgb = mix(vec3(ash * 1.04, ash * 0.95, ash * 0.84) * 0.85 + vec3(0.04, 0.032, 0.024), diffuseColor.rgb, awake);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance *= awake;
      { vec2 q = vAt.xz + vec2(0.18, 0.55) * (vAt.y - 3.0) - vec2(-51.0, -50.5);
        vec2 u = vec2(q.x * 0.82 + q.y * 0.57, q.y * 0.82 - q.x * 0.57);
        float pane = (1.0 - smoothstep(5.6, 6.1, abs(u.x))) * (1.0 - smoothstep(10.4, 11.0, abs(u.y)))
          * smoothstep(0.55, 0.75, abs(u.x)) * smoothstep(0.55, 0.75, abs(mod(u.y + 3.3, 6.6) - 3.3));
        totalEmissiveRadiance += (diffuseColor.rgb * vec3(1.9, 1.15, 0.45) + vec3(0.07, 0.038, 0.008)) * pane * uSun;
        diffuseColor.rgb *= 1.0 - 0.45 * uSun * (1.0 - pane); }`);
  };
  m.customProgramCacheKey = () => 'dougu-sleepy';
  return m;
}

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, N = q.attributes.normal, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i), N.getY(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const box = (w, h, d, c) => tint(new THREE.BoxGeometry(w, h, d), c);
const rod = (r0, r1, h, c, n = 20) => tint(new THREE.CylinderGeometry(r0, r1, h, Math.min(n, r0 < 0.1 ? 6 : r0 < 0.4 ? 12 : 32)), c);
const orb = (r, c, a = 12, b = 8) => tint(new THREE.SphereGeometry(r, a, b), c);
const ringG = (r, t, c, n = 40, arc = TAU) => tint(new THREE.TorusGeometry(r, t, 5, Math.ceil(n * 0.7), arc), c);
const tube = (pts, r, c, seg = 20, k = 7) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k), c);
const lathe = (pts, c, n = 32) => tint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), c);
const soft = (w, h, d, r, c) => { // 角の丸い箱
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, TAU / 4); s.absarc(-x, y, r, TAU / 4, TAU / 2); s.absarc(-x, -y, r, TAU / 2, TAU * 0.75); s.absarc(x, -y, r, TAU * 0.75, TAU);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: r * 0.4, bevelThickness: r / 2, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(d - r) / 2); return tint(g, c);
};
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// ───── 材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const M = {
  matte: () => once('matte', () => sleepy(phys({ vertexColors: true, roughness: 0.82, sheen: 0.3, sheenColor: lin('#b0a890') }))),
  gloss: () => once('gloss', () => sleepy(phys({ vertexColors: true, roughness: 0.3, clearcoat: 0.8 }))),
  metal: () => once('metal', () => sleepy(phys({ vertexColors: true, roughness: 0.24, metalness: 1, side: THREE.DoubleSide, envMap: TEX.env(), envMapIntensity: 1.3 }))),
  wood: () => once('wood', () => { const t = TEX.grain(); return sleepy(phys({ vertexColors: true, map: t, bumpMap: t, bumpScale: 1, roughness: 0.45, clearcoat: 0.5 })); }),
  cloth: () => once('cloth', () => { const t = TEX.weave(); return sleepy(phys({ vertexColors: true, map: t, bumpMap: t, bumpScale: 2, roughness: 0.95, sheen: 0.7, sheenColor: lin('#ffd0c0'), side: THREE.DoubleSide })); }),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2, 2, 2) })),
};
// 材質ごと、区画ごとにまとめて描画回数を抑える
function batch() {
  const bins = {};
  return {
    add(kind, ...gs) {
      for (const g of gs) {
        g.computeBoundingSphere(); const c = g.boundingSphere.center, k = kind + '|' + Math.floor((c.x - c.z) / 26) + ',' + Math.floor((c.x + c.z) / 26);
        (bins[k] ||= []).push(g);
      }
    },
    flush(to) {
      for (const [k, l] of Object.entries(bins)) {
        const kind = k.split('|')[0], o = new THREE.Mesh(mergeGeometries(l), M[kind]());
        o.castShadow = kind !== 'glow'; o.receiveShadow = kind !== 'glow'; to.add(o);
      }
    },
  };
}
const thing = (B, pos, yaw, scale, parts) => { const m = place(pos, [0, yaw, 0], scale).clone(); for (const [kind, ...gs] of parts) B.add(kind, ...gs.map((g) => g.applyMatrix4(m))); };
const lone = (parts) => { const B = batch(), g = new THREE.Group(); for (const [kind, ...gs] of parts) B.add(kind, ...gs); B.flush(g); return g; };

// ───── 光のにじみ
const dot = () => once('dot', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const haloMat = (c, a) => new THREE.MeshBasicMaterial({ map: dot(), color: c, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending });
const halo = (c, a, r, flat = false) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), haloMat(c, a))); if (flat) o.rotation.x = -Math.PI / 2; else o.quaternion.copy(FACING); return o; };

// ───── 絵
const pic = (k, w, draw, h) => once('pic-' + k, () => {
  if (!h) return canvasTex(w, (g, s) => draw(g, s, s, rng(k.length * 977 + w)));
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(k.length * 977 + w));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
});
const speck = (g, s, r, n, a, size = 3) => { for (let k = 0; k < n; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,245,225' : '30,18,10'},${a * r()})`; g.fillRect(r() * s, r() * s, size, size); } };
const planks = (g, s, r, hue, sat, lig, n) => {
  const h = s / n;
  for (let j = 0; j < n; j++) {
    g.fillStyle = `hsl(${hue + r() * 6},${sat}%,${lig + r() * 9}%)`; g.fillRect(0, j * h, s, h);
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,20,10' : '255,225,180'},${0.05 + r() * 0.13})`; g.fillRect(r() * s, j * h + r() * h, 30 + r() * 190, 1 + r() * 2.5); }
    g.fillStyle = 'rgba(30,14,6,.65)'; g.fillRect(0, j * h, s, 3);
    g.fillRect(r() * s, j * h, 3, h);
  }
};
const TEX = {
  // 真鍮の映り込み。梁、壁紙、雨の窓、電灯、板の床
  env: () => once('env', () => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    const q = g.createLinearGradient(0, 0, 0, 512); [[0, '#2a1c14'], [0.3, '#6a5440'], [0.5, '#c8b490'], [0.6, '#7a5030'], [1, '#2c180c']].forEach(([k, col]) => q.addColorStop(k, col)); g.fillStyle = q; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#1c100a'; for (let x = 0; x < 1024; x += 128) g.fillRect(x, 0, 22, 190);
    for (const x of [90, 600]) { g.fillStyle = '#5a3820'; g.fillRect(x - 10, 140, 130, 150); g.fillStyle = '#d8e8ff'; for (const [a, b] of [[0, 0], [58, 0], [0, 68], [58, 68]]) g.fillRect(x + a, 150 + b, 52, 62); }
    for (const x of [360, 850]) { const l = g.createRadialGradient(x, 210, 4, x, 210, 70); l.addColorStop(0, '#fffbe8'); l.addColorStop(0.3, '#ffc060'); l.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = l; g.fillRect(x - 70, 140, 140, 140); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
  }),
  // 色あせた壁紙と腰板
  wall: () => pic('wall', 512, (g, s, _, r) => {
    g.fillStyle = '#9a9a78'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 64) { g.fillStyle = 'rgba(236,226,190,.4)'; g.fillRect(x, 0, 24, s); g.fillStyle = 'rgba(110,80,50,.35)'; g.fillRect(x + 30, 0, 3, s); }
    for (let y = 24; y < s * 0.7; y += 56) for (let x = 12; x < s; x += 64) { const Y = y + (x % 128 > 60 ? 28 : 0); g.fillStyle = '#a85848'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * TAU / 5) * 7, Y + Math.sin(i * TAU / 5) * 7, 5, 0, TAU); g.fill(); } g.fillStyle = '#e8c878'; g.beginPath(); g.arc(x, Y, 4, 0, TAU); g.fill(); }
    for (let n = 0; n < 14; n++) { const x = r() * s, y = r() * s, q = 20 + r() * 60, p = g.createRadialGradient(x, y, 0, x, y, q); p.addColorStop(0, 'rgba(90,60,30,.22)'); p.addColorStop(1, 'rgba(90,60,30,0)'); g.fillStyle = p; g.fillRect(x - q, y - q, q * 2, q * 2); }
    g.fillStyle = '#6a3c22'; g.fillRect(0, s * 0.72, s, s * 0.28); for (let x = 0; x < s; x += 42) { g.fillStyle = 'rgba(20,8,2,.55)'; g.fillRect(x, s * 0.74, 4, s * 0.24); g.fillStyle = 'rgba(255,210,150,.25)'; g.fillRect(x + 5, s * 0.74, 3, s * 0.24); }
    g.fillStyle = '#c89058'; g.fillRect(0, s * 0.71, s, 10); g.fillRect(0, 0, s, 8);
    speck(g, s, r, 5000, 0.22, 2);
  }),
  // ラジオの目。緑の扇が開く
  eye: () => pic('eye', 256, (g, s) => { g.clearRect(0, 0, s, s); const c = s / 2, q = g.createRadialGradient(c, c, 10, c, c, c - 14); q.addColorStop(0, '#eaffd8'); q.addColorStop(0.6, '#5aff6a'); q.addColorStop(1, '#0a8a30'); g.fillStyle = q; g.beginPath(); g.arc(c, c, c - 14, 0, TAU); g.fill(); g.fillStyle = '#04240c'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c - 14, Math.PI * 0.36, Math.PI * 0.64); g.fill(); g.beginPath(); g.arc(c, c, 34, 0, TAU); g.fill(); g.strokeStyle = '#e8c060'; g.lineWidth = 14; g.beginPath(); g.arc(c, c, c - 10, 0, TAU); g.stroke(); }),
  grain: () => pic('grain', 512, (g, s, _, r) => { g.fillStyle = '#d8cfc4'; g.fillRect(0, 0, s, s); for (let k = 0; k < 700; k++) { g.fillStyle = `rgba(${r() < 0.6 ? '70,40,20' : '255,250,235'},${0.06 + r() * 0.2})`; g.fillRect(r() * s, r() * s, 40 + r() * 220, 1 + r() * 3); } }),
  weave: () => pic('weave', 256, (g, s, _, r) => { g.fillStyle = '#c8c4c0'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 4) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, 0, 2, s); g.fillStyle = 'rgba(60,50,45,.18)'; g.fillRect(0, x, s, 2); } speck(g, s, r, 1800, 0.35, 2); }),
  // 1 机の天板。ほこりと輪じみ、インクの跡
  table: () => pic('table', 1024, (g, s, _, r) => {
    planks(g, s, r, 24, 42, 36, 5);
    for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(40,20,10,.3)'; g.lineWidth = 6; g.beginPath(); g.arc(r() * s, r() * s, 30 + r() * 40, r() * 6, r() * 6 + 4.5); g.stroke(); }
    for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(30,44,90,${0.2 + r() * 0.4})`; g.beginPath(); g.arc(r() * s, r() * s, 2 + r() * 9, 0, TAU); g.fill(); }
    speck(g, s, r, 7000, 0.5);
  }),
  // 定規の坂。黄楊の地に目盛り
  slide: () => pic('slide', 512, (g, s, _, r) => {
    g.fillStyle = '#e2b860'; g.fillRect(0, 0, s, s); for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(150,90,30,${r() * 0.22})`; g.fillRect(r() * s, r() * s, 2 + r() * 3, 40 + r() * 160); }
    g.fillStyle = '#3a2410'; g.font = 'bold 44px serif';
    for (let i = 0; i < 32; i++) { const y = i * s / 32; g.fillRect(0, y, i % 4 ? 26 : 54, 3); g.fillRect(s - (i % 4 ? 26 : 54), y, 54, 3); if (i % 4 === 0) g.fillText(String(i / 4 + 1), 70, y + 16); }
    g.fillStyle = '#b08030'; g.fillRect(s / 2 - 5, 0, 10, s);
  }),
  // 3 吹き上げの先のフェルト。深い紫に刺繍の縁
  cloth: () => pic('cloth', 512, (g, s, _, r) => {
    g.fillStyle = '#7a2f62'; g.fillRect(0, 0, s, s); speck(g, s, r, 16000, 0.3, 2);
    g.strokeStyle = 'rgba(245,200,110,.8)'; g.lineWidth = 6; g.setLineDash([16, 12]); g.strokeRect(22, 22, s - 44, s - 44); g.setLineDash([]);
    g.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(s / 2 + Math.cos(a) * 60, s / 2 + Math.sin(a) * 60, 52, 18, a, 0, TAU); g.stroke(); }
    g.fillStyle = '#f0c060'; g.beginPath(); g.arc(s / 2, s / 2, 20, 0, TAU); g.fill();
  }),
  // 4 タイプライターの天板。若草色の琺瑯
  parlor: () => pic('parlor', 512, (g, s, _, r) => {
    g.fillStyle = '#4f9a84'; g.fillRect(0, 0, s, s); speck(g, s, r, 2500, 0.2);
    g.fillStyle = 'rgba(10,40,34,.55)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(64 + i * 128, 64 + j * 128, 52, 0, TAU); g.fill(); }
  }),
  // 6 ラジオの上蓋。胡桃の杢と真鍮の象嵌
  station: () => pic('station', 1024, (g, s, _, r) => {
    g.fillStyle = '#07160e'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(90,255,130,.16)'; g.lineWidth = 3; for (let k = 40; k < s; k += 74) { g.beginPath(); g.arc(s / 2, s * 1.1, k * 1.2, Math.PI, TAU); g.stroke(); }
    g.font = 'bold 44px serif'; g.textAlign = 'center';
    for (const y of [s * 0.22, s * 0.72]) { g.fillStyle = '#6aff8a'; g.fillRect(40, y, s - 80, 5); for (let i = 0; i <= 40; i++) g.fillRect(50 + i * 23, y, 4, i % 5 ? 20 : 40); g.fillStyle = '#e8ffc0'; ['530', '700', '900', '1200', '1600'].forEach((t, i) => g.fillText(t, 110 + i * 200, y + 90)); }
    g.strokeStyle = '#e8c060'; g.lineWidth = 9; g.strokeRect(20, 20, s - 40, s - 40);
  }),
  tower: () => pic('tower', 512, (g, s, _, r) => {
    g.fillStyle = '#272a68'; g.fillRect(0, 0, s, s); speck(g, s, r, 9000, 0.28, 2);
    g.fillStyle = '#e8d890'; for (let k = 0; k < 26; k++) { const x = r() * s, y = r() * s, q = 3 + r() * 8; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = i & 1 ? q * 0.3 : q; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); }
  }),
  // 7 の橋はフィルム。穴の列とセピアのコマ
  film: () => pic('film', 512, (g, s, _, r) => {
    g.fillStyle = '#1c130c'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 2; k++) {
      const x = k * s / 2 + 12, w = s / 2 - 24, y = 78, h = s - 156, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#f6dca0'); q.addColorStop(1, '#b97a3c'); g.fillStyle = q; g.fillRect(x, y, w, h);
      g.fillStyle = '#6a3c1c'; g.beginPath(); g.moveTo(x, y + h); for (let i = 0; i <= 8; i++) g.lineTo(x + i * w / 8, y + h * (0.55 + 0.2 * Math.sin(i * 1.7 + k * 3))); g.lineTo(x + w, y + h); g.fill();
      g.beginPath(); g.arc(x + w * 0.7, y + h * 0.25, 30, 0, TAU); g.fill();
    }
    g.fillStyle = '#f4e8d0'; for (let x = 8; x < s; x += 42) for (const y of [20, s - 52]) g.fillRect(x, y, 22, 32);
  }),
  // 8 オルゴールの櫛歯
  court: () => pic('court', 512, (g, s) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#b07a42' : '#96602e'; g.fillRect(0, i * s / 8, s, s / 8); g.fillStyle = 'rgba(40,18,4,.55)'; g.fillRect(0, i * s / 8, s, 4); g.fillRect((i * 197) % s, i * s / 8, 5, s / 8); }
    for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(255,226,170,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, i * 43 + 17); g.bezierCurveTo(s * 0.3, i * 43 + 5, s * 0.7, i * 43 + 31, s, i * 43 + 17); g.stroke(); }
  }),
  // 8 紫檀の天板に金の唐草
  sweets: () => pic('sweets', 1024, (g, s, _, r) => {
    planks(g, s, r, 30, 48, 38, 6); g.strokeStyle = '#e8bc58'; g.lineCap = 'round';
    for (const [cx, cy] of [[s / 4, s / 4], [s * 0.75, s / 4], [s / 4, s * 0.75], [s * 0.75, s * 0.75]]) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g.lineWidth = 7; g.beginPath(); for (let t = 0; t < 5.4; t += 0.2) { const d = 120 - t * 19; g.lineTo(cx + Math.cos(a + t) * d, cy + Math.sin(a + t) * d); } g.stroke(); }
    g.lineWidth = 10; g.strokeRect(14, 14, s - 28, s - 28);
  }),
  // らっぱの内側の金。筋と、使い込んだ曇り
  horn: () => pic('horn', 512, (g, s, _, r) => {
    g.fillStyle = '#e4b04a'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += s / 8) { const q = g.createLinearGradient(0, y, 0, y + s / 8); q.addColorStop(0, 'rgba(90,50,10,.55)'); q.addColorStop(0.45, 'rgba(255,245,200,.55)'); q.addColorStop(1, 'rgba(90,50,10,.25)'); g.fillStyle = q; g.fillRect(0, y, s, s / 8); }
    speck(g, s, r, 3000, 0.3);
  }),
  // 側面。箱物は鏡板、ラジオは布張りの音の口
  side: () => pic('side', 512, (g, s, _, r) => {
    planks(g, s, r, 20, 48, 27, 4);
    for (let x = 0; x < s; x += s / 2) for (const y of [0, s / 2]) { g.strokeStyle = 'rgba(16,6,2,.75)'; g.lineWidth = 8; g.strokeRect(x + 30, y + 30, s / 2 - 60, s / 2 - 60); g.strokeStyle = 'rgba(255,214,150,.45)'; g.lineWidth = 3; g.strokeRect(x + 38, y + 38, s / 2 - 76, s / 2 - 76); g.fillStyle = '#d9a84e'; g.beginPath(); g.arc(x + s / 4, y + s / 4, 14, 0, TAU); g.fill(); }
  }),
  grille: () => pic('grille', 512, (g, s) => {
    g.fillStyle = '#d8c690'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) for (let x = 0; x < s; x += 16) { const odd = (x + y) / 16 % 2; g.fillStyle = odd ? '#f4e8c0' : '#a88c50'; g.fillRect(x + 1, y + 1, odd ? 14 : 6, odd ? 6 : 14); g.fillStyle = 'rgba(60,44,20,.5)'; g.fillRect(x + (odd ? 1 : 9), y + (odd ? 9 : 1), odd ? 14 : 6, odd ? 6 : 14); }
    g.strokeStyle = '#7a3a18'; g.lineWidth = 26; for (let x = 0; x <= s; x += s / 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); } g.lineWidth = 36; g.strokeRect(0, 0, s, s);
    g.strokeStyle = '#e8c060'; g.lineWidth = 5; for (let x = 0; x < s; x += s / 2) g.strokeRect(x + 26, 28, s / 2 - 52, s - 56);
  }),
  // 屋根裏の床。場所ごとに敷物の色を替え、ほこりと足あとを置く
  attic: () => pic('attic', 2048, (g, s, _, r) => {
    planks(g, s, r, 26, 30, 25, 40);
    const at = (x, z) => [(x - FLOOR.x) / FLOOR.w * s, (z - FLOOR.z) / FLOOR.w * s], k = s / FLOOR.w;
    const rug = (x, z, w, d, turn, base, line, motif) => {
      g.save(); g.translate(...at(x, z)); g.rotate(turn); const W = w * k, D = d * k;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-W / 2 + 10, -D / 2 + 12, W, D);
      g.fillStyle = base; g.fillRect(-W / 2, -D / 2, W, D); g.strokeStyle = line;
      for (const [m, lw] of [[6, 7], [20, 3], [34, 10]]) { g.lineWidth = lw; g.strokeRect(-W / 2 + m, -D / 2 + m, W - m * 2, D - m * 2); }
      g.lineWidth = 4; for (let i = -W / 2 + 70; i < W / 2 - 60; i += 46) for (let j = -D / 2 + 70; j < D / 2 - 60; j += 46) { g.beginPath(); motif === 0 ? g.arc(i, j, 12, 0, TAU) : motif === 1 ? (g.moveTo(i - 14, j), g.lineTo(i, j - 14), g.lineTo(i + 14, j), g.lineTo(i, j + 14), g.closePath()) : (g.moveTo(i - 12, j - 12), g.lineTo(i + 12, j + 12), g.moveTo(i + 12, j - 12), g.lineTo(i - 12, j + 12)); g.stroke(); }
      for (let i = -W / 2; i < W / 2; i += 9) { g.fillStyle = line; g.fillRect(i, -D / 2 - 14, 3, 14); g.fillRect(i, D / 2, 3, 14); }
      g.restore();
    };
    rug(-3, -7, 13, 11, 0.12, '#2f5a78', '#c8d8d0', 2);
    rug(-4, -17, 15, 13, -0.18, '#7c1d22', '#e8d8b0', 0);
    rug(-19, -25, 15, 14, 0.1, '#8a6418', '#f4dc90', 1);
    rug(-26, -37, 15, 12, -0.08, '#1f6a54', '#d8ecc0', 2);
    rug(-39, -49, 16, 13, 0.14, '#b85a1c', '#ffe0a8', 1);
    rug(-50, -57, 15, 14, -0.12, '#20245c', '#b8c0f0', 0);
    rug(-59, -65, 19, 17, 0.08, '#1c6a72', '#ffe6b0', 1);
    speck(g, s, r, 26000, 0.3, 3);
    for (let n = 0; n < 130; n++) { const x = r() * s, y = r() * s, q = 20 + r() * 90, p = g.createRadialGradient(x, y, 0, x, y, q); p.addColorStop(0, 'rgba(190,186,180,.16)'); p.addColorStop(1, 'rgba(190,186,180,0)'); g.fillStyle = p; g.fillRect(x - q, y - q, q * 2, q * 2); }
    for (let n = 0; n < 34; n++) { const [x, y] = at(8 - n * 1.6 + (n % 2), 6 - n * 1.75); g.fillStyle = 'rgba(230,224,210,.22)'; g.beginPath(); g.ellipse(x, y, 5, 8, -0.75, 0, TAU); g.fill(); } // 鼠の足あと
  }, 2048),
};
const FLOOR = { x: -100, z: -105, w: 150 };

// ───── 屋根裏の置き物。どれも形だけで名の分かる古道具
const BOOK = ['#8a2f2a', '#2f5a7a', '#3f6a3a', '#a8782a', '#5a3a6a', '#2a3a4a'];
const items = {
  books(r, n = 5) { const out = []; let y = 0; for (let i = 0; i < n; i++) { const h = 0.34 + r() * 0.3, w = 1.7 + r() * 0.7, d = 1.2 + r() * 0.5, a = (r() - 0.5) * 0.6, c = BOOK[Math.floor(r() * BOOK.length)]; out.push(['gloss', put(box(w, h * 0.18, d, c), [0, y + h * 0.09, 0], [0, a, 0]), put(box(w, h * 0.18, d, c), [0, y + h * 0.91, 0], [0, a, 0]), put(box(0.12, h, d, c), [-w / 2 + 0.06, y + h / 2, 0], [0, a, 0])], ['matte', put(box(w - 0.2, h * 0.64, d - 0.12, '#efe4c4'), [0.04, y + h / 2, 0], [0, a, 0])], ['metal', put(box(0.02, h * 0.7, 0.14, '#d9a84e'), [-w / 2 - 0.005, y + h / 2, 0], [0, a, 0])]); y += h; } return out; },
  trunk(c) { return [['wood', put(soft(3, 1.7, 1.9, 0.2, c), [0, 0.85, 0])], ['metal', put(box(3.06, 0.12, 1.96, '#c99a45'), [0, 1.3, 0]), ...[-1.0, 1.0].map((x) => put(box(0.22, 1.76, 1.96, '#8a6a30'), [x, 0.87, 0])), put(box(0.4, 0.34, 0.1, '#e8c060'), [0, 1.25, 0.97])]]; },
  globe() { return [['wood', put(rod(0.6, 0.75, 0.22, '#7a4a28'), [0, 0.11, 0])], ['metal', put(rod(0.07, 0.07, 0.8, '#c99a45'), [0, 0.6, 0]), put(ringG(1.08, 0.05, '#d9a84e', 40, Math.PI * 1.15), [0, 2, 0], [0, 0, -Math.PI * 0.6])], ['gloss', paintBy(put(new THREE.SphereGeometry(1, 28, 20), [0, 2, 0]), (x, y, z) => (Math.sin(x * 3.1 + y * 1.3) + Math.sin(z * 2.7 - y * 3.3) + Math.sin((x + z) * 5) * 0.4 > 0.5 ? '#c9b070' : '#3a7a98'))]]; },
  lampOil(c) { return [['metal', put(lathe([[0, 0], [0.7, 0], [0.75, 0.18], [0.35, 0.34], [0.2, 0.55]], '#c99a45'), [0, 0, 0]), put(rod(0.26, 0.3, 0.16, '#d9a84e'), [0, 1.22, 0])], ['gloss', put(lathe([[0.2, 0], [0.55, 0.15], [0.6, 0.4], [0.24, 0.62]], c), [0, 0.55, 0])], ['matte', put(lathe([[0.26, 0], [0.42, 0.3], [0.34, 0.6], [0.2, 1.0]], '#a8b8c0'), [0, 1.3, 0])]]; },
  spool(c) { return [['wood', put(rod(0.55, 0.55, 0.16, '#c89058'), [0, 0.08, 0]), put(rod(0.55, 0.55, 0.16, '#c89058'), [0, 1.12, 0])], ['cloth', put(rod(0.4, 0.4, 0.9, c), [0, 0.6, 0])], ['matte', ...[0.3, 0.5, 0.7, 0.9].map((y) => put(ringG(0.4, 0.025, c, 24), [0, y, 0], [Math.PI / 2, 0, 0]))]]; },
  clock() { return [['wood', put(soft(1.8, 2.1, 0.8, 0.5, '#7a3a22'), [0, 1.2, 0]), put(box(0.3, 0.3, 0.5, '#5a2a18'), [-0.6, 0.12, 0]), put(box(0.3, 0.3, 0.5, '#5a2a18'), [0.6, 0.12, 0])], ['matte', put(rod(0.66, 0.66, 0.06, '#f6ecd0'), [0, 1.35, 0.43], [Math.PI / 2, 0, 0])], ['metal', put(ringG(0.68, 0.07, '#d9a84e'), [0, 1.35, 0.46]), put(box(0.07, 0.46, 0.04, '#20140c'), [0, 1.55, 0.49]), put(box(0.34, 0.07, 0.04, '#20140c'), [0.15, 1.35, 0.49]), put(orb(0.2, '#d9a84e'), [0, 2.45, 0])]]; },
  frame(c) { return [['metal', put(box(2.6, 0.2, 0.22, '#c99a45'), [0, 0.1, 0]), put(box(2.6, 0.2, 0.22, '#c99a45'), [0, 2.1, 0]), put(box(0.2, 2, 0.22, '#c99a45'), [-1.2, 1.1, 0]), put(box(0.2, 2, 0.22, '#c99a45'), [1.2, 1.1, 0])], ['matte', put(box(2.3, 1.9, 0.08, c), [0, 1.1, -0.05]), put(tint(new THREE.CircleGeometry(0.34, 20), '#f4d890'), [0.5, 1.45, 0.0]), put(tint(new THREE.ConeGeometry(0.9, 0.9, 3), '#3a6a5a'), [-0.3, 0.75, -0.02], null, [1, 1, 0.1])]]; },
  top(c) { return [['gloss', paintBy(put(new THREE.LatheGeometry([[0.02, 0], [0.3, 0.25], [0.8, 0.6], [0.7, 0.85], [0.15, 1], [0.1, 1.4]].map(([a, b]) => new THREE.Vector2(a, b)), 28), [0, 0, 0]), (x, y) => (y > 0.55 && y < 0.72 ? '#f4e4b0' : y > 0.95 ? '#8a5a32' : c))]]; },
  hatbox(c) { return [['cloth', put(rod(1.1, 1.1, 1.1, c), [0, 0.55, 0]), put(rod(1.17, 1.17, 0.26, '#efe2c4'), [0, 1.2, 0])], ['gloss', put(box(0.24, 0.02, 2.36, '#3a5a8a'), [0, 1.35, 0]), put(box(2.36, 0.02, 0.24, '#3a5a8a'), [0, 1.35, 0])]]; },
  ink() { return [['gloss', put(lathe([[0, 0], [0.62, 0], [0.68, 0.55], [0.28, 0.8], [0.26, 1.05], [0.34, 1.1]], '#22386a'), [0, 0, 0])], ['metal', put(ringG(0.3, 0.06, '#d9a84e', 20), [0, 1.08, 0], [Math.PI / 2, 0, 0])], ['matte', tube([[0, 0.6, 0], [0.4, 1.6, -0.2], [0.9, 2.5, -0.5], [1.5, 3.0, -1]], 0.05, '#f4efe0'), put(orb(0.5, '#e8e4f0'), [1.1, 2.7, -0.65], [0.3, 0.6, -0.9], [0.35, 1.7, 0.08])]]; },
  marbles(r) { const out = []; for (let i = 0; i < 9; i++) out.push(['gloss', put(orb(0.24, ['#2f7ad0', '#d84a3a', '#38a868', '#e8b030', '#8a5ac8'][i % 5]), [r() * 2.4 - 1.2, 0.24, r() * 2.4 - 1.2])]); return out; },
  cube(c) { return [['wood', put(soft(1.1, 1.1, 1.1, 0.14, c), [0, 0.55, 0])], ['matte', put(ringG(0.3, 0.08, '#f6ecd0', 24), [0, 0.55, 0.6]), put(box(0.5, 0.02, 0.5, '#f6ecd0'), [0, 1.14, 0])]]; },
};

// ───── 動く物
const mover = {
  // レコード盤。溝と赤い札が回る
  record(m, kit) {
    const tex = pic('disc', 1024, (g, s, _, r) => {
      g.fillStyle = '#17141a'; g.fillRect(0, 0, s, s); const c = s / 2;
      for (let q = 170; q < 500; q += 5) { g.strokeStyle = `rgba(${r() < 0.5 ? '120,120,140' : '0,0,0'},${0.3 + r() * 0.4})`; g.lineWidth = 2; g.beginPath(); g.arc(c, c, q, 0, TAU); g.stroke(); }
      for (const q of [260, 345, 430]) { g.strokeStyle = 'rgba(190,190,210,.45)'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, q, 0, TAU); g.stroke(); }
      for (const a of [0.4, 0.4 + Math.PI]) { g.fillStyle = 'rgba(200,200,230,.13)'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, 500, a, a + 0.5); g.fill(); }
      g.fillStyle = '#b8342a'; g.beginPath(); g.arc(c, c, 165, 0, TAU); g.fill(); g.strokeStyle = '#f0cc78'; g.lineWidth = 7; for (const q of [150, 60]) { g.beginPath(); g.arc(c, c, q, 0, TAU); g.stroke(); }
      g.fillStyle = '#f6e2b0'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.fillText('雨の午後', c, c - 84); g.font = '30px serif'; g.fillText('〜 33 〜', c, c + 108);
      g.beginPath(); g.arc(c + 100, c, 18, 0, TAU); g.fill();
    });
    const o = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CircleGeometry(m.r, 64).rotateX(-Math.PI / 2), sleepy(phys({ map: tex, roughness: 0.28, clearcoat: 0.9 }))); face.position.y = 0.004; face.receiveShadow = true;
    o.add(face, lone([['gloss', put(tint(new THREE.CylinderGeometry(m.r, m.r, 0.14, 64, 1, true), '#17141a'), [0, -0.07, 0])], ['metal', put(rod(0.09, 0.13, 0.12, '#e8ecf0'), [0, 0.04, 0])]]));
    o.position.set(m.x, m.y, m.z);
    kit.anim.push(() => { o.rotation.y = m.yaw; });
    return o;
  },
  // 真空管。硝子の中の線が、ラジオが起きると橙に灯る
  tube(m, kit) {
    const g = new THREE.Group(), R = m.r, H = m.tall;
    g.add(lone([['gloss', put(rod(R * 1.05, R * 1.12, 0.3, '#2a2224'), [0, 0.15, 0])], ['metal', put(ringG(R * 1.05, 0.05, '#d9a84e', 28), [0, 0.3, 0], [Math.PI / 2, 0, 0]), put(box(0.07, H * 0.55, 0.3, '#8a909a'), [-0.16, H * 0.55, 0]), put(box(0.07, H * 0.55, 0.3, '#8a909a'), [0.16, H * 0.55, 0]), put(orb(0.09, '#cfd6dc'), [0, H + 0.02, 0])]]));
    const wire = new THREE.MeshBasicMaterial({ color: '#301808' }), coil = new THREE.Mesh(mergeGeometries([0, 1, 2, 3, 4].map((i) => new THREE.TorusGeometry(0.1, 0.028, 5, 14).rotateX(Math.PI / 2).translate(0, H * 0.34 + i * H * 0.1, 0))), wire); g.add(coil);
    const glass = fx(new THREE.Mesh(new THREE.LatheGeometry([[R * 0.95, 0.3], [R, H * 0.7], [R * 0.8, H * 0.92], [R * 0.25, H], [0, H]].map(([a, b]) => new THREE.Vector2(a, b)), 28), phys({ color: '#b0ffc8', transparent: true, opacity: 0.22, roughness: 0.04, clearcoat: 1, depthWrite: false }))); g.add(glass);
    const glow = halo('#40ff70', 0, 1.3); glow.position.y = H * 0.55; g.add(glow);
    const eye = fx(new THREE.Mesh(new THREE.CircleGeometry(R * 0.66, 28), new THREE.MeshBasicMaterial({ map: TEX.eye(), transparent: true, depthWrite: false }))); eye.quaternion.copy(FACING); eye.position.y = H + 0.34; g.add(eye);
    kit.anim.push((t, w) => { const k = woke(w, 'radio'); eye.material.color.setScalar(0.2 + k * 1.5); eye.scale.setScalar(1 + 0.05 * k * Math.sin(t * 6 + m.px)); });
    kit.anim.push((t, w) => { const k = woke(w, 'radio'), a = w.t - m.hit, hit = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; wire.color.setRGB(0.04 + k * 0.6, 0.06 + k * 3.6, 0.03 + k * 1.1); glow.material.opacity = k * (0.34 + 0.05 * Math.sin(t * 9 + m.px)) + Math.abs(hit); g.position.set(m.px, m.py, m.pz); g.scale.set(1 + hit, 1 - hit, 1 + hit); });
    return g;
  },
  // 選局の赤い針
  needle(m, kit) {
    const g = lone([['gloss', put(soft(0.3, m.tall, m.r * 1.9, 0.08, '#d8382c'), [0, m.tall / 2, 0])], ['metal', put(rod(0.1, 0.14, 0.2, '#e8c060'), [0, m.tall + 0.1, 0])], ['glow', put(orb(0.09, '#ffb060'), [0, m.tall + 0.26, 0])]]);
    const out = new THREE.Group(); out.add(g);
    out.add(lone([['metal', put(box(0.14, 0.03, Math.abs(m.b[2] - m.a[2]) + 0.7, '#e8c060'), [m.a[0], m.a[1] + 0.012, (m.a[2] + m.b[2]) / 2])]]));
    kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    return out;
  },
  // 紙送りの台。若草色の台に銀の手すりと、着くと鳴る鈴
  carriage(m, kit) {
    const o = new THREE.Group(), W = m.hw * 2;
    o.add(lone([['gloss', put(box(W, m.th * 2, W, '#3f8a76'), [0, -m.th, 0]), put(box(W + 0.24, 0.16, W + 0.24, '#d8ecdc'), [0, -m.th * 2 - 0.06, 0])], ['cloth', put(box(W - 0.3, 0.012, W - 0.3, '#2c6a5a'), [0, 0.003, 0])],
      ['metal', ...[-1, 1].flatMap((s) => [put(rod(0.06, 0.06, W, '#e8eef2'), [0, m.wall, s * (m.hd - 0.06)], [0, 0, Math.PI / 2]), ...[-1, 1].map((q) => put(rod(0.05, 0.05, m.wall, '#cfd6dc'), [q * (m.hw - 0.06), m.wall / 2, s * (m.hd - 0.06)]))]), put(lathe([[0, 0.34], [0.2, 0.3], [0.34, 0.08], [0.4, 0]], '#e8c060', 24), [-m.hw - 0.4, 0.1, 0])]]));
    const gates = {}; for (const [k, sx] of [['e', 1], ['w', -1]]) { gates[k] = lone([['metal', put(rod(0.055, 0.055, W, '#e8c060'), [0, m.wall, 0], [Math.PI / 2, 0, 0])]]); gates[k].position.x = sx * (m.hw - 0.06); o.add(gates[k]); }
    const rails = lone([['metal', ...[-0.7, 0.7].map((x) => put(rod(0.11, 0.11, Math.abs(m.b[2] - m.a[2]) + 3, '#c8d0d8'), [m.a[0] + x, m.a[1] - 0.62, (m.a[2] + m.b[2]) / 2], [Math.PI / 2, 0, 0]))]]);
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const k of ['e', 'w']) gates[k].visible = !(m.open || '').includes(k); });
    const out = new THREE.Group(); out.add(o, rails); return out;
  },
  // 昇る台は、赤い天鵞絨を張った小箱
  lid(m, kit) {
    const o = new THREE.Group(), W = m.hw * 2;
    o.add(lone([['wood', put(box(W, 0.5, W, '#8a2a34'), [0, -0.26, 0])], ['cloth', put(box(W - 0.3, 0.012, W - 0.3, '#c02a48'), [0, 0.003, 0])],
      ['metal', ...[-1, 1].flatMap((s) => [put(box(W, 0.08, 0.08, '#e8bc58'), [0, 0, s * m.hd]), put(box(W, 0.07, 0.07, '#e8bc58'), [0, m.wall, s * (m.hd - 0.05)]), ...[-1, 0, 1].map((q) => put(rod(0.045, 0.045, m.wall, '#e8bc58'), [q * (m.hw - 0.06), m.wall / 2, s * (m.hd - 0.05)]))])]]));
    const gates = {}; for (const [k, sx] of [['e', 1], ['w', -1]]) { gates[k] = lone([['metal', put(rod(0.055, 0.055, W, '#e8bc58'), [0, m.wall, 0], [Math.PI / 2, 0, 0])]]); gates[k].position.x = sx * (m.hw - 0.06); o.add(gates[k]); }
    const screw = lone([['metal', put(rod(0.2, 0.2, 9, '#c99a45'), [0, -4.8, 0]), ...Array.from({ length: 22 }, (_, i) => put(ringG(0.26, 0.05, '#e8c060', 16), [0, -0.7 - i * 0.38, 0], [Math.PI / 2 + 0.16, 0, 0]))]]); o.add(screw);
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); screw.rotation.y = m.py * 2.4; for (const k of ['e', 'w']) gates[k].visible = !(m.open || '').includes(k); });
    return o;
  },
};

// ───── 窓。雨の灰色から、終いは夕焼けに
function casement(kit, x, y, z, w, h, opens) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = FACE;
  const sky = (k, stops, extra) => pic('win-' + k, 512, (c, s, _, r) => { const q = c.createLinearGradient(0, 0, 0, s); stops.forEach(([a, col]) => q.addColorStop(a, col)); c.fillStyle = q; c.fillRect(0, 0, s, s); extra(c, s, r); });
  const roofs = (c, s, r, col) => { c.fillStyle = col; for (let i = 0; i < 9; i++) { const X = i * 62 - 20, Y = s * (0.72 + r() * 0.14); c.beginPath(); c.moveTo(X, s); c.lineTo(X, Y); c.lineTo(X + 36, Y - 34); c.lineTo(X + 72, Y); c.lineTo(X + 72, s); c.fill(); } };
  const rain = sky('rain', [[0, '#465470'], [1, '#8a98a8']], (c, s, r) => { for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(60,70,90,${r() * 0.3})`; c.beginPath(); c.ellipse(r() * s, r() * s * 0.5, 40 + r() * 80, 16 + r() * 26, 0, 0, TAU); c.fill(); } roofs(c, s, r, '#323c50'); });
  const dusk = sky('dusk', [[0, '#5a5aa0'], [0.42, '#e8788a'], [0.68, '#ffa050'], [1, '#ffd888']], (c, s, r) => { c.fillStyle = '#fff4c8'; c.beginPath(); c.arc(s * 0.62, s * 0.64, 54, 0, TAU); c.fill(); for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(255,${190 + r() * 60},170,.45)`; c.beginPath(); c.ellipse(r() * s, s * (0.1 + r() * 0.45), 50 + r() * 90, 8 + r() * 12, 0, 0, TAU); c.fill(); }
    // 雨上がりの虹
    ['#ff6a6a', '#ffb050', '#ffe870', '#80d890', '#70b8f0', '#a088e0'].forEach((col, i) => { c.strokeStyle = col; c.globalAlpha = 0.75; c.lineWidth = 11; c.beginPath(); c.arc(s * 0.36, s * 0.86, s * 0.62 - i * 11, Math.PI, TAU); c.stroke(); }); c.globalAlpha = 1; roofs(c, s, r, '#6a3048'); });
  const A = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: rain })); const B = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: dusk, transparent: true, opacity: 0, color: new THREE.Color(1.35, 1.25, 1.15) })); B.position.z = 0.02; g.add(A, B);
  const drops = pic('drops', 256, (c, s, _, r) => { c.clearRect(0, 0, s, s); c.strokeStyle = 'rgba(215,228,255,.85)'; c.lineWidth = 2; for (let i = 0; i < 90; i++) { const X = r() * s, Y = r() * s; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 3, Y + 14 + r() * 18); c.stroke(); } }).clone(); drops.needsUpdate = true; drops.repeat.set(w / 4, h / 4);
  const D = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: drops, transparent: true, depthWrite: false }))); D.position.z = 0.05; g.add(D);
  const parts = [['wood', ...[-1, 1].flatMap((s) => [put(box(0.45, h + 0.9, 0.5, '#8a6248'), [s * (w / 2 + 0.2), 0, 0.1]), put(box(w + 0.9, 0.45, 0.5, '#8a6248'), [0, s * (h / 2 + 0.2), 0.1])]), ...(opens ? [] : [put(box(0.18, h, 0.2, '#8a6248'), [0, 0, 0.14]), put(box(w, 0.18, 0.2, '#8a6248'), [0, h * 0.12, 0.14])]), put(box(w + 1.6, 0.3, 1.1, '#a87850'), [0, -h / 2 - 0.55, 0.4])]];
  // 垂れた布と、窓を支える二本の柱
  for (const q of [-1, 1]) parts.push(['wood', put(rod(0.2, 0.3, y - h / 2 - GROUND, '#8a6248'), [q * w / 2, -h / 2 - (y - h / 2 - GROUND) / 2, 0])], ['metal', put(orb(0.3, '#e8c060'), [q * (w / 2 + 0.6), h / 2 + 0.5, 0.5])]);
  parts.push(['metal', put(rod(0.08, 0.08, w + 1.4, '#e8c060'), [0, h / 2 + 0.5, 0.55], [0, 0, Math.PI / 2])]);
  const curtain = new THREE.PlaneGeometry(w * 0.3, h + 0.6, 18, 8), P = curtain.attributes.position;
  for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 7) * 0.2); curtain.computeVertexNormals();
  parts.push(['cloth', put(tint(curtain.clone(), '#a8524a'), [-w / 2 + w * 0.1, 0, 0.55]), put(tint(curtain, '#a8524a'), [w / 2 - w * 0.1, 0, 0.55])]);
  g.add(lone(parts));
  if (opens) {
    // 玉が着くと窓が開く
    const sashes = [-1, 1].map((q) => { const s = lone([['wood', ...[0, 1].flatMap((i) => [put(box(0.22, h, 0.14, '#e8c8a0'), [-q * i * w / 2, 0, 0]), put(box(w / 2, 0.22, 0.14, '#e8c8a0'), [-q * w / 4, (i - 0.5) * h, 0])])]]); s.position.set(q * w / 2, 0, 0.3); g.add(s); return [s, q]; });
    kit.anim.push((t, w_) => { const a = w_.done ? ease(0.3, 2, w_.t - (done ||= w_.t)) : 0; sashes.forEach(([s, q]) => { s.rotation.y = q * a * 1.45; }); });
  }
  const moonlit = halo('#8fb0ff', 0.22, w * 0.9); moonlit.quaternion.identity(); moonlit.position.z = 0.85; g.add(moonlit);
  kit.anim.push((t, w_) => { moonlit.material.opacity = 0.2 * (1 - sunsetAt(w_)); });
  const spill = halo('#ffa050', 0, w * 0.95); spill.quaternion.identity(); spill.position.z = 0.9; g.add(spill);
  kit.anim.push((t, w_) => { const s = sunsetAt(w_); B.material.opacity = s; D.material.opacity = (1 - s) * 0.9; D.visible = s < 0.98; drops.offset.y = (t * 1.3) % 1; spill.material.opacity = s * 0.3; });
  kit.group.add(g);
}
let done = 0;
const sunsetAt = (w) => woke(w, 'box') * 0.55 + (w.done ? 0.45 * ease(0, 1.4, w.t - (done ||= w.t)) : 0);

// ───── 屋根裏の部屋。道の両脇の壁と棚、笠の電灯、雨の窓の光
function attic(kit, B, r) {
  const { group, anim } = kit, G = GROUND, H = 17;
  // 壁は道と同じ向きの段々。横にずれているので道を隠さない
  const faces = [], face = (w, x, z, ry) => { const g = new THREE.PlaneGeometry(w, H), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 9); faces.push(put(g, [x, G + H / 2, z], [0, ry, 0])); };
  const shelf = (x, z, ry, y) => {
    const m = place([x, y, z], [0, ry, 0]).clone(), add = (kind, g) => B.add(kind, g.applyMatrix4(m));
    add('wood', put(box(5.2, 0.22, 1.1, '#8a5a34'), [0, 0, 0.55])); for (const q of [-2.1, 2.1]) add('wood', put(box(0.18, 0.8, 0.8, '#6a4026'), [q, -0.5, 0.4]));
    for (let u = -2.3; u < 1.2;) { const w = 0.22 + r() * 0.3, h = 1 + r() * 0.8; add('gloss', put(box(w, h, 0.8, BOOK[Math.floor(r() * BOOK.length)]), [u + w / 2, h / 2 + 0.11, 0.5])); add('metal', put(box(w + 0.01, 0.07, 0.82, '#d9a84e'), [u + w / 2, h * 0.75, 0.5])); u += w + 0.04; }
    add('gloss', put(lathe([[0, 0], [0.42, 0.1], [0.55, 0.6], [0.24, 1], [0.3, 1.2]], r() < 0.5 ? '#3a7a8a' : '#c87838', 16), [1.9, 0.11, 0.55]));
  };
  const run = (x, z, n, s, lamps) => {
    for (let i = 0; i < n; i++, x -= s, z -= s) {
      face(s, x - s / 2, z, 0); face(s, x - s, z - s / 2, Math.PI / 2);
      for (const [a, b, c, d] of [[x - s / 2, z, s, 0.3], [x - s, z - s / 2, 0.3, s]]) B.add('wood', put(box(c, 0.5, d, '#7a4a2a'), [a, G + H, b]), put(box(c, 0.7, d, '#5a3420'), [a, G + 0.35, b]));
      B.add('wood', put(box(0.6, H, 0.6, '#5a3a26'), [x - s, G + H / 2, z]));
      if (i % 2) { shelf(x - s / 2, z + 0.05, 0, 9.6 + (i % 4)); shelf(x - s + 0.05, z - s / 2, Math.PI / 2, 6.6); } else { shelf(x - s + 0.05, z - s / 2, Math.PI / 2, 11 - (i % 4)); if (lamps) wallLamp(x - s / 2, z + 0.5, 12.2); }
    }
  };
  // 電灯は、その場の道具が起きると明るくなる
  const zoneOf = (x, z) => { let n = 0, best = 1e9; PLACES.forEach(([a, b], i) => { const d = Math.hypot(x - a, z - b); if (d < best) { best = d; n = i; } }); return NAMES[n]; };
  const glowing = (x, z, mats) => { const who = zoneOf(x, z); anim.push((t, w) => { const k = who === 'desk' ? 1 : 0.4 + 0.6 * woke(w, who); for (const [m, a, basic] of mats) basic ? m.color.copy(basic).multiplyScalar(k) : (m.opacity = a * k); }); };
  const shade = (p, rad) => {
    const m = new THREE.MeshBasicMaterial({ color: '#ffd9a0', side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.5, rad, rad * 0.9, 24, 1, true), m); o.position.set(...p); group.add(o);
    B.add('cloth', put(ringG(rad, 0.1, '#a84a38', 32), [p[0], p[1] - rad * 0.45, p[2]], [Math.PI / 2, 0, 0]), put(ringG(rad * 0.5, 0.08, '#a84a38', 24), [p[0], p[1] + rad * 0.45, p[2]], [Math.PI / 2, 0, 0]));
    const g = halo('#ffb860', 0.34, rad * 2.2); g.position.set(p[0] + 0.5, p[1] - 0.3, p[2] + 0.5); group.add(g);
    return [[m, 1, new THREE.Color(1.02, 0.78, 0.48)], [g.material, 0.34]];
  };
  const wallLamp = (x, z, y) => {
    B.add('metal', tube([[x, y - 1.4, z - 0.5], [x, y - 1.3, z + 0.4], [x, y - 0.5, z + 0.6]], 0.09, '#d9a84e', 10, 6));
    const spot = fx(new THREE.Mesh(new THREE.PlaneGeometry(8, 8), haloMat('#ffb050', 0.5))); spot.position.set(x, y - 0.6, z - 0.4); group.add(spot);
    glowing(x, z, [...shade([x, y, z + 0.6], 0.9), [spot.material, 0.55]]);
  };
  const floorLamp = (x, z, top) => {
    B.add('metal', put(lathe([[0, 0], [1.1, 0], [0.9, 0.35], [0.2, 0.6]], '#c99a45', 24), [x, G, z]), put(rod(0.13, 0.13, top - G - 0.4, '#d9a84e'), [x, (top + G - 0.4) / 2, z]));
    const pool = halo('#ffb860', 0.4, 6.5, true); pool.position.set(x, G + 0.08, z); group.add(pool);
    glowing(x, z, [...shade([x, top + 0.4, z], 1.7), [pool.material, 0.42]]);
  };
  run(2, 10, 14, 6, true);   // 左の壁
  run(27, 3, 14, 6, true);   // 右の壁
  face(46, -52, -80, 0);     // 突き当たり
  for (const [x, z, top] of [[-8, -3, 11], [8, -13, 12], [-16, -11, 12.5], [-11, -31, 12], [-41, -31, 12.5], [-35, -55, 12], [-65, -50, 13]]) floorLamp(x, z, top);
  const wall = new THREE.Mesh(mergeGeometries(faces), sleepy(phys({ map: TEX.wall(), bumpMap: TEX.wall(), bumpScale: 1, roughness: 0.92, side: THREE.DoubleSide }))); wall.receiveShadow = true; group.add(wall);
  // 雨の窓の青白い光が床に落ち、ほこりが光の筋に浮かぶ
  const paneT = pic('rainpatch', 256, (c, s) => { c.clearRect(0, 0, s, s); c.shadowColor = '#fff'; c.shadowBlur = 14; c.fillStyle = '#fff'; for (const X of [0.08, 0.53]) for (const Y of [0.06, 0.37, 0.68]) c.fillRect(X * s, Y * s, s * 0.39, s * 0.26); });
  const rainM = new THREE.MeshBasicMaterial({ map: paneT, color: '#a8c0f0', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
  const shaftT = pic('shaft', 256, (c, s) => { c.clearRect(0, 0, s, s); const q = c.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; for (const [a, w] of [[0.08, 0.2], [0.36, 0.12], [0.56, 0.3]]) c.fillRect(a * s, 0, w * s, s); });
  const shaftM = new THREE.MeshBasicMaterial({ map: shaftT, color: '#c0d0ff', transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const motes = [], mr = rng(5);
  for (const [a, b] of [[[-8.4, 17, -0.6], [-9, 3.1, -13]], [[-30, 19, -18], [-20, 3.1, -16]], [[-44, 19, -32], [-37, 3.1, -28]]]) {
    const A = V3(a), Z = V3(b), side = V3([1, 0, -1]).normalize().multiplyScalar(2.4);
    const P = [A.clone().sub(side), A.clone().add(side), Z.clone().add(side.clone().multiplyScalar(1.7)), Z.clone().sub(side.clone().multiplyScalar(1.7))];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => P[i].toArray()), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0], 2)); group.add(fx(new THREE.Mesh(g, shaftM)));
    const patch = fx(new THREE.Mesh(new THREE.PlaneGeometry(9, 12), rainM)); patch.rotation.set(-Math.PI / 2, 0, FACE - 0.3); patch.position.set(Z.x, G + 0.1, Z.z); group.add(patch);
    for (let i = 0; i < 60; i++) { const q = mr(); motes.push([A.clone().lerp(Z, q).addScaledVector(side, (mr() - 0.5) * 2.4), mr() * TAU]); }
  }
  const dust = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.11), haloMat('#fff0d0', 0.9), motes.length)); dust.frustumCulled = false; group.add(dust);
  const D = new THREE.Object3D(); D.quaternion.copy(FACING);
  anim.push((t, w) => {
    motes.forEach(([p, a], i) => { D.position.set(p.x + Math.sin(t * 0.4 + a) * 0.6, p.y + Math.sin(t * 0.3 + a * 3) * 0.5, p.z + Math.cos(t * 0.35 + a) * 0.6); D.updateMatrix(); dust.setMatrixAt(i, D.matrix); }); dust.instanceMatrix.needsUpdate = true;
    const k = 1 - sunsetAt(w); rainM.opacity = 0.3 * k; shaftM.opacity = 0.1 * k;
  });
}

// ───── 道具の体と部屋
function room(kit) {
  const { group, anim, lv } = kit, B = batch(), r = rng(41);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR.w, FLOOR.w).rotateX(-Math.PI / 2), sleepy(phys({ map: TEX.attic(), bumpMap: TEX.attic(), bumpScale: 2, roughness: 0.82 })));
  floor.position.set(FLOOR.x + FLOOR.w / 2, GROUND - 0.02, FLOOR.z + FLOOR.w / 2); floor.receiveShadow = true; group.add(floor);
  const at = (p, yaw, s, parts) => thing(B, p, yaw, s, parts);
  const G = GROUND;
  // 脚や台。道が宙に浮いて見えないように
  const leg = (x, z, top, c = '#6a4028') => B.add('wood', put(lathe([[0.45, 0], [0.5, 0.3], [0.26, 0.6], [0.3, top - G - 1.1], [0.5, top - G - 0.7], [0.4, top - G]], c, 16), [x, G, z]));
  for (const [x, z] of [[0.5, 0.5], [3.5, 0.5], [0.5, 3.5], [3.5, 3.5], [5.5, 1.5]]) leg(x, z, 13.6);
  for (const [x, z] of [[0.5, -8.5], [3.5, -8.5]]) leg(x, z, 12.6);
  B.add('wood', put(box(3.6, 0.3, 3.6, '#5a3420'), [2, 7, 2]));

  // 2 蓄音機の箱。盤の下の台
  B.add('wood', put(soft(5.4, 7.6, 5.4, 0.5, '#8a3a26'), [2, G + 3.9, -12]), put(box(6, 0.4, 6, '#6a2a1a'), [2, G + 0.2, -12]), put(box(6, 0.35, 6, '#a04a2c'), [2, G + 8, -12]), put(rod(2.9, 2.9, 1.3, '#5a2416'), [2, 12.05, -12]));
  B.add('metal', put(ringG(2.95, 0.1, '#e8c060'), [2, 12.7, -12], [Math.PI / 2, 0, 0]), put(box(0.5, 2.6, 0.5, '#c99a45'), [4.9, G + 4, -12]), put(box(0.3, 0.3, 1.8, '#d9a84e'), [5.2, G + 5.2, -12]), put(rod(0.28, 0.28, 0.9, '#3a2018'), [5.45, G + 5.2, -11.2]), put(rod(0.5, 0.6, 2.2, '#c99a45'), [4.6, 12.2, -15.2]), put(orb(0.55, '#e8c060'), [4.6, 13.5, -15.2]));
  // 針の腕は眠っていると外にあり、起きると盤に下りる
  const arm = lone([['metal', tube([[0, 0.1, 0], [-0.8, 0.25, 0.1], [-2.1, 0.05, 0.3], [-2.9, -0.15, 0.75]], 0.12, '#e8ecf0'), put(soft(0.5, 0.3, 0.75, 0.1, '#e8c060'), [-3.0, -0.2, 0.95], [0, -0.8, 0]), put(rod(0.3, 0.3, 0.4, '#cfd6dc'), [0.5, 0.08, -0.05], [0, 0, Math.PI / 2])]]);
  arm.position.set(4.6, 13.6, -15.2); group.add(arm); anim.push((t, w) => { const k = woke(w, 'record'); arm.rotation.y = mix(-1.25, 0.12, k); arm.position.y = 13.95 - ease(0.7, 1, k) * 0.35; });

  // 3 らっぱの大きな朝顔。玉の飛ぶ先の脇で口を開ける
  const bell = new THREE.LatheGeometry([[0.55, -4.2], [0.75, -2.8], [1.15, -1.6], [1.9, -0.7], [2.8, -0.15], [3.5, 0.25], [3.6, 0.36]].map(([a, b]) => new THREE.Vector2(a, b)), 60), P = bell.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.07 * Math.abs(Math.sin(Math.atan2(z, x) * 5)) * ease(-2, 0.3, y); P.setXYZ(i, x * k, y, z * k); }
  bell.computeVertexNormals();
  const gold = paintBy(bell, (x, y, z) => (y > 0.22 ? '#fff0b0' : Math.floor((Math.atan2(z, x) / TAU + 1) * 20) % 2 ? '#e8b048' : '#d89830'));
  const horn = new THREE.Group(), goldMesh = new THREE.Mesh(gold, sleepy(phys({ vertexColors: true, metalness: 0.7, roughness: 0.22, side: THREE.DoubleSide, emissive: lin('#5a3808') }))); goldMesh.castShadow = true; horn.add(goldMesh); horn.quaternion.setFromUnitVectors(V3([0, 1, 0]), V3([0.66, 0.5, 0.56]).normalize()); horn.position.set(-14.2, 12.4, -18); const horn0 = new THREE.Group(); horn0.add(horn); group.add(horn0);
  goldMesh.material.transparent = true;
  anim.push((t, w) => { const b = w.ball, f = ease(23, 26, -b.z) * (1 - ease(38, 41, -b.z)); goldMesh.material.opacity = 1 - 0.84 * f; goldMesh.material.depthWrite = f < 0.05; goldMesh.castShadow = f < 0.5; });
  B.add('metal', tube([[-17.2, 10.1, -20.5], [-18.2, 9, -21.3], [-17.6, 7.2, -21], [-14.5, 6.4, -19], [-12, 7, -17.5]], 0.55, '#d89830', 40, 14));
  B.add('wood', put(soft(7, 4, 6, 0.5, '#4a2a5a'), [-11, G + 2.1, -17]), put(box(7.6, 0.4, 6.6, '#3a2048'), [-11, G + 4.2, -17]));
  // 口のまわりの真鍮の輪と、吹き上げる風
  B.add('metal', put(ringG(1.95, 0.12, '#fff0b0'), [-10.5, 10.22, -17.4], [Math.PI / 2, 0, 0]), put(ringG(2.3, 0.07, '#e8b048'), [-10.5, 10.1, -17.4], [Math.PI / 2, 0, 0]));
  const puffs = [0, 1, 2, 3].map(() => { const q = fx(new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 5, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))); group.add(q); return q; });
  anim.push((t, w) => { const a = w.t - w.blown, on = a >= 0 && a < 1.6, idle = woke(w, 'horn'); puffs.forEach((q, i) => { const k = on ? clamp(a * 1.5 - i * 0.14) : (t * 0.45 + i / 4) % 1; q.position.set(-10.5, 10.3 + k * (on ? 5 : 1.6), -17.4 - k * (on ? 4 : 0)); q.scale.setScalar(0.5 + k * (on ? 1.3 : 0.5)); q.material.opacity = (1 - k) * (on ? 0.9 : 0.25 * idle); }); horn0.scale.setScalar(1); horn.scale.setScalar(1 + (on ? Math.sin(a * 24) * Math.exp(-a * 3) * 0.08 : 0)); });

  // 3 と 4 の境のフェルトの台は、積んだ本が支える
  for (const [x, z, n] of [[-13, -22, 9], [-7, -22, 8], [-13, -32, 9], [-7, -33, 10], [-10, -27, 8]]) at([x, 4.6 - 1.6, z], r() * TAU, 1.25, items.books(r, n));

  // 4 タイプライターの胴。斜めに並ぶ活字の腕と、紙を送る黒いローラー
  B.add('gloss', put(soft(11, 5, 6.4, 1, '#4f9a84'), [-20, 5.7, -30]), put(soft(10.4, 3.2, 2.4, 0.6, '#418470'), [-20, 8.4, -33.2]));
  B.add('metal', put(box(11.3, 0.22, 6.7, '#e8eef2'), [-20, 8.25, -30]), put(rod(0.95, 0.95, 9, '#1c1a1c'), [-20, 10.9, -33.5], [0, 0, Math.PI / 2]), ...[-1, 1].map((s) => put(rod(0.62, 0.62, 0.7, '#d8dee4'), [-20 + s * 4.9, 10.9, -33.5], [0, 0, Math.PI / 2])),
    ...Array.from({ length: 23 }, (_, i) => { const k = (i - 11) / 11; return tube([[-20 + k * 4, 8.5, -32], [-20 + k * 2.4, 9.6, -32.5], [-20 + k * 0.5, 10.1, -33]], 0.05, '#cfd6dc', 6, 4); }), tube([[-25.4, 10.9, -33.5], [-25.9, 11.8, -33], [-25.4, 12.5, -32.4]], 0.13, '#e8eef2'));
  for (const x of [-24, -16]) for (const z of [-32, -28]) B.add('gloss', put(rod(0.6, 0.75, 0.6, '#222024'), [x, G + 0.3, z]));
  // 鍵。踏むと沈む
  const rim = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 24), sleepy(phys({ color: '#2a2628', roughness: 0.25, metalness: 0.7 })), 50);
  const atlas = pic('keys', 1024, (g, s) => { const q = s / 8, L = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん、。？'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 64; i++) { const x = (i % 8 + 0.5) * q, y = (Math.floor(i / 8) + 0.5) * q; g.fillStyle = '#f4ead0'; g.beginPath(); g.arc(x, y, q * 0.49, 0, TAU); g.fill(); g.fillStyle = '#2a2220'; g.font = 'bold 72px serif'; g.fillText(L[i % L.length], x, y + 4); } });
  const caps = mergeGeometries(Array.from({ length: 50 }, (_, i) => { const g = new THREE.CircleGeometry(0.36, 20), u = g.attributes.uv, c = (i * 7) % 46; for (let k = 0; k < u.count; k++) u.setXY(k, (c % 8 + u.getX(k)) / 8, 1 - (Math.floor(c / 8) + 1 - u.getY(k)) / 8); g.rotateX(-Math.PI / 2); g.rotateY(FACE); g.translate(-15.5 - Math.floor(i / 5), 10, -31.5 + i % 5); return g; }));
  const cap = new THREE.Mesh(caps, sleepy(phys({ map: atlas, roughness: 0.3, clearcoat: 0.8 }))); cap.receiveShadow = rim.receiveShadow = true; group.add(rim, cap);
  const down = new Float32Array(50), m4 = new THREE.Matrix4(), base = caps.attributes.position.array.slice(), per = base.length / 150;
  const set = (i) => { const y = 0.075 - down[i] * 0.09; rim.setMatrixAt(i, m4.makeTranslation(-15.5 - Math.floor(i / 5), 10 - 0.08 + y, -31.5 + i % 5)); const A = caps.attributes.position.array; for (let k = i * per; k < (i + 1) * per; k++) A[k * 3 + 1] = base[k * 3 + 1] + y + 0.004; };
  for (let i = 0; i < 50; i++) set(i);
  rim.instanceMatrix.needsUpdate = true; caps.attributes.position.needsUpdate = true;
  anim.push((t, w) => { let moved = false; for (let i = 0; i < 50; i++) { const x = -15.5 - Math.floor(i / 5), z = -31.5 + i % 5, on = w.keys === Math.floor(-w.ball.x - 15) * 5 + Math.floor(w.ball.z + 32) && w.keys === Math.floor(i / 5) * 5 + i % 5, to = on ? 1 : 0; if (Math.abs(to - down[i]) > 0.005) { down[i] += (to - down[i]) * 0.3; set(i); moved = true; } } if (moved) rim.instanceMatrix.needsUpdate = caps.attributes.position.needsUpdate = true; });
  // 打たれた紙が 1 字ずつせり上がる
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 512; const paperT = new THREE.CanvasTexture(cv); paperT.colorSpace = THREE.SRGBColorSpace;
  const TEXT = 'あめがあがったら、まどをあけよう。';
  const write = (n) => { const g = cv.getContext('2d'); g.fillStyle = '#f7f0dc'; g.fillRect(0, 0, 768, 512); g.fillStyle = 'rgba(140,120,90,.25)'; for (let y = 96; y < 512; y += 96) g.fillRect(30, y, 708, 3); g.fillStyle = '#2a2430'; g.font = 'bold 72px serif'; for (let i = 0; i < n; i++) g.fillText(TEXT[i], 40 + (i % 8) * 86, 84 + Math.floor(i / 8) * 96); paperT.needsUpdate = true; };
  write(0);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 4.9, 12, 6), sleepy(phys({ map: paperT, side: THREE.DoubleSide, roughness: 0.85 }))), Q = paper.geometry.attributes.position;
  for (let i = 0; i < Q.count; i++) { const y = Q.getY(i); Q.setZ(i, y < -1 ? (y + 1) ** 2 * 0.22 : -(Math.max(0, y - 1.4) ** 2) * 0.3); } paper.geometry.computeVertexNormals(); paper.castShadow = true; group.add(paper);
  let shown = 0, rise = 0;
  anim.push((t, w) => { const n = Math.min(TEXT.length, Math.round((w.typed || 0) * 1.7)); if (n !== shown) write(shown = n); rise += ((w.ball.z < -34.5 ? -1.3 : n / TEXT.length) - rise) * 0.05; paper.position.set(-20, 11.9 + rise * 1.3, -34.1); paper.visible = rise > -1.15; });

  // 6 ラジオの胴と、光る目盛り窓
  B.add('wood', put(soft(12.6, 4.6, 6.6, 1.2, '#8a4420'), [-33, 5.3, -41]), put(box(13.2, 0.4, 7.2, '#5a2812'), [-33, G + 0.2, -41]));
  const dialT = pic('dial', 1024, (g, s, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f0ffc8'); q.addColorStop(1, '#78d878'); g.fillStyle = q; g.fillRect(0, 0, s, h); g.fillStyle = '#0c3418'; g.font = 'bold 56px serif'; ['53', '70', '90', '120', '160'].forEach((v, i) => g.fillText(v, 80 + i * 200, 120)); for (let i = 0; i <= 50; i++) g.fillRect(50 + i * 18.4, 150, 4, i % 5 ? 30 : 60); g.fillStyle = '#c02818'; g.fillRect(560, 40, 8, 180); }, 256);
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.7), new THREE.MeshBasicMaterial({ map: dialT })); dial.position.set(-33, 6.2, -37.68); group.add(dial);
  B.add('metal', put(ringG(1.0, 0.1, '#e8c060'), [-37.6, 5.4, -37.6]), put(rod(0.75, 0.75, 0.5, '#e8c060'), [-37.6, 5.4, -37.6], [Math.PI / 2, 0, 0]), put(rod(0.75, 0.75, 0.5, '#e8c060'), [-28.4, 5.4, -37.6], [Math.PI / 2, 0, 0]), ...[-1, 1].flatMap((s) => [put(box(7.4, 0.14, 0.14, '#e8c060'), [-33, 6.2 + s * 0.95, -37.62]), put(box(0.14, 2, 0.14, '#e8c060'), [-33 + s * 3.65, 6.2, -37.62])]));
  const dialGlow = halo('#60ff80', 0, 5); dialGlow.quaternion.identity(); dialGlow.position.set(-33, 6.2, -37.4); group.add(dialGlow);
  const cloth = sleepy(phys({ map: TEX.grille(), roughness: 0.9, emissive: lin('#ffffff'), emissiveMap: TEX.grille(), emissiveIntensity: 0.14 }));
  const side = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.6), cloth); side.rotation.y = Math.PI / 2; side.position.set(-26.42, 5.4, -41); group.add(side);
  const eye = fx(new THREE.Mesh(new THREE.CircleGeometry(1.15, 36), new THREE.MeshBasicMaterial({ map: TEX.eye(), transparent: true }))); eye.rotation.y = Math.PI / 2; eye.position.set(-26.35, 6.4, -39.4); group.add(eye);
  anim.push((t, w) => { eye.material.color.setScalar(0.2 + woke(w, 'radio') * 1.4); });
  anim.push((t, w) => { const k = woke(w, 'radio'); dial.material.color.setScalar(0.18 + k * 1.3); dialGlow.material.opacity = k * 0.28; });
  // 奥に並ぶ大きな真空管
  const bigs = [];
  for (let i = 0; i < 5; i++) {
    const x = -38 + i * 2.6, h = 3.2 + (i % 2) * 1.2, z = -45.6 - (i % 2) * 0.6; if (x > -34.5 && x < -30.5) continue;
    B.add('gloss', put(rod(0.8, 0.9, 0.5, '#241c1e'), [x, 9.6, z])); B.add('wood', put(box(2, 6.4, 1.6, '#6a3418'), [x, G + 3.2, z]));
    B.add('metal', put(box(0.1, h * 0.55, 0.6, '#9aa0aa'), [x - 0.28, 9.8 + h * 0.4, z]), put(box(0.1, h * 0.55, 0.6, '#9aa0aa'), [x + 0.28, 9.8 + h * 0.4, z]), put(orb(0.16, '#cfd6dc'), [x, 9.85 + h, z]));
    const glass = fx(new THREE.Mesh(new THREE.LatheGeometry([[0.72, 0], [0.78, h * 0.7], [0.6, h * 0.92], [0.2, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), 28), phys({ color: '#c0ffd0', transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1, depthWrite: false }))); glass.position.set(x, 9.8, z); group.add(glass);
    const glow = halo('#30ff68', 0, 1.9); glow.position.set(x, 9.8 + h * 0.5, z); group.add(glow); bigs.push(glow);
    const eye = fx(new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ map: TEX.eye(), transparent: true, depthWrite: false }))); eye.quaternion.copy(FACING); eye.position.set(x + 0.55, 9.8 + h * 0.6, z + 0.55); group.add(eye);
    anim.push((t, w) => { eye.material.color.setScalar(0.2 + woke(w, 'radio') * 1.5); });
  }
  anim.push((t, w) => { const k = woke(w, 'radio'); bigs.forEach((q, i) => { q.material.opacity = k * (0.45 + 0.08 * Math.sin(t * 7 + i * 2)); }); });

  lantern(kit, B);
  musicbox(kit, B);

  // 床の古道具。道の足もとに色と形を散らす
  const P_ = { books: () => items.books(r, 4), trunk: () => items.trunk(['#8a4a30', '#3a5a6a', '#6a3a5a'][Math.floor(r() * 3)]), globe: items.globe, lamp: () => items.lampOil('#2f7a5a'), spool: () => items.spool(['#c8403a', '#3a6ab0', '#e8a830'][Math.floor(r() * 3)]), clock: items.clock, frame: () => items.frame('#5a8ab0'), top: () => items.top(['#c8403a', '#2f6a9a'][Math.floor(r() * 2)]), hatbox: () => items.hatbox(['#b85a7a', '#5a8a6a', '#c89040'][Math.floor(r() * 3)]), ink: items.ink, marbles: () => items.marbles(r), cube: () => items.cube(['#c8403a', '#3a7ab0', '#e8a830', '#4a8a5a'][Math.floor(r() * 4)]) };
  for (const [k, x, z, s = 1, y = 0] of [['trunk', -6, -1, 1.3], ['books', -5.5, -5.5, 1.3], ['globe', -1, -5, 1.3], ['cube', -3, 3, 1.2], ['cube', -4.2, 1.2, 1], ['marbles', 6, -5, 1.1], ['spool', 7, -2, 1.3], ['hatbox', 8, -9, 1.3], ['top', -3.5, -8, 1.4],
    ['frame', -8, -8, 1.6], ['books', -13, -9, 1.2], ['clock', -4, -18, 1.5], ['spool', -2, -20, 1.4], ['top', 1, -19, 1.5], ['lamp', 7, -16, 1.5], ['marbles', -7.5, -13, 1], ['trunk', -20, -12, 1.4], ['hatbox', -24, -17, 1.5], ['globe', -18, -22, 1.5], ['ink', -22, -23, 1.6], ['books', -28, -22, 1.5], ['cube', -16, -18, 1.4], ['cube', -5, -25, 1.3], ['frame', -30, -28, 1.7], ['spool', -32, -32, 1.6], ['lamp', -29, -34, 1.6], ['marbles', -23, -36, 1.2],
    ['clock', -40, -34, 1.8], ['trunk', -43, -39, 1.5], ['hatbox', -30, -50, 1.5], ['globe', -48, -36, 1.6], ['books', -35, -52, 1.4], ['top', -46, -44, 1.7], ['frame', -54, -46, 2], ['cube', -52, -41, 1.6], ['lamp', -50, -53, 1.8], ['spool', -37, -58, 1.6], ['books', -44, -65, 1.7], ['trunk', -63, -52, 1.6], ['hatbox', -50, -66, 1.7], ['top', -65, -58, 2], ['marbles', -40, -62, 1.3], ['globe', -66, -46, 1.6], ['cube', 8, 6, 1.4], ['books', 1, 8, 1.3], ['trunk', 10, 1, 1.4]]) at([x, G + y, z], FACE + (r() - 0.5) * 1.4, s, P_[k]());
  // 机の上の小物と、指ぬきの陰の鼠
  at([0.55, 14, 0.7], FACE, 0.62, items.ink());
  at([3.4, 14, 0.45], 0, 0.62, items.lampOil('#2f7a5a'));
  const wick = halo('#ffb050', 0.8, 1.1); wick.position.set(3.4, 15.05, 0.45); const pool = halo('#ffa848', 0.3, 2.6, true); pool.position.set(2.6, 14.03, 1.6); group.add(wick, pool);
  anim.push((t) => { wick.material.opacity = 0.75 + 0.1 * Math.sin(t * 11) * Math.sin(t * 5); }); at([0.6, 14, 3.3], 0.3, 0.5, items.books(r, 3));
  B.add('metal', put(lathe([[0.5, 0], [0.46, 0.5], [0.36, 0.72], [0.001, 0.78]], '#cfd6dc', 24), [5.15, 14, 0.45]), put(ringG(0.5, 0.05, '#e8eef2', 24), [5.15, 14.04, 0.45], [Math.PI / 2, 0, 0]));
  const mouse = lone([['cloth', put(orb(0.26, '#c8b8a8', 16, 10), [0, 0.2, 0], null, [1.35, 0.85, 1]), put(orb(0.17, '#d0c0b0'), [0.34, 0.27, 0])], ['gloss', put(orb(0.1, '#e8a8a8'), [0.3, 0.45, 0.13], null, [0.5, 1, 1]), put(orb(0.1, '#e8a8a8'), [0.3, 0.45, -0.13], null, [0.5, 1, 1]), put(orb(0.04, '#14100c'), [0.45, 0.32, 0.09]), put(orb(0.04, '#14100c'), [0.45, 0.32, -0.09]), put(orb(0.045, '#e87a80'), [0.51, 0.25, 0])], ['matte', tube([[-0.3, 0.12, 0], [-0.6, 0.04, 0.2], [-0.55, 0.04, 0.55], [-0.85, 0.04, 0.65]], 0.028, '#e0a0a0', 16, 5)]]);
  mouse.position.set(5.4, 14, 0.45); mouse.scale.setScalar(0.8); group.add(mouse);
  anim.push((t, w) => { const a = w.found?.mouse ? w.t - w.found.mouse : -1; mouse.position.z = 0.45 + (a >= 0 ? ease(0, 0.6, a) * 0.95 : 0); mouse.position.y = 14 + (a >= 0 && a < 2.4 ? Math.abs(Math.sin(a * 8)) * 0.3 * (1 - a / 2.4) : 0); mouse.rotation.y = a >= 0 ? -1.4 + ease(0.6, 1.2, a) * 0.6 : 0.2; });
  // 置き忘れの青いビー玉
  const marble = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), phys({ color: '#2a6ae8', roughness: 0.03, clearcoat: 1, emissive: lin('#1a48c0'), emissiveIntensity: 0.25 })); marble.position.set(-32, 10.3, -45.4); marble.castShadow = true; group.add(marble);
  B.add('wood', put(box(2.2, 7, 2.2, '#6a3418'), [-32, G + 3.5, -45]));
  anim.push((t, w) => { const a = w.found?.marble ? w.t - w.found.marble : -1; marble.position.x = -32 - (a >= 0 ? ease(0, 1.4, a) * 0.6 : 0); marble.rotation.z = a >= 0 ? a * 4 : 0; marble.material.emissiveIntensity = a >= 0 ? 0.25 + 2 * Math.exp(-a) : 0.25; });

  // 屋根の梁。奥にだけ渡して、屋根裏だと分かる
  const beam = (a, b, w = 0.9, c = '#5a3a28') => { const A = V3(a), Z = V3(b), d = Z.clone().sub(A), g = box(w, d.length(), w, c); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3([0, 1, 0]), d.normalize())); g.translate(...A.add(Z).multiplyScalar(0.5).toArray()); return g; };
  for (const [x, z] of [[-26, -8], [-24, -46], [-40, -66], [-70, -48], [12, -16]]) { B.add('wood', beam([x, G, z], [x, 17, z]), beam([x, 11, z], [x + 3, 15.6, z - 1], 0.5)); }
  attic(kit, B, r);
  casement(kit, -8.6, 14.8, -0.8, 4.6, 5.6);
  casement(kit, -53, 14.5, -69, 9, 9, true);
  B.flush(group);
}

// ───── 7 幻灯機。壁の幕に昔の景色と玉の影
function lantern(kit, B) {
  const { group, anim } = kit;
  const scene_ = pic('slide-screen', 1024, (g, s, h, r) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f8e8b8'); q.addColorStop(1, '#e8b878'); g.fillStyle = q; g.fillRect(0, 0, s, h);
    g.fillStyle = '#d89858'; g.beginPath(); g.arc(820, 140, 66, 0, TAU); g.fill();
    for (const [y, c, a] of [[420, '#c88c58', 1.3], [490, '#a86c40', 2.7], [570, '#7c4828', 4.1]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x * 0.008 + a) * 46 + Math.sin(x * 0.021 + a) * 14); g.lineTo(s, h); g.fill(); }
    g.fillStyle = '#6a3c22'; g.beginPath(); g.moveTo(180, 470); g.lineTo(205, 290); g.lineTo(265, 290); g.lineTo(290, 470); g.fill(); g.strokeStyle = '#6a3c22'; g.lineWidth = 16; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; g.beginPath(); g.moveTo(235, 290); g.lineTo(235 + Math.cos(a) * 150, 290 + Math.sin(a) * 150); g.stroke(); }
    g.beginPath(); g.ellipse(560, 190, 70, 86, 0, 0, TAU); g.fill(); g.lineWidth = 5; for (const d of [-30, 30]) { g.beginPath(); g.moveTo(560 + d, 265); g.lineTo(560 + d * 0.4, 330); g.stroke(); } g.fillRect(540, 326, 40, 30);
    for (let i = 0; i < 5; i++) { g.fillRect(660 + i * 64, 470, 52, 34); g.beginPath(); g.arc(672 + i * 64, 510, 10, 0, TAU); g.arc(700 + i * 64, 510, 10, 0, TAU); g.fill(); } g.fillRect(668, 446, 16, 26);
    speck(g, s, r, 4000, 0.18);
    const v = g.createRadialGradient(s / 2, h / 2, h * 0.3, s / 2, h / 2, s * 0.6); v.addColorStop(0, 'rgba(40,20,5,0)'); v.addColorStop(1, 'rgba(40,20,5,.7)'); g.fillStyle = v; g.fillRect(0, 0, s, h);
  }, 640);
  const X = -46.5, Z = -50, Y = 10.9, W = 8, H = 5.4;
  const white = new THREE.Mesh(new THREE.PlaneGeometry(W, H), sleepy(phys({ color: '#ddd8cc', roughness: 0.9 }))); white.rotation.y = Math.PI / 2; white.position.set(X, Y, Z); group.add(white);
  const view_ = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.3, H - 0.3), new THREE.MeshBasicMaterial({ map: scene_, transparent: true, opacity: 0, color: new THREE.Color(1.05, 1, 0.92) })); view_.rotation.y = Math.PI / 2; view_.position.set(X + 0.02, Y, Z); group.add(view_);
  B.add('wood', ...[-1, 1].map((s) => put(rod(0.2, 0.2, W + 1, '#6a3a24'), [X, Y + s * (H / 2 + 0.15), Z], [Math.PI / 2, 0, 0])), ...[-1, 1].map((s) => put(box(0.35, Y + H / 2 - GROUND + 0.4, 0.35, '#5a321e'), [X - 0.25, (Y + H / 2 + GROUND + 0.4) / 2, Z + s * (W / 2 + 0.4)])));
  B.add('metal', ...[-1, 1].flatMap((s) => [-1, 1].map((q) => put(orb(0.26, '#e8c060'), [X, Y + q * (H / 2 + 0.15), Z + s * (W / 2 + 0.5)]))));
  // 玉の影は一度だけ玉より先へ行き、振り返るように跳ねて、また重なる
  const shape = (draw) => canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); g.filter = 'blur(4px)'; g.fillStyle = 'rgba(50,24,8,1)'; draw(g, s); });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: shape((g, s) => { g.beginPath(); g.arc(s / 2, s / 2, s * 0.4, 0, TAU); g.fill(); }), transparent: true, depthWrite: false, opacity: 0 })); shadow.rotation.y = Math.PI / 2; group.add(shadow);
  const mouse = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: shape((g, s) => { g.beginPath(); g.ellipse(120, 170, 70, 46, 0, 0, TAU); g.arc(185, 140, 34, 0, TAU); g.fill(); g.beginPath(); g.arc(178, 100, 22, 0, TAU); g.fill(); g.fillRect(20, 196, 70, 12); }), transparent: true, depthWrite: false, opacity: 0 })); mouse.rotation.y = Math.PI / 2; group.add(mouse);
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.fill(); g.fillStyle = '#c8a860'; for (const [a, b, c] of [[90, 100, 20], [160, 150, 28], [150, 80, 12]]) { g.beginPath(); g.arc(a, b, c, 0, TAU); g.fill(); } g.strokeStyle = '#6a4418'; g.lineWidth = 7; for (const a of [96, 164]) { g.beginPath(); g.arc(a, 126, 13, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.beginPath(); g.arc(130, 160, 34, 0.3, Math.PI - 0.3); g.stroke(); }), transparent: true, depthWrite: false, opacity: 0, color: new THREE.Color(1.5, 1.4, 1.2) })); moon.rotation.y = Math.PI / 2; group.add(moon);
  anim.push((t, w) => {
    const k = woke(w, 'lantern'), b = w.ball, on = b.z < -43 && b.x > -44 && !b.dead;
    view_.material.opacity = k * (0.93 + 0.05 * Math.sin(t * 23) * Math.sin(t * 7));
    const p = clamp((-b.z - 45) / 9), lead = Math.sin(Math.PI * clamp(p * 1.25)) * 2.6;
    shadow.position.set(X + 0.05, Y - 1.5 + (lead > 2 ? Math.abs(Math.sin(t * 9)) * 0.9 : 0), clamp(b.z - lead, Z - 3.2, Z + 3.2)); shadow.material.opacity = on ? k * 0.85 : 0;
    mouse.position.set(X + 0.04, Y - 1.9, Z + 2.6 - ((t * 0.5) % 6)); mouse.material.opacity = w.found?.mouse ? k * 0.8 : 0;
    const a = w.found?.moon ? w.t - w.found.moon : -1; moon.position.set(X + 0.06, Y + 0.6 + (a >= 0 ? ease(0, 2, a) * 0.8 : 0), Z - 2.6); moon.material.opacity = a >= 0 ? ease(0, 1, a) : 0;
  });
  // 幻灯機。道より低い手前から幕を照らす
  B.add('wood', put(box(3, 4.6, 3, '#5a2a1c'), [-36.2, GROUND + 2.3, -50.5]));
  B.add('gloss', put(soft(2.2, 1.6, 2, 0.3, '#22201e'), [-36.2, 8.4, -50.5]));
  B.add('metal', put(rod(0.45, 0.5, 1.4, '#e8c060'), [-37.7, 8.5, -50.3], [0, 0, Math.PI / 2]), put(ringG(0.48, 0.1, '#fff0b0'), [-38.45, 8.5, -50.3], [0, Math.PI / 2, 0]), put(rod(0.3, 0.3, 1.3, '#3a3430'), [-36.2, 9.8, -50.5]), put(rod(0.5, 0.34, 0.24, '#e8c060'), [-36.2, 10.5, -50.5]));
  B.add('glow', put(orb(0.3, '#fff0c0'), [-38.4, 8.5, -50.3], null, [0.3, 1, 1]));
  const cone = new THREE.BufferGeometry(), a = [-38.5, 8.5, -50.3], far = [[X, Y - H / 2, Z + W / 2], [X, Y + H / 2, Z + W / 2], [X, Y + H / 2, Z - W / 2], [X, Y - H / 2, Z - W / 2]], P = [];
  for (let i = 0; i < 4; i++) P.push(...a, ...far[i], ...far[(i + 1) % 4]);
  cone.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const ray = fx(new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }))); group.add(ray);
  anim.push((t, w) => { ray.material.opacity = woke(w, 'lantern') * (0.075 + 0.01 * Math.sin(t * 17)); });
  // 舞台の台と、空のリール
  B.add('wood', put(box(5.4, 5, 5.4, '#2a2c5a'), [-40.5, GROUND + 2.5, -56.5]), put(box(4.4, 5, 5.4, '#2a2c5a'), [-41, GROUND + 2.5, -41]));
  for (const [x, z, rr] of [[-37.4, -55, 1.2], [-36.6, -46, 0.9]]) B.add('metal', put(ringG(rr, 0.14, '#cfd6dc'), [x, GROUND + rr + 0.1, z], [0, FACE, 0]), put(rod(0.3, 0.3, 0.4, '#cfd6dc'), [x, GROUND + rr + 0.1, z], [Math.PI / 2, 0, -FACE]), ...[0, 1, 2].map((i) => put(box(rr * 2, 0.14, 0.14, '#cfd6dc'), [x, GROUND + rr + 0.1, z], [0, FACE, i * TAU / 6])));
}

// ───── 8 オルゴール。開いた蓋、回る円筒、歯車
function musicbox(kit, B) {
  const { group, anim } = kit, G = GROUND;
  B.add('wood', put(soft(7.6, 9.6, 8, 0.5, '#8a5830'), [-53, G + 4.8, -56.5]), put(box(8.4, 0.4, 8.8, '#4a2c16'), [-53, G + 0.2, -56.5]), put(box(4.2, 5.6, 3.6, '#8a5830'), [-45, G + 2.8, -56.6]));
  B.add('metal', put(box(7.75, 0.16, 8.15, '#e8bc58'), [-53, 12.4, -56.5]), put(box(7.75, 0.16, 8.15, '#e8bc58'), [-53, 6.4, -56.5]), put(ringG(1, 0.1, '#e8bc58'), [-53, 8.6, -52.4]), put(rod(0.3, 0.3, 0.5, '#2a0c10'), [-53, 8.6, -52.5], [Math.PI / 2, 0, 0]));
  // 開いた蓋。内側は薔薇色の天鵞絨と丸い鏡
  const lidG = new THREE.Group(); lidG.position.set(-57.2, 13.4, -56.5); lidG.rotation.z = 0.28; group.add(lidG);
  lidG.add(lone([['wood', put(box(0.5, 6.4, 7.6, '#8a5830'), [-0.25, 3.2, 0])], ['cloth', put(box(0.08, 5.8, 7, '#1f6a70'), [0.04, 3.2, 0])], ['metal', put(ringG(2.1, 0.18, '#e8bc58'), [0.14, 3.6, 0], [0, Math.PI / 2, 0]), put(tint(new THREE.CircleGeometry(2.1, 48), '#cfe0f0'), [0.12, 3.6, 0], [0, Math.PI / 2, 0]), ...[-1, 1].map((s) => put(box(0.6, 6.4, 0.2, '#e8bc58'), [-0.2, 3.2, s * 3.8]))]]));
  // 回る円筒。突起が櫛をはじく
  const drum = new THREE.Group(); drum.position.set(-56.9, 14.3, -56.5);
  const pins = [['metal', put(rod(0.85, 0.85, 6.4, '#d9a84e'), [0, 0, 0], [Math.PI / 2, 0, 0]), ...[-3.3, 3.3].map((z) => put(rod(1.02, 1.02, 0.2, '#e8c878'), [0, 0, z], [Math.PI / 2, 0, 0]))]];
  const rr = rng(7); for (let i = 0; i < 90; i++) { const a = rr() * TAU, z = -3 + rr() * 6; pins.push(['metal', put(rod(0.05, 0.05, 0.2, '#fff4d0'), [Math.cos(a) * 0.92, Math.sin(a) * 0.92, z], [0, 0, a - Math.PI / 2])]); }
  drum.add(lone(pins)); group.add(drum); anim.push((t, w) => { drum.rotation.z = woke(w, 'box') * t * 1.4; });
  const gears = [];
  for (const [x, y, z, rad, n, sp] of [[-49.05, 10.6, -53.6, 1.3, 18, 1], [-49.05, 8.7, -54.9, 0.8, 11, -1.6], [-49.05, 9.6, -59.2, 1.0, 14, -1.2]]) {
    const sh = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, d = i % 4 < 2 ? rad : rad * 0.82; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    for (let i = 0; i < 4; i++) { const h = new THREE.Path(); h.absarc(Math.cos(i * TAU / 4) * rad * 0.45, Math.sin(i * TAU / 4) * rad * 0.45, rad * 0.18, 0, TAU); sh.holes.push(h); }
    const g = lone([['metal', tint(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false, curveSegments: 8 }).rotateY(Math.PI / 2), '#e8bc58'), put(rod(0.16, 0.16, 0.4, '#8a6a30'), [0.1, 0, 0], [0, 0, Math.PI / 2])]]); g.position.set(x, y, z); group.add(g); gears.push([g, sp]);
  }
  // 雨上がりの日が窓から射し、花びらが舞う
  const shaft = new THREE.BufferGeometry(), from = [[-55, 18, -68], [-50, 18, -70]], to = [[-50.5, 13.7, -55], [-54, 13.7, -51.5]];
  shaft.setAttribute('position', new THREE.Float32BufferAttribute([...from[0], ...from[1], ...to[0], ...from[0], ...to[0], ...to[1]], 3));
  const beamM = new THREE.MeshBasicMaterial({ color: '#ffb860', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }); group.add(fx(new THREE.Mesh(shaft, beamM)));
  const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 90), rp = rng(19), seeds = [];
  for (let i = 0; i < 90; i++) { seeds.push([rp(), rp(), rp()]); petals.setColorAt(i, new THREE.Color(['#ffd060', '#ff90b0', '#fff4d0', '#80d8d0'][i % 4])); }
  petals.userData.fx = true; petals.frustumCulled = false; petals.visible = false; group.add(petals);
  const D = new THREE.Object3D();
  anim.push((t, w) => { const s = sunsetAt(w); beamM.opacity = s * 0.13; petals.visible = !!w.done; if (!w.done) return; const a = w.t - done; seeds.forEach(([x, y, z], i) => { const q = (y + a * (0.1 + x * 0.06)) % 1; D.position.set(-58 + x * 10 + Math.sin(a * 2 + i) * 0.4, 19 - q * 6, -62 + z * 10); D.rotation.set(a * 3 + i, a * 2 + i * 2, i); D.scale.setScalar(ease(0, 0.5, a)); D.updateMatrix(); petals.setMatrixAt(i, D.matrix); }); petals.instanceMatrix.needsUpdate = true; });
  anim.push((t, w) => { for (const [g, sp] of gears) g.rotation.x = woke(w, 'box') * t * sp; });
  // 全員の合奏。起こした道具の小さな写しが、ゴールのまわりで拍に乗る
  const band = [
    [[-55.3, -53.5], lone([['gloss', put(rod(0.75, 0.75, 0.1, '#17141a'), [0, 0.8, 0], [Math.PI / 2 - 0.5, 0, 0]), put(rod(0.26, 0.26, 0.12, '#d8382c'), [0, 0.8, 0.02], [Math.PI / 2 - 0.5, 0, 0])]])],
    [[-55.5, -59.4], lone([['metal', put(lathe([[0.08, 0], [0.16, 0.6], [0.4, 1], [0.8, 1.25]], '#e8b048', 24), [0, 0.4, 0], [0.5, 0, -0.6])], ['wood', put(box(0.9, 0.5, 0.9, '#4a2a5a'), [0, 0.25, 0])]])],
    [[-53.2, -59.6], lone([['gloss', put(soft(1.3, 0.8, 0.8, 0.2, '#4f9a84'), [0, 0.4, 0])], ['matte', put(box(1, 0.8, 0.04, '#f7f0dc'), [0, 1.1, -0.2], [-0.2, 0, 0])], ['metal', put(rod(0.14, 0.14, 1.4, '#1c1a1c'), [0, 0.85, -0.2], [0, 0, Math.PI / 2])]])],
    [[-50.9, -59.4], lone([['wood', put(soft(1.3, 1.1, 0.7, 0.4, '#8a4420'), [0, 0.55, 0])], ['glow', put(box(0.8, 0.26, 0.02, '#c87820'), [0, 0.75, 0.37])], ['metal', put(rod(0.14, 0.14, 0.1, '#e8c060'), [-0.3, 0.3, 0.38], [Math.PI / 2, 0, 0]), put(rod(0.14, 0.14, 0.1, '#e8c060'), [0.3, 0.3, 0.38], [Math.PI / 2, 0, 0])]])],
    [[-55.6, -56.4], lone([['gloss', put(soft(0.9, 0.8, 0.9, 0.2, '#22201e'), [0, 0.55, 0])], ['metal', put(rod(0.22, 0.26, 0.6, '#e8c060'), [0.6, 0.6, 0], [0, 0, Math.PI / 2]), put(rod(0.14, 0.14, 0.5, '#3a3430'), [0, 1.2, 0])], ['glow', put(orb(0.16, '#fff0c0'), [0.92, 0.6, 0])]])],
  ];
  band.forEach(([[x, z], g], i) => { g.position.set(x, 13.6, z); g.rotation.y = FACE; group.add(g); anim.push((t, w) => { const k = woke(w, 'box'), beat = Math.abs(Math.sin(t * Math.PI * 1.5 + i * 0.7)); g.visible = k > 0.02; const up = w.done ? 1 : 0.4; g.position.y = 13.6 + beat * 0.45 * k * up; g.scale.setScalar(Math.max(0.01, k) * (1.4 + 0.08 * beat)); }); });
}

// ───── 音符と舞うほこり
function notes(kit) {
  const { group, anim } = kit;
  const map = canvasTex(128, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.ellipse(44, 94, 24, 17, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(64, 92); g.lineTo(64, 18); g.quadraticCurveTo(104, 30, 98, 62); g.stroke(); });
  for (const [who, x, y, z, c, n] of [['record', 2, 13.4, -13, '#ffd0a0', 7], ['horn', -12.5, 12.5, -17, '#ffe08a', 9], ['type', -20, 11, -32.5, '#b8f0d8', 6], ['radio', -33, 11, -44, '#ffb060', 8], ['lantern', -44.5, 11, -50, '#c8d0ff', 6], ['box', -54, 14.6, -56.5, '#ffd0e0', 16]]) {
    const m = new THREE.MeshBasicMaterial({ map, color: lin(c).multiplyScalar(1.5), transparent: true, depthWrite: false });
    const l = Array.from({ length: n }, () => { const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), m)); q.quaternion.copy(FACING); group.add(q); return q; });
    anim.push((t, w) => { const k = woke(w, who); m.opacity = k; l.forEach((q, i) => { const p = (t * 0.22 + i / n) % 1; q.visible = k > 0.02; q.position.set(x + Math.sin(p * 7 + i * 2.4) * (1 + p) - p * 1.4, y + p * 4.2, z + Math.cos(p * 5 + i * 1.7) * (1 + p) - p * 1.4); q.scale.setScalar(Math.sin(Math.PI * p) * (who === 'box' ? 1.2 : 1)); }); });
  }
}

// ───── 面の差し込み口
const sideMat = (k, map, color, rough = 0.6) => once('side-' + k, () => sleepy(phys({ map, color, roughness: rough, side: THREE.DoubleSide })));
const zoneRail = (x) => (x > -4 ? ['#d9a84e', '#6a3e26'] : x > -15.5 ? ['#f0c060', '#7a2f62'] : x > -26.8 ? ['#e8eef2', '#2f6a5a'] : x > -39.5 ? ['#f0d890', '#1c4a2c'] : x > -44 ? ['#c8d0f0', '#2a2c6a'] : ['#f0c468', '#5a3418']);

export default {
  ground: GROUND, dust: [0.06, -0.12, '#e8e0d0'],
  skirt: (w) => ({ table: 0.55, slide: 0.35, cloth: 0.9, parlor: 1.3, station: 2.2, tower: 0.8, court: 1.2, sweets: 1.4 })[w.cell.mat] ?? 0.7,
  floor: Object.fromEntries(['main', 'table', 'slide', 'cloth', 'parlor', 'station', 'tower', 'court', 'sweets'].map((k) => [k, ['#ffffff', '#ece8e2']])),
  trim: { color: '#e8b866', metalness: 0.85, roughness: 0.3 }, rail: { color: '#d9a84e', metalness: 0.8, roughness: 0.3 },
  mat(n) {
    if (n === 'horn') return once('mat-horn', () => sleepy(phys({ vertexColors: true, map: TEX.horn(), bumpMap: TEX.horn(), bumpScale: 2, metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide })));
    const map = (TEX[n] || TEX.table)();
    const o = { table: [0.5, 0.4], slide: [0.4, 0.6], cloth: [0.95, 0], parlor: [0.3, 0.8], station: [0.38, 0.7], tower: [0.85, 0], film: [0.25, 0.8], court: [0.3, 0.6], sweets: [0.35, 0.8] }[n] || [0.6, 0];
    if (n === 'station') return once('mat-station', () => sleepy(phys({ vertexColors: true, map, roughness: 0.14, clearcoat: 1, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.55 })));
    return once('mat-' + n, () => sleepy(phys({ vertexColors: true, map, bumpMap: map, bumpScale: 1.5, roughness: o[0], clearcoat: o[1], sheen: n === 'cloth' || n === 'tower' ? 0.6 : 0, sheenColor: lin(n === 'tower' ? '#8088ff' : '#ff90c0'), emissive: lin(n === 'film' ? '#4a3018' : '#000000'), side: n === 'film' ? THREE.DoubleSide : THREE.FrontSide })));
  },
  side(k) {
    if (k === 'horn') return sideMat('horn', TEX.horn(), '#b07820', 0.3);
    if (k === 'film') return sideMat('film', TEX.film(), '#886040', 0.4);
    if (k === 'station') return sideMat('grille', TEX.grille(), '#ffffff', 0.5);
    if (k === 'parlor') return sideMat('parlor', TEX.weave(), '#4f9a84', 0.35);
    if (k === 'cloth') return sideMat('cloth', TEX.weave(), '#8a3a78', 0.95);
    if (k === 'tower') return sideMat('tower', TEX.weave(), '#34387c', 0.9);
    if (k === 'slide') return sideMat('slide', TEX.grain(), '#d8a850', 0.4);
    return sideMat('wood', TEX.side(), '#ffffff', 0.45);
  },
  mover: (m, kit) => mover[m.skin]?.(m, kit) || null,
  check(c, i, kit) { // 通ると灯る蝋燭
    const g = new THREE.Group(), x = c.x + 0.24, z = c.z + 0.24;
    g.add(lone([['metal', put(rod(0.22, 0.26, 0.07, '#d9a84e'), [0, 0.035, 0]), put(ringG(0.12, 0.028, '#d9a84e', 16), [0.3, 0.07, 0], [Math.PI / 2, 0, 0])], ['matte', put(rod(0.09, 0.09, 0.52, '#f4ecd8'), [0, 0.33, 0])]]));
    const flame = fx(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.6) }))), glow = halo('#ffb050', 0.6, 0.85), pool = halo('#ffa040', 0.35, 1.3, true);
    flame.position.y = glow.position.y = 0.72; pool.position.set(0.4, 0.03, 0.4); g.add(flame, glow, pool); g.position.set(x, c.h, z);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; flame.visible = k > 0.02; flame.scale.set(k, k * (1.9 + 0.25 * Math.sin(t * 13 + i)), k); glow.scale.setScalar(k + 0.001); pool.scale.setScalar(k + 0.001); });
    return g;
  },
  goal(G, kit) { // 回る真鍮の円筒の端面
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const face = pic('drumface', 512, (c, s) => { c.clearRect(0, 0, s, s); const q = c.createRadialGradient(256, 256, 20, 256, 256, 250); q.addColorStop(0, '#fff0b8'); q.addColorStop(0.6, '#e0a840'); q.addColorStop(1, '#a87020'); c.fillStyle = q; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill(); c.strokeStyle = 'rgba(110,60,10,.7)'; c.lineWidth = 5; for (const k of [232, 190, 80]) { c.beginPath(); c.arc(256, 256, k, 0, TAU); c.stroke(); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.ellipse(256 + Math.cos(a) * 134, 256 + Math.sin(a) * 134, 46, 17, a, 0, TAU); c.stroke(); } c.fillStyle = '#fff8d8'; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; c.beginPath(); c.arc(256 + Math.cos(a) * 211, 256 + Math.sin(a) * 211, 9, 0, TAU); c.fill(); } });
    const d = new THREE.Mesh(new THREE.CircleGeometry(1.45, 56).rotateX(-Math.PI / 2), sleepy(phys({ map: face, metalness: 0.6, roughness: 0.28, clearcoat: 1, transparent: true, alphaTest: 0.5 }))); d.position.set(x, G.h + 0.02, z); d.receiveShadow = true;
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.06, 6, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.7) }))), glow = halo('#ffcf80', 0.25, 2.4, true);
    ring.position.set(x, G.h + 0.06, z); glow.position.set(x, G.h + 0.05, z); g.add(d, ring, glow);
    kit.anim.push((t, w) => { d.rotation.y = woke(w, 'box') * t * 0.9; ring.scale.setScalar(1 + 0.04 * Math.sin(t * 3)); });
    return g;
  },
  rails(list) {
    const B = batch();
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], [knob, post] = zoneRail(q.c[0]);
      const n = Math.max(1, Math.round(L / 1.1)), add = (kind, g) => B.add(kind, g.applyMatrix4(X));
      add('metal', put(rod(0.05, 0.05, L + 0.06, knob), [0, h - 0.04, 0], [0, 0, Math.PI / 2]));
      for (let i = 0; i <= n; i++) { const px = -L / 2 + i * L / n; add('gloss', put(rod(0.045, 0.065, h * 2, post), [px, 0, 0])); add('metal', put(orb(0.08, knob, 8, 6), [px, h + 0.02, 0])); }
    }
    const g = new THREE.Group(); B.flush(g); return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#4a382c'], [0.5, '#2e221a'], [1, '#160f0a']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = -6; i < 14; i++) { g.save(); g.translate(i * 180, 0); g.rotate(-0.5); g.fillRect(0, -200, 46, H * 1.6); g.restore(); }
    glow(W * 0.7, H * 0.16, W * 0.22, '230,190,130', 0.35, 0.6);
  },
  mood: (() => {
    const col = (...a) => a.map((c) => lin(c)), c = new THREE.Color();
    // 場所ごとの空気と灯り: もや、日の色、床の照り返し
    const AIR = [col('#4c3a2c', '#ffe6c4', '#3c2a1c'), col('#4a2a30', '#ffd0b0', '#4a2018'), col('#4a3618', '#ffe0a0', '#5a3808'), col('#1c4a44', '#d8fff0', '#10382c'), col('#2a2a1c', '#fff0d0', '#1c2410'), col('#141848', '#a8b4ff', '#10103a'), col('#4a3428', '#ffe4c0', '#3a2a1c')];
    const DUSK = col('#3a3438', '#d8c8d8', '#2c241c');
    const air = col('#4c3a2c', '#ffe6c4', '#3c2a1c'), want = col('#000000', '#000000', '#000000');
    return (t, w, { sun, fill, haze, bloom, ball, dt }) => {
      if (!w.done) done = 0;
      const k = Math.min(1, (dt || 0.016) * 2), p = ball.position;
      for (let i = 0; i < 7; i++) U.zone.value[i].w = i ? woke(w, NAMES[i]) : 0.7;
      const s = sunsetAt(w); U.sun.value = s; U.all.value = Math.max(woke(w, 'box') * 0.7, s);
      let best = 1e9, n = 0; PLACES.forEach(([x, z], i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; n = i; } });
      const lit = n ? 0.35 + 0.65 * woke(w, NAMES[n]) : 0.5;
      for (let i = 0; i < 3; i++) { want[i].copy(AIR[0][i]).lerp(AIR[n][i], lit).lerp(DUSK[i], s * 0.8); air[i].lerp(want[i], k); }
      haze.color.copy(air[0]); sun.color.copy(air[1]); fill.color.copy(air[1]); fill.groundColor.copy(air[2]); fill.intensity = n ? 0.55 : 1;
      sun.intensity = mix(2.3, n === 5 ? 1.8 : 3, lit) - s * 0.3; if (bloom) bloom.strength = 0.4;
    };
  })(),
  react(e, { burst, world }) {
    if (e.type === 'ding' && e.skin) { const b = world.ball; burst?.([b.x, b.y + 0.3, b.z], '#ffe0a0', 30); return false; }
    return false;
  },
  build(kit) {
    done = 0; U.all.value = 0; U.sun.value = 0; for (const z of U.zone.value) z.w = 0;
    room(kit); notes(kit);
    kit.anim.push(() => { kit.base.updateWorldMatrix(true, false); U.inv.value.copy(kit.base.matrixWorld).invert(); });
  },
};
