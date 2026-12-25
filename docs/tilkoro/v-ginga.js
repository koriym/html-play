// 銀河鉄道の夜の見た目。桔梗色の空、燐光の青緑、窓の橙。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, rng, canvasTex, tex, phys, box, cyl, shade } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const T = { value: 0 }, PX = { value: 400 }, BALL = { value: new THREE.Vector3(0, -99, 0) };
const mix = (a, b, k) => a + (b - a) * k, sat = (v) => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const k = sat((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const RIGHT = new THREE.Vector3(1, 0, -1).normalize(), FACE = new THREE.Vector3(1, 0.98, 1).normalize(), UP = FACE.clone().cross(RIGHT).normalize();
const FIRE = [42.6, 5.2, 41.2], CROSS = [30.9, 4.9, 45.3];

const NOISE = 'float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float pw(float a,float b){return pow(max(a,1e-4),b);}float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.2;}\n';
const LINE = 'float ln(float v,float w){float f=fwidth(v);return (1.-smoothstep(w-.6,w+.6,abs(fract(v-.5)-.5)/max(f,1e-5)))*(1.-smoothstep(.25,.7,f));}\n';

// 沈んで見える星の絵。端でつながる
let starTex = null;
const stars = () => (starTex ||= canvasTex(1024, (g, s) => {
  const r = rng(77); g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter';
  const wrap = (x, y, w, f) => { for (const a of [-s, 0, s]) for (const b of [-s, 0, s]) if (x + a > -w && x + a < s + w && y + b > -w && y + b < s + w) f(x + a, y + b); };
  for (let i = 0; i < 34; i++) { const x = r() * s, y = r() * s, w = 90 + r() * 190, c = ['60,110,255', '40,200,210', '140,90,255'][i % 3]; wrap(x, y, w, (p, q) => { const k = g.createRadialGradient(p, q, 0, p, q, w); k.addColorStop(0, `rgba(${c},.16)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(p - w, q - w, 2 * w, 2 * w); }); }
  for (let i = 0; i < 900; i++) { const x = r() * s, y = r() * s, w = 0.7 + r() ** 7 * 5, a = 0.35 + r() * 0.65; wrap(x, y, 14, (p, q) => { g.fillStyle = `rgba(${i % 6 ? '215,232,255' : '255,214,160'},${a})`; g.beginPath(); g.arc(p, q, w, 0, 7); g.fill(); if (w > 2.4) { g.fillStyle = 'rgba(170,215,255,.14)'; g.beginPath(); g.arc(p, q, w * 3.4, 0, 7); g.fill(); } }); }
}));
let dotTex = null;
const dot = () => (dotTex ||= canvasTex(64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.18, 'rgba(255,255,255,.85)'); q.addColorStop(0.45, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));

// 硝子の床。grid は 1 マスの光の線、contour は高さの線、grain は粒の輝き
function glass({ line = '#8ff0e0', lit = 1, star = '#ffffff', gain = 1, deep = 1.6, grid = 1, contour = 0, grain = 0, heat = 0, ...o }) {
  const m = phys({ color: '#fff', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.16, vertexColors: true, ...o });
  const U = { uT: T, uB: BALL, uS: { value: stars() }, uD: { value: deep }, uN: { value: lin(star).multiplyScalar(gain) }, uL: { value: lin(line).multiplyScalar(lit) }, uK: { value: new THREE.Vector4(grid, contour, grain, heat) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vW;varying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vW=(modelMatrix*vec4(position,1.)).xyz;vG=uv*4.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vW;varying vec2 vG;uniform float uT,uD;uniform vec3 uN,uL,uB;uniform vec4 uK;uniform sampler2D uS;\n' + LINE + NOISE).replace('#include <emissivemap_fragment>', `
      { vec3 v=normalize(cameraPosition-vW);vec2 k=v.xz/max(v.y,.25);vec3 a=vec3(0.);
        for(int i=0;i<3;i++){float f=float(i),d=uD*(.35+f*.8);a+=texture2D(uS,(vL.xz-k*d)*(.21-.035*f)+vec2(.37,.61)*f).rgb*(1.-.26*f);}
        float q=max(max(ln(vG.x,.5),ln(vG.y,.5))*uK.x,ln(vL.y/.18,.6)*uK.y);
        vec2 c=floor(vL.xz*20.);float g=pw(hh(c),26.)*uK.z*(.55+.45*sin(uT*2.6+hh(c+3.)*44.));
        float n=1.+1.6*smoothstep(2.4,.3,distance(vL,uB));
        vec3 sh=min(vec3(1.),vColor.rgb*2.2);totalEmissiveRadiance+=(a*uN+uL*q*.4*n+vec3(.8,.95,1.)*g)*sh;
        if(uK.w>0.){float e=fb(vL.xz*1.1+vec2(uT*.12,0.));totalEmissiveRadiance+=vec3(1.7,.16,.05)*pw(e,3.)*uK.w*vColor.r;} }`).replace('#include <opaque_fragment>', '\n#ifdef USE_COLOR\noutgoingLight+=vColor.rgb*pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),2.)*.75;\n#endif\noutgoingLight=min(outgoingLight,vec3(5.));\n#include <opaque_fragment>');
  };
  return m;
}

// 天の川の水。光る粒と筋が長さの向きに流れる。half は幅の半分、soft は縁の消え方
function water({ half = 2, soft = 0, body = 0.42, gain = 1, a = '#0b4fae', b = '#7ff5e2', speed = 1, seeds = 1, fine = 1.3, side = THREE.FrontSide } = {}) {
  const m = phys({ color: '#0a2c5a', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.14, transparent: true, side, depthWrite: soft === 0 });
  const U = { uT: T, uH: { value: half }, uF: { value: soft }, uO: { value: body }, uG: { value: gain }, uV: { value: speed }, uQ: { value: new THREE.Vector2(seeds, fine) }, uA: { value: lin(a) }, uC: { value: lin(b) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=uv*4.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;uniform float uT,uH,uF,uO,uG,uV;uniform vec2 uQ;uniform vec3 uA,uC;\n' + LINE + NOISE + `
      float seed(vec2 p,float v,float w){vec2 c=vec2(p.x*v-uT*w,p.y*4.6),i=floor(c),f=fract(c)-.5;f-=(vec2(hh(i+7.),hh(i+13.))-.5)*.6;return smoothstep(.26,0.,length(f*vec2(.5,1.)))*step(.7,hh(i));}\n`).replace('#include <emissivemap_fragment>', `
      { float u=vG.x,e=vG.y,t=uT*uV,z=abs(e)/uH;
        float w=fb(vec2(u*.32-t*.22,e*.7));float s1=fb(vec2(u*.42-t*.8+w*.6,e*2.6+w*3.));float st=smoothstep(.5,.8,s1);
        float g=(seed(vec2(u,e+w*1.4)*uQ.y,2.2,4.4*uV)+.8*seed(vec2(u+3.,e*1.5+w)*uQ.y,3.1,7.4*uV))*uQ.x;
        float ed=smoothstep(.72,1.,z),fade=uF>0.?1.-smoothstep(1.-uF,1.,z):1.;
        float rib=ln(u*.5-t*.6+.12*e*e,.5)*(uF>0.?0.:.5);
        totalEmissiveRadiance+=(mix(uA,uC,st*.85)*(.16+.75*st)+uC*(rib*.35+ed*.25*(1.-step(.001,uF)))+vec3(.85,1.,1.)*g*1.3)*uG*fade;
        diffuseColor.a=clamp(uO+.35*st+g*.7+ed*.3*(1.-step(.001,uF)),0.,1.)*fade; }`);
  };
  return m;
}

const place = (g, x, y, z, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) => { const e = new THREE.Object3D(); e.position.set(x, y, z); e.rotation.set(rx, ry, rz, 'YXZ'); if (Array.isArray(s)) e.scale.set(...s); else e.scale.setScalar(s); e.updateMatrix(); return g.applyMatrix4(e.matrix); };
const tint = (g, c, k = 1) => { const q = lin(c).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (a, b, h, n = 16, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open), S = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.6)), R = (r, t, n = 48, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, n, a);
// 色つきの形を 1 つにまとめる
class Pile {
  constructor() { this.g = []; }
  add(g, c, x = 0, y = 0, z = 0, o = {}) { this.g.push(tint(place(g, x, y, z, o), Array.isArray(c) ? c[0] : c, Array.isArray(c) ? c[1] : 1)); return this; }
  mesh(m, solid = true) { const r = new THREE.Mesh(mergeGeometries(this.g), m); if (solid) shade(r); else r.userData.fx = !!m.transparent; return r; }
}
const lamp = () => new THREE.MeshBasicMaterial({ vertexColors: true });
const paintBox = (o) => phys({ vertexColors: true, roughness: 0.55, clearcoat: 0.4, ...o });
const add = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
// カメラに向く板。カメラの向きは変わらないので、置いたままでよい
const board = (w, h, x, y, z) => { const g = new THREE.PlaneGeometry(w, h), m = new THREE.Matrix4().makeBasis(RIGHT, UP, FACE); m.setPosition(x, y, z); return g.applyMatrix4(m); };
const flame = (frag, o = {}) => new THREE.ShaderMaterial(add({ side: THREE.DoubleSide, uniforms: { t: T, ...(o.uniforms || {}) }, vertexShader: 'varying vec2 p;varying vec3 n,v;void main(){p=uv*2.-1.;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 p;varying vec3 n,v;uniform float t;' + (o.head || '') + '\n' + NOISE + 'void main(){' + frag + '}' }));
const fx = (m, order = 0) => { m.userData.fx = true; m.renderOrder = order; return m; };
// 昇っては消える粒。gen は [x, y, z, 速さ, 大きさ, 色]
function motes(n, gen, dir, gain = 1) {
  const p = [], a = [], c = [], q = new THREE.Color(); for (let i = 0; i < n; i++) { const [x, y, z, v, s, k] = gen(i); p.push(x, y, z); a.push(Math.sin(i * 91.7) * 0.5 + 0.5, v, s); q.set(k); c.push(q.r * gain, q.g * gain, q.b * gain); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.ShaderMaterial(add({ uniforms: { t: T, px: PX, d: { value: new THREE.Vector3(...dir) }, map: { value: dot() } },
    vertexShader: 'attribute vec3 a,c;uniform float t,px;uniform vec3 d;varying vec4 k;void main(){float f=fract(a.x+t*a.y);vec3 q=position+d*f+vec3(sin(t*1.3+a.x*40.),0.,cos(t*1.1+a.x*60.))*.18;k=vec4(c,smoothstep(0.,.12,f)*smoothstep(1.,.55,f));vec4 e=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*e;gl_PointSize=a.z*px*3.7/-e.z;}',
    fragmentShader: 'uniform sampler2D map;varying vec4 k;void main(){gl_FragColor=vec4(k.rgb*texture2D(map,gl_PointCoord).a*max(k.a,0.),1.);}' }));
  const o = fx(new THREE.Points(g, m), 3); o.frustumCulled = false; return o;
}
const swarm = (geo, m, n, solid = true) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; if (solid) { o.castShadow = o.receiveShadow = true; } return o; };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
const setAt = (o, i, x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => { Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')); o.setMatrixAt(i, M.compose(P3.set(x, y, z), Q, Array.isArray(s) ? S3.set(...s) : S3.setScalar(s))); };

// 道の縁に沿う光の管
function edges(s, color, k, r = 0.045) {
  const p = new Pile(); for (const v of [0, 1]) { const q = []; for (let i = 0; i <= 60; i++) { const [x, y, z] = s.at(i / 60, v); q.push(new THREE.Vector3(x, y + 0.02, z)); } p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 150, r, 6), [typeof color === 'string' ? color : '#fff', k]);
    if (typeof color !== 'string') { const g = p.g.at(-1), c = g.attributes.color, w = new THREE.Color(); for (let n = 0; n < c.count; n++) { w.set(color(Math.floor(n / 7) / 150)).multiplyScalar(k); c.setXYZ(n, w.r, w.g, w.b); } } }
  return p.mesh(lamp(), false);
}
const ramp = (stops) => { const q = new THREE.Color(), e = new THREE.Color(); return (u) => { let i = 0; while (i < stops.length - 2 && u > stops[i + 1][0]) i++; const [a, c] = stops[i], [b, d] = stops[i + 1]; return '#' + q.set(c).lerp(e.set(d), sat((u - a) / (b - a))).getHexString(); }; };
const emberTone = ramp([[0, '#57c9c0'], [0.18, '#a04a78'], [0.4, '#ff4436'], [0.62, '#ff3a3a'], [0.82, '#7a6ae0'], [1, '#bfe4ff']]);
const emberBase = ramp([[0, '#2f7f86'], [0.2, '#5a2f5e'], [0.4, '#7a2030'], [0.62, '#6a1c34'], [0.82, '#4a4aa0'], [1, '#8fb4ee']]);

// 三角標。骨組みの塔に灯がともる
function marker(c, k) {
  const p = new Pile(), w = 0.4, h = 1.5, leg = [0, 1, 2].map((i) => [Math.cos(i * 2.094 + 0.5) * w, Math.sin(i * 2.094 + 0.5) * w]);
  const bar = (a, b, r) => { const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), g = C(r, r, d.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const q = u.add(v).multiplyScalar(0.5); p.add(g, [c, k], q.x, q.y, q.z); };
  leg.forEach(([x, z], i) => { const [a, b] = leg[(i + 1) % 3]; bar([x, 0, z], [0, h, 0], 0.02); for (const f of [0.3, 0.62]) bar([x * (1 - f), h * f, z * (1 - f)], [a * (1 - f), h * f, b * (1 - f)], 0.011); });
  p.add(S(0.085, 10), [c, k * 2.4], 0, h + 0.04, 0); return mergeGeometries(p.g);
}

function town(k) {
  const { group, anim, put, spots, r } = k, solid = new Pile(), lit = new Pile(), pool = new Pile();
  // 川をはさむ丘の町。まわりは星へ落ちる
  const G = new THREE.PlaneGeometry(38, 34, 95, 85).rotateX(-Math.PI / 2).translate(1, 0, 16.5), a = G.attributes.position, col = new Float32Array(a.count * 3), q = new THREE.Color(), q2 = new THREE.Color();
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), wob = Math.sin(x * 0.9 + z * 0.4) * 0.9 + Math.sin(z * 1.3 - x * 0.5) * 0.7, d = Math.pow(((x - 1) / 13.2) ** 6 + ((z - 16.5) / 12.2) ** 6, 1 / 6) + wob * 0.03, pull = 1 - 0.8 * step(1, 1.5, d), bank = step(3.1, 2.1, Math.abs(z - 16.5));
    const back = step(-3, -11, x) * 1.3 + step(8.5, 2, z) * 0.9; a.setXYZ(i, 1 + (x - 1) * pull, -0.34 + back * (1 - bank) - bank * 0.9 - step(0.88, 1.1, d) * 2.6 - Math.max(0, d - 1.04) * 16 + Math.sin(x * 2.1) * Math.sin(z * 1.9) * 0.05, 16.5 + (z - 16.5) * pull);
    q.set('#1d4a63').lerp(q2.set('#2f7a6c'), 0.5 + 0.5 * Math.sin(x * 1.7 + z * 2.3)).lerp(q2.set('#7f7fae'), step(5.2, 3, Math.abs(x - 2.5)) * 0.7 * (1 - bank)).lerp(q2.set('#17264e'), bank).lerp(q2.set('#4a5ab8'), step(0.94, 1.1, d)).multiplyScalar(mix(1, 0.32, step(0.98, 1.4, d))); col.set([q.r, q.g, q.b], i * 3);
  }
  G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.computeVertexNormals(); const land = shade(new THREE.Mesh(G, phys({ vertexColors: true, roughness: 0.85 }))); land.castShadow = false; group.add(land);
  const wg = new THREE.PlaneGeometry(27, 4.8, 54, 4).rotateX(-Math.PI / 2).translate(1, -0.72, 16.5), wu = wg.attributes.uv; for (let i = 0; i < wu.count; i++) wu.setXY(i, wg.attributes.position.getX(i) / 4, (wg.attributes.position.getZ(i) - 16.5) / 4);
  const wm = new THREE.Mesh(wg, water({ half: 2.4, soft: 0.12, body: 0.86, gain: 0.55, a: '#0a3a96', b: '#4fd6ff', speed: 0.35, seeds: 0.6, fine: 1.9 })); fx(wm, 1); group.add(wm);

  const wall = ['#6f78b8', '#8a86c0', '#5d6cab', '#9a8fbe', '#7a80c8'], roofs = ['#2c3a7a', '#3a2f6e', '#24406f', '#453a80'];
  const gable = () => { const g = C(1, 1, 1, 3).toNonIndexed(); g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }; // 面ごとに陰影が分かれる三角柱
  const house = (x, z, w, d, h, side = 0) => {
    const y = -0.4 + (x < -3 ? step(-3, -11, x) * 1.3 : 0) + (z < 8.5 ? step(8.5, 2, z) * 0.9 : 0), c = wall[(r() * 5) | 0], rf = roofs[(r() * 4) | 0], along = w > d;
    solid.add(B(w, h, d), c, x, y + h / 2, z); solid.add(B(w + 0.1, 0.1, d + 0.1), '#c9c2e6', x, y + h * 0.98, z); solid.add(B(w + 0.12, 0.14, d + 0.12), '#3c4274', x, y + 0.06, z);
    solid.add(gable(), rf, x, y + h + (along ? d : w) * 0.21, z, along ? { rx: -Math.PI / 2, rz: -Math.PI / 2, s: [d * 0.72, w + 0.3, d * 0.42] } : { rx: -Math.PI / 2, s: [w * 0.72, d + 0.3, w * 0.42] });
    solid.add(B(0.24, 0.6, 0.24), '#4a4a86', x - w * 0.2, y + h + (along ? d : w) * 0.5, z - d * 0.2);
    const win = (px, py, pz, zf) => { const on = r() < 0.78, t = on ? [r() < 0.8 ? '#ffb055' : '#ffe0a0', 1.5 + r() * 1.3] : ['#26356e', 1]; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lit.add(zf ? B(0.13, 0.16, 0.03) : B(0.03, 0.16, 0.13), t, px + (zf ? i * 0.08 : 0), py + j * 0.1, pz + (zf ? 0 : i * 0.08)); solid.add(zf ? B(0.42, 0.05, 0.1) : B(0.1, 0.05, 0.42), '#d8d2f0', px, py - 0.24, pz); };
    for (let f = 0; f < Math.floor(h / 0.85); f++) { for (let n = 0; n < Math.floor(d / 0.7); n++) win(x + w / 2 + 0.01, y + 0.55 + f * 0.85, z - d / 2 + (n + 0.5) * d / Math.floor(d / 0.7), false); for (let n = 0; n < Math.floor(w / 0.7); n++) win(x - w / 2 + (n + 0.5) * w / Math.floor(w / 0.7), y + 0.55 + f * 0.85, z + d / 2 + 0.01, true); }
    if (side) pool.add(new THREE.PlaneGeometry(2.6, d + 1.2).rotateX(-Math.PI / 2), ['#ff9a3c', 0.42], x + side * (w / 2 + 0.9), side > 0 ? 0.03 : -0.3, z);
  };
  for (const [z, d, h] of [[20.4, 1.7, 1.7], [22.6, 2, 2.4], [25, 1.8, 1.8], [8.2, 1.7, 2]]) house(-1.7, z, 1.7, d, h, 1);
  for (const [x, z, w, d, h] of [[-4.6, 21.6, 1.8, 2.2, 3], [-4.8, 24.6, 2, 1.8, 2.4], [-7.6, 23, 2, 2.4, 3.2], [-4.9, 12.6, 1.8, 2, 3.2], [-5, 9.6, 2, 2, 2.6], [-7.8, 11, 2, 2.4, 3.6], [-8.2, 7.6, 2.2, 2, 2.6], [-1.6, 5.7, 2, 1.8, 2.8], [1.2, 6, 2, 1.7, 2.2], [3.9, 5.8, 2, 1.8, 2.9], [6.7, 6.4, 1.9, 1.7, 2.1], [-4.8, 5.4, 2.2, 1.8, 3.2], [9.4, 7.2, 1.8, 1.8, 1.9]]) house(x, z, w, d, h);
  for (const [x, z, w, d, h] of [[8, 9.9, 1.6, 1.8, 1.25], [8.3, 12.3, 1.7, 1.7, 1], [8.2, 20.4, 1.7, 1.8, 1.1], [8.4, 23, 1.7, 1.9, 1.2], [11, 21.6, 1.8, 2, 1], [11.2, 10.8, 1.8, 2.1, 1.1]]) house(x, z, w, d, h);

  // 時計屋。硝子窓の奥で星座早見がまわる
  solid.add(B(2, 3, 2.9), '#5a5aa8', -2, 1.1, 11.5).add(gable(), '#2b2f74', -2, 3.05, 11.5, { rx: -Math.PI / 2, s: [1.22, 3.3, 1] }).add(B(0.16, 0.16, 2.9), '#e0b25a', -0.98, 1.42, 11.5).add(B(0.14, 0.12, 2.5), '#e0b25a', -0.96, 0.14, 11.5);
  lit.add(B(0.05, 1.02, 2.2), ['#ffa446', 1.7], -0.98, 0.78, 11.5); for (const z of [10.75, 11.5, 12.25]) solid.add(B(0.1, 1.05, 0.06), '#e0b25a', -0.95, 0.78, z);
  const face = canvasTex(256, (g) => { g.fillStyle = '#0c1440'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill(); g.strokeStyle = '#c98a2e'; g.lineWidth = 9; g.stroke(); g.fillStyle = '#28306e'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-4, -104, 8, i % 3 ? 14 : 27); g.restore(); } });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshBasicMaterial({ map: face, color: lin('#fff').multiplyScalar(1.15) })); clock.rotation.y = Math.PI / 2; put(clock, -0.97, 2.12, 11.5);
  const ring = shade(new THREE.Mesh(R(0.64, 0.06), k.brass)); ring.rotation.y = Math.PI / 2; put(ring, -0.97, 2.12, 11.5);
  for (const [len, w, sp] of [[0.36, 0.05, 1 / 60], [0.5, 0.035, 0.2]]) { const h = new THREE.Group(), n = box(0.02, len, w, phys({ color: '#1b2050' })); n.position.y = len / 2 - 0.05; h.add(n); put(h, -0.94, 2.12, 11.5); anim.push((t) => { h.rotation.x = -t * sp - 2; }); }
  const chart = new THREE.Mesh(new THREE.CircleGeometry(0.44, 36), new THREE.MeshBasicMaterial({ color: '#cfe6ff', map: canvasTex(256, (g) => { const r2 = rng(5); g.fillStyle = '#0a1a5c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(150,220,255,.7)'; g.lineWidth = 2; for (const q3 of [30, 62, 94, 122]) { g.beginPath(); g.arc(128, 128, q3, 0, 7); g.stroke(); } for (let i = 0; i < 90; i++) { g.fillStyle = i % 4 ? '#eaf6ff' : '#ffd27a'; g.beginPath(); g.arc(r2() * 256, r2() * 256, 1 + r2() * 3.4, 0, 7); g.fill(); } }) })); const holder = new THREE.Group(); holder.rotation.y = Math.PI / 2; holder.add(chart); put(holder, -0.93, 0.78, 11.5); anim.push((t) => { chart.rotation.z = t * 0.25; });
  pool.add(new THREE.PlaneGeometry(3.4, 3.6).rotateX(-Math.PI / 2), ['#ffa446', 0.6], 0.6, 0.032, 11.5);

  // 豆電灯のつくポプラ、街灯、橋の灯
  const tree = (x, z, h) => { const y = -0.3; solid.add(C(0.07, 0.1, 0.7, 6), '#4a3f6a', x, y + 0.3, z); solid.add(new THREE.SphereGeometry(1, 12, 12), '#1f6a66', x, y + 0.5 + h / 2, z, { s: [0.42, h / 2, 0.42] }); for (let i = 0; i < 16; i++) { const v = (i + 0.5) / 16, w = Math.sin(Math.PI * v) * 0.42, u = i * 2.4; lit.add(S(0.035, 6), [i % 3 ? '#8fe8ff' : '#ffd98a', 3], x + Math.cos(u) * w, y + 0.5 + v * h, z + Math.sin(u) * w); } };
  for (const [x, z, h] of [[-0.9, 18.95, 2.9], [-0.7, 13.9, 2.6], [-3.4, 19.1, 3.4], [-3.2, 13.9, 3.2], [-6, 18.9, 3], [6.1, 14, 1.4], [6.2, 19.2, 1.2], [9.6, 14, 1.3], [9.8, 19.1, 1.2], [-0.8, 9.9, 0.1]]) if (h > 1) tree(x, z, h);
  const post = (x, z, h = 1.15) => { solid.add(C(0.03, 0.045, h, 8), '#2a2f66', x, h / 2 - 0.2, z).add(C(0.02, 0.13, 0.08, 10), '#2a2f66', x, h - 0.05, z); lit.add(S(0.1, 12), ['#ffd08a', 3.2], x, h - 0.17, z); pool.add(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), ['#ffb560', 0.5], x < 2.5 ? x + 0.4 : x - 0.4, 0.034, z); };
  for (const z of [19.4, 21.8, 24.4, 13.6, 9.3]) { post(-0.25, z); post(5.25, z, 0.9); }
  for (let i = 0; i <= 6; i++) for (const x of [1.02, 3.98]) { const z = 14.1 + i * 0.8, u = (19.15 - z) / 5.3, y = 0.3 * Math.sin(Math.PI * u) ** 2; solid.add(C(0.05, 0.06, 0.34, 8), '#b9b4e2', x, y + 0.1, z); lit.add(S(0.055, 8), ['#8fe8ff', 2.6], x, y + 0.31, z); }
  group.add(solid.mesh(paintBox({ roughness: 0.88, clearcoat: 0 })), lit.mesh(lamp(), false));
  const pm = new THREE.MeshBasicMaterial(add({ map: dot(), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3 })); group.add(fx(pool.mesh(pm, false), 1));

  // 烏瓜のあかり。川を流れ、水に光をこぼす
  const n = 54, gourd = swarm(S(0.13, 14), new THREE.MeshBasicMaterial({ color: lin('#46d8ff').multiplyScalar(2.1) }), n, false), halo = swarm(new THREE.PlaneGeometry(1.5, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(add({ map: dot(), color: lin('#2fb4ff').multiplyScalar(0.75) })), n, false); fx(halo, 2);
  const gs = Array.from({ length: n }, () => [r() * 25, (r() - 0.5) * 3.7, 0.5 + r() * 0.35, r() * 6]);
  anim.push((t) => { gs.forEach(([x0, z0, v, h], i) => { const x = -11.5 + (x0 + t * v) % 25, z = 16.5 + z0 + Math.sin(x * 0.7 + h) * 0.22, s = step(-11.5, -10, x) * step(13.5, 12, x); setAt(gourd, i, x, -0.62 + Math.sin(t * 2 + h) * 0.02, z, [s, 1.15 * s, s]); setAt(halo, i, x, -0.69, z, s); }); gourd.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true; });
  group.add(gourd, halo);

  // あかりを提げて歩く子どもたち
  const kid = new Pile().add(new THREE.ConeGeometry(0.15, 0.42, 10), '#3a4aa8', 0, 0.21, 0).add(S(0.1, 12), '#f0c9a8', 0, 0.5, 0).add(new THREE.SphereGeometry(0.108, 12, 6, 0, 7, 0, 1.5), '#221c40', 0, 0.515, -0.005).add(C(0.012, 0.012, 0.24, 4), '#e8d8b0', 0.17, 0.32, 0.06, { rz: 1.2 }), kids = swarm(mergeGeometries(kid.g), paintBox({ roughness: 0.8 }), 14), orb = swarm(S(0.07, 10), new THREE.MeshBasicMaterial({ color: lin('#5fe0ff').multiplyScalar(2.6) }), 14, false);
  const ks = [[-0.55, 21, 0], [-0.6, 23.4, 0], [5.6, 20.6, 0], [5.7, 23.6, 1], [5.6, 11.4, 1], [5.8, 10.4, 0], [-0.5, 12.9, 1], [0.2, 19.2, 2], [4.9, 18.9, 2], [6.8, 18.9, 2], [7.8, 14.2, 2], [-2, 18.9, 2], [-1.6, 14.1, 2], [5.4, 14.2, 2]];
  anim.push((t) => { ks.forEach(([x, z, m], i) => { const w = Math.sin(t * 0.35 + i * 1.7) * 0.45, X = x + (m === 2 ? w : 0), Z = z + (m === 2 ? 0 : w), y = (m === 2 ? -0.32 : -0.3) + Math.abs(Math.sin(t * 5 + i)) * 0.03, ry = m === 2 ? 0 : -1.57; setAt(kids, i, X, y, Z, 1, ry); setAt(orb, i, X + Math.cos(ry) * 0.28, y + 0.26, Z - Math.sin(ry) * 0.28); }); kids.instanceMatrix.needsUpdate = orb.instanceMatrix.needsUpdate = true; });
  group.add(kids, orb);
}

function pillar({ group, anim, put, brass }) {
  const col = flame('float a=abs(p.x),y=p.y*.5+.5;float s=fb(vec2(a*9.,y*5.-t*.9)),l=smoothstep(.5,.86,s),f=smoothstep(0.,.03,y)*smoothstep(1.,.7,y),w=pw(abs(dot(n,v)),1.4);gl_FragColor=vec4(mix(vec3(.12,.55,.8),vec3(.95,1.,.8),l)*(.13+.85*l)*f*w,1.);');
  for (const [rad, h] of [[1.5, 21], [0.8, 23]]) put(fx(new THREE.Mesh(C(rad, rad * 0.92, h, 48, true), col), 2), 2.5, h / 2 - 0.1, 11, group);
  const n = 9, rings = fx(swarm(R(1.42, 0.022, 64), new THREE.MeshBasicMaterial(add({ color: lin('#9ff5ff').multiplyScalar(1.6) })), n, false), 2);
  anim.push((t) => { for (let i = 0; i < n; i++) { const k = (i / n + t * 0.11) % 1, s = Math.sin(k * Math.PI) ** 0.4; setAt(rings, i, 2.5, k * 20, 11, [s, s, s], 0, Math.PI / 2 + Math.sin(t + i) * 0.05); } rings.instanceMatrix.needsUpdate = true; }); group.add(rings);
  const gold = phys({ color: '#ffd487', metalness: 1, roughness: 0.18, emissive: lin('#a8641a'), emissiveIntensity: 0.45 });
  [[2.05, 0.6, 0.3], [1.86, -0.45, 1.3], [1.68, 0.8, 2.2]].forEach(([q, sp, a], i) => { const h = new THREE.Group(), o = shade(new THREE.Mesh(R(q, 0.05, 72), gold)); h.add(o); for (let j = 0; j < 12; j++) { const b = shade(new THREE.Mesh(S(0.07, 8), gold)); b.position.set(Math.cos(j * 0.5236) * q, Math.sin(j * 0.5236) * q, 0); if (i === 0) h.add(b); } put(h, 2.5, 2.7, 11, group); anim.push((t) => { h.rotation.set(1.15 + Math.sin(t * 0.3 + a) * 0.3, t * sp + a, 0, 'YXZ'); }); });
  const base = new Pile().add(R(1.62, 0.09, 64), ['#a9f6ff', 1.5], 2.5, 0.03, 11, { rx: Math.PI / 2 }).add(R(1.15, 0.03, 64), ['#a9f6ff', 1.6], 2.5, 0.03, 11, { rx: Math.PI / 2 }); for (let i = 0; i < 24; i++) base.add(B(0.03, 0.02, i % 2 ? 0.2 : 0.36), ['#a9f6ff', 1.7], 2.5 + Math.cos(i * 0.2618) * 1.38, 0.03, 11 + Math.sin(i * 0.2618) * 1.38, { ry: Math.PI / 2 - i * 0.2618 }); group.add(base.mesh(lamp(), false));
  const r = rng(12); group.add(motes(260, () => { const a = r() * 6.28, q = 0.3 + r() * 1.6; return [2.5 + Math.cos(a) * q, 0, 11 + Math.sin(a) * q, 0.05 + r() * 0.09, 0.05 + r() * 0.13, r() < 0.3 ? '#ffe2a0' : '#a8f4ff']; }, [0, 21, 0], 1.7));
}

// 銀の砂の洲。道より低い、飾りの岸
function shoal(k, x0, x1, z0, z1, y, tone, m, { slope = 0, stone = '#6a78d8', depth = 1, fall = 1 } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2, rz = (z1 - z0) / 2, A = 90, J = 20, p = [], c = [], uv = [], ix = [], q = new THREE.Color(), e = lin(tone[1]), rock = lin(stone), wob = (a) => Math.sin(a * 5 + x0) * 0.07;
  const top = (x, z) => { const u = (x - cx) / rx, v = (z - cz) / rz, o = Math.hypot(u, v) + wob(Math.atan2(v, u)), f = step(1, 0.55, o); return [y - slope * (z - cz) + (f * 0.5 - (1 - f) * 1.9) * fall + Math.sin(x * 1.7 + z * 0.8) * 0.1 * f, f]; };
  const under = [[0.93, -2.4, 0.5], [0.8, -3.3, 0.42], [0.58, -4.6, 0.32], [0.34, -6.2, 0.2], [0.05, -7.6, 0.1]], N = J + under.length;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2, low = under[j - J - 1], jag = low ? 0.91 + 0.09 * Math.sin(a * 7 + j * 2.3) * Math.sin(a * 3 + j) : 1, d = (low ? low[0] : Math.pow(j / J, 0.8)) * (1 - wob(a)) * jag, x = cx + Math.cos(a) * rx * d, z = cz + Math.sin(a) * rz * d, [h, f] = top(x, z);
    p.push(x, low ? y - slope * (z - cz) * d + low[1] * depth + 0.35 * Math.sin(a * 6 + j * 1.7) * depth : h, z); uv.push(x / 4, z / 4);
    if (low) q.copy(rock).multiplyScalar(low[2]); else q.set(tone[0]).lerp(e, 0.5 + 0.5 * Math.sin(x * 1.7 + z * 0.8)).multiplyScalar(0.45 + 0.55 * f);
    c.push(q.r, q.g, q.b); if (i < A && j < N) { const n = j * (A + 1) + i; ix.push(n, n + 1, n + A + 1, n + 1, n + A + 2, n + A + 1); }
  }
  const g = new THREE.BufferGeometry(); for (const [n, v, w] of [['position', p, 3], ['color', c, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, w)); g.setIndex(ix); g.computeVertexNormals(); const nv = g.attributes.normal; for (let i = 0; i <= A; i++) { const s = (J - 1) * (A + 1) + i; nv.setXYZ(i, 0, 1, 0); nv.setXYZ(s + A + 1, nv.getX(s), nv.getY(s), nv.getZ(s)); } // 縁の法線を上の面にそろえる（下向きだと縁が黒くなる）
  const o = shade(new THREE.Mesh(g, m)); o.castShadow = false; k.group.add(o); return top;
}
// 風にゆれる銀のすすき
function reeds(k, list) {
  const p = new Pile(); for (let i = 0; i < 3; i++) { const a = i * 2.094; p.add(new THREE.ConeGeometry(0.018, 1, 3, 2, true), '#9fc4dc', Math.cos(a) * 0.05, 0.5, Math.sin(a) * 0.05, { rz: Math.cos(a) * -0.22, rx: Math.sin(a) * 0.22 }); p.add(new THREE.SphereGeometry(1, 4, 4), '#f2fbff', Math.cos(a) * 0.17, 1, Math.sin(a) * 0.17, { s: [0.035, 0.17, 0.035], rz: Math.cos(a) * -0.5, rx: Math.sin(a) * 0.5 }); }
  const m = phys({ vertexColors: true, roughness: 0.6, emissive: lin('#7fb4e0'), emissiveIntensity: 0.22 });
  m.onBeforeCompile = (s) => { s.uniforms.uT = T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 ip=instanceMatrix[3].xz;transformed.xz+=vec2(1.,.5)*(sin(uT*1.6+ip.x*.6+ip.y*.4)*.13+.1)*position.y*position.y;'); };
  const o = swarm(mergeGeometries(p.g), m, list.length); o.castShadow = false; list.forEach(([x, y, z, s], i) => setAt(o, i, x, y, z, s, i * 1.7)); k.group.add(o);
}

function shore(k) {
  const { group, r } = k, sand = glass({ line: '#bfeaff', lit: 0.5, gain: 0.35, grid: 0, contour: 0.6, grain: 2.6, roughness: 0.4 });
  const top = shoal(k, 1.5, 16.5, 2, 9.4, 13.3, ['#9fb6e8', '#e6f2ff'], sand);
  // 水晶
  const cry = new Pile(), quartz = (x, y, z, s) => { const n = 3 + (r() * 3 | 0); for (let i = 0; i < n; i++) { const h = s * (0.6 + r() * 0.8), w = 0.1 * s + r() * 0.06, a = i * 2.1 + r(), t = i ? 0.45 : 0.08; cry.add(C(w, w * 0.92, h, 6), '#d8ecff', x + Math.cos(a) * w * 1.4, y + h * 0.42, z + Math.sin(a) * w * 1.4, { rz: -Math.cos(a) * t, rx: Math.sin(a) * t }); cry.add(new THREE.ConeGeometry(w, w * 2.2, 6), '#ffffff', x + Math.cos(a) * (w * 1.4 + t * h * 0.5), y + h * 0.42 + (h / 2 + w * 1.1) * Math.cos(t), z + Math.sin(a) * (w * 1.4 + t * h * 0.5), { rz: -Math.cos(a) * t, rx: Math.sin(a) * t }); } };
  for (let i = 0; i < 17; i++) { const x = 3 + r() * 12, z = 4.4 + r() * 3.9; quartz(x, top(x, z)[0], z, 0.6 + r() * 1.1); }
  group.add(cry.mesh(phys({ vertexColors: true, color: '#cfe6ff', roughness: 0.04, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.4, emissive: lin('#3f8fe0'), emissiveIntensity: 0.42, flatShading: true, transparent: true, opacity: 0.86 })));
  // 砂に埋もれた大きな獣の骨
  const bone = new Pile(); for (let i = 0; i < 7; i++) { const x = 5.6 + i * 0.62, s = 0.95 * Math.sin((i + 1.6) / 9 * Math.PI) + 0.25, y = top(x, 6.6)[0]; bone.add(R(s, 0.06 + 0.02 * s, 20, Math.PI * 0.92), '#f4ead2', x, y - 0.05, 6.6, { ry: 1.35, rz: 0.12 }); }
  bone.add(C(0.09, 0.05, 5.2, 8), '#f4ead2', 7.5, top(7.5, 6.6)[0] + 1.02, 6.6, { rz: Math.PI / 2 + 0.03 }).add(new THREE.SphereGeometry(0.42, 14, 10), '#fbf2dd', 10.5, top(10.5, 6.6)[0] + 0.42, 6.7, { s: [1.5, 0.75, 0.85], rz: -0.2 }); group.add(bone.mesh(paintBox({ roughness: 0.75, emissive: lin('#6a5a8a'), emissiveIntensity: 0.15 })));
  const list = []; for (let i = 0; i < 150; i++) { const x = 2.6 + r() * 13, z = 3.1 + r() * 2.7 + (i % 4 === 0 ? 2.8 : 0), [y, f] = top(x, z); if (f > 0.35) list.push([x, y - 0.05, z, 0.7 + r() * 0.7]); } reeds(k, list);
}

// 遠くまで広がる天の川。乗れる流れの下を、幅広く流れる
function milky(k, s) {
  const { group, r, anim } = k, line = [[-14, 9.6, 6], [-3, 10.3, 9.6], [6, 11, 11.5], ...Array.from({ length: 7 }, (_, i) => { const p = s.line(i / 6); return [p[0], p[1] - 1.7, p[2]]; }), [38, 8.6, 25], [52, 7, 20], [70, 5, 12]].map((q) => new THREE.Vector3(...q));
  const c = new THREE.CatmullRomCurve3(line), n = 150, m = 12, half = 8.5, p = [], uv = [], ix = [], len = c.getLength();
  for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), d = c.getTangentAt(i / n), l = Math.hypot(d.x, d.z); for (let j = 0; j <= m; j++) { const e = (j / m * 2 - 1) * half; p.push(q.x - d.z / l * e, q.y - Math.abs(e) * 0.06, q.z + d.x / l * e); uv.push(i / n * len / 4 * 0.6, e / 4 * 0.5); if (i < n && j < m) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const w = water({ half: half * 0.5, soft: 0.8, body: 0.2, gain: 0.6, a: '#2a49c8', b: '#8fd4ff', speed: 0.4, seeds: 0.45, fine: 3, side: THREE.DoubleSide }); group.add(fx(new THREE.Mesh(g, w), -2));
  // 岸へ降りる鷺
  const bird = new THREE.BufferGeometry(); bird.setAttribute('position', new THREE.Float32BufferAttribute([0.32, 0, 0, -0.1, 0, 0.07, -0.1, 0, -0.07, 0.1, 0.01, 0, -0.1, 0.01, 0, -0.06, 0.12, 0.62, 0.1, 0.01, 0, -0.06, 0.12, -0.62, -0.1, 0.01, 0, -0.1, 0, 0.03, -0.42, 0, 0, -0.1, 0, -0.03], 3)); bird.computeVertexNormals();
  const flock = swarm(bird, new THREE.MeshBasicMaterial({ color: lin('#eaf6ff').multiplyScalar(1.15), side: THREE.DoubleSide }), 15, false), bs = Array.from({ length: 15 }, () => [r() * 6.28, 6 + r() * 5, r() * 3, 0.14 + r() * 0.1, r() * 6]); fx(flock);
  anim.push((t) => { bs.forEach(([a, q, h, v, f], i) => { const b = a + t * v, x = 15 + Math.cos(b) * q * 1.3, z = 14 + Math.sin(b) * q; setAt(flock, i, x, 14.6 + h * 0.5 + Math.sin(t * 0.5 + f) * 0.6 - (x + z - 29) * 0.12, z, [0.62, 0.7 + 0.9 * Math.sin(t * 7 + f), 0.62], -b - Math.PI / 2); }); flock.instanceMatrix.needsUpdate = true; }); group.add(flock);
}

function railway(k) {
  const { group, r, steel } = k, y = (x) => 11.48 - (x - 30.5) / 13.5 * 0.58, solid = new Pile(), lit = new Pile(), tilt = Math.atan(0.58 / 13.5);
  for (const z of [19.58, 20.42]) lit.add(B(54, 0.05, 0.05), ['#bfe6ff', 1.5], 49.5, y(49.5) - 0.44, z, { rz: -tilt }); solid.add(B(54, 0.05, 1.5), '#39407e', 49.5, y(49.5) - 0.56, 20, { rz: -tilt });
  const ties = swarm(B(0.16, 0.07, 1.4), phys({ color: '#8f97d8', roughness: 0.5 }), 98), arch = swarm(R(1.86, 0.075, 20, Math.PI), phys({ color: '#b9d2ff', roughness: 0.15, clearcoat: 1, emissive: lin('#4f7fe8'), emissiveIntensity: 0.5 }), 26); for (let i = 0; i < 98; i++) setAt(ties, i, 22.8 + i * 0.55, y(22.8 + i * 0.55) - 0.5, 20); for (let i = 0; i < 26; i++) { const x = 24.4 + (i >> 1) * 4; setAt(arch, i, x, y(x) - 2.5, i % 2 ? 19.45 : 20.55, 1); } group.add(ties, arch);
  for (let x = 26; x < 76; x += 5.6) { const h = y(x); solid.add(C(0.04, 0.055, 2.7, 6), '#5a5f9e', x, h + 0.7, 18.7).add(B(0.06, 0.06, 1), '#5a5f9e', x, h + 1.8, 18.7).add(B(0.06, 0.06, 0.7), '#5a5f9e', x, h + 1.55, 18.7); const go = Math.round(x) % 3; lit.add(S(0.09, 10), [go ? '#6fffc0' : '#ff5a4a', 3], x + 0.06, h + 1.25, 18.76); }
  // 停車場
  solid.add(B(4.6, 0.12, 0.5), '#cfd6ff', 30.5, 11.56, 20.92 + 4.3).add(B(1.5, 1.5, 1.7), '#5c68b4', 27, 12.2, 23.4 - 0.1); solid.g.pop();
  const post = (x, z, h) => { solid.add(C(0.035, 0.05, h, 8), '#c8cff8', x, 11.5 + h / 2, z).add(C(0.02, 0.2, 0.12, 12), '#2a3270', x, 11.5 + h + 0.02, z); lit.add(S(0.12, 12), ['#ffc474', 3], x, 11.5 + h - 0.1, z); }; post(28.2, 21.25, 1.9); post(32.8, 21.25, 1.9);
  solid.add(B(1.7, 0.42, 0.07), '#f4f0ff', 28.95, 12.8, 21.22).add(B(1.8, 0.06, 0.1), '#2a3270', 28.95, 13.05, 21.22).add(B(1.8, 0.06, 0.1), '#2a3270', 28.95, 12.55, 21.22);
  group.add(solid.mesh(paintBox({ roughness: 0.5 })), lit.mesh(lamp(), false));
  const sm = glass({ line: '#bfeaff', lit: 0.5, gain: 0.35, grid: 0, contour: 0.5, grain: 2.2, roughness: 0.4 }), top = shoal(k, 27, 56, 13.2, 19.6, 9.9, ['#5f78c8', '#b6cdf8'], sm), list = [];
  for (let i = 0; i < 260; i++) { const x = 28 + r() * 27, z = 14 + r() * 4.4, [h, f] = top(x, z); if (f > 0.4 && !(x > 37.5 && x < 48 && z < 17.6)) list.push([x, h - 0.05, z, 0.6 + r() * 0.8]); } reeds(k, list);
  // 観測所の黒い建物
  const b = new Pile(), l = new Pile(), hs = [[39, 15.2, 2.2, 2.4, 2.1], [41.8, 15, 2.6, 2.6, 2.9], [44.7, 15.1, 2.4, 2.4, 2.3], [47.2, 15.6, 2, 2.2, 1.7]];
  for (const [x, z, w, d, h] of hs) { const g = top(x, z)[0] - 0.3; b.add(B(w, h, d), '#1a1f48', x, g + h / 2, z).add(B(w + 0.2, 0.14, d + 0.2), '#8f98dc', x, g + h, z).add(B(w + 0.12, 0.2, d + 0.12), '#39418a', x, g + 0.1, z); for (let i = 0; i < 4; i++) for (let j = 0; j < Math.floor(h / 0.7); j++) l.add(B(0.2, 0.32, 0.03), [r() < 0.7 ? '#ffb055' : '#24306a', r() < 0.7 ? 2 : 1], x - w / 2 + (i + 0.5) * w / 4, g + 0.55 + j * 0.7, z + d / 2 + 0.01).add(B(0.03, 0.32, 0.2), ['#ffb055', 1.6], x + w / 2 + 0.01, g + 0.55 + j * 0.7, z - d / 2 + (i + 0.5) * d / 4); }
  b.add(new THREE.SphereGeometry(1, 28, 14, 0, 7, 0, Math.PI / 2), '#c9d4ff', 41.8, top(41.8, 15)[0] + 2.6, 15).add(B(0.3, 0.1, 1.2), '#1a1f48', 42.1, top(41.8, 15)[0] + 3.3, 15.6, { rx: 0.9 }); group.add(b.mesh(paintBox({ roughness: 0.3, clearcoat: 1 })), l.mesh(lamp(), false));
}

// 列車。前に機関車、後ろに灯のともる客車、玉は屋根のない車に乗る
function train(m, { anim, brass, steel }) {
  const o = new THREE.Group(), solid = new Pile(), lit = new Pile(), navy = '#1d3f6e', gold = '#ffcf7a', wood = '#8a5a3a';
  solid.add(B(2.34, 0.14, 1.94), wood, 0, -0.07, 0).add(B(2.4, 0.1, 2), navy, 0, -0.17, 0).add(B(2.4, 0.42, 0.1), navy, 0, 0.21, -0.98).add(B(0.1, 0.42, 1.94), navy, -1.16, 0.21, 0).add(B(0.1, 0.42, 1.94), navy, 1.16, 0.21, 0).add(B(2.44, 0.06, 0.14), gold, 0, 0.44, -0.98).add(B(0.14, 0.06, 1.98), gold, -1.16, 0.44, 0).add(B(0.14, 0.06, 1.98), gold, 1.16, 0.44, 0);
  for (let i = -3; i < 4; i++) solid.add(B(0.02, 0.012, 1.9), '#5a3826', i * 0.33, 0.004, 0);
  for (const [x, z] of [[-1.16, -0.98], [1.16, -0.98], [-1.16, 0.98], [1.16, 0.98]]) { solid.add(C(0.05, 0.05, 0.78, 8), gold, x, 0.26, z); lit.add(S(0.085, 10), ['#ffd08a', 3], x, 0.7, z); }
  // 機関車
  solid.add(B(2.7, 0.16, 1.1), '#141a3c', 2.75, -0.13, 0).add(C(0.44, 0.44, 1.55, 28), '#23305f', 3.12, 0.44, 0, { rz: Math.PI / 2 }).add(C(0.47, 0.47, 0.12, 28), '#141a3c', 3.9, 0.44, 0, { rz: Math.PI / 2 }).add(B(0.95, 1.05, 1.16), navy, 1.88, 0.47, 0).add(B(1.15, 0.09, 1.36), '#141a3c', 1.86, 1.03, 0).add(C(0.15, 0.11, 0.5, 16), '#141a3c', 3.6, 1.06, 0).add(C(0.21, 0.15, 0.12, 16), gold, 3.6, 1.34, 0).add(S(0.2, 16), gold, 2.95, 0.9, 0).add(B(0.3, 0.24, 1), '#141a3c', 4.02, -0.12, 0); for (const x of [2.55, 3.05, 3.55]) solid.add(C(0.455, 0.455, 0.05, 28), gold, x, 0.44, 0, { rz: Math.PI / 2 });
  lit.add(S(0.13, 14), ['#fff0c0', 4], 3.98, 0.62, 0).add(B(0.4, 0.34, 0.03), ['#ffb055', 2.4], 1.85, 0.68, 0.59).add(B(0.03, 0.3, 0.7), ['#ffb055', 1.6], 2.365, 0.7, 0);
  // 客車
  solid.add(B(2.9, 0.86, 1.12), navy, -2.78, 0.36, 0).add(B(2.96, 0.05, 1.16), gold, -2.78, 0.13, 0).add(B(2.96, 0.05, 1.16), gold, -2.78, 0.76, 0).add(C(0.62, 0.62, 3.05, 24), '#5a68b8', -2.78, 0.76, 0, { rz: Math.PI / 2, s: [0.55, 1, 1] }).add(B(2.9, 0.12, 0.9), '#141a3c', -2.78, -0.14, 0);
  for (let i = 0; i < 6; i++) for (const z of [0.575, -0.575]) lit.add(B(0.3, 0.36, 0.03), ['#ffb050', 2.5], -3.93 + i * 0.46, 0.47, z); lit.add(B(0.03, 0.36, 0.5), ['#ffb050', 2], -1.32, 0.47, 0).add(S(0.07, 8), ['#ff5040', 3], -4.26, 0.3, 0.4);
  o.add(solid.mesh(paintBox({ roughness: 0.28, clearcoat: 1 })), lit.mesh(lamp(), false));
  const door = new THREE.Group(), dp = new Pile().add(B(2.18, 0.42, 0.08), navy, 0, 0.21, 0).add(B(2.18, 0.06, 0.12), gold, 0, 0.42, 0); door.add(dp.mesh(paintBox({ roughness: 0.28, clearcoat: 1 }))); door.position.set(0, 0, 0.98); o.add(door);
  const wheels = [], wm = phys({ color: '#cfd6f0', metalness: 1, roughness: 0.2 }), wheel = (x, q) => { const g = new Pile().add(R(q * 0.86, q * 0.14, 24), '#fff').add(B(q * 1.7, q * 0.16, 0.04), '#fff').add(B(q * 0.16, q * 1.7, 0.04), '#fff').add(C(q * 0.2, q * 0.2, 0.1, 10), '#fff', 0, 0, 0, { rx: Math.PI / 2 }); const w = new THREE.Group(); for (const z of [-0.44, 0.44]) { const u = shade(new THREE.Mesh(mergeGeometries(g.g), wm)); u.position.z = z; w.add(u); } w.position.set(x, -0.44 + q, 0); wheels.push([w, q]); o.add(w); };
  for (const [x, q] of [[-3.8, 0.17], [-1.9, 0.17], [-0.75, 0.17], [0.75, 0.17], [2.05, 0.27], [2.85, 0.27], [3.6, 0.2]]) wheel(x, q);
  const beam = fx(new THREE.Mesh(new THREE.ConeGeometry(1.25, 6, 28, 1, true).rotateZ(Math.PI / 2).translate(3, 0, 0), flame('float y=p.y*.5+.5;gl_FragColor=vec4(vec3(1.,.86,.55)*.3*pw(y,2.2)*pw(abs(dot(n,v)),1.2),1.);')), 3); beam.position.set(4, 0.6, 0); o.add(beam);
  const r = rng(9), smoke = motes(70, () => [3.6 + r() * 0.1, 1.4, (r() - 0.5) * 0.1, 0.25 + r() * 0.12, 0.35 + r() * 0.5, r() < 0.5 ? '#bfe6ff' : '#e8dcff'], [-5, 2.1, -0.6], 0.32); o.add(smoke);
  let a = 1; anim.push(() => { o.position.set(m.px, m.py, m.pz); a += ((m.open.includes('s') ? 1 : 0) - a) * 0.08; door.rotation.x = a * 1.5; for (const [w, q] of wheels) w.rotation.z = -m.px / q; });
  return o;
}

function albireo(k) {
  const { group, anim } = k, make = (c, rim) => flame('float f=1.-abs(dot(n,v)),w=fb(p*vec2(5.,2.6)+vec2(t*.05,0.));gl_FragColor=vec4(body*(.2+.3*w)+rimc*(pw(f,2.4)*1.5+.05)+vec3(1.)*pw(max(dot(n,normalize(vec3(-.45,.75,.5))),0.),46.)*2.2,1.);', { uniforms: { body: { value: lin(c) }, rimc: { value: lin(rim) } }, head: 'uniform vec3 body,rimc;' });
  const o = new THREE.Group(), balls = [['#0a5cff', '#6fc4ff', 1.45], ['#e8a800', '#fff08a', 1.3]].map(([c, e, q]) => { const m = make(c, e); m.side = THREE.FrontSide; const b = fx(new THREE.Mesh(S(q, 56), m), 2); o.add(b); const core = fx(new THREE.Mesh(board(q * 4.4, q * 4.4, 0, 0, 0), new THREE.MeshBasicMaterial(add({ map: dot(), color: lin(c).multiplyScalar(0.32) }))), 1); b.add(core); return b; });
  const orbit = fx(new THREE.Mesh(R(1.75, 0.014, 96), new THREE.MeshBasicMaterial(add({ color: lin('#bfeaff').multiplyScalar(1.3) }))), 2); orbit.rotation.x = Math.PI / 2; o.add(orbit);
  const at = new THREE.Vector3(43, 14.7, 19); let last = 0;
  anim.push((t, w) => { const b = w.ball, dt = Math.min(Math.abs(t - last), 0.1); last = t; const d = 1 - Math.exp(-1.3 * dt); at.x += (Math.max(41.5, Math.min(45.6, b.x - 1.9)) - at.x) * d; at.z += (Math.max(17.8, Math.min(24.4, b.z - 2.3)) - at.z) * d; o.position.set(at.x, 14.35 + Math.sin(t * 0.6) * 0.12, at.z); balls.forEach((q, i) => { const a = t * 0.55 + i * Math.PI; q.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75); }); });
  group.add(o);
}
function wheelDisc(m, { anim }) {
  const o = new THREE.Group(), blue = m.skin === 'sapphire', c = blue ? '#2f74ff' : '#ffb92e', e = blue ? '#7fc4ff' : '#ffe08a';
  const t = canvasTex(512, (g) => {
    g.fillStyle = blue ? '#1c3fae' : '#a86a10'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); const q = g.createRadialGradient(0, 0, 10, 0, 0, 256); q.addColorStop(0, blue ? '#7fb8ff' : '#ffe9a0'); q.addColorStop(0.55, blue ? '#2a5ae0' : '#e09a20'); q.addColorStop(1, blue ? '#14287c' : '#8a4f08'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 256, 0, 7); g.fill();
    g.strokeStyle = blue ? 'rgba(200,232,255,.9)' : 'rgba(255,246,205,.9)'; for (const [a, w] of [[246, 6], [205, 3], [150, 2], [92, 3], [40, 4]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, a, 0, 7); g.stroke(); } for (let i = 0; i < 72; i++) { g.save(); g.rotate(i * Math.PI / 36); g.lineWidth = i % 6 ? 2 : 5; g.beginPath(); g.moveTo(0, -242); g.lineTo(0, i % 6 ? -224 : -207); g.stroke(); g.restore(); }
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.lineWidth = 3; g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(60, -110, 0, -205); g.quadraticCurveTo(-60, -110, 0, -40); g.stroke(); g.fillStyle = blue ? 'rgba(150,205,255,.35)' : 'rgba(255,236,160,.4)'; g.fill(); g.beginPath(); g.arc(0, -178, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore(); }
  });
  const top = shade(new THREE.Mesh(new THREE.CircleGeometry(m.r - 0.02, 72).rotateX(-Math.PI / 2), phys({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 0.4, roughness: 0.1, clearcoat: 1 }))); top.castShadow = false; top.position.y = 0.002; o.add(top);
  const rim = shade(new THREE.Mesh(C(m.r, m.r * 0.94, 0.38, 72, true), phys({ color: c, roughness: 0.12, clearcoat: 1, emissive: lin(c), emissiveIntensity: 0.25 }))); rim.position.y = -0.19; o.add(rim);
  const lit = new Pile().add(R(m.r - 0.02, 0.04, 96), [e, 1.7], 0, 0, 0, { rx: Math.PI / 2 }); for (let i = 0; i < 12; i++) lit.add(S(0.075, 8), [e, 2.4], Math.cos(i * 0.5236) * (m.r + 0.02), -0.19, Math.sin(i * 0.5236) * (m.r + 0.02)); o.add(lit.mesh(lamp(), false));
  o.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; }); return o;
}

function meadow(k, s) {
  const { group, r, anim } = k, H = (x, z) => s.at(sat((x - 42.5) / 10), sat((z - 28.5) / 10.6))[1];
  // 野をのせる円い浮島
  const q = new THREE.Color(), top = shoal(k, 38.7, 56.3, 24.4, 41.9, 8.95, ['#17457e', '#2f9c94'], glass({ line: '#58d8c8', lit: 0.4, gain: 0.25, grid: 0, contour: 0.7, grain: 0.5, roughness: 0.95, clearcoat: 0 }), { slope: 0.115, stone: '#5a6cd0' });
  const out = (x, z) => { const [y, f] = top(x, z); return [y, Math.hypot(Math.max(42.5 - x, x - 52.5, 0), Math.max(28.5 - z, z - 39.1, 0)), f]; };
  // りんどう
  const p = new Pile().add(C(0.012, 0.018, 0.34, 4), '#3fae92', 0, 0.17, 0).add(new THREE.SphereGeometry(1, 4, 3), '#3fae92', 0.07, 0.15, 0, { s: [0.09, 0.018, 0.035], rz: 0.5 }).add(new THREE.SphereGeometry(1, 4, 3), '#3fae92', -0.06, 0.21, 0.02, { s: [0.08, 0.018, 0.03], rz: -0.5 }).add(C(0.085, 0.03, 0.17, 7, true), '#ffffff', 0, 0.42, 0).add(new THREE.ConeGeometry(0.035, 0.09, 5), '#fff6c0', 0, 0.42, 0); for (let i = 0; i < 5; i++) p.add(new THREE.ConeGeometry(0.045, 0.1, 3), '#ffffff', Math.cos(i * 1.257) * 0.095, 0.525, Math.sin(i * 1.257) * 0.095, { rz: -Math.cos(i * 1.257) * 0.6, rx: Math.sin(i * 1.257) * 0.6 });
  const m = phys({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide });
  m.onBeforeCompile = (h) => { Object.assign(h.uniforms, { uT: T, uB: BALL }); h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;uniform vec3 uB;varying float vN,vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 ip=instanceMatrix[3].xyz;vec2 bd=ip.xz-uB.xz;float bl=length(bd);vN=smoothstep(3.4,.4,bl)*step(abs(ip.y-uB.y),2.);vY=smoothstep(.3,.45,position.y);transformed.xz+=(normalize(bd+1e-4)*smoothstep(.95,.25,bl)*.5+vec2(sin(uT*1.5+ip.x*2.),cos(uT*1.3+ip.z*2.))*.03)*position.y*2.4;transformed.y*=1.-.45*smoothstep(.7,.2,bl);'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vN,vY;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vY*(.22+2.1*vN);'); };
  const n = 760, f = swarm(mergeGeometries(p.g), m, n), tones = ['#5a4cff', '#7a5cff', '#4a6cff', '#9a6cff', '#6a8cff']; let i = 0;
  for (let j = 0; j < 6000 && i < n; j++) { const x = 38 + r() * 19, z = 25.5 + r() * 16, inside = x > 42.8 && x < 52.2 && z > 28.8 && z < 38.8, [y, d, on] = out(x, z); if (!inside && (d < 0.35 || on < 0.05 || Math.abs(x - 47.5) < 1.9 || (z < 28.4 && x < 50.5))) continue; if (inside && Math.abs(x - 47.4) < 0.75 + 0.5 * Math.sin(z * 1.7) && r() < 0.86) continue; if (Math.sin(x * 1.9 + Math.sin(z * 1.1) * 2) * Math.sin(z * 1.6 + x * 0.4) < r() * 0.9 - 0.45) continue; setAt(f, i, x, inside ? H(x, z) - 0.01 : y - 0.02, z, 0.55 + r() * 0.5, r() * 6.28); f.setColorAt(i, q.set(tones[(r() * 5) | 0])); i++; } f.count = i; f.castShadow = false; group.add(f);
  // 三角標の並ぶ野
  const w1 = swarm(marker('#dff4ff', 1.15), lamp(), 30, false), w2 = swarm(marker('#ffb25a', 1.3), lamp(), 12, false); let u = 0, v = 0;
  for (let j = 0; j < 900 && (u < 30 || v < 12); j++) { const x = 36 + r() * 22, z = 22.5 + r() * 21, [y, d, on] = out(x, z); if (d < 0.7 || on < 0.05 || (z < 28.4 && x < 51) || (z > 39 && x < 49.5)) continue; const s = x + z < 78 ? 0.8 + r() * 0.9 : 0.4 + r() * 0.35; if (r() < 0.7 && u < 30) setAt(w1, u++, x, y - 0.05, z, s, r() * 6); else if (v < 12) setAt(w2, v++, x, y - 0.05, z, s * 0.85, r() * 6); } w1.count = u; w2.count = v; group.add(w1, w2);
  group.add(motes(150, () => [40 + r() * 15, 9.2, 26 + r() * 16, 0.05 + r() * 0.06, 0.05 + r() * 0.08, r() < 0.5 ? '#9ffff0' : '#c0b0ff'], [0.6, 3.4, 0.2], 1.3));
}

function scorpion(k) {
  const { group, r } = k, [x, y, z] = FIRE;
  const f = 'float y=p.y*.5+.5,q=ph;float a=fb(vec2(p.x*2.1+q,y*2.2-t*1.25)),b=fb(vec2(p.x*5.-q,y*4.4-t*2.3));float w=mix(.8,.05,pw(y,.7));float d=abs(p.x+(a-.5)*1.1*y+(b-.5)*.42*y)/w;float g=smoothstep(1.,.1,d)*smoothstep(1.,.5,y+(1.-a)*.42)*smoothstep(.0,.24,y-.35*p.x*p.x);vec3 c=mix(vec3(.75,.0,.06),vec3(2.3,.26,.1),smoothstep(.2,.8,g));c=mix(c,vec3(3.,1.35,.5),smoothstep(.72,1.,g)*(1.-y*.8));gl_FragColor=vec4(c*g*amp,1.);';
  for (const [dx, dy, dz, w, h, ph, amp] of [[0, 3.6, 0, 6.6, 8.4, 0, 1], [-1.5, 2.1, 0.7, 3.8, 5.2, 3.1, 0.75], [1.5, 1.9, -0.2, 3.6, 4.8, 7.7, 0.75], [0.3, 1.3, 0.9, 3.4, 3.6, 12.3, 0.8]]) group.add(fx(new THREE.Mesh(board(w, h, x + dx, y + dy - h * 0.075, z + dz), flame(f, { uniforms: { ph: { value: ph }, amp: { value: amp } }, head: 'uniform float ph,amp;' })), 2));
  group.add(fx(new THREE.Mesh(board(20, 17, x - 1.5, y + 1, z - 1.5), new THREE.MeshBasicMaterial(add({ map: dot(), color: lin('#ff2a1c').multiplyScalar(0.36) }))), -1));
  for (const [dx, dz, s, g] of [[0.1, 0.2, 7.4, 0.9], [-1.3, 0.9, 3.6, 1.3], [1.5, 0, 3.4, 1.3]]) group.add(fx(new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).translate(x + dx, y - 0.35, z + dz), new THREE.MeshBasicMaterial(add({ map: dot(), color: lin('#ff5a20').multiplyScalar(g) }))), 1));
  // 火の根もとの、赤く熱した岩
  shoal(k, x - 3.5, x + 3.3, z - 3.3, z + 3.1, y - 0.8, ['#2a0c20', '#b83c22'], glass({ line: '#ff6a3a', lit: 0.6, gain: 0.05, grid: 0, contour: 0.7, heat: 3.4, roughness: 0.95, clearcoat: 0 }), { stone: '#a03448', depth: 0.62, fall: 0.5 });
  group.add(motes(230, () => { const u = r() * 6.28, d = r() * 2.6; return [x + Math.cos(u) * d, y, z + Math.sin(u) * d, 0.1 + r() * 0.16, 0.05 + r() * 0.12, r() < 0.4 ? '#ffc060' : '#ff4a2a']; }, [0.8, 8.5, 0.6], 2.2));
  // 蠍のかたちに並ぶ赤い星
  const pts = [[-4.4, 5.2], [-3.9, 4.1], [-4.6, 3.1], [-3, 3.7], [-2.1, 3], [-1.4, 2.1], [-0.9, 0.9], [-0.5, -0.4], [0.3, -1.5], [1.5, -1.9], [2.5, -1.4], [2.8, -0.5], [2.3, 0.1]], P = pts.map(([u, v]) => new THREE.Vector3(x - 4.4, y + 3.4, z - 4.4).addScaledVector(RIGHT, u * 1.15).addScaledVector(UP, v)), s = new Pile();
  const link = (i, j) => { const d = P[j].clone().sub(P[i]), h = C(0.012, 0.012, d.length(), 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), o = P[i].clone().add(P[j]).multiplyScalar(0.5); s.add(h, ['#ff8a70', 0.75], o.x, o.y, o.z); };
  P.forEach((o, i) => s.add(S(i === 4 ? 0.2 : 0.085 + (i % 3) * 0.02, 12), [i === 4 ? '#ff4030' : '#ffc0a0', i === 4 ? 4 : 2.2], o.x, o.y, o.z)); for (const [i, j] of [[0, 1], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12]]) link(i, j); group.add(s.mesh(lamp(), false));
}

function cross(k, s) {
  const { group, r, anim } = k, [x, y, z] = CROSS;
  const f = 'float r=length(p),a=atan(p.y,p.x);float rr=(r-.66)*30.;float ring=exp(-rr*rr)*(.4+.8*fb(vec2(abs(a)*2.2,t*.12)));float g=exp(-r*3.4)*.55;vec3 c=vec3(.5,.76,1.)*(ring*.55+g);float o=.1;for(int i=0;i<5;i++){vec2 q=i==0?vec2(0.,.42):i==1?vec2(0.,-.46):i==2?vec2(-.27,.1):i==3?vec2(.27,.13):vec2(0.);if(i<4){vec2 d=p-q;float m=exp(-dot(d,d)*1500.)*3.+exp(-dot(d,d)*160.)*.4+exp(-abs(d.x)*90.-abs(d.y)*13.)*.7+exp(-abs(d.y)*90.-abs(d.x)*13.)*.7;c+=vec3(.86,.94,1.)*m*(.85+.15*sin(t*2.+float(i)*2.));}}float l=smoothstep(.006,.002,abs(p.x))*step(-.46,p.y)*step(p.y,.42)+smoothstep(.006,.002,abs(p.y-.115-p.x*.055))*step(abs(p.x),.27);c+=vec3(.6,.85,1.)*l*.55;gl_FragColor=vec4(c*smoothstep(1.,.85,r),1.);';
  group.add(fx(new THREE.Mesh(board(6.6, 6.6, x, y, z), flame(f)), 2));
  // 皿を囲む、灯をかかげた三角標
  const w = swarm(marker('#cfeaff', 1.2), lamp(), 18, false); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, q = 4.1 + (i % 2) * 0.7, X = 32.6 + Math.cos(a) * q, Z = 47 + Math.sin(a) * q; if (Math.abs(a) < 0.35 || a > 5.95) { setAt(w, i, 0, -99, 0, 0.01); continue; } setAt(w, i, X, 2.2 - (X + Z > 79.6 ? 0.7 : -0.3), Z, X + Z > 79.6 ? 0.45 : 0.95, i); } group.add(w);
  // 坂の下に浮かぶ、すすきの小島
  const isle = glass({ line: '#bfeaff', lit: 0.5, gain: 0.3, grid: 0, contour: 0.6, grain: 2, roughness: 0.92, clearcoat: 0 }), grass = [], lamps = swarm(marker('#cfeaff', 1.2), lamp(), 16, false); let n = 0;
  for (const [X, Y, Z, q] of [[46.6, 1, 44.4, 2.1], [36.7, -0.5, 49.8, 2.4], [34.1, -2, 45, 1.9], [23.5, -3, 47.9, 2.7]]) {
    const top = shoal(k, X - q, X + q, Z - q * 0.85, Z + q * 0.85, Y, ['#4a62c0', '#a8c4f8'], isle, { depth: 0.55, fall: 0.32 });
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = q * 0.62 * Math.sqrt(r()), px = X + Math.cos(a) * d, pz = Z + Math.sin(a) * d * 0.85; grass.push([px, top(px, pz)[0], pz, 0.4 + r() * 0.35]); if (i % 4 === 0) setAt(lamps, n++, px, top(px, pz)[0] - 0.05, pz, 0.6 + r() * 0.35, r() * 6); }
  }
  lamps.count = n; group.add(lamps); reeds(k, grass);
  group.add(motes(190, () => { const a = r() * 6.28, q = 1 + r() * 5; return [32.6 + Math.cos(a) * q, 1.6, 47 + Math.sin(a) * q, 0.06 + r() * 0.08, 0.05 + r() * 0.1, r() < 0.25 ? '#ffd9a0' : '#bfe6ff']; }, [0, 6.5, 0], 1.5));
}

function deepSky(k) {
  const { fixed, r, lv, anim } = k, path = lv.sheets.flatMap((s) => s.pts.filter((_, n) => n % 60 === 0)).concat([[2.5, 0, 22], [2.5, 7, 11], [37, 11, 20], [45, 11, 24]]);
  const cloud = new Pile(), blob = (x, y, z, w, h, c, a) => cloud.add(board(w, h, x, y, z), [c, a]);
  for (const [x, y, z, w, h, c, a] of [[-6, -6, 12, 26, 14, '#2457d8', 0.4], [10, -9, 24, 24, 13, '#1f9fb4', 0.32], [2, 9, 2, 18, 22, '#4a7cff', 0.34], [9, 7, 9, 30, 13, '#36b8d8', 0.34], [20, 5, 9, 26, 16, '#5a50e8', 0.42], [22, 3, 24, 26, 13, '#2fb4c8', 0.34], [32, 4, 14, 24, 14, '#6a4cd8', 0.4], [40, 3, 14, 26, 15, '#3f7cf0', 0.36], [48, 2, 20, 26, 14, '#c88a3a', 0.24], [44, 0, 30, 28, 16, '#6a58f0', 0.42], [55, 2, 32, 24, 18, '#28a89c', 0.3], [40, -4, 38, 24, 14, '#d02c50', 0.4], [48, -5, 48, 24, 14, '#8a2478', 0.36], [30, -6, 40, 26, 16, '#4f7cf0', 0.42], [26, -7, 50, 24, 14, '#6fb8ff', 0.34], [38, -8, 54, 24, 12, '#5a4ad8', 0.36]]) for (let i = 0; i < 5; i++) blob(x + (r() - 0.5) * 9, y + (r() - 0.5) * 4, z + (r() - 0.5) * 9, w * (0.4 + r() * 0.6), h * (0.35 + r() * 0.6), c, a * (0.3 + r() * 0.45));
  fixed.add(fx(cloud.mesh(new THREE.MeshBasicMaterial(add({ map: dot(), vertexColors: true, fog: false, depthTest: true })), false), -6));
  for (const [n, lo, hi, size, gain] of [[1500, 9, 24, 0.17, 0.8], [900, 4, 12, 0.2, 1.1], [260, 2.5, 7, 0.36, 1.5]]) {
    const p = [], c = [], q = new THREE.Color(); for (let i = 0; i < n; i++) { const b = path[(r() * path.length) | 0]; p.push(b[0] + (r() - 0.5) * 34, b[1] - lo - r() * (hi - lo), b[2] + (r() - 0.5) * 34); q.set(['#dfeaff', '#9fd8ff', '#ffe0b0', '#ffffff', '#b8a8ff'][(r() * 5) | 0]).multiplyScalar(gain * (0.25 + r() ** 3 * 1.6)); c.push(q.r, q.g, q.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); fixed.add(fx(new THREE.Points(g, new THREE.PointsMaterial(add({ map: dot(), size, vertexColors: true, fog: false }))), -5));
  }
}

const COLD = { sun: '#dfe6ff', rim: '#7fb4ff', haze: '#343a9a' };
export default {
  ground: -12, dust: [0.12, 0.35, '#cfeaff'], trim: { color: '#000', emissive: '#8ff0e0', emissiveIntensity: 1.5 }, skirt: 0.5, thick: 0.22,
  floor: { main: ['#5a68c0', '#4a57ac'], table: ['#a3a6dc', '#878bc8'], cloth: ['#8b9ae8', '#7482d4'] },
  mat(n) {
    if (n === 'table' || n === 'bridge') { const t = tex('cobble'); return glass({ map: t, bumpMap: t, bumpScale: 1.6, line: '#9fe8ff', lit: 0.45, gain: 0.12, deep: 0.8, roughness: 0.5, clearcoat: 0.5 }); }
    if (n === 'sand') return glass({ line: '#7fd8ff', lit: 1.1, gain: 0.5, grid: 0.35, contour: 1, grain: 3.4, roughness: 0.3 });
    if (n === 'cloth') return glass({ line: '#ffe0b0', lit: 0.9, gain: 0.8, deep: 2.2 });
    if (n === 'meadow') return glass({ line: '#8ff5dc', lit: 0.8, gain: 0.45, grid: 0, contour: 1, grain: 1, roughness: 0.85, clearcoat: 0 });
    if (n === 'ember') return glass({ line: '#ffd0b0', lit: 0.8, gain: 0.7, deep: 2.4, grid: 1, heat: 1, roughness: 0.55, clearcoat: 0.25 });
    if (n === 'cross') return glass({ line: '#dff4ff', lit: 1, gain: 0.8, deep: 2, grid: 0, contour: 1, grain: 1.6 });
    return glass({});
  },
  side: (n) => phys({ color: { sand: '#7f9ae0', meadow: '#1f5a78', ember: '#4a1838', cross: '#5f86d8', table: '#4a5098', bridge: '#8088cc' }[n] || '#2c3c90', roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide, emissive: lin(n === 'ember' ? '#5a0c18' : '#16206a'), emissiveIntensity: 0.5 }),
  paint(s, u, v, [x, y, z]) {
    if (s.skin === 'sand') { const k = 0.5 + 0.5 * Math.sin(x * 2.5 + z * 0.6); return '#' + lin('#7f9be0').lerp(lin('#eef6ff'), k * 0.9).getHexString(); }
    if (s.skin === 'meadow') { const h = sat((y - 10.62 + (z - 28.5) * 0.115) / 0.85), k = 0.5 + 0.5 * Math.sin(x * 1.25 + Math.sin(z * 0.9) * 1.5) * Math.sin(z * 1.45 + x * 0.5); return '#' + lin('#163f86').lerp(lin('#1f8f94'), k).lerp(lin('#a6f0c0'), h * 0.85).getHexString(); }
    if (s.skin === 'ember') return emberBase(u);
    if (s.skin === 'cross') return '#' + lin('#f2f8ff').lerp(lin('#5f8ae6'), sat(Math.hypot(x - 32.6, z - 47) / 3.1)).getHexString();
    return '#a3a6dc';
  },
  sheet(s, kit) {
    const o = new THREE.Group();
    if (s.skin === 'river') { const w = sheetMesh(s, water({ half: 1.95, body: 0.66, gain: 1.15, a: '#1262d0' }), phys({ visible: false }), kit.anim, 0.05); w.remove(w.children[1]); w.children[0].castShadow = false; fx(w.children[0], 1); o.add(w, edges(s, '#a8fff0', 1.9, 0.05)); return o; }
    o.add(sheetMesh(s, kit.matOf(s.skin), this.side(s.skin), kit.anim, 0.22, (u, v, p) => this.paint(s, u, v, p)));
    if (s.skin === 'sand') o.add(edges(s, '#cfeaff', 1.3, 0.04)); if (s.skin === 'ember') o.add(edges(s, emberTone, 2.2, 0.05)); if (s.skin === 'bridge') o.add(edges(s, '#9fe8ff', 1.2, 0.035));
    if (s.skin === 'meadow') { const p = new Pile(), q = []; for (let i = 0; i <= 160; i++) { const k = i / 40, a = k < 1 ? [k, 0] : k < 2 ? [1, k - 1] : k < 3 ? [3 - k, 1] : [0, 4 - k]; const [x, y, z] = s.at(...a); q.push(new THREE.Vector3(x, y + 0.02, z)); } p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 320, 0.04, 6), ['#8ff5e0', 1.4]); o.add(p.mesh(lamp(), false)); }
    if (s.skin === 'cross') { const p = new Pile(), q = []; for (let i = 0; i <= 72; i++) { const [x, y, z] = s.at(i / 72, 1); q.push(new THREE.Vector3(x, y + 0.02, z)); } p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 144, 0.045, 6), ['#dff4ff', 1.8]); o.add(p.mesh(lamp(), false)); }
    return o;
  },
  rail: { color: '#e6ecff', roughness: 0.12, clearcoat: 1, emissive: lin('#6f9cff'), emissiveIntensity: 0.45 },
  float: () => null,
  mover: (m, kit) => (m.type === 'tray' ? train(m, kit) : m.type === 'disc' ? wheelDisc(m, kit) : null),
  check(c, i, { anim }) {
    const o = new THREE.Group(), m = new THREE.MeshBasicMaterial({ vertexColors: true }), g = marker('#ffffff', 1), alongX = i !== 3 && i !== 2;
    for (const e of [0, 1]) { const q = new THREE.Mesh(g, m); if (i === 1) q.position.set(c.x - 0.6 + e * (c.w + 1), c.h, c.z - 0.6); else if (alongX) q.position.set(c.x + c.w / 2, c.h + 0.1 - e * 0.3, c.z - 0.75 + e * (c.d + 1.5)); else q.position.set(c.x - 0.45 + e * (c.w + 0.9), c.h, c.z + c.d / 2); q.scale.setScalar(e && i !== 1 && alongX ? 0.45 : 0.62); o.add(q); }
    anim.push((t, w) => { const on = w.checkIndex >= i; m.color.set(on ? '#8ffff0' : '#8a94d8').multiplyScalar(on ? 2.2 : 0.7 + 0.25 * Math.sin(t * 3)); }); return o;
  },
  goal(G, { anim }) {
    const o = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, p = new Pile(); for (const [q, k] of [[1.05, 2], [0.62, 1.6]]) p.add(R(q, 0.028, 64), ['#eaf8ff', k], x, G.h + 0.05 + 0.062 * q * q, z, { rx: Math.PI / 2 }); for (let i = 0; i < 16; i++) p.add(B(0.02, 0.02, 0.26), ['#eaf8ff', 1.8], x + Math.cos(i * 0.3927) * 0.84, G.h + 0.09, z + Math.sin(i * 0.3927) * 0.84, { ry: Math.PI / 2 - i * 0.3927 }); o.add(p.mesh(lamp(), false));
    const m = flame('float y=p.y*.5+.5,s=fb(vec2(abs(p.x)*7.,y*2.-t*.35));gl_FragColor=vec4(mix(vec3(.35,.62,1.),vec3(.95,1.,1.),smoothstep(.45,.8,s))*(.1+.42*smoothstep(.4,.85,s))*pw(1.-y,1.3)*pw(abs(dot(n,v)),1.3),1.);'); for (const [q, h] of [[1.05, 9], [0.5, 11]]) { const c = fx(new THREE.Mesh(C(q * 1.1, q, h, 40, true), m), 3); c.position.set(x, G.h + h / 2, z); o.add(c); } return o;
  },
  // 銀の線で星をたどる、黒曜石の星図
  sky(g, W, H, r, glow, disc) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) { const t = r(), o = (r() + r() - 1) * 230; glow(t * W, H * (0.16 + t * 0.62) + Math.sin(t * 5) * 90 + o, 90 + r() * 220, ['70,96,235', '52,150,225', '110,84,225', '70,190,215'][i % 4], 0.13, 0.55); }
    for (let i = 0; i < 2300; i++) { const t = r(), o = (r() + r() + r() - 1.5) * 330; disc(t * W, H * (0.16 + t * 0.62) + Math.sin(t * 5) * 90 + o, 0.4 + r() ** 7 * 2.4, `rgba(${i % 5 ? '218,232,255' : '255,222,178'},${0.2 + r() * 0.6})`); }
    g.strokeStyle = 'rgba(170,200,255,.13)'; g.lineWidth = 1.2; for (let i = 1; i < 9; i++) { g.beginPath(); g.arc(W * 0.24, H * 1.12, i * 150, 0, 7); g.stroke(); } for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.beginPath(); g.moveTo(W * 0.24 + Math.cos(a) * 150, H * 1.12 + Math.sin(a) * 150); g.lineTo(W * 0.24 + Math.cos(a) * 1500, H * 1.12 + Math.sin(a) * 1500); g.stroke(); }
    for (let n = 0; n < 9; n++) { let x = W * (0.08 + r() * 0.84), y = H * (0.08 + r() * 0.8), a = r() * 6; g.strokeStyle = 'rgba(180,220,255,.3)'; g.lineWidth = 1.3; for (let i = 0; i < 5; i++) { const u = x + Math.cos(a) * (50 + r() * 60), v = y + Math.sin(a) * (40 + r() * 50); g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); disc(x, y, 2.6 + r() * 1.6, 'rgba(230,242,255,.95)'); glow(x, y, 14, '150,205,255', 0.6); x = u; y = v; a += (r() - 0.5) * 2.2; } disc(x, y, 3, 'rgba(230,242,255,.95)'); }
    g.globalCompositeOperation = 'source-over';
  },
  build(k) {
    const { anim, lv, r } = k, by = (n) => lv.sheets.find((s) => s.skin === n);
    anim.push((t, w) => { T.value = t; PX.value = innerHeight * Math.min(devicePixelRatio, 2) * 0.5; BALL.value.set(w.ball.x, w.ball.y, w.ball.z); });
    deepSky(k); town(k); pillar(k); shore(k); milky(k, by('river')); railway(k); albireo(k); meadow(k, by('meadow')); scorpion(k); cross(k, by('cross'));
  },
  mood(t, w, { sun, fill, rim, haze, bloom, dt }) {
    const b = w.ball, k = 1 - Math.exp(-2.5 * (dt || 0.016)), fire = step(37.5, 41, b.z) * step(37, 41, b.x), low = step(7, 2, b.y) * step(24, 12, b.x), end = step(39, 35, b.x) * step(43, 45, b.z), field = step(26.5, 29, b.z) * (1 - fire) * (1 - end);
    const c = (a, list) => { C1.set(a); for (const [q, v] of list) C1.lerp(C2.set(q), v); return C1; };
    sun.color.lerp(c(COLD.sun, [['#ffe2c8', low * 0.5], ['#e8dcff', field * 0.4], ['#ff8a6a', fire * 0.85]]), k); rim.color.lerp(c(COLD.rim, [['#ffb070', low * 0.6], ['#6ff0d8', field * 0.6], ['#ff2a1a', fire], ['#bfe4ff', end]]), k); haze.color.lerp(c(COLD.haze, [['#26327e', low], ['#3a3a9c', field], ['#54163a', fire], ['#3f62b8', end]]), k);
    rim.intensity += (1.5 + fire * 2.2 - rim.intensity) * k; fill.color.lerp(c('#8f9cff', [['#ff7a5a', fire * 0.7]]), k); fill.groundColor.lerp(c('#2c3a9a', [['#7a1a2a', fire]]), k); fill.intensity += (0.9 - fill.intensity) * k; bloom.strength += (0.42 + fire * 0.14 + end * 0.1 - bloom.strength) * k;
  },
};
const C1 = new THREE.Color(), C2 = new THREE.Color();
