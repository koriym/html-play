// 「空のある洞くつ」の見た目。朝もやの川、玉の灯りだけの水路、天井の抜けた大広間、星の穴。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const COLUMN = [-13.5, -11], MOUTH = V3(-20, 10.5, -19);
// 青く光る石。道を照らす目じるしにもなる
const GLOW = [[24.5, 8, 21], [23.6, 8.2, 16.4], [19, 7.8, 26.5], [15, 6.4, 20.4], [11, 7.9, 17.5], [11.2, 8, 12.8], [29.5, 8, 21.6], [16.6, 8, 15], [19.4, 8.4, 19], [30.5, 8.5, 26.6]];
const U = {
  uBall: { value: V3(0, 0, 0) }, uFloat: { value: Array.from({ length: 12 }, () => V3(0, -99, 0)) }, uEye: { value: V3(30, 30, 30) }, uNight: { value: 0 }, uHide: { value: 0 }, uGold: { value: 0 }, uTime: { value: 0 },
  uGlow: { value: GLOW.map((p) => V3(...p)) },
};

// まっくらになる範囲。シェーダの darkAt と同じ形
const darkAt = (x, y, z) => Math.max(smooth(10.6, 12.4, x) * smooth(9.4, 12.4, z), smooth(13.5, 16.5, x)) * (1 - smooth(30.5, 37.5, x));
const NOISE = `
float hsh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

// 岩の肌。地層のしま、濡れた照り返し、暗い所では玉の灯りと光る石だけ
function cave(m, strata = 0) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvB=q.xyz;}');
    if (strata > 0) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.1,smoothstep(.56,.72,vn(vec3(vB.x*2.4,vB.y*.3,vB.z*2.4))));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float lay=vB.y*1.7+vn(vB*.75)*3.2+vn(vB*2.7)*.7+vB.x*.12;float hh=smoothstep(0.,.22,abs(fract(lay)-.5))*.55+vn(vB*3.1)*.9+vn(vB*8.3)*.35;
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1);
 normal=normalize(abs(det)*normal-sign(det)*(dFdx(hh)*R1+dFdy(hh)*R2)*.2);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vB;uniform vec3 uBall,uEye,uGlow[${GLOW.length}],uFloat[12];uniform float uNight,uGold,uTime,uHide;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{float n=vn(vB*1.7)*.6+vn(vB*5.3)*.4;
 float band=vn(vec3(vB.y*3.2+vn(vB*.6)*2.2,0.,0.));
 diffuseColor.rgb*=.72+.56*n;
 if(${strata>0}){float lay=vB.y*1.7+vn(vB*.75)*3.2+vn(vB*2.7)*.7+vB.x*.12;
  diffuseColor.rgb*=.84+.34*hsh(vec3(floor(lay),3.,7.));
  diffuseColor.rgb*=1.-.42*(1.-smoothstep(.02,.1,abs(fract(lay)-.5)))*smoothstep(.3,.6,vn(vB*1.9));
  vec3 fn=normalize(cross(dFdx(vB),dFdy(vB)));
  float moss=smoothstep(.35,.75,abs(fn.y))*smoothstep(.36,.56,vn(vB*1.25))*(1.-smoothstep(10.6,12.4,vB.x)*(1.-smoothstep(30.5,37.5,vB.x)));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.035,.13,.02),vec3(.2,.36,.05),vn(vB*11.)),moss*.92);}
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.62,.55,.52),vec3(1.22,1.14,.98),band),${strata.toFixed(2)});
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.95,.5),smoothstep(.55,.75,vn(vB*.55))*(1.-smoothstep(9.,12.,vB.x))*.8);}`)
      .replace('#include <opaque_fragment>', `{
 float dk=max(smoothstep(10.6,12.4,vB.x)*smoothstep(9.4,12.4,vB.z),smoothstep(13.5,16.5,vB.x))*(1.-smoothstep(30.5,37.5,vB.x));
 vec3 L=uBall+vec3(0.,.9,0.)-vB;float d=length(L);
 float a=pow(clamp(1.-d/5.6,0.,1.),1.5);
 vec3 nn=normalize(cross(dFdx(vB),dFdy(vB)));vec3 vv=normalize(uEye-vB);if(dot(nn,vv)<0.)nn=-nn;
 vec3 g=vec3(0.);for(int i=0;i<${GLOW.length};i++){float k=clamp(1.-distance(vB,uGlow[i])/4.2,0.,1.);g+=k*k*vec3(.12,.75,.9);}
 float sp=pow(max(dot(nn,normalize(normalize(L)+vv)),0.),70.)*a*smoothstep(.4,.9,vn(vB*5.1));
 vec3 wm=vec3(0.);for(int i=0;i<12;i++){vec3 D=uFloat[i]+vec3(0.,.3,0.)-vB;float k=clamp(1.-length(D)/3.4,0.,1.);wm+=k*k*(.35+.65*max(dot(nn,normalize(D)),0.))*vec3(2.2,1.05,.3);}
 vec3 lamp=vec3(.05,.078,.125)+max(dot(nn,vec3(-.78,.55,-.3)),0.)*vec3(.08,.3,.46)+max(dot(nn,vec3(.2,.95,.2)),0.)*vec3(.04,.07,.1)+wm+a*vec3(2.1,1.7,1.2)*(.45+.55*max(dot(nn,normalize(L)),0.))+g*1.1;
 float fl=smoothstep(.52,.8,vn(vec3(vB.x*3.2,vB.y*.3,vB.z*3.2)));
 vec3 lit=diffuseColor.rgb*lamp*(.7+.75*fl)+g*.02+sp*vec3(.55,.7,.8)+fl*(g*.1+max(dot(nn,vec3(-.78,.55,-.3)),0.)*vec3(.004,.022,.036));
 outgoingLight=mix(outgoingLight*mix(1.,.05,uHide),lit,dk);}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cave' + strata;
  return m;
}

const mats = {};
const mat = (k, o, strata) => (mats[k] ||= cave(phys(o), strata));
const stoneTex = () => mats.tex ||= (() => {
  const t = canvasTex(512, (g, s) => {
    const r = rng(17); g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = ['#efe8d8', '#b9ad99', '#cbb99a', '#a8a49a'][i % 4]; g.globalAlpha = 0.18 + r() * 0.25;
      const x = r() * s, y = r() * s, w = 4 + r() ** 3 * 60;
      for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + dx, y + dy, w, w * (0.4 + (i % 5) * 0.12), i, 0, TAU); g.fill(); }
    }
    // 流れ石の細い縁
    g.globalAlpha = 0.22; g.strokeStyle = '#8b7f6c'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = r() * s; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + i) * 14 + Math.sin(x / s * TAU * 5 + i * 3) * 5); g.stroke(); }
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const M = {
  floor: () => mat('floor', { vertexColors: true, map: stoneTex(), bumpMap: stoneTex(), bumpScale: 2.5, roughness: 0.42 }, 0),
  moss: () => mat('moss', { vertexColors: true, map: stoneTex(), bumpMap: stoneTex(), bumpScale: 3, roughness: 0.85 }, 0),
  side: () => mat('side', { color: '#8c8070', map: stoneTex(), bumpMap: stoneTex(), bumpScale: 4, roughness: 0.55, side: THREE.DoubleSide }, 1),
  rock: () => mat('rock', { color: '#ffffff', roughness: 0.5, map: stoneTex(), bumpMap: stoneTex(), bumpScale: 2 }, 0.8),
  drip: () => mat('drip', { color: '#ffffff', roughness: 0.3, clearcoat: 0.4 }, 0.6),
  leaf: () => mat('leaf', { color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide }, 0),
  wood: () => mat('wood', { color: '#8a5f3a', map: stoneTex(), roughness: 0.6 }, 0),
  pearl: () => mat('pearl', { color: '#f4ecdf', roughness: 0.16, clearcoat: 1, iridescence: 0.5 }, 0),
  stream: () => mat('stream', { color: '#ffffff', vertexColors: true, map: stoneTex(), bumpMap: stoneTex(), bumpScale: 3, roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide }, 0),
};
const emit = (c, k) => new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(k) });
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

// でこぼこの岩。同じ形が並ばないように数種類
function lumps(seed, detail = 1) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, r = rng(seed);
  for (let i = 0; i < p.count; i++) { const q = 0.72 + r() * 0.56; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); }
  g.computeVertexNormals(); return g;
}
// 三角の寄せ集め。[頂点3つ, 法線] の並びから作る
function faces(list) {
  const pos = [], nor = [];
  for (const [a, b, c, n] of list) for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
function leaflet(list, c, n, size, r) {
  const t = V3(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(), b = V3().crossVectors(n, t);
  const tip = c.clone().addScaledVector(t, size).addScaledVector(n, -size * 0.25), back = c.clone().addScaledVector(t, -size * 0.7);
  list.push([tip, c.clone().addScaledVector(b, size * 0.5), back, n], [tip, back, c.clone().addScaledVector(b, -size * 0.5), n]);
}
// 葉の房。半径 1
function tuft(seed, n, size) {
  const r = rng(seed), list = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 1.5, a = i * 2.4 + r(), d = V3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    leaflet(list, d.clone().multiplyScalar(0.55 + r() * 0.45), d.add(V3(0, 0.7, 0)).normalize(), size * (0.75 + r() * 0.5), r);
  }
  return faces(list);
}
// しだ。弓なりの葉を放射状に
function fern(seed) {
  const r = rng(seed), list = [], up = V3(0, 1, 0);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + r() * 0.5, len = 0.7 + r() * 0.45, side = V3(-Math.sin(a), 0, Math.cos(a));
    const at = (t) => V3(Math.cos(a) * len * t, len * (1.5 * t - 1.25 * t * t), Math.sin(a) * len * t);
    const edge = (t, w) => [at(t).addScaledVector(side, w), at(t).addScaledVector(side, -w)];
    const [p, q] = edge(0.05, 0.02), [c, d] = edge(0.35, 0.2), [e, f] = edge(0.68, 0.15), tip = at(1);
    list.push([p, c, d, up], [p, d, q, up], [c, e, d, up], [d, e, f, up], [e, tip, f, up]);
  }
  return faces(list);
}
// 垂れるつる。長さ 1
function liana(seed) {
  const r = rng(seed), list = [];
  for (let i = 0; i < 11; i++) { const t = i / 11; leaflet(list, V3(Math.sin(t * 7 + seed) * 0.05 + (r() - 0.5) * 0.08, -t, (r() - 0.5) * 0.08), V3(r() - 0.3, 0.5, r() - 0.3).normalize(), 0.085 * (1 - t * 0.4), r); }
  return faces(list);
}
// 水路の鍾乳石。回転体の輪郭 [半径, 高さ]
const turned = (pts, seg) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); g.computeVertexNormals(); return g; };
const DRAPE = [[1, 0], [0.86, 0.12], [0.9, 0.2], [0.62, 0.38], [0.66, 0.46], [0.42, 0.66], [0.44, 0.74], [0.18, 0.92], [0.001, 1]];
const TIERS = [[1, 0], [0.92, 0.16], [0.5, 0.2], [0.76, 0.4], [0.38, 0.46], [0.56, 0.66], [0.24, 0.72], [0.3, 0.9], [0.001, 1]];
const HOURGLASS = [[1.15, 0], [0.78, 0.12], [0.62, 0.34], [0.54, 0.5], [0.66, 0.68], [0.86, 0.86], [1.25, 1]];
// 流れ石の柱。縦の溝と横の段。高さ 2、半径 1
function column(seed) {
  const g = new THREE.CylinderGeometry(0.62, 1, 2, 11, 5), p = g.attributes.position, r = rng(seed), k = 4 + (seed % 3);
  const ledge = Array.from({ length: 8 }, () => 0.8 + r() * 0.45), ph = r() * TAU;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), row = Math.round((y + 1) * 2.5);
    const q = ledge[row] * (1 + 0.2 * Math.abs(Math.sin(a * k + ph + row * 0.25)) + 0.08 * Math.sin(a * 2 + row));
    p.setXYZ(i, x * q, y > 0.99 ? y * (0.9 + 0.1 * Math.sin(a * 3 + ph)) : y, z * q);
  }
  g.computeVertexNormals(); return g;
}
// つらら石。ふくらみとくびれを重ねる
function icicle(seed) {
  const r = rng(seed), pts = [new THREE.Vector2(0.001, -1)];
  for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push(new THREE.Vector2(t ** 1.3 * (0.75 + r() * 0.5) + 0.03, -1 + t)); }
  pts.push(new THREE.Vector2(0.001, 0.02));
  return new THREE.LatheGeometry(pts, 6);
}
// 置き場所をためて、形ごとに 1 回の描画にする
function scatter(geos, material) {
  const lists = geos.map(() => []), o = new THREE.Object3D(); let n = 0;
  return {
    add(x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.updateMatrix(); lists[n++ % geos.length].push([o.matrix.clone(), color]); },
    into(g, cast = false) {
      geos.forEach((geo, i) => {
        if (!lists[i].length) return;
        const m = new THREE.InstancedMesh(geo, material, lists[i].length);
        lists[i].forEach(([mx, c], k) => { m.setMatrixAt(k, mx); m.setColorAt(k, lin(c)); });
        m.castShadow = cast; m.receiveShadow = true; g.add(m);
      });
    },
  };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const ROCK = ['#8d8172', '#6f6a62', '#a39580', '#5d5852', '#9a8a70', '#7b7a74'];
const PALE = ['#d8ccb4', '#c4b498', '#b7ab98', '#e0d8c4'];
const GREEN = ['#2f7a3e', '#4a9a44', '#1f5c38', '#79b04a', '#356b30'];

// 道を隠さない所だけに置く。カメラは (1, .98, 1) の向きから見る
const DIR = V3(1, 0.98, 1), DD = DIR.lengthSq();
function guard(lv) {
  const pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, c.h[0], c.z + 0.5]);
  for (const s of lv.sheets) s.pts.forEach((p, i) => { if (i % 4 === 0) pts.push([p[0], p[1], p[2]]); });
  for (const x of [13.5, 14.5, 15.5, 16.5]) pts.push([x, 7, 17], [x, 7, 18]);
  for (let y = 2; y <= 16; y += 1.4) { if (y < 10) pts.push([-13.5, y, 2], [-13.5, y, 4]); if (y >= 8) pts.push([-13.5, y, -10], [-13.5, y, -12]); }
  return (x, y, z, rad) => {
    for (const q of pts) {
      const dx = x - q[0], dy = y - q[1], dz = z - q[2];
      if (Math.hypot(dx, dz) < rad + 0.75 && y + rad > q[1] - 0.1 && y - rad < q[1] + 1.2) return false;
      const k = (dx * DIR.x + dy * DIR.y + dz * DIR.z) / DD;
      if (k > 0 && Math.hypot(dx - k * DIR.x, dy - k * DIR.y, dz - k * DIR.z) < rad + 0.9) return false;
    }
    return true;
  };
}

// 天井の穴は、見せ場と終わりの向きから見えるようにあけておく
const VIEWS = [V3(1, 0.6, 1), V3(1, 0.4, 1)].map((v) => v.normalize());
const openSky = (x, y, z, s) => VIEWS.every((d) => {
  const p = V3(x, y, z).sub(MOUTH), k = p.dot(d);
  return k < -4 || k > 24 || p.addScaledVector(d, -k).length() > 7.5 + s;
});

// ゴールの奥は低くして、星空を見せる
const belowSky = (x, z, top) => x + z + 28 > -4 || top < 12.5;

// 道の下の崖。垂れ幕のような流れ石と地層
function cliffs(g, lv, r) {
  const rock = scatter([lumps(1), lumps(2), lumps(3)], M.rock()), drip = scatter([icicle(5), icicle(9)], M.drip()), vine = scatter([liana(1), liana(2)], M.leaf()), q = rng(91);
  for (const w of lv.walls) {
    if (!w.open || w.cell.mat === 'crumble') continue;
    const { a, b } = w, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
    const front = (a[0] === b[0] && !lv.cells.has(Math.floor(x + 0.5) + ',' + Math.floor(z))) || (a[2] === b[2] && !lv.cells.has(Math.floor(x) + ',' + Math.floor(z + 0.5)));
    if (!front) continue;
    for (let i = 0; i < 2; i++) {
      const u = r() - 0.5, len = 0.8 + r() * 2.4, rad = 0.14 + r() * 0.26;
      drip.add(x + (a[0] === b[0] ? 0.05 : u), y - 0.12, z + (a[2] === b[2] ? 0.05 : u), rad, len, rad, pick(r, PALE), r() * TAU);
    }
    const s = 0.45 + r() * 0.55;
    if (x < 11 && z < 12) for (let i = 0; i < 2; i++) if (q() < 0.55) vine.add(x + (a[0] === b[0] ? 0.16 : q() - 0.5), y - 0.05, z + (a[2] === b[2] ? 0.16 : q() - 0.5), 0.8 + q() * 1.6, 0.8 + q() * 1.6, 0.8 + q() * 1.6, pick(q, GREEN), q() * TAU);
    rock.add(x, y - 1.7 - r(), z, s, s * (1.2 + r()), s, pick(r, ROCK), r() * TAU, r(), r());
    rock.add(x - 0.3, y - 3.6 - r(), z - 0.3, 0.9 + r() * 0.6, 1.2 + r(), 0.9 + r() * 0.6, pick(r, ROCK), r() * TAU);
  }
  rock.into(g); drip.into(g); vine.into(g);
}

// まわりの岩、石筍、天井からのつらら石
function cavern(g, lv, r, ok) {
  // 浮き灯の手前には石筍を立てない
  const lit = floating(lv), clear = (x, z) => lit.every((p) => { const a = (x - p.x + z - p.z) * 0.707, b = (x - p.x - z + p.z) * 0.707; return Math.abs(b) > 1.3 || a < -0.8 || a > 3.6; });
  const rock = scatter([lumps(11), column(12), lumps(13, 0), column(14)], M.rock());
  // 地の底。起伏のある岩の原
  const floor = new THREE.PlaneGeometry(130, 110, 64, 54); floor.rotateX(-Math.PI / 2);
  const p = floor.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 4, z = p.getZ(i) + 4; p.setXYZ(i, x, -3.2 + Math.sin(x * 0.41) * Math.cos(z * 0.33) * 1.4 + Math.sin(x * 1.3 + z) * 0.35 + r() * 0.3, z); }
  floor.computeVertexNormals();
  const green = scatter([fern(3), fern(4), tuft(7, 14, 0.5)], M.leaf()), q = rng(92);
  const fm = shade(new THREE.Mesh(floor, mat('ground', { color: '#4c5844', roughness: 0.6 }, 0))); fm.castShadow = false; g.add(fm);
  for (let i = 0; i < 755; i++) {
    const x = -34 + r() * 66, z = -30 + r() * 66, big = 0.5 + r() ** 2 * 2.6, tall = 0.6 + r() * 2.4;
    // 大広間の手前は大岩が画面をふさぐので小さくする
    const s = x > -10 && x < 18 && z < 22 ? Math.min(big, 1.4) : big;
    if (x < 11 && z < 12 && x > -25 && z > -19) continue;
    let top = -99;
    for (const c of lv.cells.values()) { const d = Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z); if (d < 4.5 && c.h[0] > top) top = c.h[0]; }
    const y = top > -99 ? top - 1.5 + r() * 2 : -2 + r() * 3;
    if (ok(x, y, z, s * Math.max(1, tall * 0.8)) && openSky(x, y + s * tall * 0.5, z, s) && belowSky(x, z, y + s * tall)) {
      rock.add(x, y, z, s, s * tall, s, pick(r, ROCK), r() * TAU, r() * 0.4, r() * 0.4);
      const top2 = y + s * tall * 0.78;
      if (x < 16 && z < 24 && q() < 0.75) green.add(x + (q() - 0.5) * s * 0.6, top2, z + (q() - 0.5) * s * 0.6, s * 0.55, s * 0.5, s * 0.55, pick(q, GREEN), q() * TAU);
    }
  }
  // 水路の壁ぎわ。針、段々の皿、天井とつながる柱、ひだの幕の 4 種類を固めて置く
  const needle = scatter([icicle(21), icicle(22)], M.drip()), tier = scatter([turned(TIERS, 8)], M.drip()), pillar = scatter([turned(HOURGLASS, 8)], M.drip()), curtain = scatter([turned(DRAPE, 16), turned(DRAPE, 11)], M.drip());
  for (let i = 0; i < 360; i++) {
    const x = 9 + r() * 24, z = 7 + r() * 24;
    let d = 99, h = 7; for (const c of lv.cells.values()) { const q = Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z); if (q < d) { d = q; h = c.h[0]; } }
    if (d < 1.1 || d > 4.5 || h > 9 || !clear(x, z)) continue;
    const kind = i % 9 === 0 ? 2 : Math.floor(Math.abs(Math.sin(Math.floor(x / 3) * 12.9 + Math.floor(z / 3) * 78.2)) * 43) % 4, k = r(), base = 5.4, up = h - base;
    if (kind === 0) { const len = up + 0.3 + k * k * 2.2, w = 0.1 + r() * 0.14; if (ok(x, base + len * 0.7, z, len * 0.3)) needle.add(x, base, z, w, len, w, pick(r, ['#fff6e2', '#e8e0cc']), r() * TAU, Math.PI); }
    else if (kind === 1) { const len = up + 0.2 + k * 1.1, w = 0.4 + r() * 0.45; if (ok(x, base + len * 0.6, z, w)) tier.add(x, base, z, w, len, w, pick(r, ['#c8a474', '#b08458', '#dcc498']), r() * TAU); }
    else if (kind === 2) { const w = 0.38 + r() * 0.3, len = 3.6 + k * 2; if (d > 1.7 && ok(x, base + len * 0.5, z, w * 2) && ok(x, base + len * 0.85, z, w * 2)) pillar.add(x, base, z, w, len, w, pick(r, ['#b49080', '#9a7468', '#c8ac98']), r() * TAU); else if (ok(x, h, z, w)) tier.add(x, base, z, w, up + 0.3, w, '#c87c38', r() * TAU); }
    else { const len = up + 0.6 + k * 1.6, w = 0.55 + r() * 0.5; if (ok(x, base + len * 0.6, z, w)) curtain.add(x, base, z, w, len, w * 0.45, pick(r, ['#8fb0c8', '#a8c4d0', '#7494b4']), r() * TAU); }
    if (x > 19 && r() < 0.3 && ok(x, h + 4.5, z, 1.6)) needle.add(x, h + 6, z, 0.3 + r() * 0.3, 1.5 + r() * 2.5, 0.3 + r() * 0.3, pick(r, PALE), r() * TAU);
  }
  // 広間に間をあけて立つ、背の高い石筍
  const tower = scatter([column(151), column(152), column(153)], M.rock());
  for (const [x, z, h, w] of [[-24, 2, 6.5, 1.5], [-21, 8, 4, 1.1], [3, -13, 5.5, 1.3], [8, -8, 3, 0.9], [-8, -17, 7, 1.6], [-27, -8, 8, 1.8], [-3, -7, 2.2, 0.6], [-20, -3, 3, 0.8], [6, -19, 8, 2], [-14, 12, 3.5, 1]]) {
    for (let k = 0; k < 3; k++) { const q = 1 - k * 0.3, y = -3 + h * (k * 0.55 + 0.5); if (ok(x, y, z, w * q) && belowSky(x, z, y + h * 0.5 * q)) tower.add(x + (r() - 0.5) * 0.4, y, z + (r() - 0.5) * 0.4, w * q, h * 0.5 * q + 0.4, w * q, pick(r, PALE), r() * TAU); }
  }
  tower.into(g); rock.into(g); green.into(g); needle.into(g); tier.into(g); pillar.into(g); curtain.into(g);
}

// 大広間の奥の壁と、抜けた天井の穴
function hole(g, r, ok, anim) {
  const rock = scatter([column(31), column(32), column(33), column(34)], M.rock()), leaf = scatter([tuft(41, 28, 0.36)], M.leaf()), vine = scatter([icicle(51)], M.leaf());
  const n = DIR.clone().normalize(), right = V3(1, 0, -1).normalize(), up = V3().crossVectors(n, right).normalize();
  const at = (u, v, back = 0) => MOUTH.clone().addScaledVector(right, u).addScaledVector(up, v).addScaledVector(n, -back);
  for (let i = 0; i < 340; i++) {
    const a = r() * TAU, q = 1 + r() ** 1.7 * 2.6, u = Math.cos(a) * 9.5 * q, v = Math.sin(a) * 6.5 * q, s = 1.3 + r() * 2.2;
    const p = at(u, v, r() * 4), tall = s * (1.2 + r() * 1.4);
    if (p.y < -4 || !ok(p.x, p.y, p.z, s) || !belowSky(p.x, p.z, p.y + tall) || (q > 1.5 && !openSky(p.x, p.y + tall * 0.4, p.z, s * 0.5))) continue;
    rock.add(p.x, p.y, p.z, s * 0.75, tall, s * 0.75, q < 1.35 ? pick(r, ['#c9b792', '#dccb9f', '#a39d80']) : pick(r, ['#6d685f', '#57544f', '#7d7566']), r() * TAU, (r() - 0.5) * 0.25, (r() - 0.5) * 0.25);
    if (q < 1.4 && v > -3) {
      const t = at(u * 0.9, v * 0.9, -1.5);
      leaf.add(t.x, t.y, t.z, 0.9 + r(), 0.5 + r() * 0.5, 0.9 + r(), pick(r, GREEN), r() * TAU);
      if (v > 3 && r() < 0.5) vine.add(t.x, t.y - 0.2, t.z, 0.22 + r() * 0.2, 1 + r() * 1.8, 0.22 + r() * 0.2, pick(r, GREEN), r() * TAU);
    }
  }
  rock.into(g); leaf.into(g); vine.into(g);
  // 穴の向こうの空
  const sky = new THREE.ShaderMaterial({
    uniforms: U, fog: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uNight,uGold,uTime,uHide;varying vec2 v;${NOISE}
void main(){vec2 d=v-.5;if(uNight>.5||length(d)*2.>.8+.2*vn(vec3(normalize(d+1e-4)*5.,1.)))discard;vec3 c=mix(vec3(1.5,1.55,1.45),vec3(.42,.72,1.15),smoothstep(.3,.95,v.y));
 float cl=smoothstep(.55,.8,vn(vec3(v*vec2(5.,9.)+vec2(uTime*.05,0.),0.)));c=mix(c,vec3(1.6),cl*.6);
 c=mix(c,mix(vec3(2.,.95,.35),vec3(.75,.42,.6),v.y),uGold);
 vec3 nt=mix(vec3(.04,.07,.17),vec3(.005,.012,.045),v.y);vec2 q=v*90.;float st=step(.965,hsh(vec3(floor(q),1.)))*smoothstep(.32,0.,length(fract(q)-.5));
 nt+=st*vec3(2.6,2.6,3.)*(.6+.4*sin(uTime*2.+hsh(vec3(floor(q),2.))*30.));c=mix(c,nt,uNight);gl_FragColor=vec4(c*(1.-uHide*.97),1.);}`,
  });
  const disc = fx(new THREE.Mesh(new THREE.CircleGeometry(1, 48), sky)); disc.scale.set(13, 9.5, 1); disc.position.copy(at(0, 0, 3)); disc.lookAt(disc.position.clone().add(n)); g.add(disc);
}

// 天井の穴から差す光の束と、その中を舞うちり
const beam = (color, power) => new THREE.ShaderMaterial({
  uniforms: { ...U, col: { value: lin(color) }, pw: { value: power } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: 'varying vec2 v;varying float e;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform vec3 col;uniform float pw,uTime,uNight,uGold,uHide;varying vec2 v;varying float e;${NOISE}
void main(){float s=.55+.45*vn(vec3(v.x*26.,v.y*1.5-uTime*.12,0.));float a=pow(max(e,0.),2.2)*smoothstep(0.,.25,v.y)*(1.-smoothstep(.75,1.,v.y))*s*pw;
 vec3 c=mix(col,vec3(1.,.55,.2),uGold);c=mix(c,vec3(.25,.4,.9),uNight);gl_FragColor=vec4(c*a*(1.-uNight*.45)*(1.-uHide),1.);}`,
});
function shaft(g, r, anim) {
  const to = V3(COLUMN[0], 3, COLUMN[1]), from = MOUTH.clone(), d = from.clone().sub(to), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize());
  for (const [a, b, p] of [[2.6, 1.8, 0.34], [4.6, 3, 0.2], [7, 4.4, 0.1]]) {
    const m = fx(new THREE.Mesh(new THREE.CylinderGeometry(b, a, len + 7, 40, 1, true), beam('#ffe9b8', p))); m.quaternion.copy(q); m.position.copy(to).addScaledVector(d, len / 2 - 2); g.add(m);
  }
  const N = 520, pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) seed.push([r(), r() * TAU, Math.sqrt(r()) * 4.6]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = fx(new THREE.Points(geo, new THREE.PointsMaterial({ color: lin('#fff0c0').multiplyScalar(1.8), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  pts.frustumCulled = false; g.add(pts);
  const x = V3(1, 0, 0).applyQuaternion(q), z = V3(0, 0, 1).applyQuaternion(q), up = V3(0, 1, 0).applyQuaternion(q);
  anim.push((t) => {
    seed.forEach(([h, a, rad], i) => {
      const s = ((h + t * 0.008) % 1) * len, an = a + t * 0.06;
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = to.getComponent(k) + up.getComponent(k) * s + x.getComponent(k) * Math.cos(an) * rad + z.getComponent(k) * Math.sin(an) * rad;
    });
    geo.attributes.position.needsUpdate = true;
  });
}

// 雲ともや。ふちが透ける丸を寄せる
function puffs(g, r, anim, list, color, alpha) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, col: { value: lin(color) }, al: { value: alpha } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying float e,h;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*mat3(instanceMatrix)*normal),normalize(-p.xyz)));h=position.y;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 col;uniform float al,uNight,uGold,uHide;varying float e,h;void main(){vec3 c=col*(.78+.3*h);c=mix(c,c*vec3(1.25,.82,.55),uGold);c=mix(c,c*vec3(.16,.24,.45),uNight);gl_FragColor=vec4(c,pow(max(e,0.),2.6)*al*(1.-uHide));}',
  });
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), m, list.length * 9), o = new THREE.Object3D(), base = [];
  list.forEach(([x, y, z, s]) => { for (let i = 0; i < 9; i++) base.push([x + (r() - 0.5) * s * 3.2, y + (r() - 0.5) * s * 0.7, z + (r() - 0.5) * s * 3.2, s * (0.55 + r() * 0.7), r() * TAU]); });
  const place = (t) => { base.forEach(([x, y, z, s, a], i) => { o.position.set(x + Math.sin(t * 0.11 + a) * 0.7, y + Math.sin(t * 0.23 + a) * 0.15, z + Math.cos(t * 0.09 + a) * 0.7); o.scale.set(s, s * 0.55, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; };
  place(0); anim.push(place); fx(im); im.frustumCulled = false; g.add(im);
}

// 洞くつの中の森。下草のしだ、丸い木、傘の木、細長い木、つる
function forest(g, r, ok, anim) {
  const trunk = scatter([new THREE.CylinderGeometry(0.5, 1, 1, 3, 1, true)], M.wood()), crown = scatter([tuft(61, 26, 0.44), tuft(62, 32, 0.38), tuft(63, 24, 0.46)], M.leaf());
  const ferns = scatter([fern(64), fern(65), fern(66)], M.leaf()), vine = scatter([liana(67), liana(68)], M.leaf());
  const C1 = ['#2f7a3e', '#4a9a44', '#1f5c38', '#8ab850', '#356b30', '#2a6a52', '#a8c04a'];
  for (let i = 0; i < 1550; i++) {
    const x = -30 + r() * 41, z = -24 + r() * 34, base = -2.8 + Math.sin(x * 0.4) * Math.cos(z * 0.33) * 1.2, kind = r(), c = pick(r, C1);
    if (kind < 0.52) { const s = 0.45 + r() * r() * 0.9, y = base + 0.1 + r() * 0.4; if (ok(x, y + s, z, s)) ferns.add(x, y, z, s, s, s, pick(r, ['#5aaa48', '#8ac850', '#3c8a50', '#2f7a3e']), r() * TAU); continue; }
    const tall = r() < 0.3, h = tall ? 1.7 + r() * 2.1 : 0.3 + r() * 0.8, s = tall ? 0.6 + r() * 0.4 : 0.34 + r() * 0.34;
    if (!ok(x, base + h, z, s * 1.4)) continue;
    const lean = (r() - 0.5) * 0.24;
    trunk.add(x, base + h / 2, z, s * 0.09, h, s * 0.09, pick(r, ['#c8b490', '#a89478', '#e0d0b0']), 0, 0, lean);
    const tx = x - Math.sin(lean) * h / 2, ty = base + h;
    if (kind < 0.66) { crown.add(tx, ty, z, s * 1.4, s * 0.45, s * 1.4, c, r() * TAU); if (tall) crown.add(tx + s * 0.3, ty - s * 1.1, z, s * 0.9, s * 0.35, s * 0.9, pick(r, C1), r() * TAU); }
    else if (kind < 0.84) { crown.add(tx, ty, z, s, s * 0.85, s, c, r() * TAU); crown.add(tx + s * 0.7, ty - s * 0.45, z + (r() - 0.5) * s, s * 0.6, s * 0.5, s * 0.6, pick(r, C1), r() * TAU); }
    else crown.add(tx, ty, z, s * 0.6, s * 1.6, s * 0.6, c, r() * TAU);
    if (tall && r() < 0.4) vine.add(tx + s * 0.6, ty, z + s * 0.4, h * 0.6, h * 0.6, h * 0.6, c, r() * TAU);
  }
  trunk.into(g); crown.into(g); ferns.into(g); vine.into(g);
}

// 段々の皿。青緑の水と、波打つ石の縁
function pools(g, r, anim) {
  const water = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime,uNight,uGold;varying vec2 v;varying vec3 w;${NOISE}
void main(){float d=length(v-.5)*2.;float n=vn(vec3(w.xz*2.6+uTime*.25,uTime*.3)),n2=vn(vec3(w.xz*3.1-uTime*.2,5.));
 float c=pow(1.-abs(n-n2),9.);vec3 col=mix(vec3(.01,.16,.2),vec3(.12,.66,.6),d*d)+c*vec3(.6,1.,.85);col=mix(col,col*vec3(1.6,.8,.5),uGold);col*=1.-uNight*.6;gl_FragColor=vec4(col,.7*smoothstep(1.,.9,d));}`,
  });
  const rim = [], ws = [], rooms = [[8, 7, 6.1], [5, 7, 5.2], [5, 4, 4.3], [2, 4, 3.4], [2, 1, 2.5]];
  for (const [x, z, h] of rooms) {
    const cx = x + 1.5, cz = z + 1.5, q = new THREE.CircleGeometry(1.34, 40); q.rotateX(-Math.PI / 2); q.translate(cx, h + 0.014, cz); ws.push(q);
    for (let k = 0; k < 3; k++) {
      const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, rr = 1.34 + k * 0.1 + Math.sin(a * (5 + k) + x + k) * 0.07; pts.push(V3(cx + Math.cos(a) * rr, h - 0.01 - k * 0.13, cz + Math.sin(a) * rr)); }
      rim.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 0.045 - k * 0.006, 4, true));
    }
  }
  const wm = fx(new THREE.Mesh(mergeGeometries(ws), water)); g.add(wm);
  const rm = shade(new THREE.Mesh(mergeGeometries(rim), mat('rim', { color: '#efe2c2', roughness: 0.2, clearcoat: 1 }, 0))); g.add(rm);
}

// 光る石、地下の水、洞くつの真珠
function wonders(g, r, ok, anim) {
  const shapes = [icicle(141), icicle(142), icicle(143)], gl = [];
  for (const [x, y, z] of GLOW) for (let i = 0; i < 4; i++) {
    const q = shapes[i % 3].clone(), h = (i ? 0.25 + r() * 0.4 : 1.1), w = i ? 0.1 + r() * 0.08 : 0.2;
    q.rotateX(Math.PI); q.scale(w, h, w); q.translate(x + (i ? (r() - 0.5) * 0.8 : 0), y - 1.1, z + (i ? (r() - 0.5) * 0.8 : 0)); gl.push(q);
  }
  g.add(fx(new THREE.Mesh(mergeGeometries(gl), emit('#3fb8b0', 0.85))));
  // 真珠のくぼみ
  const pearl = scatter([new THREE.SphereGeometry(1, 6, 4)], M.pearl());
  for (let i = 0; i < 90; i++) { const corner = i < 55, x = corner ? -5.9 + r() ** 2 * 1.6 : -2.1 - r() ** 2 * 0.4, z = corner ? 4.9 - r() ** 2 * 1.4 : 1.1 + r() ** 2 * 0.8, s = 0.06 + r() ** 2 * 0.13; pearl.add(x, 2 + s * 0.8, z, s, s, s, pick(r, ['#fff8ec', '#e8dccb', '#dfe6ee'])); }
  for (let i = 0; i < 90; i++) { const x = 9 + r() * 22, z = 9 + r() * 18, s = 0.08 + r() * 0.12; if (ok(x, 6.4, z, s)) pearl.add(x, 6.1, z, s, s, s, '#f4ecdf'); }
  pearl.into(g);
}

// 水路の水面。石の灯ろう、玉、光る石が縦に伸びて映る
const WATER_Y = 5.45;
// 道に隠れない水の上の場所
function floating(lv) {
  const near = (x, z) => { let d = 99; for (const c of lv.cells.values()) d = Math.min(d, Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z)); return d; };
  const r = rng(63), out = [];
  for (let i = 0; i < 900 && out.length < 12; i++) {
    const x = 11 + r() * 20, z = 9 + r() * 21, d = near(x, z);
    if (d < 1.5 || d > 3 || near(x + 1, z + 1) < 1.3 || near(x + 2, z + 2) < 1.3 || out.some((p) => Math.hypot(p.x - x, p.z - z) < 3)) continue;
    out.push(V3(x, WATER_Y + 0.16, z));
  }
  return out;
}
function channel(g, lv, lamps) {
  const glow = emit('#ffb648', 2.4), leaf = emit('#2c5a30', 1), body = new THREE.CylinderGeometry(0.1, 0.13, 0.2, 8), pad = new THREE.CircleGeometry(0.3, 10); pad.rotateX(-Math.PI / 2);
  for (const p of lamps) { const a = fx(new THREE.Mesh(body, glow)), b = fx(new THREE.Mesh(pad, leaf)); a.position.copy(p); b.position.set(p.x, p.y - 0.1, p.z); g.add(a, b); }
  lamps = lamps.slice();
  while (lamps.length < 12) lamps.push(V3(0, -99, 0));
  const water = new THREE.ShaderMaterial({
    uniforms: { ...U, lamps: { value: lamps } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 w,p;void main(){w=position;vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float uTime,uHide;uniform vec3 uBall,uGlow[${GLOW.length}],lamps[12];varying vec3 w,p;${NOISE}
uniform mat4 modelMatrix;
float img(vec3 L,vec3 ray){vec3 m=(viewMatrix*modelMatrix*vec4(L.x,${(2 * WATER_Y).toFixed(2)}-L.y,L.z,1.)).xyz;vec3 d=m-ray*dot(m,ray);return length(d*vec3(2.,.5,1.));}
void main(){float n=vn(vec3(w.x*1.4-uTime*1.3,w.z*2.8,uTime*.3)),m=vn(vec3(w.x*3.-uTime*2.2,w.z*6.,1.));
 vec3 ray=normalize(p+vec3((n-.5)*.9+(m-.5)*.5,0.,0.));
 vec3 c=vec3(.004,.022,.04)+smoothstep(.62,.82,n*.65+m*.35)*vec3(.02,.1,.14);
 for(int i=0;i<12;i++){float d=img(vec3(lamps[i].x,${(WATER_Y - 0.55).toFixed(2)}+lamps[i].y-${(WATER_Y + 0.16).toFixed(2)}+${(WATER_Y - 0.0).toFixed(2)}+.95,lamps[i].z),ray);c+=vec3(2.4,1.15,.3)*exp(-d*d*4.)*(.3+1.3*m);}
 for(int i=0;i<${GLOW.length};i++){float d=img(uGlow[i]-vec3(0.,.5,0.),ray);c+=vec3(.06,.65,.7)*exp(-d*d*5.)*(.4+.9*m);}
 {float d=img(uBall,ray);c+=vec3(1.5,1.3,.95)*exp(-d*d*6.)*(.4+m);}
 float edge=smoothstep(9.,13.,w.x)*(1.-smoothstep(29.,33.,w.x))*smoothstep(6.,10.,w.z)*(1.-smoothstep(28.,32.,w.z));
 gl_FragColor=vec4(c,edge*.96*uHide);}`,
  });
  const q = new THREE.PlaneGeometry(24, 26); q.rotateX(-Math.PI / 2); q.translate(21, WATER_Y, 19); g.add(fx(new THREE.Mesh(q, water)));
}

// 水路の出口に見える、次の大広間の青い光
function beyond(g) {
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime,uHide;varying vec2 v;${NOISE}
void main(){vec2 d=(v-vec2(.5,.45))*vec2(2.3,1.9);float e=length(d)+(vn(vec3(v*9.,2.))-.5)*.45;
 float core=1.-smoothstep(.34,.52,e),halo=exp(-e*e*3.4);float ray=pow(max(0.,1.-abs(v.x-.5-(v.y-.5)*.25)*7.),2.)*core;
 vec3 c=vec3(.08,.32,.8)*halo*.55+mix(vec3(.1,.42,.75),vec3(.5,.95,1.),v.y)*core*.85+vec3(.9,1.,1.)*ray*.6;
 c*=1.-.6*core*step(.55,vn(vec3(v.x*22.,v.y*3.,4.)))*(1.-smoothstep(.3,.5,v.y));
 gl_FragColor=vec4(c*uHide,1.);}`,
  });
  const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6), m)); q.position.set(9.2, 8.6, 9.2); q.rotation.y = Math.PI / 4; g.add(q);
}

// 昇る玉の目じるし。金の輪と、下へ伸びる尾
function halo(g, anim) {
  const tex = (paint) => canvasTex(128, (c, n) => { c.clearRect(0, 0, n, n); paint(c, n / 2); });
  const sprite = (map, size) => { const m = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }))); m.scale.setScalar(size); g.add(m); return m; };
  const ringTex = tex((c, h) => { for (const [w, col] of [[20, 'rgba(70,25,0,.85)'], [9, '#ffd040']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(h, h, h - 14, 0, TAU); c.stroke(); } });
  const dotTex = tex((c, h) => { const q = c.createRadialGradient(h, h, 0, h, h, h); q.addColorStop(0, 'rgba(255,248,200,1)'); q.addColorStop(0.55, 'rgba(255,110,0,.95)'); q.addColorStop(1, 'rgba(170,40,0,0)'); c.fillStyle = q; c.fillRect(0, 0, h * 2, h * 2); });
  const tail = Array.from({ length: 16 }, (_, i) => sprite(dotTex, 0.9 * (1 - i / 19))), ring = sprite(ringTex, 1.7), trail = [];
  anim.push((t, w) => {
    const b = w.ball, on = !w.done && b.z < -8.5 && Math.abs(b.x + 13.5) < 3 && b.y > 7.6 && b.y < 15.6;
    ring.visible = on; for (const m of tail) m.visible = on;
    if (!on) { trail.length = 0; return; }
    trail.unshift([b.x, b.y, b.z]); if (trail.length > 48) trail.pop();
    ring.position.set(b.x, b.y, b.z); ring.scale.setScalar(1.7 + Math.sin(t * 6) * 0.1);
    tail.forEach((m, i) => { const [x, y, z] = trail[Math.min(trail.length - 1, i * 3)], k = i + 1; m.position.set(x + Math.sin(t * 5 - k * 0.6) * 0.012 * k, y - 0.45 - k * 0.27, z); });
  });
}

// 星空の面。天の川の帯と、足もとの穴から上る光
function heaven(g, r, anim) {
  const shader = (frag) => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uNight,uTime;varying vec2 v;${NOISE}\n${frag}` });
  const group = new THREE.Group(); g.add(group);
  const d = V3(1, 0.45, 1).normalize(), way = fx(new THREE.Mesh(new THREE.PlaneGeometry(110, 70), shader(`void main(){vec2 p=(v-.5)*vec2(11.,7.);float a=.42;vec2 q=vec2(cos(a)*p.x+sin(a)*p.y,-sin(a)*p.x+cos(a)*p.y);q.y-=.9;
 float n=vn(vec3(q*1.6,0.))*.6+vn(vec3(q*4.3,1.))*.4;float band=exp(-q.y*q.y/((.55+.35*n)*(.55+.35*n)));float lane=smoothstep(.45,.65,vn(vec3(q.x*1.9,q.y*5.,3.)))*exp(-q.y*q.y*9.);
 vec3 c=mix(vec3(.05,.08,.2),vec3(.3,.24,.34),exp(-q.x*q.x/3.24))*band*(.3+1.3*n*n)*(1.-.75*lane);
 float s=step(.985-.02*band,hsh(vec3(floor(v*vec2(520.,330.)),5.)));c+=vec3(.8,.85,1.)*s*(.25+.9*band)*(.6+.4*sin(uTime*2.+hsh(vec3(floor(v*vec2(520.,330.)),1.))*40.));
 gl_FragColor=vec4(c*uNight,1.);}`)));
  way.position.copy(V3(-17, 17, -12)).addScaledVector(d, -48); way.lookAt(way.position.clone().add(d)); group.add(way);
  // 穴のふちと、中からあふれる光
  const pit = fx(new THREE.Mesh(new THREE.PlaneGeometry(24, 24), shader(`void main(){vec2 p=(v-.5)*24.;float e=length(p)+(vn(vec3(p*.6,7.))-.5)*2.6;
 float core=1.-smoothstep(5.,6.6,e),rim=exp(-(e-6.2)*(e-6.2)/1.69)*.45;
 float leaf=smoothstep(.5,.72,vn(vec3(p*2.1,2.)));vec3 c=(mix(vec3(.04,.22,.3),vec3(.5,.36,.12),exp(-e*e*.09))*(.55+.7*leaf)*core+vec3(.75,.5,.2)*rim)*.8;
 gl_FragColor=vec4(c*uNight,1.);}`)));
  pit.rotation.x = -Math.PI / 2; pit.position.set(-14, 9.6, -11); group.add(pit);
  for (const [rad, k] of [[5.6, 0.16], [3.4, 0.2], [1.5, 0.3]]) {
    const beam = shader(`void main(){float e=abs(dot(normalize(nv),normalize(pv)));float s=.6+.4*vn(vec3(v.x*30.,v.y*2.-uTime*.5,0.));float a=smoothstep(0.,.12,v.y)*pow(1.-v.y,1.5)*s*pow(e,2.6);
 gl_FragColor=vec4(vec3(.8,.65,.38)*a*${k.toFixed(2)}*uNight,1.);}`);
    beam.side = THREE.FrontSide;
    beam.vertexShader = 'varying vec2 v;varying vec3 nv,pv;void main(){v=uv;nv=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);pv=q.xyz;gl_Position=projectionMatrix*q;}';
    beam.fragmentShader = 'varying vec3 nv,pv;' + beam.fragmentShader;
    const m = fx(new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.25, rad, 16, 28, 1, true), beam)); m.position.set(-14, 17.6, -11); group.add(m);
  }
  const N = 260, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [r(), r() * TAU, Math.sqrt(r()) * 6]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = fx(new THREE.Points(geo, new THREE.PointsMaterial({ color: lin('#ffd890').multiplyScalar(2), size: 0.13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); pts.frustumCulled = false; group.add(pts);
  anim.push((t) => {
    group.visible = U.uNight.value > 0.02; if (!group.visible) return;
    seed.forEach(([h, a, rad], i) => { const k = (h + t * 0.035) % 1; pos.set([-14 + Math.cos(a) * rad, 9.6 + k * 15, -11 + Math.sin(a) * rad], i * 3); }); geo.attributes.position.needsUpdate = true;
  });
}

// 小さな仕掛けを作る部品
const part = (geo, color, x = 0, y = 0, z = 0, o) => { const m = shade(new THREE.Mesh(geo, o || phys({ color, roughness: 0.6 }))); m.position.set(x, y, z); return m; };
function gags(g, r, anim) {
  // 米粒ほどの探検隊。テントと 3 人と、干したくつした
  const camp = new THREE.Group(); camp.position.set(-9.6, 2, -0.6);
  const ground = part(lumps(71), '#6c6254', -0.2, -0.75, 0); ground.scale.set(1.3, 0.75, 1); camp.add(ground);
  camp.add(part(new THREE.ConeGeometry(0.38, 0.45, 4), '#e8743a', -0.5, 0.2, -0.1));
  [['#d84a3a', 0.1, 0.3], ['#3a7ac8', 0.45, -0.1], ['#e8b830', 0.25, -0.45]].forEach(([c, x, z]) => { camp.add(part(new THREE.CapsuleGeometry(0.06, 0.1, 3, 8), c, x, 0.12, z), part(new THREE.SphereGeometry(0.055, 8, 6), '#f0c8a0', x, 0.27, z), part(new THREE.SphereGeometry(0.03, 6, 6), '#fff', x, 0.34, z, emit('#fff2c0', 4))); });
  camp.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 4), '#222', 0, 0.55, 0.5));
  camp.children.at(-1).rotation.z = Math.PI / 2;
  ['#fff', '#e85a7a', '#5ac8a0', '#e85a7a'].forEach((c, i) => camp.add(part(new THREE.BoxGeometry(0.07, 0.15, 0.02), c, -0.3 + i * 0.2, 0.47, 0.5)));
  g.add(camp);
  // 真珠を卵だと思って温めるカエル
  const frog = new THREE.Group(); frog.position.set(-5.5, 2.2, 4.5);
  const fb = part(new THREE.SphereGeometry(0.2, 14, 10), '#6ac03a'); fb.scale.set(1, 0.7, 1.1); frog.add(fb);
  for (const s of [-1, 1]) { frog.add(part(new THREE.SphereGeometry(0.075, 10, 8), '#8ad84a', 0.12, 0.14, s * 0.11), part(new THREE.SphereGeometry(0.035, 8, 6), '#111', 0.17, 0.16, s * 0.11)); }
  g.add(frog);
  anim.push((t, w) => { const near = w.ball.x < -1 && w.ball.x > -7; frog.position.y = 2.2 + (near ? Math.max(0, Math.sin(t * 5)) * 0.25 : 0); frog.rotation.y = 0.8 + Math.sin(t * 0.5) * 0.3; });
  // 一匹だけ立って寝るコウモリ
  const bat = new THREE.Group(); bat.position.set(12.4, 7, 15.3);
  const body = part(new THREE.SphereGeometry(0.16, 10, 8), '#3b2a40', 0, 0.22, 0); body.scale.set(0.9, 1.35, 0.9); bat.add(body);
  for (const s of [-1, 1]) { bat.add(part(new THREE.ConeGeometry(0.05, 0.16, 6), '#3b2a40', 0, 0.48, s * 0.07), part(new THREE.BoxGeometry(0.02, 0.012, 0.07), '#f0e0ff', 0.15, 0.3, s * 0.06)); }
  const zz = [0, 1, 2].map(() => { const m = part(new THREE.TorusGeometry(0.045, 0.012, 4, 3), '#fff', 0, 0, 0, emit('#bfe8ff', 2)); bat.add(m); return m; });
  g.add(bat);
  anim.push((t) => { zz.forEach((m, i) => { const k = (t * 0.35 + i / 3) % 1; m.position.set(0.1, 0.55 + k * 0.8, -k * 0.3); m.scale.setScalar(0.5 + k); }); });
  // ランプを持ったサル
  const mk = new THREE.Group(); mk.position.set(-15.6, 8, -5.5);
  const rk = part(lumps(73), '#7a7060', -0.3, -0.7, 0); rk.scale.set(0.6, 0.75, 0.6); mk.add(rk);
  mk.add(part(new THREE.CapsuleGeometry(0.16, 0.18, 4, 10), '#8a5a3a', -0.2, 0.25, 0), part(new THREE.SphereGeometry(0.17, 12, 10), '#8a5a3a', -0.2, 0.62, 0), part(new THREE.SphereGeometry(0.1, 10, 8), '#f0c8a0', -0.07, 0.6, 0));
  const lamp = part(new THREE.SphereGeometry(0.1, 10, 8), '#fff', 0.18, 0.5, 0.2, emit('#ffc060', 3.5)); mk.add(lamp);
  const tail = part(new THREE.TorusGeometry(0.22, 0.035, 6, 20, 4.2), '#8a5a3a', -0.35, 0.3, -0.1); mk.add(tail); g.add(mk);
  anim.push((t) => { lamp.position.y = 0.5 + Math.sin(t * 2.2) * 0.04; });
  // 皿の縁のカタツムリ
  const sn = new THREE.Group();
  const shell = part(new THREE.TorusGeometry(0.075, 0.055, 8, 16), '#d8844a', 0, 0.12, 0); const foot = part(new THREE.CapsuleGeometry(0.04, 0.2, 3, 8), '#f0d8b0', 0.02, 0.04, 0); foot.rotation.z = Math.PI / 2; sn.add(shell, foot);
  g.add(sn); anim.push((t) => { const x = 8.3 + ((t * 0.04) % 2.2); sn.position.set(x, 6.12, 9.85); });
  // 1 本の木にだけ降る洞くつの雨
  const tree = new THREE.Group(); tree.position.set(-8.6, 0, 6.2);
  tree.add(part(new THREE.CylinderGeometry(0.08, 0.14, 4.6, 8), '#8a6a4a', 0, -0.2, 0));
  for (let i = 0; i < 6; i++) { const l = part(lumps(80 + i), pick(r, GREEN), (r() - 0.5) * 1.1, 2 + r() * 0.5, (r() - 0.5) * 1.1); l.scale.setScalar(0.4 + r() * 0.25); tree.add(l); }
  g.add(tree);
  puffs(g, r, anim, [[-8.6, 4.6, 6.2, 0.45]], '#c8d8e8', 0.75);
  const n = 90, pos = new Float32Array(n * 6), drops = Array.from({ length: n }, () => [(r() - 0.5) * 1.8, r(), (r() - 0.5) * 1.8]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = fx(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: lin('#bfe4ff').multiplyScalar(1.4), transparent: true, opacity: 0.75 }))); rain.frustumCulled = false; g.add(rain);
  anim.push((t) => { drops.forEach(([x, k, z], i) => { const y = 4.4 - ((k + t * 0.9) % 1) * 2.3; pos.set([-8.6 + x, y, 6.2 + z, -8.6 + x, y - 0.22, 6.2 + z], i * 6); }); geo.attributes.position.needsUpdate = true; });
}

// しずく。暗い水路に落ちて輪が広がる
function drips(g, r, anim) {
  const spots = [[24, 7, 25.2], [21.4, 7, 22], [22.2, 7, 18.4], [19, 7, 17], [12.4, 7, 14], [14.2, 7, 12], [28, 7, 23]];
  const drop = new THREE.SphereGeometry(0.045, 8, 6), ring = new THREE.RingGeometry(0.85, 1, 24); ring.rotateX(-Math.PI / 2);
  spots.forEach(([x, y, z], i) => {
    const d = fx(new THREE.Mesh(drop, emit('#bff4ff', 2))), o = fx(new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: lin('#9fe8ff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); g.add(d, o);
    anim.push((t) => { const k = (t * 0.42 + i * 0.37) % 1, fall = k < 0.5; d.visible = fall; o.visible = !fall; d.position.set(x, y + 4 * (1 - (k * 2) ** 2) + 0.05, z); d.scale.y = 2.4; o.position.set(x, y + 0.02, z); o.scale.setScalar(0.08 + (k - 0.5) * 1.1); o.material.opacity = Math.max(0, 1 - (k - 0.5) * 2); });
  });
}

// コウモリの渦。玉が中にいると速く回る
function bats(g, r, anim, f) {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, -0.34, 0.08, 0, -0.14, 0, -0.08, 0, 0, 0.05, -0.14, 0, -0.08, 0, 0, -0.07, 0, 0, 0.05, 0.14, 0, -0.08, 0.34, 0.08, 0, 0, 0, 0.05, 0, 0, -0.07, 0.14, 0, -0.08], 3));
  wing.computeVertexNormals();
  const N = 190, im = new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ color: '#241a2c', roughness: 0.7, side: THREE.DoubleSide, emissive: lin('#2a1438'), emissiveIntensity: 0.5 }), N), o = new THREE.Object3D();
  const seed = Array.from({ length: N }, () => [r(), r() * TAU, r(), 0.8 + r() * 0.5]);
  const cx = -13.5, cz = 3; let spin = 0, last = 0;
  anim.push((t, w) => {
    const b = w.ball, inside = Math.abs(b.x - cx) < 2 && Math.abs(b.z - cz) < 2.4 && b.y < 9.8, dt = Math.min(0.1, Math.abs(t - last)); last = t; spin += dt * (inside ? 2.6 : 0.9);
    seed.forEach(([h, a, rr, sz], i) => {
      const y = 0.5 + ((h + t * 0.025) % 1) * 11.5, rad = 1.6 + rr * 1.1 + Math.max(0, y - 9) * 0.9, an = a + spin * sz + y * 0.55;
      o.position.set(cx + Math.cos(an) * rad, y, cz + Math.sin(an) * rad * 0.95); o.rotation.set(0, -an, Math.sin(an) * 0.2); o.scale.set(sz * 1.4, sz * Math.sin(t * 17 + a * 9) * 3, sz * 1.4); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  });
  im.frustumCulled = false; im.castShadow = false; g.add(im);
  const tower = scatter([lumps(91), lumps(92)], M.rock());
  for (let i = 0; i < 26; i++) { const y = -3 + i * 0.42, s = 1.25 - i * 0.012; tower.add(-13.5 + (r() - 0.5) * 0.6, y, -1.6 + r() * 1.2, s + r() * 0.3, 0.8 + r() * 0.5, 0.9, pick(r, PALE), r() * TAU); tower.add(-13.5 + (r() - 0.5), Math.min(y, 6.6), -6.5 + (r() - 0.5) * 3, 1.3 + r() * 0.3, 1, 1.4 + r() * 0.3, pick(r, ROCK), r() * TAU); }
  tower.into(g);
}

// 光の柱。玉を持ち上げる
function pillarOfLight(g) {
  const [x, z] = COLUMN;
  // 濃くすると中を昇る玉が白に溶ける
  for (const [a, p] of [[0.7, 0.4], [1.25, 0.2]]) { const m = fx(new THREE.Mesh(new THREE.CylinderGeometry(a, a * 1.15, 17, 32, 1, true), beam('#fff0c8', p))); m.position.set(x, 13.5, z); g.add(m); }
}

// 星。夜になると頭の上いっぱいに出る
function stars(g, r, anim) {
  const N = 1400, pos = [], col = [];
  for (let i = 0; i < N; i++) {
    const a = r() * TAU, h = r() * 1.5 - 0.55, R = 62, c = Math.sqrt(Math.max(0, 1 - h * h * 0.4));
    pos.push(-19 + Math.cos(a) * R * c, 16 + h * R * 0.6, -13 + Math.sin(a) * R * c); const k = 0.4 + r() ** 4 * 3.5; col.push(k, k, k * (0.9 + r() * 0.4));
  }
  // 天の川
  for (let i = 0; i < 900; i++) { const u = (r() - 0.5) * 90, v = (r() - 0.5) ** 3 * 30, p = V3(-55, 4, -45).addScaledVector(V3(1, 0.34, -1).normalize(), u).addScaledVector(V3(-0.2, 1, -0.2).normalize(), v); pos.push(p.x, p.y, p.z); const k = 0.3 + r() * 0.8; col.push(k * 0.85, k * 0.85, k * 1.2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: 0.3, vertexColors: true, fog: false, transparent: true, opacity: 0, depthWrite: false });
  const pts = fx(new THREE.Points(geo, m)); pts.frustumCulled = false; g.add(pts);
  anim.push(() => { m.opacity = U.uNight.value; pts.visible = m.opacity > 0.02; });
}

// 川の上の切り立った石灰岩の峰と、流れ
function karst(g, r, ok) {
  const rock = scatter([lumps(131), lumps(132), lumps(133)], M.rock()), leaf = scatter([tuft(134, 34, 0.33), tuft(135, 30, 0.37)], M.leaf()), vine = scatter([liana(136), liana(137)], M.leaf()), bush = scatter([fern(138)], M.leaf());
  for (let i = 0, n = 0; i < 1200 && n < 46; i++) {
    const x = 30 + r() * 30, z = 8 + r() * 36, top = 5 + r() * 7 + Math.max(0, x - 44) * 0.2, s = 0.8 + r() * 1.3;
    let fit = true; for (let y = -1; y <= top; y += 1.5) if (!ok(x, y, z, s * 1.2)) { fit = false; break; }
    if (!fit) continue; n++;
    for (let y = -2, k = 0; y < top; y += s * 1.3, k++) rock.add(x + (r() - 0.5) * 0.4, y, z + (r() - 0.5) * 0.4, s * (1.1 - k * 0.06), s * (1.1 + r() * 0.6), s * (1.1 - k * 0.06), pick(r, ['#b4ccdc', '#cddde4', '#98b0c2']), r() * TAU);
    for (let k = 0; k < 4; k++) { const q = k ? 0.45 + r() * 0.2 : 0.8, a = k * 2.1 + r(); leaf.add(x + (k ? Math.cos(a) * s * 0.6 : 0), top + (k ? 0 : 0.25), z + (k ? Math.sin(a) * s * 0.6 : 0), q * s, q * s * 0.65, q * s, pick(r, GREEN), r() * TAU); }
    bush.add(x + (r() - 0.5) * s, top + 0.45, z + (r() - 0.5) * s, s * 0.6, s * 0.8, s * 0.6, '#8ac850', r() * TAU);
    for (let k = 0; k < 4; k++) { const a = r() * 2.2 - 0.3, l = 1 + r() * 2.2; vine.add(x + Math.cos(a) * s * 1.05, top, z + Math.sin(a) * s * 1.05, l, l, l, pick(r, GREEN), r() * TAU); }
    for (let k = 0; k < 5; k++) { const q = 0.2 + r() * 0.2, a = r() * TAU, low = k > 2 ? 0.4 + r() * 2 : 0; leaf.add(x + Math.cos(a) * s * 0.85, top + 0.15 - low, z + Math.sin(a) * s * 0.85, q * s, q * s * 0.8, q * s, pick(r, GREEN), r() * TAU); }
  }
  rock.into(g); leaf.into(g); vine.into(g); bush.into(g);
  const water = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime,uHide,uNight,uGold;varying vec3 w;${NOISE}
void main(){float n=vn(vec3(w.x*.9+uTime*.9,w.z*2.4,uTime*.15)),m=vn(vec3(w.x*.25,w.z*.3,3.));vec3 c=mix(vec3(.03,.2,.2),vec3(.16,.42,.4),m)+smoothstep(.68,.85,n)*vec3(.55,.65,.65);
 c=mix(c,vec3(.6,.7,.72),smoothstep(46.,62.,w.x));gl_FragColor=vec4(c*(1.-uHide*.96)*(1.-uNight*.8),1.);}`,
  });
  const q = new THREE.PlaneGeometry(36, 30); q.rotateX(-Math.PI / 2); q.translate(50, 2.2, 26); g.add(fx(new THREE.Mesh(q, water)));
}

// 空。高い所は朝の白、洞くつは深い青
let skyNow = null;
const skyTex = (stops) => canvasTex(256, (c, s) => { const q = c.createLinearGradient(0, 0, 0, s); stops.forEach((col, i) => q.addColorStop(i / (stops.length - 1), col)); c.fillStyle = q; c.fillRect(0, 0, s, s); });
let SKY = null;
const skies = () => SKY ||= {
  morning: skyTex(['#a8cbe0', '#dfe9e6', '#b6c8b8']), tunnel: skyTex(['#020409', '#04070d', '#020305']),
  hall: skyTex(['#8ab4ac', '#4a7468', '#20362e']), gold: skyTex(['#5a4a68', '#b47a4a', '#3a2a20']), night: skyTex(['#02040f', '#0b1438', '#1a2450']),
};

const BASE = DIR.clone().normalize();
// 見せ場のカメラ
const SHOTS = {
  grand: { at: [-6, 6.5, -4], len: 2.05, dir: V3(1, 0.6, 1), fov: 34 },
  rise: { at: [-13.5, 9, 0.5], len: 1.25, dir: V3(1, 0.85, 1), fov: 34 },
  down: { at: [-11.5, 6.5, -6], len: 1.5, dir: V3(1, 1.35, 1), fov: 36 },
  end: { at: [-16, 16.6, -11.5], len: 1.25, dir: V3(1, 0.45, 1), fov: 40 },
};
for (const s of Object.values(SHOTS)) s.dir.normalize();
const ks = { grand: 0, rise: 0, down: 0, end: 0 }, tmp = V3(0, 0, 0), dir = V3(0, 0, 0), aim = V3(0, 0, 0), mine = V3(1e9, 0, 0);
let far = 25, last = -1, gold = 0, night = 0;
const C = (c) => new THREE.Color(c);

export default {
  ground: -3, dust: [0.03, 0.035, '#bfe8ff'], skirt: 2.2, thick: 0.45, trim: null,
  floor: { main: ['#b3a690', '#aa9d88'], floor: ['#b3a690', '#aa9d88'], lawn: ['#6f9a48', '#678f44'] },
  mat(name) { return name === 'lawn' ? M.moss() : name === 'stream' ? M.stream() : M.floor(); },
  side() { return M.side(); },
  paint(s, u, v) { if (s.skin !== 'stream') return null; const d = Math.abs(v - 0.5) * 2; return lin('#2a9a9a').lerp(lin('#b8ac94'), smooth(0.45, 0.8, d)); },
  rails(list) {
    const r = rng(3), g = new THREE.Group(), rock = scatter([lumps(101, 0), lumps(102, 0), lumps(103, 0)], M.rock());
    for (const q of list) {
      if (q.e[1] > 1) continue; // 風の通り道を囲う高い壁は見せない
      const u = V3(...q.u), L = q.e[0] * 2, n = Math.max(2, Math.round(L / 0.34));
      for (let i = 0; i < n; i++) {
        const p = V3(...q.c).addScaledVector(u, -q.e[0] + (i + 0.5) * L / n), s = 0.13 + r() * 0.09;
        rock.add(p.x, p.y - 0.06 + r() * 0.08, p.z, s, s * (0.8 + r() * 1.1), s, pick(r, PALE), r() * TAU, r() * 0.5, r() * 0.5);
      }
    }
    rock.into(g, true); return g;
  },
  mover(m, kit) {
    const o = new THREE.Group(), r = rng(Math.floor(m.x * 7 + m.z * 13) + 40);
    if (m.skin === 'sekijun') {
      for (let i = 0; i < 3; i++) { const s = part(icicle(i + 3), '', (i ? (r() - 0.5) * 0.3 : 0), 0, (i ? (r() - 0.5) * 0.3 : 0), M.drip()); const k = i ? 0.55 : 1; s.rotation.x = Math.PI; s.scale.set(m.r * k, m.tall * k * 1.25, m.r * k); o.add(s); }
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
      return o;
    }
    if (m.skin === 'pearl') {
      const b = part(new THREE.SphereGeometry(m.r, 40, 28), '', 0, m.r, 0, M.pearl()); o.add(b);
      const band = part(new THREE.TorusGeometry(m.r * 0.99, 0.015, 6, 48), '#d8c8b0'); band.position.y = m.r; o.add(band);
      kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); b.rotation.z = -m.px / m.r; band.rotation.set(0, Math.PI / 2, -m.px / m.r); });
      return o;
    }
    if (m.type === 'tray') {
      for (let i = -3; i <= 3; i++) { const log = part(new THREE.CylinderGeometry(0.14, 0.14, m.hd * 2, 10), '', i * 0.27, -0.14, 0, M.wood()); log.rotation.x = Math.PI / 2; o.add(log); }
      for (const s of [-1, 1]) { const rail = part(new THREE.CylinderGeometry(0.06, 0.06, m.hw * 2, 8), '', 0, 0.22, s * m.hd, M.wood()); rail.rotation.z = Math.PI / 2; o.add(rail); for (const x of [-0.9, 0, 0.9]) o.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 6), '', x, 0.06, s * m.hd, M.wood())); }
      o.add(part(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), '', 0, 0.55, -m.hd, M.wood()), part(new THREE.SphereGeometry(0.17, 14, 10), '', 0, 1.15, -m.hd, emit('#ffb050', 3)));
      // 開いていない側には、綱の柵を立てる
      const gates = { e: m.hw, w: -m.hw }, bars = Object.entries(gates).map(([k, x]) => { const b = part(new THREE.CylinderGeometry(0.035, 0.035, m.hd * 2, 6), '', x, 0.3, 0, M.wood()); b.rotation.x = Math.PI / 2; o.add(b); return [k, b]; });
      kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const [k, b] of bars) b.position.y = (m.open || '').includes(k) ? -0.12 : 0.34; });
      return o;
    }
    if (m.type === 'seesaw') {
      const log = part(new THREE.CylinderGeometry(m.hw * 0.62, m.hw * 0.7, m.len * 2, 16), '', 0, 0, 0, M.wood()); log.rotation.z = Math.PI / 2; log.scale.x = 0.22; log.position.y = -0.14; o.add(log);
      o.add(part(new THREE.BoxGeometry(m.len * 2, 0.07, m.hw * 2), '', 0, -0.035, 0, M.wood()));
      for (let i = 0; i < 9; i++) { const l = part(lumps(110 + i), pick(r, GREEN), -m.len + r() * m.len * 2, -0.06, (i % 2 ? 1 : -1) * m.hw); l.scale.set(0.22, 0.09, 0.14); o.add(l); }
      o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; });
      return o;
    }
    return null;
  },
  float() { return null; },
  check(c, i, kit) { // 石の灯ろうに火がともる
    const g = new THREE.Group(), flames = [];
    for (const [a, b] of [[0.3, 0.3], [c.w - 0.3, c.d - 0.3]]) {
      const x = c.x + a, z = c.z + b;
      g.add(part(new THREE.CylinderGeometry(0.06, 0.12, 0.62, 7), '#cfc0a0', x, c.h + 0.31, z), part(new THREE.CylinderGeometry(0.17, 0.09, 0.1, 9), '#e8d8b0', x, c.h + 0.66, z));
      const f = part(new THREE.SphereGeometry(0.13, 12, 10), '', x, c.h + 0.84, z, emit('#ffb040', 3.2)); f.scale.y = 1.4; g.add(f); flames.push(f);
    }
    kit.anim.push((t, w) => { flames.forEach((f, k) => { const on = w.checkIndex >= i; f.scale.setScalar(on ? 1 + 0.12 * Math.sin(t * 11 + k * 2) : 0.42); f.scale.y *= 1.4; }); });
    return g;
  },
  goal(G, kit) { // 穴の縁の草地。石を積んだ塔と灯り、舞うホタル
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, r = rng(61);
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 64), emit('#ffd880', 2.4))); ring.rotation.x = Math.PI / 2; ring.position.set(x, G.h + 0.06, z); g.add(ring);
    const stones = scatter([lumps(121), lumps(122)], M.rock());
    let y = G.h; for (let i = 0; i < 5; i++) { const s = 0.5 - i * 0.075; stones.add(x - 1.4, y + s * 0.55, z - 1.4, s, s * 0.6, s, pick(r, PALE), r() * TAU); y += s * 0.95; }
    for (let i = 0; i < 60; i++) { const a = r() * TAU, q = 2 + r() * 0.9, s = 0.2 + r() * 0.35; stones.add(x + Math.cos(a) * q * 0.95, G.h - 0.5 - r(), z + Math.sin(a) * q * 0.95, s, s, s, pick(r, ROCK), a); }
    stones.into(g, true);
    g.add(part(new THREE.SphereGeometry(0.16, 14, 10), '', x - 1.4, y + 0.2, z - 1.4, emit('#ffc860', 4)));
    const bloom = [];
    for (let i = 0; i < 46; i++) { const px = G.x + 0.3 + r() * (G.w - 0.6), pz = G.z + 0.3 + r() * (G.d - 0.6); if (Math.hypot(px - x, pz - z) < 1.4) continue; const q = new THREE.SphereGeometry(0.05 + r() * 0.04, 6, 4); q.translate(px, G.h + 0.12, pz); bloom.push(q); }
    g.add(fx(new THREE.Mesh(mergeGeometries(bloom), emit('#ffe8f0', 1.6))));
    const N = 60, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [r() * TAU, 0.6 + r() * 3, r() * TAU]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const fly = fx(new THREE.Points(geo, new THREE.PointsMaterial({ color: lin('#d8ff80').multiplyScalar(3), size: 0.13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); fly.frustumCulled = false; g.add(fly);
    kit.anim.push((t, w) => { const up = w.done ? 1.8 : 1; seed.forEach(([a, q, b], i) => pos.set([x + Math.cos(a + t * 0.3) * q * up, G.h + 0.5 + Math.sin(b + t * 0.9) * 0.4 + (w.done ? (b % 3) : 0), z + Math.sin(a + t * 0.3) * q * up], i * 3)); geo.attributes.position.needsUpdate = true; });
    return g;
  },
  sky(g, W, H) { g.fillStyle = '#04070d'; g.fillRect(0, 0, W, H); },
  build(kit) {
    const g = new THREE.Group(), r = rng(47), lv = kit.lv, a = kit.anim, ok = guard(lv);
    g.name = 'hora-base'; kit.base.add(g);
    // 水路では大広間と川は見えないので、区画ごと消して三角形を減らす
    const hall = new THREE.Group(), river = new THREE.Group(); g.add(hall, river);
    a.push((t, w) => { const d = darkAt(w.ball.x, w.ball.y, w.ball.z); hall.visible = d < 0.98; river.visible = !(d > 0.98 && w.ball.x < 22); });
    cliffs(g, lv, r); cavern(g, lv, r, ok); hole(g, r, ok, a); shaft(g, r, a); forest(hall, r, ok, a); pools(g, r, a); const lamps = floating(lv); lamps.forEach((p, i) => U.uFloat.value[i].copy(p)); channel(g, lv, lamps); beyond(g); halo(g, a); heaven(g, r, a); wonders(g, r, ok, a); drips(g, r, a);
    gags(g, r, a); bats(hall, r, a); pillarOfLight(g); stars(g, r, a);
    // 大広間の雲と、朝の川のもや
    puffs(hall, r, a, [[-7, 6.5, -9, 1.7], [-20, 7, -2, 1.9], [-4, 3, -10, 1.5], [-18, 10.5, -18, 1.6], [1, 0.5, -8, 1.8], [-10, -0.5, -4, 1.7]], '#cfe4dc', 0.2);
    puffs(g, r, a, [[36, 4.5, 30, 1.6], [44, 4, 33, 1.8], [46, 9, 20, 1.3], [41, 8.5, 28, 1.5], [52, 10.5, 27, 1.4], [37, 7, 19, 1.2], [45, 8, 32, 1.6]], '#eef4f4', 0.3);
    karst(river, r, ok);
    // 暗がりの入口の岩のアーチ
    const arch = scatter([lumps(135), lumps(136)], M.rock());
    for (let i = 0; i <= 16; i++) { const an = i / 16 * Math.PI; arch.add(33 + (r() - 0.5), 7 + Math.sin(an) * 3.3, 24 + Math.cos(an) * 2.5, 0.75 + r() * 0.4, 0.7 + r() * 0.3, 0.6 + r() * 0.3, pick(r, ROCK), r() * TAU); }
    arch.into(g, true);
  },
  mood(t, w, env) {
    const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || w.t < 0.2; last = t;
    if (!env.camera.position.equals(mine)) far = env.camera.position.length();
    const ease = (k) => (cut ? 1 : 1 - Math.exp(-k * dt));
    const dark = darkAt(b.x, b.y, b.z), morn = smooth(30.5, 39, b.x);
    gold += ((w.checkIndex >= 4 ? 1 : 0) - gold) * ease(0.8);
    night += ((w.done || (w.checkIndex >= 4 && b.z < -8 && b.y > 12) ? 1 : 0) - night) * ease(0.7);
    U.uTime.value = t; U.uBall.value.set(b.x, b.y, b.z); U.uGold.value = gold * (1 - night); U.uNight.value = night; U.uHide.value = dark;
    const want = {
      grand: cut ? 0 : smooth(11.5, 8.8, b.z) * smooth(16, 13.6, b.x) * smooth(7.0, 10.0, b.x),
      rise: smooth(-9.5, -12.5, b.x) * smooth(-7, -1, b.z) * (1 - night),
      end: Math.max(w.done ? 1 : 0, smooth(12, 15.5, b.y) * smooth(-7, -10, b.z)),
    };
    want.down = smooth(-9, -10.5, b.z) * smooth(8.2, 9, b.y) * (1 - smooth(13.4, 14.8, b.y)) * (Math.abs(b.x + 13.5) < 3 && !w.done ? 1 : 0);
    want.rise *= 1 - want.down;
    dir.copy(BASE); aim.set(0, 0, 0); let len = 1, fov = 30;
    for (const n in SHOTS) {
      const s = SHOTS[n], k = (ks[n] += (want[n] - ks[n]) * ease(n === 'grand' ? 1.7 : 1.4));
      aim.addScaledVector(tmp.set(s.at[0] - b.x, s.at[1] - b.y, s.at[2] - b.z), k);
      dir.addScaledVector(tmp.copy(s.dir).sub(BASE), k); len += (s.len - 1) * k; fov += (s.fov - 30) * k;
    }
    // 縦長の画面では、横が切れないように引く
    const tall = clamp(1 / env.camera.aspect - 0.8, 0, 1.2);
    len *= 1 + tall * (ks.end * 0.3 + ks.rise * 0.1);
    env.camera.position.copy(dir.normalize()).multiplyScalar(far * len).add(aim); mine.copy(env.camera.position);
    env.camera.fov = fov; env.camera.far = far * len + 130; env.camera.near = Math.max(1, far * len - 45); env.camera.updateProjectionMatrix(); env.camera.lookAt(aim);
    env.camera.updateMatrixWorld();
    const base = env.scene.getObjectByName('hora-base');
    if (base) U.uEye.value.copy(base.worldToLocal(tmp.copy(env.camera.position)));

    const S = skies();
    const sky = night > 0.5 ? S.night : gold > 0.5 ? S.gold : morn > 0.5 ? S.morning : dark > 0.5 ? S.tunnel : S.hall;
    env.scene.background = sky;
    env.sun.color.copy(C('#fff0d0').lerp(C('#e8f2ff'), morn).lerp(C('#ffb060'), gold).lerp(C('#8aa8ff'), night));
    env.sun.position.set(-14 + gold * 30, 46 - gold * 20, -6 + gold * 16);
    env.sun.intensity = (3.1 - gold * 0.8 + morn * -1.1 + gold * 0.2 - night * 1.4) * (1 - dark * 0.55);
    env.fill.color.copy(C('#a8d8c8').lerp(C('#ffffff'), morn).lerp(C('#ffc8a0'), gold).lerp(C('#4a68c8'), night));
    env.fill.groundColor.set('#3a3428');
    env.fill.intensity = (1.15 - gold * 0.45 - night * 0.45 + morn * 0.1 - night * 0.1) * (1 - dark * 0.8);
    env.rim.color.copy(C('#80e0d0').lerp(C('#ff9060'), gold).lerp(C('#6080ff'), night));
    env.rim.intensity = 1.1 * (1 - dark * 0.7);
    env.haze.color.copy(C('#5f8c84').lerp(C('#bcd4d0'), morn).lerp(C('#03050a'), dark).lerp(C('#3a2418'), gold).lerp(C('#060c24'), night));
    if (env.ball.material.emissive) { env.ball.material.emissive.set('#ffd9a0'); env.ball.material.emissiveIntensity = dark * 0.55 + night * 0.15; }
  },
};
