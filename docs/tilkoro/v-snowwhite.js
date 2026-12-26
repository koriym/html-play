// 面「白雪姫」の見た目。鏡の間・黒い森・小人の家・宝石の坑道・毒りんご・朝の山を、玉の居場所に合わせた光でつなぐ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k), blend = (a, b, k) => col(a).lerp(col(b), clamp(k));
const APPLE = [52.2, 13.3, 19.8, 3.7], COFFIN = [80.6, 9.6, 25.5], POND = 3.3;
const BED = (i) => [8.8 + 1.75 * i, 16.6 - 0.48 * i];
// 鏡の間の炎（燭台と壁の灯り）
const FLAMES = [[1.1, 32.6, 0.45], [2.7, 32.6, 0.45], [8.3, 32.6, 0.45], [9.9, 32.6, 0.45], [0.45, 32.6, 2], [0.45, 32.6, 4.5], [0.45, 32.6, 7], [7.5, 31.78, 6.5], [1.5, 31.78, 5.5], [8.5, 31.78, 2.5]];

// ---- 材質の共通部品 ----
const U = { uBall: { value: new V3(0, 99, 0) }, uBallL: { value: new V3() }, uAxis: { value: new V3(0, 1, 0) }, uCamL: { value: new V3() }, uLamp: { value: 0 }, uT: { value: 0 }, uMagic: { value: 0 }, uBloom: { value: -1 }, uFire: { value: FLAMES.map((f) => new V3(...f)) }, uFog: { value: new THREE.Color() } };
const NOISE = `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.55+vn(p*2.1+3.)*.29+vn(p*4.3+9.)*.16; }`;
// 鏡の間を1本の光線で見た色。磨いた床と大鏡が、玉・炎・窓を映すのに使う
const HALL = `uniform vec3 uBallL,uAxis,uCamL,uFire[${FLAMES.length}]; uniform float uMagic;
vec3 hall(vec3 o, vec3 d){
  vec3 c=vec3(.006,.004,.009), P; float T=1e3,t;
  if(d.y<-.001){ t=(30.-o.y)/d.y; P=o+d*t; if(t>0.&&P.x>0.&&P.x<11.&&P.z>0.&&P.z<9.){ T=t; c=vec3(.016,.014,.022)*(.8+.4*fract(sin(dot(floor(vec2(P.x*.5,P.z)),vec2(12.9,78.2)))*43758.5)); } }
  if(d.z<-.001){ t=-o.z/d.z; P=o+d*t; if(t>.05&&t<T&&P.x>-.2&&P.x<11.&&P.y>30.&&P.y<37.){ T=t; c=vec3(.02,.022,.036)*(.7+.6*step(.5,fract(P.y*1.25))); float e=length((P.xy-vec2(5.5,33.3))/vec2(1.75,2.4)); c=mix(c,mix(vec3(.2,.34,.62),vec3(.55,.75,1.),uMagic*(.5+.5*sin(e*14.-4.))),1.-smoothstep(.9,1.,e)); c+=vec3(.85,.55,.2)*.55*smoothstep(.1,.0,abs(e-1.14)); c+=vec3(.1,.004,.01)*smoothstep(1.2,1.35,e)*smoothstep(1.7,1.4,e); } }
  if(d.x<-.001){ t=-o.x/d.x; P=o+d*t; if(t>.05&&t<T&&P.z>-.2&&P.z<9.&&P.y>30.&&P.y<37.){ T=t; float q=abs(fract(P.z/2.25)-.5); c=vec3(.02,.022,.036)*(.7+.6*step(.5,fract(P.y*1.25))); float w=(1.-smoothstep(.26,.29,q+.12*max(0.,P.y-34.6)))*step(31.1,P.y)*step(P.y,36.2); c=mix(c,vec3(.2,.36,.8)*(.55+.45*smoothstep(31.,36.,P.y)),w); } }
  for(int i=0;i<${FLAMES.length};i++){ vec3 q=uFire[i]-o; float b=dot(q,d); if(b>.05&&b<T+.6){ float e=dot(q,q)-b*b; c+=vec3(1.,.55,.18)*(1.8*exp(-e*55.)+.2*exp(-e*4.)); } }
  vec3 q=uBallL-o; float b=dot(q,d), e=dot(q,q)-b*b;
  if(b>0.&&e<.09&&b<T){ vec3 n=normalize(o+d*(b-sqrt(.09-e))-uBallL); c=mix(vec3(.8,.02,.04),vec3(.95,.86,.76),step(abs(dot(n,uAxis)),.3))*(.3+.7*max(0.,dot(n,normalize(vec3(-.35,1.,.5))))); }
  return c;
}`;
// 玉の灯りで照る材質。tint は地の色、glow は光と法線に手を入れる GLSL
function lit(m, { decl = '', tint = '', glow = '', k = 1 } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vL;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvL = q.xyz; vW = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vL; uniform vec3 uBall; uniform float uLamp, uT;${NOISE}\n${decl}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ ${tint} }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec3 l = (viewMatrix * vec4(uBall + vec3(0., .75, 0.), 1.)).xyz + vViewPosition; float D = length(l); totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .72, .46) * uLamp * ${k.toFixed(2)} * (.35 + .65 * max(0., dot(normal, l / D))) * 3. / (1. + D * D * .2); ${glow} }`);
  };
  m.customProgramCacheKey = () => `sw|${k}|${decl.length}|${tint}|${glow}`;
  return m;
}
const FACET = 'vec3 V = normalize(vViewPosition); vec3 q = refract(-V, normal, .5); float s = vn(vL * 2.6 + (vec4(q, 0.) * viewMatrix).xyz * 2.4), f = 1. - abs(dot(normal, V)); totalEmissiveRadiance += diffuseColor.rgb * (.1 + .5 * f * f + 2.4 * pow(s, 4.));';
const GLOSS = 'vec3 V = normalize(vViewPosition), q = reflect(-V, normal); float w = smoothstep(-.66, -.6, q.x) * smoothstep(-.14, -.2, q.x) * smoothstep(.36, .42, q.y) * smoothstep(.86, .8, q.y) * smoothstep(.008, .02, abs(q.x + .4)) * smoothstep(.008, .02, abs(q.y - .61)); totalEmissiveRadiance += vec3(1., .96, .92) * w * .6;';
const paint = (o, h) => lit(phys({ vertexColors: true, ...o }), h);
const matte = () => paint({ roughness: 0.82 }), glossy = () => paint({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 }), golden = () => paint({ roughness: 0.24, metalness: 1 });
const crystal = () => paint({ roughness: 0.06, clearcoat: 1, flatShading: true }, { glow: FACET });
const ember = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

// ---- 形をまとめる道具 ----
const tidy = (g) => { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
const facet = (g) => { g = tidy(g); g.computeVertexNormals(); return g; };
const dye = (g, c) => {
  g = tidy(g); const p = g.attributes.position, m = g.attributes.normal, n = p.count, a = new Float32Array(n * 3), q = new THREE.Color();
  for (let i = 0; i < n; i++) { if (typeof c === 'function') q.set(c(p.getX(i), p.getY(i), p.getZ(i), m.getY(i))); else if (!i) q.set(c); a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; }
  g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g;
};
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler();
class Pile {
  constructor() { this.m = new Map(); }
  push(mat, g) { if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this; }
  add(mat, g, c, x = 0, y = 0, z = 0, r = 0, s = 1) {
    M4.compose(new V3(x, y, z), QT.setFromEuler(EU.set(...(Array.isArray(r) ? r : [0, r, 0]))), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
    return this.push(mat, dye(g, c).applyMatrix4(M4));
  }
  put(make, x, y, z, r = 0, s = 1) {
    const p = new Pile(); make(p); const k = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(Array.isArray(r) ? r : [0, r, 0]))), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
    for (const [m, l] of p.m) for (const g of l) this.push(m, g.applyMatrix4(k)); return this;
  }
  pour(to, cast = true) {
    for (const [mat, all] of this.m) { const cells = new Map(), n = all.reduce((a, g) => a + g.attributes.position.count, 0);
      for (const g of all) { let k = 0; if (n > 7000) { g.computeBoundingBox(); const b = g.boundingBox; k = Math.floor((b.min.x + b.max.x) / 36) + '|' + Math.floor((b.min.z + b.max.z) / 36) + (Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) < 2.1 ? 's' : ''); } if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); }
      for (const [k, l] of cells) { const m = new THREE.Mesh(mergeGeometries(l), mat), fx = !!mat.userData.fx; m.castShadow = cast && !String(k).endsWith('s') && !fx && !mat.isMeshBasicMaterial && !mat.userData.noCast; m.receiveShadow = !fx; m.userData.fx = fx; to.add(m); } }
    return to;
  }
}
const coarse = (R) => (R < 0.3 ? 0.42 : R < 0.8 ? 0.55 : 0.85), seg = (n, k, min) => Math.max(Math.min(n, min), Math.round(n * k));
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cy = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, seg(n, coarse(Math.max(a, b)), 5)), sp = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, seg(a, coarse(r), 5), seg(b, coarse(r), 4)), tr = (R, r, a = 8, b = 28, k = TAU) => new THREE.TorusGeometry(R, r, seg(a, coarse(R), 4), seg(b, coarse(R), 10), k), ln = (p, n = 20) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), n);
// 先細りのねじれた枝・幹・根
const limb = (pts, r0, r1, n = 12, m = 7, knob = 0.16, twist = 2) => {
  n = seg(n, r0 < 0.2 ? 0.38 : 0.45, 4); m = seg(m, r0 < 0.35 ? 0.5 : 0.62, 4);
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), f = c.computeFrenetFrames(n, false), P = c.getSpacedPoints(n), pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const a = j / m * TAU, R = mix(r0, r1, (i / n) ** 0.8) * (1 + knob * Math.sin(a * 3 + i * 0.5 * twist) + knob * 0.5 * Math.sin(i * 1.9 + a)), N = f.normals[i], B = f.binormals[i], x = Math.cos(a) * R, y = Math.sin(a) * R;
    pos.push(P[i].x + N.x * x + B.x * y, P[i].y + N.y * x + B.y * y, P[i].z + N.z * x + B.z * y); uv.push(j / m, i / n * 3);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const rock = (r, R, flat = 0.75) => { const g = new THREE.IcosahedronGeometry(R, R > 1.9 ? 2 : 1), p = g.attributes.position, h = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(), s = h[k] ||= 0.72 + r() * 0.5; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * flat, p.getZ(i) * s); } return round(g); };
// 角を丸める: 法線を中心からの向きに寄せる
const round = (g, flat = 1) => { g = tidy(g); g.computeVertexNormals(); const p = g.attributes.position, m = g.attributes.normal, a = new V3(), b = new V3(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).normalize(); b.fromBufferAttribute(m, i).lerp(a, 0.72).normalize(); m.setXYZ(i, b.x, b.y, b.z); } return g; };
// 角の丸い箱(超楕円体)。nick は欠けの深さ
const soft = (w, h, d, e = 0.28, a = 20, b = 12, nick = 0) => {
  const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position, f = (v) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = Math.atan2(z, x), c = Math.hypot(x, z), u = f(Math.cos(t)) * f(c), v = f(Math.sin(t)) * f(c), q = f(y); const k = 1 - nick * Math.max(0, Math.sin(x * 9 + z * 5) * Math.sin(y * 7 - z * 8) * Math.sin(x * 4 - y * 6 + 2)) * 2.2; p.setXYZ(i, u * w / 2 * k, q * h / 2 * k, v * d / 2 * k); }
  g.computeVertexNormals(); return g;
};
// 積もった雪: 上はなだらかに盛り上がり、縁は丸く垂れる
const snowpad = (w, th, d, seed = 0, a = 34, b = 16) => {
  const g = soft(w, th, d, 0.45, a, b), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ex = Math.abs(x) / (w / 2), ez = Math.abs(z) / (d / 2), edge = Math.max(ex, ez) ** 3, s = x * 3.1 + z * 2.3 + seed;
    const hang = Math.max(0, Math.sin(s * 1.7) * Math.sin(x * 5.3 - z * 4.1 + seed)) * th * 1.3 * edge, hill = th * (0.3 * Math.sin(x * 2.2 + seed) * Math.sin(z * 2.7 + 1) + 0.3 * (1 - ex * ex) * (1 - ez * ez));
    p.setY(i, y > 0 ? y * (1 + 0.25 * Math.sin(s)) + hill : y * 0.6 - hang); }
  g.computeVertexNormals(); return g;
};
const shard = (R, h) => mergeGeometries([facet(cy(R, R * 0.82, h * 0.72, 6).translate(0, h * 0.36, 0)), facet(cy(0, R, h * 0.28, 6).translate(0, h * 0.86, 0))]);
const snowy = (base, dark, at = 0.55) => (x, y, z, n) => (n > at ? blend('#e8eefc', '#b9c8ea', (1 - n) * 2) : blend(base, dark, 0.5 + 0.5 * Math.sin(x * 5 + z * 7 + y * 3)));
const BARK = snowy('#2b2936', '#15131c', 0.62), STONE = snowy('#3a3644', '#1c1a24', 0.5), CRAG = snowy('#4a4560', '#1f1c2b', 0.62);
// 岩にかぶる雪: 縁に厚みを持たせ、ところどころ垂らす
const cap = (R, r) => {
  const m = R < 0.5 ? 9 : R < 1 ? 12 : 16, S = [[0.78, -0.2], [0.97, -0.16], [1.07, 0.04], [0.96, 0.24], [0.66, 0.43], [0.32, 0.54]], P = [0, R * 0.58, 0], I = [], f = r() * 6, h = r() * 6;
  S.forEach(([d, y], j) => { for (let i = 0; i < m; i++) { const a = i / m * TAU, k = 1 + 0.1 * Math.sin(a * 2 + f) + 0.06 * Math.sin(a * 5 + h); P.push(Math.sin(a) * d * k * R, (y - 0.3 * d * d * d * (0.5 + 0.5 * Math.sin(a * 3 + h)) * (j > 0 && j < 3 ? 1 : 0.4)) * R, Math.cos(a) * d * k * R); const o = 1 + j * m, e = (i + 1) % m; if (j < S.length - 1) I.push(o + i, o + e, o + m + e, o + i, o + m + e, o + m + i); else I.push(o + i, o + e, 0); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
const boulder = (p, K, r, x, y, z, R, c = STONE, flat = 0.75) => {
  const g = rock(r, R, flat), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = q.getY(i), k = v > 0 ? 1 - 0.3 * Math.min(1, v / R) : 1; q.setXYZ(i, q.getX(i) * 0.94 * k, v > 0 ? v * 0.5 : v, q.getZ(i) * 0.94 * k); } g.computeVertexNormals();
  p.add(K.stone, g, c, x, y, z, r() * 6); p.add(K.matte, cap(R * 0.82, r).scale(1, 0.78, 1.12), (a, b, e, n) => blend('#46609a', '#f4f7ff', ease(0.1, 0.92, n) * (0.78 + 0.22 * Math.sin(a * 9 + e * 7) * Math.sin(b * 11 + e * 4))), x + R * 0.06, y + R * flat * 0.44, z - R * 0.06, r() * 6);
};

// 花の谷の岩: 雪が消えて苔がのり、白と赤の小花が咲く
// 五弁の小花(上向きの平たい形)
const bloom5 = (R) => { const g = new THREE.CircleGeometry(R, 15), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const k = 0.45 + 0.55 * Math.abs(Math.sin(Math.atan2(p.getY(i), p.getX(i)) * 2.5)); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } return g.rotateX(-Math.PI / 2); };
const mossy = (p, K, r, x, y, z, R) => {
  const g = new THREE.IcosahedronGeometry(R, 2), v = g.attributes.position, nn = g.attributes.normal, f = r() * 6; for (let i = 0; i < v.count; i++) { const a = v.getX(i) / R, b = v.getY(i) / R, c = v.getZ(i) / R, k = 1 + 0.17 * Math.sin(a * 4 + f) * Math.sin(c * 3 + f) + 0.11 * Math.sin(b * 5 + a * 3) + 0.09 * Math.sin(a * 9 + c * 7 + f) * Math.sin(b * 8 - c * 6); v.setXYZ(i, a * R * k, b * R * k * 0.64, c * R * k); nn.setXYZ(i, a, b * 1.3, c); } g.computeVertexNormals(); round(g); p.add(K.turf, g, (a, b, c, n) => (n + 0.25 * Math.sin(a * 7) * Math.sin(c * 8) > 0.3 ? blend('#1f4f24', '#6a9a34', 0.5 + 0.35 * Math.sin(a * 9 + c * 4) + 0.15 * Math.sin(c * 17 + a * 13)) : blend('#8a8098', '#4a4260', 0.5 + 0.5 * Math.sin(a * 5 + c * 7 + b * 9))), x, y, z, r() * 6);
  for (let i = 0; i < 4; i++) { const a = r() * TAU, d = r() * R * 0.6, hue = col(i % 2 ? '#fff6ee' : '#e8152c', 0.9); for (let j = 0; j < 4; j++) { const px = x + Math.cos(a) * d + (r() - 0.5) * 0.4, pz = z + Math.sin(a) * d + (r() - 0.5) * 0.4, e = Math.hypot(px - x, pz - z) / R;
    p.add(K.glow, bloom5(0.06 + r() * 0.05), hue, px, y + R * 0.66 * Math.sqrt(Math.max(0, 1 - e * e)) + 0.05, pz, [0, r() * 6, 0]); } }
};

// ---- 絵 ----
const speck = (g, s, r, n, list, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = list[Math.floor(r() * list.length)]; const w = a + r() * (b - a); g.fillRect(r() * s, r() * s, w, w); } };
const marble = () => canvasTex(1024, (g, s) => {
  const r = rng(3); g.fillStyle = '#06060a'; g.fillRect(0, 0, s, s);
  const slab = (x, y, w, h) => {
    const k = r(); g.fillStyle = `#${blend('#222434', '#46465e', k).getHexString()}`; g.fillRect(x + 4, y + 4, w - 8, h - 8);
    g.save(); g.beginPath(); g.rect(x + 4, y + 4, w - 8, h - 8); g.clip();
    for (let i = 0; i < 14; i++) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, r() < 0.5 ? 'rgba(96,100,128,.16)' : 'rgba(0,0,0,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x + r() * w, y + r() * h); g.rotate(r() * 3); g.scale(30 + r() * 110, 14 + r() * 50); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
    for (let i = 0; i < 3; i++) { let px = x + r() * w, py = y + r() * h, dx = r() - 0.5, dy = r() - 0.5; for (let t = 0; t < 46; t++) { const nx = px + dx * 16 + (r() - 0.5) * 9, ny = py + dy * 16 + (r() - 0.5) * 9; g.strokeStyle = `rgba(178,180,204,${0.04 + r() * 0.2 * (1 - t / 46)})`; g.lineWidth = 0.6 + r() * r() * 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; dx += (r() - 0.5) * 0.12; dy += (r() - 0.5) * 0.12; } }
    speck(g, s, r, 0, [], 0, 0);
    for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.6 ? 'rgba(150,152,176,.14)' : 'rgba(0,0,0,.35)'; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 16; i++) { const px = x + r() * w, py = y + r() * h, a = r() * TAU, l = 8 + r() * 44; g.strokeStyle = `rgba(190,194,216,${0.05 + r() * 0.09})`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); }
    g.restore();
    g.fillStyle = 'rgba(150,156,190,.28)'; g.fillRect(x + 4, y + 4, w - 8, 3); g.fillRect(x + 4, y + 4, 3, h - 8);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x + 4, y + h - 8, w - 8, 4); g.fillRect(x + w - 8, y + 4, 4, h - 8);
    for (let i = 0; i < 7; i++) { const side = Math.floor(r() * 4), t = r(); const cx = side < 2 ? x + t * w : side === 2 ? x + 5 : x + w - 5, cy = side < 2 ? (side ? y + h - 5 : y + 5) : y + t * h; g.fillStyle = '#06060a'; g.beginPath(); g.moveTo(cx - 6 - r() * 10, cy); g.lineTo(cx, cy - 3 - r() * 8); g.lineTo(cx + 5 + r() * 10, cy + r() * 4); g.lineTo(cx, cy + 3 + r() * 8); g.fill(); }
  };
  for (let j = 0; j < 4; j++) { const o = [0, 170, 80, 256][j]; for (let i = -1; i < 2; i++) slab(o + i * 512, j * 256, 512, 256); }
});
const planks = (a, b, seam) => canvasTex(512, (g, s) => {
  const r = rng(8); for (let i = 0; i < 8; i++) { const y = i * 64; g.fillStyle = `#${blend(a, b, r()).getHexString()}`; g.fillRect(0, y, s, 64); for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(30,12,8,${0.05 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 1.6; const q = y + r() * 64; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(170, q + r() * 10 - 5, 340, q + r() * 10 - 5, s, q); g.stroke(); } g.fillStyle = seam; g.fillRect(0, y, s, 4); g.fillRect(((i * 197) % 512), y, 4, 64); g.fillStyle = 'rgba(20,12,14,.8)'; for (const x of [14, 256, 498]) { g.beginPath(); g.arc(x, y + 32, 4, 0, TAU); g.fill(); } }
});
const moss = () => canvasTex(512, (g, s) => {
  const r = rng(5), wrap = (x, y, f) => { for (const u of [-s, 0, s]) for (const v of [-s, 0, s]) if (x + u > -80 && x + u < s + 80 && y + v > -80 && y + v < s + 80) f(x + u, y + v); };
  g.fillStyle = '#cbd7e8'; g.fillRect(0, 0, s, s); speck(g, s, r, 4200, ['#b4c4dc', '#e6eefa', '#c2d0e4', '#dbe5f4'], 2, 7);
  const soft = (x, y, R, c) => wrap(x, y, (u, v) => { const q = g.createRadialGradient(u, v, R * 0.35, u, v, R); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.beginPath(); g.arc(u, v, R, 0, TAU); g.fill(); });
  for (let i = 0; i < 16; i++) { const x = r() * s, y = r() * s, R = 26 + r() * 46; for (let j = 0; j < 5; j++) soft(x + (r() - 0.5) * R * 1.4, y + (r() - 0.5) * R, R * (0.45 + r() * 0.4), 'rgba(62,96,74,.8)'); for (let j = 0; j < 90; j++) { const a = r() * TAU, d = r() * R, c = ['#2f5a3c', '#5c8a4e', '#86a860', '#24442f'][j % 4]; wrap(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, (u, v) => { g.fillStyle = c; g.beginPath(); g.arc(u, v, 1.4 + r() * 2.2, 0, TAU); g.fill(); }); } }
  g.lineCap = 'round';
  for (let i = 0; i < 620; i++) { const x = r() * s, y = r() * s, a = r() * TAU, l = 7 + r() * 9; wrap(x, y, (u, v) => { g.strokeStyle = ['#5a4636', '#40503a', '#7a5c3c'][i % 3]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(u, v); g.lineTo(u + Math.cos(a) * l, v + Math.sin(a) * l); g.stroke(); }); }
  for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, a = r() * TAU, R = 5 + r() * 7; wrap(x, y, (u, v) => { g.fillStyle = ['#8a5030', '#a5703a', '#6e3a32'][i % 3]; g.beginPath(); g.ellipse(u, v, R, R * 0.5, a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(240,214,170,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(u - Math.cos(a) * R, v - Math.sin(a) * R); g.lineTo(u + Math.cos(a) * R, v + Math.sin(a) * R); g.stroke(); }); }
  for (let i = 0; i < 22; i++) soft(r() * s, r() * s, 14 + r() * 30, 'rgba(240,246,255,.75)');
  for (let i = 0; i < 14; i++) { const x = 40 + i * 31 + (i % 2) * 6, y = 300 + Math.sin(i * 0.5) * 60 + (i % 2) * 24; wrap(x, y, (u, v) => { g.fillStyle = 'rgba(92,116,165,.6)'; g.beginPath(); g.ellipse(u, v, 9, 6.5, 0.2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(248,252,255,.8)'; g.lineWidth = 2; g.beginPath(); g.ellipse(u, v + 1.5, 9, 6.5, 0.2, 0.2, Math.PI - 0.2); g.stroke(); }); }
});
const bark = () => canvasTex(512, (g, s) => {
  const r = rng(6); g.fillStyle = '#8a6a55'; g.fillRect(0, 0, s, s);
  const wave = (y, k, ph) => (x) => y + Math.sin(x / s * TAU * k + ph) * 9 + Math.sin(x / s * TAU * (k + 2) + ph * 2) * 4;
  const path = (f, dy) => { g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, f(x) + dy); g.stroke(); };
  g.lineCap = 'round';
  for (let i = 0; i < 11; i++) { const y = (i + 0.3 + r() * 0.4) / 11 * s, f = wave(y, 1 + Math.floor(r() * 2), r() * 6), w = 26 + r() * 22;
    g.strokeStyle = ['#94705a', '#a8866a', '#7c5c4c', '#9a7a66'][i % 4]; g.lineWidth = w; path(f, 0);
    g.strokeStyle = 'rgba(44,24,22,.75)'; g.lineWidth = 5; path(f, w * 0.52); g.strokeStyle = 'rgba(236,208,170,.5)'; g.lineWidth = 3; path(f, -w * 0.34);
    g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? 'rgba(52,32,28,.45)' : 'rgba(228,200,170,.3)'; path(f, (r() - 0.5) * w * 0.8); } }
  for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, R = 8 + r() * 12; for (let k = 4; k > 0; k--) { g.fillStyle = k % 2 ? '#4a302a' : '#a88468'; g.beginPath(); g.ellipse(x, y, R * k / 4 * 1.8, R * k / 4, 0, 0, TAU); g.fill(); } }
  for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, R = 10 + r() * 24; for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${70 + r() * 70},${110 + r() * 70},${50 + r() * 40},${0.35 + r() * 0.45})`; g.beginPath(); g.arc(x + (r() - 0.5) * R * 2.6, y + (r() - 0.5) * R, 1 + r() * 3.4, 0, TAU); g.fill(); } }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(236,242,255,${0.25 + r() * 0.6})`; g.beginPath(); g.arc(r() * s, r() * s, r() * 1.8, 0, TAU); g.fill(); }
});
const thatch = () => canvasTex(1024, (g, s) => {
  const r = rng(9); g.fillStyle = '#b98a4a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { const x = r() * s, y = r() * s, l = 30 + r() * 70; g.strokeStyle = ['#e9c682', '#c99a55', '#8d6231', '#f4dca4', '#6d4a28'][Math.floor(r() * 5)]; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y + l); g.stroke(); }
  for (let k = 0; k < 4; k++) { const y = k * 256 + 30; g.fillStyle = 'rgba(60,34,18,.55)'; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + (x / 32 % 2 ? 16 : 0)); g.lineTo(s, y + 26); g.lineTo(0, y + 26); g.fill(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(250,250,255,${0.2 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * s, r() * s, 14 + r() * 50, 6 + r() * 16, 0, 0, TAU); g.fill(); }
});
const quilt = (i) => {
  const t = canvasTex(256, (g, s) => {
    const base = ['#fbf6ec', '#dfe6ee', '#f7e9d8', '#c9d3de', '#fdfaf4', '#e7dccd', '#f4f1ee'][i], red = ['#b3172a', '#8f1526', '#c42436', '#a51a2c', '#b3172a', '#9a1830', '#c42436'][i], ink = '#2a2632', r = rng(20 + i);
    g.fillStyle = base; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(70,60,80,.22)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.setLineDash([7, 6]); g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, s); g.moveTo(0, k * 64); g.lineTo(s, k * 64); g.stroke(); } g.setLineDash([]);
    const heart = (x, y, k) => { g.beginPath(); g.moveTo(x, y + 14 * k); g.bezierCurveTo(x - 26 * k, y - 4 * k, x - 12 * k, y - 22 * k, x, y - 8 * k); g.bezierCurveTo(x + 12 * k, y - 22 * k, x + 26 * k, y - 4 * k, x, y + 14 * k); g.fill(); };
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const x = a * 64 + 32, y = b * 64 + 32, on = (a + b) % 2; g.fillStyle = on ? red : ink; g.strokeStyle = on ? red : ink; g.lineWidth = 3;
      if (i === 0) { if (on) heart(x, y, 1); else { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } }
      else if (i === 1) { if (on) g.fillRect(x - 32, y - 32, 64, 64); }
      else if (i === 2) for (let k = 0; k < 6; k++) { const q = k / 6 * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * 20, y + Math.sin(q) * 20); g.stroke(); }
      else if (i === 3) { g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 15, y); g.lineTo(x, y + 24); g.lineTo(x - 15, y); g.fill(); }
      else if (i === 4) { g.fillRect(a * 64, 0, on ? 8 : 0, s); g.fillStyle = red; g.beginPath(); g.arc(x + 12, y, 6, 0, TAU); g.fill(); g.fillRect(a * 64, 0, 9, s); }
      else if (i === 5) { for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(q) * 9, y + Math.sin(q) * 9, 7, 0, TAU); g.fill(); } g.fillStyle = '#f3d9a0'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
      else { g.beginPath(); g.moveTo(a * 64, b * 64); g.lineTo(a * 64 + 64, b * 64); g.lineTo(a * 64, b * 64 + 64); if (on) g.fill(); }
    }
    speck(g, s, r, 500, ['rgba(255,255,255,.12)', 'rgba(40,20,40,.07)'], 1, 3);
  });
  t.repeat.set(2.42, 2.42); return t;
};
// 塔の屋根板。段ごとに半分ずらした、先の丸い石の板
const shingle = () => canvasTex(512, (g, s) => {
  const r = rng(31), N = 8, w = s / N; g.fillStyle = '#17112a'; g.fillRect(0, 0, s, s);
  for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) {
    const x = (i + (j % 2 ? 0.5 : 0)) * w, y = j * w, q = rng(((i + N) % N) * 31 + ((j + N) % N) * 7 + 5), h = 236 + q() * 34, l = 27 + q() * 17;
    g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + w - 2, y); g.lineTo(x + w - 2, y + w * 0.95); g.quadraticCurveTo(x + w * 0.93, y + w * 1.4, x + w / 2, y + w * 1.46); g.quadraticCurveTo(x + w * 0.07, y + w * 1.4, x + 2, y + w * 0.95); g.closePath();
    const f = g.createLinearGradient(0, y + w * 0.4, 0, y + w * 1.46); f.addColorStop(0, `hsl(${h},30%,${l * 0.42}%)`); f.addColorStop(0.5, `hsl(${h},30%,${l}%)`); f.addColorStop(1, `hsl(${h - 14},38%,${l * 1.45}%)`);
    g.fillStyle = f; g.shadowColor = 'rgba(4,2,14,.95)'; g.shadowBlur = 9; g.shadowOffsetY = 5; g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(190,196,255,.2)'; g.lineWidth = 1.6; g.stroke();
  }
  speck(g, s, r, 700, ['rgba(210,216,255,.12)', 'rgba(6,2,16,.25)'], 1, 4);
});
const slate = () => canvasTex(512, (g, s) => {
  const r = rng(12); g.fillStyle = '#6d687c'; g.fillRect(0, 0, s, s); speck(g, s, r, 2600, ['#575268', '#837d95', '#4a465a'], 3, 14);
  for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(20,16,30,.6)'; g.lineWidth = 1 + r() * 2; let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(190,190,230,.4)'; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128, s); g.moveTo(0, k * 128); g.lineTo(s, k * 128); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = ['#ff4a5c', '#e9f4ff', '#a08cff'][i % 3]; g.save(); g.translate(r() * s, r() * s); g.rotate(r() * 3); g.fillRect(-3, -3, 6, 6); g.restore(); }
});
const drift = () => canvasTex(512, (g, s) => {
  const r = rng(14); g.fillStyle = '#f6f8ff'; g.fillRect(0, 0, s, s); speck(g, s, r, 1500, ['#e6ecfb', '#ffffff', '#dbe4f7'], 2, 8);
  for (let k = 0; k < 8; k++) { g.strokeStyle = k % 2 ? 'rgba(120,145,200,.34)' : 'rgba(150,170,215,.2)'; g.lineWidth = k % 2 ? 4 : 8; g.beginPath(); for (let y = 0; y <= s; y += 16) g.lineTo(k * 64 + 20 + Math.sin(y * TAU / 256 + k) * 9, y); g.stroke(); }
});
const rosette = () => canvasTex(1024, (g, s) => {
  const r = rng(15), wrap = (x, y, f) => { for (const u of [-s, 0, s]) for (const v of [-s, 0, s]) if (x + u > -60 && x + u < s + 60 && y + v > -60 && y + v < s + 60) f(x + u, y + v); };
  g.fillStyle = '#5f9a3e'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 150; i++) { const x = r() * s, y = r() * s, R = 30 + r() * 90, c = ['rgba(160,200,70,.4)', 'rgba(30,90,52,.4)', 'rgba(150,130,60,.22)'][i % 3]; wrap(x, y, (u, v) => { const q = g.createRadialGradient(u, v, 0, u, v, R); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(u - R, v - R, R * 2, R * 2); }); }
  g.lineCap = 'round';
  for (let i = 0; i < 9000; i++) { const x = r() * s, y = r() * s, l = 6 + r() * 14, e = (r() - 0.5) * 12; g.strokeStyle = ['#3f7a2e', '#7fb548', '#a9d060', '#2f6434', '#6da93c'][i % 5]; g.lineWidth = 1.4 + r() * 2; wrap(x, y, (u, v) => { g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + e * 0.3, v - l * 0.6, u + e, v - l); g.stroke(); }); }
  for (let i = 0; i < 70; i++) { const cx = r() * s, cy = r() * s, kind = r(); for (let j = 0; j < 2 + r() * 5; j++) { const x = cx + (r() - 0.5) * 70, y = cy + (r() - 0.5) * 56, R = 4.5 + r() * 4.5, t = r() * 6; wrap(x, y, (u, v) => { g.fillStyle = 'rgba(14,50,30,.45)'; g.beginPath(); g.ellipse(u + 3, v + 4, R * 1.1, R * 0.8, 0, 0, TAU); g.fill(); g.fillStyle = kind < 0.6 ? '#fdfbf2' : kind < 0.82 ? '#f7cd3c' : '#8fa4f0'; for (let k = 0; k < 6; k++) { const a = t + k * TAU / 6; g.beginPath(); g.ellipse(u + Math.cos(a) * R * 0.62, v + Math.sin(a) * R * 0.5, R * 0.55, R * 0.3, a, 0, TAU); g.fill(); } g.fillStyle = kind < 0.6 ? '#f0b020' : '#8a5a10'; g.beginPath(); g.arc(u, v, R * 0.32, 0, TAU); g.fill(); }); } }
  for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s; wrap(x, y, (u, v) => { g.fillStyle = 'rgba(235,248,255,.85)'; g.beginPath(); g.arc(u, v, 1.6 + r(), 0, TAU); g.fill(); }); }
});
const castle = (glow) => canvasTex(1024, (g, s) => {
  const r = rng(17), m = rng(23); g.fillStyle = glow ? '#000' : '#17131d'; g.fillRect(0, 0, s, s);
  if (!glow) {
    for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) {
      const q = rng(((i + 8) % 8) * 41 + j * 13 + 3), x = i * 128 + (j % 2) * 64 + 5, y = j * 64 + 5;
      g.fillStyle = `#${blend('#c6bcc8', '#5c5468', q()).getHexString()}`; g.beginPath(); g.roundRect(x, y, 118, 54, 9); g.fill();
      g.fillStyle = 'rgba(255,250,240,.35)'; g.fillRect(x + 5, y + 2, 106, 5); g.fillStyle = 'rgba(20,12,28,.45)'; g.fillRect(x + 4, y + 43, 110, 9);
      for (let k = 0; k < 14; k++) { g.fillStyle = q() < 0.5 ? 'rgba(30,20,40,.25)' : 'rgba(255,245,235,.18)'; g.fillRect(x + q() * 110, y + q() * 46, 3 + q() * 9, 2 + q() * 6); }
    }
    for (let i = 0; i < 90; i++) { const x = m() * s, y = m() * s; for (let k = 0; k < 30; k++) { g.fillStyle = m() < 0.5 ? 'rgba(74,104,66,.5)' : 'rgba(128,156,92,.4)'; g.beginPath(); g.arc(x + (m() - 0.5) * 70, y + (m() - 0.5) * 24, 2 + m() * 6, 0, TAU); g.fill(); } }
  }
  for (const [x, y, k] of [[180, 190, 1], [690, 330, 1], [420, 700, 1], [880, 820, 0], [120, 860, 1]]) {
    const win = (w, top) => { g.beginPath(); g.moveTo(x - w, y + 100); g.lineTo(x - w, y - 36); g.quadraticCurveTo(x - w * 0.86, y - top * 0.72, x, y - top); g.quadraticCurveTo(x + w * 0.86, y - top * 0.72, x + w, y - 36); g.lineTo(x + w, y + 100); g.closePath(); };
    if (!glow) {
      g.fillStyle = '#d9d0da'; win(72, 148); g.fill(); g.strokeStyle = '#3a3244'; g.lineWidth = 4; for (let a = 0; a <= 8; a++) { const t = Math.PI + a / 8 * Math.PI; g.beginPath(); g.moveTo(x + Math.cos(t) * 40, y - 40 + Math.sin(t) * 56); g.lineTo(x + Math.cos(t) * 80, y - 40 + Math.sin(t) * 112); g.stroke(); }
      g.fillStyle = '#120a12'; win(50, 116); g.fill(); g.fillStyle = '#e8ecf8'; g.beginPath(); g.roundRect(x - 80, y + 96, 160, 24, 10); g.fill(); g.fillStyle = 'rgba(14,8,20,.6)'; g.fillRect(x - 66, y + 120, 132, 14);
    }
    const q = g.createRadialGradient(x, y + 40, 4, x, y + 10, 110); q.addColorStop(0, k ? '#fff0c0' : '#8a5a30'); q.addColorStop(0.45, k ? '#f0a040' : '#4a2c22'); q.addColorStop(1, k ? '#7a3412' : '#1c1018'); g.fillStyle = q; win(36, 96); g.fill();
    g.fillStyle = '#1a0e10'; g.fillRect(x - 3, y - 96, 6, 196); for (const h of [-36, 14, 62]) g.fillRect(x - 36, y + h, 72, 5);
  }
});
const banner = () => canvasTex(256, (g, s) => {
  // 縦長の布に貼るので、横を 4 倍に描いておく
  g.clearRect(0, 0, s, s); g.save(); g.scale(1, 0.25);
  const H = s * 4, path = (m) => { g.beginPath(); g.moveTo(m, 0); g.lineTo(s - m, 0); g.lineTo(s - m, H - 120 - m); g.lineTo(s / 2, H - m * 1.4); g.lineTo(m, H - 120 - m); g.closePath(); };
  g.fillStyle = '#caa04c'; path(0); g.fill(); g.fillStyle = '#4a0610'; path(14); g.fill(); g.fillStyle = '#8c0c1e'; path(24); g.fill();
  g.strokeStyle = 'rgba(40,0,8,.5)'; g.lineWidth = 3; for (let y = 40; y < H - 130; y += 62) for (let x = 36; x < s; x += 62) { const ox = (Math.round(y / 62) % 2) * 31; g.beginPath(); g.moveTo(x + ox, y - 26); g.quadraticCurveTo(x + ox + 26, y, x + ox, y + 26); g.quadraticCurveTo(x + ox - 26, y, x + ox, y - 26); g.stroke(); }
  const cx = s / 2, cy0 = 330; g.fillStyle = '#d8ac5c'; g.beginPath(); g.arc(cx, cy0, 92, 0, TAU); g.fill(); g.fillStyle = '#3a0410'; g.beginPath(); g.arc(cx, cy0, 78, 0, TAU); g.fill();
  g.fillStyle = '#f0c870'; g.beginPath(); g.moveTo(cx, cy0 - 26); g.bezierCurveTo(cx + 62, cy0 - 56, cx + 66, cy0 + 40, cx + 14, cy0 + 50); g.quadraticCurveTo(cx, cy0 + 40, cx - 14, cy0 + 50); g.bezierCurveTo(cx - 66, cy0 + 40, cx - 62, cy0 - 56, cx, cy0 - 26); g.fill();
  g.strokeStyle = '#f0c870'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, cy0 - 24); g.quadraticCurveTo(cx + 4, cy0 - 50, cx + 18, cy0 - 60); g.stroke(); g.beginPath(); g.ellipse(cx - 18, cy0 - 52, 20, 9, 0.4, 0, TAU); g.fill();
  for (const y of [520, H - 190]) { g.fillStyle = '#caa04c'; g.fillRect(24, y, s - 48, 10); g.fillRect(24, y + 20, s - 48, 4); }
  g.restore();
});
// 遠景の影絵。R=木立、G=峰（明るい面と陰の面）、B=星
const ink = () => canvasTex(1024, (g, s) => {
  const r = rng(31); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  const wrap = (f) => { for (const o of [-s, 0, s]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  for (const [n, c, w] of [[16, 'rgb(110,0,0)', 26], [9, 'rgb(140,0,0)', 44]]) for (let i = 0; i < n; i++) {
    const x = (i + r() * 0.7) * s / n, k = w * (0.6 + r() * 0.7), b = (r() - 0.5) * 90, arms = Array.from({ length: 6 }, () => [r() * 0.75 + 0.1, r() < 0.5 ? -1 : 1, 60 + r() * 130, r() * 90]);
    wrap(() => { g.fillStyle = c; g.beginPath(); g.moveTo(x - k, s); g.bezierCurveTo(x - k * 0.4 + b, s * 0.6, x - k * 0.5 - b, s * 0.3, x - k * 0.4 + b, 0); g.lineTo(x + k * 0.4 + b, 0); g.bezierCurveTo(x + k * 0.5 - b, s * 0.3, x + k * 0.4 + b, s * 0.6, x + k, s); g.fill(); g.strokeStyle = c; for (const [y, d, l, u] of arms) { g.lineWidth = k * 0.3; g.beginPath(); g.moveTo(x, y * s); g.quadraticCurveTo(x + d * l * 0.6, y * s - u * 0.2, x + d * l, y * s - u); g.stroke(); } });
  }
  for (const [n, base, amp, lo] of [[7, 0.5, 0.3, 90], [9, 0.72, 0.24, 130]]) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + (r() - 0.5) * 0.5) * s / n, h = s * (base - amp * (0.4 + r() * 0.6)), w = s / n * (0.8 + r() * 0.4), j = [r(), r(), r(), r()];
    wrap(() => { const L = [[x, h], [x - w * 0.3, h + w * (0.3 + j[0] * 0.2)], [x - w * 0.6, h + w * (0.75 + j[1] * 0.2)], [x - w * 1.1, s], [x + w * 0.1, s], [x + w * 0.16, h + w * 0.7], [x - w * 0.02, h + w * 0.36]], R = [[x, h], [x + w * 0.28, h + w * (0.34 + j[2] * 0.2)], [x + w * 0.62, h + w * (0.8 + j[3] * 0.2)], [x + w * 1.1, s], [x + w * 0.1, s], [x + w * 0.16, h + w * 0.7], [x - w * 0.02, h + w * 0.36]];
      g.globalCompositeOperation = 'source-over'; for (const [P, c] of [[L, lo + 110], [R, lo]]) { g.globalCompositeOperation = 'lighten'; g.fillStyle = `rgb(0,${c},0)`; g.beginPath(); P.forEach((p) => g.lineTo(...p)); g.fill(); } });
  }
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 420; i++) { g.fillStyle = `rgb(0,0,${90 + Math.floor(r() * 165)})`; const q = r() < 0.06 ? 3 : 1.4; g.beginPath(); g.arc(r() * s, r() * s, q, 0, TAU); g.fill(); }
}, false);

// ---- 場所。0 鏡の間、1 黒い森、2 小人の家、3 坑道、4 毒りんご、5 朝の山 ----
const zone = (x, y, z) => (y > 25.3 && z < 25 && x < 12 ? ease(29.6, 26, y) : x < 25 ? 1 + ease(2, 9.5, x) : x < 40 ? 2 + ease(24.5, 29, x) : x < 45 ? 3 + ease(8, 16, y) : 4 + ease(57.5, 66, x));
const LIGHT = [
  { sun: '#e4efff', sp: 3.1, at: [-7, 22, 15], up: '#5688c8', dn: '#241a38', f: 1.05, rim: '#7fd0ff', rp: 1.8, fog: '#0c1830', near: 8, far: 34, env: 0.8, bloom: 0.55, lamp: 0, sky: ['#02040a', '#08142a', '#123058'], tree: ['#060a14', 0.0], peak: ['#162644', '#0a1020', 1], star: 0.5, moon: ['#b8c8ff', 0.25, 0.16, 0.86] },
  { sun: '#f0f4ff', sp: 3.5, at: [-20, 24, 5], up: '#38508c', dn: '#221030', f: 0.55, rim: '#8ac8ff', rp: 1.7, fog: '#101a3c', near: 6, far: 26, env: 0.36, bloom: 0.42, lamp: 0, sky: ['#040818', '#101c46', '#34508a'], tree: ['#060a1c', 1], peak: ['#283a70', '#121a3a', 0], star: 0.7, moon: ['#dfe9ff', 1, 0.3, 0.8] },
  { sun: '#ffc48c', sp: 2.7, at: [-14, 20, 19], up: '#6a6aa6', dn: '#3a2220', f: 0.65, rim: '#ff9a5a', rp: 1.4, fog: '#4a3a62', near: 7, far: 30, env: 0.42, bloom: 0.42, lamp: 0, sky: ['#141a40', '#4e3a6c', '#cf7a60'], tree: ['#1a1734', 0.7], peak: ['#6b5488', '#33284f', 0.8], star: 0.5, moon: ['#ffb27a', 0.5, 0.8, 0.5] },
  { sun: '#ffd9ae', sp: 0.75, at: [-8, 30, 12], up: '#2a3460', dn: '#141022', f: 0.72, rim: '#8a9cff', rp: 1.15, fog: '#070713', near: 6, far: 26, env: 0.27, bloom: 0.62, lamp: 1, sky: ['#020208', '#070816', '#10132c'], tree: ['#000000', 0], peak: ['#0c0e20', '#05060f', 0.6], star: 0, moon: ['#3a4aa0', 0.1, 0.5, 0.4] },
  { sun: '#fff0e2', sp: 3, at: [-15, 28, 15], up: '#a88a9c', dn: '#4a1c26', f: 0.7, rim: '#a860ff', rp: 2, fog: '#46164a', near: 8, far: 32, env: 0.5, bloom: 0.34, lamp: 0, sky: ['#14041c', '#581450', '#c83858'], tree: ['#1c0612', 0.8], peak: ['#8c2f3c', '#4a1424', 0.7], star: 0.15, moon: ['#ffb199', 0.7, 0.72, 0.62] },
  { sun: '#f0ecff', sp: 2.7, at: [-22, 19, 10], up: '#a8d0ff', dn: '#5a7a34', f: 0.8, rim: '#ffe08a', rp: 1.3, fog: '#a8d4d8', near: 14, far: 52, env: 0.45, bloom: 0.26, lamp: 0, sky: ['#4f8ad8', '#9fd4ea', '#ffeeb8'], tree: ['#4a7a6a', 0], peak: ['#f4fbff', '#6f9a86', 1], star: 0, moon: ['#fff0cf', 1.1, 0.26, 0.66] },
].map((l) => ({ ...l, sun: col(l.sun), up: col(l.up), dn: col(l.dn), rim: col(l.rim), fog: col(l.fog), sky: l.sky.map((c) => col(c)), tree: [col(l.tree[0]), l.tree[1]], peak: [col(l.peak[0]), col(l.peak[1]), l.peak[2]], moon: [col(l.moon[0]), ...l.moon.slice(1)] }));
const DAWN = { sun: col('#ffd488'), up: col('#ffd8c8'), fog: col('#ffcfa8') };
const BG = { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, tree: { value: new THREE.Color() }, treeK: { value: 0 }, pk0: { value: new THREE.Color() }, pk1: { value: new THREE.Color() }, peakK: { value: 0 }, star: { value: 0 }, moon: { value: new THREE.Color() }, moonAt: { value: new THREE.Vector3() }, pan: { value: new THREE.Vector2() }, asp: { value: 1.6 }, ink: { value: null } };
const backdrop = () => {
  BG.ink.value = ink();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: BG, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `
varying vec2 p; uniform vec3 c0, c1, c2, tree, pk0, pk1, moon, moonAt; uniform float treeK, peakK, star, asp; uniform vec2 pan; uniform sampler2D ink;
void main(){
  vec3 c = mix(mix(c2, c1, smoothstep(.0, .55, p.y)), c0, smoothstep(.45, 1.1, p.y)); vec2 a = vec2(p.x * asp, p.y);
  float s = texture2D(ink, a * 1.3 + pan * .3).b; c += s * s * star * vec3(.8, .88, 1.) * smoothstep(.3, .8, p.y);
  vec2 q = (p - moonAt.yz) * vec2(asp, 1.); float d = length(q); c += moon * moonAt.x * (smoothstep(.062, .054, d) * .9 + .5 * exp(-d * d * 26.) + .28 * exp(-d * 2.6));
  float g = texture2D(ink, vec2(a.x * .5 + pan.x * .5, min(p.y * 1.05 + pan.y * .3, .995))).g; vec3 r = mix(pk1, pk0, smoothstep(.3, .92, g)); c = mix(c, mix(c2, r, smoothstep(.0, .75, p.y)), step(.1, g) * peakK * .92);
  for (int i = 0; i < 2; i++) { float k = float(i), t = texture2D(ink, vec2(a.x * (.8 - k * .25) + pan.x * (.7 + k * .5) + k * .37, p.y * .9)).r; c = mix(c, mix(mix(c2, c1, .5), tree, .45 + k * .5), smoothstep(.12, .4, t) * treeK * (.62 + k * .3)); }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
  m.frustumCulled = false; m.renderOrder = -1000; m.userData.fx = true; return m;
};
// 半透明で足す光。霧・光の筋・灯りのにじみ
const veil = (g, frag, u = {}, add = true) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, ...u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; varying vec2 u; varying vec3 w; ${NOISE} ${frag}` })); m.userData.fx = true; return m; };
const shafts = (list, c, k) => veil(mergeGeometries(list.map(([x, y, z, w, h, roll]) => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0).rotateZ(roll).rotateY(Math.PI / 4).translate(x, y, z))), 'uniform vec3 c; void main(){ float a = smoothstep(0., .5, u.x) * smoothstep(1., .5, u.x) * smoothstep(0., .3, u.y) * smoothstep(1., .6, u.y); gl_FragColor = vec4(c * a * (.35 + .8 * vn(vec3(u.x * 6., u.y * .8, w.x * .2 + uT * .15))), 1.); }', { c: { value: col(c, k) } });
const mist = (x, y, z, w, d, c, a) => { const m = veil(new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2).translate(x, y, z), 'uniform vec3 c; uniform float a; void main(){ vec2 e = smoothstep(0., .22, u) * smoothstep(1., .78, u); float n = fbm(vec3(w.x * .22 + uT * .06, uT * .03, w.z * .22 - uT * .04)); gl_FragColor = vec4(c, a * e.x * e.y * smoothstep(.3, .74, n)); }', { c: { value: col(c) }, a: { value: a } }, false); m.renderOrder = 2; return m; };
const FACE = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), new V3(1, 0.98, 1).normalize());
const halos = (list) => {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; varying vec3 c; uniform float uT; void main(){ u = uv * 2. - 1.; vec4 q = instanceMatrix * vec4(0., 0., 0., 1.); float s = q.x * 7. + q.z * 5.; c = instanceColor * (.86 + .1 * sin(uT * 9. + s) + .08 * sin(uT * 17.3 + s * 2.)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; varying vec3 c; void main(){ float d = length(u); gl_FragColor = vec4(c * pow(max(0., 1. - d), 2.4), 1.); }' }), list.length);
  list.forEach(([x, y, z, s, c, k = 0.5], i) => { M4.compose(new V3(x, y, z), FACE, new V3(s, s, s)); m.setMatrixAt(i, M4); m.setColorAt(i, col(c, k)); }); m.userData.fx = true; m.frustumCulled = false; return m;
};

// ---- 地形 ----
const SPOTS = [[5, 3, 14, '#3b425f'], [-3, 13, 18, '#46527a'], [-8, 23, 22.6, '#8da4cc'], [1, 31, 20.2, '#7f97c0'], [15, 29, 12.4, '#e4ebfb'], [14, 39, 11.8, '#e9effc'], [33, 34, 2, '#2f2b3b'], [30, 44, 2, '#2a2736'], [41, 28, 3.5, '#4b4557'], [53, 21, 8, '#efeaf4'], [50, 36, 6.5, '#efeaf4'], [66, 27, 6.8, '#cfe0b4'], [74, 26, 6.2, '#8fb860']];
let land = () => 0;
const survey = (lv) => {
  const pts = []; for (const c of lv.cells.values()) pts.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let n = 0; n < s.pts.length; n += 5) pts.push(s.pts[n]);
  for (let k = 0; k <= 14; k++) pts.push([mix(41, 44, k / 14), mix(6.6, 17.5, k / 14), mix(42, 15.5, k / 14)]);
  return (x, z) => {
    let a = 0, b = 0, top = 99; for (const [u, v, h] of SPOTS) { const w = 1 / ((x - u) ** 2 + (z - v) ** 2 + 3) ** 2; a += w * h; b += w; }
    for (const p of pts) top = Math.min(top, p[1] - (x > 58 ? 1.15 : 2) + Math.hypot(p[0] - x, p[2] - z) * 0.5);
    return Math.min(a / b + Math.sin(x * 0.7 + z * 0.3) * 0.4 + Math.sin(x * 0.23 - z * 0.61 + 1) * 0.6 + Math.sin(x * 1.3 + z * 1.1) * 0.16, top);
  };
};
// 地面の刺しゅう。森は十字縫いの花と蔓と凍った青緑の川、りんごの野は茨の蔓、谷は花の野
const GROUND = `
float森 = 0.;
float cross1(vec2 p, float k){ vec2 f = fract(p * k) - .5; return step(abs(abs(f.x) - abs(f.y)), .2) * step(max(abs(f.x), abs(f.y)), .44); }
float river(vec3 L){ return abs(L.z - 31.5 - 2.6 * sin(L.x * .33) - .7 * sin(L.x * .9)); }
float inForest(vec3 L){ return smoothstep(9., 5., L.x) * smoothstep(17., 19., L.y); }
float inMeadow(vec3 L){ return smoothstep(58.5, 63.5, L.x + (vn(L * .6) - .5) * 4.); }
float homeSnow(vec3 L){ return smoothstep(3., 7., L.x) * smoothstep(34., 30., L.x) * smoothstep(17.6, 15.5, L.y) * smoothstep(18., 22., L.z) * smoothstep(52., 47., L.z); }
// 道 z = at に沿う、左右交互の小さな足あと
float steps(vec2 p, float at){ float i = floor(p.x / .52), x = p.x - (i + .5) * .52, z = p.y - at - (mod(i, 2.) * 2. - 1.) * .17; return smoothstep(1.15, .8, length(vec2(x / .15, z / .095))); }
// 窓の灯りが雪に落とす四角。d は壁から離れる向き、q は壁に沿う向き
float pane(float d, float q){ q -= d * .34; return smoothstep(1., .86, abs(q) / .92) * smoothstep(1., .9, abs(d - 1.9) / 1.35) * smoothstep(.06, .12, abs(q)) * smoothstep(.07, .14, abs(d - 1.9)) * (1.25 - .18 * d); }
vec3 homeLight(vec3 L){ float H = homeSnow(L); if (H <= 0.) return vec3(0.); float a = 0.;
  if (L.x > 21.) a += pane(L.x - 21.6, L.z - 23.) + pane(L.x - 21.6, L.z - 26.1) + pane(L.x - 21.6, L.z - 29.3);
  if (L.z > 34.) for (int i = 0; i < 4; i++) a += pane(L.z - 34.2, L.x - 9.8 - 3.3 * float(i));
  return vec3(1., .5, .1) * a * .75 * H; }
// 木の間から落ちる月明かり
float moonPool(vec2 p){ float a = 0.; vec2 q[6] = vec2[6](vec2(-9., 24.), vec2(-2.5, 21.), vec2(3.5, 26.5), vec2(-6., 36.5), vec2(2., 39.), vec2(-13., 30.)); for (int i = 0; i < 6; i++) a += smoothstep(3.4, .6, length(p - q[i]) + (vn(vec3(p * 1.3, 3.)) - .5) * 1.8); return a; }
float thaw(vec2 p){ return smoothstep(.555, .6, fbm(vec3(p * .48, 17.)) + .1 * smoothstep(68., 60., p.x) + (fbm(vec3(p * 1.9, 2.)) - .5) * .17); }
vec3 ground(vec3 L, vec3 base, float n){
  vec3 c = base; float F = inForest(L);
  if (F > 0.) {
    // 月の雪。吹きだまりは白、くぼみは紺
    { vec2 p = L.xz * .3; float d = fbm(vec3(p, 6.)), sh = d - fbm(vec3(p + vec2(-.2, .22), 6.));
      vec3 snow = mix(vec3(.025, .035, .14), vec3(.72, .8, .98), smoothstep(-.045, .075, sh + (d - .5) * .22));
      float rip = sin((L.x * .6 + L.z * 1.5 + vn(L * .5) * 4.) * 4.6); snow *= 1. + .13 * rip * smoothstep(.35, .7, vn(vec3(L.xz * .35, 2.)));
      float foot = max(steps(L.xz, 24.6 + 1.4 * sin(L.x * .45)), steps(vec2(L.z, L.x), -7. + 1.6 * sin(L.z * .5))), rim = max(steps(L.xz + vec2(-.05, -.06), 24.6 + 1.4 * sin(L.x * .45)), steps(vec2(L.z, L.x) + vec2(-.05, -.06), -7. + 1.6 * sin(L.z * .5)));
      snow = mix(snow, vec3(.9, .95, 1.), clamp(rim - foot, 0., 1.) * .8);
      c = mix(c, mix(snow * (.82 + .36 * vn(L * 5.)), vec3(.018, .025, .1), foot), F); }
    // 雪の切れ目にのぞく土と苔、落ち葉と小枝
    float bare = smoothstep(.6, .72, fbm(vec3(L.xz * .55, 12.)) + (vn(L * 3.) - .5) * .14); vec3 soil = mix(vec3(.022, .018, .03), vec3(.05, .09, .045), smoothstep(.4, .7, vn(L * 2.3))) * (.6 + .9 * vn(L * 9.)); c = mix(c, soil, bare * F * .92);
    { vec2 g = L.xz * 2.1, j = floor(g); float h = h13(vec3(j, 21.)); vec2 o = fract(g) - .5 - (vec2(h13(vec3(j, 22.)), h13(vec3(j, 23.))) - .5) * .6; float an = h * 40.; o = mat2(cos(an), sin(an), -sin(an), cos(an)) * o; float lf = smoothstep(1., .8, length(o / vec2(.24, .11))) * step(h, .13 + .5 * bare); c = mix(c, mix(vec3(.11, .03, .02), vec3(.2, .12, .04), h13(vec3(j, 24.))) * (.6 + 3. * abs(o.y)), lf * F);
      float tw = smoothstep(.012, .004, abs(vn(vec3(L.xz * .9, 31.)) - .5)) * smoothstep(.62, .75, vn(vec3(L.xz * .45, 41.))); c = mix(c, vec3(.028, .018, .026), tw * F); }
    float w = river(L), ice = smoothstep(1.25, 1.05, w);
    vec3 water = mix(vec3(.002, .022, .05), vec3(.02, .14, .2), smoothstep(.35, .75, fbm(vec3(L.x * .8 - L.z * .2, L.z * 1.9, 2.))));
    water += vec3(.3, .46, .6) * smoothstep(.62, .82, vn(vec3(L.x * 1.4, L.z * 7. + vn(L * 2.) * 2., 4.))) * .6;
    float floe = smoothstep(.5, .56, fbm(vec3(L.xz * 1.5, 8.)) + smoothstep(.45, 1.15, w) * .28); water = mix(water, vec3(.34, .5, .72) * (.75 + .5 * vn(L * 4.)), floe);
    c = mix(c, water, ice * F);
    c = mix(c, vec3(.82, .9, 1.) * (.75 + .4 * vn(L * 6.)), smoothstep(.34, .14, abs(w - 1.36 - (vn(L * 2.4) - .5) * .35)) * F);
  }
  float A = smoothstep(42., 46., L.x) * smoothstep(61., 57., L.x);
  if (A > 0.) { vec2 p = L.xz * .38; float d = fbm(vec3(p, 23.)), sh = d - fbm(vec3(p + vec2(.26, -.22), 23.)), rip = sin((L.x * 1.2 - L.z * .7 + vn(L * .6) * 5.) * 4.2);
    vec3 snow = mix(vec3(.13, .14, .42), vec3(.98, .72, .76), smoothstep(-.06, .06, sh + (d - .5) * .12));
    snow = mix(snow, vec3(.96, .9, .97), smoothstep(.55, .72, d) * .65);
    snow *= (1. + .16 * rip * smoothstep(.42, .68, vn(vec3(L.xz * .4, 25.)))) * (.8 + .28 * vn(L * 7.) + .12 * vn(L * 19.));
    c = mix(c, snow, A * .85); }
  float H = homeSnow(L);
  if (H > 0.) { vec2 p = L.xz * .42; float d = fbm(vec3(p, 1.)), sh = d - fbm(vec3(p + vec2(.3, -.25), 1.));
    // 夕暮れの雪。吹きだまりの日向は桃色、陰は青
    vec3 snow = mix(vec3(.3, .38, .8), vec3(1., .66, .66), smoothstep(-.07, .06, sh));
    snow = mix(snow, vec3(.92, .84, .94), smoothstep(.56, .74, d) * .6) * (.9 + .2 * vn(L * 4.));
    float path = abs(L.z - 38.5 - 1.8 * sin(L.x * .4));
    snow = mix(snow, snow * vec3(.72, .72, .92), smoothstep(1.2, .5, path) * .7);
    float foot = max(steps(L.xz, 38.5 + 1.8 * sin(L.x * .4)), steps(L.xz, 43.6 - .9 * sin(L.x * .55)));
    foot = max(foot, steps(vec2(L.z, L.x), 25.3 + .7 * sin(L.z * .5)) * step(24., L.x));
    snow = mix(snow, snow * vec3(.74, .74, .92), foot);
    c = mix(c, snow, H); }
  float M = inMeadow(L);
  if (M > 0.) {
    float p = fbm(L * .5 + 3.);
    vec3 grass = mix(vec3(.022, .1, .028), vec3(.3, .48, .06), smoothstep(.3, .72, p));
    grass *= .55 + .65 * vn(vec3(L.x * 9. + vn(L * 3.) * 2., L.y * 3., L.z * 2.6)) + .35 * vn(L * 17.);
    grass = mix(grass, vec3(.4, .5, .08), smoothstep(.55, .75, fbm(vec3(L.xz * .22, 9.))) * .5);
    // 解け残りの雪。手前の縁に雪の断面が立ち、草へ影を落とす
    float left = thaw(L.xz), under = thaw(L.xz - vec2(.17)), over = thaw(L.xz + vec2(.15)), d = fbm(vec3(L.xz * .9, 44.)), sh = d - fbm(vec3(L.xz * .9 - vec2(.2), 44.));
    grass *= 1. - .6 * under * (1. - left);
    vec3 pack = mix(vec3(.5, .6, .86), vec3(.97, .95, .96), smoothstep(-.08, .07, sh)) * (.9 + .2 * vn(L * 9.));
    pack = mix(pack, vec3(1.), (1. - thaw(L.xz - vec2(.14))) * .6);
    pack = mix(pack, mix(vec3(.2, .26, .52), vec3(.52, .62, .9), vn(L * 8.)), (1. - over));
    grass = mix(grass, pack, left);
    float path = abs(L.z - 34. - 2.2 * sin(L.x * .3)) + (vn(L * 1.7) - .5) * .5;
    float deep = smoothstep(1., .15, path), flow = vn(vec3(L.x * 1.3 - uT * .7, L.z * 4.5 + vn(L * 1.4) * 2., 1.));
    vec3 water = mix(vec3(.12, .34, .36), vec3(.015, .1, .2), deep) * (.7 + .6 * flow);
    { vec2 g = L.xz * 3.4, j = floor(g); vec2 o = fract(g) - .5; float st = smoothstep(.42, .3, length(o * vec2(1., 1.4))) * step(.62, h13(vec3(j, 27.))); water = mix(water, water * 2.2 + vec3(.04, .03, .02), st * (1. - deep)); }
    water += vec3(.95, .72, .6) * smoothstep(.62, .86, fbm(vec3(L.x * .7 - uT * .18, L.z * 1.6, 2.))) * .5 + vec3(1.) * smoothstep(.8, .95, flow) * .45;
    water = mix(water, vec3(.9, .96, 1.), smoothstep(.16, .02, abs(path - .98 - (vn(vec3(L.x * 3. - uT, L.z * 3., 2.)) - .5) * .2)) * .75);
    grass = mix(grass, water, smoothstep(1.08, .94, path));
    { vec2 g = L.xz * 3.2, j = floor(g); vec2 o = fract(g) - .5 - (vec2(h13(vec3(j, 31.)), h13(vec3(j, 32.))) - .5) * .4; float e = length(o * vec2(1., 1.25)), bank = smoothstep(.98, 1.12, path) * smoothstep(1.55, 1.3, path); grass = mix(grass, mix(vec3(.12, .11, .15), vec3(.5, .46, .44), h13(vec3(j, 33.))) * (1.25 - 1.6 * max(0., o.x + o.y)), smoothstep(.43, .33, e) * bank); }
    { vec2 q = L.xz * 4.6, j = floor(q); float h = h13(vec3(j, 7.)); vec2 o = fract(q) - .5 - (vec2(h13(vec3(j, 9.)), h13(vec3(j, 10.))) - .5) * .5; float e = length(o) * (1. + .25 * cos(atan(o.y, o.x) * 5. + h * 9.)), patchy = smoothstep(.45, .68, vn(vec3(L.xz * .7, 1.)));
      vec3 petal = h < .5 ? vec3(.95, .93, .9) : h < .72 ? vec3(1., .66, .04) : h < .86 ? vec3(.85, .1, .1) : vec3(.3, .36, .9);
      float bloom = step(e, .3) * step(h13(vec3(j, 8.)), patchy * .8) * step(1.6, path) * (1. - left);
      grass = mix(grass, mix(petal, vec3(1., .72, .1), step(e, .09)), bloom); }
    c = mix(c, grass, M);
  }
  return c;
}
vec3 groundGlow(vec3 L){ float F = inForest(L); if (F <= 0.) return homeLight(L); float w = river(L), gl = smoothstep(.72, .9, vn(vec3(L.x * 3. - uT * .6, L.z * 8., uT * .2)));
  return (vec3(.25, .5, .7) * gl * smoothstep(1.1, .3, w) * .35 + vec3(.14, .18, .32) * moonPool(L.xz) * (.8 + .4 * vn(L * 3.))) * F; }
`.replace('float森 = 0.;\n', '');
const terrain = () => {
  const x0 = -34, z0 = -24, nx = 124, nz = 90, P = [], C = [], I = [], H = (i, j) => P[(j * (nx + 1) + i) * 3 + 1], q = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push(x0 + i, land(x0 + i, z0 + j), z0 + j);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i, z = z0 + j, s = Math.hypot(H(Math.min(nx, i + 1), j) - H(Math.max(0, i - 1), j), H(i, Math.min(nz, j + 1)) - H(i, Math.max(0, j - 1))) / 2; let b = 0; const c = new THREE.Color(0, 0, 0);
    for (const [u, v, , k] of SPOTS) { const w = 1 / ((x - u) ** 2 + (z - v) ** 2 + 6) ** 2; b += w; c.add(q.set(k).multiplyScalar(w)); }
    c.multiplyScalar(1 / b).lerp(q.set('#1b1824'), ease(0.45, 1.3, s)); C.push(c.r, c.g, c.b);
    if (i < nx && j < nz) { const n = j * (nx + 1) + i; I.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = paint({ roughness: 0.9, transparent: true }, { decl: GROUND, tint: 'float n = fbm(vL * vec3(.8, 1.6, .8)), k = vn(vL * 5.); diffuseColor.rgb *= .5 + .85 * n + .16 * k; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.5, .55, .72), smoothstep(.5, .72, vn(vL * .55 + 7.)) * .7); vec3 F = normalize(cross(dFdx(vL), dFdy(vL))); float st = smoothstep(.8, .6, abs(F.y) + (vn(vL * 2.) - .5) * .1) * (1. - homeSnow(vL)), b = vL.y * 1.15 + 1.2 * vn(vL * vec3(.45, .2, .45)) + .4 * vn(vL * 1.7), e = fract(b); vec3 rk = mix(vec3(.045, .04, .08), vec3(.16, .14, .24), h13(vec3(floor(b), 3., 5.))) * (.55 + .95 * vn(vec3(vL.x * 2.6, vL.y * 7., vL.z * 2.6))); rk *= mix(.3, 1., smoothstep(.0, .18, e)); rk = mix(rk, vec3(.56, .66, .92), smoothstep(.64, .72, e) * smoothstep(1., .93, e) * (.35 + .65 * vn(vL * 2.2))); diffuseColor.rgb = mix(diffuseColor.rgb, rk, st); if (st < .6) diffuseColor.rgb = mix(diffuseColor.rgb, ground(vL, diffuseColor.rgb, n), 1. - st);', glow: 'totalEmissiveRadiance += groundGlow(vL); float s = h13(floor(vL * 14.)); totalEmissiveRadiance += diffuseColor.rgb * step(.9965, s) * (.6 + .6 * sin(uT * 3. + s * 900.)) * 1.6;', k: 0.8 }), f = m.onBeforeCompile;
  // 遠い地面は霧の色で塗らず、背景の絵へ溶かす
  m.onBeforeCompile = (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.a = 1. - smoothstep(fogNear, fogFar, vFogDepth);\n#endif'); };
  // 地面は区画に分けて、画面の外を描かない
  const o = new THREE.Group(), TX = 16, TZ = 15;
  for (let j0 = 0; j0 < nz; j0 += TZ) for (let i0 = 0; i0 < nx; i0 += TX) { const t = new THREE.BufferGeometry(), idx = [], box = new THREE.Box3();
    for (let j = j0; j < Math.min(nz, j0 + TZ); j++) for (let i = i0; i < Math.min(nx, i0 + TX); i++) for (let k = 0; k < 6; k++) { const v = I[(j * nx + i) * 6 + k]; idx.push(v); box.expandByPoint(new V3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); }
    for (const a in g.attributes) t.setAttribute(a, g.attributes[a]); t.setIndex(idx); t.boundingBox = box; t.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const q = new THREE.Mesh(t, m); q.receiveShadow = true; q.renderOrder = -10; o.add(q); }
  return o;
};

// ---- 鏡の間の石と布 ----
const ASHLAR = `vec2 q = vec2(mix(vL.x, vL.z, step(vL.x, .1)), vL.y - 30.); float row = floor(q.y / .78), x = q.x / 1.45 + .5 * mod(row, 2.), col = floor(x); vec2 d = vec2((.5 - abs(fract(x) - .5)) * 1.45, (.5 - abs(fract(q.y / .78) - .5)) * .78); d += (vec2(vn(vec3(q * 7., 1.)), vn(vec3(q * 7., 5.))) - .5) * .035;`;
const ashlar = () => paint({ roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.4 }, {
  tint: `${ASHLAR} float h = h13(vec3(col, row, 2.)), n = fbm(vec3(q * 2.6, h * 7.)), mortar = smoothstep(.045, .022, min(d.x, d.y)); vec3 c = mix(vec3(.052, .055, .09), vec3(.125, .112, .15), h) * (.55 + .9 * n); c = mix(c, vec3(.2, .2, .27), smoothstep(.62, .8, vn(vec3(q * 9., 3.))) * .35); c *= 1. - .3 * smoothstep(.5, .72, fbm(vec3(q.x * 4., q.y * .8, 8.))); c *= .62 + .38 * smoothstep(0., 1.1, q.y); diffuseColor.rgb = mix(c, vec3(.012, .011, .018), mortar);`,
  glow: `${ASHLAR} vec2 sg = sign(vec2(fract(x) - .5, fract(q.y / .78) - .5)); vec2 bev = sg * smoothstep(.13, .025, d); vec2 ch = vec2(fbm(vec3(q * 4.5, 1.)) - fbm(vec3(q * 4.5 + vec2(.22, 0.), 1.)), fbm(vec3(q * 4.5, 1.)) - fbm(vec3(q * 4.5 + vec2(0., .22), 1.))); vec3 tu = vL.x < .1 ? vec3(0., 0., 1.) : vec3(1., 0., 0.); vec2 tilt = bev * .75 + ch * 1.1; normal = normalize(normal + (viewMatrix * vec4(tu * tilt.x + vec3(0., 1., 0.) * tilt.y, 0.)).xyz);` });

// ---- 共有の材質 ----
let KM = null;
const stock = () => (KM ||= {
  brick: paint({ map: castle(false), emissiveMap: castle(true), emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.88 }),
  roof: paint({ map: shingle(), roughness: 0.62 }, { tint: 'float n = fbm(vL * vec3(1.5, 1.1, 1.5)) + .3 * vn(vL * 7.), e = fract(vMapUv.y * 8.), s = smoothstep(.8, .86, n + .14 * e + .2 * smoothstep(.5, .1, vMapUv.y / 2.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, 1.), s * smoothstep(.62, .95, e) * .8);' }),
  matte: matte(), glossy: glossy(), gold: golden(), gem: crystal(), glow: ember(),
  paper: ashlar(),
  pillar: paint({ roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 }, { tint: 'float n = fbm(vL * vec3(2.2, .8, 2.2)), v = abs(fbm(vL * vec3(1.3, .55, 1.3) + 4.) - .5); diffuseColor.rgb *= .62 + .7 * n; diffuseColor.rgb += vec3(.12, .12, .17) * smoothstep(.035, .0, v);' }),
  turf: paint({ roughness: 0.95 }, { tint: 'float t = fbm(vL * 4.5); diffuseColor.rgb *= .5 + t; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.9, 1.7, .8) + .03, step(.74, vn(vL * 17.))); diffuseColor.rgb *= 1. - .45 * step(.7, vn(vL * 13. + 5.));' }), marble: paint({ roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.15 }, { tint: 'float wv = fbm(vL * 2.1 + 3.), v1 = abs(fbm(vL * 1.1 + wv * 1.8) - .5), v2 = abs(vn(vL * 2.6 + wv * 3.) - .5); diffuseColor.rgb *= .78 + .44 * fbm(vL * 1.7 + 9.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .075, .14), smoothstep(.035, .0, v1) * .85 + smoothstep(.025, .0, v2) * .45); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .46, .24), smoothstep(.02, .0, abs(fbm(vL * .9 + 21.) - .46)) * .5); diffuseColor.rgb *= 1. - .5 * step(.83, vn(vL * 11.)) * step(.55, fbm(vL * 2.4));' }), crag: paint({ roughness: 0.82 }, {
    tint: 'float n = fbm(vL * 1.3), s = fract(vL.y * 1.15 + fbm(vL * .7) * 2.2), c1 = abs(fbm(vec3(vL.x * 1.1, vL.y * .45, vL.z * 1.1) + 3.) - .5), c2 = abs(vn(vL * vec3(2.6, 4.2, 2.6)) - .5); diffuseColor.rgb *= (.55 + .85 * n) * (.8 + .34 * smoothstep(.05, .2, s) * smoothstep(.95, .55, s)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .01, .018), smoothstep(.022, .004, c1) + smoothstep(.02, .004, c2) * .6); vec3 pk = vec3((vL.x + vL.z) * 3.2 + vL.y * 2.2, vL.y * .9 - (vL.x + vL.z) * .5, 1.); diffuseColor.rgb *= 1. + .5 * smoothstep(.72, .86, vn(pk * vec3(2.4, .9, 1.)));',
    glow: 'vec3 P = vL * 3.4; float a = vn(P); vec3 gr = vec3(vn(P + vec3(.3, 0., 0.)) - a, vn(P + vec3(0., .3, 0.)) - a, vn(P + vec3(0., 0., .3)) - a); normal = normalize(normal - (viewMatrix * vec4(gr, 0.)).xyz * 1.5); float o = abs(fbm(vL * vec3(.7, 1.6, .7) + 11.) - .5), m = smoothstep(.54, .66, vn(vL * .45 + 2.)); totalEmissiveRadiance += vec3(1., .66, .22) * smoothstep(.009, .001, o) * m * (.35 + .9 * pow(vn(vL * 9. + uT * .4), 4.));' }),
  quartz: paint({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, flatShading: true }, { tint: 'diffuseColor.rgb *= .5 + .75 * smoothstep(.3, .75, fbm(vL * vec3(4.5, 2.2, 4.5)));', glow: 'vec3 V = normalize(vViewPosition); float f = 1. - abs(dot(normal, V)), cl = fbm(vL * 2.2 + (vec4(-V, 0.) * viewMatrix).xyz * .7), in1 = smoothstep(.42, .72, cl), sp = pow(vn(vL * 7. - (vec4(refract(-V, normal, .6), 0.) * viewMatrix).xyz * 3.), 6.); vec3 ir = (vec4(refract(-V, normal, .68), 0.) * viewMatrix).xyz; float c1 = h13(floor((vL + ir * .16) * 6.5)), c2 = h13(floor((vL.zxy + ir.zxy * .34) * 4.)); diffuseColor.rgb *= .55 + .9 * c1; totalEmissiveRadiance += diffuseColor.rgb * (step(.72, c2) * .9 + pow(max(0., dot(normal, V)), 3.) * .3) + vec3(1.) * step(.93, c1) * .5 + vec3(1., .95, .9) * pow(max(0., dot(reflect(-V, normal), normalize(vec3(-.3, .75, .6)))), 30.) * 1.6; totalEmissiveRadiance += diffuseColor.rgb * (.12 + .75 * in1 + .55 * f * f + 2.2 * sp) + vec3(.8, .85, 1.) * (pow(f, 4.) * .35 + in1 * in1 * .12);' }),
  hoard: paint({ roughness: 0.3, metalness: 0.95 }, {
    tint: 'vec3 p = vL * 3.6; vec2 g = p.xz + vec2(p.y * .55, p.y * .35); float best = 0., tone = 0., edge = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = floor(g) + vec2(x, y); float h = h13(vec3(c, 3.)), h2 = h13(vec3(c, 8.)); vec2 d = g - c - vec2(h, h2); float R = .46 + .24 * h2, e = length(d * vec2(1., 1.1 + .5 * h)) / R; if (e < 1. && h > best) { best = h; tone = h2; edge = e; } } float rim = smoothstep(.7, .84, edge) * smoothstep(1., .9, edge); diffuseColor.rgb *= best > 0. ? (.45 + .75 * tone) * (1. + .55 * rim) * (1. - .55 * smoothstep(.9, 1., edge)) : .16;' }),
  velvet: paint({ roughness: 0.92, sheen: 1, sheenColor: new THREE.Color('#ff5a62'), sheenRoughness: 0.32, side: THREE.DoubleSide }, { tint: 'diffuseColor.rgb *= .85 + .3 * vn(vec3(vL.x * 22., vL.y * 3., vL.z * 22.));' }),
  carve: paint({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }, { tint: 'float g = vn(vec3(vL.x * 3. + vn(vL * 4.) * 2., vL.y * 14., vL.z * 14.)); diffuseColor.rgb *= .62 + .7 * g;' }),
  oldgold: paint({ roughness: 0.34, metalness: 0.95 }, { tint: 'float n = fbm(vL * 5.); diffuseColor.rgb *= .72 + .5 * n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .06, .03), smoothstep(.5, .72, fbm(vL * 2.3 + 7.)) * .7);' }),
  cloth: paint({ roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color('#ff6a5a'), side: THREE.DoubleSide }),
  bark: paint({ roughness: 0.95 }, { tint: 'float lum = dot(diffuseColor.rgb, vec3(.33)), dk = smoothstep(.3, .12, lum); float fu = abs(vn(vec3(vL.x * 6. + vn(vL * 1.6) * 3., vL.y * 1.1, vL.z * 6.)) - .5); diffuseColor.rgb *= mix(1., (.4 + 1.25 * smoothstep(.02, .26, fu)) * (.6 + .8 * fbm(vec3(vL.x * 5., vL.y * 1.3, vL.z * 5.))), dk); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.055, .14, .075) * (.5 + 1.4 * vn(vL * 14.)), smoothstep(.55, .68, fbm(vL * 1.7 + 4.)) * dk * .85);', glow: 'vec3 P = vec3(vL.x * 7., vL.y * 1.6, vL.z * 7.); float a = vn(P); vec3 gr = vec3(vn(P + vec3(.35, 0., 0.)) - a, vn(P + vec3(0., .35, 0.)) - a, vn(P + vec3(0., 0., .35)) - a); normal = normalize(normal - (viewMatrix * vec4(gr, 0.)).xyz * 1.6); totalEmissiveRadiance += vec3(.05, .09, .2) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5);' }),
  stone: paint({ roughness: 0.88 }, { tint: 'diffuseColor.rgb *= .6 + .8 * fbm(vL * 2.3);' }),
  wood: paint({ roughness: 0.7 }, { tint: 'float g = vn(vec3((vL.x + vL.z) * 1.4, vL.y * 9., (vL.x - vL.z) * 9.)); diffuseColor.rgb *= .68 + .5 * g;' }),
  plaster: paint({ roughness: 0.92 }, { tint: 'diffuseColor.rgb *= .78 + .34 * fbm(vL * 1.7);' }),
  apple: paint({ roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.03 }, { glow: GLOSS }),
});
// 細かい金物と宝石は影を落とさない
const noCast = (K) => { K.gold.userData.noCast = K.crag.userData.noCast = K.hoard.userData.noCast = K.quartz.userData.noCast = K.gem.userData.noCast = K.glossy.userData.noCast = K.oldgold.userData.noCast = K.cloth.userData.noCast = K.plaster.userData.noCast = true; return K; };

// ---- 手すり ----
const railing = (list) => {
  const K = stock(), piles = {}, r = rng(77), out = new THREE.Group();
  for (const R of list) {
    const [x, y, z] = R.c, L = R.e[0], H = R.e[1], a = y > 29.5 ? 'hall' : x < -2.5 || (y > 24.5) ? 'wood' : x < 25.2 ? 'home' : y < 14.2 && x < 45 ? 'mine' : x < 59 ? 'apple' : 'peak', p = (piles[a] ||= new Pile());
    let u = new V3(...R.u); const v = new V3(...R.v), w = new V3(...R.w); if (u.clone().cross(v).dot(w) < 0) u = u.negate();
    const B = new THREE.Matrix4().makeBasis(u, v, w).setPosition(x, y, z), put = (mat, g, c, at) => p.push(mat, dye(g.translate(...at), c).applyMatrix4(B)), n = Math.max(1, Math.round(L * 2 / 0.44));
    if (a === 'hall') {
      for (let i = 0; i <= n; i++) { const s = -L + L * 2 * i / n; put(K.gold, cy(0.022, 0.03, H * 1.8, 6), '#a9c0ea', [s, 0, 0]); put(K.gold, sp(0.055, 8, 6), '#cfe0ff', [s, -H * 0.15, 0]); }
      put(K.glossy, bx(L * 2 + 0.08, 0.09, 0.13), '#120e14', [0, H, 0]); put(K.gold, bx(L * 2 + 0.1, 0.025, 0.15), '#cfe0ff', [0, H - 0.055, 0]); put(K.gold, bx(L * 2, 0.04, 0.09), '#8fa4cc', [0, -H * 0.86, 0]);
    } else if (a === 'wood') {
      const k = Math.max(2, Math.round(L * 1.4)), pts = []; for (let i = 0; i <= k; i++) pts.push([-L + L * 2 * i / k, H * (0.55 + 0.35 * r()), (r() - 0.5) * 0.1]);
      put(K.bark, limb(pts, 0.075, 0.05, k * 3, 6, 0.2), snowy('#4a3f46', '#28222c', 0.45), [0, 0, 0]);
      for (let i = 0; i <= n; i += 2) { const s = -L + L * 2 * i / n, q = (r() - 0.5) * 0.3; put(K.bark, limb([[s + q, -H * 1.5, 0], [s, 0, 0.04 * r()], [s - q * 0.6, H * (1.1 + r() * 0.7), 0]], 0.07, 0.025, 5, 5, 0.2), snowy('#4a3f46', '#28222c', 0.55), [0, 0, 0]); }
    } else if (a === 'home') {
      for (let i = 0; i <= n; i++) { const s = -L + L * 2 * i / n; put(K.wood, bx(0.09, H * 1.7, 0.05), '#7a4a2c', [s, 0, 0]); put(K.wood, sp(0.06, 6, 4), '#b4412f', [s, H * 0.9, 0]); }
      put(K.wood, bx(L * 2 + 0.1, 0.08, 0.1), '#a06a3c', [0, H * 0.5, 0]); put(K.wood, bx(L * 2, 0.06, 0.07), '#6b4027', [0, -H * 0.55, 0]);
    } else if (a === 'mine') {
      for (let i = 0; i <= n; i += 2) { const s = -L + L * 2 * i / n; put(K.wood, bx(0.13, H * 2, 0.13), '#8a6242', [s, 0, 0]); put(K.gem, shard(0.05, 0.2), i % 4 ? '#bfe0ff' : '#ff2c4a', [s, H, 0]); }
      put(K.wood, bx(L * 2 + 0.12, 0.09, 0.11), '#a57a52', [0, H * 0.7, 0]); put(K.glow, bx(L * 2, 0.035, 0.05), col('#ffb765', 1.5), [0, H * 0.7 + 0.06, 0]); put(K.wood, bx(L * 2, 0.08, 0.08), '#5f4430', [0, -H * 0.5, 0]);
    } else if (a === 'apple') {
      for (let i = 0; i <= n; i++) { const s = -L + L * 2 * i / n; put(K.glossy, cy(0.028, 0.04, H * 1.9, 6), '#f4ead8', [s, 0, 0]); put(K.glossy, sp(0.07, 10, 8), '#c4101f', [s, H, 0]); }
      put(K.glossy, bx(L * 2, 0.06, 0.07), '#fff6e6', [0, H * 0.45, 0]);
    } else {
      for (let i = 0; i < n; i++) { const s = -L + L * 2 * (i + 0.5) / n + (r() - 0.5) * 0.12, big = r(), R = 0.15 + big * big * 0.19, tone = ['#a9a3b8', '#a89a90', '#c4bcb0', '#85829c', '#b59f8e'][r() * 5 | 0], snowy = r() < 0.35 ? 1 : 0.2, g = sp(R * 0.96, 14, 10).scale(0.95 + r() * 0.45, 0.62 + r() * 0.3, 0.9 + r() * 0.2).rotateY(r() * 6);
        put(K.matte, g, (a, b, c, m) => blend(blend('#2f4a34', tone, ease(-0.55, 0.15, m + 0.25 * Math.sin(a * 31 + c * 27))), '#f2f5ff', ease(0.6, 0.95, m) * snowy), [s, -H * 0.3 + R * 0.25, (r() - 0.5) * 0.1]); if (r() < 0.5) put(K.matte, sp(0.08 + r() * 0.05, 7, 5), '#c9c2d6', [s + 0.22, -H * 0.55, (r() - 0.5) * 0.3]); }
      for (let i = 0; i < n * 0.6; i++) { const s = -L + L * 2 * r(); put(K.cloth, sp(0.075 + r() * 0.03, 5, 4), r() < 0.7 ? '#d01424' : '#fff7f2', [s, H * (0.2 + r() * 0.5), (r() < 0.5 ? -1 : 1) * (0.14 + r() * 0.08)]); }
    }
  }
  for (const k in piles) piles[k].pour(out); return out;
};

// ---- 動くもの ----
const riders = {
  boar(m, K, g, anim) {
    const p = new Pile(), S = m.r / 0.62, fur = (x, y, z, n) => blend('#3a3340', '#14101a', 0.5 - n * 0.5);
    p.add(K.matte, sp(0.42, 16, 12), fur, 0, 0.46, 0, 0, [1.35, 1, 0.9]); p.add(K.matte, sp(0.3, 14, 10), fur, 0.5, 0.42, 0, 0, [1.15, 0.95, 0.9]); p.add(K.matte, cy(0.13, 0.19, 0.3, 10), fur, 0.84, 0.36, 0, [0, 0, -1.5]); p.add(K.matte, cy(0.14, 0.13, 0.05, 10), '#8a4a50', 1, 0.36, 0, [0, 0, -1.5]);
    for (let i = 0; i < 9; i++) p.add(K.matte, cy(0, 0.05, 0.28, 5), i % 2 ? '#d9dff0' : '#5a4e60', 0.4 - i * 0.12, 0.84 - Math.abs(i - 3) * 0.02, 0, [0, 0, 0.5]);
    for (const s of [-1, 1]) { p.add(K.glossy, limb([[0, 0, 0], [0.12, 0.02, 0.05 * s], [0.15, 0.17, 0.08 * s]], 0.045, 0.008, 6, 6, 0), '#fff4dc', 0.83, 0.32, 0.11 * s); p.add(K.matte, cy(0, 0.09, 0.22, 6), '#241d28', 0.42, 0.72, 0.17 * s, [0.3 * s, 0, 0.4]); p.add(K.glow, sp(0.042, 8, 6), col('#ff2b1c', 3), 0.68, 0.53, 0.18 * s); for (const x of [-0.32, 0.3]) p.add(K.matte, cy(0.08, 0.05, 0.36, 7), '#1b161f', x, 0.16, 0.2 * s); }
    const b = new THREE.Group(); p.pour(b); b.scale.setScalar(S); g.add(b); let turn = 0;
    anim.push((t) => { const v = m.vx || 0; if (Math.abs(v) > 0.05) turn += ((v > 0 ? 0 : Math.PI) - turn) * 0.12; b.rotation.y = turn; b.position.y = Math.abs(Math.sin(t * 11)) * 0.07 * Math.min(1, Math.abs(v)); b.rotation.z = Math.sin(t * 11) * 0.05 * Math.min(1, Math.abs(v)); });
  },
  chimney(m, K, g) {
    const p = new Pile(), r = rng(5), R = m.r * 1.3;
    for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) { const a = (i + (j % 2) * 0.5) / 8 * TAU, q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); p.add(K.stone, bx(0.5, 0.25, 0.3), blend('#8a4038', '#5a2c30', r()), Math.cos(a) / q * R * 0.6, 0.1 + j * 0.28, Math.sin(a) / q * R * 0.6, Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) + 0.05 ? Math.PI / 2 : 0); }
    p.add(K.stone, bx(R * 1.75, 0.22, R * 1.75), '#6e4a48', 0, 3.42, 0); p.add(K.matte, sp(R * 0.95, 14, 8), '#f1f5ff', 0, 3.46, 0, 0, [1.05, 0.3, 1.05]); p.add(K.matte, cy(0.3, 0.34, 0.4, 10), '#3a2a2c', 0, 3.75, 0); p.add(K.glow, cy(0.24, 0.24, 0.02, 10), col('#ff7a2a', 1.6), 0, 3.96, 0); p.pour(g);
    const s = veil(new THREE.PlaneGeometry(2.4, 6).translate(0, 3, 0).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Math.PI / 4)).translate(0, 3.9, 0), 'void main(){ vec2 q = vec2(u.x - .5 - .16 * sin(u.y * 4. - uT * .7) * u.y, u.y); float n = fbm(vec3(q.x * 6., q.y * 5. - uT * .6, uT * .1)); gl_FragColor = vec4(mix(vec3(.75, .5, .42), vec3(.5, .48, .66), u.y), smoothstep(.06 + u.y * .4, 0., abs(q.x)) * smoothstep(0., .08, u.y) * smoothstep(1., .35, u.y) * smoothstep(.22, .7, n) * .85); }', {}, false); g.add(s);
  },
  cart(m, K, g, anim) {
    const p = new Pile(), r = rng(9), W = m.r * 1.35, wheels = [];
    p.add(K.wood, bx(W * 1.5, 0.62, W * 1.2), '#7d5636', 0, 0.62, 0); for (const s of [-1, 1]) { p.add(K.gold, bx(W * 1.54, 0.07, 0.06), '#b98a4a', 0, 0.95, s * W * 0.6); p.add(K.gold, bx(W * 1.54, 0.07, 0.06), '#7e6a5a', 0, 0.36, s * W * 0.6); for (const x of [-0.5, 0, 0.5]) p.add(K.gold, bx(0.07, 0.66, 0.05), '#8b7358', x * W * 1.4, 0.62, s * W * 0.61); }
    for (const x of [-1, 1]) p.add(K.gold, bx(0.06, 0.07, W * 1.24), '#b98a4a', x * W * 0.75, 0.95, 0);
    for (let i = 0; i < 26; i++) p.add(K.gem, shard(0.09 + r() * 0.08, 0.3 + r() * 0.3), ['#ff1e3c', '#e9f6ff', '#5fb8ff', '#ff6a86', '#ffd06a'][i % 5], (r() - 0.5) * W * 1.2, 0.85 + r() * 0.08, (r() - 0.5) * W * 0.9, [(r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 1.2]);
    p.pour(g); g.add(halos([[0, 1.2, 0, 3, '#ff8a7a', 0.35]]));
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = new THREE.Group(), q = new Pile(); q.add(K.gold, cy(0.2, 0.2, 0.08, 14), '#5b5560', 0, 0, 0, [Math.PI / 2, 0, 0]); q.add(K.gold, bx(0.34, 0.05, 0.09), '#b99a6a'); q.add(K.gold, bx(0.05, 0.34, 0.09), '#b99a6a'); q.pour(w); w.position.set(x * W * 0.5, 0.2, z * W * 0.55); g.add(w); wheels.push(w); }
    let a = 0; anim.push((t, w) => { a -= (m.vx || 0) * (w && w.dt ? w.dt : 1 / 60) / 0.2; for (const k of wheels) k.rotation.z = a; });
  },
  trolley(m, K, g, anim) {
    const p = new Pile(), W = m.hw, D = m.hd;
    p.add(K.wood, bx(W * 2, m.th * 2, D * 2), '#8a5f3c', 0, -m.th, 0); for (let i = 0; i < 6; i++) p.add(K.wood, bx(0.02, 0.012, D * 2), '#3a2618', -W + (i + 0.5) * W / 3, 0.004, 0);
    p.add(K.gold, bx(W * 2.06, 0.05, 0.05), '#e0a850', 0, 0.02, D); p.add(K.gold, bx(0.05, 0.05, D * 2.06), '#e0a850', W, 0.02, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { p.add(K.gold, cy(0.035, 0.035, 1.9, 8), '#d79a48', x * W * 0.98, 0.95, z * D * 0.98); p.add(K.gold, limb([[x * W, 1.9, z * D], [x * W * 0.7, 2.3, z * D * 0.7], [0, 2.55, 0]], 0.035, 0.035, 8, 6, 0), '#d79a48'); }
    p.add(K.gold, tr(0.13, 0.04, 8, 16), '#ffce7a', 0, 2.68, 0, Math.PI / 4); p.add(K.gem, shard(0.13, 0.42), '#ff2442', 0, 2.05, 0, [Math.PI, 0, 0]); p.pour(g); g.add(halos([[0, 1.9, 0, 2.2, '#ff7a6a', 0.5]]));
    for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
      const q = new Pile(), w = (x ? D : W) * 2, leaf = new THREE.Group(); let k = 1; for (const y of [0.16, m.wall]) q.add(K.gold, bx(x ? 0.05 : w, 0.05, x ? w : 0.05), '#d79a48', 0, y, 0);
      for (let i = 0; i < 6; i++) q.add(K.gold, cy(0.02, 0.02, m.wall, 6), '#b98038', x ? 0 : (i / 5 - 0.5) * (w - 0.1), m.wall / 2, x ? (i / 5 - 0.5) * (w - 0.1) : 0);
      q.pour(leaf); leaf.position.set(x * (W - 0.05), 0, z * (D - 0.05)); g.add(leaf); anim.push(() => { k += ((m.open.includes(s) ? 0.02 : 1) - k) * 0.25; leaf.scale.y = k; });
    }
  },
};
const uvs = (g, a, b) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; };
const stageAt = (group) => (f) => { const p = new Pile(), g = new THREE.Group(); f(p, g); p.pour(g); group.add(g); return g; };

// ---- 0 鏡の間 ----
const arch = (w, y0, y1, y2) => { const s = new THREE.Shape(); s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, y1); s.quadraticCurveTo(w * 0.86, mix(y1, y2, 0.62), 0, y2); s.quadraticCurveTo(-w * 0.86, mix(y1, y2, 0.62), -w, y1); return s; };
const tube = (pts, r, n = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new V3(...q)), closed), n, r, 6, closed);
const drape = (x, y0, y1, side) => {
  const g = new THREE.PlaneGeometry(1, 1, 54, 22), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = a.getY(i) + 0.5, k = Math.abs(v - 0.36), w = 0.28 + 1.05 * k ** 0.8 * (v > 0.36 ? 1.15 : 0.8), f = Math.sin(u * 30 + Math.sin(u * 9 + v * 3) * 1.3), fold = Math.sign(f) * Math.abs(f) ** 0.65; a.setXYZ(i, x + side * w * (1 - u) * 1.05, mix(y0, y1, v) - 0.25 * Math.sin(u * Math.PI) * v - 0.05 * (1 - v) * fold, 0.24 + 0.15 * fold * (0.45 + k * 1.3)); }
  g.computeVertexNormals(); return g;
};
// 石の柱: 縦の溝を彫った軸と、葉を巻いた柱頭
const pillar = (p, K, x, z) => {
  const shaft = new THREE.CylinderGeometry(0.17, 0.2, 5.2, 48, 1, true), a = shaft.attributes.position;
  for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 - 0.17 * Math.abs(Math.sin(t * 6)) ** 0.6; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); }
  shaft.computeVertexNormals(); const stone = '#7d7794';
  p.add(K.pillar, shaft, stone, x, 33.25, z);
  p.add(K.pillar, bx(0.56, 0.34, 0.56), stone, x, 30.17, z); p.add(K.pillar, ln([[0.27, 0], [0.29, 0.08], [0.22, 0.14], [0.26, 0.22], [0.2, 0.3]], 20), stone, x, 30.34, z);
  p.add(K.pillar, ln([[0.17, 0], [0.22, 0.05], [0.18, 0.1], [0.19, 0.3], [0.3, 0.55], [0.28, 0.58]], 20), stone, x, 35.82, z); p.add(K.pillar, bx(0.62, 0.2, 0.62), stone, x, 36.5, z);
  p.add(K.oldgold, tr(0.19, 0.028, 6, 20), '#c79a50', x, 35.84, z, [Math.PI / 2, 0, 0]); p.add(K.oldgold, tr(0.22, 0.028, 6, 20), '#c79a50', x, 30.66, z, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; p.add(K.pillar, sp(0.085, 8, 6), '#8e88a6', x + Math.cos(t) * 0.24, 36.14, z + Math.sin(t) * 0.24, -t, [0.75, 2.2, 0.75]); p.add(K.pillar, sp(0.07, 8, 6), '#9a94b0', x + Math.cos(t + 0.39) * 0.27, 36.36, z + Math.sin(t + 0.39) * 0.27); }
};
const candle = (p, K, x, y, z, h) => { p.add(K.matte, cy(0.042, 0.048, h, 10), '#fff0d6', x, y + h / 2, z); p.add(K.glow, sp(0.052, 8, 8), col('#ffb04a', 2.6), x, y + h + 0.1, z, 0, [0.9, 2.1, 0.9]); };
const tower = (p, K, x, z, r, y0, y1, h, flag) => {
  p.push(K.brick, dye(uvs(cy(r, r * 1.06, y1 - y0, 20), r * TAU / 4, (y1 - y0) / 4), '#b4aec8').translate(x, (y0 + y1) / 2, z)); p.add(K.stone, cy(r * 1.18, r * 1.02, 0.5, 20), '#4b4458', x, y1 + 0.1, z);
  for (let i = 0; i < 10; i++) p.add(K.stone, bx(0.34, 0.4, 0.3), '#5a5268', x + Math.cos(i / 10 * TAU) * r * 1.08, y1 + 0.5, z + Math.sin(i / 10 * TAU) * r * 1.08, -i / 10 * TAU);
  p.add(K.roof, uvs(cy(0.03, r * 1.2, h, 24, 8), Math.max(1, Math.round(r * 1.8)), 2), '#fff', x, y1 + 0.42 + h / 2, z);
  // 屋根に厚く積もって、下の縁が垂れる雪
  { const rows = 9, seg = 40, a = [], idx = []; for (let j = 0; j <= rows; j++) { const v = j / rows; for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, low = 0.5 + 0.13 * Math.sin(t * 3 + x) + 0.08 * Math.sin(t * 7 + z) + 0.04 * Math.sin(t * 13), f = v * low, rr = r * 1.2 * f + 0.03 + Math.sin(Math.min(1, v * 1.08) * Math.PI) ** 0.5 * 0.13 + (j === rows ? -0.06 : 0); a.push(x + Math.cos(t) * rr, y1 + 0.42 + h * (1 - f), z + Math.sin(t) * rr); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const q = j * (seg + 1) + i; idx.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(a.length / 3 * 2), 2)); sg.setIndex(idx); sg.computeVertexNormals(); p.add(K.matte, sg, (i, j, k, n) => blend('#93a6d8', '#f4f7ff', ease(0.1, 0.8, n))); }
  for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + x; p.add(K.matte, sp(0.2, 10, 6), '#e8eeff', x + Math.cos(t) * r * 1.14, y1 + 0.44, z + Math.sin(t) * r * 1.14, -t, [0.8, 0.55, 1.7]); }
  p.add(K.matte, new THREE.TorusGeometry(r * 1.17, 0.09, 8, 36).rotateX(Math.PI / 2), (a, b, c, n) => blend('#8fa2dc', '#f6f9ff', ease(-0.2, 0.7, n)), x, y1 + 0.46, z); p.add(K.gold, cy(0.02, 0.03, 1.1, 6), '#f0bd62', x, y1 + h + 0.8, z);
  if (flag) p.add(K.cloth, new THREE.PlaneGeometry(1.1, 0.4, 8, 1), '#c81626', x + 0.4, y1 + h + 1.1, z - 0.4, Math.PI / 4);
};
const hallScene = (K, group, anim) => stageAt(group)((p, g) => {
  p.add(K.paper, bx(11.6, 9.8, 0.4), '#fff', 5.4, 32.5, -0.2); p.add(K.paper, bx(0.4, 9.8, 9.6), '#fff', -0.2, 32.5, 4.4);
  p.add(K.pillar, bx(11.6, 0.3, 0.2), '#4c4862', 5.4, 36.6, 0.1); p.add(K.pillar, bx(0.2, 0.3, 9.4), '#4c4862', 0.1, 36.6, 4.5);
  for (const [y, h, d, c, m] of [[30.1, 0.2, 0.12, '#17121b', K.glossy], [30.95, 0.07, 0.1, '#c79a50', K.oldgold], [36.9, 0.1, 0.24, '#c79a50', K.oldgold], [37.2, 0.5, 0.36, '#17121b', K.glossy], [37.5, 0.1, 0.46, '#c79a50', K.oldgold]]) { p.add(m, bx(11.6, h, d), c, 5.4, y, d / 2); p.add(m, bx(d, h, 9.4), c, d / 2, y, 4.5); }
  for (let i = 0; i < 12; i++) { const x = 0.6 + i * 0.93; p.add(K.carve, bx(0.78, 0.68, 0.06), '#3a2420', x, 30.5, 0.03); p.add(K.carve, bx(0.56, 0.46, 0.06), '#20120f', x, 30.5, 0.05); p.add(K.carve, sp(0.15, 10, 6), '#4a2e24', x, 30.5, 0.06, 0, [1, 1.2, 0.35]); } for (let i = 0; i < 10; i++) { const z = 0.5 + i * 0.9; p.add(K.carve, bx(0.06, 0.68, 0.78), '#3a2420', 0.03, 30.5, z); p.add(K.carve, bx(0.06, 0.46, 0.56), '#20120f', 0.05, 30.5, z); p.add(K.carve, sp(0.15, 10, 6), '#4a2e24', 0.06, 30.5, z, 0, [0.35, 1.2, 1]); }
  for (const x of [1.83, 9.15, 10.85]) pillar(p, K, x, 0.26); for (const z of [2.25, 4.5, 6.75, 8.9]) pillar(p, K, 0.26, z); pillar(p, K, 0.3, 0.3);
  // 氷柱と霜の結晶
  { const r = rng(52), ICE = (a, b) => blend('#5aa8e0', '#eefaff', ease(-0.4, 0.4, b)); for (let i = 0; i < 70; i++) { const x = r() * 11, h = 0.18 + r() * r() * 0.8; p.add(K.gem, cy(h * 0.11, 0, h, 5), ICE, x, 36.68 - h / 2, 0.36 + r() * 0.1); } for (let i = 0; i < 54; i++) { const z = 0.3 + r() * 8.6, h = 0.18 + r() * r() * 0.8; p.add(K.gem, cy(h * 0.11, 0, h, 5), ICE, 0.36 + r() * 0.1, 36.68 - h / 2, z); }
    for (const [x, z, k] of [[0.4, 8.7, 1.2], [10.7, 0.4, 1.3], [0.5, 0.5, 1], [6.6, 0.4, 0.55], [4.3, 0.4, 0.55], [0.4, 3.4, 0.55], [0.4, 5.8, 0.6]]) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, t = i ? 0.5 : 0.05, h = k * (i ? 0.4 + r() * 0.5 : 1.3); p.add(K.gem, shard(h * 0.13, h), ICE, x + Math.cos(a) * 0.18 * k * (i ? 1 : 0), 30 + h * 0.3, z + Math.sin(a) * 0.18 * k * (i ? 1 : 0), [Math.sin(a) * t, a, -Math.cos(a) * t]); } }
  // 大鏡
  // 鏡の面。玉が近づくと光の輪が広がり、煙の顔(閉じた目、近くで開く)が浮かぶ
  const glass = new THREE.CircleGeometry(1, 64).scale(1.75, 2.4, 1).translate(5.5, 33.3, 0.06), magic = new THREE.Mesh(glass, lit(phys({ color: '#05060a', roughness: 0.22, metalness: 0.6 }), { decl: HALL, glow: `
    vec2 p = vL.xy - vec2(5.5, 33.3), e = p / vec2(1.75, 2.4); float d = length(e), R = length(p), rp = sin(d * 24. - uT * 5.) * exp(-d * 1.4) * uMagic; vec3 I = normalize(vL - uCamL); vec3 c = hall(vL + vec3(0., 0., .03), normalize(vec3(I.x + rp * .05, I.y + rp * .05, -I.z)));
    vec3 idle = c * 1.5 + mix(vec3(.04, .08, .2), vec3(.3, .48, .8), smoothstep(-1., 1., e.y)) + vec3(.5, .65, .9) * (smoothstep(.09, .0, abs(e.x + e.y * .6 + .35)) + .6 * smoothstep(.04, .0, abs(e.x + e.y * .6 - .05)));
    vec2 w = (p + vec2(I.x, I.y - .2) * .34) * 1.08 + .22 * (vec2(fbm(vec3(p * 1.8, uT * .22)), fbm(vec3(p * 1.8 + 7., uT * .27))) - .5);
    vec3 n = mix(vec3(.012, .02, .09), vec3(.06, .14, .36), smoothstep(1., .1, d));
    float head = smoothstep(1.2, .45, length(w / vec2(1.05, 1.5))), smoke = fbm(vec3(w * 2.3 + vec2(0., -uT * .35), uT * .1));
    float hair = smoothstep(.35, .7, fbm(vec3(atan(w.y, w.x) * 3. + R * 2.2 - uT * .3, R * 3., 2.))) * smoothstep(.75, 1.25, length(w / vec2(1.05, 1.5))) * smoothstep(1.1, .8, d);
    n += vec3(.3, .55, .85) * head * (.25 + .7 * smoke) + vec3(.42, .36, .85) * hair * .7;
    float ink = 0.;
    for (int k = 0; k < 2; k++) { vec2 a = w - vec2(k == 0 ? -.46 : .46, .34);
      ink = max(ink, smoothstep(.075, .025, abs(length(a - vec2(0., .24)) - .32)) * step(a.y, .06));
      ink = max(ink, smoothstep(.06, .02, abs(length(a - vec2(0., -.22)) - .56)) * step(.24, a.y) * step(abs(a.x), .34));
      float open = smoothstep(.72, .98, uMagic), eye = smoothstep(1., .7, length(a / vec2(.24, .11 * open + .001))) * open; n += vec3(.9, .97, 1.) * (eye * 1.1 + .25 * open * exp(-dot(a, a) * 22.)); }
    ink = max(ink, smoothstep(.05, .015, abs(w.x - .05 * smoothstep(-.1, -.3, w.y))) * step(-.3, w.y) * step(w.y, .36) * .7);
    ink = max(ink, smoothstep(.065, .02, abs(length(w - vec2(0., -.28)) - .42)) * step(w.y, -.62) * step(abs(w.x), .27));
    vec2 st = w - vec2(0., 1.12); ink = max(ink, smoothstep(.022, .004, abs(st.x * st.y) + dot(st, st) * .035));
    n += vec3(.75, .9, 1.) * ink * .95;
    float ring = smoothstep(.11, .0, abs(fract(R * 1.15 - uT * .5) - .5)); n += vec3(.55, .75, 1.) * ring * smoothstep(.55, 1.5, R) * .55;
    vec3 m = mix(idle * .8, n * .82, smoothstep(.05, .75, uMagic)); float haze = fbm(vec3(p * 1.5 + vec2(uT * .04, -uT * .03), 3.)); m = mix(m, vec3(.2, .25, .34) * (.6 + .8 * haze), smoothstep(.35, .8, haze) * .5 + .08); float rot = fbm(vec3(p * 3.4, 9.)) + .75 * smoothstep(.62, 1.02, d); m = mix(m, vec3(.05, .038, .026) * (.5 + 2. * vn(vec3(p * 14., 2.))), smoothstep(.95, 1.2, rot)); m *= 1. - .55 * smoothstep(.62, .9, vn(vec3(p * 23., 4.))) * smoothstep(.55, 1., d); m += vec3(.14, .17, .24) * smoothstep(.16, 0., abs(e.x * .8 + e.y * .55 + .28)) * (1. - .6 * uMagic); totalEmissiveRadiance += m;` })); g.add(magic);
  // 床に落ちる鏡の光と、広がる輪
  g.add(veil(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2).translate(5.5, 30.03, 3.1), 'uniform float uMagic; void main(){ vec2 p = vec2((u.x - .5) * 8., (1. - u.y) * 6.); float R = length(p * vec2(1., .85)), pool = smoothstep(1., .2, length(vec2(p.x / (1.6 + p.y * .25), (p.y - 2.) / 2.6))), ring = smoothstep(.1, .0, abs(fract(R * .85 - uT * .5) - .5)) * smoothstep(4.6, 1., R) * uMagic; gl_FragColor = vec4(vec3(.35, .55, 1.) * (pool * (.22 + .12 * uMagic) + ring * .4), 1.); }', { uMagic: U.uMagic }));
  const oval = (s, d, z, n = 48) => Array.from({ length: n }, (_, i) => [5.5 + Math.cos(i / n * TAU) * (1.75 + s), 33.3 + Math.sin(i / n * TAU) * (2.4 + s), z]);
  p.push(K.oldgold, dye(tube(oval(0.07, 0, 0.14), 0.085, 120, true), '#d0a456')); p.push(K.carve, dye(tube(oval(0.3, 0, 0.1), 0.2, 120, true), '#4a2a1c')); p.push(K.oldgold, dye(tube(oval(0.52, 0, 0.12), 0.06, 120, true), '#b88c44'));
  oval(0.16, 0, 0.24, 84).forEach(([x, y, z]) => p.add(K.oldgold, sp(0.042, 8, 6), '#e0b868', x, y, z));
  // 木の葉の彫り
  { const n = 40, pts = oval(0.31, 0, 0.3, n); pts.forEach(([x, y, z], i) => { const nx = pts[(i + 1) % n][0] - pts[(i + n - 1) % n][0], ny = pts[(i + 1) % n][1] - pts[(i + n - 1) % n][1], t = Math.atan2(ny, nx); for (const s of [-1, 1]) p.add(K.carve, sp(0.1, 10, 7), i % 2 ? '#6a3f26' : '#57321f', x - Math.sin(t) * 0.07 * s, y + Math.cos(t) * 0.07 * s, z, [0, 0, t + s * 0.6], [1.9, 0.62, 0.55]); if (i % 5 === 0) { p.add(K.oldgold, sp(0.085, 10, 8), '#d8ac5c', x, y, z + 0.07, 0, [1, 1, 0.6]); p.add(K.gem, shard(0.05, 0.16), '#ff2040', x, y, z + 0.14, [Math.PI / 2, 0, 0]); } }); }
  for (let i = -3; i <= 3; i++) p.add(K.oldgold, cy(0, 0.09, 0.62 - Math.abs(i) * 0.09, 6), '#e0b868', 5.5 + i * 0.2, 36.34 - Math.abs(i) * 0.05, 0.22, [0, 0, -i * 0.17]); p.add(K.gem, shard(0.14, 0.4), '#ff1a3a', 5.5, 36.0, 0.42, [0.3, 0, 0]);
  for (const s of [-1, 1]) { p.push(K.velvet, dye(drape(5.5 + s * 2.42, 30.05, 36.7, s), (x, y, z) => blend('#96081a', '#24020a', 0.5 - (z - 0.24) * 3.6))); p.add(K.oldgold, tr(0.22, 0.055, 8, 18), '#d8ac5c', 5.5 + s * 2.6, 32.44, 0.32, [Math.PI / 2, 0, 0], [1.1, 1, 1]); p.push(K.oldgold, dye(limb([[5.5 + s * 2.58, 32.4, 0.46], [5.5 + s * 2.7, 32, 0.48], [5.5 + s * 2.68, 31.6, 0.46]], 0.03, 0.07, 6, 6, 0.3), '#d8ac5c')); }
  p.add(K.oldgold, cy(0.06, 0.06, 7.4, 8), '#c79a50', 5.5, 36.72, 0.42, [0, 0, Math.PI / 2]); for (const s of [-1, 1]) p.add(K.oldgold, sp(0.13, 10, 8), '#d8ac5c', 5.5 + s * 3.74, 36.72, 0.42);
  // 雪の降る細窓
  const panes = []; for (const z of [1.125, 3.375, 5.625, 7.875]) { panes.push(new THREE.ShapeGeometry(arch(0.585, 31.1, 34.6, 36.2), 10).rotateY(Math.PI / 2).translate(0.035, 0, z)); const s = arch(0.62, 31.06, 34.6, 36.26).getPoints(10).map((q) => [0.07, q.y, z + q.x]); p.push(K.pillar, dye(tube(arch(0.72, 31.0, 34.6, 36.42).getPoints(12).map((q) => [0.1, q.y, z + q.x]), 0.13, 70, true), '#6e6886')); p.push(K.oldgold, dye(tube(s, 0.035, 70, true), '#8a8578')); p.add(K.pillar, bx(0.42, 0.14, 1.7), '#6e6886', 0.2, 30.96, z); p.add(K.matte, bx(0.22, 0.05, 1.1), '#eef8ff', 0.14, 31.07, z); }
  g.add(veil(mergeGeometries(panes), `void main(){ float y = (w.y - 31.) / 5.2; vec3 c = mix(vec3(.34, .62, .9), vec3(.04, .12, .3), y); c += vec3(.5, .6, 1.) * .35 * exp(-pow(abs(w.z - 5.) * .4, 2.) - pow(abs(w.y - 34.6) * .6, 2.)); for (int i = 0; i < 3; i++) { float k = 5. + float(i) * 3.; vec2 q = vec2(w.z * k + sin(uT * .6 + w.y * 2. + k) * .4, w.y * k + uT * (1.6 + k * .12)); vec2 f = fract(q) - .5; float h = h13(vec3(floor(q), k)); c += vec3(.9, .95, 1.) * step(.62, h) * smoothstep(.2, .06, length(f + (h - .8) * .8)); }
    vec2 r = vec2(w.z * 2.4 + w.y * 1.4, w.z * 2.4 - w.y * 1.4); vec2 f = abs(fract(r) - .5); c = mix(c * (.75 + .5 * h13(floor(vec3(r + .5, 3.)))), vec3(.008, .009, .014), smoothstep(.4, .43, max(f.x, f.y))); c = mix(c, vec3(.008, .009, .014), smoothstep(.04, .025, abs(mod(w.z - 1.125, 2.25) - 0.))); gl_FragColor = vec4(c, 1.); }`, {}, false));
  // 鉛の枠の窓から床に差す月の光の帯
  const beam = []; for (const z of [1.125, 3.375, 5.625, 7.875]) { const g0 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), a = g0.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = a.getZ(i) + 0.5; a.setXYZ(i, 0.3 + u * 4.6, 30.035, z + (v - 0.5) * (1.05 + u * 0.35) + u * 1.15); } beam.push(g0); }
  g.add(veil(mergeGeometries(beam), 'void main(){ float e = smoothstep(0., .12, u.y) * smoothstep(1., .88, u.y), tip = smoothstep(1., .72, u.x + .22 * pow(abs(u.y - .5) * 2., 2.)) * smoothstep(0., .08, u.x); vec2 r = vec2(u.x * 7. + u.y * 2.6, u.x * 7. - u.y * 2.6), f = abs(fract(r) - .5); float lead = 1. - .7 * smoothstep(.39, .45, max(f.x, f.y)); lead *= 1. - .8 * smoothstep(.05, .02, abs(u.y - .5)); gl_FragColor = vec4(vec3(.22, .36, .72) * e * tip * lead * (.52 - .22 * u.x), 1.); }'));
  g.add(shafts([1.125, 3.375, 5.625, 7.875].map((z) => [1.5, 30, z + 0.4, 0.9, 5.4, 0.5]), '#6c93e0', 0.09));
  // 燭台
  for (const [x, y, z] of FLAMES.slice(0, 7)) { const a = z < 1 && x > 0.5, d = a ? [0, 0, -0.45] : [-0.45, 0, 0]; p.push(K.oldgold, dye(limb([[x + d[0], y - 0.55, z + d[2]], [x + d[0] * 0.5, y - 0.66, z + d[2] * 0.5], [x, y - 0.36, z]], 0.045, 0.03, 8, 6, 0), '#c79a50')); p.add(K.oldgold, sp(0.13, 10, 8), '#d8ac5c', x + d[0], y - 0.5, z + d[2]); p.add(K.oldgold, cy(0.1, 0.05, 0.06, 12), '#d8ac5c', x, y - 0.33, z); candle(p, K, x, y - 0.32, z, 0.22); }
  for (const [x, y, z] of FLAMES.slice(7)) { p.add(K.oldgold, bx(1.04, 0.05, 1.04), '#c79a50', x, 31.08, z); p.add(K.oldgold, bx(1.04, 0.05, 1.04), '#8a6a38', x, 30.06, z); p.add(K.oldgold, ln([[0.26, 0], [0.24, 0.06], [0.06, 0.12], [0.04, 0.36], [0.1, 0.4], [0.09, 0.44], [0, 0.44]], 14), '#d8ac5c', x, 31.1, z); candle(p, K, x, y - 0.24, z, 0.14); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78, u = Math.cos(a) * 0.3, v = Math.sin(a) * 0.3; p.push(K.oldgold, dye(limb([[x, 31.3, z], [x + u * 0.7, 31.26, z + v * 0.7], [x + u, 31.42, z + v]], 0.025, 0.02, 6, 5, 0), '#c79a50')); candle(p, K, x + u, 31.42, z + v, 0.14); } }
  for (const [x, y, z, k] of [[3.0, 32.9, 1.7, 9], [8.6, 32.3, 4.2, 9]]) { const l = new THREE.PointLight('#ffa24c', k, 8, 1.6); l.position.set(x, y, z); g.add(l); }
  const lamp = [4.6, 36.2, 4.6]; p.add(K.oldgold, tr(0.95, 0.05, 8, 40), '#c79a50', ...lamp, [Math.PI / 2, 0, 0]); p.add(K.oldgold, tr(0.5, 0.04, 8, 30), '#c79a50', lamp[0], lamp[1] + 0.5, lamp[2], [Math.PI / 2, 0, 0]); p.add(K.oldgold, cy(0.02, 0.02, 5, 6), '#8a6a38', lamp[0], lamp[1] + 2.5, lamp[2]); p.add(K.gem, shard(0.13, 0.5), '#ff2444', lamp[0], lamp[1] + 0.1, lamp[2], [Math.PI, 0, 0]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, x = lamp[0] + Math.cos(a) * 0.95, z = lamp[2] + Math.sin(a) * 0.95; candle(p, K, x, lamp[1] + 0.05, z, 0.2); p.push(K.oldgold, dye(tube([[x, lamp[1], z], [lamp[0] + Math.cos(a) * 0.6, lamp[1] + 0.35, lamp[2] + Math.sin(a) * 0.6], [lamp[0], lamp[1] + 1.4, lamp[2]]], 0.015, 10), '#8a6a38')); p.add(K.gem, shard(0.035, 0.16), '#e9f6ff', x, lamp[1] - 0.06, z, [Math.PI, 0, 0]); }
  g.add(halos([...FLAMES.map(([x, y, z]) => [x + 0.06, y + 0.06, z + 0.06, 1.9, '#ff9a3c', 0.3]), [lamp[0], lamp[1] + 0.2, lamp[2], 4.6, '#ff9a3c', 0.22], [5.5, 33.3, 0.5, 7.5, '#8fb4ff', 0.1]]));
  // 塔の外側
  const cloth = lit(phys({ map: banner(), roughness: 0.82, sheen: 0.7, sheenColor: new THREE.Color('#ff6a5a'), side: THREE.DoubleSide, transparent: false, alphaTest: 0.5 }), { k: 0.6 });
  const flag = (x, z, ry, ph) => { const b = new THREE.PlaneGeometry(1.25, 5, 20, 20), a = b.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i), v = 0.5 - a.getY(i) / 5; a.setXYZ(i, u * (1 - 0.05 * Math.sin(v * 3)), a.getY(i), (0.05 + 0.13 * v) * Math.sin(u * 9 + v * 3 + ph) + 0.1 * v * Math.sin(v * 5 + ph)); } b.computeVertexNormals(); const m = new THREE.Mesh(b, cloth); m.position.set(x, 26.4, z); m.rotation.y = ry; m.castShadow = false; m.receiveShadow = true; g.add(m); };
  for (const x of [6.9, 9.4]) { flag(x, 9.2, 0, x); p.add(K.oldgold, cy(0.045, 0.045, 1.6, 8), '#c79a50', x, 28.95, 9.2, [0, 0, Math.PI / 2]); for (const s of [-0.8, 0.8]) p.add(K.oldgold, sp(0.09, 8, 6), '#d8ac5c', x + s, 28.95, 9.2); }
  for (const z of [2.2, 5.4]) { flag(11.2, z, Math.PI / 2, z); p.add(K.oldgold, cy(0.045, 0.045, 1.6, 8), '#c79a50', 11.2, 28.95, z, [Math.PI / 2, 0, 0]); for (const s of [-0.8, 0.8]) p.add(K.oldgold, sp(0.09, 8, 6), '#d8ac5c', 11.2, 28.95, z + s); }
  p.add(K.glossy, bx(0.3, 0.34, 9.3), '#1a141f', 11.06, 29.7, 4.5); p.add(K.gold, bx(0.34, 0.06, 9.3), '#cfe0ff', 11.08, 29.5, 4.5); p.add(K.glossy, bx(6.1, 0.34, 0.3), '#1a141f', 8.05, 29.7, 9.06); p.add(K.gold, bx(6.1, 0.06, 0.34), '#cfe0ff', 8.05, 29.5, 9.08);
  tower(p, K, -4.5, 3.4, 1.7, 12, 31.4, 4.6, true); tower(p, K, -9.4, 5.6, 1.35, 12, 28.6, 3.8, true); tower(p, K, -6.6, 9.8, 1, 12, 27.4, 3, false); tower(p, K, 13.6, -1.2, 1.6, 10, 27.2, 4.4, true); tower(p, K, 17.6, -3.4, 1.2, 8, 23.4, 3.4, false); p.push(K.brick, dye(uvs(bx(9, 12, 1), 2.25, 3), '#8f88a8').translate(-5, 19, 6.4));
});

// ---- 1 黒い森 ----
const tree = (p, K, r, x, z, h, R, twigs = 6) => {
  const y = land(x, z) - 0.7, s = () => (r() - 0.5) * 2, pts = [[x, y, z]]; for (let k = 1; k <= 5; k++) pts.push([x + s() * 0.32 * k, y + h * k / 5, z + s() * 0.32 * k]);
  p.push(K.bark, dye(limb(pts, R, R * 0.3, 16, 8, 0.2, 2.4), BARK)); const c = new THREE.CatmullRomCurve3(pts.map((q) => new V3(...q)));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(), e = R * (2.4 + r() * 1.6); p.push(K.bark, dye(limb([[x, y + R * 2.6, z], [x + Math.cos(a) * R * 1.3, y + R * 1.3, z + Math.sin(a) * R * 1.3], [x + Math.cos(a) * e, y + 0.5, z + Math.sin(a) * e]], R * 0.5, R * 0.1, 6, 5), BARK)); }
  for (let i = 0; i < twigs; i++) { const q = c.getPoint(0.42 + 0.56 * i / twigs), a = i * 2.4 + r(), l = h * (0.2 + 0.18 * r()), d = [Math.cos(a), Math.sin(a)]; p.push(K.bark, dye(limb([[q.x, q.y, q.z], [q.x + d[0] * l * 0.4, q.y + l * 0.1, q.z + d[1] * l * 0.4], [q.x + d[0] * l * 0.75, q.y + l * (0.45 + s() * 0.2), q.z + d[1] * l * 0.75], [q.x + d[0] * l * (1 + s() * 0.2), q.y + l * 0.5, q.z + d[1] * l]], R * 0.3, 0.025, 8, 5, 0.2), BARK));
    p.push(K.matte, dye(limb([[q.x + d[0] * l * 0.08, q.y + l * 0.05 + R * 0.24, q.z + d[1] * l * 0.08], [q.x + d[0] * l * 0.4, q.y + l * 0.1 + R * 0.24, q.z + d[1] * l * 0.4], [q.x + d[0] * l * 0.75, q.y + l * 0.47 + R * 0.12, q.z + d[1] * l * 0.75]], R * 0.19, 0.03, 6, 4, 0.25), '#dbe4fb')); }
};
const toadstool = (p, K, x, y, z, s, a = 0) => p.put((q) => { q.add(K.matte, ln([[0.13, 0], [0.09, 0.2], [0.075, 0.42], [0, 0.42]], 7), '#f6ead8'); q.add(K.glossy, ln([[0.05, 0.36], [0.4, 0.4], [0.37, 0.52], [0.22, 0.66], [0, 0.72]], 11), '#c30f1e'); for (let i = 0; i < 9; i++) { const b = i * 2.4, k = i < 1 ? 0 : i < 4 ? 0.17 : 0.31; q.add(K.matte, new THREE.OctahedronGeometry(0.055), '#fff6ec', Math.cos(b) * k, i < 1 ? 0.71 : i < 4 ? 0.67 : 0.55, Math.sin(b) * k, 0, [1, 0.6, 1]); } }, x, y, z, [Math.sin(a) * 0.2, a, Math.cos(a) * 0.2], s);
const watchers = (group, anim, list) => {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 14), new THREE.MeshBasicMaterial({ fog: false }), list.length * 4), S = list.map(() => 1), P = new V3(), W = new V3(), Q = new V3(); m.userData.fx = true; m.frustumCulled = false; const X = new V3(1, 0, -1).normalize(), N = new V3(1, 0.98, 1).normalize();
  list.forEach(([, , , , c], i) => { for (let k = 0; k < 4; k++) m.setColorAt(i * 4 + k, k % 2 ? col('#050308') : col(c || '#ffc23a', 2.2)); }); group.add(m);
  anim.push((t) => { const b = U.uBallL.value; list.forEach(([x, y, z, s], i) => { const near = Math.hypot(b.x - x, b.y - y, b.z - z) < 5.2, blink = Math.sin(t * 0.9 + i * 2.7) > 0.985; S[i] += ((near || blink ? 0.03 : 1) - S[i]) * 0.2; for (let e = 0; e < 2; e++) { P.set(x, y, z).addScaledVector(X, (e - 0.5) * s * 1.35); M4.compose(P, FACE, W.set(s, s * 0.8 * S[i], s)); m.setMatrixAt(i * 4 + e * 2, M4); Q.copy(b).sub(P); const k = clamp(Q.dot(X) * 0.05, -0.2, 0.2); M4.compose(P.addScaledVector(N, 0.03).addScaledVector(X, k * s), FACE, W.set(s * 0.26, s * 0.7 * S[i], s)); m.setMatrixAt(i * 4 + e * 2 + 1, M4); } }); m.instanceMatrix.needsUpdate = true; });
};
// 森の小道具: ステンドグラスの木、赤い実の白樺、顔を彫った幹、光る茸
const CAM = new V3(1, 0.98, 1).normalize();
const glassTree = (p, K, r, x, z, h, R, hues) => {
  const y = land(x, z) - 0.6, top = y + h;
  p.push(K.bark, dye(limb([[x, y, z], [x + 0.25, y + h * 0.35, z - 0.2], [x - 0.2, y + h * 0.65, z + 0.1], [x, top, z]], 0.34, 0.12, 14, 8, 0.2, 2.4), BARK));
  p.put((q) => {
    // 樹冠は鉛線で区切った丸窓。中心から外へ色ガラスの花びらが並ぶ
    for (let ring = 0; ring < 3; ring++) { const n = [6, 10, 14][ring], a0 = R * [0.06, 0.4, 0.72][ring], a1 = R * [0.36, 0.68, 1][ring];
      for (let i = 0; i < n; i++) { const t = (i + ring * 0.5) / n * TAU, d = Math.PI / n * 0.86, sh = new THREE.Shape(), at = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr];
        sh.moveTo(...at(t - d, a0)); sh.lineTo(...at(t - d, a1 * 0.93)); sh.quadraticCurveTo(...at(t, a1 * 1.12), ...at(t + d, a1 * 0.93)); sh.lineTo(...at(t + d, a0));
        q.add(K.glow, new THREE.ShapeGeometry(sh, 4), col(hues[(i + ring) % hues.length], 0.62 + 0.4 * r())); } }
    q.add(K.glow, new THREE.CircleGeometry(R * 0.07, 10), col('#fff0c8', 1.5), 0, 0, 0.02);
    for (let ring = 0; ring < 3; ring++) q.add(K.matte, new THREE.TorusGeometry(R * [0.38, 0.7, 1.08][ring], 0.05, 5, 28), '#0d0a14', 0, 0, 0.03);
    for (let i = 0; i < 6; i++) q.add(K.matte, bx(R * 2.16, 0.045, 0.04), '#0d0a14', 0, 0, 0.04, [0, 0, i / 6 * Math.PI]);
    for (let i = 0; i < 18; i++) { const t = i / 18 * TAU; q.add(K.matte, sp(0.13, 7, 5), '#eef3ff', Math.cos(t) * R * 1.12, Math.sin(t) * R * 1.12, 0, 0, [1, Math.sin(t) > 0.3 ? 1.1 : 0.45, 0.8]); }
  }, x + 0.1, top, z + 0.1, [Math.atan2(-CAM.y, 1) * 0.7, Math.PI / 4, 0]);
};
const birch = (p, K, r, x, z, h) => {
  const y = land(x, z) - 0.5, pts = [[x, y, z], [x + (r() - 0.5), y + h * 0.5, z + (r() - 0.5)], [x + (r() - 0.5) * 1.4, y + h, z + (r() - 0.5) * 1.4]];
  p.push(K.bark, dye(limb(pts, 0.24, 0.07, 18, 9, 0.06, 1), (a, b) => (Math.sin(b * 6.3 + Math.sin(a * 9) * 1.7) > 0.72 ? '#1b1620' : '#dfe4f4')));
  for (let i = 0; i < 6; i++) { const k = 0.4 + 0.1 * i, a = i * 2.4 + r(), bx0 = mix(x, pts[2][0], k), by = y + h * k, bz = mix(z, pts[2][2], k), l = 0.9 + r() * 0.8, e = [bx0 + Math.cos(a) * l, by + l * 0.55, bz + Math.sin(a) * l];
    p.push(K.bark, dye(limb([[bx0, by, bz], [mix(bx0, e[0], 0.5), by + l * 0.1, mix(bz, e[2], 0.5)], e], 0.06, 0.015, 7, 5, 0), '#cdd3e8'));
    for (let j = 0; j < 5; j++) p.add(K.glossy, new THREE.OctahedronGeometry(0.095), '#e0152a', e[0] + (r() - 0.5) * 0.4, e[1] - 0.05 - r() * 0.28, e[2] + (r() - 0.5) * 0.4); }
};
const face = (p, K, x, y, z, s) => p.put((q) => {
  // 木彫りの顔。のみ跡の明るい木肌を幹の手前に浮かせる
  q.add(K.wood, sp(0.62, 12, 9), '#6a4a44', 0, 0, -0.18, 0, [1, 1.35, 0.42]);
  for (const e of [-1, 1]) { q.push(K.wood, dye(limb([[e * 0.05, 0.28, 0.12], [e * 0.28, 0.46, 0.16], [e * 0.54, 0.34, 0.04]], 0.1, 0.05, 8, 6, 0), '#a5786a')); q.add(K.matte, sp(0.14, 10, 8), '#0a0610', e * 0.25, 0.18, 0.08, 0, [1.2, 0.8, 0.5]); q.add(K.glow, sp(0.06, 8, 6), col('#ffb13a', 2.2), e * 0.25, 0.17, 0.15);
    q.push(K.wood, dye(limb([[e * 0.08, -0.14, 0.14], [e * 0.34, -0.16, 0.14], [e * 0.6, -0.42, 0], [e * 0.66, -0.8, -0.1]], 0.09, 0.02, 10, 6, 0), '#8c635a')); }
  q.push(K.wood, dye(limb([[0, 0.3, 0.1], [0, 0.04, 0.24], [0, -0.1, 0.34]], 0.07, 0.11, 8, 7, 0), '#a5786a'));
  q.add(K.matte, sp(0.2, 10, 8), '#0a0610', 0, -0.42, 0.04, 0, [1.1, 0.75, 0.5]); q.add(K.glow, sp(0.09, 8, 6), col('#c2401c', 1.3), 0, -0.46, 0.08, 0, [1.3, 0.5, 0.5]);
}, x, y, z, Math.PI / 4, s);
const glowcap = (p, K, r, x, y, z, s) => { for (let i = 0; i < 4; i++) { const a = i * 1.9 + r(), d = i ? 0.3 * s : 0, h = s * (i ? 0.2 + r() * 0.22 : 0.55), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; p.add(K.matte, cy(0.035 * s, 0.06 * s, h, 6), '#bfe8e0', X, y + h / 2, Z); p.add(K.glow, sp((i ? 0.13 : 0.24) * s, 9, 6), col(i % 2 ? '#37e0c0' : '#7affd8', 1.25), X, y + h, Z, 0, [1, 0.55, 1]); } };
// 漂う光の粒。ゆっくり回りながら明滅する
const motes = (n, box, c0, c1, size, seed) => {
  const r = rng(seed), a = new Float32Array(n * 3), h = new Float32Array(n); for (let i = 0; i < n; i++) { a.set([mix(box[0], box[1], r()), mix(box[2], box[3], r()), mix(box[4], box[5], r())], i * 3); h[i] = r(); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setAttribute('h', new THREE.BufferAttribute(h, 1));
  const m = new THREE.Points(q, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, a: { value: col(c0) }, b: { value: col(c1) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float h; uniform float uT; varying float k, c; void main(){ c = h; vec3 q = position + vec3(sin(uT * .5 + h * 40.), sin(uT * .7 + h * 90.) * .6, cos(uT * .45 + h * 60.)) * .8; k = pow(.5 + .5 * sin(uT * (1.2 + h * 2.) + h * 80.), 2.); vec4 e = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * e; gl_PointSize = ${size.toFixed(1)} * (.6 + h) / -e.z * (.6 + k); }`, fragmentShader: 'uniform vec3 a, b; varying float k, c; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(a, b, step(.6, c)) * exp(-d * d * 5.) * (.4 + 1.5 * k), 1.); }' })); m.userData.fx = true; m.frustumCulled = false; return m;
};
const forestScene = (K, group, anim, L) => stageAt(group)((p, g) => {
  const r = rng(31), near = (x, z) => { let d = 99; for (const q of L.path) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z)); return d; };
  for (const [x, z, h, R] of [[-14, 14.6, 13, 0.62], [-10.4, 12.4, 14, 0.55], [-6.4, 11.6, 13, 0.5], [-3, 11, 12, 0.42], [-16.4, 18, 14, 0.7], [-13.4, 21.4, 11, 0.42], [-15.4, 25.4, 13, 0.6], [-14, 29.6, 12, 0.5], [-18.6, 22, 14, 0.7], [-20, 28, 13, 0.7], [-17.4, 33, 12, 0.6], [-12.6, 34.6, 9.5, 0.45], [-20, 14, 15, 0.8], [-9, 8.6, 13, 0.5], [0.4, 12.6, 11, 0.36], [2.6, 22.6, 13, 0.55], [-0.6, 24.4, 11.5, 0.42], [5.8, 21, 13, 0.5], [-24, 24, 15, 0.8], [-22, 34, 13, 0.7], [-15.6, 39, 9, 0.5], [-10, 39.4, 6.5, 0.36]]) tree(p, K, r, x, z, h, R);
  // うろのある巨木
  { const x = -12.8, z = 17.4, y = land(x, z) - 1; p.push(K.bark, dye(limb([[x, y, z], [x + 0.3, y + 3, z], [x - 0.2, y + 7, z - 0.3], [x - 1, y + 12, z - 0.2], [x - 0.4, y + 16, z - 1]], 1.75, 0.8, 22, 16, 0.13, 1.6), BARK)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, e = 3.4 + r() * 1.6; p.push(K.bark, dye(limb([[x, y + 4, z], [x + Math.cos(a) * 1.7, y + 2.4, z + Math.sin(a) * 1.7], [x + Math.cos(a) * e, y + 1.2, z + Math.sin(a) * e]], 0.75, 0.12, 8, 7), BARK)); }
    for (let i = 0; i < 5; i++) { const a = i * 1.7 + 0.4; p.push(K.bark, dye(limb([[x - 0.6, y + 9 + i * 1.2, z], [x + Math.cos(a) * 2, y + 10.4 + i, z + Math.sin(a) * 2], [x + Math.cos(a) * 3.6, y + 10.2 + i, z + Math.sin(a) * 3.6], [x + Math.cos(a) * 4.6, y + 11.6 + i, z + Math.sin(a) * 4.6]], 0.45, 0.05, 10, 7), BARK)); }
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 24).scale(0.62, 0.95, 1), new THREE.MeshBasicMaterial({ color: '#020104' })); hole.quaternion.copy(FACE); hole.position.set(x + 1.5, 28.7, z + 1.35); g.add(hole); L.hole = [x + 1.6, 28.8, z + 1.45]; p.push(K.bark, dye(tube(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, q = new V3(Math.cos(a) * 0.7, Math.sin(a) * 1.03, 0).applyQuaternion(FACE); return [x + 1.5 + q.x, 28.7 + q.y, z + 1.35 + q.z]; }), 0.13, 40, true), BARK)); }
  // 根の橋を支える太い根
  const way = L.root.map((q) => new V3(q[0], q[1], q[2])), C = new THREE.CatmullRomCurve3(way), side = (u, d, h) => { const a = C.getPoint(u), t = C.getTangent(u); return [a.x - t.z * d, a.y + h, a.z + t.x * d]; };
  for (const [d, h, w, q] of [[0.95, -0.42, 0.42, 1], [-0.95, -0.42, 0.42, 2], [0.2, -0.75, 0.6, 3], [-0.5, -0.85, 0.4, 4]]) p.push(K.bark, dye(limb(Array.from({ length: 22 }, (_, i) => side(i / 21, d + 0.18 * Math.sin(i * 1.3 + q * 2), h + 0.12 * Math.sin(i * 1.9 + q))), w, w * 0.8, 70, 8, 0.16, 1), snowy('#54423f', '#2a2024', 0.7)));
  const OLD = snowy('#5a4440', '#2a1e22', 0.78);
  for (let i = 0; i < 8; i++) { const u = 0.07 + i / 8 * 0.9, a = side(u, i % 2 ? 0.7 : -0.7, -0.55), y = land(a[0], a[2]) - 0.5, o = i % 2 ? 1 : -1, bx0 = a[0] + o * (0.5 + r()), bz = a[2] + 0.4 + r() * 0.9, ph = r() * 6, R = 0.34 + r() * 0.22;
    for (const e of [0, Math.PI]) p.push(K.bark, dye(limb([0, 0.25, 0.5, 0.75, 1].map((t) => [mix(a[0], bx0, t * t) + Math.cos(ph + e + t * 6.5) * R * 0.72 * (0.3 + Math.sin(t * Math.PI)), mix(a[1], y, t), mix(a[2], bz, t * t) + Math.sin(ph + e + t * 6.5) * R * 0.72 * (0.3 + Math.sin(t * Math.PI))]), R * (e ? 0.62 : 0.88), R * (e ? 0.5 : 0.75), 14, 7, 0.24, 2.4), OLD));
    for (let k = 0; k < 3; k++) { const q = ph + k * 2.1, l = 1 + r() * 0.8; p.push(K.bark, dye(limb([[bx0, y + 1.3, bz], [bx0 + Math.cos(q) * l * 0.55, y + 0.75, bz + Math.sin(q) * l * 0.55], [bx0 + Math.cos(q) * l, y + 0.42, bz + Math.sin(q) * l], [bx0 + Math.cos(q + 0.4) * l * 1.5, y + 0.2, bz + Math.sin(q + 0.4) * l * 1.5]], R * 0.6, 0.05, 6, 5, 0.2), OLD)); }
    p.add(K.matte, cap(0.55 + r() * 0.3, r), '#dfe8ff', bx0 + 0.5, y + 0.42, bz + 0.3, r() * 6); }
  // 橋の縁に積もる雪と、垂れる根ひげ
  for (let i = 0; i < 30; i++) { const u = 0.03 + i / 30 * 0.94, o = i % 2 ? 1 : -1, a = side(u, o * 1.18, -0.36); p.add(K.matte, sp(0.22 + r() * 0.12, 7, 5), '#e6edff', a[0], a[1], a[2], r() * 6, [1.3, 0.45, 1]); if (i % 3 === 0) p.push(K.bark, dye(limb([a, [a[0] + o * 0.12, a[1] - 0.6, a[2] + 0.1], [a[0] - o * 0.05, a[1] - 1.2 - r(), a[2] + 0.2]], 0.05, 0.008, 6, 4, 0), OLD)); }
  // 下草・切り株・雪の岩・赤いきのこ
  for (let i = 0; i < 150; i++) { const x = mix(-24, 7, r()), z = mix(9, 44, r()), y = land(x, z), d = near(x, z); if (d < 2.1) continue; const k = r(); if (k < 0.45) boulder(p, K, r, x, y, z, 0.3 + r() * 0.7); else if (k < 0.7) toadstool(p, K, x, y - 0.05, z, 0.7 + r() * 1.3, r() * 6); else if (k < 0.85) { p.add(K.bark, cy(0.32, 0.46, 0.7, 9), snowy('#3a2f34', '#1d181f', 2), x, y + 0.2, z); p.add(K.matte, cy(0.34, 0.33, 0.12, 9), '#eef3ff', x, y + 0.6, z); } else for (let j = 0; j < 7; j++) { const a = j * 0.9 + r(); p.push(K.bark, dye(limb([[x, y - 0.1, z], [x + Math.cos(a) * 0.4, y + 0.7, z + Math.sin(a) * 0.4], [x + Math.cos(a) * 1.1, y + 0.5 + r() * 0.8, z + Math.sin(a) * 1.1]], 0.05, 0.012, 6, 4, 0), BARK)); } }
  for (const [x, z, s] of [[-10.4, 27.6, 1.3], [-9.6, 27.8, 0.9], [-4.2, 27.7, 1.2], [-2.3, 25.4, 1.1], [-2.4, 23.9, 0.8], [-11.9, 26.8, 1]]) toadstool(p, K, x, 24.4, z, s * 1.2, x);
  watchers(g, anim, [[...L.hole, 0.42, '#ff8a2a'], [-14.4, 29.4, 16.2, 0.26], [-9.6, 28.2, 13.8, 0.24], [-6.8, 29.8, 13, 0.2, '#ff5a3a'], [-4.4, 27.6, 12.8, 0.22], [-14.6, 27.4, 24.4, 0.24], [-14.2, 29, 28, 0.26, '#ff5a3a'], [-12.7, 26.2, 31.4, 0.2], [-10.6, 25, 34.4, 0.22], [1.4, 25.6, 22.6, 0.24], [-0.2, 26.6, 23.6, 0.18, '#ff5a3a'], [4.6, 25.2, 21.6, 0.22], [2.4, 28.2, 21.8, 0.2], [-1.8, 26.6, 13.4, 0.2]].map((e) => (e.length > 5 ? [e[0], e[1], e[2], e[3], e[4]] : e)));
  // 玉が近づくと逃げる影
  for (const [x, z, a] of [[-10.6, 18.9, 0.6], [-4.4, 18.6, 0], [-12, 28.4, 1], [3.4, 26.8, 0.4]]) { const q = new Pile(), h = new THREE.Group(), y = land(x, z); q.add(K.matte, sp(0.3, 12, 9), '#1a1626', 0, 0.3, 0, 0, [1.3, 1, 0.9]); q.add(K.matte, sp(0.19, 10, 8), '#1a1626', 0.42, 0.55, 0); for (const s of [-1, 1]) q.add(K.matte, sp(0.09, 8, 6), '#241e34', 0.32, 0.92, 0.09 * s, [0, 0, 0.35], [0.7, 3.4, 0.5]); q.add(K.matte, sp(0.12, 8, 6), '#e9effd', -0.42, 0.36, 0); q.add(K.glow, sp(0.035, 6, 5), col('#ffd27a', 2), 0.56, 0.6, 0.12); q.pour(h); h.position.set(x, y, z); h.rotation.y = a; g.add(h); let k = 0;
    anim.push((t) => { const b = U.uBallL.value, d = Math.hypot(b.x - x, b.y - y, b.z - z); k = clamp(k + (d < 5.6 ? 0.016 : -0.006)); h.position.set(x - k * 5, y + Math.abs(Math.sin(k * 14)) * 0.8, z - k * 4); h.rotation.y = mix(a, 2.6, ease(0, 0.1, k)); h.visible = k < 0.98; }); }
  const far = (x, z, d) => near(x, z) > d;
  for (const [x, z, h, R, H] of [[-13.4, 12.6, 7.4, 2.1, ['#12b89a', '#0f7f9e', '#46d8b0']], [-4.6, 13.6, 6.4, 1.7, ['#d4142c', '#ff5a3a', '#8a0c28']], [-17, 24.6, 6.8, 1.9, ['#7a3ad8', '#3a50c8', '#b060e0']], [-16.6, 35, 5.4, 1.6, ['#12b89a', '#e8f6ff', '#0f7f9e']], [3.6, 14.6, 7, 1.5, ['#1fc8b0', '#2a6ab8', '#9af0d8']], [-22, 17, 8, 2.2, ['#d4142c', '#ffb050', '#8a0c28']]]) tree(p, K, r, x, z, h * 1.08, R * 0.22, 9);
  for (const [x, z, h] of [[-8, 15, 6.4], [-6, 14.4, 5], [-15.6, 20, 7], [-15.2, 33, 5.6], [-12.6, 30.6, 4.2], [-3, 14.6, 5.6], [1.4, 17.6, 6.6], [2.8, 16.8, 5], [-13.8, 36.6, 4], [0.6, 36.6, 3.4], [-3.4, 37.4, 4], [5.4, 35.6, 3.6]]) birch(p, K, r, x, z, h);
  for (const [x, y, z, s] of [[-12.1, 27.2, 18.4, 1.35], [-14.9, 25.6, 26, 0.9], [-9.6, 25.6, 12.9, 1], [3.1, 24.2, 23.2, 0.85], [-13.8, 24.8, 30.2, 0.8]]) face(p, K, x, y, z, s);
  const lit0 = [];
  for (let i = 0; i < 52; i++) { const x = mix(-17, 6, r()), z = mix(12, 40, r()); if (!far(x, z, 1.7) || !far(x, z - 0.6, 1.5)) continue; const y = land(x, z) - 0.05, s = 0.7 + r() * 0.9; glowcap(p, K, r, x, y, z, s); if (i % 3 === 0) lit0.push([x, y + 0.5 * s, z, 2.2, '#2fd8b8', 0.3]); }
  g.add(halos(lit0), motes(150, [-18, 8, 21.5, 29, 11, 40], '#d8ff7a', '#5affd8', 130, 61));
  // 倒れ木と雪をかぶった切り口の年輪
  for (const [x, z, a] of [[-9.4, 32.8, 0.5], [-13, 15.4, 2.3], [1.2, 34.6, 1.1], [-3.6, 16.2, 0.2]]) { const y = land(x, z) + 0.25; p.put((q) => { q.add(K.bark, cy(0.42, 0.5, 3, 10), snowy('#4a3438', '#241a20', 2), 0, 0, 0, [0, 0, Math.PI / 2]); q.add(K.matte, bx(2.7, 0.14, 0.5), '#eef3ff', 0, 0.42, 0); for (let i = 0; i < 4; i++) q.add(i % 2 ? K.wood : K.matte, new THREE.CircleGeometry(0.4 - i * 0.09, 14), i % 2 ? '#c9936a' : '#6a4636', 1.52 + i * 0.008, 0, 0, [0, Math.PI / 2, 0]); }, x, y, z, a); }
  // 白い牡鹿。森の奥をゆっくり行き来する
  { const q = new Pile(), deer = new THREE.Group(), legs = []; const W = '#f4f6ff';
    q.add(K.plaster, sp(0.5, 14, 10), W, 0, 1.15, 0, 0, [1.5, 0.95, 0.8]); q.push(K.plaster, dye(limb([[0.5, 1.3, 0], [0.8, 1.75, 0], [0.92, 2.1, 0]], 0.22, 0.13, 8, 8, 0), W)); q.add(K.plaster, sp(0.2, 10, 8), W, 1.04, 2.18, 0, 0, [1.5, 0.95, 0.9]); q.add(K.matte, sp(0.07, 8, 6), '#c8101f', 1.34, 2.14, 0);
    for (const e of [-1, 1]) { q.add(K.matte, sp(0.035, 6, 5), '#101018', 1.14, 2.26, e * 0.15); for (const br of [[[0.96, 2.34, 0.08 * e], [0.8, 2.8, 0.34 * e], [1, 3.2, 0.5 * e]], [[0.84, 2.66, 0.28 * e], [0.5, 2.94, 0.46 * e], [0.44, 3.22, 0.46 * e]], [[0.88, 2.84, 0.36 * e], [1.22, 2.98, 0.42 * e], [1.36, 3.2, 0.4 * e]]]) q.push(K.gold, dye(limb(br, 0.05, 0.015, 8, 5, 0), '#ffe6a8')); }
    q.add(K.cloth, bx(0.7, 0.05, 0.84), '#c01424', 0, 1.62, 0); for (const x of [-0.22, 0, 0.22]) q.add(K.gold, sp(0.05, 6, 5), '#ffd98c', x, 1.66, 0.3); q.pour(deer);
    for (const [x, z] of [[0.45, 0.22], [0.45, -0.22], [-0.45, 0.22], [-0.45, -0.22]]) { const l = new THREE.Group(), c = new Pile(); c.add(K.plaster, cy(0.07, 0.045, 0.95, 7), W, 0, -0.45, 0); c.add(K.matte, cy(0.06, 0.07, 0.12, 7), '#2a2030', 0, -0.95, 0); c.pour(l); l.position.set(x, 1.05, z); deer.add(l); legs.push(l); }
    deer.scale.setScalar(1.15); g.add(deer);
    anim.push((t) => { const a = t * 0.16, x = -8.6 + Math.sin(a) * 4.2, z = 13.8 + Math.sin(a * 2) * 0.7, going = Math.cos(a); deer.position.set(x, land(x, z) - 0.05, z); deer.rotation.y = going > 0 ? 0 : Math.PI; const w = Math.min(1, Math.abs(going) * 2); for (let i = 0; i < 4; i++) legs[i].rotation.z = Math.sin(t * 4 + (i % 3 === 0 ? 0 : Math.PI)) * 0.3 * w; }); }
  g.add(shafts([[-11, 21, 17, 1.5, 17, 0.5], [-8.4, 21, 16.4, 0.9, 17, 0.52], [-5, 21, 19, 1.9, 17, 0.48], [-13, 21, 25, 1.4, 16, 0.5], [-7.6, 21, 29.4, 1.1, 16, 0.5], [-1, 19.5, 27, 1.6, 16, 0.5], [3.6, 18.5, 25, 1, 16, 0.52]], '#9fc0ff', 0.3));
  g.add(mist(-9, 23.8, 17, 22, 15, '#8fa8e6', 0.5), mist(-7, 22.6, 33, 26, 15, '#7f98d8', 0.55), mist(4, 20.2, 26, 16, 16, '#7f98d8', 0.45));
});

// ---- 2 七人の家 ----
const heart = (s) => { const h = new THREE.Shape(); h.moveTo(0, -0.5 * s); h.bezierCurveTo(-0.9 * s, 0.1 * s, -0.45 * s, 0.75 * s, 0, 0.3 * s); h.bezierCurveTo(0.45 * s, 0.75 * s, 0.9 * s, 0.1 * s, 0, -0.5 * s); return h; };
const cut = (s, d = 0.08) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
const TIMBER = '#1d1318', RED = '#a5101d', IVORY = '#f1e7d4';
const pane = (p, K, x, y, z, w, h, turn = 0, shut = true) => p.put((q) => {
  q.add(K.glow, new THREE.PlaneGeometry(w, h), (a, b) => col('#ffae52', 1.05 + 0.9 * (0.5 - b / h)), 0, 0, 0.02); q.add(K.wood, bx(0.05, h, 0.06), TIMBER, 0, 0, 0.05); q.add(K.wood, bx(w, 0.05, 0.06), TIMBER, 0, h * 0.12, 0.05);
  for (const s of [-1, 1]) { q.add(K.wood, bx(0.09, h + 0.2, 0.12), TIMBER, s * (w / 2 + 0.04), 0, 0.04); q.add(K.wood, bx(w + 0.26, 0.1, 0.16), TIMBER, 0, s * (h / 2 + 0.05), 0.05); if (shut) { q.add(K.matte, bx(w * 0.44, h + 0.08, 0.06), RED, s * (w * 0.74 + 0.1), 0, 0.06); q.add(K.matte, cut(heart(w * 0.26), 0.02), IVORY, s * (w * 0.74 + 0.1), h * 0.12, 0.09); } }
  q.add(K.plaster, bx(w + 0.4, 0.09, 0.24), '#eef3ff', 0, -h / 2 + 0.02, 0.1);
}, x, y, z, turn);
// 地面の格子にぴたりと沿う布。光のにじみを描く
const patch = (x0, z0, w, d, lift = 0.1) => { const q = new THREE.PlaneGeometry(w, d, w, d).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, land(Math.round(a.getX(i)), Math.round(a.getZ(i))) + lift); return q; };
const lantern = (p, K, x, y, z, h, arm = 0.5) => { p.add(K.wood, cy(0.06, 0.09, h, 8), TIMBER, x, y + h / 2, z); p.add(K.wood, bx(arm, 0.07, 0.07), TIMBER, x + arm / 2, y + h - 0.1, z); p.add(K.gold, cy(0.02, 0.17, 0.14, 8), '#6b4a22', x + arm, y + h - 0.2, z); p.add(K.glow, cy(0.1, 0.13, 0.26, 8), col('#ffb048', 2.4), x + arm, y + h - 0.4, z); p.add(K.gold, cy(0.15, 0.15, 0.05, 8), '#6b4a22', x + arm, y + h - 0.55, z); return [x + arm, y + h - 0.4, z]; };
const homeScene = (K, group, anim) => stageAt(group)((p, g) => {
  const r = rng(53), T = (w, h, d, x, y, z, a = 0) => p.add(K.wood, bx(w, h, d), TIMBER, x, y, z, a), s = new THREE.Shape(); s.moveTo(-30.6, 11); s.lineTo(-19.4, 11); s.lineTo(-19.4, 17.3); s.lineTo(-25, 20.75); s.lineTo(-30.6, 17.3);
  p.push(K.plaster, dye(new THREE.ShapeGeometry(s).rotateY(Math.PI / 2).translate(21, 0, 0), IVORY));
  for (const z of [19.5, 22.2, 24.9, 27.6, 30.5]) T(0.16, 6.3, 0.26, 21.02, 14.2, z);
  for (const y of [12.4, 15, 17.3]) T(0.2, 0.26, 11.2, 21.03, y, 25); for (const [z, a] of [[20.8, 0.5], [23.6, -0.5], [26.2, 0.5]]) T(0.14, 2.7, 0.2, 21.02, 13.7, z, [a * 1.5, 0, 0]);
  for (const [z, h] of [[22.4, 1.7], [23.7, 2.6], [26.3, 2.6], [27.6, 1.7]]) T(0.14, h, 0.2, 21.02, 17.3 + h / 2, z);
  for (const [z, a] of [[27.95, 0.545], [22.1, -0.545]]) { p.add(K.wood, bx(0.24, 0.42, 7), RED, 21.2, 19.1, z, [a, 0, 0]); p.add(K.plaster, bx(0.5, 0.2, 7.1), '#eef3ff', 21.12, 19.42, z, [a, 0, 0]); }
  p.add(K.glow, new THREE.CircleGeometry(0.62, 28), col('#ffb657', 1.5), 21.06, 18.75, 25, Math.PI / 2); p.add(K.wood, tr(0.66, 0.09), TIMBER, 21.1, 18.75, 25, Math.PI / 2); T(0.08, 1.3, 0.07, 21.1, 18.75, 25); T(0.08, 0.07, 1.3, 21.1, 18.75, 25);
  for (const [z, y, w, h] of [[20.9, 16.15, 0.72, 0.8], [23.55, 16.15, 0.72, 0.8], [26.25, 16.15, 0.72, 0.8], [23.5, 13.75, 0.9, 1.1], [26.3, 13.75, 0.9, 1.1]]) pane(p, K, 21.06, y, z, w, h, Math.PI / 2);
  p.put((q) => { const d = arch(0.58, 0, 1.6, 2.1); q.add(K.wood, cut(d, 0.1), RED); q.add(K.wood, tr(0.6, 0.09, 6, 16, Math.PI), TIMBER, 0, 1.6, 0.1, 0, [1, 0.86, 1]); for (const e of [-1, 1]) q.add(K.wood, bx(0.14, 1.7, 0.2), TIMBER, e * 0.64, 0.8, 0.08); q.add(K.matte, cut(heart(0.5), 0.04), IVORY, 0, 1.3, 0.1); q.add(K.gold, sp(0.07, 8, 6), '#e8b04a', 0.36, 0.8, 0.16); }, 21.04, 12.9, 29.15, Math.PI / 2);
  // 寝台の並ぶ壁
  p.add(K.plaster, bx(12.3, 6.6, 0.1), IVORY, 14.85, 14.2, 30.3); T(12.4, 0.22, 0.2, 14.85, 17.35, 30.36);
  for (let i = 0; i < 7; i++) {
    const [x, y] = BED(i), c = x + 0.825, H = Math.min(1.1, 17.3 - y), body = y - 0.24 - 11.2, dark = i % 2, b = new THREE.Shape(); T(0.14, 17.3 - y + 0.3, 0.16, x - 0.05, (17.3 + y) / 2, 30.38);
    b.moveTo(-0.78, 0); b.lineTo(0.78, 0); b.lineTo(0.78, H * 0.62); b.quadraticCurveTo(0.6, H * 0.66, 0.5, H * 0.84); b.quadraticCurveTo(0, H * 1.12, -0.5, H * 0.84); b.quadraticCurveTo(-0.6, H * 0.66, -0.78, H * 0.62); const o = heart(H * 0.36); b.holes.push(new THREE.Path(o.getPoints(10).map((q) => new THREE.Vector2(q.x, q.y + H * 0.52))));
    p.add(K.glossy, cut(b, 0.12), dark ? '#17101a' : RED, c, y - 0.05, 30.38); p.add(K.cloth, sp(0.5, 16, 10), '#fbf6ee', c, y + 0.09, 30.86, 0, [1.25, 0.24, 0.42]);
    if (17.3 - y > 1.8) { const room = 17.2 - y - H; pane(p, K, c, y + H + 0.05 + room / 2, 30.36, 0.8, Math.min(0.95, room - 0.3), 0, false); }
    p.add(K.wood, bx(1.66, body, 3.44), dark ? '#2a1a22' : '#6e0f1a', c, 11.2 + body / 2, 32.24); p.add(K.matte, bx(1.24, Math.min(2.4, body - 0.5), 0.05), dark ? '#7d1220' : IVORY, c, y - 0.42 - Math.min(2.4, body - 0.5) / 2, 33.99);
    p.add(K.matte, cut(heart(0.62), 0.05), dark ? IVORY : RED, c, y - 0.86, 34); p.add(K.matte, cut(heart(0.3), 0.07), dark ? RED : '#1b1218', c, y - 0.86, 34);
    for (const e of [-1, 1]) { p.add(K.matte, limb([[0, -0.6, 0], [e * 0.1, -0.3, 0], [e * 0.36, 0.05, 0]], 0.035, 0.03, 6, 5, 0), dark ? IVORY : '#1b1218', c, y - 1.25, 34.03); p.add(K.matte, sp(0.12, 8, 6), dark ? IVORY : RED, c + e * 0.38, y - 1.14, 34.03, 0, [0.8, 1.3, 0.5]); p.add(K.glossy, cy(0.07, 0.09, 1, 8), dark ? '#17101a' : RED, x + (e > 0 ? 1.6 : 0.05), y + 0.2, 34.02); p.add(K.gold, sp(0.12, 10, 8), '#eab552', x + (e > 0 ? 1.6 : 0.05), y + 0.78, 34.02); }
  }
  // 雪の庭: 七つの皿と杯
  const tx = 14.6, tz = 38.6, ty = land(tx, tz) + 0.5; p.add(K.wood, bx(6.4, 0.16, 1.5), '#54303a', tx, ty + 0.8, tz); p.add(K.cloth, bx(6.5, 0.04, 0.62), '#f6f0e6', tx, ty + 0.9, tz); for (const e of [-1, 1]) T(0.2, 1.4, 1.2, tx + e * 2.5, ty + 0.1, tz);
  for (let i = 0; i < 7; i++) { const x = tx - 2.7 + i * 0.9, f = i % 2 ? 1 : -1, y = ty + 0.93; p.add(K.glossy, cy(0.24, 0.16, 0.05, 18), '#ffffff', x, y, tz + f * 0.4); p.add(K.glossy, sp(0.1, 10, 8), i % 3 ? '#c80f1e' : '#f6ecd2', x, y + 0.11, tz + f * 0.4); p.add(K.gold, cy(0.08, 0.05, 0.17, 10), '#d9a146', x + 0.3, y + 0.08, tz + f * 0.3); p.add(K.wood, cy(0.24, 0.27, 0.46, 12), i % 2 ? RED : '#2a1a22', x, ty + 0.2, tz + f * 1.15); p.add(K.plaster, cy(0.25, 0.25, 0.05, 12), '#eef3ff', x, ty + 0.45, tz + f * 1.15); }
  candle(p, K, tx - 0.45, ty + 0.92, tz, 0.3); candle(p, K, tx + 1.35, ty + 0.92, tz, 0.36);
  const L = [lantern(p, K, 21.4, 13.2, 34.5, 2.2), lantern(p, K, 25.6, land(26, 28) - 0.2, 28.4, 3, -0.6), lantern(p, K, 9.4, land(9, 37) - 0.2, 36.8, 2.8), lantern(p, K, 19.6, land(20, 37) - 0.2, 37.4, 2.6)];
  for (let i = 0; i < 22; i++) { const x = 5.6 + i * 0.8, z = 42.4 + Math.sin(i * 0.5) * 0.5, y = land(x, z); p.add(K.wood, bx(0.16, 1.3, 0.1), i % 2 ? '#2c1d26' : RED, x, y + 0.5, z); p.add(K.plaster, bx(0.2, 0.09, 0.16), '#eef3ff', x, y + 1.18, z); if (i % 3 === 0) T(2.4, 0.08, 0.06, x + 0.8, y + 0.7, z - 0.06); }
  for (let i = 0; i < 15; i++) { const k = i % 5, l = Math.floor(i / 5); p.add(K.wood, cy(0.17, 0.17, 1, 9), i % 3 ? '#6b4636' : '#8a5a42', 22, land(22, 21) + 0.2 + l * 0.3, 20 + k * 0.36 + (l % 2) * 0.18, [0, 0, Math.PI / 2]); } p.add(K.plaster, bx(1.1, 0.12, 2), '#eef3ff', 22, land(22, 21) + 1.02, 20.8);
  const sx = 24.4, sz = 22.6, sy = land(sx, sz); for (const e of [-0.36, 0.36]) p.push(K.glossy, dye(tube([[sx - 1.2, sy + 0.12, sz + e], [sx + 0.7, sy + 0.1, sz + e], [sx + 1.25, sy + 0.34, sz + e], [sx + 1.1, sy + 0.62, sz + e]], 0.05, 20), RED)); for (let i = 0; i < 4; i++) T(0.36, 0.07, 0.94, sx - 0.9 + i * 0.5, sy + 0.42, sz); p.add(K.cloth, sp(0.4, 12, 9), '#e9ddca', sx - 0.4, sy + 0.8, sz, 0, [1.3, 0.8, 0.9]);
  // 軒のつらら
  for (let i = 0; i < 46; i++) p.add(K.gem, cy(0.055, 0.004, 0.22 + r() * 0.5, 5), '#cfe2ff', 8.9 + i * 0.265, 17.12 - r() * 0.05, 30.72); for (let i = 0; i < 20; i++) { const z = 20.2 + i * 0.5, y = 20.6 - Math.abs(z - 25) * 0.605; p.add(K.gem, cy(0.05, 0.004, 0.25 + r() * 0.4, 5), '#cfe2ff', 21.36, y - 0.2, z); }
  g.add(veil(new THREE.PlaneGeometry(2.2, 5.4).translate(0, 2.7, 0).rotateY(Math.PI / 4).translate(15.6, 22.2, 27.2), 'void main(){ float k = u.y, x = (u.x - .5) * 2. + .45 * sin(k * 5. - uT * .8) * k, n = fbm(vec3(u.x * 3., k * 4. - uT * .7, uT * .15)), a = smoothstep(.2 + .7 * k, 0., abs(x)) * smoothstep(0., .1, k) * smoothstep(1., .4, k) * (.3 + n); gl_FragColor = vec4(mix(vec3(1., .72, .5), vec3(.74, .72, .86), smoothstep(0., .4, k)), a * .5); }', {}, false));
  g.add(halos([...L.map((q) => [...q, 3.4, '#ff9a3c', 0.55]), [21.3, 13.8, 23.5, 3.4, '#ff9238', 0.4], [21.3, 13.8, 26.3, 3.4, '#ff9238', 0.4], [21.3, 18.75, 25, 3, '#ff9238', 0.42], [tx + 0.4, ty + 1.3, tz, 3.4, '#ff9a3c', 0.42], [19.9, 15.8, 30.6, 2.4, '#ff9238', 0.36], [18.1, 16, 30.6, 2.2, '#ff9238', 0.32]]));
});

// ---- 3 宝石の坑道 ----
const HUES = ['#e01530', '#f4f8ff', '#8fc4ff', '#c0102a', '#dfeaff', '#7a5cff', '#ffcf6a'];
const cluster = (p, K, r, x, y, z, s, c, n = 6) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.7, t = i ? 0.28 + r() * 0.42 : 0.06, h = s * (i ? 0.45 + r() * 0.5 : 1.15), R = s * (i ? 0.12 + r() * 0.07 : 0.2); p.add(K.quartz, shard(R, h), (u, v) => blend(c, '#ffffff', clamp(v / h) * 0.45).multiplyScalar(0.3 + 0.8 * clamp(v / h)), x + Math.cos(a) * R * (i ? 1.5 : 0), y - 0.1, z + Math.sin(a) * R * (i ? 1.5 : 0), [Math.sin(a) * t, r() * 3, -Math.cos(a) * t]); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + r(), R = s * (0.24 + r() * 0.14); p.add(K.crag, rock(r, R, 0.7), '#4a4052', x + Math.cos(a) * s * 0.28, y - 0.06, z + Math.sin(a) * s * 0.28, r() * 6); } };
const miner = (p, K, x, y, z, a, i) => p.put((q) => {
  q.add(K.matte, ln([[0.3, 0], [0.33, 0.12], [0.27, 0.5], [0.16, 0.78], [0, 0.8]], 10), ['#7c1420', '#2a2030', '#d9cdb8'][i % 3]); q.add(K.matte, sp(0.19, 12, 9), '#d8a67e', 0, 0.94, 0); q.add(K.matte, sp(0.17, 10, 8), '#f3eee4', 0, 0.78, 0.13, 0, [1, 1.35, 0.6]); q.add(K.matte, cy(0.2, 0.21, 0.13, 14), '#3a2630', 0, 1.08, 0); q.add(K.matte, cy(0.25, 0.25, 0.03, 14), '#3a2630', 0, 1.02, 0.03);
  q.add(K.wood, cy(0.025, 0.025, 1, 6), '#7a5238', 0.3, 0.75, 0.05, [0, 0, -0.35]); q.add(K.gold, limb([[-0.28, -0.08, 0], [0, 0.05, 0], [0.28, -0.08, 0]], 0.045, 0.02, 8, 6, 0), '#9aa3b8', 0.47, 1.2, 0.05, [0, 0, -0.35]);
  q.add(K.glow, sp(0.09, 8, 8), col('#ffb84e', 2.6), -0.36, 0.42, 0.22); q.add(K.gold, tr(0.1, 0.018, 5, 12), '#5a4226', -0.36, 0.54, 0.22);
}, x, y, z, a, 1.15);
const mouth = (p, K, x, y, z, w, h, turn) => p.put((q) => {
  [1, 0.8, 0.62, 0.46, 0.33].forEach((k, i) => q.add(K.glow, cut(arch(w * k, 0, h * 0.7 * k, h * k), 0.01), col(['#0c0508', '#2a0f0a', '#6a2a10', '#c8601c', '#ffb054'][i], i > 3 ? 1.5 : 1), 0, (1 - k) * h * 0.16, 0.012 * i));
  for (const e of [-1, 1]) q.add(K.wood, bx(0.3, h, 0.34), '#5a3d3a', e * (w + 0.1), h / 2, 0.15, [0, 0, e * 0.06]); q.add(K.wood, bx(w * 2 + 1, 0.34, 0.4), '#6b4a40', 0, h + 0.05, 0.15);
}, x, y, z, turn);
// ---- 家の裏の崖（坑道の谷へ落ちる岩の段） ----
const cliffScene = (K, group, L) => stageAt(group)((p, g) => {
  const r = rng(47), at = (s, u) => [1 + 0.85 * s - 0.52 * u, 31 + 0.52 * s + 0.85 * u], near = (x, z) => { let d = 99; for (const q of L.path) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z)); return d; }, glow = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const [x, z] = at(1.2 + i * 2.1 + (r() - 0.5) * 0.7, -2.4 + j * 1.75 + (i % 2) * 0.8 + (r() - 0.5) * 0.6); if (near(x, z) < 2.3 || Math.hypot(x - 14, z - 39) < 3.2) continue; if ((i * 2 + j) % 5 === 0) boulder(p, K, r, x, land(x, z) + 0.5, z, 0.6 + r() * 0.35, CRAG, 2.1); else if ((i + j * 3) % 4 === 1) { const y = land(x, z); for (const [a, b] of [[-0.34, 0.24], [0.34, 0.24], [0, 0.78]]) { p.add(K.wood, cy(0.3, 0.3, 1.5, 10), '#6a4436', x + a, y + b + 0.2, z - a, [Math.PI / 2, Math.PI / 4, 0]); for (const e of [-1, 1]) p.add(K.matte, cy(0.24, 0.24, 0.02, 10), '#e0b078', x + a + e * 0.53, y + b + 0.2, z - a + e * 0.53, [Math.PI / 2, Math.PI / 4, 0]); } p.add(K.matte, sp(0.6, 10, 6), '#f1f5ff', x, y + 1.38, z, Math.PI / 4, [0.7, 0.28, 1.3]); } else boulder(p, K, r, x, land(x, z) + 0.12, z, 0.45 + r() * 0.95, CRAG, 0.85); }
  for (let j = 0; j < 8; j++) { const u = -2.4 + j * 1.6, q = [-0.6, 0.9, 2.2, 3.6, 4.8 + r()].map((s, k) => { const [x, z] = at(s, u + Math.sin(k * 1.7 + j) * 0.5); return [x, land(x, z) + (k ? 0.42 - k * 0.06 : -0.3), z]; }); p.push(K.bark, dye(limb(q, 0.36, 0.05, 16, 7, 0.2, 2), snowy('#4a3a3a', '#241c22', 0.72))); }
  [[3, 1, 0], [4.6, 5, 2], [6.4, -0.6, 1], [6.8, 3.4, 5], [8.4, 6.6, 0], [2.6, 7.6, 2], [10.6, 1.8, 3]].forEach(([s, u, c], i) => { const [x, z] = at(s, u); if (near(x, z) < 1.6) return; const y = land(x, z); cluster(p, K, r, x, y + 0.2, z, 0.9 + (i % 3) * 0.3, HUES[c], 5); glow.push([x, y + 0.7, z, 2.6, HUES[c], 0.3]); });
  { const [x, z] = at(8.6, 3.6), y = land(x, z); mouth(p, K, x, y - 0.1, z, 0.8, 2, Math.PI / 4); glow.push([x + 0.4, y + 0.9, z + 0.4, 4.2, '#ff8a34', 0.42]); for (let i = 0; i < 6; i++) { const a = x + 0.5 + i * 0.4, b = z + 0.5 + i * 0.4; p.add(K.wood, bx(1.1, 0.1, 0.2), '#5b3f3a', a, land(a, b) + 0.12, b, Math.PI / 4); } }
  g.add(halos(glow), mist(6, 13.6, 39, 14, 14, '#8a7fc0', 0.35));
});
const cave = (r, R, f) => {
  const g = new THREE.SphereGeometry(R, 12, 9), a = g.attributes.position, o = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < a.count; i++) { const x = a.getX(i) / R, y = a.getY(i) / R, z = a.getZ(i) / R, n = Math.sin(x * 2.7 + o[0]) * Math.sin(y * 3.1 + o[1]) * Math.sin(z * 2.9 + o[2]), m = Math.abs(Math.sin(x * 5.3 + z * 2.1 + o[1]) * Math.sin(y * 4.7 - z * 5.1 + o[2])), ledge = Math.abs(((y * 2.6 + n) % 1 + 1) % 1 - 0.5), k = 0.86 + 0.34 * n + 0.2 * m + 0.14 * ledge; a.setXYZ(i, x * R * k, y * R * k * f, z * R * k); }
  g.computeVertexNormals(); return g;
};
const mineScene = (K, group, anim) => stageAt(group)((p, g) => {
  const r = rng(91), ROCK = (x, y, z, n) => blend('#8a7078', '#3a3450', 0.5 - n * 0.45), wall = (x, y, z, R, f = 1) => p.add(K.crag, cave(r, R, f), ROCK, x, y, z, r() * 6);
  for (let i = 0; i < 9; i++) { const x = 26.6 + i * 1.62; wall(x, 15.2 + Math.sin(i * 1.9) * 1, 24.6, 2.1 + r() * 0.5, 1.1); wall(x, 11, 25.4, 2.2, 1.2); wall(x, 6.4, 26.4, 2.3, 1.3); }
  for (let i = 0; i < 8; i++) { const z = 35.6 + i * 1.7; wall(26.4, 9.4 + Math.sin(i * 2.3) * 1.2, z, 1.9 + r() * 0.5, 1.2); wall(27.4, 4.6, z, 2, 1.1); }
  for (const [x, z, R] of [[29.6, 46.4, 1.6], [32.4, 47.8, 1.8], [36.4, 48, 1.5], [40.2, 47, 1.7], [44.6, 44.6, 1.8], [45.6, 40.4, 1.5], [44.8, 36, 1.7], [40.6, 33.6, 1.2], [38.4, 41, 0.9], [37.6, 36, 0.8]]) wall(x, POND - 0.2, z, R, 0.6);
  // 岩棚と坑口
  p.add(K.wood, bx(12, 0.22, 1.3), '#4a3340', 33.6, 12.5, 27); for (let i = 0; i < 16; i++) p.add(K.wood, bx(0.08, 0.26, 1.4), '#251820', 27.9 + i * 0.77, 12.5, 27); for (const x of [28.4, 32, 36, 39.2]) p.add(K.wood, cy(0.14, 0.18, 9, 8), '#33232c', x, 8, 27.5);
  mouth(p, K, 30.4, 12.6, 26.5, 0.95, 2.5, 0.1); mouth(p, K, 28.5, 7.3, 42.5, 0.9, 2.3, Math.PI / 2 - 0.1);
  for (let i = 0; i < 7; i++) miner(p, K, 32.3 + i * 1.05, 12.62, 26.9 + (i % 2) * 0.25, 0.8 + Math.sin(i * 2.1) * 0.5, i);
  // 壁の金具に吊るしたカンテラ
  { const hang = (x, y, z) => { p.add(K.gold, bx(0.07, 0.07, 0.6), '#4a3418', x, y + 0.55, z - 0.3); p.add(K.gold, cy(0.02, 0.02, 0.3, 5), '#4a3418', x, y + 0.4, z); p.add(K.gold, cy(0.05, 0.24, 0.16, 8), '#8a6428', x, y + 0.24, z); p.add(K.gold, cy(0.2, 0.16, 0.08, 8), '#8a6428', x, y - 0.24, z); for (let i = 0; i < 4; i++) p.add(K.gold, cy(0.018, 0.018, 0.4, 4), '#6a4a1c', x + Math.cos(i * TAU / 4 + 0.4) * 0.17, y, z + Math.sin(i * TAU / 4 + 0.4) * 0.17); p.add(K.glow, sp(0.12, 8, 8), col('#ffb04c', 2.8), x, y, z, 0, [1, 1.4, 1]); };
    const list = [[30, 10.6, 27.9], [34.6, 10.4, 27.6], [39.2, 10.2, 27.8], [28.8, 9.6, 36.4], [29, 9, 43.8], [44, 7.4, 36.8]]; for (const q of list) hang(...q); g.add(halos(list.map(([x, y, z]) => [x + 0.2, y + 0.1, z + 0.2, 3.4, '#ff9430', 0.36])));
    for (const [x, y, z, k] of [[32.5, 10.4, 29.8, 26], [31, 7.6, 40.5, 22]]) { const l = new THREE.PointLight('#ff9c48', k, 14, 1.5); l.position.set(x, y, z); g.add(l); } }
  // 線路
  for (const e of [-0.34, 0.34]) p.add(K.gold, bx(9.4, 0.11, 0.13), '#eef3ff', 33, 7.54, 37.6 + e); for (let i = 0; i < 15; i++) { const x = 28.7 + i * 0.62; if (x > 31.7 && x < 34.2) continue; p.add(K.wood, bx(0.3, 0.14, 1.3), '#a8714a', x, 7.42, 37.6); if (i % 3 === 0) for (const e of [-1, 1]) p.add(K.wood, cy(0.09, 0.12, 5.4, 7), '#3f2b30', x, 4.8, 37.6 + e * 0.5, [e * 0.09, 0, 0]); } for (const x of [28.6, 37.5]) p.add(K.wood, bx(0.3, 0.7, 1), '#7a1522', x, 7.7, 37.6);
  // 足場を支える木の組み
  { const beam = (a, b, w = 0.2, c = '#8a5a3c') => { const m = new THREE.Object3D(), d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize()); const e = new THREE.Euler().setFromQuaternion(m.quaternion); p.add(K.wood, bx(w, d.length(), w), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, [e.x, e.y, e.z]); };
    for (const [z0, h] of [[31, 8], [40, 7]]) { const top = h - 0.3, low = POND - 0.3, x = 35.16, z = z0 + 4.16;
      for (const [u, v] of [[[x, z0], [x, z0 + 2]], [[x, z0 + 2], [x, z]], [[31, z], [33, z]], [[33, z], [x, z]]]) { beam([u[0], low, u[1]], [u[0], top, u[1]], 0.26); beam([v[0], low, v[1]], [v[0], top, v[1]], 0.26); beam([u[0], low + 0.5, u[1]], [v[0], top - 0.4, v[1]], 0.13); beam([u[0], top - 0.4, u[1]], [v[0], low + 0.5, v[1]], 0.13); beam([u[0], top, u[1]], [v[0], top, v[1]], 0.24, '#b07a48'); beam([u[0], low + 2, u[1]], [v[0], low + 2, v[1]], 0.14); } } }
  // 結晶
  for (const [x, y, z, s, c, n] of [[28.6, 12.4, 25.8, 2.6, 0, 7], [39.8, 11.8, 26.2, 3.2, 2, 8], [35.6, 14.8, 25.6, 1.8, 1, 6], [38, 15.6, 25, 1.7, 3, 6], [27.6, 10.4, 35.4, 2.4, 1, 7], [28.4, 9.4, 38.2, 2.7, 0, 8], [27.8, 10, 41, 1.9, 2, 6], [28.6, 6.4, 45, 2.4, 5, 7], [30.2, POND - 0.4, 35.6, 2.2, 2, 7], [30, POND - 0.4, 39.2, 1.7, 4, 6], [36.4, POND - 0.4, 34.6, 2.5, 0, 8], [37, POND - 0.4, 39.4, 1.9, 1, 7], [40.8, POND - 0.4, 36.6, 2.3, 2, 7], [33.6, POND - 0.4, 45.8, 2, 0, 7], [38.8, POND - 0.4, 45.4, 2.4, 1, 8], [42.8, POND - 0.4, 45.6, 1.7, 6, 6], [44.4, POND - 0.4, 39, 2.2, 3, 7], [40.8, 7.6, 30.6, 1.9, 6, 6], [36.2, 8.4, 29.4, 2.2, 2, 7], [30.2, 8.2, 29.6, 2, 0, 7]]) cluster(p, K, r, x, y, z, s, HUES[c], n);
  // 地底湖: 暗い水に宝石の色が縦に伸びる
  const lamps = [[28.4, 38.2, 0], [30.2, 35.6, 2], [36.4, 34.6, 0], [37, 39.4, 1], [40.8, 36.6, 2], [33.6, 45.8, 0], [38.8, 45.4, 1], [44.4, 39, 3], [30, 39.2, 2], [42.8, 45.6, 6]];
  g.add(veil(new THREE.PlaneGeometry(24, 27).rotateX(-Math.PI / 2).translate(37, POND, 37), `uniform vec3 P[${lamps.length}], C[${lamps.length}]; void main(){ float n = fbm(vec3(w.xz * 1.1, uT * .25)), m = vn(vec3(w.x * 3. - w.z * 3., (w.x + w.z) * .9, uT * .7)); vec3 c = vec3(.008, .012, .03) + vec3(.05, .07, .16) * pow(n, 3.); for (int i = 0; i < ${lamps.length}; i++) { vec2 d = w.xz - P[i].xz; float a = (d.x + d.y) * .707, b = (d.x - d.y) * .707 + (m - .5) * .9; c += C[i] * exp(-b * b * 2.2) * smoothstep(-.6, .4, a) * exp(-max(a, 0.) * .34) * (.35 + m); } gl_FragColor = vec4(c, .94); }`, { P: { value: lamps.map((q) => new V3(q[0], 0, q[1])) }, C: { value: lamps.map((q) => col(HUES[q[2]], 0.42)) } }, false));
  // 布のじょうごの縁と、杭へ張った吊り縄
  { const F = { x: 32.4, z: 32.5, r0: 0.72, r1: 4.75, y0: 10.2, y1: 12.42 }, rim = (a, d = 0.12, h = 0) => [F.x + Math.cos(a) * (F.r1 + d), F.y1 + 0.9 * (1 + Math.cos(a)) / 2 - 0.08 + h, F.z + Math.sin(a) * (F.r1 + d)], ring = (d, h) => Array.from({ length: 48 }, (_, i) => rim(i / 48 * TAU, d, h + 0.025 * Math.sin(i * 2.9)));
    p.push(K.velvet, dye(tube(ring(0.12, 0), 0.15, 144, true), '#8a1428')); p.push(K.oldgold, dye(tube(ring(0.27, -0.02), 0.035, 144, true), '#d8b060'));
    for (let i = 0; i < 16; i++) p.add(K.wood, tr(0.17, 0.035, 5, 10), '#c8a878', ...rim(i / 16 * TAU, 0.12), [0, -i / 16 * TAU, 0]);
    for (const a of [0.8, 2.3, 3.95, 5.5]) { const [x, y, z] = rim(a, 1.1, 1.7); p.add(K.wood, cy(0.11, 0.17, y - POND, 8), '#6a4434', x, (y + POND) / 2, z); p.add(K.wood, sp(0.17, 10, 8), '#8a5a3c', x, y, z); for (const e of [-0.34, 0.34]) { const b = rim(a + e, 0.12, 0.06), m = [(x + b[0]) / 2, (y + b[1]) / 2 - 0.16, (z + b[2]) / 2]; p.push(K.wood, dye(tube([[x, y - 0.08, z], m, b], 0.035, 12), '#c8a878')); } } }
  // 籠の綱と滑車
  p.push(K.gold, dye(tube([[41.4, 10.2, 42.6], [42.6, 15.4, 29], [44.2, 21, 14.6]], 0.035, 30), '#8f97ab')); for (const [x, y, z, h] of [[40.6, 3, 43.3, 7.4], [44.6, 13, 13.4, 8.2]]) { for (const e of [-0.9, 0.9]) p.add(K.wood, bx(0.22, h, 0.22), '#4c333a', x + e, y + h / 2, z - e * 0.2); p.add(K.wood, bx(2.4, 0.26, 0.26), '#6b4a40', x, y + h, z); p.add(K.gold, tr(0.42, 0.07, 6, 22), '#d8a24a', x + 0.3, y + h - 0.45, z, Math.PI / 2); }
  g.add(halos([[30.4, 13.6, 26.8, 5, '#ff8a34', 0.4], [28.7, 8.2, 42.5, 4.4, '#ff8a34', 0.38], ...Array.from({ length: 7 }, (_, i) => [32 + i * 1.05, 13.2, 27.2, 1.5, '#ffa040', 0.42]), [28.6, 14, 26, 4.4, '#ff2a48', 0.26], [39.8, 13.6, 26.4, 5.4, '#5a9cff', 0.28], [28.4, 10.8, 38.2, 4.6, '#ff2a48', 0.26], [36.4, 4.6, 34.6, 4, '#ff2a48', 0.22], [40.8, 4.4, 36.6, 4, '#5a9cff', 0.22], [33.6, 4.2, 45.8, 3.6, '#ff2a48', 0.22], [28.6, 7.6, 45, 4, '#7a5cff', 0.24]]));
  g.add(mist(36, POND + 0.9, 40, 24, 22, '#4a62c8', 0.35));
  // 宝石の山: 金貨と宝石を積み上げ、頂に冠
  const heap = (cx, cz, R, H, n, crowned) => {
    const y0 = POND - 0.25, at = (d) => y0 + H * Math.pow(Math.max(0, 1 - d), 1.25);
    { const g0 = new THREE.ConeGeometry(R * 0.98, H * 0.9, 44, 12), a = g0.attributes.position, o = cx + cz;
      for (let i = 0; i < a.count; i++) { const x = a.getX(i), v = a.getY(i), z = a.getZ(i), t = Math.atan2(z, x), up = clamp(v / (H * 0.9) + 0.5), k = 1 + 0.13 * Math.sin(t * 3 + o + up * 4) + 0.08 * Math.sin(t * 7 - up * 11) + 0.2 * Math.sin(up * Math.PI) * (0.5 + 0.5 * Math.sin(t * 2 + o)) - 0.1; a.setXYZ(i, x * k, v + 0.09 * Math.sin(t * 11 + up * 23) * (1 - up), z * k); }
      g0.computeVertexNormals(); p.add(K.hoard, g0, (x, y, z) => blend('#7a4a10', '#ffcc58', clamp((y - y0) / H * 0.8 + 0.3)), cx, y0 + H * 0.43, cz); }
    for (let i = 0; i < n * 0.42; i++) { const d = Math.sqrt(r()) * (i % 9 ? 1 : 1.2), a = r() * TAU, x = cx + Math.cos(a) * d * R, z = cz + Math.sin(a) * d * R, y = at(Math.min(1, d)) + 0.06, q = r();
      if (i % 9) p.add(K.gold, new THREE.ConeGeometry(0.15 + q * 0.09, 0.07, 6, 1, true), q < 0.4 ? '#c8902c' : q < 0.8 ? '#ffd257' : '#ffeaa8', x, y, z, [(r() - 0.5) * 1.5, r() * 3, (r() - 0.5) * 1.5]);
      else { const h = i % 45 ? 0.26 + r() * 0.28 : 0.8 + r() * 0.5; p.add(K.quartz, shard(h * 0.36, h), ['#ff2444', '#3a8cff', '#22d08a', '#b05cff', '#f4f8ff'][Math.floor(r() * 5)], x, y + h * 0.1, z, [(r() - 0.5) * 1.8, r() * 3, (r() - 0.5) * 1.8]); } }
    // 杯と皿が山に埋もれる
    for (let i = 0; i < 5; i++) { const d = 0.3 + r() * 0.6, a = i * 1.35 + cx, x = cx + Math.cos(a) * d * R, z = cz + Math.sin(a) * d * R, y = at(d), tilt = [(r() - 0.5) * 1.1, 0, (r() - 0.5) * 1.1];
      if (i % 2) p.add(K.gold, ln([[0.16, 0], [0.04, 0.06], [0.04, 0.26], [0.2, 0.36], [0.23, 0.58]], 12), '#e8d0a0', x, y, z, tilt); else p.add(K.gold, ln([[0, 0.05], [0.3, 0.07], [0.42, 0.14], [0.46, 0.12]], 18), '#c8d0e8', x, y + 0.05, z, tilt); }
    const top = y0 + H + 0.05; if (!crowned) return void g.add(motes(Math.round(n / 8), [cx - R, cx + R, y0 + 0.6, y0 + H + 1.4, cz - R, cz + R], '#fff6d0', '#8ad0ff', 150, n)); p.add(K.gold, new THREE.CylinderGeometry(0.55, 0.5, 0.34, 20, 1, true), '#ffd257', cx, top, cz); p.add(K.gold, tr(0.53, 0.06, 7, 24), '#ffe79a', cx, top - 0.16, cz, [Math.PI / 2, 0, 0]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = cx + Math.cos(a) * 0.53, z = cz + Math.sin(a) * 0.53; p.add(K.gold, cy(0, 0.12, 0.46, 6), '#ffe79a', x, top + 0.36, z); p.add(K.gem, sp(0.09, 7, 5), i % 2 ? '#ff2444' : '#3a8cff', x, top + 0.64, z); p.add(K.gem, sp(0.08, 7, 5), '#f4f8ff', x, top + 0.02, z); }
    p.add(K.gem, shard(0.42, 1.15), '#ff1a46', cx, top + 0.5, cz);
    g.add(halos([[cx, top + 0.3, cz, R * 2.2, '#ffc84a', 0.2], [cx, top + 0.6, cz, 2.4, '#ff3a6a', 0.3]]), motes(Math.round(n / 9), [cx - R * 0.8, cx + R * 0.8, y0 + 0.6, y0 + H + 1.4, cz - R * 0.8, cz + R * 0.8], '#fff6d0', '#8ad0ff', 150, n));
  };
  heap(37.6, 42.6, 4.4, 4.4, 950, true); heap(29.8, 33.6, 3.4, 4.8, 650); heap(43.2, 33.2, 3, 3.4, 420); heap(31.4, 45, 2.8, 2.8, 340); heap(46.4, 41.4, 2.6, 3, 300);
  // 宙に浮く光の粒
  const N = 160, a = new Float32Array(N * 3), h = new Float32Array(N); for (let i = 0; i < N; i++) { a.set([mix(27, 45, r()), mix(4, 15, r()), mix(26, 47, r())], i * 3); h[i] = r(); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setAttribute('h', new THREE.BufferAttribute(h, 1));
  const m = new THREE.Points(q, new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float h; uniform float uT; varying float k, c; void main(){ c = h; vec3 q = position + vec3(sin(uT * .4 + h * 40.), sin(uT * .3 + h * 90.), cos(uT * .35 + h * 60.)) * .5; k = pow(.5 + .5 * sin(uT * (1. + h) + h * 80.), 4.); vec4 e = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * e; gl_PointSize = 90. * (.4 + h) / -e.z * (.5 + k); }', fragmentShader: 'varying float k, c; void main(){ float d = length(gl_PointCoord - .5) * 2.; vec3 t = c < .4 ? vec3(1., .25, .3) : c < .75 ? vec3(.6, .8, 1.) : vec3(1., .85, .5); gl_FragColor = vec4(t * exp(-d * d * 6.) * k * 1.4, 1.); }' })); m.userData.fx = true; g.add(m);
});

// ---- 4 毒りんご ----
const appleScene = (K, group, anim) => stageAt(group)((p, g) => {
  const [ax, ay, az, R] = APPLE, r = rng(17), s = new THREE.SphereGeometry(1, 64, 44), a = s.attributes.position;
  for (let i = 0; i < a.count; i++) { const y = a.getY(i), th = Math.acos(clamp(y, -1, 1)), f = Math.atan2(a.getX(i), a.getZ(i)), w = R * (1 + 0.1 * Math.sin(th) * (0.6 + 0.4 * y) + 0.02 * Math.cos(f * 5) * (1 - y)); a.setXYZ(i, a.getX(i) * w, y * R * 0.96 - 1.15 * Math.exp(-((th / 0.36) ** 2)) + 0.7 * Math.exp(-(((Math.PI - th) / 0.34) ** 2)), a.getZ(i) * w); }
  s.computeVertexNormals(); s.translate(ax, ay, az);
  const skin = lit(phys({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }), { tint: `
vec3 q = vL - vec3(${ax}, ${ay}, ${az}); float t = atan(q.x, q.z), n = fbm(vec3(sin(t) * 7., q.y * .5, cos(t) * 7.)), e = smoothstep(-.12, .12, (q.x - q.z) * .7 - 1.1 + (fbm(q * 1.1) - .5) * 2.4 + (n - .5) * .8);
vec3 a = mix(vec3(.3, .0, .012), vec3(.86, .015, .03), smoothstep(.2, .75, n)); a = mix(a, vec3(.95, .5, .12), smoothstep(.62, .9, n) * .35 + .5 * smoothstep(2.4, 3.6, q.y));
vec3 b = mix(vec3(.96, .9, .72), vec3(.8, .84, .5), smoothstep(.3, .8, n) * .5); b = mix(b, vec3(.95, .35, .25), .35 * smoothstep(.6, .85, n)); diffuseColor.rgb = mix(a, b, e);
vec3 c = floor(q * 3.2), h = fract(q * 3.2) - .5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .86, .6), .75 * step(.55, h13(c)) * smoothstep(.13, .07, length(h)));
float ct = cos(t), st = sin(t), k = 1.35 + .7 * vn(vec3(st * 1.5, ct * 1.5, 3.)) + 2.3 * pow(vn(vec3(st * 4.6, ct * 4.6, 9.)), 3.4), u = length(q.xz) - k; if (q.y < 0.) u = 1.;
diffuseColor.rgb *= 1. - .55 * smoothstep(.26, .0, u); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.03, .006, .045), vec3(.2, .03, .26), smoothstep(-.2, -.02, u)), smoothstep(.03, -.03, u));`, glow: GLOSS.replace('* w * .6', '* w * .6 * smoothstep(.12, .4, diffuseColor.r)') });
  const apple = new THREE.Mesh(s, skin); apple.castShadow = apple.receiveShadow = true; g.add(apple);
  p.push(K.bark, dye(limb([[ax, ay + 2.2, az], [ax - 0.1, ay + 3.8, az - 0.1], [ax - 0.5, ay + 5.2, az - 0.3]], 0.17, 0.24, 12, 8, 0.1), '#2a1716')); { const l = new THREE.Shape(); l.moveTo(0, 0); l.quadraticCurveTo(0.9, 0.75, 2.2, 0.1); l.quadraticCurveTo(1, -0.6, 0, 0); const q = new THREE.ShapeGeometry(l, 14), b = q.attributes.position; for (let i = 0; i < b.count; i++) b.setZ(i, Math.sin(b.getX(i) * 1.4) * 0.35 - Math.abs(b.getY(i)) * 0.3); q.computeVertexNormals(); p.add(K.cloth, q, (x, y) => blend('#24503a', '#0c1f18', Math.abs(Math.sin(x * 6 + Math.abs(y) * 5)) * 0.6), ax - 0.1, ay + 3.9, az - 0.1, [-0.7, 0.75, 0.25]); }
  // 台を抱く黒い林檎の木
  const bough = (pts, r0, r1) => p.push(K.bark, dye(limb(pts, r0, r1, 14, 8, 0.18), BARK)), fruit = (x, y, z, s) => { p.add(K.apple, sp(s, 14, 10), (u, v, w) => (u - w > s * 0.5 ? '#f4e6c4' : '#c00d1c'), x, y, z, 0, [1.06, 0.95, 1.06]); p.add(K.bark, cy(0.02, 0.02, 0.24, 5), '#1a1014', x, y + s * 1.1, z); };
  bough([[46.4, 5, 13.2], [46.1, 9, 13.6], [46.9, 13, 13.4], [46.5, 17.1, 14.2]], 1.15, 0.7);
  for (const q of [[[46.6, 13, 13.4], [44.4, 15, 12.6], [42.6, 18, 11.4], [40.6, 21.4, 10.6]], [[46.6, 14, 13], [47.6, 17.4, 11.4], [49.6, 20.4, 10], [52.4, 22, 8.4]], [[42.8, 17.6, 11.6], [43.8, 20, 10.6], [44.2, 23, 9]], [[49, 19.6, 10.4], [49, 22, 9.6], [47.8, 24.4, 8.4]], [[46.5, 12, 13.4], [49, 13, 12.4], [52, 15.4, 10.6], [55.4, 16.6, 9.8]], [[52, 15.4, 10.6], [54, 18, 9.6], [57, 19.4, 8]], [[46.6, 16.8, 14], [48, 17, 13.4], [48.6, 16.7, 14.4]]]) bough(q, 0.42, 0.1);
  for (const q of [[42.4, 17, 11.8], [41.4, 19.6, 11.2], [44, 21.6, 10], [48.6, 18.2, 11], [50.4, 19.4, 9.9], [52.4, 14.7, 10.8], [54.4, 15.7, 10.2], [55.6, 18, 8.9], [49, 21, 10], [46.2, 22.8, 9]]) { p.push(K.bark, dye(limb([[q[0], q[1] + 1.2, q[2]], [q[0] + 0.2, q[1] + 0.8, q[2]], [q[0], q[1] + 0.3, q[2]]], 0.06, 0.03, 6, 5), BARK)); fruit(...q, 0.36 + r() * 0.14); }
  // 毒の櫛
  p.put((q) => { const c = new THREE.Shape(); c.moveTo(-1.7, 0); for (let i = 0; i < 13; i++) { const x = -1.7 + i * 0.262; c.lineTo(x + 0.03, -2.2 + 0.25 * Math.abs(i - 6) / 6); c.lineTo(x + 0.17, -2.2 + 0.25 * Math.abs(i - 6) / 6); c.lineTo(x + 0.2, 0); c.lineTo(x + 0.262, 0); } c.lineTo(1.7, 0.7); c.quadraticCurveTo(0.9, 1.9, 0, 1.9); c.quadraticCurveTo(-0.9, 1.9, -1.7, 0.7); q.add(K.glossy, cut(c, 0.16), '#17101a'); q.add(K.gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.66, 0.66], [-0.9, 1.6], [0, 1.88], [0.9, 1.6], [1.66, 0.66]].map((b) => new V3(b[0], b[1], 0.1))), 30, 0.07, 6), '#e8b04a'); q.add(K.gold, bx(3.4, 0.08, 0.22), '#e8b04a', 0, 0.12, 0.08); q.add(K.gem, sp(0.3, 8, 6), '#e01530', 0, 1.02, 0.14, 0, [1, 1.2, 0.5]); for (const e of [-1, 1]) { q.add(K.gem, sp(0.17, 7, 5), '#f4f8ff', e * 0.66, 0.84, 0.14, 0, [1, 1, 0.5]); q.add(K.gem, sp(0.12, 7, 5), '#e01530', e * 1.16, 0.58, 0.14, 0, [1, 1, 0.5]); } }, 46.7, 9.6, 21.2, [-0.18, Math.PI / 4, -0.22], 1.15);
  // 締め紐
  const lace = (pts, w) => { p.push(K.cloth, dye(tube(pts, w, 56).scale(1, 1, 1), RED)); for (const q of [pts[0], pts[pts.length - 1]]) p.add(K.gold, cy(0.07, 0.03, 0.5, 8), '#e8b04a', ...q); };
  lace(Array.from({ length: 30 }, (_, i) => { const k = i / 29, f = 2.6 + k * 9.6, w = R * 0.98 + 0.9 - k * 0.3; return [ax + Math.cos(f) * w, 9.3 - k * 1.3 + Math.sin(f * 2) * 0.3, az + Math.sin(f) * w]; }), 0.1);
  // 雪の上の三輪の赤い薔薇と花びら・黒檀の窓枠
  const bxz = [52.2, 38], by = land(...bxz); for (const [dx, dz, s, t] of [[0, 0, 3.6, 0.4], [1.8, -0.9, 2.8, 2], [-1.5, 0.9, 2.6, 4]]) { const x = bxz[0] + dx, z = bxz[1] + dz, y = land(x, z); p.add(K.cloth, ROSE(6), (a, b, c) => blend('#4a030c', '#e01a2c', clamp(b * 2.1 + Math.hypot(a, c) * 1.5 - 0.12)), x, y - 0.1, z, [0.25, t, -0.2], s); for (let i = 0; i < 3; i++) { const a = t + i * 2.1; p.add(K.cloth, sp(0.3, 7, 4), (u, v, w, n) => (n > 0.3 ? '#dfe8fb' : '#1d3326'), x + Math.cos(a) * s * 0.24, y + 0.06, z + Math.sin(a) * s * 0.24, -a, [1.25, 0.16, 0.6]); } }
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 0.9 + r() * r() * 5, x = bxz[0] + Math.cos(a) * d, z = bxz[1] + Math.sin(a) * d * 0.8; p.add(K.cloth, sp(0.15, 6, 4), ['#c40d1d', '#e01e30', '#8c0814'][i % 3], x, land(x, z) + 0.07, z, [r() * 0.5, r() * 6, r() * 0.5], [1.1, 0.22, 0.75]); }
  p.put((q) => { const st = rng(83), block = (x, y, w, h, d = 0.7) => q.add(K.stone, soft(w - 0.04, h - 0.04, d * (0.9 + st() * 0.2), 0.2, 8, 6, 0.05), ['#8a86a6', '#77728f', '#9c97b0', '#6b6784'][st() * 4 | 0], x, y, 0, [0, 0, (st() - 0.5) * 0.05]);
    for (let j = 0; j < 8; j++) { const y = 0.25 + j * 0.48; if (j < 2) for (let i = 0; i < 5; i++) block(-1.8 + i * 0.9 + (j ? 0.04 : -0.04), y, 0.9, 0.48); else for (const e of [-1, 1]) block(e * (j % 2 ? 1.72 : 1.8), y, j % 2 ? 0.78 : 0.94, 0.48); }
    block(-0.95, 4.02, 1.9, 0.42, 0.8); block(0.95, 4.02, 1.9, 0.42, 0.8);
    q.add(K.stone, bx(3, 0.2, 1.05), '#a29db8', 0, 1.1, 0.12); q.add(K.plaster, snowpad(2.8, 0.26, 0.76, 1), '#f4f7ff', 0, 1.3, 0.2);
    for (const e of [-1, 1]) q.add(K.glossy, bx(0.22, 2.7, 0.3), '#160e16', e * 1.22, 2.55, 0); for (const y of [1.32, 2.6, 3.72]) q.add(K.glossy, bx(2.66, 0.2, 0.3), '#160e16', 0, y, 0); q.add(K.glossy, bx(0.12, 2.4, 0.2), '#160e16', 0, 2.5, 0);
    for (const e of [-1, 1]) { q.add(K.wood, bx(0.2, 0.22, 1.7), '#2a1a1a', e * 1.95, 4.3, 0); q.add(K.wood, bx(2.55, 0.14, 1.4), '#3a2226', e * 1.12, 4.72, 0, [0, 0, -e * 0.42]); q.add(K.plaster, snowpad(2.75, 0.42, 1.68, 3 + e * 2), (x, y, z, n) => blend('#8fa4d0', '#f6f8ff', ease(-0.2, 0.8, n)), e * 1.16, 4.93, 0, [0, 0, -e * 0.42]); for (let i = 0; i < 4; i++) q.add(K.glass || K.glossy, cy(0.045, 0.002, 0.24 + st() * 0.3, 5), '#cfe0ff', e * (0.5 + i * 0.45), 4.55 - i * 0.19, 0.72); }
    for (const [x, y] of [[-0.3, 1.34], [0.05, 1.33], [0.34, 1.35]]) q.add(K.glossy, sp(0.07, 6, 4), '#d0101c', x, y, 0.42);
  }, 48.4, land(48.4, 36.4) - 0.2, 36.4, [0, Math.PI / 4 + 0.15, 0]);
  for (let i = 0; i < 38; i++) { const x = mix(41, 60, r()), z = mix(12, 38, r()), y = land(x, z); if (y > 9.4) continue; if (i % 2) { boulder(p, K, r, x, y, z, 0.35 + r() * 0.75, STONE, 0.6 + r() * 0.9); continue; } for (let j = 0; j < 6; j++) { const a = j * 1.05 + r(), R = 0.5 + r() * 0.7, e = [x + Math.cos(a) * R, y + 0.4 + r() * 0.9, z + Math.sin(a) * R]; p.push(K.bark, dye(limb([[x, y - 0.1, z], [(x + e[0]) / 2, e[1] + 0.25, (z + e[2]) / 2], e], 0.08, 0.015, 8, 5, 0.1), '#24121c')); p.add(K.glossy, sp(0.11, 6, 4), j % 3 ? '#e0132a' : '#fff4f0', ...e); } }
  for (let i = 0; i < 26; i++) { const x = mix(44, 60, r()), z = mix(18, 37, r()), y = land(x, z); if (y < 9) fruit(x, y + 0.24, z, 0.24 + r() * 0.16); }
  g.add(mist(52, 8.6, 26, 20, 24, '#ff9a8c', 0.3), shafts([[46, 9, 14, 1.4, 17, 0.5], [50, 9, 11, 2, 17, 0.52], [55.4, 8, 13, 1.2, 17, 0.5]], '#ffc0a4', 0.24));
});

// ---- 5 山の朝 ----
// 薔薇: 外へ反る花びらを四重に。n は花びら1枚の刻み
const ROSE = (n = 2) => {
  const P = [], C = [], I = [];
  for (const [m, r0, r1, h, curl, l, a0] of [[5, 0.06, 0.25, 0.18, 0.07, 0.72, 0], [5, 0.05, 0.19, 0.27, 0.05, 0.88, 0.6], [4, 0.035, 0.125, 0.32, 0.028, 1, 0.2], [3, 0.012, 0.06, 0.35, 0.008, 0.8, 0.9]]) for (let i = 0; i < m; i++) {
    const o = P.length / 3; for (let b = 0; b <= n; b++) for (let c = 0; c <= n; c++) {
      const u = c / n * 2 - 1, v = b / n, a = a0 + (i + u * 0.66) / m * TAU, d = r0 + (r1 - r0) * v ** 0.7 + curl * v ** 4 * (1 - 0.5 * u * u) + (i % 2) * 0.01;
      P.push(Math.sin(a) * d, h * (v - 0.16 * u * u * v * v) - curl * 0.6 * v ** 4, Math.cos(a) * d); const k = l * (0.2 + 0.8 * v ** 1.4) * (1 - 0.16 * u * u); C.push(k, k, k);
      if (b < n && c < n) { const q = o + b * (n + 1) + c, w = q + n + 1; I.push(q, q + 1, w + 1, q, w + 1, w); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
// 樅の絵: 上半分は針の葉、下半分は雪。どちらも下端を抜いて、枝先のぎざぎざにする
const needles = () => canvasTex(256, (g, s) => {
  g.clearRect(0, 0, s, s); const r = rng(3), w = (x, f) => { for (const e of [-s, 0, s]) f(x + e); }; g.lineCap = 'round';
  g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, s, 88); for (let i = 0; i < 620; i++) { const y = r() * 104, l = 14 + r() * 22, e = (r() - 0.5) * 16, k = 80 + r() * 175 | 0; g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 1.6 + r() * 2; w(r() * s, (x) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + e, Math.min(125, y + l)); g.stroke(); }); }
  g.fillStyle = '#fff'; g.fillRect(0, 128, s, 88); for (let i = 0; i < 26; i++) { const q = 9 + r() * 13, y = 212 + r() * 12; w(r() * s, (x) => { g.beginPath(); g.ellipse(x, y, q * 0.7, q, 0, 0, TAU); g.fill(); }); }
  g.globalCompositeOperation = 'source-atop'; const b = g.createLinearGradient(0, 170, 0, 240); b.addColorStop(0, 'rgba(150,172,226,0)'); b.addColorStop(1, 'rgba(150,172,226,.75)'); g.fillStyle = b; g.fillRect(0, 128, s, 128);
});
const FIR = (tiers, lift = 1, droop = 0.24, cap = 0.84) => {
  const P = [], N = [], T = [], C = [], k = new THREE.Color(), e = new V3(), f = new V3(), h = new V3();
  const skirt = (y, R, up, m, a0, dip, snow) => { const at = (i) => { const tip = i % 2 < 1, j = (i % (m * 2)) * 1.7 + R * 9, a = a0 + i / m * Math.PI, d = R * (tip ? 1 + 0.12 * Math.sin(j * 3) : 0.7); return [Math.sin(a) * d, y - (tip ? dip : 0), Math.cos(a) * d, tip]; };
    for (let i = 0; i < m * 2; i++) { const A = at(i), B = at(i + 1); f.set(...A).sub(e.set(0, y + up, 0)).cross(h.set(...B).sub(e)).normalize();
      for (const [q, t, v] of [[[0, y + up, 0], i + 0.5, 1], [A, i, 0], [B, i + 1, 0]]) { P.push(q[0], q[1], q[2]); const l = Math.hypot(q[0], q[2]) || 1; h.set(q[0] / l * 0.6, 0.8, q[2] / l * 0.6).lerp(f, 0.55).normalize().toArray(N, N.length); T.push(t * 0.31, snow ? 0.02 + v * 0.46 : 0.51 + v * 0.47); k.set(snow ? '#ffffff' : v ? '#0a1a1a' : q[3] ? '#5f9a86' : '#1d4440').toArray(C, C.length); } } };
  tiers.forEach(([y, R, up, m], i) => { skirt(y * lift, R, up, m, i * 1.1, R * droop, false); skirt(y * lift + 0.13 + R * 0.07, R * cap, up - 0.06, m, i * 1.1, R * droop * 0.7, true); });
  const g = new THREE.BufferGeometry(); for (const [n, a, d] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, d));
  const t = dye(new THREE.CylinderGeometry(0.1, 0.17, 1, 6, 1, true).translate(0, 0.3, 0), '#3a2c2c'); t.attributes.uv.array.fill(0.3); return mergeGeometries([g, t]);
};
// 樅は3種類: 細く高い木、雪の重い太い木、枯れ木
const TALL = () => FIR([[0.7, 0.86, 1.2, 8], [1.35, 0.8, 1.15, 7], [2, 0.7, 1.1, 7], [2.65, 0.6, 1.05, 7], [3.3, 0.5, 1, 6], [3.9, 0.4, 0.95, 6], [4.5, 0.3, 0.9, 5], [5.05, 0.2, 0.8, 5]], 1.04, 0.3, 0.86);
const HEAVY = () => { const at = (g, u, v) => { const t = tidy(g), a = t.attributes.uv.array; for (let i = 0; i < a.length; i += 2) { a[i] = u; a[i + 1] = v; } return t; }, r = rng(61), list = [FIR([[0.55, 1.75, 0.95, 9], [1.3, 1.42, 0.95, 8], [2.05, 1.05, 0.95, 7], [2.75, 0.68, 0.9, 6]], 1, 0.34, 0.97)];
  for (const [y, R, n] of [[0.62, 1.3, 5], [1.42, 1.02, 4], [2.2, 0.7, 3]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + r(); list.push(at(dye(new THREE.IcosahedronGeometry(0.34, 0).scale(1.25, 0.55, 1.25), '#f2f6ff'), 0.5, 0.35).translate(Math.sin(a) * R * 0.85, y + r() * 0.15, Math.cos(a) * R * 0.85)); }
  list.push(at(dye(new THREE.IcosahedronGeometry(0.3, 0).scale(1, 1.3, 1), '#f2f6ff'), 0.5, 0.35).translate(0, 3.62, 0)); return mergeGeometries(list.map(tidy)); };
const DEAD = () => { const list = [], r = rng(67), stick = (a, b, r0, r1, c, v) => { const d = new V3(...b).sub(new V3(...a)), g = tidy(dye(new THREE.CylinderGeometry(r1, r0, d.length(), 4, 1, true).translate(0, d.length() / 2, 0), c)), u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] = 0.5; u[i + 1] = v; } g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); list.push(g.translate(...a)); };
  stick([0, -0.2, 0], [0.12, 2.4, 0], 0.24, 0.15, '#8a6a72', 0.9); stick([0.12, 2.4, 0], [-0.05, 4.5, 0.06], 0.15, 0.04, '#8a6a72', 0.9);
  for (let i = 0; i < 9; i++) { const y = 1.2 + i * 0.34, a = i * 2.4, len = 1.5 - i * 0.1, mid = [Math.sin(a) * len * 0.6, y + 0.35, Math.cos(a) * len * 0.6], end = [Math.sin(a + 0.25) * len, y + 0.95 + r() * 0.3, Math.cos(a + 0.25) * len];
    stick([0.06, y, 0], mid, 0.09, 0.055, '#80606a', 0.9); stick(mid, end, 0.055, 0.012, '#80606a', 0.9); stick(mid, [mid[0] * 1.5, mid[1] + 0.02, mid[2] * 1.5], 0.035, 0.01, '#80606a', 0.9); stick([0.06, y + 0.09, 0], [mid[0], mid[1] + 0.08, mid[2]], 0.065, 0.04, '#eef3ff', 0.35); }
  return mergeGeometries(list); };
const firMat = () => paint({ map: needles(), alphaTest: 0.45, roughness: 0.88 }, { glow: 'float s = h13(floor(vL * 15.)); totalEmissiveRadiance += diffuseColor.rgb * step(.9955, s) * step(.6, diffuseColor.r) * (.6 + .6 * sin(uT * 3. + s * 900.)) * 1.5;' });
// ゴールに着いてから、近い花から順に開く。pre は着く前の大きさ
const bloomy = (m, pre) => { const f = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s) => { f(s); s.uniforms.uBloom = U.uBloom; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBloom;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ float g = clamp((uBloom - length(instanceMatrix[3].xz - vec2(75.5, 27.5)) * .16) / .7, 0., 1.); transformed *= mix(${pre.toFixed(2)}, 1.15, g) + .4 * sin(g * 3.1416); }\n#endif`); }; m.customProgramCacheKey = () => key + 'bloom' + pre; return m; };
const swarm = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach(([x, y, z, s, t, c, k = 0], i) => { M4.compose(new V3(x, y, z), q.setFromEuler(e.set(k, t, k * 0.6)), new V3(s, s, s)); m.setMatrixAt(i, M4); if (c) m.setColorAt(i, col(c)); }); geo.computeBoundingSphere(); m.receiveShadow = true; m.castShadow = geo.boundingSphere.radius > 1.1; m.computeBoundingSphere(); return m; };
const herd = (geo, mat, list, cell = 16) => { const m = new Map(), out = new THREE.Group(); for (const q of list) { const k = Math.floor(q[0] / cell) + '|' + Math.floor(q[2] / cell); if (!m.has(k)) m.set(k, []); m.get(k).push(q); } for (const l of m.values()) out.add(swarm(geo, mat, l)); return out; };
const bird = (p, K, x, y, z, a, s, c, belly, kind) => p.put((q) => { const sp = (R, a, b) => new THREE.SphereGeometry(R, a + 4, b + 2); q.add(K.matte, sp(0.24, 12, 9), (u, v, w) => (w > 0.08 && v < 0.1 ? belly : c), 0, 0.3, 0, [kind ? -0.2 : 0.35, 0, 0], [0.86, kind === 1 ? 1.35 : 1, 1.3]); q.add(K.matte, sp(0.155, 12, 9), c, 0, kind === 1 ? 0.68 : 0.58, 0.2, 0, kind === 1 ? [1.35, 1.1, 1] : 1); q.add(K.gold, cy(0.002, 0.045, 0.16, 6), '#e0a040', 0, kind === 1 ? 0.64 : 0.57, 0.4, [1.7, 0, 0]); q.add(K.matte, sp(0.13, 10, 6), c, 0, 0.27, -0.38, [-0.3, 0, 0], [0.8, 0.22, 1.9]); for (const e of [-1, 1]) { q.add(K.matte, sp(0.2, 10, 7), c, e * 0.18, 0.32, -0.06, [0.3, 0, 0], [0.35, 0.8, 1.3]); if (kind === 1) { q.add(K.matte, cy(0.085, 0.085, 0.03, 12), '#f8efe0', e * 0.09, 0.7, 0.345, [1.57, 0, 0]); q.add(K.matte, cy(0.045, 0.045, 0.035, 10), '#120c10', e * 0.09, 0.7, 0.355, [1.57, 0, 0]); } else q.add(K.matte, sp(0.024, 6, 5), kind === 2 ? '#d02030' : '#120c10', e * 0.1, 0.62, 0.32); } }, x, y, z, a, s);
const summitScene = (K, group, anim, L) => stageAt(group)((p, g) => {
  const r = rng(5), [cx, cy0, cz] = COFFIN, near = (x, z) => { let d = 99; for (const q of L.path) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z)); return d; };
  // 棺を載せる岩と段
  for (const [x, y, z, R] of [[71, 6.8, 18.6, 2], [73.4, 6.9, 18.4, 2.2], [76, 6.8, 18.6, 2.1], [78.4, 6.6, 19, 1.7], [69.4, 7.2, 17, 1.8], [72.4, 7.6, 15.6, 2.2], [76, 7.4, 15.6, 2.3]]) mossy(p, K, r, x + 5, y - 1.3, z + 4.6, R * 0.7);
  { // 大理石の台。欠け、浮き彫りの帯、つた
    const pl = new Pile(), M = K.marble, st = rng(17), white = '#b7b0c6', warm = '#c9bfb4', shade = '#8d849f';
    pl.add(M, soft(5, 3, 2.2, 0.1, 16, 10), '#5a5270', 0, -4.6, 0);
    pl.add(M, soft(7.3, 0.5, 4, 0.16, 36, 12, 0.1), shade, 0, -3.02, 0); pl.add(M, soft(6.6, 0.45, 3.4, 0.16, 32, 10, 0.08), white, 0, -2.56, 0);
    pl.add(M, soft(5.4, 1.56, 2.5, 0.08, 24, 12, 0.04), warm, 0, -1.56, 0); pl.add(M, soft(5.85, 0.2, 2.92, 0.3, 28, 8, 0.05), white, 0, -0.73, 0); pl.add(M, soft(6.3, 0.3, 3.15, 0.14, 36, 10, 0.12), white, 0, -0.45, 0);
    for (let i = 0; i < 20; i++) pl.add(M, soft(0.15, 0.14, 0.14, 0.3, 8, 6), white, -2.6 + i * 0.274, -0.9, 1.28);
    // 彫りの帯: 縄目と、くぼんだ三つの鏡板に薔薇と唐草
    for (const y of [-1.06, -2.14]) for (let i = 0; i < 34; i++) pl.add(M, new THREE.OctahedronGeometry(0.095), shade, -2.6 + i * 0.157, y, 1.26, [0, 0, 0.7], [1.3, 0.75, 1]);
    for (const x of [-1.72, 0, 1.72]) { pl.add(M, bx(1.45, 0.86, 0.04), '#6c6284', x, -1.6, 1.25); for (const e of [-1, 1]) { pl.add(M, soft(1.57, 0.09, 0.14, 0.5, 14, 8), white, x, -1.6 + e * 0.45, 1.28); pl.add(M, soft(0.09, 0.98, 0.14, 0.5, 14, 8), white, x + e * 0.75, -1.6, 1.28);
        pl.push(M, dye(tube([[x + e * 0.12, -1.6, 1.3], [x + e * 0.34, -1.4, 1.31], [x + e * 0.58, -1.52, 1.31], [x + e * 0.62, -1.75, 1.31], [x + e * 0.46, -1.82, 1.31], [x + e * 0.4, -1.68, 1.31]], 0.035, 20), warm)); }
      for (let i = 0; i < 6; i++) pl.add(M, sp(0.12, 8, 6), white, x + Math.cos(i * 1.047) * 0.17, -1.6 + Math.sin(i * 1.047) * 0.17, 1.27, 0, [1, 1, 0.55]); pl.add(K.gold, sp(0.09, 9, 7), '#e8b85a', x, -1.6, 1.33); }
    for (const e of [-1, 1]) pl.add(K.gold, bx(0.05, 0.07, 2.56), '#e8b85a', e * 2.72, -1.06, 0); pl.add(K.gold, bx(5.45, 0.06, 0.05), '#e8b85a', 0, -0.98, 1.27);
    // つた: 角から這い上がり、蔓の節ごとに葉を重ねる
    for (const vine of [[[-3.7, -3.3, 2.1], [-3.2, -2.7, 2.05], [-2.6, -2.3, 1.75], [-2.75, -1.6, 1.38], [-2.3, -0.9, 1.45], [-2.6, -0.3, 1.6], [-1.9, -0.2, 1.62]], [[3.8, -3.3, 1.6], [3.1, -2.7, 1.9], [2.7, -2.0, 1.42], [2.9, -1.3, 1.4], [2.5, -0.55, 1.62], [2.9, -0.25, 1], [2.55, -0.22, 0.2]], [[-0.4, -3.3, 2.15], [0.5, -2.75, 2.05], [1.1, -2.35, 1.75], [0.8, -2.2, 1.4], [1.2, -2.05, 1.32]]]) {
      const c = new THREE.CatmullRomCurve3(vine.map((q) => new V3(...q))); pl.push(K.matte, dye(tube(vine, 0.045, 36), '#3a2a20'));
      for (let i = 0; i < 46; i++) { const q = c.getPoint((i + st()) / 46), R = 0.1 + st() * 0.1; pl.add(K.matte, sp(R, 7, 4), ['#2f6a2a', '#4f8c30', '#1f4a24', '#8a2a24'][st() < 0.08 ? 3 : st() * 3 | 0], q.x + (st() - 0.5) * 0.36, q.y + (st() - 0.5) * 0.3, q.z + st() * 0.12, [0.5 + st() * 0.7, st() * 6, st() - 0.5], [1, 0.22, 0.72]); } }
    pl.add(K.gold, bx(4.4, 0.14, 1.75), '#e8b85a', 0, -0.23, 0); pl.add(K.glossy, bx(4.25, 0.2, 1.6), '#14101a', 0, -0.08, 0); pl.add(K.cloth, bx(3.9, 0.16, 1.3), '#b3101f', 0, 0.08, 0);
    const base = new THREE.Group(); pl.pour(base); base.position.set(cx, cy0, cz); base.rotation.y = Math.PI / 2; g.add(base); }
  const q = new Pile(), h = new THREE.Group();
  // 象牙の姫
  const y = 0 + 0.34; q.add(K.cloth, sp(0.5, 18, 12), '#fbf8f2', 0 - 0.95, y - 0.02, 0, 0, [0.95, 0.4, 0.95]); q.add(K.matte, sp(0.42, 16, 12), '#040208', 0 - 1.1, y + 0.1, 0, 0, [1.05, 0.4, 1.15]); q.add(K.matte, sp(0.29, 18, 14), '#f0bca4', 0 - 0.9, y + 0.24, 0, 0, [1.12, 0.95, 0.92]); q.add(K.matte, sp(0.045, 8, 6), '#b00a18', 0 - 0.7, y + 0.46, 0, 0, [0.9, 0.6, 1.6]);
  q.add(K.cloth, ln([[0.05, 0], [0.2, 0.06], [0.25, 0.4], [0.19, 0.75], [0.32, 1.2], [0.46, 2.1], [0.42, 2.3], [0, 2.3]], 22), (a, b, c) => (Math.sin(Math.atan2(c, a) * 11) > 0.55 && b > 0.8 ? '#d5cfe0' : '#fdfaf6'), 0 - 0.62, y + 0.08, 0, [0, 0, -Math.PI / 2], [0.62, 1, 1]); for (const e of [-1, 1]) q.push(K.glossy, dye(limb([[0 - 0.45, y + 0.2, 0 + e * 0.24], [0 - 0.1, y + 0.3, 0 + e * 0.27], [0 + 0.16, y + 0.4, 0 + e * 0.06]], 0.075, 0.055, 8, 7, 0), '#fbeee2'));
  for (const e of [-1, 1]) { q.push(K.matte, dye(limb([[-1.1, y + 0.3, e * 0.2], [-0.82, y + 0.4, e * 0.33], [-0.5, y + 0.3, e * 0.36], [-0.25, y + 0.32, e * 0.2]], 0.11, 0.03, 12, 7, 0.1), '#060309'));
    q.add(K.matte, tr(0.075, 0.026, 6, 12, Math.PI), '#1a0c10', -0.93, y + 0.535, e * 0.1, [-Math.PI / 2, 0, -Math.PI / 2]); q.add(K.matte, sp(0.05, 8, 6), '#e0707c', -0.82, y + 0.49, e * 0.15, 0, [1, 0.35, 1]); }
  q.add(K.matte, tr(0.24, 0.035, 6, 20, Math.PI), '#c80f1e', -1.0, y + 0.34, 0, [0, -Math.PI / 2, 0]);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, d = i ? 0.15 : 0; q.add(K.matte, sp(0.085, 9, 7), i % 3 ? '#d0101f' : '#a3081a', -0.2 + Math.cos(a) * d, y + 0.48, Math.sin(a) * d); q.add(K.matte, sp(0.09, 7, 5), '#2f6a2a', -0.2 + Math.cos(a + 0.4) * d * 1.7, y + 0.42, Math.sin(a + 0.4) * d * 1.7, [0, -a, 0], [1.5, 0.25, 0.8]); }
  // ガラスの棺
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dfeeff', transparent: true, opacity: 0.1, roughness: 0.03, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.7 }); lit(glass, { tint: 'float st = smoothstep(.82, .98, sin(vL.x * 2.4 + vL.y * 3.6 + vL.z * 1.1)); diffuseColor.a = .16 + .3 * st; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), st);', glow: 'vec3 V = normalize(vViewPosition); float f = pow(1. - abs(dot(normal, V)), 2.), st = smoothstep(.82, .98, sin(vL.x * 2.4 + vL.y * 3.6 + vL.z * 1.1)); totalEmissiveRadiance += vec3(.7, .85, 1.) * (f * 1.6 + st * .9 + .12);' });
  const lid = new THREE.Shape(); lid.moveTo(-0.78, 0); lid.lineTo(0.78, 0); lid.lineTo(0.78, 0.72); lid.lineTo(0.46, 1.12); lid.lineTo(-0.46, 1.12); lid.lineTo(-0.78, 0.72); lid.lineTo(-0.78, 0);
  const box = new THREE.Mesh(new THREE.ExtrudeGeometry(lid, { depth: 4.1, bevelEnabled: false }).translate(0, 0, -2.05).rotateY(Math.PI / 2).translate(0, 0 + 0.02, 0), glass); box.userData.fx = true; box.renderOrder = 5; h.add(box);
  for (const [a, b] of [[-0.78, 0], [0.78, 0], [0.78, 0.72], [0.46, 1.12], [-0.46, 1.12], [-0.78, 0.72]]) q.add(K.gold, bx(4.16, 0.07, 0.07), '#f0c062', 0, 0 + 0.02 + b, 0 + a); for (const x of [-2.05, 0, 2.05]) for (const [a, b, c, d] of [[-0.78, 0, -0.78, 0.72], [0.78, 0, 0.78, 0.72], [0.78, 0.72, 0.46, 1.12], [-0.78, 0.72, -0.46, 1.12], [-0.46, 1.12, 0.46, 1.12]]) q.add(K.gold, bx(0.06, Math.hypot(c - a, d - b), 0.06), '#f0c062', 0 + x, 0 + 0.02 + (b + d) / 2, 0 + (a + c) / 2, [Math.atan2(c - a, d - b), 0, 0]);
  q.add(K.gem, sp(0.16, 7, 5), '#e01530', 0, 0 + 1.22, 0);
  bird(q, K, 3.0, -0.3, -0.85, 1.6, 0.95, '#8a6a52', '#e8d8bc', 1); bird(q, K, 2.75, -0.3, 0.75, -0.7, 1.05, '#17131c', '#241e2a', 0); bird(q, K, 1.4, 1.14, 0, -0.3, 0.85, '#fbfaff', '#ffffff', 2);
  q.pour(h); h.position.set(cx, cy0, cz); h.scale.setScalar(1.42); h.rotation.y = Math.PI / 2; g.add(h);
  // 薔薇
  const petal = ['#c40d1d', '#e01e30', '#fffaf4', '#ffffff', '#a30a18'], roses = [], put = (x, z, y, s) => roses.push([x, y, z, s, r() * 6, petal[Math.floor(r() * 5)], (r() - 0.5) * 0.7]);
  for (let i = 0; i < 150; i++) { const a = r() * TAU, d = 1 + r() * 0.35, x = cx + Math.cos(a) * d * 1.45, z = cz - Math.sin(a) * d * 3; put(x, z, cy0 - 0.34 - (d - 1) * 1.2, 0.8 + r() * 0.7); } for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; put(75.5 + Math.cos(a) * (1.62 + r() * 0.2), 27.5 + Math.sin(a) * (1.62 + r() * 0.2), 7.38, 0.7 + r() * 0.3); }
  for (let i = 0; i < 1400 && roses.length < 400; i++) { const x = mix(58, 84, r()), z = mix(16, 40, r()), d = near(x, z); if (d < 0.75 || d > 5.5 || r() > 1.4 / d) continue; put(x, z, land(x, z) - 0.04, 0.8 + r() * 0.9); } const rose = herd(ROSE(1), bloomy(paint({ roughness: 0.6, side: THREE.DoubleSide }, { glow: 'totalEmissiveRadiance += diffuseColor.rgb * .2;' }), 0.75), roses, 12); rose.children.forEach((c) => (c.castShadow = false)); g.add(rose);
  // 樅
  // 花の谷: 三色の花の野と、花をつけた木と、蝶
  { const petals = (n, R, wide = 1, cup = 1, lite = false) => { const list = []; for (let i = 0; i < n; i++) { const q = [[0, 0], [0.55, -0.34], [0.92, -0.25], [1.04, 0], [0.92, 0.25], [0.55, 0.34]], P = [], C = [], N = []; for (const k of lite ? [0, 3, 1, 0, 5, 3] : [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4]) { const [u, v] = q[k]; P.push(u * R / Math.sqrt(cup), 0.24 + u * u * R * 0.42 * cup - Math.abs(v) * R * 0.1, v * R * 0.95 * wide); const c = 0.62 + 0.55 * u; C.push(c, c, c); N.push(-u * 0.5, 1, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); list.push(g.rotateY(i / n * TAU)); } return list; };
    const P = mergeGeometries(petals(5, 0.26, 1.15)), daisy = mergeGeometries(petals(11, 0.29, 0.42, 0.6)), goblet = mergeGeometries(petals(6, 0.24, 1.2, 3.4)), tiny = mergeGeometries([[0, 0, 0], [0.19, -0.04, 0.07], [-0.08, -0.07, 0.18]].map(([x, y, z], i) => mergeGeometries(petals(5, 0.1, 1.4, 0.7, true)).rotateY(i * 2.1).translate(x, y, z))), leaves = mergeGeometries(petals(7, 0.42, 0.72, 0.7)).translate(0, -0.2, 0);
    const bud = new THREE.OctahedronGeometry(0.075).translate(0, 0.27, 0), stem = new THREE.CylinderGeometry(0.018, 0.025, 0.26, 3, 1, true).translate(0, 0.12, 0), kinds = [[], [], [], []], hearts = [], stems = [], greens = [];
    const HUE = [['#ffe9ee', '#ff86b4', '#e8152c'], ['#fffaf4', '#fffaf4', '#ffbe14'], ['#d8122a', '#ffbe14', '#8a5ad8'], ['#6a7cf0', '#9ab4ff', '#fffaf4']], platformGap = (x, z) => near(x, z) < 0.8 || (Math.abs(x - cx) < 2.3 && Math.abs(z - cz) < 4);
    const clump = (x0, z0, kind, hue, n, R, size) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, q = size * (1.25 - 0.6 * d / R) * (0.65 + r() * 0.8), ry = r() * 6, lean = (r() - 0.5) * 0.3 + (d / R) * 0.45; if (platformGap(x, z) || land(x, z) < 4.4) continue; const y = land(x, z) - 0.05 + (1 - d / R) * 0.14 * size; const rec = [x, y, z, q, ry, hue, lean]; kinds[kind].push(rec); if (kind < 3) hearts.push([x, y, z, q * (kind === 1 ? 1.5 : 1), ry, hue === '#ffbe14' ? '#8a3a10' : '#ffd030', lean]); stems.push([x, y, z, q, ry, '#3f7a24', lean]); if (i % 3 === 0) greens.push([x, y - 0.02, z, q * (0.8 + r() * 0.5), r() * 6, r() < 0.5 ? '#2f6a26' : '#4a8c2c', 0]); } };
    for (let k = 0; k < 66; k++) { const x0 = mix(61, 87, r()), z0 = mix(10, 46, r()), kind = Math.floor(r() * 4), hue = HUE[kind][Math.floor(r() * 3)], big = r(); clump(x0, z0, kind, hue, 7 + Math.floor(big * 14), 0.5 + big * 0.9, 0.85 + big * 0.55); }
    [[67.4, 29], [66.6, 33.5], [68.6, 37], [72, 36.2], [75.8, 37.4], [79.6, 35.6], [82.6, 32.4], [83.6, 28], [70.4, 40], [78, 40.4], [83, 37.5], [66, 24], [72.6, 19], [85.6, 22], [68.2, 20.4], [64.4, 30]].forEach(([x, z], i) => { const kind = i % 4; clump(x, z, kind, HUE[kind][i % 3], 20, 1.25, 1.35); });
    // 雪どけの斜面。白と赤の小花が雪を割って咲き、花の谷へ続く
    for (let k = 0; k < 30; k++) { const x0 = mix(46, 61, r()), z0 = mix(20, 44, r()); clump(x0, z0, k % 3 === 0 ? 3 : 0, ['#fffaf4', '#e8152c', '#fffaf4', '#8a5ad8'][k % 4], 6 + Math.floor(r() * 9), 0.45 + r() * 0.5, 0.65); }
    const m = bloomy(paint({ roughness: 0.6, side: THREE.DoubleSide }, { glow: 'totalEmissiveRadiance += diffuseColor.rgb * .14;' }), 0.6);
    for (const [x, z, k, c] of [[68.4, 16.4, 1.1, '#ffd8e6'], [80.6, 16.6, 1.5, '#fffaf4'], [88.5, 19, 1.3, '#ff9cc0'], [63.6, 17.4, 1, '#ff9cc0'], [88, 39, 1.2, '#fffaf4'], [66, 37.6, 0.8, '#ffd8e6'], [78, 40.6, 0.75, '#ff9cc0'], [86, 14, 1.5, '#ffd8e6'], [72, 11, 1.3, '#ff9cc0']]) { const y = land(x, z) - 0.2; p.push(K.bark, dye(limb([[x, y, z], [x + 0.3 * k, y + 1.3 * k, z - 0.2], [x - 0.1, y + 2.6 * k, z + 0.1]], 0.3 * k, 0.14 * k, 10, 8, 0.15, 2), '#7a4a3a'));
      for (let j = 0; j < 90; j++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), R = (j < 14 ? 0.8 : 1.5) * k, X = x + Math.sin(b) * Math.cos(a) * R, Y = y + 2.9 * k + Math.cos(b) * R * 0.75, Z = z + Math.sin(b) * Math.sin(a) * R;
        if (j < 26) p.add(K.matte, round(new THREE.IcosahedronGeometry((j < 14 ? 0.68 : 0.34) * k, 0)), j < 14 ? '#3f8a34' : j % 3 ? c : '#6ab83c', X, Y, Z, [r(), r(), r()]);
        if (j >= 14 && j % 2 && Y > y + 2.4 * k) { kinds[0].push([X, Y, Z, (1.3 + r() * 0.7) * k, r() * 6, c, (r() - 0.5) * 1.4]); if (j % 3 === 0) hearts.push([X, Y, Z, 1.2 * k, 0, '#ffd030', 0]); } } }
    for (const [geo, list] of [[P, kinds[0]], [daisy, kinds[1]], [goblet, kinds[2]], [tiny, kinds[3]], [leaves, greens], [bud, hearts], [stem, stems]]) { const n = geo.attributes.position.count; if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const f = herd(geo, m, list, 20); f.children.forEach((c) => { c.castShadow = false; c.computeBoundingSphere(); c.frustumCulled = true; }); group.add(f); }
    // 草の茂み
    { const blades = mergeGeometries(Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, d = 0.05 + (i % 3) * 0.07, h = 0.42 + (i % 4) * 0.13, g = new THREE.BufferGeometry(), c = Math.cos(a), s = Math.sin(a); g.setAttribute('position', new THREE.Float32BufferAttribute([c * d - s * 0.045, 0, s * d + c * 0.045, c * d + s * 0.045, 0, s * d - c * 0.045, c * (d + h * 0.45), h, s * (d + h * 0.45)], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 1.25, 1.25, 1.1], 3)); return g; })), tufts = [];
      for (let k = 0; k < 150; k++) { const x0 = mix(61, 86, r()), z0 = mix(12, 44, r()); for (let i = 0; i < 4; i++) { const x = x0 + (r() - 0.5) * 2.4, z = z0 + (r() - 0.5) * 2.4; if (near(x, z) < 0.8 || Math.abs(z - 34 - 2.2 * Math.sin(x * 0.3)) < 1.2) continue; tufts.push([x, land(x, z) - 0.05, z, 0.7 + r() * 0.8, r() * 6, ['#5fa332', '#7fb83c', '#3f8434'][k % 3]]); } }
      const f = herd(blades, paint({ roughness: 0.8, side: THREE.DoubleSide }, { glow: 'totalEmissiveRadiance += diffuseColor.rgb * .1;' }), tufts, 12); f.children.forEach((c) => { c.castShadow = false; c.computeBoundingSphere(); c.frustumCulled = true; }); group.add(f); }
    // 蝶。花の上を弧を描いて舞う
    const wing = new THREE.CircleGeometry(0.16, 8).scale(1, 0.75, 1).translate(0.16, 0, 0).rotateX(-Math.PI / 2), N = 26, B = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), N * 2), seat = [];
    for (let i = 0; i < N; i++) { const x = mix(64, 82, r()), z = mix(17, 36, r()); seat.push([x, land(x, z) + 0.8 + r() * 1.4, z, r() * 6]); const c = col(['#fffaf4', '#ffbe14', '#e8152c', '#7ab0ff'][i % 4], 1.15); B.setColorAt(i * 2, c); B.setColorAt(i * 2 + 1, c); }
    B.userData.fx = true; B.frustumCulled = false; group.add(B); const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new V3(), One = new V3(1, 1, 1);
    anim.push((t) => { seat.forEach(([x, y, z, o], i) => { const a = t * 0.6 + o; V.set(x + Math.sin(a) * 1.4, y + Math.sin(t * 2.3 + o) * 0.3, z + Math.sin(a * 2) * 0.8); const flap = Math.sin(t * 13 + o) * 0.9 + 0.2; for (let e = 0; e < 2; e++) { E.set(0, e * Math.PI - a * 0.5, flap, 'YXZ'); M4.compose(V, Q.setFromEuler(E), One); B.setMatrixAt(i * 2 + e, M4); } }); B.instanceMatrix.needsUpdate = true; }); }
  // 毒りんごの果樹園: ねじれた黒い木に、灯る赤い実と白い花
  { const lamps = [], taken = []; for (let i = 0; i < 900 && taken.length < 26; i++) { const x = mix(36, 61, r()), z = mix(-6, 15, r()), h = land(x, z); if (near(x, z) < 4.5 || h < 4.4 || taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < 4.4)) continue; taken.push([x, z]); const tall = taken.length % 3 === 0, k = (tall ? 1.8 : 0.9) + r() * 0.5, leaf = ['#4a1c5a', '#6a1030', '#2a2466'][taken.length % 3], y = h - 0.4, turn = r() * 6;
      p.push(K.bark, dye(limb([[x, y, z], [x + 0.5 * k, y + 1.1 * k, z], [x - 0.3 * k, y + 2.1 * k, z + 0.2], [x, y + 3 * k, z]], 0.34 * k, 0.1 * k, 14, 8, 0.2, 3), '#22141e'));
      for (let j = 0; j < 5; j++) { const a = turn + j * 1.26, e = [x + Math.cos(a) * 1.7 * k, y + (2.9 + r() * 1.1) * k, z + Math.sin(a) * 1.7 * k]; p.push(K.bark, dye(limb([[x, y + 2.3 * k, z], [(x + e[0]) / 2, e[1] + 0.3 * k, (z + e[2]) / 2], e], 0.13 * k, 0.03, 8, 5, 0.1), '#22141e'));
        p.add(K.glow, sp(0.24 * k, 10, 8), col('#ff1a30', 1.25), e[0], e[1] - 0.36 * k, e[2]); p.add(K.matte, cy(0.02, 0.02, 0.2, 4), '#160c10', e[0], e[1] - 0.1 * k, e[2]); for (let m = 0; m < 7; m++) p.add(K.matte, new THREE.OctahedronGeometry(0.22 * k), m % 3 ? leaf : '#f4ecff', e[0] + (r() - 0.5), e[1] + (r() - 0.3) * 0.5, e[2] + (r() - 0.5), [r(), r(), r()]);
        if (j % 2 === 0) lamps.push([e[0], e[1] - 0.36 * k, e[2], 1.8 * k, '#ff2a40', 0.34]); } }
    g.add(halos(lamps), motes(90, [37, 60, 8, 14, -5, 16], '#c878ff', '#ff5a78', 120, 33)); }
  const firs = [[], [], []], TOP = [5.6, 3.9, 4.6]; let count = 0; for (let i = 0; i < 2600 && count < 248; i++) { const x = mix(-30, 88, r()), z = mix(-20, 62, r()), d = near(x, z), h = land(x, z); if (d < 3.4 || d > 24 || h < 4.4 || (x > 24 && x < 47 && z > 22) || (x > 6 && x < 27 && z > 18 && z < 44) || (x > 34 && x < 62 && z < 16) || (x > 45 && x < 61 && z > 8 && z < 36) || (x > 60 && z > 8 && z < 46 && r() < 0.8)) continue; const q0 = r(), kind = q0 < 0.42 ? 0 : q0 < 0.82 ? 1 : 2, s = 0.6 + r() * r() * 1.1 + r() * 0.3; let low = 99; for (const q of L.path) { const t = Math.min(x - q[0], z - q[2]), e = Math.abs(x - q[0] - z + q[2]); if (t > 0 && e < 3.4) low = Math.min(low, q[1] + 0.98 * t - 0.6); } if (h + TOP[kind] * s > low) continue; count++; firs[kind].push([x, h - 0.2, z, s, r() * 6, null, (r() - 0.5) * (kind === 2 ? 0.34 : 0.13)]); } const mat = firMat(); [TALL, HEAVY, DEAD].forEach((make, i) => { const geo = make(); for (const close of [true, false]) { const h = herd(geo, mat, firs[i].filter((q) => (near(q[0], q[2]) < 9) === close), 19); h.children.forEach((c) => (c.castShadow = close)); group.add(h); } }); // 道から遠い樅は影を落とさない
  for (let i = 0; i < 40; i++) { const x = mix(57, 84, r()), z = mix(12, 40, r()), d = near(x, z); if (d > 1.8 && d < 9) mossy(p, K, r, x, land(x, z) - 0.15, z, 0.3 + r() * r() * 0.8); }
  g.add(shafts([[64, 6, 14, 2.4, 22, 0.55], [69, 6, 12, 1.5, 22, 0.53], [73, 6, 11, 2.8, 22, 0.55], [79, 6, 13, 1.8, 22, 0.56]], '#ffd9a8', 0.42), mist(76, 4.4, 40, 34, 16, '#eef8ff', 0.35), halos([[cx - 0.6, cy0 + 0.4, cz - 0.6, 8, '#ffd79a', 0.22], [cx + 0.9, cy0 + 1.7, cz + 1.8, 1.1, '#ffffff', 0.6], [cx + 0.9, cy0 + 1.3, cz - 2.4, 0.8, '#fff0c8', 0.6]]), shafts([[cx, cy0 - 5, cz, 3.4, 17, 0.45]], '#ffe2b0', 0.55), motes(60, [cx - 2, cx + 2, cy0, cy0 + 4, cz - 3.5, cz + 3.5], '#ffe6b0', '#ffffff', 90, 41));
});

// ---- 床と曲面 ----
// 雪の原の絵: 六つ折りの霜の花と、ゴールへ散るりんごの花
const FROST = `
vec2 q = vL.xz - vec2(65., 27.5); float R = length(q), s = abs(fract(atan(q.y, q.x) / 1.0472 + .5) - .5) * 1.0472; vec2 v = R * vec2(cos(s), sin(s)); float f = smoothstep(.08, .03, v.y) * smoothstep(4., 3.8, v.x);
for (int i = 1; i < 6; i++) { float k = float(i) * .68, al = (v.x - k) * .5 + v.y * .866, d = abs((v.x - k) * .866 - v.y * .5); f = max(f, smoothstep(.065, .02, d) * step(0., al) * smoothstep((4.1 - k) * .42, (4.1 - k) * .42 - .1, al)); }
f = max(f, smoothstep(.06, .02, abs(v.x * .866 + v.y * .5 - 1.05))); f = max(f, smoothstep(.06, .02, abs(R - 4.3)));
diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(.5, .66, .98), smoothstep(4.34, 4.26, R) * (.45 + .4 * smoothstep(4.3, .5, R))), vec3(.98, .99, 1.), f);
vec2 c = vL.xz * 1.5, j = floor(c), o = fract(c) - .5; float h = h13(vec3(j, 4.)), h2 = h13(vec3(j, 9.)); o -= (vec2(h, h2) - .5) * .5; float e = length(o), t = atan(o.y, o.x) + h * 6., m = .16 + .1 * abs(cos(t * 2.5)), w = abs(vL.z - 27.4 - 1.6 * sin((vL.x - 60.) * .62));
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1., .72, .2), mix(vec3(.93, .16, .26), vec3(1., .86, .88), smoothstep(.05, .22, e)), smoothstep(.03, .05, e)), step(.35, h2) * smoothstep(1.5, 1., w) * smoothstep(m, m - .04, e));`;
const W = { vertexColors: true };
// 磨いた黒石に宝石の筋。玉が近いと下から光る
const VEIN = 'vec3 q = vL * .75; float a = abs(fbm(q + vec3(0., 0., 2.)) - .5), b = abs(vn(q * 2.1 + 5.) - .5), m = smoothstep(.4, .62, vn(vL * .45 + 4.)), v = max(smoothstep(.009, .002, a) * (.45 + .55 * m), smoothstep(.011, .002, b) * .6 * m), t = vn(vL * .5 + 9.); vec3 hue = mix(mix(vec3(1., .1, .14), vec3(.3, .6, 1.), smoothstep(.36, .46, t)), vec3(1., .66, .18), smoothstep(.58, .68, t));';
// 割れ目の入った敷岩と、細い鉱脈。玉が近いと筋が光る
const veinStone = (side) => () => lit(phys({ ...(side ? { side: THREE.DoubleSide } : W), color: '#ffffff', roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.25 }), { k: 0.8, decl: 'uniform vec3 uBallL;',
  tint: `${VEIN} float n = fbm(vL * 1.9), fine = vn(vL * 13.); vec2 g = vL.xz * .9 + (vec2(vn(vL * 1.4), vn(vL * 1.4 + 7.)) - .5) * .8; float d1 = 9., d2 = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = floor(g) + vec2(x, y); vec2 o = c + vec2(h13(vec3(c, 1.)), h13(vec3(c, 2.))); float d = length(g - o); if (d < d1) { d2 = d1; d1 = d; id = h13(vec3(c, 5.)); } else if (d < d2) d2 = d; } float crack = smoothstep(.07, .015, d2 - d1); vec3 rock = mix(vec3(.055, .048, .075), vec3(.19, .155, .17), n) * (.7 + .6 * id) * (.85 + .3 * fine); rock *= 1. + .35 * smoothstep(.1, .03, d2 - d1) * (1. - crack); rock = mix(rock, vec3(.01, .008, .014), crack); diffuseColor.rgb = mix(rock, hue * .5, v);`,
  glow: `${VEIN} vec3 P = vL * 4.5; float p0 = vn(P); vec3 gr = vec3(vn(P + vec3(.3, 0., 0.)) - p0, 0., vn(P + vec3(0., 0., .3)) - p0); normal = normalize(normal - (viewMatrix * vec4(gr, 0.)).xyz * .9); float near = smoothstep(3.6, .3, distance(vL, uBallL)); totalEmissiveRadiance += hue * (v * (.2 + 2.2 * near) + near * near * .04);` });
const floors = {
  main: () => lit(phys({ ...W, map: marble(), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }), { decl: HALL, glow: 'vec3 I = normalize(vL - uCamL); vec2 j = vec2(vn(vL * 5.) - .5, vn(vL * 5. + 17.) - .5) * .09 + vec2(vn(vL * 19.) - .5, vn(vL * 19. + 5.) - .5) * .045; vec3 R = normalize(vec3(I.x + j.x, -I.y, I.z + j.y)); totalEmissiveRadiance += hall(vL + R * .02, R) * (.22 + .38 * pow(max(0., 1. - abs(I.y)), 3.)) * (.55 + .7 * vn(vL * .8));' }),
  wall: () => lit(phys({ ...W, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08 }), { tint: 'vec2 q = abs(fract(vL.xz) - .5); float e = max(q.x, q.y), n = fbm(vL * 3.1), v = abs(fbm(vL * 1.6 + 5.) - .5); vec3 c = mix(vec3(.025, .024, .04), vec3(.11, .1, .15), n); c += vec3(.16, .16, .2) * smoothstep(.03, 0., v); c = mix(c, vec3(.42, .27, .09) * (.6 + n), smoothstep(.015, 0., abs(e - .39))); diffuseColor.rgb = mix(c, vec3(.004), smoothstep(.47, .49, e));' }),
  lawn: () => lit(phys({ ...W, map: moss(), roughness: 0.95 })), table: () => lit(phys({ ...W, map: planks('#a9826a', '#7d5a4c', '#2a1a1c'), roughness: 0.7 })), nest: veinStone(),
  snow: () => lit(phys({ ...W, map: drift(), roughness: 0.75 }), { tint: FROST, glow: 'float s = h13(floor(vL * 22.)); totalEmissiveRadiance += vec3(1., .9, .86) * step(.996, s) * (.5 + .5 * sin(uT * 3. + s * 900.)) * 1.8;' }),
  cloth: () => lit(phys({ ...W, map: rosette(), roughness: 0.62, clearcoat: 0.25 }), { tint: 'float s = smoothstep(.4, .66, fbm(vec3(vL.xz * .55, 3.))); diffuseColor.rgb *= mix(vec3(.68, .78, .95), vec3(1.2, 1.1, .82), s);' }), root: () => lit(phys({ ...W, map: bark(), roughness: 0.85, side: THREE.DoubleSide })), thatch: () => lit(phys({ ...W, map: thatch(), roughness: 0.9, side: THREE.DoubleSide })),
  silver: () => lit(phys({ ...W, color: '#66769a', metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide }), { k: 0.5, tint: 'float cl = fbm(vec3(vL.xz * 1.1, vL.y * 1.7 + uT * .08)); diffuseColor.rgb *= .45 + 1.15 * cl; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .075, .06), smoothstep(.56, .74, fbm(vL * 2.3 + 11.)) * .75); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .012, .02), step(.8, vn(vL * 13.)) * step(.5, fbm(vL * 1.3 + 3.)) * .7);', glow: 'vec3 P = vec3(vL.xz * 2.2, uT * 1.3 + vL.y * 2.); float a = vn(P), b = vn(P + vec3(.4, 0., 0.)), c = vn(P + vec3(0., .4, 0.)); normal = normalize(normal - (viewMatrix * vec4(b - a, 0., c - a, 0.)).xyz * .5); float w = vn(vec3(vL.x * .8 + vL.z * 1.9, (vL.x - vL.z) * .22, vL.y + uT * .25)); totalEmissiveRadiance += vec3(.42, .54, .8) * pow(smoothstep(.45, .95, w), 2.) * .34;' }),
  petal: veinStone(),
  geode: () => lit(phys({ ...W, roughness: 0.92, sheen: 0.8, sheenColor: new THREE.Color('#b8a8ff'), sheenRoughness: 0.4, side: THREE.DoubleSide }), { k: 0.9,
    tint: `vec2 q = vL.xz - vec2(32.4, 32.5); float R = length(q), t = atan(q.x, q.y); float k = R * 1.7 + .12 * sin(t * 5.) + .05 * sin(t * 23.), i = floor(k), f = fract(k); vec3 c = mod(i, 4.) == 0. ? vec3(.72, .66, .56) : mod(i, 4.) == 1. ? vec3(.07, .1, .28) : mod(i, 4.) == 2. ? vec3(.34, .025, .05) : vec3(.1, .2, .34); c = mix(c, vec3(.75, .48, .14), smoothstep(.09, .05, abs(f - .5)) * step(mod(i, 4.), .5)); float dia = abs(fract(t * 6.685) - .5) + abs(f - .5); c = mix(c, vec3(.78, .6, .3), smoothstep(.03, 0., abs(dia - .36)) * step(1.5, mod(i, 4.)) * step(mod(i, 4.), 2.5)); float wp = sin(t * 190.), wf = sin(R * 52.), over = step(0., wp * wf); float thread = mix(.66 + .34 * abs(wp), .66 + .34 * abs(wf), over) * (.88 + .24 * over); float slub = vn(vec3(t * 40., R * 3., 1.)); diffuseColor.rgb = c * thread * (.8 + .4 * slub) * (1. - .45 * smoothstep(.07, 0., min(f, 1. - f)));`,
    glow: `vec2 q = vL.xz - vec2(32.4, 32.5); float R = length(q), t = atan(q.x, q.y), w = t * 11. + sin(R * 1.7 + t * 3.) * 2.2, amp = smoothstep(.7, 2., R) * (.3 + .5 * vn(vec3(t * 3., R * .7, 2.))); vec2 tg = vec2(q.y, -q.x) / max(R, .01); float s = cos(w) * amp + cos(t * 27. - R * 2.) * amp * .45, sr = cos(R * 4.3 + sin(t * 7.) * 1.5) * .22; vec3 g = vec3(tg.x * s + q.x / max(R, .01) * sr, 0., tg.y * s + q.y / max(R, .01) * sr); normal = normalize(normal - (viewMatrix * vec4(g, 0.)).xyz); totalEmissiveRadiance += diffuseColor.rgb * (.07 + .07 * sin(w));` }),
  peel: () => lit(phys({ ...W, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }), { tint: `vec2 q = vL.xz - vec2(52.2, 19.8); float R = length(q), t = atan(q.x, q.y); float e = 1. - clamp(diffuseColor.g / .75, 0., 1.);
float n = fbm(vL * 2.6), fib = vn(vec3(t * 46. + vn(vL * 2.) * 2.5, R * 1.3, vL.y)), cell = vn(vL * 11.);
vec3 flesh = mix(vec3(.98, .8, .44), vec3(1., .93, .7), smoothstep(.3, .7, n)); flesh = mix(flesh, vec3(.78, .72, .3), smoothstep(.56, .75, fbm(vL * 1.1 + 4.)) * .45); flesh *= .86 + .2 * smoothstep(.3, .7, fib) + .14 * cell;
flesh = mix(flesh, vec3(1., .98, .86), smoothstep(.66, .86, cell) * .6);
flesh = mix(flesh, vec3(.5, .26, .06), smoothstep(.04, .3, e + (vn(vL * 4.) - .5) * .28) * .8);
vec3 skin = mix(vec3(.3, .004, .015), vec3(.75, .02, .03), smoothstep(.25, .7, fbm(vL * vec3(3., 1., 3.)))); skin = mix(skin, vec3(.95, .55, .1), smoothstep(.6, .85, fbm(vL * 1.7 + 8.)) * .6);
{ vec3 c = floor(vL * 9.), h = fract(vL * 9.) - .5; skin = mix(skin, vec3(1., .82, .5), step(.6, h13(c)) * smoothstep(.34, .14, length(h.xz))); }
diffuseColor.rgb = mix(flesh, skin, smoothstep(.62, .76, e + (vn(vL * 6.) - .5) * .08));`, glow: 'vec3 P = vL * 7.; float p0 = vn(P); vec3 gr = vec3(vn(P + vec3(.4, 0., 0.)) - p0, 0., vn(P + vec3(0., 0., .4)) - p0); normal = normalize(normal - (viewMatrix * vec4(gr, 0.)).xyz * .45); totalEmissiveRadiance += diffuseColor.rgb * .04;' }),
};
const sides = {
  main: () => lit(phys({ ...W, map: castle(false), emissiveMap: castle(true), emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.9, side: THREE.DoubleSide })),
  wall: () => lit(phys({ roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide }), { tint: 'float y = fract(vL.y * 1.6), n = fbm(vL * 3.); vec3 c = mix(vec3(.02, .022, .045), vec3(.09, .085, .14), n) * (.6 + .8 * smoothstep(.1, .35, y) * smoothstep(1., .8, y)); diffuseColor.rgb = mix(c, vec3(.4, .26, .09), smoothstep(.04, .0, abs(y - .12)));' }),
  peel: () => lit(phys({ color: '#b20d1c', roughness: 0.16, clearcoat: 1, side: THREE.DoubleSide }), { tint: 'float n = fbm(vL * vec3(3.5, 1.2, 3.5)); diffuseColor.rgb = mix(diffuseColor.rgb * (.55 + .9 * n), vec3(.9, .42, .06), smoothstep(.62, .82, fbm(vL * 1.6 + 8.)) * .65); vec3 c = floor(vL * 10.), h = fract(vL * 10.) - .5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .8, .45), step(.58, h13(c)) * smoothstep(.36, .14, length(h)));', glow: GLOSS }),
  nest: veinStone(true), petal: veinStone(true),
  wood: () => lit(phys({ color: '#5a3a36', roughness: 0.8, side: THREE.DoubleSide }), { tint: 'diffuseColor.rgb *= .55 + .7 * vn(vec3((vL.x + vL.z) * 2., vL.y * 11., (vL.x - vL.z) * 2.));' }),
  rock: () => lit(phys({ color: '#5a5266', roughness: 0.92, side: THREE.DoubleSide }), { tint: 'float n = fbm(vL * vec3(1.5, 2.6, 1.5)); diffuseColor.rgb *= .5 + .9 * n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, 1.), smoothstep(.56, .66, fbm(vec3(vL.x * 1.3, vL.y * 5., vL.z * 1.3))) * .8);' }),
};
const WOODEN = /root|thatch|quilt|table/;

// 根の橋の中心線（l-snowwhite.js の ROOT と同じ点）
const ROOT = [[-7, 25.4, 27], [-7.3, 25.05, 29], [-6, 24.5, 31.2], [-3.4, 23.9, 32.4], [-0.6, 23.3, 31.8], [1.8, 22.7, 30.1], [4.2, 22.05, 28.4], [6.6, 21.45, 27.1], [8.8, 21, 26.5]];
let Q = 0, seen = -9;
export default {
  ground: 0, dust: [-0.5, 0.05, '#f4f7ff'],
  floor: { main: ['#ffffff', '#ffffff'], wall: ['#ffffff', '#ffffff'], lawn: ['#ffffff', '#e4eadf'], table: ['#ffffff', '#ecdccf'], nest: ['#ffffff', '#d6d9ea'], petal: ['#ffffff', '#ffffff'], snow: ['#ffffff', '#ece4ee'], cloth: ['#ffffff', '#ffffff'] },
  rail: { color: '#d9a146', roughness: 0.25, metalness: 1 }, trim: null, foe: '#c40d1d', thick: 0.22,
  skirt: (w) => ({ main: Infinity, lawn: 2.2, nest: 3, cloth: 3, snow: 1.3, table: 0.9, petal: 0.5, wall: 1.1 }[w.cell.mat || 'main'] ?? 0.9),
  mat: (name) => (floors[name] || (name.startsWith('quilt') ? () => lit(phys({ ...W, map: quilt(+name.slice(5)), roughness: 0.85, sheen: 0.5, side: THREE.DoubleSide })) : floors.table))(),
  side: (name) => (sides[name] || (WOODEN.test(name) ? sides.wood : name === 'silver' ? floors.silver : name === 'geode' ? floors.geode : sides.rock))(),
  paint: (s, u, v) => ((s.skin || s.mat) === 'peel' ? (Math.abs(v - 0.5) > 0.42 ? '#b8101f' : '#fff1d2') : '#ffffff'),
  rails: (list) => railing(list),
  mover(m, kit) { const f = riders[m.skin] || riders[m.mat]; if (!f) return null; const o = new THREE.Group(), g = new THREE.Group(); o.add(g); f(m, stock(), g, kit.anim); kit.anim.push(() => g.position.set(m.px, m.py, m.pz)); return o; },
  goal(G) {
    const o = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.05, 8, 60), stock().glow); ring.geometry = dye(ring.geometry, col('#ffc766', 1.6)); ring.rotation.x = Math.PI / 2; ring.position.set(x, G.h + 0.05, z); ring.userData.fx = true; o.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.3, 7, 48, 1, true).translate(x, G.h + 3.5, z), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT }, vertexShader: 'varying vec2 u; varying float e; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); e = abs(dot(normalize(normalMatrix * normal), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uT; varying vec2 u; varying float e; void main(){ float k = 1. - u.y, r = .5 + .5 * sin(u.x * 75.4 + sin(u.x * 31.4) * 2. + uT * .4); gl_FragColor = vec4(vec3(1., .82, .5) * k * k * k * e * e * (.45 + .55 * r * r) * .7, 1.); }' })); beam.userData.fx = true; o.add(beam); // 着いたら差す朝の光の筋
    const rays = new THREE.Mesh(mergeGeometries([[-3.4, -1.5, 0.9], [-1, -3.6, 0.55], [1.8, -2.6, 1.2], [-4.6, 2, 0.6], [3.6, 1.4, 0.5]].map(([a, b, R]) => new THREE.CylinderGeometry(R * 0.5, R, 16, 16, 1, true).translate(0, 8, 0).rotateZ(0.42).translate(x + a, G.h - 0.5, z + b))), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uBloom: U.uBloom }, vertexShader: 'varying vec2 u; varying float e; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); e = abs(dot(normalize(normalMatrix * normal), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uBloom; varying vec2 u; varying float e; void main(){ float k = smoothstep(.2, 3.5, uBloom), f = (1. - u.y) * smoothstep(0., .12, u.y); gl_FragColor = vec4(vec3(1., .72, .38) * k * f * e * e * e * .34, 1.); }' })); rays.userData.fx = true; o.add(rays);
    return o;
  },
  sky(g, w, h) {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#0c1430'); l.addColorStop(0.42, '#5a5f94'); l.addColorStop(0.52, '#ffcaa0'); l.addColorStop(0.58, '#5a3340'); l.addColorStop(1, '#120a12'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const x = w * (0.08 + i * 0.16); g.fillStyle = i % 2 ? 'rgba(255,214,160,.95)' : 'rgba(214,230,255,.95)'; g.fillRect(x, h * 0.2, w * 0.05, h * 0.2); g.fillStyle = '#181428'; g.fillRect(x + w * 0.024, h * 0.2, w * 0.003, h * 0.2); g.fillRect(x, h * 0.29, w * 0.05, h * 0.007); }
  },
  build({ group, fixed, anim, lv }) {
    land = survey(lv); fixed.add(backdrop()); group.add(terrain()); const K = noCast(stock()), path = [];
    for (const c of lv.cells.values()) path.push([c.x + 0.5, c.h[0], c.z + 0.5]); for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 5) path.push(s.pts[i]);
    const L = { path, root: ROOT }; hallScene(K, group, anim); forestScene(K, group, anim, L); homeScene(K, group, anim); cliffScene(K, group, L); mineScene(K, group, anim); appleScene(K, group, anim); summitScene(K, group, anim, L);
  },
  mood(t, w, env) {
    const open = U.uBloom.value = w.done ? Math.max(0, U.uBloom.value) + env.dt : -1, dawn = ease(0, 3.5, open);
    const p = env.ball.position, q = zone(p.x, p.y, p.z); Q = w.t < seen || w.t - seen > 0.3 ? q : Q + (q - Q) * (1 - Math.exp(-env.dt * 3)); seen = w.t;
    const i = Math.min(4, Math.floor(Q)), k = Q - i, a = LIGHT[i], c = LIGHT[i + 1], n = (u) => mix(a[u], c[u], k), h = (o, u) => o.copy(a[u]).lerp(c[u], k), hh = (o, u, j) => o.copy(a[u][j]).lerp(c[u][j], k), nn = (u, j) => mix(a[u][j], c[u][j], k);
    h(env.sun.color, 'sun'); env.sun.intensity = n('sp'); env.sun.position.set(nn('at', 0), nn('at', 1), nn('at', 2)); h(env.fill.color, 'up'); h(env.fill.groundColor, 'dn'); env.fill.intensity = n('f'); h(env.rim.color, 'rim'); env.rim.intensity = n('rp');
    h(env.haze.color, 'fog'); env.haze.near = n('near') + 14; env.haze.far = n('far') + 18; env.scene.environmentIntensity = n('env'); env.bloom.strength = n('bloom'); U.uLamp.value = n('lamp');
    hh(BG.c0.value, 'sky', 0); hh(BG.c1.value, 'sky', 1); hh(BG.c2.value, 'sky', 2); hh(BG.tree.value, 'tree', 0); BG.treeK.value = nn('tree', 1); hh(BG.pk0.value, 'peak', 0); hh(BG.pk1.value, 'peak', 1); BG.peakK.value = nn('peak', 2); BG.star.value = n('star'); hh(BG.moon.value, 'moon', 0); BG.moonAt.value.set(nn('moon', 1), nn('moon', 2), nn('moon', 3)); BG.pan.value.set((p.x - p.z) * 0.012, p.y * 0.02); BG.asp.value = env.camera.aspect;
    env.ball.getWorldPosition(U.uBall.value); U.uBallL.value.copy(p); U.uAxis.value.set(0, 1, 0).applyQuaternion(env.ball.quaternion); env.ball.parent.worldToLocal(U.uCamL.value.copy(env.camera.position)); U.uT.value = t; U.uMagic.value = p.y > 29 ? ease(8.5, 3.4, Math.hypot(p.x - 5.5, p.z)) : 0;
    // 着いたら雪がやみ、朝の光が差す
    env.dust.material.opacity = 0.75 * (1 - ease(0, 2, open));
    env.sun.color.lerp(DAWN.sun, dawn); env.sun.intensity += 1.6 * dawn; env.sun.position.y -= 7 * dawn; env.fill.color.lerp(DAWN.up, dawn); env.haze.color.lerp(DAWN.fog, dawn); env.bloom.strength += 0.12 * dawn; BG.c1.value.lerp(DAWN.fog, dawn); BG.c2.value.lerp(DAWN.sun, dawn);
    // 鏡の間では引いて、鏡の全体を画面に入れる
    env.camera.fov = 30 + 11 * ease(27.5, 29.5, p.y) * ease(10, 6, Math.hypot(p.x - 5.5, p.z));
    // 縦長の画面では、ゴールの手前で右へ向けて棺を入れる（視点のずれは次の aim() で戻る）
    const view = env.camera.view; if (view) { const k = ease(0.9, 0.6, env.camera.aspect) * ease(13, 4, Math.hypot(p.x - 74, p.z - 27.5)); if (k > 0 || view.offsetX > 0) { view.offsetX = 0.28 * view.width * k; env.camera.updateProjectionMatrix(); } }
  },
};
