// 船の階段の見た目。港の朝 → 水門 → 密林の湖 → 切り通し → スコール → 下りの水門 → 夕日の海。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h);
const SEA = 1.5, LAKEW = 9.9, WEST = 2.0;
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const R = rng(1914), rr = (a, b) => a + R() * (b - a), pickc = (l) => l[Math.floor(R() * l.length)];

/* ---- 色を頂点に焼いて1つの形にまとめる ---- */
const D = new THREE.Object3D();
function piece(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
  for (let i = 0; i < n; i++) k.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
const prim = (k, f) => once('p' + k, f);
const BOX = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top = 1) => prim('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const CONE = (n) => prim('cone' + n, () => new THREE.ConeGeometry(1, 1, n));
const BALL = (d = 1) => prim('ball' + d, () => new THREE.IcosahedronGeometry(1, d));
const OCT = () => prim('oct', () => new THREE.OctahedronGeometry(1));
const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, flatShading: true, ...o });
const M0 = () => once('m0', () => kiji.on(mat(), 'plaster', { scale: 0.8, tone: 0.12, bump: 0.2, wear: 0, dirt: '#8a7a60' }));
const M2 = () => once('m2', () => mat({ side: THREE.DoubleSide }));
const GLOW = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true }));

/* ---- 材質ごとに分けてまとめる。質の違いはつやと地模様で出す ---- */
const KINDS = {
  '': M0,
  iron: () => kiji.on(mat({ roughness: 0.55, metalness: 0.2 }), 'stone', { scale: 1.3, tone: 0.16, bump: 0.25, wear: 0 }),
  stone: () => kiji.on(mat({ roughness: 0.9 }), 'stone', { scale: 0.75, tone: 0.34, bump: 0.6, wear: 0 }),
  wet: () => kiji.on(mat({ roughness: 0.2, metalness: 0.08 }), 'stone', { scale: 0.75, tone: 0.4, rough: 0.5, bump: 0.5, wear: 0 }),
  wood: () => kiji.on(mat({ roughness: 0.52 }), 'wood', { scale: 0.9, tone: 0.3, bump: 0.4, wear: 0 }),
  metal: () => kiji.on(mat({ roughness: 0.34, metalness: 0.7, flatShading: false }), 'brass', { scale: 0.9, tone: 0.35, wear: 0 }),
  rust: () => kiji.on(mat({ roughness: 0.55, metalness: 0.45 }), 'brass', { scale: 0.55, tone: 0.8, rough: 0.9, wear: 0, dirt: '#7a3a18' }),
  cloth: () => kiji.on(mat({ roughness: 0.95 }), 'cloth', { scale: 1.4, tone: 0.2, wear: 0 }),
  leaf: () => mat({ roughness: 0.6, side: THREE.DoubleSide, flatShading: false }),
  soft: () => mat({ roughness: 0.55, flatShading: false }),
  turf: () => kiji.on(mat({ roughness: 0.93, flatShading: false }), 'velvet', { scale: 0.75, tone: 0.62, bump: 0.9, wear: 0, dirt: '#2a2a14' }),
  card: () => {
    const m = mat({ roughness: 0.68, side: THREE.DoubleSide, flatShading: false, map: leafTex(), alphaTest: 0.42 });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
    return m;
  },
};
const KM = (k) => once('km' + k, KINDS[k]);
// 色から材質を決める
const BY_COLOR = {};
for (const [k, l] of Object.entries({
  wood: '#8a5c34 #6a4a32 #5a3e2a #b8834c #9a5c36 #6a4630 #5c3c2a #c89a62 #a8713e #4a3428 #7a5a3a #8a6a45 #6a4228 #5c3822 #6a3a24',
  stone: '#8c8078 #b0a498 #d8ccb4 #8e8078 #9c8f86 #b9a58a #a8927a #5a5058 #e8dcc4 #8a8078 #b8a684 #b8aca0 #c8bcb0 #aa9d92',
  wet: '#4c6660 #5e7266 #44585a #566a5a #4c5c54 #34423e #2c3a38 #344440 #283432',
  rust: '#4a5a62', metal: '#2a343c #6a7a82 #2a2a34 #c9a13c #3a3038 #59646e #9aa4ac #8a8a92 #1a1a22',
})) for (const c of l.split(' ')) BY_COLOR[c] = k;

// 面取りした箱。角に光の線が入る
function bevelBox(w, h, d, b) {
  const H = [w / 2, h / 2, d / 2], pos = [];
  const P = (sx, sy, sz, ax) => { const s = [sx, sy, sz]; return [0, 1, 2].map((i) => s[i] * (i === ax ? H[i] : H[i] - b)); };
  const tri = (a, c, e) => {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    const n = (u[1] * v[2] - u[2] * v[1]) * (a[0] + c[0] + e[0]) + (u[2] * v[0] - u[0] * v[2]) * (a[1] + c[1] + e[1]) + (u[0] * v[1] - u[1] * v[0]) * (a[2] + c[2] + e[2]);
    if (n < 0) pos.push(...a, ...e, ...c); else pos.push(...a, ...c, ...e);
  };
  const quad = (a, c, e, f) => { tri(a, c, e); tri(a, e, f); };
  const S = [-1, 1];
  for (let ax = 0; ax < 3; ax++) for (const s of S) { const u = (ax + 1) % 3, v = (ax + 2) % 3, q = (i, j) => { const c = [0, 0, 0]; c[ax] = s; c[u] = i; c[v] = j; return P(...c, ax); }; quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)); }
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const i of S) for (const j of S) { const q = (t, side) => { const c = [0, 0, 0]; c[ax] = t; c[u] = i; c[v] = j; return P(...c, side); }; quad(q(-1, u), q(1, u), q(1, v), q(-1, v)); } }
  for (const x of S) for (const y of S) for (const z of S) tri(P(x, y, z, 0), P(x, y, z, 1), P(x, y, z, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

class Bag {
  constructor() { this.k = {}; this.kind = ''; }
  use(k = '') { this.kind = k; return this; }
  push(g, color) { const k = this.kind || BY_COLOR[color] || ''; (this.k[k] || (this.k[k] = [])).push(g); return this; }
  add(geo, color, ...a) { return this.push(piece(geo, color, ...a), color); }
  box(c, x, y, z, w, h, d, rx, ry, rz) {
    const lo = Math.min(w, h, d), hi = Math.max(w, h, d);
    if (lo < 0.14 || hi > 9) return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d);
    const g = bevelBox(w, h, d, Math.min(0.06, lo * 0.22));
    this.push(piece(g, c, x, y, z, rx, ry, rz), c); g.dispose(); return this;
  }
  cyl(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  taper(c, x, y, z, r, h, top, n = 8, rx, ry, rz) { return this.add(CYL(n, top), c, x, y, z, rx, ry, rz, r, h, r); }
  cone(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CONE(n), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, ry = 0, d = 1) { return this.add(BALL(d === 1 && Math.max(r, sy, sz) < 0.11 ? 0 : d), c, x, y, z, 0, ry, 0, r, sy, sz); }
  gem(c, x, y, z, r) { return this.add(OCT(), c, x, y, z, 0, 0, 0, r, r, r); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  roof(c, x, y, z, w, d, h) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2);
    this.push(piece(g, c, x, y, z), c); g.dispose(); return this;
  }
  mesh(m, shadow = true) {
    const make = (list, mm, cast) => { const o = new THREE.Mesh(mergeGeometries(list), mm); o.castShadow = cast; o.receiveShadow = shadow; return o; };
    if (m) return make(Object.values(this.k).flat(), m, shadow);
    // 大きい束は場所ごとに分けて、画面の外を描かない
    const out = Object.entries(this.k).flatMap(([k, l]) => {
      const cells = {}, big = l.reduce((n, g) => n + g.attributes.position.count, 0) > 18000;
      for (const g of l) { g.computeBoundingBox(); const p = g.attributes.position, bb = g.boundingBox, small = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) < 0.5, c = (small ? 's' : '') + (big ? Math.floor(p.getX(0) / 26) + ',' + Math.floor(p.getZ(0) / 22) : 0); (cells[c] || (cells[c] = [])).push(g); }
      return Object.entries(cells).map(([n, c]) => make(c, KM(k), shadow && k !== 'leaf' && k !== 'card' && k !== 'turf' && n[0] !== 's'));
    });
    if (out.length === 1) return out[0];
    const g = new THREE.Group(); if (out.length) g.add(...out); return g;
  }
}

/* ---- 置き物の下の接地影 ---- */
let FEET = null;
const foot = (x, y, z, r) => { if (FEET) FEET.push([x, y, z, r]); };
function radial(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), h = size / 2, q = g.createRadialGradient(h, h, 0, h, h, h);
  for (const [a, col] of stops) q.addColorStop(a, col);
  g.fillStyle = q; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function feet(kit) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(20,10,30,.6)'], [0.5, 'rgba(20,10,30,.4)'], [1, 'rgba(20,10,30,0)']]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), FEET.length);
  FEET.forEach(([x, y, z, r], i) => { D.position.set(x + r * 0.2, y + 0.012, z + r * 0.15); D.rotation.set(0, 0, 0); D.scale.set(r, 1, r); D.updateMatrix(); m.setMatrixAt(i, D.matrix); });
  m.userData.fx = true; kit.group.add(m); FEET = null;
}

/* ---- 水。岸の近くは浅い色と泡、沖は深い色。さざ波が空と日を映す ---- */
const W = { uT: { value: 0 }, uSky: { value: C('#ffd0a0') }, uDeep: { value: C('#17607a') }, uLit: { value: C('#48a8b0') }, uSun: { value: C('#ffdcae') }, uDusk: { value: 0 }, uRain: { value: 0 }, uShip: { value: new THREE.Vector3(0, 0, 0) }, uInv: { value: new THREE.Matrix4() } };
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
// 水底にゆれる光の網。胞の境目が明るい
float net(vec2 p,float t){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=.5+.42*sin(t+6.2831*h2(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return pow(1.-smoothstep(0.,.22,b-a),2.);}`;
const SHORE = [], SHEETS = [];
const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
function waterMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...W, uA: { value: o.alpha ?? 1 }, uFoam: { value: o.foam ?? 0 }, uCalm: { value: o.calm ?? 0 }, uMap: { value: once('noshore', blank) }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) } },
    transparent: (o.alpha ?? 1) < 1, depthWrite: (o.alpha ?? 1) === 1, side: o.side ?? THREE.FrontSide,
    vertexShader: 'varying vec3 vW,vE;uniform float uT,uCalm;uniform mat4 uInv;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 s=(uInv*w).xyz;float wave=0.;if(normal.y>.5||abs(normal.z)<.5&&abs(normal.x)<.5){wave=(sin(s.x*1.1+uT*1.3)*.04+sin(s.z*1.7-uT)*.03)*(1.-uCalm*.6);}w.y+=wave;s.y+=wave;vW=s;vE=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uA,uFoam,uCalm,uDusk,uRain;uniform vec3 uSky,uDeep,uLit,uSun,uShip;uniform sampler2D uMap;uniform vec4 uRect;varying vec3 vW,vE;
${NOISE}
float H(vec2 p){vec2 r=vec2(p.x+p.y,(p.x-p.y)*1.9)*.7071;return n(r*.75+vec2(uT*.3,uT*.18))*.62+n(r*1.7+vec2(-uT*.45,uT*.35))*.3+n(p*3.1+uT*.6)*.035;}
void main(){
  vec3 nr=normalize(cross(dFdx(vW),dFdy(vW)));
  vec2 q=vW.xz;vec2 shore=texture2D(uMap,(q-uRect.xy)/uRect.zw).rg;
  float H0=H(q),amp=mix(.12,.08,uCalm);
  vec2 gr=vec2(H(q+vec2(.12,0.))-H0,H(q+vec2(0.,.12))-H0)/.12*amp;
  // 雨の輪
  if(uRain>0.&&q.x<-40.&&q.y<19.){for(int k=0;k<2;k++){vec2 p=q*1.15+float(k)*.37,i=floor(p),f=fract(p)-.5-(h2(i)-.5)*.5;float ph=fract(uT*1.1+h(i+float(k)*7.)),d=length(f),ring=sin((d-ph*.45)*55.)*smoothstep(.07,0.,abs(d-ph*.45))*(1.-ph);gr+=f/(d+.001)*ring*.8*uRain;}}
  vec3 N=normalize(vec3(-gr.x,1.,-gr.y)),V=normalize(vE),R=reflect(-V,N);
  float shallow=smoothstep(.02,.55,shore.g);
  vec3 c=mix(uDeep*.9,uLit,clamp(shallow*.9+(n(q*.11+uT*.02)-.5)*.6+.1,0.,1.));
  c*=.86+.28*n(vec2((q.x+q.y)*.16+uT*.07,(q.x-q.y)*.42-uT*.12));
  float fr=pow(1.-max(dot(N,V),0.),3.);
  c=mix(c,uSky*(.75+.35*R.y),clamp(fr*.75,0.,.34)*(1.-uDusk*.3));
  c*=1.+dot(N.xz,vec2(-.5,.45))*.3;
  vec3 L=normalize(vec3(-.55,.62,-.56));
  float sunny=smoothstep(.54,.8,n(q*.12+vec2(uT*.02,3.)));
  c+=uSun*pow(max(dot(R,L),0.),220.)*.1*sunny;
  // 空の映り込みと、岸の緑の映り込み
  c=mix(c,uSky,smoothstep(.46,.86,n(q*.085+gr*.35+vec2(5.,uT*.015)))*.1*(1.-uDusk*.5));
  { float bk=texture2D(uMap,(q+vec2(-1.3,-1.3)+gr*5.-uRect.xy)/uRect.zw).g; c=mix(c,uDeep*vec3(.45,.8,.5),smoothstep(.15,.75,bk)*(1.-shore.r)*.55*(1.-uCalm*.5)); }
  c+=uSun*smoothstep(.82,.95,n(q*4.2+uT*vec2(.5,.3)))*smoothstep(.66,.86,n(q*.4-uT*.1))*sunny*.35*(1.-uCalm);
  // 風の筋。ところどころで空を映して光る
  c=mix(c,uSky,smoothstep(.62,.8,n(vec2((q.x-q.y)*.5+uT*.25,(q.x+q.y)*2.1)))*smoothstep(.45,.75,n(q*.22))*.04*(1.-uCalm));
  // 夕日の光の道
  if(uDusk>0.&&q.y<-30.){float d=-(q.x+q.y)*.7071-76.,ac=(q.x-q.y-10.)*.7071,far=smoothstep(-9.,13.,d);
    float big=n(vec2(ac*.55+uT*.2+n(q*.3)*1.3,d*1.25-uT*.55)),fine=n(vec2(ac*1.9-uT*.35+n(q*.7),d*4.2-uT*1.1)),wv=mix(big*.75+fine*.25,fine,far);
    c*=1.+(wv-.5)*mix(.75,.22,far)*uDusk;
    float path=exp(-pow((ac+(wv-.5)*mix(2.4,.8,far))/mix(3.4,1.3,far),2.));
    c=mix(c,vec3(.72,.4,.46),smoothstep(2.,30.,d)*.8*uDusk);
    c+=vec3(1.,.6,.24)*path*(smoothstep(.5,.72,wv)*.85+.14)*uDusk+vec3(.95,.5,.42)*smoothstep(.66,.86,wv)*(1.-path)*(1.-far*.6)*.2*uDusk;c+=vec3(1.,.66,.34)*exp(-(ac*ac/11.+(d-15.)*(d-15.)/22.))*(.45+.55*smoothstep(.4,.7,wv))*.75*uDusk;}
  // 岸の泡。寄せては返す
  float e=shore.r;float lap=n(q*2.6+vec2(uT*.4,-uT*.3));
  float fe=e+(lap-.5)*.3+.03*sin(uT*1.4+n(q*.7)*6.);float foam=smoothstep(.22,.31,fe)*smoothstep(.45,.36,fe)*smoothstep(.4,.66,n(q*3.3+uT*.2))*.85;
  // 船のひき波
  if(uShip.z>0.){vec2 d=q-uShip.xy;float back=d.y;if(back>1.5&&back<12.){float wd=1.6+back*.24,edge=exp(-pow((abs(d.x)-wd)*2.6,2.)),mid=exp(-pow(d.x*1.1,2.))*smoothstep(7.,2.,back);foam+=(edge*.3+mid*.8)*smoothstep(.35,.75,n(q*3.4+vec2(0.,-uT*3.)))*(1.-back/12.)*uShip.z*1.6;}}
  foam+=uFoam*smoothstep(.5,.72,n(q*3.2+vec2(uT*1.3,-uT)));
  c=mix(c,vec3(.93,.97,1.)*(1.-uDusk*.12),clamp(foam*(1.-uCalm*.45),0.,.92));
  if(uCalm>0.){vec2 w=q*1.5+gr*.6+vec2(n(q*.8),n(q*.8+7.))*1.9+vec2(n(q*2.3+3.),n(q*2.3+11.))*.55;c+=vec3(.55,.95,.9)*net(w,uT*1.2)*.3*uCalm*smoothstep(.1,.8,shallow+n(q*.45)*.55-.2)*(.25+.95*n(q*.7+2.));}
  float a=uA;
  if(abs(nr.y)<.6){ // 断面。上ほど明るく、光の筋がゆれる
    vec2 s=vec2(vW.z+vW.x,vW.y);float up=smoothstep(-1.,3.,vW.y-floor(vW.y/6.)*6.);
    c=mix(uDeep*.65,uLit*1.05,up*.6+.1*n(s*vec2(.7,.5)+uT*.1));
    c+=uSky*.16*smoothstep(.55,.9,n(vec2(s.x*2.2+sin(s.y+uT)*.3,s.y*.35-uT*.2)));
    c+=vec3(.6,.95,.9)*net(s*1.3+vec2(n(s*.9),n(s*.9+5.))*1.7,uT*1.4)*.1*(.4+n(s*.6));
    c+=uFoam*.3*step(.72,n(vec2(s.x*5.,s.y*2.+uT*3.)));a=uA; }
  gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
}`,
  });
}
function sheetOfWater(x0, x1, z0, z1, y, o) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) / 1.4), Math.ceil((z1 - z0) / 1.4)); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, waterMat(o)); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.userData.fx = true; SHEETS.push({ m, x0, x1, z0, z1, y }); return m;
}
// 水面ごとに岸からの近さを焼く。r は波打ち際、g は浅瀬の広がり
const shoreDisc = (x, z, r, y0 = -99, y1 = 99) => SHORE.push((px, pz, y) => y > y0 && y < y1 && (px - x) ** 2 + (pz - z) ** 2 < r * r);
const shoreRect = (ax, bx, az, bz, y0 = -99, y1 = 99) => SHORE.push((px, pz, y) => y > y0 && y < y1 && px > ax && px < bx && pz > az && pz < bz);
function bakeShore() {
  for (const s of SHEETS) {
    const PX = 4, w = Math.ceil((s.x1 - s.x0) * PX), h = Math.ceil((s.z1 - s.z0) * PX), a = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = s.x0 + (i + 0.5) / PX, z = s.z0 + (j + 0.5) / PX; if (SHORE.some((f) => f(x, z, s.y))) a[j * w + i] = 1; }
    const blur = (src, r) => {
      const pass = (from, n, m, step, line) => { const out = new Float32Array(from.length); for (let j = 0; j < m; j++) { let sum = 0; const at = (i) => from[j * line + Math.min(n - 1, Math.max(0, i)) * step]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < n; i++) { out[j * line + i * step] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } } return out; };
      return pass(pass(src, w, h, 1, w), h, w, w, 1);
    };
    const near = blur(a, 2), far = blur(blur(a, 7), 5), data = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { data[i * 4] = near[i] * 255; data[i * 4 + 1] = Math.min(1, far[i] * 1.6) * 255; data[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(data, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    s.m.material.uniforms.uMap.value = t; s.m.material.uniforms.uRect.value.set(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0);
  }
}
// 水門の壁に映る、水面からの光の網
function caustic(z0, z1, x, y0, top) {
  const m = new THREE.ShaderMaterial({ uniforms: { uT: W.uT, uLv: { value: y0 }, uK: { value: 0 }, uTop: { value: top }, uInv: W.uInv }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vW;uniform mat4 uInv;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=(uInv*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uLv,uK,uTop;varying vec3 vW;
${NOISE}
void main(){float d=vW.y-uLv;if(d<0.||vW.y>uTop)discard;vec2 s=vec2(vW.z*1.6,vW.y*1.9);s+=vec2(n(s*.5+uT*.2),n(s*.5-uT*.15))*.9;
float c=net(s,uT*1.1)*.8+net(s*1.9+3.,uT*.8)*.35;float f=smoothstep(2.1,0.,d)*(.45+.55*smoothstep(.8,0.,d));
gl_FragColor=vec4(vec3(.55,1.,.92),(c*1.4+.07)*f*uK);
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, 6).rotateY(Math.PI / 2), m); o.position.set(x, y0 + 2, (z0 + z1) / 2); o.userData.fx = true; return o;
}

/* ---- 地形。高さの関数から斜面を作り、樹冠で覆う ---- */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const hash = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
const vn = (x, z) => { const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, k) * (1 - u) + hash(i + 1, k) * u) * (1 - v) + (hash(i, k + 1) * (1 - u) + hash(i + 1, k + 1) * u) * v; };
function solid(b, pos, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); b.push(g);
}
function land(b, x0, x1, z0, z1, hf, step = 0.9, shade = 1) {
  const nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step), pts = [];
  for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx + (i && i < nx ? (hash(i, k) - 0.5) * step * 0.6 : 0), z = z0 + (z1 - z0) * k / nz + (k && k < nz ? (hash(k, i + 7) - 0.5) * step * 0.6 : 0);
    const n = new THREE.Vector3(hf(x - 0.5, z) - hf(x + 0.5, z), 1, hf(x, z - 0.5) - hf(x, z + 0.5)).normalize();
    pts.push([x, hf(x, z), z, n]);
  }
  const pos = [], col = [], nrm = [], dark = C('#21462f'), mid = C('#406c3a'), lite = C('#6c843e'), rock = C('#7a5c44'), bare = C('#86684a'), wet = C('#38301e'), sand = C('#a0895c'), k = new THREE.Color();
  const tri = (...vs) => { for (const v of vs) { const q = vn(v[0] * 0.22, v[2] * 0.22) + (vn(v[0] * 1.3, v[2] * 1.3) - 0.5) * 0.7; if (q < 0.5) k.copy(dark).lerp(mid, Math.max(0, q * 2)); else k.copy(mid).lerp(lite, Math.min(1, q * 2 - 1)); k.lerp(rock, smooth(2.8, 1.6, v[1]) * 0.8);
    k.lerp(bare, smooth(0.64, 0.8, vn(v[0] * 0.5 + 11, v[2] * 0.5)) * 0.85);
    const lv = v[0] < 6 && v[1] > 8 ? LAKEW : v[1] < 3 ? SEA : -99;
    k.lerp(sand, smooth(lv + 0.62, lv + 0.36, v[1]) * 0.8); k.lerp(wet, smooth(lv + 0.34, lv + 0.14, v[1]) * 0.92);
    pos.push(v[0], v[1], v[2]); nrm.push(v[3].x, v[3].y, v[3].z); col.push(k.r * shade, k.g * shade, k.b * shade); } };
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const a = pts[k * (nx + 1) + i], c = pts[k * (nx + 1) + i + 1], d = pts[(k + 1) * (nx + 1) + i], e = pts[(k + 1) * (nx + 1) + i + 1]; tri(a, d, c); tri(c, d, e); }
  soil(b, pos, col, nrm);
  SHORE.push((x, z, y) => x > x0 && x < x1 && z > z0 && z < z1 && hf(x, z) > y - 0.05 && hf(x, z) < y + 8);
  // 短い草の毛並みと、波打ちぎわの小石
  for (let i = 0, n = (x1 - x0) * (z1 - z0) / 3.6; i < n; i++) {
    const x = x0 + hash(i, 1.3) * (x1 - x0), z = z0 + hash(i, 7.9) * (z1 - z0), y = hf(x, z), lv = x < 6 && y > 8 ? LAKEW : y < 3 ? SEA : -99;
    if (y < 1.7) continue;
    if (y > lv - 0.15 && y < lv + 0.4) { if (i % 2) b.use('stone').ball(['#a39884', '#7c7262', '#bcae92'][i % 3], x, y, z, 0.07 + hash(i, 2) * 0.16, 0.05 + hash(i, 4) * 0.07, 0.07 + hash(i, 6) * 0.14, i, 0).use(); }
    else if (vn(x * 0.5 + 11, z * 0.5) < 0.66) tuft(b, x, y - 0.04, z, 0.24 + hash(i, 5) * 0.22, ['#4c8a40', '#769c44', '#3a7040'][i % 3], 4);
  }
  // 斜面の下草
  for (let i = 0, n = (x1 - x0) * (z1 - z0) / 34; i < n; i++) { const x = x0 + hash(i, 3.1) * (x1 - x0), z = z0 + hash(i, 9.7) * (z1 - z0), y = hf(x, z); if (y > 2) tuft(b, x, y - 0.05, z, 0.5 + hash(i, 5) * 0.4, i % 3 ? '#4f8c42' : '#809e48', 7); }
}
function soil(b, pos, col, nrm) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const k = b.kind; b.use('turf').push(g).use(k);
}

/* ---- 葉。葉の束、ヤシの葉、草 ---- */
// 左半分は葉の房、右半分はヤシとシダの葉1枚
const leafTex = () => once('leaftex', () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), r = rng(31);
  const leaf = (x, y, a, L, w, v) => {
    const ex = Math.cos(a), ey = Math.sin(a), P = (t, s) => [x + ex * L * t - ey * w * s, y + ey * L * t + ex * w * s];
    const q = g.createLinearGradient(x, y, ...P(1, 0));
    const col = (k, b) => `rgb(${Math.min(255, v * k) | 0},${Math.min(255, v * k * 1.02) | 0},${Math.min(255, v * k * b) | 0})`;
    q.addColorStop(0, col(0.7, 0.92)); q.addColorStop(0.55, col(1, 0.86)); q.addColorStop(1, col(1.16, 0.66));
    g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...P(0.3, 1), ...P(1, 0)); g.quadraticCurveTo(...P(0.3, -1), x, y); g.fill();
    g.strokeStyle = col(0.62, 0.9); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(...P(0.82, 0)); g.stroke();
  };
  for (let i = 0; i < 92; i++) {
    const t = i / 91, a = i * 2.39996 + r() * 0.5, q = Math.sqrt(0.02 + 0.98 * r()) * 160;
    leaf(256 + Math.cos(a) * q, 256 + Math.sin(a) * q, a + (r() - 0.5) * 1.3, 72 + r() * 30, 30 + r() * 10, 128 + 92 * Math.min(1, q / 150) * (0.6 + 0.4 * t) + r() * 26);
  }
  for (let i = 0; i < 21; i++) {
    const t = i / 21, x = 522 + t * 462, L = 62 + 190 * Math.sin(Math.PI * (0.16 + t * 0.74));
    for (const s of [-1, 1]) leaf(x, 256, s * (1.05 - t * 0.55) + (r() - 0.5) * 0.12, L * (0.9 + r() * 0.2), 17 - t * 5, (s > 0 ? 232 : 184) + r() * 22);
  }
  leaf(952, 256, 0, 68, 13, 235);
  g.strokeStyle = 'rgb(232,222,150)'; g.lineWidth = 9; g.beginPath(); g.moveTo(512, 256); g.lineTo(975, 256); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
});
const CLUMPS = () => once('clumps', () => Array.from({ length: 6 }, (_, v) => {
  const r = rng(77 + v * 13), pos = [], nrm = [], sh = [], uv = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const card = (dir, at, size, s) => {
    const face = dir.clone().add(V(r() - 0.5, r() * 0.7, r() - 0.5).multiplyScalar(0.8)).normalize();
    const a = V(r() - 0.5, r() - 0.5, r() - 0.5).cross(face).normalize().multiplyScalar(size / 2), b = face.clone().cross(a);
    const c = dir.clone().multiplyScalar(at), m = r() < 0.5 ? 1 : 0;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => c.clone().addScaledVector(a, i).addScaledVector(b, j));
    const t = [[m, 0], [1 - m, 0], [1 - m, 1], [m, 1]];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const p = q[k], n = p.clone().add(V(0, 0.35, 0)).normalize();
      pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uv.push(t[k][0] * 0.5, t[k][1]); sh.push(s * (0.88 + 0.24 * Math.max(0, p.y)));
    }
  };
  for (let i = 0; i < 3; i++) card(V(Math.cos(i * 2.1 + v), 0.1, Math.sin(i * 2.1 + v)).normalize(), 0.12, 1.55, 0.46);
  const N = 11;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 1.4, a = i * 2.39996 + v, q = Math.sqrt(Math.max(0, 1 - y * y));
    card(V(Math.cos(a) * q, y, Math.sin(a) * q), 0.62 + r() * 0.18, 1.02 + r() * 0.2, 0.7 + Math.max(0, y) * 0.42 + r() * 0.2);
  }
  return { pos, nrm, sh, uv };
}));
function stamp(b, data, color, x, y, z, ry, sx, sy, sz) {
  const n = data.sh.length, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3), c = Math.cos(ry), s = Math.sin(ry), base = C(color), tip = C('#b9c65c'), k = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const j = i * 3, px = data.pos[j] * sx, pz = data.pos[j + 2] * sz, nx = data.nrm[j] / sx, ny = data.nrm[j + 1] / sy, nz = data.nrm[j + 2] / sz, l = Math.hypot(nx, ny, nz), h = data.sh[i];
    pos[j] = x + px * c + pz * s; pos[j + 1] = y + data.pos[j + 1] * sy; pos[j + 2] = z - px * s + pz * c;
    nrm[j] = (nx * c + nz * s) / l; nrm[j + 1] = ny / l; nrm[j + 2] = (-nx * s + nz * c) / l;
    k.copy(base).multiplyScalar(h * (data.uv ? 1.3 : 1)); if (h > 1.0) k.lerp(tip, Math.min(0.5, (h - 1.0) * 0.8)); k.toArray(col, j);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (data.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  const kind = b.kind; b.use(data.uv ? 'card' : 'leaf').push(g).use(kind);
}
const clump = (b, color, x, y, z, rx, ry = rx, rz = rx) => stamp(b, CLUMPS()[Math.floor(R() * 6)], color, x, y, z, R() * TAU, rx, ry, rz);
// 弓なりの軸にそって、葉の絵を2枚の面に折って張る
function frond(data, a, L, rise, droop, w, n, x = 0, y = 0, z = 0) {
  const c = Math.cos(a), s = Math.sin(a), at = (t) => {
    const cx = x + c * L * t, cy = y + rise * L * t - droop * L * t * t, cz = z + s * L * t, sag = w * (0.3 + 0.55 * t);
    return [[cx + s * w, cy - sag, cz - c * w], [cx, cy, cz], [cx - s * w, cy - sag, cz + c * w]];
  };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, p = at(t0), q = at(t1), sh = 0.9 + 0.3 * t0;
    for (const e of [0, 1]) {
      const quad = [[p[e], t0, e], [q[e], t1, e], [q[e + 1], t1, e + 1], [p[e], t0, e], [q[e + 1], t1, e + 1], [p[e + 1], t0, e + 1]];
      for (const [v, t, side] of quad) {
        data.pos.push(...v); const nx = c * t * 0.5 + (side - 1) * -s * 0.55, nz = s * t * 0.5 + (side - 1) * c * 0.55, l = Math.hypot(nx, 0.85, nz);
        data.nrm.push(nx / l, 0.85 / l, nz / l); data.uv.push(0.5 + t * 0.5, side * 0.5); data.sh.push(sh * (e ? 1 : 0.86));
      }
    }
  }
}
function tuft(b, x, y, z, s = 1, color = '#57ad48', n = 9) {
  const d = { pos: [], nrm: [], sh: [] };
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + x, q = 0.12 * s, ex = Math.cos(a), ez = Math.sin(a), h = s * (0.45 + 0.35 * hash(i, x + z)), tip = [x + ex * h * 0.55, y + h, z + ez * h * 0.55];
    for (const p of [[x + ex * q - ez * 0.05 * s, y, z + ez * q + ex * 0.05 * s], tip, [x + ex * q + ez * 0.05 * s, y, z + ez * q - ex * 0.05 * s]]) { d.pos.push(...p); d.nrm.push(ex * 0.4, 0.9, ez * 0.4); d.sh.push(p === tip ? 1.25 : 0.75); }
  }
  stamp(b, d, color, 0, 0, 0, 0, 1, 1, 1);
}
function canopy(b, x0, x1, z0, z1, hf, n, s = 1, min = 2.2) {
  const greens = ['#2c6044', '#3f7c4c', '#265248', '#5a8e4e', '#356854', '#688a3e'];
  for (let i = 0; i < n; i++) { const x = rr(x0, x1), z = rr(z0, z1), y = hf(x, z); if (y < min) continue; const r = rr(0.46, 0.85) * s; clump(b, pickc(greens), x, y + r * 0.35, z, r, r * rr(0.65, 0.95), r); }
}
// 水平の縞が横に続く、削った段。前の面は z=front(x)、上は back(x) まで
function strata(b, x0, x1, front, back, top, base, tops, n = 28) {
  const pos = [], col = [], layers = ['#80503c', '#a26448', '#b4865a', '#704436', '#987258', '#bc9a72', '#865440'].map(C);
  const quad = (a, c, d, e, k, top = k) => { for (const [v, q] of [[a, k], [c, k], [d, top], [a, k], [d, top], [e, top]]) { pos.push(...v); col.push(q.r, q.g, q.b); } };
  for (let i = 0; i < n; i++) {
    const xa = x0 + (x1 - x0) * i / n, xb = x0 + (x1 - x0) * (i + 1) / n, ha = top(xa), hb = top(xb), fa = front(xa), fb = front(xb);
    if (ha <= base && hb <= base) continue;
    const warp = (x) => Math.sin(x * 0.33) * 0.22 + (x - x0) * 0.015;
    for (let m = Math.floor(base / 0.42) - 1; m * 0.42 < Math.max(ha, hb) + 0.5; m++) {
      const lo = (h, x) => Math.max(base, Math.min(h, m * 0.42 + warp(x))), hi = (h, x) => Math.max(base, Math.min(h, (m + 1) * 0.42 + warp(x)));
      if (hi(ha, xa) - lo(ha, xa) < 0.001 && hi(hb, xb) - lo(hb, xb) < 0.001) continue;
      const lean = (y, h) => (h - y) * 0.16;
      const off = (x) => (vn(x * 1.9, m * 5.3) - 0.5) * 0.3, L = layers[((m % 7) + 7) % 7];
      const za = fa + off(xa), zb2 = fb + off(xb), A = [xa, lo(ha, xa), za + lean(lo(ha, xa), ha)], B = [xb, lo(hb, xb), zb2 + lean(lo(hb, xb), hb)], Cq = [xb, hi(hb, xb), zb2 + lean(hi(hb, xb), hb)], Dq = [xa, hi(ha, xa), za + lean(hi(ha, xa), ha)];
      const mix = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t], tone = 0.9 + hash(i, m) * 0.26;
      quad(A, B, Cq, Dq, L.clone().multiplyScalar(0.55 * tone), L.clone().multiplyScalar(1.28 * tone));
      // 段の境の棚
      const off1 = (x) => (vn(x * 1.9, (m + 1) * 5.3) - 0.5) * 0.3;
      quad(Dq, Cq, [xb, Cq[1], fb + off1(xb) + lean(Cq[1], hb)], [xa, Dq[1], fa + off1(xa) + lean(Dq[1], ha)], L.clone().multiplyScalar(0.78));
    }
    const t = C(tops[Math.floor(vn(xa * 0.5, front(x0) * 3) * tops.length * 0.999)]);
    quad([xa, ha, fa], [xb, hb, fb], [xb, hb, back(xb)], [xa, ha, back(xa)], t);
    quad([xa, ha, fa + 0.04], [xa, ha - 0.09, fa + 0.06], [xb, hb - 0.09, fb + 0.06], [xb, hb, fb + 0.04], C('#c8a880'));
  }
  const k0 = b.kind; b.use('turf'); solid(b, pos, col); b.use(k0);
}

/* ---- 小物と生き物 ---- */
function person(b, x, y, z, shirt, hat = '#e8d6a0', ry = 0, s = 1) {
  const skin = pickc(['#c98d63', '#8d5a3c', '#e0ab84']), k = (dx, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s];
  foot(x, y, z, 0.34 * s);
  b.use('cloth');
  for (const q of [-0.09, 0.09]) { const [px, pz] = k(q, 0); b.cyl('#3a3340', px, y + 0.17 * s, pz, 0.065 * s, 0.34 * s, 6); }
  b.taper(shirt, x, y + 0.55 * s, z, 0.2 * s, 0.46 * s, 0.68, 10);
  for (const q of [-0.23, 0.23]) { const [px, pz] = k(q, 0.02); b.cyl(shirt, px, y + 0.56 * s, pz, 0.048 * s, 0.36 * s, 6, 0, 0, q > 0 ? 0.35 : -0.35); }
  b.use('soft').ball(skin, x, y + 0.92 * s, z, 0.165 * s, 0.165 * s, 0.165 * s, ry, 1);
  for (const q of [-1, 1]) { const [hx, hz] = k(q * 0.27, 0.04); b.ball(skin, hx, y + 0.38 * s, hz, 0.05 * s); const [ex, ez] = k(q * 0.062, 0.156); b.ball('#2a1a18', ex, y + 0.93 * s, ez, 0.024 * s); const [cx, cz] = k(q * 0.098, 0.128); b.ball('#e07a6a', cx, y + 0.875 * s, cz, 0.026 * s); }
  b.use('cloth').cyl(hat, x, y + 1.035 * s, z, 0.27 * s, 0.028 * s, 14); b.taper(hat, x, y + 1.11 * s, z, 0.145 * s, 0.14 * s, 0.75, 12); b.cyl('#7a3a2a', x, y + 1.065 * s, z, 0.146 * s, 0.035 * s, 12);
  b.use();
}
function palm(b, x, y, z, h = 3, lean = 0.5, dir = R() * TAU) {
  const lx = Math.cos(dir) * lean, lz = Math.sin(dir) * lean;
  let p = [x, y, z];
  b.use('wood');
  for (let i = 1; i <= 8; i++) { const t = i / 8, q = [x + lx * t * t, y + h * t, z + lz * t * t]; b.stick(i % 2 ? '#8a6a45' : '#74563a', p, q, 0.16 - i * 0.008, 7, 0.78); p = q; }
  b.use();
  const leaf = pickc(['#418c50', '#5b9846', '#2f7a54']), d = { pos: [], nrm: [], sh: [], uv: [] };
  for (let i = 0; i < 9; i++) frond(d, i / 9 * TAU + rr(-0.25, 0.25), rr(1.5, 2.05), rr(0.55, 0.95), rr(0.95, 1.3), 0.52, 6);
  stamp(b, d, leaf, p[0], p[1], p[2], 0, 1, 1, 1);
  b.use('soft'); for (let i = 0; i < 3; i++) b.ball('#8a6a2a', p[0] + rr(-0.16, 0.16), p[1] - 0.14, p[2] + rr(-0.16, 0.16), 0.13); b.use();
}
function tree(b, x, y, z, s = 1, tone = 0) {
  const greens = [['#2c6044', '#3f7c4c', '#5a9450'], ['#265248', '#356854', '#4a8264'], ['#57743a', '#718e40', '#95a84a']][tone];
  const top = [x + rr(-0.2, 0.2), y + 1.5 * s, z];
  b.use('wood').stick('#6a4a32', [x, y, z], top, 0.15 * s, 6, 0.65); b.stick('#6a4a32', [x, y + 0.8 * s, z], [x + 0.5 * s, y + 1.7 * s, z - 0.15 * s], 0.06 * s, 4, 0.5); b.use();
  clump(b, greens[0], x, y + 1.6 * s, z, 0.85 * s, 0.65 * s);
  clump(b, greens[1], x + 0.5 * s, y + 2.0 * s, z - 0.2 * s, 0.6 * s, 0.5 * s);
  clump(b, greens[1], x - 0.5 * s, y + 1.9 * s, z + 0.3 * s, 0.55 * s, 0.45 * s);
  clump(b, greens[2], x + 0.05 * s, y + 2.35 * s, z + 0.1 * s, 0.55 * s, 0.42 * s);
}
function fern(b, x, y, z, s = 1) {
  const c = pickc(['#4a8c54', '#619c4a', '#397652']), d = { pos: [], nrm: [], sh: [], uv: [] };
  for (let i = 0; i < 6; i++) frond(d, i / 6 * TAU + R(), 0.65 * s, rr(1.1, 1.7), rr(1, 1.5), 0.27 * s, 4);
  stamp(b, d, c, x, y, z, 0, 1, 1, 1);
  if (R() < 0.4) b.ball(pickc(['#ff5a6e', '#ffb02e', '#e85ad0']), x, y + 0.35 * s, z, 0.09 * s);
}
// 2階にベランダのある木の家
function house(b, l, x, y, z, w, d, floors, wall, roof) {
  const h = floors * 1.15, dim = '#' + C(wall).multiplyScalar(0.72).getHexString(), stain = '#' + C(wall).multiplyScalar(0.86).getHexString();
  const trimc = '#f6ecd6', shut = pickc(['#2f6a62', '#3a5a8a', '#8a3a30', '#5a7a3a']);
  b.box(wall, x, y + h / 2, z, w, h, d);
  b.box('#8c8078', x, y + 0.1, z, w + 0.1, 0.22, d + 0.1); b.box(trimc, x, y + h - 0.06, z, w + 0.12, 0.1, d + 0.12);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(trimc, x + sx * w / 2, y + h / 2, z + sz * d / 2, 0.11, h, 0.11);
  // 面に合わせた窓。u は面に沿った位置、o は壁から外への距離
  const win = (face, u, fy, lit, open) => {
    const put = (bag, c, du, dy, o, wu, hh, t) => face ? bag.box(c, x + w / 2 + o, fy + dy, z + u + du, t, hh, wu) : bag.box(c, x + u + du, fy + dy, z + d / 2 + o, wu, hh, t);
    put(l, lit ? '#ffd58a' : '#3a4a5c', 0, 0, 0.008, 0.3, 0.5, 0.012);
    put(b, trimc, 0, 0.275, 0.035, 0.4, 0.05, 0.07); for (const q of [-0.17, 0.17]) put(b, trimc, q, 0, 0.03, 0.045, 0.56, 0.06);
    for (const [dy, wu, hh] of [[0.03, 0.3, 0.025], [0, 0.025, 0.5]]) { const g = prim('slat', () => new THREE.PlaneGeometry(1, 1)); if (face) b.add(g, trimc, x + w / 2 + 0.045, fy + dy, z + u, 0, Math.PI / 2, 0, wu, hh, 1); else b.add(g, trimc, x + u, fy + dy, z + d / 2 + 0.045, 0, 0, 0, wu, hh, 1); }
    put(b, '#d8ccb4', 0, -0.285, 0.07, 0.46, 0.07, 0.15);
    for (const q of [-1, 1]) { const a = open ? 0.33 : 0.26; put(b, shut, q * a, 0, 0.045, 0.14, 0.54, 0.035); for (let k = -2; k <= 2; k++) { const oo = 0.072, yy = fy + k * 0.095, g = prim('slat', () => new THREE.PlaneGeometry(1, 1)); if (face) b.add(g, trimc, x + w / 2 + oo, yy, z + u + q * a, 0, Math.PI / 2, 0, 0.1, 0.016, 1); else b.add(g, trimc, x + u + q * a, yy, z + d / 2 + oo, 0, 0, 0, 0.1, 0.016, 1); } }
    if (R() < 0.6) put(b, stain, rr(-0.1, 0.1), -0.55 - 0.1, 0.004, rr(0.04, 0.12), rr(0.25, 0.45), 0.006);
  };
  for (let f = 0; f < floors; f++) {
    const fy = y + f * 1.15 + 0.6;
    const nf = Math.max(1, Math.round(w / 0.85)), ns = Math.max(1, Math.round(d / 0.95));
    for (let i = 0; i < nf; i++) { const u = (i + 0.5) * w / nf - w / 2; if (!f && i === 0) { b.box(dim, x + u, y + 0.5, z + d / 2 + 0.02, 0.48, 0.86, 0.05); b.box(shut, x + u, y + 0.47, z + d / 2 + 0.05, 0.36, 0.78, 0.04); b.gem('#c9a13c', x + u + 0.11, y + 0.46, z + d / 2 + 0.09, 0.035); b.box('#d8ccb4', x + u, y + 0.05, z + d / 2 + 0.16, 0.62, 0.1, 0.3); } else win(0, u, fy, R() < 0.5, R() < 0.3); }
    for (let i = 0; i < ns; i++) win(1, (i + 0.5) * d / ns - d / 2, fy, R() < 0.4, R() < 0.3);
    if (f) { const by = y + f * 1.15; b.box('#c89a62', x, by, z + d / 2 + 0.3, w + 0.1, 0.09, 0.6); b.box(trimc, x, by + 0.45, z + d / 2 + 0.57, w, 0.05, 0.06); for (let i = -w / 2; i <= w / 2; i += 0.24) b.box(trimc, x + i, by + 0.23, z + d / 2 + 0.57, 0.035, 0.42, 0.035);
      for (const q of [-0.3, 0.32]) { b.taper('#a8552f', x + q * w, by + 0.13, z + d / 2 + 0.42, 0.09, 0.18, 1.3, 8); clump(b, '#3a8a42', x + q * w, by + 0.3, z + d / 2 + 0.42, 0.14); b.gem('#ff5a6e', x + q * w + 0.05, by + 0.43, z + d / 2 + 0.47, 0.05); } }
  }
  const rw = w + 0.35, rd = d + 0.7, rh = 0.75, yy = y + h + 0.02;
  b.roof(roof, x, yy, z, rw, d + 0.1, rh * 0.93);
  // 瓦の段と棟
  const slope = Math.hypot(rd / 2, rh), ang = Math.atan2(rh, rd / 2), tile = C(roof);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5, c = '#' + tile.clone().multiplyScalar(0.86 + (i % 2) * 0.22 + R() * 0.08).getHexString(); b.box(c, x, yy + rh * t + 0.02, z + s * rd / 2 * (1 - t), rw, 0.05, slope / 5 * 1.06, s * ang); }
  for (let i = -rw / 2 + 0.12; i < rw / 2; i += 0.3) for (const s of [-1, 1]) b.box('#' + tile.clone().multiplyScalar(0.7).getHexString(), x + i, yy + rh / 2 + 0.055, z + s * rd / 4, 0.035, 0.03, slope, s * ang);
  b.cyl('#' + tile.clone().multiplyScalar(0.65).getHexString(), x, yy + rh + 0.04, z, 0.075, rw + 0.04, 8, 0, 0, Math.PI / 2);
  b.box('#b9a58a', x - w * 0.25, yy + 0.62, z - d * 0.18, 0.24, 0.55, 0.24); b.box('#3a3038', x - w * 0.25, yy + 0.91, z - d * 0.18, 0.3, 0.07, 0.3);
  b.cyl('#59646e', x, yy - 0.02, z + rd / 2, 0.04, rw, 6, 0, 0, Math.PI / 2); b.cyl('#59646e', x + w / 2 - 0.1, y + h / 2, z + d / 2 + 0.1, 0.035, h, 6);
}
function crate(b, x, y, z, s = 0.6, ry = R()) {
  foot(x, y, z, s * 0.85);
  b.box('#b8834c', x, y + s / 2, z, s * 0.94, s * 0.94, s * 0.94, 0, ry);
  for (const q of [0.06, 0.94]) b.box('#8a5c34', x, y + s * q, z, s * 1.02, s * 0.14, s * 1.02, 0, ry);
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const c = Math.cos(ry), sn = Math.sin(ry); b.box('#8a5c34', x + (dx * c + dz * sn) * s * 0.44, y + s / 2, z + (-dx * sn + dz * c) * s * 0.44, s * 0.13, s * 0.98, s * 0.13, 0, ry); }
}
function barrel(b, x, y, z) {
  foot(x, y, z, 0.45);
  b.use('wood').taper('#9a5c36', x, y + 0.16, z, 0.24, 0.3, 1.2, 14); b.taper('#9a5c36', x, y + 0.45, z, 0.288, 0.3, 0.83, 14); b.cyl('#6a4228', x, y + 0.61, z, 0.21, 0.02, 14); b.use();
  for (const [q, r] of [[0.07, 0.265], [0.24, 0.29], [0.38, 0.29], [0.56, 0.255]]) b.cyl('#3a3038', x, y + q, z, r, 0.035, 14);
}
function bananas(b, x, y, z) { for (let i = 0; i < 9; i++) b.stick(i % 3 ? '#ffd23a' : '#c8d040', [x + rr(-0.18, 0.18), y + rr(0, 0.18), z + rr(-0.18, 0.18)], [x + rr(-0.3, 0.3), y + rr(0.15, 0.4), z + rr(-0.3, 0.3)], 0.055, 4, 0.5); }
function toucan(b, x, y, z, ry = 0) {
  const f = [Math.sin(ry), Math.cos(ry)];
  b.ball('#1a1a22', x, y + 0.34, z, 0.22, 0.3, 0.22); b.ball('#ffd83a', x + f[0] * 0.12, y + 0.38, z + f[1] * 0.12, 0.14, 0.17, 0.14); b.ball('#1a1a22', x, y + 0.7, z, 0.17);
  b.ball('#ffffff', x + f[0] * 0.14, y + 0.74, z + f[1] * 0.14, 0.06); b.ball('#111111', x + f[0] * 0.18, y + 0.75, z + f[1] * 0.18, 0.03);
  b.stick('#ff9a1a', [x + f[0] * 0.14, y + 0.68, z + f[1] * 0.14], [x + f[0] * 0.62, y + 0.62, z + f[1] * 0.62], 0.1, 6, 0.35);
  b.stick('#e0352a', [x + f[0] * 0.6, y + 0.62, z + f[1] * 0.6], [x + f[0] * 0.72, y + 0.57, z + f[1] * 0.72], 0.045, 5, 0.3);
  b.stick('#1a1a22', [x - f[0] * 0.1, y + 0.2, z - f[1] * 0.1], [x - f[0] * 0.45, y - 0.15, z - f[1] * 0.45], 0.09, 4, 0.4);
}
function monkey(b, x, y, z) { b.ball('#7a4a2a', x, y + 0.25, z, 0.22, 0.26, 0.2); b.ball('#7a4a2a', x, y + 0.6, z, 0.18); b.ball('#e8b88a', x + 0.1, y + 0.58, z + 0.1, 0.11); for (const s of [-1, 1]) b.ball('#e8b88a', x + s * 0.17, y + 0.65, z - s * 0.05, 0.07); b.stick('#7a4a2a', [x, y + 0.1, z - 0.15], [x - 0.35, y - 0.35, z - 0.2], 0.04, 4, 0.6); }
function flowers(b, x, y, z, n, rad) { for (let i = 0; i < n; i++) { const px = x + rr(-rad, rad), pz = z + rr(-rad, rad); b.stick('#2f7a3a', [px, y, pz], [px, y + 0.18, pz], 0.02, 3); b.ball(pickc(['#ff5a6e', '#ffffff', '#ffb02e', '#e85ad0', '#8a6aff']), px, y + 0.22, pz, 0.08, 0.06, 0.08); } }
const smokeTex = () => once('smoketex', () => radial([[0, 'rgba(255,255,255,.9)'], [0.35, 'rgba(255,255,255,.55)'], [0.7, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]));
const smokePuff = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), color: '#ddd8d0', transparent: true, depthWrite: false })); s.userData.fx = true; return s; };
function gull(c = '#f4f4f4') {
  const g = new THREE.Group(), b = new Bag(); b.ball(c, 0, 0, 0, 0.085, 0.075, 0.24); b.ball(c, 0, 0.04, 0.23, 0.065); b.stick('#ffb02e', [0, 0.04, 0.3], [0, 0.02, 0.46], 0.035, 4, 0.2);
  g.add(b.mesh(M0(), false));
  const wings = [-1, 1].map((s) => { const w = new Bag(), shape = (col, pts) => { const pos = []; for (let i = 1; i < pts.length - 1; i++) for (const tri of [[0, i, i + 1], [0, i + 1, i]]) for (const k of tri) pos.push(s * pts[k][0], 0, pts[k][1]); const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals(); w.push(piece(gg, col, 0, 0, 0), col); gg.dispose(); };
    const grey = c === '#f4f4f4' ? '#b6c2ce' : c; shape(grey, [[0.04, 0.055], [0.36, 0.085], [0.72, 0.0], [0.62, -0.035], [0.32, -0.025], [0.04, -0.06]]); shape('#3c404a', [[0.7, 0.008], [1.08, -0.15], [0.62, -0.035]]); const m = w.mesh(M0(), false); g.add(m); return m; });
  g.userData.flap = (t) => { wings[0].rotation.z = -Math.sin(t) * 0.45; wings[1].rotation.z = Math.sin(t) * 0.45; };
  return g;
}
function flyers(kit, n, cx, cy, cz, rad, color, speed = 0.3) {
  for (let i = 0; i < n; i++) {
    const g = gull(color), ph = rr(0, TAU), r2 = rad * rr(0.5, 1.2), y = cy + rr(-1, 1);
    kit.group.add(g); kit.anim.push((t) => { const a = t * speed + ph; g.position.set(cx + Math.cos(a) * r2, y + Math.sin(t + ph) * 0.3, cz + Math.sin(a) * r2); g.rotation.y = -a; g.userData.flap(t * 6 + ph); });
  }
}
// 帆船や小舟。まわりで揺れる
// 丸い船尾ととがる船首を持つ船体。y は舷側の上端、dir は船首の向き(z の +1 か -1)
function hullBody(b, o) {
  const { x = 0, y, z = 0, len, w, h, dir = -1, bow = 0.34, stern = 0.2, tail = 0.62, sheer = 0, color, low = '#8e3a2e', trim = '#c9a13c', deck = '#c89a62' } = o, N = 16, pos = [], col = [];
  const half = (u) => w / 2 * (u < stern ? tail + (1 - tail) * Math.sqrt(1 - (1 - u / stern) ** 2) : u > 1 - bow ? 1 - ((u - (1 - bow)) / bow) ** 2.2 : 1);
  const top = (u) => y + sheer * (2 * u - 1) ** 2 * (u > 0.5 ? 1 : 0.5);
  const F = [0, 0.2, 0.33, 0.4, 0.62, 0.65, 0.88, 0.91, 1], WF = [0.56, 0.82, 0.9, 0.93, 0.975, 0.98, 1, 1.045, 1.045];
  const K = C(color), bands = [C(low), C(low), C('#4a4436'), K, K.clone().multiplyScalar(0.55), K.clone().multiplyScalar(1.28), C(trim), C(trim)];
  const at = (u, j, s) => [x + s * half(u) * WF[j], top(u) - h * (1 - F[j]), z + dir * (u - 0.5) * len];
  const tri = (a, c, d, k, out) => { const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], dot = (e[1] * f[2] - e[2] * f[1]) * out[0] + (e[2] * f[0] - e[0] * f[2]) * out[1] + (e[0] * f[1] - e[1] * f[0]) * out[2]; for (const v of dot < 0 ? [a, d, c] : [a, c, d]) { pos.push(...v); col.push(k.r, k.g, k.b); } };
  const quad = (a, c, d, e, k, out) => { tri(a, c, d, k, out); tri(a, d, e, k, out); };
  const D0 = C(deck);
  for (let i = 0; i < N; i++) {
    const u = i / N, v = (i + 1) / N, shade = 0.9 + 0.18 * hash(i, len);
    for (const s of [-1, 1]) for (let j = 0; j < 8; j++) quad(at(u, j, s), at(v, j, s), at(v, j + 1, s), at(u, j + 1, s), bands[j].clone().multiplyScalar(j === 3 || j === 5 ? shade : 1), [s, -0.2, 0]);
    if (!o.open) quad(at(u, 8, -1), at(v, 8, -1), at(v, 8, 1), at(u, 8, 1), D0.clone().multiplyScalar(shade), [0, 1, 0]);
    else { const inr = (t, s, dy) => { const p = at(t, 8, s); return [x + (p[0] - x) * (dy ? 0.66 : 0.82), p[1] - dy, p[2]]; }, deep = h * 0.42;
      for (const s of [-1, 1]) { quad(at(u, 8, s), at(v, 8, s), inr(v, s, 0), inr(u, s, 0), C(trim), [0, 1, 0]); quad(inr(u, s, 0), inr(v, s, 0), inr(v, s, deep), inr(u, s, deep), D0.clone().multiplyScalar(0.55 * shade), [-s, 0.3, 0]); }
      quad(inr(u, -1, deep), inr(v, -1, deep), inr(v, 1, deep), inr(u, 1, deep), D0.clone().multiplyScalar(0.7 * shade), [0, 1, 0]);
      for (const t of i === 0 ? [0] : i === N - 1 ? [1] : []) quad(inr(t, -1, 0), inr(t, 1, 0), inr(t, 1, deep), inr(t, -1, deep), D0.clone().multiplyScalar(0.55), [0, 0.3, t ? -dir : dir]); }
  }
  for (let j = 0; j < 8; j++) quad(at(0, j, -1), at(0, j, 1), at(0, j + 1, 1), at(0, j + 1, -1), bands[j], [0, 0, -dir]);
  solid(b, pos, col);
}
function funnel(b, x, y, z, r, h) {
  b.cyl('#c8903c', x, y + h / 2, z, r, h, 18); for (const f of [0.08, 0.7]) b.cyl('#c9a13c', x, y + h * f, z, r * 1.1, h * 0.07, 18);
  b.cyl('#5a4434', x, y + h * 0.86, z, r * 1.02, h * 0.1, 18); b.cyl('#22222a', x, y + h, z, r * 1.12, h * 0.2, 18); b.cyl('#0c0c10', x, y + h * 1.105, z, r * 0.8, 0.02, 18);
}
function boat(kit, x, y, z, s, hull, sail, ry = 0) {
  const g = new THREE.Group(), b = new Bag();
  hullBody(b, { y: 0.36 * s, z: 0.3 * s, len: 3.2 * s, w: 1.12 * s, h: 0.56 * s, dir: 1, bow: 0.42, stern: 0.28, tail: 0.55, sheer: 0.16 * s, color: hull, trim: '#e8dcc4', open: !sail, deck: '#b4844e' });
  for (let z = -0.7; z <= 0.8; z += 0.5) b.box(sail ? '#8a5c34' : '#d0a266', 0, (sail ? 0.37 : 0.3) * s, z * s, (sail ? 0.86 : 0.8) * s, 0.06, 0.14 * s);
  if (!sail) { for (const q of [-1, 1]) { b.stick('#e0c08a', [q * 0.3 * s, 0.34 * s, -0.8 * s], [q * 0.12 * s, 0.37 * s, 0.9 * s], 0.03 * s, 5); b.box('#e0c08a', q * 0.31 * s, 0.345 * s, -0.95 * s, 0.14 * s, 0.03, 0.34 * s); }
    b.add(prim('coil', () => new THREE.TorusGeometry(0.13, 0.04, 5, 12)), '#d8c498', 0, 0.2 * s, 1.0 * s, Math.PI / 2, 0, 0, s, s, s); b.box('#7a5a3a', 0, 0.22 * s, -0.45 * s, 0.3 * s, 0.16 * s, 0.26 * s); }
  b.box('#c9a13c', 0, 0.45 * s, 1.55 * s, 0.14 * s, 0.14 * s, 0.14 * s); b.ball('#e8dcc4', 0.57 * s, 0.14 * s, -0.2 * s, 0.09 * s, 0.14 * s, 0.14 * s);
  if (sail) { b.cyl('#6a4a32', 0, 1.6 * s, 0.1, 0.05 * s, 2.8 * s, 6); b.stick(sail, [0, 2.8 * s, 0.12], [0, 0.8 * s, 1.2 * s], 0.05 * s, 3, 6 * s); b.box(sail, 0, 1.5 * s, -0.55 * s, 0.05, 1.5 * s, 1.0 * s); b.box('#d8402f', 0, 3.1 * s, -0.12 * s, 0.03, 0.22 * s, 0.4 * s); }
  g.add(b.mesh()); g.position.set(x, y, z); g.rotation.y = ry; kit.group.add(g);
  const ph = R() * TAU; kit.anim.push((t) => { g.position.y = y + Math.sin(t * 1.1 + ph) * 0.06; g.rotation.z = Math.sin(t * 0.8 + ph) * 0.04; });
}
function duck(b, x, y, z, s, ry = 0) {
  b.use('soft');
  const f = [Math.sin(ry), Math.cos(ry)], g = [f[1], -f[0]], at = (d, q = 0) => [x + (f[0] * d + g[0] * q) * s, z + (f[1] * d + g[1] * q) * s], fine = s > 1 ? 3 : 1;
  b.ball('#ffd21e', x, y + 0.5 * s, z, 0.85 * s, 0.6 * s, 0.85 * s, ry, fine); let [px, pz] = at(-0.75); b.cone('#ffd21e', px, y + 0.82 * s, pz, 0.3 * s, 0.6 * s, 10, f[1] * -0.7, 0, f[0] * 0.7);
  [px, pz] = at(0.4); b.ball('#ffd21e', px, y + 1.35 * s, pz, 0.52 * s, 0.52 * s, 0.52 * s, 0, fine);
  [px, pz] = at(0.93); b.ball('#ff8a1a', px, y + 1.27 * s, pz, 0.24 * s, 0.075 * s, 0.26 * s, ry, fine - (s > 1 ? 2 : 0)); b.ball('#e0601a', px - f[0] * 0.03 * s, y + 1.18 * s, pz - f[1] * 0.03 * s, 0.18 * s, 0.055 * s, 0.2 * s, ry, fine - (s > 1 ? 2 : 0));
  for (const q of [-1, 1]) {
    [px, pz] = at(0.82, q * 0.23); b.ball('#ffffff', px, y + 1.5 * s, pz, 0.12 * s, 0.13 * s, 0.12 * s, 0, fine - (s > 1 ? 2 : 0));
    [px, pz] = at(0.915, q * 0.245); b.ball('#1a1a22', px, y + 1.51 * s, pz, 0.072 * s, 0.08 * s, 0.072 * s, 0, fine - (s > 1 ? 2 : 0));
    [px, pz] = at(0.985, q * 0.265); b.ball('#ffffff', px, y + 1.545 * s, pz, 0.022 * s);
    [px, pz] = at(0.77, q * 0.36); b.ball('#ff9a6a', px, y + 1.27 * s, pz, 0.085 * s, 0.06 * s, 0.085 * s, 0, fine - (s > 1 ? 2 : 0));
    // 羽。重ねた3枚
    for (let i = 0; i < 3; i++) { [px, pz] = at(-0.05 - i * 0.21, q * (0.8 - i * 0.03)); b.ball(['#ffc400', '#f2ae00', '#e89c00'][i], px, y + (0.62 - i * 0.07) * s, pz, (0.1 - i * 0.015) * s, (0.25 - i * 0.05) * s, (0.4 - i * 0.05) * s, ry, fine - (s > 1 ? 2 : 0)); }
  }
  [px, pz] = at(0.36); b.cone('#f2b800', px, y + 1.92 * s, pz, 0.09 * s, 0.26 * s, 6);
  b.use();
}

/* ---- 道の柵。切石を並べた笠木。目地、欠け、雨だれ ---- */
const stoneRailTex = () => once('railtex', () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'), r = rng(57);
  g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 2400; i++) { g.fillStyle = r() < 0.55 ? `rgba(120,92,66,${0.08 + r() * 0.3})` : `rgba(255,255,255,${0.3 + r() * 0.5})`; g.fillRect(r() * 1024, r() * 128, 1 + r() * 3, 1 + r() * 2.5); }
  for (let i = 0; i < 46; i++) blot(g, r() * 1024, r() * 128, 10 + r() * 30, 'rgba(150,116,80,.3)');
  for (let i = 0; i < 90; i++) streak(g, r() * 1024, 8 + r() * 26, 3 + r() * 9, 34 + r() * 86, `rgba(92,82,66,${0.22 + r() * 0.3})`);
  g.fillStyle = 'rgba(255,252,238,.85)'; g.fillRect(0, 0, 1024, 13);
  const q = g.createLinearGradient(0, 70, 0, 128); q.addColorStop(0, 'rgba(92,74,54,0)'); q.addColorStop(1, 'rgba(78,64,46,.5)'); g.fillStyle = q; g.fillRect(0, 70, 1024, 58);
  for (let i = 0; i < 170; i++) blot(g, r() * 1024, 128 - r() * r() * 34, 2 + r() * 7, r() < 0.35 ? 'rgba(148,168,82,.85)' : 'rgba(86,116,62,.85)');
  g.lineCap = 'round';
  for (let i = 0; i < 7; i++) { let x = r() * 1024, y = 10 + r() * 30; g.strokeStyle = 'rgba(146,112,82,.45)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 16; y += 6 + r() * 10; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
});
function stoneRails(rails) {
  const pos = [], uv = [], col = [], nrm = [];
  const tones = ['#f2e4c4', '#e4d2ae', '#f7ecd2', '#d9c7a4', '#ecdcbc'].map(C), end = C('#a8977a');
  let along = 0, n = 0;
  for (const q of rails) {
    const c = new THREE.Vector3(...q.c), u = new THREE.Vector3(...q.u), v = new THREE.Vector3(...q.v), w = new THREE.Vector3(...q.w);
    const L = q.e[0], h = q.e[1], t = q.e[2] + 0.004;
    // 断面。下から笠の張り出し、丸い天端へ
    const prof = [[-t, -h], [-t, h - 0.09], [-t - 0.026, h - 0.055], [-t * 0.55, h + 0.022], [t * 0.55, h + 0.022], [t + 0.026, h - 0.055], [t, h - 0.09], [t, -h]];
    const count = Math.max(1, Math.round(L * 2 / 1.45)), len = L * 2 / count;
    for (let k = 0; k < count; k++, n++) {
      const a0 = -L + k * len + 0.014, a1 = -L + (k + 1) * len - 0.014, k0 = tones[Math.floor(hash(n, 3.7) * tones.length)];
      const chip = (s, p) => { const x = hash(n * 7 + s, p * 3.1); return p > 1 && p < 6 && x < 0.16 ? 0.03 + x * 0.3 : 0; };
      const P = (s, p) => { const d = chip(s, p), a = s ? a1 - d : a0 + d; return [a, prof[p][0] * (1 - d), prof[p][1] - d * 0.7]; };
      const put = (s, nn, k1) => { const at = c.clone().addScaledVector(u, s[0]).addScaledVector(w, s[1]).addScaledVector(v, s[2]); pos.push(at.x, at.y, at.z); nrm.push(nn.x, nn.y, nn.z); uv.push((s[0] - a0) / 8 + hash(n, 9.1), (s[2] + h) / (h * 2 + 0.03)); col.push(k1.r, k1.g, k1.b); };
      const N = (p) => { const [t0, h0] = prof[p], [t1, h1] = prof[p + 1]; return new THREE.Vector3().addScaledVector(w, -(h1 - h0)).addScaledVector(v, t1 - t0).normalize(); };
      for (let p = 0; p < prof.length - 1; p++) {
        const flat = N(p), smoothN = (i) => (i >= 3 && i <= 4 ? N(i - 1).add(N(i)).normalize() : flat);
        const A = P(0, p), B = P(1, p), Cc = P(1, p + 1), D = P(0, p + 1), na = smoothN(p), nd = smoothN(p + 1);
        put(A, na, k0); put(Cc, nd, k0); put(B, na, k0); put(A, na, k0); put(D, nd, k0); put(Cc, nd, k0);
      }
      for (const s of [0, 1]) { const nn = u.clone().multiplyScalar(s ? 1 : -1), shade = end.clone().lerp(k0, 0.4);
        for (let p = 1; p < prof.length - 1; p += 1) { const A = P(s, 0), B = P(s, p), D = P(s, p + 1); put(A, nn, shade); put(s ? D : B, nn, shade); put(s ? B : D, nn, shade); } }
    }
    along += L * 2 + 1.7;
  }
  // 向きを法線にそろえる
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 9) {
    a.set(pos[i + 3] - pos[i], pos[i + 4] - pos[i + 1], pos[i + 5] - pos[i + 2]); b.set(pos[i + 6] - pos[i], pos[i + 7] - pos[i + 1], pos[i + 8] - pos[i + 2]);
    if (a.cross(b).dot(d.set(nrm[i], nrm[i + 1], nrm[i + 2])) < 0) for (const [arr, s] of [[pos, 3], [nrm, 3], [col, 3], [uv, 2]]) { const o = i / 3 * s; for (let k = 0; k < s; k++) { const x = arr[o + s + k]; arr[o + s + k] = arr[o + s * 2 + k]; arr[o + s * 2 + k] = x; } }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, arr, s] of [['position', pos, 3], ['normal', nrm, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, s));
  const map = stoneRailTex(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, vertexColors: true, roughness: 0.72 }));
  m.castShadow = m.receiveShadow = true;
  const out = new THREE.Group(); out.add(m);
  // 端の丸い親柱
  const b0 = new Bag(), lathe = () => new THREE.LatheGeometry([[0.112, -1], [0.112, 1], [0.135, 1.04], [0.11, 1.16], [0.001, 1.24]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
  rails.forEach((q, i) => { for (const s of [-1, 1]) { const p = new THREE.Vector3(...q.c).addScaledVector(new THREE.Vector3(...q.u), s * (q.e[0] - 0.07)), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...q.v)));
    b0.use('soft').add(prim('post', lathe), i % 3 ? '#d6c29c' : '#cdb890', p.x, p.y, p.z, e.x, e.y, e.z, 1, q.e[1], 1).use(); } });
  const pm = b0.mesh(undefined, false); out.add(pm);
  return out;
}

/* ---- 景色 ---- */
function port(kit) {
  const b = new Bag(), l = new Bag(), { group } = kit;
  group.add(sheetOfWater(-26, 34, 40.6, 80, SEA, {}));
  // 玉のいる突堤の下の杭と、係船柱
  for (let z = 46.5; z < 56; z += 1.9) for (const x of [0.95, 5.05]) { b.cyl('#6a4a32', x, 0.8, z, 0.17, 2.7, 7); b.cyl('#3a3038', x, 2.22, z, 0.2, 0.12, 7); shoreDisc(x, z, 0.35, 0, 3); }
  for (const [x, z] of [[0.4, 62.4], [0.4, 57], [5.6, 57], [5.6, 62.4]]) { b.cyl('#2a2a34', x, 2.22, z, 0.2, 0.45, 8); b.ball('#2a2a34', x, 2.48, z, 0.23, 0.14, 0.23); shoreDisc(x, z, 0.35, 0, 3); }
  shoreRect(-17.2, -1.8, 44.8, 67.2, 0, 3); shoreRect(7.8, 20.2, 72.8, 75.2, 0, 3); shoreRect(-40, -4, 30, 42.6, 0, 3);
  // 町。道の奥(-x)に並ぶ色とりどりの家と荷揚げ場
  b.box('#b9a58a', -9.5, 0.2, 56, 15, 2.8, 22); b.box('#a8927a', -3.4, 0.5, 56, 2.4, 2.4, 20);
  const walls = ['#e98a6a', '#f2c65a', '#6fb7b0', '#e6dcc2', '#c77a9a', '#8fa6d8'], roofs = ['#b4462f', '#8e3b2c', '#a8552f'];
  [[-5.5, 62, 3], [-5.8, 57.6, 2], [-5.4, 53, 3], [-5.6, 48.6, 2], [-10.5, 61, 2], [-10.2, 55.5, 3], [-10.6, 49.5, 2], [-14.6, 58, 3]].forEach(([x, z, f], i) => house(b, l, x, 1.6, z, 2.8, 3.4, f, walls[i % walls.length], roofs[i % 3]));
  // 鐘の塔
  b.box('#efe4cc', -13, 4.6, 50.5, 2, 6, 2); b.box('#efe4cc', -13, 8.2, 50.5, 1.5, 1.3, 1.5); b.ball('#b4462f', -13, 9.0, 50.5, 0.95, 1.0, 0.95); b.cyl('#c9a13c', -13, 10.2, 50.5, 0.04, 0.8, 4);
  for (const [x, y, z] of [[-13, 8.2, 51.28], [-12.24, 8.2, 50.5]]) l.ball('#4a3a3a', x, y, z, 0.22, 0.36, 0.22);
  for (const [x, z] of [[-2.8, 60.4], [-2.6, 55.6], [-3.4, 50.6], [-2.7, 47], [-8, 46], [-13, 46.4], [-7.8, 64]]) palm(b, x, 1.7, z, rr(2.4, 3.6), rr(0.3, 0.8));
  for (let i = 0; i < 16; i++) crate(b, rr(-3.9, -2.4), 1.7, rr(48, 63), rr(0.35, 0.65));
  for (let i = 0; i < 8; i++) barrel(b, rr(-3.9, -2.3), 1.7, rr(48, 63));
  crate(b, 0.6, 2, 61.6, 0.7, 0.2); barrel(b, 0.7, 2, 59.6); barrel(b, 0.6, 2, 58.9); bananas(b, 0.6, 2.7, 61.6);
  for (let i = 0; i < 4; i++) bananas(b, -2.7 + rr(-0.4, 0.4), 1.75, 52 + i * 0.8);
  person(b, 0.6, 2, 56.6, '#d8402f', '#e8d6a0', 1.2); person(b, -2.4, 1.7, 53.8, '#f4f0e4', '#8a5c34', 0.6); person(b, -2.3, 1.7, 57.8, '#3a78b0', '#e8d6a0', -0.4); person(b, -3.2, 1.7, 49.6, '#e8a23a', '#e8d6a0', 2); person(b, 5.5, 2, 61, '#5a8a4a');
  // バナナをくわえたオオハシ(小ネタ)
  toucan(b, 0.55, 2.66, 61.7, 1.7); b.stick('#ffd23a', [1.2, 3.25, 61.55], [1.35, 3.05, 61.9], 0.07, 5, 0.5);
  // 灯台と防波堤(手前の沖は低く)
  b.box('#8a8078', 14, 1.2, 74, 12, 1.4, 2); b.taper('#f4f0e4', 9, 3.6, 74, 0.9, 3.6, 0.6, 10); b.cyl('#d8402f', 9, 4.4, 74, 0.72, 0.6, 10); l.cyl('#ffe9a0', 9, 5.75, 74, 0.45, 0.6, 10); b.cone('#d8402f', 9, 6.4, 74, 0.65, 0.7, 10);
  for (const [x, z] of [[9.5, 58], [13, 49], [8.6, 45], [17, 64]]) { b.use('soft').ball('#d8402f', x, SEA + 0.15, z, 0.3, 0.45, 0.3, 0, 2).use(); b.add(prim('band', () => new THREE.TorusGeometry(0.295, 0.045, 6, 20)), '#f6ecd6', x, SEA + 0.22, z, Math.PI / 2); b.cyl('#3a3038', x, SEA + 0.7, z, 0.04, 0.5, 8); b.ball('#ffd84a', x, SEA + 0.98, z, 0.07); }
  group.add(b.mesh(), l.mesh(GLOW(), false));
  boat(kit, -2.2, SEA, 43.2, 1.1, '#2e5a7a', '#f4ead2', 0.1); boat(kit, 11, SEA, 54, 0.8, '#b4462f', null, 0.7); boat(kit, 15, SEA, 45.5, 1.5, '#4a3a4a', '#f0e2c4', -0.5); boat(kit, -18, SEA, 70, 1.6, '#6a3a30', '#efe0c0', 0.3); boat(kit, 7.5, SEA, 66, 0.7, '#3a7a5a', null, -1);
  flyers(kit, 6, 1, 8, 52, 7, '#f4f4f4');
  // 水門の順番待ちに並ぶ、大きな風呂のアヒル(違和感)
  const d = new THREE.Group(), db = new Bag(); duck(db, 0, 0, 0, 1.7, 0.45); d.add(db.mesh()); d.position.set(9.4, SEA - 0.6, 46.4); d.scale.setScalar(0.62); group.add(d);
  kit.anim.push((t) => { d.position.y = SEA - 0.5 + Math.sin(t * 1.3) * 0.1; d.rotation.z = Math.sin(t * 0.9) * 0.05; });
}

// 上りの水門。奥は高い石の壁、手前は断面にして水が満ちるのを見せる
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const GATES = [40.6, 32.5, 25.5, 18.5], LOW0 = [SEA, 4.3, 7.1], TOPS = [5.1, 7.9, 10.7];
let REVEAL = 0, shotT = null, zoom = 30, camBase = null;
// 水門を横から見せる間。3室目が上がりきる少し後まで
const revealing = (w) => { const i = w.shipSeg ?? 0; return !w.ball.dead && (i === 5 || (i === 6 && w.ball.z > 17 && w.movers.find((m) => m.skin === 'ship').s < 0.45)); };
const chamberFill = (w, k) => { const i = w.shipSeg ?? 0, r = 2 * k + 1; return i < r ? 0 : i > r ? 1 : (() => { const s = w.movers.find((m) => m.skin === 'ship').s; return s * s * (3 - 2 * s); })(); };
/* ---- 水門と締めの甲板 ---- */
// 欠けた切石。頂点を場所で決まる量だけずらすので、面は割れない
function boulder(b, color, x, y, z, w, h, d) {
  const g = new THREE.IcosahedronGeometry(0.62, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), c = p.getY(i), e = p.getZ(i), k = 0.82 + hash(a * 9 + c * 5 + x, e * 7 + z) * 0.36; p.setXYZ(i, a * k * w, Math.max(-0.4, Math.min(0.42, c * k)) * h, e * k * d); }
  g.computeVertexNormals(); b.push(piece(g, color, x, y, z), color); g.dispose();
}
// 水で丸くなった岩
function rock(b, color, x, y, z, w, h, d) {
  const g = new THREE.SphereGeometry(0.62, 7, 5), p = g.attributes.position, pos = p.array;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), c = p.getY(i), e = p.getZ(i), k = 0.84 + vn(a * 3.1 + x * 3 + c * 2, e * 3.1 + z * 3 - c) * 0.34; p.setXYZ(i, a * k * w, c * k * h * 0.92, e * k * d); }
  g.computeVertexNormals(); b.use('turf').push(piece(g, color, x, y, z), color).use(); g.dispose();
}
function stone(b, color, x, y, z, w, h, d) {
  const g = bevelBox(w, h, d, Math.min(0.07, w * 0.4)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), c = p.getY(i), e = p.getZ(i); p.setXYZ(i, a + (hash(c * 9 + z, e * 7 + y) - 0.5) * 0.05, c + (hash(a * 9 + z, e * 5 + y) - 0.5) * 0.07, e + (hash(a * 7 + y, c * 5 + z) - 0.5) * 0.07); }
  g.computeVertexNormals(); b.push(piece(g, color, x, y, z), color); g.dispose();
}
function painted(w, h, pxu, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * pxu); c.height = Math.round(h * pxu); draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.3, ...o }));
  m.receiveShadow = true; m.userData.fx = true; return m;
}
const blot = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
const streak = (g, x, y, w, len, c) => { const q = g.createLinearGradient(0, y, 0, y + len); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w * 0.2, y + len); g.lineTo(x - w * 0.2, y + len); g.fill(); };
// 壁の汚れ。水位の黒い濡れ跡、白い石灰の線、苔、垂れ跡、口の下の錆
function wallStain(len, top, high, seed) {
  const P = 48;
  return painted(len, top, P, (g, W0, H0) => {
    const r = rng(seed), Y = (y) => H0 - y * P;
    g.fillStyle = 'rgba(6,30,28,.3)'; g.beginPath(); g.moveTo(0, H0); for (let x = 0; x <= W0; x += 9) g.lineTo(x, Y(high - 0.06 - r() * 0.16)); g.lineTo(W0, H0); g.fill();
    const q = g.createLinearGradient(0, Y(high), 0, Y(high - 1.3)); q.addColorStop(0, 'rgba(4,14,12,.42)'); q.addColorStop(1, 'rgba(4,14,12,0)'); g.fillStyle = q; g.fillRect(0, Y(high), W0, 1.3 * P);
    for (let x = 0; x < W0; x += 7 + r() * 14) { g.fillStyle = `rgba(235,240,220,${0.25 + r() * 0.5})`; g.fillRect(x, Y(high + 0.02 + r() * 0.05), 5 + r() * 14, 2 + r() * 3); }
    for (let i = 0; i < len * 30; i++) { const x = r() * W0, d = r() * r(), y = high - 0.05 - d * 1.5 + (r() < 0.18 ? r() * 0.3 : 0); blot(g, x, Y(y), 2 + r() * 5 * (1 - d), r() < 0.3 ? 'rgba(150,190,70,.95)' : 'rgba(62,112,52,.95)'); }
    for (let i = 0; i < len * 2; i++) streak(g, r() * W0, 0, 4 + r() * 12, (0.8 + r() * 3) * P, `rgba(20,24,20,${0.2 + r() * 0.3})`);
    for (let i = 0; i < len * 2; i++) streak(g, r() * W0, Y(high - r() * 0.1), 3 + r() * 9, (0.4 + r() * 1.2) * P, 'rgba(70,120,50,.7)');
    for (const z of [0.9, len - 0.9]) { for (let k = 0; k < 5; k++) streak(g, z * P + (r() - 0.5) * 26, Y(high + 0.15), 4 + r() * 6, (0.5 + r() * 1.1) * P, 'rgba(170,86,30,.6)'); }
    for (let i = 0; i < len * 2; i++) blot(g, r() * W0, Y(high + 0.4 + r() * (top - high)), 8 + r() * 22, 'rgba(70,110,50,.28)');
  });
}
const rustTex = () => once('rustpaint', () => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), r = rng(31);
  for (let i = 0; i < 9; i++) { const x = r() * 128, y = r() * 200; blot(g, x, y, 3 + r() * 6, 'rgba(150,80,40,.55)'); streak(g, x, y, 3 + r() * 6, 20 + r() * 70, 'rgba(140,82,40,.42)'); }
  for (let i = 0; i < 18; i++) blot(g, r() * 128, r() * 256, 1 + r() * 3, 'rgba(20,16,20,.45)');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
// 落ちる水。白い筋が流れ落ちる
const pourMat = () => once('pour', () => new THREE.ShaderMaterial({ uniforms: { uT: W.uT }, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float uT;varying vec2 vU;varying vec3 vW;
${NOISE}
void main(){float s=n(vec2(vU.x*19.,vU.y*2.4-uT*5.))*.65+n(vec2(vU.x*37.+3.,vU.y*5.-uT*8.))*.35;float f=smoothstep(.42,.72,s);
gl_FragColor=vec4(mix(vec3(.45,.75,.85),vec3(.97,1.,1.),f+vU.y*vU.y*.4),.3+.65*f);
#include <colorspace_fragment>
}` }));
const mistTex = () => once('mist', () => radial([[0, 'rgba(240,252,255,.85)'], [0.45, 'rgba(225,245,255,.4)'], [1, 'rgba(225,245,255,0)']]));

const carpet = (w, len) => painted(w, len, 80, (g, W0, H0) => {
  const r = rng(5); g.fillStyle = '#a82c2c'; g.fillRect(0, 0, W0, H0);
  const band = (x, bw, c) => { g.fillStyle = c; g.fillRect(x, 0, bw, H0); g.fillRect(W0 - x - bw, 0, bw, H0); };
  band(0, 26, '#5a1420'); band(5, 5, '#e8b84a'); band(19, 3, '#e8b84a');
  for (let y = 14; y < H0; y += 56) for (const s of [13, W0 - 13]) { g.fillStyle = '#f4d27a'; g.beginPath(); g.moveTo(s, y - 8); g.lineTo(s + 5, y); g.lineTo(s, y + 8); g.lineTo(s - 5, y); g.fill(); }
  for (let y = 60; y < H0; y += 130) { g.strokeStyle = 'rgba(244,200,110,.75)'; g.lineWidth = 4; for (const k of [44, 26]) { g.beginPath(); g.moveTo(W0 / 2, y - k); g.lineTo(W0 / 2 + k, y); g.lineTo(W0 / 2, y + k); g.lineTo(W0 / 2 - k, y); g.closePath(); g.stroke(); } g.fillStyle = '#5a1420'; g.beginPath(); g.arc(W0 / 2, y, 9, 0, TAU); g.fill(); }
  // 毛足と織り目
  for (let i = 0; i < W0 * H0 / 22; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,0,10,${r() * 0.3})` : `rgba(255,190,160,${r() * 0.22})`; g.fillRect(r() * W0, r() * H0, 2, 3); }
  for (let y = 0; y < H0; y += 5) { g.fillStyle = 'rgba(30,0,8,.14)'; g.fillRect(0, y, W0, 2); }
  g.fillStyle = 'rgba(255,200,150,.08)'; g.fillRect(W0 * 0.34, 0, W0 * 0.32, H0);
}, { roughness: 0.96, depthWrite: true });
// 寄せ木の羅針盤
const compass = (rad) => painted(rad * 2, rad * 2, 170, (g, W0) => {
  const c = W0 / 2, u = W0 / (rad * 2), r = rng(9);
  const disc = (R0, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, R0 * u, 0, TAU); g.fill(); };
  const sector = (a0, a1, r0, r1, col, ga) => {
    g.save(); g.beginPath(); g.arc(c, c, r1 * u, a0, a1); g.arc(c, c, r0 * u, a1, a0, true); g.closePath(); g.fillStyle = col; g.fill(); g.clip();
    g.translate(c, c); g.rotate(ga); for (let i = 0; i < 46; i++) { g.strokeStyle = r() < 0.55 ? `rgba(70,32,12,${0.1 + r() * 0.22})` : `rgba(255,232,190,${r() * 0.2})`; g.lineWidth = 1 + r() * 3; const y = (r() - 0.5) * r1 * 1.5 * u; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(r1 * u * 0.35, y + r() * 14 - 7, r1 * u * 0.65, y + r() * 14 - 7, r1 * u, y + r() * 10 - 5); g.stroke(); }
    g.restore(); g.strokeStyle = 'rgba(45,20,10,.55)'; g.lineWidth = 2.5; g.beginPath(); g.arc(c, c, r1 * u, a0, a1); g.arc(c, c, r0 * u, a1, a0, true); g.closePath(); g.stroke();
  };
  disc(3.1, '#3a2234');
  for (let i = 0; i < 32; i++) sector(i * TAU / 32, (i + 1) * TAU / 32, 2.62, 2.96, i % 2 ? '#8a3c2c' : '#d8b074', (i + 0.5) * TAU / 32 + Math.PI / 2);
  for (let i = 0; i < 16; i++) sector(i * TAU / 16, (i + 1) * TAU / 16, 0, 2.5, i % 2 ? '#e0b878' : '#eccc90', (i + 0.5) * TAU / 16);
  const ray = (a, L, w, c1, c2) => { for (const [s, col] of [[-1, c1], [1, c2]]) { g.fillStyle = col; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * L * u, c + Math.sin(a) * L * u); g.lineTo(c + Math.cos(a + s * 0.5) * w * u, c + Math.sin(a + s * 0.5) * w * u); g.fill(); g.strokeStyle = 'rgba(45,20,10,.5)'; g.lineWidth = 2; g.stroke(); } };
  for (let i = 0; i < 8; i++) ray(i * TAU / 8 + TAU / 16, 1.7, 0.45, '#2a5a7a', '#4a8aa0');
  for (let i = 0; i < 4; i++) ray(i * TAU / 4 + TAU / 8, 2.15, 0.6, '#8a2c28', '#c85040');
  for (let i = 0; i < 4; i++) ray(i * TAU / 4, 2.5, 0.72, '#6a1e24', '#b83c34');
  disc(0.68, '#d8a848'); disc(0.6, '#244e6a');
  for (let i = 0; i < 8; i++) ray(i * TAU / 8, 0.52, 0.17, '#c89838', '#f4dc8a');
  disc(0.13, '#f4dc8a');
}, { roughness: 0.3, metalness: 0.12, depthWrite: true });

function locks(kit) {
  const b = new Bag(), l = new Bag(), { group, anim, world } = kit;
  for (let k = 0; k < 3; k++) {
    const za = GATES[k + 1], zb = GATES[k], zc = (za + zb) / 2, len = zb - za, top = TOPS[k];
    // 奥の壁。欠けた切石を長さと出を変えて積む
    const high = LOW0[k] + 2.8;
    b.box('#857668', -0.25, (top - 2) / 2, zc, 3, top + 2, len); clad(group, '+z', zb, -1.72, 1.22, k ? TOPS[k - 1] - 0.05 : -2, top - 0.02, 60 + k); b.box('#1e3030', 1.254, (high - 2) / 2, zc, 0.02, high + 2, len - 0.05);
    for (let y = 0.55, n = 0; y < top - 0.3; y += 0.7, n++) for (let z = za + 0.06, first = n % 2 ? 0.6 : 1.3; z < zb - 0.3;) {
      const L = Math.min(first, zb - 0.06 - z), d = rr(0.14, 0.21), c = pickc(y < high - 0.3 ? ['#4c6660', '#5e7266', '#44585a', '#566a5a'] : ['#b8aca0', '#c8bcb0', '#aa9d92', '#c2a88c', '#9c948e']);
      stone(b, c, 1.18 + d / 2, y + rr(-0.015, 0.015), z + L / 2, d, rr(0.61, 0.66), L - 0.06);
      z += L; first = rr(0.85, 1.6);
    }
    // 濡れた跡の上の端と、水位の目盛り板
    { const s = wallStain(len - 0.04, top - 0.05, high, 40 + k); s.rotation.y = Math.PI / 2; s.position.set(1.418, (top - 0.05) / 2, zc); group.add(s); }
    for (const z of [za + 2.0, zb - 2.0]) { b.box('#f4f0e4', 1.4, (LOW0[k] - 0.4 + high) / 2, z, 0.05, high - LOW0[k] + 0.4, 0.55);
      for (let i = 0; i <= 8; i++) b.box(i % 4 ? '#1a1a22' : '#e8301f', 1.435, LOW0[k] + i * 0.35, z + (i % 4 ? 0.1 : 0), 0.02, i % 4 ? 0.07 : 0.13, i % 4 ? 0.3 : 0.55); }
    // 水が噴き出す口
    for (const z of [za + 0.9, zb - 0.9]) { stone(b, '#d8ccb4', 1.34, high + 0.74, z, 0.24, 0.18, 0.9); stone(b, '#d8ccb4', 1.34, high + 0.1, z, 0.28, 0.16, 0.9); for (const s of [-0.34, 0.34]) stone(b, '#d8ccb4', 1.34, high + 0.42, z + s, 0.22, 0.46, 0.2); b.box('#141820', 1.4, high + 0.42, z, 0.04, 0.46, 0.5); }
    // 奥の角の高い石の柱。下は濡れた色
    b.box('#b0a498', 5.55, (high + top + 0.3) / 2, za, 0.85, top + 0.3 - high, 1.0); b.box('#4c5c54', 5.55, (high - 2) / 2, za, 0.85, high + 2, 1.0); for (let y = high - 0.55; y > 0; y -= 0.6) { b.box('#34423e', 5.55, y, za, 0.87, 0.07, 1.02); b.box('#34423e', 5.55 + (Math.round(y / 0.6) % 2) * 0.2 - 0.1, y + 0.3, za, 0.08, 0.55, 1.02); }
    b.box('#eef4d8', 5.56, high + 0.03, za, 0.9, 0.1, 1.05); b.box('#e8dcc4', 5.55, top + 0.4, za, 1.05, 0.2, 1.2);
    b.cyl('#2a2a34', 5.55, top + 1.0, za, 0.05, 1.0, 6); l.ball('#ffd58a', 5.55, top + 1.6, za, 0.17, 0.2, 0.17);
    b.box('#d8ccb4', -0.25, top + 0.08, zc, 3.2, 0.18, len + 0.02);
    for (let y = 0.4; y < top; y += 0.5) b.box('#3a3440', 1.32, y, za + 1.1, 0.06, 0.07, 0.5);
    // 手前の低い石の敷居
    b.box('#8e8078', 5.15, (LOW0[k] - 0.3 - 2) / 2, zc, 0.5, LOW0[k] + 1.7, len); b.box('#d8ccb4', 5.15, LOW0[k] - 0.26, zc, 0.6, 0.12, len);
    b.box('#5a5058', 3, -1.4 + (k ? LOW0[k] - 3.2 : 0) / 2, zc, 4, 1.2 + (k ? LOW0[k] - 3.2 : 0), len);
    // 壁の上の街灯、ロープ止め、石の小屋
    for (const z of [za + 1, zb - 1.2]) { b.cyl('#2a2a34', 0.7, top + 0.9, z, 0.05, 1.5, 6); l.ball('#ffd58a', 0.7, top + 1.75, z, 0.17, 0.2, 0.17); b.cone('#2a2a34', 0.7, top + 2.0, z, 0.24, 0.2, 6); }
    person(b, 0.4, top + 0.17, zc + 1.6 - k * 0.6, ['#3a78b0', '#d8402f', '#f4f0e4'][k], '#e8d6a0', 1.6);
  }
  house(b, l, -2.6, TOPS[0], 36, 2.2, 3, 1, '#efe4cc', '#b4462f'); house(b, l, -2.8, TOPS[1], 29, 2.4, 3.2, 2, '#e98a6a', '#8e3b2c'); house(b, l, -2.6, TOPS[2], 22, 2.2, 3, 1, '#f2c65a', '#b4462f');
  b.box('#8c8078', -3, 1.3, 36.6, 2.6, 6.6, 8); b.box('#8c8078', -3, 2.7, 29, 2.6, 9.4, 7); b.box('#8c8078', -3, 4.1, 22, 2.6, 12.2, 7);
  [[32.6, 40.6, 4.6, -2], [25.5, 32.5, 7.4, 4.6], [18.5, 25.5, 10.2, 7.4]].forEach(([za, zb, top, low], i) => {
    clad(group, '+x', -1.7, za, zb, -2, top - 0.05, 70 + i); clad(group, '-x', -4.3, za, zb, -2, top - 0.05, 90 + i); clad(group, '+z', zb, -4.3, -1.7, low, top - 0.05, 75 + i);
    paving(b, -4.25, -1.8, za, zb, top);
    for (let z = za + 0.45; z < zb - 0.3; z += 0.9) stone(b, '#d8ccb4', -1.72, top + 0.04, z, 0.24, 0.16, 0.86);
  });
  // 壁の裏は密林の山。湖の堤の高さまで続く
  const hill = (x, z) => Math.min(11.6, 0.4 + (41 - z) * 0.43 + (-x - 4.4) * 0.14) + (vn(x * 0.3, z * 0.3) - 0.45) * 1.6 - smooth(41, 43.5, z) * 5;
  const bank = (x, z) => { const h = hill(x, z), k = smooth(-35.5, -39.4, x), zs = 19.6 + Math.sin(x * 0.9) * 0.3; return h + (Math.min(h, 9.0 + smooth(zs - 1.1, zs + 1.3, z) * 2.6) - h) * k; };
  land(b, -40, -4.3, 17.6, 43.5, bank, 0.9);
  canopy(b, -39, -4.6, 18, 34, hill, 100, 1.4); canopy(b, -14, -4.6, 34, 42, hill, 42, 1.1);
  for (let i = 0; i < 20; i++) { const x = rr(-12, -5), z = rr(19, 40); tree(b, x, hill(x, z) - 0.2, z, rr(0.7, 1.1), i % 3 === 0 ? 1 : 0); }
  for (const [x, z, h] of [[-9, 36, 4], [-8, 27, 3.5], [-11, 31, 4.5], [-6, 40, 3]]) palm(b, x, hill(x, z), z, h, 0.8);
  group.add(b.mesh(), l.mesh(GLOW(), false));

  outerWall(kit);
  // 水。水面とこちら向きの断面
  const level = [0, 0, 0], clock = [0, 0, 0], drained = (w, k) => k < 2 && (w.shipSeg ?? 0) >= 4;
  const shown = (t, w, k) => { const want = drained(w, k) ? 0 : chamberFill(w, k), dt = Math.min(0.05, Math.max(0, t - clock[k])); clock[k] = t; level[k] += Math.max(-dt * 1.3, Math.min(dt * 1.3, want - level[k])); if (want >= level[k] && !drained(w, k)) level[k] = want; return level[k]; };
  const wm = waterMat({ alpha: 0.82, calm: 1 }), foam = waterMat({ alpha: 0.9, foam: 0.6, calm: 0.5 });
  for (let k = 0; k < 3; k++) {
    const za = GATES[k + 1], zb = GATES[k], g = new THREE.BoxGeometry(3.6, 1, zb - za - 0.1, 6, 1, 8), m = new THREE.Mesh(g, wm);
    g.translate(0, 0.5, 0); m.userData.fx = true; m.position.set(3.05, LOW0[k] - 2, (za + zb) / 2); group.add(m);
    const net = caustic(GATES[k + 1] + 0.1, GATES[k] - 0.1, 1.445, LOW0[k], TOPS[k] - 0.3); group.add(net);
    // うず。水が満ちる間だけ回る
    const sw = new THREE.Group();
    for (const [dx, dz, s] of [[0.85, 2.4, 1], [-0.9, -2.3, 0.8], [1.0, -2.6, 0.6]]) {
      const e = new THREE.Group(); e.position.set(dx, 0, dz);
      for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry((0.2 + i * 0.17) * s, 0.028 * s, 4, 20, Math.PI * 1.5), once('swirl', () => new THREE.MeshBasicMaterial({ color: '#eafcff', transparent: true, opacity: 0.85 }))); t.rotation.set(-Math.PI / 2, 0, i * 2.1); t.userData.fx = true; e.add(t); }
      sw.add(e);
    }
    for (let i = 0; i < 26; i++) { const q = new THREE.Mesh(BALL(0), once('bub', () => new THREE.MeshBasicMaterial({ color: '#e4f8fc', transparent: true, opacity: 0.7, depthWrite: false }))); q.userData.ph = R(); q.position.set(rr(-1.75, 1.75), 0, (R() < 0.5 ? -1 : 1) * rr(2.6, 3.3)); q.userData.fx = true; q.userData.bub = true; sw.add(q); }
    group.add(sw);
    const eb = new Bag(), len = zb - za - 0.2;
    for (const [x, seed] of [[1.82, 1], [1.95, 2], [-1.36, 3], [-1.25, 4]]) for (let z = -len / 2, i = 0; z < len / 2 - 0.15; i++) {
      const l0 = 0.14 + hash(i, seed + k) * (seed % 2 ? 0.55 : 0.24), gap = 0.07 + hash(seed, i + k) * (seed % 2 ? 0.2 : 0.6);
      eb.add(OCT(), '#eafcff', x + (hash(i, seed * 3) - 0.5) * 0.07, 0, z + l0 / 2, 0, (hash(seed, i * 5) - 0.5) * 0.25, 0, seed % 2 ? 0.032 : 0.02, 0.012, l0 / 2); z += l0 + gap; }
    const edge = eb.mesh(once('edge', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.8, depthWrite: false })), false); edge.userData.fx = true; group.add(edge);
    anim.push((t) => { edge.position.set(3.05, m.position.y + m.scale.y + 0.05 + Math.sin(t * 5 + k) * 0.03, (za + zb) / 2 + Math.sin(t * 2.2 + k) * 0.08); });
    if (k < 2) follower(kit, k, (za + zb) / 2, m);
    anim.push((t, w) => {
      const f = shown(t, w, k), lv = LOW0[k] + 2.8 * f, base = LOW0[k] - 2;
      m.scale.y = lv - base; const busy = f > 0.001 && f < 0.999 && !drained(w, k);
      sw.visible = busy; m.material = busy ? foam : wm;
      sw.position.set(3.05, lv + 0.07, (za + zb) / 2);
      net.material.uniforms.uLv.value = lv; net.material.uniforms.uK.value += ((w.ball.z < za || w.ball.z > zb ? 0 : busy ? 1 : f > 0.999 && !drained(w, k) ? 0.5 : 0) - net.material.uniforms.uK.value) * 0.08; net.position.y = lv + 3;
      for (const c of sw.children) if (c.userData.bub) { const p = (t * 1.6 + c.userData.ph) % 1; c.position.y = Math.sin(p * Math.PI) * 0.45; c.scale.setScalar(0.025 + 0.04 * Math.sin(p * Math.PI)); c.scale.y *= 0.5; } else c.rotation.y = -t * 3.2;
    });
  }
  // 水門へ注ぐ水。壁の口と、奥の扉の上から
  for (let k = 0; k < 3; k++) {
    const za = GATES[k + 1], zb = GATES[k], src = LOW0[k] + 3.22, jets = [];
    const jm = pourMat(), fm = once('foamball', () => new THREE.MeshBasicMaterial({ color: '#f8fdff' }));
    const fx = (geo, m) => { const o = new THREE.Mesh(geo, m); o.userData.fx = true; group.add(o); return o; };
    const add = (a, out, r) => jets.push({ j: fx(new THREE.CylinderGeometry(r * 1.25, r * 0.7, 1, 12, 1, true), jm), mist: (() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex(), transparent: true, depthWrite: false, opacity: 0.8 })); s.userData.fx = true; group.add(s); return s; })(), drops: (() => { const m = new THREE.InstancedMesh(BALL(0), fm, 12); m.userData.fx = true; m.frustumCulled = false; group.add(m); return m; })(), a: new THREE.Vector3(...a), out, r });
    for (const z of [za + 0.9, zb - 0.9]) add([1.4, src, z], [0.85, 0, 0], 0.24);
    for (const x of [1.9, 3.05, 4.2]) add([x, Math.min(src + 0.2, TOPS[k] - 0.2), za + 0.2], [0, 0, 0.5], 0.18);
    anim.push((t, w) => {
      const f = chamberFill(w, k), lv = LOW0[k] + 2.8 * f, on = f > 0.001 && f < 0.999 && !drained(w, k);
      for (const o of jets) {
        o.j.visible = o.mist.visible = on; o.drops.visible = on; if (!on) continue;
        const e = v1.set(o.a.x + o.out[0], lv, o.a.z + o.out[2]), d = v2.copy(e).sub(o.a), n = d.length();
        o.mist.position.set(e.x + 0.15, lv + 0.35, e.z); o.mist.scale.setScalar(o.r * (6 + Math.sin(t * 5 + o.a.z) * 0.6));
        o.j.position.copy(o.a).add(e).multiplyScalar(0.5); o.j.scale.y = n; o.j.quaternion.setFromUnitVectors(UP, d.normalize());
        for (let i = 0; i < 12; i++) { const q = D; q.rotation.set(0, 0, 0); const ph = (t * 1.9 + i * 0.37) % 1, a = i * 2.4 + o.a.z;
          if (i < 5) { q.position.copy(o.a).addScaledVector(d, n * ph); q.position.x += Math.cos(a) * o.r; q.position.z += Math.sin(a) * o.r; q.scale.setScalar(0.05 + 0.04 * ph); }
          else { q.position.set(e.x + Math.cos(a) * ph * 0.6, lv + 0.08 + Math.sin(ph * Math.PI) * 0.45, e.z + Math.sin(a) * ph * 0.6); q.scale.setScalar(o.r * (1.1 - ph * 0.8)); } q.updateMatrix(); o.drops.setMatrixAt(i, q.matrix); }
        o.drops.instanceMatrix.needsUpdate = true;
      }
    });
  }
  // 門扉。左右の扉が開く。閉じた扉は上流の水位より少し高い
  GATES.forEach((z, k) => {
    const lo = k ? LOW0[k - 1] - 0.6 : 0, hi = k === 3 ? 10.5 : k ? TOPS[k - 1] - 0.2 : 2.9;
    const leaves = [-1, 1].map((s) => {
      const gb = new Bag(), h = hi - lo, len = 1.9;
      gb.use('iron').box('#6f838c', -s * len / 2, h / 2, 0, len, h, 0.28);
      for (let y = 0.35; y < h; y += 0.7) gb.box('#3e4c56', -s * len / 2, y, 0, len + 0.02, 0.12, 0.34);
      for (let y = 0.35; y < h; y += 0.7) for (let i = 0.16; i < len; i += 0.3) gb.gem('#d4dcde', -s * i, y, 0.19, 0.058);
      for (const i of [0.07, len / 2, len - 0.07]) { gb.box('#93a4ac', -s * i, h / 2, 0.15, 0.14, h, 0.05); for (let y = 0.2; y < h; y += 0.35) gb.gem('#e0e6e6', -s * i, y, 0.2, 0.05); }
      if (k) { const wet = 3.4;
        gb.box('#46585e', -s * len / 2, wet / 2, 0.145, len - 0.02, wet, 0.03); for (let y = 0.35; y < wet; y += 0.7) { gb.box('#2c3a40', -s * len / 2, y, 0.17, len, 0.1, 0.03); for (let i = 0.16; i < len; i += 0.3) gb.gem('#a8babc', -s * i, y, 0.19, 0.05); }
        gb.box('#5f8a48', -s * len / 2, wet - 0.1, 0.18, len, 0.18, 0.03); gb.box('#eef4d8', -s * len / 2, wet + 0.04, 0.19, len, 0.09, 0.03);
        for (let y = 0.5; y < wet; y += 0.45) gb.ball('#9ab8b8', -s * (0.3 + R() * 1.3), y, 0.18, 0.03, 0.1, 0.02); }
      gb.stick('#a8b6bc', [0, 0.2, 0.21], [-s * len, h - 0.2, 0.21], 0.075, 6); gb.use();
      gb.box('#d8ccb4', -s * len / 2, h + 0.07, 0, len, 0.12, 0.46); gb.cyl('#2a2a34', -s * (len - 0.2), h + 0.4, 0, 0.05, 0.55, 5); gb.box('#2a2a34', -s * len / 2, h + 0.65, 0, len - 0.3, 0.05, 0.05);
      const e = new THREE.Group(); e.add(gb.mesh()); { const p = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.04, h - 0.1), once('rustm' , () => new THREE.MeshStandardMaterial({ map: rustTex(), transparent: true, depthWrite: false, roughness: 0.7 }))); p.position.set(-s * len / 2, h / 2, 0.186); p.userData.fx = true; e.add(p); } e.position.set(3.05 + s * 1.9, lo, z); group.add(e); return e;
    });
    let open = k === 0 ? 1 : 0, last = 0;
    anim.push((t, w) => {
      const i = w.shipSeg ?? 0, ship = w.movers.find((m) => m.skin === 'ship');
      const shut = (k === 1 && i >= 4) || (k === 2 && i >= 5);
      const want = k === 0 ? (i === 0 ? 1 : 0) : !shut && (i >= 2 * k || (i === 2 * k - 1 && ship.s > 0.985)) ? 1 : 0;
      const dt = Math.min(0.05, Math.max(0, t - last)); last = t; open += Math.max(-dt * 1.6, Math.min(dt * 1.6, want - open));
      leaves.forEach((e, n) => { const s = n ? 1 : -1; e.rotation.y = -s * open * 1.52; });
    });
  });
  // 壁の上の電気機関車と、船を支える綱
  const rope = new THREE.MeshBasicMaterial({ color: '#f4e4c0' });
  for (const [dz, side] of [[-1.9, 0], [1.9, 1]]) {
    const mb = new Bag(), ml = new Bag();
    mule(mb, ml, 0, 0, 0); const loco = new THREE.Group(); loco.add(mb.mesh(), ml.mesh(GLOW(), false)); group.add(loco);
    const line = new THREE.Mesh(CYL(4), rope); group.add(line);
    anim.push((t, w) => {
      const s = w.movers.find((m) => m.skin === 'ship'), i = w.shipSeg ?? 0, inLock = s.pz < 41.5 && s.pz > 17 && i < 7;
      const z = Math.max(19.5, Math.min(40, s.pz + dz * 1.5)), k = z > 32.5 ? 0 : z > 25.5 ? 1 : 2;
      loco.position.set(0.15, TOPS[k] + 0.17, z);
      line.visible = inLock;
      const a = new THREE.Vector3(0.5, TOPS[k] + 0.7, z), c = new THREE.Vector3(s.px - 1.55, s.py + 0.35, s.pz + dz), v = c.clone().sub(a), n = v.length();
      line.position.copy(a).add(c).multiplyScalar(0.5); line.scale.set(0.035, n, 0.035); line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    });
  }
  flyers(kit, 4, 38, 9, 30, 6, '#f4f4f4', 0.4);
}
// 同じ水門を後から上ってくる小さな蒸気船
function follower(kit, k, z, water) {
  const b = new Bag();
  hullBody(b, { y: 0.66, z: -0.75, len: 5.2, w: 2.1, h: 0.86, bow: 0.36, sheer: 0.14, color: k ? '#2e5a7a' : '#8e2f2a', low: '#3a2a34', trim: '#f4ead2' });
  b.box('#f4f0e4', 0, 1.15, 0.2, 1.3, 0.95, 2); b.box('#b4462f', 0, 1.68, 0.2, 1.45, 0.12, 2.2);
  funnel(b, 0, 1.72, 0.6, 0.3, 1.25); b.cyl('#6a4a32', 0, 2.1, -1.1, 0.05, 1.9, 5); b.box('#d8402f', 0, 2.95, -0.85, 0.04, 0.3, 0.5);
  for (const s of [-0.66, 0.66]) for (let i = -0.6; i <= 0.6; i += 0.4) { b.box('#6a4630', s, 1.2, 0.2 + i, 0.03, 0.4, 0.32); b.box('#ffd58a', s * 1.02, 1.2, 0.2 + i, 0.03, 0.28, 0.2); }
  const g = new THREE.Group(); g.add(b.mesh()); g.visible = false; g.userData.fx = true; kit.group.add(g);
  let p = 0, last = 0;
  kit.anim.push((t, w) => {
    const on = (w.shipSeg ?? 0) >= 4, dt = Math.min(0.05, Math.max(0, t - last)); last = t; p = on ? Math.min(1, p + dt * 1.2) : 0;
    g.visible = p > 0; g.scale.setScalar(Math.min(1, p * 2.5));
    g.position.set(3.05, water.position.y + water.scale.y + 0.05, z + (1 - p) * (1 - p) * 2.4);
  });
}
// 水門の手前の石壁。横から見たときに段の高さがわかる
// 切石積みの面。石ごとに色を変え、上の縁に光、下に影、欠けと苔と水の跡
function ashlar(len, h, waterH, seed) {
  const P = 44;
  return painted(len, h, P, (g, W0, H0) => {
    const r = rng(seed), row = 0.7 * P; g.fillStyle = '#5a5450'; g.fillRect(0, 0, W0, H0);
    for (let y = H0 - row, n = 0; y > -row; y -= row, n++) for (let x = n % 2 ? -0.6 * P : 0; x < W0;) {
      const w = (1.2 + r() * 1.1) * P, v = r() * 34 - 17, wm = r() * 12, t = 2 + r() * 3;
      g.fillStyle = `rgb(${142 + v + wm * 0.6 | 0},${134 + v | 0},${126 + v - wm * 0.4 | 0})`;
      g.beginPath(); g.moveTo(x + 2 + t, y + 2); g.lineTo(x + w - 2 - r() * 6, y + 2 + r() * 2); g.lineTo(x + w - 2, y + 2 + t + r() * 5); g.lineTo(x + w - 2 - r() * 3, y + row - 2); g.lineTo(x + 2 + r() * 6, y + row - 2 - r() * 2); g.lineTo(x + 2, y + row - 3 - t); g.lineTo(x + 2, y + 2 + t); g.fill();
      g.fillStyle = 'rgba(255,232,205,.34)'; g.fillRect(x + 2 + t, y + 2, w - 6 - t, 3);
      g.fillStyle = 'rgba(20,10,20,.36)'; g.fillRect(x + 4, y + row - 6, w - 7, 4); g.fillRect(x + w - 5, y + 6, 3, row - 9);
      for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? `rgba(30,18,24,${r() * 0.3})` : `rgba(255,235,210,${r() * 0.22})`; g.fillRect(x + 3 + r() * (w - 8), y + 5 + r() * (row - 10), 1 + r() * 3, 1 + r() * 3); }
      if (r() < 0.16) { g.strokeStyle = 'rgba(25,14,20,.6)'; g.lineWidth = 1.5; g.beginPath(); const cx = x + r() * w; g.moveTo(cx, y + 2); g.lineTo(cx + r() * 10 - 5, y + row * 0.5); g.lineTo(cx + r() * 14 - 7, y + row - 3); g.stroke(); }
      x += w;
    }
    const Y = (m) => H0 - m * P;
    // 濡れた足元と苔
    const q = g.createLinearGradient(0, Y(waterH), 0, H0); q.addColorStop(0, 'rgba(10,26,28,0)'); q.addColorStop(0.35, 'rgba(10,26,28,.5)'); q.addColorStop(1, 'rgba(8,20,20,.62)'); g.fillStyle = q; g.fillRect(0, Y(waterH), W0, waterH * P);
    for (let i = 0; i < len * 40; i++) { const d = r() * r(); blot(g, r() * W0, Y(d * waterH * 1.4), 2 + r() * 6, r() < 0.3 ? 'rgba(140,180,70,.9)' : 'rgba(64,112,54,.9)'); }
    for (let i = 0; i < len * 3; i++) streak(g, r() * W0, r() < 0.7 ? 0 : r() * H0 * 0.6, 4 + r() * 13, (0.6 + r() * 3) * P, r() < 0.75 ? `rgba(24,20,26,${0.25 + r() * 0.3})` : 'rgba(232,228,214,.3)');
    for (let i = 0; i < len * 1.2; i++) { const x = r() * W0, y = r() * H0 * 0.7; blot(g, x, y, 6 + r() * 16, 'rgba(84,128,56,.6)'); streak(g, x, y, 5 + r() * 8, (0.3 + r()) * P, 'rgba(66,108,50,.55)'); }
  }, { roughness: 0.85 });
}
// 箱の面に切石の絵を貼る。at は面の位置、a0..a1 は面の横の範囲
function clad(group, face, at, a0, a1, y0, y1, seed) {
  const s = ashlar(a1 - a0, y1 - y0, 1.1, seed), mid = (a0 + a1) / 2, out = face[0] === '+' ? 0.012 : -0.012;
  s.material.transparent = false; s.material.depthWrite = true;
  if (face[1] === 'x') { s.rotation.y = face[0] === '+' ? Math.PI / 2 : -Math.PI / 2; s.position.set(at + out, (y0 + y1) / 2, mid); } else { s.rotation.y = face[0] === '+' ? 0 : Math.PI; s.position.set(mid, (y0 + y1) / 2, at + out); }
  group.add(s);
}
// 切石の天端。目地のある敷石と、苔
function paving(b, x0, x1, z0, z1, y) {
  for (let x = x0, i = 0; x < x1 - 0.2; x += 0.78, i++) for (let z = z0 + (i % 2) * 0.4, k = 0; z < z1 - 0.2; z += 0.95, k++) b.use('stone').box(['#b4a48a', '#a8987e', '#beae94', '#9c8e78'][(i * 3 + k * 5) % 4], x + 0.37, y + 0.012, Math.min(z + 0.45, z1 - 0.3), 0.72, 0.024, 0.87).use();
  for (let i = 0, n = (z1 - z0) * 1.3; i < n; i++) b.use('turf').ball(['#56763a', '#6c8840', '#44622e'][i % 3], x0 + (i % 2 ? 0.05 : x1 - x0 - 0.05), y + 0.02, z0 + hash(i, x0) * (z1 - z0), 0.08 + hash(i, 3) * 0.14, 0.05, 0.1 + hash(i, 4) * 0.3).use();
}
function outerWall(kit) {
  const b = new Bag(), { group, anim, world } = kit, FOOT = -1.8, X = 5.42;
  const SEG = { 1: 'bc', 2: 'abged', 6: 'afgedc', 7: 'abc', 8: 'abcdefg' };
  const bar = { a: [0, 1, 1, 0], g: [0, 0, 1, 0], d: [0, -1, 1, 0], b: [0.5, 0.5, 0, 1], c: [0.5, -0.5, 0, 1], f: [-0.5, 0.5, 0, 1], e: [-0.5, -0.5, 0, 1] };
  const digit = (n, y, z) => { for (const q of SEG[n]) { const [u, v, hor] = bar[q]; b.box('#2a2230', X + 0.1, y + v * 0.75, z - u * 0.85, 0.08, hor ? 0.24 : 0.99, hor ? 1.09 : 0.24); b.box('#fff6d8', X + 0.16, y + v * 0.75, z - u * 0.85, 0.06, hor ? 0.13 : 0.88, hor ? 0.98 : 0.13); } };
  for (let k = 0; k < 3; k++) {
    const za = GATES[k + 1], zb = GATES[k], zc = (za + zb) / 2, len = zb - za, top = LOW0[k] - 0.32;
    { const s = ashlar(len, top - FOOT, 1.3, 60 + k); s.rotation.y = Math.PI / 2; s.position.set(X + 0.012, (top + FOOT) / 2, zc); group.add(s); }
    for (let i = 0; i < 12; i++) { const y = FOOT + 0.3 + Math.floor(R() * (top - FOOT - 0.4) / 0.56) * 0.56; stone(b, pickc(['#8a7a78', '#97857c', '#7c6e70']), X, y, rr(za + 1.6, zb - 0.6), 0.16, 0.44, rr(0.6, 1.2)); }
    for (let z = za + 0.4; z < zb - 0.2; z += 0.9) stone(b, '#e8dcc4', X + 0.06, top + 0.03, z, 0.22, 0.2, 0.86);
    for (let i = 0; i < 9; i++) b.ball(pickc(['#4a7e38', '#5f8a48', '#2f6638']), X, i < 6 ? FOOT + rr(0.1, 0.5) : rr(FOOT + 0.5, top), rr(za + 0.3, zb - 0.3), 0.07, rr(0.12, 0.32), rr(0.2, 0.55), 0, 0);
    // はしご
    for (const dz of [-0.28, 0.28]) b.box('#2a2a34', X + 0.14, (FOOT + top + 0.5) / 2, za + 0.85 + dz, 0.07, top + 0.5 - FOOT, 0.07);
    for (let y = FOOT + 0.3; y < top + 0.4; y += 0.35) b.box('#c9a13c', X + 0.14, y, za + 0.85, 0.05, 0.05, 0.56);
    // 水面の高さ(メートル)
    const num = String([8, 17, 26][k]), ny = Math.max(FOOT + 1.55, top - 1.35);
    [...num].forEach((c, i) => digit(+c, ny, zc - (i - (num.length - 1) / 2) * 1.5));
  }
  // 壁の足元の地面と、港の護岸
  b.box('#5a6a40', 19.6, FOOT - 0.5, 29, 28.4, 1, 23.4); b.box('#8c8078', 19.6, -0.1, 40.75, 28.4, 3.4, 0.4);
  // 曳き舟の機関車の線路と、草のむら
  for (const x of [7.3, 8.1]) b.box('#8a8a92', x, FOOT + 0.09, 29, 0.08, 0.07, 23);
  for (let z = 18; z < 40.4; z += 0.75) b.box('#4a3428', 7.7, FOOT + 0.04, z, 1.25, 0.05, 0.24);
  b.box('#b8a684', 6.25, FOOT + 0.02, 29, 1.0, 0.04, 23);
  // 脇の用水池
  group.add(sheetOfWater(9, 33.8, 17.7, 40.6, FOOT + 0.06, {}));
  b.box('#b8a684', 8.95, FOOT + 0.08, 29.1, 0.3, 0.2, 22.8);
  for (let i = 0; i < 12; i++) fern(b, rr(5.8, 9), FOOT, rr(18.5, 40), rr(0.6, 1));
  person(b, 6.6, FOOT, 36.8, '#d8402f', '#e8d6a0', 1.6); person(b, 6.4, FOOT, 27.4, '#f4f0e4', '#8a5c34', 1.4);
  group.add(b.mesh());
  // 横から見る間、玉の位置を示す光の輪
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.strokeStyle = '#fff2a0'; c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 48, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,190,60,0.55)'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 58, 0, TAU); c.stroke();
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  ring.userData.fx = true; ring.renderOrder = 20; group.add(ring);
  anim.push((t, w) => { ring.visible = REVEAL > 0.3; ring.position.set(w.ball.x, w.ball.y, w.ball.z); ring.scale.setScalar(1.7 + Math.sin(t * 8) * 0.2); });
}
function mule(b, l, x, y, z) {
  const soft = (c, px, py, pz, w, h, d, r) => { const g = bevelBox(w, h, d, r); b.push(piece(g, c, px, py, pz), c); g.dispose(); };
  soft('#3a444c', x, y + 0.27, z, 0.78, 0.18, 1.46, 0.06);
  b.cyl('#8c98a0', x, y + 0.57, z - 0.33, 0.3, 0.8, 18, Math.PI / 2); for (const d of [-0.66, -0.34, -0.02]) b.cyl('#c9a13c', x, y + 0.57, z + d, 0.315, 0.05, 18, Math.PI / 2);
  b.ball('#59646e', x, y + 0.57, z - 0.74, 0.25, 0.25, 0.1);
  soft('#59646e', x, y + 0.72, z + 0.33, 0.72, 0.72, 0.66, 0.14); soft('#a8432f', x, y + 1.12, z + 0.33, 0.86, 0.12, 0.8, 0.055);
  for (const s of [-1, 1]) { b.box('#d8ccb4', x + s * 0.362, y + 0.84, z + 0.33, 0.02, 0.32, 0.4); b.box('#2a3a4a', x + s * 0.374, y + 0.84, z + 0.33, 0.02, 0.24, 0.32); b.box('#d8ccb4', x + s * 0.386, y + 0.84, z + 0.33, 0.014, 0.24, 0.035);
    b.box('#d8ccb4', x, y + 0.86, z + 0.33 + s * 0.332, 0.5, 0.3, 0.02); b.box('#2a3a4a', x, y + 0.86, z + 0.33 + s * 0.344, 0.42, 0.22, 0.02); b.box('#d8ccb4', x, y + 0.86, z + 0.33 + s * 0.356, 0.035, 0.22, 0.014); }
  l.box('#ffe9a0', x, y + 0.86, z + 0.69, 0.14, 0.1, 0.02); l.ball('#ffe9a0', x, y + 0.57, z - 0.85, 0.09);
  for (const sx of [-0.42, 0.42]) for (const sz of [-0.46, 0, 0.46]) { b.cyl('#2a2a34', x + sx, y + 0.17, z + sz, 0.19, 0.09, 14, 0, 0, Math.PI / 2); b.cyl('#c9a13c', x + sx * 1.14, y + 0.17, z + sz, 0.07, 0.03, 10, 0, 0, Math.PI / 2); b.box('#8a8a92', x + sx * 1.13, y + 0.17, z + sz, 0.015, 0.3, 0.035); b.box('#8a8a92', x + sx * 1.13, y + 0.17, z + sz, 0.015, 0.035, 0.3); }
  b.box('#8a8a92', x - 0.48, y + 0.17, z, 0.03, 0.05, 0.92); b.box('#8a8a92', x + 0.48, y + 0.17, z, 0.03, 0.05, 0.92);
  b.taper('#3a3a44', x, y + 0.96, z - 0.55, 0.08, 0.34, 1.35, 14); b.cyl('#22222a', x, y + 1.15, z - 0.55, 0.13, 0.06, 14); b.ball('#c9a13c', x, y + 0.86, z - 0.2, 0.11, 0.13, 0.11);
}

const LILY = () => once('lily', () => {
  const pos = [], n = 18, at = (i, r, y) => { const a = 0.35 + i / n * (TAU - 0.55); return [Math.cos(a) * r, y + (i % 2 ? 0.01 : 0), Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) { const c = [0, -0.02, 0], a = at(i, 0.68, 0), d = at(i + 1, 0.68, 0), e = at(i, 1, 0.07), f = at(i + 1, 1, 0.07); pos.push(...c, ...d, ...a, ...a, ...d, ...f, ...a, ...f, ...e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
});
function lake(kit) {
  const b = new Bag(), { group, anim } = kit;
  const sheet = sheetOfWater(-62, 6.2, -16, 20.4, LAKEW, {});
  { const p = sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) + sheet.position.x > -39.8 && p.getZ(i) + sheet.position.z > 18.4) p.setZ(i, 18.4 - sheet.position.z); }
  group.add(sheet);
  // 湖をせき止める堤(港側)
  for (const [x0, x1] of [[-40, -4.5]]) { b.box('#8c8078', (x0 + x1) / 2, 3.9, 18.2, x1 - x0, 11.8, 0.6); b.box('#b8aca0', (x0 + x1) / 2, 9.9, 17.9, x1 - x0, 0.3, 1.2); }
  clad(group, '+z', 18.5, -40, -30, 4, 9.75, 80); clad(group, '-x', -40, 17.9, 18.5, 4, 9.75, 81);
  for (let x = -39.5; x < -30; x += 1.05) stone(b, ['#d8ccb4', '#c8bcb0'][Math.round(x) & 1], x, 10.02, 18.15, 0.98, 0.14, 0.8);
  // 湖の西の手前の岸
  const west = (x, z) => { const zs = 19 + Math.sin(x * 0.42) * 0.6 + Math.sin(x * 1.13 + 2) * 0.2 + smooth(-42, -39.5, x) * 0.5; return 10.22 + (vn(x * 0.9, z * 0.9) - 0.5) * 0.22 + smooth(zs - 1.1, zs + 1.1, z) * (1.35 + (vn(x * 0.3, z * 0.3) - 0.5) * 0.9) + clamp01((z - 20) * 0.14) * 0.9; };
  land(b, -74, -39.5, 17.8, 34, west, 0.75);
  canopy(b, -66, -41, 18.5, 28, west, 65, 1.2);
  clad(group, '+x', -39.5, 18.4, 34, 4, 10.25, 83);
  for (let i = 0; i < 28; i++) { const t = hash(i, 11), x = i < 18 ? -39.6 - hash(i, 3) * 2.6 : -39.55 - hash(i, 3) * 0.7, z = i < 18 ? 17.9 + t * 3 : 20 + t * 13; rock(b, ['#8a8474', '#a09680', '#6e6c60'][i % 3], x, 10.2, z, 0.35 + hash(i, 5) * 0.55, 0.25 + hash(i, 6) * 0.35, 0.35 + hash(i, 7) * 0.55); if (i % 2) clump(b, ['#2c6044', '#3f7c4c', '#5a8e4e'][i % 3], x - 0.3, 10.55, z + 0.2, 0.5, 0.36, 0.5); }
  for (let i = 0; i < 8; i++) clump(b, ['#3f7c4c', '#5a8e4e', '#2c6044'][i % 3], -40.3 + hash(i, 31) * 1.5, 10.35, 17.9 + hash(i, 32) * 2.4, 0.35 + hash(i, 33) * 0.3, 0.3, 0.35);
  for (let i = 0; i < 16; i++) { const x = -39.7 + hash(i, 21) * 6.5, z = 17.95 + hash(i, 22) * 0.3; clump(b, ['#3f7c4c', '#5a8e4e', '#2c6044'][i % 3], x, 10.08, z, 0.22 + hash(i, 23) * 0.3, 0.2, 0.24); }
  // 湖の外側は、水門の段に沿って下る密林の斜面
  const crest = (z) => 10.05 - 3.85 * smooth(14, 18, z) - 2.3 * smooth(23.5, 27.5, z) - 2.1 * smooth(30.5, 34.5, z) - 2.2 * smooth(40, 43, z);
  const east = (x, z) => Math.max(2.5 + vn(x * 0.4, z * 0.4) * 1.2, crest(z) - Math.pow(Math.max(0, x - 6.9), 1.15) * 0.62 + (vn(x * 0.45, z * 0.4) - 0.5) * 1.5 * smooth(6.6, 9, x));
  const side = new Bag(), CUT = 17.5;
  land(b, 6.35, 21, -22, CUT, east, 1.0); land(side, 6.35, 21, CUT, 43, east, 1.0); land(b, 21, 34, -10, CUT, east, 2.2); land(side, 21, 34, CUT, 42, east, 2.2);
  for (let x = 6.35; x < 33.6; x += 0.8) { const h = east(x + 0.4, CUT); for (let y = -1.8, i = 0; y < h - 0.05; y += 1.1, i++) { const t = Math.min(1.1, h - y); b.box(['#7a4a34', '#a8744a', '#8a5a40'][i % 3], x + 0.4, y + t / 2, CUT - 0.14, 0.82, t, 0.26); } }
  // 水門の上の端の堰。無いと湖の下に空が抜ける
  b.box('#8c8078', 6.1, 3.85, 14.8, 0.45, 11.8, 6.4); clad(group, '+x', 6.325, 11.6, 17.6, -2, 9.72, 82); clad(group, '+x', 6.6, 17.6, 18.3, -2, 9.72, 83); clad(group, '+z', 18.3, 4.9, 6.6, -2, 9.72, 84);
  b.box('#8c8078', 5.75, 3.85, 17.95, 1.7, 11.8, 0.7); b.box('#d8ccb4', 5.75, 9.8, 17.95, 1.8, 0.16, 0.8);
  canopy(b, 7.4, 17, -16, CUT, east, 250, 1.0); canopy(side, 7.4, 17, CUT + 0.5, 40, east, 160, 1.0);
  for (let i = 0; i < 44; i++) fern(b, 6.8 + rr(-0.2, 0.4), east(6.9, 0) - 0.05, rr(-15, 12), rr(0.5, 0.9));
  for (let i = 0; i < 26; i++) { const x = rr(8, 14), z = rr(17, 39); tree(side, x, east(x, z) - 0.4, z, rr(0.45, 0.7), i % 2); }
  for (const [x, z, h] of [[8.2, 37, 2], [9, 28.5, 2.4], [8.4, 12, 1.8], [10, -4, 2.6]]) palm(z > CUT ? side : b, x, east(x, z), z, h, 0.7);
  const slope = side.mesh(); group.add(slope); anim.push(() => { slope.position.y = -REVEAL * 17; slope.visible = REVEAL < 0.98; });
  // 湖の向こう(-z)の丘と、下りの水門の脇の谷
  const south = (x, z) => { const d = -16 - z, far = 9.85 + Math.min(4.2, d * 0.42), near = 9.75 - d * 0.25, q = smooth(-38, -28, x); return near + (far - near) * q + (vn(x * 0.3, z * 0.35) - 0.5) * 1.8 * smooth(0, 3, d) - smooth(-38, -44, z) * 7; };
  land(b, -46.8, 9, -44, -15.9, south, 0.9);
  canopy(b, -46, 7, -27, -16.5, south, 170, 1.2);
  canopy(b, -46, -36, -41, -30, south, 60);
  for (let i = 0; i < 34; i++) { const x = rr(-45, 4), z = rr(-24, -17); tree(b, x, south(x, z) - 0.3, z, rr(0.5, 0.9), i % 3 ? 1 : 0); }
  for (const [x, z] of [[-45, -20], [-44, -33], [-18, -17.5], [-2, -18]]) palm(b, x, south(x, z), z, rr(2, 3), 0.8);
  b.box('#8c8078', -49.5, 2.6, -24.5, 4.8, 9.4, 16.8); clad(group, '+x', -47.1, -32.9, -16.1, -2, 7.3, 85); clad(group, '-z', -32.9, -51.9, -47.1, -2, 7.3, 86); clad(group, '+z', -16.1, -51.9, -47.1, -2, 7.3, 87);
  for (let i = 0; i < 46; i++) { const x = rr(-39, -5); tree(b, x, rr(4, 9.2), 18.6, rr(0.45, 0.8), i % 2); }
  // 道の奥(-z)に重なる密林の島。奥ほど暗く高く
  const isle = (x, z, r, h, n, tone) => { shoreDisc(x, z, r * 1.1, 8, 12); b.taper('#5a4a34', x, LAKEW - 1, z, r * 1.15, 2, 0.95, 22); b.use('turf').taper('#4a7040', x, LAKEW + 0.1, z, r, 0.45, 0.82, 26).use(); b.taper('#8a744e', x, LAKEW - 0.01, z, r * 1.04, 0.14, 0.97, 26); for (let i = 0, m = Math.round(r * r * 3); i < m; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / m) * r * 0.79; tuft(b, x + Math.cos(a) * d, LAKEW + 0.29, z + Math.sin(a) * d, 0.24 + hash(i, r) * 0.2, ['#4c8a40', '#769c44', '#3a7040'][i % 3], 4); } for (let i = 0, m = Math.round(r * 5); i < m; i++) { const a = (i + R() * 0.7) / m * TAU, qx = x + Math.cos(a) * r * 1.07, qz = z + Math.sin(a) * r * 1.07; if (i % 2) stone(b, pickc(['#7a6e5c', '#938670', '#5e5a4c']), qx, LAKEW + 0.02, qz, rr(0.25, 0.6), rr(0.15, 0.32), rr(0.25, 0.55)); else tuft(b, qx, LAKEW, qz, rr(0.5, 0.85), pickc(['#6aa83c', '#9abc48']), 6); } for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 0.8; tree(b, x + Math.cos(a) * d, LAKEW + 0.1, z + Math.sin(a) * d, rr(0.6, 1.15) * h, tone); } for (let i = 0; i < n / 2; i++) { const a = R() * TAU; fern(b, x + Math.cos(a) * r * 0.95, LAKEW + 0.2, z + Math.sin(a) * r * 0.95, rr(0.8, 1.3)); } };
  isle(0.5, -0.5, 3, 1.0, 14, 0); isle(-8, 0, 2.6, 1.1, 11, 2); isle(-14.5, 1.2, 3.2, 1.0, 13, 0); isle(-24, -0.5, 3.6, 1.2, 16, 1); isle(-33, 1.5, 3, 1.0, 13, 0); isle(-6, -10, 4, 1.4, 14, 1); isle(-20, -12, 5, 1.6, 18, 1); isle(-36, -9, 4.5, 1.5, 16, 1);
  for (const [x, z, h] of [[-2, 2.6, 3.6], [-12.6, 3.6, 3], [-22, 2.8, 4], [-30, 2, 3], [2.8, 1.6, 2.8]]) palm(b, x, LAKEW + 0.1, z, h, 1.0, rr(0.6, 2.2));
  // 桟橋や島の縁の草花
  for (let i = 0; i < 14; i++) { fern(b, rr(-18.6, -13.4), 10.4, rr(7.1, 7.6), 0.8); fern(b, rr(-35.6, -30.4), 10.4, rr(7.1, 7.6), 0.8); }
  for (const [x, z] of [[-15, 12.2], [-17.6, 12], [-32, 12.2], [-34.5, 12], [1.6, 6.4], [4.8, 6.6]]) flowers(b, x, LAKEW + 0.05, z, 8, 0.7);
  // すいれん
  for (let i = 0; i < 46; i++) { const x = rr(-34, 6), z = rr(12.6, 17); const lr = rr(0.25, 0.55); b.add(LILY(), pickc(['#4a9a48', '#6ab84e', '#3a8a48', '#86b040']), x, LAKEW + 0.04, z, 0, R() * TAU, 0, lr, 1, lr); b.add(LILY(), '#b4d870', x, LAKEW + 0.045, z, 0, R() * TAU, 0, lr * 0.22, 0.4, lr * 0.22); if (R() < 0.3) b.cone(pickc(['#ff8ac0', '#ffffff']), x, LAKEW + 0.15, z, 0.15, 0.2, 7, Math.PI); }
  // 沈んだ森の枯れ木(湖になる前の木)
  for (const [x, z] of [[-11, 13.5], [-20, 14.5], [-26, 13], [-9, 5], [-27, 4.6], [3, 12.4], [-38, 14]]) { const h = rr(1, 2.6); b.stick('#8a7a68', [x, LAKEW - 0.5, z], [x + rr(-0.3, 0.3), LAKEW + h, z], 0.16, 6, 0.3); for (let i = 0; i < 3; i++) b.stick('#8a7a68', [x, LAKEW + h * rr(0.4, 0.8), z], [x + rr(-0.8, 0.8), LAKEW + h * rr(0.7, 1.2), z + rr(-0.5, 0.5)], 0.06, 4, 0.3); }
  // オオハシ、サル、ワニの仲間
  toucan(b, -9, LAKEW + 1.7, 5, 0.9); toucan(b, -26, LAKEW + 1.9, 13, 2.4); toucan(b, -13.6, 10.45, 7.3, 0.4); monkey(b, -20, LAKEW + 1.6, 14.5); monkey(b, -30.6, 10.45, 7.3);
  // ナマケモノのぶら下がる枝(小ネタ)
  b.stick('#6a4a32', [-19.6, LAKEW, 5.2], [-19.4, 13.6, 5.4], 0.24, 7, 0.6); b.stick('#6a4a32', [-19.4, 13.3, 5.4], [-16.6, 13.6, 6.6], 0.13, 6, 0.7);
  for (let i = 0; i < 5; i++) clump(b, '#3f7c4c', -19.4 + rr(-0.9, 0.9), 13.9 + rr(0, 0.5), 5.4 + rr(-0.9, 0.9), rr(0.7, 1.0), 0.55, 0.8);
  group.add(b.mesh());
  const sl = new THREE.Group(), s = new Bag(), arm = new Bag();
  s.ball('#9a8468', 0, -0.62, 0, 0.42, 0.3, 0.3); s.ball('#d8c4a0', 0.5, -0.55, 0.06, 0.24); for (const q of [-0.09, 0.12]) { s.ball('#4a3626', 0.66, -0.53, 0.06 + q, 0.07, 0.04, 0.09); s.ball('#111111', 0.72, -0.53, 0.06 + q, 0.035); } s.ball('#3a2a22', 0.74, -0.62, 0.07, 0.04);
  for (const q of [-0.3, 0.28]) s.stick('#9a8468', [q, -0.55, 0], [q * 0.8, 0, 0], 0.09, 5);
  arm.stick('#9a8468', [0, 0, 0], [0.25, 0.55, 0.3], 0.09, 5); for (const q of [-0.05, 0.05, 0.14]) arm.stick('#e8e0d0', [0.25, 0.55, 0.3], [0.3 + q, 0.72, 0.32], 0.022, 3, 0.3);
  const am = arm.mesh(); am.position.set(0.15, -0.55, 0.2); sl.add(s.mesh(), am); sl.position.set(-17.8, 13.45, 6.1); sl.scale.setScalar(1.25); group.add(sl);
  anim.push((t) => { am.rotation.x = Math.sin(t * 1.1) * 0.4; am.rotation.z = Math.sin(t * 1.1) * 0.5; sl.rotation.x = Math.sin(t * 0.6) * 0.05; });
  // カモの親子。船のあとを泳ぐ(小ネタ)
  for (let i = 0; i < 4; i++) { const d = new THREE.Group(), db = new Bag(); duck(db, 0, 0, 0, i ? 0.2 : 0.38, -Math.PI / 2); d.add(db.mesh()); group.add(d); anim.push((t) => { const x = -4 - ((t * 0.5) % 22) + i * 0.6; d.position.set(x, LAKEW - 0.05 + Math.sin(t * 3 + i) * 0.02, 13.4 + Math.sin(x + i) * 0.2); }); }
  flyers(kit, 5, -20, 16, 0, 9, '#e8463a', 0.45); flyers(kit, 3, -10, 15, -6, 6, '#3aa0e8', 0.5);
}

function cut(kit) {
  const b = new Bag(), { group, anim } = kit;
  // 掘割。奥は段々に削った地層、西の端は水へ低くなる
  const cap = (x) => 10.55 + Math.max(0, x + 46.3) * 0.5;
  [11.22, 12.15, 13.05, 13.9, 14.6].forEach((h, k) => {
    const front = (x) => 4.6 - k * 1.7 + (vn(x * 0.6, k * 9) - 0.5) * (k ? 0.7 : 0.15);
    const top = (x) => Math.min(h + (vn(x * 0.4, k * 3) - 0.5) * (k ? 0.45 : 0), cap(x));
    const xe = -34.5 - k * 0.5, end = (x) => Math.pow(smooth(xe - 3.2, xe, x), 2);
    strata(b, -46.4, xe, (x) => front(x) - end(x) * 1.1, (x) => 4.6 - (k + 1) * 1.7 - 0.45, (x) => top(x) - end(x) * (top(x) - (k ? 10.45 : 9.75)), k ? 10.4 : 8.8, ['#9c6a4c', '#a87c58', '#8e5c44', '#b08a64'], 22);
    for (let i = 0; i < 26; i++) { const x = rr(-45.5, xe - 2), z = front(x) - rr(0.05, 1.5); b.use('stone').ball(pickc(['#a08a70', '#806a58', '#b89c78']), x, top(x) + 0.02, z, rr(0.05, 0.12), rr(0.04, 0.08), rr(0.05, 0.12), i, 0).use(); }
    for (let i = 0; i < 9 + k * 2; i++) { const x = rr(-45.5, -35.5), z = front(x) - rr(0.25, 1.2); if (k) b.ball(pickc(['#8a4a34', '#a8744a', '#7a4030']), x, top(x) + 0.05, z, rr(0.1, 0.3), rr(0.08, 0.2), rr(0.1, 0.3), R() * 3, 0); }
    for (let i = 0; i < 4; i++) { const x = -44.6 + i * 2.3 + hash(i, k) * 1.4; if (k) { orePile(b, x, top(x - 0.01) - 0.02, front(x) - 0.22, 0.55, 0.3, 0.3, k * 9 + i); } }
    if (k > 1) for (let i = 0; i < 4; i++) { const x = rr(-45, -36); fern(b, x, top(x), front(x) - rr(0.2, 1.2), rr(0.7, 1.1)); }
  });
  for (const z of [0.45, -0.15]) b.box('#4a4450', -40, 13.14, z - 0.3, 8, 0.09, 0.09);
  for (let x = -43.8; x < -36; x += 0.7) b.box('#4a3224', x, 13.08, -0.15, 0.22, 0.07, 0.95);
  for (let i = 0; i < 46; i++) { const x = rr(-46, -35), z = rr(-3.8, -1.2), r = rr(0.3, 0.65); if (x < -42.5 || z < -2.6) clump(b, pickc(['#2c6044', '#3f7c4c', '#265248', '#688a3e']), x, Math.min(cap(x), 14.4) + r * 0.45, z, r * 1.3, r, r * 1.3); }
  person(b, -38.6, 12.12, 2.2, '#e8a23a', '#8a5c34', 1.2); person(b, -43, 12.0, 2.3, '#f4f0e4', '#8a5c34', 4);
  // 掘っていない山。密林が画面の外へ続く
  const back = (x, z) => Math.min(cap(x) + 0.3, 15.2) - smooth(-9, -17, z) * 3.5 + (vn(x * 0.35, z * 0.35) - 0.5) * 1.6;
  land(b, -46.6, -32, -17, -3.9, back, 1.1);
  canopy(b, -46, -33, -16, -4, back, 160);
  const tail = (x, z) => 12.6 - (x + 35) * 0.55 - Math.max(0, z + 4) * 0.55 + (vn(x * 0.4, z * 0.4) - 0.5);
  land(b, -35.4, -26, -17, 3, tail, 1.1);
  canopy(b, -35, -28, -16, 2, tail, 110, 0.9, 10.1);
  // 手前は赤土の段になって水へ下りる
  [[12.0, 13.1, 10.24], [13.1, 14.4, 10.08], [14.4, 15.6, 9.93]].forEach(([za, zb, h], i) => {
    const front = (x) => zb + (vn(x * 0.5, i * 7) - 0.5) * 0.9;
    const xa = -53.4 + i * 0.8, xe = -35.2 - i * 0.6, end = (x) => Math.pow(Math.max(smooth(xe - 2.6, xe, x), smooth(xa + 2.6, xa, x)), 2);
    strata(b, xa, xe, (x) => front(x) - end(x) * 1.0, (x) => za - 0.6, (x) => h + (vn(x * 0.7, i) - 0.5) * 0.12 - end(x) * (h - 9.75), 8.6, ['#80543e', '#72483a', '#8a5c42'], 52);
    b.box('#3a2a20', (xa + xe) / 2, 9.93, zb - 0.02, xe - xa - 4.5, 0.12, 0.1);
    for (let n = 0; n < 9; n++) fern(b, rr(-52, -36), h - 0.05, zb - rr(0, 0.6), rr(0.5, 0.9));
  });
  for (let i = 0; i < 26; i++) b.ball(pickc(['#6a3a2a', '#8a5a40', '#7a6a60']), rr(-53, -36), 10.12 + rr(-0.1, 0.08), rr(12.2, 15.6), rr(0.16, 0.4), rr(0.1, 0.25), rr(0.16, 0.4), R() * 3, 0);
  for (const x of [-52, -44, -38]) palm(b, x, 9.9, 15, rr(0.9, 1.2), 0.3);
  for (const [x, z] of [[-42, 13], [-49, 13.4]]) { person(b, x, 10.2, z, '#e8a23a', '#8a5c34', 2.8); b.stick('#8a5c34', [x + 0.2, 10.5, z - 0.2], [x + 0.8, 11.2, z - 0.4], 0.04, 4); b.box('#59646e', x + 0.82, 11.2, z - 0.4, 0.4, 0.09, 0.09); }
  // 土を運ぶ線路と貨車の列、蒸気ショベル
  for (const z of [3.4, 4.2]) b.box('#4a4450', -40.3, 11.33, z, 9.4, 0.1, 0.1);
  for (let x = -44.9; x < -35.6; x += 0.7) b.box('#4a3224', x, 11.25, 3.8, 0.25, 0.08, 1.2);
  person(b, -40.8, 10.4, 7.4, '#f4f0e4', '#e8d6a0', 0.2); person(b, -45.6, 10.4, 11.6, '#3a78b0'); person(b, -38.2, 10.4, 11.7, '#d8402f');
  for (const [x, z] of [[-39, 7.3], [-47, 11.6]]) { b.stick('#8a5c34', [x, 10.4, z], [x + 0.4, 11.3, z], 0.04, 4); b.box('#59646e', x + 0.02, 10.45, z, 0.25, 0.08, 0.2); }
  // 亡くなった人を悼む花と石
  b.box('#c8c4bc', -45, 10.95, 7.25, 0.8, 1.1, 0.22); b.cyl('#c8c4bc', -45, 11.5, 7.25, 0.4, 0.22, 12, Math.PI / 2); b.box('#9a968e', -45, 10.47, 7.35, 1.1, 0.14, 0.55);
  flowers(b, -45, 10.45, 7.6, 16, 0.45); flowers(b, -44.3, 10.4, 7.3, 6, 0.25);
  group.add(b.mesh());
  const car = (x0, k) => { const g = new THREE.Group(), c = new Bag(); if (!k) { c.box('#3a3a44', 0, 0.45, 0, 1.5, 0.6, 0.75); c.cyl('#2a2a34', 0.35, 0.65, 0, 0.36, 0.9, 10, 0, 0, Math.PI / 2); c.cyl('#2a2a34', 0.6, 1.15, 0, 0.12, 0.45, 8); c.box('#c8452f', -0.5, 1.0, 0, 0.55, 0.6, 0.8); } else { c.box('#7a5a40', 0, 0.55, 0, 1.3, 0.45, 0.8); orePile(c, 0, 0.8, 0, 0.56, 0.34, 0.36, x0 + k * 7); } for (const sx of [-0.45, 0.45]) for (const sz of [-0.4, 0.4]) c.cyl('#1a1a22', sx, 0.2, sz, 0.2, 0.08, 9, Math.PI / 2); g.add(c.mesh()); group.add(g); anim.push((t) => { const x = ((t * 1.1 + k * 1.6) % 20) - 55; g.position.set(x, 11.36, 3.8); g.visible = x > -44.6 && x < -36; }); };
  for (let k = 0; k < 6; k++) car(0, k === 5 ? 0 : k + 1);
  const smoke = []; for (let i = 0; i < 10; i++) { const q = smokePuff(); group.add(q); smoke.push(q); }
  anim.push((t) => smoke.forEach((q, i) => { const p = (t * 0.5 + i / 10) % 1, x = ((t * 1.1 + 5 * 1.6) % 20) - 55; q.visible = x > -44.6 && x < -36; q.position.set(x + 0.6 - p * 1.8, 12.7 + p * 2.2, 3.9 - p * 0.4); q.scale.setScalar(0.45 + p * 1.4); q.material.opacity = Math.min(1, p * 6) * (1 - p) * 0.8; }));
  // 蒸気ショベル
  const sb = new Bag(); sb.box('#4a4450', 0, 0.3, 0, 2.2, 0.4, 1.3); sb.box('#c8452f', -0.4, 1.0, 0, 1.3, 1.0, 1.2); sb.box('#2a2a34', -0.4, 1.58, 0, 1.45, 0.14, 1.34); sb.cyl('#2a2a34', -0.8, 2.0, 0, 0.16, 0.8, 8);
  const sh = new THREE.Group(); sh.add(sb.mesh()); const jib = new THREE.Group(), jb = new Bag(); jb.stick('#3a3a44', [0, 0, 0], [1.9, 1.5, 0], 0.12, 5); jb.stick('#c9a13c', [1.9, 1.5, 0], [2.2, 0.1, 0], 0.07, 4); jb.box('#59646e', 2.25, -0.1, 0, 0.6, 0.45, 0.6); orePile(jb, 2.25, 0.14, 0, 0.27, 0.27, 0.22, 9); jib.add(jb.mesh()); jib.position.set(0.3, 1.1, 0); sh.add(jib); sh.position.set(-38, 13.05, -0.1); sh.rotation.y = -0.5; group.add(sh);
  anim.push((t) => { jib.rotation.z = Math.sin(t * 0.9) * 0.3 - 0.05; jib.rotation.y = Math.sin(t * 0.45) * 0.5; });
}

const fallMat = () => once('fall', () => new THREE.ShaderMaterial({ uniforms: { uT: W.uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'attribute float aW;varying vec2 vU;varying float vS;void main(){vU=uv;vS=aW;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float uT;varying vec2 vU;varying float vS;
${NOISE}
void main(){float x=vU.x*vS,d=vU.y;
float a=n(vec2(x*9.,d*2.2-uT*3.4)),b=n(vec2(x*23.+5.,d*4.6-uT*5.6)),c0=n(vec2(x*4.+9.,d*.9-uT*1.6));
float f=smoothstep(.34,.76,a*.6+b*.4);
vec3 c=mix(vec3(.17,.46,.56),vec3(.55,.82,.87),smoothstep(.3,.7,c0));c=mix(c,vec3(.96,1.,1.),f*.92);
float lip=exp(-pow((d-.14)*14.,2.));c=mix(c,vec3(.93,1.,1.),lip*.85);
float foot=smoothstep(.74,.98,d+(b-.5)*.22);c=mix(c,vec3(.98,1.,1.),foot);
float edge=smoothstep(0.,.16,vU.x+(a-.5)*.14)*smoothstep(1.,.84,vU.x+(b-.5)*.14);
gl_FragColor=vec4(c,clamp(.62+.34*f+lip*.3+foot*.3,0.,1.)*edge);
#include <colorspace_fragment>
}` }));
function falls(kit, z0) {
  const { group, anim } = kit, path = (v) => { if (v < 0.2) { const a = v / 0.2 * Math.PI / 2; return [-55.75 + 0.5 * Math.sin(a), 13.18 - 0.45 * (1 - Math.cos(a))]; } const t = (v - 0.2) / 0.8; return [-55.25 + t * t * 0.85, 12.73 - t * 2.82]; };
  for (const [w, out, dz, len] of [[1.9, 0, 0, 1], [0.8, 0.14, -0.42, 0.98], [0.55, 0.24, 0.5, 1]]) {
    const g = new THREE.PlaneGeometry(1, 1, 8, 20), p = g.attributes.position, uv = g.attributes.uv, aw = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = (0.5 - p.getY(i)) * len, [x, y] = path(v), bulge = (1 - 4 * u * u) * 0.16; p.setXYZ(i, x + out + bulge + Math.sin(u * 11 + out * 9) * 0.04, y, z0 + dz + u * w * (0.82 + v * 0.42)); uv.setXY(i, u + 0.5, v); aw[i] = w; }
    g.setAttribute('aW', new THREE.BufferAttribute(aw, 1)); const m = new THREE.Mesh(g, fallMat()); m.userData.fx = true; m.renderOrder = 1 + out; group.add(m);
  }
  const foamM = () => new THREE.MeshBasicMaterial({ color: '#eefcff', transparent: true, depthWrite: false });
  const rings = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 4, 30).rotateX(Math.PI / 2), foamM()); m.userData.fx = true; m.position.set(-54.35, LAKEW + 0.05, z0); group.add(m); return m; });
  const foot = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), color: '#ffffff', transparent: true, depthWrite: false })); s.userData.fx = true; group.add(s); foot.push(s); }
  const n = 46, drops = new THREE.InstancedMesh(BALL(0), foamM(), n), o = new THREE.Object3D(); drops.userData.fx = true; drops.frustumCulled = false; group.add(drops);
  anim.push((t) => {
    rings.forEach((m, i) => { const p = (t * 0.55 + i / 4) % 1, r = 0.45 + p * 1.25; m.scale.set(r * 0.8, 1, r * 1.15); m.material.opacity = (1 - p) * 0.75; });
    foot.forEach((s, i) => { const z = (i / 8 - 0.5) * 2.5, b = Math.sin(t * 5 + i * 2.3); s.position.set(-54.35 + (i % 3) * 0.14, LAKEW + 0.14 + b * 0.05, z0 + z); s.scale.setScalar(0.62 + (i % 2) * 0.2 + b * 0.09); });
    for (let i = 0; i < n; i++) { const p = (t * 1.5 + hash(i, 5)) % 1, a = (hash(i, 9) - 0.5) * 3.4, z = (hash(i, 2) - 0.5) * 2.3; o.position.set(-54.4 + Math.cos(a) * p * 0.75, LAKEW + Math.sin(p * Math.PI) * (0.25 + hash(i, 7) * 0.5), z0 + z + Math.sin(a) * p * 0.6); o.scale.setScalar(0.045 * (1 - p * 0.6)); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); }
    drops.instanceMatrix.needsUpdate = true;
  });
}

function orePile(b, x, y, z, rx, rz, h, seed = 1) {
  const tones = ['#a86a44', '#8a4e34', '#c0875a', '#70544a'];
  b.use('stone');
  for (let i = 0; i < 30; i++) { const t = i / 30, ring = (1 - t * 0.85), a = i * 2.4 + seed, d = Math.sqrt(hash(i, seed + 3)) * ring, s = 0.085 + hash(i, seed + 5) * 0.055;
    b.add(OCT(), tones[Math.floor(hash(i, seed + 7) * 4)], x + Math.cos(a) * d * rx, y + t * t * h + h * 0.18 * (1 - d), z + Math.sin(a) * d * rz, hash(i, 1) * 3, hash(i, 2) * 3, 0, s * 1.15, s * 0.85, s); }
  b.use();
}
function squall(kit) {
  const b = new Bag(), { group, anim, world } = kit;
  // 板道の下の杭と、奥(-x)の暗い密林と滝
  for (let z = -9; z < 6; z += 2.5) for (const x of [-51.7, -47.3]) b.cyl('#4a3a30', x, 9.6, z, 0.15, 1.6, 6);
  const wood = (x, z) => 9.4 + (-55.4 - x) * 0.5 - Math.max(0, -16 - z) * 0.2 + (vn(x * 0.35, z * 0.35) - 0.5) * 1.8 * smooth(-55.4, -58, x) - smooth(9, 14, z) * 4;
  land(b, -70, -55.4, -46, 14, wood, 1.2, 0.8);
  canopy(b, -63, -55.8, -40, 11, wood, 160, 1.25);
  for (let i = 0; i < 30; i++) { const x = rr(-61, -56), z = rr(-15, 8); tree(b, x, wood(x, z) - 0.3, z, rr(0.6, 1.1), 1); }
  for (let i = 0; i < 24; i++) fern(b, rr(-56, -54.4), 11.4, rr(-15, 5), rr(1, 1.6));
  for (const [x, z] of [[-54.6, -12], [-55.2, 1], [-54.8, -3]]) palm(b, x, 11.3, z, rr(2.5, 3.5), 1.3, 0.1);
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, side = i < 34, y = side ? 9.7 + Math.floor(i / 2) % 9 * 0.45 : 13.3 + rr(-0.1, 0.25), z = -7.5 + (side ? s * rr(1.05, 1.75) : rr(-1.3, 1.3)), x = -55.75 - rr(0, 0.45);
    rock(b, pickc(['#6e6a60', '#82796a', '#57564e', '#90846e']), x, y, z, rr(0.6, 1.1), rr(0.4, 0.75), rr(0.55, 1.15));
    if (i % 2 === 0 || !side) clump(b, pickc(['#3f7a3a', '#5a9a40', '#2f6a44']), x + 0.4, y + 0.3, z + s * 0.2, rr(0.25, 0.42), 0.2, rr(0.25, 0.42)); }
  b.box('#2e3a34', -55.9, 11.4, -7.5, 0.6, 3.6, 2.2);
  group.add(b.mesh());
  falls(kit, -7.5);
  const mists = [[13.2, -7.5, 1], [9.8, -8.2, 1.8], [9.7, -7.2, 2.1], [9.9, -6.6, 1.5], [10.5, -7.8, 1.3]].map(([y, z, r]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex(), transparent: true, depthWrite: false, opacity: 0.7 })); s.userData.fx = true; s.position.set(-54.5, y, z); group.add(s); return [s, r]; });
  anim.push((t) => mists.forEach(([s, r], i) => s.scale.setScalar(r * (1 + Math.sin(t * 2.2 + i * 1.7) * 0.07))));
  // 突風を知らせる吹き流し(風下へなびく)
  const GUST = kit.world.stage.geo.GUST;
  for (const z of [3.5, -2, -7.5]) {
    const pb = new Bag(); pb.cyl('#e8dcc4', -51.8, 11.6, z, 0.06, 2.4, 6); group.add(pb.mesh());
    const flag = new THREE.Group(), segs = [];
    for (let i = 0; i < 5; i++) { const fb = new Bag(); fb.box(i % 2 ? '#f4f0e4' : '#e8402f', 0.14, 0, 0, 0.28, 0.42 - i * 0.05, 0.04); const m = fb.mesh(M2(), false), h = new THREE.Group(); h.add(m); h.position.x = i ? 0.28 : 0; (i ? segs[i - 1] : flag).add(h); segs.push(h); }
    flag.position.set(-51.8, 12.6, z); group.add(flag);
    anim.push((t, w) => { const g = GUST(w.t); segs.forEach((s, i) => { s.rotation.z = (1 - g) * (i ? -0.12 : -1.2) + Math.sin(t * (6 + g * 10) - i) * 0.12 * (0.3 + g); s.rotation.y = Math.sin(t * 7 - i * 1.3) * 0.25 * (0.3 + g); }); });
  }
  // 雨。玉がスコールの区間にいるときだけ降る
  const n = 620, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.016, 0.55, 0.016), new THREE.MeshBasicMaterial({ color: '#dcecff', transparent: true, opacity: 0.55, depthWrite: false }), n), o = new THREE.Object3D();
  const drops = Array.from({ length: n }, () => [rr(-60, -40), R(), rr(-17, 9)]); rain.userData.fx = true; rain.frustumCulled = false; group.add(rain);
  anim.push((t, w) => {
    const bx = w.ball.x, bz = w.ball.z; rain.visible = bx < -42 && bz < 8 && bz > -22;
    if (!rain.visible) return;
    const g = GUST(w.t);
    drops.forEach(([x, p, z], i) => { const q = (p + t * 1.5) % 1; o.position.set(x + q * (1 + g * 3) - 1 - g, 19 - q * 10, z); o.rotation.set(0, 0, 0.12 + g * 0.38); o.updateMatrix(); rain.setMatrixAt(i, o.matrix); });
    rain.instanceMatrix.needsUpdate = true;
  });
}

function down(kit) {
  const b = new Bag(), l = new Bag(), { group, anim } = kit;
  // 下りの水門。奥の高い壁と段
  const step = (z0, z1, top) => { const zc = (z0 + z1) / 2, len = z1 - z0; b.box('#9c8f86', -54.6, (top - 2) / 2, zc, 3, top + 2, len); b.box('#d8ccb4', -54.6, top + 0.08, zc, 3.2, 0.18, len);
    clad(group, '+x', -53.1, z0, z1, -2, top - 0.02, 100 + Math.round(top * 3)); clad(group, '-z', z0, -56.1, -53.1, -2, top - 0.02, 130 + Math.round(top * 3)); clad(group, '+z', z1, -56.1, -53.1, -2, top - 0.02, 160 + Math.round(top * 3));
    paving(b, -55.95, -53.3, z0, z1, top + 0.17);
    for (let z = z0 + 0.45; z < z1 - 0.3; z += 0.9) stone(b, '#d8ccb4', -53.05, top + 0.1, z, 0.24, 0.2, 0.86); };
  step(-22, -16, 11.6); step(-28, -22, 10.2); step(-33, -28, 9); step(-37, -33, 8.6); step(-43, -37, 6.2);
  for (const [z, y] of [[-18, 11.6], [-25, 10.2], [-30, 9], [-40, 6.2]]) { b.cyl('#2a2a34', -53.6, y + 0.9, z, 0.05, 1.5, 6); l.ball('#ffd58a', -53.6, y + 1.75, z, 0.18, 0.22, 0.18); b.cone('#2a2a34', -53.6, y + 2.0, z, 0.25, 0.2, 6); }
  mule(b, l, -54.4, 10.35, -25); mule(b, l, -54.4, 11.75, -19.5);
  // 下り坂の機関車の線路。坂の床が一面の板にならないように
  { const a = Math.atan(2.6 / 12), y = (z) => 7.8 + (z + 28) / 12 * 2.6 + 0.012;
    for (let z = -27.6; z < -16.2; z += 0.62) b.box('#5a3a2a', -49.5, y(z), z, 2.7, 0.012, 0.2, -a);
    for (const dx of [-0.95, 0.95]) b.box('#4a4a58', -49.5 + dx, y(-22) + 0.012, -22, 0.12, 0.02, 12 / Math.cos(a) - 0.2, -a);
    for (const dx of [-2.15, 2.15]) b.box('#f2c65a', -49.5 + dx, y(-22), -22, 0.22, 0.014, 12 / Math.cos(a) - 0.2, -a); }
  // 居眠りする機関車の係(小ネタ)
  person(b, -53.5, 10.3, -23.6, '#3a78b0', '#e8d6a0', 1.4, 0.95);
  house(b, l, -55.3, 9.2, -31, 2, 2.8, 2, '#f2c65a', '#b4462f');
  // 手前側の水門の下の土台と、下の水
  b.box('#8e8078', -44.6, 0.3, -35, 0.5, 4.6, 4); b.box('#d8ccb4', -44.6, 2.66, -35, 0.6, 0.12, 4);
  b.box('#6a5a58', -49.5, -0.4, -35, 9.6, 3.2, 4);
  group.add(b.mesh(), l.mesh(GLOW(), false));
  const wm = waterMat({ alpha: 0.82 }), foam = waterMat({ alpha: 0.9, foam: 0.3 }), g = new THREE.BoxGeometry(8.2, 1, 3.9, 10, 1, 6), col = new THREE.Mesh(g, wm);
  g.translate(0, 0.5, 0); col.userData.fx = true; col.position.set(-49, 1.2, -35); group.add(col);
  anim.push((t, w) => { const r = w.movers.find((m) => m.skin === 'raft'); col.scale.y = r.py - 0.45 - 1.2; col.material = r.going ? foam : wm; });
  // 下りきった水門の門扉
  for (const [z, hi, key] of [[-32.9, 7.55, 0], [-37.1, 7.55, 1]]) {
    const leaves = [-1, 1].map((s) => { const gb = new Bag(), h = hi - 2; gb.box('#4a5a62', -s * 1.05, h / 2, 0, 2.1, h, 0.25); for (let y = 0.5; y < h; y += 0.8) gb.box('#2a343c', -s * 1.05, y, 0, 2.12, 0.1, 0.31); const e = new THREE.Group(); e.add(gb.mesh()); e.position.set(-49.5 + s * 3.9, 2, z); group.add(e); return e; });
    let open = 0, last = 0;
    anim.push((t, w) => { const r = w.movers.find((m) => m.skin === 'raft'), want = !r.going && r.s === key ? 1 : 0, dt = Math.min(0.05, Math.max(0, t - last)); last = t; open += Math.max(-dt * 1.4, Math.min(dt * 1.4, want - open));
      leaves.forEach((e, n) => { const s = n ? 1 : -1; e.position.x = -49.5 + s * (2.1 + open * 1.9); e.visible = true; e.scale.y = 1 - open * (n ? 0.8 : 0.3); e.scale.x = 1 - open * 0.7; }); });
  }
}

function west(kit) {
  const b = new Bag(), l = new Bag(), iso = new Bag(), { group, anim } = kit;
  group.add(sheetOfWater(-80, -24, -96, -36.8, WEST, {})); group.add(sheetOfWater(-130, -80, -130, -36.8, WEST, {}), sheetOfWater(-80, -24, -130, -96, WEST, {}));
  // 桟橋の杭と飾り
  for (let z = -61; z < -47; z += 2.6) for (const x of [-55.8, -43.2]) b.cyl('#5a3e2e', x, 1.2, z, 0.2, 2.8, 7);
  for (const z of [-60.5, -55, -50]) for (const x of [-55.6, -43.4]) { b.cyl('#2a2a34', x, 3.5, z, 0.06, 1.7, 6); l.ball('#ffc46e', x, 4.45, z, 0.2, 0.26, 0.2); b.cone('#2a2a34', x, 4.75, z, 0.28, 0.2, 6); }
  for (let z = -60; z < -52; z += 1.2) { barrel(b, -55.2, 2.6, z + 4); }
  crate(b, -44, 2.6, -57.6, 0.8); crate(b, -44.2, 2.6, -56.6, 0.55); bananas(b, -44, 3.45, -57.6);
  person(b, -54.6, 2.6, -57, '#f4f0e4', '#8a5c34', 1); person(b, -54.4, 2.6, -55.6, '#d8402f', '#e8d6a0', 1.3, 0.7); person(b, -44.6, 2.6, -60, '#3a78b0', '#e8d6a0', -0.8);
  // ペリカン
  for (const [x, z, ry] of [[-55.8, -61, 0.6], [-43.2, -53, -1.2], [-55.8, -48.2, 1]]) { const f = [Math.sin(ry), Math.cos(ry)], y = 2.75; b.ball('#e8dcd0', x, y + 0.45, z, 0.32, 0.3, 0.45, ry); b.stick('#e8dcd0', [x + f[0] * 0.25, y + 0.55, z + f[1] * 0.25], [x + f[0] * 0.35, y + 1.05, z + f[1] * 0.35], 0.09, 5); b.ball('#e8dcd0', x + f[0] * 0.38, y + 1.1, z + f[1] * 0.38, 0.14); b.stick('#e89a3a', [x + f[0] * 0.45, y + 1.08, z + f[1] * 0.45], [x + f[0] * 1.0, y + 0.8, z + f[1] * 1.0], 0.11, 5, 0.2); }
  // 渡ってきた蒸気船が桟橋の脇で灯をともす
  hullBody(b, { x: -60.3, y: 3.18, z: -56.1, len: 11.2, w: 3.15, h: 1.6, bow: 0.3, stern: 0.16, sheer: 0.28, color: '#2a2a38', low: '#9a3a2c', trim: '#f4ead2' });
  for (let z = -57.6; z <= -51; z += 0.55) b.cyl('#f4ead2', -58.82, 3.42, z, 0.03, 0.5, 6); b.box('#8a5c34', -58.82, 3.68, -54.3, 0.07, 0.07, 6.7);
  for (let z = -55.2; z < -52.5; z += 0.6) b.box('#6a4630', -59.59, 3.95, z, 0.03, 0.54, 0.44);
  b.box('#f4ead2', -60.6, 3.85, -54, 2, 1.3, 3.2); b.box('#c8452f', -60.6, 4.55, -54, 2.3, 0.14, 3.5); for (let z = -55.2; z < -52.5; z += 0.6) l.box('#ffd58a', -59.57, 3.95, z, 0.03, 0.4, 0.32);
  for (let z = -58; z < -50.5; z += 0.9) l.ball('#ffd58a', -58.78, 2.5, z, 0.05, 0.14, 0.14);
  funnel(b, -60.6, 4.6, -54.6, 0.4, 1.8); b.cyl('#8a5c34', -60.3, 4.9, -58, 0.06, 3.6, 6);
  for (let i = 0; i < 9; i++) b.cone(['#e8402f', '#ffd84a', '#3a78b0', '#f4f0e4'][i % 4], -60.3, 6.4 - i * 0.33, -57.8 + i * 0.4, 0.14, 0.32, 3, Math.PI);
  // 吊りランプの列
  for (const x of [-55.6, -43.4]) for (let z = -60; z < -50.5; z += 0.62) l.ball(pickc(['#ffd84a', '#ff7a5a', '#fff0c0']), x, 4.2 - Math.sin(((z + 60.5) % 5.2) / 5.2 * Math.PI) * 0.45, z, 0.075);
  const pool = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,170,80,.75)'], [0.35, 'rgba(255,150,60,.34)'], [1, 'rgba(255,120,40,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 });
  for (const z of [-60.5, -55, -50]) for (const x of [-54.7, -44.3]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), pool); q.position.set(x, 2.625, z); q.userData.fx = true; group.add(q); }
  const lamps = [[-54.9, -59], [-44.1, -59], [-54.9, -51], [-44.1, -51]].map(([x, z]) => { const p = new THREE.PointLight('#ffa850', 0, 9, 1.4); p.position.set(x, 4.3, z); group.add(p); return p; });
  anim.push((t) => { const d = W.uDusk.value; pool.opacity = d * (0.62 + Math.sin(t * 1.1) * 0.03); lamps.forEach((p, i) => { p.intensity = d * 7 * (1 + Math.sin(t * 1.3 + i * 1.9) * 0.05); }); });
  // 網の束と魚のかご
  for (const [x, z] of [[-45, -52], [-53.6, -60]]) { for (let i = 0; i < 3; i++) b.add(prim('coil', () => new THREE.TorusGeometry(0.36, 0.08, 5, 14)), '#e8d6a0', x, 2.66 + i * 0.1, z, Math.PI / 2, 0, 0, 1 - i * 0.2, 1 - i * 0.2, 1); b.taper('#b8834c', x + 0.9, 2.8, z, 0.34, 0.4, 1.25, 9); for (let i = 0; i < 6; i++) b.ball(pickc(['#8ac0d8', '#e8a0a0', '#d8d8e8']), x + 0.9 + rr(-0.22, 0.22), 3.05, z + rr(-0.22, 0.22), 0.07, 0.06, 0.2, R() * 3); }
  // 沖の島と岬。夕日を背に影絵になる
  const mound = (x, z, r, h, c) => {
    for (const [dx, dz, k, j] of [[0, 0, 1, 1], [0.6, 0.22, 0.68, 0.62], [-0.55, -0.1, 0.55, 0.45]]) {
      const g = piece(prim('dome', () => new THREE.SphereGeometry(1, 26, 8, 0, TAU, 0, Math.PI / 2)), c, 0, 0, 0), p = g.attributes.position, col = g.attributes.color, low = C('#141228'), top = C(c).multiplyScalar(0.3).lerp(C('#2e3050'), 0.5), q = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), n = 1 + (vn(px * 3 + x, pz * 3 + py * 2 + z) - 0.5) * 0.55; p.setXYZ(i, x + dx * r + px * r * k * n, WEST - 0.15 + py * h * j * n * 0.62, z + dz * r + pz * r * k * n); q.copy(low).lerp(top, py * py).toArray(col.array, i * 3); }
      g.computeVertexNormals(); b.push(g, c);
      for (let i = 0; i < 12; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 0.75, s = rr(0.3, 0.6) * k; clump(b, pickc(['#241c38', '#32223e', '#46283e']), x + dx * r + Math.cos(a) * d * r * k, WEST - 0.1 + Math.sqrt(1 - d * d) * h * j * 0.95, z + dz * r + Math.sin(a) * d * r * k, s, s * 0.8, s); }
    }
  };
  // 島の上の木の輪かくと、岸の家の灯り
  const isleTrees = (x, z, r, h, seed) => {
    for (let i = 0; i < 30; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 30) * 1.02, s = 0.3 + hash(i, seed) * 0.26, px = x + Math.cos(a) * d * r, pz = z + Math.sin(a) * d * r, py = WEST + 0.05 + Math.sqrt(Math.max(0, 1.1 - d * d)) * h * 0.55;
      if (i % 4 === 1) { const h = 0.9 + s * 1.6, lx = Math.cos(i * 1.7) * 0.3, lz = Math.sin(i * 1.7) * 0.3, top = [px + lx, py - 0.3 + h, pz + lz], d = { pos: [], nrm: [], sh: [], uv: [] }; iso.stick('#6a4a40', [px, py - 0.3, pz], top, 0.09, 4, 0.7); for (let k = 0; k < 7; k++) frond(d, k / 7 * TAU + i, 1.0 + s, 0.7, 1.15, 0.34, 3); stamp(iso, d, i % 8 === 1 ? '#5a6a38' : '#34503c', ...top, 0, 1, 1, 1); continue; }
      iso.stick('#3a2430', [px, py - 0.4, pz], [px, py + s * 1.3, pz], 0.09, 5);
      clump(iso, ['#22362c', '#2e4430', '#263a36'][i % 3], px, py + s * 1.7, pz, s * 1.3, s * 1.1, s * 1.3);
      clump(iso, ['#e8884a', '#c8a24a', '#e0685a', '#8aa048'][i % 4], px - s * 0.3, py + s * 2.6, pz - s * 0.3, s * 0.85, s * 0.6, s * 0.85);
      if (i % 7 === 0) iso.cone('#24403a', px, py + s * 3, pz, s * 0.75, s * 2.4, 7); }
    for (let i = 0; i < 11; i++) { const a = Math.PI / 4 + (hash(i, seed + 4) - 0.5) * 2.4, d = 1.1 + hash(i, seed) * 0.08, px = x + Math.cos(a) * d * r, pz = z + Math.sin(a) * d * r, py = WEST + 0.18 + hash(seed, i) * 0.35;
      if (i % 4 === 0) { b.box('#3a2840', px, py + 0.15, pz, 0.55, 0.45, 0.55); b.cone('#5a2c34', px, py + 0.6, pz, 0.5, 0.45, 4, 0, Math.PI / 4); l.box('#ffc46e', px + 0.285, py + 0.16, pz, 0.02, 0.18, 0.18); l.box('#ffc46e', px, py + 0.16, pz + 0.285, 0.18, 0.18, 0.02); } else l.ball(i % 2 ? '#ffd58a' : '#ff9a58', px, py, pz, 0.12); }
  };
  [[-68, -61, 3.5, 2.4], [-52, -65.6, 2.9, 1.25], [-30, -98, 6, 4], [-28, -66, 4, 2.6], [-64, -46, 4, 3.2]].forEach(([x, z, r, h], i) => isleTrees(x, z, r, h, i + 2));
  mound(-68, -61, 3.5, 2.6, '#5a3a52'); mound(-52, -65.6, 2.9, 1.25, '#6a4258'); mound(-30, -98, 6, 4, '#74485c'); mound(-28, -66, 4, 2.6, '#6a4258'); mound(-64, -46, 4, 3.2, '#4a3448');
  for (const [x, z] of [[-64, -44], [-66, -49], [-61.5, -42]]) palm(b, x, 3, z, 3.4, 1.2);
  group.add(iso.mesh(undefined, false));
  group.add(b.mesh(), l.mesh(GLOW(), false));
  boat(kit, -63, WEST, -58, 1.5, '#3a2436', '#c85a48', 0.7); boat(kit, -48, WEST, -76, 1.3, '#3a2436', '#d87a50', -0.3); boat(kit, -34, WEST, -54, 0.9, '#3a2436', null, 1);
  flyers(kit, 7, -54, 9, -62, 8, '#4a3040', 0.25);
}

/* ---- 動くもの ---- */
function movers(m, kit) {
  const g = new THREE.Group(), { anim } = kit, follow = () => anim.push(() => g.position.set(m.px, m.py, m.pz));
  if (m.skin === 'ship') {
    const b = new Bag(), l = new Bag();
    hullBody(b, { y: -0.14, z: -0.83, len: 6.36, w: 3.55, h: 0.94, bow: 0.3, stern: 0.09, tail: 0.8, color: '#2a2a38', low: '#9a3a2c', trim: '#d8b878', deck: '#8a5c3c' });
    for (const s of [-1.8, 1.8]) { for (let z = -1.6; z <= 1.6; z += 0.8) b.add(prim('port', () => new THREE.TorusGeometry(0.13, 0.03, 5, 12)), '#c9a13c', s, -0.55, z, 0, Math.PI / 2, 0); for (let z = -2.1; z <= 2.1; z += 0.6) b.ball('#8a8a92', s * 1.01, -0.27, z, 0.025); }
    for (let x = -1.45; x < 1.5; x += 0.42) b.box(Math.round(x / 0.42) % 2 ? '#6a4630' : '#5c3c2a', x + 0.05, -0.1, 0, 0.4, 0.14, 3.95);
    for (let z = -1.6; z <= 1.6; z += 0.8) { l.ball('#ffe9a0', 1.77, -0.55, z, 0.09, 0.14, 0.14); }
    for (const s of [-1.68, 1.68]) { for (let z = -1.95; z <= 2; z += 0.65) b.cyl('#f4ead2', s, 0.22, z, 0.045, 0.55, 6); b.box('#8a5c34', s, 0.52, 0, 0.1, 0.09, 4.05); b.box('#f4ead2', s, 0.24, 0, 0.03, 0.03, 4); }
    for (const [x, z] of [[1.75, 0.9], [1.75, -0.9]]) { b.add(prim('ring', () => new THREE.TorusGeometry(0.22, 0.07, 6, 14)), '#e8402f', x + 0.05, 0.2, z, 0, Math.PI / 2, 0); }
    // 船首の操舵室と煙突は道の外(奥)に置く
    b.box('#f4ead2', -0.35, 0.3, -2.65, 1.5, 0.95, 0.8); b.box('#c8452f', -0.35, 0.86, -2.65, 1.75, 0.14, 1.0); for (const x of [-0.85, -0.35, 0.15]) l.box('#ffd58a', x, 0.42, -2.23, 0.3, 0.3, 0.02);
    funnel(b, -0.75, 0.86, -2.75, 0.27, 1.3);
    for (const x of [-0.85, -0.35, 0.15]) { b.box('#6a4630', x, 0.42, -2.245, 0.4, 0.42, 0.02); b.box('#6a4630', x, 0.42, -2.21, 0.3, 0.03, 0.02); b.box('#6a4630', x, 0.42, -2.21, 0.03, 0.3, 0.02); }
    b.cyl('#8a5c34', 0.9, 1.2, -2.5, 0.05, 2.6, 6); b.box('#d8402f', 1.15, 2.3, -2.5, 0.5, 0.3, 0.03);
    // 船首の犬
    b.ball('#c98a4a', 0.75, 0.1, -2.6, 0.22, 0.24, 0.3); b.ball('#c98a4a', 0.75, 0.45, -2.82, 0.19); b.ball('#5a3a26', 0.62, 0.55, -2.78, 0.07, 0.13, 0.07); b.ball('#5a3a26', 0.9, 0.55, -2.78, 0.07, 0.13, 0.07); b.ball('#1a1a22', 0.75, 0.42, -3.01, 0.05);
    person(b, -1.45, -0.05, -2.3, '#f4f0e4', '#2a3a5a', 0.9, 0.9);
    g.add(b.mesh(), l.mesh(GLOW(), false));
    const tail = new Bag(); tail.stick('#c98a4a', [0, 0, 0], [0, 0.35, 0.15], 0.06, 4, 0.5); const tm = tail.mesh(); tm.position.set(0.75, 0.25, -2.34); g.add(tm);
    const puffs = []; for (let i = 0; i < 9; i++) { const q = smokePuff(); g.add(q); puffs.push(q); }
    anim.push((t) => { tm.rotation.z = Math.sin(t * 9) * 0.6; puffs.forEach((q, i) => { const p = (t * 0.45 + i / 9) % 1; q.position.set(-0.75 - p * 1.2 + Math.sin(i * 3) * p * 0.4, 2.4 + p * 2.4, -2.75 + p * 1.0); q.scale.setScalar(0.5 + p * 1.5); q.material.opacity = Math.min(1, p * 6) * (1 - p) * 0.8; }); });
    follow(); return g;
  }
  if (m.skin === 'croc') {
    const b = new Bag(), green = '#4f7a3a', dark = '#355a2c', belly = '#c9c07a';
    b.box(green, 0, -0.28, 0, 3.3, 0.55, 2.35); b.box(belly, 0, -0.55, 0, 3.0, 0.2, 2.1);
    for (let x = -1.35; x <= 1.4; x += 0.55) for (let z = -0.75; z <= 0.8; z += 0.5) b.box(Math.round((x + z) * 2) % 2 ? '#5a8a40' : '#538040', x, -0.02, z, 0.5, 0.06, 0.44);
    for (const s of [-1.12, 1.12]) for (let x = -1.3; x <= 1.35; x += 0.44) b.cone(dark, x, 0.16, s, 0.2, 0.42, 4);
    // 尾
    let px = 1.6; for (let i = 0; i < 5; i++) { const w = 1.6 - i * 0.3; b.box(i % 2 ? green : '#487234', px + 0.3, -0.3 - i * 0.03, Math.sin(i) * 0.15, 0.62, 0.45 - i * 0.06, w); b.cone(dark, px + 0.3, 0.0 - i * 0.05, Math.sin(i) * 0.15, 0.17, 0.35, 4); px += 0.55; }
    for (const [x, z] of [[-1.2, 1.35], [-1.2, -1.35], [1.1, 1.35], [1.1, -1.35]]) { b.box(dark, x, -0.45, z, 0.5, 0.25, 0.55); for (const q of [-0.16, 0, 0.16]) b.cone('#e8e0c8', x - 0.3, -0.5, z + q, 0.05, 0.16, 4, 0, 0, Math.PI / 2); }
    g.add(b.mesh());
    const jaws = [], mk = (up) => { const j = new Bag(); if (up) { j.box(green, -0.85, 0.12, 0, 1.7, 0.28, 1.05); j.ball(green, -1.65, 0.16, 0, 0.3, 0.2, 0.48); for (const s of [-0.34, 0.34]) { j.ball(green, -0.25, 0.4, s, 0.24); j.ball('#ffe04a', -0.36, 0.46, s * 1.12, 0.14); j.ball('#111111', -0.47, 0.48, s * 1.18, 0.07); j.ball(dark, -1.65, 0.34, s * 0.6, 0.08); } for (let x = -1.6; x < -0.2; x += 0.24) for (const s of [-0.48, 0.48]) j.cone('#fdf8e8', x, -0.08, s, 0.06, 0.17, 4, Math.PI); } else { j.box(belly, -0.8, -0.14, 0, 1.6, 0.18, 0.95); j.box('#d86a6a', -0.75, -0.03, 0, 1.4, 0.04, 0.7); for (let x = -1.5; x < -0.2; x += 0.3) for (const s of [-0.42, 0.42]) j.cone('#fdf8e8', x, 0.03, s, 0.05, 0.14, 4); } const o = j.mesh(); o.position.set(-1.65, -0.28, 0); g.add(o); jaws.push(o); };
    mk(true); mk(false);
    anim.push((t) => { const p = (t % 7) / 7, open = !m.going && p > 0.6 ? Math.sin((p - 0.6) / 0.4 * Math.PI) : 0; jaws[0].rotation.z = -open * 0.55; });
    follow(); return g;
  }
  if (m.skin === 'raft') {
    const b = new Bag();
    for (let x = -1.45; x < 1.5; x += 0.42) b.cyl(Math.round(x / 0.42) % 2 ? '#6a4228' : '#5c3822', x + 0.05, -0.21, 0, 0.21, 3.6, 9, Math.PI / 2);
    for (const z of [-1.3, 1.3]) b.box('#5a3e2a', 0, -0.02, z, 3.2, 0.06, 0.22);
    for (const s of [-1.6, 1.6]) { for (const z of [-1.7, 0, 1.7]) b.cyl('#6a4a32', s, 0.2, z, 0.07, 0.6, 6); b.box('#e8d6a0', s, 0.42, 0, 0.06, 0.06, 3.4); }
    for (const [x, z] of [[-1.75, -1], [-1.75, 1], [1.75, -1], [1.75, 1]]) barrel(b, x, -0.62, z);
    g.add(b.mesh()); follow(); return g;
  }
  if (m.skin === 'cart') {
    const b = new Bag(); b.box('#a8713e', 0, 0.3, 0, 0.62, 0.24, 0.55); for (const s of [-0.33, 0.33]) { b.cyl('#3a3038', 0, 0.17, s, 0.17, 0.06, 10, Math.PI / 2); } b.stick('#8a5c34', [-0.3, 0.35, 0], [-0.75, 0.62, 0], 0.04, 5); bananas(b, 0, 0.45, 0); bananas(b, 0.05, 0.55, 0.05);
    g.add(b.mesh()); anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
  }
  if (m.skin === 'mule') {
    const b = new Bag(), l = new Bag(); b.box('#9aa4ac', 0, 0.3, 0, 0.72, 0.34, 0.62); b.box('#c8452f', 0, 0.55, 0, 0.62, 0.18, 0.54); b.cyl('#59646e', 0, 0.75, 0, 0.14, 0.24, 8); l.ball('#ffe9a0', 0.38, 0.36, 0.12, 0.08); l.ball('#ffe9a0', 0.38, 0.36, -0.12, 0.08);
    for (const x of [-0.24, 0.24]) for (const z of [-0.34, 0.34]) b.cyl('#2a2a34', x, 0.14, z, 0.14, 0.08, 9, Math.PI / 2);
    g.add(b.mesh(), l.mesh(GLOW(), false)); anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
  }
  if (m.skin === 'spoil') {
    const b = new Bag(); b.box('#59646e', 0, 0.3, 0, 0.66, 0.34, 0.66); orePile(b, 0, 0.47, 0, 0.3, 0.3, 0.3, 5); for (const x of [-0.22, 0.22]) for (const z of [-0.35, 0.35]) b.cyl('#1a1a22', x, 0.13, z, 0.13, 0.07, 8, Math.PI / 2);
    g.add(b.mesh()); anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
  }
  if (m.skin === 'crane') {
    const arm = new Bag(), L = m.len;
    arm.box('#c8452f', 0, 0.34, 0, L * 2, 0.22, 0.26); for (const s of [-1, 1]) { arm.box('#f4ead2', s * L * 0.62, 0.34, 0, 0.3, 0.23, 0.27); crate(arm, s * L, 0.02, 0, 0.42, 0); arm.cyl('#3a3038', s * L, 0.52, 0, 0.04, 0.3, 5); }
    const am = arm.mesh(), base = new Bag(); base.cyl('#59646e', 0, 0.2, 0, 0.36, 0.5, 10); base.cyl('#c9a13c', 0, 0.6, 0, 0.2, 0.35, 8);
    g.add(am, base.mesh()); g.position.set(m.x, m.y, m.z); anim.push(() => { am.rotation.y = m.yaw; }); return g;
  }
  if (m.skin === 'spout') {
    const b = new Bag(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.box(i % 2 ? '#d8ccb4' : '#3a78b0', Math.cos(a) * m.r * 0.95, 0.06, Math.sin(a) * m.r * 0.95, 0.4, 0.13, 0.3, 0, -a + Math.PI / 2); }
    b.cyl('#2a6a8a', 0, 0.02, 0, m.r * 0.82, 0.04, 20);
    // 飛ぶ向きの矢じるし
    for (const d of [0.1, -0.45]) for (const s of [-1, 1]) b.box('#ffe04a', s * 0.2, 0.07, d, 0.5, 0.05, 0.13, 0, s * 0.7);
    g.add(b.mesh()); const jets = new THREE.Group(), jm = waterMat({ foam: 0.95, alpha: 0.85 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, j = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.1, 1, 6), jm); j.userData.fx = true; j.position.set(Math.cos(a) * m.r * 0.6, 0, Math.sin(a) * m.r * 0.6); jets.add(j); }
    g.add(jets); g.position.set(m.x, m.y, m.z);
    anim.push((t, w) => { const a = w.t - m.hit, burst = m.hit > 0 && a < 1.4 ? Math.sin(Math.min(1, a / 1.4) * Math.PI) : 0; jets.children.forEach((j, i) => { const h = 0.2 + Math.abs(Math.sin(t * 5 + i * 2)) * 0.22 + burst * 3.2; j.scale.set(1 + burst, h, 1 + burst); j.position.y = h / 2; }); });
    return g;
  }
  return null;
}

/* ---- 床の模様 ---- */
function lawnLife(kit) {
  const b = new Bag(), y = 10.4;
  for (const x0 of [-16, -33]) {
    for (let i = 0; i < 70; i++) { const x = x0 + 0.2 + hash(i, x0) * 4.6, z = 7.25 + hash(x0, i) * 4.5; tuft(b, x, y - 0.015, z, 0.13 + hash(i, 8) * 0.14, ['#6fb044', '#8cc04c', '#3f8a3c'][i % 3], 5); }
    for (let i = 0; i < 80; i++) { const c = i % 7, x = x0 + 0.2 + hash(i, x0 + 9) * 4.6, z = 7.2 + hash(x0 + 4, i) * 4.6; b.add(prim('petal', () => new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2)), ['#ffd0dc', '#fff6ee', '#ffb0c0', '#ffe070', '#fff6ee', '#d8c0ff', '#ffd0dc'][c], x, y + 0.02, z, 0, hash(i, 4) * 6, 0, 0.075, 1, 0.045); }
  }
  kit.group.add(b.mesh(M2(), false));
}
// 木のすべり台のふち。揺れる面の点を毎回追う
function slideRims(s, kit) {
  const Wn = s.nu + 1, make = (r, color) => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 7), new THREE.MeshStandardMaterial({ color, roughness: 0.55 }), s.nu * 2); m.castShadow = true; m.frustumCulled = false; m.userData.fx = true; kit.base.add(m); return m; };
  const rim = make(0.07, '#b9854e'), seam = make(0.028, '#4a2c1a'), o = new THREE.Object3D(), a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const update = () => {
    let n = 0;
    for (const j of [0, s.nv]) for (let i = 0; i < s.nu; i++, n++) {
      a.set(...s.pts[j * Wn + i]); c.set(...s.pts[j * Wn + i + 1]); d.copy(c).sub(a); const len = d.length();
      o.position.copy(a).add(c).multiplyScalar(0.5); o.position.y += 0.035; o.quaternion.setFromUnitVectors(up, d.normalize()); o.scale.set(1, len + 0.03, 1); o.updateMatrix(); rim.setMatrixAt(n, o.matrix);
      o.position.y -= 0.14; o.updateMatrix(); seam.setMatrixAt(n, o.matrix);
    }
    rim.instanceMatrix.needsUpdate = seam.instanceMatrix.needsUpdate = true;
  };
  update(); kit.anim.push(update);
}
function floorTex(kind) {
  return once('tex' + kind, () => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(kind.length * 31 + 7);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
    const speck = (n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,40,30' : '255,250,235'},${a * r()})`; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 4, 0, TAU); g.fill(); } };
    if (kind === 'station') { g.strokeStyle = 'rgba(70,55,60,.55)'; g.lineWidth = 6; for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const px = x * 96 + (y % 2) * 48 + 4; g.fillStyle = `rgba(${90 + r() * 80 | 0},${70 + r() * 60 | 0},${70 + r() * 50 | 0},${r() * 0.28})`; g.fillRect(px, y * 64, 96, 64); g.strokeRect(px, y * 64, 96, 64); } speck(900, 0.25); }
    if (kind === 'tower' || kind === 'ice') { for (let y = 0; y < 8; y++) { g.fillStyle = `rgba(90,55,30,${r() * 0.3})`; g.fillRect(0, y * 64, 512, 64); g.fillStyle = 'rgba(50,30,20,.6)'; g.fillRect(0, y * 64, 512, 5); const j = r() * 512; g.fillRect(j, y * 64, 5, 64); for (const q of [12, 52]) { g.beginPath(); g.arc(j + 14, y * 64 + q, 4, 0, TAU); g.fill(); g.beginPath(); g.arc(j - 12, y * 64 + q, 4, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(80,50,30,.22)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); const yy = y * 64 + 12 + r() * 40; g.moveTo(0, yy); g.bezierCurveTo(170, yy + r() * 14 - 7, 340, yy + r() * 14 - 7, 512, yy); g.stroke(); } } }
    if (kind === 'ice') { for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 36, 4 + r() * 12, -0.78, 0, TAU); g.fill(); } }
    if (kind === 'logs') {
      for (let y = 0; y < 512; y += 11) { g.strokeStyle = `rgba(70,36,14,${0.25 + r() * 0.45})`; g.lineWidth = 1.5 + r() * 3.5; const a = r() * 6; g.beginPath(); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 512 * TAU * 2 + a) * 3); g.stroke(); }
      for (let i = 0; i < 8; i++) { const x = r() * 512, y = r() * 512; for (let k = 3; k > 0; k--) { g.strokeStyle = 'rgba(60,30,10,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, k * 7, k * 3, 0, 0, TAU); g.stroke(); } }
      // すれた跡
      for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,236,200,${0.25 + r() * 0.55})`; g.lineWidth = 1 + r() * 3; const x = r() * 512, y = (r() - 0.5) * 190; for (const dy of [0, 512]) { g.beginPath(); g.moveTo(x, y + dy); g.lineTo(x + 18 + r() * 70, y + dy + (r() - 0.5) * 7); g.stroke(); } }
      for (let x = 0; x < 512; x += 128) { g.fillStyle = 'rgba(40,20,8,.75)'; g.fillRect(x, 0, 5, 512); g.fillStyle = 'rgba(255,230,190,.4)'; g.fillRect(x + 5, 0, 4, 512); for (const y of [44, 468]) { g.fillStyle = 'rgba(30,18,10,.85)'; g.beginPath(); g.arc(x + 20, y, 6, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,230,190,.6)'; g.beginPath(); g.arc(x + 18, y - 2, 2.2, 0, TAU); g.fill(); } }
    }
    if (kind === 'court') { speck(2600, 0.45); g.strokeStyle = 'rgba(80,40,25,.3)'; g.lineWidth = 9; for (const y of [150, 370]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } }
    if (kind === 'lawn') { for (let i = 0; i < 2600; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(30,90,30,.35)' : 'rgba(230,255,170,.4)'; g.lineWidth = 3; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - 6 - r() * 10); g.stroke(); } }
    const soft = (n, r0, r1, col) => { for (let i = 0; i < n; i++) { const x = r() * 512, y = r() * 512, rad = r0 + r() * (r1 - r0); for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) blot(g, x + dx, y + dy, rad, col); } };
    if (kind === 'station') { for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const px = x * 96 + (y % 2) * 48 + 4; g.fillStyle = 'rgba(255,246,230,.28)'; g.fillRect(px + 6, y * 64 + 4, 84, 5); g.fillStyle = 'rgba(30,20,35,.3)'; g.fillRect(px + 6, y * 64 + 56, 86, 5); } soft(34, 12, 46, 'rgba(40,52,74,.34)'); soft(14, 4, 14, 'rgba(74,110,60,.6)'); }
    if (kind === 'tower') { soft(18, 40, 110, 'rgba(255,250,236,.5)'); for (let i = 0; i < 520; i++) { g.fillStyle = r() < 0.55 ? 'rgba(70,40,22,.3)' : 'rgba(255,240,215,.45)'; g.fillRect(r() * 512, r() * 512, 12 + r() * 60, 1 + r() * 2); } speck(500, 0.3); }
    if (kind === 'court' || kind === 'main') { soft(60, 14, 60, 'rgba(70,36,20,.24)'); soft(40, 10, 40, 'rgba(255,226,180,.28)'); for (let i = 0; i < (kind === 'court' ? 420 : 160); i++) { const x = r() * 512, y = r() * 512, s = 2 + r() * (kind === 'court' ? 7 : 4); g.fillStyle = 'rgba(40,20,14,.5)'; g.beginPath(); g.ellipse(x + 1.5, y + 2, s, s * 0.7, 0, 0, TAU); g.fill(); g.fillStyle = r() < 0.5 ? '#d8c0a4' : '#f6e8d0'; g.beginPath(); g.ellipse(x, y, s, s * 0.7, 0, 0, TAU); g.fill(); } speck(1400, 0.4); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
}
// 水たまりだけ滑らかにする
const puddleRough = () => once('puddle', () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(41);
  g.fillStyle = 'rgb(0,235,0)'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256, rad = 10 + r() * 30; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) blot(g, x + dx, y + dy, rad, 'rgba(0,95,0,.95)'); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});

const LOOK = {
  dawn: { sky: '#f7b58c', sun: '#ffd2a0', sunP: 2.5, deep: '#215a74', lit: '#4a9aa4' },
  day: { sky: '#bfe4f2', sun: '#fff4dc', sunP: 3.1, deep: '#12697a', lit: '#2fb0a4' },
  storm: { sky: '#7d93a6', sun: '#b8cce0', sunP: 1.1, deep: '#203c4c', lit: '#4a6c74' },
  dusk: { sky: '#ff9a68', sun: '#ffa860', sunP: 2.7, deep: '#1c2a58', lit: '#41689a' },
};
const state = { look: null, last: 0 };
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
function lookAt(x, z) {
  // 玉の場所で時刻と天気が決まる
  const day = x > -10 ? 1 - smooth(22, 46, z) : 1, storm = smooth(-41, -48, x) * (z > -26 ? smooth(7, 1, z) * smooth(-26, -12, z) : 0), dusk = x < -40 ? smooth(-14, -34, z) : 0;
  return [['dawn', 1 - day], ['day', day], ['storm', storm], ['dusk', dusk]];
}

// 玉のまわりの光の輪。外側の暗い縁で、明るい床でも輪郭が立つ
function halo(kit) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [a, col] of [[0, 'rgba(10,10,30,.5)'], [0.36, 'rgba(10,10,30,.55)'], [0.46, 'rgba(255,246,190,0)'], [0.56, 'rgba(255,246,190,1)'], [0.66, 'rgba(255,246,190,.95)'], [0.76, 'rgba(10,10,30,.4)'], [1, 'rgba(10,10,30,0)']]) q.addColorStop(a, col);
  g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false, toneMapped: false }));
  m.userData.fx = true; m.renderOrder = 2; kit.group.add(m);
  kit.anim.push((time, w) => { const b = w.ball; m.visible = b.ground && !b.dead; if (!m.visible) return; const n = v2.set(b.nx || 0, b.ny || 1, b.nz || 0).normalize(); m.quaternion.setFromUnitVectors(UP, n); m.position.set(b.x, b.y, b.z).addScaledVector(n, -0.27); });
}

export default {
  ground: -2,
  dust: [0.05, 0.09, '#fff0c8'],
  floor: { main: ['#8a7058', '#7c644e'], station: ['#77788a', '#6c6d80'], tower: ['#7c4a34', '#6e402e'], court: ['#74493c', '#69423a'], lawn: ['#4e7642', '#466b3c'], ice: ['#5c7480', '#526a76'], vine: ['#6a4630', '#5e3e2a'] },
  trim: { color: '#f4e8cc', roughness: 0.6 },
  mat(name) {
    return once('mat' + name, () => { const map = floorTex(name), o = { vertexColors: true, map, roughness: { ice: 0.18, station: 1, tower: 0.72, court: 1, main: 0.95, lawn: 1 }[name] ?? 0.85, metalness: name === 'ice' ? 0.15 : 0 };
      if (name === 'station') o.roughnessMap = puddleRough();
      if (name !== 'ice') { o.bumpMap = map; o.bumpScale = name === 'court' ? 2.4 : name === 'station' ? 0.45 : 1.4; }
      return new THREE.MeshStandardMaterial(o); });
  },
  side(name) {
    const c = { station: '#8c7c74', tower: '#6e4c34', court: '#9a5838', lawn: '#6a5236', ice: '#56453a', belt: '#7a4a34' }[name] || '#6e4c34';
    return once('side' + name, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }));
  },
  sheet(s, kit) { if (s.skin === 'logs') slideRims(s, kit); return null; },
  paint(s, u, v) {
    const edge = v < 0.12 || v > 0.88;
    return C(edge ? '#3e2618' : Math.floor(u * 26 + (v > 0.5 ? 0.5 : 0)) % 2 ? '#6e4a30' : '#5e3e28');
  },
  rail: { color: '#f4e8cc', roughness: 0.55 },
  rails: (rails) => (rails.length ? stoneRails(rails) : null),
  mover: movers,
  goal(G, kit) {
    const g = new THREE.Group(), b = new Bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, y = G.h;
    { const e = compass(3.1); e.rotation.x = -Math.PI / 2; e.position.set(cx, y + 0.014, cz); g.add(e);
      for (const [r, t] of [[3.03, 0.05], [2.56, 0.035], [0.66, 0.03]]) b.add(prim('ring' + r, () => new THREE.TorusGeometry(r, t, 5, 72)), '#c9a13c', cx, y + 0.01, cz, Math.PI / 2); }
    for (const s of [-1.9, 1.9]) { b.cyl('#f4ead2', cx + s, y + 1.3, cz - 0.6, 0.08, 2.6, 8); b.ball('#ffd84a', cx + s, y + 2.65, cz - 0.6, 0.14); }
    b.box('#8a5c34', cx, y + 2.45, cz - 0.6, 3.8, 0.06, 0.06);
    { const z0 = cz + 3.1, z1 = -47.2, zc = (z0 + z1) / 2, len = z1 - z0; // 板張りは z -62〜-47、x -56〜-43
      const cp = carpet(2.2, len); cp.rotation.x = -Math.PI / 2; cp.position.set(cx, y + 0.012, zc); g.add(cp); for (const dx of [-1.13, 1.13]) b.cyl('#c9a13c', cx + dx, y + 0.03, zc, 0.04, len, 8, Math.PI / 2); for (let dx = -1.04; dx < 1.1; dx += 0.13) for (const z of [z0 - 0.14, z1 + 0.14]) b.box('#e8c878', cx + dx, y + 0.012, z, 0.05, 0.012, 0.28);
      for (const x of [-54.6, -44.4]) b.box("#6a3a24", x, y + 0.004, -54.5, 0.5, 0.006, 14.4);
      for (const [dx, dz] of [[-4.2, 4.6], [4.3, 3.2], [-4.4, -4.8]]) for (let i = 0; i < 3; i++) b.add(prim('coil', () => new THREE.TorusGeometry(0.36, 0.08, 5, 14)), '#e8d6a0', cx + dx, y + 0.05 + i * 0.08, cz + dz, Math.PI / 2, 0, 0, 1 - i * 0.22, 1 - i * 0.22, 1); }
    g.add(b.mesh());
    const crowd = [[-2.7, -1.6], [-1.8, -2.3], [1.8, -2.4], [2.8, -1.4], [-3.2, 0.4], [3.3, 0.2]].map(([dx, dz], i) => { const p = new Bag(); person(p, 0, 0, 0, ['#d8402f', '#3a78b0', '#f4f0e4', '#e8a23a', '#5a8a4a', '#c77a9a'][i], '#e8d6a0', Math.atan2(-dx, -dz), 0.95); const m = p.mesh(); m.position.set(cx + dx, y, cz + dz); g.add(m); return m; });
    kit.anim.push((t, w) => crowd.forEach((m, i) => { m.position.y = y + (w.done ? Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.45 : Math.max(0, Math.sin(t * 2 + i * 2) - 0.9)); }));
    const flags = []; for (let i = 0; i < 9; i++) { const f = new Bag(); f.cone(['#e8402f', '#ffd84a', '#3a78b0', '#f4f0e4'][i % 4], 0, -0.2, 0, 0.18, 0.4, 3, Math.PI); const m = f.mesh(M2(), false); m.position.set(cx - 1.6 + i * 0.4, y + 2.42, cz - 0.6); g.add(m); flags.push(m); }
    kit.anim.push((t) => flags.forEach((m, i) => { m.rotation.x = Math.sin(t * 3 + i) * 0.3; }));
    return g;
  },
  check(c, i, kit) {
    // 浮き輪の色が、着くと赤白になる
    const g = new THREE.Group(), x = c.x + 0.25, z = c.z + 0.25, b = new Bag(), on = new Bag();
    b.cyl('#8a5c34', x, c.h + 0.6, z, 0.05, 1.2, 6); b.ball('#ffd84a', x, c.h + 1.24, z, 0.08);
    on.box('#e8402f', x + 0.3, c.h + 1.05, z, 0.55, 0.32, 0.03); on.box('#f4f0e4', x + 0.3, c.h + 1.05, z, 0.57, 0.09, 0.035);
    const f = on.mesh(M2()); g.add(b.mesh(), f);
    kit.anim.push((t, w) => { f.visible = w.checkIndex >= i; f.rotation.y = 0; });
    return g;
  },
  sky(g, W0, H) {
    const q = g.createLinearGradient(0, 0, 0, H); [[0, '#2b5d86'], [0.45, '#7fb0cf'], [1, '#f7c39a']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, W0, H);
  },
  build(kit) {
    state.look = null;
    FEET = []; SHORE.length = 0; SHEETS.length = 0;
    port(kit); locks(kit); lake(kit); cut(kit); squall(kit); down(kit); west(kit);
    lawnLife(kit);
    halo(kit);
    bakeShore();
    feet(kit);
    const back = () => W.uInv.value.copy(kit.group.matrixWorld).invert();
    kit.group.traverse((o) => { if (o.isMesh && o.material.isShaderMaterial) o.onBeforeRender = back; });
    kit.anim.push((t) => { W.uT.value = t; });
  },
  mood(t, w, env) {
    const b = w.ball, cam = env.camera, dt = env.dt || 0.016;
    shotT = Math.max(0, Math.min(1, (shotT || 0) + (revealing(w) ? dt : -dt) / 0.55)); REVEAL = shotT * shotT * (3 - 2 * shotT);
    env.haze.near = 5 + 12 * REVEAL; env.haze.far = 26 + 24 * REVEAL;
    if (cam) {
      const lock = b.z < 41.5 && b.z > 17.5 && Math.abs(b.x - 3) < 2, want = lock ? (cam.aspect < 1 ? 24 : 20.5) : 30;
      zoom += (want - zoom) * (1 - Math.exp(-2.4 * dt));
      let fov = zoom;
      if (REVEAL > 0) {
        // 横へ引いて、段になった3つの水の部屋を断面のように見る
        camBase = camBase || cam.position.clone();
        const tall = cam.aspect < 1, D = tall ? 48 : 40, ox = 3 - b.x, oy = (tall ? 4.6 : 5.5) - b.y, oz = 29.3 - b.z, side = v1.set(1, tall ? 0.62 : 0.4, tall ? 0.6 : 0.07).setLength(D);
        side.x += ox; side.y += oy; side.z += oz;
        cam.position.copy(camBase).lerp(side, REVEAL); cam.lookAt(ox * REVEAL, oy * REVEAL, oz * REVEAL); cam.updateMatrixWorld();
        const wide = 2 * Math.atan(Math.max((tall ? 10.2 : 13) / (D * cam.aspect), 8.2 / D)) * 180 / Math.PI;
        fov += (wide - fov) * REVEAL;
      } else if (camBase) { cam.position.copy(camBase); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); camBase = null; }
      if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
    const mix = lookAt(w.ball.x, w.ball.z);
    const col = (key) => { const c = C(LOOK.dawn[key]); for (const [n, k] of mix.slice(1)) c.lerp(C(LOOK[n][key]), k); return c; };
    let p = LOOK.dawn.sunP; for (const [n, k] of mix.slice(1)) p += (LOOK[n].sunP - p) * k;
    const sky = col('sky');
    W.uSky.value.copy(sky); W.uDeep.value.copy(col('deep')); W.uLit.value.copy(col('lit'));
    env.sun.color.copy(col('sun')); env.sun.intensity = p; env.haze.color.copy(sky);
    const storm = mix[2][1];
    // 稲光
    if (storm > 0.5) { const q = (t % 5.3) / 5.3; if (q < 0.02 || (q > 0.04 && q < 0.055)) { env.sun.intensity = 6; env.haze.color.set('#dfe8ff'); } }
    env.dust.visible = storm < 0.3;
    W.uSun.value.copy(col('sun')).multiplyScalar(1 - storm * 0.8); W.uDusk.value = mix[3][1]; W.uRain.value = storm;
    const ship = w.movers.find((m) => m.skin === 'ship');
    const moved = ship ? Math.hypot(ship.px - (state.sx ?? ship.px), ship.pz - (state.sz ?? ship.pz)) : 0; if (ship) { state.sx = ship.px; state.sz = ship.pz; }
    state.wake = (state.wake || 0) + ((moved > 0.004 && moved < 1 ? 1 : 0) - (state.wake || 0)) * 0.05;
    if (ship) W.uShip.value.set(ship.px, ship.pz, state.wake);
  },
};
