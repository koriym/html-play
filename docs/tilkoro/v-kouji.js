import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const GY = 5.4; // 地面の高さ
const MAST = [-18, -28], JIB_Y = 31;
const PI = Math.PI;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (a) => new THREE.Vector3(...a);

// ---- 形の道具(色は頂点に持たせて 1 枚にまとめる) ----
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
function tint(src, color) {
  const g = src.index ? src.toNonIndexed() : src;
  C.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const at = (g, x, y, z, ry = 0, rx = 0, rz = 0) => g.applyMatrix4(M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
const bx = (l, w, h, d, x, y, z, color, ry = 0, rx = 0, rz = 0) => l.push(tint(at(new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz), color));
const cy = (l, r0, r1, h, x, y, z, color, n = 10, ry = 0, rx = 0, rz = 0) => l.push(tint(at(new THREE.CylinderGeometry(r0, r1, h, n), x, y, z, ry, rx, rz), color));
const ball = (l, r, x, y, z, color, w = 10, h = 7) => l.push(tint(at(new THREE.SphereGeometry(r, w, h), x, y, z), color));
// 2 点をつなぐ丸い棒
function bar(l, a, b, r, color, n = 6) {
  const d = V3(b).sub(V3(a)), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, n);
  Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(M4.compose(V3(a).add(V3(b)).multiplyScalar(0.5), Q, new THREE.Vector3(1, 1, 1)));
  l.push(tint(g, color));
}
// 雨の日は色を抜いて青灰色に寄せる
const WET = { value: 0 };
const SKYC = { value: new THREE.Color('#9fc4e0') }, SKYL = { value: new THREE.Color('#cfd8d0') }, CLOCK = { value: 0 };
const NOISE = `
const vec3 LAMP[7] = vec3[](vec3(-12.4, 15.5, 1.2), vec3(-6.6, 14.1, 9.4), vec3(-12.4, 16.3, -6.6), vec3(-9.6, 13.3, 3.2), vec3(-4.4, 11.5, 8.6), vec3(-14., 7.7, 6.), vec3(-2., 7.7, 2.));
float kh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float kn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kh(i), kh(i + vec2(1., 0.)), f.x), mix(kh(i + vec2(0., 1.)), kh(i + vec2(1.)), f.x), f.y); }
float kf(vec2 p){ return kn(p) * .55 + kn(p * 2.13 + 3.7) * .3 + kn(p * 4.71 + 9.1) * .15; }
float gloss(vec3 w){
  float sum = 0.;
  for (int i = 0; i < 7; i++) {
    float h = LAMP[i].y - w.y;
    if (h <= 0.) continue;
    vec2 d = w.xz - LAMP[i].xz - vec2(.707) * h * 1.3;
    float along = dot(d, vec2(.707)), perp = dot(d, vec2(-.707, .707)) + (kn(w.xz * 2.7) - .5) * .5;
    sum += exp(-perp * perp * 5. - along * along / (1. + h * .6)) + .25 * exp(-dot(w.xz - LAMP[i].xz, w.xz - LAMP[i].xz) / 5.) * step(h, 9.);
  }
  return sum * (.55 + .9 * kn(vec2(w.x + w.z, (w.x - w.z) * 3.) * 2.2));
}`;
const patch = (m, key, vert, head, parts) => {
  m.userData.soaked = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uWet: WET, uSky: SKYC, uLow: SKYL, uClock: CLOCK });
    sh.vertexShader = 'varying vec3 vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vK = ${vert};`);
    let f = 'varying vec3 vK; uniform float uWet, uClock; uniform vec3 uSky, uLow;\n' + NOISE + head + '\n' + sh.fragmentShader;
    for (const [at2, code] of Object.entries(parts)) f = f.replace(`#include <${at2}>`, `#include <${at2}>\n${code}`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
};
// 塗りのむら、どろはね、塗りのはがれ(はがれた所はさび色)
const grime = (m, key, s, amt, chip) => patch(m, key, 'position', '', {
  color_fragment: `
  vec3 q = vK * ${s.toFixed(2)};
  float g1 = kf(q.xz + q.y * .73), g2 = kf(q.xy * 2.3 + q.z * 1.9 + 11.);
  float dirt = smoothstep(.45, .8, g1) * ${amt.toFixed(2)};
  diffuseColor.rgb *= 1. + (g2 - .5) * ${(amt * 0.8).toFixed(2)};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .09, .045), dirt);
  float chip = smoothstep(.73, .76, kn(q.xy * 5.1 + q.z * 4.3) * .6 + kn(q.zy * 9.7) * .4) * ${chip.toFixed(2)};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .07, .03), chip);
  diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.3, .6, .1)) * vec3(.62, .85, 1.3), uWet * .55);`,
  roughnessmap_fragment: 'roughnessFactor = mix(clamp(roughnessFactor + dirt * .8 + chip * .4, 0., 1.), .12, uWet * .7);',
});
let PAINTED;
const painted = () => PAINTED || (PAINTED = grime(phys({ vertexColors: true, roughness: 0.55, metalness: 0.05, clearcoat: 0.25 }), 'kPaint', 1.7, 0.22, 0));
let MATS;
const matsOf = () => MATS || (MATS = {
  paint: grime(phys({ vertexColors: true, roughness: 0.3, metalness: 0.12, clearcoat: 0.8 }), 'kMachine', 2.1, 0.42, 1),
  glass: phys({ vertexColors: true, roughness: 0.03, metalness: 0.85, clearcoat: 1 }),
  rubber: grime(phys({ vertexColors: true, roughness: 0.92, metalness: 0 }), 'kRubber', 3.3, 0.35, 0),
  chrome: phys({ vertexColors: true, roughness: 0.16, metalness: 0.95 }),
  rust: grime(phys({ vertexColors: true, roughness: 0.62, metalness: 0.45 }), 'kRust', 2.6, 0.55, 1),
});
const kinds = () => ({ paint: [], glass: [], rubber: [], chrome: [], rust: [] });
const grouped = (lists, cast = true) => { const g = new THREE.Group(); for (const [n, l] of Object.entries(lists)) if (l.length) g.add(mesh(l, matsOf()[n], cast)); return g; };
const rb = (l, w, h, d, x, y, z, color, round = 0.08, ry = 0, rx = 0, rz = 0) => l.push(tint(at(new RoundedBoxGeometry(w, h, d, 1, Math.min(round, w / 2, h / 2, d / 2)), x, y, z, ry, rx, rz), color));

// 地面: 土くれの凹凸、砂利、水たまり、植えた芝と畑、川の波
let GROUND;
const groundMat = () => GROUND || (GROUND = patch(phys({ vertexColors: true, roughness: 0.92, metalness: 0 }), 'kGround', 'position', '', {
  color_fragment: `
  vec2 p = vK.xz;
  float grass = smoothstep(.02, .09, diffuseColor.g - diffuseColor.r);
  float water = step(diffuseColor.r * 2.2, diffuseColor.b);
  float soil = (1. - grass) * (1. - water);
  float warp = kf(p * .8);
  vec2 sp = p + vec2(warp, kf(p * .8 + 5.)) * .9;
  diffuseColor.rgb *= .74 + kf(sp * 1.1) * .52;
  float emb = kf(p * 3.4) - kf(p * 3.4 + vec2(.32, -.13));
  diffuseColor.rgb *= 1. + emb * 1.5 * soil;
  diffuseColor.rgb *= .9 + kn(p * 17.) * .2;
  vec2 c = floor(p * 6.5), o = fract(p * 6.5) - .5 - (vec2(kh(c), kh(c + 7.)) - .5) * .5;
  float rad = .12 + kh(c + 3.) * .22;
  float patchy = smoothstep(.44, .7, kf(p * .42 + 3.));
  float stone = smoothstep(rad, rad - .07, length(o)) * step(.45, kh(c + 13.)) * patchy * soil;
  float shade = clamp(dot(o, vec2(-.8, .6)) / rad, -1., 1.);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.2, .19, .18), vec3(.62, .55, .45), kh(c + 21.)) * (1. + shade * .65), stone);
  diffuseColor.rgb *= 1. - .35 * smoothstep(rad + .1, rad, length(o - vec2(.09, -.07))) * (1. - stone) * step(.45, kh(c + 13.)) * patchy * soil;
  float pn = kf(p * .33 + 7.) + (kn(p * 1.7) - .5) * .08;
  float flat_ = step(.985, normalize(cross(dFdx(vK), dFdy(vK))).y);
  float level = .75 - uWet * .06;
  float pool = 0.;
  for (int i = 0; i < 9; i++) { vec3 q = i == 0 ? vec3(24., 32., 2.6) : i == 1 ? vec3(34.5, 21.6, 2.2) : i == 2 ? vec3(-6.7, 12.3, 1.9) : i == 3 ? vec3(11.3, 8.5, 1.7) : i == 4 ? vec3(1., 16., 1.5) : i == 5 ? vec3(-23.8, -11.6, 2.4) : i == 6 ? vec3(-10.3, -12.3, 2.8) : i == 7 ? vec3(-22.3, -5., 1.8) : vec3(-14., 3., 2.4); vec2 d = p - q.xy; d = vec2(d.x - d.y, (d.x + d.y) * 1.5) * .707; pool = max(pool, 1. - length(d) / (q.z * .82) + (kf(p * 1.3) - .5) * .9 + (kn(p * 4.7) - .5) * .3); }
  float mud = max(smoothstep(level - .13, level + .01, pn) * .8, smoothstep(-.9, .1, pool)) * soil * flat_;
  float pud = smoothstep(.04, .24, pool) * soil * flat_;
  diffuseColor.rgb *= 1. - mud * .5;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .03, .022), pud);
  float gr = grass * (1. - step(34., max(-p.x, -p.y)));
  if (gr > 0.) {
    float tuft = kn(sp * 3.1) * .6 + kn(sp * 8.3) * .4;
    diffuseColor.rgb *= 1. + (tuft - .5) * .9 * gr;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .15, .07) * (.7 + kn(p * 9.) * .6), smoothstep(.55, .66, kf(sp * .36 + 20.)) * gr);
  }
  float away = (-58. - p.x - p.y) * .707;
  if (away > 68.) discard;
  if (grass > 0.) {
    vec2 rp = mat2(.94, .34, -.34, .94) * p;
    vec2 cell = floor(rp / vec2(5.2, 4.1));
    float k = kh(cell);
    vec3 field = k < .25 ? vec3(.34, .46, .1) : k < .45 ? vec3(.62, .52, .14) : k < .7 ? vec3(.17, .34, .09) : k < .82 ? vec3(.36, .22, .11) : diffuseColor.rgb;
    float out_ = step(34., max(-p.x, -p.y));
    float furrow = sin((k < .5 ? rp.x : rp.y) * 9.) * .5 + .5;
    diffuseColor.rgb = mix(diffuseColor.rgb, field * (.78 + furrow * .34) * (.85 + kf(p * 2.) * .3), grass * out_ * .85);
    vec2 edge = abs(fract(rp / vec2(5.2, 4.1)) - .5) * vec2(5.2, 4.1);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .43, .25), grass * out_ * step(min(vec2(5.2, 4.1).x * .5 - edge.x, 4.1 * .5 - edge.y), .12));
    diffuseColor.rgb *= 1. + (kn(p * 11.) - .5) * .45 * grass;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .9, .6), step(.93, kn(p * 7.3)) * step(.55, kf(p * .5)) * grass * (1. - out_));
  }
  float wave = kn(p * vec2(1.3, 2.6) + uClock * vec2(.3, .5)) - kn(p * vec2(2.9, 1.4) - uClock * vec2(.4, .2));
  diffuseColor.rgb *= 1. + wave * .18 * water;
  diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.3, .6, .1)) * vec3(.62, .85, 1.3), uWet * (.45 - .32 * grass)) * (1. - .35 * uWet);
  diffuseColor.rgb *= 1. - .6 * smoothstep(32., 66., away);`,
  roughnessmap_fragment: 'roughnessFactor = mix(mix(roughnessFactor, .2, max(uWet, mud * .55)), .04, max(pud, water));',
  emissivemap_fragment: `
  float mirror = max(pud, water * .45);
  float clouds = smoothstep(.35, .8, kf(p * .55 + vec2(uClock * .02, 0.)));
  float ring = 0.;
  if (uWet > .05) { vec2 rc = floor(p * 1.6), ro = fract(p * 1.6) - .5 - (vec2(kh(rc), kh(rc + 5.)) - .5) * .4; float ph = fract(uClock * .9 + kh(rc + 9.)); ring = smoothstep(.035, 0., abs(length(ro) - ph * .4)) * (1. - ph) * uWet; }
  totalEmissiveRadiance += mix(uSky * .55, uLow * .9, clouds) * water * .45 * (.45 + .25 * wave) + uLow * smoothstep(32., 66., away) * .45;
  if (pud > 0.) {
    vec2 m = vec2(p.x - p.y, p.x + p.y) * .707;
    float bend = (kn(p * 2.3) - .5) * .16;
    float beam = smoothstep(.13, .06, abs(fract(m.x * .85 + bend) - .5)) * smoothstep(.25, .55, kn(vec2(floor(m.x * .85 + bend) * 7.3, m.y * .5)));
    float brace = smoothstep(.05, .02, abs(fract((m.x + m.y * .6) * .7 + bend) - .5)) * .5;
    float deep = smoothstep(.08, .55, pool);
    vec3 sky = mix(uSky * .07, uSky * .3 + uLow * .12, smoothstep(.45, .75, kf(p * .9 + vec2(uClock * .02, 0.))));
    totalEmissiveRadiance += (mix(sky, vec3(.34, .07, .03), beam) * (.45 + .55 * deep) + uLow * brace * .3) * pud * (.9 + .15 * wave) + uLow * .22 * smoothstep(.02, .06, pool) * smoothstep(.16, .08, pool) * soil * flat_ * smoothstep(.45, .7, kn(p * 1.7 + 3.));
  } + uSky * ring * max(pud, water) * 1.4 + uSky * soil * uWet * smoothstep(.5, .75, kf(p * 1.4 + 2.)) * .08;
  totalEmissiveRadiance += vec3(1., .62, .26) * gloss(vK) * uWet * (.35 + .65 * max(pud, water));
  totalEmissiveRadiance += uLow * water * smoothstep(.3, .5, wave) * .25;`,
}));

// 掘った断面: 波打つ地層と、埋まった石
let STRATA;
const strataMat = () => STRATA || (STRATA = patch(phys({ vertexColors: true, roughness: 0.93, metalness: 0 }), 'kStrata', 'position', '', {
  color_fragment: `
  vec2 q = vec2(vK.x + vK.z, vK.y);
  float wavy = q.y + (kf(q * vec2(.45, 1.1)) - .5) * 1.3;
  float band = floor(wavy * 2.1);
  diffuseColor.rgb *= .72 + kh(vec2(band, 3.)) * .55;
  diffuseColor.rgb *= 1. - .4 * smoothstep(.1, 0., fract(wavy * 2.1));
  diffuseColor.rgb *= .78 + kf(q * 3.3) * .44;
  diffuseColor.rgb *= 1. + (kf(q * 4.) - kf(q * 4. + vec2(.2, -.3))) * 1.3;
  vec2 c = floor(q * 3.2), o = fract(q * 3.2) - .5 - (vec2(kh(c), kh(c + 7.)) - .5) * .5;
  float rad = .1 + kh(c + 3.) * .2, st = smoothstep(rad, rad - .08, length(o * vec2(1., 1.5))) * step(.72, kh(c + 13.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .45, .37) * (1. + o.y / rad * .5), st);
  diffuseColor.rgb *= 1. - .3 * smoothstep(1.4, -.4, q.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.3, .6, .1)) * vec3(.62, .85, 1.3), uWet * .5);`,
  roughnessmap_fragment: 'roughnessFactor = mix(roughnessFactor, .35, uWet);',
}));

// 通り道の轍。くの字の跡を 2 本
const bezier = (a, b, c) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
let TREAD;
function tracks(paths, y) {
  if (!TREAD) {
    const map = canvasTex(128, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = 'rgba(62,38,20,.5)'; g.fillRect(14, 0, s - 28, s);
      for (let k = 0; k < 4; k++) { const v = k * s / 4; g.fillStyle = 'rgba(42,24,12,.9)'; g.beginPath(); g.moveTo(18, v); g.lineTo(s / 2, v + 14); g.lineTo(s - 18, v); g.lineTo(s - 18, v + 13); g.lineTo(s / 2, v + 27); g.lineTo(18, v + 13); g.fill(); g.strokeStyle = 'rgba(255,224,170,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(18, v + 14); g.lineTo(s / 2, v + 29); g.lineTo(s - 18, v + 14); g.stroke(); }
      g.fillStyle = 'rgba(214,170,110,.75)'; g.fillRect(8, 0, 6, s); g.fillRect(s - 14, 0, 6, s);
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    TREAD = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  const pos = [], uv = [], idx = [];
  for (const pts of paths) for (const e of [-0.6, 0.6]) {
    let len = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1, nx = -dz / n, nz = dx / n;
      if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const base = pos.length / 3;
      for (const [s, u] of [[-0.28, 0], [0.28, 1]]) { pos.push(pts[i][0] + nx * (e + s), y, pts[i][1] + nz * (e + s)); uv.push(u, len / 1.1); }
      if (i) idx.push(base - 2, base - 1, base, base - 1, base + 1, base);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = fx(new THREE.Mesh(g, TREAD)); m.receiveShadow = true; m.renderOrder = -1; return m;
}

// 塔の窓ガラス。向かいの町と空が映る
let GLASST;
const glassTower = () => GLASST || (GLASST = patch(phys({ vertexColors: true, roughness: 0.04, metalness: 0.6, clearcoat: 1 }), 'kGlass', '(modelMatrix * vec4(position, 1.)).xyz', '', {
  emissivemap_fragment: `
  float along = vK.x - vK.z;
  float roof = 13. + kh(vec2(floor(along * .9), 1.)) * 5. + kh(vec2(floor(along * 2.3), 2.)) * 1.6;
  vec2 pane = vec2(floor(along * 1.8), floor(vK.y * .9));
  vec3 sky = mix(uLow * 1.15, uSky * .75, smoothstep(10., 22., vK.y + (kh(pane) - .5) * 5.));
  float puff = smoothstep(.45, .8, kf(vec2(along * .45 + uClock * .03, vK.y * .8)));
  sky = mix(sky, uLow * 1.45 + .08, puff * .6);
  vec2 wc = floor(vec2(along * 3.6, vK.y * 2.8));
  vec3 city = mix(vec3(.1, .13, .17), vec3(.42, .26, .17), kh(vec2(floor(along * .9), 4.))) * (.7 + .5 * step(.6, kh(wc)));
  city = mix(city, uLow, .22);
  vec3 refl = mix(city, sky, smoothstep(roof - .08, roof + .08, vK.y));
  float sheen = smoothstep(.86, 1., sin((along + vK.y * 1.2) * 1.15) * .5 + .5);
  float glint = exp(-pow(along + 4. + (vK.y - 18.) * .7, 2.) * .35);
  totalEmissiveRadiance += refl * (.4 + .2 * kh(pane + 7.)) + uLow * sheen * .3 + uLow * vec3(1.3, .95, .6) * glint * .7 * step(roof, vK.y);`,
}));
const mesh = (list, mat = painted(), cast = true) => { const m = new THREE.Mesh(mergeGeometries(list, false), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const pillarVert = 'varying vec3 vN, vV; varying float vH; void main() { vH = uv.y; vN = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
// 輪郭で 0 になる sin² の明るさを、上へ向かって消す
const pillarMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color('#ffc93c').multiplyScalar(1.25) } },
  vertexShader: pillarVert,
  fragmentShader: 'uniform vec3 uColor; varying vec3 vN, vV; varying float vH; void main() { float c = dot(normalize(vN), normalize(vV)), a = c * c * pow(max(0., 1. - vH), 1.3) * smoothstep(0., .08, vH); gl_FragColor = vec4(uColor, a * .85); }' });
const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color('#ffd08a') }, uOn: { value: 0 } },
  vertexShader: pillarVert,
  fragmentShader: 'uniform vec3 uColor; uniform float uOn; varying vec3 vN, vV; varying float vH; void main() { float c = abs(dot(normalize(vN), normalize(vV))), a = c * c * c * pow(max(0., vH), 1.7) * (1. - smoothstep(.93, 1., vH)); gl_FragColor = vec4(uColor, a * uOn * .5); }' });
const glowMat = (color, o = 0.6) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
const fx = (m) => { m.userData.fx = true; return m; };

// ---- 床の絵(4×4 の大きさに 1 枚) ----
function speck(g, s, r, n, cols, a, b) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const w = a + r() * (b - a); g.beginPath(); g.ellipse(r() * s, r() * s, w, w * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); }
}
const FLOOR = {
  nest(g, s, r) { // 土と轍
    g.fillStyle = '#b08256'; g.fillRect(0, 0, s, s); speck(g, s, r, 900, ['#9c7048', '#c49567', '#8a6240', '#d0a878'], 1, 7);
    for (const y of [s * 0.3, s * 0.62]) { g.fillStyle = 'rgba(80,52,30,.35)'; g.fillRect(0, y - 16, s, 32); g.strokeStyle = '#6f4a2e'; g.lineWidth = 7; for (let x = 0; x < s; x += 26) { g.beginPath(); g.moveTo(x, y - 15); g.lineTo(x + 13, y); g.lineTo(x, y + 15); g.stroke(); } }
  },
  table(g, s, r) { // 敷き鉄板
    g.fillStyle = '#7d848a'; g.fillRect(0, 0, s, s); speck(g, s, r, 300, ['#6c7278', '#8d949a', '#8a6a52'], 1, 9);
    g.strokeStyle = '#a9b1b7'; g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = (i + 0.5) * s / 12, y = (j + 0.5) * s / 12, d = (i + j) & 1 ? 1 : -1; g.beginPath(); g.moveTo(x - 9, y - 9 * d); g.lineTo(x + 9, y + 9 * d); g.stroke(); }
    g.strokeStyle = '#3f4549'; g.lineWidth = 8; g.strokeRect(0, 0, s, s); g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.stroke();
    g.fillStyle = '#2f3438'; for (const x of [28, s / 2 - 28, s / 2 + 28, s - 28]) for (const y of [28, s - 28]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  },
  cloth(g, s, r) { // 砂利と注意の帯
    g.fillStyle = '#b9ad98'; g.fillRect(0, 0, s, s); speck(g, s, r, 1600, ['#8f877a', '#d8cfbc', '#a39884', '#76706a'], 2, 7);
  },
  cloud(g, s, r) { // 打ちたての床(こての弧)
    g.fillStyle = '#cfd0cb'; g.fillRect(0, 0, s, s); speck(g, s, r, 500, ['#c4c6c2', '#d8d9d4'], 1, 14);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, q = 40 + r() * 70, a = r() * 6; g.beginPath(); g.arc(x, y, q, a, a + 1.6); g.stroke(); }
    g.strokeStyle = '#8f928e'; g.lineWidth = 4; g.strokeRect(0, 0, s, s);
  },
  leaf(g, s, r) { // 足場板(すき間と滑り止め)
    g.fillStyle = '#3c2c1e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { const y = i * s / 8; g.fillStyle = ['#d9a25e', '#c8904e', '#e3b06c'][i % 3]; g.fillRect(0, y + 3, s, s / 8 - 6); g.strokeStyle = 'rgba(110,70,35,.5)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); const yy = y + 8 + r() * (s / 8 - 16); g.moveTo(0, yy); g.bezierCurveTo(s * 0.3, yy + 8, s * 0.7, yy - 8, s, yy); g.stroke(); } }
    g.fillStyle = '#5b646c'; for (const x of [6, s / 2]) g.fillRect(x, 0, 14, s);
  },
  station(g, s) { // 格子の踊り場
    g.fillStyle = '#39424a'; g.fillRect(0, 0, s, s); g.strokeStyle = '#aab4bc'; g.lineWidth = 6;
    for (let i = 0; i <= 16; i++) { const k = i * s / 16; g.beginPath(); g.moveTo(k, 0); g.lineTo(k, s); g.stroke(); }
    for (let i = 0; i <= 6; i++) { const k = i * s / 6; g.lineWidth = 9; g.beginPath(); g.moveTo(0, k); g.lineTo(s, k); g.stroke(); }
    g.strokeStyle = '#f2b51c'; g.lineWidth = 26; g.strokeRect(0, 0, s, s);
  },
  parlor(g, s, r, plain) { // さび止め色の鉄骨
    g.fillStyle = '#9c3624'; g.fillRect(0, 0, s, s); speck(g, s, r, 320, ['#922f1e', '#a63d29', '#973520', '#86301f'], 6, 18);
    for (let i = 0; i < 13; i++) { const x = r() * s, y = r() * s, q = 14 + r() * 32; for (let k = 0; k < 18; k++) { const a = r() * 7, d = r() * r() * q; g.fillStyle = ['rgba(92,42,18,.5)', 'rgba(150,76,28,.42)', 'rgba(58,26,14,.45)', 'rgba(196,112,44,.35)'][k % 4]; g.beginPath(); g.arc(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d, 4 + r() * 8, 0, 7); g.fill(); } }
    for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s, a = -0.5 + r() * 0.4 + (i % 7 ? 0 : 1.6), len = 10 + r() * 60; g.strokeStyle = i % 4 ? 'rgba(240,196,170,.55)' : 'rgba(60,20,12,.55)'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); }
    if (plain) return;
    for (let i = 0; i < 4; i++) { const x = i * s / 4 + 4; g.fillStyle = 'rgba(48,16,10,.8)'; g.fillRect(x - 3, 0, 16, s); for (let y = 0; y < s; y += 9) { g.fillStyle = '#8b5a48'; g.beginPath(); g.ellipse(x + 5 + (r() - 0.5) * 2, y, 6.5, 7, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(240,200,170,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 4, y - 1, 5, 2.6, 4.9); g.stroke(); } }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const dx of [34, s / 4 - 20]) { const x = i * s / 4 + dx, y = j * s / 4 + 30;
      g.fillStyle = 'rgba(40,10,6,.6)'; g.beginPath(); g.ellipse(x + 6, y + 8, 13, 11, 0.7, 0, 7); g.fill();
      g.fillStyle = 'rgba(120,60,28,.8)'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
      g.fillStyle = '#a9675a'; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * 1.047 + i + j) * 9, y + Math.sin(k * 1.047 + i + j) * 9); g.fill();
      g.fillStyle = 'rgba(255,214,190,.8)'; g.beginPath(); g.arc(x - 3, y - 3, 3.5, 0, 7); g.fill(); }
  },
  court(g, s, r) { // 屋上のタイル(花の輪)
    const n = 8, w = s / n; g.fillStyle = '#b9a88c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const ring = Math.floor(Math.hypot(i - 3.5, j - 3.5)); g.fillStyle = ['#e2793f', '#f3c65a', '#f4ecd8', '#3f8f8a', '#d9e4cf', '#2f6f86'][ring] || '#3f8f8a'; const x = i * w + 3, y = j * w + 3, q = w - 6; g.fillRect(x, y, q, q);
      const sh = g.createLinearGradient(x, y, x + q, y + q); sh.addColorStop(0, `rgba(255,255,255,${0.05 + r() * 0.2})`); sh.addColorStop(1, `rgba(70,40,20,${r() * 0.18})`); g.fillStyle = sh; g.fillRect(x, y, q, q);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x, y, q, 4); g.fillRect(x, y, 4, q); g.fillStyle = 'rgba(80,55,35,.45)'; g.fillRect(x, y + q - 4, q, 4); g.fillRect(x + q - 4, y, 4, q);
      for (let k = 0; k < 9; k++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(90,60,30,.16)'; g.beginPath(); g.arc(x + 6 + r() * (q - 12), y + 6 + r() * (q - 12), 1 + r() * 2.5, 0, 7); g.fill(); } }
  },
  main(g, s, r) { g.fillStyle = '#b79a72'; g.fillRect(0, 0, s, s); speck(g, s, r, 700, ['#a3865f', '#c8ae86'], 1, 7); },
};
const FLOOR_LOOK = { nest: { roughness: 0.95 }, table: { roughness: 0.42, metalness: 0.55 }, cloth: { roughness: 0.9 }, cloud: { roughness: 0.3, clearcoat: 0.5 }, leaf: { roughness: 0.7 }, station: { roughness: 0.35, metalness: 0.5 }, parlor: { roughness: 0.5, metalness: 0.25 }, court: { roughness: 0.18, clearcoat: 1 }, main: { roughness: 0.9 } };
const mats = {};
function floorMat(name) {
  if (mats[name]) return mats[name];
  if (name === 'drum') { // 樽の内側。らせんの羽根が回る
    const map = canvasTex(512, (g, s) => { g.fillStyle = '#7b848c'; g.fillRect(0, 0, s, s); g.strokeStyle = '#f2a21c'; g.lineWidth = 46; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * s / 2, 0); g.lineTo(i * s / 2 + s / 2, s); g.stroke(); } g.strokeStyle = 'rgba(40,44,50,.5)'; g.lineWidth = 6; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * s / 2 + 34, 0); g.lineTo(i * s / 2 + s / 2 + 34, s); g.stroke(); } });
    return (mats[name] = phys({ map, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide }));
  }
  const n = FLOOR[name] ? name : 'main', r = rng(n.length * 31 + n.charCodeAt(0));
  const map = canvasTex(512, (g, s) => FLOOR[n](g, s, rng(n.charCodeAt(0) * 7)));
  return (mats[name] = phys({ map, vertexColors: true, ...FLOOR_LOOK[n], ...(n === 'court' && { bumpMap: map, bumpScale: 1.6 }), ...(n === 'parlor' && { bumpMap: map, bumpScale: 1.6 }) }));
}
const SIDES = { nest: '#8a5f3c', table: '#4e555b', cloth: '#8a7458', cloud: '#a7a8a2', leaf: '#8a5a30', station: '#e8a81c', parlor: '#8e3422', court: '#e9dcc0', main: '#8a6a4a', drum: '#d8561f' };
const sideMats = {};
const sideMat = (n) => sideMats[n] || (sideMats[n] = phys({ color: SIDES[n] || SIDES.main, roughness: 0.55, metalness: ['table', 'station', 'parlor', 'drum'].includes(n) ? 0.4 : 0, side: THREE.DoubleSide }));

// ---- 働く人、木、家 ----
function worker(l, x, y, z, ry, o = {}) {
  const vest = o.vest || '#ff8a1c', hat = o.hat || '#ffd21c', c = Math.cos(ry), s = Math.sin(ry), p = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c];
  for (const e of [-1, 1]) { bar(l, p(e * 0.1, 0, 0), p(e * 0.09, 0.3, 0), 0.075, '#2f3f66'); bar(l, p(e * 0.19, 0.56, 0), p(e * 0.33, o.wave && e > 0 ? 0.85 : 0.33, 0.08), 0.055, vest); ball(l, 0.06, ...p(e * 0.34, o.wave && e > 0 ? 0.9 : 0.3, 0.09), '#f0c49a', 6, 5); }
  cy(l, 0.15, 0.19, 0.36, ...p(0, 0.47, 0), vest, 8); cy(l, 0.185, 0.19, 0.06, ...p(0, 0.45, 0), '#f4f4ee', 8);
  ball(l, 0.15, ...p(0, 0.8, 0), '#f0c49a'); l.push(tint(at(new THREE.SphereGeometry(0.175, 10, 5, 0, PI * 2, 0, PI / 2), ...p(0, 0.84, 0)), hat)); cy(l, 0.2, 0.2, 0.025, ...p(0, 0.845, 0), hat, 12);
  for (const e of [-1, 1]) ball(l, 0.022, ...p(e * 0.055, 0.81, 0.14), '#3a2a22', 5, 4);
}
// 木は形を 2 通り作って並べる: こんもりした広葉樹と、段になった針葉樹
let CROWNS;
function crowns() {
  if (CROWNS) return CROWNS;
  const shade = (g, y0, y1) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = clamp((p.getY(i) - y0) / (y1 - y0)), v = 0.55 + 0.6 * t; a.set([v, v, v * (1 - 0.18 * t)], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const lump = (r, x, y, z, seed, d = 1) => {
    let g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.2 * Math.sin(p.getX(i) * 9 + seed) * Math.sin(p.getY(i) * 11 + seed * 2) + 0.14 * Math.sin(p.getZ(i) * 13 + seed * 3); p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k + y, p.getZ(i) * k + z); }
    g.computeVertexNormals(); return g;
  };
  const broad = mergeGeometries([lump(0.52, 0, 1.2, 0, 1), lump(0.38, 0.4, 1.02, 0.12, 4), lump(0.36, -0.36, 1.08, -0.16, 7), lump(0.34, 0.06, 1.66, 0.04, 9, 0), lump(0.3, -0.05, 1.05, 0.42, 12, 0)]);
  const cone = (r, h, y) => { let g = new THREE.ConeGeometry(r, h, 13, 2, true); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -h * 0.4) { const k = i % 2 ? 1.14 : 0.82; p.setXYZ(i, p.getX(i) * k, p.getY(i) + (i % 2 ? -0.08 : 0.06), p.getZ(i) * k); } g.translate(0, y, 0); g.computeVertexNormals(); return g; };
  const pine = mergeGeometries([cone(0.68, 0.8, 0.95), cone(0.52, 0.75, 1.4), cone(0.36, 0.7, 1.85)]);
  const far = mergeGeometries([lump(0.56, 0, 1.2, 0, 1), lump(0.42, 0.3, 1.5, 0.1, 4, 0)]);
  const farPine = cone(0.66, 1.9, 1.35);
  CROWNS = [shade(broad, 0.6, 2), shade(pine, 0.55, 2.2), shade(far, 0.6, 2), shade(farPine, 0.55, 2.2)];
  return CROWNS;
}
const tree = (list, x, y, z, k, r) => { const q = Math.floor(r() * 6); list.push({ x, y, z, k, ry: r() * 6, kind: q === 5 ? 1 : 0, col: ['#5d9a48', '#77ad52', '#4f8a50', '#98b84e', '#c9a53e', '#3f7a58'][q] }); };
let LEAF;
function grove(list, cast) {
  LEAF ||= grime(phys({ vertexColors: true, roughness: 0.75, metalness: 0, sheen: 0.6, sheenColor: lin('#d8f08a') }), 'kLeaf', 5.5, 0.55, 0);
  const g = new THREE.Group(), o = new THREE.Object3D(), trunks = [];
  for (const t of list) cy(trunks, 0.08 * t.k, 0.14 * t.k, 0.95 * t.k, t.x, t.y + 0.47 * t.k, t.z, '#6a4628', 6);
  if (trunks.length) g.add(mesh(trunks, painted(), cast));
  crowns().slice(cast ? 0 : 2, cast ? 2 : 4).forEach((geo, kind) => {
    const some = list.filter((t) => t.kind === kind); if (!some.length) return;
    const m = new THREE.InstancedMesh(geo, LEAF, some.length);
    some.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.ry, 0); o.scale.setScalar(t.k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C.set(t.col)); });
    m.castShadow = cast; m.receiveShadow = true; g.add(m);
  });
  return g;
}
// 三角屋根。棟は x の向き
function gable(l, w, h, d, x, y, z, color, wall) {
  const a = w / 2, b = d / 2;
  const make = (tris, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(tris.length * 2), 2)); g.computeVertexNormals(); l.push(tint(at(g, x, y, z), col)); };
  const A = [-a, 0, b], B = [a, 0, b], Cc = [a, h, 0], D = [-a, h, 0], E2 = [a, 0, -b], F = [-a, 0, -b];
  make([A, B, Cc, A, Cc, D, E2, F, D, E2, D, Cc], color);
  make([[a - 0.14, 0, b - 0.14], [a - 0.14, 0, -b + 0.14], [a - 0.14, h - 0.08, 0], [-a + 0.14, 0, -b + 0.14], [-a + 0.14, 0, b - 0.14], [-a + 0.14, h - 0.08, 0]], wall);
}
function house(l, lit, x, y, z, w, h, d, r, near) {
  const wall = ['#efe4cf', '#d9c3a5', '#c8d3d6', '#e4b9a0', '#f2efe6', '#b9c6ae', '#e9cf8a'][Math.floor(r() * 7)], roof = ['#b4503a', '#5a6e8c', '#6b5a50', '#c9783c', '#4f7a6a', '#8c3f3a'][Math.floor(r() * 6)];
  bx(l, w, h, d, x, y + h / 2, z, wall);
  if (near) bx(l, w + 0.08, 0.22, d + 0.08, x, y + 0.11, z, '#8a8078');
  if (h < 2.2) {
    gable(l, w + 0.36, 0.5 + r() * 0.5, d + 0.4, x, y + h, z, roof, wall);
    if (near && r() < 0.6) bx(l, 0.22, 0.7, 0.22, x - w * 0.25, y + h + 0.5, z - d * 0.18, '#a5654c');
  } else {
    bx(l, w + 0.24, 0.16, d + 0.24, x, y + h + 0.08, z, roof); bx(l, w - 0.1, 0.02, d - 0.1, x, y + h + 0.17, z, '#a9aaa4');
    if (near) for (const [a, b, wx, dz] of [[0, d / 2, w, 0.08], [0, -d / 2, w, 0.08], [w / 2, 0, 0.08, d], [-w / 2, 0, 0.08, d]]) bx(l, wx, 0.24, dz, x + a, y + h + 0.28, z + b, wall);
    if (r() < 0.5) cy(l, 0.28, 0.28, 0.45, x - w * 0.2, y + h + 0.5, z - d * 0.15, '#c9ced2', 10); else bx(l, w * 0.3, 0.3, d * 0.3, x - w * 0.2, y + h + 0.3, z, '#9aa0a4');
  }
  const eave = near && h >= 2.2 && r() < 0.5, frame = r() < 0.5 ? '#ffffff' : '#7a5a44';
  const pane = (px, py, pz, side) => {
    const s = (a, t) => (side ? [t, a] : [a, t]);
    const box = (list, aw, ah, at2, col, off, dy = 0) => { const [bw, bd] = s(aw, at2), [ox, oz] = s(0, off); bx(list, bw, ah, bd, px + ox, py + dy, pz + oz, col); };
    const face = (list, aw, ah, col, off) => { const [ox, oz] = s(0, off); list.push(tint(at(new THREE.PlaneGeometry(aw, ah), px + ox, py, pz + oz, side ? PI / 2 : 0), col)); };
    if (near) { box(l, 0.34, 0.42, 0.04, frame, 0.02); face(l, 0.26, 0.34, '#3f5668', 0.045); box(l, 0.4, 0.05, 0.12, '#cfc6b4', 0.05, -0.22); if (eave) box(l, 0.42, 0.05, 0.2, roof, 0.09, 0.25); }
    else face(l, 0.28, 0.32, '#56708a', 0.02);
    face(lit, 0.26, 0.34, r() < 0.75 ? '#ffd47a' : '#9fd0ff', 0.065);
  };
  for (let j = 0.55; j < h - 0.1; j += 0.72) for (let i = -w / 2 + 0.35; i < w / 2 - 0.2; i += 0.62) { if (near && j < 0.6 && i < -w / 2 + 0.6) { bx(l, 0.34, 0.62, 0.05, x + i, y + 0.42, z + d / 2 + 0.02, roof); continue; } pane(x + i, y + j, z + d / 2, 0); }
  for (let j = 0.55; j < h - 0.1; j += 0.72) for (let i = -d / 2 + 0.35; i < d / 2 - 0.2; i += 0.62) pane(x + w / 2, y + j, z + i, 1);
}

// ---- 場面ごとの時刻(0 朝もや, 1 昼, 2 雨あがり, 3 夕焼け, 4 夜) ----
const ROUTE = [[27, 0, 26, 0], [22, 3, 22, 0.1], [21, 6, 15, 0.5], [12, 6, 15, 0.8], [6, 6, 15, 1], [5, 9, 7, 1.2], [-6, 11, 6, 1.7], [-10, 12, 0, 2], [-10, 13, -8, 2.2], [-6, 17, -9, 2.55], [-6, 19, -14, 2.8], [-12, 19, -20, 3], [-18, 19, -20, 3], [-26, 22, -28, 3.0], [-31, 22, -28, 3.05]];
const state = { tod: 0, night: 0, k: 0, built: 0, won: 0 };
const rainy = (d) => ease(1.35, 1.6, d) * (1 - ease(2.2, 2.4, d));
const clearing = (d) => ease(2.25, 2.45, d) * (1 - ease(2.85, 3.0, d));

// ---- 乗り物と仕掛け ----
function trayWalls(m, g, make, kit) {
  const walls = {};
  for (const [s, x, z, w, d] of [['n', 0, -0.92, 1.9, 0.08], ['s', 0, 0.92, 1.9, 0.08], ['w', -0.92, 0, 0.08, 1.9], ['e', 0.92, 0, 0.08, 1.9]]) { const l = []; make(l, x, z, w, d, s); walls[s] = mesh(l); g.add(walls[s]); }
  kit.anim.push(() => { for (const s of 'nswe') walls[s].scale.y += ((m.open.includes(s) ? 0.08 : 1) - walls[s].scale.y) * 0.2; });
}
// キャタピラ: 輪にした踏み板と、中の車輪
function crawler(M, len, z) {
  const R = 0.46, half = len / 2 - R, loop = half * 4 + PI * 2 * R, n = Math.round(loop / 0.25);
  for (let i = 0; i < n; i++) {
    let s = i / n * loop, x, y, a = 0;
    if (s < half * 2) { x = -half + s; y = 0.02; }
    else if ((s -= half * 2) < PI * R) { const t = s / R; x = half + Math.sin(t) * R; y = R + 0.02 - Math.cos(t) * R; a = t; }
    else if ((s -= PI * R) < half * 2) { x = half - s; y = R * 2 + 0.02; }
    else { const t = (s - half * 2) / R; x = -half - Math.sin(t) * R; y = R + 0.02 + Math.cos(t) * R; a = PI + t; }
    bx(M.rubber, 0.19, 0.1, 0.9, x, y, z, '#3a3833', 0, 0, a);
  }
  for (let i = -2; i <= 2; i++) { const r = Math.abs(i) === 2 ? 0.38 : 0.24, y = Math.abs(i) === 2 ? 0.48 : 0.3, x = i * half / 2; cy(M.rust, r, r, 0.62, x, y, z, '#8a8078', 16, 0, PI / 2); cy(M.chrome, r * 0.35, r * 0.35, 0.72, x, y, z, '#c8ccd0', 10, 0, PI / 2); }
  bx(M.rust, len - 1, 0.34, 0.5, 0, 0.55, z, '#5a524a');
}
// 油圧の筒。2 点の間に、太い外筒と光る芯を渡す
function ram(g, r) {
  const unit = (rad, color, mat) => { const m = mesh([tint(new THREE.CylinderGeometry(rad, rad, 1, 12).translate(0, 0.5, 0), color)], mat); g.add(m); return m; };
  const barrel = unit(r, '#3b3b3e', matsOf().paint), rod = unit(r * 0.55, '#e4e8ec', matsOf().chrome);
  const d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  return (a, b) => {
    d.subVectors(b, a); const len = d.length(); d.normalize();
    barrel.position.copy(a); barrel.quaternion.setFromUnitVectors(Y, d); barrel.scale.y = len * 0.6;
    rod.position.copy(a); rod.quaternion.copy(barrel.quaternion); rod.scale.y = len;
  };
}
function excavator(m, kit) {
  const g = new THREE.Group(), tray = new THREE.Group(), T = kinds(), Y0 = '#f4b41c';
  // バケット本体
  bx(T.paint, 1.94, 0.16, 1.94, 0, -0.09, 0, Y0); bx(T.rust, 1.7, 0.02, 1.7, 0, 0.002, 0, '#8a6a44');
  rb(T.paint, 1.7, 0.34, 1.7, 0, -0.34, 0, '#d99a10', 0.14); rb(T.paint, 1.2, 0.3, 1.3, 0, -0.62, 0, '#c4890a', 0.14);
  for (let i = -2; i <= 2; i++) { T.chrome.push(tint(at(new THREE.ConeGeometry(0.11, 0.42, 4), 1.14, -0.12, i * 0.36, 0, 0, -PI / 2), '#b8b4aa')); bx(T.rust, 0.18, 0.14, 0.2, 0.96, -0.11, i * 0.36, '#6a625a'); }
  tray.add(grouped(T));
  trayWalls(m, tray, (q, x, z, w, d) => { bx(q, w, 0.48, d, x, 0.24, z, Y0); bx(q, w + 0.04, 0.07, d + 0.04, x, 0.5, z, '#3b3b3e'); for (const e of [-0.6, 0, 0.6]) ball(q, 0.035, x + (w > d ? e : x * 0.05), 0.36, z + (w > d ? z * 0.05 : e), '#fff0c0', 6, 4); }, kit);
  // 腕: ブームと アーム を 2 点から解く
  const BASE = new THREE.Vector3(14.6, GY + 2.1, 24.4), L1 = 6.6, L2 = 6.4;
  const beam = (len, w) => {
    const q = kinds();
    rb(q.paint, w, len, w * 1.15, 0, len / 2, 0, Y0, 0.09);
    for (const e of [-1, 1]) { bx(q.paint, w * 0.3, len * 0.72, 0.05, e * w * 0.22, len / 2, w * 0.59, '#c4890a'); for (let y = 0.5; y < len - 0.3; y += 0.62) ball(q.chrome, 0.04, e * w * 0.41, y, w * 0.6, '#d8d4c8', 6, 4); }
    bar(q.rubber, [w * 0.55, 0.3, -w * 0.3], [w * 0.55, len - 0.3, -w * 0.3], 0.045, '#2a2a2c', 8);
    cy(q.rust, w * 0.72, w * 0.72, w * 1.5, 0, 0, 0, '#5a5650', 16, 0, 0, PI / 2); cy(q.chrome, w * 0.3, w * 0.3, w * 1.7, 0, 0, 0, '#c8ccd0', 12, 0, 0, PI / 2);
    return grouped(q);
  };
  const a = beam(L1, 0.62), b = beam(L2, 0.46), link = []; cy(link, 0.3, 0.3, 1.5, 0, 0, 0, '#4a4a4e', 16, 0, PI / 2); cy(link, 0.12, 0.12, 1.66, 0, 0, 0, '#c8ccd0', 10, 0, PI / 2);
  const pin = mesh(link, matsOf().chrome), ram1 = ram(g, 0.19), ram2 = ram(g, 0.14);
  // 本体
  const B = kinds(), extra = [];
  for (const e of [-1, 1]) crawler(B, 4.6, e * 1.38);
  bx(B.rust, 3.0, 0.4, 2.0, 0, 1.0, 0, '#3b3b3e'); cy(B.rust, 1.1, 1.1, 0.22, -0.2, 1.3, 0, '#5a5650', 28);
  rb(B.paint, 3.3, 1.05, 2.7, -0.35, 1.9, 0, Y0, 0.24);
  rb(B.paint, 0.9, 1.15, 2.76, -1.85, 1.9, 0, '#35363a', 0.34); bx(B.paint, 0.04, 0.3, 2.3, -2.31, 1.7, 0, '#f2c21c'); for (let i = -4; i <= 4; i++) bx(B.rubber, 0.05, 0.3, 0.13, -2.33, 1.7, i * 0.26, '#222326', 0, 0.6);
  for (let k = 0; k < 7; k++) bx(B.rubber, 0.07, 0.42, 0.04, -0.9 + k * 0.16, 1.98, 1.37, '#2a2a2c');
  // 運転席: 柱の間にガラス
  rb(B.paint, 1.3, 0.3, 1.25, 0.62, 2.55, -0.66, Y0, 0.08); rb(B.glass, 1.16, 0.92, 1.12, 0.64, 3.12, -0.66, '#86b4cc', 0.1);
  for (const [px, pz] of [[0.04, -1.25], [1.24, -1.25], [0.04, -0.07], [1.24, -0.07], [0.62, -0.07]]) bx(B.paint, 0.08, 0.96, 0.08, px, 3.12, pz, Y0);
  rb(B.paint, 1.38, 0.16, 1.34, 0.62, 3.64, -0.66, '#e8e4da', 0.07); cy(B.glass, 0.1, 0.13, 0.14, 0.3, 3.79, -0.66, '#ff8a1c', 12);
  cy(B.chrome, 0.11, 0.11, 0.9, -1.2, 2.85, 0.85, '#8a8e92', 12); cy(B.rubber, 0.14, 0.14, 0.12, -1.2, 3.34, 0.85, '#2a2a2c', 12);
  for (const z of [0.12, 1.32]) { bar(B.chrome, [-1.5, 2.42, z], [-1.5, 2.95, z], 0.03, '#d8d4c8'); bar(B.chrome, [1.2, 2.42, z], [1.2, 2.95, z], 0.03, '#d8d4c8'); bar(B.chrome, [-1.5, 2.95, z], [1.2, 2.95, z], 0.035, '#d8d4c8'); }
  for (const z of [-1.0, 0.9]) { cy(B.chrome, 0.13, 0.1, 0.16, 1.36, 2.32, z, '#c8ccd0', 12, 0, 0, PI / 2); cy(B.glass, 0.1, 0.1, 0.03, 1.46, 2.32, z, '#fff4c0', 12, 0, 0, PI / 2); }
  worker(extra, -0.7, 2.42, 0.72, PI / 2, { hat: '#ffffff' });
  const body = grouped(B); body.add(mesh(extra)); body.position.set(BASE.x - 0.6, GY, BASE.z); body.rotation.y = -0.1;
  const Y = new THREE.Vector3(0, 1, 0), tip = new THREE.Vector3(), d = new THREE.Vector3(), elbow = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3();
  const p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  const pose = () => {
    tray.position.set(m.px, m.py, m.pz);
    tip.set(m.px - 1.0, m.py + 0.42, m.pz - 0.2);
    d.subVectors(tip, BASE); const len = Math.min(d.length(), L1 + L2 - 0.02); d.normalize();
    const along = (L1 * L1 - L2 * L2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    up.copy(Y).addScaledVector(d, -d.y).normalize();
    elbow.copy(BASE).addScaledVector(d, along).addScaledVector(up, h);
    a.position.copy(BASE); a.quaternion.setFromUnitVectors(Y, tmp.subVectors(elbow, BASE).normalize());
    b.position.copy(elbow); b.quaternion.setFromUnitVectors(Y, tmp.subVectors(tip, elbow).normalize());
    pin.position.copy(tip);
    p1.copy(BASE); p1.y -= 0.35; p1.x += 0.9; p2.copy(BASE).lerp(elbow, 0.52); ram1(p1, p2);
    p1.copy(BASE).lerp(elbow, 0.6).addScaledVector(up, 0.62); p2.copy(elbow).lerp(tip, 0.3).addScaledVector(up, 0.3); ram2(p1, p2);
  };
  kit.anim.push(pose); pose();
  g.add(tray, a, b, pin, body); return g;
}
function hoist(m, kit) {
  const g = new THREE.Group(), tray = new THREE.Group(), l = [], mast = [];
  bx(l, 1.94, 0.18, 1.94, 0, -0.1, 0, '#5c666e'); for (let i = -2; i <= 2; i++) bx(l, 0.06, 0.02, 1.8, i * 0.38, 0.002, 0, '#aeb8c0'); bx(l, 1.98, 0.14, 1.98, 0, -0.22, 0, '#f2b51c');
  tray.add(mesh(l));
  trayWalls(m, tray, (q, x, z, w, d) => { for (const h of [0.26, 0.52]) bx(q, w, 0.06, d, x, h, z, '#f2b51c'); for (const e of [-0.9, 0, 0.9]) bx(q, 0.07, 0.54, 0.07, x + (w > d ? e : 0), 0.27, z + (w > d ? 0 : e), '#3b3b3e'); }, kit);
  const [ax, ay, az] = m.a, top = m.b[1] + 2.4;
  for (const x of [ax - 1.05, ax + 1.05]) { bar(mast, [x, GY, az - 1.05], [x, top, az - 1.05], 0.08, '#e06a22'); bar(mast, [x, GY, az - 1.55], [x, top, az - 1.55], 0.08, '#e06a22'); for (let y = GY; y < top - 0.8; y += 0.8) { bar(mast, [x, y, az - 1.05], [x, y + 0.8, az - 1.55], 0.035, '#e06a22', 4); bar(mast, [x, y, az - 1.55], [x, y, az - 1.05], 0.035, '#e06a22', 4); } }
  bx(mast, 2.4, 0.4, 0.8, ax, top + 0.1, az - 1.3, '#3b3b3e'); cy(mast, 0.3, 0.3, 0.2, ax, top + 0.3, az - 0.9, '#c9ced2', 14, 0, PI / 2);
  const cable = mesh([tint(new THREE.CylinderGeometry(0.02, 0.02, 1, 5).translate(0, 0.5, 0), '#2a2a2c')]);
  kit.anim.push(() => { tray.position.set(m.px, m.py, m.pz); cable.position.set(m.px, m.py - 0.1, m.pz - 0.98); cable.scale.y = top - m.py; });
  g.add(tray, mesh(mast), cable); return g;
}
// 箱の面の大きさに合わせて模様を貼る(3.2 で 1 枚)
function plate(list, w, h, d, x, y, z, col) {
  const g = tint(at(new THREE.BoxGeometry(w, h, d), x, y, z), col), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
  for (let i = 0; i < p.count; i++) t.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 3.2, (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)) / 3.2);
  list.push(g);
}
function steelMesh(list) {
  // 梁は畝と頭の列を描かない(ボルトは形で置く)
  const map = canvasTex(512, (g, s) => FLOOR.parlor(g, s, rng(112), true)); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.Mesh(mergeGeometries(list, false), phys({ map, bumpMap: map, bumpScale: 1, vertexColors: true, roughness: 0.5, metalness: 0.25 }));
}
function crane(m, kit) {
  const g = new THREE.Group(), tray = new THREE.Group(), beam = new THREE.Group(), l = [];
  // 玉の乗る所は四角い足場、その下を長い H 形の梁が通る
  const P = []; plate(P, 1.94, 0.14, 1.94, 0, -0.08, 0, '#f4ece4'); tray.add(steelMesh(P)); for (let i = -2; i <= 2; i++) bx(l, 1.8, 0.02, 0.07, 0, 0.002, i * 0.38, '#d9a58c');
  tray.add(mesh(l));
  trayWalls(m, tray, (q, x, z, w, d) => { bx(q, w, 0.08, d, x, 0.42, z, '#f2b51c'); for (const e of [-0.9, 0.9]) bx(q, 0.08, 0.46, 0.08, x + (w > d ? e : 0), 0.21, z + (w > d ? 0 : e), '#f2b51c'); }, kit);
  const S = [], H = []; plate(S, 6.2, 0.14, 0.9, 0, -0.22, 0, '#ffffff'); plate(S, 6.2, 0.6, 0.16, 0, -0.55, 0, '#c4b4b0'); plate(S, 6.2, 0.14, 0.9, 0, -0.9, 0, '#ffffff'); beam.add(steelMesh(S));
  for (let i = -5; i <= 5; i++) for (const e of [-1, 1]) { ball(H, 0.075, i * 0.55 + 0.025, -0.585, e * 0.052, '#3a150e', 8, 6); ball(H, 0.06, i * 0.55, -0.55, e * 0.1, '#b4705c', 8, 6);
    cy(H, 0.075, 0.075, 0.006, i * 0.55 + 0.035, -0.147, e * 0.32 + 0.035, '#3a150e', 10); cy(H, 0.05, 0.05, 0.05, i * 0.55, -0.13, e * 0.32, '#a96552', 6); }
  bx(H, 0.5, 0.5, 0.04, 2.7, -0.55, 0.11, '#ffffff'); bx(H, 0.3, 0.3, 0.05, 2.7, -0.55, 0.115, '#3f8f8a');
  beam.add(mesh(H));
  // つり綱。梁の両端から 1 点のフックへ
  const sl = []; for (const e of [-1, 1]) bar(sl, [e * 2.6, -0.2, 0], [0, 5.4, 0], 0.035, '#2b2c30', 5);
  cy(sl, 0.2, 0.2, 0.5, 0, 5.6, 0, '#f2b51c'); sl.push(tint(at(new THREE.TorusGeometry(0.22, 0.06, 8, 16, PI * 1.5), 0, 5.2, 0), '#3b3b3e'));
  beam.add(mesh(sl));
  // タワークレーン
  const mast = [], [mx, mz] = MAST;
  for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) bar(mast, [mx + a, GY, mz + b], [mx + a, JIB_Y, mz + b], 0.11, '#f2b51c');
  for (let y = GY; y < JIB_Y - 1.4; y += 1.4) { const P = [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]; for (let i = 0; i < 4; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % 4]; bar(mast, [mx + a, y, mz + b], [mx + c, y + 1.4, mz + d], 0.05, '#f2b51c', 4); bar(mast, [mx + a, y, mz + b], [mx + c, y, mz + d], 0.05, '#f2b51c', 4); } }
  const J = [];
  for (const z of [-0.45, 0.45]) bar(J, [-5, 0, z], [12, 0, z], 0.09, '#f2b51c'); bar(J, [-5, 1, 0], [12, 1, 0], 0.09, '#f2b51c');
  for (let x = -5; x < 12; x += 1) for (const z of [-0.45, 0.45]) { bar(J, [x, 0, z], [x + 0.5, 1, 0], 0.04, '#f2b51c', 4); bar(J, [x + 0.5, 1, 0], [x + 1, 0, z], 0.04, '#f2b51c', 4); }
  bx(J, 2.4, 1.1, 1.3, -4.2, -0.3, 0, '#6b7178'); bx(J, 1.3, 1.2, 1.1, 0.4, -0.8, 0.9, '#e8e4da'); bx(J, 1.0, 0.6, 1.12, 0.6, -0.6, 0.9, '#8fc6d8'); bar(J, [0, 1, 0], [0, 3, 0], 0.12, '#f2b51c'); bar(J, [0, 3, 0], [11.5, 1, 0], 0.03, '#2b2c30', 4); bar(J, [0, 3, 0], [-4.8, 0.2, 0], 0.03, '#2b2c30', 4);
  const jib = mesh(J); jib.position.set(mx, JIB_Y, mz);
  const rope = mesh([tint(new THREE.CylinderGeometry(0.03, 0.03, 1, 5).translate(0, -0.5, 0), '#2b2c30')]);
  const pose = () => {
    tray.position.set(m.px, m.py, m.pz); beam.position.set(m.px, m.py, m.pz);
    const ang = Math.atan2(m.pz - mz, m.px - mx), r = Math.hypot(m.px - mx, m.pz - mz);
    beam.rotation.y = -ang - PI / 2 + 0.0;
    jib.rotation.y = -ang;
    rope.position.set(mx + Math.cos(ang) * r, JIB_Y, mz + Math.sin(ang) * r); rope.scale.y = JIB_Y - (m.py + 5.8);
  };
  kit.anim.push(pose); pose();
  g.add(tray, beam, mesh(mast), jib, rope); return g;
}
function piledriver(m, kit) {
  const g = new THREE.Group(), l = [];
  cy(l, m.r, m.r + 0.12, 0.1, 0, 0.02, 0, '#f2b51c', 28); cy(l, m.r * 0.72, m.r * 0.72, 0.02, 0, 0.082, 0, '#3b3b3e', 28); cy(l, m.r * 0.5, m.r * 0.5, 0.02, 0, 0.092, 0, '#f2b51c', 28);
  for (const e of [-0.3, 0.3]) l.push(tint(at(new THREE.ConeGeometry(0.24, 0.4, 3), e * 0.0, 0.11, e, 0, -PI / 2, 0), '#d8422a'));
  const x = -1.6, M = kinds(), mine = [];
  // 台車
  for (const z of [-1.15, 1.15]) { const side = kinds(); crawler(side, 2.6, 0); const tr = grouped(side); tr.position.set(x - 0.5, 0, z); tr.scale.set(1, 0.72, 0.72); g.add(tr); }
  rb(M.paint, 2.2, 0.32, 2.5, x - 0.5, 0.84, 0, '#35363a', 0.12);
  rb(M.paint, 1.7, 0.9, 2.1, x - 0.7, 1.45, -0.05, '#3f9a90', 0.22); rb(M.paint, 0.6, 1.0, 2.16, x - 1.45, 1.45, -0.05, '#f2b51c', 0.26);
  for (let k = 0; k < 6; k++) bx(M.rubber, 0.08, 0.5, 0.04, x - 1.05 + k * 0.17, 1.45, 1.02, '#2a2a2c');
  rb(M.glass, 0.86, 0.72, 0.86, x - 0.4, 2.3, 0.45, '#86b4cc', 0.1); rb(M.paint, 1.02, 0.14, 1.02, x - 0.4, 2.74, 0.45, '#e8e4da', 0.06);
  for (const [a, b] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) bx(M.paint, 0.08, 0.76, 0.08, x - 0.4 + a, 2.3, 0.45 + b, '#3f9a90');
  cy(M.chrome, 0.1, 0.1, 0.8, x - 1.1, 2.3, -0.6, '#8a8e92', 12); cy(M.rubber, 0.13, 0.13, 0.1, x - 1.1, 2.74, -0.6, '#2a2a2c', 12);
  // 櫓と杭
  for (const e of [-0.4, 0.4]) { bar(M.paint, [x + 0.5, 0.8, e], [x + 0.5, 8, e], 0.11, '#e8e4da', 12); bar(M.chrome, [x + 0.64, 1, e * 0.8], [x + 0.64, 7.8, e * 0.8], 0.035, '#d0d4d8', 8); bar(M.chrome, [x - 0.8, 1.9, e], [x + 0.5, 6.5, e], 0.05, '#c8ccd0', 8); }
  for (let y = 0.9; y < 8; y += 0.7) { bar(M.paint, [x + 0.5, y, -0.4], [x + 0.5, y + 0.35, 0.4], 0.035, '#e8e4da', 6); bar(M.paint, [x + 0.5, y, -0.4], [x + 0.5, y, 0.4], 0.035, '#e8e4da', 6); }
  rb(M.paint, 0.55, 0.38, 1.15, x + 0.5, 8.1, 0, '#d8422a', 0.12); cy(M.chrome, 0.2, 0.2, 0.16, x + 0.5, 8.36, 0, '#c8ccd0', 16, 0, PI / 2);
  cy(M.rust, 0.2, 0.24, 2.4, x + 1.05, 1.2, 0, '#8a6a4a', 24); cy(M.rust, 0.28, 0.28, 0.12, x + 1.05, 2.4, 0, '#6a5a4a', 24);
  worker(mine, x - 1.0, 1.9, -0.7, PI / 2);
  const h = []; cy(h, 0.42, 0.42, 1.3, 0, 0, 0, '#d8422a', 32); for (const y of [-0.5, 0.5]) cy(h, 0.45, 0.45, 0.14, 0, y, 0, '#3b3b3e', 32); cy(h, 0.16, 0.22, 0.24, 0, 0.77, 0, '#c8ccd0', 16); cy(h, 0.04, 0.04, 2, 0, 1.6, 0, '#2b2c30', 8);
  for (let k = 0; k < 10; k++) ball(h, 0.04, Math.cos(k * 0.63) * 0.43, 0.3, Math.sin(k * 0.63) * 0.43, '#e8b0a0', 6, 4);
  const ham = mesh(h, matsOf().paint); ham.position.set(x + 1.05, 4.6, 0);
  g.add(grouped(M), mesh(mine));
  const ring = fx(new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 40).rotateX(-PI / 2), glowMat('#ffe08a', 0))); ring.position.y = 0.14;
  g.add(mesh(l), ham, ring); g.position.set(m.x, m.y, m.z);
  kit.anim.push((t, w) => {
    const a = m.hit === undefined ? 9 : w.t - m.hit, drop = a < 0.14 ? a / 0.14 : clamp(1 - (a - 0.45) / 1.6);
    ham.position.y = 5 - drop * 1.9; ring.material.opacity = a < 0.8 ? (1 - a / 0.8) * 0.9 : 0.25 + 0.2 * Math.sin(t * 5); ring.scale.setScalar(a < 0.8 ? 1 + a * 2.4 : 1);
  });
  return g;
}
function barrow(m, kit) {
  const g = new THREE.Group(), l = [];
  cy(l, 0.34, 0.24, 0.34, 0, 0.3, 0, '#3f8f8a', 8); cy(l, 0.3, 0.3, 0.06, 0, 0.49, 0, '#b08256', 8); ball(l, 0.14, 0.05, 0.52, 0, '#9c7048'); cy(l, 0.15, 0.15, 0.1, 0.26, 0.15, 0, '#2b2c30', 10, 0, PI / 2);
  for (const e of [-0.2, 0.2]) bar(l, [e, 0.3, -0.2], [e, 0.5, -0.66], 0.03, '#7a5433');
  worker(l, 0, 0, -0.78, 0);
  g.add(mesh(l)); let last = m.pz ?? m.z, dir = 1;
  kit.anim.push(() => { const d = m.pz - last; if (Math.abs(d) > 0.002) dir = d > 0 ? 1 : -1; last = m.pz; g.position.set(m.px, m.py, m.pz); g.rotation.y += ((dir > 0 ? 0 : PI) - g.rotation.y) * 0.12; });
  return g;
}
// 角の立ち方を残した石。3 通りの形を使い回す
let ROCKS;
function rubble(r, x, y, z, ry = 0, rx = 0) {
  ROCKS ||= [1, 5, 9].map((seed) => {
    let g = new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 0.95 + 0.26 * Math.sin(a * 3.1 + seed) * Math.sin(b * 3.7 + seed * 2) + 0.14 * Math.sin(c * 5.3 + seed * 3); p.setXYZ(i, a * k, Math.max(-0.6, b * k * 0.82), c * k); }
    g = toCreasedNormals(g, 0.62); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g;
  });
  const g = ROCKS[Math.abs(Math.floor(x * 7 + z * 3)) % 3].clone().scale(r, r, r);
  return at(g, x, y, z, ry, rx);
}
// 安息角の山。裾は不定形に広がり、斜面に崩れた筋が入る
function gravelMound(R, H, x, y, z) {
  const N = 34, M = 7, pos = [], uv = [], idx = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const t = j / M, a = i % N / N * PI * 2, k = 1 + t * (0.16 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 7 + z)), d = R * t * k;
    const px = Math.cos(a) * d, pz = Math.sin(a) * d, py = H * Math.max(0, 1 - Math.sqrt(t * t + 0.012) / 1.006) ** 0.95 + H * 0.05 * Math.sin(a * 11 + x + t * 4) * t * (1 - t) * 2;
    pos.push(px, py, pz); uv.push(px / 1.6, pz / 1.6);
    if (i < N && j < M) { const q = j * (N + 1) + i; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return at(g, x, y, z);
}
function gravelMat() {
  const map = canvasTex(256, (g, s) => {
    const r = rng(91);
    g.fillStyle = '#cfcbc4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = r() * s, y = r() * s, q = 2 + r() * r() * 6, v = 190 + Math.floor(r() * 65);
      for (const [ox, oy] of [[0, 0], [-s, 0], [s, 0], [0, -s], [0, s]]) {
        g.fillStyle = 'rgba(70,56,44,.6)'; g.beginPath(); g.arc(x + ox + q * 0.4, y + oy + q * 0.45, q, 0, 7); g.fill();
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.arc(x + ox, y + oy, q * 0.85, 0, 7); g.fill();
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return phys({ map, bumpMap: map, bumpScale: 3, vertexColors: true, roughness: 0.92 });
}
function mound(s, h, x, y, z) {
  const g = new THREE.CylinderGeometry(0.02, s, h, 28, 6, true).translate(0, h / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + 0.14 * Math.sin(a * 5 + c * 3 + x) * Math.sin(b * 7 + z) + 0.08 * Math.sin(c * 11 - a * 9) + 0.22 * (1 - b / h) ** 2; p.setXYZ(i, a * k, b, c * k); }
  g.computeVertexNormals(); return at(g, x, y, z);
}
function rock(m) {
  const l = []; l.push(tint(rubble(m.r, 0, m.r * 0.55, 0, 1), '#9a8a74')); l.push(tint(rubble(m.r * 0.55, m.r * 0.6, m.r * 0.25, m.r * 0.3), '#7f715f'));
  const o = mesh(l); o.position.set(m.x, m.y, m.z); return o;
}

// ---- 雨と雨上がり ----
function soak(m, k) {
  if (m.userData.soaked) return;
  m.userData.soaked = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = WET;
    sh.vertexShader = 'varying vec3 vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vK = position;');
    sh.fragmentShader = 'varying vec3 vK; uniform float uWet;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.3, .6, .1)) * vec3(.62, .85, 1.3), uWet * ${k.toFixed(2)});`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .62, .26) * gloss(vK) * .6 * uWet * step(.6, normalize(cross(dFdx(vK), dFdy(vK))).y);\n totalEmissiveRadiance += vec3(.2, .3, .46) * uWet * step(.6, normalize(cross(dFdx(vK), dFdy(vK))).y) * smoothstep(.5, .82, kf(vec2(dot(vK.xz, vec2(.707, -.707)) * 2.6, dot(vK.xz, vec2(.707, .707)) * .4))) * .55;');
  };
  m.customProgramCacheKey = () => 'soak' + k;
  m.needsUpdate = true;
}
function showers(group, anim) {
  const wet = new THREE.Group(), r = rng(41), water = [], shine = [], solid = [], lamps = [];
  const Y = GY + 0.03, toCam = PI / 4;
  // 水たまりと、そこに映る足場の柱と灯り(カメラのほうへ伸びる帯)
  const pool = (x, z, s) => { const g = new THREE.CircleGeometry(s, 26).rotateX(-PI / 2), q = g.attributes.position; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + 0.2 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 5 + z); q.setXYZ(i, q.getX(i) * k * 1.3, 0, q.getZ(i) * k * 0.8); } water.push(tint(at(g, x, Y, z, -toCam), '#56718c')); };
  const streak = (x, z, len, w, col, y = Y + 0.02) => { for (let i = 0; i < 6; i++) { const d = len * (i + 0.5) / 6, g = new THREE.PlaneGeometry(w * (1 - i * 0.1), len / 8).rotateX(-PI / 2); shine.push(tint(at(g, x + Math.sin(toCam) * d + Math.sin(i * 2.3) * 0.08, y, z + Math.cos(toCam) * d - Math.sin(i * 2.3) * 0.08, toCam), col)); } };
  for (const [x, z, s] of [[-14, 3, 2.8], [-9, 9, 1.8], [-18, -3, 2.2], [-4, 1, 2], [-16, 12, 2.4], [-1, 13, 1.5], [-9, -4, 1.9], [-22, 6, 1.7]]) {
    pool(x, z, s);
    for (let k = 0; k < 3; k++) streak(x - s * 0.8 + k * s * 0.7, z - s * 0.3 - k * s * 0.5, s * 1.5, 0.22, ['#e8a81c', '#c8452a', '#e8a81c'][k]);
    streak(x, z - s * 0.6, s * 1.2, 0.5, '#ffd27a');
  }
  // 作業灯
  for (const [x, y, z] of [[-9.6, 13.2, 3.2], [-4.4, 11.4, 8.6], [-14, 7.6, 6], [-2, 7.6, 2]]) { bar(solid, [x, y - 1.4, z], [x, y, z], 0.06, '#3b3b3e'); ball(lamps, 0.2, x, y + 0.1, z, '#ffd27a', 10, 8); }
  // 傘と合羽の人
  for (const [x, z, a, col] of [[-12, 8, 0.8, '#d8422a'], [-17, 3, 1.4, '#2f7fd0'], [-6, 14, 0.4, '#f2b51c'], [-8, -1, 1, '#2f9a6a'], [-19, 9, 0.6, '#c0508a'], [-2, 6, 0.9, '#f4f4ee']]) {
    worker(solid, x, GY, z, a, { vest: '#ffd21c', hat: '#ffd21c' });
    bar(solid, [x + 0.25, GY + 0.45, z], [x + 0.25, GY + 1.55, z], 0.025, '#3b3b3e');
    solid.push(tint(at(new THREE.ConeGeometry(0.72, 0.34, 10), x + 0.25, GY + 1.62, z), col));
  }
  const wm = phys({ vertexColors: true, roughness: 0.04, metalness: 0.55, transparent: true, opacity: 0 }), sm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const lm = new THREE.MeshBasicMaterial({ color: lin('#ffd27a').multiplyScalar(2.2) });
  const people = mesh(solid, painted().clone()), bulbs = mesh(lamps, lm, false);
  wet.add(people, bulbs); group.add(wet);
  // 洗われた空気の水滴のきらめき
  const n = 130, drops = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: lin('#e8fbff').multiplyScalar(2.4) }), n)), seeds = Array.from({ length: n }, () => [r() * 22 - 11, r() * 8 - 5, r() * 22 - 11, r() * 6]), o = new THREE.Object3D();
  drops.frustumCulled = false; group.add(drops);
  group.traverse((o) => { if (o.isMesh && o !== people && o.material?.isMeshPhysicalMaterial) soak(o.material, 0.6); });
  anim.push((t, w) => {
    const d = state.tod, b = w.ball, rn = rainy(d), cl = clearing(d);
    WET.value = rn;
    wet.visible = rn > 0.02; wm.opacity = 0.92 * rn; sm.opacity = 0.75 * rn; people.visible = bulbs.visible = rn > 0.35;
    drops.visible = cl > 0.05;
    if (drops.visible) { for (let i = 0; i < n; i++) { const [x, y, z, p] = seeds[i]; o.position.set(b.x + x, b.y + y, b.z + z); o.scale.setScalar(cl * Math.max(0, Math.sin(t * 2.4 + p * 5)) ** 3 + 0.001); o.scale.y *= 2.2; o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; }
  });
}

// ---- まわりの景色 ----
const RIVER = (x) => -46 + Math.sin(x * 0.07) * 7;
let earth = [];
function terrain(group) {
  // 土の地面。穴(x>18, z>18)は抜く。道路、草地、川は色で塗る
  const l = [], r = rng(31), road = (x, z) => (x > 25.5 && x < 29.5 && z < 18) || (z > 33 && z < 37 && x < 18) || (x > -46 && x < -41.5 && z < 33);
  const color = (x, z) => {
    if (Math.abs(z - RIVER(x)) < 5) return C.set('#4f93b4');
    if (road(x, z)) return C.set('#6f747a');
    const n = Math.sin(x * 0.23 + Math.sin(z * 0.17) * 2) + Math.sin(z * 0.31 - x * 0.11);
    if (x > -40 && x < 30 && z > -36 && z < 34) { const track = Math.abs(Math.sin((x * 0.5 + z * 0.22 + Math.sin(z * 0.09) * 3))) < 0.16, m = Math.sin(x * 0.19 - z * 0.27 + Math.sin(x * 0.11) * 2);
      // 赤土、黒っぽい掘り返し、灰の砕石、砂。塔の向こうは植えたばかりの芝
      C.set(x < -17 || z < -23 ? '#657d4b' : m > 0.55 ? '#98704a' : m < -0.6 ? '#b08a60' : n > 0.5 ? '#85623f' : '#a67f55'); if (track) C.multiplyScalar(0.72); }
    else C.set(n > 0.6 ? '#7f9c55' : n < -0.7 ? '#aeb47c' : '#94a963');
    return C.multiplyScalar(0.95 + r() * 0.1);
  };
  const slab = (x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) / 1.3), Math.ceil((z1 - z0) / 1.3)).rotateX(-PI / 2); g.translate((x0 + x1) / 2, GY - 0.02, (z0 + z1) / 2); const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { color(p.getX(i), p.getZ(i)); a.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); l.push(g); };
  slab(-110, 18, -110, 90); slab(18, 90, -110, 18);
  group.add(mesh(l, groundMat(), false));
  const q = [];
  for (let z = -60; z < 16; z += 2.6) bx(q, 0.16, 0.02, 1.3, 27.5, GY, z, '#f2eee0');
  for (let x = -60; x < 16; x += 2.6) bx(q, 1.3, 0.02, 0.16, x, GY, 35, '#f2eee0');
  // 小石と草むら
  for (let k = 0; k < 420; k++) { const x = -38 + r() * 66, z = -34 + r() * 66; if (x > 17 && z > 17) continue; if (road(x, z)) continue; if (k % 5) q.push(tint(at(new THREE.IcosahedronGeometry(0.05 + r() * 0.1, 0), x, GY + 0.04, z, r() * 3), ['#8d6f4d', '#c9b48c', '#8f8578'][k % 3])); else for (let i = 0; i < 4; i++) q.push(tint(at(new THREE.ConeGeometry(0.06, 0.34, 4), x + (r() - 0.5) * 0.4, GY + 0.15, z + (r() - 0.5) * 0.4), '#6f9a4a')); }
  // 掘り返した土と砕石を不定形の円で、重機の通り道を2本の轍で描く
  const blob = (x, z, s, col, y) => { const g = new THREE.CircleGeometry(s, 22).rotateX(-PI / 2), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.22 * Math.sin(a * 3 + x) + 0.12 * Math.sin(a * 5 + z); p.setXYZ(i, p.getX(i) * k * 1.35, 0, p.getZ(i) * k); } q.push(tint(at(g, x, GY + y, z, x * 0.7), col)); };
  for (let k = 0; k < 46 * 3; k++) r();
  const ruts = [[[27, 14], [14, 2], [-6, 6]], [[-6, 6], [-24, 10], [-30, -8]], [[27, -4], [6, -12], [-10, -28]], [[20, 16], [2, 14], [-8, 33]]];
  group.add(tracks(ruts.map((c) => bezier(...c)), GY + 0.02));
  group.add(mesh(q, painted(), false));
  const h = [], hr = rng(17), piles = [];
  const heap = (x, y, z, s, col) => {
    piles.push(tint(gravelMound(s * 1.45, s * 0.95, x, y, z), col));
    for (let k = 0; k < 70; k++) {
      const a = hr() * PI * 2, t = k < 45 ? 0.82 + hr() * hr() * 0.55 : 0.25 + hr() * 0.6, d = s * 1.45 * t, big = 0.05 + hr() * hr() * 0.13;
      C.set(col).multiplyScalar(0.72 + hr() * 0.55);
      piles.push(tint(at(new THREE.TetrahedronGeometry(big, 0), x + Math.cos(a) * d, y + s * 0.95 * Math.max(0, 1 - t ** 1.15) + big * 0.3, z + Math.sin(a) * d, hr() * 3), C.getHex()));
    }
  };
  const wall = (x, y, z, ry, k) => { for (let i = 0; i < k; i++) { const c = Math.cos(ry), t = Math.sin(ry), a = i * 1.5; bx(h, 1.44, 1.25, 0.14, x + a * c, y + 0.62, z - a * t, i % 4 === 3 ? '#cfd8dc' : '#f2f3ef', ry); bx(h, 1.44, 0.16, 0.16, x + a * c, y + 1.02, z - a * t, '#3f9a78', ry); } };
  for (const [x, z, s, col] of [[13, 4, 1.3, '#8f8a82'], [0, 11, 1.1, '#d9b675'], [3, 1, 1.4, '#b0603c'], [15, 15, 0.9, '#8c9096'], [-3, 19, 1.2, '#b5a48a'], [18, 9, 0.8, '#b0603c']]) heap(x, GY, z, s, col);
  wall(-6, GY, 12, -PI / 4, 7); wall(2, GY, -3, -PI / 4, 8); wall(-12, GY, 22, 0.1, 6);
  for (const [x, z] of [[9, 4], [16, 1], [-1, 6]]) for (let i = 0; i < 9; i++) cy(h, 0.19, 0.19, 2.2, x + (i % 3) * 0.42, GY + 0.2 + Math.floor(i / 3) * 0.34, z, ['#3f7fc0', '#2f9a86', '#d8562f'][Math.floor(i / 3)], 10, 0.4, PI / 2);
  // 穴の底: 色の違う土、砂利の山、白い囲いと資材
  for (const [x, z, s, col] of [[23, 24, 1.1, '#9ca2a8'], [34.7, 28.4, 1, '#b8945f'], [21.5, 29, 0.9, '#b0603c']]) heap(x, -0.56, z, s, col);
  wall(20, -0.56, 23, PI / 2, 4); wall(23, -0.56, 19.3, 0, 8);
  for (let i = 0; i < 6; i++) bx(h, 3, 0.16, 0.3, 27 + (i % 2) * 0.1, -0.45 + Math.floor(i / 3) * 0.18, 22.6 + (i % 3) * 0.38, '#d8422a', 0.4);
  group.add(mesh(h), mesh(piles, gravelMat()));
  // 穴の底と壁の地層
  const p = [], soil = [], dirt = [], peb = [];
  bx(p, 72, 0.4, 72, 54, -0.76, 54, '#8d6844');
  const floor = new THREE.PlaneGeometry(72, 72, 56, 56).rotateX(-PI / 2).translate(54, -0.55, 54), fp = floor.attributes.position, fc = new Float32Array(fp.count * 3);
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i), m = Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) + Math.sin(z * 0.37 - x * 0.13); C.set(m > 0.8 ? '#a9764a' : m < -0.8 ? '#6e5038' : '#8f6a45'); fc.set([C.r, C.g, C.b], i * 3); }
  floor.setAttribute('color', new THREE.BufferAttribute(fc, 3)); group.add(mesh([floor], groundMat(), false));
  const LAYER = [[-0.6, 0.9, '#6d4c34'], [0.3, 1.3, '#8b5f3e'], [1.6, 0.5, '#c9a368'], [2.1, 1.5, '#a5774c'], [3.6, 0.35, '#d8c29a'], [3.95, 0.85, '#94603a'], [4.8, 0.65, '#6b5138'], [5.45, 0.55, '#59452e']];
  for (const [y, h, col] of LAYER) for (let k = 0; k < 24; k++) {
    const d = 0.6 + r() * 0.35;
    bx(soil, d, h, 3.02, 18 - d / 2 + 0.3, y + h / 2, 18 + k * 3 + 1.5, col);
    bx(soil, 3.02, h, d, 18 + k * 3 + 1.5, y + h / 2, 18 - d / 2 + 0.3, col);
  }
  for (let k = 0; k < 130; k++) { const q = r() * r() * 40, y = 0.2 + r() * 4.8, s = 0.08 + r() * 0.2, side = r() < 0.5; peb.push(tint(at(new THREE.IcosahedronGeometry(s, 0), side ? 18.35 : 18.4 + q, y, side ? 18.4 + q : 18.35, r() * 3), ['#b9ac98', '#8f8272', '#d9cdb4'][k % 3])); }
  // 土止めの鋼の杭と横木
  for (let q = 24.6; q < 60; q += 4.2) for (const side of [0, 1]) { bx(p, side ? 0.22 : 0.3, 6.2, side ? 0.3 : 0.22, side ? q : 18.48, 2.7, side ? 18.48 : q, '#5d6a74'); }
  for (const y of [2.5, 4.9]) { bx(p, 42, 0.22, 0.22, 40, y, 18.62, '#e06a22'); bx(p, 0.22, 0.22, 42, 18.62, y, 40, '#e06a22'); }
  // はしご、水たまり、土の山、管
  for (const e of [-0.3, 0.3]) bar(p, [20 + e, 0, 29.5], [18.5 + e, 6.4, 29.5], 0.05, '#e8e4da');
  for (const [x, z, s] of [[33, 26, 1.8], [30, 33, 1.3], [21, 33, 1.5], [36, 20, 1.2]]) {
    dirt.push(tint(mound(s * 1.5, s * 0.85, x, -0.55, z), '#8f6a45'));
    for (let k = 0; k < 46; k++) { const a = r() * PI * 2, q = Math.sqrt(r()) * s * 1.7, y = Math.max(0, 1 - q / (s * 1.6)) * s * 0.8, big = r() ** 2; peb.push(tint(rubble(0.07 + big * 0.34, x + Math.cos(a) * q, -0.48 + y, z + Math.sin(a) * q, r() * 3, r()), ['#a5774c', '#8b5f3e', '#b98a5a', '#9a8a74'][k % 4])); }
  }
  group.add(mesh(soil, strataMat()), mesh(dirt, groundMat()));
  // 穴の底: 敷き板、轍、手押し車、一輪の道具
  for (let k = 0; k < 7; k++) bx(p, 0.5, 0.08, 2.8, 31.5 + k * 0.56, -0.5, 29.6, k % 2 ? '#d9a25e' : '#c8904e');
  group.add(tracks([Array.from({ length: 41 }, (_, k) => [20 + k * 0.6, 36.5 + Math.sin(k * 0.17)]), bezier([42, 20], [28, 24], [21, 45]), bezier([19, 27], [27, 30], [44, 40])], -0.53));
  for (let k = 0; k < 260; k++) { const x = 19 + r() * 24, z = 19 + r() * 24; peb.push(tint(at(new THREE.IcosahedronGeometry(0.05 + r() * 0.1, 0), x, -0.52, z, r() * 3), ['#7a5234', '#c49a6c', '#9a8a74'][k % 3])); }
  for (let i = 0; i < 3; i++) cy(p, 0.45, 0.45, 2.6, 25 + i * 0.95, -0.1, 20.2, '#9aa4ac', 14, 0, PI / 2);
  worker(p, 25.5, -0.55, 31, -2.4, { wave: 1 }); worker(p, 30.5, -0.55, 25.5, -1.8, { vest: '#3fae6a' });
  group.add(mesh(p), mesh(peb, painted(), false));
}
// ---- 締めの遠景 ----
// s は屋上から奥へ、q は画面の右へ
const VIEW = { x: -30, z: -28, at(s, q) { return [this.x + (q - s) * 0.707, this.z - (q + s) * 0.707]; }, s(x, z) { return (this.x - x + this.z - z) * 0.707; } };
const HZ = { value: new THREE.Color('#cfd8d0') }, FIN = { value: 0 };
// 窓の一覧。4列4階で、左下の隅は壁の白(窓のない面はここを使う)
const windowAtlas = () => {
  const map = canvasTex(512, (g, s) => {
    const r = rng(61), w = s / 8, box = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
    box('#ffffff', 0, 0, s, s);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = i * w, y = j * w, q = r(), lit = q < 0.2;
      // 階の境の段(上の明るい面と下の影)
      box('#f4ece6', x, y + w - 13, w, 4); box('#8f7f86', x, y + w - 9, w, 4);
      box('#c9bcb8', x + 11, y + 8, w - 22, w - 24);
      box(lit ? (q < 0.08 ? '#fff0c0' : '#ffc86a') : ['#2f3858', '#4a5578', '#6a7a9a', '#8d9cb4', '#3f4a68'][Math.floor(r() * 5)], x + 14, y + 11, w - 28, w - 30);
      box('#6e626c', x + 11, y + 8, w - 22, 4);
      const t = r();
      if (t < 0.25) box(lit ? '#e8a050' : '#d8d0c8', x + 14, y + 11, w - 28, 6 + Math.floor(r() * 14));
      else if (t < 0.4) box(lit ? '#e8a050' : '#b8a8b0', x + 14, y + 11, 11, w - 30);
      box('rgba(255,255,255,.4)', x + w / 2 - 1, y + 11, 3, w - 30);
      box('#fbf6f0', x + 9, y + w - 17, w - 18, 4);
      if (r() < 0.16) { box('#7c7078', x + w - 26, y + w - 23, 16, 10); box('#d6d0cc', x + w - 27, y + w - 25, 16, 10); }
    }
    for (const i of [2, 6]) { box('rgba(110,86,100,.28)', i * w - 3, 0, 6, s - 6); box('rgba(255,255,255,.5)', i * w - 6, 0, 3, s - 6); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
};
const backdropMat = () => {
  const m = new THREE.MeshBasicMaterial({ map: windowAtlas(), vertexColors: true, fog: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHz = HZ;
    sh.vertexShader = 'varying vec3 vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vK = position;');
    sh.fragmentShader = 'varying vec3 vK; uniform vec3 uHz;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
  float s = (${(VIEW.x + VIEW.z).toFixed(1)} - vK.x - vK.z) * .707;
  float far = mix(.06, .82, smoothstep(10., 50., s));
  far = max(far, .55 * (1. - smoothstep(${GY.toFixed(1)}, ${(GY + 4).toFixed(1)}, vK.y)) * smoothstep(14., 34., s));
  if (vMapUv.x > 3.) far *= .22;
  outgoingLight = mix(outgoingLight, uHz, far);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'kBackdrop';
  return m;
};
function backdrop(towers) {
  const pos = [], uv = [], col = [], r = rng(33);
  const quad = (p, t, color) => { C.set(color); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); uv.push(...t[i]); col.push(C.r, C.g, C.b); } };
  const WHITE = [[0.004, 0.004], [0.004, 0.004], [0.004, 0.004], [0.004, 0.004]], RIDGE = WHITE.map(([u, v]) => [u + 4, v]); // u が 4 なら山(もやを薄くする)
  // 見えるのは +z(夕日の当たる面)、+x(陰)、屋根の3面
  const box = (x, y, z, w, h, d, lit, shade, top, win) => {
    const a = w / 2, b = d / 2, off = Math.floor(Math.abs(x * 7 + z * 3)) % 8 / 8, t = (len) => (win ? [[off, 0], [off + len / 7.2, 0], [off + len / 7.2, h / 7.2], [off, h / 7.2]] : WHITE);
    quad([[x - a, y, z + b], [x + a, y, z + b], [x + a, y + h, z + b], [x - a, y + h, z + b]], t(w), lit);
    quad([[x + a, y, z + b], [x + a, y, z - b], [x + a, y + h, z - b], [x + a, y + h, z + b]], t(d), shade);
    quad([[x - a, y + h, z + b], [x + a, y + h, z + b], [x + a, y + h, z - b], [x - a, y + h, z - b]], WHITE, top);
  };
  const SKIN = [['#f2b27a', '#77618a', '#d9a59a'], ['#e8d0b0', '#6e6a92', '#c7b4ae'], ['#d98a6c', '#6a4e74', '#b98a8c'], ['#c9c2c8', '#5c6890', '#a8a4b8']];
  towers.forEach(([x, z, w, d, h], i) => {
    const [lit, shade, top] = SKIN[i % 4], steps = 1 + (i % 3);
    let y = GY, ww = w, dd = d, cx = x, cz = z;
    for (let k = 0; k < steps; k++) {
      const hh = k === steps - 1 ? GY + h - y : h * (k ? 0.24 : 0.56);
      box(cx, y, cz, ww, hh, dd, lit, shade, top, true);
      box(cx, y + hh, cz, ww + 0.3, 0.26, dd + 0.3, '#ffe2bc', '#8c7a9c', top);
      // 軒の下の影
      const zf = cz + dd / 2 + 0.012, xf = cx + ww / 2 + 0.012, lo = y + hh - 0.22, hi = y + hh;
      quad([[cx - ww / 2, lo, zf], [cx + ww / 2, lo, zf], [cx + ww / 2, hi, zf], [cx - ww / 2, hi, zf]], WHITE, '#a8786c');
      quad([[xf, lo, cz + dd / 2], [xf, lo, cz - dd / 2], [xf, hi, cz - dd / 2], [xf, hi, cz + dd / 2]], WHITE, '#4c3e62');
      if (k < steps - 1 || !(i % 2)) { // 屋上の機械と、その影
        const ty = y + hh + 0.27, mx = cx + ww * 0.22, mz = cz + dd * 0.2, flat = (x0, x1, z0, z1, c) => quad([[x0, ty, z1], [x1, ty, z1], [x1, ty, z0], [x0, ty, z0]], WHITE, c);
        flat(mx - 0.3, mx + 0.8, mz - 0.55, mz + 0.25, '#7a6486');
        box(mx, ty, mz, 0.6, 0.34, 0.45, '#e8d8cc', '#8a7a98', '#c4b8c0');
        box(mx - ww * 0.42, ty, mz + 0.02, 0.34, 0.22, 0.34, '#d8a890', '#705c80', '#b0a0b0');
        flat(cx - ww * 0.4, cx + ww * 0.1, cz - dd * 0.36, cz - dd * 0.24, '#8e7894');
      }
      y += hh + 0.26; cx -= ww * 0.1; cz -= dd * 0.08; ww *= 0.72; dd *= 0.74;
    }
    ww /= 0.72; dd /= 0.74;
    if (i % 2) { // 水槽
      for (const a of [-0.35, 0.35]) for (const b of [-0.35, 0.35]) box(cx + a, y, cz + b, 0.1, 0.7, 0.1, '#5a4660', '#4a3a58', '#4a3a58');
      const P = Array.from({ length: 9 }, (_, k) => [cx + Math.cos(k * PI / 4) * 0.62, cz + Math.sin(k * PI / 4) * 0.62]);
      for (let k = 0; k < 8; k++) { const [a, b] = P[k], [c, e] = P[k + 1], sun = Math.sin((k + 0.5) * PI / 4) > Math.cos((k + 0.5) * PI / 4) * 0.4; quad([[a, y + 0.7, b], [c, y + 0.7, e], [c, y + 1.7, e], [a, y + 1.7, b]], WHITE, sun ? '#eaa878' : '#6c5684'); quad([[a, y + 1.7, b], [c, y + 1.7, e], [cx, y + 2.15, cz], [cx, y + 2.15, cz]], WHITE, sun ? '#c9705a' : '#5a4670'); }
    } else { // 屋上の看板
      const sw = ww * 0.9, face = ['#ff8a5a', '#ffd27a', '#6fd0c8', '#f4f0e4'][(i >> 1) % 4];
      for (const a of [-0.4, 0.4]) box(cx + a * sw, y, cz, 0.12, 0.45, 0.12, '#5a4660', '#4a3a58', '#4a3a58');
      box(cx, y + 0.45, cz, sw, 0.95, 0.16, face, '#6a4e74', '#8c7a9c');
      for (let k = 0; k < 4; k++) box(cx - sw * 0.3 + k * sw * 0.2, y + 0.68 + (k % 2) * 0.08, cz + 0.1, sw * 0.11, 0.42, 0.02, '#7a3f5c', '#7a3f5c', '#7a3f5c');
    }
  });
  // 山。稜線を3枚重ねる。町の物(s <= 30)より十分奥に置かないと、木や家が山に浮いて見える
  [[53, 1.7, 1.1, '#5c4a72', '#7e5c74'], [59, 3, 1.5, '#8a6488', '#ad7684'], [66, 4.2, 1.9, '#b97f92', '#e39a86']].forEach(([s, base, amp, foot, crest], n) => {
    const top = (q) => GY + base + amp * (Math.sin(q * 0.11 + n * 2.1) * 0.55 + Math.sin(q * 0.27 + n * 5) * 0.3 + Math.sin(q * 0.71 + n) * 0.1) + (r() - 0.5) * 0.25;
    let q0 = -66, h0 = top(q0);
    for (let q = -64; q <= 66; q += 2) {
      const h1 = top(q), [ax, az] = VIEW.at(s - 3, q0), [bx1, bz] = VIEW.at(s - 3, q), [cx, cz] = VIEW.at(s, q), [dx, dz] = VIEW.at(s, q0);
      C.set(foot); const low = C.getHex(); C.set(crest); const high = C.getHex();
      const i0 = col.length;
      quad([[ax, GY - 0.4, az], [bx1, GY - 0.4, bz], [cx, h1, cz], [dx, h0, dz]], RIDGE, low);
      C.set(high); for (const v of [2, 4, 5]) col.splice(i0 + v * 3, 3, C.r, C.g, C.b);
      q0 = q; h0 = h1;
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [name, a, size] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, size));
  return fx(new THREE.Mesh(g, backdropMat()));
}
function town(group, anim) {
  const day = [], lit = [], r = rng(77), trees = [], tr = rng(19), towers = [];
  for (const [at2, q, h] of [[17, -27, 10], [23, -20, 14.5], [29, -26, 9], [19, -13, 8], [27, -9, 12], [31, -2, 7.5], [25, 5, 9.5], [30, 12, 13], [18, 15, 9], [22, 23, 15], [28, 29, 10.5], [16, 31, 8], [30, -35, 11], [26, 37, 9]]) { const [x, z] = VIEW.at(at2, q + (tr() - 0.5) * 2); towers.push([x, z, 2.6 + tr() * 2, 2.6 + tr() * 1.6, h]); }
  for (let gx = -100; gx < 70; gx += 4.6) for (let gz = -100; gz < 60; gz += 4.6) {
    const x = gx + r() * 1.8, z = gz + r() * 1.8, site = x > -40 && x < 46 && z > -37 && z < 46, hole = x > 14 && z > 14;
    if (site || hole || Math.abs(z - RIVER(x)) < 7 || x + z > 30) continue;
    if (VIEW.s(x, z) > 30 || towers.some(([a, b]) => Math.hypot(a - x, b - z) < 3.8)) continue;
    const q = r(); if (q < 0.5) house(day, lit, x, GY, z, 1.6 + r() * 1.5, 1 + r() * r() * 4.6, 1.6 + r() * 1.4, r, x > -50 && z > -46); else if (q < 0.86) tree(trees, x, GY, z, 0.8 + r() * 0.8, r);
  }
  // 橋
  for (const x of [-52, -8]) { const z = RIVER(x); bx(day, 2.4, 0.3, 13, x, GY + 0.7, z, '#d8d0c0'); for (let k = -6; k <= 6; k += 1.5) for (const e of [-1.1, 1.1]) bx(day, 0.1, 0.6, 0.1, x + e, GY + 1.1, z + k, '#b4482f'); }
  group.add(mesh(day, painted(), false), grove(trees, false), backdrop(towers));
  const winMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
  const win = fx(new THREE.Mesh(mergeGeometries(lit, false), winMat)); group.add(win);
  anim.push(() => { winMat.opacity = state.night; win.visible = state.night > 0.01; });
}

// 現場の小物: 柵、資材、車、人
function siteDress(group, anim) {
  const l = [], r = rng(5), M = kinds(), trees = [];
  const truck = (x, z, ry, body, load) => {
    const c = Math.cos(ry), s = Math.sin(ry), p = (a, b, d) => [x + a * c + d * s, GY + b, z - a * s + d * c];
    bx(M.rust, 3.6, 0.22, 1.2, ...p(0, 0.62, 0), '#3a3632', ry);
    rb(M.paint, 1.15, 0.62, 1.66, ...p(1.35, 1.06, 0), body, 0.16, ry); rb(M.glass, 1.0, 0.56, 1.56, ...p(1.33, 1.6, 0), '#7eacc4', 0.14, ry); rb(M.paint, 1.14, 0.17, 1.68, ...p(1.3, 1.95, 0), body, 0.08, ry);
    for (const [a, d] of [[0.84, -0.78], [0.84, 0.78], [1.82, -0.78], [1.82, 0.78], [1.83, 0]]) bx(M.paint, 0.08, 0.58, 0.08, ...p(a, 1.6, d), body, ry);
    bx(M.chrome, 0.1, 0.22, 1.7, ...p(1.96, 0.74, 0), '#b8bcc0', ry); for (let k = 0; k < 4; k++) bx(M.rubber, 0.04, 0.05, 0.8, ...p(1.93, 0.92 + k * 0.1, 0), '#2a2a2c', ry);
    for (const d of [-0.64, 0.64]) { bx(M.glass, 0.04, 0.18, 0.24, ...p(1.94, 1.08, d), '#fff0b0', ry); bx(M.rubber, 0.08, 0.3, 0.14, ...p(1.86, 1.62, d * 1.5), '#2a2a2c', ry); bx(M.glass, 0.03, 0.14, 0.2, ...p(-1.82, 0.84, d), '#e83a2a', ry); }
    const col = load === 'soil' ? '#d8d4c8' : body;
    bx(M.paint, 2.3, 0.1, 1.7, ...p(-0.6, 0.82, 0), col, ry);
    for (const d of [-0.83, 0.83]) { bx(M.paint, 2.3, 0.66, 0.09, ...p(-0.6, 1.18, d), col, ry); bx(M.paint, 2.38, 0.09, 0.15, ...p(-0.6, 1.53, d), col, ry); for (let k = 0; k < 5; k++) bx(M.paint, 0.09, 0.6, 0.06, ...p(-1.6 + k * 0.5, 1.17, d * 1.06), col, ry); }
    for (const a of [-1.74, 0.54]) bx(M.paint, 0.09, 0.66, 1.7, ...p(a, 1.18, 0), col, ry);
    if (load === 'soil') for (let k = 0; k < 60; k++) { const u = r() * 2 - 1, v = r() * 2 - 1; l.push(tint(at(new THREE.IcosahedronGeometry(0.14 + r() * 0.14, 0), ...p(-0.6 + u * 0.95, 1.1 + (1 - u * u) * (1 - v * v) * 0.75, v * 0.66), r() * 3, r() * 3), ['#a5774c', '#8b5f3e', '#b98a5a'][k % 3])); }
    else for (let k = 0; k < 7; k++) cy(M.rust, 0.11, 0.11, 2.1, ...p(-0.6, 0.98 + Math.floor(k / 4) * 0.2, -0.54 + (k % 4) * 0.34 + Math.floor(k / 4) * 0.17), '#8a5a44', 10, ry, 0, PI / 2);
    for (const a of [-1.2, -0.38, 1.36]) for (const d of [-0.86, 0.86]) {
      M.rubber.push(tint(at(new THREE.TorusGeometry(0.27, 0.13, 8, 18), ...p(a, 0.4, d), ry), '#232325'));
      cy(M.chrome, 0.17, 0.17, 0.22, ...p(a, 0.4, d), '#c8c4b8', 14, ry, PI / 2); cy(M.rust, 0.06, 0.06, 0.28, ...p(a, 0.4, d), '#6a5a4a', 8, ry, PI / 2);
      bx(M.paint, 0.66, 0.07, 0.34, ...p(a, 0.83, d), '#35363a', ry);
    }
  };
  truck(15, 9, -0.4, '#3f8f8a', 'soil'); truck(24, 6, 2.6, '#d8562f', 'box'); truck(-2, 20, 0.2, '#e8a81c', 'soil'); truck(8, -20, 1.9, '#4a7ac0', 'box');
  // 仮囲い
  for (let k = 0; k < 34; k++) { const x = -38 + k * 2.05; bx(l, 1.98, 1.3, 0.1, x, GY + 0.65, -36, k % 2 ? '#e8ecee' : '#cfe2d8'); }
  for (let k = 0; k < 33; k++) { const z = -35 + k * 2.05; bx(l, 0.1, 1.3, 1.98, -40, GY + 0.65, z, k % 2 ? '#e8ecee' : '#cfe2d8'); }
  // 事務所の箱と資材の束
  for (const [x, z, col] of [[-30, 8, '#e8e4da'], [-30, 12, '#cfd8dc'], [12, -6, '#e8e4da']]) { bx(l, 4, 1.7, 2.2, x, GY + 0.85, z, col); bx(l, 4.1, 0.15, 2.3, x, GY + 1.75, z, '#5d6a74'); for (let i = -1; i <= 1; i++) bx(l, 0.8, 0.7, 0.05, x + i * 1.2, GY + 1, z + 1.12, '#8fc6d8'); }
  const spots = [[14, 2], [3, 24], [-3, 14], [16, -2], [6, -3], [-20, 4], [-26, -4], [12, 22], [1, -12], [-24, 18], [22, 0]];
  for (const [x, z] of spots) { const q = r(); if (q < 0.34) for (let i = 0; i < 5; i++) bx(l, 3.4, 0.16, 0.34, x + (i % 2) * 0.15, GY + 0.1 + Math.floor(i / 3) * 0.2, z + (i % 3) * 0.42, '#b4482f', 0.5); else if (q < 0.67) for (let i = 0; i < 6; i++) cy(l, 0.3, 0.3, 2.4, x + (i % 3) * 0.64, GY + 0.3 + Math.floor(i / 3) * 0.55, z, '#9aa4ac', 10, 0, PI / 2); else for (let i = 0; i < 8; i++) bx(l, 0.62, 0.42, 0.62, x + (i % 2) * 0.68, GY + 0.22 + Math.floor(i / 4) * 0.44, z + (Math.floor(i / 2) % 2) * 0.68, i % 3 ? '#d98a4a' : '#c96a3a'); }
  for (const [x, z, a, o] of [[20, 10, 0.5, {}], [13, 17.5, -1.7, { wave: 1 }], [4, 21, 2.6, { vest: '#3fae6a' }], [-1, 16, 1.2, {}], [13, -3, 0.3, { hat: '#ffffff' }], [-18, 6, 1.4, { wave: 1 }], [24, 15, -0.8, {}], [17, 3, 2, { vest: '#3fae6a' }]]) worker(l, x, GY, z, a, o);
  for (const [x, z] of [[24, 12], [16, 22], [2, 27], [-8, 24], [-34, -10], [26, -8], [30, 8], [-16, 26], [8, 30], [-30, 26], [34, -2], [14, -26]]) tree(trees, x, GY, z, 1.1 + r() * 0.6, r);
  // 通りの角のコーン
  for (let k = 0; k < 14; k++) { const x = 25.6 + (k % 2) * 0.2, z = 17 - k * 1.7; l.push(tint(at(new THREE.ConeGeometry(0.2, 0.6, 14), x, GY + 0.3, z), '#ff6a1c')); cy(l, 0.09, 0.115, 0.1, x, GY + 0.34, z, '#f4f4ee', 14); bx(l, 0.4, 0.06, 0.4, x, GY + 0.03, z, '#ff6a1c'); }
  group.add(mesh(l), grouped(M), grove(trees, true));
}

// 建ち上がる塔。玉が先へ進むほど、下の階から順に現れる
function tower(group, anim) {
  const stages = [];
  const add = (need, list, base, lit, glass) => {
    const g = new THREE.Group(), m = mesh(list); m.position.y = -base; const hold = new THREE.Group(); hold.position.y = base; hold.add(m); g.add(hold);
    if (glass?.length) { const w = mesh(glass, glassTower(), false); w.position.y = -base; hold.add(w); }
    if (lit?.length) { const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }), w = fx(new THREE.Mesh(mergeGeometries(lit, false), mat)); w.position.y = -base; hold.add(w); anim.push(() => { mat.opacity = state.night; w.visible = state.night > 0.01; }); }
    group.add(g); const s = { need, hold, k: 0 }; stages.push(s);
  };
  // 鉄骨の骨組み(道の下)。1 階ずつ
  const frame = (l, x0, x1, z0, z1, y0, y1) => {
    for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) bx(l, 0.28, y1 - y0, 0.28, x, (y0 + y1) / 2, z, '#b4482f');
    for (const z of [z0, (z0 + z1) / 2, z1]) bx(l, x1 - x0, 0.26, 0.18, (x0 + x1) / 2, y1 - 0.13, z, '#c2543a');
    for (const x of [x0, (x0 + x1) / 2, x1]) bx(l, 0.18, 0.26, z1 - z0, x, y1 - 0.13, (z0 + z1) / 2, '#c2543a');
    bar(l, [x1, y0, z0], [x1, y1, (z0 + z1) / 2], 0.06, '#8e3422'); bar(l, [x0, y0, z1], [(x0 + x1) / 2, y1, z1], 0.06, '#8e3422');
  };
  // 打ちたての床と足場の坂の下
  let l = []; frame(l, 2.4, 9.6, 4.4, 9.6, GY, 8.7); add(0, l, GY);
  l = []; frame(l, -11.6, 1.6, 1.4, 7.6, GY, 8.7); add(1, l, GY);
  l = []; frame(l, -11.6, -7.4, -10.6, 7.6, 8.7, 11.2); add(3, l, 8.7);
  l = []; frame(l, -11.6, -7.4, -10.6, -6.4, 11.2, 12.9); add(3, l, 11.2);
  // 鉄骨の段の下: 床がのって、窓がはまる
  const floors = (need, x0, x1, z0, z1, y0, n, h) => {
    for (let i = 0; i < n; i++) {
      const l = [], lit = [], gl = [], y = y0 + i * h, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
      bx(l, w + 0.5, 0.24, d + 0.5, cx, y + h - 0.12, cz, '#efe6d2');
      bx(l, w - 0.5, h - 0.24, d - 0.5, cx, y + (h - 0.24) / 2, cz, i % 2 ? '#e7d3b4' : '#f0e2c8');
      for (let x = x0 + 0.9; x < x1 - 0.5; x += 1.25) { bx(gl, 0.86, h - 0.84, 0.06, x, y + h / 2 - 0.1, z1 - 0.22, '#3c5f74'); bx(l, 0.05, h - 0.84, 0.05, x, y + h / 2 - 0.1, z1 - 0.18, '#f4efe2'); bx(l, 0.9, 0.05, 0.05, x, y + h / 2 + 0.16, z1 - 0.18, '#f4efe2'); bx(l, 0.98, 0.09, 0.2, x, y + 0.34, z1 - 0.18, '#d8cbb0'); bx(lit, 0.68, h - 1.02, 0.02, x, y + h / 2 - 0.1, z1 - 0.18, '#ffd47a'); bx(l, 0.95, 0.1, 0.22, x, y + h - 0.45, z1 - 0.2, '#3f8f8a'); }
      for (let z = z0 + 0.9; z < z1 - 0.5; z += 1.25) { bx(gl, 0.06, h - 0.84, 0.86, x1 - 0.22, y + h / 2 - 0.1, z, '#3c5f74'); bx(l, 0.05, h - 0.84, 0.05, x1 - 0.18, y + h / 2 - 0.1, z, '#f4efe2'); bx(l, 0.05, 0.05, 0.9, x1 - 0.18, y + h / 2 + 0.16, z, '#f4efe2'); bx(l, 0.2, 0.09, 0.98, x1 - 0.18, y + 0.34, z, '#d8cbb0'); bx(lit, 0.02, h - 1.02, 0.68, x1 - 0.18, y + h / 2 - 0.1, z, '#ffd47a'); bx(l, 0.22, 0.1, 0.95, x1 - 0.2, y + h - 0.45, z, '#3f8f8a'); }
      if (i === n - 1 && x0 > -30) {
        const top = y + h, r = rng(Math.round(x0 * 7 + z0));
        bx(l, w - 0.2, 0.04, d - 0.2, cx, top + 0.01, cz, '#a9aca6');
        for (let x = x0 + 0.6; x < x1; x += 0.9) for (const z of [z0 + 0.3, z1 - 0.3]) cy(l, 0.035, 0.035, 0.6, x, top + 0.3, z, '#8a4a30', 4);
        for (let z = z0 + 0.7; z < z1 - 0.5; z += 0.55) bx(l, w - 0.7, 0.025, 0.035, cx, top + 0.04, z, '#8a4a30');
        for (let x = x0 + 0.7; x < x1 - 0.5; x += 0.55) bx(l, 0.035, 0.025, d - 0.9, x, top + 0.06, cz, '#8a4a30');
        bx(l, 2.2, 0.06, 1.6, x0 + 2, top + 0.06, z0 + 2.4, '#3f7fc0', 0.3);
        for (let k = 0; k < 6; k++) bx(l, 2.4, 0.08, 0.2, x1 - 2.2, top + 0.08 + (k % 2) * 0.09, z0 + 1.2 + k * 0.28, '#d9a25e', 0.15);
        for (let k = 0; k < 5; k++) cy(l, 0.22, 0.26, 0.5, x0 + 1.2 + r() * (w - 2.4), top + 0.26, cz + r() * (d / 2 - 1), k % 2 ? '#e8e4da' : '#e06a22', 10);
        worker(l, cx - 1, top, cz + 1.4, r() * 6, { wave: 1 }); worker(l, cx + 2, top, cz - 1, r() * 6, { vest: '#3fae6a' });
      }
      add(need + i * 0.34, l, y, lit, gl);
    }
  };
  floors(1, -17, -5.6, -18, -10, GY, 5, 2.6);
  floors(3, -17, -10, -22.2, -18, GY, 5, 2.6);
  floors(2, -35, -27, -32, -24, GY, 6, 2.7);
  // 鉄骨の段を受ける柱
  l = []; for (const [x, z] of [[-6, -18], [-6, -13], [-6, -9.6], [-8.8, -21.8], [-5.2, -21.8], [-9, -20], [-13, -20], [-16.8, -20]]) bx(l, 0.3, 18.8 - GY, 0.3, x, (18.8 + GY) / 2, z, '#8e3422'); add(4, l, GY);
  // 屋上の仕上げ: 手すり、植木、ベンチ、灯り
  // 屋上の仕上げ: 手すり、植木鉢と花、ベンチ、望遠鏡、灯り
  l = []; const lit = [], blooms = [], r = rng(9), G = kinds(), bushes = [];
  for (const [x, z] of [[-34.3, -31.3], [-34.3, -28], [-34.3, -25], [-31, -31.3], [-28, -31.3]]) {
    const pot = new THREE.LatheGeometry([[0.001, 0], [0.34, 0], [0.4, 0.1], [0.5, 0.46], [0.57, 0.48], [0.57, 0.58], [0.47, 0.58], [0.45, 0.5], [0.001, 0.5]].map((q) => new THREE.Vector2(...q)), 24);
    l.push(tint(at(pot, x, 22, z), '#c4693c')); cy(l, 0.46, 0.46, 0.02, x, 22.52, z, '#4a3022', 20); cy(l, 0.515, 0.49, 0.07, x, 22.34, z, '#f0dcb8', 24);
    bushes.push({ x, y: 21.99, z, k: 0.66, ry: r() * 6, kind: 0, col: '#4f9a44' });
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = 0.2 + r() * 0.28, fx2 = x + Math.cos(a) * q, fz = z + Math.sin(a) * q, fy = 22.6 + (0.5 - q) * 1.5 + r() * 0.18, col = ['#ff6a8e', '#ffd24a', '#fff6ec', '#ff9a3c'][Math.floor(r() * 4)]; for (let j = 0; j < 5; j++) ball(blooms, 0.036, fx2 + Math.cos(j * 1.256) * 0.045, fy, fz + Math.sin(j * 1.256) * 0.045, col, 5, 3); ball(blooms, 0.028, fx2, fy + 0.025, fz, '#e8a01c', 5, 3); }
    for (let i = 0; i < 18; i++) { const a = r() * 6.28, q = 0.42 + r() * 0.14; const leaf = new THREE.SphereGeometry(0.11, 6, 4); leaf.scale(1, 0.22, 0.55); l.push(tint(at(leaf, x + Math.cos(a) * q, 22.56 + r() * 0.12, z + Math.sin(a) * q, -a, 0, 0.35), ['#5d9a48', '#8cc05a'][i % 2])); }
  }
  // 木のベンチ
  for (const [x, z, ry] of [[-32.65, -31.55, 0], [-34.55, -26.5, PI / 2]]) {
    const c = Math.cos(ry), s = Math.sin(ry), p = (a, b, d) => [x + a * c + d * s, 22 + b, z - a * s + d * c];
    for (let k = 0; k < 3; k++) rb(l, 1.5, 0.05, 0.13, ...p(0, 0.34, -0.14 + k * 0.15), '#b8763c', 0.02, ry);
    for (let k = 0; k < 2; k++) rb(l, 1.5, 0.12, 0.05, ...p(0, 0.52 + k * 0.17, -0.24), '#b8763c', 0.02, ry);
    for (const a of [-0.66, 0.66]) { bx(G.chrome, 0.06, 0.34, 0.36, ...p(a, 0.17, 0), '#6a6e74', ry); bx(G.chrome, 0.06, 0.5, 0.05, ...p(a, 0.56, -0.26), '#6a6e74', ry); }
  }
  // 町を見わたす望遠鏡
  bar(G.chrome, [-28.6, 22, -24.7], [-28.3, 22.75, -24.5], 0.035, '#d8c890'); bar(G.chrome, [-28.0, 22, -24.7], [-28.3, 22.75, -24.5], 0.035, '#d8c890'); bar(G.chrome, [-28.3, 22, -24.1], [-28.3, 22.75, -24.5], 0.035, '#d8c890');
  bar(G.chrome, [-28.0, 22.72, -24.2], [-28.75, 22.98, -24.95], 0.11, '#d8a840', 14); bar(G.rubber, [-28.73, 22.97, -24.93], [-28.86, 23.02, -25.06], 0.14, '#3b3b3e', 14);
  group.add(mesh(blooms, painted(), false));
  group.add(grove(bushes, true));
  bx(l, 0.16, 4.6, 0.16, -34.6, 24.2, -31.6, '#e8e4da'); bx(l, 1.5, 0.9, 0.05, -33.8, 26, -31.6, '#e2793f');
  group.add(grouped(G));
  const posts = [[-35, -32], [-35, -24], [-27, -32], [-35, -28], [-31, -32]];
  for (const [x, z] of posts) { cy(l, 0.035, 0.05, 2.2, x, 23.1, z, '#a8784c', 10); ball(l, 0.06, x, 24.23, z, '#d8b060'); }
  for (const [a, b] of [[0, 3], [3, 1], [0, 4], [4, 2]]) for (let i = 1; i < 8; i++) { const t = i / 8, x = posts[a][0] + (posts[b][0] - posts[a][0]) * t, z = posts[a][1] + (posts[b][1] - posts[a][1]) * t, y = 24.2 - Math.sin(t * PI) * 0.45; ball(lit, 0.11, x, y, z, ['#ffd47a', '#ff9a6a', '#fff0c0'][i % 3], 6, 5); ball(l, 0.05, x, y, z, '#c9b890', 4, 3); }
  add(5, l, 22, lit);
  let last = 0;
  anim.push((t, w) => {
    const prog = Math.max(w.checkIndex + 1, 0) + (w.done ? 3 : 0);
    const step = clamp((w.t - last) * 2.2); last = w.t;
    for (const s of stages) {
      const on = prog >= s.need ? 1 : 0; s.k += (on - s.k) * step;
      const k = s.k, pop = k < 0.995 ? k + Math.sin(k * PI) * 0.12 : 1; s.hold.visible = k > 0.02; s.hold.scale.y = Math.max(0.001, pop);
    }
  });
}

// 道を支える足場と、飾り
function supports(group, anim) {
  const l = [];
  const pole = (x, z, y0, y1) => bar(l, [x, y0, z], [x, y1, z], 0.07, '#8f9aa2', 6);
  const scaffold = (x0, x1, z0, z1, top) => {
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 2))) for (const z of [z0, z1]) pole(x, z, GY, typeof top === 'function' ? top(x, z) : top);
    const h = typeof top === 'function' ? Math.min(top(x0, z0), top(x1, z1)) : top;
    for (let y = GY + 1.6; y < h; y += 1.6) { bx(l, x1 - x0, 0.07, 0.34, (x0 + x1) / 2, y, z1, '#c8904e'); bar(l, [x0, y, z0], [x1, y, z0], 0.04, '#8f9aa2', 4); bar(l, [x0, y - 1.6, z1], [x0 + 2, y, z1], 0.035, '#8f9aa2', 4); }
  };
  const ramp = (x) => 9 + (2 - x) * 0.25 - 0.3;
  scaffold(-8, 2, 5.15, 7.85, ramp);
  scaffold(-11.8, -8, 1.15, 7.85, 11.2);
  // ショベル脇の板と、昇降機の下の床
  group.add(mesh(l));
}

// 樽車: 樽の胴は奥側だけ立て、手前は開ける
function mixer(group, anim) {
  const shell = new THREE.CylinderGeometry(2.1, 2.1, 6, 28, 1, true, PI * 0.56, PI * 0.5);
  shell.rotateZ(PI / 2); shell.translate(14, 7.85, 15.5);
  const map = canvasTex(256, (g, s) => { g.fillStyle = '#e8e4da'; g.fillRect(0, 0, s, s); g.strokeStyle = '#d8562f'; g.lineWidth = 36; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * s / 2, 0); g.lineTo(i * s / 2 + s / 2, s); g.stroke(); } });
  const drum = new THREE.Mesh(shell, phys({ map, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide })); drum.castShadow = drum.receiveShadow = true; group.add(drum);
  const l = [];
  const hoop = (x, r, color) => { const g = new THREE.TorusGeometry(r, 0.11, 8, 30, PI * 1.02); g.rotateZ(-0.02); g.rotateY(PI / 2); l.push(tint(at(g, x, 6, 15.5), color)); };
  hoop(10.6, 2.45, '#d8562f'); hoop(17.4, 2.45, '#d8562f');
  // 運転席と車輪
  bx(l, 1.8, 1.9, 2.6, 18.9, GY + 1.6, 12, '#3f8f8a'); bx(l, 1.84, 0.7, 2.2, 18.9, GY + 2.05, 12, '#8fc6d8'); bx(l, 8.4, 0.4, 1.2, 14.6, GY + 0.3, 12.8, '#35363a');
  for (const x of [11.2, 13, 18.8]) for (const z of [12.2, 13.2]) cy(l, 0.55, 0.55, 0.4, x, GY + 0.55, z, '#222326', 16, 0, PI / 2);
  for (const x of [11.2, 13, 16.8]) cy(l, 0.5, 0.5, 0.4, x, GY + 0.05, 17.7, '#222326', 16, 0, PI / 2);
  worker(l, 18.9, GY + 2.55, 12, 0.6, { wave: 1 });
  group.add(mesh(l));
  anim.push((t) => { map.offset.y = (t * 0.22) % 1; const d = floorMat('drum').map; d.offset.y = -(t * 0.45) % 1; });
}

// 投光器の灯り。雨つぶは灯りの光の中で光る
const FLOODS = [[-12.4, 15.6, 1.2], [-6.6, 14.2, 9.4], [-12.4, 16.4, -6.6]];
const RAINK = { value: FLOODS.map((p) => new THREE.Vector3(...p)) };
const rainMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { lamps: RAINK },
  vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec3 w; uniform vec3 lamps[3];
  void main(){ float k = 0.; for (int i = 0; i < 3; i++) { vec3 d = w - lamps[i]; float fall = clamp(-d.y / 10., 0., 1.); float rad = .5 + fall * 2.6; k += step(d.y, .2) * exp(-dot(d.xz, d.xz) / (rad * rad)) * (1. - fall * .5); }
    gl_FragColor = vec4(mix(vec3(.45, .6, .85) * .2, vec3(1., .86, .58) * 2.6, clamp(k, 0., 1.)), mix(.75, .95, clamp(k, 0., 1.)));
    #include <colorspace_fragment>
  }` });
function floods(group, anim) {
  const g = new THREE.Group(), M = kinds(), lens = [], lights = [], cones = [];
  const coneMat = beamMat(), pools = [], poolMat = glowMat('#ffc066', 0);
  poolMat.map = canvasTex(128, (c, s) => { const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#999'); q.addColorStop(0.7, '#2a2a2a'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
  for (const [x, y, z] of FLOODS) {
    bar(M.rust, [x - 0.35, GY, z - 0.35], [x - 0.35, y + 0.2, z - 0.35], 0.07, '#4a4a4e', 8); bar(M.rust, [x - 0.35, y + 0.2, z - 0.35], [x, y + 0.2, z], 0.05, '#4a4a4e', 8);
    rb(M.paint, 0.62, 0.34, 0.62, x, y + 0.2, z, '#f2b51c', 0.1); cy(M.chrome, 0.26, 0.32, 0.14, x, y - 0.02, z, '#c8ccd0', 18);
    cy(lens, 0.23, 0.23, 0.05, x, y - 0.1, z, '#ffffff', 18);
    const high = y - GY - 0.1, cone = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 3.4, high, 40, 1, true), coneMat)); cone.position.set(x, y - 0.1 - high / 2, z); cones.push(cone); g.add(cone);
    const pool = fx(new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-PI / 2), poolMat)); pool.position.set(x, GY + 0.06, z); cones.push(pool); g.add(pool);
    const lamp = new THREE.PointLight('#ffc878', 0, 11, 1.5); lamp.position.set(x, y - 0.6, z); group.add(lamp); lights.push(lamp);
  }
  const lm = new THREE.MeshBasicMaterial({ color: lin('#ffe2a8') });
  g.add(grouped(M), mesh(lens, lm, false)); group.add(g);
  anim.push(() => {
    const d = state.tod, rn = rainy(d), dusk = ease(3.0, 3.5, d), on = Math.max(rn, dusk * 0.4);
    g.visible = d > 1.1;
    for (const l of lights) l.intensity = on * 42;
    for (const c of cones) c.visible = rn > 0.05; coneMat.uniforms.uOn.value = rn; poolMat.opacity = 0.85 * rn;
    lm.color.copy(lin('#ffe2a8')).multiplyScalar(0.4 + 2.6 * on);
  });
}
// 鉄骨を溶接する人。火花が手もとの鉄を照らす
function welder(group, anim) {
  const x = -12.6, y = 17.75, z = -16.9, M = kinds(), man = [];
  bx(M.rust, 4.2, 0.14, 0.8, x, y, z, '#b4482f'); bx(M.rust, 4.2, 0.5, 0.14, x, y - 0.3, z, '#8e3422'); bx(M.rust, 4.2, 0.14, 0.8, x, y - 0.6, z, '#b4482f');
  for (let i = -6; i <= 6; i++) ball(M.chrome, 0.045, x + i * 0.3, y - 0.3, z + 0.09, '#e9c3a8', 6, 4);
  bar(M.rust, [x - 1.8, y - 0.6, z], [x - 1.8, y - 3.2, z - 1.4], 0.09, '#8e3422');
  worker(man, x - 0.55, y + 0.07, z, PI / 2, { vest: '#3fae6a', hat: '#f2b51c' });
  rb(man, 0.12, 0.3, 0.3, x - 0.4, y + 0.87, z, '#3b3b3e', 0.05);
  bar(M.chrome, [x - 0.3, y + 0.42, z + 0.1], [x + 0.02, y + 0.12, z + 0.05], 0.03, '#c8ccd0');
  group.add(grouped(M), mesh(man));
  const n = 90, sparks = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1, 0.035), new THREE.MeshBasicMaterial({ color: lin('#ffd890').multiplyScalar(3), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), n)), r = rng(61);
  const seeds = Array.from({ length: n }, () => [r() * 6.28, 0.6 + r() * 2.4, 0.8 + r() * 3.2, r()]), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  const core = fx(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: lin('#e8f4ff').multiplyScalar(4) }))); core.position.set(x + 0.05, y + 0.12, z + 0.05);
  const light = new THREE.PointLight('#ffc48a', 0, 8, 1.5); light.position.set(x + 0.1, y + 0.55, z + 0.5);
  sparks.frustumCulled = false; group.add(sparks, core, light);
  anim.push((t) => {
    // 溶接は数秒続けて、ひと息つく
    const burst = ease(0, 0.25, t % 5.5) * (1 - ease(3.9, 4.4, t % 5.5)), flick = 0.8 + 0.2 * Math.sin(t * 31) * Math.sin(t * 17);
    light.intensity = burst * flick * 16; core.visible = burst > 0.1; core.scale.setScalar(flick);
    for (let i = 0; i < n; i++) {
      const [a, sp, vy, ph] = seeds[i], age = (t * 1.5 + ph) % 1 * 0.8;
      v.set(Math.cos(a) * sp, vy - 9.8 * age, Math.sin(a) * sp);
      o.position.set(x + 0.05 + Math.cos(a) * sp * age, y + 0.12 + vy * age - 4.9 * age * age, z + 0.05 + Math.sin(a) * sp * age);
      o.scale.set(1, v.length() * 0.08 * burst * (1 - age) + 0.001, 1); o.quaternion.setFromUnitVectors(up, v.normalize()); o.updateMatrix(); sparks.setMatrixAt(i, o.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true; CLOCK.value = t;
  });
}


// 朝の光の筋、昼の虹、雨、空の丸天井
function weather(group, anim) {
  const beamTex = canvasTex(128, (g, s) => { const q = g.createLinearGradient(0, 0, s, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,.1)'); v.addColorStop(1, 'rgba(0,0,0,.95)'); g.fillStyle = v; g.fillRect(0, 0, s, s); });
  const beamMat = glowMat('#ffe6b0', 0.3); beamMat.map = beamTex;
  const rays = new THREE.Group();
  for (const [x, z, w, h] of [[18.5, 23, 1.6, 12], [21, 19, 1, 11], [26, 17, 2, 12]]) { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, h), beamMat)); m.position.set(x + 2.2, 5, z + 1); m.rotation.set(0, PI / 4, -0.5, 'YXZ'); rays.add(m); }
  group.add(rays);
  const puff = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const mistMat = new THREE.SpriteMaterial({ map: puff, color: '#e8f0f6', transparent: true, opacity: 0.3, depthWrite: false }), mist = new THREE.Group(), mr = rng(12);
  for (let i = 0; i < 46; i++) { const m = fx(new THREE.Sprite(mistMat)); let x, z; do { x = 16 + mr() * 30; z = 16 + mr() * 30; } while (x + z > 44); m.position.set(x, -0.1 + mr() * 1.3 + (x < 19 || z < 19 ? 4 : 0), z); m.scale.set(5 + mr() * 6, 2 + mr() * 2, 1); m.userData.x = x; mist.add(m); }
  group.add(mist);
  // 虹は 1 枚の帯。色はにじみ、両端と足もとは空に溶ける
  const bowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { o: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform float o;
    vec3 hue(float h){ return clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
    void main(){ float rr = length(q), up = q.y / rr;
      float t = (rr - 15.6) / 4.6, a = pow(max(0., sin(clamp(t, 0., 1.) * 3.14159)), 1.6);
      vec3 c = mix(hue((1. - t) * .78), vec3(1.), .28);
      float t2 = (rr - 21.6) / 2.6, a2 = pow(max(0., sin(clamp(t2, 0., 1.) * 3.14159)), 2.);
      if (a2 > 0.) c = mix(hue(t2 * .78), vec3(1.), .4);
      float al = (a * .34 + a2 * .1) * smoothstep(.05, .7, up) * o;
      gl_FragColor = vec4(c, al);
      #include <colorspace_fragment>
    }` });
  const bow = fx(new THREE.Mesh(new THREE.RingGeometry(15.6, 24.2, 96, 1, 0, PI), bowMat));
  group.add(bow); rainbow = bow;
  const n = 700, rain = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(0.016, 0.55, 0.016), rainMat(), n)), r = rng(3), seeds = Array.from({ length: n }, () => [r() * 26 - 13, r() * 16, r() * 26 - 13, 0.8 + r() * 0.4]), o = new THREE.Object3D();
  rain.frustumCulled = false; group.add(rain);
  const dome = fx(new THREE.Mesh(new THREE.SphereGeometry(95, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 }, sun: { value: new THREE.Vector3(-0.75, 0.02, -0.66).normalize() }, sunC: { value: new THREE.Color() }, fin: FIN },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; uniform vec3 top, mid, low, sun, sunC; uniform float night, fin; float kh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float kn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kh(i), kh(i + vec2(1., 0.)), f.x), mix(kh(i + vec2(0., 1.)), kh(i + vec2(1.)), f.x), f.y); } float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); } void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = y > 0. ? mix(mid, top, smoothstep(0., .55, y)) : mix(mid, low, smoothstep(0., .35, -y)); float s = max(dot(n, sun), 0.); float cl = smoothstep(.55, 1., sin(atan(n.z, n.x) * 9. + sin(y * 23.) * 2.) * .5 + sin(y * 55. + atan(n.z, n.x) * 4.) * .5 + .25) * smoothstep(-.5, -.25, y) * (1. - smoothstep(.25, .5, y)); c = mix(c, sunC * .9 + top * .35, cl * .5 * (1. - night)); c += sunC * (pow(s, 600.) * 2.2 + pow(s, 14.) * .45); float st = step(.997, h(floor(n * 140.))); c += st * night * step(0., y); if (fin > 0.) { float az = atan(n.x - n.z, -n.x - n.z), e = y + .37; vec3 e0 = vec3(1., .5, .2), e1 = vec3(.86, .3, .27), e2 = vec3(.17, .17, .45); vec3 k = mix(mix(e0, e1, smoothstep(.03, .1, e)), e2, smoothstep(.09, .24, e)); vec2 sp = vec2(az + .1, (y + .314) * 1.5); float dd = length(sp); k += vec3(1., .55, .2) * exp(-dd * dd * 38.) * .75; for (int i = 0; i < 2; i++) { float fi = float(i); vec2 q = vec2(az * (5. + fi * 4.) + fi * 7.3, (e + az * .012) * (40. + fi * 26.)); float c0 = kn(q) * .65 + kn(q * 2.6 + 4.) * .35; float body = smoothstep(.58, .76, c0) * smoothstep(.005, .03, e); float rim = body * (1. - smoothstep(.58, .76, kn(q - vec2(0., .55)) * .65 + kn((q - vec2(0., .55)) * 2.6 + 4.) * .35)); k = mix(k, mix(vec3(.3, .14, .3), vec3(.95, .36, .2), exp(-dd * 2.5)), body * .8); k += vec3(1., .66, .34) * rim * (.3 + .7 * exp(-dd * 2.)); } k = mix(k, vec3(1.5, 1.15, .7), smoothstep(.05, .04, dd)); c = mix(c, k, fin); } gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' })));
  dome.renderOrder = -10; dome.frustumCulled = false; group.add(dome);
  anim.push((t, w) => {
    const d = state.tod, b = w.ball, sh = ease(1.45, 1.85, d) * (1 - ease(2.15, 2.4, d));
    mistMat.opacity = 0.22 * (1 - ease(0.15, 0.8, d)); mist.visible = mistMat.opacity > 0.01; for (const m of mist.children) m.position.x = m.userData.x + Math.sin(t * 0.13 + m.userData.x) * 1.5;
    beamMat.opacity = 0.5 * (1 - ease(0.25, 0.8, d)) * (0.85 + 0.15 * Math.sin(t * 0.7)); rays.visible = beamMat.opacity > 0.01;
    const bo = clearing(d); bowMat.uniforms.o.value = bo; bow.visible = bo > 0.01;
    rain.visible = sh > 0.05; rain.count = Math.floor(n * sh);
    if (rain.visible) { for (let i = 0; i < rain.count; i++) { const [x, y, z, v] = seeds[i]; o.position.set(b.x + x, b.y - 4 + ((y - t * 13 * v) % 16 + 16) % 16, b.z + z); o.rotation.z = 0.12; o.updateMatrix(); rain.setMatrixAt(i, o.matrix); } rain.instanceMatrix.needsUpdate = true; }
    dome.position.set(b.x, b.y, b.z);
  });
  return dome;
}

const SKY = [['#8fb4d8', '#dfe8ee', '#b9b8b4'], ['#5aa6e6', '#cfe9f6', '#a8b48c'], ['#6f93b8', '#cdd9dc', '#8a9a90'], ['#3f6cc0', '#a7a0d4', '#f6c48a'], ['#070d2e', '#27336a', '#141a36']];
const HAZE = ['#c4d2de', '#bcd8ea', '#a9bcc8', '#dcb6b4', '#1b2450'];
const SUN = ['#ffd9b0', '#fff6e4', '#e4edff', '#ffc078', '#8ea6ff'];
const POW = [2.1, 3.1, 2.3, 3.0, 1.0], ENV = [0.85, 0.95, 0.85, 0.85, 0.35], NEAR = [6, 9, 5, 16, 10], FAR = [42, 62, 46, 170, 62], BLOOM = [0.26, 0.18, 0.25, 0.24, 0.7];
const lc = (list) => list.map((c) => lin(c));
let K;
const skyK = () => K || (K = { sky: SKY.map(lc), haze: lc(HAZE), sun: lc(SUN) });
let dome, rainbow, camK = 0, skyK2 = 0, girder;
const SUN_DAY = [-18, 44, 10], SUN_DAWN = [-30, 17, 24], P = new THREE.Vector3(), LOW_SUN = new THREE.Vector3(-40, 11.5, 14);

export default {
  ground: -0.6, dust: [0.1, 0.5, '#f4e6c8'], skirt: (w) => ({ nest: 0.6, court: 0.5, parlor: 0.55 }[w.cell.mat] ?? 0.4),
  floor: Object.fromEntries(['main', 'nest', 'table', 'cloth', 'cloud', 'leaf', 'station', 'parlor', 'court'].map((n) => [n, ['#ffffff', n === 'court' ? '#ffffff' : '#ece8e0']])),
  trim: null,
  mat: (n) => floorMat(n),
  side: (n) => sideMat(n),
  mover(m, kit) {
    if (m.skin === 'bucket') return excavator(m, kit);
    if (m.skin === 'hoist') return hoist(m, kit);
    if (m.skin === 'girder') { girder = m; return crane(m, kit); }
    if (m.skin === 'pile') return piledriver(m, kit);
    if (m.skin === 'barrow') return barrow(m, kit);
    if (m.skin === 'rock') return rock(m);
    return null;
  },
  rails(list) { // 黄色い手すり。2 本の横管と支柱
    const l = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.2)), part = [];
      cy(part, 0.055, 0.055, L, 0, h - 0.04, 0, '#f2b51c', 7, 0, 0, PI / 2);
      if (h > 0.25) cy(part, 0.035, 0.035, L, 0, h * 0.1, 0, '#f2b51c', 5, 0, 0, PI / 2);
      for (let i = 0; i <= n; i++) bx(part, 0.08, h * 2, 0.08, -L / 2 + i * L / n, 0, 0, i % 2 ? '#3b3b3e' : '#e06a22');
      for (const g of part) l.push(g.applyMatrix4(X));
    }
    return mesh(l);
  },
  check(c, i, kit) { // 通ると緑に変わる回転灯
    const g = new THREE.Group(), l = [];
    cy(l, 0.16, 0.22, 0.12, 0, 0.06, 0, '#3b3b3e'); cy(l, 0.05, 0.05, 0.9, 0, 0.55, 0, '#e8e4da', 8); for (const y of [0.35, 0.75]) cy(l, 0.062, 0.062, 0.16, 0, y, 0, '#d8422a', 8);
    const lamp = new THREE.MeshStandardMaterial({ color: '#6a3a10', emissive: lin('#ff8a1c'), emissiveIntensity: 0.6 }), dome2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), lamp); dome2.position.y = 1.08;
    g.add(mesh(l), dome2); g.position.set(c.x + 0.25, c.h, c.z + 0.25);
    const green = lin('#38e07a'), orange = lin('#ff8a1c');
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; lamp.emissive.copy(on ? green : orange); lamp.emissiveIntensity = on ? 2.4 : 0.5 + 0.4 * Math.sin(t * 4 + i); });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, l = [];
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 48).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: '#ffd873', emissive: lin('#ffb347'), emissiveIntensity: 1.6 }));
    const glow = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.2, 48, 1, true), pillarMat())); ring.position.set(x, G.h + 0.1, z); glow.position.set(x, G.h + 1.15, z);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; cy(l, 0.05, 0.05, 0.02, x + Math.cos(a) * 0.55, G.h + 0.012, z + Math.sin(a) * 0.55, i % 2 ? '#d8422a' : '#ffffff', 10); }
    g.add(ring, glow, mesh(l)); kit.anim.push((t) => { ring.scale.setScalar(1 + 0.05 * Math.sin(t * 3)); });
    return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#9fc4d8'); q.addColorStop(1, '#e9e2ce'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { group, anim } = kit;
    state.tod = 0; state.night = 0; camK = 0; skyK2 = 0;
    terrain(group); town(group, anim); siteDress(group, anim); supports(group, anim); tower(group, anim); showers(group, anim); floods(group, anim); welder(group, anim); mixer(group, anim); dome = weather(group, anim);
  },
  mood(t, w, { sun, rim, haze, bloom, scene, camera, dt }) {
    const b = w.ball, k = skyK(); let best = 1e9, to = 0;
    for (const [x, y, z, v] of ROUTE) { const d = (x - b.x) ** 2 + (z - b.z) ** 2 + (y - b.y) ** 2; if (d < best) { best = d; to = v; } }
    if (girder && girder.s > 0 && girder.s < 1) to = 3; if (w.done) to = 3.04;
    state.tod += (to - state.tod) * Math.min(1, (dt || 0.016) * (w.done ? 0.9 : 1.6));
    const d = state.tod, i = Math.min(3, Math.floor(d)), f = clamp(d - i), mix = (a) => a[i] + (a[i + 1] - a[i]) * f;
    state.night = ease(3.15, 3.9, d);
    const u = dome.material.uniforms, col = (dst, a) => dst.copy(a[i]).lerp(a[i + 1], f);
    for (const [n, j] of [['top', 0], ['mid', 1], ['low', 2]]) u[n].value.copy(k.sky[i][j]).lerp(k.sky[i + 1][j], f);
    u.night.value = state.night; SKYC.value.copy(u.mid.value).lerp(u.top.value, 0.35); SKYL.value.copy(u.low.value); col(u.sunC.value, k.sun).multiplyScalar(1 - state.night);
    col(haze.color, k.haze); haze.near = mix(NEAR); haze.far = mix(FAR);
    col(sun.color, k.sun); sun.intensity = mix(POW); if (scene) scene.environmentIntensity = mix(ENV); if (bloom) bloom.strength = mix(BLOOM); if (rim) rim.intensity = 1 + state.night * 1.6;
    const fin = w.done ? clamp(skyK2 / 0.3) : 0;
    FIN.value = fin; HZ.value.copy(u.low.value).lerp(u.mid.value, 0.35).lerp(lin('#d8877a'), fin);
    // 朝は横からの低い光
    const dawn = 1 - ease(0.9, 1.6, d); sun.position.set(...SUN_DAY.map((v, i) => v + (SUN_DAWN[i] - v) * dawn));
    // 雨は青灰色、雨上がりは澄んだ青
    const rn = rainy(d), cl = clearing(d), tone = (c, hex, a) => c.lerp(lin(hex), a);
    for (const [n, hex, to2] of [['top', '#3c4c66', '#2f86e8'], ['mid', '#66788e', '#62b8f8'], ['low', '#5a6a7a', '#b8e4ff']]) { tone(u[n].value, hex, rn); tone(u[n].value, to2, cl); }
    tone(haze.color, '#617488', rn); tone(haze.color, '#a8d8f8', cl); haze.near += (14 - haze.near) * cl; haze.far += (50 - haze.far) * rn; haze.far += (90 - haze.far) * cl;
    tone(sun.color, '#93aede', rn); tone(sun.color, '#fffdf4', cl); sun.intensity += (0.75 - sun.intensity) * rn; sun.intensity += (3.4 - sun.intensity) * cl;
    if (scene) scene.environmentIntensity += (0.45 - scene.environmentIntensity) * rn;
    if (fin > 0) {
      sun.position.lerp(LOW_SUN, fin); sun.intensity += (7.8 - sun.intensity) * fin; if (rim) rim.intensity += (0.45 - rim.intensity) * fin; sun.color.lerp(lin('#ffab5c'), fin);
      if (scene) scene.environmentIntensity += (0.22 - scene.environmentIntensity) * fin;
      haze.color.lerp(lin('#d8958a'), fin);
    }
    // ぬれた床と地面は暗く光り、雨上がりは明るい緑に
    for (const [name, m] of Object.entries(mats)) { soak(m, 0.55); const look = m.userData.dry ??= m.roughness; m.roughness = look + (0.1 - look) * (name === 'drum' ? 0 : rn); m.color.setRGB(1 - 0.3 * rn, 1 - 0.22 * rn, 1 - 0.08 * rn); }
    // クレーンの旋回は低く近くから、見上げぎみに回り込む
    const s = girder ? girder.s : 0, ride = girder && s > 0.02 && s < 0.98 && !w.done ? 1 : 0, pit = ease(3, 1, b.y) * (w.done ? 0 : 1);
    camK += (ride - camK) * Math.min(1, (dt || 0.016) * 1.8);
    const len = camera.position.length(), aim = camera.userData.len && Math.abs(len - camera.userData.set) < 1e-3 ? camera.userData.len : len;
    skyK2 += ((ride ? 0 : w.done ? 0.3 : cl) - skyK2) * Math.min(1, (dt || 0.016) * 1.5);
    const dist = aim * (1 - 0.6 * camK), az = PI / 4 + Math.sin(clamp(s) * PI) * 0.6 * camK - 0.15 * camK, el = 0.608 - 0.38 * camK + 0.08 * pit - 0.22 * skyK2;
    camera.position.set(Math.cos(el) * Math.sin(az) * dist, Math.sin(el) * dist, Math.cos(el) * Math.cos(az) * dist);
    camera.userData.len = aim; camera.userData.set = camera.position.length();
    camera.lookAt(0, 0.9 * camK + 2.6 * skyK2, 0); camera.far = dist + 220; camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (rainbow?.visible) { const D = dist * 2.2, half = D * Math.tan(camera.fov * PI / 360); P.set(0, half * 0.92 - 20, -D).applyQuaternion(camera.quaternion).add(camera.position); rainbow.position.set(b.x + P.x, b.y + P.y, b.z + P.z); rainbow.quaternion.copy(camera.quaternion); }
  },
};
