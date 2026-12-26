// 「月への階段」の見た目。赤い大地、青緑の海、銀の月
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { kiji } from 'tilkoro/kiji.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -3.5;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lin = (c) => new THREE.Color(c);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };

// 道の点と時刻（0 午後、1 夕焼け、2 薄明かり、3 月の出、4 月夜）
const ROUTE = [[2, 10, 2, 0], [10, 9, 2, 0.1], [19, 8.8, 3, 0.2], [19, 6, 12, 0.4], [19, 6, 18, 0.8], [19, 6, 25, 1], [19, 8, 32, 1.3], [21, 8, 37, 1.5], [30, 5, 37, 1.7], [45, 4, 38, 2], [58, 2, 46, 2.3], [60, 1, 58, 2.8], [63, 1, 66, 3], [58, 2, 61, 3.2], [45, 5, 48, 3.7], [40, 6, 45, 3.8], [31, 11, 49, 4]];
const STAIR = [[63, 0.81, 66], [60, 1.3, 63], [57, 2.15, 60], [54, 3.05, 57], [51, 3.95, 54], [48, 4.8, 51], [45, 5.6, 48]];
const CHANNEL = [[39.7, 5, 37.5], [45, 4.2, 38], [52, 3.2, 40.5], [57, 2.3, 45], [59.5, 1.5, 51], [60, 0.82, 57.5]];

// ───── 形をまとめて 1 回で描く
const O = new THREE.Object3D();
function bake(g, color, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix();
  const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(O.matrix), n = q.attributes.position.count, c = lin(color), a = new Float32Array(n * 3);
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return q;
}
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const sph = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
// 2 点を結ぶ棒
function rod(a, b, r, color, n = 6, r2 = r) {
  const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
  return bake(cyl(r2, r, L, n), color, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}

// ───── 岩、石、葉、草
const hash3 = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k);
  const l = (p, q, t) => p + (q - p) * t, v = (p, q, r) => hash3(i + p, j + q, k + r);
  return l(l(l(v(0, 0, 0), v(1, 0, 0), a), l(v(0, 1, 0), v(1, 1, 0), a), b), l(l(v(0, 0, 1), v(1, 0, 1), a), l(v(0, 1, 1), v(1, 1, 1), a), b), c);
}
function raw(P, C, I) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (I) g.setIndex(I); g.computeVertexNormals();
  return I ? g.toNonIndexed() : g;
}
// 砂岩の柱。硬い層は張り出し、やわらかい層はくぼむ。縦のひび、風で丸くなった頭。地層の高さは世界の y でそろう
const BAND = ['#c4522a', '#8e2e1a', '#e59a66', '#aa3a1e', '#6e2416', '#d0703a', '#f0b888'].map(lin);
const LAYER = (() => { const r = rng(17), L = []; for (let y = -8; y < 16;) { const h = 0.2 + r() * r() * 1.1; L.push({ y, h, out: (r() - 0.45) * 0.2, c: Math.floor(r() * BAND.length) }); y += h; } return L; })();
function sandstone(x, z, y0, y1, rad, seed, seg = 36, o = {}) {
  const H = y1 - y0, rows = Math.max(8, Math.min(o.rows || 48, Math.round(H * (o.dense || 4.5)))), P = [], C = [], I = [], c = new THREE.Color(), haze = o.haze ? lin(o.hazeColor || '#d9a08c') : null;
  const sq = 0.78 + hash3(seed * 97 | 0, 1, 2) * 0.4, turn = seed * 2.1;
  const cracks = Array.from({ length: 4 }, (_, i) => ({ a: seed * 3 + i * 1.57 + hash3(i, seed * 31 | 0, 5) * 1.1, w: 0.07 + hash3(i, seed * 13 | 0, 9) * 0.09, d: 0.1 + hash3(i, seed * 53 | 0, 3) * 0.2, top: 0.3 + hash3(i, seed * 71 | 0, 7) * 0.9 }));
  for (let j = 0; j <= rows; j++) {
    const t = j / rows, y = y0 + t * H;
    const dome = o.block ? (t > 0.95 ? 0.82 : 1) : t > 0.82 ? Math.sqrt(Math.max(0.05, 1 - Math.pow((t - 0.82) / 0.19, 2))) : 1;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const wy = y + (noise3(ca * 1.3 + seed, y * 0.25, sa * 1.3) - 0.5) * 0.5;
      let L = LAYER[0]; for (const l of LAYER) { if (l.y > wy) break; L = l; }
      const f = clamp((wy - L.y) / L.h), lip = Math.pow(Math.sin(Math.PI * clamp(f * 0.92 + 0.04)), 0.35);
      let crack = 0; for (const q of cracks) { const da = Math.atan2(Math.sin(a - q.a - (noise3(y * 0.8, q.a, seed) - 0.5) * 0.7), Math.cos(a - q.a - (noise3(y * 0.8, q.a, seed) - 0.5) * 0.7)); if (t > 1 - q.top) crack = Math.max(crack, q.d * Math.max(0, 1 - Math.abs(da) / q.w)); }
      const big = (noise3(ca * 1.4 + seed * 3, y * 0.33, sa * 1.4) - 0.5) * (o.lump || 1), small = noise3(ca * rad * 3 + seed, y * 2.6, sa * rad * 3) - 0.5;
      const k = rad * dome * (1.1 - 0.2 * t + 0.1 * Math.max(0, 0.16 - t) / 0.16 + big * 0.55 + small * 0.12 + (L.out * lip - 0.05) - crack);
      // 塊の岩は、五角形の面取りと欠け
      let kk = k; if (o.block) { const n = 5 + (seed * 7 | 0) % 2, w = TAU / n; kk *= Math.cos(w / 2) / Math.cos(((a % w) + w) % w - w / 2) * 1.08; kk *= 1 - 0.26 * clamp((noise3(ca * 2.2 + seed, y * 1.15, sa * 2.2) - 0.56) * 6); }
      const ex = ca * kk, ez = sa * kk * sq;
      P.push(x + ex * Math.cos(turn) - ez * Math.sin(turn), y - crack * 0.15, z + ex * Math.sin(turn) + ez * Math.cos(turn));
      c.copy(BAND[L.c]).lerp(BAND[(L.c + 1) % BAND.length], noise3(ca * 2, y * 1.7, sa * 2 + seed) * 0.5);
      c.multiplyScalar((0.72 + 0.34 * lip) * (0.88 + 0.26 * noise3(ca * rad * 2, y * 0.9 + seed, sa * rad * 2)) * (1 - crack * 2.2));
      // 上から流れた黒い水あと
      c.multiplyScalar(1 - 0.3 * clamp((noise3(ca * rad * 4 + 11, y * 0.12, sa * rad * 4) - 0.56) * 5) * t);
      if (t > 0.9) c.lerp(BAND[2], (t - 0.9) * 4);
      if (haze) c.lerp(haze, o.haze * (0.7 + 0.6 * (1 - t)));
      C.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  const top = P.length / 3; P.push(x, y1 + rad * 0.06, z); c.copy(BAND[2]); if (haze) c.lerp(haze, o.haze); C.push(c.r, c.g, c.b);
  for (let i = 0; i < seg; i++) I.push(rows * seg + i, top, rows * seg + (i + 1) % seg);
  return raw(P, C, I);
}
// 風で角の取れた石。細かさ 1 で 80 面、2 で 320 面
const BASE = [0, 1, 2, 3].map((d) => { const g = new THREE.IcosahedronGeometry(1, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g); });
let stoneSeed = 0;
function stone(rad, color, p, r = [0, 0, 0], s = 1, detail = 1, rough = 0.5) {
  const g = BASE[detail].clone(), v = g.attributes.position, q = new THREE.Vector3(), k = (stoneSeed += 7.31);
  for (let i = 0; i < v.count; i++) {
    q.fromBufferAttribute(v, i);
    const m = 1 + (noise3(q.x * 1.6 + k, q.y * 1.6, q.z * 1.6) - 0.5) * rough * 1.5 + (noise3(q.x * 4 + k, q.y * 4, q.z * 4) - 0.5) * rough * 0.4;
    q.multiplyScalar(rad * m); if (q.y < -rad * 0.55) q.y = -rad * 0.55; v.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  return bake(g, color, p, r, s);
}
const boulder = (rad, color, p, r, s = 1, detail = 2) => stone(rad, color, p, r, s, detail, 0.45);
// 葉の束。外を向いた細い葉をたくさん並べる
function leaves(out, [x, y, z], [rx, ry, rz], n, len, cols, r) {
  const P = [], C = [], c = new THREE.Color(), dir = V3(), side = V3(), along = V3(), up = V3();
  for (let i = 0; i < n; i++) {
    const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + r(), w = Math.sqrt(1 - u * u), q = 0.55 + 0.5 * Math.pow(r(), 0.5);
    dir.set(Math.cos(a) * w, u, Math.sin(a) * w);
    const px = x + dir.x * rx * q, py = y + dir.y * ry * q, pz = z + dir.z * rz * q;
    along.set(r() - 0.5, r() * 0.5 - 0.45, r() - 0.5).addScaledVector(dir, 0.7).normalize(); side.crossVectors(along, dir).normalize(); up.crossVectors(side, along);
    const L = len * (0.7 + r() * 0.6), W = L * 0.3, at = (l, s, h) => [px + along.x * l + side.x * s + up.x * h, py + along.y * l + side.y * s + up.y * h, pz + along.z * l + side.z * s + up.z * h];
    const A = at(-L * 0.3, 0, 0), B = at(L * 0.15, W, 0.05 * L), T = at(L * 0.75, 0, 0), D = at(L * 0.15, -W, 0.05 * L);
    c.set(cols[Math.floor(r() * cols.length)]).multiplyScalar((0.62 + 0.28 * (dir.y + 1)) * (0.6 + 0.45 * q));
    const tip = c.clone().multiplyScalar(1.25);
    P.push(...A, ...B, ...T, ...A, ...T, ...D);
    for (const k of [c, c, tip, c, tip, c]) C.push(k.r, k.g, k.b);
  }
  const g = raw(P, C), nm = g.attributes.normal, ps = g.attributes.position;
  // 陰影は束の丸みに沿わせる
  for (let i = 0; i < nm.count; i++) { dir.set((ps.getX(i) - x) / rx, (ps.getY(i) - y) / ry + 0.35, (ps.getZ(i) - z) / rz).normalize(); up.fromBufferAttribute(nm, i).addScaledVector(dir, 1.6).normalize(); nm.setXYZ(i, up.x, up.y, up.z); }
  out.push(g);
}
// 草むら。根もとが暗く、先が明るい刃
function tuft(out, [x, y, z], R, H, n, cols, r) {
  const P = [], C = [], base = new THREE.Color(), tip = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, q = Math.sqrt((i + 0.5) / n), bx_ = x + Math.cos(a) * R * q * 0.55, bz = z + Math.sin(a) * R * q * 0.55, lean = R * (0.4 + q * 0.9), h = H * (1.15 - q * 0.6) * (0.7 + r() * 0.6), w = H * 0.07;
    P.push(bx_ - Math.sin(a) * w, y, bz + Math.cos(a) * w, bx_ + Math.sin(a) * w, y, bz - Math.cos(a) * w, bx_ + Math.cos(a) * lean, y + h, bz + Math.sin(a) * lean);
    tip.set(cols[i % cols.length]); base.copy(tip).multiplyScalar(0.45);
    C.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b);
  }
  const g = raw(P, C), nm = g.attributes.normal;
  for (let i = 0; i < nm.count; i++) nm.setXYZ(i, 0.2, 0.96, 0.2);
  out.push(g);
}

let M = null;
const std = (o) => new THREE.MeshStandardMaterial(o);
// 地層の帯。世界の高さで決めるので、どの面でも角でつながる。帯の太さはまちまち
const STRATA = `uniform float farHaze;varying vec3 vSW,vSN;
float sh1(float p){return fract(sin(p*91.7+3.1)*43758.5453);}
float sh2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh2(i),sh2(i+vec2(1,0)),f.x),mix(sh2(i+vec2(0,1)),sh2(i+1.),f.x),f.y);}
vec3 lin_(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
vec3 strata(vec3 w,vec3 nr){
 float t=w.x+w.z;
 float y=w.y+(sn(w.xz*.21)-.5)*.8+(sn(w.xz*1.3)-.5)*.14;
 // 縦の節理で区切った塊。塊ごとに層がずれ、色がわずかに違う
 float bt=t*.6+1.3*sn(vec2(t*.45,y*.55))+.25*sn(vec2(y*2.6,t));
 float bi=floor(bt),bf=fract(bt);y+=(sh1(bi)-.5)*.55;
 float u=y*1.15+1.7*sn(vec2(y*.6,3.))+.7*sn(vec2(y*1.9,9.));
 float i=floor(u),f=fract(u),k=sh1(i);
 vec3 c=k<.2?lin_(232.,198.,150.):k<.46?lin_(204.,128.,62.):k<.78?lin_(170.,66.,40.):lin_(132.,70.,88.);
 float u2=y*4.3+2.5*sn(vec2(y*1.3,t*.15));
 float k2=sh1(floor(u2)+41.);
 c=mix(c,k2<.5?lin_(184.,88.,48.):lin_(226.,164.,100.),.18+.4*step(.72,sh1(floor(u2)+7.)));
 // 帯の中の細い層とむら
 c*=.82+.36*sn(vec2(y*8.,t*.35+i*7.));
 c*=.9+.2*sn(vec2(t*3.,y*3.))+.08*sn(vec2(t*13.,y*13.));
 c*=1.-.45*smoothstep(.11,0.,f);
 c+=lin_(250.,220.,170.)*.16*smoothstep(.8,.97,f);
 // 縦の割れ目。層をまたいで途切れる
 float cr=abs(sn(vec2(t*1.5+sn(vec2(y*1.3,t))*.6,y*.22))-.5);
 c*=1.-.5*smoothstep(.035,0.,cr)*smoothstep(.3,.6,sn(vec2(t*.5,y*.7)));
 c*=.86+.28*sh1(bi+19.);
 c*=1.-.45*smoothstep(.08,0.,bf)*smoothstep(.25,.5,sn(vec2(bi*3.,y*.8)));
 c+=lin_(255.,214.,160.)*.1*smoothstep(.9,.99,bf);
 c*=.82+.36*sn(vec2(t*2.3,y*.3));
 // 上の面は白っぽい砂
 vec3 sand=lin_(244.,218.,176.)*(.85+.2*sn(w.xz*2.)+.15*sn(w.xz*11.));
 c=mix(c,sand,smoothstep(.45,.75,nr.y+(sn(w.xz*3.)-.5)*.3));
 // 日の当たらない側は青紫へ
 float lit=smoothstep(-.25,.45,dot(nr,normalize(vec3(-.36,.89,.28))));
 c=mix(c*vec3(.55,.47,.95)+vec3(.012,.006,.04),c*1.08,lit);
 float far_=smoothstep(34.,66.,length(w.xz-vec2(22.,20.)))*farHaze;
 return mix(c,lin_(186.,156.,184.),far_*.72);
}
`;
function banded(mat, farHaze = 1) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, rn) => {
    prev.call(mat, sh, rn);
    sh.uniforms.farHaze = { value: farHaze };
    sh.vertexShader = 'varying vec3 vSW,vSN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSW=(modelMatrix*vec4(position,1.)).xyz;vSN=mat3(modelMatrix)*normal;');
    sh.fragmentShader = STRATA + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=diffuse*strata(vSW,normalize(vSN)*(gl_FrontFacing?1.:-1.));');
  };
  mat.customProgramCacheKey = () => 'kiji-strata';
  return mat;
}

// 夜は赤みを抜いて、月に照らされた砂の青白さにする
const moonU = { value: 0 }, finU = { value: 0 };
const finSails = []; // 締めで夜の青に沈める帆
function moonlit(mat, k = 1) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey.call(mat);
  mat.onBeforeCompile = (sh, rn) => {
    prev.call(mat, sh, rn);
    sh.uniforms.moonlit = moonU;
    // 光の色が暖かい場面もあるので、光を当てたあとで色を寄せる
    sh.fragmentShader = 'uniform float moonlit;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,dot(gl_FragColor.rgb,vec3(.3,.55,.15))*vec3(1.4,1.62,2.4)+vec3(.035,.045,.09),moonlit*' + k.toFixed(2) + ');');
  };
  mat.customProgramCacheKey = () => key + '|moon' + k;
  return mat;
}

function materials() {
  if (M) return M;
  const tile = (base, draw) => canvasTex(512, (g, S) => { g.fillStyle = base; g.fillRect(0, 0, S, S); draw(g, S, rng(7)); });
  const dots = (g, S, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * S, r() * S, a + r() * b, a * 0.7 + r() * b * 0.6, r() * 3, 0, TAU); g.fill(); } };
  const lines = (g, S, r, n, col, w, amp) => { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < n; i++) { const y = (i + 0.5) * S / n; g.beginPath(); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x / S * TAU * 3 + i * 1.7) * amp); g.stroke(); } };
  const earth = tile('#ecc79c', (g, S, r) => { dots(g, S, r, 90, ['rgba(186,96,58,.24)', 'rgba(255,232,196,.45)'], 8, 26); dots(g, S, r, 500, ['#b0623e', '#fde2bc', '#c8784c'], 1.5, 3.5); g.strokeStyle = 'rgba(90,26,14,.45)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 70, y += (r() - 0.5) * 70); g.stroke(); } });
  const sand = tile('#e9bd8a', (g, S, r) => { lines(g, S, r, 14, 'rgba(170,100,60,.3)', 7, 9); dots(g, S, r, 500, ['#fbe2b8', '#c98a5c', '#fff3dc'], 1.2, 2.5); dots(g, S, r, 30, ['#f6e8d8', '#e0a890'], 4, 4); });
  const shelf = tile('#d89e70', (g, S, r) => { lines(g, S, r, 9, 'rgba(110,48,40,.32)', 5, 14); dots(g, S, r, 120, ['rgba(230,140,90,.35)', 'rgba(70,22,14,.35)'], 6, 18); });
  const deck = tile('#b98550', (g, S, r) => {
    const w = S / 5;
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#c8955c', '#a8743c', '#bd8a50', '#b07e46', '#c29058'][i]; g.fillRect(i * w, 0, w, S);
      for (let k = 0; k < 26; k++) { const x = i * w + 6 + r() * (w - 12), y = r() * S, L = 60 + r() * 220, b = (r() - 0.5) * 9; g.strokeStyle = r() < 0.7 ? 'rgba(92,48,20,.35)' : 'rgba(255,218,160,.3)'; g.lineWidth = 1 + r() * 2.4; for (const o of [0, -S]) { g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + b, y + o + L / 2, x, y + o + L); g.stroke(); } }
      g.fillStyle = '#46260f'; g.fillRect(i * w, 0, 4, S); g.fillStyle = 'rgba(255,222,170,.4)'; g.fillRect(i * w + 4, 0, 3, S);
      const y = (i * 211 + 40) % S; if (i % 2) { g.fillStyle = 'rgba(70,38,15,.6)'; g.fillRect(i * w, y, w, 2); }
      for (const dx of [14, w - 14]) for (const dy of [-10, 13]) { g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(i * w + dx, y + dy, 3.5, 0, TAU); g.fill(); }
    }
  });
  const mud = tile('#5f8a96', (g, S, r) => { lines(g, S, r, 18, 'rgba(190,225,225,.4)', 6, 8); lines(g, S, r, 9, 'rgba(20,40,52,.4)', 9, 14); dots(g, S, r, 120, ['#8fb8bc', '#2e4852'], 2, 4); });
  // 月の土。細かい砂と淡いむら
  const moon = canvasTex(512, (g, S) => {
    const r = rng(31); g.fillStyle = '#c4c7d4'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) { const x = 90 + r() * (S - 180), y = 90 + r() * (S - 180), q = 30 + r() * 60, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, i % 2 ? 'rgba(104,112,146,.16)' : 'rgba(240,236,228,.2)'); k.addColorStop(1, i % 2 ? 'rgba(104,112,146,0)' : 'rgba(240,236,228,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(66,70,100,.34)' : 'rgba(255,255,255,.46)'; const q = 0.7 + r() * r() * 2.6; g.fillRect(r() * S, r() * S, q, q); }
    for (let i = 0; i < 130; i++) { const x = r() * S, y = r() * S, q = 1 + r() * r() * 3.4; g.fillStyle = 'rgba(52,56,92,.42)'; g.beginPath(); g.ellipse(x + q * 1.6, y + q * 0.9, q * 2.2, q * 0.6, 0.5, 0, TAU); g.fill(); g.fillStyle = '#e8e8ec'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }
  });
  // 崖の地層。層の境目は波打ち、粒と細い割れ目が入る。横はつながる
  const strata = tile('#8e3420', (g, S, r) => {
    const cols = ['#b04a24', '#7e2c1a', '#c86432', '#6a2218', '#da8448', '#9a3a1e'];
    const wave = (y, k) => (x) => y + Math.sin(x / S * TAU * 2 + k) * 7 + Math.sin(x / S * TAU * 5 + k * 3) * 3;
    for (let y = -20, i = 0; y < S + 20; i++) {
      const h = 16 + r() * r() * 70, f = wave(y, i * 1.7);
      g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.moveTo(0, f(0)); for (let x = 0; x <= S; x += 8) g.lineTo(x, f(x)); g.lineTo(S, S + 40); g.lineTo(0, S + 40); g.fill();
      g.strokeStyle = 'rgba(46,8,6,.45)'; g.lineWidth = 3 + r() * 3; g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, f(x)); g.stroke();
      g.strokeStyle = 'rgba(255,196,140,.3)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, f(x) + 5); g.stroke();
      y += h;
    }
    for (let i = 0; i < 70; i++) { const x = r() * S, w = 5 + r() * 22, y = r() * S, h = 80 + r() * 260; for (const dy of [0, -S]) { const k = g.createLinearGradient(x, 0, x + w, 0), c = i % 3 ? '46,8,6' : '255,176,120'; k.addColorStop(0, `rgba(${c},0)`); k.addColorStop(0.35, `rgba(${c},${i % 3 ? 0.34 : 0.2})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.beginPath(); g.ellipse(x + w / 2, y + dy + h / 2, w / 2, h / 2, 0, 0, TAU); g.fill(); } }
    dots(g, S, r, 2600, ['rgba(60,12,8,.28)', 'rgba(255,190,130,.22)'], 1, 3);
    dots(g, S, r, 60, ['rgba(50,10,8,.16)', 'rgba(230,130,80,.18)'], 14, 40);
    for (let i = 0; i < 16; i++) { let x = r() * S, y = r() * S; const n = 3 + r() * 6; g.strokeStyle = 'rgba(40,6,4,.55)'; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) g.lineTo(x += (r() - 0.5) * 14, y += 10 + r() * 12); g.stroke(); }
  });
  const floor = (map, o) => std({ map, vertexColors: true, roughness: 0.85, ...o });
  M = {
    main: floor(earth), bed: floor(sand), wall: floor(shelf), table: floor(deck, { roughness: 0.55 }),
    petal: floor(mud, { metalness: 0.55, roughness: 0.14, emissive: lin('#000') }), cloud: floor(moon, { roughness: 0.92, emissive: lin('#2c3048'), emissiveMap: moon }),
    sides: {
      main: std({ map: strata, roughness: 0.9, side: THREE.DoubleSide }), table: std({ color: '#6b3a20', map: deck, roughness: 0.6, side: THREE.DoubleSide }),
      cloud: std({ color: '#8f93a6', map: moon, roughness: 0.8, side: THREE.DoubleSide, emissive: lin('#20222e') }), petal: std({ color: '#24424c', roughness: 0.5, side: THREE.DoubleSide }),
    },
    flat: std({ vertexColors: true, roughness: 0.82, flatShading: true }),
    soft: std({ vertexColors: true, roughness: 0.6 }), hull: std({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }),
    gloss: std({ vertexColors: true, roughness: 0.18, metalness: 0.35 }),
    lamp: std({ color: '#fff2cc', emissive: lin('#ffb347'), emissiveIntensity: 1.6 }),
    moonball: std({ map: moon, vertexColors: true, roughness: 0.92, emissive: lin('#242a44'), emissiveMap: moon }),
    moonrock: kiji.on(std({ vertexColors: true, roughness: 0.9, emissive: lin('#1c2038') }), 'stone', { scale: 1.3, tone: 0.5, bump: 1.2, wear: 0, dirt: '#565a78' }),
    // 岩と木は、色むらと細かい凹凸のある生地
    rock: kiji.on(std({ vertexColors: true, roughness: 0.88 }), 'stone', { scale: 0.55, tone: 0.55, bump: 1.3, dirt: '#5a2416' }),
    wood: kiji.on(std({ vertexColors: true, roughness: 0.62 }), 'wood', { scale: 0.9, tone: 0.7, bump: 0.9 }),
    leaf: std({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, emissive: lin('#0a1408') }),
  };
  M.cliff = M.rock.clone(); M.cliff.onBeforeCompile = M.rock.onBeforeCompile; banded(M.cliff);
  kiji.on(M.sides.main, 'stone', { scale: 0.5, tone: 0.4, bump: 1.4, wear: 0, dirt: '#4a1a10' }); banded(M.sides.main);
  kiji.on(M.table, 'wood', { scale: 0.45, tone: 0.55, bump: 0.8, wear: 0 });
  kiji.on(M.main, 'stone', { scale: 0.35, tone: 0.2, bump: 0.7, wear: 0, dirt: '#8a3418' });
  kiji.on(M.wall, 'stone', { scale: 0.4, tone: 0.35, bump: 1, wear: 0, dirt: '#4a1a10' });
  for (const x of [M.main, M.bed, M.wall, M.rock, M.flat]) moonlit(x);
  for (const x of [M.cliff, M.sides.main]) moonlit(x, 0.5);
  return M;
}

const additive = (color, opacity, o) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o });
const fx = (m) => { m.userData.fx = true; return m; };
const mesh = (list, mat, cast = true) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const disc = canvasTex.bind(null, 128, (g, S) => { const q = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.5, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); });
let soft = null;
const glow = (w, d, color, opacity) => { soft ||= disc(); return fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), additive(color, opacity, { map: soft }))); };

// 引き潮の濡れた砂。地面と干潟の台で同じ式を使い、境目をなくす
const MUD = `uniform float time,rise,silver,mirror;uniform vec3 top,hor,land,sea;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
// x 近い点まで、y 次に近い点まで、z その升の乱数
vec3 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float k=h(i+g);vec2 o=g+vec2(k,fract(k*57.31))*.8+.1-f;float d=dot(o,o);if(d<a){b=a;a=d;id=fract(k*91.7);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
// 月の映りの粒。sc の升目ごとに、位置も長さもまちまちな横長の光を 1 つ
float dash(vec2 p,vec2 sc,float dense,float t){
 vec2 g=p*sc;g.x+=h(vec2(floor(g.y),3.))*7.;vec2 i=floor(g),f=fract(g)-.5;
 float k=h(i),k2=fract(k*61.7),k3=fract(k*173.3);
 f-=vec2((k2-.5)*.35,(k3-.5)*.4);f.y+=.09*sin(f.x*7.+k*30.+t*1.3);
 float L=.2+.32*k2,d=length(vec2(max(abs(f.x)-L,0.)*1.6,f.y*1.9));
 float on=step(1.-dense,k3)*(.72+.28*sin(t*(.9+k2)+k*40.));
 return on*(smoothstep(.28,.1,d)+.3*smoothstep(.6,.1,d));
}
// a 道の中心からの横のずれ、d 手前向きの距離、near 画面の手前ほど 1、reach のびた長さ
vec3 moonRoad(float a,float d,float near,float pool,float ridge){
 float grow=clamp(rise*13.-floor(near*11.),0.,1.);
 float wid=mix(.5,3.1,near*near*.5+near*.5);
 float wob=(n(vec2(d*.8,time*.22))-.5)*wid*.55+(n(vec2(d*3.3,time*.5))-.5)*.3;
 float x=(a+wob)/wid,env=exp(-x*x*1.5);
 float step_=.62+.38*smoothstep(-.4,.6,sin(d*2.55));
 float fine=dash(vec2(a,d),vec2(3.4,9.),.9*env+.02,time);
 float mid=dash(vec2(a+5.,d),vec2(1.6,4.6),.95*env,time*.8);
 float big=dash(vec2(a+11.,d),vec2(.8,2.7),.85*env*smoothstep(.25,.8,near),time*.6);
 float g=fine*mix(1.,.55,near)+mid*smoothstep(.05,.5,near)*.95+big*smoothstep(.3,.85,near);
 // 遠くは細い一本につながる
 float thread=exp(-x*x*7.)*smoothstep(.55,.05,near)*(.45+.55*n(vec2(a*2.,d*7.-time*.6)));
 float wet=.7+.55*pool+.25*ridge;
 float glow=exp(-x*x*.55)*(.13+.14*pool);
 float tw=dash(vec2(a,d),vec2(6.,13.),.06,time*2.2)*exp(-x*x*.35);
 return vec3(min(1.3,(g*step_*wet+thread*.9))*grow,glow*grow,tw*grow);
}
vec3 mudf(vec2 w,float near){
 float a=(w.x-w.y+3.)*.7071,d=(w.x+w.y)*.7071;
 // 岸(干潟の台と陸)からの遠さで深さを決める
 vec2 e=w+vec2(n(w*.23),n(w*.23+5.))*3.-1.5;
 float far_=min(length(max(abs(e-vec2(60.,63.))-6.,0.)),max(min(e.x+e.y-37.,e.x-e.y+15.),0.));
 float shallow=exp(-far_*.2);
 vec3 deep=mix(vec3(.006,.013,.055),top*.45,.4),reef=mix(vec3(.022,.12,.2),sea*.3,.3);
 vec3 c=mix(deep,reef,shallow*(.85+.15*n(w*.6)));
 // 波。横に長い二つの重なりの、山で空を、谷で水の底を映す
 float q=n(vec2(a*.55,d*1.7-time*.35))*.65+n(vec2(a*1.3+7.,d*4.1+time*.5))*.35;
 float q2=n(vec2(a*2.1,d*7.5-time*.9));
 vec3 sky=mix(top,hor,.4);
 c=mix(c,sky*.7+c*.3,smoothstep(.45,.85,q)*.5);
 c*=1.-.3*smoothstep(.55,.2,q);
 c+=sky*.2*smoothstep(.62,.9,q2)*smoothstep(.4,.7,q);
 // 浅瀬は、底の明るい網目がかすかにゆれる
 float net=1.-abs(n(w*vec2(1.6,2.3)+vec2(time*.12,n(w*.9)*1.5))*2.-1.);
 c+=vec3(.012,.05,.065)*smoothstep(.86,1.,net)*shallow*shallow*n(w*.45+9.)*1.6;
 vec3 moonC=mix(vec3(1.,.42,.12),vec3(.72,.82,1.),silver);
 vec3 road=moonRoad(a,d,near,smoothstep(.45,.8,q),smoothstep(.55,.8,q2));
 c+=moonC*.09*clamp(road.y*1.6,0.,1.)*(.4+q);
 c=mix(c,mix(moonC,vec3(1.,.93,.78),clamp(road.x-.55,0.,.6))*1.1,clamp(road.x,0.,1.)*.9);
 c+=mix(moonC,vec3(1.),.5)*road.z*.3;
 return c;
}`;
// ───── 地面と空。画面の上のほうは水平線の向こうの空になる
const uni = () => ({ time: { value: 0 }, aspect: { value: 1.6 }, top: { value: lin('#5f9fd8') }, hor: { value: lin('#f7d9a8') }, land: { value: lin('#c4532a') }, sea: { value: lin('#1fb8a8') }, night: { value: 0 }, rise: { value: 0 }, silver: { value: 0 }, moonOn: { value: 0 }, mirror: { value: 0 }, shift: { value: 0 } });
let U = uni(), phase = 0, moonParts = [];
function ground() {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, at: { value: new THREE.Vector2() } },
    vertexShader: 'uniform vec2 at;varying vec2 w;varying vec4 c;void main(){w=position.xz+at;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);c=gl_Position;}',
    fragmentShader: MUD + `uniform float aspect,night,moonOn,shift;varying vec2 w;varying vec4 c;
void main(){
 vec2 s=c.xy/c.w;float x=s.x*aspect,y=s.y,hz=.5;
 float my=mix(.3,.71,rise),mx=0.;vec3 moonC=mix(vec3(1.,.3,.08),vec3(.72,.82,1.),silver);
 vec3 col;
 if(y>hz){
  float k=(y-hz)/(1.-hz);col=mix(hor,top,pow(clamp(k,0.,1.),.65));
  float cl=smoothstep(.55,.85,n(vec2(x*2.2+time*.01+shift,y*22.)))*(1.-night*.75);col=mix(col,hor*1.35+vec3(.06,0.,.02),cl*.6*smoothstep(0.,.3,k));
  vec2 g=vec2(x,y)*78.;vec2 gi=floor(g);float sk=h(gi+7.);
  float st=step(.972,h(gi))*smoothstep(.2,.04,length(fract(g)-.5))*(.12+1.1*sk*sk*sk)*(1.-.82*smoothstep(.42,.72,c.y/c.w));
  col+=vec3(.8,.87,1.)*(st*night*(.75+.25*sin(time*2.+sk*40.)))*smoothstep(0.,.4,k);
  float d=length(vec2(x-mx,y-my))/.29;
  col+=moonC*moonOn*.42*exp(-max(d-1.,0.)*2.6);
  float ridge=hz+.012+.045*n(vec2(x*5.+shift*9.,3.))*smoothstep(.12,.5,abs(x))+.022*step(.55,n(vec2(x*9.+shift*16.,8.)))*smoothstep(.2,.6,abs(x));
  ridge+=.002*(n(vec2(x*30.+shift*9.,1.))-.5);
  col=mix(col,mix(land*.45,hor,.55+.25*smoothstep(ridge,hz,y)),smoothstep(ridge+.006,ridge-.006,y)*.8);
 }else{
  float d=hz-y;
  vec2 q=w+vec2(n(w*.13),n(w*.13+9.))*4.-2.;
  float coast=min(q.x+q.y-37.,q.x-q.y+15.);
  float dry=1.-night*.75;
  // 赤い大地。色むら、風のつくった砂の波、ひび割れた土の板、小石と低い草
  vec2 ww=w+vec2(n(w*.35),n(w*.35+5.))*1.6;
  float patch1=n(ww*.11),patch2=n(ww*.31+7.);
  vec3 lc=land*(.82+.28*patch2+.12*n(w*3.1));
  lc=mix(lc,land*vec3(1.35,1.5,1.25)+vec3(.05,.035,.012)*dry,smoothstep(.48,.72,patch1));
  lc=mix(lc,land*vec3(.6,.45,.55),smoothstep(.55,.82,n(ww*.19+4.)));
  float ph=dot(ww,vec2(.84,.55))*4.2+n(ww*.6)*5.;
  float rip=smoothstep(.45,.62,patch1);
  lc*=1.+rip*(.3*smoothstep(.35,1.,sin(ph))-.26*smoothstep(.3,1.,sin(ph+1.5)));
  vec3 vc=vor(ww*.85);
  float plate=smoothstep(.56,.4,patch1)*smoothstep(.3,.55,n(ww*.23+2.));
  lc*=1.+plate*((vc.z-.5)*.34-.55*smoothstep(.1,.015,vc.y-vc.x));
  lc+=hor*.06*dry*plate*smoothstep(.1,.2,vc.y-vc.x)*smoothstep(.26,.12,vc.y-vc.x);
  vec3 pv=vor(w*2.6+3.);
  float peb=step(.86,pv.z)*smoothstep(.34,.22,pv.x);
  vec3 ps=vor(w*2.6+3.+vec2(-.22,.3));
  lc*=1.-.42*step(.86,ps.z)*smoothstep(.42,.2,ps.x)*(1.-peb);
  lc=mix(lc,mix(land*1.5+vec3(.07,.035,.02)*dry,land*.55,fract(pv.z*13.))*(1.25-pv.x*1.4),peb);
  float creek=abs(w.y-w.x*.35-1.+sin(w.x*.23)*3.5+n(w*.3)*2.);
  lc=mix(lc,vec3(.74,.45,.24)*dry*(.86+.2*n(w*2.+1.)+.14*sin(creek*9.+n(w)*4.)),smoothstep(1.5,.7,creek));
  lc*=1.-.42*smoothstep(.4,.0,abs(creek-1.65));
  lc*=1.+.16*dry*(1.-night);lc+=hor*.025*dry;
  float gr=.6*smoothstep(.74,.9,n(w*.27+11.))*smoothstep(.55,.2,vor(w*1.7).x)*smoothstep(1.6,2.4,creek);
  lc=mix(lc,vec3(.34,.27,.07)*(1.-night*.7)*(.7+.9*n(w*9.)),gr*.9);
  vec2 sp=vec2(w.x-w.y,w.x+w.y)*.7071;
  float wv=dash(sp,vec2(1.3,3.4),.3,time)+.7*dash(sp+17.,vec2(2.8,7.),.22,time*1.4);
  vec3 sc=sea*(.8+.3*n(w*.12+time*.03))+vec3(.18,.3,.3)*wv*(.2+1.*smoothstep(.35,.7,n(w*.25+time*.08)))*(1.-night*.6);
  sc=mix(sc,sc*vec3(.45,.55,.8),smoothstep(5.,40.,coast));
  col=mix(sc,lc,smoothstep(.6,-.6,coast));
  col=mix(col,vec3(.9,.86,.78)*(1.-night*.6),smoothstep(1.3,.2,abs(coast-.4+sin(time*.9+w.x*.6)*.5))*.8*(1.-mirror));
  col=mix(col,mudf(w,clamp((hz-y)/1.4,0.,1.)),max(smoothstep(84.,100.,q.x+q.y),mirror));
  col=mix(col,hor,smoothstep(.3,0.,d)*.75);
  float wd=.035+d*.16,xx=(x-mx+(n(vec2(y*30.,time*.4))-.5)*wd*.7)/wd;
  vec2 gp=vec2((x-mx)/(.3+d),log(d+.03)*3.2);
  float gl=dash(gp,vec2(14.,9.),.85*exp(-xx*xx),time)+dash(gp+7.,vec2(7.,5.),.7*exp(-xx*xx),time*.7);
  float th=exp(-xx*xx*3.)*(.55+.45*n(vec2(x*40.,y*120.-time)))*smoothstep(.2,.02,d);
  float fade=smoothstep(.42,.08,d)*rise*moonOn*smoothstep(0.,.3,rise*1.3-d*2.);
  col=mix(col,moonC*1.22,clamp((gl+th*.85)*fade,0.,1.));
  col+=moonC*.1*exp(-xx*xx*.4)*fade;
 }
 col=mix(col,mix(hor,land*.45,.25),.9*exp(-pow((y-hz)/(y>hz?.022:.06),2.)));
 gl_FragColor=vec4(col,1.);
}`,
  });
  return m;
}

// 画面の正面に昇る大きな月。カメラから少し奥の深さに置くので、近い段は月の前を通り、遠い崖は月に隠れる
function moonDisc() {
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { aspect: U.aspect, rise: U.rise, silver: U.silver, on: U.moonOn }, transparent: true, depthWrite: false,
    vertexShader: 'uniform float aspect,rise;varying vec2 p;void main(){p=position.xy;vec2 c=vec2(0.,mix(.3,.71,rise));vec4 z=projectionMatrix*vec4(0.,0.,-(length(cameraPosition)+16.),1.);gl_Position=vec4(c+position.xy*vec2(.29/aspect,.29),z.z/z.w,1.);}',
    fragmentShader: `uniform float rise,silver,on;varying vec2 p;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
 float d=length(p),y=mix(.3,.71,rise)+p.y*.29;
 if(d>1.||y<.5||on<=0.)discard;
 vec3 c=mix(vec3(1.,.33,.08),vec3(.76,.85,1.),silver);
 vec2 q=p*1.0/(1.05+.35*(1.-d*d));
 float m=n(q*3.3+4.)*.55+n(q*7.)*.3+n(q*17.)*.15;
 c*=1.16-.46*smoothstep(.46,.66,m)+.16*(n(q*31.)-.5);
 vec2 L=vec2(-.64,.77);
 for(int o=0;o<3;o++){float sc=o==0?3.2:o==1?7.:15.;vec2 g=q*sc+float(o)*17.,i=floor(g),f=fract(g)-.5;float k=h(i);
  vec2 e=f-(vec2(fract(k*31.),fract(k*57.))-.5)*.45;float r_=.1+.22*fract(k*91.),l=length(e)/r_;
  if(k>.45&&l<1.5){float side=dot(e/(length(e)+1e-4),L);
   float bowl=smoothstep(1.,.8,l),lip=smoothstep(.34,.0,abs(l-1.08));
   c*=1.+bowl*(-.12-.3*side*smoothstep(.2,.9,l))+lip*(.14+.3*side);}}
 vec2 ty=q-vec2(.2,-.52);float an=atan(ty.y,ty.x),rl=length(ty);
 c+=vec3(.16)*smoothstep(.55,.95,n(vec2(an*7.,2.)))*smoothstep(.75,.08,rl)+vec3(.3)*smoothstep(.09,.04,rl);
 c*=1.-.36*pow(d,4.);
 c=mix(c,c*vec3(1.1,.8,.7),smoothstep(.62,.5,y)*(1.-silver));
 gl_FragColor=vec4(c,on*smoothstep(1.,.97,d)*smoothstep(.5,.6,y));
}`,
  }));
  q.frustumCulled = false; q.renderOrder = 1; return fx(q);
}
// ───── 水路と光の段
const clockU = { value: 0 }, stairU = { value: -1 }, nightU = { value: 0 };
function surface(s, nu, nv, lift = 0) {
  const P = [], uv = [], I = [];
  let len = 0, prev = null;
  for (let i = 0; i <= nu; i++) {
    const mid = s.at(i / nu, 0.5); if (prev) len += Math.hypot(mid[0] - prev[0], mid[1] - prev[1], mid[2] - prev[2]); prev = mid;
    for (let j = 0; j <= nv; j++) { const p = s.at(i / nu, j / nv); P.push(p[0], p[1] + lift, p[2]); uv.push(len, j / nv); }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
const SVS = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function channel(s) {
  const mat = new THREE.ShaderMaterial({ uniforms: { time: clockU, night: nightU }, side: THREE.DoubleSide, vertexShader: SVS,
    fragmentShader: `uniform float time,night;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
 float e=abs(v.y-.5)*2.;vec2 q=vec2(v.x-time*1.7,v.y*3.);
 float w=n(q*vec2(.4,3.4))+.5*n(q*vec2(1.1,7.3)-time*.4);
 vec3 c=mix(vec3(.004,.085,.13),vec3(.02,.36,.34),smoothstep(.1,.95,e+(w-.75)*.3));
 c+=vec3(.05,.16,.19)*smoothstep(.7,1.2,w);
 c+=vec3(.45,.68,.66)*smoothstep(.1,0.,abs(n(q*vec2(.8,4.2)+w)-.5))*n(q*vec2(.6,1.3)+9.)*.8;
 float st=n(vec2(q.x*.9+n(q*.7),v.y*24.))*.75+.25*n(vec2(q.x*2.3,v.y*50.));
 float foam=smoothstep(.6,.76,st)*smoothstep(.2,.95,e)*smoothstep(.3,.62,n(q*vec2(.7,2.)+4.))+smoothstep(.9,1.02,e+(st-.5)*.4)*.7;
 c=mix(c,vec3(.66,.82,.82),clamp(foam,0.,1.)*.85);
 vec2 g=q*vec2(6.,5.),i=floor(g);c+=vec3(.9)*step(.93,h(i))*smoothstep(.4,.05,length((fract(g)-.5)*vec2(.6,1.6)))*(.6+.4*sin(time*3.+h(i)*40.));
 c*=mix(vec3(1.),vec3(.3,.4,.8),night);
 c+=vec3(.5,.25,.12)*night*smoothstep(.55,.1,e)*smoothstep(.75,1.1,w);
 gl_FragColor=vec4(c,1.);}` });
  const g = new THREE.Group(), a = new THREE.Mesh(surface(s, 100, 8), mat); a.receiveShadow = true; g.add(a);
  g.add(spill(s));
  // 両岸の丸太
  const logs = [];
  for (const v of [0, 1]) for (let i = 0; i < 46; i++) { const p = s.at(i / 46, v), q = s.at((i + 0.9) / 46, v), k = (0.13 + 0.03 * hash3(i, v, 4)) * (i > 40 ? 1 - (i - 40) * 0.12 : 1); logs.push(rod([p[0], p[1] + 0.02, p[2]], [q[0], q[1] + 0.02, q[2]], k, ['#9a6436', '#b07a44', '#82502c'][(i * 7) % 3], 9, k * 0.9)); if (i % 3 === 0) logs.push(rod([q[0], q[1] + 0.02, q[2]], [q[0] + (q[0] - p[0]) * 0.14, q[1] + 0.02 + (q[1] - p[1]) * 0.14, q[2] + (q[2] - p[2]) * 0.14], k * 1.14, '#e0c48c', 9)); }
  g.add(mesh(logs, materials().wood));
  return g;
}
// 水路の口から干潟へ広がる浅い流れ。泡の筋は口から放射に伸びる
function spill(s) {
  const a = s.at(1, 0), b = s.at(1, 1), m0 = s.at(1, 0.5), m1 = s.at(0.96, 0.5), P = [], uv = [], I = [], nu = 16, nv = 16;
  const l = Math.hypot(m0[0] - m1[0], m0[2] - m1[2]), dx = (m0[0] - m1[0]) / l, dz = (m0[2] - m1[2]) / l, W = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2, sx = (b[0] - a[0]) / W / 2, sz = (b[2] - a[2]) / W / 2;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, o = (v - 0.5) * 2 * W * (1 + 2.6 * Math.sqrt(u)), d = u * 4.6 - 0.25;
    P.push(m0[0] + dx * d + sx * o, 0.86 + (m0[1] - 0.86 + 0.012) * Math.max(0, 1 - u * 4), m0[2] + dz * d + sz * o); uv.push(u, v);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * (nv + 1) + j, q = p + nv + 1; I.push(p, p + 1, q, q, p + 1, q + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(I);
  const mat = new THREE.ShaderMaterial({ uniforms: { time: clockU, night: nightU }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: SVS,
    fragmentShader: `uniform float time,night;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
 float u=v.x,x=(v.y-.5)*2.;
 float st=n(vec2(x*13.+n(vec2(u*5.,x*3.))*1.2,u*5.-time*2.2))*.7+.3*n(vec2(x*30.,u*11.-time*3.5));
 float rag=(n(vec2(x*4.,u*4.-time*.8))-.5)*.5;
 float body=smoothstep(1.,.45,abs(x)+rag)*smoothstep(1.,.2,u+rag);
 float foam=smoothstep(.56,.74,st)*(1.-u*.6)+smoothstep(.14,.0,u)*smoothstep(.35,.65,n(vec2(x*9.,time*5.)))*.9;
 float ring=smoothstep(.09,0.,abs(fract(u*3.2+x*x*.6-time*.7+n(vec2(x*5.,u*3.))*.25)-.5))*smoothstep(.1,.5,u);
 vec3 c=mix(vec3(.02,.3,.34),vec3(.68,.85,.86),clamp(foam+ring*.35,0.,1.));
 c*=mix(vec3(1.),vec3(.38,.5,.95),night);
 gl_FragColor=vec4(c,body*clamp(.55+foam*.45+ring*.2,0.,1.));}` });
  const fan = fx(new THREE.Mesh(geo, mat)); fan.renderOrder = 3; return fan; // 透ける面は遮蔽の影を落とさせない。干潟の床より後に描く
}
function stair(s) {
  // 道に沿った水面の光。月に近い奥は細くまとまり、手前はちぎれる。月に近いほうから順にのびる(lit は干潟に着いてからの秒)
  const mat = new THREE.ShaderMaterial({ uniforms: { time: clockU, lit: stairU }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: SVS,
    fragmentShader: `uniform float time,lit;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
// 横長の光の粒。升目ごとに位置も長さも明滅もちがう
float gl(vec2 g,float dense){g.x+=h(vec2(floor(g.y),3.))*7.;vec2 i=floor(g),f=fract(g)-.5;float k=h(i),k2=fract(k*61.7),k3=fract(k*173.3);
 f-=vec2((k2-.5)*.4,(k3-.5)*.4);f.y+=.1*sin(f.x*7.+k*30.+time*1.6);
 float d=length(vec2(max(abs(f.x)-.08-.22*k2,0.)*2.2,f.y*2.3));
 return step(1.-dense,k3)*smoothstep(.55,.05,d)*(.7+.3*sin(time*(1.+k2*2.)+k*40.));}
void main(){
 float l=v.x,far_=clamp(l/25.,0.,1.),e=(v.y-.5)*4.6;
 float on=lit<0.?0.:clamp((lit-(15.-l/1.7)*.17)/.5,0.,1.);
 float a=e+(n(vec2(l*.9,time*.45))-.5)*mix(1.,.35,far_)+(n(vec2(l*3.1,time*.9))-.5)*.35;
 float wid=mix(1.45,.55,far_),x=a/wid,env=exp(-x*x*1.4)*smoothstep(2.3,1.7,abs(e));
 float fine=gl(vec2(a*2.6,l*4.6-time*.35),.85*env+.05*env);
 float big=gl(vec2(a*1.25+9.,l*2.1+time*.2),.9*env)*(1.-.65*far_);
 float step_=.78+.22*sin(l*3.7+n(vec2(l,a))*2.);
 float g=clamp((fine+big*1.1)*step_,0.,1.)*smoothstep(0.,.25,env);
 float thread=exp(-x*x*5.)*smoothstep(.35,.9,far_)*(.4+.6*n(vec2(a*3.,l*6.-time*.8)));
 float veil=exp(-x*x*1.2)*(.55+.9*n(vec2(a*1.1,l*1.6-time*.3)))*smoothstep(2.3,1.2,abs(e));
 float light=clamp(g+thread,0.,1.);
 vec3 c=mix(vec3(.95,.45,.12),vec3(1.,.72,.3),light);
 c=mix(c,vec3(1.,.95,.78),smoothstep(.55,1.,light));
 float al=clamp(light*.95+veil*.22,0.,1.)*mix(.1,1.,on)*smoothstep(0.,.8,l);
 gl_FragColor=vec4(c*(1.+.25*light),al);}` });
  // 帯は水平。道の中心と端の向きだけを借りる
  const wide = { at: (u, v) => { const c = s.at(u, 0.5), e = s.at(u, 1), k = (v * 2 - 1) * 2.3; return [c[0] + (e[0] - c[0]) * k, c[1], c[2] + (e[2] - c[2]) * k]; } };
  const g = new THREE.Group(), a = fx(new THREE.Mesh(surface(wide, 160, 10, 0.04), mat)); a.renderOrder = 3; g.add(a);
  return g;
}

// こぶと縦の溝のある土の塔(あり塚)
function spire(out, x, y0, z, R, H, seed, seg = 18) {
  const rows = Math.round(8 + H * 2), P = [], C = [], I = [], c = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), flute = Math.pow(Math.abs(Math.sin(a * 3 + seed + t * 2)), 0.6), n = noise3(ca * 2.2 + seed, t * H * 1.6, sa * 2.2);
      const k = R * Math.pow(1 - t * 0.96, 0.62) * (0.72 + 0.28 * flute + (n - 0.5) * 0.75);
      P.push(x + ca * k, y0 + t * H, z + sa * k);
      c.set('#a8461f').lerp(lin('#dc8450'), clamp(flute * 0.7 + (n - 0.5) + t * 0.3)).multiplyScalar(0.8 + 0.35 * t); C.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  const top = P.length / 3; P.push(x, y0 + H * 1.02, z); C.push(c.r, c.g, c.b); for (let i = 0; i < seg; i++) I.push(rows * seg + i, top, rows * seg + (i + 1) % seg);
  out.push(raw(P, C, I));
}

// 月の外の面。くぼみはふちが盛り上がり、底は青い影。外側は不ぞろいな外輪になる
function regolith(r) {
  const nr = 34, na = 128, R = 7.4, P = [], C = [], uv = [], I = [], c = new THREE.Color();
  const holes = [];
  for (let i = 0; i < 70 && holes.length < 22; i++) { const a = r() * TAU, q = 3.6 + r() * 3, s = 0.25 + r() * r() * 1.2, x = Math.cos(a) * q, z = Math.sin(a) * q; if (holes.every((o) => Math.hypot(o[0] - x, o[1] - z) > o[2] + s)) holes.push([x, z, s]); }
  const lx = 0.45, lz = 0.89;
  const hgt = (x, z) => {
    const q = Math.hypot(x, z);
    let y = (noise3(x * 0.9, 3, z * 0.9) - 0.5) * 0.16 + (noise3(x * 3, 7, z * 3) - 0.5) * 0.05;
    for (const [hx, hz, s] of holes) { const l = Math.hypot(x - hx, z - hz) / s; if (l < 1.7) y += (l < 1 ? -0.2 * (1 - l * l) : 0) * Math.min(1, s * 2) + 0.2 * Math.exp(-((l - 1.05) ** 2) * 14) * Math.min(1, s * 1.6); }
    const edge = Math.exp(-((q - 6.85) ** 2) * 6);
    y += edge * (0.2 + 0.55 * noise3(x * 1.7, 11, z * 1.7) ** 2);
    // 床のまわりは砂が寄せて床の高さまで上がり、ところどころ縁にかぶさる
    const wx = x + 27.4, wz = z * 0.92 + 49;
    const box = (x0, x1, z0, z1) => { const ax = Math.abs(wx - (x0 + x1) / 2) - (x1 - x0) / 2, az = Math.abs(wz - (z0 + z1) / 2) - (z1 - z0) / 2; return Math.hypot(Math.max(ax, 0), Math.max(az, 0)) + Math.min(0, Math.max(ax, az)); };
    const sd = Math.min(box(24, 31, 45, 53), box(23, 24, 46, 52));
    if (sd < -0.7) return 0.36;
    const drift = 0.48 + (noise3(x * 1.3, 5, z * 1.3) - 0.5) * 0.2 + (noise3(x * 3.3, 9, z * 3.3) - 0.5) * 0.07;
    const k = 1 - ease(0.05, 1.3 + noise3(x * 0.8, 2, z * 0.8) * 1.4, sd);
    return y + (drift - y) * k;
  };
  for (let j = 0; j <= nr; j++) {
    const q = R * j / nr;
    for (let i = 0; i < na; i++) {
      const a = i / na * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q, y = j === nr ? 0 : hgt(x, z);
      P.push(x, y, z); uv.push(x / 9 + 0.5, z / 9 + 0.5);
      // 低い光の長い影を色に焼く。光の来る向きに高いものがあれば暗い
      let shade = 0; for (let t = 0.2; t <= 1.4; t += 0.2) shade = Math.max(shade, clamp((hgt(x + lx * t, z + lz * t) - y - t * 0.14) * 7));
      c.set('#e4e2e6').lerp(lin('#7c84ae'), clamp(-y * 3.4 + noise3(x * 0.45, 1, z * 0.45) * 1.6 - 0.85));
      c.lerp(lin('#fffaf0'), clamp(y * 1.7));
      c.lerp(lin('#3c4474'), shade * 0.75);
      // 地球と海からの青い照り返し
      c.lerp(lin('#5c7cc8'), clamp((q - 6.2) / 1.2) * clamp(0.5 - (x * lx + z * lz) / q * 0.5) * 0.8);
      C.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + (i + 1) % na; I.push(a, b, a + na, b, b + na, a + na); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  return { geometry: g, hgt };
}

// 床の上のくぼみと小石の影。[x, y, 半径] は 1024 の絵の中の位置
function craterArt(r) {
  return canvasTex(1024, (g, S) => {
    const made = [];
    for (let i = 0; i < 400 && made.length < 30; i++) { const q = 14 + Math.pow(r(), 3) * 100, x = q * 1.5 + r() * (S - q * 3), y = q * 1.5 + r() * (S - q * 3); if (made.every((o) => Math.hypot(o[0] - x, o[1] - y) > (o[2] + q) * 1.25)) made.push([x, y, q]); }
    const ring = (x, y, a, b, col) => { const k = g.createRadialGradient(x, y, a, x, y, b); k.addColorStop(0, col + '0)'); k.addColorStop(0.5, col + '.5)'); k.addColorStop(1, col + '0)'); g.fillStyle = k; g.beginPath(); g.arc(x, y, b, 0, TAU); g.fill(); };
    for (const [x, y, q] of made) {
      // 外へ飛び散った明るい砂
      for (let i = 0; i < 26; i++) { const a = r() * TAU, l = q * (1.3 + r() * 1.1); g.strokeStyle = 'rgba(255,250,240,.16)'; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(x + Math.cos(a) * q * 1.1, y + Math.sin(a) * q * 1.1); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      ring(x - q * 0.2, y - q * 0.28, q * 0.8, q * 1.5, 'rgba(52,58,104,');
      ring(x, y, q * 0.75, q * 1.32, 'rgba(255,252,242,');
      g.save(); g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU, e = q * (0.93 + r() * 0.12); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * e, y + Math.sin(a) * e); } g.clip();
      g.fillStyle = 'rgba(128,134,170,.55)'; g.fillRect(x - q * 2, y - q * 2, q * 4, q * 4);
      const k = g.createRadialGradient(x - q * 0.45, y - q * 0.7, q * 0.6, x - q * 0.45, y - q * 0.7, q * 1.75); k.addColorStop(0, 'rgba(255,250,240,0)'); k.addColorStop(0.6, 'rgba(255,250,240,0)'); k.addColorStop(1, 'rgba(255,250,240,.9)'); g.fillStyle = k; g.fillRect(x - q * 2, y - q * 2, q * 4, q * 4);
      const d = g.createRadialGradient(x + q * 0.35, y + q * 0.6, q * 0.55, x + q * 0.35, y + q * 0.6, q * 1.45); d.addColorStop(0, 'rgba(38,42,86,0)'); d.addColorStop(1, 'rgba(38,42,86,.72)'); g.fillStyle = d; g.fillRect(x - q * 2, y - q * 2, q * 4, q * 4);
      g.restore();
    }
  });
}

// ───── 貝
function shellGeo(R, depth, arc = TAU) {
  const g = new THREE.RingGeometry(0.02, R, 48, 6, (TAU - arc) / 2 + Math.PI, arc).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / R, a = Math.atan2(z, x), rib = Math.abs(Math.sin(a * 9));
    p.setXYZ(i, x * (1 + 0.06 * rib * r), depth * r * r + 0.07 * rib * r, z * (1 + 0.06 * rib * r));
  }
  g.computeVertexNormals(); return g;
}
const nacre = () => new THREE.MeshPhysicalMaterial({ color: '#f6e6dc', roughness: 0.16, metalness: 0.15, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1, side: THREE.DoubleSide, emissive: lin('#2a1c24') });

function pearlShell(m, { anim }) {
  const g = new THREE.Group(), mat = nacre(); g.position.set(m.x, m.y, m.z);
  const base = new THREE.Mesh(shellGeo(1.15, 0.22), mat); base.position.y = 0.02; base.receiveShadow = true; g.add(base);
  const lid = new THREE.Group(), top = new THREE.Mesh(shellGeo(1.15, 0.3, 4.4).translate(1.0, 0, 0), mat); top.castShadow = true; lid.add(top); lid.position.set(-1.0, 0.12, 0); g.add(lid);
  const out = new THREE.Mesh(shellGeo(1.2, 0.24), std({ color: '#7d6250', roughness: 0.8, side: THREE.DoubleSide })); out.position.y = -0.06; g.add(out);
  const mark = glow(1.6, 1.6, '#ffd9f0', 0.5); mark.position.y = 0.08; g.add(mark);
  anim.push((t, w) => {
    const a = w.t - m.hit;
    lid.rotation.z = m.hit > 0 && a < 1.1 ? 2.3 - 1.6 * ease(0.45, 1.1, a) - 0.5 * Math.sin(Math.min(a, 0.45) * 7) * (a < 0.45) : 1.75 + 0.1 * Math.sin(t * 2);
    mark.material.opacity = 0.35 + 0.25 * Math.sin(t * 4);
  });
  return g;
}
function shellCage(m, { anim }) {
  const g = new THREE.Group(), mat = nacre(), bowl = new THREE.Mesh(shellGeo(1.32, 0.14), mat); bowl.position.y = -0.02; bowl.receiveShadow = true; g.add(bowl);
  const under = new THREE.Mesh(shellGeo(1.38, -0.55), std({ color: '#cdb6c2', roughness: 0.3, metalness: 0.3, side: THREE.DoubleSide, emissive: lin('#241a2a') })); under.position.y = -0.08; g.add(under);
  const pearls = [];
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; if (Math.abs(Math.sin(a)) < 0.6) continue; pearls.push(bake(sph(0.13, 10, 8), '#fff4ee', [Math.cos(a) * 1.02, 0.14, Math.sin(a) * 1.02])); }
  g.add(mesh(pearls, materials().gloss));
  // 開け閉めする縁
  const doors = [-1, 1].map((s) => { const d = new THREE.Group(), q = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.34, 20, 1, true, (s > 0 ? Math.PI / 2 : -Math.PI / 2) - 0.75, 1.5), mat); d.add(q); q.position.y = 0.16; g.add(d); return d; });
  // 月からの引き糸
  const beamMat = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 n,e;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*vec3(normal.x,0.,normal.z);e=-p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float k;varying vec3 n,e;varying float h;void main(){vec3 u=normalize(vec3(0.,1.,0.)),m=normalize(n),v=normalize(e);float f=pow(abs(dot(m,v)),4.);gl_FragColor=vec4(.5,.64,1.,k*f*smoothstep(1.,.35,h)*smoothstep(0.,.25,h));}' });
  const beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 9, 24, 1, true), beamMat)); beam.position.y = 4.5; g.add(beam);
  const halo = glow(3.4, 3.4, '#a8c4ff', 0.35); halo.position.y = -0.1; g.add(halo);
  anim.push((t, w) => {
    g.position.set(m.px, m.py, m.pz);
    const open = m.open || '';
    doors[0].position.y += ((open.includes('w') ? -0.33 : 0) - doors[0].position.y) * 0.4;
    doors[1].position.y += ((open.includes('e') ? -0.33 : 0) - doors[1].position.y) * 0.4;
    beamMat.uniforms.k.value = (m.going ? 0.3 : 0.08 + 0.04 * Math.sin(t * 2)) * (1 - finU.value);
  });
  return g;
}

function blowhole(m, { anim }) {
  const g = new THREE.Group(), rocks = []; g.position.set(m.x, m.y, m.z);
  const r = rng(5);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rocks.push(stone(0.24 + r() * 0.1, i % 2 ? '#8a3824' : '#b05034', [Math.cos(a) * 1.02, 0.02, Math.sin(a) * 1.02], [r() * 0.5, r() * 3, r() * 0.5], [1, 0.75, 1], 2, 0.6)); }
  g.add(mesh(rocks, materials().rock));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32).rotateX(-Math.PI / 2), std({ color: '#0c2c34', roughness: 0.15, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })); hole.position.y = 0.012; g.add(hole);
  const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 6, 40).rotateX(Math.PI / 2), additive('#bff4ff', 0.8))); ring.position.y = 0.04; g.add(ring);
  const water = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.6, 1, 20, 6, true), additive('#9fe8f4', 0.35, { side: THREE.DoubleSide }))), drops = new THREE.InstancedMesh(ico(0.09), additive('#eaffff', 0.8), 40);
  fx(drops); drops.frustumCulled = false; g.add(water, drops);
  anim.push((t, w) => {
    const a = w.t - m.hit, on = m.hit > 0 && a < 1.6, H = on ? 4.2 * Math.sin(clamp(a / 1.6) * Math.PI) : 0.25 * Math.max(0, Math.sin(t * 2.4));
    water.scale.y = H + 0.01; water.position.y = H / 2; water.material.opacity = on ? 0.45 : 0.2;
    const keep = 1 - finU.value; water.material.opacity *= keep; drops.material.opacity = 0.8 * keep; ring.material.opacity = 0.8 * keep;
    for (let i = 0; i < 40; i++) {
      const k = (t * 1.3 + i * 0.137) % 1, an = i * 2.4, rr = 0.2 + k * (on ? 1.5 : 0.35);
      O.position.set(Math.cos(an) * rr, Math.max(0, H * (0.6 + 0.6 * Math.sin(k * Math.PI))) * (on ? 1 : 1.6), Math.sin(an) * rr); O.rotation.set(0, 0, 0); O.scale.setScalar(1 - k * 0.7); O.updateMatrix(); drops.setMatrixAt(i, O.matrix);
    }
    drops.instanceMatrix.needsUpdate = true; ring.scale.setScalar(1 + 0.08 * Math.sin(t * 5));
  });
  return g;
}
// 帆を巻いた帆桁
function boom(m, { anim }) {
  const g = new THREE.Group(), o = new THREE.Group(), list = [rod([-m.len, 0, 0], [m.len, 0, 0], 0.14, '#7a4a28', 10)];
  for (let i = -3; i <= 3; i++) if (i) list.push(bake(new THREE.TorusGeometry(0.2, 0.045, 6, 14), '#e9dcc0', [i * m.len / 3.6, 0, 0], [0, Math.PI / 2, 0]));
  list.push(rod([-m.len * 0.92, 0.12, 0], [m.len * 0.92, 0.12, 0], 0.13, '#f4ead4', 10));
  o.add(mesh(list, materials().soft)); o.position.y = 0.3; g.add(o);
  const mast = mesh([rod([0, 0, 0], [0, 4.6, 0], 0.17, '#8a5a34', 10, 0.09), bake(cyl(0.34, 0.42, 0.5, 14), '#c49a4a', [0, 0.25, 0]), bake(sph(0.14), '#e2b860', [0, 4.65, 0])], materials().soft); g.add(mast);
  g.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; });
  return g;
}
function mound(m, { anim }) {
  const g = new THREE.Group(), list = [], r = rng(Math.round(m.px * 7 + m.pz));
  spire(list, 0, 0, 0, m.r, m.tall * 0.98, m.px, 22);
  for (let i = 0; i < 4; i++) { const a = i * 1.9 + r(), d = m.r * (0.4 + r() * 0.3), h = m.tall * (0.45 + r() * 0.55); spire(list, Math.cos(a) * d, 0, Math.sin(a) * d, m.r * 0.42, h, i + m.pz, 12); }
  g.add(mesh(list, materials().rock));
  anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  return g;
}
function boab(m, { anim }) {
  const g = new THREE.Group(), list = [];
  const prof = [[0.34, 0], [0.42, 0.25], [0.36, 0.55], [0.17, 0.85], [0.14, 1.05]].map(([x, y]) => new THREE.Vector2(x, y));
  list.push(bake(new THREE.LatheGeometry(prof, 12), '#9a7a6a'));
  const leaf = [], r = rng(Math.round(m.px * 5 + m.pz * 3));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, e = [Math.cos(a) * 0.55, 1.45 + (i % 2) * 0.15, Math.sin(a) * 0.55]; list.push(rod([0, 0.95, 0], e, 0.07, '#8a6a5a', 7, 0.035)); leaves(leaf, e, [0.34, 0.24, 0.34], 46, 0.17, ['#7d9a3a', '#98b24a', '#5f8a34'], r); }
  g.add(mesh(list, materials().wood), mesh(leaf, materials().leaf));
  anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 24) * Math.exp(-a * 6) * 0.12 : 0; g.position.set(m.px, m.py, m.pz); g.rotation.z = k; });
  return g;
}
const MOVER = { blow: blowhole, pearlshell: pearlShell, shell: shellCage, boom, mound, boab };

// ───── 柵。場所ごとに石、木の手すり、流木、貝、月の石
function rails(list) {
  const flat = [], far = [], r = rng(9);
  for (const q of list) {
    const [cx, cy, cz] = q.c, L = q.e[0] * 2, h = q.e[1], base = cy - h, u = q.u, at = (s, y = 0) => [cx + u[0] * s, base + y + u[1] * s, cz + u[2] * s];
    const diag = Math.abs(u[0]) > 0.2 && Math.abs(u[2]) > 0.2;
    if (cy < 2 && diag) continue;
    const each = (step, f) => { const n = Math.max(1, Math.round(L / step)); for (let i = 0; i < n; i++) f(-L / 2 + (i + 0.5) * L / n, L / n, i); };
    if (cy < 2) each(0.55, (s, d, i) => { const p = at(s + (r() - 0.5) * 0.4, 0.05), o = (r() - 0.5) * 0.5, k = 0.07 + r() * r() * 0.2; flat.push(bake(sph(k, 7, 5), ['#e4e0ec', '#9a94b4', '#c8b8c4', '#6a6488'][i % 4], [p[0] - u[2] * o, p[1], p[2] + u[0] * o], [0, r() * 3, 0], [1.35, i % 4 === 3 ? 0.9 : 0.55, 1])); });
    else if (cz > 27 && cz < 41 && cx < 24) { flat.push(rod(at(-L / 2, h * 2), at(L / 2, h * 2), 0.09, '#8a4e26'), rod(at(-L / 2, 0.05), at(L / 2, 0.05), 0.12, '#f0e6d0')); each(0.7, (s) => flat.push(bake(cyl(0.05, 0.07, h * 2, 6), '#e8dcc0', at(s, h)))); }
    else if (cx >= 24 && cx < 41 && cz < 45) each(1.5, (s, d, i) => flat.push(rod(at(s - d / 2, h * 0.9 + r() * 0.1), at(s + d / 2, h * 0.9 + r() * 0.1), h * 0.55, i % 2 ? '#c9b294' : '#a98a6c', 6, h * 0.4)));
    else {
      const moon = cy > 8 && cz > 40, out = moon ? far : flat, cols = moon ? ['#a2a6c0', '#8388aa', '#bcbcca', '#6e749a'] : ['#a8482c', '#c87448', '#e0b084', '#8a4050'];
      const col = () => cols[Math.floor(r() * 4)], turn = () => [(r() - 0.5) * 0.6, r() * TAU, (r() - 0.5) * 0.6];
      // 縁の線は低い段で切れ目なく見せる
      out.push(rod(at(-L / 2, 0.02), at(L / 2, 0.02), 0.085, moon ? '#b8bccc' : '#dc9c6c', 6));
      for (let s = -L / 2 + 0.2 + r() * 0.8; s < L / 2 - 0.1; s += 1.5 + r() * r() * 2.2) {
        const k = 0.19 + r() * 0.17;
        out.push(stone(k, col(), at(s, k * 0.5), turn(), [1.25, 0.7 + r() * 0.8, 0.95], 1, 0.8));
        for (let j = 0, n = Math.floor(r() * 2.6); j < n; j++) { const q = 0.06 + r() * 0.07; out.push(stone(q, col(), at(clamp(s + (j ? -1 : 1) * (k + q * (0.6 + r())), -L / 2, L / 2), q * 0.4), turn(), [1.2, 0.8, 1], 0, 0.8)); }
      }
    }
  }
  const g = new THREE.Group(); moonParts = [mesh(far, materials().moonrock)]; g.add(mesh(flat, materials().rock, false), ...moonParts);
  return g;
}

// 通ると灯る船のランプ
function check(c, i, { anim }) {
  const g = new THREE.Group(), x = c.x + 0.3, z = c.z + 0.3;
  g.add(mesh([bake(cyl(0.05, 0.08, 1.3, 8), '#6a3c22', [0, 0.65, 0]), bake(cyl(0.2, 0.24, 0.12, 12), '#8a5a2a', [0, 0.06, 0]), bake(cone(0.24, 0.2, 8), '#c9962f', [0, 1.72, 0]), bake(cyl(0.18, 0.18, 0.06, 8), '#c9962f', [0, 1.33, 0])], materials().soft));
  const mat = std({ color: '#48403a', emissive: lin('#ffb347'), emissiveIntensity: 0, roughness: 0.2 }), lamp = new THREE.Mesh(sph(0.17, 14, 10), mat); lamp.position.y = 1.5; lamp.scale.y = 1.15; g.add(lamp);
  const halo = glow(2.2, 2.2, '#ffb347', 0); halo.position.y = 0.04; g.add(halo); g.position.set(x, c.h, z);
  let k = 0; anim.push((t, w) => { k = w.checkIndex >= i ? Math.min(1, k + 0.09) : 0; mat.emissiveIntensity = k * 2.6; halo.material.opacity = k * (0.34 + 0.06 * Math.sin(t * 7 + i)); });
  return g;
}

function goal(G, { anim }) {
  const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 10, 64).rotateX(Math.PI / 2), std({ color: '#000', emissive: lin('#ffd98a'), emissiveIntensity: 2.4 })); ring.position.set(x, G.h + 0.05, z); g.add(ring);
  const halo = glow(5, 5, '#ffe6b0', 0.45); halo.position.set(x, G.h + 0.03, z); g.add(halo);
  moonParts.push(g);
  anim.push((t) => { halo.material.opacity = 0.35 + 0.1 * Math.sin(t * 2.2); ring.scale.setScalar(1 + 0.04 * Math.sin(t * 3)); });
  return g;
}

// ───── 景色と小さな仕掛け
function build(kit) {
  const { group, anim, world } = kit, m = materials(), r = rng(21), flat = [], soft_ = [], gloss = [], rocks = [], wood = [], leaf = [], grass = [];
  const add = (...o) => group.add(...o);

  // 地面と空
  const gm = ground(), floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), gm); floor.position.y = GROUND; floor.frustumCulled = false; add(floor);
  anim.push((t, w) => { floor.position.set(w.ball.x, GROUND, w.ball.z); gm.uniforms.at.value.set(w.ball.x, w.ball.z); });

  // 崖の足もとに崩れた岩。大きいかたまりのまわりに小石
  const RED = ['#b4482a', '#cc6038', '#8e3220', '#d87a46'];
  const scree = (x, y, z, s, n) => { rocks.push(stone(s, RED[Math.floor(r() * 4)], [x, y + s * 0.35, z], [(r() - 0.5) * 0.6, r() * TAU, (r() - 0.5) * 0.6], [1.1 + r() * 0.3, 0.6 + r() * 0.6, 1], 1, 0.6)); for (let k = 0; k < n; k++) { const a = r() * TAU, q = s * (1 + r() * 1.2), e = s * (0.14 + r() * 0.24); rocks.push(stone(e, RED[Math.floor(r() * 4)], [x + Math.cos(a) * q, y + e * 0.3, z + Math.sin(a) * q], [r(), r() * TAU, r()], 1, 0, 0.7)); } };
  for (const [x0, z0, x1, z1, n] of [[-1, -1, 7, 6, 12], [16, -1, 23, 6, 8], [17, 5, 22, 15, 10], [14, 14, 24, 28, 16], [-9, -6, 30, 30, 30]]) {
    for (let i = 0; i < n; i++) {
      const side = r() < 0.5, x = side ? (r() < 0.5 ? x0 : x1) + (r() - 0.5) * 2 : x0 + r() * (x1 - x0), z = side ? z0 + r() * (z1 - z0) : (r() < 0.5 ? z0 : z1) + (r() - 0.5) * 2;
      if (n === 30 && x > -1 && x < 24 && z > -1) continue;
      scree(x, GROUND, z, 0.3 + r() * r() * (n === 30 ? 1.5 : 0.8), 3);
    }
  }
  // 赤い大地の草むらと小石
  for (let i = 0; i < 260; i++) {
    const x = -18 + r() * 54, z = -18 + r() * 52; if (x + z > 40 || (x > -1 && x < 23 && z > -1 && z < 28)) continue;
    const R = 0.3 + r() * r() * 0.7;
    tuft(grass, [x, GROUND, z], R, R * 1.3, Math.round(16 + R * 22), i % 3 ? ['#e8c46a', '#d2a44a', '#f0d488'] : ['#8fa055', '#b4b866', '#78884a'], r);
    for (let k = 0; k < 2; k++) rocks.push(stone(0.08 + r() * 0.14, RED[Math.floor(r() * 4)], [x + (r() - 0.5) * 2.4, GROUND + 0.04, z + (r() - 0.5) * 2.4], [r(), r() * TAU, r()], 1, 0, 0.7));
  }
  const cliffs = [], mesas = [];
  {
    const faces = [];
    for (const q of kit.lv.walls) {
      const { a, b, open, cell } = q;
      if (!open || a[1] < 2 || ['table', 'cloud', 'petal', 'crumble'].includes(cell.mat) || (a[0] >= 39.5 && a[0] <= 46.5 && a[2] >= 42.5 && a[2] <= 49.5)) continue;
      const ex = a[0] - b[0], ez = a[2] - b[2], L = Math.hypot(ex, ez), nx = -ez / L, nz = ex / L;
      if (L > 0.01 && nx + nz > 0) faces.push({ a, b, L, nx, nz });
    }
    const near = (p, f, self) => faces.some((g) => g !== self && Math.abs(g.nx - f.nx) + Math.abs(g.nz - f.nz) < 0.1 && (Math.hypot(g.a[0] - p[0], g.a[2] - p[2]) < 0.05 || Math.hypot(g.b[0] - p[0], g.b[2] - p[2]) < 0.05));
    const hs = (i) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
    const depth = (t, y) => {
      const bt = t * 0.62 + noise3(t * 0.45, y * 0.55, 3) * 1.4, bi = Math.floor(bt), bf = bt - bi;
      const u = y * 1.15 + (noise3(t * 0.2, y * 0.6, 9) - 0.5) * 2, i = Math.floor(u), f = u - i;
      return 0.08 + hs(i) * hs(i) * 0.42 + hs(bi + 19) * 0.38 * Math.min(1, bf * 3.5, (1 - bf) * 3.5) - 0.16 * Math.max(0, 1 - f / 0.3) + (noise3(t * 1.3, y * 1.4, 1) - 0.5) * 0.14;
    };
    // 角では両側の面の頂点を同じ所へ押し出して、合わせ目を閉じる
    const all = [];
    for (const { a, b, open } of kit.lv.walls) { const ex = a[0] - b[0], ez = a[2] - b[2], L = Math.hypot(ex, ez); if (open && a[1] >= 2 && L > 0.01) all.push({ a, b, nx: -ez / L, nz: ex / L }); }
    const miter = (p, f) => {
      for (const g of all) {
        const dot = g.nx * f.nx + g.nz * f.nz;
        if (dot > 0.95 || dot < -0.5 || (Math.hypot(g.a[0] - p[0], g.a[2] - p[2]) > 0.05 && Math.hypot(g.b[0] - p[0], g.b[2] - p[2]) > 0.05)) continue;
        return [(f.nx + g.nx) / (1 + dot), (f.nz + g.nz) / (1 + dot)];
      }
      return null;
    };
    for (const f of faces) {
      const nu = Math.max(2, Math.round(f.L / 0.34)), nv = Math.ceil((Math.max(f.a[1], f.b[1]) - GROUND) / 0.34);
      const mA = near(f.a, f, f) ? null : miter(f.a, f), mB = near(f.b, f, f) ? null : miter(f.b, f), openA = !near(f.a, f, f) && !mA, openB = !near(f.b, f, f) && !mB, P = [], I = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u0 = i / nu, u = u0 === 0 && openB ? -0.16 / f.L : u0 === 1 && openA ? 1 + 0.16 / f.L : u0, x = f.b[0] + (f.a[0] - f.b[0]) * u, z = f.b[2] + (f.a[2] - f.b[2]) * u, top = f.b[1] + (f.a[1] - f.b[1]) * u0 - 0.05, y = Math.min(top, GROUND + (nv - j) * 0.34);
        const edge = u === u0 ? 1 : 0;
        const d = 0.02 + Math.max(0, depth(x + z, y)) * (0.55 + 0.45 * edge) * Math.min(1, Math.max(0, (top - y) * 1.1));
        const [ox, oz] = (i === 0 && mB) || (i === nu && mA) || [f.nx, f.nz];
        // 角に近い列は層ごとに横へずらして、角の線を折る。両側の面が同じ量になるので合わせ目は開かない
        let sx = 0, sz = 0;
        for (const [mm_, k] of [[mB, i], [mA, nu - i]]) {
          if (!mm_ || k > 2) continue;
          const ml = Math.hypot(mm_[0], mm_[1]), cy = y * 1.15 + noise3(y * 1.7, 2, 5) * 0.8, li = Math.floor(cy);
          const amt = ((li % 2 ? 0.17 : -0.17) + (hs(li + 31) - 0.5) * 0.22 + (noise3(y * 3.1, 7, 2) - 0.5) * 0.12) * (1 - k / 3) * Math.min(1, Math.max(0, (top - y) * 1.1));
          sx -= mm_[1] / ml * amt; sz += mm_[0] / ml * amt;
        }
        P.push(x + ox * d + sx, y, z + oz * d + sz);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, l = k + nu + 1; I.push(k, l, k + 1, k + 1, l, l + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      // 角の法線は両側の面の間にならして、明暗の境をぼかす
      const N = g.attributes.normal;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) for (const [mm_, k] of [[mB, i], [mA, nu - i]]) {
        if (!mm_ || k > 3) continue;
        const q = j * (nu + 1) + i, ml = Math.hypot(mm_[0], mm_[1]), w = 1 - k / 4;
        const v = new THREE.Vector3(N.getX(q), N.getY(q), N.getZ(q)).lerp(new THREE.Vector3(mm_[0] / ml, 0, mm_[1] / ml), w).normalize();
        N.setXYZ(q, v.x, v.y, v.z);
      }
      cliffs.push(bake(g, '#ffffff'));
    }
  }
  // はじまりの段の角の切れ目は平たい石でふさぐ
  rocks.push(stone(0.36, '#d87a46', [5.86, 9.98, 4.84], [0, 0.7, 0], [1.1, 0.4, 1.1], 1, 0, 0.7));
  rocks.push(stone(0.3, '#cc6038', [6.08, 9.95, 4.6], [0, 2.1, 0], [1, 0.4, 1], 1, 0, 0.7));
  for (const q of kit.lv.walls) {
    const { a, b, open, cell } = q;
    if (!open || a[1] < 2 || cell.mat === 'table' || cell.mat === 'cloud' || (a[0] >= 39.5 && a[0] <= 46.5 && a[2] >= 42.5 && a[2] <= 49.5)) continue;
    const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, top = Math.min(a[1], b[1]);
    const upper = x > 22 && x < 50 && z > 26 && z < 52 && a[1] > 3.5;
    if (r() < 0.07 && !upper) { const R = 1.05 + r() * 0.6; cliffs.push(sandstone(x, z, GROUND, top - 2.6 - r() * r() * 2.4, R, r() * 6, 17, { dense: 2.4, rows: 22, lump: 1.8, block: true })); if (r() < 0.6) scree(x + (r() - 0.5), GROUND, z + (r() - 0.5), R * 0.8, 2); }
    if (r() < 0.07 && !upper) { const s = 0.3 + r() * 0.3; rocks.push(stone(1, RED[Math.floor(r() * 4)], [x, GROUND + 0.2 + r() * 0.4, z], [r() * 3, r() * 3, 0], [s, s * (0.5 + r() * 0.7), s], 1, 0.55)); }
  }
  // 夜の段の側面は、張り出した地層の柱と崩れた石で箱の形を崩す。下に床がない面だけ
  {
    let n = 0;
    for (const q of kit.lv.walls) {
      const { a, b, open, cell } = q, x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2;
      const ex = a[0] - b[0], ez = a[2] - b[2], L = Math.hypot(ex, ez) || 1, nx = -ez / L, nz = ex / L, top = Math.min(a[1], b[1]);
      if (!open || nx + nz <= 0 || !(x > 22 && x < 50 && z > 26 && z < 52 && a[1] > 3.5) || cell.mat === 'cloud' || cell.mat === 'table' || cell.mat === 'petal') continue;
      if ([0.6, 1.3].some((d) => [-0.6, 0.6].some((t) => kit.lv.cells.has(Math.floor(x + nx * d + nz * t) + ',' + Math.floor(z + nz * d - nx * t))))) continue;
      // 月の光の道(x - z = -3 の筋)の手前には立てない
      if (Math.abs(x - z + 3) < 3.6 || n++ % 2) continue;
      const R = 0.6 + r() * 0.4;
      cliffs.push(sandstone(x + nx * R * 0.2, z + nz * R * 0.2, GROUND, top - 1.7 - r() * 3.4, R, r() * 6, 13, { dense: 2.6, rows: 20, lump: 2.3, block: true }));
      if (r() < 0.6) scree(x + nx * (0.5 + r() * 0.6), GROUND, z + nz * (0.5 + r() * 0.6), 0.4 + r() * 0.6, 2);
    }
  }
  for (const q of kit.lv.walls) { const { a, b, open, cell } = q; if (open && a[1] >= 2 && cell.mat !== 'table' && cell.mat !== 'cloud' && r() < 0.14) scree((a[0] + b[0]) / 2 + (r() - 0.5), GROUND, (a[2] + b[2]) / 2 + (r() - 0.5), 0.45 + r() * r() * 0.8, 2); }
  // はじまりの背景の卓状の岩山。柱を寄せ、地層の高さをそろえる。遠いほどかすむ
  for (const [x, z, R, h, haze] of [[-13, -3, 3.4, 10, 0.1], [-10, -9, 2.2, 7.5, 0.16], [-2, -14, 4.2, 11.5, 0.22], [6, -12, 1.8, 6.5, 0.18], [-16, 9, 2.6, 8, 0.14]]) {
    for (let n = 0; n < 3; n++) {
      const a = n * 2.4 + x, q = R * (n ? 0.52 + r() * 0.2 : 0.92), H = h * (n ? 0.4 + r() * 0.42 : 1);
      mesas.push(sandstone(x + (n ? Math.cos(a) * R * 0.78 : 0), z + (n ? Math.sin(a) * R * 0.78 : 0), GROUND - 0.2, GROUND + H, q, r() * 6, n ? 20 : 34, { dense: 3.8, rows: n ? 26 : 40, block: true }));
    }
    for (let n = 0; n < 9; n++) { const a = r() * TAU, q = R * (1.05 + r() * 0.7); scree(x + Math.cos(a) * q, GROUND, z + Math.sin(a) * q, 0.3 + r() * r() * 1.2, 3); }
  }
  // さらに奥の、青くかすんだ岩山
  for (const [x, z, R, h] of [[-34, -8, 6, 9], [-30, -26, 5, 13], [-12, -34, 7, 8], [8, -32, 4, 12], [-38, 14, 5, 7], [28, -26, 6, 9]]) for (let n = 0; n < 3; n++) mesas.push(sandstone(x + n * R * 0.7 * (n % 2 ? 1 : -0.5), z + n * R * 0.4, GROUND - 1, GROUND + h * (1 - n * 0.22), R * (1 - n * 0.3), x + n, 22, { dense: 2, rows: 18, block: true }));
  add(mesh(cliffs, m.cliff, false), mesh(mesas, m.cliff, false));
  // 着いた浜の飾り。打ち上げられた木、ヒトデ、足あと
  for (const [x, z, a] of [[38, 34, 0.6], [29, 42.6, -0.4]]) wood.push(rod([x - Math.cos(a), 5.1, z - Math.sin(a)], [x + Math.cos(a), 5.1, z + Math.sin(a)], 0.13, '#d8c2a8', 10, 0.09), rod([x, 5.1, z], [x + 0.5, 5.4, z - 0.4], 0.07, '#c8ac94', 8, 0.03));
  for (const [x, z, c] of [[30, 34, '#ff7a3a'], [36.5, 42, '#d8486a'], [28.4, 39, '#ffb03a'], [34, 32.8, '#d8486a']]) for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + x; soft_.push(rod([x, 5.05, z], [x + Math.cos(a) * 0.38, 5.02, z + Math.sin(a) * 0.38], 0.09, c, 5, 0.02)); }
  for (let i = 0; i < 24; i++) soft_.push(bake(sph(0.11, 6, 4), '#9a6040', [31 + i * 0.3, 5.0, 41.5 - i * 0.22 + (i % 2) * 0.5], [0, 0, 0], [1, 0.12, 0.7]));
  // 割れた岩の塔の立ち並び
  const towers = [];
  for (const [x, z, h] of [[-4, 8, 7], [2, 11, 4.5], [6.5, 8.5, 9], [11, 7, 6], [13.5, 9.5, 10], [-6, 16, 8], [8, 17, 5], [12, -5, 8], [26, 2, 9], [28, 13, 6], [1, -6, 6]]) {
    towers.push(sandstone(x, z, GROUND, GROUND + h * 0.92, h * 0.17, x + z, 18, { block: true, dense: 3, rows: 30 }));
    towers.push(sandstone(x + Math.cos(x) * h * 0.2, z + Math.sin(x) * h * 0.2, GROUND, GROUND + h * (0.3 + r() * 0.25), h * 0.13, x * 3 + 1, 14, { block: true, dense: 2.6, rows: 18 }));
    scree(x + h * 0.2, GROUND, z + h * 0.1, 0.3, 3);
  }
  add(mesh(towers, m.cliff, false));
  // バオバブ。幹から枝を分け、先に葉の束
  for (const [x, z, s] of [[-3, 2, 2.4], [26.5, 8, 2], [10, 14, 3], [25, -4, 1.8], [-8, 24, 2.6], [4, 24, 2]]) {
    const g = new THREE.LatheGeometry([[0.72, -0.02], [0.56, 0.18], [0.72, 0.6], [0.7, 1.05], [0.52, 1.6], [0.3, 2.2], [0.24, 2.8]].map(([a, b]) => new THREE.Vector2(a, b)), 18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.sin(a * 7 + p.getY(i) * 1.3) + 0.04 * Math.sin(a * 13); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); wood.push(bake(g, '#b89686', [x, GROUND, z], [0, 0, 0], s));
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + x, e = [x + Math.cos(a) * s * 1.15, GROUND + s * (3.45 + (k % 2) * 0.4), z + Math.sin(a) * s * 1.15], mid = [x + Math.cos(a) * s * 0.55, GROUND + s * 3.05, z + Math.sin(a) * s * 0.55];
      wood.push(rod([x, GROUND + s * 2.55, z], mid, s * 0.15, '#a88878', 8, s * 0.09), rod(mid, e, s * 0.09, '#a88878', 7, s * 0.04), rod(mid, [mid[0] - Math.sin(a) * s * 0.4, mid[1] + s * 0.55, mid[2] + Math.cos(a) * s * 0.4], s * 0.055, '#a88878', 5, s * 0.02));
      leaves(leaf, e, [s * 0.6, s * 0.33, s * 0.6], 200, s * 0.14, ['#4e6e2a', '#6c8434', '#3c5a26', '#84903c'], r);
      leaves(leaf, [mid[0] - Math.sin(a) * s * 0.4, mid[1] + s * 0.6, mid[2] + Math.cos(a) * s * 0.4], [s * 0.34, s * 0.22, s * 0.34], 70, s * 0.13, ['#5a762e', '#74883a'], r);
    }
    for (let k = 0; k < 4; k++) tuft(grass, [x + Math.cos(k * 1.7) * s * 0.8, GROUND, z + Math.sin(k * 1.7) * s * 0.8], 0.45, 0.6, 22, ['#e8c46a', '#d2a44a'], r);
  }

  // 恐竜の足跡。玉が通ると水が光る
  const toe = (x, z, a) => { const g = new THREE.Shape(); g.moveTo(-0.12, -0.3); g.quadraticCurveTo(-0.22, 0, -0.5, 0.34); g.quadraticCurveTo(-0.2, 0.2, -0.1, 0.14); g.quadraticCurveTo(-0.08, 0.4, 0, 0.6); g.quadraticCurveTo(0.08, 0.4, 0.1, 0.14); g.quadraticCurveTo(0.2, 0.2, 0.5, 0.34); g.quadraticCurveTo(0.22, 0, 0.12, -0.3); g.quadraticCurveTo(0, -0.42, -0.12, -0.3);
    const q = new THREE.ShapeGeometry(g, 6).rotateX(Math.PI / 2), mat = std({ color: '#4a140c', roughness: 0.3, metalness: 0.3, side: THREE.DoubleSide, emissive: lin('#27c8d8'), emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -3 }), o = new THREE.Mesh(q, mat); o.position.set(x, 6.012, z); o.rotation.y = a; add(o);
    let lit = 0; anim.push((t, w) => { if (w.t < 0.5) lit = 0; if (Math.hypot(w.ball.x - x, w.ball.z - z) < 1.3 && w.ball.y < 7) lit = 1; mat.emissiveIntensity += (lit * 0.9 - mat.emissiveIntensity) * 0.2; }); };
  for (const [x, z] of [[18.6, 22.8], [17.4, 24.2], [18.7, 25.4], [17.2, 27], [20.8, 23.4], [21.2, 26]]) toe(x, z, (x < 19 ? 0.25 : -0.2));

  // 浜の貝殻とヤドカリほどのカニ。近づくと逃げる
  for (let i = 0; i < 40; i++) soft_.push(bake(sph(0.07, 6, 4), ['#fff0e0', '#e8a890', '#f6d0b0'][i % 3], [15.4 + r() * 7.2, 6.02, 15.3 + r() * 6.4], [0, r() * 3, 0], [1.4, 0.45, 1]));
  const crabs = [[15.7, 16.4], [22.3, 17.2], [16, 20.8], [22.2, 21]].map(([x, z], i) => {
    const list = [bake(sph(0.17, 10, 8), '#ff6a3a', [0, 0.14, 0], [0, 0, 0], [1.25, 0.65, 1])];
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) list.push(rod([s * 0.14, 0.13, (k - 1) * 0.11], [s * 0.34, 0.01, (k - 1) * 0.16], 0.025, '#e0522a', 4)); list.push(bake(sph(0.08, 8, 6), '#ff8650', [s * 0.19, 0.19, 0.19]), bake(sph(0.035, 6, 4), '#201010', [s * 0.07, 0.3, 0.08])); }
    const c = mesh(list, m.soft); add(c); return { c, x, z, away: 0 };
  });
  anim.push((t, w) => crabs.forEach((q, i) => { const near = Math.hypot(w.ball.x - q.x, w.ball.z - q.z) < 3.2; q.away += ((near ? 1 : 0) - q.away) * 0.15; const s = q.x < 19 ? -1 : 1; q.c.position.set(q.x + s * q.away * 0.3, 6 + Math.abs(Math.sin(t * 14 + i)) * 0.05 * q.away, q.z + Math.sin(t * 1.7 + i * 2) * 0.35); q.c.rotation.y = Math.sin(t + i) * 0.4; }));

  // 白いオウムの群れ。はじまりの空を横切る
  {
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.24, 0.6, 0, 0.2, 0, 0, -0.18, 0.6, 0, 0.2, 1.15, 0, -0.34, 0, 0, -0.18], 3)); wing.computeVertexNormals();
    const white = std({ color: '#fff6ea', emissive: lin('#3a302a'), side: THREE.DoubleSide, roughness: 0.6 }), wings = new THREE.InstancedMesh(wing, white, 24), bodies = new THREE.InstancedMesh(sph(0.15, 8, 6).scale(1, 0.9, 2.1), white, 12);
    wings.frustumCulled = bodies.frustumCulled = false; add(wings, bodies);
    anim.push((t) => { for (let i = 0; i < 12; i++) {
      const u = (t * 0.035 + 0.3 + (i % 4) * 0.03) % 1, x = 13 - u * 30 + (i % 3) * 1.6 + Math.floor(i / 3) * 0.9, z = 11 - u * 30 - (i % 3) * 1.6 + Math.floor(i / 3) * 0.9, y = 10.5 + (i % 5) * 0.35, flap = Math.sin(t * 7 + i) * 0.4;
      O.position.set(x, y, z); O.rotation.set(0, -2.356, 0); O.scale.setScalar(1); O.updateMatrix(); bodies.setMatrixAt(i, O.matrix);
      for (const k of [0, 1]) { O.rotation.set(0, -2.356, k ? Math.PI - flap : flap, 'YXZ'); O.updateMatrix(); wings.setMatrixAt(i * 2 + k, O.matrix); }
      O.rotation.order = 'XYZ';
    } wings.instanceMatrix.needsUpdate = bodies.instanceMatrix.needsUpdate = true; });
  }

  // エリマキトカゲ。玉が来るとえりを広げる
  {
    const g = new THREE.Group(), body = [bake(sph(0.2, 12, 8), '#b07a3a', [0, 0.32, -0.1], [-0.5, 0, 0], [0.8, 0.8, 1.6]), bake(sph(0.15, 10, 8), '#c48a44', [0, 0.55, 0.18], [0, 0, 0], [0.9, 0.85, 1.1]), rod([0, 0.22, -0.35], [0.2, 0.05, -0.95], 0.08, '#8a5a2a', 6, 0.01)];
    for (const s of [-1, 1]) { body.push(rod([s * 0.1, 0.34, 0.05], [s * 0.25, 0.02, 0.2], 0.05, '#9a6a32'), rod([s * 0.1, 0.25, -0.25], [s * 0.28, 0.02, -0.2], 0.06, '#9a6a32'), bake(sph(0.045, 8, 6), '#141008', [s * 0.1, 0.61, 0.28])); }
    g.add(mesh(body, m.soft));
    const frill = new THREE.Group(), parts = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, a2 = (i + 1) / 12 * TAU, t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0, Math.cos(a2) * 0.55, Math.sin(a2) * 0.55, 0], 3)); t.computeVertexNormals(); parts.push(bake(t, i % 2 ? '#ff8a2a' : '#ffc24a')); }
    const f = new THREE.Mesh(mergeGeometries(parts), std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, emissive: lin('#3a1400') })); frill.add(f); frill.position.set(0, 0.55, 0.08); g.add(frill);
    g.position.set(5.4, 10, 4.4); g.rotation.y = -2.2; g.scale.setScalar(1.15); add(g);
    let k = 0; anim.push((t, w) => { k += ((Math.hypot(w.ball.x - 5.4, w.ball.z - 4.4) < 5 ? 1 : 0.15) - k) * 0.25; frill.scale.setScalar(0.35 + 0.9 * k); g.position.y = 10 + Math.abs(Math.sin(t * 8)) * 0.06 * k; });
  }

  // カンガルーが坂の横の岩棚を跳ねる
  {
    for (let i = 0; i < 7; i++) rocks.push(sandstone(24.3, 5.5 + i * 1.6, GROUND - 2, 4.55 + i % 2 * 0.3 - i * 0.35, 1.3, i * 1.7, 24, { dense: 3.5, rows: 32, block: true }));
    const list = [bake(sph(0.34, 12, 10), '#c98a58', [0, 0.62, -0.05], [-0.6, 0, 0], [0.8, 0.85, 1.35]), bake(sph(0.17, 10, 8), '#d29664', [0, 1.14, 0.34], [0, 0, 0], [0.85, 0.85, 1.25]), rod([0, 0.7, 0.14], [0, 1.08, 0.32], 0.13, '#c98a58', 8, 0.09), rod([0, 0.45, -0.35], [0, 0.12, -1.15], 0.14, '#b77a4a', 8, 0.04)];
    for (const s of [-1, 1]) list.push(rod([s * 0.19, 0.5, -0.2], [s * 0.2, 0.06, 0.08], 0.11, '#b77a4a', 7, 0.06), rod([s * 0.2, 0.05, 0.02], [s * 0.2, 0.04, 0.42], 0.055, '#a86c40'), rod([s * 0.14, 0.75, 0.2], [s * 0.14, 0.5, 0.45], 0.045, '#c98a58'), bake(cone(0.07, 0.28, 6), '#b77a4a', [s * 0.1, 1.38, 0.28], [-0.2, 0, -s * 0.2]), bake(sph(0.03, 6, 4), '#181008', [s * 0.11, 1.18, 0.5]));
    const k = mesh(list, m.soft); add(k);
    anim.push((t, w) => { const u = (t * 0.085) % 2, f = u < 1 ? u : 2 - u, z = 6 + f * 8.6, hop = Math.abs(Math.sin(t * 4.2)); k.position.set(24, 4.6 + (z < 8 ? 0.4 : 0) + hop * 0.9, z); k.rotation.set(Math.cos(t * 4.2) * 0.15, u < 1 ? 0 : Math.PI, 0); });
  }

  // 帆船。船体、帆、風、海
  {
    const ring = (y, k) => [[19, 26.2], [23.3, 29.5], [23.45, 36], [22.4, 40.3], [15.6, 40.3], [14.55, 36], [14.7, 29.5]].map(([x, z]) => new THREE.Vector3(19 + (x - 19) * k, y, 34 + (z - 34) * (0.55 + 0.45 * k)));
    const rows = [[7.97, 1], [7.55, 1.02], [7.1, 1.025], [6.6, 0.99], [6.05, 0.92], [5.5, 0.84], [4.95, 0.72], [4.5, 0.58], [4.05, 0.26]], hull = [];
    const tri = (pts, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); hull.push(bake(g, col)); };
    const quad = (a, b, c, d, col) => tri([a, b, c, c, b, d], col);
    const out = (v, d) => { const w = new THREE.Vector3(v.x - 19, 0, v.z - 34).setLength(d); return v.clone().add(w); };
    for (let j = 0; j + 1 < rows.length; j++) {
      const a = ring(...rows[j]), b = ring(...rows[j + 1]);
      for (let i = 0; i < a.length; i++) {
        const i2 = (i + 1) % a.length, L = a[i].distanceTo(a[i2]), n = Math.max(1, Math.round(L / 1.5));
        const at = (p, q, u) => p.clone().lerp(q, u);
        for (let k = 0; k < n; k++) {
          // 板の継ぎ目は段ごとにずらす
          const off = (j % 2) * 0.5, u0 = Math.max(0, (k - off) / n), u1 = k === n - 1 ? 1 : (k + 1 - off) / n;
          const col = j === 1 ? '#d8b27c' : ['#7c3e1e', '#6a3218', '#8a4a24', '#5c2a14'][(i * 7 + j * 3 + k) % 4];
          quad(at(a[i], a[i2], u0), at(b[i], b[i2], u0), at(a[i], a[i2], u1), at(b[i], b[i2], u1), col);
          if (u0 > 0) quad(out(at(a[i], a[i2], u0), 0.012), out(at(b[i], b[i2], u0), 0.012), out(at(a[i], a[i2], u0 + 0.035 / L), 0.012), out(at(b[i], b[i2], u0 + 0.035 / L), 0.012), '#24100a');
        }
        quad(out(a[i], 0.014), out(a[i].clone().lerp(b[i], 0.13), 0.014), out(a[i2], 0.014), out(a[i2].clone().lerp(b[i2], 0.13), 0.014), '#24100a');
      }
    }
    // 船底と、甲板のまわりの厚い縁板
    const keel = ring(...rows[rows.length - 1]), top = ring(7.97, 1), inner = ring(7.97, 0.86), mid = new THREE.Vector3(19, 3.95, 34);
    for (let i = 0; i < 7; i++) { const i2 = (i + 1) % 7; tri([keel[i], mid, keel[i2]], '#4a2210'); quad(top[i], inner[i], top[i2], inner[i2], '#a86c3a'); }
    add(mesh(hull, m.hull));
    const beam = (p, q, R, col) => soft_.push(rod(p.toArray(), q.toArray(), R, col, 8));
    const w0 = ring(7.99, 1.012), w1 = ring(6.9, 1.045);
    for (let i = 0; i < 7; i++) { const i2 = (i + 1) % 7; beam(w0[i], w0[i2], 0.11, '#c89058'); beam(w1[i], w1[i2], 0.085, '#4a2410'); }
    // 船首の水切りと舵
    soft_.push(rod([19, 8.15, 26.15], [19, 4.3, 28.4], 0.16, '#4a2410', 8), bake(bx(0.16, 2.6, 0.9), '#5a2c14', [19, 5.4, 40.2]));
    // 帆のある側と船尾の手すり
    for (const [p, q] of [[[14.72, 29.6], [14.72, 39.9]], [[15.3, 40.35], [22.7, 40.35]]]) {
      const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.8);
      for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; soft_.push(rod([x, 7.95, z], [x, 8.78, z], 0.055, '#7a4420', 6), bake(sph(0.085, 6, 4), '#e0b060', [x, 8.82, z])); }
      soft_.push(rod([p[0], 8.7, p[1]], [q[0], 8.7, q[1]], 0.065, '#c89058', 8));
    }
    for (let x = 15.62; x < 22.9; x += 0.62) soft_.push(bake(bx(0.035, 0.008, 11.96), '#4a2612', [x, 8.004, 34]));
    for (let i = 0; i < 24; i++) soft_.push(bake(bx(0.6, 0.008, 0.035), '#4a2612', [15.32 + (i % 12) * 0.62, 8.004, 29 + ((i * 3.7) % 10)]));
    soft_.push(rod([19, 7.6, 28], [19, 8.5, 23.9], 0.12, '#8a5a34'));
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: clockU, night: nightU }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float time,night;varying vec2 p;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float d=length(p);vec2 q=p*10.;float r=d+(n(p*3.+4.)-.5)*.2+(n(p*9.)-.5)*.07;
 float w=n(q*1.3+vec2(time*.3,0.))+n(q*2.9-vec2(0.,time*.5))*.5;
 vec3 c=mix(vec3(.01,.34,.32),vec3(.0,.11,.2),d+(w-.75)*.35);
 c+=vec3(.3,.55,.5)*smoothstep(.07,0.,abs(w-.78))*.45+vec3(.04,.12,.14)*smoothstep(.8,1.2,w);
 vec2 g=vec2(q.x*3.+q.y*.6,q.y*4.5),i=floor(g);c+=vec3(.7,.8,.75)*step(.95,h(i))*smoothstep(.4,.05,length((fract(g)-.5)*vec2(.6,1.7)))*(.5+.5*sin(time*2.5+h(i)*40.));
 float ring=abs(length(p*vec2(1.9,1.25))-.62-.03*sin(time*2.+atan(p.y,p.x)*9.)-(w-.75)*.07);
 c=mix(c,vec3(.7,.82,.8),smoothstep(.07,0.,ring)*smoothstep(.35,.9,n(q*4.+time*.6)));
 c=mix(c,vec3(.07,.36,.3),smoothstep(.55,.9,r));c=mix(c,vec3(.75,.82,.76),smoothstep(.035,0.,abs(r-.91-.012*sin(time*1.7+atan(p.y,p.x)*11.)))*(.35+.65*n(q*3.+time*.4))*(1.-night*.8));c=mix(c,vec3(.13,.045,.03),smoothstep(.93,.95,r));c*=mix(vec3(1.),vec3(.25,.34,.8),night);gl_FragColor=vec4(c,smoothstep(1.01,.975,r)*.97*mix(1.,smoothstep(.98,.4,r),night));}` })); water.position.set(18.5, 4.5, 34.5); water.scale.set(10, 1, 10.5); add(fx(water));
    for (let i = 0; i < 44; i++) { const a = i / 44 * TAU + r() * 0.1, x = 18.5 + Math.cos(a) * (9.3 + r()), z = 34.5 + Math.sin(a) * (9.8 + r()); if (z < 27.5 || (x > 23.5 && z < 46)) continue; const R = 0.2 + r() * r() * 0.55; rocks.push(stone(R, RED[i % 4], [x, 4.42, z], [r() * 0.5, r() * 3, r() * 0.5], [1.2, 0.75, 1], R > 0.45 ? 2 : 1, 0.6)); }
    // 帆は道を隠さないよう、船の外側に張る
    const cloth = canvasTex(256, (g, S) => {
      const q = rng(53); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 6; i++) { const x = i * S / 6; const k = g.createLinearGradient(x, 0, x + S / 6, 0); k.addColorStop(0, 'rgba(120,90,70,.28)'); k.addColorStop(0.5, 'rgba(255,255,255,0)'); k.addColorStop(1, 'rgba(120,90,70,.1)'); g.fillStyle = k; g.fillRect(x, 0, S / 6, S); g.strokeStyle = 'rgba(90,60,44,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
      for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(140,110,90,.22)'; const x = q() * S * 0.8, y = q() * S * 0.8, a = 22 + q() * 26; g.fillRect(x, y, a, a * 0.8); g.setLineDash([4, 4]); g.strokeRect(x + 3, y + 3, a - 6, a * 0.8 - 6); g.setLineDash([]); }
      for (let i = 0; i < 3000; i++) { g.fillStyle = 'rgba(110,80,60,.16)'; g.fillRect(q() * S, q() * S, 1, 3); }
      for (const y of [0.28, 0.6]) { g.fillStyle = 'rgba(110,80,62,.3)'; g.fillRect(0, y * S, S, 4); for (let x = 8; x < S; x += S / 12) g.fillRect(x, y * S - 4, 3, 18); }
    });
    const sail = (x, z, h, w_, ry, col) => { const q = new THREE.PlaneGeometry(w_, h, 10, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w_ + 0.5, v = p.getY(i) / h + 0.5; p.setZ(i, Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.85 + 0.2) * 0.9); p.setX(i, p.getX(i) * (1 - v * 0.55)); } q.computeVertexNormals();
      const o = new THREE.Mesh(q, std({ color: col, map: cloth, roughness: 0.85, side: THREE.DoubleSide, emissive: lin(col).multiplyScalar(0.12) })); o.material.userData = { c: o.material.color.clone(), e: o.material.emissive.clone() }; finSails.push(o.material); o.position.set(x, 8.9 + h / 2, z); o.rotation.y = ry; o.castShadow = true; add(o); anim.push((t) => { o.scale.z = 1 + 0.18 * Math.sin(t * 2.1 + z); });
      soft_.push(rod([x, 7, z], [x, 9.3 + h, z], 0.13, '#8a5a34', 8)); };
    sail(14.2, 31.5, 4.4, 3.2, Math.PI / 2 + 0.25, '#f3e6c8'); sail(14.4, 37.6, 3.2, 2.4, Math.PI / 2 - 0.15, '#c8502c');
    const wind = Array.from({ length: 9 }, () => { const s = fx(new THREE.Mesh(bx(0.06, 0.02, 1.3), additive('#eafcff', 0.5))); add(s); return s; });
    anim.push((t) => wind.forEach((s, i) => { const k = (t * 0.55 + i * 0.117) % 1; s.position.set(15.9 + (i % 3) * 0.5, 8.35 + (i % 2) * 0.3, 28.6 + k * 7.6); s.material.opacity = Math.sin(k * Math.PI) * 0.55; }));
    // 樽、綱の輪、貝の籠
    for (const [x, z] of [[22.4, 28.7], [15.6, 39.4], [16.5, 39.4]]) soft_.push(bake(cyl(0.36, 0.36, 0.8, 12), '#9a6434', [x, 8.4, z]), bake(new THREE.TorusGeometry(0.37, 0.035, 6, 20), '#3a2a20', [x, 8.6, z], [Math.PI / 2, 0, 0]), bake(new THREE.TorusGeometry(0.37, 0.035, 6, 20), '#3a2a20', [x, 8.2, z], [Math.PI / 2, 0, 0]));
    for (let k = 0; k < 4; k++) soft_.push(bake(new THREE.TorusGeometry(0.5 - k * 0.1, 0.06, 6, 24), '#e3cf9a', [22.3, 8.05 + k * 0.07, 33], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 12; i++) gloss.push(bake(sph(0.2, 10, 6), i % 2 ? '#f4dcd0' : '#cfe0e4', [22.2 + r() * 0.6, 8.14 + (i > 7 ? 0.22 : 0), 30.4 + r() * 1.6], [r(), r() * 3, r()], [1.2, 0.35, 1]));
    for (const [x, z] of [[15.1, 28.2], [22.9, 40.1]]) { const lamp = new THREE.Mesh(sph(0.16), m.lamp); lamp.position.set(x, 9.1, z); add(lamp); soft_.push(rod([x, 8, z], [x, 8.95, z], 0.05, '#6a3c22')); const h = glow(2.4, 2.4, '#ffb060', 0.2); h.position.set(x, 8.03, z); add(h); }
  }
  // 船の下を泳ぐウミガメと魚
  {
    const list = [bake(sph(0.9, 14, 10), '#3f7a5a', [0, 0, 0], [0, 0, 0], [1, 0.35, 1.25]), bake(sph(0.32, 10, 8), '#8ab07a', [0, 0, 1.35])];
    for (const s of [-1, 1]) list.push(bake(sph(0.45, 8, 6), '#8ab07a', [s * 1.05, -0.05, 0.6], [0, s * 0.6, 0], [1.3, 0.12, 0.5]), bake(sph(0.3, 8, 6), '#8ab07a', [s * 0.8, -0.05, -0.9], [0, -s * 0.6, 0], [1.2, 0.12, 0.6]));
    const t1 = mesh(list, m.soft, false); add(t1);
    const fish = new THREE.InstancedMesh(bake(cone(0.16, 0.6, 6), '#ffd060', [0, 0, 0], [Math.PI / 2, 0, 0]), m.gloss, 14); fish.frustumCulled = false; add(fish);
    anim.push((t) => {
      const a = t * 0.18; t1.position.set(25 + Math.cos(a) * 2.5, 4.7, 31 + Math.sin(a) * 4); t1.rotation.y = -a;
      for (let i = 0; i < 14; i++) { const b = t * 0.5 + i * 0.22; O.position.set(12.5 + Math.cos(b) * (2.4 + i % 3 * 0.4), 4.65, 40 + Math.sin(b) * (2.6 + i % 4 * 0.3)); O.rotation.set(0, -b, 0); O.scale.set(1, 0.6, 1); O.updateMatrix(); fish.setMatrixAt(i, O.matrix); }
      fish.instanceMatrix.needsUpdate = true;
    });
  }

  // 入り江の流木と岩、干潟のまわりの小石
  for (let i = 0; i < 60; i++) { const s = 0.22 + r() * r() * 0.7, side = i % 2; rocks.push(stone(s, ['#a03c24', '#c0502c', '#7a2c20'][i % 3], [side ? 27 + r() * 13 : 26.6 - r(), 4.2 - r() * 0.6, side ? (r() < 0.5 ? 31.4 - r() : 44.6 + r() * 0.6) : 32 + r() * 12], [r() * 0.6, r() * 3, r() * 0.6], [1.15, 0.85, 1], s > 0.5 ? 2 : 1, 0.6)); }
  for (let i = 0; i < 26; i++) soft_.push(bake(sph(0.08, 6, 4), ['#fff0e0', '#e8a890'][i % 2], [29 + r() * 10, 5.02, 32.5 + r() * 11], [0, r() * 3, 0], [1.4, 0.45, 1]));

  // マングローブ
  {
    const crown = [], roots = [];
    for (let i = 0; i + 1 < CHANNEL.length; i++) {
      const [ax, ay, az] = CHANNEL[i], [b, c, d] = CHANNEL[i + 1], dx = b - ax, dz = d - az, l = Math.hypot(dx, dz);
      for (let s = 0; s < l; s += 1.15) for (const side of [-1, 1]) {
        const k = s / l, q = side * (2.7 + r() * 2.6), x = ax + dx * k - dz / l * q, z = az + dz * k + dx / l * q, y = ay + (c - ay) * k - 0.9 - r() * 0.7 - (Math.abs(q) - 2.7) * 0.3;
        if (x < 41.5 || z > 55.5) continue;
        for (let n = 0; n < 5; n++) { const a = n * 1.256 + r(), mid = [x + Math.cos(a) * 0.45, GROUND + 0.95 + r() * 0.3, z + Math.sin(a) * 0.45]; roots.push(rod([x + Math.cos(a) * 0.8, GROUND, z + Math.sin(a) * 0.8], mid, 0.05, '#8a6248', 4, 0.07), rod(mid, [x, GROUND + 1.5 + (n % 2) * 0.3, z], 0.07, '#8a6248', 4, 0.09)); }
        roots.push(rod([x, GROUND + 1.3, z], [x, y - 0.3, z], 0.12, '#7a5642', 5));
        for (let n = 0; n < 3; n++) { const e = [x + (r() - 0.5) * 1.1, y - r() * 0.45 + 0.1, z + (r() - 0.5) * 1.1]; roots.push(rod([x, y - 0.6, z], e, 0.06, '#8a6248', 4, 0.03)); leaves(crown, e, [0.68, 0.4, 0.68], 64, 0.27, ['#1f7450', '#35945a', '#1a6450', '#54a454'], r); }
      }
    }
    add(mesh(crown, m.leaf), mesh(roots, m.wood, false));
  }

  // 干潟。空を映す水鏡、月の映る帯、玉の映り込み、トビハゼ
  {
    const sand = fx(new THREE.Mesh(new THREE.PlaneGeometry(34, 34).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { ...U, time: clockU }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 q;varying vec4 cp;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);cp=gl_Position;}',
      fragmentShader: MUD + `varying vec2 q;varying vec4 cp;
void main(){
 vec2 w=q+vec2(60.,63.);
 float out_=length(max(abs(q)-5.6,0.))+(n(w*.45)-.5)*3.+(n(w*1.6)-.5)*1.2;
 float al=smoothstep(8.5,2.5,out_);
 vec3 c=mudf(w,clamp((.5-cp.y/cp.w)/1.4,0.,1.));
 gl_FragColor=vec4(c,al);}` })));
    sand.position.set(60, 0.812, 63); add(sand);
    // 水際の貝と小石
    for (let i = 0; i < 44; i++) {
      const side = i % 4, k = (r() - 0.5) * 13.5, o = 5.7 + r() * r() * 2.6, x = 60 + (side < 2 ? k : side === 2 ? o : -o), z = 63 + (side < 2 ? (side ? o : -o) : k);
      if (Math.abs(x - z + 3) < 3.2 && z < 60) continue;
      flat.push(bake(sph(0.04 + r() * r() * 0.1, 7, 5), ['#9aa2c4', '#666f9a', '#474e78', '#8e7890'][i % 4], [x, 0.82, z], [0, r() * 3, 0], [1.35, 0.45, 1]));
    }
    const mirror = new THREE.Group(); const a = glow(0.75, 1.9, '#e8fbff', 0.7), b = glow(0.9, 0.35, '#2bd0c0', 0.7); a.position.z = 0.55; b.position.z = 0.55; b.position.y = 0.004; mirror.add(a, b); mirror.rotation.y = Math.PI / 4; add(mirror);
    anim.push((t, w) => {
      const on2 = w.ball.x > 54.2 && w.ball.x < 65.8 && w.ball.z > 57.2 && w.ball.z < 68.8 && w.ball.y < 1.8;
      mirror.visible = on2; if (on2) mirror.position.set(w.ball.x + 0.12, 0.82, w.ball.z + 0.12);
    });
    const hop = [[55, 67.6], [65, 62], [56, 62.6], [59, 68]].map(([x, z], i) => {
      const list = [bake(sph(0.16, 10, 8), '#6a6248', [0, 0.1, 0], [0, 0, 0], [0.8, 0.7, 2]), bake(cone(0.13, 0.32, 4), '#4a8aa0', [0, 0.15, -0.38], [-1.4, 0, 0], [0.3, 1, 1]), bake(sph(0.065, 8, 6), '#e8e0b0', [0.07, 0.22, 0.24]), bake(sph(0.065, 8, 6), '#e8e0b0', [-0.07, 0.22, 0.24])];
      const f = mesh(list, m.soft); add(f); const ring = fx(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 28).rotateX(-Math.PI / 2), additive('#cfefff', 0))); ring.position.set(x, 0.815, z); add(ring); return { f, ring, x, z, i };
    });
    anim.push((t) => hop.forEach((q) => { const u = (t * 0.33 + q.i * 0.29) % 1, j = u < 0.22 ? u / 0.22 : 1, y = Math.sin(j * Math.PI), a = q.i * 2.1 + Math.floor(t * 0.33 + q.i * 0.29); q.f.position.set(q.x + Math.cos(a) * 0.6 * (j - 0.5), 0.8 + y * 0.8, q.z + Math.sin(a) * 0.6 * (j - 0.5)); q.f.rotation.set(-Math.cos(j * Math.PI) * 0.7 * (u < 0.22), -a + Math.PI / 2, 0); const v = u >= 0.22 ? (u - 0.22) / 0.4 : 1; q.ring.scale.setScalar(0.2 + v * 0.8); q.ring.material.opacity = v < 1 ? (1 - v) * 0.5 : 0; }));
  }
  // 段のきらめきと、段が固まる時計
  {
    add(moonDisc());
    let t0 = null;
    const spark = new THREE.InstancedMesh(ico(0.07), additive('#fff0c0', 0.9), 40); fx(spark); spark.frustumCulled = false; add(spark);
    anim.push((t, w) => {
      if (w.t < 0.5) t0 = null;
      const b = w.ball;
      if (t0 === null && b.x > 53.5 && b.x < 66.5 && b.z > 56.5 && b.z < 69.5 && b.y < 2) t0 = w.t;
      stairU.value = w.checkIndex >= 5 ? 99 : t0 === null ? -1 : w.t - t0;
      for (let i = 0; i < 40; i++) {
        const front = stairU.value < 0 ? 0 : 26, k = (t * 0.7 + i * 0.173) % 1, q = front / 1.45 + (i % 5) * 0.2 - 0.6, j = clamp(q / 3, 0, 5.999), n = Math.floor(j), f = j - n, A = STAIR[n], B = STAIR[n + 1];
        O.position.set(A[0] + (B[0] - A[0]) * f + Math.sin(i * 7.3) * 1.5, A[1] + (B[1] - A[1]) * f + k * 1.4, A[2] + (B[2] - A[2]) * f - Math.sin(i * 7.3) * 1.5); O.rotation.set(t * 3, i, 0); O.scale.setScalar(Math.sin(k * Math.PI) * ease(2.2, 2.9, phase) * (stairU.value < 0 ? 0 : 0.8)); O.updateMatrix(); spark.setMatrixAt(i, O.matrix);
      }
      spark.instanceMatrix.needsUpdate = true;
    });
  }

  // 月の面
  {
    const capG = new THREE.SphereGeometry(7.4, 96, 24, 0, TAU, 0, Math.PI / 2), cp = capG.attributes.position, cc = [];
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), t = y / 7.4, k = 1 + (noise3(x * 0.8, y * 0.8, z * 0.8) - 0.5) * 0.09 * clamp(t * 4); cp.setXYZ(i, x * k, y * k, z * k); const c = lin('#d0d2e0').lerp(lin('#4a5690'), clamp(t * 1.3 + noise3(x * 0.5, y * 0.5, z * 0.5) - 0.6));
      // 横腹のくぼみ。底は暗く、下のふちは光る
      for (let h = 0; h < 11; h++) { const a = h * 2.4, e = 0.16 + 0.55 * hash3(h, 3, 1), size = 0.6 + 1.1 * hash3(h, 5, 2), hx = Math.cos(a) * Math.cos(e) * 7.4, hy = Math.sin(e) * 7.4, hz = Math.sin(a) * Math.cos(e) * 7.4, l = Math.hypot(x - hx, y - hy, z - hz) / size; if (l < 1.5) { const lip = Math.exp(-((l - 1.05) ** 2) * 18), bowl = l < 1 ? 1 - l * l : 0, d = 1 + (lip * 0.02 - bowl * 0.045) * size; cp.setXYZ(i, cp.getX(i) * d, cp.getY(i) * d, cp.getZ(i) * d); c.multiplyScalar(1 - bowl * (y > hy ? 0.5 : 0.12) + lip * (y > hy ? 0.3 : -0.1)); } }
      cc.push(c.r, c.g, c.b); }
    capG.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); capG.computeVertexNormals();
    const cap = new THREE.Mesh(capG, m.moonball); cap.rotation.x = Math.PI; cap.position.set(27.4, 10.52, 49); cap.scale.set(1, 0.62, 0.92); add(cap);
    const ground_ = regolith(r), face = new THREE.Mesh(ground_.geometry, m.moonball); face.position.set(27.4, 10.52, 49); face.scale.set(1, 1, 0.92); face.receiveShadow = true; add(face); moonParts.push(face);
    const decal = fx(new THREE.Mesh(new THREE.PlaneGeometry(7, 8).rotateX(-Math.PI / 2), std({ map: craterArt(r), transparent: true, depthWrite: false, roughness: 0.95, emissive: lin('#14182c') }))); decal.position.set(27.5, 11.006, 49); decal.receiveShadow = true; add(decal); moonParts.push(decal);
    const rim = [], free = (x, z) => !(x > 30.6 && z > 46.5 && z < 51.5) && !(x > 23.3 && x < 31.7 && z > 44.3 && z < 53.7);
    for (let i = 0; i < 16; i++) {
      const a0 = i / 16 * TAU + r() * 0.3, q0 = i < 11 ? 6.4 + r() * 0.8 : 4.2 + r() * 2;
      for (let j = 0, n = 1 + Math.floor(r() * 4.5); j < n; j++) {
        const a = a0 + (j ? (r() - 0.5) * 0.26 : 0), q = q0 + (j ? (r() - 0.5) * 0.7 : 0), lx = Math.cos(a) * q, lz = Math.sin(a) * q, x = 27.4 + lx, z = 49 + lz * 0.92; if (!free(x, z)) continue;
        const s = j ? 0.06 + r() * r() * 0.16 : 0.2 + r() * r() * 0.36;
        rim.push(stone(s, ['#b4b8ce', '#8e94b4', '#d0ced4', '#767ca4'][Math.floor(r() * 4)], [x, 10.52 + ground_.hgt(lx, lz) + s * 0.2, z], [r() * 0.6, r() * TAU, r() * 0.6], [1 + r() * 0.6, 0.55 + r() * 0.6, 1], s > 0.42 ? 2 : 1, 0.85));
      }
    }
    // 床の縁をまたぐ小石
    for (let i = 0; i < 130; i++) {
      const side = i % 4, u = r() * 8, off = (r() - 0.35) * 0.7, x = side < 2 ? 24 + u * 0.875 : side === 2 ? 23.4 - off : 31 + off, z = side < 2 ? (side ? 53 + off : 45 - off) : 45 + u;
      if (side === 3 && z > 46.5 && z < 51.5) continue;
      const s = 0.03 + r() * r() * r() * 0.13;
      rim.push(stone(s, ['#b4b8ce', '#8e94b4', '#d0ced4'][Math.floor(r() * 3)], [x, 11 + s * 0.25, z], [r() * 0.6, r() * TAU, r() * 0.6], [1 + r() * 0.6, 0.5 + r() * 0.5, 1], 0, 0.9));
    }
    const stones = mesh(rim, m.moonrock); add(stones); moonParts.push(cap, stones);
    const halo = fx(new THREE.Mesh(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), additive('#8fb0ff', 0.16, { map: (soft ||= disc()) }))); halo.position.set(27.4, 8.4, 49); add(halo); moonParts.push(halo);
    // 小さな舟。月の海へ出る支度
    const boat = [bake(sph(0.7, 16, 10), '#a8522c', [0, 0.34, 0], [0, 0, 0], [0.55, 0.45, 1.5]), bake(bx(0.62, 0.06, 1.8), '#e8cfa0', [0, 0.52, 0]), rod([0, 0.5, 0.05], [0, 2.1, 0.05], 0.045, '#7a4a28'), bake(bx(0.2, 0.05, 0.5), '#7a4a28', [0, 0.6, -0.4])];
    const sl = new THREE.BufferGeometry(); sl.setAttribute('position', new THREE.Float32BufferAttribute([0, 2.05, 0, 0, 0.75, 0, 0, 0.75, -0.95], 3)); sl.computeVertexNormals(); boat.push(bake(sl, '#fff2d8'), bake(sl, '#d8462c', [0, 0, 0.12], [0, Math.PI, 0], [1, 0.75, 0.8]));
    const bm = new THREE.Mesh(mergeGeometries(boat), std({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: lin('#1a0e08') })); bm.castShadow = true; bm.position.set(25, 11, 45.9); bm.rotation.y = Math.PI / 4 + 1.5; bm.scale.setScalar(0.85); add(bm); moonParts.push(bm);
    const lamp = new THREE.Mesh(sph(0.12), m.lamp); lamp.position.set(26, 11.55, 45.6); add(lamp); const lh = glow(2.4, 2.4, '#ffb060', 0.3); lh.position.set(26, 11.03, 45.8); add(lh); moonParts.push(lamp, lh);
  }

  add(mesh(flat, m.flat), mesh(soft_, m.soft), mesh(gloss, m.gloss), mesh(rocks, m.rock, false), mesh(wood, m.wood), mesh(leaf, m.leaf), mesh(grass, m.leaf, false));
}

// 時刻ごとの色
const COL = {
  top: ['#2a74d6', '#7a70b8', '#0e1c5c', '#0a1444', '#040a24'], hor: ['#bfe6f4', '#ffb294', '#4a4c94', '#4a3c7c', '#24406e'],
  land: ['#8e4a34', '#74261e', '#3c1c2c', '#2a1622', '#2c2034'], sea: ['#0fa596', '#14707e', '#0c3a5c', '#08264a', '#0a3058'],
  sun: ['#fff2dc', '#ff8a44', '#90a0ee', '#a8b4f0', '#c4d8ff'], sky: ['#cfe4ff', '#ffb090', '#6c7cc0', '#6c74b8', '#7088c8'], gnd: ['#a07060', '#a04838', '#40304c', '#2e2c4c', '#2c3050'],
};
const POW = [3, 3, 1.7, 1.5, 1.9], ENV = [0.6, 0.55, 0.45, 0.4, 0.45], RIM = [0.8, 1.6, 2, 2.2, 2.2], GLOW = [0.22, 0.34, 0.42, 0.5, 0.5];
const POS = [[-20, 30, 24], [-30, 13, 14], [-14, 24, 22], [-16, 26, 4], [12, 30, 22]];
const RGB = Object.fromEntries(Object.entries(COL).map(([k, v]) => [k, v.map(lin)]));
let shifted = false;
function mood(t, w, { sun, rim, fill, haze, bloom, scene, dust, ball, camera }) {
  const b = ball.position; let best = 1e9, p = 0;
  for (let i = 0; i + 1 < ROUTE.length; i++) {
    const [x, y, z, k] = ROUTE[i], [x2, y2, z2, k2] = ROUTE[i + 1], dx = x2 - x, dy = y2 - y, dz = z2 - z, f = clamp(((b.x - x) * dx + (b.y - y) * dy + (b.z - z) * dz) / (dx * dx + dy * dy + dz * dz)), d = (b.x - x - dx * f) ** 2 + (b.y - y - dy * f) ** 2 + (b.z - z - dz * f) ** 2;
    if (d < best) { best = d; p = k + (k2 - k) * f; }
  }
  phase = p;
  const i = Math.min(3, Math.floor(p)), f = p - i, at = (a) => a[i] + (a[i + 1] - a[i]) * f, col = (to, a) => to.copy(a[i]).lerp(a[i + 1], f);
  for (const k of ['top', 'hor', 'land', 'sea']) col(U[k].value, RGB[k]);
  const night = ease(1.3, 2.6, p);
  U.time.value = t; U.aspect.value = camera.aspect; U.night.value = night; U.rise.value = ease(2.3, 2.85, p); U.silver.value = ease(3.3, 4, p);
  U.moonOn.value = ease(2.25, 2.5, p) * (1 - ease(3.75, 3.95, p)); U.mirror.value = ease(2.2, 2.9, p); U.shift.value = (b.x - b.z) * 0.004;
  clockU.value = t; nightU.value = night; 
  // 干潟と段では視界を上へ開け、水平線の月、水の光の帯、段、玉を縦に並べる
  const down = 0.24 * ease(2.3, 2.8, p) * (1 - ease(3.5, 3.85, p)), view_ = camera.view;
  if (view_?.enabled && (down > 0 || shifted)) { view_.offsetY = view_.fullHeight * (0.07 - down); camera.updateProjectionMatrix(); }
  shifted = down > 0;
  col(sun.color, RGB.sun); sun.intensity = at(POW); sun.position.set(...POS[i].map((v, n) => v + (POS[i + 1][n] - v) * f));
  if (rim) rim.intensity = at(RIM);
  if (fill) { fill.intensity = 0.35 + 0.35 * night; col(fill.color, RGB.sky); col(fill.groundColor, RGB.gnd); }
  col(haze.color, RGB.hor); haze.near = 12; haze.far = 70;
  if (scene) scene.environmentIntensity = at(ENV);
  if (bloom) bloom.strength = at(GLOW);
  const mm = materials(), up = p > 2.3, tint = (m, c) => m.color.set('#ffffff').lerp(lin(c), night);
  tint(mm.bed, '#a8b0dc'); tint(mm.wall, '#b4bce8'); tint(mm.main, '#bcc4ec'); tint(mm.sides.main, '#8c90c0');
  // 締めは奥を夜の青に沈め、月の白さをいちばん明るくする
  moonU.value = 0.8 * night;
  const fin = ease(3.45, 3.95, p), deep = lin('#1a2450');
  finU.value = fin;
  for (const x of [mm.rock, mm.cliff, mm.flat, mm.hull, mm.soft, mm.gloss, mm.wood, mm.leaf, mm.table, mm.sides.table, mm.sides.petal, mm.petal]) x.color.set('#ffffff');
  mm.sides.table.color.set('#6b3a20'); mm.sides.petal.color.set('#24424c');
  for (const x of [mm.rock, mm.cliff, mm.flat, mm.hull, mm.soft, mm.gloss, mm.wood, mm.leaf, mm.bed, mm.wall, mm.main, mm.sides.main, mm.table, mm.sides.table, mm.sides.petal, mm.petal]) x.color.lerp(deep, fin);
  // 船は沈めきらず、月あかりの青を足す
  for (const x of [mm.hull, mm.soft, mm.table, mm.sides.table]) x.color.lerp(lin('#c8d4ff'), 0.55 * fin);
  for (const x of [mm.hull, mm.soft]) x.emissive.set('#000000').lerp(lin('#1c2850'), fin);
  for (const x of finSails) { x.color.copy(x.userData.c).lerp(deep, fin); x.emissive.copy(x.userData.e).multiplyScalar(1 - fin); }
  dust.material.opacity = 0.75 * (1 - 0.9 * night); for (const o of moonParts) o.visible = up; mm.cloud.visible = up; mm.sides.cloud.visible = up;
  mm.petal.emissive.copy(U.hor.value).lerp(U.top.value, 0.7).multiplyScalar(0.55);
}

export default {
  ground: GROUND, dust: [0.08, 0.5, '#ffe4c0'],
  floor: { main: ['#ffffff', '#f8e8de'], bed: ['#ffffff', '#fbf3ea'], wall: ['#ffffff', '#ecd8d0'], table: ['#ffffff', '#f0e0cc'], petal: ['#ffffff', '#cfe0ea'], cloud: ['#ffffff', '#ffffff'] },
  trim: null, rail: { color: '#a9462a', roughness: 0.6 },
  skirt: (w) => (w.a && w.a[1] > 5 && w.a[0] >= 39.5 && w.a[0] <= 46.5 && w.a[2] >= 42.5 && w.a[2] <= 49.5 ? 0.6 : { main: 30, bed: 30, wall: 30, table: 0.9, cloud: 0.6, petal: 0.5 }[!w.cell.mat || w.cell.mat === 'floor' ? 'main' : w.cell.mat] ?? 0.7),
  mat: (n) => materials()[n] || materials().main,
  side: (n) => { const s = materials().sides; return s[n] || s.main; },
  sheet: (s) => (s.skin === 'stair' ? stair(s) : channel(s)),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  rails, check, goal, build, mood,
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#2a4a78'], [0.55, '#f08a55'], [1, '#8a3a22']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H); },
};
