// 「水の上の人形しばい」の見た目。朝の村の池から、夕方の舞台、幕の裏の水の下、金の竜の夜へ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, WATER = -0.6, SURF = 9.4;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const O = new THREE.Object3D(), C = new THREE.Color();
const stage = () => globalThis.KatamukiStages.find((s) => s.id === 'suijou');

// ───── 形の小道具
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
// 素材の種類。0 草木 1 木 2 土 3 布 4 石 5 毛皮 6 藁と竹。塗り色から決め、違う所だけ tag で直す
const HSL = {};
const SKINC = new THREE.Color('#e8b48c');
const kindOf = (c) => { const { h, s, l } = c.getHSL(HSL); return c.equals(SKINC) ? 0 : l < 0.08 ? 0 : s < 0.22 ? 4 : h < 0.05 || h > 0.45 ? 3 : h < 0.17 ? (l < 0.56 ? 1 : 6) : 0; };
const tag = (p, from, k) => p.slice(from).forEach((g) => g.attributes.kind.array.fill(k));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3), k = new Float32Array(A.count);
  for (let i = 0; i < A.count; i++) { C.set(f(A.getX(i), A.getY(i), A.getZ(i))); C.toArray(a, i * 3); k[i] = kindOf(C); }
  q.setAttribute('kind', new THREE.BufferAttribute(k, 1));
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.count * 2), 2));
  return q;
};
const at = (g, c, p, r, s) => paintBy(g, () => c).applyMatrix4(place(p, r, s));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 7) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = r < 0.12 ? 7 : r < 0.25 ? 9 : 12, b = r < 0.12 ? 5 : r < 0.25 ? 7 : 9) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 6) => new THREE.ConeGeometry(r, h, k);
const torus = (r, t, a = 20, arc = TAU, k = 6) => new THREE.TorusGeometry(r, t, k, a, arc);
const loft = (f, nu, nv, ru = 4, rv = 1) => {
  const P = [], U = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu * ru, j / nv * rv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
};
// 2 点を結ぶ棒
const stick = (a, b, r, c, k = 6) => {
  const d = V3(...b).sub(V3(...a)), g = pole(r, r, d.length(), k);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
  return paintBy(g, () => c).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};
// 根元が太く先がとがる葉
const blade = (a, b, r, c) => {
  const d = V3(...b).sub(V3(...a)), g = new THREE.CylinderGeometry(0, r, d.length(), 3, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
  return paintBy(g, () => c).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};
const tube = (pts, rad, nu = 24, nv = 8, ru = 4, rv = 1) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), F = curve.computeFrenetFrames(nu, false), q = V3(0, 0, 0);
  return loft((u, v) => { const i = Math.round(u * nu), a = v * TAU, r = rad(u); curve.getPointAt(u, q).addScaledVector(F.normals[i], Math.cos(a) * r).addScaledVector(F.binormals[i], Math.sin(a) * r); return [q.x, q.y, q.z]; }, nu, nv, ru, rv);
};
const made = {};
const once = (k, f) => (made[k] ||= f());
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
// 色のむら、粗さのむら、細かい凹凸を位置から作る
const GRAIN = `
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
// 色の倍率, 高さ, 粗さの増減
vec3 grain(float k,vec3 p){
  float big=vn(p*1.3)-.5,mid=vn(p*4.5)-.5,fine=vn(p*13.)-.5;
  if(k<.5)return vec3(1.+.45*mid+.35*fine+.25*big,mid+fine,.1);
  if(k<1.5){float l=fract(p.y*3.1+vn(p*vec3(1.1,.4,1.1))*.6),seam=smoothstep(0.,.09,l)*smoothstep(1.,.91,l),g=vn(p*vec3(2.4,24.,2.4))-.5;
    return vec3((1.+.55*g+.45*big+.2*fine)*mix(.45,1.,seam),seam+g*.5,big*.6+g*.3);}
  if(k<2.5)return vec3(1.+.7*mid+.45*fine+.4*big,mid*1.6+fine,.15);
  if(k<3.5){float w=sin(p.y*34.)*sin((p.x+p.z)*34.);return vec3(1.+.09*w+.45*big+.2*mid+.14*fine,w*.14+big,.12+big*.3);}
  if(k<4.5)return vec3(1.+.4*mid+.45*fine+.3*big,mid+fine*.7,mid*.4);
  if(k<5.5){float wr=(1.-smoothstep(0.,.14,abs(fract(p.z*3.4+p.y*1.2+vn(p*2.1)*1.9)-.5)))*smoothstep(.38,.62,vn(p*1.7+3.));
    return vec3((1.+.4*big+.35*mid+.3*fine)*(1.-.34*wr),mid*.7+fine*.6-wr*.9,-.05+wr*.3+big*.5);}
  float t=vn(p*vec3(19.,3.,19.))-.5;return vec3(1.+.65*t+.35*big,t,t*.4);
}`;
const grained = (m, lacquer) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float kind;flat varying float vKind;varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind=kind;vObj=position;');
    sh.fragmentShader = 'flat varying float vKind;varying vec3 vObj;\n' + GRAIN + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gr=grain(vKind,vObj);
      ${lacquer ? `// 漆。塗り重ねのむら、細いひび、はげた所は下塗りの朱と木が出る
      float bg=vn(vObj*2.2)-.5,cv=vn(vObj*6.)*.7+vn(vObj*17.)*.3;
      float pale=smoothstep(.2,.55,diffuseColor.g);
      float ring=smoothstep(.69,.73,cv)*max(0.,1.-pale*1.5),chip=smoothstep(.735,.77,cv)*max(0.,1.-pale*1.5);
      float crack=(1.-smoothstep(.004,.022,abs(vn(vObj*7.5+11.)-.5)))*smoothstep(.45,.68,vn(vObj*2.6+5.));
      float brush=vn(vec3(vObj.x*26.,vObj.y*3.,vObj.z*26.))-.5;
      gr=vec3(1.+(.4*bg+.16*brush)*(1.-pale*.55)-crack*.4,bg*.5-chip*.4-crack*.5+brush*.12,chip*.45+bg*.2-.05);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.07,.02),ring*.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.1,.04),chip*.8);` : ''}
      diffuseColor.rgb*=clamp(gr.x,.35,1.5);
      // 水ぎわの汚れ
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.4,.5,.34),smoothstep(.42,.05,abs(vObj.y+.42+(vn(vObj*3.)-.5)*.35)));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gr.z,.08,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(gr.y)*r1+dFdy(gr.y)*r2)*.07); }`);
  };
  m.customProgramCacheKey = () => 'suijou-grain' + (lacquer ? 'L' : '');
  return m;
};
const paint = () => once('paint', () => grained(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })));
// 漆のつや
const gloss = () => once('gloss', () => grained(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.14, side: THREE.DoubleSide }), true));
// ぬれた肌と岩
const wet = () => once('wet', () => grained(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, clearcoat: 0.55, clearcoatRoughness: 0.22, side: THREE.DoubleSide })));
const hideM = () => once('hide', () => grained(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.66, clearcoat: 0.3, clearcoatRoughness: 0.3, side: THREE.DoubleSide })));
const brassM = () => once('brass', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.6, emissive: '#5a3400', emissiveIntensity: 0.45, side: THREE.DoubleSide }));
const goldM = () => once('gold', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.55, map: scaleTex(), emissive: '#5a3000', emissiveIntensity: 0.35, side: THREE.DoubleSide }));
const solid = (parts, mat) => { const o = new THREE.Mesh(mergeGeometries(parts), mat || paint()); o.castShadow = o.receiveShadow = true; return o; };

// ───── 絵。4 マスで 1 枚
const around = (s, f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) f(ox, oy); };
const dabs = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, q = a + r() * r() * b, t = r() * 3; g.fillStyle = cols[(r() * cols.length) | 0]; around(s, (ox, oy) => { g.beginPath(); g.ellipse(x + ox, y + oy, q, q * 0.6, t, 0, TAU); g.fill(); }); } };
const draw = {
  earth(g, s, r) {
    g.fillStyle = '#c8a06c'; g.fillRect(0, 0, s, s); dabs(g, s, r, 700, ['#b98e5c', '#d8b480', '#a47c50'], 2, 9);
    dabs(g, s, r, 26, ['#e8d0a0', '#8c7c66'], 6, 10);
    for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s; g.strokeStyle = r() < 0.5 ? '#6f9a3c' : '#8ab44a'; g.lineWidth = 2.5; around(s, (ox, oy) => { for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + k * 3, y + oy - 9, x + ox + k * 7, y + oy - 12 - r() * 4); g.stroke(); } }); }
  },
  brick(g, s, r) {
    g.fillStyle = '#8a5a44'; g.fillRect(0, 0, s, s);
    const h = s / 8, w = s / 4;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { g.fillStyle = ['#d8845c', '#c8704c', '#e09468', '#bc6c50'][(r() * 4) | 0]; g.fillRect(i * w + (j % 2) * w / 2 + 3, j * h + 3, w - 6, h - 6); }
    dabs(g, s, r, 240, ['rgba(90,50,30,.35)', 'rgba(255,220,180,.3)', 'rgba(80,120,50,.3)'], 1, 6);
  },
  lacquer(g, s, r) {
    g.fillStyle = '#841e14'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) {
      const x = i * s / 4; g.fillStyle = ['#8e2216', '#741a10', '#98301a', '#801e14'][i]; g.fillRect(x, 0, s / 4, s);
      // 漆の下に透ける木目。節のまわりは流れが曲がる
      const ky = r() * s, kx = x + 30 + r() * 68;
      for (let k = 0; k < 19; k++) {
        const gx = x + 8 + k * 6.3 + r() * 3, ph = r() * TAU;
        g.strokeStyle = k % 3 ? 'rgba(36,4,0,.34)' : 'rgba(255,140,70,.22)'; g.lineWidth = 0.8 + r() * 1.8; g.beginPath();
        for (let y = 0; y <= s; y += 8) { const d = gx - kx, q = Math.exp(-(((y - ky) / 40) ** 2)) * 17 * Math.sign(d) * Math.exp(-Math.abs(d) / 30); const px = gx + Math.sin(y / s * TAU * 2 + ph) * 2.6 + q; y ? g.lineTo(px, y) : g.moveTo(px, y); }
        g.stroke();
      }
      g.strokeStyle = 'rgba(30,2,0,.55)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(kx, ky, 2 + k * 3, 6 + k * 7, 0, 0, TAU); g.stroke(); }
      g.fillStyle = '#200604'; g.fillRect(x, 0, 4, s); g.fillStyle = 'rgba(255,170,110,.55)'; g.fillRect(x + 4, 0, 2.5, s);
      g.fillStyle = '#3a0c06'; const cut = r() * s; g.fillRect(x, cut, s / 4, 3); g.fillStyle = 'rgba(255,170,110,.4)'; g.fillRect(x, cut + 3, s / 4, 2);
    }
    // 艶に映る灯り。縦に伸びて、ふちがゆれる
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, q] of [[s * 0.18, s * 0.62, 1], [s * 0.66, s * 0.2, 0.8], [s * 0.9, s * 0.8, 0.6]]) {
      for (let i = -15; i <= 15; i++) { const f = 1 - Math.abs(i) / 16, w = (8 + 30 * f) * q * (0.6 + r() * 0.5), px = x + Math.sin(i * 0.9) * 4; const gr = g.createLinearGradient(px - w, 0, px + w, 0); gr.addColorStop(0, 'rgba(255,150,60,0)'); gr.addColorStop(0.5, `rgba(255,170,80,${0.34 * f * f})`); gr.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gr; g.fillRect(px - w, y + i * 7, w * 2, 4.5); }
    }
    g.globalCompositeOperation = 'source-over';
    // 金の蓮と流水。下に影を置いて盛り上げる
    for (const [col, off, lw] of [['rgba(30,4,0,.7)', 3, 6], ['#f4bc44', 0, 4.5], ['#fff0b0', -1.2, 1.3]]) {
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw;
      for (const [cx, cy] of [[s / 4, s / 4], [s * 3 / 4, s * 3 / 4]]) { for (let k = 0; k < 8; k++) { g.save(); g.translate(cx + off, cy + off); g.rotate(k * TAU / 8); g.beginPath(); g.ellipse(0, -27, 9, 22, 0, 0, TAU); g.stroke(); g.restore(); } g.beginPath(); g.arc(cx + off, cy + off, off < 0 ? 4 : 10, 0, TAU); g.fill(); }
      for (const [cx, cy] of [[s * 3 / 4, s / 4], [s / 4, s * 3 / 4]]) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx - 24 + k * 24 + off, cy + off, 16, Math.PI * (k % 2 ? 0 : 1), Math.PI * (k % 2 ? 1 : 2)); g.stroke(); }
    }
    g.strokeStyle = 'rgba(255,200,160,.25)'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 26, y + r() * 9 - 4); g.stroke(); }
  },
  bed(g, s, r) {
    g.fillStyle = '#2c5448'; g.fillRect(0, 0, s, s); dabs(g, s, r, 900, ['#3c685a', '#22443c', '#647c60', '#8c8c6c'], 1.5, 6);
    // 丸い石。右下に影、左上に光
    const stone = (x, y, rx, ry, a, c) => around(s, (ox, oy) => {
      const px = x + ox, py = y + oy;
      g.fillStyle = 'rgba(4,22,20,.55)'; g.beginPath(); g.ellipse(px + 5, py + 7, rx + 2, ry + 2, a, 0, TAU); g.fill();
      const q = g.createRadialGradient(px - rx * 0.35, py - ry * 0.45, 2, px, py, rx * 1.15); q.addColorStop(0, c[0]); q.addColorStop(0.65, c[1]); q.addColorStop(1, c[2]); g.fillStyle = q; g.beginPath(); g.ellipse(px, py, rx, ry, a, 0, TAU); g.fill();
    });
    const COL = [['#c4ccb0', '#7c9480', '#3c5c54'], ['#b0c4bc', '#5c847c', '#2c4c4c'], ['#d0c49c', '#948c68', '#4c5040'], ['#9cb8a0', '#4c7860', '#244838']];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) stone((i + (j % 2) * 0.5 + r() * 0.4) * s / 4, (j + r() * 0.4) * s / 4, 34 + r() * 30, 28 + r() * 22, r() * 3, COL[(r() * 4) | 0]);
    for (let i = 0; i < 46; i++) stone(r() * s, r() * s, 6 + r() * 12, 5 + r() * 9, r() * 3, COL[(r() * 4) | 0]);
    dabs(g, s, r, 500, ['rgba(20,48,36,.5)', 'rgba(220,240,200,.35)'], 1, 3);
    // 藻。石にはりつく斑と、流れになびく糸
    for (let i = 0; i < 34; i++) { const x = r() * s, y = r() * s; around(s, (ox, oy) => { for (let k = 0; k < 14; k++) { g.fillStyle = ['rgba(70,140,60,.55)', 'rgba(120,170,60,.45)', 'rgba(40,100,60,.6)'][k % 3]; g.beginPath(); g.arc(x + ox + Math.cos(k * 2.4) * k * 1.1, y + oy + Math.sin(k * 2.4) * k * 0.8, 3 + (k % 3), 0, TAU); g.fill(); } g.strokeStyle = 'rgba(140,200,90,.75)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + ox + k * 5, y + oy); g.quadraticCurveTo(x + ox + 18 + k * 6, y + oy - 6 + k * 3, x + ox + 36 + k * 4, y + oy + 2 + k * 5); g.stroke(); } }); }
  },
  soil(g, s, r) {
    g.fillStyle = '#b48456'; g.fillRect(0, 0, s, s);
    // 地層
    for (let j = 0; j < 9; j++) { const y = j * s / 9, c = ['#c89864', '#9c6c44', '#b8885a', '#8a5c3a', '#d0a470'][(r() * 5) | 0], ph = r() * TAU; g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + ph) * 7 + Math.sin(x / s * TAU * 7 + j) * 3); for (let x = s; x >= 0; x -= 16) g.lineTo(x, y + s / 9 + 10 + Math.sin(x / s * TAU * 3 + ph) * 6); g.fill(); }
    dabs(g, s, r, 900, ['rgba(70,40,20,.45)', 'rgba(255,220,170,.3)'], 1, 5);
    for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s, q = 5 + r() * r() * 17, c = ['#c4b8a0', '#a49884', '#d8c8a8', '#8c8070'][(r() * 4) | 0]; around(s, (ox, oy) => { g.fillStyle = 'rgba(40,20,8,.6)'; g.beginPath(); g.ellipse(x + ox + 2, y + oy + 4, q, q * 0.66, 0, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x + ox, y + oy, q, q * 0.66, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,250,230,.45)'; g.beginPath(); g.ellipse(x + ox - q * 0.2, y + oy - q * 0.25, q * 0.55, q * 0.25, 0, 0, TAU); g.fill(); }); }
    for (let i = 0; i < 26; i++) { let x = r() * s, y = r() * s; const p = [[x, y]]; for (let k = 0; k < 6; k++) p.push([x += (r() - 0.5) * 22, y += 8 + r() * 14]); for (const [c, w, o] of [['rgba(50,26,10,.6)', 4.5, 2], ['#caa070', 2.2, 0]]) { g.strokeStyle = c; g.lineWidth = w; around(s, (ox, oy) => { g.beginPath(); p.forEach(([a, b], k) => (k ? g.lineTo(a + ox + o, b + oy + o) : g.moveTo(a + ox + o, b + oy + o))); g.stroke(); }); } }
    for (let i = 0; i < 30; i++) { const x = r() * s, y = r() * s; around(s, (ox, oy) => { for (let k = 0; k < 16; k++) { g.fillStyle = ['rgba(80,120,40,.6)', 'rgba(130,160,60,.5)'][k % 2]; g.beginPath(); g.arc(x + ox + Math.cos(k * 2.4) * k * 1.4, y + oy + Math.sin(k * 2.4) * k * 0.7, 2 + (k % 3), 0, TAU); g.fill(); } }); }
  },
  steps(g, s, r) {
    g.fillStyle = '#6c6a70'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { g.fillStyle = ['#b4aca0', '#a49c96', '#c0b4a4'][(r() * 3) | 0]; g.beginPath(); g.roundRect(i * s / 3 + (j % 2) * s / 6 + 4, j * s / 4 + 4, s / 3 - 8, s / 4 - 8, 20); g.fill(); }
    dabs(g, s, r, 300, ['rgba(60,80,50,.35)', 'rgba(255,255,240,.3)'], 2, 8);
  },
  leaf(g, s, r) {
    g.fillStyle = '#4a7a34'; g.fillRect(0, 0, s, s); dabs(g, s, r, 260, ['#3a6428', '#5c8c3c', '#7c8c40'], 5, 14); dabs(g, s, r, 40, ['rgba(130,100,40,.5)', 'rgba(20,40,14,.45)'], 3, 12);
    g.strokeStyle = '#94b064'; g.lineWidth = 4;
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.moveTo(s / 2, s / 2); g.quadraticCurveTo(s / 2 + Math.cos(a + 0.2) * s * 0.3, s / 2 + Math.sin(a + 0.2) * s * 0.3, s / 2 + Math.cos(a) * s * 0.72, s / 2 + Math.sin(a) * s * 0.72); g.stroke(); }
  },
  bamboo(g, s, r) {
    for (let i = 0; i < 10; i++) { const y = i * s / 10, q = g.createLinearGradient(0, y, 0, y + s / 10); q.addColorStop(0, '#6c5424'); q.addColorStop(0.4, ['#e8cc70', '#d8bc60', '#c8c064'][i % 3]); q.addColorStop(1, '#6c5424'); g.fillStyle = q; g.fillRect(0, y, s, s / 10 + 1); const x = r() * s; g.fillStyle = '#7c6030'; g.fillRect(x, y + 3, 7, s / 10 - 6); g.fillRect((x + s / 2) % s, y + 3, 7, s / 10 - 6); }
  },
  plank(g, s, r) {
    for (let i = 0; i < 8; i++) { const y = i * s / 8; g.fillStyle = ['#c8945c', '#b88048', '#d4a468', '#a8723c'][(r() * 4) | 0]; g.fillRect(0, y, s, s / 8); g.fillStyle = '#4c2c14'; g.fillRect(0, y, s, 4); const x = r() * s; g.fillRect(x, y, 4, s / 8); g.fillStyle = '#e8c088'; for (const d of [-12, 14]) { g.beginPath(); g.arc((x + d + s) % s, y + s / 16, 3, 0, TAU); g.fill(); } }
    dabs(g, s, r, 220, ['rgba(70,40,20,.28)', 'rgba(255,230,180,.22)'], 1, 7);
  },
  scale(g, s) {
    g.fillStyle = '#d89018'; g.fillRect(0, 0, s, s); const h = s / 8, w = s / 8;
    for (let j = 9; j >= -1; j--) for (let i = -1; i <= 8; i++) { const x = i * w + (j & 1) * w / 2 + w / 2, y = j * h, q = g.createRadialGradient(x, y - 10, 4, x, y, w * 0.72); q.addColorStop(0, '#fff2a0'); q.addColorStop(0.6, '#f4bc30'); q.addColorStop(1, '#b46808'); g.fillStyle = q; g.beginPath(); g.arc(x, y, w * 0.66, 0, TAU); g.fill(); g.strokeStyle = '#8c4804'; g.lineWidth = 3; g.stroke(); }
  },
};
const tex = (name) => once('tex-' + name, () => canvasTex(512, (g, s) => draw[name](g, s, rng(name.length * 31 + 7))));
const scaleTex = () => tex('scale');
const TEXOF = { station: 'earth', court: 'plank', slide: 'lacquer', tower: 'bed', parlor: 'steps', leaf: 'leaf', bridge: 'bamboo', scale: 'scale', main: 'earth', floor: 'earth' };
const floorMat = (name) => once('floor-' + name, () => {
  const t = tex(TEXOF[name] || 'earth'), lac = name === 'slide', gold = name === 'scale';
  if (lac) return new THREE.MeshPhysicalMaterial({ map: t, transparent: true, vertexColors: true, roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.08, bumpMap: t, bumpScale: 0.45, side: THREE.DoubleSide });
  return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: gold ? 0.38 : name === 'tower' ? 0.55 : 0.82, metalness: gold ? 0.35 : 0, bumpMap: t, bumpScale: name === 'tower' ? 3 : 1.2, side: THREE.DoubleSide });
});
const SIDE = { station: ['soil', '#c8b4a0'], court: ['plank', '#a88060'], slide: ['lacquer', '#4a3430'], tower: ['bed', '#70807c'], parlor: ['steps', '#8a8488'], leaf: ['leaf', '#70a060'], bridge: ['bamboo', '#907850'], scale: ['scale', '#ffe0a0'] };
const sideMat = (name) => once('side-' + name, () => { const [t, c] = SIDE[name] || SIDE.station; return new THREE.MeshStandardMaterial({ map: tex(t), bumpMap: tex(t), bumpScale: 2, transparent: name === 'slide', color: c, roughness: 0.85, side: THREE.DoubleSide }); });

// ───── 人と人形。正面は +z
const SKIN = '#e8b48c', INK = '#241410';
const face = (p, y, R, skin) => {
  p.push(at(ball(R, 14, 11), skin, [0, y, 0]));
  for (const e of [-1, 1]) {
    p.push(at(ball(R * 0.11, 8, 6), INK, [e * R * 0.36, y + R * 0.08, R * 0.93]), at(torus(R * 0.19, R * 0.035, 8, Math.PI, 4), INK, [e * R * 0.36, y + R * 0.22, R * 0.9]));
    p.push(at(ball(R * 0.14, 8, 6), '#e0705c', [e * R * 0.58, y - R * 0.22, R * 0.76], null, [1, 0.7, 0.4]));
  }
  p.push(at(torus(R * 0.28, R * 0.05, 10, Math.PI, 4), '#a02c20', [0, y - R * 0.24, R * 0.94], [0.2, 0, Math.PI]));
};
// 木彫りの漆人形。0 魚とり 1 田植え 2 太鼓 3 舞い手
const puppet = (kind) => once('puppet' + kind, () => {
  const p = [], coat = ['#c8281c', '#1c7a50', '#e0a020', '#8c2458'][kind], trim = ['#f0c040', '#f0c040', '#a02018', '#f4d060'][kind];
  p.push(at(pole(0.34, 0.58, 0.95, 12), coat, [0, 0.55, 0]), at(torus(0.47, 0.07, 16), trim, [0, 0.45, 0], [Math.PI / 2, 0, 0]), at(torus(0.35, 0.05, 16), '#1c0c08', [0, 1.02, 0], [Math.PI / 2, 0, 0]));
  p.push(at(pole(0.66, 0.66, 0.12, 16), '#5a1c10', [0, 0.04, 0]), at(torus(0.66, 0.05, 20), '#f0b840', [0, 0.1, 0], [Math.PI / 2, 0, 0]));
  face(p, 1.45, 0.4, '#f4c8a0');
  p.push(at(new THREE.SphereGeometry(0.43, 14, 8, 0, TAU, 0, Math.PI * 0.42), INK, [0, 1.47, -0.03], [-0.35, 0, 0]), at(ball(0.16), INK, [0, 1.9, -0.1]), at(torus(0.17, 0.045, 12), coat, [0, 1.8, -0.09], [Math.PI / 2 - 0.3, 0, 0]));
  // 古い塗りのひび
  for (const [x, y] of [[0.2, 0.75], [-0.25, 0.3]]) p.push(stick([x, y, 0.47], [x + 0.08, y - 0.13, 0.51], 0.012, '#f0d0a0', 4), stick([x + 0.08, y - 0.13, 0.51], [x + 0.03, y - 0.24, 0.55], 0.012, '#f0d0a0', 4));
  const up = kind === 3 ? 1.75 : kind === 0 ? 1.3 : 0.75;
  for (const e of [-1, 1]) { const hand = [e * 0.82, e > 0 || kind === 3 ? up : 0.7, 0.3]; p.push(stick([e * 0.3, 1.0, 0], hand, 0.11, coat), at(ball(0.12), '#f4c8a0', hand)); }
  if (kind === 0) p.push(stick([0.82, 1.3, 0.3], [1.5, 2.2, 0.5], 0.03, '#c8a058'), stick([1.5, 2.2, 0.5], [1.5, 1.4, 0.5], 0.008, '#f0e8d0', 4), at(ball(0.2), '#e86820', [1.5, 1.28, 0.5], null, [1.5, 0.8, 0.5]), at(cone(0.14, 0.22, 4), '#e86820', [1.83, 1.28, 0.5], [0, 0, Math.PI / 2]));
  if (kind === 1) for (let k = -2; k <= 2; k++) p.push(stick([0.82, 0.75, 0.3], [0.82 + k * 0.1, 1.25, 0.34], 0.025, '#80c040', 4));
  if (kind === 2) p.push(at(pole(0.32, 0.32, 0.34, 14), '#a02418', [0, 0.7, 0.68], [Math.PI / 2, 0, 0]), at(pole(0.29, 0.29, 0.36, 14), '#f0e0b8', [0, 0.7, 0.68], [Math.PI / 2, 0, 0]));
  if (kind === 3) for (const e of [-1, 1]) p.push(at(new THREE.CircleGeometry(0.4, 10, 0, Math.PI), '#f4c040', [e * 0.85, 1.85, 0.32], [0, 0, e * -0.4]));
  return mergeGeometries(p);
});
const doll = (kind, s = 1) => { const o = new THREE.Mesh(puppet(kind), gloss()); o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; return o; };
// 働く人・演じる人。腰から上 (full は足も)
const person = (kind, full) => once('person' + kind + full, () => {
  const p = [], shirt = ['#5a4638', '#2c5468', '#7c3c34', '#3c5c40'][kind], y = full ? 0.9 : 0;
  p.push(at(pole(0.3, 0.36, 0.85, 10), shirt, [0, y + 0.42, 0]), at(ball(0.4, 12, 8), shirt, [0, y + 0.8, 0], null, [1.25, 0.62, 0.8]));
  face(p, y + 1.33, 0.3, SKIN);
  p.push(at(new THREE.SphereGeometry(0.33, 12, 8, 0, TAU, 0, Math.PI * 0.45), kind === 3 ? '#8c8884' : INK, [0, y + 1.35, -0.02], [-0.3, 0, 0]));
  if (kind % 2) p.push(at(ball(0.15), INK, [0, y + 1.45, -0.3]));
  for (const e of [-1, 1]) { const el = [e * 0.62, y + 0.45, 0.1], hand = [e * 0.3, y + (kind === 2 ? 1.0 : 0.3), 0.55]; p.push(stick([e * 0.4, y + 0.82, 0], el, 0.11, shirt), stick(el, hand, 0.085, SKIN), at(ball(0.1), SKIN, hand)); }
  if (full) for (const e of [-1, 1]) p.push(stick([e * 0.18, 0, 0], [e * 0.15, 0.95, 0], 0.14, '#2c2420'));
  return mergeGeometries(p);
});
const human = (kind, x, y, z, ry = Math.PI / 4, s = 1, full = false) => { const o = new THREE.Mesh(person(kind, full), paint()); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; return o; };

// ───── 生きもの。正面は +z
const duckG = () => once('duck', () => {
  const p = [at(ball(0.34), '#f4ecd8', [0, 0.24, 0], null, [0.85, 0.7, 1.25]), at(ball(0.19), '#f4ecd8', [0, 0.62, 0.34]), at(cone(0.09, 0.22), '#f09020', [0, 0.6, 0.58], [Math.PI / 2, 0, 0]), at(cone(0.13, 0.3), '#e0d4b8', [0, 0.38, -0.46], [-1.1, 0, 0]), stick([0, 0.3, 0.25], [0, 0.6, 0.34], 0.09, '#f4ecd8')];
  for (const e of [-1, 1]) p.push(at(ball(0.04), INK, [e * 0.14, 0.68, 0.45]), at(ball(0.2), '#c8a878', [e * 0.24, 0.27, -0.04], null, [0.35, 0.6, 1.1]));
  return mergeGeometries(p);
});
const foxG = () => once('fox', () => {
  const p = [at(ball(0.4), '#e0601c', [0, 0.5, 0], null, [0.8, 0.8, 1.35]), at(ball(0.28), '#e0601c', [0, 0.92, 0.5]), at(cone(0.16, 0.34), '#f4e4c8', [0, 0.85, 0.86], [Math.PI / 2, 0, 0]), at(ball(0.06), INK, [0, 0.86, 1.03])];
  for (const e of [-1, 1]) p.push(at(cone(0.11, 0.3, 4), '#a8380c', [e * 0.18, 1.23, 0.45]), at(ball(0.045), INK, [e * 0.14, 1.0, 0.74]), stick([e * 0.2, 0.45, 0.3], [e * 0.22, 0, 0.4], 0.07, '#7c2c0c'), stick([e * 0.2, 0.45, -0.3], [e * 0.22, 0, -0.38], 0.07, '#7c2c0c'));
  p.push(paintBy(tube([[0, 0.55, -0.45], [0, 0.75, -0.9], [0, 1.15, -1.05]], (u) => 0.1 + 0.17 * Math.sin(u * 2.6), 10, 8), (x, y) => (y > 0.98 ? '#f8ecd8' : '#e0601c')));
  return mergeGeometries(p);
});
const critter = (g, mat) => { const o = new THREE.Mesh(g, mat || gloss()); o.castShadow = o.receiveShadow = true; return o; };

// ───── 草木と道具
const bambooClump = (p, r, x, y, z, n, h) => {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = r() * 1.4, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, H = h * (0.65 + r() * 0.55), lx = (r() - 0.5) * 1.6, lz = (r() - 0.5) * 1.6, col = ['#7ca83c', '#94b848', '#5c8c30'][(r() * 3) | 0];
    p.push(stick([px, y, pz], [px + lx, y + H, pz + lz], 0.09, col, 5));
    for (let k = 1; k < 4; k++) p.push(at(torus(0.1, 0.025, 6, TAU, 4), '#d8d880', [px + lx * k / 4, y + H * k / 4, pz + lz * k / 4], [Math.PI / 2, 0, 0]));
    for (let k = 0; k < 14; k++) { const t = 0.55 + r() * 0.48, ang = r() * TAU; p.push(at(new THREE.OctahedronGeometry(0.3, 0), ['#6ca830', '#88bc40', '#4c8c28'][(r() * 3) | 0], [px + lx * t + Math.cos(ang) * 0.5, y + H * t, pz + lz * t + Math.sin(ang) * 0.5], [r() - 0.5, -ang, -0.45], [1.6, 0.12, 0.34])); }
  }
};
const banana = (p, r, x, y, z) => {
  p.push(stick([x, y, z], [x, y + 1.9, z], 0.16, '#8ca048'));
  for (let i = 0; i < 7; i++) { const a = i * 2.4; p.push(paintBy(loft((u, v) => { const L = u * 2.3, w = Math.sin(Math.min(1, u * 1.1) * Math.PI) * 0.45 * (v - 0.5) * 2, c = Math.cos(a), s = Math.sin(a); return [x + c * L - s * w, y + 1.9 + Math.sin(u * 2.4) * 1.1 - Math.abs(v - 0.5) * 0.15, z + s * L + c * w]; }, 9, 2), () => ['#4c9430', '#66ac3c'][i % 2])); }
};
const hut = (p, x, y, z, ry, w = 3.6) => {
  const q = [];
  const r = rng(Math.round(x * 7 + z * 3) + 500);
  q.push(mudWall(w, 1.7, w * 0.7).translate(0, 0.85, 0), at(box(w + 0.12, 0.2, w * 0.7 + 0.12), '#8c887c', [0, 0.1, 0]), at(box(0.8, 1.2, 0.06), '#4a2c1c', [0, 0.6, w * 0.35 + 0.02]));
  for (const e of [-1, 1]) {
    q.push(at(box(0.55, 0.5, 0.06), '#3c2414', [e * w * 0.3, 1.0, w * 0.35 + 0.02]), at(box(0.7, 0.08, 0.1), '#8c5c30', [e * w * 0.3, 0.72, w * 0.35 + 0.05]));
    for (const k of [-0.13, 0, 0.13]) q.push(stick([e * w * 0.3 + k, 0.75, w * 0.35 + 0.07], [e * w * 0.3 + k, 1.26, w * 0.35 + 0.07], 0.028, '#c8a050', 6));
    for (const f of [-1, 1]) q.push(stick([e * w / 2, 0, f * w * 0.35], [e * w / 2, 1.8, f * w * 0.35], 0.09, '#a47c3c', 8));
    q.push(stick([-w / 2, 1.6, e * w * 0.36], [w / 2, 1.6, e * w * 0.36], 0.06, '#8c6830', 6));
  }
  thatch(q, r, w * 1.04, w * 0.8, 1.66);
  for (const g of q) p.push(g.applyMatrix4(place([x, y, z], [0, ry, 0])));
};
const basket = (p, x, y, z, s, fruit) => {
  p.push(at(pole(0.42, 0.3, 0.36, 10), '#b8843c', [x, y + 0.18 * s, z], null, s), at(torus(0.42, 0.05, 14), '#d8ac60', [x, y + 0.36 * s, z], [Math.PI / 2, 0, 0], s));
  for (let i = 0; i < 6; i++) p.push(at(ball(0.14, 6, 4), fruit, [x + Math.cos(i) * 0.22 * s, y + 0.4 * s, z + Math.sin(i * 1.7) * 0.22 * s], null, s));
};
const boatG = (p, x, y, z, ry, L, col) => {
  const g = paintBy(loft((u, v) => { const t = u * 2 - 1, a = v * Math.PI, w = 0.95 * Math.sqrt(Math.max(0, 1 - t ** 4)); return [t * L / 2, t * t * t * t * 0.7 - Math.sin(a) * 0.6, Math.cos(a) * w]; }, 18, 8), () => col);
  const q = [g, at(box(L * 0.6, 0.06, 1.55), '#8c6030', [0, -0.2, 0])];
  for (const e of [-1, 1]) q.push(paintBy(tube([...Array(7)].map((_, i) => { const t = i / 3 - 1; return [t * L / 2, t ** 4 * 0.7 + 0.02, e * 0.95 * Math.sqrt(Math.max(0, 1 - t ** 4))]; }), () => 0.07, 16, 5), () => '#d0a058'));
  for (const s of q) p.push(s.applyMatrix4(place([x, y, z], [0, ry, 0])));
};
// 紙の傘
const umbrella = (p, x, y, z, R, col) => {
  p.push(stick([x, y, z], [x, y + 2.2, z], 0.05, '#7c5428'), at(cone(R, 0.62, 16), col, [x, y + 2.35, z]), at(torus(R, 0.035, 24), '#f4e0a8', [x, y + 2.04, z], [Math.PI / 2, 0, 0]), at(ball(0.09), '#f4c040', [x, y + 2.72, z]));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push(stick([x, y + 2.68, z], [x + Math.cos(a) * R, y + 2.07, z + Math.sin(a) * R], 0.018, '#f4d890', 4)); }
};
const lotus = (p, r, x, z, flower) => {
  const R = 0.45 + r() * 0.5;
  p.push(at(new THREE.CircleGeometry(R, 14, 0.3, TAU - 0.55), ['#3c8c44', '#50a048', '#2c7440'][(r() * 3) | 0], [x, WATER + 0.04 + r() * 0.02, z], [-Math.PI / 2, 0, r() * TAU]));
  if (!flower) return;
  p.push(stick([x, WATER, z], [x, WATER + 0.55, z], 0.04, '#4c8c34'), at(ball(0.11), '#f4d040', [x, WATER + 0.66, z]));
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + ring * 0.45, d = 0.24 - ring * 0.08; p.push(at(ball(0.19, 8, 6), ring ? '#f8c0cc' : '#ec7c98', [x + Math.cos(a) * d, WATER + 0.62 + ring * 0.1, z + Math.sin(a) * d], [0, -a, 0.6 + ring * 0.4], [1.2, 0.25, 0.65])); }
};
const lanternG = (p, x, y, z, s, col) => { p.push(at(ball(0.3, 10, 8), col, [x, y, z], null, [s, s * 1.15, s]), at(pole(0.14, 0.14, 0.08), '#3c1c0c', [x, y + 0.36 * s, z], null, s), at(pole(0.14, 0.14, 0.08), '#3c1c0c', [x, y - 0.36 * s, z], null, s), at(cone(0.05, 0.3), '#e0a030', [x, y - 0.54 * s, z], [Math.PI, 0, 0], s)); };
const glowM = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1.5, 1.2, 0.8) }));

// ───── 足場を場所の形にする
// 縁の点列から水ぎわまで下る土手。out は縁ごとの外向き [x, z]
const bank = (p, r, edge, out, wide, gr = { at: () => p }) => {
  const n = edge.length - 1, w = edge.map((_, i) => wide * (0.62 + 0.09 * Math.sin(i * 0.9 + edge[0][0]) + 0.08 * r()));
  const ROW = [[0, -0.03], [0.24, -0.05], [0.42, -0.14], [0.5, -0.38], [0.6, -0.66], [0.82, -0.84], [1, 2]];
  const pt = (i, j) => { const [d, dy] = ROW[j], e = edge[i], o = out[i]; const bump = j > 1 && j < 6 ? Math.sin(i * 2.9 + j * 4.1) * 0.11 + Math.sin(i * 5.3 - j * 2.2) * 0.07 : 0; return [e[0] + o[0] * (w[i] * d + bump), dy > 1 ? WATER - 0.2 : mix(e[1], WATER, -dy) + (j ? bump : -0.03), e[2] + o[1] * (w[i] * d + bump)]; };
  const from = p.length;
  const soil = (x, y, z) => {
    const q = Math.sin(x * 2.3 + z * 1.9) * 0.6 + Math.sin(x * 5.7 - z * 4.3) * 0.4, k = (y - WATER) / (edge[0][1] - WATER);
    if (k < 0.12 + q * 0.04) return '#3c2818';
    if (k < 0.74 + q * 0.09) return Math.sin(x * 9.1 + y * 5) * Math.sin(z * 8.3 - y * 7) > 0.55 ? '#b89468' : ['#8c6438', '#70482a', '#9c7444'][((Math.floor(y * 6 + q * 0.8) % 3) + 3) % 3];
    return q > 0.45 ? '#8ca844' : q < -0.4 ? '#466a2c' : '#628a34';
  };
  p.push(paintBy(loft((u, v) => pt(Math.round(u * n), Math.round(v * 6)), n, 6), soil));
  // 両端の切り口は道の壁までふさぐ(表裏の両方)
  for (const i of [0, n]) {
    const c = [edge[i][0], WATER - 0.2, edge[i][2]], v = [];
    for (let j = 0; j < 6; j++) v.push(c, pt(i, j), pt(i, j + 1), c, pt(i, j + 1), pt(i, j));
    const cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); cap.computeVertexNormals(); p.push(paintBy(cap, soil));
  }
  tag(p, from, 2);
  edge.forEach((e, i) => {
    const o = out[i], foot = [e[0] + o[0] * w[i] * 0.95, e[2] + o[1] * w[i] * 0.95];
    if (i % 2 === 0) p.push(at(ball(1, 7, 5), ['#98988c', '#7c8070', '#b0ac9c'][i % 3], [foot[0] + (r() - 0.5) * 0.4, WATER + 0.05, foot[1] + (r() - 0.5) * 0.4], [r(), r() * 3, 0], [0.22 + r() * 0.25, 0.18 + r() * 0.16, 0.22 + r() * 0.25]));
    // 草むら
    for (let k = 0; k < 7; k++) { const d = 0.08 + r() * 0.34, x = e[0] + o[0] * w[i] * d + (r() - 0.5) * 0.5 * Math.abs(o[1]), z = e[2] + o[1] * w[i] * d + (r() - 0.5) * 0.5 * Math.abs(o[0]), y = e[1] - 0.14 - d * 0.3; gr.at(x).push(blade([x, y, z], [x + (r() - 0.5) * 0.5, y + 0.2 + r() * 0.3, z + (r() - 0.5) * 0.5], 0.045, ['#90cc48', '#b0dc58', '#5c9c34'][k % 3])); }
    // ぬれた岸の黒い泥と、光る小石
    p.push(at(ball(1, 6, 4), '#4a3420', [foot[0] - o[0] * 0.12, WATER - 0.04, foot[1] - o[1] * 0.12], [0, r() * 3, 0], [0.55, 0.12, 0.55]));
    // 縁から垂れる草
    for (let k = 0; k < 5; k++) { const t = r() - 0.5, d = 0.14 + r() * 0.3, x = e[0] + o[0] * w[i] * d + t * 0.6 * Math.abs(o[1]), z = e[2] + o[1] * w[i] * d + t * 0.6 * Math.abs(o[0]), y = e[1] - 0.12 - d * 0.45; gr.at(x).push(blade([x, y, z], [x + o[0] * (0.2 + r() * 0.25) + t * 0.2, y - 0.3 - r() * 0.55, z + o[1] * (0.2 + r() * 0.25) + t * 0.2], 0.04, ['#7cb440', '#98c84c', '#4c8430'][k % 3])); }
  });
};
// 茅ぶき屋根。段ごとに裾がほつれる
const thatch = (q, r, w, d, y0) => {
  const N = 40, sq = (v) => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let k = 0; k < 4; k++) {
    const top = 0.74 - k * 0.22, bot = 1.02 - k * 0.2, hem = [...Array(N + 1)].map(() => r()), tone = [...Array(N + 1)].map(() => (r() * 4) | 0);
    hem[N] = hem[0];
    for (const [under, cols] of [[0, ['#c8a45c', '#b89048', '#d8b870', '#a48040']], [1, ['#6c5024', '#7c5c2c', '#8c6c34', '#5c421c']]]) {
      const g = loft((u, v) => {
        const i = Math.round(u * N), a = u * TAU + Math.PI / 4, j = Math.round(v * 2), s = [top, (top + bot) / 2 + 0.03, bot][j] * (j === 2 ? 0.97 + hem[i] * 0.07 : 1) * (under && j ? 0.93 : 1);
        return [sq(Math.cos(a)) * w * s * 0.56, y0 + k * 0.33 + [0.46, 0.22, -0.02 - hem[i] * 0.13][j] - (under ? 0.07 : 0), sq(Math.sin(a)) * d * s * 0.56];
      }, N, 2);
      let n = 0;
      q.push(paintBy(g, () => cols[tone[((n++ / 12) | 0) % N]]));
    }
    for (let i = 0; i < N; i += 2) { const a = i / N * TAU + Math.PI / 4, x = sq(Math.cos(a)) * w * bot * 0.56, z = sq(Math.sin(a)) * d * bot * 0.56, y = y0 + k * 0.33 - hem[i] * 0.1; q.push(blade([x * 0.97, y + 0.06, z * 0.97], [x * 1.06 + (r() - 0.5) * 0.15, y - 0.12 - r() * 0.14, z * 1.06 + (r() - 0.5) * 0.15], 0.03, ['#e0c478', '#a48040'][i % 4 ? 0 : 1])); }
  }
  q.push(at(pole(0.1, 0.1, w * 0.4, 8), '#8c6c34', [0, y0 + 1.5, 0], [0, 0, Math.PI / 2]));
};
// 土壁。むらと雨だれ
const mudWall = (w, h, d) => paintBy(new THREE.BoxGeometry(w, h, d, 14, 8, 10), (x, y, z) => {
  const q = Math.sin(x * 4.3 + y * 2.9 + z * 3.7) + Math.sin(x * 1.7 - y * 5.1 + z * 2.3) * 0.7;
  if (y < -h * 0.28 + q * 0.09) return '#8c6844';
  if (Math.sin(x * 9 + z * 9) > 0.8 && y > h * 0.1) return '#b89064';
  return q > 0.8 ? '#dcc094' : q < -0.8 ? '#b48c60' : '#c8a878';
});

// 足場を背に乗せた舟。x に長く、反った舳先と艫が足場の外に出る
const deckBoat = (p, cx, cz, h, inner, halfW, col) => {
  const from = p.length, L = inner + 2.8, keel = WATER - 0.3, lift = (t) => Math.max(0, Math.abs(t) - inner / L) ** 2 * 11, wid = (t) => halfW * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 5));
  p.push(paintBy(loft((u, v) => { const t = u * 2 - 1, a = v * Math.PI; return [cx + t * L / 2, h - 0.08 + lift(t) - Math.sin(a) ** 0.7 * (h - 0.08 - keel) * (1 - 0.3 * t * t), cz + Math.cos(a) * wid(t)]; }, 20, 12), (x, y) => (y > h - 0.34 ? '#dca858' : Math.floor(y * 2.4 + 9) % 2 ? col : '#4c2814')));
  for (const e of [-1, 1]) p.push(paintBy(tube([...Array(13)].map((_, i) => { const t = i / 6 - 1; return [cx + t * L / 2, h - 0.08 + lift(t), cz + e * wid(t) * 1.02]; }), () => 0.09, 32, 6), () => '#f0c878'));
  // 胴の板の合わせ目
  for (const a of [0.42, 0.85, 1.3]) for (const e of [-1, 1]) p.push(paintBy(tube([...Array(13)].map((_, i) => { const t = i / 6 - 1; return [cx + t * L / 2, h - 0.08 + lift(t) - Math.sin(a) ** 0.7 * (h - 0.08 - keel) * (1 - 0.3 * t * t), cz + e * Math.cos(a) * wid(t) * 1.015]; }), () => 0.055, 24, 4), () => '#3c2010'));
  // 舳先の内側の板
  for (const e of [-1, 1]) p.push(paintBy(loft((u, v) => { const t = e * mix(inner / L, 0.985, u); return [cx + t * L / 2, h - 0.12 + lift(t), cz + (v * 2 - 1) * wid(t)]; }, 6, 2), () => '#8c5c30'));
  tag(p, from, 1);
  return (e) => [cx + e * L * 0.41, h - 0.08 + lift(0.82), cz];
};
// 布の日よけ
const awning = (p, x, y, z, w, cols) => {
  p.push(paintBy(loft((u, v) => { const a = v * Math.PI; return [x + (u - 0.5) * 1.3, y + 0.55 + Math.sin(a) * 0.65, z + Math.cos(a) * w]; }, 8, 10), (px) => cols[Math.abs(Math.floor(px * 4.6)) % 2]));
  for (const a of [-0.65, 0.65]) for (const b of [-1, 1]) p.push(stick([x + a, y, z + b * w], [x + a, y + 0.57, z + b * w], 0.05, '#7c5428'));
};
// 水面まで垂れる幕。a から b へ、ひだは外向き
const curtain = (p, a, b, top, seed) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, n = Math.round(L * 7);
  p.push(paintBy(loft((u, v) => { const q = Math.sin(u * L * 7.4 + seed) * 0.17 * (0.3 + v * 0.7); return [mix(a[0], b[0], u) + nx * q, mix(top, WATER - 0.05, v), mix(a[1], b[1], u) + nz * q]; }, n, 4), (x, y, z) => (y < WATER + 0.45 ? '#f0b840' : Math.sin((Math.abs(nx) > 0.5 ? z : x) * 7.4 + seed) > 0 ? '#b8301c' : '#701410')));
  p.push(stick([a[0], top, a[1]], [b[0], top, b[1]], 0.11, '#f0b840', 7));
};
// 扇の張り出し。階段と、水面までの幕。dir は扇の向き
const fan = (p, cx, cz, h, R, dir) => {
  const arc = (rad, k) => { const a = dir - Math.PI / 2 + k * Math.PI; return [cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]; };
  [[R, h - 0.04], [R + 0.6, h - 0.55], [R + 1.2, h - 1.06]].forEach(([rad, y], i) => {
    p.push(paintBy(loft((u, v) => { const [x, z] = arc(rad * v, u); return [x, y - i * 0.002, z]; }, 28, 3), (x, _, z) => (Math.floor(Math.atan2(z - cz, x - cx) * 8) % 2 ? '#a03020' : '#7c1c14')));
    p.push(paintBy(loft((u, v) => { const [x, z] = arc(rad, u); return [x, y - v * 0.5, z]; }, 28, 1), () => '#5c140c'));
    p.push(paintBy(tube([...Array(15)].map((_, k) => { const [x, z] = arc(rad, k / 14); return [x, y + 0.02, z]; }), () => 0.08, 36, 6), () => '#f0b840'));
  });
  for (let i = 0; i < 6; i++) curtain(p, arc(R + 1.25, (i + 1) / 6), arc(R + 1.25, i / 6), h - 1.08, i);
};
// 道の横で水に浸かる大きな水牛。正面は +z
const buffaloG = (p) => {
  const hide = '#64606a', dark = '#38343e', from = p.length;
  p.push(at(ball(1, 20, 14), hide, [0, 0.35, -0.9], null, [1.25, 1.0, 1.8]), at(ball(0.62, 14, 10), hide, [0, 0.95, 0.55], [-0.5, 0, 0], [1, 1, 1.3]));
  p.push(at(ball(0.8, 18, 14), hide, [0, 1.45, 1.15], null, [1.05, 0.95, 0.9]), at(ball(0.56, 16, 12), '#b0a4a8', [0, 1.05, 1.75], null, [1.2, 0.8, 0.9]));
  for (const e of [-1, 1]) {
    p.push(paintBy(tube([[e * 0.4, 2.0, 1.0], [e * 1.45, 2.25, 0.9], [e * 1.85, 2.75, 0.7], [e * 1.35, 3.15, 0.7]], (u) => 0.2 * (1 - u * 0.85), 18, 8), () => '#f4e8c8'));
    p.push(at(ball(0.3), dark, [e * 1.0, 1.6, 0.95], [0, 0, e * 0.35], [1.4, 0.55, 0.6]), at(ball(0.19), '#fffaf0', [e * 0.4, 1.66, 1.74]), at(ball(0.11), INK, [e * 0.42, 1.66, 1.9]), at(ball(0.035, 6, 4), '#ffffff', [e * 0.38, 1.71, 2.0]), at(torus(0.22, 0.05, 10, Math.PI, 4), dark, [e * 0.4, 1.8, 1.82]), at(ball(0.09), INK, [e * 0.27, 1.12, 2.24]));
  }
  p.push(at(torus(0.3, 0.035, 12, Math.PI, 4), INK, [0, 0.96, 2.2], [0.35, 0, Math.PI]));
  tag(p, from, 5);
};

// 下の方と所々に泥をつける
const muddy = (mesh, level) => {
  const g = mesh.geometry, P = g.attributes.position, A = g.attributes.color;
  const mud = new THREE.Color('#5a4028'), dry = new THREE.Color('#a08860');
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = Math.sin(x * 4.1 + z * 2.3) + Math.sin(y * 5.3 - x * 2.7) + Math.sin(z * 6.7 + y * 1.9);
    const k = clamp((level - y) * 2.2 + q * 0.28);
    C.fromArray(A.array, i * 3);
    if (k > 0) C.lerp(mud, k * 0.85);
    if (k > 0.05 && k < 0.3 && q > 0.4) C.lerp(dry, 0.5);
    C.toArray(A.array, i * 3);
  }
  return mesh;
};

// ───── 道の縁。場所ごとに素材を変える
// 角を丸め、両端をすぼめた長い材。x が長さ方向
const beam = (len, hy, hz, col, nu = 8, nv = 8) => {
  const cap = Math.min(0.06, len * 0.2);
  const rows = [[-len / 2, 0], [-len / 2 + 0.004, 0.8], [-len / 2 + cap, 1]];
  for (let i = 1; i < nu; i++) rows.push([-len / 2 + cap + (len - cap * 2) * i / nu, 1]);
  rows.push([len / 2 - cap, 1], [len / 2 - 0.004, 0.8], [len / 2, 0]);
  const sq = (v) => Math.sign(v) * Math.abs(v) ** 0.45;
  return paintBy(loft((u, v) => { const [x, k] = rows[Math.round(u * (rows.length - 1))], a = v * TAU; return [x, sq(Math.sin(a)) * hy * k, sq(Math.cos(a)) * hz * k]; }, rows.length - 1, nv), col);
};
const lying = (len, r, c, k = 7) => at(pole(r, r, len, k), c, [0, 0, 0], [0, 0, Math.PI / 2]);
const RAIL = {
  // 村: 竹の手すり。節、縄の結び目、根元の土と草
  bamboo(q, r, big, small) {
    const L = q.len, n = Math.max(1, Math.round(L / 0.85));
    big.push(beam(L + 0.1, 0.09, 0.14, (x, y) => (y > 0.03 ? (Math.sin(x * 9) > 0.3 ? '#7ca83c' : '#659430') : '#6c4a2a'), 6, 8).translate(0, -0.21, 0));
    for (const [y, R, c, c2] of [[0.19, 0.085, '#dcc468', '#c8ac4c'], [-0.02, 0.062, '#a8b050', '#90983c']]) {
      big.push(lying(L + 0.16, R, c).translate(0, y, 0));
      for (let x = -L / 2 + 0.2 + r() * 0.3; x < L / 2; x += 0.5 + r() * 0.25) small.push(at(torus(R, 0.018, 7, TAU, 3), '#6c5424', [x, y, 0], [0, Math.PI / 2, 0]), at(torus(R, 0.012, 7, TAU, 3), '#f4e4a0', [x + 0.035, y, 0], [0, Math.PI / 2, 0]));
      small.push(at(new THREE.CircleGeometry(R * 0.7, 8), '#4c3414', [L / 2 + 0.082, y, 0], [0, Math.PI / 2, 0]), at(new THREE.CircleGeometry(R * 0.7, 8), '#4c3414', [-L / 2 - 0.082, y, 0], [0, -Math.PI / 2, 0]));
    }
    for (let i = 0; i <= n; i++) {
      const x = -L / 2 + 0.05 + (L - 0.1) * i / n;
      big.push(at(pole(0.068, 0.078, 0.55, 9), c3(i, ['#b89c48', '#c8ac54', '#a89040']), [x, 0.02, -0.075]), at(new THREE.CircleGeometry(0.068, 9), '#f0e0a0', [x, 0.297, -0.075], [-Math.PI / 2, 0, 0]));
      for (const [y, R] of [[0.19, 0.1], [-0.02, 0.078]]) for (const e of [-1, 1]) small.push(at(torus(R, 0.019, 7, TAU, 3), '#6a3c1c', [x + e * 0.022, y, -0.01], [0, Math.PI / 2 + e * 0.35, 0]));
      small.push(stick([x, 0.12, 0.06], [x + 0.06, -0.06 - r() * 0.06, 0.1], 0.012, '#8c5c30', 3));
    }
    for (let x = -L / 2; x < L / 2; x += 0.16) { const e = r() < 0.5 ? -1 : 1, z = e * (0.1 + r() * 0.05); small.push(blade([x, -0.18, z], [x + (r() - 0.5) * 0.2, 0.02 + r() * 0.1, z + e * 0.08], 0.03, c3((r() * 3) | 0, ['#90cc48', '#b8dc58', '#5c9c34']))); }
  },
  // 舟の市場: 舟べりの厚い板。塗りのはげ、合わせ目、鉄の鋲、綱
  plank(q, r, big, small) {
    const L = q.len, ph = r() * 9, worn = (x) => Math.sin(x * 7 + ph) + Math.sin(x * 17 + ph * 2) * 0.7;
    big.push(beam(L, 0.215, 0.082, (x, y) => (y < -0.04 ? (worn(x) > 0.9 ? '#8c5c30' : '#6c3c1c') : worn(x + y * 3) > 0.95 ? '#c89058' : '#2c8478'), 9, 8).translate(0, -0.035, 0));
    big.push(beam(L + 0.08, 0.05, 0.125, (x) => (worn(x * 1.7) > 0.7 ? '#b88048' : worn(x * 0.6) < -0.8 ? '#f8dca0' : '#e4b874'), 8, 8).translate(0, 0.21, 0));
    for (const y of [-0.075, -0.165]) small.push(beam(L - 0.04, 0.009, 0.088, () => '#2c160a', 4, 6).translate(0, y, 0));
    small.push(beam(L - 0.02, 0.016, 0.092, () => '#f4e0a8', 4, 6).translate(0, 0.115, 0));
    for (let x = -L / 2 + 0.16; x < L / 2 - 0.05; x += 0.46) for (const e of [-1, 1]) { for (const y of [0.04, -0.12]) small.push(at(new THREE.OctahedronGeometry(0.03, 0), '#38302c', [x + (y < 0 ? 0.1 : 0), y, e * 0.087], null, [1, 1, 0.6])); small.push(stick([x + 0.2, 0.09, e * 0.086], [x + 0.28 + r() * 0.1, 0.05 + r() * 0.06, e * 0.086], 0.006, '#e8d0a0', 3)); }
    for (const e of [-1, 1]) { const x = e * (L / 2 - 0.09); big.push(at(pole(0.075, 0.09, 0.56, 10), '#8c5828', [x, 0.04, 0]), at(ball(0.09, 10, 6), '#c89058', [x, 0.32, 0], null, [1, 0.7, 1])); for (let k = 0; k < 3; k++) small.push(at(torus(0.092, 0.02, 9, TAU, 3), k % 2 ? '#e8cc88' : '#c8a464', [x, 0.12 + k * 0.038, 0], [Math.PI / 2, 0, 0])); }
  },
  // 舞台: 朱の漆と金の飾り金具
  shu(q, r, big, small, gold) {
    const L = q.len, n = Math.max(1, Math.round(L / 0.7));
    big.push(beam(L, 0.2, 0.072, (x, y) => (Math.abs(y + 0.02) < 0.085 ? '#d02c1c' : '#8c140c'), 6, 8).translate(0, -0.04, 0));
    gold.push(beam(L + 0.06, 0.048, 0.115, () => '#f8c450', 4, 8).translate(0, 0.195, 0), beam(L, 0.024, 0.088, () => '#e0a030', 4, 8).translate(0, -0.215, 0), beam(L - 0.1, 0.01, 0.078, () => '#ffe090', 4, 6).translate(0, 0.072, 0), beam(L - 0.1, 0.01, 0.078, () => '#ffe090', 4, 6).translate(0, -0.128, 0));
    for (let i = 0; i < n; i++) { const x = -L / 2 + L * (i + 0.5) / n; for (const e of [-1, 1]) { gold.push(at(new THREE.OctahedronGeometry(0.075, 0), '#ffcc50', [x, -0.028, e * 0.07], null, [1.5, 1, 0.35]), at(new THREE.OctahedronGeometry(0.03, 0), '#fff0b0', [x, -0.028, e * 0.097])); for (const d of [-0.19, 0.19]) gold.push(at(new THREE.OctahedronGeometry(0.022, 0), '#ffd870', [x + d, -0.028, e * 0.073])); } }
    for (const e of [-1, 1]) { const x = e * (L / 2 - 0.06); big.push(at(pole(0.085, 0.085, 0.54, 12), '#b01c10', [x, 0, 0])); gold.push(at(pole(0.105, 0.105, 0.06, 12), '#f8c450', [x, 0.27, 0]), at(ball(0.082, 12, 8), '#ffd060', [x, 0.36, 0]), at(cone(0.04, 0.09, 10), '#ffd060', [x, 0.45, 0]), at(torus(0.092, 0.02, 14, TAU, 5), '#f8c450', [x, -0.2, 0], [Math.PI / 2, 0, 0])); }
  },
  // 水の下: 丸石を積んで藻が付く
  moss(q, r, big, small) {
    const L = q.len;
    for (const [y, step, rx, ry, rz] of [[-0.14, 0.4, 0.25, 0.14, 0.15], [0.09, 0.36, 0.22, 0.14, 0.12]]) {
      const n = Math.max(1, Math.round(L / step));
      for (let i = 0; i < n; i++) {
        const x = -L / 2 + L * (i + 0.5) / n, c = c3((r() * 4) | 0, ['#d8cca8', '#b4bcac', '#c8b090', '#a8b4a0']), ph = r() * 9;
        const g = ball(1, 7, 5), A = g.attributes.position;
        for (let k = 0; k < A.count; k++) { const a = A.getX(k), b = A.getY(k), cz = A.getZ(k), d = 1 + 0.16 * Math.sin(a * 4 + ph) * Math.sin(b * 5 + ph * 2) + 0.1 * Math.sin(cz * 7 + ph); A.setXYZ(k, a * d, b * d, cz * d); }
        g.computeVertexNormals();
        big.push(paintBy(g, (a, b) => (b > 0.45 + Math.sin(a * 6 + ph) * 0.3 ? '#5c9840' : b < -0.5 ? '#48685c' : c)).applyMatrix4(place([x, y + (r() - 0.5) * 0.03, 0], [r() * 0.3 - 0.15, r() * 0.5 - 0.25, r() * 0.2 - 0.1], [rx * (0.85 + r() * 0.3), ry, rz])));
      }
    }
    for (let x = -L / 2; x < L / 2; x += 0.2) { const e = r() < 0.5 ? -1 : 1; small.push(blade([x, 0.12, e * 0.09], [x + 0.08 + r() * 0.16, 0.18 + r() * 0.16, e * (0.12 + r() * 0.08)], 0.028, c3((r() * 3) | 0, ['#78c058', '#a0d060', '#389858']))); }
  },
  // 観客の石段: 切り石と丸い笠石。目地と欠け
  stone(q, r, big, small) {
    const L = q.len, n = Math.max(1, Math.round(L / 0.75));
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + L * (i + 0.5) / n, w = L / n - 0.035, c = c3((r() * 3) | 0, ['#b0a494', '#9c948c', '#bca890']), ph = r() * 9, noisy = (base) => (a, b) => (Math.sin(a * 23 + ph) * Math.sin(b * 31 + ph) > 0.5 ? '#6c685c' : Math.sin(a * 9 + ph * 3) + b * 4 > 1.5 ? '#788c58' : base);
      big.push(beam(w, 0.17, 0.085, noisy(c), 3, 8).translate(x, -0.08, 0), beam(w + 0.015, 0.068, 0.125, noisy('#dcd0b8'), 3, 8).applyMatrix4(place([x, 0.16 + (r() - 0.5) * 0.02, 0], [0, (r() - 0.5) * 0.08, (r() - 0.5) * 0.05])));
      small.push(at(new THREE.OctahedronGeometry(0.06, 0), '#c83820', [x, -0.08, 0.08], null, [1, 1, 0.35]), at(new THREE.OctahedronGeometry(0.06, 0), '#c83820', [x, -0.08, -0.08], null, [1, 1, 0.35]));
    }
  },
};
const c3 = (i, a) => a[i % a.length];
const railKind = (q) => {
  const [x] = q.c;
  if (x > 7.5) return 'bamboo';
  if (x > -10) return 'plank';
  if (x > -20.6 || Math.abs(q.u[1]) > 0.1) return 'shu';
  if (x > -42) return 'moss';
  return 'stone';
};
const railsOf = (rails) => {
  const r = rng(57), acc = {};
  for (const q of rails) {
    const kind = railKind(q), a = (acc[kind + ':' + Math.round(q.c[0] / 9) + ':' + Math.round(q.c[2] / 9)] ||= [[], [], []]), from = a.map((l) => l.length);
    RAIL[kind]({ len: q.e[0] * 2 - 0.06 }, r, ...a);
    const m = new THREE.Matrix4().makeBasis(V3(...q.u), V3(...q.v), V3(...q.w)).setPosition(...q.c);
    a.forEach((l, i) => l.slice(from[i]).forEach((g) => g.applyMatrix4(m)));
  }
  const group = new THREE.Group();
  for (const [key, [big, small, gold]] of Object.entries(acc)) {
    const kind = key.split(':')[0];
    const mat = kind === 'shu' ? gloss() : kind === 'moss' ? wet() : paint();
    group.add(solid(big, mat));
    if (small.length) { const o = solid(small, mat); o.castShadow = false; group.add(o); }
    if (gold.length) { const o = solid(gold, brassM()); o.castShadow = false; group.add(o); }
  }
  return group;
};

// ───── 水上の舞台。そり返った瓦屋根、すだれ、赤と金の柱。正面は +z、水面は y=0
const pavilion = (raised) => {
  const g = new THREE.Group(), p = [], tiles = [], lamps = [];
  p.push(at(box(11.4, 0.55, 3.6), '#5c2014', [0, 0.28, -0.6]), at(box(11.6, 0.12, 3.8), '#e8b040', [0, 0.6, -0.6]), at(box(10.6, 5.2, 0.2), '#2c0c08', [0, 3.1, -2.2]));
  for (const x of [-5.1, -1.9, 1.9, 5.1]) p.push(at(pole(0.24, 0.27, 4.6, 10), '#c0241a', [x, 2.9, 0.7]), at(torus(0.27, 0.07), '#f0b840', [x, 0.9, 0.7], [Math.PI / 2, 0, 0]), at(torus(0.26, 0.07), '#f0b840', [x, 4.9, 0.7], [Math.PI / 2, 0, 0]));
  p.push(at(box(10.8, 0.6, 0.34), '#a81c14', [0, 5.25, 0.7]), at(box(10.8, 0.1, 0.4), '#f0b840', [0, 4.95, 0.7]), at(box(10.8, 0.1, 0.4), '#f0b840', [0, 5.56, 0.7]));
  // すだれ。竹ひごを 1 本ずつ
  for (const [x, w] of [[-3.5, 2.9], [0, 3.5], [3.5, 2.9]]) {
    const drop = raised ? 0.9 : x === 0 ? 3.7 : 2.6;
    for (let y = 4.9; y > 4.9 - drop; y -= 0.14) p.push(at(box(w, 0.09, 0.07), ((y * 7) | 0) % 2 ? '#c89c50' : '#e0bc70', [x, y, 0.55]));
    for (const e of [-0.32, 0, 0.32]) p.push(at(box(0.07, drop, 0.09), '#8c2018', [x + e * w, 4.9 - drop / 2, 0.57]));
    p.push(at(pole(0.14, 0.14, w, 8), '#a81c14', [x, 4.9 - drop, 0.57], [0, 0, Math.PI / 2]));
  }
  // そり返る二重の瓦屋根
  const roof = (w, d, y, h) => {
    const f = (u, v) => { const t = u * 2 - 1, s = v * 2 - 1, edge = Math.abs(s); return [t * w / 2 * (1 - (1 - edge) * 0.22), y + h * (1 - edge) ** 1.3 + Math.abs(t) ** 4 * 0.9 * (0.3 + edge * 0.7), s * d / 2 - 0.6]; };
    tiles.push(paintBy(loft(f, 36, 12, 1, 1), (x) => (Math.floor(x * 3.2) % 2 ? '#8c3c24' : '#b4542c')));
    for (let i = 1; i < 36; i += 2) { const u = i / 36; tiles.push(paintBy(tube([f(u, 0.5), f(u, 0.75), f(u, 1)].map((q) => [q[0], q[1] + 0.05, q[2]]), () => 0.075, 6, 5), () => '#c86838')); }
    for (const v of [0, 1]) tiles.push(paintBy(tube([...Array(9)].map((_, i) => f(i / 8, v)), () => 0.11, 24, 6), () => '#f0b840'));
    tiles.push(paintBy(tube([...Array(9)].map((_, i) => { const q = f(i / 8, 0.5); return [q[0], q[1] + 0.1, q[2]]; }), () => 0.17, 24, 8), () => '#d08830'));
    for (const e of [-1, 1]) { const q = f(e < 0 ? 0 : 1, 0.5); tiles.push(paintBy(tube([[q[0], q[1], q[2]], [q[0] + e * 0.7, q[1] + 0.35, q[2]], [q[0] + e * 0.65, q[1] + 1.0, q[2]]], (u) => 0.18 * (1 - u * 0.8), 8, 6), () => '#f0b840')); }
  };
  roof(12.6, 5.4, 5.6, 1.7); roof(7.4, 3.6, 7.5, 1.5);
  p.push(at(box(5.6, 1.1, 1.8), '#7c1810', [0, 7.2, -0.6]));
  const back = [];
  if (raised) {
    // 下からの灯りで明るい、ひだのある奥の幕
    const curtain = loft((u, v) => [mix(-5, 5, u), mix(0.7, 4.9, v), -1.9 + Math.abs(Math.sin(u * 44)) * 0.24 * (1.1 - v * 0.6)], 132, 10, 1, 1);
    back.push(paintBy(curtain, (x, y) => new THREE.Color('#e8481c').lerp(C.set('#38060c'), clamp((y - 0.7) / 3.6 + Math.abs(x) * 0.06)).multiplyScalar(0.55 + 0.45 * Math.abs(Math.sin((x + 5) * 6.9)))));
    back.push(at(new THREE.CircleGeometry(1.25, 40), '#c87818', [0, 2.7, -1.6]), at(torus(1.25, 0.11, 48), '#ffd060', [0, 2.7, -1.55]), at(torus(0.92, 0.05, 40), '#ffd060', [0, 2.7, -1.55]));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; back.push(at(ball(0.2), '#ffe090', [Math.cos(a) * 0.55, 2.7 + Math.sin(a) * 0.55, -1.56], [0, 0, a], [1.5, 0.55, 0.2])); }
    for (let i = 0; i < 9; i++) back.push(at(ball(0.17), '#ffb040', [-4.4 + i * 1.1, 0.78, 0.9], null, [1, 0.7, 1]));
  }
  for (const x of [-4.2, -2.6, 2.6, 4.2]) lanternG(lamps, x, 4.25, 1.15, 1, '#ff9430');
  g.add(solid(p, gloss()), solid(tiles, gloss()), new THREE.Mesh(mergeGeometries(lamps), glowM()));
  if (back.length) g.add(new THREE.Mesh(mergeGeometries(back.map((q) => (q.index ? q.toNonIndexed() : q))), once('stagelit', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
  return g;
};
// 水に映るさかさの姿
const mirrored = (o, level) => { const m = o.clone(true); m.position.y = 2 * level - o.position.y; m.scale.y = -o.scale.y; m.rotation.x = -o.rotation.x; m.traverse((q) => { q.castShadow = q.receiveShadow = false; }); return m; };

// ───── 金の竜。胴は細く長く、顔はやさしい
const dragonBody = (pts, R, nu, taper = true) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), parts = [], L = curve.getLength();
  const rad = (u) => R * (taper ? 0.22 + 0.78 * Math.min(1, u * 2.4) : 1);
  parts.push(paintBy(tube(pts, rad, nu, 12, Math.round(L / 1.6), 2), () => '#ffffff'));
  parts.push(paintBy(tube(pts.map((p) => [p[0], p[1] - R * 0.42, p[2] + R * 0.34]), (u) => rad(u) * 0.66, nu, 8), () => '#ffe8b0'));
  const n = Math.round(L / (R * 0.95));
  for (let i = 1; i < n; i++) {
    const u = i / n, q = curve.getPointAt(u), t = curve.getTangentAt(u), up = V3(0, 1, 0).addScaledVector(t, -t.y).normalize(), r = rad(u);
    const g = cone(r * 0.34, r * 1.15, 4).scale(0.45, 1, 1.4);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), up.clone().addScaledVector(t, -0.55).normalize()));
    parts.push(paintBy(g, () => (i % 2 ? '#ff5424' : '#ff8c20')).translate(q.x + up.x * r * 1.2, q.y + up.y * r * 1.2, q.z + up.z * r * 1.2));
  }
  return parts;
};
// 頭。鼻先が +z
const dragonHead = () => once('head', () => {
  const p = [], gold = '#ffb428';
  p.push(at(ball(0.9, 18, 12), gold, [0, 0, 0], null, [1, 0.9, 1.1]), at(ball(0.56, 14, 10), gold, [0, 0.02, 1.05], null, [1, 0.72, 1.35]), at(ball(0.5, 14, 8), '#ffe0a0', [0, -0.62, 0.75], [0.35, 0, 0], [0.9, 0.36, 1.5]), at(ball(0.34), '#e83c28', [0, -0.4, 0.85], [0.2, 0, 0], [1, 0.3, 1.8]));
  for (const e of [-1, 1]) {
    p.push(at(ball(0.25), '#fffaf0', [e * 0.46, 0.38, 0.72]), at(ball(0.13), INK, [e * 0.49, 0.4, 0.93]), at(ball(0.045, 6, 4), '#ffffff', [e * 0.44, 0.46, 1.04]), at(torus(0.3, 0.09, 12, Math.PI), '#ff6420', [e * 0.46, 0.46, 0.76]), at(ball(0.13), '#f8a830', [e * 0.26, 0.28, 1.72]));
    for (const [a, b, c, r] of [[[e * 0.45, 0.6, -0.1], [e * 0.85, 1.45, -0.55], [e * 0.75, 2.05, -1.25], 0.13], [[e * 0.85, 1.45, -0.55], [e * 1.35, 1.75, -0.6], [e * 1.6, 2.2, -0.9], 0.07]]) p.push(paintBy(tube([a, b, c], (u) => r * (1 - u * 0.7), 8, 6), () => '#f8e4b0'));
    p.push(paintBy(tube([[e * 0.3, 0.1, 1.7], [e * 1.2, 0.3, 1.9], [e * 1.9, -0.2, 1.4], [e * 2.3, 0.4, 0.6]], (u) => 0.09 * (1 - u * 0.85), 20, 6), () => '#ffc848'));
    for (let k = 0; k < 6; k++) p.push(paintBy(tube([[e * 0.65, 0.3 - k * 0.22, -0.2], [e * (1.25 + (k % 2) * 0.25), 0.55 - k * 0.3, -0.8], [e * (1.15 + (k % 2) * 0.5), 1.0 - k * 0.36, -1.6]], (u) => 0.19 * (1 - u * 0.92), 8, 6), () => (k % 2 ? '#ff4c1c' : '#ffa020')));
    for (let k = 0; k < 3; k++) p.push(at(cone(0.06, 0.2, 5), '#fff8e8', [e * (0.34 - k * 0.04), -0.3, 1.05 + k * 0.28], [Math.PI, 0, 0]));
  }
  return mergeGeometries(p);
});
const head = (s) => { const o = new THREE.Mesh(dragonHead(), once('headm', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4, emissive: '#4c2600', emissiveIntensity: 0.4 }))); o.scale.setScalar(s); o.castShadow = true; return o; };

// ───── 飛ぶ粒 (水しぶき、火花、紙の灯り)
const dot = () => once('dot', () => canvasTex(64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.45, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
const spray = (n, color, size) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const o = fx(new THREE.Points(g, new THREE.PointsMaterial({ map: dot(), color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))); o.frustumCulled = false; return o;
};
// from から dir へ吹き出して落ちる
const blow = (o, t, from, dir, spread, fall) => {
  const A = o.geometry.attributes.position, n = A.count;
  for (let i = 0; i < n; i++) { const k = (t * 0.9 + i * 0.618) % 1, a = i * 2.4, s = spread * k * ((i % 7) / 7 + 0.3); A.setXYZ(i, from[0] + dir[0] * k + Math.cos(a) * s, from[1] + dir[1] * k - fall * k * k + Math.sin(a * 1.7) * s, from[2] + dir[2] * k + Math.sin(a) * s); }
  A.needsUpdate = true;
};

// ───── 池
const pondMat = (opacity) => new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { t: { value: 0 }, deep: { value: new THREE.Color('#0c4438') }, sky: { value: new THREE.Color('#9cc8c8') }, a: { value: opacity }, night: { value: 0 } },
  vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: `uniform float t,a,night;uniform vec3 deep,sky;varying vec3 w;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    // 途切れた細い波。行ごとに長さと位置を変える
    float dash(float s,float d,float rows,float len,float keep){
      float y=d*rows+(n(vec2(s*.8,d*.5+t*.25))-.5)*.9, row=floor(y);
      float x=s/len+h(vec2(row,3.))*9.+t*(h(vec2(row,9.))-.5)*.14, seg=floor(x), f=fract(x);
      float on=step(keep,h(vec2(seg,row)));
      return on*smoothstep(.16,0.,abs(fract(y)-.5))*pow(sin(f*3.14159),2.);
    }
    void main(){
      vec2 p=w.xz;
      // s は画面の横、d は画面の奥行き
      float s=(p.x-p.y)*.7071, d=(p.x+p.y)*.7071;
      float big=n(p*.11+vec2(t*.03,0.)), soft=n(vec2(s*.45,d*.16)+vec2(0.,t*.12));
      vec3 c=mix(deep,deep*1.6+vec3(0.,.025,.01),big);
      c=mix(c,sky,smoothstep(.45,.95,soft)*.16);
      // 画面の縦に長い、ゆるい映り込み
      c=mix(c,sky*.8,smoothstep(.62,.92,n(vec2(s*1.1+n(vec2(d*1.6,t*.5))*.8,d*.12)))*.14*(1.-night*.8));
      float wave=dash(s,d,2.3,1.7,.74)+dash(s+7.,d+3.,4.1,.8,.83)*.6;
      c=mix(c,sky*1.15+vec3(.04),clamp(wave,0.,1.)*(.42-night*.16));
      vec2 cell=floor(p/3.2), f=p/3.2-cell-.5-(vec2(h(cell),h(cell+7.))-.5)*.4; float k=fract(t*.22+h(cell+3.));
      float ring=smoothstep(.022,0.,abs(length(f)-k*.42))*(1.-k)*step(.66,h(cell+11.));
      c+=sky*ring*.28;
      // 灯りの映り。縦に長く、横の波で切れる
      if(night>0.){
        for(int i=0;i<2;i++){
          float fi=float(i), cs=floor(s/3.1+fi*.5), cd=floor(d/11.+h(vec2(cs,fi)));
          if(h(vec2(cs,cd+fi*17.))<.7)continue;
          float ls=(cs-fi*.5+.3+.4*h(vec2(cs,cd+1.)))*3.1;
          float ld=(cd-h(vec2(cs,fi))+.5)*11.;
          float wob=(n(vec2(d*3.3,t*1.6+cs))-.5)*.42+(n(vec2(d*9.,t*2.3))-.5)*.16;
          float wid=.07+.13*n(vec2(d*5.-t,cs));
          float col=exp(-pow((s-ls+wob)/wid,2.));
          float fall=exp(-pow((d-ld)/2.2,2.));
          float cut=smoothstep(.34,.62,n(vec2(cs*3.,d*6.5+t*.9)));
          vec3 lc=h(vec2(cd,cs))<.7?vec3(1.,.42,.08):vec3(1.,.72,.25);
          c+=lc*col*fall*cut*night*.75;
          c+=lc*exp(-pow((s-ls)/.7,2.))*fall*night*.07;
        }
      }
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }`,
});
const pond = (size, opacity) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), pondMat(opacity))); o.renderOrder = 2; return o; };

// ───── 空。k: 0 雨あがりの朝 1 夕方 2 夜
const SKY = [['#5ca0d8', '#b4dce4', '#f8ecc8'], ['#3c3870', '#d8707c', '#ffc070'], ['#060a24', '#142c50', '#3c5468']];
const skyAt = (k, i) => new THREE.Color(SKY[Math.min(1, k | 0)][i]).lerp(C.set(SKY[Math.min(2, (k | 0) + 1)][i]), clamp(k - Math.min(1, k | 0)));
const paintSky = (g, W, H, k) => {
  const q = g.createLinearGradient(0, 0, 0, H); [0, 0.5, 1].forEach((s, i) => q.addColorStop(s, '#' + skyAt(k, i).getHexString())); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(12), night = clamp(k - 1);
  if (night > 0.2) { g.fillStyle = `rgba(255,250,220,${night})`; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(r() * W, r() * H * 0.55, r() * 1.3 + 0.3, 0, TAU); g.fill(); } g.beginPath(); g.arc(W * 0.76, H * 0.13, H * 0.035, 0, TAU); g.fill(); }
  // 石灰岩の山と朝もや
  for (let layer = 0; layer < 3; layer++) {
    const base = H * (0.34 + layer * 0.13), col = skyAt(k, 1).lerp(C.set(['#3c6c60', '#2c5844', '#1c4030'][layer]), 0.35 + layer * 0.22).multiplyScalar(1 - night * 0.55);
    g.fillStyle = '#' + col.getHexString(); g.beginPath(); g.moveTo(0, H);
    const rim = [], creases = [];
    for (let x = -40; x < W + 80;) {
      const w = 40 + r() * 90, h = (34 + r() * 96) * (1 - layer * 0.18) * H / 600, lean = (r() - 0.5) * 0.3;
      g.lineTo(x, base); const top = [[x, base]];
      for (let i = 1; i < 12; i++) { const u = i / 12, y = base - h * Math.sin(Math.PI * Math.min(1, Math.max(0, u + lean * Math.sin(Math.PI * u)))) ** 0.55 * (1 + (r() - 0.5) * 0.24); top.push([x + w * u, y]); g.lineTo(x + w * u, y); if (i % 3 === 2) creases.push([x + w * u, y, h * (0.2 + r() * 0.4)]); }
      top.push([x + w, base]); rim.push(top); x += w;
    }
    g.lineTo(W, H); g.fill();
    // 木の茂みと縦の割れ目、光の当たる稜線
    g.fillStyle = '#' + col.clone().multiplyScalar(1.18).getHexString();
    for (const top of rim) for (const [x, y] of top.slice(2, -2)) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + (r() - 0.5) * 9, y + r() * 9, 1.5 + r() * 2.6, 0, TAU); g.fill(); }
    g.strokeStyle = '#' + col.clone().multiplyScalar(0.68).getHexString(); g.lineWidth = 2;
    for (const [x, y, len] of creases) { g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x - 2 + r() * 4, y + len * 0.5); g.lineTo(x - 4 + r() * 8, y + len); g.stroke(); }
    g.strokeStyle = night > 0.2 ? `rgba(150,190,255,${0.4 - layer * 0.08})` : `rgba(255,240,200,${0.35 - layer * 0.08})`; g.lineWidth = 1.6;
    for (const top of rim) { g.beginPath(); top.slice(5).forEach(([x, y], i) => (i ? g.lineTo(x, y + 1) : g.moveTo(x, y + 1))); g.stroke(); }
    const m = g.createLinearGradient(0, base - 24, 0, base + 40); m.addColorStop(0, 'rgba(255,255,255,0)'); m.addColorStop(0.6, `rgba(235,245,240,${0.28 * (1 - night * 0.45)})`); m.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = m; g.fillRect(0, base - 24, W, 64);
  }
};

// ───── 締め。岸の観客の後ろから、竜と舞台と水に映る姿
const finale = (fixed) => {
  const g = new THREE.Group(); g.position.set(-300, 0, -300); g.rotation.y = Math.PI / 4; g.visible = false; fixed.add(g);
  const stageG = pavilion(true); stageG.position.set(0, 0, -9); stageG.scale.setScalar(1.25); g.add(stageG, mirrored(stageG, 0));
  // 水から躍り上がる竜。1 つの胴が 2 度水をくぐる
  const dragon = new THREE.Group();
  const body = solid(dragonBody([[-13, -1.2, -2], [-11, 3.6, -2], [-7.6, 4.4, -1], [-5.6, -0.6, 0], [-3.4, -0.8, 0.5], [-1.4, 3.6, 0], [-3.6, 7.6, -1], [-1.6, 10.6, -1.5], [2.6, 10.6, -1], [4.2, 8.4, 0.6], [3.0, 7.6, 2.0]], 0.95, 150), goldM());
  const tail = solid(dragonBody([[13.5, -1.2, -3], [11.8, 4.6, -3], [8.6, 5.0, -2], [6.6, -1.2, -1]], 0.66, 50, false), goldM());
  const h = head(1.75); h.position.set(2.4, 7.5, 2.8); h.rotation.set(0.2, -0.25, 0);
  dragon.add(body, tail, h); g.add(dragon);
  const shadow = mirrored(dragon, 0); g.add(shadow);
  const water = pond(140, 0.62); g.add(water);
  const water2 = spray(220, '#bfeaff', 0.34), fire = spray(160, new THREE.Color('#ffa020').multiplyScalar(1.5), 0.42), splash = spray(240, '#d8f4ff', 0.3); g.add(water2, fire, splash);
  // すだれを上げて、腰まで水に入っておじぎをする人たち
  const crew = [[-6.6, 1.6, 0], [-4.9, 3.2, 1], [-8.6, 3.4, 2], [6.4, 1.8, 3], [8.4, 3.4, 0], [4.8, 4.0, 2]].map(([x, z, k]) => { const o = human(k, x, -0.1, z, -x * 0.03, 1.3); g.add(o); return o; });
  for (const [x, z, k] of [[-9.6, 0.6, 1], [9.8, 0.4, 2], [0.4, 5.2, 3]]) { const d = doll(k, 1.1); d.position.set(x, 0, z); g.add(d); }
  // 手前の低い岸と、観客の後ろ姿。まん中は水が見えるように空ける
  const bank = [], r = rng(33);
  for (const [x, z, w] of [[-13, 14, 13], [13, 14.5, 13]]) bank.push(at(ball(1, 18, 10), '#1c2c1c', [x, -0.7, z], null, [w / 2 + 2, 1.1, 3.4]));
  for (let i = 0; i < 520; i++) { const e = i % 2 ? 1 : -1, a = r() * TAU, f = Math.sqrt(r()) * 0.96, x = e * 13 + Math.cos(a) * f * 8.4, z = 14 + Math.sin(a) * f * 3.3, y = -0.75 + 1.1 * Math.sqrt(1 - f * f); bank.push(blade([x, y, z], [x + (r() - 0.5) * 0.6, y + 0.35 + r() * 0.55, z + (r() - 0.5) * 0.4], 0.055, ['#3c6c34', '#54883c', '#2c5430'][i % 3])); }
  for (let i = 0; i < 18; i++) { const e = i % 2 ? 1 : -1, x = e * (5.4 + r() * 3), z = 11.4 + r() * 4.5; bank.push(at(ball(1, 7, 5), ['#343c38', '#282e2a', '#40443a'][i % 3], [x, -0.18, z], [r(), r() * 3, 0], [0.2 + r() * 0.3, 0.18, 0.2 + r() * 0.25])); }
  for (let i = 0; i < 46; i++) { const e = i % 2 ? 1 : -1, x = e * (6.4 + r() * 12), z = 11.8 + r() * 4; const o = human(i % 4, x, -0.45 + r() * 0.25, z, Math.PI + (r() - 0.5) * 0.7 + e * 0.15, 0.9 + r() * 0.3); g.add(o); }
  for (let i = 0; i < 18; i++) bambooClump(bank, r, (i % 2 ? 1 : -1) * (15 + r() * 14), -0.6, -12 - r() * 10, 1, 9);
  g.add(solid(bank, once('shore', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }))));
  const lamps = []; for (let i = 0; i < 26; i++) { const e = i % 2 ? 1 : -1; lanternG(lamps, e * (7 + r() * 15), 0.2, -3 - r() * 10, 1.1, i % 3 ? '#ff9c30' : '#ffd060'); }
  const floats = new THREE.Mesh(mergeGeometries(lamps), glowM()); g.add(floats, mirrored(floats, 0));
  const sky = []; for (let i = 0; i < 22; i++) { const q = []; lanternG(q, 0, 0, 0, 0.8 + r() * 0.5, '#ffb040'); const o = new THREE.Mesh(mergeGeometries(q), glowM()); o.userData.p = [(r() - 0.5) * 40, r() * 18, -14 - r() * 6, r() * 6]; sky.push(o); g.add(o); }
  return { g, update(t, a) {
    const rise = ease(0, 2.6, a); dragon.position.y = mix(-12, 0, rise) + Math.sin(t * 1.1) * 0.25; shadow.position.y = -dragon.position.y;
    h.rotation.z = Math.sin(t * 0.9) * 0.08; water.material.uniforms.t.value = t; water.material.uniforms.night.value = 1; water.material.uniforms.sky.value.set('#3c5878'); water.material.uniforms.deep.value.set('#04201c');
    const y = dragon.position.y;
    blow(water2, t, [1.9, 6.6 + y, 5.6], [-3.4, 1.6, 4], 1.4, 6.5); blow(fire, t * 1.3, [2.9, 6.6 + y, 5.6], [3.8, 2.6, 3], 1.6, 3);
    const A = splash.geometry.attributes.position; const spots = [[-13, -2], [-5.6, 0], [-3.4, 0.5], [6.6, -1], [13.5, -3]];
    for (let i = 0; i < A.count; i++) { const [x, z] = spots[i % 5], k = (t * 0.8 + i * 0.618) % 1, q = i * 2.4; A.setXYZ(i, x + Math.cos(q) * (0.4 + k * 2), Math.sin(k * Math.PI) * (1 + (i % 9) * 0.3), z + Math.sin(q) * (0.4 + k * 2)); } A.needsUpdate = true;
    crew.forEach((o, i) => { o.rotation.x = 0.55 * Math.max(0, Math.sin(t * 1.5 - i * 0.25)) ** 2; });
    for (const o of sky) { const [x, py, z, ph] = o.userData.p; o.position.set(x + Math.sin(t * 0.3 + ph) * 0.8, 3 + ((py + t * 0.7) % 18), z); }
  } };
};

// ───── 村から観客の石段まで
const scenery = (group, anim) => {
  const r = rng(71), S = stage(), movers = [];
  const add = (p, m) => { const o = solid(p, m); group.add(o); return o; };
  const onPath = (x, z, pad = 0.8) => [[8, 31, 19, 30], [13, 24, 27, 33], [-12, 0, 19, 28], [-10, -2, 8, 21], [-21, -8, 4, 20], [-20, -9, -15, 5], [-34, -20, -13, -3], [-34, -28, -25, -5], [-58, -33, -27, -17], [-58, -46, -37, -19]].some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad);

  // ① 朝の村。稲の苗、わらぶきの家、バナナと竹、竹の手すり
  { const p = [], tufts = [[], [], [], [], []], gr = { at: (x) => tufts[x < 15.5 ? 0 : x < 24 ? 1 : 2] };
    for (const [x0, z0, nx, nz] of [[24.5, 30.5, 8, 6], [9, 29.8, 8, 5]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + i * 1.15 + (r() - 0.5) * 0.3, z = z0 + j * 1.15 + (r() - 0.5) * 0.3; for (let k = 0; k < 4; k++) { const a = k * 1.7 + r(); gr.at(x).push(stick([x, WATER, z], [x + Math.cos(a) * 0.22, WATER + 0.45 + r() * 0.25, z + Math.sin(a) * 0.22], 0.025, ['#8cc83c', '#a4d850'][k % 2], 3)); } }
    // 田を区切る曲がった畦
    for (const pts of [[[23.8, 29.8], [28, 30.4], [31, 29.6], [34, 30.6]], [[23.8, 29.8], [23.2, 33], [24.4, 36], [23.6, 38]], [[8, 29], [12, 29.4], [15, 28.8], [18.5, 29.6]], [[18.5, 29.6], [19, 32], [18, 35]]]) p.push(paintBy(tube(pts.map(([x, z]) => [x, WATER, z]), () => 0.38, 24, 8), (x, y) => (y > WATER + 0.18 ? '#6ca83c' : '#8a6a44')));
    for (const [x, z, w, d] of [[27, 13, 14, 7], [11, 14, 11, 6]]) {
      const g = new THREE.SphereGeometry(1, 56, 22, 0, TAU, 0, Math.PI / 2), A = g.attributes.position;
      for (let i = 0; i < A.count; i++) { const a = Math.atan2(A.getZ(i), A.getX(i)), y = A.getY(i), k = 1 + 0.07 * Math.sin(a * 5 + x) + 0.04 * Math.sin(a * 11); A.setXYZ(i, A.getX(i) * k, y > 0.05 ? y ** 0.8 + 0.05 * Math.sin(a * 9 + y * 17) * (1 - y) : y, A.getZ(i) * k); }
      p.push(paintBy(g, (a, y, b) => { const q = Math.sin(a * 17 + b * 9) + Math.sin(a * 7 - b * 23); if (y < 0.3 + q * 0.02) return '#4a3420'; if (y < 0.43 + q * 0.05) return '#a48450'; return q > 0.9 ? '#8cb844' : q < -0.8 ? '#447c2c' : '#5c9438'; }).applyMatrix4(place([x, WATER - 0.2, z], null, [w / 2, 0.9, d / 2])));
      for (let i = 0; i < 150; i++) { const a = r() * TAU, f = 0.45 + r() * 0.47, gx = x + Math.cos(a) * f * w / 2, gz = z + Math.sin(a) * f * d / 2, gy = WATER - 0.22 + 0.9 * Math.sqrt(1 - f * f) ** 0.8; for (let k = 0; k < 3; k++) gr.at(gx).push(blade([gx, gy, gz], [gx + (r() - 0.5) * 0.5, gy + 0.25 + r() * 0.35, gz + (r() - 0.5) * 0.5], 0.04, ['#90cc48', '#b0dc58', '#5c9c34'][k])); }
    }
    // 道の土手と岸
    const zsides = (x0, x1, z0, z1, h) => { for (const [z, e] of [[z0, -1], [z1, 1]]) { const edge = [...Array(13)].map((_, i) => [mix(x0, x1, i / 12), h, z]); bank(tufts[x0 < 15.5 ? 3 : 4], r, edge, edge.map(() => [0, e]), e > 0 ? 1.6 : 1.3, gr); } };
    zsides(17, 22, 21, 27, 1.2); zsides(8, 13.4, 21, 27, 3);
    // 道の端の台は、3辺を1本の土手にして角を合わせる
    { const edge = [], out = [], k = 1.3 / 1.6;
      for (let i = 0; i <= 12; i++) { edge.push([26 + i / 3, 1.2, 21]); out.push([i < 12 ? 0 : 1, -k]); }
      for (let i = 1; i < 12; i++) { edge.push([30, 1.2, 21 + i * 0.5]); out.push([1, 0]); }
      for (let i = 12; i >= 0; i--) { edge.push([26 + i / 3, 1.2, 27]); out.push([i < 12 ? 0 : 1, 1]); }
      bank(tufts[4], r, edge, out, 1.6, gr); }
    // 道のすぐ横の大きな水牛
    { const q = []; buffaloG(q); const o = muddy(solid(q, hideM()), 1.0); o.position.set(20.6, WATER - 0.1, 30.2); o.rotation.y = 0.55; o.scale.setScalar(1.35); group.add(o); anim.push((t) => { o.position.y = WATER - 0.1 + Math.sin(t * 1.4) * 0.05; o.rotation.z = Math.sin(t * 0.8) * 0.03; }); }
    hut(p, 24, 0.05, 14.2, 0.5); hut(p, 31, 0, 13, 0.25, 3); hut(p, 11.5, 0.05, 15.2, 0.9, 3.4);
    for (const [x, z] of [[28, 15], [20.8, 13.2], [8.6, 16.4], [15, 14]]) banana(p, r, x, 0, z);
    for (const [x, z] of [[34, 15], [22, 11.5], [7.5, 13], [18, 12]]) bambooClump(p, r, x, 0, z, 6, 4.6);
    // 田植えをする人
    for (const [x, z, k] of [[26.5, 32.5, 1], [30, 34, 0], [12.5, 32, 2]]) { const o = human(k, x, WATER - 0.15, z, 0.7, 0.95); o.rotation.x = 0.45; group.add(o); anim.push((t) => { o.rotation.x = 0.35 + 0.3 * Math.sin(t * 1.3 + x); }); }
    add(p);
    for (const q of tufts) if (q.length) add(q).castShadow = false;
    // あひるの列。最後の 1 羽だけ逆を向く
    const ducks = [...Array(6)].map((_, i) => { const d = critter(duckG()); d.scale.setScalar(i ? 0.9 : 1.2); group.add(d); return d; });
    anim.push((t) => ducks.forEach((d, i) => { const a = t * 0.22 - i * 0.2; d.position.set(27 + Math.cos(a) * 6.5, WATER - 0.05 + Math.sin(t * 3 + i) * 0.03, 38.5 + Math.sin(a) * 2); d.rotation.y = Math.atan2(-Math.sin(a) * 6.5, Math.cos(a) * 2.2) + (i === 5 ? Math.PI : 0); }));
  }
  // 蓮。朝の池から舟着きまで
  { const p = [];
    for (let i = 0; i < 200; i++) { const x = -20 + r() * 60, z = 8 + r() * 36; if (onPath(x, z, 1) || (z > 18 && z < 33 && x > 8)) continue; lotus(p, r, x, z, r() < 0.14); }
    for (const x of S.LEAVES) for (const e of [-1, 1]) lotus(p, r, x + (r() - 0.5), 31 + e * (2.4 + r()), true);
    add(p, gloss()).castShadow = false; }
  // ② 舟の市場。傘、かご、猫
  { const p = [];
    const FRUIT = ['#f0a020', '#70b830', '#d83428', '#e8d060', '#c04c80'], HULL = ['#8c5830', '#6c3c20', '#a06834'];
    // 足場の舟。端に果物とかごと日よけ
    [[-6, 21.17, 1.17, 0], [-6, 23.5, 1.2, 1], [-6, 25.83, 1.17, 2], [-6, 10.5, 1.5, 1], [-6, 13.5, 1.5, 0]].forEach(([x, z, w, c], i) => {
      const end = deckBoat(p, x, z, 3, 6, w, HULL[c]);
      const [ax, ay, az] = end(-1), [bx, by, bz] = end(1);
      if (i % 2 === 0) awning(p, ax + 0.1, ay - 0.1, az, w * 0.75, [['#e8502c', '#f4e0b0'], ['#2c8c80', '#f4e0b0'], ['#e0a020', '#8c2418']][i % 3]);
      else for (const d of [-0.42, 0.42]) basket(p, ax, ay - 0.1, az + d, 1.1, FRUIT[(i + (d > 0)) % 5]);
      basket(p, bx, by - 0.1, bz, 1.2, FRUIT[(i * 2) % 5]);
      for (let k = 0; k < 5; k++) p.push(at(ball(0.2, 8, 6), FRUIT[i % 5], [bx - 0.6 - (k % 2) * 0.28, by - 0.05 + (k === 4 ? 0.25 : 0), bz + (k - 2) * 0.22]));
    });
    add(p);
    const afloat = [];
    const boats = [[-13.8, 25, 0.5, 4.6], [-12.8, 19.3, -0.5, 3.6], [1.6, 30, -0.8, 5.4], [-7, 32, 0.15, 4], [1.5, 17.5, 0.9, 4.6], [-1.5, 5.5, 1.2, 3.4], [-12, 31, 1.0, 3.2]];
    boats.forEach(([x, z, ry, L], i) => {
      const um = ['#d8341c', '#f0a818', '#2c8c70', '#e86c28', '#c8243c', '#3c78b0'][i % 6];
      boatG(afloat, x, WATER + 0.45, z, ry, L, HULL[i % 3]); const c = Math.cos(ry), s = Math.sin(ry), on = (d, e = 0) => [x + c * d + s * e, z - s * d + c * e];
      const [ux, uz] = on(L * 0.2); umbrella(afloat, ux, WATER + 0.3, uz, L * 0.27, um);
      const [a, b] = on(-0.3); basket(afloat, a, WATER + 0.3, b, 1.1, FRUIT[i % 5]);
      const [d, e] = on(0.3, -0.35); basket(afloat, d, WATER + 0.3, e, 0.8, FRUIT[(i + 2) % 5]);
      const [hx, hz] = on(-L * 0.32); group.add(human(i % 4, hx, WATER + 0.2, hz, Math.PI / 4 + (i % 3 - 1) * 0.4, 0.85));
    });
    for (const [x, z] of [[-16, 33], [-17, 27], [-15.5, 21], [2, 13], [-2, 6]]) bambooClump(afloat, r, x, WATER, z, 7, 5.5);
    add(afloat).castShadow = false;
    // 舟で寝ている猫。玉が近づくと顔を上げる
    const cat = new THREE.Group(), body = [at(ball(0.4), '#e0a050', [0, 0.2, 0], null, [1.3, 0.65, 1]), paintBy(tube([[0.5, 0.1, 0], [0.3, 0.1, 0.45], [-0.3, 0.1, 0.45]], () => 0.08, 10, 6), () => '#c88438')], hd = [at(ball(0.25), '#e8ac58', [0, 0, 0])];
    for (const e of [-1, 1]) hd.push(at(cone(0.09, 0.18, 4), '#c88438', [e * 0.14, 0.24, 0]), stick([e * 0.05, 0.03, 0.235], [e * 0.15, 0.03, 0.21], 0.014, INK, 4));
    const hg = solid(hd); hg.position.set(-0.45, 0.25, 0.15); cat.add(solid(body), hg); cat.position.set(-9.9, 3.0, 23.5); cat.scale.setScalar(1.2); cat.rotation.y = 0.7; group.add(cat);
    let look = 0; anim.push((t, w) => { const near = Math.hypot(w.ball.x + 9, w.ball.z - 24) < 6 ? 1 : 0; look += (near - look) * 0.06; hg.position.y = 0.18 + look * 0.32; hg.rotation.z = (1 - look) * 0.3; });
  }
  // かえる。玉が近づくと跳ぶ
  { const q = [at(ball(0.28), '#48a838', [0, 0.18, 0], null, [1.1, 0.75, 1]), at(ball(0.2), '#e8e890', [0, 0.1, 0.12], null, [1, 0.6, 1])];
    for (const e of [-1, 1]) q.push(at(ball(0.11), '#58b840', [e * 0.15, 0.4, 0.12]), at(ball(0.055), INK, [e * 0.16, 0.42, 0.21]), at(ball(0.13), '#388c2c', [e * 0.28, 0.08, -0.08], null, [1, 0.6, 1.5]));
    const frog = solid(q, gloss()); group.add(frog); let j = -9;
    anim.push((t, w) => { if (Math.hypot(w.ball.x - 2.5, w.ball.z - 31) < 4 && w.t - j > 3) j = w.t; const a = clamp((w.t - j) / 1.2); frog.position.set(2.5 - Math.sin(a * Math.PI) * 0.4, 1.4 + Math.sin(a * Math.PI) * 2.2, 28.8); frog.rotation.y = 0.7 + a * TAU; }); frog.scale.setScalar(1.2);
    add([at(pole(1, 0.8, 0.14, 18), '#3c9448', [2.5, 1.32, 28.8]), stick([2.5, WATER, 28.8], [2.5, 1.3, 28.8], 0.09, '#4c8c34')]);
  }
  // ③ 夕方の舞台と、水の上の人形たち
  const show = new THREE.Group(); group.add(show);
  { const stageAdd = (p, m) => { const o = solid(p, m); show.add(o); return o; };
    { const p = []; fan(p, -17, 15, 3, 3, Math.PI / 2); fan(p, -14, -6.5, 3, 3.2, 0);
      for (const [a, b, sd] of [[[-14, 5], [-14, 9], 1], [[-14, -2], [-14, -3.3], 2], [[-14, -9.7], [-14, -11], 3], [[-19.5, -2], [-14, -2], 4], [[-14, 9], [-14, 10.3], 5], [[-14, 13.7], [-14, 15], 6], [[-14, 15], [-14.2, 15], 7]]) curtain(p, a, b, 2.8, sd);
      stageAdd(p, paint()).castShadow = false; }
    const pv = pavilion(false); pv.position.set(-27.5, WATER, 1.5); pv.rotation.y = Math.PI / 4; show.add(pv, mirrored(pv, WATER));
    const cast = [[0, -22.8, 8, 0.9], [1, -23.4, 2.4, 1.6], [2, -22.4, -3.6, 0.7], [3, -10.6, -2, 1.2], [1, -9.8, 3.6, 0.9], [0, -11.4, -8.4, 1], [3, -23.5, 13, 0.8], [1, -12.5, 19.5, 1.3]];
    cast.forEach(([k, x, z, ph], i) => { const d = doll(k, 1.35); show.add(d); anim.push((t) => { const a = t * 0.45 * ph + i; d.position.set(x + Math.sin(a) * 0.9, WATER, z + Math.cos(a * 0.7) * 1.4); d.rotation.set(0, Math.PI / 4 + Math.sin(a * 1.3) * 0.6, Math.sin(t * 2.4 + i) * 0.07); }); });
    // きつねがあひるを追いかける。ときどき、あひるがきつねを追う
    const fox = critter(foxG()), flock = [0, 1, 2].map(() => critter(duckG())); group.add(fox, ...flock);
    anim.push((t) => {
      const turn = (t % 16) > 10, a = turn ? -t * 1.1 : t * 1.1, dir = turn ? -1 : 1;
      const put = (o, q, lift) => { o.position.set(-10.2 + Math.cos(q) * 2.6, WATER + lift, 10 + Math.sin(q) * 2.6); o.rotation.y = Math.atan2(-Math.sin(q) * dir, Math.cos(q) * dir); };
      put(fox, a, Math.abs(Math.sin(t * 6)) * 0.25); flock.forEach((d, i) => put(d, a + dir * (turn ? -1 : 1) * (1.2 + i * 0.55), Math.abs(Math.sin(t * 8 + i)) * 0.14));
    });
    const p = [];
    // 舞台の縁の欄干と、灯りを立てた杭
    for (let z = -14.6; z <= 15; z += 2.3) { p.push(at(pole(0.16, 0.16, 2.4, 8), '#8c1c12', [-20.3, 2.4, z]), at(ball(0.2), '#f0b840', [-20.3, 3.7, z])); if (z < 13) p.push(stick([-20.3, 3.45, z], [-20.3, 3.45, z + 2.3], 0.07, '#c0281c')); }
    stageAdd(p, gloss());
    const l = []; for (let i = 0; i < 20; i++) lanternG(l, -25 + r() * 17, WATER + 0.35, -10 + r() * 20, 0.7, i % 3 ? '#ff9c30' : '#ffd060');
    const keep = l.filter(Boolean); show.add(new THREE.Mesh(mergeGeometries(keep), glowM()));
  }
  // ④ 幕の裏と水の下。腰まで水に入った人の脚、長い竹ざお、木の滑車、糸
  const under = new THREE.Group(); group.add(under);
  { const p = [];
    for (let i = 0; i < 5; i++) {
      const x = -37.6 - (i % 2) * 2, z = -6.5 - i * 4.4, kind = i % 4;
      const cloth = ['#8c5a34', '#2c6c80', '#94403c', '#4c7c3c'][kind];
      for (const e of [-1, 1]) {
        // ひざでまくったズボンと、素足のすね
        { const g = tube([[x + e * 0.75, 4.3, z - e * 0.6], [x + e * 0.95, 6.4, z - e * 0.75], [x + e * 0.45, SURF - 0.7, z - e * 0.4]], (u) => mix(0.44, 0.66, u), 22, 20), A = g.attributes.position, N = g.attributes.normal;
          for (let k = 0; k < A.count; k++) { const u = g.attributes.uv.getY(k), y = A.getY(k), a = g.attributes.uv.getX(k) * TAU / 4, f = 0.09 * Math.sin(y * 7 + Math.sin(a * 2 + i) * 2.6) + 0.06 * Math.sin(a * 6 + y * 1.8); A.setXYZ(k, A.getX(k) + N.getX(k) * f, y + u * 0, A.getZ(k) + N.getZ(k) * f); }
          g.computeVertexNormals();
          const dk = new THREE.Color(cloth).multiplyScalar(0.55), hi = new THREE.Color(cloth).multiplyScalar(1.35);
          p.push(paintBy(g, (px, py, pz) => { const q = Math.sin(py * 7 + Math.sin(px * 4 + pz * 3) * 1.6); return py < 4.9 + Math.sin(px * 6 + pz * 5) * 0.18 || q < -0.75 ? dk : q > 0.85 ? hi : cloth; })); }
        p.push(at(torus(0.45, 0.13, 14), cloth, [x + e * 0.76, 4.35, z - e * 0.6], [Math.PI / 2, 0, 0]));
        p.push(paintBy(tube([[x + e * 0.5, 1.3, z - e * 0.45], [x + e * 0.55, 2.8, z - e * 0.45], [x + e * 0.75, 4.4, z - e * 0.6]], (u) => mix(0.22, 0.36, u), 10, 8), () => SKIN));
        p.push(at(ball(0.45, 12, 8), SKIN, [x + e * 0.55, 1.35, z - e * 0.3], [0, 0.7, 0], [0.8, 0.5, 1.7]));
        // 水に差し入れた腕で竿を握る
        p.push(paintBy(tube([[x + e * 0.2, SURF + 0.2, z + e * 1.3], [x + 1.6, SURF - 1.6, z + e * 1.2], [x + 1.25, 5.3 + e * 0.5, z + e * 0.6]], (u) => mix(0.4, 0.24, u), 14, 9), (px, py) => (py > 6.6 ? cloth : SKIN)));
        p.push(at(ball(0.34, 10, 8), SKIN, [x + 1.2, 5.15 + e * 0.5, z + e * 0.55]));
      }
      p.push(at(pole(0.95, 0.82, 1.3, 16), cloth, [x, SURF - 0.55, z]), at(torus(0.86, 0.16, 20), '#f0b840', [x, SURF - 1.15, z], [Math.PI / 2, 0, 0]));
      // 人形の台。水面のすぐ下に舵と綱車
      const bx = -35.3, bz = z - 1.6;
      p.push(at(pole(1.15, 0.9, 0.5, 18), '#8c4c20', [bx, SURF - 0.3, bz]), at(torus(1.15, 0.12, 24), '#f0b840', [bx, SURF - 0.1, bz], [Math.PI / 2, 0, 0]), at(box(0.12, 1.1, 1.2), '#a06028', [bx, SURF - 1.1, bz], [0, 0.7, 0]));
      for (const e of [-1, 1]) p.push(stick([x + 0.6, 4.6 + e * 0.5, z + e * 0.4], [bx, SURF - 0.8 + e * 0.2, bz + e * 0.5], 0.17, '#d8b458', 8), stick([x + 0.6, 4.6 + e * 0.5, z + e * 0.4], [bx, SURF - 0.8, bz], 0.025, '#f4ecd0', 4));
      p.push(at(torus(0.55, 0.12, 18), '#c08840', [bx, SURF - 1.3, bz], [0, 0.8, 0]), at(pole(0.12, 0.12, 0.4), '#5c3418', [bx, SURF - 1.3, bz], [Math.PI / 2, 0.8, 0]));
      const d = doll(kind, 1.5); d.position.set(bx, SURF, bz); under.add(d); anim.push((t) => { d.position.z = bz + Math.sin(t * 0.8 + i) * 0.5; d.rotation.set(0, 0.8 + Math.sin(t + i) * 0.5, Math.sin(t * 1.7 + i) * 0.08); });
    }
    // ゆれる水草
    for (let i = 0; i < 16; i++) {
      const g = [], far = i < 11, x = far ? -35.5 - r() * 6 : -26 - r() * 5, z = far ? -28 + i * 2.2 : -28 - r() * 2;
      for (let k = 0; k < 6; k++) { const ox = (r() - 0.5) * 1.2, oz = (r() - 0.5) * 1.2, H = 2 + r() * 2.6; g.push(paintBy(tube([[ox, 0, oz], [ox + r() - 0.5, H * 0.4, oz + r() - 0.5], [ox - r() * 0.6, H * 0.7, oz + r() - 0.5], [ox + r() - 0.3, H, oz]], (u) => 0.15 * (1 - u * 0.9), 12, 4), () => ['#38a060', '#68c068', '#1c7c58'][k % 3])); }
      const o = solid(g); o.castShadow = false; o.position.set(x, -0.2, z); under.add(o); anim.push((t) => { o.rotation.z = Math.sin(t * 1.3 + i) * 0.14; o.rotation.x = Math.sin(t * 0.9 + i * 2) * 0.1; });
    }
    for (let z = -27; z < -4; z += 3.1) p.push(stick([-34.6, -1, z], [-34.6, 1.15, z], 0.28, '#6c4c30'));
    // 川底。丸い石を重ねる
    for (let i = 0; i < 46; i++) p.push(at(ball(1, 8, 6), ['#2c4840', '#3c544c', '#24403c'][i % 3], [-43.5 + r() * 7, 0.1 + r() * 0.6, -27 + r() * 23], null, [0.9 + r() * 1.3, 0.5 + r() * 0.5, 0.9 + r() * 1.3]));
    { const o = solid(p); o.castShadow = false; under.add(o); }
    // 足もとから上がる泥のけむり
    for (const [color, size, n, op] of [['#d8b070', 2.2, 150, 0.6], ['#a88450', 3.8, 80, 0.5]]) {
      const mud = spray(n, color, size), A = mud.geometry.attributes.position;
      mud.material.blending = THREE.NormalBlending; mud.material.opacity = op; mud.material.depthWrite = false; under.add(mud);
      anim.push((t) => { for (let i = 0; i < A.count; i++) { const j = i % 5, k = (t * 0.07 + i * 0.618) % 1, a = i * 2.4 + t * 0.2, R = 0.3 + k * 1.6 * ((i % 7) / 7 + 0.3); A.setXYZ(i, -37.6 - (j % 2) * 2 + Math.cos(a) * R * 1.3, 0.8 + k * k * 1.9 + (i % 3) * 0.12, -6.5 - j * 4.4 + Math.sin(a) * R); } A.needsUpdate = true; });
    }
    const bubbles = spray(260, '#d8fff8', 0.34); under.add(bubbles);
    anim.push((t) => { const A = bubbles.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const k = (t * 0.13 + i * 0.618) % 1; A.setXYZ(i, -33 + Math.sin(i * 7.1) * 8 + Math.sin(t * 2 + i) * 0.12, 0.2 + k * (SURF - 0.4), -16 + Math.cos(i * 3.3) * 12); } A.needsUpdate = true; });
    // かめ
    const tq = [at(ball(0.8), '#507c40', [0, 0, 0], null, [1, 0.45, 1.2]), at(ball(0.3), '#90b860', [0, 0.05, 1.1])];
    for (const e of [-1, 1]) tq.push(at(ball(0.06), INK, [e * 0.14, 0.16, 1.35]), at(ball(0.26), '#90b860', [e * 0.8, -0.1, 0.5], null, [1.5, 0.3, 0.7]), at(ball(0.22), '#90b860', [e * 0.65, -0.1, -0.7], null, [1.3, 0.3, 0.7]));
    const turtle = solid(tq, gloss()); under.add(turtle);
    anim.push((t) => { const a = t * 0.25; turtle.position.set(-37 + Math.sin(a) * 1.5, 3.2 + Math.sin(t * 0.9) * 0.4, -15 + Math.cos(a) * 9); turtle.rotation.y = Math.atan2(Math.cos(a) * 1.5, -Math.sin(a) * 9); });
  }
  // 水の下の物は影を落とさない(三角形の節約)
  under.traverse((o) => { o.castShadow = false; });
  // 水の天井とまわりの深み。下から見上げると明るい網目がゆれる
  const deepU = { t: { value: 0 }, a: { value: 0 } };
  const vs = 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
  const lid = fx(new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: deepU, vertexShader: vs,
    fragmentShader: `uniform float t,a;varying vec3 w;
      float net(vec2 p){vec2 q=p+vec2(sin(p.y*1.3+t*.9),cos(p.x*1.1-t*.7))*.7;return pow(1.-abs(sin(q.x)*sin(q.y)),5.);}
      void main(){vec2 p=w.xz;float n=net(p*.75)*.7+net(p*.43+2.)*.6;float glow=exp(-length(p-vec2(-38.,-16.))*.07);
      float far=smoothstep(14.,42.,length(p-vec2(-34.,-16.)));
      vec3 c=mix(vec3(.05,.42,.45),vec3(.75,1.,.92),clamp(n*.85,0.,1.))+vec3(.5,.6,.35)*glow*(.25+n*.5);
      gl_FragColor=vec4(mix(c,vec3(.03,.24,.29),far),a*.96);
      #include <colorspace_fragment>
      }`,
  })));
  lid.position.set(-39, SURF, -16); lid.renderOrder = 3; under.add(lid);
  const wall = fx(new THREE.Mesh(new THREE.CylinderGeometry(40, 40, SURF + 2, 40, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: deepU, vertexShader: vs,
    fragmentShader: `uniform float t,a;varying vec3 w;
      void main(){float h=clamp((w.y+1.)/10.4,0.,1.);float ray=pow(.5+.5*sin((w.x-w.z)*.55+w.y*.35+sin(t*.6+w.x*.2)),6.);
      vec3 c=mix(vec3(.002,.035,.065),vec3(.035,.3,.32),h*h)+vec3(.1,.3,.24)*ray*h;
      float s=(w.x-w.z)*.7071,y=w.y+1.;
      for(int i=0;i<2;i++){float f=float(i),k=s*(.42+f*.3)+f*7.3;
        float rock=.5+f*.2+1.9*(1.-f*.4)*pow(abs(sin(k*1.7)*sin(k*.63+1.)),.6);
        float col=floor(s*(1.6+f)+f*3.),hh=fract(sin(col*78.2)*4375.5);
        float x=abs(fract(s*(1.6+f)+f*3.+sin(y*1.9+col+t*.8)*.16)-.5);
        float weed=step(.55,hh)*smoothstep(.16*(1.-y/(2.+hh*4.)),0.,x)*step(y,2.+hh*4.);
        c=mix(c,vec3(.004,.06,.08)+vec3(.008,.045,.04)*(1.-f),max(smoothstep(.08,-.08,y-rock),weed)*(.45+f*.25));}
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
      }`,
  })));
  wall.position.set(-36, (SURF - 2) / 2, -16); wall.renderOrder = 2; under.add(wall);
  // 水面から差す光の筋
  { const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: deepU,
      vertexShader: 'varying vec2 q;varying float ph;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);ph=modelMatrix[3].x*1.7+modelMatrix[3].z;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float t,a;varying vec2 q;varying float ph;
        void main(){float x=(q.x-.5)*2.;float beam=pow(max(0.,1.-x*x),3.)*(.6+.4*sin(x*7.+t*.8+ph));
        gl_FragColor=vec4(.45,.95,.82,a*beam*pow(q.y,1.6)*(.2+.09*sin(t*1.1+ph)));
        #include <colorspace_fragment>
        }` });
    for (let i = 0; i < 13; i++) { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.1 + r() * 2.2, SURF + 1), mat)); o.position.set(-35 - r() * 6 + (i % 3) * 2.2, SURF / 2 - 0.4, -28 + i * 1.9); o.rotation.set(0, 0.96, -0.3, 'YXZ'); o.renderOrder = 4; under.add(o); }
  }
  // 水の下では手まりが灯りになる
  const halo = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: '#ffb060', transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  const lamp = new THREE.PointLight('#ffc880', 0, 16, 1.3); halo.renderOrder = 6; group.add(halo, lamp);
  // ⑤ 竜。道の下の胴は sheet、頭と水をくぐる胴はここ
  { const arches = new THREE.Group();
    arches.add(solid(dragonBody([[-30, -2.4, -37], [-33, 3.6, -38], [-37, 4.6, -38], [-40, -1.6, -38], [-43, -1.6, -39], [-45.5, 6.4, -39], [-49, 7.4, -38], [-52, -2.4, -38]], 0.8, 110), goldM()));
    const h = head(1.3); h.position.set(-59.8, 3.6, -25.4); h.rotation.y = Math.PI / 2 - 0.15;
    arches.add(solid(dragonBody([[-66, -2, -20], [-65, 4, -21], [-63, 2.6, -24], [-60.4, 3.5, -25.4]], 0.8, 50, false), goldM()), h);
    group.add(arches);
    const sp = spray(150, '#c8f0ff', 0.28), sk = spray(90, new THREE.Color('#ffa020').multiplyScalar(1.5), 0.3); group.add(sp, sk);
    anim.push((t) => { arches.children[0].position.y = Math.sin(t * 1.2) * 0.8; h.position.y = 3.6 + Math.sin(t * 1.6) * 0.2; blow(sp, t, [-57.6, 3.3, -25.6], [3.6, 2.4, -1.8], 0.9, 2.2); blow(sk, t * 1.2, [-57.6, 3.8, -25.4], [2, 3.4, 1.8], 1.1, 2.6); });
  }
  // 土台のきわ。石と草とはすで四角い輪郭を崩し、高い石垣には蛇腹と灯りを付ける
  { const p = [], l = [];
    const base = [[-54, -25, 7, 6, 3.6], [-57, -35, 10, 10, 7.6]].map(([x, z, w, d, h]) => [x + w / 2, z + d / 2, w, d, h]);
    for (const [cx, cz, w, d, h] of base) {
      for (let i = 0; i < (w + d) * 0.9; i++) {
        const side = r() < 0.5, x = cx + (side ? (r() - 0.5) * w : (r() < 0.6 ? 1 : -1) * (w / 2 + 0.2)), z = cz + (side ? (r() < 0.6 ? 1 : -1) * (d / 2 + 0.2) : (r() - 0.5) * d);
        if (base.some(([a, b, c, e]) => Math.abs(x - a) < c / 2 && Math.abs(z - b) < e / 2)) continue;
        p.push(at(ball(1, 6, 4), ['#6c705c', '#848470', '#585c50', '#5c7840'][i % 4], [x, WATER + 0.05, z], [r(), r() * 3, 0], [0.25 + r() * 0.35, 0.2 + r() * 0.25, 0.25 + r() * 0.35]));
        if (r() < 0.25) for (let k = 0; k < 3; k++) p.push(paintBy(tube([[x, WATER, z], [x + (r() - 0.5) * 0.4, WATER + 0.7, z + (r() - 0.5) * 0.4], [x + (r() - 0.5) * 1.1, WATER + 0.9 + r() * 0.7, z + (r() - 0.5) * 1.1]], (u) => 0.07 * (1 - u * 0.9), 6, 4), () => (k % 2 ? '#5c9c40' : '#7cb050')));
      }
      if (!h) continue;
      for (let k = 0; k < 4; k++) {
        const a = -w / 2 + (k + 0.5) * (w / 4), b = -d / 2 + (k + 0.5) * (d / 4);
        lanternG(l, cx + a, h - 1.1, cz + d / 2 + 0.45, 1.1, k % 2 ? '#ff8c28' : '#ffc050'); lanternG(l, cx + w / 2 + 0.45, h - 1.1, cz + b, 1.1, k % 2 ? '#ffc050' : '#ff8c28');
      }
    }
    add(p).castShadow = false; group.add(new THREE.Mesh(mergeGeometries(l), glowM()));
  }
  // ⑥ 夜の観客の石段と灯り
  { const p = [], l = [], seats = new THREE.Group(); seats.position.set(7, 0, 3); group.add(seats);
    for (let k = 0; k < 4; k++) p.push(at(box(20 - k, 1.5, 2.2), ['#b08450', '#9c6c3c'][k % 2], [-68, 7.4 + k * 0.9 - 0.7, -41.6 - k * 2.2]), at(box(20 - k, 11, 2.2), '#4c3424', [-68, 1 + k * 0.9 - 0.7, -41.6 - k * 2.2]));
    for (let k = 0; k < 4; k++) p.push(at(box(20.2 - k, 0.22, 0.3), '#c83820', [-68, 8.05 + k * 0.9, -40.55 - k * 2.2]));
    for (let k = 0; k < 3; k++) for (let i = 0; i < 9 - k; i++) { if (r() < 0.2) continue; seats.add(human((r() * 4) | 0, -76 + i * 1.9 + r() * 0.7 + k, 7.55 + k * 0.9, -41.6 - k * 2.2, 0.3 + r() * 0.6, 0.85 + r() * 0.2)); }
    for (let i = 0; i < 9; i++) { const x = -75 + i * 2.1; p.push(stick([x, 8.8, -39.3], [x, 11.3, -39.3], 0.07, '#8c6030')); lanternG(l, x, 11.5, -39.3, 0.9, i % 2 ? '#ff8c28' : '#ffd060'); }
    seats.add(solid(p), new THREE.Mesh(mergeGeometries(l), glowM()));
    for (const [x, z] of [[-78, -30], [-77, -44], [-62, -47]]) { const q = []; bambooClump(q, r, x, 0, z, 9, 12); add(q); }
  }
  return { under, lid, show, halo, lamp };
};

export default {
  ground: -1.4, trim: null, thick: 0.25,
  // 村・舟・舞台の足場は床板だけにして、下は景色の形で作る
  // 村のあぜ道は、道の切れ目の端だけ土の壁にする
  skirt: (w) => (w.cell.mat === 'station' && w.a[0] === w.b[0] ? Infinity : { station: 0.1, court: 0.12, slide: 0.22 }[w.cell.mat] ?? Infinity),
  dust: [0.2, 0.08, '#e8fff0'],
  floor: Object.fromEntries(['main', 'station', 'court', 'slide', 'tower', 'parlor'].map((k) => [k, ['#ffffff', '#fdfaf6']])),
  mat: (name) => floorMat(name === 'floor' ? 'main' : name),
  side: (name) => sideMat(name === 'floor' ? 'station' : name),
  rails: railsOf,
  sky(g, W, H) { paintSky(g, W, H, 0); },
  sheet(s, { anim }) {
    if (s.skin === 'aze') {
      // 曲がった田のあぜ道
      const nu = s.nu, nv = s.nv, idx = (i, j) => j * (nu + 1) + i, g = new THREE.Group(), p = [], r = rng(8);
      const top = new THREE.Mesh(paintBy(loft((u, v) => s.pts[idx(Math.round(u * nu), Math.round(v * nv))], nu, nv, 2.5, 0.7), () => '#ffffff'), floorMat('station')); top.receiveShadow = true;
      for (const [j, e] of [[0, -1], [nv, 1]]) { const edge = [...Array(nu / 2 + 1)].map((_, i) => s.pts[idx(i * 2, j)]); bank(p, r, edge, edge.map(() => [0, e]), 1.2); }
      { const o = solid(p); o.castShadow = false; g.add(top, o); } return g;
    }
    if (s.skin !== 'scale') return null;
    // 竜の背。上の面はうろこ、下は丸い胴と腹
    const nu = s.nu, nv = s.nv, idx = (i, j) => j * (nu + 1) + i, g = new THREE.Group();
    const top = loft((u, v) => s.pts[idx(Math.round(u * nu), Math.round(v * nv))], nu, nv, 9, 1.5);
    const under = loft((u, v) => { const i = Math.round(u * nu), a = s.pts[idx(i, 0)], b = s.pts[idx(i, nv)], k = v * Math.PI, c = Math.cos(k), q = Math.sin(k), f = 1 + 0.16 * q; return [mix(a[0], b[0], 0.5) + (a[0] - b[0]) * 0.5 * c * f, mix(a[1], b[1], 0.5) - q * 1.9 - 0.03, mix(a[2], b[2], 0.5) + (a[2] - b[2]) * 0.5 * c * f]; }, nu, 12, 9, 2);
    const t1 = new THREE.Mesh(paintBy(top, () => '#ffffff'), goldM()), t2 = new THREE.Mesh(paintBy(under, (x, y) => '#ffe8c0'), goldM());
    t1.receiveShadow = true; g.add(t1, t2);
    const p = [];
    for (let i = 3; i < nu; i += 4) for (const j of [0, nv]) { const a = s.pts[idx(i, j)], e = j ? 1 : -1; p.push(paintBy(tube([[a[0], a[1] - 0.45, a[2]], [a[0] - 0.4, a[1] - 0.25, a[2] + e * 0.55], [a[0] - 1.0, a[1] - 0.5, a[2] + e * 0.75]], (u) => 0.2 * (1 - u * 0.95), 8, 5), () => '#ff6020')); }
    g.add(solid(p, gloss()));
    anim.push(() => {});
    return g;
  },
  mover(m, { anim }) {
    const follow = (g) => anim.push(() => g.position.set(m.px, m.py, m.pz));
    if (m.skin === 'buffalo') {
      const g = new THREE.Group(), p = [], hide = '#5c5860', dark = '#3c3840';
      p.push(at(ball(1, 24, 16), hide, [0, -1.1, 0], null, [2.0, 1.0, 1.55]));
      for (const x of [-1.2, 1.2]) for (const z of [-0.9, 0.9]) p.push(stick([x, -1.4, z], [x, -3.4, z], 0.3, dark, 8));
      const face2 = [];
      face2.push(at(ball(0.7, 18, 12), hide, [0.9, -1.0, 1.75], null, [1, 0.85, 1.1]), at(ball(0.46, 14, 10), '#8c8488', [1.05, -1.2, 2.4], null, [1.15, 0.8, 1]));
      for (const e of [-1, 1]) {
        face2.push(paintBy(tube([[0.9 + e * 0.45, -0.55, 1.7], [0.9 + e * 1.45, -0.4, 1.6], [0.9 + e * 1.75, -0.1, 0.9]], (u) => 0.17 * (1 - u * 0.85), 14, 8), () => '#e8dcc0'), at(ball(0.09), INK, [0.95 + e * 0.42, -0.85, 2.36]), at(ball(0.2), dark, [0.9 + e * 0.9, -0.9, 1.6], null, [1.4, 0.5, 0.7]), at(ball(0.07), INK, [1.05 + e * 0.2, -1.2, 2.86]), at(torus(0.14, 0.03, 8, Math.PI), INK, [0.95 + e * 0.42, -0.72, 2.36]));
      }
      for (const q of face2) p.push(q.translate(-0.9, 1.0, -1.75).scale(1.3, 1.3, 1.3).translate(0.9, -0.55, m.hd + 0.85));
      p.push(paintBy(tube([[-1.9, -0.9, 0], [-2.35, -1.4, 0.1], [-2.3, -2.1, 0.2]], () => 0.08, 10, 6), () => dark));
      // 背の上の編んだござ。ここが乗り場
      p.push(at(box(m.hw * 2, 0.16, m.hd * 2), '#d8b460', [0, -0.08, 0]));
      for (let x = -m.hw + 0.25; x < m.hw; x += 0.45) p.push(at(box(0.09, 0.012, m.hd * 2 - 0.3), '#b8903c', [x, 0.003, 0]));
      for (const e of [-1, 1]) p.push(at(box(m.hw * 2, 0.02, 0.22), '#c0301c', [0, 0.006, e * (m.hd - 0.12)]), at(box(0.22, 0.02, m.hd * 2), '#c0301c', [e * (m.hw - 0.12), 0.006, 0]));
      g.add(muddy(solid(p, hideM()), -1.2)); follow(g); g.position.set(m.px, m.py, m.pz); return g;
    }
    if (m.skin === 'raft') {
      // 人形の台。漆の丸太舟に、前後の小さな人形
      const g = new THREE.Group(), p = [];
      p.push(at(box(m.hw * 2, 0.24, m.hd * 2), '#a82418', [0, -0.12, 0]), at(box(m.hw * 2 - 0.5, 0.012, m.hd * 2 - 0.5), '#7c140c', [0, 0.003, 0]), at(torus(0.9, 0.05, 32), '#f0b840', [0, 0.012, 0], [Math.PI / 2, 0, 0]));
      for (const e of [-1, 1]) p.push(at(box(0.18, 0.04, m.hd * 2), '#f0b840', [e * (m.hw - 0.09), 0.015, 0]), at(pole(0.34, 0.34, m.hd * 2 + 0.5, 12), '#3c1008', [e * (m.hw - 0.3), -0.55, 0], [Math.PI / 2, 0, 0]));
      g.add(solid(p, gloss()));
      for (const e of [-1, 1]) { const d = doll(e > 0 ? 3 : 0, 0.8); d.position.set(e * (m.hw + 0.5), -0.55, 0); d.rotation.y = 0.8; g.add(d); }
      follow(g); return g;
    }
    if (m.skin === 'pulley') {
      // 転がってくる木の滑車
      const g = new THREE.Group(), wheel = new THREE.Group(), p = [at(torus(m.r * 0.85, 0.16, 24), '#c08838', [0, 0, 0])];
      for (let i = 0; i < 6; i++) p.push(at(box(m.r * 1.6, 0.11, 0.12), '#8c5824', [0, 0, 0], [0, 0, i * Math.PI / 6]));
      p.push(at(pole(0.17, 0.17, 0.5, 10), '#f0b840', [0, 0, 0], [Math.PI / 2, 0, 0]));
      wheel.add(solid(p, gloss())); wheel.position.y = m.r; g.add(wheel);
      anim.push(() => { g.position.set(m.px, m.py, m.pz); wheel.rotation.z = -m.px / m.r; });
      return g;
    }
    if (m.skin === 'wheel') {
      const g = new THREE.Group(), p = [at(pole(m.r, m.r, 0.14, 40), '#b07c3c', [0, -0.07, 0])];
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push(at(box(m.r * 0.94, 0.012, 0.1), '#6c4420', [Math.cos(a) * m.r * 0.5, 0.003, Math.sin(a) * m.r * 0.5], [0, -a, 0]), at(box(0.55, 1.0, 0.12), '#8c5c2c', [Math.cos(a) * (m.r + 0.2), -0.55, Math.sin(a) * (m.r + 0.2)], [0, -a, 0])); }
      for (const q of [0.3, 0.97]) p.push(at(torus(m.r * q, 0.07, 48), '#e0b860', [0, 0.004, 0], [Math.PI / 2, 0, 0]));
      p.push(at(pole(0.35, 0.45, 3.6, 10), '#5c3c20', [0, -2, 0]));
      g.add(solid(p)); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
    }
    if (m.type === 'seesaw') {
      const g = new THREE.Group(), p = [];
      for (let z = -m.hw + 0.14; z < m.hw; z += 0.29) p.push(at(pole(0.14, 0.14, m.len * 2, 8), ['#d8bc5c', '#c8c060', '#e8cc74'][Math.round((z + 9) * 3) % 3], [0, -0.14, z], [0, 0, Math.PI / 2]));
      for (const x of [-m.len + 0.3, 0, m.len - 0.3]) p.push(at(box(0.18, 0.03, m.hw * 2 + 0.1), '#8c2c18', [x, 0.005, 0]));
      g.add(solid(p, gloss())); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.z = m.a; }); return g;
    }
    if (m.skin === 'spout') {
      // 竜の水が打つ丸い的
      const g = new THREE.Group(), p = [];
      for (const [R, t, c] of [[m.r, 0.11, '#ffc030'], [m.r * 0.66, 0.07, '#9ce8ff'], [m.r * 0.33, 0.07, '#ffffff']]) p.push(at(torus(R, t, 32), c, [0, 0.03, 0], [Math.PI / 2, 0, 0]));
      const rings = new THREE.Mesh(mergeGeometries(p), glowM()); g.add(rings);
      const up = spray(70, '#c8f4ff', 0.24); g.add(up); g.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const k = w.t - (m.hit || -9) < 1.2 ? 5 : 0.9; blow(up, t * 1.4, [0, 0, 0], [0, k * 2, 0], 0.8, k); });
      return g;
    }
    return null;
  },
  check(c, i, { anim }) {
    // 通ると灯る紙の灯り
    const x = c.x + 0.4, z = c.z - 1.6, g = new THREE.Group(), l = [];
    const post = solid([stick([x, c.h - 0.2, z], [x, c.h + 1.7, z], 0.07, '#c8a44c'), stick([x, c.h + 1.7, z], [x + 0.5, c.h + 1.7, z], 0.05, '#c8a44c')]);
    lanternG(l, 0, 0, 0, 1, '#ffffff');
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), lamp = new THREE.Mesh(mergeGeometries(l), mat); lamp.position.set(x + 0.5, c.h + 1.18, z); g.add(post, lamp);
    anim.push((t, w) => { if (w.checkIndex >= i) mat.color.setRGB(3, 1.5, 0.45); else mat.color.setRGB(0.55, 0.14, 0.1); lamp.rotation.z = Math.sin(t * 1.6 + i) * 0.08; });
    return g;
  },
  goal(G, { anim }) {
    // 漆の盆に咲く金の蓮。手まりが戻ると開いて光る
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, p = [], petals = [];
    p.push(at(torus(1.35, 0.14, 40), '#c0281c', [cx, G.h, cz], [Math.PI / 2, 0, 0]), at(torus(1.62, 0.09, 40), '#f0b840', [cx, G.h, cz], [Math.PI / 2, 0, 0]), at(new THREE.CircleGeometry(1.25, 32), '#3c0c08', [cx, G.h + 0.012, cz], [-Math.PI / 2, 0, 0]));
    g.add(solid(p, gloss()));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5, emissive: '#c07818', emissiveIntensity: 0.4 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, o = new THREE.Group(), m = new THREE.Mesh(at(ball(0.45, 10, 8), i % 2 ? '#ffd860' : '#ffb830', [0.35, 0, 0], null, [1, 0.14, 0.55]), mat); o.add(m); o.position.set(cx + Math.cos(a) * 1.05, G.h + 0.1, cz + Math.sin(a) * 1.05); o.rotation.y = -a; g.add(o); petals.push(m.parent); }
    let lit = 0; anim.push((t, w) => { lit = w.done ? Math.min(1, lit + 0.03) : 0; mat.emissiveIntensity = 0.35 + lit * 1.6; petals.forEach((o) => { o.rotation.z = 0.75 - lit * 0.45; }); });
    return g;
  },
  build({ group, fixed, anim }) {
    Object.assign(this, scenery(group, anim));
    this.water = pond(110, 0.97); group.add(this.water);
    this.end = finale(fixed); this.fin = 0; this.dist = 0; this.k = null; this.up = 0;
  },
  mood(t, w, { sun, fill, haze, bloom, scene, camera, dt }) {
    const b = w.ball, sky = scene.background;
    const repaint = (k) => { if (sky?.image?.getContext && Math.abs((sky.userData.k ?? 0) - k) > 0.06) { sky.userData.k = k; paintSky(sky.image.getContext('2d'), sky.image.width, sky.image.height, k); sky.needsUpdate = true; } };
    this.fin = w.done ? Math.max((this.fin || 0) + dt, globalThis.SUIJOU_FIN ?? 0) : 0;
    const end = this.end, show = this.fin > 0.7 && end.g.parent.visible;
    end.g.visible = show;
    if (!show) this.lamp.distance = 16;
    if (!show && this.dist) { camera.position.setLength(this.dist); this.dist = 0; }
    if (show) {
      this.dist ||= camera.position.length();
      const a = this.fin - 0.7; repaint(2); end.update(t, a);
      const fov = 2 * Math.atan(Math.tan(Math.PI / 9) * Math.max(1, 1.3 / camera.aspect)) * 180 / Math.PI, base = end.g.position.clone().add(end.g.parent.position);
      const at3 = (x, y, z) => V3(x, y, z).applyAxisAngle(V3(0, 1, 0), end.g.rotation.y).add(base);
      camera.clearViewOffset(); camera.fov = fov; camera.far = Math.max(camera.far, 420); camera.updateProjectionMatrix();
      camera.position.copy(at3(0, 3.2, mix(31, 27.5, ease(0, 8, a)))); camera.lookAt(at3(0, 3.3, 0));
      sun.color.set('#ffd8a0'); sun.intensity = 2.9; fill.color.set('#7088c8'); fill.groundColor.set('#684830'); fill.intensity = 1.7;
      haze.color.set('#142c48'); haze.near = 80; haze.far = 300; bloom.strength = 0.55;
      this.lamp.parent.updateWorldMatrix(true, false); this.lamp.position.copy(this.lamp.parent.worldToLocal(at3(0, 3.4, 9))); this.lamp.color.set('#ffb060'); this.lamp.distance = 34; this.lamp.intensity = 85;
      return;
    }
    // 朝 → 夕方 → 夜。場所で決める
    const c = w.checkIndex;
    const want = c >= 8 ? 2 : c === 7 ? 1.7 : c === 6 ? 1.4 : c >= 4 ? 1.15 : [0, 0.15, 0.45, 0.85, 1][c + 1] ?? 0;
    this.k = this.k === null || w.t < 0.3 ? want : this.k + (want - this.k) * (1 - Math.exp(-0.7 * dt));
    const k = this.k; repaint(k);
    const zone = !w.done && b.x < -22 && b.z < -5 && b.x > -36 && b.y < 4.2 ? 1 : 0;
    this.up = w.t < 0.3 ? zone : this.up + (zone - this.up) * (1 - Math.exp(-1.8 * dt));
    const u = this.up, d = camera.position.length();
    // 水の下ではカメラを低くして、水面と人の脚と人形の台を見上げる
    camera.position.set(1, mix(0.98, Math.min(0.3, 7.2 / d), u), mix(1, 0.7, u)).setLength(d);
    camera.fov = 30 + 10 * u; camera.updateProjectionMatrix(); camera.lookAt(0, 2.8 * u, 0);
    fill.intensity += u * 0.9;
    this.under.visible = b.x < -14 && b.z < 2 && b.x > -36 && b.y < 4.6;
    // 水の下から地上の舞台は見せない
    this.show.visible = u < 0.45;
    for (const m of [floorMat('slide'), sideMat('slide')]) m.opacity = 1 - 0.9 * u;
    this.halo.position.set(b.x, b.y, b.z); this.halo.scale.setScalar(3.4); this.halo.material.opacity = 0.45 * u;
    this.lamp.position.set(b.x, b.y + 1, b.z); this.lamp.color.set('#ffc880'); this.lamp.intensity = 28 * u; this.lid.material.uniforms.a.value = u; this.lid.material.uniforms.t.value = t;
    const lerp3 = (cols) => { const i = Math.min(1, k | 0); return new THREE.Color(cols[i]).lerp(C.set(cols[i + 1]), clamp(k - i)); };
    const num = (a) => { const i = Math.min(1, k | 0); return mix(a[i], a[i + 1], clamp(k - i)); };
    const deepC = new THREE.Color('#0a4a54');
    sun.color.copy(lerp3(['#fff2d8', '#ffa860', '#90b0ff'])).lerp(C.set('#a0ffd0'), u); sun.intensity = mix(num([3.3, 3, 1.8]), 1.6, u);
    fill.color.copy(lerp3(['#b8d8f0', '#8870b8', '#4c68b0'])).lerp(C.set('#60c0a0'), u); fill.groundColor.copy(lerp3(['#70684c', '#603430', '#20283c'])).lerp(C.set('#203c30'), u); fill.intensity = num([0.6, 0.55, 0.75]);
    bloom.strength = num([0.22, 0.42, 0.6]);
    haze.color.copy(skyAt(k, 2)).lerp(deepC, u); haze.near = d + mix(2, -4, u); haze.far = d + mix(num([44, 40, 48]), 24, u);
    const s = this.water; s.position.set(Math.round(b.x), WATER, Math.round(b.z)); s.visible = true;
    const q = s.material.uniforms; q.t.value = t; q.night.value = clamp((k - 0.6) / 0.9) * (1 - u);
    q.deep.value.copy(lerp3(['#14523c', '#241c34', '#041824'])).lerp(deepC, u); q.sky.value.copy(lerp3(['#a8d4d0', '#f09468', '#3c6890'])).lerp(deepC, u);
  },
};
