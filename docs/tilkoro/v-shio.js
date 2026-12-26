// 「潮の満ちる島」の見た目。夜明け前の干潟 → 草原と杭道 → 城門と坂の町 → 踏み車の崖 → 回廊 → 尖塔。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const P = window.KatamukiShio, TAU = Math.PI * 2, GROUND = -1;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const U = {
  t: { value: 0 }, front: { value: 190 }, sea: { value: -0.7 }, day: { value: 0 }, end: { value: 0 }, view: { value: 0 },
  zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sand: { value: new THREE.Color() }, sunC: { value: new THREE.Color() },
};

// 空の色が床に映るので、時刻の色はここに集める。0 夜明け前 1 ばら色 2 朝 3 日の出
const HOURS = [
  { zen: '#1b3466', hor: '#d6a49c', sand: '#8e8078', sunC: '#ffb9a0', sun: '#a9b4ff', power: 1.5, up: '#86a0d8', down: '#40394a', fill: 1.05, rim: '#8fb0ff', haze: '#465480', near: 30, far: 82, bloom: 0.5 },
  { zen: '#4a68ac', hor: '#f7b9a8', sand: '#b8938a', sunC: '#ffc7a0', sun: '#ffc4ac', power: 2, up: '#b4bcf0', down: '#6a5660', fill: 0.95, rim: '#ffb0b0', haze: '#a890ae', near: 30, far: 86, bloom: 0.42 },
  { zen: '#5c96d8', hor: '#ffe4bc', sand: '#d8b486', sunC: '#ffe0b0', sun: '#ffe2b8', power: 2.5, up: '#cfe4ff', down: '#8a7454', fill: 0.85, rim: '#ffd8a0', haze: '#c4c4cc', near: 32, far: 92, bloom: 0.34 },
  { zen: '#6a86c4', hor: '#ffd488', sand: '#d8a474', sunC: '#fff0b0', sun: '#ffc46a', power: 2.9, up: '#ffe4c0', down: '#8a5c44', fill: 0.8, rim: '#ffd070', haze: '#e8b088', near: 34, far: 100, bloom: 0.45 },
].map((h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'string' ? lin(v) : v])));
const now = Object.fromEntries(Object.entries(HOURS[0]).map(([k, v]) => [k, v.isColor ? v.clone() : v]));
const toward = (to, k) => { for (const [key, v] of Object.entries(to)) if (v.isColor) now[key].lerp(v, k); else now[key] = mix(now[key], v, k); };

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .57 + vn(p * 2.13 + 7.) * .29 + vn(p * 4.41 + 3.) * .14; }
vec2 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; vec2 id = i; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 r = g + vec2(h21(i + g), h21(i + g + 17.7)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), h21(id + 3.1)); }
`;
// 装置の座標 vP と法線 vNl を使って色を作る
function local(m, key, frag, head = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.t, uDay: U.day, uZen: U.zen, uHor: U.hor, uSand: U.sand, uSunC: U.sunC });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNl = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vNl; uniform float uT, uDay; uniform vec3 uZen, uHor, uSand, uSunC;\n${NOISE}\n${head}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec2 p = vP.xz; ${frag} }`);
  };
  m.customProgramCacheKey = () => 'shio|' + key;
  return m;
}
const std = (o) => new THREE.MeshStandardMaterial(o);

// 回廊と上の庭の柱。[x, z, dx, dz, 間の数, 床の高さ]。床に落とす影と色ガラスの光も同じ表から作る
const ROWS = [[-4.2, 6.8, 1.02, 0, 3, 13.2], [-4.2, 6.8, 0, 1.02, 1, 13.2], [-4.2, 12, 0, 1.02, 3, 13.2], [2.4, 6.8, 0.86, 0, 3, 13.2],
  [-17.3, 5.65, 1.25, 0, 4, 14.8], [-18.35, 6.3, 0, 1.15, 2, 14.8], [-18.35, 11.4, 0, 1.15, 2, 14.8]];
const GLASS = ['#d81830', '#1c48d8', '#f0a010', '#108a50', '#8a2ab8'];
const f1 = (v) => v.toFixed(3);
// 朝日は尖塔の向こうから低く差すので、影は手前へ長く伸びる
const LIGHTS_GLSL = (() => {
  const d = [0.8, 0.6], out = [];
  ROWS.forEach(([x, z, dx, dz, n, y], j) => {
    const on = `step(abs(h - ${f1(y + 0.15)}), .45)`;
    for (let i = 0; i <= n; i++) out.push(`sh = max(sh, bar(p, vec2(${f1(x + dx * i)}, ${f1(z + dz * i)}), vec2(${f1(d[0] * 4.6)}, ${f1(d[1] * 4.6)}), .13) * ${on});`);
    out.push(`sh = max(sh, bar(p, vec2(${f1(x + d[0] * 4.6)}, ${f1(z + d[1] * 4.6)}), vec2(${f1(dx * n)}, ${f1(dz * n)}), .2) * ${on});`);
    for (let i = 0; i < n; i++) {
      const c = lin(GLASS[(i + j * 2) % 5]), mx = x + dx * (i + 0.5) + d[0] * 1.1, mz = z + dz * (i + 0.5) + d[1] * 1.1;
      out.push(`gl += vec3(${f1(c.r)}, ${f1(c.g)}, ${f1(c.b)}) * pane(p, vec2(${f1(mx)}, ${f1(mz)}), vec2(${f1(d[0])}, ${f1(d[1])})) * ${on};`);
    }
  });
  return `float bar(vec2 p, vec2 a, vec2 b, float w){ float k = clamp(dot(p - a, b) / dot(b, b), 0., 1.); return smoothstep(w + .05, w - .03, length(p - a - b * k)) * (1. - .35 * k); }
float pane(vec2 p, vec2 a, vec2 d){ vec2 q = p - a; float u = dot(q, d), v = dot(q, vec2(-d.y, d.x)); float w = .34 * sqrt(clamp((2.6 - u) / .7, 0., 1.)); float lead = smoothstep(.02, .07, abs(fract(u * 1.6) - .5) - .38) * .7; return step(0., u) * step(u, 2.6) * smoothstep(w, w - .05, abs(v)) * (1. - lead) * smoothstep(.015, .045, abs(v)); }
void cloisterLight(vec2 p, float h, out float sh, out vec3 gl){ sh = 0.; gl = vec3(0.);
${out.join('\n')}
}`;
})();


const SURFACE = {
  // 床は場所で模様が変わる。砂の道、杭道の石板、町の丸石、回廊の敷石
  main: () => local(std({ vertexColors: true, roughness: 0.72 }), 'main', `
    vec3 c;
    if (vP.y < 1.02 && p.x + p.y > 44.) {
      float r = sin((p.x * .55 - p.y * 1.5 + fbm(p * .7) * 4.5) * 4.4);
      c = mix(vec3(.7, .53, .33), vec3(.83, .66, .44), smoothstep(-.7, .9, r)) * (.86 + .2 * fbm(p * 2.) + .12 * vn(p * 11.));
      float s = h21(floor(p * 5.)); vec2 q = fract(p * 5.) - .5; c = mix(c, vec3(.95, .9, .84), step(.965, s) * step(length(q), .3));
    } else if (p.x > 7.9 && p.x < 11.1 && p.y > 15.9 && p.y < 26.1) {
      vec2 g = vec2((p.x - 8.) * 1., p.y * .8 + floor(p.x - 8.) * .5), f = abs(fract(g) - .5);
      c = mix(vec3(.34, .3, .27), vec3(.56, .5, .42), h21(floor(g))) * (1. - .45 * smoothstep(.43, .49, max(f.x, f.y)));
      c = mix(c, vec3(.16, .24, .1), smoothstep(.55, .75, fbm(p * 1.7)) * .8);
      c = mix(c, vec3(.85, .8, .68), step(abs(abs(p.x - 9.5) - 1.3), .08));
    } else if (vP.y > 13.) {
      vec2 g = p * 1.; vec2 f = abs(fract(g) - .5); float k = mod(floor(g.x) + floor(g.y), 2.);
      c = mix(vec3(.62, .55, .46), vec3(.44, .33, .3), k) * (.9 + .2 * fbm(p * 4.)) * (1. - .4 * smoothstep(.44, .49, max(f.x, f.y)));
      float sh; vec3 gl; cloisterLight(p, vP.y, sh, gl);
      float up = step(.9, vNl.y);
      c = mix(c, c * vec3(.3, .27, .42), sh * up);
      float lit = min(1., dot(gl, vec3(1.))) * up;
      c = mix(c, gl, lit * .7); totalEmissiveRadiance += gl * up * (.42 + .08 * sin(uT * 1.7 + p.x * 2.));
    } else {
      vec2 q = cell(p * 2.6 + vec2(0, vP.y)); float gap = smoothstep(.02, .14, q.x);
      c = mix(vec3(.2, .15, .13), mix(vec3(.42, .34, .3), vec3(.68, .56, .44), q.y), gap);
    }
    diffuseColor.rgb = c;`, LIGHTS_GLSL),
  lawn: () => local(std({ vertexColors: true, roughness: 0.9 }), 'lawn', `
    float a = fbm(p * 1.3), b = vn(p * 11.);
    vec3 c = mix(vec3(.12, .22, .07), vec3(.36, .46, .14), a) * (.82 + .36 * b);
    c = mix(c, vec3(.55, .5, .24), smoothstep(.58, .75, fbm(p * .6 + 9.)) * .6);
    vec2 g = floor(p * 3.4), q = fract(p * 3.4) - .5; float s = h21(g);
    if (s > .9) c = mix(c, s > .96 ? vec3(.95, .8, .3) : vec3(.97, .95, .9), step(length(q - (vec2(h21(g + 3.), h21(g + 7.)) - .5) * .6), .11));
    if (vP.y > 13.) { float sh; vec3 gl; cloisterLight(p, vP.y, sh, gl); c = mix(c, c * vec3(.35, .34, .5), sh); c = mix(c, gl, min(1., dot(gl, vec3(1.))) * .55); }
    diffuseColor.rgb = c;`, LIGHTS_GLSL),
  wall: () => local(std({ vertexColors: true, roughness: 0.6 }), 'wall', `
    float k = fract(p.y * 3.); diffuseColor.rgb = mix(vec3(.3, .16, .08), vec3(.55, .33, .15), h21(vec2(floor(p.y * 3.), 2.))) * (1. - .5 * step(k, .08)) * (.85 + .3 * vn(p * vec2(14., 2.)));`),
};
// 側面。低いところは濡れた砂、その上は海藻の潮の跡がついた石積み
const sideMat = () => local(std({ color: '#ffffff', roughness: 0.82 }), 'side', `
  float h = vP.y, u = abs(vNl.x) > abs(vNl.z) ? vP.z : vP.x;
  vec2 g = vec2(u * 1.25 + floor(h * 2.4) * .5, h * 2.4), f = abs(fract(g) - .5);
  vec3 c = mix(vec3(.3, .25, .24), vec3(.6, .5, .4), h21(floor(g))) * (.8 + .4 * fbm(vec2(u, h) * 2.)) * (1. - .42 * smoothstep(.4, .48, max(f.x * .92, f.y)));
  float weed = smoothstep(.5, -.2, h - 1.3 - fbm(vec2(u * 2.2, h)) * 1.1);
  c = mix(c, vec3(.07, .12, .08), weed * .85);
  c = mix(c, vec3(.13, .22, .07), smoothstep(.62, .8, fbm(vec2(u * .7, h * .9) + 4.)) * .7);
  if (h < .02) { c = uSand * (.55 + .5 * fbm(vec2(u * 1.6, h * 2.5))) * (.75 + .3 * smoothstep(-1., 0., h)); }
  diffuseColor.rgb = c;`);

// ---- 静かな飾りは、色を頂点に持たせて 1 つにまとめる ----
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
function paint(g, color) {
  const n = g.attributes.position.count, c = lin(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const flat = (g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
function piece(list, g, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  M.compose(V1.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V2.set(1, 1, 1));
  list.push(paint(flat(g), color).applyMatrix4(M));
}
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d), cylG = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ballG = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), coneG = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
// 切妻屋根。棟は x 方向
function roofG(w, h, d) {
  const x = w / 2, z = d / 2, p = [
    -x, 0, z, x, 0, z, x, h, 0, -x, 0, z, x, h, 0, -x, h, 0, x, 0, -z, -x, 0, -z, -x, h, 0, x, 0, -z, -x, h, 0, x, h, 0,
    x, 0, z, x, 0, -z, x, h, 0, -x, 0, -z, -x, 0, z, -x, h, 0];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const merged = (list, mat) => { const m = shade(new THREE.Mesh(mergeGeometries(list), mat)); return m; };
const softTex = () => canvasTex(64, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });

// ---- 町と城壁と尖塔 ----
function house(props, lights, r, x, z, w, d, h, roofC, wallC) {
  const base = GROUND, top = h;
  piece(props, boxG(w, top - base, d), wallC, x, (top + base) / 2, z);
  const along = w >= d, rh = 0.55 + Math.min(w, d) * 0.28;
  piece(props, roofG((along ? w : d) + 0.35, rh, (along ? d : w) + 0.35), roofC, x, top, z, 0, along ? 0 : Math.PI / 2);
  piece(props, boxG(0.34, 0.8, 0.34), '#8a5a48', x - w * 0.25, top + rh * 0.8, z - d * 0.12);
  // 窓は手前の 2 面だけ
  for (let y = top - 0.75; y > Math.max(base + 1.6, top - 5); y -= 1.35) {
    for (let k = -w / 2 + 0.6; k < w / 2 - 0.3; k += 1.05) window_(props, lights, r, x + k, y, z + d / 2, 0);
    for (let k = -d / 2 + 0.6; k < d / 2 - 0.3; k += 1.05) window_(props, lights, r, x + w / 2, y, z + k, Math.PI / 2);
  }
}
function window_(props, lights, r, x, y, z, ry) {
  const nx = Math.sin(ry), nz = Math.cos(ry), lit = r() < 0.55;
  piece(props, boxG(0.5, 0.72, 0.06), '#e8dcc4', x, y, z, 0, ry);
  piece(lit ? lights : props, boxG(0.38, 0.6, 0.06), lit ? '#ffc870' : '#2c3450', x + nx * 0.025, y, z + nz * 0.025, 0, ry);
  piece(props, boxG(0.04, 0.6, 0.02), '#5a4638', x + nx * 0.065, y, z + nz * 0.065, 0, ry);
  piece(props, boxG(0.62, 0.08, 0.2), '#c8b89c', x + nx * 0.08, y - 0.42, z + nz * 0.08, 0, ry);
}
function tower(props, x, z, r0, h, roofC = '#4a5878') {
  piece(props, cylG(r0, r0 * 1.12, h - GROUND, 16), '#a8947a', x, (h + GROUND) / 2, z);
  piece(props, cylG(r0 * 1.15, r0 * 1.15, 0.3, 16), '#8c7a66', x, h, z);
  piece(props, coneG(r0 * 1.2, r0 * 2.1, 16), roofC, x, h + 0.15 + r0 * 1.05, z);
  piece(props, ballG(0.12), '#e8b84a', x, h + 0.2 + r0 * 2.15, z);
}
function abbey(props, lights, r) {
  const stone = '#b8a68c', dark = '#4a5878', x = -22.5, z = 6;
  piece(props, boxG(5, 17 - GROUND, 7), stone, x, (17 + GROUND) / 2, z);
  piece(props, roofG(7.3, 2.6, 5.3), dark, x, 17, z, 0, Math.PI / 2);
  for (const dz of [-2.4, 0, 2.4]) {
    piece(props, boxG(0.5, 14, 0.6), '#a08e76', x + 2.6, 9, z + dz - 1.2);
    piece(props, coneG(0.34, 1.6, 4), stone, x + 2.6, 16.8, z + dz - 1.2);
    for (let k = 0; k < 2; k++) { piece(lights, boxG(0.06, 1.3, 0.5), '#ffd088', x + 2.52, 14.4 - k * 2.6, z + dz); piece(lights, cylG(0.25, 0.25, 0.06, 12), '#ffd088', x + 2.52, 15.05 - k * 2.6, z + dz, 0, 0, Math.PI / 2); }
  }
  // 塔と尖塔。てっぺんは金の風見
  piece(props, boxG(3, 7, 3), stone, x, 21, z);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { piece(props, coneG(0.36, 2.2, 6), stone, x + a * 1.5, 25.4, z + b * 1.5); piece(props, boxG(0.5, 1, 0.5), stone, x + a * 1.5, 24.2, z + b * 1.5); }
  for (const a of [0, 1]) piece(lights, boxG(a ? 0.06 : 0.7, 1.8, a ? 0.7 : 0.06), '#ffd088', x + (a ? 1.51 : 0), 22, z + (a ? 0 : 1.51));
  piece(props, coneG(1.9, 8.5, 8), dark, x, 28.7, z);
  piece(props, cylG(0.05, 0.05, 1.4, 6), '#e8b84a', x, 33.5, z); piece(props, ballG(0.28), '#ffd86a', x, 34.3, z);
}

// 海に面した足もと。[x0, z0, x1, z1]。進む向きの左手が海
const SHORE = [[13.5, 19.2, 33.4, 19.2], [33.6, 19.2, 33.8, -3], [33, -4.4, -25, -4.4], [-25, -4.4, -25, 11], [-25, 11, -18.5, 14.5], [-18.5, 14.5, -16, 17.4], [-16, 17.4, 0, 19.4], [0, 19.4, 5.6, 17.6]];
// 砕ける波の帯を描くための島の形（GLSL）
const ISLE_GLSL = 'float isle(vec2 p){ float d = 99.;' + [[-25, 2.5, -18, 9.5], [-18.5, 5, 6, 18.5], [-16, -4.4, 33.6, 14], [13, 10, 33.6, 19.2]].map(([a, b, c, e]) => `{ vec2 q = abs(p - vec2(${f1((a + c) / 2)}, ${f1((b + e) / 2)})) - vec2(${f1((c - a) / 2)}, ${f1((e - b) / 2)}); d = min(d, length(max(q, 0.)) + min(max(q.x, q.y), 0.)); }`).join('') + ' return d; }';

function build(kit) {
  const { group, anim, world } = kit, r = rng(77), props = [], lights = [], wet = [];
  const glowMat = std({ vertexColors: true, emissive: lin('#ffffff'), emissiveIntensity: 1.6, roughness: 0.4 });
  // 窓の灯は頂点の色で光らせる
  glowMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor;'); };
  const propMat = std({ vertexColors: true, roughness: 0.75 });

  // --- 干潟の地面: 濡れた砂が空を映す ---
  const ground = std({ color: '#ffffff', roughness: 0.9 });
  // 島を真上から見た高さの図。鏡の砂は、視線を跳ね返した先をこの図でたどって島の影を映す
  const map = document.createElement('canvas'); map.width = map.height = 512;
  const heights = new THREE.CanvasTexture(map); heights.flipY = false; heights.colorSpace = THREE.NoColorSpace; heights.generateMipmaps = false; heights.minFilter = THREE.LinearFilter;
  local(ground, 'ground', `
    float v = p.x + p.y, u = p.x - p.y;
    float warp = fbm(p * .16) * 5.;
    float rip = sin((p.x * .5 - p.y * .9 + warp + fbm(p * .5) * 1.6) * 4.6);
    float crest = smoothstep(.35, 1., rip) * smoothstep(.35, .7, fbm(p * .13 + 4.));
    // 空の映り込み。遠くは明け方の桃色、手前は夜の残る青。横に細い雲が流れる
    float t = smoothstep(14., 96., v + (fbm(p * .05) - .5) * 10.);
    vec3 sky = mix(mix(uHor * 1.08 + vec3(.05, .02, 0.), vec3(.4, .56, .8), smoothstep(0., .5, t)), uZen * 1.2 + vec3(.1, .2, .3), smoothstep(.45, 1., t));
    sky = mix(sky, vec3(1., .66, .46), smoothstep(.45, .75, fbm(p * .045 + 9.)) * .35 * (1. - smoothstep(60., 110., v)));
    float cloud = smoothstep(.46, .66, fbm(vec2(u * .04 + uT * .006, v * .2 + fbm(p * .08) * 1.4)));
    sky = mix(sky, mix(uSunC * 1.05, vec3(1., .5, .48), smoothstep(30., 70., v) * .6), cloud * .72);
    vec3 sand = uSand * (.5 + .2 * vn(p * 8.) + .22 * fbm(p * 1.4));
    vec3 c = mix(mix(sand, sky, .76), sand * 1.1, crest * .75);
    // 水の筋。島の方へ細く伸びて光る
    float line = abs(fbm(vec2(u * .085 + fbm(p * .06) * 3. + fbm(p * .5) * .25, v * .03)) - .5);
    float rill = smoothstep(.014, .002, line) * smoothstep(.3, .55, fbm(p * .09 + 2.));
    c = mix(c, c * .7, smoothstep(.04, .016, line) * (1. - rill));
    c = mix(c, sky * 1.2 + uSunC * .32, rill);
    // 島の影。さざ波の分だけ縦に揺れる
    vec3 e = normalize(vCam);
    vec2 away = -normalize(e.xz + 1e-5);
    float rise = e.y / max(length(e.xz), .05);
    vec2 q = p + vec2(vn(p * 1.1 + uT * .25) - .5, rip * .5) * .42 + (vn(vec2(v * 1.7 - uT * .6, u * .4)) - .5) * .45;
    float hit = 0., far = 0., at = .25;
    for (int i = 0; i < 34; i++) {
      vec2 m = (q + away * at - vec2(-45., -35.)) / 120.;
      float top = texture2D(uMap, m).r * 36. - 1.;
      float k = step(-.9, top) * smoothstep(-.5, .9 + at * .06, top - (-1. + at * rise));
      if (k > hit) { if (hit < .2) far = at; hit = k; }
      if (hit > .97) break;
      at += .3 + at * .075;
    }
    if (hit > .01) {
      float y = far * rise;
      vec3 shadow = mix(vec3(.07, .045, .065), sky * .5, clamp(far / 30., 0., 1.));
      vec2 cellAt = floor(vec2(dot(q + away * far, vec2(away.y, -away.x)) * 1.5, y * 1.15));
      vec2 in0 = abs(fract(vec2(dot(q + away * far, vec2(away.y, -away.x)) * 1.5, y * 1.15)) - .5);
      shadow += vec3(.9, .45, .12) * step(.9, h21(cellAt)) * step(.8, y) * step(y, 11.) * smoothstep(.32, .1, in0.x) * (.3 + .7 * smoothstep(-.2, .6, rip));
      c = mix(c, shadow, hit * (.82 - .5 * crest));
    }
    float spark = step(.82, vn(p * 5.5 + vec2(uT * .9, -uT * .6))) * step(.6, vn(p * 3.1 - uT * .7)) * (rill + .12 * (1. - crest)) * (1. - min(1., hit));
    diffuseColor.rgb = c * .34;
    totalEmissiveRadiance = c * .6 + uSunC * spark * 1.5;
    roughnessFactor = .9;`, 'uniform sampler2D uMap; varying vec3 vCam;');
  const inner = ground.onBeforeCompile;
  ground.onBeforeCompile = (sh, rr) => {
    inner(sh, rr); sh.uniforms.uMap = { value: heights };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vP, vNl;', 'varying vec3 vP, vNl; varying vec3 vCam;').replace('#include <project_vertex>', '#include <project_vertex>\nvCam = transpose(mat3(modelMatrix)) * (cameraPosition - (modelMatrix * vec4(transformed, 1.)).xyz);');
  };
  const land = new THREE.Mesh(new THREE.CircleGeometry(330, 64).rotateX(-Math.PI / 2), ground); land.position.set(8, GROUND, 14); land.receiveShadow = true;
  // 模様は島の座標で描くので、頂点を置き場所まで動かしておく
  land.geometry.translate(8, 0, 14); land.position.set(0, GROUND, 0); group.add(land);

  // 貝・小石・鳥の足あと。道の外にだけ置く
  const off = () => { for (;;) { const x = -6 + r() * 56, z = 6 + r() * 46; if (x > 14 && z > 17 && !(x > 25 && x < 40 && z > 27 && z < 40) && !(x > 15 && x < 27 && z > 28 && z < 34)) return [x, z]; if (x < 6 && z > 24) return [x, z]; } };
  for (let i = 0; i < 260; i++) { const [x, z] = off(), k = 0.07 + r() * 0.12; piece(props, coneG(k, k * 0.55, 7), ['#f2e6d8', '#e8b8a8', '#cfc4e0', '#a89484'][i % 4], x, GROUND + k * 0.2, z, r() * 0.3, r() * TAU, 0); }
  for (let i = 0; i < 26; i++) {
    let [x, z] = off(); const a = r() * TAU;
    for (let n = 0; n < 9; n++) { const s = n % 2 ? 0.14 : -0.14, fx = x + Math.cos(a) * n * 0.42 - Math.sin(a) * s, fz = z + Math.sin(a) * n * 0.42 + Math.cos(a) * s; for (const q of [-0.6, 0, 0.6]) piece(wet, boxG(0.2, 0.012, 0.035), '#3c3448', fx + Math.cos(a + q) * 0.08, GROUND + 0.008, fz + Math.sin(a + q) * 0.08, 0, -(a + q)); }
  }
  // 海藻のついた岩と、昔の舟のあばら骨
  for (const [x, z, k] of [[44, 26, 1.5], [21, 41, 1.1], [2, 33, 1.8], [33, 20, 1], [45, 43, 0.9], [-3, 42, 2.2], [18, 22, 0.8]]) {
    piece(props, new THREE.DodecahedronGeometry(k, 0), '#5c5662', x, GROUND + k * 0.3, z, r(), r(), r());
    piece(props, new THREE.DodecahedronGeometry(k * 0.6, 0), '#46504a', x + k, GROUND + k * 0.15, z + k * 0.3, r(), r(), r());
    for (let i = 0; i < 7; i++) piece(props, coneG(0.08, 0.7, 4), '#4a6a3a', x + (r() - 0.5) * k * 2.4, GROUND + 0.1, z + (r() - 0.3) * k * 2.4, 1.3, r() * TAU, 0);
  }
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) piece(props, new THREE.TorusGeometry(1.1 - Math.abs(i - 3.5) * 0.1, 0.08, 5, 10, Math.PI * 0.55), '#4c382c', 20 + i * 0.62, GROUND + 1, 39 + i * 0.1, 0, s * Math.PI / 2, Math.PI * 1.05);
  piece(props, boxG(5.2, 0.2, 0.3), '#4c382c', 22.2, GROUND + 0.05, 39.4, 0, -0.16);
  // 砂の道しるべの杭。海へ続く古い道
  for (let i = 0; i < 26; i++) { const x = 40 + i * 1.6, z = 37 - Math.sin(i * 0.3) * 3 + i * 0.5; piece(props, cylG(0.09, 0.11, 1.5 + (i % 5 === 0 ? 0.9 : 0), 7), '#5a4434', x, GROUND + 0.6, z); if (i % 5 === 0) piece(props, boxG(0.6, 0.5, 0.6), '#7a5a40', x, GROUND + 1.95, z); }

  // --- 舟と、その下から手を振るかに ---
  const boat = P.boat, bx = boat.x + 1.5, bz = boat.z + 1;
  for (const s of [-1, 1]) piece(props, boxG(3.1, 0.55, 0.16), '#2f6a8c', bx, 0.62, bz + s * 1.02, s * 0.18);
  piece(props, coneG(1.05, 1.5, 4), '#2f6a8c', bx - 2.15, 0.62, bz, 0, 0, Math.PI / 2);
  piece(props, boxG(0.16, 0.6, 2.1), '#c8483c', bx + 1.55, 0.66, bz);
  piece(props, cylG(0.07, 0.09, 3.4, 8), '#8a6a48', bx - 0.6, 2.4, bz);
  piece(props, boxG(0.9, 0.5, 0.04), '#e8a040', bx - 0.12, 3.8, bz);
  const crab = new THREE.Group(), red = std({ color: '#e0503c', roughness: 0.4 }), claw = new THREE.Group();
  const body = shade(new THREE.Mesh(ballG(0.3, 14, 9), red)); body.scale.set(1, 0.6, 0.8); crab.add(body);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(ballG(0.06), std({ color: '#141018' })); e.position.set(s * 0.1, 0.26, 0.12); crab.add(e); for (let k = 0; k < 3; k++) { const leg = new THREE.Mesh(boxG(0.26, 0.05, 0.05), red); leg.position.set(s * 0.36, -0.06, -0.12 + k * 0.13); leg.rotation.z = -s * 0.5; crab.add(leg); } }
  const pinch = new THREE.Mesh(ballG(0.14, 10, 7), red); pinch.position.set(0.12, 0.3, 0); claw.add(pinch); claw.position.set(0.28, 0.02, 0.16); crab.add(claw); crab.position.set(30.4, 0.22, 34.6); crab.rotation.y = 0.7; group.add(crab);
  anim.push((t) => { const wave = (t % 6) < 3; claw.rotation.z = wave ? 0.35 + Math.sin(t * 11) * 0.5 : -0.5; crab.position.x = 30.4 + (wave ? 0 : Math.sin(t * 2) * 0.12); });

  // --- 羊の草原: 石垣の切れはし、草むら、花 ---
  const md = P.meadow;
  for (let i = 0; i < 90; i++) { const x = md.x + 0.3 + r() * 8.4, z = md.z + 0.3 + r() * 8.4; if (x > 8 && x < 12) continue; if (z > 28.5 && z < 33 && x > 9) continue; piece(props, coneG(0.09, 0.28, 4), r() < 0.5 ? '#6c8c34' : '#8ca048', x, 1.12, z, (r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); }
  for (let i = 0; i < 70; i++) { const k = r() * 36, x = k < 9 ? md.x - 0.4 - r() : k < 18 ? md.x + k - 9 : md.x + r() * 9, z = k < 9 ? md.z + k : k < 18 ? md.z + md.d + 0.3 + r() : md.z + md.d + r() * 1.5; piece(props, ballG(0.28 + r() * 0.35, 7, 5), r() < 0.5 ? '#3f5c2c' : '#56702e', x, GROUND + 0.5, z); }

  // --- 城門。両脇の丸塔と胸壁の橋 ---
  tower(props, 6.2, 16.9, 0.9, 5.2); tower(props, 12.8, 16.9, 0.9, 2.5);
  piece(props, boxG(5.6, 0.7, 0.7), '#a8947a', 9.5, 4.6, 16.6);
  for (let i = 0; i < 8; i++) piece(props, boxG(0.34, 0.4, 0.7), '#a8947a', 7.1 + i * 0.69, 5.15, 16.6);
  for (const [x, h] of [[7.55, 4.4], [11.45, 4.4]]) piece(props, boxG(0.45, h - GROUND, 0.6), '#96846c', x, (h + GROUND) / 2, 16.6);
  piece(lights, boxG(0.3, 0.45, 0.3), '#ffb860', 7.9, 3.2, 17.2); piece(lights, boxG(0.3, 0.45, 0.3), '#ffb860', 11.1, 3.2, 17.2);

  // --- 町。道より奥に高い家、手前に低い家 ---
  const roofs = ['#4a5878', '#6a4a5c', '#8c4c3c', '#40606c'], walls = ['#d8c4a4', '#c89c84', '#b8b0a0', '#d0b48c', '#a8a4ac'];
  [[22.6, -2.6, 3, 3, 8], [26.3, -2.4, 3, 2.8, 6.8], [18.6, -2.4, 3.4, 2.8, 9], [14.6, -2.6, 3, 2.8, 9.4], [10.6, -2.6, 3.4, 3, 9.6], [6.2, -2.4, 3.2, 3, 10.4],
    [30, 0.5, 2.6, 3, 5.4], [30.2, 4.6, 2.4, 3, 4.2], [28.9, 10.5, 2.4, 3.4, 2.8], [15.3, 7, 3, 2.2, 3.2], [19, 6.6, 2.8, 2.4, 3.8],
    [3.6, 12, 3.2, 3, 4.6], [3.4, 17.4, 3, 3, 3], [2.8, 3.2, 2.4, 2.4, 9], [-3, 0.6, 3.4, 2.8, 11.4], [-7.5, 2, 3.4, 3.2, 12.6], [-12, 2.6, 3, 3, 13],
    [28.8, 16, 2.6, 3, 1.6], [18.5, 16.5, 3.4, 3, 1.4], [14.8, 18, 2.6, 2.6, 1.9]].forEach(([x, z, w, d, h], i) => house(props, lights, r, x, z, w, d, h, roofs[i % 4], walls[(i * 3 + 1) % 5]));
  tower(props, 33.2, -2, 1.5, 7); tower(props, -16, 17, 1.6, 9); tower(props, 20, 18.8, 1.2, 3.4); tower(props, 0, 19, 1.4, 6); tower(props, -20.5, 0, 1.3, 16);
  abbey(props, lights, r);
  // 城壁の外まわり。海が来る側に低い壁を続ける
  for (const [x0, z0, x1, z1, h] of [[20, 18.8, 33, 18.8, 1.7], [33, 18.8, 33.2, -2, 2.4], [0, 19, 6.2, 16.9, 3], [-16, 17, 0, 19, 4]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0);
    piece(props, boxG(len, h - GROUND, 0.8), '#97846c', (x0 + x1) / 2, (h + GROUND) / 2, (z0 + z1) / 2, 0, a);
    for (let k = 0.4; k < len; k += 1) piece(props, boxG(0.5, 0.4, 0.84), '#a8957c', x0 + (x1 - x0) * k / len, h + 0.2, z0 + (z1 - z0) * k / len, 0, a);
  }
  // 城壁の面の窓と蔦。高い足場の下を家並みに見せる
  for (const w of kit.lv.walls) {
    const { a, b, open, cell } = w; if (!open || a[1] < 3 || cell.mat === 'lawn') continue;
    const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, zFace = a[2] === b[2] && mz > cell.z + 0.5, xFace = a[0] === b[0] && mx > cell.x + 0.5;
    if (!zFace && !xFace) continue;
    const k = (zFace ? mx : mz) | 0;
    for (let y = a[1] - 1.5, n = 0; y > 1.8 && n < 3; y -= 2.1, n++) if ((k + n) % 2 === 0 && r() < 0.8) window_(props, lights, r, mx, y, mz, zFace ? 0 : Math.PI / 2);
    if (r() < 0.22) for (let j = 0; j < 9; j++) piece(props, ballG(0.12 + r() * 0.14, 6, 4), j % 3 ? '#3c6434' : '#587c38', mx + (zFace ? (r() - 0.5) * 0.8 : 0.05), a[1] - 0.2 - j * 0.24, mz + (xFace ? (r() - 0.5) * 0.8 : 0.05));
  }

  // --- 町の暮らし。看板、花箱、樽、パン屋の棚 ---
  for (const [x, z, y, c] of [[16.5, 9.7, 3.4, '#c8483c'], [20.5, 9.7, 4.0, '#2f6a8c'], [21.7, 10.4, 4.4, '#e8a040'], [21, 0.3, 7.6, '#4a7c4c']]) {
    piece(props, cylG(0.06, 0.06, 1.7, 6), '#3c3030', x, y - 0.6, z - 0.2);
    piece(props, boxG(0.9, 0.06, 0.06), '#3c3030', x + 0.4, y + 0.25, z - 0.2);
    piece(props, boxG(0.66, 0.5, 0.08), c, x + 0.55, y - 0.1, z - 0.2);
    piece(props, cylG(0.14, 0.14, 0.1, 10), '#f4e8c8', x + 0.55, y - 0.1, z - 0.18, Math.PI / 2);
  }
  for (const [x, z, y] of [[27.4, 13, 2.6], [27.4, 12.3, 2.6], [22.4, 0.5, 5.6], [8.5, 0.5, 7.2], [13.5, 10.4, 1], [13.6, 15.4, 1], [7.5, 10.5, 1]]) { piece(props, cylG(0.3, 0.26, 0.62, 10), '#7a5034', x, y + 0.31, z); for (const k of [0.15, 0.48]) piece(props, new THREE.TorusGeometry(0.3, 0.025, 4, 12), '#3c3438', x, y + k, z, Math.PI / 2); }
  for (const [x, z, y] of [[23, 8.4, 2.6], [26, 8.4, 2.6], [23, 0.45, 5.6], [27.2, 0.45, 5.6], [8.6, 5.6, 7.2], [12.3, 0.4, 7.2], [8, 10.4, 1]]) { piece(props, boxG(0.8, 0.22, 0.26), '#8a5438', x, y + 0.3, z); for (let i = 0; i < 7; i++) piece(props, ballG(0.09, 6, 4), ['#e8485c', '#f8d060', '#f4f0e8', '#5c8c3c'][i % 4], x - 0.3 + i * 0.1, y + 0.45 + (i % 2) * 0.06, z + (i % 3 - 1) * 0.05); }

  // --- 洗濯物。1 本には子羊が干してある ---
  const flags = [];
  const line = (x0, y0, z0, x1, y1, z1, items, lamb = -1) => {
    const g = new THREE.Group(), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0);
    piece(props, boxG(len, 0.025, 0.025), '#e8dcc0', mx, (y0 + y1) / 2, mz, 0, a, Math.atan2(y1 - y0, len));
    for (let i = 0; i < items; i++) {
      const k = (i + 0.6) / (items + 0.2), h = new THREE.Group(), list = [];
      if (i === lamb) {
        piece(list, ballG(0.27, 10, 7), '#f6f0e6', 0, -0.42, 0); piece(list, ballG(0.15, 9, 6), '#4a3c3c', 0.24, -0.3, 0);
        for (const s of [-0.12, 0.1]) piece(list, cylG(0.04, 0.04, 0.26, 5), '#4a3c3c', s, -0.72, 0.08);
        piece(list, boxG(0.08, 0.2, 0.08), '#c89040', 0, -0.1, 0);
      } else {
        const c = ['#e8586c', '#f4f0e8', '#4c8cc8', '#f4c450', '#6cb088'][i % 5];
        piece(list, boxG(0.42, i % 2 ? 0.6 : 0.4, 0.04), c, 0, i % 2 ? -0.3 : -0.2, 0);
        if (i % 2 === 0) for (const s of [-0.28, 0.28]) piece(list, boxG(0.16, 0.16, 0.04), c, s, -0.08, 0);
      }
      h.add(merged(list, propMat)); h.position.set(mix(x0, x1, k), mix(y0, y1, k) - 0.03, mix(z0, z1, k)); h.rotation.y = a; group.add(h); flags.push([h, i * 1.3 + x0]);
    }
  };
  line(14.6, 4.6, 9.4, 20.6, 5.5, 9.4, 6, 3);
  line(13.6, 8.8, 0.3, 20.4, 7.8, 0.3, 5);
  line(3.6, 6.4, 13.4, 6.8, 4.2, 10.4, 4);
  anim.push((t) => { for (const [h, k] of flags) h.rotation.x = Math.sin(t * 2.2 + k) * 0.22; });

  // --- 広場の食堂: オムレツの湯気とかまど ---
  piece(props, boxG(1.4, 1.1, 0.9), '#a05440', 27.9 - 0.3, 3.15, 9.2);
  piece(lights, boxG(0.06, 0.45, 0.5), '#ff8c38', 26.88, 3, 9.2);
  piece(props, boxG(0.45, 1.6, 0.45), '#8a5a48', 27.9, 4.4, 8.8);
  for (let i = 0; i < 5; i++) { piece(props, boxG(0.5, 0.06, 0.9), i % 2 ? '#f4ead8' : '#c8483c', 22.6 + i * 0.5, 4.75, 8.4, 0.3); }
  piece(props, boxG(1.6, 0.1, 0.6), '#8a6040', 23.6, 3.2, 8.5); for (let i = 0; i < 4; i++) piece(props, cylG(0.09, 0.09, 0.55, 7), '#d8a058', 23.1 + i * 0.34, 3.34, 8.5, Math.PI / 2, 0.2);
  const puff = softTex();
  const steam = (x, y, z, n, color, size) => {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: puff, color, size, transparent: true, opacity: 0.32, depthWrite: false })); pts.frustumCulled = false; group.add(pts);
    anim.push((t) => { for (let i = 0; i < n; i++) { const k = (t * 0.22 + i / n) % 1; a.set([x + Math.sin(k * 7 + i) * 0.22 + k * k * 0.9, y + k * 2.6, z + Math.cos(k * 5 + i * 2) * 0.2], i * 3); } g.attributes.position.needsUpdate = true; });
  };
  steam(27.9, 5.3, 8.8, 12, '#fff4e8', 0.85); steam(24.5, 2.9, 10.5, 10, '#fff8e0', 0.55);
  steam(22.35, 10, -2.6, 8, '#d8d0e0', 0.7); steam(5.2, 12.6, -2.4, 8, '#d8d0e0', 0.7);

  // --- 踏み車。そりが動くあいだ、綱を巻いて回る ---
  const wx = -1.9, wz = 1.9, wy = 15.3, wheel = new THREE.Group(), wp = [];
  for (const s of [-0.5, 0.5]) { piece(wp, new THREE.TorusGeometry(2, 0.11, 6, 36), '#8a6038', 0, 0, s); for (let i = 0; i < 4; i++) piece(wp, boxG(4, 0.13, 0.09), '#6c4a30', 0, 0, s, 0, 0, i * Math.PI / 4); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; piece(wp, boxG(0.34, 0.07, 1.1), '#a87a48', Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0, 0, 0, a + Math.PI / 2); }
  piece(wp, cylG(0.3, 0.3, 1.4, 12), '#5a4030', 0, 0, 0, Math.PI / 2);
  wheel.add(merged(wp, propMat)); wheel.position.set(wx, wy, wz); wheel.rotation.order = 'YXZ'; group.add(wheel);
  for (const s of [-0.75, 0.75]) { piece(props, boxG(0.24, wy - 9, 0.24), '#6c4a30', wx - 0.8, (wy + 9) / 2, wz + s, 0, 0, -0.14); piece(props, boxG(0.24, wy - 9, 0.24), '#6c4a30', wx + 0.8, (wy + 9) / 2, wz + s, 0, 0, 0.14); }
  piece(props, boxG(3.2, 0.3, 2.2), '#7a5434', wx, 12.9, wz);
  const sm = world.movers.find((m) => m.type === 'tray');
  const rope = shade(new THREE.Mesh(cylG(0.045, 0.045, 1, 6), std({ color: '#e8d4a8', roughness: 1 }))); group.add(rope);
  let spin = 0, wasT = 0;
  anim.push((t) => {
    const dt = cl(t - wasT, 0, 0.05); wasT = t;
    if (sm) {
      spin += dt * (sm.going ? (sm.s ? -1 : 1) * 2.4 : 0); wheel.rotation.z = spin;
      V1.set(wx + 0.3, wy - 0.3, wz + 0.8); V2.set(sm.px - 0.95, sm.py + 0.55, sm.pz - 0.6).sub(V1);
      const len = V2.length(); rope.position.copy(V1).addScaledVector(V2, 0.5); rope.scale.y = len; rope.quaternion.setFromUnitVectors(V1.set(0, 1, 0), V2.normalize());
    }
  });
  // そりの登る板道と支え
  { const [ax, ay] = P.sled.a, [bx2, by] = P.sled.b, len = Math.hypot(bx2 - ax, by - ay), a = Math.atan2(by - ay, bx2 - ax);
    for (const s of [2.2, 3.8]) piece(props, boxG(len, 0.16, 0.18), '#7a5434', (ax + bx2) / 2, (ay + by) / 2 - 0.34, s, 0, 0, a);
    for (let i = 0; i <= 12; i++) { const k = i / 12; piece(props, boxG(0.16, 0.08, 1.9), '#9a7044', mix(ax, bx2, k), mix(ay, by, k) - 0.36, 3, 0, 0, a); if (i % 3 === 0) for (const s of [2.2, 3.8]) { const y = mix(ay, by, k) - 0.4; piece(props, boxG(0.2, y - GROUND, 0.2), '#5c4230', mix(ax, bx2, k), (y + GROUND) / 2, s); } } }

  // --- 回廊。奥の 2 辺に柱とアーチ、庭に刈りこみと水盤 ---
  const col = (x, z, y) => { piece(props, boxG(0.34, 0.14, 0.34), '#d8c8ac', x, y + 0.07, z); piece(props, cylG(0.09, 0.11, 1.5, 9), '#e8dcc4', x, y + 0.85, z); piece(props, boxG(0.32, 0.14, 0.32), '#d8c8ac', x, y + 1.65, z); };
  const arches = (x0, z0, dx, dz, n, y) => { for (let i = 0; i <= n; i++) { col(x0 + dx * i, z0 + dz * i, y); if (i < n) { piece(props, new THREE.TorusGeometry(0.5, 0.09, 5, 12, Math.PI), '#d8c4a4', x0 + dx * (i + 0.5), y + 1.70, z0 + dz * (i + 0.5), 0, dx ? 0 : Math.PI / 2); piece(props, boxG(dx ? dx + 0.03 : 0.3, 0.22, dz ? dz + 0.03 : 0.3), '#c8b494', x0 + dx * (i + 0.5), y + 2.35, z0 + dz * (i + 0.5)); piece(props, boxG(dx ? dx + 0.08 : 0.6, 0.12, dz ? dz + 0.08 : 0.6), '#8c4c3c', x0 + dx * (i + 0.5), y + 2.54, z0 + dz * (i + 0.5)); } } };
  const glass = [];
  ROWS.forEach(([x, z, dx, dz, n, y], j) => {
    arches(x, z, dx, dz, n, y);
    for (let i = 0; i < n; i++) {
      const mx = x + dx * (i + 0.5), mz = z + dz * (i + 0.5), ry = dx ? 0 : Math.PI / 2, c = GLASS[(i + j * 2) % 5], w = Math.hypot(dx, dz) - 0.3;
      for (let k = 0; k < 3; k++) piece(glass, boxG(w * 0.9, 0.3, 0.04), k === 1 ? GLASS[(i + j + 2) % 5] : c, mx, y + 0.72 + k * 0.34, mz, 0, ry);
      piece(glass, new THREE.CircleGeometry(w * 0.45, 10, 0, Math.PI), c, mx, y + 1.57, mz, 0, ry);
      piece(props, boxG(0.035, 1.3, 0.07), '#4a3c38', mx, y + 1.1, mz, 0, ry);
    }
  });
  const gm = std({ vertexColors: true, emissive: lin('#ffffff'), emissiveIntensity: 0.75, roughness: 0.2, side: THREE.DoubleSide });
  gm.onBeforeCompile = glowMat.onBeforeCompile; group.add(merged(glass, gm));

  // --- 鐘。着くと大きく鳴る ---
  const bronze = std({ color: '#c8963c', metalness: 0.7, roughness: 0.3, emissive: lin('#3a2000'), side: THREE.DoubleSide });
  const belfry = (x, z, y, post, size, ry) => {
    const ax = Math.cos(ry), az = -Math.sin(ry), top = y + post;
    for (const s of [-1, 1]) { piece(props, boxG(0.2, post, 0.2), '#d8c4a4', x + ax * s * size * 1.3, y + post / 2, z + az * s * size * 1.3); }
    piece(props, boxG(size * 3, 0.18, 0.3), '#c8b494', x, top, z, 0, ry);
    piece(props, roofG(size * 3.2, size * 1.1, 0.7), '#8c4c3c', x, top + 0.09, z, 0, ry);
    piece(props, ballG(0.1), '#e8b84a', x, top + size * 1.2 + 0.2, z);
    const yaw = new THREE.Group(), swing = new THREE.Group(); yaw.position.set(x, top - 0.1, z); yaw.rotation.y = ry; yaw.add(swing); group.add(yaw);
    const shell = shade(new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.45, -0.1], [0.55, -0.45], [0.62, -0.95], [0.9, -1.25], [0.94, -1.34]].map(([a, b]) => new THREE.Vector2(a * size, b * size)), 18), bronze));
    const clap = shade(new THREE.Mesh(ballG(size * 0.16), bronze)); clap.position.y = -size * 1.36; swing.add(shell, clap);
    let amp = 0.08, was = 0;
    anim.push((t, w) => { const dt = cl(t - was, 0, 0.05); was = t; amp = mix(amp, w.done ? 0.7 : w.checkIndex >= 6 ? 0.4 : 0.08, 1 - Math.exp(-dt * 2)); swing.rotation.z = Math.sin(t * 3.4 + x) * amp; clap.position.x = -Math.sin(t * 3.4 + x - 0.9) * amp * size * 0.5; });
  };
  belfry(-2.67, 6.8, 15.85, 1.7, 0.62, 0);
  belfry(-18.35, 10, 14.8, 3.6, 0.9, Math.PI / 2);
  // 回廊の水鏡。床に埋めこみ、玉が通っても沈まない高さにする
  const water = std({ color: '#5fa8bc', roughness: 0.06, metalness: 0.5 });
  piece(props, new THREE.TorusGeometry(0.95, 0.09, 5, 24), '#c8a868', 3.4, 13.24, 9, Math.PI / 2);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.92, 24), water); pool.rotation.x = -Math.PI / 2; pool.position.set(3.4, 13.23, 9); group.add(pool);
  for (let i = 0; i < 40; i++) { const x = -1.85 + r() * 3.7, z = 10.1 + r() * 1.8; piece(props, ballG(0.07, 6, 4), ['#e8586c', '#f8f4ec', '#f4c450', '#8c78d8'][i % 4], x, 13.56, z); }
  for (const x of [3, 3.9, 4.6]) { piece(props, cylG(0.2, 0.15, 0.3, 8), '#b06848', x, 13.35, 7.3); piece(props, ballG(0.22, 8, 6), '#3c6c38', x, 13.66, 7.3); }
  for (const x of [-1.55, -0.5, 0.55, 1.6]) { piece(props, coneG(0.26, 0.7, 9), '#2f5c38', x, 13.85, 11.75); }

  // --- 尖塔の足もとの旗 ---
  for (const [x, z, c] of [[-17.7, 6.3, '#c8483c'], [-17.7, 13.7, '#2f6a8c']]) {
    piece(props, cylG(0.06, 0.06, 3, 6), '#e8b84a', x, 16.3, z);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.6, 8, 1).translate(0.65, 0, 0), std({ color: c, side: THREE.DoubleSide, roughness: 0.6 })); f.position.set(x, 17.4, z); group.add(f);
    const base = f.geometry.attributes.position.array.slice();
    anim.push((t) => { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(base[i * 3] * 4 - t * 6) * 0.14 * base[i * 3]); p.needsUpdate = true; f.geometry.computeVertexNormals(); });
  }

  // --- かもめ。1 羽はパンをくわえて屋根にいる ---
  const gull = (bread) => {
    const g = new THREE.Group(), white = std({ color: '#f6f4ee', roughness: 0.6 }), list = [], wings = [];
    piece(list, ballG(0.22, 10, 7), '#f6f4ee', 0, 0, 0); piece(list, ballG(0.12, 9, 6), '#f6f4ee', 0.24, 0.14, 0); piece(list, coneG(0.045, 0.18, 6), '#f0a030', 0.42, 0.13, 0, 0, 0, -Math.PI / 2); piece(list, coneG(0.09, 0.3, 5), '#8c94a4', -0.3, 0.02, 0, 0, 0, Math.PI / 2);
    if (bread) { piece(list, cylG(0.07, 0.07, 0.95, 8), '#d89c48', 0.45, 0.1, 0, Math.PI / 2); for (const s of [-0.06, 0.08]) piece(list, cylG(0.025, 0.025, 0.2, 5), '#f0a030', s, -0.28, 0); }
    g.add(merged(list, propMat));
    for (const s of [-1, 1]) { const w = new THREE.Group(), m = new THREE.Mesh(boxG(0.26, 0.035, 0.62), white); m.position.z = s * 0.32; w.add(m); g.add(w); wings.push([w, s]); }
    group.add(g); return { g, wings };
  };
  const flock = [0, 1, 2, 3, 4].map(() => gull(false));
  anim.push((t) => flock.forEach(({ g, wings }, i) => { const a = t * (0.14 + i * 0.015) + i * 1.4, R = 9 + i * 2.6, cx = 16 - i * 5, cz = 22 - i * 3; g.position.set(cx + Math.cos(a) * R, 7 + i * 2.2 + Math.sin(t + i) * 0.5, cz + Math.sin(a) * R); g.rotation.y = -a - Math.PI / 2; for (const [w, s] of wings) w.rotation.x = -s * Math.sin(t * 6 + i) * 0.55; }));
  const thief = gull(true); thief.g.scale.setScalar(1.3);
  anim.push((t) => { const k = t % 7, hop = k < 0.9 ? Math.sin(k / 0.9 * Math.PI) : 0; thief.g.position.set(27.6, 4.15 + hop * 0.6, 12.6 - (t % 14 < 7 ? 0 : 0.5)); thief.g.rotation.y = 2.6 + Math.sin(t * 0.8) * 0.7; for (const [w, s] of thief.wings) w.rotation.x = -s * (0.15 + hop * Math.sin(t * 20) * 0.9); });
  piece(props, boxG(1.3, 0.16, 1.6), '#8a6a54', 27.6, 3.78, 12.4);

  // --- 島の下の岩場。城壁と崖の足もとを崩して、平らな壁にしない ---
  {
    const q = rng(311), low = [[26, 28, 39, 39], [22, 29, 26, 33], [16, 29, 22, 33], [7, 26, 16, 35], [8, 16, 11, 26], [7, 10, 14, 16], [31, 32, 34, 34]];
    const rock = (x, z, k, y = 0) => {
      if (low.some(([a, b, c, d]) => x > a - k && x < c + k && z > b - k && z < d + k)) return;
      piece(props, new THREE.DodecahedronGeometry(k, 0), ['#5e5450', '#76685e', '#4c4648', '#85766a'][(q() * 4) | 0], x, GROUND + k * 0.8 + y, z, q() * 3, q() * 3, q() * 3);
      if (q() < 0.4) piece(props, new THREE.DodecahedronGeometry(k * 0.55, 0), '#3a5038', x + (q() - 0.5) * k, GROUND + k * 1.45 + y, z + (q() - 0.5) * k, q(), q(), q());
    };
    for (const [x0, z0, x1, z1] of SHORE) {
      const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      for (let k = 0; k < len; k += 0.95) {
        const u = k / len, x = mix(x0, x1, u), z = mix(z0, z1, u), o = q() * 1.3, size = 0.7 + q() * q() * 2;
        rock(x + nx * o, z + nz * o, size);
        if (q() < 0.55) rock(x + nx * (o * 0.2 - 0.1), z + nz * (o * 0.2 - 0.1), size * 0.75, size * 1.15);
        if (q() < 0.3) rock(x + nx * (o + 1.6 + q() * 2), z + nz * (o + 1.6 + q() * 2), 0.3 + q() * 0.55);
      }
    }
  }

  group.add(merged(props, propMat));
  const lm = merged(lights, glowMat); lm.castShadow = false; group.add(lm);
  group.add(merged(wet, propMat));
  // 高さの図を描く。飾りの三角形と、道の床を真上から塗り、高い方を残す
  {
    const g = map.getContext('2d'), sx = (x) => (x + 45) / 120 * 512, sz = (z) => (z + 35) / 120 * 512, gray = (y) => { const v = Math.round(cl((y - GROUND) / 36) * 255); return `rgb(${v},${v},${v})`; };
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'lighten';
    for (const geo of props) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        g.fillStyle = g.strokeStyle = gray(Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2))); g.lineWidth = 1;
        g.beginPath(); g.moveTo(sx(p.getX(i)), sz(p.getZ(i))); g.lineTo(sx(p.getX(i + 1)), sz(p.getZ(i + 1))); g.lineTo(sx(p.getX(i + 2)), sz(p.getZ(i + 2))); g.closePath(); g.fill(); g.stroke();
      }
    }
    const slab = (x, z, w, d, y) => { g.fillStyle = gray(y); g.fillRect(sx(x), sz(z), w / 120 * 512, d / 120 * 512); };
    for (const [k, y] of [['flats', 0.5], ['spit', 0.5], ['meadow', 1.5], ['causeway', 1.5], ['court', 1], ['square', 2.6], ['terrace', 5.6], ['top', 7.2], ['cloister', 13.2], ['goal', 14.8]]) slab(P[k].x, P[k].z, P[k].w, P[k].d, y);
    slab(14, 10, 8, 3, 1.8); slab(13, 1, 8, 4, 6.4); slab(-12, 8, 8, 4, 14); slab(16, 29, 6, 4, 0.8); slab(0, 4, 2, 3, 13.2);
    heights.needsUpdate = true;
  }
  anim.push(() => { glowMat.emissiveIntensity = mix(1.9, 0.45, cl(U.day.value / 2.6)); });

  // --- 潮。銀の泡の線を先頭に、後ろから追いかけてくる ---
  const seaMat = new THREE.ShaderMaterial({
    uniforms: { uT: U.t, uFront: U.front, uZen: U.zen, uHor: U.hor, uSunC: U.sunC, uEnd: U.end },
    vertexShader: 'varying vec3 vP, vW; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vW; uniform float uT, uFront, uEnd; uniform vec3 uZen, uHor, uSunC; ${NOISE}
      ${ISLE_GLSL}
      void main(){
        vec2 p = vP.xz + vec2(8., 14.);
        float edge = p.x + p.y - uFront + (fbm(p * .22 + uT * .08) - .5) * 5. + sin(uT * 1.3 + (p.x - p.y) * .3) * .6;
        if (edge < 0.) discard;
        vec2 r = vec2(p.x + p.y, p.x - p.y) * .7071;
        // 凪ぎと荒れのむら。大きなうねりの上に、小さな波がのる
        float rough = smoothstep(.34, .68, fbm(p * .045 + vec2(uT * .02, 0.)));
        float bend = fbm(p * .12) * 7.;
        float big = sin(r.x * .62 - uT * 1.1 + bend);
        float mid = sin(r.x * 1.7 + r.y * .55 - uT * 1.9 + fbm(p * .4) * 5.);
        float chop = fbm(vec2(r.x * 2.1 - uT * .9, r.y * .8)) - .5;
        float h = big * .5 + mid * (.12 + .3 * rough) + chop * (.3 + 1.2 * rough);
        vec3 deep = mix(vec3(.004, .045, .11), vec3(.008, .12, .19), fbm(p * .07));
        vec3 c = mix(deep, uZen * .42, clamp(.34 + h * .62, 0., 1.));
        c = mix(c, uHor * .8, smoothstep(.42, .85, h) * .4 + (1. - rough) * smoothstep(.5, .75, fbm(vec2(r.x * .5, r.y * .09 + uT * .03))) * .4);
        // 白波は荒れた所の波頭だけ。長さと太さをそろえない
        float cap = smoothstep(.62, .78, vn(vec2(r.x * 1.5 - uT * 1.4, r.y * .42))) * smoothstep(.55, .95, mid * .5 + big * .5 + chop) * rough;
        float foam = cap * .9;
        // 島の岩場で砕ける波
        float d = isle(p);
        // 建物の間に入り込んだ水は静かなまま
        float shore = smoothstep(-1.4, -.3, d);
        float ring = pow(.5 + .5 * sin(d * 2.1 + uT * 2.2 + fbm(p * .3) * 6.), 5.);
        float lace = smoothstep(.34, .62, vn(p * 2.3 + vec2(uT * .5, -uT * .3)));
        foam += shore * smoothstep(5., 1., d) * ring * lace * .85;
        foam += shore * smoothstep(.9, 0., d - .9 - sin(uT * 2.1 + p.x * .6 + p.y * .4) * .5 - (fbm(p * .9) - .5) * 3.) * (.25 + .7 * lace);
        // 追ってくる潮の先頭。白い線と、後ろに残る泡
        c = mix(c, mix(uHor * .5, vec3(.14, .3, .52), .6), smoothstep(7., 0., edge) * .5);
        foam += smoothstep(.75, .45, edge) * (.72 + .28 * vn(p * 3. + uT));
        foam += smoothstep(3.2, .7, edge) * smoothstep(.56, .72, vn(p * 2.8 + uT * .6)) * .7;
        foam += smoothstep(.22, 0., abs(edge - 3.9 - sin(uT * .9 + p.x * .5) * .7)) * .8 * smoothstep(.3, .6, vn(p * .8 - uT * .4));
        c = mix(c, vec3(.88, .91, .98), clamp(foam, 0., 1.));
        c += vec3(.1, .11, .14) * smoothstep(.7, .2, edge);
        vec2 v = normalize(vW.xz - cameraPosition.xz); float toSun = max(dot(v, vec2(-.7071, -.7071)), 0.);
        float glint = step(.6, vn(vec2(r.x * 1.8 + uT * 1.1, r.y * .5))) * step(.1, h);
        c += uSunC * uEnd * (pow(toSun, 900.) * (.5 + 2.2 * glint) + pow(toSun, 90.) * (.12 + .25 * glint));
        float far = smoothstep(60., 300., length(vW.xz - cameraPosition.xz)); c = mix(c, uHor, far * far * uEnd);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(330, 64).rotateX(-Math.PI / 2), seaMat); sea.position.set(8, -0.7, 14); group.add(sea);
  anim.push(() => { land.visible = U.front.value > -200; sea.position.y = U.sea.value; sea.visible = U.front.value < 180; });

  // --- 岩に当たるしぶき。潮が満ちてから立つ ---
  {
    const q = rng(523), tex = softTex();
    for (let n = 0; n < 4; n++) {
      const at = [];
      for (const [x0, z0, x1, z1] of SHORE) { const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len; for (let k = q() * 6; k < len; k += 4 + q() * 5) { const u = k / len; for (let j = 0; j < 7; j++) at.push([mix(x0, x1, u) + nx * (1.2 + q() * 0.9) + (q() - 0.5) * 1.4, mix(z0, z1, u) + nz * (1.2 + q() * 0.9) + (q() - 0.5) * 1.4, 0.3 + q()]); } }
      const g = new THREE.BufferGeometry(), a = new Float32Array(at.length * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const mat = new THREE.PointsMaterial({ map: tex, color: '#fff4e8', size: 0.8, transparent: true, depthWrite: false }), pts = new THREE.Points(g, mat); pts.frustumCulled = false; group.add(pts);
      anim.push((t) => { const k = (t * 0.42 + n / 4) % 1, up = Math.sin(k * Math.PI); at.forEach(([x, z, h], i) => a.set([x, U.sea.value + up * h * 1.5 - 0.1, z], i * 3)); g.attributes.position.needsUpdate = true; mat.opacity = up * 0.75; mat.size = 0.45 + k * 0.9; pts.visible = U.front.value < 40 && U.sea.value > -0.2; });
    }
  }

  // --- 終わりの空。水平線の朝日 ---
  const dome = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uT: U.t, uZen: U.zen, uHor: U.hor, uSunC: U.sunC, uEnd: U.end },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform float uT, uEnd; uniform vec3 uZen, uHor, uSunC; ${NOISE}
      void main(){
        vec3 d = normalize(vW - cameraPosition);
        float y = max(d.y + .012, 0.);
        vec3 c = mix(uHor, uZen, smoothstep(0., .16, y));
        float a = atan(d.z, d.x);
        float cl = smoothstep(.55, .75, fbm(vec2(a * 4. + uT * .01, y * 55.))) * smoothstep(.02, .06, y) * smoothstep(.2, .08, y);
        c = mix(c, uSunC, cl * .75);
        vec3 s = normalize(vec3(-.7071, .006, -.7071)); float k = max(dot(d, s), 0.);
        c += uSunC * ((smoothstep(.99965, .99985, k) * 2.2 + pow(k, 500.) * .7) * uEnd + pow(k, 24.) * .28);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  dome.userData.fx = true; dome.visible = false; group.add(dome); anim.push(() => { dome.visible = U.view.value > 0.01; });
}

// ---- 動くもの ----
function sheep(m, kit) {
  const o = new THREE.Group(), list = [], mat = std({ vertexColors: true, roughness: 0.9 }), r = rng(Math.round(m.x * 13 + m.z * 7));
  piece(list, ballG(0.3, 10, 8), '#f4eee2', 0, 0.38, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; piece(list, ballG(0.16, 8, 6), '#f8f4ea', Math.cos(a) * 0.24, 0.34 + (i % 3) * 0.08, Math.sin(a) * 0.24); }
  piece(list, ballG(0.17, 10, 8), '#3c3034', 0.36, 0.55, 0); piece(list, ballG(0.11, 8, 6), '#f8f4ea', 0.33, 0.72, 0);
  for (const s of [-1, 1]) { piece(list, coneG(0.06, 0.2, 5), '#3c3034', 0.33, 0.6, s * 0.18, s * 1.5); piece(list, ballG(0.035, 6, 4), '#ffffff', 0.5, 0.6, s * 0.07); for (const x of [-0.14, 0.14]) piece(list, cylG(0.045, 0.045, 0.24, 6), '#3c3034', x, 0.1, s * 0.13); }
  o.add(merged(list, mat));
  const turn = r() * TAU, k0 = r() * 9;
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k + Math.sin(t * 2.4 + k0) * 0.02, 1 + k); o.rotation.y = turn + Math.sin(t * 0.5 + k0) * 0.6; });
  return o;
}
function cart(m, kit) {
  const o = new THREE.Group(), list = [], mat = std({ vertexColors: true, roughness: 0.7 }), wheels = [];
  piece(list, boxG(0.62, 0.3, 0.66), '#8a5c38', 0, 0.3, 0); for (const s of [-1, 1]) piece(list, boxG(0.66, 0.07, 0.06), '#5a3c28', 0, 0.45, s * 0.33);
  for (let i = 0; i < 9; i++) piece(list, ballG(0.13, 8, 6), ['#e8b030', '#c8483c', '#6c9c40'][i % 3], (i % 3 - 1) * 0.17, 0.52, ((i / 3 | 0) - 1) * 0.18);
  for (const s of [-1, 1]) piece(list, boxG(0.05, 0.05, 0.6), '#5a3c28', s * 0.2, 0.34, -0.55);
  o.add(merged(list, mat));
  for (const s of [-1, 1]) { const wl = []; piece(wl, new THREE.TorusGeometry(0.19, 0.04, 6, 16), '#3c2c24', 0, 0, 0, 0, Math.PI / 2); for (const a of [0, 1.05, 2.1]) piece(wl, boxG(0.03, 0.36, 0.04), '#3c2c24', 0, 0, 0, a); const w = merged(wl, mat); w.position.set(s * 0.38, 0.19, 0); o.add(w); wheels.push(w); }
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const w of wheels) w.rotation.x = m.pz / 0.19; });
  return o;
}
// 大きな銅の鍋。打つと手前が跳ね上がり、オムレツが宙返りする
function pan(m, kit) {
  const o = new THREE.Group(), tip = new THREE.Group(), list = [], mat = std({ vertexColors: true, roughness: 0.3, metalness: 0.75 });
  const R = m.r + 0.12;
  piece(list, cylG(R, R - 0.14, 0.14, 36), '#d4783c', 0, 0.0, 0);
  piece(list, new THREE.TorusGeometry(R, 0.07, 8, 40), '#f0a060', 0, 0.08, 0, Math.PI / 2);
  piece(list, boxG(0.22, 0.1, 1.9), '#2c2830', 0, 0.06, R + 0.9); piece(list, new THREE.TorusGeometry(0.17, 0.05, 6, 16), '#2c2830', 0, 0.06, R + 1.98, Math.PI / 2);
  tip.add(merged(list, mat));
  const inner = shade(new THREE.Mesh(cylG(R - 0.12, R - 0.12, 0.02, 32), std({ color: '#a8542c', roughness: 0.35, metalness: 0.5 }))); inner.position.y = 0.075; tip.add(inner);
  const egg = shade(new THREE.Mesh(ballG(0.5, 16, 10), std({ color: '#ffc83c', roughness: 0.55, emissive: lin('#4a2c00') }))); egg.scale.set(1, 0.3, 0.75); tip.add(egg);
  const hinge = new THREE.Group(); hinge.position.set(0, 0, R); tip.position.set(0, 0, -R); hinge.add(tip); o.add(hinge); o.position.set(m.x, m.y, m.z);
  // 狙う向きの矢じるし
  const chev = []; for (const k of [1.25, 1.65, 2.05]) for (const s of [-1, 1]) piece(chev, boxG(0.34, 0.02, 0.09), '#ffd070', s * 0.12, 0.02, -k, 0, -s * 0.7);
  const cm = std({ vertexColors: true, emissive: lin('#ff9c30'), emissiveIntensity: 0.6 }); o.add(merged(chev, cm));
  kit.anim.push((t, w) => {
    const a = w.t - m.hit, k = m.hit && a >= 0 && a < 1.2 ? Math.sin(cl(a / 0.5) * Math.PI) : 0;
    hinge.rotation.x = -k * 0.75;
    const f = m.hit && a >= 0 && a < 1.1 ? a / 1.1 : 1;
    egg.position.set(-0.45, 0.14 + Math.sin(f * Math.PI) * 2.4, 0.2); egg.rotation.x = f < 1 ? f * TAU * 2 : Math.sin(t * 9) * 0.04;
    cm.emissiveIntensity = 0.5 + 0.5 * Math.max(0, Math.sin(t * 5));
  });
  return o;
}
// 荷揚げのそり。木の台と、開いたり閉じたりする柵
function sled(m, kit) {
  const o = new THREE.Group(), list = [], mat = std({ vertexColors: true, roughness: 0.65 });
  piece(list, boxG(m.hw * 2, m.th * 2, m.hd * 2), '#a87444', 0, -m.th, 0);
  for (let i = -2; i <= 2; i++) piece(list, boxG(0.03, 0.01, m.hd * 2 - 0.1), '#5a3c24', i * 0.38, 0.005, 0);
  for (const s of [-1, 1]) piece(list, boxG(m.hw * 2 + 0.5, 0.14, 0.14), '#5a3c28', 0, -0.3, s * (m.hd - 0.12));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { piece(list, boxG(0.12, m.wall + 0.16, 0.12), '#5a3c28', x * (m.hw - 0.06), m.wall / 2, z * (m.hd - 0.06)); piece(list, ballG(0.09, 8, 6), '#e8b84a', x * (m.hw - 0.06), m.wall + 0.16, z * (m.hd - 0.06)); }
  o.add(merged(list, mat));
  const open = {};
  for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
    const gl = [], len = (x ? m.hd : m.hw) * 2;
    for (const y of [0.2, m.wall - 0.04]) piece(gl, boxG(x ? 0.07 : len - 0.2, 0.08, x ? len - 0.2 : 0.07), '#c89058', 0, y, 0);
    for (let i = 1; i < 5; i++) { const u = (i / 5 - 0.5) * len; piece(gl, boxG(0.06, m.wall, 0.06), '#c89058', x ? 0 : u, m.wall / 2, x ? u : 0); }
    const leaf = merged(gl, mat); leaf.position.set(x * (m.hw - 0.05), 0, z * (m.hd - 0.05)); o.add(leaf); open[s] = 1;
    kit.anim.push(() => { open[s] += ((m.open.includes(s) ? 0.03 : 1) - open[s]) * 0.25; leaf.scale.y = open[s]; });
  }
  kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
  return o;
}

let endK = 0, rideK = 0, front = 190, seen = -9, near0 = 1, far0 = 200;
const smooth = (k) => k * k * (3 - 2 * k), BASE = new THREE.Vector3(), SET = new THREE.Vector3();
const HOME = new THREE.Vector3(1, 0.98, 1).normalize(), FAR = new THREE.Vector3(0.7, 0.2, 0.7).normalize(), LOW = new THREE.Vector3(0.7, 0.34, 0.7).normalize(), AT = new THREE.Vector3(), DIR = new THREE.Vector3();

export default {
  ground: GROUND, skirt: Infinity, thick: 0.24,
  dust: [0.05, 0.12, '#ffe8d0'],
  floor: { main: ['#ffffff', '#f2ece4'], lawn: ['#ffffff', '#f4f4ee'], wall: ['#ffffff', '#ffffff'] },
  trim: { color: '#f0e0c4', roughness: 0.5 },
  mat: (name) => (SURFACE[name] || SURFACE.main)(),
  side: () => (sideMat()),
  rails(rails) {
    // 砂と草原は杭と綱、町から上は石の胸壁
    const g = new THREE.Group(), list = [], mat = std({ vertexColors: true, roughness: 0.75 });
    for (const q of rails) {
      const u = new THREE.Vector3(...q.u), c = new THREE.Vector3(...q.c), len = q.e[0] * 2, h = q.e[1] * 2, sandy = c.y < 1.8 && c.x + c.z > 30, ry = -Math.atan2(u.z, u.x), tilt = Math.asin(cl(u.y, -1, 1));
      if (sandy) {
        const n = Math.max(1, Math.round(len / 1.1));
        for (let i = 0; i <= n; i++) { const p = c.clone().addScaledVector(u, (i / n - 0.5) * (len - 0.16)); piece(list, cylG(0.085, 0.1, h + 0.16, 7), '#8a6444', p.x, p.y + 0.02, p.z); piece(list, ballG(0.1, 7, 5), '#e8dcc0', p.x, p.y + h / 2 + 0.1, p.z); }
        for (const k of [0.34, 0.04]) piece(list, boxG(len, 0.055, 0.055), '#d8c498', c.x, c.y + h * k, c.z, 0, ry, tilt);
      } else {
        piece(list, boxG(len, h, q.e[2] * 2), '#b8a284', c.x, c.y, c.z, 0, ry, tilt);
        piece(list, boxG(len + 0.05, 0.1, q.e[2] * 2 + 0.1), '#e0cca8', c.x, c.y + q.e[1] + 0.04, c.z, 0, ry, tilt);
      }
    }
    g.add(merged(list, mat)); return g;
  },
  mover: (m, kit) => (m.type === 'tray' ? sled(m, kit) : m.skin === 'sheep' ? sheep(m, kit) : m.skin === 'cart' ? cart(m, kit) : m.skin === 'pan' ? pan(m, kit) : null),
  check(c, i, kit) {
    // 通った場所には、貝の灯がともる
    const g = new THREE.Group(), lamp = std({ color: '#f4e8d8', emissive: lin('#ffb860'), emissiveIntensity: 0.1, roughness: 0.4 });
    const spots = [[c.x + 0.25, c.z + 0.25], [c.x + c.w - 0.25, c.z + 0.25]];
    for (const [x, z] of spots) { const s = shade(new THREE.Mesh(coneG(0.16, 0.22, 9), lamp)); s.position.set(x, c.h + 0.11, z); g.add(s); }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; lamp.emissiveIntensity = on ? 2.2 + Math.sin(t * 4) * 0.3 : 0.15; });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + 1.6, z = G.z + G.d / 2, list = [], mat = std({ vertexColors: true, roughness: 0.4 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, long = i % 4 === 0 ? 2 : i % 2 === 0 ? 1.4 : 0.9; piece(list, coneG(0.18, long, 3), i % 2 ? '#c8483c' : '#f4e0b0', x + Math.cos(a) * long / 2, G.h + 0.02, z - Math.sin(a) * long / 2, 0, a, -Math.PI / 2); }
    const rose = merged(list, mat); rose.scale.y = 0.12; rose.position.y = G.h * 0.88; g.add(rose);
    const gold = std({ color: '#ffd878', emissive: lin('#ff9c20'), emissiveIntensity: 1 }), ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.06, 8, 64), gold); ring.rotation.x = Math.PI / 2; ring.position.set(x, G.h + 0.04, z); g.add(ring);
    kit.anim.push((t) => { gold.emissiveIntensity = 1 + Math.sin(t * 3) * 0.5; });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); ['#1d2c63', '#8a6c9c', '#e8a898'].forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build,
  mood(t, w, env) {
    const dt = cl(env.dt || 0.016, 0, 0.1), b = w.ball, i = w.checkIndex;
    const jump = !(w.t - seen >= 0 && w.t - seen < 1); seen = w.t;
    const done = w.done, k = (s) => (jump ? 1 : 1 - Math.exp(-dt * s));
    const hour = done || i >= 6 ? 3 : i >= 4 ? 2 : i >= 1 ? 1 : 0;
    toward(HOURS[hour], k(0.9));
    U.t.value = t; U.zen.value.copy(now.zen); U.hor.value.copy(now.hor); U.sand.value.copy(now.sand); U.sunC.value.copy(now.sunC); U.day.value = mix(U.day.value, hour, k(0.9));
    // 潮は始まりから後ろに見え、玉の後ろに 9 以上の間を残して寄せる
    if (jump || front > 150) front = b.x + b.z + 13;
    if (done || i >= 5) front = Math.max(-1000, jump ? -1000 : front - dt * (front < -40 ? 900 : done ? 60 : 7));
    else front = Math.max(b.x + b.z + 9, front - dt * (i < 1 ? 2.2 : 4.5));
    U.front.value = front;
    const high = done || i >= 6 ? 0.55 : i >= 2 ? 0.06 : -0.7;
    U.sea.value = mix(U.sea.value, high, jump ? 1 : 1 - Math.exp(-dt * 0.5));
    env.sun.color.copy(now.sun); env.sun.intensity = now.power; env.sun.position.set(-22, 24, 20);
    env.fill.color.copy(now.up); env.fill.groundColor.copy(now.down); env.fill.intensity = now.fill;
    env.rim.color.copy(now.rim); env.haze.color.copy(now.haze); env.haze.near = now.near; env.haze.far = now.far; env.bloom.strength = now.bloom;
    env.dust.material.color.copy(now.sunC);

    // 始まりは島の影を遠くに見せてから玉に寄り、着いたら目の高さを下げて海に浮かぶ島を見せる
    const cam = env.camera, portrait = cam.aspect < 0.9;
    if (cam.position.distanceToSquared(SET) > 1e-6) { BASE.copy(cam.position); near0 = cam.near; far0 = cam.far; }
    endK = done ? Math.min(1, endK + dt / 3.2) : 0;
    const moved = Math.hypot(b.x - 36, b.z - 36);
    const intro = !done && i < 0 ? smooth(cl(1 - (w.t - 0.8) / 2.6)) * smooth(cl(1 - moved / 3)) : 0;
    const tray = w.movers.find((m) => m.type === 'tray');
    const riding = !done && tray?.going && Math.hypot(b.x - tray.px, b.z - tray.pz) < 1.5;
    rideK = jump ? 0 : mix(rideK, riding ? 1 : 0, 1 - Math.exp(-dt * 2));
    const e = smooth(endK), s = Math.max(e, intro);
    U.end.value = e; U.view.value = s;
    if (s > 0) {
      if (e > 0) { AT.set(portrait ? 10 : 12, portrait ? -2.5 : -0.8, portrait ? 1 : -1).multiplyScalar(e); DIR.copy(HOME).lerp(FAR, e).normalize(); }
      else { AT.set(-13, 11.5, -13).multiplyScalar(intro); DIR.copy(HOME).lerp(LOW, intro).normalize(); }
      cam.position.copy(AT).addScaledVector(DIR, mix(BASE.length(), e > 0 ? (portrait ? 164 : 92) : (portrait ? 132 : 86), s));
      cam.lookAt(AT); cam.near = 1; cam.far = 900; cam.updateProjectionMatrix();
      env.haze.near = mix(now.near, 100, s); env.haze.far = mix(now.far, e > 0 ? 420 : 210, s);
      SET.copy(cam.position);
    } else if (rideK > 0.01) {
      cam.position.copy(BASE).multiplyScalar(1 + 0.38 * rideK); cam.lookAt(0, 0, 0); cam.near = near0; cam.far = far0 + 40; cam.updateProjectionMatrix();
      env.haze.far = now.far + 30 * rideK; SET.copy(cam.position);
    } else if (SET.x !== 0) {
      cam.position.copy(BASE); cam.lookAt(0, 0, 0); cam.near = near0; cam.far = far0; cam.updateProjectionMatrix(); SET.set(0, 0, 0);
    }
  },
};
