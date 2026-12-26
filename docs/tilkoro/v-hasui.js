// 青い夜の旅の見た目。深いぼかしと水の映り込み。場所(x)ごとに時刻と天気が変わる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, WATER = 4.3;
const C = (h) => new THREE.Color(h);
const made = {};
const once = (k, f) => made[k] || (made[k] = f());

/* ---- 灯り。面の中の灯りは1つの配列にまとめ、道と水の両方に映す ---- */
const NL = 40;
const U = {
  uT: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uBall: { value: new THREE.Vector3() },
  uLamp: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 1)) },
  uLampC: { value: Array.from({ length: NL }, () => C('#000000')) },
};
let nLamp = 0;
function lamp(x, y, z, color = '#ffb45c', power = 1) {
  if (nLamp >= NL) return nLamp;
  U.uLamp.value[nLamp].set(x, y, z, power); U.uLampC.value[nLamp].copy(C(color)); return nLamp++;
}

// 場所ごとの色を x で混ぜる。夕暮れ・雨・月・雪・夜明け
const PICK = `
float st(float a,float b){return smoothstep(a,b,vW.x);}
vec3 pick(vec3 a,vec3 b,vec3 c,vec3 d,vec3 e){vec3 r=mix(a,b,st(27.,37.));r=mix(r,c,st(73.,85.));r=mix(r,d,st(106.,118.));return mix(r,e,st(150.,162.));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
const LAMPS = `
uniform vec4 uLamp[${NL}];uniform vec3 uLampC[${NL}];
// 灯りのまわりの明るみと、手前へ長く伸びる映り込み
vec3 lampGlow(vec3 p,float wet){vec3 s=vec3(0.);
for(int i=0;i<${NL};i++){vec4 q=uLamp[i];vec2 d=p.xz-q.xz;if(q.y<-50.||abs(d.x)>9.||abs(d.y)>9.)continue;
  float r=length(vec3(d.x,(p.y-q.y)*.8,d.y));s+=uLampC[i]*q.w*.55*pow(max(0.,1.-r/3.6),2.);
  if(wet>0.){float al=(d.x+d.y)*.7071,ac=(d.x-d.y)*.7071;
    float rp=.62+.38*sin(al*13.+sin(ac*9.+uT*2.)*1.6-uT*1.7);
    s+=uLampC[i]*q.w*wet*exp(-ac*ac*34.)*smoothstep(-.3,.3,al)*exp(-al*.42)*rp*.85;}}
return s;}
`;

const VERT = `
uniform mat4 uInv;varying vec3 vW;varying vec3 vC;varying vec2 vU;
attribute vec3 color;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  vec4 w=modelMatrix*p;vW=(uInv*w).xyz;
  #ifdef VCOL
  vC=color;
  #else
  vC=vec3(1.);
  #endif
  vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;

/* 木版画の面。kind: 0 ふつう 1 道 2 灯り 3 月の道 4 水と地面 */
const FRAG = `
uniform float uT;uniform vec3 uCol;uniform vec3 uBall;varying vec3 vW;varying vec3 vC;varying vec2 vU;
${PICK}
${LAMPS}
void main(){
  vec3 base=uCol*vC;
  vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));
  float up=abs(n.y),sh=up>.6?1.:(abs(n.x)>abs(n.z)?.56:.76);
  vec3 sky=pick(vec3(1.06,.90,.80),vec3(.66,.78,.92),vec3(.66,.74,1.02),vec3(.80,.86,1.06),vec3(1.10,.96,.90));
  float x=vW.x,wet=st(30.,36.)*(1.-st(78.,84.));
  #if KIND==1
  if(up>.6){
    vec2 q=vW.xz;
    float stone=st(31.,34.)*(1.-st(79.,81.)),sand=st(79.,81.)*(1.-st(111.,113.)),snow=st(111.,113.)*(1.-st(154.,156.));
    float plank=1.-st(31.,33.)+st(154.,156.);
    // 石畳
    vec2 g=vec2(q.x*1.6+step(1.,mod(q.y*1.6,2.))*.5,q.y*1.6),f=abs(fract(g)-.5);
    float joint=smoothstep(.43,.5,max(f.x,f.y));
    base*=1.+stone*((hash(floor(g))-.5)*.34-joint*.45);
    base*=mix(vec3(1.),vec3(.62,.70,.82),stone);
    // 石段の段
    float stair=st(112.,112.1)*(1.-st(123.9,124.))+st(143.,143.1)*(1.-st(154.9,155.));
    float t=fract(q.x*1.35);base*=1.-stair*smoothstep(.62,.95,t)*.42;base=mix(base,vec3(1.),stair*smoothstep(.12,.0,t)*.35);
    base=mix(base,base*(.86+.2*noise(q*1.3)),.8*(1.-stone));
    base*=1.-plank*smoothstep(.44,.5,abs(fract(q.x*2.3)-.5))*.4;
    base*=1.+sand*.12*sin(q.x*7.+sin(q.y*3.)*2.);
    // 雪に残る足あとと青い影
    base=mix(base,vec3(.56,.63,.82),snow*.6*smoothstep(.35,.8,noise(q*.9)*.7+noise(q*3.)*.3));
    base*=1.-snow*step(.82,hash(floor(q*vec2(1.1,3.3))))*.12*step(length(fract(q*vec2(1.1,3.3))-.5),.3);
  }
  #endif
  float cold=st(111.,113.)*(1.-st(154.,156.));
  if(up<=.6){
    // 石垣
    vec2 g=vec2((vW.x+vW.z)*.8+step(1.,mod(vW.y*1.9,2.))*.5,vW.y*1.9),f=abs(fract(g)-.5);
    base*=1.+cold*((hash(floor(g))-.5)*.5-smoothstep(.40,.5,max(f.x,f.y))*.5);
    base=mix(base,vec3(.55,.62,.80),cold*step(.83,fract(g.y))*step(.55,noise(vW.xz*2.))*.7);
  }
  vec3 col=base*sh*sky;
  // 下へいくほど藍に沈む
  vec3 deep=pick(vec3(.030,.040,.11),vec3(.012,.024,.052),vec3(.006,.014,.060),vec3(.05,.075,.16),vec3(.20,.16,.23));
  float sink=smoothstep(3.2,0.,vW.y-${WATER.toFixed(1)});
  #if KIND!=1
  col=mix(col,deep,sink*.45);
  #endif
  float w=0.;
  #if KIND==1
  w=up>.6?wet*.9:0.;
  col=mix(col,pick(vec3(0.),vec3(.10,.17,.22),vec3(0.),vec3(0.),vec3(0.)),w*.28*noise(vW.xz*vec2(.9,.9)));
  float near=max(0.,1.-length(vW-uBall)/2.6);col+=base*near*near*.55;
  #endif
  col+=lampGlow(vW,w)*(.3+base*1.3+w*.55);
  #if KIND==2
  col=base*(1.25+.1*sin(uT*2.3+vW.x*7.));
  #endif
  gl_FragColor=vec4(col,1.);
}`;

function wood(kind, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: U.uT, uInv: U.uInv, uBall: U.uBall, uLamp: U.uLamp, uLampC: U.uLampC, uCol: { value: C(o.color || '#ffffff') } },
    defines: o.vc === false ? { KIND: kind } : { KIND: kind, VCOL: '' },
    vertexShader: VERT, fragmentShader: FRAG, side: o.side ?? THREE.FrontSide,
  });
}
const flatM = () => once('flat', () => wood(0));
const flat2 = () => once('flat2', () => wood(0, { side: THREE.DoubleSide }));
const lit = () => once('lit', () => wood(2, { side: THREE.DoubleSide }));
const road = () => once('road', () => wood(1, { side: THREE.DoubleSide }));

/* 川・町の地面・海・雪原・湖を1枚の面で描く */
const GROUND = `
uniform float uT;uniform vec3 uBall;varying vec3 vW;varying vec3 vC;varying vec2 vU;
${PICK}
${LAMPS}
// 水に立つ横の線。kl が段の細かさ、kc が長さの逆
float dash(vec2 q,float kl,float kc,float th){float al=(q.x+q.y)*.7071,ac=(q.x-q.y)*.7071;float row=floor(al*kl);vec2 g=vec2(ac*kc+hash(vec2(row,1.))*9.+uT*.12*kc,al*kl);vec2 c=floor(g);float len=.22+.28*hash(c+5.);return step(th,hash(c))*smoothstep(.5,.15,abs(fract(g.y)-.5))*smoothstep(len,len*.4,abs(fract(g.x)-.5));}
void main(){
  vec2 q=vW.xz;float x=q.x;
  float al=(q.x+q.y)*.7071,ac=(q.x-q.y)*.7071;
  float n=noise(q*.22+vec2(uT*.03,0.)),n2=noise(q*vec2(.5,.5)+7.);
  // ぼかし: 画面の奥(上)ほど明るい空を映し、手前ほど深い藍
  float far=smoothstep(-9.,9.,-(q.y+4.)-(x-floor(x))*0.+ (n-.5)*5.);
  vec3 lo=pick(vec3(.020,.045,.135),vec3(.008,.022,.045),vec3(.004,.012,.055),vec3(.14,.19,.34),vec3(.050,.135,.22));
  vec3 hi=pick(vec3(.50,.17,.085),vec3(.052,.105,.14),vec3(.030,.085,.21),vec3(.36,.43,.60),vec3(.70,.36,.30));
  vec3 gl=pick(vec3(1.0,.52,.20),vec3(.16,.27,.34),vec3(.66,.72,.64),vec3(.62,.66,.78),vec3(1.0,.72,.50));
  float f=smoothstep(0.,1.,(-q.y-al*0.+2.)/20.+(n-.5)*.5);
  vec3 col=mix(lo,hi,f);
  col*=.94+.1*floor(n2*4.)/4.;
  float snow=st(108.,114.)*(1.-st(152.,157.));
  float water=1.-snow;
  float aB=(uBall.x+uBall.z)*.7071,d=aB-al,u=ac;
  float wn=dash(q,1.5,.36,.70),wf=dash(q,5.2,1.5,.66);
  col=mix(col,gl,mix(wn,wf,smoothstep(-2.5,3.5,d))*water*(.14+.36*f));
  // 灯のまわりと月の下だけ、細かく密に光る
  float shine=min(1.,length(lampGlow(vW,0.))*1.6);
  float mg=st(74.,84.)*(1.-st(106.,114.));
  float a9=((x-95.)-(q.y+17.))*.7071;
  col+=(gl*shine*.55+vec3(.55,.56,.42)*mg*exp(-a9*a9/14.))*dash(q,6.5,2.2,.55)*water;
  // 雨の町は水たまりの輪
  float rain=st(30.,36.)*(1.-st(76.,82.));
  if(rain>0.){vec2 c=floor(q*1.1),o=fract(q*1.1)-.5;float ph=fract(uT*.9+hash(c));float ring=smoothstep(.05,0.,abs(length(o-(vec2(hash(c+3.),hash(c+5.))-.5)*.4)-ph*.38))*(1.-ph);col+=vec3(.20,.30,.36)*ring*rain*step(.35,hash(c+9.));}
  // 月の道。水平線からこちらへ、ゆれる光の帯
  float moon=st(74.,84.)*(1.-st(106.,114.));
  if(moon>0.){float a2=((x-95.)-(q.y+17.))*.7071;float wob=noise(vec2(al*3.-uT*1.4,a2*.8));
    float band=smoothstep(2.6,0.,abs(a2+(wob-.5)*2.2))*step(.46,noise(vec2(al*5.5-uT*.8,a2*1.3)));col+=vec3(.55,.55,.36)*band*moon*.85;}
  // 夜明けの日の映り
  float dawn=st(148.,160.);
  if(dawn>0.){float a2=((x-178.)-(q.y+22.))*.7071;float band=smoothstep(3.2,0.,abs(a2+(noise(vec2(al*3.-uT,a2))-.5)*2.))*step(.45,noise(vec2(al*5.-uT*.6,a2*1.2)));col+=vec3(1.0,.55,.28)*band*dawn*.7;}
  if(snow>0.){vec3 s=mix(vec3(.30,.37,.55),vec3(.66,.70,.80),smoothstep(.3,.75,noise(q*.35)*.7+noise(q*1.1)*.3));
    s*=mix(1.,.8,f);col=mix(col,s,snow);}
  // 奥の景色: 対岸の家並み、山影2つ、空と雲。画面の上ほど遠い
  {
    float par=aB*.12;
    float d=d+1.3*mg;
    float roof=step(.45,hash(vec2(floor((u-par)*1.25),2.)))*.45*(1.-st(106.,118.)*.5);
    float t1=5.1+.7*noise(vec2((u-par)*.3,1.))+roof;
    float t2=6.2+2.0*noise(vec2((u-par*.6)*.27,4.));
    float t3=7.4+2.6*noise(vec2((u-par*.3)*.17,9.))+.45*noise(vec2(u*.9,5.));
    vec3 sky=pick(vec3(.66,.27,.15),vec3(.060,.120,.180),vec3(.115,.235,.47),vec3(.36,.43,.60),vec3(.86,.52,.42));
    vec3 top=pick(vec3(.10,.085,.23),vec3(.012,.028,.072),vec3(.008,.025,.11),vec3(.11,.16,.34),vec3(.24,.22,.46));
    vec3 c3=pick(vec3(.22,.10,.20),vec3(.028,.068,.118),vec3(.040,.100,.255),vec3(.24,.31,.50),vec3(.46,.27,.40));
    vec3 c2=pick(vec3(.10,.052,.145),vec3(.014,.040,.082),vec3(.012,.042,.13),vec3(.15,.21,.39),vec3(.27,.17,.33));
    vec3 c1=pick(vec3(.034,.025,.075),vec3(.005,.016,.040),vec3(.004,.016,.058),vec3(.070,.105,.23),vec3(.12,.085,.20));
    float e=.05;
    vec3 bg=mix(sky,top,smoothstep(8.,14.,d));
    float cl=smoothstep(.46,.72,noise(vec2(u*.16+uT*.015,d*1.05))*.75+noise(vec2(u*.6,d*2.6))*.25);
    float mx=exp(-pow((u-72.5)/9.,2.))*mg;
    bg=mix(bg,sky*1.35+vec3(.02),cl*.55)+vec3(.20,.24,.30)*mx*(.35+cl*.9);
    bg=mix(bg,mix(mix(c3,sky,.62),c3,smoothstep(6.2,t3,d)),smoothstep(e,-e,d-t3));
    bg=mix(bg,mix(mix(c2,sky,.45),c2,smoothstep(5.5,t2,d)),smoothstep(e,-e,d-t2));
    float kas=smoothstep(.52,.76,noise(vec2(u*.11-uT*.025,d*1.9)));
    bg=mix(bg,mix(c3,sky,.75),kas*.5*smoothstep(4.9,5.8,d));
    bg=mix(bg,mix(mix(c1,sky,.22),c1,smoothstep(4.6,5.3,d)),smoothstep(e,-e,d-t1));
    // 対岸の灯と、水に伸びる映り
    vec2 lg=vec2((u-par)*1.7,0.);float on=step(.72,hash(vec2(floor(lg.x),7.)));
    vec3 warm=vec3(1.0,.62,.24)*(1.-.55*st(150.,162.));
    float px=smoothstep(.20,.10,abs(fract(lg.x)-.5));
    bg+=warm*on*px*smoothstep(.10,.04,abs(d-4.95-.25*hash(vec2(floor(lg.x),8.))))*.9;
    float rip=noise(vec2(d*7.-uT*1.6,u*1.2));
    col=mix(col,mix(c1,c2,.4),(1.-smoothstep(0.,1.7,4.6-d+(rip-.5)*.8))*.7*water*step(d,4.6));
    col+=warm*on*px*step(.45,noise(vec2(d*9.-uT*2.,floor(lg.x))))*smoothstep(2.2,4.5,d)*step(d,4.6)*.55*water;
    col=mix(col,bg,smoothstep(4.6-e,4.6+e,d));
  }
  col+=lampGlow(vW,.55*water+.0)*mix(.75,.9,snow);
  // 舟や床の下の影
  gl_FragColor=vec4(col,1.);
}`;

/* 月の道の帯。光の水の上を玉が渡る */
const ROAD = `
uniform float uT;uniform vec3 uBall;varying vec3 vW;varying vec3 vC;varying vec2 vU;
${PICK}
void main(){
  float al=(vW.x+vW.z)*.7071,ac=(vW.x-vW.z)*.7071;
  float wob=noise(vec2(al*4.-uT*1.2,ac*1.4)),w2=noise(vec2(al*9.-uT*.7,ac*3.));
  vec3 col=mix(vec3(.20,.27,.40),vec3(.50,.54,.50),smoothstep(.25,.75,wob));
  col+=vec3(.55,.52,.30)*step(.66,w2)*.8;
  float near=max(0.,1.-length(vW-uBall)/2.6);col+=near*near*vec3(.25,.22,.12);
  col*=vC;
  gl_FragColor=vec4(col,1.);
}`;

/* ---- 色を頂点に焼いて、まとめて1つの形にする ---- */
const D = new THREE.Object3D();
function piece(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
  for (let i = 0; i < n; i++) k.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const prim = (k, f) => once('prim' + k, f);
const BOX = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n = 8, top = 1) => prim('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const CONE = (n = 8) => prim('cone' + n, () => new THREE.ConeGeometry(1, 1, n));
const BALL = () => prim('ball', () => new THREE.IcosahedronGeometry(1, 1));
const DISC = () => prim('disc', () => new THREE.CircleGeometry(1, 24));

class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  cone(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CONE(n), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, ry = 0) { return this.add(BALL(), c, x, y, z, 0, ry, 0, r, sy, sz); }
  disc(c, x, y, z, r, rx = -Math.PI / 2, ry = 0) { return this.add(DISC(), c, x, y, z, rx, ry, 0, r, r, r); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), e = new THREE.Euler().setFromQuaternion(q);
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  // 切妻の屋根。(x,y,z) は軒の中心、ax が 0 なら棟が x の向き
  roof(c, x, y, z, w, d, h, ax = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(d * 0.06, h), new THREE.Vector2(-d * 0.06, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2);
    this.list.push(piece(g, c, x, y, z, 0, ax ? 0 : Math.PI / 2, 0)); g.dispose(); return this;
  }
  mesh(mat) { const m = new THREE.Mesh(mergeGeometries(this.list.map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; })), mat || flatM()); m.castShadow = m.receiveShadow = false; return m; }
}

/* ---- 景色 ---- */
// 柳。垂れた枝を細い棒で
function willow(b, x, y, z, r) {
  b.stick('#2a2730', [x, y, z], [x + 0.2, y + 1.8, z - 0.1], 0.14, 6, 0.6);
  for (let i = 0; i < 60; i++) {
    const a = r() * TAU, s = 0.2 + r() * 1.0, tx = x + 0.2 + Math.cos(a) * s, tz = z - 0.1 + Math.sin(a) * s, ty = y + 2.25 - s * s * 0.35;
    b.stick('#3f5650', [x + 0.2, y + 1.75, z - 0.1], [tx, ty, tz], 0.02, 3);
    b.stick(i % 3 ? '#44685c' : '#5a7a62', [tx, ty, tz], [tx + Math.cos(a) * 0.12, ty - 0.8 - r() * 1.0, tz + Math.sin(a) * 0.12], 0.045, 3, 0.2);
  }
}
// 松。枝分かれした幹に、とがった葉の房を重ねる。雪は房の上だけ
function pine(b, x, y, z, h, r, snow) {
  let p = [x, y, z];
  const pad = (cx, cy, cz, w) => {
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4 + r(), d = w * Math.sqrt(k / 11) * 1.1, px = cx + Math.cos(a) * d * 1.25, pz = cz + Math.sin(a) * d * 0.6, py = cy + (r() - 0.5) * 0.14 + 0.14 * (1 - k / 11), s = w * (0.22 + r() * 0.2);
      b.cone('#0f2a34', px, py, pz, s * 1.2, 0.14, 5, Math.PI, a);
      b.cone(['#1d4a48', '#2a6058', '#3a7262'][k % 3], px, py + 0.09, pz, s, 0.18, 5, 0, a);
      if (snow && k < 8) b.ball('#dbe4f4', px - 0.02, py + 0.17, pz, s * 0.72, 0.07, s * 0.5, a);
    }
  };
  for (let i = 1; i <= 4; i++) {
    const q = [x + (r() - 0.5) * 0.9 + i * 0.14, y + h * i / 4, z + (r() - 0.5) * 0.6];
    b.stick('#2a2028', p, q, 0.19 - i * 0.03, 5, 0.8);
    if (i > 1) for (let k = 0; k < 2; k++) {
      const side = (i + k) % 2 ? 1 : -1, cx = q[0] + side * (0.45 + r() * 0.6), cz = q[2] + (r() - 0.5) * 1.1, cy = q[1] + (r() - 0.4) * 0.45;
      const mid = [(q[0] + cx) / 2, cy + 0.14, (q[2] + cz) / 2];
      b.stick('#2a2028', q, mid, 0.06, 4, 0.7); b.stick('#2a2028', mid, [cx, cy - 0.05, cz], 0.04, 4, 0.6);
      pad(cx, cy, cz, 0.45 + r() * 0.3);
    }
    p = q;
  }
  pad(p[0], p[1] + 0.2, p[2], 0.5);
}
// 雪をかぶった杉
function cedar(b, x, y, z, h) {
  b.cyl('#2a1d20', x, y + 0.3, z, 0.12, 0.6, 5);
  for (let i = 0; i < 5; i++) {
    const w = (h * 0.32) * (1 - i * 0.16), yy = y + 0.45 + i * h * 0.17;
    b.cone(i % 2 ? '#22405a' : '#1a3048', x, yy + h * 0.13, z, w, h * 0.28, 9, 0, i * 0.35);
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + i * 0.5, dx = Math.cos(a) * w * 0.82, dz = Math.sin(a) * w * 0.82; b.cone('#1a3048', x + dx, yy + 0.02, z + dz, w * 0.2, h * 0.11, 4, Math.PI); b.ball('#d6e0f2', x + dx * 0.86, yy + h * 0.085, z + dz * 0.86, w * 0.22, 0.06, w * 0.2, a); }
  }
  b.cone('#dbe4f4', x, y + 0.45 + h * 0.93, z, h * 0.07, h * 0.16, 7);
}
// 町家。瓦の屋根と障子の窓。灯は水へ縦に伸びる
function house(b, l, x, y, z, w, d, h, r, o = {}) {
  const wall = o.wall || ['#48567c', '#55557a', '#40607c'][Math.floor(r() * 3)];
  b.box(wall, x, y + h / 2, z, w, h, d);
  b.box('#171b2c', x, y + h * 0.5, z, w + 0.06, 0.07, d + 0.06);
  b.box('#0e1224', x, y + h - 0.13, z, w + 0.08, 0.2, d + 0.08);   // 軒の影
  for (let i = 0; i <= w / 0.55; i++) b.box('#232a46', x - w / 2 + i * 0.55, y + h * 0.3, z + d / 2 + 0.01, 0.06, h * 0.56, 0.02);
  const rc = o.roof || ['#2e3f66', '#34487a', '#28395e'][Math.floor(r() * 3)];
  const rh = 0.6 + r() * 0.3, ax = o.ax || 0, rw = w + 0.45, rd = d + 0.5;
  b.roof(rc, x, y + h, z, rw, rd, rh, ax);
  b.roof('#8296c4', x, y + h - 0.05, z, rw + 0.05, rd + 0.06, 0.07, ax);
  // 瓦の筋と棟
  const run = rd * 0.44, len = Math.hypot(run, rh), a = Math.atan2(rh, run);
  for (let t = -rw / 2 + 0.14; t < rw / 2; t += 0.3) for (const s of [-1, 1]) {
    const off = s * (rd * 0.06 + run / 2), yy = y + h + rh / 2 + 0.02;
    if (ax) b.box('#6c83b4', x + off, yy, z + t, len, 0.035, 0.07, 0, 0, -s * a);
    else b.box('#6c83b4', x + t, yy, z + off, 0.07, 0.035, len, s * a, 0, 0);
  }
  if (ax) b.box('#a4b6dc', x, y + h + rh + 0.05, z, rd * 0.16, 0.12, rw + 0.08); else b.box('#a4b6dc', x, y + h + rh + 0.05, z, rw + 0.08, 0.12, rd * 0.16);
  if (x > 32 && x < 82) for (let i = 0; i < 3; i++) if (r() < 0.6) {
    const xx = x + (r() - 0.5) * w * 0.8;
    for (let k = 0; k < 3; k++) b.box(['#c08a58', '#96705c', '#6c5a68'][k], xx, y + h + 0.16 + k * rh * 0.2, z + rd / 2 - 0.12 - k * rd * 0.1, 0.2 - k * 0.04, 0.03, 0.09, Math.atan2(rh, run), 0, 0);
  }
  // 手前の2面に灯る障子
  for (let i = 0; i < Math.floor(w / 0.8); i++) {
    if (r() > (o.win ?? 0.34) * 1.5) continue;
    const xx = x - w / 2 + 0.48 + i * 0.8, up = r() < 0.4, yy = y + h * (up ? 0.68 : 0.3), c = r() < 0.7 ? '#ffc064' : '#ffdc9c';
    l.box(c, xx, yy, z + d / 2 + 0.03, 0.56, 0.44, 0.02);
    for (const k of [-0.1, 0.1]) b.box('#4a2c26', xx + k, yy, z + d / 2 + 0.05, 0.025, 0.46, 0.01);
    b.box('#4a2c26', xx, yy, z + d / 2 + 0.05, 0.58, 0.025, 0.01);
    mirrorGlow(l, xx, yy - y, z + d / 2, r);
  }
  for (let i = 0; i < Math.floor(d / 0.7); i++) if (r() < (o.win ?? 0.34) * 0.8) l.box('#d9914a', x + w / 2 + 0.02, y + h * 0.3, z - d / 2 + 0.4 + i * 0.7, 0.02, 0.34, 0.3);
}
// 水に映る灯: 手前(画面の下)へ向けて切れ切れに
function mirrorGlow(l, x, h, z, r) {
  const n = 7, from = 0.15, to = h * 1.02 + 1.3;
  for (let i = 0; i < n; i++) {
    const t = from + (to - from) * (i + r() * 0.5) / n, k = 1 - i / n;
    l.box(['#6a4630', '#96602e', '#c07a30', '#e89a3c'][Math.min(3, Math.floor(k * 4))], x + t + (r() - 0.5) * 0.12, WATER + 0.02, z + t - (r() - 0.5) * 0.12, 0.16 + k * 0.32, 0.01, 0.06, 0, Math.PI / 4);
  }
}
function reeds(b, x, z, r, n = 14, c = '#3a5048') {
  for (let i = 0; i < n; i++) { const a = r() * TAU, s = r() * 0.6, px = x + Math.cos(a) * s, pz = z + Math.sin(a) * s; b.stick(c, [px, WATER, pz], [px + (r() - 0.5) * 0.3, WATER + 0.6 + r() * 0.8, pz + (r() - 0.5) * 0.2], 0.025, 3, 0.3); }
}
// 橋げたと床の下の杭
function posts(b, x0, x1, z0, z1, y, c = '#2a2230') {
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.6))) for (const z of [z0, z1]) b.cyl(c, x, (y + WATER - 1) / 2, z, 0.11, y - WATER + 1, 6);
  for (const z of [z0, z1]) b.box(c, (x0 + x1) / 2, y - 0.55, z, x1 - x0, 0.14, 0.14);
}
// 傘をさした人
function walker(r) {
  const b = new Bag(), kimono = ['#26324f', '#5a3340', '#2f4a4a'][Math.floor(r() * 3)], um = ['#a9473c', '#3f6a8a', '#c89a4a'][Math.floor(r() * 3)];
  b.add(CYL(8, 0.45), kimono, 0, 0.32, 0, 0, 0, 0, 0.26, 0.64, 0.24);
  b.ball('#d8b9a0', 0, 0.74, 0, 0.11);
  b.stick('#2a2028', [0.12, 0.35, 0.08], [0.02, 1.12, 0], 0.018, 3);
  b.cone(um, 0.02, 1.12, 0, 0.66, 0.24, 14);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.stick('#1d1a26', [0.02, 1.245, 0], [0.02 + Math.cos(a) * 0.66, 1.005, Math.sin(a) * 0.66], 0.008, 3); }
  return b.mesh(flat2());
}

function glowTex() {
  return once('glow', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
}
// カメラの向きは変わらないので、にじみは板を傾けて置く
const FACE = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0.98, 1).normalize());
function halo(color, s, x, y, z, opacity = 0.55) {
  const m = new THREE.Mesh(once('plane', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.scale.set(s, s, 1); m.position.set(x, y, z); m.quaternion.copy(FACE); m.userData.fx = true; return m;
}

function build(kit) {
  const { base, anim, world } = kit, r = rng(91);
  const b = new Bag(), l = new Bag(), add = (o) => { base.add(o); return o; };
  anim.push((t, w) => { U.uT.value = t; base.updateWorldMatrix(true, false); U.uInv.value.copy(base.matrixWorld).invert(); U.uBall.value.set(w.ball.x, w.ball.y, w.ball.z); });

  const gm = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uInv: U.uInv, uBall: U.uBall, uLamp: U.uLamp, uLampC: U.uLampC }, vertexShader: VERT, fragmentShader: GROUND });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 110, 1, 1), gm); ground.rotation.x = -Math.PI / 2; ground.position.set(88, WATER, -6); add(ground);
  const light = (x, y, z, c, p, s = 1.5) => { lamp(x, y, z, c, p); if (s) add(halo(c, s, x, y, z)); };

  /* 1 夕暮れの川べり */
  posts(b, 0.3, 5.7, 0.3, 4.7, 6); posts(b, 18.3, 22.7, 0.3, 4.7, 6);
  willow(b, 3, WATER, -1.6, r); willow(b, 11, WATER, -2.6, r); willow(b, 19.5, WATER, -2, r); willow(b, 8, WATER, 7.6, r);
  // 土手の下草と石
  for (let i = 0; i < 60; i++) { const x = 6 + r() * 12, z = 2.5 + (r() < 0.5 ? -1 : 1) * (1.9 + r() * 0.9) + Math.sin((x - 6) / 12 * TAU) * -0.9; b.ball(['#33483f', '#3f564a', '#574a48'][i % 3], x, 5.55 - r() * 0.3, z, 0.3 + r() * 0.35, 0.22, 0.3 + r() * 0.3, r() * 3); }
  for (let x = 6.5; x < 18; x += 1.4) b.box('#3b3038', x, 4.9, 2.5 + Math.sin((x - 6) / 12 * TAU) * -0.9, 0.9, 1.6, 2.4);
  for (const [x, z] of [[2, -5], [6.4, -6], [10.8, -5.4], [15, -6.5], [20, -6], [24, -7.6], [29, -6], [14, -10], [4, -10], [26, -11]]) house(b, l, x, WATER, z, 2.6 + r() * 1.2, 2, 1.1 + r() * 0.6, r, { win: 0.3, wall: '#4a3a4a', roof: '#33304a' });
  for (let x = 0; x < 30; x += 1.1) reeds(b, x + r(), 7.5 + r() * 5, r, 6);
  for (let i = 0; i < 7; i++) reeds(b, 25 + r() * 6, -1.4 - r(), r, 10);
  {
    // 遠くの太鼓橋と、水の中の灯籠
    const at = (i) => [-4 + i * 1.25, WATER + 0.5 + Math.sin(i / 10 * Math.PI) * 1.7, -12.5];
    for (let i = 0; i < 10; i++) { const p = at(i), q = at(i + 1); b.stick('#3a2234', p, q, 0.2, 5); b.stick('#3a2234', [p[0], p[1] + 0.55, p[2]], [q[0], q[1] + 0.55, q[2]], 0.05, 4); b.stick('#3a2234', p, [p[0], p[1] + 0.55, p[2]], 0.05, 4); if (i % 3 === 2) b.cyl('#2c1c2e', p[0], (p[1] + WATER) / 2, p[2], 0.14, p[1] - WATER, 6); }
    for (const [x, z] of [[2.5, -12.2], [6.2, -12.2]]) light(x, at((x + 4) / 1.25)[1] + 0.8, z, '#ffa848', 0.6, 1.2);
    for (const [x, z] of [[9.5, -4.2], [-2, 1.5]]) { b.cyl('#4a4050', x, WATER + 0.25, z, 0.3, 0.5, 6); b.box('#554a5c', x, WATER + 0.55, z, 0.55, 0.1, 0.55); l.box('#ffbc62', x, WATER + 0.75, z, 0.28, 0.28, 0.28); b.cone('#3c3448', x, WATER + 1.05, z, 0.46, 0.3, 4, 0, Math.PI / 4); light(x, WATER + 0.75, z, '#ffa848', 0.9, 1.3); }
  }
  light(1, 7.5, 0.3, '#ffb45c', 1.1, 1.6); b.cyl('#2a2230', 1, 6.7, 0.3, 0.05, 1.5, 5); l.box('#ffc46e', 1, 7.5, 0.3, 0.3, 0.36, 0.3); b.box('#221c2a', 1, 7.72, 0.3, 0.42, 0.07, 0.42);
  light(21.8, 7.5, 0.3, '#ffb45c', 1.1, 1.6); b.cyl('#2a2230', 21.8, 6.7, 0.3, 0.05, 1.5, 5); l.box('#ffc46e', 21.8, 7.5, 0.3, 0.3, 0.36, 0.3); b.box('#221c2a', 21.8, 7.72, 0.3, 0.42, 0.07, 0.42);
  for (const [x, z] of [[6.4, -4.9], [15, -5.4], [24, -6.5]]) lamp(x, 5.2, z, '#ffa040', 0.8);

  // 向こう岸の小さな提灯の行列。玉が近づくと灯る
  const fox = new THREE.Group(); add(fox);
  for (let i = 0; i < 11; i++) { const g = new THREE.Group(); g.add(halo('#ff9a50', 0.75, 0, 0, 0, 0.9)); g.position.set(8 + i * 0.75, WATER + 0.7, -8.6 + Math.sin(i * 0.7) * 0.5); fox.add(g); }
  anim.push((t, w) => { fox.visible = w.ball.x > 7 && w.ball.x < 34; fox.children.forEach((g, i) => { g.position.y = WATER + 0.7 + Math.sin(t * 2.2 + i) * 0.07; g.visible = (t * 2 + 40 - i) % 16 < 13; }); });

  /* 2 雨の夜の町 */
  const home = (x, z, w, d, h, o) => house(b, l, x, WATER, z, w, d, h, r, o);
  // 道の奥(上)の家並み
  for (let x = 33.5; x < 37; x += 2.6) home(x, -2.2, 2.2, 2.4, 2.3);
  for (let x = 33; x < 51; x += 2.7) home(x + r() * 0.3, -16.8 - r(), 2.4, 2.4, 2.2 + r() * 1.3);
  for (let x = 31; x < 55; x += 3.1) home(x + r(), -21 - r() * 2, 2.6, 2.4, 2 + r() * 1.6, { win: 0.22 });
  for (let z = -13; z < -3; z += 2.7) home(35.2, z, 2.4, 2.3, 1.9 + r(), { ax: 1 });
  for (let z = -6; z < 8; z += 2.9) home(46.2 + r() * 0.4, z < -5 ? z : z, 2.4, 2.4, z > -5 ? 0.9 : 1.6);
  for (let x = 32; x < 44; x += 3) home(x, 8.4, 2.6, 2.3, 0.6 + r() * 0.3);
  for (let x = 45; x < 66; x += 3) for (const z of [-3.5, -0.5, 3]) home(x + r() * 0.6, z + r() * 0.5, 2.4, 2.3, 0.7 + r() * (x > 52 ? 2.2 : 0.8), { win: 0.3 });
  // 番傘が越える屋根の下の町
  for (let x = 52.5; x < 62; x += 2.7) for (const z of [-15.8, -6.6]) home(x + r() * 0.4, z, 2.3, 2.4, 0.3 + r() * (x < 56 ? 0.4 : 1.3), { win: 0.4, ax: r() < 0.5 ? 1 : 0 });
  for (let x = 63; x < 80; x += 2.8) { home(x, -17.5 - r(), 2.4, 2.4, 3.2 + r()); home(x + 1, -3.4 + r(), 2.4, 2.4, 1 + r()); }
  // 屋根道の下の棟
  for (const [x, z, h] of [[66.5, -11.5, 4.5], [72, -11, 3.3], [76.5, -8.5, 2.2]]) home(x, z, 2.6, 2.4, h, { win: 0.3 });
  // 岸の路地を行く傘の人
  const alley = [[37.5, -15], [41.2, -14.9], [47.8, -14.8], [33.6, -8], [50, -2.4], [55.5, -4.6], [66.8, -15.6], [72, -15.4]];
  alley.forEach(([x, z], i) => {
    b.box('#39435e', x, WATER + 0.1, z, 2.2, 0.2, 1); b.box('#7486ae', x, WATER + 0.21, z + 0.46, 2.2, 0.03, 0.07);
    const p = add(walker(r)); p.position.set(x, WATER + 0.2, z);
    anim.push((t) => { p.position.x = x + Math.sin(t * 0.3 + i * 2) * 0.8; });
  });
  // 軒の提灯
  for (const [x, y, z] of [[34.6, 6.9, -0.5], [37.6, 7.1, -5], [44, 7.4, -15.3], [49.5, 7.3, -15.4], [55, 6.6, -9.6], [59.5, 6.8, -13.5], [46.2, 6.8, -2.4], [70, 7.6, -14], [68.5, 11.3, -13.6]]) {
    light(x, y, z, '#ffaa48', 1.25, 1.7); l.ball('#ffb050', x, y, z, 0.19, 0.25, 0.19); b.box('#241a22', x, y + 0.27, z, 0.22, 0.07, 0.22); b.box('#241a22', x, y - 0.27, z, 0.22, 0.07, 0.22);
    b.cyl('#1b1c2a', x, (y + WATER) / 2 - 0.15, z - 0.04, 0.04, y - WATER, 4);
  }
  // 1つだけ大きく灯る窓。猫の影がいる
  home(43.6, -17.2, 3, 2.4, 3.6, { win: 0 });
  l.box('#ffd07a', 43.6, WATER + 2.9, -15.98, 1.1, 0.95, 0.02);
  const cat = new Bag(); cat.ball('#2b1c24', 0, 0, 0, 0.2, 0.17, 0.02); cat.ball('#2b1c24', 0.17, 0.2, 0, 0.11, 0.11, 0.02);
  for (const s of [-1, 1]) cat.cone('#2b1c24', 0.17 + s * 0.07, 0.33, 0, 0.045, 0.11, 4);
  cat.stick('#2b1c24', [-0.18, -0.05, 0], [-0.4, 0.28, 0], 0.035, 4, 0.5);
  const catM = add(cat.mesh(flat2())); catM.position.set(43.5, WATER + 2.65, -15.95);
  anim.push((t) => { catM.position.x = 43.45 + Math.max(0, Math.sin(t * 0.35)) * 0.25; });
  light(43.6, WATER + 2.9, -15.6, '#ffbc60', 1.2, 0);

  /* 3 月の出の海辺 */
  posts(b, 80.5, 86.5, -9.5, -4.5, 7, '#1d2230'); posts(b, 106.5, 111.5, -9.5, -4.5, 7, '#1d2230');
  for (const [x, z, h] of [[80.5, -12.5, 4.6], [84.5, -13.4, 3.8], [87, -12, 3], [107, -12.3, 4.4], [110.5, -13, 3.6], [81, -1.6, 2.6], [110, -2, 2.4], [96, -20, 4], [99.5, -21, 3]]) pine(b, x, WATER + 0.3, z, h, r, x > 108);
  for (const [x, z, w] of [[81, -12.6, 2], [86, -12.8, 1.6], [108, -12.6, 2.2], [97.5, -20.5, 2.4], [81, -1.6, 1.4], [110, -2, 1.3], [92, -1, 0.7], [101, -3.5, 0.9]]) { b.ball('#232a3e', x, WATER, z, w, w * 0.4, w * 0.8, r() * 3); b.ball('#343d55', x + w * 0.3, WATER, z + w * 0.2, w * 0.6, w * 0.34, w * 0.5, r() * 3); for (let k = 0; k < 5; k++) { const a = k * 1.3 + r(); b.ball(k % 2 ? '#4a5a80' : '#3c4a6c', x + Math.cos(a) * w * 0.4, WATER + w * 0.3, z + Math.sin(a) * w * 0.3, w * 0.34, w * 0.1, w * 0.2, a); } }
  // 月
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshBasicMaterial({ color: C('#f2ecc4').multiplyScalar(1.15) }));
  moon.position.set(87.5, 5.6, -15); moon.lookAt(moon.position.x + 1, moon.position.y + 0.98, moon.position.z + 1); add(moon);
  const mh = add(halo('#c8d4ff', 8, 87.5, 5.6, -15, 0.4));
  anim.push((t, w) => { const up = Math.min(1, Math.max(0, (w.ball.x - 70) / 24)); moon.position.y = mh.position.y = 4.2 + up * 2.2; });
  // 浜の蟹。玉が来ると横へ逃げる
  const crab = new Bag(); crab.ball('#b4523e', 0, 0.12, 0, 0.18, 0.09, 0.13); for (const s of [-1, 1]) { crab.ball('#c0604a', s * 0.2, 0.2, 0.08, 0.07); crab.ball('#f4ead2', s * 0.06, 0.23, 0.08, 0.025); for (let k = 0; k < 3; k++) crab.stick('#8a3a30', [s * 0.12, 0.1, -0.06 + k * 0.07], [s * 0.3, 0.01, -0.08 + k * 0.09], 0.015, 3); }
  const crabM = add(crab.mesh()); crabM.position.set(108.5, 7, -4.7);
  anim.push((t, w) => { const near = Math.abs(w.ball.x - 108) < 4; const x = 108.5 + (near ? Math.min(2.4, Math.max(0, w.ball.x - 105) * 0.8) : 0) + Math.sin(t * 9) * (near ? 0.08 : 0.01); crabM.position.x = x; });

  /* 4 雪の朱い寺 */
  const SHU = '#a83a30', SHU2 = '#6e2428', YUKI = '#dce3f0';
  const hall = (x, y, z, w, d, h) => {
    b.box('#4a4858', x, y + 0.2, z, w + 0.8, 0.4, d + 0.8);
    for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) b.cyl(SHU, x - w / 2 + i * w / 3, y + 0.4 + h / 2, z + s * d / 2, 0.13, h, 8);
    b.box(SHU2, x, y + 0.4 + h / 2, z, w - 0.3, h, d - 0.3);
    b.box(SHU, x, y + 0.4 + h, z, w + 0.3, 0.2, d + 0.3);
    b.roof('#2a2c40', x, y + 0.5 + h, z, w + 1.6, d + 2, 1.3, 0);
    b.roof(YUKI, x, y + 0.62 + h, z, w + 1.4, d + 1.7, 1.3, 0);
    b.box(SHU2, x, y + 1.95 + h, z, w + 1.5, 0.16, 0.2); b.box(YUKI, x, y + 2.07 + h, z, w + 1.4, 0.08, 0.18);
  };
  hall(127, WATER, -16, 6, 3, 2.6); hall(139, WATER, -17.5, 5, 3, 4.6);
  light(125, WATER + 1.7, -14.2, '#ffb862', 1.4, 0); l.box('#ffc877', 125, WATER + 1.6, -14.64, 1, 1.2, 0.04);
  for (let k = -1; k < 2; k++) b.box('#5a1e22', 125 + k * 0.33, WATER + 1.6, -14.6, 0.05, 1.24, 0.02);
  // 石段の下の朱い門柱
  for (const z of [-9.6, -4.4]) { b.cyl(SHU, 112.3, 6.4, z, 0.17, 4.2, 8); b.box('#33323f', 112.3, WATER + 0.2, z, 0.5, 0.4, 0.5); b.box(SHU2, 112.3, 8.55, z, 0.34, 0.1, 0.34); l.box('#ffbc62', 112.3, 8.75, z, 0.22, 0.26, 0.22); b.cone('#24283a', 112.3, 9.03, z, 0.32, 0.24, 4, 0, Math.PI / 4); b.ball(YUKI, 112.3, 9.1, z, 0.18, 0.08, 0.18); light(112.3, 8.75, z, '#ffaa50', 0.8, 1.2); }
  // 五重の塔。窓が1つずつ灯る
  const pagoda = (x, z, h0, n, w0) => {
    let y = WATER; b.box('#4a4858', x, y + 0.3, z, w0 + 0.9, 0.6, w0 + 0.9); y += 0.6;
    for (let i = 0; i < n; i++) {
      const w = w0 * (1 - i * 0.11), h = h0 * (i ? 0.72 : 1);
      b.box(i % 2 ? SHU2 : SHU, x, y + h / 2, z, w, h, w); b.box('#2b1a20', x, y + h * 0.45, z, w + 0.04, 0.06, w + 0.04);
      if (i !== 1) l.box('#ffc46e', x, y + h * 0.45, z + w / 2 + 0.02, w * 0.2, h * 0.5, 0.02);
      y += h; b.cone('#272a40', x, y + 0.2, z, w * 1.25, 0.46, 4, 0, Math.PI / 4); b.cone(YUKI, x, y + 0.33, z, w * 1.02, 0.34, 4, 0, Math.PI / 4); y += 0.34;
    }
    b.cyl('#c8a24a', x, y + 0.6, z, 0.05, 1.2, 5); for (let k = 0; k < 4; k++) b.cyl('#c8a24a', x, y + 0.35 + k * 0.22, z, 0.16 - k * 0.02, 0.05, 8);
  };
  pagoda(118.5, -13.4, 1.35, 5, 2.1); pagoda(145, -13.8, 1.25, 3, 1.9);
  // 塔のうしろと谷の向こうの雪の屋根
  for (let x = 106; x < 156; x += 3.3) for (const [z0, hh] of [[-20.5, 1], [1.8, 0.45]]) {
    if (z0 > 0 && (x < 112 || x > 150)) continue;
    const xx = x + r() * 1.2, z = z0 + r() * 1.6 - (z0 < 0 && x > 120 && x < 144 ? 2.5 : 0), w = 1.8 + r(), h = hh * (0.7 + r() * 0.7);
    b.box('#3c4364', xx, WATER + h / 2, z, w, h, 1.5);
    b.roof('#262c48', xx, WATER + h, z, w + 0.4, 2, 0.7, 0); b.roof('#cdd8ee', xx, WATER + h + 0.13, z, w + 0.3, 1.8, 0.66, 0);
    if (r() < 0.6) l.box('#ffbc62', xx + (r() - 0.5) * w * 0.6, WATER + h * 0.5, z + 0.76, 0.34, 0.3, 0.02);
  }
  // 雪の上に落ちた椿と、低い植え込み
  for (const [x, z, y] of [[124.6, -9.2, 8.2], [125.1, -8.7, 8.2], [128.9, -9.5, 8.2], [135, -4.2, 10.6], [135.6, -3.7, 10.6], [141.6, -4.4, 10.6], [115.5, -8.3, 7.32], [119.7, -5.8, 7.68]]) { b.ball('#c23c44', x, y + 0.05, z, 0.13, 0.06, 0.13); b.ball('#f0c850', x, y + 0.11, z, 0.04); }
  for (let i = 0; i < 26; i++) { const x = 114 + r() * 38, z = -3.2 + r() * 2.6, w = 0.3 + r() * 0.45; b.ball('#1f3a42', x, WATER + 0.2, z, w, w * 0.7, w); b.ball('#cfd9ec', x, WATER + 0.2 + w * 0.6, z, w * 0.55, w * 0.3, w * 0.55); if (i % 4 === 0) for (let k = 0; k < 3; k++) b.ball('#c23c44', x + r() * 0.4 - 0.2, WATER + 0.3 + r() * 0.3, z + w * 0.8, 0.07); }
  for (let x = 113; x < 155; x += 2.1) { cedar(b, x + r(), WATER, -13 - (x > 122 && x < 144 ? 8 + r() * 2 : r() * 3), 2.6 + r() * 2); if (x < 128 || x > 146) cedar(b, x + r(), WATER, 0 + r() * 4, 1.6 + r()); }
  for (let x = 118; x < 150; x += 4.6) cedar(b, x, WATER, 3.5 + r() * 3, 1.4 + r() * 0.8);
  // 朱の欄干
  for (const [x0, x1, z, y] of [[124, 130, -10.1, 8.2], [134, 143, -11.1, 10.6]]) { for (let x = x0; x <= x1; x += 1.5) { b.cyl(SHU, x, y + 0.4, z, 0.07, 0.8, 6); b.ball('#d8b24a', x, y + 0.86, z, 0.08); } b.box(SHU, (x0 + x1) / 2, y + 0.66, z, x1 - x0, 0.09, 0.09); b.box(YUKI, (x0 + x1) / 2, y + 0.73, z, x1 - x0, 0.04, 0.08); }
  const toro = (x, y, z) => { b.cyl('#6a6c7e', x, (y + WATER) / 2, z, 0.13, y - WATER, 6); b.box('#73768a', x, y, z, 0.42, 0.1, 0.42); l.box('#ffbc62', x, y + 0.2, z, 0.26, 0.26, 0.26); b.cone('#5c5f72', x, y + 0.5, z, 0.36, 0.3, 4, 0, Math.PI / 4); b.ball(YUKI, x, y + 0.55, z, 0.24, 0.1, 0.24); light(x, y + 0.2, z, '#ffaa50', 0.75, 1.1); };
  toro(114, 7.9, -9.7); toro(122, 8.6, -9.7); toro(122, 8.6, -4.3); toro(146, 10.9, -9.7); toro(152, 10.1, -4.3);
  // 小さな雪だるまと足あと
  b.ball(YUKI, 140.6, 10.85, -10.3, 0.3); b.ball(YUKI, 140.6, 11.25, -10.3, 0.2); for (const s of [-1, 1]) b.ball('#1c1c28', 140.6 + s * 0.07 + 0.05, 11.3, -10.11, 0.028);
  b.cone('#c4503c', 140.66, 11.24, -10.07, 0.035, 0.14, 5, Math.PI / 2);
  for (let i = 0; i < 7; i++) b.disc('#9aa9c6', 137.4 + i * 0.45, 10.615, -10.3 + (i % 2) * 0.18, 0.09);

  /* 5 夜明けの湖 */
  posts(b, 155.4, 159.6, -9.6, -4.4, 9); posts(b, 171.4, 176.6, -9.6, -4.4, 9);
  for (let i = 0; i < 26; i++) reeds(b, 156 + r() * 24, r() < 0.5 ? -11.5 - r() * 3 : -2.5 + r() * 4, r, 9, '#6a5a58');
  for (const [x, z, h] of [[154, -14, 3.4], [178, -12, 4.2], [180.5, -10, 3], [176, -15, 2.6]]) pine(b, x, WATER + 0.2, z, h, r);
  for (const [x, z, w] of [[154, -14, 2], [178, -12, 2.4], [176, -15, 1.6]]) b.ball('#4a4258', x, WATER, z, w, w * 0.35, w * 0.8, r() * 3);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(1.3, 36), new THREE.MeshBasicMaterial({ color: C('#ffb070').multiplyScalar(1.2) }));
  sun.position.set(169, 6, -18); sun.lookAt(170, 6.98, -17); add(sun); const sh = add(halo('#ffc090', 9, 169, 6, -18, 0.45));
  anim.push((t, w) => { const up = Math.min(1, Math.max(0, (w.ball.x - 152) / 22)); sun.position.y = sh.position.y = 4.4 + up * 2.4; });
  // 遠くの舟と船頭
  const skiff = (x, z, s) => { const g = new Bag(), lit_ = new Bag(); g.ball('#6a5266', 0, 0.06, 0, 1.1, 0.16, 0.3); g.ball('#2c2436', 0, 0.16, 0, 0.92, 0.08, 0.21); for (const e of [-1, 1]) g.cone('#6a5266', e * 1.05, 0.2, 0, 0.11, 0.3, 4, 0, 0, -e * 0.9); g.stick('#2c2436', [-0.75, 0.1, 0], [-0.75, 0.72, 0], 0.025, 3); lit_.ball('#ffc46e', -0.75, 0.78, 0, 0.12, 0.15, 0.12); g.ball('#3a3048', 0, 0.3, 0, 0.14, 0.28, 0.14); g.cone('#8a6a4a', 0, 0.66, 0, 0.3, 0.16, 8); g.stick('#2c2436', [0.2, 0.5, 0.1], [0.9, -0.05, 0.5], 0.025, 3); const m = g.mesh(); m.add(lit_.mesh(lit())); m.add(halo('#ffaa48', 1.3, -0.75, 0.78, 0, 0.55)); m.position.set(x, WATER, z); m.scale.setScalar(s); add(m); anim.push((t) => { m.position.x = x + Math.sin(t * 0.13 + x) * 1.2; m.position.y = WATER + Math.sin(t * 1.4 + x) * 0.03; }); };
  skiff(163, -15, 1.3); skiff(172, -19, 0.9); skiff(92, -18, 1.1); skiff(16, -15, 1);
  {
    // 水に立つ鳥居
    const tx = 164, tz = -13.5;
    for (const s of [-1, 1]) { b.cyl('#c0483a', tx + s * 1.3, WATER + 1.4, tz, 0.18, 2.8, 8); b.cyl('#2a2030', tx + s * 1.3, WATER + 0.15, tz, 0.24, 0.3, 8); }
    b.box('#c0483a', tx, WATER + 2.15, tz, 3.2, 0.2, 0.2); b.box('#c0483a', tx, WATER + 2.7, tz, 3.7, 0.22, 0.3); b.box('#2a2030', tx, WATER + 2.88, tz, 4.1, 0.16, 0.38);
    for (const s of [-1, 1]) b.box('#c0483a', tx + s * 1.3, WATER - 0.6, tz, 0.3, 1, 0.02);
  }
  for (const [x, z, h] of [[157, -12.6, 2.4], [170, -14, 2.8]]) { b.ball('#5a4c66', x, WATER, z, 1.4, 0.45, 1); pine(b, x, WATER + 0.3, z, h, r); }
  // 水鳥の列が、ゴールの向こうを渡る
  const ducks = new THREE.Group(); add(ducks);
  for (let i = 0; i < 6; i++) { const d = new Bag(); d.ball('#b9a3a8', 0, 0.09, 0, 0.3, 0.13, 0.16); d.ball('#e8d6c8', 0.08, 0.06, 0, 0.2, 0.09, 0.17); d.ball('#2f5a52', 0.26, 0.27, 0, 0.1); d.cone('#e89a50', 0.39, 0.26, 0, 0.04, 0.12, 4, 0, 0, -Math.PI / 2); for (const s of [-1, 1]) d.box('#f4d8cc', -0.5, 0.01, s * 0.22, 0.6, 0.01, 0.04, 0, -s * 0.3, 0); const m = d.mesh(); m.scale.setScalar(i ? 0.75 : 1); m.position.set(-i * 0.75, 0, (i % 2 ? 1 : -1) * i * 0.18); ducks.add(m); }
  anim.push((t) => { ducks.position.set(163 + (t * 0.35) % 16, WATER + 0.02, -1.6 + Math.sin(t * 0.3) * 0.3); });
  // 空を渡る鳥
  const birds = new THREE.Group(); add(birds);
  for (let i = 0; i < 9; i++) { const d = new Bag(); for (const s of [-1, 1]) { d.stick('#2c2038', [0, 0, 0], [s * 0.2, 0.1, 0], 0.04, 4, 0.7); d.stick('#2c2038', [s * 0.2, 0.1, 0], [s * 0.42, 0.02, 0], 0.03, 4, 0.2); } const m = d.mesh(); m.rotation.y = Math.PI / 4; const k = i - 4; m.position.set(k * 0.6 + Math.abs(k) * 0.45, Math.sin(i) * 0.12, -k * 0.6 + Math.abs(k) * 0.45); birds.add(m); }
  anim.push((t, w) => { birds.visible = w.ball.x > 158; birds.position.set(160 + (t * 0.9) % 20, 10.8, -12); birds.children.forEach((m, i) => { m.scale.y = 1 + Math.sin(t * 6 + i) * 0.9; }); });
  // 跳ねる魚
  const fish = new Bag(); fish.ball('#c8d4e0', 0, 0, 0, 0.3, 0.11, 0.07); fish.cone('#8ea6bc', -0.36, 0, 0, 0.13, 0.2, 4, 0, 0, -Math.PI / 2);
  const fishM = add(fish.mesh());
  anim.push((t) => { const p = (t % 4.3) / 1.1; fishM.visible = p < 1; fishM.position.set(166 + p * 1.6, WATER + Math.sin(p * Math.PI) * 1.7, -2.2); fishM.rotation.z = (0.5 - p) * 2.4; });
  light(157, 10.6, -9.7, '#ffcc88', 0.7, 1.2); b.cyl('#2a2230', 157, 9.8, -9.7, 0.05, 1.6, 5); l.box('#ffd896', 157, 10.6, -9.7, 0.28, 0.34, 0.28);

  add(b.mesh(flat2())); add(l.mesh(lit()));

  // 朝もや。薄い帯を何枚か
  const mist = new THREE.MeshBasicMaterial({ map: glowTex(), color: C('#f0c0b4'), transparent: true, opacity: 0.38, depthWrite: false });
  for (const [x, z, sx, sz] of [[158, -16, 12, 3], [168, -12.5, 10, 2.4], [176, -18, 14, 3], [166, 1, 9, 2.2], [182, -5, 8, 2.4], [150, -13, 8, 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mist); m.scale.set(sx, sz * 1.6, 1); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4; m.position.set(x, WATER + 0.7, z); m.userData.fx = true; add(m);
    anim.push((t) => { m.position.x = x + Math.sin(t * 0.11 + z) * 1.5; });
  }
}

// 舟と番傘。開いている側の縁だけを下ろす
function carrier(m, kit) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const b = new Bag(), hw = m.hw, hd = m.hd;
  const kasa = m.skin === 'kasa';
  if (kasa) {
    // さかさに浮かぶ大きな蛇の目
    const spin = new Bag(), n = 24, R = 3;
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, c = (i + 0.5) * TAU / n, a1 = (i + 1) * TAU / n;
      const tri = (col, p, q, s) => { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...q, ...s], 3)); gg.computeVertexNormals(); spin.list.push(piece(gg, col, 0, 0, 0)); };
      const at = (ang, rr, y) => [Math.cos(ang) * rr, y, Math.sin(ang) * rr];
      const rings = [[0, -1.15, '#c8473a'], [1.5, -0.72, '#efe4c8'], [2.3, -0.36, '#c8473a'], [R, 0.08, null]];
      for (let k = 0; k < 3; k++) {
        const [r0, y0, col] = rings[k], [r1, y1] = rings[k + 1], cc = i % 2 ? col : C(col).multiplyScalar(0.86);
        tri(cc, at(a, r0, y0), at(a, r1, y1), at(a1, r1, y1)); if (r0) tri(cc, at(a, r0, y0), at(a1, r1, y1), at(a1, r0, y0));
      }
      spin.stick('#3a2420', [0, -0.98, 0], at(a, R + 0.08, 0.04), 0.022, 3);
      void c;
    }
    spin.cyl('#5a3a28', 0, -1.9, 0, 0.09, 2, 8); spin.ball('#d8b24a', 0, -2.9, 0, 0.14);
    const s = spin.mesh(flat2()); body.add(s); kit.anim.push((t) => { s.rotation.y = t * 0.55; });
    for (const [rr, col, y] of [[1.55, '#c8473a', -0.09], [1.2, '#efe4c8', -0.086], [0.75, '#c8473a', -0.082], [0.2, '#5a3a28', -0.078]]) b.cyl(col, 0, y, 0, rr, 0.14, 24);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.stick('#4a2a24', [0, -0.004, 0], [Math.cos(a) * 1.55, -0.004, Math.sin(a) * 1.55], 0.012, 3); }
  } else {
    // 底の平らな舟
    b.box('#8a6446', 0, -0.09, 0, hw * 2, 0.16, hd * 2);
    b.box('#5a3c34', 0, -0.35, 0, hw * 2.1, 0.36, hd * 1.9);
    b.box('#41282c', 0, -0.62, 0, hw * 1.7, 0.24, hd * 1.4);
    for (const s of [-1, 1]) { b.add(CONE(4), '#5a3c34', s * (hw + 0.32), -0.3, 0, 0, 0, -s * Math.PI / 2, 0.24, 0.72, hd * 1.2); }
    for (let i = -2; i <= 2; i++) b.box('#6a4a38', i * hw * 0.38, 0.002, 0, 0.03, 0.01, hd * 2);
  }
  if (m.skin === 'kobune') {
    // 船頭
    b.cyl('#34406a', -hw - 0.15, 0.42, 0, 0.2, 0.75, 7); b.ball('#e0b898', -hw - 0.15, 0.94, 0, 0.13); b.cone('#c8a468', -hw - 0.15, 1.1, 0, 0.42, 0.22, 12);
    b.stick('#5a3a2c', [-hw - 0.1, 0.62, 0.05], [-hw - 1.5, -0.7, 0.55], 0.04, 4);
  }
  body.add(b.mesh(flat2()));
  const side = { w: [-hw, 0, 0.1, hd * 2], e: [hw, 0, 0.1, hd * 2], n: [0, -hd, hw * 2, 0.1], s: [0, hd, hw * 2, 0.1] }, walls = {};
  for (const [k, [x, z, sx, sz]] of Object.entries(side)) {
    const q = new Bag(); if (kasa) q.box('#d8b87a', x, 0.26, z, Math.max(0.05, sx * 0.6), 0.05, Math.max(0.05, sz * 0.6)); else { q.box('#a87a50', x, 0.24, z, sx, 0.1, sz); q.box('#c89a68', x, 0.31, z, sx + 0.02, 0.04, sz + 0.02); }
    for (const f of [-0.8, 0, 0.8]) q.cyl('#4a3030', x + (sx > sz ? f * hw : 0), 0.12, z + (sx > sz ? 0 : f * hd), 0.04, 0.26, 5);
    walls[k] = q.mesh(); body.add(walls[k]);
  }
  // 提灯を1つ下げて行く
  const q = new Bag(); q.cyl('#2a2230', hw - 0.12, 0.55, -hd + 0.12, 0.035, 1.1, 5);
  body.add(q.mesh()); const lb = new Bag(); lb.ball('#ffc060', hw - 0.12, 1.14, -hd + 0.12, 0.14, 0.18, 0.14); body.add(lb.mesh(lit()));
  body.add(halo('#ffaa48', 1.3, hw - 0.12, 1.14, -hd + 0.12, 0.6));
  const li = lamp(m.x, m.y, m.z, '#ffaa48', 0.7);
  kit.anim.push((t, w) => {
    g.position.set(m.px, m.py, m.pz);
    if (li < NL) U.uLamp.value[li].set(m.px + hw, m.py + 0.9, m.pz - hd, 0.7);
    for (const k in walls) walls[k].position.y = m.open && m.open.includes(k) ? -0.28 : 0;
    body.position.y = m.going ? 0 : Math.sin(t * 1.7 + m.x) * 0.025;
    void w;
  });
  return g;
}

function mover(m, kit) {
  const { anim, r } = kit;
  if (m.type === 'tray') return carrier(m, kit);
  const g = new THREE.Group();
  if (m.type === 'slider' && m.skin === 'kasabito') {
    const p = walker(r); g.add(p);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); p.rotation.z = Math.sin(t * 6 + m.px) * 0.05; p.position.y = Math.abs(Math.sin(t * 6)) * 0.035; });
  } else if (m.type === 'slider' && m.skin === 'nami') {
    const b = new Bag();
    for (let i = 0; i < 7; i++) { const z = (i - 3) * 0.14, s = 1 - Math.abs(i - 3) * 0.17; b.ball('#3c6a9a', 0, 0.1 * s, z, 0.34 * s, 0.26 * s, 0.14); b.ball('#e4ecf4', 0.12 * s, 0.3 * s, z, 0.17 * s, 0.1 * s, 0.11); b.ball('#e4ecf4', 0.3 * s, 0.2 * s, z + 0.05, 0.055); }
    const q = b.mesh(); g.add(q);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); q.scale.y = 1 + Math.sin(t * 7) * 0.14; });
  } else if (m.type === 'bump') {
    const b = new Bag(), l = new Bag();
    if (m.skin === 'andon') {
      l.box('#ffc46e', 0, 0.42, 0, 0.42, 0.52, 0.42);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('#2a1e24', sx * 0.22, 0.4, sz * 0.22, 0.06, 0.8, 0.06);
      b.box('#2a1e24', 0, 0.72, 0, 0.54, 0.07, 0.54); b.box('#2a1e24', 0, 0.13, 0, 0.54, 0.07, 0.54);
      lamp(m.x, m.y + 0.45, m.z, '#ffaa48', 1.1); g.add(halo('#ffaa48', 1.5, 0, 0.45, 0, 0.45));
    } else if (m.skin === 'toro') {
      b.cyl('#585b70', 0, 0.1, 0, 0.34, 0.2, 6); b.cyl('#6a6e84', 0, 0.36, 0, 0.13, 0.36, 6); b.box('#73768a', 0, 0.56, 0, 0.5, 0.09, 0.5);
      l.box('#ffbc62', 0, 0.72, 0, 0.28, 0.25, 0.28); b.cone('#5c5f72', 0, 0.98, 0, 0.42, 0.28, 4, 0, Math.PI / 4); b.ball('#dce3f0', 0, 1.02, 0, 0.29, 0.11, 0.29);
      lamp(m.x, m.y + 0.7, m.z, '#ffaa50', 0.9); g.add(halo('#ffaa50', 1.3, 0, 0.72, 0, 0.4));
    } else {
      b.cyl('#3a2a2c', 0, 0.28, 0, m.r, 0.56, 9); b.disc('#a5825e', 0, 0.562, 0, m.r * 0.9); b.disc('#7a5a44', 0, 0.564, 0, m.r * 0.45);
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.stick('#3a2a2c', [0, 0.2, 0], [Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65], 0.08, 4, 0.3); }
    }
    if (b.list.length) g.add(b.mesh()); if (l.list.length) g.add(l.mesh(lit()));
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  } else if (m.type === 'disc') {
    // 広げて置かれた蛇の目傘。上を転がると回る
    const b = new Bag(), R = m.r;
    b.cyl('#6a2c34', 0, -0.07, 0, R, 0.1, 32);
    for (const [k, c] of [[1, '#31597e'], [0.74, '#e8dfc4'], [0.55, '#31597e'], [0.16, '#3a2420']]) b.disc(c, 0, 0.001 + (1 - k) * 0.004, 0, R * k * 0.985);
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18; b.stick('#2a3550', [0, 0.008, 0], [Math.cos(a) * R, 0.008, Math.sin(a) * R], 0.012, 3); }
    b.ball('#3a2420', 0, 0, 0, 0.14, 0.07, 0.14);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z);
    anim.push(() => { g.rotation.y = m.yaw; });
  } else if (m.type === 'spring') {
    // 雪の重みで伏せた竹。乗ると跳ね起きる
    const b = new Bag(), stem = new THREE.Group();
    const pts = [[0, 0, -2.4], [0, 0.95, -1.9], [0, 1.0, -1.1], [0, 0.55, -0.5], [0, 0.05, 0]];
    for (let i = 0; i < pts.length - 1; i++) { b.stick('#5f8a68', pts[i], pts[i + 1], 0.13 - i * 0.012, 7); b.ball('#a8bc8a', ...pts[i + 1], 0.14 - i * 0.012, 0.05, 0.14 - i * 0.012); }
    for (let i = 0; i < 18; i++) { const p = pts[1 + (i % 4)], s = i % 2 ? 1 : -1; b.ball('#3f6a56', p[0] + s * (0.25 + r() * 0.25), p[1] - r() * 0.2, p[2] + r() * 0.5 - 0.25, 0.3, 0.025, 0.08, s * (0.4 + r() * 0.6)); if (i % 3 === 0) b.ball('#e2e8f4', p[0] + s * 0.1, p[1] + 0.12, p[2], 0.2, 0.1, 0.22); }
    const q = b.mesh(flat2()); q.position.z = 2.4; stem.add(q); stem.position.z = -2.4; g.add(stem);
    const pad = new Bag(); pad.disc('#8fb08a', 0, 0.012, 0, m.r * 0.8); pad.disc('#e2e8f4', 0, 0.016, 0, m.r * 0.62); for (let i = 0; i < 7; i++) pad.ball('#4f7a62', Math.cos(i) * 0.3, 0.02, Math.sin(i) * 0.3, 0.3, 0.012, 0.07, i * 0.9);
    g.add(pad.mesh()); g.position.set(m.x, m.y, m.z);
    anim.push((t, w) => { const a = w.t - m.hit; const k = m.hit > 0 && a < 1.6 ? (a < 0.12 ? a / 0.12 : Math.exp(-(a - 0.12) * 2.2) * Math.cos((a - 0.12) * 9)) : 0; stem.rotation.x = -k * 0.75; });
  } else return null;
  return g;
}

export default {
  ground: WATER,
  dust: [0.06, 0.1, '#ffd9a0'],
  thick: 0.28,
  floor: { main: ['#9a8a88', '#927f80'], table: ['#a39691', '#9c8f8c'], straw: ['#b4a58c', '#ad9e86'], snow: ['#e2e7f2', '#d6dded'] },
  trim: { color: '#e6d9c0', roughness: 0.8, emissive: '#6a5a4a', emissiveIntensity: 0.55 },
  skirt: (w) => (w.cell.mat === 'snow' ? Infinity : 0.42),
  mat(name) {
    if (name === 'tsukimichi') return once('tsuki', () => new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uInv: U.uInv, uBall: U.uBall }, defines: { VCOL: '' }, vertexShader: VERT, fragmentShader: ROAD, side: THREE.DoubleSide }));
    return road();
  },
  side(name) { return once('side' + name, () => wood(0, { vc: false, side: THREE.DoubleSide, color: name === 'snow' || name === 'ishidan' ? '#6d6f86' : name === 'tsukimichi' ? '#2a3c66' : name === 'yane' || name === 'yanemichi' ? '#2a3048' : '#4a3438' })); },
  paint(s, u, v) {
    const edge = v < 0.09 || v > 0.91;
    if (s.skin === 'tsukimichi') return C(edge ? '#ffffff' : '#c8ccd8').multiplyScalar(edge ? 1.5 : 1);
    if (s.skin === 'yanemichi') return C(edge ? '#e8dcc0' : (Math.floor(u * 34) % 2 ? '#596482' : '#677394'));
    return C(edge ? '#d8cab0' : '#9a8578');
  },
  rails(rails) {
    const g = new THREE.Group(), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
    const make = (color, place) => {
      const geo = piece(BOX(), color, 0, 0, 0);
      const im = new THREE.InstancedMesh(geo, flatM(), rails.length); rails.forEach((q, i) => { place(q, M); im.setMatrixAt(i, M); }); g.add(im);
    };
    const bar = (lift, thick) => (q, m) => m.makeBasis(v(q.u).multiplyScalar(q.e[0] * 2), v(q.v).multiplyScalar(thick), v(q.w).multiplyScalar(0.11)).setPosition(v(q.c).addScaledVector(v(q.v), q.e[1] * lift));
    make('#8a5c46', bar(0.85, 0.09)); make('#63404a', bar(0.05, 0.06));
    const posts = [];
    for (const q of rails) { const n = Math.max(1, Math.round(q.e[0] * 2 / 1.1)); for (let i = 0; i <= n; i++) posts.push(v(q.c).addScaledVector(v(q.u), (i / n - 0.5) * q.e[0] * 1.9)); }
    const im = new THREE.InstancedMesh(piece(BOX(), '#4c3240', 0, 0, 0), flatM(), posts.length);
    posts.forEach((p, i) => { M.makeScale(0.1, 0.46, 0.1).setPosition(p); im.setMatrixAt(i, M); }); g.add(im);
    return g;
  },
  mover,
  goal(G, kit) {
    const g = new THREE.Group(), b = new Bag(), l = new Bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    b.disc('#e8b45a', cx, G.h + 0.008, cz, 1.35); b.disc('#f4ead2', cx, G.h + 0.012, cz, 1.15); b.disc('#c8452f', cx, G.h + 0.016, cz, 0.5);
    for (const [x, z] of [[cx - 1.5, cz - 1.5], [cx + 1.5, cz - 1.5]]) { b.cyl('#2a2230', x, G.h + 0.8, z, 0.06, 1.6, 6); l.ball('#ffc46e', x, G.h + 1.6, z, 0.24, 0.3, 0.24); b.box('#241a22', x, G.h + 1.93, z, 0.3, 0.07, 0.3); g.add(halo('#ffaa48', 2.2, x, G.h + 1.6, z, 0.5)); lamp(x, G.h + 1.2, z, '#ffb45c', 0.8); }
    g.add(b.mesh(), l.mesh(lit()));
    const ring = halo('#ffd8a0', 3.4, cx, G.h + 0.5, cz, 0.3); g.add(ring);
    kit.anim.push((t) => { ring.material.opacity = 0.24 + Math.sin(t * 2.4) * 0.1; });
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.x + 0.12, z = c.z + 0.12, b = new Bag(), l = new Bag();
    b.cyl('#2a2230', x, c.h + 0.45, z, 0.045, 0.9, 5); b.box('#241a22', x, c.h + 1.18, z, 0.24, 0.05, 0.24); b.box('#5a586a', x, c.h + 1.02, z, 0.18, 0.26, 0.18);
    l.box('#ffc46e', x, c.h + 1.02, z, 0.2, 0.28, 0.2);
    const on = l.mesh(lit()), h = halo('#ffaa48', 1.4, x, c.h + 1.02, z, 0.6);
    g.add(b.mesh(), on, h);
    kit.anim.push((t, w) => { on.visible = h.visible = w.checkIndex >= i; });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); [[0, '#141f40'], [0.5, '#35506a'], [1, '#c9a58a']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build,
  mood(t, w, env) {
    const x = w.ball.x, sm = (a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    const P = this.post.uniforms;
    P.uT.value = t;
    P.uRain.value = sm(29, 37) * (1 - sm(72, 82));
    P.uSnow.value = sm(104, 116) * (1 - sm(146, 158));
    env.dust.visible = x < 30 || x > 156;
  },
  post: {
    uniforms: { uT: { value: 0 }, uRain: { value: 0 }, uSnow: { value: 0 } },
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px;uniform float uT,uRain,uSnow;varying vec2 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
  vec2 p=v/px;float asp=px.y/px.x;vec2 q=vec2(v.x*asp,v.y);
  // 刷りのわずかな滲み
  vec2 wob=(vec2(noise(q*90.),noise(q*90.+7.))-.5)*px*1.6;
  vec3 c=texture2D(tDiffuse,v+wob).rgb;
  // 細く淡い輪郭線
  float l=lum(c),e=abs(lum(texture2D(tDiffuse,v+wob+vec2(px.x*1.4,0.)).rgb)-l)+abs(lum(texture2D(tDiffuse,v+wob+vec2(0.,px.y*1.4)).rgb)-l);
  c=mix(c,c*vec3(.45,.48,.66),smoothstep(.05,.22,e)*.7);
  // 雨の線
  for(int i=0;i<2;i++){float k=float(i);vec2 g=vec2((q.x+q.y*.22)*(58.+k*30.),q.y*(3.4+k)+uT*(3.1+k));vec2 id=floor(g);float on=step(.8,hash(id+k*17.));
    float ln=smoothstep(.09,.0,abs(fract(g.x)-.5))*smoothstep(0.,.3,fract(g.y))*smoothstep(1.,.5,fract(g.y));c+=vec3(.46,.56,.66)*ln*on*uRain*(.34-k*.1);}
  // 雪
  for(int i=0;i<3;i++){float k=float(i);vec2 g=q*(11.+k*7.);g.y+=uT*(.55+k*.2);g.x+=sin(uT*.6+g.y*.8+k)*.3;vec2 id=floor(g),f=fract(g)-.5;
    vec2 o=vec2(hash(id+k),hash(id+k+5.))-.5;float d=length(f-o*.6),R=.085-k*.018;c=mix(c,vec3(.94,.96,1.),smoothstep(R,R*.45,d)*step(.55,hash(id+9.+k))*uSnow*.85);}
  // 和紙の目と、上の端を締める藍のぼかし
  float gr=noise(p*.55)*.6+noise(vec2(p.x*.12,p.y*.9))*.4;
  c*=.93+.13*gr;
  c=mix(c,vec3(.035,.055,.15),smoothstep(.84,1.,v.y)*.55);
  c*=1.-.16*dot(v-.5,v-.5);
  gl_FragColor=vec4(c,1.);
}`,
  },
};
