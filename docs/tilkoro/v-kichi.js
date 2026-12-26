// 赤い星の温室の絵。砂嵐の夕方 → 2 つの月の夜 → 青い夜明け → 花の咲く温室
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -2;
const C = (h) => new THREE.Color(h);
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.05, ...o });
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

// 形に色を焼き込む
function paint(g, color, k = 1) {
  g = g.index ? g.toNonIndexed() : g;
  const c = C(color).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const place = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
// 小さい球と細い輪は分割を減らす
const sph = (r, n = 14) => { const k = r <= 0.11 ? Math.min(n, 6) : n; return new THREE.SphereGeometry(r, k, Math.ceil(k * 0.7)); };
// 角の丸い箱。面の向きもなめらかにする
function slab(w, h, d, r = Math.min(w, h, d) * 0.24, n = r < 0.1 ? 3 : 6) {
  const g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, nr = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // 分割をかどに寄せる
    for (let k = 0; k < 3; k++) { const a = half[k], t = Math.abs(v.getComponent(k)) / a, inner = a - r, q = t > 0.5 ? inner + r * (t - 0.5) * 2 : inner * t * 2; v.setComponent(k, Math.sign(v.getComponent(k)) * q); c.setComponent(k, Math.max(-inner, Math.min(inner, v.getComponent(k)))); }
    v.sub(c).normalize(); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); nr.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const torus = (r, t, n = 32, arc = TAU) => new THREE.TorusGeometry(r, t, t < 0.06 ? 3 : 6, n, arc);

// 物体の座標から模様を作るシェーダの共通部分
const NOISE = `float H3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float N3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(H3(i),H3(i+vec3(1,0,0)),f.x),mix(H3(i+vec3(0,1,0)),H3(i+vec3(1,1,0)),f.x),f.y),mix(mix(H3(i+vec3(0,0,1)),H3(i+vec3(1,0,1)),f.x),mix(H3(i+vec3(0,1,1)),H3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float F3(vec3 p){return N3(p)*.55+N3(p*2.7)*.3+N3(p*6.9)*.15;}
vec3 bumpN(vec3 vp,vec3 n,float h,float face){vec3 sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*face;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}`;
// pars はフラグメントの関数、color は色と rh(高さ)と ro(粗さの足し分)を決める本体
function surface(m, key, color, pars = '', glow = '') {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;varying vec3 vON;\n${NOISE}\n${pars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat rh=0.,ro=0.;{${color}}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+ro,.04,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(-vViewPosition,normal,rh,faceDirection);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{${glow}}`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// 風で削れた地層の岩。赤さびと黄土のしま、縦の割れ目、上の面には砂。頂点の色は場面ごとの色味
const stone = (m) => surface(m, 'kichi-stone', `
  float wob=F3(vO*.45)*1.3+F3(vO*1.7)*.25, y=vO.y*1.9+wob*1.6;
  float id=floor(y), f=fract(y), a=H3(vec3(id,1.,2.)), b=H3(vec3(id+1.,1.,2.));
  vec3 c0=a<.25?vec3(.2,.085,.058):a<.5?vec3(.37,.19,.095):a<.72?vec3(.28,.125,.072):a<.88?vec3(.47,.33,.19):vec3(.135,.082,.085);
  vec3 c1=b<.25?vec3(.2,.085,.058):b<.5?vec3(.37,.19,.095):b<.72?vec3(.28,.125,.072):b<.88?vec3(.47,.33,.19):vec3(.135,.082,.085);
  vec3 col=mix(c0,c1,smoothstep(.86,1.,f));
  float thin=N3(vec3(vO.x*.6,y*5.,vO.z*.6));
  col*=.8+.4*thin;
  float seam=smoothstep(.08,0.,f)*(.5+.5*F3(vO*2.));
  float cr=abs(F3(vec3(vO.x*1.6,vO.y*.35,vO.z*1.6))-.5), crack=smoothstep(.028,.004,cr)*smoothstep(.3,.6,F3(vO*.7+5.));
  float grain=F3(vO*9.);
  col*=(.82+.36*grain)*(1.-.45*seam)*(1.-.6*crack);
  vec3 wn=normalize(vON);
  float sandy=smoothstep(.55,.85,wn.y+(F3(vO*3.)-.5)*.5);
  float low=smoothstep(-1.,.3,vO.y)*(1.);
  sandy=max(sandy,(1.-smoothstep(-1.7,-.9,vO.y+F3(vO*1.3)*.9))*.85);
  col=mix(col,vec3(.43,.25,.135)*(.8+.4*grain)*(.82+.36*F3(vO*1.9)),sandy);
  float top=smoothstep(.7,.95,wn.y); col*=1.-.22*top*smoothstep(.02,.003,abs(F3(vec3(vO.x*1.1,0.,vO.z*1.1)+3.)-.5));
  col*=1.-.18*top*smoothstep(.55,.75,F3(vO*.9+7.));
  col*=mix(.62,1.,smoothstep(-2.,.6,vO.y));
  diffuseColor.rgb*=col*1.22;
  rh=(thin*.05+F3(vO*3.3)*.09+grain*.018-seam*.05-crack*.07)*(1.-sandy*.6);
`);
// 透ける氷。縁ほど明るく、中にひびと白い曇り、下ほど深い青
const glacier = (m) => surface(m, 'kichi-ice', `
  float cloud=F3(vO*1.3), cr=abs(F3(vO*vec3(2.2,.9,2.2)+F3(vO*3.)*.8)-.5), crack=smoothstep(.022,.002,cr)*smoothstep(.35,.6,F3(vO*.8+9.));
  float frost=smoothstep(.45,.9,normalize(vON).y+(F3(vO*4.)-.5)*.7);
  diffuseColor.rgb*=.6+.7*cloud;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.86,.95),frost*.8+crack*.5);
  ro=frost*.5;
  rh=F3(vO*2.4)*.07+F3(vO*11.)*.008-crack*.02;
`, '', `
  float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2);
  float cr2=abs(F3(vO*vec3(1.4,.5,1.4)+4.)-.5), vein=smoothstep(.03,.0,cr2);
  totalEmissiveRadiance+=diffuseColor.rgb*(.08+.3*smoothstep(.35,.75,F3(vO*.9+2.)))+vec3(.12,.55,.8)*fr*.75+vec3(.25,.7,.85)*vein*.22;
`);
// 塗った金属。継ぎ目、かどのはげ、下の方と溝につく畑の土
const enamel = (m) => surface(m, 'kichi-enamel', `
  vec3 q=vO*vec3(.9,.82,.9)+vec3(.31,.17,.13), l=abs(fract(q)-.5);
  vec3 an=abs(normalize(vON));
  float seam=max(max(smoothstep(.022,.006,l.x)*(1.-step(.7,an.x)),smoothstep(.022,.006,l.y)*(1.-step(.7,an.y))),0.);
  float n=F3(vO*4.2), fine=F3(vO*19.);
  float chip=smoothstep(.7,.74,n+.2*seam);
  float soil=smoothstep(.5,.75,F3(vO*1.6+3.)+.3*smoothstep(.2,-.8,normalize(vON).y)+.45*(1.-smoothstep(-1.5,4.,vO.y)));
  diffuseColor.rgb*=(.9+.2*F3(vO*1.3))*(.95+.1*fine)*(1.-.55*seam);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.09,.09),chip);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.075,.035)*(.7+.6*fine),soil*.75);
  ro=soil*.55+chip*.1;
  rh=-seam*.022-chip*.008+soil*fine*.012+fine*.002;
`);
// 同じ質感の形を 1 回の描画にまとめる。matte 岩や布、metal 金属、glow 光るもの
let MATS;
function mats() {
  return MATS ||= {
    matte: std({ vertexColors: true, roughness: 0.85, flatShading: true }),
    rock: stone(std({ vertexColors: true, roughness: 0.93, metalness: 0 })),
    soft: std({ vertexColors: true, roughness: 0.55 }),
    snow: surface(std({ vertexColors: true, roughness: 0.62, metalness: 0 }), 'kichi-snow', `
      float drift=F3(vO*2.3), grain=F3(vO*17.);
      vec3 sn=normalize(vON);
      diffuseColor.rgb*=mix(vec3(.3,.5,.82),vec3(1.),smoothstep(-.2,.95,sn.y+(drift-.5)*.9));
      diffuseColor.rgb*=.86+.28*grain;
      ro=-.3*smoothstep(.66,.8,grain);
      rh=drift*.14+F3(vO*6.)*.05+grain*.014;
    `, '', 'totalEmissiveRadiance+=vec3(1.6,1.9,2.4)*smoothstep(.8,.87,N3(vO*23.))*smoothstep(.2,.9,normalize(vON).y);'),
    paint: enamel(std({ vertexColors: true, roughness: 0.3, metalness: 0.28 })),
    ice: glacier(std({ vertexColors: true, roughness: 0.14, metalness: 0.1 })),
    metal: std({ vertexColors: true, roughness: 0.35, metalness: 0.6 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
    gem: new THREE.ShaderMaterial({ vertexColors: true,
      vertexShader: 'attribute vec3 bary;varying vec3 vB,vC,vN;void main(){vB=bary;vC=color;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 vB,vC,vN;
void main(){vec3 n=normalize(vN);float d=max(0.,dot(n,normalize(vec3(-.6,.55,.55))));
float e=min(vB.x,min(vB.y,vB.z)),core=smoothstep(.02,.3,e),rim=1.-smoothstep(.015,.055,e);
float streak=smoothstep(.06,.0,abs(vB.x-vB.y*1.7+.1));
vec3 c=vC*(.14+.95*d*d+.12*n.y)+vC*core*core*.55+mix(vC,vec3(1.),.65)*(rim*(.45+.6*d)+streak*.25*d);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` }),
  };
}
function bag() {
  const list = { matte: [], soft: [], metal: [], glow: [], rock: [], ice: [], snow: [], paint: [], gem: [] };
  const add = (kind, g, color, x, y, z, rx, ry, rz, k) => { list[kind].push(place(paint(g, color, k), x, y, z, rx, ry, rz)); };
  return {
    raw: (g) => list.rock.push(g), matte: (...a) => add('matte', ...a), soft: (...a) => add('soft', ...a), metal: (...a) => add('metal', ...a),
    ice: (...a) => add('ice', ...a), snow: (...a) => add('snow', ...a), paint: (...a) => add('paint', ...a),
    gem: (g, color, x, y, z, rx, ry, rz, k = 1) => {
      g = g.index ? g.toNonIndexed() : g;
      const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a[i * 3 + (i % 3)] = 1;
      g.setAttribute('bary', new THREE.BufferAttribute(a, 3));
      add('gem', g, color, x, y, z, rx, ry, rz, k);
    },
    glow: (g, color, x, y, z, rx, ry, rz, k = 2) => add('glow', g, color, x, y, z, rx, ry, rz, k),
    flush(to) {
      for (const [kind, gs] of Object.entries(list)) if (gs.length) {
        for (const g of gs) g.deleteAttribute('uv');
        const cells = new Map();
        for (const g of gs) {
          let key = 0;
          if (kind === 'rock') { g.computeBoundingBox(); const b = g.boundingBox; key = `${Math.floor((b.min.x + b.max.x) / 32)},${Math.floor((b.min.z + b.max.z) / 32)}`; }
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(g);
        }
        for (const part of cells.values()) {
          const m = mesh(mergeGeometries(part), mats()[kind]);
          if (kind === 'glow' || kind === 'gem') m.castShadow = m.receiveShadow = false;
          to.add(m);
        }
      }
      return to;
    },
  };
}

// ---- 道と基地の縁。塗った鉄。はげて地の鉄が出て、下に砂がたまる ----
// aL は (長さ方向, 断面の上下 -1..1, 幅 -1..1)、aK は塗りの色
let railMat;
function paintedSteel() {
  if (railMat) return railMat;
  railMat = surface(std({ roughness: 0.42, metalness: 0.15 }), 'kichi-rail', `
    float s=vL.x, edge=max(abs(vL.y),abs(vL.z));
    float n=F3(vO*5.5), fine=F3(vO*23.);
    float chip=smoothstep(.69,.73,n+.12*smoothstep(.7,1.,min(abs(vL.y),abs(vL.z)))+.1*(F3(vO*.8)-.5));
    float scr=smoothstep(.03,.0,abs(F3(vec3(vO.x*3.,vO.y*30.,vO.z*3.))-.5))*smoothstep(.45,.7,F3(vO*2.));
    vec3 col=vK*(.84+.3*F3(vO*2.2))*(.94+.12*fine);
    if(vHz>.5){ float m=step(.5,fract((s+vL.y*.09+vL.z*.09)*2.2)); col=mix(vec3(.78,.42,.03),vec3(.025,.022,.028),m)*(.85+.3*fine); }
    col*=1.-.35*smoothstep(.045,.0,abs(fract(s*.62)-.5));
    vec3 bare=mix(vec3(.11,.085,.08),vec3(.26,.11,.045),smoothstep(.45,.6,F3(vO*11.)));
    col=mix(col,bare,chip); col=mix(col,vec3(.6,.57,.55),scr*.6);
    float dirt=smoothstep(.1,-.9,vL.y)*(.35+.65*F3(vO*3.));
    col=mix(col,vec3(.32,.17,.09),dirt*.75);
    diffuseColor.rgb*=col; ro=chip*-.08+dirt*.45;
    rh=-chip*.012+fine*.003-.012*smoothstep(.045,.0,abs(fract(s*.62)-.5));
  `, 'varying vec3 vL;varying vec3 vK;varying float vHz;');
  const inner = railMat.onBeforeCompile;
  railMat.onBeforeCompile = (sh) => { inner(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL;attribute vec3 aK;attribute float aH;varying vec3 vL;varying vec3 vK;varying float vHz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL;vK=aK;vHz=aH;'); };
  return railMat;
}
// 中心と 3 軸(単位)と半幅から、角を落とした角棒を作る
function bar(c, u, v, w, e, col, hazard = 0, s0 = 0) {
  const g = new THREE.BoxGeometry(2, 2, 2, 1, 3, 3), p = g.attributes.position, n = p.count;
  const L = new Float32Array(n * 3), K = new Float32Array(n * 3), H = new Float32Array(n).fill(hazard), tint = C(col);
  for (let i = 0; i < n; i++) {
    let X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
    const mid = (q) => (Math.abs(q) < 0.99 ? Math.sign(q) * 0.55 : q);
    Y = mid(Y); Z = mid(Z); if (Math.abs(Y) === 1 && Math.abs(Z) === 1) { Y *= 0.72; Z *= 0.72; }
    L.set([s0 + X * e[0], Y, Z], i * 3); K.set([tint.r, tint.g, tint.b], i * 3);
    p.setXYZ(i, c[0] + u[0] * X * e[0] + v[0] * Y * e[1] + w[0] * Z * e[2], c[1] + u[1] * X * e[0] + v[1] * Y * e[1] + w[1] * Z * e[2], c[2] + u[2] * X * e[0] + v[2] * Y * e[1] + w[2] * Z * e[2]);
  }
  g.deleteAttribute('uv'); g.computeVertexNormals();
  g.setAttribute('aL', new THREE.BufferAttribute(L, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 3)); g.setAttribute('aH', new THREE.BufferAttribute(H, 1));
  return g.toNonIndexed();
}
const bolts = (list) => {
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, 0.05, 6), std({ color: '#c8c0b8', metalness: 0.85, roughness: 0.35 }), list.length), M = new THREE.Matrix4();
  list.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(...p)));
  return fx(im);
};
function rails(list) {
  const g = new THREE.Group(), gs = [], studs = [];
  list.forEach((q, i) => {
    gs.push(bar(q.c, q.u, q.v, q.w, q.e, '#b9ad98', 0, i * 1.7));
    const n = Math.floor(q.e[0] * 2 / 1.1);
    for (let k = 0; k <= n; k++) { const t = n ? (k / n - 0.5) * 2 * (q.e[0] - 0.14) : 0; studs.push([0, 1, 2].map((a) => q.c[a] + q.u[a] * t + q.v[a] * (q.e[1] + 0.012))); }
  });
  g.add(mesh(mergeGeometries(gs), paintedSteel()), bolts(studs));
  return g;
}
// 手すりのない床の縁
function edges(lv) {
  const gs = [], studs = [];
  for (const { a, b, cell } of lv.walls) {
    if (cell.mat === 'crumble' || cell.mat === 'jelly') continue;
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), u = d.map((v) => v / len), flat = Math.hypot(u[0], u[2]) || 1;
    const w = [-u[2] / flat, 0, u[0] / flat], v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    if (v[1] < 0) for (let k = 0; k < 3; k++) v[k] = -v[k];
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.04, (a[2] + b[2]) / 2], hz = cell.mat === 'station' || cell.mat === 'court';
    gs.push(bar(c, u, v, w, [len / 2 + 0.03, 0.055, 0.055], { table: '#9a4a22', parlor: '#4a7890', sweets: '#7a8a50', lawn: '#4a8a7a' }[cell.mat] || '#8a8078', hz ? 1 : 0, a[0] + a[2]));
    for (let s = 0.5; s < len; s += 1) studs.push([a[0] + u[0] * s, a[1] + u[1] * s + 0.028, a[2] + u[2] * s]);
  }
  if (!gs.length) return new THREE.Group();
  const g = new THREE.Group(); g.add(mesh(mergeGeometries(gs), paintedSteel()), bolts(studs));
  return g;
}

// ---- 床の模様 ----
const texOf = (seed, draw, size = 512) => { const t = canvasTex(size, (g) => draw(g, size, rng(seed))); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const specks = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.25 + r() * 0.5; const x = r() * s, y = r() * s, q = a + r() * r() * b; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.arc(x + dx, y + dy, q, 0, TAU); g.fill(); } } g.globalAlpha = 1; };
const FLOOR = {
  // 着陸台の鉄の板。すり傷、はげた塗り、すき間にたまった砂
  station: (g, s, r) => {
    g.fillStyle = '#a8a39e'; g.fillRect(0, 0, s, s); specks(g, s, r, 1400, ['#77706c', '#cfc9c2', '#94705c'], 1, 5);
    const q = s / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * q, y = j * q, v = g.createLinearGradient(x, y, x + q, y + q); v.addColorStop(0, `rgba(255,250,240,${0.05 + r() * 0.2})`); v.addColorStop(0.5, 'rgba(255,255,255,0)'); v.addColorStop(1, `rgba(20,16,24,${0.1 + r() * 0.2})`); g.fillStyle = v; g.fillRect(x, y, q, q);
      // 滑り止めの浮き模様か、警告の斜線
      if ((i + j) % 2) { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const px = x + 26 + a * 25, py = y + 26 + b * 25, rot = (a + b) % 2 ? 0.8 : -0.8; g.lineCap = 'round'; g.lineWidth = 6; for (const [off, c] of [[2, 'rgba(30,24,28,.6)'], [-1, 'rgba(240,234,226,.7)']]) { g.strokeStyle = c; g.beginPath(); g.moveTo(px - Math.cos(rot) * 8, py - Math.sin(rot) * 8 + off); g.lineTo(px + Math.cos(rot) * 8, py + Math.sin(rot) * 8 + off); g.stroke(); } } }
      else if (r() < 0.6) { g.save(); g.beginPath(); g.rect(x + 16, y + q - 34, q - 32, 18); g.clip(); g.fillStyle = '#d89a28'; g.fillRect(x, y, q, q); g.fillStyle = '#2c2830'; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x + k * 24, y + q - 34); g.lineTo(x + k * 24 + 12, y + q - 34); g.lineTo(x + k * 24 - 6, y + q - 16); g.lineTo(x + k * 24 - 18, y + q - 16); g.fill(); } g.restore(); specks(g, s, r, 8, ['#8a847e'], 1, 3); }
      for (const [a, b] of [[0.11, 0.11], [0.89, 0.11], [0.11, 0.89], [0.89, 0.89]]) { const px = x + a * q, py = y + b * q; g.fillStyle = 'rgba(20,16,20,.55)'; g.beginPath(); g.arc(px + 2, py + 2, 6, 0, TAU); g.fill(); g.fillStyle = '#c8c2bc'; g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill(); g.strokeStyle = '#4a4444'; g.lineWidth = 2; g.beginPath(); g.moveTo(px - 3, py - 3); g.lineTo(px + 3, py + 3); g.stroke(); }
    }
    for (let i = 0; i <= 4; i++) for (const [off, w, c] of [[0, 9, '#2e2830'], [6, 3, 'rgba(255,250,240,.45)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(i * q + off, 0); g.lineTo(i * q + off, s); g.moveTo(0, i * q + off); g.lineTo(s, i * q + off); g.stroke(); }
    for (let i = 0; i < 160; i++) { const x = r() * s, y = r() * s, a = 0.5 + (r() - 0.5) * 0.9, l = 6 + r() * 40; g.strokeStyle = i % 3 ? 'rgba(240,236,230,.35)' : 'rgba(40,30,34,.35)'; g.lineWidth = 0.7 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 70; i++) { const gx = Math.round(r() * 4) * q + (r() - 0.5) * 18, gy = r() * s, [x, y] = i % 2 ? [gx, gy] : [gy, gx], v = g.createRadialGradient(x, y, 0, x, y, 10 + r() * 26); v.addColorStop(0, 'rgba(190,104,58,.42)'); v.addColorStop(1, 'rgba(190,104,58,0)'); g.fillStyle = v; g.fillRect(x - 40, y - 40, 80, 80); }
  },
  // 踏み固めた赤い砂の道と、わだち
  table: (g, s, r) => {
    g.fillStyle = '#d08052'; g.fillRect(0, 0, s, s); specks(g, s, r, 2600, ['#8a3c26', '#f0b078', '#a85234'], 1, 6);
    specks(g, s, r, 90, ['#6a2e22', '#ffd0a0'], 5, 9);
    g.strokeStyle = 'rgba(90,30,20,.45)'; g.lineWidth = 5;
    for (let y = 0; y < s; y += 30) for (const x of [s * 0.3, s * 0.68]) { g.beginPath(); g.moveTo(x - 24, y); g.lineTo(x, y + 12); g.lineTo(x + 24, y); g.stroke(); }
  },
  // 鉄の足場。穴の下の暗がりが見える格子と梁
  court: (g, s, r) => {
    g.fillStyle = '#76809a'; g.fillRect(0, 0, s, s); specks(g, s, r, 900, ['#4c566e', '#aab4ca', '#8a6a64'], 1, 4);
    const q = s / 8;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) {
      const x = i * q + 9, y = j * q / 2 + 7;
      g.fillStyle = 'rgba(230,238,255,.6)'; g.beginPath(); g.roundRect(x - 2, y + 2, q - 14, 20, 8); g.fill();
      g.fillStyle = 'rgba(14,14,28,.7)'; g.beginPath(); g.roundRect(x, y - 3, q - 14, 20, 8); g.fill();
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(x + 2, y + 1, q - 18, 16, 6); g.fill(); g.restore();
    }
    for (let i = 0; i <= 2; i++) { const c = i * s / 2; for (const [off, w, col] of [[0, 20, '#8a94ae'], [-7, 3, '#d8e0f2'], [8, 4, '#30344c']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(c + off, 0); g.lineTo(c + off, s); g.moveTo(0, c + off); g.lineTo(s, c + off); g.stroke(); } }
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 2; j++) for (const [x, y] of [[i * q, j * s / 2], [j * s / 2, i * q]]) { g.fillStyle = '#22263a'; g.beginPath(); g.arc(x + 1.5, y + 1.5, 4.5, 0, TAU); g.fill(); g.fillStyle = '#c8d0e4'; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); }
  },
  // 洞窟の氷。深い青に沈んだ曇りと泡、まばらなひび
  parlor: (g, s, r) => {
    g.fillStyle = '#2a6ca4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 150; i++) { const x = r() * s, y = r() * s, q = 14 + r() * r() * 90, col = ['8,36,80', '150,220,245', '20,80,130', '90,190,220'][i % 4]; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const v = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); v.addColorStop(0, `rgba(${col},${0.25 + (i % 3) * 0.1})`); v.addColorStop(1, `rgba(${col},0)`); g.fillStyle = v; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } }
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const pts = [[r() * s, r() * s]]; let a = r() * TAU; for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 1.1; const [x, y] = pts.at(-1); pts.push([x + Math.cos(a) * 14, y + Math.sin(a) * 14]); }
      for (const [off, w, c] of [[5, 7, 'rgba(5,25,60,.3)'], [2, 3, 'rgba(160,225,250,.25)'], [0, 1.1, 'rgba(225,250,255,.7)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x + off, y + off)); g.stroke(); } }
    for (let i = 0; i < 220; i++) { const x = r() * s, y = r() * s, q = 0.6 + r() * r() * 3.5; g.fillStyle = 'rgba(200,240,255,.45)'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.fillStyle = 'rgba(6,30,70,.35)'; g.beginPath(); g.arc(x + q * 0.6, y + q * 0.6, q * 0.6, 0, TAU); g.fill(); }
  },
  // 夜明けの高台の耕した土と芽
  sweets: (g, s, r) => {
    g.fillStyle = '#7a4a3e'; g.fillRect(0, 0, s, s); specks(g, s, r, 2400, ['#3a2020', '#b8806a', '#5a3430'], 1, 7);
    for (let i = 0; i < 6; i++) { const x = (i + 0.5) * s / 6; const q = g.createLinearGradient(x - 40, 0, x + 40, 0); q.addColorStop(0, 'rgba(30,12,14,0)'); q.addColorStop(0.45, 'rgba(30,12,14,.65)'); q.addColorStop(0.7, 'rgba(230,170,150,.35)'); q.addColorStop(1, 'rgba(230,170,150,0)'); g.fillStyle = q; g.fillRect(x - 40, 0, 80, s); }
    g.fillStyle = '#8ae070'; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (r() < 0.6) { const x = (i + 0.5) * s / 6 - 4, y = j * s / 5 + 20 + r() * 30; for (const a of [-0.6, 0.6]) { g.beginPath(); g.ellipse(x + a * 12, y, 9, 4, a, 0, TAU); g.fill(); } }
  },
  // 温室の土
  lawn: (g, s, r) => {
    g.fillStyle = '#b4805a'; g.fillRect(0, 0, s, s); specks(g, s, r, 2600, ['#4e2e1e', '#b8845c', '#6e442c'], 1, 6);
    g.strokeStyle = 'rgba(50,28,16,.5)'; g.lineWidth = 12; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 64 + 32); g.lineTo(s, i * 64 + 32); g.stroke(); }
  },
};
// 岩の縞
const strata = (base, bands) => (g, s, r) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  let y = 0; while (y < s) { const h = 8 + r() * 36; g.fillStyle = bands[Math.floor(r() * bands.length)]; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + y) * 5); g.lineTo(s, y + h); g.lineTo(0, y + h); g.fill(); y += h; }
  g.globalAlpha = 1; specks(g, s, r, 900, ['#2a1018', '#ffd8c0'], 1, 4);
  g.strokeStyle = 'rgba(30,8,10,.45)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { let x = r() * s, yy = r() * s; g.beginPath(); g.moveTo(x, yy); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 20; yy += 12 + r() * 16; g.lineTo(x, yy); } g.stroke(); }
};
const SIDE = {
  station: ['#5a5058', ['#6e646a', '#3e363e', '#8a7a72']],
  table: ['#8a3a28', ['#b05234', '#6a2a20', '#c8704a', '#5a2028']],
  court: ['#3a4260', ['#56607e', '#242a40', '#8a96b4']],
  parlor: ['#3f7fb0', ['#6fb8dc', '#2a5a90', '#a8e0f4']],
  sweets: ['#5a3430', ['#7a4a40', '#3a2024', '#9a6a54']],
  lawn: ['#c8ccd8', ['#e4e8f0', '#9aa0b4', '#b8bccc']],
};
let sides, floors;
// 雨を吸った土の濃さ(0 は乾いた土)
const wet = { value: 0 };
// ふかふかの土。うねと溝、大小の土くれ。床の頂点は世界の座標
const loam = (m) => {
  surface(m, 'kichi-loam', `
  vec2 q=vO.xz;
  float wob=F3(vec3(q*.7,2.));
  float ph=(q.y+wob*.5)*6.2832/1.3;
  float ridge=.5+.5*cos(ph); ridge=pow(max(ridge,1e-4),.7);
  float big=F3(vec3(q*4.2,0.)), fine=F3(vec3(q*13.,4.));
  float clod=smoothstep(.52,.72,big);
  vec3 c=mix(vec3(.038,.016,.009),vec3(.2,.092,.042),smoothstep(.05,.95,ridge));
  c=mix(c,vec3(.31,.165,.08),clod*ridge*.7);
  c*=.62+.75*fine;
  float damp=wetK*smoothstep(0.,.6,1.-ridge+.4*F3(vec3(q*1.1,9.))+wetK*.3-.2);
  diffuseColor.rgb=c*(1.-.42*damp);
  ro=-.15*damp*(1.-ridge);
  rh=ridge*.1+big*.025;
`, 'uniform float wetK;');
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => { compile(sh); sh.uniforms.wetK = wet; };
  return m;
};
const mat = (name) => {
  floors ||= {};
  return floors[name] ||= name === 'lawn' ? loam(std({ vertexColors: true, roughness: 0.92, metalness: 0.02 })) : bumped(name, name === 'ice' ? new THREE.MeshPhysicalMaterial({ map: texOf(31, FLOOR.parlor), color: '#dff6ff', roughness: 0.08, clearcoat: 1, emissive: C('#0a4a70'), emissiveIntensity: 0.8, vertexColors: true })
    : std({ map: texOf(name.length * 13 + 2, FLOOR[name] || FLOOR.table), vertexColors: true, roughness: name === 'parlor' ? 0.15 : name === 'station' || name === 'court' ? 0.45 : 0.85, metalness: name === 'station' || name === 'court' ? 0.35 : 0.02, ...(name === 'parlor' ? { emissive: C('#0a3050'), emissiveIntensity: 0.9 } : {}) }));
};
// 模様の明暗をそのまま凹凸にする。格子は穴を抜く
const bumped = (name, m) => {
  if (name === 'station' || name === 'court' || name === 'table') { m.bumpMap = m.map; m.bumpScale = name === 'table' ? 2.5 : 1.6; }
  if (name === 'court') { m.alphaTest = 0.5; m.side = THREE.DoubleSide; }
  return m;
};
// 台の切り口の土。うねる層、埋まった小石、下がる根
const earth = (m) => surface(m, 'kichi-earth', `
  float u=vO.x+vO.z, y=vO.y+F3(vO*.9)*.5;
  float a=H3(vec3(floor(y*2.1),3.,7.)), grain=F3(vO*11.);
  vec3 c=a<.3?vec3(.085,.036,.018):a<.55?vec3(.2,.085,.038):a<.8?vec3(.13,.052,.026):vec3(.3,.16,.075);
  c*=(.7+.6*grain)*(1.-.45*smoothstep(.14,0.,fract(y*2.1)));
  vec2 pq=vec2(u*2.5,vO.y*3.4), pi=floor(pq), pf=fract(pq)-.5-(vec2(H3(vec3(pi,1.)),H3(vec3(pi,2.)))-.5)*.4;
  float pr=.14+.2*H3(vec3(pi,3.)), pd=length(pf*vec2(.85,1.15))/pr, peb=step(.66,H3(vec3(pi,4.)))*(1.-smoothstep(.85,1.,pd));
  vec3 stoneC=mix(vec3(.2,.15,.13),vec3(.5,.36,.25),H3(vec3(pi,5.)));
  c=mix(c,c*.45,step(.66,H3(vec3(pi,4.)))*(1.-smoothstep(1.,1.45,pd))*(1.-peb));
  c=mix(c,stoneC*(.65+.9*clamp(.5+pf.y*2.,0.,1.)),peb);
  float ru=u*2.3+(F3(vec3(u*2.,vO.y*2.6,4.))-.5)*1.7, rk=H3(vec3(floor(ru),8.,1.));
  float len=6.7-rk*2.4, fade=smoothstep(len-.3,len+.5,vO.y);
  float root=smoothstep(.085,.025,abs(fract(ru)-.5))*step(.45,rk)*fade;
  float hair=smoothstep(.03,.008,abs(fract(ru*2.7+vO.y*1.9)-.5))*step(.5,F3(vec3(u*5.,vO.y*5.,2.)))*smoothstep(5.2,6.4,vO.y);
  c=mix(c,vec3(.55,.36,.18),max(root,hair*.6));
  diffuseColor.rgb=c;
  rh=peb*(1.-pd*pd)*.07+grain*.02+root*.04+F3(vO*3.)*.06;
`);
const side = (name) => {
  sides ||= {};
  if (name === 'sweets') return sides[name] ||= earth(std({ roughness: 0.93, metalness: 0, side: THREE.DoubleSide }));
  if (name === 'lawn') return sides[name] ||= enamel(std({ color: '#96604a', roughness: 0.34, metalness: 0.32, side: THREE.DoubleSide }));
  const [base, bands] = SIDE[name === 'ice' ? 'parlor' : SIDE[name] ? name : 'table'];
  return sides[name] ||= std({ map: texOf(name.length * 7 + 9, strata(base, bands)), side: THREE.DoubleSide, roughness: 0.9, ...(name === 'parlor' || name === 'ice' ? { emissive: C('#0a3458'), roughness: 0.2 } : {}) });
};

// ---- 空と地面。地面の奥を空につなげて、見下ろしの画面に地平線を作る ----
const air = { phase: { value: 0 }, cave: { value: 0 }, time: { value: 0 }, scroll: { value: new THREE.Vector2() } };
const AIR_GLSL = `uniform float phase,time,cave;uniform vec2 scroll;uniform sampler2D uFoot;
float h21(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453);}
float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 q){return vn(q)*.55+vn(q*2.3)*.3+vn(q*5.1)*.15;}
vec3 pick(vec3 a,vec3 b,vec3 c,vec3 d){return phase<1.?mix(a,b,phase):phase<2.?mix(b,c,phase-1.):mix(c,d,clamp(phase-2.,0.,1.));}
float night(){return smoothstep(.35,1.,phase)*(1.-smoothstep(1.4,2.,phase));}
float storm(){return 1.-smoothstep(0.,.7,phase);}
vec3 skyColor(vec2 p,float hz){
  float t=clamp((p.y-hz)/(1.-hz),0.,1.);
  vec3 low=pick(vec3(.95,.62,.46),vec3(.09,.05,.23),vec3(.24,.55,.95),vec3(.55,.8,1.));
  vec3 top=pick(vec3(.12,.09,.22),vec3(.004,.003,.028),vec3(.012,.03,.14),vec3(.08,.27,.66));
  vec3 col=mix(low,top,pow(t,.7));
  float n=night()+.35*smoothstep(1.2,1.8,phase)*(1.-smoothstep(2.,2.6,phase));
  for(int k=0;k<2;k++){vec2 q=(p+scroll*.04)*vec2(1.6,1.)*(34.+float(k)*31.),id=floor(q),f=fract(q)-.5-(vec2(h21(id+3.),h21(id+5.))-.5)*.6;
    col+=n*smoothstep(.9,.78,p.y)*step(.9,h21(id+float(k)*7.))*smoothstep(.16,.02,length(f))*(1.4+sin(time*2.+h21(id)*30.))*vec3(.8,.85,1.2);}
  vec2 nq=(p+scroll*.02)*vec2(1.6,1.);float neb=fbm(nq*5.+fbm(nq*9.)*1.6),band=exp(-pow((nq.y-.93+nq.x*.06)*9.,2.));
  col+=night()*(vec3(.06,.04,.13)*smoothstep(.45,.85,neb)*(.5+band)+vec3(.05,.06,.1)*band*vn(nq*90.)*neb);
  vec2 m=(p-vec2(.2,.885))*vec2(1.6,1.);float d=length(m);
  col=mix(col,vec3(1.3,1.15,.95)*(.75+.35*fbm(m*38.)),night()*smoothstep(.092,.086,d));col+=night()*vec3(.25,.2,.3)*exp(-d*14.);
  m=(p-vec2(.72,.93))*vec2(1.6,1.);d=length(m);
  col=mix(col,vec3(.6,.8,1.)*(.6+.5*smoothstep(-.03,.03,m.x+m.y)),night()*smoothstep(.047,.042,d));
  float dawn=smoothstep(1.3,2.,phase);
  m=(p-vec2(.3,hz-.01))*vec2(1.6,1.);col+=dawn*(vec3(.5,.75,1.)*exp(-length(m*vec2(.6,2.2))*5.)+vec3(1.4)*smoothstep(.05,.035,length(m)));
  m=(p-vec2(.075,.9))*vec2(1.6,1.);d=length(m);
  col+=storm()*(vec3(.1,.35,.8)*exp(-d*7.)+vec3(.55,.85,1.2)*smoothstep(.052,.04,d));
  col=mix(col,vec3(.8,.5,.36),storm()*.55*smoothstep(.45,.8,fbm(vec2(p.x*3.-time*.4,p.y*6.+fbm(p*5.)*2.))));
  float dx=abs(p.x-.2),top_=min(.955,.99-dx*.8-dx*dx*.6)+.008*vn(vec2(p.x*60.,2.));
  float vol=storm()*smoothstep(top_+.002,top_-.002,p.y)*step(hz-.06,p.y);
  vec3 rock=mix(vec3(.2,.07,.15),vec3(.46,.17,.2),smoothstep(-.02,.06,.2-p.x+(fbm(vec2(p.x*30.,p.y*7.))-.5)*.12));
  col=mix(col,mix(rock,low,.55*(1.-smoothstep(hz,hz+.12,p.y))),vol);
  col+=storm()*vec3(.35,.2,.2)*exp(-length((p-vec2(.23,.985))*vec2(3.,7.))*3.)*(.4+fbm(vec2(p.x*14.-time,p.y*20.)));
  return col;
}
vec2 h22(vec2 q){return vec2(h21(q),h21(q+17.3));}
// 砂の高さ。大きな砂丘、斜めの風紋
float duneH(vec2 q){
  float d=fbm(q*.075);
  float ridge=1.-abs(vn(q*vec2(.11,.19)+vec2(fbm(q*.06)*2.5,0.))*2.-1.);
  return d*2.2+pow(ridge,3.)*1.1;
}
float ridgeY(float x,float k){
  float a=1.-abs(vn(vec2(x,k))*2.-1.), b=1.-abs(vn(vec2(x*2.7,k+3.))*2.-1.);
  return -.04+(.092-.016*k)*(a*a*a*.74+b*b*.2+vn(vec2(x*9.,k+5.))*.06);
}
vec3 world(vec2 ndc,vec3 w){
  vec2 p=ndc*.5+.5;
  float far1=.73-.07*storm()+.09*fbm(vec2(p.x*4.+scroll.x*.35,1.))+.2*smoothstep(.5,.72,p.x)*storm();
  vec3 sand=pick(vec3(.11,.04,.028),vec3(.034,.03,.062),vec3(.085,.045,.07),vec3(.4,.17,.075));
  vec3 lit=pick(vec3(.34,.15,.07),vec3(.17,.09,.13),vec3(.5,.22,.17),vec3(.78,.46,.22));
  vec3 hor=pick(vec3(.5,.24,.17),vec3(.07,.055,.17),vec3(.25,.38,.66),vec3(.6,.74,.85));
  vec2 q=w.xz; float near=1.-smoothstep(.62,.86,p.y);
  // 土地の色。赤さび、桃、紫の影
  vec3 rust=pick(vec3(.2,.052,.022),vec3(.09,.022,.026),vec3(.24,.045,.022),vec3(.5,.14,.055));
  vec3 rose=pick(vec3(.5,.21,.15),vec3(.2,.07,.12),vec3(.62,.2,.17),vec3(.85,.47,.36));
  vec3 shade=pick(vec3(.075,.028,.03),vec3(.016,.012,.042),vec3(.05,.028,.09),vec3(.22,.09,.13));
  float morn=smoothstep(2.,3.,phase);
  sand=mix(sand,vec3(.25,.075,.035),morn); lit=mix(lit,vec3(.55,.2,.09),morn); rust=mix(rust,vec3(.3,.055,.022),morn); rose=mix(rose,vec3(.62,.2,.14),morn); shade=mix(shade,vec3(.1,.028,.04),morn);
  near=mix(near,1.-smoothstep(.8,.98,p.y),morn);
  float z1=fbm(q*.13+5.), z2=fbm(q*.34+11.);
  vec3 g=mix(mix(rust,lit,.3),lit*.95,smoothstep(.3,.7,z2));
  g=mix(g,rose,smoothstep(.48,.72,z1)*.85);
  g=mix(g,shade*1.6,smoothstep(.44,.26,z1)*.55);
  // 砂だまり。風上はゆるく、風下は切れ落ちて影になる
  vec2 wd=vec2(.86,.51), wp=q+vec2(vn(q*.19),vn(q*.19+7.))*3.4;
  float u=dot(wp,wd)/4.6+vn(vec2(dot(wp,vec2(-wd.y,wd.x))*.27,3.))*1.6, s=fract(u);
  float drift=smoothstep(.5,.6,fbm(q*.12+2.))*(1.-.7*morn);
  float crest=smoothstep(.76,.775,s), lee=crest*(1.-smoothstep(.86,.99,s));
  vec3 sd=mix(g,lit*1.12,.45);
  sd*=.8+.55*smoothstep(.05,.76,s);
  sd=mix(sd,mix(shade,rust,.4),lee*.8);
  sd+=lit*.4*smoothstep(.024,.0,abs(s-.762));
  // 風紋
  float ph=dot(q,wd)*10.5+fbm(q*.55)*8., rs=sin(ph);
  float rsh=smoothstep(.15,1.,rs)-smoothstep(.1,.95,-sin(ph+1.));
  sd*=1.+.42*rsh*(1.-crest)*near*(.45+.55*smoothstep(.3,.6,vn(q*.6+9.)));
  // 固い地面。割れた板とひび
  vec2 vq=q*.85+vec2(vn(q*1.7),vn(q*1.7+4.))*.5, vi=floor(vq), vf=fract(vq);
  float d1=8.,d2=8.; vec2 id=vi;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)), r=o+h22(vi+o)-vf; float d=dot(r,r); if(d<d1){d2=d1;d1=d;id=vi+o;} else if(d<d2) d2=d; }
  float edge=sqrt(d2)-sqrt(d1);
  vec3 hp=g*(.86+.28*h21(id))*(.82+.4*fbm(q*2.2));
  hp=mix(hp,shade,smoothstep(.075+.04*morn,.015,edge)*mix(.65*smoothstep(.35,.6,z2),.92,morn)*near);
  hp+=lit*.16*smoothstep(.07,.11,edge)*smoothstep(.17,.11,edge)*near;
  g=mix(hp,sd,drift);
  float bed=1.-drift;
  g*=.83+.34*vn(q*3.1)+.2*(vn(q*11.)-.5)*near;
  // くぼ地 (クレーター)。盛り上がった縁、影の壁、飛び散った砂
  vec2 cq=q/6.5, ci=floor(cq), cf=fract(cq)-.5-(h22(ci+3.)-.5)*.34;
  if(h21(ci)<.55){ float R=.09+.22*pow(h21(ci+9.),1.5), an=atan(cf.y,cf.x), d=length(cf)/R+(vn(q*2.1)-.5)*.2, lr=dot(normalize(cf+1e-4),vec2(-.7,.7));
    float in_=1.-smoothstep(.82,.96,d);
    g=mix(g,rust*.85,in_*.5);
    g=mix(g,shade,.85*in_*smoothstep(-.1,.7,lr)*smoothstep(.2,.75,d));
    g=mix(g,rose*1.15,in_*smoothstep(.0,.8,-lr)*smoothstep(.35,.9,d)*.8);
    float rim=smoothstep(.8,.97,d)*(1.-smoothstep(1.02,1.32,d));
    g=mix(g,mix(shade*1.6,lit*1.5,smoothstep(-.5,.6,-lr*.3+lr*-.7+.2)),rim*.85);
    g*=1.+.35*smoothstep(1.15,1.3,d)*(1.-smoothstep(1.3,2.,d))*(vn(vec2(an*9.,d*2.+h21(ci)*30.))-.4); }
  // わだち。2 本の溝と刻み目
  for(int k=0;k<3;k++){ float fk=float(k), t=k==1?q.y:q.x, v=k==1?q.x:q.y;
    float c=v-(k==0?17.+5.*sin(t*.11)+1.5*sin(t*.31):k==1?-9.+6.*sin(t*.09+2.):2.+7.*sin(t*.07+4.));
    float a=abs(abs(c)-.55), rut=1.-smoothstep(.1,.24,a), tread=step(.45,fract(t*2.6+abs(c)*.6));
    g*=1.-rut*(.34+.24*tread)*near; g+=lit*smoothstep(.1,.02,abs(a-.27))*.4*near; }
  // 散らばる石と影。大、中、小
  for(int k=0;k<3;k++){ float sc=k==0?1.7:k==1?.62:.25; vec2 qq=q+vec2(vn(q*.7),vn(q*.7+3.))*1.3, i=floor(qq/sc), f=fract(qq/sc), o=h22(i+float(k)*31.)*.46+.27;
    float clump=smoothstep(.42,.68,vn(qq*.45+float(k)*5.));
    if(h21(i+float(k)*7.+2.)<(k==2?.2:.3)*(.4+1.5*clump)){ float R=.1+(k==0?.2:.17)*pow(h21(i+5.),2.)+(k==2?.06:0.); vec2 dv=(f-o)*vec2(1.,1.2);
      float an=atan(dv.y,dv.x), Rr=R*(1.+.22*sin(an*3.+h21(i)*6.)+.16*sin(an*5.+h21(i+1.)*6.));
      g=mix(g,shade*1.2,(1.-smoothstep(Rr*.75,Rr*1.35,length(dv-vec2(.7,-.7)*R*.85)))*(k==2?.35:.6)*near);
      float m=(1.-smoothstep(Rr*.82,Rr,length(dv)))*near, l=clamp(dot(dv/R,vec2(-.7,.7))*.75+.45+(vn(q*13.)-.5)*.6,0.,1.);
      g=mix(g,mix(mix(shade*2.2,g*.8,.4),mix(lit,rose,h21(i+8.))*1.4,l),m); } }
  // 岩の足元。濃い影と、寄せた砂、崩れたかけら
  vec3 ft=texture2D(uFoot,(q+vec2(40.))/100.).rgb;
  float rub=smoothstep(.62,.7,vn(q*5.5))*smoothstep(.04,.3,ft.g);
  g=mix(g,lit*1.15,smoothstep(.05,.5,ft.g)*(1.-ft.r)*.45);
  g=mix(g,shade*.8,rub*.8*near);
  g+=rose*.5*smoothstep(.66,.74,vn(q*5.5+vec2(.25,-.25)))*smoothstep(.04,.3,ft.g)*(1.-rub)*near;
  g=mix(g,shade*.75,min(1.,ft.r*1.1)*.85);
  // 吹き飛ぶ砂
  g=mix(g,vec3(.55,.27,.15),storm()*.34*smoothstep(.45,.8,fbm(vec2(q.x*.14-time*1.3,q.y*.5))));
  // 遠いほどかすむ
  g=mix(g,mix(hor*.8,vec3(.4,.19,.2),morn),smoothstep(.58+.14*morn,.92+.1*morn,p.y)*.6*(1.-.75*storm()*smoothstep(.5,.72,p.x)));
  // 遠くの砂丘。3 段。尖った稜線、光の面と影の面、風紋
  float sx=p.x*1.6+scroll.x*.3;
  for(int k=0;k<3;k++){ float fk=float(k), base=far1-.012-.045*fk;
    float x=sx*(2.9-fk*.45)+fk*13.+scroll.x*.2*fk;
    
    float top=base+ridgeY(x,fk);
    float m=smoothstep(top+.0012,top-.0012,p.y)*smoothstep(top-.085+.008*fk,top-.035,p.y);
    float dn=max(top-p.y,0.), xs=x+dn*9.+(vn(vec2(x*6.,dn*30.))-.5)*.14;
    float lf=smoothstep(-.0025,.0025,ridgeY(xs+.03,fk)-ridgeY(xs-.03,fk));
    vec3 dune=mix(mix(lit,rose,.45),shade,.12*fk);
    vec3 face=mix(mix(shade,rust,.35),dune*1.2,lf);
    vec3 dh=mix(hor,vec3(.55,.27,.25),morn);
    vec3 mc=mix(dh,face,.42+.23*fk+.2*morn);
    float rp=sin(dn*520.+x*(lf>.5?11.:-7.)+vn(vec2(x*5.,dn*40.))*6.);
    mc*=1.+.11*rp*lf*smoothstep(.004,.014,dn)*(.4+.6*vn(vec2(x*3.,dn*25.)));
    mc*=.9+.2*vn(vec2(x*14.,dn*170.));
    mc=mix(mc,dh*.9,smoothstep(.02,.085,dn)*(.7-.15*fk)*(1.-.4*morn));
    mc+=mix(dh,rose,.4)*(.6-.3*morn)*smoothstep(.0028,.0,abs(top-p.y))*(.35+.65*lf);
    g=mix(g,mc,m); }
  float top0=far1-.012+ridgeY(sx*2.9,0.);
  if(p.y>top0) g=skyColor(p,far1-.02);
  float vein=abs(fbm(q*.45)-.5);
  vec3 deep=vec3(.002,.008,.022)+vec3(.008,.03,.06)*fbm(q*1.4)+vec3(.02,.3,.42)*smoothstep(.018,.0,vein)*(.6+.4*sin(time*1.5+w.x));
  // 洞窟の奥は、かすむ柱の影
  float cx=p.x*7.+scroll.x*.8, col_=smoothstep(.35,.8,vn(vec2(cx,p.y*.8))*.7+vn(vec2(cx*3.1,p.y*2.))*.3);
  vec3 wall=vec3(.004,.012,.035)+vec3(.012,.045,.1)*col_+vec3(.01,.06,.11)*pow(fbm(vec2(p.x*9.,p.y*5.+time*.05)),3.)*2.;
  deep=mix(deep,wall,smoothstep(.62,.88,p.y));
  return mix(g,deep,cave);
}`;
// 地面に置いた岩の位置と太さ。影と寄り砂を地面に描く
let FEET = [], footTex;
function paintFeet() {
  const g = footTex.image.getContext('2d'), S = footTex.image.width / 100;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 100 * S, 100 * S);
  g.globalCompositeOperation = 'lighter';
  const blot = (x, z, a, stops) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, a); for (const [t, c] of stops) q.addColorStop(t, c); g.save(); g.translate((x + 40) * S, (z + 40) * S); g.fillStyle = q; g.beginPath(); g.arc(0, 0, a, 0, TAU); g.fill(); g.restore(); };
  for (const [x, z, r] of FEET) {
    blot(x + r * 0.9, z - r * 0.7, (r * 2.1 + 0.3) * S, [[0, 'rgba(255,0,0,.9)'], [0.66, 'rgba(255,0,0,.75)'], [1, 'rgba(255,0,0,0)']]);
    blot(x, z, (r * 2.8 + 0.6) * S, [[0, 'rgba(0,255,0,.6)'], [0.6, 'rgba(0,255,0,.45)'], [1, 'rgba(0,255,0,0)']]);
  }
  footTex.needsUpdate = true;
}
function ground(cx, cz) {
  const c2 = document.createElement('canvas'); c2.width = c2.height = 1024;
  footTex = new THREE.CanvasTexture(c2); footTex.flipY = false;
  const m = new THREE.ShaderMaterial({ uniforms: { ...air, uFoot: { value: footTex } },
    vertexShader: 'varying vec4 c;varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;c=projectionMatrix*viewMatrix*vec4(w,1.);gl_Position=c;}',
    fragmentShader: `varying vec4 c;varying vec3 w;${AIR_GLSL}
void main(){gl_FragColor=vec4(world(c.xy/c.w,w),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = mesh(new THREE.PlaneGeometry(420, 420), m, cx, GROUND, cz); o.rotation.x = -Math.PI / 2; o.castShadow = o.receiveShadow = false; o.frustumCulled = false;
  return o;
}

// ---- 岩 ----
const NS = (x, y, z) => Math.sin(x * 1.7 + z * 1.3) * Math.sin(y * 2.1 - z * 0.7) + 0.5 * Math.sin(x * 3.9 - y * 2.7) * Math.sin(z * 4.3 + x);
// 層ごとに張り出したり引っ込んだりする岩の柱。prof は高さ 0..1 の太さ
function column(r, h, rad, prof, seg = 30, rows = 30) {
  const g = new THREE.CylinderGeometry(1, 1, 1, seg, rows, false), p = g.attributes.position, k = r() * 20;
  const ledges = Array.from({ length: 12 }, () => (r() - 0.5) * 0.34), sq = 0.75 + r() * 0.5;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Z = p.getZ(i), v = p.getY(i) + 0.5, len = Math.hypot(X, Z);
    if (len < 1e-4) { p.setXYZ(i, 0, v * h + (v > 0.5 ? 0.06 * h : 0), 0); continue; }
    const an = Math.atan2(Z, X), y = v * h, l = y * 1.15 + k + Math.sin(an * 2 + k) * 0.35, id = Math.floor(l), f = l - id;
    const step = ledges[((id % 12) + 12) % 12] + (ledges[(((id + 1) % 12) + 12) % 12] - ledges[((id % 12) + 12) % 12]) * ease(0.75, 1, f);
    const groove = Math.pow(Math.abs(Math.sin(an * 4.5 + Math.sin(an * 2 + k) * 2)), 0.35);
    const q = rad * prof(v) * (1 + step + 0.13 * NS(Math.cos(an) * 2 + k, y * 0.9, Math.sin(an) * 2) + 0.14 * (groove - 0.8) + 0.035 * NS(an * 6, y * 5, k)) * (v > 0.999 ? 0.82 : 1);
    p.setXYZ(i, Math.cos(an) * q * len, y, Math.sin(an) * q * len * sq);
  }
  g.computeVertexNormals();
  return g;
}
// 丸めて欠けた石。detail 0 は角ばった落石
// 面を一つずつ見せない丸み。同じ場所の頂点をまとめてから法線を作る
const smooth = (g) => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 1e-3); m.computeVertexNormals(); return m.toNonIndexed(); };
function lump(r, q, detail = 1, sy = 0.65) {
  const g = new THREE.IcosahedronGeometry(q, detail), p = g.attributes.position, k = r() * 20;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), f = 1 + 0.3 * NS(X / q * 1.6 + k, Y / q * 1.6, Z / q * 1.6);
    p.setXYZ(i, X * f, Math.max(-0.45 * q, Y * f * sy), Z * f);
  }
  g.computeVertexNormals();
  return g;
}
const rock = (B, g, x, y, z, yaw = 0, tint = '#ffffff') => {
  g.computeBoundingBox();
  const b = g.boundingBox;
  if (y + b.min.y < GROUND + 0.4) FEET.push([x, z, Math.min(3.5, (b.max.x - b.min.x + b.max.z - b.min.z) * 0.22)]);
  B.raw(place(paint(g, tint), x, y, z, 0, yaw, 0));
};
function rubble(B, r, x, z, rad, n, tint, y = GROUND) {
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = rad * (0.75 + r() * 0.8), q = 0.14 + r() * r() * 0.5; rock(B, lump(r, q, q > 0.5 ? 1 : 0), x + Math.cos(a) * d, y + q * 0.25, z + Math.sin(a) * d, r() * 6, tint); }
}
function rocks(B, r, x, y, z, n, spread, col, size = 0.5) {
  for (let i = 0; i < n; i++) { const q = size * (0.35 + r() * r()); rock(B, lump(r, q, q > 0.56 ? 1 : 0, 0.7), x + (r() - 0.5) * spread, y + q * 0.3, z + (r() - 0.5) * spread, r() * 6, col); }
}
// 細長い岩の塔。固い層が帽子のように残る
function hoodoo(B, r, x, z, h, col) {
  const neck = 0.55 + r() * 0.2;
  rock(B, column(r, h, 1.05, (v) => (v < 0.78 ? 1.15 - v * (1.15 - neck) / 0.78 : v < 0.86 ? neck : 0.95) , 18, 26), x, GROUND, z, r() * 6, col);
  rubble(B, r, x, z, 1.2, 6, col);
}
// 根元から先へ細くなる、でこぼこのつらら
function icicle(B, r, x, y, z, h, q, col = '#a8e0f4') {
  const k = r() * 9, pts = [];
  for (let i = 0; i <= 8; i++) { const v = i / 8; pts.push(new THREE.Vector2(Math.max(0.001, q * Math.pow(v, 0.8) * (1 + 0.22 * Math.sin(v * 13 + k) * (1 - v * 0.4))), (v - 1) * h)); }
  const g = new THREE.LatheGeometry(pts, 8); g.computeVertexNormals();
  B.ice(g, col, x, y, z, 0, r() * 3, 0);
}
function crystals(B, r, x, y, z, col, n = 5, s = 1) {
  for (let i = 0; i < n; i++) { const h = (0.4 + r() * 0.9) * s, a = r() * TAU, lean = i ? 0.55 : 0.1; const g = new THREE.OctahedronGeometry(0.16 * s, 0); g.scale(1, h / 0.32 / s, 1); B.gem(g, col, x + Math.cos(a) * 0.22 * s * (i ? 1 : 0), y + h * 0.4, z + Math.sin(a) * 0.22 * s * (i ? 1 : 0), Math.sin(a) * lean, 0, -Math.cos(a) * lean, i % 2 ? 0.8 : 1.25); }
}
// 柱 2 本を受ける基礎。コンクリートの台、鉄の受け、ボルト、砂のつもり
function footing(B, r, x, z) {
  B.paint(slab(1.3, 0.55, 4.5, 0.14), '#9a8478', x, GROUND + 0.2, z);
  for (const s of [-1.65, 1.65]) {
    B.paint(slab(0.86, 0.2, 0.86, 0.06), '#8a4a34', x, GROUND + 0.54, z + s); B.metal(cyl(0.27, 0.33, 0.22, 10), '#77707a', x, GROUND + 0.75, z + s);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.metal(cyl(0.07, 0.07, 0.11, 6), '#d8ccc0', x + a * 0.3, GROUND + 0.69, z + s + b * 0.3);
  }
  for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, q = 0.16 + r() * 0.3; rock(B, lump(r, q, i < 4 ? 1 : 0, 0.45), x + side * (0.62 + r() * 0.45), GROUND + q * 0.05, z + (r() - 0.5) * 4.8, r() * TAU, i % 3 ? '#e8b0a0' : '#b890a0'); }
}
function lampPost(B, x, y, z, col = '#ffb347', h = 0.9) {
  B.metal(cyl(0.04, 0.06, h, 8), '#8a7e86', x, y + h / 2, z); B.glow(sph(0.12, 10), col, x, y + h + 0.06, z, 0, 0, 0, 2.6); B.metal(cone(0.2, 0.14, 10), '#5a5058', x, y + h + 0.22, z);
}
// 床に落ちる明かり。足し算の円盤
function pools(list) {
  const t = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }), list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, q, col], i) => { o.position.set(x, y + 0.025, z); o.scale.set(q, 1, q); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(col)); });
  return fx(im);
}

// 風で削れた岩。0 台地の岩の塔、1 風穴のアーチ、2 低く流れる岩山
function windRock(B, r, x, y, z, type, h) {
  const yaw = r() * TAU, big = h >= 2.8;
  if (type === 0) {
    const top = 0.5 + r() * 0.25;
    rock(B, column(r, h, h * 0.27, (v) => 1.35 - ease(0, 0.3, v) * 0.45 - ease(0.3, 0.75, v) * (0.9 - top) * 0.5 + (v > 0.8 ? 0.14 : 0), big ? 19 : 11, big ? 23 : 9), x, y, z, yaw);
    if (big) rock(B, column(r, h * (0.35 + r() * 0.25), h * 0.13, (v) => 1.35 - v * 0.55, 16, 14), x + Math.cos(yaw) * h * 0.3, y, z + Math.sin(yaw) * h * 0.3, r() * 6);
  } else if (type === 1) {
    const g = new THREE.TorusGeometry(h * 0.55, h * 0.15, 12, 30, Math.PI), p = g.attributes.position, nr = g.attributes.normal, k = r() * 9;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), u = 6 / h, d = h * 0.05 * NS(X * u + k, Y * u * 2, Z * u) + h * 0.025 * NS(X * u * 3, Y * u * 3 + k, Z * u * 3); p.setXYZ(i, X + nr.getX(i) * d, Y + nr.getY(i) * d, Z + nr.getZ(i) * d); }
    g.computeVertexNormals(); g.scale(1, 1.5, 1.5);
    rock(B, g, x, y + h * 0.1, z, yaw);
    for (const s of [-1, 1]) rock(B, column(r, h * 0.42, h * 0.25, (v) => 1.15 - v * 0.45, 16, 11), x + Math.cos(yaw) * s * h * 0.55, y, z - Math.sin(yaw) * s * h * 0.55, r() * 6);
  } else {
    for (let i = 0; i < 3; i++) { const q = h * (0.62 - i * 0.14); rock(B, column(r, h * (0.3 + i * 0.22), q, (v) => 1.12 - v * v * 0.5, big ? 20 : 11, big ? 9 : 6), x + Math.cos(yaw) * (i - 1) * h * 0.55, y, z - Math.sin(yaw) * (i - 1) * h * 0.55, yaw + r() * 0.5); }
  }
  if (big) rubble(B, r, x, z, h * 0.34, 7, '#ffffff', y);
  else rubble(B, r, x, z, h * 0.34, 2, '#ffffff', y);
}
// 鉄の足場の脚と筋交い
function scaffold(B, x, z, w, d, top, col = '#8a92ac') {
  const H = top - 0.35 - GROUND, corners = [[x + 0.2, z + 0.2], [x + w - 0.2, z + 0.2], [x + w - 0.2, z + d - 0.2], [x + 0.2, z + d - 0.2]];
  corners.forEach(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 3)), yaw = -Math.atan2(bz - az, bx - ax);
    for (let k = 0; k < n; k++) {
      const px = ax + (bx - ax) * k / n, pz = az + (bz - az) * k / n, mx = ax + (bx - ax) * (k + 0.5) / n, mz = az + (bz - az) * (k + 0.5) / n, q = len / n;
      B.metal(cyl(0.14, 0.18, H, 8), col, px, GROUND + H / 2, pz); B.metal(cyl(0.34, 0.4, 0.3, 10), '#4a4e66', px, GROUND + 0.15, pz);
      for (const s of [-1, 1]) B.metal(box(Math.hypot(q, H * 0.8), 0.08, 0.08), col, mx, GROUND + H * 0.5, mz, 0, yaw, s * Math.atan2(H * 0.8, q));
      B.metal(box(q, 0.22, 0.14), '#4a5274', mx, top - 0.45, mz, 0, yaw, 0); B.glow(sph(0.08, 8), '#ffb347', px, top - 0.62, pz);
    }
  });
}
// ---- 場面 1・2: 着陸台と砂の道、探査車の石橋 ----
function padZone(group, anim, r) {
  const B = bag();
  for (const x of [40.6, 46.4]) for (const z of [40.6, 46.4]) B.metal(cyl(0.22, 0.3, 4.8, 8), '#6a5e66', x, 1.2, z);
  B.metal(box(7.2, 0.3, 7.2), '#77696c', 43.5, 3.0, 43.5);
  for (let i = 0; i < 4; i++) { B.metal(box(0.1, 3.6, 0.1), '#8a7a70', 40.7 + i * 0.01, 1.3, 42 + i * 1.3, 0.7); B.metal(box(0.1, 3.6, 0.1), '#8a7a70', 41.5 + i * 1.3, 1.3, 46.5, 0, 0, 0.7); }
  for (let i = 0; i < 14; i++) B.glow(box(0.16, 0.1, 0.16), i % 2 ? '#ff5a3a' : '#ffd06a', 40.25 + i * 0.5, 4.06, 47.05);
  // 着陸船。丸い胴に 4 本の脚
  const lx = 42.2, lz = 36.6;
  B.paint(box(5, 0.4, 5), '#96705e', lx, 2.8, lz); rock(B, column(rng(65), 4.7, 2.7, (v) => 1.3 - v * 0.3, 32, 18), lx, GROUND, lz);
  { const studs = [];
    for (let i = -2; i <= 2; i++) { B.matte(box(4.9, 0.012, 0.045), '#241418', lx, 3.005, lz + i * 0.98); B.matte(box(0.045, 0.012, 4.9), '#241418', lx + i * 0.98, 3.005, lz); for (let k = -2; k <= 2; k++) studs.push([lx + i * 0.98 + 0.12, 3.02, lz + k * 0.98 + 0.12]); }
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { B.matte(box(0.22, 0.02, 0.2), '#e8b030', lx - 2.3 + i * 0.38, 3.012, lz + s * 2.36); B.matte(box(0.2, 0.02, 0.22), '#e8b030', lx + s * 2.36, 3.012, lz - 2.3 + i * 0.38); }
    for (const [q, c] of [[1.25, '#3a2426'], [0.8, '#1c1014']]) B.matte(cyl(q, q, 0.014, 14), c, lx, 3.01 + (2 - q) * 0.006, lz);
    // 胴の板の継ぎ目とリベット、窓の枠、下からの焼け跡
    for (const [y, R] of [[4.62, 1.51], [5.02, 1.46], [5.98, 1.38]]) { B.metal(torus(R - 0.02, 0.035, 28), '#77646a', lx, y, lz, Math.PI / 2); for (let i = 0; i < 26; i++) { const a = i * TAU / 26; studs.push([lx + Math.cos(a) * (R + 0.005), y + 0.11, lz + Math.sin(a) * (R + 0.005)]); } }
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.5; B.matte(box(0.035, 1.6, 0.035), '#6a5458', lx + Math.cos(a) * 1.425, 5.2, lz + Math.sin(a) * 1.425, Math.sin(a) * 0.093, 0, -Math.cos(a) * 0.093); B.matte(torus(1.36, 0.02, 14, Math.PI / 2), '#8a3818', lx, 6, lz, 0, a, 0); }
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9, c = Math.cos(a) * 1.02, q = Math.sin(a) * 1.02; studs.push([lx + c, 6.9, lz + q]); }
    for (const a of [0.2, 0.8, 1.4]) { B.metal(torus(0.27, 0.075, 16).rotateY(Math.PI / 2 - a), '#8a6a50', lx + Math.cos(a) * 1.47, 5.4, lz + Math.sin(a) * 1.47); for (let k = 0; k < 6; k++) { const b = k * TAU / 6; studs.push([lx + Math.cos(a) * 1.52 - Math.sin(a) * Math.cos(b) * 0.28, 5.4 + Math.sin(b) * 0.28, lz + Math.sin(a) * 1.52 + Math.cos(a) * Math.cos(b) * 0.28]); } }
    for (let i = 0; i < 22; i++) { const a = i * TAU / 22 + r() * 0.2, h = 0.15 + r() * r() * 0.8; B.matte(box(0.09 + r() * 0.12, h, 0.02), i % 3 ? '#4a302c' : '#7a5040', lx + Math.cos(a) * (1.5 - h * 0.04), 4.42 + h / 2, lz + Math.sin(a) * (1.5 - h * 0.04), 0, Math.PI / 2 - a, 0); }
    B.metal(cyl(0.75, 1.05, 0.75, 16), '#4a3c42', lx, 3.95, lz); B.metal(torus(1.0, 0.07, 20), '#8a5a3a', lx, 3.65, lz, Math.PI / 2);
    group.add(bolts(studs));
  }
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78, c = Math.cos(a), s = Math.sin(a); B.metal(cyl(0.09, 0.09, 2.4, 8), '#c8c0b8', lx + c * 1.5, 4, lz + s * 1.5, s * 0.6, 0, -c * 0.6); B.metal(cyl(0.34, 0.42, 0.14, 10), '#d8a24a', lx + c * 2.1, 3.05, lz + s * 2.1); }
  B.paint(cyl(1.35, 1.5, 1.6, 22), '#d8ccbc', lx, 5.2, lz); B.paint(sph(1.35, 22), '#c85a24', lx, 6, lz); B.metal(torus(1.45, 0.12), '#d8a24a', lx, 4.5, lz, Math.PI / 2);
  for (const a of [0.2, 0.8, 1.4]) B.glow(sph(0.22, 10), '#ffd98a', lx + Math.cos(a) * 1.38, 5.4, lz + Math.sin(a) * 1.38, 0, 0, 0, 1.6);
  B.metal(cyl(0.03, 0.03, 1.6, 6), '#d0d0d8', lx, 7.8, lz); B.glow(sph(0.1, 8), '#ff4a4a', lx, 8.65, lz);
  for (let i = 0; i < 5; i++) B.metal(box(0.7, 0.05, 0.12), '#b0a8a0', lx + 0.3, 3.2 + i * 0.32, lz + 2.1 - i * 0.14);
  // 荷物と旗
  for (const [x, z, c] of [[40.6, 39.3, '#d8a24a'], [41.5, 39.4, '#5a8ab0'], [39.4, 40.6, '#c85038'], [40.9, 39.2, '#8a8690']]) B.soft(box(0.7, 0.7, 0.7), c, x, 3.6 + (c === '#8a8690' ? 0.7 : 0), z, 0, r() * 0.5, 0);
  // 赤い郵便ポスト(小ネタ)
  B.soft(cyl(0.3, 0.3, 0.85, 16), '#e0242a', 35.6, 4.45, 41.3); B.soft(sph(0.31, 14), '#e0242a', 35.6, 4.86, 41.3); B.matte(box(0.3, 0.05, 0.04), '#200808', 35.6, 4.68, 41.62); B.soft(box(0.34, 0.14, 0.03), '#f4ecd8', 35.6, 4.42, 41.6);
  rock(B, column(rng(64), 5.9, 0.8, (v) => 1.25 - v * 0.3 + (v > 0.9 ? 0.15 : 0), 16, 18), 35.6, GROUND, 41.2);
  // 道の中心の青緑の目じるしと、通信の皿
  for (let i = 0; i < 9; i++) B.glow(box(0.34, 0.014, 0.1), '#50f0e0', 39.4 - i * 0.85, 4.008, 43.5, 0, 0, 0, 1.2);
  for (let i = 0; i < 7; i++) B.glow(box(0.1, 0.014, 0.34), '#50f0e0', 31, 4.008, 40.8 - i * 0.85, 0, 0, 0, 1.2);
  for (const [x, z] of [[40.2, 40.2], [46.8, 40.2], [46.8, 46.8], [40.2, 46.8]]) { B.metal(cyl(0.05, 0.07, 0.9, 8), '#d0d0d8', x, 4.45, z); B.glow(sph(0.17, 12), '#40e8ff', x, 5, z, 0, 0, 0, 1.7); }
  { const x = 28, z = 45; rock(B, column(rng(63), 5.8, 0.85, (v) => 1.35 - ease(0, 0.4, v) * 0.55 + (v > 0.85 ? 0.2 : 0), 18, 20), x, GROUND, z); B.metal(cyl(0.08, 0.1, 1.2, 8), '#c8c8d0', x, 4.3, z); B.metal(new THREE.SphereGeometry(1.4, 22, 8, 0, TAU, 0, 0.85), '#e8f0f4', x, 6.1, z, Math.PI + 0.7, 0, -0.4); B.glow(sph(0.14, 10), '#40e8ff', x, 5.6, z, 0, 0, 0, 1.8); }
  // 道ぞいの灯りと管
  const P = [];
  for (const [x, y, z] of [[40.1, 4, 40.1], [46.9, 4, 40.1], [40.1, 4, 46.9], [46.9, 4, 46.9], [37, 4, 41.8], [33, 4, 39.8], [28.8, 4, 38], [33.2, 4, 35], [28.8, 4, 34.2]]) { lampPost(B, x, y, z); P.push([x + (x < 31 ? 0.9 : 0), y, z + (z < 45 ? 0.9 : -0.6), 3, '#ff9a40']); }
  for (let i = 0; i < 12; i++) B.metal(torus(0.2, 0.04, 14), '#b0705a', 28.7, 3.6, 34.5 + i * 0.85);
  B.metal(cyl(0.16, 0.16, 10.5, 10), '#a0604a', 28.7, 3.6, 39.6, Math.PI / 2);
  // 半分埋まった古い無人機
  B.metal(sph(0.55, 12), '#9aa0a8', 26.5, -1.7, 41); B.metal(box(2.4, 0.06, 0.3), '#5a6070', 26.5, -1.35, 41, 0, 0.5, 0.25);
  // 遠くの岩の塔
  [[24, 36, 7.5, 0], [22, 43, 5, 1], [33, 31, 4.5, 2], [37.5, 29, 6.5, 0], [47, 33, 5.5, 1], [25, 30, 6, 0], [49, 38, 3, 2], [26, 47, 3.5, 1], [44, 27, 8, 0], [23, 38, 3, 2], [38, 36, 3.4, 1], [35, 46, 2.6, 2]].forEach(([x, z, h, k]) => windRock(B, r, x, GROUND, z, k, h));
  // 道を支える、風にえぐられた岩の柱
  for (const [x, z] of [[34.5, 43.5], [38.5, 43.5], [31, 43.5], [31, 38.5], [31, 35]]) windRock(B, r, x, GROUND, z, 0, 5.8);
  for (let i = 0; i < 70; i++) { const x = 22 + r() * 32, z = 26 + r() * 27; if (x > 28 && x < 48 && z > 33 && z < 48) continue; windRock(B, r, x, GROUND - 0.1, z, 2, 0.5 + r() * r() * 1.6); }
  for (const [x, z, h, k] of [[37, 48.5, 2.8, 1], [34, 47, 1.6, 2], [41, 50, 2, 2], [33.5, 50, 3, 0]]) windRock(B, r, x, GROUND, z, k, h);
  B.flush(group); group.add(pools(P));
  // 回るパラボラ
  const D = bag(); D.metal(new THREE.SphereGeometry(1.1, 20, 8, 0, TAU, 0, 0.9), '#e8e4dc', 0, 0.95, 0, Math.PI - 0.8); D.metal(cyl(0.04, 0.04, 1, 6), '#d8a24a', 0, 0.5, 0.45, 0.8);
  const dish = new THREE.Group(); D.flush(dish); dish.position.set(46.2, 4.9, 37.4); group.add(dish);
  const M = bag(); M.metal(cyl(0.08, 0.12, 2.6, 8), '#8a7e86', 46.2, 3.6, 37.4); M.flush(group);
  // 吹き流し。嵐で激しくはためく
  const sock = []; const W = bag(); W.metal(cyl(0.05, 0.05, 2.2, 8), '#d0c8c0', 46.8, 5.1, 40.3); W.flush(group);
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.CylinderGeometry(0.24 - i * 0.026, 0.26 - i * 0.026, 0.3, 10, 1, true), std({ color: i % 2 ? '#f4f0e8' : '#ff5a2a', side: THREE.DoubleSide, emissive: C(i % 2 ? '#302820' : '#501004') })); m.rotation.z = Math.PI / 2; sock.push(m); group.add(m); }
  anim.push((t) => { dish.rotation.y = t * 0.5; sock.forEach((m, i) => { m.position.set(46.8 - 0.2 - i * 0.29, 6.15 + Math.sin(t * 9 - i) * 0.04 * i - i * 0.03, 40.3 + Math.sin(t * 7 - i * 0.8) * 0.06 * i); }); });
}
// 谷をまたぐ石の橋と、その下の水晶
function bridgeZone(group, r) {
  const B = bag(), col = '#8a3c2c';
  for (let i = 0; i < 16; i++) {
    const z = 22.38 + i * 0.75, q = Math.sin((i / 15) * Math.PI), h = 0.9 - q * 0.3, y = 2.5 + q * 0.12, cut = -0.9 + r() * 1.8, w = 1.7 + r() * 0.2;
    // 1 段を 2 個に割って、目地をずらす
    for (const [x0, x1] of [[-w, cut - 0.03], [cut + 0.03, w]]) rock(B, slab(x1 - x0, h + r() * 0.06, 0.7, 0.09, 4), 31 + (x0 + x1) / 2, y - r() * 0.04, z, (r() - 0.5) * 0.03, i % 2 ? '#e8d4cc' : '#fff0e4');
  }
  for (const z of [22.6, 28, 33.4]) { windRock(B, r, 31, GROUND, z, 0, 4.5); for (const s of [-1.6, 1.6]) windRock(B, r, 31 + s, GROUND, z + 0.6, 2, 1); }
  for (const [a, b] of [[22.6, 28], [28, 33.4]]) { const R = (b - a) / 2 - 0.4; for (const x of [29.6, 32.4]) { const cy = GROUND + 4.3 - R, n = 11; for (let k = 0; k < n; k++) { const an = ((k + 0.5) / n) * Math.PI; rock(B, slab(Math.PI * R / n - 0.05, 0.62, 0.66, 0.1, 3).rotateZ(an - Math.PI / 2), x, cy + Math.sin(an) * R, (a + b) / 2 + Math.cos(an) * R, Math.PI / 2, k % 2 ? '#ffe8d8' : '#d8c0bc'); } } }
  for (const x of [29.4, 32.6]) for (let i = 0; i < 6; i++) B.glow(sph(0.07, 8), '#7ae8ff', x, 3.05, 23.5 + i * 1.8);
  for (let i = 0; i < 26; i++) { const x = 22 + r() * 18, z = 22.5 + r() * 11; if (Math.abs(x - 31) < 2.2) continue; crystals(B, r, x, GROUND, z, ['#ff7ac8', '#7ae8ff', '#c88aff'][i % 3], 5, 1.1 + r()); }
  [[37, 20, 6.8, 0], [39, 26, 4, 1], [23, 27, 4.2, 2], [35.5, 14, 7.5, 0], [27, 25.5, 2.5, 1]].forEach(([x, z, h, k]) => windRock(B, r, x, GROUND, z, k, h));
  B.flush(group);
}
// ---- 場面 3: 重力の弱い谷 ----
function moonZone(group, anim, r) {
  const B = bag(), P = [];
  for (const [x, y, z, c] of [[28.2, 4, 16.3, '#7ae8ff'], [33.8, 4, 16.3, '#7ae8ff'], [33.8, 4, 21.8, '#ffb347'], [22.3, 4, 16.7, '#c88aff'], [27.7, 4, 16.7, '#c88aff'], [7.3, 5, 13.3, '#ffb347'], [15.8, 5, 13.3, '#ffb347'], [7.3, 5, 24.7, '#7ae8ff'], [15.8, 5, 24.7, '#c88aff'], [15.8, 5, 21.3, '#c88aff'], [15.8, 5, 16.7, '#c88aff']]) { lampPost(B, x, y, z, c, 0.7); P.push([x + (x > 15 && x < 16 ? -0.8 : 0.3), y, z + 0.3, 2.6, c]); }
  for (const q of [[28, 16, 6, 6, 4], [22, 17, 6, 4, 4], [7, 13, 9, 12, 5]]) scaffold(B, ...q);
  // 丸い部屋と連絡の管
  const rooms = [[3.4, 15.5, 4.6, 2.1], [2.6, 21.5, 3.4, 1.5], [5, 27, 1.6, 1.9], [11.5, 28.4, 0.6, 2.3], [17, 27.6, 0.2, 1.4]];
  rooms.forEach(([x, z, y, R], i) => {
    B.paint(sph(R, 22), '#c4bab4', x, y, z);
    // 板の継ぎ目、窓の枠、軒下にもれる光、脚の足元の砂
    for (const el of [0.62, 1.05, -0.45]) B.metal(torus(R * Math.cos(el), 0.028, 26), '#6c5c64', x, y + R * Math.sin(el), z, Math.PI / 2);
    for (let k = 0; k < 9; k++) B.metal(torus(R, 0.022, 8, Math.PI / 2 - 0.15), '#6c5c64', x, y, z, 0, k * TAU / 9 + 0.1, 0);
    for (const a of [-0.3, 0.35, 1, 1.65]) B.metal(torus(R * 0.165, R * 0.045, 12).rotateY(Math.PI / 2 - a), '#8a5a48', x + Math.cos(a) * R * 0.97, y + R * 0.35, z + Math.sin(a) * R * 0.97);
    B.glow(torus(R * 0.99, 0.035, 26), '#ffb860', x, y - R * 0.17, z, Math.PI / 2, 0, 0, 1.3);
    P.push([x, GROUND, z, R * 3.4, '#ff9a40']);
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5, fx_ = x + Math.cos(a) * R * 0.6, fz = z + Math.sin(a) * R * 0.6; B.paint(cyl(0.3, 0.4, 0.3, 8), '#8a6a60', fx_, GROUND + 0.1, fz); for (let j = 0; j < 2; j++) { const q = 0.3 + r() * 0.25; rock(B, lump(r, q, 0, 0.42), fx_ + (j ? 0.45 : -0.4), GROUND + 0.02, fz + (r() - 0.5) * 0.6, r() * TAU, '#e8b8a8'); } }
     B.metal(torus(R * 1.01, R * 0.09, 36), '#e8782c', x, y, z, Math.PI / 2); B.metal(cyl(R * 0.55, R * 0.7, R * 0.4, 16), '#6a708c', x, y - R * 0.95, z);
    for (const a of [-0.3, 0.35, 1, 1.65]) B.glow(sph(R * 0.15, 10), '#ffd98a', x + Math.cos(a) * R * 0.9, y + R * 0.34, z + Math.sin(a) * R * 0.9, 0, 0, 0, 1.5);
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; B.metal(cyl(0.11, 0.14, y - R * 0.6 - GROUND, 8), '#8a92ac', x + Math.cos(a) * R * 0.6, (y - R * 0.6 + GROUND) / 2, z + Math.sin(a) * R * 0.6); }
    if (i % 2 === 0) { B.metal(cyl(0.04, 0.04, 1.4, 6), '#d0d0d8', x, y + R + 0.6, z); B.glow(sph(0.13, 8), '#ff5a5a', x, y + R + 1.35, z); }
    P.push([x, y + R + 0.02, z, 0.1, '#000000']);
    const n = rooms[i + 1]; if (!n) return;
    const a = new THREE.Vector3(x, y, z), b = new THREE.Vector3(n[0], n[2], n[1]), len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    B.metal(cyl(0.45, 0.45, len, 14).applyQuaternion(q), '#aab4cc', mid.x, mid.y, mid.z);
    for (let k = 1; k < 4; k++) { const m = a.clone().lerp(b, k / 4); B.metal(torus(0.48, 0.09, 16).rotateX(Math.PI / 2).applyQuaternion(q), '#4a5274', m.x, m.y, m.z); }
  });
  // 噴気孔への案内の矢印
  for (const x of [26.4, 24.8, 23.2]) { for (const s of [-1, 1]) P.push([x, 4.01, 19 + s * 0.3, 0.6, '#60ffe0']); B.glow(box(0.5, 0.02, 0.1), '#60ffe0', x, 4.012, 18.75, 0, 0.7, 0); B.glow(box(0.5, 0.02, 0.1), '#60ffe0', x, 4.012, 19.25, 0, -0.7, 0); }
  // 着く側の大きな的
  for (const R of [1.1, 2.1]) B.glow(torus(R, 0.05, 48), '#ffc040', 12, 5.02, 19, Math.PI / 2, 0, 0, 1.2);
  // クレーターの縁
  for (const [x, z, R] of [[3, 18, 2.2], [1, 27, 3], [20, 27.5, 1.8], [20.5, 11, 2.4], [26, 25, 1.4], [3, 9, 1.6]]) { B.matte(torus(R, R * 0.22, 18), '#6a5286', x, GROUND, z, Math.PI / 2); crystals(B, r, x, GROUND, z, '#a878ff', 6, R * 0.8); P.push([x, GROUND, z, R * 3.2, '#8a50ff']); }
  for (const [x, z, h] of [[10, 9, 6], [18, 9.5, 5], [-3, 21, 6]]) hoodoo(B, r, x, z, h, '#c4bcd0');
  for (let i = 0; i < 40; i++) { const x = 1 + r() * 28, z = 8 + r() * 24; if (x > 6 && x < 29 && z > 12 && z < 26) continue; rocks(B, r, x, GROUND, z, 2, 1.6, '#c4bcd0', 1); }
  // 古い探査機と旗
  B.metal(box(0.8, 0.45, 0.6), '#d8b060', 8, 5.55, 14); for (const s of [-1, 1]) { B.metal(box(0.9, 0.04, 0.55), '#3a5a9a', 8 + s * 0.9, 5.65, 14, 0, 0, s * 0.15); B.metal(cyl(0.03, 0.03, 0.5, 6), '#d0d0d8', 8 + s * 0.3, 5.2, 14.2); }
  B.metal(cyl(0.02, 0.02, 0.8, 6), '#e0e0e8', 8, 6.2, 14); B.glow(sph(0.08, 8), '#ff5a5a', 8, 6.65, 14);
  B.metal(cyl(0.025, 0.025, 1.5, 6), '#e8e8f0', 14.8, 5.75, 14.2); B.soft(box(0.75, 0.45, 0.03), '#5ac8e8', 15.2, 6.25, 14.2); B.soft(sph(0.1, 10), '#f8f8ff', 15.2, 6.25, 14.23);
  for (let i = 0; i < 16; i++) B.matte(cyl(0.09, 0.09, 0.01, 10), '#4a3460', 9.4 + i * 0.22 + (i % 2) * 0.12, 5.006, 15.2 + i * 0.12 + (i % 2) * 0.2);
  // 着く広場の黄色い縁取りと、荷物と操作台
  for (let i = 0; i < 22; i++) { B.glow(box(0.34, 0.012, 0.12), '#ffc040', 8 + i * 0.34 * 1.04, 5.008, 24.1, 0, 0.8, 0, 0.8); B.glow(box(0.34, 0.012, 0.12), '#ffc040', 7.9, 5.008, 14 + i * 0.44, 0, 0.8, 0, 0.8); }
  for (const [x, z, k, c] of [[7.7, 14.3, 1, '#e8782c'], [8.3, 15.1, 0.65, '#3aa8c8'], [7.7, 23.9, 1.1, '#3aa8c8'], [8.7, 24.3, 0.75, '#e8782c'], [15.3, 24.2, 1, '#d8d4e0']]) { B.soft(box(0.7 * k, 0.6 * k, 0.7 * k), c, x, 5 + 0.3 * k, z, 0, k, 0); B.metal(box(0.76 * k, 0.07, 0.76 * k), '#3a4260', x, 5 + 0.45 * k, z, 0, k, 0); }
  for (const [x, z] of [[11.2, 24.4], [15.3, 14]]) { B.metal(box(0.7, 0.6, 0.35), '#6a708c', x, 5.3, z); B.glow(box(0.55, 0.3, 0.05), '#60f0ff', x, 5.7, z + 0.06, -0.5, 0, 0); P.push([x, 5.01, z + 0.5, 1.6, '#40c0ff']); }
  for (const [x, y, z, k, c] of [[13, 6.4, 28.5, 0.8, '#60ffd8'], [20, 7, 12.5, 0.9, '#c88aff']]) { rock(B, column(rng(90 + k * 10), k * 1.9, k, (v) => 0.12 + v * 0.95, 14, 10), x, y - k * 1.7, z, 1, '#b8a0d0'); P.push([x, y + 0.22, z, k * 2.6, c]); crystals(B, r, x, y + 0.2, z, c, 5, k * 0.9); }
  B.flush(group); group.add(pools(P));
  // ゆっくり漂う小石。重力が弱いしるし
  const n = 22, im = new THREE.InstancedMesh(lump(rng(77), 0.13, 1, 0.8), std({ color: '#b07a58', emissive: C('#20100c') }), n), o = new THREE.Object3D(), q = [...Array(n)].map(() => [8 + r() * 20, r() * 3.4, 13 + r() * 12, r() * TAU, 0.4 + r()]);
  im.frustumCulled = false; group.add(fx(im));
  anim.push((t) => { q.forEach((p, i) => { o.position.set(p[0], 5.4 + ((p[1] + t * 0.12 * p[4]) % 3.4), p[2] + Math.sin(t * 0.4 + p[3]) * 0.3); o.rotation.set(t * p[4] * 0.6, p[3], 0); o.scale.setScalar(p[4] * Math.min(1, (3.4 - ((p[1] + t * 0.12 * p[4]) % 3.4)))); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
}
// ---- 場面 4: 氷の洞窟 ----
function caveZone(group, anim, r) {
  const B = bag(), P = [];
  // 氷の滑り道の入口の氷の門
  for (const q of [-1, 1]) B.ice(column(r, 8.5, 0.85, (v) => 1.25 - v * 0.5, 20, 22), '#4a86c8', 11 + q * 3.1, GROUND, 11.4);
  { const g = new THREE.TorusGeometry(3.1, 0.55, 14, 40, Math.PI), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), d = 0.17 * NS(X * 2.4, Y * 2.4, Z * 3); p.setXYZ(i, X + n.getX(i) * d, Y + n.getY(i) * d, Z + n.getZ(i) * d); }
    g.computeVertexNormals(); B.ice(g, '#5a9ad8', 11, 6.4, 11.4); }
  for (let i = 0; i < 26; i++) { const a = 0.25 + i * 0.105 + r() * 0.06; icicle(B, r, 11 + Math.cos(a) * 3, 6.15 + Math.sin(a) * 2.75, 11.6 + (r() - 0.5) * 0.4, 0.2 + r() * r() * 1.3, 0.07 + r() * 0.08); }
  // 滑り道の支えと水晶
  for (const [x, y, z] of [[11, 3.9, 9.4], [12.6, 2.9, 6.6], [11, 1.9, 3.4]]) { B.ice(column(r, y - GROUND, 0.65, (v) => 1.35 - v * 0.6 + (v > 0.85 ? 0.3 : 0), 16, 12), '#3a72b0', x, GROUND, z); }
  for (const [x, z, c] of [[14.6, 8, '#60e8ff'], [8.2, 6, '#a080ff'], [14, 3, '#60e8ff'], [7, 2, '#60e8ff'], [15.5, -2, '#a080ff']]) crystals(B, r, x, GROUND, z, c, 6, 2.4);
  // 奥の氷の壁(北)。ひだの寄った氷の柱と、うしろでゆらぐ光
  for (let i = 0; i < 15; i++) { const x = 2.3 + i * 0.85, h = 3.6 + r() * 2.4; B.ice(column(r, h - GROUND, 0.45 + r() * 0.3, (v) => 1.3 - v * 0.75, 18, 18), ['#1e5490', '#3a80bc', '#17406e'][i % 3], x, GROUND, -13 - r() * 0.6); }
  group.add(fx(mesh(new THREE.PlaneGeometry(14.5, 7), new THREE.ShaderMaterial({ uniforms: air, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float time;varying vec2 u;void main(){float x=u.x*22.;float a=sin(x+sin(u.y*5.+time*.7)*1.6+time*.4)*sin(x*.43-time*.3+u.y*3.);float e=smoothstep(0.,.15,u.x)*smoothstep(1.,.85,u.x)*smoothstep(1.,.4,u.y);gl_FragColor=vec4(vec3(.05,.35,.6)*(.25+pow(abs(a),2.)*1.2)*e,1.);}' }), 8.3, 0.6, -13.9)));
  for (let i = 0; i < 9; i++) { const x = 2.6 + i * 1.4 + r() * 0.4; crystals(B, r, x, 1.5, -12.25, ['#50e0ff', '#80a0ff', '#60ffd8'][i % 3], 4, 0.6 + r() * 0.9); P.push([x, 1.5, -11.3, 2.4, '#30a0ff']); }
  // 壁の上の氷のひさしと、長さのそろわないつらら
  for (let i = 0; i < 14; i++) { const x = 2.4 + i * 0.9 + (r() - 0.5) * 0.3, g = smooth(lump(r, 0.8 + r() * 0.3, 2, 0.42)).scale(1.4, 0.72, 0.95); B.snow(g, ['#d4ecfc', '#c4e2f8', '#e4f4fe'][i % 3], x, 5.08 + r() * 0.16, -12.7, 0, (r() - 0.5) * 0.5, 0); }
  for (let i = 0; i < 22; i++) { const h = 0.25 + r() * r() * 1.1; icicle(B, r, 2.3 + i * 0.57 + (r() - 0.5) * 0.2, 5.02, -11.78 - r() * 0.16, h, 0.05 + h * 0.07); }
  { const q = rng(91), n = 90, im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: C('#ffffff').multiplyScalar(2.2) }), n), o = new THREE.Object3D();
    const list = [...Array(n)].map(() => [2.3 + q() * 12.4, 5.38 + q() * 0.3, -12.7 + q() * 0.85, q() * TAU]);
    im.frustumCulled = false; group.add(fx(im));
    anim.push((t) => { list.forEach(([x, y, z, k], i) => { o.position.set(x, y, z); o.scale.setScalar(0.004 + 0.04 * Math.max(0, Math.sin(t * 2.2 + k * 7)) ** 6); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }); }
  for (let i = 0; i < 44; i++) { const x = 2.2 + r() * 12, h = 0.2 + r() * r() * 1.9; icicle(B, r, x, 4.95, -12.15 + (r() - 0.5) * 0.45, h, 0.06 + h * 0.07); }
  // 東と西の柱
  for (const [x, z, h] of [[14.8, -11, 3.6], [16.2, -13, 4.6], [15.2, -7.5, 2.6], [14.7, -4.5, 1.8]]) { B.ice(column(r, h - GROUND, 0.55, (v) => 1.3 - v * 1.1, 16, 16), '#3a78b0', x, GROUND, z); crystals(B, r, x, GROUND, z + 1, '#60e8ff', 5, 1.6); }
  for (let i = 0; i < 60; i++) { const x = -1 + r() * 20, z = -16 + r() * 26; if (x > 1.5 && x < 14.5 && z > -12.5 && z < 12) continue; rocks(B, r, x, GROUND, z, 2, 1.4, '#8ca8d0', 0.9); }
  // 床を支える氷の柱
  for (const [x, z] of [[13.7, -0.3], [13.7, -4], [13.7, -8], [13.7, -11.6], [10.6, -0.3], [6.5, -0.3], [2.4, -0.3], [2.4, -4], [2.4, -8]]) { B.ice(column(r, 3.2, 0.55, (v) => 1.2 - Math.sin(v * Math.PI) * 0.45 + v * 0.25, 16, 14), '#4a92cc', x, -2.1, z); for (let k = 0; k < 4; k++) icicle(B, r, x + 0.45 + r() * 0.2, 0.85, z - 0.55 + k * 0.35, 0.3 + r() * r() * 1.4, 0.07 + r() * 0.06); }
  // 採掘機。氷を掘るやぐらと回るドリル
  const mx = -0.4, mz = -2.6;
  for (const s of [-1.3, 1.3]) { B.metal(box(4.2, 0.8, 0.7), '#3a3a50', mx, -1.55, mz + s); for (let i = 0; i < 5; i++) B.metal(cyl(0.36, 0.36, 0.76, 12), '#8a92ac', mx - 1.6 + i * 0.8, -1.55, mz + s, Math.PI / 2); }
  B.paint(box(3.8, 1.3, 2.2), '#d88a1c', mx + 0.2, -0.45, mz); B.paint(box(1.3, 1.3, 1.6), '#dca032', mx + 1.2, 0.85, mz); B.glow(box(0.9, 0.55, 0.05), '#fff0b0', mx + 1.2, 1, mz + 0.82, 0, 0, 0, 1.4); B.glow(box(0.05, 0.55, 1), '#fff0b0', mx + 1.87, 1, mz, 0, 0, 0, 1.4);
  for (const [a, b] of [[-1.7, -0.85], [-0.1, -0.85], [-1.7, 0.85], [-0.1, 0.85]]) B.metal(cyl(0.1, 0.1, 6.2, 8), '#f0b838', mx + a, 3.3, mz + b);
  for (let y = 1; y < 6.5; y += 1.3) { for (const b of [-0.85, 0.85]) B.metal(box(2.05, 0.09, 0.09), '#f0b838', mx - 0.9, y, mz + b, 0, 0, (y * 10 % 2 < 1 ? 1 : -1) * 0.55); for (const a of [-1.7, -0.1]) B.metal(box(0.09, 0.09, 1.7), '#f0b838', mx + a, y + 0.4, mz); }
  B.paint(box(2, 0.4, 2.1), '#b85a24', mx - 0.9, 6.5, mz); B.matte(box(1.35, 0.03, 1.45), '#3a2a2c', mx - 0.9, 6.71, mz);
  for (let i = 0; i < 6; i++) B.metal(box(1.3, 0.05, 0.07), '#8a8088', mx - 0.9, 6.73, mz - 0.6 + i * 0.24);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.metal(cyl(0.05, 0.05, 0.3, 6), '#d8ccc0', mx - 0.9 + a * 0.9, 6.85, mz + b * 0.95);
  for (const b of [-0.95, 0.95]) B.metal(box(1.85, 0.05, 0.05), '#f0c050', mx - 0.9, 6.98, mz + b); B.glow(sph(0.22, 10), '#ff5a3a', mx - 0.9, 6.95, mz);
  for (let i = 0; i < 6; i++) B.glow(sph(0.1, 8), '#fff0b0', mx - 1.8 + i * 0.35, 6.25, mz + 1.08);
  const drill = bag(); drill.metal(cyl(0.16, 0.16, 5, 10), '#c8ccd8', 0, 2.6, 0); drill.metal(cone(0.7, 1.6, 12), '#d8d0c8', 0, -0.6, 0, Math.PI, 0, 0); for (let i = 0; i < 26; i++) { const a = i * 0.8; drill.metal(box(0.62, 0.09, 0.3), '#f08030', Math.cos(a) * 0.3, 0.1 + i * 0.17, Math.sin(a) * 0.3, 0, -a, 0.25); }
  const dg = drill.flush(new THREE.Group()); dg.position.set(mx - 0.9, -0.6, mz); group.add(dg);
  const ore = [...Array(7)].map(() => { const g = new THREE.OctahedronGeometry(0.3); const m = mesh(g, std({ color: '#bff0ff', emissive: C('#1a6a90'), flatShading: true })); group.add(m); return m; });
  B.metal(box(4.4, 0.2, 0.9), '#4a5274', mx - 0.4, 0.1, mz + 2.4); for (let i = 0; i < 3; i++) B.metal(cyl(0.1, 0.12, 2.1, 8), '#8a92ac', mx - 2.2 + i * 1.8, -1, mz + 2.4);
  anim.push((t) => { dg.rotation.y = t * 5; dg.position.y = -0.6 + Math.sin(t * 2) * 0.15; ore.forEach((m, i) => { const k = (t * 0.18 + i / 7) % 1; m.position.set(mx - 2.4 + k * 4, 0.45, mz + 2.4); m.rotation.set(i, i * 2, 0); }); });
  P.push([mx - 0.9, -1.98, mz, 5, '#ffa030']);
  // マフラーを巻いた氷の雪だるま(小ネタ)
  const sx = 12.6, sz = -10.6;
  B.soft(sph(0.55, 18), '#eefaff', sx, 2, sz); B.soft(sph(0.38, 16), '#eefaff', sx, 2.82, sz); B.soft(torus(0.32, 0.1, 18), '#ff3a3a', sx, 2.52, sz, Math.PI / 2); B.soft(box(0.16, 0.55, 0.08), '#ff3a3a', sx + 0.16, 2.26, sz + 0.44, -0.25, 0, 0.1);
  for (const s of [-1, 1]) B.matte(sph(0.05, 8), '#101828', sx + 0.05 + s * 0.13 + 0.12, 2.92, sz + 0.34 - s * 0.05); B.soft(cone(0.07, 0.34, 8), '#ff9020', sx + 0.24, 2.8, sz + 0.48, Math.PI / 2, 0.45, 0); B.metal(cyl(0.2, 0.24, 0.26, 14), '#5a8ab0', sx, 3.26, sz, 0, 0, 0.18);
  B.flush(group); group.add(pools(P));
  // 洞窟の光の粒
  const n = 90, im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.045), new THREE.MeshBasicMaterial({ color: C('#a0f0ff').multiplyScalar(2) }), n), o = new THREE.Object3D(), q = [...Array(n)].map(() => [2 + r() * 12, r() * 4, -12 + r() * 16, r() * TAU]);
  im.frustumCulled = false; group.add(fx(im));
  anim.push((t) => { q.forEach((p, i) => { o.position.set(p[0] + Math.sin(t * 0.5 + p[3]) * 0.4, 1.7 + p[1] + Math.sin(t * 0.8 + p[3] * 2) * 0.3, p[2]); o.scale.setScalar(0.5 + Math.abs(Math.sin(t * 2 + p[3]))); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
}
// ---- 場面 5・6: 夜明けの高台と太陽の板 ----
function dawnZone(group, anim, r, world) {
  const B = bag(), P = [];
  for (const [x, z] of [[1.7, -7.3], [-4.7, -7.3], [-4.7, -11.7], [1.7, -11.7]]) { lampPost(B, x, 7, z, '#8ad8ff', 0.8); P.push([x, 7, z + 0.4, 2.2, '#60b0ff']); }
  scaffold(B, -5, -12, 7, 5, 7, '#9a8a9a');
  // 庭づくりの大きなロボット。土の箱を高台へ差し出す
  const gx = -2.2, gz = -16, W1 = '#f2e8dc', O = '#e8782c', D = '#4a4660';
  const rivets = [], P2 = (g, c, x, y, z, rx, ry, rz) => B.paint(g, c, x, y, z, rx, ry, rz);
  for (const s of [-1.25, 1.25]) {
    // 無限軌道の足、ひざの丸い関節、ももの覆い
    P2(slab(1.35, 0.8, 2.4, 0.38), D, gx + s, -1.6, gz);
    for (let k = 0; k < 8; k++) B.metal(slab(1.5, 0.12, 0.18, 0.05), '#2a2838', gx + s, -1.17, gz - 1.05 + k * 0.3);
    for (const q of [-0.7, 0, 0.7]) B.metal(cyl(0.26, 0.26, 1.46, 16), '#9a9cb0', gx + s, -1.62, gz + q, 0, 0, Math.PI / 2);
    B.metal(cyl(0.3, 0.36, 3.8, 18), '#a8aec0', gx + s, 0.4, gz); for (const y of [-0.6, 0.5, 1.6]) B.metal(torus(0.36, 0.06, 20), '#d8b060', gx + s, y, gz, Math.PI / 2);
    P2(sph(0.6, 24), O, gx + s, 2.4, gz); P2(slab(0.95, 3, 1.05, 0.36), W1, gx + s * 0.95, 4, gz);
    for (const y of [2.9, 5.1]) for (const q of [-0.26, 0.26]) rivets.push([gx + s * 0.95 + q, y, gz + 0.54]);
  }
  P2(slab(3.6, 0.95, 1.9, 0.4), D, gx, 5.7, gz); P2(slab(4.05, 2.75, 2.25, 0.6), W1, gx, 7.4, gz); P2(slab(4.14, 0.52, 2.34, 0.24), O, gx, 6.55, gz);
  for (const x of [-1.6, -1.1, 1.1, 1.6]) for (const y of [7.2, 8.35]) rivets.push([gx + x, y, gz + 1.14]);
  for (let k = 0; k < 4; k++) B.metal(slab(0.6, 0.07, 0.08, 0.03), '#4a4660', gx - 1.35, 7.55 + k * 0.17, gz + 1.13);
  B.metal(torus(0.66, 0.1, 36), '#d8b060', gx, 7.7, gz + 1.12); B.glow(torus(0.52, 0.07, 36), '#60ffd0', gx, 7.7, gz + 1.15, 0, 0, 0, 1.6); B.paint(sph(0.34, 18), '#58d048', gx, 7.7, gz + 1.08);
  P2(cyl(0.6, 0.75, 0.5, 20), D, gx, 8.95, gz);
  P2(slab(2.45, 1.55, 2.2, 0.68), W1, gx, 9.7, gz); P2(sph(1.15, 32).scale(1.02, 0.55, 0.95), O, gx, 10.42, gz);
  P2(slab(1.95, 0.9, 0.3, 0.14), '#e8b860', gx, 9.62, gz + 1.05); B.metal(slab(1.75, 0.72, 0.3, 0.13), '#10182c', gx, 9.62, gz + 1.1);
  // やさしい目。丸い光と、上の光の点。ほおの明かり
  for (const q of [-0.42, 0.42]) { B.glow(sph(0.2, 18).scale(1, 1.1, 0.4), '#80f0ff', gx + q, 9.66, gz + 1.27, 0, 0, 0, 1.5); B.glow(sph(0.055, 8), '#ffffff', gx + q + 0.08, 9.75, gz + 1.37, 0, 0, 0, 2.4); B.glow(sph(0.1, 10).scale(1.4, 0.7, 0.3), '#ff8aa0', gx + q * 1.8, 9.3, gz + 1.27, 0, 0, 0, 0.8); }
  B.glow(torus(0.2, 0.028, 20, Math.PI * 0.7), '#80f0ff', gx, 9.5, gz + 1.27, 0, 0, Math.PI * 1.15, 1.2);
  for (const q of [-1, 1]) { B.metal(cyl(0.3, 0.3, 0.22, 20), '#d8b060', gx + q * 1.27, 9.7, gz, 0, 0, Math.PI / 2); P2(sph(0.17, 12), O, gx + q * 1.4, 9.7, gz); }
  B.metal(cyl(0.04, 0.04, 1, 6), '#d0d0d8', gx, 11.45, gz); B.glow(sph(0.16, 10), '#ffb040', gx, 12, gz);
  for (const s of [-1, 1]) {
    P2(sph(0.68, 24), O, gx + s * 2.35, 8.3, gz); B.metal(cyl(0.26, 0.26, 2.2, 14), '#a8aec0', gx + s * 2.6, 7.4, gz + 0.7, -0.75, 0, 0);
    for (let k = -2; k <= 2; k++) B.metal(torus(0.3, 0.055, 18), '#4a4660', gx + s * 2.6, 7.4 - k * 0.22, gz + 0.7 + k * 0.205, Math.PI / 2 - 0.75);
    P2(sph(0.44, 18), D, gx + s * 2.6, 6.7, gz + 1.5); P2(slab(0.68, 0.68, 2, 0.26), W1, gx + s * 2.5, 7.1, gz + 2.3, -0.4, 0, 0);
    P2(slab(0.3, 0.75, 0.65, 0.12), O, gx + s * 2.2, 7.4, gz + 3.25); for (let k = 0; k < 3; k++) P2(slab(0.24, 0.18, 0.55, 0.08), D, gx + s * 2.16, 7.15 + k * 0.24, gz + 3.6);
  }
  group.add(bolts(rivets));
  B.soft(box(4.5, 0.55, 1.3), '#c8704a', gx, 7.6, gz + 3.4); B.matte(box(4.3, 0.12, 1.1), '#3a2024', gx, 7.9, gz + 3.4);
  for (let i = 0; i < 9; i++) { const x = gx - 1.8 + i * 0.45; B.matte(cyl(0.03, 0.04, 0.35, 6), '#48a838', x, 8.1, gz + 3.4); for (const s of [-1, 1]) B.soft(sph(0.16, 8).scale(1.3, 0.4, 0.8), '#7ae058', x + s * 0.13, 8.3 + (i % 3) * 0.08, gz + 3.4, 0, 0, s * 0.5); }
  P.push([gx, -1.98, gz, 6, '#60d0ff']);
  // 湯気の噴き出し口の管
  for (let i = 0; i < 4; i++) B.metal(cyl(0.14, 0.14, 6, 10), '#b08070', 1.75, 4, -11.4 + i * 1.1); for (let i = 0; i < 5; i++) B.metal(torus(0.2, 0.05, 12), '#d8a24a', 1.75, 2.2 + i, -11.4 + 1.1, Math.PI / 2);
  // 板の支柱
  for (let i = 0; i < 5; i++) { const x = -6.5 - 3 * i, y = 7 + 2 * (-5 - x) / 15; for (const z of [-11.35, -8.05]) { B.metal(cyl(0.14, 0.2, y - 0.9 - GROUND, 8), '#8a86a0', x, (y - 0.9 + GROUND) / 2, z); B.glow(sph(0.1, 8), '#60d0ff', x, y - 0.8, z); } B.metal(box(0.12, 0.12, 3.3), '#8a86a0', x, y - 1.1, -9.7); footing(B, r, x, -9.7); for (const z of [-11.35, -8.05]) for (const h of [GROUND + 2.2, y - 2.2]) { B.metal(cyl(0.24, 0.24, 0.16, 8), '#8a5a44', x, h, z); B.metal(cyl(0.2, 0.2, 0.3, 8), '#5a5660', x, h - 0.2, z); } }
  for (const [x, z, h] of [[-12, -17, 6], [-18, -2, 6.5], [-9, -20, 10.5], [-15, 1, 4.5], [-5, 0, 3.5]]) hoodoo(B, r, x, z, h, '#e8dcd8');
  // 遠くの砂地の岩と低い尾根。まとまりで置き、半分砂に埋める
  for (let i = 0; i < 9; i++) { const x = -46 + r() * 46, z = -46 + r() * 26; for (let k = 0; k < 4; k++) { const q = (k ? 0.3 : 1.3) + r() * 0.5; rock(B, lump(r, q, k ? 0 : 1, 0.5), x + (k ? (r() - 0.5) * 4.5 : 0), GROUND - q * 0.04, z + (k ? (r() - 0.5) * 3 : 0), r() * TAU, '#e8dcd8'); } }
  for (const [x, z, h] of [[-30, -30, 1.6], [-14, -34, 2.2], [-42, -24, 1.4], [-4, -28, 1.8]]) windRock(B, r, x, GROUND, z, 2, h);
  for (let i = 0; i < 50; i++) { const x = -22 + r() * 24, z = -22 + r() * 24; if (x < 2 && z > -13 && z < -6) continue; rocks(B, r, x, GROUND, z, 2, 1.5, '#e8dcd8', 0.9); }
  B.flush(group); group.add(pools(P));
  // 水やり係のロボット。寝ていて、玉が来ると起きる(小ネタ)
  const bot = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  { const R = bag(); R.soft(box(0.7, 0.6, 0.55), '#f0e4d0', 0, 0.55, 0); for (const s of [-1, 1]) R.metal(cyl(0.16, 0.16, 0.2, 12), '#4a4050', s * 0.33, 0.16, 0, 0, 0, Math.PI / 2);
    R.metal(cyl(0.18, 0.2, 0.36, 14), '#3aa8c8', 0.55, 0.55, 0.3); R.metal(cyl(0.035, 0.05, 0.45, 8), '#3aa8c8', 0.82, 0.66, 0.3, 0, 0, -1); R.metal(torus(0.16, 0.03, 14, Math.PI), '#3aa8c8', 0.55, 0.73, 0.3); R.flush(body);
    const H = bag(); H.soft(box(0.56, 0.38, 0.42), '#f0e4d0', 0, 0.2, 0); H.metal(box(0.44, 0.22, 0.04), '#202838', 0, 0.2, 0.22); H.metal(cyl(0.015, 0.015, 0.25, 6), '#c0c0c8', 0, 0.5, 0); H.glow(sph(0.06, 8), '#ffb040', 0, 0.64, 0); H.flush(head); }
  const eyes = [-0.1, 0.1].map((x) => { const e = fx(new THREE.Mesh(sph(0.055, 10), new THREE.MeshBasicMaterial({ color: C('#60ffd0').multiplyScalar(2.2) }))); e.position.set(x, 0.2, 0.25); head.add(e); return e; });
  head.position.y = 0.86; bot.add(body, head); bot.position.set(-2.6, 7, -12.45); bot.scale.setScalar(1.15); group.add(bot);
  const zz = [0, 1, 2].map(() => { const g = bag(); g.glow(box(0.22, 0.045, 0.02), '#d0e8ff', 0, 0.1, 0); g.glow(box(0.27, 0.045, 0.02), '#d0e8ff', 0, 0, 0, 0, 0, 0.72); g.glow(box(0.22, 0.045, 0.02), '#d0e8ff', 0, -0.1, 0); const o = g.flush(new THREE.Group()); o.rotation.y = 0.78; group.add(o); return o; });
  let up = 0;
  anim.push((t, w) => {
    const b = w.ball, near = b.y > 6.5 && b.x < 1.5 && b.z < -5;
    up += ((near || up > 0.9 ? 1 : 0) - up) * 0.06;
    head.rotation.x = (1 - up) * 0.55; for (const e of eyes) e.scale.y = 0.1 + up * 0.9;
    body.rotation.z = up > 0.9 ? Math.sin(t * 5) * 0.06 : 0;
    zz.forEach((o, i) => { const k = (t * 0.4 + i / 3) % 1; o.visible = up < 0.3; o.position.set(-2.6 + k * 0.5, 8.4 + k * 1.1, -12.45); o.scale.setScalar(0.6 + k * 0.7); });
  });
  // まわりの太陽の板の列。夜明けとともに順に向きを変える
  const spots = [];
  for (let i = 0; i < 9; i++) for (const z of [-19, -15.5, -4, -0.6]) if (i || z !== -15.5) spots.push([-3.5 - i * 2.4 - (z > -10 ? 1.5 : 0), z + (i % 2) * 0.3, i]);
  const panel = new THREE.InstancedMesh(box(1.7, 0.07, 1.1), solar({}), spots.length), post = new THREE.InstancedMesh(cyl(0.05, 0.07, 1.8, 6), std({ color: '#a8a0b8', metalness: 0.6, roughness: 0.4 }), spots.length), o = new THREE.Object3D();
  spots.forEach(([x, z], i) => { o.position.set(x, GROUND + 0.9, z); o.rotation.set(0, 0, 0); o.updateMatrix(); post.setMatrixAt(i, o.matrix); });
  panel.castShadow = true; panel.frustumCulled = false; group.add(panel, post);
  let wake = 0;
  anim.push((t, w) => {
    const goal = w.kichi && w.kichi.t0 !== null ? w.t - w.kichi.t0 : 0;
    wake = goal;
    spots.forEach(([x, z, k], i) => { const q = ease(0, 1, wake * 0.8 - k * 0.25); o.position.set(x, GROUND + 1.85, z); o.rotation.set(0.05, 0, -0.75 * q); o.updateMatrix(); panel.setMatrixAt(i, o.matrix); });
    panel.instanceMatrix.needsUpdate = true;
  });
}
// 太陽電池の模様
const solar = (o) => surface(new THREE.MeshPhysicalMaterial({ map: texOf(41, cells), roughness: 0.12, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04, ...o }), 'kichi-solar', `rh=0.;`, '', `
  float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
  float d=vO.x*.55+vO.z*.8+vO.y*.3, band=smoothstep(.55,1.,sin(d*2.1))*.5+smoothstep(.9,1.,sin(d*2.1+1.2))*.7;
  totalEmissiveRadiance+=vec3(.35,.55,.95)*(band*.22+fr*.3);
`);
function cells(g, s) {
  g.fillStyle = '#dfe8f8'; g.fillRect(0, 0, s, s);
  const q = s / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const f = g.createLinearGradient(i * q, j * q, i * q + q, j * q + q); f.addColorStop(0, '#2a62c8'); f.addColorStop(1, '#0c1e58'); g.fillStyle = f; g.beginPath(); g.roundRect(i * q + 5, j * q + 5, q - 10, q - 10, 16); g.fill(); g.strokeStyle = 'rgba(160,210,255,.5)'; g.lineWidth = 2; for (const k of [0.33, 0.66]) { g.beginPath(); g.moveTo(i * q + k * q, j * q + 6); g.lineTo(i * q + k * q, j * q + q - 6); g.stroke(); } }
}
// ---- 場面 7: 温室 ----
const DOME = { x: -26.8, y: 9, z: -9.5, R: 8.3 };
function domeZone(group, anim, r) {
  const B = bag(), { x: cx, y, z: cz, R } = DOME;
  B.metal(cyl(9.4, 9.8, 0.5, 40), '#8a7c78', cx, y - 1.3, cz);
  // 丸い台の上面。扇形の鉄板、継ぎ目、鋲、すべり止め、吹きだまった砂、灯りの映り
  const P = [], top = y - 1.05, q = rng(64);
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + 0.13, mid = a + TAU / 48, at = (d, t) => [cx + Math.cos(t) * d, cz + Math.sin(t) * d];
    const plate = (d, len, wide, h, col, t, dy = 0.015) => { const [x, z] = at(d, t); B.paint(box(len, h, wide), col, x, top + dy, z, 0, -t, 0); };
    plate(8.1, 2.3, 0.07, 0.03, '#2e2628', a);
    plate(8.25, 1.75, 1.7, 0.02, i % 3 === 0 ? '#96563c' : i % 3 === 1 ? '#7c6462' : '#584850', mid, 0.004);
    for (const d of [7.5, 9.05]) for (const off of [-0.09, 0.09]) { const [x, z] = at(d, a + off); B.metal(cyl(0.08, 0.12, 0.08, 5), '#f0dcc0', x, top + 0.04, z); }
    if (i % 2) for (let k = 0; k < 4; k++) { const [x, z] = at(7.75 + k * 0.32, mid); B.metal(box(0.09, 0.04, 0.7), '#9c908e', x, top + 0.03, z, 0, -mid + (i % 4 === 1 ? 0.6 : -0.6), 0); }
    plate(9.17, 0.3, TAU * 9.17 / 48 * 0.9, 0.04, '#e8a828', a + 0.02, 0.012);
    if (q() < 0.7) { const [x, z] = at(8.9 - q() * 0.5, mid + (q() - 0.5) * 0.2); for (let k = 0; k < 4; k++) { const w = 0.48 - k * 0.08; B.matte(sph(w, 9).scale(1, 0.14, 1.9), k % 2 ? '#b05a34' : '#96482a', x + (q() - 0.5) * 0.7, top + k * 0.004, z + (q() - 0.5) * 0.7, 0, -mid + (q() - 0.5) * 0.6, 0); } }
    if (i % 4 === 1) { const [x, z] = at(8.7, mid); P.push([x, top + 0.02, z, 2.4, i % 8 === 1 ? '#ffb860' : '#60c8ff']); } }
  for (const d of [7.35, 9.33]) B.metal(torus(d, 0.06, 72), '#c0b0a8', cx, top + 0.02, cz, Math.PI / 2);
  for (let i = 0; i < 48; i++) { const a = i * TAU / 48; B.metal(cyl(0.07, 0.11, 0.12, 5), '#d0c0b0', cx + Math.cos(a) * 9.63, y - 1.3, cz + Math.sin(a) * 9.63, 0, -a, -Math.PI / 2); if (i % 3 === 0) B.matte(box(0.07, 0.5, 0.07), '#342a2e', cx + Math.cos(a + 0.05) * 9.6, y - 1.3, cz + Math.sin(a + 0.05) * 9.6, 0, -a, 0); }
  rock(B, column(rng(61), 10.2, 7.6, (v) => 0.78 + v * 0.24, 56, 22), cx, y - 11.6, cz);
  // 高台のまわりの、地層の岩と崩れた石
  { const q = rng(77);
    for (const [x, z, h, w] of [[-40.5, -20, 9.5, 2.6], [-43, -15.5, 6, 1.7], [-33, -23, 7, 2.2], [-22, -23.5, 8.5, 2], [-40, 3.5, 6.5, 2.4], [-44, -5, 4.5, 1.6], [-33.5, 7, 4, 2], [-15.5, 3, 5.5, 2], [-14, -22, 6, 1.8], [-49, -24, 8, 3], [-19, 8.5, 3.5, 1.5]]) {
      rock(B, column(q, h, w, (v) => 1.25 - v * 0.55 + Math.sin(v * 9) * 0.1, 16, 9), x, GROUND, z, q() * 6);
      rock(B, lump(q, w * 0.8, 1, 0.5), x + w * 1.2, GROUND + 0.2, z + w * 0.5, q() * 6); }
  }
  // 平たい丸屋根。骨組みと輪を y 方向につぶして、上から形が見えるようにする
  const roof = new THREE.Group(), F = bag(), LOW = 0.6;
  // 骨組みは足もと(台か庭の角)からてっぺんの輪まで 1 本の管。roof は高さを LOW 倍するので、ここでは割り戻して置く
  const ribs = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => i * TAU / 14 + 0.224), thin = (a) => Math.cos(a) + Math.sin(a) > 0.5;
  const on = (a, rad, h) => new THREE.Vector3(Math.cos(a) * rad, h / LOW, Math.sin(a) * rad), up = new THREE.Vector3(0, 0, 1);
  const collar = (p, dir, t) => F.metal(torus(t * 1.9, t * 0.6, 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir)), '#c87838', p.x, p.y, p.z);
  for (const a of ribs) {
    const t = thin(a) ? 0.045 : 0.085, raised = Math.abs(cx + Math.cos(a) * 8.6 + 26.5) < 6.7 && Math.abs(Math.sin(a) * 8.6) < 6.7;
    const foot = raised ? [[8.55, 0]] : [[9.12, -1.05], [9.05, 0], [8.65, 0.9]];
    const pts = [...foot.map(([rad, h]) => on(a, rad, h)), ...[0.3, 0.45, 0.62, 0.87, 1.12, 1.28, 1.41].map((el) => on(a, R * Math.cos(el), R * Math.sin(el) * LOW))];
    const curve = new THREE.CatmullRomCurve3(pts);
    F.metal(new THREE.TubeGeometry(curve, 26, t, 6), '#eef4fc', 0, 0, 0);
    const f = pts[0];
    const w = Math.max(t, 0.075);
    F.metal(cyl(w * 2.6, w * 3.6, 0.3, 8), '#8a90a4', f.x, f.y + 0.2, f.z); F.metal(box(w * 9, 0.14, w * 9), '#5a4a48', f.x, f.y + 0.05, f.z, 0, -a, 0);
    collar(on(a, raised ? 8.45 : 9.08, raised ? 0.45 : -0.5), new THREE.Vector3(0, 1, 0), t);
    for (const el of [0.62, 1.12, 1.41]) collar(on(a, R * Math.cos(el), R * Math.sin(el) * LOW), new THREE.Vector3(-Math.sin(el) * Math.cos(a), Math.cos(el) * LOW, -Math.sin(el) * Math.sin(a)).normalize(), t);
    if (!thin(a)) F.glow(sph(0.13, 8), '#ffd890', Math.cos(a) * R * Math.cos(0.87), R * Math.sin(0.87), Math.sin(a) * R * Math.cos(0.87));
  }
  // 横の輪は端を骨組みの上で止める。手前の区間は細くする
  const hoop = (el, from, to, t) => F.metal(torus(R * Math.cos(el), t, 64, to - from), '#eef4fc', 0, R * Math.sin(el), 0, Math.PI / 2, -from, 0);
  for (const el of [0.62, 1.12]) hoop(el, ribs[0], ribs[ribs.length - 1], 0.07);
  hoop(1.41, 0, TAU, 0.07);
  F.glow(sph(0.3, 12), '#8ae8ff', 0, R + 0.15, 0);
  F.flush(roof); roof.position.set(cx, y, cz); roof.scale.y = LOW; group.add(roof);
  for (let i = 0; i < 40; i++) { const a = i * TAU / 40; if (Math.cos(a) > 0.9) continue; B.glow(sph(0.09, 8), i % 2 ? '#8ae8ff' : '#ffd890', cx + Math.cos(a) * 9.1, y - 0.95, cz + Math.sin(a) * 9.1); }
  // 入口の門。鋼の柱に当て板と鋲、銅の配管、かご付きの灯り
  for (const z of [-11.9, -7.5]) {
    B.metal(box(0.34, 2.6, 0.34), '#4c566c', -20, y + 1.3, z); B.paint(box(0.66, 0.34, 0.66), '#7c4434', -20, y + 0.17, z);
    for (const h of [0.72, 1.52, 2.24]) { B.paint(box(0.44, 0.6, 0.44), h === 1.52 ? '#d07028' : '#7a88a0', -20, y + h, z); for (const sy of [-0.22, 0.22]) for (const sz of [-0.15, 0.15]) B.metal(cyl(0.03, 0.045, 0.05, 5), '#f0e0c8', -19.75, y + h + sy, z + sz, 0, 0, -Math.PI / 2); }
    B.metal(cyl(0.07, 0.07, 2.5, 8), '#d0803c', -19.72, y + 1.35, z + (z < -9 ? 0.3 : -0.3)); for (const h of [0.5, 1.6]) B.metal(cyl(0.11, 0.11, 0.09, 8), '#8a5430', -19.72, y + h, z + (z < -9 ? 0.3 : -0.3));
    B.metal(cyl(0.24, 0.24, 0.07, 12), '#343a4c', -20, y + 2.78, z); B.glow(sph(0.19, 12), '#ffcc70', -20, y + 2.98, z); for (const h of [2.9, 3.07]) B.metal(torus(0.21, 0.022, 14), '#343a4c', -20, y + h, z, Math.PI / 2); B.metal(cone(0.24, 0.2, 10), '#c87838', -20, y + 3.26, z);
    P.push([-19.4, y + 0.04, z, 1.8, '#ffb050']);
  }
  B.paint(box(0.36, 0.42, 4.8), '#5c687e', -20, y + 2.55, -9.7);
  for (let i = 0; i < 4; i++) { B.paint(box(0.05, 0.34, 0.9), i % 2 ? '#7a88a0' : '#d07028', -19.8, y + 2.55, -11.1 + i * 0.93); for (const d of [-0.36, 0.36]) B.metal(cyl(0.035, 0.05, 0.05, 5), '#f0e0c8', -19.76, y + 2.55, -11.1 + i * 0.93 + d, 0, 0, -Math.PI / 2); B.glow(sph(0.06, 8), i % 2 ? '#60ffc0' : '#8ae8ff', -19.75, y + 2.55, -11.1 + i * 0.93); }
  for (const [h, col] of [[2.88, '#d0803c'], [2.24, '#7a8498']]) { B.metal(cyl(0.075, 0.075, 4.4, 8), col, -20, y + h, -9.7, Math.PI / 2); for (const d of [-1.5, 0, 1.5]) B.metal(cyl(0.12, 0.12, 0.09, 8), '#5a4038', -20, y + h, -9.7 + d, Math.PI / 2); }
  B.metal(torus(0.15, 0.035, 14), '#c83c2c', -19.74, y + 2.24, -9.7, 0, Math.PI / 2, 0);
  group.add(pools(P));
  // 水のタンクと管
  B.metal(cyl(0.9, 0.9, 1.8, 20), '#5ab0d8', -31.6, y + 0.9, -17); B.metal(sph(0.9, 18), '#5ab0d8', -31.6, y + 1.8, -17);
  // 花壇の枠と苗木の鉢
  for (const [x, z] of [[-31.8, -14.6], [-31.8, -4.4], [-22.6, -14.8], [-27, -15], [-32, -9.5]]) { B.soft(cyl(0.55, 0.4, 0.55, 16), '#c8663a', x, y + 0.27, z); B.soft(torus(0.56, 0.07, 18), '#e08050', x, y + 0.55, z, Math.PI / 2); B.matte(cyl(0.5, 0.5, 0.04, 16), '#3a2016', x, y + 0.55, z); }
  // ベンチと麦わら帽子
  B.soft(box(1.8, 0.1, 0.55), '#c89058', -24, y + 0.5, -15.2); B.soft(box(1.8, 0.45, 0.08), '#c89058', -24, y + 0.85, -15.45); for (const s of [-0.75, 0.75]) B.metal(box(0.1, 0.5, 0.45), '#8a8690', -24 + s, y + 0.25, -15.2);
  B.soft(cyl(0.34, 0.34, 0.04, 18), '#f0d070', -23.5, y + 0.58, -15.2); B.soft(sph(0.2, 14), '#f0d070', -23.5, y + 0.62, -15.2); B.soft(torus(0.19, 0.035, 18), '#e0404a', -23.5, y + 0.64, -15.2, Math.PI / 2);
  B.flush(group);
  // ガラス。縁の光、枠の筋、映り込みの帯。side で奥と手前を重ねる
  const pane = (side, base, shine) => {
    const m = fx(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 13, 0, TAU, 0, Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side, uniforms: { base: { value: base }, shine: { value: shine } },
      vertexShader: 'varying vec3 n,v,o;void main(){o=position;n=normalize(mat3(modelMatrix)*(normal/vec3(1.,.6,1.)));vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float base,shine;varying vec3 n,v,o;
void main(){float f=pow(1.-abs(dot(n,v)),2.6);float az=atan(o.z,o.x),el=asin(clamp(o.y/${R.toFixed(1)},-1.,1.));
float h=fract(sin(floor(az*38.)*91.7)*4375.5);
float mist=smoothstep(.62,.05,el+.07*sin(az*11.)+.05*sin(az*23.+1.))*(1.-.8*step(.72,h)*smoothstep(.5,.35,abs(fract(az*38.)-.5)+.2)*smoothstep(h*.3,h*.3+.12,el));
vec2 bc=vec2(az*60.,el*80.);float bead=step(.975,fract(sin(dot(floor(bc),vec2(12.9,78.2)))*43758.5))*smoothstep(.34,.1,length(fract(bc)-.5))*smoothstep(.75,.2,el);
float w1=smoothstep(.16,.0,abs(az-2.05+el*.35))*smoothstep(.15,.45,el)*smoothstep(1.3,.8,el);
float w2=smoothstep(.05,.0,abs(az-2.45+el*.35))*smoothstep(.2,.5,el)*smoothstep(1.2,.8,el);
float w3=smoothstep(.07,.0,abs(el-.92))*smoothstep(.7,.1,abs(az+.2));
vec3 sky=mix(vec3(.3,.6,1.),vec3(1.,.82,.7),smoothstep(.1,.9,el));
gl_FragColor=vec4(vec3(.75,.85,.95)*(mist*.08+bead*.13)*shine+sky*(f*.75+base)+vec3(.9,.97,1.)*(w1*.32+w2*.5+w3*.45)*shine,1.);}` })));
    m.position.set(cx, y, cz); m.scale.y = LOW; group.add(m);
  };
  pane(THREE.BackSide, 0.06, 0.35); pane(THREE.FrontSide, 0.0, 1);
  // 内側の水滴。いくつかはゆっくり伝い落ちる
  { const n = 90, q = rng(88), im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 4, 3), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.45, depthWrite: false }), n), o = new THREE.Object3D();
    const list = [...Array(n)].map(() => [q() * TAU, 0.12 + q() * 0.95, 0.016 + q() * q() * 0.045, q()]);
    im.frustumCulled = false; group.add(fx(im));
    anim.push((t) => { list.forEach(([a, el, sz, k], i) => { const run = k > 0.82, u = (t * 0.07 + k * 7) % 1, e = run ? el * (1 - u * u * 0.8) : el, RR = R * 0.985;
      o.position.set(cx + Math.cos(a) * Math.cos(e) * RR, y + Math.sin(e) * RR * LOW, cz + Math.sin(a) * Math.cos(e) * RR); o.scale.set(sz * (run ? 0.6 : 1), sz * (run ? 5 : 1.1), sz * (run ? 0.6 : 1)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
  }
  // ここから、ゴールで目覚めるもの
  const gx = -27.5, gz = -9.5, away = (x, z) => Math.hypot(x - gx, z - gz);
  // 流れる水。深みの色、空の映り、流れのすじ、岸の泡
  const flow = { value: 0 };
  const waterMat = (len) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: flow, L: { value: len }, K: { value: 0 } },
    vertexShader: 'varying vec2 u;varying vec3 wp;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float T,L,K;varying vec2 u;varying vec3 wp;${NOISE}
void main(){float x=u.x*L*K, y=u.y*2.-1.;
float n=F3(vec3(x*1.6-T*1.5,y*2.2,T*.25)), m=F3(vec3(x*4.-T*3.2,y*5.+n*2.,T*.6));
vec3 v=normalize(cameraPosition-wp);float fr=pow(1.-clamp(v.y,0.,1.),2.);
vec3 c=mix(vec3(.01,.09,.13),vec3(.04,.27,.34),smoothstep(.95,.1,abs(y))*.6+n*.4);
c=mix(c,vec3(.5,.72,.95),fr*.6+smoothstep(.52,.75,n)*.45);
c+=vec3(.85,.97,1.)*(smoothstep(.66,.76,m)*.3+smoothstep(.76,.84,N3(vec3(x*7.-T*4.,y*6.,T*2.)))*.5);
float gl=smoothstep(.34,0.,abs(y+.3+.18*sin(x*1.3-T*1.6)))*(.45+.55*smoothstep(.2,.9,sin(x*.9-T*2.2)));c+=vec3(.7,.9,1.)*gl*.5;
c*=1.-.45*smoothstep(.35,.75,y);
float foam=smoothstep(.62,.98,abs(y)+.3*(m-.5))+smoothstep(.3,0.,(1.-u.x)*L*K)*step(K,.98);
c=mix(c,vec3(.75,.88,.92),clamp(foam,0.,1.)*.6);
gl_FragColor=vec4(c,.94);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const stones = [];
  const streams = [[-31.6, -16, -31.6, -13], [-31.6, -13, -23, -13], [-31.6, -13, -31.6, -6], [-31.6, -6, -23, -6], [-27.5, -13, -27.5, -11]].map(([x0, z0, x1, z1]) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ang = -Math.atan2(z1 - z0, x1 - x0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    const g = new THREE.PlaneGeometry(1, 0.58).translate(0.5, 0, 0).rotateX(-Math.PI / 2);
    const bed = mesh(box(len + 0.3, 0.03, 0.66), std({ color: '#2a160e', roughness: 0.5 }), (x0 + x1) / 2, y + 0.008, (z0 + z1) / 2); bed.rotation.y = ang; group.add(bed);
    const m = fx(new THREE.Mesh(g, waterMat(len))); m.position.set(x0, y + 0.035, z0); m.rotation.y = ang; group.add(m);
    for (let d = 0.1; d < len; d += 0.25) for (const side of [-1, 1]) stones.push([x0 + ux * d - uz * side * (0.34 + r() * 0.07), z0 + uz * d + ux * side * (0.34 + r() * 0.07)]);
    return { m, len };
  });
  // 岸の石と、畑の土くれ
  const litter = (list, size, cols, sink) => {
    const im = new THREE.InstancedMesh(ico(1, 0), std({ roughness: 0.85, flatShading: true }), list.length), d = new THREE.Object3D();
    list.forEach(([x, z], i) => { const k = size * (0.55 + r() * 0.8); d.position.set(x, y + k * sink, z); d.rotation.set(r() * 3, r() * 3, r() * 3); d.scale.set(k, k * 0.65, k); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, C(cols[i % cols.length])); });
    im.receiveShadow = true; im.frustumCulled = false; group.add(im);
  };
  const nearStream = (x, z) => [-13, -6].some((q) => Math.abs(z - q) < 0.55) || Math.abs(x + 31.6) < 0.55;
  litter(stones.filter(([x, z]) => Math.hypot(x + 27.5, z + 9.5) > 1.6), 0.14, ['#b4aaa0', '#d8ccb8', '#8a7a72', '#a89484'], 0.35);
  litter([...Array(110)].map(() => [-32.8 + r() * 12.6, -15.8 + r() * 12.6]).filter(([x, z]) => !nearStream(x, z) && Math.hypot(x + 27.5, z + 9.5) > 0.8), 0.085, ['#4a2a1a', '#5c3820', '#34180e'], 0.2);
  const inside = () => { for (;;) { const x = cx + (r() - 0.5) * 15, z = cz + (r() - 0.5) * 15; if (Math.hypot(x - cx, z - cz) < 7.6 && !(x > -33.2 && x < -19.8 && Math.abs(z + 9.7) < 0.3) && x < -20.2) return [x, z]; } };
  const flat = (x, z) => x > -33 && x < -20 && z > -16 && z < -3;
  const bloomSet = (geo, m, n, spot, size, cols) => {
    const im = new THREE.InstancedMesh(geo, m, n), list = [...Array(n)].map((_, i) => { const [x, z] = spot(i); return [x, flat(x, z) ? y : y - 1.05, z, size * (0.55 + r() * r() * 0.95), r() * TAU, away(x, z), 0.55 + r() * 1.25, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8]; });
    if (cols) list.forEach((_, i) => im.setColorAt(i, C(cols[i % cols.length])));
    im.frustumCulled = false; group.add(fx(im)); return { im, list };
  };
  const blade = mergeGeometries([-0.5, 0, 0.5].map((a, i) => place(new THREE.ConeGeometry(0.038, 0.34 - i * 0.04, 3, 1, true).translate(0, 0.16, 0), a * 0.1, 0, a * 0.06, a * 0.5, 0, a * 0.7)));
  const grass = bloomSet(blade, std({ color: '#58d048', emissive: C('#0c3c08') }), 220, inside, 1);
  const tuft = mergeGeometries([0, 1, 2, 3, 4].map((i) => new THREE.OctahedronGeometry(0.14).scale(1.6, 0.14, 0.7).translate(0.19, 0, 0).rotateZ(0.2 + (i % 3) * 0.3).rotateY(i * 2.4).translate(0, 0.05 + i * 0.012, 0)));
  const leaves = bloomSet(tuft, std({ roughness: 0.6, emissive: C('#04200a') }), 190, inside, 1.4, ['#1e7a3a', '#3aa848', '#2a8a58', '#68c048']);
  const petals = mergeGeometries([...Array(6)].map((_, i) => new THREE.OctahedronGeometry(0.115).scale(1.3, 0.35, 0.75).translate(0.13, 0, 0).rotateZ(0.45).rotateY(i * TAU / 6).translate(0, 0.3, 0)));
  const spots = [...Array(230)].map((_, i) => { if (i > 80) return inside(); for (;;) { const x = gx + (r() - 0.5) * 8, z = gz + (r() - 0.5) * 8; if (Math.hypot(x - gx, z - gz) > 0.7) return [x, z]; } });
  const flowers = bloomSet(petals, std({ roughness: 0.5, emissive: C('#201018') }), 230, (i) => spots[i], 1, ['#ff6aa8', '#ffd83a', '#ffffff', '#ff8a3a', '#b080ff']);
  const heart = bloomSet(mergeGeometries([new THREE.OctahedronGeometry(0.075).translate(0, 0.32, 0), new THREE.CylinderGeometry(0.014, 0.02, 0.3, 3, 1, true).toNonIndexed().translate(0, 0.15, 0)]), std({ color: '#ffe040', emissive: C('#403000') }), 230, (i) => spots[i], 1);
  heart.list = flowers.list;
  // ゴールの真ん中の一輪は大きく
  const first = new THREE.Group();
  { const F = bag(); F.soft(cyl(0.05, 0.08, 1.3, 8), '#48b838', 0, 0.65, 0); for (const s of [-1, 1]) F.soft(sph(0.3, 10).scale(1.2, 0.18, 0.6), '#58d048', s * 0.3, 0.45, 0, 0, 0, s * 0.5); for (let i = 0; i < 8; i++) F.soft(sph(0.32, 8).scale(1.3, 0.28, 0.7).translate(0.36, 0, 0).rotateZ(0.5), i % 2 ? '#ff4a98' : '#ff8ac0', 0, 1.35, 0, 0, i * TAU / 8, 0); F.glow(sph(0.2, 12), '#ffd040', 0, 1.46, 0, 0, 0, 0, 1.6); F.flush(first); }
  first.position.set(-29.4, y, -11.2); group.add(first);
  // 苗木
  const trees = [[-31.8, -14.6], [-31.8, -4.4], [-22.6, -14.8], [-27, -15], [-32, -9.5]].map(([x, z], i) => {
    const t = new THREE.Group(), F = bag();
    const sprig = (rad, h, col, a, d, lean, tip) => { F.soft(cyl(0.02, 0.03, h, 5).translate(0, h / 2, 0).rotateZ(-lean), '#3a9838', Math.cos(a) * d, 0.1, Math.sin(a) * d, 0, -a, 0); tip(Math.cos(a) * (d + Math.sin(lean) * h), 0.1 + Math.cos(lean) * h, Math.sin(a) * (d + Math.sin(lean) * h)); };
    if (i === 0) { // さぼてん
      const arm = (rr, h, x0, y0) => { F.soft(cyl(rr, rr, h, 10), '#3e8a48', x0, y0 + h / 2, 0); F.soft(sph(rr, 10), '#3e8a48', x0, y0 + h, 0); for (let k = 0; k < 8; k++) F.matte(box(0.025, h, 0.025), '#cfe8a0', x0 + Math.cos(k * TAU / 8) * rr, y0 + h / 2, Math.sin(k * TAU / 8) * rr); };
      arm(0.25, 1.35, 0, 0); arm(0.14, 0.55, 0.4, 0.65); arm(0.12, 0.4, -0.38, 0.45); F.soft(cyl(0.11, 0.11, 0.3, 8), '#3e8a48', 0.24, 0.68, 0, 0, 0, Math.PI / 2); F.soft(cyl(0.09, 0.09, 0.3, 8), '#3e8a48', -0.24, 0.48, 0, 0, 0, Math.PI / 2); F.soft(sph(0.14, 10).scale(1, 0.6, 1), '#ff6a98', 0, 1.62, 0);
    } else if (i === 1) { // しだ
      for (let k = 0; k < 11; k++) { const a = k * 2.4, up = 1.2 - (k % 3) * 0.25; for (let j = 1; j < 7; j++) { const u = j / 6, d = u * 1.05, h = 0.15 + Math.sin(u * 2.4) * up * 0.8; for (const q of [-1, 1]) F.soft(sph(0.13, 6).scale(1.3 - u * 0.6, 0.18, 0.4), j % 2 ? '#2e9a50' : '#54c060', Math.cos(a) * d - Math.sin(a) * q * 0.1, h, Math.sin(a) * d + Math.cos(a) * q * 0.1, 0, -a + q * 1.1, 0); } }
    } else if (i === 2) { // とまと
      F.matte(cyl(0.035, 0.045, 1.5, 6), '#c89a60', 0, 0.75, 0);
      for (let k = 0; k < 26; k++) F.soft(sph(0.19, 6).scale(1.2, 0.3, 0.8), k % 2 ? '#2c8a3c' : '#48a848', (r() - 0.5) * 0.85, 0.25 + r() * 1.15, (r() - 0.5) * 0.85, r() - 0.5, r() * TAU, r() - 0.5);
      for (let k = 0; k < 9; k++) F.soft(sph(0.12, 8), k % 4 ? '#e8382e' : '#f8a030', Math.cos(k * 2.1) * 0.38, 0.35 + (k % 5) * 0.2, Math.sin(k * 2.1) * 0.38);
    } else if (i === 3) { // ラベンダー
      for (let k = 0; k < 17; k++) { const a = k * 2.4, d = 0.06 + (k % 4) * 0.07, h = 0.75 + (k % 5) * 0.14; sprig(0, h, '', a, d, 0.1 + d * 0.9, (px, py, pz) => { for (let j = 0; j < 4; j++) F.soft(sph(0.085 - j * 0.012, 6).scale(1, 1.2, 1), j % 2 ? '#a878e8' : '#7a58c8', px, py + j * 0.11, pz); }); }
    } else { // ちゅうりっぷ
      for (let k = 0; k < 7; k++) { const a = k * TAU / 6, d = k ? 0.26 : 0, h = 0.8 + (k % 3) * 0.16; sprig(0, h, '', a, d, d * 0.5, (px, py, pz) => { F.soft(sph(0.15, 8).scale(1, 1.25, 1), ['#ff4a58', '#ffd030', '#ff8ab8'][k % 3], px, py + 0.1, pz); for (const q of [-0.07, 0, 0.07]) F.soft(cone(0.055, 0.16, 5), ['#ff4a58', '#ffd030', '#ff8ab8'][k % 3], px + q, py + 0.29, pz); }); F.soft(sph(0.2, 6).scale(0.35, 1.6, 0.8), '#38a048', Math.cos(a + 0.5) * 0.3, 0.38, Math.sin(a + 0.5) * 0.3, 0, -a, -0.35); }
    }
    F.flush(t); t.position.set(x, y + 0.4, z); group.add(t); return t;
  });
  // 大きな植物。やしの木、大きな葉、背の高いひまわり
  const leaf = (F, len, wide, col, x, y0, z, yaw, lift) => { for (let k = 0; k < 5; k++) { const u = (k + 0.5) / 5, up = lift - u * 1.5; F.soft(sph(len / 8, 7).scale(1.35, 0.16, wide * Math.sin(Math.PI * (u * 0.85 + 0.08))), col, x + Math.cos(yaw) * u * len * 0.85, y0 + Math.sin(lift) * u * len - u * u * len * 0.55, z - Math.sin(yaw) * u * len * 0.85, 0, yaw, up * 0.8); } };
  const giants = [['palm', -31, -12.6], ['leaf', -31.2, -7], ['sun', -28.4, -13.9], ['leaf', -25, -14.2], ['palm', -23.4, -15.2], ['sun', -32, -10.6], ['leaf', -30.8, -15]].map(([kind, x, z], i) => {
    const g = new THREE.Group(), F = bag();
    if (kind === 'palm') { for (let k = 0; k < 6; k++) F.matte(cyl(0.14, 0.2, 0.62, 8), k % 2 ? '#a87048' : '#8a5a38', Math.sin(k * 0.35) * 0.18, 0.3 + k * 0.55, 0); for (let k = 0; k < 9; k++) leaf(F, 2.6, 0.7, k % 2 ? '#2ea848' : '#62d050', 0.18, 3.3, 0, k * TAU / 9, 0.75); for (const s of [-0.2, 0.2]) F.soft(sph(0.2, 10), '#ffb030', 0.18 + s, 3.15, 0.15); }
    else if (kind === 'leaf') { for (let k = 0; k < 8; k++) leaf(F, 2.1 - (k % 3) * 0.3, 1.3, ['#1e9050', '#3ab858', '#78d860'][k % 3], 0, 0.3 + (k % 3) * 0.35, 0, k * 2.4, 0.9 + (k % 3) * 0.2); }
    else { for (const [a, h] of [[0, 3], [1, 2.3], [-0.8, 1.8]]) { F.soft(cyl(0.05, 0.08, h, 8), '#48b838', a * 0.45, h / 2, a * -0.35); for (let k = 0; k < 14; k++) F.soft(sph(0.2, 6).scale(1.7, 0.3, 0.55).translate(0.45, 0, 0).rotateZ(k * TAU / 14), '#ffc820', a * 0.45, h, a * -0.35, -0.5, 0.75, 0); F.soft(sph(0.26, 12).scale(1, 1, 0.5), '#7a4020', a * 0.45, h, a * -0.35, -0.5, 0.75, 0); leaf(F, 0.9, 0.9, '#58c848', a * 0.45, h * 0.45, a * -0.35, a * 3 + 1, 0.6); } }
    F.flush(g); g.position.set(x, y, z); group.add(g); return g;
  });
  // 玉のまわりから広がる光の輪
  const waves = [0, 1].map(() => { const m = fx(new THREE.Mesh(torus(1, 0.035, 64), new THREE.MeshBasicMaterial({ color: C('#c8ffb0').multiplyScalar(1.8), transparent: true, depthWrite: false }))); m.rotation.x = Math.PI / 2; group.add(m); return m; });
  // かたつむり(小ネタ)
  const snail = new THREE.Group(); { const S = bag(); S.soft(sph(0.2, 10).scale(1.8, 0.5, 0.8), '#c8e070', 0, 0.1, 0); S.soft(torus(0.14, 0.09, 16), '#e07838', -0.1, 0.3, 0); S.soft(sph(0.09, 8), '#f0a050', -0.1, 0.3, 0); for (const s of [-0.07, 0.07]) { S.soft(cyl(0.012, 0.012, 0.2, 5), '#c8e070', 0.28, 0.25, s); S.matte(sph(0.035, 8), '#182010', 0.28, 0.36, s); } S.flush(snail); } group.add(snail);
  // 次の船の灯(続きの余白)
  const ship = new THREE.Group(); { const S = bag(); S.glow(sph(0.22, 10), '#fff0c0', 0, 0, 0, 0, 0, 0, 3); S.glow(sph(0.1, 8), '#ff5050', -0.5, 0, 0.2); S.glow(sph(0.1, 8), '#50ff90', 0.5, 0, -0.2); S.glow(cone(0.16, 1.2, 8), '#ffa040', 0, -0.8, 0, Math.PI, 0, 0, 1.5); S.flush(ship); } group.add(ship);
  const drops = [...Array(300)].map(() => [...inside(), r()]);
  const sheer = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const rain = fx(new THREE.InstancedMesh(box(0.018, 0.55, 0.018), sheer('#a8d8ff', 0.5), drops.length));
  const rings = fx(new THREE.InstancedMesh(new THREE.RingGeometry(0.82, 1, 16).rotateX(-Math.PI / 2), sheer('#d8f0ff', 0.2), 46));
  for (const m of [rain, rings]) { m.frustumCulled = false; group.add(m); }
  let done = 0, from = null, seeded = false, gx0 = gx, gz0 = gz;
  const o = new THREE.Object3D();
  anim.push((t, w) => {
    if (w.done) { from ??= t; done = Math.max(done, t - from); } else { from = null; done = 0; }
    // 咲き始めは、ゴールした玉の場所
    if (done && !seeded) { for (const set of [grass, leaves, flowers]) for (const p of set.list) p[5] = Math.hypot(p[0] - w.ball.x, p[2] - w.ball.z); gx0 = w.ball.x; gz0 = w.ball.z; }
    seeded = done > 0;
    waves.forEach((m, i) => { const R1 = done * 4 - i * 2.4; m.visible = R1 > 0.2 && R1 < 8; m.position.set(gx0, y + 0.12, gz0); m.scale.set(R1, R1, 1); m.material.opacity = 1 - ease(3, 8, R1); });
    giants.forEach((g, i) => { g.scale.setScalar(0.5 + 0.5 * ease(0, 1, done * 0.9 - 0.3 - i * 0.08)); g.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.02; });
    flow.value = t;
    wet.value = ease(0, 1, done * 0.7);
    for (const [i, s] of streams.entries()) { const k = ease(0, 1, done * 1.6 - i * 0.12); s.m.visible = k > 0.01; s.m.scale.x = s.len * k; s.m.material.uniforms.K.value = k; }
    rain.visible = rings.visible = done > 0.15;
    if (rain.visible) {
      const fall = ease(0.15, 1.6, done);
      drops.forEach(([x, z, k], i) => {
        const u = (t * (1.5 + k * 0.5) + k * 9) % 1, h = 4.6 * (1 - u);
        o.position.set(x + u * 0.35, y + h + 0.25, z); o.rotation.set(0, 0, 0.075); o.scale.set(fall, fall * (0.7 + k * 0.6), fall); o.updateMatrix(); rain.setMatrixAt(i, o.matrix);
        if (i < 46) { const v = (t * (1.6 + k) + k * 5) % 1, q = fall * (0.05 + v * 0.24); o.position.set(x + (k - 0.5), y + 0.05, z - (k - 0.5)); o.rotation.set(0, 0, 0); o.scale.set(q, 1, q); o.updateMatrix(); rings.setMatrixAt(i, o.matrix); }
      });
      rain.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    }
    for (const [set, late, pre] of [[grass, 0, 0.16], [leaves, 0.2, 0.3], [flowers, 0.5, 0], [heart, 0.5, 0]]) {
      set.list.forEach(([x, yy, z, s, a, d, tall, lx, lz], i) => {
        const low = set === grass || set === leaves;
        const k = done ? ease(0, 1, done * 2.6 - d * 0.42 - late) : 0, q = Math.max(k * (1 + Math.sin(Math.min(1, k) * Math.PI) * 0.35), i % 9 ? 0 : pre * 2);
        o.position.set(x, yy, z); o.rotation.set(low ? 0 : lx, a + Math.sin(t * 1.4 + a) * 0.15, (low ? 0 : lz) + Math.sin(t * 1.8 + a) * 0.08); const k2 = Math.max(0.001, s * q); o.scale.set(k2, k2 * (set === leaves ? 1 : tall), k2); o.updateMatrix(); set.im.setMatrixAt(i, o.matrix);
      });
      set.im.instanceMatrix.needsUpdate = true; set.im.visible = done > 0 || pre > 0;
    }
    const k = done ? ease(0, 1, done * 1.1 - 0.2) : 0;
    first.scale.setScalar(Math.max(0.001, k * 1.25)); first.rotation.y = t * 0.3;
    trees.forEach((tr, i) => tr.scale.setScalar(0.35 + 0.65 * ease(0, 1, done * 0.8 - 0.6 - i * 0.1)));
    snail.position.set(-21.4 - ((t * 0.04) % 1.5), y, -12.6); snail.rotation.y = Math.PI;
    ship.visible = done > 0.6; ship.position.set(-37, y + 8.5 - Math.min(4, done * 0.6), -19); ship.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
  });
}

// ---- 動くもの ----
function rover(m, kit) {
  const g = new THREE.Group(), B = bag(), hw = m.hw, hd = m.hd;
  B.metal(box(hw * 2, 0.16, hd * 2), '#e8dcc8', 0, -0.08, 0); B.metal(box(hw * 2 - 0.5, 0.4, hd * 2 - 0.4), '#d8702c', 0, -0.36, 0);
  for (const s of [-1, 1]) { B.soft(box(0.1, m.wall, hd * 2), '#f08838', s * (hw - 0.05), m.wall / 2, 0); B.glow(sph(0.11, 10), '#fff0c0', s * 0.9, -0.25, -hd - 0.02); B.glow(box(0.04, 0.08, hd * 2), '#60e0ff', s * (hw + 0.01), 0.08, 0); B.metal(cyl(0.03, 0.03, 1.1, 6), '#d0d0d8', s * (hw - 0.05), 0.95, -s * (hd - 0.1)); B.glow(sph(0.09, 8), s > 0 ? '#ff5050' : '#50ff90', s * (hw - 0.05), 1.55, -s * (hd - 0.1)); }
  B.metal(box(0.5, 0.35, 0.3), '#5a8ab0', -hw - 0.1, 0.2, 0.5); B.metal(new THREE.SphereGeometry(0.3, 14, 6, 0, TAU, 0, 0.9), '#e8e4dc', -hw - 0.1, 0.75, -0.6, -0.5, 0, 0.6);
  B.matte(box(hw * 2 - 0.3, 0.012, hd * 2 - 0.3), '#2c4a78', 0, 0.004, 0);
  for (let i = -2; i <= 2; i++) { B.metal(box(0.035, 0.012, hd * 2 - 0.35), '#b8c8e0', i * 0.5, 0.012, 0); B.metal(box(hw * 2 - 0.35, 0.012, 0.035), '#b8c8e0', 0, 0.012, i * 0.5); }
  for (const z of [-0.7, 0, 0.7]) for (const s of [-1, 1]) B.glow(box(0.6, 0.014, 0.12), '#60ffe0', s * 0.22, 0.022, z, 0, s * 0.62, 0, 1.3);
  for (const [z, c] of [[-0.55, '#a0e8ff'], [0.5, '#c8f4ff']]) { B.soft(box(0.34, 0.3, 0.34), '#e8e4dc', hw + 0.12, 0.2, z); B.glow(new THREE.OctahedronGeometry(0.19), c, hw + 0.12, 0.52, z, 0, 0.6, 0, 1.3); }
  B.flush(g);
  const doors = [];
  for (const [k, z] of [['n', -hd + 0.05], ['s', hd - 0.05]]) if (m.sides.includes(k)) { const D = bag(); D.soft(box(hw * 2 - 0.2, m.wall, 0.1), '#f8c040', 0, m.wall / 2, 0); const d = D.flush(new THREE.Group()); d.position.z = z; g.add(d); doors.push([d, k]); }
  const wheels = [];
  for (const s of [-1, 1]) for (const z of [-hd + 0.35, 0, hd - 0.35]) {
    const W = bag(); W.matte(cyl(0.42, 0.42, 0.34, 16), '#3a3038', 0, 0, 0, 0, 0, Math.PI / 2); W.metal(cyl(0.2, 0.2, 0.38, 10), '#d8a24a', 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; W.matte(box(0.36, 0.09, 0.14), '#5a4a50', 0, Math.sin(a) * 0.43, Math.cos(a) * 0.43, -a, 0, 0); }
    const w = W.flush(new THREE.Group()); w.position.set(s * (hw + 0.14), -0.5, z); g.add(w); wheels.push(w);
  }
  kit.anim.push(() => {
    g.position.set(m.px, m.py, m.pz); for (const w of wheels) w.rotation.x = -m.pz / 0.42;
    for (const [d, k] of doors) { const at = k === 's' ? m.s < 0.02 : m.s > 0.98, open = !m.going && at; d.position.y = open ? -m.wall : 0; }
  });
  return g;
}
function obstacle(m, kit) {
  const g = new THREE.Group(), B = bag(), r = rng(Math.round(m.x * 31 + m.z * 7) >>> 0);
  if (m.skin === 'barrel') { B.metal(cyl(m.r, m.r, m.tall, 16), '#3a88b8', 0, m.tall / 2, 0); for (const y of [0.1, m.tall - 0.1]) B.metal(torus(m.r, 0.04, 18), '#d8a24a', 0, y, 0, Math.PI / 2); B.glow(cyl(m.r * 0.5, m.r * 0.5, 0.03, 14), '#7ae8ff', 0, m.tall + 0.02, 0); }
  else if (m.skin === 'rock') { rock(B, lump(r, m.r * 1.05, 2, 0.85), 0, m.r * 0.7, 0, 0.6, '#dcd0e0'); crystals(B, r, 0, m.r * 1.2, 0, '#ff8ad8', 3, 0.5); }
  else if (m.skin === 'stalag') { B.matte(cone(m.r, m.tall + 0.3, 7), '#8ad0f0', 0, (m.tall + 0.3) / 2, 0); B.glow(cone(m.r * 0.3, m.tall * 0.5, 6), '#c0f4ff', m.r * 0.5, m.tall * 0.25, m.r * 0.4, 0, 0, 0, 1.2); }
  else { // 氷を運ぶ小さな台車
    B.soft(box(m.r * 1.7, 0.28, m.r * 1.7), '#e8702c', 0, 0.24, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.matte(sph(0.11, 8), '#302830', x * m.r * 0.7, 0.11, z * m.r * 0.7); B.glow(new THREE.OctahedronGeometry(0.24), '#a0e8ff', 0, 0.62, 0, 0, 0.5, 0, 1.3); }
  B.flush(g);
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  return g;
}
// 起き上がる太陽の板
function panelSheet(s, kit) {
  const { nu, nv } = s, W = nu + 1, N = W * (nv + 1), g = new THREE.Group();
  const geo = new THREE.BufferGeometry(), P = new Float32Array(N * 3), uv = new Float32Array(N * 2), idx = [];
  for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, n++) uv.set([i / nu, j / nv], n * 2);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = solar({ side: THREE.DoubleSide, emissive: C('#2060d0'), emissiveIntensity: 0 });
  const top = mesh(geo, m); top.frustumCulled = false; g.add(top);
  const frame = std({ color: '#d8dcec', metalness: 0.7, roughness: 0.3 }), lamp = new THREE.MeshBasicMaterial({ color: '#203050' });
  const bars = [0, 1, 2, 3].map(() => { const b = mesh(box(1, 0.1, 0.12), frame); g.add(b); return b; });
  const lit = [0, 1].map(() => { const b = fx(new THREE.Mesh(box(1, 0.05, 0.05), lamp)); g.add(b); return b; });
  const A = new THREE.Vector3(), Bv = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  const at = [...Array(N)].map(() => new THREE.Vector3());
  const span = (bar, a, b, dy) => { A.copy(at[a]); Bv.copy(at[b]); bar.position.copy(A).add(Bv).multiplyScalar(0.5); bar.position.y += dy; Bv.sub(A); bar.scale.x = Bv.length(); bar.quaternion.setFromUnitVectors(X, Bv.normalize()); };
  kit.anim.push(() => {
    // 寝ている板は低く、朝日の方へ立てて並ぶ。起きると道の形になる
    const k = s.k || 0, rest = 1 - k, tip = rest * -0.85, cz = (s.pts[0][2] + s.pts[N - 1][2]) / 2;
    for (let n = 0; n < N; n++) {
      const [x, y, z] = s.pts[n], dz = z - cz, top = y + rest * (0.6 + 2.6 * Math.floor(n / W) / nv);
      at[n].set(x, top - rest * 1.7 + dz * Math.sin(tip), cz + dz * Math.cos(tip)); P.set([at[n].x, at[n].y + 0.005, at[n].z], n * 3);
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    [[0, nu], [N - W, N - 1], [0, N - W], [nu, N - 1]].forEach(([a, b], i) => span(bars[i], a, b, -0.06));
    span(lit[0], 0, nu, 0.03); span(lit[1], N - W, N - 1, 0.03);
    m.emissiveIntensity = k >= 1 ? 0.25 : k * 0.9; lamp.color.set(k >= 1 ? '#60ffd0' : k > 0 ? '#ffffff' : '#ff8040').multiplyScalar(2);
  });
  return g;
}
// 湯気の柱。昇っていく輪と粒で、持ち上がる向きを見せる
function steam(f, kit) {
  const n = 170, r = rng(77), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const im = new THREE.InstancedMesh(ico(1, 1), new THREE.MeshBasicMaterial({ color: '#bfe8ff', opacity: 0.4, ...add }), n), o = new THREE.Object3D(), g = new THREE.Group();
  const q = [...Array(n)].map(() => [r() * TAU, r(), r(), r()]);
  const rings = [...Array(5)].map(() => { const m = new THREE.Mesh(torus(1, 0.035, 40), new THREE.MeshBasicMaterial({ color: '#7adcff', ...add })); m.rotation.x = Math.PI / 2; g.add(fx(m)); return m; });
  im.frustumCulled = false; g.add(fx(im));
  const soft = canvasTex(64, (c) => { const v = c.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,255,255,.8)'); v.addColorStop(0.5, 'rgba(255,255,255,.28)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = v; c.fillRect(0, 0, 64, 64); });
  const puffs = [...Array(14)].map((_, i) => { const m = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#d8f0ff', ...add }))); g.add(m); return [m, i / 14, r() * TAU, 0.3 + r() * 0.9]; });
  kit.anim.push((t) => puffs.forEach(([m, c, a, d]) => { const k = (c + t * 0.16) % 1; m.position.set(4 + Math.cos(a + k * 3) * d, 1.6 + k * 7.4, -10 + Math.sin(a + k * 3) * d); m.scale.setScalar(0.8 + k * 1.9); m.material.opacity = 0.34 * ease(0, 0.15, k) * (1 - ease(0.55, 1, k)); }));
  kit.anim.push((t) => {
    q.forEach(([a, b, c, d], i) => { const k = (c + t * (0.28 + d * 0.25)) % 1, R = 0.25 + b * 1.45; o.position.set(4 + Math.cos(a + k * 4) * R, 1.5 + k * 7.6, -10 + Math.sin(a + k * 4) * R); o.scale.set(0.014 + d * 0.028, 0.16 + d * 0.34, 0.014 + d * 0.028).multiplyScalar(ease(0, 0.1, k) * (1 - ease(0.75, 1, k))); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
    rings.forEach((m, i) => { const k = (i / rings.length + t * 0.22) % 1; m.position.set(4, 1.6 + k * 7, -10); m.scale.setScalar(1.75 - k * 0.5); m.material.opacity = 0.75 * ease(0, 0.15, k) * (1 - ease(0.7, 1, k)); });
  });
  return g;
}
// 噴気孔
function geyser({ w, h, d }) {
  const g = new THREE.Group(), B = bag(), r = rng(12);
  B.matte(box(w, h - 0.1, d), '#3c2c52', 0, -0.05, 0);
  B.glow(box(w - 0.3, 0.06, d - 0.3), '#20b8a8', 0, h / 2 - 0.06, 0, 0, 0, 0, 0.9);
  for (const R of [0.45, 0.9, 1.3]) B.glow(torus(R, 0.05, 36), '#90ffe8', 0, h / 2 - 0.02, 0, Math.PI / 2, 0, 0, 1.6);
  for (let i = 0; i < 26; i++) { const a = i * TAU / 26; rock(B, lump(r, 0.17 + r() * 0.1, 1, 0.8), Math.cos(a) * (w / 2 - 0.02), h / 2 - 0.1, Math.sin(a) * (d / 2 - 0.02), r() * 6, '#d8ccdc'); }
  B.flush(g);
  return g;
}

let mood0 = null;
export default {
  ground: GROUND, dust: [0.35, 0.5, '#ffb080'],
  floor: { main: ['#ffffff', '#eee6e2'], station: ['#ffffff', '#e0dcdc'], table: ['#ffffff', '#f0e4dc'], court: ['#ffffff', '#e8e0ee'], parlor: ['#ffffff', '#e0ecf4'], sweets: ['#ffffff', '#ece4ea'], lawn: ['#ffffff', '#ece6e0'] },
  trim: null, rails: (list) => (list.length ? rails(list) : null),
  mat: (name) => mat(name === 'main' ? 'table' : name),
  side,
  skirt: (w) => ({ station: 0.5, court: 0.4, table: 0.7, parlor: 0.8, sweets: 0.5, lawn: 1 }[w.cell.mat] ?? 9),
  thick: 0.25,
  jelly: geyser,
  float: steam,
  mover(m, kit) {
    if (m.skin === 'rover') return rover(m, kit);
    if (m.type === 'bump' || m.type === 'slider') return obstacle(m, kit);
  },
  sheet: (s, kit) => (s.skin === 'panel' ? panelSheet(s, kit) : null),
  goal(G) {
    const g = new THREE.Group(), B = bag(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    B.soft(cyl(1.55, 1.7, 0.08, 40), '#5a3420', x, G.h + 0.01, z); B.glow(torus(1.55, 0.06, 60), '#7ae8ff', x, G.h + 0.1, z, Math.PI / 2, 0, 0, 2.2);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; B.matte(ico(0.14), '#e8e4f0', x + Math.cos(a) * 1.75, G.h + 0.08, z + Math.sin(a) * 1.75, a, a, 0); }
    B.flush(g);
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: '#604020' });
    for (const [a, b] of [[0.14, 0.14], [c.w - 0.14, c.d - 0.14]]) { const e = fx(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), lamp)); e.position.set(c.x + a, c.h + 0.75, c.z + b); g.add(e); g.add(mesh(cyl(0.04, 0.06, 0.6, 6), std({ color: '#b8b0c0', metalness: 0.6 }), c.x + a, c.h + 0.3, c.z + b)); }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; lamp.color.set(on ? '#60ffc0' : '#ffb040').multiplyScalar(on ? 2.4 : 1.2 + 0.5 * Math.sin(t * 3)); for (const e of g.children) if (e.material === lamp) e.rotation.y = t * 1.5; });
    return g;
  },
  sky(g, W, H) { g.fillStyle = '#3a1410'; g.fillRect(0, 0, W, H); },
  mood(t, w, { sun, fill, rim, haze, bloom, dust, dt }) {
    const b = w.ball;
    // 場面の目標: 0 砂嵐の夕方、1 夜、2 青い夜明け、3 花の咲いた朝
    let to = 0;
    if (b.z < 33 && b.z > 16) to = ease(33, 20, b.z);
    else if (b.z <= 16 && b.x > 1.8) to = 1;
    if (b.x <= 1.8 && b.z < -5) to = 1.6 + 0.6 * ease(1, -18, b.x);
    if (w.kichi?.t0 != null && b.z < -5) to = Math.max(to, 2);
    if (w.done) to = 3;
    const p = air.phase.value, far = Math.abs(to - p) > 1.3 && !w.done;
    air.phase.value = far || mood0 !== w ? to : p + (to - p) * Math.min(1, (dt || 0.016) * (w.done ? 1.2 : 2.2));
    mood0 = w;
    air.time.value = t % 1000;
    const inCave = ease(14, 8, b.z) * (b.x > 1 && b.y < 6.5 ? 1 : 0);
    air.cave.value += (inCave - air.cave.value) * (far || Math.abs(inCave - air.cave.value) > 0.9 ? 1 : 0.05); air.scroll.value.set((b.x - b.z) * 0.06, (b.x + b.z) * 0.03);
    const q = air.phase.value, cave = air.cave.value;
    if (dust) dust.material.opacity = 0.75 * (1 - ease(0.15, 0.8, q));
    const mix = (...c) => { const i = Math.min(c.length - 2, Math.floor(q)); return C(c[i]).lerp(C(c[i + 1]), clamp(q - i)); };
    sun.color.copy(mix('#ffc4a0', '#9aaeff', '#a8d4ff', '#fff0d8')).lerp(C('#8ad8ff'), cave);
    const at = (...v) => { const i = Math.min(v.length - 2, Math.floor(q)); return v[i] + (v[i + 1] - v[i]) * clamp(q - i); };
    sun.intensity = at(2.6, 1.5, 2.2, 3) * (1 - 0.55 * cave);
    if (fill) fill.color?.copy(mix('#5a70c8', '#5040b0', '#5a70d0', '#ffd0b0'));
    if (rim) { rim.color.copy(mix('#80b0ff', '#c0a0ff', '#80c8ff', '#ffe0c0')); rim.intensity = at(1.2, 1.8, 2, 1.4); }
    haze.color.copy(mix('#7a4858', '#181040', '#4a68a8', '#c8d8f0')).lerp(C('#0c3a60'), cave);
    if (bloom) bloom.strength = at(0.32, 0.6, 0.45, 0.3) + cave * 0.15;
  },
  react(e, api) {},
  build(kit) {
    const { group, anim, world } = kit, r = rng(2027);
    mood0 = null; air.phase.value = 0; air.cave.value = 0; FEET = [];
    group.add(ground(8, 12), edges(kit.lv));
    const zones = [...Array(6)].map(() => { const z = new THREE.Group(); group.add(z); return z; });
    padZone(zones[0], anim, r); bridgeZone(zones[1], r); moonZone(zones[2], anim, r); caveZone(zones[3], anim, r); dawnZone(zones[4], anim, r, world); domeZone(zones[5], anim, r);
    paintFeet();
    anim.push((t, w) => {
      const b = w.ball;
      // 画面に映らない場所は描かない
      zones[0].visible = b.z > 22; zones[1].visible = b.z > 8 && b.x > 8; zones[2].visible = b.z > 0 && b.x > -8;
      zones[3].visible = b.z < 24 && b.x > -12; zones[4].visible = b.z < 6 && b.x > -32; zones[5].visible = b.x < -6 && b.z < 6;
    });
    // 跳んでいる玉の光の尾。今の速さから通ってきた道をたどる
    { const n = 16, im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: C('#a0ffee').multiplyScalar(1.6), transparent: true, opacity: 0.8, depthWrite: false }), n), o = new THREE.Object3D();
      im.frustumCulled = false; group.add(fx(im));
      anim.push((t, w) => {
        const b = w.ball, G = w.g ?? 16;
        im.visible = !b.ground && b.y > 5.2 && Math.hypot(b.vx, b.vz) > 1; if (!im.visible) return;
        for (let i = 0; i < n; i++) { const u = (i + 1) * 0.055, y = b.y - b.vy * u - G * u * u / 2; o.position.set(b.x - b.vx * u, y + Math.sin(t * 9 + i * 2) * 0.05, b.z - b.vz * u); o.rotation.set(t * 3 + i, i, 0); o.scale.setScalar(y < 4.2 ? 0 : 1 - i / n); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
        im.instanceMatrix.needsUpdate = true;
      });
    }
    // 吹きつける砂の筋
    const n = 260, im = new THREE.InstancedMesh(box(0.7, 0.018, 0.018), new THREE.MeshBasicMaterial({ color: '#ffc890', transparent: true, opacity: 0.55, depthWrite: false }), n), o = new THREE.Object3D(), q = [...Array(n)].map(() => [r() * 30, r() * 8, r() * 30, 0.6 + r()]);
    im.frustumCulled = false; group.add(fx(im));
    anim.push((t, w) => {
      const k = 1 - ease(0.1, 0.7, air.phase.value), b = w.ball; im.visible = k > 0.02; if (!im.visible) return;
      q.forEach(([x, y, z, s], i) => { const u = (x + t * 11 * s) % 30; o.position.set(b.x - 15 + u, b.y - 2 + y + Math.sin(u + i) * 0.2, b.z - 15 + z + u * 0.15); o.rotation.set(0, -0.15, 0); o.scale.set(s * k, k, k); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.instanceMatrix.needsUpdate = true;
    });
  },
};
