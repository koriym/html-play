// 風神と雷神の屏風の見た目。金の地は1枚のシェーダー、絵具は地面に貼る紙と立つ切り抜きで描く。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const U = { uT: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uBall: { value: new THREE.Vector3() }, uFlip: { value: -1 }, uFlash: { value: 0 }, uDawn: { value: 0 } };

// 道の高さに沿わせた地面の高さ
const GY = [[-20, 4.4], [30, 4.4], [40, 3.2], [62, 3.2], [72, 3], [84, 7], [96, 3], [112, 3.2], [122, 4], [132, 8.4], [146, 8.6], [170, 9], [176, 10.2], [210, 10.2]];
const gy = (x) => {
  let i = 0; while (i + 2 < GY.length && x > GY[i + 1][0]) i++;
  const [a, b] = GY[i], [c, d] = GY[i + 1]; return b + (d - b) * clamp((x - a) / (c - a));
};

const VERT = 'uniform mat4 uInv;varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=(uInv*w).xyz;vN=normalize((uInv*vec4(mat3(modelMatrix)*normal,0.)).xyz);gl_Position=projectionMatrix*viewMatrix*w;}';
const NOISE = `float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.11)*.125+vn(p*8.3)*.0625;}
float band(float x,float a,float b){return smoothstep(a-2.,a+2.,x)*(1.-smoothstep(b-2.,b+2.,x));}`;
// 金箔。四角い継ぎ目、濃淡3種、ゆっくり走る光
const GOLD = `uniform float uT,uFlip,uFlash,uDawn;uniform vec3 uBall;varying vec3 vW,vN;
${NOISE}
vec3 foil(vec3 W,float silver){
  vec2 q=vec2(W.x-W.z,W.x+W.z)*.7071/1.15;q+=(vec2(vn(W.xz*.9),vn(W.xz*.9+17.))-.5)*.07;vec2 id=floor(q),f=fract(q);
  float k=h21(id),soft=fbm(W.xz*.11+4.);
  // 箔の色はほぼ一つ。影の側は赤みのある深い金
  vec3 g=mix(vec3(.75,.51,.21),vec3(.91,.72,.34),smoothstep(.3,.66,soft));g*=.975+.05*k;
  vec3 s=mix(vec3(.45,.47,.53),vec3(.66,.69,.76),smoothstep(.3,.66,soft))*(.975+.05*k);
  float flip=silver;
  if(uFlip>=0.&&W.x>130.&&W.x<147.){float d=length(W.xz-vec2(133.,-25.))*.11+h21(id+7.3)*.35;float a=clamp((uFlip-d)*2.,0.,1.);flip=max(flip,a);g*=1.+sin(a*3.14)*1.6;}
  vec3 c=mix(g,s,flip);
  // 箔足。重なりの細い線
  float lx=smoothstep(.022,.006,f.x)*(.4+.6*vn(vec2(q.y*5.,id.x))),ly=smoothstep(.022,.006,f.y)*(.4+.6*vn(vec2(q.x*5.,id.y)));
  c*=1.+.13*max(lx,ly)-.09*max(smoothstep(.028,.05,f.x)*(1.-smoothstep(.05,.07,f.x)),smoothstep(.028,.05,f.y)*(1.-smoothstep(.05,.07,f.y)));
  // かすれ。下の赤い地がのぞく
  float kas=smoothstep(.6,.82,vn(vec2(q.x*3.+k*9.,q.y*21.)))*smoothstep(.45,.75,fbm(W.xz*.55+8.));
  c=mix(c,c*vec3(.86,.68,.55),kas*.7);
  c*=.97+.06*vn(W.xz*16.);
  // 艶。玉と灯につれて面を走る。箔ごとに傾きがわずかに違う
  vec2 r=W.xz-uBall.xz;float d=dot(r,vec2(.55,-.835))+(k-.5)*1.3+(vn(W.xz*.5)-.5)*1.6+sin(uT*.35)*1.5;
  float sh=exp(-(d-3.2)*(d-3.2)*.16)+.6*exp(-(d+7.)*(d+7.)*.07)+.35*exp(-dot(r,r)*.04);
  c=mix(c,mix(vec3(1.,.92,.64),vec3(.95,.97,1.),flip),clamp(sh*(.5+.3*vn(W.xz*5.)),0.,.72));
  return c;
}
// 砂子と切箔。amt が濃さ
vec3 sunago(vec3 c,vec2 p,float amt){
  vec2 a=floor(p*15.);float g=step(1.-amt*.55,h21(a));
  vec2 m=mat2(.8,-.6,.6,.8)*p*3.3,id=floor(m),f=fract(m)-.5;float k=h21(id+31.);
  float sq=step(1.-amt*.22,k)*step(max(abs(f.x),abs(f.y)),.16+.2*h21(id+5.));
  c=mix(c,h21(a+3.)<.7?vec3(.98,.84,.45):vec3(.7,.44,.14),g);
  return mix(c,mix(vec3(.86,.64,.24),vec3(1.,.93,.64),h21(id+9.)),sq);
}
// 蝋燭は揺れる
float candle(vec3 W){float fl=.88+.07*sin(uT*9.)+.05*sin(uT*23.+1.);return fl*exp(-length(W.xz-vec2(4.,-1.2))*.14);}
vec3 light(vec3 c,vec3 W){
  c=pow(max(c,0.),vec3(1.5))*1.04;
  float room=1.-smoothstep(14.,19.,W.x);
  c*=mix(1.,.3+1.25*candle(W),room);c+=room*vec3(.25,.11,.02)*pow(candle(W),3.);
  c*=mix(vec3(1),vec3(.72,.72,.86),band(W.x,95.,130.));
  c+=vec3(.2,.22,.34)*uFlash*band(W.x,92.,132.);
  c*=mix(vec3(1),vec3(.72,.8,1.04),band(W.x,134.,146.));
  c*=mix(vec3(1),vec3(1.12,1.,.9),uDawn);
  return c;
}`;

// 道の表。場所ごとの地紋
const FLOOR = `${GOLD}
void main(){
  vec3 W=vW;float x=W.x;vec2 p=W.xz;
  vec3 c=foil(W,0.)*1.06;
  float n=fbm(p*.8);
  // 座敷の畳
  float tt=1.-smoothstep(5.8,6.,x);
  if(tt>0.){vec3 t=vec3(.36,.38,.17)*(.85+.2*vn(vec2(p.x*30.,p.y*3.))+.1*vn(p*2.));t=mix(t,vec3(.05,.04,.06),step(.93,fract(p.y/1.7))+step(.965,fract(p.x/3.)));c=mix(c,t,tt);}
  // 春の岸は淡い緑青のにじみ
  float sp=band(x,19.,38.);vec2 cel=floor(p*1.3),o=vec2(h21(cel),h21(cel+9.))*.6+.2;float dd=length(fract(p*1.3)-o),grp=smoothstep(.45,.65,fbm(p*.4));
  c=mix(c,vec3(.12,.3,.14),sp*grp*step(dd,.1+.14*h21(cel+3.))*.9);c=mix(c,vec3(.02,.03,.02),sp*grp*step(dd,.07));
  c=mix(c,vec3(.95,.93,.86),sp*(1.-grp)*step(.9,h21(floor(p*4.)))*step(length(fract(p*4.)-.5),.34));
  // 八つ橋の古い板
  float br=smoothstep(39.8,40.1,x)*(1.-smoothstep(61.9,62.1,x));
  if(br>0.){float along=(p.y<-6.&&p.y>-12.&&x<48.)||(x>53.&&x<56.&&p.y>-15.)?p.y:x,across=along==x?p.y:x;
    float id=floor(across/.75);vec3 w=mix(vec3(.2,.13,.085),vec3(.34,.24,.15),h21(vec2(id,3.)));w*=.75+.5*vn(vec2(along*1.2+id*5.,across*22.));
    w=mix(w,vec3(.04,.025,.02),smoothstep(.07,.0,abs(fract(across/.75)-.02)));w=mix(w,vec3(.16,.36,.24),smoothstep(.62,.75,fbm(p*1.3))*.6);c=mix(c,w,br);}
  // 風の袋の前の渦
  float kz=band(x,63.,68.);if(kz>0.){vec2 d=p-vec2(65.5,-16.);float r=length(d),a=atan(d.y,d.x);float l=smoothstep(.12,.0,abs(fract(r*1.4-a/6.283-uT*.4)-.5)-.04)*smoothstep(2.3,1.4,r);c=mix(c,vec3(.93,.97,.95),l*.85);}
  // 雲の上。墨の滲みと銀の渦
  float kumo=smoothstep(83.,85.,x)*(1.-smoothstep(95.,97.,x));
  if(kumo>0.){vec3 s=mix(vec3(.72,.74,.76),vec3(.34,.37,.44),smoothstep(.42,.62,fbm(p*.45+3.)));
    s=mix(s,vec3(.93,.95,.98),smoothstep(.06,.0,abs(fract(fbm(p*.55)*7.)-.5)-.03));c=mix(c,s,kumo*.95);}
  // 太鼓の革。三つ巴
  float tk=step(96.,x)*step(x,120.);
  if(tk>0.){vec2 m=vec2(x<102.?98.:x<110.?106.:114.,x<102.?-23.:x<110.?-27.:-23.);vec2 d=p-m;float r=length(d),a=atan(d.y,d.x);
    float age=uT;vec3 s=vec3(.86,.77,.58)*(.85+.2*vn(p*9.));
    if(r>1.55)s=vec3(.55,.09,.05);if(r>1.55&&abs(r-1.72)<.09&&fract(a*3.82)<.5)s=vec3(.95,.75,.3);
    float t3=fract(a/6.283*3.+r*.9);float tomoe=step(r,.95)*step(.2,r)*step(t3,.5-r*.12);s=mix(s,vec3(.07,.05,.08),tomoe);s=mix(s,vec3(.07,.05,.08),step(abs(r-1.08),.05));
    c=(r<1.92?s:vec3(.09,.06,.08))*vec3(1.4,1.18,.82);}
  // 稲妻の廊下。藍に金の稲光
  float in_=step(120.,x)*step(x,132.);
  if(in_>0.){vec3 s=vec3(.075,.085,.2)*(.8+.5*fbm(p*.7));float z=abs(fract(x*.33+uT*.0)-.5)*2.;float l=smoothstep(.09,.0,abs(p.y+25.-(z-.5)*2.6));s=mix(s,vec3(1.,.82,.35),l*.9);c=s+uFlash*l;}
  // 銀の月の皿
  float ts=step(131.9,x)*step(x,144.1);
  if(ts>0.){vec2 d=p-vec2(138.,-25.);float r=length(d);c=foil(W,.88)*1.08;c=mix(c,vec3(.83,.87,.93),smoothstep(3.3,3.1,r)*.6);
    c=mix(c,vec3(.36,.35,.42),.65*smoothstep(.35,.85,fbm(p*.35+11.))*smoothstep(3.3,1.,r+(p.x+p.y-113.)*.45));c=mix(c,vec3(.95),smoothstep(.06,.0,abs(r-3.25)));
    float sw=smoothstep(.05,.0,abs(fract(r*1.1)-.5)-.02)*step(3.4,r);c*=1.+.2*sw;}
  // 雪
  float sn=smoothstep(143.6,144.4,x)*(1.-smoothstep(156.,158.,x));
  if(sn>0.){vec3 s=mix(vec3(.86,.89,.95),vec3(.55,.64,.82),smoothstep(.45,.7,fbm(p*.6)));s+=.25*step(.985,h21(floor(p*14.)))*(.5+.5*sin(uT*3.+p.x*9.));c=mix(c,s,sn);}
  // 朝の座敷
  float am=smoothstep(172.,175.,x);if(am>0.){vec3 t=vec3(.62,.58,.3)*(.85+.2*vn(vec2(p.x*3.,p.y*30.)));t=mix(t,vec3(.62,.12,.07),step(.94,fract(p.x/1.8)));c=mix(c,t,am);}
  c*=.72+.28*clamp(vN.y*1.3-.25,0.,1.);
  gl_FragColor=vec4(light(c,W),1.);
}`;

// 下に敷いた大屏風。絵具は上に貼る紙が受け持ち、ここは金と地の色
const LAND = `${GOLD}
void main(){
  vec3 W=vW;float x=W.x;vec2 p=W.xz;
  vec3 c=foil(W,band(x,134.,146.)*.55)*.9;
  float n=fbm(p*.16),m=fbm(p*.5+9.);
  // 座敷の床は暗い板の間
  float room=1.-smoothstep(3.,7.,x);if(room>0.){vec2 q=vec2(p.x/4.+step(.5,fract(p.y/4.))*.5,p.y/2.);vec2 f=fract(q);
    vec3 t=vec3(.27,.27,.12)*(.8+.2*vn(vec2(p.x*24.,p.y*3.))+.15*h21(floor(q)));float heri=step(f.y,.09);t=mix(t,vec3(.1,.045,.09),heri);t*=1.-.4*step(f.x,.008);
    c=mix(c,t,room);}
  // 初夏は余白の金を広く
  c=mix(c,vec3(.96,.8,.42)*(.92+.14*vn(p*5.)),band(x,44.,60.)*.35);
  // 夏の風。空へ薄く群青が差し、墨の雲がたらし込まれる
  float wd=band(x,66.,96.);c=mix(c,vec3(.36,.62,.66),wd*smoothstep(.38,.55,n)*.9);c=mix(c,vec3(.83,.9,.88),wd*smoothstep(.06,.0,abs(fract(n*6.+p.x*.02-uT*.05)-.5)-.02)*.45);
  float th=band(x,96.,130.);if(th>0.){c*=1.-.6*th;vec3 s=mix(vec3(.045,.055,.13),vec3(.006,.006,.018),smoothstep(.45,.66,n));s=mix(s,vec3(.07,.09,.2),smoothstep(.45,.7,m));s=mix(s,vec3(.55,.44,.2),smoothstep(.05,.0,abs(n-.45))*.6);
    c=mix(c,s,th*smoothstep(.3,.42,fbm(p*.13+2.)+.1*m));}
  // 秋の夜
  float au=band(x,131.,146.);c=mix(c,vec3(.07,.1,.22)*(.8+.5*m),au*smoothstep(.46,.56,n));
  // 冬は雪雲と金
  float wi=band(x,146.,170.);c=mix(c,vec3(.8,.85,.93)*(.9+.2*m),wi*smoothstep(.36,.5,n));
  // 朝は明るい金の霞
  float mo=smoothstep(168.,176.,x);c=mix(c,vec3(1.,.86,.56),mo*smoothstep(.35,.6,n));
  // 金の雲形。縁は砂子と切箔でぼかす
  float cl=fbm(p*vec2(.085,.15)+vec2(21.,7.))+.05*vn(p*1.7),in1=smoothstep(.54,.6,cl);
  float nr=smoothstep(.42,.54,cl)*(1.-in1*.8)*smoothstep(8.,16.,x);
  c=mix(c,foil(W,band(x,134.,146.))*1.02,in1*smoothstep(12.,18.,x)*(1.-.75*wi));
  c=sunago(c,p,nr);
  // 雷神の背は金地
  float rg=1.-smoothstep(7.,12.,length((p-vec2(101.,-39.))*vec2(1.,.9))+(fbm(p*.35)-.5)*7.);
  c=mix(c,foil(W,0.)*1.12,rg);c=sunago(c,p,rg*(1.-rg)*3.);
  gl_FragColor=vec4(light(c,W),1.);
}`;

const mats = {};
const floorMat = () => (mats.floor ||= new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FLOOR, side: THREE.DoubleSide }));

// ---- 絵筆 ----
const canvas = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const dot = (g, x, y, rx, ry, col, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
const poly = (g, pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const stroke = (g, col, w, pts) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 4) g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); else if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else g.lineTo(...pts[1]); g.stroke(); };
// 太さが先へ細くなる筆
const brush = (g, col, w0, w1, p0, c, p1, steps = 16) => {
  let prev = p0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, q = [0, 1].map((k) => (1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * c[k] + t * t * p1[k]);
    stroke(g, col, w0 + (w1 - w0) * t, [prev, q]); prev = q;
  }
};
// たらし込み。濡れた上に落とした色がにじみ、縁に溜まる
const tarashi = (g, r, x, y, R, cols, n = 14, clip = true) => {
  g.save(); if (clip) g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * R, q = R * (0.18 + r() * 0.32), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, col = cols[Math.floor(r() * cols.length)];
    const gr = g.createRadialGradient(px, py, 0, px, py, q); gr.addColorStop(0, col + '55'); gr.addColorStop(0.72, col + '33'); gr.addColorStop(0.9, col + 'aa'); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(px, py, q, 0, TAU); g.fill();
  }
  g.restore();
};

const flower = (g, x, y, s, col, core, a = 0) => {
  for (let i = 0; i < 5; i++) { const b = a + i * TAU / 5; dot(g, x + Math.cos(b) * s * 0.62, y + Math.sin(b) * s * 0.62, s * 0.55, s * 0.55, col); }
  dot(g, x, y, s * 0.22, s * 0.22, core); for (let i = 0; i < 7; i++) { const b = i * TAU / 7; stroke(g, core, s * 0.07, [[x, y], [x + Math.cos(b) * s * 0.55, y + Math.sin(b) * s * 0.55]]); dot(g, x + Math.cos(b) * s * 0.6, y + Math.sin(b) * s * 0.6, s * 0.08, s * 0.08, core); }
};
// 梅の古木。ごつごつ折れる幹と、まっすぐ伸びる若枝
const plum = (g, r, x, y, len, a, w, col, depth = 0) => {
  const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len, c = [(x + x1) / 2 + (r() - 0.5) * len * 0.6, (y + y1) / 2 + (r() - 0.5) * len * 0.5];
  brush(g, '#2a1a14', w, w * 0.6, [x, y], c, [x1, y1], 12);
  for (let i = 0; i < 6; i++) { const t = r(); dot(g, x + (x1 - x) * t + (r() - 0.5) * w, y + (y1 - y) * t + (r() - 0.5) * w, w * 0.2 * r(), w * 0.14 * r(), r() < 0.5 ? '#5d8a5a' : '#12100e'); }
  if (depth < 3) {
    for (let i = 0; i < 2; i++) plum(g, r, x1, y1, len * (0.62 + r() * 0.2), a + (i ? -1 : 1) * (0.45 + r() * 0.7), w * 0.55, col, depth + 1);
    if (depth) brush(g, '#3a2418', w * 0.22, 2, [x1, y1], [x1 + (r() - 0.5) * len * 0.3, y1 - len * 0.5], [x1 + (r() - 0.5) * len * 0.4, y1 - len * (0.9 + r() * 0.5)]);
  }
  if (depth >= 1) for (let i = 0; i < 5; i++) { const t = r(); flower(g, x + (x1 - x) * t + (r() - 0.5) * len * 0.5, y + (y1 - y) * t + (r() - 0.7) * len * 0.5, w * 0.34 + 7 + r() * 6, col, col === '#f6efe2' ? '#c99a2a' : '#f3d27a', r() * 3); }
};
// かきつばた。剣のような葉の束と、群青の花
const iris = (g, r, x, y, s, n = 3) => {
  for (let i = 0; i < 14 * n / 3; i++) {
    const bx = x + (r() - 0.5) * s * 1.1, h = s * (0.75 + r() * 0.75), lean = (r() - 0.5) * s * 0.55, col = ['#1f6b4a', '#2f8a5c', '#155240', '#3f9a62'][Math.floor(r() * 4)], w = s * 0.075;
    g.fillStyle = col; g.beginPath(); g.moveTo(bx - w, y); g.quadraticCurveTo(bx - w + lean * 0.2, y - h * 0.6, bx + lean, y - h); g.quadraticCurveTo(bx + w + lean * 0.35, y - h * 0.55, bx + w, y); g.fill();
    if (i % 3 === 0) stroke(g, '#c9b463', s * 0.008, [[bx, y], [bx + lean * 0.2, y - h * 0.55], [bx + lean * 0.9, y - h * 0.94]]);
  }
  for (let i = 0; i < n; i++) {
    const fx = x + (i - (n - 1) / 2) * s * 0.45 + (r() - 0.5) * s * 0.3, fy = y - s * (0.95 + r() * 0.55), q = s * 0.2, dark = r() < 0.35;
    const main = dark ? '#1b2168' : '#2b3fa8', hi = dark ? '#35419a' : '#4c68d4';
    stroke(g, '#2f7a50', s * 0.04, [[fx, y - s * 0.5], [fx, fy]]);
    for (const [a, l, wd] of [[-2.2, 1.1, 0.34], [-0.95, 1.1, 0.34], [-1.57, 1.25, 0.3], [2.55, 1.35, 0.52], [0.6, 1.35, 0.52], [1.6, 1.1, 0.46]]) {
      const cx = fx + Math.cos(a) * q * l * 0.7, cy = fy + Math.sin(a) * q * l * 0.7; dot(g, cx, cy, q * l * 0.7, q * wd, a < 0 ? hi : main, a);
    }
    for (const a of [2.55, 0.6]) stroke(g, '#f1dc8a', s * 0.018, [[fx, fy], [fx + Math.cos(a) * q, fy + Math.sin(a) * q]]);
  }
};
// 黒と銀の渦の流れ
const river = (g, r, pts, width) => {
  const P = [];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 20; k++) { const t = k / 20; P.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * t]); }
  for (const [x, y, w] of P) dot(g, x, y, width * w + 14, width * w + 14, '#8a6a22');
  for (const [x, y, w] of P) dot(g, x, y, width * w, width * w, '#10131f');
  g.save(); g.globalCompositeOperation = 'source-atop';
  P.forEach(([x, y, w], i) => {
    if (i % 5) return;
    const R = width * w, cx = x + (r() - 0.5) * R * 1.2, cy = y + (r() - 0.5) * R * 1.2, dir = r() < 0.5 ? 1 : -1, turns = 2 + r() * 2, size = R * (0.3 + r() * 0.4);
    for (let n = 0; n < 3; n++) {
      g.strokeStyle = n ? '#8f9bb8' : '#d8dcec'; g.lineWidth = n ? 3 : 6; g.beginPath();
      for (let a = 0; a < turns * TAU; a += 0.25) { const q = size * (a / (turns * TAU)) + n * 11; const px = cx + Math.cos(a * dir) * q * 1.35, py = cy + Math.sin(a * dir) * q * 0.85; a ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
    }
    for (let n = 0; n < 3; n++) stroke(g, '#5c688c', 3, [[x - R, y - R * 0.6 + n * R * 0.55], [x, y - R * 0.9 + n * R * 0.55], [x + R, y - R * 0.5 + n * R * 0.55]]);
  });
  g.restore();
};
const susuki = (g, r, x, y, s) => {
  for (let i = 0; i < 16; i++) brush(g, ['#c8cfd8', '#8fa58a', '#b59a4a'][i % 3], s * 0.022, 1, [x + (r() - 0.5) * s * 0.3, y], [x + (r() - 0.5) * s * 0.7, y - s * 0.9], [x + (r() - 0.5) * s * 1.9, y - s * (0.45 + r() * 0.65)]);
  for (let i = 0; i < 6; i++) {
    const ex = x + (r() - 0.5) * s * 1.2, ey = y - s * (1 + r() * 0.45), d = r() < 0.5 ? -1 : 1; stroke(g, '#b9a86a', s * 0.012, [[x, y], [(x + ex) / 2, ey], [ex, ey]]);
    for (let k = 0; k < 14; k++) stroke(g, '#e9eef4', s * 0.012, [[ex, ey], [ex + d * s * 0.12, ey + k * s * 0.008], [ex + d * s * (0.1 + r() * 0.16), ey + s * (0.04 + r() * 0.2)]]);
  }
};
const kikyo = (g, x, y, s) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; poly(g, [[x, y], [x + Math.cos(a - 0.5) * s * 0.7, y + Math.sin(a - 0.5) * s * 0.7], [x + Math.cos(a) * s, y + Math.sin(a) * s], [x + Math.cos(a + 0.5) * s * 0.7, y + Math.sin(a + 0.5) * s * 0.7]], '#3a4cb0'); } dot(g, x, y, s * 0.2, s * 0.2, '#e8e2c0'); };
// 松の葉の扇。冬は雪をのせる
const fan = (g, r, x, y, w, h, snow) => {
  g.fillStyle = '#124a38'; g.beginPath(); g.ellipse(x, y, w, h, 0, Math.PI, TAU); g.quadraticCurveTo(x, y + h * 0.3, x - w, y); g.fill();
  for (let i = 0; i < 70; i++) { const a = Math.PI + r() * Math.PI, q = 0.35 + r() * 0.65, px = x + Math.cos(a) * w * q, py = y + Math.sin(a) * h * q; for (let k = -2; k <= 2; k++) stroke(g, k % 2 ? '#2f7a56' : '#0b2a22', 2.5, [[px, py], [px + k * w * 0.035, py - h * 0.16]]); }
  if (snow) { for (let i = 0; i < 9; i++) { const t = i / 8, px = x - w * 0.85 + w * 1.7 * t; dot(g, px, y - h * (0.55 + 0.45 * Math.sin(t * Math.PI)), w * 0.2, h * 0.24, '#eef2fa'); } }
};

// ---- 地面に貼る紙 ----
// 中心(cx,cz)、画面向きに一辺 span の正方形。draw には「道の点から画面で右 du・下 dw」を px にする at を渡す
function sheetOf(cx, cz, span, seed, draw) {
  const N = 2048, k = N / span, r = rng(seed);
  const at = (x, z, du = 0, dw = 0) => [N / 2 + ((x - z - cx + cz) * 0.7071 + du) * k, N / 2 + ((x + z - cx - cz) * 0.7071 + dw) * k];
  // 絵は画面で見た形に描き、奥行きの縮みは縦に伸ばして打ち消す
  const up = (g, p, f) => { g.save(); g.translate(...p); g.scale(1, 1.6); f(); g.restore(); };
  const map = canvas(N, N, (g) => draw(g, r, at, up, k));
  const n = 24, pos = [], uv = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * span, w = (j / n - 0.5) * span, x = cx + (u + w) * 0.7071, z = cz + (w - u) * 0.7071;
    pos.push(x, gy(x) + 0.04 + (seed % 7) * 0.004, z); uv.push(i / n, 1 - j / n);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals();
  const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.85, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.28 }));
  m.receiveShadow = true; m.renderOrder = 1; return m;
}

// 画面に向いて立つ切り抜き。w×h m、足元が原点
function cutout(w, h, px, draw, o = {}) {
  const map = canvas(px, Math.round(px * h / w), draw);
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, o.center ? 0 : h / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: o.glow ?? 0.34 }));
  m.rotation.y = Math.PI / 4; return m;
}
const group = (...o) => { const g = new THREE.Group(); g.add(...o); return g; };

// ---- 風神と雷神 ----
const INK = '#17100c';
// 点を通る曲線。closed なら輪
const spline = (P, closed, n = 10) => {
  const at = (i) => P[closed ? (i + P.length) % P.length : clamp(i, 0, P.length - 1)], out = [];
  for (let i = 0; i < (closed ? P.length : P.length - 1); i++) for (let k = 0; k < n; k++) {
    const t = k / n, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  out.push(closed ? out[0] : P[P.length - 1]); return out;
};
// 太さの変わる墨の線。開いた線は両端が細い
const ink = (g, P, w, closed = false, col = INK) => {
  const Q = spline(P, closed);
  for (let i = 1; i < Q.length; i++) {
    const t = i / Q.length, k = closed ? 0.62 + 0.6 * Math.abs(Math.sin(t * 23 + Q[0][0])) * (0.6 + 0.8 * Math.max(0, Math.sin(t * TAU))) : 0.2 + Math.sin(Math.PI * t) ** 0.6 * 1.05;
    stroke(g, col, Math.max(1.5, w * k), [Q[i - 1], Q[i]]);
  }
};
const shape = (g, P, fill, w = 11) => {
  const Q = spline(P, true); poly(g, Q, fill); if (w) ink(g, P, w, true);
};
// 形の内側だけに濃淡
const shadeIn = (g, r, P, x, y, R, cols, n) => { g.save(); g.beginPath(); spline(P, true).forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.clip(); for (let i = 0; i < n * 2; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, q = R * (0.2 + r() * 0.3), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, gr = g.createRadialGradient(px, py, 0, px, py, q); gr.addColorStop(0, cols[0] + '30'); gr.addColorStop(1, cols[0] + '00'); g.fillStyle = gr; g.fillRect(px - q, py - q, q * 2, q * 2); } g.restore(); };
// 骨の点と太さから、ふくらみのある手足を作る
const limb = (g, r, J, W, skin, dark) => {
  const L = [], R = [];
  J.forEach(([x, y], i) => { const a = J[Math.max(0, i - 1)], b = J[Math.min(J.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, q = W[i] / 2; L.push([x - dy / d * q, y + dx / d * q]); R.push([x + dy / d * q, y - dx / d * q]); });
  const P = [...L, ...R.reverse()]; shape(g, P, skin, 12);
  const m = J[Math.floor(J.length / 2)]; shadeIn(g, r, P, m[0] + 14, m[1] + 18, W[1] * 1.1, [dark], 8);
  for (const i of [1, J.length - 2]) { const [x, y] = J[i], q = W[i] * 0.3; ink(g, [[x - q, y - q * 0.3], [x, y + q * 0.45], [x + q, y - q * 0.1]], 6); }
};
const paw = (g, x, y, s, a, skin, claw) => {
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const b = a + k * 0.42, tip = [x + Math.cos(b) * s * 1.75, y + Math.sin(b) * s * 1.75];
    brush(g, INK, s * 0.66, s * 0.3, [x, y], [x + Math.cos(b) * s * 1.1, y + Math.sin(b) * s * 1.1], tip);
    brush(g, skin, s * 0.46, s * 0.16, [x, y], [x + Math.cos(b) * s * 1.1, y + Math.sin(b) * s * 1.1], tip);
    brush(g, claw, s * 0.24, 1, tip, [x + Math.cos(b) * s * 2.05, y + Math.sin(b) * s * 2.05], [x + Math.cos(b + 0.14) * s * 2.3, y + Math.sin(b + 0.14) * s * 2.3]);
  }
  shape(g, [[x - s * 0.8, y - s * 0.5], [x + s * 0.3, y - s * 0.85], [x + s * 0.85, y + s * 0.2], [x, y + s * 0.85], [x - s * 0.85, y + s * 0.3]], skin, 9);
};
// 天衣。ひねれて幅が変わる帯。裏は白
const robe = (g, P, w, front, back) => {
  const Q = spline(P, false, 24), L = [], R = [], tw = [];
  Q.forEach(([x, y], i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, t = i / (Q.length - 1); const c = Math.sin(t * 9 + 1), q = w * (0.16 + 0.84 * Math.abs(c)) * (1 - t * 0.55); tw.push(c > 0); L.push([x - dy / d * q / 2, y + dx / d * q / 2]); R.push([x + dy / d * q / 2, y - dx / d * q / 2]); });
  for (let i = 1; i < Q.length; i++) poly(g, [L[i - 1], L[i], R[i], R[i - 1]], tw[i] ? front : back);
  for (const E of [L, R]) for (let i = 1; i < E.length; i++) stroke(g, INK, 3 + 7 * Math.abs(Math.sin(i * 0.11 + E[0][0])), [E[i - 1], E[i]]);
  for (let i = 2; i < Q.length; i++) if (tw[i]) stroke(g, '#e8c45a', 3, [Q[i - 1], Q[i]]);
};
const locks = (g, r, x, y, R, from, span, len, col, fine, sway) => {
  for (let i = 0; i < 26; i++) {
    const a = from + (i / 25) * span + (r() - 0.5) * 0.12, q = R * len * (0.7 + r() * 0.6), p = [x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8], m = [x + Math.cos(a) * q * 0.85 + sway * 0.5, y + Math.sin(a) * q * 0.85], e = [x + Math.cos(a + 0.28) * q + sway, y + Math.sin(a + 0.28) * q];
    brush(g, INK, R * 0.2, 1, p, m, e); brush(g, col, R * 0.14, 1, p, m, e); if (i % 2) brush(g, fine, R * 0.03, 1, p, [m[0] + 6, m[1] + 6], e);
  }
};
const horn = (g, x, y, dx, dy) => { shape(g, [[x - 24, y + 8], [x + dx * 0.25 - 12, y + dy * 0.55], [x + dx, y + dy], [x + dx * 0.35 + 14, y + dy * 0.45], [x + 26, y + 6]], '#dcae3e', 9); for (let i = 1; i < 4; i++) ink(g, [[x - 18 + dx * i * 0.2, y + dy * i * 0.21], [x + 18 + dx * i * 0.2, y + dy * i * 0.19]], 5); };
// 鬼神の顔。張り出した眉、金の目、牙
const face = (g, r, x, y, R, o) => {
  const pt = (a, b) => [x + a * R, y + b * R], pts = (l) => l.map(([a, b]) => pt(a, b));
  for (const k of [-1, 1]) { const E = pts([[k * 0.85, -0.2], [k * 1.42, -0.55], [k * 1.22, -0.05], [k * 1.3, 0.25], [k * 0.9, 0.25]]); shape(g, E, o.skin, 10); ink(g, pts([[k * 1.0, -0.12], [k * 1.2, -0.3], [k * 1.12, 0.1]]), R * 0.05); }
  const head = pts([[-0.5, -0.98], [0, -0.84], [0.5, -0.98], [0.92, -0.62], [0.86, -0.18], [1.08, 0.24], [0.9, 0.7], [0.42, 1.06], [0, 1.14], [-0.42, 1.06], [-0.9, 0.7], [-1.08, 0.24], [-0.86, -0.18], [-0.92, -0.62]]);
  shape(g, head, o.skin, 15); shadeIn(g, r, head, x + R * 0.1, y + R * 0.2, R * 1.15, [o.dark], 14);
  for (const k of [-1, 1]) {
    // 目のくぼみと目
    shape(g, pts([[k * 0.12, -0.28], [k * 0.45, -0.52], [k * 0.86, -0.46], [k * 0.78, -0.08], [k * 0.42, 0.02]]), o.dark, 0);
    if (o.oops) ink(g, pts([[k * 0.7, -0.36], [k * 0.26, -0.22], [k * 0.66, -0.08]]), R * 0.1);
    else {
      shape(g, pts([[k * 0.17, -0.19], [k * 0.34, -0.4], [k * 0.66, -0.42], [k * 0.76, -0.24], [k * 0.56, -0.05], [k * 0.3, -0.05]]), '#f6d568', R * 0.07);
      dot(g, ...pt(k * 0.42, -0.22), R * 0.105, R * 0.115, INK); dot(g, ...pt(k * 0.45, -0.27), R * 0.033, R * 0.033, '#fffbe8');
      ink(g, pts([[k * 0.1, -0.18], [k * 0.36, -0.45], [k * 0.7, -0.47], [k * 0.93, -0.36]]), R * 0.11);
    }
    // 炎のように逆立つ眉
    for (let i = 0; i < 7; i++) { const a = pt(k * (0.14 + i * 0.1), -0.43 - i * 0.022), m = pt(k * (0.3 + i * 0.13), -0.8 - i * 0.03), e = pt(k * (0.62 + i * 0.13), -0.66 - i * 0.06); brush(g, INK, R * 0.14, 1, a, m, e); brush(g, o.brow, R * 0.08, 1, a, m, e); }
    ink(g, pts([[k * 0.08, -0.64], [k * 0.2, -0.46], [k * 0.14, -0.3]]), R * 0.05);
    ink(g, pts([[k * 0.3, 0.06], [k * 0.62, 0.16], [k * 0.82, 0.04]]), R * 0.045);
    ink(g, pts([[k * 0.42, 0.22], [k * 0.72, 0.36], [k * 0.86, 0.62]]), R * 0.06);
  }
  ink(g, pts([[-0.3, -0.73], [0, -0.66], [0.3, -0.73]]), R * 0.05);
  // 大きな鼻
  shape(g, pts([[-0.1, -0.3], [0.1, -0.3], [0.16, 0.04], [0.34, 0.14], [0.28, 0.3], [0, 0.34], [-0.28, 0.3], [-0.34, 0.14], [-0.16, 0.04]]), o.nose, R * 0.06);
  for (const k of [-1, 1]) dot(g, ...pt(k * 0.17, 0.23), R * 0.07, R * 0.045, INK, k * 0.3);
  if (o.oops) { shape(g, pts([[-0.22, 0.52], [0, 0.44], [0.22, 0.52], [0.18, 0.84], [0, 0.92], [-0.18, 0.84]]), '#6a1610', R * 0.08); dot(g, ...pt(1.02, -0.5), R * 0.1, R * 0.17, '#bfe4f2'); }
  else {
    const mouth = pts([[-0.72, 0.36], [-0.34, 0.45], [0, 0.4], [0.34, 0.45], [0.72, 0.36], [0.5, 0.76], [0, 0.9], [-0.5, 0.76]]);
    shape(g, mouth, '#86180f', R * 0.09);
    dot(g, ...pt(0, 0.76), R * 0.27, R * 0.1, '#c4453a');
    for (let i = -4; i <= 4; i++) { const u = i * 0.13; shape(g, pts([[u - 0.065, 0.44], [u + 0.065, 0.44], [u + 0.045, 0.54], [u - 0.045, 0.54]]), '#fbf6e6', 4); if (Math.abs(i) < 4) shape(g, pts([[u - 0.055, 0.82 - Math.abs(i) * 0.035], [u, 0.73 - Math.abs(i) * 0.03], [u + 0.055, 0.82 - Math.abs(i) * 0.035]]), '#fbf6e6', 3); }
    for (const k of [-1, 1]) { shape(g, pts([[k * 0.56, 0.42], [k * 0.4, 0.46], [k * 0.45, 0.72]]), '#fffaf0', 6); shape(g, pts([[k * 0.54, 0.73], [k * 0.38, 0.8], [k * 0.52, 0.47]]), '#fffaf0', 6); }
  }
  // あごひげ
  for (let i = -6; i <= 6; i++) { const a = pt(i * 0.11, 1.08 - i * i * 0.006), m = pt(i * 0.17 + 0.05, 1.34), e = pt(i * 0.2 + (i % 2) * 0.1, 1.44 - Math.abs(i) * 0.02); brush(g, INK, R * 0.11, 1, a, m, e); brush(g, o.brow, R * 0.065, 1, a, m, e); }
};
const torso = (g, r, x, y, skin, dark) => {
  const P = [[x - 165, y - 120], [x - 70, y - 165], [x + 70, y - 165], [x + 165, y - 120], [x + 140, y - 10], [x + 104, y + 70], [x + 112, y + 130], [x, y + 150], [x - 112, y + 130], [x - 104, y + 70], [x - 140, y - 10]];
  shape(g, P, skin, 14); shadeIn(g, r, P, x + 40, y + 20, 180, [dark], 14);
  for (const k of [-1, 1]) { ink(g, [[x + k * 6, y - 84], [x + k * 50, y - 46], [x + k * 108, y - 56], [x + k * 138, y - 100]], 13); ink(g, [[x + k * 120, y - 20], [x + k * 82, y + 22], [x + k * 78, y + 64]], 8); for (let i = 0; i < 2; i++) ink(g, [[x + k * 8, y + 2 + i * 38], [x + k * 38, y - 8 + i * 38], [x + k * 64, y + 10 + i * 36]], 7); }
  ink(g, [[x, y - 90], [x - 4, y], [x + 2, y + 84]], 9);
};
const loincloth = (g, x, y, col, line) => {
  const P = [[x - 140, y - 10], [x, y + 14], [x + 140, y - 10], [x + 190, y + 130], [x + 92, y + 96], [x + 30, y + 185], [x - 44, y + 104], [x - 130, y + 160], [x - 180, y + 110]];
  shape(g, P, col, 12); for (let i = -4; i <= 4; i++) ink(g, [[x + i * 30, y + 16], [x + i * 36 + 8, y + 70], [x + i * 40, y + 116]], 8, false, line);
  shape(g, [[x - 146, y - 26], [x, y - 2], [x + 146, y - 26], [x + 142, y + 10], [x, y + 34], [x - 142, y + 10]], '#f4efe2', 9);
};
const bag = (g, r, pts) => { brush(g, INK, 176, 46, pts[0], pts[1], pts[2], 40); brush(g, '#f6f1e2', 154, 30, pts[0], pts[1], pts[2], 40); tarashi(g, r, pts[1][0], pts[1][1], 220, ['#8a93a0', '#b9a57a'], 24); for (let i = 1; i < 6; i++) { const t = i / 6, q = [0, 1].map((k) => (1 - t) ** 2 * pts[0][k] + 2 * (1 - t) * t * pts[1][k] + t * t * pts[2][k]); ink(g, [[q[0] - 30, q[1] - 58 + i * 5], [q[0] + 8, q[1]], [q[0] - 12, q[1] + 58 - i * 5]], 8); } };

const fujin = (g) => {
  const r = rng(71), skin = '#2f8f72', dark = '#0f4a40';
  bag(g, r, [[800, 520], [1030, -30], [150, 170]]);
  robe(g, [[330, 470], [40, 360], [250, 700], [30, 850]], 96, '#b83422', '#f4efe2');
  robe(g, [[650, 470], [950, 520], [680, 850], [1000, 900]], 96, '#b83422', '#f4efe2');
  limb(g, r, [[430, 690], [300, 700], [230, 770], [215, 860], [190, 900]], [140, 138, 92, 82, 50], skin, dark);
  limb(g, r, [[585, 690], [720, 660], [800, 700], [780, 810], [760, 870]], [146, 140, 96, 84, 52], skin, dark);
  paw(g, 182, 910, 40, 2.4, skin, '#f1e2a0'); paw(g, 765, 882, 40, 1.0, skin, '#f1e2a0');
  torso(g, r, 505, 565, skin, dark);
  loincloth(g, 505, 700, '#8a2a18', '#e0b04a');
  limb(g, r, [[380, 470], [270, 530], [190, 505], [200, 400], [235, 330]], [128, 120, 80, 92, 50], skin, dark);
  limb(g, r, [[630, 470], [740, 510], [830, 500], [790, 450], [745, 485]], [128, 118, 80, 88, 56], skin, dark);
  for (const [x, y] of [[222, 432], [805, 478]]) { ink(g, [[x - 36, y - 8], [x, y + 6], [x + 34, y - 4]], 24); ink(g, [[x - 36, y - 8], [x, y + 6], [x + 34, y - 4]], 12, false, '#e0b04a'); }
  paw(g, 240, 310, 42, -1.4, skin, '#f1e2a0'); paw(g, 745, 488, 40, 3.3, skin, '#f1e2a0');
  locks(g, r, 490, 300, 150, Math.PI * 0.8, Math.PI * 1.35, 1.75, '#f4f0e4', '#9aa4b0', 90);
  face(g, r, 485, 320, 158, { skin: '#38a082', dark, nose: '#4cb295', brow: '#f4f0e4' });
  horn(g, 420, 185, -40, -95); horn(g, 550, 185, 50, -90);
  for (let i = 0; i < 5; i++) ink(g, [[470 - i * 16, 462 + i * 20], [420 - i * 40, 510 + i * 34], [300 - i * 50, 500 + i * 48]], 16 - i * 2, false, '#fbf9f2');
};
const taiko = (g, x, y, R) => {
  dot(g, x, y, R + 9, R + 9, '#20140c'); dot(g, x, y, R, R, '#9c2a1a'); dot(g, x, y, R * 0.74, R * 0.74, '#efe2bf');
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; g.fillStyle = '#20140c'; g.beginPath(); g.arc(x, y, R * 0.5, a, a + 1.7); g.arc(x + Math.cos(a) * R * 0.28, y + Math.sin(a) * R * 0.28, R * 0.2, a + 1.9, a, true); g.fill(); dot(g, x + Math.cos(a) * R * 0.32, y + Math.sin(a) * R * 0.32, R * 0.17, R * 0.17, '#20140c'); }
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; dot(g, x + Math.cos(a) * R * 0.87, y + Math.sin(a) * R * 0.87, 6, 6, '#e8c45a'); }
};
const raijin = (g, W, H, oops) => {
  const r = rng(33), skin = '#f6f1e4', dark = '#b29a78';
  // 連鼓の輪
  for (const [w, c] of [[30, INK], [14, '#c99a2a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(512, 400, 350, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); }
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.84 + i * 0.22); taiko(g, 512 + Math.cos(a) * 350, 400 + Math.sin(a) * 350, 72); }
  robe(g, [[390, 450], [60, 200], [210, 820], [20, 800]], 104, '#1f7d68', '#8cc0ac');
  robe(g, [[640, 450], [1010, 270], [770, 760], [1000, 880]], 104, '#1f7d68', '#8cc0ac');
  limb(g, r, [[450, 700], [330, 670], [270, 720], [300, 830], [300, 890]], [146, 140, 96, 84, 52], skin, dark);
  limb(g, r, [[585, 700], [700, 700], [790, 760], [740, 860], [710, 925]], [146, 140, 96, 84, 52], skin, dark);
  paw(g, 298, 900, 40, 2.1, skin, '#d9b14a'); paw(g, 712, 935, 40, 1.2, skin, '#d9b14a');
  torso(g, r, 515, 570, skin, dark);
  loincloth(g, 515, 700, '#14604e', '#f4efe2');
  const hand = oops ? [610, 215] : [800, 300];
  limb(g, r, [[385, 480], [300, 540], [190, 510], [205, 400], [230, 330]], [128, 122, 82, 92, 54], skin, dark);
  limb(g, r, oops ? [[645, 480], [740, 460], [790, 330], [700, 250], hand] : [[645, 480], [730, 540], [840, 510], [830, 400], hand], [128, 122, 82, 92, 54], skin, dark);
  const stick = (a, b) => { stroke(g, INK, 40, [a, b]); stroke(g, '#d9a85a', 24, [a, b]); dot(g, b[0], b[1], 32, 32, INK); dot(g, b[0], b[1], 25, 25, '#d9a85a'); };
  stick([232, 325], [165, 180]); if (!oops) stick([800, 300], [872, 165]);
  paw(g, 232, 318, 40, -2.6, skin, '#d9b14a'); paw(g, hand[0], hand[1], 40, -0.6, skin, '#d9b14a');
  locks(g, r, 515, 300, 148, Math.PI * 0.82, Math.PI * 1.36, 1.6, '#3a1c12', '#c98a3a', 0);
  face(g, r, 515, 330, 156, { skin, dark, nose: '#fbf8ef', brow: '#3a1c12', oops });
  horn(g, 450, 192, -46, -92); horn(g, 580, 192, 46, -92);
};
// ---- 道具 ----
const cloud = (col, rim, seed) => (g, W, H) => {
  const r = rng(seed), P = [];
  for (let i = 0; i < 9; i++) P.push([W * (0.14 + i * 0.09), H * (0.62 - 0.22 * Math.sin((i / 8) * Math.PI) * (0.7 + r() * 0.6)), H * (0.2 + r() * 0.14)]);
  for (const [x, y, q] of P) dot(g, x, y, q + 9, q + 9, rim);
  for (const [x, y, q] of P) dot(g, x, y, q, q, col);
  for (let i = 0; i < 6; i++) tarashi(g, r, W * (0.15 + r() * 0.7), H * (0.45 + r() * 0.35), H * 0.34, ['#3a4560', '#6a7890', '#1c2236'], 8);
  for (let i = 0; i < 5; i++) { const x = W * (0.2 + i * 0.14), y = H * (0.55 + r() * 0.1); g.strokeStyle = rim; g.lineWidth = 7; g.beginPath(); for (let a = 0; a < 11; a += 0.3) { const q = a * H * 0.012; a ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x, y); } g.stroke(); }
};
const rabbit = (g) => {
  const w = '#f4f2ee'; g.strokeStyle = '#4a506a';
  poly(g, [[260, 420], [420, 420], [400, 500], [280, 500]], '#7a4a28'); dot(g, 340, 420, 82, 18, '#a8703c'); dot(g, 340, 412, 52, 22, '#fdfbf6');
  dot(g, 170, 360, 90, 110, w); dot(g, 176, 462, 66, 28, w); dot(g, 90, 420, 30, 30, w);
  dot(g, 190, 215, 64, 60, w); dot(g, 150, 100, 20, 80, w, -0.3); dot(g, 205, 90, 20, 82, w, 0.1); dot(g, 150, 105, 9, 55, '#e8a0a0', -0.3); dot(g, 205, 96, 9, 56, '#e8a0a0', 0.1);
  dot(g, 215, 208, 9, 10, '#b81c14'); dot(g, 250, 230, 7, 5, '#d87870');
  stroke(g, '#c59a5a', 24, [[245, 320], [350, 250]]); stroke(g, '#c59a5a', 46, [[330, 230], [392, 300]]); dot(g, 245, 320, 30, 26, w);
};
const puppy = (col) => (g) => {
  const line = '#3a2a20';
  dot(g, 128, 180, 82, 62, line); dot(g, 128, 180, 76, 56, col);
  for (const x of [78, 112, 150, 182]) { dot(g, x, 230, 20, 22, line); dot(g, x, 230, 15, 18, col); }
  dot(g, 120, 100, 70, 64, line); dot(g, 120, 100, 64, 58, col);
  dot(g, 66, 62, 26, 34, '#6a4028', 0.6); dot(g, 176, 62, 26, 34, '#6a4028', -0.6);
  for (const x of [98, 144]) dot(g, x, 96, 7, 9, '#14100c');
  dot(g, 121, 120, 13, 9, '#14100c'); stroke(g, line, 4, [[104, 134], [121, 146], [138, 134]]); dot(g, 121, 147, 8, 9, '#d85a5a');
};
const flame = (g, W, H) => { const gr = g.createRadialGradient(W / 2, H * 0.66, 2, W / 2, H * 0.6, W * 0.45); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.45, '#ffb83a'); gr.addColorStop(1, '#ff5a0000'); g.fillStyle = gr; g.beginPath(); g.moveTo(W / 2, H * 0.04); g.bezierCurveTo(W * 0.95, H * 0.55, W * 0.85, H * 0.95, W / 2, H * 0.95); g.bezierCurveTo(W * 0.15, H * 0.95, W * 0.05, H * 0.55, W / 2, H * 0.04); g.fill(); };
const glowTex = () => (mats.glow ||= canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffffff'); q.addColorStop(0.35, '#ffffff66'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
const glow = (color, size, k = 0.6) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.quaternion.setFromEuler(new THREE.Euler(-0.606, Math.PI / 4, 0, 'YXZ')); m.userData.fx = true; return m;
};
const lacquer = () => (mats.lac ||= phys({ color: '#14100e', roughness: 0.18, clearcoat: 1 }));
const goldM = () => (mats.gold ||= phys({ color: '#e0b04a', metalness: 0.85, roughness: 0.3, emissive: '#3a2606' }));
const candleStand = () => {
  const g = new THREE.Group(), add = (geo, m, y) => { const o = shade(new THREE.Mesh(geo, m)); o.position.y = y; g.add(o); };
  add(new THREE.CylinderGeometry(0.34, 0.44, 0.1, 16), lacquer(), 0.05); add(new THREE.CylinderGeometry(0.05, 0.08, 1.3, 8), lacquer(), 0.7); add(new THREE.CylinderGeometry(0.22, 0.08, 0.08, 16), goldM(), 1.36);
  add(new THREE.CylinderGeometry(0.075, 0.095, 0.5, 10), phys({ color: '#f1e6cc', roughness: 0.6, emissive: '#5a3a10' }), 1.65);
  const f = cutout(0.34, 0.62, 128, flame, { glow: 2.2 }); f.position.y = 1.9; const h = glow('#ffa040', 3, 0.5); h.position.y = 2.15; g.add(f, h);
  g.userData = { f, h }; return g;
};

// ---- 屏風 ----
// 6曲の面をつないで立てる。open 0 でたたんだ形、1 で開いた形
function byobu(n, pw, h, paint, seed) {
  const map = canvas(256 * n, Math.round(256 * h / pw), (g, W, H) => {
    const r = rng(seed);
    g.fillStyle = '#c99a35'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 74) for (let y = 0; y < H; y += 74) { g.fillStyle = ['#d5a942', '#d2a53f', '#d9ae48'][Math.floor(r() * 3)]; g.fillRect(x, y, 74, 74); g.fillStyle = '#f0d27855'; g.fillRect(x, y, 74, 2); g.fillRect(x, y, 2, 74); }
    for (let i = 0; i < W * H / 500; i++) { g.fillStyle = r() < 0.6 ? '#ffe9a066' : '#8a3c1844'; g.fillRect(r() * W, r() * H, 1 + r() * 7, 1 + r() * 2); }
    const sheen = g.createLinearGradient(0, H, W * 0.7, 0); [[0, '#7a300a55'], [0.45, '#fff2b000'], [0.6, '#fff2b099'], [0.75, '#fff2b000'], [1, '#7a300a33']].forEach(([a, c]) => sheen.addColorStop(a, c)); g.fillStyle = sheen; g.fillRect(0, 0, W, H);
    paint(g, r, W, H);
  });
  const g = new THREE.Group(), panels = [], face = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.15, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.22 }), back = lacquer();
  for (let i = 0; i < n; i++) {
    const geo = new THREE.PlaneGeometry(pw, h); geo.translate(pw / 2, h / 2, 0);
    const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / n);
    const p = new THREE.Group(), f = new THREE.Mesh(geo, face); p.add(f);
    for (const [w, hh, x, y] of [[pw, 0.14, pw / 2, 0.07], [pw, 0.14, pw / 2, h - 0.07], [0.07, h, 0.035, h / 2], [0.07, h, pw - 0.035, h / 2]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.09), back); e.position.set(x, y, 0); e.castShadow = true; p.add(e); }
    g.add(p); panels.push(p);
  }
  g.userData.open = (k) => {
    let x = 0, z = 0;
    panels.forEach((p, i) => { const a = (i % 2 ? -1 : 1) * (1.52 - 1.12 * k); p.position.set(x, 0, z); p.rotation.y = -a; x += Math.cos(a) * pw; z += Math.sin(a) * pw; });
  };
  g.userData.open(1); return g;
}

// ---- 動くもの ----
function mover(m, kit) {
  const { anim } = kit, g = new THREE.Group();
  if (m.type === 'disc') {
    const map = canvas(512, 512, (c) => {
      dot(c, 256, 256, 256, 256, '#10131f');
      for (let arm = 0; arm < 6; arm++) { c.strokeStyle = arm % 2 ? '#8f9bb8' : '#e4e8f6'; c.lineWidth = arm % 2 ? 5 : 11; c.beginPath(); for (let t = 0; t <= 1; t += 0.02) { const a = arm * TAU / 6 + t * 5.2, q = 12 + t * 230; t ? c.lineTo(256 + Math.cos(a) * q, 256 + Math.sin(a) * q) : c.moveTo(256 + Math.cos(a) * q, 256 + Math.sin(a) * q); } c.stroke(); }
      c.strokeStyle = '#d9b14a'; c.lineWidth = 14; c.beginPath(); c.arc(256, 256, 246, 0, TAU); c.stroke();
      // 浮かんで回る梅の花
      for (const [a, q] of [[0.4, 150], [2.5, 190], [4.4, 120]]) flower(c, 256 + Math.cos(a) * q, 256 + Math.sin(a) * q, 24, a > 2 && a < 3 ? '#d23a3a' : '#f6efe2', '#c99a2a', a);
    });
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 64), new THREE.MeshStandardMaterial({ map, roughness: 0.25, metalness: 0.3, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.004; top.receiveShadow = true;
    const side = shade(new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.92, 0.3, 64, 1, true), lacquer())); side.position.y = -0.15;
    g.add(top, side); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; });
  } else if (m.type === 'slider' && m.skin === 'kakitsubata') {
    const p = cutout(1.2, 1.3, 256, (c, W, H) => iris(c, rng(9), W / 2, H - 6, 165, 2), { glow: 0.45 }); g.add(p);
    const base = shade(new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 1.1, 0.12, 16), goldM())); base.position.y = 0.06; g.add(base);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); p.rotation.z = Math.sin(t * 3 + m.px) * 0.07; });
  } else if (m.type === 'slider' && m.skin === 'kaminari') {
    const p = cutout(0.95, 1.9, 192, (c, W, H) => { const pts = [[118, 4], [40, 160], [100, 168], [34, 268], [88, 276], [70, H - 4], [168, 236], [112, 228], [170, 128], [104, 124], [158, 4]]; g2(c, pts); }, { glow: 1.5 });
    const h = glow('#ffd860', 2.6, 0.5); h.position.y = 0.9; g.add(p, h);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); h.material.opacity = 0.35 + 0.3 * Math.abs(Math.sin(t * 17 + m.px)); p.scale.x = Math.sin(t * 21 + m.px) > 0.8 ? -1 : 1; });
  } else if (m.type === 'bump') {
    const snow = phys({ color: '#f4f7ff', roughness: 0.8, emissive: '#20283a' }), ink = lacquer();
    const a = shade(new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), snow)); a.position.y = 0.34; const b = shade(new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), snow)); b.position.y = 0.88; g.add(a, b);
    for (const s of [-0.09, 0.09]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), ink); e.position.set(0.18 - s * 0.7, 0.93, 0.18 + s * 0.7); g.add(e); }
    const hat = shade(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.2, 16), goldM())); hat.position.y = 1.14; g.add(hat);
    anim.push((t, w) => { const q = w.t - m.hit, k = m.hit && q < 0.6 ? Math.sin(q * 26) * Math.exp(-q * 6) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  } else if (m.type === 'tray') return crane(m, kit);
  else return null;
  return g;
}
const g2 = (c, pts) => { poly(c, pts, '#ffe27a'); c.strokeStyle = '#6a3c08'; c.lineWidth = 7; c.stroke(); c.save(); c.translate(19, 8); c.scale(0.82, 0.9); poly(c, pts, '#fffbe0'); c.restore(); };

// 鶴。背は平らな羽、翼は両わきで羽ばたき、首は進む先へ
const wingTex = () => canvas(1024, 768, (g, W, H) => {
  const white = '#fbfaf6', shaft = '#8d96ac';
  // 羽の1枚。根から先へ細くなり、中に筋
  const quill = (x, y, a, len, w, fill) => {
    const e = [x + Math.cos(a) * len, y + Math.sin(a) * len], n = [-Math.sin(a) * w / 2, Math.cos(a) * w / 2], m = [x + Math.cos(a) * len * 0.7, y + Math.sin(a) * len * 0.7];
    g.fillStyle = fill; g.strokeStyle = '#3a3c4c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + n[0], y + n[1]); g.quadraticCurveTo(m[0] + n[0] * 1.5, m[1] + n[1] * 1.5, ...e); g.quadraticCurveTo(m[0] - n[0] * 1.5, m[1] - n[1] * 1.5, x - n[0], y - n[1]); g.closePath(); g.fill(); g.stroke();
    stroke(g, fill === white ? shaft : '#6a7088', 2.5, [[x, y], e]);
    for (let i = 1; i < 6; i++) { const t = i / 7, p = [x + Math.cos(a) * len * t, y + Math.sin(a) * len * t]; for (const k of [-1, 1]) stroke(g, fill === white ? '#c3c9d8' : '#3a3e52', 1.5, [p, [p[0] + Math.cos(a) * len * 0.14 + k * n[0] * 0.75, p[1] + Math.sin(a) * len * 0.14 + k * n[1] * 0.75]]); }
  };
  // 先の風切は指のように開く
  for (let i = 0; i < 10; i++) quill(620 + i * 6, 110 + i * 30, -0.12 + i * 0.13, 400 - i * 16, 58, white);
  // 黒い風切
  for (let i = 0; i < 16; i++) quill(40 + i * 43, 270 + Math.sin(i) * 6, 1.45 - i * 0.042, 440 - Math.abs(i - 4) * 11, 66, '#14141c');
  for (let i = 0; i < 17; i++) quill(30 + i * 43, 180, 1.4 - i * 0.047, 270, 56, white);
  for (let i = 0; i < 18; i++) quill(10 + i * 41, 110, 1.25 - i * 0.045, 160, 50, white);
  g.fillStyle = white; g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(360, -10, 800, 100); g.quadraticCurveTo(420, 130, 0, 220); g.fill();
  stroke(g, '#3a3c4c', 6, [[0, 90], [360, -10], [800, 100]]);
  for (let i = 0; i < 70; i++) { const x = 20 + (i % 18) * 40 + (i % 3) * 8, y = 70 + Math.floor(i / 18) * 26 - Math.sin(x / 800 * Math.PI) * 30; stroke(g, shaft, 2.5, [[x, y], [x + 26, y + 16], [x + 50, y + 18]]); }
});
function crane(m, kit) {
  const g = new THREE.Group(), white = phys({ color: '#f5f3ee', roughness: 0.6, emissive: '#2a2c36' }), black = lacquer();
  const L = m.hw * 2, D = m.hd * 2;
  const deck = shade(new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, D), white)); deck.position.y = -0.065; g.add(deck);
  const feathers = canvas(256, 256, (c) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { c.strokeStyle = '#a8b0c2'; c.lineWidth = 3; c.beginPath(); c.arc(i * 30 + (j % 2) * 15, j * 38, 26, -1.2, 1.2); c.stroke(); } });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.08, D - 0.08), new THREE.MeshStandardMaterial({ map: feathers, roughness: 0.7 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.002; top.receiveShadow = true; g.add(top);
  const belly = shade(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), white)); belly.scale.set(m.hw * 1.15, 0.55, m.hd * 0.85); belly.position.y = -0.55; g.add(belly);
  const map = wingTex(), wm = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25 });
  const wings = [-1, 1].map((s) => {
    const geo = new THREE.PlaneGeometry(3.6, 5, 4, 10); geo.rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2); geo.translate(0, 0, s * 2.5);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) { const k = Math.abs(pos.getZ(i)) / 5; uv.setXY(i, k, pos.getX(i) / 3.6 + 0.5); pos.setY(i, k * k * 1.1); pos.setX(i, pos.getX(i) - k * k * 0.9); }
    geo.computeVertexNormals();
    const hinge = new THREE.Group(), o = new THREE.Mesh(geo, wm); o.castShadow = true; hinge.add(o); hinge.position.set(0, -0.18, s * m.hd * 0.9); g.add(hinge); return [hinge, s];
  });
  const neck = new THREE.CatmullRomCurve3([[m.hw * 0.8, -0.5, 0], [m.hw + 0.9, -0.55, 0], [m.hw + 1.55, 0, 0], [m.hw + 1.4, 0.85, 0], [m.hw + 1.75, 1.5, 0], [m.hw + 2.5, 1.55, 0]].map((v) => new THREE.Vector3(...v)));
  const nk = new THREE.Group(), pivot = m.hw * 0.9; nk.position.x = pivot; g.add(nk);
  const onNeck = (o) => { o.position.x -= pivot; nk.add(o); };
  // 首は根が太く、白いうなじに黒いのど
  const tube = (rad, mat, dx, dy) => {
    const geo = new THREE.TubeGeometry(neck, 32, rad, 10), p = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= 32; i++) { neck.getPointAt(i / 32, c); const k = 1.5 - 0.85 * smooth(0, 0.7, i / 32); for (let j = 0; j <= 10; j++) { const n = i * 11 + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(k).add(c); p.setXYZ(n, v.x, v.y, v.z); } }
    const o = shade(new THREE.Mesh(geo, mat)); o.position.set(dx, dy, 0); onNeck(o);
  };
  tube(0.19, black, 0, 0); tube(0.15, white, -0.11, 0.07);
  const head = shade(new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), white)); head.scale.set(1.25, 0.9, 0.85); head.position.set(m.hw + 2.65, 1.54, 0); onNeck(head);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), phys({ color: '#d21c1c', emissive: '#500606' })); crown.scale.y = 0.6; crown.position.set(m.hw + 2.62, 1.82, 0); onNeck(crown);
  const beak = shade(new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 8), goldM())); beak.rotation.z = -Math.PI / 2 - 0.12; beak.position.set(m.hw + 3.4, 1.46, 0); onNeck(beak);
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), black); eye.position.set(m.hw + 2.8, 1.6, s * 0.24); onNeck(eye); }
  for (const s of [-1, 1]) {
    const leg = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6), black)); leg.rotation.z = Math.PI / 2 - 0.18; leg.position.set(-m.hw - 0.8, -0.75, s * 0.18); g.add(leg);
    const tail = shade(new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.5, 8), black)); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.3; tail.position.set(-m.hw - 0.6, -0.35, s * 0.4); g.add(tail);
    // 背の低いへり
    const e = shade(new THREE.Mesh(new THREE.BoxGeometry(L, 0.2, 0.09), goldM())); e.position.set(0, 0.1, s * m.hd); g.add(e);
  }
  kit.anim.push((t, w) => {
    g.position.set(m.px, m.py, m.pz);
    const fly = m.s > 0 && m.s < 1, a = Math.sin(t * (fly ? 5 : 1.6)) * (fly ? 0.42 : 0.14) + 0.06;
    for (const [h, s] of wings) h.rotation.x = -s * a;
    nk.rotation.y = -Math.PI / 2 * smooth(0.6, 1, m.s); // 着いたら首を横へ。ゴールの畳に重ねない
  });
  return g;
}

export default {
  ground: -30,
  dust: [0.05, 0.11, '#ffe6a0'],
  thick: 0.3,
  floor: { main: ['#c9a24a', '#c9a24a'], table: ['#c9a24a', '#c9a24a'], snow: ['#e8eefa', '#e8eefa'] },
  trim: null,
  skirt: 0.42,
  mat: floorMat,
  side: () => (mats.side ||= phys({ color: '#1c100a', roughness: 0.25, clearcoat: 1, emissive: '#1a0d04', side: THREE.DoubleSide })),
  rails(rails) {
    const g = new THREE.Group(), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
    const bar = (mat, lift, thick, wide) => {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, rails.length);
      rails.forEach((q, i) => { M.makeBasis(v(q.u).multiplyScalar(q.e[0] * 2 + 0.04), v(q.v).multiplyScalar(thick), v(q.w).multiplyScalar(wide)).setPosition(v(q.c).addScaledVector(v(q.v), q.e[1] * lift)); im.setMatrixAt(i, M); });
      im.castShadow = true; g.add(im);
    };
    bar(goldM(), 0.9, 0.07, 0.13); bar(lacquer(), 0, 0.14, 0.09);
    return g;
  },
  mover,
  check(c, i, kit) {
    const s = candleStand(), x = c.x + 0.22, z = c.z + 0.22; s.scale.setScalar(0.62); s.position.set(x, c.h, z);
    const { f, h } = s.userData;
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; f.visible = h.visible = on; f.scale.y = 1 + Math.sin(t * 13 + i) * 0.1; });
    return s;
  },
  goal(G, kit) {
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const map = canvas(512, 512, (c) => { c.fillStyle = '#e9c35c'; c.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 128) for (let y = 0; y < 512; y += 128) { c.fillStyle = (x + y) % 256 ? '#eecb68' : '#e6c05a'; c.fillRect(x + 3, y + 3, 122, 122); } flower(c, 256, 256, 120, '#fff6dc', '#d23a3a', -0.3); });
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(G.w - 0.3, G.d - 0.3), new THREE.MeshStandardMaterial({ map, roughness: 0.4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.55 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(cx, G.h + 0.02, cz); g.add(pad);
    const h = glow('#ffd880', 6, 0.35); h.position.set(cx, G.h + 0.8, cz); g.add(h);
    kit.anim.push((t) => { h.material.opacity = 0.25 + 0.1 * Math.sin(t * 2.2); });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); [[0, '#0b0806'], [0.6, '#241708'], [1, '#4a3210']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build,
  mood(t, w, env) {
    const x = w.ball.x, s = w.rin;
    const room = 1 - smooth(13, 20, x), storm = smooth(92, 100, x) * (1 - smooth(126, 133, x)), moon = smooth(130, 135, x) * (1 - smooth(144, 149, x)), snow = smooth(145, 150, x) * (1 - smooth(168, 175, x)), dawn = smooth(166, 178, x);
    U.uT.value = t; U.uDawn.value = dawn;
    const beat = s ? w.t - s.bang : 9;
    U.uFlash.value = storm * Math.max(0, 1 - beat * 3.5) * (Math.sin(beat * 60) > -0.3 ? 0.5 : 0.1);
    env.sun.intensity = 1.7 * (1 - room * 0.7 - storm * 0.45 - moon * 0.4) + U.uFlash.value * 0.6;
    env.sun.color.set('#ffe3b0').lerp(new THREE.Color('#c0d0ff'), Math.max(moon, snow * 0.7, storm * 0.6)).lerp(new THREE.Color('#ffd0a0'), dawn * 0.6);
    env.haze.near = 40; env.haze.far = 90;
  },
};

function build(kit) {
  const { group: root, base, anim, lv } = kit;
  U.uFlip.value = -1;
  anim.push((t, w) => { base.updateWorldMatrix(true, false); U.uInv.value.copy(base.matrixWorld).invert(); U.uBall.value.set(w.ball.x, w.ball.y, w.ball.z); });
  const add = (o, x, z, y = gy(x), to = root) => { o.position.set(x, y, z); to.add(o); return o; };
  // 大屏風の地面
  {
    const pos = [], idx = [], nx = 112, nz = 30, X0 = -26, X1 = 205, Z0 = -66, Z1 = 30;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + (X1 - X0) * i / nx; pos.push(x, gy(x), Z0 + (Z1 - Z0) * j / nz); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals();
    root.add(new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: LAND })));
  }
  paintings(root);

  // 座敷の蝋燭と屏風。面は順に開く
  const stand = candleStand(); stand.scale.setScalar(1.25); add(stand, 4.2, -0.9, 6 - 0.4);
  const dai = shade(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1.4), lacquer())); add(dai, 4.2, -0.9, 5.1);
  anim.push((t) => { const k = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 27) * 0.05; stand.userData.f.scale.set(1, k, 1); stand.userData.h.material.opacity = 0.34 + 0.2 * k * 0.5; });
  const zashiki = [
    { x: 5.6, z: -3.4, y: 4.4, n: 6, pw: 1.9, h: 4.2, at: 0.3, seed: 3, paint: (g, r, W, H) => { plum(g, r, W * 0.04, H, H * 0.36, -0.9, 54, '#d23a3a'); plum(g, r, W * 0.98, H * 0.98, H * 0.34, -2.35, 46, '#f6efe2'); river(g, r, [[W * 0.3, H * 1.05, 0.6], [W * 0.5, H * 0.82, 1], [W * 0.62, H * 1.05, 0.8]], 120); } },
    { x: 19.5, z: -7.6, y: 4.4, n: 4, pw: 1.8, h: 3.8, at: 1.3, seed: 5, paint: (g, r, W, H) => { plum(g, r, W * 0.5, H * 1.02, H * 0.34, -1.75, 58, '#f6efe2'); for (let i = 0; i < 4; i++) flower(g, W * r(), H * (0.2 + r() * 0.7), 20, '#f6efe2', '#c99a2a'); } },
  ];
  for (const z of zashiki) {
    const s = byobu(z.n, z.pw, z.h, z.paint, z.seed); add(s, z.x, z.z, z.y);
    anim.push((t, w) => { s.userData.open(smooth(z.at, z.at + 1.8, w.t)); });
  }

  // 春の梅。紅と白が川をはさむ
  const tree = (col, seed, flip) => cutout(7.4, 7.8, 768, (g, W, H) => { const r = rng(seed); plum(g, r, W * (flip ? 0.72 : 0.28), H - 8, H * 0.25, flip ? -2.0 : -1.15, 72, col); });
  add(tree('#d23a3a', 11, false), 18, -3.6); add(tree('#f6efe2', 4, true), 32, -5.6); add(tree('#e86a80', 8, false), 30, 8.2, gy(30) - 0.4);
  // 初夏のかきつばた
  const clumps = [1, 2, 3].map((n) => cutout(4.2, 3, 640, (g, W, H) => { const r = rng(n * 17); iris(g, r, W * 0.28, H - 6, 210, 3); iris(g, r, W * 0.7, H - 6, 240, n + 1); }));
  [[38, -10, 0], [43, -17, 1], [49, -21, 2], [57, -24, 0], [41.5, 1.5, 1], [47.5, -0.5, 2], [54, -4.5, 0], [62, -9, 1], [36.5, -13, 2], [58, -12, 2]].forEach(([x, z, i], n) => {
    const o = clumps[i].clone(); add(o, x, z, gy(x) + (z < -11 ? 0.2 : -0.3)); anim.push((t) => { o.rotation.z = Math.sin(t * 1.2 + n) * 0.025; });
  });

  // 風神。雲に乗り、風の番をする
  const fu = group(cutout(10.5, 10.5, 1024, fujin)); add(fu, 69, -24.5, 3.2);
  const fc = cutout(7.5, 2.8, 512, cloud('#c4ccd4', '#2a3040', 5)); fc.position.set(0.15, -0.6, 0.15); fu.add(fc);
  // 吹く風の筋
  const streaks = [];
  const st = canvas(512, 64, (g) => { for (let i = 0; i < 3; i++) stroke(g, ['#ffffff', '#dff4f0', '#f6e9c0'][i], 7 - i * 2, [[10, 40 - i * 12], [160, i * 16], [330, 70 - i * 14], [500, 30 + i * 8]]); });
  for (let i = 0; i < 26; i++) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.6), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }));
    o.userData.fx = true; o.rotation.order = 'YXZ'; o.rotation.set(-0.5, Math.atan2(5, 22.5), 0.17); root.add(o); streaks.push(o);
  }
  const R = rng(5), seeds = streaks.map(() => [R(), R(), R()]);
  anim.push((t, w) => {
    const s = w.rin, a = s ? w.t - s.blow : 99, puff = s && s.wind ? s.wind : 0, on = a < 4.5 ? Math.min(1, a * 4) * clamp((4.5 - a)) : 0.14 * smooth(58, 64, w.ball.x) * (1 - smooth(70, 80, w.ball.x));
    fu.scale.set(1 + puff * 0.1 + Math.sin(t * 2) * 0.008, 1 + puff * 0.12 - (a < 1 ? (1 - a) * 0.08 : 0), 1); fu.position.y = 3.2 + Math.sin(t * 1.3) * 0.25;
    streaks.forEach((o, i) => {
      const [p, q, r2] = seeds[i], k = (p + t * (0.35 + r2 * 0.3) * (a < 4.5 ? 2 : 1)) % 1;
      o.position.set(64 + 26 * k, 5.4 + 4 * k + Math.sin(Math.PI * k) * 7 + (q - 0.5) * 2.5, -16 - 5 * k + (r2 - 0.5) * 7); o.material.opacity = on * Math.sin(Math.PI * k) * 0.55;
    });
  });

  // 雷神
  const rai = cutout(11.5, 11.5, 1024, (g, W, H) => raijin(g, W, H, false)), oops = cutout(11.5, 11.5, 1024, (g, W, H) => raijin(g, W, H, true));
  const ra = group(rai, oops); add(ra, 110, -32.2, 4.6); oops.visible = false;
  const rc = cutout(9, 3.2, 768, cloud('#161822', '#c9d2ea', 9)); rc.position.set(0.15, -0.5, 0.15); ra.add(rc);
  // 背の黒雲。墨のたらし込みで、縁はにじむ
  const kuro = cutout(14, 10, 1024, (g, W, H) => { const q = rng(61); for (const [x, y, a, b] of [[0.3, 0.42, 0.22, 0.24], [0.5, 0.3, 0.24, 0.24], [0.72, 0.38, 0.2, 0.22], [0.6, 0.58, 0.24, 0.22], [0.34, 0.66, 0.2, 0.18], [0.82, 0.6, 0.13, 0.14], [0.16, 0.56, 0.12, 0.14]]) dot(g, W * x, H * y, W * a, H * b, '#0d0d15'); for (let i = 0; i < 9; i++) tarashi(g, q, W * (0.2 + q() * 0.6), H * (0.25 + q() * 0.5), H * 0.24, ['#2c3550', '#000000', '#474f68'], 9); for (let i = 0; i < 2600; i++) { const a = q() * TAU, d = 0.9 + q() * q() * 0.35; dot(g, W * (0.5 + Math.cos(a) * 0.4 * d), H * (0.47 + Math.sin(a) * 0.38 * d), 2 + q() * 5, 2 + q() * 4, '#0d0d15'); } }, { center: true, glow: 0.2 });
  kuro.position.set(-1.3, 6.6, -1.3); ra.add(kuro);
  const bachi = new THREE.Group(); { const rod = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.3, 8), phys({ color: '#d9b070', emissive: '#4a3010' }))), tip = shade(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), rod.material)); tip.position.y = 0.7; bachi.add(rod, tip); } bachi.visible = false; root.add(bachi);
  let still = 0, drop = -1;
  anim.push((t, w) => {
    const s = w.rin, b = w.ball, beat = s ? w.t - s.bang : 9, k = beat < 0.5 ? Math.sin(beat * 26) * Math.exp(-beat * 8) : 0;
    ra.scale.set(1 + k * 0.08, 1 - k * 0.08, 1); ra.position.y = 4.5 + Math.sin(t * 1.1) * 0.2;
    // 雲の上でしばらく眺めていると、ばちを落とす
    if (w.t < 0.1) { still = 0; drop = -1; }
    const near = b.x > 84 && b.x < 96 && b.ground && Math.hypot(b.vx, b.vz) < 0.7;
    still = near ? still + 1 / 60 : 0;
    if (still > 2.5 && drop < 0) drop = w.t;
    const d = drop < 0 ? -1 : w.t - drop;
    bachi.visible = d >= 0; oops.visible = d >= 0 && d < 5; rai.visible = !oops.visible;
    if (d >= 0) {
      const fall = Math.min(1, d / 0.9), x = 93 - fall * 2.5, z = -27.5 + fall * 5.5, y = 15 - fall * fall * 5.9 + (d > 0.9 && d < 1.7 ? Math.sin((d - 0.9) * Math.PI / 0.8) * 0.8 : 0);
      bachi.position.set(x, y, z); bachi.rotation.set(d < 1.7 ? d * 9 : Math.PI / 2, 0.6, 0.3);
    }
  });
  // 雷の雲と、拍で落ちる稲光
  [[96, -33, 0], [113, -36, 1], [126, -35, 2], [104, -15, 1], [122, -16, 0]].forEach(([x, z, i], n) => {
    const c = cutout(8.5, 3.2, 512, cloud(['#2c3348', '#3d4560', '#222838'][i], '#aab4d4', n + 2), { glow: 0.2 }); add(c, x, z, (x < 100 ? 7.6 : x < 120 ? 8.7 : 9) + (z > -20 ? -0.4 : 1.6));
    anim.push((t) => { c.position.x = x + Math.sin(t * 0.3 + n) * 0.8; });
  });
  const bolt = canvas(192, 512, (g) => g2(g, [[120, 0], [52, 180], [106, 186], [40, 330], [92, 336], [50, 512], [172, 290], [118, 282], [176, 150], [112, 146], [172, 0]]));
  const bolts = [[101, -30], [110, -34], [118, -29]].map(([x, z]) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6), new THREE.MeshBasicMaterial({ map: bolt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    o.userData.fx = true; o.rotation.y = Math.PI / 4; add(o, x, z, 12); return o;
  });
  anim.push((t, w) => { const s = w.rin, a = s ? w.t - s.bang : 9, pick = Math.floor((s ? s.beat : 0) % 3); bolts.forEach((o, i) => { o.visible = i === pick && a < 0.3; o.material.opacity = 1 - a * 3; }); });

  // 秋の月と兎。月の皿をひと回りすると兎が餅をつく
  const moon = cutout(8, 8, 1024, (g) => {
    const r = rng(12), base = g.createLinearGradient(150, 0, 800, 1024); [[0, '#ffffff'], [0.3, '#dfe4ee'], [0.5, '#f4f6fa'], [0.72, '#c3c8d4'], [1, '#8f8e9a']].forEach(([k, c]) => base.addColorStop(k, c));
    dot(g, 512, 512, 500, 500, base);
    g.save(); g.globalCompositeOperation = 'source-atop';
    for (let x = 0; x < 1024; x += 170) for (let y = 0; y < 1024; y += 170) { g.fillStyle = r() < 0.5 ? '#ffffff14' : '#6a708812'; g.fillRect(x, y, 170, 170); g.fillStyle = '#ffffff70'; g.fillRect(x + r() * 6, y, 170, 3); g.fillRect(x, y + r() * 6, 3, 170); }
    // 銀の焼け。縁の一方から這う、輪郭の崩れたむら
    const soot = (x, y, q, col) => { for (let k = 0; k < 40; k++) { const a = r() * TAU, d = r() * r() * q * 1.5; dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, q * (0.06 + r() * 0.3), q * (0.05 + r() * 0.2), col, r() * 3); } };
    for (let i = 0; i < 22; i++) { const u = 0.5 + r() * 2.3, d = 340 + r() * 170; soot(512 + Math.cos(u) * d, 512 + Math.sin(u) * d, 40 + r() * 80, ['#3b384444', '#7a5c3a40', '#48507038'][i % 3]); }
    for (let i = 0; i < 6; i++) soot(230 + r() * 560, 230 + r() * 500, 30 + r() * 50, '#8a735a24');
    // 右上の縁の焼けと、面に浮くむら
    for (let i = 0; i < 18; i++) { const u = -1.3 + r() * 1.7, d = 330 + r() * 180; soot(512 + Math.cos(u) * d, 512 + Math.sin(u) * d, 50 + r() * 80, ['#3b384458', '#7a5c3a52', '#48507048'][i % 3]); }
    for (let i = 0; i < 5; i++) { const x = 250 + r() * 500, y = 260 + r() * 340, q = 90 + r() * 110, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, '#6c6a8066'); gr.addColorStop(1, '#6c6a8000'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    for (let i = 0; i < 2000; i++) { const y = r() * 1024; dot(g, r() * 1024, y, 1 + r() * 3, 1 + r() * 2, r() < y / 1700 ? '#45424e99' : '#ffffffee'); }
    g.restore(); g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.beginPath(); g.arc(512, 512, 493, 0, TAU); g.stroke(); g.strokeStyle = '#6a6c84'; g.lineWidth = 4; g.beginPath(); g.arc(512, 512, 506, 0, TAU); g.stroke();
  }, { center: true, glow: 0.62 });
  { const halo = glow('#b8c8f0', 13, 0.28); add(halo, 131.4, -32.2, gy(131) + 3.8); }
  add(moon, 132, -31.6, gy(131) + 4);
  const usagi = cutout(3.4, 3.4, 512, rabbit, { glow: 0.5 }); add(usagi, 133, -32, 9);
  let turn = 0, last = null, party = -1;
  anim.push((t, w) => {
    const b = w.ball, dx = b.x - 138, dz = b.z + 25, on = Math.hypot(dx, dz) > 1 && Math.hypot(dx, dz) < 6.2;
    if (w.t < 0.1) { turn = 0; party = -1; }
    const a = on ? Math.atan2(dz, dx) : null;
    if (a !== null && last !== null) turn += Math.atan2(Math.sin(a - last), Math.cos(a - last));
    last = a; if (!on) turn = 0;
    if (Math.abs(turn) > 5.8 && party < 0) party = w.t;
    const d = party < 0 ? -1 : w.t - party, up = d < 0 ? 0 : smooth(0, 0.8, d);
    usagi.visible = d >= 0; usagi.position.y = gy(135) - 1.5 + up * 3.4 + (d >= 0 ? Math.abs(Math.sin(d * 5)) * 0.4 : 0); usagi.rotation.z = d >= 0 ? Math.sin(d * 10) * 0.08 : 0;
    if (b.x > 131.5 && U.uFlip.value < 0) U.uFlip.value = 0; else if (b.x < 120) U.uFlip.value = -1; else if (U.uFlip.value >= 0) U.uFlip.value += 1 / 60;
  });
  const grass = [1, 2].map((n) => cutout(3.6, 3.2, 512, (g, W, H) => { const r = rng(n * 41); susuki(g, r, W * 0.5, H - 6, 270); for (let i = 0; i < 6; i++) { const x = W * (0.15 + r() * 0.7), y = H * (0.6 + r() * 0.3); stroke(g, '#3f7a52', 6, [[x, H], [x, y]]); kikyo(g, x, y, 24); } }, { glow: 0.45 }));
  [[131, -31, 0], [139, -34, 1], [145, -32, 0], [146, -19, 1], [132, -16, 1], [140, -15, 0], [128, -33, 1]].forEach(([x, z, i], n) => { const o = grass[i].clone(); add(o, x, z, gy(x) - 0.2); anim.push((t) => { o.rotation.z = Math.sin(t * 1.5 + n) * 0.06; }); });

  // 冬の松
  const pine = (seed) => cutout(9, 8.3, 768, (g, W, H) => {
    const r = rng(seed); brush(g, '#3a2418', 70, 28, [W * 0.4, H], [W * 0.62, H * 0.6], [W * 0.46, H * 0.22]); brush(g, '#3a2418', 34, 10, [W * 0.52, H * 0.55], [W * 0.75, H * 0.5], [W * 0.84, H * 0.36]); brush(g, '#3a2418', 30, 8, [W * 0.5, H * 0.45], [W * 0.3, H * 0.4], [W * 0.18, H * 0.44]);
    for (let i = 0; i < 20; i++) dot(g, W * (0.42 + r() * 0.16), H * (0.35 + r() * 0.6), 12, 7, r() < 0.5 ? '#5d8a5a' : '#181008');
    for (const [x, y, w] of [[0.46, 0.24, 0.22], [0.8, 0.36, 0.17], [0.2, 0.44, 0.17], [0.34, 0.32, 0.14], [0.66, 0.24, 0.15]]) fan(g, r, W * x, H * y, W * w, H * 0.11, true);
  });
  add(pine(3), 147, -36, gy(148) - 0.4); add(pine(7), 160, -40, gy(160) - 0.4); add(pine(9), 157, -18, gy(157) - 1.6);
  // 雪の庭の子犬。玉が来ると跳ねる
  const dogs = [['#f2ead8', 149, -23.2], ['#c9874a', 152.5, -30.8], ['#f2ead8', 153.8, -30.6]].map(([col, x, z], i) => {
    const o = cutout(1.2, 1.2, 256, puppy(col), { glow: 0.45 }); add(o, x, z, 10.98);
    anim.push((t, w) => { const d = Math.hypot(w.ball.x - x, w.ball.z - z), k = d < 4.5 ? 1 : 0; o.position.y = 10.98 + k * Math.abs(Math.sin(t * 7 + i * 2)) * 0.45; o.rotation.z = Math.sin(t * (k ? 12 : 1.5) + i) * (k ? 0.14 : 0.03); });
    return o;
  });
  for (const [, x, z] of [['', 149, -23.2], ['', 152.5, -30.8], ['', 153.8, -30.6]]) { const s = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.2, 12), phys({ color: '#eef3ff', roughness: 0.9 }))); add(s, x, z, 10.86); }

  // 鶴の群れ
  const tsuru = cutout(3.2, 2.2, 384, (g) => {
    poly(g, [[190, 150], [80, 20], [150, 40], [215, 140]], '#f7f6f2'); poly(g, [[80, 20], [112, 28], [124, 70]], '#16161c');
    dot(g, 190, 155, 62, 26, '#f7f6f2', -0.1); stroke(g, '#16161c', 16, [[240, 150], [285, 135], [318, 112]]); dot(g, 326, 108, 15, 13, '#f7f6f2'); dot(g, 326, 100, 8, 6, '#d21c1c'); stroke(g, '#c99a2a', 6, [[338, 108], [370, 116]]);
    stroke(g, '#16161c', 6, [[140, 162], [60, 190], [20, 196]]); poly(g, [[140, 148], [92, 156], [142, 172]], '#16161c');
    poly(g, [[180, 165], [150, 250], [196, 232], [215, 165]], '#e8e8ea'); poly(g, [[150, 250], [168, 214], [190, 234]], '#16161c');
  }, { center: true, glow: 0.4 });
  const flock = [...Array(9)].map((_, i) => { const o = tsuru.clone(); o.scale.setScalar(0.7 + (i % 3) * 0.18); root.add(o); return o; });
  anim.push((t, w) => {
    const near = w.ball.x > 140;
    flock.forEach((o, i) => { const k = (t * 0.045 + i * 0.113) % 1; o.visible = near; o.position.set(150 + k * 34 + (i % 3) * 2, 13 + (i % 4) * 1.1 + Math.sin(t * 2 + i) * 0.3, -40 - (i % 5) * 1.6 + (i % 2) * 24 * (i > 5 ? 1 : 0)); o.scale.y = (0.7 + (i % 3) * 0.18) * (0.75 + 0.25 * Math.abs(Math.sin(t * 4 + i))); });
  });

  // 朝の屏風。ゴールすると閉じて、金の光が残る
  const morning = (side) => byobu(5, 1.9, 4, (g, r, W, H) => {
    if (side) { for (let i = 0; i < 5; i++) iris(g, r, W * (0.1 + i * 0.2), H, H * 0.3, 2); }
    else { plum(g, r, W * 0.95, H, H * 0.32, -2.3, 40, '#d23a3a'); for (let i = 0; i < 3; i++) fan(g, r, W * (0.12 + i * 0.14), H * (0.75 - i * 0.14), W * 0.09, H * 0.1, false); dot(g, W * 0.55, H * 0.22, H * 0.12, H * 0.12, '#f4e3b0'); }
  }, side ? 31 : 30);
  const back = morning(0); add(back, 174.5, -40, 11.2);
  const left = morning(1); add(left, 173.6, -28.6, 9.2); left.scale.y = 0.6;
  let won = -1; const spark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.2), new THREE.MeshBasicMaterial({ map: bolt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  spark.userData.fx = true; spark.rotation.y = Math.PI / 4; add(spark, 178.5, -38.6, 13); spark.visible = false;
  const rays = glow('#ffd870', 14, 0); add(rays, 179.5, -35, 13.5);
  const G = lv.goal;
  anim.push((t, w) => {
    const b = w.ball;
    if (w.t < 0.1) won = -1;
    if (won < 0 && b.x > G.x && b.x < G.x + G.w && b.z > G.z && b.z < G.z + G.d && b.ground) won = w.t;
    const d = won < 0 ? 0 : w.t - won, close = smooth(0.3, 3, d);
    back.userData.open(1 - close * 0.82); left.userData.open(1 - close * 0.82);
    rays.material.opacity = close * 0.7;
    spark.visible = d > 2.4 && d < 4.5 && Math.sin(d * 23) > 0.2;
  });
}

// 地面に貼る絵
function paintings(root) {
  // 座敷から春の川へ
  root.add(sheetOf(20, -4, 40, 101, (g, r, at, up, k) => {
    river(g, r, [[...at(25, -20), 1.1], [...at(21.5, -11), 0.8], [...at(23.5, -3), 0.65], [...at(23.5, 3), 0.75], [...at(22, 9), 1], [...at(26, 17), 1.5]], k * 2.6);
    for (const [x, z, du, dw, col] of [[14, -4, 0, -4, '#d23a3a'], [30, -2, 2, -5, '#f6efe2'], [12, 4, -2, 4, '#f6efe2'], [31, 6, 0, 3, '#d23a3a']]) for (let i = 0; i < 9; i++) up(g, at(x, z, du + (r() - 0.5) * 4, dw + (r() - 0.5) * 3), () => flower(g, 0, 0, k * (0.14 + r() * 0.12), col, col === '#f6efe2' ? '#c99a2a' : '#f3d27a', r() * 3));
    for (let i = 0; i < 70; i++) { const p = at(17 + r() * 18, (r() < 0.5 ? -5 - r() * 7 : 7 + r() * 5)); up(g, p, () => { for (let n = -2; n <= 2; n++) stroke(g, n % 2 ? '#1f6b4a' : '#3f9a62', k * 0.05, [[0, 0], [n * k * 0.12, -k * 0.22], [n * k * 0.24, -k * (0.3 + r() * 0.2)]]); }); }
  }));
  // 八つ橋の水辺の群れ
  root.add(sheetOf(51, -11, 42, 102, (g, r, at, up, k) => {
    // 群青と緑青の群れを、斜めの帯に置いて余白を残す
    for (const [x, z, du, dw, n] of [[41, -6, -1, -7, 5], [47, -10, 2, -8, 4], [55, -16, 1, -7, 6], [61, -18, 2, -8, 3], [42, -5, -4, 3, 4], [49, -11, -3, 6, 5], [56, -13, -2, 7, 3], [38, -4, -3, -3, 3]]) for (let i = 0; i < n; i++) up(g, at(x, z, du + i * 1.3 - n * 0.6, dw + Math.sin(i * 2.1) * 0.7), () => iris(g, r, 0, 0, k * (0.85 + r() * 0.35), 2));
  }));
  // 夏の風。流れる墨の線と、舞い上がる葉
  root.add(sheetOf(77, -20, 44, 103, (g, r, at, up, k) => {
    for (let i = 0; i < 26; i++) { const p = at(62 + r() * 28, -34 + r() * 26); up(g, p, () => brush(g, r() < 0.5 ? '#f4f1e4' : '#2c4a58', k * (0.08 + r() * 0.12), 2, [0, 0], [k * (2 + r() * 3), -k * (1 + r())], [k * (4 + r() * 4), -k * r()], 24)); }
    for (let i = 0; i < 90; i++) { const p = at(62 + r() * 28, -34 + r() * 28); up(g, p, () => dot(g, 0, 0, k * 0.2, k * 0.09, ['#2f8a5c', '#c9452c', '#155240', '#e0b04a'][Math.floor(r() * 4)], r() * 3)); }
  }));
  // 秋の野
  root.add(sheetOf(138, -25, 38, 104, (g, r, at, up, k) => {
    for (let i = 0; i < 60; i++) { const a = r() * TAU, q = 7 + r() * 9, p = at(138 + Math.cos(a) * q, -25 + Math.sin(a) * q); up(g, p, () => (r() < 0.65 ? susuki(g, r, 0, 0, k * (0.9 + r() * 0.8)) : kikyo(g, 0, 0, k * 0.28))); }
  }));
  // 冬の松と雪
  root.add(sheetOf(156, -28, 40, 105, (g, r, at, up, k) => {
    for (const [x, z, du, dw] of [[147, -30, -3, -5], [153, -30, 1, -7], [160, -33, 3, -5], [165, -34, 2, -8], [150, -22, -3, 5], [159, -26, -1, 6], [168, -30, 0, 8]]) for (let i = 0; i < 4; i++) up(g, at(x, z, du + (i % 2) * 2 - 1, dw + i * 0.7), () => fan(g, r, 0, 0, k * (1 + r() * 0.8), k * (0.5 + r() * 0.3), true));
    for (let i = 0; i < 500; i++) dot(g, ...at(146 + r() * 24, -42 + r() * 30), k * (0.03 + r() * 0.07), k * (0.03 + r() * 0.07), '#f6f8fd');
  }));
  // 朝
  root.add(sheetOf(178, -34, 36, 106, (g, r, at, up, k) => {
    for (const [du, dw] of [[-8, -6], [6, -7], [9, 3], [-6, 7]]) up(g, at(178, -34, du, dw), () => { for (let i = 0; i < 7; i++) { dot(g, (i - 3) * k * 0.9, Math.sin(i) * k * 0.25, k * 1.1, k * 0.36, '#fbe8b0'); } });
    for (let i = 0; i < 40; i++) up(g, at(178, -34, (r() - 0.5) * 20, (r() - 0.5) * 16), () => flower(g, 0, 0, k * (0.1 + r() * 0.14), r() < 0.5 ? '#f6efe2' : '#e86a80', '#c99a2a', r() * 3));
  }));
}
