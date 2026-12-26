// 木工室の夜。手元のランプの橙と、窓の外の雪の青を対比させる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, rng, canvasTex, phys, shade } from 'tilkoro/scene.js';

const GROUND = -1;
// 区画ごとの床の高さ。箱の胴と台の高さはここから決める
const ZONE = [{ z: 8, h: 14 }, { z: 20, h: 11 }, { z: 28, h: 8 }, { z: 40, h: 5 }];
const boxBottom = (z) => (ZONE.find((q) => z <= q.z + 0.01) || ZONE[3]).h - 1.4;
// 撮影用の時間の先送り。遊ぶときは 0
const LEAD = 0;
const FACE = new THREE.Vector3(1, 0.98, 1).normalize();

// ---- 絵（1枚で 4×4 マス） ----
const noise = (g, s, r, n, colors, w, h, a) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[(r() * colors.length) | 0]; g.globalAlpha = a * r(); g.fillRect(r() * s, r() * s, w * (0.3 + r()), h * (0.3 + r())); } g.globalAlpha = 1; };
function grain(g, r, x, y, w, h, base, dark, vert) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = base; g.fillRect(x, y, w, h);
  g.strokeStyle = dark; const len = vert ? h : w, wid = vert ? w : h, ph = r() * 9;
  for (let k = -6; k < wid + 6; k += 4 + r() * 9) {
    g.globalAlpha = 0.18 + r() * 0.4; g.lineWidth = 0.8 + r() * 2.6; g.beginPath();
    for (let t = 0; t <= len + 8; t += 8) { const q = k + Math.sin(t * 0.018 + ph + k * 0.04) * 6; g[t ? 'lineTo' : 'moveTo'](vert ? x + q : x + t, vert ? y + t : y + q); }
    g.stroke();
  }
  g.globalAlpha = 1; g.restore();
}
const bevel = (g, x, y, w, h, k = 1) => { g.fillStyle = `rgba(255,240,205,${0.34 * k})`; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h); g.fillStyle = `rgba(35,14,4,${0.5 * k})`; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h); };

// 寄せ木。明るい楓に、胡桃の小さな角をはめる
const parquet = () => canvasTex(1024, (g) => {
  const r = rng(11), c = 128;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const v = (i + j) % 2; grain(g, r, i * c, j * c, c, c, ['#e2c896', '#d4b478', '#ead4a8'][(r() * 3) | 0], '#b08850', v);
    bevel(g, i * c, j * c, c, c, 0.8);
  }
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
    g.save(); g.translate(i * 256, j * 256); g.rotate(Math.PI / 4);
    g.fillStyle = '#4a2410'; g.fillRect(-27, -27, 54, 54); g.fillStyle = '#f6e0b0'; g.fillRect(-17, -17, 34, 34); g.fillStyle = '#7a3a18'; g.fillRect(-9, -9, 18, 18); g.restore();
  }
});
// 年輪の見える木口
const rings = () => canvasTex(1024, (g) => {
  const r = rng(12), c = 256;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    g.save(); g.beginPath(); g.rect(i * c, j * c, c, c); g.clip(); g.fillStyle = (i + j) % 2 ? '#e2b577' : '#eec98e'; g.fillRect(i * c, j * c, c, c);
    const cx = i * c + 40 + r() * 176, cy = j * c + 40 + r() * 176;
    for (let q = 8; q < 380; q += 9 + r() * 13) { g.strokeStyle = '#8a4a1c'; g.globalAlpha = 0.35 + r() * 0.5; g.lineWidth = 2 + r() * 5; g.beginPath(); for (let a = 0; a <= 6.4; a += 0.2) { const k = q * (1 + 0.05 * Math.sin(a * 3 + q)); g[a ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * k, cy + Math.sin(a) * k * 0.92); } g.stroke(); }
    g.globalAlpha = 0.7; g.lineWidth = 3; for (let k = 0; k < 3; k++) { const a = r() * 6.3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (50 + r() * 70), cy + Math.sin(a) * (50 + r() * 70)); g.stroke(); }
    g.globalAlpha = 1; g.restore(); bevel(g, i * c, j * c, c, c, 1);
  }
});
// 引き出しの内張りの緑の羅紗。縫い目と真ちゅうの鋲
const felt = () => canvasTex(1024, (g, s) => {
  const r = rng(13); g.fillStyle = '#1f7456'; g.fillRect(0, 0, s, s); noise(g, s, r, 26000, ['#3da57c', '#0c4a34', '#2b8a66'], 5, 2, 0.8);
  g.strokeStyle = 'rgba(4,40,28,.55)'; g.lineWidth = 9; for (let k = -s; k <= 2 * s; k += 256) for (const d of [1, -1]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + d * s, s); g.stroke(); }
  g.strokeStyle = 'rgba(240,214,140,.85)'; g.lineWidth = 4; g.setLineDash([14, 13]); for (let k = -s; k <= 2 * s; k += 256) for (const d of [1, -1]) { g.beginPath(); g.moveTo(k + 11, 0); g.lineTo(k + 11 + d * s, s); g.stroke(); }
  g.setLineDash([]); for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) if ((i + j) % 2 === 0) { const x = i * 128, y = j * 128; g.fillStyle = 'rgba(0,30,20,.5)'; g.beginPath(); g.arc(x + 4, y + 5, 14, 0, 7); g.fill(); g.fillStyle = '#c99a3c'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = '#ffe7a6'; g.beginPath(); g.arc(x - 3, y - 4, 4, 0, 7); g.fill(); }
});
// 絵の具の散った画布
const canvasCloth = () => canvasTex(1024, (g, s) => {
  const r = rng(14); g.fillStyle = '#e9e1cc'; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(130,110,80,.2)'; g.lineWidth = 2; for (let k = 0; k < s; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, s); g.moveTo(0, k); g.lineTo(s, k); g.stroke(); }
  const wrap = (x, y, f) => { for (const a of [-s, 0, s]) for (const b of [-s, 0, s]) f(x + a, y + b); };
  const cols = ['#1d4fb8', '#e0452a', '#f2b820', '#1d4fb8', '#e0452a', '#168a72'];
  for (let n = 0; n < 24; n++) {
    const x = r() * s, y = r() * s, R = 16 + r() * r() * 70, c = cols[n % 6], dots = Array.from({ length: 12 }, () => [r() * 6.3, R * (1 + r() * 1.3), 3 + r() * 10]), lobes = Array.from({ length: 9 }, () => 0.7 + r() * 0.55);
    wrap(x, y, (X, Y) => {
      g.fillStyle = c; g.globalAlpha = 0.93; g.beginPath(); for (let i = 0; i <= 9; i++) { const a = i * 0.698, k = R * lobes[i % 9]; if (!i) g.moveTo(X + k, Y); else g.quadraticCurveTo(X + Math.cos(a - 0.35) * k * 1.35, Y + Math.sin(a - 0.35) * k * 1.35, X + Math.cos(a) * k, Y + Math.sin(a) * k); } g.fill();
      for (const [a, d, q] of dots) { g.beginPath(); g.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, q, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(X - R * 0.3, Y - R * 0.3, R * 0.25, R * 0.13, -0.7, 0, 7); g.fill(); g.globalAlpha = 1;
    });
  }
});
// 赤茶の革。縫い目つき
const leather = () => canvasTex(1024, (g, s) => {
  const r = rng(15); g.fillStyle = '#9a3d26'; g.fillRect(0, 0, s, s); noise(g, s, r, 16000, ['#c8603c', '#5e1c10'], 9, 6, 0.55);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const x = i * 512, y = j * 256; bevel(g, x, y, 512, 256, 1); g.strokeStyle = '#ffd89a'; g.lineWidth = 5; g.setLineDash([20, 16]); g.strokeRect(x + 24, y + 24, 464, 208); g.setLineDash([]); g.strokeStyle = 'rgba(255,200,130,.45)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 256, y + 60); g.lineTo(x + 340, y + 128); g.lineTo(x + 256, y + 196); g.lineTo(x + 172, y + 128); g.closePath(); g.stroke(); }
});
// 方眼紙の設計図
const graph = () => canvasTex(1024, (g, s) => {
  const r = rng(16); g.fillStyle = '#e6eef0'; g.fillRect(0, 0, s, s); noise(g, s, r, 3000, ['#c8d4d8', '#f8fbfc'], 14, 3, 0.7);
  for (let k = 0; k <= s; k += 32) { g.strokeStyle = k % 256 ? 'rgba(40,120,170,.28)' : 'rgba(30,90,150,.7)'; g.lineWidth = k % 256 ? 2 : 4; g.beginPath(); g.moveTo(k, 0); g.lineTo(k, s); g.moveTo(0, k); g.lineTo(s, k); g.stroke(); }
  g.strokeStyle = '#1c3f8c'; g.fillStyle = '#1c3f8c'; g.lineWidth = 5; g.font = 'bold 40px serif';
  // こま・歯車・木馬の下書き
  g.beginPath(); g.moveTo(130, 130); g.quadraticCurveTo(256, 80, 390, 130); g.quadraticCurveTo(370, 260, 260, 380); g.quadraticCurveTo(150, 260, 130, 130); g.moveTo(260, 40); g.lineTo(260, 430); g.stroke(); g.fillText('こま 一寸五分', 90, 470);
  for (const q of [150, 118, 40]) { g.beginPath(); g.arc(760, 280, q, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i * 0.5236; g.beginPath(); g.moveTo(760 + Math.cos(a) * 118, 280 + Math.sin(a) * 118); g.lineTo(760 + Math.cos(a) * 178, 280 + Math.sin(a) * 178); g.stroke(); }
  g.beginPath(); g.moveTo(130, 900); g.quadraticCurveTo(300, 1000, 470, 890); g.moveTo(210, 930); g.lineTo(240, 790); g.lineTo(390, 790); g.lineTo(410, 920); g.moveTo(360, 790); g.lineTo(400, 660); g.lineTo(470, 690); g.lineTo(440, 730); g.lineTo(410, 720); g.lineTo(390, 790); g.stroke(); g.fillText('木馬の図', 150, 620);
  g.lineWidth = 3; g.beginPath(); g.moveTo(580, 640); g.lineTo(960, 640); g.moveTo(580, 620); g.lineTo(580, 660); g.moveTo(960, 620); g.lineTo(960, 660); g.stroke(); g.fillText('三百八十', 690, 625); g.strokeRect(600, 700, 340, 200); g.beginPath(); g.moveTo(600, 700); g.lineTo(940, 900); g.moveTo(940, 700); g.lineTo(600, 900); g.stroke();
});
// 小物に共通の木目。色は頂点色で付ける
const plain = () => canvasTex(512, (g) => { const r = rng(17); grain(g, r, 0, 0, 512, 512, '#f4ece0', '#8a6a4a', 0); });

let TX = null;
const textures = () => (TX ||= { parquet: parquet(), rings: rings(), felt: felt(), cloth: canvasCloth(), leather: leather(), graph: graph(), plain: plain() });

// 道を進むほど時が進む。朝（かんな台）→昼（引き出し）→夕（絵の具）→夜（本の山とゴール）。夜の手元だけランプが暖める
const LAMPLIGHT = `float lp(vec3 p){return 1.-smoothstep(3.6,6.5,distance(p.xz,vec2(16.5,37.5)));}
vec3 tod(float z){vec3 c=mix(vec3(1.02,1.04,1.04),vec3(.84,1.09,1.38),smoothstep(9.,14.,z));c=mix(c,vec3(1.2,.86,.8),smoothstep(19.,23.,z));return mix(c,vec3(.55,.68,1.22),smoothstep(28.,34.,z));}`;
const LIT = 'diffuseColor.rgb*=mix(tod(vW.z),vec3(1.45,1.12,.72),lp(vW));';
// 動かない小物の材質に同じ光を当てる。動く物は頂点が机の座標でないので除く
function lamplit(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', VARY[0]).replace('#include <begin_vertex>', VARY[1]);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', VARY[0] + LAMPLIGHT).replace('#include <color_fragment>', '#include <color_fragment>\n' + LIT);
  };
  m.customProgramCacheKey = () => 'wood-lamplit';
  return m;
}
// 頂点の座標で区画を見分ける。世界の行列は玉に合わせて動くので使わない
const VARY = ['#include <common>\nvarying vec3 vW,vN;', '#include <begin_vertex>\nvW=position;vN=normal;'];
function zoned(params, key, decl, body) {
  const m = phys(params), t = textures(), U = { tPar: { value: t.parquet }, tRing: { value: t.rings }, tFelt: { value: t.felt }, tCloth: { value: t.cloth }, tLea: { value: t.leather }, tGraph: { value: t.graph }, tPlain: { value: t.plain } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', VARY[0]).replace('#include <begin_vertex>', VARY[1]);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', VARY[0] + decl + LAMPLIGHT).replace('#include <map_fragment>', body + LIT);
  };
  m.customProgramCacheKey = () => 'wood-' + key;
  return m;
}
const floorMat = () => zoned({ vertexColors: true, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.25 }, 'floor',
  'uniform sampler2D tPar,tRing,tFelt,tCloth,tLea,tGraph;',
  `{ vec2 q=vW.xz/4.;vec3 a=texture2D(tPar,q).rgb,b=texture2D(tRing,q).rgb,c=texture2D(tFelt,q).rgb,d=texture2D(tCloth,q).rgb,e=texture2D(tLea,q).rgb,f=texture2D(tGraph,q).rgb;
    float z=vW.z;diffuseColor.rgb*=z<8.02?a:z<12.98?b:z<20.02?c:z<28.02?d:z<33.02?e:f; }`);
const TINT = `vec3 zt(float z){return z<8.02?vec3(.16,.052,.018):z<12.98?vec3(.3,.11,.03):z<20.02?vec3(.012,.085,.085):z<28.02?vec3(.035,.085,.36):z<33.02?vec3(.19,.022,.018):vec3(.022,.04,.12);}`;
// 壁の天面。区画ごとに、寄せ木・布張り・絵の具の板・青図と材を変える
const wallMat = () => zoned({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.15, side: THREE.DoubleSide }, 'wall',
  'uniform sampler2D tPlain,tPar,tFelt,tCloth,tGraph;' + TINT,
  `{ vec2 p=vW.xz;float z=vW.z;vec2 f=abs(fract(p)-.5);float o=max(f.x,f.y),dia=f.x+f.y;
    vec3 g=texture2D(tPlain,vec2(p.x+p.y,p.y-p.x*.3)/3.).rgb,c;
    if(z<8.02){ float ch=mod(floor((p.x+p.y)*1.5)+floor((p.x-p.y)*1.5),2.);c=texture2D(tPar,p/1.6).rgb*mix(vec3(.2,.07,.03),vec3(1.,.72,.34),ch); }
    else if(z<20.02&&z>12.98){ c=vec3(.42,.025,.05)*(.7+1.6*texture2D(tFelt,p/2.).g);c*=1.15-1.3*o*o;c=mix(c,vec3(.95,.7,.25),step(.34,o)*step(o,.38)*step(.45,fract((p.x+p.y)*4.)));c=mix(c,vec3(.95,.68,.2),step(dia,.11)); }
    else if(z>20.02&&z<28.02){ c=vec3(.42,.2,.055)+vec3(.8,.42,.12)*g*g;vec3 k=texture2D(tCloth,p/2.6).rgb;float ink=smoothstep(.1,.3,max(max(k.r,k.g),k.b)-min(min(k.r,k.g),k.b));c=mix(c,k*.85,ink);c*=1.-.5*step(.47,abs(fract(p.x*.7)-.5)); }
    else if(z>33.02){ float l=texture2D(tGraph,p/3.).r;c=mix(vec3(.55,.75,1.),vec3(.012,.05,.22),smoothstep(.1,.7,l));
      // 床の羅針盤を壁の天面へ続ける
      float d=distance(p,vec2(16.,38.)),ray=step(abs(fract(atan(p.y-38.,p.x-16.)*1.2732)-.5),.07/max(d,1.));
      c=mix(c,vec3(1.,.66,.16),max(max(step(abs(d-3.5),.13),step(abs(d-3.12),.05)),ray*step(d,3.5))); }
    else { c=zt(z)*(g*g*1.5+.25);c=mix(c,vec3(.75,.48,.13),step(dia,.13)); }
    c=mix(c,vec3(.7,.44,.12),step(.44,o));c=mix(c,c*.2,step(.475,o));diffuseColor.rgb*=c; }`);
// 箱の胴。板の継ぎ目と、角のあられ組み
const sideMat = () => zoned({ roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.2, side: THREE.DoubleSide }, 'side',
  'uniform sampler2D tPlain;' + TINT,
  `{ float u=abs(vN.x)>.5?vW.z:vW.x;vec3 g=texture2D(tPlain,vec2(u/5.,vW.y/2.)).rgb;vec3 c=mix(zt(vW.z),vec3(.55,.3,.12),.38)*(g*g*1.45+.2);
    float b=fract(vW.y/.7);c*=1.-.6*step(b,.07);c+=.05*step(.93,b);
    float e=min(fract(u/6.),1.-fract(u/6.))*6.;if(e<.34&&mod(floor(vW.y/.35),2.)<1.)c=vec3(.62,.36,.15)*g;
    diffuseColor.rgb*=c; }`);

// ---- 小物の部品 ----
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
class Pile {
  constructor() { this.a = []; }
  add(geo, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, m } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m); else g.applyMatrix4(M.compose(V3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? V3(s, s, s) : V3(...s)));
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3); C.set(color);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const u = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
      uv[i * 2] = u[0] / 5; uv[i * 2 + 1] = u[1] / 3; col.set([C.r, C.g, C.b], i * 3);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.a.push(g); return this;
  }
  mesh(mat, cast = true) { const o = new THREE.Mesh(mergeGeometries(this.a.map((g) => { g.clearGroups(); return g; })), mat); o.castShadow = cast; o.receiveShadow = true; return o; }
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), CY = (r0, r1, h, n = 20, open) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open), SP = (r, n = 10) => new THREE.SphereGeometry(r, n, n * 0.6 | 0), TO = (r, t, a, n = 20) => new THREE.TorusGeometry(r, t, 5, n, a);
const rbox = (w, h, d, b = 0.12) => { const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y - b); s.lineTo(x, -y - b); s.quadraticCurveTo(x + b, -y - b, x + b, -y); s.lineTo(x + b, y); s.quadraticCurveTo(x + b, y + b, x, y + b); s.lineTo(-x, y + b); s.quadraticCurveTo(-x - b, y + b, -x - b, y); s.lineTo(-x - b, -y); s.quadraticCurveTo(-x - b, -y - b, -x, -y - b); const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelThickness: b, bevelSize: b * 0.5, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -(d - b * 2) / 2); return g; };
const extr = (s, d, b = 0.05) => new THREE.ExtrudeGeometry(s, { depth: d, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 14 });
// 2点を結ぶ棒
const rod = (p, k, a, b, r0, color, r1 = r0, n = 10) => { const d = V3(...b).sub(V3(...a)), len = d.length(); p.add(CY(r1, r0, len, n), color, 0, 0, 0, { m: M.clone().compose(V3(...a).addScaledVector(d, 0.5), Q.clone().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1)) }); };
// かんなくず。巻きながら少しずつ横へずれる薄い帯
function curl(turns, r0, width, lift) {
  const n = Math.ceil(turns * 20), p = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * Math.PI * 2, r = r0 * (1 - t * 0.6); for (const e of [0, 1]) { p.push(Math.cos(a) * r, Math.sin(a) * r + r0, e * width + t * lift); uv.push(t, e); } if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// 台の胴：引き出しだんす。手前の2面に引き出しと取っ手
function chest(p, m, x0, x1, z0, z1, top, color, front, rows = 0) {
  const w = x1 - x0, d = z1 - z0, h = top - GROUND, n = rows || Math.max(1, Math.round(h / 2.6));
  p.add(B(w, h, d), color, (x0 + x1) / 2, GROUND + h / 2, (z0 + z1) / 2);
  p.add(rbox(w + 0.35, 0.35, d + 0.35), '#8a4a22', (x0 + x1) / 2, top - 0.2, (z0 + z1) / 2);
  for (let j = 0; j < n; j++) {
    const fh = (h - 0.8) / n, y = GROUND + 0.3 + fh * (j + 0.5);
    for (const [len, at] of [[w, (u, o) => [x0 + u, y, z1 + o]], [d, (u, o) => [x1 + o, y, z0 + u]]]) {
      const cols = Math.max(1, Math.round(len / 4.2)), cw = len / cols, side = at(0, 1)[0] - at(0, 0)[0] ? Math.PI / 2 : 0;
      for (let i = 0; i < cols; i++) {
        const out = (i * 7 + j * 5 + cols) % 11 === 3 ? 0.9 : 0.06, tone = Array.isArray(front) ? front[(i * 3 + j * 5) % front.length] : front;
        p.add(rbox(cw - 0.5, fh - 0.35, 0.22, 0.07), tone, ...at(cw * (i + 0.5), out), { ry: side });
        if (out > 0.5) p.add(B(cw - 0.8, fh - 0.8, out), '#d8a86a', ...at(cw * (i + 0.5), out / 2), { ry: side });
        if (fh > 1.6) { m.add(B(1.3, 0.55, 0.08), '#d89a38', ...at(cw * (i + 0.5), out + 0.12).map((v, a) => (a === 1 ? v + fh * 0.24 : v)), { ry: side }); p.add(B(1.05, 0.36, 0.1), '#f4ead0', ...at(cw * (i + 0.5), out + 0.15).map((v, a) => (a === 1 ? v + fh * 0.24 : v)), { ry: side }); }
        m.add(SP(0.2), '#ffc85a', ...at(cw * (i + 0.5), out + 0.28));
        m.add(TO(0.3, 0.05), '#d89a38', ...at(cw * (i + 0.5), out + 0.14), { ry: side });
      }
    }
  }
}
// 本の山
function books(p, x, y, z, list, r) {
  for (const [w, h, d, color] of list) {
    const a = (r() - 0.5) * 0.12, o = { ry: a };
    p.add(B(w, 0.14, d), color, x, y + 0.07, z, o); p.add(B(w, 0.14, d), color, x, y + h - 0.07, z, o);
    p.add(B(w - 0.3, h - 0.28, d - 0.3), '#f1e6c8', x, y + h / 2, z, o);
    p.add(B(0.3, h, d), color, x - (w / 2 - 0.15) * Math.cos(a), y + h / 2, z + (w / 2 - 0.15) * Math.sin(a), o);
    for (const k of [-0.3, 0.3]) p.add(B(0.34, h * 0.9, 0.12), '#e8c060', x - (w / 2 - 0.15) * Math.cos(a) + d * k * Math.sin(a), y + h / 2, z + d * k * Math.cos(a), o);
    y += h;
  }
  return y;
}
function screw(m, x, y, z, s, rx, ry) {
  const root = M.clone().compose(V3(x, y, z), Q.clone().setFromEuler(E.set(rx, ry, 0)), V3(s, s, s)), at = (g, color, py, o) => { if (o) g.applyMatrix4(o); g.translate(0, py, 0); m.add(g, color, 0, 0, 0, { m: root }); };
  at(CY(0.75, 0.42, 0.45, 16), '#e2ab48', 3.2); at(B(1.3, 0.16, 0.2), '#3a2408', 3.43); at(CY(0.3, 0.3, 2.3, 10), '#d69c3c', 1.85); at(CY(0.3, 0.02, 0.75, 8), '#d69c3c', 0.35);
  for (let k = 0; k < 4; k++) at(new THREE.TorusGeometry(0.34 - (k < 1 ? 0.1 : 0), 0.1, 3, 8), '#f3c868', 0.6 + k * 0.48, new THREE.Matrix4().makeRotationX(Math.PI / 2 + 0.14));
}
function pencil(p, m, x, y, z, len, ry, color, rz = Math.PI / 2) {
  const root = M.clone().compose(V3(x, y, z), Q.clone().setFromEuler(E.set(0, ry, rz)), V3(1, 1, 1)), at = (pile, g, col, py) => { g.translate(0, py, 0); pile.add(g, col, 0, 0, 0, { m: root }); };
  at(p, CY(0.36, 0.36, len, 6), color, 0); at(p, CY(0.08, 0.36, 0.9, 6), '#e8bd88', len / 2 + 0.45); at(m, CY(0, 0.09, 0.25, 6), '#26262a', len / 2 + 0.98);
  at(m, CY(0.38, 0.38, 0.55, 16), '#d9c07a', -len / 2 - 0.27); at(p, CY(0.35, 0.35, 0.5, 16), '#e8808a', -len / 2 - 0.75);
}
// 立てた筆。先に絵の具
function brush(p, m, x, y, z, len, color, rx = 0, rz = 0) {
  const root = M.clone().compose(V3(x, y, z), Q.clone().setFromEuler(E.set(rx, 0, rz)), V3(1, 1, 1)), at = (pile, g, col, py) => { g.translate(0, py, 0); pile.add(g, col, 0, 0, 0, { m: root }); };
  at(p, CY(0.24, 0.13, len, 12), color, len / 2); at(m, CY(0.3, 0.26, 0.9, 16), '#cfd6e2', len + 0.4); at(p, CY(0.42, 0.3, 0.55, 14), '#d8b880', len + 1.1); at(p, CY(0.04, 0.42, 0.9, 14), color, len + 1.8);
}
function pot(p, m, x, y, z, rad, h, color) {
  m.add(CY(rad, rad * 0.94, h, 28), '#c8cfdc', x, y + h / 2, z); p.add(CY(rad * 1.02, rad * 1.02, h * 0.45, 28), color, x, y + h * 0.45, z);
  p.add(CY(rad * 0.9, rad * 0.9, 0.1, 28), color, x, y + h + 0.02, z); m.add(TO(rad * 0.95, 0.1), '#e6ecf6', x, y + h, z, { rx: Math.PI / 2 });
  // こぼれた垂れ
  for (const [a, k] of [[0.5, 0.55], [1.1, 0.3], [1.5, 0.42]]) { const px = x + Math.cos(a) * rad * 1.01, pz = z + Math.sin(a) * rad * 1.01; rod(p, null, [px, y + h, pz], [px, y + h - h * k, pz], 0.14, color, 0.18, 8); p.add(SP(0.17, 8), color, px, y + h - h * k, pz); }
}
function saw(p, m, sheen, root) {
  const at = (pile, g, col) => pile.add(g, col, 0, 0, 0, { m: root });
  const b = new THREE.Shape(); b.moveTo(0, 0); b.lineTo(10, 0.9); for (let i = 0; i < 26; i++) { const x = 10 - (i + 1) * 0.384; b.lineTo(x + 0.3, 0.9 - (i + 1) * 0.034 - 0.34); b.lineTo(x, 0.9 - (i + 1) * 0.034); } b.lineTo(0, 3.6); b.closePath();
  at(sheen, extr(b, 0.1, 0.02), '#7c90bc');
  // 背の帯・光の筋・刻印
  const mark = (g, x, y, rz, col, pile = sheen) => { g.rotateZ(rz); g.translate(x, y, 0.13); at(pile, g, col); };
  mark(B(10, 0.16, 0.08), 5, 2.1, -0.263, '#46587e');
  for (const [x, w] of [[1.6, 0.5], [2.4, 0.16], [5.4, 0.7], [6.4, 0.2]]) mark(B(w, 2.6 - x * 0.27, 0.02), x, 2.05 - x * 0.14, -0.5, '#cfdcf6');
  mark(TO(0.62, 0.07, Math.PI * 2, 28), 3.8, 1.55, 0, '#f0c060', m); mark(TO(0.34, 0.05, Math.PI * 2, 20), 3.8, 1.55, 0, '#f0c060', m);
  for (let i = 0; i < 26; i++) { const x = 10 - (i + 0.5) * 0.384, g = B(0.05, 0.3, 0.14); g.translate(x, 0.86 - i * 0.034, 0.05); at(sheen, g, '#f2f6ff'); }
  const h = new THREE.Shape(); h.moveTo(-2.7, -0.3); h.quadraticCurveTo(-3.2, 2, -2.4, 4.2); h.lineTo(0.3, 3.9); h.quadraticCurveTo(1.2, 2.2, 0.4, -0.2); h.quadraticCurveTo(-1, 0.6, -2.7, -0.3); const hole = new THREE.Path(); hole.absellipse(-1.3, 2, 0.75, 1.15, 0, 7, true); h.holes.push(hole);
  const g = extr(h, 0.6, 0.18); g.translate(0, 0, -0.25); at(p, g, '#9a4a20'); for (const [x, y] of [[-0.1, 0.7], [-0.1, 3.1]]) { const n = CY(0.28, 0.28, 1.05, 16); n.rotateX(Math.PI / 2); n.translate(x, y, 0.05); at(m, n, '#f0c060'); }
}
// 木のかんな。刃口からかんなくずが出る
function plane(p, m, sh, x, y, z, ry) {
  const root = M.clone().compose(V3(x, y, z), Q.clone().setFromEuler(E.set(0, ry, 0)), V3(1, 1, 1)), at = (pile, g, col, px, py, pz, rz = 0) => { if (rz) g.rotateZ(rz); g.translate(px, py, pz); pile.add(g, col, 0, 0, 0, { m: root }); };
  at(p, rbox(6.4, 1.7, 2.4, 0.16), '#d89452', 0, 0.9, 0); at(p, B(6.45, 0.22, 2.45), '#7a3a18', 0, 0.14, 0); at(p, B(1.3, 0.1, 1.9), '#3a1c0c', 0.2, 1.77, 0);
  at(p, B(0.22, 3.1, 1.7), '#8894ac', -0.15, 2.3, 0, 0.62); at(p, B(0.5, 1.9, 1.5), '#8c4a22', 0.55, 2.0, 0, 0.62); at(m, B(0.3, 0.35, 1.8), '#e8b850', -1.15, 3.6, 0, 0.62);
  for (const [px, s] of [[2.2, 1], [-2.5, 0.8]]) { at(p, CY(0.55 * s, 0.4 * s, 0.9, 16), '#7a3818', px, 2.1, 0); at(p, SP(0.62 * s), '#8c4420', px, 2.65, 0); }
  for (const [px, pz, t, s] of [[0.9, -0.6, 2.4, 1], [1.5, -0.4, 1.6, 0.7]]) at(sh, curl(t, s, 1.3, 0.3), '#ffd9a0', px, 1.7, pz);
}

function violin(p, m, glow, root) {
  const put = (pile, g, col, x = 0, y = 0, z = 0, rz = 0) => { if (rz) g.rotateZ(rz); g.translate(x, y, z); pile.add(g, col, 0, 0, 0, { m: root }); };
  const outline = (k) => { const s = new THREE.Shape(), q = [[0, 0], [1.9, 0.1], [2.75, 1.3], [2.6, 2.6], [1.75, 3.25], [1.5, 3.9], [1.7, 4.6], [2.25, 5.1], [2.15, 6.2], [1.2, 6.9], [0, 7]]; const v = [...q, ...q.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x * k, 3.5 + (y - 3.5) * k)); s.moveTo(v[0].x, v[0].y); s.splineThru([...v.slice(1), v[0]]); return s; };
  put(p, extr(outline(1), 0.9, 0.16), '#a8461c', 0, 0, -0.45); put(p, extr(outline(0.93), 0.1, 0.05), '#d8782c', 0, 0, 0.56); put(p, extr(outline(0.66), 0.04, 0.02), '#eda048', 0, 0, 0.68);
  // f字孔
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V3(s * 0.85, 4.1, 0.8), V3(s * 1.12, 3.7, 0.8), V3(s * 1.0, 3.0, 0.8), V3(s * 1.0, 2.3, 0.8), V3(s * 1.28, 1.95, 0.8)]); put(p, new THREE.TubeGeometry(c, 30, 0.1, 6), '#1c0a04'); for (const [x, y] of [[0.82, 4.14], [1.33, 1.92]]) put(p, SP(0.17, 10), '#1c0a04', s * x, y, 0.78); }
  put(p, B(0.9, 4.2, 0.5), '#b86830', 0, 8.6, 0.2); put(p, B(0.95, 5.4, 0.16), '#1e1410', 0, 8, 0.82); put(p, B(1, 1.6, 0.6), '#a8501e', 0, 11.3, 0.15);
  put(p, TO(0.45, 0.2, Math.PI * 1.7), '#a8501e', 0.2, 12.45, 0.2); put(p, SP(0.22), '#c87030', 0.2, 12.45, 0.2);
  for (const [y, s] of [[10.9, -1], [11.2, 1], [11.6, -1], [11.9, 1]]) { put(p, CY(0.1, 0.14, 1.1, 8), '#281810', s * 0.85, y, 0.2, Math.PI / 2); put(p, SP(0.24, 10), '#281810', s * 1.4, y, 0.2); }
  put(p, B(1.5, 0.22, 0.6), '#f0d8a8', 0, 2.8, 1.05); put(p, B(0.85, 2, 0.14), '#1e1410', 0, 1.2, 1.0); put(p, SP(0.25), '#1e1410', 0, 0.05, 0.9);
  // 3本だけ張った弦と、まだ垂れている1本
  for (const x of [-0.3, -0.1, 0.1]) rod(glow, null, V3(x * 1.3, 2, 1.25).toArray(), V3(x * 0.8, 11, 0.95).toArray(), 0.022, '#fff0c8');
  rod(glow, null, [0.3, 11, 0.95], [1.4, 7.6, 1.1], 0.022, '#fff0c8'); rod(glow, null, [1.4, 7.6, 1.1], [2.9, 6.7, 0.5], 0.022, '#fff0c8');
  for (const g of glow.a.slice(-5)) g.applyMatrix4(root);
}

function rockingHorse(mats) {
  const p = new Pile(), m = new Pile(), o = new THREE.Group();
  for (const z of [-0.9, 0.9]) { p.add(TO(4.2, 0.22, 1.5, 40), '#c8402a', 0, 4.4, z, { rz: -Math.PI / 2 - 0.75 }); for (const x of [-1.5, 1.5]) rod(p, null, [x, 0.55, z], [x * 0.7, 2.7, z * 0.7], 0.2, '#e8b878'); }
  p.add(rbox(3.8, 1.5, 1.7, 0.4), '#f0d098', 0, 3.2, 0); p.add(rbox(1.1, 2.3, 1.1, 0.3), '#f0d098', 1.7, 4.4, 0, { rz: -0.4 }); p.add(rbox(1.9, 0.95, 1.05, 0.3), '#f0d098', 2.65, 5.45, 0, { rz: -0.25 });
  for (const z of [-0.36, 0.36]) { p.add(CY(0, 0.2, 0.7, 8), '#f0d098', 2.15, 6.2, z); m.add(SP(0.13), '#1a1008', 2.75, 5.65, z * 1.55); }
  for (let i = 0; i < 9; i++) p.add(SP(0.34, 8), '#7a3818', 1.95 - i * 0.16, 5.95 - i * 0.28, 0, { s: [1, 1, 0.55] });
  for (let i = 0; i < 6; i++) p.add(SP(0.42 - i * 0.04, 8), '#7a3818', -1.95 - i * 0.22, 3.5 - i * i * 0.08, 0);
  p.add(rbox(1.5, 0.3, 1.85, 0.1), '#2b5fb8', -0.1, 4.0, 0); m.add(TO(0.85, 0.07, Math.PI, 20), '#ffd060', -0.1, 3.2, 0.93);
  o.add(p.mesh(mats.wood), m.mesh(mats.metal)); return o;
}
function spinningTop(mats, color, band) {
  const p = new Pile(), v = (x, y) => new THREE.Vector2(x, y);
  p.add(new THREE.LatheGeometry([v(0.02, 0), v(0.25, 0.25), v(1, 0.95), v(1.12, 1.2)], 28), color); p.add(new THREE.LatheGeometry([v(1.12, 1.2), v(0.95, 1.45), v(0.45, 1.58)], 28), band); p.add(new THREE.LatheGeometry([v(0.45, 1.58), v(0.14, 1.7), v(0.14, 2.35), v(0.02, 2.45)], 16), color);
  for (let i = 0; i < 6; i++) p.add(SP(0.15, 8), '#fff0c0', Math.cos(i * 1.047) * 1.05, 1.2, Math.sin(i * 1.047) * 1.05);
  return p.mesh(mats.wood);
}

// ---- 光と窓 ----
const radial = () => canvasTex(128, (g) => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) k.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 1.7})`); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
const additive = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
const fx = (o) => { o.userData.fx = true; return o; };
// 窓の形の月明かり
const moonTex = () => canvasTex(512, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.shadowColor = '#fff'; g.shadowBlur = 26; g.fillStyle = '#bbb';
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.fillRect(70 + i * 200, 50 + j * 142, 170, 118);
});
// 窓の外の雪の町。空・月か日・屋根の色で時刻を変える
const SKY = {
  morning: { sky: ['#7fb4ee', '#ffd9c0', '#fff0c8'], orb: [240, 520, 92, '#fffbe0', 'rgba(255,230,160,.5)'], stars: 0, lit: 0.1, roofs: [['#b98ca8', '#fff6f0'], ['#8a6c94', '#fff8f4'], ['#5c4a74', '#ffffff']] },
  noon: { sky: ['#1f7fe0', '#6cc0f6', '#d8f4ff'], orb: [760, 150, 62, '#ffffff', 'rgba(255,255,230,.45)'], stars: 0, lit: 0, roofs: [['#7aa8cc', '#ffffff'], ['#4f7fa6', '#ffffff'], ['#365a80', '#ffffff']] },
  dusk: { sky: ['#43246e', '#e0524a', '#ffc45a'], orb: [620, 540, 130, '#ffe29a', 'rgba(255,150,70,.45)'], stars: 30, lit: 0.45, roofs: [['#8a3a5c', '#ffc0a0'], ['#5a2450', '#ffd0b0'], ['#32123a', '#ffe0c8']] },
  night: { sky: ['#0b1a52', '#2b56b0', '#8fb4ee'], orb: [760, 190, 74, '#f4f8ff', 'rgba(220,235,255,.25)'], stars: 160, lit: 0.5, roofs: [['#2a4c96', '#b8d0f8'], ['#1a2c66', '#d8e6ff'], ['#0e1a44', '#f0f6ff']] },
};
const skyTex = (kind) => canvasTex(1024, (g, s) => {
  const K = SKY[kind], r = rng(21), q = g.createLinearGradient(0, 0, 0, s); K.sky.forEach((c, i) => q.addColorStop(i * 0.45, c)); g.fillStyle = q; g.fillRect(0, 0, s, s);
  for (let i = 0; i < K.stars; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * s, r() * s * 0.5, 2.5, 2.5); }
  const [ox, oy, or, oc, og] = K.orb; g.fillStyle = og; g.beginPath(); g.arc(ox, oy, or * 1.75, 0, 7); g.fill(); g.fillStyle = oc; g.beginPath(); g.arc(ox, oy, or, 0, 7); g.fill();
  if (kind !== 'night') for (let i = 0; i < 6; i++) { const x = r() * s, y = 90 + r() * 330; g.fillStyle = kind === 'dusk' ? 'rgba(255,170,120,.55)' : 'rgba(255,255,255,.75)'; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + j * 42, y - (j % 2) * 22, 62, 30, 0, 0, 7); g.fill(); } }
  for (const [i, base] of [640, 760, 890].entries()) {
    const [col, snow] = K.roofs[i];
    for (let x = -40; x < s;) { const w = 90 + r() * 110, h = 60 + r() * 130, y = base - h * 0.4; g.fillStyle = col; g.fillRect(x, y, w, s - y); g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + w / 2, y - h * 0.55); g.lineTo(x + w + 14, y); g.fill(); g.strokeStyle = snow; g.lineWidth = 12; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + w / 2, y - h * 0.55); g.lineTo(x + w + 14, y); g.stroke();
      for (let i = 0; i < 6; i++) if (r() < K.lit) { g.fillStyle = '#ffc65a'; g.fillRect(x + 16 + (i % 3) * (w - 44) / 2, y + 18 + ((i / 3) | 0) * 46, 16, 22); }
      x += w + 8 + r() * 40; }
  }
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`; g.beginPath(); g.arc(r() * s, r() * s, 1.5 + r() * 4, 0, 7); g.fill(); }
});
function windowWall(k, mats, cx, cy, cz, w, h, ry, tx, folds = 5) {
  const o = new THREE.Group(), p = new Pile(), { r, anim } = k;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, color: '#fff', fog: false })); o.add(pane);
  for (let i = 0; i <= 4; i++) p.add(B(i % 4 ? 0.28 : 0.9, h + 0.9, i % 4 ? 0.35 : 0.8), '#8a5430', -w / 2 + (i * w) / 4, 0, 0.2);
  for (let j = 0; j <= 2; j++) p.add(B(w + 0.9, j % 2 ? 0.28 : 0.9, j % 2 ? 0.34 : 0.85), '#8a5430', 0, -h / 2 + (j * h) / 2, 0.2);
  // 桟に積もる雪と、下の台
  p.add(rbox(w + 2.4, 0.8, 2.2, 0.2), '#a86a3c', 0, -h / 2 - 0.7, 0.8);
  for (let i = 0; i < w * 1.3; i++) p.add(SP(0.4 + r() * 0.3, 8), '#e8f0ff', -w / 2 + (i / 1.3), -h / 2 + 0.45, 0.35, { s: [1.3, 0.5, 0.5] });
  // 両脇のカーテンと、窓の下の壁
  for (const s of [-1, 1]) for (let i = 0; i < folds; i++) p.add(CY(0.55, 0.75, h + 2, 10), i % 2 ? '#a82c30' : '#7c1c28', s * (w / 2 + 0.6 + i * 0.75), -0.3, 0.6);
  const hh = cy - h / 2 - GROUND; for (let i = 0; i < w + 10; i += 2) p.add(rbox(1.9, hh, 0.5, 0.1), i % 4 ? '#3c2418' : '#4a2c1c', -w / 2 - 4.5 + i, -h / 2 - hh / 2 - 0.9, -0.1);
  o.add(p.mesh(mats.wood, false));
  const n = 110, pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [r(), r(), 0.3 + r()]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = fx(new THREE.Points(g, new THREE.PointsMaterial({ map: mats.dot, size: 0.34, transparent: true, depthWrite: false, fog: false }))); snow.frustumCulled = false; o.add(snow);
  anim.push((t) => { for (let i = 0; i < n; i++) { const [a, b, v] = seed[i]; pos[i * 3] = (a - 0.5) * w + Math.sin(t * v + i) * 0.4; pos[i * 3 + 1] = h / 2 - ((b * h + t * v * 1.3) % h); pos[i * 3 + 2] = 0.08; } g.attributes.position.needsUpdate = true; });
  const rail = farTrain(); rail.wrapS = THREE.ClampToEdgeWrapping;
  const far = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, 2.4), new THREE.MeshBasicMaterial({ map: rail, transparent: true, depthWrite: false, fog: false }))); far.position.set(0, -h * 0.14, 0.05); o.add(far);
  anim.push((t) => { rail.offset.x = 0.9 - ((t * 0.13 + cx) % 1.8 + 1.8) % 1.8; });
  o.position.set(cx, cy, cz); o.rotation.y = ry; return o;
}
// 首の曲がる卓上ランプ。笠の向きの先を照らす
function lamp(k, mats, base, elbow, head, aim, color = '#2e7a6a') {
  const p = new Pile(), m = new Pile(), o = new THREE.Group();
  p.add(CY(1.5, 1.8, 0.5, 32), color, base[0], base[1] + 0.25, base[2]); m.add(TO(1.55, 0.12), '#e8b850', base[0], base[1] + 0.52, base[2], { rx: Math.PI / 2 });
  rod(m, null, [base[0], base[1] + 0.5, base[2]], elbow, 0.2, '#e0ac48'); rod(m, null, elbow, head, 0.18, '#e0ac48');
  for (const q of [elbow, head]) m.add(SP(0.42), '#f0c060', ...q);
  const d = V3(...aim).sub(V3(...head)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), d);
  const at = (dist) => V3(...head).addScaledVector(d, dist);
  p.add(CY(0.55, 2, 1.9, 32, true), color, 0, 0, 0, { m: M.clone().compose(at(1), q, V3(1, 1, 1)) }); p.add(SP(0.6), color, ...head);
  m.add(TO(2, 0.1), '#e8b850', 0, 0, 0, { m: M.clone().compose(at(1.95), q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))), V3(1, 1, 1)) });
  const bulb = new THREE.Mesh(SP(0.8), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffcf80'), emissiveIntensity: 3.2 })); bulb.position.copy(at(1.55)); o.add(bulb);
  const shadeMesh = p.mesh(mats.paint); o.add(shadeMesh, m.mesh(mats.metal));
  const len = V3(...aim).distanceTo(V3(...head)) - 1.9, cone = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.8, 4.2, len, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec2 u;varying vec3 n,v;void main(){float k=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.72,.36)*.11*pow(max(u.y,1e-3),1.6)*k*k,1.);}' })));
  cone.position.copy(at(1.9 + len / 2)); cone.quaternion.copy(q); o.add(cone);
  return o;
}

// 夜の机の灯り。卓上ランタンと豆電球の列で、玉のまわりに暖かい点を置く
function lights(k, mats, dot) {
  const { group, anim, r } = k, P = new Pile(), G = new Pile();
  const halo = (x, y, z, size, color) => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); o.userData.modern = true; o.position.set(x, y, z); o.scale.setScalar(size); group.add(o); return o; };
  const flames = [[5.2, 13.0, -4.4, 1], [-4.6, 12.8, 6.4, 1], [-3.4, GROUND, 17.5, 1.7], [15.6, GROUND, 10.6, 1.4], [23.8, GROUND, 17.6, 1.5], [2.2, GROUND, 31.5, 1.5], [24, GROUND, 42.6, 1.2], [11.4, GROUND, 44.4, 1.1]];
  for (const [x, y, z, q] of flames) {
    P.add(CY(0.62 * q, 0.78 * q, 0.35 * q, 16), '#c89038', x, y + 0.18 * q, z); P.add(CY(0.2 * q, 0.55 * q, 0.3 * q, 16), '#c89038', x, y + 1.62 * q, z); P.add(TO(0.3 * q, 0.06 * q), '#c89038', x, y + 2 * q, z);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.add(CY(0.05 * q, 0.05 * q, 1.2 * q, 6), '#c89038', x + dx * 0.48 * q, y + 0.95 * q, z + dz * 0.48 * q);
    G.add(SP(0.34 * q), '#ffd890', x, y + 0.85 * q, z, { s: [1, 1.5, 1] });
  }
  const glows = flames.map(([x, y, z, q]) => halo(x, y + 0.95 * q, z, 4.2 * q, '#a85a14'));
  anim.push((t) => { for (let i = 0; i < glows.length; i++) glows[i].material.opacity = 0.82 + Math.sin(t * 7 + i * 2.1) * 0.1 + Math.sin(t * 13 + i) * 0.07; });
  group.add(P.mesh(mats.metal), G.mesh(mats.glow, false));
  // 豆電球の列: [始点, 終点, 個数]
  const strings = [[[-8, 18.6, -9.8], [13, 18.6, -9.8], 16], [[13, 18.6, -9.8], [31, 16, -9.8], 14], [[-11.8, 15, -2], [-11.8, 13, 22], 18], [[-11.8, 13, 22], [-11.8, 10.5, 46], 18],
    [[-5.2, 12.7, 7.3], [0.4, 12.7, 7.7], 7], [[0.8, 9.3, 19.8], [11.3, 9.3, 19.8], 12], [[11.6, 9.3, 13.6], [11.6, 9.3, 19.4], 7], [[21.2, 6.3, 20.2], [21.2, 6.3, 28], 9], [[-9, GROUND + 0.3, 28], [1, GROUND + 0.3, 42], 16], [[27.5, GROUND + 0.3, 6], [28.5, GROUND + 0.3, 24], 18]];
  const list = [], wire = new Pile(), COL = ['#ffd070', '#ff7a50', '#ffd070', '#70d0ff', '#ffd070', '#9aff9a'];
  for (const [a, b, n] of strings) {
    let prev = a;
    for (let i = 1; i <= n; i++) { const u = i / n, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.abs(Math.sin(u * Math.PI * 3)) * (a[1] > GROUND + 1 ? 0.7 : 0), a[2] + (b[2] - a[2]) * u]; rod(wire, null, prev, p, 0.04, '#1c2a1c', 0.04, 4); list.push(p); prev = p; }
  }
  group.add(wire.mesh(mats.paint, false));
  const bulbs = new THREE.InstancedMesh(SP(0.16, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), list.length), m = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach(([x, y, z], i) => { bulbs.setMatrixAt(i, m.makeTranslation(x, y - 0.16, z)); bulbs.setColorAt(i, c.set(COL[i % 6])); });
  anim.push((t) => { for (let i = 0; i < list.length; i++) bulbs.setColorAt(i, c.set(COL[i % 6]).multiplyScalar(1.5 + Math.sin(t * 2.2 + i * 1.7) * 0.9)); bulbs.instanceColor.needsUpdate = true; });
  group.add(bulbs);
}

// 湯気の立つマグ
function mug(k, mats, dot, x, y, z, color) {
  const { group, anim } = k, P = new Pile();
  P.add(CY(1.1, 0.95, 2.1, 28, true), color, x, y + 1.05, z); P.add(CY(0.95, 0.95, 0.1, 28), color, x, y + 0.06, z); P.add(CY(1.02, 1.02, 0.08, 28), '#5a2408', x, y + 1.85, z);
  P.add(TO(1.1, 0.09, Math.PI * 2, 28), '#f4ecd8', x, y + 2.1, z, { rx: Math.PI / 2 }); P.add(TO(0.6, 0.16, Math.PI * 2, 20), color, x + 1.3, y + 1.05, z); P.add(CY(1.07, 1.02, 0.35, 28, true), '#f4ecd8', x, y + 0.9, z);
  group.add(P.mesh(mats.paint));
  const steam = Array.from({ length: 6 }, () => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#c8d4f0', transparent: true, depthWrite: false }))); o.userData.modern = true; group.add(o); return o; });
  anim.push((t) => { for (let i = 0; i < 6; i++) { const u = (t * 0.22 + i / 6) % 1, o = steam[i]; o.position.set(x + Math.sin(u * 7 + i) * 0.45 * u, y + 2.2 + u * 3.4, z + Math.cos(u * 6 + i) * 0.3 * u); o.scale.setScalar(0.8 + u * 2); o.material.opacity = 0.3 * Math.sin(Math.PI * u); } });
}

// ぜんまいの汽車。机の上の丸い線路を回る
function train(k, mats, dot, x, z, rad, speed, color, base = GROUND, size = 1, state = null) {
  const { group, anim } = k, T = new Pile(), y = base + 0.12;
  for (const d of [-0.45, 0.45]) T.add(TO(rad + d, 0.07, Math.PI * 2, 72), '#d8dce8', x, y, z, { rx: Math.PI / 2 });
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; T.add(B(1.5, 0.12, 0.34), '#7a4a24', x + Math.cos(a) * rad, base + 0.07, z + Math.sin(a) * rad, { ry: -a }); }
  group.add(T.mesh(mats.paint, false));
  const cars = [color, '#2a62b0', '#e8a818'].map((col, n) => {
    const o = new THREE.Group(), P = new Pile(), G = new Pile();
    P.add(rbox(1.1, 0.35, 1.7, 0.1), '#2a1a14', 0, 0.55, 0); for (const sx of [-0.62, 0.62]) for (const sz of [-0.5, 0.5]) P.add(CY(0.34, 0.34, 0.16, 12), '#c8362a', sx, 0.38, sz, { rz: Math.PI / 2 });
    if (n === 0) { P.add(CY(0.48, 0.48, 1.1, 16), col, 0, 1.15, 0.28, { rx: Math.PI / 2 }); P.add(rbox(1.15, 1.15, 0.7, 0.12), col, 0, 1.3, -0.52); P.add(rbox(1.35, 0.18, 0.95, 0.06), '#e8b450', 0, 1.96, -0.52); P.add(CY(0.24, 0.14, 0.7, 12), '#e8b450', 0, 1.9, 0.55); G.add(SP(0.17), '#fff0b0', 0, 1.15, 0.88); G.add(B(1.18, 0.36, 0.34), '#ffc860', 0, 1.45, -0.52); }
    else { P.add(rbox(1.1, 0.85, 1.55, 0.14), col, 0, 1.15, 0); P.add(rbox(1.2, 0.18, 1.65, 0.07), '#e8d8b0', 0, 1.66, 0); G.add(B(1.14, 0.3, 0.34), '#ffc860', 0, 1.25, -0.35); G.add(B(1.14, 0.3, 0.34), '#ffc860', 0, 1.25, 0.35); }
    o.add(P.mesh(mats.paint), G.mesh(mats.glow, false)); o.scale.setScalar(size); group.add(o); return o;
  });
  const puffs = Array.from({ length: 5 }, () => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#dce4ff', transparent: true, depthWrite: false }))); o.userData.modern = true; group.add(o); return o; });
  anim.push((t) => {
    const a0 = (t * speed + (state ? state.lit * speed * 2.2 : 0)) / rad;
    for (let n = 0; n < 3; n++) { const a = a0 - n * Math.sign(speed) * 1.95 * size / rad; cars[n].position.set(x + Math.cos(a) * rad, base, z + Math.sin(a) * rad); cars[n].rotation.y = speed > 0 ? -a : Math.PI - a; }
    for (let i = 0; i < 5; i++) { const u = (t * 0.9 + i / 5) % 1, a = a0 - Math.sign(speed) * u * 2.6 / rad; puffs[i].position.set(x + Math.cos(a) * rad, base + 2.4 * size + u * 2, z + Math.sin(a) * rad); puffs[i].scale.setScalar(0.6 + u * 1.6); puffs[i].material.opacity = 0.5 * (1 - u); }
  });
}

// ゴールの奥の人形の家。玉が着くと、窓が下の階から順に灯る
function dollHouse(k, mats, dot, x, base, z, size, state) {
  const { anim } = k, group = new THREE.Group(), P = new Pile(), Mt = new Pile(), floors = [new Pile(), new Pile(), new Pile(), new Pile()];
  P.add(rbox(4.8, 0.5, 4.8, 0.12), '#5a2c14', 0, 0.25, 0); P.add(B(4.2, 8.4, 4.2), '#e8c9a0', 0, 4.7, 0);
  for (const h of [0.6, 3.4, 6.2, 8.9]) P.add(rbox(4.6, 0.3, 4.6, 0.08), '#b8342a', 0, h, 0);
  for (const sx of [-2.1, 2.1]) for (const sz of [-2.1, 2.1]) P.add(B(0.34, 8.4, 0.34), '#8a3a22', sx, 4.7, sz);
  [2, 4.8, 7.55].forEach((h, j) => { for (const d of [-1.05, 1.05]) for (const side of [0, 1]) {
    const at = (out, u, v) => side ? [u, v, out] : [out, v, u], box = (w, t, q) => side ? B(w, t, q) : B(q, t, w);
    floors[j].add(box(1.2, 1.6, 0.08), '#ffd488', ...at(2.14, d, h));
    P.add(box(0.1, 1.65, 0.1), '#7a3420', ...at(2.2, d, h)); P.add(box(1.3, 0.1, 0.1), '#7a3420', ...at(2.2, d, h)); P.add(box(1.55, 0.2, 0.36), '#f4ecd8', ...at(2.28, d, h - 0.9));
  } });
  P.add(CY(0, 3.7, 3.4, 4), '#2a5a8a', 0, 10.75, 0, { ry: Math.PI / 4 }); P.add(B(0.6, 1.8, 0.6), '#9a4428', -1.1, 10.7, 0.4);
  for (const [px, pz, ry] of [[1.5, 0, Math.PI / 2], [0, 1.5, 0]]) { floors[3].add(CY(0.55, 0.55, 0.2, 20), '#ffd488', px, 10.3, pz, { rx: Math.PI / 2, rz: -ry }); P.add(TO(0.6, 0.12, Math.PI * 2, 20), '#f4ecd8', px * 1.08, 10.3, pz * 1.08, { ry }); }
  Mt.add(CY(0.06, 0.06, 1.4, 8), '#f0c060', 0, 13, 0);
  group.add(P.mesh(mats.paint), Mt.mesh(mats.metal));
  const panes = floors.map((f) => { const o = f.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false); group.add(o); return o.material; });
  const star = new Pile(); for (let i = 0; i < 4; i++) star.add(CY(0, 0.3, 1.3, 4), '#ffe080', Math.cos(i * Math.PI / 2) * 0.65, Math.sin(i * Math.PI / 2) * 0.65, 0, { rz: i * Math.PI / 2 - Math.PI / 2 });
  star.add(SP(0.4), '#ffe080');
  const top = star.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false); top.position.set(0, 13.9, 0); group.add(top);
  // 1984 は材質を差し替えるので、色は作った時点の材質から持つ
  const glint = top.material.color;
  const halos = [2, 4.8, 7.55, 11].map((h) => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#8a5010', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); o.userData.modern = true; o.position.set(2.6, h, 2.6); o.scale.setScalar(6); group.add(o); return o.material; });
  anim.push((t) => {
    for (let j = 0; j < 4; j++) { const on = Math.min(1, Math.max(0, (state.lit - 0.15 - j * 0.4) * 4)); panes[j].color.setScalar(0.3 + on * 1.5 + on * Math.sin(t * 3 + j) * 0.12); halos[j].opacity = 0.12 + on * 0.75; }
    top.rotation.y = t * 1.2 + state.lit * 3; glint.setScalar(state.lit > 1.8 ? 2.2 : 0.8);
  });
  group.position.set(x, base, z); group.scale.setScalar(size); k.group.add(group);
}

// 歯車。歯を持つ輪と十字の腕
function gear(r, teeth, d = 0.3) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.84; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = i * Math.PI / 2; h.moveTo(Math.cos(a + 0.25) * r * 0.22, Math.sin(a + 0.25) * r * 0.22); h.absarc(0, 0, r * 0.66, a + 0.16, a + 1.41, false); h.lineTo(Math.cos(a + 1.32) * r * 0.22, Math.sin(a + 1.32) * r * 0.22); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g;
}
// 歯車がむき出しの大きな柱時計。道の奥に立つ見せ場
function grandClock(k, mats, x, z, size) {
  const { anim } = k, group = new THREE.Group(), P = new Pile(), Mt = new Pile();
  const red = '#8a3018', dark = '#3a140a', gold = '#f0bc50';
  P.add(rbox(6.6, 0.6, 3.8, 0.2), dark, 0, 0.3, 0); P.add(rbox(6, 1.8, 3.4, 0.25), red, 0, 1.5, 0); Mt.add(rbox(6.3, 0.2, 3.6, 0.08), gold, 0, 2.45, 0);
  // 胴は前を開けて、柱と背板だけにする
  for (const sx of [-2.45, 2.45]) { P.add(CY(0.34, 0.34, 9.2, 16), red, sx, 7, 1.15); P.add(B(0.7, 9.2, 1), dark, sx, 7, -0.9); for (const y of [2.8, 6.8, 11.2]) Mt.add(TO(0.38, 0.11, Math.PI * 2, 20), gold, sx, y, 1.15, { rx: Math.PI / 2 }); }
  P.add(B(5.6, 9.2, 0.3), '#1e0c08', 0, 7, -1.35); P.add(rbox(5.6, 0.4, 2.8, 0.12), red, 0, 6.8, -0.1);
  P.add(rbox(6.2, 4.6, 3.2, 0.35), red, 0, 13.8, 0); Mt.add(rbox(6.6, 0.3, 3.6, 0.1), gold, 0, 11.45, 0); Mt.add(rbox(6.6, 0.3, 3.6, 0.1), gold, 0, 16.2, 0);
  const crest = new THREE.Shape(); crest.moveTo(-3.1, 0); crest.quadraticCurveTo(-1.6, 0.3, -0.7, 1.5); crest.quadraticCurveTo(0, 2.2, 0.7, 1.5); crest.quadraticCurveTo(1.6, 0.3, 3.1, 0); crest.closePath();
  P.add(extr(crest, 1.2, 0.12), red, 0, 16.3, -0.2); for (const sx of [-2.8, 0, 2.8]) Mt.add(SP(0.34), gold, sx, sx ? 16.8 : 18.6, 0.4);
  const face = canvasTex(512, (g) => {
    g.fillStyle = '#fdf0cc'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.strokeStyle = '#8a5a18'; for (const [r, w] of [[240, 18], [170, 5]]) { g.lineWidth = w; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
    g.fillStyle = '#2a140a'; g.font = 'bold 50px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['十二', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一'].forEach((t, i) => { const a = i * Math.PI / 6; g.fillText(t, 256 + Math.sin(a) * 202, 256 - Math.cos(a) * 202); });
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1.95, 48), new THREE.MeshBasicMaterial({ map: face, color: '#d8c8a8' })); dial.position.set(0, 13.8, 1.66); group.add(dial);
  Mt.add(TO(2.05, 0.18, Math.PI * 2, 56), gold, 0, 13.8, 1.66);
  const hand = (len, w, z0) => { const q = new Pile(); q.add(B(w, len, 0.08), '#1a0c06', 0, len / 2 - 0.2, 0); q.add(CY(0, w * 1.6, 0.4, 4), '#1a0c06', 0, len - 0.1, 0); const o = q.mesh(mats.paint, false); o.position.set(0, 13.8, z0); group.add(o); return o; };
  const hour = hand(1.05, 0.2, 1.76), min = hand(1.6, 0.13, 1.85); Mt.add(SP(0.22), gold, 0, 13.8, 1.9);
  // 胴の奥の灯り
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 8.8), new THREE.MeshBasicMaterial({ map: radial(), color: '#c8661c' })); back.position.set(0, 8.2, -1.18); group.add(back);
  group.add(P.mesh(mats.wood), Mt.mesh(mats.metal));
  const wheels = [[-0.75, 9.3, 0.5, 1.65, 18, 0.5, '#f0b840'], [1.3, 10.3, 0.1, 1.05, 12, -0.75, '#e8804a'], [1.55, 8.1, 0.7, 0.95, 11, -0.85, '#d8d0c0'], [-2.9, 4.6, 0.2, 1.35, 15, -0.6, '#e8a840'], [3.0, 12.0, -0.5, 1.2, 13, 0.7, '#d89038'], [4.5, 11.4, 0, 2.3, 24, 0.35, '#f0b840'], [4.9, 15, -0.3, 1.15, 12, -0.7, '#d8d0c0'], [-3.7, 14.4, -0.6, 1.15, 12, -0.6, '#e8804a']].map(([gx, gy, gz, r, n, v, col]) => {
    const q = new Pile(); q.add(gear(r, n), col); q.add(CY(r * 0.2, r * 0.2, 0.55, 16), '#fff0c0', 0, 0, 0, { rx: Math.PI / 2 });
    const o = q.mesh(mats.metal); o.position.set(gx, gy, gz); group.add(o); return { o, v };
  });
  const pq = new Pile(); pq.add(CY(0.09, 0.09, 4.4, 8), gold, 0, -2.2, 0); pq.add(CY(0.95, 0.95, 0.3, 32), gold, 0, -4.4, 0, { rx: Math.PI / 2 }); pq.add(TO(0.62, 0.09, Math.PI * 2, 32), '#fff0c0', 0, -4.4, 0.18);
  const pend = pq.mesh(mats.metal); pend.position.set(0, 7.9, 1.2); group.add(pend);
  for (const sx of [-1.5, 1.6]) { const h = sx < 0 ? 3.9 : 5; rod(P, null, [sx, 6.6, 0.2], [sx, h, 0.2], 0.05, gold); }
  anim.push((t) => { for (let i = 0; i < wheels.length; i++) wheels[i].o.rotation.z = t * wheels[i].v; pend.rotation.z = Math.sin(t * 2.2) * 0.26; min.rotation.z = -t * 0.5; hour.rotation.z = 2.1 - t * 0.042; });
  group.position.set(x, GROUND, z); group.scale.setScalar(size); group.rotation.y = Math.PI / 4; k.group.add(group);
}

// 天井から下がってゆれる電灯。下へ暖かい光の筒
function pendant(k, mats, dot, x, y, z, color, phase) {
  const o = new THREE.Group(), P = new Pile(), M2 = new Pile(), len = 12;
  rod(M2, null, [0, 0, 0], [0, -len, 0], 0.07, '#e0ac48', 0.07, 6);
  P.add(CY(0.4, 1.7, 1.3, 28, true), color, 0, -len - 0.5, 0); P.add(SP(0.45), color, 0, -len + 0.1, 0); M2.add(TO(1.7, 0.11, Math.PI * 2, 32), '#f0c060', 0, -len - 1.15, 0, { rx: Math.PI / 2 });
  o.add(P.mesh(mats.paint), M2.mesh(mats.metal));
  const bulb = new THREE.Mesh(SP(0.55), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffcf80'), emissiveIntensity: 3.4 })); bulb.position.y = -len - 1.1; o.add(bulb);
  const halo = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#b86a18', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); halo.userData.modern = true; halo.position.y = -len - 1.3; halo.scale.setScalar(5.5); o.add(halo);
  o.position.set(x, y + len, z); k.group.add(o);
  k.anim.push((t) => { o.rotation.z = Math.sin(t * 1.3 + phase) * 0.085; o.rotation.x = Math.cos(t * 1.05 + phase) * 0.05; });
}

// ゴールの床に広がる大きな羅針盤。穴は抜く
function compassFloor(k, state) {
  const x0 = 12, x1 = 20, z0 = 34, z1 = 39, u = 96, cx = (16 - x0) * u, cz = (38 - z0) * u;
  const c = document.createElement('canvas'); c.width = (x1 - x0) * u; c.height = (z1 - z0) * u; const g = c.getContext('2d');
  g.translate(cx, cz);
  g.fillStyle = 'rgba(40,16,60,.92)'; g.beginPath(); g.arc(0, 0, 3.55 * u, 0, 7); g.fill();
  for (let i = 0; i < 32; i++) { g.save(); g.rotate(i * Math.PI / 16); const len = (i % 4 === 0 ? 3.4 : i % 2 === 0 ? 2.7 : 2.1) * u, w = (i % 4 === 0 ? 0.42 : 0.24) * u; g.fillStyle = '#ffd25a'; g.beginPath(); g.moveTo(0, -len); g.lineTo(w, -u); g.lineTo(0, 0); g.fill(); g.fillStyle = i % 4 ? '#c8502a' : '#b87818'; g.beginPath(); g.moveTo(0, -len); g.lineTo(-w, -u); g.lineTo(0, 0); g.fill(); g.restore(); }
  g.strokeStyle = '#ffe28a'; for (const [r, w] of [[3.5, 14], [3.12, 5], [1.5, 16], [1.22, 6]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r * u, 0, 7); g.stroke(); }
  g.fillStyle = '#fff2c0'; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24; g.beginPath(); g.arc(Math.cos(a) * 3.31 * u, Math.sin(a) * 3.31 * u, i % 6 ? 7 : 14, 0, 7); g.fill(); }
  g.font = 'bold 66px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, x, z] of [['北', 0, -2.55], ['西', -2.55, 0], ['東', 2.55, 0]]) { g.fillStyle = '#3a1020'; g.beginPath(); g.arc(x * u, z * u, 46, 0, 7); g.fill(); g.fillStyle = '#ffe28a'; g.fillText(t, x * u, z * u + 3); }
  g.globalCompositeOperation = 'destination-out'; for (const [hx, hz] of [[17.5, 37.5], [16.5, 35.5]]) { g.beginPath(); g.arc((hx - 16) * u, (hz - 38) * u, 0.62 * u, 0, 7); g.fill(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat = new THREE.MeshBasicMaterial({ map: tx, color: '#b8a898', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const o = fx(new THREE.Mesh(geo, mat)); o.userData.modern = true; o.rotation.x = -Math.PI / 2; o.position.set((x0 + x1) / 2, 5.008, (z0 + z1) / 2); o.renderOrder = -1; k.group.add(o);
  const beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.2, 8, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float a;varying vec2 u;void main(){gl_FragColor=vec4(vec3(1.,.75,.3)*a*pow(1.-u.y,1.6),1.);}' })));
  beam.userData.modern = true; beam.position.set(16, 9, 38); k.group.add(beam);
  k.anim.push((t) => { const on = Math.min(1, state.lit); mat.color.setScalar(0.9 + Math.sin(t * 2) * 0.1 + on * 0.6); beam.material.uniforms.a.value = 0.07 + on * (0.3 + Math.sin(t * 5) * 0.05); });
}

// 窓の外を通る汽車の灯り
const farTrain = () => canvasTex(1024, (g) => {
  g.clearRect(0, 0, 1024, 1024); g.fillStyle = '#0a1230';
  for (let i = 0; i < 5; i++) { const x = 300 + i * 88; g.fillRect(x, 380, 80, 320); g.fillStyle = '#ffd060'; for (let j = 0; j < 3; j++) g.fillRect(x + 8 + j * 25, 450, 18, 130); g.fillStyle = '#0a1230'; }
  g.fillRect(740, 300, 36, 100); g.fillStyle = '#fff4b0'; g.beginPath(); g.arc(740, 520, 40, 0, 7); g.fill();
});

// 玉の z ごとの日の光
const HOURS = [
  { z: 5, sun: '#ffe8c4', si: 2.8, fill: '#b4ccff', fi: 1.35, rim: '#ffb0a0', haze: '#6a6a8c' },
  { z: 16, sun: '#eef6ff', si: 3.9, fill: '#bcdcff', fi: 1.25, rim: '#7ab0ff', haze: '#34486a' },
  { z: 25, sun: '#ffac6c', si: 3.3, fill: '#8c7cd8', fi: 1.15, rim: '#ff5a7a', haze: '#46203e' },
  { z: 36, sun: '#a8bcff', si: 2.4, fill: '#5a74d8', fi: 1.05, rim: '#4a7cff', haze: '#0e1438' },
];

// 職人の書き置きと丸眼鏡。一日の仕事の順に置く
function notes({ group }, mats, wood) {
  const card = (title, lines) => canvasTex(512, (g) => {
    g.fillStyle = '#c8b48a'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#a8884a'; g.lineWidth = 10; g.strokeRect(14, 14, 484, 484);
    g.fillStyle = '#c8362a'; g.beginPath(); g.arc(256, 46, 20, 0, 7); g.fill();
    g.fillStyle = '#3a2008'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 150px serif'; g.fillText(title, 256, 180); g.font = 'bold 62px serif'; lines.forEach((t, i) => g.fillText(t, 256, 330 + i * 86));
  });
  const P = new Pile();
  const Leg = new Pile(), yaw = Math.PI / 4;
  // y は札の下端の高さ、foot は脚を立てる面
  for (const [x, y, foot, z, w, title, lines] of [[-2.5, 14.4, 12.8, 2.7, 2.9, '朝', ['板を', 'けずる']], [-2.8, 10.8, GROUND, 16.6, 3, '昼', ['引き手を', 'つける']], [3.5, 8.6, 6.4, 25, 3, '夕', ['色を', 'ぬる']], [11.6, -0.2, GROUND, 42.6, 2.6, '夜', ['仕上げて', 'とどける']]]) {
    const g = new THREE.PlaneGeometry(w, w); g.rotateX(-0.35); g.rotateY(yaw); g.translate(x, y + w / 2, z);
    group.add(shade(new THREE.Mesh(g, phys({ map: card(title, lines), roughness: 0.8, side: THREE.DoubleSide }))));
    const back = (d) => [x - Math.sin(yaw) * d, z - Math.cos(yaw) * d], [bx, bz] = back(0.55), h = y + w * 0.7 - foot;
    Leg.add(new THREE.BoxGeometry(0.28, h, 0.28), '#8a4a1c', bx, foot + h / 2, bz, { ry: yaw });
    P.add(TO(0.45, 0.07), '#e8b850', x + 0.9, foot + 0.12, z + 0.9, { rx: Math.PI / 2 }); P.add(TO(0.45, 0.07), '#e8b850', x + 1.6, foot + 0.12, z + 0.2, { rx: Math.PI / 2 });
  }
  const rr = rng(61);
  for (let i = 0; i < 9; i++) Leg.add(new THREE.BoxGeometry(7.5 - rr(), 0.32, 1.1), ['#c89050', '#a86a30', '#7a4418'][i % 3], 11 + (i % 3) * 1.25 - 1 + rr() * 0.3, GROUND + 0.18 + Math.floor(i / 3) * 0.34, -12 + rr(), { ry: 0.3 + (rr() - 0.5) * 0.15 });
  Leg.add(new THREE.BoxGeometry(9, 0.14, 0.9), '#e8c048', 17, GROUND + 0.1, -7.5, { ry: -0.55 });
  for (let i = 0; i < 18; i++) Leg.add(new THREE.BoxGeometry(0.06, 0.5, 0.06), '#201408', 13.4 + i * 0.4, GROUND + 0.18, -7.5 + (i - 9) * 0.245, { ry: -0.55 });
  for (let i = 0; i < 14; i++) P.add(CY(0.1, 0.02, 1.3, 6), '#d8d0c0', 15 + rr() * 5, GROUND + 0.12, -13 + rr() * 4, { rz: Math.PI / 2, ry: rr() * 6 });
  group.add(Leg.mesh(wood, false));
  group.add(P.mesh(mats.metal, false));
}

export default {
  ground: GROUND, dust: [0.12, 0.6, '#ffdca8'], thick: 0.25,
  floor: { main: ['#ffffff', '#e2dcd4'], wall: ['#ffffff', '#ded8d0'] },
  trim: { color: '#e0a848', metalness: 1, roughness: 0.28 },
  rail: { color: '#e8b450', metalness: 1, roughness: 0.22 },
  skirt: (w) => (w.cell.mat !== 'wall' && (w.a[2] > 8.01 && w.a[2] < 12.99 || w.a[2] > 28.01 && w.a[2] < 32.99) ? 0.6 : Math.max(0.6, Math.max(w.a[1], w.b[1]) - boxBottom(w.cell.z + 0.5))),
  mat: (name) => (name === 'wall' ? wallMat() : floorMat()),
  side: () => sideMat(),
  retro: true,
  sky(g, W, H, r, glow) {
    g.fillStyle = '#120c18'; g.fillRect(0, 0, W, H); glow(W * 0.2, H * 0.2, 700, '70,110,220', 0.5); glow(W * 0.85, H * 0.75, 640, '255,160,70', 0.35);
    for (let i = 0; i < 60; i++) glow(r() * W, r() * H, 20 + r() * 60, i % 3 ? '255,190,110' : '130,170,255', 0.18);
  },
  build(k) {
    const { group, anim, r, put } = k, t = textures(), dot = radial();
    const state = { lit: 0, at: null };
    // 着いてからの秒数。灯り・回転木馬・汽車が同じ時計で動く
    anim.push((t, w) => { if (!w || !w.done) state.at = null; else if (state.at === null) state.at = t; state.lit = state.at === null ? 0 : t - state.at + LEAD; });
    const mats = {
      wood: phys({ map: t.plain, vertexColors: true, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.2 }),
      metal: phys({ vertexColors: true, metalness: 1, roughness: 0.26 }),
      paint: phys({ vertexColors: true, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }),
      shaving: phys({ map: t.plain, vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: lin('#3a1c08') }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      dot,
    };
    const P = new Pile(), Mt = new Pile(), Pt = new Pile(), Sh = new Pile(), Gl = new Pile(), Sc = new Pile();

    // 動かない小物には机のランプの光を当てる
    const still = { wood: lamplit(mats.wood.clone()), metal: lamplit(mats.metal.clone()), paint: lamplit(mats.paint.clone()), shaving: lamplit(mats.shaving) };

    // ---- 作業台の天板 ----
    const bench = canvasTex(1024, (g) => { const q = rng(31); for (let j = 0; j < 8; j++) { grain(g, q, 0, j * 128, 1024, 128, ['#8a5a34', '#7c4e2c', '#96643a'][j % 3], '#2e1608', 0); bevel(g, 0, j * 128, 1024, 128, 0.9); const x = q() * 900; bevel(g, x, j * 128, 8, 128, 1); } for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,225,180,${0.1 + q() * 0.25})`; g.lineWidth = 1 + q() * 2; const x = q() * 1024, y = q() * 1024, a = q() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60); g.stroke(); } });
    bench.repeat.set(9, 9);
    const flat = (w, d, x, y, z, a, m) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.rotateY(a); g.translate(x, y, z); group.add(shade(new THREE.Mesh(g, m))); };
    flat(140, 140, 10, GROUND, 20, 0, lamplit(phys({ map: bench, bumpMap: bench, bumpScale: 2, roughness: 0.5, clearcoat: 0.25 })));
    // 緑の下敷きと、青い設計図を何枚か広げる
    const mat = canvasTex(512, (g) => { g.fillStyle = '#1e6e5a'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(220,250,230,.55)'; for (let i = 0; i <= 512; i += 32) { g.lineWidth = i % 128 ? 1.5 : 3.5; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } });
    const blue = canvasTex(512, (g) => { g.fillStyle = '#24508e'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(200,225,255,.45)'; g.lineWidth = 2; for (let i = 0; i <= 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } g.lineWidth = 5; g.strokeStyle = '#eaf4ff'; for (const q of [120, 90, 20]) { g.beginPath(); g.arc(170, 180, q, 0, 7); g.stroke(); } g.strokeRect(300, 90, 160, 320); g.strokeRect(60, 340, 190, 110); g.fillStyle = '#eaf4ff'; g.font = 'bold 36px serif'; g.fillText('箱の図', 70, 60); g.fillText('からくり', 300, 470); });
    for (const [tx, x, z, w, d, a] of [[mat, -7, 22, 13, 11, 0.12], [mat, 28, 12, 15, 17, -0.2], [blue, 3, 39, 10, 9, 0.35], [blue, 26, 27, 9, 11, -0.3], [blue, -9, 8, 9, 9, -0.4], [mat, 20, 47, 16, 9, 0.1], [blue, 17, 9, 8, 8, 0.5]]) {
      flat(w, d, x, GROUND + 0.02 + r() * 0.02, z, a, lamplit(phys({ map: tx, roughness: 0.7 })));
    }

    // ---- 箱を支える台 ----
    chest(P, Mt, 0.5, 11.5, 0.4, 7.6, 12.45, '#3a1c10', ['#9a4a24', '#b8743a', '#7a3020', '#c89050'], 4);
    chest(P, Mt, -5.5, 6, -5.2, -0.4, 13.0, '#3a1c10', ['#8a4422', '#a86a38'], 4);       // かんなと鋸の置き台
    chest(P, Mt, 0.5, 11.5, 13.4, 19.6, 9.45, '#123a34', '#2e8a6c', 3);
    books(P, 14, GROUND, 24, [[13, 2, 7.2, '#2a4f9a'], [12.4, 1.6, 7, '#b8342a'], [13.2, 1.8, 7.4, '#e0a020'], [12, 2.05, 6.8, '#2a7a5a']], r);
    books(P, 17.5, GROUND, 27.2, [[6.6, 2.6, 1.4, '#7a2a50'], [6.2, 2.4, 1.3, '#2a4f9a'], [6.6, 2.45, 1.4, '#b8342a']], r);
    books(P, 15, GROUND, 36.5, [[12, 1.3, 6.6, '#7a2a24'], [11.4, 1.2, 6.4, '#1f4a78'], [11.8, 1.1, 6.2, '#2a6a4a'], [11.2, 0.8, 6.4, '#8a5a20']], r);
    // 坂を支える角材と定規
    for (const [x, z, h] of [[9.4, 9.2, 12.6], [10.6, 11.8, 11], [15.4, 29.2, 6.5], [16.6, 31.8, 5]]) { rod(P, null, [x, GROUND, z], [x, h, z], 0.3, '#d8a868', 0.3, 8); Mt.add(CY(0.45, 0.45, 0.3, 12), '#d8a040', x, h - 0.4, z); }

    // ---- 1: かんなの作業台（はじまり） ----
    plane(P, Mt, Sh, 2.2, 13.05, -2.6, -0.35);
    saw(P, Mt, Pt, M.clone().compose(V3(9.4, 12.6, -2.2), Q.clone().setFromEuler(E.set(-0.22, -0.12, 0.12)), V3(0.95, 0.95, 0.95)));
    pencil(P, Mt, -3.4, 13.4, -1.2, 5, 0.9, '#c8362a'); pencil(P, Mt, -4.4, 13.4, -3.6, 4.4, 0.4, '#2a62b0');
    // のみ立て
    P.add(rbox(1.6, 2, 5.4, 0.2), '#7a4018', -4.2, 13.9, 3.2);
    chest(P, Mt, -5.4, -0.6, 0, 7, 12.8, '#3a1c10', ['#8a4422', '#a86a38', '#6a2c1c'], 4);
    for (let i = 0; i < 4; i++) { const z = 1.2 + i * 1.35; rod(Mt, null, [-4.2, 14.7, z], [-4.2, 16, z], 0.14, '#c6d0e0', 0.14, 6); Mt.add(B(0.14, 0.7, 0.5 + i * 0.12), '#d4dcea', -4.2, 16.2, z); P.add(CY(0.34, 0.24, 1.6, 10), ['#c87830', '#9a4a20', '#e0a050', '#8a3818'][i], -2.4, 13.5, z, { rz: Math.PI / 2 }); rod(Mt, null, [-1.6, 13.5, z], [-0.7, 13.5, z], 0.13, '#c6d0e0'); }
    // 手前の定規
    P.add(B(14, 0.3, 1.5), '#e8c078', 5, GROUND + 0.2, 10.6, { ry: 0.05 }); for (let i = 0; i < 56; i++) P.add(B(0.07, 0.04, i % 4 ? 0.35 : 0.7), '#3a2008', -1.8 + i * 0.245, GROUND + 0.37, 11.2 - i * 0.012 - (i % 4 ? 0 : 0.17));

    // ---- 2: 引き出しの谷（ねじと金具） ----
    for (const [y, out, z0, z1] of [[9.0, 3.4, 13.6, 19.4], [5.6, 5.0, 14.2, 18.8]]) {
      // 引き出された引き出し。中はねじ
      P.add(B(out, 0.3, z1 - z0), '#a86830', 0.5 - out / 2, y - 1.4, (z0 + z1) / 2);
      for (const z of [z0, z1]) P.add(rbox(out, 1.5, 0.35, 0.08), '#c88848', 0.5 - out / 2, y - 0.6, z);
      P.add(rbox(0.45, 1.8, z1 - z0 + 0.5, 0.1), '#d89c58', 0.5 - out, y - 0.55, (z0 + z1) / 2); Mt.add(SP(0.35), '#ffc85a', 0.5 - out - 0.45, y - 0.5, (z0 + z1) / 2);
      for (let i = 0; i < 26; i++) screw(Sc, -out + 0.9 + r() * (out - 1), y - 1.05 + r() * 0.3, z0 + 0.6 + r() * (z1 - z0 - 1.2), 0.35 + r() * 0.15, Math.PI / 2, r() * 6.3);
    }
    screw(Sc, -2.6, 9.2, 13.8, 1.25, -0.12, 0); screw(Sc, -4.6, GROUND, 24.6, 2.1, 0.08, 0.4);
    // 蝶番と鍵
    for (const [x, y, z, s] of [[14.8, GROUND + 0.2, 14, 1.3], [15.5, GROUND + 0.2, 19.5, 1]]) { for (const q of [-1, 1]) { Mt.add(B(1.7 * s, 0.22, 3 * s), '#e0a848', x + q * 0.95 * s, y, z); for (const w of [-0.9, 0, 0.9]) Mt.add(CY(0.22 * s, 0.22 * s, 0.14, 12), '#6a4410', x + q * 1.1 * s, y + 0.16, z + w * s); } Mt.add(CY(0.34 * s, 0.34 * s, 3.2 * s, 16), '#f0c060', x, y + 0.2, z, { rx: Math.PI / 2 }); }
    Mt.add(TO(1.3, 0.3), '#f0b848', 14.2, GROUND + 0.35, 9.6, { rx: Math.PI / 2 }); Mt.add(B(4.2, 0.4, 0.5), '#f0b848', 17.4, GROUND + 0.3, 9.6); for (const x of [18.4, 19.2]) Mt.add(B(0.4, 0.4, 0.9), '#f0b848', x, GROUND + 0.3, 10.2);
    for (let i = 0; i < 46; i++) { const x = 12.6 + r() * 6, z = 12 + r() * 9; if (i % 3) screw(Sc, x, GROUND + 0.28, z, 0.42, Math.PI / 2, r() * 6.3); else Mt.add(TO(0.42, 0.14, Math.PI * 2, 16), '#c8ced8', x, GROUND + 0.16, z, { rx: Math.PI / 2 }); }

    // ---- 3: 絵の具と筆 ----
    chest(P, Mt, 1, 6.4, 21, 27, 6.4, '#1c2e62', '#3a68c0', 3);
    pot(Pt, Mt, 2.6, 6.4, 22.4, 1.25, 2.4, '#1d52c0'); pot(Pt, Mt, 4.9, 6.4, 24.6, 1.05, 1.8, '#e0401e'); pot(Pt, Mt, 2.4, 6.4, 25.8, 0.95, 1.5, '#f0b818');
    pot(Pt, Mt, 4.9, 6.4, 21.7, 0.9, 2.1, '#e8e4d8');
    for (const [dx, dz, c, l, rx, rz] of [[0, 0, '#c8362a', 2.6, -0.2, 0.2], [0.3, -0.2, '#1d52c0', 3.2, -0.05, -0.15], [-0.3, 0.2, '#f0b818', 2.2, 0.25, 0.1], [0.1, 0.3, '#168a72', 2.8, 0.1, -0.35]]) brush(Pt, Mt, 4.9 + dx, 6.8, 21.7 + dz, l, c, rx, rz);
    // 手前の絵の具チューブと筆
    for (const [x, z, a, c] of [[23.4, 21.4, 0.3, '#e0401e'], [24.4, 23.6, -0.2, '#1d52c0'], [23.2, 26, 0.5, '#f0b818']]) { Mt.add(CY(0.8, 0.8, 3.4, 20), '#d0d6e2', x, GROUND + 0.6, z, { rx: Math.PI / 2, rz: a, s: [1, 1, 0.65] }); Pt.add(CY(0.84, 0.84, 1.5, 20), c, x, GROUND + 0.6, z, { rx: Math.PI / 2, rz: a, s: [1, 1, 0.68] }); Pt.add(CY(0.34, 0.34, 0.6, 12), c, x - Math.sin(a) * 2, GROUND + 0.6, z + Math.cos(a) * 2, { rx: Math.PI / 2, rz: a }); Pt.add(SP(0.9), c, x - Math.sin(a) * 3, GROUND, z + Math.cos(a) * 3, { s: [1.2, 0.18, 1] }); }
    for (const [x, z, a, c] of [[25.5, 18, 1.1, '#168a72'], [22.5, 30.5, -0.7, '#c8362a']]) { brush(Pt, Mt, x, GROUND + 0.45, z, 5, c, Math.PI / 2 * Math.cos(a), Math.PI / 2 * Math.sin(a)); }
    // パレット
    const pal = new THREE.Shape(); pal.absellipse(0, 0, 3.4, 2.5, 0, 7, false); const ph = new THREE.Path(); ph.absellipse(1.8, -0.6, 0.55, 0.45, 0, 7, true); pal.holes.push(ph); P.add(extr(pal, 0.25, 0.08), '#d8a060', 24.5, GROUND + 0.4, 33, { rx: -Math.PI / 2, rz: 0.4 });
    ['#e0401e', '#f0b818', '#1d52c0', '#168a72', '#f4f0e8', '#7a2a80'].forEach((c, i) => Pt.add(SP(0.55), c, 24.5 + Math.cos(i * 0.8 + 1.4) * 2.2, GROUND + 0.75, 33 + Math.sin(i * 0.8 + 1.4) * 1.6, { s: [1, 0.3, 0.85] }));

    // ---- 4: 作りかけのバイオリンと木馬（見せ場） ----
    const vroot = M.clone().compose(V3(8.6, 0.5, 30.8), Q.clone().setFromEuler(E.set(-0.1, 0.62, 0.06)), V3(1.08, 1.08, 1.08));
    violin(P, Mt, Gl, vroot);
    P.add(rbox(6, 0.6, 3.4, 0.2), '#5a2c14', 8.2, GROUND + 0.3, 30.6, { ry: 0.62 }); P.add(B(3.6, 1.1, 1.4), '#7a4020', 8.2, GROUND + 0.9, 30.6, { ry: 0.62 });
    // 弓
    rod(P, null, [11.2, GROUND + 0.4, 28], [13.6, 9, 29.2], 0.16, '#6a2810'); rod(Gl, null, [11.7, GROUND + 0.4, 28.3], [13.9, 8.6, 29.4], 0.05, '#f4ecd8', 0.05, 6);
    const horse = rockingHorse(mats); horse.scale.setScalar(0.95); horse.rotation.y = -0.5; put(horse, 24.3, 3.7, 27.6);
    anim.push((t) => { horse.rotation.z = Math.sin(t * 1.8) * 0.14; });

    books(P, 24.3, GROUND, 27.6, [[7, 1.2, 4, '#7a2a50'], [6.6, 1.1, 3.8, '#2a4f9a'], [6.8, 1.2, 3.9, '#2a7a5a'], [6.2, 1.1, 3.6, '#b8342a']], r);

    // ---- 5: 本と設計図、ランプの下の完成品（ゴール） ----
    books(P, 24.2, GROUND, 38.4, [[5, 1.4, 4, '#2a4f9a'], [4.6, 1.2, 3.8, '#b8342a'], [4.8, 1.3, 3.8, '#2a7a5a'], [4.4, 1.1, 3.6, '#e0a020']], r);
    // 完成した手回しオルゴール
    const by = 4.0;
    P.add(rbox(3.2, 1.3, 2.6, 0.2), '#9a3a18', 24.2, by + 0.65, 38.4); Mt.add(TO(1, 0.09), '#f0c060', 24.2, by + 1.34, 38.4, { rx: Math.PI / 2 }); for (const x of [-1.62, 1.62]) for (const z of [-1.32, 1.32]) Mt.add(SP(0.25), '#f0c060', 24.2 + x * 0.95, by + 0.2, 38.4 + z * 0.95);
    const fig = new THREE.Group(), fp = new Pile(), fm = new Pile();
    fp.add(CY(0.95, 0.95, 0.16), '#f0d098', 0, 0.08, 0); fm.add(CY(0.07, 0.07, 2, 8), '#f0c060', 0, 1.1, 0); fp.add(CY(0.05, 1.2, 0.7, 12), '#c8362a', 0, 2.35, 0); fm.add(SP(0.16), '#f0c060', 0, 2.8, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; fm.add(CY(0.035, 0.035, 1.9, 6), '#f0c060', Math.cos(a) * 0.68, 1.1, Math.sin(a) * 0.68); fp.add(rbox(0.55, 0.24, 0.2, 0.05), '#f4ecd8', Math.cos(a) * 0.68, 0.75, Math.sin(a) * 0.68, { ry: -a + Math.PI / 2 }); fp.add(rbox(0.18, 0.36, 0.18, 0.05), '#f4ecd8', Math.cos(a) * 0.68 + Math.sin(a) * -0.26, 0.98, Math.sin(a) * 0.68 + Math.cos(a) * 0.26); }
    fig.add(fp.mesh(mats.paint), fm.mesh(mats.metal)); put(fig, 24.2, by + 1.3, 38.4); fig.scale.setScalar(1.3);
    const rim = new THREE.InstancedMesh(SP(0.11, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), 14), rm = new THREE.Matrix4(), rc = new THREE.Color();
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; rim.setMatrixAt(i, rm.makeTranslation(Math.cos(a) * 1.2, 2, Math.sin(a) * 1.2)); rim.setColorAt(i, rc.set('#ffd070')); }
    fig.add(rim);
    anim.push((t) => { fig.rotation.y = t * 0.9 + state.lit * 5; for (let i = 0; i < 14; i++) rim.setColorAt(i, rc.set('#ffc860').multiplyScalar(state.lit > 0 ? 1.2 + 2 * Math.max(0, Math.sin(t * 9 - i * 1.3)) : 0.5)); rim.instanceColor.needsUpdate = true; });
    group.add(lamp(k, mats, [-7.5, GROUND, -4], [-8.5, 18, -3], [-3.2, 17.6, -0.8], [1, 14, 1], '#d8402a'));
    // 本の山
    books(P, 26, GROUND, 45, [[6, 1.6, 4.5, '#7a2a50'], [5.4, 1.4, 4.2, '#2a6a8a']], r); // 人形の家の丸い台
    P.add(CY(3, 3.2, 1, 48), '#7a2c1c', 7.2, GROUND + 0.5, 39.6); Mt.add(TO(3.05, 0.13, Math.PI * 2, 64), '#f0bc50', 7.2, -0.05, 39.6, { rx: Math.PI / 2 });
    // 手前の金づち
    rod(P, null, [23, GROUND + 0.55, 44], [31, GROUND + 0.55, 40], 0.45, '#c88848', 0.62, 14); Mt.add(rbox(1.7, 1.7, 4.2, 0.3), '#9aa6bc', 31.6, GROUND + 0.9, 39.7, { ry: 1.1 });

    // ---- 糸巻きと積み木と鉛筆（あいだの埋め草） ----
    for (const [x, z, s, c] of [[-3, 10.4, 1.2, '#c8362a'], [1.4, 11.2, 0.9, '#1d52c0'], [20, 16.5, 1.3, '#f0b818'], [21.5, 14, 1, '#168a72'], [-7, 30, 1.4, '#7a2a80'], [23.5, 9, 1.5, '#c8362a'], [20, 45, 1.2, '#1d52c0']]) { for (const y of [0.15, 2.45]) P.add(CY(1.15, 1.15, 0.3, 24), '#e8c890', x, GROUND + y * s, z, { s }); Pt.add(CY(0.85, 0.85, 2, 24), c, x, GROUND + 1.3 * s, z, { s }); for (let i = 0; i < 6; i++) Pt.add(TO(0.87, 0.05, Math.PI * 2, 24), c, x, GROUND + (0.55 + i * 0.3) * s, z, { rx: Math.PI / 2, s }); }
    for (const [x, y, z, s, c, a] of [[20.6, 0, 5, 2.4, '#e0401e', 0.3], [23, 0, 6.6, 1.8, '#f0b818', -0.4], [21.2, 2.4, 5.2, 1.6, '#1d52c0', 0.7], [-6, 0, 39, 2.2, '#168a72', 0.5], [-8.5, 0, 16, 2, '#e8c890', 0.2], [14.5, 0, 46, 1.7, '#e0401e', -0.3]]) Pt.add(rbox(s, s, s, 0.15), c, x, GROUND + y + s / 2, z, { ry: a });
    pencil(P, Mt, 16.5, GROUND + 0.4, 4, 9, 0.7, '#e8a818'); pencil(P, Mt, -6, GROUND + 0.4, 46, 8, -0.5, '#c8362a'); pencil(P, Mt, 28, GROUND + 0.4, 3.5, 8, -1.1, '#2a7a5a');
    // かんなくず。台の上と天板に散らす
    const shaving = curl(2.2, 0.7, 0.8, 0.25);
    for (let i = 0; i < 150; i++) { const x = -11 + r() * 42, z = -4 + r() * 52, s = 0.5 + r() * r() * 1.1; Sh.add(shaving, ['#ffdca8', '#f0c080', '#ffe8c0'][i % 3], x, GROUND + 0.02, z, { ry: r() * 6.3, rx: (r() - 0.5) * 0.6, s }); }
    for (let i = 0; i < 24; i++) { const q = i < 14 ? [-5 + r() * 10, 13.02, -4.6 + r() * 3.8] : [-5 + r() * 4, 12.82, 0.4 + r() * 6]; Sh.add(shaving, ['#ffdca8', '#f0c080', '#ffe8c0'][i % 3], ...q, { ry: r() * 6.3, s: 0.35 + r() * 0.4 }); }

    // 坂の横。本の山に載せた予備の大歯車
    books(P, 15.5, GROUND, 1.5, [[6, 1.8, 5, '#2a4f9a'], [5.4, 1.6, 4.6, '#b8342a'], [5, 1.6, 4.2, '#2a7a5a']], r);
    for (const [x, y, z, rr, col] of [[15, 4.3, 1.2, 2.6, '#f0b840'], [17.6, 4.7, 4, 1.3, '#d8d0c0']]) { Mt.add(gear(rr, Math.round(rr * 10), 0.5), col, x, y, z, { rx: -Math.PI / 2, rz: x }); Mt.add(CY(rr * 0.2, rr * 0.2, 1, 16), '#fff0c0', x, y + 0.2, z); }
    for (const [x, z, rr, col] of [[19, -2, 2, '#e8804a'], [13.6, 8.6, 1.7, '#d8d0c0'], [21.5, 3, 1.4, '#e8b048']]) { Mt.add(gear(rr, Math.round(rr * 10)), col, x, GROUND + 0.45, z, { rx: -Math.PI / 2, rz: x }); Mt.add(CY(rr * 0.18, rr * 0.18, 0.8, 16), '#fff0c0', x, GROUND + 0.6, z); }
    group.add(P.mesh(still.wood), Mt.mesh(still.metal), Pt.mesh(still.paint), Sh.mesh(still.shaving), Gl.mesh(mats.glow, false), Sc.mesh(still.metal, false));

    lights(k, mats, dot);
    mug(k, mats, dot, -2.6, 12.8, 1.2, '#c8362a');
    train(k, mats, dot, 27.5, 14, 4, 3.2, '#c8362a'); train(k, mats, dot, 7.2, 39.6, 2.45, -2, '#2a8a5a', 0, 0.6, state);
    dollHouse(k, mats, dot, 7.2, 0, 39.6, 0.6, state);
    compassFloor(k, state);
    grandClock(k, mats, 15.8, 16.8, 0.82);
    pendant(k, mats, dot, 4.8, 10, 24.5, '#2e8a70', 0);
    pendant(k, mats, dot, -1.6, 14.2, 14.2, '#d8402a', 2.1);

    // ---- 削りたてのかんなくずが、箱の外へひらひら落ちる ----
    const flakes = new THREE.InstancedMesh(curl(1.6, 0.34, 0.45, 0.15), new THREE.MeshStandardMaterial({ color: '#f0c890', emissive: lin('#5a3410'), roughness: 0.7, side: THREE.DoubleSide }), 64), fm4 = new THREE.Matrix4(), fq = new THREE.Quaternion(), fe = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), fv = new THREE.Vector3();
    const where = [[-4, 9], [13.5, 11], [-3, 21], [23.5, 24], [5, 31], [24, 36], [8, 40], [14, 1]], fall = Array.from({ length: 64 }, (_, i) => [where[i % 8][0] + (r() - 0.5) * 5, where[i % 8][1] + (r() - 0.5) * 5, r(), 0.6 + r()]);
    flakes.frustumCulled = false; group.add(flakes);
    anim.push((t) => { for (let i = 0; i < 64; i++) { const [x, z, p, v] = fall[i], u = (p + t * 0.055 * v) % 1, h = boxBottom(z) + 7; fv.set(x + Math.sin(t * v + i) * 0.7, h - u * (h - GROUND), z + Math.cos(t * v * 0.8 + i) * 0.5); flakes.setMatrixAt(i, fm4.compose(fv, fq.setFromEuler(fe.set(t * v * 1.7 + i, t * v + i * 2, i)), one)); } flakes.instanceMatrix.needsUpdate = true; });

    // ---- 回るこま ----
    const tops = [[-3, 12.8, 5.6, 0.7, '#c8362a', '#f0b818'], [13.6, GROUND, 16.6, 1.2, '#1d52c0', '#e0401e'], [13.8, GROUND, 33, 1, '#f0b818', '#168a72'], [5.4, 6.4, 23, 0.6, '#168a72', '#f4f0e8'], [23.6, GROUND, 33.5, 1.3, '#c8362a', '#f4f0e8'], [13.5, GROUND, 6, 1.5, '#7a2a80', '#f0b818']];
    for (const [x, y, z, s, a, b] of tops) { const o = new THREE.Group(), m = spinningTop(mats, a, b); o.add(m); o.scale.setScalar(s); put(o, x, y, z); anim.push((t) => { m.rotation.y = t * 9; o.rotation.set(Math.sin(t * 2.3 + x) * 0.09, 0, Math.cos(t * 2.3 + x) * 0.09); }); }

    // ---- 窓。外は雪の夜 ----
    group.add(windowWall(k, mats, 7, 17.5, -11, 20, 11, 0, skyTex('morning')));
    group.add(windowWall(k, mats, -13, 13, 10, 11, 11, Math.PI / 2, skyTex('noon'), 2));
    group.add(windowWall(k, mats, -13, 10, 25.5, 11, 11, Math.PI / 2, skyTex('dusk'), 2));
    group.add(windowWall(k, mats, -13, 9, 40.5, 11, 10, Math.PI / 2, skyTex('night'), 2));

    // ---- 窓の下の道具掛け ----
    const wallAt = (rot, x, z) => M.clone().compose(V3(x, 0, z), Q.clone().setFromEuler(E.set(0, rot, 0)), V3(1, 1, 1));
    for (const [rot, x0, z0, len] of [[0, -8, -10.3, 38], [Math.PI / 2, -12.3, 46, 50]]) {
      const W = new Pile(), Wm = new Pile(), root = wallAt(rot, x0, z0), at = (pile, geo, col, x, y, z = 0, rz = 0) => { if (rz) geo.rotateZ(rz); geo.translate(x, y, z); pile.add(geo, col, 0, 0, 0, { m: root }); };
      const sh = rot ? 1.6 : 8.5;
      for (const y of [sh, sh - 4.6]) at(W, rbox(len, 0.4, 1.8, 0.1), '#b8743a', len / 2, y, 0.6);
      for (let x = 1.2, n = 0; x < len - 1; x += 2.1, n++) {
        const y = sh + 0.2, c = ['#c8362a', '#2a62b0', '#e8a818', '#2a8a5a', '#7a2a80'][n % 5];
        if (n % 3 === 0) { at(W, CY(0.65, 0.65, 1.5, 16), c, x, y + 0.75, 0.7); at(Wm, CY(0.7, 0.7, 0.3, 16), '#d8b050', x, y + 1.65, 0.7); at(W, B(0.8, 0.55, 0.1), '#f4ead0', x, y + 0.75, 1.36); }
        else if (n % 3 === 1) for (let i = 0; i < 3; i++) at(W, rbox(0.42, 2.2 - i * 0.2, 1.3, 0.05), ['#b8342a', '#2a4f9a', '#d8a020'][(i + n) % 3], x - 0.5 + i * 0.46, y + 1.1 - i * 0.1, 0.6);
        else { at(Wm, TO(0.75, 0.28, Math.PI * 2, 16), '#c8a070', x, y + 1, 0.6); at(W, CY(0.4, 0.4, 0.7, 12), c, x, y + 0.35, 1); }
        // 下の段から吊るした道具
        const ty = sh - 4.8;
        at(Wm, CY(0.12, 0.12, 0.8, 8), '#e0ac48', x, sh - 0.6, 1.2);
        if (n % 4 === 0) { at(W, CY(0.25, 0.3, 2.8, 10), '#d89452', x, ty + 3, 1.2); at(Wm, rbox(1.9, 0.8, 0.8, 0.15), '#aab4c8', x, ty + 4.3, 1.2); }
        else if (n % 4 === 1) for (const d of [-1, 1]) { at(Wm, B(0.3, 1.5, 0.3), '#aab4c8', x + d * 0.2, ty + 3.9, 1.2, d * 0.22); at(W, B(0.34, 2, 0.34), c, x + d * 0.5, ty + 2.3, 1.2, d * 0.14); }
        else if (n % 4 === 2) { at(W, B(0.55, 3.2, 0.3), '#8a3c1c', x, ty + 2.7, 1.2); at(Wm, B(2.2, 0.4, 0.2), '#e8c060', x + 0.8, ty + 1.2, 1.2); }
        else { at(Wm, TO(0.9, 0.12, Math.PI * 2, 20), '#d8dce8', x, ty + 3, 1.2); at(W, CY(0.2, 0.2, 1.6, 8), '#c8362a', x, ty + 1.4, 1.2); }
      }
      group.add(W.mesh(still.wood, false), Wm.mesh(still.metal, false));
    }

    // ---- 光だまりと月明かり ----
    const moon = moonTex();
    const pool = (x, y, z, w, d, color, a = 0, tx = dot) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d), additive({ map: tx, color, polygonOffset: true, polygonOffsetFactor: -3 }))); o.rotation.set(-Math.PI / 2, 0, a); put(o, x, y, z); };
    for (const [x, z, a] of [[-6, 19, 0.6], [25, 15, 0.7], [0, 40, 0.6], [27, 26, 0.65], [16, 5, 0.6], [-6, 4, 0.8], [18, 46, 0.6]]) pool(x, GROUND + 0.08, z, 10, 13, '#2c55c8', a, moon);
    for (const [x, z, w, c] of [[13, 17, 13, '#1c3c68'], [21, 37, 16, '#7a4210'], [12, 30, 12, '#5a1c28'], [0, -3, 14, '#7a4a18'], [23, 24, 11, '#6a2410']]) pool(x, GROUND + 0.1, z, w, w, c);
    pool(2.6, 14.015, 2.4, 7, 7, '#2a1804'); pool(17.5, 5.015, 37.5, 8, 7, '#4a2a08'); pool(3, 11.015, 16.5, 8, 8, '#06183a');
    pool(2.4, 13.07, -2.6, 11, 7, '#3a2008');
    pool(19, 5.03, 35.5, 5, 6, '#14307a', -0.4, moon);
    // 床に落ちる窓の形の日差し。朝は金、昼は白、夕は長い橙
    for (const [x, y, z, w, d, c, a] of [[3, 14.02, 4.6, 5, 7.5, '#5a4418', 0.7], [8.6, 14.025, 2.6, 4, 6, '#4a3410', 0.7], [5.5, 11.02, 16.6, 8, 5, '#243a54', 0.1], [11.5, 8.02, 23.4, 7, 13, '#48180a', 1.15], [17, 8.025, 24.5, 5, 12, '#381206', 1.15], [-4, GROUND + 0.14, 2, 9, 13, '#6a4a18', 0.7], [17.5, GROUND + 0.14, 10, 9, 12, '#3a4858', 0.2], [27, GROUND + 0.14, 21, 9, 20, '#80300c', 1.1]]) pool(x, y, z, w, d, c, a, moon);
    // 手前と隅は色の付いた照り返し
    for (const [x, z, c] of [[17, 24, '#3a1450'], [30, 8, '#10346a'], [30, 34, '#3a1450'], [-4, 46, '#0c4a50'], [24, 50, '#10346a'], [15, 14, '#5a2a08']]) pool(x, GROUND + 0.12, z, 16, 16, c);
    // 朝の窓から斜めに差す光の筋
    const beamTx = canvasTex(128, (g) => { const q = g.createLinearGradient(0, 0, 128, 0); [0, 0.25, 0.5, 0.75, 1].forEach((v, i) => q.addColorStop(v, `rgba(255,255,255,${[0, 0.9, 0.35, 0.8, 0][i]})`)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const f = g.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, '#fff'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, 128, 128); });
    for (const [x, w, a] of [[-1, 2.6, 0.17], [3.4, 1.6, 0.11], [8, 3, 0.13]]) {
      const from = V3(x + 2, 22, -10), to = V3(x - 1.5, 13, 3), d = from.clone().sub(to), o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d.length()), additive({ map: beamTx, color: '#ffd890', opacity: a * 2.4, side: THREE.DoubleSide })));
      o.userData.modern = true; o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); o.position.copy(to).addScaledVector(d, 0.5); group.add(o);
    }
    notes(k, mats, still.wood);

    // ---- ランプの光に舞うおがくず ----
    const n = 260, pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [-6 + r() * 30, r(), -4 + r() * 48, 0.2 + r()]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const motes = fx(new THREE.Points(g, new THREE.PointsMaterial({ map: dot, color: '#ffc878', size: 0.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); motes.frustumCulled = false; group.add(motes);
    anim.push((t) => { for (let i = 0; i < n; i++) { const [x, y, z, v] = seed[i], h = boxBottom(z) + 1.4; pos[i * 3] = x + Math.sin(t * 0.4 * v + i) * 0.8; pos[i * 3 + 1] = h - 1 + ((y * 6 + t * 0.25 * v) % 6); pos[i * 3 + 2] = z + Math.cos(t * 0.3 * v + i) * 0.8; } g.attributes.position.needsUpdate = true; });
  },
  goal(G, { anim }) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, q = Math.min(G.w, G.d) / 2;
    const face = canvasTex(512, (g) => {
      g.translate(256, 256); g.fillStyle = '#5a1420'; g.beginPath(); g.arc(0, 0, 250, 0, 7); g.fill();
      for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); g.fillStyle = i % 2 ? '#c8902c' : '#ffdc80'; g.beginPath(); g.moveTo(0, -(i % 2 ? 150 : 222)); g.lineTo(26, -30); g.lineTo(-26, -30); g.fill(); g.restore(); }
      g.strokeStyle = '#ffd468'; for (const [a, w] of [[244, 12], [176, 4], [62, 8]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, a, 0, 7); g.stroke(); }
      g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.fillStyle = '#8a1c28'; g.font = 'bold 72px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('完', 0, 4);
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(q * 0.96, 48), phys({ map: face, emissive: lin('#fff'), emissiveMap: face, emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -4 }));
    disc.rotation.set(-Math.PI / 2, 0, Math.PI / 4); disc.position.set(cx, G.h + 0.015, cz); o.add(disc);
    const flag = canvasTex(64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = (i + (i >> 2)) % 2 ? '#e23b2e' : '#fff4d8'; g.fillRect((i % 4) * 16, (i >> 2) * 16, 16, 16); } });
    disc.userData.plain = new THREE.MeshBasicMaterial({ map: flag, polygonOffset: true, polygonOffsetFactor: -4 });
    const n = 16, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), n), m = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; beads.setMatrixAt(i, m.makeTranslation(cx + Math.cos(a) * q * 1.04, G.h + 0.08, cz + Math.sin(a) * q * 1.04)); beads.setColorAt(i, c.set('#ffd070')); }
    beads.userData.modern = true; o.add(beads);
    anim.push((t) => { for (let i = 0; i < n; i++) beads.setColorAt(i, c.set('#ffc860').multiplyScalar(0.7 + 2.2 * Math.max(0, Math.sin(t * 4 - i * 0.8)))); beads.instanceColor.needsUpdate = true; });
    const halo = fx(new THREE.Mesh(new THREE.PlaneGeometry(q * 4, q * 4), additive({ map: radial(), color: '#6a4410', polygonOffset: true, polygonOffsetFactor: -5 }))); halo.rotation.x = -Math.PI / 2; halo.position.set(cx, G.h + 0.03, cz); halo.userData.modern = true; o.add(halo);
    return o;
  },
  mood(t, w, { sun, fill, rim, haze, bloom }) {
    const z = w?.ball?.z ?? 2;
    let i = 0; while (i < HOURS.length - 2 && z > HOURS[i + 1].z) i++;
    const a = HOURS[i], b = HOURS[i + 1], u = Math.min(1, Math.max(0, (z - a.z) / (b.z - a.z))), mix = (key, o) => o.set(a[key]).lerp(C.set(b[key]), u), num = (key) => a[key] + (b[key] - a[key]) * u;
    mix('sun', sun.color); sun.intensity = num('si'); mix('rim', rim.color); rim.intensity = 2.4; mix('fill', fill.color); fill.groundColor.set('#5a2a40'); fill.intensity = num('fi');
    mix('haze', haze.color); haze.near = 12; haze.far = 52; bloom.strength = 0.5;
  },
};
