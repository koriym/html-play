// 幾何学の谷。立体だけの夢の谷を、夜明けから光る格子の夜まで下りる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, rng, shade, canvasTex } from 'tilkoro/scene.js';

const GROUND = -12;
// 0 夜明けの高台 / 1 円柱の森 / 2 階段の滝 / 3 だまし絵の門 / 4 球の湖 / 5 光の格子
const zoneOf = (x, z) => (z >= 33 ? 5 : x >= 27 && z >= 19.5 ? 4 : x >= 18 && z >= 20 ? 3 : x >= 11 && z >= 9 ? (z >= 22 ? 3 : 2) : z >= 10 ? 1 : 0);
const ZONE_GLSL = `int zoneOf(vec2 p){ return p.y >= 33. ? 5 : p.x >= 27. && p.y >= 19.5 ? 4 : p.x >= 18. && p.y >= 20. ? 3 : p.x >= 11. && p.y >= 9. ? (p.y >= 22. ? 3 : 2) : p.y >= 10. ? 1 : 0; }`;
const ACCENT = ['#ff6f9c', '#38c6e0', '#ffc62e', '#ff7a2e', '#6c7cff', '#c95cff'];
const uT = { value: 0 };
// ゴールに着いてからの秒数（着く前は -1）
const uGo = { value: -1 };

const LIB = `
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float aa(float d){ return clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.); }
float line(float d, float w){ return aa(abs(d) - w); }
// 手前（x+z が大きい）から奥へ順に点く
float lit(vec2 p, float go){ return go < 0. ? 0. : smoothstep(0., 5., p.x + p.y - (92. - go * 16.)); }
vec3 C(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
`;

function hook(m, key, vert, frag, emit) {
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = uT; s.uniforms.uGo = uGo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD, vDN;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert || 'vD = position; vDN = normal;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vD, vDN; uniform float uT, uGo;\n${LIB}${ZONE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 glow = vec3(0.);\n{ ${frag} }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;${emit || ''}`);
  };
  return m;
}

// ---- 道の床。模様は場所ごと、坂には高さの等高線を引いて形を読ませる ----
const FLOOR = `
  vec2 p = vD.xz, c = floor(p), f = fract(p); vec3 N = normalize(vDN); int zn = zoneOf(c + .5);
  float edge = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); vec3 col;
  float hi = aa(min(f.x, f.y) - .06), lo = aa(min(1. - f.x, 1. - f.y) - .06);
  if (zn == 0) {
    float k = mod(c.x + c.y, 2.); col = mix(C(255., 236., 228.), C(244., 128., 160.), k);
    float d = abs(f.x - .5) + abs(f.y - .5);
    col = mix(col, mix(C(248., 160., 172.), C(255., 226., 220.), k), aa(d - .24));
    col = mix(col, C(255., 196., 120.), line(d - .34, .016));
  } else if (zn == 1) {
    vec2 q = (p - 1.) / 2., g = fract(q) - .5; float r = length(g) * 2., k = mod(floor(q.x) + floor(q.y), 2.);
    col = mix(C(208., 244., 248.), C(150., 218., 236.), k);
    col = mix(col, mix(C(48., 160., 204.), C(236., 254., 255.), k), aa(r - .82));
    col = mix(col, mix(C(188., 238., 246.), C(62., 176., 214.), k), aa(r - .58));
    col = mix(col, C(255., 255., 255.), aa(r - .34));
    col = mix(col, C(30., 120., 178.), aa(r - .12));
    edge = 1.;
  } else if (zn == 2) {
    float d1 = f.x + f.y - 1., d2 = f.x - f.y, s = mod(c.x + c.y, 2.);
    float t = s < .5 ? step(0., d1) : step(0., d2);
    col = mix(C(255., 250., 232.), C(255., 196., 40.), t);
    float m = s < .5 ? abs(d1) : abs(d2);
    col = mix(col, C(214., 134., 16.), line(m, .03));
    col = mix(col, C(255., 232., 130.), line(m - .16, .018) * t);
  } else if (zn == 3) {
    // 積み木に見える菱形の敷石
    vec2 r = vec2(.8, 1.3856), a = mod(p, r) - r * .5, b = mod(p - r * .5, r) - r * .5, g = dot(a, a) < dot(b, b) ? a : b;
    float an = atan(g.y, g.x), sec = floor(mod(an + 1.5708, 6.2832) / 2.0944);
    col = sec < .5 ? C(255., 156., 70.) : sec < 1.5 ? C(255., 232., 196.) : C(196., 74., 44.);
    float e = min(abs(fract((an + 1.5708) / 2.0944 + .5) - .5) * 2.0944 * length(g), 1.);
    col = mix(col, C(120., 40., 30.), aa(e - .022));
    edge = 1.;
  } else if (zn == 4) {
    vec2 q = p / 1.6; vec2 g = fract(q) - .5; float r = length(p - vec2(31., 23.5));
    col = mix(C(58., 72., 176.), C(100., 122., 222.), .5 + .5 * sin(r * 5.2));
    col = mix(col, C(204., 220., 255.), line(fract(r * .83) - .5, .045));
    vec2 t = vec2(p.x + p.y * .57735, p.y * 1.1547); float tri = min(min(abs(fract(t.x + .5) - .5), abs(fract(t.y + .5) - .5)), abs(fract(t.x - t.y + .5) - .5));
    col = mix(col, C(150., 240., 255.), line(tri, .014));
    glow += vec3(.25, .55, 1.) * line(tri, .014) * (.25 + .25 * sin(uT * 2. - r * 1.3));
    edge = 1.;
  } else {
    col = mix(C(30., 12., 68.), C(46., 20., 96.), mod(c.x + c.y, 2.));
    if (p.y < 37.) {
      // ゴール手前は細い斜めの格子
      vec2 q = vec2(p.x + p.y, p.x - p.y) * .5; vec2 g = abs(fract(q) - .5);
      float l = max(line(g.x - .5, .014), line(g.y - .5, .014)), wave = pow(.5 + .5 * sin(p.y * 1.3 - uT * 3.4), 4.);
      glow += vec3(.05, .75, .9) * l * (.6 + 1.8 * wave) + vec3(.05, .5, .8) * line(max(g.x, g.y) - .16, .01) * .5;
    } else {
      // ゴールの床は太い同心円と放射線。中ほどは暗くして玉を浮かせる
      vec2 q = p - vec2(30.5, 40.5); float r = length(q), k = floor(r / .9);
      float ring = line(fract(r / .9) - .5, .07), ray = line(abs(fract(atan(q.y, q.x) * 2.546) - .5) - .5, .02 / max(r, .5)) * step(1.8, r);
      vec3 lc = mix(C(255., 190., 60.), C(255., 40., 190.), mod(k, 2.));
      glow += lc * (ring * (.5 + 1.6 * pow(.5 + .5 * sin(r * 2. - uT * 4.), 3.)) * smoothstep(.8, 2.2, r) + ray * .5);
      col = mix(col, C(12., 4., 30.), 1. - smoothstep(.8, 1.8, r));
    }
    glow += vec3(.55, .2, 1.) * line(edge, .012) * .5;
    edge = 1.; hi = 0.; lo = 0.;
  }
  col = mix(col, col * 1.22 + .03, hi * (1. - step(.5, float(zn == 1 || zn == 3 || zn == 4))));
  col *= 1. - .28 * lo * step(float(zn == 1 || zn == 3 || zn == 4), .5);
  col *= 1. - .35 * aa(edge - .018);
  if (N.y < .9985) {
    float y = vD.y * 3.; float iso = aa(abs(fract(y + .5) - .5) / 3. - .022);
    vec3 ic = zn == 5 ? vec3(0.) : zn == 4 ? C(230., 240., 255.) : zn == 1 ? C(16., 96., 156.) : zn == 3 ? C(255., 244., 214.) : C(206., 70., 100.);
    col = mix(col, ic, iso * .7);
    glow += vec3(1., .3, .9) * iso * (zn == 5 ? 1.6 : 0.);
    // 傾きの向きで明暗を強める
    col *= 1. + clamp(N.x + N.z, -.5, .5) * .75;
  }
  diffuseColor.rgb = col;
  if (zn == 4) glow += col * .12;
  glow += vec3(1., .46, .06) * lit(p, uGo) * line(edge - .02, .02) * .5;
`;

// ---- 切り口の壁 ----
const WALL = `
  vec3 N = normalize(vDN); vec2 own = vD.xz - N.xz * .2; int zn = zoneOf(floor(own) + .5);
  float u = abs(N.x) > abs(N.z) ? vD.z : vD.x, y = vD.y; vec3 col;
  if (zn == 0) {
    vec2 g = vec2(u / 1.25, y / 2.2), f = fract(g); vec2 q = vec2((f.x - .5) * 1.25, (f.y - .5) * 2.2);
    col = mix(C(250., 150., 160.), C(255., 214., 196.), step(.5, fract(y / 4.4)));
    float arch = q.y > .15 ? length(vec2(q.x, q.y - .15)) - .34 : max(abs(q.x) - .34, -q.y - .7);
    col = mix(col, C(255., 240., 226.), aa(arch - .09));
    col = mix(col, C(150., 66., 120.), aa(arch));
    col = mix(col, C(255., 190., 150.), aa(arch) * aa(q.y + .42));
    glow += vec3(1., .6, .3) * aa(arch) * step(.62, h1(floor(g))) * .9;
    col = mix(col, C(255., 248., 238.), line(f.y - .02, .03));
  } else if (zn == 1) {
    float fl = cos(u * 12.566); col = C(122., 204., 222.) * (1. + .3 * fl + .1 * sin(u * 12.566));
    float b = fract(y / 2.4);
    col = mix(col, C(236., 253., 255.), aa(abs(b - .5) * 2.4 - .16));
    col = mix(col, C(30., 118., 176.), line(abs(b - .5) * 2.4 - .16, .035));
    float dotd = length(vec2(fract(u * 2.) - .5, (b - .5) * 4.8)) - .2;
    col = mix(col, C(40., 140., 196.), aa(dotd * .5));
  } else if (zn == 2) {
    vec2 g = vec2(u, y) / .5; vec2 c = floor(g); float s = mod(c.x + c.y, 6.);
    col = s < 1. ? C(255., 244., 206.) : s < 3. ? C(255., 188., 38.) : s < 4. ? C(230., 140., 24.) : C(255., 214., 80.);
    vec2 f = fract(g);
    col *= 1. + .25 * aa(min(f.x, 1. - f.y) - .09) - .3 * aa(min(1. - f.x, f.y) - .09);
  } else if (zn == 3) {
    vec2 g = vec2(u / 2., y / 3.), f = fract(g); vec2 q = vec2((f.x - .5) * 2., (f.y - .5) * 3.);
    col = C(232., 104., 42.);
    float d = q.y > 0. ? length(q) : abs(q.x);
    if (d < .86) { float k = floor(d * 6.); col = mod(k, 2.) < .5 ? C(255., 208., 140.) : C(184., 58., 40.); col = mix(col, C(84., 24., 60.), aa(d - .34)); glow += vec3(1., .42, .1) * aa(d - .34) * (.35 + .35 * sin(uT * 1.4 + floor(g.x) * 1.7 + floor(g.y))); }
    col = mix(col, C(255., 236., 190.), line(f.y - .5 + .46, .016));
  } else if (zn == 4) {
    vec2 g = vec2(u / 1.5, y / 1.5), f = fract(g) - .5;
    col = mix(C(40., 46., 128.), C(88., 112., 208.), fract(y * .18 + u * .05));
    float r = length(f) * 1.5;
    col = mix(col, C(188., 214., 255.), line(r - .5, .022));
    col = mix(col, C(140., 180., 250.), aa(r - .2) * .7);
    col += C(120., 150., 220.) * line(fract((u + y) * .66) - .5, .04) * .5;
    glow += vec3(.3, .6, 1.) * aa(r - .08) * (.6 + .6 * sin(uT * 1.7 + h1(floor(g)) * 6.28));
  } else {
    col = C(22., 8., 48.);
    float gx = line(fract(u + .5) - .5, .018), gy = line((fract(y + .5) - .5), .018);
    float run = pow(.5 + .5 * sin(y * 1.1 + uT * 2.6 + floor(u) * 1.9), 8.);
    glow += mix(vec3(.6, .12, 1.), vec3(.1, .8, 1.), step(.5, h1(vec2(floor(u), 3.)))) * (gx * (.35 + 2.6 * run) + gy * .45);
    glow += vec3(.4, .9, 1.) * step(.9, h1(floor(vec2(u, y)))) * aa(max(abs(fract(u) - .5), abs(fract(y) - .5)) - .16) * 1.4;
  }
  // 下へ行くほど夜の色に沈め、上の端は明るい帯にする
  col *= mix(.62, 1., smoothstep(-12., 6., y));
  glow += vec3(1., .46, .06) * lit(vD.xz, uGo) * line(fract(y * .5) - .5, .012) * 1.6;
  diffuseColor.rgb = col;
`;

const floorMat = () => hook(phys({ vertexColors: true, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.12 }), 'grid-floor', null, FLOOR);
const wallMat = () => hook(phys({ roughness: 0.5, side: THREE.DoubleSide }), 'grid-wall', null, WALL);

// ---- 空と時刻 ----
// [玉の x+z, 空の上, 中, 下, 霞, 日の色, 日の強さ, 日の向き, 映り込み, にじみ]
// [玉の x+z, 空の上, 中, 下, 霞, 日の色, 日の強さ, 日の向き, 映り込み, にじみ, 影の青い光, 縁の光]
const DAWN = ['#5a5cb8', '#ff8fae', '#ffd9b4', '#eea6bc', '#ff9048', 4.4, [-8, 14, 30], 0.16, 0.2, 1.15, 0];
const HOURS = [
  [5, ...DAWN],
  [11, ...DAWN],
  [18, '#14558c', '#3fc0c8', '#d8fbe0', '#3f98a8', '#ffe8b0', 3.9, [-26, 22, 8], 0.2, 0.2, 0.75, 1.5, '#4fc8ff', '#0c4a58'],
  [31, '#1c66c4', '#7ccdf0', '#ffe9a0', '#c89c58', '#ffe4a4', 3.7, [26, 30, -6], 0.2, 0.18, 0.8, 1.5, '#6a9cff', '#6a3a80'],
  [46, '#53367e', '#ff7e48', '#ffd486', '#d8784e', '#ffb070', 2.9, [32, 18, 4], 0.5, 0.24, 0, 1.5],
  [56, '#0a0f3c', '#283896', '#8a70cc', '#343c8c', '#a8b8ff', 1.9, [20, 30, 18], 0.45, 0.4, 0, 1.5],
  [66, '#03010c', '#130934', '#40146c', '#1c0a44', '#8a90ff', 1.1, [10, 40, 24], 0.3, 0.55, 0, 1.5],
].map(([s, a, b, c, haze, sun, power, at, env, bloom, fill, rim, sky = '#7c9cff', ground = '#5c48a0']) => ({ shade: [lin(sky), lin(ground)], s, a: lin(a), b: lin(b), c: lin(c), haze: lin(haze), sun: lin(sun), power, at: new THREE.Vector3(...at), env, bloom, fill, rim }));
const now = { s: 6 };
const SKY = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uH: { value: 0 }, uAsp: { value: 1.6 }, uPan: { value: new THREE.Vector2() }, uT };

function skyMesh() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: SKY, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 uA, uB, uC; uniform float uH, uAsp, uT; uniform vec2 uPan; ${LIB}
    void main(){
      vec2 p = vec2(v.x * uAsp, v.y);
      vec3 c = v.y > .6 ? mix(uB, uA, smoothstep(.6, 1.05, v.y)) : mix(uC, uB, smoothstep(.05, .6, v.y));
      // 日と月は輪を重ねた円。時刻が進むと右へ沈み、高く昇り直す
      vec2 sp = vec2(uAsp * mix(.16, .84, clamp(uH / 3.4, 0., 1.)), .8 + .09 * sin(clamp(uH / 3.4, 0., 1.) * 3.14));
      if (uH > 3.4) sp = mix(sp, vec2(uAsp * .8, .84), clamp(uH - 3.4, 0., 1.));
      float r = length(p - sp), night = smoothstep(3.3, 4.6, uH);
      vec3 sc = mix(vec3(1.5, 1.25, .95), vec3(.75, .85, 1.5), night);
      float stripes = step(.012, abs(fract((p.y - sp.y) * 16. - uT * .12) - .5) * .08 + step(sp.y, p.y));
      // 夜明けは輪の中の日があるので、空の日は時刻が進んでから出す
      float up = smoothstep(.1, .8, uH);
      c = mix(c, sc, aa(r - .11) * stripes * up);
      for (int i = 1; i < 6; i++) { float fi = float(i); c += sc * line(r - .11 - fi * .052 - .006 * sin(uT * .5 + fi), .0016) * (.34 - fi * .05) * up; }
      c += sc * exp(-r * 6.) * .22 * up;
      // 星
      vec2 sg = p * 34. + uPan * 3.; float sh = h1(floor(sg));
      c += vec3(.8, .85, 1.) * night * step(.9, sh) * aa(length(fract(sg) - .5) - .06 - .1 * step(.985, sh)) * (.6 + .6 * sin(uT * 2. + sh * 60.));
      // 光の帯
      for (int i = 0; i < 3; i++) { float fi = float(i), y = .66 + fi * .09 + .06 * sin(p.x * 3. + uT * .22 + fi * 2.) + .03 * sin(p.x * 7.3 - uT * .31);
        c += mix(vec3(.1, .9, .8), vec3(.7, .15, 1.), fi * .5) * night * exp(-pow((v.y - y) * 24., 2.)) * (.18 + .12 * sin(p.x * 40. + uT + fi)); }
      // 遠くの三角の山。手前ほど濃く、光の当たる面を分ける
      for (int i = 0; i < 4; i++) { float fi = float(i), w = .34 - fi * .045, x = p.x + uPan.x * (.1 + fi * .09) + fi * .37, id = floor(x / w), f = fract(x / w) - .5;
        float top = .62 - fi * .15 + uPan.y * (.02 + fi * .02) + h1(vec2(id, fi)) * .13;
        float d = v.y - (top - abs(f) * w * (1.4 + h1(vec2(fi, id))));
        float ins = aa(d);
        vec3 m = mix(mix(uB, uA, .25 + fi * .22), uC, .12) * (f < 0. ? 1.14 : .82);
        c = mix(c, m, ins * (.5 + fi * .12));
        c += uC * line(d, .0012) * .5 * (1. - night) + vec3(.6, .3, 1.) * line(d, .0018) * night * .9;
        c = mix(c, uC, ins * smoothstep(top - .1, top - .34, v.y) * .5);
      }
      gl_FragColor = vec4(c, 1.);
    }`,
  }));
  m.frustumCulled = false; m.renderOrder = -100; m.userData.fx = true; return m;
}

function mood(t, w, env) {
  const { sun, fill, rim, haze, bloom, scene, camera, dt } = env, b = w.ball, s = b.x + b.z;
  now.s = Math.abs(s - now.s) > 12 ? s : now.s + (s - now.s) * Math.min(1, dt * 2.5);
  let i = 0; while (i < HOURS.length - 2 && now.s > HOURS[i + 1].s) i++;
  const A = HOURS[i], B = HOURS[i + 1], k = THREE.MathUtils.smoothstep(now.s, A.s, B.s);
  SKY.uA.value.copy(A.a).lerp(B.a, k); SKY.uB.value.copy(A.b).lerp(B.b, k); SKY.uC.value.copy(A.c).lerp(B.c, k);
  SKY.uH.value = Math.max(0, i + k - 1); SKY.uAsp.value = camera.aspect; SKY.uPan.value.set((b.x - b.z) * 0.02, (b.x + b.z) * 0.006 - b.y * 0.012);
  haze.color.copy(A.haze).lerp(B.haze, k); sun.color.copy(A.sun).lerp(B.sun, k); sun.intensity = A.power + (B.power - A.power) * k;
  sun.position.copy(A.at).lerp(B.at, k); scene.environmentIntensity = A.env + (B.env - A.env) * k; bloom.strength = A.bloom + (B.bloom - A.bloom) * k;
  // 1984年風の表示には影の光を足さない
  fill.color.copy(A.shade[0]).lerp(B.shade[0], k); fill.groundColor.copy(A.shade[1]).lerp(B.shade[1], k); fill.intensity = scene.fog ? A.fill + (B.fill - A.fill) * k : 0; rim.intensity = A.rim + (B.rim - A.rim) * k;
}

// ---- 小物の道具 ----
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function instanced(geo, mat, list, cast = true) {
  const im = new THREE.InstancedMesh(geo, mat, list.length), col = new THREE.Color();
  list.forEach((o, i) => {
    Q.setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0])));
    im.setMatrixAt(i, M4.compose(P3.set(...o.p), Q, S3.set(...(o.s || [1, 1, 1]))));
    if (o.c) im.setColorAt(i, col.set(o.c));
  });
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; return im;
}
const glowMat = (color, k = 2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(color), emissiveIntensity: k });

// 谷を埋める柱。縁の線と、上の面の枠を描く
function pillarMat(key, glow, edge) {
  return hook(phys({ roughness: 0.42, clearcoat: 0.4 }), `grid-pillar-${key}-${glow}-${edge}`,
    'vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vD = position * sc; vDN = normal; vHalf = sc.xz * .5; vW = instanceMatrix[3].xz;',
    `vec3 N = normalize(vDN); float dy = -vD.y; vec3 base = diffuseColor.rgb, lc = ${edge}; float on = lit(vW, uGo);
     if (N.y > .5) {
       vec2 q = abs(vD.xz) / vHalf; float m = ${key === 'round' || key === 'hex' ? 'length(q)' : 'max(q.x, q.y)'};
       base = mix(base, base * 1.5 + .06, aa(m - .72)); base = mix(base, diffuseColor.rgb * .7, aa(m - .46)); base = mix(base, lc, aa(m - .2));
       base = mix(base, lc, aa(.9 - m));
       glow += lc * (aa(.9 - m) + aa(m - .2)) * ${glow.toFixed(2)} + vec3(1., .46, .06) * on * aa(m - .72) * .7;
     } else {
       float b = line(dy - .22, .05) + line(dy - .52, .025);
       ${key === 'box' ? 'float u = abs(N.x) > abs(N.z) ? vD.z : vD.x, h = abs(N.x) > abs(N.z) ? vHalf.y : vHalf.x; b += line(abs(u) - h + .08, .03); base *= 1. - .22 * line(fract(dy * .8) - .5, .06);' : 'base *= 1. - .16 * line(fract(dy * .7) - .5, .08);'}
       lc = mix(lc, C(255., 176., 40.), on * .7); base = mix(base, lc, clamp(b, 0., 1.)); glow += lc * clamp(b, 0., 1.) * ${glow.toFixed(2)} * (1. - .3 * on);
       base *= mix(vec3(1.), ${key === 'round' ? 'C(70., 130., 170.)' : 'C(150., 100., 190.)'}, smoothstep(.5, 8., dy));
     }
     diffuseColor.rgb = base;`);
}
function pillarHook(m) {
  const f = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { f(s); s.vertexShader = s.vertexShader.replace('varying vec3 vD, vDN;', 'varying vec3 vD, vDN; varying vec2 vHalf, vW;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vD, vDN;', 'varying vec3 vD, vDN; varying vec2 vHalf, vW;'); };
  return m;
}

function valley(kit, cells) {
  const { group } = kit, r = rng(91);
  // 道より手前に立つ柱は、視線（1, .98, 1）を横切らない高さに抑える
  const cap = (x, z) => {
    let top = 1e9, near = 1e9, h = 0;
    for (const c of cells) {
      const dx = x - c.x - 0.5, dz = z - c.z - 0.5, d = Math.hypot(dx, dz);
      if (d < near) { near = d; h = c.h[0]; }
      const along = (dx + dz) / 2, off = Math.abs(dx - dz) / Math.SQRT2;
      if (along > -1 && off < 2.6) top = Math.min(top, Math.min(...c.h) + 0.98 * Math.max(0, along - 1.2) - 1.6);
    }
    return { top, near, h };
  };
  const COL = [['#ff9db4', '#ffd0c4', '#f47c9e', '#fff0e6'], ['#1f9fb4', '#c8f4ee', '#0f6f94', '#5fd0b4'], ['#ffc22c', '#1c8ca8', '#ee8a14', '#fff0c0'], ['#ff8a3c', '#ffc27a', '#d8502c', '#ffe2b0'], [], ['#231050', '#2e1466', '#180a3a', '#281058']];
  const lists = [[], [], [], [], [], []], extra = [];
  for (let gx = -14; gx <= 48; gx += 1.9) for (let gz = -12; gz <= 58; gz += 1.9) {
    const x = gx + (r() - 0.5) * 0.2, z = gz + (r() - 0.5) * 0.2, { top, near, h } = cap(x, z);
    if (near < 1.9 || near > 17) continue;
    // 滝と湖の場所は空ける
    if (x > 2.5 && x < 12.4 && z > 14.6 && z < 29) continue;
    const zn = zoneOf(x, z);
    if (zn === 4 || (x > 23 && z > 6 && z < 33 && zn !== 0)) continue;
    let y = Math.min(top, h - 2.4 - r() * 5.5 - (near < 3.5 ? 1 : 0)) - (zn === 0 ? Math.max(0, -x - z) * 0.45 : 0);
    // 奥には高い柱を混ぜて、谷の深さと形を見せる
    if (r() < 0.14 && near > 4.5 && x + z > -2) y = Math.min(top, h + 0.5 + r() * 3);
    if (y < GROUND + 1.5) continue;
    const w = zn === 5 ? 1.25 : 1.3 + r() * 0.4;
    lists[zn].push({ p: [x, y, z], s: [w, y - GROUND, w], c: COL[zn][Math.floor(r() * 4)] });
    if (r() < 0.2 && zn < 4) extra.push({ zn, p: [x, y, z], w, k: r() });
  }
  const unit = (g) => g.translate(0, -0.5, 0);
  const geos = [unit(new THREE.BoxGeometry(1, 1, 1)), unit(new THREE.CylinderGeometry(0.5, 0.5, 1, 28)), unit(new THREE.BoxGeometry(1, 1, 1)), unit(new THREE.CylinderGeometry(0.55, 0.55, 1, 6)), null, unit(new THREE.BoxGeometry(1, 1, 1))];
  const mats = [pillarHook(pillarMat('box', 0.05, 'C(255., 246., 236.)')), pillarHook(pillarMat('round', 0.05, 'C(236., 253., 255.)')), pillarHook(pillarMat('box', 0.06, 'C(255., 250., 220.)')), pillarHook(pillarMat('hex', 0.25, 'C(255., 224., 160.)')), null, pillarHook(pillarMat('box', 2.2, 'C(150., 90., 255.)'))];
  kit.nightTops = lists[5].map((o) => o.p);
  lists.forEach((l, i) => { if (l.length && geos[i]) group.add(instanced(geos[i], mats[i], l)); });
  // 柱の上の立体
  const caps = [new THREE.ConeGeometry(0.62, 0.7, 4).rotateY(Math.PI / 4).translate(0, 0.35, 0), new THREE.SphereGeometry(0.42, 24, 16).translate(0, 0.42, 0), new THREE.OctahedronGeometry(0.46).translate(0, 0.62, 0), new THREE.TorusGeometry(0.42, 0.13, 10, 32).translate(0, 0.55, 0)];
  const capM = [phys({ color: '#ff6f96', roughness: 0.3, clearcoat: 1 }), phys({ color: '#2fb0d8', roughness: 0.08, metalness: 0.4, clearcoat: 1 }), phys({ color: '#ffd238', roughness: 0.15, metalness: 0.8 }), phys({ color: '#ff5c2a', roughness: 0.25, clearcoat: 1 })];
  caps.forEach((g, i) => { const l = extra.filter((e) => e.zn === i).map((e) => ({ p: e.p, s: [e.w * 0.62, e.w * 0.62, e.w * 0.62], r: [0, i === 3 ? e.k * 3 : 0, 0] })); if (l.length) group.add(instanced(g, capM[i], l)); });
}

// ---- 道の縁 ----
function trims(kit) {
  const by = [[], [], [], [], [], []];
  for (const w of kit.lv.walls) {
    if (!w.open && w.a[1] - w.a2[1] < 0.05) continue;
    const a = new THREE.Vector3(...w.a), d = new THREE.Vector3(...w.b).sub(a), len = d.length();
    const zn = zoneOf(w.cell.x + 0.5, w.cell.z + 0.5), mid = a.addScaledVector(d, 0.5);
    Q.setFromUnitVectors(UP, d.normalize());
    by[zn].push(M4.compose(P3.set(mid.x, mid.y - 0.015, mid.z), Q, S3.set(1, len + 0.05, 1)).clone());
    by[zn].push(M4.compose(P3.set(mid.x, mid.y - 0.3, mid.z), Q, S3.set(0.6, len + 0.03, 0.6)).clone());
  }
  const col = ['#fff1ea', '#e8fdff', '#fff6c8', '#ffe0a8', '#9fd8ff', '#56e8ff'], k = [0.25, 0.25, 0.3, 0.6, 1.6, 2.6];
  by.forEach((l, i) => {
    if (!l.length) return;
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), new THREE.MeshStandardMaterial({ color: lin(col[i]), roughness: 0.3, emissive: lin(col[i]), emissiveIntensity: k[i] }), l.length);
    l.forEach((m, j) => im.setMatrixAt(j, m)); im.userData.modern = true; kit.group.add(im);
  });
}

function rails(list) {
  const g = new THREE.Group(), by = {};
  for (const q of list) (by[zoneOf(q.c[0] + 0.01, q.c[2] + 0.01)] ||= []).push(q);
  const v = (a) => new THREE.Vector3(...a), col = ['#ff86a8', '#2fb6dc', '#ffb81e', '#ff6a2a', '#8c9cff', '#30208c'];
  for (const [zn, l] of Object.entries(by)) {
    const m = phys({ color: col[zn], roughness: 0.16, clearcoat: 1, emissive: lin(col[zn]), emissiveIntensity: zn > 3 ? 0.6 : 0.06 });
    const bar = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), m, l.length), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 14), m, l.length), knob = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.17), m, l.length);
    l.forEach((q, i) => {
      bar.setMatrixAt(i, new THREE.Matrix4().makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(q.e[1]), v(q.w).multiplyScalar(q.e[2])).setPosition(v(q.c)));
      const top = v(q.c).addScaledVector(v(q.v), q.e[1]);
      cap.setMatrixAt(i, M4.compose(top, Q.setFromUnitVectors(UP, v(q.u)), S3.set(1, q.e[0] * 2, 1)));
      knob.setMatrixAt(i, M4.compose(top.addScaledVector(v(q.u), q.e[0]).add(P3.set(0, 0.12, 0)), Q.identity(), S3.set(1, 1.4, 1)));
    });
    for (const o of [bar, cap, knob]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); }
  }
  return g;
}

// ---- 夜明け：高台の奥の大きな輪の門 ----
function dawn(kit) {
  const { group, anim } = kit, pink = phys({ color: '#ff8fae', roughness: 0.2, clearcoat: 1 }), cream = phys({ color: '#fff0e4', roughness: 0.35 }), gold = phys({ color: '#ffc46a', metalness: 1, roughness: 0.2 });
  const c = new THREE.Group(); c.position.set(-4.5, 17.2, -3.5); c.rotation.y = Math.PI / 4; group.add(c);
  [[4.3, 0.3, cream], [3.5, 0.2, pink], [2.8, 0.13, gold], [2.1, 0.22, cream]].forEach(([R, t, m], i) => {
    const o = shade(new THREE.Mesh(new THREE.TorusGeometry(R, t, 14, 90), m)); o.position.z = -i * 0.35; c.add(o);
    o.userData.spin = i;
    const bead = shade(new THREE.Mesh(new THREE.OctahedronGeometry(t * 2), gold)); o.add(bead);
    anim.push((time) => { const a = time * (0.25 + i * 0.12) * (i % 2 ? -1 : 1) + i * 2; bead.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); bead.rotation.y = time; });
  });
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1.75, 64), new THREE.ShaderMaterial({
    fog: false, uniforms: { uT },
    vertexShader: 'varying vec2 v; void main(){ v = position.xy / 1.75; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float uT; ${LIB}
      void main(){ if (v.y < 0. && fract(v.y * 5. - uT * .12) < -v.y * .55) discard;
        gl_FragColor = vec4(mix(vec3(1.5, .35, .28), vec3(1.8, 1.25, .55), v.y * .5 + .5), 1.); }`,
  })); disk.position.z = -1.6; disk.userData.fx = true; c.add(disk);
  // 段になった塔
  for (const [x, z, y, m] of [[-3, 6, 17, pink], [7, -3, 16, cream], [-5, 10.5, 15.5, cream], [10, 3, 11.5, pink]]) for (let i = 0; i < 5; i++) {
    const w = 2.2 - i * 0.4, o = shade(new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, w), i % 2 ? cream : m)); o.position.set(x, y - 1.4 + i * 0.55, z); group.add(o);
    if (i === 4) { const top = shade(new THREE.Mesh(new THREE.OctahedronGeometry(0.42), gold)); top.position.set(x, y + 1.6, z); group.add(top); anim.push((t) => { top.rotation.y = t + x; top.position.y = y + 1.6 + Math.sin(t * 1.3 + x) * 0.18; }); }
  }
}

// ---- 浮かぶ立体 ----
function floaters(kit) {
  const { group, anim, lv } = kit, r = rng(17), cells = [...lv.cells.values()];
  const geos = [new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.OctahedronGeometry(0.45), new THREE.TorusGeometry(0.4, 0.11, 10, 30), new THREE.TetrahedronGeometry(0.5)];
  const sets = geos.map(() => []);
  for (const c of cells) {
    if (r() > 0.5) continue;
    // 道の奥側だけに浮かべる
    const d = 3 + r() * 5, side = r() < 0.5, x = c.x - (side ? d : r() * 2), z = c.z - (side ? r() * 2 : d), y = c.h[0] - 1.5 + r() * 3.5;
    if (cells.some((q) => Math.hypot(q.x - x, q.z - z) < 2.2) || (x > 17 && x < 27 && z > 9 && z < 19)) continue;
    const zn = zoneOf(c.x + 0.5, c.z + 0.5);
    sets[Math.floor(r() * 4)].push({ x, y, z, a: r() * 7, s: 0.55 + r() * 0.8, c: [ACCENT[zn], ACCENT[zn], '#ffffff'][Math.floor(r() * 3)], glow: zn >= 4 });
  }
  for (const night of [false, true]) geos.forEach((g, k) => {
    const l = sets[k].filter((o) => o.glow === night);
    if (!l.length) return;
    const m = phys({ roughness: 0.15, clearcoat: 1, metalness: 0.2 });
    if (night) hook(m, 'grid-float', null, 'glow += diffuseColor.rgb * 1.3;');
    const im = instanced(g, m, l.map((o) => ({ p: [o.x, o.y, o.z], c: o.c })));
    group.add(im);
    anim.push((t) => { l.forEach((o, i) => { Q.setFromEuler(E.set(t * 0.3 + o.a, t * 0.45 + o.a, 0)); im.setMatrixAt(i, M4.compose(P3.set(o.x, o.y + Math.sin(t * 0.8 + o.a) * 0.3, o.z), Q, S3.setScalar(o.s))); }); im.instanceMatrix.needsUpdate = true; });
  });
}
const E = new THREE.Euler();

// ---- 円柱の森：奥にそびえる柱と、柱をめぐる輪 ----
function columns(kit) {
  const { group, anim } = kit, r = rng(5), body = [], disc = [], ring = [], orb = [];
  const spots = [[-2.6, 9, 17.4], [-3.2, 13.4, 18], [-5.5, 17, 16.5], [-1.6, 17.6, 13], [1.8, 17.2, 11], [-4, 21, 12], [3.4, 7.6, 15.6], [6.4, 7.4, 14.8], [8.8, 6.6, 15.6], [8.2, 9.2, 12.2], [11, 4, 14], [-7, 12, 19], [-6.5, 7, 16]];
  spots.forEach(([x, z, y], i) => {
    const w = 0.55 + r() * 0.35;
    body.push({ p: [x, (y + GROUND) / 2, z], s: [w, y - GROUND, w], c: ['#9be2ee', '#e4fbfd', '#4cbcdc'][i % 3] });
    for (let k = 0; k < 3; k++) disc.push({ p: [x, y - k * 0.42, z], s: [w * (1.5 - k * 0.22), 0.16, w * (1.5 - k * 0.22)], c: k === 1 ? '#1f88bc' : '#ffffff' });
    if (i % 2 === 0) ring.push([x, y - 2 - r() * 2, z, w * 1.6, r() * 7]);
    else orb.push([x, y + 0.75, z, w * 0.7, r() * 7]);
  });
  const stripe = hook(phys({ roughness: 0.3, clearcoat: 0.8 }), 'grid-column', 'vD = position * vec3(1., length(instanceMatrix[1].xyz), 1.); vDN = normal;',
    'float a = atan(vD.z, vD.x); diffuseColor.rgb *= 1. + .28 * cos(a * 12.); float b = line(fract(vD.y * .45 + a * .159) - .5, .07); diffuseColor.rgb = mix(diffuseColor.rgb, C(255., 255., 255.), b);');
  group.add(instanced(new THREE.CylinderGeometry(1, 1, 1, 48), stripe, body), instanced(new THREE.CylinderGeometry(1, 1, 1, 48), phys({ roughness: 0.2, clearcoat: 1 }), disc));
  const rm = phys({ color: '#ffffff', metalness: 0.9, roughness: 0.12 }), om = phys({ color: '#56d4f4', roughness: 0.05, metalness: 0.3, clearcoat: 1, iridescence: 1 });
  for (const [x, y, z, R, a] of ring) { const o = shade(new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 10, 48), rm)); o.position.set(x, y, z); group.add(o); anim.push((t) => { o.position.y = y + Math.sin(t * 0.7 + a) * 0.8; o.rotation.set(Math.PI / 2 + Math.sin(t + a) * 0.18, Math.cos(t * 0.8 + a) * 0.18, 0); }); }
  for (const [x, y, z, R, a] of orb) { const o = shade(new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), om)); o.position.set(x, y, z); group.add(o); anim.push((t) => { o.position.y = y + Math.sin(t * 1.2 + a) * 0.25; }); }
}

// ---- 階段の滝 ----
function cascade(kit) {
  const { group, anim } = kit;
  const stone = hook(phys({ roughness: 0.4, clearcoat: 0.5 }), 'grid-cascade', 'vD = (instanceMatrix * vec4(position, 1.)).xyz; vDN = normal;',
    `vec3 N = normalize(vDN); if (N.y > .5) { vec2 f = fract(vD.xz); diffuseColor.rgb = mix(diffuseColor.rgb, C(255., 196., 50.), step(.5, fract((vD.x + vD.z) * .5)) * .55); diffuseColor.rgb *= 1. - .25 * aa(min(f.x, f.y) - .05); }
     else { float u = abs(N.x) > abs(N.z) ? vD.z : vD.x; diffuseColor.rgb *= 1. - .2 * line(fract(u * 1.5) - .5, .08); diffuseColor.rgb = mix(diffuseColor.rgb, C(230., 140., 20.), line(fract(vD.y * 1.1) - .5, .06)); }`);
  const water = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT },
    vertexShader: 'varying vec2 v; varying vec3 n; void main(){ v = uv; vec4 p = vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * p; n = normal; }',
    fragmentShader: `varying vec2 v; uniform float uT; ${LIB}
      void main(){ float x = v.x * 26., s = h1(vec2(floor(x), 1.)), flow = fract(v.y * 1.6 + uT * (1.1 + s * .7) + s);
        float streak = smoothstep(.5, 1., flow) * (1. - smoothstep(.2, .5, abs(fract(x) - .5)));
        float edge = smoothstep(0., .06, v.x) * smoothstep(1., .94, v.x);
        vec3 c = mix(vec3(.16, .62, .92), vec3(1.4, 1.55, 1.6), streak + aa(v.y - .06) * .7);
        gl_FragColor = vec4(c, (.62 + .34 * streak) * edge); }`,
  });
  const blocks = [], sheets = [], foam = [];
  const plane = (w, h, x, y, z, flat) => { const g = new THREE.PlaneGeometry(w, h); if (flat) g.rotateX(-Math.PI / 2); g.translate(x, y, z); return g; };
  const N = 9, D = 1.45;
  for (let i = 0; i < N; i++) {
    const y = 11.2 - i * 0.95, z = 15.2 + i * D;
    blocks.push({ p: [7.4, (y + GROUND) / 2, z + D / 2], s: [7.6, y - GROUND, D], c: i % 2 ? '#fff6d0' : '#ffe488' });
    // 両わきの段の縁
    for (const x of [3.25, 11.55]) blocks.push({ p: [x, (y + 0.45 + GROUND) / 2, z + D / 2], s: [0.7, y + 0.45 - GROUND, D], c: '#ffffff' });
    const w = 3.6 + (i % 3) * 0.7, x = 7.6 + Math.sin(i * 1.7) * 0.9;
    sheets.push(plane(w, D, x, y + 0.02, z + D / 2, true), plane(w, 0.98, x, y - 0.45, z + D + 0.03));
    for (let k = 0; k < 6; k++) foam.push([x - w / 2 + (k + 0.5) * w / 6, y - 0.93, z + D + 0.2 + (k % 2) * 0.16, k * 0.37 + i]);
  }
  sheets.push(plane(3.6, 5, 7.6, 11.23, 12.8, true));
  group.add(instanced(new THREE.BoxGeometry(1, 1, 1), stone, blocks));
  const wm = new THREE.Mesh(mergeGeometries(sheets), water); wm.userData.fx = true; wm.renderOrder = 2; group.add(wm);
  const fm = instanced(new THREE.SphereGeometry(0.16, 10, 8), phys({ color: '#ffffff', roughness: 0.3, emissive: lin('#bfefff'), emissiveIntensity: 0.55 }), foam.map((f) => ({ p: f.slice(0, 3) })), false);
  group.add(fm);
  anim.push((t) => { foam.forEach(([x, y, z, a], i) => { const k = (t * 1.3 + a) % 1; fm.setMatrixAt(i, M4.compose(P3.set(x, y + k * 0.45, z + k * 0.2), Q.identity(), S3.setScalar(1.1 * (1 - k)))); }); fm.instanceMatrix.needsUpdate = true; });
  // 滝の上の源。三重の輪から水が湧く
  const gold = phys({ color: '#ffc22a', metalness: 0.9, roughness: 0.18 });
  [1.9, 1.35, 0.8].forEach((R, i) => { const o = shade(new THREE.Mesh(new THREE.TorusGeometry(R, 0.11, 10, 64), gold)); o.position.set(7.6, 13.2 + i * 0.3, 14.2); group.add(o); anim.push((t) => { o.rotation.set(Math.PI / 2 + Math.sin(t * 0.6 + i * 2) * 0.25, Math.cos(t * 0.5 + i) * 0.3, 0); }); });
}

// ---- だまし絵の門：つながるはずのない三角形と、そこを回り続ける光 ----
const ISO = (x, y, z) => [(x - z) * 0.866, -y + (x + z) * 0.5];
const PEN = 6;
function penrosePath(k) { const s = ((k % (3 * PEN)) + 3 * PEN) % (3 * PEN); return s <= PEN ? [s, 0, 0] : s <= 2 * PEN ? [PEN, s - PEN, 0] : [PEN, PEN, s - 2 * PEN]; }
function hull(pts) {
  const a = [...pts].sort((p, q) => p.x - q.x || p.y - q.y), turn = (o, p, q) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); };
  return [...half(a), ...half([...a].reverse())];
}
function penrose(kit) {
  const S = 1024, U = 92, OX = 193, OY = 512;
  const at = (x, y, z) => { const [a, b] = ISO(x, y, z); return [OX + a * U, OY + b * U]; };
  const FACE = [
    [[[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], '#ffe6b4'], // 上
    [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], '#ff8a34'], // 左手前
    [[[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], '#c23c34'], // 右手前
  ];
  const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); };
  const cube = (g, [cx, cy, cz]) => { for (const [v, col] of FACE) { path(g, v.map(([x, y, z]) => at(cx + x - 0.5, cy + y - 0.5, cz + z - 0.5))); g.fillStyle = g.strokeStyle = col; g.lineWidth = 2.5; g.fill(); g.stroke(); } };
  const hex = (c) => [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]].map(([x, y, z]) => at(c[0] + x - 0.5, c[1] + y - 0.5, c[2] + z - 0.5));
  const t = canvasTex(S, (g) => {
    g.clearRect(0, 0, S, S);
    for (let k = 0; k < 3 * PEN; k++) cube(g, penrosePath(k));
    g.save(); g.beginPath(); g.rect(0, 0, S, S); hex(penrosePath(1)).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.clip('evenodd'); cube(g, penrosePath(0)); g.restore();
  });
  const size = 7.6, scale = size / S, holder = new THREE.Group();
  const dir = new THREE.Vector3(1, 0.98, 1).normalize();
  holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), UP));
  holder.userData.modern = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, color: new THREE.Color(0.82, 0.82, 0.82) }));
  face.userData.fx = true; holder.add(face);
  // AO は fx の板を知らず、後ろの柱の影が絵に乗る。色を書かない同じ外形の板を AO にだけ見せる
  const pts = Array.from({ length: 3 }, (_, i) => hex(penrosePath(i * PEN))).flat().map(([x, y]) => new THREE.Vector2(x * scale - size / 2, size / 2 - y * scale));
  holder.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(hull(pts))), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })));
  const lamps = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2 - (i % 3) * 0.05), glowMat(i % 3 ? '#ffd66a' : '#ffffff', 2.4)); m.userData.fx = true; holder.add(m); lamps.push(m);
  }
  kit.group.add(holder);
  const REF = [22.4, 8, 23.5], OFF = [4.6, 3.4, -1.6], step = THREE.MathUtils.smoothstep;
  kit.anim.push((time, w) => {
    const b = w.ball, k = step(b.x, 13.5, 17) * (1 - step(b.x, 29, 32)) * step(b.z, 17, 20.5) * (1 - step(b.z, 28, 31));
    // 縦長の画面は横が狭いので、門を小さくして玉の上へ寄せる
    const tall = SKY.uAsp.value < 1, O = tall ? [-1.4, 4.5, -3.1] : OFF;
    holder.visible = k > 0.01; holder.scale.setScalar(k * (tall ? 0.62 : 1));
    const x = THREE.MathUtils.clamp(b.x, 17.5, 28), y = THREE.MathUtils.clamp(b.y, 6, 10);
    holder.position.set(REF[0] + O[0] + (x - REF[0]) * 0.9, REF[1] + O[1] + (y - REF[1]) * 0.9, REF[2] + O[2] + (b.z - REF[2]) * 0.9 * k);
    lamps.forEach((m, i) => {
      const s = time * 1.4 + Math.floor(i / 3) * PEN - (i % 3) * 0.42, a = Math.floor(s), f = s - a, p = penrosePath(a), q = penrosePath(a + 1);
      const q2 = a % (3 * PEN) === 3 * PEN - 1 ? [PEN, PEN, PEN] : q;
      const [px, py] = at(p[0] + (q2[0] - p[0]) * f, p[1] + (q2[1] - p[1]) * f + 0.5, p[2] + (q2[2] - p[2]) * f);
      m.position.set((px - S / 2) * scale, (S / 2 - py) * scale, 0.1); m.rotation.set(time * 2, time * 3 + i, 0);
    });
  });
}

function gates(kit) {
  const { group, anim } = kit, orange = phys({ color: '#ff7a2e', roughness: 0.25, clearcoat: 1 }), cream = phys({ color: '#ffe4b8', roughness: 0.4 }), red = phys({ color: '#c8412e', roughness: 0.3, clearcoat: 0.8 });
  const bar = (m, w, h, d, x, y, z) => { const o = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(x, y, z); group.add(o); return o; };
  // 道の奥に並ぶアーチ
  [[19.3, 10.2, 1.25]].forEach(([x, y, R], i) => {
    const z = 19.4 - i * 0.2;
    for (const s of [-1, 1]) { bar(i % 2 ? cream : orange, 0.55, y - GROUND, 0.55, x + s * R, (y + GROUND) / 2, z); bar(cream, 0.8, 0.22, 0.8, x + s * R, y, z); }
    for (const [k, m, t] of [[1, orange, 0.28], [0.68, cream, 0.14]]) { const o = shade(new THREE.Mesh(new THREE.TorusGeometry(R * k, t, 10, 48, Math.PI), m)); o.position.set(x, y + 0.1, z); group.add(o); }
    const jewel = shade(new THREE.Mesh(new THREE.OctahedronGeometry(0.34), glowMat('#ffb040', 1.6))); group.add(jewel); anim.push((t) => { jewel.position.set(x, y + 0.45 + Math.sin(t * 1.5 + i) * 0.14, z); jewel.rotation.y = t * 1.4; });
  });
  // 手前の下に、段々の回廊
  for (let i = 0; i < 9; i++) { const x = 17 + i * 1.3, y = 4.4 - i * 0.32; bar(i % 2 ? red : orange, 1.25, 0.4, 2.2, x, y, 29.5); bar(cream, 0.3, y - GROUND, 0.3, x, (y + GROUND) / 2 - 0.2, 30.2); }
}

// ---- ガラスの橋と球の湖 ----
function lake(kit) {
  const { group, anim } = kit, r = rng(23), WY = 1;
  const wm = new THREE.ShaderMaterial({
    uniforms: { uT }, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; uniform float uT; ${LIB}
      void main(){ vec2 q = p.xz; vec3 c = mix(vec3(.01, .03, .16), vec3(.03, .22, .5), .5 + .5 * sin(q.x * .23 + q.y * .17));
        for (int i = 0; i < 4; i++) { float fi = float(i); vec2 o = vec2(27. + fi * 4.3 + 2. * sin(fi * 2.), 12. + fi * 7.1 - 4. * cos(fi)); float d = length(q - o), k = fract(d * .55 - uT * .22 + fi * .3);
          c += vec3(.16, .42, 1.) * smoothstep(.14, 0., abs(k - .5)) * exp(-d * .12) * 1.6; }
        float gl = smoothstep(.93, 1., sin(q.x * 2.3 + uT) * sin(q.y * 2.9 - uT * .8 + sin(q.x)));
        c += vec3(.6, .8, 1.4) * gl * .5;
        float moon = length((q - vec2(33., 13.)) * vec2(1., 1.)); c += vec3(.9, .85, 1.1) * exp(-moon * .5) * (.5 + .2 * sin(q.y * 7. + uT * 2.));
        // 月の道。右下の水面に光の帯が揺れる
        float path = exp(-pow((q.x - q.y - 17.) * .28, 2.)) * smoothstep(.3, 1., sin((q.x + q.y) * 3.6 + sin(q.x * 1.7 - uT) * 2. - uT * 2.));
        c += vec3(1.1, .75, .45) * path * .7;
        float edge = smoothstep(17., 11., max(abs(q.x - 35.), abs(q.y - 19.)));
        gl_FragColor = vec4(c, 1.); if (edge < h1(floor(q * 3.))) discard; }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(34, 34, 1, 1).rotateX(-Math.PI / 2).translate(35, WY, 19), wm); water.userData.fx = true; group.add(water);
  const pearl = phys({ color: '#c6d2ff', roughness: 0.04, metalness: 0.75, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.7 }), lamp = phys({ color: '#a8c8ff', roughness: 0.1, emissive: lin('#5a7cff'), emissiveIntensity: 1.5 });
  const balls = [[37, 21, 1.3, 1.9], [40, 27, 0.8, 0.9], [25, 13, 1.5, 3.2], [31, 12, 2.2, 3.6], [38, 14, 1, 2.2], [42, 19, 0.7, 1.4], [23.5, 30.5, 0.9, 1.5], [37, 31, 0.6, 0.7], [27, 16.5, 0.6, 1], [44, 25, 1.2, 1.7], [35, 8, 1.1, 2.4], [25.5, 31, 0.55, 0.9], [36, 20.5, 1.4, 4.4], [37.6, 24.6, 1.1, 2.8], [34.2, 17, 0.8, 4.8], [39, 22, 0.7, 4.6], [36.5, 27.5, 0.6, 2.4]];
  balls.forEach(([x, z, R, h], i) => {
    const o = shade(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 26), i % 3 === 2 ? lamp : pearl)), ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.35, 0.035, 6, 60).rotateX(Math.PI / 2), glowMat('#7aa8ff', 1.6));
    ring.position.set(x, WY + 0.04, z); ring.userData.fx = true; group.add(o, ring);
    anim.push((t) => { o.position.set(x, WY + h + Math.sin(t * 0.8 + i) * 0.35, z); ring.scale.setScalar(1 + 0.2 * Math.sin(t * 0.8 + i + 1.6)); });
  });
  // 球をつなぐ透ける橋
  const glass = phys({ color: '#bcd4ff', roughness: 0.03, transparent: true, opacity: 0.34, clearcoat: 1, emissive: lin('#4064d8'), emissiveIntensity: 0.35, depthWrite: false }), rim = glowMat('#bfe4ff', 1.5);
  for (const [a, b, up] of [[[25, 2.4, 13], [31, 2.8, 12], 1.4], [[31, 2.8, 12], [38, 1.4, 14], 1.6], [[38, 1.4, 14], [37, 1.1, 21], 1.3], [[37, 1.1, 21], [40, 0.2, 27], 1.2], [[37, 1.1, 21], [44, 0.9, 25], 1.5]]) {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + up, (a[2] + b[2]) / 2), new THREE.Vector3(...b));
    const n = new THREE.Vector3(b[2] - a[2], 0, a[0] - b[0]).setLength(0.55);
    const deck = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.5, 4, false), glass); deck.scale.y = 1; deck.userData.fx = true; deck.renderOrder = 2; group.add(deck);
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 6, false), rim); o.position.copy(n).multiplyScalar(s); o.position.y = 0.3; group.add(o); }
  }
  // 湖から昇る光の粒
  const bits = Array.from({ length: 70 }, () => [24 + r() * 22, 8 + r() * 25, r()]).filter(([x, z]) => !(x > 26 && x < 36 && z > 19 && z < 34));
  const im = instanced(new THREE.OctahedronGeometry(0.07), glowMat('#cfe0ff', 2.6), bits.map(([x, z]) => ({ p: [x, 0, z] })), false); group.add(im);
  anim.push((t) => { bits.forEach(([x, z, a], i) => { const k = (t * 0.08 + a) % 1; im.setMatrixAt(i, M4.compose(P3.set(x + Math.sin(t + a * 9) * 0.2, WY + k * 5, z), Q.identity(), S3.setScalar(Math.sin(k * 3.14)))); }); im.instanceMatrix.needsUpdate = true; });
}

// ---- 光の格子の夜（ゴール） ----
function night(kit) {
  const { group, anim } = kit, r = rng(41);
  const floor = new THREE.ShaderMaterial({
    uniforms: { uT }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; uniform float uT; ${LIB}
      void main(){ vec2 q = p.xz - vec2(30., 40.); float d = length(q);
        vec2 g = abs(fract(p.xz + .5) - .5); float l = max(line(g.x, .022), line(g.y, .022));
        vec2 g4 = abs(fract(p.xz / 5. + .5) - .5) * 5.; l = max(l, max(line(g4.x, .07), line(g4.y, .07)) * 1.8);
        float ring = pow(fract(d * .11 - uT * .35), 8.);
        vec3 lc = mix(vec3(.1, .8, 1.), vec3(.75, .15, 1.), smoothstep(3., 18., d));
        float fade = smoothstep(27., 10., d);
        gl_FragColor = vec4(vec3(.015, .005, .06) + lc * (l * (.7 + 3. * ring) + ring * .18), fade); }`,
  });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(56, 46).rotateX(-Math.PI / 2).translate(30, -5, 46), floor); g.userData.fx = true; group.add(g);
  // 着くと、手前の塔から順に光の柱が立つ
  const tops = [...kit.nightTops, [24, 2.6, 41], [24.5, -0.6, 45], [38, 2.2, 36], [39, -0.2, 42], [23, 6, 31], [37, 5, 30], [30, -2, 47], [36, -1.4, 46], [20.5, 1, 43]];
  const shaft = new THREE.ShaderMaterial({
    uniforms: { uGo }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `varying float h, on; uniform float uGo;
      void main(){ on = uGo < 0. ? 0. : smoothstep(0., 5., instanceMatrix[3].x + instanceMatrix[3].z - (92. - uGo * 16.)); h = position.y / 6.; vec3 q = position; q.y *= on; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(q, 1.); }`,
    fragmentShader: 'varying float h, on; void main(){ gl_FragColor = vec4(vec3(1., .45, .08) * on * pow(1. - clamp(h, 0., 1.), 1.6) * .3, 1.); }',
  });
  const shafts = instanced(new THREE.CylinderGeometry(0.16, 0.34, 6, 10, 1, true).translate(0, 3, 0), shaft, tops.map((p) => ({ p })), false);
  shafts.userData.fx = shafts.userData.modern = true; group.add(shafts);
  let from = null;
  anim.push((t, w) => { from = w.done ? from ?? t : null; uGo.value = w.done ? t - from : -1; shafts.visible = w.done; });
  // 大きな多面体の月。二重の骨組みが逆に回る
  const core = new THREE.Group(); core.position.set(21.5, 2.4, 35); group.add(core);
  const frame = (R, color, t, detail) => {
    const e = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R, detail)), p = e.attributes.position, parts = [];
    for (let i = 0; i < p.count; i += 2) {
      const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), d = b.clone().sub(a), len = d.length();
      parts.push(new THREE.CylinderGeometry(t, t, len, 6).applyMatrix4(M4.compose(a.add(b).multiplyScalar(0.5), Q.setFromUnitVectors(UP, d.normalize()), S3.set(1, 1, 1))));
      parts.push(new THREE.SphereGeometry(t * 2.6, 8, 6).translate(b.x, b.y, b.z));
    }
    const o = new THREE.Mesh(mergeGeometries(parts), glowMat(color, 2.4)); core.add(o); return o;
  };
  const a = frame(4.2, '#5fdcff', 0.045, 0), b = frame(2.7, '#d060ff', 0.04, 0), c = frame(1.5, '#ffffff', 0.03, 0);
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85), phys({ color: '#d8c8ff', roughness: 0.1, metalness: 0.6, emissive: lin('#8a50ff'), emissiveIntensity: 1.6, flatShading: true })); core.add(heart);
  anim.push((t) => { a.rotation.set(t * 0.13, t * 0.21, 0); b.rotation.set(-t * 0.3, t * 0.17, t * 0.11); c.rotation.set(t * 0.5, -t * 0.4, 0); heart.rotation.set(t * 0.2, t * 0.6, 0); heart.scale.setScalar(1 + 0.1 * Math.sin(t * 3.5)); });
  // ゴールをとり囲む光の塔と、昇っていく立方体
  const towers = [[24, 41, 2.6], [24.5, 45, -0.6], [38, 36, 2.2], [39, 42, -0.2], [23, 31, 6], [37, 30, 5], [30, 47, -2], [36, 46, -1.4], [20.5, 43, 1]];
  const tm = pillarHook(pillarMat('box', 2.4, 'C(90., 220., 255.)'));
  group.add(instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), tm, towers.map(([x, z, y]) => ({ p: [x, y, z], s: [1.2, y - GROUND, 1.2], c: '#1c0c48' }))));
  const beam = new THREE.MeshBasicMaterial({ color: lin('#7a5cff'), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, z, y] of towers) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, 9, 10, 1, true), beam); o.position.set(x, y + 4.5, z); o.userData.fx = true; if (y < 2) group.add(o); }
  const bits = Array.from({ length: 90 }, () => [14 + r() * 32, 27 + r() * 28, r(), r() * 7]).filter(([x, z]) => !(x > 25 && x < 37 && z > 31 && z < 44));
  const im = instanced(new THREE.BoxGeometry(0.22, 0.22, 0.22), glowMat('#c080ff', 2.2), bits.map(([x, z]) => ({ p: [x, 0, z] })), false); group.add(im);
  anim.push((t) => { bits.forEach(([x, z, k, q], i) => { const h = (t * 0.07 + k) % 1; Q.setFromEuler(E.set(t + q, t * 0.7 + q, 0)); im.setMatrixAt(i, M4.compose(P3.set(x, -5 + h * 9, z), Q, S3.setScalar(Math.sin(h * 3.14)))); }); im.instanceMatrix.needsUpdate = true; });
  // ゴールの床の外へ広がる波紋
  const rings = ['#ffc040', '#ff40c0', '#40e0ff', '#ffffff'].map((col) => { const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 6, 90).rotateX(Math.PI / 2), glowMat(col, 2)); o.userData.fx = true; group.add(o); return o; });
  anim.push((t) => rings.forEach((o, i) => { const k = (t * 0.25 + i / 4) % 1; o.position.set(30.5, 0.06, 40.5); o.scale.set(2.4 + k * 3, 1 - k * 0.7, 2.4 + k * 3); }));
}

// どの床でも玉を見失わないよう、黒と白の二重の輪で囲む
function halo(kit) {
  const map = canvasTex(128, (g) => {
    g.clearRect(0, 0, 128, 128);
    for (const [r, w, col] of [[50, 13, 'rgba(12,4,32,0.85)'], [50, 6, '#ffffff']]) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
  });
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  o.scale.setScalar(1.12); o.renderOrder = 20; o.userData.fx = o.userData.modern = true; kit.group.add(o);
  kit.anim.push((t, w) => { o.visible = !w.ball.dead && !w.ball.smashed; o.position.set(w.ball.x, w.ball.y, w.ball.z); });
}

// 出だしの谷にたなびく朝もや
function mist(kit) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = (modelMatrix * vec4(0., 0., 0., 1.)).xyz * 0. + position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; uniform float uT; void main(){
      float a = .5 + .5 * sin(p.x * .55 + uT * .35 + 2. * sin(p.z * .31)) , b = .5 + .5 * sin(p.z * .7 - uT * .27 + sin(p.x * .43));
      float e = smoothstep(16., 7., length((p.xz - vec2(1., 1.)) * vec2(1., 1.)));
      gl_FragColor = vec4(1., .66, .68, e * (.12 + .5 * a * b)); }`,
  });
  for (const y of [9.2, 11.6]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(32, 32).rotateX(-Math.PI / 2).translate(1, y, 1), m); o.userData.fx = o.userData.modern = true; kit.group.add(o); }
}

// ---- ゴールと中間点 ----
// 結びの大輪。着くまでは薄い骨組み、着くと内側から順に灯って開き、立体が噴き上がる
function finale(cx, h, cz, kit, group) {
  const wheel = new THREE.Group(); wheel.position.set(cx, h + 0.6, cz);
  wheel.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(1, 0.98, 1), new THREE.Vector3(), UP));
  const mat = (col) => new THREE.MeshBasicMaterial({ color: lin(col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, depthTest: false });
  // [半径, 太さ, 角の数, 色, 回る速さ]
  const parts = [[3.1, 0.07, 6, '#ffffff', 0.3], [3.4, 0.07, 3, '#ffc040', -0.22], [3.4, 0.07, 3, '#ffc040', -0.22], [4.3, 0.05, 90, '#ff40c0', 0], [5.0, 0.11, 4, '#40e0ff', 0.14], [5.0, 0.11, 4, '#40e0ff', 0.14], [6.2, 0.14, 90, '#ffb030', 0], [7.1, 0.05, 12, '#c060ff', -0.08], [8.0, 0.04, 90, '#40e0ff', 0]]
    .map(([R, t, n, col, v], i) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, t, 6, n), mat(col)); wheel.add(o); return { o, v, i, turn: i === 2 ? Math.PI / 3 : i === 5 ? Math.PI / 4 : 0 }; });
  const rays = new THREE.Mesh(mergeGeometries(Array.from({ length: 36 }, (_, i) => new THREE.ConeGeometry(i % 3 ? 0.09 : 0.18, i % 3 ? 2 : 3.6, 4).translate(0, 6.4 + (i % 3 ? 1 : 1.8), 0).rotateZ(i * Math.PI / 18))), mat('#ffd060'));
  wheel.add(rays);
  for (const o of wheel.children) { o.userData.fx = o.userData.modern = true; o.frustumCulled = false; }
  group.add(wheel);
  const r = rng(77), N = 260, COL = ['#ffd040', '#ff50b0', '#50e0ff', '#ffffff', '#a060ff'];
  const bits = Array.from({ length: N }, () => ({ a: r() * 6.283, out: 1.6 + r() * 5, up: 3 + r() * 6, k: r(), c: COL[Math.floor(r() * 5)], s: 0.07 + r() * 0.13 }));
  const im = instanced(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), fog: false }), bits.map((b) => ({ p: [cx, h, cz], c: b.c })), false);
  im.userData.fx = im.userData.modern = true; im.frustumCulled = false; group.add(im);
  let from = null;
  kit.anim.push((t, w) => {
    from = w.done ? from ?? t : null;
    const go = w.done ? t - from : -1;
    // 透けて重なる輪なので、ゴールの近くでだけ見せる
    const near = Math.hypot(w.ball.x - cx, w.ball.z - cz) < 9;
    parts.forEach(({ o, v, i, turn }) => {
      const k = go < 0 ? 0 : THREE.MathUtils.smoothstep(go, i * 0.12, i * 0.12 + 0.9);
      o.visible = near; o.material.opacity = 0.07 + 0.48 * k; o.scale.setScalar(0.84 + 0.16 * k + 0.07 * Math.sin(k * Math.PI)); o.rotation.z = turn + t * v;
    });
    const open = go < 0 ? 0 : THREE.MathUtils.smoothstep(go, 0.8, 2.2);
    rays.visible = go >= 0; rays.material.opacity = 0.4 * open; rays.scale.setScalar(0.7 + 0.3 * open + 0.03 * Math.sin(t * 2)); rays.rotation.z = t * 0.06;
    im.visible = go >= 0;
    if (go < 0) return;
    bits.forEach((b, i) => {
      // 噴き上がって弧を描き、また噴き上がる
      const age = (go * 0.45 + b.k) % 1, q = b.out * age;
      Q.setFromEuler(E.set(t * 2 + i, t + i, 0));
      im.setMatrixAt(i, M4.compose(P3.set(cx + Math.cos(b.a) * q, h + b.up * 4 * age * (1 - age * 0.75), cz + Math.sin(b.a) * q), Q, S3.setScalar(b.s * Math.min(1, go * 2) * Math.sin(Math.min(1, age * 1.1) * 3.14))));
    });
    im.instanceMatrix.needsUpdate = true;
  });
}
function goalPad(G, kit) {
  const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  finale(cx, G.h, cz, kit, o);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(G.w - 0.06, G.d - 0.06).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uT }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float uT; ${LIB}
      void main(){ vec3 c = vec3(.04, .01, .12); float l = 0.;
        for (int i = 0; i < 7; i++) { float fi = float(i), a = uT * .35 * (mod(fi, 2.) < .5 ? 1. : -1.) + fi * .262, s = .47 * pow(.8, fi);
          vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * v; float d = max(abs(q.x), abs(q.y)) - s * .82;
          vec3 lc = mix(vec3(.2, .9, 1.), vec3(1., .3, 1.), .5 + .5 * sin(fi * 1.1 - uT * 2.));
          c += lc * line(d, .004) * 2.6 * smoothstep(.19, .3, length(v)); }
        c += vec3(1.6, 1.1, .5) * line(length(v) - .2, .006);
        gl_FragColor = vec4(c, .94); }`,
  }));
  pad.position.set(cx, G.h + 0.012, cz); pad.userData.fx = true; o.add(pad);
  // 玉を隠さないよう、枠は玉の外側の床すれすれに置き、王冠は後ろに浮かべる
  const frames = [['#ffc040', 0.06], ['#ff60d8', 0.035], ['#60e8ff', 0.02]].map(([col, t], i) => {
    const f = new THREE.Mesh(new THREE.TorusGeometry(2 + i * 0.45, t, 6, 4), glowMat(col, 2.4)); f.userData.fx = true; o.add(f); return f;
  });
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), glowMat('#ffd880', 2.6)); crown.userData.fx = true; o.add(crown);
  kit.anim.push((t, w) => {
    frames.forEach((f, i) => { f.position.set(cx, G.h + 0.07 + i * 0.02, cz); f.rotation.set(Math.PI / 2, 0, Math.PI / 4 + Math.sin(t * 0.7 + i) * 0.12 * i + (w.done ? t * (i % 2 ? -1 : 1) : 0)); f.scale.setScalar(1 + 0.04 * Math.sin(t * 3 - i)); });
    crown.position.set(cx - 2.4, G.h + 2.4 + Math.sin(t * 2) * 0.2, cz - 2.4); crown.rotation.y = t * 1.5;
  });
  return o;
}

// 中間点は四隅の小さな立体。通ると光って浮く
function checkMarks(c, i, kit) {
  const o = new THREE.Group(), zn = zoneOf(c.x + c.w / 2, c.z + c.d / 2), col = lin(ACCENT[zn]);
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, metalness: 0.3, emissive: col, emissiveIntensity: 0.2 });
  const stud = new THREE.OctahedronGeometry(0.14);
  const studs = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => { const e = new THREE.Mesh(stud, m); e.position.set(c.x + 0.16 + a * (c.w - 0.32), c.h + 0.09, c.z + 0.16 + b * (c.d - 0.32)); o.add(e); return e; });
  kit.anim.push((t, w) => {
    const on = w.checkIndex >= i; m.emissiveIntensity = on ? 2.6 : 0.25 + 0.2 * Math.sin(t * 3);
    studs.forEach((e, k) => { e.rotation.y = t * (on ? 3 : 0.8) + k; e.position.y = c.h + 0.09 + (on ? 0.16 + Math.sin(t * 3 + k) * 0.05 : 0); });
  });
  return o;
}

export default {
  goal: goalPad, check: checkMarks,
  ground: GROUND, retro: true, trim: null, skirt: Infinity, dust: [0.35, 0.05, '#ffffff'],
  floor: { main: ['#ffffff', '#ffffff'] },
  mat: floorMat, side: wallMat, rails,
  sky(g, W, H) { g.fillStyle = '#f2b4bc'; g.fillRect(0, 0, W, H); },
  mood,
  build(kit) {
    const cells = [...kit.lv.cells.values()];
    now.s = kit.lv.start.x + kit.lv.start.z;
    kit.anim.push((t) => { uT.value = t; });
    kit.fixed.add(skyMesh());
    valley(kit, cells); trims(kit); dawn(kit); columns(kit); cascade(kit); penrose(kit); gates(kit); lake(kit); night(kit); floaters(kit); halo(kit); mist(kit);
  },
};
