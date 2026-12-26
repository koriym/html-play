// 氷の入り江の見た目。灯台の桟橋 → ペンギンの高台 → 氷の洞窟 → 帆船 → オーロラの坂 → 朝焼けの氷原。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, SEA = -0.2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// 橙の灯り [x, y, z, 届く距離]。氷と雪と水に色を落とす
const LIGHTS = [
  [-2.3, 13.2, -2, 4.2], [1.2, 13.35, 1.25, 3], // 灯台の番小屋と桟橋
  [4.2, 13.5, 4, 2.6], [14.6, 13.5, 3.6, 3], [15.2, 11.5, 12.6, 2.6], [10.7, 11.5, 13.2, 2.6], // ペンギンの高台
  [23.6, 10.9, 6.4, 5.5], [25.1, 11.5, 12.4, 3.8], [21.4, 11.5, 13.1, 3.6], // 洞窟
  [11.2, 3.8, 16.4, 4.5], [14, 3.8, 19, 4.5], [26.2, 8.5, 16.4, 2.6], [28.1, 7.1, 24, 5], [22, 7.1, 29.2, 5], [27, 7.1, 29.2, 4], [26.2, 8.5, 21, 3], // 帆船と氷原
  [-2, 5.2, 24.2, 3.6], [8.1, 4.1, 28.7, 2.6], [3.6, 4.1, 29.2, 2.6], // オーロラの丘
  [-0.2, 2.5, 31, 4], [1.6, 3.6, 29.6, 3], [1.6, 3.6, 34.4, 3], [9.2, 1.4, 31, 2.4], [9.2, 1.4, 33.6, 2.4],
];
const U = { t: { value: 0 }, dawn: { value: 0 }, focus: { value: new THREE.Vector2() }, shelf: { value: null }, beam: { value: 0 }, lights: { value: LIGHTS.map((l) => new THREE.Vector4(...l)) } };
// クジラを置くために空けておく海 [x0, x1, z0, z1]
const BAY = [-1, 10, 11, 22.5];

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .57 + vn(p * 2.13 + 7.) * .29 + vn(p * 4.41 + 3.) * .14; }
vec2 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 r = g + vec2(h21(i + g), h21(i + g + 17.7)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(sqrt(a), sqrt(b)); }
`;
// 灯台の光の束が通る所の明るさ
const BEAM = `
uniform float uBeam;
float beamAt(vec2 p){ vec2 d = p - vec2(-4., -2.); float l = length(d); return pow(abs(dot(d / max(l, .01), vec2(cos(uBeam), -sin(uBeam)))), 60.) * smoothstep(1., 4., l) * exp(-l * .055); }
`;

// 装置の座標 vP と面の向き nU を使って色を足す
function local(m, key, frag, uniforms = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.t, uDawn: U.dawn, uBeam: U.beam, uL: U.lights }, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vNl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNl = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vNl; uniform float uT, uDawn; uniform vec4 uL[${LIGHTS.length}];\n${Object.keys(uniforms).map((k) => `uniform sampler2D ${k};`).join('')}\n${NOISE}${BEAM}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ ${frag} }
{ float wm = 0.; for (int i = 0; i < ${LIGHTS.length}; i++) { float q = max(1. - length((vP - uL[i].xyz) * vec3(1., .65, 1.)) / uL[i].w, 0.); wm += q * q; }
  totalEmissiveRadiance += vec3(1., .40, .08) * min(wm, 1.2) * (.28 + diffuseColor.rgb * 1.2) * (1. - .45 * uDawn);
  totalEmissiveRadiance += vec3(1., .66, .30) * beamAt(vP.xz) * (.12 + diffuseColor.rgb * .8) * (1. - .6 * uDawn); }`);
  };
  m.customProgramCacheKey = () => 'ice|' + key;
  return m;
}

// 雪の上の足跡とそりの跡。面全体を 1 枚で覆う
const MAP0 = -4, MAPW = 42;
let trackTex;
const tracks = () => (trackTex ||= canvasTex(1024, (g, s) => {
  const r = rng(17), k = s / MAPW, P = (x, z) => [(x - MAP0) * k, (z - MAP0) * k];
  g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  const walk = (pts, step, w, len, side, col) => {
    g.fillStyle = col;
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
      for (let q = 0, n = 0; q < d; q += step, n++) { const o = (n & 1 ? 1 : -1) * side, [x, y] = P(a[0] + dx * q / d - dz / d * o, a[1] + dz * q / d + dx / d * o); g.beginPath(); g.ellipse(x, y, len * k, w * k, ang + (r() - 0.5) * 0.3, 0, 7); g.fill(); }
    }
  };
  walk([[0.6, 0.7], [1.9, 1.2], [2.6, 2.6], [3.9, 2.9]], 0.36, 0.07, 0.13, 0.15, '#fff');
  walk([[10.4, 3.4], [11.4, 1.6], [12.8, 1], [13.6, 2.4]], 0.3, 0.05, 0.09, 0.12, '#ddd');
  walk([[24.6, 9.4], [23.2, 10.6], [23.6, 12.6]], 0.3, 0.05, 0.09, 0.12, '#ddd');
  walk([[20.4, 13.6], [22, 14.4], [21, 15.8], [23, 16.8]], 0.36, 0.07, 0.13, 0.15, '#fff');
  walk([[7.6, 24.4], [6, 25.8], [4.6, 27.6], [5.4, 28.8]], 0.36, 0.07, 0.13, 0.15, '#fff');
  walk([[2.3, 29.6], [3.4, 31], [3, 33], [4.6, 33.6]], 0.3, 0.05, 0.09, 0.12, '#ddd');
  walk([[8.6, 30], [7.4, 31.4], [7.8, 33.4]], 0.3, 0.05, 0.09, 0.12, '#ddd');
  g.strokeStyle = '#aaa'; g.lineWidth = 0.07 * k; g.lineCap = 'round';
  for (const o of [-0.22, 0.22]) for (const [a, b, c, d] of [[[0, 3.2], [2, 2], [3, 1], [4, 1.6]], [[20.6, 16.4], [22, 15], [24, 15.4], [25.6, 13.6]], [[3.4, 24.4], [6, 26], [4, 28], [5.6, 29]], [[2.4, 33], [4, 31], [6, 32], [8.6, 29.6]]]) { g.beginPath(); g.moveTo(...P(a[0] + o, a[1] + o)); g.bezierCurveTo(...P(b[0] + o, b[1] + o), ...P(c[0] + o, c[1] + o), ...P(d[0] + o, d[1] + o)); g.stroke(); }
}, false));

const SNOW = `
  vec2 p = vP.xz; float a = fbm(p * .9), b = fbm(p * 2.7 + 11.);
  float ripple = sin((p.x * .8 - p.y * .55) * 7. + a * 9.) * smoothstep(.35, .75, b);
  diffuseColor.rgb *= mix(vec3(.46, .58, .92), vec3(1.08, 1.05, 1.02), smoothstep(.28, .68, a)) * (1. + .14 * ripple) * (.9 + .2 * vn(p * 11.));
  float tr = texture2D(uTrack, (p - ${MAP0.toFixed(1)}) / ${MAPW.toFixed(1)} * vec2(1, -1) + vec2(0, 1)).r;
  diffuseColor.rgb *= 1. - tr * vec3(.70, .56, .32);
  float g = h21(floor(p * 22.)); float tw = step(.992, g) * pow(max(sin(uT * 2.3 + g * 700.), 0.), 6.);
  totalEmissiveRadiance += vec3(1.6, 1.8, 2.2) * tw + diffuseColor.rgb * vec3(.04, .07, .16);
  totalEmissiveRadiance += vec3(.10, .03, .02) * uDawn * smoothstep(.4, .8, a);
  float pier = step(p.y, 5.6) * step(12.9, vP.y);
  if (pier > .5) {
    float row = floor(p.y * 3.2), edge = smoothstep(.0, .09, fract(p.y * 3.2)) * smoothstep(.0, .03, fract(p.x * .55 + h21(vec2(row, 7.))));
    vec3 wood = mix(vec3(.13, .055, .022), vec3(.33, .17, .07), h21(vec2(row, 2.))) * (.7 + .6 * vn(vec2(p.x * 2., p.y * 24.))) * (.25 + .75 * edge);
    float drift = smoothstep(.52, .70, fbm(p * 1.4 + 6.) + .1 * vn(p * 8.));
    diffuseColor.rgb = mix(wood, vec3(.62, .72, .95), drift); totalEmissiveRadiance = wood * .08 * (1. - drift) + vec3(.02, .03, .08) * drift;
  }
  float mid = step(8.2, vP.y) * (1. - pier);
  { float h = fbm(p * vec2(.75, 1.5) + 2.), h2 = fbm(p * vec2(.75, 1.5) + vec2(2.16, 2.32)); float lit = clamp((h - h2) * 7., -1., 1.);
    float heap = smoothstep(.52, .58, h);
    diffuseColor.rgb = mix(diffuseColor.rgb * (1. - mid * .22), vec3(.86, .90, 1.0), mid * heap * .8);
    diffuseColor.rgb *= 1. + mid * lit * .42;
    // 雪の上を斜めに歩いた足跡
    vec2 f = vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6); f.y += sin(f.x * .9) * .25;
    float st = floor(f.x * 2.6), side = mod(st, 2.) * 2. - 1.;
    vec2 q = vec2((fract(f.x * 2.6) - .5) / 2.6, (fract(f.y * .5) - .5) * 2. - side * .13);
    float foot = smoothstep(1., .7, length(q / vec2(.13, .08))) * mid * (1. - step(19., p.x) * step(21., p.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .09, .30), foot * .85); }
  // 洞窟の前は、結晶の色が雪に映る
  float cave = step(19., p.x) * step(8.5, p.y) * step(p.y, 17.2) * step(8.2, vP.y);
  { vec2 k = cell(p * 1.7 + vec2(uT * .04, 0.)); float line = 1. - smoothstep(.0, .14, k.y - k.x); float m = smoothstep(.38, .66, fbm(p * .75 + 30.));
    diffuseColor.rgb *= 1. - cave * .22;
    totalEmissiveRadiance += cave * mix(vec3(.02, .50, .40), vec3(.34, .08, .62), smoothstep(.38, .62, vn(p * .6 + 4.))) * m * (.35 + line * .8); }
  float hill = step(p.x, 21.6) * step(20., p.y) * step(2.6, vP.y);
  { vec2 sc = p * 9.; float s = h21(floor(sc) + 31.); float star = step(.84, s) * smoothstep(.42, .0, length(fract(sc) - .5)) * (.45 + .55 * sin(uT * 2.6 + s * 90.));
    vec3 tint = mix(vec3(.2, 1., .65), vec3(.75, .35, 1.), h21(floor(sc) + 3.));
    totalEmissiveRadiance += hill * (tint * star * 4. + tint * .09 * smoothstep(.45, .75, fbm(p * .8 + 8.)));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.30, .34, .72), hill); }
  float village = step(28.6, p.y) * step(vP.y, 3.);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.34, .24, .56), village);
  totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.022, .008, .045) * (.5 + a), village);
`;
// 透ける氷。見下ろす向きにずらして、深さの違う泡・ひび・魚の影を重ねる
const ICE = `
  vec2 p = vP.xz; vec3 deep = mix(vec3(.004, .035, .11), vec3(.02, .30, .42), smoothstep(.2, .85, fbm(p * .42 + 4.)));
  deep = mix(deep, vec3(.06, .025, .22), smoothstep(.42, .70, fbm(p * .33 + 21.)));
  deep = mix(deep, deep * vec3(2.6, 1.1, 1.0), uDawn * .7);
  vec3 c = deep;
  { vec2 q = p - 2.3; float lane = floor(q.y / 2.6), dir = mod(lane, 2.) * 2. - 1.; vec2 f = vec2(mod(q.x * dir - uT * (.7 + .2 * h21(vec2(lane, 3.))) + lane * 3.7, 7.) - 3.5, mod(q.y, 2.6) - 1.3 + .18 * sin(q.x * .9 + uT));
    float body = 1. - smoothstep(.7, 1., length(f * vec2(1.7, 5.))), tail = (1. - smoothstep(0., .1, abs(f.y - .05 * sin(uT * 7. + lane)) - max(-f.x - .5, 0.) * .5)) * step(-.95, f.x) * step(f.x, -.5); c *= 1. - .75 * max(body, tail); }
  { vec2 k = cell((p - 1.1) * .62); float crack = 1. - smoothstep(.0, .05, k.y - k.x); c = mix(c, vec3(.18, .55, .68), crack * .55 * smoothstep(.3, .7, vn(p * .8))); }
  for (int i = 0; i < 2; i++) { float d = i == 0 ? .75 : .28; vec2 q = (p - d) * (i == 0 ? 3.2 : 4.6); vec2 id = floor(q), f = fract(q) - .5; float r = h21(id + float(i) * 9.);
    if (r > .72) { vec2 o = (vec2(h21(id + 1.), h21(id + 2.)) - .5) * .5; float rad = .06 + .2 * h21(id + 5.), e = length(f - o);
      c += vec3(.35, .75, .85) * (i == 0 ? .45 : .9) * (smoothstep(.05, .0, abs(e - rad)) + smoothstep(.06, .02, length(f - o - rad * vec2(-.4, -.4)))); } }
  { vec2 k = cell(p * .48 + 5.); float crack = 1. - smoothstep(.0, .028, k.y - k.x); c += vec3(.55, .85, .95) * crack * .75 * smoothstep(.35, .6, vn(p * .55 + 9.)); }
  float frost = smoothstep(.56, .80, fbm(p * 1.3 + 20.) + .12 * vn(p * 9.));
  float scr = smoothstep(.93, 1., sin((p.x + p.y * .35) * 9. + 6. * vn(p * .7))) * smoothstep(.55, .75, vn(p * 1.6));
  float sheen = smoothstep(.55, 1., sin((p.x - p.y) * .5 + 2. * vn(p * .25) - uT * .25));
  diffuseColor.rgb = mix(c * .35, vec3(.55, .70, .82), frost * .75 + scr * .4);
  totalEmissiveRadiance += c * (1. - frost * .8) * .85 + mix(vec3(.02, .16, .09), vec3(.20, .07, .05), uDawn) * sheen;
  { vec2 sc = p * 8.; float s = h21(floor(sc) + 31.); float star = step(.95, s) * smoothstep(.3, .0, length(fract(sc) - .5)) * (.45 + .55 * sin(uT * 2.6 + s * 90.));
    totalEmissiveRadiance += step(p.x, 19.) * step(21., p.y) * step(p.y, 28.6) * mix(vec3(.2, 1., .65), vec3(.75, .35, 1.), h21(floor(sc) + 3.)) * star * 2.2; }
`;
// 氷の崖。青く透ける層を奥にずらして重ね、大きな割れ目を走らせる
const CLIFF = `
  vec2 p = vec2(vP.x + vP.z, vP.y); float n = fbm(p * vec2(.45, .8));
  float y1 = vP.y + n * 1.1 + .16 * p.x * .3, y2 = vP.y + fbm(p * .6 + 5.) * 1.8 + .5;
  float b1 = vn(vec2(y1 * 1.15, 1.)), b2 = vn(vec2(y2 * .8, 7.));
  vec3 c = mix(vec3(.012, .035, .17), vec3(.11, .27, .66), smoothstep(.3, .7, b1));
  c = mix(c, vec3(.48, .76, .96), smoothstep(.62, .80, b1) * .8);
  c += vec3(.02, .14, .24) * smoothstep(.5, .85, b2) * (.6 + .4 * vn(p * 1.7));
  float seam = smoothstep(.05, .0, abs(fract(y1 * .62) - .5)) * smoothstep(.3, .6, vn(p * vec2(.9, .3)));
  c += vec3(.45, .70, .80) * seam * .55;
  c = mix(vec3(.006, .010, .075), c, .22 + .78 * smoothstep(.2, 7., vP.y));
  vec2 k = cell(p * vec2(.42, .30) + n * .7); float edge = k.y - k.x;
  c *= 1. - .55 * smoothstep(.10, .03, edge) * step(.03, edge);
  c += vec3(.40, .66, .95) * smoothstep(.028, .0, edge) * smoothstep(.4, .75, vn(p * .8));
  c *= .82 + .36 * h21(floor(p * vec2(.42, .30) + n * .7 + .5));
  diffuseColor.rgb = c;
  totalEmissiveRadiance += c * .10 + vec3(.02, .14, .36) * smoothstep(.58, .9, vn(p * vec2(.4, .35) + 8.)) * .7 + vec3(.22, .07, .09) * uDawn * smoothstep(.45, .8, n);
  totalEmissiveRadiance += vec3(.05, .24, .36) * smoothstep(.55, 0., vP.y - ${SEA.toFixed(2)});
`;

// ---- 海と空 ----
// 画面の上の方は空を描き、下は海を描く。1 枚の板なので、奥の景色がいつも空につながる
function ocean() {
  const m = new THREE.ShaderMaterial({ uniforms: { uT: U.t, uDawn: U.dawn, uF: U.focus, uShelf: U.shelf, uBeam: U.beam, uL: U.lights },
    vertexShader: 'varying vec3 vP; varying vec4 vC; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vP = vec3(position.x, 0., -position.y); vC = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = vC; }',
    fragmentShader: `varying vec3 vP; varying vec4 vC; uniform float uT, uDawn; uniform vec2 uF; uniform sampler2D uShelf; uniform vec4 uL[${LIGHTS.length}]; ${NOISE}${BEAM}
    vec3 aurora(vec2 s) {
      vec3 sum = vec3(0.);
      for (int i = 0; i < 3; i++) { float k = float(i);
        float x = s.x * (1.6 + k * .5) + k * 4.1;
        float base = .06 + .17 * k + .13 * sin(x * 1.1 + uT * .11 + k * 2.) + .08 * vn(vec2(x * 1.7 - uT * .07, k));
        float h = s.y - base; float cur = smoothstep(-.035, .03, h) * exp(-max(h, 0.) * (4.2 - k));
        float ray = .35 + .65 * vn(vec2(x * 11. + 2. * vn(vec2(x * 2., uT * .2)), uT * .35 + k));
        float on = smoothstep(.2, .65, vn(vec2(x * .8 + uT * .05, k * 7.)));
        sum += mix(vec3(.08, 1., .50), vec3(.55, .16, .95), smoothstep(.02, .34, h)) * cur * ray * (.35 + on) * (k == 0. ? 1. : .75);
      }
      return sum;
    }
    void main() {
      vec2 n = vC.xy / vC.w; float hz = .50 + .012 * sin(n.x * 2.);
      float scroll = (uF.x - uF.y) * .012, sx = n.x * 1.25 + scroll;
      vec3 low = mix(vec3(.030, .17, .24), vec3(.95, .42, .30), uDawn), top = mix(vec3(.004, .010, .045), vec3(.10, .12, .36), uDawn);
      float sh = (n.y - hz) / (1. - hz);
      vec3 sky = mix(low, top, smoothstep(0., .8, sh));
      sky += aurora(vec2(sx, sh * .8)) * mix(1.15, .3, uDawn);
      vec2 st = vec2(n.x * 90. + scroll * 40., n.y * 55.); float r = h21(floor(st)); sky += step(.965, r) * smoothstep(.22, .0, length(fract(st) - .5)) * (.6 + .4 * sin(uT * 2. + r * 300.)) * 1.6 * (1. - uDawn * .8);
      { vec2 d = vec2((n.x + .45 + scroll * .2) * 1.6, sh - .16); float e = length(d); sky += uDawn * (vec3(3.0, 1.7, .8) * smoothstep(.115, .09, e) + vec3(.9, .35, .12) * exp(-e * 4.)); }
      float ridge = .06 + .30 * pow(vn(vec2(sx * 3.3 + 2., 1.)), 2.) + .07 * vn(vec2(sx * 11., 4.)) + .02 * vn(vec2(sx * 37., 9.));
      float ridge2 = .02 + .14 * vn(vec2(sx * 5.5 + 9., 2.)) + .04 * vn(vec2(sx * 19., 5.));
      vec3 m1 = mix(vec3(.030, .095, .19), vec3(.42, .18, .30), uDawn), m2 = mix(vec3(.012, .045, .11), vec3(.22, .09, .22), uDawn);
      vec3 cap = mix(vec3(.20, .42, .55), vec3(1.2, .62, .48), uDawn);
      if (sh < ridge) sky = mix(m1, cap, smoothstep(ridge - .09, ridge, sh + .045 * vn(vec2(sx * 30., sh * 8.))) * .8);
      if (sh < ridge2) sky = mix(m2, cap * .5, smoothstep(ridge2 - .05, ridge2, sh));
      // 海。暗い水面に、オーロラが縦に長く映る
      vec2 p = vP.xz; float far = smoothstep(-.35, hz, n.y);
      float sw = sin(p.x * .33 + p.y * .21 + uT * .7 + 2. * vn(p * .09)) * .6 + sin(p.y * .52 - p.x * .17 - uT * .55) * .4;
      // 画面の横を長くした波。u は画面の右、w は奥行き
      vec2 uw = vec2(p.x - p.y, p.x + p.y) * .707;
      float w1 = fbm(uw * vec2(.55, 1.6) + vec2(uT * .12, -uT * .2)), w2 = fbm(uw * vec2(1.4, 4.2) - vec2(uT * .2, uT * .34));
      float wav = w1 * .65 + w2 * .35 + sw * .14;
      vec3 sea = mix(vec3(.0006, .0035, .016), vec3(.003, .022, .058), smoothstep(.25, .85, wav));
      sea = mix(sea, mix(vec3(.028, .012, .055), vec3(.20, .07, .11), smoothstep(.35, .85, wav)), uDawn);
      float x = sx + (w1 - .5) * .10 + (w2 - .5) * .09;
      float col1 = smoothstep(.50, .84, vn(vec2(x * 7.5 + uT * .04, n.y * .8))), col2 = smoothstep(.58, .90, vn(vec2(x * 9.5 - uT * .03 + 17., n.y * .9 + 3.)));
      float len = .25 + 1.1 * smoothstep(.25, .75, vn(vec2(x * 6. + 5., n.y * 2.6 + uT * .05)));
      float brk = smoothstep(.34, .66, w2) * (.5 + .9 * w1) * len * mix(.3, 1., smoothstep(-1., hz, n.y));
      sea += (mix(vec3(.01, .62, .28), vec3(1.0, .42, .20), uDawn) * col1 + mix(vec3(.26, .05, .66), vec3(.85, .20, .42), uDawn) * col2 * (1. - col1 * .7)) * brk * .9;
      float crest = smoothstep(.60, .74, wav) * smoothstep(.66, .80, vn(uw * vec2(1.5, 7.) + vec2(uT * .1, -uT * .5)));
      sea += mix(vec3(.45, .72, .86), vec3(1., .70, .55), uDawn) * crest * .8;
      vec2 gc = p * 7.; float gr = h21(floor(gc)); float gl = step(.988, gr) * pow(max(sin(uT * 3. + gr * 900.), 0.), 8.) * smoothstep(.45, .75, wav);
      sea += mix(vec3(1.4, 2.2, 2.6), vec3(3., 1.9, 1.0), uDawn) * gl * smoothstep(.25, .0, length(fract(gc) - .5) - .12);
      // 氷のきわは、水面下が細く青緑に透ける
      vec2 suv = (p - ${MAP0.toFixed(1)} + (vec2(w1, w2) - .5) * .7) / ${MAPW.toFixed(1)};
      float s = texture2D(uShelf, vec2(suv.x, 1. - suv.y)).r;
      sea = mix(sea, vec3(.006, .15, .20), smoothstep(.45, .98, s) * .45);
      sea += vec3(.45, .75, .82) * smoothstep(.06, .0, abs(s - .30 + (w2 - .5) * .22)) * smoothstep(.45, .7, w1) * .14;
      // 橙の灯りは、手前へ長く伸びて揺れる
      vec3 warm = vec3(0.);
      for (int i = 0; i < ${LIGHTS.length}; i++) { vec2 d = p - uL[i].xz; float a = dot(d, vec2(.707, .707)), b = dot(d, vec2(.707, -.707)) + (w2 - .5) * .9 + (w1 - .5) * .5;
        float len = 2. + uL[i].y * 1.5; warm += exp(-b * b * 1.9) * smoothstep(-1.2, .6, a) * smoothstep(len, len * .25, a) * uL[i].w * .25; }
      sea += vec3(2.2, .80, .12) * min(warm.x, 1.3) * (.12 + 1.3 * smoothstep(.42, .7, w2)) * (1. - .4 * uDawn);
      sea += vec3(1., .66, .30) * beamAt(p) * (.10 + .5 * smoothstep(.45, .75, w2)) * (1. - .6 * uDawn);
      sea = mix(sea, low * (.18 + .55 * wav * wav), far * far * .7);
      vec3 col = mix(sea, sky, smoothstep(hz - .006, hz + .006, n.y));
      col += mix(vec3(.02, .14, .13), vec3(.5, .2, .1), uDawn) * exp(-abs(n.y - hz) * 16.);
      gl_FragColor = vec4(col, 1.);
    }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), m); o.rotation.x = -Math.PI / 2; o.frustumCulled = false; return o;
}

// 足場の下をぼかした絵。海の中の氷の張り出しになる
function shelfMap(lv, extra) {
  return canvasTex(512, (g, s) => {
    const k = s / MAPW; g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
    g.filter = `blur(${0.75 * k}px)`; g.fillStyle = '#fff';
    for (const c of lv.cells.values()) if (c.mat !== 'crumble') g.fillRect((c.x - MAP0 - 0.7) * k, (c.z - MAP0 - 0.7) * k, 2.4 * k, 2.4 * k);
    for (const [x, z, r] of extra) { g.beginPath(); g.arc((x - MAP0) * k, (z - MAP0) * k, (r + 0.8) * k, 0, 7); g.fill(); }
    g.filter = 'none';
  }, false);
}

// ---- 形の道具 ----
const UP = new THREE.Vector3(0, 1, 0), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const paintG = (g, fn) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const c = fn(p.getX(i), p.getY(i), p.getZ(i)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const clean = (g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
const dye = (g, c) => { const q = lin(c); return paintG(clean(g), () => q); };
const join = (l) => mergeGeometries(l);
const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
const boxg = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylg = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
function rod(a, b, r, c, n = 5) { const d = V3(...b).sub(V3(...a)), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l))); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return dye(g, c); }

function penguinGeo() {
  return join([dye(T(ball(0.2), 0, 0.3, 0, 0, 0, 0, 1, 1.45, 0.95), '#18243c'), dye(T(ball(0.16), 0, 0.27, 0.07, 0, 0, 0, 1, 1.45, 0.85), '#f4f8ff'),
    dye(T(ball(0.13), 0, 0.66, 0.01), '#18243c'), dye(T(ball(0.04, 6, 5), -0.05, 0.69, 0.11), '#ffffff'), dye(T(ball(0.04, 6, 5), 0.05, 0.69, 0.11), '#ffffff'),
    dye(T(cone(0.05, 0.14, 6), 0, 0.64, 0.16, Math.PI / 2), '#ff9a2a'), dye(T(boxg(0.05, 0.3, 0.14), -0.21, 0.34, 0, 0, 0, -0.3), '#18243c'), dye(T(boxg(0.05, 0.3, 0.14), 0.21, 0.34, 0, 0, 0, 0.3), '#18243c'),
    dye(T(boxg(0.11, 0.05, 0.18), -0.09, 0.03, 0.06), '#ff9a2a'), dye(T(boxg(0.11, 0.05, 0.18), 0.09, 0.03, 0.06), '#ff9a2a'),
    dye(T(new THREE.TorusGeometry(0.135, 0.035, 5, 12), 0, 0.55, 0.01, Math.PI / 2), '#e8483c')]);
}
function sealGeo() {
  return join([dye(T(ball(0.42, 14, 10), 0, 0.28, -0.1, 0, 0, 0, 0.85, 0.7, 1.55), '#8d96ab'), dye(T(ball(0.25, 12, 10), 0, 0.55, 0.45), '#9aa3b8'), dye(T(ball(0.13), 0, 0.5, 0.66, 0, 0, 0, 1.2, 0.8, 1), '#d5d9e4'),
    dye(T(ball(0.035, 6, 5), -0.1, 0.62, 0.66), '#10131c'), dye(T(ball(0.035, 6, 5), 0.1, 0.62, 0.66), '#10131c'), dye(T(ball(0.04, 6, 5), 0, 0.54, 0.79), '#20242e'),
    dye(T(boxg(0.34, 0.06, 0.2), -0.34, 0.1, 0.2, 0, 0.5), '#7a829a'), dye(T(boxg(0.34, 0.06, 0.2), 0.34, 0.1, 0.2, 0, -0.5), '#7a829a'), dye(T(boxg(0.3, 0.05, 0.22), 0, 0.12, -0.8, -0.3), '#7a829a')]);
}

// 雪の結晶の形。床に貼る
function flake(x, y, z, rad, mat) {
  const g = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU;
    g.push(T(boxg(rad, 0.012, rad * 0.055), rad / 2, 0, 0, 0, a));
    for (const [k, l] of [[0.45, 0.34], [0.72, 0.24]]) for (const s of [-1, 1]) g.push(T(T(boxg(rad * l, 0.012, rad * 0.04), rad * l / 2, 0, 0, 0, s * 0.8), rad * k, 0, 0, 0, a));
  }
  const m = new THREE.Mesh(mergeGeometries(g), mat); m.position.set(x, y, z); m.userData.modern = true; return m;
}
const flat = (col, k) => new THREE.MeshBasicMaterial({ color: lin(col).multiplyScalar(k), polygonOffset: true, polygonOffsetFactor: -4, fog: false });

function goal(G, kit) {
  const o = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, rad = Math.min(G.w, G.d) * 0.42;
  o.add(flake(x, G.h + 0.02, z, rad, flat('#ff7a3a', 1.1)));
  const ring = new THREE.Mesh(new THREE.RingGeometry(rad * 1.02, rad * 1.14, 48), flat('#ffd8a0', 1.8)); ring.rotation.x = -Math.PI / 2; ring.position.set(x, G.h + 0.018, z); o.add(ring);
  const light = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 2.6, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float y; void main() { y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float y; void main() { gl_FragColor = vec4(vec3(1., .5, .3) * (1. - y) * (1. - y) * .22, 1.); }' }));
  light.position.set(x, G.h + 1.3, z); light.userData.fx = true; light.castShadow = false; o.add(light);
  const stars = [...Array(14)].map((_, i) => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), flat('#fff0c8', 2.6)); s.userData.fx = true; o.add(s); return s; });
  kit.anim.push((t) => stars.forEach((s, i) => { const k = (t * 0.3 + i / 14) % 1, a = i * 2.4 + t * 0.4; s.position.set(x + Math.cos(a) * rad, G.h + 0.1 + k * 2.4, z + Math.sin(a) * rad); s.scale.setScalar(1 - k * 0.8); s.rotation.y = t * 2 + i; }));
  o.userData.modern = true; return o;
}

function check(c, i, kit) {
  const off = flat('#2a7ac8', 0.9), on = flat('#ffb050', 2.2), rad = Math.min(c.w, c.d) * 0.3, m = flake(c.x + c.w / 2, c.h + 0.02, c.z + c.d / 2, rad, off);
  kit.anim.push((t, w) => { m.material = w.checkIndex >= i ? on : off; });
  return m;
}

function build(kit) {
  const { lv, group, anim } = kit, r = rng(41), R = (a, b) => a + r() * (b - a);
  const bags = { ice: [], snow: [], matte: [], glow: [], lamp: [] }, shadows = [];
  const add = (k, ...g) => bags[k].push(...g);
  const cells = [...lv.cells.values()];
  const nearCell = (x, z, d) => cells.some((c) => Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z) < d);
  const inBay = (x, z, d = 0) => x > BAY[0] - d && x < BAY[1] + d && z > BAY[2] - d && z < BAY[3] + d;

  // 平らな天辺の氷の台。上に雪、まわりに角ばった氷
  const isles = [];
  const isle = (x, z, rad, top, seed) => {
    isles.push([x, z, rad]);
    const q = rng(seed), H = top - SEA + 0.6, g = new THREE.CylinderGeometry(rad, rad * 1.18, H, 11, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 7 + y * 1.7 + seed * 2); p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); }
    const flat = clean(g); flat.computeVertexNormals();
    add('ice', paintG(T(flat, x, top - H / 2 - 0.12, z), (px, py) => lin('#1b4a86').lerp(lin('#9fd8f2'), cl((py - SEA) / H) * (0.8 + 0.2 * Math.sin(px * 3)))));
    const cap = cylg(rad * 1.04, rad * 1.1, 0.26, 11), cp = cap.attributes.position;
    for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)), k = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 7 + top * 1.7 + seed * 2); cp.setXYZ(i, cp.getX(i) * k, cp.getY(i), cp.getZ(i) * k); }
    add('snow', dye(T(cap, x, top - 0.13, z), '#e8f2ff'));
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + q(), h = R(0.8, 2.2), y = SEA + h * 0.3; add('ice', dye(T(cone(R(0.3, 0.7), h, 5), x + Math.cos(a) * rad * 1.2, y, z + Math.sin(a) * rad * 1.2, q() * 0.3, q() * 6), i % 2 ? '#7cc4e8' : '#c4ecfa')); }
    for (let i = 0; i < 7; i++) { const a = q() * TAU, k = rad * Math.sqrt(q()) * 0.9; add('snow', dye(T(ball(R(0.2, 0.5), 8, 6), x + Math.cos(a) * k, top - 0.05, z + Math.sin(a) * k, 0, 0, 0, 1, 0.35, 1), '#f2f8ff')); }
  };
  const crystal = (x, y, z, h, col, glow = true) => {
    for (let i = 0; i < 5; i++) { const a = i * 1.26, k = i ? 0.32 * h / 2.5 : 0, hh = h * (i ? R(0.35, 0.65) : 1), g = join([T(cylg(hh * 0.11, hh * 0.13, hh * 0.8, 6), 0, hh * 0.4, 0), T(cone(hh * 0.11, hh * 0.25, 6), 0, hh * 0.92, 0)].map(clean));
      const c = lin(col); g.rotateZ(i ? -Math.cos(a) * 0.45 : 0); g.rotateX(i ? Math.sin(a) * 0.45 : 0); g.translate(x + Math.cos(a) * k, y, z + Math.sin(a) * k);
      add(glow ? 'glow' : 'ice', paintG(g, (px, py) => c.clone().multiplyScalar(glow ? 0.12 + 0.55 * cl((py - y) / h) ** 2 : 1))); }
  };
  const lantern = (x, y, z, s = 1) => {
    add('lamp', dye(T(ball(0.11 * s), x, y, z, 0, 0, 0, 1, 1.25, 1), '#ffb050'));
    add('matte', dye(T(cone(0.17 * s, 0.14 * s, 6), x, y + 0.19 * s, z), '#2a1c18'), dye(T(cylg(0.09 * s, 0.11 * s, 0.07 * s, 6), x, y - 0.16 * s, z), '#2a1c18'), rod([x, y + 0.2 * s, z], [x, y + 0.34 * s, z], 0.015, '#2a1c18'));
  };

  // 足場の崖。角ばった氷の柱と、縁の雪、つらら
  for (const w of lv.walls) {
    const { a, b, open, cell } = w; if (!open || cell.mat === 'crumble') continue;
    const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, y = (a[1] + b[1]) / 2;
    let nx = Math.sign(mx - cell.x - 0.5), nz = Math.sign(mz - cell.z - 0.5); if (Math.abs(a[0] - b[0]) < 0.01) nz = 0; else nx = 0;
    if (nx + nz <= 0) continue; // 見えるのは +x と +z の面
    const tx = Math.abs(nz), tz = Math.abs(nx), at = (u, o) => [mx + tx * u + nx * o, mz + tz * u + nz * o];
    for (let i = 0; i < 3; i++) { const [px, pz] = at(-0.34 + i * 0.34 + R(-0.08, 0.08), -0.03); add('snow', dye(T(ball(R(0.13, 0.2), 8, 5), px, y - 0.17 - r() * 0.05, pz, 0, 0, 0, 1, 0.62, 1), '#f4faff')); }
    for (let i = 0; i < 3; i++) if (r() < 0.62) { const [px, pz] = at(R(-0.45, 0.45), 0.07), h = R(0.22, r() < 0.12 ? 1.5 : 0.75); add('ice', dye(T(cone(R(0.04, 0.085), h, 5), px, y - 0.2 - h / 2, pz, Math.PI), '#d4f4ff'));
      const u = (px - mx) * tx + (pz - mz) * tz, tri = new THREE.ConeGeometry(0.11, h * 1.35, 3), [sx, sz] = at(u + (nx ? -0.16 : 0.16), 0.012); tri.scale(nx ? 0.02 : 1, 1, nz ? 0.02 : 1); shadows.push(clean(T(tri, sx, y - 0.3 - h * 0.67, sz, Math.PI))); }
    if (r() < 0.2) { const [px, pz] = at(R(-0.3, 0.3), 0.02), h = R(0.7, 2.2), top = y - R(0.8, 2.2); if (top - h > SEA - 1) add('ice', dye(T(cylg(R(0.12, 0.3), 0.04, h, 5), px, top - h / 2, pz, 0, r() * 6), r() < 0.5 ? '#3f86b8' : '#6fb8dc')); }
    if (y - SEA < 16) for (let i = 0; i < 2; i++) { const [px, pz] = at(R(-0.5, 0.5), R(0.15, 0.7)), h = R(0.35, 1.2); add('ice', dye(T(cone(R(0.25, 0.55), h, 5), px, SEA + h * 0.3, pz, R(-0.3, 0.3), r() * 6, R(-0.3, 0.3)), r() < 0.5 ? '#a8e0f4' : '#5aa4d4')); }
  }
  // 手すりに積もった雪
  for (const q of lv.rails) {
    const along = q.e[0] >= q.e[2] ? [q.u, q.e[0]] : [q.w, q.e[2]], n = Math.max(1, Math.round(along[1] * 2 / 0.3));
    for (let i = 0; i < n; i++) { if (r() < 0.25) continue; const k = ((i + 0.5) / n * 2 - 1) * along[1], a = along[0];
      add('snow', dye(T(ball(R(0.07, 0.11), 7, 5), q.c[0] + a[0] * k, q.c[1] + a[1] * k + q.e[1], q.c[2] + a[2] * k, 0, 0, 0, 1, 0.5, 1), '#f6fbff')); }
  }
  // 角の灯り。暖かい色で道の行き先を示す
  for (const [x, y, z] of [[4.14, 13.55, 3.6], [3.5, 13.55, 4.14], [14.14, 13.55, 3.4], [15.14, 11.55, 12.6], [10.6, 11.55, 13.14], [25.14, 11.55, 12.4], [21.4, 11.55, 13.1], [26.14, 8.55, 16.4], [28.14, 7.15, 24], [22, 7.15, 29.14], [27, 7.15, 29.14], [8.14, 4.15, 28.6], [3.6, 4.15, 29.14], [9.14, 1.35, 31], [9.14, 1.35, 33.6], [3, 1.35, 34.14], [8, 1.35, 34.14]]) {
    add('matte', rod([x - 0.14, y + 0.36, z - 0.14], [x + 0.06, y + 0.36, z + 0.06], 0.025, '#2a1c18')); lantern(x + 0.06, y, z + 0.06);
  }

  // ---- 灯台の島 ----
  isle(-3.6, -1.6, 2.6, 12.6, 3);
  {
    const x = -4, z = -2, y = 12.5, H = 4.4;
    for (let i = 0; i < 5; i++) add('matte', dye(T(cylg(0.95 - (i + 1) * 0.08, 0.95 - i * 0.08, H / 5, 16), x, y + (i + 0.5) * H / 5, z), i % 2 ? '#f2eee4' : '#c8362c'));
    add('matte', dye(T(cylg(0.82, 0.82, 0.14, 16), x, y + H + 0.07, z), '#2a2430'), dye(T(cone(0.7, 0.75, 16), x, y + H + 1.33, z), '#b02c28'), dye(T(ball(0.11), x, y + H + 1.75, z), '#e8c060'));
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; add('matte', rod([x + Math.cos(a) * 0.78, y + H + 0.1, z + Math.sin(a) * 0.78], [x + Math.cos(a) * 0.78, y + H + 0.5, z + Math.sin(a) * 0.78], 0.025, '#2a2430'), rod([x + Math.cos(a) * 0.46, y + H + 0.14, z + Math.sin(a) * 0.46], [x + Math.cos(a) * 0.46, y + H + 0.98, z + Math.sin(a) * 0.46], 0.03, '#2a2430')); }
    add('matte', dye(T(new THREE.TorusGeometry(0.78, 0.035, 5, 24), x, y + H + 0.5, z, Math.PI / 2), '#2a2430'));
    add('lamp', dye(T(cylg(0.4, 0.4, 0.75, 12), x, y + H + 0.55, z), '#ffd890'));
    for (const [a, h] of [[0.8, 1], [0.8, 2.8], [1.9, 1.9]]) { const k = 0.96 - h / H * 0.4; add('lamp', dye(T(boxg(0.2, 0.34, 0.06), x + Math.sin(a) * k, y + h, z + Math.cos(a) * k, 0, a), '#ffa848')); }
    // 番人の小屋と桟橋
    add('matte', dye(T(boxg(1.5, 1, 1.2), -2.1, 13.1, -2.9), '#7a3e30'), dye(T(cone(1.25, 0.8, 4), -2.1, 14, -2.9, 0, Math.PI / 4), '#32405e'), dye(T(boxg(0.2, 0.55, 0.2), -2.55, 14.25, -2.9), '#5a2c24'));
    add('snow', dye(T(cone(0.8, 0.4, 4), -2.1, 14.36, -2.9, 0, Math.PI / 4), '#eef6ff'));
    add('lamp', dye(T(boxg(0.36, 0.36, 0.05), -2.35, 13.15, -2.28), '#ffb45a'), dye(T(boxg(0.05, 0.55, 0.3), -1.33, 12.95, -2.8), '#ffb45a'));
    for (let i = 0; i < 14; i++) add('matte', dye(T(boxg(0.22, 0.08, 1.2), -2.4 + i * 0.25, 12.66, 0.6), i % 3 ? '#8a5c3a' : '#6e452c'));
    for (const i of [0, 1, 2]) for (const s of [-0.62, 0.62]) add('matte', rod([-2.3 + i * 1.5, 11.6, 0.6 + s], [-2.3 + i * 1.5, 13.1, 0.6 + s], 0.07, '#4a2e20'));
    add('matte', dye(T(cylg(0.24, 0.24, 0.55, 10), -3.2, 12.9, 0.3), '#8a4a2c'), dye(T(cylg(0.24, 0.24, 0.55, 10), -3.7, 12.9, 0.7), '#7a3e28'), dye(T(boxg(0.6, 0.45, 0.5), -4.4, 12.85, 0.5, 0, 0.4), '#a07040'));
    lantern(1.2, 13.35, 1.25);
    for (const [bx, bz] of [[-2.6, -0.1], [-4.6, -0.3], [-1.3, -1.9]]) { add('matte', dye(T(cylg(0.3, 0.3, 0.7, 12), bx, 12.98, bz), '#8a4a26')); for (const h of [-0.2, 0.2]) add('matte', dye(T(new THREE.TorusGeometry(0.31, 0.028, 4, 16), bx, 12.98 + h, bz, Math.PI / 2), '#2a2430')); }
    for (const [cx, cz] of [[-1.9, 0.9], [0.4, 0.9]]) for (let i = 0; i < 3; i++) add('matte', dye(T(new THREE.TorusGeometry(0.3 - i * 0.05, 0.055, 6, 20), cx, 12.74 + i * 0.09, cz, Math.PI / 2), i % 2 ? '#c8a060' : '#a8824a'));
    for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) { const x0 = -2.3 + i * 1.5 + k * 0.1875, y = (q) => 13.05 - Math.sin(q / 8 * Math.PI) * 0.3; add('matte', rod([x0, y(k), 1.22], [x0 + 0.1875, y(k + 1), 1.22], 0.035, '#c8a060')); }

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.14, 19, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float y; varying vec3 vN, vV; void main() { y = uv.y; vN = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.); vV = -m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float y; varying vec3 vN, vV; void main() { float e = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1., .72, .36) * pow(max(1. - y, 0.), 1.3) * pow(e, 1.5) * 1.25, 1.); }' }));
    beam.geometry.rotateZ(-Math.PI / 2); beam.geometry.translate(9.5, 0, 0); beam.position.set(x, y + H + 0.55, z); beam.userData.fx = true; beam.castShadow = false; group.add(beam);
    const back = new THREE.Mesh(beam.geometry, beam.material); back.rotation.y = Math.PI; back.userData.fx = true; back.castShadow = false; beam.add(back);
    anim.push((t) => { beam.rotation.y = U.beam.value = t * 0.55; });
  }

  // ---- ペンギンの高台 ----
  isle(5.6, 6.6, 2.5, 9.6, 11);
  // ---- アザラシの岩棚と、氷の洞窟 ----
  isle(16.8, 3.6, 2.4, 9, 23);
  isle(23.6, 5.4, 3.3, 10.2, 29);
  {
    // 洞窟の口。氷の塊を弓なりに積む
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, x = 23.6 - Math.cos(a) * 3, y = 10.2 + Math.sin(a) * 3.9, z = 5.6; add('ice', dye(T(new THREE.DodecahedronGeometry(R(0.62, 0.85), 0), x, y, z, r() * 3, r() * 3), i % 3 ? '#5fb0dc' : '#a4e0f6')); add('snow', dye(T(ball(0.5, 8, 5), x, y + 0.55, z - 0.1, 0, 0, 0, 1, 0.4, 1), '#eaf6ff'));
      if (i > 2 && i < 10) { const h = R(0.6, 1.3); add('ice', dye(T(cone(0.13, h, 5), x, y - 0.55 - h / 2, z + 0.3, Math.PI), '#e0f8ff')); } }
    add('ice', dye(T(ball(3, 14, 10), 23.6, 10.2, 4.1, 0, 0, 0, 1, 1.2, 0.3), '#051a38'));
    for (let i = 0; i <= 9; i++) { const a = (0.12 + i / 9 * 0.76) * Math.PI; add('glow', dye(T(new THREE.OctahedronGeometry(0.16), 23.6 - Math.cos(a) * 2.1, 10.2 + Math.sin(a) * 2.7, 5.1, 0, 0, 0, 1, R(1.5, 2.8), 1), i % 2 ? '#1c7a9a' : '#4a3a9a')); }
    crystal(22.3, 10.1, 5.7, 2.2, '#38d8ff'); crystal(24.8, 10.1, 5.5, 1.7, '#8a6cff'); crystal(23.6, 10.1, 5.2, 2.6, '#40f0d0');
    // 洞窟の奥の焚き火と、口に下がる灯り
    add('glow', dye(T(ball(1.5, 16, 10), 23.6, 10.2, 4.95, 0, 0, 0, 1, 1.25, 0.08), '#5a1e04'), dye(T(ball(0.85, 14, 8), 23.6, 10.2, 5.15, 0, 0, 0, 1, 1.2, 0.08), '#a84408'));
    for (const [dx, h, k] of [[0, 1, 1], [-0.28, 0.65, 0.8], [0.3, 0.75, 0.8]]) add('lamp', dye(T(cone(0.24 * k, h, 7), 23.6 + dx, 10.3 + h / 2, 6.3), dx ? '#ff7a18' : '#ffc040'));
    for (const a of [0.5, -0.5, 1.6]) add('matte', dye(T(cylg(0.09, 0.09, 1, 7), 23.6, 10.3, 6.3, Math.PI / 2, a), '#6a3a1c'));
    for (const [lx, ly] of [[21.9, 11.9], [25.3, 11.9]]) { add('matte', rod([lx, ly + 0.5, 6.2], [lx, ly + 1.2, 5.9], 0.03, '#2a1c18')); lantern(lx, ly, 6.3, 1.8); }
    crystal(26.6, 10.1, 7, 1.4, '#38d8ff'); crystal(20.6, 10.1, 6.8, 1.1, '#8a6cff');
  }
  isle(17.4, 15.4, 1.7, 7.4, 31);
  crystal(17.3, 7.35, 15.2, 2.6, '#38d8ff'); crystal(18.3, 7.35, 16.3, 1.3, '#40f0d0');
  isle(28.8, 10.6, 1.6, 7.2, 37); crystal(28.8, 7.15, 10.6, 2.4, '#8a6cff');
  isle(29.4, 17.4, 1.4, 5.4, 43); crystal(29.4, 5.35, 17.4, 1.8, '#38d8ff');

  // ---- 氷に閉ざされた帆船 ----
  isle(12.6, 17.6, 2.3, 2.2, 47);
  {
    const G = [], L = [], put = (g) => G.push(g);
    const hg = new THREE.BoxGeometry(7.4, 1.8, 2.2, 16, 4, 4), p = hg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = x / 3.7, narrow = (1 - cl((k - 0.25) / 0.75) ** 2 * 0.96) * (1 - cl((-k - 0.7) / 0.3) * 0.25), keel = 0.45 + 0.55 * cl((y + 0.9) / 1.1); p.setXYZ(i, x, y + Math.max(0, k) ** 2 * 0.7 + Math.max(0, -k - 0.4) ** 2 * 1.2, p.getZ(i) * narrow * keel); }
    const hc = clean(hg); hc.computeVertexNormals(); put(paintG(hc, (x, y) => lin(Math.floor((y + 3) * 4) % 2 ? '#8a5030' : '#6a3a24').lerp(lin('#c8e8fa'), cl((-y - 0.35) / 0.4))));
    put(dye(T(boxg(5.6, 0.1, 1.85), -0.4, 0.93, 0), '#b07c4c'));
    put(dye(T(boxg(1.7, 0.95, 1.7), -2.7, 1.55, 0), '#7a4428')); put(dye(T(boxg(1.95, 0.14, 1.95), -2.7, 2.08, 0), '#eef6ff'));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) L.push(dye(T(boxg(0.22, 0.28, 0.06), -3.2 + i * 0.5, 1.6, s * 0.87), '#ffb050'));
    for (const i of [-0.45, 0.15, 0.75]) L.push(dye(T(boxg(0.06, 0.3, 0.3), -3.57, 1.6, i - 0.15), '#ffb050'));
    for (let i = 0; i < 6; i++) L.push(dye(T(ball(0.09, 8, 6), -1.4 + i * 0.8, 0.35, 1.06 - Math.max(0, i - 3) * 0.2), '#ffc468'));
    for (let i = 0; i < 18; i++) for (const s of [-1, 1]) { const x = -3.4 + i * 0.36, w = 1.06 * (1 - cl((x / 3.7 - 0.25) / 0.75) ** 2 * 0.96); put(rod([x, 0.95, s * w], [x, 1.3, s * w], 0.03, '#4a2a1c')); }
    for (const [mx, H] of [[-1.3, 6.2], [0.6, 7.4], [2.4, 5.4]]) {
      put(rod([mx, 0.9, 0], [mx, 0.9 + H, 0], 0.09, '#5a3622', 7));
      for (const [k, w] of [[0.42, 1.55], [0.66, 1.2], [0.88, 0.8]]) {
        const y = 0.9 + H * k; put(rod([mx, y, -w], [mx, y, w], 0.05, '#5a3622')); put(rod([mx, y + 0.07, -w], [mx, y + 0.07, w], 0.055, '#f4faff'));
        const sail = new THREE.PlaneGeometry(w * 1.8, H * 0.17, 10, 4), sp = sail.attributes.position;
        for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) / (w * 0.9), v = sp.getY(i) / (H * 0.085), x = 0.4 * (1 - u * u) * (1 - v * v * 0.6), ragged = v < -0.9 ? Math.abs(Math.sin(u * 9 + mx * 3)) * H * 0.06 : 0; sp.setXYZ(i, mx + x, y - H * 0.095 + sp.getY(i) + ragged, -sp.getX(i)); }
        const sc = clean(sail); sc.computeVertexNormals(); put(paintG(sc, (x, yy, z) => lin('#fdf6ee').lerp(lin('#b4c4e4'), 0.5 + 0.5 * Math.sin(z * 6))));
        const back = sc.clone(); const bp = back.attributes.position; for (let i = 0; i < bp.count; i += 3) { const a = [bp.getX(i + 1), bp.getY(i + 1), bp.getZ(i + 1)]; bp.setXYZ(i + 1, bp.getX(i + 2), bp.getY(i + 2), bp.getZ(i + 2)); bp.setXYZ(i + 2, ...a); } back.computeVertexNormals(); put(back);
        for (let i = 0; i < 5; i++) { const z = -w + 0.2 + i * (w * 2 - 0.4) / 4, h = R(0.12, 0.4); put(dye(T(cone(0.035, h, 4), mx, y - h / 2, z, Math.PI), '#e6fbff')); }
      }
      put(rod([mx, 0.9 + H, 0], [mx + 1.7, 1.1, 0], 0.018, '#2c2030', 3)); put(rod([mx, 0.9 + H, 0], [mx - 1, 0.95, 1], 0.018, '#2c2030', 3)); put(rod([mx, 0.9 + H, 0], [mx - 1, 0.95, -1], 0.018, '#2c2030', 3));
      L.push(dye(T(ball(0.13), mx + 0.16, 0.9 + H * 0.3, 0), '#ffb050'));
    }
    put(rod([3.2, 1.6, 0], [5.3, 2.5, 0], 0.07, '#5a3622'));
    const M = new THREE.Matrix4().compose(V3(12.6, 2.9, 17.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0.78, 0.07, 'YXZ')), V3(1.05, 1.05, 1.05));
    add('matte', ...G.map((g) => g.applyMatrix4(M))); add('lamp', ...L.map((g) => g.applyMatrix4(M)));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; add('ice', dye(T(cone(R(0.3, 0.6), R(1, 2.2), 5), 12.6 + Math.cos(a) * 3, 2.1, 17.6 - Math.sin(a) * 2.6, R(-0.4, 0.4), r() * 6, R(-0.4, 0.4)), i % 2 ? '#8fd0ee' : '#cdeefc')); }
  }

  // ---- オーロラの丘（雪の丘ともみの木） ----
  const fir = (x, y, z, s) => { add('matte', dye(T(cylg(0.09 * s, 0.12 * s, 0.4 * s, 6), x, y + 0.2 * s, z), '#4a2e22')); for (let i = 0; i < 3; i++) { add('matte', dye(T(cone((0.62 - i * 0.14) * s, 0.7 * s, 7), x, y + (0.65 + i * 0.4) * s, z, 0, i), '#14443e')); add('snow', dye(T(cone((0.34 - i * 0.07) * s, 0.3 * s, 7), x, y + (0.88 + i * 0.4) * s, z, 0, i), '#e4f2ff')); } };
  isle(-2.4, 23.6, 2.8, 4.8, 53); isle(10.6, 21.8, 1.5, 3.4, 59);
  for (const [x, z, s] of [[-3.6, 22.6, 1.5], [-1.6, 22, 1.1], [-3.8, 24.6, 1], [-1, 24.8, 0.8]]) fir(x, 4.75, z, s);
  fir(10.3, 3.35, 21.4, 1.2); fir(11.3, 3.35, 22.3, 0.8);
  add('matte', dye(T(boxg(1.1, 0.75, 0.9), -2.2, 5.15, 23.8), '#8a4430')); add('snow', dye(T(cone(0.95, 0.65, 4), -2.2, 5.85, 23.8, 0, Math.PI / 4), '#f0f8ff')); add('lamp', dye(T(boxg(0.3, 0.3, 0.05), -2.2, 5.2, 24.28), '#ffb45a'), dye(T(boxg(0.05, 0.3, 0.3), -1.63, 5.2, 23.8), '#ffb45a'));

  // ---- 朝焼けの氷原（ゴールの村） ----
  isle(-1.6, 31.6, 2.6, 2.1, 61);
  {
    const igloo = (x, y, z, s) => { const g = new THREE.SphereGeometry(s, 18, 9, 0, TAU, 0, Math.PI / 2), c = clean(g); add('snow', paintG(T(c, x, y, z), (px, py, pz) => lin(Math.floor((py - y) * 4.2) % 2 ? '#e2eefc' : '#f8fcff').multiplyScalar(Math.abs(Math.sin(Math.atan2(pz - z, px - x) * 7 + Math.floor((py - y) * 4.2))) < 0.18 ? 0.82 : 1)));
      add('snow', dye(T(new THREE.CylinderGeometry(s * 0.42, s * 0.42, s * 0.6, 12, 1, false, 0, Math.PI), x + s * 0.95, y, z, 0, 0, Math.PI / 2), '#eaf4ff')); add('lamp', dye(T(new THREE.CircleGeometry(s * 0.3, 12, 0, Math.PI), x + s * 1.27, y, z, 0, Math.PI / 2), '#ff9c40')); };
    igloo(-1.6, 2.05, 30.8, 1.25); igloo(-2.6, 2.05, 33.2, 0.8);
    for (const [x, z] of [[1.55, 29.4], [1.55, 34.45]]) { add('matte', rod([x, SEA, z], [x, 4.1, z], 0.1, '#6a4028', 7)); add('snow', dye(T(ball(0.16), x, 4.15, z), '#ffffff')); lantern(x, 3.7, z + 0.2, 1.3); }
    for (let i = 0; i <= 14; i++) { const u = i / 14, z = 29.4 + u * 5.05, y = 4 - Math.sin(u * Math.PI) * 0.7; add('lamp', dye(T(ball(0.07, 6, 5), 1.55, y, z), ['#ffb04a', '#ff6a6a', '#7ae0ff'][i % 3])); if (i) { const v = (i - 1) / 14; add('matte', rod([1.55, 4.08 - Math.sin(v * Math.PI) * 0.7, 29.4 + v * 5.05], [1.55, y + 0.08, z], 0.012, '#2a1c18', 3)); } }
  }
  isle(5.4, 37.2, 1.7, 0.7, 67); isle(14.4, 33.4, 1.5, 0.6, 71); isle(30.6, 24.6, 1.6, 1.1, 73); isle(24, 32.6, 1.8, 0.9, 79);

  // 海に浮かぶ流氷
  const floes = [];
  for (let i = 0; i < 900 && floes.length < 120; i++) {
    const x = R(-24, 52), z = R(-22, 58), s = 0.3 + r() ** 2 * 1.7;
    if (inBay(x, z, s + 0.5) || Math.hypot(x + 19, z + 6) < 6 + s || Math.hypot(x + 7.2, z - 28.6) < 5 + s || nearCell(x, z, s + 1.8) || isles.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + s + 0.8) || floes.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + s + 0.4)) continue;
    floes.push([x, z, s]);
  }
  for (const [x, z, s] of floes) {
    const n = 6 + Math.floor(r() * 3), g = cylg(s, s * 1.08, 0.26, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.22 * Math.sin(a * 2 + x) + 0.12 * Math.sin(a * 5 + z); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    add('snow', paintG(clean(T(g, x, SEA + 0.07, z, 0, r() * 6)), (px, py) => lin(py > SEA + 0.15 ? '#b9d4f2' : '#3f9cc8')));
    if (s > 1.1 && r() < 0.45) { const h = R(0.8, 2.2); add('ice', dye(T(cone(s * 0.45, h, 5), x + R(-0.3, 0.3), SEA + h / 2, z + R(-0.3, 0.3), 0, r() * 6, R(-0.2, 0.2)), '#9ad8f2')); }
  }

  for (const [x, z, s] of floes) if (s > 0.6) for (let i = 0; i < 3; i++) { const a = r() * TAU, k = s * R(0.15, 0.6); add('snow', dye(T(ball(s * R(0.15, 0.32), 7, 5), x + Math.cos(a) * k, SEA + 0.2, z + Math.sin(a) * k, 0, 0, 0, 1, 0.55, 1), '#eef6ff')); }

  // ---- 生き物 ----
  const matte = phys({ vertexColors: true, roughness: 0.6, clearcoat: 0.3, emissive: lin('#0c1220') });
  const DUM = new THREE.Object3D();
  const many = (geo, n, place, cast = true) => { const m = new THREE.InstancedMesh(geo, matte, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    anim.push((t) => { for (let i = 0; i < n; i++) { const a = place(i, t); DUM.position.set(a[0], a[1], a[2]); DUM.rotation.set(0, a[3], a[4] || 0, 'YXZ'); DUM.scale.setScalar(a[5] || 1); DUM.updateMatrix(); m.setMatrixAt(i, DUM.matrix); } m.instanceMatrix.needsUpdate = true; }); return m; };
  const pg = penguinGeo();
  // 列になって輪を歩く: [中心x, 高さ, 中心z, 半径, 数, 大きさ]
  for (const [cx, y, cz, rad, n, s] of [[5.6, 9.6, 6.6, 1.7, 9, 1.15], [30.6, 1.1, 24.6, 1, 4, 1], [5.4, 0.7, 37.2, 1.05, 5, 1], [-1.4, 12.6, -0.2, 0.5, 2, 0.9]])
    many(pg, n, (i, t) => { const a = t * 0.32 / Math.max(0.8, rad) + i / n * TAU * 0.78; return [cx + Math.cos(a) * rad, y + Math.abs(Math.sin(t * 6 + i)) * 0.04, cz + Math.sin(a) * rad, -a, Math.sin(t * 6 + i) * 0.14, i % 4 === 3 ? s * 0.65 : s]; });
  // 立ち止まって見送るペンギン
  const stand = [[5.2, 9.6, 6.2, 0.9], [6, 9.6, 7, 1.1], [-0.2, 2.1, 32.4, 1.6], [-0.4, 2.1, 29.6, 1.2], [0.1, 2.1, 31.4, 1.5], [14.4, 0.6, 33.4, -2.6], [24, 0.9, 32.6, -2.4], [24.8, 0.9, 32.2, -2.8]];
  many(pg, stand.length, (i, t) => { const q = stand[i], hop = i > 1 && i < 5 ? Math.max(0, Math.sin(t * 5 + i * 2)) * 0.22 : 0; return [q[0], q[1] + hop, q[2], q[3] + Math.sin(t * 0.8 + i) * 0.4, 0, 1.1]; });
  const seals = [[16.4, 9, 3.2, 0.6], [17.8, 9, 4.6, -0.3], [14.4, 0.6, 33.9, 2], [24.4, 0.9, 33.2, 0.2], ...floes.filter((f) => f[2] > 1.2 && f[0] + f[1] > 24).slice(0, 4).map((f, i) => [f[0], SEA + 0.18, f[1], i * 1.7])];
  many(sealGeo(), seals.length, (i, t) => { const q = seals[i]; return [q[0], q[1], q[2], q[3] + Math.sin(t * 0.6 + i * 2) * 0.25, Math.sin(t * 1.4 + i) * 0.04, 1.1]; });

  // 遠くのクジラ。ときどき潮を吹いて、尾を上げる
  for (const [wx, wz, yaw, ph, size] of [[-19, -6, 2.36, 0, 1.4], [-6.6, 28, 2.36, 4.5, 1.25]]) {
    // クジラは紺の背と白いあご。胴は先細り、尾びれは三日月形
    const skin = (g) => paintG(clean(g), (x, y, z) => (y < 0.02 - z * 0.03 ? lin('#e4f2ff') : lin('#14305a').lerp(lin('#3c6a9c'), cl(y * 0.8))));
    const hull = new THREE.LatheGeometry([[0.01, -3.2], [0.28, -2.6], [0.62, -1.6], [1.05, -0.2], [1.25, 1.2], [1.12, 2.3], [0.7, 3], [0.01, 3.3]].map(([r, y]) => new THREE.Vector2(r, y)), 20); hull.rotateX(Math.PI / 2); hull.scale(1, 0.72, 1);
    const fluke = new THREE.Shape(); fluke.moveTo(0, 0); fluke.bezierCurveTo(0.5, 0.25, 1.4, 0.45, 1.9, 1.15); fluke.bezierCurveTo(1.1, 0.95, 0.4, 0.95, 0, 0.7); fluke.bezierCurveTo(-0.4, 0.95, -1.1, 0.95, -1.9, 1.15); fluke.bezierCurveTo(-1.4, 0.45, -0.5, 0.25, 0, 0);
    const fin = (s) => dye(T(ball(0.7, 10, 6), s * 1.45, 0.05, 1, 0, s * 0.6, -s * 0.25, 1.3, 0.12, 0.45), '#2c5688');
    const whale = new THREE.Group(), body = new THREE.Mesh(join([skin(hull), skin(T(cone(0.3, 0.75, 4), 0, 1.02, -0.9, -0.7, 0, 0, 0.3, 1, 1.3)), fin(1), fin(-1),
      dye(T(ball(0.1, 8, 6), 1.02, 0.2, 2.2), '#f4fbff'), dye(T(ball(0.1, 8, 6), -1.02, 0.2, 2.2), '#f4fbff')]), matte);
    const tail = new THREE.Mesh(join([dye(T(cylg(0.16, 0.34, 1.9, 10), 0, 0.85, 0), '#1c3c68'),
      paintG(clean(T(new THREE.ExtrudeGeometry(fluke, { depth: 0.14, bevelEnabled: false, curveSegments: 10 }), 0, 1.6, -0.07)), (x, y) => lin('#1c3c68').lerp(lin('#6aa0d0'), cl((y - 2.3) * 1.6)))]), matte);
    tail.position.set(0, -0.4, -3.3); body.position.y = SEA; whale.add(body, tail); whale.position.set(wx, 0, wz); whale.rotation.y = yaw; whale.scale.setScalar(size); group.add(whale);
    // 水ぎわの白波。輪にならないよう、ちぎれた泡を散らす
    const R = rng(91), bits = []; for (let i = 0; i < 46; i++) { const a = R() * Math.PI * 2, d = 1 + R() * 0.3; bits.push(clean(T(ball(0.1 + R() * 0.14, 6, 4), Math.cos(a) * 1.35 * d, 0, Math.sin(a) * 3.3 * d, 0, -a, 0, 0.45, 0.12, 1.6))); }
    for (let i = 0; i < 14; i++) bits.push(clean(T(ball(0.12, 6, 4), (R() - 0.5) * (1 + i * 0.12), 0, -3.6 - i * 0.28, 0, 0, 0, 1, 0.1, 1.8)));
    const foam = new THREE.Mesh(join(bits), new THREE.MeshBasicMaterial({ color: lin('#b8e8f8'), transparent: true, opacity: 0.6, depthWrite: false })); foam.position.y = SEA + 0.04; foam.userData.fx = true; whale.add(foam);
    anim.push((t) => { const k = 1 + 0.06 * Math.sin(t * 1.3 + ph); foam.scale.set(k, 1, 1 + (k - 1) * 0.5); });
    const spray = new THREE.InstancedMesh(ball(0.09, 6, 5), new THREE.MeshBasicMaterial({ color: lin('#bfeaff').multiplyScalar(1.3), transparent: true, opacity: 0.75, depthWrite: false }), 40); spray.userData.fx = true; spray.frustumCulled = false; whale.add(spray);
    anim.push((t) => { const k = (t + ph) % 9 / 9; body.position.y = SEA + 0.05 + Math.sin(cl(k / 0.55) * Math.PI) * 0.6; tail.position.y = -0.55 + Math.sin(cl((k - 0.5) / 0.35) * Math.PI) * 0.8; tail.rotation.x = Math.sin(cl((k - 0.5) / 0.35) * Math.PI) * 0.35;
      for (let i = 0; i < 40; i++) { const u = (k * 3.2 - 0.15 - i * 0.008), on = u > 0 && u < 1, a = i * 2.4; DUM.position.set(Math.cos(a) * u * (0.3 + i % 5 * 0.12), 0.7 + u * 5 - u * u * 3.4, 0.8 + Math.sin(a) * u * (0.3 + i % 5 * 0.12)); DUM.rotation.set(0, 0, 0); DUM.scale.setScalar(on ? 1 + u : 0.001); DUM.updateMatrix(); spray.setMatrixAt(i, DUM.matrix); } spray.instanceMatrix.needsUpdate = true; });
  }

  // ゴールの村を囲む流し灯籠と、空へ昇る灯籠
  {
    const water = [];
    for (let i = 0; i < 900 && water.length < 70; i++) {
      const x = R(-6, 16), z = R(28, 46);
      if (nearCell(x, z, 0.9) || Math.hypot(x + 7.2, z - 28.6) < 5 || isles.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.5) || floes.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.4) || water.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.1)) continue;
      water.push([x, z]);
    }
    const sky = Array.from({ length: 36 }, () => [R(-9, 0.5), R(25, 40), r(), R(0.25, 0.45)]);
    const n = water.length + sky.length;
    const paper = new THREE.InstancedMesh(cylg(0.15, 0.12, 0.27, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.15, 0.35), fog: false }), n);
    const halo = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: lin('#ff9a3a'), transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending }), water.length);
    for (const m of [paper, halo]) { m.frustumCulled = false; m.castShadow = false; group.add(m); }
    halo.userData.fx = true;
    anim.push((t) => {
      DUM.rotation.set(0, 0, 0);
      water.forEach(([x, z], i) => {
        const dx = x + Math.sin(t * 0.3 + i) * 0.2, y = SEA + 0.15 + Math.sin(t * 1.5 + i * 2) * 0.03;
        DUM.position.set(dx, y, z); DUM.scale.setScalar(1); DUM.updateMatrix(); paper.setMatrixAt(i, DUM.matrix);
        // 映りは画面の縦へ伸ばす
        DUM.position.set(dx + 0.35, SEA + 0.03, z + 0.35); DUM.rotation.y = Math.PI / 4; DUM.scale.set(0.3 + 0.05 * Math.sin(t * 3 + i), 1, 1.9); DUM.updateMatrix(); halo.setMatrixAt(i, DUM.matrix); DUM.rotation.y = 0;
      });
      sky.forEach(([x, z, ph, sp], i) => {
        const k = (ph + t * sp / 12) % 1;
        DUM.position.set(x - k * 1.5 + Math.sin(t * 0.7 + i) * 0.2, 1 + k * 9, z); DUM.scale.setScalar(Math.min(1, k * 8, (1 - k) * 5) * 1.2 + 0.001); DUM.updateMatrix(); paper.setMatrixAt(water.length + i, DUM.matrix);
      });
      paper.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
    });
  }

  // まとめて 1 材質 1 回で描く
  const mats = {
    ice: local(phys({ vertexColors: true, flatShading: true, roughness: 0.18, clearcoat: 1 }), 'berg', 'totalEmissiveRadiance += diffuseColor.rgb * (.16 + .2 * fbm(vP.xz * 1.3 + vP.y * .7)) + vec3(.18, .06, .07) * uDawn;'),
    snow: local(phys({ vertexColors: true, roughness: 0.85, sheen: 0.6, sheenColor: lin('#9ab8ff'), emissive: lin('#101c3c') }), 'isnow', ''),
    matte: local(phys({ vertexColors: true, roughness: 0.6, clearcoat: 0.3, emissive: lin('#0c1220') }), 'matte', ''),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) }),
    lamp: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.6, 2.6, 2.6), fog: false }),
  };
  for (const [k, l] of Object.entries(bags)) {
    const g = mergeGeometries(l.map((q) => { if (q.attributes.uv) q.deleteAttribute('uv'); return q.index ? q.toNonIndexed() : q; }));
    const m = new THREE.Mesh(g, mats[k]); if (k === 'glow' || k === 'lamp') m.castShadow = false; else shade(m); group.add(m);
  }

  const shade2 = new THREE.Mesh(join(shadows), new THREE.MeshBasicMaterial({ color: lin('#020c24'), transparent: true, opacity: 0.45, depthWrite: false }));
  shade2.userData.fx = true; shade2.castShadow = false; group.add(shade2);
  U.shelf.value = shelfMap(lv, isles);
  const sea = ocean(); sea.position.set(kit.mx, SEA, kit.mz); sea.userData.fx = true; group.add(sea);
  // シェーダーは海面の位置を装置の座標で引く
  sea.geometry.translate(kit.mx, -kit.mz, 0); sea.position.set(0, SEA, 0);
  group.traverse((o) => { o.userData.modern = true; });
}

const cl2 = (v) => Math.max(-0.43, Math.min(0.43, v));
// 崩れる床。割れた薄氷の破片で、すき間から下が見える
let crumbleMat, streakMat;
function crumble(c, kit) {
  crumbleMat ||= phys({ vertexColors: true, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.9, emissive: lin('#146a96'), emissiveIntensity: 0.55 });
  let n = c.x * 131 + c.z * 37;
  const rnd = () => { const s = Math.sin(++n * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const h = 0.475, rim = [[-h, -h], [0, -h], [h, -h], [h, 0], [h, h], [0, h], [-h, h], [-h, 0]].map(([x, z], i) => (i % 2 ? [x ? x : (rnd() - 0.5) * 0.4, z ? z : (rnd() - 0.5) * 0.4] : [x, z]));
  const mid = [(rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3];
  const parts = [0, 2, 3, 5, 6].map((s, k, a) => {
    const e = a[(k + 1) % a.length] || 8, pts = [mid]; for (let i = s; i <= e; i++) pts.push(rim[i % 8]);
    const cx = pts.reduce((q, p) => q + p[0], 0) / pts.length, cz = pts.reduce((q, p) => q + p[1], 0) / pts.length;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(cx + (x - cx) * 0.87, -(cz + (z - cz) * 0.87)))), { depth: 0.24 + rnd() * 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.11 + (k % 2) * 0.012, 0);
    return dye(g, k % 2 ? '#d8f6ff' : '#a6dcf4');
  });
  const m = new THREE.Mesh(join(parts), crumbleMat); m.receiveShadow = true;
  // 乗ると、割れる前に白い筋が中心から走る
  streakMat ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 2, 2.2) });
  const seg = [];
  for (let k = 0; k < 8; k++) {
    let a = k / 8 * TAU + rnd(), x = 0, z = 0;
    for (let i = 0; i < 4; i++) {
      a += (rnd() - 0.5) * 1.1; const nx = cl2(x + Math.cos(a) * 0.14), nz = cl2(z + Math.sin(a) * 0.14);
      const g = new THREE.BoxGeometry(Math.hypot(nx - x, nz - z) + 0.012, 0.012, 0.055 - i * 0.008); g.rotateY(-Math.atan2(nz - z, nx - x)); g.translate((x + nx) / 2, 0, (z + nz) / 2); seg.push(g);
      x = nx; z = nz;
    }
  }
  const streak = new THREE.Mesh(join(seg), streakMat); streak.position.y = 0.182; streak.visible = false; m.add(streak);
  kit.anim.push((t, w) => { streak.visible = !!c.touch; if (c.touch) { const k = Math.min((w.t - c.touch) / 0.6, 1); streak.scale.set(0.25 + 0.75 * k, 1, 0.25 + 0.75 * k); } });
  return m;
}

export default {
  retro: true,
  crumble, ground: -0.7, skirt: Infinity, thick: 0.3,
  dust: [-0.32, 0.075, '#e8f4ff'],
  floor: { main: ['#dce9fc', '#cfe0f8'], snow: ['#e4eefc', '#d2e2f8'], ice: ['#ffffff', '#c4d8f0'] },
  trim: { color: '#eafcff', roughness: 0.2, clearcoat: 1, emissive: '#5fd8ff', emissiveIntensity: 0.75 },
  rail: { color: '#8a5434', roughness: 0.55, clearcoat: 0.4 },
  mat(name) {
    if (name === 'ice') return local(phys({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }), 'floorice', ICE);
    return local(phys({ vertexColors: true, roughness: 0.82, sheen: 0.5, sheenColor: lin('#a8c4ff') }), 'snow', SNOW, { uTrack: { value: tracks() } });
  },
  side: () => local(phys({ color: '#ffffff', roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide }), 'cliff', CLIFF),
  sky(g, W, H, r, glow, disc) {
    const q = g.createLinearGradient(0, 0, 0, H); ['#050a24', '#12405a', '#061020'].forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 500; i++) disc(r() * W, r() * H * 0.6, 0.6 + r() * 1.4, `rgba(220,240,255,${0.3 + r() * 0.6})`);
  },
  build, goal, check,
  mood(t, w, env) {
    const b = env.ball?.position || w.ball, x = w.ball.x, z = w.ball.z;
    const to = Math.max(0.16 * sm(12, 26, z), sm(19, 7, x) * sm(22.5, 26, z));
    U.dawn.value += (to - U.dawn.value) * cl((env.dt || 0.016) * 1.6); U.t.value = t; U.focus.value.set(x, z);
    const d = U.dawn.value;
    env.sun.color.set('#b4ccff').lerp(lin('#ffbe94'), d); env.sun.intensity = mix(2.5, 3.1, d);
    env.fill.intensity = 0.55; env.fill.color.set('#3c6ad0').lerp(lin('#ffa0a8'), d); env.fill.groundColor.set('#0e4a5c').lerp(lin('#5a3060'), d);
    env.rim.color.set('#38e8a8').lerp(lin('#ff9060'), d);
    env.haze.color.set('#0a2a44').lerp(lin('#8a4058'), d); env.haze.near = 9; env.haze.far = 52;
  },
};
