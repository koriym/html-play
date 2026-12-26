// 「光と蒸気と嵐」の見た目。物の輪郭は画面全体の筆で溶かし、玉のまわりだけ残す。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (s) => { s = clamp(s); return s * s * (3 - 2 * s); };
const made = {};
const once = (k, f) => made[k] || (made[k] = f());
const col = new THREE.Color();
const pick = (r, list) => list[Math.floor(r() * list.length)];
// 画面に正対する向き
const FACING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new V3(1, 0.98, 1), new V3(), new V3(0, 1, 0)));
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

// ───── 絵の具
function dab(g, x, y, a, len, wid, c, alpha = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = alpha;
  g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = wid;
  g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(0, -wid * 0.6, len / 2, 0); g.stroke();
  g.globalAlpha = alpha * 0.5; g.lineWidth = wid * 0.22;
  g.beginPath(); g.moveTo(-len / 2.4, -wid * 0.28); g.quadraticCurveTo(0, -wid * 0.9, len / 2.4, -wid * 0.24); g.stroke();
  g.restore();
}
// 端をまたぐ筆は反対側にも描き、継ぎ目をなくす
function strokes(g, s, r, n, cols, a, len, wid, alpha = 0.85) {
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, q = a + (r() - 0.5) * 0.5, L = len * (0.5 + r()), W = wid * (0.5 + r()), c = pick(r, cols);
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) if (Math.abs(x + dx - s / 2) < s / 2 + L && Math.abs(y + dy - s / 2) < s / 2 + L) dab(g, x + dx, y + dy, q, L, W, c, alpha);
  }
}
const paintTex = (name, base, cols, o = {}) => once('t' + name, () => canvasTex(512, (g, s) => {
  const r = rng(name.length * 331 + 7); g.fillStyle = base; g.fillRect(0, 0, s, s);
  strokes(g, s, r, o.n || 500, cols, o.a || 0, o.len || 60, o.wid || 16);
  o.lines?.(g, s, r);
}));
const planks = (step, c) => (g, s) => { g.strokeStyle = c; g.lineWidth = 4; g.globalAlpha = 0.6; for (let y = 0; y <= s; y += s / step) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); } g.globalAlpha = 1; };
// 床の色は場所の光: 港は淡い金と白、吹雪は濡れた灰緑、橋は青灰、川は赤銅、終わりは白金
const FLOOR = {
  station: ['#d4c8a4', ['#ece4c8', '#bcac84', '#f8f2dc', '#c8bc98'], { lines: planks(4, '#8c7c5c') }],
  plank: ['#c0b28c', ['#dcd0ac', '#a09270', '#f0e8cc', '#b4a680'], { a: 0, len: 110, wid: 10, lines: planks(8, '#746448') }],
  deck: ['#587a5c', ['#7a9c7c', '#3a5640', '#a8c4a4', '#64886a'], { len: 90, wid: 12, lines: planks(8, '#24382a') }],
  parlor: ['#547458', ['#749478', '#38543c', '#9cb89c', '#608064'], { len: 90, wid: 12, lines: planks(8, '#24382a') }],
  nest: ['#7c8c7c', ['#a0b09c', '#5c6c60', '#d4d8c0', '#8c9884'], { a: 0.8, lines: planks(6, '#44503c') }],
  tower: ['#54667c', ['#7c90a8', '#384658', '#b4c4d8', '#647890'], { a: 1.57, len: 80, wid: 14, lines: planks(4, '#283444') }],
  ice: ['#7c98b0', ['#c0d4e4', '#506c84', '#98b0c4', '#e4ecf4'], { a: 1.57, len: 90, wid: 8 }],
  court: ['#5c6c80', ['#8496ac', '#404e60', '#bcc8d8', '#6c7c90'], { lines: planks(4, '#2c3848') }],
  chute: ['#4c2a26', ['#743c30', '#301814', '#b4745c', '#582c22', '#283430'], { a: 0, len: 130, wid: 14 }],
  fair: ['#542c26', ['#804434', '#341c16', '#b87c60', '#643026'], { lines: planks(4, '#2c100c') }],
  cloud: ['#e4dcc8', ['#fffaec', '#ccc0a4', '#ffffff', '#d8d0c0'], { len: 90, wid: 20 }],
  glow: ['#e8e0c8', ['#fffcf0', '#d0c4a4', '#ffffff', '#ece0bc'], { len: 130, wid: 16 }],
};
// 玉の奥へ行くほど霧にほどける。玉のまわりは元の色と縁のまま
function misty(shader) {
  shader.uniforms.uBall = water.uBall; shader.uniforms.uHaze = water.uHaze;
  shader.vertexShader = 'varying vec3 vMist;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vec4 mw=vec4(transformed,1.);
#ifdef USE_INSTANCING
mw=instanceMatrix*mw;
#endif
vMist=(modelMatrix*mw).xyz;`);
  shader.fragmentShader = 'uniform vec3 uBall,uHaze;varying vec3 vMist;\n' + shader.fragmentShader.replace('#include <tonemapping_fragment>', `vec2 off=uBall.xz-vMist.xz;
float far=smoothstep(2.6,8.5,dot(off,vec2(.707)))*.82+smoothstep(6.,13.,length(off))*.4;
gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,clamp(far,0.,.9));
#include <tonemapping_fragment>`);
}
function floorMat(name) {
  return once('f' + name, () => {
    const [base, cols, o] = FLOOR[name] || FLOOR.station, map = paintTex(name, base, cols, o);
    const glow = name === 'glow' || name === 'cloud';
    return phys({ onBeforeCompile: misty, map, bumpMap: map, bumpScale: 2.2, vertexColors: true, roughness: name === 'ice' ? 0.12 : name === 'tower' ? 0.38 : 0.6, clearcoat: name === 'tower' || name === 'ice' ? 0.8 : 0.15, clearcoatRoughness: 0.25, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: glow ? 0.32 : 0.16 });
  });
}
const sideMat = (name) => {
  const hex = { station: '#8c7c5c', plank: '#4c4030', deck: '#2c3830', parlor: '#2c3830', nest: '#3c4838', tower: '#283040', ice: '#283040', court: '#384454', chute: '#501c14', fair: '#501c14', cloud: '#a89878', glow: '#a89878' }[name] || '#6c5440';
  return once('s' + hex, () => phys({ onBeforeCompile: misty, color: hex, map: paintTex('side', '#c8c0b4', ['#ffffff', '#8c8478', '#e8e0d0'], { a: 1.5 }), roughness: 0.7, side: THREE.DoubleSide }));
};

// 頂点に色を持つ部品をまとめる道具
function part(g, hex, pos, rot, scale) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count, c = new Float32Array(n * 3); col.set(hex);
  for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (scale) g.scale(...scale);
  if (rot) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
  if (pos) g.translate(...pos);
  return g;
}
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const orb = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
// 2 点をつなぐ棒
function stick(a, b, r0, hex, r1 = r0, n = 6) {
  const d = new V3(...b).sub(new V3(...a)), g = pole(r1, r0, d.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
  return part(g, hex, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
}
const painted = () => once('painted', () => {
  const t = paintTex('grain', '#d8d4cc', ['#ffffff', '#a8a098', '#f0ece4'], { len: 50, wid: 12 });
  return phys({ vertexColors: true, map: t, bumpMap: t, bumpScale: 1.5, roughness: 0.62, side: THREE.DoubleSide });
});
function joined(list, mat = painted()) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; return m; }

// 風をはらんだ帆。縁は少し破れる
function sail(w, h, belly, hex, pos, yaw, tear = 0) {
  const g = new THREE.PlaneGeometry(w, h, 8, 8), p = g.attributes.position, r = rng(Math.round(w * 97 + h * 13 + pos[0] * 7 + pos[2]));
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5;
    p.setZ(i, belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.1)));
    if (v < 0.01) p.setY(i, p.getY(i) + Math.sin(u * 9) * 0.08 + r() * tear * h);
  }
  g.computeVertexNormals();
  return part(g, hex, pos, [0, yaw, 0]);
}

// ───── 画面に正対する筆の板（雪・蒸気・光の粒）
const blotTex = () => once('blot', () => {
  const t = canvasTex(128, (g, s) => {
    const r = rng(5); g.clearRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { const a = r() * TAU, d = r() ** 1.6 * s * 0.34, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d * 0.7; const q = g.createRadialGradient(x, y, 0, x, y, s * 0.15); q.addColorStop(0, 'rgba(255,255,255,0.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
});
function puffs(n, hex, o = {}) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blotTex(), color: hex, transparent: true, opacity: o.opacity ?? 0.8, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }), n);
  m.frustumCulled = false; fx(m);
  const d = new THREE.Object3D(), Z = new V3(0, 0, 1), q = new THREE.Quaternion();
  m.put = (i, x, y, z, sx, sy = sx, roll = 0) => { d.position.set(x, y, z); d.quaternion.copy(FACING).multiply(q.setFromAxisAngle(Z, roll)); d.scale.set(sx, sy, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); };
  m.done = () => { m.instanceMatrix.needsUpdate = true; };
  return m;
}
// にじんだ光の円
function halo(hex, size, pos, opacity = 1) {
  const t = once('halo', () => { const q = canvasTex(256, (g, s) => { const k = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.18, 'rgba(255,255,255,0.75)'); k.addColorStop(0.5, 'rgba(255,255,255,0.22)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); }); q.wrapS = q.wrapT = THREE.ClampToEdgeWrapping; return q; });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, color: hex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.position.set(...pos); m.quaternion.copy(FACING); return fx(m);
}

// ───── 水と空の面。色は場所で混ぜ、筆の帯はシェーダーで置く
const NOISE = `float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`;
const water = { uT: { value: 0 }, uBall: { value: new V3() }, uHaze: { value: new THREE.Color() } };
// 場所の中心と、水の暗い色・中の色・光る色・波の高さ
const SEAS = [
  [[24, 36], '#5c5c50', '#b09c70', '#fff4cc', 0.05],
  [[11, 26], '#2c3c48', '#6c7c84', '#e8ecea', 0.62],
  [[8, 10], '#22303c', '#58686c', '#f0e4bc', 0.7],
  [[5, -7], '#38342e', '#706a60', '#cfc4aa', 0.34],
  [[-18, -17], '#6c1c14', '#d8562a', '#ffd470', 0.14],
  [[-34, -28], '#d09440', '#f8d888', '#fffdf0', 0.12],
];
function sea(x, z, w, d, y, n, m, ragged = 0) {
  const g = new THREE.PlaneGeometry(w, d, n, m).rotateX(-Math.PI / 2).translate(x, y, z);
  const zone = SEAS.map(([c, a, b, h, amp], i) => `{vec2 o=p.xz-vec2(${c[0].toFixed(1)},${c[1].toFixed(1)});float k=1./pow(dot(o,o)+30.,2.);s+=k;dk+=k*uA[${i}];md+=k*uB[${i}];hi+=k*uC[${i}];am+=k*${amp.toFixed(2)};}`).join('\n');
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...water, uBox: { value: new THREE.Vector4(x, z, w / 2, ragged ? d / 2 : 1e4) }, uA: { value: SEAS.map((q) => lin(q[1])) }, uB: { value: SEAS.map((q) => lin(q[2])) }, uC: { value: SEAS.map((q) => lin(q[3])) } },
    vertexShader: `uniform float uT;uniform vec3 uA[6],uB[6],uC[6];varying vec3 vp,vd,vm,vh;varying float vw;
void main(){vec3 p=position;float s=0.,am=0.;vec3 dk=vec3(0),md=vec3(0),hi=vec3(0);
${zone}
vd=dk/s;vm=md/s;vh=hi/s;am/=s;
vec2 o=p.xz-vec2(4.,24.);float r=length(o),a=atan(o.y,o.x);
float eddy=sin(a*3.+r*.9-uT*1.6)*exp(-r*r/260.);
float wv=sin(p.x*.8+uT*1.1)*.45+sin(p.z*.63-uT*.9+p.x*.3)*.4+sin((p.x+p.z)*1.7+uT*2.1)*.15+eddy*.8;
vw=wv;p.y+=wv*am;vp=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uT;uniform vec4 uBox;uniform vec3 uBall,uHaze;varying vec3 vp,vd,vm,vh;varying float vw;
${NOISE}
void main(){vec2 p=vp.xz;
vec2 e=abs(p-uBox.xy)/uBox.zw;if(uBox.w<1e3&&max(e.x,e.y)+noise(p*.7)*.3+noise(p*3.)*.12>1.12)discard;
vec2 o=p-vec2(4.,24.);float r=length(o),k=exp(-r*r/220.),a=atan(o.y,o.x);
vec2 q=mix(vec2(p.x-p.y,p.x+p.y)*.7,vec2(a*9.+r*.8-uT*.7,r*1.3),step(.3,k));
q+=vec2(noise(p*.5),noise(p*.5+7.))*1.6;
float st=noise(vec2(q.x*.22-uT*.13,q.y*1.5)),st2=noise(vec2(q.x*.55+uT*.18,q.y*3.));
st2=mix(st2,noise(vec2(q.x*1.3+uT*.4,q.y*7.)),1.-smoothstep(3.,7.,distance(p,uBall.xz)));
vec3 c=mix(vd,vm,smoothstep(.22,.74,st+vw*.22));
c=mix(c,vh,smoothstep(.68,.9,st2+vw*.2)*.85);
c=mix(c,vd*.7,smoothstep(.34,.12,st2)*.6);
c=mix(c,uHaze,smoothstep(9.,30.,distance(p,uBall.xz))*.85);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, mat); o.frustumCulled = false; return o;
}

// ───── 仕掛け
function mover(m, kit) {
  const o = new THREE.Group();
  if (m.type === 'tray') return oldship(m, kit);
  if (m.skin === 'barrel') {
    const list = [], n = 14;
    list.push(part(new THREE.LatheGeometry([[0, -0.3], [0.33, -0.3], [0.42, 0], [0.33, 0.3], [0, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), n), '#8c4c28', null, [0, 0, 0]));
    for (const y of [-0.22, 0.22]) list.push(part(new THREE.TorusGeometry(0.37, 0.035, 6, n), '#e8c060', [0, y, 0], [Math.PI / 2, 0, 0]));
    const drum = joined(list); drum.rotation.x = Math.PI / 2;
    const spin = new THREE.Group(); spin.add(drum); o.add(spin);
    let px = m.px;
    kit.anim.push(() => { o.position.set(m.px, m.py + 0.4, m.pz); if (Math.abs(m.px - px) < 1) spin.rotation.z -= (m.px - px) / 0.4; px = m.px; });
    return o;
  }
  const list = [];
  if (m.skin === 'bollard') list.push(part(pole(0.18, 0.26, 0.5, 12), '#3c342c', [0, 0.25, 0]), part(orb(0.24, 12, 8), '#e8b450', [0, 0.52, 0], null, [1, 0.6, 1]), part(new THREE.TorusGeometry(0.27, 0.06, 6, 16), '#c8a470', [0, 0.14, 0], [Math.PI / 2, 0, 0]));
  else if (m.skin === 'mast') list.push(part(pole(0.3, 0.38, 1.3, 14), '#5c3820', [0, 0.65, 0]), part(new THREE.TorusGeometry(0.42, 0.09, 6, 18), '#d8b47c', [0, 0.25, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.4, 0.09, 6, 18), '#c0985c', [0, 0.42, 0], [Math.PI / 2, 0, 0]));
  else list.push(part(pole(0.08, 0.13, 1.2, 8), '#2c2824', [0, 0.6, 0]), part(block(0.34, 0.34, 0.34), '#ffb040', [0, 1.3, 0]), part(pole(0.0, 0.3, 0.22, 4), '#2c2824', [0, 1.6, 0]), part(pole(0.3, 0.34, 0.14, 10), '#3c3430', [0, 0.07, 0]));
  o.add(joined(list));
  if (m.skin === 'signal') { const h = halo('#ff9830', 1.7, [0, 1.3, 0], 0.7); o.add(h); }
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
}

// 曳かれる古い帆船。淡い帆の大きな船と、前で煙を吐く小さな黒い曳き船
function oldship(m, kit) {
  const o = new THREE.Group(), list = [], W = m.hd;
  list.push(part(block(m.hw * 2, 0.14, W * 2), '#a85438', [0, -0.07, 0]));
  for (const s of [-1, 1]) list.push(part(block(m.hw * 2 + 0.2, 0.55, 0.16), '#e8cca0', [0, 0.14, s * (W + 0.1)]), part(block(m.hw * 2 + 0.2, 0.09, 0.2), '#8c3c24', [0, 0.44, s * (W + 0.1)]), part(block(m.hw * 2, 0.6, 0.3), '#4c2a1c', [0, -0.45, s * (W - 0.05)]));
  for (const s of [-1, 1]) {
    // 反り上がる舳先と艫
    const g = new THREE.CylinderGeometry(0.02, W + 0.2, 1.3, 3, 1, false, 0, Math.PI);
    list.push(part(g, s < 0 ? '#d8b890' : '#7c4028', [s * (m.hw + 0.62), -0.2, 0], [0, 0, -s * Math.PI / 2], [1, 0.55, 1]));
  }
  // 帆柱と帆は奥の舷に立てて、玉を隠さない
  const zz = -W - 0.35;
  for (const [x, h] of [[-0.75, 4.2], [0.55, 5]]) {
    list.push(stick([x, -0.4, zz], [x, h, zz], 0.08, '#d8b888', 0.035));
    for (const [y, w, hh] of [[1.55, 1.5, 1.1], [2.75, 1.2, 0.9], [3.7, 0.8, 0.65]]) if (y < h - 0.3) list.push(sail(w, hh, 0.3, '#fff4dc', [x, y, zz], 0.5, 0.12), stick([x - w / 2, y + hh / 2, zz - 0.2], [x + w / 2, y + hh / 2, zz + 0.2], 0.03, '#a87c50'));
  }
  const ship = joined(list); o.add(ship);
  const tug = joined([part(block(1.5, 0.45, 0.7), '#221816', [0, -0.45, 0]), part(block(0.6, 0.35, 0.45), '#3c2820', [0.2, -0.1, 0]), part(pole(0.1, 0.13, 0.9, 10), '#1c1210', [-0.25, 0.3, 0]), part(new THREE.TorusGeometry(0.28, 0.08, 6, 14), '#8c2c1c', [0, -0.45, 0.42]), part(new THREE.TorusGeometry(0.28, 0.08, 6, 14), '#8c2c1c', [0, -0.45, -0.42])]);
  tug.position.set(-m.hw - 2.1, 0, -0.5); o.add(tug);
  const rope = joined([stick([-m.hw - 0.9, -0.05, 0], [-m.hw - 1.6, -0.3, -0.4], 0.02, '#4c3424')]); o.add(rope);
  const smoke = puffs(16, '#4c2c28', { opacity: 0.75 }), flame = halo('#ff7018', 1.6, [-m.hw - 2.35, 0.85, -0.5], 0.9); o.add(smoke, flame);
  const hand = halo('#ffe0a0', 1.1, [m.hw + 0.3, 0.9, -W], 0.8); o.add(hand);
  kit.anim.push((t) => {
    o.position.set(m.px, m.py + 0.02 * Math.sin(t * 2), m.pz);
    for (let i = 0; i < 16; i++) { const a = (i / 16 + t * 0.35) % 1; smoke.put(i, -m.hw - 2.35 + a * 3.2, 0.8 + a * 2.6 + Math.sin(i * 3 + t) * 0.12, -0.5 - a * 1.4, 0.4 + a * 1.9, 0.3 + a * 1.2, i); }
    smoke.done(); flame.scale.setScalar(1 + 0.18 * Math.sin(t * 17));
  });
  return o;
}

// 通過点は船の灯。通ると明るくなる
function check(c, i, kit) {
  const x = c.x + 0.16, z = c.z + 0.16, g = new THREE.Group();
  g.add(joined([stick([x, c.h, z], [x, c.h + 1.5, z], 0.06, '#3c2c20', 0.04), stick([x, c.h + 1.5, z], [x + 0.35, c.h + 1.62, z + 0.35], 0.035, '#3c2c20'), part(pole(0.17, 0.12, 0.08, 8), '#e8b860', [x + 0.35, c.h + 1.5, z + 0.35]), part(pole(0.1, 0.17, 0.08, 8), '#e8b860', [x + 0.35, c.h + 1.16, z + 0.35])]));
  const m = new THREE.MeshBasicMaterial({ color: '#8c6c48' }), glass = new THREE.Mesh(pole(0.11, 0.11, 0.26, 8), m); glass.position.set(x + 0.35, c.h + 1.33, z + 0.35);
  const h = halo('#ffc050', 2.4, [x + 0.35, c.h + 1.33, z + 0.35]); g.add(glass, h);
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.color.set(on ? '#fff4c0' : '#8c6c48').multiplyScalar(on ? 1.6 : 1); h.visible = on; h.scale.setScalar(1 + 0.08 * Math.sin(t * 5 + i)); });
  return g;
}

// 終点は小さな太陽。まわりの光の筆が集まって玉になる
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, y = G.h;
  const core = new THREE.Mesh(orb(0.85, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd860').multiplyScalar(1.3), fog: false }));
  const a = halo('#ffc040', 3.8, [0, 0, 0], 0.85), b = halo('#ff7820', 8, [0, 0, 0], 0.35);
  const sun = new THREE.Group(); sun.add(core, a, b, halo('#fff8e0', 1.9, [0.65, 0.65, 0.65], 0.9)); g.add(sun);
  const rays = puffs(160, '#ffd048', { opacity: 0.95 }); g.add(rays);
  const pad = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: paintTex('pad', '#e8942c', ['#ffd870', '#c85820', '#ffb840', '#f87830'], { len: 90, wid: 14 }), transparent: true, opacity: 0.9, depthWrite: false })); pad.position.set(cx, y + 0.03, cz); g.add(fx(pad));
  let since = -1;
  kit.anim.push((t, w) => {
    since = w.done ? (since < 0 ? t : since) : -1;
    const k = since < 0 ? 0 : ease((t - since) / 2.2);
    // 太陽は終点の奥に浮かび、着くと玉へ降りてくる
    const bx = w.ball.x, by = w.ball.y, bz = w.ball.z;
    sun.position.set(cx - 0.9 + (bx - cx + 0.9) * k, y + 2.3 + (by - y - 2.3) * k + Math.sin(t * 1.3) * 0.12 * (1 - k), cz - 0.9 + (bz - cz + 0.9) * k);
    core.scale.setScalar(1 - 0.62 * k); a.scale.setScalar(1 + 0.06 * Math.sin(t * 2) - 0.45 * k); b.scale.setScalar(1 - 0.2 * k);
    core.visible = k < 0.98;
    pad.rotation.y = t * 0.3;
    // 太陽から四方へ伸びる光の筆。着くと内へ集まる
    for (let i = 0; i < 160; i++) {
      const u = (i * 0.618 + t * (0.04 + 0.25 * k)) % 1, q = i * 2.39996 + t * 0.12, R = 0.9 + (k > 0 ? 1 - u : u) * 3.4, x = Math.cos(q) * R, y2 = Math.sin(q) * R;
      rays.put(i, sun.position.x + x * 0.707 - y2 * 0.41, sun.position.y + y2 * 0.82, sun.position.z - x * 0.707 - y2 * 0.41, 0.9 * Math.sin(u * Math.PI) + 0.1, 0.16, q);
    }
    rays.done();
  });
  return g;
}

// ───── 飾り
// 影絵は灯りを受けない濃い色。focus は筆を止めて見せる相手
const shadowMat = () => once('shadow', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
const SHIPS = [[34.8, 31.2, 1.15], [23.8, 29.6, 1.2]];
const STEAMER = [18.3, 4.8, 23.4];
const oncoming = { z: null };
let parts = null;
const air = { snow: 0, rain: 0, white: 0, eye: 0, warm: 0, light: 0 };

function harbor(kit) {
  const { group, anim } = kit, r = rng(31);
  // 朝日と、水に溶ける帆船の影
  const dawn = [halo('#ffd890', 6, [23.5, 4.5, 28], 0.6), halo('#fff6d8', 1.6, [23.5, 4.5, 28], 1)]; group.add(...dawn);
  anim.push((t, w) => { for (const o of dawn) o.visible = w.ball.x > 19; });
  // 帆船は画面に横向きに置き、後ろの朝日で帆柱と帆の形を抜く
  for (const [x, z, s] of SHIPS) {
    const list = [part(block(3.4 * s, 0.6 * s, 0.8 * s), '#1c0e08', [0, 0.25 * s, 0]), part(pole(0.01, 0.42 * s, 1.2 * s, 3), '#1c0e08', [2.2 * s, 0.4 * s, 0], [0, 0, -1.3]), part(block(0.8 * s, 0.4 * s, 0.82 * s), '#1c0e08', [-1.45 * s, 0.7 * s, 0])];
    for (const [dx, h] of [[-1.15, 3.5], [0.1, 4.6], [1.3, 3.8]]) {
      list.push(stick([dx * s, 0, 0], [dx * s, h * s, 0], 0.09 * s, '#1c0e08'));
      for (let k = 0; k < 3; k++) { const yy = (1.25 + k * (h - 1.6) / 2.5) * s, ww = (1.15 - k * 0.26) * s, hh = 0.78 * s * (1 - k * 0.14); list.push(sail(ww, hh, 0.16 * s, k === 1 ? '#4c2a14' : '#38200f', [dx * s, yy, 0], 0.12, 0.12), stick([dx * s - ww * 0.6, yy + hh / 2, 0.05], [dx * s + ww * 0.6, yy + hh / 2, 0.05], 0.035 * s, '#1c0e08')); }
    }
    const m = joined(list, shadowMat()); m.position.set(x, 3.0, z); m.rotation.y = Math.PI / 4; fx(m); group.add(m);
    group.add(halo('#ffdc94', 6.5 * s, [x - 1.7, 3.0 + 2.3 * s - 1.67, z - 1.7], 0.85));
    const q = puffs(20, '#2c1808', { opacity: 0.6 }); group.add(q);
    anim.push((t) => { for (let i = 0; i < 20; i++) { const u = (i % 7) / 7, side = (Math.floor(i / 7) - 1) * s * 1.1; q.put(i, x + side * 0.7 + u * 1.2 * s + 0.12 * Math.sin(t * 1.4 + i), 3.15 + 0.002 * i, z - side * 0.7 + u * 1.2 * s, (1.2 - u * 0.6) * s, 0.16, 0.02 * Math.sin(t + i)); } q.done(); });
  }
  // 岸壁の石と、小舟、綱、樽
  const list = [];
  for (let i = 0; i < 26; i++) { const x = 28.2 + r() * 5.6, z = 39.25 + r() * 0.5; list.push(part(block(0.5 + r() * 0.5, 0.8, 0.55), pick(r, ['#8c7050', '#a8885c', '#6c5440']), [x, 3.25 + r() * 0.3, z], [0, r() * 0.3, 0])); }
  for (let i = 0; i < 40; i++) { const x = 15.8 + (i % 20) * 0.5; list.push(stick([x, 2.2, i < 20 ? 34.4 : 37.6], [x + 0.05, 3.85, i < 20 ? 34.4 : 37.6], 0.07 + r() * 0.04, '#4c3624')); if (i === 7) i = 19; }
  for (const [x, z, a] of [[23.5, 31, 0.4], [19, 40.5, -0.7], [9, 40.5, 0.9]]) {
    list.push(part(new THREE.SphereGeometry(0.9, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), '#7c4c28', [x, 3.25, z], [0, a, 0], [1.25, 0.6, 0.55]), part(new THREE.TorusGeometry(0.9, 0.08, 6, 20), '#e8b860', [x, 3.25, z], [Math.PI / 2, 0, -a], [1.25, 0.55, 1]), stick([x, 3, z], [x, 4.6, z], 0.04, '#5c3c24'), sail(0.8, 1, 0.2, '#f8e0b0', [x + 0.35, 4, z], 0.3));
  }
  group.add(joined(list));
  // 隠し: 緑の浮き。玉が近くを通ると鐘のように揺れて光る
  const buoy = new THREE.Group(); buoy.add(joined([part(pole(0.16, 0.42, 0.7, 12), '#2c8c6c', [0, 0.35, 0]), part(orb(0.42, 14, 8), '#1c6450', [0, 0, 0], null, [1, 0.6, 1]), part(orb(0.13, 8, 6), '#ffd060', [0, 0.8, 0])]));
  const ring = halo('#60ffc0', 3, [0, 0.8, 0], 0); buoy.add(ring); buoy.position.set(21.5, 3.15, 39.3); group.add(buoy);
  let hit = -9;
  anim.push((t, w) => { if (Math.hypot(w.ball.x - 21.5, w.ball.z - 37.5) < 1.8 && t - hit > 3) hit = t; const a = t - hit, k = a >= 0 && a < 3 ? Math.exp(-a * 1.3) : 0; buoy.rotation.z = 0.08 * Math.sin(t * 1.7) + 0.6 * k * Math.sin(a * 9); ring.material.opacity = k; ring.scale.setScalar(1 + a); });
  // 朝もや
  const mist = puffs(70, '#ffe8b8', { opacity: 0.42 }); group.add(mist);
  const at = Array.from({ length: 70 }, () => [12 + r() * 28, 3.2 + r() * 1.3, 22 + r() * 11 + (r() < 0.25 ? 19 : 0), 2.5 + r() * 4, r()]);
  anim.push((t) => { at.forEach(([x, y, z, s, p], i) => mist.put(i, x + 1.2 * Math.sin(t * 0.12 + p * TAU), y, z, s, s * 0.4, p)); mist.done(); });
}

// 波間の蒸気船。黒い胴と煙突、その先の火
function steamer(kit) {
  const { group, anim } = kit, dark = '#0c0c10', g = new THREE.Group(), list = [];
  list.push(part(block(3.8, 0.8, 1), dark, [0, 0, 0]), part(pole(0.01, 0.5, 1.2, 3), dark, [2.4, 0.1, 0], [0, 0, -1.25]), part(pole(0.5, 0.3, 0.8, 8), dark, [-2.1, 0, 0], [0, 0, 1.35]), part(block(1.5, 0.45, 0.8), dark, [0.3, 0.6, 0]));
  list.push(part(pole(0.27, 0.32, 2.2, 12), dark, [-0.35, 1.7, 0]), part(pole(0.31, 0.31, 0.22, 12), '#8c241c', [-0.35, 2.35, 0]), stick([1.5, 0.4, 0], [1.5, 3, 0], 0.07, dark), stick([1.5, 2.9, 0], [-1.9, 0.6, 0], 0.025, dark));
  list.push(part(new THREE.TorusGeometry(0.75, 0.14, 8, 20), dark, [0.2, -0.15, 0.6]), part(new THREE.SphereGeometry(0.78, 16, 8, 0, TAU, 0, Math.PI / 2), dark, [0.2, -0.15, 0.55], [Math.PI / 2, 0, 0], [1, 0.2, 1]));
  for (let k = 0; k < 4; k++) list.push(part(block(0.14, 0.12, 0.05), '#ffb048', [-1.3 + k * 0.42 + (k > 1 ? 1.5 : 0), 0.08, 0.53]));
  g.add(joined(list, shadowMat())); g.rotation.y = Math.PI / 4; g.position.set(STEAMER[0], 3.9, STEAMER[2]); g.scale.setScalar(1.15);
  const back = halo('#e8f0f0', 7, [STEAMER[0] - 1.2, 3.6, STEAMER[2] - 1.2], 0.75);
  const flame = halo('#ff6a10', 2.6, [-0.35, 3.05, 0.15], 1), core = new THREE.Mesh(orb(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffc050', fog: false })); flame.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), -Math.PI / 4)); core.position.set(-0.35, 2.95, 0); core.scale.y = 1.6; g.add(core, flame);
  const smoke = puffs(34, '#14141a', { opacity: 0.8 }); group.add(g, back, smoke);
  anim.push((t) => {
    const k = 0.5 + 0.5 * Math.sin(t / 6 * TAU);
    g.position.y = 3.8 + 0.3 * k; g.rotation.z = 0.08 * (k - 0.5); flame.scale.setScalar(0.9 + 0.25 * Math.sin(t * 15)); core.scale.x = 0.9 + 0.2 * Math.sin(t * 23);
    for (let i = 0; i < 34; i++) { const u = (i / 34 + t * 0.22) % 1; smoke.put(i, STEAMER[0] - 0.25 - u * 3.6 + Math.sin(i * 5) * 0.3 * u, g.position.y + 3 + u * 1.5 + Math.sin(i * 3 + t) * 0.25 * u, STEAMER[2] + 0.25 + u * 1.4, 0.45 + u * 2.2, 0.35 + u * 1.4, i); }
    smoke.done();
  });
}

function storm(kit) {
  const { group, anim, world } = kit, r = rng(41), S = world.stage || window.KatamukiStages.find((s) => s.id === 'arashi');
  // 船体。甲板の下の胴と舷側
  const list = [];
  for (const [x, lean] of [[9.55, -0.22], [16.45, 0.22]]) for (let k = 0; k < 4; k++) list.push(part(block(0.3, 0.34, 15.4 - k * 0.5), ['#2c1c14', '#5c3420', '#3c2418', '#201410'][k], [x - lean * k * 1.6, 3.25 - k * 0.32, 26], [0, 0, lean]));
  list.push(part(new THREE.CylinderGeometry(0.02, 3.7, 4, 3, 1), '#3c2418', [13, 2.6, 35], [Math.PI / 2, 0, 0], [1, 1, 0.3]));
  // 手前は胴を低くして玉を見せ、奥に帆柱と帆と綱を立てる
  for (const [z, h] of [[31, 8], [23, 9.5]]) {
    const x = 8.7;
    list.push(stick([x, 2, z], [x, 4 + h, z], 0.22, '#4c3020', 0.09, 10));
    for (const [y, w, hh] of [[4 + h * 0.45, 4.2, 2.2], [4 + h * 0.76, 3, 1.6]]) {
      list.push(stick([x, y + hh / 2, z - w / 2 - 0.3], [x, y + hh / 2, z + w / 2 + 0.3], 0.07, '#3c2418'));
      list.push(sail(w, hh, 0.7, '#cfc6b4', [x + 0.1, y, z], Math.PI / 2, 0.32));
    }
    for (const dz of [-3.6, 3.6]) for (const dy of [h, h * 0.62]) list.push(stick([x, 4 + dy, z], [9.6, 3.9, z + dz], 0.018, '#201814'));
  }
  group.add(joined(list));
  steamer(kit);
  // 両舷の手すりは甲板と一緒に傾く
  const rails = [-1, 1].map((side) => {
    const posts = [];
    for (let z = 20.6; z <= 31.6; z += 1.1) posts.push({ z, m: joined([part(pole(0.05, 0.07, 0.42, 6), '#4c2c1c', [0, 0.21, 0]), part(orb(0.085, 8, 6), side < 0 ? '#e8c890' : '#8c4c2c', [0, 0.45, 0]), part(block(0.07, 0.07, 1.1), '#c89c68', [0, 0.38, 0.55])]) });
    for (const q of posts) group.add(q.m);
    return { side, posts };
  });
  anim.push((t) => {
    for (const { side, posts } of rails) for (const q of posts) {
      const u = (33.2 - q.z) / 14.2, k = ease(u / 0.2) * ease((1 - u) / 0.2);
      q.m.position.set(13 + side * 3.02, 4 + S.roll(t) * S.ROLL.amp * side * k, q.z);
    }
  });
  // 奥の大波。甲板の傾きに合わせて盛り上がる
  const waveG = (len, h, seed) => {
    const q = rng(seed), g = new THREE.PlaneGeometry(len, 1, 40, 14), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / len + 0.5, v = p.getY(i) + 0.5, th = v * 3.7, big = Math.sin(Math.PI * u) ** 0.6 * (0.8 + 0.25 * Math.sin(u * 13 + seed));
      p.setXYZ(i, (-Math.cos(th) * 1.7 + 0.5 + (v > 0.7 ? (q() - 0.5) * 0.25 : 0)) * big * h * 0.55, Math.sin(Math.min(th, 3.5)) * h * big + (v > 0.75 ? q() * 0.22 : 0), (u - 0.5) * len);
      a.set(v > 0.82 ? pick(q, ['#f4f2e8', '#dce0dc', '#ffffff']) : v > 0.55 ? pick(q, ['#7c949c', '#94a8ac', '#e8ece4', '#647c88']) : pick(q, ['#1c2c3c', '#2c4050', '#3c5460', '#24343c'])); c.set([a.r, a.g, a.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  };
  const wm = phys({ vertexColors: true, map: paintTex('foam', '#d8d8d4', ['#ffffff', '#8c949c', '#f0f0ec'], { len: 90, wid: 9 }), side: THREE.DoubleSide, roughness: 0.4, emissive: '#0c141c' });
  const waves = [[6.6, 28.5, 8, 2.8, 2, 0], [4.5, 20, 11, 4, 5, 0.5], [9, 36.5, 6, 1.6, 8, 0.25], [19.5, 19, 7, 2.2, 3, 0.7]].map(([x, z, len, h, seed, ph]) => { const m = new THREE.Mesh(waveG(len, h, seed), wm); m.position.set(x, 2.5, z); group.add(m); return { m, ph, x }; });
  const foam = puffs(120, '#f4f6f2', { opacity: 0.85 }); group.add(foam);
  anim.push((t) => {
    for (const q of waves) { const k = 0.5 + 0.5 * Math.sin((t / S.ROLL.period + q.ph) * TAU); q.m.scale.set(0.8 + 0.35 * k, 0.55 + 0.6 * k, 1); q.m.position.x = q.x + k * 0.9; }
    for (let i = 0; i < 120; i++) { const q = waves[i % 4], a = (t * 0.55 + i * 0.137) % 1, z = q.m.position.z + ((i * 0.618) % 1 - 0.5) * 7, top = q.m.scale.y * [2.8, 4, 1.6, 2.2][i % 4]; foam.put(i, q.m.position.x + 0.6 + a * 2.4, 2.6 + top * (1 - a * a * 0.7) + Math.sin(a * 3) * 0.6, z, 0.25 + 0.8 * Math.sin(a * Math.PI), 0.18 + 0.4 * Math.sin(a * Math.PI), i); }
    foam.done();
  });
  // 雪は玉のまわりを渦を巻いて流れる
  const snow = puffs(420, '#ffffff', { opacity: 0.9 }); group.add(snow);
  const flake = Array.from({ length: 420 }, () => [r() * TAU, 2 + r() ** 0.6 * 11, r(), 0.06 + r() ** 3 * 0.3]);
  anim.push((t, w) => {
    snow.visible = air.snow > 0.03; if (!snow.visible) return;
    flake.forEach(([a, R, h, s], i) => { const q = a + t * (1.3 - R * 0.05), y = w.ball.y + 6 - ((t * (1.2 + h) + h * 11) % 8); snow.put(i, w.ball.x + Math.cos(q) * R, y, w.ball.z + Math.sin(q) * R, s * air.snow * 1.3, s * air.snow * 0.7, q * 0.6 + 0.7); });
    snow.done();
  });
}

function mast(kit) {
  const { group, anim, world } = kit, r = rng(51), S = world.stage || window.KatamukiStages.find((s) => s.id === 'arashi');
  const M = S.MAST, list = [];
  list.push(stick([M.x, 4.9, M.z], [M.x, 18.5, M.z], 0.42, '#4c3020', 0.1, 12), stick([M.x, 1.5, M.z], [M.x, 4, M.z], 0.34, '#3c2418'));
  for (const [y, w] of [[9.2, 5], [15.4, 3.4]]) {
    list.push(stick([M.x, y, M.z - w / 2], [M.x, y, M.z + w / 2], 0.09, '#3c2418'));
    for (let k = -3; k <= 3; k++) list.push(part(orb(0.24, 8, 6), '#c8bca4', [M.x, y - 0.14, M.z + k * w / 7.4], null, [1, 0.8, 1.4]));
    for (const s of [-1, 1]) list.push(stick([M.x, y + 2.8, M.z], [M.x, y, M.z + s * w / 2], 0.02, '#201814'), stick([M.x, y, M.z + s * w / 2], [M.x + 3.5, 3.9, M.z + s * 2.8], 0.02, '#201814'));
  }
  // 見張り台を支える腕木と、下の索
  for (const [x, z] of [[3.3, 11.3], [8.7, 11.3], [3.3, 16.7], [8.7, 16.7]]) list.push(stick([x, 12.6, z], [6, 8.5, 14], 0.1, '#3c2418'), stick([6, 2, 14], [6, 9, 14], 0.3, '#2c1c14'));
  // 隠し: 嵐を見るために柱に体を縛った画家と画架
  const px = 3.55, pz = 11.55;
  list.push(stick([px, 13, pz], [px, 15.2, pz], 0.09, '#3c2418'), part(pole(0.14, 0.24, 0.7, 10), '#2c3c6c', [px + 0.2, 13.45, pz + 0.2]), part(orb(0.15, 10, 8), '#f0b888', [px + 0.22, 13.94, pz + 0.22]), part(pole(0.13, 0.19, 0.18, 10), '#201814', [px + 0.22, 14.12, pz + 0.22]), part(new THREE.TorusGeometry(0.19, 0.04, 6, 14), '#e8c480', [px + 0.16, 13.55, pz + 0.16], [Math.PI / 2, 0, 0]));
  for (const dx of [-0.2, 0.2]) list.push(stick([px + 1 + dx, 13, pz - 0.05], [px + 1, 14.1, pz - 0.05], 0.025, '#8c6838'));
  group.add(joined(list));
  const canvas = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: paintTex('easel', '#e8c878', ['#fff4c8', '#687c8c', '#c86838', '#3c4854'], { n: 200, len: 160, wid: 34, a: 0.4 }) })); canvas.position.set(px + 1, 13.85, pz + 0.02); canvas.rotation.y = 0.5; group.add(canvas);
  const arm = new THREE.Group(); arm.position.set(px + 0.35, 13.7, pz + 0.2); arm.add(joined([stick([0, 0, 0], [0.45, 0.05, 0], 0.05, '#2c3c6c'), stick([0.45, 0.05, 0], [0.66, 0.18, 0], 0.018, '#e8c480'), part(orb(0.05, 6, 4), '#ff4020', [0.68, 0.19, 0])])); group.add(arm);
  anim.push((t) => { arm.rotation.z = 0.25 * Math.sin(t * 5); arm.rotation.y = 0.3 * Math.sin(t * 1.7); });
  // 巻き上げる風の帯
  const wind = puffs(260, '#e8eef0', { opacity: 0.6 }); group.add(wind);
  anim.push((t, w) => {
    const f = w.arashi?.f, k = f ? 1 : 0.35;
    for (let i = 0; i < 260; i++) { const u = (i / 260 + t * (f ? 0.6 : 0.16)) % 1, q = u * TAU * 3 + (i % 3) * TAU / 3 + t * (f ? 5 : 1.5), R = 1.6 + u * 1.3 + 0.3 * Math.sin(i); wind.put(i, M.x + Math.cos(q) * R, 4.2 + u * 13, M.z + Math.sin(q) * R, (0.9 + 0.5 * Math.sin(i)) * k, 0.14 * k, 0.45 * Math.sin(q)); }
    wind.done();
  });
  const tail = puffs(48, '#fff8d8', { opacity: 1 }), aura = halo('#ffd880', 3, [0, 0, 0], 0.7); group.add(tail, aura);
    anim.push((t, w) => {
    const f = w.arashi?.f, b = w.ball;
    tail.visible = aura.visible = !!f; if (!f) return;
    for (let i = 0; i < 48; i++) { const d = (i % 24 + 2) * 0.016; tail.put(i, b.x - b.vx * d, b.y - 0.1 - b.vy * d, b.z - b.vz * d, (i < 24 ? 1.2 : 0.7) * (1 - (i % 24) / 24)); }
    tail.done(); aura.position.set(b.x - 0.3, b.y - 0.3, b.z - 0.3);
  });
  // 嵐の目。雲の輪が開いて、光の柱が見張り台に落ちる
  const cloud = puffs(190, '#4c5460', { opacity: 0.92 }), rim = puffs(70, '#ffe4a8', { add: true, opacity: 0.6 }); group.add(cloud, rim);
  const eye = [2, 17.5, 9.5], sunEye = halo('#fff0c0', 8, eye, 0), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.8, 8, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffdc90', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  shaft.position.set(4, 16, 11.5); shaft.rotation.set(0.33, 0, -0.33); group.add(sunEye, fx(shaft));
  const seeds = Array.from({ length: 190 }, () => [r() * TAU, r(), 1.6 + r() * 2.6]);
  anim.push((t) => {
    const open = air.eye;
    seeds.forEach(([a, d, s], i) => { const q = a + t * (0.5 - d * 0.3), R = 0.4 + open * 2.6 + d * 4.5; cloud.put(i, eye[0] + Math.cos(q) * R, eye[1] - 1 + Math.sin(q) * R * 0.34 - d, eye[2] - Math.cos(q) * R * 0.9, s, s * 0.55, -q * 0.3); });
    for (let i = 0; i < 70; i++) { const q = i * 0.0898 + t * 0.42, R = 0.6 + open * 2.6; rim.put(i, eye[0] + Math.cos(q) * R + 0.2, eye[1] - 1 + Math.sin(q) * R * 0.34, eye[2] - Math.cos(q) * R * 0.9 + 0.2, 1.3 * open, 0.4 * open, 0.3); }
    cloud.done(); rim.done(); sunEye.material.opacity = open * 0.95; shaft.material.opacity = open * 0.16;
  });
}

// 橋に出る手前で、雨の奥から正面を向けてすれ違う一本。黒い丸い顔と火
function express(kit, L) {
  const { group, anim } = kit, black = '#0a0808', list = [];
  list.push(part(pole(0.85, 0.85, 2.6, 24), black, [0, 1.25, -0.4], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.86, 0.07, 6, 28), '#d89040', [0, 1.25, 0.9]), part(new THREE.TorusGeometry(0.45, 0.04, 6, 20), '#a46828', [0, 1.25, 0.95]));
  list.push(part(pole(0.34, 0.22, 1, 12), black, [0, 2.45, 0.35]), part(block(1.3, 0.9, 1.2), black, [0, 1.15, -2]), part(block(2, 0.3, 4), black, [0, 0.42, -0.6]), part(pole(0, 1.15, 0.8, 4), black, [0, 0.2, 1.55], [Math.PI / 2, 0, Math.PI / 4], [1, 1, 0.45]));
  const g = new THREE.Group(); g.add(joined(list, shadowMat())); g.scale.setScalar(1.15);
  const lamp = halo('#fff0b0', 1.8, [0, 2.1, 1.35], 1), fire = halo('#ff4a08', 2.8, [0, 0.35, 1.8], 1), back = halo('#dce4f0', 7, [-1.5, 0.2, -1.6], 0.55);
  const eyes = [-0.6, 0.6].map((x) => halo('#ff8820', 0.8, [x, 0.55, 1.75], 1));
  g.add(lamp, fire, back, ...eyes); g.visible = false; group.add(g);
  const steam = puffs(70, '#e4e4e4', { opacity: 0.6 }); group.add(steam);
  let go = -1;
  anim.push((t, w) => {
    const b = w.ball;
    if (b.z > 12.5) go = -1; else if (go < 0 && b.y > 11 && b.x > 3 && b.z > 8) go = t;
    const z = go < 0 ? 99 : -9 + (t - go) * 4.6;
    const on = go >= 0 && z < b.z + 7;
    g.visible = steam.visible = on; oncoming.z = on ? z : null;
    if (!on) return;
    g.position.set(L.x, 11.85 + 0.03 * Math.sin(t * 25), z); fire.scale.setScalar(1 + 0.25 * Math.sin(t * 19));
    for (let i = 0; i < 70; i++) { const u = (i / 70 + t * 0.9) % 1; steam.put(i, L.x + Math.sin(i * 7) * (0.2 + u), 14.6 + u * 1.6 + Math.sin(i * 3) * 0.4 * u, z + 0.3 - u * 8, 0.5 + u * 2.4, 0.4 + u * 1.7, i); }
    steam.done();
  });
}

function bridge(kit) {
  const { group, anim, world } = kit, r = rng(61), S = world.stage || window.KatamukiStages.find((s) => s.id === 'arashi');
  const L = S.LOCO, list = [];
  const brick = ['#8c4c34', '#a8603c', '#6c3c2c', '#946c4c', '#7c5c48'];
  // 橋脚と弓形の梁
  for (let z = 6; z >= -12; z -= 6) for (const x of [2.2, 7.8]) {
    for (let y = 2; y < 11.4; y += 0.55) list.push(part(block(x < 4 ? 1.7 : 0.9, 0.53, 1.3 - (y - 2) * 0.05), pick(r, brick), [x, y, z], [0, (r() - 0.5) * 0.06, 0]));
  }
  for (let z = 6; z > -12; z -= 6) for (const x of [1.4, 8.45]) for (let k = 0; k < 10; k++) {
    const p = (i) => [x, 7.8 + 3.4 * Math.sin(Math.PI * i / 10), z - 6 * i / 10];
    list.push(stick(p(k), p(k + 1), 0.16, '#3c3430'), stick(p(k), [x, 11.45, z - 6 * k / 10], 0.06, '#4c403a'));
  }
  for (const x of [1.2, 8.3]) list.push(part(block(0.3, 0.4, 22), '#2c2624', [x, 11.5, -3]));
  // 隣の線路。石の床と枕木とレール
  list.push(part(block(2.4, 0.3, 46), '#4c443c', [L.x, 11.5, -5]));
  for (let z = 17; z > -28; z -= 0.6) list.push(part(block(2.1, 0.12, 0.24), pick(r, ['#3c2c20', '#2c2018', '#54402c']), [L.x, 11.72, z]));
  for (const x of [-0.62, 0.62]) list.push(part(block(0.09, 0.12, 45), '#c8a880', [L.x + x, 11.83, -5]));
  for (let z = 14; z >= -26; z -= 8) if (z > 8 || z < -14) for (let y = 2; y < 11.4; y += 0.7) list.push(part(block(1.5, 0.66, 1.1), pick(r, brick), [L.x, y, z]));
  group.add(joined(list));
  // 機関車。先頭は -z
  const e = [], black = '#1c1614', warm = '#5c2c1c';
  e.push(part(pole(0.6, 0.6, 2.2, 16), black, [0, 1.05, -0.2], [Math.PI / 2, 0, 0]));
  for (const z of [-1.1, -0.4, 0.3]) e.push(part(new THREE.TorusGeometry(0.61, 0.045, 6, 20), '#e8a850', [0, 1.05, z]));
  e.push(part(pole(0.62, 0.62, 0.14, 16), '#2c201c', [0, 1.05, -1.36], [Math.PI / 2, 0, 0]), part(pole(0.26, 0.17, 0.85, 12), black, [0, 1.95, -0.95]), part(orb(0.27, 12, 8), '#b87c38', [0, 1.62, 0]));
  e.push(part(block(1.55, 1.25, 1.1), warm, [0, 1.2, 1.35]), part(block(1.75, 0.14, 1.35), black, [0, 1.9, 1.35]), part(block(1.45, 0.3, 3.9), black, [0, 0.55, 0.2]), part(pole(0, 0.85, 0.7, 4), '#2c1c18', [0, 0.35, -1.95], [-Math.PI / 2, 0, Math.PI / 4], [1, 1, 0.5]));
  e.push(part(block(1.5, 0.75, 1.5), black, [0, 0.95, 2.75]));
  for (const s of [-1, 1]) e.push(part(block(0.05, 0.5, 0.55), '#ffb040', [s * 0.79, 1.4, 1.35]));
  const loco = new THREE.Group(); loco.add(joined(e));
  const wheels = [];
  for (const s of [-1, 1]) for (const [z, R] of [[-1.15, 0.26], [-0.25, 0.42], [0.75, 0.42], [2.75, 0.3]]) {
    const w = joined([part(new THREE.TorusGeometry(R, 0.06, 6, 16), '#2c201c', null, [0, Math.PI / 2, 0]), part(block(0.05, R * 2, 0.07), '#c87830'), part(block(0.05, 0.07, R * 2), '#c87830')]);
    w.position.set(s * 0.66, R + 0.05, z); loco.add(w); wheels.push({ w, R });
  }
  const lamp = halo('#ffd880', 3.6, [0, 1.3, -1.8], 1), lamp2 = halo('#ff8828', 6, [0, 1.3, -1.8], 0.5), fire = halo('#ff5010', 2.6, [0.4, 0.7, 1.9], 0.8);
  loco.add(lamp, lamp2, fire); loco.position.set(L.x, 11.85, L.from); group.add(loco);
  const steam = puffs(150, '#f4ece0', { opacity: 0.72 }), sparks = puffs(40, '#ffa030', { add: true, opacity: 1 }); group.add(steam, sparks);
  const seeds = Array.from({ length: 150 }, () => [r() - 0.5, r() - 0.5, r()]);
  anim.push((t, w) => {
    const z = w.arashi?.loco ?? null;
    loco.visible = steam.visible = sparks.visible = z !== null;
    if (z === null) return;
    loco.position.set(L.x, 11.85 + 0.02 * Math.sin(t * 23), Math.max(L.to, z) + 1.5);
    for (const q of wheels) q.w.rotation.x = z / q.R;
    fire.scale.setScalar(1 + 0.2 * Math.sin(t * 19));
    // 蒸気は煙突の後ろへ長く残り、玉の側へ広がる
    seeds.forEach(([sx, sy, p], i) => { const u = (p + t * 0.7) % 1; steam.put(i, L.x + u * u * 4.6 + sx * (0.4 + u * 2), 14 + u * 1.2 - u * u * 1.6 + sy * (0.3 + u), z + 0.5 + u * 11 + sx * 0.8, 0.5 + u * 2.6, 0.4 + u * 1.9, p * TAU); });
    for (let i = 0; i < 40; i++) { const u = (i / 40 + t * 1.7) % 1; sparks.put(i, L.x + Math.sin(i * 7) * u, 14.1 + u * 1.4 + Math.sin(i * 3) * 0.3, z + 0.6 + u * 5, 0.13 * (1 - u) + 0.02); }
    steam.done(); sparks.done();
  });
  express(kit, L);
  // 隠し: 橋の先を走る野うさぎ
  const hare = new THREE.Group(); hare.add(joined([part(orb(0.2, 10, 8), '#c89c64', [0, 0.22, 0], null, [0.8, 0.85, 1.4]), part(orb(0.12, 8, 6), '#d8ac74', [0, 0.38, -0.3]), part(orb(0.05, 6, 4), '#d8ac74', [-0.06, 0.56, -0.24], null, [0.7, 3, 1]), part(orb(0.05, 6, 4), '#d8ac74', [0.06, 0.56, -0.24], null, [0.7, 3, 1]), part(orb(0.08, 6, 4), '#fff4dc', [0, 0.3, 0.28])])); group.add(hare);
  let go = -1;
  anim.push((t, w) => {
    if (w.ball.z > 7) go = -1; else if (go < 0 && w.ball.y > 11 && w.ball.z < 2) go = t;
    const a = go < 0 ? 0 : t - go, z = -1.5 - a * 3.4, hop = go < 0 ? 0 : Math.abs(Math.sin(a * 9));
    hare.visible = z > -13; hare.position.set(7.55, 12.02 + hop * 0.35, z); hare.rotation.x = go < 0 ? 0 : 0.3 * Math.cos(a * 18);
  });
  // 橋の先の石の広場の欄干
  const s = [];
  for (const x of [2.2, 9.8]) for (const z of [-18.8, -13.2]) s.push(part(block(0.4, 1.1, 0.4), '#a88c68', [x, 12.55, z]), part(orb(0.2, 10, 8), '#ffd078', [x, 13.25, z]));
  for (let y = 2; y < 11.6; y += 0.6) for (const x of [3.2, 8.8]) s.push(part(block(1.6, 0.58, 4.8), pick(r, brick), [x, y, -16]));
  group.add(joined(s));
}

function sunset(kit) {
  const { group, anim } = kit, r = rng(71);
  group.add(sea(-20, -17, 34, 30, 7.0, 80, 72, 1));
  // 沈む太陽と、水に落ちる光の道
  const dusk = [halo('#ff8428', 9, [-24, 9, -28], 0.7), halo('#ffe890', 2.6, [-24, 9, -28], 1)]; group.add(...dusk);
  anim.push((t, w) => { for (const o of dusk) o.visible = w.ball.x > -23; });
  const path = puffs(110, '#ffb040', { add: true, opacity: 0.65 }); group.add(path);
  const seeds = Array.from({ length: 110 }, () => [r(), r() - 0.5, r()]);
  anim.push((t) => { seeds.forEach(([u, v, p], i) => path.put(i, -23 + u * 8 + v * 3 + 0.2 * Math.sin(t * 2 + p * 9), 7.3, -23 + u * 11 - v * 3, 0.7 + p * 1.3, 0.09 + p * 0.06, 0)); path.done(); });
  // 両岸の町と塔の影
  const list = [];
  for (let i = 0; i < 44; i++) {
    const far = i < 30, x = far ? -13 - r() * 19 : -28 + r() * 8, z = far ? -23.5 - r() * 4 - (i % 3) : -8 - r() * 3, h = (0.6 + r() * 1.6) * (far ? 1 : 0.4);
    list.push(part(block(0.6 + r(), h, 0.6 + r()), pick(r, ['#4c1c20', '#6c2820', '#38181c', '#7c3420']), [x, 7 + h / 2, z]), part(pole(0, 0.5, 0.6, 4), '#3c141c', [x, 7.3 + h, z]));
    if (i % 9 === 0 && far) list.push(part(pole(0.18, 0.3, 3.4, 8), '#4c1c20', [x, 8.7, z]), part(pole(0, 0.3, 1.2, 8), '#2c1018', [x, 11, z]));
  }
  for (const [x, z] of [[-17, -12.6], [-22, -19.8], [-13.5, -20.5]]) list.push(part(new THREE.SphereGeometry(0.7, 12, 6, 0, TAU, Math.PI / 2, Math.PI / 2), '#341814', [x, 7.45, z], null, [1.4, 0.7, 0.6]), stick([x, 7.2, z], [x, 9, z], 0.035, '#341814'), sail(0.7, 1.1, 0.15, '#ffc078', [x + 0.3, 8.3, z], 0.4));
  group.add(joined(list));
  // 隠し: 流れる絵の具の管。近づくと朱が水に広がる
  const tube = joined([part(pole(0.28, 0.28, 1, 10), '#e8e0d0', null, [0, 0, Math.PI / 2], [1, 1, 0.55]), part(block(0.14, 0.62, 0.1), '#c8c0b0', [-0.55, 0, 0]), part(pole(0.1, 0.1, 0.2, 8), '#3c2c24', [0.6, 0, 0], [0, 0, Math.PI / 2]), part(pole(0.29, 0.29, 0.34, 10), '#e82810', null, [0, 0, Math.PI / 2], [1, 1, 0.56])]);
  tube.position.set(-19.5, 7.3, -13.3); group.add(tube);
  const ink = puffs(30, '#ff1808', { opacity: 0.85 }); group.add(ink);
  let go = -1;
  anim.push((t, w) => {
    if (go < 0 && Math.hypot(w.ball.x + 19.5, w.ball.z + 15.8) < 1.4) go = t; if (w.ball.x > -10) go = -1;
    tube.rotation.y = 0.5 + 0.2 * Math.sin(t * 0.7); tube.position.y = 7.32 + 0.06 * Math.sin(t * 2.3);
    const a = go < 0 ? 0 : Math.min(1, (t - go) / 2);
    for (let i = 0; i < 30; i++) { const u = i / 30, s = a * (0.3 + u * 1.3) * (u < a ? 1 : 0); ink.put(i, -18.8 + u * 4 * a + 0.4 * Math.sin(u * 9 + t), 7.34, -13.5 + Math.sin(u * 7) * u * a, s, s * 0.4, Math.sin(i)); }
    ink.done();
  });
}

function glory(kit) {
  const { group, anim } = kit, r = rng(81);
  // 光の中。形はなく、金と白の筆が渦を巻いて流れる
  const veil = [puffs(150, '#fce4a8', { opacity: 0.4 }), puffs(150, '#a8702c', { opacity: 0.4 }), puffs(130, '#8c9cb0', { opacity: 0.3 })]; group.add(...veil);
  const c = [-38, 9, -32];
  const seeds = veil.map((m) => Array.from({ length: m.count }, () => [r() * TAU, 4 + r() * 13, r(), 1.5 + r() * 3.5]));
  anim.push((t, w) => {
    const on = w.ball.x < -18; for (const m of veil) m.visible = on; if (!on) return;
    veil.forEach((m, k) => { seeds[k].forEach(([a, R, h, s], i) => { const q = a + t * (0.14 + k * 0.03) * (14 / R); m.put(i, c[0] + Math.cos(q) * R, c[1] - 2.6 - k * 0.5 + h * 1.6 + (R > 12 ? (R - 12) * h * 1.6 : 0), c[2] + Math.sin(q) * R, s, s * 0.34, Math.cos(q) * 0.8); }); m.done(); });
  });
}

function build(kit) {
  const { group, anim } = kit;
  water.uT.value = 0;
  group.add(sea(14, 17, 74, 72, 2.7, 190, 190));
  harbor(kit); storm(kit); mast(kit); bridge(kit); sunset(kit); glory(kit);
  anim.push((t) => { water.uT.value = t; });
}

// ───── 場所ごとの空気
const AIR = [
  // [中心, もや, 日の色, 日の強さ, にじみ, 雪, 雨, 画面の端の色, 中心の光]
  [[25, 36], '#c8a874', '#ffd890', 2.3, 0.4, 0, 0, '#8a7458', '#fff0c0'],
  [[13, 28], '#8c98a0', '#d4e4e4', 2.0, 0.34, 1, 0, '#24343c', '#e4ecdc'],
  [[13, 17], '#6c7880', '#e0e0d8', 2.3, 0.38, 0.8, 0, '#2c3844', '#ffe8b0'],
  [[6, -5], '#7c8490', '#c4d4ec', 2.2, 0.45, 0, 1, '#242c38', '#e8ecf4'],
  [[-18, -16], '#c86038', '#ffa068', 2.1, 0.5, 0, 0, '#5c1c24', '#ffd068'],
  [[-33, -28], '#d8b880', '#fff4dc', 1.5, 0.18, 0, 0, '#5c3c24', '#fffae0'],
].map(([c, haze, sun, power, bloom, snow, rain, edge, mid]) => ({ c, haze: lin(haze), sun: lin(sun), power, bloom, snow, rain, edge: new THREE.Color(edge), mid: new THREE.Color(mid) }));

const post = {
  uniforms: { uT: { value: 0 }, uBall: { value: new THREE.Vector2(0.5, 0.45) }, uRain: { value: 0 }, uSnow: { value: 0 }, uWhite: { value: 0 }, uLight: { value: 0 }, uAsp: { value: 1.6 }, uKey: { value: new THREE.Vector3() }, uEdge: { value: new THREE.Color() }, uMid: { value: new THREE.Color() } },
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px;uniform float uT,uRain,uSnow,uWhite,uLight,uAsp;uniform vec2 uBall;uniform vec3 uEdge,uMid,uKey;varying vec2 v;
${NOISE}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
  vec2 q=vec2(v.x*uAsp,v.y),b=vec2(uBall.x*uAsp,uBall.y);
  float d=distance(q,b);
  // 玉と見せ場のまわりは筆を止め、離れるほど指でこすったように流す
  float melt=smoothstep(.07,.42,d);
  float show=uKey.z*(1.-smoothstep(.14,.33,distance(q,vec2(uKey.x*uAsp,uKey.y))));
  melt*=1.-.8*show;
  // 筆は 3 段: 空は大きなぼかし、海はうねりに沿う長い筆、玉のまわりと手前は細かく
  float sky=smoothstep(.6,.86,v.y+(noise(q*3.)-.5)*.16)*melt*(1.-uLight);
  float fine=max(1.-smoothstep(.16,.42,d),smoothstep(.3,.04,v.y));
  float a=sin(q.x*3.1+q.y*5.+uT*.25)*.45+(noise(q*2.2)-.5)*1.3-.25;
  vec2 o=q-vec2(.5*uAsp,.62);float sw=atan(o.y,o.x)+1.7;
  a=mix(a,sw+(noise(q*4.)-.5),clamp(uSnow*.7+uLight,0.,1.)*.85);
  vec2 dir=vec2(cos(a),sin(a));
  // 4 つの区画のうち、色のそろった区画の平均を取る。面は厚塗りになり、縁は残る
  float R=mix(.8,2.,melt);vec3 best=vec3(0);float low=1e9;
  vec2 wob=(vec2(noise(q*60.),noise(q*60.+5.))-.5)*px*melt*fine*4.;
  for(int k=0;k<4;k++){vec2 s=vec2(k==1||k==3?1.:-1.,k>1?1.:-1.);vec3 m=vec3(0);float m2=0.;
    for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 c=texture2D(tDiffuse,v+wob+s*vec2(i,j)*R*px).rgb;m+=c;float l=lum(c);m2+=l*l;}
    m/=9.;float l=lum(m),va=m2/9.-l*l;if(va<low){low=va;best=m;}}
  vec3 c=best,sm=vec3(0);
  for(int i=-4;i<=4;i++)sm+=texture2D(tDiffuse,v+wob+dir*px*float(i)*(2.+melt*9.)).rgb;
  c=mix(c,sm/9.,melt*.7);
  vec3 wide=vec3(0);
  for(int i=0;i<16;i++){float f=float(i),an=f*2.4,r=8.+f*3.;wide+=texture2D(tDiffuse,v+vec2(cos(an),sin(an))*px*r).rgb;}
  c=mix(c,wide/16.,sky*.9);
  // にじむ光
  vec3 gl=vec3(0);
  for(int i=0;i<12;i++){float f=float(i),r=10.+f*3.5,an=f*2.4;vec3 s=texture2D(tDiffuse,v+vec2(cos(an),sin(an))*px*r).rgb;gl+=max(s-.55,0.);}
  c+=gl/12.*.55*(.4+melt)*(1.-uLight*.75);
  // 画面の中心は黄と白、まわりは青灰と茶
  float cen=1.-smoothstep(.12,.72,distance(q,vec2(.5*uAsp,.6)));
  c=mix(c,c+uMid*.16,cen*.5*melt*(1.-uLight*.8));
  float out_=smoothstep(.36,.98,distance(q,vec2(.5*uAsp,.52)));
  c=mix(c,uEdge*(.35+lum(c)*.95),out_*.62);
  // 長い筆のあと(海)と短い筆のあと(手前)
  vec2 along=vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x)));
  vec2 warp=vec2(noise(q*4.),noise(q*4.+9.));
  float br=noise(vec2(along.x*5.+warp.x*2.,along.y*34.+warp.y*3.))-.5;
  vec2 gg=q*34.,id=floor(gg),f=fract(gg)-.5;float an=noise(id*.37)*6.283;
  vec2 u=vec2(f.x*cos(an)+f.y*sin(an),f.y*cos(an)-f.x*sin(an));
  float br2=(noise(vec2(u.x*3.,u.y*11.)+id*7.1)-.5)*smoothstep(.62,.2,length(f));
  c*=1.+br*.26*melt*(1.-sky)*(1.-fine)+br2*.3*fine*smoothstep(.04,.12,d);
  // 空は厚く塗った光のかたまりと、その下側の影
  float lump=noise(q*3.6+vec2(uT*.03,0.)+noise(q*9.)*.5),under=noise(q*3.6+vec2(uT*.03,.16)+noise(q*9.)*.5);
  c+=vec3(1.,.93,.76)*smoothstep(.56,.74,lump)*sky*.36;
  c*=1.-smoothstep(.0,.2,under-lump)*sky*.28;
  // 白金はより明るく、影はより暗く
  float L0=lum(c);
  c*=mix(.62,1.,smoothstep(.02,.42,L0));
  c+=vec3(.2,.17,.1)*smoothstep(.6,.95,L0)*(1.-uLight*.6)*smoothstep(.03,.14,d);
  // 雪と雨
  for(int i=0;i<2;i++){float k=float(i);vec2 gg=vec2(q.x*(22.+k*13.)-q.y*7.+uT*(4.+k),q.y*(38.+k*18.)+q.x*13.+uT*(2.5+k));vec2 id=floor(gg),f=fract(gg)-.5;
    float on=step(.88,hash(id+k*13.));c=mix(c,vec3(.95,.96,.97),smoothstep(.34,.04,length(f*vec2(.8,1.3)))*on*uSnow*(.2+melt*.5));}
  for(int i=0;i<2;i++){float k=float(i);vec2 gg=vec2((q.x+q.y*.45)*(44.+k*34.),q.y*(2.6+k)+uT*(2.6+k));vec2 id=floor(gg);float on=step(.74,hash(id+k*17.));
    float ln=smoothstep(.2,0.,abs(fract(gg.x)-.5))*smoothstep(0.,.35,fract(gg.y))*smoothstep(1.,.45,fract(gg.y));c+=vec3(.42,.42,.4)*ln*on*uRain*(.3-k*.08)*(.4+melt);}
  // 蒸気で画面が白くなる。玉の近くは残す
  float st=noise(q*2.6+vec2(-uT*1.3,uT*.4))*.6+noise(q*7.+vec2(-uT*2.2,0.))*.4;
  c=mix(c,vec3(.97,.93,.86),clamp(uWhite*(.45+st),0.,.93)*smoothstep(.03,.2,d));
  gl_FragColor=vec4(c,1.);
}`,
};

const mood = (() => {
  const haze = new THREE.Color(), sc = new THREE.Color(), edge = new THREE.Color(), mid = new THREE.Color(), v = new V3(), w8 = [];
  return (t, w, { sun, haze: fog, bloom, ball, camera, scene }) => {
    const b = w.ball, p = ball.position, S = w.stage;
    let sum = 0;
    AIR.forEach((q, i) => { const d = (p.x - q.c[0]) ** 2 + (p.z - q.c[1]) ** 2; w8[i] = 1 / (d + 8) ** 3; sum += w8[i]; });
    let power = 0, glow = 0, snow = 0, rain = 0;
    haze.setRGB(0, 0, 0); sc.setRGB(0, 0, 0); edge.setRGB(0, 0, 0); mid.setRGB(0, 0, 0);
    AIR.forEach((q, i) => { const k = w8[i] / sum; for (const [to, from] of [[haze, q.haze], [sc, q.sun], [edge, q.edge], [mid, q.mid]]) { to.r += from.r * k; to.g += from.g * k; to.b += from.b * k; } power += q.power * k; glow += q.bloom * k; snow += q.snow * k; rain += q.rain * k; });
    const f = w.arashi?.f;
    // 嵐の目は、高い所にいるあいだ開いている
    const eye = ease((b.y - 7) / 7) * (p.x < 14 && p.z > 7 ? 1 : 0) * clamp((p.z - 7) / 4);
    air.eye = eye; air.snow = snow * (1 - eye * 0.75); air.rain = rain;
    haze.lerp(col.set('#e8c890'), eye * 0.6); mid.lerp(col.set('#fff4c0'), eye);
    const loco = w.arashi?.loco;
    air.white = loco === null || loco === undefined || b.y < 11 ? 0 : 0.62 * clamp(1 - Math.abs(loco + 5 - b.z) / 6);
    if (oncoming.z !== null) air.white = Math.max(air.white, 0.45 * clamp(1 - Math.abs(oncoming.z - 2.5 - b.z) / 3));
    air.light = clamp((-24 - p.x) / 14) + (w.done ? 0.2 : 0);
    fog.color.copy(haze); water.uHaze.value.copy(haze); water.uBall.value.copy(p);
    sun.color.copy(sc); sun.intensity = power * (1 + eye * 0.35); if (bloom) bloom.strength = glow;
    const u = post.uniforms;
    u.uT.value = t; u.uSnow.value = air.snow; u.uRain.value = air.rain; u.uWhite.value = air.white; u.uLight.value = air.light; u.uAsp.value = camera.aspect;
    u.uEdge.value.copy(edge).convertLinearToSRGB(); u.uMid.value.copy(mid).convertLinearToSRGB();
    ball.updateWorldMatrix(true, false); ball.getWorldPosition(v).project(camera); u.uBall.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
    let key = null;
    if (p.z > 31) { const s = SHIPS.reduce((a, q) => (Math.hypot(q[0] - p.x, q[1] - 36) < Math.hypot(a[0] - p.x, a[1] - 36) ? q : a)); key = [s[0], 3 + 2.4 * s[2], s[1]]; }
    else if (oncoming.z !== null) key = [2.2, 13.2, oncoming.z];
    else if (p.z > 16 && p.x > 8) key = [STEAMER[0], STEAMER[1] + 0.6, STEAMER[2]];
    if (key) { v.set(...key); ball.parent.localToWorld(v).project(camera); u.uKey.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 1); } else u.uKey.value.z = 0;
    // 巻き上げのあいだはカメラを引いて見上げる。光の中では少し引く
    const up = f ? ease(Math.min(f.t / 1.4, (S.SPIN + 1.7 - f.t) / 1.2)) : 0;
    // すれ違いの間は少し引いて奥を向き、機関車の顔を入れる
    const face = oncoming.z === null ? 0 : ease(1 - Math.abs(oncoming.z + 2 - b.z) / 8);
    const wide = 5 * up + 4 * clamp((-28 - p.x) / 8) + 4 * face;
    camera.fov = 30 + wide; camera.updateProjectionMatrix(); camera.lookAt(-1.3 * face, 1.1 * face - 1.2 * up, -0.5 * face);
  };
})();

export default {
  ground: 2, dust: [0.1, 0.05, '#fff0c8'],
  floor: Object.fromEntries(['main', 'station', 'parlor', 'nest', 'tower', 'ice', 'court', 'fair', 'cloud', 'chute'].map((k) => [k, k === 'ice' ? ['#ffffff', '#ffffff'] : ['#ffffff', '#dfe0dc']])),
  rail: { color: '#4c4440', roughness: 0.4, metalness: 0.3, emissive: '#080808', onBeforeCompile: misty },
  trim: { color: '#fff6e0', roughness: 0.35, metalness: 0.3, emissive: '#6c6450', onBeforeCompile: misty },
  skirt: 0.55, thick: 0.28,
  mat: (name) => floorMat(name === 'main' || name === 'floor' ? 'station' : name),
  side: (name) => sideMat(name),
  paint: (s, u, v) => (Math.abs(v - 0.5) > 0.4 ? '#b8b8b4' : '#ffffff'),
  mover, goal, check,
  sky(g, W, H) {
    const r = rng(9), q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#54606c'); q.addColorStop(0.35, '#c8a878'); q.addColorStop(0.6, '#f0d8a0'); q.addColorStop(1, '#5c4838');
    g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = Math.atan2(y - H * 0.4, x - W * 0.55) + Math.PI / 2; dab(g, x, y, a, W * (0.03 + r() * 0.1), H * (0.008 + r() * 0.03), pick(r, ['#fff2c8', '#d8a868', '#8c8c94', '#f8d888', '#a87c5c', '#ffffff']), 0.25); }
  },
  build, mood, post,
};
