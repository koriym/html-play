// 「月の道を渡る船」の見た目。薄い絵の具を重ねた空と海に、場面ごとの 3 色。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, SEA = -1.3;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const clock = { value: 0 }, ballAt = { value: V3() }, center = { value: V3() };
const COL = (c) => ({ value: lin(c) });
// 空と海で共有する色。mood が場面の色へ寄せていく
const U = { top: COL('#5b4a78'), mid: COL('#d9707c'), hor: COL('#ffc878'), deep: COL('#3a3a5a'), lit: COL('#d98a70'), glint: COL('#ffe0a0'), moon: COL('#ffdc98'),
  moonDir: { value: V3(-1, 0.05, -1).normalize() }, moonSize: { value: 1.6 }, calm: { value: 0 }, top2: COL('#5b4a78'), path: { value: 0.5 }, stars: { value: 0 } };

const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float lace(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+7.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return 1.-smoothstep(.02,.16,b-a);}
`;
const shader = (vs, fs, uniforms, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: NOISE + fs.replace(/}\s*$/, '\n#include <colorspace_fragment>\n}'), ...o });
const fx = (m) => { m.userData.fx = true; return m; };

// ───── 空
const skyMat = () => shader('varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  `uniform vec3 top,mid,hor,moon,moonDir;uniform float t,moonSize,stars;varying vec3 p;
void main(){vec3 d=normalize(p);float az=atan(d.x,d.z),y=d.y;
 float brush=vn(vec2(az*7.+t*.01,y*46.))*.6+vn(vec2(az*23.,y*130.))*.4-.5;
 float k=y+brush*.035;
 vec3 c=mix(hor,mid,smoothstep(0.,.11,k));c=mix(c,top,smoothstep(.1,.42,k));
 c=mix(c,hor*.8+mid*.2,smoothstep(0.,-.3,k)*.5);
 float cl=vn(vec2(az*4.-t*.006,y*26.))*vn(vec2(az*11.,y*40.+3.));
 float band=smoothstep(.2,.55,cl)*smoothstep(.015,.07,y)*smoothstep(.34,.14,y);
 float md=acos(clamp(dot(d,moonDir),-1.,1.))*57.3;
 c=mix(c,mix(mid*.7,moon,exp(-md*.11)),band*.75);
 c+=moon*(exp(-md*.22)*.38+exp(-md*.7)*.35);
 float disc=smoothstep(moonSize,moonSize*.9,md);
 float mare=vn(d.xy*190.)*.5+vn(d.zy*420.)*.5;
 c=mix(c,moon*(1.25-mare*.35),disc*(1.-band*.5));
 vec3 q=d*120.,i=floor(q);float s=step(.987,h21(i.xy+i.z*3.1))*smoothstep(.42,.08,length(fract(q)-.5));
 c+=vec3(.8,.86,1.)*s*stars*smoothstep(.03,.2,y);
 gl_FragColor=vec4(c,1.);}`,
  { top: U.top, mid: U.mid, hor: U.hor, moon: U.moon, moonDir: U.moonDir, moonSize: U.moonSize, stars: U.stars, t: clock }, { side: THREE.BackSide, depthWrite: false });

// ───── 海。平らな 1 枚に、絵筆の波と月の道を描く
const seaMat = () => shader('varying vec3 wp,vp;uniform vec3 center;void main(){wp=position+center;vec4 m=modelMatrix*vec4(position,1.);vp=m.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*m;}',
  `uniform vec3 deep,lit,glint,hor,mid,ball;uniform float t,path,calm;uniform vec3 top2;varying vec3 wp,vp;
void main(){vec2 q=wp.xz;vec3 v=normalize(vp);
 vec2 r=vec2(q.x-q.y,q.x+q.y)*.707;                    // r.x は画面の横、r.y は奥行き
 float dist=length(vp);
 float n1=vn(vec2(r.x*.22+t*.08,r.y*.7-t*.16)),n2=vn(vec2(r.x*.8-t*.2,r.y*2.3+t*.35)),n3=vn(vec2(r.x*2.6,r.y*6.5-t*.7));
 float swell=sin(r.y*1.15+n1*5.-t*.8)*.5+.5;
 float w=n1*.45+n2*.35+n3*.2;
 vec3 c=mix(deep,lit,smoothstep(.42,.78,w)*.7+pow(swell,4.)*.25);
 float fres=pow(1.-clamp(-v.y,0.,1.),3.);
 c=mix(c,mix(mid,hor,.5),fres*(.45+n2*.35));
 // 凪の海は空をそのまま映す。手前ほど高い空の青
 float far=smoothstep(17.,48.,dist+vn(vec2(r.x*.12,r.y*.9+t*.05))*7.);
 vec3 sk=mix(top2,mid,smoothstep(0.,.55,far));sk=mix(sk,hor,smoothstep(.5,1.,far));
 sk=mix(sk,hor*.9+mid*.25,smoothstep(.55,.82,vn(vec2(r.x*.09-t*.02,r.y*.42)))*.55);
 sk*=.88+.24*smoothstep(.35,.65,vn(vec2(r.x*.3+t*.05,r.y*2.6-t*.25)));
 c=mix(c,sk,calm*.82);
 vec2 b=vec2(ball.x-ball.z,ball.x+ball.z)*.707;
 float lat=r.x-b.x,wid=1.4+max(0.,b.y-r.y)*.085;
 float beam=exp(-lat*lat/(wid*wid));
 float spark=smoothstep(.56,.8,n3*.55+n2*.45+beam*.12)*(.6+.6*sin(t*3.+h21(floor(q*3.))*20.));
 c+=glint*path*beam*(spark*1.5+smoothstep(.4,.7,n2)*.32+.08);
 c+=glint*smoothstep(.8,.92,n3*.6+n1*.4)*.16;
 c=mix(c,hor*(.85+beam*path*.5),smoothstep(45.,100.,dist)*.92);
 gl_FragColor=vec4(c,1.);}`,
  { deep: U.deep, lit: U.lit, glint: U.glint, hor: U.hor, mid: U.mid, path: U.path, calm: U.calm, top2: U.top, ball: ballAt, center, t: clock });

// ───── 大波。裏から月の光が透ける青緑の壁。中に玉の影が映る
function waveMesh(x0, z0, z1, H, seed) {
  const nu = 90, nv = 36, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv, R = rng(seed);
  const prof = [[0.6, SEA - 0.1], [-0.15, -0.3], [-0.9, H * 0.34], [-1.5, H * 0.68], [-1.55, H * 0.9], [-1.05, H * 1.03], [-0.25, H * 1.02], [0.4, H * 0.93], [0.6, H * 0.8]];
  const curve = new THREE.SplineCurve(prof.map((q) => new THREE.Vector2(q[0], q[1])));
  const ph = R() * 9;
  for (let n = 0; n < p.count; n++) {
    const u = uv.getX(n), v = uv.getY(n), z = z0 + (z1 - z0) * u, taper = ease(0, 0.16, u) * ease(1, 0.84, u), c = curve.getPoint(v);
    const k = taper * (0.62 + 0.42 * Math.exp(-(((u - 0.62) / 0.22) ** 2)) + 0.09 * Math.sin(z * 0.63 + ph) + 0.035 * Math.sin(z * 2.9 + v * 2));
    p.setXYZ(n, x0 + c.x * (0.4 + 0.6 * taper) + Math.sin(z * 1.1 + v * 3) * 0.18, SEA + (c.y - SEA) * k, z);
  }
  g.computeVertexNormals();
  const m = shader(`uniform float t;varying vec2 vv;varying vec3 p;void main(){vv=uv;p=position;vec3 q=position;q.y+=sin(t*1.3+position.z*.8)*.16*uv.y;q.x+=sin(t*1.7+position.z*1.7+uv.y*5.)*.1*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    `uniform float t,H;uniform vec3 ball;varying vec2 vv;varying vec3 p;
void main(){float v=vv.y,h=clamp((p.y+.6)/H,0.,1.);
 vec3 c=mix(vec3(.001,.012,.016),vec3(.004,.11,.11),smoothstep(0.,.45,h));c=mix(c,vec3(.04,.48,.34),smoothstep(.4,.95,h));
 float flow=vn(vec2(p.z*1.6+vn(vec2(p.z*.4,v*3.))*3.,v*5.-t*.9));
 float fine=vn(vec2(p.z*7.,v*15.-t*2.2));
 c*=.62+flow*.7+smoothstep(.6,.9,fine)*.25;
 vec2 mp=vec2(p.z-(ball.z-4.6),(p.y-H*.6)*1.25);
 float md=length(mp);
 c+=vec3(.25,.95,.7)*exp(-md*md*.09)*(.55+flow*.6)*smoothstep(0.,.3,h);
 c+=vec3(.9,1.,.85)*smoothstep(.95,.7,md)*.85;
 vec2 s=vec2(p.z-(ball.z-3.4),p.y-1.7)*.62;
 float sd=length(s)+sin(s.y*14.+t*2.)*.008;
 c+=vec3(.45,1.,.8)*exp(-sd*sd*.6)*.8;
 float ray=vn(vec2(atan(s.y,s.x)*5.,t*.6));c+=vec3(.2,.8,.6)*smoothstep(.45,.9,ray)*exp(-sd*.8)*.6;
 c=mix(c,vec3(.001,.022,.028),smoothstep(.7,.58,sd)*.96);
 c=mix(c,vec3(.03,.26,.22),smoothstep(.13,.09,abs(s.y+.22*s.x*s.x+s.x*.3))*smoothstep(.6,.52,sd));
 c+=vec3(.5,1.,.85)*smoothstep(.13,.02,length(s-vec2(-.24,.26)))*.45;
 c+=vec3(.45,1.,.8)*smoothstep(.09,0.,abs(sd-.7))*.5*smoothstep(-.2,.6,s.y/max(sd,.01));
 vec2 vq=vec2(p.z*1.1+v*2.6+vn(vec2(p.z*.8,v*4.))*1.6,v*6.-t*.35+vn(vec2(p.z,v*3.))*1.2);
 c+=vec3(.3,.75,.62)*lace(vq)*smoothstep(.25,.6,v)*smoothstep(.35,.7,vn(vec2(p.z*.7,v*5.)))*.55*smoothstep(.65,.9,sd);
 vec2 wq=vec2(p.z+vn(vec2(p.z*2.,v*9.-t))*.55,v*3.+vn(vec2(p.z*3.,v*7.))*.3);
 float lc=lace(vec2(wq.x*5.,wq.y*8.-t*.8)),lc2=lace(vec2(wq.x*11.+3.,wq.y*17.));
 float patchy=smoothstep(.3,.75,vn(vec2(p.z*1.9,v*11.-t*.6)));
 float edge=v+(vn(vec2(p.z*3.1,t*.7))-.5)*.16+(vn(vec2(p.z*11.,t))-.5)*.05;
 float foam=smoothstep(.76,.95,edge)*max(lc,lc2)*(.3+patchy)+smoothstep(.9,.95,edge)*(.75+lc2*.3)+smoothstep(.5,.8,v)*lc2*patchy*.3;
 foam+=smoothstep(.16,.02,v)*lace(p.zy*5.+vec2(t*.5,0.))*patchy;
 c=mix(c,vec3(.62,.92,.84),clamp(foam,0.,1.));
 gl_FragColor=vec4(c,clamp(.97-smoothstep(.5,.9,h)*.1+foam,0.,1.));}`,
    { t: clock, H: { value: H }, ball: ballAt }, { transparent: true, side: THREE.DoubleSide, depthWrite: true });
  const o = fx(new THREE.Mesh(g, m)); o.frustumCulled = false;
  // 頂からちぎれるしぶき
  const N = 240, pts = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = 0.1 + R() * 0.8, v = 0.8 + R() * 0.2, c = curve.getPoint(v), z = z0 + (z1 - z0) * u, taper = ease(0, 0.16, u) * ease(1, 0.84, u);
    pts.set([x0 + c.x + (R() - 0.3) * 0.7, SEA + (c.y - SEA) * taper + (R() - 0.35) * 0.6, z], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const spray = fx(new THREE.Points(sg, shader('uniform float t;varying float a;void main(){vec3 q=position;float k=fract(t*.45+position.z*7.31+position.x*3.17);q.x+=k*.8;q.y+=k*.5-k*k*1.3;a=1.-k;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=(2.+3.*fract(position.z*3.7))*22./-m.z*2.;}',
    'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.8,1.,.93,smoothstep(.5,.2,d)*a*.9);}', { t: clock }, { transparent: true, depthWrite: false })));
  spray.frustumCulled = false;
  const g2 = new THREE.Group(); g2.add(o, spray); return g2;
}

// ───── 絵の具で描いた床
const wrap = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const made = {};
const once = (k, f) => made[k] || (made[k] = f());
function dabs(g, s, R, cols, n, w, h, a = 0.5) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = a * (0.4 + R() * 0.6); g.fillStyle = cols[Math.floor(R() * cols.length)];
    const x = R() * s, y = R() * s, rx = w * (0.4 + R()), ry = h * (0.4 + R());
    for (const [ox, oy] of [[0, 0], [-s, 0], [s, 0], [0, -s], [0, s]]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, (R() - 0.5) * 0.3, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}
// 港の石畳。丸みのある石を不ぞろいに
const cobble = () => once('cobble', () => wrap(canvasTex(1024, (g, s) => {
  const R = rng(5); g.fillStyle = '#5c5a78'; g.fillRect(0, 0, s, s);
  const rows = 11, rh = s / rows, cols = ['#e8dccc', '#bcc0d4', '#f4e8d4', '#a4acc8', '#dcd0cc', '#c8c4cc'];
  for (let j = 0; j < rows; j++) {
    let x = (j % 2) * 40 + R() * 30; const end = x + s;
    while (x < end) {
      let w = rh * (0.9 + R() * 0.9); if (end - x - w < rh * 0.8) w = end - x;
      for (const ox of [0, -s]) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.beginPath(); g.roundRect(x + ox + 5, j * rh + 5, w - 10, rh - 10, 30); g.fill(); g.strokeStyle = 'rgba(255,225,180,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + ox + 22, j * rh + 12); g.lineTo(x + ox + w - 30, j * rh + 11); g.stroke(); }
      x += w;
    }
  }
  dabs(g, s, R, ['#ffe4b8', '#6a78a8', '#f4c0a8'], 900, 26, 8, 0.25);
})));
const planks = (key, base, cols, seam, seed) => once(key, () => wrap(canvasTex(1024, (g, s) => {
  const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, s);
  const n = 10, h = s / n;
  for (let j = 0; j < n; j++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(0, j * h, s, h - 6); g.fillStyle = seam; g.fillRect(0, j * h + h - 6, s, 6); const x = R() * s; g.fillRect(x, j * h, 5, h); g.fillStyle = 'rgba(30,15,10,.6)'; for (const dx of [-18, 22]) { g.beginPath(); g.arc((x + dx + s) % s, j * h + h * 0.3, 5, 0, TAU); g.fill(); g.beginPath(); g.arc((x + dx + s) % s, j * h + h * 0.7, 5, 0, TAU); g.fill(); } }
  dabs(g, s, R, ['#2a1810', '#ffd8a0', base], 1400, 40, 2.2, 0.28);
})));
const ripples = (key, base, cols, seed, spark) => once(key, () => wrap(canvasTex(1024, (g, s) => {
  const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, s);
  dabs(g, s, R, cols, 1500, 34, 5, 0.6);
  if (spark) dabs(g, s, R, spark, 420, 13, 2.4, 1);
})));
const sand = () => once('sand', () => wrap(canvasTex(1024, (g, s) => {
  const R = rng(9); g.fillStyle = '#f8e4c4'; g.fillRect(0, 0, s, s);
  dabs(g, s, R, ['#ffe6d0', '#e0a898', '#fff2e4', '#d9b8c0'], 1800, 30, 6, 0.4); dabs(g, s, R, ['#8a6a70', '#fff8f0'], 1600, 3, 2.4, 0.8);
  g.strokeStyle = 'rgba(160,100,110,.3)'; g.lineWidth = 7;
  for (let j = 0; j < 12; j++) { g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, j * s / 12 + Math.sin(x / s * TAU * 3 + j) * 16); g.stroke(); }
})));
const canvasCloth = () => once('cloth', () => wrap(canvasTex(1024, (g, s) => {
  const R = rng(11); g.fillStyle = '#c8d4d8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9; i++) { const x = R() * s, w = 60 + R() * 110, q = g.createLinearGradient(x - w, 0, x + w, w * 0.6); q.addColorStop(0, 'rgba(60,90,120,0)'); q.addColorStop(0.45, 'rgba(60,90,120,.3)'); q.addColorStop(0.6, 'rgba(255,255,250,.45)'); q.addColorStop(1, 'rgba(255,255,250,0)'); g.fillStyle = q; g.fillRect(x - w, 0, w * 2, s); }
  g.lineWidth = 2; g.strokeStyle = 'rgba(40,70,100,.18)'; for (let i = 0; i < s; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
  g.lineWidth = 5; g.strokeStyle = 'rgba(50,80,110,.6)'; for (let x = s / 8; x < s; x += s / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); }
  g.fillStyle = 'rgba(184,88,80,.55)'; g.fillRect(0, s * 0.47, s, s * 0.06);
  g.strokeStyle = '#6a4a38'; g.lineWidth = 8; g.lineCap = 'round'; for (let x = 40; x < s; x += 256) for (const y of [s * 0.2]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y + 30, x + 4, y + 62); g.stroke(); }
})));

// 帆の足場の布。ふくらんだ縫い合わせ、継ぎ布、帆綱
const sailCloth = () => once('sailtop', () => canvasTex(1024, (g, s) => {
  const R = rng(11); g.fillStyle = '#e4e0d0'; g.fillRect(0, 0, s, s);
  const bulge = (y) => Math.sin(y / s * Math.PI) * 90;
  for (let i = 0; i < 6; i++) {
    const x = i * s / 6, w = s / 6, q = g.createLinearGradient(x, 0, x + w, 0);
    q.addColorStop(0, 'rgba(50,80,110,.6)'); q.addColorStop(0.32, 'rgba(255,252,232,.75)'); q.addColorStop(0.62, 'rgba(255,240,205,.25)'); q.addColorStop(1, 'rgba(50,80,110,.45)');
    g.save(); g.beginPath(); for (let y = 0; y <= s; y += 32) g.lineTo(x - bulge(y), y); for (let y = s; y >= 0; y -= 32) g.lineTo(x + w - bulge(y), y); g.clip(); g.translate(-bulge(s / 2), 0); g.fillStyle = q; g.fillRect(x - 100, 0, w + 200, s); g.restore();
    g.strokeStyle = 'rgba(70,60,60,.75)'; g.lineWidth = 7; g.beginPath(); for (let y = 0; y <= s; y += 32) g.lineTo(x - bulge(y), y); g.stroke();
  }
  const v = g.createRadialGradient(s * 0.45, s / 2, s * 0.15, s / 2, s / 2, s * 0.72); v.addColorStop(0, 'rgba(255,230,180,.2)'); v.addColorStop(1, 'rgba(20,50,80,.6)'); g.fillStyle = v; g.fillRect(0, 0, s, s);
  for (const [x, y, w, h, a, c] of [[180, 230, 180, 150, 0.2, '#c8765c'], [640, 150, 150, 130, -0.3, '#7ea4ac'], [760, 660, 200, 150, 0.15, '#d8ac6c'], [300, 720, 130, 160, -0.18, '#a89cb4'], [500, 420, 100, 90, 0.4, '#c89078']]) {
    g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = 0.85; g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.globalAlpha = 1; g.setLineDash([16, 12]); g.lineWidth = 6; g.strokeStyle = '#4a3428'; g.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); g.restore();
  }
  g.lineCap = 'round';
  for (const y0 of [s * 0.3, s * 0.72]) {
    g.strokeStyle = 'rgba(150,70,60,.6)'; g.lineWidth = 16; g.beginPath(); g.moveTo(0, y0 - 40); g.quadraticCurveTo(s / 2, y0 + 70, s, y0 - 40); g.stroke();
    g.strokeStyle = '#5a4030'; g.lineWidth = 7; for (let x = 60; x < s; x += 90) { const y = y0 - 40 + 220 * (x / s) * (1 - x / s); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y + 20, x + 8 + R() * 10, y + 46); g.stroke(); }
  }
  g.strokeStyle = '#8a6440'; g.lineWidth = 30; g.strokeRect(10, 10, s - 20, s - 20); g.strokeStyle = 'rgba(255,230,190,.6)'; g.setLineDash([14, 20]); g.lineWidth = 8; g.strokeRect(10, 10, s - 20, s - 20); g.setLineDash([]);
}));
// 足場の uv (横 0..3、幅 ±1.25) に 1 枚で敷く
const sailFloorTex = () => once('sailfloor', () => { const t = sailCloth().clone(); t.repeat.set(1 / 3, 1 / 2.5); t.offset.set(0, 0.5); t.anisotropy = 8; return t; });
const sailSkin = () => once('sailskin', () => phys({ map: sailCloth(), vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: lin('#ffdcb0'), emissiveMap: sailCloth(), emissiveIntensity: 0.16 }));
// (u, s) の式から布を張る
function drape(nu, ns, f) {
  const g = new THREE.PlaneGeometry(1, 1, nu, ns), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const [x, y, z, k] = f(uv.getX(i), uv.getY(i)); p.setXYZ(i, x, y, z); col.set([k, k, k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, sailSkin()); o.receiveShadow = true; return o;
}
// 足場を「傾いた帆の上」に見せる、奥の帆のふくらみ・手前に垂れる裾・帆桁と綱
function sailRig(kit, list, out) {
  const top = (u) => [-31.6 + 13.2 * u, 3.9 - Math.sin(u * Math.PI) * 0.55 + u * 0.5, -27.6 - Math.sin(u * Math.PI) * 0.5];
  const back = (u, v) => {
    const t = top(u), b = Math.sin(v * Math.PI);
    return [-31 + 12 * u + (t[0] - (-31 + 12 * u)) * v, -0.2 + (t[1] + 0.2) * v * v * 0.55 + (t[1] + 0.2) * v * 0.45, -25.1 + (t[2] + 25.1) * v - b * (0.5 + 1.3 * Math.sin(u * Math.PI)), 0.72 + 0.28 * Math.abs(Math.sin(u * Math.PI * 3)) * b + 0.1 * v];
  };
  // 雲の坂からは手前をふさぐので、そこでは奥の帆を畳む
  const up = new THREE.Group(), rig = []; up.add(drape(48, 14, back)); out.push(up);
  kit.anim.push((t, w) => { up.visible = w.ball.z > -30; });
  const skirt = (from, to, nx, nz) => out.push(drape(60, 6, (u, v) => {
    const sc = Math.sqrt(Math.abs(Math.sin(u * Math.PI * 3))), o = Math.sin(v * Math.PI * 0.55) * (0.22 + 0.1 * sc);
    return [from[0] + (to[0] - from[0]) * u + nx * o, -0.17 - v * (0.75 + 0.45 * sc * v), from[1] + (to[1] - from[1]) * u + nz * o, 0.82 - 0.5 * v + 0.12 * sc];
  }));
  skirt([-31, -15], [-19, -15], 0, 1); skirt([-19, -15], [-19, -25], 1, 0);
  const line = (f, n, r, c) => { for (let i = 0; i < n; i++) list.push(stick(f(i / n), f((i + 1) / n), r, c, 8)); };
  const upper = (f, n, r, c) => { for (let i = 0; i < n; i++) rig.push(stick(f(i / n), f((i + 1) / n), r, c, 8)); };
  upper(top, 12, 0.17, '#7a4a34');
  upper((u) => back(u, 0.52).slice(0, 3), 16, 0.035, '#d8c49c');
  for (const u of [0, 0.25, 0.5, 0.75, 1]) upper((v) => back(u, v).slice(0, 3), 8, 0.03, '#d8c49c');
  for (let i = 1; i < 12; i++) rig.push(tint(at(new THREE.TorusGeometry(0.2, 0.035, 3, 8), top(i / 12), [0, Math.PI / 2, 0]), '#e8d4a8'));
  for (let x = -30.4; x < -19; x += 0.9) list.push(tint(at(new THREE.TorusGeometry(0.19, 0.035, 3, 8), [x, -0.17, -14.86], [0, Math.PI / 2, 0]), '#e8d4a8'));
  for (let z = -24.4; z < -15; z += 0.9) list.push(tint(at(new THREE.TorusGeometry(0.15, 0.03, 3, 8), [-18.86, -0.17, z]), '#e8d4a8'));
  list.push(stick([-18.85, -0.17, -25], [-18.85, -0.17, -15], 0.11, '#7a4a34', 10));
  for (const [a, b] of [[[-31.3, 3.5, -25.4], top(0)], [[-31.3, 3.5, -25.4], [-31.2, -0.1, -15]], [[-31.3, 3.5, -25.4], top(0.45)], [[-18.8, 2.6, -25.4], top(1)], [[-18.8, 2.6, -25.4], [-18.9, -0.1, -15]], [top(1), [-17.4, SEA, -27]]]) rig.push(stick(a, b, 0.022, '#e0cca4', 4));
  up.add(joined(rig, M.gloss(), false));
}

// 水に浮く丸太と樽。足場の外まわりをでこぼこにする
function log(list, a, b, r) {
  list.push(stick(a, b, r, '#6c4430', 7));
  const d = V3(...b).sub(V3(...a)).normalize();
  for (const [p, k] of [[a, -1], [b, 1]]) list.push(stick(V3(...p).addScaledVector(d, k * 0.01).toArray(), V3(...p).addScaledVector(d, k * 0.06).toArray(), r * 0.82, '#e0b884', 7));
}
function raftEdges(kit, list, out) {
  const R = rng(53), foam = [], dark = [], spots = [];
  const flat = (g, w, d, p, yaw) => { g.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(yaw).translate(...p)); };
  for (const [x0, z0, x1, z1] of [[-36, -23, -31, -17], [-41, -37, -35, -32]]) {
    for (const [ax, az, bx2, bz, nx, nz] of [[x0, z1, x1, z1, 0, 1], [x1, z0, x1, z1, 1, 0], [x0, z0, x0, z1, -1, 0], [x0, z0, x1, z0, 0, -1]]) {
      const len = Math.hypot(bx2 - ax, bz - az), tx = (bx2 - ax) / len, tz = (bz - az) / len;
      const P = (d, o, y) => [ax + tx * d + nx * o, y, az + tz * d + nz * o];
      log(list, P(-0.3, 0.16, -0.34), P(len * 0.55, 0.22, -0.4), 0.21); log(list, P(len * 0.5, 0.34, -0.55), P(len + 0.4, 0.2, -0.36), 0.2);
      for (let d = 0.25, i = 0; d < len; d += 0.52, i++) {
        const out2 = 0.25 + R() * 0.75;
        if (i % 3 === 1) { const c = P(d, 0.62, -0.62 - R() * 0.25); list.push(orb(0.36, c, ['#8c5634', '#a06a40'][i % 2], nx ? [1, 1, 1.3] : [1.3, 1, 1], 8, 6)); for (const k of [-0.22, 0.22]) list.push(tint(at(new THREE.TorusGeometry(0.33, 0.028, 3, 10), [c[0] + tx * k, c[1], c[2] + tz * k], [0, nx ? 0 : Math.PI / 2, 0]), '#d8c090')); }
        else log(list, P(d, -0.1, -0.56), P(d + (R() - 0.5) * 0.3, out2, -0.62 - R() * 0.2), 0.14 + R() * 0.07);
        spots.push([...P(d, 0.9, SEA), nx, nz]);
        if (i % 2 === 0) { flat(foam, 1.2 + R(), 1.2 + R(), P(d, 0.85, SEA + 0.07 + R() * 0.03), R() * TAU); flat(dark, 2.6, 2.2, P(d, 2.1, SEA + 0.04), 0.6); }
      }
    }
  }
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; spots.push([-38.4 + Math.cos(a) * 3.2, SEA, -20 + Math.sin(a) * 3.2, Math.cos(a), Math.sin(a)]); flat(foam, 1.3 + R(), 1.3 + R(), [-38.4 + Math.cos(a) * 3, SEA + 0.08 + R() * 0.03, -20 + Math.sin(a) * 3], R() * TAU); }
  const sheet = (l, color, a, add) => { const m = soft(color, a); if (!add) m.blending = THREE.NormalBlending; const o = fx(new THREE.Mesh(mergeGeometries(l), m)); o.frustumCulled = false; out.push(o); };
  sheet(dark, '#021820', 0.75, false); sheet(foam, '#c8fff0', 0.75, true);
  // 寄せては砕けるしぶき
  const N = spots.length * 4, spray = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#e4fff8', transparent: true, opacity: 0.85, depthWrite: false }), N)), dot = new THREE.Object3D();
  spray.frustumCulled = false; out.push(spray);
  kit.anim.push((t) => {
    for (let i = 0; i < N; i++) {
      const [x, y, z, nx, nz] = spots[i >> 2], h = Math.abs(Math.sin(i * 12.9)), k = (t * 0.7 + h + (i >> 2) * 0.37) % 1;
      dot.position.set(x + nx * (k - 0.6) * 0.5 + Math.sin(i * 4.1) * 0.25, y + Math.sin(k * Math.PI) * (0.25 + h * 0.75), z + nz * (k - 0.6) * 0.5 + Math.cos(i * 6.7) * 0.25);
      dot.scale.setScalar((0.03 + h * 0.06) * (1 - k * 0.7)); dot.updateMatrix(); spray.setMatrixAt(i, dot.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  });
}

// 雲の床。やわらかいむらと、ほどける縁
const blot = (g, x, y, r, rgb, a, s) => { for (const [ox, oy] of [[0, 0], [-s, 0], [s, 0]]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } };
const cloudTex = () => once('cloudtex', () => wrap(canvasTex(512, (g, s) => {
  const R = rng(61); g.fillStyle = '#f6d8d4'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) blot(g, R() * s, R() * s, 20 + R() * 60, ['255,250,232', '255,226,190', '232,150,172', '164,170,218'][i % 4], 0.35 + R() * 0.4, s);
})));
const cloudEdge = () => once('cloudedge', () => {
  const t = canvasTex(512, (g, s) => {
    const R = rng(67), q = g.createLinearGradient(0, 0, 0, s);
    for (const [k, v] of [[0, 0], [0.12, 40], [0.3, 225], [0.7, 225], [0.88, 40], [1, 0]]) q.addColorStop(k, `rgb(${v},${v},${v})`);
    g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) { const top = i % 2, y = s * (top ? 0.16 : 0.84) + (R() - 0.5) * s * 0.3; blot(g, R() * s, y, 12 + R() * 34, i % 4 < 2 ? '255,255,255' : '0,0,0', 0.5, s); }
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(1, 1 / 1.15); t.offset.set(0, 0.5); return t;
});
// ちぎれ雲の 1 枚
const wisp = () => once('wisp', () => canvasTex(256, (g, s) => {
  const R = rng(73);
  for (let i = 0; i < 90; i++) { const a = R() * TAU, d = Math.sqrt(R()) * s * 0.33, r = 10 + R() * 30, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d * 0.55; blot(g, x, y, Math.min(r, s / 2 - Math.abs(x - s / 2), s / 2 - Math.abs(y - s / 2)), '255,255,255', 0.16 + R() * 0.3, 1e4); }
}));
function clouds(out) {
  const R = rng(79), path = [[-38.2, -0.09, -36.6, 1.9], [-38.8, 0.3, -39.5, 2.2], [-40.8, 1.0, -43, 2.4], [-42, 1.55, -47.2, 2.2]];
  const layers = [['#fff6e4', 0.95, []], ['#f49cb0', 0.62, []], ['#a49cdc', 0.42, []]];
  const card = (i, w, h, p, lie) => {  const g = new THREE.PlaneGeometry(w, h); if (lie) g.rotateX(-Math.PI / 2).rotateY(Math.PI / 4 + (R() - 0.5) * 0.9); else g.applyQuaternion(FACING); layers[i][2].push(g.translate(...p)); };
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) {
    const u = (i + R()) / 9, [x, y, z, hw] = path[k].map((v, n) => v + (path[k + 1][n] - v) * u);
    for (const s of [-1, 1]) {
      card(0, 2 + R() * 1.6, 1.6 + R(), [x + s * (hw + 0.1 + R() * 0.5), y - 0.05 - R() * 0.2, z + (R() - 0.5)], true);
      card(1, 2.6 + R() * 2, 1.7 + R(), [x + s * (hw + 0.5 + R()), y - 0.6 - R() * 0.4, z + (R() - 0.5) * 2], false);
      if (i % 2) card(2, 4 + R() * 2.5, 2 + R(), [x + s * (hw + 1 + R() * 1.6), y - 1.35 - R() * 0.4, z + (R() - 0.5) * 2], false);
    }
  }
  for (let i = 0; i < 80; i++) { const x = -68 + R() * 56, z = -30 - R() * 28, w = 3 + R() * 6; if (Math.abs(x + 42) > 7 && Math.hypot(x + 55, z + 66) > 10) card(i % 3, w, w * 0.28, [x, SEA + 0.25 + R() * 0.5, z], false); }
  for (const [color, a, list] of layers) { const o = fx(new THREE.Mesh(mergeGeometries(list), new THREE.MeshBasicMaterial({ map: wisp(), color, opacity: a, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }))); o.frustumCulled = false; o.renderOrder = 2; out.push(o); }
}

const paintMat = (map, o = {}) => phys({ map, bumpMap: map, bumpScale: 2, roughness: 0.6, vertexColors: true, ...o });
const glowing = (map, color, k, o) => paintMat(map, { emissive: lin(color), emissiveMap: map, emissiveIntensity: k, ...o });
const FLOOR = {
  main: () => paintMat(cobble(), { roughness: 0.55, clearcoat: 0.3 }),
  table: () => paintMat(planks('dock', '#7a4a38', ['#a86a48', '#b87a50', '#96603e'], '#3a2018', 21), { roughness: 0.45, clearcoat: 0.4 }),
  moonpath: () => glowing(ripples('moon', '#587490', ['#98b8d0', '#d0e4ee', '#2a4664', '#f0fcff'], 31, ['#ffffff', '#f0fcff']), '#d8f4ff', 0.95, { roughness: 0.3, metalness: 0, bumpScale: 1.2 }),
  foam: () => glowing(ripples('foam', '#0d4a4c', ['#1b7d74', '#4fc2a8', '#063034', '#2a9a8a'], 41, ['#d8fff0', '#a8f0dc']), '#38c8b0', 0.75, { roughness: 0.55 }),
  leaf: () => glowing(ripples('crest', '#2f7c78', ['#8ad8c4', '#d8fff0', '#1a5a60'], 43, ['#ffffff']), '#4ab8a0', 0.3, { roughness: 0.3 }),
  sail: () => paintMat(sailFloorTex(), { roughness: 0.45, clearcoat: 0.4, side: THREE.DoubleSide, emissive: lin('#ffdcb0'), emissiveMap: sailFloorTex(), emissiveIntensity: 0.06 }),
  lawn: () => paintMat(planks('raft', '#4a2c24', ['#7a4a34', '#8a5a3a', '#6a3c2c'], '#1a0c08', 51), { roughness: 0.3, clearcoat: 0.6 }),
  mast: () => paintMat(planks('mast', '#5a3428', ['#9a6440', '#8a5436'], '#2a140c', 53), { roughness: 0.35, clearcoat: 0.5 }),
  dawncloud: () => glowing(cloudTex(), '#ffe0c8', 0.22, { roughness: 0.9, bumpScale: 0, alphaMap: cloudEdge(), transparent: true, depthWrite: false }),
  petal: () => paintMat(sand(), { roughness: 0.85, bumpScale: 3 }),
};
const SIDE = { main: '#8a86a0', table: '#4a2a1c', moonpath: '#22346a', foam: '#06343a', leaf: '#1a5a60', sail: '#5a787c', lawn: '#2e1a12', mast: '#3a2014', dawncloud: '#e8a0a8', petal: '#b88090' };

// ───── 物を組む道具。同じ材質はまとめて 1 回で描く
function tint(g, color) {
  const c = lin(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const at = (g, p, rot) => { if (rot) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); g.translate(...p); return g; };
const bx = (w, h, d, p, c, rot) => tint(at(new THREE.BoxGeometry(w, h, d), p, rot), c);
const pole = (r0, r1, h, p, c, n = 10, rot) => tint(at(new THREE.CylinderGeometry(r0, r1, h, n), p, rot), c);
const orb = (r, p, c, s = [1, 1, 1], n = 12, m = 8) => { const g = new THREE.SphereGeometry(r, n, m); g.scale(...s); return tint(at(g, p), c); };
const stick = (a, b, r, c, n = 6) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return tint(g, c); };
const M = {
  matte: () => once('matte', () => phys({ vertexColors: true, roughness: 0.75 })),
  gloss: () => once('gloss', () => phys({ vertexColors: true, roughness: 0.25, clearcoat: 0.8 })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
};
const joined = (list, m, cast = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = cast; o.receiveShadow = true; return o; };
const soft = (color, a) => new THREE.MeshBasicMaterial({ map: once('soft', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); })), color, opacity: a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const FACING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V3(1, 0.6, 1), V3(), V3(0, 1, 0)));
const halo = (c, a, r, p = [0, 0, 0]) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), soft(c, a))); o.quaternion.copy(FACING); o.position.set(...p); return o; };
const pool = (c, a, w, d, p) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), soft(c, a))); o.position.set(...p); return o; };

// 風をはらんだ帆。裏の光が透けるので、縁ほど暗く
function sail(w, h, belly, warm) {
  const g = new THREE.PlaneGeometry(w, h, 10, 10), p = g.attributes.position, col = new Float32Array(p.count * 3), a = lin(warm[0]), b = lin(warm[1]);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5, k = Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.85 + 0.2);
    p.setZ(i, k * belly); p.setX(i, p.getX(i) * (1 - 0.12 * v));
    const c = a.clone().lerp(b, clamp(k * 1.1 - (Math.round(u * 6) % 2) * 0.08, 0, 1)); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, once('sailcloth', () => phys({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: lin('#ffffff'), emissiveIntensity: 0 })));
}

// ───── 帆船（乗ると沖へ出る）
function ship(m, kit) {
  const g = new THREE.Group(), list = [], hw = m.hw, hd = m.hd;
  const deck = new THREE.BoxGeometry(hw * 2, 0.14, hd * 2); deck.translate(0, -0.08, 0);
  const uv = deck.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * hw / 2, uv.getY(i) * hd / 2);
  tint(deck, '#ffffff'); const d = new THREE.Mesh(deck, FLOOR.table()); d.receiveShadow = true; g.add(d);
  // 船体。上から下へ細くなる
  const hull = new THREE.CylinderGeometry(1, 0.55, 1.35, 40, 4), p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), c = Math.cos(a), s = Math.sin(a), r = Math.hypot(x, z);
    const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.62), sz = Math.sign(s) * Math.pow(Math.abs(s), 0.5);
    p.setXYZ(i, r * sx * (hw + 0.55 + (c < -0.5 ? (-c - 0.5) * 1.7 : 0)), y - 0.83, r * sz * (hd + 0.18));
  }
  hull.computeVertexNormals(); list.push(tint(hull, '#6a2c30'));
  for (const [dy, c] of [[-0.2, '#e8b860'], [-0.55, '#3a1a20']]) { const s = 1 + dy * 0.1; for (const sz of [-1, 1]) list.push(bx(hw * 2 * s, 0.08, 0.08, [0, dy, sz * (hd + 0.12) * s], c)); }
  list.push(stick([-hw - 0.6, -0.2, 0], [-hw - 2.3, 0.55, 0], 0.07, '#8a5a38'));
  // 奥の舷に立つ帆柱 2 本
  for (const [x, h] of [[-1.2, 4.4], [1.35, 3.6]]) {
    list.push(pole(0.08, 0.12, h, [x, h / 2, -hd - 0.05], '#8a5a38'), stick([x - 1, h - 0.35, -hd - 0.05], [x + 1, h - 0.35, -hd - 0.05], 0.045, '#8a5a38'), orb(0.1, [x, h + 0.05, -hd - 0.05], '#f0c860'));
    const s = sail(1.9, h - 1.5, -0.55, ['#b86a58', '#ffe4b0']); s.position.set(x, h / 2 + 0.3, -hd - 0.12); s.castShadow = true; g.add(s);
    list.push(stick([x, h, -hd - 0.05], [x > 0 ? hw + 0.4 : -hw - 2.2, 0.2, -hd + 0.2], 0.012, '#3a2018', 4));
  }
  const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 6).rotateZ(-Math.PI / 2).translate(0.45, 0, 0), phys({ color: '#d8435a', roughness: 0.6 })); pennant.position.set(-1.2, 4.55, -hd - 0.05); g.add(pennant);
  const lamps = [];
  for (const x of [-hw + 0.15, hw - 0.15]) for (const z of [-hd + 0.12]) { list.push(pole(0.04, 0.05, 0.7, [x, 0.35, z], '#c89848')); lamps.push(orb(0.13, [x, 0.78, z], '#ffd890', [1, 1.2, 1])); g.add(halo('#ffb860', 0.55, 0.9, [x, 0.8, z])); }
  g.add(joined(list, M.gloss()), joined(lamps, M.glow(), false));
  // 四方の舷。開いた側は下がる
  const doors = {};
  for (const [k, x, z, w, dz] of [['s', 0, hd, hw * 2, 0], ['n', 0, -hd, hw * 2, 0], ['w', -hw, 0, 0, hd * 2], ['e', hw, 0, 0, hd * 2]]) {
    const l = [], len = w || dz, n = Math.round(len * 2);
    for (let i = 0; i <= n; i++) { const q = -len / 2 + len * i / n; l.push(pole(0.035, 0.035, 0.34, [w ? q : 0, 0.17, w ? 0 : q], '#e8c890', 6)); }
    l.push(bx(w || 0.09, 0.07, dz || 0.09, [0, 0.36, 0], '#8a3c34'));
    const o = joined(l, M.gloss()); o.position.set(x, 0, z); g.add(o); doors[k] = o;
  }
  const wake = pool('#ffe8c0', 0.35, 5, 3.4, [hw + 2.2, SEA + 0.05, 0]); g.add(wake);
  kit.anim.push((t) => {
    g.position.set(m.px, m.py + Math.sin(t * 1.4) * 0.015, m.pz);
    pennant.rotation.y = Math.sin(t * 3) * 0.3;
    for (const [k, o] of Object.entries(doors)) o.position.y += ((m.open.includes(k) ? -0.45 : 0) - o.position.y) * 0.15;
    wake.visible = !!m.going;
  });
  return g;
}

// 尾びれ。三日月の形
function fluke(w, c) {
  const h = new THREE.Shape();
  h.moveTo(0, 0); h.quadraticCurveTo(w * 0.45, w * 0.5, w, w * 0.62); h.quadraticCurveTo(w * 0.55, w * 0.12, 0, w * 0.3); h.quadraticCurveTo(-w * 0.55, w * 0.12, -w, w * 0.62); h.quadraticCurveTo(-w * 0.45, w * 0.5, 0, 0);
  return tint(new THREE.ExtrudeGeometry(h, { depth: w * 0.08, bevelEnabled: false, curveSegments: 10 }), c);
}
function dolphin(m, kit) {
  const g = new THREE.Group(), body = new THREE.Group(), list = [];
  // 背を丸めた胴
  for (let i = 0; i <= 14; i++) { const u = i / 14, x = -0.52 + u * 1.02, y = 0.08 + Math.sin(u * Math.PI) * 0.16, r = 0.05 + Math.sin(Math.min(1, u * 0.9 + 0.08) * Math.PI) * 0.2; list.push(orb(r, [x, y, 0], '#3c5c9c', [1.35, 1, 0.92], 14, 10), orb(r * 0.82, [x, y - r * 0.3, 0], '#d8e4f8', [1.3, 0.85, 0.95], 10, 8)); }
  list.push(stick([0.52, 0.11, 0], [0.82, 0.08, 0], 0.045, '#3c5c9c'));
  for (const z of [-0.15, 0.15]) list.push(orb(0.03, [0.44, 0.17, z], '#081020'));
  const fin = new THREE.ConeGeometry(0.13, 0.34, 8); fin.scale(1, 1, 0.22); list.push(tint(at(fin, [-0.04, 0.5, 0], [0, 0, 0.7]), '#2c4884'));
  const tail = fluke(0.3, '#2c4884'); tail.rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(-0.48, 0.09, 0); list.push(tail);
  for (let i = 0; i < list.length; i++) if (list[i].index) list[i] = list[i].toNonIndexed();
  body.add(joined(list, M.gloss())); g.add(body); g.add(pool('#c8dcff', 0.5, 1.6, 1.6, [0, 0.03, 0]));
  let face = 0;
  kit.anim.push((t, w) => {
    g.position.set(m.px, m.py, m.pz);
    if (Math.hypot(m.vx || 0, m.vz || 0) > 0.1) face = Math.atan2(-m.vz, m.vx);
    body.rotation.y += Math.atan2(Math.sin(face - body.rotation.y), Math.cos(face - body.rotation.y)) * 0.12;
    body.rotation.z = Math.sin(w.t * 4) * 0.12; body.position.y = Math.sin(w.t * 4 + 1) * 0.05;
  });
  return g;
}
function bollard(m) {
  const g = new THREE.Group();
  const list = [pole(m.r * 0.72, m.r * 0.92, m.tall - 0.12, [0, (m.tall - 0.12) / 2, 0], '#4a3038', 16), orb(m.r, [0, m.tall - 0.12, 0], '#5a3a44', [1, 0.55, 1], 16, 10), tint(at(new THREE.TorusGeometry(m.r * 0.86, 0.06, 8, 20), [0, 0.18, 0], [Math.PI / 2, 0, 0]), '#e8c088'), tint(at(new THREE.TorusGeometry(m.r * 0.82, 0.06, 8, 20), [0, 0.28, 0], [Math.PI / 2, 0, 0]), '#d8a870')];
  g.add(joined(list, M.gloss())); g.position.set(m.x, m.y, m.z); return g;
}
// 大波の頂。泡の渦が玉を打ち上げる
function wavecrest(m, kit) {
  const g = new THREE.Group(), list = [], R = rng(71);
  for (let i = 0; i < 90; i++) { const a = i * 0.29, r = 0.15 + i / 90 * 0.72; list.push(orb(0.04 + R() * 0.06, [Math.cos(a) * r, 0.02, Math.sin(a) * r], i % 3 ? '#e8fff6' : '#8ae8cc', [1, 0.45, 1], 7, 5)); }
  const swirl = joined(list, M.glow(), false), glow = halo('#80ffd8', 0.5, 1.4, [0, 0.3, 0]); g.add(swirl, glow);
  g.add(tintedCurl()); g.position.set(m.x, m.y, m.z);
  kit.anim.push((t, w) => { const k = w.t - m.hit < 0.6 ? 1 : 0; swirl.rotation.y = -t * (k ? 14 : 1.6); swirl.position.y = k * 0.25; glow.material.opacity = 0.3 + k * 0.6 + Math.sin(t * 4) * 0.12; });
  return g;
}
// 打ち上げ台の手前に巻く小さな波がしら
function tintedCurl() {
  const g = new THREE.TorusGeometry(0.8, 0.28, 12, 36, Math.PI * 1.25);
  const o = new THREE.Mesh(tint(g, '#3fb89c'), M.gloss()); o.position.set(0.75, -0.25, 0); o.rotation.set(0, Math.PI / 2, -0.3); o.scale.set(1, 0.7, 0.6); return o;
}
// 樽を組んだ丸いいかだ
function barrelraft(m, kit) {
  const g = new THREE.Group(), list = [];
  const top = new THREE.CylinderGeometry(m.r, m.r, 0.14, 48); top.translate(0, -0.08, 0);
  const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.2, uv.getY(i) * 1.2);
  const d = new THREE.Mesh(tint(top, '#ffffff'), FLOOR.lawn()); d.receiveShadow = true; g.add(d);
  list.push(tint(at(new THREE.TorusGeometry(m.r - 0.08, 0.07, 8, 64), [0, -0.01, 0], [Math.PI / 2, 0, 0]), '#e0c490'), tint(at(new THREE.TorusGeometry(m.r * 0.45, 0.04, 8, 48), [0, 0, 0], [Math.PI / 2, 0, 0]), '#e0c490'));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU, p = [Math.cos(a) * (m.r + 0.08), -0.66 - (i % 2) * 0.16, Math.sin(a) * (m.r + 0.08)];
    for (const [da, len] of [[0.3, 0.75], [0.48, 0.4]]) log(list, [Math.cos(a + da) * (m.r - 0.6), -0.4, Math.sin(a + da) * (m.r - 0.6)], [Math.cos(a + da) * (m.r + len), -0.52, Math.sin(a + da) * (m.r + len)], 0.15);
    list.push(orb(0.48, p, '#8a5030', [1.35, 1, 1], 14, 10));
    for (const q of [-0.35, 0.35]) list.push(tint(at(new THREE.TorusGeometry(0.42, 0.035, 6, 20), [p[0] + q * Math.cos(a), p[1], p[2] + q * Math.sin(a)], [0, -a + Math.PI / 2, 0]), '#2a2028'));
  }
  g.add(joined(list, M.gloss())); g.position.set(m.x, m.y, m.z);
  kit.anim.push(() => { g.rotation.y = m.yaw; });
  return g;
}
const MOVER = { ship, dolphin, bollard, wavecrest, barrelraft };

// ───── 手すりは、杭にたわんだ綱
function rails(list, kit) {
  const posts = [], rope = [], seen = new Set();
  for (const q of list) {
    const c = V3(...q.c), u = V3(...q.u).multiplyScalar(q.e[0]), a = c.clone().sub(u), b = c.clone().add(u);
    for (const p of [a, b]) p.y -= q.e[1];
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const tone = z < -46 ? ['#d8b0b8', '#fff0e0'] : z < -15 ? ['#4a2a20', '#d8c090'] : z < 5 ? ['#1a5a58', '#c8f0e0'] : x < 8 ? ['#8a9ac8', '#e8eeff'] : ['#6a3c34', '#f0d098'];
    const n = Math.max(1, Math.round(a.distanceTo(b) / 1.3));
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n), k = p.toArray().map((v) => v.toFixed(1)).join();
      if (!seen.has(k)) { seen.add(k); posts.push(pole(0.055, 0.075, 0.46, [p.x, p.y + 0.2, p.z], tone[0], 7), orb(0.085, [p.x, p.y + 0.46, p.z], tone[1], [1, 1, 1], 8, 6)); }
      if (i < n) { const r = a.clone().lerp(b, (i + 1) / n), mid = p.clone().lerp(r, 0.5); mid.y += 0.24; p.y += 0.36; r.y += 0.36; rope.push(stick(p.toArray(), mid.toArray(), 0.028, tone[1], 5), stick(mid.toArray(), r.toArray(), 0.028, tone[1], 5)); }
    }
  }
  const g = new THREE.Group(); if (posts.length) g.add(joined(posts, M.gloss()), joined(rope, M.matte())); return g;
}

// ───── 景色
const hooks = {};
function house(list, lit, x, z, w, h, d, wall, roof, R) {
  list.push(bx(w, h, d, [x, h / 2 - 0.2, z], wall));
  const cone = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); cone.rotateY(Math.PI / 4); cone.scale(w * 1.14, 0.55 + R() * 0.5, d * 1.14);
  cone.computeBoundingBox(); cone.translate(x, h - 0.2 - cone.boundingBox.min.y, z); list.push(tint(cone, roof));
  if (R() < 0.6) list.push(bx(0.2, 0.55, 0.2, [x + w * 0.25, h + 0.25, z], '#7a4a48'));
  for (let y = 0.5; y < h - 0.5; y += 0.75) for (let i = 0; i < 3; i++) {
    const q = -0.32 + i * 0.32;
    if (R() < 0.65) lit.push(bx(0.16, 0.3, 0.04, [x + q * w, y, z + d / 2 + 0.01], R() < 0.7 ? '#ffd078' : '#ff9a60'), orb(0.08, [x + q * w, y + 0.15, z + d / 2 + 0.01], '#ffd078', [1, 1, 0.2], 8, 5));
    if (R() < 0.45) lit.push(bx(0.04, 0.3, 0.16, [x + w / 2 + 0.01, y, z + q * d], '#e88a58'));
  }
}
// 石の岸壁を海まで下ろし、苔の水ぎわ・綱・網・樽・灯の列で縁を隠す
function quay(list, lit, out) {
  const R = rng(41), glow = [];
  const sides = [[26, 35, 30, 35, 0, 1], [30, 41, 36, 41, 0, 1], [36, 29, 36, 41, 1, 0], [26, 29, 26, 35, -1, 0], [30, 35, 30, 41, -1, 0],
    [4, 35, 10, 35, 0, 1], [10, 29, 10, 35, 1, 0], [4, 29, 4, 35, -1, 0]];
  for (const [x0, z0, x1, z1, nx, nz] of sides) {
    const len = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / len, tz = (z1 - z0) / len, rot = [0, nx ? Math.PI / 2 : 0, 0];
    const P = (d, o, y) => [x0 + tx * d + nx * o, y, z0 + tz * d + nz * o];
    for (let j = 0; j < 4; j++) for (let d = 0; d < len;) {
      let w = Math.min(0.65 + R() * 0.6, len - d); if (len - d - w < 0.35) w = len - d;
      list.push(bx(w - 0.05, 0.37, 0.3 + R() * 0.08, P(d + w / 2, 0.08 + j * 0.05, -0.27 - j * 0.4), [['#eee4d4', '#d8d0d0'], ['#d4cccc', '#bcc0d4'], ['#a4acc8', '#909cbc'], ['#5a7468', '#4a6660']][j][R() < 0.5 ? 0 : 1], rot)); d += w;
    }
    list.push(bx(len + 0.5, 0.1, 0.42, P(len / 2, 0.19, -0.07), '#f6ecdc', rot));
    for (let d = 0.1; d < len; d += 0.34) list.push(orb(0.09 + R() * 0.11, P(d, 0.34, SEA + 0.04 + R() * 0.12), ['#3c6450', '#5c8458', '#2c4c48'][Math.floor(R() * 3)], [1.35, 0.75, 1.35], 5, 3));
    list.push(bx(len, 0.04, 0.12, P(len / 2, 0.5, SEA + 0.03), '#e8ecf8', rot));
    for (let d = 0; d < len - 0.5; d += 1.5) {
      const w = Math.min(1.5, len - d), a = P(d, 0.36, -0.28), m = P(d + w / 2, 0.42, -0.62), b = P(d + w, 0.36, -0.28);
      list.push(stick(a, m, 0.04, '#c8a878', 3), stick(m, b, 0.04, '#c8a878', 3), tint(at(new THREE.TorusGeometry(0.09, 0.028, 3, 8), a, rot), '#4a4458'));
    }
    if (nx >= 0 && nz >= 0) for (let d = 0.7; d < len; d += 1.7) {
      list.push(pole(0.03, 0.045, 0.5, P(d, 0.34, 0.2), '#48405c', 6)); lit.push(orb(0.11, P(d, 0.34, 0.52), '#ffdc98', [1, 1.2, 1], 6, 4));
      glow.push(P(d, 0.34, 0.52));
    }
  }
  // 漁の網
  for (const [x, z, nx, nz] of [[31.5, 41.3, 0, 1], [36.3, 37.5, 1, 0], [27, 35.3, 0, 1], [6.5, 35.3, 0, 1]]) {
    const P = (u, v) => [x + nz * u + nx * (0.08 + v * 0.2), -0.1 - v * (0.95 + 0.25 * Math.sin(u * 2)), z + nx * u + nz * (0.08 + v * 0.2)];
    for (let i = 0; i <= 8; i++) { const u = i * 0.25; list.push(stick(P(u, 0), P(u + 0.5, 1), 0.012, '#6a5a58', 3), stick(P(u + 0.5, 0), P(u, 1), 0.012, '#6a5a58', 3)); }
    for (let i = 0; i <= 5; i++) list.push(orb(0.09, P(i * 0.45, 0), '#c87858', [1, 1, 1], 5, 3));
  }
  // 水ぎわの石段に積んだ樽
  for (const [x, z, nx, nz] of [[34.6, 41.55, 0, 1], [36.55, 39.6, 1, 0], [36.55, 31.2, 1, 0], [28.4, 35.55, 0, 1], [8.6, 35.55, 0, 1]]) {
    list.push(bx(nz ? 2 : 0.8, 0.3, nz ? 0.8 : 2, [x, SEA + 0.12, z], '#c4c0d0'));
    for (let i = 0; i < 3; i++) {
      const q = (i - 1) * 0.55, bxp = x + nz * q, bzp = z + nx * q, y = SEA + 0.52 + (i === 1 ? 0.06 : 0);
      list.push(orb(0.27, [bxp, y, bzp], ['#9a6448', '#7c5868'][i % 2], [1, 1.25, 1], 8, 6));
      for (const k of [-0.15, 0.15]) list.push(tint(at(new THREE.TorusGeometry(0.245, 0.022, 3, 10), [bxp, y + k, bzp], [Math.PI / 2, 0, 0]), '#3c3448'));
    }
  }
  // 灯と、海に落ちるその影
  for (const [x, y, z] of glow) { out.push(halo('#ffb868', 0.5, 0.55, [x, y, z])); const q = pool('#ffc070', 0.55, 0.45, 2.6, [x + 0.95, SEA + 0.06, z + 0.95]); q.rotation.y = Math.PI / 4; out.push(q); }
}
function harbor(kit, out) {
  const list = [], lit = [], R = rng(13);
  const walls = ['#ece2d0', '#aebcdc', '#f6ecda', '#98aad0', '#e0d4d8'], roofs = ['#b4584c', '#60688e', '#486490'];
  list.push(bx(20, 1.4, 6, [33, -0.95, 24.6], '#9498b4'), bx(20, 0.12, 6.3, [33, -0.22, 24.6], '#e4dacc'));
  for (let i = 0; i < 9; i++) { const x = 24.6 + i * 2.05; house(list, lit, x, 25.6 - R() * 0.8, 1.5 + R() * 0.4, 1.4 + R() * 1.6, 1.5, walls[i % 5], roofs[i % 3], R); }
  for (let i = 0; i < 7; i++) house(list, lit, 25.5 + i * 2.6 + R(), 22.6, 1.6, 2.6 + R() * 1.6, 1.3, walls[(i + 2) % 5], roofs[(i + 1) % 3], R);
  // 鐘の塔
  list.push(bx(1.4, 5, 1.4, [23.6, 2.1, 23.6], '#e8e0d0'), bx(1.7, 0.2, 1.7, [23.6, 4.7, 23.6], '#98a4c4'), pole(0.05, 1.05, 1.7, [23.6, 5.65, 23.6], '#a83c48', 8), orb(0.14, [23.6, 6.62, 23.6], '#f0c860'));
  for (const s of [[0, 0.72], [0.72, 0]]) lit.push(bx(s[1] ? 0.04 : 0.4, 0.7, s[1] ? 0.4 : 0.04, [23.6 + s[1], 3.9, 23.6 + s[0]], '#ffd890'));
  // 石段と街灯
  for (let i = 0; i < 3; i++) list.push(bx(10, 0.16, 0.45, [31, -0.1 + i * 0.14, 28.7 - i * 0.45], '#ccc8d4'));
  quay(list, lit, out);
  for (const [x, z] of [[26.6, 28.4], [31.5, 28.0], [36.4, 29.6], [36.4, 34]]) { list.push(pole(0.05, 0.08, 1.7, [x, 0.75, z], '#3a2838')); lit.push(orb(0.16, [x, 1.72, z], '#ffd890')); out.push(halo('#ffb060', 0.6, 1.1, [x, 1.72, z]), pool('#ff9a50', 0.35, 3.2, 3.2, [x, 0.04, z + 0.3])); }
  // 岸の荷
  for (const [x, y, z, s] of [[27, 0.3, 29.5, 0.6], [27.6, 0.25, 29.6, 0.5], [35.4, 0.3, 29.7, 0.6]]) list.push(bx(s, s, s, [x, y, z], '#b87a48', [0, 0.4, 0]), bx(s * 1.05, 0.07, s * 1.05, [x, y, z], '#6a3c28', [0, 0.4, 0]));
  // つないだ小舟と帆柱
  for (const [x, z, a] of [[24.5, 37.5, 0.3], [39, 31, -0.5], [20, 27.5, 0.1]]) {
    list.push(orb(1, [x, SEA + 0.2, z], '#4c5074', [1.3, 0.45, 0.55], 18, 10), bx(1.9, 0.08, 0.7, [x, SEA + 0.52, z], '#e8d8c0'), pole(0.035, 0.05, 2.6, [x - 0.2, SEA + 1.8, z], '#8a5a38'));
    const s = sail(0.9, 1.7, -0.25, ['#98a8d0', '#fff6e0']); s.position.set(x + 0.28, SEA + 2.1, z); s.rotation.y = a; out.push(s);
  }
  out.push(joined(list, M.matte()), joined(lit, M.glow(), false));
  // かくれた楽しみ: 窓辺の猫。玉が寄ると立ち上がって鳴く
  const cat = new THREE.Group(), c = [orb(0.24, [0, 0.2, 0], '#f0a050', [1, 0.9, 1]), orb(0.17, [0, 0.5, 0.05], '#f8b060'), orb(0.09, [0, 0.45, 0.18], '#fff0d8', [1.3, 0.8, 0.8]), stick([-0.2, 0.1, 0], [-0.46, 0.5, 0], 0.05, '#f0a050')];
  for (const s of [-1, 1]) { c.push(tint(at(new THREE.ConeGeometry(0.07, 0.16, 6), [s * 0.11, 0.68, 0.04]), '#d87838'), orb(0.028, [s * 0.07, 0.53, 0.2], '#203040')); }
  cat.add(joined(c, M.matte())); cat.position.set(28.6, 0.35, 28.0); out.push(cat);
  const note = halo('#ffe8a0', 0, 0.8, [28.6, 1.5, 28.1]); out.push(note);
  kit.anim.push((t, w) => { const near = Math.hypot(w.ball.x - 28.6, w.ball.z - 29.6) < 2.4; cat.scale.y += ((near ? 1.45 : 1) - cat.scale.y) * 0.1; cat.rotation.z = near ? Math.sin(t * 9) * 0.08 : 0; note.material.opacity = near ? 0.5 + Math.sin(t * 6) * 0.4 : 0; });
}
function moonSea(kit, out) {
  // 遠い帆影と岩
  const list = [];
  for (const [x, z, s] of [[-42, 24, 1.3], [-10, -30, 1]]) {
    list.push(orb(1, [x, SEA + 0.1, z], '#10183a', [1.8 * s, 0.4 * s, 0.6 * s]), pole(0.05, 0.05, 3 * s, [x, SEA + 1.5 * s, z], '#10183a', 5));
    const sl = sail(1.6 * s, 2.3 * s, 0.3, ['#283868', '#8a9ad0']); sl.position.set(x, SEA + 1.8 * s, z); sl.rotation.y = Math.PI / 4; out.push(sl);
  }
  out.push(joined(list, M.matte(), false));
  // 手紙の入った瓶。近づくと栓が飛んで光る
  const bottle = new THREE.Group();
  bottle.add(joined([orb(0.3, [0, 0, 0], '#6ad8b0', [1.5, 0.9, 0.9]), stick([0.35, 0, 0], [0.75, 0, 0], 0.09, '#6ad8b0')], once('glass', () => phys({ vertexColors: true, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.55 }))));
  bottle.add(joined([pole(0.1, 0.1, 0.55, [0, 0, 0], '#fff0c8', 8, [0, 0, Math.PI / 2])], M.glow(), false));
  const cork = joined([pole(0.1, 0.09, 0.16, [0, 0, 0], '#c89058', 8, [0, 0, Math.PI / 2])], M.matte()), glow = halo('#ffe8a0', 0.25, 0.9); bottle.add(cork, glow);
  bottle.position.set(2.6, SEA + 0.45, 24.2); fx(bottle.children[0]); out.push(bottle);
  kit.anim.push((t, w) => { const near = Math.hypot(w.ball.x - 2.6, w.ball.z - 26.5) < 3.5; bottle.position.y = SEA + 0.45 + Math.sin(t * 1.8) * 0.12; bottle.rotation.set(Math.sin(t) * 0.2, 0.7, 0.3 + Math.sin(t * 1.3) * 0.15); cork.position.set(near ? 1.1 : 0.8, near ? 0.5 + Math.abs(Math.sin(t * 3)) * 0.4 : 0, 0); glow.material.opacity = near ? 0.9 : 0.25; });
  // くじらの尾。月の道の途中でゆっくり上がる
  const whale = new THREE.Group(), stem = new THREE.CylinderGeometry(0.2, 0.55, 2.6, 14); stem.scale(1, 1, 0.7);
  const tail = [tint(at(stem, [0, 0.3, 0]), '#24386c'), fluke(1.7, '#24386c').translate(0, 1.35, -0.07)].map((q) => (q.index ? q.toNonIndexed() : q));
  const tm = joined(tail, M.gloss()); tm.rotation.y = Math.PI / 4; whale.add(tm, pool('#d0e0ff', 0.5, 4, 4, [0, 0.06, 0])); whale.position.set(-17.5, SEA, 21); out.push(whale);
  kit.anim.push((t, w) => { const up = w.ball.x < 3 ? ease(29, 25, w.ball.z) * ease(9, 14, w.ball.z) : 0; tm.position.y = -3 + up * 3.2 + Math.sin(t) * 0.1; tm.rotation.x = Math.sin(t * 0.8) * 0.25; whale.visible = up > 0.03; });
}
function storm(kit, out) {
  const main = waveMesh(-17.6, 8, -15, 7.2, 3); out.push(main);
  const back = waveMesh(-25, 2, -12, 4, 9); out.push(back);
  // 手前の低いうねり
  const low = waveMesh(-9.2, -16, 2, 0.35, 17); low.scale.x = 1; out.push(low);
  // 通りすぎた大波は、海へ静かに沈む
  let tall = 1;
  kit.anim.push((t, w) => { tall = 1 - 0.86 * ease(-12, -18, w.ball.z); for (const o of [main, low]) { o.scale.y = tall; o.position.y = SEA * (1 - tall); } });
  // 波の中を泳ぐ魚の影
  const fish = joined([orb(0.25, [0, 0, 0], '#02181c', [0.3, 0.8, 1.6]), tint(at(new THREE.ConeGeometry(0.2, 0.3, 4), [0, 0, 0.5], [-Math.PI / 2, 0, 0]), '#02181c')], M.matte(), false), school = new THREE.Group();
  for (let i = 0; i < 6; i++) { const f = fish.clone(); f.position.set(0, (i % 3) * 0.42, i * 0.75 + (i % 2) * 0.3); f.scale.setScalar(0.7 + (i % 3) * 0.15); school.add(f); }
  out.push(school);
  kit.anim.push((t) => { school.position.set(-17.0, -0.1 + Math.sin(t) * 0.2, 6 - (t * 1.6) % 18); school.visible = tall > 0.8; });
}
function wreck(kit, out) {
  const list = [], R = rng(19);
  // 帆柱のかけらと、浮かぶ樽
  const floats = [];
  for (let i = 0; i < 14; i++) {
    const x = -24 - R() * 24, z = i % 2 ? -28 - R() * 5 : -13 + R() * 4, o = new THREE.Group();
    const l = i % 3 ? [orb(0.45, [0, 0, 0], '#8a5030', [1.3, 1, 1]), tint(at(new THREE.TorusGeometry(0.42, 0.035, 6, 20), [0.25, 0, 0], [0, Math.PI / 2, 0]), '#d8c090'), tint(at(new THREE.TorusGeometry(0.42, 0.035, 6, 20), [-0.25, 0, 0], [0, Math.PI / 2, 0]), '#d8c090')] : [stick([-1.2, 0, 0], [1.2, 0.1, 0.3], 0.12, '#6a3c28', 8), bx(0.9, 0.08, 0.5, [0.3, 0.05, 0.5], '#8a5434', [0, 0.6, 0])];
    o.add(joined(l, M.gloss())); o.position.set(x, SEA + 0.15, z); o.rotation.y = R() * TAU; floats.push([o, R() * 9]); out.push(o);
  }
  kit.anim.push((t) => { for (const [o, p] of floats) { o.position.y = SEA + 0.15 + Math.sin(t * 1.5 + p) * 0.15; o.rotation.z = Math.sin(t * 1.1 + p) * 0.2; } });
  // 折れた帆柱と、裂けた帆
  list.push(stick([-33, -1.2, -25.5], [-35.6, 3.8, -26.5], 0.2, '#5a3428', 10), stick([-36.8, 2.3, -26.4], [-33.2, 3.6, -25.8], 0.09, '#5a3428'), stick([-35.6, 3.8, -26.5], [-37.6, -0.2, -23.3], 0.015, '#d8c090', 4));
  const torn = sail(2.8, 2.0, 0.5, ['#3a7a78', '#e8f0d8']); torn.position.set(-35, 1.9, -26.1); torn.rotation.z = -0.3; out.push(torn);
  const beam = once('beam', () => canvasTex(128, (g, s) => { const q = g.createLinearGradient(0, 0, s, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, s, s); }));
  const shafts = [];
  for (let i = 0; i < 7; i++) {
    const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.2 + R() * 2, 16), new THREE.MeshBasicMaterial({ map: beam, color: '#ffd8a0', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })));
    q.position.set(-24 - i * 3 - R() * 2, 4, -27 + R() * 9); q.rotation.set(0, Math.PI / 4, -0.38, 'YXZ'); out.push(q); shafts.push(q);
  }
  kit.anim.push((t) => { shafts.forEach((q, i) => { q.material.opacity = 0.1 + 0.09 * Math.sin(t * 0.7 + i * 2); }); });
  // 帆布を吊る帆げた
  for (const z of [-25.12, -14.86]) list.push(stick([-32, -0.17, z], [-18.5, -0.17, z], 0.15, '#7a4a34', 10));
  sailRig(kit, list, out); raftEdges(kit, list, out);
  // いかだを持ち上げる波と、その間の谷
  out.push(waveMesh(-42.6, -29, -13, 1.3, 33));
  list.push(pole(0.18, 0.22, 5, [-31.3, 1, -25.4], '#6a4030', 12), pole(0.18, 0.22, 4, [-18.8, 0.6, -25.4], '#6a4030', 12));
  out.push(joined(list, M.gloss()));
  out.push(waveMesh(-56, -24, -44, 2.4, 29));
}
function rock(r, p, c, h, R) {
  let g = new THREE.IcosahedronGeometry(r, 4); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const q = g.attributes.position, col = new Float32Array(q.count * 3), a = lin(c), b = lin(c).multiplyScalar(0.55), ph = R() * 9;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i) / r, y = q.getY(i) / r, z = q.getZ(i) / r, k = 1 + 0.16 * Math.sin(x * 3 + ph) * Math.sin(z * 4 + y * 2) + 0.05 * Math.sin((x + y) * 8 + ph);
    q.setXYZ(i, x * r * k, y * r * h * k, z * r * k);
    const m = a.clone().lerp(b, clamp(Math.sin(y * 13 + ph + x) * 0.8 - y * 0.3, 0, 1)); col.set([m.r, m.g, m.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.translate(...p); return g;
}
// 入り江の土台。丸い島の形で、下へすぼまる地層の崖と、上の浜
function island(cx, cz, rx, rz) {
  const g = new THREE.BufferGeometry(), N = 96, rows = [[0, 1.44], [0.93, 1.45], [1, 1.36], [0.99, 1.0], [0.91, 0.92], [0.93, 0.45], [0.82, 0.36], [0.8, -0.2], [0.62, -0.9]];
  const tone = ['#ffe8c8', '#fbdcc0', '#f0c0a8', '#b87888', '#d89c98', '#a86880', '#c08890', '#805878', '#584870'].map(lin), pos = [], col = [], idx = [];
  rows.forEach(([k, y], j) => {
    for (let i = 0; i <= N; i++) {
      const a = i / N * TAU, c = Math.cos(a), n = Math.sin(a), sq = (v) => Math.sign(v) * Math.abs(v) ** 0.45, w = 1 + (j > 1 ? 0.055 * Math.sin(a * 13 + j) + 0.03 * Math.sin(a * 31) : 0.015 * Math.sin(a * 17));
      pos.push(cx + sq(c) * rx * k * w, y, cz + sq(n) * rz * k * w); col.push(tone[j].r, tone[j].g, tone[j].b);
      if (j && i < N) { const q = j * (N + 1) + i, r = q - N - 1; idx.push(r, r + 1, q, q, r + 1, q + 1); }
    }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// 朝日の道の上を迎えに来る小舟と、光る水平線
function welcome(kit, out) {
  const boat = new THREE.Group(), dk = [], lamps = [];
  const hull = new THREE.SphereGeometry(1, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2); hull.scale(1.8, 0.6, 0.6); dk.push(tint(hull, '#2c2038'));
  for (const s of [-1, 1]) dk.push(stick([s * 1.7, -0.05, 0], [s * 2.2, 0.55, 0], 0.07, '#2c2038'));
  dk.push(bx(3.3, 0.08, 1.05, [0, 0, 0], '#4a3048'), pole(0.04, 0.06, 2.8, [0.2, 1.4, 0], '#2c2038', 6));
  dk.push(pole(0.14, 0.26, 0.6, [-0.95, 0.35, 0], '#2c2038', 8), orb(0.17, [-0.95, 0.82, 0], '#2c2038'), stick([-0.9, 0.5, 0], [-0.55, 0.95, 0.1], 0.055, '#2c2038'));
  lamps.push(orb(0.14, [1.5, 0.45, 0], '#ffe8a0'));
  const sl = sail(1.9, 2.3, 0.5, ['#e8807c', '#ffdca0']); sl.position.set(0.25, 1.65, 0); { const q = sl.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) * clamp(0.55 - q.getY(i) / 2.3, 0.04, 1)); } sl.material = once('lit', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
  const shade = []; for (let i = 0; i < 9; i++) shade.push(new THREE.PlaneGeometry(3.8 - i * 0.34, 0.9).rotateX(-Math.PI / 2).translate(Math.sin(i * 2.4) * 0.3, -0.3, 0.7 + i * 2.1));
  boat.add(fx(new THREE.Mesh(mergeGeometries(shade), new THREE.MeshBasicMaterial({ color: '#6a3c58', transparent: true, opacity: 0.55, depthWrite: false, fog: false }))));
  boat.add(joined(dk, once('far', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), false), joined(lamps, M.glow(), false), sl, halo('#ffcc70', 0.9, 1.1, [1.5, 0.45, 0]));
  boat.rotation.y = Math.PI / 4; boat.scale.setScalar(2.1); out.push(boat);
  kit.anim.push((t) => { boat.position.set(-76, SEA + 0.7 + Math.sin(t * 1.3) * 0.07, -92); boat.rotation.z = Math.sin(t * 1.1) * 0.04; });
  // 舟の下の影と、日の道のきらめき
  const R = rng(83), glints = [];
  for (let i = 0; i < 160; i++) { const d = 5 + R() * R() * 38, side = (R() - 0.5) * (1.5 + d * 0.2); glints.push(new THREE.PlaneGeometry(0.5 + R() * 1.4, 0.07 + R() * 0.09).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(-44 - d * 0.707 + side * 0.707, SEA + 0.05, -55 - d * 0.707 - side * 0.707)); }
  const gm = new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), q = fx(new THREE.Mesh(mergeGeometries(glints), gm));
  out.push(q);
  kit.anim.push((t) => { gm.opacity = 0.62 + Math.sin(t * 2.3) * 0.2; });
}
function dawnShore(kit, out) {
  // 波の頭から跳んだ玉が引く、しぶきの尾
  const spray = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#e8fff8', transparent: true, opacity: 0.85, depthWrite: false }), 90)), dot = new THREE.Object3D();
  spray.frustumCulled = false; out.push(spray);
  kit.anim.push((t, w) => {
    const b = w.ball, fly = b.z < -15 && b.z > -26 && b.x < -14 && b.x > -30 && b.y > 0.5;
    spray.visible = fly; if (!fly) return;
    for (let i = 0; i < 90; i++) {
      const u = i / 90, x = -13.6 + (b.x + 13.6) * u, y = 0.3 + (b.y - 0.3) * u + Math.sin(u * Math.PI) * Math.max(0, x + 26) * 0.1, k = Math.sin(i * 7.3);
      dot.position.set(x + k * 0.2, y + Math.sin(i * 3.1) * 0.3 * (1 - u), b.z + Math.cos(i * 5.7) * 0.7 * (1 - u)); dot.scale.setScalar(0.04 + 0.16 * u * (0.5 + 0.5 * Math.abs(k))); dot.updateMatrix(); spray.setMatrixAt(i, dot.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  });
  const list = [], R = rng(23), rocks = [];
  clouds(out);
  // 入り江。奥を岩と傘松で抱く
  rocks.push(island(-42, -53.5, 7.5, 6.2));
  for (let i = 0; i < 26; i++) { const x = -50 + R() * 16, z = -55.4 - R() * 4, off = Math.abs(x - z - 10); if (off > 7) rocks.push(rock(0.5 + R() * 0.9, [x, 1.0, z], ['#584468', '#74506c', '#443a60'][i % 3], 0.8 + R() * 0.6, R)); }
  for (let i = 0; i < 9; i++) if (i > 3) rocks.push(rock(0.5 + R() * 0.6, [-47.6 - R() * 1.4, 1.1, -54 + i * 0.9], ['#74506c', '#584468'][i % 2], 0.8, R));
  const pines = [];
  for (const [x, z, h, lean] of [[-49.4, -54.6, 3.6, 0.9], [-49, -51.6, 2.3, -0.4], [-42, -58, 3, 1], [-39.4, -56.6, 4.4, -0.8], [-36.8, -54.6, 2.6, 0.5]]) {
    const q = [x + lean * 0.3, 1.3 + h * 0.55, z - lean * 0.3], top = [x + lean, 1.3 + h, z - lean];
    pines.push(stick([x, 1.2, z], q, 0.14, '#241c30', 7), stick(q, top, 0.09, '#241c30', 7));
    for (let i = 0; i < 16; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 1.5; pines.push(orb(0.26 + R() * 0.28, [top[0] + Math.cos(a) * d, top[1] + R() * 0.3 - d * 0.22, top[2] + Math.sin(a) * d], '#1c2c38', [1.3, 0.32, 1.3], 8, 5)); }
  }
  out.push(joined(pines, once('shadow', () => new THREE.MeshBasicMaterial({ vertexColors: true })), false));
  welcome(kit, out);
  // 浜の貝と、引き上げた小舟
  for (let i = 0; i < 40; i++) list.push(orb(0.07 + R() * 0.06, [-45.8 + R() * 7.6, 1.55, -54.8 + R() * 7.4], ['#fff4ec', '#ffb8b8', '#e8c8e8'][i % 3], [1.3, 0.35, 1], 8, 5));
  list.push(orb(1, [-47.3, 1.75, -48.6], '#d8787a', [0.6, 0.45, 1.4], 18, 10), bx(0.8, 0.08, 1.9, [-47.3, 2.1, -48.6], '#f8d0a8'));
  for (let i = 0; i < 26; i++) { const a = R() * TAU, sq = (v) => Math.sign(v) * Math.abs(v) ** 0.45; rocks.push(rock(0.2 + R() * 0.55, [-42 + sq(Math.cos(a)) * 7.3, -0.6 + R() * 0.5, -53.5 + sq(Math.sin(a)) * 6], ['#906080', '#c89098'][i % 2], 0.8, R)); }
  out.push(joined(list, M.matte()), joined(rocks, M.matte()));
  // かくれた楽しみ: かにが玉をよけて横歩き
  const crab = new THREE.Group(), cl = [orb(0.22, [0, 0.14, 0], '#e85a58', [1.2, 0.6, 0.9])];
  for (const s of [-1, 1]) { cl.push(orb(0.09, [s * 0.32, 0.2, 0.14], '#f07068'), orb(0.035, [s * 0.08, 0.32, 0.12], '#201820')); for (let i = 0; i < 3; i++) cl.push(stick([s * 0.18, 0.12, -0.12 + i * 0.1], [s * 0.4, 0, -0.16 + i * 0.13], 0.022, '#c84048', 4)); }
  crab.add(joined(cl, M.gloss())); out.push(crab);
  let cx = -40.4;
  kit.anim.push((t, w) => { const near = Math.hypot(w.ball.x - cx, w.ball.z + 50) < 2.5; cx += ((near ? -45 : -40.4) - cx) * 0.02; crab.position.set(cx + Math.sin(t * 1.5) * 0.15, 1.53, -49.8); });
  // かもめ
  const gulls = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(), wings = [-1, 1].map((s) => { const q = joined([orb(0.3, [s * 0.3, 0, 0], '#fff8f4', [1, 0.12, 0.32], 8, 5)], M.glow(), false); g.add(q); return q; });
    g.add(joined([orb(0.1, [0, 0, 0], '#fff8f4', [1, 1, 2], 8, 6)], M.glow(), false)); out.push(g); gulls.push([g, wings, i]);
  }
  kit.anim.push((t, w) => { for (const [g, wings, i] of gulls) { const a = t * 0.25 + i * 0.9; g.position.set(-42 + Math.cos(a) * (4 + i % 3), 4.2 + Math.sin(a * 2 + i) * 0.5 + (i % 4) * 0.4, -51 + Math.sin(a) * (4 + i % 2)); g.rotation.y = -a; wings.forEach((q, s) => { q.rotation.z = (s ? 1 : -1) * Math.sin(t * 6 + i) * 0.5; }); } });
}

// ───── 場面ごとの空気と 3 色
const look = (o) => { const r = {}; for (const [k, v] of Object.entries(o)) r[k] = typeof v === 'string' ? lin(v) : v; return r; };
function mood() {
  let L, cur;
  return (t, w, env) => {
    clock.value = t; const b = w.ball; ballAt.value.set(b.x, b.y, b.z);
    L ||= {
      //            空の上・中・水平線, 海の深・明, 光の筋, 月や日, 高さと大きさ, 視点の低さと見上げ
      dusk: look({ top: '#5878b4', mid: '#c4a4c4', hor: '#ffd8a4', deep: '#34487a', lit: '#c8a8b8', glint: '#ffe0a0', moon: '#ffdc98', moonY: 0.035, moonR: 1.7, path: 0.6, stars: 0, sun: '#ffe6d0', sunI: 1.85, fill: 1.05, haze: '#a8a4c8', far: 70, bloom: 0.25, pitch: 0.42, lift: 3.0, yaw: 1, fov: 31, calm: 1 }),
      voyage: look({ top: '#2a2c68', mid: '#8a5a90', hor: '#f0a080', deep: '#1c2458', lit: '#6a5890', glint: '#ffc8a0', moon: '#ffe8c0', moonY: 0.05, moonR: 2.2, path: 0.55, stars: 0.5, sun: '#e8b8b0', sunI: 2.1, fill: 0.8, haze: '#705890', far: 62, bloom: 0.38, pitch: 0.56, lift: 1.4, yaw: 1, fov: 30, calm: 0.3 }),
      moon: look({ top: '#050a24', mid: '#16286a', hor: '#5a78b8', deep: '#030a24', lit: '#14285c', glint: '#dce8ff', moon: '#f4f6ff', moonY: 0.062, moonR: 2.3, path: 1, stars: 1, sun: '#b8ccff', sunI: 1.9, fill: 0.7, haze: '#1c2c60', far: 80, bloom: 0.55, pitch: 0.42, lift: 2.4, yaw: 1, fov: 30, calm: 0 }),
      storm: look({ top: '#010608', mid: '#062224', hor: '#104a48', deep: '#000a0c', lit: '#08403c', glint: '#6ae8c0', moon: '#c8ffe8', moonY: 0.11, moonR: 2, path: 0.4, stars: 0, sun: '#a8f0d8', sunI: 1.5, fill: 0.55, haze: '#062a2a', far: 55, bloom: 0.45, pitch: 0.44, lift: 2.1, yaw: 0.74, fov: 33, calm: 0 }),
      wreck: look({ top: '#16324c', mid: '#3a7a88', hor: '#ffc898', deep: '#0a2c38', lit: '#3a8088', glint: '#ffd8b0', moon: '#ffd8b8', moonY: 0.03, moonR: 2, path: 0.6, stars: 0.2, sun: '#ffe0b8', sunI: 2.4, fill: 0.95, haze: '#5a8890', far: 60, bloom: 0.4, pitch: 0.66, lift: 0.8, yaw: 1, fov: 30, calm: 0 }),
      dawn: look({ top: '#8c98d8', mid: '#f0a4ac', hor: '#ffe0a0', deep: '#3c4c80', lit: '#e89c94', glint: '#fff0b0', moon: '#fff4c8', moonY: 0.04, moonR: 3.4, path: 1.25, stars: 0, sun: '#ffd8b0', sunI: 1.45, fill: 0.95, haze: '#e8a8a4', far: 80, bloom: 0.34, pitch: 0.25, lift: 3.1, yaw: 1, fov: 22, calm: 0.35 }),
      cloud: look({ top: '#8c98d8', mid: '#f0a4ac', hor: '#ffe0a0', deep: '#3c4c80', lit: '#e89c94', glint: '#fff0b0', moon: '#fff4c8', moonY: 0.04, moonR: 3.4, path: 1.25, stars: 0, sun: '#ffd8b0', sunI: 1.45, fill: 0.95, haze: '#e8a8a4', far: 80, bloom: 0.34, pitch: 0.5, lift: 2.0, yaw: 1, fov: 29, calm: 0.35 }),
    };
    const zone = b.z < -45 ? 'dawn' : b.z < -33 ? 'cloud' : b.z < -15 ? 'wreck' : b.z < 6 && b.x < -8 ? 'storm' : b.x < 10.5 ? 'moon' : b.x < 23.5 ? 'voyage' : 'dusk';
    const T = L[zone], k = cur ? 1 - Math.exp(-env.dt * 1.3) : 1;
    cur ||= Object.fromEntries(Object.entries(T).map(([n, v]) => [n, v.isColor ? v.clone() : v]));
    for (const n of Object.keys(cur)) if (cur[n].isColor) cur[n].lerp(T[n], k); else cur[n] += (T[n] - cur[n]) * k;
    for (const n of ['top', 'mid', 'hor', 'deep', 'lit', 'glint', 'moon']) U[n].value.copy(cur[n]);
    U.moonDir.value.set(-1, cur.moonY * 1.414, -1).normalize(); U.moonSize.value = cur.moonR; U.path.value = cur.path; U.calm.value = cur.calm; U.stars.value = cur.stars;
    center.value.set(b.x, SEA, b.z);
    hooks.sky?.position.set(b.x, b.y, b.z); hooks.sea?.position.set(b.x, SEA, b.z);
    env.sun.color.copy(cur.sun); env.sun.intensity = cur.sunI;
    env.fill.intensity = cur.fill; env.fill.color.copy(cur.mid); env.fill.groundColor.copy(cur.deep);
    env.rim.color.copy(cur.hor);
    env.haze.color.copy(cur.haze); env.haze.near = 8; env.haze.far = cur.far;
    if (env.bloom) env.bloom.strength = cur.bloom;
    const d = env.camera.far - 110;
    env.camera.position.set(1, cur.pitch, cur.yaw).setLength(d); env.camera.lookAt(0, cur.lift, 0);
    env.camera.fov = cur.fov; env.camera.updateProjectionMatrix();
  };
}

export default {
  ground: SEA, dust: [0.18, 0.045, '#fff0d0'],
  floor: Object.fromEntries(Object.keys(FLOOR).map((k) => [k, ['#ffffff', '#f4f4f4']])),
  trim: null, skirt: (w) => (w.cell.mat === 'floor' || w.cell.mat === 'petal' ? 1.4 : 0.36), thick: 0.24,
  mat: (k) => (FLOOR[k] || FLOOR.main)(),
  side: (k) => once('side-' + k, () => phys({ color: SIDE[k] || SIDE.main, roughness: 0.6, side: THREE.DoubleSide, ...(k === 'dawncloud' ? { transparent: true, opacity: 0.18, depthWrite: false } : {}) })),
  rails,
  mover(m, kit) { const f = MOVER[m.skin]; return f ? f(m, kit) : null; },
  goal(G) {
    const g = new THREE.Group(), list = [], R = rng(31);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; list.push(orb(0.13 + (i % 3) * 0.03, [Math.cos(a) * 1.35, 0.05, Math.sin(a) * 1.35], ['#fff0e8', '#ffb0b8', '#ffd8a0'][i % 3], [1.2, 0.5, 1], 9, 6)); }
    g.add(joined(list, M.gloss()), pool('#ffe0b0', 0.45, 3.8, 3.8, [0, 0.04, 0]), halo('#ffd8a0', 0.3, 1.8, [0, 0.9, 0]));
    g.position.set(G.x + G.w / 2, G.h, G.z + G.d / 2); return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), lamps = [], list = [];
    for (const [x, z] of [[c.x + 0.1, c.z + 0.1], [c.x + c.w - 0.1, c.z + c.d - 0.1]]) {
      list.push(pole(0.035, 0.06, 0.5, [x, c.h + 0.24, z], '#c89848', 6), pole(0.02, 0.14, 0.1, [x, c.h + 0.76, z], '#c89848', 8));
      const m = new THREE.MeshBasicMaterial({ color: '#50402c' }), bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), m); bulb.position.set(x, c.h + 0.6, z); g.add(bulb);
      const glow = halo('#ffc050', 0.7, 0.6, [x, c.h + 0.6, z]); g.add(glow); lamps.push([m, glow]);
    }
    g.add(joined(list, M.gloss()));
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; for (const [m, glow] of lamps) { m.color.set(on ? '#ffd478' : '#6a5030').multiplyScalar(on ? 2 : 1); glow.visible = on; } });
    return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#5a4a80'); q.addColorStop(0.5, '#e88a80'); q.addColorStop(1, '#3a3060'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const out = [];
    hooks.sky = fx(new THREE.Mesh(new THREE.SphereGeometry(92, 40, 24), skyMat())); hooks.sky.renderOrder = -10; hooks.sky.frustumCulled = false;
    hooks.sea = fx(new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), seaMat())); hooks.sea.frustumCulled = false;
    out.push(hooks.sky, hooks.sea);
    harbor(kit, out); moonSea(kit, out); storm(kit, out); wreck(kit, out); dawnShore(kit, out);
    for (const o of out) { if (!o.userData.fx) o.traverse((q) => { q.castShadow = false; }); kit.group.add(o); }
  },
  mood: mood(),
};
