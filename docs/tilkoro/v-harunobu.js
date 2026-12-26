// 錦絵の紙の面。玉の通ったところから色が摺られ、白の上の白は空摺り（凹凸）で傾きに応じて浮く。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const C = (c) => new THREE.Color(c);
const TAU = Math.PI * 2;
const GROUND_Y = 1.6;

// ---- 色が摺られた範囲（紙の上の x,z を写した画布） ----
const MX = -20, MW = 200, MZ = -20, MD = 40;
const maskCanvas = document.createElement('canvas'); maskCanvas.width = 1000; maskCanvas.height = 200;
const mg = maskCanvas.getContext('2d');
const maskTex = new THREE.CanvasTexture(maskCanvas); maskTex.flipY = false; maskTex.generateMipmaps = false; maskTex.minFilter = THREE.LinearFilter;
function dab(x, z, r, a) {
  const px = (x - MX) * 5, pz = (z - MZ) * 5, g = mg.createRadialGradient(px, pz, 0, px, pz, r * 5);
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.65, `rgba(255,255,255,${a * 0.8})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  mg.fillStyle = g; mg.fillRect(px - r * 5, pz - r * 5, r * 10, r * 10);
}
let printedFor = null, far = 0;
function print(w) {
  const b = w.ball;
  if (printedFor !== w) { printedFor = w; far = b.x; mg.fillStyle = '#000'; mg.fillRect(0, 0, 1000, 200); for (let i = 0; i < 40; i++) dab(b.x, b.z, 11, 0.12); }
  far = Math.max(far, b.x);
  dab(b.x, b.z, 9, 0.05); dab(b.x + 4, b.z - 4, 8, 0.03); dab(b.x + 5, b.z + 1, 7, 0.02);
  // 通り過ぎた帯は、描画が飛んでも摺り残さない
  if (far > 6) { mg.fillStyle = 'rgba(255,255,255,0.03)'; mg.fillRect(0, 0, (far - 6 - MX) * 5, 200); }
  maskTex.needsUpdate = true;
}

const U = { uT: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uBall: { value: new THREE.Vector3() }, uL: { value: new THREE.Vector3(-0.6, 0.55, -0.2).normalize() }, uMask: { value: maskTex } };

const VERT = `
uniform mat4 uInv;varying vec3 vW;varying vec3 vN;varying vec3 vC;
#ifdef VCOL
attribute vec3 color;
#endif
void main(){
  vec4 p=vec4(position,1.);mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
  #endif
  vec4 w=M*p;vW=(uInv*w).xyz;vN=normalize(mat3(uInv)*mat3(M)*normal);
  #ifdef VCOL
  vC=color;
  #else
  vC=vec3(1.);
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const FRAG = `
uniform float uT;uniform vec3 uL,uBall,uCol;uniform sampler2D uMask;varying vec3 vW;varying vec3 vN;varying vec3 vC;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float band(float d,float w){return 1.-smoothstep(w*.55,w,abs(d));}
// 空摺りの型。返すのは紙の盛り上がり
float seigaiha(vec2 p){
  float j0=floor(p.y/.5);float h=0.;
  for(int k=2;k>=0;k--){float j=j0+float(k)-1.;float off=mod(j,2.)*.5;vec2 c=vec2(floor(p.x-off+.5)+off,j*.5);float d=length(p-c);if(d<.6&&p.y>=c.y-.05){h=smoothstep(.1,.02,abs(fract(d*5.5)-.5)-.18);break;}}
  return h;
}
float yukiwa(vec2 p){
  vec2 i=floor(p),f=fract(p)-.5;f+=(vec2(hash(i),hash(i+3.))-.5)*.3;
  if(hash(i+9.)<.68)return 0.;
  float a=atan(f.y,f.x),R=(.2+.12*hash(i+5.))*(1.+.09*cos(a*6.));float d=length(f);
  return band(d-R,.03)+band(d-R*.45,.02)+band(abs(fract(a/TAU6+.5)-.5),.04)*step(d,R*.8)*step(R*.45,d);
}
float asanoha(vec2 p){
  float h=0.;
  for(int k=0;k<3;k++){float a=float(k)*1.0472;float u=dot(p,vec2(cos(a),sin(a)));h=max(h,band(fract(u)-.5,.045));float v=dot(p,vec2(cos(a+.5236),sin(a+.5236)))*.57735;h=max(h,band(fract(v*1.)-.5,.028));}
  return h;
}
int kd;float gx;
float emboss(vec2 p){
  if(kd==11)return .9*yukiwa(p*1.15);
  if(kd==2||kd==8||kd==12)return .6*yukiwa(p*.4+noise(p*.5)*.3)+.8*band(sin(p.y*2.3+sin(p.x*.55)*1.8+noise(p*.35)*4.)-.72,.3)*smoothstep(.25,.55,noise(p*.22+5.));
  if(kd==4)return asanoha(p*1.7);
  if(kd==10){float x=gx;
  if(x>68.&&x<97.) return seigaiha(p*.62+vec2(uT*.05,0.));
  if(x>138.&&x<158.5) return seigaiha(p*.7);
  if(x<28.||x>121.) return yukiwa(p*.33)+.6*seigaiha(p*.3+vec2(3.))*smoothstep(.55,.75,noise(p*.13));
  if(x>97.) return band(fract((p.x+p.y)*.5+noise(p*.7))-.5,.06)*step(.55,noise(p*.4));
  return .5*seigaiha(p*.3)*smoothstep(.6,.8,noise(p*.11));}
  return 0.;
}
void main(){
  vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
  float up=step(.55,n.y);vec2 p=vW.xz;float x=vW.x;
  vec3 col=vC*uCol;float em=0.;float emk=0.;
  kd=KIND;gx=x;
  if(kd==20)kd=x<19.8?1:x<32.?2:x<60.?3:x<95.?5:x<121.?7:8;
  if(kd==1){
  // 縁側の細い板と木目
  float pl=floor(p.y/.55);float g=noise(vec2(p.x*1.2+pl*7.,p.y*22.));
  col=vC*mix(vec3(.50,.29,.16),vec3(.62,.40,.23),hash(vec2(pl,1.))*.6+g*.4);col*=1.-.45*band(fract(p.y/.55)-.02,.05);
  col*=1.-.18*band(fract(p.x*3.+noise(p*2.)*2.5)-.5,.1)*step(.55,noise(vec2(p.x*.5,pl)));
  col*=1.-.4*band(fract((p.x+pl*1.3)/3.7)-.5,.006);
  }else if(kd==2||kd==8){
  col=vC*vec3(.82,.81,.80);emk=.34;
  col*=mix(vec3(.74,.80,.93),vec3(1.),smoothstep(.25,.62,noise(p*.45)));
  if(x<34.){ // 庭の雪に散った紅梅
    vec2 i=floor(p*1.6),f=fract(p*1.6)-.5;f+=(vec2(hash(i),hash(i+2.))-.5)*.5;
    if(hash(i+5.)>.9)col=mix(col,vec3(.55,.09,.11),smoothstep(.17,.11,length(f*vec2(1.,1.6))));
  }else{ // 雪をかぶった飛び石と、兎の足あと
    float st=floor(p.x/1.45);vec2 d=vec2(p.x-(st+.5)*1.45+(noise(p*2.)-.5)*.3,p.y-.9*sin(st*.75)-(hash(vec2(st,7.))-.5)*.5);
    float r=length(d*vec2(1.,1.25))+(noise(p*3.5)-.5)*.16;
    col=mix(col,vec3(.47,.50,.58)*(.9+.2*noise(p*7.)),smoothstep(.46,.41,r)*(.55+.45*smoothstep(.3,.6,noise(p*3.+2.))));col=mix(col,vec3(.27,.29,.35),band(r-.44,.035)*step(.5,noise(p*2.5+8.)));
    float u=p.x*1.5,k=floor(u);vec2 q=vec2(fract(u)-.5,(p.y-1.1*sin(k*.23)-.22*mod(k,2.))*1.5);
    col=mix(col,vec3(.36,.43,.58),smoothstep(.2,.13,length(q*vec2(1.4,1.)))*.75);
  }
  }else if(kd==21){
  float h=abs(n.x)>abs(n.z)?vW.z:vW.x;vec2 s=vec2(h,vW.y);
  if(x<19.8){ // 縁の下の束と闇
    col=mix(vec3(.050,.030,.024),vec3(.23,.13,.08),band(fract(s.x/1.6)-.5,.11));col=mix(col,vec3(.36,.22,.13),step(5.55,s.y));
  }else if(x>45.&&x<60.){
    col=vec3(.072,.046,.040)*(.8+.5*noise(vec2(s.x*2.,s.y*9.)));
  }else if(x<33.){
    // 板塀。縦の板に押し縁
    float k=floor(s.x/.45);col=mix(vec3(.13,.085,.07),vec3(.25,.17,.12),hash(vec2(k,2.))*.6+noise(vec2(s.x*14.,s.y*.7))*.4);
    col*=1.-.55*band(fract(s.x/.45)-.04,.07);col=mix(col,vec3(.34,.24,.17),band(fract(s.y/2.2)-.5,.04));
    col=mix(col,vec3(.76,.78,.82),step(7.55+.18*noise(vec2(s.x*2.,1.)),s.y));
  }else{
    // 野面の石垣。石の形は乱す
    vec2 g=s*vec2(.82,1.35)+vec2(noise(s*1.1),noise(s*1.3+4.))*.35;vec2 i=floor(g),f=fract(g);float d1=8.,d2=8.,id=0.;
    for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=vec2(a,b),o=c+vec2(hash(i+c),hash(i+c+7.))*.8+.1-f;float d=dot(o,o);if(d<d1){d2=d1;d1=d;id=hash(i+c+3.);}else if(d<d2)d2=d;}
    col=mix(vec3(.22,.23,.24),vec3(.36,.35,.33),id);if(x>33.&&x<95.)col*=vec3(.55,.66,.70);if(x>95.&&x<121.)col*=vec3(1.15,.95,.70);
    if(x<33.||x>121.)col=mix(col,vec3(.46,.48,.53),.6);
    col=mix(col*.55,col,smoothstep(.02,.16,d2-d1));
    col=mix(col,(x<33.||x>121.)?vec3(.76,.77,.79):vec3(.20,.26,.20),smoothstep(.55,.8,noise(s*vec2(1.3,2.2)))*.8);
  }
}else if(kd==3){
  // 梅の樹皮。黒に近い茶の地に、枝の向きの墨のかすれと苔の点
  float zc=x<33.?mix(3.,2.2,smoothstep(29.2,33.,x)):x<38.?mix(2.2,-.6,smoothstep(33.,38.,x)):x<43.?mix(-.6,1.4,smoothstep(38.,43.,x)):mix(1.4,0.,smoothstep(43.,47.,x));
  float q=p.y-zc;col=vec3(.078,.050,.042)*(vC.r>1.3?1.7:1.);
  float k1=noise(vec2(x*.45,q*7.)),k2=noise(vec2(x*.9+9.,q*17.));
  col=mix(col,vec3(.215,.160,.130),smoothstep(.62,.72,k1)*smoothstep(.30,.60,k2));col=mix(col,vec3(.026,.018,.020),smoothstep(.62,.72,noise(vec2(x*.3+4.,q*5.))));
  vec2 i=floor(p*3.2),f=fract(p*3.2)-.5;f+=(vec2(hash(i),hash(i+4.))-.5)*.55;
  col=mix(col,vec3(.30,.36,.22),smoothstep(.20,.14,length(f))*step(.55,noise(vec2(x*.8,q*1.2)+7.))*step(.45,hash(i+8.)));
  }else if(kd==4){
  // 小豆色の振り袖に麻の葉と紅梅
  col=vC*vec3(.30,.075,.095);em=emboss(p);col=mix(col,vec3(.62,.34,.33),em*.5);emk=.25;
  vec2 i=floor(p*.55),f=fract(p*.55)-.5;f+=(vec2(hash(i),hash(i+2.))-.5)*.4;float a=atan(f.y,f.x),R=.16*(1.+.22*cos(a*5.));
  if(hash(i+7.)>.45){col=mix(col,vec3(.80,.62,.55),smoothstep(R,R-.02,length(f)));col=mix(col,vec3(.62,.36,.09),smoothstep(.05,.035,length(f)));}
  }else if(kd==5){
  col=vC*mix(vec3(.15,.20,.19),vec3(.27,.30,.24),noise(p*1.4));col*=1.+.5*band(fract(p.x*4.+noise(p*3.)*2.)-.5,.09)*step(.6,noise(p*.9));
  col=mix(col,vec3(.45,.46,.44),smoothstep(.68,.76,noise(p*1.9+9.))*.7);
  }else if(kd==6){
  vec2 i=floor(p*1.25),f=fract(p*1.25)-.5;float d=length(f+(vec2(hash(i),hash(i+1.))-.5)*.2);
  col=vC*mix(vec3(.13,.15,.19),vec3(.36,.38,.40),smoothstep(.52,.40,d)*(.7+.3*noise(p*3.)));col+=.10*band(d-.34,.04)*noise(p*4.);
  }else if(kd==7){
  // 畳の目と縁
  float w2=step(.5,fract(floor(p.x/1.8)*.5));vec2 q=w2>.5?p.yx:p;
  col=vC*mix(vec3(.33,.34,.17),vec3(.45,.43,.23),noise(vec2(q.x*3.,q.y*26.)));col*=1.-.12*band(fract(q.y*13.)-.5,.2);
  float heri=band(fract(p.x/1.8)-.015,.055);col=mix(col,vec3(.085,.075,.12),heri);col=mix(col,vec3(.40,.30,.12),heri*step(.7,fract(p.y*5.))*.5);
  }else if(kd==9){
  // 橋板は横に張った藍ねずの板
  float pl=floor(p.x/.6);col=vC*mix(vec3(.20,.21,.25),vec3(.34,.34,.37),hash(vec2(pl,3.))*.6+noise(vec2(p.x*20.,p.y*1.3))*.4);
  col*=1.-.55*band(fract(p.x/.6)-.02,.06);col=mix(col,vec3(.80,.81,.83),smoothstep(.55,.75,noise(p*1.1))*.75*smoothstep(.7,1.7,abs(p.y)));emk=.1;
  }else if(kd==11){
  p=vec2(vW.x-vW.z,vW.y);col=vC;up=1.;emk=.26;
  {float ep=emboss(p);col=mix(col,col*1.04+vec3(.055,.055,.075),ep*.55*(1.-step(.5,col.r-col.g+.4)));}
  }else if(kd==12){
  col=mix(vec3(.50,.55,.70),vec3(.80,.81,.83),smoothstep(1.6,6.6,vW.y+noise(p*.8)*.8));emk=.22;
  }else if(kd==10){
  // 地。場所ごとに紙の色を変える
  // 場所ごとに一色のつぶし。色の変わり目はすやり霞（横にたなびく丸い帯）
  float su=-(x+p.y)*.707/1.5,j=floor(su),fr=fract(su)-.5;
  float xk=x-sqrt(max(0.,.25-fr*fr))*3.6-hash(vec2(j,4.))*3.2+3.;gx=xk;
  vec3 snow=vec3(.76,.76,.77),night=vec3(.038,.040,.066),river=vec3(.040,.085,.155),autumn=vec3(.40,.31,.16),bridge=vec3(.55,.58,.65);
  col=xk<29.5?snow:xk<69.?night:xk<97.?river:xk<121.?autumn:xk<138.?snow:xk<158.?bridge:snow;
  float d=min(min(min(abs(xk-29.5),abs(xk-69.)*1.6),min(abs(xk-97.),abs(xk-121.))),min(abs(xk-138.),abs(xk-158.)));
  if(d<1.1&&abs(fr)<.34)col=mix(col,vec3(.66,.66,.70),d<.8?.42:.22);
  emk=(x<28.||x>121.)?.30:.45;
  }
  if(kd==2||kd==8||kd==10||kd==11||kd==12)em=emboss(p);
  // 空摺り。型の傾きに光が当たった側は明るく、反対は翳る
  if(emk>0.){
    float e=.035;float hx=emboss(p+vec2(e,0.))-em,hz=emboss(p+vec2(0.,e))-em;
    float lit=clamp(-(hx*uL.x+hz*uL.z)*1.1,-1.,1.)*up;
    col*=1.+lit*emk;col+=max(lit,0.)*emk*.10;col*=1.-em*emk*.10;
    if(kd==10){float dark=1.-step(.2,col.g);col+=vec3(.05,.07,.11)*em*dark*(.5+max(lit,0.));}
  }
  // 角の丸い、影を置かない面の明暗
  col*=.80+.22*clamp(dot(n,normalize(vec3(.25,1.,.55))),0.,1.);
  // 摺り。紙、墨の下摺り、色の順
  float m=texture2D(uMask,vec2((vW.x-(${MX}.))/${MW}.,(vW.z-(${MZ}.))/${MD}.)).r+(noise(p*1.3)-.5)*.3*(1.-step(.98,0.));
  if(kd>=10&&kd<=12)m=1.;
  float l=dot(col,vec3(.3,.59,.11));
  vec3 paper=vec3(.80,.755,.66)*(.93+.07*noise(p*9.))*mix(.62,1.,smoothstep(.0,.5,l))*(1.+(em>0.?.0:0.));
  vec3 key=mix(paper,vec3(l)*vec3(1.02,.98,.95),.6);
  vec3 c=mix(paper,key,smoothstep(.08,.4,m));
  c=mix(c,col,smoothstep(.35,.78,m));
  gl_FragColor=vec4(c,1.);
}`.replace(/TAU6/g, '6.2832');

const mats = {};
const paper = (kind = 0, o = {}) => mats[kind + JSON.stringify(o)] ||= new THREE.ShaderMaterial({
  uniforms: { ...U, uCol: { value: C(o.color || '#ffffff') } },
  defines: o.vc === false ? { KIND: kind } : { KIND: kind, VCOL: '' },
  vertexShader: VERT, fragmentShader: FRAG, side: o.side ?? THREE.DoubleSide,
});

// ---- 形を束ねる道具 ----
const D = new THREE.Object3D();
function piece(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
  g.deleteAttribute('uv'); g.deleteAttribute('uv1');
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
  for (let i = 0; i < n; i++) k.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const prims = {};
const prim = (k, f) => prims[k] ||= f();
const BOX = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top) => prim('c' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = (d = 1) => prim('b' + d, () => new THREE.IcosahedronGeometry(1, d));
const DISC = () => prim('d', () => new THREE.CircleGeometry(1, 20));
const UP = new THREE.Vector3(0, 1, 0);

class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 10, top = 1) { return this.add(CYL(n, top), c, x, y, z, 0, 0, 0, r, h, r); }
  ball(c, x, y, z, rx, ry = rx, rz = rx, d = 1, yaw = 0) { return this.add(BALL(d), c, x, y, z, 0, yaw, 0, rx, ry, rz); }
  disc(c, x, y, z, rx, rz = rx) { return this.add(DISC(), c, x, y, z, -Math.PI / 2, 0, 0, rx, rz, 1); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, v.normalize()));
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  // 平たい多角形を立てて厚みを付ける。pts は xy
  cut(c, pts, depth, x, y, z, ry = 0, rx = 0) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
    this.add(g, c, x, y, z, rx, ry); g.dispose(); return this;
  }
  mesh(mat) { const m = new THREE.Mesh(mergeGeometries(this.list), mat || paper(0)); this.list.forEach((g) => g.dispose()); return m; }
}

function instanced(geo, color, items, mat) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv');
  const c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const im = new THREE.InstancedMesh(g, mat || paper(0), items.length), k = C(color);
  items.forEach((it, i) => { place(im, i, it); im.setColorAt(i, it.c ? C(it.c) : k); });
  im.frustumCulled = false; return im;
}
function place(im, i, it, s = 1) {
  D.position.set(it.x, it.y, it.z); D.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0); D.scale.set((it.sx ?? it.s ?? 1) * s, (it.sy ?? it.s ?? 1) * s, (it.sz ?? it.s ?? 1) * s); D.updateMatrix(); im.setMatrixAt(i, D.matrix);
}
// 五弁の花
const petals = () => prim('ume', () => {
  const s = new THREE.Shape(), n = 40;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = 0.6 + 0.4 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.45); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return new THREE.ShapeGeometry(s, 1);
});
const basic = (color, k = 1) => new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(k), side: THREE.DoubleSide });

// ---- 人と傘 ----
const FACE_YAW = Math.PI / 4;
const faceTex = (() => { let t; return () => t ||= canvasTex(256, (g) => {
  g.clearRect(0, 0, 256, 256); g.lineCap = 'round'; g.strokeStyle = '#2a2024';
  const line = (w, a, b, c, d, e, f) => { g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); };
  line(7, 52, 124, 76, 110, 104, 124); line(7, 152, 124, 180, 110, 204, 124);
  line(3, 46, 98, 74, 76, 108, 92); line(3, 148, 92, 182, 76, 210, 98);
  line(3, 128, 130, 120, 164, 134, 166);
  g.fillStyle = '#b8343a'; g.beginPath(); g.ellipse(128, 194, 14, 8, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(214,110,110,.28)'; for (const x of [60, 196]) { g.beginPath(); g.ellipse(x, 160, 26, 14, 0, 0, TAU); g.fill(); }
}); })();

// 締めで寄る顔。うりざね形の輪郭、生えぎわ、切れ長の目、おちょぼ口
const fineTex = (() => { let t; return () => t ||= canvasTex(512, (g) => {
  g.clearRect(0, 0, 512, 512); g.lineCap = 'round';
  const oval = () => { g.beginPath(); g.moveTo(256, 62); g.bezierCurveTo(380, 62, 428, 170, 416, 282); g.bezierCurveTo(404, 384, 320, 472, 256, 478); g.bezierCurveTo(192, 472, 108, 384, 96, 282); g.bezierCurveTo(84, 170, 132, 62, 256, 62); g.closePath(); };
  oval(); g.fillStyle = '#f6e8da'; g.fill();
  g.save(); g.clip(); g.fillStyle = '#17141a'; g.beginPath(); g.moveTo(60, 20); g.lineTo(452, 20); g.lineTo(440, 250); g.bezierCurveTo(400, 118, 318, 138, 256, 106); g.bezierCurveTo(194, 138, 112, 118, 72, 250); g.closePath(); g.fill(); g.restore();
  g.strokeStyle = 'rgba(150,104,96,.55)'; g.lineWidth = 4; oval(); g.stroke();
  const line = (w, c, ...q) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(q[0], q[1]); g.bezierCurveTo(...q.slice(2)); g.stroke(); };
  for (const s of [1, -1]) {
    const X = (x) => 256 + s * x;
    line(4.5, 'rgba(74,52,58,.5)', X(52), 202, X(66), 189, X(88), 189, X(106), 201);
    line(7, '#1c1418', X(48), 262, X(66), 272, X(90), 272, X(112), 259);
    line(3, 'rgba(28,20,24,.6)', X(54), 253, X(70), 249, X(90), 249, X(104), 253);
    g.fillStyle = '#1c1418'; g.beginPath(); g.arc(X(76), 273, 5, 0, TAU); g.fill();
  }
  line(3.5, '#8a5a52', 259, 270, 257, 300, 249, 330, 258, 340);
  g.fillStyle = '#b02e36'; g.beginPath(); g.ellipse(256, 392, 13, 9, 0, 0, TAU); g.fill();
}); })();

// 高さ約 4.4。前は +z。o: robe, lining, obi, child
function person(o) {
  const g = new THREE.Group(), b = new Bag(), skin = '#f4e2d2', hair = '#17141a', hb = o.fine ? new Bag() : b;
  const prof = [[0, 0], [0.98, 0.02], [0.94, 0.14], [0.62, 1.1], [0.5, 2.0], [0.56, 2.75], [0.52, 3.05], [0.16, 3.3], [0, 3.32]].map((p) => new THREE.Vector2(...p));
  const lathe = new THREE.LatheGeometry(prof, 20);
  b.add(lathe, o.robe, 0, 0, 0, 0, 0, 0, 1, 1, 0.68); b.add(lathe, o.lining, 0, -0.02, 0, 0, 0, 0, 1.06, 0.09, 0.73); lathe.dispose();
  b.cyl(o.obi, 0, 2.2, 0, o.fine ? 0.535 : 0.555, o.fine ? 0.3 : 0.5, 20); b.cyl(o.lining, 0, o.fine ? 2.37 : 2.47, 0, o.fine ? 0.545 : 0.565, 0.05, 20); b.box(o.obi, 0, 2.15, -0.46, 0.8, 0.55, 0.2);
  for (const s of [-1, 1]) {
    // 袂と衿
    b.cut(o.robe, [[0, 0], [0.5 * s, -0.25], [0.78 * s, -1.0], [0.8 * s, -1.75], [0.62 * s, -1.95], [0.2 * s, -1.85], [0.1 * s, -0.7]], 0.3, 0.32 * s, 3.08, 0.05);
    b.stick(o.lining, [0.3 * s, 3.18, 0.3], [-0.06 * s, 2.5, 0.4], 0.055, 6);
    if (!o.fine) b.ball(skin, (o.reach ? 0.35 : 0.14) * s, o.reach ? 1.95 : 2.05, o.reach ? 0.75 : 0.5, 0.13, 0.1, 0.13);
    if (o.reach && !o.fine) b.stick(o.robe, [0.5 * s, 2.7, 0.1], [0.36 * s, 2.0, 0.68], 0.2, 8, 0.7);
  }
  b.cyl(skin, 0, 3.4, 0, 0.14, 0.3, 10);
  hb.ball(skin, 0, 3.84, 0.02, o.fine ? 0.33 : 0.36, 0.46, 0.34, 2);
  hb.ball(hair, 0, 4.04, -0.12, 0.44, 0.38, 0.40, 2); hb.ball(hair, 0, 3.83, -0.22, 0.40, 0.42, 0.28, 2);
  if (o.boy) { hb.ball(hair, 0, 4.42, -0.12, 0.13, 0.12, 0.2); }
  else {
    hb.ball(hair, 0, 4.42, -0.2, 0.27, 0.19, 0.24, 2); hb.ball(hair, -0.36, 3.95, -0.12, 0.2, 0.17, 0.2); hb.ball(hair, 0.36, 3.95, -0.12, 0.2, 0.17, 0.2);
    hb.stick('#b98f3a', [-0.5, 4.52, -0.2], [0.5, 4.36, -0.16], 0.022, 5); hb.ball(o.pin || '#c0303a', -0.5, 4.52, -0.2, 0.08); hb.box(o.pin || '#c0303a', 0.2, 4.36, 0.1, 0.22, 0.07, 0.12, 0, 0, -0.3);
  }
  g.add(b.mesh(o.fine ? paper(11) : undefined));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(o.fine ? 0.76 : 0.58, o.fine ? 0.92 : 0.58), new THREE.MeshBasicMaterial({ map: o.fine ? fineTex() : faceTex(), transparent: true, depthWrite: false }));
  face.position.set(0, o.fine ? 3.84 : 3.78, o.fine ? 0.4 : 0.372); face.userData.fx = true;
  if (o.fine) {
    // 首の付け根を軸に頭を傾ける
    const head = new THREE.Group(), in_ = new THREE.Group();
    in_.add(hb.mesh(paper(11)), face); in_.position.y = -3.45; head.add(in_); head.position.y = 3.45; head.rotation.set(0.07, 0, o.tilt || 0); g.add(head);
  } else g.add(face);
  if (o.scale) g.scale.setScalar(o.scale);
  return g;
}

// 和傘。原点は紙の下の中心
function umbrella(R, paperColor, rib, handle = 0) {
  const b = new Bag(), n = 24, H = R * 0.34;
  const prof = [[0.02, H], [R * 0.45, H * 0.74], [R * 0.8, H * 0.38], [R, 0]].map((p) => new THREE.Vector2(...p));
  for (let i = 0; i < n; i++) {
    const g = new THREE.LatheGeometry(prof, 2, i / n * TAU, TAU / n); b.add(g, i % 2 ? paperColor : '#' + C(paperColor).multiplyScalar(0.86).getHexString(), 0, 0, 0); g.dispose();
    const a = i / n * TAU, sx = Math.sin(a), sz = Math.cos(a);
    for (let k = 0; k < 3; k++) b.stick(rib, [sx * prof[k].x, prof[k].y + 0.012, sz * prof[k].x], [sx * prof[k + 1].x, prof[k + 1].y + 0.012, sz * prof[k + 1].x], 0.012, 3);
    b.stick(rib, [sx * R, 0, sz * R], [Math.sin(a + TAU / n) * R, 0, Math.cos(a + TAU / n) * R], 0.016, 3);
  }
  b.ball(rib, 0, H + 0.04, 0, 0.09, 0.12, 0.09);
  if (handle) { b.cyl('#8a6238', 0, H - handle / 2, 0, 0.045, handle, 6); }
  return b.mesh();
}

// ---- 景色の部品 ----
function pine(b, x, y, z, h, r, snow) {
  b.stick('#4a342c', [x, y, z], [x + 0.3, y + h, z - 0.1], 0.2, 7, 0.5);
  for (let i = 0; i < 5; i++) {
    const k = i / 4, px = x + 0.3 * k + (r() - 0.5) * 2.2 * (1 - k * 0.6), py = y + h * (0.45 + 0.6 * k), pz = z + (r() - 0.5) * 1.6, w = 1.25 - k * 0.55;
    b.stick('#4a342c', [x + 0.2, py - 0.4, z], [px, py, pz], 0.07, 5, 0.5);
    b.ball('#3f5c4e', px, py, pz, w, w * 0.22, w * 0.8); if (snow) b.ball('#e9e8e6', px - 0.05, py + w * 0.16, pz, w * 0.85, w * 0.14, w * 0.68);
  }
}
function bamboo(b, x, y, z, h, r) {
  for (let i = 0; i < 5; i++) {
    const px = x + (r() - 0.5) * 1.6, pz = z + (r() - 0.5) * 1.2, hh = h * (0.7 + r() * 0.4), lean = (r() - 0.5) * 0.8;
    b.stick('#748a5e', [px, y, pz], [px + lean, y + hh, pz], 0.075, 6, 0.75);
    for (let k = 1; k < 5; k++) { const t = k / 5; b.cyl('#c6c8a6', px + lean * t, y + hh * t, pz, 0.085, 0.05, 6); }
    for (let k = 0; k < 9; k++) { const t = 0.5 + r() * 0.55, a = r() * TAU; b.ball(k % 4 ? '#587458' : '#e9e8e6', px + lean * t + Math.cos(a) * 0.3, y + hh * t, pz + Math.sin(a) * 0.3, 0.38, 0.035, 0.09, 1, a); }
  }
}
function lantern(b, x, y, z, s = 1, snow = true) {
  b.cyl('#77777c', x, y + 0.12 * s, z, 0.42 * s, 0.24 * s, 8, 0.8); b.cyl('#8b8a8c', x, y + 0.55 * s, z, 0.14 * s, 0.66 * s, 8);
  b.cyl('#8b8a8c', x, y + 0.95 * s, z, 0.4 * s, 0.16 * s, 6); b.cyl('#f0d9a0', x, y + 1.2 * s, z, 0.24 * s, 0.34 * s, 6); b.cyl('#6c6b72', x, y + 1.52 * s, z, 0.62 * s, 0.3 * s, 8, 0.2);
  if (snow) b.ball('#eeeeec', x, y + 1.66 * s, z, 0.42 * s, 0.16 * s, 0.42 * s);
}
// 雪うさぎ
function yukiusagi(b, x, y, z, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  b.ball('#f4f3f0', x, y + 0.2, z, 0.34, 0.22, 0.24, 2, yaw);
  for (const k of [-1, 1]) { b.ball('#6f8a62', x + c * 0.14 + s * 0.09 * k, y + 0.46, z - s * 0.14 + c * 0.09 * k, 0.07, 0.2, 0.035, 1, yaw); b.ball('#c22f2c', x + c * 0.31 + s * 0.1 * k, y + 0.26, z - s * 0.31 + c * 0.1 * k, 0.035); }
}
function tuft(items, x, y, z, r, color, h = 1) {
  for (let i = 0; i < 9; i++) items.push({ x: x + (r() - 0.5) * 0.7, y: y + h * 0.4, z: z + (r() - 0.5) * 0.7, rz: (r() - 0.5) * 0.7, rx: (r() - 0.5) * 0.5, sx: 1, sy: h * (0.6 + r() * 0.6), sz: 1, c: color });
}

// ---- 動くもの ----
function mover(m, kit) {
  const { anim, r } = kit, g = new THREE.Group();
  if (m.type === 'tray') {
    // 折り紙の舟
    const b = new Bag(), hw = 1.4, hd = 1.3;
    b.cut('#e8e2d4', [[-hw - 1, 0], [hw + 1, 0], [hw, -0.55], [-hw, -0.55]], 0.08, 0, 0.3, hd);
    b.cut('#dcd5c6', [[-hw - 1, 0], [hw + 1, 0], [hw, -0.55], [-hw, -0.55]], 0.08, 0, 0.3, -hd);
    b.box('#d4cdbd', 0, -0.14, 0, hw * 2, 0.24, hd * 2);
    for (const s of [-1, 1]) b.cut('#c9c2b4', [[0, -0.5], [1.05 * s, 0.32], [0, -0.1]], 0.1, s * hw, 0.0, 0);
    b.cut('#efeadd', [[-0.9, 0], [0, 1.5], [0.9, 0]], 0.1, 0, 0.0, -hd + 0.14);
    b.box('#b8343a', 0, 0.02, hd + 0.05, hw * 1.6, 0.05, 0.02);
    g.add(b.mesh());
    anim.push((t) => { g.position.set(m.px, m.py + Math.sin(t * 2.2) * 0.015, m.pz); });
  } else if (m.type === 'slider' && m.skin === 'shoji') {
    const b = new Bag();
    b.box('#efe9dc', 0, 0.82, 0, 0.14, 1.5, 0.66);
    for (const s of [-1, 1]) { b.box('#5a3f30', 0, 0.82, 0.34 * s, 0.2, 1.62, 0.07); b.box('#5a3f30', 0, 0.82 + 0.78 * s, 0, 0.2, 0.08, 0.72); }
    for (let i = 1; i < 5; i++) b.box('#6a4c3a', 0, i * 0.31 + 0.04, 0, 0.17, 0.028, 0.66);
    b.box('#6a4c3a', 0, 0.82, 0, 0.17, 1.5, 0.028);
    g.add(b.mesh()); anim.push(() => g.position.set(m.px, m.py, m.pz));
    // 敷居の溝
    const rail = new Bag(); rail.box('#4a342a', m.a[0], m.a[1] + 0.012, (m.a[2] + m.b[2]) / 2, 0.24, 0.02, Math.abs(m.b[2] - m.a[2]) + 0.8); kit.fixed.parent; kit.base.add(rail.mesh());
  } else if (m.type === 'slider') {
    const b = new Bag();
    for (const [x, y, z, s] of [[0, 0.3, 0, 0.42], [0.22, 0.18, 0.12, 0.26], [-0.2, 0.2, -0.1, 0.28], [0.02, 0.58, 0.04, 0.24]]) b.ball('#f2f2f2', x, y, z, s, s * 0.85, s, 1);
    g.add(b.mesh()); anim.push((t) => { g.position.set(m.px, m.py, m.pz); g.rotation.y = t; });
    // 落ちる先の影
    const s = new Bag(); s.disc('#aab0c2', m.b[0], m.b[1] + 0.015, m.b[2], 0.48); s.disc('#d2d5de', m.b[0], m.b[1] + 0.02, m.b[2], 0.3); kit.base.add(s.mesh());
    const br = new Bag(); br.stick('#3f2e2a', [m.a[0] - 0.5, m.a[1] + 0.9, m.a[2] - 4.5], [m.a[0], m.a[1] + 0.95, m.a[2]], 0.16, 6, 0.4); br.ball('#eeeeee', m.a[0], m.a[1] + 1.15, m.a[2] - 0.2, 0.55, 0.22, 0.7); br.ball('#3f5c4e', m.a[0], m.a[1] + 1.0, m.a[2] - 0.2, 0.65, 0.14, 0.8); kit.base.add(br.mesh());
  } else if (m.type === 'bump') {
    const b = new Bag();
    b.stick('#2e2022', [0, -0.05, 0], [0.08, 0.6, -0.05], m.r * 0.9, 8, 0.6); b.stick('#2e2022', [0, 0.2, 0], [0.42, 0.62, -0.2], 0.07, 5, 0.4);
    for (let i = 0; i < 7; i++) b.ball(i % 3 ? '#c23c56' : '#f0d4d4', (r() - 0.3) * 0.5, 0.45 + r() * 0.3, (r() - 0.6) * 0.4, 0.1);
    g.add(b.mesh());
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 28) * Math.exp(-a * 6) * 0.4 : 0; g.position.set(m.px, m.py, m.pz); g.rotation.z = k; });
  } else if (m.type === 'disc') {
    // 寝かせた糸車。上を転がると回る
    const b = new Bag(), R = m.r;
    b.cyl('#5a3c2e', 0, -0.09, 0, R, 0.1, 32); b.disc('#c9b489', 0, 0.002, 0, R * 0.9);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.stick('#6a4430', [0, 0.02, 0], [Math.cos(a) * R * 0.94, 0.02, Math.sin(a) * R * 0.94], 0.035, 4); b.disc(i % 2 ? '#a83a3e' : '#56707c', Math.cos(a + 0.3) * R * 0.66, 0.008 + i * 0.0002, Math.sin(a + 0.3) * R * 0.66, 0.2); }
    for (const [rr, c] of [[R * 0.3, '#e8dcc0'], [R * 0.2, '#b8343a'], [R * 0.08, '#e8dcc0']]) b.disc(c, 0, 0.04 + (R - rr) * 0.004, 0, rr);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; });
  } else if (m.type === 'spring') {
    const u = umbrella(m.r * 1.15, '#c9d2cf', '#31414c'); u.scale.y = 0.3; g.add(u); g.position.set(m.x, m.y + 0.01, m.z);
    anim.push((t, w) => {
      const a = w.t - m.hit, on = m.hit > 0 && a < 2.4;
      if (!on) { u.position.set(0, 0, 0); u.scale.y = 0.3; u.rotation.set(0, 0, 0); return; }
      const k = Math.min(1, a * 4);
      u.scale.y = 0.3 + 0.9 * k; u.position.set(Math.min(a, 1.2) * 3.4, Math.sin(Math.min(1, a / 2.4) * Math.PI) * 3.4 + 0.2, -a * 0.9); u.rotation.set(-0.2 * k, a * 3, -0.3 * k);
    });
  } else return null;
  return g;
}

// ---- 台のまわりの斜面。上の縁は床の縁、下は地面へ丸く広がる ----
function bank(x, z, w, d, h, ext, r) {
  const rim = [], side = [[x, z, x + w, z, 0, -1], [x + w, z, x + w, z + d, 1, 0], [x + w, z + d, x, z + d, 0, 1], [x, z + d, x, z, -1, 0]];
  side.forEach(([ax, az, bx, bz, nx, nz], k) => {
    for (let i = 0; i <= 10; i++) rim.push([ax + (bx - ax) * i / 10, az + (bz - az) * i / 10, nx, nz]);
    const [, , , , mx, mz] = side[(k + 1) % 4];
    for (let i = 1; i < 5; i++) { const a = i / 5 * Math.PI / 2; rim.push([bx, bz, nx * Math.cos(a) + mx * Math.sin(a), nz * Math.cos(a) + mz * Math.sin(a)]); }
  });
  const wobble = rim.map((_, i) => 0.8 + 0.3 * Math.sin(i * 0.55) * Math.sin(i * 0.21 + 1) + r() * 0.12);
  const loops = [0, 0.35, 0.7, 1].map((t) => rim.map(([px, pz, nx, nz], i) => {
    const out = t * wobble[i] * ((nx > 0 ? ext.e : ext.w) * nx * nx + (nz > 0 ? ext.s : ext.n) * nz * nz);
    return [px + nx * out, t ? h - (h - GROUND_Y) * Math.pow(t, 1.5) : h - 0.04, pz + nz * out];
  }));
  const pos = [], n = rim.length;
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = loops[k][i], b = loops[k][j], c = loops[k + 1][i], e = loops[k + 1][j];
    pos.push(...a, ...b, ...c, ...b, ...e, ...c);
  }
  let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  geo = piece(geo, '#ffffff', 0, 0, 0);
  return { geo, loops };
}

// ---- 場所 ----
function build(kit) {
  const { anim } = kit, add = (o) => (kit.group.add(o), o), r = rng(907);
  anim.push((t, w) => { U.uT.value = t; kit.base.updateWorldMatrix(true, false); U.uInv.value.copy(kit.base.matrixWorld).invert(); U.uBall.value.set(w.ball.x, w.ball.y, w.ball.z); });
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(240, 90), paper(10, { vc: false }))); ground.rotation.x = -Math.PI / 2; ground.position.set(80, GROUND_Y, -2);
  const person2 = (o, x, y, z, yaw = FACE_YAW) => { const p = add(person(o)); p.position.set(x, y, z); p.rotation.y = yaw; return p; };

  // 1 雪の朝の縁側と屋敷
  {
    const b = new Bag();
    b.box('#6a4a38', 6.5, 3.8, -0.35, 15.4, 4.4, 0.3);
    // 屋敷の障子と柱、軒
    for (let i = 0; i < 8; i++) {
      const x = 0.2 + i * 1.8;
      b.box('#ece5d6', x, 7.5, -3.2, 1.66, 2.9, 0.1);
      for (let k = 1; k < 4; k++) b.box('#8a6a52', x - 0.83 + k * 0.415, 7.5, -3.13, 0.035, 2.9, 0.03);
      for (let k = 1; k < 6; k++) b.box('#8a6a52', x, 6.05 + k * 0.48, -3.12, 1.66, 0.035, 0.03);
      b.box('#4f372a', x + 0.9, 7.5, -3.1, 0.14, 3.1, 0.14);
    }
    b.box('#4f372a', 6.5, 5.9, -2.2, 15.4, 0.22, 2.2); b.box('#7a5a42', 6.5, 9.15, -3.1, 15.6, 0.22, 0.3);
    b.box('#56545e', 6.5, 9.75, -3.7, 16.4, 0.18, 1.9, 0.5); b.box('#f0f0ee', 6.5, 10.1, -3.9, 16.4, 0.3, 1.8, 0.5);
    for (let i = 0; i < 40; i++) b.ball('#f0f0ee', -1.6 + i * 0.42, 9.5 + r() * 0.05, -2.85, 0.24, 0.16, 0.2);
    lantern(b, -1.2, GROUND_Y, 5, 1.7); lantern(b, 16.5, GROUND_Y, -3.2, 1.9);
    pine(b, -2.5, GROUND_Y, -1, 6, r, true); pine(b, 17.5, GROUND_Y, -5, 6.5, r, true); bamboo(b, 14.5, GROUND_Y, -4.4, 8, r); bamboo(b, 2, GROUND_Y, 9.5, 3.2, r);
    yukiusagi(b, 7.2, 6, -0.02, -0.6); yukiusagi(b, 13.6, 6, 0.2, -1.4);
    // ふくら雀
    for (const [x, y, z] of [[3.6, 9.45, -2.7], [4.15, 9.45, -2.75], [4.7, 9.45, -2.68]]) { b.ball('#8a5a3e', x, y + 0.22, z, 0.24, 0.22, 0.22); b.ball('#e8dcc8', x + 0.08, y + 0.17, z + 0.09, 0.18, 0.15, 0.16); b.ball('#4a2e22', x + 0.06, y + 0.42, z + 0.02, 0.14); b.ball('#c9973a', x + 0.2, y + 0.42, z + 0.1, 0.05, 0.03, 0.04); }
    add(b.mesh());
    person2({ robe: '#8c4a52', lining: '#c8423a', obi: '#8c9a7c', reach: true, scale: 1.0 }, 4.4, 6, -1.25, 0.55);
    // 座敷の畳と火鉢、庭の手前
    const room = new Bag(), near = new Bag();
    room.box('#b9ab78', 6.5, 5.86, -1.7, 15.4, 0.2, 2.6); for (let x = 1; x < 14; x += 2.7) room.box('#3c3440', x, 5.97, -1.7, 0.1, 0.01, 2.6);
    room.cyl('#3f5a66', 7.6, 6.32, -1.7, 0.55, 0.68, 14, 1.15); room.disc('#c9c4bc', 7.6, 6.665, -1.7, 0.5); room.ball('#d8583c', 7.6, 6.68, -1.7, 0.12, 0.06, 0.12);
    room.box('#8c4a3c', 8.7, 6.05, -1.4, 0.8, 0.16, 0.8);
    pine(near, 3.2, GROUND_Y, 9.6, 4.6, r, true); lantern(near, 9.5, GROUND_Y, 8.6, 1.8); bamboo(near, 13, GROUND_Y, 8.4, 4.6, r);
    for (let i = 0; i < 26; i++) { const x = -3 + r() * 21, z = 7 + r() * 4; near.ball('#4e6a58', x, GROUND_Y + 0.25, z, 0.55, 0.3, 0.5); near.ball('#eeedea', x, GROUND_Y + 0.46, z, 0.46, 0.17, 0.42); if (i % 3 === 0) near.ball('#b83a46', x + 0.2, GROUND_Y + 0.55, z + 0.3, 0.09); }
    add(room.mesh()); add(near.mesh());
    // 障子の穴から覗く猫
    const cat = new Bag();
    cat.ball('#2c2a30', 0, 0, 0, 0.36, 0.3, 0.1, 2); for (const s of [-1, 1]) { cat.cut('#2c2a30', [[-0.13, 0], [0, 0.26], [0.13, 0]], 0.08, 0.2 * s, 0.2, 0); cat.ball('#d8c060', 0.13 * s, 0.04, 0.1, 0.07, 0.09, 0.03); cat.ball('#141216', 0.13 * s, 0.04, 0.125, 0.022, 0.07, 0.01); }
    const c = add(cat.mesh()); c.position.set(9.2, 6.55, -3.02);
    anim.push((t, w) => { const near = Math.abs(w.ball.x - 9.2) < 4; c.position.y += ((near ? 6.75 : 5.7) - c.position.y) * 0.05; });
  }

  // 2 墨いろの夜、紅梅の大木と振り袖の人
  {
    const b = new Bag(), flowers = [], cores = [];
    const bloom = (x, y, z, s, white) => {
      const ry = FACE_YAW + (r() - 0.5) * 0.8, rx = -0.5 + (r() - 0.5) * 0.5;
      flowers.push({ x, y, z, s, rx, ry, c: white ? '#f2dede' : r() < 0.5 ? '#c8324e' : '#de5a6e' });
      cores.push({ x: x + 0.02, y: y + 0.015, z: z + 0.02, s: s * 0.28, rx, ry, c: '#e8c060' });
    };
    const limb = (x, y, z, dx, dy, dz, rad, depth) => {
      const mx = x + dx * 0.5 + (r() - 0.5) * 0.7, my = y + dy * 0.5 + (r() - 0.3) * 0.7, mz = z + dz * 0.5 + (r() - 0.5) * 0.5, e = [x + dx, y + dy, z + dz];
      b.stick('#33242a', [x, y, z], [mx, my, mz], rad, 7, 0.78); b.stick('#33242a', [mx, my, mz], e, rad * 0.78, 7, 0.65);
      for (let i = 0; i < (depth ? 3 : 9); i++) { const t = r(); bloom(mx + (e[0] - mx) * t + (r() - 0.5) * 0.7, my + (e[1] - my) * t + (r() - 0.5) * 0.7 + 0.1, mz + (e[2] - mz) * t + 0.25, 0.17 + r() * 0.13, r() < 0.12); }
      if (!depth) for (let i = 0; i < 7; i++) bloom(e[0] + (r() - 0.5) * 0.55, e[1] + (r() - 0.5) * 0.5, e[2] + (r() - 0.5) * 0.4 + 0.1, 0.16 + r() * 0.1, true);
      if (depth > 0) for (let i = 0; i < 3; i++) { const s = i - 1; limb(...e, dx * 0.45 + s * 1.4 + (r() - 0.5), 0.8 + r() * 1.6, dz * 0.4 + (r() - 0.5) * 1.6, rad * 0.55, depth - 1); }
    };
    for (const [x, z, h, rad] of [[32, -5.5, 6, 0.75], [45, -7, 8, 0.65]]) {
      b.stick('#33242a', [x, GROUND_Y, z], [x + 0.8, GROUND_Y + h * 0.7, z + 0.2], rad, 9, 0.7);
      limb(x + 0.8, GROUND_Y + h * 0.7, z + 0.2, 3.4, 2.2, 0.8, rad * 0.65, 1);
      limb(x + 0.8, GROUND_Y + h * 0.7, z + 0.2, -2.0, 3.0, -0.4, rad * 0.55, 1);
      limb(x + 0.6, GROUND_Y + h * 0.5, z + 0.2, 4.4, 0.6, 1.8, rad * 0.45, 1);
    }
    // 道の下を支える枝
    for (const [x, z] of [[34, 2], [39, -0.4], [44, 1.2], [49, 0]]) { b.stick('#2e2126', [x - 1.6, GROUND_Y, z - 2.2], [x, 8.3, z - 0.1], 0.34, 8, 0.6); limb(x - 0.8, 5.6, z - 1.2, 1.8, 0.8, 2.6, 0.13, 0); }
    for (let x = 30; x < 56; x += 1.7) limb(x, 7.6, -1.6 - r(), (r() - 0.5) * 1.6, 1.2 + r(), -1 - r(), 0.08, 0);
    // 地に散る花びら
    for (let i = 0; i < 160; i++) { const x = 29 + r() * 40, z = -7 + r() * 14; flowers.push({ x, y: GROUND_Y + 0.02 + r() * 0.01, z, sx: 0.14, sy: 0.1, sz: 0.1, rx: -Math.PI / 2, rz: r() * TAU, c: '#b84a60' }); }
    // うぐいす
    b.ball('#7f8a4c', 36.2, 10.55, -1.7, 0.26, 0.17, 0.16, 2, -0.3); b.ball('#8c9656', 36.42, 10.72, -1.66, 0.13); b.ball('#3a2c24', 36.52, 10.74, -1.56, 0.025); b.stick('#c9973a', [36.52, 10.72, -1.66], [36.68, 10.7, -1.6], 0.025, 4, 0.2); b.stick('#5f6a3c', [36.0, 10.56, -1.75], [35.6, 10.75, -1.85], 0.06, 4, 0.4);
    add(b.mesh());
    const blooms = add(instanced(petals(), '#ffffff', flowers)), hearts = add(instanced(DISC(), '#ffffff', cores));
    const open = new Float32Array(flowers.length); let first = true;
    anim.push((t, w) => {
      let dirty = first; first = false;
      for (let i = 0; i < flowers.length; i++) {
        const f = flowers[i], want = f.y < GROUND_Y + 0.1 ? 1 : w.ball.x > f.x - 8 ? 1 : 0.28;
        if (Math.abs(open[i] - want) < 0.005 && !first) continue;
        open[i] = open[i] ? open[i] + (want - open[i]) * 0.045 : want; dirty = true;
        place(blooms, i, f, open[i]); if (i < cores.length) place(hearts, i, cores[i], open[i] > 0.6 ? open[i] : 0);
      }
      if (dirty) blooms.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true;
    });
    // 袂を道へ流している大きな人
    const giant = person2({ robe: '#6a2430', lining: '#d8484a', obi: '#7c8a6a', scale: 2.15 }, 62, GROUND_Y - 0.4, -6.4, 0.35);
    const s = new Bag();
    s.cut('#6a2430', [[0, 0], [1.4, -1.2], [1.9, -3.9], [-2.4, -3.9], [-1.6, -0.8]], 0.3, 60.4, 8.4, -4.2);
    s.cut('#d8484a', [[-2.4, 0], [1.9, 0], [1.75, -0.22], [-2.25, -0.22]], 0.34, 60.4, 4.6, -4.2);
    add(s.mesh(paper(4, { color: '#ffffff' })));
    anim.push((t) => { giant.rotation.z = Math.sin(t * 0.5) * 0.008; });
  }

  // 3 夜の川。葦と蛍
  {
    const reeds = [], b = new Bag();
    for (let i = 0; i < 70; i++) { const x = 68 + r() * 30, z = r() < 0.6 ? -3.6 - r() * 5 : 3.8 + r() * 3; if (z > 0 && x > 74 && x < 86) continue; tuft(reeds, x, GROUND_Y, z, r, r() < 0.5 ? '#3f5a52' : '#6b7a5a', z > 0 ? 1.1 : 2.4); }
    // 石台を岸の石垣と土手につなぎ、すそを苔・葦・波で隠す
    const moss = new Bag();
    for (const [x, ext] of [[69, { w: 2.8, e: 0.9, n: 6, s: 2 }], [85, { w: 0.9, e: 3, n: 6, s: 2 }]]) {
      const { geo, loops } = bank(x, -3, 5, 6, 6, ext, r);
      add(new THREE.Mesh(geo, paper(21, { vc: false })));
      loops[3].forEach(([px, , pz], i) => {
        if (i % 2 === 0) tuft(reeds, px, GROUND_Y, pz, r, i % 4 ? '#4a6a58' : '#8a8a62', 1.2 + r() * 2);
        moss.ball(i % 3 ? '#46503e' : '#5a5c60', px, GROUND_Y + 0.1, pz, 0.45 + r() * 0.3, 0.3 + r() * 0.25, 0.45 + r() * 0.3, 1, r() * 3);
        const q = loops[3][(i + 1) % loops[3].length], o = 1.12;
        if (i % 3 !== 2) moss.stick('#8fa8c4', [x + 2.5 + (px - x - 2.5) * o, GROUND_Y + 0.05, pz * o], [x + 2.5 + (q[0] - x - 2.5) * o, GROUND_Y + 0.05, q[2] * o], 0.045, 3);
      });
      loops[1].forEach(([px, py, pz], i) => { if (i % 3 === 0) moss.ball('#506048', px, py, pz, 0.3 + r() * 0.3, 0.14, 0.3 + r() * 0.3, 1, r() * 3); });
    }
    add(moss.mesh());
    add(instanced(CYL(4, 0.15), '#ffffff', reeds.map((q) => ({ ...q, sx: 0.035, sz: 0.035 }))));
    // 水車ではなく、流れに浮かぶ蓮の葉と花筏
    for (let i = 0; i < 26; i++) { const x = 71 + r() * 26, z = -6 + r() * 12; if (Math.abs(z) < 2.4) continue; b.disc('#38584e', x, GROUND_Y + 0.03 + i * 0.001, z, 0.3 + r() * 0.35); if (i % 4 === 0) { b.ball('#e8c4cc', x, GROUND_Y + 0.18, z, 0.16, 0.2, 0.16); b.ball('#f4e4e4', x, GROUND_Y + 0.3, z, 0.09, 0.12, 0.09); } }
    // 岸の柳
    b.stick('#2c2a2e', [84, GROUND_Y, -7], [85.5, 10.5, -6.5], 0.42, 8, 0.4);
    for (let i = 0; i < 26; i++) { const x = 83 + r() * 6, z = -7.4 + r() * 2.6, top = 9 + r() * 2.2; b.stick('#5d7a62', [85.3, 10.6, -6.6], [x, top, z], 0.035, 4); b.stick('#5d7a62', [x, top, z], [x + 0.3, top - 2.5 - r() * 2, z + 0.2], 0.018, 3); for (let k = 0; k < 8; k++) b.ball('#6f8c6c', x + 0.04 * k, top - k * 0.42, z + 0.03 * k, 0.05, 0.19, 0.03); }
    // 舟ばたで月を見る蛙
    b.disc('#4c7058', 80, GROUND_Y + 0.06, 3.4, 0.7); b.ball('#7a9a54', 80, GROUND_Y + 0.28, 3.4, 0.3, 0.22, 0.28, 2); for (const s of [-1, 1]) { b.ball('#7a9a54', 80 + 0.13 * s, GROUND_Y + 0.52, 3.45 - 0.13 * s, 0.1); b.ball('#1a1a1a', 80 + 0.15 * s, GROUND_Y + 0.56, 3.52 - 0.15 * s, 0.04); }
    add(b.mesh());
    const flies = [];
    for (let i = 0; i < 110; i++) flies.push({ x: 68 + r() * 32, y: 3 + r() * 6, z: -7 + r() * 12, s: 0.035 + r() * 0.045, k: r() * TAU });
    const core = add(instanced(BALL(0), '#ffffff', flies, basic('#e4f08a', 1.9))), glow = add(instanced(BALL(1), '#ffffff', flies, new THREE.MeshBasicMaterial({ color: '#9ab84a', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })));
    core.userData.fx = glow.userData.fx = true;
    anim.push((t, w) => {
      const near = Math.abs(w.ball.x - 84) < 24; core.visible = glow.visible = near; if (!near) return;
      flies.forEach((f, i) => { const q = { x: f.x + Math.sin(t * 0.5 + f.k) * 0.8, y: f.y + Math.sin(t * 0.8 + f.k * 2) * 0.5, z: f.z + Math.cos(t * 0.4 + f.k) * 0.6, s: f.s }, k = 0.55 + 0.45 * Math.sin(t * 2 + f.k * 3); place(core, i, q, k); place(glow, i, q, 3.4 * k); });
      core.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
    });
  }

  // 4 秋の縁側の月
  {
    const b = new Bag(), grass = [], ears = [];
    const moon = new THREE.Group(); moon.position.set(102.5, 7.2, -7.6); moon.quaternion.setFromEuler(new THREE.Euler(-0.55, FACE_YAW, 0, 'YXZ'));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), basic('#efe3bc')); moon.add(disc);
    const mr = new Bag();
    for (const [x, y, s] of [[1.3, 0.8, 0.3], [1.6, 0.3, 0.18], [0.7, 1.5, 0.14]]) mr.ball('#e2d3a6', x, y, 0, s, s * 0.6, 0.02);
    // 月で餅をつく兎
    mr.ball('#c4b082', -0.6, -0.9, 0.05, 0.55, 0.72, 0.04, 2); mr.ball('#c4b082', -0.35, -0.1, 0.05, 0.36, 0.34, 0.04, 2); mr.ball('#c4b082', -0.6, 0.45, 0.05, 0.11, 0.42, 0.03); mr.ball('#c4b082', -0.3, 0.45, 0.05, 0.11, 0.42, 0.03);
    mr.box('#a89468', 0.65, -1.25, 0.05, 0.9, 0.7, 0.04); mr.stick('#a89468', [-0.1, -0.5, 0.08], [0.6, -0.75, 0.08], 0.06, 5); mr.box('#a89468', 0.66, -0.68, 0.08, 0.34, 0.5, 0.04);
    moon.add(mr.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))); moon.scale.setScalar(1); add(moon);
    for (let i = 0; i < 90; i++) { const x = 96 + r() * 28, z = r() < 0.72 ? -4.6 - r() * 6 : 5 + r() * 3; tuft(grass, x, GROUND_Y, z, r, r() < 0.5 ? '#8a7a42' : '#6e7a46', z > 0 ? 1.2 : 3); if (z < 0) for (let k = 0; k < 3; k++) ears.push({ x: x + (r() - 0.5) * 0.8, y: GROUND_Y + 2.6 + r() * 0.9, z: z + (r() - 0.5) * 0.6, sx: 0.09, sy: 0.42, sz: 0.09, rz: -0.5 - r() * 0.3, c: '#e6dabc' }); }
    add(instanced(CYL(4, 0.15), '#ffffff', grass.map((q) => ({ ...q, sx: 0.035, sz: 0.035 })))); add(instanced(BALL(1), '#ffffff', ears));
    person2({ robe: '#5d6e78', lining: '#c8423a', obi: '#a8803c', scale: 0.9 }, 108.6, 5.9, -4.0, 0.5);
    // 手前の紅葉
    const leaves = [];
    for (const [x, z] of [[99, 7], [107, 8], [118, 6]]) {
      b.stick('#4a322c', [x, GROUND_Y, z], [x + 0.4, 4.2, z - 0.3], 0.22, 7, 0.5);
      for (const [dx, dz] of [[-1.2, 0.4], [1.3, -0.2], [0.2, 1.1], [0, -0.8]]) b.stick('#4a322c', [x + 0.3, 3.4, z - 0.2], [x + dx, 4.6, z + dz], 0.08, 5, 0.4);
      for (let i = 0; i < 90; i++) leaves.push({ x: x + (r() - 0.5) * 3.4, y: 4.2 + r() * 1.3, z: z + (r() - 0.5) * 2.8, s: 0.2 + r() * 0.14, rx: -Math.PI / 2 + (r() - 0.5) * 0.7, rz: r() * TAU, c: ['#a84a34', '#c2753a', '#8c3430', '#b8903c'][i % 4] });
    }
    add(instanced(petals(), '#ffffff', leaves));
    // 月見団子と三方
    b.box('#c9a870', 101, 6.25, -2.5, 0.9, 0.5, 0.9); b.box('#e2c890', 101, 6.54, -2.5, 1.15, 0.1, 1.15);
    for (const [x, y, z] of [[-0.3, 0, -0.3], [0, 0, -0.3], [0.3, 0, -0.3], [-0.3, 0, 0], [0, 0, 0], [0.3, 0, 0], [-0.3, 0, 0.3], [0, 0, 0.3], [0.3, 0, 0.3], [-0.15, 0.27, -0.15], [0.15, 0.27, -0.15], [-0.15, 0.27, 0.15], [0.15, 0.27, 0.15], [0, 0.54, 0]]) b.ball('#f2eee2', 101 + x, 6.75 + y, -2.5 + z, 0.16, 0.16, 0.16, 2);
    b.box('#5a3f30', 105, 5.8, -3.6, 16, 0.3, 1.4); for (let x = 98; x < 114; x += 3) b.box('#4a342a', x, 3.6, -3.9, 0.24, 4.2, 0.24);
    // 縦の糸車
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24, a2 = a + TAU / 24; b.stick('#6a4430', [111.2 + Math.cos(a) * 1.1, 7.4 + Math.sin(a) * 1.1, -3.6], [111.2 + Math.cos(a2) * 1.1, 7.4 + Math.sin(a2) * 1.1, -3.6], 0.05, 4); if (i % 3 === 0) b.stick('#8a5c3c', [111.2, 7.4, -3.6], [111.2 + Math.cos(a) * 1.1, 7.4 + Math.sin(a) * 1.1, -3.6], 0.035, 4); }
    b.box('#5a3c2e', 111.2, 6.3, -3.6, 0.18, 2, 0.2); b.stick('#c8423a', [111.2, 8.5, -3.6], [112.8, 6.3, -3.4], 0.012, 3);
    // 月見の二つの影法師ならぬ、芒の中の狸
    b.ball('#7a6050', 115, GROUND_Y + 0.9, -5, 0.8, 0.95, 0.7, 2); b.ball('#e0d2b8', 115.15, GROUND_Y + 0.75, -4.45, 0.52, 0.62, 0.3, 2); b.ball('#7a6050', 115.1, GROUND_Y + 2.1, -4.8, 0.55, 0.45, 0.5, 2); b.ball('#3a2a26', 115.4, GROUND_Y + 2.12, -4.32, 0.12, 0.09, 0.1); for (const s of [-1, 1]) { b.ball('#3a2a26', 115.15 + 0.22 * s, GROUND_Y + 2.22, -4.34 - 0.1 * s, 0.07); b.ball('#7a6050', 115 + 0.35 * s, GROUND_Y + 2.55, -4.9, 0.16, 0.18, 0.1); } b.ball('#6f8a52', 115.1, GROUND_Y + 2.62, -4.6, 0.34, 0.05, 0.2);
    add(b.mesh());
  }

  // 5 雪の日の庭
  {
    const b = new Bag();
    for (const [x, z, h] of [[121, -6.5, 7], [127, -8, 8.5], [141, -7, 7], [150, -10, 8], [168, -5, 7.5]]) pine(b, x, GROUND_Y, z, h, r, true);
    bamboo(b, 135, GROUND_Y, -7, 9, r); bamboo(b, 123, GROUND_Y, 7, 3.6, r); bamboo(b, 171, GROUND_Y, -3, 8, r);
    // 垣根
    for (let x = 122; x < 140; x += 0.55) { b.stick('#9a8a6a', [x, 6.6, -4.3], [x, 8.4 + (x % 1.1 < 0.55 ? 0.18 : 0), -4.3], 0.07, 5); b.ball('#eeeeec', x, 8.45 + (x % 1.1 < 0.55 ? 0.18 : 0), -4.3, 0.11, 0.09, 0.11); }
    for (const y of [7.5, 8.0]) b.stick('#5a4634', [122, y, -4.2], [140, y, -4.2], 0.06, 5);
    lantern(b, 126, 7.4, -3.2); yukiusagi(b, 137.5, 7.4, -3, -0.4);
    add(b.mesh());
    const drifts = new Bag();
    for (const q of [[122, -4, 18, 8, 7.4, { w: 2.5, e: 3, n: 5, s: 3.5 }], [158, -3, 8, 6, 7.4, { w: 2.5, e: 4, n: 6, s: 4 }]]) {
      const { geo, loops } = bank(...q, r);
      add(new THREE.Mesh(geo, paper(12)));
      loops[3].forEach(([x, , z], i) => { if (i % 2 === 0) { const s = 0.55 + r() * 0.75; drifts.ball('#ffffff', x, GROUND_Y - 0.1, z, s * 1.2, s * 0.6, s * 1.2, 2, r() * 3); } });
    }
    add(drifts.mesh(paper(12)));
    // こちらを向く雪だるま
    const d = new Bag(), head = new Bag();
    d.ball('#f4f3f0', 0, 0.6, 0, 0.75, 0.66, 0.72, 2);
    head.ball('#f4f3f0', 0, 0, 0, 0.48, 0.45, 0.46, 2); for (const s of [-1, 1]) head.ball('#1c1a20', 0.16 * s, 0.1, 0.43, 0.065, 0.065, 0.04); head.stick('#1c1a20', [-0.12, -0.14, 0.45], [0.12, -0.14, 0.45], 0.025, 4); head.ball('#c22f2c', 0, 0.42, 0, 0.24, 0.12, 0.24);
    const body = add(d.mesh()), top = add(head.mesh()); body.position.set(131, 7.4, -3); top.position.set(131, 8.95, -3);
    anim.push((t, w) => { top.rotation.y = Math.atan2(w.ball.x - 131, w.ball.z + 3); });
  }

  // 6 橋のたもと
  {
    const b = new Bag();
    const deck = (x) => [[139.8, 7.39], [144, 8.2], [149, 8.65], [154, 8.2], [158.3, 7.41]].reduce((h, p, i, a) => (i && x >= a[i - 1][0] && x <= p[0] ? a[i - 1][1] + (p[1] - a[i - 1][1]) * (x - a[i - 1][0]) / (p[0] - a[i - 1][0]) : h), 7.4);
    for (const s of [-1, 1]) {
      for (let x = 140; x <= 158.2; x += 2.6) { const y = deck(x), top = s < 0 ? 1.15 : 0.45; b.cyl('#3a3a42', x, y + top / 2, s * 1.72, 0.11, top, 8); b.ball('#4a4a54', x, y + top + 0.1, s * 1.72, 0.15, 0.17, 0.15, 2); b.ball('#f0f0ee', x, y + top + 0.24, s * 1.72, 0.14, 0.08, 0.14); }
      for (let x = 140; x < 157; x += 1.3) { const y = deck(x), y2 = deck(x + 1.3), top = s < 0 ? 0.9 : 0.3; b.stick('#3a3a42', [x, y + top, s * 1.72], [x + 1.3, y2 + top, s * 1.72], 0.055, 5); }
      for (let x = 142; x < 158; x += 4) b.stick('#2e2e36', [x, GROUND_Y, s * 1.2], [x, deck(x) - 0.3, s * 1.2], 0.22, 8);
    }
    // 橋の下の鴨
    for (const [x, z] of [[146, 4.6], [147.3, 5.3]]) { b.ball('#4a4a52', x, GROUND_Y + 0.2, z, 0.42, 0.2, 0.26, 2); b.ball('#22222a', x + 0.34, GROUND_Y + 0.45, z, 0.17); b.ball('#d8d8da', x + 0.52, GROUND_Y + 0.43, z, 0.1, 0.04, 0.07); }
    add(b.mesh());
  }
}

const FIN = { k: 0 };
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, b = new Bag(), r = rng(53);
  for (let i = 0; i < 22; i++) { const a = i * TAU / 22; b.disc('#8f909c', cx + Math.cos(a) * 1.2, G.h + 0.02, cz + Math.sin(a) * 1.2, 0.07); }
  g.add(b.mesh());
  const bx = cx - 0.15, bz = cz - 1.15;
  const her = person({ robe: '#f1f0ee', lining: '#a8464c', obi: '#c4c4cc', fine: true, tilt: -0.1, pin: '#e8e4da' }), him = person({ robe: '#1e1d24', lining: '#6e3238', obi: '#6c6b74', boy: true, scale: 1.1, fine: true, tilt: 0.1 });
  her.scale.setScalar(1.02);
  her.position.set(bx - 0.3, G.h, bz + 0.45); him.position.set(bx + 0.3, G.h, bz - 0.5); her.rotation.y = 0.92; him.rotation.y = 0.64;
  // 傘。裏の骨、縁の紙の重なり、積もった雪
  const R = 1.85, H = R * 0.34, u = umbrella(R, '#e6e2d8', '#2c2a32', 3.4); u.position.set(bx + 0.05, G.h + 5.5, bz); u.rotation.set(0.04, 0, -0.04);
  const s = new Bag();
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * TAU, x = Math.sin(a), z = Math.cos(a), a2 = a + TAU / 32;
    s.stick('#5a4638', [0, H - 0.06, 0], [x * R * 0.98, -0.02, z * R * 0.98], 0.014, 3);
    if (i % 2 === 0) s.stick('#8a6238', [0, H - 0.95, 0], [x * R * 0.52, H * 0.6, z * R * 0.52], 0.012, 3);
    for (const [k, y, c] of [[0.93, H * 0.13, '#6a6874'], [0.62, H * 0.555, '#b8b4ac']]) s.stick(c, [x * R * k, y + 0.02, z * R * k], [Math.sin(a2) * R * k, y + 0.02, Math.cos(a2) * R * k], 0.016, 3);
  }
  for (let i = 0; i < 70; i++) { const a = i * 2.4, rr = Math.sqrt(i / 70) * R * 0.86; s.ball('#ffffff', Math.cos(a) * rr, H * (1 - rr / R * 0.8) + 0.08, Math.sin(a) * rr, 0.24 + r() * 0.1, 0.07 + r() * 0.05, 0.24 + r() * 0.1); }
  u.add(s.mesh()); g.add(her, him, u);

  // 玉を下から受ける二人の袖と指先。x が画面の右、z が手前
  const arms = new Bag(), Y = 2.92; // 玉の中心の高さ
  for (const [s, robe, lining] of [[-1, '#f1f0ee', '#a8464c'], [1, '#302e39', '#8a3a44']]) {
    arms.stick(robe, [s * 0.88, 3.08, 0.2], [s * 0.94, 2.55, 0.74], 0.17, 10, 1.2);
    arms.stick(robe, [s * 0.94, 2.52, 0.74], [s * 0.42, 2.48, 1.06], 0.2, 10, 1.1);
    const bag = [[s * 0.98, 2.55], [s * 0.4, 2.4], [s * 0.36, 2.0], [s * 0.56, 1.66], [s * 0.9, 1.64], [s * 1.06, 2.1]];
    arms.cut(robe, bag, 0.16, 0, 0, 0.84);
    for (let i = 1; i < 5; i++) arms.stick(lining, [bag[i][0], bag[i][1], 0.94], [bag[i + 1][0], bag[i + 1][1], 0.94], 0.028, 5);
    arms.stick(lining, [s * 0.43, 2.72, 1.08], [s * 0.38, 2.3, 1.1], 0.045, 6);
    for (let i = 0; i < 3; i++) arms.stick('#f4e2d2', [s * (0.42 - i * 0.02), Y - 0.34 - i * 0.075, 1.2], [s * (0.13 - i * 0.035), Y - 0.29 - i * 0.04, 1.32], 0.042, 6, 0.65);
  }
  const cradle = new THREE.Group(); cradle.add(arms.mesh(paper(11))); cradle.position.set(bx, G.h, bz); cradle.rotation.y = FACE_YAW; g.add(cradle);

  // 締めだけの背景。灰青の夜空と、雪の梅の大枝
  const C0 = new THREE.Vector3(bx, G.h, bz), right = new THREE.Vector3(1, 0, -1).normalize(), front = new THREE.Vector3(1, 0, 1).normalize();
  const at = (uu, vv, back) => C0.clone().addScaledVector(right, uu).addScaledVector(front, -back).add(new THREE.Vector3(0, vv, 0)).toArray();
  const set = new THREE.Group();
  const night = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), new THREE.MeshBasicMaterial({ map: canvasTex(512, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#2a3148'); gr.addColorStop(0.55, '#5d6a84'); gr.addColorStop(0.7, '#8d98ae'); gr.addColorStop(1, '#c9ced8'); c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(200,208,224,.20)';
    for (const [x, y, w] of [[60, 214, 190], [250, 226, 150], [320, 300, 170], [20, 318, 140]]) { c.beginPath(); c.roundRect(x, y, w, 9, 5); c.fill(); }
  }) }));
  night.position.fromArray(at(0, 4, 9)); night.rotation.y = FACE_YAW; night.userData.fx = true; set.add(night);
  const tree = new Bag(), flowers = [], limb = (p, q, rad) => {
    tree.stick('#1c1418', p, q, rad, 7, 0.7);
    for (let i = 0; i <= 8; i++) { const t = i / 8; tree.ball('#eef0f4', p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + rad * 0.85, p[2] + (q[2] - p[2]) * t, rad * 1.5, rad * 0.55, rad * 1.5); }
  };
  const main = [[-7.5, 2.6], [-4.4, 4.9], [-1.8, 5.8], [0.9, 7.1], [3.6, 7.4], [6.4, 8.7]];
  for (let i = 0; i + 1 < main.length; i++) limb(at(...main[i], 3), at(...main[i + 1], 3), 0.3 - i * 0.045);
  for (const [p, q] of [[[-4.4, 4.9], [-5, 7.4]], [[-1.8, 5.8], [-2.9, 8.2]], [[0.9, 7.1], [0.5, 9]], [[3.6, 7.4], [5.2, 6.2]], [[-4.4, 4.9], [-3, 3.9]]]) {
    limb(at(...p, 3), at(...q, 3), 0.09);
    for (let i = 0; i < 6; i++) { const [x, y, z] = at(q[0] + (r() - 0.5) * 0.9, q[1] + (r() - 0.5) * 0.7, 2.8); flowers.push({ x, y, z, s: 0.15 + r() * 0.1, ry: FACE_YAW + (r() - 0.5) * 0.6, c: '#f6ece8' }); }
  }
  const drift = new Bag();
  for (const [uu, vv, w, h] of [[-4.6, 0.2, 2.6, 1.7], [-2.6, -0.1, 1.8, 1.35], [-7, 0.6, 2.4, 1.9], [3.6, 0.1, 2.2, 1.45], [6, 0.5, 2.6, 1.8], [0.3, -0.5, 2.4, 1.1]]) drift.ball('#e9ebf1', ...at(uu, vv, 1.2), w, h, 1, 2, FACE_YAW);
  // 左下の橋の端は、手前の雪の土手で隠す
  for (const [uu, vv, w, h] of [[-3.5, 1.25, 1.7, 1.45], [-4.9, 1.5, 1.9, 1.6], [-2.4, 0.9, 1.2, 1.2]]) drift.ball('#e9ebf1', ...at(uu, vv, -1.5), w, h, 0.8, 2, FACE_YAW);
  set.add(drift.mesh(), tree.mesh(), instanced(petals(), '#ffffff', flowers));
  set.visible = false; g.add(set);

  kit.anim.push((t, w) => { u.rotation.z = -0.04 + Math.sin(t * 0.9) * 0.01; });
  FIN.k = 0;
  // 締め。低く寄せて、傘と二人の上半身を大きく見せる。手まりは二人の間へ
  FIN.tick = (w, { camera, ball, dt = 0.016 }) => {
    FIN.k = w.done ? FIN.k + (1 - FIN.k) * Math.min(1, dt * 8) : 0;
    const k = Math.min(1, FIN.k / 0.8), e = k * k * (3 - 2 * k);
    set.visible = e > 0.3;
    if (!e || !camera) return;
    g.updateWorldMatrix(true, false);
    const d = Math.max(10.6, 2.05 / (Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
    const to = C0.clone().add(new THREE.Vector3(0, 4.0, 0)), from = to.clone().addScaledVector(front, d).add(new THREE.Vector3(0, -d * 0.11, 0));
    g.localToWorld(to); g.localToWorld(from);
    camera.position.lerp(from, e); camera.lookAt(to.multiplyScalar(e)); camera.near = 1; camera.far = 400; camera.clearViewOffset(); camera.updateProjectionMatrix();
    if (ball?.parent) {
      const m = g.localToWorld(C0.clone().addScaledVector(front, 1.05).add(new THREE.Vector3(0, 2.92, 0)));
      ball.parent.updateWorldMatrix(true, false); ball.position.lerp(ball.parent.worldToLocal(m), e);
    }
  };
  return g;
}

const under = (s) => ({ engawa: '#5a3c2c', niwa: '#b4b8c6', eda: '#24181c', sode: '#4a1822', kishi: '#2c3834', tobiishi: '#2a2e38', akien: '#4a3426', yuki: '#b4b8c6', hashi: '#33343c' }[s] || '#5a4a40');
const KINDS = { table: 20, engawa: 1, niwa: 2, eda: 3, sode: 4, kishi: 5, tobiishi: 6, akien: 7, yuki: 8, hashi: 9 };
const white = ['#ffffff', '#ffffff'];

export default {
  ground: GROUND_Y,
  dust: [0.05, 0.1, '#ffffff'],
  thick: 0.3,
  floor: { main: white, table: white, ...Object.fromEntries(Object.keys(KINDS).map((k) => [k, white])) },
  trim: null,
  skirt: (w) => (w.cell.x >= 69 && w.cell.x < 92 ? 4.4 : w.cell.x >= 20 && w.cell.x < 30 ? 6.6 : 0.45),
  mat(name) { return paper(KINDS[name] ?? 0); },
  side(name) { return name === 'table' ? paper(21, { vc: false }) : paper(0, { vc: false, color: under(name) }); },
  paint(s, u, v) {
    const edge = v < 0.07 || v > 0.93;
    if (!edge) return C('#ffffff');
    return s.skin === 'sode' ? C('#ffd2a0').multiplyScalar(1.8) : s.skin === 'hashi' ? C('#8a8a94') : s.skin === 'eda' ? C('#ffffff').multiplyScalar(1.5) : C('#b0b0b8');
  },
  rails(rails) {
    const g = new THREE.Group(), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
    const make = (color, items, place) => { const geo = piece(BOX(), color, 0, 0, 0); const im = new THREE.InstancedMesh(geo, paper(0), items.length); items.forEach((q, i) => { place(q, M); im.setMatrixAt(i, M); }); im.frustumCulled = false; g.add(im); };
    const bar = (lift, thick) => (q, m) => m.makeBasis(v(q.u).multiplyScalar(q.e[0] * 2), v(q.v).multiplyScalar(thick), v(q.w).multiplyScalar(0.08)).setPosition(v(q.c).addScaledVector(v(q.v), q.e[1] * lift));
    // 岸と雪の台の柵は、苔の石と雪の土手で見せる
    const soft = rails.filter((q) => q.c[0] > 121 || (q.c[0] > 68 && q.c[0] < 91)), lumps = new Bag(), lr = rng(31);
    rails = rails.filter((q) => !soft.includes(q));
    for (const q of soft) {
      const len = q.e[0] * 2, snow = q.c[0] > 121, n = Math.ceil(len / 0.55);
      for (let i = 0; i <= n; i++) {
        const c = v(q.c).addScaledVector(v(q.u), (i / n - 0.5) * len), s = 0.26 + lr() * 0.18;
        lumps.ball(snow ? '#ffffff' : lr() < 0.5 ? '#788a60' : '#8a8c90', c.x, c.y - 0.3, c.z, s * 1.3, s * 0.75, s * 1.1, 1, lr() * 3);
      }
    }
    if (soft.length) g.add(lumps.mesh(paper(0)));
    if (!rails.length) return g;
    make('#6a4a3a', rails, bar(0.85, 0.08)); make('#8a6a50', rails, bar(0.1, 0.05));
    const posts = [];
    for (const q of rails) { const n = Math.max(1, Math.round(q.e[0] * 2 / 1.6)); for (let i = 0; i <= n; i++) posts.push(v(q.c).addScaledVector(v(q.u), (i / n - 0.5) * q.e[0] * 1.94)); }
    make('#4c342c', posts, (p, m) => m.makeScale(0.09, 0.42, 0.09).setPosition(p));
    return g;
  },
  mover,
  float(f) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#8fa0b0', transparent: true, opacity: 0.6, depthWrite: false });
    for (let i = 0; i < 7; i++) {
      const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24, curl = Math.max(0, t - 0.65) * 3, a = curl * 5.6; pts.push(new THREE.Vector3(t * 3.4 + Math.sin(a) * curl * 0.35, Math.sin(t * 3 + i) * 0.25 + (1 - Math.cos(a)) * curl * 0.35, 0)); }
      const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 4), m); s.userData.fx = true; g.add(s);
    }
    g.userData.f = f;
    const x0 = 17.5;
    g.children.forEach((s, i) => { s.onBeforeRender = () => {}; s.userData.y = 7 + i * 0.85; s.position.set(x0, s.userData.y, -0.5 + (i % 4) * 1.5); });
    const tick = () => { const t = performance.now() / 1000; g.children.forEach((s, i) => { const k = (t * 0.35 + i * 0.37) % 1; s.position.x = x0 + k * 5; s.scale.setScalar(Math.sin(k * Math.PI) * 0.9 + 0.01); }); };
    if (g.children[0]) { g.children[0].frustumCulled = false; g.children[0].onBeforeRender = tick; }
    return g;
  },
  goal,
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.x + 0.3, z = c.z + 0.3, b = new Bag();
    b.cyl('#3a2e30', x, c.h + 0.5, z, 0.04, 1.0, 5); b.box('#3a2e30', x, c.h + 1.44, z, 0.36, 0.06, 0.36); b.box('#3a2e30', x, c.h + 0.98, z, 0.3, 0.06, 0.3);
    g.add(b.mesh());
    const off = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.4, 0.28), basic('#8a8478')), on = new THREE.Mesh(off.geometry, basic('#ffc46a', 1.25));
    off.position.set(x, c.h + 1.2, z); on.position.copy(off.position); g.add(off, on);
    kit.anim.push((t, w) => { on.visible = w.checkIndex >= i; off.visible = !on.visible; });
    return g;
  },
  sky(g, W, H) { g.fillStyle = '#e4dac6'; g.fillRect(0, 0, W, H); },
  build,
  mood(t, w, env) {
    print(w);
    const x = w.ball.x, sm = (a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    // 盤の傾きで光の向きが変わり、空摺りが浮き沈みする
    const tx = w.tilt.x, tz = w.tilt.z;
    U.uL.value.set(-0.6 + tx * 5 + Math.sin(t * 0.7) * 0.35, 0.55, -0.2 + tz * 5 + Math.cos(t * 0.7) * 0.35).normalize();
    const P = this.post.uniforms;
    P.uT.value = t;
    P.uSnow.value = (1 - sm(22, 30)) * 0.7 + sm(119, 126);
    env.dust.visible = false;
    FIN.tick?.(w, env);
  },
  post: {
    uniforms: { uT: { value: 0 }, uSnow: { value: 0 } },
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px;uniform float uT,uSnow;varying vec2 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
  vec2 p=v/px;float asp=px.y/px.x;vec2 q=vec2(v.x*asp,v.y);
  vec2 wob=(vec2(noise(q*110.),noise(q*110.+7.))-.5)*px*1.8;
  vec3 c=texture2D(tDiffuse,v+wob).rgb;
  // 細くやわらかな墨の線
  float l=lum(c),e=abs(lum(texture2D(tDiffuse,v+wob+vec2(px.x*1.3,0.)).rgb)-l)+abs(lum(texture2D(tDiffuse,v+wob+vec2(0.,px.y*1.3)).rgb)-l);
  c=mix(c,c*vec3(.42,.38,.40),smoothstep(.035,.16,e)*.8);
  // 雪
  for(int i=0;i<3;i++){float k=float(i);vec2 g=q*(10.+k*7.);g.y+=uT*(.45+k*.2);g.x+=sin(uT*.5+g.y*.8+k)*.3;vec2 id=floor(g),f=fract(g)-.5;
    vec2 o=vec2(hash(id+k),hash(id+k+5.))-.5;float d=length(f-o*.6),R=.085-k*.018,on=step(.6,hash(id+9.+k))*min(uSnow,1.);
    c=mix(c,c*.78,smoothstep(R*1.45,R,d)*on*.6);c=mix(c,vec3(.97,.97,.96),smoothstep(R,R*.6,d)*on);}
  // 和紙の繊維と、縁の外の紙の余白
  float gr=noise(p*.6)*.55+noise(vec2(p.x*.07,p.y*.8))*.25+noise(vec2(p.x*.8,p.y*.06))*.2;
  vec3 washi=vec3(.925,.892,.816)*(.95+.09*gr);
  c*=.94+.11*gr;
  float ed=min(min(v.x*asp,(1.-v.x)*asp),min(v.y,1.-v.y))+(noise(q*14.)-.5)*.022+(noise(q*60.)-.5)*.008;
  c=mix(washi,c,smoothstep(.014,.05,ed));
  gl_FragColor=vec4(c,1.);
}`,
  },
};
