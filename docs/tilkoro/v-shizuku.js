// 「一滴の水」の見た目。雪の結晶 → 苔の沢 → 滝 → 雨の町 → 夕凪の海 → 月夜の雲 → 朝の雪。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const P = window.KatamukiShizuku, TAU = Math.PI * 2, GROUND = -1.3;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const U = { t: { value: 0 }, night: { value: 0 }, wet: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, sky: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() } };

// 時刻ごとの光。0 夜明け 1 朝 2 昼 3 夕立 4 夕焼け 5 月夜 6 次の朝
const HOURS = [
  { sun: '#90b0ff', power: 1.7, up: '#5c7cd8', down: '#1c2450', fill: 0.95, rim: '#80b8ff', haze: '#34508c', near: 10, far: 66, bloom: 0.5, sky: '#0a1440', mid: '#26407c', low: '#7898d0', tint: '#7c94d8', at: [-30, 20, 14], night: 0.5, wet: 0 },
  { sun: '#fff0c4', power: 3, up: '#c4e4ff', down: '#4c7c40', fill: 0.8, rim: '#c8ffb0', haze: '#8cc4ae', near: 8, far: 40, bloom: 0.34, sky: '#3f86d8', mid: '#a6dcee', low: '#fff2ce', tint: '#f4ffe0', at: [-22, 36, 14], night: 0, wet: 0 },
  { sun: '#ffffff', power: 3.2, up: '#b0dcff', down: '#3c6c68', fill: 0.85, rim: '#a0f0ff', haze: '#94c8dc', near: 9, far: 44, bloom: 0.36, sky: '#2470d4', mid: '#8acdf4', low: '#eafcff', tint: '#ffffff', at: [-10, 46, 8], night: 0, wet: 0 },
  { sun: '#98acd4', power: 1.35, up: '#7c94c4', down: '#2c3650', fill: 1, rim: '#8fd0ff', haze: '#4a5c80', near: 6, far: 32, bloom: 0.62, sky: '#222e4a', mid: '#47587a', low: '#8593aa', tint: '#7080a8', at: [-14, 40, 20], night: 0.55, wet: 1 },
  { sun: '#ffd488', power: 2.7, up: '#58c8d0', down: '#0c4450', fill: 0.85, rim: '#ffd070', haze: '#2c6c78', near: 12, far: 70, bloom: 0.46, sky: '#06384e', mid: '#127880', low: '#f0d080', tint: '#a8dcd4', at: [-34, 14, 30], night: 0.15, wet: 0 },
  { sun: '#c0d4ff', power: 2.2, up: '#3858e0', down: '#08104a', fill: 0.85, rim: '#90b0ff', haze: '#0c1c78', near: 20, far: 85, bloom: 0.6, sky: '#020a48', mid: '#0c249c', low: '#3450c0', tint: '#5468c8', at: [-16, 40, -6], night: 1, wet: 0 },
  { sun: '#ffe2a0', power: 3.2, up: '#dce8ff', down: '#b0a070', fill: 0.85, rim: '#ffe8a8', haze: '#f6e4b4', near: 20, far: 92, bloom: 0.4, sky: '#a8c4dc', mid: '#f8e2a8', low: '#fff8dc', tint: '#fff0c4', at: [-30, 14, 16], night: 0, wet: 0 },
].map((h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'string' ? lin(v) : v])));
const now = Object.fromEntries(Object.entries(HOURS[0]).map(([k, v]) => [k, v.clone ? v.clone() : Array.isArray(v) ? [...v] : v]));
const toward = (to, k) => { for (const [n, v] of Object.entries(to)) { if (v.isColor) now[n].lerp(v, k); else if (Array.isArray(v)) now[n] = now[n].map((q, i) => mix(q, v[i], k)); else now[n] = mix(now[n], v, k); } };

// 玉がいま何の姿か: 0 氷 1 水 2 湯気 3 雲 4 雪
function phase(w) {
  const b = w.ball, ck = w.checkIndex;
  const over = (q) => b.x > q.x - 0.4 && b.x < q.x + q.w + 0.4 && b.z > q.z - 0.4 && b.z < q.z + q.d + 0.4;
  if (ck >= 6 && (w.done || (over(P.snow) && b.y > 17.5))) return 4;
  if (ck >= 4) return 3;
  if (ck >= 3 && over(P.sun) && b.y > 3.4) return 2;
  return ck < 0 && b.x < 13.3 ? 0 : 1;
}
let seaK = 0;
function hourOf(w) {
  const b = w.ball, ck = w.checkIndex, ph = phase(w);
  if (ph === 4) return 6;
  if (ck >= 4) return 5;
  if (ph === 2 || (ck >= 3 && (b.x < 9 || b.z > 34))) return 4;
  if (ck >= 2 || (ck >= 1 && b.y < 7)) return 3;
  if (ck >= 1) return 2;
  return ck >= 0 ? 1 : 0;
}

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .57 + vn(p * 2.13 + 7.) * .29 + vn(p * 4.41 + 3.) * .14; }
vec2 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; vec2 id = i; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 r = g + vec2(h21(i + g), h21(i + g + 17.7)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), h21(id + 3.1)); }
`;
// 装置の座標 vP を使って色を足す
function local(m, key, frag) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.t, uNight: U.night, uWet: U.wet, uTint: U.tint });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNl = normal;\n#ifdef USE_INSTANCING\nvP = (instanceMatrix * vec4(position, 1.)).xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vNl; uniform float uT, uNight, uWet; uniform vec3 uTint;\n${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec2 p = vP.xz; ${frag}
        roughnessFactor = mix(roughnessFactor, roughnessFactor * .25, uWet); }`);
  };
  m.customProgramCacheKey = () => 'shizuku|' + key;
  return m;
}
const vc = (o) => phys({ vertexColors: true, ...o });
const SURFACE = {
  snow: () => local(vc({ roughness: 0.75, sheen: 0.6, sheenColor: lin('#b8ccff') }), 'snow', `
    float a = fbm(p * 1.1), g = h21(floor(p * 26.));
    diffuseColor.rgb *= mix(vec3(.62, .74, 1.0), vec3(1.05), smoothstep(.3, .66, a)) * (.92 + .16 * vn(p * 9.));
    totalEmissiveRadiance += vec3(1.8, 2., 2.4) * step(.985, g) * pow(max(sin(uT * 2.6 + g * 900.), 0.), 8.) + diffuseColor.rgb * vec3(.02, .03, .09);`),
  ice: () => local(vc({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0.15 }), 'ice', `
    vec2 c = cell(p * 1.3 + fbm(p * 2.) * .6);
    diffuseColor.rgb = mix(vec3(.12, .42, .66), vec3(.56, .84, 1.), fbm(p * .8) * .8 + c.y * .35) + vec3(.55) * smoothstep(.07, .0, c.x);
    totalEmissiveRadiance += diffuseColor.rgb * .08;`),
  lawn: () => local(vc({ roughness: 0.92, sheen: 1, sheenColor: lin('#c8ff80') }), 'moss', `
    vec2 c = cell(p * 5.5), c2 = cell(p * 14.); float a = fbm(p * .8);
    vec3 moss = mix(vec3(.018, .09, .012), vec3(.22, .42, .02), smoothstep(.0, .55, c.x) * .75 + .25 * c2.y);
    moss = mix(moss, vec3(.42, .46, .03), smoothstep(.55, .75, a)); diffuseColor.rgb = moss * (.75 + .5 * smoothstep(.0, .4, c2.x));
    float g = h21(floor(p * 17.)); float dew = step(.988, g) * (.4 + .6 * pow(max(sin(uT * 1.7 + g * 600.), 0.), 4.));
    totalEmissiveRadiance += vec3(.9, 1.2, 1.3) * dew * (1. - uNight * .7);`),
  floor: () => local(vc({ roughness: 0.5, clearcoat: 0.3 }), 'cobble', `
    vec2 c = cell(p * 2.3);
    vec3 stone = mix(vec3(.19, .14, .12), vec3(.46, .34, .25), c.y) * (.8 + .4 * vn(p * 13.));
    diffuseColor.rgb = mix(vec3(.05, .04, .04), stone, smoothstep(.02, .1, c.x));
    totalEmissiveRadiance += vec3(.9, .45, .14) * uWet * smoothstep(.62, .8, vn(p * vec2(.9, 2.6) + 3.)) * .09;`),
  wall: () => local(vc({ roughness: 0.6 }), 'coping', `
    if (p.x < 17.6 && p.y > 33.6 && vP.y < 2.7) discard;
    float row = floor(p.y * 2.); vec2 q = vec2(p.x * 1.4 + h21(vec2(row, 1.)), p.y * 2.);
    diffuseColor.rgb = mix(vec3(.2, .22, .26), vec3(.42, .42, .42), h21(floor(q))) * (.3 + .7 * smoothstep(.0, .08, min(fract(q.x), fract(q.y))));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .2, .03), smoothstep(.55, .72, fbm(p * 2.2)));`),
  cloud: () => local(vc({ roughness: 0.95, sheen: 1, sheenColor: lin('#c0d0ff'), emissive: lin('#1c2450') }), 'cloud', `
    vec2 q = p * .75 + vec2(uT * .04, 0.); q += fbm(q * 1.9) * .7;
    float a = fbm(q), lit = clamp((a - fbm(q + vec2(.2, -.16))) * 3.4, -1., 1.), wisp = fbm(q * 4.3);
    diffuseColor.rgb = mix(vec3(.14, .22, .68), vec3(.97, .98, 1.), smoothstep(.28, .7, a)) + lit * .14 + (wisp - .5) * .12;
    totalEmissiveRadiance += vec3(.5, .6, 1.) * max(lit, 0.) * .12 * uNight;`),
  bed: () => local(phys({ color: '#ffffff', roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide }), 'bed', `
    vec2 c = cell(p * 3.2 + vec2(0., vP.y * 1.7));
    diffuseColor.rgb = mix(vec3(.02, .1, .11), mix(vec3(.18, .22, .2), vec3(.55, .42, .24), c.y), smoothstep(.02, .14, c.x)) * (.7 + .5 * vn(p * 11.));
    float a = vn(p * 3.1 + vec2(uT * .7, -uT * .4)), b = vn(p * 3.4 + vec2(-uT * .5, uT * .6) + 7.);
    totalEmissiveRadiance += vec3(.45, .9, .85) * pow(1. - abs(a - b), 14.) * .35 * (1. - uNight * .6);`),
};
// 崖と石垣。上は苔か雪、下は地層
const rock = (snowFrom = 14.5) => local(phys({ color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide }), 'rock' + snowFrom, `
    vec2 q = vec2(vP.x - vP.z, vP.y); float a = fbm(q * vec2(.8, .5));
    float sea = step(vP.z, 1e3) * step(33.6, vP.z) * step(vP.x, 17.6) * step(vP.y, 2.75);
    float top = step(vP.x, 13.4) * step(vP.z, 6.6) * step(9., vP.y);
    float town = step(8.5, vP.x) * step(vP.x, 42.) * step(19., vP.z) * step(vP.z, 37.) * step(vP.y, 5.6);
    float wood = step(12.4, vP.x) * step(vP.z, 20.) * step(6., vP.y) * (1. - top);
    vec3 col = mix(vec3(.07, .08, .11), vec3(.30, .24, .21), a) * (.75 + .4 * vn(q * 5.));
    vec2 c = cell(q * vec2(.9, 1.1) + a * .8); col *= .5 + .5 * smoothstep(.0, .18, c.x);
    if (wood > .5) {
      // 丸い岩を積んだ沢の崖。上の面ほど苔が厚い
      vec2 g = q * vec2(.7, .85) + vec2(fbm(q * .9), fbm(q * 1.1 + 5.)) * .5; vec2 i0 = floor(g), f = fract(g); float best = 9., id = 0.; vec2 rel = vec2(0.);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 r = f - o - vec2(.2) - .6 * vec2(h21(i0 + o), h21(i0 + o + 17.7)); float d = length(r); if (d < best) { best = d; rel = r; id = h21(i0 + o + 3.); } }
      float ball = sqrt(max(0., 1. - best * best * 2.2));
      col = mix(vec3(.10, .09, .09), vec3(.34, .28, .22), id) * (.12 + 1.05 * ball + .25 * rel.y) * (.85 + .3 * vn(q * 9.));
      col = mix(col, vec3(.07, .2, .015) + vec3(.16, .22, 0.) * vn(q * 16.), smoothstep(.02, .3, rel.y + (fbm(q * 4.) - .5) * .7) * step(.2, ball));
    }
    if (top > .5) {
      // 氷と雪の岩棚。棚の上に雪が積もり、下に青い氷の柱が下がる
      float yy = vP.y + fbm(q * vec2(.55, .3)) * 2.6, lv = yy * .42 + fbm(vec2(yy * .5, 3.)) * 1.2 + fbm(q * vec2(1.6, .2)) * .5, f = fract(lv);
      float col1 = fbm(vec2(q.x * 3.2 + floor(lv) * 7., q.y * .25));
      vec3 iceC = mix(vec3(.03, .12, .3), vec3(.3, .62, .9), smoothstep(.25, .8, col1)) * (.45 + .75 * f) + vec3(.5) * pow(max(0., sin(q.x * 7. + col1 * 9.)), 20.) * f;
      float cap = smoothstep(.70, .76, f + (vn(q * vec2(2.3, .4)) - .5) * .28) * smoothstep(.3, .5, fbm(vec2(q.x * .8 + floor(lv) * 5.3, floor(lv))));
      float bare = smoothstep(.48, .6, fbm(q * vec2(.75, .55) + 3.));
      iceC = mix(iceC, mix(vec3(.05, .07, .13), vec3(.26, .3, .42), fbm(q * vec2(2.2, 3.))) , bare);
      col = mix(iceC, vec3(.82, .88, 1.) * (.86 + .24 * vn(q * 6.)), cap);
      col = mix(col, vec3(.85, .9, 1.), smoothstep(16.9, 17.7, vP.y + (vn(vec2(q.x * 3., 1.)) - .5) * 1.6));
    }
    if (!(top > .5) && !(town > .5) && !(sea > .5)) col = mix(col, vec3(.80, .86, 1.), smoothstep(${snowFrom.toFixed(1)}, ${(snowFrom + 0.9).toFixed(1)}, vP.y + a * 2.));
    if (town > .5) {
      float row = floor(vP.y * 3.2); vec2 bq = vec2((vP.x - vP.z) * 1.5 + mod(row, 2.) * .5, vP.y * 3.2);
      col = mix(vec3(.30, .11, .07), vec3(.55, .27, .15), h21(floor(bq))) * (.35 + .65 * smoothstep(.0, .09, min(fract(bq.x), fract(bq.y))));
      // 石のアーチは、灯る窓と水門を交互に並べる
      float bay = floor((vP.x - vP.z) / 2.4), gate = mod(bay, 2.), cx = (fract((vP.x - vP.z) / 2.4) - .5) * 2.4;
      float base = mix(2.3, 1.7, gate), r0 = mix(.5, .72, gate), ay = vP.y - base, arch = length(vec2(cx, max(ay, 0.))), low = mix(.55, -1.3, gate);
      vec2 sq = vec2(atan(max(ay, 0.), cx) * 4.5, vP.y * 3.);
      col = mix(col, vec3(.55, .5, .42) * (.55 + .45 * smoothstep(.0, .12, min(fract(sq.x), fract(sq.y)))), step(arch, r0 + .24) * step(low - .2, vP.y));
      float hole = step(arch, r0) * step(low, vP.y);
      col = mix(col, vec3(.02, .03, .06), hole);
      float bars = max(step(.82, fract(cx * 4.)), step(.86, fract(vP.y * 2.4))) * hole * gate;
      col = mix(col, vec3(.16, .09, .04), bars);
      col += vec3(.05, .14, .2) * hole * gate * (1. - bars) * step(vP.y, .9) * (.5 + vn(vec2(cx * 6., vP.y * 9. - uT * 2.)));
      totalEmissiveRadiance += vec3(2.4, 1.3, .4) * hole * (1. - gate) * (.14 + uNight) * smoothstep(.02, .06, abs(cx)) * smoothstep(.02, .07, abs(ay));
      col = mix(col, vec3(.05, .16, .05), smoothstep(.45, .65, fbm(q * 1.4)) * smoothstep(1.6, .2, vP.y));
    }
    if (sea > .5) discard;
    float gorge = step(31.6, vP.x) * step(vP.z, 34.) * step(5.6, vP.y);
    col = mix(col, col * vec3(.35, .5, .75) + vec3(.12, .2, .28) * smoothstep(.6, .9, vn(vec2((vP.x - vP.z) * 5., vP.y * .5 + uT * 1.6))), gorge * .8);
    diffuseColor.rgb = col; totalEmissiveRadiance += col * uTint * .03;`);

// ---- 流れる水 ----
function runWater(s, anim, deep, shallow) {
  const nu = s.nu, nv = s.nv, W = nu + 1, pos = new Float32Array(W * (nv + 1) * 3), uv = new Float32Array(W * (nv + 1) * 2), ix = [], mid = (nv >> 1) * W;
  let len = 0;
  for (let i = 0; i <= nu; i++) {
    if (i) len += Math.hypot(...s.pts[mid + i].map((v, k) => v - s.pts[mid + i - 1][k]));
    for (let j = 0; j <= nv; j++) { const n = j * W + i, p = s.pts[n], e = j / nv * 2 - 1; pos.set([p[0], p[1] + 0.05 + 0.04 * (1 - e * e), p[2]], n * 3); uv.set([len, j / nv], n * 2); }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (g.attributes.normal.getY(mid + 1) < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals(); }
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { t: U.t, night: U.night, skyC: U.mid, lowC: U.low, deep: { value: lin(deep) }, shallow: { value: lin(shallow) }, len: { value: len } },
    vertexShader: 'varying vec2 q; varying vec3 n, v; void main(){ q = uv; vec4 w = modelMatrix * vec4(position, 1.); n = normalize(mat3(modelMatrix) * normal); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 q; varying vec3 n, v; uniform float t, night, len; uniform vec3 skyC, lowC, deep, shallow; ${NOISE}
      void main(){
        float steep = smoothstep(.93, .62, abs(normalize(n).y));
        vec2 p = vec2(q.x * 1.5 - t * (2.6 + steep * 2.), q.y * 7.);
        float a = vn(p * vec2(1., 1.3)), b = vn(p * vec2(2.3, 2.) - vec2(t * 1.1, 0.) + 7.);
        float line = pow(1. - abs(a - b), 9.);
        float edge = min(q.y, 1. - q.y), foam = smoothstep(.17, .02, edge - .09 * vn(p * 2.5));
        foam = max(foam, steep * smoothstep(.36, .72, vn(vec2(q.x * 3. - t * 9., q.y * 16.)) * .7 + b * .3));
        float fres = pow(1. - abs(dot(normalize(n + vec3(a - .5, 0., b - .5) * .5), normalize(v))), 3.);
        vec3 c = mix(shallow, deep, smoothstep(.05, .5, edge)); c = mix(c, mix(skyC, lowC, a), clamp(fres * 1.4 + .1, 0., .8));
        c += line * mix(vec3(.5, .9, .95), vec3(1.), steep) * .55 + vec3(2.2) * step(.83, vn(p * 4.)) * line * (1. - night * .6);
        c = mix(c, vec3(.95, .98, 1.) * (1. - night * .4), foam);
        float al = clamp(.34 + fres * .4 + line * .3 + foam * .65 + steep * .2, 0., .95) * smoothstep(0., .5, q.x) * smoothstep(0., .5, len - q.x);
        gl_FragColor = vec4(c, al);
      }`,
  });
  const o = new THREE.Mesh(g, m); o.userData.fx = true; o.renderOrder = 2; return o;
}

// ---- 玉。氷・水・湯気・雲・雪の 5 つの姿を 1 つの材質で混ぜる ----
const BALL = { uW: { value: new THREE.Vector4(1, 0, 0, 0) }, uSnow: { value: 0 }, env: { value: null }, vel: { value: new THREE.Vector3() }, squish: { value: 0 } };
const ballMat = new THREE.ShaderMaterial({
  uniforms: { ...BALL, t: U.t, night: U.night, skyC: U.mid, lowC: U.low },
  vertexShader: `varying vec3 n, v, o; uniform float t, uSnow, squish; uniform vec4 uW; uniform vec3 vel; ${NOISE}
    void main(){
      o = position; vec3 d = normalize(position);
      float ice = uW.x, water = uW.y, steam = uW.z, cloud = uW.w;
      vec3 f = normalize(floor(d * 2.4) + .5);
      float r = 1. + ice * (dot(f, d) - .93) * .7 + water * .035 * sin(d.x * 7. + t * 9.) * sin(d.y * 6. - t * 7.) + squish * water * .12 * sin(d.y * 4.)
        + steam * (.1 + .22 * vn(d.xy * 3. + t * 1.7) + .14 * vn(d.yz * 5. - t * 2.3) - .14)
        + cloud * (.06 + .34 * pow(vn(d.xz * 3.4 + d.y * 2.), 2.)) + uSnow * (.02 + .2 * pow(vn(d.xz * 5. + d.y * 4.), 2.));
      vec3 p = d * r * length(position);
      vec4 w = modelMatrix * vec4(p, 1.);
      float sp = min(length(vel), 9.); if (sp > .5) { vec3 dir = normalize(vel); float k = max(0., -dot(normalize(w.xyz - modelMatrix[3].xyz), dir)); w.xyz -= dir * k * k * sp * .02 * (water + steam); }
      n = normalize(mat3(modelMatrix) * d); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `varying vec3 n, v, o; uniform float t, uSnow, night; uniform vec4 uW; uniform samplerCube env; uniform vec3 skyC, lowC; ${NOISE}
    vec3 around(vec3 d){ return min(textureCube(env, d).rgb, vec3(4.)); }
    void main(){
      vec3 V = normalize(v), N = normalize(n), d = normalize(o);
      vec3 sunD = normalize(vec3(-.5, .75, .42));
      vec3 c = vec3(0.); float al = 1.;
      float fr = .03 + .97 * pow(1. - max(dot(N, V), 0.), 4.);
      vec3 refl = around(reflect(-V, N));
      if (uW.x > .01) {
        vec3 fn = normalize(mix(N, normalize(cross(dFdx(v), dFdy(v))), .85)); if (dot(fn, V) < 0.) fn = -fn;
        vec2 k = cell(d.xy * 3. + d.z * 1.7);
        vec3 ice = around(refract(-V, fn, .76)) * vec3(.62, .88, 1.) + vec3(.06, .2, .32) + around(reflect(-V, fn)) * (.18 + fr);
        ice += vec3(.8, .9, 1.) * smoothstep(.09, .0, k.x) * .55 + vec3(3.) * pow(max(dot(reflect(-V, fn), sunD), 0.), 24.);
        ice = mix(ice, vec3(.9, .96, 1.), smoothstep(.5, .85, fbm(d.xz * 4. + d.y * 3.)) * .5);
        c += ice * uW.x;
      }
      if (uW.y > .01) {
        vec3 wn = normalize(N + .09 * vec3(sin(d.y * 9. + t * 6.), sin(d.z * 8. - t * 5.), sin(d.x * 10. + t * 7.)));
        float fw = .02 + .98 * pow(1. - max(dot(wn, V), 0.), 4.);
        vec3 bend = -V + 2. * dot(V, wn) * wn * .62;
        vec3 through = vec3(around(normalize(bend + wn * .03)).r, around(normalize(bend)).g, around(normalize(bend - wn * .03)).b);
        vec3 water = through * vec3(.8, .97, 1.05) * 1.15 + vec3(.01, .09, .14);
        water = mix(water, around(reflect(-V, wn)) * 1.2 + vec3(.1, .2, .3), fw);
        water += vec3(5.) * pow(max(dot(reflect(-V, wn), sunD), 0.), 160.) + vec3(.7, 1.3, 1.5) * pow(max(dot(wn, normalize(-sunD * vec3(1., .2, 1.) + V * .4)), 0.), 7.) * .55;
        water += vec3(.3, .75, 1.) * smoothstep(.55, .98, 1. - dot(wn, V)) * .5;
        c += water * uW.y;
      }
      if (uW.z > .01) { float a = vn(d.xy * 4. + t * 2.) * .6 + vn(d.yz * 8. - t * 3.) * .4; c += (mix(vec3(1., .82, .78), vec3(1.25), a) + lowC * .2 + refl * .2) * uW.z; al -= uW.z * (.62 - .45 * a - .3 * max(dot(N, V), 0.) + .25 * fr); }
      if (uW.w > .01) { float a = fbm(d.xy * 5. + t * .4); c += (mix(vec3(.24, .3, .72), vec3(1.15, 1.16, 1.25), clamp(dot(N, sunD) * .7 + .45 + (a - .5) * .8, 0., 1.)) + vec3(.4, .5, 1.) * fr * .8) * uW.w; }
      if (uSnow > .01) { float g = h21(floor(d.xy * 14.) + floor(d.z * 14.)); vec3 s = mix(vec3(.16, .34, .78), vec3(1.05, 1.1, 1.2), clamp(dot(N, sunD) * .8 + .3, 0., 1.)) + vec3(.9, .8, 1.) * fr * .7 + vec3(5.) * step(.9, g) * pow(max(sin(t * 5. + g * 90.), 0.), 6.);
        vec3 r = normalize(cross(vec3(0., 1., 0.), V)); vec2 q = vec2(dot(d, r), dot(d, cross(V, r))); float rho = length(q), a = atan(q.y, q.x) + t * .6, side = abs(sin(a * 3.)) * rho;
        float arm = (1. - smoothstep(.05, .1, side)) * step(rho, .85) + (1. - smoothstep(.04, .09, abs(rho - .48 - side * .5))) * step(side, .22);
        s = mix(s, vec3(1.7, 1.9, 2.2), clamp(arm, 0., 1.) * step(0., dot(d, V))); c += s * uSnow; }
      gl_FragColor = vec4(c, clamp(al, .2, 1.));
    }`,
  transparent: true,
});

// 六角の雪の結晶。腕ごとに小枝がある
function flake(r = 1, thick = 0.035) {
  const parts = [];
  for (let k = 0; k < 6; k++) {
    const a = k * TAU / 6, arm = new THREE.BoxGeometry(r, thick, r * 0.085).translate(r / 2, 0, 0).rotateY(a); parts.push(arm);
    for (const [at, len] of [[0.45, 0.3], [0.72, 0.2]]) for (const s of [-1, 1]) parts.push(new THREE.BoxGeometry(r * len, thick * 0.9, r * 0.06).translate(r * len / 2, 0, 0).rotateY(s * 1.05).translate(r * at, 0, 0).rotateY(a));
  }
  parts.push(new THREE.CylinderGeometry(r * 0.17, r * 0.17, thick * 1.4, 6));
  return mergeGeometries(parts);
}
const glow = (col, k = 1) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(col), emissiveIntensity: k });
const many = (g, m, list, set, cast = true) => {
  const im = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D();
  list.forEach((q, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); set(o, q, i, im); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = im.receiveShadow = cast; return im;
};
const soft = (col, size, op, add) => new THREE.PointsMaterial({ map: canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#fff8'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, s, s); }), color: col, size, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
function points(n, mat) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  // 点は userData.fx を付けない(game.js の AO が隠したまま戻さなくなる)
  const o = new THREE.Points(g, mat); o.frustumCulled = false; o.renderOrder = 4; return o;
}
const move = (o, f) => { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, ...f(i)); a.needsUpdate = true; };

let seen = -1, snap = 0;

// 玉を見失わないための光の輪と尾。色は姿ごと
function marks(kit, add) {
  const ringTex = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0.3, '#fff0'); q.addColorStop(0.46, '#ffff'); q.addColorStop(0.62, '#fff4'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, transparent: true, opacity: 0.75, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(1.45); halo.renderOrder = 6; halo.userData.fx = true; add(halo);
  // 結末は、雪の降る山頂に大きな日暈がかかって輪が閉じる
  const haloTex = canvasTex(512, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); [[0, '#fff8d860'], [0.3, '#ffd06018'], [0.74, '#ffc04008'], [0.82, '#ff8a30dd'], [0.86, '#ffe070ff'], [0.9, '#fff6d0cc'], [0.99, '#ffd06000']].forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const sunM = new THREE.SpriteMaterial({ map: haloTex, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), sunHalo = new THREE.Sprite(sunM);
  sunHalo.position.set(2.5, 19, 2.5); sunHalo.userData.fx = true; sunHalo.renderOrder = 5; add(sunHalo);
  kit.anim.push((t, w) => { const on = w.checkIndex >= 6 && w.ball.y < 22; sunM.opacity += ((on ? 0.85 : 0) - sunM.opacity) * 0.06; sunHalo.visible = sunM.opacity > 0.02; sunHalo.scale.setScalar(11 + sunM.opacity * 3); });
  const tailM = soft('#bfe8ff', 0.5, 0.55, true), tail = add(points(28, tailM)), past = [];
  const tones = ['#8fd0ff', '#5fdcff', '#ffe2b0', '#c8c0ff', '#a8e0ff'].map((c) => new THREE.Color(c));
  kit.anim.push((t, w) => {
    const b = w.ball, c = tones[phase(w)], last = past[0];
    if (!last || Math.hypot(b.x - last[0], b.y - last[1], b.z - last[2]) > 0.16) { if (last && Math.hypot(b.x - last[0], b.z - last[2]) > 3) past.length = 0; past.unshift([b.x, b.y, b.z]); if (past.length > 28) past.pop(); }
    else past.pop();
    halo.position.set(b.x, b.y, b.z); halo.material.color.copy(c);
    // 雪や氷の白い床では光が埋もれるので、濃い青の縁にする
    const pale = [0, 3, 4].includes(phase(w)) && b.y > 14;
    halo.material.blending = pale ? THREE.NormalBlending : THREE.AdditiveBlending; if (pale) halo.material.color.set('#2456b8'); tailM.color.copy(c);
    move(tail, (i) => past[i] || [b.x, -99, b.z]);
  });
}

// ---- 組み立て ----
function build(kit) {
  const { base, anim, lv, r, world } = kit, add = (m) => (base.add(m), m), seeds = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
  marks(kit, add);
  // 床や水や道と重ならない場所か
  const taken = [...lv.cells.values()].map((c) => [c.x + 0.5, c.z + 0.5, c.h[0]]).concat(lv.sheets.flatMap((s) => s.pts.filter((_, i) => i % 3 === 0).map((p) => [p[0], p[2], p[1]])), world.waters.flatMap((q) => Array.from({ length: Math.ceil(q.w * q.d / 2) }, () => [q.x + r() * q.w, q.z + r() * q.d, q.y])));
  const clear = (x, z, d) => !taken.some((c) => Math.abs(c[0] - x) < d && Math.abs(c[1] - z) < d);
  const scatter = (n, x0, x1, z0, z1, d) => { const out = []; for (let k = 0; k < n * 20 && out.length < n; k++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (clear(x, z, d)) out.push([x, z, r(), r()]); } return out; };

  // 遠くの大地。森と田と川
  const land = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), local(phys({ color: '#ffffff', roughness: 0.95 }), 'land', `
    float a = fbm(p * .11), b = fbm(p * .37 + 4.); vec2 c = cell(p * .28 + b * .7);
    vec3 col = mix(vec3(.02, .09, .045), vec3(.11, .2, .035), smoothstep(.35, .65, a));
    col = mix(col, mix(vec3(.12, .24, .05), vec3(.36, .26, .08), c.y) * (.6 + .4 * smoothstep(.02, .1, c.x)), smoothstep(.56, .62, b));
    float river = abs(p.y - 36. - 14. * sin(p.x * .07) - 7. * fbm(p * .09));
    col = mix(col, vec3(.03, .17, .3), smoothstep(3.2, 2.2, river)); col *= .75 + .5 * vn(p * 2.2);
    diffuseColor.rgb = col * uTint;
    totalEmissiveRadiance += vec3(2.2, 1.15, .35) * uNight * step(.955, h21(floor(p * 2.4))) * smoothstep(.45, .7, fbm(p * .16 + 20.)) * step(length(fract(p * 2.4) - .5), .22);
    totalEmissiveRadiance += vec3(.35, .55, 1.) * uNight * smoothstep(3.2, 2.2, river) * pow(max(0., sin(p.x * 3. + vn(p) * 6. + uT)), 12.) * .6;`));
  land.position.set(16, GROUND, 22); land.receiveShadow = true; add(land);
  // 木立
  const tree = mergeGeometries([0, 1, 2].map((i) => new THREE.ConeGeometry(0.62 - i * 0.14, 0.95, 7).translate(0, 0.65 + i * 0.45, 0)));
  const trees = [...scatter(165, -14, 46, -14, 24, 1.6), ...scatter(90, 40, 58, 14, 34, 1.6), ...scatter(30, -18, -3, 6, 18, 1.6)];
  add(many(tree, local(phys({ color: '#ffffff', roughness: 0.85 }), 'tree', `diffuseColor.rgb *= mix(vec3(.55, .7, 1.), vec3(1.), smoothstep(0., 1.5, vP.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.75, .82, 1.), smoothstep(.0, 1., fbm(p * .5) * 2. - 1.) * step(p.x + p.y, 14.));`), trees, (o, [x, z, a, b], i, im) => {
    o.position.set(x, GROUND, z); o.scale.setScalar(0.7 + a * 1.1); o.rotation.y = b * 6; im.setColorAt(i, lin(['#1c5a34', '#2e7a30', '#14483c', '#4a8a28'][i % 4]));
  }, false));
  const near = [...scatter(34, -14, -2, 6, 24, 2), ...scatter(16, -2, 9, 12, 22, 2)];
  add(many(tree, phys({ color: '#ffffff', roughness: 0.9, flatShading: true }), near, (o, [x, z, a, b], i, im) => { o.position.set(x, GROUND, z); o.scale.set(1.5 + a, 2 + a * 2.2, 1.5 + a); o.rotation.y = b * 6; im.setColorAt(i, lin(['#072c20', '#0c3a22', '#0a2a2c'][i % 3])); }));
  // 山頂の左右の手前に、松を載せた濃い岩峰
  const crags = [[-5.5, 14.5, 7, 2.2], [-3.5, 12.5, 11.5, 2], [9, 14, -3.8, 1.9], [12.5, 11.5, -4.6, 2.3]];
  const stack = crags.flatMap(([x, h, z, k]) => Array.from({ length: 11 }, (_, i) => [x + (r() - 0.5) * 0.9, GROUND + (h - 2.4 - GROUND) * i / 10, z + (r() - 0.5) * 0.9, k * (1.5 - i * 0.07)]));
  add(many(new THREE.IcosahedronGeometry(1, 0), phys({ color: '#2c3440', roughness: 0.8, flatShading: true }), stack, (o, [x, y, z, k]) => { o.position.set(x, y, z); o.scale.set(k * (0.8 + r() * 0.4), k * 1.2, k * (0.8 + r() * 0.4)); o.rotation.set(r() * 0.6, r() * 6, r() * 0.6); }));
  add(many(tree, phys({ color: '#06241c', roughness: 0.9, flatShading: true }), crags.flatMap(([x, h, z]) => Array.from({ length: 9 }, (_, i) => [x + (r() - 0.5) * 3, h - 2.8 + i * 0.16 + r() * 0.5, z + (r() - 0.5) * 3])), (o, [x, y, z]) => { const k = 0.7 + r() * 0.5; o.position.set(x, y, z); o.scale.set(k, k * 1.4, k); o.rotation.y = x * 3; }));
  // 道の下の岩
  const boulder = new THREE.IcosahedronGeometry(1, 1), bp = boulder.attributes.position, jit = {};
  for (let i = 0; i < bp.count; i++) { const k = [bp.getX(i), bp.getY(i), bp.getZ(i)].map((v) => v.toFixed(2)).join(), q = jit[k] || (jit[k] = 0.75 + r() * 0.5); bp.setXYZ(i, bp.getX(i) * q, bp.getY(i) * q, bp.getZ(i) * q); }
  boulder.computeVertexNormals();
  const feet = [...lv.cells.values()].filter((c) => c.h[0] > 5 && (c.x + c.z * 3) % 5 === 0);
  add(many(boulder, rock(), feet.flatMap((c) => [0, 1].map((i) => [c, i])), (o, [c, i]) => { o.position.set(c.x + r(), i ? GROUND + r() * c.h[0] * 0.5 : GROUND, c.z + r()); o.scale.set(0.7 + r() * 0.8, 0.8 + r() * (i ? 1.2 : 2.2), 0.7 + r() * 0.8); o.rotation.set(r(), r() * 6, r()); }));

  // 崖の角。四角い稜線は、場所の素材の岩と雪の塊で崩す
  const ends = new Map();
  for (const w of lv.walls) {
    if (!w.open || w.cell.mat === 'cloud' || (w.cell.z >= 34 && w.cell.x < 17)) continue;
    const axis = w.a[0] === w.b[0] ? 2 : 1;
    for (const q of [w.a, w.b]) { const key = q[0].toFixed(1) + ',' + q[2].toFixed(1), e = ends.get(key) || { x: q[0], y: q[1], z: q[2], axis: 0 }; e.axis |= axis; e.y = Math.max(e.y, q[1]); ends.set(key, e); }
  }
  const round = [], chunk = [], caps = [];
  for (const e of ends.values()) {
    if (e.axis !== 3 || e.y < 1.5) continue;
    const moss = e.x > 12.4 && e.z < 20 && e.y > 6, list = moss ? round : chunk;
    for (let y = e.y - 0.3; y > GROUND; y -= 1.1 + r() * 1.1) { const k = 0.26 + r() * r() * 0.42; list.push([e.x + (r() - 0.5) * 0.3, y - k * 0.8, e.z + (r() - 0.5) * 0.3, k]); }
    if (e.y > 12 && (moss || (e.x < 13.4 && e.z < 6.6))) caps.push([e.x, e.y - 0.1, e.z, 0.17 + r() * 0.14, moss]);
  }
  const clump = (geo, list, sy) => { const im = many(geo, rock(), list, (o, [x, y, z, k]) => { o.position.set(x, y, z); o.scale.set(k, k * (sy + r() * 0.5), k); o.rotation.set(r() * 0.6, r() * 6, r() * 0.6); }, false); add(im); };
  clump(boulder, round, 0.7); clump(new THREE.IcosahedronGeometry(1, 0), chunk, 0.9);
  add(many(new THREE.SphereGeometry(1, 10, 6), phys({ color: '#ffffff', roughness: 0.85 }), caps, (o, [x, y, z, k, moss], i, im) => { o.position.set(x, y, z); o.scale.set(k, k * 0.6, k); im.setColorAt(i, lin(moss ? '#4a8a1c' : '#dce8ff')); }, false));
  // 沢の崖に垂れる木の根
  const rootM = phys({ color: '#4a2c14', roughness: 0.9 }), roots = [];
  lv.walls.filter((w) => w.open && w.cell.x > 12 && w.cell.z < 20 && w.a[1] > 9 && w.cell.mat !== 'cloud').forEach((w, i) => {
    if (i % 3) return;
    const mx = (w.a[0] + w.b[0]) / 2, mz = (w.a[2] + w.b[2]) / 2, ox = mx - w.cell.x - 0.5, oz = mz - w.cell.z - 0.5, y = (w.a[1] + w.b[1]) / 2, len = 2 + r() * 4;
    const pts = [0, 1, 2, 3, 4].map((k) => { const u = k / 4, side = (r() - 0.5) * 0.9 * (k > 0), out = k ? 0.14 + r() * 0.14 : -0.1; return new THREE.Vector3(mx + ox * 2 * out + oz * 2 * side, y - 0.1 - u * len, mz + oz * 2 * out + ox * 2 * side); });
    roots.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.05 + r() * 0.06, 4));
  });
  if (roots.length) add(new THREE.Mesh(mergeGeometries(roots), rootM));

  // --- 山頂: 雪の結晶、雪の吹き溜まり ---
  const ice = phys({ color: '#e8f6ff', roughness: 0.08, metalness: 0.2, clearcoat: 1, emissive: lin('#5ab4ff'), emissiveIntensity: 0.55 });
  const fk = [[0.8, 0.8, 0.55], [4.2, 0.7, 0.35], [0.7, 4.3, 0.4], [3.9, 4.2, 0.7], [1.9, 1.2, 0.18], [3.2, 3.6, 0.22], [4.4, 2.0, 0.14], [1.0, 3.3, 0.16], [2.6, 0.6, 0.2]];
  add(many(flake(1), ice, fk, (o, [x, z, s], i) => { o.position.set(x, 18.02 + (i % 3) * 0.004, z); o.scale.set(s, 1, s); o.rotation.y = i * 0.7; }, false));
  const air = seeds(14), flakes = add(many(flake(0.2, 0.012), glow('#dff0ff', 1.3), air, () => {}, false)); flakes.userData.fx = true;
  const snowSoft = local(phys({ color: '#ffffff', roughness: 0.8 }), 'drift', `diffuseColor.rgb *= mix(vec3(.6, .72, 1.), vec3(1.), smoothstep(.3, .7, fbm(p * 2.)));`);
  const drifts = [[0, 0, 1], [2.4, -0.2, 0.6], [-0.1, 2.6, 0.7], [-0.1, 5, 0.9], [5, -0.1, 0.8], [13.4, 0.1, 0.45], [17.6, 0.2, 0.3]];
  add(many(new THREE.SphereGeometry(1, 20, 12), snowSoft, drifts, (o, [x, z, s]) => { o.position.set(x, (x > 12 ? 15 : 18) - s * 0.15, z); o.scale.set(s, s * 0.5, s); }));
  // 氷の谷の つらら
  const spikes = []; for (let x = 5.2; x < 13; x += 0.28) for (const z of [0.98, 4.02]) spikes.push([x, z, r()]);
  add(many(new THREE.ConeGeometry(0.075, 1, 6).rotateX(Math.PI).translate(0, -0.5, 0), ice, spikes, (o, [x, z, a]) => { o.position.set(x, 18 - (x - 5) * 0.375 - 0.04, z); o.scale.set(1, 0.3 + a * a * 1.5, 1); }, false));
  const crystal = new THREE.OctahedronGeometry(0.3).scale(0.6, 1.7, 0.6);
  add(many(crystal, ice, [[5.4, 0.6], [7, 4.5], [9.4, 0.5], [11, 4.4], [13.3, 4.7], [17.5, 0.6], [17.6, 4.5], [0.5, 5.3], [5.4, 4.8]], (o, [x, z], i) => { o.position.set(x, (x < 13 ? 18 - cl(x - 5, 0, 8) * 0.375 : 15) + 0.25, z); o.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6); o.scale.setScalar(0.6 + r() * 0.8); }));

  // 山頂の葉と一滴。旅の始まりと終わりの目印
  const blade = new THREE.SphereGeometry(1, 20, 10).scale(0.95, 0.05, 0.42), bl = blade.attributes.position;
  for (let i = 0; i < bl.count; i++) { const x = bl.getX(i); bl.setY(i, bl.getY(i) + x * x * 0.22); bl.setZ(i, bl.getZ(i) * (1 - Math.max(0, x) * 0.6)); }
  blade.computeVertexNormals();
  const leafTop = new THREE.Group(); leafTop.position.set(1.0, 18.1, 3.9); leafTop.rotation.y = 0.7; leafTop.scale.setScalar(1.4);
  leafTop.add(new THREE.Mesh(blade, phys({ color: '#2c8a24', roughness: 0.35, clearcoat: 1 })), new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 0.03), phys({ color: '#b8dc60', roughness: 0.5 })), new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), phys({ color: '#d8f4ff', roughness: 0.03, metalness: 0.4, clearcoat: 1, emissive: lin('#3a90c0'), emissiveIntensity: 0.5 })));
  leafTop.children[1].position.y = 0.07; leafTop.children[2].position.set(0.4, 0.28, 0); add(leafTop);
  const mistM = soft('#aac4ff', 8, 0.11), mist = [];
  for (let k = 0; k < 2000 && mist.length < 520; k++) { const x = -34 + r() * 66, z = -34 + r() * 62; if (x + z < 30) mist.push([x, 6 + Math.sin(x * 0.3) * Math.cos(z * 0.23) * 1.6 + r() * 1.6, z]); }
  const sea = add(points(mist.length, mistM)); sea.renderOrder = 1; move(sea, (i) => mist[i]);
  anim.push((t, w) => { mistM.opacity += ((w.checkIndex < 0 || w.checkIndex >= 6 ? 0.11 : 0) - mistM.opacity) * 0.05; mistM.color.set(w.checkIndex >= 6 ? '#ffe4a8' : '#aac4ff'); sea.visible = mistM.opacity > 0.02; sea.position.x = Math.sin(t * 0.1) * 0.8; });
  const peaks = [[-20, -6, 22, 8], [-9, -19, 19, 7], [-27, 9, 17, 7.5], [4, -26, 16, 8], [-30, -22, 27, 11], [-15, 21, 13, 6], [17, -20, 12, 6]];
  // 峰は尾根と沢を刻んで、なめらかに陰る山にする
  const peakG = new THREE.ConeGeometry(1, 1, 36, 26, true).translate(0, 0.5, 0), kp = peakG.attributes.position;
  for (let i = 0; i < kp.count; i++) { const x = kp.getX(i), y = kp.getY(i), z = kp.getZ(i), a = Math.atan2(x, z), q = 1 + (0.2 * Math.abs(Math.sin(a * 3 + y * 2.5)) - 0.1 + 0.09 * Math.sin(a * 7 - y * 9) + 0.05 * Math.sin(a * 13 + y * 21)) * Math.min(1, (1 - y) * 4) + 0.16 * (1 - y) ** 3; kp.setXYZ(i, x * q, y + 0.025 * Math.sin(a * 5 + y * 14) * (1 - y), z * q); }
  peakG.computeVertexNormals();
  add(many(peakG, local(phys({ color: '#ffffff', roughness: 0.85 }), 'peak', `vec2 pq = vec2(vP.x + vP.z * 1.3, vP.y * 1.4); vec2 cc = cell(pq * .42 + fbm(pq * .5) * 1.3);
    float strata = fbm(vec2(pq.x * .25, vP.y * 1.1 + fbm(pq * .3) * 2.));
    vec3 stone = mix(vec3(.09, .12, .24), vec3(.3, .3, .44), strata) * (.6 + .4 * smoothstep(.0, .22, cc.x)) * (.8 + .35 * cc.y);
    float h = vP.y + (fbm(pq * .38 + 3.) - .5) * 11. + (vn(pq * 1.6) - .5) * 1.6;
    float warm = clamp((uTint.r - uTint.b) * 3., 0., 1.);
    float lit = smoothstep(-.1, .45, dot(normalize(cross(dFdx(vP), dFdy(vP))), normalize(vec3(-.9, .3, .3))));
    float snow = max(smoothstep(12.4 - warm * 4., 12.9 - warm * 4., h), step(.62, fbm(pq * .7 + 11.)) * smoothstep(6., 9., vP.y));
    diffuseColor.rgb = mix(stone, mix(vec3(.6, .68, .95), vec3(.9, .9, 1.), cc.y) * (.85 + .15 * smoothstep(.0, .15, cc.x)), snow) * uTint;
    vec3 dawn = mix(mix(vec3(.025, .05, .13), vec3(.2, .28, .52), snow), mix(vec3(.42, .25, .12) * (.5 + strata), vec3(1., .86, .56), snow), lit);
    diffuseColor.rgb = mix(diffuseColor.rgb, dawn * (.65 + .35 * smoothstep(.0, .2, cc.x)), warm);
    float valley = smoothstep(9., .5, vP.y + (fbm(pq * .3) - .5) * 5.) * warm;
    diffuseColor.rgb *= 1. - valley * .8;
    totalEmissiveRadiance += vec3(.72, .6, .36) * valley;
    // 朝日が低いときは、高い雪だけが色づく
    totalEmissiveRadiance += vec3(.8, .55, .18) * snow * lit * warm * smoothstep(5., 15., vP.y) * .35;`), peaks, (o, [x, z, h, rad]) => { o.position.set(x, GROUND, z); o.scale.set(rad, h - GROUND, rad); o.rotation.y = x; }, false));

  // --- 苔の沢: 間近で見る大きな苔、しだ、露、蛙 ---
  const mossM = SURFACE.lawn(); mossM.vertexColors = false; mossM.color.set('#ffffff');
  const tufts = [[13.2, 13.3, 0.55], [13.3, 17.7, 0.7], [14.6, 17.9, 0.35], [18.7, 17.8, 0.4], [24.3, 13.2, 0.45], [27.6, 17.8, 0.5], [13.2, 5.2, 0.6], [17.8, 4.8, 0.45], [12.8, 0.2, 0.3], [13.8, 9, 0.5], [18.4, 8.6, 0.6], [14.2, 11.4, 0.4], [18.6, 11.6, 0.5]];
  add(many(new THREE.SphereGeometry(1, 24, 14), mossM, tufts, (o, [x, z, s]) => { o.position.set(x, (z < 6 ? 15 : z < 12 ? 13.6 : 13) + s * 0.1, z); o.scale.set(s, s * 0.7, s); }));
  const hairs = []; for (const [x, z, s] of tufts) for (let i = 0; i < 26; i++) { const a = r() * 6.3, u = Math.sqrt(r()) * 0.95; hairs.push([x + Math.cos(a) * u * s, (z < 6 ? 15 : z < 12 ? 13.6 : 13) + s * 0.1 + Math.sqrt(1 - u * u) * s * 0.7, z + Math.sin(a) * u * s, a, u]); }
  add(many(new THREE.CylinderGeometry(0.012, 0.018, 0.32, 4).translate(0, 0.16, 0), phys({ color: '#8fbf2a', roughness: 0.6 }), hairs, (o, [x, y, z, a, u]) => { o.position.set(x, y - 0.03, z); o.rotation.set(Math.sin(a) * u * 0.6, 0, -Math.cos(a) * u * 0.6); }, false));
  add(many(new THREE.SphereGeometry(0.035, 8, 6), glow('#c8ff6a', 0.55), hairs.filter((_, i) => i % 2 === 0), (o, [x, y, z]) => o.position.set(x, y + 0.29, z), false));
  // しだの葉
  const frond = (() => {
    const parts = [];
    for (let i = 0; i < 13; i++) { const u = i / 13, y = Math.sin(u * 2.3) * 1.5, x = u * 2.6, w = 0.55 * (1 - u * 0.8); parts.push(new THREE.BoxGeometry(0.22, 0.04, 0.05).translate(x, y, 0)); for (const s of [-1, 1]) parts.push(new THREE.SphereGeometry(1, 8, 4).scale(0.09, 0.02, w / 2).rotateY(-s * 0.45).translate(x + 0.05, y, s * w / 2)); }
    return mergeGeometries(parts);
  })();
  const ferns = [[12.9, 9.2, 2.6], [12.9, 9.2, 3.5], [19.3, 9.5, 5.6], [19.3, 9.5, 0.3], [12.7, 16.8, 3.3], [23.6, 12.3, 4.8], [31.5, 11.6, 4.2], [32.6, 18.6, 1.9]];
  add(many(frond, phys({ color: '#3f9a2c', roughness: 0.55, side: THREE.DoubleSide, emissive: lin('#1c5008'), emissiveIntensity: 0.35 }), ferns, (o, [x, z, a], i) => { o.position.set(x, 11.6, z); o.rotation.y = a; o.scale.setScalar(1 + (i % 3) * 0.25); }));
  add(many(new THREE.CylinderGeometry(0.06, 0.14, 1, 6).translate(0, 0.5, 0), phys({ color: '#2c5a18', roughness: 0.8 }), ferns, (o, [x, z]) => { o.position.set(x, GROUND, z); o.scale.set(1.6, 11.6 - GROUND, 1.6); }, false));
  // 露の玉。触れると玉に吸われる
  const dewM = new THREE.MeshPhysicalMaterial({ color: '#dff8ff', roughness: 0.02, metalness: 0.55, clearcoat: 1, emissive: lin('#2a8ab8'), emissiveIntensity: 0.35, envMapIntensity: 1.8 });
  const dews = [[14.6, 15.25, 3.6], [15.45, 15.0, 8.4], [16.5, 13.75, 10.3], [17.4, 13.25, 15.4], [22.5, 13.2, 15.6], [29.4, 13.2, 15.4]];
  const dewIm = add(many(new THREE.SphereGeometry(0.17, 24, 16), dewM, dews, (o, [x, y, z]) => o.position.set(x, y + 0.16, z)));
  const rings = add(many(new THREE.RingGeometry(0.34, 0.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#bff0ff', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), dews, (o) => o.scale.setScalar(0), false)); rings.userData.fx = true;
  const drunk = dews.map(() => -1), o3 = new THREE.Object3D();
  anim.push((t, w) => {
    const b = w.ball;
    dews.forEach(([x, y, z], i) => {
      if (drunk[i] >= 0 && w.t < drunk[i]) drunk[i] = -1;
      if (drunk[i] < 0 && Math.hypot(b.x - x, b.z - z) < 0.55 && Math.abs(b.y - y - 0.3) < 0.6) { drunk[i] = w.t; BALL.squish.value = 1; }
      const a = drunk[i] < 0 ? 0 : w.t - drunk[i], k = drunk[i] < 0 ? 1 : Math.max(0, 1 - a * 6);
      o3.position.set(mix(b.x, x, k), mix(b.y, y + 0.16 + Math.sin(t * 2 + i) * 0.02, k), mix(b.z, z, k)); o3.scale.setScalar(k); o3.updateMatrix(); dewIm.setMatrixAt(i, o3.matrix);
      o3.position.set(x, y + 0.04, z); o3.scale.setScalar(drunk[i] >= 0 && a < 1 ? 0.4 + a * 3 * (1 - a * 0.4) : 0); o3.updateMatrix(); rings.setMatrixAt(i, o3.matrix);
    });
    dewIm.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
  });
  // 蛙ときのこ
  const frog = new THREE.Group(), green = phys({ color: '#5fbf2a', roughness: 0.25, clearcoat: 1 }), white = phys({ color: '#fff', roughness: 0.2 }), dark = phys({ color: '#101a10', roughness: 0.1, clearcoat: 1 });
  const part = (g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = shade(new THREE.Mesh(g, m)); q.position.set(x, y, z); q.scale.set(sx, sy, sz); frog.add(q); return q; };
  const sph = new THREE.SphereGeometry(1, 24, 16);
  part(sph, green, 0, 0.3, 0, 0.42, 0.34, 0.45); part(sph, phys({ color: '#e8f6a0', roughness: 0.4 }), 0, 0.24, 0.16, 0.32, 0.25, 0.33);
  for (const s of [-1, 1]) { part(sph, green, s * 0.2, 0.62, 0.18, 0.15, 0.15, 0.15); part(sph, white, s * 0.22, 0.65, 0.27, 0.09, 0.09, 0.09); part(sph, dark, s * 0.23, 0.66, 0.35, 0.045, 0.06, 0.04); part(sph, green, s * 0.38, 0.12, 0.08, 0.18, 0.12, 0.34); }
  const throat = part(sph, phys({ color: '#f8ffc0', roughness: 0.3 }), 0, 0.28, 0.34, 0.14, 0.1, 0.12);
  const cap = (x, y, z, s, col) => { const q = shade(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), phys({ color: col, roughness: 0.3, clearcoat: 0.8 }))); q.scale.set(s, s * 0.7, s); q.position.set(x, y, z); add(q); const st = shade(new THREE.Mesh(new THREE.CylinderGeometry(s * 0.2, s * 0.32, s * 1.2, 12), white)); st.position.set(x, y - s * 0.55, z); add(st); };
  cap(21.6, 13.55, 11.8, 0.9, '#d8402c');
  frog.position.set(21.6, 14.1, 11.8); frog.rotation.y = 0.5; add(frog);
  cap(12.7, 13.4, 14.6, 0.5, '#e0a030'); cap(12.4, 13.0, 15.4, 0.35, '#e0a030');
  anim.push((t) => { throat.scale.setScalar(0.1 + Math.max(0, Math.sin(t * 2.4)) * 0.07); });

  // --- 滝: 虹と霧 ---
  const bow = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.6, 80, 6, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0.3 }, night: U.night, wet: U.wet },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 p; uniform float night, wet; void main(){ float s = (length(p) - 3.6) / 1.0; float h = (1. - s) * .82; vec3 c = clamp(abs(fract(h + vec3(0., 2./3., 1./3.)) * 6. - 3.) - 1., 0., 1.); float a = sin(s * 3.14159) * smoothstep(0., .9, p.y) * .34 * (1. - night) * (1. - wet * .8); gl_FragColor = vec4(c * a, 1.); }' }));
  bow.position.set(36.2, 5.2, 27.8); bow.rotation.y = Math.PI / 4; bow.userData.fx = true; add(bow);
  // 滝つぼから立つ霧。むらのある薄い煙を重ねる
  const smokeTex = canvasTex(256, (g, s) => { for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s * 0.32, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d * 0.7, rr = s * (0.05 + r() * 0.12), q = g.createRadialGradient(x, y, 0, x, y, rr); q.addColorStop(0, '#ffffff22'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } });
  const smoke = seeds(22).map((sd) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#dceeff', transparent: true, depthWrite: false })); q.userData.fx = true; q.renderOrder = 4; add(q); return [q, sd]; });
  anim.push((t) => { for (const [q, [a, b, c, d]] of smoke) { const k = (t * (0.05 + d * 0.06) + c) % 1; q.position.set(33.6 + a * 4 + (b - 0.5) * k * 3, P.pool.y + 0.3 + k * 3.6 * (0.4 + d), 27.8 + b * 2.4 + k * 1.2); q.scale.set(2 + k * 3.5, 1.3 + k * 2.2, 1); q.material.opacity = Math.sin(k * Math.PI) * 0.75; q.material.rotation = a * 6 + k * (d - 0.5); } });
  const splashes = add(points(90, soft('#ffffff', 0.22, 0.9, true))), ps = seeds(90);
  anim.push((t) => move(splashes, (i) => { const [a, b, c, d] = ps[i], k = (t * (0.9 + d * 0.8) + c) % 1; return [35.5 + (a - 0.5) * (2.2 + k * 4), P.pool.y + Math.sin(k * Math.PI) * (0.5 + d * 2.6), 28.3 + k * (0.6 + b * 2.4)]; }));
  const drops = add(many(new THREE.SphereGeometry(0.05, 8, 6), dewM, seeds(60), () => {}, false)), ds = seeds(60); drops.userData.fx = true;
  anim.push((t) => { ds.forEach(([a, b, c, d], i) => { const k = (t * (0.7 + d * 0.6) + c) % 1; o3.position.set(34 + a * 3 + (b - 0.5) * 3 * k, P.pool.y + Math.sin(k * Math.PI) * (1 + d * 2), 27.6 + k * (b * 3)); o3.scale.set(1, 1.6, 1); o3.updateMatrix(); drops.setMatrixAt(i, o3.matrix); }); drops.instanceMatrix.needsUpdate = true; });

  // --- 町のはずれは、地平線まで海 ---
  const oceanM = new THREE.ShaderMaterial({ uniforms: { t: U.t, night: U.night, sunC: { value: now.sun }, ball: { value: new THREE.Vector3() }, rip: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 w; uniform float t, night, rip; uniform vec3 sunC, ball; ${NOISE}
      void main(){ vec2 p = w.xz, s = vec2(p.x - p.y, p.x + p.y) * .707; // 画面の横と奥。波は横に寝る
        float a = vn(s * vec2(.35, 1.5) + vec2(t * .3, t * .5)), b = vn(s * vec2(.9, 3.6) - vec2(t * .5, -t * .8));
        vec3 c = mix(vec3(.0, .045, .08), vec3(.0, .2, .22), smoothstep(.2, .8, a * .65 + b * .35));
        c = mix(c, vec3(.03, .36, .38), smoothstep(.66, .9, b) * .6);
        float road = exp(-pow((s.x + 23. + (vn(s * vec2(.2, 2.) + t) - .5) * 4.) * .2, 2.));
        float glint = smoothstep(.6, .85, vn(s * vec2(1.3, 5.) + vec2(t * .9, t * 1.4))) * smoothstep(.45, .75, b);
        c += sunC * vec3(1.1, .9, .5) * glint * (.12 + road * 1.7) * (1. - night * .6);
        float d = length(p - ball.xz);
        c += vec3(.5, .95, .9) * rip * pow(max(0., sin(d * 8. - t * 7.)), 10.) * exp(-d * .9) * step(.3, d);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
  const seaPonds = base.children.filter((m) => m.material?.uniforms?.shallow && m.material.uniforms.rip && new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).z > 37);
  const seaY = seaPonds.length ? new THREE.Box3().setFromObject(seaPonds[0]).max.y : P.sea.y + 0.03;
  for (const [x0, x1, z0, z1] of [[-90, 16.6, 34.6, 110], [-90, -1.2, 20, 34.6], [16.6, 110, 35.9, 110]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), oceanM); q.position.set((x0 + x1) / 2, seaY, (z0 + z1) / 2); add(q); }
  anim.push((t, w) => { const b = w.ball, u = oceanM.uniforms; for (const m of seaPonds) m.visible = false; u.ball.value.set(b.x, b.y, b.z); u.rip.value = b.z > 34.8 && b.y < seaY + 1 ? 1 : 0; });

  // 泳げる範囲の目印は、波に洗われる岩をまばらに置くだけにする
  const wetRock = phys({ color: '#2c2a28', roughness: 0.3, clearcoat: 0.6, flatShading: true });
  // 海と陸の境は、うねる砂浜と白い波
  const sand = { p: [], i: [] }, surf = [];
  for (const [ax, az, bx, bz, nx, nz] of [[-34, 20, -1.4, 20, 0, 1], [-1.4, 20, -1.4, 34.6, -1, 0], [-1.4, 34.6, 9, 34.6, 0, 1], [16.6, 35.9, 62, 35.9, 0, 1]]) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.7), base0 = sand.p.length / 3;
    for (let k = 0; k <= n; k++) {
      const u = k / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, w = 0.8 + 0.6 * Math.sin((x + z) * 0.8) + 0.35 * Math.sin((x - z) * 2.1);
      sand.p.push(x - nx * 1.3, GROUND, z - nz * 1.3, x - nx * 0.8, P.sea.y + 0.4, z - nz * 0.8, x + nx * w, P.sea.y - 0.05, z + nz * w);
      for (let m = 0; m < 4; m++) surf.push([x + nx * (w - 0.15 - r() * r() * 0.7), z + nz * (w - 0.15 - r() * r() * 0.7), r() * 6.3, nx, nz]);
      if (k) for (let c = 0; c < 2; c++) { const a = base0 + (k - 1) * 3 + c; sand.i.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    }
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sand.p, 3)); sg.setIndex(sand.i); sg.computeVertexNormals();
  add(new THREE.Mesh(sg, local(phys({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }), 'sand', `diffuseColor.rgb = mix(vec3(.18, .12, .09), vec3(.66, .48, .28), smoothstep(2.02, 2.3, vP.y)) * (.75 + .5 * vn(p * 8.)) * (.85 + .3 * fbm(p * 1.3));`))).receiveShadow = true;
  const foamM = soft('#fff6ee', 0.42, 0.5), foam = add(points(surf.length, foamM));
  anim.push((t) => move(foam, (i) => { const [x, z, a, nx, nz] = surf[i], k = Math.sin(t * 1.1 + a * 0.3) * 0.18; return [x + nx * k + Math.sin(t * 0.9 + a) * 0.08, P.sea.y + 0.09, z + nz * k + Math.cos(t * 0.7 + a) * 0.08]; }));

  // 海では、波の向こうに夕焼けの水平線が開く
  const horizon = new THREE.Mesh(new THREE.PlaneGeometry(70, 20).translate(0, 10, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, k: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform float t, k; ${NOISE}
      void main(){ float h = q.y - 1.7; vec3 c;
        vec2 sq = vec2(q.x + 1.5, h - .55); float d = length(sq);
        if (h > 0.) {
          c = mix(vec3(1., .7, .22), vec3(.22, .55, .45), smoothstep(0., 1.3, h)); c = mix(c, vec3(.02, .2, .28), smoothstep(.9, 3., h)); c = mix(c, vec3(.01, .05, .14), smoothstep(2.6, 7., h));
          float cl = smoothstep(.5, .72, fbm(vec2(q.x * .22 + t * .03, h * 2.3))) * smoothstep(.15, .6, h);
          c = mix(c, mix(vec3(.01, .1, .16), vec3(1.2, .72, .24), exp(-d * .28)), cl * .8);
          c += vec3(1., .55, .15) * exp(-d * .8) * .7; c = mix(c, vec3(2.2, 1.5, .6), smoothstep(1.05, .98, d));
        } else {
          float w = vn(vec2(q.x * .8 + t * .3, h * 9. - t)), g = vn(vec2(q.x * 3. - t * .8, h * 16.));
          c = mix(vec3(.06, .32, .34), vec3(.0, .07, .12), smoothstep(0., 1.6, -h)) * (.8 + .45 * w);
          c += vec3(1.6, .8, .25) * exp(-pow((q.x + 1.5) / (.7 - h * .9), 2.)) * smoothstep(.35, .75, g) + vec3(1.2, .5, .18) * step(.82, g) * .35;
        }
        gl_FragColor = vec4(c, k * smoothstep(-1.7, -.5, h) * (1. - smoothstep(13., 18., h)) * (1. - smoothstep(26., 34., abs(q.x))));
        #include <colorspace_fragment>
      }` }));
  horizon.userData.fx = true; horizon.renderOrder = 3; add(horizon);
  const back = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  anim.push((t, w) => {
    const b = w.ball, on = b.z > 35.2 && b.x < 16.8 && b.y < 6.5 ? 1 : 0, k = horizon.material.uniforms.k;
    k.value += (on - k.value) * 0.07; seaK = k.value; horizon.visible = seaK > 0.01;
    back.set(-1, 0, -1).normalize().applyAxisAngle(UP, -w.yaw);
    horizon.position.set(b.x + back.x * 9, P.sea.y - 1.7, b.z + back.z * 9); horizon.rotation.y = Math.PI / 4 - w.yaw;
  });
  // 水路に映る町の灯
  const gl = []; for (let x = 16.4; x < 30; x += 0.75) for (let k = 0; k < 9; k++) gl.push([x + r() * 0.3, 31.15 + k * 0.2 + r() * 0.1, r() * 6.3]);
  const gleamM = soft('#ffb860', 0.3, 0.8, true), gleam = add(points(gl.length, gleamM));
  anim.push((t) => { gleamM.opacity = 0.06 + U.night.value * 0.75; move(gleam, (i) => { const [x, z, a] = gl[i]; return [x + Math.sin(t * 2.2 + a + z * 7) * 0.12, 3.08, z]; }); });

  // --- 川の岸: 水の四角いふちを、うねる石の岸と映る灯で隠す ---
  const bankM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, night: U.night },
    vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = position; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 w; uniform float t, night; ${NOISE}
      float box(vec2 p, vec4 r){ return min(min(p.x - r.x, r.z - p.x), min(p.y - r.y, r.w - p.y)); }
      void main(){ vec2 p = w.xz; float canal = step(p.x, 31.6);
        float d = max(box(p, vec4(17., 31., 33., 35.)), box(p, vec4(31., 26., 40., 35.)));
        if (d < 0.) discard;
        float wide = mix(.75 + 1.5 * fbm(p * .55), .55 + .8 * fbm(p * .9), canal);
        float e = d - wide + (vn(p * 3.) - .5) * .3;
        vec2 c = cell(p * 2.6);
        vec3 stone = mix(vec3(.09, .08, .08), vec3(.36, .29, .22), c.y) * (.4 + .6 * smoothstep(.0, .2, c.x));
        stone = mix(stone, vec3(.05, .17, .03) + vec3(.08, .1, 0.) * vn(p * 12.), smoothstep(.45, .6, fbm(p * 1.7 + 4.)));
        vec4 col = vec4(stone, smoothstep(.04, -.02, e));
        if (e > 0.) {
          col = vec4(.008, .02, .05, .75 * exp(-e * 2.2));
          col = mix(col, vec4(.8, .9, 1., .7), smoothstep(.1, .0, e) * (.5 + .5 * sin(e * 30. - t * 3. + vn(p * 4.) * 6.)));
          // 岸の家の窓が、流れに揺れて縦に伸びる
          float x = p.x + sin(p.y * 7. - t * 2.4) * .12 + sin(p.y * 17. + t * 3.) * .05;
          float win = smoothstep(.2, .04, abs(fract((x - 20.2) / 1.4) - .5) * 1.4) * step(20.2, p.x) * canal * smoothstep(34.6, 31.2, p.y);
          float low = smoothstep(.16, .0, abs(fract((x - 20.9) / 2.8) - .5) * 2.8) * canal * step(20.2, p.x) * smoothstep(32.4, 34.4, p.y);
          float l = (win + low) * smoothstep(.25, .6, vn(vec2(p.x * 2., p.y * 9. - t * 3.)));
          col = mix(col, vec4(1.6, .85, .3, 1.), clamp(l * (.35 + night * .8), 0., .95));
          col = mix(col, vec4(.55, .75, 1., .5), canal * step(.8, vn(vec2(p.x * 1.6 - t * 2.2, p.y * 8.))) * .5);
        }
        gl_FragColor = col;
        #include <colorspace_fragment>
      }` });
  for (const [x0, x1, z0, z1] of [[20, 31, 31, 35], [31, 40, 26, 35]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, P.canal.y + 0.035, (z0 + z1) / 2), bankM); q.userData.fx = true; q.renderOrder = 1; add(q); }
  const bankTop = P.canal.y + 0.5, riverHouses = Array.from({ length: 7 }, (_, i) => ({ x: 20.9 + i * 1.4, h: 0.6 + r() * 0.55, i }));
  add(many(new THREE.BoxGeometry(1.05, 1, 0.8).translate(0, 0.5, 0), phys({ color: '#ffffff', roughness: 0.7 }), riverHouses, (o, q, i, im) => { o.position.set(q.x, bankTop, 30.35); o.scale.y = q.h; im.setColorAt(i, lin(['#e8d8bc', '#d0a890', '#b8ccd0'][i % 3])); }));
  add(many(new THREE.CylinderGeometry(0.01, 0.82, 0.55, 4).rotateY(Math.PI / 4).translate(0, 0.275, 0), phys({ color: '#ffffff', roughness: 0.4, clearcoat: 0.6 }), riverHouses, (o, q, i, im) => { o.position.set(q.x, bankTop + q.h, 30.35); o.scale.z = 0.8; im.setColorAt(i, lin(['#a84434', '#34506c', '#8a3c50'][i % 3])); }));
  const winGlow = glow('#ffc060', 2.4);
  add(many(new THREE.PlaneGeometry(0.22, 0.3), winGlow, riverHouses.flatMap((q) => [-0.25, 0.25].map((dx) => [q.x + dx, bankTop + q.h * 0.5])), (o, [x, y]) => o.position.set(x, y, 30.76), false));
  const lampPosts = Array.from({ length: 4 }, (_, i) => 21.6 + i * 2.8);
  add(many(new THREE.CylinderGeometry(0.035, 0.05, 0.6, 5), phys({ color: '#241c18', roughness: 0.6 }), lampPosts, (o, x) => o.position.set(x, bankTop + 0.3, 35.4), false));
  add(many(new THREE.SphereGeometry(0.13, 8, 6), winGlow, lampPosts, (o, x) => o.position.set(x, bankTop + 0.68, 35.4), false));
  // 石垣の天端は、草むらと丸石でふちの直線を崩す
  const onWall = []; for (const [x0, x1, z0, z1] of [[30.2, 40.8, 25.5, 25.5], [30.3, 30.7, 25.5, 30.5], [40.6, 41, 25.5, 35.6], [31, 40.5, 35.6, 35.6], [20.5, 31, 35.7, 35.7]]) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.1); for (let k = 0; k <= n; k++) if (r() < 0.7) onWall.push([x0 + (x1 - x0) * k / n + r() * 0.4 - 0.2, z0 + (z1 - z0) * k / n + r() * 0.4 - 0.2, 0.14 + r() * r() * 0.34]); }
  add(many(new THREE.IcosahedronGeometry(1, 0), phys({ color: '#ffffff', roughness: 0.85, flatShading: true }), onWall, (o, [x, z, k], i, im) => { o.position.set(x, bankTop + k * 0.2, z); o.scale.set(k * 1.3, k * 0.75, k); o.rotation.set(r() * 0.4, r() * 6, r() * 0.4); im.setColorAt(i, lin(['#3c7a24', '#5a9a2c', '#8a8076', '#2c5c22'][i % 4])); }));
  // 水路の出口の水門。板は上げてあり、水は下を抜ける
  const gateWood = phys({ color: '#5a3418', roughness: 0.7 }), gateStone = phys({ color: '#8a8278', roughness: 0.8 });
  const gateBox = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; add(q); };
  for (const z of [30.55, 34.45]) { gateBox(0.6, 2.4, 0.6, gateStone, 20.2, 4.2, z); gateBox(0.8, 0.22, 0.8, gateStone, 20.2, 5.5, z); }
  gateBox(0.28, 0.28, 4, gateWood, 20.2, 5.15, 32.5); gateBox(0.14, 0.6, 3.2, gateWood, 20.2, 4.75, 32.5);
  for (let k = 0; k < 5; k++) gateBox(0.18, 0.66, 0.08, gateStone, 20.2, 4.75, 31.2 + k * 0.65);

  // --- 町: 家、橋、灯、鯉、舟、猫 ---
  const houses = [[15.5, 27.5], [17.8, 26.6], [20.3, 27.6], [22.8, 26.4], [25.4, 27.4], [27.9, 26.2], [16.6, 23.8], [19.4, 23], [22.4, 22.8], [25.6, 23.4], [28.4, 22.4], [15.4, 37.6], [19, 38.2], [23, 37.4], [27, 38.4], [17, 42], [21.4, 42.6], [25.6, 42], [31, 38], [33.5, 42], [30, 45], [14, 20.5], [31.5, 21]].filter(([x, z]) => z < 35.5).map(([x, z], i) => ({ x, z, w: 1.5 + r() * 0.8, d: 1.4 + r() * 0.6, h: z > 34 ? 1.6 + r() * 1.1 : 2.6 + r() * 2.2, y: z > 34 ? P.sea.y - 0.3 : GROUND, i }));
  const plaster = local(phys({ color: '#ffffff', roughness: 0.75 }), 'plaster', `diffuseColor.rgb *= (.85 + .2 * vn(vec2(vP.x + vP.z, vP.y) * 6.)) * mix(.6, 1., smoothstep(-1.3, .4, vP.y));`);
  add(many(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), plaster, houses, (o, h, i, im) => { o.position.set(h.x, h.y, h.z); o.scale.set(h.w, h.h, h.d); im.setColorAt(i, lin(['#e8dcc4', '#d8c0a0', '#c4d0d4', '#e4b89c', '#cfc4a8'][i % 5])); }));
  const roof = new THREE.CylinderGeometry(0.01, 0.82, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
  add(many(roof, local(phys({ color: '#ffffff', roughness: 0.35, clearcoat: 0.6 }), 'tile', `diffuseColor.rgb *= .6 + .5 * smoothstep(.1, .5, abs(fract(vP.y * 7.) - .5) * 2.) + .2 * vn(p * 9.);`), houses, (o, h, i, im) => { o.position.set(h.x, h.y + h.h, h.z); o.scale.set(h.w * 1.12, 0.9, h.d * 1.12); im.setColorAt(i, lin(['#a84434', '#34506c', '#8a3c50', '#2e6058'][i % 4])); }));
  const wins = []; for (const h of houses) for (let y = h.y + 0.9; y < h.y + h.h - 0.3; y += 1.1) for (const s of [-0.25, 0.25]) { wins.push([h.x + h.w / 2 + 0.011, y, h.z + s * h.d, Math.PI / 2], [h.x + s * h.w, y, h.z + h.d / 2 + 0.011, 0]); }
  const winM = glow('#ffb450', 0.4); add(many(new THREE.PlaneGeometry(0.3, 0.42), winM, wins, (o, [x, y, z, a]) => { o.position.set(x, y, z); o.rotation.y = a; }, false));
  anim.push(() => { winM.emissiveIntensity = 0.25 + U.night.value * 3.2; });
  const posts = [[15, 30.4], [18, 30.5], [22, 30.5], [26, 30.5], [29.4, 30.5], [16.5, 35.6], [21, 35.6], [26, 35.6], [9.4, 29.4], [13.4, 29.4]];
  const wood = phys({ color: '#4a2c1c', roughness: 0.7 }), lamp = glow('#ffc060', 1);
  add(many(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8).translate(0, 0.55, 0), wood, posts, (o, [x, z]) => o.position.set(x, 3.45, z)));
  add(many(new THREE.SphereGeometry(0.17, 16, 12).scale(1, 1.25, 1), lamp, posts, (o, [x, z]) => o.position.set(x, 4.72, z), false));
  anim.push(() => { lamp.emissiveIntensity = 0.5 + U.night.value * 4; });
  // 水路の太鼓橋は、玉の上をまたぐ
  const arch = (x) => { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 3.5, 30.5), new THREE.Vector3(x, 4.9, 31.7), new THREE.Vector3(x, 5.25, 33), new THREE.Vector3(x, 4.9, 34.3), new THREE.Vector3(x, 3.5, 35.5)]), red = phys({ color: '#c23a2c', roughness: 0.3, clearcoat: 1 });
    for (const dx of [-0.45, 0.45]) { const q = shade(new THREE.Mesh(new THREE.TubeGeometry(c, 32, 0.08, 8), red)); q.position.x = dx; add(q); const h = shade(new THREE.Mesh(new THREE.TubeGeometry(c, 32, 0.05, 8), red)); h.position.set(dx, 0.5, 0); add(h); }
    const planks = []; for (let i = 0; i <= 16; i++) planks.push(c.getPoint(i / 16)); add(many(new THREE.BoxGeometry(1, 0.06, 0.24), wood, planks, (o, p) => o.position.copy(p).setX(x))); };
  arch(21.5);
  // 鯉。水路では玉のあとをついてくる
  const koiM = [phys({ color: '#ff6a1c', roughness: 0.2, clearcoat: 1 }), phys({ color: '#fff4ec', roughness: 0.2, clearcoat: 1 }), phys({ color: '#e8b020', roughness: 0.2, clearcoat: 1 })];
  const koi = [0, 1, 2].map((i) => { const g = new THREE.Group(), body = shade(new THREE.Mesh(sph, koiM[i])), tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4).rotateZ(-Math.PI / 2).translate(-0.17, 0, 0), koiM[(i + 1) % 3]); body.scale.set(0.36, 0.1, 0.14); tail.position.x = -0.32; tail.scale.y = 0.3; g.add(body, tail); g.position.set(18 + i * 2.5, 2.9, 32 + i); add(g); return { g, tail, i }; });
  anim.push((t, w) => {
    const b = w.ball, near = b.wet > 0 && b.y < 4 && b.z > 30;
    for (const k of koi) {
      const tx = near ? b.x + 0.8 + k.i * 0.55 : 21 + 4.5 * Math.cos(t * 0.3 + k.i * 2.1), tz = near ? b.z + [0.6, -0.65, 0.15][k.i] : 33 + 1.3 * Math.sin(t * 0.3 + k.i * 2.1), p = k.g.position, dx = cl(tx, 16.3, 29.5) - p.x, dz = cl(tz, 31.3, 34.7) - p.z, d = Math.hypot(dx, dz);
      const v = Math.min(d, 1) * 0.045; if (d > 0.05) { p.x += dx / d * v; p.z += dz / d * v; k.g.rotation.y = Math.atan2(-dz, dx); }
      p.y = 2.93 + Math.sin(t * 2 + k.i) * 0.02; k.tail.rotation.y = Math.sin(t * 9 + k.i * 2) * 0.5;
    }
  });
  // 紙の舟
  const boat = new THREE.Group(), paper = phys({ color: '#fbf6ec', roughness: 0.6, side: THREE.DoubleSide, emissive: lin('#806848'), emissiveIntensity: 0.15 });
  const tri = (a) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); const q = shade(new THREE.Mesh(g, paper)); boat.add(q); };
  for (const s of [-1, 1]) tri([-0.55, 0.22, 0, 0.55, 0.22, 0, 0.25, 0, s * 0.18, -0.55, 0.22, 0, 0.25, 0, s * 0.18, -0.25, 0, s * 0.18]);
  tri([-0.2, 0.15, 0, 0.2, 0.15, 0, 0, 0.62, 0]); add(boat);
  anim.push((t) => { boat.position.set(29 - ((t * 0.45) % 11), 3.02 + Math.sin(t * 2.2) * 0.03, 34.3); boat.rotation.set(Math.sin(t * 1.7) * 0.08, Math.sin(t * 0.6) * 0.3, 0); });
  // 軒下の猫
  const cat = new THREE.Group(), fur = phys({ color: '#2a2420', roughness: 0.8, sheen: 1, sheenColor: lin('#8a7a70') });
  const cp = (g, x, y, z, sx, sy, sz, m = fur) => { const q = shade(new THREE.Mesh(g, m)); q.position.set(x, y, z); q.scale.set(sx, sy, sz); cat.add(q); return q; };
  cp(sph, 0, 0.3, 0, 0.3, 0.34, 0.26); cp(sph, 0, 0.72, 0.06, 0.22, 0.2, 0.2); for (const s of [-1, 1]) { cp(new THREE.ConeGeometry(1, 1, 4), s * 0.12, 0.92, 0.05, 0.08, 0.16, 0.06); cp(sph, s * 0.08, 0.75, 0.25, 0.035, 0.045, 0.02, glow('#d8ff50', 2)); }
  const tail = cp(new THREE.TorusGeometry(0.3, 0.055, 8, 20, Math.PI), 0.3, 0.12, 0, 1, 1, 1);
  cat.position.set(9.8, 3.4, 34.4); cat.rotation.y = 0.9; add(cat); anim.push((t) => { tail.rotation.y = Math.sin(t * 1.3) * 0.7; });

  // --- 水車(飾りの輪) ---
  const big = new THREE.Group(), R = 3.1, spokes = [];
  for (const dx of [-0.2, 0.2]) { for (const rad of [R, R * 0.8]) { const q = shade(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.09, 8, 48), wood)); q.position.z = dx; big.add(q); } }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; const s = shade(new THREE.Mesh(new THREE.BoxGeometry(R, 0.09, 0.09), wood)); s.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); s.rotation.z = a; big.add(s); const pad = shade(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.8), wood)); pad.position.set(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, 0); pad.rotation.z = a; big.add(pad); }
  big.rotation.y = Math.PI / 2; const hub = new THREE.Group(); hub.add(big); hub.position.set(P.wheel.x - 3.4, 5.4, 30.4); add(hub);
  anim.push((t) => { big.rotation.z = t * 0.5; });
  const pole = shade(new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.8, 0.3), wood)); pole.position.set(P.wheel.x - 3.9, 2, 30.4); add(pole);

  // --- 雨。湯気になると、町の雨は上へ降る ---
  const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(700 * 6), 3)), new THREE.LineBasicMaterial({ color: '#b8dcff', transparent: true, opacity: 0, depthWrite: false }));
  rain.frustumCulled = false; add(rain);
  const rs = seeds(700); let fallen = 0, was = 0, up = 0;
  anim.push((t, w) => {
    const b = w.ball, steam = phase(w) === 2, dt = cl(t - was, 0, 0.05); was = t; up += ((steam ? 1 : 0) - up) * dt * 2.5;
    rain.material.opacity = hourOf(w) === 6 ? 0 : Math.max(U.wet.value * 0.5, up * 0.75); rain.visible = rain.material.opacity > 0.02; if (!rain.visible) return;
    fallen += dt * mix(13, -7, up);
    const a = rain.geometry.attributes.position, wide = mix(22, 9, up), cx = mix(b.x, P.sun.x + P.sun.w / 2, up), cz = mix(b.z, P.sun.z + P.sun.d / 2, up);
    rs.forEach(([x, y, z, s], i) => { const h = ((y * 18 - fallen * (0.8 + s * 0.4)) % 18 + 18) % 18 + b.y - 8, X = cx + (x - 0.5) * wide, Z = cz + (z - 0.5) * wide, len = mix(0.6, 0.18, up); a.setXYZ(i * 2, X, h, Z); a.setXYZ(i * 2 + 1, X - 0.04, h + len, Z); });
    a.needsUpdate = true;
  });

  // --- 海: 日の柱、鯨、灯台 ---
  const sx = P.sun.x + P.sun.w / 2, sz = P.sun.z + P.sun.d / 2;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.6, 30, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: U.t, k: { value: 0.3 } },
    vertexShader: 'varying vec2 q; varying vec3 n; void main(){ q = uv; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; varying vec3 n; uniform float t, k; ${NOISE} void main(){ float a = vn(vec2(q.x * 40., q.y * 9. - t * 2.4)), b = vn(vec2(q.x * 90., q.y * 26. - t * 4.5)); float body = pow(abs(n.z), 2.) * (1. - q.y * .8) * smoothstep(0., .03, q.y); gl_FragColor = vec4(mix(vec3(1., .5, .18), vec3(1., .86, .55), q.y) * body * (.13 + .4 * smoothstep(.55, .9, a) + .7 * smoothstep(.72, .9, b)) * k, 1.); }` }));
  beam.position.set(sx, 16.9, sz); beam.userData.fx = true; add(beam);
  const steam = add(points(140, soft('#ffe4cc', 0.75, 0.25))), ss = seeds(140);
  anim.push((t, w) => {
    const on = w.checkIndex >= 3 && w.checkIndex < 4 ? 1 : 0.12; beam.material.uniforms.k.value += (on - beam.material.uniforms.k.value) * 0.05; steam.material.opacity = 0.04 + beam.material.uniforms.k.value * 0.24;
    move(steam, (i) => { const [a, b, c, d] = ss[i], k = (t * (0.08 + d * 0.08) + c) % 1, q = a * TAU + k * 3, rr = (0.3 + b * 1.8) * (1 + k * 0.4); return [sx + Math.cos(q) * rr, P.sea.y + k * 23, sz + Math.sin(q) * rr]; });
  });
  const whale = new THREE.Group(), blue = phys({ color: '#3c6c9c', roughness: 0.45, clearcoat: 0.6 });
  const body = local(phys({ color: '#ffffff', roughness: 0.45, clearcoat: 0.6 }), 'whale', `float belly = smoothstep(.1, -.6, vP.y); diffuseColor.rgb = mix(vec3(.05, .17, .33), vec3(.55, .68, .78), belly * (.75 + .25 * step(.5, fract(vP.z * 3.5))));`);
  const hull = new THREE.LatheGeometry([[0, -3.3], [0.16, -3.1], [0.3, -2.4], [0.62, -1.4], [1.02, -0.3], [1.18, 0.7], [1.08, 1.6], [0.72, 2.25], [0, 2.55]].map(([a, b]) => new THREE.Vector2(a, b)), 28).rotateZ(-Math.PI / 2);
  const put = (q) => { shade(q); whale.add(q); return q; };
  put(new THREE.Mesh(hull, body)).scale.y = 0.82;
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.quadraticCurveTo(-0.3, 0.9, -1.25, 1.25); fin.quadraticCurveTo(-0.75, 0.55, -0.8, 0); fin.quadraticCurveTo(-0.75, -0.55, -1.25, -1.25); fin.quadraticCurveTo(-0.3, -0.9, 0, 0);
  const fluke = put(new THREE.Mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelThickness: 0.05, bevelSize: 0.05, curveSegments: 10 }).rotateX(-Math.PI / 2), blue)); fluke.position.set(-3, 0.25, 0); fluke.rotation.z = -0.35;
  for (const k of [-1, 1]) {
    const f = put(new THREE.Mesh(sph, blue)); f.position.set(0.5, -0.3, k * 1.25); f.scale.set(0.42, 0.09, 0.8); f.rotation.set(k * 0.35, k * -0.5, 0);
    const eye = put(new THREE.Mesh(sph, phys({ color: '#05080c', roughness: 0.05 }))); eye.position.set(1.75, 0.15, k * 0.86); eye.scale.setScalar(0.12);
  }
  whale.position.set(-4.5, 1.8, 43); whale.rotation.y = 0.5; add(whale);
  const spout = add(points(60, soft('#f4fbff', 0.45, 0.6))), ws = seeds(60);
  anim.push((t) => {
    whale.position.y = 1.78 + Math.sin(t * 0.7) * 0.25; whale.rotation.z = Math.sin(t * 0.7 + 1) * 0.04;
    const c = t % 6; move(spout, (i) => { const [a, b, d] = ws[i], k = cl((c - d * 0.5) / 1.6); return k <= 0 || k >= 1 ? [0, -50, 0] : [-3.6 + (a - 0.5) * k * 2.4, 2 + Math.sin(k * Math.PI * 0.75) * (2.2 + b), 42.6 + (b - 0.5) * k * 2.4]; });
  });
  const light = [-2.6, 34]; const tower = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, 6, 16), local(phys({ color: '#ffffff', roughness: 0.5 }), 'tower', `diffuseColor.rgb = mix(vec3(.82), vec3(.62, .06, .04), step(.5, fract(vP.y * .42)));`))); tower.position.set(light[0], 3, light[1]); add(tower);
  const eye = shade(new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), glow('#ffdc8a', 3))); eye.position.set(light[0], 6.3, light[1]); add(eye);

  // --- 雲の上: 雲のふち、星、月とうさぎ ---
  const puffs = [], C = P.cloud;
  for (const s of lv.sheets.filter((s) => s.mat === 'cloud')) {
    const W = s.nu + 1;
    for (let j = 0; j <= s.nv; j++) for (let i = 0; i <= s.nu; i++) {
      const rim = i === 0 || i === s.nu || j === 0 || j === s.nv; if (!rim && (i * 3 + j * 5) % 11) continue;
      const p = s.pts[j * W + i], size = rim ? 0.22 + r() * r() * 0.75 : 0.5 + r() * 0.5; puffs.push([p[0] + (r() - 0.5) * 0.45, rim ? p[1] - size * (0.55 + r() * 0.3) : p[1] - size * 1.5, p[2] + (r() - 0.5) * 0.45, size]);
    }
  }
  for (const s of lv.sheets.filter((s) => s.mat === 'cloud')) {
    const W = s.nu + 1, at = (i, j) => s.pts[j * W + i];
    const edge = []; for (let i = 0; i < s.nu; i++) edge.push([at(i, 0), at(i + 1, 0)], [at(i, s.nv), at(i + 1, s.nv)]);
    for (let j = 0; j < s.nv; j++) edge.push([at(0, j), at(0, j + 1)], [at(s.nu, j), at(s.nu, j + 1)]);
    for (const [a, b] of edge) {
      const n = Math.floor(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.42);
      for (let k = 1; k <= n; k++) { const u = k / (n + 1), size = 0.3 + r() * r() * 0.45; puffs.push([a[0] + (b[0] - a[0]) * u + (r() - 0.5) * 0.5, a[1] + (b[1] - a[1]) * u - size * (0.5 + r() * 0.22), a[2] + (b[2] - a[2]) * u + (r() - 0.5) * 0.5, size]); }
    }
  }
  const cloudM = phys({ color: '#f4f6ff', roughness: 1, emissive: lin('#3a4890'), emissiveIntensity: 0.3, sheen: 1, sheenColor: lin('#a8b8ff') });
  const puffG = new THREE.SphereGeometry(1, 11, 8), pp = puffG.attributes.position, pj = {};
  for (let i = 0; i < pp.count; i++) { const k = [pp.getX(i), pp.getY(i), pp.getZ(i)].map((v) => v.toFixed(2)).join(), q = pj[k] || (pj[k] = 0.9 + r() * 0.2); pp.setXYZ(i, pp.getX(i) * q, pp.getY(i) * q, pp.getZ(i) * q); }
  puffG.computeVertexNormals();
  const cim = add(many(puffG, cloudM, puffs, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.set(s, s * 0.75, s); }, false));
  // 雲のふちは夕焼け(海の側)から月の青、明け方の藤色へ。どこを転がっているかが色で分かる
  const sky3 = [new THREE.Color('#e4ecff'), new THREE.Color('#b4c4ff'), new THREE.Color('#f4f6ff')], tint = new THREE.Color();
  puffs.forEach(([, , z], i) => { const k = cl((34 - z) / 24, 0, 1) * 2; cim.setColorAt(i, tint.copy(sky3[k < 1 ? 0 : 1]).lerp(sky3[k < 1 ? 1 : 2], k < 1 ? k : k - 1)); });
  const farClouds = []; for (const [x, y, z, s] of [[-7, 19, 12, 2], [20, 17, 2, 2.4], [22, 20, 20, 1.6], [-9, 21, 28, 2.6], [2, 16, 26, 1.8], [30, 15, 34, 2.2], [16, 21, 6, 1]]) for (let i = 0; i < 7; i++) farClouds.push([x + (i - 3) * s * 0.6, y - Math.abs(i - 3) * 0.12 + r() * 0.4, z + (r() - 0.5) * s, s * (1 - Math.abs(i - 3) * 0.18)]);
  const far = add(many(puffG, cloudM, farClouds, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.set(s, s * 0.55, s); }, false));
  anim.push((t) => { far.position.x = Math.sin(t * 0.05) * 3; });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.4, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, map: canvasTex(512, (g, s) => {
    g.fillStyle = '#fff2c4'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); g.fill();
    g.fillStyle = '#e4c884'; const e = (x, y, a, b, q = 0) => { g.beginPath(); g.ellipse(x * s, y * s, a * s, b * s, q, 0, TAU); g.fill(); };
    // 餅をつくうさぎ
    e(0.4, 0.62, 0.13, 0.15, 0.2); e(0.43, 0.42, 0.09, 0.085); e(0.37, 0.27, 0.028, 0.1, -0.35); e(0.46, 0.26, 0.028, 0.1, 0.15); e(0.35, 0.76, 0.12, 0.05); e(0.68, 0.7, 0.14, 0.09); e(0.66, 0.6, 0.15, 0.035);
    g.strokeStyle = '#d8b870'; g.lineWidth = s * 0.035; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 0.48, s * 0.55); g.lineTo(s * 0.62, s * 0.4); g.stroke(); e(0.63, 0.38, 0.075, 0.05, 0.8);
    for (const [x, y, a] of [[0.72, 0.28, 0.06], [0.22, 0.4, 0.045], [0.6, 0.18, 0.03]]) e(x, y, a, a);
  }) }));
  moon.position.set(-4.5, 22.5, 18); moon.lookAt(-4.5 + 1, 22.5 + 0.98, 18 + 1); moon.userData.fx = true; add(moon);
  const halo = add(points(1, soft('#ffe8b0', 11, 0.3, true))); move(halo, () => [-4.6, 22.4, 17.9]);
  const stars = add(points(300, soft('#dce8ff', 0.22, 0.9, true))), st = seeds(300);
  move(stars, (i) => { const [a, b, c] = st[i]; return [-20 + a * 55, 6 + b * 14, -16 + c * 66]; });
  anim.push((t) => { const n = U.night.value > 0.7 ? (U.night.value - 0.7) / 0.3 : 0; moon.material.opacity = n; moon.visible = halo.visible = stars.visible = n > 0.01; halo.material.opacity = 0.35 * n; stars.material.opacity = n * (0.75 + 0.25 * Math.sin(t * 3)); });

  // --- 雪になって降りる。山頂の雪はいつも舞う ---
  const snow = add(points(420, soft('#ffffff', 0.17, 0.9))), sn = seeds(420);
  anim.push((t, w) => {
    const home = phase(w) === 4;
    move(snow, (i) => { const [a, b, c, d] = sn[i], wide = i < 160 ? 26 : 9, y = ((b * 12 - t * (0.5 + d * 0.6)) % 12 + 12) % 12; return i >= 160 && !home && w.checkIndex >= 0 ? [0, -60, 0] : [2.5 + (a - 0.5) * wide + Math.sin(t * 0.8 + d * 30) * 0.4, 16.5 + y, 3 + (c - 0.5) * wide + Math.cos(t * 0.7 + a * 30) * 0.4]; });
    air.forEach(([a, b, c, d], i) => { const y = ((b * 4 - t * 0.35) % 4 + 4) % 4; o3.position.set(a * 7 - 0.5 + Math.sin(t + d * 9) * 0.3, 18.2 + y, c * 6 - 0.5); o3.rotation.set(t * 0.7 + d * 9, t * 0.5, a * 9); o3.scale.setScalar(0.5 + d * 0.7); o3.updateMatrix(); flakes.setMatrixAt(i, o3.matrix); });
    o3.rotation.set(0, 0, 0); flakes.instanceMatrix.needsUpdate = true;
  });

  // --- 玉のまわり: 水はしずくの尾、湯気は白い筋 ---
  const trail = add(points(46, soft('#e8f8ff', 0.2, 0.7))), past = Array.from({ length: 46 }, () => [0, -99, 0]), ts = seeds(46);
  let head = 0, due = 0, last = 0;
  const water = world.waters;
  for (const m of base.children) if (m.material?.uniforms?.shallow && m.material.uniforms.rip) m.userData.pond = true;
  anim.push((t, w) => {
    const b = w.ball, ph = phase(w), dt = cl(t - last, 0, 0.05); last = t;
    BALL.squish.value *= Math.exp(-dt * 3);
    if (t > due) { due = t + 0.05; const i = head = (head + 1) % 46, j = ts[i]; past[i] = [b.x + (j[0] - 0.5) * 0.5, b.y - 0.1 + (j[1] - 0.5) * 0.4, b.z + (j[2] - 0.5) * 0.5]; if (Math.hypot(b.vx, b.vz) < 0.8 && ph !== 2) past[i] = [0, -99, 0]; }
    for (const p of past) p[1] += dt * (ph === 2 ? 0.9 : ph === 1 ? -0.7 : -0.15);
    move(trail, (i) => past[i]);
    trail.material.opacity = [0.55, 0.65, 0.35, 0.45, 0.8][ph]; trail.material.size = [0.16, 0.19, 0.5, 0.4, 0.17][ph];
  });
  cim.userData.aloft = far.userData.aloft = true;
  let aloft = null;
  anim.push((t, w) => {
    if (!aloft) { aloft = []; (base.parent || base).traverse((o) => { if (o.userData.aloft) aloft.push(o); }); }
    const up = w.checkIndex >= 3 && !(phase(w) === 4 && w.ball.y < P.cloud - 1.5); // 雲を抜けたら、山頂が見えるように消す
    for (const o of aloft) o.visible = up;
  });

  // 水面の色は時刻に合わせる
  const ponds = base.children.filter((m) => m.userData.pond);
  anim.push(() => { for (const m of ponds) { const u = m.material.uniforms; u.sky.value.copy(now.mid); u.shallow.value.set('#3cc4c0').lerp(now.low, 0.25); u.deep.value.set('#08345c').lerp(now.sky, 0.45); u.sunC.value.copy(now.sun); } });
}

// ---- 装置の差し替え ----
function bucketTray(m, kit) {
  const g = new THREE.Group(), wood = phys({ color: '#8a5430', roughness: 0.55, clearcoat: 0.5 }), band = phys({ color: '#d9a03e', metalness: 1, roughness: 0.25 });
  const box = (w, h, d, mat, x, y, z) => { const q = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); q.position.set(x, y, z); g.add(q); return q; };
  box(1.9, 0.14, 1.9, wood, 0, -0.07, 0); box(1.96, 0.05, 1.96, band, 0, -0.14, 0);
  for (const s of [-1, 1]) { box(0.12, 0.5, 1.9, wood, s * 0.95, 0.25, 0); box(0.14, 0.05, 1.94, band, s * 0.95, 0.5, 0); }
  const gate = [box(1.9, 0.42, 0.1, wood, 0, 0.21, 0.95), box(1.9, 0.42, 0.1, wood, 0, 0.21, -0.95)];
  for (const sx of [-0.9, 0.9]) box(0.04, 1.7, 0.04, band, sx, 1.1, 0);
  box(1.84, 0.08, 0.08, wood, 0, 1.95, 0);
  kit.anim.push((t, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); gate[0].visible = !(!m.going && m.s === 0); gate[1].visible = !(!m.going && m.s === 1); });
  return g;
}

export default {
  ground: GROUND, skirt: Infinity, thick: 0.22,
  dust: [0.06, 0.3, '#fff4e0'],
  floor: { main: ['#ffffff', '#f0f0f4'], snow: ['#eef4ff', '#e0eafc'], ice: ['#ffffff', '#d8e8f8'], lawn: ['#ffffff', '#ffffff'], wall: ['#ffffff', '#ffffff'], cloud: ['#ffffff', '#ffffff'] },
  trim: { color: '#eafaff', roughness: 0.15, clearcoat: 1, emissive: '#62c8ff', emissiveIntensity: 0.45 },
  rail: { color: '#d8ecf8', roughness: 0.12, metalness: 0.6, clearcoat: 1, emissive: '#2a5a8a', emissiveIntensity: 0.25 },
  mat: (name) => (SURFACE[name === 'main' ? 'floor' : name] || SURFACE.floor)(),
  side: (name) => (name === 'ice' || name === 'snow' ? rock(13.4) : rock(17)),
  rails(rails) {
    // 氷の谷は氷の縁、雲は光の粒、そのほかは木の柵
    const g = new THREE.Group(), v = (a) => new THREE.Vector3(...a), M = new THREE.Matrix4();
    const kind = (q) => (q.c[1] > 22 ? 2 : q.c[1] > 14.5 ? 1 : 0);
    const mats = [phys({ color: '#7a4a2a', roughness: 0.55, clearcoat: 0.4 }), phys({ color: '#d8f2ff', roughness: 0.08, metalness: 0.3, clearcoat: 1, emissive: lin('#3a9ad8'), emissiveIntensity: 0.4 }), phys({ color: '#c8d4ff', roughness: 0.6, emissive: lin('#8098ff'), emissiveIntensity: 0.7 })];
    mats.forEach((mat, k) => {
      const list = rails.filter((q) => kind(q) === k && !(q.c[2] > 33.6 && q.c[0] < 17.6 && q.c[1] < 3.6)); if (!list.length) return;
      if (k === 2) {
        const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), phys({ color: '#eef0ff', roughness: 1, emissive: lin('#5868b8'), emissiveIntensity: 0.4 }), list.length * 4), o = new THREE.Object3D();
        list.forEach((q, i) => { for (let n = 0; n < 4; n++) { o.position.set(...q.c).addScaledVector(v(q.u), q.e[0] * (n / 1.5 - 1)); o.scale.setScalar(0.15 + ((i * 7 + n * 3) % 5) * 0.045); o.updateMatrix(); balls.setMatrixAt(i * 4 + n, o.matrix); } });
        balls.userData.aloft = true; balls.receiveShadow = true; g.add(balls); return;
      }
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), mat, list.length);
      list.forEach((q, i) => { M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(q.e[1] * (k === 2 ? 0.35 : 0.8)), v(q.w).multiplyScalar(q.e[2] * (k === 2 ? 0.7 : 1))).setPosition(v(q.c)); im.setMatrixAt(i, M); });
      im.castShadow = im.receiveShadow = true; g.add(im);
      const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), knob = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 12, 8), mat, list.length);
      list.forEach((q, i) => { o.position.set(...q.c).addScaledVector(v(q.u), q.e[0]).addScaledVector(v(q.v), q.e[1] * (k === 2 ? 0.3 : 0.8)); o.updateMatrix(); knob.setMatrixAt(i, o.matrix); });
      g.add(knob);
    });
    return g;
  },
  sheet(s, kit) {
    const k = s.skin;
    if (k === 'stream' || k === 'falls' || k === 'spill') {
      const g = new THREE.Group(), bed = sheetMesh(s, SURFACE.bed(), rock(30), kit.anim, 0.25);
      g.add(bed, runWater(s, kit.anim, k === 'falls' ? '#1a86b8' : '#0a5a78', '#66e0d0')); return g;
    }
    if (k === 'leaf') {
      const leafM = local(phys({ color: '#ffffff', roughness: 0.32, clearcoat: 0.8, side: THREE.DoubleSide, emissive: lin('#0c2a04') }), 'leaf', `
        float u = (vP.x - ${P.leaf.x.toFixed(1)}) / ${P.leaf.w.toFixed(1)}, e = (vP.z - ${(P.leaf.z + P.leaf.d / 2).toFixed(1)}) / ${(P.leaf.d / 2).toFixed(1)};
        float side = fract(u * 7. - abs(e) * 2.6), vein = max(smoothstep(.06, .01, abs(e)), smoothstep(.09, .02, side) * step(.04, abs(e)) * (1. - abs(e) * .6));
        diffuseColor.rgb = mix(vec3(.04, .2, .015), vec3(.2, .46, .03), fbm(p * 1.3) * .8 + abs(e) * .3);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .72, .16), vein) * (.85 + .3 * vn(p * 14.));`);
      return sheetMesh(s, leafM, leafM, kit.anim, 0.09);
    }
    if (k === 'web') {
      // 蜘蛛の巣。糸は面の沈みに合わせて動く
      const g = new THREE.Group(), W = s.nu + 1;
      const at = (u, v) => { const x = cl(u) * s.nu, z = cl(v) * s.nv, i = Math.min(s.nu - 1, x | 0), j = Math.min(s.nv - 1, z | 0), a = x - i, b = z - j, q = (ii, jj) => s.pts[jj * W + ii]; return [0, 1, 2].map((c) => mix(mix(q(i, j)[c], q(i + 1, j)[c], a), mix(q(i, j + 1)[c], q(i + 1, j + 1)[c], a), b)); };
      const segs = [], SP = 18, spoke = (a, k) => { const c = Math.cos(a), sn = Math.sin(a), m = 0.5 / Math.max(Math.abs(c), Math.abs(sn)); return [0.5 + c * m * k, 0.5 + sn * m * k]; };
      for (let i = 0; i < SP; i++) { const a = i / SP * TAU; for (let n = 0; n < 8; n++) segs.push([spoke(a, n / 8), spoke(a, (n + 1) / 8)]); for (let n = 1; n <= 11; n++) segs.push([spoke(a, n / 11.3), spoke((i + 1) / SP * TAU, n / 11.3)]); }
      for (let n = 0; n < 24; n++) { const t = n / 24; segs.push([[t, 0], [(n + 1) / 24, 0]], [[t, 1], [(n + 1) / 24, 1]], [[0, t], [0, (n + 1) / 24]], [[1, t], [1, (n + 1) / 24]]); }
      const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: lin('#8ab8d8'), emissiveIntensity: 0.8 }), segs.length); lines.frustumCulled = false;
      const from = new THREE.Vector3(), to = new THREE.Vector3(), along = new THREE.Vector3(1, 0, 0);
      const beads = segs.filter((_, i) => i % 4 === 1).map((q) => q[0]), bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', roughness: 0.02, metalness: 0.5, emissive: lin('#60b8e8'), emissiveIntensity: 0.8 }), beads.length), o = new THREE.Object3D();
      const veil = sheetMesh(s, new THREE.MeshPhysicalMaterial({ color: '#d0f0ff', roughness: 0.15, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ visible: false }), kit.anim, 0.02);
      veil.traverse((m) => { if (m.isMesh) { m.userData.fx = true; m.castShadow = false; } });
      let first = true;
      kit.anim.push(() => {
        if (!first && !s.awake) return; first = false;
        segs.forEach(([a, b], i) => { from.set(...at(...a)); to.set(...at(...b)).sub(from); const len = to.length(); o.position.copy(from).addScaledVector(to, 0.5); o.position.y += 0.02; o.quaternion.setFromUnitVectors(along, to.normalize()); o.scale.set(len, 0.028, 0.028); o.updateMatrix(); lines.setMatrixAt(i, o.matrix); }); lines.instanceMatrix.needsUpdate = true; o.quaternion.identity(); o.scale.setScalar(1);
        beads.forEach((q, i) => { o.position.set(...at(...q)); o.position.y += 0.03; o.updateMatrix(); bead.setMatrixAt(i, o.matrix); }); bead.instanceMatrix.needsUpdate = true;
      });
      g.add(veil, lines, bead); return g;
    }
    if (s.mat === 'cloud') { const m = SURFACE.cloud(); m.vertexColors = false; const o = sheetMesh(s, m, m, kit.anim, 0.05); o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = false; }); o.userData.aloft = true; return o; }
    return null;
  },
  mover: (m, kit) => (m.type === 'tray' ? bucketTray(m, kit) : null),
  float(f) {
    // 日の柱と雪の道は build で描く
    return new THREE.Group();
  },
  check(c, i, kit) {
    const g = new THREE.Group(); if (i >= 2 && i !== 3) return g;
    const x = c.x + c.w / 2, z = c.z + c.d / 2, m = glow('#bfeeff', 0.5);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.035, 8, 48).rotateX(Math.PI / 2), m); ring.position.set(x, c.h + 0.03, z);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 40).rotateX(Math.PI / 2), m); inner.position.copy(ring.position); g.add(ring, inner);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.emissiveIntensity = on ? 2.6 : 0.5 + 0.3 * Math.sin(t * 3); inner.scale.setScalar(on ? 1 : 0.6 + ((t * 0.6) % 1) * 1.2); });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), m = phys({ color: '#e8f8ff', roughness: 0.1, metalness: 0.25, clearcoat: 1, emissive: lin('#6ac0ff'), emissiveIntensity: 0.6 }), f = new THREE.Mesh(flake(1.9, 0.03), m);
    f.position.set(2.5, 18.03, 2.5); g.add(f);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, 7, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
      vertexShader: 'varying vec2 u; varying float e; void main(){ u = uv; vec4 q = modelViewMatrix * vec4(position, 1.); e = abs(dot(normalize(normalMatrix * normal), normalize(-q.xyz))); gl_Position = projectionMatrix * q; }',
      fragmentShader: 'varying vec2 u; varying float e; uniform float k; void main(){ float ray = .6 + .4 * sin(u.x * 75.4) * sin(u.x * 31.4); gl_FragColor = vec4(vec3(.35, .6, 1.) * k * e * e * pow(1. - u.y, 1.6) * ray, 1.); }' })); pole.position.set(2.5, 21.5, 2.5); pole.userData.fx = true; g.add(pole);
    kit.anim.push((t, w) => { const open = w.checkIndex >= 6; m.emissiveIntensity = open ? 1.8 + Math.sin(t * 3) * 0.5 : 0.6; pole.material.uniforms.k.value = open ? 0.42 + 0.12 * Math.sin(t * 2) : 0; pole.visible = open; f.rotation.y = t * 0.1; });
    return g;
  },
  sky(g, W, H, r, glow, disc) {
    const q = g.createLinearGradient(0, 0, 0, H); ['#34508f', '#f2a4a2', '#ffe0b6'].forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build,
  react(e, api) {
    // 水に入るたび、輪としぶき
    if (e.type === 'splash') { api.burst({ x: api.world.ball.x, y: api.world.ball.y + 0.1, z: api.world.ball.z }, 46, 3.2, ['#e8fbff', '#9fe4ff', '#ffffff'], 1.3, 0.8); BALL.squish.value = 1; return false; }
    if (e.type === 'sink' && api.world.ball.mat === 'chute') return true;
    return false;
  },
  mood(t, w, env) {
    const dt = cl(env.dt || 0.016, 0, 0.1), ph = phase(w), hour = hourOf(w);
    const jump = !(w.t - seen >= 0 && w.t - seen < 1); seen = w.t;
    if (jump) snap = 30;
    const quick = snap > 0; if (quick) snap--;
    toward(HOURS[hour], quick ? 1 : 1 - Math.exp(-dt * 1.3));
    U.t.value = t; U.night.value = now.night; U.wet.value = now.wet; U.tint.value.copy(now.tint); U.sky.value.copy(now.sky); U.mid.value.copy(now.mid); U.low.value.copy(now.low);
    env.sun.color.copy(now.sun); env.sun.intensity = now.power; env.sun.position.set(...now.at);
    env.fill.color.copy(now.up); env.fill.groundColor.copy(now.down); env.fill.intensity = now.fill;
    env.rim.color.copy(now.rim); env.haze.color.copy(now.haze); env.haze.near = now.near; env.haze.far = now.far; env.bloom.strength = now.bloom;
    env.dust.material.color.copy(now.low);
    env.camera.fov = 30 + 8 * seaK; env.camera.updateProjectionMatrix();
    // 海の囲いの縁の線は、水面に四角を描くので消す
    if (jump) env.scene.traverse((o) => {
      if (!o.isInstancedMesh || o.geometry.parameters?.radiusTop !== 0.032) return;
      const m = new THREE.Matrix4(), v = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); if (v.z > 33.5 && v.x < 17.6 && v.y < 2.7) o.setMatrixAt(i, zero); }
      o.instanceMatrix.needsUpdate = true;
    });
    const want = [ph === 0, ph === 1, ph === 2, ph === 3].map(Number), k = quick ? 1 : 1 - Math.exp(-dt * 6), v = BALL.uW.value;
    v.set(mix(v.x, want[0], k), mix(v.y, want[1], k), mix(v.z, want[2], k), mix(v.w, want[3], k));
    BALL.uSnow.value = mix(BALL.uSnow.value, ph === 4 ? 1 : 0, k);
    BALL.vel.value.set(w.ball.vx, w.ball.vy, w.ball.vz);
    const ball = env.ball, rich = ball.userData.rich;
    if (rich?.envMap && !document.body.classList.contains('retro')) { BALL.env.value = rich.envMap; ball.material = ballMat; }
  },
};
