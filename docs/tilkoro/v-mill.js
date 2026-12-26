// 面「水車の鍛冶場」の見た目。森の水源・水車小屋・炉・作業場・ふいご塔・石橋の村を、水と火でつなぐ
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng, lin, tex } from 'tilkoro/scene.js';
import { waterSurface, waterfall } from 'tilkoro/water.js';

const TAU = Math.PI * 2, RIVER = 3;

// ---- 地の模様（1 枚が 4 マス） ----
const stoneTex = (bond, moss) => canvasTex(1024, (g) => {
  const r = rng(bond * 17 + 3), W = 1024, rows = bond === 0 ? 8 : 6, rh = W / rows;
  g.fillStyle = '#4c473f'; g.fillRect(0, 0, W, W);
  for (let j = 0; j < rows; j++) {
    const cuts = []; let x = r() * 120; const first = x;
    while (x < first + W - 90) { cuts.push(x); x += (bond === 0 ? 110 : 170) + r() * (bond === 0 ? 110 : 190); }
    cuts.push(first + W);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i] + 5, w = cuts[i + 1] - cuts[i] - 10, y = j * rh + 5, h = rh - 10, v = 168 + r() * 70, warm = r() * 14 - 4;
      for (const o of [0, -W]) {
        const X = a + o;
        g.fillStyle = `rgb(${v + warm},${v},${v - warm - 6})`; g.beginPath(); g.roundRect(X, y, w, h, 14 + r() * 8); g.fill();
        g.fillStyle = 'rgba(255,250,235,.35)'; g.fillRect(X + 8, y + 3, w - 16, 6);
        g.fillStyle = 'rgba(30,20,10,.28)'; g.fillRect(X + 8, y + h - 10, w - 16, 7);
      }
      for (let k = 0; k < 90; k++) { const px = (a + r() * w) % W; g.fillStyle = r() < 0.5 ? 'rgba(40,30,20,.16)' : 'rgba(255,255,240,.18)'; g.fillRect(px, y + r() * h, 2 + r() * 5, 2 + r() * 4); }
      if (r() < 0.35) { g.strokeStyle = 'rgba(50,40,30,.4)'; g.lineWidth = 3; g.beginPath(); let px = a + r() * w, py = y; g.moveTo(px % W, py); for (let k = 0; k < 3; k++) { px += r() * 40 - 20; py += h / 3; g.lineTo(px % W, py); } g.stroke(); }
    }
  }
  for (let k = 0; k < moss; k++) {
    const x = r() * W, y = Math.floor(r() * rows) * rh + (r() - 0.5) * 16;
    for (let n = 0; n < 26; n++) { g.fillStyle = `rgba(${70 + r() * 50},${110 + r() * 60},${40 + r() * 30},${0.35 + r() * 0.45})`; g.beginPath(); g.arc(x + (r() - 0.5) * 70, y + (r() - 0.5) * 22 + (bond ? r() * r() * 40 : 0), 3 + r() * 7, 0, TAU); g.fill(); }
  }
});
const plankTex = () => canvasTex(1024, (g) => {
  const r = rng(91), W = 1024;
  for (let j = 0; j < 8; j++) {
    const y = j * 128, cut = r() * W;
    for (const [a, w] of [[cut - W, W], [cut, W]]) {
      const v = r() * 46; g.fillStyle = `rgb(${120 + v},${82 + v * 0.8},${52 + v * 0.5})`; g.fillRect(a + 3, y + 3, w - 6, 122);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(70,40,18,${0.15 + r() * 0.25})`; g.lineWidth = 1 + r() * 3; const yy = y + 8 + r() * 112; g.beginPath(); g.moveTo(a, yy); g.bezierCurveTo(a + w * 0.3, yy + r() * 14 - 7, a + w * 0.7, yy + r() * 14 - 7, a + w, yy); g.stroke(); }
      for (const q of [26, w - 26]) for (const s of [30, 98]) { g.fillStyle = '#3a302a'; g.beginPath(); g.arc(a + q, y + s, 8, 0, TAU); g.fill(); g.fillStyle = '#b8aa98'; g.beginPath(); g.arc(a + q - 2, y + s - 2, 3, 0, TAU); g.fill(); }
    }
    g.fillStyle = '#2e2015'; g.fillRect(0, y, W, 4);
  }
  for (let n = 0; n < 60; n++) {
    const cx = r() * W, cz = r() * W, R = 20 + r() * 60, main = r() * TAU;
    for (let k = 0; k < R * 1.1; k++) { const q = r() * R, b = r() * TAU, x = cx + Math.cos(b) * q * 1.4, y = cz + Math.sin(b) * q, a = main + r() * 1.6 - 0.8, l = 22 + r() * 40; g.strokeStyle = `rgba(${205 + r() * 40},${178 + r() * 45},${120 + r() * 50},${0.45 + r() * 0.45})`; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }
});

// 場所ごとの色と苔を、世界座標で地と壁に重ねる
const NOISE = `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const ZONE = `
vec3 zone(vec3 p){
  float z1=smoothstep(9.,12.,p.x), fire=smoothstep(18.,19.5,p.x)*(1.-smoothstep(7.,9.,p.z));
  float work=smoothstep(8.,9.5,p.z), tank=smoothstep(15.5,17.,p.z), gold=smoothstep(24.,26.,p.z);
  vec3 c=mix(vec3(.82,1.04,.84),vec3(.82,.96,1.1),z1);
  c=mix(c,vec3(1.08,.98,.96),fire); c=mix(c,vec3(1.08,.98,.86),work); c=mix(c,vec3(.8,.93,1.14),tank); c=mix(c,vec3(1.18,1.02,.74),gold);
  return c;
}`;
const MT = { value: 0 };
// 炉の前は煤けた黒石と鉄の格子。格子の下と目地に火が見える
const FORGE = `
{ float F=smoothstep(18.7,19.1,vW.x)*smoothstep(-5.4,-5.,vW.z)*(1.-smoothstep(7.,7.4,vW.z));
  float l=dot(diffuseColor.rgb,vec3(.33));
  vec3 stone=vec3(.05,.056,.078)*(.3+l*3.4)*(.7+.6*vn(vW*2.3));
  vec2 q=vec2(vW.x-19.,vW.z-1.)*.5, c=floor(q), f=fract(q);
  float on=step(.6,h13(vec3(c,4.)))*step(.09,f.x)*step(f.x,.91)*step(.09,f.y)*step(f.y,.91);
  float bar=step(.4,fract(vW.x*3.2));
  float frame=on*(1.-step(.16,f.x)*step(f.x,.84)*step(.16,f.y)*step(f.y,.84));
  float iron=max(on*bar,frame), gap=on*(1.-iron);
  stone=mix(stone,vec3(.055,.048,.052)*(.8+.4*vn(vW*9.)),iron); stone=mix(stone,vec3(.012),gap);
  diffuseColor.rgb=mix(diffuseColor.rgb,stone,F);
  gGap=gap*F; gCrack=smoothstep(.2,.06,l)*(1.-on)*F*smoothstep(.45,.75,vn(vW*.9+vec3(0.,mt*.35,0.)));
  gSpill=F*(exp(-length(vW.xz-vec2(22.5,-5.))*.28)*step(16.,vW.y)+exp(-max(0.,vW.z-1.)*.55)*(1.-step(16.,vW.y)));
}`;
// vW は面の座標。盤は動くので、ワールド座標は使わない
function world(m, { moss = 0, wet = 0, heat = 0, forge = false, key }) {
  m.onBeforeCompile = (s) => {
    s.uniforms.mt = MT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 p=vec4(transformed,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvW=p.xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float mt;float gGap=0.,gCrack=0.,gSpill=0.;${NOISE}${ZONE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ diffuseColor.rgb*=zone(vW)*(.8+.4*vn(vW*.55));
  float g=vn(vW*1.1)*.65+vn(vW*3.7)*.35; float fire=smoothstep(18.,19.5,vW.x)*(1.-smoothstep(7.,9.,vW.z));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.13,.035)*(.6+g),smoothstep(.56,.72,g)*${moss.toFixed(2)}*(1.-fire*.9));
  diffuseColor.rgb*=mix(1.,mix(.45,1.,smoothstep(3.,8.,vW.y)),${wet.toFixed(2)}); }${forge ? FORGE : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float fire=smoothstep(18.,19.5,vW.x)*(1.-smoothstep(7.,9.,vW.z));
  totalEmissiveRadiance+=vec3(1.,.28,.04)*${heat.toFixed(2)}*fire*(1.-smoothstep(12.,16.,vW.y))*smoothstep(5.,11.,vW.y)*(.5+.5*vn(vW*2.));
  totalEmissiveRadiance+=gGap*vec3(1.,.07,.004)*(.1+1.9*pow(vn(vec3(vW.x*2.6,vW.z*2.6,mt*1.4)),2.))+gCrack*vec3(1.,.25,.02)*1.1+gSpill*vec3(1.,.3,.04)*(.035+.015*sin(mt*2.1)); }`);
  };
  m.customProgramCacheKey = () => 'mill|' + key;
  return m;
}
const made = {};
const sheet = (name, make) => made[name] || (made[name] = make());
// 明るい麦わら。下地の細い線、長い一本、ひもで結んだ束
function strawTex() {
  return canvasTex(1024, (g) => {
    const r = rng(31), line = (x, y, a, len, w, c) => {
      g.strokeStyle = c; g.lineWidth = w;
      for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
        g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a + 0.25) * len * 0.5, y + oy + Math.sin(a + 0.25) * len * 0.5, x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len); g.stroke();
      }
    };
    g.lineCap = 'round'; g.fillStyle = '#c4ac6c'; g.fillRect(0, 0, 1024, 1024);
    const pale = ['#e8d898', '#fff2bc', '#d4bc78', '#a89050', '#f4e6ac'];
    for (let i = 0; i < 900; i++) line(r() * 1024, r() * 1024, r() * TAU, 50 + r() * 100, 3 + r() * 5, pale[i % 5]);
    for (let i = 0; i < 20; i++) {
      const x = r() * 1024, y = r() * 1024, a = r() * TAU, len = 200 + r() * 90;
      line(x + 12, y + 18, a, len, 66, 'rgba(80,52,10,0.45)');
      for (let k = 0; k < 20; k++) { const o = (r() - 0.5) * 64; line(x - Math.sin(a) * o, y + Math.cos(a) * o, a + (r() - 0.5) * 0.16, len * (0.85 + r() * 0.3), 6, pale[(k + i) % 5]); }
      line(x + Math.cos(a) * len * 0.5 + Math.sin(a) * 36, y + Math.sin(a) * len * 0.5 - Math.cos(a) * 36, a + Math.PI / 2, 72, 14, '#8a4a20');
    }
    for (let i = 0; i < 90; i++) line(r() * 1024, r() * 1024, r() * TAU, 130 + r() * 130, 3, i % 3 ? '#fff4bc' : '#a87c28');
  });
}
const straws = () => sheet('straw', strawTex);
const flags = () => sheet('flag', () => stoneTex(0, 34)), blocks = () => sheet('block', () => stoneTex(1, 46)), planks = () => sheet('plank', plankTex);

// ---- 形をまとめる道具 ----
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
class Pile {
  constructor() { this.m = new Map(); }
  add(mat, g, x = 0, y = 0, z = 0, r = 0, s = 1) {
    if (g.index) g = g.toNonIndexed();
    M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(...(Array.isArray(r) ? r : [0, r, 0]))), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(g.applyMatrix4(M4)); return this;
  }
  pour(to, cast = true) {
    for (const [mat, l] of this.m) { const m = new THREE.Mesh(mergeGeometries(l), mat), fx = !!mat.userData.fx; m.castShadow = cast && !fx && !mat.userData.lit; m.receiveShadow = !fx && !mat.userData.lit; m.userData.fx = fx; to.add(m); }
    return to;
  }
}
const bx = (w, h, d) => {
  const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv;
  // 模様の大きさを箱の寸法に合わせる
  for (let i = 0; i < u.count; i++) { const f = i >> 2; u.setXY(i, u.getX(i) * (f < 2 ? d : w) / 4, u.getY(i) * (f === 2 || f === 3 ? d : h) / 4); }
  return g;
};
const cy = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), sp = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const tr = (R, r, a = 8, b = 36, k = TAU) => new THREE.TorusGeometry(R, r, a, b, k), cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
const gable = (w, h, d) => {
  const s = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, h]].map((p) => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2, 0, 0);
};
const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.absarc(0, h, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); return new THREE.ShapeGeometry(s, 16); };

const flameTex = () => sheet('flame', () => {
  const t = canvasTex(256, (g) => {
    const r = rng(23), f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, '#2a0200'); f.addColorStop(0.45, '#8a1400'); f.addColorStop(0.75, '#ee4a00'); f.addColorStop(1, '#ffb020'); g.fillStyle = f; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) { const x = r() * 256, h = 40 + r() * 150, w = 8 + r() * 16; g.fillStyle = ['rgba(255,110,0,.7)', 'rgba(255,190,30,.7)', 'rgba(255,240,150,.55)'][i % 3]; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * 0.2, 256 - h * 0.6, x + r() * 20 - 10, 256 - h * (i % 3 === 2 ? 0.55 : 1)); g.quadraticCurveTo(x + w * 0.5, 256 - h * 0.5, x + w, 256); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.62, 0.45); t.offset.set(0.5, 0);
  return t;
});
function flames() { const m = new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffffff'), emissiveMap: flameTex(), emissiveIntensity: 1.7 }); m.userData.lit = true; return m; }

function materials() {
  const m = (o) => phys(o), std = (o) => new THREE.MeshStandardMaterial(o);
  const glow = (c, k) => { const q = std({ color: '#000', emissive: lin(c), emissiveIntensity: k }); q.userData.lit = true; return q; };
  return {
    stone: world(m({ map: blocks(), bumpMap: blocks(), bumpScale: 4, color: '#a69e92', roughness: 0.9 }), { moss: 0.85, wet: 1, key: 'st' }),
    pale: m({ map: flags(), bumpMap: flags(), bumpScale: 3, color: '#cbbfa8', roughness: 0.85 }),
    brick: m({ map: blocks(), bumpMap: blocks(), bumpScale: 4, color: '#a5543a', roughness: 0.85 }),
    soot: m({ map: blocks(), bumpMap: blocks(), bumpScale: 4, color: '#4a3f42', roughness: 0.9 }),
    wood: m({ map: tex('wood'), color: '#a9754a', roughness: 0.72 }),
    dark: m({ map: tex('wood'), color: '#4d3022', roughness: 0.75 }),
    plaster: m({ map: tex('linen', 256), color: '#e6d8bc', roughness: 0.9 }),
    tileR: m({ color: '#9b3f30', roughness: 0.6, clearcoat: 0.3 }), tileB: m({ color: '#3f5468', roughness: 0.55, clearcoat: 0.4 }),
    iron: m({ color: '#40444c', metalness: 0.85, roughness: 0.42 }),
    steel: m({ color: '#e4e0d8', metalness: 0.9, roughness: 0.28 }),
    brass: m({ color: '#e0a94a', metalness: 1, roughness: 0.28 }),
    bronze: m({ color: '#8d6b3a', metalness: 0.9, roughness: 0.35 }),
    head: m({ color: '#8a8f9c', metalness: 0.65, roughness: 0.32, emissive: '#22100a' }),
    leather: m({ color: '#7a3b24', roughness: 0.55, sheen: 0.5 }),
    cloth: m({ color: '#b8332a', roughness: 0.8, side: THREE.DoubleSide }),
    win: glow('#ffb04a', 1.9), fire: flames(), hot: glow('#ffc23a', 3.2), lamp: glow('#ffd27a', 2.8), blue: glow('#7fd8ff', 1.6),
    ivy: m({ color: '#4c8c3c', roughness: 0.7, sheen: 0.6, sheenColor: lin('#c0f0a0') }), ivy2: m({ color: '#2f6a40', roughness: 0.7 }),
  };
}

// 流れる溶けた鉄
function molten(anim) {
  const t = canvasTex(256, (g) => {
    const r = rng(7); g.fillStyle = '#ff6a0a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, w = 8 + r() * 34; for (const o of [-256, 0, 256]) { g.fillStyle = ['#ffd23a', '#fff2a8', '#c42a02', '#ff9a14'][i % 4]; g.beginPath(); g.ellipse(x, y + o, w * 0.45, w, 0, 0, TAU); g.fill(); } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffffff'), emissiveMap: t, emissiveIntensity: 2.4 }); m.userData.lit = true;
  anim.push((time) => { t.offset.y = (time * 0.45) % 1; });
  return m;
}

// ---- 村の部品 ----
// 正面は +z と +x。石の土台、柱の見える壁、瓦の切妻
function house(P, M, r, x, y, z, w, h, d, roof, turn = 0) {
  const p = new Pile();
  p.add(M.stone, bx(w + 0.2, h * 0.35, d + 0.2), 0, h * 0.175);
  p.add(M.plaster, bx(w, h * 0.65, d), 0, h * 0.675);
  for (const sx of [-w / 2, 0, w / 2]) p.add(M.dark, bx(0.14, h * 0.65, 0.14), sx, h * 0.675, d / 2);
  for (const sz of [-d / 2, 0, d / 2]) p.add(M.dark, bx(0.14, h * 0.65, 0.14), w / 2, h * 0.675, sz);
  for (const yy of [h * 0.36, h * 0.98]) { p.add(M.dark, bx(w, 0.13, 0.1), 0, yy, d / 2 + 0.02); p.add(M.dark, bx(0.1, 0.13, d), w / 2 + 0.02, yy, 0); }
  const rh = d * 0.55;
  p.add(M.plaster, gable(w - 0.06, rh, d), 0, h);
  const len = Math.hypot(d / 2 + 0.45, rh), a = Math.atan2(rh, d / 2);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) { const q = (k + 0.5) / 7; p.add(roof, bx(w + 0.7, 0.12, len / 7 + 0.08), 0, h + rh * (1 - q) - 0.2 * q + 0.14, s * q * (d / 2 + 0.45), [s * (a - 0.06), 0, 0]); }
  }
  p.add(M.dark, cy(0.12, 0.12, w + 0.8, 8), 0, h + rh + 0.14, 0, [0, 0, Math.PI / 2]);
  for (const sx of [-w * 0.27, w * 0.27]) { p.add(M.win, new THREE.PlaneGeometry(0.6, 0.7), sx, h * 0.66, d / 2 + 0.09); p.add(M.dark, bx(0.07, 0.72, 0.05), sx, h * 0.66, d / 2 + 0.11); p.add(M.dark, bx(0.62, 0.07, 0.05), sx, h * 0.66, d / 2 + 0.11); }
  p.add(M.win, new THREE.PlaneGeometry(0.55, 0.65), w / 2 + 0.09, h * 0.66, -d * 0.2, [0, Math.PI / 2, 0]);
  p.add(M.dark, arch(0.8, h * 0.28), w / 2 + 0.12, 0.02, d * 0.2, [0, Math.PI / 2, 0]);
  p.add(M.brick, bx(0.55, rh + 0.9, 0.55), -w * 0.25, h + rh * 0.55 + 0.3, -d * 0.22);
  const k = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), new THREE.Vector3(1, 1, 1));
  for (const [mat, l] of p.m) for (const g of l) { if (!P.m.has(mat)) P.m.set(mat, []); P.m.get(mat).push(g.applyMatrix4(k)); }
  const c = new THREE.Vector3(-w * 0.25, h + rh * 1.55 + 0.8, -d * 0.22).applyMatrix4(k); return [c.x, c.y, c.z];
}

// 水車。軸は z。回転する組を返す
function wheel(M, R, wide) {
  const p = new Pile();
  for (const s of [-wide / 2, wide / 2]) {
    p.add(M.wood, tr(R, 0.11, 8, 56), 0, 0, s); p.add(M.wood, tr(R * 0.72, 0.07, 6, 48), 0, 0, s); p.add(M.iron, tr(R + 0.1, 0.04, 6, 56), 0, 0, s);
    for (let i = 0; i < 4; i++) p.add(M.dark, bx(R * 2, 0.14, 0.1), 0, 0, s, [0, 0, i * Math.PI / 4]);
  }
  for (let i = 0; i < 20; i++) { const a = i * TAU / 20; p.add(M.wood, bx(0.6, 0.07, wide + 0.1), Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 0, [0, 0, a + 0.5]); }
  p.add(M.iron, cy(0.34, 0.34, wide + 0.45, 20), 0, 0, 0, [Math.PI / 2, 0, 0]);
  p.add(M.brass, tr(0.36, 0.06), 0, 0, wide / 2 + 0.22);
  return p.pour(new THREE.Group());
}

// 樋。a から b へ水を運び、脚を foot まで下ろす
function flume(P, M, group, anim, L, a, b, foot) {
  const [x, y, z] = a, len = b[2] - z, mid = z + len / 2;
  P.add(M.wood, bx(1.1, 0.12, len), x, y - 0.3, mid); P.add(M.dark, bx(0.12, 0.5, len), x - 0.55, y - 0.08, mid); P.add(M.dark, bx(0.12, 0.5, len), x + 0.55, y - 0.08, mid);
  for (let q = z + 1; q < b[2] - 0.5; q += 3.2) {
    for (const s of [-0.6, 0.6]) P.add(M.wood, bx(0.22, y - foot - 0.2, 0.22), x + s, (y + foot) / 2 - 0.3, q);
    for (let v = y - 2; v > foot + 1; v -= 2.6) { P.add(M.dark, bx(1.4, 0.14, 0.14), x, v, q); P.add(M.dark, bx(0.1, 1.9, 0.1), x, v - 0.6, q + 0.1, [0, 0, 0.8]); }
  }
  group.add(waterSurface({ x: x - 0.49, z, w: 0.98, d: len, y: y - 0.05, depth: 0.2, flow: [0, 2.4] }, L, anim));
}

// 火の粉。n 粒を from の周りから上らせる
function sparks(group, anim, list, size = 0.13) {
  const n = list.reduce((a, q) => a + q[3], 0), pos = new Float32Array(n * 3), seed = [], r = rng(n * 3 + 1);
  for (const [x, y, z, k, rise = 4, spread = 0.6] of list) for (let i = 0; i < k; i++) seed.push([x, y, z, rise, spread, r(), r() * TAU, 0.5 + r()]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: new THREE.Color(5, 1.7, 0.3), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: tex('puff', 128) });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.userData.fx = true; group.add(o);
  anim.push((t) => {
    for (let i = 0; i < n; i++) {
      const s = seed[i], k = (t * 0.42 * s[7] + s[5]) % 1;
      pos[i * 3] = s[0] + Math.cos(s[6] + k * 5) * s[4] * (0.2 + k); pos[i * 3 + 1] = s[1] + k * s[3] * s[7]; pos[i * 3 + 2] = s[2] + Math.sin(s[6] * 2 + k * 4) * s[4] * (0.2 + k);
    }
    g.attributes.position.needsUpdate = true;
  });
}
function smoke(group, anim, at, color = '#c9c2d6', n = 12, size = 1.6) {
  const N = at.length * n, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const o = new THREE.Points(g, new THREE.PointsMaterial({ map: tex('puff', 128), size, transparent: true, opacity: 0.16, depthWrite: false, color })); o.userData.fx = true; o.frustumCulled = false; group.add(o);
  anim.push((t) => {
    for (let h = 0, i = 0; h < at.length; h++) for (let j = 0; j < n; j++, i++) {
      const k = (t * 0.11 + j / n + h * 0.37) % 1, a = at[h];
      pos[i * 3] = a[0] - k * 1.9 + Math.sin(j * 7 + k * 5) * k * 0.6; pos[i * 3 + 1] = a[1] + k * 4.5; pos[i * 3 + 2] = a[2] - k * 1.3 + Math.cos(j * 5 + k * 4) * k * 0.6;
    }
    g.attributes.position.needsUpdate = true;
  });
}

// 火や灯のまわりの光のにじみ
function halo(group, anim, list, color, opacity) {
  const m = new THREE.SpriteMaterial({ map: tex('puff', 128), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const l = list.map(([x, y, z, k]) => { const o = new THREE.Sprite(m); o.position.set(x, y, z); o.scale.setScalar(k); o.userData.fx = true; o.userData.k = k; group.add(o); return o; });
  anim.push((t) => l.forEach((o, i) => o.scale.setScalar(o.userData.k * (1 + 0.08 * Math.sin(t * 7 + i * 3) + 0.05 * Math.sin(t * 13 + i)))));
}

// 苔をかぶった丸い岩
function boulder(P, M, r, x, y, z, sx, sy, sz, detail = sx > 1.5 ? 3 : 1) {
  const raw = new THREE.IcosahedronGeometry(1, detail); raw.deleteAttribute('uv'); raw.deleteAttribute('normal');
  const g = mergeVertices(raw), p = g.attributes.position, seed = r() * 9;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + 0.2 * Math.sin(a * 3.1 + seed) * Math.sin(b * 3.7 + seed * 2) * Math.sin(c * 2.9 + seed * 3) * 2 + 0.07 * Math.sin(a * 8 + c * 7 + seed) + 0.05 * Math.sin(b * 11 + a * 9) - 0.06 * Math.abs(Math.sin(b * 9 + a * 2 + seed)) + 0.025 * Math.sin(a * 23 + b * 19) * Math.sin(c * 21 + a * 5);
    p.setXYZ(i, a * k * sx, b * k * sy, c * k * sz);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, col = new Float32Array(p.count * 3), moss = lin('#3f7040'), grey = lin('#7d8288'), dark = lin('#39424e'), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const up = n.getY(i), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), noise = Math.sin(X * 4 + Z * 3 + seed) * 0.15 + Math.sin(X * 13 - Z * 11) * Math.sin(Y * 17 + X * 7) * 0.16;
    q.copy(dark).lerp(grey, Math.min(1, Math.max(0, p.getY(i) / sy * 0.5 + 0.6 + noise))); q.multiplyScalar(1 + noise * 0.5 + Math.sin(Y * 7 + X) * 0.08); if (up + noise > 0.3) q.lerp(moss, Math.min(1, (up + noise - 0.3) * 4));
    col.set([q.r, q.g, q.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) + p.getY(i) * 0.5) * 0.35, (p.getZ(i) + p.getY(i) * 0.8) * 0.35], i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  P.add(M.rock, g, x, y, z);
}

// 枝を重ねた針葉樹を 1 本分だけ作り、並べて使う
function fir(tiers = 6, sides = 12) {
  const parts = [], trunk = new THREE.CylinderGeometry(0.07, 0.12, 0.6, 5, 1, true).translate(0, 0.3, 0).toNonIndexed();
  const paint = (g, c, k = 0) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { q.set(c).multiplyScalar(1 + k * (p.getY(i) - 0.4)); a.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  parts.push(paint(trunk, '#5a3a28'));
  for (let j = 0; j < tiers; j++) {
    const k = j * 5 / (tiers - 1), g = new THREE.ConeGeometry(0.82 - k * 0.11, tiers < 6 ? 0.9 : 0.7, sides, 1, true).toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), s = 1 + 0.2 * Math.sin(a * 6 + k * 2); p.setXYZ(i, p.getX(i) * s, p.getY(i) - 0.07 * Math.sin(a * 6 + k * 2), p.getZ(i) * s); }
    g.computeVertexNormals(); g.translate(0, 0.75 + k * 0.32, 0); parts.push(paint(g, j % 2 ? '#24564a' : '#2d6650', 0.22));
  }
  return mergeGeometries(parts);
}

function sky(g, W, H, r, glow, disc) {
  // 青い宵の谷。山の端に残る夕焼けと、村の灯
  glow(W * 0.62, H * 0.5, 800, '255,140,80', 0.55, 0.5); glow(W * 0.25, H * 0.46, 520, '255,170,110', 0.35, 0.4);
  for (let i = 0; i < 260; i++) disc(r() * W, r() * H * 0.3, 0.6 + r() ** 4 * 2, `rgba(235,240,255,${0.2 + r() * 0.6})`);
  glow(W * 0.8, H * 0.16, 260, '200,225,255', 0.5); disc(W * 0.8, H * 0.16, 46, '#f4f6e8'); disc(W * 0.8 + 18, H * 0.16 - 10, 40, '#dfe6e0');
  for (let n = 0; n < 6; n++) {
    const k = n / 5, base = H * (0.34 + n * 0.11), a = r() * 9, b = 0.6 + r() * 0.6;
    const y = (u) => base - (Math.sin(u * 0.0038 * b + a) * 64 + Math.sin(u * 0.011 + a * 2) * 24 + Math.sin(u * 0.033 + a) * 7);
    g.fillStyle = `rgb(${[86, 82, 122].map((c, i) => (c + ([12, 34, 36][i] - c) * k) | 0)})`; g.beginPath(); g.moveTo(0, H);
    for (let u = 0; u <= W; u += 4) g.lineTo(u, y(u) - (n > 0 ? Math.abs(((u * (0.085 - k * 0.04) + a) % 1) - 0.5) * (10 + 34 * k) : 0));
    g.lineTo(W, H); g.fill();
    const f = g.createLinearGradient(0, base, 0, base + 130); f.addColorStop(0, 'rgba(130,190,200,0)'); f.addColorStop(1, `rgba(130,185,200,${0.2 * (1 - k) + 0.05})`); g.fillStyle = f; g.fillRect(0, base, W, 130);
    if (n > 1) for (let c = 0; c < 5; c++) { const u = r() * W; for (let i = 0; i < 9; i++) { const x = u + (r() - 0.5) * 90, yy = y(x) + 16 + r() * 40; glow(x, yy, 9, '255,180,80', 0.8); disc(x, yy, 1.6 + k, '#ffd892'); } }
  }
}

function build({ L, lv, anim, group, r, low, ground, id, world: W }) {
  const M = materials(), P = new Pile(), Far = new Pile();
  M.rock = phys({ vertexColors: true, roughness: 0.96, map: tex('pebble'), bumpMap: tex('pebble'), bumpScale: 3 });
  const block = (m, sx, y0, y1, sz, x, z) => P.add(m, bx(sx, y1 - y0, sz), x, (y0 + y1) / 2, z);
  const lanternAt = (x, y, z, foot = y - 2.4) => {
    P.add(M.dark, bx(0.18, y + 0.9 - foot, 0.18), x, (y + 0.9 + foot) / 2, z);
    P.add(M.lamp, bx(0.34, 0.42, 0.34), x, y + 1.14, z);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.add(M.iron, bx(0.05, 0.46, 0.05), x + a * 0.18, y + 1.14, z + b * 0.18);
    P.add(M.iron, cone(0.36, 0.3, 4), x, y + 1.5, z, Math.PI / 4); P.add(M.iron, bx(0.44, 0.07, 0.44), x, y + 0.9, z);
  };

  // ---- 谷川と岸 ----
  const river = waterSurface({ x: -70, z: -70, w: 170, d: 170, y: RIVER, depth: 3, flow: [0.5, 1.1] }, { ...L, sky: ['#3d5c86'] }, anim, { opaque: true, falls: lv.falls });
  group.add(river);
  const trees = [];
  const cells = [...lv.cells.values()];
  const near = (x, z) => { let d = 1e9, h = 0; for (const c of cells) { const q = Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z); if (q < d) { d = q; h = c.h[0]; } } return [d, h]; };
  // 景色の建物と重ならないようにする場所
  const taken = [[2, 11, -8, 2], [10, 18, -18, 4], [17, 31, -15, -5], [11, 24, 7, 18], [11, 21, 16.5, 24], [9, 23.5, 27, 32], [30.5, 34, -15, 2]];
  const clear = (x, z, g) => !taken.some(([a, b, c, d]) => x > a - g && x < b + g && z > c - g && z < d + g);
  const spots = [], scatter = (n, gap, far) => {
    const out = [];
    for (let k = 0; k < n * 40 && out.length < n; k++) {
      const x = -16 + r() * 64, z = -20 + r() * 66, [d, h] = near(x, z);
      if (d < gap || d > far || !clear(x, z, 1) || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2] + gap * 0.5)) continue;
      spots.push([x, z, gap * 0.5]); out.push([x, z, h]);
    }
    return out;
  };
  // 遠くの谷の小島と灯
  for (let i = 0; i < 90; i++) {
    const x = -34 + r() * 96, z = -34 + r() * 46;
    if (near(x, z)[0] < 11 || !(x - z > 40 || x < -12 || z < -20)) continue;
    const q = 1 + r() * 2.2; boulder(Far, M, r, x, RIVER - 0.4, z, q * 1.2, q * 1.7, q, 1);
    for (let k = 0; k < 4; k++) trees.push([x + (r() - 0.5) * q * 1.2, RIVER + q * 0.9, z + (r() - 0.5) * q * 0.8, 0.9 + r() * 1.3]);
    if (i % 4 === 0) lanternAt(x, RIVER + q * 0.6, z + q, RIVER);
  }
  // 遠くの山。霧で手前から奥へ淡くなる
  const peak = phys({ color: '#35545a', roughness: 1, flatShading: true });
  for (let i = 0, n = 0; i < 400 && n < 70; i++) {
    const x = -46 + r() * 100, z = -52 + r() * 74;
    if (near(x, z)[0] < 13 || !(x + z < -14 || x < -16)) continue;
    n++;
    const R = 3.5 + r() * 5, h = 4 + r() * 9, g = new THREE.ConeGeometry(R, h, 9, 4), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) < h / 2 - 0.1) { const q = 1 + 0.22 * Math.sin(p.getX(k) * 2.3 + i) * Math.cos(p.getZ(k) * 1.9); p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q); }
    P.add(peak, g, x, RIVER + h / 2 - 0.6, z);
    for (let k = 0; k < 5; k++) { const a = r() * TAU, v = 0.45 + r() * 0.45; trees.push([x + Math.cos(a) * R * v, RIVER + h * (1 - v) - 0.6, z + Math.sin(a) * R * v, 1 + r()]); }
  }
  // 川面の雲と煙。色は場所ごとに mood が変える
  const cloud = new THREE.MeshBasicMaterial({ map: tex('puff', 128), color: '#e4f2ee', transparent: true, opacity: 0.3, depthWrite: false, fog: false }); cloud.userData.fx = true;
  const puffs = [], face = new THREE.Object3D(); face.lookAt(1, 0.98, 1);
  for (let i = 0; i < 900 && puffs.length < 150; i++) {
    const x = -36 + r() * 92, z = -38 + r() * 96;
    if (near(x, z)[0] > 3.5) puffs.push([x, RIVER + 0.6 + r() * 2.4, z, 5 + r() * 9]);
  }
  const clouds = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), cloud, puffs.length); clouds.userData.fx = true; clouds.frustumCulled = false; group.add(clouds);
  // 水源にさす低い朝日の筋と、高く漂うもや
  const rayTex = canvasTex(256, (g) => {
    const f = g.createLinearGradient(0, 0, 256, 0); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.5, '#fff'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'destination-in';
    const h = g.createLinearGradient(0, 0, 0, 256); h.addColorStop(0, 'rgba(0,0,0,0.9)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 256, 256);
  });
  const ray = new THREE.MeshBasicMaterial({ map: rayTex, color: '#ffd890', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); ray.userData.fx = true;
  for (const [x, z, w] of [[-4, 2, 2.4], [-1, -2, 1.4], [2.5, -4, 2.8], [6, -5.5, 1.6], [-5, 7, 1.8]]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, 15), ray); o.position.set(x, 14, z); o.lookAt(x + 1, 13, z + 1); o.rotateZ(0.55); o.userData.fx = true; o.userData.modern = true; group.add(o);
  }
  const haar = new THREE.MeshBasicMaterial({ map: tex('puff', 128), color: '#fff0d8', transparent: true, opacity: 0.2, depthWrite: false, fog: false }); haar.userData.fx = true;
  const mists = [[-4, 8, 2], [-1, 9, -3], [4, 8, -5], [-5, 6, 9], [9, 7, -6], [1, 11, -7]].map(([x, y, z], i) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.4), haar); o.position.set(x, y, z); o.lookAt(x + 1, y + 0.98, z + 1); o.userData.fx = true; o.userData.modern = true; group.add(o); return o;
  });
  anim.push((t) => { ray.opacity = 0.28 + 0.05 * Math.sin(t * 0.7); mists.forEach((o, i) => { o.position.x = [-4, -1, 4, -5, 9, 1][i] + Math.sin(t * 0.12 + i * 2) * 1.6; }); });
  // 川面に映る空の光の筋
  const streaks = canvasTex(512, (g) => {
    const q = rng(17); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = 40 + q() * 430, y = 40 + q() * 430, w = 30 + q() * 40, f = g.createRadialGradient(x, y, 0, x, y, w); f.addColorStop(0, 'rgba(255,255,255,0.16)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(x - w, y - w, w * 2, w * 2); }
    for (let i = 0; i < 520; i++) { const x = q() * 512, y = q() * 512, w = 5 + q() ** 3 * 44; g.strokeStyle = `rgba(255,255,255,${0.12 + q() * 0.6})`; g.lineWidth = 0.8 + q() * 1.8; for (const o of [-512, 0, 512]) { g.beginPath(); g.moveTo(x + o, y); g.lineTo(x + o + w, y); g.stroke(); } }
  });
  streaks.wrapS = streaks.wrapT = THREE.RepeatWrapping; streaks.repeat.set(6, 6);
  const glint = new THREE.MeshBasicMaterial({ map: streaks, color: '#ffe4b0', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }); glint.userData.fx = true;
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(170, 170).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), glint); sheen.position.set(15, RIVER + 0.08, 10); sheen.userData.fx = true; group.add(sheen);
  scenery = { water: river.material.uniforms, cloud, glint }; first = true;
  anim.push((t) => {
    streaks.offset.set(t * 0.004 % 1, Math.sin(t * 0.3) * 0.004);
    puffs.forEach(([x, y, z, w], i) => { face.position.set(x + Math.sin(t * 0.09 + i) * 2, y, z); face.scale.set(w, w * 0.34, 1); face.updateMatrix(); clouds.setMatrixAt(i, face.matrix); });
    clouds.instanceMatrix.needsUpdate = true;
  });

  // 灯のともる家。川の上の島に建てる
  const chimneys = [];
  for (const [x, z, w, turn, roof] of [[-4, 0, 3.4, 0.2, M.tileR], [1, 13, 3, -0.15, M.tileB], [9, 17.5, 3.6, 0.1, M.tileR], [6, 27, 3, -0.25, M.tileB], [16, 37, 3.2, 0.15, M.tileR], [-6, -13, 3.6, 0, M.tileB], [37, -6, 3, -0.3, M.tileR], [0, 36, 3, 0.3, M.tileR], [38, 12, 2.8, 0.1, M.tileB]]) {
    const y = RIVER + 0.7;
    boulder(P, M, r, x, RIVER - 0.3, z, w * 1.15, 1.1, w);
    chimneys.push(house(P, M, r, x, y, z, w, 2.2, w * 0.72, roof, turn)); spots.push([x, z, w + 0.6]);
    lanternAt(x + w / 2 + 0.7, y + 0.1, z + w * 0.4, RIVER);
  }
  smoke(group, anim, chimneys.slice(0, 6), '#cfc4dc', 9, 1.3);
  for (const [x, z, h] of scatter(58, 2.8, 14)) {
    const q = 0.9 + r() * 1.1, top = Math.min(RIVER + 0.5 + r() * 3.6, h - 3.6), y = Math.max(RIVER + 0.2, top);
    boulder(P, M, r, x, (RIVER + y) / 2 - 0.6, z, q * 1.25, Math.max(0.9, (y - RIVER) * 0.5 + 0.9), q * 1.1);
    for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) { const s = Math.min(0.7 + r() * 0.7, (h - y - 1) / 2.8); if (s > 0.35) trees.push([x + (r() - 0.5) * q * 1.5, y + 0.15, z + (r() - 0.5) * q * 1.5, s]); }
  }
  for (const [x, z] of scatter(36, 1.7, 15)) boulder(P, M, r, x, RIVER - 0.15, z, 0.4 + r() * 0.8, 0.35 + r() * 0.5, 0.4 + r() * 0.8);

  // ---- 石垣。手前から見える面に、蔦・控え柱・帯石・明かり窓 ----
  const at2 = new Map(cells.map((c) => [c.x + ',' + c.z, c.h[0]]));
  const leafG = new THREE.OctahedronGeometry(0.125, 0), greens = [M.ivy, M.ivy2];
  const banner = new THREE.ShapeGeometry(new THREE.Shape([[-0.34, 0], [-0.34, -1.5], [0, -1.2], [0.34, -1.5], [0.34, 0]].map((p) => new THREE.Vector2(...p))));
  for (const c of cells) for (const [dx, dz] of [[1, 0], [0, 1]]) {
    const y = c.h[0], drop = y - (at2.get((c.x + dx) + ',' + (c.z + dz)) ?? ground);
    if (drop < 1.4) continue;
    const turn = dx ? Math.PI / 2 : 0, on = (u, out) => dx ? [c.x + 1 + out, c.z + 0.5 - u] : [c.x + 0.5 + u, c.z + 1 + out];
    const wall = (m, g, u, v, out) => { const [x, z] = on(u, out); P.add(m, g, x, v, z, turn); };
    if (r() < 0.55) for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) {
      const u = r() - 0.5, len = Math.min(drop - 0.3, 0.3 + r() * r() * 2.4);
      for (let v = 0.12; v < len; v += 0.12) { const [x, z] = on(u + Math.sin(v * 5 + k) * 0.09 + (r() - 0.5) * 0.12, 0.08); P.add(greens[k % 2], leafG.clone(), x, y - v, z, [r() * 3, r() * 3, 0], (1.15 - 0.6 * v / len)); }
    }
    if (drop < 3.5) continue;
    wall(M.pale, bx(1, 0.22, 0.16), 0, y - 2.3, 0.07);
    const k = (((dx ? c.z : c.x) % 4) + 4) % 4;
    if (k === 0) {
      wall(M.stone, bx(0.42, drop - 2.3, 0.34), 0, y - 2.3 - (drop - 2.3) / 2, 0.16); wall(M.pale, bx(0.56, 0.24, 0.48), 0, y - 2.3, 0.2);
    } else if (k === 1 && drop > 5.5 && (c.x + c.z) % 8 < 4) {
      wall(M.iron, bx(0.8, 0.07, 0.1), 0, y - 2.55, 0.2); wall(M.cloth, banner, 0, y - 2.6, 0.2); wall(M.brass, tr(0.16, 0.035, 6, 16), 0, y - 3.2, 0.22); wall(M.brass, bx(0.34, 0.07, 0.03), 0, y - 3.2, 0.22);
    } else if (k === 2 && drop > 5) {
      wall(M.pale, bx(0.7, 0.14, 0.24), 0, y - 4.35, 0.1); wall(M.win, arch(0.4, 0.5), 0, y - 4.25, 0.04); wall(M.dark, bx(0.05, 0.7, 0.05), 0, y - 3.9, 0.07); wall(M.dark, bx(0.42, 0.05, 0.05), 0, y - 3.9, 0.07);
      wall(M.brick, tr(0.26, 0.07, 6, 12, Math.PI), 0, y - 3.75, 0.05);
    }
  }

  // ---- 1 森の水源と水車小屋（始まり） ----
  for (const [x, z, sx, sy, sz] of [[-3.5, -6, 3, 6, 3], [-2, -10, 4, 9, 3.5], [3, -14, 4, 11, 3], [-6, 6, 2.4, 4.5, 2.4], [1.5, -5, 2, 5, 2]]) {
    boulder(P, M, r, x, RIVER, z, sx, sy, sz);
    for (let i = 0; i < 4; i++) trees.push([x + (r() - 0.5) * sx, RIVER + sy * 0.86, z + (r() - 0.5) * sz, 0.8 + r() * 0.8]);
  }
  // 水車小屋
  block(M.stone, 6, ground, 11, 4.4, 5.8, -5);
  chimneys.length = 0;
  const c0 = house(P, M, r, 5.6, 11, -5, 4.8, 3, 3.4, M.tileR);
  smoke(group, anim, [c0], '#d8cfe0', 12, 1.5);
  const w0 = wheel(M, 2.1, 0.9); w0.position.set(8.2, 12.3, -1.9); group.add(w0);
  P.add(M.iron, cy(0.14, 0.14, 1.6), 8.2, 12.3, -2.6, [Math.PI / 2, 0, 0]);
  flume(P, M, group, anim, L, [8.2, 15.1, -16], [8.2, 15.1, -2.6], RIVER - 1);
  group.add(waterfall({ x0: 7.75, z0: -2.6, x1: 8.65, z1: -2.6, y0: 15.05, y1: 13.9, dir: [0, 1] }, L, anim, low, ground, id));
  group.add(waterfall({ x0: 7.8, z0: -1.4, x1: 8.6, z1: -1.4, y0: 10.3, y1: RIVER, dir: [0, 1] }, L, anim, low, ground, id));
  // 水路へ注ぐ木の口
  P.add(M.wood, bx(0.9, 0.12, 4.5), 5.6, 12.66, 1.7); for (const s of [-0.45, 0.45]) P.add(M.dark, bx(0.1, 0.4, 4.5), 5.6 + s, 12.86, 1.7);
  for (const z of [0, 2.4]) P.add(M.wood, bx(0.2, 12.6 - ground, 0.2), 5.6, (12.6 + ground) / 2, z);
  group.add(waterSurface({ x: 5.2, z: -0.6, w: 0.8, d: 4.5, y: 12.86, depth: 0.15, flow: [0, 1.8] }, L, anim));
  group.add(waterfall({ x0: 5.25, z0: 3.95, x1: 5.95, z1: 3.95, y0: 12.86, y1: 11.8, dir: [0, 1] }, L, anim, low, ground, id));
  lanternAt(-0.45, 12, 2.6); lanternAt(2.6, 12, 2.55); lanternAt(10.4, 12.1, 2.55);

  // ---- 2 上流の滝の池 ----
  const top = 14.6;
  block(M.stone, 6, ground, top - 0.5, 6, 14, -2.2);
  for (const [sx, sz, x, z] of [[0.6, 6, 11.3, -2.2], [0.6, 6, 16.7, -2.2]]) block(M.pale, sx, top - 0.6, top + 0.35, sz, x, z);
  for (const x of [11.9, 16.1]) block(M.pale, 1.8, top - 0.6, top + 0.35, 0.6, x, -4.9);
  block(M.stone, 5, top - 1.5, top - 0.35, 2.4, 14, 1.8); for (const x of [11.8, 16.2]) block(M.pale, 0.4, top - 1.5, top + 0.3, 2.4, x, 1.8);
  group.add(waterSurface({ x: 11.6, z: -4.6, w: 4.8, d: 7.6, y: top, depth: 0.45, flow: [0, 1.6] }, L, anim));
  // 池へ落ちる山の湧き水
  for (const [x, z, sx, sy, sz] of [[14, -14, 3.4, 13, 2.6], [10.6, -13, 2.6, 10, 2.6], [17.4, -15, 3, 12, 3]]) { boulder(P, M, r, x, RIVER, z, sx, sy, sz); for (let i = 0; i < 4; i++) trees.push([x + (r() - 0.5) * sx * 1.2, RIVER + sy * 0.85, z + (r() - 0.5) * sz, 0.8 + r() * 0.7]); }
  flume(P, M, group, anim, L, [14, 17.2, -12], [14, 17.2, -4.6], RIVER - 1);
  group.add(waterfall({ x0: 13.55, z0: -4.6, x1: 14.45, z1: -4.6, y0: 17.15, y1: top, dir: [0, 1] }, L, anim, low, ground, id));
  lanternAt(11.3, 14.9, 0.4, 13.5); lanternAt(16.7, 14.9, 0.4, 13.5);

  // ---- 3 炉の間。高台の手前の壁に炉の口を並べる ----
  const mouth = (x, y, z, w, h, P2 = P) => {
    P2.add(M.soot, arch(w + 0.5, h + 0.02), x, y - 0.05, z + 0.02); P2.add(M.fire, arch(w, h - 0.15), x, y, z + 0.04); 
    for (let i = -2; i <= 2; i++) P2.add(M.iron, bx(0.07, h + w * 0.3, 0.07), x + i * w * 0.2, y + h * 0.5, z + 0.12);
    P2.add(M.iron, bx(w + 0.3, 0.08, 0.08), x, y + h * 0.75, z + 0.14); for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, q = w / 2 + 0.3; P2.add(i % 2 ? M.brick : M.pale, bx(0.34, (w + 0.6) * 0.34, 0.26), x + Math.cos(a) * q, y + h + Math.sin(a) * q, z + 0.08, [0, 0, a - Math.PI / 2]); }
    for (const s of [-1, 1]) P2.add(M.pale, bx(0.34, h, 0.26), x + s * (w / 2 + 0.3), y + h / 2, z + 0.08);
    P2.add(M.iron, bx(w + 0.9, 0.12, 0.3), x, y + 0.06, z + 0.14);
  };
  mouth(20.6, 12.02, 1, 1.5, 1.6); mouth(23.4, 12.02, 1, 1.5, 1.6); mouth(27.2, 12.4, 0, 1.8, 1.9);
  for (const x of [19.25, 22, 24.75]) block(M.soot, 0.5, 12, 17, 0.3, x, 1.12);
  P.add(M.iron, cy(0.14, 0.14, 6, 10), 22, 15.9, 1.3, [0, 0, Math.PI / 2]);
  sparks(group, anim, [[20.6, 12.9, 1.3, 26, 3, 0.35], [23.4, 12.9, 1.3, 26, 3, 0.35], [27.2, 13.3, 0.3, 24, 3, 0.4]]);

  // ---- 4 大炉（見せ場）。高台の奥に、口・煙突・ふいごが一画面に収まる高さで置く ----
  const iron = molten(anim), fz = -7.6, fx = 22.5, DROP = 0, Q = new Pile(), kiln = new THREE.Group();
  const K = 0.86; kiln.scale.setScalar(K); kiln.position.set(fx * (1 - K), 17 * (1 - K), -5 * (1 - K)); group.add(kiln);
  const oct = (m, rt, rb, y0, y1) => Q.add(m, new THREE.CylinderGeometry(rt, rb, y1 - y0, 8, 1, false, Math.PI / 8), fx, (y0 + y1) / 2, fz);
  oct(M.brick, 2.75, 2.95, ground, 16.5); oct(M.pale, 3.05, 3.05, 16.5, 16.85); oct(M.brick, 2.55, 2.75, 16.85, 19.2);
  oct(M.iron, 2.66, 2.66, 19.1, 19.35); oct(M.soot, 0.95, 2.5, 19.35, 19.85);
  Q.add(M.brick, cy(0.62, 0.82, 1, 16), fx, 20.3, fz);
  for (const y of [20, 20.75]) Q.add(M.iron, tr(y > 20.5 ? 0.68 : 0.82, 0.1, 8, 28), fx, y, fz, [Math.PI / 2, 0, 0]);
  Q.add(M.hot, new THREE.CircleGeometry(0.55, 20), fx, 20.82, fz, [-Math.PI / 2, 0, 0]);
  mouth(fx, 17.1, fz + 2.65, 2.3, 1.6, Q);
  // 口から出た鉄が、樋を通って鋳型へ流れる
  Q.add(iron, bx(0.7, 0.75, 0.14), fx, 17.2, -5.3);
  block(M.soot, 7.4, 16.4 - DROP, 17.2 - DROP, 0.7, 26, -5.35);
  Q.add(iron, bx(7, 0.14, 0.34), 25.8, 17.3, -5.35); for (const s of [-0.24, 0.24]) Q.add(M.iron, bx(7.3, 0.28, 0.12), 25.9, 17.32, -5.35 + s);
  for (let i = 0; i < 4; i++) { const x = 25 + i * 1.3; Q.add(M.pale, bx(0.95, 0.5, 0.8), x, 17.1, -6.2); Q.add(i % 2 ? M.hot : M.fire, bx(0.6, 0.06, 0.4), x, 17.38, -6.2); }
  // 水車がふいごを押す
  const w2 = wheel(M, 1.7, 0.6); w2.position.set(16.9, 18, -6.6); kiln.add(w2);
  block(M.stone, 2.6, ground, 15.2 - DROP, 1.6, 17.2, -7.6);
  Q.add(M.wood, bx(1.6, 0.12, 4), 16.9, 20.1, -8.6); for (const s of [-0.8, 0.8]) Q.add(M.dark, bx(0.12, 0.4, 4), 16.9 + s, 20.25, -8.6);
  for (const z of [-10.4]) Q.add(M.dark, bx(0.22, 20.1 - ground, 0.22), 16.9, (20.1 + ground) / 2, z);
  kiln.add(waterfall({ x0: 16.3, z0: -6.6, x1: 17.5, z1: -6.6, y0: 20.2, y1: 19.2, dir: [0, 1] }, L, anim, low, ground, id));
  kiln.add(waterfall({ x0: 16.4, z0: -5.9, x1: 17.4, z1: -5.9, y0: 17, y1: RIVER - 3, dir: [0, 1] }, L, anim, low, ground, id));
  const puffers = [19.6, 25.4].map((x, i) => {
    const s = i ? -1 : 1;
    block(M.dark, 2, ground, 17.2 - DROP, 1.9, x, -6);
    Q.add(M.iron, cy(0.12, 0.2, 1.3, 10), x + s * 1.35, 17.65, -6, [0, 0, -s * Math.PI / 2]);
    const body = new Pile(), top = new Pile(), a = new THREE.Group(), b = new THREE.Group();
    for (let k = 0; k < 4; k++) body.add(M.leather, cy(0.8 - (k % 2) * 0.16, 0.8 - ((k + 1) % 2) * 0.16, 0.3, 18), 0, 0.15 + k * 0.3, 0, 0, [1.2, 1, 1]);
    top.add(M.wood, cy(0.86, 0.86, 0.18, 18), 0, 0.09, 0, 0, [1.2, 1, 1]); top.add(M.brass, sp(0.16), 0, 0.24, 0);
    body.pour(a); top.pour(b); a.position.set(x, 17.2, -6); b.position.set(x, 18.4, -6); a.scale.set(1.25, 1, 1.25); b.scale.set(1.25, 1, 1.25); kiln.add(a, b);
    return [a, b];
  });
  sparks(kiln, anim, [[fx, 17.2, -5.3, 40, 2.6, 0.8], [fx, 21, fz, 50, 3, 0.6], [29.4, 17.5, -5.3, 18, 2, 0.4]], 0.14);
  smoke(kiln, anim, [[fx, 21.2, fz], [fx + 0.4, 21.8, fz - 0.4]], '#b07a6a', 14, 2.6);
  Q.pour(kiln);
  // 格子から舞う火の粉
  sparks(group, anim, [[20, 12.1, 4, 10, 1.6, 0.7], [23.6, 12.1, 2.2, 10, 1.6, 0.7], [20.5, 17.1, -3.5, 8, 1.4, 0.6], [25.5, 17.1, -4, 10, 1.6, 0.7], [30, 17.1, -0.5, 8, 1.4, 0.6]], 0.09);
  house(P, M, r, 14.2, 16.5, -12.5, 3.4, 2.8, 3, M.tileB); block(M.stone, 3.8, ground, 16.5, 3.4, 14.2, -12.5);
  lanternAt(31.4, 17, -5.6, ground);

  halo(kiln, anim, [[fx, 18, -5.2, 5], [fx, 21.1, fz, 2.8], [27.5, 17.6, -5.3, 3]], '#ff6a14', 0.3);

  // ---- 5 作業場。剣、よろい、鐘、水の力で打つ槌 ----
  const deck = 8.8;
  block(M.stone, 7.6, ground, deck - 0.4, 6.8, 17.2, 12.2);
  block(M.wood, 7.9, deck - 0.4, deck, 7.1, 17.2, 12.2);
  for (let x = 13.4; x <= 21; x += 1.9) { block(M.dark, 0.16, deck, deck + 0.8, 0.16, x, 8.8); }
  block(M.dark, 7.8, deck + 0.75, deck + 0.9, 0.12, 17.2, 8.8);
  // 剣掛け
  for (const z of [11.3, 13.7]) { block(M.dark, 0.2, deck, deck + 2.1, 0.2, 13.9, z); }
  for (const y of [0.55, 1.75]) block(M.dark, 0.16, deck + y, deck + y + 0.14, 2.6, 13.9, 12.5);
  for (let i = 0; i < 6; i++) { const z = 11.55 + i * 0.39; P.add(M.steel, bx(0.04, 1.5, 0.13), 14.04, deck + 1.05, z); P.add(M.steel, cone(0.075, 0.24, 4), 14.04, deck + 0.19, z, [Math.PI, 0, 0]); P.add(M.brass, bx(0.12, 0.08, 0.34), 14.06, deck + 1.82, z); P.add(M.leather, cy(0.05, 0.05, 0.36, 8), 14.06, deck + 2.04, z); P.add(M.brass, sp(0.08, 8, 6), 14.06, deck + 2.26, z); }
  // よろい
  for (const z of [14.3, 15.3]) {
    const x = 16.2; P.add(M.dark, cy(0.45, 0.55, 0.16), x, deck + 0.08, z); P.add(M.dark, cy(0.08, 0.08, 0.9, 8), x, deck + 0.55, z);
    P.add(M.steel, cy(0.42, 0.3, 0.9, 16), x, deck + 1.4, z); P.add(M.brass, tr(0.31, 0.05, 6, 20), x, deck + 0.98, z, [Math.PI / 2, 0, 0]);
    for (const s of [-0.48, 0.48]) P.add(M.steel, sp(0.22), x, deck + 1.74, z + s);
    P.add(M.steel, sp(0.28), x, deck + 2.18, z); P.add(M.iron, bx(0.1, 0.07, 0.4), x + 0.25, deck + 2.17, z); P.add(M.cloth, cone(0.12, 0.55, 8), x - 0.05, deck + 2.62, z);
    P.add(M.tileR, cy(0.36, 0.36, 0.08, 6), x + 0.46, deck + 1.2, z - 0.3, [0, 0, Math.PI / 2]); P.add(M.brass, sp(0.1, 8, 6), x + 0.53, deck + 1.2, z - 0.3);
  }
  // 鐘
  for (const z of [9.3, 11.9]) block(M.dark, 0.3, deck, deck + 3, 0.3, 16.6, z);
  block(M.dark, 0.34, deck + 3, deck + 3.3, 3.2, 16.6, 10.6); // 板ぶきの小屋根。瓦を段にして平らな面を作らない
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    P.add((i + row) % 3 ? M.tileR : M.wood, bx(0.34, 0.09, 0.36), 16.6 + s * (0.6 - row * 0.24), deck + 3.36 + row * 0.2, 8.95 + i * 0.41 + (row % 2) * 0.05, [0, 0, -s * 0.6]);
  }
  P.add(M.brass, cy(0.07, 0.07, 3.8, 8), 16.6, deck + 3.98, 10.6, [Math.PI / 2, 0, 0]);
  const bell = new THREE.Group(), bp = new Pile();
  bp.add(M.bronze, new THREE.LatheGeometry([[0.86, -1.5], [0.72, -1.36], [0.6, -0.9], [0.52, -0.45], [0.36, -0.22], [0.02, -0.16]].map((p) => new THREE.Vector2(...p)), 28), 0, 0, 0);
  bp.add(M.brass, tr(0.76, 0.05, 6, 32), 0, -1.38, 0, [Math.PI / 2, 0, 0]); bp.add(M.brass, tr(0.56, 0.035, 6, 32), 0, -0.7, 0, [Math.PI / 2, 0, 0]); bp.add(M.iron, sp(0.17), 0, -1.55, 0);
  M.bronze.side = THREE.DoubleSide; bp.pour(bell); bell.position.set(16.6, deck + 3, 10.6); group.add(bell);
  // 金床と水力の槌。わらの床の奥に、玉の高さに合わせて置く
  block(M.stone, 4.4, ground, 12.9, 7.6, 21.4, 12.5); block(M.pale, 4.6, 12.9, 13.2, 7.8, 21.4, 12.5);
  const hammers = [], blows = [10.3, 12.7, 15.1];
  for (const z of blows) {
    const x = 22;
    block(M.dark, 1.3, 13.2, 13.6, 1.1, x, z); block(M.iron, 0.75, 13.6, 13.95, 0.55, x, z); block(M.iron, 1.55, 13.95, 14.32, 0.8, x, z);
    P.add(M.iron, cone(0.3, 0.8, 10), x + 1.15, 14.14, z, [0, 0, -Math.PI / 2]); P.add(M.hot, bx(1.5, 0.14, 0.36), x - 0.1, 14.39, z); P.add(M.hot, cone(0.18, 0.45, 4), x - 1.07, 14.39, z, [0, 0, Math.PI / 2]);
    for (const s of [-0.62, 0.62]) block(M.wood, 0.34, 13.2, 15.65, 0.24, 19.8, z + s);
    const h = new THREE.Group(), hp = new Pile();
    hp.add(M.wood, bx(2.8, 0.26, 0.32), 0.8, 0, 0);
    // 金づちの形の頭。上はくさび形の尾、下の打つ面は熱で赤い
    const wedge = bx(0.6, 0.8, 0.66).clone(), wp = wedge.attributes.position;
    for (let i = 0; i < wp.count; i++) if (wp.getY(i) > 0) wp.setX(i, wp.getX(i) * 0.14);
    wedge.computeVertexNormals();
    hp.add(M.head, wedge, 2.25, 0.68, 0); hp.add(M.iron, bx(0.78, 0.44, 0.8), 2.25, 0.06, 0); hp.add(M.head, bx(0.62, 0.62, 0.66), 2.25, -0.47, 0); hp.add(M.steel, bx(0.82, 0.22, 0.86), 2.25, -0.84, 0); hp.add(M.hot, bx(0.74, 0.1, 0.78), 2.25, -0.99, 0);
    for (const y of [0.29, -0.17]) hp.add(M.brass, bx(0.82, 0.07, 0.84), 2.25, y, 0);
    hp.pour(h); h.position.set(19.8, 15.3, z); group.add(h); hammers.push(h);
  }
  const shaft = new THREE.Group(), sh = new Pile();
  sh.add(M.dark, cy(0.24, 0.24, 8.2, 12), 0, 0, 0, [Math.PI / 2, 0, 0]);
  blows.forEach((z, i) => { for (const k of [0, 1]) sh.add(M.iron, bx(1.1, 0.18, 0.22), 0, 0, z - 13, [0, 0, i * 1.05 + k * Math.PI]); });
  sh.pour(shaft); shaft.position.set(19.3, 14.4, 13); group.add(shaft);
  const w3 = wheel(M, 2.1, 0.8); w3.position.set(19.4, 14.4, 17.2); group.add(w3);
  flume(P, M, group, anim, L, [19.4, 17.3, 23.5], [19.4, 17.3, 17.8], RIVER - 1);
  group.add(waterfall({ x0: 18.95, z0: 17.8, x1: 19.85, z1: 17.8, y0: 17.25, y1: 16.3, dir: [0, -1] }, L, anim, low, ground, id));
  group.add(waterfall({ x0: 18.9, z0: 17.7, x1: 19.9, z1: 17.7, y0: 12.4, y1: RIVER, dir: [0, 1] }, L, anim, low, ground, id));
  // 槌が落ちた瞬間に散る火花
  const HB = 60, hs = Array.from({ length: HB * 3 }, () => [r() * TAU, 1.8 + r() * 2.8, 1.4 + r() * 3.6]), mx = new THREE.Matrix4();
  const blowFx = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.2, 0.45), fog: false }), HB * 3);
  blowFx.frustumCulled = false; blowFx.userData.fx = true; group.add(blowFx);
  const flash = blows.map((z) => { const m = new THREE.SpriteMaterial({ map: tex('puff', 128), color: '#ffb040', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); const o = new THREE.Sprite(m); o.position.set(22.8, 15.3, z + 0.8); o.scale.setScalar(3.6); o.userData.fx = true; group.add(o); return m; });
  // 金床のまわりを炉の色で照らす
  const forgeGlow = new THREE.MeshBasicMaterial({ map: tex('puff', 128), color: '#ff8424', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }); forgeGlow.userData.fx = true;
  for (const z of blows) { const o = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.2), forgeGlow); o.rotation.x = -Math.PI / 2; o.position.set(22.2, 13.24, z); o.userData.fx = true; o.userData.modern = true; group.add(o); }
  const w1 = wheel(M, 2.1, 0.8); w1.position.set(11.8, 9.4, 10); group.add(w1);
  P.add(M.dark, cy(0.16, 0.16, 5.4, 10), 14.4, 9.4, 9.7, [0, 0, Math.PI / 2]); P.add(M.iron, cy(0.45, 0.45, 0.4, 16), 17, 9.6, 9.6, [Math.PI / 2, 0, 0]);
  group.add(waterfall({ x0: 10.9, z0: 9.45, x1: 12.3, z1: 9.45, y0: 11.4, y1: RIVER, dir: [0, 1] }, L, anim, low, ground, id));
  sparks(group, anim, [9.9, 12, 14.1].map((z) => [19.5, deck + 1.05, z, 16, 1.4, 0.6]), 0.11);
  lanternAt(21.2, deck, 8.9, ground); lanternAt(21.2, deck, 15.4, ground);

  // ---- 6 ふいごと煙突の塔 ----
  block(M.soot, 7, ground, 10.6, 6, 15.8, 20.6);
  block(M.pale, 7.4, 10.6, 11, 6.4, 15.8, 20.6);
  block(M.soot, 2.8, 11, 14.6, 2.8, 14.4, 19.4);
  for (let i = 0; i < 6; i++) P.add(M.tileB, cy(2.25 - i * 0.3, 2.55 - i * 0.3, 0.3, 4), 14.4, 14.72 + i * 0.27, 19.4, Math.PI / 4);
  P.add(M.soot, cy(0.62, 0.9, 6.5, 14), 14.2, 18, 19.2);
  for (const y of [17, 19, 21]) P.add(M.brick, cy(0.86 - (y - 17) * 0.045, 0.88 - (y - 17) * 0.045, 0.28, 16), 14.2, y, 19.2);
  P.add(M.fire, arch(1.3, 1.1), 15.82, 11.05, 19.4, [0, Math.PI / 2, 0]); P.add(M.hot, arch(0.7, 0.5), 15.84, 11.05, 19.4, [0, Math.PI / 2, 0]);
  P.add(M.pale, bx(0.4, 0.25, 2), 15.9, 13.1, 19.4);
  const bellows = [];
  const drop = (k) => { const q = new THREE.Shape(); q.moveTo(0, -0.14 * k); q.bezierCurveTo(0.9, -0.3 * k, 1.1 * k, -0.95 * k, 1.9 * k, -0.95 * k); q.absarc(1.9 * k, 0, 0.95 * k, -Math.PI / 2, Math.PI / 2); q.bezierCurveTo(1.1 * k, 0.95 * k, 0.9, 0.3 * k, 0, 0.14 * k); return new THREE.ExtrudeGeometry(q, { depth: 0.1, bevelEnabled: false, curveSegments: 12 }).rotateX(-Math.PI / 2); };
  for (const z of [18.4, 21.6]) {
    const x = 16.4, y = 11.5;
    P.add(M.iron, cy(0.1, 0.18, 1.2, 10), x - 0.45, y, z + (19.4 - z) * 0.15, [0, z < 19.4 ? -0.6 : 0.6, Math.PI / 2]);
    block(M.dark, 0.3, 11, y, 1.6, x + 2.2, z); block(M.dark, 0.3, 11, y, 0.5, x + 0.2, z);
    P.add(M.dark, drop(1), x, y, z);
    const parts = [1, 2, 3, 4, 5].map((i) => { const q = new Pile(), h = new THREE.Group(); if (i < 5) { q.add(M.leather, drop(i % 2 ? 0.9 : 1), 0, 0, 0, 0, [1, 2.2, 1]); } else { q.add(M.wood, drop(1.04), 0, 0, 0, 0, [1, 1.6, 1]); q.add(M.brass, sp(0.14, 8, 6), 1.9, 0.2, 0); q.add(M.dark, bx(0.9, 0.14, 0.18), 3.1, 0.14, 0); q.add(M.brass, tr(0.55, 0.05, 6, 24), 1.9, 0.17, 0, [Math.PI / 2, 0, 0]); } q.pour(h); h.position.set(x, y + 0.04, z); group.add(h); return h; });
    bellows.push(parts);
  }
  sparks(group, anim, [[14.2, 21.4, 19.2, 80, 4.5, 0.7], [16.1, 11.4, 19.4, 24, 2.2, 0.35]], 0.14);
  smoke(group, anim, [[14.2, 21.6, 19.2]], '#6c6274', 18, 2.4);
  lanternAt(19.9, 11, 17.4, ground); lanternAt(19.9, 11, 23.7, ground);

  // ---- 7 夕暮れの石橋と村の灯り（ゴール） ----
  const by = 7.6, bz = 29.5;
  const span = new THREE.Shape(); span.moveTo(-8, ground); span.lineTo(-8, by); span.lineTo(8, by); span.lineTo(8, ground);
  for (const x of [5.2, 0, -5.2]) { span.lineTo(x + 2.1, ground); span.lineTo(x + 2.1, 4.6); span.absarc(x, 4.6, 2.1, 0, Math.PI, false); span.lineTo(x - 2.1, ground); }
  const bg = new THREE.ExtrudeGeometry(span, { depth: 2.6, bevelEnabled: false, curveSegments: 20 }), bu = bg.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, bu.getX(i) / 4, bu.getY(i) / 4);
  P.add(M.pale, bg, 15.4, 0, bz - 1.3);
  for (const x of [5.2, 0, -5.2]) P.add(M.brick, tr(2.22, 0.16, 6, 28, Math.PI), 15.4 + x, 4.6, bz + 1.34);
  for (const s of [-1.2, 1.2]) { block(M.stone, 16, by, by + 0.6, 0.3, 15.4, bz + s); block(M.pale, 16.2, by + 0.6, by + 0.75, 0.42, 15.4, bz + s); }
  house(P, M, r, 19.6, RIVER + 1, 35.6, 3.4, 2.2, 2.5, M.tileR); boulder(P, M, r, 19.6, RIVER - 0.2, 35.6, 3.4, 1.3, 2.8);
  // 灯り。玉がゴールの池に入ると、橋の端から順に点く
  const chain = [[8, by + 0.75, bz + 1.2], [11, by + 0.75, bz + 1.2], [14, by + 0.75, bz + 1.2], [17, by + 0.75, bz + 1.2], [20, by + 0.75, bz + 1.2], [23, 8.4, 33.3], [26, 8.4, 33.5], [29, 8.4, 33.5], [32.4, 8.4, 33.4], [32.5, 8.4, 30], [32.5, 8.4, 26.4]];
  const lit = chain.map(([x, y, z]) => {
    const m = new THREE.MeshStandardMaterial({ color: '#2a1c10', emissive: lin('#ffc860'), emissiveIntensity: 0.15 }); m.userData.lit = true;
    P.add(M.dark, bx(0.16, 1.1, 0.16), x, y + 0.55, z); P.add(M.iron, cone(0.42, 0.34, 4), x, y + 1.82, z, Math.PI / 4);
    const box = new THREE.Mesh(bx(0.46, 0.55, 0.46), m); box.position.set(x, y + 1.37, z); group.add(box);
    const g = new THREE.SpriteMaterial({ map: tex('puff', 128), color: '#ffb040', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const o = new THREE.Sprite(g); o.position.set(x, y + 1.4, z); o.scale.setScalar(2.4); o.userData.fx = true; group.add(o);
    return { m, g };
  });
  anim.push((t, world) => {
    const z = world.ball.z;
    lit.forEach(({ m, g }, i) => { const k = Math.min(1, Math.max(0, (z - 24 - i * 0.3) * 2)); m.emissiveIntensity = 0.15 + k * 3.4; g.opacity = k * (0.75 + 0.08 * Math.sin(t * 3 + i)); });
  });
  // 池と水路の水がすべて集まる大滝
  const fall = (x0, x1, z, y0, y1) => group.add(waterfall({ x0, z0: z, x1, z1: z, y0, y1, dir: [0, 1] }, L, anim, low, ground, id));
  fall(24, 26.9, 25.04, 14.38, 8); fall(29.1, 32, 25.04, 14.38, 8);
  block(M.stone, 6.7, ground, 11, 1.5, 19.65, 24.3); block(M.pale, 6.9, 11, 11.25, 1.7, 19.65, 24.3);
  fall(16.6, 22.8, 25.5, 11.2, RIVER); fall(17.6, 21.6, 25.9, 11.2, RIVER);
  fall(12.2, 15.6, 24.2, 10.4, RIVER);
  // 滝の前にかかる虹
  const arcG = new THREE.RingGeometry(5.2, 6.5, 72, 7, 0, Math.PI), ap = arcG.attributes.position, ac = new Float32Array(ap.count * 3), hue = new THREE.Color();
  for (let i = 0; i < ap.count; i++) { const k = (Math.hypot(ap.getX(i), ap.getY(i)) - 5.2) / 1.3; hue.setHSL((1 - k) * 0.75, 1, 0.55).multiplyScalar(Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, k)))); ac.set([hue.r, hue.g, hue.b], i * 3); }
  arcG.setAttribute('color', new THREE.BufferAttribute(ac, 3));
  const arc = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); arc.userData.fx = true;
  const bow = new THREE.Mesh(arcG, arc); bow.position.set(21.5, 6.5, 27); bow.rotation.y = Math.PI / 4; bow.userData.fx = true; bow.userData.modern = true; group.add(bow);
  halo(group, anim, [[20, 12, 22, 9], [28, 13, 23, 8]], '#ffb850', 0.16);
  for (const [x, y, z, k, o] of [[7.4, 9.4, -0.6, 0.66, 0.34], [13.4, 11, 4.6, 0.55, 0.26]]) { const q = bow.clone(); q.material = arc.clone(); q.material.opacity = o; q.position.set(x, y, z); q.scale.setScalar(k); q.userData.fx = q.userData.modern = true; group.add(q); }
  // 川に流す灯籠
  const floats = [];
  const fl = new Pile(); fl.add(M.dark, bx(0.5, 0.08, 0.5), 0, 0.04, 0); fl.add(M.lamp, bx(0.3, 0.34, 0.3), 0, 0.25, 0); fl.add(M.tileR, bx(0.38, 0.05, 0.38), 0, 0.45, 0);
  const one = fl.pour(new THREE.Group(), false);
  for (const part of one.children) { const im = new THREE.InstancedMesh(part.geometry, part.material, 22); im.frustumCulled = false; group.add(im); floats.push(im); }
  const drift = Array.from({ length: 22 }, () => [r(), r(), r()]);

  // 池の隅に浮かぶ花灯籠と、ゴールの虹
  {
    const at0 = [[31.2, 13.83, 16.8], [31, 13.83, 22.8], [30.4, 13.83, 19.6], [24.7, 13.83, 16.7], [31.1, 8.03, 31.8], [24.9, 8.03, 31.6], [31.2, 8.03, 27.6], [24.8, 8.03, 28.2], [26.2, 8.03, 32.2], [29.8, 8.03, 32.3]];
    const q = new Pile(), pad = new Pile();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pad.add(M.ivy2, sp(0.2, 8, 5), Math.cos(a) * 0.25, 0.03, Math.sin(a) * 0.25, a, [1.2, 0.2, 0.9]); q.add(M.plaster, cone(0.09, 0.3, 5), Math.cos(a) * 0.14, 0.16, Math.sin(a) * 0.14, [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]); }
    q.add(M.lamp, sp(0.13, 8, 6), 0, 0.17, 0);
    const one = q.pour(new THREE.Group(), false); pad.pour(one, false);
    const ims = one.children.map((part) => { const im = new THREE.InstancedMesh(part.geometry, part.material, at0.length); im.frustumCulled = false; group.add(im); return im; }), o = new THREE.Object3D();
    anim.push((t) => {
      at0.forEach(([x, y, z], i) => { o.position.set(x + Math.sin(t * 0.5 + i) * 0.12, y + Math.sin(t * 1.7 + i * 2) * 0.02, z + Math.cos(t * 0.4 + i * 3) * 0.12); o.rotation.y = t * 0.15 + i; o.updateMatrix(); for (const im of ims) im.setMatrixAt(i, o.matrix); });
      for (const im of ims) im.instanceMatrix.needsUpdate = true;
    });
    const g = bow.clone(); g.material = arc.clone(); g.material.opacity = 0.42; g.position.set(26, 7.6, 30); g.scale.setScalar(0.74); g.userData.fx = g.userData.modern = true; group.add(g);
    halo(group, anim, [[28, 8.5, 29, 6]], '#ffd060', 0.2);
  }

  // ---- 橋を渡る村人、屋根の猫 ----
  const folk = [M.tileR, M.tileB, M.leather, M.ivy2].map((coat, i) => {
    const q = new Pile(); q.add(coat, cy(0.16, 0.36, 0.8, 10), 0, 0.4, 0); q.add(M.plaster, sp(0.21, 12, 8), 0, 0.98, 0); q.add(M.dark, cone(0.28, 0.24, 10), 0, 1.18, 0);
    q.add(M.dark, bx(0.05, 0.05, 0.5), 0.26, 0.72, 0.14); q.add(M.lamp, bx(0.16, 0.2, 0.16), 0.26, 0.56, 0.38);
    const o = q.pour(new THREE.Group()); group.add(o); return o;
  });
  const cat = (x, y, z, turn) => {
    const q = new Pile(); q.add(M.iron, sp(0.28), 0, 0.24, 0, 0, [1.25, 0.9, 1]); q.add(M.iron, sp(0.19), 0.34, 0.52, 0);
    for (const s of [-0.1, 0.1]) { q.add(M.iron, cone(0.07, 0.16, 4), 0.34, 0.73, s); q.add(M.lamp, sp(0.028, 6, 4), 0.51, 0.55, s * 0.7); }
    const o = q.pour(new THREE.Group()); o.position.set(x, y, z); o.rotation.y = turn; const tail = new THREE.Mesh(tr(0.28, 0.05, 6, 14, Math.PI), M.iron); tail.position.set(-0.55, 0.3, 0); o.add(tail); group.add(o); return tail;
  };
  const tails = [cat(3.4, 11.02, -3.4, -0.9), cat(15.8, 11.02, 22.8, 0.2)];

  // ---- 炉からあふれる鉄の滝。高台の右の端から川へ ----
  {
    const t = canvasTex(256, (g) => {
      const q = rng(41); g.fillStyle = '#ff5a06'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 110; i++) { const x = q() * 256, y = q() * 256, w = 4 + q() * 12, h = 20 + q() * 60; g.fillStyle = ['#ffd23a', '#fff6b8', '#c42a02', '#ff9a14'][i % 4]; for (const o of [-256, 0, 256]) { g.beginPath(); g.ellipse(x, y + o, w, h, 0, 0, TAU); g.fill(); } }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 4);
    const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(2.4, 2, 1.6), side: THREE.DoubleSide, fog: false });
    const rows = 24, v = [], uv = [], ix = [];
    for (let i = 0; i <= rows; i++) { const k = i / rows, x = 31.45 + k * 1.1, y = 17.27 - k * k * (17.27 - RIVER), w = 0.3 + 0.35 * k; v.push(x, y, -5.3 - w, x, y, -5.3 + w); uv.push(0, -k, 1, -k); if (i < rows) { const n = i * 2; ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const pour = new THREE.Mesh(g, m); pour.userData.fx = true; pour.userData.modern = true; group.add(pour);
    anim.push((time) => { t.offset.y = (time * 1.6) % 1; });
    P.add(M.soot, bx(3.4, 0.3, 0.9), 29.9, 17.02, -5.3); P.add(M.hot, bx(3.4, 0.08, 0.4), 29.9, 17.2, -5.3);
    for (const q of [-0.32, 0.32]) P.add(M.iron, bx(3.4, 0.28, 0.14), 29.9, 17.26, -5.3 + q);
    halo(group, anim, [[32, 14, -5.3, 4], [32.6, RIVER + 0.8, -5.3, 7]], '#ff6a10', 0.42);
  }
  // 高台の正面の吐き口から、溶けた鉄が二筋落ちる
  {
    const t = canvasTex(128, (g) => {
      const q = rng(57); g.fillStyle = '#ff6408'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 40; i++) { const x = q() * 128, y = q() * 128, w = 3 + q() * 8, h = 10 + q() * 34; g.fillStyle = ['#ffd23a', '#fff6b8', '#c42a02', '#ffa018'][i % 4]; for (const o of [-128, 0, 128]) { g.beginPath(); g.ellipse(x, y + o, w, h, 0, 0, TAU); g.fill(); } }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(2.3, 1.8, 1.4), side: THREE.DoubleSide, fog: false });
    for (const x of [24.6, 30.4]) {
      const rows = 20, v = [], uv = [], ix = [];
      for (let i = 0; i <= rows; i++) { const k = i / rows, y = 16.35 - k * k * (16.35 - RIVER), z = 1.3 + k * 0.9, w = 0.2 + 0.24 * k; v.push(x - w, y, z, x + w, y, z); uv.push(0, -k * 4, 1, -k * 4); if (i < rows) { const n = i * 2; ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const o = new THREE.Mesh(g, m); o.userData.fx = o.userData.modern = true; group.add(o);
      P.add(M.brass, bx(0.8, 0.5, 0.4), x, 16.5, 1.18); P.add(M.hot, bx(0.5, 0.14, 0.1), x, 16.38, 1.4);
      halo(group, anim, [[x, RIVER + 0.8, 2.4, 5]], '#ff6a10', 0.36);
    }
    anim.push((time) => { t.offset.y = (time * 1.5) % 1; });
  }
  {
    const face = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.1, 0.25), fog: false }), arm = new THREE.Group();
    const parts = [-0.54, 0.54].map((s) => cy(0.3, 0.3, 0.07, 14).clone().rotateX(Math.PI / 2).translate(0, -2.35, s));
    parts.push(tr(0.45, 0.06, 6, 28).clone().translate(0, -2.35, 0)); arm.add(new THREE.Mesh(mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)), face));
    arm.position.set(28, 19.7, -2); arm.traverse((o) => { o.userData.fx = o.userData.modern = true; }); group.add(arm);
    const T = window.Katamuki.STRIKE_TIME;
    let hit = null;
    anim.push((t, world) => {
      hit ||= (world.gears || world.level.gears || world.level.movers).find((q) => q.type === 'striker');
      const a = world.t - (hit ? hit.hit : -99);
      let q = 1.25 + Math.sin(t * 1.4) * 0.025;
      if (a >= 0 && a < T) q = 1.25 - 0.95 * (a / T) ** 2;
      else if (a >= 0 && a < 0.36) q = 0.3 - 1.05 * Math.sin((a - T) / (0.36 - T) * Math.PI / 2);
      else if (a >= 0 && a < 1.9) { const k = (a - 0.36) / 1.54; q = -0.75 + 2 * k * k * (3 - 2 * k); }
      arm.rotation.x = q;
    });
  }
  // 滝つぼのしぶき。粒が弧を描いて跳ねる
  {
    const at0 = [[12, 16, 4.0, 11.8, 46], [24, 26.9, 26.6, 8, 40], [29.1, 32, 26.6, 8, 40], [27, 29, 26.6, 8, 26], [5.25, 5.95, 4.5, 11.8, 12], [10.9, 12.3, 10.6, RIVER, 16], [16.6, 22.8, 27.4, RIVER, 40], [7.8, 8.6, 0.4, RIVER, 12], [18.9, 19.9, 19.4, RIVER, 14], [13.6, 14.4, -3.6, 14.6, 14], [7.7, 8.7, -2.0, 13.9, 26], [7.4, 9.2, -1.6, 10.4, 16]];
    const list = at0.flatMap(([x0, x1, z, y, n]) => Array.from({ length: n }, () => [x0 + (x1 - x0) * r(), y, z + (r() - 0.5) * 0.4, (r() - 0.5) * 1.6, 2 + r() * 3.2, (r() - 0.25) * 1.8, r(), 0.5 + r() ** 3]));
    const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.95, 2.1) }), list.length), mx = new THREE.Matrix4();
    im.frustumCulled = false; im.userData.fx = true; group.add(im);
    anim.push((t) => {
      list.forEach(([x, y, z, vx, vy, vz, ph, size], i) => { const q = ((t * 1.5 + ph) % 1) * 0.66, k = size * (1 - q); mx.makeScale(k, k, k).setPosition(x + vx * q, y + vy * q - 7 * q * q, z + vz * q); im.setMatrixAt(i, mx); });
      im.instanceMatrix.needsUpdate = true;
    });
    halo(group, anim, [[8.3, 10.6, -1.4, 2.6], [14, 12.1, 4.1, 3.4], [25.5, 8.4, 26.8, 3.2], [30.5, 8.4, 26.8, 3.2]], '#a8f0ff', 0.2);
  }
  // 玉が水を切るしぶき、ばねと打ち出し槌のはじける光
  {
    const burst = (color, n, size, up, out, life) => {
      const seed = Array.from({ length: n }, () => [r() * TAU, 0.3 + r() * out, up * (0.4 + r() * 0.8), 0.5 + r()]);
      const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(size, 0), new THREE.MeshBasicMaterial({ color, fog: false }), n), mx = new THREE.Matrix4(), from = new THREE.Vector3();
      let since = -9;
      im.frustumCulled = false; im.userData.fx = true; group.add(im);
      return {
        go(t, x, y, z) { since = t; from.set(x, y, z); },
        step(t) {
          const age = t - since, live = age >= 0 && age < life; im.visible = live;
          seed.forEach(([a, v, w, k0], i) => { const q = Math.min(age, life), k = live ? k0 * (1 - q / life) : 0; mx.makeScale(k, k, k).setPosition(from.x + Math.cos(a) * v * q, from.y + w * q - 6 * q * q, from.z + Math.sin(a) * v * q); im.setMatrixAt(i, mx); });
          im.instanceMatrix.needsUpdate = true;
        },
      };
    };
    const splash = burst(new THREE.Color(1.7, 2.1, 2.3), 70, 0.11, 5.5, 2.6, 0.7), wake = burst(new THREE.Color(1.5, 1.9, 2.1), 24, 0.075, 2.8, 1.4, 0.4);
    const boing = burst(new THREE.Color(5, 3, 0.7), 80, 0.13, 6, 3.6, 0.8), bang = burst(new THREE.Color(5, 1.8, 0.3), 90, 0.13, 6.5, 4, 0.8);
    const ring = (x, y, z, color) => {
      const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), l = [0, 1].map(() => { const o = new THREE.Mesh(tr(1, 0.05, 4, 32), m); o.rotation.x = Math.PI / 2; o.userData.fx = true; o.userData.modern = true; group.add(o); return o; });
      anim.push((t) => l.forEach((o, i) => { const k = (t * 0.7 + i / 2) % 1; o.position.set(x, y + k * 0.9, z); o.scale.setScalar(1.25 - k * 0.55); o.scale.z = 1 - k; }));
    };
    ring(22, 12.05, 2.6, '#c08820'); ring(28, 17.05, -2, '#b04808');
    halo(group, anim, [[22, 12.3, 2.6, 2.6]], '#ffc040', 0.3); halo(group, anim, [[28, 17.4, -2, 2.6]], '#ff6a10', 0.3);
    let wet = false, last = -9, sprung = false, struck = false, before = 0;
    anim.push((t, world) => {
      const b = world.ball, sp2 = Math.hypot(b.vx, b.vz), here = !!b.pool && b.wet > 0 && !b.dead;
      if (t < last - 0.5) last = -9;
      if (here && !wet && b.vy < -1.2) splash.go(t, b.x, b.y - 0.2, b.z); else if (here && sp2 > 1.2 && t - last > 0.2) { wake.go(t, b.x, b.y + 0.05, b.z); last = t; }
      const onSpring = Math.hypot(b.x - 22, b.z - 2.6) < 1.6 && b.vy > 4, onStriker = Math.hypot(b.x - 28, b.z + 2) < 1.8 && sp2 > 6 && sp2 - before > 2;
      if (onSpring && !sprung) boing.go(t, 22, 12.3, 2.6); if (onStriker && !struck) bang.go(t, 28, 17.5, -2);
      wet = here; sprung = onSpring; struck = onStriker; before = sp2;
      for (const q of [splash, wake, boing, bang]) q.step(t);
    });
  }
  halo(group, anim, blows.map((z) => [21.9, 14.6, z, 2.4]), '#ff6a10', 0.5);

  // 朝日を受ける水辺の花
  {
    const beds = [[-3.5, -6, 6, 2.6], [-6, 6, 4.5, 2], [1.5, -5, 5, 1.7], [-4, 0, 0.9, 3.4], [1, 13, 0.9, 3], [-2, -10, 9, 3], [9, 17.5, 0.9, 3.2], [6, 27, 0.9, 2.8]], cols = ['#ffe25a', '#ff7aa8', '#ffffff', '#ff9a3a', '#c89aff'];
    const n = beds.length * 70, im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: lin('#383020') }), n), o = new THREE.Object3D(), c = new THREE.Color();
    let i = 0;
    for (const [x, z, sy, w] of beds) for (let k = 0; k < 70; k++, i++) {
      const u = r() * TAU, d = Math.sqrt(r()) * w * 0.8, house = sy < 1;
      o.position.set(x + Math.cos(u) * d, house ? RIVER + 0.75 + r() * 0.1 : RIVER + sy * Math.sqrt(Math.max(0.1, 1 - (d / w) ** 2)) * 1.04, z + Math.sin(u) * d); o.scale.set(1, 0.55, 1).multiplyScalar(0.7 + r() * 0.8); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(cols[(k >> 3) % 5]));
    }
    im.receiveShadow = true; group.add(im);
  }

  // ---- 川霧 ----
  const mist = new THREE.MeshBasicMaterial({ map: tex('puff', 128), color: '#7fb4c8', transparent: true, opacity: 0.11, depthWrite: false }); mist.userData.fx = true;
  const fogs = Array.from({ length: 44 }, () => {
    const q = new THREE.Mesh(sheet('quad', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mist), x = -30 + r() * 75, z = -30 + r() * 70;
    q.position.set(x, RIVER + 0.5 + r() * 1.2, z); q.scale.set(5 + r() * 9, 1, 3 + r() * 5); q.userData.fx = true; q.userData.x = x; group.add(q); return q;
  });

  // ---- 川の蛍 ----
  const nf = 90, fp = new Float32Array(nf * 3), fg = new THREE.BufferGeometry(), fs = Array.from({ length: nf }, (_, i) => (i < 50 ? [-8 + r() * 22, 8 + r() * 7, -8 + r() * 24] : [8 + r() * 30, 4 + r() * 6, 24 + r() * 16]));
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const flies = new THREE.Points(fg, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 3.2, 0.7), size: 0.13, map: tex('puff', 128), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flies.userData.fx = true; flies.frustumCulled = false; group.add(flies);

  // わらの床の縁のふくらみ。手すりの外側に束ねて積む
  const hay = phys({ map: straws(), bumpMap: straws(), bumpScale: 3, color: '#f2dfa0', roughness: 0.9, emissive: lin('#1e1808') });
  for (const x of [23.62, 32.38]) for (let z = 9.4; z < 16; z += 0.82) {
    const y = 13.86 + r() * 0.08;
    P.add(hay, sp(0.34), x, y, z, [0, r() * TAU, 0], [0.9 + r() * 0.2, 0.62 + r() * 0.16, 1.45]);
    for (let k = 0; k < 4; k++) P.add(hay, bx(0.035, 0.03, 0.5 + r() * 0.4), x + (r() - 0.5) * 0.4, y + 0.14 + r() * 0.1, z + (r() - 0.5) * 0.6, [(r() - 0.5) * 0.5, (r() - 0.5) * 1.6, 0]);
  }
  P.pour(group); Far.pour(group, false);
  const leaf = phys({ vertexColors: true, roughness: 0.85, sheen: 0.7, sheenColor: lin('#7fd0c0') }), o = new THREE.Object3D(), tint = new THREE.Color();
  trees.forEach((q, i) => { q.push(i * 2.4, [0.85 + r() * 0.5, 0.9 + r() * 0.3, 0.8 + r() * 0.3]); });
  for (const far of [false, true]) {
    const list = trees.filter(([x, , z]) => (near(x, z)[0] > 9) === far), im = new THREE.InstancedMesh(far ? fir(4, 7) : fir(6, 9), leaf, list.length);
    list.forEach(([x, y, z, s, turn, c], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = turn; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, tint.setRGB(...c)); });
    im.castShadow = !far; im.receiveShadow = true; group.add(im);
  }

  const at = new THREE.Object3D();
  anim.push((t) => {
    fogs.forEach((q, i) => { q.position.x = q.userData.x + Math.sin(t * 0.07 + i) * 2.5; });
    folk.forEach((o, i) => { const k = (t * 0.035 + i * 0.27) % 2, u = k < 1 ? k : 2 - k; o.position.set(8.5 + u * 13, by + Math.abs(Math.sin(t * 5 + i)) * 0.07, bz + (i % 2 ? 0.5 : -0.5)); o.rotation.y = k < 1 ? 0 : Math.PI; });
    tails.forEach((q, i) => { q.rotation.z = -0.9 + Math.sin(t * 1.6 + i * 2) * 0.5; });
    MT.value = t; w0.rotation.z = -t * 0.8; w1.rotation.z = -t * 0.7; w2.rotation.z = -t * 0.9; w3.rotation.z = -t * 0.8; shaft.rotation.z = -t * 2.2;
    puffers.forEach(([a, b], i) => { const k = 0.7 + 0.3 * Math.sin(t * 2.1 + i * Math.PI); a.scale.y = k; b.position.y = 17.2 + 1.2 * k; });
    for (let i = 0; i < 3; i++) {
      const k = ((t * 2.2 + i * 1.05) / Math.PI) % 1, age = k * Math.PI / 2.2;
      hammers[i].rotation.z = k < 0.85 ? (k / 0.85) * 0.42 : 0.42 * (1 - (k - 0.85) / 0.15);
      flash[i].opacity = Math.max(0, 1 - age * 2.6);
      for (let j = 0; j < HB; j++) {
        const n = i * HB + j, [a, v, up] = hs[n], q = Math.min(age, 0.75), d = 0.55 + v * q, k2 = age < 0.75 ? 1 - q : 0;
        mx.makeScale(k2, k2, k2).setPosition(22.3 + Math.cos(a) * d, 14.45 + (up + 1) * q - 6 * q * q, blows[i] + Math.sin(a) * d);
        blowFx.setMatrixAt(n, mx);
      }
    }
    blowFx.instanceMatrix.needsUpdate = true;
    bellows.forEach((l, i) => { const a = 0.22 + 0.17 * Math.sin(t * 2.1 + i * Math.PI); l.forEach((q, k) => { q.rotation.z = a * (k + 1) / 5; }); });
    M.fire.emissiveIntensity = 1.6 + Math.sin(t * 2.1) * 0.35 + Math.sin(t * 17) * 0.15; M.fire.emissiveMap.offset.x = 0.5 + Math.sin(t * 6.3) * 0.02; M.hot.emissiveIntensity = 3 + Math.sin(t * 2.1) * 0.7;
    bell.rotation.x = Math.sin(t * 1.2) * 0.12;
    for (let i = 0; i < nf; i++) { const s = fs[i]; fp[i * 3] = s[0] + Math.sin(t * 0.5 + i) * 0.8; fp[i * 3 + 1] = s[1] + Math.sin(t * 0.9 + i * 2) * 0.5; fp[i * 3 + 2] = s[2] + Math.cos(t * 0.4 + i * 3) * 0.8; }
    fg.attributes.position.needsUpdate = true;
    for (let i = 0; i < 22; i++) {
      const s = drift[i], k = (s[0] + t * 0.008) % 1;
      at.position.set(i < 14 ? 4 + s[1] * 20 + Math.sin(t * 0.3 + i) * 0.4 : 34 + s[1] * 8, RIVER + 0.02 + Math.sin(t * 1.5 + i) * 0.03, i < 14 ? 24 + k * 22 : -10 + k * 50); at.rotation.y = s[2] * 6 + t * 0.1; at.updateMatrix();
      for (const f of floats) { f.setMatrixAt(i, at.matrix); f.instanceMatrix.needsUpdate = true; }
    }
  });
}

// 水の中で回る、水車の羽の付いた丸太
function paddle(m, { anim }) {
  const M = materials(), o = new THREE.Group(), p = new Pile();
  p.add(M.wood, bx(m.len * 2, 0.3, 0.24), 0, 0, 0);
  for (const s of [-1, 1]) {
    for (const k of [0.45, 0.72, 0.98]) p.add(M.dark, bx(0.08, 0.62, 0.34), s * m.len * k, -0.08, 0);
    p.add(M.brass, cy(0.19, 0.19, 0.38), s * m.len, 0, 0); p.add(M.iron, tr(0.22, 0.04, 6, 16), s * m.len * 0.25, 0, 0, [0, Math.PI / 2, 0]);
  }
  p.add(M.iron, cy(0.38, 0.44, 0.62, 20), 0, 0, 0); p.add(M.brass, tr(0.4, 0.05, 6, 28), 0, 0.3, 0, [Math.PI / 2, 0, 0]); p.add(M.brass, sp(0.2), 0, 0.34, 0);
  p.pour(o); o.position.set(m.x, m.y + 0.3, m.z); anim.push(() => { o.rotation.y = m.yaw; });
  return o;
}

// 場所ごとの空と光。順に 水源の朝もや、滝の池、大炉、夕暮れの作業場、月の水車の池、夜明けの石橋
const air = (haze, deep, sky, sun, power, fill, cloud, glint, mist = 0.3) => ({ haze, deep, sky, sun, fill, cloud, glint, power, mist });
const AIRS = [
  air('#d4dcc4', '#64948c', '#fff6dc', '#ffcc80', 6, '#fff0d8', '#f4f4e4', '#ffe4b0', 0.55),
  air('#3c6a86', '#144e5e', '#a0d4e4', '#ffdcb8', 2.9, '#90c8ff', '#a4d0e0', '#8ce0ff'),
  air('#2a2a5c', '#10183c', '#ff9a58', '#ffcc9c', 3.5, '#98a0f0', '#7a68a8', '#ff9a30'),
  air('#94607a', '#382a4c', '#ffa878', '#ffc080', 3.2, '#ffc890', '#e094a0', '#ffa860'),
  air('#2c4a84', '#0e345e', '#88b0ff', '#c4d4ff', 2.4, '#80b0ff', '#7494d8', '#b4ccff'),
  air('#ffc870', '#2c8c90', '#ffe4a0', '#ffd478', 5.2, '#ffe8b8', '#ffdca0', '#ffd050', 0.42),
];
const airAt = (x, z) => AIRS[z > 24.5 ? 5 : z > 16.5 ? 4 : z > 8 ? 3 : x > 18.5 ? 2 : x > 10.5 ? 1 : 0];
const now = air(...['haze', 'deep', 'sky', 'sun'].map(() => new THREE.Color()), 3.1, ...['fill', 'cloud', 'glint'].map(() => new THREE.Color()));
const want = new THREE.Color();
let scenery = null, first = true;

export default {
  retro: true, ground: 1.5, skirt: Infinity,
  floor: { main: ['#b6b8b4', '#999e9a'], bed: ['#7f9a92', '#748e88'], wall: ['#b4b2a6', '#a2a298'], straw: ['#e0e4e8', '#c4c8cc'] },
  trim: { color: '#e8d4a8', roughness: 0.45, clearcoat: 0.6 },
  rail: { color: '#8a5634', roughness: 0.55, map: tex('wood'), clearcoat: 0.4 },
  mat(name) {
    if (name === 'straw') return world(phys({ vertexColors: true, map: straws(), bumpMap: straws(), bumpScale: 4, roughness: 0.82, emissive: lin('#1e1c10') }), { key: 'straw' });
    if (name === 'bed') return world(phys({ vertexColors: true, map: tex('pebble'), bumpMap: tex('pebble'), bumpScale: 3, roughness: 0.35, clearcoat: 0.7 }), { moss: 0.35, key: 'bed' });
    const t = name === 'wall' ? blocks() : flags();
    return world(phys({ vertexColors: true, map: t, bumpMap: t, bumpScale: 3.5, roughness: 0.7, clearcoat: 0.15 }), { moss: name === 'wall' ? 0.9 : 0.25, forge: name === 'main', key: name });
  },
  side() {
    return world(phys({ map: blocks(), bumpMap: blocks(), bumpScale: 5, color: '#c2bcb0', roughness: 0.85, side: THREE.DoubleSide }), { moss: 0.8, wet: 1, heat: 0.22, key: 'side' });
  },
  sky, build,
  mover(m, kit) { return m.type === 'arm' ? paddle(m, kit) : null; },
  mood(t, w, { sun, fill, haze, scene, dust, ball, dt }) {
    if (!scene.fog) { sun.color.set('#ffd4a4'); sun.intensity = 3.1; return; }
    const to = airAt(ball.position.x, ball.position.z), k = first ? 1 : Math.min(1, dt * 1.8);
    first = false;
    for (const key of ['haze', 'deep', 'sky', 'sun', 'fill', 'cloud', 'glint']) now[key].lerp(want.set(to[key]), k);
    now.power += (to.power - now.power) * k; now.mist += (to.mist - now.mist) * k;
    haze.color.copy(now.haze); haze.near = 6; haze.far = 33;
    sun.color.copy(now.sun); sun.intensity = now.power;
    fill.intensity = 0.95; fill.color.copy(now.fill); fill.groundColor.set('#1a2236');
    dust.material.color.copy(now.glint);
    if (!scenery) return;
    scenery.water.deep.value.copy(now.deep); scenery.water.sky.value.copy(now.sky);
    scenery.cloud.color.copy(now.cloud); scenery.cloud.opacity = now.mist; scenery.glint.color.copy(now.glint);
  },
};
