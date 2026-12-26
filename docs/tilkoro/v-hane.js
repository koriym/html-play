// 太さのそろった墨の線、平らな色、場所ごとの飾り枠で描く昔話の絵本。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = 4.4;
const col = (h) => new THREE.Color(h);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };

function drawn(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ───────── 塗りのシェーダ ─────────
const U = {
  uInv: { value: new THREE.Matrix4() }, uT: { value: 0 }, uFin: { value: 0 },
  uL: { value: new THREE.Vector3(-0.35, 0.85, 0.4).normalize() }, uTrail: { value: null },
};

const VERT = `uniform mat4 uInv;varying vec3 vW,vN,vC;
void main(){
  vec4 p=vec4(position,1.);vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
  #endif
  mat4 m=uInv*modelMatrix;vW=(m*p).xyz;vN=mat3(m)*n;
  vC=vec3(1.);
  #ifdef USE_COLOR
  vC=color;
  #endif
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;
}`;

const HEAD = `uniform float uT,uFin;uniform vec3 uL;varying vec3 vW,vN,vC;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 srgb(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
vec3 shadeFlat(vec3 c,vec3 n){
  float d=dot(normalize(n),uL);
  if(d<.12) c*=vec3(.55,.52,.68); else if(d<.55) c*=vec3(.80,.78,.86);
  return c;
}`;

// 単色（頂点色）の塗り
function paintMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: col(o.color || '#ffffff') }, uGlow: { value: o.glow || 0 } },
    vertexShader: VERT, vertexColors: !!o.vcol, side: o.side ?? THREE.FrontSide,
    fragmentShader: HEAD + `uniform vec3 uC;uniform float uGlow;
void main(){
  vec3 n=gl_FrontFacing?vN:-vN;
  vec3 c=uGlow>0.?uC*vC*(1.+uGlow):shadeFlat(uC*vC,n);
  // 町は、鳥が降りてくると金の光を受ける
  if(uGlow==0.&&vW.x>129.) c=mix(c,c*vec3(1.75,1.3,.7)+srgb(40.,18.,0.),uFin*.8);
  gl_FragColor=vec4(c,1.);
}`,
  });
}

// 床。場所ごとに模様が変わる
const FLOOR = `uniform sampler2D uTrail;
float ring(float r,float at,float w){return step(abs(r-at),w);}
vec3 carved(vec2 p){
  float row=floor(p.y*1.1);
  vec3 c=mod(row,2.)<1.?srgb(214.,162.,76.):srgb(194.,138.,58.);
  if(fract(p.y*1.1)<.05) c=srgb(112.,66.,34.);
  if(fract(p.x*.33+row*.37)<.015) c=srgb(112.,66.,34.);
  vec2 q=mod(p+vec2(1.3,.9),3.2)-1.6;float r=length(q),a=atan(q.y,q.x);
  if(r<.62){
    c=srgb(228.,186.,104.);
    if(r<.46*abs(cos(a*3.))+.1) c=srgb(184.,70.,42.);
    if(r<.11) c=srgb(96.,120.,62.);
    if(ring(r,.58,.035)>0.) c=srgb(112.,66.,34.);
  }
  return c;
}
vec3 leaves(vec2 p){
  vec3 c=srgb(76.,104.,62.);
  for(int k=0;k<2;k++){
    vec2 g=p*(k==0?1.9:2.5)+float(k)*.5,i=floor(g),f=fract(g)-.5;
    float h=hash(i+float(k)*7.);if(h<.45) continue;
    float a=h*31.;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*(f-vec2(hash(i+3.)-.5,hash(i+5.)-.5)*.3);
    float s=length(q*vec2(1.,2.1));
    if(s<.34){
      c=h<.62?srgb(204.,150.,52.):h<.8?srgb(178.,74.,44.):srgb(224.,186.,92.);
      if(abs(q.y)<.025) c*=.55;
    }
  }
  return c;
}
vec3 moss(vec2 p){
  vec3 c=srgb(66.,96.,78.);
  vec2 g=p*1.5,i=floor(g),f=fract(g)-.5;float h=hash(i);
  float r=length(f),a=atan(f.y,f.x)+h*6.;
  if(h>.35&&r<.4&&abs(fract(a*1.6)-.5)<.12) c=srgb(132.,150.,82.);
  if(h<.12&&r<.2) c=srgb(214.,196.,150.);
  return c;
}
vec3 weave(vec2 p){
  vec2 q=vec2(p.x+p.y,p.x-p.y)*.75,i=floor(q),f=fract(q)-.5;
  float d=abs(f.x)+abs(f.y);
  vec3 c=mod(i.x+i.y,2.)<1.?srgb(176.,62.,40.):srgb(202.,148.,56.);
  if(d<.34) c=srgb(232.,214.,166.);
  if(d<.17) c=mod(i.x,2.)<1.?srgb(58.,92.,100.):srgb(176.,62.,40.);
  if(abs(p.y-2.5)>3.7&&abs(p.y-2.5)<4.) c=srgb(58.,92.,100.);
  return c;
}
vec3 field(vec2 p){
  float w=p.y*1.4+sin(p.x*1.3)*.25;
  vec3 c=fract(w)<.5?srgb(212.,166.,66.):srgb(188.,134.,48.);
  vec2 g=vec2(p.x*3.,floor(w*2.)),f=vec2(fract(g.x)-.5,fract(w*2.)-.5);
  if(hash(g-f.x)>.55&&abs(f.x+f.y*.5)<.09&&abs(f.y)<.34) c=srgb(240.,208.,120.);
  return c;
}
vec3 sand(vec2 p){
  float w=p.x*1.7+sin(p.y*2.2)*.3;
  vec3 c=srgb(222.,196.,140.);
  if(fract(w)<.09) c=srgb(166.,126.,82.);
  if(hash(floor(p*3.))>.93&&length(fract(p*3.)-.5)<.22) c=srgb(190.,86.,64.);
  return c;
}
vec3 waves(vec2 p,float t){
  p.x+=t*.35;
  vec2 g=vec2(p.y*.55,p.x*.7);float row=floor(g.y);g.x+=mod(row,2.)*.5;
  vec2 f=vec2(fract(g.x)-.5,fract(g.y));
  float r=length(vec2(f.x,f.y*.8));
  vec3 c=srgb(36.,78.,128.);
  if(r<.5) c=srgb(52.,108.,140.);
  if(abs(r-.45)<.035) c=srgb(226.,218.,184.);
  return c;
}
vec3 logs(vec2 p){
  float k=floor(p.x*1.5),f=fract(p.x*1.5);
  vec3 c=mod(k,2.)<1.?srgb(182.,122.,66.):srgb(160.,102.,54.);
  if(f<.08||f>.92) c=srgb(92.,56.,34.);
  float z=p.y+hash(vec2(k,1.))*3.;
  if(abs(fract(z*.45)-.5)<.03&&f>.2&&f<.8) c=srgb(92.,56.,34.);
  if(length(vec2((f-.5)*.67,fract(z*.45)-.2))<.06) c=srgb(214.,170.,100.);
  return c;
}
vec3 square(vec2 p){
  vec2 q=p-vec2(150.5,2.5);float r=length(q),a=atan(q.y,q.x);
  vec2 i=floor(p*.8),f=fract(p*.8)-.5;
  vec3 c=mod(i.x+i.y,2.)<1.?srgb(186.,92.,56.):srgb(210.,158.,84.);
  if(abs(f.x)+abs(f.y)<.28) c=srgb(232.,210.,158.);
  if(r<2.3){
    c=srgb(232.,210.,158.);
    if(r<1.55+.5*abs(cos(a*6.))) c=srgb(214.,80.,42.);
    if(r<1.2+.35*abs(sin(a*6.))) c=srgb(244.,182.,48.);
    if(r<.75) c=srgb(36.,66.,112.);
    if(r<.55*abs(cos(a*4.))+.18) c=srgb(248.,214.,112.);
    if(abs(r-2.2)<.06) c=srgb(36.,66.,112.);
  }
  return c;
}
void main(){
  vec2 p=vW.xz;float x=vW.x;
  vec3 c = x<11.9?carved(p) : x<28.4?leaves(p) : x<56.?moss(p) : x<80.?weave(p) : x<104.?field(p)
         : x<110.?sand(p) : x<130.?waves(p,uT) : x<144.?logs(p) : square(p);
  float seen=texture2D(uTrail,vec2((x+4.)/172.,(p.y+4.)/13.)).r;
  if(seen>.3){
    c=c*1.16+srgb(52.,32.,0.);
    vec2 g=p*4.,f=fract(g)-.5;
    if(hash(floor(g))>.8&&abs(f.x)+abs(f.y)<.26) c=srgb(255.,214.,92.);
  }
  c=shadeFlat(c,vN);
  if(x>129.) c=mix(c,c*vec3(1.5,1.2,.75)+srgb(30.,14.,0.),uFin*.8);
  gl_FragColor=vec4(c,1.);
}`;

// 床の切り口。土の層、海の上では丸太の杭
const SIDE = `void main(){
  float x=vW.x,along=vW.x+vW.z;
  vec3 c;
  if(x>106.){
    float f=fract(along*1.6);
    c=f<.5?srgb(148.,94.,52.):srgb(124.,76.,44.);
    if(f<.08) c=srgb(66.,40.,28.);
    if(abs(vW.y-5.3)<.12) c=srgb(214.,170.,90.);
  }else{
    float y=vW.y+sin(along*2.1)*.12,band=floor(y*1.6);
    vec3 a=x<11.9?srgb(166.,102.,56.):x<28.4?srgb(132.,98.,58.):x<56.?srgb(84.,78.,82.):x<80.?srgb(150.,72.,52.):srgb(176.,130.,66.);
    c=mod(band,3.)<1.?a:mod(band,3.)<2.?a*.72:a*1.25;
    vec2 g=vec2(along*1.5,y*1.6),f=vec2(fract(g.x)-.5,fract(g.y));
    if(mod(band,3.)<1.&&abs(length(f-vec2(0.,.2))-.3)<.06&&f.y>.2) c=srgb(214.,166.,88.);
  }
  c=shadeFlat(c,gl_FrontFacing?vN:-vN);
  if(x>129.) c=mix(c,c*vec3(1.7,1.3,.7),uFin*.8);
  gl_FragColor=vec4(c,1.);
}`;

// 地面と、その先にたなびく色の帯
const LAND = `
// 小屋の沼: 暗い緑の一色に、睡蓮の葉と月の映り込み
vec3 swamp(vec2 p){
  vec3 c=srgb(34.,62.,48.);
  vec2 g=p/2.1,i=floor(g),f=(fract(g)-.5)*2.1;
  float h=hash(i);
  if(h>.52){
    vec2 q=f-vec2(hash(i+2.)-.5,hash(i+4.)-.5)*.9;
    float r=length(q),a=atan(q.y,q.x),R=.32+hash(i+9.)*.24;
    if(r<R&&abs(a-h*5.+2.5)>.28) c=h>.76?srgb(104.,140.,72.):srgb(82.,118.,66.);
    if(h>.9&&r<.17) c=r<.07?srgb(244.,196.,80.):srgb(238.,206.,190.);
  }
  vec2 m=(p-vec2(43.2,-3.8))*vec2(1.,.42);
  m.x+=sin(m.y*7.+uT*1.3)*.07;
  if(length(m)<1.15&&abs(m.y+.25)>.05&&abs(m.y-.3)>.035) c=srgb(232.,222.,172.);
  return c;
}
// オオカミの川: 夜明けの桃色を映す淡い水色。線は流れの向きに数本
vec3 river(vec2 p){
  vec3 c=srgb(150.,194.,204.);
  if(p.y<-1.6+sin(p.x*.8)*.45+sin(p.x*.31)*.8) c=srgb(222.,190.,192.);
  float x=p.x+sin(p.y*.55)*.45,k=floor(x/4.6);
  if(abs(fract(x/4.6)-.5)<.014&&fract(p.y*.14-uT*.12+hash(vec2(k,3.)))<.62) c=srgb(244.,236.,214.);
  return c;
}
void main(){
  float x=vW.x,z=vW.z;
  vec3 c;
  if(x>34.6&&x<47.4) c=swamp(vW.xz);
  else if(x>66.&&x<86.) c=river(vW.xz);
  else if(x>106.) c=srgb(30.,68.,122.);
  else {
    vec3 a = x<12.?srgb(94.,118.,56.) : x<34.6?srgb(34.,56.,56.) : x<56.?srgb(40.,62.,60.) : x<66.?srgb(116.,96.,54.) : srgb(150.,128.,58.);
    c=a;
    vec2 g=vW.xz*.9,i=floor(g),f=fract(g)-.5;
    if(hash(i)>.55&&abs(f.x*f.x*5.-f.y-.05)<.07&&abs(f.x)<.27) c=a*1.55;
  }
  // 遠くは空の帯になる
  float d=-z-12.+sin(x*.33)*1.4+sin(x*.91)*.35;
  if(d>0.){
    float b=floor(d/2.3);
    vec3 s0,s1,s2,s3;
    if(x<13.){s0=srgb(62.,84.,54.);s1=srgb(196.,82.,52.);s2=srgb(226.,152.,72.);s3=srgb(238.,208.,140.);}
    else if(x<56.){s0=srgb(22.,40.,48.);s1=srgb(30.,44.,86.);s2=srgb(42.,62.,108.);s3=srgb(24.,34.,72.);}
    else if(x<104.){s0=srgb(96.,86.,70.);s1=srgb(212.,128.,108.);s2=srgb(236.,184.,128.);s3=srgb(150.,160.,172.);}
    else if(x<130.){s0=srgb(236.,224.,188.);s1=srgb(110.,166.,176.);s2=srgb(196.,214.,196.);s3=srgb(80.,132.,166.);}
    else {s0=srgb(58.,78.,118.);s1=srgb(30.,40.,90.);s2=srgb(44.,56.,112.);s3=srgb(20.,28.,68.);}
    c=b<1.?s0:b<2.?s1:b<3.?s2:s3;
    float f=fract(d/2.3);
    if(b>=1.&&f<.13) c=b<3.?s2*1.18:s2;
    if(x>13.&&x<56.||x>130.){
      vec2 g=vW.xz*.8,i=floor(g),q=fract(g)-.5;
      if(b>=1.&&hash(i)>.87&&abs(q.x*q.y)<.006&&length(q)<.3) c=srgb(244.,214.,120.);
    }
  }
  if(x>129.) c=mix(c,c*vec3(1.6,1.25,.75)+srgb(20.,8.,0.),uFin*smoothstep(-22.,-6.,z)*.7);
  gl_FragColor=vec4(c,1.);
}`;

const worldMat = (body, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: VERT, fragmentShader: HEAD + body, side });
let MATS;
const mats = () => (MATS ||= { paint: paintMat({ vcol: true }), two: paintMat({ vcol: true, side: THREE.DoubleSide }), floor: worldMat(FLOOR), side: worldMat(SIDE), land: worldMat(LAND) });

// ───────── 形を色ごとにまとめる ─────────
const GEO = {};
const geo = (k, make) => (GEO[k] ||= make().toNonIndexed());
const gBox = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const gCyl = (n = 8, top = 1) => geo('cyl' + n + ':' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const gCone = (n = 8) => geo('cone' + n, () => new THREE.ConeGeometry(1, 1, n));
const gBall = (d = 1) => geo('ico' + d, () => new THREE.IcosahedronGeometry(1, d));
const gDome = (n = 12) => geo('dome' + n, () => new THREE.SphereGeometry(1, n, 5, 0, TAU, 0, Math.PI / 2));
const gDisc = (n = 16) => geo('disc' + n, () => new THREE.CircleGeometry(1, n));
const gOnion = () => geo('onion', () => new THREE.LatheGeometry([[0.62, 0], [0.92, 0.22], [1, 0.5], [0.9, 0.8], [0.6, 1.08], [0.28, 1.32], [0.08, 1.6], [0, 1.85]].map(([x, y]) => new THREE.Vector2(x, y)), 10));

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
class Bag {
  constructor() { this.list = []; }
  add(g, color, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    const h = g.index ? g.toNonIndexed() : g.clone();
    h.applyMatrix4(M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S3.set(sx, sy, sz)));
    const c = col(color), n = h.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    h.setAttribute('color', new THREE.BufferAttribute(a, 3)); h.deleteAttribute('uv');
    this.list.push(h); return this;
  }
  box(c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) { return this.add(gBox(), c, x, y, z, w, h, d, rx, ry, rz); }
  cyl(c, x, y, z, r, h, n = 8, top = 1, rz = 0, rx = 0) { return this.add(gCyl(n, top), c, x, y, z, r, h, r, rx, 0, rz); }
  cone(c, x, y, z, r, h, n = 8, ry = 0) { return this.add(gCone(n), c, x, y, z, r, h, r, 0, ry, 0); }
  ball(c, x, y, z, r, sy = r, d = 1) { return this.add(gBall(d), c, x, y, z, r, sy, r); }
  // 2 点を結ぶ棒
  stick(c, a, b, r, n = 6, top = 1) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const e = new THREE.Euler().setFromQuaternion(Q, 'YXZ');
    return this.add(gCyl(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, len, r, e.x, e.y, e.z);
  }
  mesh(mat = mats().paint) { const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.frustumCulled = true; return m; }
}

// ───────── 草木と家 ─────────
function birch(b, x, z, h, r) {
  b.cyl('#e9e2ca', x, GROUND + h / 2, z, 0.2, h, 7, 0.65);
  for (let i = 0; i < 6; i++) { const y = GROUND + 0.5 + r() * (h - 0.9), a = -0.2 + r() * 2; b.box('#2a2226', x + Math.sin(a) * 0.17, y, z + Math.cos(a) * 0.17, 0.2, 0.07, 0.06, a); }
  for (let i = 0; i < 4; i++) b.ball(['#c99a34', '#d9b352', '#8a8a3c'][i % 3], x + (r() - 0.5) * 1.4, GROUND + h - 0.2 + (r() - 0.3), z + (r() - 0.5) * 1.2, 0.5 + r() * 0.3, 0.38);
}
function fir(b, x, z, h, r) {
  b.cyl('#4a2e22', x, GROUND + 0.4, z, 0.16, 0.8, 6);
  const n = 4;
  for (let i = 0; i < n; i++) b.cone(i % 2 ? '#2c5a48' : '#234a40', x, GROUND + 0.7 + i * h * 0.2 + h * 0.18, z, h * 0.27 * (1 - i * 0.17), h * 0.36, 9, i * 0.4);
  if (r() > 0.6) b.cone('#8a5a32', x + 0.4, GROUND + h * 0.45, z + 0.3, 0.09, 0.3, 6, 0);
}
function toadstool(b, x, y, z, s, r) {
  b.cyl('#efe4c6', x, y + s * 0.45, z, s * 0.2, s * 0.9, 8, 0.75);
  b.add(gDisc(14), '#d8c9a0', x, y + s * 0.82, z, s * 0.72, s * 0.72, 1, Math.PI / 2);
  b.add(gDome(14), '#c43225', x, y + s * 0.82, z, s * 0.75, s * 0.55, s * 0.75);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + r(), e = 0.35 + (i % 3) * 0.3, rr = s * 0.75;
    b.ball('#f4ecd4', x + Math.cos(a) * Math.cos(e) * rr, y + s * 0.82 + Math.sin(e) * s * 0.55, z + Math.sin(a) * Math.cos(e) * rr, s * 0.085, s * 0.07, 0);
  }
}
function appleTree(b, x, z, s, r, base = GROUND) {
  b.cyl('#6a4028', x, base + 1.6 * s, z, 0.26 * s, 3.2 * s, 7, 0.6);
  const c = [x, base + 3.9 * s, z];
  b.ball('#4f7a36', c[0], c[1], c[2], 1.45 * s, 1.15 * s);
  b.ball('#68903e', c[0] - 0.9 * s, c[1] - 0.4 * s, c[2] + 0.5 * s, 0.9 * s);
  b.ball('#5a8438', c[0] + 0.95 * s, c[1] - 0.3 * s, c[2] + 0.2 * s, 0.95 * s);
  for (let i = 0; i < 16; i++) {
    const a = r() * 2.4 - 0.4, e = r() * 1.6 - 0.6, R = 1.5 * s;
    b.ball(i % 3 ? '#d03a24' : '#e8a02c', c[0] + Math.sin(a) * Math.cos(e) * R, c[1] + Math.sin(e) * R * 0.82, c[2] + Math.cos(a) * Math.cos(e) * R, 0.17 * s, 0.17 * s, 0);
  }
}
// 丸太の家。前面に彫った飾りの窓
function isba(b, x, y, z, w, h, d, r, lit) {
  const logs = Math.round(h / 0.34);
  for (let i = 0; i < logs; i++) b.box(i % 2 ? '#8e5c34' : '#a46c3c', x, y + (i + 0.5) * h / logs, z, w + (i % 2 ? 0.16 : 0), h / logs, d);
  const front = z + d / 2 + 0.03;
  for (const wx of w > 2 ? [-w * 0.25, w * 0.25] : [0]) {
    const cx = x + wx, cy = y + h * 0.52;
    b.box('#efe2bc', cx, cy, front, 0.66, 0.78, 0.04);
    b.box(lit ? '#f2b438' : '#2c4a72', cx, cy, front + 0.03, 0.42, 0.52, 0.04);
    b.box('#efe2bc', cx, cy, front + 0.06, 0.05, 0.52, 0.02); b.box('#efe2bc', cx, cy, front + 0.06, 0.42, 0.05, 0.02);
    b.add(gCone(4), '#b8402a', cx, cy + 0.56, front, 0.46, 0.34, 0.08);
    b.box('#2f6d78', cx - 0.42, cy, front, 0.14, 0.7, 0.04); b.box('#2f6d78', cx + 0.42, cy, front, 0.14, 0.7, 0.04);
  }
  // 切妻の屋根と、白い刻みの軒板
  const rh = w * 0.42, top = y + h;
  const half = w / 2 + 0.3, len = Math.hypot(half, rh), a = Math.atan2(rh, half);
  for (const s of [-1, 1]) {
    b.box(r() > 0.5 ? '#a63a2a' : '#3c6a5c', x + s * half / 2, top + rh / 2, z, len, 0.14, d + 0.5, 0, -s * a);
    for (let i = 0; i < 7; i++) { const k = (i + 0.5) / 7; b.ball('#efe2bc', x + s * half * (1 - k), top + rh * k - 0.14, z + d / 2 + 0.26, 0.1, 0.1, 0); }
  }
  b.add(gCone(3), '#c99a4e', x, top + rh * 0.34, front - 0.1, w * 0.56, rh * 0.95, 0.06, 0, 0, 0);
  b.add(gDisc(12), '#f2b438', x, top + rh * 0.3, front, 0.18, 0.18, 1);
}
// 玉ねぎ屋根の塔。先は鳥か太陽の木彫り
function tower(b, x, z, h, r, base = GROUND) {
  const w = 0.75 + r() * 0.35, roof = ['#2f6d78', '#c4452c', '#d9a02e', '#4a7a44', '#2c4a86'][Math.floor(r() * 5)];
  b.box(r() > 0.5 ? '#e6d4a4' : '#c88a50', x, base + h / 2, z, w * 2, h, w * 2);
  for (let y = 1.1; y < h - 0.5; y += 1.25) { b.box('#efe2bc', x, base + y, z + w + 0.02, 0.5, 0.66, 0.03); b.box('#2c4a72', x, base + y, z + w + 0.05, 0.3, 0.46, 0.03); }
  b.box('#8a3a2a', x, base + h + 0.1, z, w * 2.3, 0.22, w * 2.3);
  b.cyl('#e6d4a4', x, base + h + 0.45, z, w * 0.62, 0.5, 8);
  b.add(gOnion(), roof, x, base + h + 0.68, z, w * 1.05);
  for (let i = 0; i < 5; i++) b.add(gOnion(), '#efe2bc', x, base + h + 0.7, z, w * 1.07 * 0.08, w * 1.06, w * 1.07, 0, i * Math.PI / 5, 0);
  const t = base + h + 0.68 + w * 1.95;
  b.cyl('#6a4028', x, t, z, 0.05, 0.5, 5);
  if (r() > 0.5) { b.ball('#f2b430', x, t + 0.35, z, 0.18, 0.13, 0); b.ball('#f2b430', x + 0.16, t + 0.48, z, 0.08, 0.08, 0); b.cone('#d8502a', x - 0.26, t + 0.45, z, 0.1, 0.34, 4); }
  else { b.add(gDisc(12), '#f2b430', x, t + 0.36, z + 0.03, 0.2); for (let i = 0; i < 8; i++) b.box('#d8502a', x + Math.cos(i * TAU / 8) * 0.3, t + 0.36 + Math.sin(i * TAU / 8) * 0.3, z, 0.14, 0.05, 0.04, 0, i * TAU / 8); }
}
function bush(b, x, y, z, r, c = '#4a6e3c') { for (let i = 0; i < 3; i++) b.ball(c, x + (i - 1) * 0.45, y + 0.3 + (i === 1 ? 0.2 : 0), z + r() * 0.2, 0.45, 0.4); b.ball('#e2b13c', x, y + 0.8, z + 0.3, 0.09, 0.09, 0); }

// ───────── 景色 ─────────
function scenery(kit) {
  // 地面の草花。場所ごとに色を変えて、平らな一色を残さない
  const tuft = new Bag(), tr = rng(31);
  for (let n = 0; n < 900; n++) {
    const x = -8 + tr() * 112, z = -9 + tr() * 22, c = x < 11.8 ? ['#efe2bc', '#c83424', '#f2b032'] : x < 28.4 ? ['#d8682a', '#e2b13c', '#efe2bc'] : x < 56 ? ['#3e808e', '#6a9a58', '#efe2bc'] : ['#f2b032', '#d8682a', '#efe2bc'];
    const col = c[n % 3];
    if ((x > 34.3 && x < 47.7) || (x > 65.5 && x < 86.5)) continue; // 水の上には生やさない
    for (let k = 0; k < 3; k++) tuft.add(gDisc(5), col, x + Math.cos(k * 2.1 + n) * 0.17, GROUND + 0.05 + k * 0.002, z + Math.sin(k * 2.1 + n) * 0.17, 0.11, 0.11, 1, -Math.PI / 2);
  }
  kit.base.add(tuft.mesh());
  const r = rng(91), add = (b) => kit.base.add(b.mesh());
  let b = new Bag();
  // 庭。りんごの木と丸太の家
  for (const [x, z, s] of [[-2, -5, 1.1], [2.4, -4.4, 0.9], [7, -5.2, 1.15], [11, -3.6, 0.85], [-4.5, 0, 0.9], [4.8, -9, 1], [13, -8, 1.1], [-6, 7, 0.8]]) appleTree(b, x, z, s, r);
  isba(b, 0.5, GROUND, -8.5, 3.4, 4.6, 2.4, r, true);
  isba(b, 9.6, GROUND, -10, 2.8, 3.8, 2.2, r, true);
  for (let x = -5; x < 12; x += 0.75) { b.box('#a46c3c', x, GROUND + 3.2, -3.1, 0.16, 2.2, 0.16); b.cone('#a46c3c', x, GROUND + 4.45, -3.1, 0.13, 0.3, 4, Math.PI / 4); }
  for (const y of [2.6, 3.8]) b.box('#8e5c34', 3.3, GROUND + y, -3.16, 16.8, 0.14, 0.08);
  for (let i = 0; i < 26; i++) bush(b, -4 + r() * 16, GROUND, 6.8 + r() * 4, r);
  add(b); b = new Bag();
  // 白樺の森と赤いきのこ
  for (let i = 0; i < 46; i++) { const x = 12.5 + i * 0.52 + r() * 0.4; birch(b, x, -3 - (i % 3) * 2.2 - r(), 5.6 + r() * 3.4 - (i % 3 === 0 ? 1.2 : 0), r); }
  for (let i = 0; i < 24; i++) fir(b, 12 + r() * 24, -9 - r() * 3, 4.5 + r() * 2.5, r);
  for (const [x, z, h] of [[13.5, 7.6, 3.6], [19, 8.6, 3], [26.5, 7.4, 3.4]]) birch(b, x, z, h, r);
  for (const [x, z, s] of [[14, -1.6, 2.2], [17.6, -2.4, 3.4], [26, -2.6, 2.8], [22.5, -1.4, 1.5], [15.2, 7, 1.3], [21.6, 7.4, 1.7], [27.4, 6.4, 1.1], [33.5, -2.6, 2.4]]) toadstool(b, x, GROUND, z, s, r);
  for (let i = 0; i < 30; i++) toadstool(b, 12 + r() * 22, GROUND, r() > 0.5 ? -1.5 - r() * 2 : 6 + r() * 3.5, 0.45 + r() * 0.45, r);
  add(b); b = new Bag();
  // 小屋の谷と臼の丘
  for (let i = 0; i < 46; i++) { const x = 29 + r() * 28; fir(b, x, -5.5 - r() * 6, 4 + r() * 3.4, r); }
  for (let i = 0; i < 14; i++) fir(b, 29 + r() * 27, 8 + r() * 4, 2 + r() * 1.4, r);
  for (let i = 0; i < 18; i++) bush(b, (r() > 0.5 ? 29 + r() * 5 : 48 + r() * 8), GROUND, r() > 0.5 ? -2.2 - r() : 6.8 + r(), r, '#3c6450');
  // 井戸
  b.cyl('#8e5c34', 31, GROUND + 0.7, -3, 0.8, 1.4, 8); for (const s of [-1, 1]) b.box('#6a4028', 31 + s * 0.75, GROUND + 2.4, -3, 0.14, 2.2, 0.14); b.add(gCone(4), '#a63a2a', 31, GROUND + 3.9, -3, 1.3, 0.8, 1.3, 0, Math.PI / 4);
  add(b); b = new Bag();
  // 明け方の丘、川、麦の野
  for (const [x, z, s] of [[57, -4.6, 1.4], [61, -5.8, 1.8], [65, -4.4, 1.2], [88, -4, 1.3], [94, -5.4, 1.7], [100, -3.6, 1.1], [58, 9.4, 0.8], [97, 8, 0.9]]) {
    b.cyl('#c9932f', x, GROUND + s * 0.9, z, s, s * 1.8, 10, 0.8); b.cone('#dcab46', x, GROUND + s * 2.5, z, s * 1.05, s * 1.5, 10); b.cyl('#8a5a32', x, GROUND + s * 1.5, z, s * 0.93, 0.12, 10); b.cyl('#6a4028', x, GROUND + s * 3.4, z, 0.07, 0.6, 5);
  }
  for (let i = 0; i < 40; i++) birch(b, 55 + r() * 50, -8 - r() * 3.5, 3 + r() * 2.4, r);
  for (const x of [66.3, 66.9, 85.1, 85.7]) for (let i = 0; i < 26; i++) { const z = -9 + r() * 20, h = 0.8 + r() * 1.2; if (z > -1 && z < 6) continue; b.cyl('#5a7a3a', x + (r() - 0.5) * 0.6, GROUND + h / 2, z, 0.04, h, 4); if (i % 3 === 0) b.cyl('#7a4a2a', x + (r() - 0.5) * 0.6, GROUND + h, z, 0.09, 0.4, 5); }
  for (let i = 0; i < 190; i++) {
    const x = 86.5 + r() * 18, z = r() > 0.62 ? 7 + r() * 5 : -2 - r() * 5, h = 1.1 + r() * 0.9;
    b.cyl('#c9a44a', x, GROUND + h / 2, z, 0.05, h, 4); b.ball(i % 4 ? '#e8c25a' : '#d29a36', x, GROUND + h + 0.15, z, 0.11, 0.28, 0);
    if (i % 9 === 0) b.ball('#3c5aa0', x + 0.4, GROUND + 0.7, z, 0.15, 0.1, 0);
  }
  for (let i = 0; i < 22; i++) bush(b, 56 + r() * 10, GROUND, r() > 0.5 ? -3 - r() * 2 : 8 + r() * 2, r, '#6a7a38');
  add(b); b = new Bag();
  // 海の上の町。波から屋根が立つ
  for (let x = 109; x < 130; x += 3.4) {
    const z = -6.5 - r() * 4;
    if (x > 112) { isba(b, x, GROUND - 0.6, z, 2.2, 1.8 + r(), 1.8, r, true); tower(b, x + 1.7, z - 0.8, 2.4 + r() * 2.4, r, GROUND - 0.4); }
  }
  for (let i = 0; i < 9; i++) { const x = 131 + i * 3.6 + r(); tower(b, x, -6 - (i % 2) * 3.2 - r(), 3.4 + r() * 2.6 + (i % 2) * 1.6, r); }
  for (let i = 0; i < 8; i++) isba(b, 132.5 + i * 3.7, GROUND, -3.9 - (i % 2) * 0.5, 2.4, 2.2 + r() * 1.2, 1.6, r, true);
  for (const x of [156.5, 159.5, 162.5]) { tower(b, x, -1 + (x % 2), 4 + r() * 2, r); isba(b, x, GROUND, 4.5 + r(), 2.2, 2 + r(), 1.8, r, true); }
  for (const x of [134, 139, 160]) tower(b, x, 10.5, 1.4 + r(), r, GROUND - 0.6);
  // 帆のしまの舟
  for (const [x, z, s] of [[112, 10, 1], [124, 11.5, 0.85], [119, -3.4, 0.7]]) {
    b.add(gDome(10), '#8a3a2a', x, GROUND + 0.5 * s, z, 1.9 * s, 0.8 * s, 0.8 * s, Math.PI);
    b.box('#d9a02e', x, GROUND + 0.55 * s, z, 3.9 * s, 0.16 * s, 1.7 * s);
    b.cyl('#6a4028', x, GROUND + 2.2 * s, z, 0.09 * s, 3.4 * s, 6);
    for (let i = 0; i < 5; i++) b.box(i % 2 ? '#efe2bc' : '#c4452c', x, GROUND + (1.5 + i * 0.42) * s, z + 0.1, (2 - Math.abs(i - 2) * 0.14) * s, 0.42 * s, 0.06);
    b.cone('#c4452c', x + 0.3 * s, GROUND + 4.1 * s, z, 0.2 * s, 0.6 * s, 3);
  }
  add(b);
}

// ───────── 道の上の目じるし ─────────
function rails(list, kit) {
  const b = new Bag();
  for (const q of list) {
    const [ux, uy, uz] = q.u, len = q.e[0], h = q.e[1], x = q.c[0], y = q.c[1], z = q.c[2];
    const at = (k, up) => [x + ux * len * k, y + uy * len * k + up, z + uz * len * k];
    const sea = x > 106, main = sea ? '#c4452c' : '#8e5c34', cap = sea ? '#efe2bc' : x > 55 ? '#e2b13c' : '#c9863c';
    b.stick(cap, at(-1, h * 0.8), at(1, h * 0.8), 0.075, 5);
    b.stick(main, at(-1, -h * 0.1), at(1, -h * 0.1), 0.055, 5);
    const n = Math.max(1, Math.round(len * 2 / 1.1));
    for (let i = 0; i <= n; i++) { const p = at(i / n * 2 - 1, 0); b.cyl(main, p[0], p[1], p[2], 0.09, h * 2.2, 5); b.cone(cap, p[0], p[1] + h * 1.3, p[2], 0.13, 0.2, 5); }
  }
  return b.list.length ? b.mesh() : new THREE.Group();
}

// 帯の道の縁から地面まで、土手を下ろす
function banks(kit) {
  for (const s of kit.world.level.sheets) {
    if (s.move) continue;
    const P = [], N = [];
    for (const j of [0, s.nv]) for (let i = 0; i < s.nu; i++) {
      const a = s.pts[j * (s.nu + 1) + i], c = s.pts[j * (s.nu + 1) + i + 1];
      const A = [a[0], a[1] - 0.18, a[2]], C = [c[0], c[1] - 0.18, c[2]], A2 = [a[0], GROUND, a[2]], C2 = [c[0], GROUND, c[2]];
      P.push(...A, ...A2, ...C, ...C, ...A2, ...C2);
      const dx = c[0] - a[0], dz = c[2] - a[2], l = Math.hypot(dx, dz) || 1, f = j ? 1 : -1;
      for (let k = 0; k < 6; k++) N.push(-dz / l * f, 0, dx / l * f);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    kit.base.add(new THREE.Mesh(g, mats().side));
  }
}

// 2 次元の形。線は折れ線で与える
function flatShape(pts) { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.quadraticCurveTo(...p); return new THREE.ShapeGeometry(s, 8); }

// 台の縁を丘の丸みで地面へおろす。cloth の台には、波打つ端と房のある敷物をかける
function hills(kit) {
  const r = rng(57);
  for (const [x0, z0, w, d, top, grass, cloth] of [[28, -1, 7, 7, 6.48, '#3c6248'], [47, -1, 8, 7, 6.48, '#3c6248'], [56, -2, 10, 9, 8.6, '#76893e', true], [86, -1, 9, 7, 8.6, '#8c8c3c']]) {
    const H = top - GROUND, R = Math.min(1.9, H * 0.55), x1 = x0 + w, z1 = z0 + d;
    // 縁を一周する点と外向きの向き
    const ring = [];
    const side = (ax, az, bx, bz, nx, nz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35); for (let i = 0; i <= n; i++) ring.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n, nx, nz]); };
    const corner = (cx, cz, a) => { for (let i = 1; i < 7; i++) { const t = a + i / 7 * Math.PI / 2; ring.push([cx, cz, Math.cos(t), Math.sin(t)]); } };
    side(x0, z1, x1, z1, 0, 1); corner(x1, z1, -Math.PI * 1.5); side(x1, z1, x1, z0, 1, 0); corner(x1, z0, -Math.PI * 2);
    side(x1, z0, x0, z0, 0, -1); corner(x0, z0, Math.PI); side(x0, z0, x0, z1, -1, 0); corner(x0, z1, Math.PI / 2);
    ring.push(ring[0]);
    const at = (p, a, out = 0) => [p[0] + p[2] * (R * Math.sin(a) + out), GROUND + (H - 0.03) * Math.cos(a) + out * 0.4, p[1] + p[3] * (R * Math.sin(a) + out)];
    const sheet = (from, to, color, out) => {
      const P = [], N = [], C = [], c = col(color), steps = 8;
      let len = 0;
      for (let i = 0; i + 1 < ring.length; i++) {
        const p = ring[i], q = ring[i + 1], next = len + Math.hypot(q[0] + q[2] - p[0] - p[2], q[1] + q[3] - p[1] - p[3]);
        for (let k = 0; k < steps; k++) {
          const v = (pt, l, j) => { const a0 = from(l), a = a0 + (to(l) - a0) * j / steps; P.push(...at(pt, a, out)); N.push(pt[2] * Math.sin(a), Math.cos(a), pt[3] * Math.sin(a)); C.push(c.r, c.g, c.b); };
          v(p, len, k); v(p, len, k + 1); v(q, next, k); v(q, next, k); v(p, len, k + 1); v(q, next, k + 1);
        }
        len = next;
      }
      const g = new THREE.BufferGeometry();
      for (const [n, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
      kit.base.add(new THREE.Mesh(g, mats().two));
    };
    sheet(() => 0, () => Math.PI / 2, grass, 0);
    const edge = (l) => 0.88 + Math.sin(l * 2.6) * 0.13;
    if (cloth) {
      sheet(() => 0, edge, '#b23c2a', 0.05);
      sheet((l) => edge(l) - 0.3, (l) => edge(l) - 0.17, '#e8c04a', 0.08);
      sheet((l) => edge(l) - 0.1, edge, '#2f5a70', 0.08);
      sheet(() => 0.18, () => 0.27, '#efe2bc', 0.08);
    }
    const b = new Bag();
    let len = 0;
    for (let i = 0; i + 1 < ring.length; i++) {
      const p = ring[i], q = ring[i + 1];
      len += Math.hypot(q[0] + q[2] - p[0] - p[2], q[1] + q[3] - p[1] - p[3]);
      if (cloth) { const t = at(p, edge(len), 0.12); b.cone('#f2c24a', t[0], t[1] - 0.2, t[2], 0.09, -0.42, 5); b.ball('#b23c2a', t[0], t[1], t[2], 0.08, 0.08, 0); }
      // 草むら、花、根で外の地面へつなぐ
      const f = at(p, Math.PI / 2, r() * 0.7);
      for (let k = 0; k < 4; k++) b.cone(k % 2 ? '#8a9c40' : '#587838', f[0] + (r() - 0.5) * 0.5, GROUND + 0.25, f[2] + (r() - 0.5) * 0.5, 0.09, 0.4 + r() * 0.35, 4);
      if (i % 2 === 0) { const a = at(p, (cloth ? 1.15 : 0.45) + r() * 0.4, 0.09); b.ball(['#efe2bc', '#f2b032', '#d8502a'][i % 3], a[0], a[1], a[2], 0.13, 0.1, 0); b.ball('#f2b032', a[0], a[1] + 0.08, a[2], 0.05, 0.05, 0); }
      if (i % 11 === 4) {
        const a = at(p, cloth ? 1.0 : 0.55, 0.06), c = at(p, 1.25, 0.1), e = at(p, Math.PI / 2, 0.55);
        c[0] += (r() - 0.5) * 0.7; c[2] += (r() - 0.5) * 0.3;
        b.stick('#7a5232', a, c, 0.07, 5, 1.4); b.stick('#7a5232', c, e, 0.1, 5, 0.4); b.stick('#7a5232', c, [e[0] + 0.45, GROUND + 0.05, e[2] + 0.2], 0.05, 4, 0.4);
      }
    }
    kit.base.add(b.mesh());
  }
}

// 海の大きな巻き波と、跳ねる魚
function bigWaves(kit) {
  const b = new Bag();
  const outer = [[-3.2, 0], [-1.6, 0.3], [-0.9, 1.5], [-0.2, 3.1], [1.3, 2.9], [2.5, 2.7], [2.4, 1.6], [2.3, 0.9], [1.5, 1.0], [1.9, 1.5], [1.4, 1.9], [0.6, 2.4], [0.3, 1.4], [0.5, 0.3], [3.2, 0]];
  const shape = () => { const s = new THREE.Shape(); s.moveTo(...outer[0]); for (let i = 1; i + 1 < outer.length; i += 2) s.quadraticCurveTo(...outer[i], ...outer[i + 1]); return new THREE.ShapeGeometry(s, 10); };
  for (const [x, z, k] of [[109.5, 8.4, 1.15], [117.5, 9, 0.9], [126.5, 8.6, 1.25], [115, -3.2, 1]]) {
    const y = GROUND - 0.05;
    b.add(shape(), '#efe2bc', x, y, z, k * 1.07, k * 1.07, 1);
    b.add(shape(), '#2c6a8e', x + 0.02 * k, y, z + 0.03, k * 0.95, k * 0.93, 1);
    b.add(shape(), '#1c3f74', x - 0.2 * k, y, z + 0.06, k * 0.68, k * 0.62, 1);
    for (let i = 0; i < 6; i++) { const a = 2.5 - i * 0.55; b.ball('#f4ecd4', x + (1.0 + Math.cos(a) * 1.55) * k, y + (1.65 + Math.sin(a) * 1.5) * k, z + 0.1, 0.17 * k, 0.17 * k, 1); }
  }
  for (const [x, z, a] of [[112.8, 7.2, 0.5], [121.8, 7.6, -0.4], [123.2, 8.3, 0.3]]) {
    b.add(gBall(1), '#e8843a', x, GROUND + 0.75, z, 0.75, 0.34, 0.2, 0, 0, 0);
    b.add(gCone(4), '#c4452c', x - 0.85, GROUND + 0.75, z, 0.36, 0.5, 0.08, 0, 0, -Math.PI / 2);
    b.ball('#f4ecd4', x + 0.42, GROUND + 0.83, z + 0.18, 0.11, 0.11, 0); b.ball('#1a1214', x + 0.45, GROUND + 0.83, z + 0.28, 0.055, 0.055, 0);
    for (let i = 0; i < 3; i++) b.add(gDisc(8), '#f4c858', x - 0.3 + i * 0.25, GROUND + 0.72 + a * 0.05, z + 0.22, 0.1, 0.14, 1);
  }
  kit.base.add(b.mesh(mats().two));
}

// ───────── 乗り物と仕掛け ─────────
const follow = (kit, o, m) => { kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o; };

function hutMover(m, kit) {
  const o = new THREE.Group(), body = new THREE.Group();
  // 縁側。玉はこの上に乗る
  const deck = new Bag();
  for (let i = 0; i < 8; i++) deck.box(i % 2 ? '#c99a4e' : '#b5823c', -m.hw + (i + 0.5) * m.hw / 4, -0.08, 0, m.hw / 4 - 0.02, 0.16, m.hd * 2);
  for (const z of [-m.hd, m.hd]) {
    deck.box('#c4452c', 0, -0.22, z, m.hw * 2 + 0.1, 0.16, 0.14);
    for (let i = 0; i < 9; i++) deck.add(gDisc(8), '#efe2bc', -m.hw + 0.2 + i * (m.hw * 2 - 0.4) / 8, -0.22, z + Math.sign(z) * 0.08, 0.07, 0.07, 1, 0, z < 0 ? Math.PI : 0);
  }
  for (const x of [-m.hw, -m.hw * 0.33, m.hw * 0.33, m.hw]) { deck.cyl('#8e5c34', x, 0.22, m.hd, 0.06, 0.45, 6); }
  deck.box('#e2b13c', 0, 0.42, m.hd, m.hw * 2, 0.07, 0.07);
  o.add(deck.mesh());
  // 小屋の本体は縁側の奥
  const hb = new Bag(), r = rng(7);
  hb.box('#6a4028', 0, 0.05, 0, 3.3, 0.2, 2);
  isba(hb, 0, 0.1, 0, 3, 1.9, 1.7, () => 0.9, true);
  // 開いた戸口と、かまどの火
  hb.box('#2a1a18', 0, 0.75, 0.87, 0.8, 1.3, 0.04);
  hb.add(gDome(12), '#efe2bc', 0, 0.2, 0.9, 0.36, 0.55, 0.06);
  hb.add(gDome(10), '#f28a24', 0, 0.22, 0.94, 0.2, 0.34, 0.05);
  // 屋根のうろこ板。段ごとに半分ずらして丸い先を並べる
  const roofAngle = Math.atan2(1.26, 1.8);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 9 - (i % 2); j++) {
    const k = (i + 0.3) / 6.2;
    hb.ball(i % 2 ? '#c4722a' : '#a85a22', s * 1.8 * (1 - k), 2.09 + 1.26 * k, -1.0 + j * 0.245 + (i % 2) * 0.122, 0.15, 0.045, 0);
  }
  for (const s of [-1, 1]) hb.box('#efe2bc', s * 0.9, 2.11 + 0.63, 1.12, Math.hypot(1.8, 1.26), 0.1, 0.08, 0, -s * roofAngle);
  // 屋根の馬の頭の飾り
  for (const s of [-1, 1]) hb.stick('#efe2bc', [0, 3.3, 0.9], [s * 0.45, 3.85, 0.9], 0.08, 5), hb.ball('#efe2bc', s * 0.55, 3.82, 0.9, 0.16, 0.12, 0);
  hb.box('#8a4a32', 0.9, 3.0, -0.3, 0.36, 0.9, 0.36); hb.box('#5a3622', 0.9, 3.5, -0.3, 0.46, 0.14, 0.46);
  body.add(hb.mesh()); body.position.set(0, 0, -m.hd - 1.3); body.scale.setScalar(1.32); o.add(body);
  // おばあさん。縁側の隅でお茶を差し出す
  const g = new Bag();
  g.cone('#a83a30', 0, 0.45, 0, 0.36, 0.9, 10); g.box('#efe2bc', 0, 0.36, 0.25, 0.26, 0.5, 0.05); g.ball('#e8b890', 0, 0.98, 0.02, 0.19, 0.19);
  g.add(gDome(10), '#2f6d78', 0, 1.02, -0.02, 0.23, 0.22, 0.23); g.cone('#2f6d78', 0, 0.84, -0.14, 0.2, 0.3, 4);
  g.ball('#2a1a18', -0.07, 1.0, 0.19, 0.025, 0.03, 0); g.ball('#2a1a18', 0.07, 1.0, 0.19, 0.025, 0.03, 0);
  g.stick('#a83a30', [0.16, 0.7, 0.05], [0.4, 0.62, 0.32], 0.07); g.cyl('#efe2bc', 0.42, 0.7, 0.34, 0.11, 0.16, 8); g.add(gDisc(8), '#8a4a22', 0.42, 0.79, 0.34, 0.09, 0.09, 1, -Math.PI / 2);
  const gran = g.mesh(); gran.position.set(-m.hw + 0.35, 0, -m.hd + 0.1); gran.rotation.y = 0.6; gran.scale.setScalar(1.3); o.add(gran);
  // 鳥の足。膝を曲げて歩く
  const legs = [-1, 1].map((s) => {
    const leg = new THREE.Group(), up = new Bag(), low = new Bag();
    up.stick('#f0b43a', [0, 0, 0], [-0.55, -1.75, 0], 0.25, 7, 0.9); up.ball('#c4722a', -0.55, -1.75, 0, 0.27); up.ball('#8a4a2a', 0, -0.5, 0, 0.42, 0.36, 1); for (let i = 0; i < 6; i++) up.cone(i % 2 ? '#a85a22' : '#c4722a', Math.cos(i) * 0.3, -0.75, Math.sin(i) * 0.3, 0.14, -0.42, 5);
    for (let i = 1; i < 6; i++) up.cyl('#a85a22', -0.55 * i / 6, -1.75 * i / 6, 0, 0.215, 0.05, 7, 1, -0.3);
    const L = m.py - GROUND - 0.2 - 1.75;
    low.stick('#f0b43a', [0, 0, 0], [0.55, -L, 0], 0.2, 7);
    for (const a of [-0.7, 0, 0.7, Math.PI]) { const e = [0.55 + Math.cos(a) * 0.8, -L, Math.sin(a) * 0.8]; low.stick('#e2a834', [0.55, -L + 0.05, 0], e, 0.11, 6, 0.6); low.cone('#3a2a22', e[0], e[1] + 0.04, e[2], 0.07, 0.18, 5); }
    const a = up.mesh(), c = low.mesh(); c.position.set(-0.55, -1.75, 0); leg.add(a, c); leg.position.set(s * (m.hw - 0.35), -0.15, m.hd - 0.6); leg.scale.setScalar(1); o.add(leg);
    return { leg, c };
  });
  let up = 0;
  kit.anim.push((t, w) => {
    const near = w.ball.x > m.a[0] - 9 || m.s > 0;
    up = clamp01(up + (near ? 0.6 : -1.5) / 60);
    const k = smooth(up), walk = m.going ? Math.sin(m.s * 16) : 0;
    // 眠っている小屋は低く座り、後ろを向いている
    body.position.y = -(1 - k) * 2.3 + Math.abs(walk) * 0.1; body.rotation.y = (1 - k) * 2.7; body.rotation.z = walk * 0.05;
    legs.forEach(({ leg }, i) => { leg.rotation.z = m.going ? Math.sin(m.s * 16 + i * Math.PI) * 0.3 : 0; leg.scale.y = 1; });
    gran.rotation.z = walk * 0.04;
  });
  S.hut = m;
  return follow(kit, o, m);
}

// 太さのそろった墨の縁を持つ毛の房。付け根から angle の向きへ伸びる
function lock(b, color, x, y, z, len, wid, angle, side) {
  const shape = () => flatShape([[0, -0.5], [0.5, -0.48, 1.18, 0.14], [0.66, -0.06, 0.52, 0.08], [0.46, 0.34, 0, 0.5], [-0.2, 0, 0, -0.5]]);
  const ry = side < 0 ? Math.PI : 0, rz = side < 0 ? Math.PI - angle : angle;
  b.add(shape(), '#423e4c', x - Math.cos(angle) * 0.02, y - Math.sin(angle) * 0.02, z, len + 0.06, wid + 0.05, 1, 0, ry, rz);
  b.add(shape(), color, x, y, z + side * 0.015, len, wid, 1, 0, ry, rz);
}

function wolfMover(m, kit) {
  const o = new THREE.Group(), body = new Bag(), hw = m.hw, hd = m.hd;
  const fur = '#9c99a6', dark = '#86838f', light = '#b2afba', white = '#dedacf';
  // 弓なりの胴: 大きな胸、締まった腹、盛り上がる腰
  body.ball(fur, 1.15, -1.3, 0, 1.3, 1.2, 2); body.ball(fur, -0.1, -0.95, 0, 1.45, 0.8, 2); body.ball(dark, -1.65, -0.9, 0, 1.15, 0.95, 2);
  body.ball(dark, -2.05, -0.55, 0, 0.75, 0.6, 2);
  // 首と頭、長い鼻先
  body.stick(fur, [1.6, -1.0, 0], [2.85, 0.5, 0], 0.85, 10, 0.72);
  body.ball(fur, 3.05, 0.72, 0, 0.8, 0.72, 2);
  body.stick(light, [3.45, 0.62, 0], [4.95, 0.36, 0], 0.44, 9, 0.48);
  body.stick(white, [3.4, 0.28, 0], [4.55, 0.12, 0], 0.22, 7, 0.5);
  body.ball('#241c24', 5.02, 0.42, 0, 0.23, 0.2, 1);
  for (const s of [-1, 1]) {
    // 三角の耳
    body.add(flatShape([[-0.42, 0], [-0.3, 0.75, 0.02, 1.25], [0.34, 0.75, 0.42, 0]]), dark, 2.75, 1.28, s * 0.46, 1, 1, 1, -s * 0.18);
    body.add(flatShape([[-0.22, 0.1], [-0.14, 0.6, 0.02, 0.9], [0.2, 0.6, 0.22, 0.1]]), '#e8a088', 2.77, 1.28, s * 0.475, 1, 1, 1, -s * 0.18);
    // やさしい目: 丸い黒目に光、なだらかな上まぶたと眉
    const z = s * 0.74;
    body.add(gDisc(16), white, 3.34, 0.86, z, 0.25, 0.21, 1); body.add(gDisc(16), '#5a3418', 3.37, 0.84, z + s * 0.012, 0.165, 0.175, 1);
    body.add(gDisc(10), '#ffffff', 3.43, 0.91, z + s * 0.024, 0.055, 0.055, 1);
    body.stick('#3a3644', [3.04, 0.94, z + s * 0.03], [3.36, 1.12, z + s * 0.03], 0.035, 5); body.stick('#3a3644', [3.36, 1.12, z + s * 0.03], [3.64, 0.95, z + s * 0.02], 0.035, 5);
    body.stick('#3a3644', [3.75, 0.28, s * 0.4], [4.2, 0.16, s * 0.32], 0.035, 5); body.stick('#3a3644', [4.2, 0.16, s * 0.32], [4.65, 0.24, s * 0.22], 0.035, 5);
    body.add(gDisc(10), '#e8a088', 3.3, 0.45, s * 0.77, 0.17, 0.11, 1);
    // 頬の房
    for (let i = 0; i < 4; i++) lock(body, i % 2 ? white : light, 3.05 - i * 0.12, 0.5 - i * 0.14, s * (0.79 + i * 0.012), 0.85, 0.3, 3.45 + i * 0.2, s);
    // 胸のたてがみ。三段に重ねる
    for (let i = 0; i < 9; i++) lock(body, i % 2 ? light : white, 2.75 - i * 0.14, 0.15 - i * 0.24, s * (1.0 + i * 0.012), 1.3, 0.44, 3.85 + i * 0.12, s);
    for (let i = 0; i < 8; i++) lock(body, i % 2 ? fur : light, 2.2 - i * 0.1, 0.35 - i * 0.27, s * (1.16 + i * 0.012), 1.15, 0.4, 3.55 + i * 0.12, s);
    for (let i = 0; i < 6; i++) lock(body, i % 2 ? white : light, 2.25 - i * 0.22, -1.15 - i * 0.2, s * (1.32 + i * 0.008), 0.95, 0.34, 4.1 + i * 0.1, s);
    // 腹と腰の房は後ろへ流れる
    for (let i = 0; i < 7; i++) lock(body, i % 2 ? fur : light, 0.8 - i * 0.42, -1.45 + Math.abs(i - 3) * 0.04, s * (1.2 - i * 0.006), 1.0, 0.3, 3.45, s);
    for (let i = 0; i < 6; i++) lock(body, i % 2 ? dark : fur, -1.15 - (i % 3) * 0.38, -0.5 - Math.floor(i / 3) * 0.5, s * (1.17 + i * 0.008), 1.0, 0.34, 3.3 + i * 0.07, s);
  }
  // 額の房
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lock(body, i % 2 ? fur : dark, 2.95 - i * 0.22, 1.28 - i * 0.12, s * (0.62 + i * 0.03), 0.75, 0.34, 2.9 + i * 0.22, s);
  o.add(body.mesh(mats().two));

  // 鞍布。上が玉の乗る床で、両脇へ丸い裾を垂らす
  const cloth = new Bag();
  cloth.box('#b23c2a', 0, -0.13, 0, hw * 2, 0.22, hd * 2);
  cloth.box('#e8c04a', 0, -0.017, 0, hw * 2 - 0.2, 0.012, hd * 2 - 0.2); cloth.box('#b23c2a', 0, -0.013, 0, hw * 2 - 0.5, 0.012, hd * 2 - 0.5);
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { cloth.add(gDisc(4), (i + j) % 2 ? '#efe2bc' : '#2f5a70', i * 0.52, -0.004, j * 0.68, 0.22, 0.22, 1, -Math.PI / 2); cloth.add(gDisc(4), '#e8c04a', i * 0.52, -0.002, j * 0.68, 0.1, 0.1, 1, -Math.PI / 2); }
  const flap = () => flatShape([[-1, 0], [0, 0, 1, 0], [1.1, -0.75, 0.55, -0.95], [0, -1.2, -0.55, -0.95], [-1.1, -0.75, -1, 0]]);
  for (const s of [-1, 1]) {
    const z = s * (hd + 0.14);
    cloth.add(flap(), '#e8c04a', 0, -0.02, z, hw, 0.95, 1);
    cloth.add(flap(), '#b23c2a', 0, -0.07, z + s * 0.02, hw * 0.86, 0.79, 1);
    for (let i = -2; i <= 2; i++) { cloth.add(gDisc(4), '#efe2bc', i * 0.5, -0.4, z + s * 0.04, 0.2, 0.25, 1); cloth.add(gDisc(4), '#2f5a70', i * 0.5, -0.4, z + s * 0.05, 0.09, 0.12, 1); }
    for (let i = -4; i <= 4; i++) { const x = i * hw / 4.4, y = -1.14 + i * i * 0.022; cloth.ball('#2f5a70', x, y, z, 0.08, 0.08, 0); cloth.cone('#f2c24a', x, y - 0.2, z, 0.09, -0.36, 5); }
  }
  o.add(cloth.mesh(mats().two));

  // ふさふさの尾。風に流れる房を重ねる
  const tail = new Bag();
  const curve = [[0, 0], [-0.55, 0.14], [-1.1, 0.38], [-1.65, 0.68], [-2.2, 0.9]];
  curve.forEach(([x, y], i) => {
    const rr = [0.34, 0.52, 0.64, 0.58, 0.4][i];
    tail.ball(i > 3 ? light : dark, x, y, 0, rr, rr * 0.9, 2);
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) lock(tail, i > 2 ? white : (k + i) % 2 ? fur : light, x + 0.1, y + k * rr * 0.62, s * (rr * 0.92 + 0.03 + k * 0.012 + i * 0.006), 1.0, 0.46, Math.PI - 0.38 + k * 0.3, s);
  });
  const tm = tail.mesh(mats().two); tm.position.set(-2.45, -0.6, 0); o.add(tm);

  // 走って前後に伸びる脚
  const F = -(m.py - GROUND) + 0.16;
  const limb = (joints, z, c) => {
    const b = new Bag(), [hx, hy] = joints[0];
    const pts = joints.map(([x, y]) => [x - hx, y - hy, 0]);
    const rad = [0.46, 0.26, 0.18];
    for (let i = 0; i + 1 < pts.length; i++) { b.stick(c, pts[i], pts[i + 1], rad[i], 8, i ? 1 : 0.6); b.ball(c, ...pts[i + 1], rad[i] * 0.72, rad[i] * 0.72, 1); }
    const e = pts[pts.length - 1];
    b.ball(white, e[0] + 0.18, e[1], 0, 0.36, 0.2, 1); for (const k of [-0.16, 0.06, 0.26]) b.ball('#3a3644', e[0] + 0.24 + k, e[1] - 0.06, 0.24, 0.045, 0.05, 0);
    b.ball(c, 0, 0, 0, 0.55, 0.62, 1);
    for (let i = 0; i < 3; i++) lock(b, i % 2 ? light : c, -0.1 + i * 0.16, -0.25 - i * 0.22, Math.sign(z) * 0.5, 0.7, 0.34, 3.9 + i * 0.1, Math.sign(z));
    const q = b.mesh(mats().two); q.position.set(hx, hy, z); o.add(q); return q;
  };
  const legs = [
    limb([[1.35, -1.6], [2.3, -2.75], [3.45, F + 0.35]], 0.85, fur), limb([[1.0, -1.7], [1.25, -2.9], [2.15, F]], -0.75, dark),
    limb([[-1.65, -1.2], [-1.5, -2.45], [-2.85, -3.0], [-3.25, F + 0.3]], 0.85, fur), limb([[-1.4, -1.3], [-0.85, -2.45], [-1.75, -3.1], [-1.55, F]], -0.75, dark),
  ];
  kit.anim.push((t, w) => {
    legs.forEach((q, i) => { q.rotation.z = m.going ? Math.sin(m.s * 30 + [0, Math.PI * 0.4, Math.PI, Math.PI * 1.4][i]) * 0.22 : 0; });
    // 手前の敷物にかぶらないよう、待つ間は尾を下ろす
    tm.rotation.z = Math.sin(t * (m.going ? 7 : 2)) * 0.1 + (w.ball.x < 60 ? 1.15 : 0);
  });
  S.wolf = m;
  return follow(kit, o, m);
}

function mortarMover(m, kit) {
  const o = new THREE.Group(), pot = new THREE.Group(), pestle = new THREE.Group(), b = new Bag();
  const prof = [[0.05, -1.25], [0.5, -1.2], [0.42, -0.95], [0.85, -0.5], [1.0, -0.02], [0.93, 0.03], [0.74, -0.18], [0.05, -0.3]].map(([x, y]) => new THREE.Vector2(x, y));
  b.add(new THREE.LatheGeometry(prof, 18), '#a46c3c', 0, 0, 0);
  for (const [y, r, c] of [[-0.07, 1.01, '#c4452c'], [-0.3, 0.93, '#efe2bc'], [-0.55, 0.85, '#2f6d78'], [-0.95, 0.45, '#c4452c']]) b.cyl(c, 0, y, 0, r, 0.09, 18);
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.ball('#f2b430', Math.cos(a) * 0.93, -0.42, Math.sin(a) * 0.93, 0.08, 0.08, 0); }
  pot.add(b.mesh(mats().two));
  const s = new Bag();
  s.cyl('#8e5c34', 0, 0.5, 0, 0.11, 2, 8); s.cyl('#a46c3c', 0, 1.6, 0, 0.24, 0.5, 9); s.cyl('#a46c3c', 0, -0.6, 0, 0.2, 0.45, 9); s.cyl('#c4452c', 0, 1.34, 0, 0.26, 0.09, 9);
  pestle.add(s.mesh()); pestle.position.set(1.25, -0.1, -0.5); pestle.rotation.z = -0.25; o.add(pot, pestle);
  // 臼の台
  const stand = new Bag(); stand.cyl('#6a4028', m.x, m.y - 0.02, m.z, 1.15, 0.04, 18); kit.base.add(stand.mesh());
  let flying = false, back = 1, from = new THREE.Vector3(); const home = new THREE.Vector3(m.x, m.y + 0.04, m.z), v = new THREE.Vector3();
  o.position.copy(home);
  kit.anim.push((t, w) => {
    const p = w.ball;
    const air = m.hit > 0 && w.t - m.hit < 2.5 && !p.dead && (!p.ground || w.t - m.hit < 0.4);
    if (flying && !air) { back = 0; from.copy(o.position); }
    flying = air;
    if (flying) {
      o.position.set(p.x, p.y - 0.33, p.z); o.rotation.z = -clamp01(p.vx / 9) * 0.12;
      pestle.rotation.x = Math.sin(t * 9) * 0.5;
    } else {
      back = Math.min(1, back + 1 / 120); const k = smooth(back);
      v.copy(from).lerp(home, k); if (back < 1) v.y += Math.sin(k * Math.PI) * 2; else v.copy(home);
      o.position.copy(v); o.rotation.z = 0; pestle.rotation.x = 0;
    }
  });
  return o;
}

function roller(kind, m, kit) {
  const o = new THREE.Group(), spin = new THREE.Group(), b = new Bag();
  if (kind === 'ringo') {
    b.ball('#d03a24', 0, 0, 0, 0.36, 0.33, 2); b.cyl('#5a3622', 0, 0.38, 0, 0.035, 0.18, 5); b.add(gBall(0), '#5a8438', 0.13, 0.42, 0, 0.14, 0.03, 0.08, 0, 0, 0.4); b.ball('#f0c060', 0.14, 0.14, 0.27, 0.07, 0.1, 0);
    spin.add(b.mesh()); spin.position.y = 0.34;
  } else {
    b.cyl('#a46c3c', 0, 0, 0, 0.38, 0.72, 12, 1, 0, Math.PI / 2);
    for (const z of [-0.26, 0.26]) b.cyl('#3a2a2a', 0, 0, z, 0.4, 0.08, 12, 1, 0, Math.PI / 2);
    b.cyl('#c4452c', 0, 0, 0, 0.405, 0.16, 12, 1, 0, Math.PI / 2);
    for (const z of [-0.37, 0.37]) b.add(gDisc(12), '#d9a860', 0, 0, z, 0.3, 0.3, 1, 0, z < 0 ? Math.PI : 0);
    spin.add(b.mesh()); spin.position.y = 0.4;
  }
  o.add(spin);
  let last = m.pz || m.z || 0;
  kit.anim.push((t, w) => {
    let y = m.py;
    if (kind === 'taru') { const s = w.level.sheets?.find((q) => q.move); if (s) y += s.move(w.t, (m.px - 109.8) / 20.4, 0.5); }
    o.position.set(m.px, y, m.pz);
    spin.rotation.x += (m.pz - last) / 0.36; last = m.pz;
  });
  return o;
}

function shroomBump(m, kit) {
  const b = new Bag(), r = rng(Math.round(m.x * 7));
  toadstool(b, 0, 0, 0, 0.62, r);
  const o = new THREE.Group(); o.add(b.mesh()); o.position.set(m.x, m.y, m.z);
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
}

function millstone(m, kit) {
  const o = new THREE.Group(), b = new Bag();
  b.cyl('#a8a49a', 0, -0.13, 0, m.r, 0.28, 28);
  b.cyl('#6c6660', 0, -0.33, 0, m.r * 1.06, 0.12, 28);
  b.cyl('#8a5a32', 0, 0.03, 0, 0.3, 0.05, 12);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.box('#6c6660', Math.cos(a) * m.r * 0.6, 0.012, -Math.sin(a) * m.r * 0.6, m.r * 0.66, 0.012, 0.09, a + 0.25); b.box('#c4452c', Math.cos(a + 0.39) * m.r * 0.86, 0.014, -Math.sin(a + 0.39) * m.r * 0.86, 0.22, 0.012, 0.22, a); }
  o.add(b.mesh()); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
  const s = new Bag(); s.cyl('#8a7a6a', m.x, (GROUND + m.y - 0.4) / 2, m.z, 0.9, m.y - 0.4 - GROUND, 10); kit.base.add(s.mesh());
  return o;
}

function mover(m, kit) {
  if (m.type === 'tray') return m.skin === 'koya' ? hutMover(m, kit) : wolfMover(m, kit);
  if (m.type === 'spring') return mortarMover(m, kit);
  if (m.type === 'slider') return roller(m.skin, m, kit);
  if (m.type === 'bump') return shroomBump(m, kit);
  if (m.type === 'disc') return millstone(m, kit);
  return null;
}

// ───────── 金の鳥 ─────────
function featherShape(len, wid) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(wid * 0.35, len * 0.3, wid * 1.3, len * 0.72, 0, len); s.bezierCurveTo(-wid * 1.3, len * 0.72, -wid * 0.35, len * 0.3, 0, 0);
  return new THREE.ShapeGeometry(s, 10);
}
function feather(len, wid, c1, c2, eye) {
  const b = new Bag();
  b.add(featherShape(len, wid), c1, 0, 0, 0);
  b.add(featherShape(len * 0.8, wid * 0.56), c2, 0, len * 0.08, 0.02);
  b.box('#fff0b0', 0, len * 0.42, 0.045, wid * 0.07, len * 0.74, 0.01);
  if (eye) { b.add(gDisc(14), '#c4302a', 0, len * 0.76, 0.05, wid * 0.42, wid * 0.55, 1); b.add(gDisc(14), '#1f6a72', 0, len * 0.76, 0.06, wid * 0.26, wid * 0.36, 1); b.add(gDisc(10), '#ffe890', 0, len * 0.78, 0.07, wid * 0.11, wid * 0.15, 1); }
  const m = b.mesh(paintMat({ vcol: true, side: THREE.DoubleSide, glow: 0.12 }));
  return m;
}
function firebird() {
  const g = new THREE.Group(), tail = [], wings = [];
  const N = 15;
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < N - layer; i++) {
    const k = (i + layer * 0.5) / (N - 1) * 2 - 1;
    const f = layer ? feather(4.4 - Math.abs(k) * 0.6, 0.55, '#e8562a', '#f6b832', true) : feather(6.4 - Math.abs(k) * 1.1, 0.68, i % 2 ? '#f2a526' : '#d8432a', i % 2 ? '#ffd45a' : '#f29a2c', true);
    f.position.set(0, 0.4, -0.3 + layer * 0.12 + i * 0.004); g.add(f); tail.push({ f, a: k * 2.05 });
  }
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.45, 0.3, 0.3);
    for (let i = 0; i < 7; i++) { const f = feather(3.3 - i * 0.26, 0.36, i % 2 ? '#d8432a' : '#f2a526', '#ffd45a', false); f.rotation.z = -s * (0.75 + i * 0.24); f.position.z = i * 0.02; w.add(f); }
    g.add(w); wings.push({ w, s });
  }
  const b = new Bag();
  b.ball('#f6b832', 0, 0, 0.55, 0.66, 0.95, 2); b.ball('#e8562a', 0, -0.3, 0.9, 0.42, 0.5, 2);
  b.stick('#f6b832', [0, 0.5, 0.6], [0.1, 1.55, 0.95], 0.3, 10, 0.7); b.ball('#ffd45a', 0.14, 1.75, 1.0, 0.36, 0.34, 2);
  b.stick('#c4302a', [0.4, 1.74, 1.05], [0.82, 1.6, 1.1], 0.13, 7, 0.05); b.ball('#2a1a18', 0.3, 1.86, 1.3, 0.065, 0.075, 0);
  for (let i = -2; i <= 2; i++) { b.stick('#e8562a', [0.1, 2.0, 1.0], [0.1 + i * 0.22, 2.55 - Math.abs(i) * 0.1, 1.0], 0.025, 4); b.ball('#ffd45a', 0.1 + i * 0.22, 2.58 - Math.abs(i) * 0.1, 1.0, 0.09, 0.09, 0); }
  // 胸は朱の地に金の首かざり
  for (let i = -3; i <= 3; i++) b.ball('#ffd45a', i * 0.14, 0.34 - (9 - i * i) * 0.035, 1.34, 0.07, 0.09, 0);
  g.add(b.mesh(paintMat({ vcol: true, glow: 0.1 })));
  return { g, tail, wings };
}

// ───────── 玉は丸まった金の羽根 ─────────
function featherBall(kit) {
  const tex = drawn(512, 256, (g, W, H) => {
    g.fillStyle = '#f59a12'; g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    for (let i = -2; i < 10; i++) {
      g.strokeStyle = '#b8281c'; g.lineWidth = 22; g.beginPath(); g.moveTo(i * 64, H); g.bezierCurveTo(i * 64 + 70, H * 0.7, i * 64 + 40, H * 0.3, i * 64 + 130, 0); g.stroke();
      g.strokeStyle = '#ffe488'; g.lineWidth = 8;
      for (let k = 1; k < 8; k++) { const y = H * k / 8, x = i * 64 + 90 - k * 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y + 2, x + 22, y - 16); g.stroke(); }
    }
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20), new THREE.MeshBasicMaterial({ map: tex, color: '#fff4e0' }));
  const plume = feather(0.62, 0.17, '#d8432a', '#ffd45a', false); plume.userData.fx = true;
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ color: '#14101c', transparent: true, opacity: 0.45, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.userData.fx = ball.userData.fx = true;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,e;void main(){float k=pow(max(dot(normalize(n),normalize(e)),0.),3.);gl_FragColor=vec4(vec3(1.,.55,.12)*k*.2,1.);}`,
  }));
  halo.userData.fx = true; ball.add(halo);
  kit.base.add(ball, plume, blob);
  return { ball, plume, blob };
}

// ───────── 組み立て ─────────
const S = {};
const POST_U = { uPlace: { value: 0 }, uDeco: { value: null } };
function build(kit) {
  const trail = document.createElement('canvas'); trail.width = 1032; trail.height = 78;
  const tg = trail.getContext('2d'); tg.fillStyle = '#000'; tg.fillRect(0, 0, 1032, 78);
  U.uTrail.value = new THREE.CanvasTexture(trail); U.uFin.value = 0;
  S.trail = { tg, last: null };

  const deco = decoAtlas(); deco.colorSpace = THREE.NoColorSpace; deco.wrapS = THREE.RepeatWrapping;
  POST_U.uDeco.value = deco;

  const land = new THREE.Mesh(new THREE.PlaneGeometry(230, 62), mats().land);
  land.rotation.x = -Math.PI / 2; land.position.set(75, GROUND, 4); kit.base.add(land);
  banks(kit); scenery(kit); hills(kit); bigWaves(kit);

  // 仕掛けではない遊び: きのこを背負うはりねずみ、屋根の猫、指輪をくわえた魚
  const hedge = new Bag();
  hedge.ball('#7a5a40', 0, 0.35, 0, 0.5, 0.38, 2); for (let i = 0; i < 34; i++) { const a = i * 2.4, e = 0.25 + (i % 5) * 0.23; hedge.stick('#4a342a', [Math.cos(a) * Math.cos(e) * 0.4, 0.35 + Math.sin(e) * 0.3, Math.sin(a) * Math.cos(e) * 0.4], [Math.cos(a) * Math.cos(e) * 0.66 - 0.08, 0.35 + Math.sin(e) * 0.56, Math.sin(a) * Math.cos(e) * 0.66], 0.05, 4, 0.1); }
  hedge.ball('#e0b888', 0.48, 0.28, 0, 0.22, 0.19, 1); hedge.ball('#2a1a18', 0.7, 0.3, 0, 0.06, 0.06, 0); hedge.ball('#2a1a18', 0.58, 0.38, 0.14, 0.04, 0.04, 0);
  toadstool(hedge, -0.05, 0.6, 0, 0.42, rng(3));
  const h = hedge.mesh(); h.scale.setScalar(1.25); kit.base.add(h);
  const fish = new Bag();
  fish.ball('#d8743a', 0, 0, 0, 0.75, 0.42, 2); fish.cone('#c4452c', -1.0, 0, 0, 0.42, 0.6, 4); for (let i = 0; i < 6; i++) fish.add(gDisc(8), '#f2b430', -0.4 + (i % 3) * 0.32, (i < 3 ? 0.12 : -0.14), 0.72 - Math.abs(i % 3 - 1) * 0.08, 0.14, 0.14, 1);
  fish.ball('#f4ecd4', 0.46, 0.12, 0.34, 0.13, 0.13, 0); fish.ball('#2a1a18', 0.48, 0.12, 0.46, 0.06, 0.06, 0); fish.add(new THREE.TorusGeometry(0.17, 0.045, 6, 16), '#ffe070', 0.86, -0.04, 0, 1);
  const f = fish.mesh(); f.scale.setScalar(0.75); f.rotation.order = 'ZYX'; kit.base.add(f);
  const cat = new Bag();
  cat.ball('#3a3038', 0, 0.3, 0, 0.34, 0.3, 1); cat.ball('#3a3038', 0.22, 0.68, 0.06, 0.22, 0.2, 1); for (const s of [-1, 1]) { cat.cone('#3a3038', 0.22 + s * 0.13, 0.9, 0.06, 0.08, 0.18, 4); cat.ball('#f2c030', 0.22 + s * 0.08, 0.7, 0.26, 0.045, 0.055, 0); }
  cat.stick('#3a3038', [-0.3, 0.2, 0], [-0.62, 0.62, 0.1], 0.07, 6);
  const c = cat.mesh(); c.position.set(6.2, GROUND + 4.55, -3.1); kit.base.add(c);
  // 波間の鯨。背に小さな家
  const wh = new Bag();
  wh.ball('#3c5a7a', 0, 0, 0, 2.6, 1.1, 2); wh.ball('#e6dcc0', 0.3, -0.35, 0.35, 2.3, 0.75, 2); wh.ball('#f4ecd4', 1.8, 0.35, 0.85, 0.17, 0.17, 0); wh.ball('#1a1214', 1.83, 0.35, 1.0, 0.08, 0.08, 0);
  wh.cone('#3c5a7a', -2.8, 0.5, 0, 0.9, 1.2, 4); isba(wh, -0.4, 0.9, 0, 1.1, 0.7, 0.8, rng(4), true); fir(wh, 0.7, 0, 1.4, () => 0); 
  const whale = wh.mesh(); kit.base.add(whale);

  const bird = firebird(); bird.g.visible = false; kit.base.add(bird.g);
  const fb = featherBall(kit);

  kit.anim.push((t, w) => {
    U.uT.value = t;
    kit.base.updateWorldMatrix(true, false); U.uInv.value.copy(kit.base.matrixWorld).invert();
    const p = w.ball;
    // はりねずみは玉が来ると歩きだす
    const hk = smooth((p.x - 17) / 8); h.position.set(20 + hk * 5, GROUND + 0.02 + Math.abs(Math.sin(hk * 24)) * 0.08, 6.6 - hk * 0.4); h.rotation.y = -0.2;
    // 魚は狼が川を渡るころに跳ねる
    const jk = p.x > 68 && p.x < 86 ? (t * 0.55) % 1 : -1;
    f.visible = jk >= 0; if (jk >= 0) { f.position.set(73 + jk * 6, GROUND - 0.4 + Math.sin(jk * Math.PI) * 3, -4.5); f.rotation.z = Math.cos(jk * Math.PI) * 1.1; }
    whale.position.set(120, GROUND - 0.2 + Math.sin(t * 0.8) * 0.2, 10.5); whale.rotation.z = Math.sin(t * 0.8) * 0.03;
    c.rotation.y = Math.sin(t * 0.9) * 0.4;
    // 羽根の玉は転がった向きに回る
    fb.ball.position.set(p.x, p.y + 0.01, p.z);
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0.05) fb.ball.rotateOnWorldAxis(new THREE.Vector3(p.vz, 0, -p.vx).normalize().applyQuaternion(kit.base.getWorldQuaternion(new THREE.Quaternion())), sp / 0.3 / 60);
    fb.ball.visible = !p.smashed;
    const back = sp > 0.3 ? Math.atan2(-p.vz, -p.vx) : -2.4;
    fb.plume.visible = !p.smashed && !w.done;
    fb.plume.position.set(p.x + Math.cos(back) * 0.22, p.y + 0.14, p.z + Math.sin(back) * 0.22);
    fb.plume.rotation.set(0, -back, -Math.PI / 2 + 0.5 + Math.sin(t * 6) * 0.1, 'YXZ');
    const under = w.below(p.x, p.y, p.z);
    fb.blob.visible = Number.isFinite(under) && !p.smashed; fb.blob.position.set(p.x, under + 0.03, p.z); fb.blob.scale.setScalar(Math.max(0.4, 1 - (p.y - under) * 0.12));
    // 通った所に金の色がつく
    if (p.ground && !p.dead) {
      const x = (p.x + 4) * 6, z = (p.z + 4) * 6, at = S.trail.last;
      if (!at || Math.hypot(x - at[0], z - at[1]) > 2) {
        tg.strokeStyle = '#fff'; tg.lineWidth = 6; tg.lineCap = 'round'; tg.beginPath();
        const a = at && Math.hypot(x - at[0], z - at[1]) < 14 ? at : [x, z]; tg.moveTo(a[0], a[1]); tg.lineTo(x + 0.01, z); tg.stroke();
        S.trail.last = [x, z]; U.uTrail.value.needsUpdate = true;
      }
    } else S.trail.last = null;
  });
  S.bird = bird; S.base = kit.base; S.fin = 0; S.ball = fb;
}

// 締め。鳥が降り、羽根が翼に戻って、尾が空いっぱいに広がる
const FIN_AT = new THREE.Vector3(150.5, 13.4, -3.6);
function finale(w, { camera, dt = 0.016 }) {
  const bird = S.bird;
  S.fin = w.done ? S.fin + dt : 0;
  const near = smooth((w.ball.x - 143) / 6);
  bird.g.visible = near > 0;
  if (!near) { U.uFin.value = 0; return; }
  const t = S.fin, down = smooth(t / 2.2), open = smooth((t - 1.4) / 2.2), flap = Math.sin(t * 2.6 + w.t);
  U.uFin.value = w.done ? smooth((t - 1) / 2.5) : 0;
  // 着くまでは、町の上の高いところを舞っている
  const hover = new THREE.Vector3(150.5 + Math.sin(w.t * 0.7) * 2, 17 + Math.sin(w.t * 1.3) * 0.5, -6);
  bird.g.position.copy(hover).lerp(FIN_AT, down);
  const s = 0.55 + 0.75 * open; bird.g.scale.setScalar(s);
  bird.g.rotation.set(0, 0.12, 0);
  for (const { f, a } of bird.tail) { f.rotation.z = Math.PI * (1 - open) + a * (0.12 + 0.88 * open) + flap * 0.015; }
  for (const { w: wing, s: side } of bird.wings) wing.rotation.z = side * flap * 0.22 * (1 - open * 0.6);
  if (w.done) {
    // 羽根の玉が浮き上がり、翼の先へ戻る
    const k = smooth((t - 0.6) / 1.6), to = FIN_AT.clone().add(new THREE.Vector3(2.9 * s, 1.4 * s, 0.8));
    S.ball.ball.position.lerp(to, k); S.ball.ball.scale.setScalar(1 - k * 0.4); S.ball.blob.visible = false;
  } else S.ball.ball.scale.setScalar(1);
  const e = smooth(t / 1.6);
  if (!e || !camera) return;
  S.base.updateWorldMatrix(true, false);
  const half = Math.tan(camera.fov * Math.PI / 360), d = Math.max(9.2 / half, 9 / (half * camera.aspect));
  const to = new THREE.Vector3(150.5, 12.2, -3), from = to.clone().add(new THREE.Vector3(0.22, 0.04, 1).normalize().multiplyScalar(d));
  S.base.localToWorld(to); S.base.localToWorld(from);
  camera.position.lerp(from, e); camera.lookAt(to.multiplyScalar(e)); camera.near = 1; camera.far = 400; camera.clearViewOffset(); camera.updateProjectionMatrix();
}

// 乗り物に乗っているあいだは、低く横から寄る。az は +z から +x への角度、el は見上げる高さ
const RIDES = [
  { key: 'hut', from: 33, to: 46.8, az: 0.34, el: 0.17, d: 14.5, w: 9, at: [0.1, 0.6, -1.4] },
  { key: 'wolf', from: 64.5, to: 85.8, az: 0.14, el: 0.2, d: 17, w: 11, at: [-0.15, -1.15, 0] },
];
function closeUp(w, { camera }) {
  if (!camera) return;
  for (const q of RIDES) {
    const m = S[q.key], x = w.ball.x;
    const k = m ? smooth((x - q.from) / 3) * (1 - smooth((x - q.to) / 2)) : 0;
    if (!k) continue;
    const half = Math.tan(camera.fov * Math.PI / 360), d = Math.max(q.d, q.w / 2 / (half * camera.aspect));
    S.base.updateWorldMatrix(true, false);
    const to = S.base.localToWorld(new THREE.Vector3(m.px + q.at[0], m.py + q.at[1], m.pz + q.at[2]));
    const from = new THREE.Vector3(Math.sin(q.az), Math.tan(q.el), Math.cos(q.az)).normalize().multiplyScalar(d).add(to);
    camera.position.lerp(from, k); camera.lookAt(to.multiplyScalar(k)); camera.near = 1; camera.far = 400;
    if (camera.view) { camera.view.offsetX *= 1 - k; camera.view.offsetY *= 1 - k; }
    camera.updateProjectionMatrix();
  }
}

// ───────── 飾り枠 ─────────
function decoAtlas() {
  return drawn(256, 640, (g) => {
    const ink = '#1a1214';
    const shape = (fill, path) => { g.fillStyle = fill; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); path(); g.closePath(); g.fill(); g.stroke(); };
    const dot = (fill, x, y, rx, ry = rx) => shape(fill, () => g.ellipse(x, y, rx, ry, 0, 0, TAU));
    const bg = ['#e9d9a8', '#22345c', '#e9d9a8', '#8e2a26', '#e9d9a8'];
    bg.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 128, 256, 128); });
    // りんごと葉
    for (const x of [64, 192]) { dot('#5a8438', x - 62, 64, 30, 15); dot('#5a8438', x + 62, 64, 30, 15); dot('#c83424', x, 70, 34); dot('#e8a02c', x + 10, 58, 9); g.fillStyle = '#5a3622'; g.fillRect(x - 4, 20, 8, 22); }
    // きのこ
    for (const [x, s] of [[62, 1], [190, 0.78]]) {
      shape('#efe4c6', () => g.rect(x - 13 * s, 192 - 8, 26 * s, 48 * s));
      shape('#c43225', () => { g.moveTo(x - 48 * s, 192); g.bezierCurveTo(x - 44 * s, 192 - 70 * s, x + 44 * s, 192 - 70 * s, x + 48 * s, 192); });
      for (const [dx, dy, r] of [[-22, -16, 8], [6, -36, 7], [24, -12, 6]]) dot('#f4ecd4', x + dx * s, 192 + dy * s, r * s);
    }
    // 松ぼっくりと枝
    for (const x of [64, 192]) {
      g.strokeStyle = '#2c5a48'; g.lineWidth = 9; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(x + i * 12, 320); g.lineTo(x + i * 12 + 18, 320 - 44); g.moveTo(x + i * 12, 320); g.lineTo(x + i * 12 + 18, 320 + 44); g.stroke(); }
      dot('#8a5a32', x, 322, 26, 46);
      for (let k = 0; k < 4; k++) for (let j = -1; j <= 1; j += 2) dot('#c99a4e', x + j * 11, 296 + k * 18, 11, 8);
    }
    // 金の羽根
    for (const x of [64, 192]) {
      shape('#f2a526', () => { g.moveTo(x - 52, 496); g.bezierCurveTo(x - 30, 410, x + 40, 400, x + 54, 408); g.bezierCurveTo(x + 46, 470, x, 500, x - 52, 496); });
      dot('#c4302a', x + 20, 432, 17, 14); dot('#1f6a72', x + 20, 432, 8, 7);
      g.strokeStyle = '#ffe890'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 46, 492); g.quadraticCurveTo(x - 8, 446, x + 14, 436); g.stroke();
    }
    // 波
    for (let x = 0; x <= 256; x += 64) for (const [y, c] of [[600, '#24467a'], [632, '#3e808e']]) {
      const o = y === 632 ? 32 : 0;
      shape(c, () => g.arc(x + o, y + 8, 40, Math.PI, TAU)); g.strokeStyle = '#efe2bc'; g.lineWidth = 7; g.beginPath(); g.arc(x + o, y + 8, 24, Math.PI, TAU); g.stroke();
    }
  });
}

export default {
  ground: GROUND,
  dust: [0.25, 0.04, '#ffd860'],
  floor: {},
  trim: null,
  skirt: 40,
  thick: 0.3,
  mat: () => mats().floor,
  side: () => mats().side,
  rails,
  mover,
  // 風は、舞う金の粉と落ち葉の帯で見せる
  float(f, kit) {
    const o = new THREE.Group(), r = rng(5), bits = [];
    for (let i = 0; i < 36; i++) {
      const b = new Bag(); b.add(gDisc(6), i % 3 ? '#f4c858' : '#efe2bc', 0, 0, 0, 0.2, 0.06, 1);
      const m = b.mesh(mats().two); m.userData.fx = true; o.add(m); bits.push({ m, a: r() * TAU, y: r(), x: r(), z: r() });
    }
    kit.anim.push((t) => { for (const q of bits) { const k = (q.y + t * 0.22) % 1; q.m.position.set(f.x + q.x * f.w + Math.sin(t + q.a) * 0.5, f.y1 + k * (f.y0 - f.y1), f.z + q.z * f.d); q.m.rotation.set(q.a + t, t * 2 + q.a, q.a); } });
    return o;
  },
  goal: () => new THREE.Group(),
  check(c, i, kit) {
    const o = new THREE.Group(), b = new Bag(), x = c.x + 0.25, z = c.z + 0.2;
    b.cyl('#8e5c34', x, c.h + 0.55, z, 0.09, 1.1, 6); b.add(gCone(4), '#c4452c', x, c.h + 1.55, z, 0.34, 0.26, 0.34, 0, Math.PI / 4); b.box('#6a4028', x, c.h + 1.1, z, 0.4, 0.07, 0.4);
    o.add(b.mesh());
    const off = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), paintMat({ color: '#4a5a72' })), on = new THREE.Mesh(off.geometry, paintMat({ color: '#ffc83a', glow: 0.7 }));
    off.position.set(x, c.h + 1.28, z); on.position.copy(off.position); o.add(off, on);
    kit.anim.push((t, w) => { on.visible = w.checkIndex >= i; off.visible = !on.visible; });
    return o;
  },
  // 空はたなびく色の帯。締めの画で見える
  sky(g, W, H) {
    const bands = ['#0e1438', '#16204a', '#1f2c60', '#2c3c74', '#8a4a52', '#d07a3e'];
    bands.forEach((c, i) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, H * [0, 0.16, 0.32, 0.5, 0.68, 0.82][i] + (i ? Math.sin(x / W * 14 + i * 2) * H * 0.02 : -H));
      g.lineTo(W, H); g.fill();
    });
    const r = rng(12);
    g.fillStyle = '#f4d678';
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H * 0.55, s = 2 + r() * 4; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.fill(); }
  },
  build,
  mood(t, w, env) {
    const x = w.ball.x, P = POST_U;
    P.uPlace.value = x < 11.8 ? 0 : x < 28.4 ? 1 : x < 104 ? 2 : x < 130 ? 4 : 3;
    env.dust.visible = false; env.bloom.strength = 0.18;
    env.ball.visible = false; // 玉は羽根の玉で描く。大きさは変えない(透かし影が重なる)
    closeUp(w, env); finale(w, env);
  },
  post: {
    uniforms: POST_U,
    fragmentShader: `uniform sampler2D tDiffuse,uDeco;uniform vec2 px;uniform float uPlace;varying vec2 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec3 c=texture2D(tDiffuse,v).rgb,ink=vec3(.095,.065,.075);
  // 色の境目に、太さのそろった墨の線
  float e=0.;
  for(int i=0;i<4;i++){
    vec2 o=i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(.7,.7):vec2(.7,-.7);
    vec3 a=texture2D(tDiffuse,v+o*px*.8).rgb,b=texture2D(tDiffuse,v-o*px*.8).rgb;
    e=max(e,length((a-b)*vec3(.8,1.,.7)));
  }
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(vec3(l),c,.86)*vec3(.95,.93,.87)+vec3(.085,.074,.052);
  c=mix(c,ink,smoothstep(.1,.2,e)*.92);
  c*=1.+(hash(floor(v/px/1.6))-.5)*.035;
  vec2 size=1./px,p=v*size;
  float fw=clamp(min(size.x,size.y)*.042,14.,40.);
  float dx=min(p.x,size.x-p.x),dy=min(p.y,size.y-p.y),d=min(dx,dy);
  if(d<fw*1.22){
    float along=dx<dy?p.y:p.x,across=clamp(d/fw,0.,1.);
    if(d<fw){
      c=texture2D(uDeco,vec2(along/(fw*2.),1.-(uPlace+1.-across*.98-.01)/5.)).rgb;
      if(dx<fw&&dy<fw){
        vec2 q=(vec2(dx,dy)/fw)-.5;float r=length(q);
        c=vec3(.91,.85,.66);
        if(r<.4) c=vec3(.72,.2,.15);
        if(r<.18) c=vec3(.95,.68,.2);
        if(abs(r-.4)<.04||abs(r-.18)<.035||max(abs(q.x),abs(q.y))>.45) c=ink;
      }
      if(d<1.6||d>fw-2.) c=ink;
    } else c=d<fw*1.14?vec3(.78,.55,.2):ink;
  }
  gl_FragColor=vec4(c,1.);
}`,
  },
};
