// 「瓶の中の船」の見た目。灯台守の部屋の上に、海の入った瓶が浮かぶ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -2, Y = 9.4, PIVOT = 1;
const clock = { value: 0 }, storm = { value: 1 }, flash = { value: 0 };
const state = { beam: null, goal: null, desk: null };
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (a, b, v) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };
const V3 = (p) => new THREE.Vector3(...p);

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c);
  for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); return q;
};
const block = (w, h, d, p, c, r) => tint(put(new THREE.BoxGeometry(w, h, d), p, r), c);
const pole = (r0, r1, h, p, c, k = 10, r) => tint(put(new THREE.CylinderGeometry(r0, r1, h, k), p, r), c);
const orb = (rad, p, c, s, a = 12, b = 9) => tint(put(new THREE.SphereGeometry(rad, a, b), p, [0, 0, 0], s), c);
const ring = (rad, t, p, c, r = [Math.PI / 2, 0, 0], k = 40, s) => tint(put(new THREE.TorusGeometry(rad, t, 6, k), p, r, s), c);
const tube = (pts, r, c, seg = 24, k = 6) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k), c);
const joined = (list, m, shadow = false) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();
const made = {};
const once = (k, f) => (made[k] ||= f());

// ───── 床の絵（4×4 マス。色は頂点色が持つので明暗だけ）
const pic = (k, draw) => once('pic-' + k, () => canvasTex(512, (g, s) => draw(g, s, rng(k.length * 731 + 5))));
const gray = (v) => `rgb(${v},${v},${v})`;
const speckle = (g, s, r, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3); } };
const grain = (g, s, r, rows, seam) => {
  const h = s / rows;
  for (let j = 0; j < rows; j++) {
    g.fillStyle = gray(180 + r() * 60 | 0); g.fillRect(0, j * h, s, h);
    for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(60,40,20,${0.12 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; const y = j * h + r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 12 - 6, s * 0.7, y + r() * 12 - 6, s, y); g.stroke(); }
    g.fillStyle = gray(seam); g.fillRect(0, j * h, s, 4);
    const x = r() * s; g.fillRect(x, j * h, 4, h);
    g.fillStyle = gray(250); for (const dx of [-14, 16]) { g.beginPath(); g.arc((x + dx + s) % s, j * h + h / 2, 4, 0, TAU); g.fill(); }
  }
};
const TEX = {
  deck: () => pic('deck', (g, s, r) => grain(g, s, r, 10, 55)),
  table: () => pic('shelf', (g, s, r) => { grain(g, s, r, 4, 90); for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s; g.strokeStyle = 'rgba(70,45,20,.4)'; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, y, k * 7, k * 3, 0, 0, TAU); g.stroke(); } } }),
  ice: () => pic('ice', (g, s, r) => { g.fillStyle = gray(232); g.fillRect(0, 0, s, s); speckle(g, s, r, 2600, 0.16); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; g.lineWidth = 1 + r() * 2; let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo((x += r() * 60 - 30), (y += r() * 60 - 30)); g.stroke(); } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(90,130,170,.35)'; g.beginPath(); g.arc(r() * s, r() * s, 2 + r() * 9, 0, TAU); g.stroke(); } }),
  bed: () => pic('sand', (g, s, r) => { g.fillStyle = gray(222); g.fillRect(0, 0, s, s); speckle(g, s, r, 9000, 0.14); for (let i = 0; i < 22; i++) { const y = i * s / 22; g.strokeStyle = 'rgba(120,90,50,.28)'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x * TAU / s * 3 + i) * 8); g.stroke(); } for (let i = 0; i < 24; i++) { g.fillStyle = gray(250); const x = r() * s, y = r() * s, a = r() * TAU; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 7 + r() * 5, a, a + 2.2); g.fill(); } }),
};
const floorMat = (k) => once('floor-' + k, () => {
  const n = TEX[k] ? k : 'deck', map = TEX[n]();
  return phys({ map, bumpMap: map, bumpScale: 1, vertexColors: true, roughness: n === 'ice' ? 0.12 : n === 'table' ? 0.42 : 0.7, clearcoat: n === 'ice' || n === 'table' ? 0.7 : 0 });
});
const SIDE = { main: '#8a4f2a', table: '#6e3f24', ice: '#5c9fc4', bed: '#c79a68', leaf: '#8a6a44', chute: '#6fc6cf' };
const sideMat = (k) => once('side-' + k, () => phys({ map: TEX.deck(), color: SIDE[k] || SIDE.main, roughness: k === 'ice' ? 0.15 : 0.7, side: THREE.DoubleSide }));

const M = {
  paint: () => once('paint', () => phys({ roughness: 0.62, vertexColors: true })),
  wood: () => once('wood', () => phys({ map: TEX.table(), roughness: 0.5, vertexColors: true, clearcoat: 0.3 })),
  metal: () => once('metal', () => phys({ metalness: 0.9, roughness: 0.26, vertexColors: true })),
  shiny: () => once('shiny', () => phys({ roughness: 0.08, clearcoat: 1, vertexColors: true })),
  cloth: () => once('cloth', () => phys({ roughness: 0.85, vertexColors: true, side: THREE.DoubleSide, emissive: '#2a2016' })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.2, 2.2, 2.2) })),
  dim: () => once('dim', () => new THREE.MeshBasicMaterial({ vertexColors: true })),
};
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\n';
const shader = (vert, frag, uniforms = {}, set = {}) => new THREE.ShaderMaterial({ uniforms: { t: clock, st: storm, fl: flash, ...uniforms }, vertexShader: vert, fragmentShader: 'uniform float t,st,fl;\n' + NOISE + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...set });
const UV = 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const add2 = { blending: THREE.AdditiveBlending };
const soft = (c, a, pow = 2) => once('soft' + c + a + pow, () => shader(UV, `uniform vec3 c;varying vec2 q;void main(){float d=length(q-.5)*2.;float a=pow(max(0.,1.-d),${pow.toFixed(1)})*${a.toFixed(2)};gl_FragColor=vec4(c*a,a);}`, { c: { value: lin(c) } }, add2));
const halo = (c, a, r, p = [0, 0, 0]) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), soft(c, a))); o.quaternion.copy(FACING); o.position.set(...p); return o; };
const pool = (c, a, w, d, p) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), soft(c, a, 1.4))); o.position.set(...p); return o; };

// ───── ガラス。縁だけが光り、向こう側には窓とろうそくがゆがんで映る
const GLASS_V = 'varying vec3 n,v,p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}';
const glassMat = (c, k = 1) => once('glass' + c + k, () => shader(GLASS_V, `uniform vec3 c;uniform float k;varying vec3 n,v,p;
void main(){vec3 N=normalize(n),V=normalize(v);float f=max(0.,1.-abs(dot(N,V)));float rim=pow(f,3.);
float s=pow(max(0.,abs(dot(N,normalize(vec3(-.5,.66,.56))))),28.)*.75+smoothstep(.04,0.,abs(f-.82))*.35;
vec2 w=vec2(p.x*.22+p.z*.2+sin(p.y*.55)*.6,p.y*.34+sin(p.x*.35+p.z*.3)*.5);
vec2 g=abs(fract(w)-.5);float pane=(gl_FrontFacing?0.:1.)*smoothstep(.07,.02,min(g.x,g.y))*smoothstep(.55,.75,vn(floor(w*.5)+3.));
float fire=(gl_FrontFacing?0.:1.)*smoothstep(.76,.93,vn(w*.9+vec2(sin(t*2.)*.03,-t*.05)));
vec3 col=mix(c,vec3(1.),clamp(rim+s,0.,1.))+fire*vec3(1.2,.5,.1)+fl*vec3(.5,.6,.9);
float a=(.015+rim*.55+s*.6+pane*.12+fire*.18+fl*.12*rim)*k*(gl_FrontFacing?.75:1.);
gl_FragColor=vec4(col,clamp(a,0.,.85));}`, { c: { value: lin(c) }, k: { value: k } }));
// 瓶の形。axis の向きに、口 from から底 to まで
const bottle = (from, to, R, c, k, mouth = 0.3, seg = 40) => {
  const a = V3(from), d = V3(to).sub(a), L = d.length(), pts = [[mouth * 1.12, 0], [mouth, 0.02], [mouth, 0.09], [mouth + 0.06, 0.14], [0.7, 0.2], [0.95, 0.27], [1, 0.36], [1, 0.9], [0.95, 0.96], [0.7, 0.99], [0.01, 1]];
  const g = new THREE.LatheGeometry(pts.map(([r, u]) => new THREE.Vector2(r * R, u * L)), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate(...from);
  const o = fx(new THREE.Mesh(g, glassMat(c, k))); o.renderOrder = 4; return o;
};
// 口のコルクと縁
const collar = (p, dir, r, list) => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V3(dir).normalize()), m = new THREE.Matrix4().compose(V3(p), q, V3([1, 1, 1]));
  list.push(tint(new THREE.TorusGeometry(r, 0.2, 10, 40).applyMatrix4(m), '#c89458'), tint(new THREE.TorusGeometry(r + 0.19, 0.05, 6, 40).applyMatrix4(m), '#e8b860'));
  list.push(tint(new THREE.TorusGeometry(r - 0.17, 0.08, 6, 40).applyMatrix4(m), '#ffd880'));
};
const bubbles = (add, box, n, seed, c = '#cfeeff') => {
  const r = rng(seed), list = [], [x0, x1, y0, y1, z0, z1] = box;
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), once('bub' + c, () => new THREE.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: 0.55, depthWrite: false })), n);
  for (let i = 0; i < n; i++) list.push([x0 + r() * (x1 - x0), r(), z0 + r() * (z1 - z0), 0.025 + r() * r() * 0.09]);
  im.frustumCulled = false; add(fx(im));
  return (t) => { list.forEach((q, i) => { const u = (q[1] + t * 0.07 * (0.6 + q[3] * 8)) % 1; im.setMatrixAt(i, place([q[0] + Math.sin(t + i) * 0.1, y0 + u * (y1 - y0), q[2]], [0, 0, 0], q[3])); }); im.instanceMatrix.needsUpdate = true; };
};

// ───── 海。澄んだ樹脂の青に、波頭だけ白く
const SEA_V = 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SEA_F = `uniform vec3 deep,lit,sky;uniform float amp,a;varying vec3 p;
void main(){vec2 q=p.xz;float n=vn(q*.55+vec2(t*.25,t*.1))*.6+vn(q*1.5-vec2(t*.4,t*.2))*.4;
float w=sin(q.x*1.3+q.y*.5-t*1.6+n*5.)*.5+.5;float foam=smoothstep(1.-.09*min(amp,.5),1.,w)*smoothstep(.42,.62,n)+step(1.5,amp)*.45*smoothstep(.9,1.,sin(q.x*3.6+q.y*1.4-t*2.4+n*8.))*smoothstep(.45,.7,n);
float ca=pow(1.-abs(vn(q*1.9+t*.35)-vn(q*1.9-t*.3+7.)),9.);
vec3 c=mix(deep,lit,smoothstep(.3,.78,n+w*.12))+ca*sky*.35+foam*vec3(.95,1.,1.)+pow(vn(q*5.+t),14.)*4.*sky+fl*vec3(.35,.45,.7);
gl_FragColor=vec4(c,a);}`;
const seaMat = (deep, lit, sky, amp, a = 0.94) => shader(SEA_V, SEA_F, { deep: { value: lin(deep) }, lit: { value: lin(lit) }, sky: { value: lin(sky) }, amp: { value: amp }, a: { value: a } }, { depthWrite: true });
// 角の丸い海の板
const seaPlate = (x0, x1, z0, z1, y, mat) => {
  const w = x1 - x0, d = z1 - z0, k = Math.min(w, d) * 0.45, s = new THREE.Shape();
  s.moveTo(x0 + k, -z0); s.lineTo(x1 - k, -z0); s.quadraticCurveTo(x1, -z0, x1, -z0 - k); s.lineTo(x1, -z1 + k); s.quadraticCurveTo(x1, -z1, x1 - k, -z1); s.lineTo(x0 + k, -z1); s.quadraticCurveTo(x0, -z1, x0, -z1 + k); s.lineTo(x0, -z0 - k); s.quadraticCurveTo(x0, -z0, x0 + k, -z0);
  const g = new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2).translate(0, y, 0);
  const o = fx(new THREE.Mesh(g, mat)); o.renderOrder = 1; return o;
};

// ───── 小さな船
const tinyShip = (s) => {
  const g = new THREE.Group(), hull = [tint(put(new THREE.SphereGeometry(1, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0, 0], [0, 0, 0], [1.3, 0.55, 0.5]), '#7a3a22'), block(2.3, 0.08, 0.8, [0, 0, 0], '#c08a52'), block(2.4, 0.1, 0.86, [0, -0.12, 0], '#e8c070'), pole(0.035, 0.05, 2.2, [-0.25, 1.1, 0], '#5a3418', 6), pole(0.03, 0.04, 1.6, [0.55, 0.8, 0], '#5a3418', 6), pole(0.02, 0.02, 1, [1.6, 0.25, 0], '#5a3418', 5, [0, 0, -1.2])];
  const sail = (x, y, w, h, c) => { const p = new THREE.PlaneGeometry(w, h, 6, 4), A = p.attributes.position; for (let i = 0; i < A.count; i++) { const u = A.getX(i) / w + 0.5, v = A.getY(i) / h + 0.5; A.setZ(i, Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.8 + 0.3) * w * 0.3); } p.computeVertexNormals(); return tint(put(p, [x, y, 0], [0, 0.5, 0]), c); };
  g.add(joined(hull, M.paint()), joined([sail(-0.25, 1.5, 1.1, 0.8, '#fff2d8'), sail(-0.25, 0.7, 1.25, 0.66, '#fff2d8'), sail(0.55, 0.9, 0.85, 0.9, '#f4dcc0'), tint(put(new THREE.PlaneGeometry(0.4, 0.18), [-0.05, 2.25, 0]), '#d8422e')], M.cloth()));
  g.scale.setScalar(s); return g;
};

// ───── 仕掛け
const cageBody = (m, kit, wood, brass) => {
  const g = new THREE.Group(), w = m.hw;
  const list = wood;
  const door = [0, 1].map((e) => { const d = m.sides[e], q = new THREE.Group(), bar = [block(w * 2, 0.08, 0.08, [0, 0.5, 0], '#e8b860'), block(w * 2, 0.08, 0.08, [0, 0.14, 0], '#e8b860')]; for (let i = 0; i < 6; i++) bar.push(pole(0.025, 0.025, 0.48, [-w * 0.9 + i * w * 0.36, 0.27, 0], '#e8b860', 6)); q.add(joined(bar, M.metal())); if (d === 'n' || d === 's') q.position.z = d === 'n' ? -w : w; else { q.position.x = d === 'w' ? -w : w; q.rotation.y = Math.PI / 2; } q.userData.d = d; g.add(q); return q; });
  if (list.length) g.add(joined(list, M.wood(), true));
  if (brass.length) g.add(joined(brass, M.metal()));
  kit.anim.push(() => { for (const d of door) d.position.y += (((m.open || '').includes(d.userData.d) ? -0.62 : 0) - d.position.y) * 0.18; });
  return g;
};
const MOVER = {
  // 羅針盤の針
  needle(m, kit) {
    const o = new THREE.Group(), spin = new THREE.Group(), L = m.len, w = m.w;
    const half = (s, c) => { const g = new THREE.CylinderGeometry(0.001, 0.2, L, 4); g.rotateZ(-s * Math.PI / 2); g.scale(1, 0.55, 1); g.translate(s * L / 2, 0, 0); return tint(g, c); };
    spin.add(joined([half(1, '#e0402e'), half(-1, '#f4f0e4'), pole(0.17, 0.2, 0.34, [0, 0.02, 0], '#ffd070', 16), orb(0.1, [0, 0.24, 0], '#ffd070')], M.shiny(), true));
    spin.position.y = 0.2;
    const dial = [ring(L + 0.35, 0.09, [0, 0.03, 0], '#e8b860'), ring(L + 0.1, 0.02, [0, 0.015, 0], '#ffd880')];
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, big = i % 4 === 0; dial.push(block(big ? 0.4 : 0.2, 0.012, big ? 0.07 : 0.035, [Math.cos(a) * L, 0.008, Math.sin(a) * L], big ? '#3a2416' : '#8a6238', [0, -a, 0])); }
    o.add(joined(dial, M.metal()), spin); o.position.set(m.x, m.y, m.z);
    kit.anim.push(() => { spin.rotation.y = m.yaw; });
    return o;
  },
  // 浮き
  buoy(m, kit) {
    const o = new THREE.Group(), r = m.r, h = m.tall;
    o.add(joined([pole(r * 0.8, r, h * 0.35, [0, h * 0.17, 0], '#d8402e', 18), pole(r * 0.62, r * 0.8, h * 0.3, [0, h * 0.5, 0], '#f6f0e0', 18), pole(r * 0.3, r * 0.62, h * 0.35, [0, h * 0.82, 0], '#d8402e', 18), ring(r, 0.07, [0, 0.07, 0], '#3a2a20')], M.shiny(), true), joined([orb(0.09, [0, h + 0.08, 0], '#ffd25a')], M.glow()));
    kit.anim.push((t, w) => { const k = Math.exp(-Math.max(0, w.t - m.hit) * 4) * (w.t - m.hit < 1 ? 0.25 : 0); o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  },
  barrel(m, kit) {
    const o = new THREE.Group(), r = m.r, h = m.tall;
    const body = new THREE.LatheGeometry([[0.01, 0], [0.82, 0], [1, 0.3], [1.02, 0.5], [1, 0.7], [0.82, 1], [0.01, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * h)), 18);
    o.add(joined([tint(body, '#a86430')], M.wood(), true), joined([0.18, 0.82].map((u) => ring(r * 0.95, 0.04, [0, h * u, 0], '#e8b860', undefined, 24)), M.metal()), joined([ring(r * 0.45, 0.03, [0, h + 0.01, 0], '#f0d8a0', undefined, 24)], M.paint()));
    kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  // 氷山
  berg(m, kit) {
    const o = new THREE.Group(), r = m.r, h = m.tall;
    const g = new THREE.IcosahedronGeometry(r, 1), A = g.attributes.position;
    for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = 0.85 + 0.3 * Math.abs(Math.sin(x * 9.1 + z * 7.3 + y * 5)); A.setXYZ(i, x * k, Math.max(0, y * h / r * 0.8 * k + h * 0.35), z * k); }
    g.computeVertexNormals();
    o.add(joined([tint(g, '#d8f4ff'), tint(new THREE.ConeGeometry(r * 0.45, h * 0.7, 5).translate(r * 0.4, h * 0.45, -r * 0.3).toNonIndexed(), '#aee2ff')], once('berg', () => phys({ roughness: 0.06, clearcoat: 1, vertexColors: true, flatShading: true, emissive: '#10405a' })), true));
    kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  // 帆柱のかご。帆柱は弧を描いて起き、帆がひらく
  mast(m, kit) {
    const o = new THREE.Group(), w = m.hw, mx = 17.3;
    const nest = cageBody(m, kit, [pole(w * 1.55, w * 1.25, 0.2, [0, -0.12, 0], '#b87a40', 20), pole(w * 0.9, 0.2, 0.45, [0, -0.44, 0], '#8a5228', 16)], [ring(w * 1.55, 0.06, [0, -0.02, 0], '#e8b860'), ...[[-1, -1], [-1, 1], [1, -1]].map(([a, b]) => pole(0.04, 0.04, 0.75, [a * w, 0.36, b * w], '#e8b860', 8)), block(1.65, 0.16, 0.16, [-w - 0.75, -0.14, 0], '#e8b860')]);
    o.add(nest);
    const spar = new THREE.Group(); spar.position.set(mx, Y + 0.16, PIVOT);
    const rig = new THREE.Group(); spar.add(rig);   // 桁と帆。起き上がりながら手前を向く
    spar.add(joined([pole(0.13, 0.22, 8.2, [0, 0, 4.1], '#9a5c2c', 12, [Math.PI / 2, 0, 0])], M.wood(), true));
    rig.add(joined([...[2.6, 5.2].map((z) => pole(0.08, 0.08, 6.3, [-3.05, 0.02, z], '#8a5028', 8, [0, 0, Math.PI / 2])), pole(0.07, 0.07, 4.1, [-2.05, 0.02, 7.2], '#8a5028', 8, [0, 0, Math.PI / 2])], M.wood(), true));
    spar.add(joined([0.8, 2.6, 5.2, 7.2].map((z) => ring(0.2, 0.05, [0, 0, z], '#e8b860', [0, 0, 0], 20)), M.metal()));
    spar.add(joined([tint(put(new THREE.PlaneGeometry(1.3, 0.55), [-0.66, 0, 8.3], [Math.PI / 2, 0, 0]), '#e0402e'), orb(0.16, [0, 0, 8.25], '#ffd070')], M.cloth()));
    // 帆。上の桁からほどけて下りる
    const sail = (top, len, wide) => {
      const g = new THREE.PlaneGeometry(wide, len, 10, 8), A = g.attributes.position, C = [], k = new THREE.Color();
      for (let i = 0; i < A.count; i++) {
        const u = A.getX(i) / wide + 0.5, v = 0.5 - A.getY(i) / len, belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.85;
        A.setXYZ(i, -0.15 - u * wide, belly + 0.08, -v * len);
        k.set((v > 0.28 && v < 0.6) ? '#d0342a' : Math.round(u * 8) % 2 ? '#fff6e0' : '#f4e2bc'); C.push(k.r, k.g, k.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const s = new THREE.Mesh(g, M.cloth()); s.position.z = top; s.castShadow = true; rig.add(s); return s;
    };
    const sails = [sail(2.55, 2.25, 6), sail(5.15, 2.55, 5.5), sail(7.15, 1.95, 3.8)];
    o.add(spar);
    // 帆を引く麻の糸と、長い真ちゅうのピンセット
    const thread = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), once('hemp', () => phys({ color: '#f0d8a0', emissive: '#4a3a18', roughness: 0.9 }))));
    const twee = new THREE.Group();
    const arm = (s) => tube([[0, 0, s * 0.08], [-1.2, 0.9, s * 0.3], [-3.5, 3, s * 0.55], [-7, 6.5, s * 0.2]], 0.11, '#e8b860', 32, 7);
    twee.add(joined([arm(1), arm(-1), orb(0.2, [-7, 6.5, 0], '#c89040'), orb(0.1, [0, 0, 0], '#ffe0a0')], M.metal(), true));
    o.add(thread, twee);
    const stars = Array.from({ length: 16 }, (_, i) => { const x = 17 - (i % 4) * 1.35 - (i % 3) * 0.3, y = 10.4 + (i * 7 % 16) * 0.42, q = halo('#fff0c0', 1, 0.34, [x, y, PIVOT + (17.3 - x) * 0.9 + 0.4]); o.add(q); return [q, x, y, i * 2.4]; });
    const tip = V3([0, 0, 0]), hand = V3([0, 0, 0]), dir = V3([0, 0, 0]), up = V3([0, 1, 0]);
    kit.anim.push((t) => {
      const a = Math.atan2(m.py - Y, m.pz - PIVOT), s = clamp(a / (Math.PI / 2));
      nest.position.set(m.px, m.py, m.pz); spar.rotation.x = -a; rig.rotation.z = s * Math.PI / 4;
      sails.forEach((q, i) => { const u = ease(0.18 + i * 0.2, 0.5 + i * 0.24, s); q.scale.set(1, 0.15 + u * 0.85 * (1 + 0.05 * Math.sin(t * 2 + i)), 0.08 + u * 0.92); });
      tip.set(mx, Y - 0.1 + 8 * Math.sin(a), PIVOT + 8 * Math.cos(a));
      hand.set(mx - 1.4 - 1.2 * s, 12.5 + 6.8 * s, -0.4 - 0.6 * s);
      twee.position.copy(hand);
      stars.forEach(([q, x, y, p], i) => { const on = s > 0.8, k = on ? Math.max(0, Math.sin(t * 4 + p)) : 0; q.visible = k > 0.05; q.scale.setScalar(k + 0.01); });
      dir.subVectors(tip, hand); const L = dir.length(); thread.position.copy(hand).addScaledVector(dir, 0.5); thread.scale.set(1, L, 1); thread.quaternion.setFromUnitVectors(up, dir.normalize());
    });
    return o;
  },
  // はじけるコルク
  cork(m, kit) {
    const o = new THREE.Group(), r = m.r;
    const plug = joined([pole(r * 0.92, r * 0.74, 0.34, [0, -0.13, 0], '#d8a864', 28), ...[0.3, 0.6].map((k) => ring(r * k, 0.025, [0, 0.045, 0], '#8a5a2c')), ...Array.from({ length: 22 }, (_, i) => orb(0.035, [Math.cos(i * 2.4) * r * 0.85 * Math.sqrt(i / 22), 0.035, Math.sin(i * 2.4) * r * 0.85 * Math.sqrt(i / 22)], '#9a6a38', [1, 0.3, 1], 6, 4))], M.paint(), true);
    o.add(plug, joined([ring(r, 0.09, [0, -0.02, 0], '#e8b860')], M.metal()));
    const arrow = joined([-0.25, 0.2].map((d) => tint(put(new THREE.ConeGeometry(0.2, 0.34, 3), [d * m.dir[0], 0.06, d * m.dir[1]], [0, Math.atan2(m.dir[0], m.dir[1]), 0], [1, 1, 1]).toNonIndexed(), '#ffb23c')), M.glow()); o.add(arrow);
    const puffs = []; for (let i = 0; i < 10; i++) { const s = halo('#fff0c8', 0.9, 0.4); s.visible = false; o.add(s); puffs.push(s); }
    o.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => {
      const a = w.t - m.hit, on = a >= 0 && a < 1;
      plug.position.y = on ? Math.max(0, Math.sin(Math.min(1, a * 2.6) * Math.PI)) * 0.55 : 0.03 * Math.sin(t * 4);
      arrow.children; arrow.position.y = 0.45 + 0.12 * Math.sin(t * 5) + plug.position.y; arrow.visible = !on;
      puffs.forEach((s, i) => { s.visible = on; const u = a * 2.2; s.position.set(Math.cos(i * 0.63) * u * 0.9, 0.2 + u * (0.3 + (i % 3) * 0.5), Math.sin(i * 0.63) * u * 0.9); s.scale.setScalar(Math.max(0.01, 1 - a)); });
    });
    return o;
  },
  // 渦
  whirl(m, kit) {
    const o = new THREE.Group(), r = m.r;
    const top = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), shader('varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `uniform float R;varying vec2 q;void main(){float d=length(q)/R,a=atan(q.y,q.x);float s=sin(a*3.+d*11.)*.5+.5;float n=vn(q*3.);vec3 c=mix(vec3(.015,.11,.23),vec3(.12,.55,.66),s*(.5+n*.6))+smoothstep(.82,1.,s)*smoothstep(.15,.5,d)*vec3(.7,.9,1.)*(.5+n)+smoothstep(.9,1.,d)*vec3(.5,.7,.8);gl_FragColor=vec4(c,1.);}`, { R: { value: r } }, { depthWrite: true, transparent: false }));
    o.add(top, joined([ring(r, 0.09, [0, -0.02, 0], '#dff6ff', undefined, 56)], M.shiny()));
    const chips = []; for (let i = 0; i < 7; i++) chips.push(tint(put(new THREE.IcosahedronGeometry(0.11, 0), [Math.cos(i * 0.9) * r * (0.55 + (i % 3) * 0.17), 0.02, Math.sin(i * 0.9) * r * (0.55 + (i % 3) * 0.17)], [i, i, 0], [1, 0.4, 1]), '#eafaff'));
    o.add(joined(chips, M.shiny()));
    o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
    return o;
  },
  // 瓶の舟
  boat(m, kit) {
    const o = new THREE.Group(), w = m.hw;
    const hull = put(new THREE.SphereGeometry(1, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), [0, -0.1, 0], [0, 0, 0], [w * 1.7, 0.75, w * 2.3]);
    const nest = cageBody(m, kit, [tint(hull, '#8a4a28'), block(w * 2.3, 0.12, w * 2.3, [0, -0.07, 0], '#d8a060')], [ring(1, 0.04, [0, -0.1, 0], '#e8b860', [Math.PI / 2, 0, 0], 48, [w * 1.7, w * 2.3, 1])]);
    const mini = tinyShip(0.42); mini.position.set(-w * 1.3, 0.1, -w * 0.2);
    nest.add(mini);
    const wakes = []; for (let i = 0; i < 6; i++) { const s = pool('#e8ffff', 0.5, 1.4, 1.4, [0, -0.5, 0]); o.add(s); wakes.push(s); }
    o.add(nest);
    kit.anim.push((t) => { nest.position.set(m.px, m.py, m.pz); const go = m.s > 0 && m.s < 1; wakes.forEach((s, i) => { const u = (t * 1.3 + i / 6) % 1; s.visible = go; s.position.set(m.px + (i % 2 ? 1 : -1) * u * 0.9, m.py - 0.5, m.pz + u * 2.4); s.scale.setScalar(0.4 + u); }); });
    return o;
  },
};

// ───── 部屋。海図の机、ろうそく、雨の窓、棚の小瓶
const chart = () => once('chart', () => canvasTex(2048, (g, s) => {
  const r = rng(91), q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.72); q.addColorStop(0, '#d2b27a'); q.addColorStop(1, '#85603a'); g.fillStyle = q; g.fillRect(0, 0, s, s);
  speckle(g, s, r, 16000, 0.07);
  for (let i = 0; i < 26; i++) { const cx = r() * s, cy = r() * s, R = 40 + r() * 170; for (let k = 0; k < 3; k++) { g.beginPath(); for (let j = 0; j <= 30; j++) { const a = j / 30 * TAU, d = R * (1 + k * 0.14) * (1 + 0.28 * Math.sin(a * 3 + i) + 0.16 * Math.sin(a * 7 + i * 2)); g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7); } g.closePath(); if (!k) { g.fillStyle = 'rgba(150,120,60,.42)'; g.fill(); } g.strokeStyle = `rgba(80,45,20,${k ? 0.22 : 0.7})`; g.lineWidth = k ? 2 : 4; g.stroke(); } }
  g.strokeStyle = 'rgba(120,70,30,.33)'; g.lineWidth = 2;
  const hubs = [[0.25, 0.3], [0.7, 0.62], [0.45, 0.85], [0.82, 0.18]];
  for (const [u, v] of hubs) for (let i = 0; i < 32; i++) { g.beginPath(); g.moveTo(u * s, v * s); g.lineTo(u * s + Math.cos(i / 32 * TAU) * s, v * s + Math.sin(i / 32 * TAU) * s); g.stroke(); }
  for (const [u, v] of hubs) { const x = u * s, y = v * s; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, L = i % 4 === 0 ? 150 : i % 2 ? 60 : 100; g.fillStyle = i % 2 ? '#7a3a20' : '#2c4a5a'; g.beginPath(); g.moveTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.lineTo(x + Math.cos(a + 1.6) * 18, y + Math.sin(a + 1.6) * 18); g.lineTo(x, y); g.fill(); } g.strokeStyle = '#6a3418'; g.lineWidth = 6; for (const R of [70, 160]) { g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); } }
  g.strokeStyle = 'rgba(90,30,20,.75)'; g.setLineDash([18, 14]); g.lineWidth = 6; g.beginPath(); g.moveTo(150, 300); g.bezierCurveTo(900, 200, 700, 1300, 1850, 1700); g.stroke(); g.setLineDash([]);
}));

// 出発のとき手前にぼけて見える道具。左は窓の青、右はランプの橙を受ける
function deskNear(kit, add) {
  const art = (key, lit, draw) => once('near-' + key, () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, (g, s) => {
    g.filter = 'blur(5px)'; g.save(); g.scale(s / 512, s / 512); draw(g); g.restore();
    g.filter = 'none'; g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(0, 0, s, s); q.addColorStop(0, lit[0]); q.addColorStop(1, lit[1]); g.fillStyle = q; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'source-over';
  }) }));
  const dot = (g, x, y, r, c, w) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
  const chartArt = (g) => {
    g.translate(256, 256); g.rotate(0.28); g.fillStyle = '#e8d4a4'; g.fillRect(-210, -150, 420, 300);
    g.strokeStyle = '#8a5a30'; g.lineWidth = 7; g.strokeRect(-188, -128, 376, 256);
    for (const [x, y, r] of [[-80, -30, 70], [90, 40, 52], [60, -80, 26]]) { dot(g, x, y, r, '#a8a460'); dot(g, x, y, r, '#5a4420', 7); }
    g.setLineDash([22, 16]); g.strokeStyle = '#a02c1c'; g.lineWidth = 11; g.beginPath(); g.moveTo(-170, 100); g.bezierCurveTo(-20, 120, -40, -90, 160, -60); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#c8aa74'; g.fillRect(-236, -160, 40, 320); g.fillStyle = '#8a6a40'; g.fillRect(-236, -160, 14, 320);
  };
  const compassArt = (g) => {
    dot(g, 256, 256, 200, '#c89840'); dot(g, 256, 256, 165, '#f6ecd0'); dot(g, 256, 256, 200, '#f4d078', 18); dot(g, 256, 256, 120, '#6a4a28', 6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - 0.4, L = i % 2 ? 80 : 150; g.fillStyle = i === 0 ? '#c03420' : i % 2 ? '#8a6a40' : '#24445a'; g.beginPath(); g.moveTo(256 + Math.cos(a) * L, 256 + Math.sin(a) * L); g.lineTo(256 + Math.cos(a + 1.6) * 26, 256 + Math.sin(a + 1.6) * 26); g.lineTo(256 + Math.cos(a - 1.6) * 26, 256 + Math.sin(a - 1.6) * 26); g.fill(); }
    dot(g, 256, 256, 22, '#f4d078');
  };
  const spoolArt = (g) => {
    g.translate(256, 256); g.rotate(-0.35);
    const oval = (y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, y, rx, ry, 0, 0, TAU); g.fill(); };
    oval(150, 150, 55, '#6a3c1c'); oval(132, 150, 55, '#b87c40'); g.fillStyle = '#e8cc90'; g.fillRect(-112, -130, 224, 260); oval(130, 112, 36, '#e8cc90');
    g.strokeStyle = '#a8804a'; g.lineWidth = 9; for (let y = -120; y < 130; y += 26) { g.beginPath(); g.moveTo(-112, y); g.quadraticCurveTo(0, y + 46, 112, y + 6); g.stroke(); }
    oval(-132, 150, 55, '#7a4820'); oval(-152, 150, 55, '#c88c50'); oval(-152, 42, 15, '#4a2810');
    g.strokeStyle = '#f4dca8'; g.lineWidth = 9; g.beginPath(); g.moveTo(108, 40); g.bezierCurveTo(250, 90, 100, 230, 240, 240); g.stroke();
  };
  const clothArt = (g) => {
    g.fillStyle = '#f2e6cc'; g.beginPath(); g.moveTo(130, 70); g.bezierCurveTo(300, 190, 380, 250, 450, 400); g.bezierCurveTo(330, 370, 200, 450, 60, 420); g.bezierCurveTo(130, 300, 90, 190, 130, 70); g.fill();
    g.strokeStyle = '#b89c70'; g.lineWidth = 6; for (const x of [170, 250, 330]) { g.beginPath(); g.moveTo(x - 40, 140 + (x - 170) * 0.7); g.quadraticCurveTo(x - 10, 290, x - 60, 420); g.stroke(); }
    g.setLineDash([14, 12]); g.strokeStyle = '#8a5a30'; g.beginPath(); g.moveTo(148, 100); g.bezierCurveTo(130, 220, 150, 300, 90, 405); g.lineTo(425, 385); g.stroke(); g.setLineDash([]);
    for (const [x, y] of [[130, 75], [445, 398], [62, 420]]) dot(g, x, y, 17, '#8a6438', 10);
  };
  const axes = [V3([1, 0, -1]).normalize(), V3([-0.4, 0.82, -0.4]).normalize(), V3([1, 0.98, 1]).normalize()], start = V3([-2, 8, 24.5]);
  const blue = ['rgba(60,110,255,.5)', 'rgba(70,90,200,.28)'], orange = ['rgba(255,170,60,.22)', 'rgba(255,110,20,.45)'];
  const list = [['chart', chartArt, blue, -5.7, -3.4, 9, 5.6], ['compass', compassArt, blue, -2.9, -4.6, 10, 3.2], ['cloth', clothArt, orange, 6.2, -2.9, 9, 4.8], ['spool', spoolArt, orange, 3.9, -4.5, 10, 3]].map(([key, draw, lit, x, y, a, size]) => {
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(size, size), art(key, lit, draw))); m.renderOrder = 9; add(m);
    return [m, axes[0].clone().multiplyScalar(x).addScaledVector(axes[1], y).addScaledVector(axes[2], a)];
  });
  const up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
  kit.anim.push((t, w) => {
    const far = Math.hypot(w.ball.x - start.x, w.ball.z - start.z), show = 1 - ease(5, 10, far);
    turn.setFromAxisAngle(up, -w.yaw);
    for (const [m, at] of list) { m.visible = show > 0.02; m.material.opacity = show; m.position.copy(at).applyQuaternion(turn).add(start); m.quaternion.copy(turn).multiply(FACING); }
  });
  // 窓から差す青い光と、ランプの橙
  add(pool('#2860ff', 0.75, 40, 40, [-13, GROUND + 0.12, 16]), pool('#3870ff', 0.55, 13, 17, [-10, 14.2, 29]), halo('#3468e8', 0.35, 10, [-20, 11, 8]));
  add(pool('#ff8818', 0.8, 20, 20, [8, GROUND + 0.16, 24]), halo('#ff8a20', 0.5, 4.2, [3.6, 8.6, 23]));
  const moon = new THREE.PointLight('#2a60ff', 950, 34); moon.position.set(-14, 16, 27); add(moon);
  const lamp = new THREE.PointLight('#ff8a20', 55, 15); lamp.position.set(4.2, 10, 23.5); add(lamp);
}

function room(kit, add, paint, wood, metal, glow) {
  const r = rng(17);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), once('desk', () => phys({ map: chart(), roughness: 0.82 })));
  state.desk = desk.material;
  desk.position.set(22, GROUND, -14); desk.receiveShadow = true; add(desk);
  // 大きな道具。巻いた海図、本、砂時計、輪にした綱
  const roll = (x, z, a, L) => { wood.push(pole(0.9, 0.9, L, [x, GROUND + 0.9, z], '#e8cf9a', 16, [Math.PI / 2, 0, a])); for (const s of [-1, 1]) metal.push(pole(1, 1, 0.3, [x - Math.sin(a) * s * L * 0.45, GROUND + 0.9, z + Math.cos(a) * s * L * 0.45], '#8a3428', 16, [Math.PI / 2, 0, a])); };
  roll(-14, 2, 0.5, 11); roll(36, 18, 1.2, 9); roll(12, -30, 2, 10); roll(75, -16, 0.2, 9);
  const books = (x, z, n) => { let y = GROUND; for (let i = 0; i < n; i++) { const h = 0.9 + r() * 0.6, w = 6 - i * 0.5, a = r() * 0.5 - 0.25; paint.push(block(w, h, w * 0.7, [x, y + h / 2, z], ['#6a2a2a', '#2a4a5a', '#4a5a30', '#8a5a20'][(i + n) % 4], [0, a, 0]), block(w - 0.2, h * 0.7, w * 0.7 + 0.05, [x + 0.12, y + h / 2, z], '#efe2c0', [0, a, 0])); metal.push(block(w * 0.5, 0.06, 0.2, [x, y + h + 0.03, z], '#e8b860', [0, a, 0])); y += h; } };
  books(-16, -12, 4); books(30, 24, 2); books(42, -38, 3); books(-10, 38, 3);
  for (const [x, z, R] of [[6, -18, 2.2], [78, -44, 1.8]]) { for (let k = 0; k < 5; k++) paint.push(ring(R - k * 0.14, 0.2, [x, GROUND + 0.25 + k * 0.26, z], k % 2 ? '#c8a060' : '#b08848', undefined, 36)); }
  // 大きな羅針盤
  for (const [x, z, R] of [[14, 30, 4.5], [34, -30, 3.5]]) { metal.push(pole(R, R * 1.05, 0.8, [x, GROUND + 0.4, z], '#b88a40', 40), ring(R, 0.3, [x, GROUND + 0.9, z], '#e8c070', undefined, 48)); paint.push(pole(R * 0.86, R * 0.86, 0.05, [x, GROUND + 0.83, z], '#f4e8cc', 40)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; paint.push(tint(put(new THREE.ConeGeometry(R * 0.11, R * (i % 2 ? 0.45 : 0.75), 3), [x + Math.cos(a) * R * 0.32, GROUND + 0.9, z + Math.sin(a) * R * 0.32], [0, -a, -Math.PI / 2], [1, 1, 0.15]).toNonIndexed(), i % 2 ? '#2c4a5a' : '#b8402e')); } }
  // ろうそく。部屋の太陽
  const flames = [];
  const candle = (x, z, h, R) => {
    paint.push(pole(R, R * 1.06, h, [x, GROUND + h / 2, z], '#f6e2b8', 24), ring(R * 0.92, R * 0.14, [x, GROUND + h, z], '#fff0cc'), pole(0.08, 0.08, 0.9, [x, GROUND + h + 0.4, z], '#2a1a10', 5));
    for (let i = 0; i < 7; i++) { const a = r() * TAU, len = 1 + r() * h * 0.35; paint.push(pole(R * 0.12, R * 0.09, len, [x + Math.cos(a) * R, GROUND + h - len / 2, z + Math.sin(a) * R], '#fff0cc', 8), orb(R * 0.13, [x + Math.cos(a) * R, GROUND + h - len, z + Math.sin(a) * R], '#fff0cc')); }
    metal.push(pole(R * 1.9, R * 1.5, 0.5, [x, GROUND + 0.25, z], '#c89848', 32), ring(R * 1.9, 0.18, [x, GROUND + 0.55, z], '#f0c868'));
    const top = GROUND + h + 1.5, f = new THREE.Group(); f.position.set(x, top, z);
    const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.5, 16, 12), once('flame', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.7) }))); core.scale.set(1, 2.1, 1);
    const big = halo('#ffa040', 0.75, R * 5.5), far = halo('#ff7a30', 0.35, R * 10); f.add(core, big, far); add(fx(f)); flames.push(f);
    add(pool('#ffb060', 0.5, R * 14, R * 14, [x, GROUND + 0.08, z]));
  };
  candle(-11, 17, 12.5, 1.5); candle(-9, -4, 7, 0.9); candle(24, -24, 8, 1.1);
  kit.anim.push((t) => flames.forEach((f, i) => { f.scale.set(1 + 0.05 * Math.sin(t * 13 + i), 1 + 0.12 * Math.sin(t * 9 + i * 2) + 0.06 * Math.sin(t * 23), 1); }));
  deskNear(kit, add);
  // 雨の打つ窓
  const win = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), shader(UV, `varying vec2 q;void main(){vec2 p=q;vec3 sky=mix(mix(vec3(.55,.2,.1),vec3(.06,.07,.2),smoothstep(.05,.7,p.y)),mix(vec3(.02,.03,.06),vec3(.05,.07,.13),p.y),st);
vec2 c=p*vec2(46.,9.);float col=floor(c.x);float d=fract(c.y+t*(1.4+h(vec2(col,1.)))+h(vec2(col,2.)));float rain=smoothstep(.5,0.,abs(fract(c.x)-.5)*3.)*smoothstep(.55,1.,d)*(.12+.45*st);
vec2 b=p*vec2(30.,22.);float drop=step(.93,h(floor(b)))*smoothstep(.34,.1,length(fract(b)-.5));
sky+=rain*vec3(.5,.65,.9)+drop*vec3(.35,.4,.55)+fl*vec3(.8,.9,1.3);gl_FragColor=vec4(sky,1.);}`, {}, { transparent: false, depthWrite: true }));
  win.position.set(-24, 11, 2); win.rotation.y = Math.PI / 2; add(fx(win));
  for (const dz of [-11, -3.7, 3.7, 11]) wood.push(block(0.9, 17, Math.abs(dz) > 5 ? 1.1 : 0.5, [-23.6, 11, 2 + dz], '#7a4a2a'));
  for (const dy of [-8, 0, 8]) wood.push(block(dy ? 1.3 : 0.6, dy ? 1.1 : 0.45, 23.4, [-23.5, 11 + dy, 2], '#7a4a2a'));
  // 灯台守の棚。玉の出発点と、船の入った小瓶
  for (const y of [7.3, 13.8]) wood.push(block(6, 0.7, 17, [-11.4, y, 29], '#a07c60'));
  wood.push(block(12, 0.6, 9, [-1.5, 7.25, 26], '#8c88a0'));
  for (const z of [21.6, 30.4]) metal.push(block(12.1, 0.14, 0.14, [-1.5, 7.55, z], '#e8b860'));
  for (const [x, z] of [[-14, 21], [-14, 37]]) wood.push(block(0.8, 16, 0.8, [x, 6, z], '#6a3a22'));
  for (const [x, z] of [[4.2, 29.8], [-7.2, 29.8], [4.2, 22.4], [-7.2, 22.4]]) wood.push(block(0.8, 9.2, 0.8, [x, 2.6, z], '#8a6248'), block(1, 0.2, 1, [x, 6.8, z], '#c8a070'));
  // 出発の台の持ち物。海図、遠眼鏡、手提げ灯、本
  const sheetMap = canvasTex(512, (g, z) => {
    g.fillStyle = '#f0dcae'; g.fillRect(0, 0, z, z); speckle(g, z, rng(5), 1800, 0.08);
    g.strokeStyle = '#6a3a1c'; g.lineWidth = 6; g.strokeRect(14, 14, z - 28, z - 28);
    for (const [cx, cy, R] of [[140, 150, 72], [360, 340, 92], [380, 110, 40]]) { g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU, d = R * (1 + 0.25 * Math.sin(a * 3 + cx) + 0.15 * Math.sin(a * 5)); g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75); } g.fillStyle = '#b8b068'; g.fill(); g.lineWidth = 4; g.stroke(); }
    g.setLineDash([14, 12]); g.strokeStyle = '#a02c1c'; g.lineWidth = 7; g.beginPath(); g.moveTo(60, 440); g.bezierCurveTo(300, 470, 90, 220, 345, 320); g.stroke(); g.setLineDash([]);
    g.lineWidth = 12; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(345 - 22, 325 - 22 * d); g.lineTo(345 + 22, 325 + 22 * d); g.stroke(); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, L = k % 2 ? 32 : 66; g.fillStyle = k % 2 ? '#8a3a24' : '#2c4a5a'; g.beginPath(); g.moveTo(110 + Math.cos(a) * L, 340 + Math.sin(a) * L); g.lineTo(110 + Math.cos(a + 1.6) * 10, 340 + Math.sin(a + 1.6) * 10); g.lineTo(110, 340); g.fill(); }
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.2).rotateX(-Math.PI / 2), once('paper', () => phys({ map: sheetMap, roughness: 0.9 })));
  paper.position.set(2.2, 7.57, 27.6); paper.rotation.y = 0.3; paper.receiveShadow = true; add(paper);
  for (const [dx, dz] of [[-2.3, -1.6], [2.3, 1.6]]) { const c = Math.cos(0.3), sn = Math.sin(0.3); metal.push(pole(0.22, 0.26, 0.18, [2.2 + dx * c + dz * sn, 7.66, 27.6 - dx * sn + dz * c], '#e8b860', 12)); }
  for (let i = 0; i < 4; i++) metal.push(pole(0.3 - i * 0.04, 0.3 - i * 0.04, 0.8, [-6.6 + i * 0.72, 7.9, 22.6 + i * 0.2], i % 2 ? '#e8b860' : '#8a3a2a', 14, [0, -0.27, Math.PI / 2]));
  for (let i = 0; i < 3; i++) { paint.push(block(2.4 - i * 0.3, 0.45, 1.7, [-6, 7.8 + i * 0.45, 27.6], ['#2a4a5a', '#6a2a2a', '#4a5a30'][i], [0, i * 0.25, 0])); }
  metal.push(pole(0.5, 0.6, 0.25, [3.6, 7.68, 23], '#c89848', 14), pole(0.55, 0.3, 0.4, [3.6, 9.1, 23], '#c89848', 14), ring(0.3, 0.05, [3.6, 9.45, 23], '#e8b860', [0, 0, 0], 14));
  for (let i = 0; i < 4; i++) metal.push(pole(0.04, 0.04, 1.1, [3.6 + Math.cos(i * TAU / 4) * 0.4, 8.35, 23 + Math.sin(i * TAU / 4) * 0.4], '#c89848', 6));
  glow.push(pole(0.22, 0.28, 0.8, [3.6, 8.3, 23], '#ffc860', 10)); add(halo('#ffa840', 0.7, 2.2, [3.6, 8.4, 23]), pool('#ffb860', 0.45, 6, 6, [3, 7.58, 24]));
  for (let k = 0; k < 4; k++) paint.push(ring(1 - k * 0.1, 0.1, [-6.4, 7.66 + k * 0.13, 30.6], '#c8a060', undefined, 28));
  const minis = [];
  for (const [x, y, z, s] of [[-11.5, 9.1, 24, 1], [-11.5, 8.9, 31, 0.85], [-11.5, 15.6, 27, 1], [-11.5, 15.4, 34, 0.8]]) {
    add(bottle([x, y, z - 2.7 * s], [x, y, z + 2.7 * s], 1.4 * s, '#bfeedd', 1, 0.28, 24));
    const ship = tinyShip(0.75 * s); ship.position.set(x, y - 0.4 * s, z); ship.rotation.y = Math.PI / 2; add(ship); minis.push(ship);
    add(seaPlate(x - 0.9 * s, x + 0.9 * s, z - 1.8 * s, z + 1.8 * s, y - 0.72 * s, seaMat('#0a3a6a', '#2a90b0', '#a0e0ff', 0.6)));
    wood.push(block(2, 0.4, 0.5, [x, y - 1.45 * s, z - 1.6 * s], '#5a3020'), block(2, 0.4, 0.5, [x, y - 1.45 * s, z + 1.6 * s], '#5a3020'));
    collar([x, y, z - 2.75 * s], [0, 0, 1], 0.36 * s, wood);
  }
  kit.anim.push((t) => minis.forEach((s, i) => { s.rotation.z = 0.08 * Math.sin(t * 1.3 + i); }));
}

// ───── 船。甲板の下の胴と、舳先、船尾の窓
function hull(add, wood, metal, glow, paint) {
  const out = [[13.9, 2], [13.9, 11], [17, 12.4], [21, 12.4], [24, 11], [26.3, 6.5], [24, 2], [20, 0.9], [16, 1]];
  const layer = (y, k) => out.map(([x, z]) => [19.3 + (x - 19.3) * k, y, 6.6 + (z - 6.6) * k]);
  const rows = [[Y - 0.12, 1], [8.55, 1.04], [7.5, 0.93], [6.3, 0.72], [4.9, 0.42]].map(([y, k]) => layer(y, k));
  const cols = ['#a8602c', '#6e3418', '#8a4420', '#5a2a14'];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < out.length; i++) {
    const n = (i + 1) % out.length, a = rows[j][i], b = rows[j][n], c = rows[j + 1][n], d = rows[j + 1][i];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...d, ...b, ...b, ...d, ...c], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0.3, 1, 0, 1, 0, 0, 0.3, 1, 0.3], 2)); g.computeVertexNormals();
    wood.push(tint(g, cols[j]));
  }
  for (const [y, k, c] of [[Y - 0.14, 1.015, '#e8b860'], [8.55, 1.05, '#f0d090']]) { const p = layer(y, k); metal.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...p].map(V3), true, 'catmullrom', 0.05), 90, 0.07, 6, true), c)); }
  // 丸窓の灯り
  for (const [x, z, a] of [[25.2, 8.7, 0.5], [25.2, 4.3, 2.6], [22.6, 11.72, -0.45], [19, 12.62, 0]]) { glow.push(tint(put(new THREE.CircleGeometry(0.26, 14), [x + Math.sin(a) * 0.02, 8.1, z], [0, a, 0]), '#ffc060')); metal.push(ring(0.3, 0.06, [x, 8.1, z], '#e8b860', [0, a, 0], 20)); }
  // 舳先の棒と舵の車
  wood.push(pole(0.1, 0.18, 3.6, [27.4, 9.6, 6.5], '#8a5028', 8, [0, 0, -1.25]));
  metal.push(ring(0.6, 0.07, [22.6, 10.2, 3.5], '#c89848', [0, 0, 0], 24));
  for (let i = 0; i < 6; i++) metal.push(block(1.45, 0.06, 0.06, [22.6, 10.2, 3.5], '#e8b860', [0, 0, i * Math.PI / 6]));
  wood.push(pole(0.08, 0.12, 0.8, [22.6, 9.8, 3.45], '#8a5028', 6));
  // 奥の帆柱（飾り）
  wood.push(pole(0.1, 0.16, 7, [14.3, Y + 3.4, 1.6], '#8a5028', 8), pole(0.05, 0.05, 2.6, [14.3, Y + 4.8, 1.6], '#8a5028', 6, [0, -0.6, Math.PI / 2]));
  paint.push(tint(put(new THREE.PlaneGeometry(1.2, 0.5), [13.8, Y + 7.1, 1.6], [0, 0, 0]), '#2a6a9a'));
  for (const [x, z] of [[14.2, 4], [23.8, 3], [23.8, 10.5]]) { metal.push(pole(0.14, 0.2, 0.4, [x, Y + 0.65, z], '#c89848', 8), pole(0.05, 0.05, 0.7, [x, Y + 0.3, z], '#8a6a30', 5)); glow.push(orb(0.12, [x, Y + 0.7, z], '#ffd070')); add(halo('#ffb050', 0.55, 0.9, [x, Y + 0.7, z])); }
  // 船尾楼。高台の下の壁に窓と帯
  for (const [y, c] of [[10.2, '#e8b860'], [13.2, '#e8b860'], [16.1, '#f0d090']]) metal.push(block(4.05, 0.14, 0.06, [22, y, 3.04], c), block(0.06, 0.14, 4.05, [24.04, y, 1], c));
  for (const y of [11.6, 14.6]) for (const u of [-1.1, 0, 1.1]) {
    glow.push(tint(put(new THREE.PlaneGeometry(0.5, 0.75), [22 + u, y, 3.03]), '#d89048'), tint(put(new THREE.PlaneGeometry(0.5, 0.75), [24.03, y, 1 - u], [0, Math.PI / 2, 0]), '#d89048'));
    wood.push(block(0.66, 0.09, 0.14, [22 + u, y - 0.42, 3.05], '#d8a060'), block(0.05, 0.75, 0.05, [22 + u, y, 3.05], '#6a3a20'), block(0.14, 0.09, 0.66, [24.05, y - 0.42, 1 - u], '#d8a060'), block(0.05, 0.75, 0.05, [24.05, y, 1 - u], '#6a3a20'));
    metal.push(ring(0.25, 0.04, [22 + u, y + 0.37, 3.04], '#e8b860', [0, 0, 0], 12), ring(0.25, 0.04, [24.04, y + 0.37, 1 - u], '#e8b860', [0, Math.PI / 2, 0], 12));
  }
  // 索具（高台の柱）
  for (const [x, z] of [[20.1, -0.9], [23.9, -0.9]]) wood.push(pole(0.14, 0.2, 7.2, [x, Y + 3.4, z], '#8a5028', 10));
  for (let i = 1; i < 7; i++) paint.push(block(3.8, 0.05, 0.05, [22, Y + i * 0.95, -0.9], '#d8bc80'));
  for (const x of [20.4, 23.6]) paint.push(tube([[x, Y + 7, -0.9], [x - 0.8, Y + 3, -0.3], [x - 1.4, Y + 0.3, 1.6]], 0.03, '#d8bc80', 12, 4));
}

function lighthouse(add, paint, metal, glow, x, y, z, k) {
  for (let i = 0; i < 6; i++) paint.push(pole((1 - (i + 1) * 0.07) * k, (1 - i * 0.07) * k, k, [x, y + (i + 0.5) * k, z], i % 2 ? '#d8452e' : '#f6efe0', 20));
  metal.push(pole(0.82 * k, 0.82 * k, 0.16 * k, [x, y + 6.1 * k, z], '#3a3038', 20), pole(0.05 * k, 0.62 * k, 0.65 * k, [x, y + 7.35 * k, z], '#b84a30', 20), orb(0.14 * k, [x, y + 7.8 * k, z], '#e8b860'));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; metal.push(pole(0.035 * k, 0.035 * k, 0.9 * k, [x + Math.cos(a) * 0.52 * k, y + 6.6 * k, z + Math.sin(a) * 0.52 * k], '#3a3038', 5)); }
  glow.push(pole(0.4 * k, 0.4 * k, 0.7 * k, [x, y + 6.6 * k, z], '#ffe8a0', 12));
  paint.push(block(0.45 * k, 0.8 * k, 0.2 * k, [x, y + 0.4 * k, z + 0.95 * k], '#5a3420'));
  for (let i = 0; i < 9; i++) paint.push(tint(put(new THREE.DodecahedronGeometry(k * (0.7 + (i % 3) * 0.3), 0), [x + Math.cos(i * 0.7) * 1.3 * k, y - 0.2 * k, z + Math.sin(i * 0.7) * 1.3 * k], [i, i * 2, 0], [1, 0.7, 1]).toNonIndexed(), i % 2 ? '#6a6670' : '#54505c'));
  add(halo('#ffdc80', 0.8, 1.8 * k, [x, y + 6.6 * k, z]));
  return [x, y + 6.6 * k, z];
}
// 光の筒。先へいくほど薄い
const beamMesh = (len, r, a) => {
  const g = new THREE.CylinderGeometry(r, 0.25, len, 24, 1, true).translate(0, len / 2, 0).rotateZ(-Math.PI / 2);
  const m = shader(UV, `uniform float a,on;varying vec2 q;void main(){float f=pow(max(0.,1.-q.y),1.3)*(.75+.25*vn(vec2(q.x*18.,q.y*7.-t*2.)));gl_FragColor=vec4(vec3(1.,.86,.55)*f*a*on,f*a*on);}`, { a: { value: a }, on: { value: 1 } }, add2);
  return fx(new THREE.Mesh(g, m));
};

function stormShip(add, wood, metal, paint) {
  // 胴と船尾の楼
  wood.push(tint(put(new THREE.SphereGeometry(1, 28, 10, 0, TAU, Math.PI / 2, Math.PI / 2), [39.4, 10.35, -7], [0, 0, 0], [6.2, 1.5, 3.9]), '#6a3420'));
  wood.push(block(1.5, 2.6, 6.8, [34.15, 11, -7], '#7a4028'), block(1.8, 0.2, 7.2, [34.15, 12.4, -7], '#e0a860'));
  for (const z of [-8.9, -7, -5.1]) paint.push(block(0.1, 0.75, 0.9, [34.93, 11.55, z], '#3a2418'));
  const lit = [-8.9, -7, -5.1].map((z) => block(0.04, 0.55, 0.7, [34.99, 11.55, z], '#ffb850')); add(joined(lit, M.glow()));
  // 船べり。手前は低くして玉を隠さない
  for (const [z, top, out] of [[-10.32, 11.5, -1], [-3.68, 11.05, 1]]) {
    wood.push(block(9.4, top - 10, 0.3, [39.6, (top + 10) / 2, z], '#8a4c2c'), block(9.6, 0.18, 0.55, [39.6, top, z], '#f0c070'), block(9.45, 0.12, 0.36, [39.6, 10.55, z + out * 0.02], '#3a2016'));
    for (let i = 0; i < 9; i++) wood.push(block(0.2, top - 9.9, 0.2, [35.4 + i * 1.05, (top + 9.9) / 2, z + out * 0.2], '#5a2c18'), orb(0.13, [35.4 + i * 1.05, top + 0.2, z], '#f0c070', [1, 1, 1], 8, 6));
    for (let i = 0; i < 4; i++) { const x = 35.4 + i * 2.1, y = top - 0.15, zz = z + out * 0.34; paint.push(tube([[x, y, zz], [x + 1.05, y - 0.7, zz + out * 0.12], [x + 2.1, y, zz]], 0.08, '#e8cc90', 16, 6)); }
    paint.push(ring(0.45, 0.13, [42.6, top - 0.6, z + out * 0.42], '#e8ddc8', [0, 0, 0], 20), ring(0.45, 0.14, [42.6, top - 0.6, z + out * 0.43], '#c8402c', [0, 0, 0], 4));
  }
  // 樽と綱の束、帆をしぼった帆柱
  wood.push(block(8, 0.2, 1.5, [39.2, 10.2, -11.2], '#6a3a20'));
  for (const [x, y, z] of [[38.6, 10.9, -11.2], [39.8, 10.9, -11.3], [39.2, 12, -11.25], [43, 10.9, -11.2], [34.2, 13.05, -5]]) {
    wood.push(tint(put(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 16, 1), [x, y, z]), '#a86830'), tint(put(new THREE.CylinderGeometry(0.52, 0.52, 0.55, 16, 1, true), [x, y, z]), '#b87838'));
    for (const d of [-0.36, 0.36]) metal.push(ring(0.47, 0.05, [x, y + d, z], '#c8a058', undefined, 20));
  }
  for (let k = 0; k < 4; k++) paint.push(ring(0.62 - k * 0.08, 0.09, [41.3, 10.4 + k * 0.13, -11.2], '#e8cc90', undefined, 24));
  wood.push(pole(0.14, 0.22, 7.6, [36.6, 13.6, -10.9], '#8a5428', 10), pole(0.07, 0.07, 4.2, [36.6, 15.8, -10.9], '#8a5428', 8, [0, 0, Math.PI / 2]));
  paint.push(pole(0.3, 0.3, 3.8, [36.6, 15.5, -10.85], '#e8dcc0', 10, [0, 0, Math.PI / 2]));
  for (let i = 0; i < 5; i++) paint.push(ring(0.32, 0.04, [35 + i * 0.8, 15.5, -10.85], '#8a6838', [0, Math.PI / 2, 0], 16));
  for (const [x, y, z] of [[34, 12.5, -10.2], [42, 11.5, -10.3], [34, 12.5, -3.8]]) paint.push(tube([[36.6, 17.2, -10.9], [x, y, z]], 0.035, '#d8c090', 1, 5));
  paint.push(tint(put(new THREE.PlaneGeometry(1.2, 0.5), [37.2, 17.3, -10.9]), '#d8422e'));
}

function seas(kit, add, paint, wood, metal, glass, glow, shiny) {
  const { anim } = kit, r = rng(31), movers = [];
  // 夏の海の瓶。口は棚の側
  add(seaPlate(-7, 29, -1.5, 17.6, 4.7, seaMat('#0768a8', '#19c0c8', '#dffaff', 1)));
  add(bottle([-2, 7.2, 19.4], [-2, 7.2, 17], 1.75, '#c8f4ee', 1, 1, 32));
  add(bottle([-10, 8.6, 8], [31, 8.6, 8], 10.6, '#9fe8e0', 0.75, 0.22, 48));
  collar([-2, 7.3, 19.4], [0, 0, 1], 1.75, wood);
  movers.push(bubbles(add, [-6, 26, 4.8, 14, -1, 16], 90, 3));
  // 小島とかもめと雲
  for (const [x, z, s] of [[-4.5, 3, 1.1], [27.5, 13, 0.8]]) { paint.push(orb(1.6 * s, [x, 4.6, z], '#f0d494', [1, 0.35, 1])); wood.push(tube([[x, 4.8, z], [x + 0.3 * s, 6.3, z], [x + 0.8 * s, 7.6 * 1, z - 0.2]], 0.13 * s, '#8a5a30', 10, 6)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; paint.push(tint(put(new THREE.ConeGeometry(0.28 * s, 1.7 * s, 4), [x + 0.8 * s + Math.cos(a) * 0.75 * s, 7.55, z - 0.2 + Math.sin(a) * 0.75 * s], [Math.sin(a) * 1.75, 0, -Math.cos(a) * 1.75], [1, 1, 0.25]).toNonIndexed(), i % 2 ? '#3f9a4a' : '#57b85a')); } }
  const gulls = [0, 1, 2].map((i) => { const g = new THREE.Group(), wing = (s) => { const w = joined([tint(put(new THREE.ConeGeometry(0.1, 0.8, 3), [0, 0, s * 0.4], [s * Math.PI / 2, 0, 0], [1, 1, 0.3]).toNonIndexed(), '#ffffff')], M.paint()); g.add(w); return w; }; g.userData.w = [wing(1), wing(-1)]; g.add(joined([orb(0.11, [0, 0, 0], '#ffffff', [1.8, 1, 1], 8, 6)], M.paint())); add(g); return g; });
  anim.push((t) => gulls.forEach((g, i) => { const a = t * 0.35 + i * 2.2; g.position.set(6 + Math.cos(a) * (8 + i), 13 + i * 0.7 + Math.sin(t + i), 6 + Math.sin(a) * 6); g.rotation.y = -a - Math.PI / 2; g.userData.w.forEach((w, k) => { w.rotation.x = (k ? 1 : -1) * 0.45 * Math.sin(t * 5 + i); }); }));
  // あひるのおもちゃ（かくれ）
  const duck = new THREE.Group(); duck.add(joined([orb(0.65, [0, 0, 0], '#ffd21e', [1.25, 0.85, 1]), orb(0.38, [0.55, 0.62, 0], '#ffd21e'), tint(put(new THREE.ConeGeometry(0.16, 0.4, 8), [0.98, 0.56, 0], [0, 0, -Math.PI / 2], [1, 1, 1.4]).toNonIndexed(), '#ff7a18'), orb(0.06, [0.8, 0.74, 0.24], '#181010'), orb(0.06, [0.8, 0.74, -0.24], '#181010'), tint(put(new THREE.ConeGeometry(0.3, 0.55, 8), [-0.85, 0.22, 0], [0, 0, 1.1]).toNonIndexed(), '#ffd21e')], M.shiny()));
  add(duck); anim.push((t) => { duck.position.set(-3.5, 5 + 0.1 * Math.sin(t * 1.6), 7 + Math.sin(t * 0.2) * 1.5); duck.rotation.set(0.06 * Math.sin(t * 1.1), 0.4 + 0.3 * Math.sin(t * 0.3), 0.08 * Math.sin(t * 1.6)); });

  // 嵐の瓶
  const sm = seaMat('#031824', '#0b4652', '#4a98a8', 2.6); add(seaPlate(31.5, 58, -16.5, 0.5, 9.5, sm));
  add(bottle([30, 13.6, -7], [59, 13.6, -7], 8.2, '#8fb0e8', 0.85, 0.3, 48));
  collar([32.6, 13.8, -7], [1, 0, 0], 2.55, wood);
  // うねり。奥に大波を1つ、胴は光が透ける
  const hills = [[42, -13.6, 8, 4.5, -0.22, 0.6, 2]]; // x, z, 幅の半分, 高さ, 向き, 揺れの位相, 奥行き
  for (let i = 0; i < 3; i++) hills.push([33.5 + i * 2.4 + i * i * 2.4, -13.8, 1.8 + r() * 0.5, 0.8 + r() * 0.4, -0.45, r() * TAU, 0.9]);
  // 断面は背から峰、巻いた唇の裏まで
  const prof = new THREE.CatmullRomCurve3([[-1.7, 0], [-1, 0.16], [-0.45, 0.55], [0, 0.95], [0.45, 1.05], [0.82, 0.88], [0.9, 0.58], [0.68, 0.6], [0.45, 0.66], [0.22, 0.42], [0.2, 0.18], [0.45, 0]].map(([z, y]) => new THREE.Vector3(z, y, 0)));
  const crest = (u) => 1 + 0.09 * Math.sin(u * 7 + 1) + 0.05 * Math.sin(u * 17);
  const wg = new THREE.PlaneGeometry(2, 2, 56, 40), A = wg.attributes.position, pt = new THREE.Vector3();
  for (let i = 0; i < A.count; i++) {
    const u = A.getX(i), q = (A.getY(i) + 1) / 2, k = Math.pow(Math.max(0, 1 - u * u), 0.8);
    prof.getPoint(q, pt);
    A.setXYZ(i, u, pt.y * k * crest(u), pt.x * (0.45 + 0.55 * k));
  }
  const water = shader('varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', `varying vec2 q;void main(){float u=q.x*2.-1.,v=q.y;float k=1.-u*u;
float up=smoothstep(.02,.4,v)*(1.-.45*smoothstep(.5,1.,v));
vec3 col=mix(vec3(.002,.018,.045),vec3(.004,.13,.16),smoothstep(.1,.75,up));col=mix(col,vec3(.03,.55,.42),smoothstep(.72,1.,up)*k*(.75+.5*vn(vec2(u*6.,3.))));
col+=vec3(.02,.12,.1)*vn(vec2(u*9.,v*7.-t*.8))*up;
float wob=vn(vec2(u*5.,v*9.-t*.6));
float line=smoothstep(.91,.995,sin(u*34.+wob*5.+v*9.))+.7*smoothstep(.93,.995,sin(u*67.-v*13.+wob*7.));
float streak=line*smoothstep(.22,.45,vn(vec2(u*14.,v*16.-t*1.4)))*step(v,.36)*smoothstep(.02,.2,v);
float ragged=(vn(vec2(u*34.,t*1.3))-.5)*.09+(vn(vec2(u*11.,t*.7))-.5)*.08;
float lip=smoothstep(.015,0.,abs(v-.385)-.03+ragged*.6)+smoothstep(.05,0.,abs(v-.55)-.02+ragged)*.6*vn(vec2(u*60.,v*40.));
float foam=clamp(streak+lip,0.,1.)*smoothstep(0.,.3,k);
col=mix(col,vec3(.8,.96,.95),foam)+fl*vec3(.15,.3,.35)*up;
gl_FragColor=vec4(col,max(mix(.93,.72,smoothstep(.55,1.,up)),foam));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, {}, { transparent: true, depthWrite: true, blending: THREE.NormalBlending });
  const swell = new THREE.InstancedMesh(wg, water, hills.length);
  swell.frustumCulled = false; add(fx(swell));
  const tall0 = (h, p, t) => h * (0.15 + storm.value * (0.85 + 0.09 * Math.sin(t * 1.8 + p)));
  anim.push((t) => { hills.forEach(([x, z, wide, tall, yaw, p, deep], i) => { swell.setMatrixAt(i, place([x + 0.5 * Math.sin(t * 0.7 + p), 9.46, z + 0.2 * Math.sin(t * 1.8 + p)], [0, yaw, 0], [wide, tall0(tall, p, t), deep])); }); swell.instanceMatrix.needsUpdate = true; });
  // 頂から風にちぎれるしぶき
  const [hx, hz, hw, ht, hyaw, hp, hd] = hills[0];
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), once('spray', () => new THREE.MeshBasicMaterial({ color: '#e4fbff', transparent: true, opacity: 0.8, depthWrite: false })), 260);
  const bits = Array.from({ length: spray.count }, () => [r() * 1.6 - 0.8, r(), r(), r(), r()]); spray.frustumCulled = false; add(fx(spray));
  anim.push((t) => {
    spray.visible = storm.value > 0.05; if (!spray.visible) return;
    const h = tall0(ht, hp, t), cz = Math.cos(hyaw), sn = Math.sin(hyaw);
    bits.forEach(([u, p, a, b, c], i) => {
      const age = (p + t * (0.6 + a * 0.5)) % 1, k = Math.pow(1 - u * u, 0.8), lx = u * hw, lz = 0.6 * hd;
      const x = hx + lx * cz + lz * sn + age * (2.5 + b * 3), y = 9.46 + h * k * crest(u) + age * (0.6 + c * 1.6) - age * age * 1.6, z = hz - lx * sn + lz * cz + age * (c - 0.3) * 1.5;
      const q = (1 - age) * (0.05 + b * b * 0.13) * storm.value;
      spray.setMatrixAt(i, place([x, y, z], [0, 0, 0.25], [q * 2.6, q, q]));
    });
    spray.instanceMatrix.needsUpdate = true;
  });
  stormShip(add, wood, metal, paint);
  // 雨
  const drops = Array.from({ length: 220 }, () => [31 + r() * 27, r(), -15 + r() * 16]);
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.55, 0.018), once('rain', () => new THREE.MeshBasicMaterial({ color: '#a8c8ff', transparent: true, opacity: 0.5, depthWrite: false })), drops.length); rain.frustumCulled = false; add(fx(rain));
  anim.push((t) => { rain.visible = storm.value > 0.05; if (!rain.visible) return; const n = drops.length * storm.value | 0; drops.forEach(([x, p, z], i) => { const u = 1 - (p + t * 1.5) % 1; rain.setMatrixAt(i, place([x + u * 1.2, 9.6 + u * 10, z], [0, 0, -0.12], i < n ? 1 : 0.001)); }); rain.instanceMatrix.needsUpdate = true; });
  // 稲妻
  const bolts = [[[40, 21, -13], [40.8, 18, -12.6], [39.7, 16, -13], [40.9, 13, -12.5], [40.2, 10, -13]], [[53, 21, -14], [52, 17.5, -13.5], [53.2, 15.5, -14], [52.4, 10, -13.6]]].map((pts) => { const list = []; for (let i = 0; i + 1 < pts.length; i++) { const a = V3(pts[i]), d = V3(pts[i + 1]).sub(a), L = d.length(), g = new THREE.CylinderGeometry(0.05, 0.09, L, 5).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); list.push(tint(g, '#dce8ff')); } const o = joined(list, M.glow()); o.visible = false; add(fx(o)); return o; });
  anim.push((t) => bolts.forEach((b, i) => { b.visible = flash.value > 0.35 && (Math.floor(t / 2.7) % 2) === i; }));
  // 灯台（瓶の外）と、瓶を抜ける光
  const lamp = lighthouse(add, paint, metal, glow, 46, GROUND, -23, 2.15);
  const sweep = beamMesh(34, 3, 0.55); sweep.position.set(...lamp); add(sweep);
  const wash = pool('#ffe6a8', 0.8, 9, 14, [50, 11.9, -7]); add(wash);
  const sparks = [];
  for (let i = 0; i < 44; i++) { const s = halo('#fff2c8', 1, 0.24, [44 + r() * 15, 9.9 + r() * 0.6, -13 + r() * 12]); add(s); sparks.push([s, r() * TAU]); }
  anim.push((t, w) => {
    const since = state.beam === null ? -1 : w.t - state.beam;
    // ふだんは瓶の外を大きく回り、光が通る 3 秒は瓶の中を端まで掃く
    const hit = since >= 0 && since < 3.2;
    const yaw = hit ? Math.PI * 0.82 - since / 3.2 * Math.PI * 0.62 : t * 0.9;
    sweep.rotation.set(0, yaw, hit ? -0.05 : 0.02);
    sweep.material.uniforms.on.value = hit ? 1.5 : 0.45;
    wash.visible = hit; if (hit) wash.position.x = 40 + since / 3.2 * 20;
    for (const [s, p] of sparks) { const v = since < 0 ? 0 : clamp((since - 0.6) / 1.5) * Math.max(0, Math.sin(t * 3 + p)) ; s.visible = v > 0.05; s.scale.setScalar(v + 0.01); }
  });
  // 瓶の外の大猫（かくれ）
  const cat = new THREE.Group(); cat.position.set(36, 13.5, -24);
  cat.add(joined([orb(4.4, [0, 0, 0], '#2a2230', [1.15, 0.95, 0.75], 24, 18), tint(put(new THREE.ConeGeometry(1.6, 2.8, 4), [-3.3, 4, 0], [0, 0, 0.5]).toNonIndexed(), '#2a2230'), tint(put(new THREE.ConeGeometry(1.6, 2.8, 4), [3.3, 4, 0], [0, 0, -0.5]).toNonIndexed(), '#2a2230'), orb(0.5, [0.6, -1.2, 3.5], '#c87888', [1.3, 0.8, 0.6])], M.paint()));
  const eyes = [-1.8, 1.8].map((dx) => { const e = new THREE.Group(); e.position.set(dx, 0.6, 3.1); e.add(joined([orb(1, [0, 0, 0], '#ffc21e', [1, 0.8, 0.3])], M.glow()), joined([orb(0.7, [0, 0, 0.3], '#0a0608', [0.22, 0.95, 0.2])], M.dim())); cat.add(e); return e; });
  cat.rotation.y = 0.35; add(cat);
  anim.push((t) => { const blink = (t % 4.3) < 0.16 ? 0.08 : 1; eyes.forEach((e) => { e.scale.y = blink; }); cat.position.y = 13.5 + Math.sin(t * 0.6) * 0.4; });

  // 氷の海の瓶
  add(seaPlate(55.5, 68.5, -33, -3, 9.8, seaMat('#0a3a64', '#3ab0c8', '#e8fbff', 0.8)));
  add(bottle([62, 13, -36], [62, 13, -2], 7.4, '#cdf0ff', 0.95, 0.34, 48));
  collar([62, 11.4, -33.2], [0, 0, 1], 2.4, wood);
  const floes = [];
  for (let i = 0; i < 30; i++) { const x = i % 2 ? 56 + r() * 3 : 65 + r() * 3, z = -4 - r() * 28; floes.push(tint(put(new THREE.CylinderGeometry(0.4 + r() * 0.7, 0.5 + r() * 0.8, 0.22, 6), [x, 9.88, z], [0, r() * 3, 0]), '#e6f8ff')); if (i % 3 === 0) floes.push(tint(put(new THREE.ConeGeometry(0.5 + r() * 0.6, 1.2 + r() * 2.4, 5), [x, 10.4, z], [r() * 0.2, r() * 3, r() * 0.2]).toNonIndexed(), i % 2 ? '#bfe8ff' : '#e6f8ff')); }
  add(joined(floes, once('floe', () => phys({ roughness: 0.08, clearcoat: 1, vertexColors: true, flatShading: true, emissive: '#0c3048' }))));
  movers.push(bubbles(add, [56, 68, 9.9, 17, -31, -4], 60, 9, '#eaffff'));
  // くじらの尾（かくれ）
  const tail = new THREE.Group(), fluke = (s) => tint(put(new THREE.SphereGeometry(1, 16, 8), [s * 1.05, 2.5, 0], [0, 0, s * 0.5], [1.3, 0.42, 0.16]), '#1a3450');
  tail.add(joined([tint(put(new THREE.CylinderGeometry(0.28, 0.75, 2.6, 12), [0, 1.2, 0]), '#1a3450'), fluke(1), fluke(-1)], M.shiny())); tail.rotation.y = 0.7; add(tail);
  anim.push((t) => { const u = (t % 9) / 9, h = u < 0.45 ? Math.sin(u / 0.45 * Math.PI) : 0; tail.position.set(56.8, 6.6 + h * 3.4, -20); tail.rotation.z = Math.sin(u * 14) * 0.18 * h; tail.visible = h > 0.02; });

  anim.push((t) => movers.forEach((f) => f(t)));
}

// ───── 朝の浜。窓辺に置いた瓶の中の島
const ISLE = [62, -51.5];
// s は瓶の軸（画面の右）、p は手前
const isle = (s, p, y) => [ISLE[0] + (s + p) * Math.SQRT1_2, y, ISLE[1] + (p - s) * Math.SQRT1_2];
const bayGlass = () => once('bay', () => shader(GLASS_V, `varying vec3 n,v,p;void main(){vec3 N=normalize(n),V=normalize(v);if(dot(N,V)<0.)N=-N;
float f=max(0.,1.-dot(N,V)),back=gl_FrontFacing?0.:1.;float s=((p.x-62.)-(p.z+51.5))*.7071;float hi=smoothstep(8.,28.,p.y);
vec3 dusk=mix(vec3(1.,.36,.14),mix(vec3(1.,.42,.5),vec3(.3,.25,.75),smoothstep(.5,1.,hi)),smoothstep(0.,.5,hi));
float glow=back*smoothstep(7.,12.,p.y)*(1.-smoothstep(20.,29.,p.y))*(.25+.25*vn(vec2(s*.12,p.y*.5)));
float sun=smoothstep(1.,0.,length(vec2((s+5.)/4.,(p.y-19.)/2.6)))*back;
float ang=N.y;float lamp=(1.-back)*smoothstep(1.,0.,length(vec2((s-10.5)/1.7,(ang-.42)/.2)));
float flame=(1.-back)*smoothstep(1.,0.,length(vec2((s-10.5)/.55,(ang-.45)/.11)));
float shade=(1.-back)*smoothstep(1.,0.,length(vec2((s-10.5)/3.5,(ang-.33)/.3)));
float line=(1.-back)*(smoothstep(.045,0.,abs(ang-.68))*.7+smoothstep(.02,0.,abs(ang-.58))*.45)*smoothstep(15.,4.,abs(s-2.));
float pane=(1.-back)*smoothstep(.0,.02,abs(s+9.5)-.35)*smoothstep(2.2,1.8,abs(s+9.5))*smoothstep(.04,0.,abs(ang-.4)-.2)*smoothstep(0.,.02,abs(ang-.4));
float rim=pow(f,2.6);
vec3 col=vec3(.75,.92,1.)*(rim*.55+line+pane*.55)+dusk*(glow+sun*1.5+rim*.4*hi)+vec3(1.,.62,.2)*(lamp*1.2+shade*.45)+vec3(1.,.95,.7)*flame*1.6;
float a=clamp(rim*.55+line*.6+pane*.35+glow*.55+sun+lamp+flame+shade*.35+.02,0.,.9);
gl_FragColor=vec4(col,a);}`, {}));
function beach(kit, add, paint, wood, metal, glow) {
  const { anim } = kit, r = rng(63);
  const sea = new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(17.5, 1, 11.3).rotateY(Math.PI / 4).translate(ISLE[0], 6.7, ISLE[1]);
  const water = new THREE.Mesh(sea, seaMat('#1c3a6c', '#24909c', '#ffc8a8', 0.45, 0.98)); water.renderOrder = 1; add(fx(water));
  // 砂の丘
  const sand = once('dune', () => phys({ map: TEX.bed(), bumpMap: TEX.bed(), bumpScale: 2, color: '#d8c6a8', roughness: 0.92 })), foam = [];
  for (const [x, z, sx, sz, h] of [[61.5, -50, 8.2, 7, 0.95], [54, -52, 4.4, 5.3, 1.25], [70, -52, 4.4, 5.6, 1.2], [62, -59.5, 7.5, 4.6, 1.3], [55.5, -46.5, 3.2, 3, 0.9]]) {
    const g = new THREE.SphereGeometry(1, 40, 14), A = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < A.count; i++) { const px = A.getX(i), py = A.getY(i), pz = A.getZ(i), k = 1 + 0.13 * Math.sin(px * 5 + pz * 3 + x) + 0.08 * Math.sin(pz * 9 - px * 4); A.setXYZ(i, px * k * sx, py * h * (1 + 0.18 * Math.sin(px * 4) * Math.cos(pz * 5)), pz * k * sz); U.setXY(i, px * sx / 4, pz * sz / 4); }
    g.computeVertexNormals(); const dune = new THREE.Mesh(g, sand); dune.position.set(x, 6.55, z); dune.receiveShadow = true; add(dune);
    const f = pool('#ffffff', 0.55, sx * 2.8, sz * 2.8, [x, 6.73, z]); add(f); foam.push(f);
  }
  anim.push((t) => foam.forEach((f, i) => { f.scale.setScalar(0.98 + 0.04 * Math.sin(t * 1.3 + i * 2)); }));
  // 道の上を空けて置くための判定
  const free = (x, z) => !(x > 56.3 && x < 67.7 && z > -54.7 && z < -44);
  const rock = (x, y, z, k) => paint.push(tint(put(new THREE.DodecahedronGeometry(k, 0), [x, y, z], [r() * 3, r() * 3, r()], [1, 0.6 + r() * 0.4, 1]).toNonIndexed(), ['#6a6478', '#8a7c84', '#54506a', '#9a8a88'][r() * 4 | 0]));
  for (const [s0, p0, n, k] of [[-7, -9, 9, 1.1], [9.5, -6, 10, 1.3], [12, 2.5, 8, 0.9], [2, 9.3, 7, 0.75], [-9, -1, 6, 0.8], [8, 7, 5, 0.7]]) for (let i = 0; i < n; i++) { const [x, , z] = isle(s0 + (r() - 0.5) * 4, p0 + (r() - 0.5) * 2.4, 0); if (free(x, z)) rock(x, 6.8 + r() * 0.3, z, k * (0.35 + r() * 0.65)); }
  for (let i = 0; i < 34; i++) { const x = 56.6 + r() * 11, z = i % 2 ? -54.6 - r() * 0.7 : -45.5 + r() * 1.6, side = i % 5 === 0; rock(side ? (i % 2 ? 56.3 : 67.8) : x, 7.4, side ? -46 - r() * 8 : z, 0.22 + r() * 0.36); }
  // 草むら
  for (const [x, z, n, w] of [[54, -55, 26, 2], [52.5, -50, 18, 1.4], [70.5, -56, 26, 2], [72, -50.5, 16, 1.3], [61, -62, 30, 2.6], [67.5, -61, 16, 1.5], [55, -44.5, 14, 1.4], [70, -46.5, 14, 1.4]]) {
    paint.push(orb(w * 0.9, [x, 7.3, z], '#4a7a48', [1.2, 0.36, 1], 14, 8));
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * w, h = 0.5 + r() * 0.7; paint.push(tint(put(new THREE.ConeGeometry(0.09, h, 3), [x + Math.cos(a) * d, 7.45 + h / 2, z + Math.sin(a) * d * 0.8], [(r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8]).toNonIndexed(), ['#5a9a4c', '#7ab458', '#3c7c4c'][i % 3])); }
  }
  for (const [x, z, a, c] of [[60, -55.6, 0.4, '#e8705a'], [68.7, -49, 1.7, '#f0a060']]) for (let k = 0; k < 5; k++) { const th = a + k / 5 * TAU; paint.push(tint(put(new THREE.ConeGeometry(0.17, 0.75, 5), [x + Math.cos(th) * 0.34, 7.9, z + Math.sin(th) * 0.34], [0, -th, -Math.PI / 2], [0.4, 1, 1]).toNonIndexed(), c)); }
  // 灯のともる家
  const panes = [];
  for (const [x, z, w, wall, roof] of [[53.8, -53.8, 2.2, '#f0e2c8', '#a8442e'], [57, -59.2, 2.5, '#e8d4c0', '#35587a'], [71, -53.4, 1.9, '#f2dcc0', '#8a3a50']]) {
    paint.push(block(w, 1.7, w * 0.85, [x, 8.35, z], wall), tint(put(new THREE.ConeGeometry(w * 0.82, 1.35, 4), [x, 9.85, z], [0, Math.PI / 4, 0]).toNonIndexed(), roof), block(0.3, 0.9, 0.3, [x - w * 0.25, 10.1, z], '#8a5a48'));
    for (const d of [-0.26, 0.26]) panes.push(block(0.4, 0.5, 0.06, [x + d * w, 8.45, z + w * 0.43], '#ffc050'));
    panes.push(block(0.06, 0.5, 0.45, [x + w * 0.5 + 0.02, 8.45, z], '#ffc050'));
    add(halo('#ffb040', 0.55, 1.6, [x + 0.3, 8.5, z + w * 0.5]), pool('#ffb860', 0.6, 4, 4, [x + 0.6, 7.85, z + w * 0.8]));
  }
  add(joined(panes, M.glow()));
  // 椰子
  for (const [x, z] of [[55.5, -58], [69.5, -59], [73, -54]]) { wood.push(tube([[x, 7.2, z], [x - 0.2, 9, z], [x - 0.9, 10.8, z + 0.2]], 0.17, '#a87048', 10, 7)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; paint.push(tint(put(new THREE.ConeGeometry(0.4, 2.4, 4), [x - 0.9 + Math.cos(a) * 1.05, 10.7, z + 0.2 + Math.sin(a) * 1.05], [Math.sin(a) * 1.8, 0, -Math.cos(a) * 1.8], [1, 1, 0.22]).toNonIndexed(), i % 2 ? '#3a8a58' : '#58ac66')); } }
  lighthouse(add, paint, metal, glow, 63, 7.4, -61.5, 1.15);
  const rays = [0, Math.PI].map((a) => { const b = beamMesh(10, 1.1, 0.2); b.position.set(63, 7.4 + 6.6 * 1.15, -61.5); add(b); return [b, a]; });
  // 桟橋
  const yaw = [0, Math.PI / 4, 0];
  for (let i = 0; i < 12; i++) wood.push(block(0.55, 0.16, 2, isle(-7.2 - i * 0.62, 4.3, 7.45), i % 2 ? '#b07a48' : '#c89058', yaw));
  for (const s0 of [-7.6, -9.8, -12, -14]) for (const p0 of [3.4, 5.2]) { wood.push(pole(0.16, 0.19, 1.9, isle(s0, p0, 7.1), '#6a4028', 8)); metal.push(orb(0.17, isle(s0, p0, 8.1), '#e8b860', [1, 1, 1], 8, 6)); }
  glow.push(orb(0.22, isle(-14, 5.2, 8.45), '#ffd070', [1, 1.3, 1], 10, 8)); add(halo('#ffc050', 0.85, 1.3, isle(-14, 5.2, 8.45)));
  // 帆をたたんだ船
  const boat = new THREE.Group(), hull = [], sails = [], lines = [];
  hull.push(tint(put(new THREE.SphereGeometry(1, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0.7, 0], [0, 0, 0], [3.1, 1.05, 1.15]), '#7a3420'), block(5.2, 0.1, 1.9, [0, 0.7, 0], '#d09858'), ring(1, 0.05, [0, 0.75, 0], '#f0c878', undefined, 40, [3.1, 1.15, 1]), block(1.2, 0.6, 1.5, [-2, 1, 0], '#8a4428'), pole(0.04, 0.07, 1.8, [3.5, 1.1, 0], '#5a3418', 6, [0, 0, -1.15]));
  for (const [x, h, w] of [[-0.5, 5.2, 2.8], [1.4, 4.2, 2.2]]) {
    hull.push(pole(0.07, 0.11, h, [x, 0.7 + h / 2, 0], '#5a3418', 8));
    for (const [v, k] of [[0.5, 1], [0.84, 0.72]]) { const y = 0.7 + h * v, l = w * k; hull.push(pole(0.05, 0.05, l + 0.3, [x, y + 0.2, 0], '#5a3418', 6, [Math.PI / 2, 0, 0])); sails.push(pole(0.19, 0.19, l, [x, y, 0], '#fff0d4', 10, [Math.PI / 2, 0, 0])); for (let i = 0; i < 4; i++) lines.push(ring(0.21, 0.03, [x, y, -l * 0.4 + i * l * 0.27], '#8a6030', [0, 0, 0], 12)); }
    for (const [tx, tz] of [[x - 1.4, 1], [x - 1.4, -1], [3.9, 0]]) lines.push(tube([[x, 0.7 + h, 0], [tx, 0.8, tz]], 0.025, '#e8d0a0', 1, 4));
    sails.push(tint(put(new THREE.PlaneGeometry(0.6, 0.24), [x + 0.32, 0.75 + h, 0]), '#d8422e'));
  }
  boat.add(joined(hull, M.paint()), joined(sails, M.cloth()), joined(lines, M.paint()));
  boat.position.set(...isle(-10.6, 6.9, 6.7)); boat.rotation.y = Math.PI / 4; add(boat);
  anim.push((t) => { boat.position.y = 6.7 + 0.08 * Math.sin(t * 1.4); boat.rotation.x = 0.025 * Math.sin(t * 1.1); });
  // 夕日と、水面の光の道
  const sun = new THREE.Group(); sun.position.set(...isle(-4, -10, 9.6));
  sun.add(joined([orb(1.7, [0, 0, 0], '#ffb470')], M.glow()), halo('#ff7860', 0.7, 6.5), halo('#ffd0a0', 0.5, 3.4)); add(fx(sun));
  const path = []; for (let i = 0; i < 14; i++) { const q = pool('#ffb078', 0.7, 3 - i * 0.12 + r(), 0.45, isle(-12 - (r() - 0.5) * 2 + i * 0.1, -5 + i * 0.75, 6.76)); q.rotation.y = Math.PI / 4; add(q); path.push([q, r() * TAU]); }
  anim.push((t) => path.forEach(([q, p]) => { q.scale.x = 0.75 + 0.3 * Math.sin(t * 2 + p); }));
  anim.push((t) => rays.forEach(([b, a]) => { b.rotation.y = a + t * 0.7; }));
  // 瓶と栓。窓辺の台に寝かせる
  const gl = bottle(isle(-28, 0, 14.7), isle(18, 0, 14.7), 14, '#ffffff', 1, 0.25, 64); gl.material = bayGlass(); add(gl);
  const axis = [Math.SQRT1_2, 0, -Math.SQRT1_2], along = [0, -Math.PI / 4 * 3, -Math.PI / 2];
  collar(isle(-27.6, 0, 14.7), axis, 3.6, wood);
  const cork = tint(put(new THREE.CylinderGeometry(3.3, 2.9, 2.6, 24), isle(-29, 0, 14.7)).translate(...isle(-29, 0, 14.7).map((v) => -v)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(axis))).translate(...isle(-29, 0, 14.7)), '#d8a864'); wood.push(cork);
  for (const [s0, len] of [[-14, 3], [10, 3]]) { wood.push(block(len, 2.6, 15, isle(s0, 0, 1), '#6a3a22', [0, Math.PI / 4, 0])); metal.push(block(len + 0.1, 0.3, 15.2, isle(s0, 0, 2.3), '#e8b860', [0, Math.PI / 4, 0])); }
  // 窓辺の台、夕焼けの窓
  wood.push(block(56, 2.6, 27, isle(-6, -1.5, -0.9), '#a06c48', yaw), block(56.4, 0.5, 1, isle(-6, 12.2, 0.3), '#e0a868', yaw));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(48, 32), shader(UV, `varying vec2 q;void main(){float y=q.y;vec3 c=mix(vec3(1.,.5,.2),vec3(.8,.25,.34),smoothstep(.05,.35,y));c=mix(c,vec3(.14,.12,.4),smoothstep(.3,.8,y));
float cl=smoothstep(.55,.8,vn(vec2(q.x*7.+t*.02,y*26.))*.7+vn(vec2(q.x*19.,y*60.))*.3)*smoothstep(.7,.2,y);c=mix(c,vec3(1.,.66,.5),cl*.7);
c=mix(c,vec3(.12,.06,.18),smoothstep(.012,0.,y-.2-.03*vn(vec2(q.x*9.,1.))));c+=step(.996,h(floor(q*vec2(150.,100.))))*smoothstep(.6,.9,y);gl_FragColor=vec4(c*.82,1.);}`, {}, { transparent: false, depthWrite: true }));
  sky.position.set(...isle(-6, -14, 16.4)); sky.rotation.y = Math.PI / 4; add(fx(sky));
  for (const s0 of [-30, -14, 2, 18]) wood.push(block(1.1, 33, 0.9, isle(s0, -13.6, 16.4), '#7a4a30', yaw));
  for (const y of [1, 25, 32.6]) wood.push(block(49, 1.2, 1.1, isle(-6, -13.6, y), '#7a4a30', yaw));
  // 机のランプ
  const [lx, , lz] = isle(17, 10.5, 0);
  metal.push(pole(2, 2.4, 0.7, [lx, 0.7, lz], '#c89848', 28), pole(0.25, 0.3, 8, [lx, 5, lz], '#d8a850', 12), orb(0.6, [lx, 3, lz], '#e8c070'), pole(0.5, 0.2, 0.5, [lx, 12.3, lz], '#c89848', 14));
  paint.push(tint(put(new THREE.CylinderGeometry(1.3, 3.1, 3.2, 28, 1, true), [lx, 10.6, lz]), '#2c6a58'));
  metal.push(ring(3.1, 0.12, [lx, 9, lz], '#e8b860'), ring(1.3, 0.1, [lx, 12.2, lz], '#e8b860'));
  glow.push(orb(0.9, [lx, 9.3, lz], '#ffd080', [1, 1.1, 1], 14, 10));
  add(halo('#ffa030', 0.75, 4.6, [lx + 0.4, 9.2, lz + 0.4]), pool('#ffa848', 0.85, 15, 15, [lx, 0.8, lz]));
  const warm = new THREE.PointLight('#ff9838', 130, 26); warm.position.set(lx, 8.6, lz); add(warm);
}

export default {
  ground: GROUND, dust: [0.12, 0.6, '#ffe8c0'],
  floor: { main: ['#d89a5c', '#c4844a'], table: ['#b88458', '#ac7a50'], ice: ['#c8e8fc', '#c4e4f8'], bed: ['#dccab0', '#d4c0a4'], leaf: ['#c89858', '#b88848'], chute: ['#bff0f0', '#a0e0e4'], wall: ['#8a5430', '#7a4828'] },
  rail: { color: '#e2ac4c', metalness: 0.85, roughness: 0.28 }, trim: { color: '#ffd880', metalness: 0.9, roughness: 0.25 }, skirt: 0.55, thick: 0.45, foe: '#c8412e',
  mat: (k) => floorMat(k),
  side: (k) => sideMat(k),
  sheet(s, kit) {
    const g = new THREE.Group(), k = s.skin;
    const edge = (v, lift) => Array.from({ length: 40 }, (_, i) => { const p = s.at(i / 39, v); return [p[0], p[1] + lift, p[2]]; });
    const rope = (rad, c, m, lift) => { for (const v of [0, 1]) g.add(joined([tube(edge(v, lift), rad, c, 160, 6)], m)); };
    if (k === 'storm') {
      const top = shader(SEA_V, SEA_F, { deep: { value: lin('#062c3c') }, lit: { value: lin('#146874') }, sky: { value: lin('#9ad8d8') }, amp: { value: 3 }, a: { value: 1 } }, { depthWrite: true, transparent: false });
      g.add(sheetMesh(s, top, once('stormside', () => phys({ color: '#0a3840', roughness: 0.1, side: THREE.DoubleSide })), kit.anim, 0.6));
    } else if (k === 'glass') {
      g.add(sheetMesh(s, once('gtop', () => phys({ color: '#c6fbf4', roughness: 0.03, metalness: 0.15, clearcoat: 1, transparent: true, opacity: 0.52, envMapIntensity: 2, emissive: '#0e3a3a' })), once('gside', () => phys({ color: '#5cc8c8', roughness: 0.05, transparent: true, opacity: 0.45, side: THREE.DoubleSide })), kit.anim, 0.22));
      rope(0.09, '#eaffff', M.shiny(), 0.08);
      const dots = []; for (let i = 1; i < 36; i++) { const p = s.at(i / 36, 0.5); dots.push(orb(0.05, [p[0], p[1] + 0.012, p[2]], '#ffffff', [1, 0.3, 1], 6, 4)); } g.add(joined(dots, M.glow()));
    } else {
      const cork = k === 'cork', map = TEX[cork ? 'bed' : 'deck']();
      const top = once('top-' + k, () => phys({ map, bumpMap: map, bumpScale: 1.4, color: cork ? '#c8935a' : '#b07a48', roughness: 0.8 }));
      g.add(sheetMesh(s, top, sideMat('leaf'), kit.anim, 0.25));
      rope(0.09, cork ? '#e8b860' : '#e8cc90', cork ? M.metal() : M.paint(), 0.14);
      if (!cork) { const ties = []; for (let i = 1; i < 22; i++) { const a = s.at(i / 22, 0), b = s.at(i / 22, 1); ties.push(tube([[a[0], a[1] + 0.02, a[2]], [b[0], b[1] + 0.02, b[2]]], 0.035, '#f0d8a0', 1, 5)); } g.add(joined(ties, M.paint())); }
    }
    return g;
  },
  mover(m, kit) { const f = MOVER[m.skin]; return f ? f(m, kit) : null; },
  goal(G) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, list = [];
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; list.push(tint(put(new THREE.ConeGeometry(0.16, 0.22, 7), [Math.cos(a) * 1.15, 0.08, Math.sin(a) * 1.15], [0, -a, 0]).toNonIndexed(), i % 2 ? '#ff9a80' : '#fff4e4')); }
    g.add(joined(list, M.shiny()), pool('#fff0c0', 0.8, 3.4, 3.4, [0, 0.05, 0]));
    const col = halo('#ffe8b0', 0.5, 1.6, [0, 0.7, 0]); g.add(col);
    g.position.set(x, G.h, z); return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), lamps = [];
    const at = [[c.x + 0.15, c.z + c.d - 0.2], [c.x + c.w - 0.15, c.z + 0.2]];
    for (const [x, z] of at) {
      g.add(joined([pole(0.05, 0.08, 0.75, [x, c.h + 0.37, z], '#c89848', 6), ring(0.15, 0.03, [x, c.h + 0.78, z], '#e8b860', undefined, 14), pole(0.02, 0.17, 0.16, [x, c.h + 1.14, z], '#c89848', 8)], M.metal()));
      const m = new THREE.MeshBasicMaterial({ color: '#50402c' }), bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), m); bulb.position.set(x, c.h + 0.93, z); g.add(bulb);
      const glow = halo('#ffc050', 0.85, 0.75, [x, c.h + 0.93, z]); g.add(glow); lamps.push([m, glow]);
    }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; for (const [m, glow] of lamps) { m.color.set(on ? '#ffd478' : '#50402c').multiplyScalar(on ? 2.4 : 1); glow.visible = on; } });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#3a3560'); q.addColorStop(0.55, '#b86858'); q.addColorStop(1, '#2a1c30'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) glow(r() * W, r() * H, W * (0.01 + r() * 0.035), ['255,180,90', '255,130,90', '140,200,255'][r() * 3 | 0], 0.25 + r() * 0.3, 0.3);
  },
  build(kit) {
    const { anim } = kit, paint = [], wood = [], metal = [], glass = [], glow = [], shiny = [];
    const add = (...o) => { for (const q of o) { if (!q.userData.fx) q.traverse((m) => { m.castShadow = false; }); kit.group.add(q); } };
    state.beam = state.goal = null; storm.value = 1; flash.value = 0;
    room(kit, add, paint, wood, metal, glow);
    hull(add, wood, metal, glow, paint);
    seas(kit, add, paint, wood, metal, glass, glow, shiny);
    beach(kit, add, paint, wood, metal, glow);
    add(joined(paint, once('paint2', () => phys({ roughness: 0.62, vertexColors: true, side: THREE.DoubleSide }))), joined(wood, once('wood2', () => phys({ roughness: 0.52, vertexColors: true, clearcoat: 0.35, side: THREE.DoubleSide }))), joined(metal, M.metal()), joined(glow, M.glow()));
    anim.push((t, w) => { clock.value = t; if (state.beam !== null && w.t < state.beam - 0.5) state.beam = null; });
  },
  mood: mood(),
  react(e, { sound }) {
    if (e.type === 'beam') { state.beam = clock.world ?? 0; sound.play('ding'); return true; }
    if (e.type === 'goal') state.goal = clock.value;
    return false;
  },
};

// ───── 時間と天気。場所ごとに空と光を変える
function mood() {
  const look = (a, b, c, sun, sunI, hz, far, bloom, fill, desk) => ({ a: lin(a), b: lin(b), c: lin(c), sun: lin(sun), sunI, haze: lin(hz), far, bloom, fill, desk: lin(desk) });
  let LOOKS, cur, dome = null, lift = 0, far = 0;
  const eye = new THREE.Vector3(), seen = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return (t, w, env) => {
    LOOKS ||= {
      room: look('#1c2458', '#5070c0', '#4a2a34', '#c0ccff', 1.5, '#28305c', 46, 0.5, 0.5, '#4060b4'),
      summer: look('#1a70c8', '#a8e8f0', '#0c5a80', '#fff0d4', 2.4, '#2a7890', 52, 0.3, 0.55, '#6a7488'),
      storm: look('#04061a', '#1c2c50', '#060a18', '#8aa8ff', 1.5, '#0a1228', 36, 0.65, 0.35, '#1c2440'),
      calm: look('#0c1a4a', '#4a80a8', '#0a1c34', '#ffe8b0', 2.1, '#14304c', 46, 0.6, 0.5, '#3a4460'),
      ice: look('#3a5a90', '#cfeeff', '#25506e', '#e8f4ff', 2.2, '#35607c', 46, 0.38, 0.6, '#44587a'),
      dawn: look('#4a4a98', '#ff9a80', '#4a4a78', '#ffd8c4', 2.0, '#6a4c7c', 60, 0.38, 0.65, '#584460'),
    };
    const b = w.ball, calm = state.beam !== null;
    const zone = b.z < -40 ? 'dawn' : b.x > 56.5 && b.z < -3 ? 'ice' : b.x > 31 && b.z < -2 ? (calm ? 'calm' : 'storm') : b.z > 16.5 || b.z < -3 ? 'room' : 'summer';
    const L = LOOKS[zone], k = cur ? 1 - Math.exp(-env.dt * 1.8) : 1;
    cur ||= { a: L.a.clone(), b: L.b.clone(), c: L.c.clone(), sun: L.sun.clone(), haze: L.haze.clone(), desk: L.desk.clone(), sunI: L.sunI, far: L.far, bloom: L.bloom, fill: L.fill, st: 1 };
    for (const n of ['a', 'b', 'c', 'sun', 'haze', 'desk']) cur[n].lerp(L[n], k);
    for (const n of ['sunI', 'far', 'bloom', 'fill']) cur[n] += (L[n] - cur[n]) * k;
    const stormy = zone === 'storm' || (zone === 'room' && b.z < -3 && !calm) ? 1 : 0;
    storm.value += ((calm ? 0 : zone === 'summer' || zone === 'dawn' ? 0 : stormy || (zone === 'room' ? 0.35 : 0)) - storm.value) * Math.min(1, env.dt * (calm ? 1.2 : 2));
    const cyc = (clock.value % 5.3);
    flash.value = zone === 'storm' ? Math.max(0, cyc < 0.5 ? Math.abs(Math.sin(cyc * 22)) * (1 - cyc * 2) : 0) : 0;
    if (!dome) env.scene.traverse((o) => { if (!dome && o.material?.uniforms?.a && o.geometry?.type === 'SphereGeometry') dome = o; });
    if (dome) { const u = dome.material.uniforms; u.a.value.copy(cur.a); u.b.value.copy(cur.b); u.c.value.copy(cur.c); }
    env.sun.color.copy(cur.sun); env.sun.intensity = cur.sunI + flash.value * 4;
    env.fill.intensity = cur.fill; env.fill.color.copy(cur.b); env.fill.groundColor.copy(cur.c);
    env.rim.color.copy(cur.b);
    state.desk?.color.copy(cur.desk);
    const out = state.goal === null ? 0 : ease(0, 2.5, t - state.goal);
    env.haze.color.copy(cur.haze); env.haze.near = 14 + out * 56; env.haze.far = cur.far + out * 130;
    if (env.bloom) env.bloom.strength = cur.bloom + flash.value * 0.4;
    // 帆柱が起きる間と、空を飛ぶ間は引いて見せる
    const m = w.movers.find((q) => q.skin === 'mast');
    const wide = state.goal !== null ? 20 : m && m.s > 0.02 && b.x < 20.2 && b.y > Y - 0.5 ? 9 : !b.ground && b.x > 28.5 && b.x < 36 && b.y > 12 ? 8 : b.z < -46 ? 10 : 0;
    lift += (wide - lift) * Math.min(1, env.dt * (state.goal === null ? 2.2 : 1));
    env.camera.fov = 30 + lift; env.camera.updateProjectionMatrix();
    // ゴールのあとは瓶の外へ引き、瓶の全体を正面に据える。向きは装置の回転に合わせて追う
    if (!env.camera.position.equals(eye)) far = env.camera.position.length();
    if (out > 0) {
      const [x, y, z] = isle(-6, 0, 12.5);
      aim.set(x - b.x, y - b.y, z - b.z).applyAxisAngle(up, w.yaw).multiplyScalar(out);
      seen.set(1, 0.98, 1).setLength(far * (1 + (0.22 + Math.max(0, 1 - env.camera.aspect) * 1.2) * out)).applyAxisAngle(up, w.yaw * out).add(aim);
      env.camera.position.copy(seen); eye.copy(seen); env.camera.lookAt(aim); env.camera.far = seen.length() + 130; env.camera.updateProjectionMatrix();
    }
    clock.world = w.t;
  };
}
