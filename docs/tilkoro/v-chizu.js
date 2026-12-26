// 白い地図の見た目。玉が通った所から、下書きの紙に色が差して、地形と町が起き上がる
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
// 紙の範囲と、インクの濃さを持つ升目
const X0 = -26, X1 = 46, Z0 = -16, Z1 = 52, SW = X1 - X0, SH = Z1 - Z0;
const TW = 288, TH = 272, REACH = 6.4;
const ink = new Uint8Array(TW * TH * 4);
const inkTex = new THREE.DataTexture(ink, TW, TH, THREE.RGBAFormat);
inkTex.magFilter = inkTex.minFilter = THREE.LinearFilter; inkTex.needsUpdate = true;
const U = { uInk: { value: inkTex }, uFin: { value: 0 }, uT: { value: 0 }, uDusk: { value: 0 } };
const smooth = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, k) * (1 - u) + hash(i + 1, k) * u) * (1 - v) + (hash(i, k + 1) * (1 - u) + hash(i + 1, k + 1) * u) * v; };

// ───── インクを置く
let growing = [], owner = null, walked = 0, last = null, born = null;
const wipe = () => { ink.fill(0); for (let n = 3; n < ink.length; n += 4) ink[n] = 255; growing = []; walked = 0; last = null; born = null; inkTex.needsUpdate = true; };
wipe();
function disc(x, z, r, channel) {
  const cx = (x - X0) / SW * TW, cz = (z - Z0) / SH * TH, rx = r / SW * TW, rz = r / SH * TH;
  for (let j = Math.max(0, Math.floor(cz - rz)); j <= Math.min(TH - 1, Math.ceil(cz + rz)); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(TW - 1, Math.ceil(cx + rx)); i++) {
    const d = Math.hypot((i + 0.5 - cx) / rx, (j + 0.5 - cz) / rz), n = (j * TW + i) * 4;
    if (channel === 2) { if (d < 1 && !ink[n + 2]) { ink[n + 2] = Math.round(255 * Math.min(1, (1 - d) * 3)); inkTex.needsUpdate = true; } continue; }
    if (!born && Z0 + (j + 0.5) / TH * SH > coastZ(X0 + (i + 0.5) / TW * SW)) continue;
    const e = d * (0.82 + 0.45 * noise(i * 0.13, j * 0.13));
    const want = Math.round(255 * (1 - smooth(0.6, 1.05, e)));
    if (want > ink[n]) { if (ink[n] === ink[n + 1]) growing.push(n); ink[n] = want; }
  }
}
function flow(dt) {
  if (!growing.length) return;
  const step = Math.max(1, Math.round(dt * 290)); let k = 0;
  for (const n of growing) { const v = Math.min(ink[n], ink[n + 1] + step); ink[n + 1] = v; if (v < ink[n]) growing[k++] = n; }
  growing.length = k; inkTex.needsUpdate = true;
}

// ───── 材質に下書きと色を差す
const HEAD = `
uniform sampler2D uInk;uniform float uFin,uT,uDusk;varying vec3 vMap;
float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}
float c3(vec3 i){return fract(sin(dot(i,vec3(127.1,311.7,74.7)))*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(c3(i),c3(i+vec3(1,0,0)),f.x),mix(c3(i+vec3(0,1,0)),c3(i+vec3(1,1,0)),f.x),f.y),mix(mix(c3(i+vec3(0,0,1)),c3(i+vec3(1,0,1)),f.x),mix(c3(i+vec3(0,1,1)),c3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 mapUv(vec2 p){return (p-vec2(${X0}.,${Z0}.))/vec2(${SW}.,${SH}.);}
vec3 paperCol(vec2 p,float tone){float f=cn(p*9.)*.5+cn(p*27.)*.5;float fold=smoothstep(.09,0.,abs(fract((p.x+7.)/17.5)-.5)*17.5)+smoothstep(.09,0.,abs(fract((p.y+3.)/15.)-.5)*15.);return vec3(tone)*vec3(1.,.965,.89)*(.94+.1*f-.07*fold+.05*cn(p*.35));}
// 絵の具が紙にしみる形。shown は塗れた所、bleed は先に走る薄い水、戻り値は縁にたまる顔料
float wetness(vec3 p,out float shown,out float bleed){float n=(vn(p*1.3)-.5)*.5+(vn(p*3.9)-.5)*.3+(vn(p*11.)-.5)*.16;float k=texture2D(uInk,mapUv(p.xz)).g+n;shown=smoothstep(.45,.52,k);bleed=smoothstep(.16,.5,k)*smoothstep(.3,.75,vn(p*7.)+k*.5-.2);return smoothstep(.45,.51,k)*(1.-smoothstep(.52,.7,k));}
`;
// kind: floor は道の面、side は切り口
function inked(m, kind) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vMap;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMap=position;');
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float shown,bleed;float wet=wetness(vMap,shown,bleed);
      vec3 pap=paperCol(vMap.xz,${kind === 'side' ? '.62' : '.72'});
      ${kind === 'side'
    ? 'float hatch=smoothstep(.36,.5,abs(fract((vMap.x+vMap.z+vMap.y*1.7)*2.6)-.5));float ly=vMap.y*1.5+.5*cn(vMap.xz*.8);float seam=smoothstep(.07,0.,abs(fract(ly)-.5));pap*=1.-hatch*.13-seam*.3;diffuseColor.rgb*=(.72+.5*ch(vec2(floor(ly+.5),3.)))*(1.-seam*.45);'
    : 'vec2 g=abs(fract(vMap.xz)-.5);pap*=1.-.07*smoothstep(.46,.5,max(g.x,g.y));'}
      ${kind === 'floor' ? 'float ph=smoothstep(.34,.5,abs(fract((vMap.x-vMap.z)*3.1+.35*cn(vMap.xz*2.3))-.5))*smoothstep(.34,.62,cn(vMap.xz*1.15));pap*=1.-ph*.42;pap*=.9+.14*cn(vMap.xz*.55);' : ''}
      diffuseColor.rgb*=.9+.2*vn(vMap*2.1);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*diffuseColor.rgb*1.1,wet*.7);
      diffuseColor.rgb=mix(pap,diffuseColor.rgb,max(shown,bleed*.45));
      ${kind === 'floor' ? 'float tr=texture2D(uInk,mapUv(vMap.xz)).b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.055,.025),smoothstep(.25,.6,tr)*.92);' : ''}
    }`);
  };
  m.customProgramCacheKey = () => 'chizu-' + kind;
  return m;
}

// 海竜の背に乗った所から、海の色が輪になって一気に広がる
function seaBirth(R) {
  for (let i = 0; i < TW; i++) { const x = X0 + (i + 0.5) / TW * SW, c = coastZ(x) - 0.5; for (let j = Math.max(0, Math.floor((c - Z0) / SH * TH)); j < TH; j++) {
    const z = Z0 + (j + 0.5) / TH * SH, d = Math.hypot(x - born.x, z - born.z) + (noise(x * 0.6, z * 0.6) - 0.5) * 2.5, v = Math.round(255 * (1 - smooth(R - 3, R, d))), n = (j * TW + i) * 4;
    if (v > ink[n]) ink[n] = v; if (v > ink[n + 1]) ink[n + 1] = v;
  } }
  inkTex.needsUpdate = true;
}

// 描き上がるときは、通らなかった海にも薄く色が差す
function seaWash(k) {
  const v = Math.round(255 * k);
  for (let i = 0; i < TW; i++) { const x = X0 + (i + 0.5) / TW * SW, c = coastZ(x); for (let j = Math.max(0, Math.ceil((c + 0.6 - Z0) / SH * TH)); j < TH; j++) { const n = (j * TW + i) * 4 + 1; if (ink[n] < v) ink[n] = v; } }
  inkTex.needsUpdate = true;
}

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 97 + size)), srgb));
const speckle = (g, s, r, n, cols, lo, hi) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * s, r() * s, lo + r() * (hi - lo), (lo + r() * (hi - lo)) * 0.6, r() * 3, 0, TAU); g.fill(); } };
const P = {
  fiber: () => pic('fiber', 1024, (g, s, r) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) { g.strokeStyle = r() < 0.55 ? `rgba(120,96,60,${0.05 + r() * 0.13})` : `rgba(255,255,255,${0.4 + r() * 0.5})`; g.lineWidth = 0.6 + r() * 1.4; const x = r() * s, y = r() * s, a = r() * TAU, l = 4 + r() * 22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 4 * r(), y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    speckle(g, s, r, 500, ['rgba(130,100,60,.18)', 'rgba(90,70,45,.12)'], 0.5, 2);
  }),
  brush: () => pic('brush', 1024, (g, s, r) => {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { const l = r() < 0.5 ? 255 : 120; g.strokeStyle = `rgba(${l},${l},${l},${0.08 + r() * 0.2})`; g.lineWidth = 2 + r() * 9; g.lineCap = 'round'; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 24, y - 8 - r() * 8, x + 40 + r() * 36, y - r() * 6); g.stroke(); }
  }),
  road: () => pic('road', 512, (g, s, r) => {
    g.fillStyle = '#e9c583'; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, ['#f6dca4', '#cfa25c', '#fbe9bd', '#b98a4c'], 1.5, 7);
    g.strokeStyle = 'rgba(120,80,30,.35)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + r() * 20, y + r() * 8 - 4); g.stroke(); }
  }),
  plank: () => pic('plank', 512, (g, s, r) => {
    const n = 12; for (let i = 0; i < n; i++) { g.fillStyle = `hsl(${24 + r() * 10},${50 + r() * 12}%,${36 + r() * 16}%)`; g.fillRect(i * s / n, 0, s / n, s); g.fillStyle = 'rgba(40,20,8,.7)'; g.fillRect(i * s / n, 0, 5, s); for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(60,30,10,.25)'; g.fillRect(i * s / n + r() * s / n, r() * s, 2, 30 + r() * 90); } }
  }),
  snow: () => pic('snowp', 512, (g, s, r) => { g.fillStyle = '#eef5ff'; g.fillRect(0, 0, s, s); speckle(g, s, r, 700, ['#ffffff', '#cfe0f8', '#dcebff'], 2, 14); g.strokeStyle = 'rgba(80,120,190,.35)'; g.lineWidth = 3; for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.arc(x, y, 12 + r() * 18, 0.6, 2.4); g.stroke(); } }),
  cobble: () => pic('cobble-c', 512, (g, s, r) => { g.fillStyle = '#8b7a66'; g.fillRect(0, 0, s, s); const n = 10, q = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = `hsl(${24 + r() * 16},${18 + r() * 20}%,${62 + r() * 18}%)`; g.beginPath(); g.ellipse(((i + (j & 1) / 2) * q + q / 2) % s, j * q + q / 2, q * 0.44, q * 0.4, 0, 0, TAU); g.fill(); } }),
  parch: () => pic('parch', 512, (g, s, r) => { g.fillStyle = '#e2d39a'; g.fillRect(0, 0, s, s); speckle(g, s, r, 500, ['#efe2b2', '#cdbb7c', '#b9c486'], 3, 18); g.strokeStyle = 'rgba(90,110,50,.45)'; g.lineWidth = 2.5; for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x - 4, y - 7); g.lineTo(x, y); g.lineTo(x + 4, y - 8); g.stroke(); } }),
  scale: () => pic('scale', 512, (g, s) => { const n = 8, q = s / n; g.fillStyle = '#3d7468'; g.fillRect(0, 0, s, s); for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) { const x = (i + (j & 1) / 2) * q, y = j * q / 2; for (const [k, c] of [[0.62, '#2a524a'], [0.52, '#7fae98'], [0.3, '#5c9482'], [0.1, '#e8c35a']]) { g.fillStyle = c; g.beginPath(); g.arc(x + q / 2, y, q * k, 0, Math.PI); g.fill(); } } }),
  strata: () => pic('strata', 512, (g, s, r) => { let y = 0, i = 0; while (y < s) { const h = 14 + r() * 40; g.fillStyle = ['#c98f55', '#a96d3f', '#dcae72', '#8d5a3a', '#e7c593'][i++ % 5]; g.fillRect(0, y, s, h); g.fillStyle = 'rgba(70,38,16,.55)'; g.fillRect(0, y, s, 3); y += h; } speckle(g, s, r, 700, ['rgba(255,235,200,.4)', 'rgba(70,40,20,.3)'], 1, 4); }),
  rose: () => pic('rose', 1024, (g, s) => {
    const c = s / 2; g.fillStyle = '#efdcae'; g.fillRect(0, 0, s, s);
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(c, c, r * c, 0, TAU); g.stroke(); };
    g.fillStyle = '#2b4a7d'; g.beginPath(); g.arc(c, c, c * 0.98, 0, TAU); g.arc(c, c, c * 0.84, 0, TAU, true); g.fill();
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; g.fillStyle = i % 2 ? '#f4e6bc' : '#c9432c'; g.beginPath(); g.arc(c, c, c * 0.955, a, a + TAU / 64); g.arc(c, c, c * 0.905, a + TAU / 64, a, true); g.fill(); }
    ring(0.84, 8, '#d8a83c'); ring(0.6, 4, '#7a5a2a'); ring(0.3, 4, '#7a5a2a');
    const point = (a, r, w, l, d) => { for (const [side, col] of [[-1, l], [1, d]]) { g.fillStyle = col; g.beginPath(); g.moveTo(c + Math.sin(a) * r * c, c - Math.cos(a) * r * c); g.lineTo(c + Math.sin(a + side * w) * c * 0.17, c - Math.cos(a + side * w) * c * 0.17); g.lineTo(c, c); g.closePath(); g.fill(); } };
    for (let i = 0; i < 8; i++) point((i + 0.5) * TAU / 8, 0.62, 0.5, '#e7c878', '#8a6a30');
    for (let i = 0; i < 4; i++) point((i + 0.5) * TAU / 4, 0.76, 0.62, '#5f86b8', '#213a63');
    for (let i = 0; i < 4; i++) point(i * TAU / 4, 0.82, 0.7, i ? '#e2573c' : '#e8452c', '#7e2416');
    g.fillStyle = '#d8a83c'; g.beginPath(); g.arc(c, c, c * 0.09, 0, TAU); g.fill();
  }),
};

// ───── 材質
const M = {
  main: () => once('m-main', () => inked(phys({ map: P.parch(), roughness: 0.92, vertexColors: true }), 'floor')),
  road: () => once('m-road', () => inked(phys({ map: P.road(), bumpMap: P.road(), bumpScale: 1, roughness: 0.9, vertexColors: true }), 'floor')),
  log: () => once('m-log', () => inked(phys({ map: P.plank(), bumpMap: P.plank(), bumpScale: 1.5, roughness: 0.7, vertexColors: true }), 'floor')),
  snow: () => once('m-snow', () => inked(phys({ map: P.snow(), roughness: 0.65, vertexColors: true }), 'floor')),
  mill: () => once('m-mill', () => inked(phys({ map: P.cobble(), bumpMap: P.cobble(), bumpScale: 1.5, roughness: 0.85, vertexColors: true }), 'floor')),
  serpent: () => once('m-serpent', () => inked(phys({ map: P.scale(), bumpMap: P.scale(), bumpScale: 2, roughness: 0.3, clearcoat: 0.8, vertexColors: true }), 'floor')),
  compass: () => once('m-compass', () => {
    const t = P.rose().clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const k = 4 / 6.3; t.repeat.set(k, -k); t.offset.set(0.5 - 31.2 / 4 * k, 0.5 + 18 / 4 * k);
    return inked(phys({ map: t, roughness: 0.55, clearcoat: 0.4, vertexColors: true }), 'floor');
  }),
  side: () => once('m-side', () => inked(phys({ color: '#d9b483', map: P.fiber(), roughness: 0.95, side: THREE.DoubleSide }), 'side')),
};
const KIND = { road: 'road', coast: 'road', log: 'log', ridge: 'snow', snow: 'snow', mill: 'mill', serpent: 'serpent', compass: 'compass' };

// ───── 紙に描いて切り抜き、起こして立てた絵。下書きのうちは灰色で寝ている。描き上がると北を上に寝かせて地図の挿絵になる
const POPV = `
attribute vec3 aAnchor,aCut;uniform sampler2D uInk;uniform float uFin;varying float vK;varying vec3 vMap;
`;
const POPMOVE = `
vec3 transformed;
{ float h=fract(sin(dot(aAnchor.xz,vec2(12.9,78.2)))*43758.5);
  float k0=texture2D(uInk,(aAnchor.xz-vec2(${X0}.,${Z0}.))/vec2(${SW}.,${SH}.)).g,k=clamp((k0-h*.35)/.65,0.,1.);
  float e=k*k*(3.-2.*k)+sin(k*3.14159)*.22*k;
  vec3 R=normalize(mix(vec3(.707,0.,-.707),vec3(1.,0.,0.),uFin));
  vec3 Up=normalize(mix(vec3(-.7,.04,-.7),mix(vec3(-.22,.95,-.22),vec3(0.,.6,-.8),uFin),e));
  transformed=vec3(aAnchor.x,aAnchor.y*smoothstep(.05,.95,k0)+.03,aAnchor.z)+R*aCut.x+Up*aCut.y+cross(R,Up)*aCut.z;
  vK=k;vMap=transformed; }
`;
const popPatch = (m, color) => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = POPV + sh.vertexShader.replace('#include <begin_vertex>', POPMOVE);
    if (color) sh.fragmentShader = HEAD + 'varying float vK;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb*=(.84+.3*vn(vMap*4.))*(.94+.12*vn(vMap*17.));
      diffuseColor.rgb=mix(paperCol(vMap.xz,.72)*mix(.5,1.03,smoothstep(.0,.07,diffuseColor.g)),diffuseColor.rgb,smoothstep(.04,.45,vK));
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.72,.62),uDusk);`);
  };
  m.customProgramCacheKey = () => 'chizu-cut' + (color ? '' : '-d');
  return m;
};
const popMat = () => once('m-pop', () => popPatch(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), true));
const popDepth = () => once('m-popd', () => popPatch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), false));

// 切り抜きの形。u は右、v は上
const SUMI = '#2e1f14';
const circ = (cx, cy, rx, ry, n = 14, wob = 0, a0 = 0, a1 = TAU) => Array.from({ length: a1 - a0 >= TAU ? n : n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, w = 1 + wob * (i % 2 ? 1 : -1); return [cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w]; });
const quad = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
const stroke = (x0, y0, x1, y1, w = 0.03) => { const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d * w / 2, ny = (x1 - x0) / d * w / 2; return [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]]; };
function cutter() {
  const pos = [], col = [], anc = [], cut = [], c = new THREE.Color();
  const fill = (an, pts, hex, d) => {
    const V = pts.map(([u, v]) => new THREE.Vector2(u, v)); c.set(hex);
    for (const tri of THREE.ShapeUtils.triangulateShape(V, [])) for (const i of tri) {
      const [u, v] = pts[i]; pos.push(an[0] + u * 0.707 + d * 0.707, an[1] + v, an[2] - u * 0.707 + d * 0.707); col.push(c.r, c.g, c.b); anc.push(...an); cut.push(u, v, d);
    }
  };
  // 墨の縁取りは、外へ太らせた同じ形を後ろに敷く
  const swell = (pts, w) => {
    let area = 0; pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; area += x * b - a * y; });
    const out = area > 0 ? 1 : -1, n = pts.length;
    const nor = pts.map(([x, y], i) => { const [a, b] = pts[(i + 1) % n], d = Math.hypot(a - x, b - y) || 1; return [(b - y) / d * out, -(a - x) / d * out]; });
    return pts.map(([x, y], i) => { const [ax, ay] = nor[(i + n - 1) % n], [bx, by] = nor[i], k = w / Math.max(0.5, 1 + ax * bx + ay * by); return [x + (ax + bx) * k, y + (ay + by) * k]; });
  };
  return {
    add(an, parts) { let d = 0; for (const [pts, hex, line = 0.04] of parts) { if (line) fill(an, swell(pts, line), SUMI, d); fill(an, pts, hex, d + 0.006); d += 0.012; } },
    mesh() {
      const g = new THREE.BufferGeometry();
      for (const [k, a] of [['position', pos], ['color', col], ['aAnchor', anc], ['aCut', cut]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
      g.computeVertexNormals();
      const o = new THREE.Mesh(g, popMat()); o.customDepthMaterial = popDepth(); o.castShadow = true; o.frustumCulled = false; return o;
    },
  };
}

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, k = 10) => new THREE.CylinderGeometry(r0, r1, h, k);
const cone = (r, h, k = 8) => new THREE.ConeGeometry(r, h, k);
const orb = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
const V3 = (p) => new THREE.Vector3(...p);
const tube = (pts, r, seg = 24, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k);
const mesh = (list, m) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; return o; };
const paintMat = () => once('m-paint', () => phys({ roughness: 0.7, vertexColors: true, side: THREE.DoubleSide }));
const solid = (list) => mesh(list, paintMat());

// ───── 地形
const RIVER = [[24, -16], [19, -6], [13, -3], [8, 7], [12, 9.5], [10, 15], [5, 20], [6.5, 29], [3, 38], [6, 52]];
const coastZ = (x) => 31 - 9.5 * Math.exp(-(((x - 19) / 6.5) ** 2)) + 2.4 * Math.sin(x * 0.21) + 1.2 * Math.sin(x * 0.57 + 1) - (x < -2 ? Math.min(13, (-2 - x) * 1.6) : 0) + (x > 26 ? Math.min(8, (x - 26) * 0.7) : 0);
const seg = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
const riverDist = (x, z) => { let d = 1e9; for (let i = 1; i < RIVER.length; i++) d = Math.min(d, seg(x, z, RIVER[i - 1], RIVER[i])); return d + (noise(x * 0.5, z * 0.5) - 0.5) * 0.9; };
let ROAD = [], heightAt = () => 0;
function survey(lv, world) {
  const hold = [], cap = [];
  for (const c of lv.cells.values()) { const p = [c.x + 0.5, Math.min(...c.h), c.z + 0.5]; hold.push(p); cap.push(p); }
  for (const s of lv.sheets) s.pts.forEach((p) => { cap.push(p); if (s.skin !== 'serpent' && s.skin !== 'log') hold.push(p); });
  for (const m of world.movers) if (m.type === 'tray') for (let i = 0; i <= 12; i++) cap.push([m.a[0] + (m.b[0] - m.a[0]) * i / 12, Math.min(m.a[1], m.b[1]) - 0.3, m.a[2] + (m.b[2] - m.a[2]) * i / 12]);
  for (const f of lv.floats) for (let x = f.x + 0.5; x < f.x + f.w; x++) for (let z = f.z + 0.5; z < f.z + f.d; z++) cap.push([x, f.y1, z]);
  ROAD = cap;
  const raw = (x, z) => {
    let h = 0, top = 99;
    for (const [px, py, pz] of hold) { const d = Math.hypot(px - x, pz - z); if (d < 13) { const t = py - 1.0 - Math.max(0, d - 0.9) * (0.62 + 0.75 * noise(x * 0.4, z * 0.4)); if (t > h) h = t; } }
    for (const [px, py, pz] of cap) if (Math.abs(px - x) < 2 && Math.abs(pz - z) < 2 && Math.hypot(px - x, pz - z) < 1.9) top = Math.min(top, py - 0.9);
    // 路から離れた山
    for (const [mx, mz, mr, mh] of [[30, 3, 9, 9], [39, 12, 7, 6.5], [22, -7, 8, 6], [-20, -5, 7, 4], [-17, 19, 6, 3]]) { const d = Math.hypot(x - mx, z - mz) / mr; if (d < 1) h = Math.max(h, mh * (1 - d) ** 1.35 * (0.75 + 0.5 * noise(x * 0.7, z * 0.7))); }
    h += (noise(x * 0.8, z * 0.8) - 0.5) * 0.5 * Math.min(1, h);
    if (riverDist(x, z) < 1.5) h *= smooth(0.5, 1.5, riverDist(x, z));
    if (z > coastZ(x)) h *= 1 - 0.92 * Math.min(1, 1.6 * Math.exp(-(((x - 20) / 7) ** 2) - ((z - 25) / 6) ** 2));
    return Math.max(0, Math.min(h, top));
  };
  const GX = 109, GZ = 101, H = new Float32Array(GX * GZ);
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) H[j * GX + i] = raw(X0 + i * SW / (GX - 1), Z0 + j * SH / (GZ - 1));
  heightAt = (x, z) => {
    const u = Math.min(GX - 1.001, Math.max(0, (x - X0) / SW * (GX - 1))), v = Math.min(GZ - 1.001, Math.max(0, (z - Z0) / SH * (GZ - 1))), i = u | 0, j = v | 0, f = u - i, g = v - j, n = j * GX + i;
    return (H[n] * (1 - f) + H[n + 1] * f) * (1 - g) + (H[n + GX] * (1 - f) + H[n + GX + 1] * f) * g;
  };
  return { GX, GZ, H };
}

// 土地の色
const REGION = [[-10, 5, '#a9cf6a', 12], [6, 2, '#4f9a55', 11], [24, 10, '#c79a5a', 10], [31, 17, '#8fb456', 8], [36, 25, '#7fae55', 10], [13, 21, '#e3b873', 10], [30, -4, '#8fae66', 14], [-18, 24, '#b9c96a', 12], [22, 21, '#e8cf8a', 6], [-6, -8, '#86b95e', 14]];
function land({ GX, GZ, H }) {
  const g = new THREE.PlaneGeometry(SW, SH, GX - 1, GZ - 1).rotateX(-Math.PI / 2).translate(X0 + SW / 2, 0, Z0 + SH / 2), P = g.attributes.position, n = P.count;
  const col = new Float32Array(n * 3), inkLine = new Float32Array(n * 2), c = new THREE.Color(), q = new THREE.Color(), base = lin('#b7c477');
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), z = P.getZ(i), h = H[i]; P.setY(i, h);
    c.copy(base); let sum = 0.25; const acc = [base.r * 0.25, base.g * 0.25, base.b * 0.25];
    for (const [rx, rz, hex, r] of REGION) { const w = Math.max(0, 1 - Math.hypot(x - rx, z - rz) / r) ** 2 * 3; if (w > 0) { q.copy(lin(hex)); sum += w; acc[0] += q.r * w; acc[1] += q.g * w; acc[2] += q.b * w; } }
    c.setRGB(acc[0] / sum, acc[1] / sum, acc[2] / sum);
    c.multiplyScalar(0.82 + 0.36 * noise(x * 0.55, z * 0.55));
    if (h > 4) c.lerp(lin('#b89064'), smooth(4, 6.5, h) * 0.6);
    if (h > 6.3) c.lerp(lin('#f7fbff'), smooth(6.3, 7.6, h + noise(x, z)));
    const cz = coastZ(x) + (noise(x * 0.7, z * 0.7) - 0.5) * 1.4, sea = z - cz;
    if (sea > -1.6 && h < 0.6) c.copy(lin('#efd9a0'));
    const beach = smooth(23, 27, x) * smooth(-7.5, -4.5, sea + 3 * noise(x * 0.5, z * 0.5) - 1.5) * smooth(15, 19, z);
    c.lerp(lin('#f2d48c'), beach);
    if (sea > 0 && h < 1.2) c.copy(lin('#43b4c4')).lerp(lin('#14508f'), smooth(0.5, 11, sea + 2 * noise(x * 0.25, z * 0.25)));
    const rd = riverDist(x, z);
    if (rd < 1.35 && sea <= 0) c.copy(lin(rd < 0.95 ? '#3f97c9' : '#e8d49a'));
    c.toArray(col, i * 3);
    inkLine[i * 2] = sea; inkLine[i * 2 + 1] = rd;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aLine', new THREE.BufferAttribute(inkLine, 2));
  g.computeVertexNormals();
    const vert = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 aLine;varying vec2 vLine;varying float vH;varying vec3 vMap;uniform sampler2D uInk;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nfloat rn=smoothstep(.05,.95,texture2D(uInk,(position.xz-vec2(${X0}.,${Z0}.))/vec2(${SW}.,${SH}.)).g);\nobjectNormal=normalize(mix(vec3(0.,1.,0.),objectNormal,rn));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvH=position.y;vLine=aLine;transformed.y*=smoothstep(.05,.95,texture2D(uInk,(position.xz-vec2(${X0}.,${Z0}.))/vec2(${SW}.,${SH}.)).g);vMap=transformed;`);
  };
  const m = phys({ vertexColors: true, roughness: 0.93 });
  m.onBeforeCompile = (sh) => {
    vert(sh);
    sh.fragmentShader = HEAD + 'varying vec2 vLine;varying float vH;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float shown,bleed;float wet=wetness(vMap,shown,bleed);
      vec3 pap=paperCol(vMap.xz,.69);
      float fw=fwidth(vH/.85)+1e-4;
      float cont=(1.-smoothstep(0.,fw*1.4,abs(fract(vH/.85+.5)-.5)))*step(.3,vH)*step(fw,.45);
      float shore=smoothstep(.13,0.,abs(vLine.x))+.6*smoothstep(.1,0.,abs(vLine.x-1.1))*step(.4,cn(vMap.xz*1.7));
      float river=smoothstep(.1,0.,abs(vLine.y-1.1))*step(vLine.x,0.);
      float dash=step(.3,cn(vMap.xz*3.1));
      pap=mix(pap,vec3(.13,.12,.13),clamp(cont*.5+(shore+river)*.6,0.,1.)*(.55+.45*dash));
      vec3 col=diffuseColor.rgb;
      float nA=vn(vMap*.8),nB=vn(vMap*3.1),nC=vn(vMap*14.);
      float lv=vH/.85+(nA-.5)*.2,hill=smoothstep(.15,.9,vH);
      col*=mix(1.,.8+.4*ch(vec2(floor(lv),7.)),hill);
      col*=1.-hill*.32*smoothstep(.34,0.,fract(lv));
      col*=(.78+.3*nA+.14*nB)*(.93+.14*nC);
      float sm=smoothstep(-.05,.25,vLine.x)*smoothstep(1.3,.9,vH);
      vec2 q=vMap.xz*vec2(1.15,1.8);q.x+=.5*mod(floor(q.y),2.)+uT*.12;vec2 f=fract(q)-vec2(.5,.15);
      float arc=smoothstep(.08,0.,abs(length(f*vec2(1.,1.25))-.36))*step(0.,f.y)*step(mix(.4,.68,uFin),ch(floor(q)+3.))*sm*step(.5,vLine.x);
      float foam=sm*smoothstep(.7,.1,vLine.x)*smoothstep(.45,.6,vn(vMap*4.+uT*.3));
      col=mix(col,vec3(.8,.9,.9),max(arc*.9,foam));
      float flowl=smoothstep(.06,0.,abs(fract(vLine.y*2.2+.3*cn(vMap.xz))-.5))*step(vLine.y,.85)*step(.5,cn(vMap.xz*1.3))*step(vLine.x,0.);
      col=mix(col,vec3(.8,.92,.96),flowl*.7);
      col*=1.-.42*cont;float tuft=step(.8,cn(vMap.xz*4.3+vH*3.))*step(.5,cn(vMap.xz*.9));col*=1.-.2*tuft*step(1.,vLine.x*-1.);col=mix(col,vec3(.05,.07,.1),(shore+river)*.5);
      col=mix(col,vec3(.2,.05,.19),uDusk*sm*.62);col=mix(col,vec3(1.,.4,.1),uDusk*arc);
      col=mix(col,col*col*1.35,wet*.45);
      diffuseColor.rgb=mix(pap,col,max(shown,bleed*.42));
    }`);
  };
  m.customProgramCacheKey = () => 'chizu-land';
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = false; o.frustumCulled = false;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = vert; d.customProgramCacheKey = () => 'chizu-land-d'; o.customDepthMaterial = d;
  return o;
}

// ───── 地形の上の物
function scenery(group, r) {
  const cutting = cutter(), taken = [];
  const add = (x, z, parts) => cutting.add([x, heightAt(x, z), z], parts);
  const pick3 = (a) => a[(r() * a.length) | 0];
  // 道に掛からず、手前にあるときは道より高くならない場所か
  const free = (x, z, rad, tall) => {
    const y = heightAt(x, z);
    for (const [px, py, pz] of ROAD) {
      const dx = x - px, dz = z - pz; if (dx > 8 || dx < -8 || dz > 8 || dz < -8) continue;
      const d = Math.hypot(dx, dz); if (d < rad + 1.0) return false;
      if (dx + dz > 0 && Math.abs(dx - dz) < 3 && y + tall > py + 0.3 + (dx + dz) * 0.5) return false;
    }
    return !taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + rad);
  };
  const scatter = (n, cx, cz, rx, rz, rad, tall, fn, wet = false) => {
    for (let k = 0, done = 0; k < n * 14 && done < n; k++) {
      const a = r() * TAU, q = Math.sqrt(r()), x = cx + Math.cos(a) * q * rx, z = cz + Math.sin(a) * q * rz, s = 0.75 + r() * 0.55;
      const sea = z - coastZ(x), h = heightAt(x, z);
      if (wet ? !(sea > 1.5 && h < 0.2) : (sea > -0.8 && h < 1) || riverDist(x, z) < 1.3) continue;
      if (!free(x, z, rad * s, tall * s)) continue;
      taken.push([x, z, rad * s]); add(x, z, fn(s)); done++;
    }
  };
  const scale = (s, parts) => parts.map(([p, c, l]) => [p.map(([u, v]) => [u * s, v * s]), c, l]);
  const pine = (s) => { const c = pick3(['#3d7a52', '#4f8a58', '#2f6a4e']); return scale(s, [[quad(0, 0, 0.14, 0.45), '#8a5c36'], [[[-0.52, 0.34], [-0.2, 0.42], [0, 0.3], [0.2, 0.42], [0.52, 0.34], [0.22, 0.8], [0.38, 0.8], [0.14, 1.2], [0.26, 1.18], [0, 1.72], [-0.26, 1.18], [-0.14, 1.2], [-0.38, 0.8], [-0.22, 0.8]], c], [[[0.04, 0.42], [0.42, 0.4], [0.1, 0.85], [0.28, 0.83], [0.06, 1.24], [0.17, 1.21], [0.02, 1.6]], '#24503e', 0], [stroke(-0.28, 0.5, -0.1, 0.68), SUMI, 0], [stroke(-0.18, 0.9, -0.04, 1.06), SUMI, 0]]); };
  const oak = (s) => { const c = pick3(['#8aa84a', '#a8b850', '#6c9446', '#d99c3e', '#c4643a']); return scale(s, [[quad(0, 0, 0.14, 0.6), '#8a5c36'], [circ(0, 0.98, 0.52, 0.55, 18, 0.07), c], [circ(0.12, 0.9, 0.36, 0.4, 8, 0.05, -1.7, 1.1), '#5a6a32', 0], [stroke(-0.3, 1.02, -0.18, 1.2), SUMI, 0], [stroke(-0.18, 1.2, -0.02, 1.14), SUMI, 0], [stroke(-0.16, 0.74, 0, 0.66), SUMI, 0]]); };
  const shroom = (s) => scale(s, [[quad(0, 0, 0.2, 0.42), '#f6e8c8'], [circ(0, 0.38, 0.36, 0.32, 10, 0, 0, Math.PI), '#c2452f'], [circ(-0.12, 0.54, 0.07, 0.06, 6), '#f6e8c8', 0], [circ(0.14, 0.48, 0.05, 0.05, 6), '#f6e8c8', 0]]);
  const house = (s) => {
    const wall = pick3(['#f4e6c4', '#efd8a6', '#e8c49a']), roof = pick3(['#b4432e', '#4a6e92', '#8a3b52', '#c0772c']);
    return scale(s, [[quad(0.2, 0.68, 0.12, 0.34), '#9a6a4a'], [quad(0, 0, 0.78, 0.58), wall], [quad(0.27, 0, 0.24, 0.58), '#c9a878', 0], [[[-0.52, 0.52], [0.52, 0.52], [0.28, 0.98], [-0.24, 0.98]], roof], [stroke(-0.34, 0.68, 0.36, 0.68), SUMI, 0], [stroke(-0.28, 0.83, 0.31, 0.83), SUMI, 0], [quad(-0.18, 0, 0.16, 0.3), '#5a3a26', 0], [quad(0.12, 0.2, 0.16, 0.17), '#4b6e8a', 0.025]]);
  };
  // 古地図の山。片側に影を付け、斜めの線を入れる
  const peak = (s) => { const h = 2 + r() * 0.8, t = (r() - 0.5) * 0.4, c = pick3(['#c29a68', '#b48a5e', '#cfae7c']); return scale(s, [[[[-1.35, 0], [1.35, 0], [0.75, h * 0.5], [0.56, h * 0.55], [t, h], [-0.45, h * 0.7], [-0.62, h * 0.56]], c, 0.06], [[[t, h], [0.56, h * 0.55], [0.75, h * 0.5], [1.35, 0], [0.4, 0], [0.34, h * 0.45]], '#8a6446', 0], [[[t, h], [t + (0.56 - t) * 0.5, h * 0.78], [t + 0.12, h * 0.7], [t - 0.05, h * 0.78], [t - 0.22, h * 0.68], [-0.45 + (t + 0.45) * 0.2, h * 0.76]], '#f4f0e4', 0], ...[0, 1, 2, 3].map((i) => [stroke(0.42 + i * 0.18, h * (0.46 - i * 0.1), 0.36 + i * 0.18, h * (0.2 - i * 0.04), 0.045), SUMI, 0])]); };
  const rock = (s) => scale(s, [[[[-0.34, 0], [0.34, 0], [0.26, 0.24], [0.04, 0.34], [-0.22, 0.22]], pick3(['#b4a892', '#9a9080', '#c8bca2']), 0.03], [stroke(0.06, 0.28, 0.14, 0.06), SUMI, 0]]);
  const tuft = (s) => { const out = [-1, 0, 1].map((i) => [[[i * 0.09 - 0.04, 0], [i * 0.09 + 0.04, 0], [i * 0.2, 0.3 - Math.abs(i) * 0.07]], '#6f8f42', 0.015]); if (r() < 0.45) out.push([circ(0, 0.36, 0.08, 0.08, 7), pick3(['#f6efe0', '#e8b83e', '#d8607a', '#8e76c8']), 0.02]); return scale(s, out); };
  const ship = (s, sail) => () => scale(s, [[stroke(0, 0.2, 0, 1.75, 0.07), '#5a3a22', 0.02], [[[0.06, 0.55], [0.72, 0.62], [0.82, 1.1], [0.6, 1.58], [0.06, 1.62], [0.24, 1.08]], sail], [[[-0.08, 0.62], [-0.66, 0.66], [-0.46, 1.04], [-0.08, 1.36]], sail], [[[0, 1.75], [0.42, 1.66], [0, 1.54]], '#c2452f', 0.025], [[[-0.95, 0.46], [-0.6, 0.02], [0.6, 0.02], [1.02, 0.5], [0.66, 0.4], [-0.6, 0.4]], '#8a5230'], [stroke(-0.72, 0.22, 0.76, 0.24, 0.04), SUMI, 0], ...[-1, 0, 1].map((i) => [circ(i * 0.62, 0.02, 0.32, 0.16, 7, 0, 0, Math.PI), '#d8ecec', 0.02])]);
  const fish = (s, f = 1) => { const c = pick3(['#e8842f', '#c94a3a', '#d9b23c']); return scale(s, [[[[-0.62, 0.3], [-0.95, 0.68], [-0.86, 0.34], [-0.98, 0.04]], c], [[[-0.66, 0.34], [-0.3, 0.66], [0.22, 0.76], [0.66, 0.54], [0.44, 0.46], [0.66, 0.32], [0.2, 0.16], [-0.3, 0.2]], c], [[[-0.18, 0.68], [-0.02, 0.98], [0.24, 0.76]], c, 0.03], [circ(0.38, 0.56, 0.09, 0.09, 8), '#f6efe0', 0.025], [circ(0.41, 0.56, 0.04, 0.04, 6), SUMI, 0], [stroke(0.14, 0.7, 0.14, 0.24, 0.035), SUMI, 0], [stroke(-0.16, 0.56, -0.04, 0.44), SUMI, 0], [stroke(-0.04, 0.44, -0.16, 0.32), SUMI, 0], ...[-1, 0, 1].map((i) => [circ(i * 0.46, 0, 0.26, 0.13, 6, 0, 0, Math.PI), '#d8ecec', 0.02])]).map(([p, c, l]) => [p.map(([u, v]) => [u * f, v]), c, l]); };
  const palm = (s) => scale(s, [[[[-0.09, 0], [0.09, 0], [0.22, 0.8], [0.14, 1.5], [0.03, 1.46], [0.08, 0.8]], '#a8763e'], ...[[-1.0, 1.3], [-0.7, 1.95], [0.15, 2.15], [0.95, 1.85], [1.05, 1.25]].map(([u, v]) => [[[0.1, 1.46], [(0.1 + u) / 2 - (v - 1.46) * 0.22, (1.46 + v) / 2 + 0.24], [u, v], [(0.1 + u) / 2 + 0.04, (1.46 + v) / 2 - 0.02]], '#4f8a4a', 0.03]), ...[-0.06, 0.2].map((u) => [circ(u, 1.4, 0.1, 0.11, 7), '#8a5a2a', 0.02])]);

  // 道ぞいは必ず色が差すので、ここに物を寄せて「描いた」ことが分かるようにする
  const near = [[-12, 7], [13, 21]];
  for (let k = 0, done = 0; k < 2600 && done < 104; k++) {
    const [px, , pz] = ROAD[(r() * ROAD.length) | 0], a = r() * TAU, q = 1.7 + r() * 3.3, x = px + Math.cos(a) * q, z = pz + Math.sin(a) * q;
    if (z > coastZ(x) - 1 || riverDist(x, z) < 1.4) continue;
    const town = near.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 8), pick = r();
    const fn = town && pick < 0.5 ? house : x > 17 && z > 10 && x < 34 && pick < 0.45 ? rock : pick < 0.45 ? pine : pick < 0.72 ? oak : pick < 0.77 ? shroom : tuft, s = 0.6 + r() * 0.45, rad = fn === tuft ? 0.2 : fn === house ? 0.6 : 0.42;
    if (!free(x, z, rad * s, (fn === tuft || fn === rock ? 0.4 : 1.6) * s)) continue;
    taken.push([x, z, rad * s]); add(x, z, fn(s)); done++;
  }
  // 灯台の島と、南の海の船
  const tower = (x, z, s) => { taken.push([x, z, 1.2 * s]); add(x, z, scale(s, [[circ(0, 0, 1.0, 0.45, 10, 0.06, 0, Math.PI), '#c9bfa8'], ...[0, 1, 2, 3].map((i) => [[[-0.46 + i * 0.06, 0.34 + i * 0.55], [0.46 - i * 0.06, 0.34 + i * 0.55], [0.4 - i * 0.06, 0.89 + i * 0.55], [-0.4 + i * 0.06, 0.89 + i * 0.55]], i % 2 ? '#c2432e' : '#f8f0da', 0.03]), [quad(0, 2.54, 0.42, 0.36), '#ffd86a'], [[[-0.34, 2.9], [0.34, 2.9], [0, 3.34]], '#2d3f63']])); };
  tower(14.5, 39, 1.5);
  // 風車
  const millAt = (x, z, s) => { if (!free(x, z, 0.9, 1)) return; taken.push([x, z, 1.1]); const blade = (a) => [[[0.06, 0.1], [0.3, 0.3], [0.26, 1.02], [0.04, 1.0]].map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a), 1.5 + u * Math.sin(a) + v * Math.cos(a)]), '#f8f0da', 0.03]; add(x, z, scale(s, [[[[-0.6, 0], [0.6, 0], [0.4, 1.5], [-0.4, 1.5]], '#efe0bc'], [[[-0.52, 1.46], [0.52, 1.46], [0, 2.1]], '#9a4636'], [quad(0, 0, 0.22, 0.38), '#5a3a26', 0], ...[0, 1, 2, 3].map((i) => blade(i * Math.PI / 2 + 0.5)), [circ(0, 1.5, 0.11, 0.11, 8), '#5a3a26', 0.02]])); };
  millAt(5.6, 22.5, 1.2); millAt(4, 16, 1);
  // 町の塔
  const spire = (x, z, s) => { if (!free(x, z, 0.8, 2)) return; taken.push([x, z, 0.9]); add(x, z, scale(s, [[quad(0, 0, 0.8, 2), '#f0dcae'], [quad(0.26, 0, 0.28, 2), '#c9a878', 0], [[[-0.56, 1.96], [0.56, 1.96], [0, 3.1]], '#4a6e92'], [circ(0, 3.2, 0.1, 0.1, 8), '#e8b53a', 0.025], [circ(0, 1.55, 0.2, 0.2, 10), '#f8f0da', 0.03], [stroke(0, 1.55, 0.1, 1.64, 0.035), SUMI, 0], [quad(0, 0, 0.28, 0.46), '#5a3a26', 0]])); };
  spire(10, 23, 1.15); spire(20, 25.5, 1);

  // 生まれた海。魚がはね、小舟が走る
  for (const [x, z, s, f] of [[16.5, 26, 1.25, 1], [23.5, 27.5, 1.1, -1], [13.5, 32.5, 1, 1], [25.5, 32, 1.2, -1], [22.5, 24.5, 0.8, 1], [15, 23.5, 0.75, -1], [27.5, 36, 1, 1], [12, 37, 0.9, -1], [24, 41, 1.1, 1]]) add(x, z, fish(s, f));
  for (const [x, z, s, c] of [[19.5, 29.5, 1.1, '#f8f0da'], [14.5, 28.5, 0.85, '#f2d9a0'], [26.5, 34.5, 0.95, '#f8f0da'], [15.5, 35, 0.8, '#f4c9a8']]) add(x, z, ship(s, c)());
  // 南の海岸。やしと草
  for (const [x, z, s] of [[33.5, 22, 1.2], [35, 24, 0.9], [32.5, 29.5, 1.15], [28.5, 33, 0.85], [36, 29, 1.3], [34, 33, 1], [29, 22.5, 0.8]]) if (free(x, z, 0.5 * s, 2 * s)) { taken.push([x, z, 0.8 * s]); add(x, z, palm(s)); }
  scatter(40, 32, 27, 8, 9, 0.22, 0.4, tuft);

  for (const [x, z, s] of [[30, 3, 2.6], [36, 9, 2], [26, -2, 1.9], [39, 16, 1.7], [23, -8, 2.2], [-20, -5, 1.8], [33, -6, 2.4], [-16, 19, 1.3]]) { taken.push([x, z, 1.4 * s]); add(x, z, peak(s)); }
  scatter(34, 27, 8, 14, 10, 1.0, 2.4, (s) => peak(s * 0.7));
  scatter(70, 6, -1, 13, 9, 0.52, 1.9, pine);
  scatter(54, 6, 9, 10, 8, 0.52, 1.6, oak);
  scatter(60, -13, -4, 12, 10, 0.55, 1.6, oak);
  scatter(44, -2, -10, 26, 6, 0.55, 1.9, pine);
  scatter(14, 9, 2, 8, 7, 0.4, 0.8, shroom);
  scatter(46, 13, 21, 10, 7, 0.62, 1.2, house);
  scatter(10, -7, 12, 7, 6, 0.62, 1.2, house);
  scatter(36, -16, 22, 10, 8, 0.55, 1.6, oak);
  scatter(36, 34, 20, 9, 8, 0.55, 1.9, pine);
  scatter(12, 22, 16, 5, 5, 0.55, 1.9, pine);
  scatter(50, 26, 16, 16, 14, 0.32, 0.4, rock);
  scatter(110, 8, 10, 32, 24, 0.22, 0.5, tuft);
  for (const [x, z, c] of [[-6, 40, '#f8f0da'], [27, 43, '#f2d9a0'], [3, 46, '#f8f0da'], [33, 37, '#e9e2ff'], [-19, 33, '#f7ece0']]) scatter(1, x, z, 3, 3, 1.4, 1.9, ship(1.25, c), true);
  // くじら
  add(9.5, 34.5, [[[[-1.5, 0.5], [-2.3, 1.25], [-1.85, 1.2], [-1.75, 1.6], [-1.3, 0.8]], '#3d5f8f'], [circ(0, 0.3, 1.5, 1.0, 16, 0, 0, Math.PI), '#3d5f8f'], [[[-0.2, 0.3], [1.48, 0.3], [1.42, 0.62], [0.7, 0.55]], '#dfe6e4', 0], [circ(0.95, 0.8, 0.11, 0.11, 8), '#f8f0da', 0.03], [circ(0.99, 0.8, 0.05, 0.05, 6), SUMI, 0], ...[-2, -1, 0, 1, 2].map((i) => [circ(i * 0.68, 0.08, 0.38, 0.2, 7, 0, 0, Math.PI), '#d8ecec', 0.025])]);
  scatter(5, -14, 13, 5, 3, 0.62, 1.2, house);
  group.add(cutting.mesh());
}

// ───── 余白の仕上げ。ゴールで描き上がる題字の枠、方位、海の怪物
function margins() {
  const W = 2048, H = Math.round(2048 * SH / SW);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const sx = W / SW, px = (x) => (x - X0) * sx, pz = (z) => (z - Z0) * (H / SH), u = (v) => v * sx;
  g.lineCap = g.lineJoin = 'round';
  const SUMI = '#3a2616', RED = '#b03a24', BLUE = '#1f4a80', GOLD = '#b8862a';
  // 二重の枠と、縞の目盛り
  for (const [m, w, col] of [[0.7, 0.34, SUMI], [2.2, 0.14, SUMI]]) { g.strokeStyle = col; g.lineWidth = u(w); g.strokeRect(u(m), u(m), W - u(m * 2), H - u(m * 2)); }
  for (let i = 0; i < 36; i++) { g.fillStyle = i % 2 ? RED : GOLD; const a = 1.15 + i * (SW - 2.3) / 36; g.fillRect(u(a), u(1.15), u((SW - 2.3) / 36), u(0.62)); g.fillRect(u(a), H - u(1.77), u((SW - 2.3) / 36), u(0.62)); }
  for (let i = 0; i < 34; i++) { g.fillStyle = i % 2 ? GOLD : RED; const a = 1.15 + i * (SH - 2.3) / 34; g.fillRect(u(1.15), u(a), u(0.62), u((SH - 2.3) / 34)); g.fillRect(W - u(1.77), u(a), u(0.62), u((SH - 2.3) / 34)); }
  for (const [x, y] of [[1.45, 1.45], [SW - 1.45, 1.45], [1.45, SH - 1.45], [SW - 1.45, SH - 1.45]]) { g.fillStyle = BLUE; g.beginPath(); g.arc(u(x), u(y), u(1.05), 0, TAU); g.fill(); g.strokeStyle = GOLD; g.lineWidth = u(0.2); g.stroke(); g.fillStyle = '#f6e7bc'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.arc(u(x) + Math.cos(a) * u(0.55), u(y) + Math.sin(a) * u(0.55), u(0.17), 0, TAU); g.fill(); } }
  // 題字の飾り枠
  const tx = px(-10), ty = pz(-8.6), tw = u(25), th = u(8.6);
  g.fillStyle = '#f7e9c2'; g.strokeStyle = SUMI; g.lineWidth = u(0.28);
  g.beginPath(); g.moveTo(tx - tw / 2, ty - th / 2); g.quadraticCurveTo(tx, ty - th * 0.68, tx + tw / 2, ty - th / 2); g.quadraticCurveTo(tx + tw * 0.44, ty, tx + tw / 2, ty + th / 2); g.quadraticCurveTo(tx, ty + th * 0.34, tx - tw / 2, ty + th / 2); g.quadraticCurveTo(tx - tw * 0.44, ty, tx - tw / 2, ty - th / 2); g.fill(); g.stroke();
  for (const s of [-1, 1]) { g.strokeStyle = RED; g.lineWidth = u(0.55); g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 1.6, q = u(2.2) * (1 - i / 75); g.lineTo(tx + s * (tw / 2 + u(0.4)) + s * Math.cos(a) * q, ty + Math.sin(a) * q); } g.stroke(); }
  g.fillStyle = SUMI; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${u(4.4)}px "Hiragino Mincho ProN", "Yu Mincho", serif`; g.fillText('白い地図', tx, ty - u(1));
  g.fillStyle = RED; g.font = `${u(1.5)}px "Hiragino Mincho ProN", "Yu Mincho", serif`; g.fillText('しずくの旅の記録', tx, ty + u(2.3));
  // 方位の飾り
  const rose = (x, z, R) => {
    const cx = px(x), cz = pz(z), r = u(R);
    g.strokeStyle = SUMI; g.lineWidth = u(0.1); for (const k of [1, 0.82, 0.4]) { g.beginPath(); g.arc(cx, cz, r * k, 0, TAU); g.stroke(); }
    const point = (a, l, w, c1, c2) => { for (const [s, col] of [[-1, c1], [1, c2]]) { g.fillStyle = col; g.beginPath(); g.moveTo(cx + Math.sin(a) * r * l, cz - Math.cos(a) * r * l); g.lineTo(cx + Math.sin(a + s * w) * r * 0.24, cz - Math.cos(a + s * w) * r * 0.24); g.lineTo(cx, cz); g.fill(); } };
    for (let i = 0; i < 8; i++) point((i + 0.5) * TAU / 8, 0.8, 0.55, GOLD, SUMI);
    for (let i = 0; i < 4; i++) point(i * TAU / 4, 1.22, 0.75, i ? BLUE : RED, i ? '#7ea3cc' : '#e58a6a');
    g.fillStyle = SUMI; g.font = `bold ${r * 0.34}px "Hiragino Mincho ProN", serif`; g.fillText('北', cx, cz - r * 1.46); g.fillText('南', cx, cz + r * 1.46); g.fillText('東', cx + r * 1.46, cz); g.fillText('西', cx - r * 1.46, cz);
  };
  rose(37, -4, 4.6);
  // 海の怪物。波から出る三つの背と、首と、潮
  const beast = (x, z, s) => {
    const cx = px(x), cz = pz(z), k = u(s);
    g.strokeStyle = SUMI;
    for (let i = 0; i < 3; i++) { const hx = cx + i * k * 2.3, rr = k * (1.05 - i * 0.2); g.fillStyle = '#2f8f74'; g.lineWidth = u(0.22); g.beginPath(); g.arc(hx, cz, rr, Math.PI, 0); g.arc(hx, cz, rr * 0.45, 0, Math.PI, true); g.closePath(); g.fill(); g.stroke(); g.fillStyle = GOLD; for (let j = 1; j < 5; j++) { const a = Math.PI + j * Math.PI / 5; g.beginPath(); g.moveTo(hx + Math.cos(a - 0.2) * rr, cz + Math.sin(a - 0.2) * rr); g.lineTo(hx + Math.cos(a) * rr * 1.42, cz + Math.sin(a) * rr * 1.42); g.lineTo(hx + Math.cos(a + 0.2) * rr, cz + Math.sin(a + 0.2) * rr); g.fill(); } }
    g.lineWidth = k * 1.15; g.strokeStyle = SUMI; const neck = () => { g.beginPath(); g.moveTo(cx - k * 1.6, cz); g.bezierCurveTo(cx - k * 1.7, cz - k * 2.6, cx - k * 3.6, cz - k * 1.4, cx - k * 3.6, cz - k * 3.1); g.stroke(); }; neck(); g.strokeStyle = '#2f8f74'; g.lineWidth = k * 0.82; neck();
    g.fillStyle = '#2f8f74'; g.strokeStyle = SUMI; g.lineWidth = u(0.2); g.beginPath(); g.ellipse(cx - k * 4.1, cz - k * 3.2, k * 1.15, k * 0.72, 0.2, 0, TAU); g.fill(); g.stroke();
    // 古地図の怪物。開いた口の牙、角、吊り上がった目、二本の潮吹き
    const at = (dx, dz) => [cx - k * dx, cz - k * dz];
    const poly = (list, color) => { g.fillStyle = color; g.strokeStyle = SUMI; g.lineWidth = u(0.14); g.beginPath(); list.forEach(([a, b], i) => (i ? g.lineTo : g.moveTo).call(g, ...at(a, b))); g.closePath(); g.fill(); g.stroke(); };
    poly([[4.3, 2.9], [5.7, 2.9], [5.5, 2.0], [4.2, 2.45]], RED);
    for (let i = 0; i < 4; i++) poly([[4.6 + i * 0.28, 2.93], [4.74 + i * 0.28, 2.55], [4.88 + i * 0.28, 2.93]], '#fff');
    poly([[3.5, 3.7], [2.6, 4.9], [3.3, 4.4], [3.1, 5.3], [4.0, 3.95]], GOLD);
    poly([[3.0, 3.1], [1.9, 3.7], [2.5, 3.0], [1.8, 2.5], [3.1, 2.55]], RED);
    poly([[4.75, 3.75], [3.75, 4.05], [3.9, 3.45]], '#f7e27c');
    g.fillStyle = SUMI; g.beginPath(); g.ellipse(...at(4.15, 3.72), k * 0.09, k * 0.22, 0, 0, TAU); g.fill();
    g.strokeStyle = SUMI; g.lineWidth = u(0.2); g.beginPath(); g.moveTo(...at(5.0, 3.85)); g.quadraticCurveTo(...at(4.2, 4.5), ...at(3.5, 3.9)); g.stroke();
    g.strokeStyle = BLUE; g.lineWidth = u(0.2); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(...at(4.4, 3.9)); g.bezierCurveTo(...at(4.4 + d * 0.2, 5.6), ...at(4.4 + d * 1.1, 6.0), ...at(4.4 + d * 1.5, 5.0)); g.stroke(); }
    g.strokeStyle = BLUE; g.lineWidth = u(0.22); for (let i = -1; i < 9; i++) { g.beginPath(); g.arc(cx - k * 3 + i * k * 1.1, cz + k * 0.28, k * 0.55, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
  };
  beast(-13, 43.5, 1.45); beast(32, 46.5, 0.85);
  // 物差し
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f6e7bc' : SUMI; g.fillRect(px(34) + i * u(1.4), pz(32.6), u(1.4), u(0.55)); }
  g.strokeStyle = SUMI; g.lineWidth = u(0.1); g.strokeRect(px(34), pz(32.6), u(8.4), u(0.55));
  g.fillStyle = SUMI; g.font = `${u(1.1)}px "Hiragino Mincho ProN", serif`; g.fillText('しずくの百歩', px(38.2), pz(34.2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vMap;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMap=position;');
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float n=cn(vMap.xz*.55)*.7+cn(vMap.xz*2.)*.3; float k=smoothstep(n-.04,n+.04,uFin*1.15-.07);
        diffuseColor.a*=mix(.13,1.,k); diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2))),diffuseColor.rgb,k); }`);
  };
  m.customProgramCacheKey = () => 'chizu-margin';
  const o = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH).rotateX(-Math.PI / 2).translate(X0 + SW / 2, 0.06, Z0 + SH / 2), m);
  o.userData.fx = true; o.receiveShadow = true; return o;
}

// ───── 手すりと道の縁。高い所は柱と綱にして、向こうが見えるようにする
function rails(list) {
  const parts = [], m = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
  for (const q of list) {
    const e = q.e, frame = new THREE.Matrix4().makeBasis(v(q.u), v(q.v), v(q.w)).setPosition(v(q.c)), H = e[1] * 2, P1 = Math.min(H, 1.3);
    const bar = (w, h, d, x, y, c) => parts.push(tint(box(w, h, d).translate(x, y, 0).applyMatrix4(frame), c));
    if (H < 1.1) { bar(e[0] * 2, H, e[2] * 2, 0, 0, '#7a4a2a'); parts.push(tint(cyl(0.11, 0.11, e[0] * 2, 8).rotateZ(Math.PI / 2).translate(0, e[1], 0).applyMatrix4(frame), '#a9573c')); continue; }
    const n = Math.max(1, Math.round(e[0] * 2 / 1.5));
    for (let i = 0; i <= n; i++) { const x = -e[0] + i * e[0] * 2 / n; parts.push(tint(cyl(0.04, 0.055, P1, 6).translate(x, P1 / 2 - e[1], 0).applyMatrix4(frame), '#8a6238'), tint(orb(0.075, 8, 6).translate(x, P1 - e[1], 0).applyMatrix4(frame), '#e8b53a')); }
    for (const y of [-e[1] + 0.4, -e[1] + 0.75, P1 - e[1] - 0.12]) bar(e[0] * 2, 0.035, 0.035, 0, y, '#c9a066');
  }
  return parts.length ? solid(parts) : null;
}
function edges(lv) {
  const parts = [];
  for (const s of lv.sheets) {
    if (s.V) continue;
    for (const side of s.round ? [1] : [0, 1]) {
      const pts = []; for (let i = 0; i <= 44; i++) { const p = s.at(i / 44, side); pts.push([p[0], p[1] + 0.02, p[2]]); }
      parts.push(tint(tube(pts, 0.055, 44, 4), '#3b2a1c'));
    }
  }
  return parts.length ? solid(parts) : null;
}

// ───── 道の上の物
function paperBoat(m, kit, skin) {
  const g = new THREE.Group(), w = m.hw, d = m.hd, parts = [];
  parts.push(tint(box(w * 2, 0.12, d * 2).translate(0, -0.066, 0), '#f7efd8'));
  if (skin === 'boat') {
    const hull = new THREE.CylinderGeometry(1.32, 0.5, 0.6, 4, 1, true).rotateY(Math.PI / 4).scale(1.06, 1, 1.06).translate(0, -0.42, 0); parts.push(tint(hull, '#e8503a'));
    for (const s of [-1, 1]) parts.push(tint(cone(0.42, 0.9, 4).rotateX(s * 1.35).translate(0, -0.3, s * (d + 0.3)), '#fbf6ea'));
  } else {
    for (const s of [-1, 1]) {
      const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([s * 0.8, -0.3, -0.7, s * 0.8, -0.3, 0.7, s * 3.0, 0.35, -0.2], 3)); wing.computeVertexNormals(); parts.push(tint(wing, s < 0 ? '#e8503a' : '#f08a5a'));
      parts.push(tint(cone(0.2, 1.3, 4).rotateX(s * 1.1).translate(0, -0.15, s * (d + 0.45)), '#f7efd8'));
    }
    parts.push(tint(cone(0.9, 0.8, 4).rotateX(Math.PI).translate(0, -0.52, 0), '#fbf6ea'), tint(cone(0.14, 0.34, 4).rotateX(1.7).translate(0, 0.45, d + 1.0), '#c22f24'));
  }
  g.add(solid(parts));
  const gates = {};
  for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
    const L = (x ? d : w) * 2, list = [tint(box(x ? 0.07 : L, 0.08, x ? L : 0.07).translate(0, m.wall, 0), '#8a4a32')];
    for (let i = 0; i < 5; i++) { const q = (i / 4 - 0.5) * (L - 0.1); list.push(tint(cyl(0.035, 0.035, m.wall, 6).translate(x ? 0 : q, m.wall / 2, x ? q : 0), '#8a5a30')); }
    const leaf = solid(list); leaf.position.set(x * (w - 0.05), 0, z * (d - 0.05)); g.add(leaf); gates[s] = 1;
    kit.anim.push(() => { gates[s] += ((m.open.includes(s) ? 0.03 : 1) - gates[s]) * 0.25; leaf.scale.y = gates[s]; });
  }
  kit.anim.push((t) => { g.position.set(m.px, m.py, m.pz); });
  return g;
}
const MOVER = {
  boat: (m, kit) => paperBoat(m, kit, 'boat'),
  crane: (m, kit) => paperBoat(m, kit, 'crane'),
  mushroom(m, kit) {
    const g = new THREE.Group();
    g.add(solid([tint(cyl(0.14, 0.19, 0.42, 10).translate(0, 0.21, 0), '#fff1d6'), tint(orb(m.r * 1.35, 16, 8).scale(1, 0.62, 1).translate(0, 0.46, 0), '#d8432f'), ...[[0, 0.71, 0], [0.24, 0.6, 0.18], [-0.26, 0.58, 0.08], [0.05, 0.58, -0.28]].map((p) => tint(orb(0.075, 8, 6).translate(...p), '#ffffff'))]));
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); g.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  },
  barrel(m, kit) {
    const g = new THREE.Group(), r = m.r;
    g.add(solid([tint(cyl(r * 0.86, r * 0.86, 0.6, 14).translate(0, 0.3, 0), '#a8642f'), tint(cyl(r, r, 0.3, 14).translate(0, 0.3, 0), '#c07a3c'), ...[0.08, 0.52].map((y) => tint(new THREE.TorusGeometry(r * 0.9, 0.035, 6, 18).rotateX(Math.PI / 2).translate(0, y, 0), '#4a4450')), tint(cyl(r * 0.7, r * 0.7, 0.02, 14).translate(0, 0.61, 0), '#e2b06a')]));
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); g.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  },
  // 風車の羽根。道の上を水平に回る
  arm(m, kit) {
    const g = new THREE.Group(), turn = new THREE.Group(), L = m.len, list = [tint(box(L * 2, 0.22, 0.22), '#8a5a30')];
    for (const s of [-1, 1]) { list.push(tint(box(L * 0.72, 0.05, 0.56).translate(s * L * 0.62, 0.02, s * 0.33), '#fbf3dd')); for (let i = 0; i < 4; i++) list.push(tint(box(0.05, 0.07, 0.56).translate(s * L * (0.3 + i * 0.22), 0.03, s * 0.33), '#8a4a32')); }
    turn.add(solid(list)); turn.position.y = 0.3; g.add(turn, solid([tint(cyl(0.28, 0.36, 0.7, 10).translate(0, 0.3, 0), '#efe4c8'), tint(cone(0.34, 0.4, 10).translate(0, 0.85, 0), '#c2452f')]));
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { turn.rotation.y = m.yaw; });
    return g;
  },
  // 大きな羽ペン。玉をはじき飛ばす
  quill(m, kit) {
    const g = new THREE.Group(), a = Math.atan2(m.dir[0], m.dir[1]), arm = new THREE.Group(), hinge = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.06, 8, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#301008', emissive: lin('#ff6a3a'), emissiveIntensity: 1.6 })); ring.position.y = 0.04; g.add(ring);
    g.add(solid([-0.35, 0.15, 0.65].map((k) => tint(cone(0.2, 0.42, 3).rotateX(Math.PI / 2).scale(1, 0.1, 1).translate(0, 0.03, k), '#d0402c'))));
    const vane = new THREE.Shape(); vane.moveTo(0, 0.5); vane.bezierCurveTo(0.95, 1.3, 0.9, 2.5, 0.06, 3.5); vane.bezierCurveTo(-0.5, 2.6, -0.7, 1.4, 0, 0.5);
    arm.add(solid([tint(cyl(0.07, 0.035, 3.4, 8).translate(0, 1.7, 0), '#f7efd8'), paintBy(new THREE.ShapeGeometry(vane, 10), (x, y) => (Math.floor((y - Math.abs(x) * 0.9) * 4.5) % 2 ? '#3f6fb0' : '#f4f0e6')), tint(cone(0.12, 0.36, 8).rotateX(Math.PI).translate(0, -0.12, 0), '#e8b53a')]));
    hinge.add(arm); hinge.position.set(0, 0.45, -0.75); g.add(hinge);
    g.add(solid([tint(cyl(0.34, 0.44, 0.55, 12).translate(0, 0.27, -1.15), '#243763'), tint(cyl(0.2, 0.3, 0.16, 12).translate(0, 0.62, -1.15), '#e8b53a')]));
    g.position.set(m.x, m.y, m.z); g.rotation.y = a;
    kit.anim.push((t, w) => {
      const e = m.hit ? w.t - m.hit : 9; let q = -0.85 + Math.sin(t * 1.4) * 0.04;
      if (e >= 0 && e < 0.1) q = -0.85 + 2.2 * (e / 0.1); else if (e >= 0.1 && e < 1.6) q = 1.35 - 2.2 * smooth(0.1, 1.6, e);
      arm.rotation.x = q; ring.material.emissiveIntensity = 1.1 + 0.8 * Math.sin(t * 4);
    });
    return g;
  },
};

// ───── 寄り道の隠しと、顔の山と、海竜の頭
function extras(group, kit) {
  const { anim } = kit, live = new THREE.Group(); group.add(live);
  const at = (o, x, y, z) => { o.position.set(x, y, z); live.add(o); return o; };
  // 宝箱
  const lid = new THREE.Group(); lid.position.set(0, 0.34, -0.24);
  lid.add(solid([tint(cyl(0.24, 0.24, 0.66, 10, 1).rotateZ(Math.PI / 2).scale(1, 0.7, 1).translate(0, 0, 0.24), '#9a5a2a'), tint(box(0.09, 0.36, 0.52).translate(0, 0, 0.24), '#e8b53a')]));
  const chest = new THREE.Group(); chest.add(solid([tint(box(0.66, 0.34, 0.48).translate(0, 0.17, 0), '#8a4c22'), tint(box(0.1, 0.36, 0.5).translate(0, 0.17, 0), '#e8b53a'), tint(orb(0.2, 10, 6).scale(1.3, 0.5, 0.9).translate(0, 0.33, 0), '#ffd23d')]), lid);
  at(chest, 6.5, 7, 5.5); chest.scale.setScalar(0.9);
  // 伝書鳩
  const dove = new THREE.Group(), wings = [-1, 1].map((s) => { const g = new THREE.Group(), q = solid([tint(cone(0.2, 0.55, 4).rotateZ(-s * Math.PI / 2).scale(1, 0.18, 1).translate(s * 0.3, 0, 0), '#e8eefc')]); g.add(q); dove.add(g); return g; });
  dove.add(solid([tint(orb(0.2, 10, 8).scale(1, 0.9, 1.4), '#fbfbff'), tint(orb(0.12, 8, 6).translate(0, 0.17, 0.24), '#fbfbff'), tint(cone(0.04, 0.13, 6).rotateX(Math.PI / 2).translate(0, 0.16, 0.39), '#e8a13a'), tint(box(0.16, 0.1, 0.02).translate(0, -0.05, 0.3), '#d0402c')]));
  at(dove, 19.5, 5.75, 17.5);
  // かたつむり
  const snail = at(solid([tint(new THREE.TorusGeometry(0.17, 0.12, 8, 16).translate(0, 0.3, 0), '#c8763a'), tint(orb(0.1, 8, 6).translate(0, 0.3, 0), '#e8a860'), tint(orb(0.11, 8, 6).scale(2.6, 0.7, 1).translate(0.08, 0.07, 0), '#c9d88a'), tint(cyl(0.015, 0.015, 0.2, 5).rotateZ(-0.3).translate(0.36, 0.2, 0.05), '#8a9a50'), tint(cyl(0.015, 0.015, 0.2, 5).rotateZ(-0.3).translate(0.36, 0.2, -0.05), '#8a9a50')]), -15.3, 10, 5.7);
  snail.visible = false;
  // くじらの潮
  const spray = Array.from({ length: 26 }, (_, i) => { const o = new THREE.Mesh(once('drop', () => orb(0.12, 6, 4)), once('dropm', () => new THREE.MeshStandardMaterial({ color: '#dff6ff', emissive: lin('#6ab8d8'), emissiveIntensity: 0.6 }))); o.visible = false; live.add(o); return o; });
  const since = {};
  anim.push((t, w) => {
    const has = (k) => { if (!w.found?.has(k)) { since[k] = null; return -1; } since[k] ??= w.t; return Math.max(0, w.t - since[k]); };
    const c = has('chest'); lid.rotation.x = c < 0 ? 0 : -1.9 * smooth(0, 0.5, c);
    const d = has('pigeon'), flap = d < 0 ? Math.max(0, Math.sin(t * 2) - 0.85) * 2 : Math.sin(t * 16) * 0.9;
    wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * flap; });
    if (d < 0) { dove.position.set(19.5, 5.75 + Math.max(0, Math.sin(t * 2.4)) * 0.05, 17.5); dove.rotation.y = 0.6; dove.visible = true; }
    else { dove.position.set(19.5 + d * d * 0.5, 5.75 + d * 1.8, 17.5 - d * 1.4); dove.rotation.y = 2; dove.visible = d < 5; }
    const n = has('snail'); snail.visible = n >= 0; if (n >= 0) snail.position.x = -15.6 + Math.min(1.2, n * 0.12);
    const h = has('whale');
    spray.forEach((o, i) => { const q = h < 0 || h > 6 ? -1 : (h * 1.1 + i / spray.length) % 1; o.visible = q >= 0 && h > i * 0.02; if (q >= 0) { const a = i * 2.4; o.position.set(10.4 + Math.cos(a) * q * 1.1, 1.1 + q * 4.2 - q * q * 3.2, 34.5 + Math.sin(a) * q * 1.1); o.scale.setScalar(1.2 - q * 0.7); } });
  });

  // 風の顔。山の上の雲が頬をふくらませて吹き上げる
  const face = at(standee(windArt, 4.6, 3.45), 19.2, 9.4, 9.2);
  // 海竜の首と尾
  const head = at(standee(serpentArt, 5.6, 6.3), 17.4, 0.1, 24.8);
  const tail = at(standee(tailArt, 2.8, 4.4), 25.8, 0.1, 26.4);
  const up = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, Math.PI / 4, 0, 'YXZ')), flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0, 0, 'YXZ')), roll = new THREE.Quaternion(), ax = new THREE.Vector3(0, 0, 1);
  let rise = 0;
  anim.push((t, w) => {
    rise = born ? Math.min(1, rise + 0.02) : 0;
    head.visible = tail.visible = rise > 0;
    for (const [o, z] of [[face, Math.sin(t * 1.7) * 0.02], [head, Math.sin(t * 1.3 + 1) * 0.04], [tail, Math.sin(t * 1.6) * 0.1]]) o.quaternion.copy(up).slerp(flat, U.uFin.value).multiply(roll.setFromAxisAngle(ax, z));
    face.position.y = 9.4 + Math.sin(t * 0.9) * 0.18;
    head.position.y = 0.2 + Math.sin(t * 1.3) * 0.14 - (1 - rise) * 1.4; tail.position.y = 0.2 - (1 - rise) * 1.4;
  });
}

// 描いた絵を紙の白い縁ごと切り抜いて立てる。下の辺の真ん中が足元
function standee(art, w, h) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  art(g, c.width, c.height, rng(7));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, color: '#e8e2d4' }));
  o.castShadow = true; return o;
}
// 一つの輪郭を、紙の白い縁、水彩、墨線の順に描く
function inkShape(g, path, color, r, line = 7) {
  g.strokeStyle = '#f3e8cc'; g.lineWidth = line + 16; path(); g.stroke();
  g.fillStyle = color; path(); g.fill();
  g.save(); path(); g.clip();
  for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,245,215,.09)' : 'rgba(40,30,20,.07)'; g.beginPath(); g.arc(r() * g.canvas.width, r() * g.canvas.height, 6 + r() * 34, 0, TAU); g.fill(); }
  g.restore();
  g.strokeStyle = SUMI; g.lineWidth = line; path(); g.stroke();
}
const curve = (g, start, segs, close = true) => () => { g.beginPath(); g.moveTo(...start); for (const s of segs) if (s.length === 6) g.bezierCurveTo(...s); else if (s.length === 4) g.quadraticCurveTo(...s); else g.lineTo(...s); if (close) g.closePath(); };
const line = (g, start, segs, w = 6, col = SUMI) => { g.strokeStyle = col; g.lineWidth = w; curve(g, start, segs, false)(); g.stroke(); };
const scallops = (g, y, W, r) => { for (let i = 0; i < 6; i++) { const x = 50 + i * 82; inkShape(g, () => { g.beginPath(); g.moveTo(x - 52, y); g.quadraticCurveTo(x - 20, y - 70, x + 18, y - 52); g.quadraticCurveTo(x - 2, y - 40, x + 8, y - 28); g.quadraticCurveTo(x + 36, y - 34, x + 46, y); g.closePath(); }, i % 2 ? '#4f9ab0' : '#2f7594', r, 5); } };
function serpentArt(g, W, H, r) {
  const GREEN = '#4c8c6c', GOLD = '#d9a23c', RED = '#b23a26';
  // 背びれ
  for (const [x, y, a] of [[190, 470, -2.7], [150, 390, -3.0], [150, 310, -2.9], [185, 235, -2.5], [245, 170, -2.1]]) inkShape(g, () => { g.beginPath(); g.moveTo(x + Math.cos(a - 1.3) * 34, y + Math.sin(a - 1.3) * 34); g.quadraticCurveTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60, x + Math.cos(a) * 92, y + Math.sin(a) * 92 - 18); g.lineTo(x + Math.cos(a + 1.3) * 34, y + Math.sin(a + 1.3) * 34); g.closePath(); }, RED, r, 5);
  // 首
  const neck = curve(g, [170, 560], [[120, 420, 120, 250, 230, 170], [290, 130, 350, 130, 380, 170], [330, 220, 280, 260, 270, 330], [262, 400, 300, 480, 330, 560]]);
  inkShape(g, neck, GREEN, r, 9);
  g.save(); neck(); g.clip();
  g.strokeStyle = SUMI; g.lineWidth = 3;
  for (let j = 0; j < 17; j++) for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(110 + i * 32 + (j % 2) * 16, 130 + j * 26, 16, 0.15, Math.PI - 0.15); g.stroke(); }
  g.fillStyle = '#e6cf8e'; curve(g, [392, 160], [[320, 215, 252, 280, 246, 340], [242, 420, 268, 500, 290, 570], [360, 570], [330, 480, 300, 400, 310, 330], [330, 250, 380, 220, 420, 180]])(); g.fill();
  for (let y = 250; y < 560; y += 30) line(g, [232, y], [[266, y + 14, 312, y - 4]], 4);
  g.restore(); g.strokeStyle = SUMI; g.lineWidth = 9; neck(); g.stroke();
  // たてがみと角
  for (const [x, y, x2, y2] of [[262, 120, 150, 50], [305, 108, 230, 22], [250, 170, 110, 130]]) inkShape(g, curve(g, [x, y], [[x - 40, y - 50, x2 + 40, y2 - 10, x2, y2], [x2 + 10, y2 + 40, x - 30, y + 10, x + 6, y + 36]]), GOLD, r, 6);
  // 二本の潮吹き
  for (const [x, y, x2, y2] of [[360, 30, 470, 62], [330, 6, 200, 50]]) for (const [w, col] of [[17, '#f3e8cc'], [8, '#3f86a8']]) line(g, [342, 96], [[x - 6, y, x, y, x2, y2]], w, col);
  // 下あごと舌
  inkShape(g, curve(g, [300, 190], [[350, 260, 420, 278, 470, 250], [440, 248, 410, 232, 380, 196]]), GREEN, r);
  inkShape(g, curve(g, [352, 205], [[410, 232, 440, 232, 476, 208], [468, 232, 488, 244, 506, 236], [480, 262, 430, 258, 372, 228]]), RED, r, 5);
  // 上あご。長い鼻先と巻いた鼻
  inkShape(g, curve(g, [236, 150], [[250, 80, 330, 70, 366, 104], [400, 118, 440, 96, 474, 112], [506, 130, 498, 172, 468, 168], [482, 150, 462, 136, 450, 150], [458, 182, 420, 196, 380, 188], [330, 186, 300, 214, 262, 208]]), GREEN, r, 8);
  for (let i = 0; i < 5; i++) { const x = 352 + i * 23; inkShape(g, () => { g.beginPath(); g.moveTo(x, 186); g.lineTo(x + 8, 214 - (i % 2) * 8); g.lineTo(x + 18, 188); g.closePath(); }, '#f6efdc', r, 3); }
  // 眉の張り出した目
  g.fillStyle = '#f7e27c'; g.beginPath(); g.ellipse(322, 126, 27, 22, -0.15, 0, TAU); g.fill(); g.strokeStyle = SUMI; g.lineWidth = 6; g.stroke();
  g.fillStyle = SUMI; g.beginPath(); g.ellipse(332, 128, 7, 15, 0, 0, TAU); g.fill();
  line(g, [268, 90], [[300, 92, 340, 108, 372, 132]], 16);
  line(g, [438, 132], [[446, 124, 456, 126, 458, 134]], 7);
  // ひげ
  line(g, [452, 160], [[490, 190, 505, 230, 470, 300], [456, 326, 478, 344, 496, 326]], 7);
  line(g, [280, 214], [[250, 260, 300, 300, 270, 330]], 6); line(g, [318, 224], [[300, 260, 340, 280, 322, 312]], 6);
  line(g, [360, 150], [[386, 160, 410, 150, 420, 158]], 4);
  scallops(g, H - 6, W, r);
}
function tailArt(g, W, H, r) {
  inkShape(g, curve(g, [180, H], [[150, 560, 140, 400, 250, 300], [330, 230, 320, 150, 250, 150], [200, 150, 190, 220, 244, 222], [200, 270, 110, 220, 140, 130], [180, 40, 390, 60, 400, 200], [420, 340, 290, 380, 290, 480], [288, 560, 320, 620, 330, H]]), '#4c8c6c', r, 10);
  inkShape(g, curve(g, [244, 222], [[300, 250, 380, 260, 470, 214], [440, 290, 470, 340, 492, 388], [380, 350, 330, 300, 244, 222]]), '#b23a26', r, 8);
  for (let y = 350; y < H - 80; y += 46) line(g, [190, y], [[230, y + 30, 280, y]], 6);
  scallops(g, H - 6, W, r);
}
function windArt(g, W, H, r) {
  const cloud = (cx, cy, list) => () => { g.beginPath(); list.forEach(([x, y, q]) => { g.moveTo(cx + x + q, cy + y); g.arc(cx + x, cy + y, q, 0, TAU); }); };
  const puffs = cloud(230, 180, [[0, 0, 110], [-120, 20, 68], [-88, -76, 62], [20, -100, 72], [110, -58, 64], [-70, 82, 60], [46, 94, 66]]);
  g.strokeStyle = '#f3e8cc'; g.lineWidth = 34; puffs(); g.stroke(); g.strokeStyle = SUMI; g.lineWidth = 16; puffs(); g.stroke(); g.fillStyle = '#e6d9b8'; puffs(); g.fill();
  for (const [x, y, q] of [[100, 200, 30], [130, 96, 34], [262, 66, 30], [350, 124, 24], [160, 268, 28]]) { g.strokeStyle = '#6a5036'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 1.5, k = q * (1 - i / 48); g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.stroke(); }
  // 横を向いて吹く顔。閉じた目、ふくらんだ頬、すぼめた口
  for (const [x, y, q] of [[232, 214, 34], [346, 206, 26]]) { g.fillStyle = 'rgba(190,90,60,.35)'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); line(g, [x - q, y - 6], [[x - q * 0.6, y + q * 1.2, x + q * 0.9, y + q * 0.7]], 6); }
  line(g, [206, 158], [[232, 140, 262, 160]], 8); line(g, [308, 156], [[332, 140, 356, 156]], 8);
  line(g, [190, 126], [[228, 106, 268, 134]], 9); line(g, [300, 130], [[332, 108, 368, 128]], 9);
  line(g, [278, 150], [[298, 196, 282, 204], [268, 208, 270, 198]], 6);
  inkShape(g, () => { g.beginPath(); g.ellipse(296, 238, 17, 21, -0.4, 0, TAU); }, '#8a3b2c', r, 8);
  for (let i = 0; i < 3; i++) { const y = 248 + i * 22; line(g, [318, y], [[380, y + 26 + i * 8, 420, y + 70 + i * 14, 486 - i * 6, y + 60 + i * 12], [506, y + 40 + i * 14, 470, y + 30 + i * 14, 462, y + 48 + i * 12]], 14, '#f3e8cc'); line(g, [318, y], [[380, y + 26 + i * 8, 420, y + 70 + i * 14, 486 - i * 6, y + 60 + i * 12], [506, y + 40 + i * 14, 470, y + 30 + i * 14, 462, y + 48 + i * 12]], 5, '#4a3424'); }
}

// ───── ゴールの見上げ
const HOME = new THREE.Vector3(1, 0.98, 1).normalize();
const look = { fin: 0, was: false };
const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vU = new THREE.Vector3(), qW = new THREE.Quaternion();
let sheetRef = null;
function overhead(camera, ball, dt, done) {
  const device = sheetRef?.parent?.parent;
  if (!done) {
    if (look.was) { look.was = false; camera.up.set(0, 1, 0); camera.position.copy(HOME).multiplyScalar(25); camera.near = 1; camera.far = 135; camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); }
    look.fin = 0; return 0;
  }
  if (!look.was) { look.was = true; look.start = camera.position.length(); }
  look.fin = Math.min(1, look.fin + dt / 3.2);
  const s = smooth(0, 1, look.fin);
  sheetRef.updateWorldMatrix(true, false);
  sheetRef.localToWorld(vA.set(X0 + SW / 2, 1, Z0 + SH / 2));
  sheetRef.getWorldQuaternion(qW);
  // 縦長の画面では横が先に足りなくなる
  const fit = Math.max(SH * 1.08, SW * 1.06 / camera.aspect) / (2 * Math.tan(camera.fov * Math.PI / 360));
  vB.set(0, 0.95, 0.31).normalize().applyQuaternion(qW);
  vC.copy(HOME).lerp(vB, s).normalize();
  vU.set(0, 1, 0).lerp(vB.set(0, 0, -1).applyQuaternion(qW), s).normalize();
  const d = look.start + (fit - look.start) * s;
  vA.multiplyScalar(s);
  camera.up.copy(vU); camera.position.copy(vA).addScaledVector(vC, d); camera.lookAt(vA);
  camera.near = Math.max(1, d - 70); camera.far = d + 160; camera.updateProjectionMatrix();
  return s;
}

export default {
  ground: 0, skirt: Infinity, dust: [0.04, 0.3, '#3a4a78'],
  floor: { main: ['#ffffff', '#efe9d4'] },
  trim: { color: '#3b2f24', metalness: 0, roughness: 0.55 }, rail: { color: '#8a4a32', roughness: 0.5 },
  mat: (k) => M[KIND[k] || 'main'](),
  rails,
  side: () => M.side(),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  check(c, i, kit) { // 地図に立てる旗の鋲
    const g = new THREE.Group(), flag = new THREE.Group();
    g.add(solid([tint(cyl(0.035, 0.035, 1.25, 6).translate(0, 0.62, 0), '#8a6a3a'), tint(orb(0.09, 8, 6).translate(0, 1.29, 0), '#e8b53a'), tint(cyl(0.2, 0.26, 0.09, 12).translate(0, 0.045, 0), '#8a6a3a')]));
    const cloth = new THREE.MeshStandardMaterial({ color: '#f4efe0', emissive: lin('#ff5a2a'), emissiveIntensity: 0, side: THREE.DoubleSide, roughness: 0.8 });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.24, 0, 0, -0.2, 0, 0.62, 0.02, 0], 3)); tri.computeVertexNormals();
    flag.add(new THREE.Mesh(tri, cloth)); flag.position.y = 0.98; g.add(flag);
    g.position.set(c.x + 0.3, c.h, c.z + 0.3);
    const red = lin('#d8402a'), white = lin('#f4efe0'); let k = 0;
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; flag.position.y = 0.55 + 0.45 * k; flag.rotation.y = -0.7 + Math.sin(t * 3 + i) * 0.22; cloth.color.copy(white).lerp(red, k); cloth.emissiveIntensity = k * 0.35; });
    return g;
  },
  goal(G, kit) { // 宝の印
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    g.add(solid([-1, 1].map((s) => tint(box(1.7, 0.03, 0.3).rotateY(s * Math.PI / 4).translate(x, G.h + 0.025, z), '#d0402c'))));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 8, 56).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#402000', emissive: lin('#ffb728'), emissiveIntensity: 3 })); ring.position.set(x, G.h + 0.4, z); g.add(ring);
    kit.anim.push((t) => { ring.position.y = G.h + 0.45 + Math.sin(t * 2.2) * 0.22; });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#a9b8c0'], [0.45, '#e9dfc4'], [1, '#c9b48c']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  mood: (() => {
    const HAZE = ['#ded8c8', '#e4dcc0', '#e6c9a0', '#b9a7b8'].map((c) => new THREE.Color(c)), SUN = ['#fbfcff', '#fff1d8', '#ffd09a', '#ffb4a0'].map((c) => new THREE.Color(c)), POW = [2.5, 2.8, 2.7, 2.2], ENV = [0.62, 0.55, 0.5, 0.45];
    let p = 0, now = 0, dusk = 0, day = null, shade = -1, duskTex = null;
    const DUSK_HAZE = new THREE.Color('#e88a72'), DUSK_SUN = new THREE.Color('#ff8a58');
    const bg = document.createElement('canvas'); bg.width = 4; bg.height = 256;
    const paintDusk = (k) => {
      const q = Math.round(k * 24); if (q === shade) return; shade = q;
      const g = bg.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 256);
      [['#a9b8c0', '#2f2a62'], ['#e9dfc4', '#d9687a'], ['#c9b48c', '#f6b060']].forEach(([from, to], i) => a.addColorStop(i / 2, '#' + new THREE.Color(from).lerp(new THREE.Color(to), q / 24).getHexString()));
      g.fillStyle = a; g.fillRect(0, 0, 4, 256);
      duskTex ||= new THREE.CanvasTexture(bg); duskTex.colorSpace = THREE.SRGBColorSpace; duskTex.needsUpdate = true;
    };
    return (t, w, { sun, haze, scene, camera, dt }) => {
      const step = Math.min(0.05, dt || 0.016), b = w.ball;
      if (owner !== w) { owner = w; wipe(); now = 0; p = 0; dusk = 0; disc(b.x, b.z, REACH + 0.6, 0); }
      now += step; U.uT.value = now;
      if (!b.dead) {
        disc(b.x, b.z, REACH, 0);
        if (last) { const d = Math.hypot(b.x - last[0], b.z - last[1]); if (d < 1.5 && (b.ground || b.wet)) for (let q = 0; q < d; q += 0.09) { walked += Math.min(0.09, d - q); if (Math.floor(walked / 0.34) % 2 === 0) disc(last[0] + (b.x - last[0]) * q / d, last[1] + (b.z - last[1]) * q / d, 0.2, 2); } }
        last = [b.x, b.z];
      } else last = null;
      flow(step);
      if (!born && b.z > 21.3 && ((b.x > 15 && b.x < 25.5 && b.z < 29) || b.z > 31)) born = { t: now, x: b.x, z: b.z };
      if (born && now - born.t < 6) seaBirth(2 + (now - born.t) * 14);
      // 折り鶴の乗り場からは夕空
      dusk += ((b.z > 30.2 && b.x < 25.5 && !w.done ? 1 : 0) - dusk) * Math.min(1, step * 1.6); U.uDusk.value = dusk;
      if (w.done) seaWash(Math.min(1, U.uFin.value * 1.2));
      const s = overhead(camera, b, step, w.done);
      U.uFin.value = w.done ? Math.min(1, U.uFin.value + step / 2.6) : 0;
      const to = w.done ? 1 : Math.min(3, (w.checkIndex + 1) / w.level.checks.length * 3);
      p += (to - p) * Math.min(1, step * 1.2);
      const i = Math.min(2, Math.floor(p)), f = p - i;
      haze.color.copy(HAZE[i]).lerp(HAZE[i + 1], f); haze.near = 9 + s * 300; haze.far = 34 + s * 600;
      sun.color.copy(SUN[i]).lerp(SUN[i + 1], f); sun.intensity = POW[i] + (POW[i + 1] - POW[i]) * f;
      haze.color.lerp(DUSK_HAZE, dusk * (1 - s)); sun.color.lerp(DUSK_SUN, dusk);
      if (scene) { if (dusk > 0.01) { paintDusk(dusk); if (scene.background !== duskTex) { day = scene.background; scene.background = duskTex; } } else if (scene.background === duskTex) scene.background = day; }
      if (scene) scene.environmentIntensity = ENV[i] + (ENV[i + 1] - ENV[i]) * f;
    };
  })(),
  build(kit) {
    const { group, lv, world } = kit, r = rng(31);
    const grid = survey(lv, world);
    sheetRef = land(grid); group.add(sheetRef);
    // 紙を置く机
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2).translate(X0 + SW / 2, -0.12, Z0 + SH / 2), phys({ color: '#4a3226', roughness: 0.6, clearcoat: 0.3 }));
    desk.receiveShadow = true; group.add(desk);
    group.add(margins());
    scenery(group, r);
    const rim = edges(lv); if (rim) group.add(rim);
    extras(group, kit);
    owner = null;
  },
};
