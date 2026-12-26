// 「川をさかのぼる大波」の見た目。午後の水の町 → 提灯の夕 → 満月の大波 → 明け方の湖。青緑山水の色で、波だけが白い。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const P = window.KatamukiSentou, TAU = Math.PI * 2, WATER = -1, LAKE = 6.72, R = 0.3, D = Math.SQRT1_2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (k) => k * k * (3 - 2 * k);
const std = (o) => new THREE.MeshStandardMaterial(o);
const U = {
  t: { value: 0 }, night: { value: 0 }, sky: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, haze: { value: new THREE.Color() },
  near: { value: 30 }, far: { value: 90 }, lamp: { value: 0.5 }, moon: { value: 0 },
};

// 0 午後 1 提灯の夕 2 満月の夜 3 明け方
const HOURS = [
  { sun: '#ffe6bc', power: 2.4, up: '#cfe2e8', down: '#6a6450', fill: 0.95, rim: '#ffd8a0', haze: '#a9bfb6', near: 30, far: 88, bloom: 0.3, sky: '#a9c8c4', deep: '#1f5a66', lamp: 0.5, night: 0 },
  { sun: '#ffa050', power: 3.1, up: '#8c98d8', down: '#403450', fill: 0.8, rim: '#ffa070', haze: '#9a7e90', near: 28, far: 82, bloom: 0.45, sky: '#e8a888', deep: '#223e5a', lamp: 1.6, night: 0.35 },
  { sun: '#b4c8ff', power: 1.6, up: '#7488c8', down: '#20243a', fill: 0.95, rim: '#c8dcff', haze: '#243456', near: 30, far: 90, bloom: 0.55, sky: '#3c5890', deep: '#0c1a38', lamp: 2.2, night: 1 },
  { sun: '#ffd0c0', power: 2, up: '#d8d4f4', down: '#605868', fill: 1.05, rim: '#ffc0c8', haze: '#c8b8cc', near: 34, far: 110, bloom: 0.4, sky: '#e8c8cc', deep: '#4c6e8c', lamp: 0.8, night: 0.15 },
].map((h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'string' ? lin(v) : v])));
const now = Object.fromEntries(Object.entries(HOURS[0]).map(([k, v]) => [k, v.isColor ? v.clone() : v]));
const toward = (to, k) => { for (const [key, v] of Object.entries(to)) if (v.isColor) now[key].lerp(v, k); else now[key] = mix(now[key], v, k); };

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .57 + vn(p * 2.13 + 7.) * .29 + vn(p * 4.41 + 3.) * .14; }
`;
// 装置の座標 vP と法線 vNl から色を作る
function local(m, key, frag) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.t });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNl = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vNl; uniform float uT;\n${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec2 p = vP.xz; ${frag} }`);
  };
  m.customProgramCacheKey = () => 'sentou|' + key;
  return m;
}
const col = (h) => { const c = lin(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

const SURFACE = {
  // 床は場所で変わる。橋のたもとの切石、茶館と廊の板、絹の庭の青煉瓦、堤の大石、台の朱の瓦、山の苔岩、亭の黒漆
  main: () => local(std({ vertexColors: true, roughness: 0.7 }), 'main', `
    vec3 c;
    if (p.x > -12. && p.x < -1.05 && p.y < 16.05 && p.y > 9.) {
      vec2 g = vec2(p.x * 2., p.y * 2. + floor(p.x * 2.) * .5), f = abs(fract(g) - .5);
      c = mix(${col('#7c6a50')}, ${col('#a8906a')}, h21(floor(g))) * (1. - .4 * smoothstep(.42, .48, max(f.x, f.y)));
    } else if (p.x >= -12. && p.x < 9.95 && p.y > 9.) {
      vec2 g = vec2(p.x * 2.4 + floor(p.y * 4.8) * .5, p.y * 4.8), f = abs(fract(g) - .5);
      c = mix(${col('#5d7076')}, ${col('#86969a')}, h21(floor(g))) * (1. - .42 * smoothstep(.38, .47, max(f.x * .9, f.y)));
    } else if (p.x >= 9.95 && p.y > 15. && p.y < 30.) {
      float k = p.y * 2.6; vec2 g = vec2(floor(k), floor(p.x * .7 + h21(vec2(floor(k), 1.)) * 3.));
      c = mix(${col('#6e4a30')}, ${col('#a8784c')}, h21(g)) * (1. - .5 * step(fract(k), .07)) * (.85 + .3 * vn(p * vec2(2., 14.)));
      if (p.x > 27.9) { vec2 q = p * 1.1, f = abs(fract(q) - .5); c = mix(${col('#b4a68a')}, ${col('#d4c6a4')}, h21(floor(q))) * (1. - .35 * smoothstep(.43, .49, max(f.x, f.y))) * (.9 + .2 * fbm(p * 5.)); }
    } else if (p.x > 27. && p.y > 30.) {
      vec2 q = vec2(p.x * .9 + floor(p.y * 1.4) * .5, p.y * 1.4), f = abs(fract(q) - .5);
      c = mix(${col('#a89e8c')}, ${col('#ccc0a8')}, h21(floor(q))) * (1. - .35 * smoothstep(.43, .49, max(f.x * .9, f.y))) * (.9 + .2 * fbm(p * 4.));
      c = mix(c, ${col('#4c7434')}, smoothstep(.55, .72, fbm(p * 1.3 + 7.) + .25 * smoothstep(.3, .5, max(f.x, f.y))) * .85);
      float s = h21(floor(p * 7.)); c = mix(c, ${col('#e8b830')}, step(.975, s));
    } else if (p.x > -34. && p.y < 4.95 && p.x < -22.) {
      // 夜の堰: 濡れた大石。くぼみの水が月を映す
      vec2 q = vec2(p.x * .55 + floor(p.y * .75) * .5, p.y * .75), f = abs(fract(q) - .5);
      float joint = smoothstep(.43, .49, max(f.x * .93, f.y));
      c = mix(${col('#18242e')}, ${col('#344854')}, h21(floor(q))) * (.8 + .4 * fbm(p * 3.)) * (1. - .6 * joint);
      float pool = max(joint, smoothstep(.5, .62, fbm(p * .7 + 2.)));
      roughnessFactor = mix(.3, .06, pool);
      vec2 m = p - vec2(-27.6, -3.9); m = vec2((m.x - m.y) * .707, (m.x + m.y) * .707);
      m.x += sin(m.y * 11. + uT * 2.) * .09;
      float disc = smoothstep(.85, .7, length(m * vec2(1., 1.15))), wave_ = .55 + .45 * step(.25, sin(m.y * 16. - uT * 3. + vn(p * 3.) * 3.));
      totalEmissiveRadiance += vec3(.85, .9, .72) * disc * wave_ * .8 + vec3(.3, .45, .7) * exp(-dot(m, m) * .5) * pool * .2;
      totalEmissiveRadiance += vec3(.16, .26, .46) * pool * smoothstep(.62, .9, vn(vec2((p.x - p.y) * 1.2, (p.x + p.y) * 5. + uT * .8))) * .7;
    } else if (p.x > -34. && p.y < 10.) {
      // 堤: 踏み固めた土と小石、縁は草
      c = mix(${col('#8c5c38')}, ${col('#c08c54')}, fbm(p * 1.4)) * (.88 + .24 * vn(p * 8.));
      vec2 g = p * 5.; c = mix(c, ${col('#d0b890')}, step(.9, h21(floor(g))) * step(length(fract(g) - .5), .3));
      float rut = abs(abs(p.y - 7.) - .55); c *= 1. - .25 * smoothstep(.22, .05, rut) * step(4.9, p.y);
      float edge = p.y > 4.9 ? smoothstep(.9, 1.7, abs(p.y - 7.)) : smoothstep(1., 1.8, abs(p.x + 28.));
      float tuft = smoothstep(.34, .6, edge * .75 + (fbm(p * 2.6) - .5) * .8);
      c = mix(c, mix(${col('#3c6c28')}, ${col('#8c9c3c')}, vn(p * 11.)), tuft);
    } else if (p.x > -50. && p.x < -34.) {
      vec2 q = p * 1.25, f = abs(fract(q) - .5); float k = mod(floor(q.x) + floor(q.y), 2.);
      c = mix(${col('#9a5a44')}, ${col('#b4785a')}, k) * (.9 + .2 * fbm(p * 4.)) * (1. - .4 * smoothstep(.43, .49, max(f.x, f.y)));
      float r = length(p - vec2(-41., 3.5)); c = mix(c, ${col('#e8dcc0')}, step(abs(r - 1.7), .09) + step(abs(r - 1.25), .05));
    } else if (p.x < -108.) {
      float k = p.x * 2.4; c = mix(${col('#241a20')}, ${col('#40282c')}, h21(vec2(floor(k), 3.))) * (1. - .5 * step(fract(k), .06));
    } else {
      // 花街鋪地: 玉石を敷いた銭の紋
      vec2 q = p * .62, f = fract(q) - .5;
      float pebble = h21(floor(p * 8.));
      float ring = abs(length(abs(f) - .5) - .5);
      c = mix(${col('#5c7c70')}, ${col('#86a08c')}, pebble);
      c = mix(c, ${col('#c8a870')}, step(abs(length(f) - .17), .07) * (.7 + .3 * pebble));
      c = mix(c, ${col('#c4bc9c')}, smoothstep(.06, .035, ring));
      c *= .86 + .28 * vn(p * 9.);
      c = mix(c, ${col('#3c6c48')}, smoothstep(.66, .8, fbm(p * .8 + 2.)) * .7);
    }
    diffuseColor.rgb = c;`),
  arch: () => local(std({ vertexColors: true, roughness: 0.7 }), 'arch', `
    float s = max(abs(p.x - 32.), 0.); float along = abs(vNl.x) > abs(vNl.z) ? p.x : p.y; if (p.x < 0.) along = p.x;
    float k = fract(along * 2.4); c_: ;
    diffuseColor.rgb = mix(${col('#b8b09c')}, ${col('#d4ccb4')}, h21(vec2(floor(along * 2.4), 5.))) * (1. - .4 * step(k, .1)) * (.88 + .24 * fbm(p * 4.));`.replace(' c_: ;', '')),
  silk: () => local(std({ vertexColors: true, roughness: 0.38, side: THREE.DoubleSide }), 'silk', `
    float k = (p.y - 18.) / 5.; float band = floor(k * 7.);
    vec3 c = ${col('#ece0c0')};
    if (band == 0. || band == 6.) c = ${col('#b8322c')}; if (band == 1. || band == 5.) c = ${col('#2c6c8c')};
    if (band == 3.) c = mix(c, ${col('#3c8a6c')}, smoothstep(.2, .5, sin(p.x * 2.6) * sin(p.y * 9.)));
    diffuseColor.rgb = c * (.9 + .1 * sin(p.y * 90.)) * (.92 + .16 * vn(p * vec2(1.5, 8.)));
    totalEmissiveRadiance += c * .06;`),
  wall: () => std({ vertexColors: true, color: lin('#8a6a4c'), roughness: 0.7 }),
};
// 水ぎわの石垣。下は濡れて苔むす
const sideMat = () => local(std({ color: '#ffffff', roughness: 0.85 }), 'side', `
  float h = vP.y, u = abs(vNl.x) > abs(vNl.z) ? vP.z : vP.x;
  vec2 g = vec2(u * 1.1 + floor(h * 2.2) * .5, h * 2.2), f = abs(fract(g) - .5);
  vec3 c = mix(${col('#4c5858')}, ${col('#8c8a78')}, h21(floor(g))) * (.8 + .4 * fbm(vec2(u, h) * 2.)) * (1. - .45 * smoothstep(.4, .48, max(f.x * .92, f.y)));
  c = mix(c, ${col('#1c4438')}, smoothstep(.9, -.5, h - fbm(vec2(u * 2., h)) * 1.2) * .85);
  c = mix(c, ${col('#386848')}, smoothstep(.64, .8, fbm(vec2(u * .6, h * .8) + 4.)) * .65);
  float crag = vn(vec2(u * 1.3 + fbm(vec2(u, h) * .6) * 1.8, h * .22)), fine = vn(vec2(u * 5., h * .9));
  vec3 cliff = mix(${col('#14303e')}, ${col('#2c6c68')}, smoothstep(.25, .75, crag)) * (.75 + .5 * fine);
  cliff = mix(cliff, ${col('#54946c')}, smoothstep(.66, .84, fbm(vec2(u * .8, h * .7) + 9.)) * .8);
  cliff = mix(cliff, ${col('#b8a468')}, smoothstep(.55, .0, abs(fract(h * .42 + fbm(vec2(u * .3, 1.)) * 1.6) - .5) * 9.) * .35);
  c = mix(c, cliff, smoothstep(-62., -68., vP.x));
  if (vP.x > -33.6 && vP.x < -.5 && vP.z < 9.4 && vP.z > -6.4) {
    if (vP.z < 4.9 && vP.x < -22.) {
      vec2 gw = vec2(u * .75 + floor(h * 1.3) * .5, h * 1.3), fw = abs(fract(gw) - .5);
      c = mix(${col('#14202c')}, ${col('#3c5260')}, h21(floor(gw))) * (1. - .55 * smoothstep(.4, .48, max(fw.x * .92, fw.y)));
      roughnessFactor = .18;
      totalEmissiveRadiance += vec3(.12, .2, .34) * smoothstep(.72, .9, vn(vec2(u * 3., h * 9. + uT * 1.5))) * smoothstep(1.6, -.8, h);
    } else {
      c = mix(${col('#5c3c28')}, ${col('#a87448')}, fbm(vec2(u * .5, h * 3.2))) * (.85 + .3 * vn(vec2(u, h) * 6.));
      c = mix(c, ${col('#c0a478')}, step(.91, h21(floor(vec2(u, h) * 5.))));
      c = mix(c, ${col('#4c7c2c')}, smoothstep(.45, .1, (vNl.y > .5 ? 0. : 3.2 - h) - fbm(vec2(u * 3., h * 2.)) * .9));
      // 夕日の当たる面と影の面
      c *= vNl.z > .5 ? vec3(1.35, 1.05, .72) : vNl.x > .5 ? vec3(.45, .5, .85) : vec3(1.);
    }
  }
  diffuseColor.rgb = c;`);
// 岸の上。石畳の路地と、苔と草
const bankMat = () => local(std({ color: '#ffffff', roughness: 0.85 }), 'bank', `
  vec2 q = vec2(p.x * 1.1 + floor(p.y * 1.7) * .5, p.y * 1.7), f = abs(fract(q) - .5);
  vec3 c = mix(${col('#6c6a5c')}, ${col('#a09880')}, h21(floor(q))) * (1. - .35 * smoothstep(.42, .49, max(f.x * .9, f.y)));
  c = mix(c, mix(${col('#3c5c34')}, ${col('#6c8440')}, vn(p * 9.)), smoothstep(.52, .68, fbm(p * .45 + 3.)));
  diffuseColor.rgb = c * (.85 + .3 * fbm(p * 2.));`);
// 山肌は縦の皴（しゅん）の筋
const rockMat = () => local(std({ vertexColors: true, roughness: 0.95 }), 'rock', `
  float u = (p.x - p.y) * 2.2 + fbm(vec2(p.x + p.y, vP.y) * .5) * 2.4;
  float s = vn(vec2(u, vP.y * .28)), t = vn(vec2(u * 3.1, vP.y * .8));
  diffuseColor.rgb *= .68 + .46 * s + .22 * t;
  diffuseColor.rgb = mix(diffuseColor.rgb, ${col('#10222c')}, smoothstep(.66, .74, vn(vec2(u * 1.7, vP.y * .5) + 3.)) * .55);`);

// ---- 静かな飾りは色を頂点に持たせて 1 つにまとめる ----
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
function paint(g, color) {
  const n = g.attributes.position.count, c = color.isColor ? color : lin(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const flat = (g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
function piece(list, g, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  M.compose(V1.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V2.set(sx, sy, sz));
  list.push(paint(flat(g), color).applyMatrix4(M));
}
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d), cylG = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), ballG = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b), coneG = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const merged = (list, mat) => shade(new THREE.Mesh(mergeGeometries(list), mat));
const geo = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const softTex = () => canvasTex(64, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });

// ---- 反り屋根の建物 ----
// 軒先が反り上がる瓦屋根。棟は x 方向。瓦の列は色を交互にする
function roof(list, x, y, z, w, d, h, ry = 0, color = '#2c3a44', up = 0.35) {
  const p = [], c = [], a = lin(color), b = a.clone().multiplyScalar(1.9), nu = Math.max(6, Math.round(w / 0.24)), nv = 4;
  const at = (i, j) => { const u = i / nu * 2 - 1, s = j / nv; return [u * w / 2 * (1 + 0.06 * s * s), h * (1 - s) ** 1.5 + up * Math.abs(u) ** 6 * s * s, s * d / 2]; };
  const quad = (q, k) => { p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); for (let n = 0; n < 6; n++) c.push(k.r, k.g, k.b); };
  for (const side of [1, -1]) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)].map(([px, py, pz]) => [px, py, pz * side]);
    quad(side > 0 ? q : [q[3], q[2], q[1], q[0]], i % 2 ? a : b);
  }
  M.compose(V1.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), V2.set(1, 1, 1));
  list.push(geo(p, c).applyMatrix4(M));
  const cs = Math.cos(ry), sn = Math.sin(ry);
  piece(list, boxG(w * 0.96, 0.14, 0.16), '#1c242c', x, y + h + 0.03, z, 0, ry);
  for (const e of [-1, 1]) piece(list, boxG(0.46, 0.1, 0.12), '#1c242c', x + cs * e * w * 0.52, y + h + 0.14, z - sn * e * w * 0.52, 0, ry, e * 0.6);
}
// 白壁に黒瓦の家。手前の 2 面に窓と戸
function house(props, lights, r, x, z, w, d, h) {
  const base = WATER - 0.2, top = base + h;
  piece(props, boxG(w, h, d), '#e4ddcc', x, base + h / 2, z);
  piece(props, boxG(w + 0.06, 0.5, d + 0.06), '#5a6664', x, base + 0.25, z);
  const along = w >= d; roof(props, x, top, z, (along ? w : d) + 0.5, (along ? d : w) + 0.7, 0.5 + Math.min(w, d) * 0.22, along ? 0 : Math.PI / 2);
  for (let k = -w / 2 + 0.55; k < w / 2 - 0.3; k += 0.85) window_(props, lights, r, x + k, top - 0.55, z + d / 2 + 0.02, 0);
  for (let k = -d / 2 + 0.55; k < d / 2 - 0.3; k += 0.85) window_(props, lights, r, x + w / 2 + 0.02, top - 0.55, z + k, Math.PI / 2);
}
function window_(props, lights, r, x, y, z, ry) {
  const lit = r() < 0.6;
  piece(props, boxG(0.46, 0.56, 0.04), '#5a2c20', x, y, z, 0, ry);
  piece(lit ? lights : props, boxG(0.34, 0.44, 0.06), lit ? '#c87830' : '#283440', x, y, z, 0, ry);
  piece(props, boxG(0.03, 0.44, 0.09), '#5a2c20', x, y, z, 0, ry); piece(props, boxG(0.34, 0.03, 0.09), '#5a2c20', x, y, z, 0, ry);
}
function lantern(red, props, x, y, z, s = 1) {
  piece(red, ballG(0.17 * s, 9, 7), '#e8382c', x, y, z, 0, 0, 0, 1, 0.82, 1);
  for (const e of [-1, 1]) piece(props, cylG(0.075 * s, 0.075 * s, 0.05 * s, 8), '#d8a840', x, y + e * 0.15 * s, z);
  piece(props, boxG(0.025, 0.16 * s, 0.025), '#d8a840', x, y - 0.25 * s, z);
}
function willow(props, leaves, r, x, y, z, s = 1) {
  piece(props, cylG(0.08 * s, 0.17 * s, 1.7 * s, 6), '#4a3c30', x, y + 0.85 * s, z, 0.08, 0, -0.1);
  piece(leaves, ballG(0.62 * s, 8, 5), '#5a9060', x, y + 1.9 * s, z, 0, 0, 0, 1, 0.62, 1);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, q = (0.35 + r() * 0.55) * s, len = (0.5 + r() * 0.9) * s; piece(leaves, boxG(0.05, len, 0.02), i % 3 ? '#6ca468' : '#88b470', x + Math.cos(a) * q, y + 1.95 * s - len / 2 - r() * 0.15, z + Math.sin(a) * q, 0, a, 0); }
}
function pine(props, x, y, z, s) {
  piece(props, cylG(0.04 * s, 0.09 * s, 1.1 * s, 5), '#3c3028', x, y + 0.5 * s, z, 0, 0, 0.18);
  [[0, 1.1, 0.62], [-0.3, 0.82, 0.46], [0.12, 1.38, 0.38]].forEach(([dx, dy, q]) => piece(props, coneG(q * s, 0.26 * s, 8), '#1f4c44', x + dx * s, y + dy * s, z));
}
// 青緑山水の峰。裾は墨、中腹は石緑、頂は石青
function peak(list, props, r, x, z, rad, h, trees = 5) {
  const nr = 9, ns = 14, pts = [], base = WATER - 0.6, lean = [(r() - 0.5) * rad * 0.7, (r() - 0.5) * rad * 0.7], wob = Array.from({ length: ns }, () => 0.72 + r() * 0.56);
  for (let j = 0; j <= nr; j++) {
    const k = j / nr, q = rad * (1 - k ** 2.4) * (1 - 0.25 * k) * (j === nr ? 0 : 1);
    pts.push(Array.from({ length: ns }, (_, i) => { const a = i / ns * TAU, w = q * wob[(i + (j >> 2)) % ns] * (0.88 + r() * 0.24); return [x + Math.cos(a) * w + lean[0] * k * k, base + h * k + (j && j < nr ? (r() - 0.5) * h / nr * 0.6 : 0), z + Math.sin(a) * w + lean[1] * k * k]; }));
  }
  const cs = ['#40524c', '#3f7460', '#4c9078', '#3a7488', '#2e5c90'].map(lin), p = [], c = [];
  const push = (v) => { const k = cl((v[1] - base) / h) * 3.999, i = Math.floor(k), q = cs[i].clone().lerp(cs[i + 1], k - i); p.push(...v); c.push(q.r, q.g, q.b); };
  for (let j = 0; j < nr; j++) for (let i = 0; i < ns; i++) { const n = (i + 1) % ns; for (const v of [pts[j][i], pts[j + 1][i], pts[j + 1][n], pts[j][i], pts[j + 1][n], pts[j][n]]) push(v); }
  list.push(geo(p, c));
  for (let t = 0; t < trees; t++) { const j = 2 + Math.floor(r() * (nr - 3)), i = Math.floor(r() * ns), v = pts[j][i]; pine(props, v[0], v[1] - 0.15, v[2], 0.55 + r() * 0.5); }
}
function boatDeco(props, lights, x, z, a, s = 1) {
  const y = WATER + 0.12 * s, c = Math.cos(a), n = -Math.sin(a);
  piece(props, cylG(0.34 * s, 0.34 * s, 1.5 * s, 8), '#5c3c28', x, y, z, 0, a, Math.PI / 2, 0.55, 1, 1);
  for (const e of [-1, 1]) piece(props, coneG(0.32 * s, 0.7 * s, 6), '#5c3c28', x + c * e * s, y + 0.1, z + n * e * s, 0, a, -e * 1.35);
  piece(props, cylG(0.34 * s, 0.34 * s, 0.7 * s, 10), '#b89c64', x, y + 0.12 * s, z, 0, a, Math.PI / 2);
  piece(lights, ballG(0.09 * s, 6, 5), '#ffb040', x + c * 0.8 * s, y + 0.4 * s, z + n * 0.8 * s);
}

// ---- 水面。宋画の細い水紋と、夜の月の道 ----
function waterMat(calm) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: U.t, uSky: U.sky, uDeep: U.deep, uHaze: U.haze, uNear: U.near, uFar: U.far, uNight: U.night, uMoon: U.moon, uCalm: { value: calm } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = (vec4(position, 1.)).xyz; vW = vec3(position.x, 0., -position.y); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uNear, uFar, uNight, uMoon, uCalm; uniform vec3 uSky, uDeep, uHaze; varying vec3 vW;
      ${NOISE}
      void main(){
        vec2 p = vW.xz; float u = (p.x - p.y) * .7071, v = (p.x + p.y) * .7071;
        float warp = fbm(vec2(u * .12, v * .3) + uT * .03) * 3.;
        vec3 c = mix(uDeep, uSky * .72, smoothstep(.3, .75, fbm(vec2(u * .05, v * .14) + uT * .012)) * .75);
        // 水紋: 横に長い弧の線
        float arc = v * 1.55 + warp + .28 * abs(sin(u * 1.9 + floor(v * 1.55 + warp) * 2.1 + uT * .5));
        float line = smoothstep(.13, .02, abs(fract(arc) - .5)) * smoothstep(.42, .68, vn(vec2(u * .5 + uT * .12, floor(arc) * 7.3)));
        c = mix(c, mix(uSky * 1.15, vec3(.9, .96, 1.), .3), line * mix(.55, .2, uCalm));
        float mu = u - uMoon; float road = exp(-mu * mu * .09) * uNight;
        c += vec3(.75, .8, .95) * road * (step(.62, vn(vec2(u * 2.5, v * 7. + uT * 1.6))) * .5 + .06);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// ---- 大波。根元は暗く透け、峰だけが白い ----
const waveMat = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uT: U.t, uNight: U.night },
  vertexShader: 'attribute float aH; attribute vec2 aS; varying float vH; varying vec2 vS; void main(){ vH = aH; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT, uNight; varying float vH; varying vec2 vS;
    ${NOISE}
    void main(){
      float n = fbm(vec2(vS.x * .45, vS.y * 3. - uT * .9)), x = vS.x + (n - .5) * 2.2 + vH * vH * 1.6;
      float h = clamp(vH + (n - .5) * .12, 0., 1.);
      vec3 c = mix(vec3(.001, .016, .032), vec3(.003, .085, .11), smoothstep(.02, .34, h));
      c = mix(c, vec3(.012, .26, .26), smoothstep(.28, .7, h));
      c = mix(c, vec3(.08, .5, .44), smoothstep(.66, .92, h));
      c = mix(c, vec3(.26, .72, .62), smoothstep(.93, 1., h));
      // 水を透く光のむら
      c += vec3(.0, .09, .09) * smoothstep(.55, .85, vn(vec2(vS.x * .55, vH * 2.5 - uT * .7))) * smoothstep(.25, .7, h);
      // 流れ落ちる白い筋。下ほど細く消える
      float a = abs(fract(x * .62) - .5), b = abs(fract(x * 1.9 + 3.) - .5);
      float drip = smoothstep(.2, .65, vn(vec2(floor(x * .62) * 7.3, vH * 3. - uT * 1.8)));
      c = mix(c, vec3(.66, .9, .88), smoothstep(.02 + h * h * .13, .0, a) * smoothstep(.05, .7, h) * drip * .9);
      c = mix(c, vec3(.36, .7, .72), smoothstep(.09, .0, b) * smoothstep(.3, .8, h) * .55);
      vec3 white = mix(vec3(.9, .95, .93), vec3(.7, .82, 1.), uNight * .7);
      float j = vS.y * 18., rag = fbm(vec2(vS.x * 1.5, uT * .8)), fine = vn(vec2(vS.x * 5., j * 2. - uT * 3.));
      // 巻いた波の背の丸みと、内側の影
      c = mix(c, vec3(.006, .15, .19), smoothstep(7., 8.6, j) * (1. - smoothstep(8.8, 10.6, j)) * .7);
      c *= 1. - .72 * smoothstep(11.2, 12., j) * (1. - smoothstep(13.4, 15.4, j));
      // 白は峰の細い線と、唇の先のぎざぎざだけ
      float crest = smoothstep(.55, .05, abs(j - 6.4 - (rag - .5) * 2.4)) * smoothstep(.3, .6, fine + rag * .4);
      float tip = smoothstep(-.2, .2, j - 10.45 + (rag - .5) * 3.2 + (fine - .5) * 1.3) * (1. - smoothstep(11.1, 11.5, j));
      float curlLine = smoothstep(.1, .0, abs(fract(vS.x * .9 + j * .34 + rag * 2.) - .5)) * smoothstep(6.5, 9., j) * (1. - smoothstep(10.5, 11.3, j));
      c = mix(c, vec3(.62, .88, .86), curlLine * .65);
      c = mix(c, white, max(tip, crest * .9));
      c = mix(c, white * .85, smoothstep(17.0, 18., j) * smoothstep(.35, .75, vn(vec2(vS.x * 2.3, uT * 2.4))));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
// 波の断面 [前後, 高さの割合]。前は顔を向ける側で、唇がせり出して巻く
const PROFILE = [[-9, 0], [-6.6, 0.14], [-4.6, 0.33], [-3, 0.56], [-1.8, 0.79], [-0.9, 0.93], [0, 0.99], [0.8, 1], [2, 1], [3.4, 0.95], [4.4, 0.83], [4.3, 0.69], [3.1, 0.77], [1.7, 0.75], [1.05, 0.6], [1.2, 0.42], [1.8, 0.23], [2.8, 0.09], [4.8, 0]];
function makeWave(half, ns) {
  const np = PROFILE.length, n = (ns + 1) * np, g = new THREE.BufferGeometry(), idx = [], aS = new Float32Array(n * 2);
  for (let i = 0; i <= ns; i++) for (let j = 0; j < np; j++) aS.set([(i / ns * 2 - 1) * half, j / (np - 1)], (i * np + j) * 2);
  for (let i = 0; i < ns; i++) for (let j = 0; j < np - 1; j++) { const a = i * np + j, b = a + np; idx.push(a, b, b + 1, a, b + 1, a + 1); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aH', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 2));
  const mesh = new THREE.Mesh(g, waveMat()); mesh.frustumCulled = false; mesh.visible = false;
  const NF = 300, crest = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std({ color: '#eefaf8', emissive: lin('#4c7880'), roughness: 0.6 }), NF);
  crest.frustumCulled = false; mesh.add(crest);
  const M4 = new THREE.Matrix4();
  // 峰の高さの増減と、巻きの深さ。中央（玉の下）は平ら
  const swell = (s, t) => { const edge = cl((Math.abs(s) - 3) / 3); return [1 + edge * (Math.sin(s * 0.34 + t * 0.9) * 0.1 + Math.sin(s * 0.93 - t * 1.7) * 0.05), edge * (Math.sin(s * 0.62 + t * 1.3) * 0.55 + Math.sin(s * 1.9 - t * 2.9) * 0.2)]; };
  // 峰の中心 (x, z)、顔の向き (tx, tz)、峰の高さ top
  mesh.userData.shape = (x, z, tx, tz, top, t) => {
    const pos = g.attributes.position.array, h = g.attributes.aH.array, H = Math.max(0, top - WATER), nx = -tz, nz = tx;
    for (let i = 0; i <= ns; i++) {
      const s = (i / ns * 2 - 1) * half, [k0, curl] = swell(s, t);
      const claw = Math.pow(Math.max(0, Math.sin(s * 1.35 + Math.sin(s * 0.47) * 2.2 - t * 1.4)), 3) * cl((Math.abs(s) - 2.5) / 2);
      PROFILE.forEach(([f, q], j) => {
        const hook = claw * (j > 7 && j < 13 ? [0.5, 1, 1, 0.8, 0.4][j - 8] : 0);
        const k = i * np + j, ff = hook * 1.7 + f + curl * (j > 6 && j < 14 ? 1 : 0.25) + Math.sin(s * 2.7 + t * 2 + j) * 0.08;
        pos.set([x + tx * ff + nx * s, WATER + q * H * k0 - hook * (j > 9 ? 1.5 : 0.35) + Math.sin(f * 2 + s * 1.3 + t * 5) * 0.07 * (1 - q), z + tz * ff + nz * s], k * 3);
        h[k] = q;
      });
    }
    g.attributes.position.needsUpdate = g.attributes.aH.needsUpdate = true; g.computeVertexNormals();
    for (let m = 0; m < NF; m++) {
      const s = ((m * 0.618034) % 1 - 0.5) * 2 * half * 0.9, a = (m * 0.7548) % 1, b = (m * 0.3301) % 1, [k0, curl] = swell(s, t);
      // 7 割は唇の泡、残りは根元の砕け波
      const low = m % 10 > 6, f = low ? 3.6 + a * 2 : 3.8 + a * 1.5 + curl, y = low ? WATER + 0.1 + b * 0.35 : WATER + H * k0 * (0.86 - a * a * 0.3) + Math.sin(t * 5 + m) * 0.08;
      const k = (0.05 + 0.2 * b * b * b) * (Math.abs(s) < 3 && !low ? 0.6 : low ? 2 : 1);
      M4.makeScale(k, k * 0.7, k).setPosition(x + tx * f + nx * s, y, z + tz * f + nz * s); crest.setMatrixAt(m, M4);
    }
    crest.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}
function points(n, size, color) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex(), color, size, transparent: true, depthWrite: false }));
  m.userData.fx = true; m.frustumCulled = false; return m;
}

let wave, waveL = 0, night = 0;

function build(kit) {
  const { group, anim, world } = kit, r = rng(88), props = [], lights = [], red = [], rock = [], leaves = [];
  const glow = (e) => { const m = std({ vertexColors: true, emissive: lin('#ffffff'), emissiveIntensity: e, roughness: 0.5 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor;'); }; m.customProgramCacheKey = () => 'sentou|glow'; return m; };
  const propMat = std({ vertexColors: true, roughness: 0.75 }), lampMat = glow(1), winMat = glow(1);
  anim.push((t) => { lampMat.emissiveIntensity = now.lamp * (0.9 + 0.1 * Math.sin(t * 2.3)); winMat.emissiveIntensity = 0.2 + now.lamp * 0.8; });

  // --- 川と山の湖 ---
  const river = new THREE.Mesh(new THREE.PlaneGeometry(460, 300), waterMat(0)); river.geometry.translate(-50, 0, 0); river.rotation.x = -Math.PI / 2; river.position.y = WATER; group.add(river);
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(29, 26), waterMat(1)); lake.geometry.translate(-111, 32, 0); lake.rotation.x = -Math.PI / 2; lake.position.y = LAKE; group.add(lake);
  { const g = new THREE.BoxGeometry(29, LAKE - WATER - 0.02, 26).toNonIndexed(); g.translate(-111, (LAKE + WATER) / 2 - 0.02, -32);
    const p = g.attributes.position.array, q = []; for (let i = 0; i < p.length; i += 9) if (!(p[i + 1] > LAKE - 0.5 && p[i + 4] > LAKE - 0.5 && p[i + 7] > LAKE - 0.5)) q.push(...p.slice(i, i + 9));
    group.add(shade(new THREE.Mesh(geo(q), sideMat()))); }

  const stone = (g, x, y, z) => { g.translate(x, y, z); group.add(shade(new THREE.Mesh(g, sideMat()))); };

  // --- 橋のたもと: 月餅の屋台と金木犀 ---
  for (const [x, z] of [[29.6, 34.9], [34.4, 35.2], [34.4, 37.2]]) {
    piece(props, boxG(0.9, 0.08, 0.7), '#8a3428', x, 2.5, z); for (const a of [-1, 1]) for (const b of [-1, 1]) piece(props, boxG(0.06, 0.48, 0.06), '#5a2c20', x + a * 0.38, 2.24, z + b * 0.28);
    for (let i = 0; i < 6; i++) { const px = x + (i % 3 - 1) * 0.27, pz = z + (i < 3 ? -0.15 : 0.15); piece(props, cylG(0.115, 0.125, 0.08, 10), '#d08830', px, 2.58, pz); piece(props, cylG(0.065, 0.065, 0.02, 8), '#e8ac48', px, 2.625, pz); }
    piece(props, cylG(0.11, 0.11, 0.16, 8), '#d08830', x, 2.68, z);
  }
  for (const [x, z] of [[29.25, 34.25], [34.75, 34.25], [29.25, 37.75], [34.75, 37.75]]) { piece(props, cylG(0.05, 0.06, 2, 6), '#7a2a20', x, 3, z); piece(props, boxG(0.5, 0.06, 0.06), '#7a2a20', x, 3.95, z, 0, -0.78); lantern(red, props, x + 0.17, 3.6, z + 0.17, 1.35); }
  const osmanthus = (x, z, y) => { piece(props, cylG(0.12, 0.18, 1.2, 6), '#5a4434', x, y + 0.6, z); for (let i = 0; i < 7; i++) piece(leaves, ballG(0.38 + r() * 0.25, 7, 5), '#2c6448', x + r() - 0.5, y + 1.4 + r() * 0.7, z + r() - 0.5); for (let i = 0; i < 50; i++) { const a = r() * TAU, e = r() * 2 - 0.6; piece(leaves, boxG(0.07, 0.07, 0.07), '#f4b020', x + Math.cos(a) * 0.75 * Math.cos(e), y + 1.75 + Math.sin(e) * 0.6, z + Math.sin(a) * 0.75 * Math.cos(e), r(), r()); } };
  osmanthus(36.2, 33.4, WATER + 2.4); stone(boxG(1.6, 3.4, 1.6), 36.2, WATER + 0.7, 33.4);

  // --- 石橋の下の半円の穴を持つ壁（月見の橋、谷の橋） ---
  const archWall = (curve, cx, rad, zAxis, off) => {
    const s = new THREE.Shape(), u0 = curve[0], u1 = curve[curve.length - 1], base = WATER - 0.2;
    s.moveTo(u0[0], base); s.lineTo(u0[0], u0[1] - 0.06); for (const [u, y] of curve.slice(1)) s.lineTo(u, y - 0.06); s.lineTo(u1[0], base); s.lineTo(cx + rad, base); s.absarc(cx, base, rad, 0, Math.PI, false); s.lineTo(u0[0], base);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 20 }); if (zAxis) g.rotateY(-Math.PI / 2);
    g.translate(zAxis ? off + 0.08 : 0, 0, zAxis ? 0 : off - 0.08); group.add(shade(new THREE.Mesh(g, sideMat())));
    for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, u = cx + Math.cos(a) * rad, y = base + Math.sin(a) * rad; piece(props, boxG(zAxis ? 0.24 : 0.42, 0.24, zAxis ? 0.42 : 0.24), i % 2 ? '#d4ccb4' : '#c4bca4', zAxis ? off : u, y, zAxis ? u : off, zAxis ? -a : 0, 0, zAxis ? 0 : a); }
  };
  for (const x of [30.55, 33.45]) archWall(P.bridge.slice().reverse().map(([, y, z]) => [z, y]), 29, 2.75, true, x);
  for (const z of [-33.45, -30.55]) archWall(P.gorge.slice().reverse().map(([x, y]) => [x, y]), -85, 4, false, z);

  // --- 茶館。二層の反り屋根と、外の卓 ---
  const teahouse = (x, z) => {
    stone(boxG(6.4, 3.4, 4.4), x, WATER + 0.9, z);
    piece(props, boxG(5.6, 1.7, 3.4), '#e8e0cc', x, 2.85, z);
    for (let i = 0; i <= 5; i++) piece(props, cylG(0.09, 0.09, 1.7, 6), '#9c2c20', x - 2.8 + i * 1.12, 2.85, z + 1.85);
    for (let i = 0; i < 5; i++) window_(props, lights, r, x - 2.24 + i * 1.12, 2.8, z + 1.72, 0);
    for (let i = 0; i < 3; i++) window_(props, lights, r, x + 2.82, 2.8, z - 1 + i, Math.PI / 2);
    roof(props, x, 3.7, z, 6.8, 5, 0.75);
    piece(props, boxG(4, 1.4, 2.2), '#9c3c2c', x, 5.05, z);
    for (let i = 0; i < 4; i++) window_(props, lights, r, x - 1.35 + i * 0.9, 5.15, z + 1.12, 0);
    roof(props, x, 5.75, z, 5, 3.6, 1);
    for (let i = 0; i < 5; i++) lantern(red, props, x - 2.24 + i * 1.12, 3.4, z + 2.1, 1.1);
  };
  teahouse(31.5, 15.8);
  for (const [x, z] of [[28.6, 19.6], [34.4, 23.3]]) { piece(props, cylG(0.36, 0.36, 0.06, 12), '#6c2c20', x, 2.5, z); piece(props, cylG(0.07, 0.12, 0.48, 6), '#4c1c14', x, 2.24, z); piece(props, ballG(0.11), '#5c8c80', x, 2.63, z); for (const a of [0.6, 2.6, 4.6]) piece(props, cylG(0.045, 0.035, 0.06, 8), '#e8e4d8', x + Math.cos(a) * 0.23, 2.56, z + Math.sin(a) * 0.23); }

  // --- 廊: 朱の柱と、奥の側の反り屋根 ---
  for (let x = 16.5; x <= 28; x += 1.64) {
    for (const z of [18.55, 23.3]) piece(props, cylG(0.09, 0.1, z < 20 ? 2.3 : 0.8, 7), '#a8281c', x, 2 + (z < 20 ? 1.15 : 0.4), z);
    piece(props, boxG(0.1, 0.1, 1), '#a8281c', x, 4.2, 18.85); lantern(red, props, x + 0.8, 3.75, 18.9, 0.9);
    piece(props, boxG(0.3, 3, 0.3), '#5c6460', x, 0.5, 18.55);
  }
  roof(props, 22.2, 4.3, 18.2, 12, 1.7, 0.6);
  piece(props, boxG(12, 0.16, 0.14), '#3c6c5c', 22, 4.2, 18.95);
  for (let i = 0; i < 26; i++) piece(props, boxG(0.3, 0.1, 0.03), ['#2c6c8c', '#d8a840'][i % 2], 16.3 + i * 0.46, 4.2, 19.03);

  // --- 月の門 ---
  { const t = new THREE.TorusGeometry(1.75, 0.19, 8, 40); piece(props, t, '#eae4d4', 16, 3.35, 21, 0, Math.PI / 2);
    piece(props, new THREE.TorusGeometry(1.97, 0.07, 6, 40), '#283238', 16, 3.35, 21, 0, Math.PI / 2);
    for (const z of [18.3, 23.7]) { piece(props, boxG(0.34, 1.9, 1.5), '#eae4d4', 16, 2.95, z); roof(props, 16, 3.9, z, 1.8, 0.75, 0.28, Math.PI / 2, '#283238', 0.2); }
  }

  // --- 絹の干し場 ---
  const silks = [], dye = ['#c83830', '#2c78a8', '#2c9470', '#e8dcb8', '#d89830', '#8c4c84'];
  const hang = (x, z, ry, i, top, len, w = 0.85) => {
    const g = flat(new THREE.PlaneGeometry(w, len, 3, 8)), p = g.attributes.position, a = new Float32Array(p.count);
    for (let k = 0; k < p.count; k++) a[k] = (len / 2 - p.getY(k)) / len;
    g.rotateY(ry); g.translate(x, top - len / 2, z); g.setAttribute('aS', new THREE.BufferAttribute(a, 1)); silks.push(paint(g, dye[i % dye.length]));
  };
  const frame = (x0, z0, x1, z1, top, n, i0, len) => {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx);
    for (const e of [0, 1]) piece(props, cylG(0.07, 0.08, top - WATER + 0.2, 6), '#b89c50', x0 + dx * e, (top + WATER) / 2, z0 + dz * e);
    piece(props, cylG(0.05, 0.05, l + 0.4, 6), '#c8ac60', x0 + dx / 2, top, z0 + dz / 2, 0, ry, Math.PI / 2);
    for (let k = 0; k < n; k++) hang(x0 + dx * (k + 0.5) / n, z0 + dz * (k + 0.5) / n, ry, i0 + k, top - 0.03, len * (0.8 + r() * 0.35), l / n * 0.82);
  };
  frame(-1.5, 16.3, 3.5, 16.3, 5.2, 5, 0, 3); frame(4.5, 16, 9.5, 16, 5.8, 5, 2, 3.6); frame(0.5, 13.5, 7.5, 13.5, 6.4, 7, 4, 3.4);
  frame(10.3, 16.3, 15.3, 16.3, 4.4, 4, 1, 2); frame(10, 12.5, 16, 12.5, 5.6, 5, 3, 3); frame(-1, 24.6, 3, 24.6, 2.9, 4, 3, 1.5); frame(5, 25.2, 9, 25.2, 2.7, 4, 0, 1.4);
  for (const x of [0, 4, 8]) for (const z of [18.2, 22.8]) piece(props, cylG(0.14, 0.17, 3, 7), '#6c5440', x, 0.4, z);
  // 染めの甕と、絹の俵
  for (const [x, z, k] of [[10.7, 17.6, 0], [11.6, 17.5, 1], [12.5, 17.7, 2], [15.3, 24.3, 4]]) { piece(props, cylG(0.34, 0.26, 0.6, 12), '#6c5848', x, 2.3, z); piece(props, cylG(0.3, 0.3, 0.04, 12), dye[k], x, 2.6, z); }
  for (const [x, z, y, k] of [[10.6, 24.45, 2.2, 3], [11.4, 24.45, 2.2, 0], [11, 24.45, 2.54, 3], [13, 24.5, 2.2, 1]]) piece(props, cylG(0.21, 0.21, 0.74, 10), dye[k], x, y, z, 0, 0, Math.PI / 2);
  { const m = std({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: lin('#140c08') });
    m.onBeforeCompile = (s) => { s.uniforms.uT = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat w = sin(uT * 1.5 + position.x * 1.3 + position.z * .7 + aS * 3.) * aS; transformed.x += w * .14; transformed.z += w * .26;'); };
    m.customProgramCacheKey = () => 'sentou|hang';
    const o = new THREE.Mesh(mergeGeometries(silks), m); o.castShadow = true; o.frustumCulled = false; group.add(o); }

  // --- 糸繰り場の大きな立て車輪 ---
  const spool = new THREE.Group();
  { const l = []; piece(l, new THREE.TorusGeometry(1.5, 0.09, 6, 32), '#7a4c2c', 0, 0, 0); for (let i = 0; i < 8; i++) piece(l, boxG(0.09, 3, 0.09), '#8a5c38', 0, 0, 0, 0, 0, i * Math.PI / 8);
    for (let i = 0; i < 9; i++) piece(l, new THREE.TorusGeometry(0.55 + i * 0.09, 0.025, 4, 28), i % 3 ? '#f0e4c0' : '#d8a848', 0, 0, (i % 2) * 0.12 - 0.06);
    spool.add(merged(l, propMat)); spool.position.set(-9.8, 4, 12); spool.rotation.y = Math.PI / 2 - 0.4; group.add(spool);
    piece(props, boxG(0.3, 5, 0.3), '#5a3c28', -10.2, 1.4, 11.9); anim.push((t) => { spool.children[0].rotation.z = t * 0.7; }); }

  // --- 堤の鉄の牛と石柱、柳 ---
  { const x = -10.5, z = 3.3, iron = '#3c4450';
    piece(props, boxG(2.6, 4.4, 1.5), '#7c8478', x, WATER + 1.9, z);
    piece(props, ballG(0.55, 10, 8), iron, x, 3.72, z, 0, 0, 0, 1.45, 0.72, 0.9);
    piece(props, ballG(0.33, 9, 7), iron, x + 0.78, 4.12, z, 0, 0, 0, 1.1, 1, 0.85);
    for (const e of [-1, 1]) { piece(props, coneG(0.07, 0.42, 6), iron, x + 0.8, 4.48, z + e * 0.24, e * 0.8); piece(props, boxG(0.6, 0.18, 0.18), iron, x + 0.45, 3.45, z + e * 0.48, 0, e * 0.2); }
    piece(props, ballG(0.05), '#e8d8a0', x + 1.1, 4.2, z + 0.14); }
  for (const [x, z, s] of [[-1.5, 3.6, 1.2], [-6.2, 2.8, 1], [-16, 12.6, 1.1], [-22, 3.4, 0.9]]) {
    piece(props, cylG(0.9 * s, 1.2 * s, 2.2, 9), '#6c7868', x, WATER + 0.3, z); piece(props, cylG(0.92 * s, 0.92 * s, 0.1, 9), '#4c8454', x, WATER + 1.42, z); willow(props, leaves, r, x, WATER + 1.4, z, s * 1.15);
  }
  // 堤の太鼓のそばの幡
  for (const [x, z] of [[-18.2, 4.6], [-29.8, 9.3], [-33.3, -6.3], [-22.7, -6.3]]) { piece(props, cylG(0.05, 0.06, 2.4, 6), '#4a3428', x, 4.4, z); piece(props, boxG(0.04, 1.1, 0.5), '#b8302c', x, 4.9, z + 0.28); piece(props, ballG(0.09), '#e8c050', x, 5.65, z); }

  // --- 潮見の台の六角亭（道の外） ---
  const pavilion = (x, y, z, rad, props2) => {
    piece(props2, cylG(rad * 0.95, rad, 0.4, 6), '#b8b098', x, y - 0.2, z);
    stone(cylG(rad * 0.8, rad * 0.9, y - WATER, 6), x, (y + WATER) / 2 - 0.3, z);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; piece(props2, cylG(0.1, 0.1, 2.3, 7), '#a8281c', x + Math.cos(a) * rad * 0.74, y + 1.15, z + Math.sin(a) * rad * 0.74); lantern(red, props2, x + Math.cos(a) * rad * 1.05, y + 1.9, z + Math.sin(a) * rad * 1.05); }
    const tier = (rr, yy, h) => {
      const p = [], c = [], nv = 5, col0 = lin('#24524c'), col1 = lin('#3c7c68');
      const at = (i, s) => { const a = i / 24 * TAU, corner = Math.abs(Math.cos(a * 3)) ** 8, q = rr * s * (1 + 0.1 * corner * s); return [x + Math.cos(a) * q, yy + h * (1 - s) ** 1.6 + 0.4 * corner * s ** 4, z + Math.sin(a) * q]; };
      for (let i = 0; i < 24; i++) for (let j = 0; j < nv; j++) { const q = [at(i, j / nv), at(i + 1, j / nv), at(i + 1, (j + 1) / nv), at(i, (j + 1) / nv)], k = i % 2 ? col0 : col1; for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { p.push(...v); c.push(k.r, k.g, k.b); } }
      props2.push(geo(p, c));
    };
    tier(rad * 1.35, y + 2.25, 0.9); tier(rad * 0.8, y + 3.15, 0.9);
    piece(props2, ballG(0.2), '#e8c050', x, y + 4.2, z); piece(props2, coneG(0.07, 0.6, 6), '#e8c050', x, y + 4.6, z);
  };
  pavilion(-41, 6, -4, 2, props);
  pavilion(-119.2, 7, -37.2, 2.5, props);

  // --- 町の岸。石垣の上に路地と柳と家。画面の外まで続く ---
  const flats = [], town = [], keep = [[26, 40, 31, 43], [27, 37, 11, 19], [-3, 17.5, 11, 17.4], [-13, 0, 8, 18], [-28, -16, 30, 42], [-35, -25, 26, 34], [-20, -8, 40, 49], [29, 39, -9, 1.5], [40, 51, -2, 9]];
  const land = (x0, x1, z0, z1, top) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    stone(boxG(w, top - WATER + 0.4, d), cx, (top + WATER - 0.4) / 2, cz);
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(cx, top + 0.012, cz);
    const bp = g.attributes.position; for (let i = 0; i < bp.count; i++) bp.setY(i, top + 0.012);
    flats.push(g);
    for (const z of [z0, z1]) piece(town, boxG(w, 0.14, 0.34), '#c0b8a0', cx, top + 0.04, z);
    for (const x of [x0, x1]) piece(town, boxG(0.34, 0.14, d), '#c0b8a0', x, top + 0.04, cz);
  };
  const BANK = 0.15;
  land(1, 62, -6, 17.2, BANK); land(-30, 62, 32.3, 56, BANK); land(-30, -13, 12, 32.3, BANK);
  // 水へ下りる石段
  const steps = (x, z, dz) => { for (let i = 0; i < 5; i++) piece(town, boxG(2, 1.15 - i * 0.23, 0.36), i % 2 ? '#b0a890' : '#9c947c', x, WATER + (1.15 - i * 0.23) / 2, z + dz * (0.18 + i * 0.36)); };
  for (const x of [3, 11.5, 24, 41, 52]) steps(x, 17.2, 1);
  for (const x of [-8, 4, 15, 24, 41, 50]) steps(x, 32.3, -1);
  // 岸の柳並木と、水ぎわの灯
  for (let x = -10; x < 60; x += 4.6) {
    if (x < 26 || x > 40) willow(town, leaves, r, x + r(), BANK, 33, 0.8 + r() * 0.25);
    if (x > 2 && (x < 27 || x > 37)) willow(town, leaves, r, x + 2, BANK, 16.4, 0.7 + r() * 0.2);
  }
  const shut = (x, y, z, ry) => { piece(town, boxG(0.46, 0.56, 0.05), '#5a2c20', x, y, z, 0, ry); piece(r() < 0.6 ? lights : town, boxG(0.3, 0.4, 0.08), r() < 0.6 ? '#c87830' : '#283440', x, y, z, 0, ry); };
  // 4 種の家: 0 平屋、1 二層の楼、2 馬頭壁、3 朱の日よけの店。返り値は間口
  const home = (kind, x, z, y) => {
    const w = [3.2, 2.7, 2.2, 3][kind] + r() * 0.6, d = 2 + r() * 0.5, h = [1.35, 2.9, 2.5, 1.7][kind] + r() * 0.3;
    piece(town, boxG(w, h, d), ['#e4ddcc', '#9c6448', '#f0eadc', '#54382c'][kind], x, y + h / 2, z);
    if (kind === 2) {
      roof(town, x, y + h, z, w - 0.1, d + 0.5, 0.55, 0, '#2c3a44', 0.1);
      for (const e of [-1, 1]) for (let i = -1; i <= 1; i++) { const hh = i ? 0.45 : 0.9, px = x + e * w / 2, pz = z + i * d * 0.36; piece(town, boxG(0.16, hh, d * 0.36), '#f0eadc', px, y + h + hh / 2, pz); piece(town, boxG(0.3, 0.1, d * 0.42), '#1c242c', px, y + h + hh + 0.03, pz); }
    } else roof(town, x, y + h, z, w + 0.5, d + 0.8, [0.75, 0.6, 0, 0.55][kind], 0, kind === 3 ? '#34484c' : '#2c3a44', kind === 1 ? 0.45 : 0.25);
    if (kind === 1) { roof(town, x, y + 1.45, z + d / 2 + 0.1, w + 0.4, 1.3, 0.35, 0, '#2c3a44', 0.3); for (let k = -w / 2 + 0.5; k < w / 2 - 0.2; k += 0.8) shut(x + k, y + 2.35, z + d / 2 + 0.02, 0); }
    if (kind === 3) {
      piece(town, boxG(w, 0.08, 0.8), '#a82c20', x, y + 1.3, z + d / 2 + 0.35, 0.3);
      for (const e of [-1, 0, 1]) piece(town, boxG(0.1, 1.2, 0.1), '#a8281c', x + e * (w / 2 - 0.1), y + 0.6, z + d / 2 + 0.6);
      lantern(red, town, x - w / 2 + 0.2, y + 0.95, z + d / 2 + 0.75); lantern(red, town, x + w / 2 - 0.2, y + 0.95, z + d / 2 + 0.75);
    }
    piece(town, boxG(0.5, 0.85, 0.05), '#4c2418', x - w * 0.2, y + 0.42, z + d / 2 + 0.02);
    shut(x + w * 0.22, y + 0.75, z + d / 2 + 0.02, 0); shut(x + w / 2 + 0.02, y + h * 0.6, z, Math.PI / 2);
    return w;
  };
  const street = (x0, x1, z) => {
    let x = x0, n = 0, last = -1;
    while (x < x1) {
      let kind = Math.floor(r() * 4); if (kind === last) kind = (kind + 1) % 4;
      const zz = z + (r() - 0.5) * 0.5, clear = !keep.some(([a, b, c, d]) => x + 3.4 > a && x < b && zz + 1.4 > c && zz - 1.4 < d);
      if (clear) { x += home(kind, x + 1.7, zz, BANK) + 0.25; last = kind; } else x += 1.5;
      if (++n % 3 === 0) x += 1.1; // 路地
    }
  };
  for (const [z, a, b] of [[14.4, 2, 56], [9.6, 2, 50], [4.4, 6, 46]]) street(a, b, z);
  for (const [z, a, b] of [[35.6, -28, 56], [40.6, -16, 52], [46, 10, 52]]) street(a, b, z);
  for (const z of [15, 21, 27]) street(-29, -18, z);
  // 波の下と、背から見下ろす川べりの村
  for (const [x0, x1, z0, z1] of [[-64, -53, -3, 3.6], [-65, -53, -18, -11], [-84, -70, -7, 1.8]]) {
    land(x0, x1, z0, z1, -0.45);
    for (let z = z0 + 1.6; z < z1 - 1; z += 3.1) for (let x = x0 + 0.5; x < x1 - 3.4;) x += home(Math.floor(r() * 4), x + 1.7, z, -0.45) + 0.7;
    for (let x = x0 + 1; x < x1; x += 3.6) willow(town, leaves, r, x, -0.45, z1 - 0.3, 0.6);
  }
  for (const [x, z, a] of [[20, 27, 0.3], [5, 29.5, -0.2], [-6, 0, 0.8], [-16, 14, 0.2], [-22, -10, 0.1], [47, 26, 1.1], [-51, -7, 0.6], [-66, -16, 0.9], [-68, -5, 0.2], [-38, -12, 0.7], [-18, -10, 0.5], [28, 27.5, 1.3]]) boatDeco(props, lights, x, z, a, 1.1);
  group.add(new THREE.Mesh(mergeGeometries(flats), bankMat())); group.children[group.children.length - 1].receiveShadow = true;
  { const m = new THREE.Mesh(mergeGeometries(town), propMat); m.receiveShadow = true; group.add(m); }

  // --- 堤の土手、杭、草（町の外側） ---
  { const bank = [], col0 = lin('#5c8434'), col1 = lin('#8c6438'), col2 = lin('#4c3424');
    const slope = (ax, az, bx, bz, y0, y1, ox, oz) => {
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.8)), p = [], c = [], rows = [[0, 0], [0.35, 0.3], [1.1, 0.66], [1.6, 1]];
      const at = (i, j) => { const k = i / n, y = mix(y0, y1, k) - 0.12, [o, q] = rows[j], w = 1 + 0.14 * Math.sin(i * 2.3 + j * 1.7); return [mix(ax, bx, k) + ox * o * w, mix(y, WATER - 0.1, q), mix(az, bz, k) + oz * o * w]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        let q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; if (ox > 0) q = [q[3], q[2], q[1], q[0]];
        const tone = (v) => { const h = mix(y0, y1, cl(i / n)) - 0.12, d = cl((h - v[1]) / (h - WATER)), k = d < 0.45 ? col0.clone().lerp(col1, cl(d / 0.45)) : col1.clone().lerp(col2, cl((d - 0.45) / 0.55)); return k.multiplyScalar(0.92 + 0.14 * Math.sin(v[0] * 2.9 + v[2] * 3.7 + v[1] * 5)); };
        for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { const k = tone(v); p.push(...v); c.push(k.r, k.g, k.b); }
      }
      bank.push(geo(p, c));
      for (let i = 0; i <= n * 1.2; i++) {
        const k = i / (n * 1.2), x = mix(ax, bx, k), z = mix(az, bz, k), y = mix(y0, y1, k);
        piece(props, cylG(0.1, 0.12, 1.25 + r() * 0.5, 5), r() < 0.5 ? '#4a3020' : '#6c4a2c', x + ox * 1.75, WATER + 0.35, z + oz * 1.75, (r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2);
        for (let e = 0; e < 2; e++) { const o = 0.1 + r() * 0.9; piece(leaves, coneG(0.11, 0.3 + r() * 0.3, 4), r() < 0.5 ? '#6c9438' : '#a09c48', x + ox * o + (r() - 0.5) * 0.5 * oz, y - 0.1 - o * 0.5, z + oz * o + (r() - 0.5) * 0.5 * ox, (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); }
      }
    };
    slope(-30, 9, -18, 9, 3.2, 3.2, 0, 1); slope(-18, 9, -9, 9, 3.2, 2, 0, 1); slope(-26, -2, -26, 5, 3.2, 3.2, 1, 0);
    const m = new THREE.Mesh(mergeGeometries(bank), std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); m.receiveShadow = true; group.add(m); }

  // --- 橋のたもとから岸へ下りる苔の石段 ---
  for (let i = 0; i < 6; i++) {
    const h = 1.75 - i * 0.3 - BANK, y = BANK + h / 2;
    piece(props, boxG(0.42, h, 3), i % 2 ? '#a8a08c' : '#968e7a', 35.3 + i * 0.42, y, 36.2);
    piece(props, boxG(3.4, h, 0.42), i % 2 ? '#a8a08c' : '#968e7a', 32, y, 38.3 + i * 0.42);
    for (let k = 0; k < 4; k++) { piece(leaves, boxG(0.2, 0.03, 0.12), '#4c6c38', 30.6 + r() * 2.8, BANK + h + 0.01, 38.3 + i * 0.42); piece(leaves, boxG(0.12, 0.03, 0.2), '#586c38', 35.3 + i * 0.42, BANK + h + 0.01, 35 + r() * 2.4); }
  }

  // --- 山。奥は高く、手前は低く ---
  const PEAKS = [
    // 町の奥
    [34, -4, 5, 9], [26, -10, 6, 13], [10, -16, 7, 11], [-2, -18, 5, 14], [-22, 36, 6, 9], [-30, 30, 5, 12], [-38, 24, 7, 10], [44, 4, 6, 11], [46, -8, 8, 16], [-14, 44, 6, 7],
    // 潮見の台から波の道の両岸
    [-47, 17, 4.5, 8], [-56, 15, 5, 11], [-66, 10, 4, 7], [-40, -22, 5, 10], [-50, -27, 6, 14], [-30, -26, 5, 8], [-60, -30, 5, 11],
    // 谷
    [-68, -34, 4.5, 13], [-75, -41, 4, 16], [-85, -41, 5, 19], [-93, -46, 4, 14], [-66, -10, 3, 6], [-69, -19, 2.6, 8], [-90, -20, 3.5, 9], [-92, -10, 4, 11], [-86, -15, 2.4, 6],
    // 湖のまわり
    [-102, -50, 6, 21], [-112, -52, 5, 17], [-123, -48, 7, 24], [-131, -38, 5, 18], [-130, -24, 5, 15], [-121, -14, 5, 12], [-100, -15, 3.5, 10], [-138, -52, 8, 22], [-142, -20, 8, 17], [-108, -66, 9, 26],
  ];
  for (const [x, z, rad, h] of PEAKS) { peak(rock, props, r, x, z, rad, h); peak(rock, props, r, x + rad * 0.9, z + (r() - 0.5) * rad, rad * 0.55, h * 0.55, 2); peak(rock, props, r, x - (r() - 0.5) * rad, z + rad * 0.85, rad * 0.45, h * 0.34, 2); }
  // 遠くの淡い峰の列
  for (let i = 0; i < 34; i++) { const k = i / 33; peak(rock, props, r, mix(-150, 55, k) + r() * 6, mix(-72, -30, k) - r() * 10 - (k > 0.75 ? (k - 0.75) * -30 : 0), 5 + r() * 4, 8 + r() * 12, 1); }

  // 湖の縁の岩（舟の水路は空ける）
  for (let i = 0; i < 70; i++) {
    const e = i % 4, k = r(), x = e === 0 ? -125.3 : e === 1 ? -96.8 : mix(-125, -97, k), z = e === 2 ? -44.8 : e === 3 ? -19.2 : mix(-44, -20, k), sc = 0.35 + r() * 0.65;
    if (e === 1 && Math.abs(z + 32) < 5) continue;
    piece(rock, new THREE.DodecahedronGeometry(1, 0), i % 3 ? '#2c6460' : '#46806c', x, LAKE, z, r(), r() * TAU, 0, sc * 1.2, sc * (e === 3 || e === 1 ? 0.55 : 1), sc);
  }

  // --- 湖の蓮と灯籠 ---
  for (let i = 0; i < 70; i++) { const x = -124 + r() * 27, z = -43 + r() * 22; if (x > -111 && x < -96 && z > -35 && z < -28.5 || (x < -108 && z > -36 && z < -28)) continue; const s = 0.25 + r() * 0.3; piece(leaves, cylG(s, s, 0.025, 10), r() < 0.5 ? '#2c6c50' : '#4c8c5c', x, LAKE + 0.015 + r() * 0.01, z);
    if (i % 6 === 0) { for (let k = 0; k < 7; k++) piece(props, coneG(0.08, 0.28, 5), '#f4b0bc', x + Math.cos(k) * 0.1, LAKE + 0.15, z + Math.sin(k) * 0.1, Math.sin(k) * 0.6, 0, -Math.cos(k) * 0.6); piece(props, ballG(0.07), '#f0d060', x, LAKE + 0.14, z); } }
  const floaters = [];
  for (let i = 0; i < 14; i++) { const g = new THREE.Group(), x = -125 + r() * 20, z = i % 2 ? -41 + r() * 5 : -27 + r() * 5;
    const a = new THREE.Mesh(boxG(0.24, 0.24, 0.24), std({ color: '#ffb860', emissive: lin('#ff8020'), emissiveIntensity: 1.6 })), b = new THREE.Mesh(boxG(0.34, 0.05, 0.34), std({ color: '#5a2c20' })); a.position.y = 0.17; b.position.y = 0.03; g.add(a, b); g.position.set(x, LAKE, z); group.add(g); floaters.push(g); }
  anim.push((t) => floaters.forEach((g, i) => { g.position.x += Math.sin(t * 0.3 + i) * 0.0015; g.position.y = LAKE + Math.sin(t * 1.4 + i) * 0.02; }));

  group.add(merged(props, propMat), merged(leaves, propMat), merged(red, lampMat), merged(lights, winMat), merged(rock, rockMat()));

  // --- 霧の帯 ---
  const mistMat = new THREE.MeshBasicMaterial({ map: softTex(), transparent: true, depthWrite: false, opacity: 0.4 }), mists = [];
  for (const [x, z, y, w] of [[30, -6, 1.5, 18], [6, -14, 3, 22], [-36, 25, 2, 18], [44, -2, 3, 16], [-52, 16, 1.5, 14], [-45, -25, 3, 20], [-66, -36, 5, 18], [-84, -44, 7, 20], [-68, -12, 1, 12], [-92, -16, 3, 14], [-112, -52, 9, 24], [-132, -30, 9, 22], [-102, -14, 5, 14], [-20, -20, 0.5, 18], [20, -2, 0, 14]]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.32), mistMat); q.position.set(x, y, z); q.rotation.order = 'YXZ'; q.rotation.set(-0.45, Math.PI / 4, 0); q.userData.fx = true; group.add(q); mists.push(q);
  }
  anim.push((t) => { mistMat.color.copy(now.haze).lerp(lin('#ffffff'), 0.35); mists.forEach((q, i) => { q.position.x += Math.sin(t * 0.13 + i * 2) * 0.004; q.position.z -= Math.sin(t * 0.13 + i * 2) * 0.004; }); });

  // --- 満月。湖の奥の山の間に低くかかる ---
  const moon = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), new THREE.MeshBasicMaterial({ color: '#fff4d0', fog: false }));
  const halo = new THREE.Mesh(new THREE.CircleGeometry(8, 40), new THREE.MeshBasicMaterial({ map: softTex(), color: '#ffe8b0', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.userData.fx = moon.userData.fx = true; for (const o of [moon, halo]) { o.position.set(-148, 13.5, -42); o.rotation.order = 'YXZ'; o.rotation.y = Math.PI / 4; group.add(o); }
  halo.position.addScalar(0.1);
  // 湖に映る月
  const mirror = new THREE.Mesh(new THREE.CircleGeometry(2, 40), new THREE.MeshBasicMaterial({ map: softTex(), color: '#fff4d0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(-113, LAKE + 0.03, -25.5); mirror.userData.fx = true; group.add(mirror);
  anim.push((t) => { mirror.scale.set(1 + Math.sin(t * 1.7) * 0.04, 1 + Math.sin(t * 2.1) * 0.06, 1); mirror.material.opacity = 0.5 + 0.5 * now.night; });

  // --- 地平の白い一本線 ---
  const line = new THREE.Group(), lineMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const jag = (len, seed) => { const g = new THREE.PlaneGeometry(len, 1, 360, 1), p = g.attributes.position, q = rng(seed), c = new Float32Array(p.count * 3), top = lin('#ffffff'), foot = lin('#6ca8b8');
    // 丸い波頭が連なる形。裾は青く沈める
    for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0, x = p.getX(i); p.setY(i, up ? 0.35 + Math.abs(Math.sin(x * 1.15 + seed + Math.sin(x * 0.31) * 2)) * 0.6 + (Math.sin(x * 0.17 + seed) + 1) * 0.22 + q() * 0.12 : 0); const k = up ? top : foot; c.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const lineA = new THREE.Mesh(jag(90, 4), lineMat), lineB = new THREE.Mesh(jag(90, 9), lineMat); lineB.rotation.x = -Math.PI / 2; lineB.scale.y = 0.8;
  line.add(lineA, lineB); line.rotation.y = Math.PI / 4; group.add(line);
  const foam = points(260, 0.5, '#ffffff'); group.add(foam);

  // --- 大波、竜の水柱、波に乗るあひる ---
  wave = makeWave(32, 150); group.add(wave);
  const dragon = new THREE.Group();
  { const pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40, a = k * 9; pts.push(new THREE.Vector3(Math.cos(a) * (1.6 - k * 0.7) + k * 0.6, k * 11, Math.sin(a) * (1.6 - k * 0.7) + k * k * 2.6)); }
    const curve = new THREE.CatmullRomCurve3(pts), white = std({ color: '#f4fcff', emissive: lin('#6c94a8'), roughness: 0.35 });
    for (let s = 0; s < 8; s++) { const sub = new THREE.CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => curve.getPoint((s + i / 7) / 8))); const t = new THREE.Mesh(new THREE.TubeGeometry(sub, 10, 0.72 - s * 0.055, 9), white); dragon.add(t); }
    const l = [], end = curve.getPoint(1); piece(l, ballG(0.6, 10, 8), '#ffffff', end.x, end.y, end.z + 0.2, 0, 0, 0, 0.9, 0.8, 1.4);
    piece(l, coneG(0.36, 1, 7), '#ffffff', end.x, end.y - 0.35, end.z + 1.1, 1.9);
    for (const e of [-1, 1]) { piece(l, coneG(0.13, 1.3, 5), '#c8ecff', end.x + e * 0.35, end.y + 0.65, end.z - 0.4, -0.8, 0, -e * 0.35); piece(l, ballG(0.1), '#204858', end.x + e * 0.42, end.y + 0.2, end.z + 0.75); for (let i = 0; i < 4; i++) piece(l, coneG(0.09, 0.9, 4), '#ffffff', end.x + e * (0.5 + i * 0.12), end.y - 0.1 - i * 0.2, end.z - 0.1 - i * 0.2, -1.4, 0, -e * 0.7); }
    dragon.add(merged(l, std({ vertexColors: true, emissive: lin('#4c7488'), roughness: 0.4 })));
    dragon.position.set(-29.5, WATER, -9.6); dragon.visible = false; group.add(dragon); }
  const spray = points(900, 0.46, '#f4fcff'); group.add(spray);
  const duck = new THREE.Group();
  { const l = []; piece(l, ballG(0.42, 12, 9), '#d8702c', 0, 0.3, 0, 0, 0, 0, 1.25, 0.8, 0.9); piece(l, ballG(0.24, 10, 8), '#246c58', 0.38, 0.75, 0); piece(l, coneG(0.1, 0.3, 6), '#e03820', 0.66, 0.73, 0, 0, 0, -Math.PI / 2); for (const e of [-1, 1]) piece(l, ballG(0.038), '#202028', 0.52, 0.83, e * 0.15);
    piece(l, coneG(0.18, 0.4, 5), '#f0b848', -0.55, 0.45, 0, 0, 0, 1); piece(l, cylG(0.025, 0.025, 1.3, 5), '#7a4c2c', -0.1, 1.05, -0.2); piece(l, boxG(0.66, 0.42, 0.03), '#e02c20', -0.45, 1.5, -0.2); piece(l, boxG(0.9, 0.07, 0.34), '#a86c34', 0, 0.01, 0);
    duck.add(merged(l, std({ vertexColors: true, roughness: 0.5 }))); duck.scale.setScalar(1.35); duck.visible = false; group.add(duck); }

  // --- 隠れた小物 ---
  const finds = {};
  { const g = new THREE.Group(), l = [], bug = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; piece(l, boxG(0.025, 0.42, 0.025), '#c8a450', Math.cos(a) * 0.24, 0.25, Math.sin(a) * 0.24); } for (const y of [0.04, 0.46]) piece(l, cylG(0.27, 0.27, 0.05, 10), '#8a5c30', 0, y, 0); piece(l, coneG(0.27, 0.16, 10), '#8a5c30', 0, 0.57, 0);
    piece(bug, ballG(0.09), '#4ca830', 0, 0.14, 0, 0, 0, 0, 1.4, 0.8, 0.8); for (const e of [-1, 1]) piece(bug, boxG(0.22, 0.012, 0.012), '#2c4020', 0.18, 0.2, e * 0.06, 0, e * 0.4, 0.4);
    const b = merged(bug, propMat); g.add(merged(l, propMat), b); g.position.set(34.4, 2, 20); group.add(g); finds.cricket = [g, b]; }
  { const g = new THREE.Group(), l = []; piece(l, ballG(0.19), '#fff4e8', 0, 0.2, 0, 0, 0, 0, 1, 0.9, 1.2); piece(l, ballG(0.13), '#fff4e8', 0, 0.42, 0.14); for (const e of [-1, 1]) { piece(l, ballG(0.05), '#fff4e8', e * 0.06, 0.62, 0.1, 0, 0, -e * 0.25, 0.8, 2.6, 0.7); piece(l, ballG(0.022), '#d82820', e * 0.06, 0.45, 0.26); }
    const m = glow(0.3), b = merged(l, m); g.add(b); g.position.set(30.4, 3.55, 29); group.add(g); finds.rabbit = [g, b, m]; }
  { const g = new THREE.Group(), l = [], head = []; piece(l, ballG(0.3, 10, 8), '#e89840', 0, 0.17, 0, 0, 0, 0, 1.3, 0.65, 1); piece(l, new THREE.TorusGeometry(0.3, 0.06, 6, 14, Math.PI), '#c87428', -0.05, 0.08, 0.08, Math.PI / 2);
    piece(head, ballG(0.17), '#f0a850', 0, 0, 0); for (const e of [-1, 1]) piece(head, coneG(0.07, 0.14, 4), '#c87428', 0, 0.15, e * 0.09); const h = merged(head, propMat); h.position.set(0.34, 0.22, 0); g.add(merged(l, propMat), h); g.position.set(11, 2.76, 24.45); group.add(g); finds.cat = [g, h]; }
  { const g = new THREE.Group(), l = [], head = []; piece(l, ballG(0.32, 12, 8), '#3c6c44', 0, 0.12, 0, 0, 0, 0, 1.15, 0.6, 1); piece(l, new THREE.TorusGeometry(0.3, 0.05, 6, 16), '#c8a858', 0, 0.1, 0, Math.PI / 2, 0, 0); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) piece(l, ballG(0.09), '#7c9c54', a * 0.27, 0.05, b * 0.24);
    piece(head, ballG(0.13), '#7c9c54', 0, 0, 0); for (const e of [-1, 1]) piece(head, ballG(0.028), '#182018', 0.09, 0.05, e * 0.07); const h = merged(head, propMat); h.position.set(0.38, 0.14, 0); g.add(merged(l, propMat), h); g.position.set(-91, 7, -33.4); group.add(g); finds.turtle = [g, h]; }
  anim.push((t, w) => {
    const f = w.sen?.found || {}, a = (id) => (f[id] ? w.t - f[id] : -1), hop = (k) => (k >= 0 && k < 1.6 ? Math.abs(Math.sin(k * 7)) * (1.6 - k) / 1.6 : 0);
    finds.cricket[1].position.y = hop(a('cricket')) * 0.25; finds.cricket[1].rotation.y = t * 0.6;
    finds.rabbit[2].emissiveIntensity = f.rabbit ? 1.6 : 0.3; finds.rabbit[0].position.y = 3.55 + hop(a('rabbit')) * 0.5;
    finds.cat[1].position.y = 0.22 + (f.cat ? 0.2 : 0); finds.cat[1].rotation.z = f.cat ? Math.sin(a('cat') * 3) * 0.2 : 0;
    finds.turtle[1].position.x = f.turtle ? 0.42 + Math.sin(a('turtle') * 2) * 0.04 : 0.2;
  });

  // --- 波と水柱と線の動き ---
  let lineD = 32, lineH = 0.2, ride = 0, last = null, spoutK = 0, duckS = 3.6;
  anim.push((t, w) => {
    const s = w.sen || { phase: 'idle', t: 0 }, b = w.ball, i = w.checkIndex, dt = last === null ? 0 : cl(w.t - last, 0, 0.1); last = w.t;
    const after = s.rode && (s.phase === 'done' || i >= 6);
    // 線は進むほど近く太くなる
    const want = i < 1 ? [31, 0.16] : i < 2 ? [28, 0.24] : i < 3 ? [25, 0.36] : i < 4 ? [21, 0.6] : [15, 1.1];
    const k = dt ? 1 - Math.exp(-dt * 0.7) : 1; lineD = mix(lineD, want[0], k); lineH = mix(lineH, want[1], k);
    const riding = s.phase === 'ride' || s.phase === 'wait';
    line.visible = !riding && (!after || i >= 7);
    if (after) { line.position.set(-137, LAKE + 0.02, -46); line.scale.set(0.3, 0.22, 0.22); }
    else { line.position.set(b.x - lineD * D, WATER + 0.03, b.z - lineD * D); line.scale.set(1, lineH * (1 + 0.08 * Math.sin(t * 3)), lineH); }
    { const p = foam.geometry.attributes.position.array; for (let n = 0; n < 260; n++) { const u = ((n * 0.618) % 1 - 0.5) * 70, q = (n * 0.377 + t * (0.5 + (n % 5) * 0.13)) % 1; p.set([line.position.x + u * D + q * 0.6 * D, WATER + q * (1 - q) * lineH * 5, line.position.z - u * D + q * 0.6 * D], n * 3); } foam.geometry.attributes.position.needsUpdate = true; foam.visible = line.visible && !after && lineH > 0.3; foam.material.size = 0.2 + lineH * 0.35; }

    // 大波。台で待つと遠くから寄せ、乗っている間は玉の下
    let show = false, x = 0, z = 0, tx = -D, tz = -D, top = 0;
    duck.visible = false;
    if (s.phase === 'wait') {
      const e = smooth(cl(s.t / 1.8)), q = P.ride[0], n = P.ride[1], l = Math.hypot(n[0] - q[0], n[2] - q[2]);
      tx = tz = D; x = q[0] - 1.5 - (1 - e) * 4; z = q[2] - 1.5 - (1 - e) * 4; top = mix(1.5, 5.6, e); show = true; waveL = 1;
    } else if (s.phase === 'ride') {
      const u = cl(s.t / P.rideTime), v = smooth(u) * 0.5 + u * 0.5, p = P.spline(P.ride, v), a = P.spline(P.ride, v - 0.02), c = P.spline(P.ride, v + 0.02), l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1;
      tx = (c[0] - a[0]) / l; tz = (c[2] - a[2]) / l; const e = smooth(cl(s.t / 1.4));
      // 波の顔は手前（カメラ）へ。峰の線は画面の左右に走り、玉はその上をすべる
      const f0 = (b.x - p[0]) * D + (b.z - p[2]) * D;
      x = p[0] + D * f0 * e; z = p[2] + D * f0 * e; top = mix(5.6, b.y - R - 0.04, e); show = true; waveL = 1; ride = 0;
      const tr = [tx, tz]; tx = tz = D;
      duckS = 3.7 + Math.sin(s.t * 0.9) * 0.6;
      duck.visible = u < 0.9 && s.t > 2; { const ds = (b.x - x - b.z + z) * D + duckS; duck.position.set(x + D * ds + D * 0.5, top + 0.45 + Math.sin(t * 5) * 0.15, z - D * ds + D * 0.5); } duck.rotation.y = -Math.PI * 0.75 + Math.sin(t * 3) * 0.15; // 横顔を手前に見せる
      wave.userData.last = [x, z, tx, tz, top, tr];
    } else if (s.phase === 'done' && waveL > 0 && wave.userData.last) {
      waveL = Math.max(0, waveL - dt * 0.55); const tr = wave.userData.last[5]; [x, z, tx, tz, top] = wave.userData.last; ride += dt; x += tr[0] * ride * 4; z += tr[1] * ride * 4; top = mix(WATER, top - 1.5, waveL); show = waveL > 0;
    } else if (s.phase === 'idle') waveL = 0;
    wave.visible = show; if (show) wave.userData.shape(x, z, tx, tz, top, t);

    // 竜の水柱。波が堤を打つと立ちのぼる
    const up = s.phase === 'boom' || s.phase === 'fly';
    spoutK = cl(spoutK + (up ? dt / 0.9 : -dt / 1.6)); dragon.visible = spoutK > 0.01;
    if (dragon.visible) { dragon.scale.set(1, smooth(spoutK), 1); dragon.rotation.y = Math.sin(t * 1.6) * 0.12; }
    const sp = spray.geometry.attributes.position.array;
    let kind = 0; if (spoutK > 0.01) kind = 1; else if (show) kind = 2; spray.visible = kind > 0; spray.geometry.setDrawRange(0, kind === 1 ? 420 : 900);
    if (kind) for (let n = 0; n < 900; n++) {
      const q = (n * 0.7548 + t * (0.6 + (n % 7) * 0.08)) % 1, a = n * 2.39996, rad = (n % 11) / 11;
      if (kind === 1) sp.set([-29.5 + Math.cos(a) * (0.8 + rad * 3.2 * q) + q * 1.5, WATER + (Math.sin(q * 2.4) * 11 * (0.45 + rad * 0.55)) * spoutK, -9.4 + Math.sin(a) * (0.8 + rad * 3 * q) + q * q * 4], n * 3);
      else { const u = ((n * 0.618034) % 1 - 0.5) * 46, f = 3.8 + q * 3.6 * (0.3 + rad), edge = Math.abs(u) < 2.6 ? 0.2 : 1, gust = 0.5 + 0.5 * Math.sin(u * 0.8 + t * 1.6); const up = n % 3 === 0 && Math.abs(u) > 5 ? Math.sin(q * Math.PI) * (1.5 + 3 * rad) * Math.pow(gust, 2) : 0; sp.set([x + tx * f - tz * u, mix(top - 1, top - 6, q * q) + up + Math.sin(q * Math.PI) * (0.5 + 2.6 * gust * rad) * edge, z + tz * f + tx * u], n * 3); }
    }
    if (kind) spray.geometry.attributes.position.needsUpdate = true;
  });

  // 堤を越えるしぶき（始まりの丁字の先）
  const veil = points(160, 0.6, '#ffffff'); group.add(veil);
  anim.push((t, w) => {
    const s = w.sen; const a = s ? w.t - s.boomAt : 99; veil.visible = a >= 0 && a < 2.6; if (!veil.visible) return;
    const p = veil.geometry.attributes.position.array; for (let n = 0; n < 160; n++) { const u = n / 160, v = 2 + (n % 9) * 0.55; p.set([-33 + u * 10 + Math.sin(n) * 0.3, 2 + v * a * 2 - 3.6 * a * a, -6.8 + (n % 5) * 0.3 + a * 1.5], n * 3); } veil.geometry.attributes.position.needsUpdate = true;
  });
}

// ---- 動く物 ----
const MM = () => std({ vertexColors: true, roughness: 0.55 });
function teaCart(m, kit) {
  const o = new THREE.Group(), l = [], mat = MM();
  piece(l, boxG(0.6, 0.26, 0.66), '#8a3424', 0, 0.3, 0); for (const s of [-1, 1]) piece(l, boxG(0.66, 0.06, 0.06), '#d8a840', 0, 0.45, s * 0.33);
  piece(l, ballG(0.2, 12, 9), '#4c8c84', 0, 0.62, 0, 0, 0, 0, 1, 0.85, 1); piece(l, cylG(0.08, 0.08, 0.06, 10), '#d8a840', 0, 0.8, 0); piece(l, coneG(0.05, 0.28, 6), '#4c8c84', 0.24, 0.66, 0, 0, 0, -0.9);
  for (const [x, z] of [[-0.18, -0.22], [0.18, 0.22]]) piece(l, cylG(0.07, 0.05, 0.1, 8), '#f0ece0', x, 0.49, z);
  for (const s of [-1, 1]) piece(l, cylG(0.19, 0.19, 0.07, 12), '#3c2c24', s * 0.36, 0.19, 0, 0, 0, Math.PI / 2);
  o.add(merged(l, mat)); kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
}
function drum(m, kit) {
  const o = new THREE.Group(), l = [], mat = MM(), h = m.tall;
  piece(l, cylG(m.r * 0.92, m.r * 0.92, h - 0.14, 16), '#b8281c', 0, (h - 0.14) / 2, 0); piece(l, cylG(m.r, m.r, h * 0.3, 16), '#c83424', 0, h * 0.42, 0);
  piece(l, cylG(m.r * 0.9, m.r * 0.9, 0.12, 16), '#f0e4c0', 0, h - 0.07, 0);
  for (const y of [0.1, h - 0.14]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; piece(l, ballG(0.045, 6, 4), '#e8c050', Math.cos(a) * m.r * 0.93, y, Math.sin(a) * m.r * 0.93); }
  o.add(merged(l, mat));
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 34) * Math.exp(-a * 7) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
}
function reel(m, kit) {
  const o = new THREE.Group(), l = [], mat = MM();
  piece(l, cylG(m.r, m.r * 0.96, 0.12, 40), '#8a5830', 0, -0.062, 0);
  [['#e8dcb8', 0.86], ['#c83830', 0.68], ['#e8dcb8', 0.58], ['#2c78a8', 0.42], ['#e8dcb8', 0.3]].forEach(([c, q], i) => piece(l, cylG(m.r * q, m.r * q, 0.004, 40), c, 0, 0.0015 * (i + 1) - 0.003, 0));
  for (let i = 0; i < 8; i++) piece(l, boxG(m.r * 1.88, 0.014, 0.09), '#6c4024', 0, 0.001, 0, 0, i * Math.PI / 8);
  piece(l, new THREE.TorusGeometry(m.r * 0.95, 0.07, 6, 40), '#d8a840', 0, -0.03, 0, Math.PI / 2);
  piece(l, cylG(0.24, 0.3, 3, 10), '#5a3c28', 0, -1.6, 0);
  o.add(merged(l, mat)); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
}
// 月を渡る舟。反った舳先と、開いたり閉じたりする欄干
function boat(m, kit) {
  const o = new THREE.Group(), l = [], mat = MM();
  piece(l, boxG(m.hw * 2, m.th * 2, m.hd * 2), '#a87444', 0, -m.th, 0);
  for (let i = -2; i <= 2; i++) piece(l, boxG(0.03, 0.01, m.hd * 2 - 0.1), '#5a3c24', i * 0.38, 0.005, 0);
  piece(l, cylG(m.hd * 1.05, m.hd * 0.6, 0.34, 4), '#6c3424', 0, -0.4, 0, 0, Math.PI / 4, 0, 1.3, 1, 1);
  for (const e of [-1, 1]) { piece(l, coneG(0.5, 1.5, 4), '#6c3424', e * (m.hw + 0.55), -0.12, 0, 0, 0, -e * 1.15, 0.6, 1, 1.5); piece(l, ballG(0.11), '#e8c050', e * (m.hw + 1.2), 0.18, 0); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { piece(l, boxG(0.1, m.wall + 0.16, 0.1), '#8a2c20', x * (m.hw - 0.05), m.wall / 2, z * (m.hd - 0.05)); piece(l, ballG(0.08), '#e8c050', x * (m.hw - 0.05), m.wall + 0.18, z * (m.hd - 0.05)); }
  o.add(merged(l, mat));
  const lamp = new THREE.Mesh(ballG(0.19, 10, 8), std({ color: '#ff6838', emissive: lin('#ff4010'), emissiveIntensity: 1.6 })); lamp.position.set(m.hw + 0.5, 0.75, -0.6); o.add(lamp);
  const open = {};
  for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
    const gl = [], len = (x ? m.hd : m.hw) * 2;
    for (const y of [0.2, m.wall - 0.04]) piece(gl, boxG(x ? 0.07 : len - 0.2, 0.07, x ? len - 0.2 : 0.07), '#a8382c', 0, y, 0);
    for (let i = 1; i < 5; i++) { const u = (i / 5 - 0.5) * len; piece(gl, boxG(0.05, m.wall, 0.05), '#a8382c', x ? 0 : u, m.wall / 2, x ? u : 0); }
    const leaf = merged(gl, mat); leaf.position.set(x * (m.hw - 0.05), 0, z * (m.hd - 0.05)); o.add(leaf); open[s] = 1;
    kit.anim.push(() => { open[s] += ((m.open.includes(s) ? 0.03 : 1) - open[s]) * 0.25; leaf.scale.y = open[s]; });
  }
  kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
  return o;
}

let endK = 0, seen = -9, near0 = 1, far0 = 200;
const BASE = new THREE.Vector3(), SET = new THREE.Vector3(), AT = new THREE.Vector3(), DIR = new THREE.Vector3(), SHIFT = new THREE.Vector3();
const HOME = new THREE.Vector3(1, 0.98, 1).normalize(), FAR = new THREE.Vector3(0.72, 0.3, 0.72).normalize();
let zoom = 0, lift = 0, rideK = 0;
const LOW = new THREE.Vector3(0.72, 0.36, 0.72).normalize();

export default {
  ground: WATER - 0.2, skirt: Infinity, thick: 0.24,
  dust: [0.05, 0.12, '#fff0d8'],
  floor: { main: ['#ffffff', '#f0ece4'], wall: ['#ffffff', '#ffffff'] },
  trim: { color: '#d8d0b8', roughness: 0.6 },
  mat: (name) => (SURFACE[name] || SURFACE.main)(),
  side: () => sideMat(),
  rails(rails) {
    // 町と堤は白い石の欄干、廊から絹の庭と台と亭は朱の欄干、高い所は黒瓦の白壁
    const g = new THREE.Group(), list = [], mat = std({ vertexColors: true, roughness: 0.6 });
    for (const q of rails) {
      const u = new THREE.Vector3(...q.u), c = new THREE.Vector3(...q.c), len = q.e[0] * 2, h = q.e[1] * 2, ry = -Math.atan2(u.z, u.x), tilt = Math.asin(cl(u.y, -1, 1));
      if (h > 1.2) { piece(list, boxG(len, h, 0.22), '#eae4d4', c.x, c.y, c.z, 0, ry, tilt); piece(list, boxG(len + 0.06, 0.14, 0.4), '#283238', c.x, c.y + h / 2 + 0.06, c.z, 0, ry, tilt); continue; }
      if (c.x > -33.5 && c.x < -.5 && c.z < 9.5 && c.z > -6.5) {
        const weir = c.z < 4.9 && c.x < -22, n = Math.max(1, Math.round(len / (weir ? 0.95 : 0.75)));
        for (let i = 0; i < n; i++) { const p = c.clone().addScaledVector(u, ((i + 0.5) / n - 0.5) * len);
          if (weir) piece(list, boxG(len / n - 0.07, h * (i % 2 ? 0.95 : 0.75), 0.3), i % 3 ? '#2c3c4c' : '#44586a', p.x, p.y - h * (i % 2 ? 0 : 0.1), p.z, 0, ry, tilt);
          else piece(list, cylG(0.075, 0.095, h + 0.22 + (i % 3) * 0.06, 6), i % 2 ? '#6c4a2c' : '#825c38', p.x, p.y + 0.05, p.z, (i % 3 - 1) * 0.07, ry, (i % 2) * 0.08 - 0.04);
        }
        if (!weir) piece(list, boxG(len, 0.06, 0.06), '#c4a468', c.x, c.y + h * 0.22, c.z, 0, ry, tilt);
        continue;
      }
      const red = (c.x > -9 && c.x < 28.2 && c.z > 9) || (c.x < -34 && c.x > -50) || c.x < -96;
      const n = Math.max(1, Math.round(len / (red ? 1 : 0.95))), post = red ? '#a8281c' : '#d8d0b8';
      for (let i = 0; i <= n; i++) { const p = c.clone().addScaledVector(u, (i / n - 0.5) * (len - 0.1)); piece(list, boxG(0.11, h + 0.14, 0.11), post, p.x, p.y + 0.06, p.z, 0, ry); piece(list, red ? ballG(0.075, 6, 5) : coneG(0.085, 0.16, 7), red ? '#e8c050' : '#c4bca4', p.x, p.y + h / 2 + 0.19, p.z); }
      piece(list, boxG(len, 0.08, 0.09), post, c.x, c.y + h / 2 - 0.02, c.z, 0, ry, tilt);
      if (red) { piece(list, boxG(len, 0.05, 0.05), '#a8281c', c.x, c.y - h * 0.18, c.z, 0, ry, tilt); }
      else piece(list, boxG(len, h * 0.45, 0.07), '#bcb49c', c.x, c.y - h * 0.16, c.z, 0, ry, tilt);
    }
    g.add(merged(list, mat)); return g;
  },
  mover: (m, kit) => (m.type === 'tray' ? boat(m, kit) : m.skin === 'cart' ? teaCart(m, kit) : m.skin === 'drum' ? drum(m, kit) : m.skin === 'reel' ? reel(m, kit) : null),
  check(c, i, kit) {
    // 通った場所には石灯籠がともる
    const g = new THREE.Group(), list = [], lamp = std({ color: '#f4e8d0', emissive: lin('#ff9c30'), emissiveIntensity: 0.1, roughness: 0.4 });
    for (const [x, z] of [[c.x + 0.22, c.z + 0.22], [c.x + c.w - 0.22, c.z + 0.22]]) {
      piece(list, cylG(0.1, 0.15, 0.3, 6), '#a8a490', x, c.h + 0.15, z); piece(list, coneG(0.24, 0.16, 6), '#6c7468', x, c.h + 0.62, z);
      const s = new THREE.Mesh(boxG(0.19, 0.22, 0.19), lamp); s.position.set(x, c.h + 0.42, z); g.add(s);
    }
    g.add(merged(list, std({ vertexColors: true, roughness: 0.8 })));
    kit.anim.push((t, w) => { lamp.emissiveIntensity = w.checkIndex >= i ? 2 + Math.sin(t * 4) * 0.3 : 0.1; });
    return g;
  },
  goal(G, kit) {
    // 月の形の敷物と、花びらの輪
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, list = [];
    piece(list, cylG(1.35, 1.35, 0.012, 48), '#f4ecd0', x, G.h + 0.008, z);
    piece(list, cylG(0.95, 0.95, 0.012, 40), '#e4d4a8', x - 0.18, G.h + 0.013, z - 0.18);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; piece(list, ballG(0.2, 8, 5), i % 2 ? '#e88c9c' : '#f8c8c8', x + Math.cos(a) * 1.6, G.h + 0.02, z + Math.sin(a) * 1.6, 0, -a, 0, 1.4, 0.12, 0.8); }
    g.add(merged(list, std({ vertexColors: true, roughness: 0.4, emissive: lin('#201808') })));
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); ['#3f6e8c', '#a9c4bc', '#eadfc0'].forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build,
  mood(t, w, env) {
    const dt = cl(env.dt || 0.016, 0, 0.1), b = w.ball, i = w.checkIndex, s = w.sen || { phase: 'idle' };
    const jump = !(w.t - seen >= 0 && w.t - seen < 1); seen = w.t;
    const done = w.done, k = (q) => (jump ? 1 : 1 - Math.exp(-dt * q));
    const hour = done || b.x < -99 ? 3 : i >= 4 ? 2 : i >= 2 ? 1 : 0;
    toward(HOURS[hour], k(0.6));
    U.t.value = t; U.sky.value.copy(now.sky); U.deep.value.copy(now.deep); U.haze.value.copy(now.haze); U.night.value = now.night;
    U.moon.value = b.x < -96 ? (-113 + 25.5) * D : (b.x - b.z) * D - 5;
    env.sun.color.copy(now.sun); env.sun.intensity = now.power; env.sun.position.set(-18, 22, 22);
    env.fill.color.copy(now.up); env.fill.groundColor.copy(now.down); env.fill.intensity = now.fill;
    env.rim.color.copy(now.rim); env.haze.color.copy(now.haze); env.haze.near = now.near; env.haze.far = now.far; env.bloom.strength = now.bloom;
    env.dust.material.color.copy(now.sun);

    // 始まりと堤では少し引いて地平の線を見せ、波に乗ると大きく引き、着いたら目を下げて湖と月を見せる
    const cam = env.camera, portrait = cam.aspect < 0.9;
    if (cam.position.distanceToSquared(SET) > 1e-6) { BASE.copy(cam.position); near0 = cam.near; far0 = cam.far; }
    endK = done ? Math.min(1, endK + dt / 3.5) : 0;
    let wz = 0, wl = 0;
    if (i < 0) wl = smooth(cl(1 - Math.hypot(b.x - 32, b.z - 36) / 6)), wz = wl * 0.35;
    if (s.phase === 'ride' || s.phase === 'wait') { wz = 0.42; wl = 0.5; }
    else if (s.phase === 'boom' || s.phase === 'fly') { wz = 0.5; wl = 0.9; }
    else if (i >= 3 && i < 5 && b.x < -12 && b.x > -34) { wz = 0.22; wl = 0.8; }
    zoom = jump ? wz : mix(zoom, wz, 1 - Math.exp(-dt * 1.6)); lift = jump ? wl : mix(lift, wl, 1 - Math.exp(-dt * 1.6));
    const wr = s.phase === 'ride' ? 1 : 0;
    rideK = jump ? wr : mix(rideK, wr, 1 - Math.exp(-dt * 1.2));
    const e = smooth(endK);
    if (e > 0) {
      AT.set(portrait ? -2 : -6, portrait ? 1 : 1.5, portrait ? -2 : -5).multiplyScalar(e); DIR.copy(HOME).lerp(FAR, e).normalize();
      cam.position.copy(AT).addScaledVector(DIR, mix(BASE.length(), portrait ? 66 : 44, e));
      cam.lookAt(AT); cam.near = 1; cam.far = 600; cam.updateProjectionMatrix();
      env.haze.near = mix(now.near, 50, e); env.haze.far = mix(now.far, 160, e); SET.copy(cam.position);
    } else if (zoom > 0.005 || lift > 0.005 || rideK > 0.005) {
      SHIFT.set(-4.2, 0, -4.2).multiplyScalar(lift * (1 - rideK)); SHIFT.y -= 3.8 * rideK;
      DIR.copy(BASE).normalize().lerp(LOW, rideK).normalize(); cam.position.copy(SHIFT).addScaledVector(DIR, BASE.length() * (1 + zoom)); cam.lookAt(SHIFT); cam.near = near0; cam.far = far0 + 90; cam.updateProjectionMatrix();
      env.haze.near = now.near + 30 * zoom; env.haze.far = now.far + 40 * zoom; SET.copy(cam.position);
    } else if (SET.x !== 0) {
      cam.position.copy(BASE); cam.lookAt(0, 0, 0); cam.near = near0; cam.far = far0; cam.updateProjectionMatrix(); SET.set(0, 0, 0);
    }
  },
};
