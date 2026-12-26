import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

// すべての物を「線の網」で描く 1 つのシェーダ。締めの水彩は U.washR を広げる。
const U = { uInv: { value: new THREE.Matrix4() }, ballP: { value: new THREE.Vector3(0, -99, 0) }, washC: { value: new THREE.Vector3(27, 5, 31) }, washR: { value: 0 }, time: { value: 0 }, uCam: { value: 25 }, uPrint: { value: 0 } };
const INK = '#2a1a10';
const vert = `uniform mat4 uInv; varying vec3 vP, vN, vL;
void main(){
  vec4 p = vec4(position,1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vP = p.xyz; vN = normalize(n);
  vec4 wp = modelMatrix * p; vL = (uInv * wp).xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const frag = `uniform vec3 paper, ink, wash, ballP, washC; uniform float tone, freq, shade, washR, time, shine;
varying vec3 vP, vN, vL;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float ln(float c, float w){ float aa=fwidth(c)*1.6; float t=abs(fract(c)-.5)*2.; float l=1.-smoothstep(w-aa,w+aa,t); return mix(l,w,smoothstep(.35,.7,fwidth(c))) * step(.02,w); }
void main(){
  vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
  float ndl = max(dot(n, normalize(vec3(-.45,.8,.4))),0.);
  float d = clamp(tone + (1.-ndl)*shade, 0., 1.);
  vec3 p = vP + (nz(vP.xz*2.3+vP.y*1.7)-.5)*.09;
  float h1, h2;
  if(abs(n.y)>.8){ h1 = p.x*.42+p.z*.9; h2 = p.x*.92-p.z*.38; }
  else { h1 = p.y + (p.x-p.z)*.16; h2 = (p.x+p.z)*.72 + p.y*.45; }
  float wear = .72 + .55*nz(vP.xz*4.1 + vP.y*3.);
  // 明るい所は紙を残し、線は短く切れる
  float lit = 1.-smoothstep(.24,.55,d);
  d *= mix(1., smoothstep(.28,.62,nz(p.xz*.6+p.y*.5)), .85*lit);
  float along = (p.x*.9 - p.z*.42 + p.y*.3)*2.6;
  wear *= mix(1., smoothstep(.12,.42,nz(vec2(along, floor(h1*freq)*7.31))), .9*(1.-smoothstep(.35,.7,d)));
  float a = ln(h1*freq, clamp(d*1.05*wear,0.,.72));
  float b = ln(h2*freq, clamp((d-.4)*1.25*wear,0.,.62));
  float c = ln((h1+h2)*freq*.71, clamp((d-.68)*2.,0.,.7));
  float k = max(a, max(b,c));
  vec3 col = paper * (.95 + .08*nz(vP.xz*11.+vP.y*7.) + .04*nz(vP.zx*1.3));
  if(shine>0.){ float s = pow(.5+.5*sin(vL.x*.8+vL.z*.55-time*.9), 6.); col += vec3(1.,.42,.16)*s*shine + vec3(.9,.45,.2)*pow(ndl,5.)*shine*.35; }
  col = mix(col, ink, k*.93);
  float wd = distance(vL.xz, washC.xz) + (nz(vL.xz*.9)-.5)*3.5 + (nz(vL.xz*3.+vL.y)-.5)*.8;
  float w = smoothstep(washR, washR-1.2, wd);
  if(w>0.){
    float rim = w * (1.-smoothstep(washR-2.6, washR-.9, wd));
    float blot = .34 + .8*nz(vL.xz*.55 + vL.y*.4) + .5*nz(vL.xz*2.1 + vL.y*1.3);
    vec3 wc = mix(vec3(1.), wash, clamp(blot*(1.+rim*.7), 0., 1.25));
    col *= mix(vec3(1.), wc*1.1, w);
    col = mix(col, paper, w*.3*smoothstep(.72,.95,nz(vL.xz*1.15+7.)));
  }
  float dy = ballP.y - vL.y;
  if(n.y>.5 && dy>.05 && dy<3.){ float r = distance(vL.xz, ballP.xz); float s = smoothstep(.5,.16,r)*(1.-dy/3.); col = mix(col, ink, s*(.35+.5*ln((vL.x-vL.z)*11.,.55))); }
  gl_FragColor = vec4(col,1.);
}`;

const M = {};
function eng(key, o) {
  if (M[key]) return M[key];
  const m = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
    uniforms: { ...U, paper: { value: lin(o.paper || '#efe3c4') }, ink: { value: lin(o.ink || INK) }, wash: { value: lin(o.wash || '#f1dfb8') },
      tone: { value: o.tone ?? 0.1 }, freq: { value: o.freq ?? 8 }, shade: { value: o.shade ?? 0.55 }, shine: { value: o.shine || 0 } },
  });
  return (M[key] = m);
}
const MAT = {
  desk: { paper: '#dcc49a', tone: 0.16, freq: 7, wash: '#d9a066' },
  wood: { paper: '#c9a878', tone: 0.34, freq: 9, wash: '#b77a48' },
  sheet: { paper: '#f4ead0', tone: 0.0, shade: 0.35, freq: 10, wash: '#f3e6c8' },
  metal: { paper: '#d8cfb6', tone: 0.2, shade: 0.8, freq: 12, wash: '#a9b8c4' },
  dark: { paper: '#a8977a', tone: 0.55, shade: 0.6, freq: 9, wash: '#8a6a50' },
  side: { paper: '#b7a27c', tone: 0.45, shade: 0.55, freq: 7, wash: '#a9764e' },
  copper: { paper: '#c56a38', ink: '#3a1006', tone: 0.1, shade: 0.45, freq: 9, shine: 0.28, wash: '#e08a5a' },
  groove: { paper: '#e2915a', ink: '#4a1808', tone: 0.04, shade: 0.5, freq: 7, shine: 0.3, wash: '#f0b080' },
  lawn: { paper: '#e8dfba', tone: 0.07, freq: 6, wash: '#8fbf62' },
  grass: { paper: '#d5cd9e', tone: 0.3, shade: 0.55, freq: 14, wash: '#76a84a' },
  fur: { paper: '#e9dec0', tone: 0.14, shade: 0.7, freq: 13, wash: '#c99d6e' },
  hair: { paper: '#8a785a', tone: 0.62, shade: 0.3, freq: 20, wash: '#8a5c38' },
  rhino: { paper: '#e6dabc', tone: 0.1, shade: 0.55, freq: 8, wash: '#b9b49a' },
  hide: { paper: '#bfae8a', tone: 0.34, shade: 0.75, freq: 10, wash: '#98a08c' },
  magic: { paper: '#ece0c0', tone: 0.05, freq: 7, wash: '#e8c47c' },
  stone: { paper: '#d9cca8', tone: 0.18, shade: 0.75, freq: 9, wash: '#b8a890' },
  press: { paper: '#f4ead0', tone: 0.02, freq: 6, wash: '#f0d8a8' },
  leaf: { paper: '#d8cfa4', tone: 0.3, shade: 0.75, freq: 12, wash: '#5d9a4a' },
  earth: { paper: '#e4d6b0', tone: 0.04, shade: 0.45, freq: 3.4, wash: '#93b265' },
  field: { paper: '#dccb9f', tone: 0.2, shade: 0.45, freq: 4.6, wash: '#c4a85a' },
  field2: { paper: '#d5c79e', tone: 0.34, shade: 0.45, freq: 5.5, wash: '#7fa352' },
  water: { paper: '#dcd6bc', tone: 0.25, shade: 0.3, freq: 6, wash: '#6a9ec8' },
  red: { paper: '#d8b894', tone: 0.25, shade: 0.6, freq: 11, wash: '#d8604a' },
  eye: { paper: '#140c08', tone: 1, freq: 9, wash: '#402818' },
  white: { paper: '#fff8e4', tone: 0, shade: 0.1, wash: '#fff0d0' },
  plaster: { paper: '#e8dcba', tone: 0.08, shade: 0.7, freq: 6, wash: '#c9a878' },
  brick: { paper: '#e0d1ac', tone: 0.12, shade: 0.75, freq: 7, wash: '#c08a68' },
  rock: { paper: '#bcae8c', ink: '#0c0704', tone: 0.5, shade: 0.95, freq: 6, wash: '#8a8270' },
  roof: { paper: '#c4ab86', ink: '#1a0c06', tone: 0.45, shade: 0.8, freq: 8, wash: '#c0563c' },
};
const E = (k) => eng(k, MAT[k]);

// 材料ごとにまとめて、描く回数を抑える
function Kit(group) {
  const bins = new Map();
  const put = (k, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    for (const n of Object.keys(geo.attributes)) if (n !== 'position' && n !== 'normal') geo.deleteAttribute(n);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...(s || [1, 1, 1])));
    geo.applyMatrix4(m); (bins.get(k) || bins.set(k, []).get(k)).push(geo);
  };
  const stick = (k, a, b, r, r2 = r, n = 6) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const g = new THREE.CylinderGeometry(r2, r, l, n, 1).toNonIndexed(); g.deleteAttribute('uv');
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const c = A.add(B).multiplyScalar(0.5); g.translate(c.x, c.y, c.z);
    (bins.get(k) || bins.set(k, []).get(k)).push(g);
  };
  const flush = () => { for (const [k, list] of bins) group.add(new THREE.Mesh(mergeGeometries(list), k === 'line' ? new THREE.MeshBasicMaterial({ color: INK }) : E(k))); bins.clear(); };
  return { put, stick, flush };
}
const sph = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cy = (a, b, h, n = 20, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const tor = (r, t, a = 40, b = 6) => new THREE.TorusGeometry(r, t, b, a);
const mesh = (k, g, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, E(k)); m.position.set(x, y, z); return m; };

// 表面に短い毛(線)を生やす。楕円体の上に、たれる向きで
function fur(group, r, c, s, n, len, key, flow = [0.2, -0.6, 0.5]) {
  const g = new THREE.ConeGeometry(0.016, 1, 3, 1, true); g.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(g, E(key), n), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), f = new THREE.Vector3(...flow);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(r() * 2 - 1, r() * 1.6 - 0.5, r() * 2 - 1).normalize();
    o.position.set(c[0] + v.x * s[0], c[1] + v.y * s[1], c[2] + v.z * s[2]);
    const d = v.clone().multiplyScalar(0.55).add(f).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.3)).normalize();
    o.quaternion.setFromUnitVectors(up, d); const l = len * (0.6 + r() * 0.8); o.scale.set(1, l, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  }
  group.add(im); return im;
}

function hare(r, size, furN = 500) {
  const g = new THREE.Group(), k = Kit(g);
  k.put('fur', sph(1, 26, 18), 0, 0.72, -0.15, -0.25, 0, 0, [0.72, 0.7, 0.95]);
  k.put('fur', sph(1, 22, 16), 0, 1.33, 0.62, 0, 0, 0, [0.46, 0.44, 0.48]);
  k.put('fur', sph(1, 14, 10), 0, 1.17, 1.02, 0, 0, 0, [0.22, 0.18, 0.2]);
  for (const s of [-1, 1]) {
    k.put('fur', sph(1, 14, 12), s * 0.24, 2.12, 0.42, -0.18, 0, -s * 0.2, [0.15, 0.62, 0.08]);
    k.put('red', sph(1, 10, 8), s * 0.245, 2.12, 0.49, -0.18, 0, -s * 0.2, [0.075, 0.46, 0.03]);
    k.put('white', sph(0.11, 12, 10), s * 0.28, 1.44, 0.98);
    k.put('eye', sph(0.085, 12, 10), s * 0.3, 1.44, 1.03);
    k.put('white', sph(0.022, 6, 4), s * 0.27, 1.48, 1.11);
    k.put('fur', sph(1, 14, 10), s * 0.52, 0.42, -0.35, 0, 0, 0, [0.3, 0.42, 0.55]);
    k.put('fur', sph(1, 10, 8), s * 0.3, 0.14, 0.62, 0, 0, 0, [0.16, 0.13, 0.36]);
    for (let i = 0; i < 4; i++) k.stick('line', [s * 0.12, 1.16 + i * 0.03, 1.19], [s * (0.6 + i * 0.08), 1.02 + i * 0.13, 1.12], 0.006, 0.002, 3);
  }
  k.put('eye', sph(0.05, 8, 6), 0, 1.22, 1.22);
  k.put('white', sph(0.24, 12, 10), 0, 0.72, -1.1);
  k.flush();
  fur(g, r, [0, 0.72, -0.15], [0.74, 0.72, 0.97], furN, 0.22, 'hair', [0, -0.3, -0.8]);
  fur(g, r, [0, 1.33, 0.62], [0.47, 0.45, 0.49], furN >> 2, 0.13, 'hair', [0, -0.3, -0.7]);
  g.scale.setScalar(size); return g;
}

// 線で描いた紙の絵(透明な地に線だけ)
function inkTex(size, draw) { return canvasTex(size, (g) => { g.clearRect(0, 0, size, size); g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round'; draw(g); }, true); }
const decal = (tex, w, d, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, y, z); m.userData.fx = true; return m; };

// 彫るにつれて現れる絵。描く順を赤の濃さに入れておき、cut より前だけ見せる
function plateArt() {
  const size = 1024, strokes = [], r = rng(31);
  const line = (pts, w = 3) => strokes.push({ pts, w });
  const curve = (x, y, rad, a0, a1, w) => line(Array.from({ length: 24 }, (_, i) => { const a = a0 + (a1 - a0) * i / 23; return [x + Math.cos(a) * rad, y + Math.sin(a) * rad]; }), w);
  const leaf = (x, y, a, l) => { for (const s of [-1, 1]) line(Array.from({ length: 12 }, (_, i) => { const t = i / 11, q = Math.sin(t * Math.PI) * l * 0.28 * s; return [x + Math.cos(a) * l * t - Math.sin(a) * q, y + Math.sin(a) * l * t + Math.cos(a) * q]; }), 3); line([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 2); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const t = i / 7, px = x + Math.cos(a) * l * t, py = y + Math.sin(a) * l * t; line([[px, py], [px + Math.cos(a + s * 0.8) * l * 0.17, py + Math.sin(a + s * 0.8) * l * 0.17]], 1.5); } };
  const flower = (x, y, rad) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; leaf(x + Math.cos(a) * rad * 0.3, y + Math.sin(a) * rad * 0.3, a, rad); } curve(x, y, rad * 0.3, 0, 6.3, 3); for (let i = 1; i < 4; i++) curve(x, y, rad * 0.08 * i, 0, 6.3, 2); };
  // 順は玉の進む向き: 左上 → 右上 → 右下 → 左下
  const spots = [[150, 130], [330, 90], [500, 150], [700, 110], [880, 210], [900, 430], [830, 660], [860, 880], [660, 900], [470, 930], [300, 880], [130, 800], [230, 330], [420, 360], [620, 330], [300, 570], [520, 600], [680, 560], [110, 530]];
  spots.forEach(([x, y], i) => {
    if (i % 3 === 0) flower(x, y, 62 + r() * 25);
    else if (i % 3 === 1) { let px = x - 70, py = y + 50; const stem = []; for (let j = 0; j < 14; j++) { stem.push([px, py]); px += 11; py -= 7 + Math.sin(j * 0.6) * 9; } line(stem, 4); for (let j = 2; j < 13; j += 2) leaf(stem[j][0], stem[j][1], -0.9 + (j % 4 ? 1.7 : -0.7), 55); }
    else { for (let j = 0; j < 4; j++) curve(x + j * 7, y + j * 5, 78 - j * 16, 3.4, 8.6, 3); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; line([[x + Math.cos(a) * 82, y + Math.sin(a) * 82], [x + Math.cos(a) * 104, y + Math.sin(a) * 104]], 2); } }
  });
  return canvasTex(size, (g) => {
    g.clearRect(0, 0, size, size); g.lineCap = 'round'; g.lineJoin = 'round';
    strokes.forEach((s, i) => { g.strokeStyle = `rgb(${Math.round(4 + i / strokes.length * 250)},20,6)`; g.lineWidth = s.w * 1.5; g.beginPath(); s.pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
  }, false);
}

const MAGIC = [[16, 3, 2, 13], [5, 10, 11, 8], [9, 6, 7, 12], [4, 15, 14, 1]];
function numTex(n) {
  return inkTex(128, (g) => {
    g.lineWidth = 3; g.strokeRect(8, 8, 112, 112); g.lineWidth = 1.2; g.strokeRect(14, 14, 100, 100);
    g.font = 'bold 66px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 68);
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 1.3; for (let i = -128; i < 128; i += 7) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); }
  });
}

function ribbonMesh(s, key, sideKey, thick) {
  const W = s.nu + 1, H = s.nv + 1, pos = new Float32Array(W * H * 3 * 2), idx = [], sidx = [];
  const fill = () => { s.pts.forEach((p, i) => { pos.set(p, i * 3); pos.set([p[0], p[1] - thick, p[2]], (i + W * H) * 3); }); };
  fill();
  for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) { const n = j * W + i; idx.push(n, n + W + 1, n + 1, n, n + W, n + W + 1); }
  const rim = []; for (let i = 0; i < s.nu; i++) rim.push([i, i + 1], [s.nv * W + i + 1, s.nv * W + i]); if (!s.round) for (let j = 0; j < s.nv; j++) rim.push([(j + 1) * W, j * W], [j * W + s.nu, (j + 1) * W + s.nu]);
  if (s.round) { rim.length = 0; for (let i = 0; i < s.nu; i++) rim.push([s.nv * W + i, s.nv * W + i + 1]); }
  for (const [a, b] of rim) sidx.push(a, b, b + W * H, a, b + W * H, a + W * H);
  for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) { const n = j * W + i + W * H; sidx.push(n, n + 1, n + W + 1, n, n + W + 1, n + W); }
  const attr = new THREE.BufferAttribute(pos, 3);
  const mk = (ix, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', attr); g.setIndex(ix); g.computeVertexNormals(); return new THREE.Mesh(g, E(k)); };
  const top = mk(idx, key); const nn = top.geometry.attributes.normal; let sum = 0; for (let i = 0; i < W * H; i++) sum += nn.getY(i); if (sum < 0) for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
  const g = new THREE.Group(); g.add(top, mk(sidx, sideKey));
  return g;
}
const edgeLines = (k, s, r = 0.035) => { for (const j of [0, s.nv]) for (let i = 0; i < s.nu; i++) { const n = j * (s.nu + 1); k.stick('line', s.pts[n + i], s.pts[n + i + 1], r, r, 5); } };


// 地面。線は画面に水平の向きから丘の丸みで曲がり、手前ほど太く黒く、奥ほど細く薄い
const landVert = `attribute float aDk, aAng; attribute vec3 aWc; uniform mat4 uInv; uniform float uPrint; varying vec3 vN, vL, vWc; varying float vDk, vAng, vZ;
void main(){ vec4 p = vec4(position,1.); vN = normal; vL = position; vWc = aWc; vDk = aDk; vAng = aAng;
  float a = position.x + position.z, b = position.x - position.z;
  float out_ = step(70., a) + step(a, -14.) + step(34., b) + step(b, -28.);
  p.y = mix(p.y, -.3, uPrint * min(out_, 1.));
  vec4 mv = modelViewMatrix * p; vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
const landFrag = `uniform vec3 washC, ballP; uniform float washR, uCam, uPrint; uniform vec3 paper, ink, far; varying vec3 vN, vL, vWc; varying float vDk, vAng, vZ;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float ln(float c, float w){ float aa=fwidth(c)*1.5; float t=abs(fract(c)-.5)*2.; float l=1.-smoothstep(w-aa,w+aa,t); return mix(l,w,smoothstep(.35,.7,fwidth(c))) * step(.02,w); }
void main(){
  vec3 n = normalize(vN);
  float ndl = max(dot(n, normalize(vec3(-.55,.62,.25))),0.);
  float near = 1.-smoothstep(33., 58., vZ - (uCam - 25.));
  float d = clamp(-.02 + (1.-ndl)*.4 + vDk + (near-.55)*.08, 0., 1.15);
  vec2 q = vL.xz; vec2 dir = vec2(cos(vAng), sin(vAng)), dir2 = vec2(cos(vAng+1.15), sin(vAng+1.15));
  float wob = (nz(q*.45)-.5)*.55 + (nz(q*2.6)-.5)*.07;
  float h1 = dot(q,dir) + vL.y*.5 + wob*.7, h2 = dot(q,dir2) - vL.y*.4 + wob*.7;
  float f = 4.3;
  // 明るい所は線が短く切れて紙が残る
  float dash = smoothstep(.2,.48, nz(vec2(dot(q,vec2(-dir.y,dir.x))*1.9, floor(h1*f)*7.31)));
  float gap = mix(1., dash*smoothstep(.22,.55,nz(q*.55)), 1.-smoothstep(.2,.55,d));
  float th = .42 + .6*near;
  float a = ln(h1*f, clamp(d*1.15*th,0.,.86)) * gap;
  float b = ln(h2*f, clamp((d-.38)*1.5*th,0.,.78));
  float c = ln((h1+h2)*f*.7, clamp((d-.64)*2.2,0.,.8));
  float k = max(a, max(b,c));
  k = max(k, smoothstep(.93,1.08,d)*near);
  vec3 col = paper * (.95 + .08*nz(q*5.) + .04*nz(q*1.1));
  col = mix(col, mix(far, ink, near), k*mix(.6,.97,near));
  float wd = distance(q, washC.xz) + (nz(q*.9)-.5)*3.5 + (nz(q*3.)-.5)*.8;
  float w = smoothstep(washR, washR-1.6, wd);
  if(w>0.){
    float rim = w * (1.-smoothstep(washR-3., washR-1.2, wd));
    float blot = .45 + .7*nz(q*.4) + .45*nz(q*1.7);
    col *= mix(vec3(1.), mix(vec3(1.), vWc, clamp(blot*(1.+rim*.8)*.82,0.,1.1))*1.1, w);
    col = mix(col, paper, w*.28*smoothstep(.72,.95,nz(q*1.15+7.)));
  }
  if(uPrint>0.){
    // 一枚の刷り物: 紙の余白、版の跡、その外は机の板
    float a_ = (q.x+q.y)*.7071, b_ = (q.x-q.y)*.7071;
    float e = min(min(a_+9.9, 49.5-a_), min(b_+19.8, 24.-b_));
    if(e<2.4){ vec3 sheet = vec3(.86,.78,.6)*(.96+.06*nz(q*4.));
      float line = 1.-smoothstep(.1,.18,abs(e-1.7)); line = max(line, 1.-smoothstep(.04,.09,abs(e-2.15)));
      col = mix(col, mix(sheet, ink, line*.9), uPrint*step(e,2.4)); }
    if(e<0.){ float g = b_*1.6 + nz(vec2(a_*.12, b_*.5))*5.; float gr = ln(g, .25+.35*nz(vec2(a_*.3,b_*1.3)));
      vec3 wood = mix(vec3(.2,.09,.035), vec3(.06,.022,.008), gr); wood *= mix(.45,1.,smoothstep(0.,1.6,-e)); col = mix(col, wood, uPrint); }
  }
  gl_FragColor = vec4(col,1.);
}`;

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 川は画面を横切る向き。a = x+z が奥行き、b = x-z が左右
const RIVERS = [-3, 18, 41], riverAt = (k, b) => RIVERS[k] + 3.2 * Math.sin(b * 0.17 + k * 2.1) + 1.2 * Math.sin(b * 0.43 + k);
const riverDist = (x, z) => Math.min(...RIVERS.map((_, k) => Math.abs(x + z - riverAt(k, x - z)) * 0.7071));
const HILLS = [[-12, 6, 6, 2.6], [4, -13, 7, 2.8], [-17, -8, 8, 3], [22, -2, 6, 2.8], [30, 6, 6, 2.6], [-8, 24, 6, 2.4], [5, 29, 6, 2.2], [13, 40, 7, 2.2], [40, 14, 7, 3], [42, 30, 6, 2.4], [14, -7, 5, 1.8], [36, 44, 7, 2.6], [-2, 40, 8, 2.6], [-6, -26, 9, 3.2], [-26, 8, 9, 3.2], [31, -14, 8, 3], [20, 4, 3.5, 1.6], [11, 21, 4, 1.5], [33, 22, 4, 2], [-4, 14, 3.5, 1.7]];
const hill = (x, z) => {
  let y = 0.22 * Math.sin(x * 0.55) * Math.sin(z * 0.49);
  for (const [hx, hz, r, h] of HILLS) { const q = ((x - hx) ** 2 + (z - hz) ** 2) / (r * r); if (q < 1) y = Math.max(y, h * (1 - q) ** 1.5 + y * q); }
  const d = riverDist(x, z); return y * sm(1.2, 7.5, d) - 0.3 * (1 - sm(1.0, 1.7, d));
};
const WCS = ['#8fb85a', '#c9a44e', '#b08456', '#6f9e50', '#d4bc62', '#98ac5c'].map(lin), WATER = lin('#5c92c8'), BANK = lin('#7a9a4a');
function landGeo() {
  const x0 = -54, z0 = -56, step = 0.62, nx = 192, nz_ = 204, n = (nx + 1) * (nz_ + 1);
  const pos = new Float32Array(n * 3), dk = new Float32Array(n), ang = new Float32Array(n), wc = new Float32Array(n * 3), idx = [];
  const rnd = (i, j) => Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1;
  for (let j = 0, p = 0; j <= nz_; j++) for (let i = 0; i <= nx; i++, p++) {
    const x = x0 + i * step, z = z0 + j * step, y = hill(x, z), rd = riverDist(x, z);
    // ゆがんだ畑の区画。畑ごとに畝の向きと色が変わる
    const u = (x + z + 2.2 * Math.sin((x - z) * 0.21)) / 9, v = (x - z + 2.6 * Math.sin((x + z) * 0.13)) / 11, ci = Math.floor(u), cj = Math.floor(v), h = rnd(ci, cj), edge = Math.min((u - ci) * 9, (ci + 1 - u) * 9, (v - cj) * 11, (cj + 1 - v) * 11);
    let a = Math.PI / 4, d = 0, c = WCS[Math.floor(rnd(cj, ci) * WCS.length)];
    if (y < 0.5 && h > 0.45) { a = Math.PI / 4 + [1.3, -1.2, 0.55, -0.6][Math.floor(rnd(ci + 5, cj) * 4)]; d = rnd(cj + 9, ci) * 0.12; if (edge < 0.3) d = 0.36; }
    else if (y >= 0.5) c = WCS[h > 0.5 ? 0 : 3];
    if (rd < 1.25) { a = Math.PI / 4; d = 0.16 - 0.14 * sm(0, 1, rd); c = WATER; } else if (rd < 1.75) { d = 0.5; c = BANK; }
    pos.set([x, y, z], p * 3); dk[p] = d; ang[p] = a; wc.set([c.r, c.g, c.b], p * 3);
  }
  for (let j = 0; j < nz_; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aDk', new THREE.BufferAttribute(dk, 1)); g.setAttribute('aAng', new THREE.BufferAttribute(ang, 1)); g.setAttribute('aWc', new THREE.BufferAttribute(wc, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// 地面の上の物: 橋、村、木立、手前の岩と草
function country(K, r) {
  const W = (a, b) => [(a + b) / 2, (a - b) / 2];
  for (const [k, b] of [[0, 9], [1, -13], [1, 15], [2, -14], [2, 11], [0, -15]]) {
    const a = riverAt(k, b), at = (da, y, db = 0) => { const [x, z] = W(a + da * 1.4142, b + db * 1.4142); return [x, y, z]; };
    for (let i = 0; i < 12; i++) {
      const t0 = i / 12 * 2 - 1, t1 = (i + 1) / 12 * 2 - 1, h = (t) => 0.35 + 1.05 * (1 - t * t), m = (t0 + t1) / 2;
      K.put('plaster', bx(0.5, 0.3, 1.5), ...at(m * 2.6, h(m)), 0, -Math.PI / 4);
      for (const s of [-0.72, 0.72]) { K.stick('line', at(t0 * 2.6, h(t0) + 0.55, s), at(t1 * 2.6, h(t1) + 0.55, s), 0.07); K.stick('line', at(t0 * 2.6, h(t0) + 0.15, s), at(t1 * 2.6, h(t1) + 0.15, s), 0.05); if (i % 2 === 0) K.stick('brick', at(t0 * 2.6, h(t0), s), at(t0 * 2.6, h(t0) + 0.55, s), 0.07); }
    }
    for (const t of [-1, 1]) K.put('brick', bx(0.9, 1.2, 1.5), ...at(t * 2.2, 0.1), 0, -Math.PI / 4);
    K.put('brick', bx(0.7, 1.4, 1.7), ...at(0, 0.3), 0, -Math.PI / 4);
    for (const s of [-1, 1]) K.put('eye', new THREE.CircleGeometry(0.55, 12, 0, Math.PI), ...at(s * 0.95, 0, 0.76), 0, Math.PI / 4);
    // 橋のたもとの村
    for (let i = 0; i < 7; i++) {
      const [x, z] = W(a + (i % 2 ? 1 : -1) * (4.6 + r() * 3.5), b + (r() - 0.5) * 8), y = hill(x, z), h = 0.7 + r() * 0.8, ry = Math.PI / 4 + (r() - 0.5) * 0.5;
      if (x + z < -10 || Math.abs(x - z - 3) > 27) continue;
      K.put('sheet', bx(1.1, h, 0.85), x, y + h / 2, z, 0, ry); K.put('roof', new THREE.CylinderGeometry(0.62, 0.62, 1.25, 3), x, y + h + 0.3, z, 0, ry, Math.PI / 2, [1.15, 1, 1]);
      const c = Math.cos(ry), sn = Math.sin(ry); for (const q of [-0.3, 0.25]) K.put('eye', bx(0.16, 0.26, 0.03), x + c * q + sn * 0.44, y + h * 0.45, z - sn * q + c * 0.44, 0, ry);
    }
  }
  // 木立はかたまりで
  for (const [x, z, n] of [[-12, 6, 16], [4, -13, 14], [22, -2, 12], [30, 6, 10], [-8, 24, 14], [5, 29, 10], [13, 40, 12], [40, 14, 14], [-4, 14, 8], [20, 4, 7], [33, 22, 9], [36, 44, 12], [14, -7, 8], [-2, 40, 10]]) for (let i = 0; i < n; i++) {
    const px = x + (r() - 0.5) * 5, pz = z + (r() - 0.5) * 5; if (riverDist(px, pz) < 2.2 || px + pz < -10 || px + pz > 66 || Math.abs(px - pz - 3) > 28) continue;
    const y = hill(px, pz), s = 0.6 + r() * 0.55; K.stick('dark', [px, y - 0.1, pz], [px, y + 0.8 * s, pz], 0.1 * s, 0.07 * s, 5);
    K.put('leaf', sph(0.6 * s, 10, 7), px, y + 1.15 * s, pz, 0, 0, 0, [1, 1.15, 1]); K.put('leaf', sph(0.4 * s, 8, 6), px + 0.25 * s, y + 1.65 * s, pz - 0.15 * s);
  }
  // 手前の岩と草むら
  const rock = () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.35 * Math.sin(p.getX(i) * 9.1 + p.getY(i) * 5.3 + p.getZ(i) * 7.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  const rg = rock();
  for (let c = 0; c < 44; c++) {
    const a = -4 + (c / 44) * 74 + r() * 3, side = c % 2 ? 1 : -1, b = 3 + side * (9 + r() * 13), [x, z] = W(a, b); if (riverDist(x, z) < 2 || b > 28 || b < -23 || a < -2 || a > 63) continue;
    for (let i = 0; i < 3; i++) { const s = (i ? 0.35 : 0.9) + r() * 0.5, px = x + (r() - 0.5) * 3, pz = z + (r() - 0.5) * 3; K.put('rock', rg, px, hill(px, pz) + s * 0.2, pz, r(), r() * 6, 0, [s, s * 0.7, s * 0.85]); }
    for (let i = 0; i < 5; i++) { const px = x + (r() - 0.5) * 5, pz = z + (r() - 0.5) * 5, y = hill(px, pz); for (let j = 0; j < 7; j++) K.stick('line', [px + (r() - 0.5) * 0.3, y - 0.05, pz + (r() - 0.5) * 0.3], [px + (r() - 0.5) * 1.1, y + 0.45 + r() * 0.55, pz + (r() - 0.5) * 1.1], 0.05, 0.004, 3); }
  }
}

// 奥の城と山なみ: 地面の果てに、視線と向かい合わせに立てる一枚の版画。これより奥は隠れる
const FAR = { w: 64, h: 16, ground: 1.5 };
function horizonArt(r) {
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const base = H * (1 - FAR.ground / FAR.h);
  g.lineCap = 'round';
  const sky = g.createLinearGradient(0, 0, 0, base); sky.addColorStop(0, '#d8c08c'); sky.addColorStop(1, '#f4e9c8'); g.fillStyle = sky; g.fillRect(0, 0, W, base - 30);
  g.strokeStyle = 'rgba(90,62,36,.6)';
  for (let y = 4; y < base - 60; y += 7) { g.lineWidth = Math.max(0.4, 2.2 * (1 - y / base)); let x = r() * 60; while (x < W) { const l = 60 + r() * 260; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 6, x + l, y); g.stroke(); x += l + 8 + r() * 40 + y * 0.25; } }
  const range = (y0, amp, step, fill, ink, lw, hatch, seed) => {
    const pts = [[-20, y0]];
    for (let x = -20, i = 0; x < W + 40; x += step * (0.6 + r() * 0.8), i++) pts.push([x, y0 - (i % 2 ? amp * (0.45 + r() * 0.55) : amp * r() * 0.25)]);
    const at = (x) => { let k = 1; while (k < pts.length - 1 && pts[k][0] < x) k++; const [ax, ay] = pts[k - 1], [bx_, by] = pts[k]; return ay + (by - ay) * Math.min(1, Math.max(0, (x - ax) / (bx_ - ax || 1))) + Math.sin(x * 0.07 + seed) * 3 + Math.sin(x * 0.19) * 1.5; };
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, at(x)); g.lineTo(W, H); g.closePath(); g.fillStyle = fill; g.fill();
    g.save(); g.clip(); g.strokeStyle = ink;
    // 斜面に沿う線。右下がりの斜面ほど濃い
    for (let x = 0; x < W; x += hatch) { const y = at(x), slope = at(x + 8) - at(x - 8), dark = slope > 2; g.lineWidth = lw * (dark ? 1.5 : 0.6); g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + (dark ? 14 : -10), y + amp * 0.3, x + (dark ? 34 : -22), y + amp * (dark ? 0.75 : 0.3) * (0.5 + r() * 0.6)); g.stroke(); }
    g.restore();
    g.strokeStyle = ink; g.lineWidth = lw * 1.4; g.beginPath(); for (let x = 0; x <= W; x += 4) g[x ? 'lineTo' : 'moveTo'](x, at(x)); g.stroke();
  };
  range(base - 110, 190, 120, '#e9dcb4', 'rgba(128,104,74,.85)', 1.3, 7, 1);
  range(base - 60, 130, 95, '#dfcea2', 'rgba(96,70,44,.95)', 1.7, 6, 4);
  // 岩山の上の城
  const castle = (cx, s) => {
    g.save(); g.translate(cx, base - 45); g.scale(s, s);
    g.fillStyle = '#d8c596'; g.strokeStyle = '#2c1a0c'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(-190, 50); g.quadraticCurveTo(-90, -10, -80, -90); g.lineTo(75, -95); g.quadraticCurveTo(100, -20, 200, 50); g.fill(); g.stroke();
    for (let x = -170; x < 185; x += 8) { const y = x < -80 ? -90 + (-80 - x) * 1.3 : x > 75 ? -95 + (x - 75) * 1.15 : -92; g.lineWidth = x > 20 ? 2.6 : 1; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x + 8, y + 40, x + (x > 0 ? 20 : -8), 46); g.stroke(); }
    const tower = (x, y, w, h) => {
      g.lineWidth = 2; g.fillStyle = '#efe2bc'; g.fillRect(x, y - h, w, h); g.strokeRect(x, y - h, w, h);
      for (let px = x + w * 0.55; px < x + w; px += 3.5) { g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, y - h); g.lineTo(px, y); g.stroke(); }
      g.fillStyle = '#4a2c18'; g.beginPath(); g.moveTo(x - 4, y - h); g.lineTo(x + w / 2, y - h - w * 1.5); g.lineTo(x + w + 4, y - h); g.fill();
      for (let j = 0; j < 3; j++) g.fillRect(x + w * 0.22, y - h + 12 + j * 18, 4, 9);
      g.beginPath(); g.moveTo(x + w / 2, y - h - w * 1.5); g.lineTo(x + w / 2, y - h - w * 1.5 - 16); g.stroke();
    };
    g.fillStyle = '#e6d6aa'; g.fillRect(-80, -125, 155, 35); g.strokeRect(-80, -125, 155, 35);
    for (let x = -80; x < 75; x += 14) g.strokeRect(x, -134, 7, 9);
    tower(-86, -90, 26, 75); tower(-40, -112, 22, 70); tower(-8, -92, 40, 125); tower(48, -100, 20, 62); tower(70, -88, 24, 52);
    g.restore();
  };
  castle(W * 0.36, 1.05); castle(W * 0.72, 0.7);
  range(base - 8, 55, 80, '#d3bf8e', 'rgba(58,38,20,1)', 2.2, 5, 9);
  // 麓の木立と家。ここが手前の地面へつながる
  g.fillStyle = '#d3bf8e';
  for (let i = 0; i < 150; i++) {
    const x = r() * W, y = base - 16 + r() * 26, q = 7 + r() * 11;
    if (i % 9 === 0) { g.fillStyle = '#f1e6c4'; g.strokeStyle = '#2c1a0c'; g.lineWidth = 2; g.fillRect(x, y - 16, 26, 18); g.strokeRect(x, y - 16, 26, 18); g.fillStyle = '#3a2212'; g.beginPath(); g.moveTo(x - 4, y - 16); g.lineTo(x + 13, y - 32); g.lineTo(x + 30, y - 16); g.fill(); continue; }
    g.fillStyle = '#bda878'; g.strokeStyle = '#2a190b'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y - q, q, 0, 6.29); g.fill(); g.stroke();
    for (let k = -q * 0.2; k < q; k += 3) { g.beginPath(); g.arc(x - q * 0.45, y - q - q * 0.35, q + k * 0.6, 0.15, 1.15); g.stroke(); }
  }
  // 下の端はぎざぎざに消える
  g.globalCompositeOperation = 'destination-out';
  const fade = g.createLinearGradient(0, base, 0, base + 34); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, '#000'); g.fillStyle = fade; g.fillRect(0, base, W, H - base);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function horizon(r) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(FAR.w, FAR.h), new THREE.MeshBasicMaterial({ map: horizonArt(r), transparent: true, alphaTest: 0.04, toneMapped: false }));
  m.geometry.translate(0, FAR.h / 2 - FAR.ground, 0);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(1, 0.98, 1), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
  m.userData.fx = true; return m;
}

// 石積みの土台。見える +x と +z の面に目地を刻む
function masonry(K, x0, x1, z0, z1, top, key = 'brick') {
  K.put(key, bx(x1 - x0, top, z1 - z0), (x0 + x1) / 2, top / 2, (z0 + z1) / 2);
  for (let y = top - 0.12, row = 0; y > 0.3; y -= 0.55, row++) {
    K.stick('line', [x0, y, z1 + 0.01], [x1 + 0.01, y, z1 + 0.01], 0.025, 0.025, 4); K.stick('line', [x1 + 0.01, y, z0], [x1 + 0.01, y, z1 + 0.01], 0.025, 0.025, 4);
    for (let x = x0 + (row % 2) * 0.6 + 0.3; x < x1; x += 1.2) K.stick('line', [x, y, z1 + 0.012], [x, y - 0.55, z1 + 0.012], 0.018, 0.018, 3);
    for (let z = z0 + (row % 2) * 0.6 + 0.3; z < z1; z += 1.2) K.stick('line', [x1 + 0.012, y, z], [x1 + 0.012, y - 0.55, z], 0.018, 0.018, 3);
  }
  // 根元と角は黒く
  K.stick('line', [x1 + 0.02, 0, z1 + 0.02], [x1 + 0.02, top, z1 + 0.02], 0.05);
  for (let x = x0 + 1.1; x < x1 - 0.6; x += 2.4) { K.put('eye', bx(0.42, 0.8, 0.05), x, top * 0.45, z1 + 0.02); K.put('eye', cy(0.21, 0.21, 0.05, 12), x, top * 0.45 + 0.4, z1 + 0.02, Math.PI / 2); }
  for (let z = z0 + 1.1; z < z1 - 0.6; z += 2.4) { K.put('eye', bx(0.05, 0.8, 0.42), x1 + 0.02, top * 0.45, z); K.put('eye', cy(0.21, 0.21, 0.05, 12), x1 + 0.02, top * 0.45 + 0.4, z, 0, 0, Math.PI / 2); }
}
const merlons = (K, x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 0.8)); for (let i = 0; i <= n; i++) K.put('brick', bx(0.42, 0.5, 0.42), x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n); };
function turret(K, x, z, h, w = 0.8) {
  K.put('brick', cy(w, w * 1.15, h, 12), x, h / 2, z); K.put('roof', new THREE.ConeGeometry(w * 1.35, w * 2, 12), x, h + w, z);
  for (let y = 0.6; y < h; y += 0.7) K.put('line', cy(w * 1.15 - (y / h) * w * 0.15 + 0.01, w * 1.15 - (y / h) * w * 0.15 + 0.01, 0.05, 12, true), x, y, z);
  K.put('eye', bx(0.2, 0.55, 0.2), x + w * 0.72, h - 0.8, z + w * 0.72, 0, Math.PI / 4);
}

// 彫り師の工房。奥の二面の壁だけを立てる
function workshop(group, K, r) {
  masonry(K, -3.4, 4.75, -3.4, 6.2, 9.1, 'plaster');
  for (let z = -3; z <= 6.2; z += 0.7) K.stick('line', [-3.2, 9.11, z], [4.75, 9.11, z], 0.014, 0.014, 3);
  for (let i = 0; i < 26; i++) { const x = -3 + r() * 7.6, z = -3 + Math.floor(r() * 13) * 0.7; K.stick('line', [x, 9.11, z], [x, 9.11, z + 0.7], 0.012, 0.012, 3); }
  K.put('plaster', bx(0.4, 4.2, 9.6), -3.2, 11.2, 1.4); K.put('plaster', bx(7.95, 4.2, 0.4), 0.77, 11.2, -3.2);
  for (const [x, z] of [[-3, -3], [-3, 6.1], [4.6, -3], [-3, 1.6]]) K.stick('wood', [x, 9.1, z], [x, 13.4, z], 0.17, 0.17, 6);
  K.stick('wood', [-3, 13.3, -3], [-3, 13.3, 6.3], 0.17, 0.17, 6); K.stick('wood', [-3, 13.3, -3], [4.8, 13.3, -3], 0.17, 0.17, 6);
  // 窓
  const view = canvasTex(256, (g) => {
    g.fillStyle = '#fbf4de'; g.fillRect(0, 0, 256, 256); g.strokeStyle = INK; g.lineWidth = 2;
    for (let j = 0; j < 3; j++) { g.beginPath(); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 130 + j * 26 - Math.abs(Math.sin(x * 0.028 + j * 2)) * (70 - j * 18)); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(0, 190 + i * 2.6); g.lineTo(256, 186 + i * 2.6 + Math.sin(i) * 6); g.lineWidth = 0.7 + i * 0.04; g.stroke(); }
    g.lineWidth = 2; for (const [x, h] of [[150, 70], [172, 92], [196, 60]]) { g.strokeRect(x, 150 - h, 18, h); g.beginPath(); g.moveTo(x - 4, 150 - h); g.lineTo(x + 9, 124 - h); g.lineTo(x + 22, 150 - h); g.stroke(); }
  }, false);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.2), new THREE.MeshBasicMaterial({ map: view, toneMapped: false })); pane.position.set(0.9, 11.5, -2.97); group.add(pane);
  for (const x of [-0.55, 0.9, 2.35]) K.stick('wood', [x, 10.35, -2.93], [x, 12.65, -2.93], 0.1, 0.1, 6);
  for (const y of [10.35, 11.75, 12.65]) K.stick('wood', [-0.55, y, -2.93], [2.35, y, -2.93], 0.09, 0.09, 6);
  K.put('wood', bx(3.3, 0.18, 0.5), 0.9, 10.28, -2.8);
  // 壁の棚と道具
  K.put('wood', bx(0.55, 0.14, 4.2), -2.75, 11.9, 0.4);
  for (let i = 0; i < 6; i++) { const z = -1.4 + i * 0.7; K.put(i % 2 ? 'dark' : 'metal', cy(0.17, 0.2, 0.3 + (i % 3) * 0.14, 10), -2.75, 12.15 + (i % 3) * 0.07, z); }
  for (let i = 0; i < 7; i++) { const z = -1.2 + i * 0.5; K.stick('wood', [-2.93, 11.5, z], [-2.93, 11.1, z], 0.08, 0.07, 6); K.stick('line', [-2.93, 11.1, z], [-2.93, 10.4 - (i % 3) * 0.12, z], 0.028, 0.012, 4); }
  // 立てかけた大きな銅の板
  K.put('copper', bx(0.14, 2.7, 2.6), -2.65, 10.42, 3.9, 0, 0, -0.14);
  for (const q of [0.35, 0.7, 1.0]) K.put('line', tor(q, 0.02, 32, 4), -2.5 - 0.0, 10.45, 3.9, 0, Math.PI / 2);
  // 積んだ紙
  for (const [x, z, n] of [[-1.7, -1.9, 16], [3.6, -1.9, 9], [-1.5, 5.0, 11]]) for (let i = 0; i < n; i++) { const y = 9.14 + i * 0.075; K.put('sheet', bx(1.5, 0.06, 1.15), x, y, z, 0, (r() - 0.5) * 0.18); K.stick('line', [x - 0.74, y - 0.03, z + 0.58], [x + 0.74, y - 0.03, z + 0.58], 0.008, 0.008, 3); }
}

// 刷り物の外の机に置く道具(引いた時だけ見せる)
function deskTools() {
  const g = new THREE.Group(), K = Kit(g), W = (a, b, y = 0.4) => [(a + b) / 1.4142, y, (a - b) / 1.4142];
  for (let i = 0; i < 3; i++) { const b = 27.5 + i * 1.6; K.stick('metal', W(8, b), W(17, b), 0.16, 0.3); K.stick('wood', W(17, b), W(21, b), 0.6, 0.8, 8); K.put('wood', sph(0.85, 12, 8), ...W(21.2, b)); }
  K.put('dark', cy(1.9, 2.4, 2.2, 20), ...W(42, 28, 1.1)); K.put('eye', cy(1.35, 1.35, 0.2, 20), ...W(42, 28, 2.25)); K.stick('sheet', W(42, 28, 2.2), W(34, 30, 4.5), 0.1, 0.8, 5);
  K.put('metal', tor(3, 0.4, 40, 8), ...W(10, -23.5), Math.PI / 2); K.stick('wood', W(13.2, -23.5), W(20, -23.5), 0.5, 0.65, 8);
  for (let i = 0; i < 5; i++) K.put('sheet', bx(9, 0.12, 6), ...W(36, -25.5, 0.1 + i * 0.13), 0, -Math.PI / 4 + (i - 2) * 0.05);
  K.flush(); g.traverse((o) => { o.userData.fx = true; }); g.visible = false; return g;
}

// 締めの始まり(秒)。撮影の時だけ大きくする
const END_AT = 0;
const ISO = new THREE.Vector3(1, 0.5, 1).normalize(), TOP = new THREE.Vector3(0.001, 1, 0.001).normalize();

export default {
  ground: 0.2,
  dust: [-0.08, 0.035, '#6a5238'],
  floor: { main: ['#efe3c4', '#e6d8b6'] },
  trim: null, skirt: 0.8, thick: 0.4,
  mat(name) { return E({ lawn: 'lawn', table: 'stone', nest: 'press' }[name] || (name === 'main' ? 'magic' : 'desk')); },
  side() { return E('side'); },

  sheet(s, kit) {
    const key = { groove: 'groove', rhino: 'rhino', bowl: 'press', press: 'press' }[s.skin] || 'desk';
    const g = ribbonMesh(s, key, s.skin === 'groove' ? 'copper' : s.skin === 'rhino' ? 'hide' : 'side', s.skin === 'rhino' ? 0.55 : 0.34);
    const k = Kit(g);
    if (s.skin === 'bowl') for (let i = 0; i < s.nu; i++) k.stick('line', s.pts[s.nv * (s.nu + 1) + i], s.pts[s.nv * (s.nu + 1) + i + 1], 0.045);
    else edgeLines(k, s, s.skin === 'rhino' ? 0.05 : 0.038);
    if (s.skin === 'rhino') {
      // よろいの板の継ぎ目と鋲
      for (const u of [0.13, 0.3, 0.46, 0.63, 0.8]) {
        const at = (v, du = 0, up = 0.02) => { const p = s.at(u + du + 0.03 * Math.sin(v * Math.PI), v); return [p[0], p[1] + up, p[2]]; };
        for (let i = 0; i < 14; i++) { k.stick('line', at(i / 14), at((i + 1) / 14), 0.035); k.stick('line', at(i / 14, 0.012), at((i + 1) / 14, 0.012), 0.014); k.stick('dark', at(i / 14, -0.017, -0.01), at((i + 1) / 14, -0.017, -0.01), 0.04); }
        for (let i = 0; i <= 8; i++) { const p = at(0.04 + i * 0.115, 0.036, 0.0); k.put('hide', sph(0.085, 10, 6), ...p, 0, 0, 0, [1, 0.45, 1]); }
      }
      for (let i = 0; i <= 46; i++) for (const v of [0.06, 0.94]) { const p = s.at(i / 46, v); k.put('hide', sph(0.07, 8, 5), p[0], p[1], p[2], 0, 0, 0, [1, 0.5, 1]); }
    }
    if (s.skin === 'groove') for (const v of [0.14, 0.86]) for (let i = 0; i < s.nu; i++) { const a = s.at(i / s.nu, v), b = s.at((i + 1) / s.nu, v); k.stick('line', [a[0], a[1] + 0.012, a[2]], [b[0], b[1] + 0.012, b[2]], 0.012, 0.012, 4); }
    k.flush();
    return g;
  },

  rails(rails) {
    const g = new THREE.Group(), k = Kit(g);
    for (const q of rails) {
      const at = (e, h) => [0, 1, 2].map((i) => q.c[i] + q.u[i] * q.e[0] * e + q.v[i] * h);
      const top = q.e[1], n = Math.max(1, Math.round(q.e[0] * 2 / 0.85));
      k.stick('wood', at(-1, top), at(1, top), 0.07);
      k.stick('line', at(-1, top + 0.072), at(1, top + 0.072), 0.012, 0.012, 4);
      for (let i = 0; i <= n; i++) { const e = -1 + 2 * i / n; k.stick('wood', at(e, -q.e[1]), at(e, top), 0.055); k.put('dark', sph(0.085, 8, 6), ...at(e, top)); }
    }
    k.flush(); return g;
  },

  mover(m, kit) {
    const r = rng(Math.round(m.x * 13 + m.z * 7));
    if (m.type === 'tray') {
      const g = new THREE.Group(), pan = new THREE.Group(), k = Kit(pan);
      k.put('metal', cy(1.0, 0.92, 0.14, 36), 0, -0.08, 0); k.put('line', tor(1.0, 0.03), 0, -0.01, 0, Math.PI / 2); k.put('line', tor(0.62, 0.012), 0, 0.0, 0, Math.PI / 2);
      for (const a of [0.8, 2.34, 3.94, 5.5]) k.stick('line', [Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98], [0, 2.7, 0], 0.018, 0.018, 4);
      k.flush(); g.add(pan);
      const beam = new THREE.Group(), b = Kit(beam), top = 12.6;
      b.stick('wood', [-2.6, 0, 0], [2.6, 0, 0], 0.11); b.put('metal', sph(0.2), 0, 0, 0); b.put('metal', cy(0.6, 0.55, 0.12), -2.6, -2.7, 0);
      for (const a of [-0.45, 0.45]) b.stick('line', [-2.6, 0, 0], [-2.6 + a, -2.66, 0], 0.015, 0.015, 4);
      for (let i = 0; i < 3; i++) b.put('dark', cy(0.3 - i * 0.05, 0.34 - i * 0.05, 0.24), -2.6, -2.52 + i * 0.24, 0);
      b.flush(); beam.position.set(m.x + 2.6, top, m.z); g.add(beam);
      const post = new THREE.Group(), p = Kit(post);
      p.stick('wood', [m.x + 2.6, 0.2, m.z], [m.x + 2.6, top, m.z], 0.11, 0.08, 10); p.put('wood', sph(0.26), m.x + 2.6, top + 0.3, m.z); p.flush(); g.add(post);
      const arm = new THREE.Mesh(cy(0.012, 0.012, 1, 4), new THREE.MeshBasicMaterial({ color: INK })); g.add(arm);
      kit.anim.push(() => {
        const y = m.py ?? m.y; pan.position.set(m.px, y, m.pz);
        const s = (y - m.a[1]) / (m.b[1] - m.a[1]); beam.rotation.z = (s - 0.5) * -0.35;
        const ey = top + 2.6 * Math.sin((s - 0.5) * 0.35), y0 = y + 2.7; arm.position.set(m.px, (ey + y0) / 2, m.pz); arm.scale.y = Math.max(0.01, ey - y0);
      });
      return g;
    }
    if (m.type === 'bump' || m.type === 'slider') {
      let o;
      if (m.skin === 'hare') { o = hare(r, 0.44, 220); }
      else if (m.skin === 'tuft') { o = new THREE.Group(); const k = Kit(o); k.put('grass', sph(0.3, 12, 8), 0, 0.14, 0, 0, 0, 0, [1.1, 0.8, 1.1]); for (let i = 0; i < 40; i++) { const a = r() * 6.28, q = r() * 0.28; k.stick(i % 3 ? 'grass' : 'hair', [Math.cos(a) * q, 0.1, Math.sin(a) * q], [Math.cos(a) * q * 2, 0.45 + r() * 0.3, Math.sin(a) * q * 2], 0.028, 0.003, 4); } k.flush(); }
      else { o = new THREE.Group(); const k = Kit(o); k.put('hide', sph(0.33, 18, 12), 0, 0.08, 0, 0, 0, 0, [1, 0.9, 1]); k.put('dark', sph(0.13, 10, 8), 0, 0.38, 0); k.put('line', tor(0.34, 0.03), 0, 0.04, 0, Math.PI / 2); k.flush(); }
      kit.anim.push((t, w) => {
        const a = w.t - m.hit, q = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz);
        if (m.skin === 'hare') { o.position.y += Math.abs(Math.sin(t * 6)) * 0.12; if (Math.abs(m.vz || 0) > 0.05) o.rotation.y = m.vz > 0 ? 0 : Math.PI; o.scale.set(0.44 * (1 + q), 0.44 * (1 - q), 0.44 * (1 + q)); }
        else o.scale.set(1 + q, 1 - q, 1 + q);
      });
      return o;
    }
    return null;
  },

  float() { return new THREE.Group(); },

  check(c) {
    const g = new THREE.Group(), k = Kit(g), x = c.x + 0.15, z = c.z + 0.15;
    k.stick('wood', [x, c.h, z], [x, c.h + 0.8, z], 0.04); k.put('red', bx(0.46, 0.26, 0.04), x + 0.24, c.h + 0.66, z); k.put('line', sph(0.06, 8, 6), x, c.h + 0.84, z); k.flush();
    return g;
  },

  goal(G) {
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    g.add(decal(inkTex(256, (c) => { c.translate(128, 128); for (const [q, w] of [[116, 7], [100, 2], [40, 3]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); } for (let i = 0; i < 32; i++) { c.rotate(Math.PI / 16); c.lineWidth = i % 2 ? 2 : 5; c.beginPath(); c.moveTo(46, 0); c.lineTo(i % 2 ? 76 : 96, 0); c.stroke(); } }), 2.1, 2.1, cx, G.h + 0.012, cz));
    return g;
  },

  sky(g, W, H, r) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d5c9a8'); gr.addColorStop(0.6, '#eee3c6'); gr.addColorStop(1, '#f2e9d0'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = INK; g.lineCap = 'round';
    // 太陽の光の線
    g.globalAlpha = 0.3; const sx = W * 0.2, sy = H * 0.14;
    for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, q = H * 0.06, l = H * (i % 2 ? 0.14 : 0.24) * (0.8 + r() * 0.4); g.lineWidth = i % 2 ? 1 : 2; g.beginPath(); g.moveTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke(); }
    g.beginPath(); g.arc(sx, sy, H * 0.05, 0, 7); g.lineWidth = 2.5; g.stroke();
    // 雲。下側に横の線を重ねる
    for (let n = 0; n < 12; n++) {
      const cx = r() * W, cyy = r() * H * 0.75, s = H * (0.04 + r() * 0.08);
      g.globalAlpha = 0.35; g.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(cx + (i - 2) * s * 0.75, cyy - Math.sin((i + 0.5) / 5 * 3.14) * s * 0.6, s * (0.45 + r() * 0.25), Math.PI * 0.95, Math.PI * 2.05); g.stroke(); }
      g.lineWidth = 1; for (let j = 0; j < 9; j++) { const w = s * 2.4 * (1 - j / 11) * (0.7 + r() * 0.5); g.beginPath(); g.moveTo(cx - w, cyy + j * s * 0.09); g.lineTo(cx + w * (0.5 + r() * 0.5), cyy + j * s * 0.09); g.stroke(); }
    }
    g.globalAlpha = 1;
  },

  build(kit) {
    const { group, anim } = kit, r = rng(77);  
    const K = Kit(group), add = (o) => (group.add(o), o);
    // ---- 地面の三段: 手前の岩と草、中ほどの川と畑と橋、奥の城と山なみ ----
    const landM = new THREE.ShaderMaterial({ vertexShader: landVert, fragmentShader: landFrag, uniforms: { uInv: U.uInv, washC: U.washC, ballP: U.ballP, washR: U.washR, uCam: U.uCam, uPrint: U.uPrint, paper: { value: lin('#eadcb4') }, ink: { value: lin('#120b06') }, far: { value: lin('#86704f') } } });
    add(new THREE.Mesh(landGeo(), landM));
    country(K, r);
    const back = add(horizon(r)), tools = add(deskTools()); this.tools = tools; this.end = -1;
    anim.push((t, w) => { back.visible = !w.done; back.position.set(w.ball.x - 13.5, -0.3, w.ball.z - 13.5); });
    workshop(group, K, r);

    // ---- 1 版画師の机 ----
    for (const [x, z] of [[0.3, 3.95], [4.6, 3.95], [0.3, 0.1]]) K.stick('wood', [x, 9.1, z], [x, 9.9, z], 0.22, 0.26, 8);
    for (const x of [0.5, 2.0, 3.5]) { K.put('wood', bx(1.2, 0.55, 0.08), x + 0.25, 9.55, 4.03); K.put('line', sph(0.08, 8, 6), x + 0.25, 9.55, 4.1); }
    add(decal(inkTex(512, (g) => { g.fillStyle = '#f6eed8'; g.fillRect(20, 20, 472, 472); g.lineWidth = 3; g.strokeRect(20, 20, 472, 472); g.globalAlpha = 0.9; g.lineWidth = 6; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(256, 280, 40 + i * 6, 3.3, 6); g.stroke(); } for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 30, 170, 16, 70, s * 0.25, 0, 7); g.stroke(); } g.beginPath(); g.arc(256, 260, 46, 0, 7); g.stroke(); for (let i = 0; i < 60; i++) { g.beginPath(); g.moveTo(60 + i * 6.6, 430); g.lineTo(70 + i * 6.6, 405 - (i % 7) * 4); g.stroke(); } }), 2.3, 2.3, 1.7, 10.008, 2.1, 0.2));
    // 彫刻刀、インクつぼ、虫眼鏡、ろうそく
    for (let i = 0; i < 4; i++) { const z = 0.45 + i * 0.22; K.stick('metal', [3.0, 10.05, z], [3.9, 10.05, z + 0.15], 0.025, 0.04); K.stick('wood', [3.9, 10.07, z + 0.15], [4.35, 10.09, z + 0.23], 0.07, 0.09, 8); }
    K.put('dark', cy(0.26, 0.34, 0.42), 0.55, 10.21, 0.55); K.put('eye', cy(0.18, 0.18, 0.04), 0.55, 10.43, 0.55); K.stick('sheet', [0.55, 10.4, 0.55], [1.15, 11.6, 0.3], 0.015, 0.11, 5);
    K.put('metal', tor(0.42, 0.06), 0.8, 10.1, 3.1, Math.PI / 2); K.stick('wood', [1.2, 10.08, 3.15], [2.0, 10.08, 3.4], 0.07, 0.08, 8);
    K.put('sheet', cy(0.13, 0.15, 0.8), 4.55, 10.4, 0.25); K.put('red', new THREE.ConeGeometry(0.08, 0.26, 8), 4.55, 10.95, 0.25);
    // かたつむり(かくれている)
    K.put('fur', sph(0.16, 12, 9), 4.4, 10.12, 3.6); K.put('line', tor(0.09, 0.016, 20, 4), 4.4, 10.14, 3.76); K.stick('fur', [4.3, 10.04, 3.6], [3.95, 10.1, 3.6], 0.07, 0.04); for (const s of [-1, 1]) K.stick('line', [3.98, 10.1, 3.6], [3.86, 10.34, 3.6 + s * 0.09], 0.01, 0.01, 4);

    // ---- 2 銅の板 ----
    const groove = kit.world.level.sheets.find((s) => s.skin === 'groove'), path = Array.from({ length: 61 }, (_, i) => groove.at(i / 60, 0.5));
    K.put('copper', bx(10.6, 0.3, 10.6), 8.4, 6.9, 3.6); K.put('line', bx(10.8, 0.1, 10.8), 8.4, 6.7, 3.6);
    for (let i = 4; i < 60; i += 8) if (path[i][0] > 5.4) { const h = path[i][1] - 0.4 - 7.0; K.put('brick', bx(1.0, h, 1.0), path[i][0], 7 + h / 2, path[i][2], 0, Math.PI / 4); }
    masonry(K, 4.75, 13.2, -1.2, 8.2, 6.7);
    merlons(K, 13.5, -1.2, 13.5, 8.2, 6.6); merlons(K, 10.4, 8.5, 13.2, 8.5, 6.6); turret(K, 13.5, -1.4, 8.4);
    const art = plateArt(), artM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: art }, cut: { value: 0.06 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D map;uniform float cut;varying vec2 v;void main(){vec4 t=texture2D(map,v);if(t.a<.05)discard;float o=t.r/max(t.a,.001);if(o>cut)discard;float fresh=smoothstep(cut-.07,cut,o);gl_FragColor=vec4(mix(vec3(.045,.008,.002),vec3(3.2,1.7,.6),fresh),t.a);}' });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), artM); plate.rotation.x = -Math.PI / 2; plate.position.set(8.4, 7.07, 3.6); plate.userData.fx = true; add(plate);
    let cut = 0.06; const sparks = add(new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#ffb060' }), 24)), so = new THREE.Object3D();
    anim.push((t, w) => {
      const b = w.ball; let best = 1e9, at = 0; for (let i = 0; i < path.length; i++) { const d = Math.hypot(path[i][0] - b.x, path[i][2] - b.z) + Math.abs(path[i][1] - b.y); if (d < best) { best = d; at = i; } }
      if (w.checkIndex >= 0) cut = 1.1; else if (best < 2) cut = Math.max(cut, 0.1 + at / 55); else if (b.x < 5 && b.y > 9.5) cut = 0.06;
      artM.uniforms.cut.value = cut;
      const on = best < 1.3 && Math.hypot(b.vx, b.vz) > 0.6 && w.checkIndex < 0;
      for (let i = 0; i < 24; i++) { const q = (t * 2.3 + i / 24) % 1; so.position.set(b.x - b.vx * q * 0.35 + Math.sin(i * 7) * q * 0.6, b.y - 0.25 + Math.sin(q * 3.1) * 0.35, b.z - b.vz * q * 0.35 + Math.cos(i * 5) * q * 0.6); so.scale.setScalar(on ? 1 - q : 0); so.rotation.set(t * 9, i, 0); so.updateMatrix(); sparks.setMatrixAt(i, so.matrix); }
      sparks.instanceMatrix.needsUpdate = true;
    });

    // ---- 3 うさぎの野原 ----
    masonry(K, 1.9, 9.9, 9.1, 14.9, 7.6);
    K.put('brick', cy(2.3, 2.7, 4.6, 16), 1.0, 2.3, 16.6); for (let y = 0.6; y < 4.5; y += 0.6) K.put('line', cy(2.7 - y * 0.087 + 0.01, 2.7 - y * 0.087 + 0.01, 0.05, 24, true), 1.0, y, 16.6);
    merlons(K, 2.2, 15.2, 9.6, 15.2, 7.7); merlons(K, 10.2, 9.3, 10.2, 10.6, 7.6); turret(K, 10.3, 15.5, 7.2);
    const big = hare(r, 2.7, 2600); big.position.set(1.0, 5.6, 16.6); big.rotation.y = 2.3; add(big);
    anim.push((t) => { big.scale.y = 2.7 * (1 + 0.012 * Math.sin(t * 1.7)); });
    K.put('lawn', sph(1, 30, 16), 1.0, 4.4, 16.6, 0, 0, 0, [3.6, 1.7, 3.6]);
    const blade = new THREE.ConeGeometry(0.02, 1, 3, 1, true); blade.translate(0, 0.5, 0);
    const grass = new THREE.InstancedMesh(blade, E('hair'), 2600), o = new THREE.Object3D();
    for (let i = 0; i < 2600; i++) {
      const c = i % 26 === 0 || !o.userData.c ? (o.userData.c = [2.1 + r() * 7.8, 9.1 + r() * 5.8]) : o.userData.c;
      const onPath = Math.abs(c[1] - 12.4) < 1.0 || Math.abs(c[0] - 5.7) < 1.0 && c[1] < 12.4, tall = onPath ? 0.07 : 0.16 + r() * 0.22;
      o.position.set(c[0] + (r() - 0.5) * 0.3, 8, c[1] + (r() - 0.5) * 0.3); o.rotation.set((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9); o.scale.set(1, tall, 1); o.updateMatrix(); grass.setMatrixAt(i, o.matrix);
    }
    add(grass);

    // ---- 4 サイ(道の下が胴、奥に頭) ----
    for (const [x, y, z, sx, sy, sz] of [[12.6, 5.2, 12.6, 2.9, 2.35, 2.5], [15.8, 5.0, 12.7, 3.2, 2.3, 2.45], [18.8, 4.6, 13.4, 2.8, 2.1, 2.0]]) K.put('hide', sph(1, 30, 20), x, y, z, 0, 0, 0, [sx, sy, sz]);
    // 脇腹に垂れるよろいの板
    for (const [x, z, s] of [[12.4, 14.7, 1], [15.8, 15.0, 1.15], [18.9, 15.1, 0.9]]) { K.put('rhino', sph(1, 22, 14), x, 5.5, z - 0.3, -0.15, 0, 0, [1.5 * s, 1.55 * s, 0.6]); K.put('line', tor(1, 0.025, 48, 4), x, 5.5, z + 0.22, -0.15, 0, 0, [1.3 * s, 1.34 * s, 1]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; K.put('dark', sph(0.09, 8, 5), x + Math.cos(a) * 1.15 * s, 5.5 + Math.sin(a) * 1.2 * s, z + 0.3 - Math.sin(a) * 0.17); } }
    for (const [x, z] of [[11.6, 14.0], [17.6, 14.6], [12.6, 10.9], [18.6, 11.6]]) { K.stick('hide', [x, 4.6, z], [x + 0.1, 0, z], 0.62, 0.85, 14); for (let i = 0; i < 3; i++) K.put('line', tor(0.66 + i * 0.05, 0.02, 24, 4), x + 0.05, 2.4 - i * 0.9, z, Math.PI / 2); for (const a of [0.5, 1.3, 2.1]) K.put('sheet', sph(0.2, 8, 6), x + Math.cos(a) * 0.7, 0.12, z + Math.sin(a) * 0.7); }
    // 頭は画面の右奥へ
    const head = new THREE.Group(), h = Kit(head);
    h.put('hide', sph(1, 26, 18), 0, 0, 0, 0, 0, -0.35, [1.6, 1.25, 1.15]);
    h.put('hide', sph(1, 22, 16), 1.4, -0.65, 0, 0, 0, -0.6, [1.3, 0.78, 0.8]);
    h.put('rhino', sph(1, 18, 12), -0.5, 0.35, 0, 0, 0, 0.2, [1.0, 1.15, 1.24]);
    h.stick('sheet', [2.0, -0.2, 0], [2.7, 1.55, 0], 0.34, 0.02, 14); h.stick('sheet', [1.15, 0.45, 0], [1.3, 1.15, 0], 0.18, 0.02, 10);
    for (let i = 0; i < 5; i++) h.put('line', tor(0.31 - i * 0.048, 0.016, 20, 4), 2.08 + i * 0.12, 0.02 + i * 0.3, 0, Math.PI / 2 - 0.38);
    for (const s of [-1, 1]) { h.put('white', sph(0.17, 12, 10), 0.7, 0.2, s * 1.02); h.put('eye', sph(0.11, 10, 8), 0.76, 0.19, s * 1.14); h.put('line', tor(0.26, 0.022, 24, 4), 0.7, 0.2, s * 1.04); h.put('line', tor(0.36, 0.016, 24, 4, 3.4), 0.68, 0.22, s * 1.04); h.put('eye', sph(0.09, 8, 6), 2.45, -0.78, s * 0.45); }
    for (let i = 0; i < 5; i++) h.put('line', tor(0.8 - i * 0.04, 0.018, 36, 4), 1.0 + i * 0.3, -0.45 - i * 0.14, 0, 0, Math.PI / 2 - 0.5, 0, [1, 0.95, 1]);
    h.flush();
    const ears = [-1, 1].map((s) => { const e = new THREE.Group(), k = Kit(e); k.put('hide', new THREE.ConeGeometry(0.34, 1.1, 12), 0, 0.55, 0, 0, 0, 0, [1, 1, 0.45]); k.put('dark', new THREE.ConeGeometry(0.2, 0.8, 10), 0, 0.5, 0.13, 0, 0, 0, [1, 1, 0.3]); k.flush(); e.position.set(-0.45, 0.95, s * 0.75); e.rotation.set(s * 0.45, 0, 0.3); head.add(e); return e; });
    head.position.set(18.0, 6.7, 8.6); head.rotation.y = 0.75; head.scale.setScalar(1.55); add(head);
    K.put('hide', sph(1, 20, 14), 16.8, 5.3, 10.6, 0, 0, 0, [2.0, 1.8, 1.9]);
    anim.push((t, w) => { const near = Math.hypot(w.ball.x - 19, w.ball.z - 12.5) < 3; ears.forEach((e, i) => { e.rotation.z = 0.3 + (near ? Math.sin(t * 16 + i) * 0.35 : Math.sin(t * 1.3 + i * 2) * 0.05); }); head.position.y = 6.7 + Math.sin(t * 1.4) * 0.07; });

    // ---- 5 魔法陣 ----
    masonry(K, 21.1, 26.9, 11.1, 16.9, 6.45);
    merlons(K, 27.25, 11.4, 27.25, 16.6, 6.45); merlons(K, 21.4, 17.25, 22.2, 17.25, 6.45); merlons(K, 25.8, 17.25, 26.6, 17.25, 6.45); merlons(K, 21.6, 10.75, 26.4, 10.75, 6.45);
    turret(K, 27.7, 10.3, 8.6, 0.85); turret(K, 27.7, 17.7, 6.6, 0.75); turret(K, 20.6, 17.6, 5.6, 0.7);
    masonry(K, 25.6, 27.0, 16.9, 19.2, 5.4);
    const tiles = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = 21.75 + i * 1.5, z = 11.75 + j * 1.5, d = add(decal(numTex(MAGIC[j][i]), 1.34, 1.34, x, 6.812, z)), glow = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.34), new THREE.MeshBasicMaterial({ color: '#ffb428', transparent: true, opacity: 0, depthWrite: false }));
      glow.rotation.x = -Math.PI / 2; glow.position.set(x, 6.806, z); glow.userData.fx = true; add(glow); d.renderOrder = 1; tiles.push({ i, j, x, z, glow, at: -9, seen: false });
    }
    anim.push((t, w) => {
      if (w.t < 0.2) for (const q of tiles) { q.seen = false; q.at = -9; }
      for (const q of tiles) if (Math.abs(w.ball.x - q.x) < 0.75 && Math.abs(w.ball.z - q.z) < 0.75 && Math.abs(w.ball.y - 7.1) < 0.5) { q.at = w.t; q.seen = true; }
      for (const q of tiles) {
        const row = tiles.filter((p) => p.j === q.j).every((p) => p.seen), col = tiles.filter((p) => p.i === q.i).every((p) => p.seen);
        q.glow.material.opacity = Math.max(Math.max(0, 1 - (w.t - q.at) / 1.6) * 0.75, row || col ? 0.42 + 0.2 * Math.sin(t * 4 + q.i + q.j) : q.seen ? 0.2 : 0);
      }
    });

    // ---- 6 塔と多面体 ----
    K.put('stone', cy(2.5, 2.9, 9.2, 8), 24, 4.6, 21); K.put('stone', bx(4.3, 0.5, 4.3), 24, 9.5, 21);
    merlons(K, 26.3, 19.4, 26.3, 22.8, 9.75); merlons(K, 22.4, 23.3, 25.6, 23.3, 9.75); merlons(K, 21.7, 19.4, 21.7, 22.8, 9.75);
    for (let i = 0; i < 8; i++) K.put('line', cy(2.56 + (8 - i) * 0.05, 2.56 + (8 - i) * 0.05, 0.07, 8, true), 24, 1 + i, 21);
    for (let i = 0; i < 6; i++) K.put('eye', bx(0.3, 0.6, 0.1), 22.8 + (i % 3) * 1.2, 3.4 + Math.floor(i / 3) * 2.6, 23.5);
    const solid = new THREE.Group(), sg = new THREE.DodecahedronGeometry(1.5);
    solid.add(mesh('stone', sg)); const ek = Kit(solid), ep = new THREE.EdgesGeometry(sg).attributes.position;
    for (let i = 0; i < ep.count; i += 2) ek.stick('line', [ep.getX(i), ep.getY(i), ep.getZ(i)], [ep.getX(i + 1), ep.getY(i + 1), ep.getZ(i + 1)], 0.04, 0.04, 5);
    ek.flush(); solid.position.set(19.2, 10.2, 23.4); add(solid);
    K.put('stone', cy(1.1, 1.5, 8.6, 6), 19.2, 4.3, 23.4);
    anim.push((t) => { solid.rotation.set(0.4, t * 0.15, 0.2); });

    // ---- 7 砂時計 ----
    
    for (const [y, q] of [[9.3, 0.8], [8.9, 0.55], [8.5, 0.8], [7.4, 1.9]]) K.put('line', tor(q, 0.022, 64, 4), 28.4, y, 21, Math.PI / 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, pts = [[2.7, 11.6], [1.9, 10.4], [0.8, 9.3], [0.55, 8.9], [0.8, 8.5], [1.9, 7.4]]; for (let j = 0; j < 5; j++) K.stick('line', [28.4 + Math.cos(a) * pts[j][0], pts[j][1], 21 + Math.sin(a) * pts[j][0]], [28.4 + Math.cos(a) * pts[j + 1][0], pts[j + 1][1], 21 + Math.sin(a) * pts[j + 1][0]], 0.012, 0.012, 3); }
    const sand = add(new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.055), E('dark'), 260));
    anim.push((t) => { for (let i = 0; i < 260; i++) { const q = (t * 0.22 + i / 260) % 1, y = 11.4 - q * 5.2, waist = 0.15 + Math.abs(y - 8.9) * 0.55, a = i * 2.4, rr = waist * (0.3 + ((i * 37) % 60) / 100); so.position.set(28.4 + Math.cos(a) * rr, y, 21 + Math.sin(a) * rr); so.scale.setScalar(1); so.rotation.set(i, t * 2, 0); so.updateMatrix(); sand.setMatrixAt(i, so.matrix); } sand.instanceMatrix.needsUpdate = true; });
    K.put('stone', cy(2.3, 1.4, 5.4, 16), 28.2, 2.9, 21);

    // ---- 8 刷り機 ----
    for (const x of [26.3, 29.9]) { K.stick('wood', [x, 0, 25.9], [x, 8.3, 25.9], 0.26, 0.22, 8); K.put('metal', cy(0.34, 0.34, 0.5), x, 6.9, 25.9, 0, 0, Math.PI / 2); }
    K.stick('wood', [26, 8.1, 25.9], [30.2, 8.1, 25.9], 0.2, 0.2, 8);
    masonry(K, 26.2, 29.8, 23.3, 27.6, 4.4);
    K.put('wood', bx(3.4, 0.3, 5.0), 28, 4.5, 25.8, 0.14);
    const roller = new THREE.Group(), rk = Kit(roller);
    rk.put('metal', cy(0.62, 0.62, 3.2, 36), 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; rk.stick('line', [-1.55, Math.cos(a) * 0.63, Math.sin(a) * 0.63], [1.55, Math.cos(a) * 0.63, Math.sin(a) * 0.63], 0.014, 0.014, 4); }
    for (const s of [-1, 1]) { rk.put('wood', tor(0.95, 0.07, 32, 6), s * 2.2, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; rk.stick('wood', [s * 2.2, 0, 0], [s * 2.2, Math.cos(a) * 1.25, Math.sin(a) * 1.25], 0.06, 0.06, 6); } }
    rk.stick('metal', [-2.3, 0, 0], [2.3, 0, 0], 0.11); rk.flush(); roller.position.set(28.05, 6.95, 25.9); add(roller);
    anim.push((t) => { roller.rotation.x = t * 1.6; });
    // 干してある刷り上がり
    K.stick('line', [31, 8.4, 23], [31, 8.4, 33], 0.02, 0.02, 4); K.stick('wood', [31, 0, 23], [31, 8.5, 23], 0.1); K.stick('wood', [31, 0, 33], [31, 8.5, 33], 0.1);
    const prints = [0, 1, 2, 3].map((n) => inkTex(128, (g) => { g.fillStyle = '#f6eed8'; g.fillRect(2, 2, 124, 124); g.lineWidth = 2.5; g.strokeRect(12, 12, 104, 104); g.lineWidth = 1.5; if (n === 0) for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(64, 70, 10 + i * 4, 6 + i * 3, i * 0.1, 0, 7); g.stroke(); } else if (n === 1) { for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(16 + i * 4, 110); g.lineTo(20 + i * 4, 90 - (i % 5) * 8); g.stroke(); } g.beginPath(); g.arc(84, 40, 16, 0, 7); g.stroke(); } else if (n === 2) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 12, 40, 8, 26, s * 0.3, 0, 7); g.stroke(); } g.beginPath(); g.arc(64, 82, 24, 0, 7); g.stroke(); } else for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(18, 100 - i * 5); g.quadraticCurveTo(64, 20 + i * 11, 110, 100 - i * 5); g.stroke(); } }));
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.35), new THREE.MeshBasicMaterial({ map: prints[i % 4], transparent: true, side: THREE.DoubleSide })); m.rotation.y = -Math.PI / 2; m.position.set(31, 7.65, 23.9 + i * 1.35); add(m); anim.push((t) => { m.rotation.x = Math.sin(t * 1.5 + i) * 0.07; }); }

    // ---- 9 色の庭(丸い丘の上) ----
    K.put('lawn', cy(5.6, 9.2, 4.5, 40, true), 27, 2.25, 31.5); K.put('lawn', new THREE.CircleGeometry(5.6, 40), 27, 4.5, 31.5, -Math.PI / 2);
    for (const q of [0.25, 0.5, 0.75]) K.put('line', tor(9.2 - 3.6 * q + 0.02, 0.035, 80, 4), 27, 4.5 * q, 31.5, Math.PI / 2);
    for (let i = 0; i < 110; i++) {
      const a = r() * 6.283, q = r(), R = 9.1 - 3.4 * q, x = 27 + Math.cos(a) * R, z = 31.5 + Math.sin(a) * R, y = 4.5 * q;
      if (z < 27 && Math.abs(x - 28) < 3) continue;
      K.stick('leaf', [x, y - 0.1, z], [x, y + 0.5, z], 0.04, 0.03, 4); K.put(i % 2 ? 'red' : 'water', sph(0.19, 8, 6), x, y + 0.6, z, 0, 0, 0, [1, 0.6, 1]); K.put('leaf', sph(0.36, 7, 5), x, y + 0.3, z, 0, 0, 0, [1, 0.5, 1]);
    }
    for (const [x, z, s] of [[19.4, 30, 1.2], [35, 28, 1.4], [20.5, 38, 0.9], [34, 38, 1.0]]) { const y = hill(x, z); K.stick('wood', [x, y, z], [x, y + 3 + s, z], 0.3, 0.18, 8); for (let j = 0; j < 14; j++) K.put('leaf', sph(0.55 * s, 11, 8), x + (r() - 0.5) * 1.6 * s, y + 3.4 + s + (r() - 0.3) * 1.1 * s, z + (r() - 0.5) * 1.6 * s); }

    // 床の端の線
    for (const q of kit.world.level.walls) if (q.open) { K.stick('line', q.a, q.b, 0.042, 0.042, 5); }
    K.flush();
  },

  mood(t, w, env) {
    const { camera, dt, ball } = env, b = w.ball, dev = ball.parent;
    if (dev) { dev.updateMatrixWorld(); U.uInv.value.copy(dev.matrixWorld).invert(); }
    U.ballP.value.set(b.x, b.y, b.z); U.time.value = t;
    // 色は玉からにじむ。庭に入ると足もとに、ゴールで国じゅうへ
    if (!w.done) this.end = -1;
    else if (this.end < 0) { this.end = END_AT; U.washR.value = 1.5; } else this.end += dt;
    const e = this.end;
    if (w.done) U.washR.value = Math.min(90, 1.5 + e * 4 + e * e * 1.6);
    else U.washR.value = w.checkIndex >= 4 ? Math.min(5.5, U.washR.value + dt * 2) : 0;
    if (U.washR.value > 0) U.washC.value.set(b.x, b.y, b.z);
    // 朝・昼・夕・翌朝
    const hour = U.washR.value > 1 ? 3 : w.checkIndex >= 2 ? 2 : w.checkIndex >= 0 || b.x > 5.2 ? 1 : 0;
    this.post.uniforms.tint.value.lerp(TINT[hour], Math.min(1, dt * 1.5));
    const s = w.done ? sm(0.4, 5.5, e) : 0;
    this.post.uniforms.wash.value = Math.min(1, U.washR.value / 24) * (1 - s);
    U.uPrint.value = w.done ? sm(1.6, 4.2, e) : 0; if (this.tools) this.tools.visible = e > 1.6;
    camera.fov += ((w.checkIndex === 0 && b.x > 10.4 ? 21 : w.checkIndex === 1 ? 34 : w.checkIndex >= 4 ? 34 : 30) - camera.fov) * Math.min(1, dt);
    if (w.done && dev) {
      // 低い寄りから真上へ引く。国全体が机の上の一枚の刷り物になる
      const m = dev.matrixWorld, from = new THREE.Vector3(b.x, b.y, b.z).applyMatrix4(m), to = new THREE.Vector3(16, 2, 12);
      const target = from.lerp(to.applyMatrix4(m), sm(0.15, 1, s)), up = new THREE.Vector3(0, 1, 0), flat = new THREE.Vector3(1, 0, -1).normalize(), zero = new THREE.Vector3();
      const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(ISO, zero, up)), q1 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(TOP, zero, flat));
      q0.slerp(q1, s).premultiply(dev.quaternion);
      const tan = Math.tan(camera.fov * Math.PI / 360), D = 15 + (Math.max(33 / tan / camera.aspect, 25 / tan) - 15) * s * s * (3 - 2 * s);
      camera.quaternion.copy(q0); camera.position.set(0, 0, D).applyQuaternion(q0).add(target);
      camera.clearViewOffset(); camera.near = 1; camera.far = D + 220; U.uCam.value = Math.max(25, D);
    } else U.uCam.value = camera.position.length();
    camera.updateProjectionMatrix();
  },

  post: {
    uniforms: { tDiffuse: { value: null }, tint: { value: new THREE.Vector3(0.94, 0.94, 0.98) }, wash: { value: 0 } },
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 tint; uniform float wash; varying vec2 v;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){ vec3 c = texture2D(tDiffuse, v).rgb * tint;
  float sky = smoothstep(.45,.95,v.y) * smoothstep(1.3-wash*1.6, 1.0-wash*1.6, v.y*.3+nz(v*4.)*.7);
  c *= mix(vec3(1.), vec3(.68,.83,.98), sky*wash*(.6+.6*nz(v*7.)));
  c *= 1. - .22*smoothstep(.45,.85,distance(v,vec2(.5)));
  c *= .96 + .08*h21(floor(v*vec2(900.,620.)));
  gl_FragColor = vec4(c,1.); }`,
  },
};
const TINT = [new THREE.Vector3(0.93, 0.92, 0.97), new THREE.Vector3(1.02, 0.99, 0.94), new THREE.Vector3(1.04, 0.87, 0.7), new THREE.Vector3(1.02, 1.01, 0.99)];
