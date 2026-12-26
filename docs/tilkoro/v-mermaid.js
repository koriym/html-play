// 人魚姫の見た目。嵐の海面 → 沈む海 → 珊瑚の庭 → 海の王の城 → 魔女の渦 → 夜明けの海面。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, { EYE, DECK, SEA, sway } = window.KatamukiStages.find((s) => s.id === 'mermaid').sea;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => lin(a).lerp(lin(b), cl(t));
const U = { t: { value: 0 }, inv: { value: new THREE.Matrix4() }, ca: { value: 0 }, map: { value: null }, ball: { value: new THREE.Vector3() }, storm: { value: 1 }, dawn: { value: 0 }, deep: { value: 0 }, flash: { value: 0 }, bolt: { value: 0 }, asp: { value: 1.6 }, op: { value: 1 }, gold: { value: 0 }, rise: { value: 0 } };

// 水のゆらめき。継ぎ目のない網目の絵
function web(n = 256, cells = 7) {
  const r = rng(91), P = [], d = new Uint8Array(n * n * 4);
  for (let i = 0; i < cells * cells; i++) P.push([r(), r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * cells + 0.22 * Math.sin(y / n * TAU * 2), v = y / n * cells + 0.22 * Math.sin(x / n * TAU * 2), i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const c = P[((j + q + cells) % cells) * cells + (i + p + cells) % cells], e = Math.hypot(i + p + c[0] - u, j + q + c[1] - v);
      if (e < a) { b = a; a = e; } else if (e < b) b = e;
    }
    const k = 255 * Math.pow(cl(1 - (b - a) * 1.5), 3.2), o = (y * n + x) * 4; d[o] = d[o + 1] = d[o + 2] = k; d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// 材質に水のゆらめきを足す。turn・bend は頂点を動かす式、frag は色を足す式
function wet(m, { k = 1, glow = 0, head = '', turn = '', bend = '', frag = '' } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.t, uCa: U.ca, uMap: U.map, uInv: U.inv, uBall: U.ball });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vS; varying float vH; uniform float uT; uniform mat4 uInv; uniform vec3 uBall;\n${head}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${turn}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvH = position.y;\n${bend}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvS = (uInv * modelMatrix * wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vS; varying float vH; uniform float uT, uCa; uniform sampler2D uMap; uniform vec3 uBall;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${frag}
        { float bh = uBall.y - vS.y, bs = smoothstep(.80, .16, length(vS.xz - uBall.xz)) * smoothstep(1.7, .25, bh) * step(0., bh); diffuseColor.rgb *= 1. - .6 * bs; totalEmissiveRadiance *= 1. - .7 * bs;
          vec2 q = vS.xz * .12 + vS.y * vec2(.05, .03);
          float c = min(texture2D(uMap, q + uT * vec2(.020, .012)).r, texture2D(uMap, q * 1.27 - uT * vec2(.015, .021)).r);
          float up = smoothstep(-.1, .8, dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)));
          totalEmissiveRadiance += mix(mix(vec3(.30, .62, 1.35), vec3(.55, 1.15, .90), smoothstep(10.5, 17., vS.y)), vec3(1.45, 1.10, .55), smoothstep(20., 28., vS.y)) * (diffuseColor.rgb * 1.1 + .11) * c * up * (1. - .8 * bs) * (1. - smoothstep(28.4, 29., vS.y)) * mix(.45, 1., smoothstep(2., 13., vS.y)) * uCa * ${k.toFixed(2)};
          totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(2)}; }
        { float nz = smoothstep(26., 34., vS.z) * (1. - smoothstep(16., 23., vS.x)) * (1. - smoothstep(19., 26., vS.y)) * (1. - .75 * smoothstep(9.5, 11.2, vS.y));
          float ab = (1. - smoothstep(9., 20., length(vS.xz - vec2(31.5, 52.)))) * (1. - smoothstep(16., 24., vS.y));
          diffuseColor.rgb *= mix(vec3(1.), vec3(.34, .40, 1.20), nz) * mix(vec3(1.), vec3(.70, .42, 1.15), ab);
          float sp = smoothstep(.83 - .2 * ab, .99 - .1 * ab, texture2D(uMap, vS.xz * .31 + vS.y * .13).r) * smoothstep(.35, .85, sin(vS.x * 1.3) * sin(vS.z * 1.1 + vS.y)) * (nz + ab) * (1. - smoothstep(9.5, 11.2, vS.y));
          totalEmissiveRadiance += mix(vec3(.2, 1.5, 1.3), vec3(1.0, .5, 1.6), ab) * sp * (.65 + .35 * sin(uT * 1.7 + vS.x * 2.3 + vS.z * 1.7)); }`);
  };
  m.customProgramCacheKey = () => ['mm', k, glow, head, turn, bend, frag].join('|');
  return m;
}
const glowMat = (o, vs, fs, uniforms = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.t, uBall: U.ball, ...uniforms }, vertexShader: vs, fragmentShader: fs, ...o });
const fx = (o) => { o.traverse((q) => { q.userData.fx = true; q.castShadow = false; }); return o; };

// ---- 絵 ----
const PIC = {};
const pic = (k, size, draw, srgb) => (PIC[k] ||= canvasTex(size, draw, srgb));
const planks = () => pic('planks', 1024, (g, s) => {
  const r = rng(7), h = s / 8;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = `hsl(${22 + r() * 9} ${34 + r() * 10}% ${27 + r() * 11}%)`; g.fillRect(0, i * h, s, h);
    for (let q = 0; q < 46; q++) { g.strokeStyle = r() < 0.6 ? 'rgba(20,8,2,.16)' : 'rgba(255,220,170,.10)'; g.lineWidth = 1 + r() * 2; const y = (i + r()) * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 9 - 4, s * 0.7, y + r() * 9 - 4, s, y); g.stroke(); }
    g.fillStyle = 'rgba(8,3,1,.85)'; g.fillRect(0, i * h, s, 6); g.fillStyle = 'rgba(255,226,180,.22)'; g.fillRect(0, i * h + 6, s, 3);
    for (let x = i % 2; x < 8; x += 2) { const q = x * s / 8; g.fillStyle = 'rgba(8,3,1,.8)'; g.fillRect(q - 2, i * h, 4, h); g.fillStyle = '#d9c7a0'; for (const [a, b] of [[-12, 0.25], [-12, 0.75], [12, 0.25], [12, 0.75]]) { g.beginPath(); g.arc(q + a, (i + b) * h, 4, 0, 7); g.fill(); } }
  }
});
const shells = () => pic('shells', 1024, (g, s) => {
  const c = s / 4; g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * c, y = j * c; g.save(); g.beginPath(); g.rect(x, y, c, c); g.clip(); g.translate(x + c / 2, y + c * 0.93);
    for (let q = 6; q > 0; q--) { g.fillStyle = q % 2 ? '#fffaf4' : '#ecd9d2'; g.beginPath(); g.arc(0, 0, c * 0.14 * q, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(150,84,84,.42)'; g.lineWidth = 3; for (let a = 0; a <= 10; a++) { const t = Math.PI * (1 + a / 10); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * c, Math.sin(t) * c); g.stroke(); }
    g.restore(); g.strokeStyle = '#5a2328'; g.lineWidth = 16; g.strokeRect(x, y, c, c); g.strokeStyle = 'rgba(255,214,150,.8)'; g.lineWidth = 3; g.strokeRect(x + 11, y + 11, c - 22, c - 22);
  }
});
const sand = () => pic('sand', 1024, (g, s) => {
  const r = rng(23); g.fillStyle = '#f2efe8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 32; i++) for (const [o, c, w] of [[0, 'rgba(120,92,60,.30)', 8], [10, 'rgba(255,255,255,.75)', 8]]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    for (let x = 0; x <= s; x += 16) { const y = i * s / 32 + o + 12 * Math.sin(x / s * TAU * 2 + i * 0.5) + 6 * Math.sin(x / s * TAU * 5 + i); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,60,40,.35)' : 'rgba(255,255,255,.8)'; g.fillRect(r() * s, r() * s, 2 + r() * 2, 2 + r() * 2); }
  for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, q = 7 + r() * 12; g.save(); g.translate(x, y); g.rotate(r() * TAU); g.fillStyle = ['#ff9f8c', '#fff', '#e8b9d8', '#ffc98a'][i % 4]; g.strokeStyle = 'rgba(100,50,50,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, q * 0.7); g.arc(0, 0, q, Math.PI * 0.85, Math.PI * 2.15); g.closePath(); g.fill(); g.stroke(); for (let a = 0; a < 5; a++) { g.beginPath(); g.moveTo(0, q * 0.7); g.lineTo(Math.cos(Math.PI * (1.1 + a * 0.2)) * q, Math.sin(Math.PI * (1.1 + a * 0.2)) * q); g.stroke(); } g.restore(); }
});
const lace = () => pic('lace', 512, (g, s) => {
  const r = rng(5); g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.beginPath(); for (let y = 0; y <= s; y += 16) { const x = i * s / 8 + 14 * Math.sin(y / s * TAU + i * 1.3); y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, q = 3 + r() * 16; g.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.45})`; g.lineWidth = 1.5 + r() * 2.5; for (const [a, b] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { g.beginPath(); g.ellipse(x + a, y + b, q * 1.6, q, 0, 0, 7); g.stroke(); } }
});
const polyp = () => pic('polyp', 512, (g, s) => {
  const r = rng(12); g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(130,20,40,.28)'; g.fillRect(i * s / 8, 0, 9, s); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(i * s / 8 + 9, 0, 6, s); }
  for (let i = 0; i < 420; i++) { const x = r() * s, y = r() * s, q = 3 + r() * 5; g.fillStyle = 'rgba(150,30,50,.45)'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(x, y, q * 0.45, 0, 7); g.fill(); }
});
const tower = (lit) => pic('tower' + lit, 512, (g, s) => {
  const r = rng(44); g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, s, s);
  if (!lit) for (let i = 0; i < 420; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(120,30,50,.28)' : 'rgba(255,240,225,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(r() * s, r() * s, 6 + r() * 15, 0, Math.PI); g.stroke(); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = (i + 0.5) * s / 4, y = (j + 0.55) * s / 4, w = 21, h = 42, arch = (k) => { g.beginPath(); g.moveTo(x - w * k, y + h * k); g.lineTo(x - w * k, y - h * 0.2); g.quadraticCurveTo(x - w * k, y - h * 0.8 * k, x, y - h * 1.25 * k); g.quadraticCurveTo(x + w * k, y - h * 0.8 * k, x + w * k, y - h * 0.2); g.lineTo(x + w * k, y + h * k); g.closePath(); };
    if (!lit) { g.fillStyle = '#ffe9d2'; arch(1.3); g.fill(); g.fillStyle = '#7a3a1a'; } else g.fillStyle = (i * 3 + j) % 5 ? '#ffb04a' : '#5a2a10';
    arch(1); g.fill(); g.strokeStyle = lit ? '#000' : '#ffe9d2'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - h * 1.2); g.lineTo(x, y + h); g.moveTo(x - w, y); g.lineTo(x + w, y); g.stroke();
  }
});

// 城の床。真珠の扇の敷石と、燐光の象眼
const nacreTile = () => pic('nacreTile', 1024, (g, s) => {
  const c = s / 4, r = rng(31); g.fillStyle = '#e6e6ee'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * c, y = j * c; g.save(); g.beginPath(); g.rect(x, y, c, c); g.clip();
    for (let q = 0; q < 4; q++) for (let p = -1; p < 4; p++) { const a = x + (p + (q % 2 ? 0.5 : 0)) * c / 3 + c / 6, b = y + q * c / 4 + c / 12; for (const [k, f] of [[1, '#8f8fa8'], [0.9, `hsl(${200 + r() * 130} 45% ${82 + r() * 14}%)`], [0.55, '#c9c8da'], [0.45, '#f4f2fa']]) { g.fillStyle = f; g.beginPath(); g.arc(a, b, c / 6.2 * k, 0, Math.PI); g.fill(); } }
    g.restore(); g.strokeStyle = '#3a2c50'; g.lineWidth = 16; g.strokeRect(x, y, c, c); g.strokeStyle = '#ffe2a0'; g.lineWidth = 5; g.strokeRect(x + 13, y + 13, c - 26, c - 26);
  }
});
const phos = () => pic('phos', 1024, (g, s) => {
  const c = s / 4; g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.save(); g.translate((i + 0.5) * c, (j + 0.5) * c);
    if ((i + j) % 2) { g.strokeStyle = '#8ff'; g.lineWidth = 6; for (let a = 0; a < 3; a++) { g.beginPath(); for (let q = 0; q <= 40; q++) { const th = q / 40 * 4.4 + a * TAU / 3, rr = 8 + q * c * 0.0078; q ? g.lineTo(Math.cos(th) * rr, Math.sin(th) * rr) : g.moveTo(Math.cos(th) * rr, Math.sin(th) * rr); } g.stroke(); } }
    else { g.fillStyle = '#6cf'; for (let a = 0; a < 8; a++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(c * 0.19, 0, c * 0.11, c * 0.028, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); }
    g.restore();
  }
});
const leaf = () => pic('leaf', 256, (g, s) => {
  const q = g.createLinearGradient(0, s, 0, 0); q.addColorStop(0, '#565666'); q.addColorStop(0.45, '#b8c0b0'); q.addColorStop(1, '#ffffe8'); g.fillStyle = q; g.fillRect(0, 0, s, s);
  g.lineCap = 'round'; g.strokeStyle = 'rgba(20,30,40,.35)'; g.lineWidth = 7; for (let i = 0; i < 14; i++) { const y = s - i * s / 13; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(s / 2, y); g.quadraticCurveTo(s / 2 + d * s * 0.2, y - 8, s / 2 + d * s * 0.46, y - 34); g.stroke(); } }
  g.strokeStyle = '#ffffd0'; g.lineWidth = 16; g.beginPath(); g.moveTo(s / 2, s); g.lineTo(s / 2, 0); g.stroke();
  g.fillStyle = 'rgba(255,255,230,.75)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i % 2 ? 0.1 : 0.9) * s, i * s / 26, 6, 0, 7); g.fill(); }
});

const garden = () => pic('garden', 1024, (g, s) => {
  const r = rng(57), c = s / 4; g.fillStyle = '#f7eef2'; g.fillRect(0, 0, s, s);
  const HUE = ['#f4c4d8', '#fff6ee', '#cdc2f2', '#fdf0dc', '#bfe4ee', '#fffaf6'];
  for (let i = -1; i <= 4; i++) for (let j = -1; j <= 4; j++) {
    const x = (i + (j & 1) * 0.5) * c, y = j * c + c * 0.62;
    for (let q = 9; q > 0; q--) { g.fillStyle = HUE[(q + ((i + 4) % 4) + j * 2 + 8) % 6]; g.beginPath(); g.arc(x, y, q * c * 0.066, Math.PI, TAU); g.lineTo(x, y + c * 0.12); g.fill(); }
    g.strokeStyle = 'rgba(150,100,160,.3)'; g.lineWidth = 4; for (let k = 1; k < 8; k++) { const a = Math.PI + k * Math.PI / 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * c * 0.56, y + Math.sin(a) * c * 0.56); g.stroke(); }
  }
  for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, q = 9 + r() * 9, h = g.createRadialGradient(x - q * 0.3, y - q * 0.3, 1, x, y, q); h.addColorStop(0, '#ffffff'); h.addColorStop(1, '#c8a8c8'); g.fillStyle = h; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
});
const RIM = `{ float ed = min(min(vS.x - 10., 20. - vS.x), min(vS.z - 20., 29. - vS.z)); diffuseColor.rgb *= mix(vec3(.20, .17, .42), vec3(1.), smoothstep(.55, 1.25, ed)); }`;

// 高い所の同じ床は、朝の薔薇色の真珠になる
const DAY = `{ float dy = step(25., vS.y); totalEmissiveRadiance *= 1. - dy; float tl = texture2D(map, vMapUv).g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.98, .60, .46) * tl * (.86 + .14 * mod(floor(vS.x) + floor(vS.z), 2.)), dy); totalEmissiveRadiance += vec3(.16, .07, .03) * tl * dy; }`;

// ---- 床と裏側の材質 ----
// 装置の座標で引く 1 マスの格子
const GRID = (k, w = 0.03) => `{ vec2 gq = .5 - abs(fract(vS.xz) - .5), gw = fwidth(vS.xz) + ${w.toFixed(3)}; float gl = 1. - min(smoothstep(gw.x * .5, gw.x * 1.3, gq.x), smoothstep(gw.y * .5, gw.y * 1.3, gq.y)); diffuseColor.rgb *= 1. - ${k.toFixed(2)} * gl; }`;
const CLIFF = 'texture2D(uMap, vec2((vS.x - vS.z) * .09, vS.y * .16)).r * .55 + texture2D(uMap, vec2((vS.x - vS.z) * .31 + .2, vS.y * .43)).r * .3';
const ROCKY = `diffuseColor.rgb *= .6 + ${CLIFF};`;
const SLOPE = `{ float fl = smoothstep(.80, .97, dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz))); diffuseColor.rgb = mix(vColor.rgb * (.5 + ${CLIFF}), mix(vColor.rgb * .9, diffuseColor.rgb, .55), fl); }`;
const P = (o) => phys({ vertexColors: true, roughness: 0.5, ...o });
const SWIRL = `float wr = length(vS.xz - vec2(31.5, 52.)), wa = atan(vS.z - 52., vS.x - 31.5), wl = log(wr + .35);
  float w1 = smoothstep(.55, 1., sin(wa * 5. - wl * 7. - uT * 3.4)), w2 = smoothstep(.8, 1., sin(wa * 9. - wl * 12. - uT * 5.2)), w3 = smoothstep(.90, 1., cos(vS.y * 12.566));
  totalEmissiveRadiance += mix(vec3(.55, 1., .85), vec3(.10, .55, .62), smoothstep(.6, 6., wr)) * (w1 * .42 + w2 * .55) + vec3(.35, .30, .75) * w3 * .32;`;
const SURF = `{ float wa = sin(vS.x * 1.3 + vS.z * .7 - uT * 2.6 + sin(vS.z * 1.9) * 1.4), wb = sin(vS.x * .6 - vS.z * 2.1 - uT * 1.7 + sin(vS.x * 2.3)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.01, .07, .22), smoothstep(-.6, 1.8, wa + wb) * .7); float fo = smoothstep(.95, 1., sin(wa * 3.1 + wb * 2.3 + vS.z * 3.)) * smoothstep(-.4, .6, sin(vS.x * 2.7 + vS.z * 1.3 - uT * 3.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .96, 1.), fo * .8); totalEmissiveRadiance += vec3(.10, .22, .26) * fo; }`;
const SKIN = {
  main: () => wet(P({ map: nacreTile(), emissiveMap: phos(), emissive: '#3fd8ff', emissiveIntensity: 0.55, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2, iridescence: 0.35 }), { k: 0.9, frag: DAY }),
  petal: () => wet(P({ map: nacreTile(), emissiveMap: phos(), emissive: '#c48cff', emissiveIntensity: 0.4, roughness: 0.34, clearcoat: 0.5 }), { k: 0.9 }),
  lawn: () => wet(P({ map: garden(), roughness: 0.24, clearcoat: 1, iridescence: 0.9, iridescenceIOR: 1.45 }), { k: 0.9, frag: RIM }),
  deck: () => P({ map: planks(), roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.18, emissive: '#6a5848', emissiveMap: planks(), emissiveIntensity: 0.5 }),
  mast: () => P({ map: planks(), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  wave: () => wet(P({ roughness: 0.24, clearcoat: 0.6, emissive: '#e6fff4', emissiveMap: lace(), emissiveIntensity: 0.3 }), { k: 0, frag: SURF }),
  dawn: () => wet(P({ map: nacreTile(), roughness: 0.28, clearcoat: 0.8, iridescence: 0.6, emissive: '#fff0cf', emissiveMap: lace(), emissiveIntensity: 0.42 }), { k: 0, frag: GRID(0.2) }),
  anemone: () => wet(P({ map: polyp(), roughness: 0.4, clearcoat: 0.5, sheen: 1, sheenColor: lin('#ffd0c0') })),
  coral: () => wet(P({ map: polyp(), roughness: 0.55, clearcoat: 0.3 }), { k: 1.1, frag: GRID(0.4) }),
  slide: () => wet(P({ map: shells(), roughness: 0.22, clearcoat: 1, iridescence: 0.8, iridescenceIOR: 1.5, metalness: 0.1 }), { frag: GRID(0.35) }),
  whirl: () => wet(P({ roughness: 0.2, clearcoat: 0.8 }), { k: 0.5, frag: SWIRL }),
};
const SIDE = { deck: '#4a2c1c', mast: '#5a3a22', wave: '#0f6f74', dawn: '#b0587a', anemone: '#a03058', coral: '#7a4a18', slide: '#3a2c78', whirl: '#0c2c4c', main: '#2c2c6a', petal: '#3e2a6c', lawn: '#3a3270' };
// 壁にも水面からの光の網を這わせ、燐光の苔を散らす
const WALLNET = `{ vec2 wq = vec2((vS.x - vS.z) * .13, vS.y * .15); float wc = min(texture2D(uMap, wq + uT * vec2(.018, -.026)).r, texture2D(uMap, wq * 1.31 - uT * vec2(.022, .014)).r);
  totalEmissiveRadiance += mix(vec3(.22, .55, 1.), vec3(.95, 1., .62), smoothstep(10., 27., vS.y)) * wc * uCa * .75 * (1. - smoothstep(28.4, 29., vS.y));
  float sp = smoothstep(.80, .98, texture2D(uMap, vec2((vS.x - vS.z) * .47, vS.y * .53)).r) * smoothstep(.3, .9, sin((vS.x - vS.z) * 1.7) * sin(vS.y * 2.1 + vS.x)) * (1. - smoothstep(12., 16., vS.y));
  totalEmissiveRadiance += vec3(.25, 1.6, 1.4) * sp * (.6 + .4 * sin(uT * 1.6 + vS.x * 2. + vS.z)) * step(.01, uCa); }`;

// ---- 形の道具 ----
const UP = new THREE.Vector3(0, 1, 0), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const dye = (g, c) => { const q = lin(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const join = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = shade(new THREE.Mesh(g, m)); o.position.set(x, y, z); return o; };
const DUM = new THREE.Object3D(), LATHE = (l, n) => new THREE.LatheGeometry(l.map(([x, y]) => new THREE.Vector2(x, y)), n);
function many(geo, mat, list, cast = true) { // [x,y,z, rx,ry,rz, sx,sy,sz, 色]
  const q = geo.parameters;
  if (geo.type === 'SphereGeometry' && list.length > 8 && q.widthSegments > 10) { geo.computeBoundingSphere(); const b = geo.boundingSphere; if (b.center.length() < 0.01 && Math.abs(b.radius - q.radius) < 0.01) geo = new THREE.SphereGeometry(q.radius, 10, 7, q.phiStart, q.phiLength, q.thetaStart, q.thetaLength); }
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((a, i) => { const s = a[6] ?? 1; DUM.position.set(a[0], a[1], a[2]); DUM.rotation.set(a[3] || 0, a[4] || 0, a[5] || 0); DUM.scale.set(s, a[7] ?? s, a[8] ?? s); DUM.updateMatrix(); m.setMatrixAt(i, DUM.matrix); if (a[9]) m.setColorAt(i, lin(a[9])); });
  m.castShadow = cast && list.length < 40; m.receiveShadow = true; return m;
}
// 広くまく物は区画ごとに分け、画面の外の区画を描かせない
function spread(geo, mat, list, cast = true) {
  const cells = new Map(), g = new THREE.Group();
  for (const a of list) { const k = Math.floor(a[0] / 12) + ',' + Math.floor(a[2] / 12); (cells.get(k) || cells.set(k, []).get(k)).push(a); }
  for (const l of cells.values()) { const m = many(geo, mat, l, cast); m.castShadow = cast && list.length < 40; g.add(m); }
  return g;
}
const tube = (pts, r, seg = 24, rad = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, rad);
function limb(a, b, r0, r1, n = 6) { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l))); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; }
function bush(seed, depth, len, rad, flat = 1, wide = 1.4) { // 枝珊瑚
  const r = rng(seed), out = [];
  const grow = (p, d, l, q, n) => {
    const e = p.clone().addScaledVector(d, l); out.push(limb(p, e, q, q * 0.78, n > 1 ? 4 : 3));
    if (!n) { const tip = new THREE.TetrahedronGeometry(q * 1.25); tip.setIndex([...Array(tip.attributes.position.count).keys()]); out.push(T(tip, e.x, e.y, e.z)); return; }
    for (let i = 0; i < (n > 2 ? 3 : 2); i++) grow(e, V3((r() - 0.5) * wide, 0.5 + r() * 0.6, (r() - 0.5) * wide * flat).addScaledVector(d, 0.5).normalize(), l * (0.7 + r() * 0.2), q * 0.76, n - 1);
  };
  grow(V3(0, 0, 0), UP, len, rad, depth); return join(out);
}
function brain() { const g = new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, 1.8), p = g.attributes.position, v = V3(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.05 * Math.sin(v.x * 11 + 3 * Math.sin(v.z * 7)) * Math.cos(v.z * 9 + 2 * Math.sin(v.y * 8)); p.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k); } g.computeVertexNormals(); return g; }
const tubes = (seed) => { const r = rng(seed), l = []; for (let i = 0; i < 7; i++) { const h = 0.7 + r() * 1.3, a = i * 0.9, q = i ? 0.34 : 0; l.push(T(new THREE.LatheGeometry([[0.1, 0], [0.13, h * 0.5], [0.2, h], [0.16, h + 0.02], [0.1, h * 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 7), Math.cos(a) * q, 0, Math.sin(a) * q, (r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4)); } return join(l); };
function scallop(r, h) { const g = new THREE.SphereGeometry(r, 56, 12, 0, TAU, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), q = Math.hypot(x, z) / r, k = 1 + 0.045 * Math.cos(a * 14) * q; p.setXYZ(i, x * k, p.getY(i) / r * h * (1 + 0.09 * Math.cos(a * 14) * q), z * k); } g.computeVertexNormals(); return g; }
const BEND = (k, f = 1.5) => `float ph = 0.;\n#ifdef USE_INSTANCING\nph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;\n#endif\ntransformed.x += (sin(uT * ${f.toFixed(2)} + ph + position.y * 2.) + .35) * position.y * position.y * ${k.toFixed(3)}; transformed.z += cos(uT * ${(f * 0.8).toFixed(2)} + ph * 1.3 + position.y * 1.7) * position.y * position.y * ${k.toFixed(3)};`;
// 泡・くらげ・空の娘に使う、ふちの光る膜
const VEIL = `varying vec3 vN, vV, vP; varying float vK; uniform float uT; uniform vec3 uBall; attribute float aK; %H
  void main() { vec3 p = position, n = normal; float ph = 0.;\n#ifdef USE_INSTANCING\nph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;\n#endif
  vP = p; vK = ph; %B
  vec4 q = vec4(p, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q; n = mat3(instanceMatrix) * n;\n#endif
  vec4 mv = modelViewMatrix * q; vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const veil = (body, frag, head = '', o = {}, uniforms = {}) => glowMat(o, VEIL.replace('attribute float aK; %H', head).replace('%B', body), `varying vec3 vN, vV, vP; varying float vK; uniform float uT; ${Object.keys(uniforms).map((k) => `uniform float ${k};`).join('')} void main() { float f = max(0., 1. - abs(dot(normalize(vN), normalize(vV)))); vec4 c = vec4(0.); ${frag} gl_FragColor = c; }`, uniforms);
const bubbleMat = (k = 1) => veil('', `float s = pow(max(dot(normalize(vN), normalize(vec3(-.4, .75, .5))), 0.), 40.); c = vec4(mix(vec3(.55, 1., .95), vec3(1., .75, .9), f * f) * (pow(f, 2.6) * 1.1 + s * 2.4 + .05) * ${k.toFixed(2)}, 1.);`, '', { side: THREE.FrontSide });

// ---- 場所 ----
const BRIDGE = [[27.5, 12.32, 16.9], [27.3, 12.1, 19.4], [25.6, 11.5, 22], [22.6, 10.9, 23.6], [19.8, 10.2, 23.7], [18.3, 9.86, 23.6]], SLIDE = [[15.6, 11.36, 46], [17.6, 11.05, 46], [20.2, 9.3, 46], [23, 6.9, 45.9], [25.8, 5.2, 45.7], [28.6, 4.45, 45.6]];
const onLine = (l, x, z) => { let d = 99, y = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dz = b[2] - a[2], t = cl(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)), e = Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z); if (e < d) { d = e; y = mix(a[1], b[1], t); } } return [d, y]; };
function pathY(x, z, g = 0) { // 玉の道の高さ。道でなければ -99
  let y = -99; const on = (v) => { y = y < -50 ? v : Math.min(y, v); };
  if (Math.hypot(x - 27.5, z - 14) < 3.9 + g) on(12.4); if (Math.hypot(x - EYE[0], z - EYE[1]) < 7.6 + g) on(1.6);
  for (const l of [BRIDGE, SLIDE]) { const [d, q] = onLine(l, x, z); if (d < 1.5 + g) on(q); }
  for (const [a, b, c, d, q] of [[10, 19, 20, 28, 9.5], [8, 14.6, 28, 32, 9.4], [6, 12, 32, 35, 13], [7, 11, 35, 40, 11.4], [3, 16, 40, 48, 11.4]]) if (x > a - g && x < b + g && z > c - g && z < d + g) on(q);
  return y;
}
const clear = (x, z, top, g) => { if (pathY(x, z, g) > -50) return false; for (let d = 0.6; d < 14; d += 0.7) { const y = pathY(x - d, z - d, g * 0.5); if (y > -50 && top > y + 0.98 * d - 0.5) return false; } return true; };
const box01 = (x, z, a, b, c, d, f) => 1 - sm(0, f, Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d)));
function land(x, z) {
  let h = 3 + 1.1 * Math.sin(x * 0.31 + 1.3 * Math.sin(z * 0.23)) + 0.9 * Math.sin(z * 0.37 + x * 0.11) + 0.35 * Math.sin(x * 1.1 + z * 0.7) + 0.25 * Math.sin(z * 1.3 - x * 0.6);
  h += 5.5 * sm(3, -9, x) + 4 * sm(12, -4, z) + 2.4 * sm(24, 17, x) * sm(8, 16, z) * sm(34, 28, z);
  h = mix(h, -1.8, sm(13.5, 8.6, Math.hypot(x - EYE[0], z - EYE[1])));
  for (const [a, b, c, d, q, f] of [[25.4, 29.6, 12, 16, 10.9, 5], [10, 19, 20, 28, 8.5, 4.5], [3, 16, 32, 48, 10.3, 3], [20, 31, 44, 48, 1.4, 2.5]]) h = mix(h, q, box01(x, z, a, b, c, d, f));
  return h;
}
const FISH_HEAD = 'attribute vec4 aF; attribute float aS;';
const FISH_TURN = `float fa = aF.x + uT * aF.w, fr = aF.y + .5 * sin(uT * .7 + aF.x * 3.); vec2 fd = vec2(-sin(fa), cos(fa)) * sign(aF.w);
  objectNormal = vec3(objectNormal.x * fd.x - objectNormal.z * fd.y, objectNormal.y, objectNormal.x * fd.y + objectNormal.z * fd.x);`;
const FISH_BEND = `{ vec3 fp = position * aS; fp.z += sin(position.x * 4. - uT * 10. + aF.x * 9.) * .12 * aS;
  transformed = vec3(cos(fa) * fr + fp.x * fd.x - fp.z * fd.y, aF.z + .5 * sin(uT * .5 + aF.x * 5.) + fp.y, sin(fa) * fr + fp.x * fd.y + fp.z * fd.x); }`;
const fishGeo = () => { const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([-0.8, 0, 0, -1.35, 0.42, 0, -1.15, 0, 0, -0.8, 0, 0, -1.15, 0, 0, -1.35, -0.42, 0, 0.1, 0.36, 0, -0.5, 0.3, 0, -0.45, 0.62, 0], 3)); tail.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(18).fill(0), 2)); tail.computeVertexNormals(); return join([T(new THREE.SphereGeometry(1, 5, 4), 0, 0, 0, 0, 0, 0, 0.95, 0.42, 0.2), tail]); };
function school(at, n, r0, r1, y0, y1, speed, size, colors, mat, seed) { // 向きは +x の魚が、中心のまわりを回る
  const r = rng(seed), g = fishGeo(), F = [], S = [], m = new THREE.InstancedMesh(g, mat, n);
  for (let i = 0; i < n; i++) { F.push(r() * TAU, mix(r0, r1, r()), mix(y0, y1, r()), speed * (0.75 + r() * 0.5)); S.push(size * (0.7 + r() * 0.6)); m.setMatrixAt(i, DUM.matrix.identity()); m.setColorAt(i, lin(colors[(r() * colors.length) | 0])); }
  g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(F), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(S), 1));
  m.position.set(...at); m.frustumCulled = false; m.userData.fx = true; return m;
}
function risers(n, rad, h, size, speed, seed, k = 1) { // のぼる泡
  const r = rng(seed), g = new THREE.SphereGeometry(1, 5, 3), B = [], m = new THREE.InstancedMesh(g, veil(`float by = fract(aB.y + uT * ${(speed / h).toFixed(4)}); p = position * aB.w * (.6 + .4 * by) + vec3(aB.x + .16 * sin(uT * 2. + aB.y * 40.), by * ${h.toFixed(2)}, aB.z + .16 * cos(uT * 1.7 + aB.y * 60.));`, `float s = pow(max(dot(normalize(vN), normalize(vec3(-.4, .75, .5))), 0.), 40.); c = vec4(mix(vec3(.6, 1., .95), vec3(1., .8, .92), f * f) * (pow(f, 2.4) * 1.0 + s * 2.4 + .05) * ${k.toFixed(2)}, 1.);`, 'attribute vec4 aB;', { side: THREE.FrontSide }), n);
  for (let i = 0; i < n; i++) { const a = r() * TAU, q = rad * Math.sqrt(r()); B.push(Math.cos(a) * q, r(), Math.sin(a) * q, size * (0.35 + r() * r() * 1.4)); m.setMatrixAt(i, DUM.matrix.identity()); }
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); m.frustumCulled = false; return fx(m);
}
// frag の中の e は面の向き（正面 1、左右のふち 0）
const shaftMat = (col, frag) => glowMat({}, 'varying vec2 vU; varying vec3 vL, vN, vV; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); vU = uv; vL = position; vN = normalMatrix * normal; vV = m.xyz; gl_Position = projectionMatrix * m; }', `varying vec2 vU; varying vec3 vL, vN, vV; uniform float uT; void main() { float k = 0., e = abs(dot(normalize(vN), normalize(vV))); ${frag} gl_FragColor = vec4(vec3(${col}) * k, 1.); }`);
const wetC = (o, w) => wet(phys({ vertexColors: true, roughness: 0.45, clearcoat: 0.4, ...o }), w);
const pearl = () => phys({ color: '#fff4ee', emissive: '#ffd9cc', emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6 });
const LIVE = { rise: 0 };

// ---- 仕掛け ----
function clam(m, { anim }) {
  const g = new THREE.Group(), bed = wet(phys({ color: '#8a86c8', roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide })), nacre = wet(phys({ color: '#ffe6e0', roughness: 0.14, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.5, side: THREE.DoubleSide })), coat = wet(phys({ color: '#ff8a78', roughness: 0.4, clearcoat: 0.5, side: THREE.DoubleSide }));
  g.add(mesh(T(scallop(1.62, 0.8), 0, 0, 0, Math.PI), coat, 0, 0.34)); const floor = mesh(new THREE.CylinderGeometry(1.44, 1.2, 0.1, 40), bed, 0, -0.05); g.add(floor);
  const lid = new THREE.Group(), a = mesh(T(scallop(1.62, 0.7), 1.62, 0, 0), coat), b = mesh(T(scallop(1.52, 0.6), 1.62, 0, 0), nacre); lid.add(a, b); lid.position.set(-1.56, 0.36, 0); g.add(lid);
  for (const z of [-0.95, 0.95]) g.add(mesh(new THREE.SphereGeometry(0.2, 18, 12), pearl(), -1.05, 0.2, z));
  const trail = risers(46, 1.1, 4.2, 0.13, 2.2, 8); trail.position.y = -4.3; g.add(trail);
  let open = 1.9; anim.push((t) => { g.position.set(m.px, m.py, m.pz); open += ((m.going ? 1.02 : 1.86 + 0.07 * Math.sin(t * 1.3)) - open) * 0.06; lid.rotation.z = open; }); return g;
}
function puffer(m, { anim }) {
  const l = [], sk = new THREE.SphereGeometry(0.5, 26, 18), p = sk.attributes.position, n = p.count, c = new Float32Array(n * 3), A = lin('#ffb03a'), B = lin('#fff4dc'), D = lin('#c4552a');
  for (let i = 0; i < n; i++) { const y = p.getY(i) * 2, q = B.clone().lerp(A, sm(-0.25, 0.25, y)); if (y > 0.1 && Math.sin(p.getX(i) * 17) * Math.sin(p.getZ(i) * 17 + p.getY(i) * 9) > 0.45) q.lerp(D, 0.8); c.set([q.r, q.g, q.b], i * 3); }
  sk.setAttribute('color', new THREE.BufferAttribute(c, 3)); l.push(sk);
  for (let i = 0; i < 64; i++) { const y = 1 - 2 * (i + 0.5) / 64, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = V3(Math.cos(a) * q, y, Math.sin(a) * q); if (d.x > 0.8) continue; l.push(dye(limb(d.clone().multiplyScalar(0.47), d.clone().multiplyScalar(0.66), 0.035, 0.002, 5), y > 0 ? '#fff0c4' : '#ffffff')); }
  for (const z of [-0.23, 0.23]) l.push(dye(T(new THREE.SphereGeometry(0.115, 14, 10), 0.38, 0.17, z), '#ffffff'), dye(T(new THREE.SphereGeometry(0.066, 10, 8), 0.465, 0.19, z * 1.12), '#0c1420'), dye(T(new THREE.SphereGeometry(0.17, 10, 6), -0.05, 0.02, z * 2.35, 0, 0, 0.4, 0.9, 0.55, 0.25), '#ff7f50'));
  l.push(dye(T(new THREE.TorusGeometry(0.075, 0.032, 8, 14), 0.5, -0.05, 0, 0, Math.PI / 2), '#e2603c'), dye(T(new THREE.ConeGeometry(0.24, 0.36, 8), -0.62, 0, 0, 0, 0, -Math.PI / 2, 1, 1, 0.25), '#ff7f50'));
  const g = new THREE.Group(), o = mesh(join(l), wetC({ roughness: 0.35, clearcoat: 0.8 })); g.add(o); o.position.y = 0.46;
  anim.push((t, w) => { const h = m.hit ? Math.max(0, 1 - (w.t - m.hit) * 1.6) : 0, b = w.ball; g.position.set(m.px, m.py + 0.05 + 0.05 * Math.sin(t * 2 + m.px), m.pz); g.scale.setScalar(1 + 0.32 * h + 0.03 * Math.sin(t * 2.4)); const d = Math.atan2(-(b.z - m.pz), b.x - m.px) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * 0.05; }); return g;
}
function seahorse(m, { anim }) {
  const l = [], C = new THREE.CatmullRomCurve3([[0.1, 0.12, 0], [0.24, 0.03, 0], [0.32, 0.16, 0], [0.18, 0.3, 0], [-0.02, 0.48, 0], [-0.08, 0.8, 0], [0.04, 1.1, 0], [0.08, 1.32, 0]].map((p) => V3(...p)));
  for (let i = 0; i <= 34; i++) { const t = i / 34, p = C.getPoint(t), r = 0.045 + 0.2 * Math.exp(-(((t - 0.66) / 0.17) ** 2)) + 0.05 * t; l.push(dye(T(new THREE.SphereGeometry(r, 12, 8), p.x, p.y, p.z, 0, 0, 0, 1, 0.7, 0.8), i % 2 ? '#ffcf6a' : '#f08a3a')); }
  l.push(dye(T(new THREE.SphereGeometry(0.17, 14, 10), 0.14, 1.42, 0), '#ffcf6a'), dye(limb(V3(0.2, 1.4, 0), V3(0.5, 1.3, 0), 0.07, 0.05, 8), '#f5a94e'), dye(T(new THREE.SphereGeometry(0.062, 8, 6), 0.5, 1.3, 0), '#f08a3a'));
  for (const z of [-0.13, 0.13]) l.push(dye(T(new THREE.SphereGeometry(0.05, 8, 6), 0.2, 1.47, z), '#0c1420'));
  for (let i = 0; i < 5; i++) l.push(dye(T(new THREE.ConeGeometry(0.035, 0.2, 5), 0.1 + 0.07 * Math.cos(i * 1.26), 1.62, 0.07 * Math.sin(i * 1.26)), '#fff2c0'));
  l.push(dye(T(new THREE.CircleGeometry(0.24, 10, -1.2, 2.4), -0.22, 0.86, 0, 0, Math.PI), '#ffe2a6'), dye(limb(V3(0.36, 0.05, 0.26), V3(0.36, 1.85, 0.26), 0.025, 0.025, 6), '#ffd76a')); for (const x of [-0.12, 0, 0.12]) l.push(dye(limb(V3(0.36 + x, 1.78, 0.26), V3(0.36 + x, 2.06, 0.26), 0.022, 0.003, 5), '#ffd76a')); l.push(dye(limb(V3(0.23, 1.79, 0.26), V3(0.49, 1.79, 0.26), 0.02, 0.02, 5), '#ffd76a'));
  const o = mesh(join(l), wetC({ roughness: 0.28, metalness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide })); o.scale.setScalar(1.12); const g = new THREE.Group(); g.add(o);
  anim.push((t) => { g.position.set(m.px, m.py + 0.04 * Math.sin(t * 3), m.pz); o.rotation.set(0, 0.2 * Math.sin(t * 1.4), 0.07 * Math.sin(t * 2.1)); }); return g;
}
function mosaic(m, { anim }) {
  const map = pic('mosaic', 1024, (g, s) => {
    const c = s / 2, col = ['#f6e6d4', '#7a5ac8', '#f6e6d4', '#1f8f9a']; g.fillStyle = '#141c48'; g.fillRect(0, 0, s, s);
    const tile = (r0, r1, n, f) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 0.9) / n * TAU; g.fillStyle = f(i); g.beginPath(); g.arc(c, c, r1 * c, a, b); g.arc(c, c, r0 * c, b, a, true); g.closePath(); g.fill(); } };
    tile(0.93, 0.99, 48, (i) => (i % 2 ? '#e7b24a' : '#fff0cc')); for (let q = 0; q < 6; q++) tile(0.40 + q * 0.085, 0.475 + q * 0.085, 40, (i) => { const k = Math.abs((i % 10) - 4.5); return k < 5 - q * 0.8 ? col[1 + (Math.floor(i / 10) % 2) * 2] : '#fbeede'; });
    tile(0.29, 0.385, 24, (i) => (i % 2 ? '#e7b24a' : '#fbeede')); g.save(); g.translate(c, c); g.fillStyle = '#ffd98a'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.11 : 0.27) * c, a = i / 10 * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#a5483a'; g.lineWidth = 6; g.stroke(); g.restore();
  });
  const g = new THREE.Group(), top = wet(phys({ map, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12 })), rim = phys({ color: '#e7b24a', metalness: 0.9, roughness: 0.25 }), o = mesh(new THREE.CylinderGeometry(m.r, m.r, 0.36, 64), [rim, top, rim]); o.position.y = -0.18; g.add(o);
  anim.push(() => { g.position.set(m.px ?? m.x, m.y ?? m.py, m.pz ?? m.z); g.rotation.y = m.yaw || 0; }); return g;
}

// ---- 嵐の船 ----
function shipwreck(kit) {
  const { anim } = kit, g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.position.set(-6, 0, -2.2);
  const wood = phys({ map: planks(), color: '#c9a27c', roughness: 0.42, clearcoat: 0.6, side: THREE.DoubleSide }), dark = phys({ color: '#3a2216', roughness: 0.5, clearcoat: 0.5 }), brass = phys({ color: '#e0a548', metalness: 1, roughness: 0.28 });
  // 船体（断面を長さの向きにつなぐ）
  const keel = (x) => -5.2 + (x > 13 ? 7.1 * ((x - 13) / 5.5) ** 2.2 : 0), X = [[-9.5, 1.75, 1.75], [-8, 2.2, 1.62], [-5, 2.45, 1.5], [-0.9, 2.5, 1.45], [-0.7, 2.5, -0.14], [12.1, 2.5, -0.14], [12.4, 2.46, 0.8], [14.4, 1.95, 1.05], [15.4, 1.6, 1.24], [16.4, 1.15, 1.5], [17.3, 0.7, 1.82], [18, 0.3, 2.1], [18.5, 0.04, 2.3]], K = 14, pos = [], uv = [], ix = [];
  X.forEach(([x, w, top], j) => { for (let k = 0; k <= K; k++) { const s = 1 - 2 * k / K, a = Math.abs(s), b = keel(x); pos.push(x, mix(b, top, a ** 1.7), 2.2 + Math.sign(s) * w * a ** 0.42); uv.push(x / 5, k / K * 3); } if (j) for (let k = 0; k < K; k++) { const p = (j - 1) * (K + 1) + k, q = p + K + 1; ix.push(p, q, p + 1, p + 1, q, q + 1); } });
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hull.setIndex(ix); hull.computeVertexNormals(); body.add(mesh(hull, wood));
  const bow = new THREE.Shape(); bow.moveTo(12.1, 2.46); for (const [x, w] of [[14.4, 1.9], [16.4, 1.08], [17.4, 0.55], [18, 0.1]]) bow.lineTo(x, w); for (const [x, w] of [[18, 0.1], [17.4, 0.55], [16.4, 1.08], [14.4, 1.9], [12.1, 2.46]]) bow.lineTo(x, -w); const bg = new THREE.ShapeGeometry(bow); bg.rotateX(-Math.PI / 2); const uvb = bg.attributes.uv; for (let i = 0; i < uvb.count; i++) uvb.setXY(i, uvb.getX(i) / 5, uvb.getY(i) / 5); body.add(mesh(bg, wood, 0, 0.62, 2.2));
  const trim = []; for (const s of [1, -1]) { for (const l of [X.slice(0, 4), X.slice(4, 6), X.slice(6)]) trim.push(tube(l.map(([x, w, top]) => [x, top + 0.03, 2.2 + s * w]), 0.09, 24, 6), tube(l.map(([x, w, top]) => [x, Math.max(top - 0.75, keel(x) + 0.08), 2.2 + s * (w + 0.02)]), 0.06, 24, 6)); trim.push(limb(V3(-0.8, -0.14, 2.2 + s * 2.5), V3(-0.8, 2.98, 2.2 + s * 2.5), 0.09, 0.09, 6), limb(V3(12.25, -0.14, 2.2 + s * 2.48), V3(12.25, 0.83, 2.2 + s * 2.48), 0.09, 0.09, 6)); } body.add(mesh(join(trim), brass));
  body.add(mesh(limb(V3(17.6, 1.9, 2.2), V3(22.6, 4.1, 2.2), 0.2, 0.08, 8), dark));
  // 船室と灯り
  const lamp = phys({ color: '#ffcf8a', emissive: '#ff9a34', emissiveIntensity: 2.4, roughness: 0.4 }), cab = [], lights = [], frames = [];
  const plate = (l, y, t = 0.16) => { const q = new THREE.Shape(); [...l, ...[...l].reverse().map(([x, w]) => [x, -w])].forEach(([x, w], i) => (i ? q.lineTo(x, w) : q.moveTo(x, w))); const e = new THREE.ExtrudeGeometry(q, { depth: t, bevelEnabled: false }); e.rotateX(-Math.PI / 2); const a = e.attributes.uv, p = e.attributes.position; for (let i = 0; i < a.count; i++) a.setXY(i, p.getX(i) / 5, p.getZ(i) / 5); return mesh(e, wood, 0, y - t, 2.2); };
  body.add(plate([[-9.4, 1.66], [-8, 2.12], [-5, 2.4], [0, 2.47], [12.35, 2.47]], -0.15), mesh(new THREE.BoxGeometry(0.14, 0.95, 4.86), wood, 12.3, 0.2, 2.2), mesh(new THREE.BoxGeometry(5.4, 1.75, 4.3), wood, -3.4, 0.72, 2.2), plate([[-9.45, 1.78], [-8, 2.24], [-5, 2.5], [-0.45, 2.56]], 1.75), mesh(new THREE.BoxGeometry(2.8, 0.85, 2.8), wood, -5.6, 2.17, 2.2), plate([[-7.3, 1.5], [-4.0, 1.66]], 2.75));
  const pane = (x, y, z, w, h, side) => { lights.push(T(new THREE.BoxGeometry(side ? w : 0.08, h, side ? 0.2 : w), x, y, z)); for (const [a, b] of [[w + 0.14, 0.08], [w + 0.14, 0], [0.08, h + 0.1]]) { const q = a > 0.1 ? a : 0.07; for (const o of b ? [-h / 2, h / 2] : a > 0.1 ? [0] : [0]) frames.push(T(new THREE.BoxGeometry(side ? q : 0.12, a > 0.1 ? 0.07 : b, side ? 0.26 : q), x, y + o, z)); } };
  for (const z of [0.85, 3.55]) pane(-0.68, 0.85, z, 0.8, 0.8);
  for (const x of [-1.6, -3, -4.4, -5.8]) pane(x, 0.85, 4.55, 0.7, 0.75, true);
  for (const z of [1.5, 2.9]) pane(-4.18, 2.2, z, 0.6, 0.45);
  frames.push(T(new THREE.BoxGeometry(0.1, 1.45, 0.9), -0.68, 0.58, 2.2)); for (let i = 0; i <= 6; i++) frames.push(T(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), -0.6, 2.0, 0.05 + i * 0.72)); frames.push(T(new THREE.BoxGeometry(0.1, 0.08, 4.5), -0.6, 2.27, 2.2));
  for (const [x, y, z] of [[-0.45, 1.7, 2.2], [-4.0, 3.15, 0.8], [-4.0, 3.15, 3.6], [-8.8, 2.55, 2.2], [13, 1.7, 0.5], [4.6, 2.2, -0.55]]) { lights.push(T(new THREE.SphereGeometry(0.17, 12, 10), x, y, z)); frames.push(T(new THREE.ConeGeometry(0.25, 0.2, 8), x, y + 0.26, z), T(new THREE.TorusGeometry(0.19, 0.03, 6, 14), x, y, z)); }
  body.add(mesh(join(lights), lamp), mesh(join(frames), dark));
  // 立っている帆柱と破れた帆、折れた帆柱の根元、縄
  const spar = [limb(V3(4.6, -0.2, -0.9), V3(4.6, 5.0, -0.9), 0.42, 0.33, 10), limb(V3(4.55, 5.0, -1.0), V3(1.0, 2.2, -3.6), 0.3, 0.18, 8), limb(V3(2.0, 4.7, -0.4), V3(7.4, 4.1, -0.4), 0.18, 0.15, 8), limb(V3(10.62, -0.2, -0.75), V3(10.62, 1.3, -0.75), 0.42, 0.38, 12)];
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; spar.push(limb(V3(4.6 + 0.16 * Math.cos(a), 4.9, -0.9 + 0.16 * Math.sin(a)), V3(4.6 + 0.3 * Math.cos(a), 5.3 + (i * 5 % 4) * 0.22, -0.9 + 0.3 * Math.sin(a)), 0.09, 0.008, 5)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; spar.push(limb(V3(10.62 + 0.26 * Math.cos(a), 1.2, -0.75 + 0.26 * Math.sin(a)), V3(10.62 + 0.36 * Math.cos(a), 1.7 + (i * 7 % 5) * 0.16, -0.75 + 0.36 * Math.sin(a)), 0.12, 0.01, 5)); } body.add(mesh(join(spar), phys({ color: '#c08a58', roughness: 0.5, clearcoat: 0.5, emissive: '#5a3418', emissiveIntensity: 0.45 })));
  const cloth = pic('sail', 512, (c, s) => { const r = rng(3); c.clearRect(0, 0, s, s); const lg = c.createLinearGradient(0, 0, 0, s); lg.addColorStop(0, '#dce6f6'); lg.addColorStop(0.55, '#eee4dc'); lg.addColorStop(1, '#ffd0b0'); c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.lineTo(s, 0); c.lineTo(s, s * 0.6); c.lineTo(s * 0.62, s * 0.5); c.lineTo(s * 0.7, s * 0.8); for (let i = 0; i <= 14; i++) c.lineTo(s - i * s / 14, s * (0.74 + 0.25 * r())); c.closePath(); c.fill(); c.strokeStyle = 'rgba(110,90,70,.5)'; c.lineWidth = 3; for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(i * s / 7, 0); c.lineTo(i * s / 7, s); c.stroke(); } c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { const x = s * (0.08 + i * 0.16 + r() * 0.05), y = s * (0.3 + r() * 0.4), h = 50 + r() * 90, w = 5 + r() * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h * 0.35); c.lineTo(x + w * 0.4, y + h * 0.5); c.lineTo(x + w * 1.4, y + h); c.lineTo(x - w * 0.5, y + h * 0.6); c.lineTo(x - w * 0.2, y + h * 0.3); c.closePath(); c.fill(); } });
  const sail = new THREE.Mesh(T(new THREE.PlaneGeometry(4.9, 3.5, 22, 16), 5.0, 2.55, -0.3), wet(phys({ map: cloth, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, sheen: 0.4 }), { k: 0, bend: 'float sk = (4.4 - position.y) * .3; transformed.z += (.5 + .42 * sin(uT * 5. + position.x * 1.3 - position.y * 1.7)) * sk * 1.3; transformed.x += .1 * sin(uT * 6.3 + position.y * 2.) * sk;' })); sail.userData.fx = true; body.add(sail);
  const rope = [[[4.6, 4.9, -0.9], [2, 2.6, -0.8], [0.2, 0.7, -0.2]], [[4.6, 4.9, -0.9], [8, 2.6, -0.9], [10.6, 1.4, -0.75]], [[2.0, 4.7, -0.7], [0.6, 2.8, 0], [-0.8, 1.9, 0.2]], [[7.4, 4.1, -0.7], [8.4, 1.6, -0.6], [7.8, -0.1, -0.3]], [[10.62, 1.5, -0.75], [11.6, 0.9, 0.2], [12.3, 1.0, 0.6]], [[14, 1.1, 0.4], [18, 2.6, 1.6], [22.4, 4.1, 2.2]]].map((p) => tube(p, 0.035, 20, 5)); body.add(mesh(join(rope), phys({ color: '#b99a6c', roughness: 0.9 })));
  body.add(many(T(new THREE.CylinderGeometry(0.36, 0.36, 0.85, 14), 0, 0.42, 0), wood, [[13.1, 0.62, 3.2], [13.9, 0.62, 2.7, 0, 1], [13.4, 0.98, 1.5, 0, 0, Math.PI / 2]]));
  for (const [m, c] of [[wood, '#8a9cc4'], [sail.material, '#a4a4c0'], [dark, '#3c5684']]) { m.emissive = new THREE.Color(c); if (m.map) m.emissiveMap = m.map; }
  brass.emissive = new THREE.Color('#a8ccff');
  g.position.set(6, DECK, 2.2); anim.push((t, w) => { const [r, p] = sway(w.t), f = U.flash.value; g.rotation.set(-Math.atan(r), 0, Math.atan(p), 'ZXY'); wood.emissiveIntensity = 0.14 + f * 0.9; sail.material.emissiveIntensity = 0.12 + f * 0.9; dark.emissiveIntensity = f; brass.emissiveIntensity = 0.12 + f * 2.2; }); return g;
}

// ---- 海面・雨・背景 ----
U.haze = { value: new THREE.Color('#0d2b36') };
function bolt({ anim }) {
  const r = rng(61), l = [], path = (from, to, n, w, j) => { const q = [from]; for (let i = 1; i <= n; i++) q.push(from.clone().lerp(to, i / n).add(V3((r() - 0.5) * j, 0, (r() - 0.5) * j))); for (let i = 0; i < n; i++) l.push(limb(q[i], q[i + 1], w * (1 - 0.6 * i / n), w * (1 - 0.6 * (i + 1) / n), 5)); return q; };
  const main = path(V3(-3, 12, -3), V3(0, -1, 0), 10, 0.34, 2.4);
  for (const i of [2, 4, 6, 8]) path(main[i], main[i].clone().add(V3((r() - 0.3) * 6, -2.5 - r() * 2, (r() - 0.7) * 6)), 5, 0.15, 1.1);
  const m = new THREE.Mesh(join(l), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.8, 2.2), transparent: true, depthWrite: false, fog: false })), halo = new THREE.Mesh(new THREE.CircleGeometry(5, 32).rotateX(-Math.PI / 2), glowMat({}, 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'varying vec2 vP; uniform float uF; void main() { float k = max(0., 1. - length(vP) / 5.); gl_FragColor = vec4(vec3(.5, .75, 1.) * k * k * uF, 1.); }', { uF: { value: 0 } })), g = new THREE.Group();
  g.add(m, halo); halo.position.y = 0.6; m.frustumCulled = halo.frustumCulled = false;
  anim.push((t, w) => { const f = U.flash.value, k = (w.t / 5.3 | 0) % 2; g.visible = f > 0.02; m.material.opacity = Math.min(1, f * 1.5); halo.material.uniforms.uF.value = f; g.position.set(w.ball.x - (k ? 6 : 7), DECK - 1.4, w.ball.z + (k ? -2 : 1.5)); });
  return fx(g);
}
function ocean({ anim }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(76, 76, 110, 110).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: U.t, uBall: U.ball, uMap: U.map, uStorm: U.storm, uFlash: U.flash, uHaze: U.haze, uOp: U.op, uRise: U.rise, uO: { value: new THREE.Vector3() } },
    vertexShader: `uniform float uT, uStorm; uniform vec3 uO, uBall; varying vec3 vS, vN; varying float vD;
      varying float vK, vC;
      float calmk(vec2 p) { vec2 a = abs(p - vec2(4.5, 2.2)) - vec2(12., 3.), b = abs(p - vec2(19.5, 12.5)) - vec2(8.5, 4.); return smoothstep(0., 7., min(length(max(a, 0.)), length(max(b, 0.)))); }
      float big(vec2 p) { float q = p.x * .40 + p.y * .36 + uT * 1.3 + .9 * sin(p.y * .19 - p.x * .13); return pow(.5 + .5 * sin(q), 2.4) * 1.8 - .65 + .32 * sin(p.y * .66 - p.x * .24 - uT * 1.1); }
      float wv(vec2 p) { float calm = mix(.4, 1., smoothstep(2.5, 9., length(p - uBall.xz)));
        float dn = calm * (.10 * (sin(p.x * .42 + p.y * .16 + uT * 1.2) + .75 * sin(p.y * .55 - uT * .95 + p.x * .21))), st = mix(.22, 1.05, calmk(p)) * big(p);
        return mix(dn, st, uStorm) + calm * .06 * sin((p.x + p.y) * 1.3 + uT * 2.1); }
      void main() { vec3 p = position + uO; float h = wv(p.xz); vK = big(p.xz) / 1.45; vC = calmk(p.xz); vN = normalize(vec3(wv(p.xz + vec2(.2, 0.)) - h, -.2, wv(p.xz + vec2(0., .2)) - h) * -1.); vS = vec3(p.x, h, p.z); vD = (uBall.x - p.x + uBall.z - p.z) * .7071; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y + h, position.z, 1.); }`,
    fragmentShader: `uniform float uT, uStorm, uFlash, uOp, uRise; uniform vec3 uBall, uHaze; uniform sampler2D uMap; varying vec3 vS, vN; varying float vD, vK, vC;
      float tx(vec2 p) { return texture2D(uMap, p).r; }
      float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + vec2(1., 1.)), f.x), f.y); }
      void main() { vec2 p = vS.xz; float a = tx(p * .055 + uT * vec2(.012, .006)), b = tx(p * .083 - uT * vec2(.009, .014)), c1 = tx(p * .21 + uT * vec2(.02, -.013));
        vec3 n = normalize(vN + vec3(a - b, 0., b - c1) * .32 * (1. - uStorm)); float h = clamp(vS.y / mix(.40, 1.30, uStorm) + .5, 0., 1.);
        float face = max(dot(n, normalize(vec3(-.50, .62, -.30))), 0.), k = clamp(vK * .72 + .32, 0., 1.);
        vec3 st = mix(vec3(.001, .006, .022), vec3(.006, .085, .105), smoothstep(.1, .65, k)) + vec3(.02, .17, .16) * smoothstep(.55, .95, k) + vec3(.07, .20, .25) * pow(face, 5.);
        vec2 wd = vec2(dot(p, vec2(.74, .67)), dot(p, vec2(-.67, .74)));
        float n1 = vn(p * .9 + uT * vec2(.6, .4)), n2 = vn(p * 2.7 - uT * vec2(.3, .7)), n3 = vn(vec2(wd.x * 2.2 + uT * 1.6, wd.y * .45));
        float cap = smoothstep(.66, .80, vK + (n1 - .5) * .55 + (n2 - .5) * .22) * mix(.45, 1., vC), trail = smoothstep(.05, .7, vK) * smoothstep(.52, .8, n3 * .7 + n2 * .3) * .34;
        float lacy = smoothstep(.25, .7, vn(p * 6. + vec2(n1, n2) * 2.5)), foam = cap * (.45 + .7 * lacy) + smoothstep(.93, 1.02, vK + (n2 - .5) * .14) * .5 + trail * (.5 + lacy);
        vec2 q = abs(p - vec2(4.5, 2.2)) - vec2(11.5, 2.3); float hull = length(max(q, 0.)), sink = length(p - vec2(27.3, 14.));
        foam += smoothstep(1.5, .1, hull) * smoothstep(.3, .75, n1 * .6 + n2 * .4) + smoothstep(3.2, .4, sink) * (.25 + .75 * smoothstep(.2, .9, .5 + .5 * sin(atan(p.y - 14., p.x - 27.3) * 3. + sink * 4. - uT * 5.)));
        st = mix(st, vec3(.56, .74, .80), clamp(foam, 0., 1.) * .88); st += vec3(.42, .55, 1.) * uFlash * (.01 + .25 * pow(max(n.y * .8 - n.x * .8, 0.), 6.) + clamp(foam, 0., 1.) * .42 + smoothstep(.6, 1., k) * .16);
        vec2 g = vec2(p.x - p.y, p.x + p.y) * .7071; float g1 = tx(vec2(g.x * .034, g.y * .150) + uT * vec2(.006, .012)), g2 = tx(vec2(g.x * .049, g.y * .215) - uT * vec2(.008, .016)), g3 = tx(vec2(g.x * .11, g.y * .47) + uT * vec2(-.013, .021));
        float bd = (p.x - p.y + 20.5) * .7071, band = exp(-bd * bd * .085), sp = smoothstep(.10, .46, g1 * .55 * (.35 + g2) + g2 * g3 * .75), lit = pow(max(dot(n, normalize(vec3(-.45, .75, -.30))), 0.), 9.);
        vec3 dw = mix(vec3(.040, .016, .095), vec3(.190, .060, .165), h) + vec3(.55, .20, .22) * lit * .35 + vec3(1.5, .86, .36) * band * (.16 + .5 * lit + 1.5 * sp) + vec3(.9, .45, .40) * sp * .10;
        dw = mix(dw, vec3(1.05, .58, .38), smoothstep(12., 32., vD) * .6);
        vec3 c = mix(dw, st, uStorm); c = mix(c, uHaze, smoothstep(14., 44., vD) * mix(.15, .5, uStorm)); float al = uOp;
        if (uRise > 0.) { // 下から見上げる水面。玉の抜ける丸い窓と、その外の鏡
          vec2 wp = p - uBall.xz - (28.9 - uBall.y) * 1.02; float an = atan(wp.y, wp.x), wob = .22 * sin(an * 5. + uT * 2.1) + .14 * sin(an * 9. - uT * 2.9) + (a - b) * .35, d = length(wp) + wob, R = 2.7 + 1.3 * smoothstep(12., 27., uBall.y);
          float rim = exp(-pow((d - R) * 3.2, 2.)), rim2 = exp(-pow((d - R - 1.1) * 4., 2.)) * .5, in_ = 1. - smoothstep(R - .4, R + .2, d);
          float net = pow(max(0., 1. - abs(a - b) * 2.2), 7.) * smoothstep(.05, .5, c1), ring = pow(.5 + .5 * sin(d * 3.1 - uT * 4.), 10.) * exp(-max(0., d - R) * .38);
          float ray = pow(.5 + .5 * sin(an * 17. + sin(an * 5. + uT * .7) * 2.), 4.) * in_ * smoothstep(.2, R, d);
          vec3 under_ = vec3(.003, .035, .085) + vec3(.10, .55, .52) * net + vec3(.3, .75, .72) * ring * .5;
          float sk = smoothstep(.2, R, d), cl_ = smoothstep(.55, .85, tx(wp * .09 + uT * vec2(.012, .004)) * .7 + tx(wp * .23) * .4); vec3 up_ = mix(mix(mix(vec3(.98, .72, .30), vec3(.72, .28, .40), smoothstep(0., .5, sk)), vec3(.08, .16, .50), smoothstep(.4, 1., sk)), vec3(.95, .58, .48), cl_ * .8) + vec3(.22, .14, .03) * pow(.5 + .5 * sin(an * 11. + uT), 6.) * (1. - sk);
          vec3 sc = mix(under_, up_, in_) + vec3(.95, .80, .45) * rim + vec3(.25, .75, .85) * rim2;
          float sa = mix(.66 + .14 * net + .14 * ring, mix(.06 + .22 * ray, .96, smoothstep(.7, 1.6, length(wp))), in_) + rim * .7 + rim2 * .5;
          c = mix(c, sc, uRise); al = mix(uOp, clamp(sa, 0., 1.), uRise); }
        gl_FragColor = vec4(c, al); }` }));
  m.frustumCulled = false; m.renderOrder = -5; const o = m.material.uniforms.uO.value;
  anim.push((t, w) => { o.set(Math.round(w.ball.x), 0, Math.round(w.ball.z)); m.position.set(o.x, 28.9, o.z); const k = Math.max(U.op.value, U.rise.value * 0.6), thin = U.rise.value > 0 || k < 0.985; m.material.transparent = thin; m.material.depthWrite = !thin; m.userData.fx = thin; m.visible = k > 0.01; }); return m;
}
function flotsam({ anim }) {
  const g = new THREE.Group(), r = rng(613), rock = [], N = [[-5, 8], [2, 12], [-8, -3], [6, -8], [17, 3], [24, 6], [13, 20], [32, 22], [3, 19], [-3, 15], [21, -4], [34, 10], [19, 24], [7, 13]];
  const spot = () => { for (;;) { const x = -10 + r() * 44, z = -12 + r() * 38; if (pathY(x, z, 2) < -50 && !(x > -5 && x < 17 && z > -2 && z < 6) && Math.hypot(x - 27, z - 14) > 6) return [x, z]; } };
  const planksAt = Array.from({ length: 46 }, () => [...spot(), r() * TAU, 0.6 + r() * 1.4]), barrelAt = Array.from({ length: 14 }, () => [...spot(), r() * TAU]);
  const planksM = many(new THREE.BoxGeometry(1, 0.14, 0.3), phys({ color: '#fff', roughness: 0.5, clearcoat: 0.5 }), planksAt.map(([x, z]) => [x, 29, z, 0, 0, 0, 1, 1, 1, ['#8a5a36', '#a87a48', '#6a4028'][(r() * 3) | 0]]), false);
  const barrel = join([LATHE([[0.001, -0.5], [0.34, -0.5], [0.44, 0], [0.34, 0.5], [0.001, 0.5]], 14).toNonIndexed()]), barrelM = many(barrel, phys({ color: '#b0703c', roughness: 0.45, clearcoat: 0.6 }), barrelAt.map(([x, z]) => [x, 29, z]), false);
  const buoys = N.filter(([x, z]) => pathY(x, z, 1.5) < -50).map(([x, z], i) => { const b = new THREE.Group(), hot = i % 3 === 0;
    b.add(mesh(LATHE([[0.001, -0.4], [0.55, -0.2], [0.62, 0.15], [0.3, 0.45], [0.001, 0.5]], 16), phys({ color: hot ? '#d8503c' : '#e8e0c8', roughness: 0.3, clearcoat: 1 })), mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 6), phys({ color: '#3a2a22', roughness: 0.5 }), 0, 0.9, 0), mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: hot ? '#ff7a50' : '#ffd878' }), 0, 1.55, 0));
    const halo = fx(new THREE.Mesh(new THREE.CircleGeometry(2.2, 28).rotateX(-Math.PI / 2), glowMat({ blending: THREE.AdditiveBlending }, 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `varying vec2 vU; void main() { float d = length(vU - .5) * 2.; gl_FragColor = vec4(${hot ? 'vec3(1., .35, .2)' : 'vec3(1., .72, .3)'} * pow(max(0., 1. - d), 2.) * .8, 1.); }`)));
    halo.position.y = 0.45; b.add(halo); g.add(b); return [b, x, z]; });
  for (const [x, z, s] of [[-9, 12, 1.5], [-6, -9, 2], [16, -9, 1.3], [33, 2, 1.8], [-11, 3, 1.1], [10, 25, 1.4]]) for (let i = 0; i < 4; i++) rock.push([x + (r() - 0.5) * 3, 28.6, z + (r() - 0.5) * 3, (r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5, s * (0.4 + r() * 0.5), s * (1 + r() * 2), s * (0.4 + r() * 0.5)]);
  g.add(planksM, barrelM, many(new THREE.ConeGeometry(1, 2, 6), phys({ color: '#1c3440', roughness: 0.35, clearcoat: 0.6, flatShading: true }), rock, false));
  const up = (x, z, t) => {
    const far = (cx, cz, hx, hz) => Math.hypot(Math.max(0, Math.abs(x - cx) - hx), Math.max(0, Math.abs(z - cz) - hz)), c = sm(0, 7, Math.min(far(4.5, 2.2, 12, 3), far(19.5, 12.5, 8.5, 4)));
    const q = x * 0.4 + z * 0.36 + t * 1.3 + 0.9 * Math.sin(z * 0.19 - x * 0.13);
    return 29 + mix(0.22, 1.05, c) * ((0.5 + 0.5 * Math.sin(q)) ** 2.4 * 1.8 - 0.65 + 0.32 * Math.sin(z * 0.66 - x * 0.24 - t * 1.1));
  };
  anim.push((t) => {
    for (const [b, x, z] of buoys) { b.position.set(x, up(x, z, t), z); b.rotation.set(0.18 * Math.sin(t * 1.4 + x), 0, 0.18 * Math.sin(t * 1.1 + z)); }
    planksAt.forEach(([x, z, a, l], i) => { DUM.position.set(x, up(x, z, t), z); DUM.rotation.set(0.15 * Math.sin(t + i), a + t * 0.05, 0.1 * Math.cos(t * 1.3 + i)); DUM.scale.set(l, 1, 1); DUM.updateMatrix(); planksM.setMatrixAt(i, DUM.matrix); });
    barrelAt.forEach(([x, z, a], i) => { DUM.position.set(x, up(x, z, t) + 0.05, z); DUM.rotation.set(Math.PI / 2 + 0.2 * Math.sin(t + i), 0, a); DUM.scale.setScalar(1); DUM.updateMatrix(); barrelM.setMatrixAt(i, DUM.matrix); });
    planksM.instanceMatrix.needsUpdate = barrelM.instanceMatrix.needsUpdate = true;
  });
  planksM.frustumCulled = barrelM.frustumCulled = false; return g;
}
function rain() {
  const r = rng(77), P = [], E = []; for (let i = 0; i < 900; i++) { const a = [r() * 34, r() * 24, r() * 34]; P.push(...a, ...a); E.push(0, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 1));
  const m = new THREE.LineSegments(g, glowMat({}, `attribute float aE; uniform float uT; uniform vec3 uBall; varying float vE; void main() { vec3 s = vec3(34., 24., 34.), d = vec3(-.22, -1., .16); vec3 q = position + d * uT * 27. - uBall; vec3 p = mod(q, s) - s * .5 + uBall + vec3(0., 4., 0.) - d * aE * 1.5; vE = aE; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, 'uniform float uStorm, uFlash; varying float vE; void main() { gl_FragColor = vec4(vec3(.62, .85, .95) * (1. - vE) * uStorm * (.75 + uFlash * .8), 1.); }', { uStorm: U.storm, uFlash: U.flash }));
  m.frustumCulled = false; m.userData.fx = true; return m;
}
function backdrop({ base }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: U.t, uHaze: U.haze, uDawn: U.dawn, uStorm: U.storm, uDeep: U.deep }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT, uDawn, uStorm, uDeep; uniform vec3 uHaze; void main() { vec2 q = vU - vec2(-.35, 1.7); float a = atan(q.x, -q.y), s = .5 + .5 * sin(a * 23. + uT * .3) * sin(a * 41. - uT * .23 + 1.); vec3 c = uHaze * (1. + .45 * vU.y); c += uHaze * s * s * smoothstep(-1., 1., vU.y) * 1.1 * (1. - uDeep); gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -1000; m.userData.fx = true; m.onBeforeRender = () => U.inv.value.copy(base.matrixWorld).invert(); return m;
}
function shafts() { // 水の上から差す光の筋
  const n = 11, r = rng(17), g = new THREE.PlaneGeometry(1, 1, 1, 1), A = [], m = new THREE.InstancedMesh(g, glowMat({}, `attribute vec4 aL; uniform float uT; uniform vec3 uBall; varying vec2 vU; varying float vA; void main() { vU = uv; vec3 rt = vec3(.7071, 0., -.7071), bk = vec3(-.7071, 0., -.7071); float s = mod(aL.x * 40. - dot(uBall, rt), 40.) - 20.; vA = aL.w * smoothstep(20., 13., abs(s)) * (.55 + .45 * sin(uT * .6 + aL.x * 31.));
    vec3 c = uBall + rt * (s + position.x * aL.z + (position.y) * -5.) + bk * aL.y + vec3(0., position.y * 34. + 3., 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(c, 1.); }`, 'uniform float uShaft, uGold; uniform vec3 uBall; varying vec2 vU; varying float vA; uniform float uT; void main() { float e = smoothstep(0., .5, vU.x) * smoothstep(1., .5, vU.x); float k = .65 + .35 * sin(vU.x * 21. + uT * .8); gl_FragColor = vec4(mix(vec3(.42, .95, .82), vec3(1.25, .9, .45), uGold) * e * k * vA * uShaft * smoothstep(0., .45, vU.y) * smoothstep(1., .8, vU.y), 1.); }', { uShaft: (U.shaft = { value: 0 }), uGold: U.gold }), n);
  for (let i = 0; i < n; i++) { A.push(i / n + r() * 0.05, 3 + r() * 11, 1.4 + r() * 3.2, 0.16 + r() * 0.2); m.setMatrixAt(i, DUM.matrix.identity()); } g.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); m.frustumCulled = false; return fx(m);
}
function ballBubbles({ anim }) { // 玉から立つ泡
  const n = 46, m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), bubbleMat(1.1), n), B = Array.from({ length: n }, () => ({ p: V3(0, -99, 0), s: 0, l: 9 })); let next = 0, acc = 0, last = 0; m.frustumCulled = false; fx(m);
  anim.push((t, w) => { const dt = Math.min(0.05, Math.max(0, t - last)), b = w.ball, wet0 = b.y < 28.6; last = t; acc += wet0 ? dt * (5 + Math.min(16, Math.hypot(b.vx || 0, b.vy || 0, b.vz || 0) * 2.2)) : 0; if (acc > 4) acc = 4;
    while (acc > 1) { acc--; const o = B[next = (next + 1) % n]; o.p.set(b.x + (Math.random() - 0.5) * 0.5, b.y + 0.2, b.z + (Math.random() - 0.5) * 0.5); o.s = 0.035 + Math.random() ** 2 * 0.11; o.l = 0; o.f = Math.random() * 9; }
    B.forEach((o, i) => { o.l += dt; o.p.y += dt * (1.5 + o.s * 9); const q = o.l < 2.6 && o.p.y < 28.9 ? o.s * Math.min(1, o.l * 6) * Math.min(1, (2.6 - o.l) * 3) : 0; DUM.position.set(o.p.x + 0.12 * Math.sin(o.l * 5 + o.f), o.p.y, o.p.z + 0.12 * Math.cos(o.l * 4 + o.f)); DUM.rotation.set(0, 0, 0); DUM.scale.setScalar(q); DUM.updateMatrix(); m.setMatrixAt(i, DUM.matrix); }); m.instanceMatrix.needsUpdate = true; m.visible = wet0; }); return m;
}

// ---- 海の底 ----
function seabed() {
  const x0 = -16, x1 = 54, z0 = -14, z1 = 68, st = 0.9, nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), pos = [], uv = [], col = [], ix = [], c = new THREE.Color(), A = lin('#0d3b46'), B = lin('#3f8f80'), C = lin('#7fb79a'), R = lin('#2c4a5c'), M = lin('#7a3f63');
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * st, z = z0 + j * st, y = land(x, z), sl = Math.hypot(land(x + 0.5, z) - land(x - 0.5, z), land(x, z + 0.5) - land(x, z - 0.5)); pos.push(x, y, z); uv.push(x / 5, z / 5);
    c.copy(A).lerp(B, sm(-1, 8, y)).lerp(C, sm(8, 11.5, y) * 0.55).multiplyScalar(1 + 0.2 * Math.sin(x * 2.3 + 2.2 * Math.sin(z * 0.55)) * Math.sin(z * 0.31 + x * 0.17 + 1)).lerp(R, sm(0.5, 1.5, sl) * 0.8).lerp(M, sm(0.35, 1, Math.sin(x * 0.45 + 2) * Math.sin(z * 0.38)) * 0.5).lerp(lin('#0a2233'), 0.75 * sm(16, 9, Math.hypot(x - EYE[0], z - EYE[1]))); col.push(c.r, c.g, c.b);
    if (i < nx && j < nz) { const p = j * (nx + 1) + i; ix.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = mesh(g, wet(phys({ map: sand(), vertexColors: true, roughness: 0.95 }), { k: 1.1, frag: SLOPE })); m.castShadow = false; return m;
}
function boulder(seed) { // 波に洗われて角の取れた、平たい岩
  const r = rng(seed), cut = Array.from({ length: 8 }, () => [V3(r() - 0.5, (r() - 0.35) * 0.8, r() - 0.5).normalize(), 0.58 + r() * 0.3]), ico = new THREE.IcosahedronGeometry(1, 2); ico.deleteAttribute('uv'); ico.deleteAttribute('normal');
  const g = mergeVertices(ico), p = g.attributes.position, v = V3(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let e = Math.exp(-9); for (const [n, d] of cut) e += Math.exp(-9 * d / Math.max(0.05, v.dot(n)));
    const q = -Math.log(e) / 9 * (1 + 0.09 * Math.sin(v.x * 5.1 + seed) * Math.sin(v.y * 4.3 + 1.7) + 0.06 * Math.sin(v.z * 6.7 + v.x * 3)); p.setXYZ(i, v.x * q * 1.15, v.y * q * 0.74, v.z * q * 1.15);
  }
  g.computeVertexNormals(); return g;
}
const STONE = `{ float ru = dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), ra = texture2D(uMap, vS.xz * .19 + vS.y * .11).r, rb = texture2D(uMap, vS.zx * .43 + vS.y * vec2(.37, -.29)).r;
          float rn = .5 + .25 * sin(vS.x * 2.7 + 1.9 * sin(vS.z * 1.7 + vS.y)) + .25 * sin(vS.z * 3.1 + 1.6 * sin(vS.x * 2.2 - vS.y * 1.3)); diffuseColor.rgb *= .78 + .26 * rb + .14 * sin(vS.y * 6. + rn * 5.);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.10, .24, .09), vec3(.33, .30, .08), rn) * (.86 + .3 * rb), .85 * smoothstep(.45, .95, ru + .5 * (rn - .5)));
          float bn = smoothstep(.06, .0, texture2D(uMap, vS.xz * .83 + vS.y * vec2(.71, .53)).r) * smoothstep(.15, .45, sin(vS.x * 1.9 + vS.y * 2.3) * sin(vS.z * 2.1 + 1.)) * smoothstep(-.1, .4, ru); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .56, .47), .8 * bn); }`;
const GATE = [3.0, 35.6];
const veils = (x, z, top) => { const dx = x - GATE[0], dz = z - GATE[1], along = (dx + dz) / Math.SQRT2; return along > -1 && along < 15 && Math.abs(dx - dz) / Math.SQRT2 < 3.2 && top > 10.5 + along * 0.7; };
function reef(under) { // 珊瑚・海藻・岩を、道をふさがない所へまく
  const r = rng(404), put = (n, h, g0, area, make) => { const out = []; for (let i = 0; i < n * 14 && out.length < n; i++) { const [a, b, c, d] = area[(r() * area.length) | 0], x = mix(a, b, r()), z = mix(c, d, r()), s = 0.6 + r() * 0.9, y = land(x, z); if (y < -1.5 || veils(x, z, y + h * s * 1.4) || !clear(x, z, y + h * s, g0)) continue; out.push(make(x, y, z, s)); } return out; };
  const near = [[4, 23, 14, 32], [20, 36, 5, 22], [18, 31, 20, 32]], all = [...near, [-6, 6, 26, 52], [-2, 20, 26, 40], [16, 30, 32, 44], [-10, 20, 0, 20], [14, 26, 46, 60]], spin = (x, y, z, s, c) => [x, y - 0.12, z, (r() - 0.5) * 0.35, r() * TAU, (r() - 0.5) * 0.35, s, s * (0.85 + r() * 0.4), s, c[(r() * c.length) | 0]];
  const HOT = ['#ff6f5e', '#ff9a6a', '#ff7fa6', '#ffc27a', '#e85a8a', '#ffe0c8'], COOL = ['#b58aff', '#5fd6c4', '#ff9ac0', '#ffd98a', '#7fb8ff'], m = (k = 1, glow = 0.16) => wet(phys({ color: '#fff', roughness: 0.5, clearcoat: 0.3 }), { k, glow });
  under.add(spread(bush(3, 4, 0.62, 0.15), m(), put(26, 2.6, 0.7, near, (...a) => spin(...a, HOT))), fx(spread(bush(8, 4, 0.5, 0.11, 1, 1.9), m(), put(30, 1.9, 0.7, all, (...a) => spin(...a, HOT)))), fx(spread(bush(21, 4, 0.68, 0.1, 0.08, 2), m(), put(26, 2.7, 0.8, all, (...a) => spin(...a, ['#e0457a', '#ff8f5a', '#b04ad0', '#ffcf6a'])))));
  under.add(fx(spread(brain(), m(), put(40, 0.8, 0.6, all, (x, y, z, s) => spin(x, y, z, s * 0.9, ['#d9a05a', '#8fbf7a', '#e88a7a', '#c98ad0'])))), fx(spread(tubes(5), m(1, 0.3), put(36, 2, 0.7, all, (...a) => spin(...a, COOL)))));
  const stone = wet(phys({ color: '#fff', roughness: 0.9 }), { k: 1.1, glow: 0.07, frag: STONE }), stones = put(70, 1.2, 0.8, [...all, [22, 46, 26, 42], [40, 50, 44, 60]], (x, y, z, s) => [x, y - 0.08, z, (r() - 0.5) * 0.4, r() * TAU, (r() - 0.5) * 0.4, s * 1.5, s * (0.6 + r()), s * 1.3, ['#86aaa6', '#7f9db0', '#8fa79a', '#9399b0'][(r() * 4) | 0]]);
  [31, 58].forEach((q, i) => under.add(fx(spread(boulder(q), stone, stones.filter((_, k) => k % 2 === i)))));
  const blade = new THREE.PlaneGeometry(0.42, 1, 2, 8); T(blade, 0, 0.5); const bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setX(i, bp.getX(i) * (0.35 + 1.1 * Math.sin(Math.min(1, y * 1.15) * Math.PI * 0.9)) + 0.12 * Math.sin(y * 14)); } blade.computeVertexNormals();
  const kelp = spread(blade, wet(phys({ color: '#fff', map: leaf(), roughness: 0.45, side: THREE.DoubleSide, sheen: 0.5 }), { k: 0.8, glow: 0.1, bend: BEND(0.55, 1.1) }), put(210, 5.2, 0.9, [...all, [22, 46, 26, 42]], (x, y, z, s) => [x, y - 0.1, z, 0, r() * TAU, 0, 0.8 + s * 0.6, 2.4 + s * 3, 0.8 + s * 0.6, ['#2f9a5a', '#7fb84a', '#1f7a5f', '#b8b04a', '#a04a5a'][(r() * 5) | 0]]), false); kelp.userData.fx = true; under.add(kelp);
}

// ---- 海の王の城 ----
const flatAt = (r, n, areas, h, g0) => { const out = []; for (let i = 0; i < n * 14 && out.length < n; i++) { const [a, b, c, d] = areas[(r() * areas.length) | 0], x = mix(a, b, r()), z = mix(c, d, r()), y = land(x, z); if (y > -1.5 && clear(x, z, y + h, g0)) out.push([x, y, z]); } return out; };
function hulk(x, z, turn, s) { // 傾いて砂に埋もれた帆船。肋と板と帆柱
  const l = [], B = (a, b, r0, r1, c) => l.push(dye(limb(V3(...a), V3(...b), r0, r1, 6), c));
  for (let i = 0; i <= 9; i++) { const u = -3.2 + i * 0.71, w = 1.45 * Math.sqrt(Math.max(0.12, 1 - (u / 3.6) ** 2)); for (const d of [-1, 1]) { B([u, 0.1, 0], [u, 0.55, d * w * 0.8], 0.12, 0.1, '#6a4630'); B([u, 0.55, d * w * 0.8], [u, 1.55, d * w], 0.1, 0.06, '#7a5236'); } }
  for (let k = 0; k < 4; k++) for (const d of [-1, 1]) for (let i = 0; i < 7; i++) { if ((i + k * 3 + d) % 5 === 0) continue; const u = -3 + i * 0.86, q = 1.45 * Math.sqrt(Math.max(0.12, 1 - ((u + 0.43) / 3.6) ** 2)) * [0.55, 0.82, 0.92, 1][k]; l.push(dye(T(new THREE.BoxGeometry(0.88, 0.24, 0.08), u + 0.43, 0.32 + k * 0.34, d * q), k === 3 ? '#c89a48' : ['#5a3a2a', '#6e4a34'][(i + k) % 2])); }
  B([-3.3, 0.1, 0], [3.3, 0.1, 0], 0.16, 0.16, '#4a3022'); B([3.2, 0.3, 0], [4.6, 1.9, 0], 0.13, 0.07, '#6a4630');
  B([-0.6, 0.2, 0], [-0.2, 4.6, 0.3], 0.16, 0.1, '#7a5a40'); B([-1.7, 3.2, 0.2], [1.2, 3.5, 0.5], 0.07, 0.07, '#7a5a40'); B([1.4, 0.2, 0], [2.8, 2.4, -0.9], 0.13, 0.09, '#6a4a34');
  l.push(dye(T(new THREE.PlaneGeometry(2.4, 1.5, 6, 4), -0.2, 2.55, 0.4, 0.12, 0, 0.04), '#c8d8c0'));
  const m = mesh(join(l), wet(phys({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), { k: 1.3, glow: 0.12 }), x, land(x, z) - 0.15, z); m.rotation.set(0.16, turn, -0.07); m.scale.setScalar(s); return m;
}
function relics(under) {
  const r = rng(871), all = [[4, 23, 14, 32], [-6, 6, 26, 52], [-2, 20, 26, 40], [16, 30, 32, 44], [20, 36, 5, 22], [14, 26, 46, 60], [-10, 20, 0, 22]];
  under.add(fx(hulk(4.5, 18.5, 0.5, 1.15)), fx(hulk(24.5, 31, -0.9, 0.8)));
  // ひとで
  const star = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.17 : 0.52; i ? star.lineTo(Math.cos(a) * q, Math.sin(a) * q) : star.moveTo(q, 0); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.06, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 1 }).rotateX(-Math.PI / 2);
  under.add(fx(spread(sg, wet(phys({ color: '#fff', roughness: 0.5 }), { glow: 0.35 }), flatAt(r, 70, all, 0.5, 0.8).map(([x, y, z]) => { const s = 0.7 + r() * 0.8; return [x, y + 0.1, z, 0, r() * TAU, 0, s, s, s, ['#ff8a4a', '#ff5f7a', '#ffc84a', '#b878ff'][(r() * 4) | 0]]; }), false)));
  // つぼ
  const amp = LATHE([[0.001, 0], [0.22, 0.04], [0.42, 0.4], [0.4, 0.75], [0.16, 0.95], [0.15, 1.12], [0.24, 1.2]], 10);
  under.add(fx(spread(amp, wet(phys({ color: '#fff', roughness: 0.45, clearcoat: 0.6, side: THREE.DoubleSide }), { glow: 0.12 }), flatAt(r, 28, all, 1.4, 0.9).map(([x, y, z]) => { const s = 0.7 + r() * 0.5; return [x, y + 0.15, z, (r() - 0.5) * 1.6, r() * TAU, (r() - 0.5) * 1.6, s, s, s, ['#d9854a', '#c0603a', '#3f9a8a', '#d8b060'][(r() * 4) | 0]]; }), false)));
  // 宝の金貨と真珠
  const piles = flatAt(r, 9, [[4, 23, 14, 32], [-2, 20, 26, 40], [16, 30, 20, 40]], 1, 0.9), coins = [], gems = [];
  for (const [x, y, z] of piles) { for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.9; coins.push([x + Math.cos(a) * d, y + (0.9 - d) * 0.5 + r() * 0.08, z + Math.sin(a) * d, (r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8, 1]); } for (let i = 0; i < 5; i++) gems.push([x + (r() - 0.5), y + 0.55, z + (r() - 0.5), 0, r() * TAU, 0, 0.1 + r() * 0.1, 0.1 + r() * 0.1, 0.1 + r() * 0.1, ['#ff5f8a', '#5fffd0', '#ffffff', '#8fb0ff'][(r() * 4) | 0]]); }
  under.add(fx(spread(new THREE.CircleGeometry(0.16, 5).rotateX(-Math.PI / 2), phys({ color: '#ffd45a', metalness: 0.9, roughness: 0.25, emissive: '#8a5a00', emissiveIntensity: 0.7 }), coins, false)), fx(spread(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), gems, false)));
}
function carve(geo) { // 左上からの光の陰、大理石の筋、上向きと裾の苔
  const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3), L = V3(-0.9, 0.3, 0.3).normalize(), hi = lin('#fff2d4'), lo = lin('#2c4670'), vein = lin('#5a6488'), moss = lin('#2f6a38'), q = new THREE.Color(), v = V3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    q.copy(lo).lerp(hi, sm(0, 0.85, v.fromBufferAttribute(n, i).dot(L))); q.multiplyScalar(0.72 + 0.28 * sm(-0.6, 0.5, Math.sin(Math.atan2(z, x) * 13 + y * 6)));
    q.lerp(vein, 0.55 * Math.pow(Math.max(0, Math.sin((x * 1.3 + y * 0.8 - z) * 7 + Math.sin(y * 9 + x * 5) * 2)), 8));
    q.lerp(moss, sm(0.25, 0.8, Math.sin(x * 9 + z * 5) * Math.sin(y * 7 - z * 8) + 0.5 * (1 - sm(0, 0.9, y)) + 0.25 * n.getY(i)) * (y < 1.1 ? 0.95 : 0.45));
    c.set([q.r, q.g, q.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}

// 人魚姫の影絵。門の灯りを背に、水面へ手を伸ばす
const maiden = () => pic('maiden', 1024, (g, s) => {
  g.clearRect(0, 0, s, s); g.scale(s / 1000, s / 1000); g.lineCap = g.lineJoin = 'round';
  const body = () => {
    const P1 = (d) => new Path2D(d);
    return [
      // 髪
      P1('M520 190 C600 140 690 180 700 270 C712 370 820 370 930 320 C880 420 780 440 720 420 C780 500 870 510 960 490 C880 590 740 570 680 500 C650 470 640 430 610 390 C590 350 570 320 540 310 C500 280 490 220 520 190 Z'),
      // 頭と首
      P1('M520 185 C560 185 575 225 562 258 C556 275 545 284 540 292 L548 325 L505 330 L508 295 C492 290 482 278 482 266 L466 254 L482 236 C480 206 494 185 520 185 Z'),
      // 胴と尾
      P1('M500 315 C540 310 580 330 590 365 C570 400 560 430 565 470 C580 520 620 560 610 640 C600 740 520 800 420 830 C360 848 320 870 300 900 C290 860 300 830 330 810 C390 776 470 740 490 670 C505 615 470 560 470 500 C470 455 490 420 485 385 C478 355 480 325 500 315 Z'),
      // 尾びれ
      P1('M318 868 C260 850 170 860 110 790 C130 890 200 930 270 925 C230 950 210 975 215 995 C300 990 340 940 340 890 Z'),
      // 上へ伸ばす腕と、胸元の腕
      P1('M505 340 C460 320 420 270 385 210 C365 175 345 140 318 108 C312 92 322 86 332 96 L348 112 L346 82 C356 74 362 82 364 92 L372 130 C390 165 420 225 455 265 C480 295 510 315 530 330 Z'),
      P1('M570 350 C590 400 575 460 525 480 L470 470 C455 462 460 450 475 452 L520 452 C545 435 550 400 540 370 Z'),
    ];
  };
  const parts = body();
  g.strokeStyle = 'rgba(255,240,190,.95)'; g.lineWidth = 18; for (const q of parts) g.stroke(q);
  g.fillStyle = '#10265a'; for (const q of parts) g.fill(q);
  g.strokeStyle = 'rgba(140,230,220,.7)'; g.lineWidth = 5;
  for (let i = 0; i < 9; i++) { const y = 540 + i * 30, x = 548 - i * i * 2.1; for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(x + k * 30, y + k * 8, 18, 0.2, Math.PI - 0.2); g.stroke(); } }
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(590 + i * 12, 240 + i * 28); g.quadraticCurveTo(720 + i * 10, 350 + i * 25, 890 - i * 6, 345 + i * 30); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(300, 885); g.quadraticCurveTo(220, 880, 130 + i * 35, 815 + i * 45); g.stroke(); }
});

// 貝と珊瑚の宮殿。正面をカメラに向けて、城の奥に重ねる
function palace(under, [x, z], y0, s) {
  const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = Math.PI / 4; g.scale.setScalar(s);
  const wm = wet(phys({ map: tower(0), emissiveMap: tower(1), emissive: '#ffb45a', emissiveIntensity: 1.8, vertexColors: true, roughness: 0.45, clearcoat: 0.4 }));
  const coral = wetC({ roughness: 0.35 }, { glow: 0.14 }), shell = wet(phys({ vertexColors: true, roughness: 0.2, clearcoat: 1, iridescence: 0.9, side: THREE.DoubleSide }), { glow: 0.16 });
  const walls = [], cor = [], dome = [], trim = [], pearls = [], lamps = [];
  const spire = (px, pz, r, h, c, roof) => {
    const t = new THREE.LatheGeometry([[1.15, -5], [1.15, 0], [0.96, 0.4], [0.9, h - 0.4], [1.14, h - 0.1], [1.14, h]].map(([a, b]) => new THREE.Vector2(a * r, b)), 24), u = t.attributes.uv, p = t.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(r * 1.5)), p.getY(i) / 7); walls.push(dye(T(t, px, 0, pz), c));
    // 巻貝の尖り屋根。ひだをねじる
    const d = new THREE.LatheGeometry([[1.3, 0], [1.36, 0.25], [1.05, 0.75], [0.92, 1.05], [0.66, 1.45], [0.56, 1.75], [0.33, 2.15], [0.25, 2.45], [0.02, 3.1]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 48), q = d.attributes.position, col = [];
    for (let i = 0; i < q.count; i++) { const vx = q.getX(i), vy = q.getY(i), vz = q.getZ(i), rib = Math.cos(Math.atan2(vz, vx) * 12 + vy / r * 4), k = 1 + 0.11 * rib; q.setXYZ(i, vx * k, vy, vz * k); const cc = blend(roof, '#fff0e4', sm(0.1, 1, rib) * 0.8); col.push(cc.r, cc.g, cc.b); }
    d.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); d.computeVertexNormals(); dome.push(T(d, px, h, pz));
    trim.push(T(new THREE.TorusGeometry(r * 1.34, 0.09, 4, 24), px, h + 0.05, pz, Math.PI / 2)); pearls.push([px, h + r * 3.25, pz, 0, 0, 0, r * 0.34]);
  };
  const wall = (w, h, px, pz, c) => { const b = new THREE.BoxGeometry(w, h + 5, 0.6), u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 7, u.getY(i) * (h + 5) / 7); walls.push(dye(T(b, px, (h - 5) / 2, pz), c)); for (let i = 0; i < w - 0.4; i += 0.8) pearls.push([px - w / 2 + 0.6 + i, h + 0.16, pz, 0, 0, 0, 0.22]); };
  spire(-4.2, 0, 1.15, 6.2, '#f4a0a8', '#3f8fc0'); spire(4.2, 0, 1.15, 6.2, '#f4a0a8', '#3f8fc0');
  spire(-7, -0.8, 0.9, 4.2, '#c8a0e0', '#e86a8a'); spire(7, -0.8, 0.9, 4.2, '#c8a0e0', '#e86a8a');
  spire(-2.3, -2.2, 0.85, 8.2, '#ffc0a8', '#8a70d0'); spire(2.3, -2.2, 0.85, 8.2, '#ffc0a8', '#8a70d0');
  wall(3.6, 2.6, -5.5, -0.4, '#ffb4a4'); wall(3.6, 2.6, 5.5, -0.4, '#ffb4a4'); wall(6, 4.4, 0, -1.4, '#d89ac0');
  // 大アーチと柱。金の輪と真珠でふちどる
  const R = 2.75, H = 3.6;
  for (const d of [-1, 1]) { cor.push(dye(T(new THREE.CylinderGeometry(0.46, 0.6, H + 4, 16, 1), d * R, (H - 4) / 2, 0.3), '#ff8f86')); trim.push(T(new THREE.CylinderGeometry(0.66, 0.5, 0.3, 16), d * R, H, 0.3)); for (let i = 0; i < 16; i++) pearls.push([d * R + Math.cos(i * 0.9) * 0.56, i * H / 16, 0.3 + Math.sin(i * 0.9) * 0.56, 0, 0, 0, 0.13]); }
  cor.push(dye(T(new THREE.TorusGeometry(R, 0.5, 12, 48, Math.PI), 0, H, 0.3), '#ff8f86'));
  trim.push(T(new THREE.TorusGeometry(R - 0.52, 0.09, 5, 28, Math.PI), 0, H, 0.62), T(new THREE.TorusGeometry(R + 0.52, 0.09, 5, 28, Math.PI), 0, H, 0.55));
  for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; pearls.push([Math.cos(a) * R, H + Math.sin(a) * R, 0.86, 0, 0, 0, i === 7 ? 0.42 : 0.22]); }
  // 頂の大きな扇貝と、左右の小さな扇貝
  for (const [px, py, pz, q] of [[0, H + R + 0.2, 0.1, 1.9], [-5.5, 2.7, -0.2, 1.1], [5.5, 2.7, -0.2, 1.1]]) {
    const f = new THREE.PlaneGeometry(1, 1, 72, 6), p = f.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) * 2.7, k = p.getY(i) + 0.5, rib = Math.cos(a * 16), m = q * k * (1 + 0.07 * Math.abs(Math.sin(a * 8))); p.setXYZ(i, Math.sin(a) * m, Math.cos(a) * m, rib * 0.1 * k * q + 0.2 * k * k); const cc = blend('#fff0dc', '#ff7fa0', sm(0.3, 1, k)).lerp(lin('#ffd070'), sm(0.4, 1, -rib) * 0.7); col.push(cc.r, cc.g, cc.b); }
    f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); f.computeVertexNormals(); dome.push(T(f, px, py, pz));
  }
  // 灯り。塔から門へ真珠の灯の綱を垂らす
  for (const [a, b] of [[[-7, 5, 0.4], [-4.2, 6.2, 1.3]], [[-4.2, 5.4, 1.3], [-R, H + 0.4, 1]], [[R, H + 0.4, 1], [4.2, 5.4, 1.3]], [[4.2, 6.2, 1.3], [7, 5, 0.4]]]) for (let i = 1; i < 8; i++) { const k = i / 8; lamps.push([mix(a[0], b[0], k), mix(a[1], b[1], k) - Math.sin(k * Math.PI) * 0.8, mix(a[2], b[2], k), 0, 0, 0, 0.14]); }
  const domeM = mesh(join(dome), shell), trimM = mesh(join(trim), phys({ color: '#e8b04a', metalness: 1, roughness: 0.25 })); domeM.castShadow = trimM.castShadow = false; g.add(mesh(join(walls), wm), mesh(join(cor), coral), domeM, trimM);
  g.add(many(new THREE.SphereGeometry(1, 8, 5), pearl(), pearls, false), many(new THREE.SphereGeometry(1, 8, 5), new THREE.MeshBasicMaterial({ color: '#fff0b8' }), lamps, false));
  g.add(many(bush(31, 4, 0.8, 0.17, 0.7, 1.5), coral, [[-3.3, -0.2, 1.2, 0, 0, 0, 1.3, 1.3, 1.3, '#ff6a80'], [3.4, -0.2, 1.2, 0, 2, 0, 1.3, 1.3, 1.3, '#ff9a5a'], [-7.6, 1, 0.3, 0, 1, 0, 1.2, 1.2, 1.2, '#b878ff'], [7.6, 1, 0.3, 0, 3, 0, 1.2, 1.2, 1.2, '#ff6a80'], [-5.2, 2.6, -0.3, 0, 4, 0, 0.8, 0.8, 0.8, '#ffb070'], [5.4, 2.6, -0.3, 0, 5, 0, 0.8, 0.8, 0.8, '#b878ff']]));
  // 門の奥の灯り
  const door = new THREE.Shape(); door.moveTo(-R, -2); door.lineTo(R, -2); door.lineTo(R, H); door.absarc(0, H, R, 0, Math.PI, false); door.closePath();
  g.add(fx(mesh(new THREE.ShapeGeometry(door, 32), glowMat({}, 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'varying vec2 vP; uniform float uT; void main() { float d = length((vP - vec2(0., 2.2)) / vec2(1., 1.45)) / 2.8, a = atan(vP.x, vP.y + .5), ray = .5 + .5 * sin(a * 19. + sin(a * 7. + uT * .7) * 2.); vec3 c = mix(vec3(1.35, 1.1, .68), vec3(.95, .42, .30), smoothstep(.05, .6, d)); c = mix(c, vec3(.22, .08, .34), smoothstep(.6, 1., d)); c += vec3(.45, .30, .12) * ray * ray * (1. - smoothstep(.15, .9, d)); gl_FragColor = vec4(c, 1.); }'), 0, 0, -0.55)));
  g.traverse((q) => { q.castShadow = false; }); under.add(g);
}
function castle(under, kit) {
  const { anim } = kit;
  palace(under, GATE, 11.7, 0.74); palace(under, [19, 34.6], 8.2, 0.55);
  const wall = (o = {}) => wet(phys({ map: tower(0), emissiveMap: tower(1), emissive: '#ffb45a', emissiveIntensity: 1.7, roughness: 0.45, clearcoat: 0.4, ...o }));
  const shellMat = wet(phys({ color: '#fff', roughness: 0.22, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.55, side: THREE.DoubleSide }), { glow: 0.06 });
  const gold = phys({ color: '#e8b04a', metalness: 1, roughness: 0.25 }), amber = phys({ color: '#ffb24a', emissive: '#ff8a1e', emissiveIntensity: 2.2, roughness: 0.2 });
  const TW = [[-1.5, 40.5, 1.15, 4.6, '#ff9c8c'], [-2.6, 45.8, 1.5, 6.4, '#f7a99a'], [-5.4, 42.4, 1.4, 6.2, '#d9808a'], [-5.6, 37.4, 1.4, 6.0, '#c9708a'], [0.4, 50.6, 1.35, 3.2, '#f7a99a', 6.2], [5.2, 52.4, 1.1, 2.4, '#ff9c8c', 5], [-1.6, 47.2, 1.0, 3.4, '#f08a80', 6.6], [10.5, 53, 1.3, 2.6, '#d9808a', 4.6]], base0 = 10.2, body = [], rims = [], roof = [], pearls = [];
  for (const [x, z, r, h, c, by = base0] of TW) {
    const g = new THREE.LatheGeometry([[1.22, 0.5 - by], [1.22, 0], [1.02, 0.35], [0.94, h * 0.5], [0.98, h - 0.5], [1.2, h - 0.12], [1.2, h]].map(([a, b]) => new THREE.Vector2(a * r, b)), 28), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(r * 1.3)), (p.getY(i)) / 7); body.push(dye(T(g, x, by, z), c));
    for (const [y, q] of [[0.02, 1.26], [h - 0.1, 1.24], [h * 0.52, 0.98]]) rims.push(T(new THREE.TorusGeometry(q * r, 0.06, 4, 28), x, by + y, z, Math.PI / 2));
    roof.push([x, by + h, z, r]); pearls.push([x, by + h + r * 2.75, z, 0, 0, 0, r * 0.3]);
  }
  const wm = wall({ vertexColors: true }), rimM = mesh(join(rims), gold); rimM.castShadow = false; under.add(mesh(join(body), wm), rimM, many(new THREE.SphereGeometry(1, 14, 10), pearl(), pearls, false));
  // ひだをねじった巻貝の屋根
  const spiral = new THREE.LatheGeometry([[1.3, 0], [1.38, 0.22], [1.05, 0.7], [0.9, 1.0], [0.64, 1.35], [0.54, 1.65], [0.3, 2.05], [0.22, 2.3], [0.02, 2.75]].map(([a, b]) => new THREE.Vector2(a, b)), 36), sp = spiral.attributes.position, sc = [];
  for (let i = 0; i < sp.count; i++) { const vx = sp.getX(i), vy = sp.getY(i), vz = sp.getZ(i), rib = Math.cos(Math.atan2(vz, vx) * 12 + vy * 4), k = 1 + 0.11 * rib, q = blend('#fff', '#8a8a8a', sm(-0.9, 0.6, -rib)); sp.setXYZ(i, vx * k, vy, vz * k); sc.push(q.r, q.g, q.b); }
  spiral.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sc), 3)); spiral.computeVertexNormals();
  const roofMat = wet(phys({ vertexColors: true, roughness: 0.2, clearcoat: 1, iridescence: 0.9, side: THREE.DoubleSide }), { glow: 0.14 });
  const roofs = many(spiral, roofMat, roof.map(([x, y, z, r], i) => [x, y, z, 0, i, 0, r, r, r, ['#3f8fc0', '#e86a8a', '#8a70d0'][i % 3]])); roofs.castShadow = false; under.add(roofs);
  // 回廊の壁と、ねじり柱、琥珀の灯
  const gal = (w, h, n) => { const g = new THREE.BoxGeometry(w, h, 0.5), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * n, u.getY(i) * h / 7); return g; };
  under.add(mesh(T(gal(8.6, 3.4, 1.2), 0.9, 12.4, 43.8, 0, Math.PI / 2), wall({ color: '#ff9f90' })), mesh(gal(3.6, 1.9, 0.5), wall({ color: '#ffb0a0' }), 14.2, 11.9, 39.2));
  const col = new THREE.CylinderGeometry(0.2, 0.24, 1, 14, 18), cp = col.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), k = 1 + 0.2 * Math.cos(3 * (Math.atan2(z, x) + y * 5)); cp.setXYZ(i, x * k, y + 0.5, z * k); } col.computeVertexNormals();
  const cs = [...[40.2, 42, 43.8, 45.6, 47.4].map((z) => [2.35, z, 2.7]), ...[3.4, 5.2].map((x) => [x, 39.55, 2.0]), ...[12.6, 14.2, 15.8].map((x) => [x, 39.65, 1.9])];
  under.add(many(col, wet(phys({ color: '#fff6ee', roughness: 0.18, clearcoat: 1 }), { glow: 0.05 }), cs.map(([x, z, h]) => [x, 11.35, z, 0, 0, 0, 1, h, 1]), false)); under.add(many(new THREE.SphereGeometry(0.24, 18, 12), amber, cs.map(([x, z, h]) => [x, 11.35 + h + 0.34, z]), false));
  under.add(many(new THREE.CylinderGeometry(0.36, 0.22, 0.2, 18), gold, cs.flatMap(([x, z, h]) => [[x, 11.35 + h + 0.06, z], [x, 11.44, z, Math.PI]]), false));
  const arch = []; for (const z of [41.1, 42.9, 44.7, 46.5]) arch.push(T(new THREE.TorusGeometry(0.88, 0.07, 6, 20, Math.PI), 2.35, 14.05, z, 0, Math.PI / 2)); under.add(mesh(join(arch), gold));
  // 大理石の少年の像と、隣の薔薇色の枝
  const y = 0.97, boy = [T(new THREE.CylinderGeometry(0.62, 0.72, 0.9, 28, 8), 0, 0.45), T(new THREE.CylinderGeometry(0.7, 0.7, 0.1, 28, 2), 0, 0.92), limb(V3(-0.12, y, 0), V3(-0.1, y + 0.8, 0), 0.09, 0.12, 8), limb(V3(0.14, y, 0.12), V3(0.1, y + 0.8, 0), 0.09, 0.12, 8), LATHE([[0.3, y + 0.55], [0.26, y + 0.8], [0.2, y + 1], [0.27, y + 1.35], [0.1, y + 1.5]], 20), limb(V3(0, y + 1.45, 0), V3(0, y + 1.66, 0), 0.075, 0.07, 8), T(new THREE.SphereGeometry(0.17, 18, 14), 0, y + 1.76, 0.02, 0, 0, 0, 0.92, 1.1, 1), T(new THREE.SphereGeometry(0.185, 14, 10), 0, y + 1.82, -0.04),
    limb(V3(0.25, y + 1.36, 0), V3(0.44, y + 1, 0.1), 0.07, 0.055, 8), limb(V3(0.44, y + 1, 0.1), V3(0.32, y + 0.95, 0.44), 0.055, 0.04, 8), limb(V3(-0.25, y + 1.36, 0), V3(-0.5, y + 1.6, 0.1), 0.07, 0.055, 8), limb(V3(-0.5, y + 1.6, 0.1), V3(-0.42, y + 2, 0.18), 0.055, 0.04, 8)];
  const st = mesh(carve(join(boy).rotateY(Math.PI / 4)), wet(phys({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, emissive: '#3a4458' }), { glow: 0.02 }), 13.4, 10.35, 37.6); st.scale.setScalar(1.5);
  { const p = st.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + 0.09 * Math.sin(Math.atan2(z, x) * 13 + p.getY(i) * 6); p.setXYZ(i, x * k, p.getY(i), z * k); } st.geometry.computeVertexNormals(); }
  const lit = new THREE.Mesh(T(new THREE.CylinderGeometry(0.35, 1.25, 7, 28, 1, true), 13.4, 14.2, 37.6), shaftMat('1., .9, .62', 'k = .13 * vU.y * (1. - .5 * vU.y) * (.7 + .3 * sin(vU.x * 44. + uT * 1.3));')); under.add(fx(lit));
  under.add(st, many(bush(14, 4, 0.75, 0.16, 1, 1.7), wet(phys({ roughness: 0.4, clearcoat: 0.4 }), { glow: 0.2 }), [[14.6, 10.2, 37.2, 0, 0, 0, 1.3, 1.3, 1.3, '#e8506e'], [2.2, 10.2, 38.6, 0, 1, 0, 1.5, 1.5, 1.5, '#e8506e']]));
}

// ---- イソギンチャク・破片・渦の底・クラゲ・泡の柱 ----
const G0 = {};
const grad = (g, a, b, y0, y1, pw = 1) => { const p = g.attributes.position, A = lin(a), B = lin(b), q = lin('#000'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { q.copy(A).lerp(B, Math.pow(cl((p.getY(i) - y0) / (y1 - y0)), pw)); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const feeler = (a, b) => grad(join([T(new THREE.CylinderGeometry(0.04, 0.085, 1, 4, 3, true), 0, 0.5), T(new THREE.SphereGeometry(0.08, 4, 3), 0, 1)]), a, b, 0, 1, 1.6);
const gilt = () => phys({ color: '#e7b24a', metalness: 0.9, roughness: 0.25 });
function anemone() {
  const g = new THREE.Group(), r = rng(71), l = [];
  g.add(mesh(LATHE([[1.9, -2.6], [2.3, -1.6], [2.5, -0.9], [3.1, -0.3], [3.46, -0.14]], 48), wet(phys({ map: polyp(), color: '#e0507a', roughness: 0.5, clearcoat: 0.4, side: THREE.DoubleSide })), 27.5, 12.4, 14));
  for (let i = 0; i < 330; i++) { const a = r() * TAU, q = 3.3 + r() * 0.55, x = Math.cos(a), z = Math.sin(a), back = 0.5 - 0.5 * (x + z) / Math.SQRT2, out = Math.abs(Math.atan2(x, z)); if (out < 0.62) continue; const rim = 12.4 + sm(0.3, 1, out) * 0.95, h = mix(0.4, 2.3, back ** 1.5) * (0.7 + r() * 0.5), t = 0.25 + r() * 0.35, w = 1 + r() * 0.5; l.push([27.5 + x * q, rim - 0.35, 14 + z * q, z * t, 0, -x * t, w, h, w]); }
  const m = many(feeler('#b0305e', '#ffd7a0'), wet(phys({ vertexColors: true, roughness: 0.35, clearcoat: 0.6 }), { glow: 0.5, bend: BEND(0.22, 1.2) }), l, false); m.userData.fx = true; g.add(m); return g;
}
function debris({ anim }) { // 沈む船の破片。沈む柱の奥側と横に浮く
  const r = rng(83), g = new THREE.Group(), wood = phys({ map: planks(), color: '#c9a27c', roughness: 0.5 });
  for (const [geo, mat, n] of [[new THREE.BoxGeometry(2.1, 0.09, 0.34), wood, 22], [new THREE.CylinderGeometry(0.34, 0.34, 0.8, 10), wood, 7], [new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20), gilt(), 9], [tube([[0, -1.6, 0], [0.5, -0.5, 0.1], [-0.3, 0.6, 0], [0.2, 1.6, 0.1]], 0.035, 12, 4), phys({ color: '#b99a6c', roughness: 0.9 }), 8]]) {
    const l = Array.from({ length: n }, () => { const a = -2.356 + (r() - 0.5) * 3.6, q = 4.4 + r() * 5; return [27.5 + Math.cos(a) * q, 14 + r() * 14.5, 14 + Math.sin(a) * q, r() * TAU, r() * TAU, 0.2 + r() * 0.5, 0.7 + r() * 0.6]; }), m = many(geo, mat, l.map(() => [0, 0, 0])); m.frustumCulled = false; g.add(m);
    anim.push((t) => { if (!G0.under?.visible) return; l.forEach((a, i) => { DUM.position.set(a[0] + 0.3 * Math.sin(t * 0.5 + a[3]), a[1] + 0.5 * Math.sin(t * 0.4 + a[4]), a[2]); DUM.rotation.set(a[3] + t * a[5], a[4] + t * a[5] * 0.7, a[3] * 2 + t * 0.2); DUM.scale.setScalar(a[6]); DUM.updateMatrix(); m.setMatrixAt(i, DUM.matrix); }); m.instanceMatrix.needsUpdate = true; });
  }
  return g;
}
function bubbleWrap({ anim }) {
  const m = fx(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), bubbleMat(1.5))); let s = 0;
  anim.push((t, w) => { const b = w.ball, on = (b.z < 17 && b.y < 28.6 && b.y > 13.6) || (b.z > 48 && b.y > 2.5 && b.y < 28.8 && Math.hypot(b.x - EYE[0], b.z - EYE[1]) < 1.6); s += ((on ? 0.66 : 0) - s) * 0.12; m.visible = s > 0.02; m.position.set(b.x, b.y, b.z); m.scale.set(s * (1 + 0.04 * Math.sin(t * 5)), s * (1 - 0.04 * Math.sin(t * 5)), s); }); return m;
}
function maw() { // 骨のような難破船と、つかみかかるポリプ
  const g = new THREE.Group(), r = rng(66), bone = wet(phys({ color: '#dfe6cf', roughness: 0.6, clearcoat: 0.2 }), { glow: 0.1 }), R = [], A = [];
  for (let i = 0; i < 9; i++) { const k = i / 8, s = 0.55 + 0.6 * Math.sin((k * 0.8 + 0.12) * Math.PI); R.push([mix(31.5, 39.5, k), 1.2 + k * 0.8, mix(43.6, 38, k), (r() - 0.5) * 0.14, 2.18 + (r() - 0.5) * 0.12, (r() - 0.5) * 0.14, s, s * (0.8 + r() * 0.5), s]); }
  g.add(many(tube([[-1.5, 3, 0], [-2.1, 1.7, 0], [-1.3, 0.3, 0], [0, 0, 0], [1.3, 0.3, 0], [2.1, 1.7, 0], [1.5, 3, 0]], 0.15, 24, 6), bone, R), mesh(join([limb(V3(30.6, 1.2, 44.2), V3(40.4, 2.1, 37.4), 0.24, 0.16, 8), limb(V3(35, 1.6, 41), V3(33.4, 8.6, 39.6), 0.2, 0.1, 8), limb(V3(32, 6.4, 40.6), V3(35.6, 6, 38.9), 0.1, 0.07, 6)]), bone));
  for (let i = 0; i < 900 && A.length < 170; i++) { const a = r() * TAU, q = 7.5 + r() * 3.4, x = EYE[0] + Math.cos(a) * q, z = EYE[1] + Math.sin(a) * q, back = 0.5 - 0.5 * (Math.cos(a) + Math.sin(a)) / Math.SQRT2, y = Math.max(land(x, z), 0.6), h = (1.6 + 3.2 * back) * (0.6 + r() * 0.6), t = 0.5 * r(), w = 1.4 + r(); if (y + h > 5 + back * 3.5 || !clear(x, z, y + h, 0.5)) continue; const low = back < 0.25 ? 0.5 : 1; A.push([x, y - 0.2, z, -Math.sin(a) * t, 0, Math.cos(a) * t, w, h * low, w]); }
  const m = many(feeler('#3a0d2a', '#ff5a50'), wet(phys({ vertexColors: true, roughness: 0.3, clearcoat: 0.7 }), { glow: 0.6, bend: BEND(0.3, 1.5) }), A, false); m.userData.fx = true; g.add(m); return g;
}
function lair({ anim }) {
  const g = new THREE.Group(), r = rng(91), y0 = 0.55, at = (deg, d) => [EYE[0] + d * Math.cos(deg * Math.PI / 180), EYE[1] + d * Math.sin(deg * Math.PI / 180)];
  const coins = [], gems = [], cups = [], chests = [], lids = [], bands = [], bones = [], jars = [], brew = [], halos = [];
  for (const [deg, d, s] of [[20, 9.2, 1.2], [47, 10.6, 1.5], [70, 8.6, 1], [96, 10.2, 1.1], [-8, 10.5, 0.9], [58, 12.8, 1.3]]) {
    const [x, z] = at(deg, d);
    for (let i = 0; i < 130; i++) { const a = r() * TAU, k = Math.sqrt(r()) * s; coins.push([x + Math.cos(a) * k, y0 + (s - k) * 0.75 + r() * 0.1, z + Math.sin(a) * k, (r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9, 1]); }
    for (let i = 0; i < 7; i++) { const a = r() * TAU, k = r() * s * 0.8; gems.push([x + Math.cos(a) * k, y0 + (s - k) * 0.75 + 0.16, z + Math.sin(a) * k, r(), r() * TAU, 0, 0.13, 0.13, 0.13, ['#ff5f8a', '#5fffd0', '#c88bff', '#8fb0ff'][i % 4]]); }
    cups.push([x + s * 0.6, y0 + 0.45, z - s * 0.3, r() - 0.5, 0, r() - 0.5, s * 0.8]);
  }
  for (const [deg, d, q] of [[33, 9.4, 0.4], [82, 11, -0.3]]) {
    const [x, z] = at(deg, d), turn = Math.PI / 4 + q, put = (geo, px, py, pz, rx = 0) => T(geo.applyMatrix4(new THREE.Matrix4().compose(V3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), V3(1, 1, 1))), x, y0, z, 0, turn);
    chests.push(put(new THREE.BoxGeometry(1.9, 0.9, 1.15), 0, 0.45, 0)); lids.push(put(new THREE.CylinderGeometry(0.58, 0.58, 1.9, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), 0, 1.45, -0.72, -1.15));
    for (const o of [-0.72, 0, 0.72]) bands.push(put(new THREE.BoxGeometry(0.14, 0.94, 1.19), o, 0.45, 0));
    for (let i = 0; i < 60; i++) { const px = (r() - 0.5) * 1.6, pz = (r() - 0.5) * 0.9, v = V3(px, 0, pz).applyAxisAngle(V3(0, 1, 0), turn); coins.push([x + v.x, y0 + 0.92 + r() * 0.2, z + v.z, r() - 0.5, 0, r() - 0.5, 1]); }
  }
  // 骨の柱（椎骨を積み、角を広げる）
  for (const [deg, d, n] of [[4, 8.8, 7], [108, 8.9, 8], [28, 12.4, 5], [78, 13, 6]]) {
    const [x, z] = at(deg, d), lean = (r() - 0.5) * 0.12;
    for (let i = 0; i < n; i++) { const y = y0 + 0.2 + i * 0.4, w = 0.5 - i * 0.025, px = x + lean * i; bones.push(T(new THREE.SphereGeometry(w, 9, 6), px, y, z, 0, 0, 0, 1, 0.42, 1), T(new THREE.CylinderGeometry(w * 0.45, w * 0.45, 0.4, 8), px, y + 0.18, z)); if (i % 2) for (const s of [-1, 1]) bones.push(limb(V3(px, y, z), V3(px + s * 0.75, y + 0.35, z - s * 0.75), 0.11, 0.015, 6)); }
    const top = y0 + 0.3 + n * 0.4; for (const s of [-1, 1]) bones.push(tube([[x + lean * n, top - 0.3, z], [x + s * 0.55, top + 0.2, z - s * 0.55], [x + s * 0.4, top + 0.85, z - s * 0.4]], 0.1, 10, 6));
    brew.push([x + lean * n, top + 0.25, z, 0, 0, 0, 0.22]); halos.push([x, y0 + 0.3, z, 0, 0, 0, 1.6]);
  }
  for (const [deg, d, s] of [[13, 8.4, 1], [40, 8.3, 0.8], [55, 9, 1.35], [63, 10.4, 0.9], [90, 8.5, 1.1], [42, 12.6, 1], [-4, 9.8, 0.75], [101, 11.8, 0.85], [22, 11, 0.9]]) {
    const [x, z] = at(deg, d); jars.push([x, y0, z, (r() - 0.5) * 0.25, r() * TAU, (r() - 0.5) * 0.25, s]); brew.push([x, y0 + 1.62 * s, z, 0, 0, 0, 0.18 * s]); halos.push([x, y0 + 0.28 + r() * 0.04, z, 0, 0, 0, 1.9 * s]);
  }
  const goldM = phys({ color: '#ffcc4a', metalness: 0.9, roughness: 0.24, emissive: '#7a4e00', emissiveIntensity: 0.35 });
  const jar = LATHE([[0.001, 0], [0.34, 0.02], [0.62, 0.4], [0.68, 0.78], [0.5, 1.12], [0.24, 1.34], [0.22, 1.5], [0.36, 1.6], [0.28, 1.64]], 24), jp = jar.attributes.position, jc = [];
  for (let i = 0; i < jp.count; i++) { const y = jp.getY(i), a = Math.atan2(jp.getZ(i), jp.getX(i)), rune = y > 0.55 && y < 0.95 && Math.sin(a * 9) * Math.sin(y * 24) > 0.1, c = lin(rune ? '#ffb8ff' : y > 1.45 ? '#e0a8ff' : y > 0.5 && y < 1 ? '#22093f' : '#561c92'); jc.push(c.r, c.g, c.b); }
  jar.setAttribute('color', new THREE.BufferAttribute(new Float32Array(jc), 3));
  g.add(many(new THREE.CircleGeometry(0.19, 5).rotateX(-Math.PI / 2), goldM, coins, false), many(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), gems, false), many(LATHE([[0.001, -0.5], [0.3, -0.46], [0.08, -0.36], [0.07, 0], [0.3, 0.12], [0.42, 0.5]], 16), goldM, cups, false));
  g.add(mesh(join(chests), wet(phys({ color: '#6a3420', roughness: 0.4, clearcoat: 0.7 }), { glow: 0.06 })), mesh(join(lids), wet(phys({ color: '#7a3c24', roughness: 0.4, clearcoat: 0.7, side: THREE.DoubleSide }), { glow: 0.06 })), mesh(join(bands), goldM));
  const boneM = mesh(join(bones), wet(phys({ color: '#cfc6e0', roughness: 0.45, clearcoat: 0.4 }), { glow: 0.07 })); boneM.castShadow = false; g.add(boneM);
  g.add(many(jar, phys({ vertexColors: true, roughness: 0.18, clearcoat: 1, emissive: '#6a20a8', emissiveIntensity: 0.22, metalness: 0.25, iridescence: 0.8 }), jars, false), many(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#d68cff' }), brew, false));
  const vs = 'varying vec2 vP; void main() { vP = position.xz; vec4 q = vec4(position, 1.); \n#ifdef USE_INSTANCING\n q = instanceMatrix * q; \n#endif\n gl_Position = projectionMatrix * modelViewMatrix * q; }';
  g.add(fx(many(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), glowMat({ blending: THREE.AdditiveBlending }, vs, 'varying vec2 vP; void main() { float d = length(vP); gl_FragColor = vec4(vec3(.55, .16, .9) * pow(max(0., 1. - d), 1.6) * .75, 1.); }'), halos, false)));
  // 渦の光が、まわりの海底を回りながら照らす
  const light = mesh(new THREE.RingGeometry(5.5, 16, 72, 4).rotateX(-Math.PI / 2), glowMat({ blending: THREE.AdditiveBlending }, vs, 'uniform float uT; varying vec2 vP; void main() { float d = length(vP), a = atan(vP.y, vP.x), s = pow(max(0., .5 + .5 * sin(a * 5. + d * 1.1 - uT * 2.6)), 4.), f = smoothstep(5.5, 7.5, d) * smoothstep(16., 8., d); gl_FragColor = vec4(mix(vec3(.10, .75, .80), vec3(.50, .20, .85), smoothstep(8., 13., d)) * f * (.07 + .34 * s), 1.); }'), EYE[0], 0.95, EYE[1]);
  g.add(fx(light)); return g;
}
function jellies() {
  const J = [[36, 8, 44, 1.1], [40.5, 8, 43, 0.8], [23.5, 8, 49.5, 0.9], [25, 10.5, 42.5, 0.7], [33, 12, 41, 1.3], [43.5, 7, 40.5, 0.9], [21.5, 8, 54, 0.8], [29, 14, 40, 0.9], [36, 13, 48, 0.7], [37.5, 17, 46.5, 1], [26, 19, 45.5, 0.8], [22, 20, 9, 1], [31.5, 17, 7.5, 1.2], [20, 16, 13, 0.7]].map(([x, y, z, s]) => [x, y, z, 0.12, x, 0.1, s]), g = new THREE.Group();
  const PU = 'float pu = sin(uT * 1.7 + ph); p.y += .25 * sin(uT * .7 + ph * 1.3);', TINT = 'vec3 jc = mix(vec3(.25, 1., .86), mix(vec3(1., .42, .72), vec3(.62, .5, 1.), step(.5, sin(vK * 3.1))), step(-.1, sin(vK * 1.7)));';
  const bell = LATHE([[0.001, 0.92], [0.3, 0.88], [0.62, 0.7], [0.86, 0.4], [0.98, 0.08], [1, -0.06], [0.9, 0.02], [0.66, 0.2], [0.3, 0.34], [0.001, 0.4]], 18), strands = join(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, q = i % 3 ? 0.84 : 0.22, h = 2 + (i * 5 % 4) * 0.4; return T(new THREE.PlaneGeometry(i % 3 ? 0.035 : 0.16, 1, 1, 12), Math.cos(a) * q, -h / 2, Math.sin(a) * q, 0, -a, 0, 1, h, 1); }));
  g.add(many(bell, veil(PU + ' float rr = 1. - p.y; p.xz *= 1. + .16 * pu * rr; p.y += .1 * pu * rr;', TINT + ' float st = pow(max(0., .5 + .5 * cos(atan(vP.z, vP.x) * 8.)), 6.); c = vec4(jc * (pow(f, 1.7) * 1.25 + .12 + st * .35 * smoothstep(.9, .1, vP.y) + exp(-dot(vP.xz, vP.xz) * 9.) * .7), 1.);'), J, false), many(strands, veil(PU + ' float dn = -p.y; p.x += sin(uT * 1.5 + ph + p.y * 2.4) * .16 * dn; p.z += cos(uT * 1.2 + ph + p.y * 2.) * .16 * dn;', TINT + ' c = vec4(jc * .5 * exp(vP.y * .75), 1.);'), J, false));
  return fx(g);
}
function column({ anim }) {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.15, 28.6, 36, 1, true), shaftMat('.40, 1., .86', 'float a = vU.x * 6.2832; k = .10 + .34 * pow(max(0., .5 + .5 * sin(a * 4. + vL.y * .9 - uT * 4.2)), 3.) + .22 * pow(max(0., .5 + .5 * sin(a * 7. - vL.y * 1.7 - uT * 6.)), 5.); k *= 1.9 * e * e * e * smoothstep(0., .06, vU.y) * smoothstep(1., .93, vU.y);')), b = risers(190, 1.15, 28.4, 0.2, 6.4, 9, 1.1);
  m.position.set(0, 15.3, 0); b.position.set(0, 0.9, 0); g.position.set(EYE[0], 0, EYE[1]); g.add(fx(m), b); let s = 0.3; anim.push((t, w) => { const o = w.ball, on = o.y > 1 && o.y < 31 && Math.hypot(o.x - EYE[0], o.z - EYE[1]) < 1.7; s += ((on ? 1 : 0.3) - s) * 0.07; g.scale.set(s, 1, s); }); return g;
}

// ---- 夜明けの海・ゴール ----
function ascent({ anim }) { // 渦で昇る間だけ、画面の左奥を人魚の影が泳ぎ上がる。玉には重ならない位置
  const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), new THREE.MeshBasicMaterial({ map: maiden(), transparent: true, depthWrite: false, depthTest: false, opacity: 0 })));
  m.lookAt(1, 0.98, 1); m.renderOrder = 20; m.frustumCulled = false; m.visible = false;
  anim.push((t, w) => {
    const b = w.ball, k = b.z > 46 && b.x > 27 ? sm(11, 14, b.y) * (1 - sm(24, 27.5, b.y)) : 0;
    m.visible = k > 0.01; if (!m.visible) return;
    const up = sm(11, 27.5, b.y);
    m.material.opacity = 0.95 * k; m.position.set(b.x - 4.9, b.y + 0.4 + 2 * up + 0.2 * Math.sin(t * 1.6), b.z + 3.5);
  });
  return m;
}
function breach({ anim }) { // 玉が海面を破る所に、水の王冠と光の柱を立てる
  const g = new THREE.Group(), r = rng(73), N = 150; g.position.set(EYE[0], 29, EYE[1]);
  const crown = new THREE.CylinderGeometry(4.3, 3.3, 1, 144, 4, true), p = crown.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), tip = Math.pow(Math.abs(Math.sin(a * 9)), 6); p.setY(i, k * (0.35 + 0.65 * tip + 0.12 * Math.sin(a * 23))); }
  const cm = glowMat({ side: THREE.DoubleSide }, 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'varying vec3 vP; uniform float uO, uT; void main() { float st = .7 + .3 * sin(atan(vP.z, vP.x) * 70. + vP.y * 9. - uT * 8.); gl_FragColor = vec4(mix(vec3(.06, .42, .66), vec3(.82, .97, 1.), smoothstep(.25, 1., vP.y)) * (.75 + .3 * st), uO * (.82 - .5 * smoothstep(.2, 1., vP.y)) * st); }', { uT: U.t, uO: { value: 0 } });
  const cup = new THREE.Mesh(crown, cm); cup.frustumCulled = false;
  const drop = many(new THREE.SphereGeometry(0.17, 10, 8).scale(1, 1.6, 1), bubbleMat(2.2), Array.from({ length: N }, () => [0, 0, 0]), false); drop.frustumCulled = false;
  const D = Array.from({ length: N }, () => [r() * TAU, 3.4 + r() * 3.4, 4 + r() * 7, 0.5 + r() * r() * 1.3]);
  const pm = shaftMat('1., .93, .68', 'k = uO * (.3 + .7 * pow(.5 + .5 * sin(vU.x * 62.8 + uT), 3.)) * (1. - vU.y) * smoothstep(0., .04, vU.y);'); pm.uniforms.uO = { value: 0 }; pm.fragmentShader = 'uniform float uO;\n' + pm.fragmentShader;
  const pillar = new THREE.Mesh(T(new THREE.CylinderGeometry(3.2, 2, 20, 48, 1, true), 0, 10), pm); pillar.frustumCulled = false;
  g.add(fx(cup), fx(drop), fx(pillar));
  let t0 = -99, under_ = false;
  anim.push((t, w) => {
    const b = w.ball, up = b.z > 30 && b.y > 28.4;
    if (t < t0 - 1) t0 = -99; if (up && under_) t0 = t; under_ = b.z > 30 && b.y <= 28.4;
    const q = t - t0, on = q >= 0 && q < 3.2; cup.visible = drop.visible = on;
    const rise = b.z > 46 && b.x > 27 ? sm(14, 24, b.y) * (1 - sm(30.6, 31.2, b.y)) : 0;
    pm.uniforms.uO.value = Math.max(rise * 0.55, on ? 0.45 * (1 - sm(1.2, 3.2, q)) : 0); pillar.visible = pm.uniforms.uO.value > 0.01;
    if (!on) return;
    const k = Math.min(1, q / 0.35); cup.scale.set(0.55 + 0.45 * k + q * 0.12, 0.2 + 2.9 * k * Math.max(0, 1 - q / 2.6), 0.55 + 0.45 * k + q * 0.12); cm.uniforms.uO.value = 1 - sm(1.4, 2.6, q);
    D.forEach(([a, v, u, s], i) => { const h = u * q - 4.5 * q * q, m = 2.4 + v * q * 0.7; DUM.position.set(Math.cos(a) * m, h, Math.sin(a) * m); DUM.rotation.set(0, 0, 0); DUM.scale.setScalar(h > -0.5 ? s : 0.001); DUM.updateMatrix(); drop.setMatrixAt(i, DUM.matrix); }); drop.instanceMatrix.needsUpdate = true;
  });
  return g;
}
function morning({ anim }) { // 朝の海から立つ泡の粒と、水に映る虹の輪、浮かぶ花
  const g = new THREE.Group(), r = rng(557), N = 90, B = [];
  while (B.length < N) { const x = 9 + r() * 34, z = 28 + r() * 26; if (pathY(x, z, 1.2) > -50 || (x > 20 && x < 29 && z > 35 && z < 45)) continue; B.push([x, z, r() * 6, 0.1 + r() * r() * 0.55]); }
  const m = fx(many(new THREE.SphereGeometry(1, 16, 12), bubbleMat(1.6), B.map(([x, z]) => [x, 29.4, z]), false)); m.frustumCulled = false; g.add(m);
  anim.push((t) => { B.forEach(([x, z, o, s], i) => { const h = (t * 0.45 + o) % 6, k = s * Math.min(1, h * 1.5, (6 - h) * 0.8); DUM.position.set(x + Math.sin(t + o) * 0.2, 29.1 + h * 0.55, z); DUM.rotation.set(0, 0, 0); DUM.scale.setScalar(Math.max(0.01, k)); DUM.updateMatrix(); m.setMatrixAt(i, DUM.matrix); }); m.instanceMatrix.needsUpdate = true; });
  const bow = (x, z, rad, o) => { const q = new THREE.Mesh(new THREE.RingGeometry(rad * 0.86, rad, 72).rotateX(-Math.PI / 2), glowMat({ blending: THREE.AdditiveBlending }, 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `varying vec2 vP; uniform float uT; void main() { float k = (length(vP) / ${rad.toFixed(1)} - .86) / .14; vec3 c = .55 + .45 * cos(6.283 * (k * .85 + vec3(0., .67, .33))); float a = sin(k * 3.14159) * (.13 + .07 * sin(atan(vP.y, vP.x) * 9. + uT * 1.4 + ${o.toFixed(1)})); gl_FragColor = vec4(c * a, 1.); }`, { uT: U.t })); q.position.set(x, 29.45, z); return fx(q); };
  g.add(bow(24.5, 40, 9, 0), bow(31.5, 52, 7.5, 2));
  const petal = join([0, 1, 2, 3, 4, 5].map((i) => dye(T(T(new THREE.SphereGeometry(1, 10, 6), 0.55, 0.1, 0, 0, 0, 0.35, 0.55, 0.09, 0.26), 0, 0, 0, 0, i * TAU / 6, 0), '#ffffff'))), F = [];
  while (F.length < 46) { const x = 8 + r() * 36, z = 28 + r() * 28; if (pathY(x, z, 1) < -50) F.push([x, 29.35, z, 0, r() * TAU, 0, 0.45 + r() * 0.5, 0.6, 0.45 + r() * 0.5, ['#ffd0e0', '#fff4d0', '#ffb8a0', '#e8d0ff'][(r() * 4) | 0]]); }
  g.add(fx(many(petal, phys({ color: '#fff', roughness: 0.4, emissive: '#80405a', emissiveIntensity: 0.6 }), F, false)));
  return g;
}
function daybreak({ anim }) {
  const g = new THREE.Group(), r = rng(95), puffs = [];
  for (const [x, y, z, w] of [[17, 29.7, 28, 7.5], [24, 29.9, 27.5, 9], [30.5, 29.8, 31, 7], [36, 29.7, 36, 8], [13, 29.9, 34, 8.5], [15.5, 29.4, 43, 6.5], [39, 29.5, 45, 7]]) for (let i = 0; i < 13; i++) { const u = i / 12 - 0.5, q = w * (0.2 - 0.22 * u * u) * (0.75 + r() * 0.5), a = u * w * 0.85 + (r() - 0.5) * 0.5, b = (r() - 0.5) * w * 0.2; puffs.push([x + a * 0.71 + b * 0.71, y + q * 0.25 + r() * 0.15, z - a * 0.71 + b * 0.71, 0, 0, 0, q, q * 0.68, q]); }
  const mist = many(new THREE.SphereGeometry(1, 10, 7), glowMat({ depthWrite: false, blending: THREE.NormalBlending }, 'varying vec3 vN, vV, vW; varying float vU; void main() { vec4 q = instanceMatrix * vec4(position, 1.); vW = q.xyz; vec4 mv = modelViewMatrix * q; vN = normalize(normalMatrix * mat3(instanceMatrix) * (position / vec3(1., .46, 1.))); vV = -mv.xyz; vU = position.y; gl_Position = projectionMatrix * mv; }', 'varying vec3 vN, vV, vW; varying float vU; void main() { float nz = sin(vW.x * 3.7 + sin(vW.z * 2.9)) * sin(vW.z * 4.3 + sin(vW.y * 5.1 + vW.x * 2.1)); float f = abs(dot(normalize(vN), normalize(vV))), h = smoothstep(-.6, .9, vU); vec3 c = mix(vec3(.42, .24, .56), vec3(.98, .58, .50), smoothstep(.0, .55, h)); c = mix(c, vec3(1.15, 1.05, .88), smoothstep(.45, .92, h)); c += vec3(1., .72, .30) * pow(1. - f, 2.) * h; c *= 1. + nz * .09; gl_FragColor = vec4(c, smoothstep(.05, .75, f + nz * .22) * .9); }'), puffs, false);
  mist.frustumCulled = false; g.add(fx(mist));
  // 空の娘たち。光でできた、透きとおる衣の姿
  const robe = join([LATHE([[0.62, -1.5], [0.42, -0.9], [0.24, -0.2], [0.17, 0.15], [0.23, 0.5], [0.1, 0.66]], 24), T(new THREE.SphereGeometry(0.15, 16, 12), 0, 0.86, 0), limb(V3(0.2, 0.52, 0), V3(0.62, 0.84, 0.16), 0.06, 0.035, 8), limb(V3(0.62, 0.84, 0.16), V3(0.86, 1.22, 0.2), 0.035, 0.02, 8), limb(V3(-0.2, 0.52, 0), V3(-0.66, 0.7, 0.18), 0.06, 0.035, 8), limb(V3(-0.66, 0.7, 0.18), V3(-0.98, 1, 0.2), 0.035, 0.02, 8)]);
  g.add(fx(many(robe, veil('float dn = max(0., .3 - p.y); p.x += sin(uT * 1.1 + ph + p.y * 2.2) * .14 * dn * dn; p.z -= dn * dn * .22; p.y += .16 * sin(uT * .8 + ph);', 'c = vec4(mix(vec3(1., .62, .52), vec3(1., .95, .78), .5 + .5 * vP.y) * (pow(f, 1.3) * 1.7 + .26) * smoothstep(-1.5, -.5, vP.y), 1.);'), [[21.5, 33.4, 40.5, 1.1], [23.6, 34.6, 36, 1.25], [27.4, 33.8, 37.4, 1.05], [32, 33.2, 42, 1.1], [19.2, 33, 44, 0.95], [34.5, 33.4, 46.5, 1], [28.5, 35, 34.5, 1.2]].map(([x, y, z, s]) => [x, y, z, 0, Math.PI / 4, 0, s]), false)));
  const sh = [dye(T(new THREE.SphereGeometry(1, 28, 10, 0, TAU, Math.PI / 2, Math.PI / 2), 0, 0, 0, 0, 0, 0, 2.6, 1, 0.75), '#8a4a3a'), dye(T(new THREE.CircleGeometry(1, 28), 0, 0.01, 0, -Math.PI / 2, 0, 0, 2.6, 0.75, 1), '#e8b98a')];
  for (const [x, h] of [[-0.9, 3.4], [0.7, 4.2]]) { sh.push(dye(limb(V3(x, 0, 0), V3(x, h, 0), 0.07, 0.04, 7), '#6a3a2a')); for (const [y, q] of [[h * 0.33, 1.15], [h * 0.72, 0.8]]) sh.push(dye(T(new THREE.CylinderGeometry(1.1, 1.25, h * 0.33, 10, 1, true, Math.PI / 2 - 0.62, 1.24), x - 1.05, y, 0, 0, 0, 0, 1, 1, q), '#fff6ea')); }
  const ship = mesh(join(sh), phys({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })); ship.scale.setScalar(1.15); g.add(ship); anim.push((t) => { ship.position.set(17, 29.3 + 0.08 * Math.sin(t), 37); ship.rotation.set(0.04 * Math.sin(t * 0.9), 0.5, 0.03 * Math.sin(t * 0.7)); }); return g;
}
function haven(G, { anim }) { // 真珠の寝床。奥に立つ貝と、まわる泡の輪
  const g = new THREE.Group(), ring = new THREE.Group(); g.position.set(G.x + G.w / 2, G.h + 0.01, G.z + G.d / 2);
  const beam = new THREE.Mesh(T(new THREE.CylinderGeometry(1.5, 1.35, 6, 40, 1, true), 0, 3), shaftMat('1., .85, .62', 'k = .22 * pow(max(0., 1. - vU.y), 1.6) * (.7 + .3 * sin(vU.x * 50. + uT * 2.));'));
  ring.add(many(new THREE.SphereGeometry(0.16, 16, 12), bubbleMat(1.4), Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [Math.cos(a) * 1.7, 0.5 + 0.35 * Math.sin(a * 3), Math.sin(a) * 1.7, 0, 0, 0, 0.7 + (i % 3) * 0.35]; }), false));
  g.add(mesh(new THREE.CylinderGeometry(1.42, 1.5, 0.05, 56), pearl()), mesh(new THREE.TorusGeometry(1.52, 0.07, 10, 60).rotateX(Math.PI / 2), gilt()), fx(beam), fx(ring)); anim.push((t) => { ring.rotation.y = t * 0.5; });
  // 朝日の光条と虹色の大貝で、終点を遠くから見分けさせる。台の側面は金の帯と下がり真珠
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), glowMat({ blending: THREE.AdditiveBlending }, 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'varying vec2 vP; uniform float uT; void main() { float q = length(vP) / 8.5, a = atan(vP.y, vP.x); float k = smoothstep(1., .25, q) * smoothstep(.18, .3, q) * pow(.5 + .5 * sin(a * 18. + uT * .5), 3.); gl_FragColor = vec4(vec3(1., .72, .32) * k * .6, 1.); }', { uT: U.t }));
  sun.position.y = -0.95; g.add(fx(sun));
  const fan = new THREE.Group(), sh = new THREE.PlaneGeometry(1, 1, 110, 14), p = sh.attributes.position, col = [], tip = [];
  const rim = (a) => 3.7 * (1 + 0.09 * Math.abs(Math.sin(a * 5.2)));
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) * 3, k = p.getY(i) + 0.5, q = rim(a) * k, rib = Math.cos(a * 20.8);
    p.setXYZ(i, Math.sin(a) * q, Math.cos(a) * q, rib * 0.16 * k + 0.7 * k * k);
    const c = blend('#fff3e6', '#ff8fa8', sm(0.25, 0.85, k)).lerp(lin('#b98cff'), sm(0.82, 1, k)).lerp(lin('#ffd070'), sm(0.55, 0.95, -rib) * 0.75);
    col.push(c.r, c.g, c.b);
  }
  sh.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); sh.computeVertexNormals();
  for (let i = -4; i <= 4; i++) { const a = i * 0.302, q = rim(a); tip.push([Math.sin(a) * q, Math.cos(a) * q, 0.75]); }
  fan.add(mesh(sh, phys({ vertexColors: true, roughness: 0.18, clearcoat: 1, iridescence: 1, emissive: '#5a2a3a', emissiveIntensity: 0.45, side: THREE.DoubleSide })), many(new THREE.SphereGeometry(0.24, 16, 12), pearl(), tip, false), mesh(new THREE.SphereGeometry(0.6, 24, 18), pearl(), 0, 0.3, 0.4));
  fan.position.set(-G.w / 2 - 0.3, -0.4, -G.d / 2 - 0.3); fan.rotation.set(-0.35, Math.PI / 4, 0, 'YXZ'); g.add(fan);
  const drop = [];
  for (let i = 0; i <= 8; i++) { const k = i / 8 - 0.5, y = -0.45 - 0.25 * Math.sin((i % 4) / 4 * Math.PI); drop.push([k * G.w, y, G.d / 2 + 0.12], [G.w / 2 + 0.12, y, k * G.d]); }
  g.add(many(new THREE.SphereGeometry(0.17, 14, 10), pearl(), drop, false), mesh(new THREE.BoxGeometry(G.w, 0.14, 0.1), gilt(), 0, -0.16, G.d / 2 + 0.07), mesh(new THREE.BoxGeometry(0.1, 0.14, G.d), gilt(), G.w / 2 + 0.07, -0.16, 0));
  return g;
}

// ---- 床の色・光・組み立て ----
function paint(s, u, v, [x, y, z]) {
  const n = s.skin || s.mat, e = Math.abs(v - 0.5) * 2;
  if (n === 'deck') return blend('#ffedd6', '#5a3824', sm(0.88, 1, Math.max(Math.abs(u - 0.5) * 2, e)));
  if (n === 'mast') return blend('#ffe0b8', '#8a5c3a', sm(0.5, 1, e));
  if (n === 'wave') return blend('#0f7f80', '#46bfae', 0.5 + 0.5 * Math.sin(u * 60)).lerp(lin('#e6fbf4'), sm(0.72, 0.98, e));
  if (n === 'dawn') return blend('#f2a878', '#c878b0', 0.5 + 0.5 * Math.sin(u * 30)).lerp(lin('#8fd8d0'), 0.5 * sm(0.3, 1, Math.sin(u * 17 + 2))).lerp(lin('#fff4e0'), sm(0.74, 0.98, e));
  if (n === 'anemone') { const k = Math.hypot(x - 27.5, z - 14) / 3.4; return blend('#f0b98a', '#e0586a', sm(0.15, 0.75, k)).lerp(lin('#9c1f4a'), sm(0.75, 1, k) * 0.8).lerp(lin('#ffd9b0'), 0.3 * (0.5 + 0.5 * Math.cos(Math.atan2(z - 14, x - 27.5) * 12)) * sm(0.2, 0.5, k)); }
  if (n === 'coral') return blend('#ffd27a', '#b8701c', sm(0.45, 1, e));
  if (n === 'slide') return blend(Math.floor(u * 24) % 2 ? '#8fe0da' : '#7a72d0', '#2a2466', sm(0.72, 1, e));
  if (n === 'whirl') return blend('#04222c', '#2f9c92', sm(0.1, 1, Math.hypot(x - EYE[0], z - EYE[1]) / 7));
  return blend('#cf9c58', '#9a6a36', e);
}
const LOOK = { // 霧の色,近,遠, 日の強さ,色, 空の強さ,空,地, ふちの強さ,色, 滲み, ゆらめき, 光の筋
  storm: ['#081c2a', 14, 46, 2.2, '#b4dcea', 0.34, '#6fa6ba', '#0a1a22', 1.5, '#8fd8ff', 0.36, 0, 0],
  gold: ['#4a9878', 3, 25, 2.9, '#ffe0a0', 0.5, '#ffeab0', '#0e5a58', 1.6, '#ffd070', 0.46, 1.0, 1.25],
  open: ['#0e7f80', 2.5, 20, 2.5, '#e8ffe8', 0.5, '#8ff0e0', '#0a3a58', 1.2, '#9ffff0', 0.4, 0.95, 1],
  reef: ['#0a5866', 3, 21, 2.1, '#e4fff2', 0.42, '#8ff0e0', '#10305c', 1.3, '#9ffff0', 0.4, 1.0, 0.8],
  hall: ['#182070', 3, 22, 1.8, '#c0ccff', 0.55, '#7088ff', '#1c1448', 1.6, '#70f4ff', 0.6, 0.95, 0.4],
  maw: ['#0c0e40', 3, 19, 1.5, '#94b4ff', 0.55, '#5868e0', '#1a0c34', 1.3, '#b890ff', 0.66, 0.6, 0.15],
  dawn: ['#c8707e', 16, 52, 2.6, '#ffc98a', 0.34, '#c9a0d8', '#3a1f52', 1.4, '#ff9a78', 0.42, 0, 0],
};
const NUM = Object.fromEntries(Object.entries(LOOK).map(([k, v]) => [k, v.flatMap((q) => (typeof q === 'string' ? lin(q).toArray() : [q]))])); // 霧0-2 近3 遠4 日5,6-8 空9,10-12,13-15 縁16,17-19 滲み20 ゆらめき21 筋22
let S0 = null, last = 0;
function mood(t, w, env) {
  const b = w.ball, menu = env.camera.position.length() > 45, up = sm(27.6, 29.3, b.y), late = b.z > 30 ? 1 : 0, deep = 1 - up, M = sm(19, 27, b.x) * sm(38, 44, b.z) * (1 - sm(6, 22, b.y)), H = sm(29, 33, b.z) * (1 - sm(16, 21, b.x)), O = sm(14, 23, b.y), G = sm(20, 27.5, b.y);
  const W = Object.entries({ storm: up * (1 - late), dawn: up * late, maw: deep * M, hall: deep * (1 - M) * H * (1 - O), gold: deep * (1 - M) * G, open: deep * (1 - M) * O * (1 - G), reef: deep * (1 - M) * (1 - H) * (1 - O) }), N = NUM.storm.map((_, i) => W.reduce((s, [k, q]) => s + NUM[k][i] * q, 0));
  const k = !S0 || w.t < last ? 1 : 1 - Math.exp(-Math.max(env.dt || 0, w.t - last) * 3); last = w.t; const S = S0 = S0 ? S0.map((q, i) => mix(q, N[i], k)) : N;
  const f = w.t % 5.3, fl = up * (1 - late) * (f < 0.07 ? 1 : f > 0.15 && f < 0.55 ? 1 - (f - 0.15) / 0.4 : 0);
  env.haze.color.setRGB(S[0], S[1], S[2]); env.haze.near = S[3]; env.haze.far = S[4]; U.haze.value.copy(env.haze.color);
  env.sun.intensity = S[5] + fl * 1.5; env.sun.color.setRGB(S[6], S[7], S[8]); env.fill.intensity = S[9] + fl * 0.3; env.fill.color.setRGB(S[10], S[11], S[12]); env.fill.groundColor.setRGB(S[13], S[14], S[15]); env.rim.intensity = S[16]; env.rim.color.setRGB(S[17], S[18], S[19]); env.bloom.strength = S[20];
  U.t.value = t; U.ca.value = S[21]; if (U.shaft) U.shaft.value = S[22]; U.deep.value = 1 - S[22]; U.ball.value.set(b.x, b.y, b.z); U.flash.value = fl; U.dawn.value = late; U.storm.value = 1 - late; U.gold.value = G; U.rise.value = !menu && late && b.z > 46 && b.x > 27 ? sm(9, 17, b.y) * (1 - sm(28.6, 29.6, b.y)) : 0; U.op.value = menu ? 0.3 : b.y < (late ? 26 : 11) ? 0 : mix(0.1, 1, sm(28.3, 29.5, b.y));
  const { under, storm, dawn, drops } = G0; if (!under) return;
  under.visible = menu || b.y < 29.9; storm.visible = menu || (b.y > 14 && !late); drops.visible = b.y > 28.6 && !late; dawn.visible = menu || (b.y > 16 && !!late);
}
function build(kit) {
  const { group, fixed } = kit, under = new THREE.Group(), storm = new THREE.Group(), dawn = new THREE.Group(), drops = rain(), fm = wet(phys({ metalness: 0.55, roughness: 0.25, side: THREE.DoubleSide }), { head: FISH_HEAD, turn: FISH_TURN, bend: FISH_BEND, glow: 0.22 });
  U.map.value ||= web(); Object.assign(G0, { under, storm, dawn, drops }); fixed.add(backdrop(kit)); group.add(under, storm, dawn, ocean(kit), shafts(), ballBubbles(kit), bubbleWrap(kit)); storm.add(shipwreck(kit), drops, flotsam(kit), bolt(kit));
  under.add(seabed(), anemone(), debris(kit), maw(), jellies(), column(kit), lair(kit)); reef(under); relics(under); castle(under, kit);
  under.add(school([27.5, 0, 14], 420, 5.2, 8.6, 13.5, 28, 0.55, 0.26, ['#dff6ff', '#bfe9f2', '#ffffff', '#ffd9b0'], fm, 61), school([21.5, 0, 17.5], 60, 2.2, 4.5, 11.8, 14.5, -0.5, 0.2, ['#ffb347', '#ff7f50', '#ffe08a'], fm, 62), school([5, 0, 24], 70, 2, 5, 10.5, 15, 0.45, 0.22, ['#8fe0ff', '#ffe98a', '#ffffff'], fm, 63), school([-1, 0, 43], 70, 3, 5.6, 15, 21, -0.4, 0.2, ['#ffd98a', '#ff9f8c', '#ffffff'], fm, 64));
  for (const [x, y, z, s] of [[21, 9, 18, 5], [7.6, 8.4, 22.5, 6], [4.6, 10.4, 34.4, 7], [24, 3.4, 38.5, 8]]) { const q = risers(24, 0.35, 9, 0.11, 1.7, s); q.position.set(x, y, z); under.add(q); }
  dawn.add(daybreak(kit), morning(kit), breach(kit)); under.add(ascent(kit));
}

export default {
  ground: 0.4, dust: [0.25, 0.35, '#d8fff2'], floor: { main: ['#6f7fd0', '#4a57a8'], petal: ['#a884cc', '#7760ae'], lawn: ['#b286c4', '#8a80c0'] }, rail: { color: '#ffe3d2', roughness: 0.25, clearcoat: 1 }, trim: { color: '#e7b24a', metalness: 0.9, roughness: 0.28 }, skirt: () => 2.2,
  mat: (n) => (SKIN[n] || SKIN.main)(), side: (n) => wet(phys({ color: SIDE[n] || SIDE.main, roughness: 0.6, side: THREE.DoubleSide }), { frag: /deck|mast|wave|dawn/.test(n) ? '' : ROCKY + WALLNET }), paint,
  mover: (m, kit) => (m.type === 'tray' ? clam(m, kit) : m.type === 'bump' ? puffer(m, kit) : m.type === 'slider' ? seahorse(m, kit) : m.type === 'disc' ? mosaic(m, kit) : null), goal: haven,
  sky(g, W, H, r, glow) { const q = g.createLinearGradient(0, 0, 0, H); for (const [a, c] of [[0, '#f2fff6'], [0.22, '#9fe6d8'], [0.5, '#3f9f9f'], [0.75, '#0f4f5a'], [1, '#062a34']]) q.addColorStop(a, c); g.fillStyle = q; g.fillRect(0, 0, W, H); glow(W * 0.3, H * 0.16, 300, '255,255,240', 0.9); glow(W * 0.75, H * 0.28, 240, '255,214,180', 0.7); },
  build, mood,
  react(e, { burst, world }) { const b = world.ball, at = { x: b.x, y: b.y, z: b.z }; if (e.type === 'splash') { burst(at, 90, 6, ['#e8fffb', '#9fe8e0', '#ffffff'], 1.3); burst(at, 40, 3, ['#ffe9a8', '#ffc0d0', '#ffd45a'], 1.8); } if (e.type === 'goal') burst(at, 70, 4, ['#fff4ee', '#ffd9cc', '#ffe9a8'], 1.6); },
};
