// 「灯台守の一夜」の見た目。夕方の漁港から、縞の灯台の部屋とレンズ、光の道を通って夜明けの港へ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, SEA = -0.7;
const clock = { value: 0 }, night = { value: 0 };
const sea = { deep: { value: lin('#0e2444') }, lit: { value: lin('#2a5a80') }, glint: { value: lin('#ff9a60') } };
const state = { ball: new THREE.Vector3(), off: new THREE.Vector3(), goal: null };
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (a, b, v) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };
const V3 = (p) => new THREE.Vector3(...p);
const ROOMS = [{ x: 4, y: 7.5, z: -5 }, { x: 0.2, y: 9.0, z: -8.8 }, { x: -3.6, y: 10.4, z: -12.6 }];
const LENS = { x: -9.8, y: 12.8, z: -18.8 };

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
const orb = (rad, p, c, s, a = 10, b = 7) => tint(put(new THREE.SphereGeometry(rad, a, b), p, [0, 0, 0], s), c);
const ring = (rad, t, p, c, r = [Math.PI / 2, 0, 0], k = 32, s) => tint(put(new THREE.TorusGeometry(rad, t, 5, k), p, r, s), c);
const tube = (pts, r, c, seg = 20, k = 5) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k), c);
// 2 点を結ぶ棒
const bar = (a, b, r, c, k = 6) => {
  const d = V3(b).sub(V3(a)), g = new THREE.CylinderGeometry(r, r, d.length(), k);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
};
const joined = (list, m, shadow = false) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();
const made = {};
const once = (k, f) => (made[k] ||= f());
const near = (p, d) => state.ball.distanceTo(V3(p)) < d;

// ───── 床の絵
const pic = (k, draw) => once('pic-' + k, () => { const t = canvasTex(512, (g, s) => draw(g, s, rng(k.length * 977 + 13))); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const speckle = (g, s, r, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3); } };
const planks = (g, s, r, rows, base, spread, wet) => {
  const h = s / rows;
  for (let j = 0; j < rows; j++) {
    const v = base + r() * spread | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, j * h, s, h);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(40,30,20,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; const y = j * h + r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 8 - 4, s * 0.6, y + r() * 8 - 4, s, y); g.stroke(); }
    g.fillStyle = 'rgba(20,12,8,.75)'; g.fillRect(0, j * h, s, 5);
    const x = r() * s; g.fillRect(x, j * h, 5, h);
    g.fillStyle = 'rgba(30,30,34,.8)'; for (const dx of [-14, 18]) { g.beginPath(); g.arc((x + dx + s) % s, j * h + h / 2, 4.5, 0, TAU); g.fill(); }
  }
  if (wet) for (let i = 0; i < 14; i++) { const x = r() * s, y = r() * s, w = 20 + r() * 60, q = g.createRadialGradient(x, y, 0, x, y, w); q.addColorStop(0, 'rgba(0,0,0,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2); }
};
const TEX = {
  wetwood: () => pic('wetwood', (g, s, r) => planks(g, s, r, 9, 165, 60, true)),
  drywood: () => pic('drywood', (g, s, r) => planks(g, s, r, 7, 200, 50, false)),
  grass: () => pic('grass', (g, s, r) => {
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s); speckle(g, s, r, 5000, 0.14);
    for (let i = 0; i < 2600; i++) { const x = r() * s, y = r() * s, v = 120 + r() * 135 | 0; g.strokeStyle = `rgba(${v},${v},${v},.8)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 6 - r() * 12); g.stroke(); }
    for (let i = 0; i < 50; i++) { g.fillStyle = r() < 0.5 ? '#fff' : '#ffe8a0'; g.beginPath(); g.arc(r() * s, r() * s, 3, 0, TAU); g.fill(); }
  }),
  // 丸い部屋の床板。中心から放射状の板
  rug: () => pic('rug', (g, s, r) => planks(g, s, r, 6, 190, 55, false)),
  stone: () => pic('stone', (g, s, r) => {
    g.fillStyle = '#777'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, w = 30 + r() * 40, v = 150 + r() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, w, w * 0.7, r() * 3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4; g.stroke(); }
    speckle(g, s, r, 3000, 0.16);
  }),
};
const floorPhys = (k, o) => once('floor-' + k, () => phys({ map: TEX[o.tex](), bumpMap: TEX[o.tex](), bumpScale: o.bump ?? 1.2, vertexColors: true, color: o.color, roughness: o.rough ?? 0.7, clearcoat: o.coat ?? 0, emissive: o.emissive ?? '#000000' }));
const M = {
  paint: () => once('paint', () => phys({ roughness: 0.6, vertexColors: true, side: THREE.DoubleSide })),
  wood: () => once('wood', () => phys({ map: TEX.drywood(), roughness: 0.5, vertexColors: true, clearcoat: 0.3 })),
  metal: () => once('metal', () => phys({ metalness: 0.85, roughness: 0.28, vertexColors: true })),
  rock: () => once('rock', () => phys({ roughness: 0.9, vertexColors: true, flatShading: true })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.4, 2.4, 2.4) })),
};
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\n';
const shader = (vert, frag, uniforms = {}, set = {}) => new THREE.ShaderMaterial({ uniforms: { t: clock, night, ...uniforms }, vertexShader: vert, fragmentShader: 'uniform float t,night;\n' + NOISE + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...set });
const UV = 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const POS = 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const add = { blending: THREE.AdditiveBlending };
const soft = (c, a) => once('soft' + c + a, () => shader(UV, `uniform vec3 c;varying vec2 q;void main(){float d=length(q-.5)*2.;float a=pow(max(0.,1.-d),2.)*${a.toFixed(2)};gl_FragColor=vec4(c*a,a);}`, { c: { value: lin(c) } }, add));
const halo = (c, a, r, p = [0, 0, 0]) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), soft(c, a))); o.quaternion.copy(FACING); o.position.set(...p); return o; };
const pool = (c, a, w, d, p) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), soft(c, a))); o.position.set(...p); return o; };

// ───── 海。うねりは一方向で、光は月・灯台・朝日の下の帯にだけ乗る
const seaMat = () => once('sea', () => shader(POS, `uniform vec3 deep,lit,glint;varying vec3 p;
float band(float x,float w){return exp(-pow(x/w,2.));}
void main(){vec2 q=p.xz;float along=dot(q,vec2(.57,.82)),side=dot(q,vec2(-.82,.57));
float n=vn(vec2(side*.12,along*.3-t*.15));
float w=sin(along*1.35-t*1.1+n*2.4)*.5+.5,w2=sin(along*.5-t*.7+vn(q*.08)*2.5)*.5+.5;
vec3 c=mix(deep,lit,w*w*.3+w2*.2);
float crest=smoothstep(.6,1.,w)*(.4+.6*vn(vec2(side*.55,along*.9-t*.4)));
float moon=band(q.x-q.y-36.,3.2),tower=band(q.x-q.y-9.,2.8),sun=band(q.x-q.y-38.2,3.2);
c+=glint*((moon*.5+tower*.45)*night+sun*(1.-night))*(.1+.9*crest)*.5;
gl_FragColor=vec4(c,1.);}`, sea, { transparent: false, depthWrite: true }));
// 岩と杭と岸にだけ立つ白い泡
const foamMat = (k, shape) => once('foam' + k, () => shader(UV, `varying vec2 q;void main(){float n=vn(q*vec2(${k === 'disc' ? '23.,23.' : '60.,5.'})+vec2(t*.45,-t*.3));float a=${shape}*smoothstep(.3,.9,n+.12*sin(t*1.7+n*6.))*(.3-.1*night);gl_FragColor=vec4(.82,.9,1.,a);}`));

// ───── 光の道
const beamMat = () => once('beam', () => shader(UV, `varying vec2 q;
void main(){float y=q.y*4.,x=q.x*4.;float e=abs(y);
float streak=pow(vn(vec2(x*.7-t*3.,y*5.)),3.)*1.3;float wave=pow(.5+.5*sin(x*2.4-t*5.),8.)*smoothstep(1.2,.2,e);
vec3 c=mix(vec3(1.,.72,.3),vec3(1.,.95,.75),smoothstep(1.1,0.,e))*(.55+streak+wave*.5);
float rim=exp(-pow((e-1.02)*9.,2.));c+=vec3(1.,.85,.5)*rim*1.2;
float a=clamp(mix(.72,.42,smoothstep(0.,.95,e))+rim*.5+streak*.2,0.,.95)*smoothstep(1.5,1.12,e);
gl_FragColor=vec4(c,a);}`));

// ───── 虹を分けるガラス
const GLASS_V = 'varying vec3 p,n,v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}';
const HUE = 'vec3 hue(float x){return .5+.5*cos(6.2831*(x+vec3(0.,.33,.67)));}\n';
const lensFloor = (inner, outer, seed) => shader(GLASS_V, HUE + `uniform float a0,a1;varying vec3 p,n,v;
void main(){float r=length(p.xz),an=atan(p.z,p.x)/6.2831;
float k=(r-a0)/(a1-a0);float groove=pow(abs(sin(k*22.)),10.);
float sector=step(.5,fract(an*${(8 + seed * 4).toFixed(1)}));
vec3 rain=hue(k*.9+an*2.+t*.05+${(seed * 0.33).toFixed(2)});
vec3 c=mix(vec3(.45,.8,.95),rain,.55+.25*sector)+groove*.7;
float edge=smoothstep(.09,0.,min(r-a0,a1-r));c=mix(c,vec3(1.,.9,.6)*1.7,edge);
float spoke=smoothstep(.035,.0,abs(fract(an*6.+.5)-.5)*r*.25);c+=spoke*.8;
float al=.3+.22*sector*.5+groove*.22+edge*.6+spoke*.3;gl_FragColor=vec4(c*.82,clamp(al,0.,.88));}`, { a0: { value: inner }, a1: { value: outer } });
const rainbowMat = () => once('rainbow', () => shader(POS, HUE + `varying vec3 p;
void main(){float r=length(p.xz),an=atan(p.z,p.x);float k=(r-4.6)/6.4;if(k<0.||k>1.)discard;
float band=pow(abs(sin(k*9.+sin(an*3.+t*.6)*.6)),3.);float ray=pow(abs(sin(an*9.-t*.5)),12.);
vec3 c=hue(k*1.4-t*.07)*(band*.8+ray*.5);float a=(1.-k)*.6;gl_FragColor=vec4(c*a,a);}`, {}, add));

// ───── かごと台
const cageBase = (m, kit, rimColor) => {
  const g = new THREE.Group(), w = m.hw, d = m.hd;
  const doors = m.sides.map((s) => {
    const q = new THREE.Group(), L = (s === 'n' || s === 's' ? w : d) * 2, list = [block(L, 0.08, 0.08, [0, 0.46, 0], rimColor), block(L, 0.07, 0.07, [0, 0.16, 0], rimColor)];
    for (let i = 0; i < 6; i++) list.push(pole(0.025, 0.025, 0.46, [-L * 0.45 + i * L * 0.18, 0.24, 0], rimColor, 5));
    q.add(joined(list, M.metal()));
    if (s === 'n' || s === 's') q.position.z = s === 'n' ? -d : d; else { q.position.x = s === 'w' ? -w : w; q.rotation.y = Math.PI / 2; }
    q.userData.s = s; g.add(q); return q;
  });
  kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const q of doors) q.position.y += (((m.open || '').includes(q.userData.s) ? -0.62 : 0) - q.position.y) * 0.18; });
  return g;
};
// 伸び縮みする綱
const rope = (group, r, c) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  group.add(o);
  return (a, b) => { d.subVectors(b, a); const n = d.length(); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(up, d.normalize()); o.scale.set(1, n, 1); };
};
const MOVER = {
  // 起重機の網かご
  crane(m, kit) {
    const out = new THREE.Group(), g = cageBase(m, kit, '#c8a060'), w = m.hw, d = m.hd;
    g.add(joined([block(w * 2, 0.16, d * 2, [0, -0.1, 0], '#9a6a3c'), ...[-1, 1].map((k) => block(w * 2.1, 0.08, 0.14, [0, -0.14, k * (d - 0.1)], '#6a4428'))], M.wood(), true));
    const net = [];
    for (let i = 0; i <= 5; i++) for (const [x, z] of [[-w + i * w * 0.4, -d], [-w, -d + i * d * 0.4]]) net.push(bar([x, -0.15, z], [x * 0.55, -0.75, z * 0.55], 0.018, '#d8c49a', 4));
    net.push(ring(w * 0.72, 0.02, [0, -0.55, 0], '#d8c49a'), orb(0.22, [0, -0.75, 0], '#5a4030', [1, 0.6, 1]));
    g.add(joined(net, M.paint()));
    const post = [16.2, 9.2, 8.6], top = V3(post);
    out.add(g, joined([pole(0.22, 0.34, 10, [post[0], 4.2, post[2]], '#3a6a78', 10), pole(0.5, 0.6, 0.5, [post[0], -0.5, post[2]], '#2a3a44', 12), orb(0.3, post, '#e8a040')], M.paint(), true));
    const jib = rope(out, 0.11, '#c8502c'), hook = V3([0, 0, 0]), end = V3([0, 0, 0]);
    const lines = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ f: rope(out, 0.025, '#e8d8b0'), a, b, p: V3([0, 0, 0]) }));
    const wire = rope(out, 0.035, '#d8c8a0');
    kit.anim.push(() => {
      end.set(m.px, m.py + 3.2, m.pz); jib(top, end); hook.set(m.px, m.py + 2.1, m.pz); wire(hook, end);
      for (const l of lines) { l.p.set(m.px + l.a * w, m.py + 0.45, m.pz + l.b * d); l.f(l.p, hook); }
    });
    return out;
  },
  // 重りで上がる台
  weight(m, kit) {
    const out = new THREE.Group(), g = cageBase(m, kit, '#d8a850'), w = m.hw, d = m.hd;
    g.add(joined([block(w * 2, 0.2, d * 2, [0, -0.12, 0], '#8a5a34'), ...[-1, 1].map((k) => block(w * 2, 0.04, 0.12, [0, 0.0, k * (d - 0.15)], '#d8a850'))], M.wood(), true));
    g.add(joined([ring(w * 0.6, 0.04, [0, 0.012, 0], '#e8b860'), ...[0, 1, 2, 3].map((i) => block(w * 1.1, 0.02, 0.05, [0, 0.012, 0], '#e8b860', [0, i * Math.PI / 4, 0]))], M.metal()));
    const bob = new THREE.Group(); bob.add(joined([pole(0.34, 0.34, 0.9, [0, 0, 0], '#c89038', 14), ring(0.36, 0.05, [0, 0.3, 0], '#e8b860'), ring(0.36, 0.05, [0, -0.3, 0], '#e8b860')], M.metal(), true));
    const gx = -9.0, gz = -11.6, gy = 17.2, top = V3([gx, gy, gz]);
    out.add(g, bob, joined([ring(0.55, 0.09, [gx, gy, gz], '#d8a850', [0, Math.PI / 4, 0]), pole(0.09, 0.12, 8, [gx - 0.5, gy - 4, gz - 0.5], '#4a3628', 8)], M.metal()));
    const chain = rope(out, 0.03, '#b89858'), tow = rope(out, 0.03, '#b89858'), a = V3([0, 0, 0]);
    kit.anim.push(() => { bob.position.set(gx, gy - 1.6 - (m.py - 10.4) * 1.2, gz); chain(top, bob.position); a.set(m.px, m.py + 0.5, m.pz); tow(a, top); });
    return out;
  },
  // 回る光の輪
  light(m, kit) {
    const g = cageBase(m, kit, '#ffe8a8'), w = m.hw, d = m.hd;
    const floor = fx(new THREE.Mesh(new THREE.BoxGeometry(w * 2, 0.08, d * 2), beamMat())); floor.position.y = -0.05; g.add(floor);
    const spin = new THREE.Group(); spin.add(joined([ring(w * 1.25, 0.05, [0, 0.03, 0], '#ffe090'), ring(w * 1.55, 0.03, [0, 0.0, 0], '#ff9a60')], M.glow()));
    g.add(spin, halo('#ffd070', 0.55, w * 2.6, [0, 0.2, 0]));
    kit.anim.push((t) => { spin.rotation.y = t * 1.4; spin.rotation.z = Math.sin(t * 1.1) * 0.08; });
    return g;
  },
  // 迷った舟
  boat(m, kit) {
    const g = cageBase(m, kit, '#f0e0c0'), w = m.hw, d = m.hd;
    const shape = new THREE.Shape(); shape.moveTo(0, -d - 1.1); shape.quadraticCurveTo(w + 0.55, -d * 0.6, w + 0.3, d * 0.4); shape.quadraticCurveTo(w + 0.1, d + 0.5, 0, d + 0.6); shape.quadraticCurveTo(-w - 0.1, d + 0.5, -w - 0.3, d * 0.4); shape.quadraticCurveTo(-w - 0.55, -d * 0.6, 0, -d - 1.1);
    const hull = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 2, curveSegments: 14 }).rotateX(Math.PI / 2).translate(0, -0.2, 0);
    g.add(joined([tint(hull, '#b8422e')], M.paint(), true));
    g.add(joined([block(w * 2, 0.1, d * 2, [0, -0.08, 0], '#e0b070'), ...[0, 1, 2, 3, 4].map((i) => block(0.04, 0.012, d * 2, [-w + 0.25 + i * (w * 2 - 0.5) / 4, -0.022, 0], '#8a5a34'))], M.wood()));
    const rim = [[0, -d - 1.1], [w + 0.35, -d * 0.55], [w + 0.3, d * 0.4], [0, d + 0.65], [-w - 0.3, d * 0.4], [-w - 0.35, -d * 0.55]].map(([x, z]) => [x, -0.08, z]);
    g.add(joined([tube([...rim, rim[0]], 0.07, '#f4e8d0', 60, 6), bar([-w - 0.1, 0, 0.1], [-w - 0.1, 2.5, 0.1], 0.06, '#7a5030'), ring(0.3, 0.07, [w + 0.34, -0.3, 0.3], '#e8503a', [0, 0, Math.PI / 2])], M.paint()));
    const sg = new THREE.PlaneGeometry(1.5, 1.7, 6, 6).rotateY(Math.PI / 2), A = sg.attributes.position;
    for (let i = 0; i < A.count; i++) { const z = A.getZ(i), y = A.getY(i); A.setX(i, -0.35 * Math.cos(z * 1.9) * Math.cos(y * 1.4)); }
    sg.computeVertexNormals(); const sail = new THREE.Mesh(tint(sg, '#f4dcae'), M.paint()); sail.position.set(-w - 0.1, 1.45, 0.85); g.add(sail);
    g.add(joined([orb(0.14, [-w - 0.1, 2.62, 0.1], '#ffc860')], M.glow()), halo('#ffb050', 0.8, 1.6, [-w - 0.1, 2.62, 0.1]), pool('#ffb060', 0.3, 5, 6, [0, -0.6, 0]));
    const wake = [0, 1, 2, 3, 4, 5].map(() => { const o = pool('#bfe0ff', 0.35, 1, 0.5, [0, -0.66, 0]); o.userData.u = 0; return o; });
    const holder = new THREE.Group(); holder.add(g, ...wake);
    kit.anim.push((t) => { wake.forEach((o, i) => { const u = (t * 0.6 + i / 6) % 1; o.visible = m.s > 0.02 && m.s < 0.98; o.position.set(m.px + (i % 2 ? 1 : -1) * (w + u * 1.2), -0.66, m.pz - 1 - u * 3); o.scale.setScalar(0.5 + u * 1.4); }); g.position.y += Math.sin(t * 1.7) * 0.03; });
    return holder;
  },
  // 浮き
  buoy(m, kit) {
    const o = new THREE.Group(), r = m.r, h = m.tall;
    o.add(joined([pole(r * 0.8, r, h * 0.35, [0, h * 0.17, 0], '#d8402e', 14), pole(r * 0.62, r * 0.8, h * 0.3, [0, h * 0.5, 0], '#f6f0e0', 14), pole(r * 0.3, r * 0.62, h * 0.35, [0, h * 0.82, 0], '#d8402e', 14), ring(r, 0.07, [0, 0.07, 0], '#3a2a20', undefined, 20)], M.paint(), true), joined([orb(0.09, [0, h + 0.08, 0], '#ffd25a')], M.glow()));
    return bumpy(o, m, kit);
  },
  fishbox(m, kit) {
    const o = new THREE.Group(), list = [block(0.7, 0.3, 0.6, [0, 0.15, 0], '#7a9ab0'), block(0.6, 0.02, 0.5, [0, 0.31, 0], '#e8f4ff')];
    for (let i = 0; i < 6; i++) { const x = -0.2 + (i % 3) * 0.2, z = -0.12 + (i > 2 ? 0.22 : 0); list.push(orb(0.12, [x, 0.36, z], i % 2 ? '#b8c8d8' : '#8898b0', [1.3, 0.4, 0.55]), put(tint(new THREE.ConeGeometry(0.06, 0.1, 4), '#8898b0'), [x - 0.19, 0.36, z], [0, 0, -Math.PI / 2])); }
    o.add(joined(list, M.paint(), true)); return bumpy(o, m, kit);
  },
  gull(m, kit) {
    const o = new THREE.Group();
    o.add(joined([orb(0.22, [0, 0.3, 0], '#f8f8f4', [1.5, 1, 1]), orb(0.13, [0.28, 0.5, 0], '#f8f8f4'), put(tint(new THREE.ConeGeometry(0.045, 0.18, 6), '#f0a030'), [0.45, 0.49, 0], [0, 0, -Math.PI / 2]), orb(0.02, [0.36, 0.55, 0.09], '#101010'), put(tint(new THREE.ConeGeometry(0.1, 0.3, 4), '#4a5460'), [-0.38, 0.36, 0], [0, 0, Math.PI / 2]), bar([0.05, 0, 0.08], [0.05, 0.14, 0.08], 0.022, '#f0a030'), bar([0.05, 0, -0.08], [0.05, 0.14, -0.08], 0.022, '#f0a030')], M.paint(), true));
    const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.add(joined([block(0.34, 0.03, 0.34, [-0.03, 0, s * 0.17], '#9aa8b8'), block(0.18, 0.031, 0.1, [-0.08, 0, s * 0.37], '#303844')], M.paint())); w.position.set(0, 0.4, s * 0.15); o.add(w); return [w, s]; });
    kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); o.rotation.y = (m.vz || 0) > 0 ? -Math.PI / 2 : Math.PI / 2; const up = near([m.px, m.py, m.pz], 2.4); for (const [w, s] of wings) w.rotation.x = -s * (up ? 0.5 + Math.sin(t * 16) * 0.7 : 0.05); });
    return o;
  },
  sheep(m, kit) {
    const o = new THREE.Group(), list = [], r = rng(5);
    for (let i = 0; i < 14; i++) list.push(orb(0.17 + r() * 0.06, [-0.24 + r() * 0.5, 0.36 + r() * 0.2, -0.18 + r() * 0.36], '#f2eee4', undefined, 7, 5));
    list.push(orb(0.17, [0.44, 0.52, 0], '#453a34', [1, 1.1, 0.85]), orb(0.06, [0.4, 0.68, 0.14], '#453a34', [0.7, 0.4, 1.4]), orb(0.06, [0.4, 0.68, -0.14], '#453a34', [0.7, 0.4, 1.4]), orb(0.025, [0.58, 0.57, 0.08], '#fff'), orb(0.025, [0.58, 0.57, -0.08], '#fff'));
    for (const [x, z] of [[0.2, 0.14], [0.2, -0.14], [-0.2, 0.14], [-0.2, -0.14]]) list.push(pole(0.045, 0.045, 0.24, [x, 0.12, z], '#453a34', 5));
    o.add(joined(list, M.paint(), true));
    kit.anim.push((t, w) => { o.position.set(m.px, m.py, m.pz); const v = m.vz || 0; if (Math.abs(v) > 0.05) o.rotation.y = v > 0 ? -Math.PI / 2 : Math.PI / 2; o.position.y += Math.abs(Math.sin(t * 5 + m.px)) * 0.04; });
    return o;
  },
  stove(m, kit) {
    const o = new THREE.Group(), r = m.r;
    o.add(joined([pole(r, r, 0.6, [0, 0.33, 0], '#2a2a30', 14), pole(r * 1.1, r * 1.1, 0.08, [0, 0.67, 0], '#44444c', 14), pole(0.09, 0.09, 1.0, [-0.18, 1.15, -0.18], '#33333a', 8), ring(r * 0.95, 0.04, [0, 0.12, 0], '#d8a850')], M.metal(), true));
    o.add(joined([block(0.26, 0.18, 0.02, [0.02, 0.32, r], '#ff8a30'), block(0.02, 0.18, 0.26, [r, 0.32, 0.02], '#ff8a30')], M.glow()), halo('#ff8a30', 0.7, 1.2, [0.2, 0.4, 0.2]));
    const steam = [0, 1, 2, 3].map(() => { const s = halo('#cfd8e8', 0.35, 0.3); o.add(s); return s; });
    kit.anim.push((t) => steam.forEach((s, i) => { const u = (t * 0.45 + i / 4) % 1; s.position.set(-0.18 + Math.sin(u * 6 + i) * 0.1, 1.7 + u * 0.9, -0.18); s.scale.setScalar(0.5 + u); }));
    return bumpy(o, m, kit);
  },
  pot(m, kit) {
    const o = new THREE.Group(), r = m.r;
    o.add(joined([orb(r, [0, 0.26, 0], '#c87840', [1, 0.78, 1], 14, 10), pole(r * 0.7, r * 0.7, 0.07, [0, 0.52, 0], '#e8b060', 14), orb(0.07, [0, 0.6, 0], '#3a2a20'), ring(r * 0.8, 0.03, [0, 0.52, 0], '#e8b060', [0, 0, 0])], M.metal(), true));
    return bumpy(o, m, kit);
  },
  bed(m, kit) {
    const o = new THREE.Group();
    o.add(joined([block(1.0, 0.24, 0.72, [0, 0.12, 0], '#8a5a34'), block(0.09, 0.66, 0.74, [-0.52, 0.33, 0], '#6a4228'), block(0.09, 0.4, 0.74, [0.52, 0.2, 0], '#6a4228')], M.wood(), true));
    o.add(joined([block(0.92, 0.18, 0.66, [0.02, 0.32, 0], '#f0ead8'), block(0.56, 0.1, 0.7, [0.17, 0.44, 0], '#3a68a8'), block(0.1, 0.11, 0.7, [-0.1, 0.445, 0], '#f0c050'), orb(0.18, [-0.3, 0.46, 0], '#fff8ee', [0.8, 0.45, 1.5])], M.paint(), true));
    return bumpy(o, m, kit);
  },
  lamp(m, kit) {
    const o = new THREE.Group();
    o.add(joined([pole(0.2, 0.26, 0.08, [0, 0.04, 0], '#d8a850'), pole(0.04, 0.04, 0.5, [0, 0.3, 0], '#d8a850', 6)], M.metal(), true), joined([pole(0.14, 0.26, 0.24, [0, 0.62, 0], '#ffc060', 12)], M.glow()), halo('#ffb850', 0.8, 1.3, [0, 0.65, 0]), pool('#ffb850', 0.5, 3, 3, [0, 0.02, 0]));
    return bumpy(o, m, kit);
  },
  globe(m, kit) {
    const o = new THREE.Group(), r = m.r * 0.75, spin = new THREE.Group(), R = rng(11);
    o.add(joined([pole(0.3, 0.38, 0.09, [0, 0.05, 0], '#6a4228', 14), pole(0.05, 0.05, 0.2, [0, 0.18, 0], '#d8a850', 6), ring(r + 0.07, 0.025, [0, 0.66, 0], '#d8a850', [0, Math.PI / 4, 0.4])], M.metal(), true));
    const land = [orb(r, [0, 0, 0], '#3878b8', undefined, 18, 14)];
    for (let i = 0; i < 12; i++) { const a = R() * TAU, b = (R() - 0.5) * 2.2; land.push(orb(r * (0.18 + R() * 0.2), [Math.cos(a) * Math.cos(b) * r * 0.86, Math.sin(b) * r * 0.86, Math.sin(a) * Math.cos(b) * r * 0.86], '#8ab05a', undefined, 8, 6)); }
    spin.add(joined(land, M.paint(), true)); spin.position.y = 0.66; o.add(spin);
    kit.anim.push((t) => { spin.rotation.y = t * (near([m.px, m.py, m.pz], 2) ? 3 : 0.4); });
    return bumpy(o, m, kit);
  },
  // みんなの朝ごはんの丸テーブル
  breakfast(m, kit) {
    const o = new THREE.Group(), r = m.r, list = [pole(r, r, 0.08, [0, 0.46, 0], '#c89058', 28), pole(0.12, 0.3, 0.44, [0, 0.22, 0], '#8a5a34', 10)];
    const food = [pole(r * 0.55, r * 0.55, 0.01, [0, 0.505, 0], '#f8f0e0', 24)];
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, x = Math.cos(a) * r * 0.66, z = Math.sin(a) * r * 0.66; food.push(pole(0.13, 0.08, 0.08, [x, 0.55, z], '#f4f4f8', 12), pole(0.11, 0.11, 0.01, [x, 0.59, z], '#e8a040', 12), pole(0.05, 0.05, 0.1, [x * 0.7 + 0.1, 0.56, z * 0.7], '#4a80c0', 8)); }
    food.push(orb(0.17, [0, 0.58, 0], '#d8943c', [1.5, 0.7, 0.8]), orb(0.11, [0.22, 0.56, 0.16], '#e8a848', [1.2, 0.8, 1]), orb(0.08, [-0.2, 0.57, 0.14], '#e04838'));
    o.add(joined(list, M.wood(), true), joined(food, M.paint(), true));
    const steam = [0, 1, 2].map(() => { const s = halo('#fff0e0', 0.3, 0.3); o.add(s); return s; });
    kit.anim.push((t) => steam.forEach((s, i) => { const u = (t * 0.4 + i / 3) % 1; s.position.set((i - 1) * 0.3, 0.75 + u * 0.8, 0); s.scale.setScalar(0.5 + u * 0.8); }));
    return bumpy(o, m, kit);
  },
  // レンズの輪の床
  lens(m, kit) {
    const inner = m.r > 4 ? 3.0 : m.r > 2 ? 1.5 : 0.001, seed = m.r > 4 ? 0 : m.r > 2 ? 1 : 2, o = new THREE.Group();
    const g = new THREE.RingGeometry(inner, m.r, 72, 2).rotateX(-Math.PI / 2);
    const top = fx(new THREE.Mesh(g, lensFloor(inner, m.r, seed))); top.renderOrder = 3; o.add(top);
    const rims = [ring(m.r - 0.03, 0.055, [0, -0.02, 0], '#e8c070', undefined, 72)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rims.push(orb(0.09, [Math.cos(a) * (m.r - 0.12), 0, Math.sin(a) * (m.r - 0.12)], '#fff0c0', [1, 0.5, 1], 8, 6)); }
    if (seed === 2) rims.push(orb(0.28, [0, -0.3, 0], '#fff8d8'));
    o.add(joined(rims, M.metal()));
    o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
    return o;
  },
};
// ぶつかると弾む物
function bumpy(o, m, kit) {
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 30) * Math.exp(-a * 7) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
}

// ───── 手すり。場所ごとに、綱・石垣・木の欄干・真ちゅう
function rails(list, kit) {
  const stones = [], wood = [], brass = [], rope = [], glow = [], g = new THREE.Group(), R = rng(3), seen = new Set();
  const post = (p, h, r, c, out) => { const k = p.map((v) => v.toFixed(1)).join(); if (seen.has(k)) return false; seen.add(k); out.push(pole(r, r * 1.15, h, [p[0], p[1] + h / 2, p[2]], c, 7)); return true; };
  for (const q of list) {
    const c = V3(q.c), u = V3(q.u).multiplyScalar(q.e[0]), h = q.e[1] * 2, a = c.clone().sub(u), b = c.clone().add(u);
    const A = [a.x, a.y - q.e[1], a.z], B = [b.x, b.y - q.e[1], b.z], [x, y, z] = [c.x, c.y - q.e[1], c.z], at = (p, dy) => [p[0], p[1] + dy, p[2]];
    const place2 = y < 0.3 && z > 3 ? 'pier' : y < 8.0 && x > 7.9 && z > -9 ? 'cape' : y > 12.3 && z < -13 && x < -4 ? 'lens' : z < -18 && y < 12 ? 'beam' : y < 0.3 ? 'pier' : 'room';
    if (place2 === 'pier') {
      for (const p of [A, B]) if (post(p, h + 0.12, 0.085, '#7a5436', wood)) brass.push(ring(0.11, 0.02, at(p, h + 0.05), '#d8b070', undefined, 12));
      const mid = [(A[0] + B[0]) / 2, y + h * 0.55, (A[2] + B[2]) / 2];
      rope.push(tube([at(A, h * 0.85), mid, at(B, h * 0.85)], 0.045, '#e0cc98', 10), tube([at(A, h * 0.45), [mid[0], y + h * 0.2, mid[2]], at(B, h * 0.45)], 0.035, '#e0cc98', 10));
    } else if (place2 === 'cape') {
      const n = Math.max(2, Math.round(a.distanceTo(b) / 0.3));
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        const t = (i + (j ? 0.5 : 0)) / n, s = 0.15 + R() * 0.07;
        stones.push(tint(put(new THREE.DodecahedronGeometry(s, 0), [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + 0.08 + j * h * 0.45, A[2] + (B[2] - A[2]) * t], [R() * 3, R() * 3, R() * 3], [1.25, 0.8, 1.1]), ['#c8c0b0', '#a89c8c', '#b8b4a8', '#d8d0bc'][R() * 4 | 0]));
      }
    } else if (place2 === 'lens') {
      for (const p of [A, B]) if (post(p, h, 0.04, '#e8c070', brass)) brass.push(orb(0.07, at(p, h + 0.03), '#fff0c0'));
      brass.push(bar(at(A, h), at(B, h), 0.04, '#e8c070'), bar(at(A, h * 0.45), at(B, h * 0.45), 0.02, '#c89848'));
    } else if (place2 === 'beam') {
      glow.push(bar(at(A, 0.12), at(B, 0.12), 0.035, '#ffd890', 5));
    } else {
      for (const p of [A, B]) if (post(p, h, 0.045, '#8a4a2c', wood)) brass.push(orb(0.065, at(p, h + 0.03), '#e8b860'));
      wood.push(bar(at(A, h), at(B, h), 0.055, '#b8683a'));
    }
  }
  if (stones.length) g.add(joined(stones, M.rock(), true));
  if (wood.length) g.add(joined(wood, M.paint(), true));
  if (brass.length) g.add(joined(brass, M.metal()));
  if (rope.length) g.add(joined(rope, M.paint()));
  if (glow.length) g.add(joined(glow, M.glow()));
  return g;
}

// ───── 景色
// 縞の塔。下から y まで
const stripes = (list, x, z, extra, y1) => {
  const rad = (v) => 2.45 + (12 - v) * 0.035 + extra;
  for (let k = -1; k < 11; k++) {
    const lo = Math.max(SEA, 12 - (k + 1) * 1.15), hi = Math.min(y1, 12 - k * 1.15);
    if (hi > lo) list.push(tint(put(new THREE.CylinderGeometry(rad(hi), rad(lo), hi - lo, 36, 1, true), [x, (hi + lo) / 2, z]), k & 1 ? '#f2ece0' : '#c8402e'));
  }
};
// 部屋の奥の丸い壁（画面の手前側は切り取って中が見える）
const backWall = (paint, glow, fxs, R, from, to, h, color) => {
  const n = 14, step = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const a = (from + (i + 0.5) * step) * Math.PI / 180, x = R.x + Math.cos(a) * 2.78, z = R.z + Math.sin(a) * 2.78, w = 2.78 * step * Math.PI / 180 + 0.05, rot = [0, Math.PI / 2 - a, 0];
    const tall = h * (i === 0 || i === n - 1 ? 0.6 : i === 1 || i === n - 2 ? 0.85 : 1);
    paint.push(block(w, tall, 0.14, [x, R.y + tall / 2, z], color, rot), block(w, 0.1, 0.22, [x, R.y + tall + 0.02, z], '#c8402e', rot), block(w, 0.14, 0.18, [x, R.y + 0.07, z], '#6a4228', rot));
    if (i % 4 === 2) {
      const ix = R.x + Math.cos(a) * 2.7, iz = R.z + Math.sin(a) * 2.7, q = [ix, R.y + h * 0.62, iz];
      glow.push(tint(put(new THREE.CircleGeometry(0.2, 14), q, [0, -a - Math.PI / 2, 0]), '#3a78c8'));
      paint.push(ring(0.23, 0.045, q, '#d8a850', [0, -a - Math.PI / 2, 0], 18));
    }
  }
};

function scenery(kit, out) {
  const paint = [], wood = [], metal = [], glow = [], rocks = [], tower = [], R = rng(21);
  const sheets = kit.lv.sheets, foam = [], surf = [];
  const froth = (x, z, r) => foam.push(put(new THREE.PlaneGeometry(r * 1.75, r * 1.75).rotateX(-Math.PI / 2), [x, SEA + 0.03 + R() * 0.02, z]));
  // 海
  const water = fx(new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2), seaMat())); water.position.set(8, SEA, -8); water.renderOrder = -1; out.push(water);

  // 岬の岩。道の下を岩の柱が支える
  const rockAt = (x, top, z, r, c) => {
    const h = top - SEA + 0.6, g = new THREE.CylinderGeometry(r, r * 1.35, h, 11, Math.max(3, Math.round(h * 1.3))), A = g.attributes.position;
    for (let i = 0; i < A.count; i++) { const y = A.getY(i); if (y < h / 2 - 0.01) { const k = 0.74 + 0.4 * Math.abs(Math.sin(A.getX(i) * 5.3 + A.getZ(i) * 3.7 + y * 2.9)) + 0.16 * Math.sin(y * 5.1 + A.getX(i)); A.setX(i, A.getX(i) * k); A.setZ(i, A.getZ(i) * k); } }
    g.computeVertexNormals();
    rocks.push(tint(g.translate(x, top - h / 2, z), c)); if (x > 16 || z < -2) froth(x, z, r * 2.05);
    rocks.push(tint(put(new THREE.IcosahedronGeometry(r * 0.93, 1), [x, top - 0.06, z], [0, R() * 3, 0], [1, 0.2, 1]), '#5c7a44'));
    for (let i = 0; i < 6; i++) { const a = R() * TAU, d = r * (0.35 + R() * 0.55), q = 0.14 + R() * 0.24; (i % 3 ? paint : rocks).push(tint(put(new THREE.IcosahedronGeometry(q, i % 3 ? 1 : 0), [x + Math.cos(a) * d, top + q * 0.25, z + Math.sin(a) * d], [R(), R() * 3, R()], [1, 0.7, 1]), i % 3 ? (i % 2 ? '#3e6838' : '#5a8a44') : '#a8a098')); }
  };
  const cape = sheets[0];
  for (let i = 0; i <= 12; i++) { const p = cape.at(i / 12, 0.5); rockAt(p[0], p[1] - 0.45, p[2], 1.45 + R() * 0.3, i % 2 ? '#6c6866' : '#7c766e'); }
  for (const [x, z, t, r] of [[11, -4, 7.15, 3.6], [8.8, -2.4, 6.9, 1.8], [8.8, -6, 6.9, 1.6], [13, -7.5, 6.4, 1.4], [15, -1, 5.2, 1.5], [21, -7.5, 3.6, 1.8], [12, 1, 3, 2], [16, 4, 1.6, 1.3], [7, -10, 4, 2], [1, -16, 4.5, 2.4], [-8, -11, 5.5, 2.6], [-14, -15, 4, 2.2], [-14, -24, 3, 2]]) rockAt(x, t, z, r, R() < 0.5 ? '#625e60' : '#76706c');
  // 水ぎわの小岩
  for (let i = 0; i < 34; i++) { const a = R() * TAU, x = 8 + Math.cos(a) * (9 + R() * 4), z = -5 + Math.sin(a) * (7 + R() * 3); if (z > 11 || (x > 24 && z > 2) || (z > -3 && x < 28)) continue; froth(x, z, 1.1); rocks.push(tint(put(new THREE.DodecahedronGeometry(0.3 + R() * 0.7, 0), [x, SEA, z], [R() * 3, R() * 3, R() * 3]), '#5a4c4c')); }

  // 灯台: 部屋の下の縞の塔と、部屋の奥の壁
  stripes(tower, ROOMS[0].x, ROOMS[0].z, 0, 7.25);
  stripes(tower, ROOMS[1].x, ROOMS[1].z, 0, 8.75);
  stripes(tower, ROOMS[2].x, ROOMS[2].z, 0, 10.15);
  stripes(tower, LENS.x, LENS.z, 0.55, 11.95);
  for (const c of [...ROOMS]) paint.push(ring(2.68, 0.16, [c.x, c.y - 0.22, c.z], '#3a3440', undefined, 48), ring(2.68, 0.05, [c.x, c.y - 0.04, c.z], '#d8a850', undefined, 48));
  backWall(paint, glow, out, ROOMS[0], 176, 296, 1.45, '#e8c89a');
  backWall(paint, glow, out, ROOMS[1], 174, 286, 1.45, '#a8bcd8');
  backWall(paint, glow, out, ROOMS[2], 178, 286, 1.45, '#9ac0a8');
  // 敷物。台所は赤い格子、寝床は青の輪、海図の部屋は羅針図
  const disk = (R, r, c, h, k = 40) => paint.push(tint(put(new THREE.CircleGeometry(r, k), [R.x, R.y + h, R.z], [-Math.PI / 2, 0, 0]), c));
  disk(ROOMS[0], 1.55, '#f0e0c0', 0.006); disk(ROOMS[0], 1.42, '#b83c30', 0.008);
  for (let i = -2; i <= 2; i++) paint.push(block(0.09, 0.004, 2.5 - Math.abs(i) * 0.4, [ROOMS[0].x + i * 0.5, ROOMS[0].y + 0.01, ROOMS[0].z], '#f0e0c0'), block(2.5 - Math.abs(i) * 0.4, 0.004, 0.09, [ROOMS[0].x, ROOMS[0].y + 0.012, ROOMS[0].z + i * 0.5], '#f0e0c0'));
  [[1.6, '#f4e8c8'], [1.45, '#2c5890'], [1.05, '#f4e8c8'], [0.85, '#4a80b8'], [0.45, '#f4e8c8'], [0.28, '#2c5890']].forEach(([r, c], i) => disk(ROOMS[1], r, c, 0.006 + i * 0.002));
  disk(ROOMS[2], 1.75, '#c89848', 0.006); disk(ROOMS[2], 1.64, '#e8d8a8', 0.008); disk(ROOMS[2], 0.9, '#3a8878', 0.01); disk(ROOMS[2], 0.78, '#e8d8a8', 0.012);
  for (let i = 0; i < 8; i++) paint.push(put(tint(new THREE.ConeGeometry(0.17, i % 2 ? 0.9 : 1.55, 3), i % 2 ? '#3a8878' : '#b8402e'), [ROOMS[2].x + Math.sin(i * Math.PI / 4) * (i % 2 ? 0.45 : 0.77), ROOMS[2].y + 0.016, ROOMS[2].z + Math.cos(i * Math.PI / 4) * (i % 2 ? 0.45 : 0.77)], [Math.PI / 2, 0, -i * Math.PI / 4], [1, 1, 0.02]));

  // 沖の景色: 小島と家の灯り、点滅する浮標、夜釣りの舟、防波堤
  const islet = (x, z, r, house) => {
    froth(x, z, r * 2.3);
    for (let i = 0; i < 5; i++) { const a = R() * TAU, d = i ? r * 0.7 : 0, q = i ? r * (0.35 + R() * 0.35) : r; rocks.push(tint(put(new THREE.IcosahedronGeometry(q, 1), [x + Math.cos(a) * d, SEA, z + Math.sin(a) * d], [R(), R() * 3, R()], [1, 0.45 + R() * 0.25, 1]), i ? '#6a5a60' : '#7a6a68')); }
    paint.push(pole(r * 0.62, r * 0.72, 0.1, [x, SEA + r * 0.5, z], '#507848', 9));
    for (let i = 0; i < 3; i++) { const u = x + (R() - 0.5) * r * 0.9, v = z + (R() - 0.5) * r * 0.9; paint.push(put(tint(new THREE.ConeGeometry(0.22, 0.7, 6), '#2c5844'), [u, SEA + r * 0.5 + 0.35, v])); }
    if (!house) return;
    const y = SEA + r * 0.5 + 0.3;
    paint.push(block(0.8, 0.55, 0.6, [x, y, z], '#d8c8a8'), put(tint(new THREE.ConeGeometry(0.66, 0.45, 4), '#a84830'), [x, y + 0.5, z], [0, Math.PI / 4, 0]));
    glow.push(block(0.2, 0.2, 0.04, [x + 0.14, y, z + 0.31], '#ffc060'), block(0.04, 0.2, 0.2, [x + 0.41, y, z], '#ffc060'));
    out.push(halo('#ffa848', 0.6, 1.1, [x + 0.3, y, z + 0.4]), pool('#ffb060', 0.35, 2, 4, [x + r * 0.9, SEA + 0.05, z + r * 0.9]));
  };
  for (const [x, z, r, h] of [[-12, -3, 2.2, true], [30, -8.5, 0.9, false], [36, -15, 1.7, true], [23, -12, 1.0, false], [10, -36, 2.0, true], [27, -33, 1.2, false], [-4, -34, 2.4, true], [-22, -16, 2.0, false], [20, -18, 0.6, false]]) islet(x, z, r, h);
  for (let i = 0; i < 16; i++) { const t = i / 16; rocks.push(tint(put(new THREE.DodecahedronGeometry(0.55, 0), [38 - t * 3 + R() * 0.4, SEA + 0.05, 27 - t * 13], [R() * 3, R() * 3, R() * 3], [1, 0.8, 1]), '#8a7a70')); }
  const beacons = [];
  for (const [x, z, c] of [[29.5, 16.5, '#ff5040'], [20, 28.5, '#50ffb0'], [34, -5, '#ff5040'], [28, -13, '#50ffb0'], [25, -30.5, '#ffd050'], [5, -26, '#50ffb0'], [16, -31, '#ff5040'], [35.5, -23, '#ffd050'], [42, 8, '#ffd050']]) {
    paint.push(pole(0.3, 0.45, 0.45, [x, SEA + 0.2, z], '#c84030', 10), pole(0.08, 0.14, 0.7, [x, SEA + 0.7, z], '#f0e8d8', 8), ring(0.42, 0.06, [x, SEA + 0.2, z], '#38303a', undefined, 14));
    glow.push(orb(0.11, [x, SEA + 1.12, z], c));
    const a = halo(c, 0.9, 0.8, [x, SEA + 1.12, z]), b = pool(c, 0.4, 2.4, 2.4, [x, SEA + 0.04, z]); out.push(a, b); beacons.push([a, b]);
  }
  kit.anim.push((t) => beacons.forEach(([a, b], i) => { a.visible = b.visible = Math.sin(t * 2.4 + i * 2.1) > -0.2; }));
  const boats = [];
  for (const [x, z, a, s = 1] of [[31.5, 23, 0.7], [37, -11, 1.2], [2, -30, 0.3], [22, -20.5, -0.6, 1.5], [26, -15.5, -1.0, 1.4], [35.5, -20.5, 2.4, 1.5], [36, -28, 1.9, 1.2], [27.5, -31.5, 0.4, 1.4], [20, -34, -0.2, 1.2]]) {
    const g = new THREE.Group();
    g.add(joined([tint(put(new THREE.SphereGeometry(1, 12, 5, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0.35, 0], [0, 0, 0], [1.2, 0.5, 0.5]), '#3a6890'), block(1.5, 0.08, 0.6, [0, 0.36, 0], '#c89860'), bar([0, 0.3, 0], [0, 1.6, 0], 0.035, '#7a5030'), put(tint(new THREE.ConeGeometry(0.45, 1.1, 3), '#f0d8a8'), [0.25, 1.05, 0], [0, 0, 0], [1, 1, 0.08])], M.paint()), joined([orb(0.09, [-0.6, 0.62, 0], '#ffc860')], M.glow()), halo('#ffb050', 0.7, 0.8, [-0.6, 0.62, 0]));
    g.position.set(x, SEA, z); g.rotation.y = a; g.scale.setScalar(s); out.push(g); boats.push(g);
  }
  kit.anim.push((t) => boats.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.4 + i) * 0.07; g.position.y = SEA + Math.sin(t * 1.1 + i * 2) * 0.05; }));
  // 月の映り込み
  for (const [x, z, r] of [[14, -12, 7], [-2, -26, 8], [33, -19, 5]]) out.push(pool('#5a80c8', 0.28, r, r * 1.6, [x, SEA + 0.02, z]));

  // レンズ室の下の張り出し台
  paint.push(pole(4.2, 3.0, 0.5, [LENS.x, LENS.y - 0.9, LENS.z], '#3a3440', 40), ring(4.35, 0.1, [LENS.x, LENS.y - 0.62, LENS.z], '#d8a850', undefined, 64));
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; glow.push(orb(0.08, [LENS.x + Math.cos(a) * 3.9, LENS.y - 0.85, LENS.z + Math.sin(a) * 3.9], '#ffc860', undefined, 6, 5)); }
  // 台所の飾り: 棚と鍋、ねこ。寝床の絵。海図の地図と舵輪
  const [r0, r1, r2] = ROOMS, at = (c, deg, rad, dy) => [c.x + Math.cos(deg * Math.PI / 180) * rad, c.y + dy, c.z + Math.sin(deg * Math.PI / 180) * rad];
  wood.push(block(1.2, 0.07, 0.34, at(r0, 225, 2.55, 0.7), '#a86c40', [0, Math.PI / 4, 0]));
  for (let i = 0; i < 4; i++) paint.push(pole(0.11, 0.09, 0.24, at(r0, 213 + i * 8, 2.55, 0.86), ['#d8503a', '#f0e0c0', '#4a88b8', '#e8b040'][i], 10));
  for (let i = 0; i < 3; i++) paint.push(pole(0.17, 0.17, 0.06, at(r0, 250 + i * 14, 2.68, 0.55), '#c87840', 12, [Math.PI / 2, 0, -(250 + i * 14) * Math.PI / 180 + Math.PI / 2]));
  // 時計と船の絵
  const clk = at(r1, 232, 2.68, 0.75); paint.push(tint(put(new THREE.CircleGeometry(0.28, 20), clk, [0, Math.PI / 4, 0]), '#f8f0d8'), ring(0.29, 0.05, clk, '#8a5a34', [0, Math.PI / 4, 0], 20));
  paint.push(block(0.9, 0.6, 0.05, at(r1, 205, 2.66, 0.62), '#d8a850', [0, Math.PI / 2 - 205 * Math.PI / 180, 0]), block(0.76, 0.46, 0.08, at(r1, 205, 2.64, 0.62), '#3a78a8', [0, Math.PI / 2 - 205 * Math.PI / 180, 0]));
  // 海図と舵輪
  paint.push(block(1.3, 0.8, 0.05, at(r2, 228, 2.66, 0.62), '#e8d8a8', [0, Math.PI / 4, 0]));
  const wheel = at(r2, 198, 2.55, 0.65); metal.push(ring(0.36, 0.05, wheel, '#b8783c', [0, Math.PI / 2 - 198 * Math.PI / 180, 0], 24));
  for (let i = 0; i < 4; i++) metal.push(put(tint(new THREE.CylinderGeometry(0.028, 0.028, 0.95, 5), '#b8783c'), wheel, [0, Math.PI / 2 - 198 * Math.PI / 180, i * Math.PI / 4]));
  // 部屋の灯り
  for (const [i, c] of ROOMS.entries()) {
    const q = at(c, 225, 2.45, 1.45);
    glow.push(orb(0.13, q, '#ffc870')); metal.push(bar(q, [q[0], q[1] + 0.35, q[2]], 0.02, '#d8a850'));
    out.push(halo('#ffa848', 0.75, 1.5, q), pool('#ffb050', i ? 0.28 : 0.36, 5.2, 5.2, [c.x, c.y + 0.015, c.z]));
  }

  // レンズ: 奥に何重ものガラスの輪と、足もとの虹
  const rainbow = fx(new THREE.Mesh(new THREE.RingGeometry(4.6, 11, 80, 3).rotateX(-Math.PI / 2), rainbowMat())); rainbow.position.set(LENS.x, LENS.y - 0.45, LENS.z); rainbow.renderOrder = 2; out.push(rainbow);
  const bulls = new THREE.Group(), axis = V3([1, 0.55, 1]).normalize(), center = V3([LENS.x, LENS.y + 1.0, LENS.z]).addScaledVector(axis, -6);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis), rings = [];
  [1.0, 2.0, 3.0, 4.1, 5.3, 6.6].forEach((r, i) => {
    const o = new THREE.Group(), col = ['#fff2c0', '#8ad8ff', '#c0a0ff', '#90ffc8', '#ffb0a0', '#ffe080'][i];
    const t = fx(new THREE.Mesh(new THREE.TorusGeometry(r, 0.3 - i * 0.012, 8, 56), once('lensring' + i, () => shader(GLASS_V, `uniform vec3 c;varying vec3 p,n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float an=atan(p.y,p.x);float s=pow(abs(sin(an*3.+t*${(0.7 + i * 0.13).toFixed(2)})),24.);float a=.08+pow(f,2.)*.7+s*.5;gl_FragColor=vec4((c*(.5+f)+s)*a,a);}`, { c: { value: lin(col) } }, add))));
    const beads = []; for (let k = 0; k < 6 + i * 3; k++) { const a = k / (6 + i * 3) * TAU; beads.push(orb(0.06, [Math.cos(a) * r, Math.sin(a) * r, 0], '#ffe6a0', undefined, 6, 4)); }
    o.add(t, joined(beads, M.glow())); o.position.z = -i * 0.18; bulls.add(o); rings.push(o);
  });
  bulls.add(halo('#fff0c0', 0.5, 3.4)); bulls.children.at(-1).quaternion.identity();
  bulls.quaternion.copy(turn); bulls.position.copy(center); out.push(bulls);
  kit.anim.push((t) => rings.forEach((o, i) => { o.rotation.z = t * (i % 2 ? -0.3 : 0.22) * (1 - i * 0.08); }));
  // レンズ室の真ちゅうの骨組み（奥側だけ）
  for (let i = 0; i < 7; i++) {
    const a = (150 + i * 25) * Math.PI / 180, x = LENS.x + Math.cos(a) * 6.4, z = LENS.z + Math.sin(a) * 6.4;
    if (i === 0 || i === 6) metal.push(pole(0.1, 0.13, 4.4, [x, LENS.y + 1.4, z], '#b88840', 8));
    metal.push(tube([[x, LENS.y - 0.7, z], [x, LENS.y + 3.6, z], [LENS.x + Math.cos(a) * 3.4, LENS.y + 6.2, LENS.z + Math.sin(a) * 3.4], [LENS.x, LENS.y + 7.1, LENS.z]], 0.07, '#b88840', 24));
  }
  metal.push(orb(0.4, [LENS.x, LENS.y + 7.2, LENS.z], '#e8b860'));
  // 回る大きな光
  const sweep = new THREE.Group(), cone = new THREE.ConeGeometry(2.6, 26, 24, 1, true).rotateZ(Math.PI / 2).translate(13, 0, 0);
  const coneMat = shader(POS, 'varying vec3 p;void main(){float k=clamp(1.-p.x/26.,0.,1.);float a=k*k*(.05+.17*night);gl_FragColor=vec4(vec3(1.,.9,.6)*a,a);}', {}, add);
  for (const d of [0, Math.PI]) { const c = fx(new THREE.Mesh(cone, coneMat)); c.rotation.y = d; sweep.add(c); }
  sweep.position.set(LENS.x, LENS.y + 5.0, LENS.z); out.push(sweep); kit.anim.push((t) => { sweep.rotation.y = t * 0.5; });

  // 桟橋の脚と、港の物
  const piles = (x0, x1, z0, z1) => { for (let x = x0 + 0.3; x <= x1; x += (x1 - x0 - 0.6) / Math.max(1, Math.round((x1 - x0) / 2))) for (const z of [z0 + 0.15, z1 - 0.15]) { wood.push(pole(0.17, 0.2, 1.5, [x, -0.85, z], '#5a3c28', 8)); froth(x, z, 0.55); } };
  piles(17, 28, 20, 24); piles(17, 21, 14, 20); piles(28, 34, 4, 12);
  for (const [x0, x1, z0, z1] of [[17, 28, 20, 24], [17, 21, 14, 20], [28, 34, 4, 12]]) for (const z of [z0, z1]) wood.push(block(x1 - x0, 0.22, 0.14, [(x0 + x1) / 2, -0.24, z], '#6a4830'));
  const barrel = (x, y, z, s = 1) => { wood.push(pole(0.3 * s, 0.26 * s, 0.6 * s, [x, y + 0.3 * s, z], '#a86838', 12)); metal.push(ring(0.29 * s, 0.025, [x, y + 0.14 * s, z], '#484850', undefined, 16), ring(0.29 * s, 0.025, [x, y + 0.46 * s, z], '#484850', undefined, 16)); };
  const crate = (x, y, z, c, rot) => { wood.push(block(0.6, 0.45, 0.6, [x, y + 0.22, z], c, [0, rot, 0]), block(0.64, 0.07, 0.64, [x, y + 0.46, z], '#c89860', [0, rot, 0])); };
  barrel(28.55, 0, 21.0); barrel(28.6, 0, 21.8, 0.85); crate(28.6, 0, 22.9, '#8a6a48', 0.3); crate(16.35, -0.1, 21.5, '#7a5a3c', 0.6); barrel(16.45, -0.1, 18.2);
  // 干してある網と、ガラスの浮き
  const net = (a, b, h, sag) => {
    for (const p of [a, b]) wood.push(pole(0.06, 0.08, h + 0.6, [p[0], (h - 0.6) / 2, p[1]], '#6a4830', 6));
    const P = (u, v) => [a[0] + (b[0] - a[0]) * u, h - v * h * 0.75 - Math.sin(u * Math.PI) * sag * (0.4 + v), a[1] + (b[1] - a[1]) * u + Math.sin(u * 9 + v * 4) * 0.06];
    for (let i = 0; i <= 10; i++) paint.push(bar(P(i / 10, 0), P(i / 10, 1), 0.012, '#c8b890', 3));
    for (let j = 0; j <= 4; j++) for (let i = 0; i < 10; i++) paint.push(bar(P(i / 10, j / 4), P((i + 1) / 10, j / 4), j ? 0.012 : 0.03, '#c8b890', 3));
    for (let i = 1; i < 10; i += 2) { const p = P(i / 10, 0); paint.push(orb(0.13, p, i % 4 === 1 ? '#40b8a0' : '#e86838')); }
  };
  net([15.3, 23.6], [15.3, 28], 1.5, 0.3); net([21.8, 9.4], [25.6, 10.1], 1.4, 0.3); net([15.8, 13.8], [15.8, 17.2], 1.4, 0.3);
  // 港のランタン
  for (const [x, y, z] of [[17.15, 0, 23.85], [27.85, 0, 23.85], [17.15, 0, 14.15], [28.15, 0, 4.15], [33.85, 0, 4.15], [33.85, 0, 11.85]]) {
    metal.push(pole(0.05, 0.08, 1.3, [x, y + 0.65, z], '#2c3038', 6), pole(0.05, 0.2, 0.16, [x, y + 1.62, z], '#2c3038', 8));
    glow.push(orb(0.13, [x, y + 1.42, z], '#ffc468')); out.push(halo('#ffa848', 0.7, 0.9, [x, y + 1.42, z]), pool('#ffa040', 0.3, 2.6, 2.6, [x - (x > 25 ? 0.7 : -0.7), y + 0.015, z]));
  }
  // つないだ舟
  for (const [x, z, a, c] of [[23, 25.6, 0.1, '#3868a0'], [16.8, 26.4, 1.55, '#d8d0b8'], [16.7, 29.8, 1.7, '#b8422e'], [16.9, 33.4, 1.5, '#3a8878'], [22.6, 12.4, 0.15, '#d8d0b8'], [25.8, 12.9, -0.25, '#3868a0']]) {
    const b = new THREE.SphereGeometry(1, 14, 6, 0, TAU, Math.PI / 2, Math.PI / 2);
    paint.push(tint(put(b, [x, SEA + 0.45, z], [0, a, 0], [1.3, 0.55, 0.55]), c), ring(1, 0.06, [x, SEA + 0.46, z], '#f4ecd8', [Math.PI / 2, 0, -a], 24, [1.3, 0.55, 1]), block(0.3, 0.06, 0.9, [x, SEA + 0.42, z], '#b88858', [0, a, 0]));
    wood.push(bar([x, SEA + 0.4, z], [x, SEA + 1.7, z], 0.035, '#6a4830'), pole(0.08, 0.1, 0.9, [x - 1.25, SEA + 0.4, z + 0.5], '#5a3c28', 6));
  }
  // ヒトデ（隠し）
  for (const [x, z, y] of [[27.6, 24.1, -0.3], [17.0, 20.6, -0.2], [30.2, 12.1, -0.25]]) for (let i = 0; i < 5; i++) paint.push(put(tint(new THREE.ConeGeometry(0.07, 0.3, 5), '#ff7040'), [x + Math.sin(i / 5 * TAU) * 0.13, y + Math.cos(i / 5 * TAU) * 0.13, z + 0.06], [0, 0, -i / 5 * TAU]));

  // 夜明けの港のみんな
  const folk = [];
  for (const [x, z, shirt, hair, s] of [[34.55, 8.0, '#d8503a', '#5a3820', 1], [34.55, 10.4, '#3878b0', '#d8d8d8', 1.1], [32.9, 12.55, '#e8b040', '#201814', 0.75], [30.6, 12.55, '#48986a', '#8a5030', 1], [34.25, 8.9, '#c86890', '#3a2418', 0.95], [34.2, 9.85, '#e8e0d0', '#a8a8a8', 1.05], [33.3, 11.25, '#d86840', '#201814', 0.7], [32.1, 11.2, '#5868a8', '#5a3820', 1.05], [33.5, 7.45, '#90a858', '#d8a050', 0.65], [32.3, 7.4, '#b84848', '#201814', 1]]) {
    const p = new THREE.Group();
    p.add(joined([pole(0.17 * s, 0.27 * s, 0.65 * s, [0, 0.33 * s, 0], shirt, 10), orb(0.19 * s, [0, 0.85 * s, 0], '#f4c8a0'), orb(0.2 * s, [0, 0.93 * s, -0.03], hair, [1, 0.7, 1]), orb(0.025, [0.07 * s, 0.86 * s, 0.18 * s], '#201810'), orb(0.025, [-0.07 * s, 0.86 * s, 0.18 * s], '#201810')], M.paint(), true));
    const arms = [-1, 1].map((k) => { const a = new THREE.Group(); a.add(joined([pole(0.045 * s, 0.045 * s, 0.38 * s, [0, -0.17 * s, 0], shirt, 6), orb(0.055 * s, [0, -0.38 * s, 0], '#f4c8a0')], M.paint())); a.position.set(k * 0.23 * s, 0.6 * s, 0); p.add(a); return [a, k]; });
    p.position.set(x, -0.05, z); p.lookAt(32.6, -0.05, 9.3); out.push(p); folk.push({ p, arms });
  }
  kit.anim.push((t, w) => folk.forEach(({ arms }, i) => { const hi = state.goal !== null || near([31, 0, 6], 2.5); for (const [a, k] of arms) a.rotation.z = k * (hi && (i % 3 !== 2 || state.goal !== null) ? 2.5 + Math.sin(t * 8 + i + k) * 0.35 : 0.25 + (i % 3 === 2 ? 0.8 + Math.sin(t * 2 + i) * 0.15 : 0)); }));
  // 入り江の岸。画面の外まで続く地面に、石垣を積んだ段々を重ねる
  const R2 = rng(57);
  const land = (pts, top, depth, c) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z))); rocks.push(tint(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, top, 0), c)); };
  const wall = (pts, y0, y1, sea1) => {
    for (let k = 1; k < pts.length; k++) {
      const [ax, az] = pts[k - 1], [bx, bz] = pts[k], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.55), rows = Math.ceil((y1 - y0) / 0.32);
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
        const u = (i + (j % 2) * 0.5) / n;
        rocks.push(tint(put(new THREE.DodecahedronGeometry(0.22 + R2() * 0.07, 0), [ax + (bx - ax) * u, y0 + 0.16 + j * 0.32, az + (bz - az) * u], [R2() * 3, R2() * 3, R2() * 3], [1.2, 0.75, 1.2]), ['#a89c90', '#8a807a', '#c0b4a0', '#7c7470'][R2() * 4 | 0]));
      }
      if (!sea1) continue;
      let nx = (bz - az) / len, nz = -(bx - ax) / len; if (nx + nz < 0) { nx = -nx; nz = -nz; }
      surf.push(put(new THREE.PlaneGeometry(len + 0.4, 0.65).rotateX(-Math.PI / 2), [(ax + bx) / 2 + nx * 0.55, SEA + 0.04, (az + bz) / 2 + nz * 0.55], [0, -Math.atan2(bz - az, bx - ax) + (nx * (bz - az) - nz * (bx - ax) > 0 ? 0 : Math.PI), 0]));
    }
  };
  const coast = [[15.8, 44], [15.8, 13], [18, 10.8], [23, 10.2], [27.3, 11.4], [27.6, 4], [27, -0.5], [24, -2.5], [19, -2]];
  land([...coast, [8, -1], [-18, 0], [-18, 44]], -0.04, 1.2, '#8a7a6a'); wall(coast, SEA - 0.1, 0.06, true);
  const t1 = [[12.4, 44], [12.4, 12], [13.6, 7.5], [16, 5]];
  land([...t1, [8, 3], [-18, 3], [-18, 44]], 0.95, 1.0, '#7c7264'); wall(t1, 0, 1.0);
  const t2 = [[9, 44], [9, 13], [10.5, 8], [12, 5.5]];
  land([...t2, [-18, 5], [-18, 44]], 1.9, 1.0, '#6c7058'); wall(t2, 0.95, 1.95);
  const t3 = [[25, 2.4], [22, 1.6], [20.8, 3.4]];
  land([[25.6, -1], ...t3, [20.8, -1]], 0.8, 0.85, '#7c7264'); wall([[25.6, -1], ...t3], 0, 0.85);
  // 坂道
  const slope = (a, b) => {
    for (let i = 0; i <= 9; i++) { const u = i / 9; paint.push(block(0.5, 0.14, 1.0, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.02, a[2] + (b[2] - a[2]) * u], i % 2 ? '#c8b8a0' : '#b8a890', [0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0])); }
  };
  slope([15.3, 0, 19], [12.6, 0.95, 21.5]); slope([12, 0.95, 27], [9.2, 1.9, 24.5]); slope([15.2, 0, 31], [12.6, 0.95, 32.5]); slope([24, 0, 5.6], [23.2, 0.8, 2.4]);
  // 家。瓦の切妻屋根と灯りの窓
  const cottage = (x, y, z, ry, wallC, roofC, w = 1.7, h = 1.15, d = 1.35) => {
    const move = (g) => g.rotateY(ry).translate(x, y, z), rh = 0.8;
    const roofG = new THREE.CylinderGeometry(1, 1, w + 0.3, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, rh / 1.5, (d + 0.36) / 1.732).translate(0, h + rh / 3, 0);
    paint.push(move(block(w, h, d, [0, h / 2, 0], wallC)), move(tint(roofG, roofC)), move(block(w + 0.34, 0.07, 0.12, [0, h + rh - 0.02, 0], '#e8dcc0')), move(block(0.2, 0.5, 0.2, [-w * 0.28, h + rh * 0.75, 0], '#6a5450')), move(block(0.34, 0.6, 0.05, [-w * 0.22, 0.3, d / 2], '#4a3228')));
    glow.push(move(block(0.34, 0.3, 0.04, [w * 0.22, h * 0.6, d / 2 + 0.01], '#ffc466')), move(block(0.04, 0.3, 0.34, [w / 2 + 0.01, h * 0.58, -d * 0.1], R2() < 0.6 ? '#ffb050' : '#503830')));
  };
  const WALLS = ['#e8d8bc', '#a8c4c0', '#e8c890', '#d8a898', '#c8c4d0', '#e0e0d4'], ROOFS = ['#a8442e', '#3c5878', '#7a3e34', '#58606c', '#b86438'];
  let nth = 0;
  const home = (x, y, z, ry) => { cottage(x + (R2() - 0.5) * 0.35, y, z, ry + (R2() - 0.5) * 0.24, WALLS[nth % 6], ROOFS[(nth * 2 + (nth / 5 | 0)) % 5], 1.5 + R2() * 0.5, 0.95 + R2() * 0.45); nth++; };
  for (let z = 7; z < 38; z += 2.15) home(14.1, -0.04, z + (z > 17 && z < 21 ? 0.5 : 0), Math.PI / 2);
  for (let z = 9; z < 37; z += 2.25) home(10.8, 0.95, z + 1.1, Math.PI / 2);
  for (let z = 8; z < 36; z += 2.4) home(7, 1.9, z, Math.PI / 2 + 0.2);
  for (let z = 10; z < 34; z += 2.9) home(3.4, 1.9, z + 1, 0.3);
  for (const [x, z, a] of [[26, 9, 1.57], [24.6, 7, 1.5], [23.8, 8.3, 0.1], [21.7, 8, -0.1], [23.6, 5.8, 0.2], [21.6, 5.4, 0], [15.6, 8, 0.6], [14, 4.6, 0.3], [11.8, 3, 0.5]]) home(x, -0.04, z, a);
  for (const [x, z, a] of [[21.7, 0.6, 0.15], [21.6, -1.2, -0.1]]) home(x, 0.8, z, a);
  for (const [x, z] of [[25.2, 10.2], [15.1, 12.6], [15.1, 22.5], [24.6, 3.2]]) { barrel(x, -0.04, z, 0.8); crate(x - 0.2, -0.04, z - 0.75, '#8a6a48', 0.4); }
  for (const [x, y, z] of [[15, 0, 15], [15, 0, 25], [15, 0, 33], [24.8, 0, 7.8], [11.9, 0.95, 16], [11.9, 0.95, 30]]) out.push(halo('#ffb860', 0.6, 1.3, [x, y + 0.9, z]), pool('#ffa848', 0.3, 3, 3, [x, y + 0.02, z])), metal.push(pole(0.04, 0.06, 0.9, [x, y + 0.45, z], '#2c3038', 6)), glow.push(orb(0.11, [x, y + 0.95, z], '#ffc468'));
  // 桟橋と岸をつなぐ渡し板
  const deck = (x0, x1, z0, z1) => { const n = Math.max(2, Math.round((x1 - x0) / 0.45)); for (let i = 0; i < n; i++) wood.push(block((x1 - x0) / n - 0.03, 0.1, z1 - z0, [x0 + (i + 0.5) * (x1 - x0) / n, -0.14, (z0 + z1) / 2], i % 2 ? '#a87850' : '#98683e')); };
  deck(15.6, 17, 15, 19.4); deck(15.6, 17, 21.2, 23.8); deck(17.6, 19.4, 10.4, 14); deck(27.2, 28, 5, 11.4);
  // 朝の港の奥に立つ灯台
  const dawnTower = new THREE.Group(), dt = [], dr = [], dg = [];
  const DX = 26.5, DZ = 3.5;
  for (let i = 0; i < 4; i++) { const a = i * 1.7; dr.push(tint(put(new THREE.IcosahedronGeometry(1.0 - i * 0.1, 1), [DX + Math.cos(a) * 0.55, 0.6, DZ + Math.sin(a) * 0.45], [i, i * 2, 0], [1, 0.6, 1]), i % 2 ? '#6c6866' : '#827a70')); }
  for (let i = 0; i < 4; i++) dt.push(pole(1.12 - (i + 1) * 0.08, 1.12 - i * 0.08, 0.86, [DX, 1.3 + i * 0.86 + 0.43, DZ], i % 2 ? '#f4eee2' : '#c8402e', 24));
  dt.push(pole(1.0, 0.8, 0.22, [DX, 4.85, DZ], '#3a3440', 24), ring(0.98, 0.05, [DX, 5.26, DZ], '#d8a850'), pole(0.06, 0.72, 0.75, [DX, 6.23, DZ], '#c8402e', 16), orb(0.13, [DX, 6.68, DZ], '#e8b860'), block(0.34, 0.6, 0.06, [DX, 1.6, DZ + 1.06], '#4a3228'));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dt.push(pole(0.035, 0.035, 0.9, [DX + Math.cos(a) * 0.55, 5.41, DZ + Math.sin(a) * 0.55], '#3a3440', 5)); }
  dg.push(pole(0.46, 0.46, 0.8, [DX, 5.40, DZ], '#ffd880', 14));
  dawnTower.add(joined(dt, M.paint()), joined(dr, M.rock()), joined(dg, M.glow()), halo('#ffd890', 0.8, 2.6, [DX, 5.43, DZ]));
  out.push(dawnTower);
  kit.anim.push(() => { const b = state.ball; dawnTower.visible = b.x > 26 && b.y < 2 && b.z > -15 && b.z < 14; });
  // 朝ごはんに集まる人たちの長いすと湯気
  for (const [x, z, a] of [[34.2, 9.3, Math.PI / 2], [32.6, 11.2, 0], [32.9, 7.5, 0.15]]) wood.push(block(1.5, 0.1, 0.34, [x, 0.24, z], '#a87850', [0, a, 0]), block(0.1, 0.24, 0.3, [x - Math.cos(a) * 0.55, 0.12, z + Math.sin(a) * 0.55], '#6a4830', [0, a, 0]), block(0.1, 0.24, 0.3, [x + Math.cos(a) * 0.55, 0.12, z - Math.sin(a) * 0.55], '#6a4830', [0, a, 0]));
  const sunrise = new THREE.Group(), disc = fx(new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 0.95, 0.42), transparent: true, fog: false })));
  disc.quaternion.copy(FACING); sunrise.add(disc, halo('#ff8850', 0.6, 4.5), halo('#ffc090', 0.3, 8)); sunrise.position.set(35.6, -3, -2.6); out.push(sunrise);
  const road = pool('#ffb070', 0.55, 3.5, 13, [33.6, SEA + 0.06, 1.2]); road.rotation.y = -0.42; out.push(road);
  kit.anim.push(() => { const k = state.ball.y < 2 && state.ball.x > 26 && state.ball.z > -14 && state.ball.z < 14 ? ease(-14, 4, state.ball.z) : 0; road.visible = k > 0.02; sunrise.visible = k > 0.55; const g = ease(0.55, 1, k); sunrise.scale.setScalar(0.2 + g * 0.8); sunrise.position.y = SEA + 1.1 + g * 0.6; road.material.opacity = k; });
  // 桟橋の上の敷布とパン籠、樽
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) paint.push(block(0.42, 0.006, 0.42, [31.55 + i * 0.42, 0.006, 8.65 + j * 0.42], (i + j) % 2 ? '#f4ead8' : '#d85848'));
  barrel(28.45, 0, 11.5); barrel(28.5, 0, 10.75, 0.8); crate(33.6, 0, 4.55, '#8a6a48', 0.2);

  // 岬の花と、風に傾いた松
  for (let i = 0; i < 240; i++) {
    const u = R(), p = cape.at(u, 0.5), e = cape.at(u, i % 2 ? 0 : 1), k = 1.15 + R() * 0.3, x = i < 170 ? p[0] + (e[0] - p[0]) * k : 8.3 + R() * 5.4, z = i < 170 ? p[2] + (e[2] - p[2]) * k : (i % 2 ? -7.4 : -0.6) + R() * 0.5;
    const y = i < 170 ? p[1] - 0.2 : 7.55;
    paint.push(orb(0.055, [x, y + 0.1, z], ['#fff8e8', '#ffd040', '#ff80a0', '#c8a0ff'][i % 4], [1, 0.6, 1], 5, 3));
  }
  for (const [x, y, z, k] of [[21.8, 5, -6.8, 1], [14.8, 6.6, -8.3, 0.8], [8.5, 6.9, 0.2, 0.9], [15.8, 5.2, -0.3, 1.1], [7.6, 6.9, -7.4, 0.7]]) {
    wood.push(tube([[x, y - 0.4, z], [x + 0.1 * k, y + 0.6 * k, z], [x + 0.45 * k, y + 1.3 * k, z - 0.1]], 0.1 * k, '#6a4830', 8, 6));
    for (let i = 0; i < 3; i++) paint.push(put(tint(new THREE.IcosahedronGeometry(0.62 * k - i * 0.1, 1), ['#2c5a40', '#3a7048', '#4c8450'][i]), [x + (0.35 + i * 0.18) * k, y + (1.15 + i * 0.3) * k, z - 0.1], [0, i, 0], [1.25, 0.45, 1]));
  }
  // 旗のひも
  const flags = [[28.1, 4.2], [28.1, 11.9], [33.9, 11.9], [33.9, 4.2]];
  for (let i = 1; i < 4; i++) {
    const [a, b] = [flags[i - 1], flags[i]], P = (u) => [a[0] + (b[0] - a[0]) * u, 1.75 - Math.sin(u * Math.PI) * 0.4, a[1] + (b[1] - a[1]) * u];
    paint.push(tube([P(0), P(0.5), P(1)], 0.015, '#f0e8d0', 14, 4));
    for (let k = 1; k < 12; k++) { const p = P(k / 12); paint.push(put(tint(new THREE.ConeGeometry(0.14, 0.28, 3), ['#e8503a', '#f8c840', '#48a8c8', '#80c860'][k % 4]), [p[0], p[1] - 0.14, p[2]], [Math.PI, k, 0])); }
  }

  // ねこ（隠し）。玉が近づくと伸びをする
  const cat = new THREE.Group(), tail = new THREE.Group(), head = new THREE.Group();
  cat.add(joined([orb(0.3, [0, 0.19, 0], '#e89040', [1.4, 0.75, 1], 14, 10), orb(0.1, [0.25, 0.08, 0.2], '#fff0d8', [1.3, 0.6, 1])], M.paint(), true));
  head.add(joined([orb(0.17, [0, 0, 0], '#e89040', undefined, 14, 10), ...[-1, 1].map((k) => put(tint(new THREE.ConeGeometry(0.06, 0.13, 5), '#e89040'), [-0.02, 0.17, k * 0.09], [k * 0.25, 0, 0])), block(0.02, 0.015, 0.07, [0.165, 0.03, 0.06], '#301810'), block(0.02, 0.015, 0.07, [0.165, 0.03, -0.06], '#301810')], M.paint()));
  head.position.set(0.38, 0.2, 0); tail.add(joined([tube([[0, 0, 0], [-0.3, 0.02, 0.15], [-0.2, 0.04, 0.4]], 0.06, '#c87030', 12, 6)], M.paint())); tail.position.set(-0.36, 0.1, 0);
  cat.add(head, tail);
  const cp = at(r0, 262, 2.1, 0.01); cat.position.set(...cp); cat.rotation.y = -0.7; out.push(cat);
  const zz = halo('#cfe0ff', 0.6, 0.14); out.push(zz);
  kit.anim.push((t) => { const awake = near(cp, 2.6); cat.scale.set(awake ? 1.15 : 1, awake ? 1.25 : 1 + Math.sin(t * 2) * 0.03, 1); head.position.y += ((awake ? 0.45 : 0.2) - head.position.y) * 0.1; tail.rotation.y = Math.sin(t * (awake ? 6 : 1.2)) * 0.4; zz.visible = !awake; const u = (t * 0.4) % 1; zz.position.set(cp[0] + 0.3 + u * 0.3, cp[1] + 0.6 + u * 0.8, cp[2]); });

  // 手紙の瓶（隠し）
  const jar = new THREE.Group(), cork = new THREE.Mesh(pole(0.09, 0.08, 0.14, [0, 0, 0], '#c89458'), M.paint());
  jar.add(joined([pole(0.2, 0.2, 0.55, [0, 0, 0], '#70d8b8', 12), pole(0.08, 0.19, 0.18, [0, 0.36, 0], '#70d8b8', 12), pole(0.06, 0.06, 0.4, [0, 0, 0.14], '#f8f0d0', 8)], once('jar', () => phys({ vertexColors: true, transparent: true, opacity: 0.7, roughness: 0.05, clearcoat: 1, emissive: '#104838' }))), cork);
  cork.position.y = 0.5; jar.position.set(33.6, SEA + 0.15, -9); out.push(jar);
  const spark = [0, 1, 2, 3, 4].map(() => { const s = halo('#ffe890', 0.9, 0.25); out.push(s); return s; });
  kit.anim.push((t) => { const open = near([31, 0, -9], 4); jar.rotation.set(Math.sin(t * 1.3) * 0.2, t * 0.3, 0.9 + Math.sin(t) * 0.15); jar.position.y = SEA + 0.18 + Math.sin(t * 1.8) * 0.06; cork.position.y += ((open ? 1.4 : 0.5) - cork.position.y) * 0.06; spark.forEach((s, i) => { s.visible = open; const u = (t * 0.7 + i / 5) % 1; s.position.set(33.6 + Math.sin(i * 2.4) * u, SEA + 0.6 + u * 1.6, -9 + Math.cos(i * 2.4) * u); }); });

  // 霧の海のくじら
  const whale = new THREE.Group();
  whale.add(joined([pole(0.3, 0.7, 2.4, [0, 0.2, 0], '#2c4868', 12), ...[-1, 1].map((k) => orb(0.7, [k * 0.75, 1.55, 0], '#2c4868', [1.25, 0.45, 0.22], 14, 10)), orb(0.3, [0, 1.4, 0], '#2c4868', [1, 0.9, 0.7])], M.paint()));
  whale.position.set(15, -4, -21); whale.rotation.y = 0.8; out.push(whale);
  const spray = [0, 1, 2, 3, 4, 5, 6].map(() => { const s = halo('#dff0ff', 0.55, 0.45); out.push(s); return s; });
  let up = 0;
  kit.anim.push((t) => { const want = state.ball.z < -23 && state.ball.x > 4 && state.ball.x < 22 ? 1 : 0; up += (want - up) * 0.03; whale.position.y = -3.6 + up * 3.4 + Math.sin(t * 1.2) * 0.1; whale.rotation.z = Math.sin(t * 2.2) * 0.14 * up; spray.forEach((s, i) => { s.visible = up > 0.2; const u = (t * 0.8 + i / 7) % 1; s.position.set(18.5 + Math.sin(i * 1.7) * u * 1.2, SEA + u * (3.6 - u * 2.4) * up, -20 + Math.cos(i * 1.7) * u * 1.2); }); });

  // 霧
  // 明るい光の上では、玉の下に影を敷く
  const ballShade = fx(new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), shader(UV, 'varying vec2 q;void main(){float r=length(q-.5)*2.;gl_FragColor=vec4(.05,.02,.12,.95*smoothstep(1.,.35,r));}')));
  ballShade.renderOrder = 12; out.push(ballShade);
  kit.anim.push(() => { const b = state.ball, beam = b.z < -18 && b.z > -34 && b.x < 30 && b.y < 12.5 && b.y > 0, top = Math.hypot(b.x - LENS.x, b.z - LENS.z) < 6.5 && b.y > 11.5; ballShade.visible = beam || top; ballShade.position.set(b.x, b.y - (top ? 0.14 : 0.23), b.z); });
  const mist = [];
  for (let i = 0; i < 16; i++) { const o = pool(i % 3 ? '#8aa8c8' : '#b8a8d0', 0.22, 9 + R() * 6, 5 + R() * 4, [6 + R() * 34, SEA + 0.25 + R() * 0.7, -30 + R() * 24]); mist.push([o, o.position.x]); out.push(o); }
  for (let i = 0; i < 12; i++) { const o = pool(i % 2 ? '#a8c0e0' : '#c8bce0', 0.3, 7 + R() * 5, 2.5 + R() * 2, [i % 3 ? 24 + R() * 5 : 34 + R() * 6, SEA + 0.4 + R() * 0.9, -26 + i * 2.1 + R()]); mist.push([o, o.position.x]); out.push(o); }
  kit.anim.push((t) => { const b = state.ball, on = b.z < -16 && b.y < 12.6; mist.forEach(([o, x], i) => { o.visible = on; o.position.x = x + Math.sin(t * 0.12 + i) * 2.5; }); });

  // 行く手の黒い岩礁
  for (const [x, z, r] of [[26.6, -20, 1.0], [35, -16.5, 1.3], [27.4, -12, 0.7], [36.5, -23.5, 1.1], [33.8, -29, 0.9], [23.5, -31, 1.3], [24, -23, 0.6], [34.8, -10, 0.6]]) {
    for (let i = 0; i < 4; i++) { const a = R() * TAU, d = i ? r * 0.9 : 0; rocks.push(tint(put(new THREE.ConeGeometry(r * (i ? 0.4 : 0.6), r * (i ? 1.2 : 2.4) * (0.7 + R() * 0.5), 5), [x + Math.cos(a) * d, SEA + r * (i ? 0.3 : 0.7), z + Math.sin(a) * d], [(R() - 0.5) * 0.5, R() * 3, (R() - 0.5) * 0.5]), '#141420')); }
    froth(x, z, r * 2.4);
  }
  // 光の筋の中の厚い霧
  const beam = sheets.find((s) => s.skin === 'beam');
  const puffTex = canvasTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.5, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
  const puffs = [];
  for (let i = 0; i < 90; i++) { const u = (i + R()) / 90, side = i % 3, p = beam.at(u, side === 0 ? -0.25 : side === 1 ? 1.25 : R()); puffs.push([p[0], p[1] + (side === 2 ? -0.9 - R() * 0.8 : -0.1 + R() * 0.7), p[2], 1.6 + R() * 1.6]); }
  const fog = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puffTex, color: '#ffd9a0', transparent: true, opacity: 0.17, depthWrite: false, blending: THREE.AdditiveBlending }), puffs.length));
  fog.frustumCulled = false; out.push(fog);
  kit.anim.push((t) => { puffs.forEach(([x, y, z, s], i) => { O.position.set(x + Math.sin(t * 0.5 + i) * 0.35, y + Math.sin(t * 0.7 + i * 2) * 0.12, z); O.quaternion.copy(FACING); O.scale.set(s * 1.3, s * 0.8, 1); O.updateMatrix(); fog.setMatrixAt(i, O.matrix); }); fog.instanceMatrix.needsUpdate = true; });
  // 振り返ると、灯台の影が空の明かりに立つ
  const flat = (c, extra) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, fog: false, ...extra });
  const shade = new THREE.Group();
  const cut = (pts, c, k) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const o = fx(new THREE.Mesh(new THREE.ShapeGeometry(s), flat(c))); o.renderOrder = -0.5 + k * 0.01; o.frustumCulled = false; shade.add(o); };
  const sky = fx(new THREE.Mesh(new THREE.PlaneGeometry(22, 22), flat('#5078b8', { map: puffTex, transparent: false, blending: THREE.AdditiveBlending }))); sky.position.set(0.5, 6, 0); sky.renderOrder = -0.6; shade.add(sky);
  cut([[-9, -1.5], [-6, 0.2], [-4, 0.5], [-2.4, 1.9], [-0.8, 2.2], [1.6, 2], [2.8, 0.8], [4.4, 1], [6, -0.2], [8, -1.5]], '#05081a', 1);
  cut([[-1.35, 2], [-0.8, 8.4], [-1.25, 8.4], [-1.25, 8.8], [-0.7, 8.8], [-0.7, 9.9], [0, 10.8], [0.7, 9.9], [0.7, 8.8], [1.25, 8.8], [1.25, 8.4], [0.8, 8.4], [1.35, 2]], '#05081a', 2);
  cut([[1.6, 2], [1.6, 3.3], [2.4, 4], [3.2, 3.3], [3.2, 1.4]], '#05081a', 3);
  cut([[-0.5, 9], [0.5, 9], [0.5, 9.75], [-0.5, 9.75]], '#ffe6a0', 4);
  cut([[2.1, 2.5], [2.6, 2.5], [2.6, 3], [2.1, 3]], '#ffb860', 4);
  const lamp = halo('#ffe6a8', 0.8, 2.6, [0, 9.4, 0]); lamp.quaternion.identity(); lamp.material = lamp.material.clone(); lamp.material.depthTest = false; lamp.material.uniforms.t = clock; shade.add(lamp);
  shade.quaternion.copy(FACING); shade.visible = false; out.push(shade);
  const RIGHT = V3([1, 0, -1]).normalize(), UP = V3([-0.403, 0.822, -0.403]), BACK = V3([1, 0.98, 1]).normalize();
  kit.anim.push(() => { const b = state.ball; shade.visible = b.z < -21 && b.x > 3 && b.y < 11.5 && b.y > 0; shade.position.copy(b).add(state.off).addScaledVector(RIGHT, -10.5).addScaledVector(UP, -1.5).addScaledVector(BACK, -14); });

  // 空を飛ぶかもめ
  const flock = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), wings = [-1, 1].map((k) => { const w = new THREE.Group(); w.add(joined([block(0.18, 0.02, 0.5, [0, 0, k * 0.27], '#f4f4f0'), block(0.1, 0.022, 0.14, [-0.03, 0, k * 0.56], '#303844')], M.paint())); g.add(w); return [w, k]; });
    g.add(joined([orb(0.1, [0, 0, 0], '#f8f8f4', [2, 0.8, 0.8], 8, 6)], M.paint())); out.push(g); flock.push({ g, wings, i });
  }
  kit.anim.push((t) => flock.forEach(({ g, wings, i }) => { const a = t * (0.35 + i * 0.03) + i * 1.3, r = 3.5 + i * 0.7; const dawn = state.ball.z > 2 && state.ball.x > 25; g.position.set((dawn ? 31 : 22) + Math.cos(a) * r, 3.4 + i * 0.25 + Math.sin(t + i) * 0.3, (dawn ? 8 : 19) + Math.sin(a) * r); g.rotation.y = -a - Math.PI / 2; for (const [w, k] of wings) w.rotation.x = -k * Math.sin(t * 7 + i) * 0.55; }));

  // 風にそよぐ草と花
  const blades = [];
  const spot = (x, y, z) => blades.push([x, y, z, R()]);
  for (let i = 0; i < 260; i++) { const u = R(), v = R() < 0.5 ? -0.12 - R() * 0.12 : 1.12 + R() * 0.12, p = cape.at(u, clamp(v)), m2 = cape.at(u, 0.5); const k = 1.12 + R() * 0.2; spot(m2[0] + (p[0] - m2[0]) * k, p[1] - 0.15, m2[2] + (p[2] - m2[2]) * k); }
  for (let i = 0; i < 220; i++) { const x = 8 + R() * 6, z = -7 + R() * 6; if (x > 8.5 && x < 13.5 && R() < 0.8) continue; spot(x, 7.5, z); }
  const tuft = mergeGeometries([0, 1, 2].map((i) => tint(put(new THREE.ConeGeometry(0.025, 0.34, 3), [(i - 1) * 0.06, 0.17, (i % 2) * 0.05], [0, 0, (i - 1) * -0.35]), '#ffffff')));
  const grass = new THREE.InstancedMesh(tuft, once('tuft', () => phys({ roughness: 0.8, vertexColors: true })), blades.length), col = new THREE.Color();
  blades.forEach(([x, y, z, k], i) => { grass.setMatrixAt(i, place([x, y, z], [0, k * 6, 0], 0.8 + k * 0.8)); grass.setColorAt(i, col.set(k > 0.9 ? '#e8d070' : k > 0.5 ? '#6a9a48' : '#86ac52')); });
  grass.frustumCulled = false; out.push(grass);
  let phase = 0;
  kit.anim.push((t) => { if (++phase % 2) return; blades.forEach(([x, y, z, k], i) => grass.setMatrixAt(i, place([x, y, z], [Math.sin(t * 2 + x * 0.8 + z) * 0.18, k * 6, Math.sin(t * 1.6 + z) * 0.14], 0.8 + k * 0.8))); grass.instanceMatrix.needsUpdate = true; });

  out.push(joined(paint, M.paint()), joined(wood, M.wood()), joined(metal, M.metal()), joined(glow, M.glow()), joined(rocks, M.rock()), joined(tower, once('tower', () => phys({ roughness: 0.55, vertexColors: true, side: THREE.DoubleSide, clearcoat: 0.3 }))));
  for (const [list, m] of [[foam, foamMat('disc', 'smoothstep(.5,.66,length(q-.5)*2.)*smoothstep(.9,.68,length(q-.5)*2.)')], [surf, foamMat('band', 'smoothstep(1.,.45,abs(q.y-.5)*2.)*smoothstep(0.,.08,q.x)*smoothstep(1.,.92,q.x)')]]) { const o = fx(new THREE.Mesh(mergeGeometries(list), m)); o.renderOrder = 1; out.push(o); }
}

// ───── 空と光。玉のいる場所で、夕方から朝まで
function mood() {
  const look = (top, low, sun, sunI, fill, hz, far, bloom, n, deep, lit, glint) => ({ top: lin(top), low: lin(low), sun: lin(sun), sunI, fill, haze: lin(hz), far, bloom, n, deep: lin(deep), lit: lin(lit), glint: lin(glint) });
  let L, cur, lift = 0, low = 0, wideAhead = 0;
  return (t, w, env) => {
    clock.value = t; state.ball.copy(w.ball);
    L ||= {
      eve: look('#34488e', '#ff9860', '#ffb078', 2.5, 0.6, '#7a5a78', 56, 0.42, 0.1, '#1a2a60', '#3e5890', '#ffa858'),
      dusk: look('#232c68', '#d86a68', '#ffc090', 2.7, 0.95, '#54406c', 52, 0.42, 0.4, '#0e2450', '#2a4a74', '#ff7a60'),
      night: look('#060c2a', '#1c3068', '#a8c0ff', 1.5, 0.66, '#101c44', 46, 0.55, 1, '#06122e', '#16345c', '#9cc0ff'),
      lens: look('#08103a', '#30468a', '#d8e0ff', 1.3, 0.62, '#18245a', 52, 0.62, 1, '#06122e', '#1a3c68', '#a8d0ff'),
      mist: look('#050c22', '#2c486c', '#9ab4e8', 0.75, 0.42, '#14243e', 38, 0.6, 0.9, '#030b1a', '#0e2a44', '#88b0e0'),
      dawn: look('#6a70b8', '#ffb098', '#ffc090', 2.6, 0.7, '#d89098', 62, 0.45, 0, '#2c3862', '#8a6c8c', '#ffc878'),
    };
    const b = w.ball;
    const onLens = Math.hypot(b.x - LENS.x, b.z - LENS.z) < 6.5 && b.y > 11.5;
    const pier = b.z > 2 && b.y < 2;
    let zone = onLens ? 'lens' : pier ? (b.x > 25 && b.z < 13 ? 'dawn' : 'eve') : b.z < -18 && b.y < 12.5 ? 'mist' : b.x < 7.5 && b.y > 7.2 ? 'night' : b.y < 2 ? 'eve' : 'dusk';
    let T = L[zone];
    // 舟で帰る間に夜が明ける
    if (b.x > 27 && b.y < 2 && b.z <= 2 && b.z > -20) { const k = ease(-16, 1, b.z); T = {}; for (const n of Object.keys(L.mist)) T[n] = L.mist[n].isColor ? L.mist[n].clone().lerp(L.dawn[n], k) : L.mist[n] + (L.dawn[n] - L.mist[n]) * k; }
    const k = cur ? 1 - Math.exp(-env.dt * 1.6) : 1;
    cur ||= Object.fromEntries(Object.entries(T).map(([n, v]) => [n, v.isColor ? v.clone() : v]));
    for (const n of Object.keys(cur)) if (cur[n].isColor) cur[n].lerp(T[n], k); else cur[n] += (T[n] - cur[n]) * k;
    night.value = cur.n;
    sea.deep.value.copy(cur.deep); sea.lit.value.copy(cur.lit); sea.glint.value.copy(cur.glint);
    if (state.dome) { const u = state.dome.material.uniforms; u.top.value.copy(cur.top); u.low.value.copy(cur.low); state.dome.position.copy(b); }
    env.sun.color.copy(cur.sun); env.sun.intensity = cur.sunI;
    env.fill.intensity = cur.fill; env.fill.color.copy(cur.low); env.fill.groundColor.copy(cur.deep);
    env.rim.color.copy(cur.low);
    env.haze.color.copy(cur.haze); env.haze.near = 16; env.haze.far = cur.far;
    if (env.bloom) env.bloom.strength = cur.bloom;
    const wide = zone === 'lens' ? -6 : zone === 'night' ? -3 : zone === 'mist' ? 3 : b.y < 2 && b.z <= 2 && b.z > -20 && b.x > 27 ? 5 : zone === 'dawn' ? 2 : 0;
    lift += (wide - lift) * Math.min(1, env.dt * 1.6);
    env.camera.fov = 30 + lift;
    // 朝の港は低く寄り、光の筋では行く手を広く見せる
    const boat = b.x > 27 && b.y < 2 && b.z < 14 && b.z > -20, ahead = zone === 'mist' && b.y > 0 && b.z < -21;
    low += ((boat ? ease(-13, 3, b.z) : 0) - low) * Math.min(1, env.dt * 1.8);
    wideAhead += ((ahead ? 1 : 0) - wideAhead) * Math.min(1, env.dt * 1.2);
    state.off.set(2.6 * wideAhead, 3.0 * low - 1.2 * wideAhead, 1.2 * wideAhead);
    env.camera.fov += -7 * low + 6 * wideAhead;
    // 入口の眺め（遠くまで描くカメラ）は動かさない
    if (env.camera.far < 250) { env.camera.position.set(1, 0.98 - 0.52 * low, 1).setLength(env.camera.far - 110).add(state.off); env.camera.lookAt(state.off); }
    env.camera.updateProjectionMatrix();
  };
}

const domeMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: lin('#34488e') }, low: { value: lin('#ff9860') }, t: clock, night },
  vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 top,low;uniform float t,night;varying vec3 p;
float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.23,37.7)))*43758.54);}
void main(){vec3 d=normalize(p);vec3 c=mix(low,top,smoothstep(-.75,-.1,d.y));
vec3 q=d*90.,i=floor(q);float s=step(.985,h(i))*smoothstep(.45,.1,length(fract(q)-.5));c+=vec3(.9,.93,1.)*s*night*(.6+.4*sin(t*3.+h(i)*40.));
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
});

export default {
  ground: SEA,
  dust: [0.25, 0.05, '#ffe8b0'],
  floor: { main: ['#ffffff', '#ffffff'], table: ['#ffffff', '#ececec'], lawn: ['#ffffff', '#f0f0f0'], parlor: ['#ffffff', '#f4f4f4'], fair: ['#ffffff', '#eeeeee'], ice: ['#ffffff', '#ffffff'] },
  trim: null, skirt: (w) => (w.cell.mat === 'lawn' ? 0.9 : 0.34), thick: 0.28,
  mat: (k) => k === 'table' ? floorPhys('table', { tex: 'wetwood', color: '#9a7456', rough: 0.3, coat: 0.8 })
    : k === 'lawn' ? floorPhys('lawn', { tex: 'grass', color: '#90dc78', rough: 0.9, bump: 2 })
    : k === 'parlor' ? floorPhys('parlor', { tex: 'rug', color: '#d09a64', rough: 0.45, coat: 0.3 })
    : k === 'stair' ? floorPhys('stair', { tex: 'drywood', color: '#a8603a', rough: 0.45, coat: 0.3 })
    : k === 'fair' ? floorPhys('fair', { tex: 'drywood', color: '#e8c498', rough: 0.55 })
    : floorPhys(k, { tex: 'drywood', color: '#c8a880' }),
  side: (k) => once('side-' + k, () => phys({ map: TEX[k === 'lawn' ? 'stone' : 'drywood'](), color: k === 'lawn' ? '#8a7866' : k === 'parlor' ? '#7a4a34' : '#5a3c2a', roughness: 0.8, side: THREE.DoubleSide })),
  sheet(s, kit) {
    const k = s.skin || s.mat;
    if (k === 'beam') { const g = sheetMesh(s, beamMat(), once('beamUnder', () => new THREE.MeshBasicMaterial({ visible: false })), kit.anim, 0.12); g.traverse((o) => { if (o.isMesh) { o.userData.fx = true; o.castShadow = o.receiveShadow = false; } }); return g; }
    return null;
  },
  rails,
  mover(m, kit) { const f = MOVER[m.skin]; return f ? f(m, kit) : null; },
  goal(G) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, list = [];
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; list.push(orb(0.09, [Math.cos(a) * 1.3, 0.05, Math.sin(a) * 1.3], i % 2 ? '#ffd060' : '#ff8a70', [1, 0.6, 1], 8, 6)); }
    g.add(joined(list, M.glow()), pool('#ffe0a0', 0.55, 3.6, 3.6, [0, 0.04, 0]));
    g.position.set(x, G.h, z); return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), lamps = [], list = [];
    for (const [x, z] of [[c.x + 0.12, c.z + 0.12], [c.x + c.w - 0.12, c.z + c.d - 0.12]]) {
      list.push(pole(0.035, 0.06, 0.5, [x, c.h + 0.25, z], '#c89848', 6), pole(0.02, 0.14, 0.1, [x, c.h + 0.76, z], '#c89848', 8));
      const m = new THREE.MeshBasicMaterial({ color: '#50402c' }), bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), m); bulb.position.set(x, c.h + 0.6, z); g.add(bulb);
      const glow = halo('#ffc050', 0.85, 0.65, [x, c.h + 0.6, z]); g.add(glow); lamps.push([m, glow]);
    }
    g.add(joined(list, M.metal()));
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; for (const [m, glow] of lamps) { m.color.set(on ? '#ffd478' : '#50402c').multiplyScalar(on ? 2.4 : 1); glow.visible = on; } });
    return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#34488e'); q.addColorStop(0.6, '#e88a60'); q.addColorStop(1, '#1a2440'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    state.goal = null; const out = [];
    const dome = fx(new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), domeMat())); dome.renderOrder = -10; dome.frustumCulled = false; state.dome = dome; out.push(dome);
    scenery(kit, out);
    for (const o of out) { if (!o.userData.fx) o.traverse((q) => { q.castShadow = false; }); kit.group.add(o); }
  },
  mood: mood(),
  react(e) { if (e.type === 'goal') state.goal = clock.value; return false; },
};
