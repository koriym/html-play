// 水墨の山水。岩は墨の段と太さの変わる輪郭線、遠山はぼかし、下はかすみ(紙の余白)に溶ける。
import * as THREE from 'three';
import { canvasTex, rng } from 'tilkoro/scene.js';

const PI = Math.PI, TAU = PI * 2;
const PAPER = '#f1ead9', INK = '#17151a';
const RED = '#b5452f', INDIGO = '#5a6f86', OCHRE = '#a9774a';
const C = (h) => new THREE.Color(h);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const front = { value: -30 }, clock = { value: 0 };
const S = {};

const NOISE = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.55+n3(p*2.13)*.3+n3(p*4.7)*.15; }
`;
// 岩と道の側面。aInk = (かすみに消える高さ, かすみの幅, 墨の濃さ, 雪)
const rockMat = () => new THREE.ShaderMaterial({
  uniforms: { uFront: front, paper: { value: C(PAPER) }, ink: { value: C(INK) } },
  extensions: { derivatives: true },
  vertexShader: `attribute vec4 aInk; varying vec4 vI; varying vec3 vP;
    void main(){ vI=aInk; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uFront; uniform vec3 paper, ink; varying vec4 vI; varying vec3 vP;
    void main(){
      vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));
      float wob=fbm(vP*.9), k=dot(N,normalize(vec3(-.55,.62,.5)))+(wob-.5)*.75;
      float a=.09+.22*(1.-smoothstep(.52,.60,k))+.24*(1.-smoothstep(.18,.26,k))+.30*(1.-smoothstep(-.16,-.08,k));
      // 斧で割ったようなしわ: 斜めに引き伸ばした筆あと
      float st=n3(vec3((vP.x-vP.z)*5.+vP.y*2.6, vP.y*.75, (vP.x+vP.z)*1.1));
      float cut=smoothstep(.60,.66,st)*smoothstep(.62,.05,k)*smoothstep(.35,.55,n3(vP*1.7+7.));
      a=max(a, cut*.92);
      // 点苔
      a=max(a, step(.80,n3(vP*5.5))*step(.45,n3(vP*1.1+3.))*smoothstep(.25,.6,N.y)*.85);
      if(vI.w>0.){
        // 雪は面の向きでなく縦の筆あとで分ける(面の四角が出ないように)
        float g=n3(vec3((vP.x-vP.z)*1.5+vP.y*.3,vP.y*.22,(vP.x+vP.z)*.5))*.65+n3(vP*vec3(4.,.9,4.))*.35;
        float sn=smoothstep(.36,.50,g);
        a=mix(.5+.4*n3(vec3(vP.x*6.,vP.y*.7,vP.z*6.)), .015+.14*smoothstep(.5,.9,fbm(vP*.7)), sn*vI.w);
        float u=(vP.x-vP.z)+73.6-1.1*sin(vP.y*.33)-(n3(vP*1.3)-.5)*.9;
        a=max(a, .97*(1.-smoothstep(.22,.55,abs(u)/(.6+n3(vec3(0.,vP.y*.5,3.))))));
      }
      a*=.9+.2*n3(vP*14.);
      float m=smoothstep(vI.x, vI.x+vI.y, vP.y+(fbm(vP*.55)-.5)*3.2);
      float r=smoothstep(0.,6., uFront-(vP.z-vP.x)+(fbm(vP*.45)-.5)*9.);
      a*=m*r*vI.z;
      if(m*r<.015) discard;
      gl_FragColor=vec4(mix(paper,ink,clamp(a,0.,.97)),1.);
    }`,
});
// 輪郭。裏面を少し太らせて、ところどころかすれさせる
const hullMat = () => new THREE.ShaderMaterial({
  uniforms: { uFront: front, paper: { value: C(PAPER) }, ink: { value: C(INK) } },
  side: THREE.BackSide,
  vertexShader: NOISE + `attribute vec4 aInk; varying vec4 vI; varying vec3 vP;
    void main(){ vI=aInk; vP=position; float w=.02+.20*pow(n3(position*.85),2.2);
      vec3 p=position+normal*w*(.35+.65*aInk.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: NOISE + `uniform float uFront; uniform vec3 paper, ink; varying vec4 vI; varying vec3 vP;
    void main(){
      float m=smoothstep(vI.x+.3, vI.x+vI.y+.6, vP.y+(fbm(vP*.55)-.5)*3.2);
      float r=smoothstep(0.,5., uFront-(vP.z-vP.x)+(fbm(vP*.45)-.5)*9.);
      float dry=n3(vec3(vP.x*9.,vP.y*2.2,vP.z*9.));
      if(m*r<.12 || dry>.69) discard;
      gl_FragColor=vec4(mix(paper,ink,clamp(vI.z*m*r*1.5,0.,.95)),1.);
    }`,
});

// まとめて 1 つの形にする入れ物
const Bin = () => ({ P: [], I: [], K: [] });
function push(bin, pts, nu, nv, ink, flip) {
  const o = bin.P.length / 3, W = nu + 1;
  for (const p of pts) { bin.P.push(...p); bin.K.push(...ink); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = o + j * W + i, b = a + 1, c = a + W + 1, d = a + W;
    if (flip) bin.I.push(a, c, b, a, d, c); else bin.I.push(a, b, c, a, c, d);
  }
}
function meshes(bin, group, hull = true) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(bin.P, 3));
  g.setAttribute('aInk', new THREE.Float32BufferAttribute(bin.K, 4));
  g.setIndex(bin.I); g.computeVertexNormals();
  const a = new THREE.Mesh(g, rockMat()); a.frustumCulled = false; group.add(a);
  if (hull) { const b = new THREE.Mesh(g, hullMat()); b.frustumCulled = false; group.add(b); }
}
// 切り立つ岩山。(x,z) を中心に y0 から h の高さ。lean は頂の傾き
function crag(bin, x, y0, z, rx, rz, h, seed, { tone = 0.9, snow = 0, mist = 0.35, lean = 0.25, nu = 22, nv = 18, blunt = 0.3 } = {}) {
  const r = rng(seed), ph = [r() * TAU, r() * TAU, r() * TAU], lx = (r() - 0.5) * lean * h, lz = (r() - 0.5) * lean * h;
  const rad = [...Array(nu)].map(() => 0.7 + r() * 0.65), step = [...Array(nv + 1)].map(() => (snow ? 0.96 + r() * 0.08 : 0.88 + r() * 0.26));
  const pts = [];
  for (let j = 0; j <= nv; j++) {
    const t = j / nv;
    for (let i = 0; i <= nu; i++) {
      const k = i % nu, a = -k / nu * TAU;
      const body = (1 - blunt * t + 0.17 * Math.sin(t * 10 + ph[2]) * (snow ? 0.4 : 1)) * Math.sqrt(Math.max(0.01, 1 - Math.pow(t, snow ? 2 : 5)));
      const ridge = 1 + 0.22 * Math.sin(a * 3 + ph[0] + t * 2) + 0.14 * Math.sin(a * 7 + ph[1] - t * 3);
      const q = j === nv ? 0.04 : body * rad[k] * ridge * step[j];
      const jag = t > 0.6 ? Math.sin(a * 4 + ph[1]) * h * 0.06 * (t - 0.6) * 2.5 : 0;
      pts.push([x + Math.cos(a) * rx * q + lx * t * t, y0 + h * t + jag, z + Math.sin(a) * rz * q + lz * t * t]);
    }
  }
  push(bin, pts, nu, nv, [y0, h * mist, tone, snow]);
  return [x + lx, y0 + h, z + lz];
}
function peak(bin, x, y0, z, rx, rz, h, seed, o = {}) {
  const top = crag(bin, x, y0, z, rx * 0.82, rz * 0.82, h, seed, o);
  if (o.solo) return top;
  const r = rng(seed + 7);
  for (const s of [-1, 1]) {
    const k = 0.45 + r() * 0.25;
    crag(bin, x + s * rx * 0.75, y0, z - s * rz * 0.75, rx * 0.55, rz * 0.55, h * k, seed + 11 + s, { ...o, nu: 14, nv: 12 });
  }
  return top;
}

// ---- 紙の絵 ----
const art = new Map();
function drawing(key, w, h, draw) {
  if (!art.has(key)) {
    const size = Math.max(w, h), t = canvasTex(size, (g) => { g.clearRect(0, 0, size, size); g.save(); g.scale(size / w, size / h); g.lineCap = 'round'; g.lineJoin = 'round'; draw(g, rng(key.length * 97 + w)); g.restore(); });
    art.set(key, t);
  }
  return art.get(key);
}
// 太さが変わり、かすれる筆の線
function brush(g, r, pts, w, color = INK, alpha = 1) {
  const at = (u) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i, p = (k) => pts[clamp(k, 0, n)]; return [0, 1].map((c) => { const [a, b, d, e] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }); };
  g.fillStyle = color;
  const N = 110;
  for (let s = 0; s < 6; s++) {
    const off = (s / 5 - 0.5) * 0.8;
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = at(u), q = at(Math.min(1, u + 0.01)), o = at(Math.max(0, u - 0.01)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
      const wd = w * (0.35 + 0.65 * Math.sin(PI * clamp(u * 0.86 + 0.07, 0, 1))) * (1 + 0.2 * Math.sin(u * 23 + s));
      if (s !== 2 && s !== 3 && r() < u * 0.4) continue;
      g.globalAlpha = alpha * (s === 2 || s === 3 ? 0.95 : 0.6);
      g.beginPath(); g.arc(p[0] - dy / l * off * wd, p[1] + dx / l * off * wd, wd * 0.2, 0, TAU); g.fill();
    }
  }
  g.globalAlpha = 1;
}
function blot(g, x, y, rx, ry, color, a) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  q.addColorStop(0, color); q.addColorStop(0.55, color); q.addColorStop(1, color + '00');
  g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
}
const poly = (g, pts, color, a = 1) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); g.globalAlpha = 1; };

const pine = (v) => drawing('pine' + v, 384, 448, (g, r) => {
  const trunk = [[190 + v * 8, 440], [170, 330], [215, 230], [180, 130], [200, 60]];
  brush(g, r, trunk, 34);
  for (let i = 0; i < 6; i++) {
    const y = 70 + i * 52, side = (i + v) % 2 ? 1 : -1, x = 192 + side * (70 + r() * 55);
    brush(g, r, [[192, y + 20], [192 + side * 40, y - 4], [x, y + 6]], 11);
    for (let k = 0; k < 9; k++) {
      const cx = x - side * k * 11 + (r() - 0.5) * 30, cy = y - 6 + (r() - 0.5) * 30;
      blot(g, cx, cy, 36, 20, INK, 0.16);
      g.strokeStyle = INK; g.lineWidth = 2.6; g.globalAlpha = 0.6;
      for (let n = 0; n < 17; n++) { const a = -PI * 1.15 + PI * 1.3 * n / 16, q = 0.7 + r() * 0.5; g.beginPath(); g.moveTo(cx, cy + 5); g.lineTo(cx + Math.cos(a) * 28 * q, cy + 5 + Math.sin(a) * 22 * q); g.stroke(); }
      g.globalAlpha = 1;
    }
  }
});
const plum = (v) => drawing('plum' + v, 448, 448, (g, r) => {
  const tips = [];
  const limb = (x, y, a, len, w) => {
    const mx = x + Math.cos(a) * len * 0.5 + (r() - 0.5) * 34, my = y + Math.sin(a) * len * 0.5 + (r() - 0.5) * 24, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    brush(g, r, [[x, y], [mx, my], [ex, ey]], w); tips.push([ex, ey], [mx, my]);
    if (w > 9) { limb(mx, my, a - 0.9 - r() * 0.4, len * 0.62, w * 0.55); limb(ex, ey, a + 0.6 + r() * 0.5, len * 0.66, w * 0.6); }
  };
  limb(110 + v * 60, 440, -1.25 - v * 0.2, 190, 38);
  for (const [x, y] of tips) for (let k = 0; k < 2; k++) {
    const cx = x + (r() - 0.5) * 56, cy = y + (r() - 0.5) * 48;
    for (let n = 0; n < 5; n++) blot(g, cx + Math.cos(n * TAU / 5) * 6.5, cy + Math.sin(n * TAU / 5) * 6.5, 6, 6, RED, 0.75);
    blot(g, cx, cy, 2.6, 2.6, INK, 0.9);
  }
});
const willow = drawing('willow', 448, 448, (g, r) => {
  brush(g, r, [[250, 440], [235, 330], [265, 240], [220, 160]], 36);
  for (let i = 0; i < 46; i++) {
    const x = 70 + r() * 300, y = 70 + r() * 110;
    brush(g, r, [[220 + (x - 220) * 0.3, y + 20], [x, y], [x + (x - 220) * 0.18 - 12, y + 80 + r() * 60], [x - 24, y + 130 + r() * 110]], 4.5, INK, 0.5);
  }
});
const bamboo = drawing('bamboo', 256, 448, (g, r) => {
  for (const [x, lean, a] of [[70, 14, 0.9], [140, -8, 0.55], [190, 22, 0.35]]) {
    for (let i = 0; i < 6; i++) brush(g, r, [[x + lean * i / 6, 440 - i * 72], [x + lean * (i + 0.9) / 6, 376 - i * 72]], 12, INK, a);
    for (let k = 0; k < 26; k++) { const y = 30 + r() * 220, px = x + lean + (r() - 0.5) * 90; poly(g, [[px, y], [px + 34, y + 14], [px + 62, y + 40], [px + 24, y + 26]], INK, a); }
  }
});
const reeds = drawing('reeds', 448, 256, (g, r) => { for (let i = 0; i < 34; i++) { const x = 30 + r() * 390; brush(g, r, [[x, 250], [x + (r() - 0.5) * 30, 170], [x + (r() - 0.3) * 90, 60 + r() * 90]], 7, INK, 0.45 + r() * 0.4); } });
const house = drawing('house', 512, 384, (g, r) => {
  poly(g, [[90, 210], [420, 205], [415, 340], [96, 346]], PAPER);
  brush(g, r, [[92, 200], [96, 346]], 12); brush(g, r, [[418, 200], [414, 342]], 12); brush(g, r, [[70, 346], [256, 340], [450, 344]], 14);
  poly(g, [[40, 215], [150, 90], [370, 84], [476, 212], [360, 190], [150, 196]], '#6d665c', 0.9);
  for (let i = 0; i < 40; i++) { const x = 150 + i * 5.6; brush(g, r, [[x, 92 + r() * 8], [x + (i - 20) * 3.4, 190 + r() * 10]], 4, INK, 0.55); }
  brush(g, r, [[36, 216], [150, 90], [262, 76], [372, 84], [480, 214]], 18);
  poly(g, [[140, 236], [222, 236], [222, 342], [140, 344]], INK, 0.85);
  poly(g, [[270, 234], [384, 232], [384, 292], [270, 294]], OCHRE, 0.35);
  for (let i = 0; i < 5; i++) brush(g, r, [[270 + i * 28, 234], [270 + i * 28, 292]], 4);
  // 戸口の人
  blot(g, 181, 270, 15, 15, PAPER, 1); poly(g, [[160, 290], [203, 290], [212, 342], [150, 342]], PAPER); brush(g, r, [[170, 268], [174, 252], [192, 252], [196, 268]], 8);
});
// 人は顔か背中の様子が分かる大きさで描く
function person(g, r, x, y, s, { hat = true, coat = INDIGO, pole = false, back = false } = {}) {
  const P = (a, b) => [x + a * s, y + b * s];
  brush(g, r, [P(-16, -6), P(-24, 34)], 11 * s); brush(g, r, [P(12, -6), P(26, 32)], 11 * s);
  poly(g, [P(-28, -74), P(20, -76), P(38, -4), P(-36, 0)], PAPER); poly(g, [P(-28, -74), P(20, -76), P(38, -4), P(-36, 0)], coat, 0.55);
  brush(g, r, [P(-28, -76), P(-40, -34), P(-36, 2), P(38, -2)], 8 * s); brush(g, r, [P(18, -78), P(34, -44), P(40, -4)], 8 * s);
  g.fillStyle = PAPER; g.beginPath(); g.arc(...P(-2, -96), 19 * s, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 4 * s; g.stroke();
  if (!back) { g.fillStyle = INK; for (const a of [-12, 2]) { g.beginPath(); g.arc(...P(a, -96), 2.6 * s, 0, TAU); g.fill(); } brush(g, r, [P(-10, -86), P(-4, -84), P(2, -87)], 3 * s); }
  if (hat) { poly(g, [P(-44, -102), P(-2, -136), P(42, -104), P(0, -110)], OCHRE, 0.8); brush(g, r, [P(-46, -100), P(-2, -136), P(44, -102), P(0, -108), P(-46, -100)], 6 * s); }
  if (pole) brush(g, r, [P(36, -100), P(30, -30), P(40, 40)], 6 * s);
}
const walker = drawing('walker', 256, 320, (g, r) => person(g, r, 128, 250, 1.6, { pole: true }));
const walkerBack = drawing('walkerB', 256, 320, (g, r) => person(g, r, 128, 250, 1.6, { back: true, coat: OCHRE, pole: true }));
const kid = drawing('kid', 256, 320, (g, r) => person(g, r, 128, 255, 1.4, { hat: false, coat: RED }));
const donkey = drawing('donkey', 448, 320, (g, r) => {
  for (const [x, k] of [[130, -8], [165, 10], [265, -6], [300, 12]]) brush(g, r, [[x, 200], [x + k, 250], [x + k * 0.6, 300]], 15);
  blot(g, 215, 180, 112, 56, '#77706a', 0.8);
  brush(g, r, [[110, 175], [150, 135], [260, 135], [320, 165], [300, 220], [200, 232], [120, 215], [108, 180]], 13);
  poly(g, [[105, 170], [60, 100], [92, 74], [160, 140]], '#77706a'); brush(g, r, [[118, 195], [62, 105], [34, 135], [28, 165], [52, 170], [78, 138]], 13);
  brush(g, r, [[72, 88], [56, 26], [88, 72]], 10); brush(g, r, [[94, 82], [112, 24], [110, 80]], 10);
  blot(g, 62, 118, 6, 6, INK, 1); blot(g, 36, 156, 12, 10, PAPER, 1);
  brush(g, r, [[318, 165], [356, 200], [352, 250]], 9);
  poly(g, [[170, 135], [190, 78], [262, 82], [268, 138]], OCHRE, 0.85); brush(g, r, [[170, 135], [190, 78], [262, 82], [268, 138]], 9); brush(g, r, [[186, 108], [264, 112]], 6, RED);
});
const boatman = drawing('boatman', 256, 320, (g, r) => { person(g, r, 120, 260, 1.4, { coat: '#6a7470' }); brush(g, r, [[170, 70], [236, 130], [246, 250]], 5); });
const monkey = drawing('monkey', 320, 384, (g, r) => {
  brush(g, r, [[20, 40], [140, 56], [300, 30]], 24);
  brush(g, r, [[140, 56], [150, 130]], 17);
  blot(g, 160, 195, 62, 70, INK, 0.75);
  for (let i = 0; i < 170; i++) { const a = r() * TAU, q = 44 + r() * 26; brush(g, r, [[160 + Math.cos(a) * q * 0.8, 195 + Math.sin(a) * q], [160 + Math.cos(a) * (q + 18), 198 + Math.sin(a) * (q + 20)]], 4, INK, 0.55); }
  blot(g, 160, 162, 36, 32, PAPER, 1); for (const x of [148, 171]) blot(g, x, 157, 5, 5, INK, 1); brush(g, r, [[150, 176], [160, 181], [171, 175]], 4);
  brush(g, r, [[190, 215], [250, 260], [266, 340]], 15); brush(g, r, [[134, 245], [106, 290], [140, 300]], 16);
});
const uguisu = drawing('uguisu', 192, 160, (g, r) => { blot(g, 92, 90, 46, 30, '#6e6a3c', 1); blot(g, 136, 68, 24, 22, '#6e6a3c', 1); poly(g, [[154, 62], [180, 70], [156, 76]], INK); blot(g, 142, 62, 4, 4, INK, 1); brush(g, r, [[60, 92], [30, 74], [8, 44]], 16); brush(g, r, [[64, 84], [106, 76], [130, 96]], 8); brush(g, r, [[90, 116], [86, 146]], 5); brush(g, r, [[108, 116], [112, 146]], 5); });
const goose = (up) => drawing('goose' + up, 256, 192, (g, r) => {
  blot(g, 126, 108, 52, 22, '#6b655e', 0.95); brush(g, r, [[160, 100], [206, 84], [228, 88]], 15); blot(g, 224, 86, 14, 12, INK, 1); poly(g, [[234, 84], [252, 90], [234, 94]], OCHRE);
  brush(g, r, up ? [[128, 100], [104, 46], [58, 8]] : [[128, 108], [102, 150], [60, 184]], 30);
  brush(g, r, up ? [[140, 100], [136, 58], [112, 24]] : [[140, 108], [138, 146], [118, 174]], 16, INK, 0.7);
  brush(g, r, [[78, 110], [46, 116], [22, 108]], 14); blot(g, 130, 120, 40, 10, PAPER, 0.8);
});
const fox = drawing('fox', 320, 224, (g, r) => { blot(g, 160, 140, 78, 40, OCHRE, 0.95); brush(g, r, [[90, 150], [40, 140], [20, 90]], 38, OCHRE); blot(g, 20, 88, 14, 14, PAPER, 1); blot(g, 240, 112, 36, 30, OCHRE, 1); poly(g, [[214, 96], [220, 50], [244, 88]], INK); poly(g, [[244, 88], [266, 52], [268, 98]], INK); poly(g, [[260, 110], [306, 132], [258, 138]], OCHRE); blot(g, 306, 132, 6, 6, INK, 1); brush(g, r, [[244, 108], [256, 111]], 5); brush(g, r, [[116, 168], [112, 208]], 10); brush(g, r, [[206, 166], [212, 208]], 10); brush(g, r, [[90, 130], [150, 98], [220, 100]], 7); });
// 朱の印。字ではなく、山と丸だけ
const seal = drawing('seal', 256, 256, (g, r) => {
  g.fillStyle = '#b83a28'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = 108 + r() * 8; g.lineTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } g.fill();
  brush(g, r, [[50, 170], [96, 90], [122, 140], [156, 66], [208, 170]], 20, PAPER); brush(g, r, [[60, 192], [128, 186], [196, 192]], 13, PAPER); blot(g, 96, 58, 16, 16, PAPER, 1);
});
// 遠山: 輪郭を持たないぼかし
const farHill = (v, dark) => drawing(`far${v}${dark}`, 512, 384, (g, r) => {
  const pts = [[0, 384]];
  let x = 0;
  while (x < 512) { const env = Math.sin(PI * clamp(x / 512, 0.02, 0.98)); pts.push([x, 330 - env * (90 + r() * 200)]); x += 22 + r() * 40; }
  pts.push([512, 384]);
  const q = g.createLinearGradient(0, 40, 0, 370);
  q.addColorStop(0, dark); q.addColorStop(0.5, dark + '88'); q.addColorStop(1, dark + '00');
  g.fillStyle = q; g.filter = 'blur(3px)'; g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.fill(); g.filter = 'none';
});
const mistTex = drawing('mist', 512, 128, (g, r) => { for (let i = 0; i < 34; i++) blot(g, 70 + r() * 372, 46 + r() * 36, 60 + r() * 40, 14 + r() * 16, PAPER, 0.5); });
const nightTex = drawing('night', 512, 512, (g, r) => {
  for (let i = 0; i < 240; i++) blot(g, 70 + r() * 372, 50 + r() * 330, 40 + r() * 50, 16 + r() * 30, '#23242c', 0.16);
  g.globalCompositeOperation = 'destination-out'; blot(g, 330, 150, 44, 44, '#000000', 1); g.beginPath(); g.arc(330, 150, 36, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
});
const snowSky = drawing('snowsky', 1024, 768, (g, r) => {
  for (let i = 0; i < 900; i++) { const a = r() * TAU, q = Math.sqrt(r()); blot(g, 512 + Math.cos(a) * q * 390, 330 + Math.sin(a) * q * 240, 50 + r() * 70, 30 + r() * 44, '#0e0e14', 0.3); }
  for (let i = 0; i < 70; i++) { const x = 130 + r() * 700, y = 110 + r() * 420; brush(g, r, [[x, y], [x + 70, y - 6 + r() * 12], [x + 130 + r() * 90, y + r() * 16]], 10 + r() * 16, i % 4 ? '#07070a' : '#8d897f', i % 4 ? 0.5 : 0.12); }
  for (let i = 0; i < 260; i++) blot(g, 80 + r() * 860, 40 + r() * 600, 1.5 + r() * 5, 1.5 + r() * 5, '#0e0e14', 0.7);
});

const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });
// 立て札のように正面を向く絵。足元が原点
function stand(map, w, h, o) {
  const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, flat(map, o)); m.rotation.y = PI / 4; m.userData.fx = true;
  return m;
}
const lie = (map, w, d, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), flat(map, o)); m.rotation.x = -PI / 2; m.userData.fx = true; return m; };
const prog = (x, z) => z - x;

// ---- 道 ----
const ROAD_TINT = { spring: '#e9e0c9', river: '#d9c8a6', pine: '#c9c6b4', fall: '#e6eef0', bridge: '#d3b48a', snow: '#f4f5f6' };
function roadTex(skin) {
  return drawing('road' + skin, 1024, 256, (g, r) => {
    g.fillStyle = ROAD_TINT[skin]; g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 60; i++) blot(g, r() * 1024, r() * 256, 30 + r() * 70, 8 + r() * 22, skin === 'pine' ? '#34383a' : skin === 'snow' ? '#8d99ab' : '#6f6656', 0.1 + r() * 0.1);
    if (skin === 'fall') for (let i = 0; i < 70; i++) { const y = 24 + r() * 208, x = r() * 850; brush(g, r, [[x, y], [x + 90, y + (r() - 0.5) * 16], [x + 190 + r() * 90, y + (r() - 0.5) * 26]], 4 + r() * 8, r() < 0.5 ? INDIGO : INK, 0.45); }
    else if (skin === 'bridge') { for (let x = 8; x < 1024; x += 34) brush(g, r, [[x, 26], [x + (r() - 0.5) * 8, 128], [x + (r() - 0.5) * 10, 230]], 6, INK, 0.7); }
    else for (let i = 0; i < 130; i++) { const x = r() * 980, y = 34 + r() * 188; brush(g, r, [[x, y], [x + 14 + r() * 40, y + (r() - 0.5) * 9]], 2 + r() * 5, INK, skin === 'snow' ? 0.14 : 0.33); }
    if (skin === 'spring') for (let i = 0; i < 60; i++) blot(g, r() * 1024, 30 + r() * 196, 6, 5, RED, 0.55);
    // 縁の太い筆
    for (const y of [15, 241]) for (let x = -40; x < 1024; x += 230) brush(g, r, [[x, y + (r() - 0.5) * 8], [x + 90, y + (r() - 0.5) * 14], [x + 190, y + (r() - 0.5) * 14], [x + 280, y + (r() - 0.5) * 8]], 13 + r() * 12, INK, 0.9);
  });
}
function road(s, kit) {
  const o = new THREE.Group(), nu = s.nu * 3, nv = 6, W = nu + 1;
  const P = [], uv = [], I = [];
  let len = 0, last = null;
  const along = [];
  for (let i = 0; i <= nu; i++) { const p = s.at(i / nu, 0.5); if (last) len += Math.hypot(p[0] - last[0], p[2] - last[2]); along.push(len); last = p; }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = s.at(i / nu, j / nv); P.push(p[0], p[1] + 0.004, p[2]); uv.push(along[i] / 7, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; I.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I);
  const map = roadTex(s.skin).clone(); map.wrapS = THREE.RepeatWrapping; map.needsUpdate = true;
  const top = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, fog: false, side: THREE.DoubleSide }));
  o.add(top);
  if (s.skin === 'fall') kit.anim.push((t) => { map.offset.x = -t * 0.35; });
  // 道の下は切り立つ岩はだになり、かすみに溶ける
  const bin = Bin(), r = rng(s.nu * 31 + s.nv), snow = s.skin === 'snow' ? 1 : 0;
  for (const side of [0, 1]) {
    const rows = 8, pts = [], depth = s.skin === 'bridge' ? 0.7 : 5.5;
    const edge = [...Array(W)].map((_, i) => s.at(i / nu, side));
    const jut = edge.map(() => r());
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= nu; i++) {
      const p = edge[i], m = s.at(i / nu, 0.5), dx = p[0] - m[0], dz = p[2] - m[2], l = Math.hypot(dx, dz) || 1, t = j / rows;
      const out = j ? (0.25 + jut[(i + j * 7) % W] * 0.8) * Math.sin(t * PI * 0.8) + t * 0.5 - 0.15 : -0.02;
      pts.push([p[0] + dx / l * out, p[1] - t * depth * (0.75 + jut[(i * 3 + 5) % W] * 0.5) - (j ? 0.03 : 0.015), p[2] + dz / l * out]);
    }
    const low = Math.min(...edge.map((p) => p[1])) - depth;
    push(bin, pts, nu, rows, [low + 0.6, depth * 0.8, s.skin === 'bridge' ? 1 : 0.92, snow], side === 0);
  }
  meshes(bin, o, false);
  return o;
}

export default {
  ground: -8,
  dust: [0.05, 0.05, '#5a554d'],
  floor: { main: ['#ffffff', '#ffffff'] },
  trim: null,
  skirt: 0.3,
  mat() { return new THREE.MeshBasicMaterial({ color: C(PAPER), fog: false, side: THREE.DoubleSide }); },
  side() { return new THREE.MeshBasicMaterial({ color: C('#3a3632'), fog: false, side: THREE.DoubleSide }); },
  sky(g, W, H) {
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    const r = rng(5);
    for (let i = 0; i < 26; i++) blot(g, r() * W, r() * H, W * (0.08 + r() * 0.18), H * (0.02 + r() * 0.05), '#cfc5ac', 0.12);
  },
  sheet(s, kit) { return road(s, kit); },
  rails() { return new THREE.Group(); },
  mover(m, kit) {
    if (m.type !== 'tray') return null;
    const o = new THREE.Group();
    if (m.skin === 'boat') {
      // 漁の小舟。胴は墨の板、船頭が竿を持つ
      const deck = lie(drawing('deck', 256, 256, (g, r) => { g.fillStyle = '#c9b690'; g.fillRect(8, 0, 240, 256); for (let x = 30; x < 240; x += 36) brush(g, r, [[x, 0], [x + 4, 128], [x, 256]], 6, INK, 0.6); }), 1.9, 1.9, { depthWrite: true }); deck.position.y = 0.005; o.add(deck);
      const hullPts = [];
      for (const [y, q] of [[0.1, 1], [-0.55, 0.62]]) for (let i = 0; i <= 24; i++) { const a = -i / 24 * TAU; hullPts.push([Math.cos(a) * (1.06 * q), y + (y > 0 ? Math.pow(Math.abs(Math.sin(a)), 6) * 0.35 : 0), Math.sin(a) * (1.75 * q)]); }
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hullPts.flat(), 3));
      const I = []; for (let i = 0; i < 24; i++) I.push(i, i + 1, i + 26, i, i + 26, i + 25); hg.setIndex(I);
      o.add(new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: C('#a58a66'), side: THREE.DoubleSide, fog: false })));
      for (const [y, q, w] of [[0.1, 1, 0.07], [-0.2, 0.83, 0.025], [-0.55, 0.62, 0.05]]) { const pts = [...Array(25)].map((_, i) => { const a = i / 24 * TAU; return new THREE.Vector3(Math.cos(a) * 1.06 * q, y + (y > 0 ? Math.pow(Math.abs(Math.sin(a)), 6) * 0.35 : 0), Math.sin(a) * 1.75 * q); }); o.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, w, 5), new THREE.MeshBasicMaterial({ color: C(INK), fog: false }))); }
      const man = stand(boatman, 1.5, 1.9); man.position.set(-0.75, 0.05, -1.25); o.add(man);
      kit.anim.push((t) => { o.position.set(m.px, m.py + Math.sin(t * 1.7) * 0.02, m.pz); man.rotation.z = Math.sin(t * 1.3) * 0.05; });
      return o;
    }
    // 雁の群れが、筆の雲にのせて運ぶ
    const cloud = lie(mistTex, 3.2, 2.4); cloud.position.y = -0.06; o.add(cloud);
    const ring = lie(drawing('swirl', 256, 256, (g, r) => { const p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 1.7, q = 112 - i * 2.2; p.push([128 + Math.cos(a) * q, 128 + Math.sin(a) * q]); } brush(g, r, p, 17, INK, 0.75); }), 2.3, 2.3); ring.position.y = 0.01; o.add(ring);
    const birds = [];
    for (const [dx, dy, dz, k] of [[-2.1, 1.5, -0.2, 1], [-1, 2.3, -1.6, 0.85], [-2.6, 2.6, 0.9, 0.75], [0.6, 2.9, -2.6, 0.62]]) {
      const b = stand(goose(1), 1.9 * k, 1.42 * k); b.position.set(dx, dy, dz); o.add(b); birds.push(b);
      // 絵は右向きなので、進む向き(画面の左)へ返す
      b.scale.x = -1;
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(dx, dy + 0.4, dz), new THREE.Vector3(Math.sign(dx) * 0.7, 0.05, dz > 0 ? 0.6 : -0.6)]), new THREE.LineBasicMaterial({ color: C(INK), transparent: true, opacity: 0.25 })); o.add(line);
    }
    kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); birds.forEach((b, i) => { b.material.map = goose(Math.sin(t * 6 + i * 1.3) > 0 ? 1 : 0); b.position.y += Math.cos(t * 6 + i * 1.3) * 0.004; }); });
    return o;
  },
  float() { return null; },
  goal(G) {
    const o = new THREE.Group();
    // 締めの輪は一筆の丸
    const enso = lie(drawing('enso', 512, 512, (g, r) => { const p = []; for (let i = 0; i <= 30; i++) { const a = -2 + i / 30 * TAU * 0.93; p.push([256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200]); } brush(g, r, p, 46); }), 2.4, 2.4);
    enso.position.set(G.x + G.w / 2, G.h + 0.02, G.z + G.d / 2); o.add(enso);
    return o;
  },
  check(c, i, kit) {
    const dab = lie(drawing('dab', 256, 256, (g, r) => { for (let n = 0; n < 5; n++) { const a = n / 5 * TAU; blot(g, 128 + Math.cos(a) * 54, 128 + Math.sin(a) * 54, 42, 42, '#ffffff', 0.9); } }), 1.1, 1.1);
    dab.position.set(c.x + c.w / 2, c.h + 0.025, c.z + c.d / 2);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; dab.material.color.set(on ? RED : '#8d857a'); dab.material.opacity = on ? 0.85 : 0.4; });
    return dab;
  },
  build(kit) {
    const { group, anim, world } = kit, r = rng(41);
    S.cam = null; S.t = undefined; front.value = -30; S.win = -1;
    // 絵は玉が近づくと紙から浮かぶ
    const shy = [];
    const add = (map, w, h, x, y, z, o = {}) => {
      const m = stand(map, w, h, { alphaTest: 0.02 }); m.position.set(x, y, z); if (o.flip) m.scale.x = -1; group.add(m);
      shy.push({ m, p: prog(x, z), a: o.a ?? 1 }); return m;
    };
    // 画面の奥へ d、右へ s
    const at = (x, z, d, s = 0) => [x - d * 0.707 + s * 0.707, z - d * 0.707 - s * 0.707];
    const rocks = Bin();
    const mountain = (x, z, d, s, y, rx, h, seed, o) => {
      const [px, pz] = at(x, z, d, s), top = peak(rocks, px, y, pz, rx, rx * 0.85, h, seed, o);
      if ((o?.tone ?? 0.9) > 0.7 && !o?.snow) add(pine(seed % 2), rx * 1.1, rx * 1.3, top[0] + 0.1, top[1] - rx * 0.3, top[2] + 0.1, { flip: seed % 3 === 0 });
    };
    const tree = (map, x, z, d, s, y, w, h, o) => { const [px, pz] = at(x, z, d, s); add(map, w, h, px, y, pz, o); };
    const hill = (x, z, d, s, y, w, h, v, dark, a = 0.8) => { const [px, pz] = at(x, z, d, s); const m = add(farHill(v, dark), w, h, px, y, pz, { a }); m.renderOrder = -3; };
    const mist = (x, z, d, s, y, w, h, a = 0.9) => { const [px, pz] = at(x, z, d, s); const m = add(mistTex, w, h, px, y, pz, { a }); anim.push((t) => { m.position.x = px + Math.sin(t * 0.13 + px) * 0.6; m.position.z = pz - Math.sin(t * 0.13 + px) * 0.6; }); };
    // 道の下の足場の岩
    const foot = (x, y, z, rx, h, seed, o) => peak(rocks, x, y - h - 0.35, z, rx, rx, h, seed, { blunt: 0.05, lean: 0.06, mist: 0.6, solo: true, ...o });

    // 1 春: 梅と岩の細道
    mountain(35, 7, 9, -4, -5, 2.6, 15, 11, { tone: 0.75 });
    mountain(35, 7, 11, 1.5, -5, 2.2, 12, 12, { tone: 0.62 });
    mountain(38, 4, 6, -6.5, -2, 1.5, 9, 13, { tone: 0.88 });
    mountain(36, 7, 4.2, 4.5, 1.5, 1.1, 7.2, 14);
    hill(35, 7, 20, -3, 1, 20, 9, 1, '#8b8a86');
    hill(35, 7, 26, 8, 3, 24, 11, 2, '#aeaca5', 0.7);
    tree(plum(0), 39.6, 4, 2.4, -1.4, 7.4, 4.4, 4.4);
    tree(plum(1), 36, 6, 3, 1.2, 6.8, 4, 4, { flip: true });
    tree(plum(0), 31, 8.6, 2.2, 0.4, 5.4, 2.6, 2.6);
    foot(36.4, 7.6, 3.2, 1.2, 7, 15); foot(33.2, 7.1, 7, 1, 8, 16);
    mist(35, 7, 5, 0, 2.5, 13, 3.2);

    // 2 春の終わり: 川べりの村と柳、漁の舟
    mountain(24, 14, 13, -3, -4, 3.2, 10, 21, { tone: 0.5, blunt: 0.35 });
    mountain(24, 14, 15, 5, -4, 2.6, 13, 22, { tone: 0.42 });
    hill(20, 19, 17, -2, 2, 26, 8, 3, '#96999b', 0.75);
    tree(willow, 27, 10.5, 2.3, 0.6, 5.7, 3.4, 3.6);
    tree(willow, 20.6, 12.4, 2.6, -0.6, 4.9, 4, 4.2, { flip: true });
    tree(house, 24, 12, 3.6, 1.2, 5.3, 3.8, 2.85);
    tree(house, 22, 12, 5.6, -0.6, 4.9, 3, 2.25, { flip: true });
    foot(...[at(24, 12, 3.6, 1.2)].map(([x, z]) => [x, 5.6, z])[0], 2.4, 5, 23, { tone: 0.7 });
    foot(...[at(22, 12, 5.6, -0.6)].map(([x, z]) => [x, 5.2, z])[0], 2, 5, 24, { tone: 0.55 });
    tree(kid, 23.5, 12, 1.9, 0, 6.05, 0.95, 1.2);
    tree(reeds, 20, 17, 2.6, 0, 4.55, 3, 1.7); tree(reeds, 20, 21, -2.4, 0.4, 4.2, 2.6, 1.5, { a: 0.8 }); tree(reeds, 20, 14.5, 2, -1.2, 4.6, 2.2, 1.3);
    // 川: 紙を残して、横に引いた淡い線だけ
    const water = drawing('water', 1024, 512, (g, q) => {
      for (let i = 0; i < 46; i++) blot(g, 200 + q() * 620, 110 + q() * 290, 90 + q() * 110, 16 + q() * 26, INDIGO, 0.08);
      for (let i = 0; i < 80; i++) { const x = 120 + q() * 680, y = 70 + q() * 370; brush(g, q, [[x, y], [x + 40, y - 3 + q() * 6], [x + 70 + q() * 90, y]], 3 + q() * 3.5, INK, 0.3 + q() * 0.3); }
    });
    const river = stand(water, 1, 1); river.geometry.dispose(); river.geometry = new THREE.PlaneGeometry(16, 9); river.rotation.set(-PI / 2, 0, PI / 4); river.position.set(19, 5.1, 19); group.add(river); shy.push({ m: river, p: prog(22, 17), a: 1 });

    // 3 夏: 滝と深い松の谷(たっぷり濃い墨、しぶきは余白の白)
    mountain(17, 27, 8, -3.5, -5, 2.8, 16, 31, { tone: 1 });
    mountain(17, 27, 8.5, 2.8, -5, 2.6, 18, 32, { tone: 1.05 });
    mountain(12, 27, 7, 4.2, -4, 2.2, 13, 33, { tone: 1 });
    mountain(21, 25, 7.5, -5, -5, 2, 11, 34, { tone: 0.9 });
    mountain(14, 28, 15, 0, -3, 4.5, 17, 35, { tone: 0.55 });
    hill(14, 28, 24, 2, 2, 24, 13, 4, '#565a60', 0.8);
    // 二つの岩の間を落ちる滝
    const fallTex = drawing('waterfall', 256, 1024, (g, q) => {
      for (let i = 0; i < 130; i++) { const k = i % 2 ? 1 : -1, y = 130 + q() * 700; blot(g, 128 + k * (48 + y * 0.055 + q() * 22), y, 16 + q() * 22, 30 + q() * 40, INK, 0.3); }
      poly(g, [[112, 30], [146, 30], [160, 330], [200, 640], [226, 940], [30, 940], [70, 600], [96, 320]], '#fbf8ef');
      for (let i = 0; i < 40; i++) { const x = 100 + q() * 56, y = 40 + q() * 520; brush(g, q, [[x, y], [x + (x - 128) * 0.3, y + 180], [x + (x - 128) * 1.1, y + 330 + q() * 90]], 2 + q() * 6, INK, 0.2 + q() * 0.35); }
      for (const k of [-1, 1]) brush(g, q, [[128 + k * 20, 40], [128 + k * 36, 330], [128 + k * 72, 640], [128 + k * 100, 900]], 15, INK, 0.9);
      for (let i = 0; i < 80; i++) blot(g, 20 + q() * 216, 850 + q() * 150, 18 + q() * 34, 14 + q() * 22, PAPER, 0.85);
      g.globalCompositeOperation = 'destination-out'; const fade = g.createLinearGradient(0, 0, 0, 260); fade.addColorStop(0, '#000'); fade.addColorStop(1, '#0000'); g.fillStyle = fade; g.fillRect(0, 0, 256, 260); g.globalCompositeOperation = 'source-over';
    });
    { const [fx, fz] = at(16, 28, 3.7, 0.2); const m = add(fallTex, 5.6, 11.5, fx, -0.6, fz); anim.push((t) => { m.scale.x = 1 + Math.sin(t * 7) * 0.025; }); }
    mist(16, 28, 3.3, 0.2, -0.2, 7, 2.6, 1);
    const drops = [];
    for (let i = 0; i < 46; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.05 + r() * 0.08, 8), new THREE.MeshBasicMaterial({ color: C(i % 3 ? '#ffffff' : '#777d85'), fog: false })); d.rotation.y = PI / 4; const [fx, fz] = at(16, 28, 3.4, 0.2); group.add(d); drops.push({ d, fx, fz, a: r() * TAU, v: 0.5 + r(), o: r() }); }
    anim.push((t) => drops.forEach((q) => { const k = (t * q.v + q.o) % 1; q.d.position.set(q.fx + Math.cos(q.a) * k * 1.6, 0.6 + Math.sin(k * PI) * 1.4, q.fz - Math.cos(q.a) * k * 1.6); q.d.scale.setScalar(1 - k); }));
    tree(pine(0), 19.6, 26.5, 2.4, -0.6, 3.9, 3.4, 4);
    tree(pine(1), 15, 28.4, 2.4, -3, 3.2, 3.4, 4);
    tree(pine(0), 12.4, 26.2, 1.9, 0.6, 3.1, 3, 3.5, { flip: true });
    tree(pine(1), 16, 28, 4, 4.4, 2.4, 4.2, 4.9);
    tree(pine(0), 9, 28, 3, -0.5, 1.8, 3.6, 4.2);
    foot(17.6, 5.4, 27.4, 0.9, 8, 36); foot(12.6, 4.7, 26, 1.1, 9, 37);
    const ape = (() => { const [px, pz] = at(14, 28.4, 2.2, 1.4); return add(monkey, 1.5, 1.8, px, 6.3, pz); })();
    const apeY = ape.position.y;

    // 4 秋: 橋と市、旅人と驢馬。藍と代赭をほんの少し
    mountain(1, 37, 9, -3, -6, 2.4, 12, 41, { tone: 0.7 });
    mountain(1, 37, 12, 3, -6, 2.8, 10, 42, { tone: 0.5, blunt: 0.3 });
    mountain(-4, 41, 8, -0.5, -6, 1.8, 11, 43, { tone: 0.82 });
    hill(0, 38, 18, -3, -1, 22, 8, 5, '#8d8782', 0.8);
    const maple = drawing('maple', 448, 448, (g, q) => {
      brush(g, q, [[220, 440], [240, 330], [200, 240], [240, 150]], 30);
      brush(g, q, [[222, 270], [130, 200], [80, 190]], 12); brush(g, q, [[215, 220], [320, 170], [380, 120]], 12);
      for (const [cx, cy] of [[90, 180], [150, 150], [240, 120], [310, 150], [375, 120], [200, 90], [280, 80], [130, 220]]) for (let i = 0; i < 60; i++) blot(g, cx + (q() - 0.5) * 100, cy + (q() - 0.5) * 66, 7, 6, q() < 0.7 ? OCHRE : RED, 0.75);
    });
    tree(maple, 3, 35, 2.6, -1.4, 1, 3.6, 3.6);
    tree(maple, -3, 40, 3.4, 1.8, 0.4, 3.2, 3.2, { flip: true });
    tree(house, -1, 39, 3.4, -0.4, 0.9, 3.2, 2.4);
    tree(house, -4, 41, 3, 0.4, 0.8, 2.8, 2.1, { flip: true });
    for (const [x, z, d, s, seed] of [[-1, 39, 3.4, -0.4, 44], [-4, 41, 3, 0.4, 45]]) { const [px, pz] = at(x, z, d, s); foot(px, 1.3, pz, 2, 6, seed, { tone: 0.75 }); }
    const arches = drawing('arches', 1024, 256, (g, q) => {
      const top = (x) => 66 - 40 * Math.sin(PI * x / 1024);
      for (let i = 0; i < 3; i++) {
        const x0 = 60 + i * 310, x1 = x0 + 290;
        poly(g, [[x0, top(x0)], [x1, top(x1)], [x1, 220], [x1 - 34, 220], [x1 - 80, 130], [(x0 + x1) / 2, 100], [x0 + 80, 130], [x0 + 34, 220], [x0, 220]], '#7d7266', 0.8);
        brush(g, q, [[x0 + 30, 226], [x0 + 70, 130], [(x0 + x1) / 2, 92], [x1 - 70, 130], [x1 - 30, 226]], 26);
      }
      brush(g, q, [[10, 78], [260, 50], [512, 30], [770, 50], [1014, 78]], 20);
    });
    { const [px, pz] = at(0, 37.4, -1.35); const m = add(arches, 9.4, 2.35, px, 0.05, pz); m.renderOrder = 2; }
    const rail = drawing('rail', 1024, 192, (g, q) => {
      const top = (x) => 60 - 40 * Math.sin(PI * x / 1024);
      for (const dy of [0, 44]) brush(g, q, [0, 1, 2, 3, 4].map((i) => [10 + i * 251, top(10 + i * 251) + dy]), 13);
      for (let x = 30; x < 1024; x += 138) brush(g, q, [[x, top(x) - 16], [x + 3, top(x) + 110]], 16);
    });
    { const [px, pz] = at(0, 37.4, 1.3); add(rail, 8.6, 1.6, px, 1.35, pz); }
    // 市の品台と客
    const stall = drawing('stall', 320, 256, (g, q) => { poly(g, [[30, 90], [290, 84], [306, 132], [16, 138]], INDIGO, 0.8); brush(g, q, [[16, 138], [30, 90], [290, 84], [306, 132], [16, 138]], 9); for (const x of [36, 284]) brush(g, q, [[x, 130], [x, 244]], 10); brush(g, q, [[30, 204], [160, 200], [292, 204]], 13); for (let i = 0; i < 9; i++) blot(g, 56 + i * 25, 186, 14, 13, i % 3 ? OCHRE : RED, 0.95); });
    tree(stall, -2.4, 39.8, 1.9, 0.2, 1.75, 1.7, 1.36);
    tree(walkerBack, -2.4, 39.8, 1.3, 1.2, 2.05, 1.5, 1.88);
    tree(kid, -3.6, 40.8, 1.9, -0.4, 1.7, 0.95, 1.2);
    const don = (() => { const [px, pz] = at(3.2, 34.8, 1.7, 0.3); return add(donkey, 2.7, 1.93, px, 2.25, pz, { flip: false }); })();
    const lead = (() => { const [px, pz] = at(3.2, 34.8, 1.7, -1.1); return add(walker, 1.6, 2, px, 2.25, pz, { flip: true }); })();
    { const [px, pz] = at(3.2, 34.8, 1.9, -0.3); foot(px, 2.28, pz, 1.7, 5, 46, { tone: 0.7 }); }
    foot(-4.6, 1.8, 40.4, 1.2, 6, 47);
    tree(reeds, 0, 37.4, -1.8, 0.8, -0.3, 2.6, 1.5, { a: 0.85 });
    const stream = stand(water, 1, 1); stream.geometry = new THREE.PlaneGeometry(11, 6); stream.rotation.set(-PI / 2, 0, PI / 4); stream.position.set(0, 0.1, 37.4); group.add(stream); shy.push({ m: stream, p: prog(1, 37), a: 1 });

    // 5 秋の夜: 月と霧の湖、遠くの雁
    const [nx, nz] = at(-11, 41, 17, 0);
    const night = add(nightTex, 32, 24, nx, -8, nz, { a: 0.95 }); night.renderOrder = -5;
    hill(-11, 41, 13, -3, -1.4, 18, 5, 6, '#3c404c', 0.85);
    hill(-11, 41, 10, 5, -1.6, 12, 3.6, 7, '#2e323c', 0.9);
    const lake = stand(water, 1, 1); lake.geometry = new THREE.PlaneGeometry(17, 11); lake.rotation.set(-PI / 2, 0, PI / 4); lake.position.set(-11, -0.3, 41); group.add(lake); shy.push({ m: lake, p: prog(-8, 40), a: 1 });
    const moonR = lie(drawing('moonr', 256, 256, (g, q) => { blot(g, 128, 128, 120, 120, '#3a3d48', 0.55); g.fillStyle = PAPER; g.beginPath(); g.arc(128, 128, 62, 0, TAU); g.fill(); }), 3, 3);
    { const [px, pz] = at(-11, 41, 1.6, 0.4); moonR.position.set(px, -0.25, pz); group.add(moonR); anim.push((t, w) => { const b = w.ball, near = Math.abs(b.x + 11) < 3 ? 1 : 0.25; moonR.scale.set(1 + Math.sin(t * 9) * 0.09 * near, 1 + Math.cos(t * 7) * 0.07 * near, 1); }); }
    const flock = [];
    for (let i = 0; i < 7; i++) { const [px, pz] = at(-11, 41, 9, -4 + i * 0.9 + (i % 2) * 0.3); const b = add(goose(i % 2), 0.9, 0.68, px, 6 + Math.abs(i - 3) * 0.35, pz); b.scale.x = -1; flock.push({ b, px, pz, i }); }
    anim.push((t) => flock.forEach((q) => { const s = (t * 0.3) % 9 - 4; q.b.position.x = q.px - s * 0.707; q.b.position.z = q.pz + s * 0.707; q.b.material.map = goose(Math.sin(t * 4 + q.i) > 0 ? 1 : 0); }));
    mist(-11, 41, 5, -2, -0.6, 10, 2.2, 0.9); mist(-9, 41, -3.5, 2, -1.8, 9, 2, 0.7);
    foot(-6.4, 1.8, 41, 1.1, 5, 51);

    // 6 冬: 雪の大岩山と黒い空。縦に一本走る強い岩の線
    const [gx, gz] = [-26, 47];
    const [sx, sz] = at(gx, gz, 24, 0);
    const winterSky = add(snowSky, 82, 60, sx, -18, sz, { a: 1 }); winterSky.renderOrder = -4;
    mountain(gx, gz, 12, -0.4, -6, 7.6, 25, 61, { tone: 1, snow: 1, lean: 0.06, mist: 0.24, nu: 40, nv: 34, blunt: 0.62 });
    mountain(gx, gz, 10, -8, -6, 3.2, 15, 62, { tone: 1, snow: 1 });
    mountain(gx, gz, 11, 7.5, -6, 3.4, 16.5, 63, { tone: 0.95, snow: 1 });
    mountain(-19, 40, 8, 1.5, -5, 2, 11, 64, { tone: 0.8, snow: 1 });
    // 一本の岩の線
    const line = drawing('cliffline', 256, 1024, (g, q) => {
      brush(g, q, [[150, 10], [112, 170], [146, 330], [120, 470], [134, 650], [108, 800], [128, 1010]], 62);
      brush(g, q, [[128, 200], [80, 300], [64, 380]], 22); brush(g, q, [[134, 540], [190, 620], [200, 720]], 18);
    });
    { const [px, pz] = at(gx, gz, 5.6, -0.4); const m = add(line, 2.6, 16, px, 3.2, pz); m.renderOrder = 2; }
    hill(-20, 41, 17, -6, 0, 18, 9, 8, '#5d6068', 0.8);
    tree(pine(1), -18, 40.6, 2.6, -0.8, 2.2, 2.6, 3);
    tree(pine(0), -22, 43.4, 2.2, 0.8, 2, 2.2, 2.6, { flip: true });
    tree(bamboo, -20.6, 40.8, 2, 0, 2.6, 1.3, 2.3);
    // 雪の下の赤い椿
    const camellia = drawing('camellia', 256, 192, (g, q) => { for (let i = 0; i < 30; i++) blot(g, 40 + q() * 176, 80 + q() * 80, 26, 14, '#2d3a30', 0.85); for (const [x, y] of [[80, 100], [150, 84], [182, 130]]) { for (let n = 0; n < 5; n++) blot(g, x + Math.cos(n * TAU / 5) * 13, y + Math.sin(n * TAU / 5) * 13, 15, 15, '#c0342a', 1); blot(g, x, y, 7, 7, '#e0b84a', 1); } blot(g, 90, 72, 46, 18, '#ffffff', 1); blot(g, 160, 60, 40, 16, '#ffffff', 1); });
    tree(camellia, -20.6, 40.8, 1.7, 1.4, 3, 1.3, 1);
    const hut = (() => { const [px, pz] = at(-23, 45, 3.4, 1.4); foot(px, 3.05, pz, 1.9, 7, 65, { snow: 1 }); return add(house, 2.4, 1.8, px, 3.0, pz, { flip: true }); })();
    const lamp = (() => { const [px, pz] = at(-23, 45, 3.3, 1.4); const m = add(drawing('lamp', 128, 128, (g) => blot(g, 64, 64, 60, 60, '#f0a838', 0.9)), 0.8, 0.8, px + 0.1, 3.05, pz + 0.1); return m; })();
    anim.push((t) => { lamp.scale.setScalar(1 + Math.sin(t * 8) * 0.06); });
    // 雪の足あとと、その先の狐
    for (let i = 0; i < 12; i++) { const [px, pz] = at(-22, 43.4, 1.3 + (i % 2) * 0.22, -1.8 + i * 0.32); const m = lie(drawing('paw', 64, 64, (g) => blot(g, 32, 32, 24, 30, '#4b5060', 0.8)), 0.16, 0.2); m.position.set(px, 2.9, pz); group.add(m); }
    const fx = (() => { const [px, pz] = at(-22, 43.4, 1.6, 2.4); foot(px, 2.95, pz, 0.9, 6, 66, { snow: 1 }); return add(fox, 1.2, 0.84, px, 2.95, pz); })();
    const fox0 = fx.position.clone();
    const flakes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 6), new THREE.MeshBasicMaterial({ color: C('#ffffff'), fog: false }), 260), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI / 4), V = new THREE.Vector3(), K = new THREE.Vector3();
    const seeds = [...Array(260)].map(() => [r(), r(), r(), 0.5 + r()]);
    flakes.frustumCulled = false; group.add(flakes);
    anim.push((t, w) => {
      const b = w.ball, on = ss(66, 74, front.value);
      flakes.visible = on > 0;
      seeds.forEach((s, i) => { V.set(b.x + (s[0] - 0.5) * 18, b.y + 9 - ((s[2] * 12 + t * s[3]) % 12), b.z + (s[1] - 0.5) * 18); K.setScalar(on * s[3]); flakes.setMatrixAt(i, M.compose(V, Q, K)); });
      flakes.instanceMatrix.needsUpdate = true;
    });

    meshes(rocks, group);

    // 春の鶯は、玉が近づくと飛び立つ
    const [ux, uz] = at(36, 6, 2.8, 0.6), bird = add(uguisu, 0.8, 0.66, ux, 8.5, uz); let flew = -1;
    // 締めの朱印
    const stamp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), flat(seal, { depthTest: false, opacity: 0 }));
    stamp.rotation.order = 'YXZ'; stamp.rotation.set(-0.3, PI / 4, -0.06); stamp.renderOrder = 10; stamp.userData.fx = true; group.add(stamp);

    const halo = stand(drawing('halo', 128, 128, (g) => blot(g, 64, 64, 62, 62, PAPER, 1)), 2.6, 2.6, { opacity: 0 }); halo.geometry.translate(0, -1.3, 0); group.add(halo);

    anim.push((t, w) => {
      const b = w.ball;
      front.value = Math.max(front.value, prog(b.x, b.z) + 13);
      for (const q of shy) q.m.material.opacity = q.a * ss(-2, 7, front.value - q.p + 3);
      // 夜の空と冬の空は、その場所にいるときだけ
      night.material.opacity *= ss(1, -4, b.x) * ss(-19, -15, b.x) * 0.9 + 0.05;
      winterSky.material.opacity *= ss(-15, -21, b.x);
      if (flew < 0 && Math.hypot(b.x - ux, b.z - uz) < 4.2) flew = t;
      if (flew >= 0) { const k = t - flew; bird.position.set(ux + k * 0.3, 8.5 + k * 1.6 + Math.sin(k * 20) * 0.08, uz - k * 2); }
      else bird.position.y = 8.5 + Math.max(0, Math.sin(t * 2.3)) * 0.06;
      // 猿は月へ手をのばすように揺れる
      ape.rotation.z = Math.sin(t * 1.4) * 0.14; ape.position.y = apeY + Math.sin(t * 2.8) * 0.06;
      // 驢馬は玉が来ると首を振る
      const near = Math.hypot(b.x - 3, b.z - 34.6) < 4;
      don.rotation.z = near ? Math.sin(t * 11) * 0.09 : 0; lead.rotation.z = near ? Math.sin(t * 3) * 0.05 : 0;
      // 狐は一度はねる
      const jump = Math.hypot(b.x + 22, b.z - 43.4) < 2.8;
      fx.position.y = fox0.y + (jump ? Math.abs(Math.sin(t * 7)) * 0.45 : 0);
      if (w.done && S.win < 0) S.win = t;
      // 最後の点のまわりに余白を残す
      halo.material.opacity = ss(-22, -25, b.x) * 0.95; halo.position.set(b.x - 0.5, b.y, b.z - 0.5);
      const k = S.win < 0 ? 0 : clamp((t - S.win - 0.7) * 3, 0, 1);
      stamp.material.opacity = k; stamp.position.set(-21, 2.2, 43.6); stamp.scale.setScalar(1 + (1 - k) * 0.8);
    });
  },
  mood(t, w, env) {
    const { camera, ball } = env, b = w.ball, dt = Math.min(0.05, env.dt || 0.016);
    env.bloom && (env.bloom.strength = 0);
    if (!ball) return;
    // 場所ごとの見方: [x の値, 横の向き, 高さ, 距離の倍率, 画角, 見上げる高さ]
    const VIEWS = {
      spring: [0, 0.9, 0.82, 0.9, 30, 1.6],
      river: [0, 1.15, 0.5, 0.82, 34, 1.3],
      pine: [0, 1, 0.26, 0.78, 40, 3.2],
      chute: [0, 0.55, 0.62, 0.82, 38, 1.4],
      bridge: [0, 1.25, 0.55, 0.68, 32, 1.1],
      lake: [0, 1, 0.22, 0.95, 37, 1.9],
      snow: [0, 1.1, 0.5, 0.82, 34, 1.9],
      end: [0, 1, 0.07, 0.86, 50, 6.4],
    };
    const p = b.z - b.x;
    const key = w.done || (b.x < -22.6 && b.z > 43.5) ? 'end' : b.x < -15.6 ? 'snow' : b.x < -5.4 && b.z > 37 ? 'lake' : p > 28 && b.x < 4 ? 'bridge' : p > 17 && b.x < 10.5 ? 'chute' : b.z > 22 ? 'pine' : b.z > 10.6 ? 'river' : 'spring';
    const to = VIEWS[key];
    if (!S.cam || S.t === undefined || t < S.t) S.cam = to.slice();
    S.t = t;
    const f = 1 - Math.exp(-(key === 'end' ? 1.3 : 1.5) * dt);
    for (let i = 1; i < 6; i++) S.cam[i] += (to[i] - S.cam[i]) * f;
    const [, side, up, far, fov, look] = S.cam;
    // ゲーム側が置き直したときだけ、距離を覚え直す
    if (!S.set || camera.position.distanceTo(S.set) > 1e-3) S.len = camera.position.length();
    camera.position.set(side, up, 2 - side).normalize().multiplyScalar(S.len * far);
    (S.set ||= new THREE.Vector3()).copy(camera.position);
    const tall = camera.aspect < 1 ? 1.12 : 1;
    camera.fov = fov * tall; camera.updateProjectionMatrix();
    camera.lookAt(0, look, 0);
  },
  post: {
    uniforms: {},
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 q=gl_FragCoord.xy;
        // にじみ: 紙の目に沿って少しずらして読む
        vec2 d=(vec2(n(q*.23), n(q*.23+9.))-.5)*px*3.2;
        vec3 c=texture2D(tDiffuse, v+d).rgb;
        float fib=n(vec2(q.x*.9, q.y*.09))*.5+n(vec2(q.x*.08, q.y*.85))*.5;
        float grain=n(q*.55);
        float dark=1.-dot(c,vec3(.33));
        c*=1.-(fib-.5)*.09-(grain-.5)*(.05+.10*dark);
        vec2 e=v-.5; c*=1.-dot(e,e)*.12;
        gl_FragColor=vec4(c,1.);
      }`,
  },
};
