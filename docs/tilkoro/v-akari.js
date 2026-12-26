// 紙の灯籠の祭り。紙は中心が明るく縁が濃い。町と空は藍で抑え、灯籠だけを燃やす。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, rng, shade } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };
const once = {}; const memo = (k, f) => once[k] || (once[k] = f());
const glow = [];                         // 灯が入ると明るくなる紙
let streetMat = null, night = 0, skyG = null, skySize = [0, 0], skyKey = -1, curtain = null;

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// 紙の灯り。map をそのまま発光にも使う
function paper(map, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.2, roughness: 0.85, side: THREE.DoubleSide, ...o });
  glow.push([m, o.lo ?? 0.12, o.hi ?? 0.72]); return m;
}
const solid = (color, o = {}) => memo('s' + color + JSON.stringify(o), () => phys({ color, roughness: 0.7, ...o }));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = shade(new THREE.Mesh(g, m)); o.position.set(x, y, z); return o; };
const tube = (pts, r, m, seg = 24, sides = 6) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, sides), m);

// ---- 紙に描く ----
function fill(g, path, inner, outer, x, y, r, line = 14) {
  const f = g.createRadialGradient(x, y, r * 0.08, x, y, r); f.addColorStop(0, inner); f.addColorStop(0.55, outer); f.addColorStop(1, shadeHex(outer, -0.45));
  g.beginPath(); path(g); g.closePath(); g.fillStyle = f; g.fill();
  if (line) { g.strokeStyle = '#120a06'; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); }
}
function shadeHex(c, k) { const q = new THREE.Color(c); q.offsetHSL(0, 0, k * 0.35); return '#' + q.getHexString(); }
const poly = (pts) => (g) => { g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); };
const curve = (pts) => (g) => { g.moveTo(...pts[0]); for (let i = 1; i + 2 < pts.length; i += 3) g.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); };
const oval = (x, y, a, b, rot = 0) => (g) => g.ellipse(x, y, a, b, rot, 0, TAU);
function stroke(g, path, color, w) { g.beginPath(); path(g); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
// 左右対称に描く
const both = (g, s, f) => { f(1); g.save(); g.translate(s, 0); g.scale(-1, 1); f(-1); g.restore(); };
function eye(g, x, y, r, iris, lid) {
  fill(g, oval(x, y, r * 1.35, r, -0.18), '#ffffff', '#f4e6bd', x, y, r * 1.5);
  fill(g, oval(x + 6, y + 6, r * 0.66, r * 0.7), '#fff2a0', iris, x, y, r * 0.8, 8);
  fill(g, oval(x + 8, y + 8, r * 0.3, r * 0.36), '#000', '#000', x, y, r, 0);
  fill(g, oval(x - r * 0.08, y - r * 0.16, r * 0.13, r * 0.11), '#fff', '#fff', x, y, r * 4, 0);
  stroke(g, curve([[x - r * 1.5, y - r * 0.2], [x - r * 0.6, y - r * 1.55], [x + r * 0.8, y - r * 1.5], [x + r * 1.7, y - r * 0.9]]), lid, r * 0.3);
  stroke(g, curve([[x - r * 1.5, y - r * 0.2], [x - r * 0.6, y - r * 1.55], [x + r * 0.8, y - r * 1.5], [x + r * 1.7, y - r * 0.9]]), '#120a06', 8);
}
// 針金の骨の影と、ろう引きの白い線
function ribs(g, s, R) {
  g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(30,12,0,.22)'; g.lineWidth = 5;
  for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(i * s / 9, 0); g.quadraticCurveTo(s / 2 + (i - 4.5) * s / 6, s / 2, i * s / 9, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 9); g.quadraticCurveTo(s / 2, i * s / 9 + (i - 4.5) * 14, s, i * s / 9); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,250,220' : '90,20,0'},${0.05 + R() * 0.08})`; g.beginPath(); g.arc(R() * s, R() * s, 4 + R() * 26, 0, TAU); g.fill(); }
  g.restore();
}
const FACE = {
  dragon(g, s, R) {
    // たてがみの炎
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI * 1.14 + i / 14 * Math.PI * 1.28, x = 512 + Math.cos(a) * 330, y = 500 + Math.sin(a) * 320, X = 512 + Math.cos(a + 0.12) * 500, Y = 500 + Math.sin(a + 0.12) * 490;
      fill(g, curve([[x - 70 * Math.sin(a), y + 70 * Math.cos(a)], [x, y], [(x + X) / 2 + 40, (y + Y) / 2 - 40], [X, Y], [(x + X) / 2, (y + Y) / 2], [x, y], [x + 70 * Math.sin(a), y - 70 * Math.cos(a)]]), '#fff6a0', i % 2 ? '#ff5a10' : '#ffb000', x, y, 230, 9);
    }
    fill(g, curve([[512, 120], [800, 120], [880, 340], [850, 500], [960, 640], [820, 720], [760, 700], [700, 940], [600, 990], [512, 990], [424, 990], [324, 940], [264, 700], [200, 720], [64, 640], [174, 500], [144, 340], [224, 120], [512, 120]]), '#b8fff0', '#108a6a', 512, 470, 560, 18);
    both(g, 1024, () => {
      for (let i = 0; i < 4; i++) stroke(g, curve([[190 + i * 26, 420 + i * 70], [210 + i * 30, 390 + i * 70], [270 + i * 30, 400 + i * 70], [280 + i * 30, 450 + i * 70]]), '#fdfbe8', 9);
      eye(g, 335, 430, 82, '#e8920a', '#d8200e');
      for (const [a, b] of [[0, 0], [52, -34], [104, -44]]) fill(g, curve([[240 + a, 330 + b], [230 + a, 260 + b], [270 + a, 220 + b], [330 + a, 200 + b], [320 + a, 260 + b], [330 + a, 290 + b], [300 + a, 330 + b]]), '#fff7b0', '#ff7a12', 290 + a, 300 + b, 90, 8);
    });
    // 額の宝珠
    fill(g, oval(512, 235, 62, 74), '#fffbe0', '#e8b21a', 512, 230, 80); stroke(g, oval(512, 235, 30, 40), '#c8200c', 12);
    // 鼻と口
    fill(g, curve([[440, 440], [470, 380], [554, 380], [584, 440], [600, 540], [700, 560], [660, 640], [610, 680], [560, 620], [512, 640], [464, 620], [414, 680], [364, 640], [324, 560], [424, 540], [440, 440]]), '#ffe9c0', '#e0521c', 512, 540, 210, 14);
    both(g, 1024, () => { fill(g, oval(430, 610, 34, 26, 0.4), '#5a0800', '#200000', 430, 610, 40, 8); });
    fill(g, curve([[262, 690], [380, 740], [440, 700], [512, 710], [584, 700], [644, 740], [762, 690], [720, 880], [640, 930], [512, 930], [384, 930], [304, 880], [262, 690]]), '#ff8a50', '#b00d0a', 512, 830, 270, 16);
    for (let i = 0; i < 8; i++) { const x = 320 + i * 55, big = i === 1 || i === 6; fill(g, poly([[x - 26, 718 + (i > 1 && i < 6 ? 0 : -6)], [x + 26, 718], [x + (big ? 10 : 0), big ? 840 : 776]]), '#ffffff', '#efe4c4', x, 730, 90, 8); }
    for (let i = 0; i < 6; i++) { const x = 374 + i * 55; fill(g, poly([[x - 24, 920], [x + 24, 920], [x, i === 0 || i === 5 ? 810 : 862]]), '#ffffff', '#efe4c4', x, 900, 90, 8); }
    both(g, 1024, () => { stroke(g, curve([[400, 620], [260, 650], [150, 560], [70, 420]]), '#120a06', 30); stroke(g, curve([[400, 620], [260, 650], [150, 560], [70, 420]]), '#ffd21c', 16); });
  },
  tiger(g, s) {
    both(g, 1024, () => { fill(g, curve([[200, 360], [120, 200], [180, 90], [330, 170]]), '#fff0c0', '#ff9012', 220, 220, 180); fill(g, oval(225, 225, 45, 62, -0.6), '#ffd0b0', '#c4361a', 225, 225, 70, 8); });
    fill(g, curve([[512, 140], [780, 140], [900, 330], [880, 500], [1000, 620], [860, 660], [900, 760], [760, 780], [700, 940], [512, 950], [324, 940], [264, 780], [124, 760], [164, 660], [24, 620], [144, 500], [124, 330], [244, 140], [512, 140]]), '#fff3a8', '#ff8a08', 512, 480, 520, 18);
    both(g, 1024, () => {
      for (const [a, b, c, d] of [[130, 480, 320, 520], [120, 600, 300, 610], [200, 700, 330, 680], [200, 300, 300, 340], [320, 170, 390, 280]]) fill(g, curve([[a, b - 24], [(a + c) / 2, b - 30], [c, d - 8], [c, d], [c, d + 8], [(a + c) / 2, b + 40], [a, b + 24]]), '#2a0e00', '#140600', a, b, 200, 0);
      eye(g, 345, 430, 70, '#3a9a20', '#ffffff');
    });
    for (const [y, w] of [[190, 110], [240, 80], [290, 55]]) fill(g, oval(512, y, w, 15), '#140600', '#140600', 512, y, w, 0);
    fill(g, oval(512, 700, 210, 170), '#ffffff', '#f6dfa8', 512, 680, 230, 14);
    fill(g, poly([[430, 560], [594, 560], [512, 650]]), '#ff9a80', '#b81c10', 512, 580, 90);
    fill(g, curve([[370, 740], [450, 700], [574, 700], [654, 740], [620, 900], [404, 900], [370, 740]]), '#ff6a40', '#8a0400', 512, 800, 190, 14);
    for (const x of [420, 604]) fill(g, poly([[x - 28, 730], [x + 28, 730], [x, 840]]), '#fff', '#eee0bb', x, 750, 80, 7);
    both(g, 1024, () => { for (let i = 0; i < 4; i++) stroke(g, curve([[380, 660 + i * 28], [260, 640 + i * 34], [150, 660 + i * 46], [60, 700 + i * 54]]), '#fffdf0', 7); });
  },
  raijin(g, s) {
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 1.1 + i / 8 * Math.PI * 1.2, x = 512 + Math.cos(a) * 420, y = 510 + Math.sin(a) * 420; fill(g, oval(x, y, 88, 88), '#fff6c0', '#d8341a', x, y, 110, 12); for (let k = 0; k < 3; k++) stroke(g, curve([[x, y], [x + 46 * Math.cos(k * 2.09), y], [x + 30, y + 46 * Math.sin(k * 2.09 + 1)], [x + 58 * Math.cos(k * 2.09 + 1.2), y + 58 * Math.sin(k * 2.09 + 1.2)]]), '#140600', 14); }
    fill(g, curve([[512, 200], [760, 200], [840, 400], [800, 560], [860, 700], [700, 900], [512, 940], [324, 900], [164, 700], [224, 560], [184, 400], [264, 200], [512, 200]]), '#f4eaff', '#5a46c8', 512, 510, 440, 18);
    fill(g, poly([[470, 230], [520, 40], [566, 232]]), '#ffffff', '#f0c830', 520, 190, 190);
    both(g, 1024, () => { eye(g, 360, 450, 66, '#d01808', '#ffd21c'); fill(g, curve([[210, 620], [120, 700], [180, 860], [300, 800], [280, 740], [260, 690], [250, 650]]), '#fff', '#e8e0ff', 230, 720, 130, 10); });
    fill(g, curve([[512, 470], [580, 560], [620, 620], [512, 640], [404, 620], [444, 560], [512, 470]]), '#ffd8c0', '#c0506a', 512, 600, 130);
    fill(g, curve([[330, 710], [420, 690], [604, 690], [694, 710], [660, 860], [364, 860], [330, 710]]), '#ff7a40', '#8a0614', 512, 770, 220, 16);
    for (let i = 0; i < 6; i++) { const x = 380 + i * 53; fill(g, poly([[x - 22, 705], [x + 22, 705], [x, 750]]), '#fff', '#eee0bb', x, 710, 60, 6); }
  },
  // 荒波。爪を立てて巻く波と、白い泡
  wave(g) {
    fill(g, curve([[40, 960], [20, 560], [160, 160], [520, 80], [840, 40], [1010, 260], [960, 460], [920, 300], [760, 260], [660, 340], [540, 440], [600, 660], [760, 700], [860, 720], [940, 660], [990, 600], [1000, 800], [920, 960], [40, 960]]), '#8fd8ff', '#1442a8', 420, 560, 640, 20);
    for (let i = 0; i < 6; i++) stroke(g, curve([[90 + i * 60, 940], [80 + i * 62, 500 - i * 10], [300 + i * 40, 180 + i * 40], [700 - i * 14, 150 + i * 52]]), i % 2 ? '#f4fbff' : '#0c2468', 16);
    for (const [x, y, r, a] of [[900, 180, 80, 0.6], [975, 320, 66, 1.4], [955, 460, 56, 1.9], [760, 90, 84, -0.1], [590, 80, 70, -0.6], [810, 270, 50, 2.3], [700, 320, 46, 2.6]]) {
      g.save(); g.translate(x, y); g.rotate(a);
      fill(g, curve([[-r, 20], [-r * 0.4, -r * 0.9], [r * 0.8, -r * 0.5], [r * 0.7, r * 0.7], [r * 0.3, 0], [-r * 0.2, -r * 0.1], [-r, 20]]), '#ffffff', '#d8ecff', 0, 0, r * 1.4, 9);
      g.restore();
    }
    for (let i = 0; i < 60; i++) { const R = rng(i + 3), x = 560 + R() * 440, y = 80 + R() * 520; fill(g, oval(x, y, 8 + R() * 10, 8 + R() * 10), '#ffffff', '#e8f4ff', x, y, 20, 4); }
    fill(g, oval(260, 640, 96, 96), '#fff6b0', '#e8481c', 260, 640, 120, 14);
  },
  koi(g, s) {
    fill(g, curve([[40, 520], [200, 250], [560, 260], [760, 450], [860, 400], [960, 240], [1000, 200], [930, 440], [920, 560], [1000, 800], [950, 780], [860, 640], [760, 580], [580, 780], [220, 790], [40, 520]]), '#fff2d0', '#ee3c14', 420, 520, 600, 20);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const x = 340 + i * 74 + (r % 2) * 37, y = 380 + r * 68; if (x < 760 - Math.abs(r - 2) * 50) stroke(g, (q) => q.arc(x, y, 42, -0.3, Math.PI * 0.75), '#fff8e8', 12); }
    fill(g, curve([[330, 300], [420, 120], [640, 130], [700, 340]]), '#ffe080', '#d01c10', 500, 260, 220);
    stroke(g, curve([[300, 340], [360, 440], [360, 580], [290, 700]]), '#120a06', 18);
    eye(g, 190, 450, 52, '#e8920a', '#120a06'); stroke(g, curve([[50, 540], [110, 580], [170, 580], [210, 560]]), '#120a06', 18);
  },
};
const faceTex = (name) => memo('face-' + name, () => canvas(1024, 1024, (g, s) => { const R = rng(name.length * 77); FACE[name](g, s, R); ribs(g, s, R); }));
// ふくらんだ紙の面。カメラの方を向けて立てる
function face(name, size, depth = size * 0.2) {
  const o = new THREE.Group(), geo = new THREE.PlaneGeometry(size, size, 28, 28), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / size * 2, y = p.getY(i) / size * 2, d = 1 - (x * x + y * y) * 0.6, bump = Math.exp(-((x * x) + (y + 0.12) ** 2) * 14) * 0.55;
    p.setZ(i, depth * (Math.max(0, d) + bump));
  }
  geo.computeVertexNormals();
  o.add(new THREE.Mesh(geo, paper(faceTex(name), { alphaTest: 0.4, lo: 0.2, hi: 0.78 })));
  const back = new THREE.Mesh(geo, solid('#1a0d08', { alphaMap: null, side: THREE.DoubleSide }).clone()); back.material.map = faceTex(name); back.material.color.set('#3a2a22'); back.material.alphaTest = 0.4; back.position.z = -0.12; o.add(back);
  o.rotation.order = 'YXZ'; o.rotation.set(-0.3, Math.PI / 4, 0);
  return o;
}
// 台車に載った灯籠。面と、金の角、うねる胴
function float(name, size, R) {
  const o = new THREE.Group(), f = face(name, size); f.position.y = size * 0.62; o.add(f);
  const wood = solid('#4a2a14'), gold = paper(wash('#ffcc33', '#a86a00'), { lo: 0.15, hi: 0.6 }), deck = size * 0.82;
  const back = new THREE.Group(); back.rotation.y = Math.PI / 4; back.position.set(-0.6, 0, -0.6); o.add(back);
  const timber = [new THREE.BoxGeometry(deck * 1.2, 0.34, deck * 0.7).translate(0, 0.1, 0)];
  for (const sx of [-1, 1]) for (const z of [-1, 1]) timber.push(new THREE.TorusGeometry(size * 0.09, size * 0.022, 8, 24).translate(sx * deck * 0.45, -0.18, z * deck * 0.36));
  back.add(merged(timber, wood), mesh(new THREE.BoxGeometry(deck * 1.24, 0.1, deck * 0.74), solid('#c8902a', { metalness: 0.8, roughness: 0.35 }), 0, 0.3, 0));
  // 提灯の列
  back.add(lanterns([-3, -2, -1, 0, 1, 2, 3].map((i) => [i * deck * 0.18, -0.02, deck * 0.4, 0.16, i % 2 ? '#ff4a24' : '#ffd060'])));
  if (name === 'dragon') {
    const horns = [], eyes = [];
    for (const s of [-1, 1]) {
      horns.push(tube([[s * size * 0.2, size * 0.24, 0.6], [s * size * 0.34, size * 0.46, 0.5], [s * size * 0.52, size * 0.52, 0.2], [s * size * 0.6, size * 0.66, 0]], size * 0.012, gold).geometry);
      horns.push(tube([[s * size * 0.36, size * 0.45, 0.4], [s * size * 0.34, size * 0.6, 0.3]], size * 0.012, gold).geometry);
      horns.push(tube([[s * size * 0.12, -size * 0.08, size * 0.3], [s * size * 0.36, -size * 0.12, size * 0.4], [s * size * 0.55, size * 0.06, size * 0.3], [s * size * 0.62, -size * 0.04, size * 0.15]], size * 0.012, gold, 32).geometry);
      eyes.push(new THREE.SphereGeometry(size * 0.026, 16, 12).translate(s * size * 0.17, size * 0.075, size * 0.3));
    }
    f.add(merged(horns, gold), merged(eyes, solid('#111', { roughness: 0.1 })));
    // 胴は紙の輪がつながってうねる
    const skin = paper(memo('scale', () => canvas(256, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#0d5a48'); q.addColorStop(0.5, '#9affd8'); q.addColorStop(1, '#0d5a48'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 7; r++) for (let i = 0; i < 7; i++) stroke(g, (p) => p.arc(i * 42 + (r % 2) * 21, r * 40, 22, 0, Math.PI), '#fff6c8', 5); g.fillStyle = '#120a06'; g.fillRect(0, 0, 14, 256); })), { lo: 0.15, hi: 0.6 });
    const path = [[-size * 0.3, size * 0.34, -1], [-size * 0.62, size * 0.54, -1.8], [-size * 0.45, size * 0.7, -2.6], [size * 0.1, size * 0.72, -3], [size * 0.5, size * 0.54, -3], [size * 0.6, size * 0.3, -2.4], [size * 0.68, size * 0.24, -2.4]];
    o.add(tube(path, size * 0.085, skin, 90, 14));
    const c = new THREE.CatmullRomCurve3(path.map((p) => V3(...p)));
    o.add(merged(Array.from({ length: 19 }, (_, i) => { const q = c.getPoint((i + 1) / 20), n = q.clone().sub(V3(0, size * 0.6, -2)).normalize(); q.addScaledVector(n, size * 0.14); return new THREE.ConeGeometry(size * 0.04, size * 0.11, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n)).translate(q.x, q.y, q.z); }), gold));
  }
  return o;
}
function wash(a, b) {
  return memo('wash' + a + b, () => canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 90); q.addColorStop(0, '#fff6d0'); q.addColorStop(0.35, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
}
const choMap = (color) => memo('cho' + color, () => canvas(128, 128, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, shadeHex(color, -0.5)); q.addColorStop(0.5, '#fff2c0'); q.addColorStop(0.62, color); q.addColorStop(1, shadeHex(color, -0.5)); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(40,10,0,.3)'; for (let i = 14; i < 120; i += 13) g.fillRect(0, i, 128, 2);
  g.fillStyle = '#160c06'; g.fillRect(0, 0, 128, 15); g.fillRect(0, 113, 128, 15);
}));
const choMat = (color) => memo('choM' + color, () => paper(choMap(color), { lo: 0.18, hi: 0.95 }));
const ball1 = () => memo('choG', () => new THREE.SphereGeometry(1, 14, 10));
function chochin(x, y, z, r, color) {
  const b = new THREE.Mesh(ball1(), choMat(color)); b.scale.set(r, r * 1.25, r); b.position.set(x, y, z); return b;
}
// list: [x, y, z, r, color]
function lanterns(list) {
  const o = new THREE.Group();
  for (const c of new Set(list.map((q) => q[4]))) o.add(new THREE.Mesh(mergeGeometries(list.filter((q) => q[4] === c).map((q) => ball1().clone().scale(q[3], q[3] * 1.25, q[3]).translate(q[0], q[1], q[2]))), choMat(c)));
  return o;
}
const merged = (list, m) => mesh(mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g)), m);

// ---- はねる人。姿は4つ ----
function dancer(pose) {
  return memo('dancer' + pose, () => {
    const parts = [], put = (g, color, x, y, z, rx = 0, ry = 0, rz = 0) => {
      g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); const c = lin(color), n = g.attributes.position.count;
      g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); parts.push(g.index ? g.toNonIndexed() : g);
    };
    const robe = ['#f4f0e8', '#2f56a8', '#f4f0e8', '#d8402c'][pose], sash = ['#e0301c', '#ffd23a', '#1d8a6a', '#f4f0e8'][pose];
    put(new THREE.CylinderGeometry(0.1, 0.22, 0.42, 10), robe, 0, 0.45, 0);
    put(new THREE.CylinderGeometry(0.135, 0.16, 0.09, 10), sash, 0, 0.44, 0);
    put(new THREE.SphereGeometry(0.11, 10, 8), '#e8b88c', 0, 0.76, 0);
    put(new THREE.ConeGeometry(0.21, 0.13, 12), '#d8a44a', 0, 0.9, 0);
    for (let i = 0; i < 6; i++) put(new THREE.SphereGeometry(0.045, 6, 5), i % 2 ? '#ff5a8a' : '#ff3a1c', Math.cos(i) * 0.13, 0.93, Math.sin(i) * 0.13);
    const limb = (a, b, color, r = 0.045) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r * 1.2, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(0.5); put(g, color, m.x, m.y, m.z); };
    const P = [
      { a: [[-0.36, 0.95, 0], [0.36, 0.95, 0]], l: [[-0.14, 0.02, 0], [0.3, 0.3, 0.05]] },
      { a: [[-0.4, 0.55, 0.1], [0.28, 1.05, 0]], l: [[-0.3, 0.26, -0.05], [0.12, 0.02, 0]] },
      { a: [[-0.2, 1.08, 0.1], [0.42, 0.62, 0.1]], l: [[-0.2, 0.02, 0.1], [0.14, 0.02, -0.1]] },
      { a: [[-0.42, 0.72, -0.1], [0.42, 0.45, 0.1]], l: [[-0.1, 0.02, 0], [0.24, 0.2, -0.2]] },
    ][pose];
    P.a.forEach((h, i) => { limb([(i ? 1 : -1) * 0.09, 0.62, 0], h, robe, 0.05); put(new THREE.SphereGeometry(0.05, 8, 6), '#ffd23a', ...h); });
    P.l.forEach((h, i) => { limb([(i ? 1 : -1) * 0.07, 0.28, 0], h, '#2a2440', 0.05); put(new THREE.SphereGeometry(0.055, 8, 6), '#f4f0e8', ...h); });
    return mergeGeometries(parts);
  });
}
const dancerMat = () => memo('dancerM', () => phys({ vertexColors: true, roughness: 0.65, emissive: '#3a1c10', emissiveIntensity: 0.6 }));

// ---- 床 ----
const boards = (k, base, line, plank, wire) => memo('floor-' + k, () => canvas(512, 512, (g) => {
  const R = rng(k.length * 31);
  for (let y = 0; y < 512; y += plank) { const c = new THREE.Color(base); c.offsetHSL(0, 0, (R() - 0.5) * 0.09); g.fillStyle = '#' + c.getHexString(); g.fillRect(0, y, 512, plank); g.fillStyle = line; g.fillRect(0, y, 512, 4); g.fillRect(R() * 500, y, 4, plank);
    for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(60,30,10,.18)'; g.lineWidth = 1.5; g.beginPath(); const x = R() * 512, q = y + R() * plank; g.moveTo(x, q); g.quadraticCurveTo(x + 40, q + R() * 6 - 3, x + 90, q); g.stroke(); } }
  if (wire) { g.strokeStyle = wire; g.lineWidth = 5; for (let i = -512; i < 1024; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 512, 512); g.moveTo(i + 512, 0); g.lineTo(i, 512); g.stroke(); } }
}));
const stones = () => memo('floor-stone', () => canvas(512, 512, (g) => {
  const R = rng(9); g.fillStyle = '#242436'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const v = 96 + R() * 50; g.fillStyle = `rgb(${v - 4},${v - 6},${v + 18})`; const x = i * 128 + (r % 2) * 64 + 4, y = r * 64 + 4; g.beginPath(); g.roundRect(x, y, 118, 56, 16); g.fill(); g.strokeStyle = 'rgba(255,220,170,.25)'; g.lineWidth = 3; g.stroke(); }
}));
const waveTex = () => memo('floor-wave', () => canvas(512, 512, (g) => {
  g.fillStyle = '#123a86'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 9; r++) for (let i = -1; i < 5; i++) { const x = i * 128 + (r % 2) * 64, y = r * 64; for (const [q, c] of [[64, '#f4f8ff'], [56, '#1a58b8'], [42, '#8fd0ff'], [34, '#1a58b8'], [20, '#f4f8ff'], [12, '#0e2a68']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y + 64, q, Math.PI, 0); g.fill(); } }
}));
function floorMat(name) {
  const lamp = (map, k) => { const m = phys({ map, vertexColors: true, roughness: 0.7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.05 }); glow.push([m, 0.03, k]); return m; };
  if (name === 'table') return lamp(boards('shed', '#c89a62', '#5a3a1c', 64), 0.14);
  if (name === 'parlor' || name === 'stone') return lamp(stones(), 0.16);
  if (name === 'station') return lamp(boards('deck', '#b4442a', '#2a0c04', 86), 0.2);
  if (name === 'wave') return lamp(waveTex(), 0.45);
  if (name === 'plank') return lamp(boards('ship', '#8a6440', '#1c0e04', 52), 0.16);
  return lamp(boards('frame', '#d8ae70', '#6a4420', 42, 'rgba(70,72,82,.85)'), 0.14);
}

// ---- 色がにじむ大紙 ----
function washi() {
  const W = 512, H = 768;
  const art = (colored) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rng(5);
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { g.strokeStyle = `rgba(150,120,70,${R() * 0.16})`; g.beginPath(); const x = R() * W, y = R() * H, a = R() * TAU; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); g.stroke(); }
    const petals = ['#e0281c', '#1f5fc4', '#f0a81c', '#1d9a70'];
    // 大輪の花と波。色の版では染料で塗る
    for (const [x, y, r, k] of [[150, 130, 110, 0], [390, 300, 130, 1], [130, 430, 100, 2], [330, 600, 140, 0], [430, 90, 70, 3], [90, 680, 90, 1]]) {
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.46, r * 0.27, a, 0, TAU);
        if (colored) { const q = g.createRadialGradient(x, y, 4, x, y, r); q.addColorStop(0, '#fff0b0'); q.addColorStop(0.6, petals[(k + (i & 1)) % 4]); q.addColorStop(1, shadeHex(petals[(k + (i & 1)) % 4], -0.4)); g.fillStyle = q; g.fill(); }
        g.strokeStyle = '#17100c'; g.lineWidth = 6; g.stroke(); }
      g.beginPath(); g.arc(x, y, r * 0.22, 0, TAU); g.fillStyle = colored ? '#f6c41c' : '#efe6d2'; g.fill(); g.stroke();
      g.strokeStyle = colored ? '#fffdf2' : 'rgba(255,255,255,.95)'; g.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3); g.lineTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); g.stroke(); }
    }
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, 60 + i * 88); g.bezierCurveTo(160, i * 88, 340, 140 + i * 88, W, 40 + i * 88); g.strokeStyle = colored ? petals[1] : '#17100c'; g.lineWidth = colored ? 10 : 3; g.stroke(); }
    return c; };
  const dyed = art(true), live = art(false), tx = new THREE.CanvasTexture(live); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  return { dyed, plain: art(false), live, tx, g: live.getContext('2d'), W, H, last: null };
}

// ---- 空 ----
const SKY = [
  { top: '#2f6fc0', mid: '#a4d0f0', low: '#f2e6c4', hill: '#56708a', star: 0, sun: '#fff1d4', p: 3.0, haze: '#b8cede' },
  { top: '#2c2a6a', mid: '#e0607a', low: '#ffb45a', hill: '#3a2450', star: 0.15, sun: '#ff9a58', p: 2.4, haze: '#a0607a' },
  { top: '#040820', mid: '#0e1c4a', low: '#2a3a78', hill: '#080c20', star: 1, sun: '#8ea8ff', p: 1.15, haze: '#1a2450' },
  { top: '#020414', mid: '#08143a', low: '#1c2a60', hill: '#05081a', star: 1, sun: '#8ea8ff', p: 1.0, haze: '#101a3e' },
];
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
function paintSky(g, W, H, t) {
  const i = Math.min(2, Math.floor(t)), k = clamp(t - i), a = SKY[i], b = SKY[i + 1];
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, mix(a.top, b.top, k)); q.addColorStop(0.55, mix(a.mid, b.mid, k)); q.addColorStop(1, mix(a.low, b.low, k)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const R = rng(11), stars = a.star + (b.star - a.star) * k;
  for (let n = 0; n < 260; n++) { const x = R() * W, y = R() * H * 0.75, r = R(); g.fillStyle = `rgba(255,248,230,${stars * (0.2 + r * 0.7)})`; g.fillRect(x, y, r * 2.4, r * 2.4); }
  const cloud = 1 - clamp(t - 0.6);
  for (let n = 0; n < 26; n++) { const x = R() * W, y = H * (0.08 + R() * 0.5), r = 30 + R() * 80; const c = g.createRadialGradient(x, y, 0, x, y, r); const col = t < 0.6 ? '255,255,255' : '255,150,120'; c.addColorStop(0, `rgba(${col},${0.34 * Math.max(cloud, t < 1.5 ? 0.6 : 0.1)})`); c.addColorStop(1, `rgba(${col},0)`); g.fillStyle = c; g.save(); g.translate(x, y); g.scale(1, 0.4); g.translate(-x, -y); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  // 遠い山
  for (const [base, amp, mixK] of [[0.72, 0.1, 0.45], [0.82, 0.07, 0]]) {
    g.fillStyle = mix(mix(a.hill, b.hill, k), mix(a.low, b.low, k), mixK); g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, H * (base - amp * (0.6 + 0.4 * Math.sin(x * 0.011 + base * 9)) * (0.5 + 0.5 * Math.sin(x * 0.004 + 1))));
    g.lineTo(W, H); g.fill();
  }
}

const SEA = 1.7;
export default {
  ground: -3,
  dust: [0.12, 0.035, '#ffd9a0'],
  floor: { main: ['#ffffff', '#efe6da'], table: ['#ffffff', '#eadfd0'], parlor: ['#ffffff', '#e6e2ee'], station: ['#ffffff', '#f0dcd4'], court: ['#ffffff', '#ffffff'] },
  rail: { color: '#2c160a', roughness: 0.45, clearcoat: 0.6 },
  trim: { color: '#e0a030', metalness: 0.9, roughness: 0.3, emissive: '#6a3a00', emissiveIntensity: 0.7 },
  skirt: 0.5,
  mat: (name) => memo('m-' + name, () => floorMat(name)),
  side: () => memo('side', () => phys({ color: '#3c2212', roughness: 0.75, side: THREE.DoubleSide })),
  sheet(s, kit) {
    const under = this.side();
    if (s.skin === 'washi') {
      const w = washi(); curtain = w;
      const m = phys({ map: w.tx, roughness: 0.9, emissive: '#ffffff', emissiveMap: w.tx, emissiveIntensity: 0.16 });
      const o = sheetMesh(s, m, under, kit.anim, 0.08), uv = o.children[0].geometry.attributes.uv;
      for (let j = 0, n = 0; j <= s.nv; j++) for (let i = 0; i <= s.nu; i++, n++) uv.setXY(n, 1 - j / s.nv, 1 - i / s.nu);
      return o;
    }
    return sheetMesh(s, this.mat(s.skin === 'frame' ? 'main' : s.skin), under, kit.anim, 0.16);
  },
  check(c, i, kit) {
    const o = new THREE.Group(), lamps = [];
    for (const [x, z] of [[c.x + 0.15, c.z + 0.15], [c.x + 0.15, c.z + c.d - 0.15]]) {
      o.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 8), solid('#2c160a'), x, c.h + 0.42, z));
      const l = chochin(x, c.h + 1.05, z, 0.17, '#ff5a2a'); o.add(l); lamps.push(l);
    }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; for (const l of lamps) { const r = 0.17 * (on ? 1.25 + 0.05 * Math.sin(t * 5) : 0.85); l.scale.set(r, r * 1.25, r); } });
    return o;
  },
  goal(G, kit) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const ring = mesh(new THREE.TorusGeometry(1.05, 0.08, 10, 60), paper(wash('#ffd060', '#c85a10'), { lo: 0.4, hi: 1.1 }), cx, G.h + 0.06, cz); ring.rotation.x = Math.PI / 2; o.add(ring);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, l = chochin(cx + Math.cos(a) * 1.5, G.h + 1.4, cz + Math.sin(a) * 1.5, 0.18, i % 2 ? '#ff4a24' : '#ffd060'); o.add(l); kit.anim.push((t) => { l.position.y = G.h + 1.4 + 0.18 * Math.sin(t * 2 + i); }); }
    return o;
  },
  mover(m, kit) {
    const o = new THREE.Group(), wood = solid('#5a3218'), dark = solid('#1c0e08'), brass = solid('#d8a030', { metalness: 0.9, roughness: 0.3 });
    const follow = () => kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
    if (m.skin === 'brush') {
      o.add(mesh(new THREE.BoxGeometry(0.62, 0.2, 0.34), wood, 0, 0.36, 0), mesh(new THREE.BoxGeometry(0.58, 0.24, 0.3), solid('#f2ead2'), 0, 0.14, 0), mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8), wood, 0, 0.72, 0));
      follow(); return o;
    }
    if (m.skin === 'haneto') {
      const d = mesh(dancer(once.poses = ((once.poses || 0) + 1) % 4), dancerMat()); d.scale.setScalar(1.05); o.add(d); follow();
      kit.anim.push((t) => { d.position.y = Math.abs(Math.sin(t * 7)) * 0.14; d.rotation.y = Math.PI / 4 + Math.sin(t * 3.5) * 0.7; });
      return o;
    }
    if (m.skin === 'pot') {
      const c = (m.x ?? m.px) > 11 ? '#1f5fc4' : '#e0281c';
      o.add(mesh(new THREE.CylinderGeometry(m.r, m.r * 0.8, m.tall, 18), solid('#6a4a3a', { roughness: 0.35, clearcoat: 0.8 }), 0, m.tall / 2, 0), mesh(new THREE.CylinderGeometry(m.r * 0.86, m.r * 0.86, 0.05, 18), solid(c, { roughness: 0.1, emissive: c, emissiveIntensity: 0.35 }), 0, m.tall, 0));
      o.position.set(m.x, m.y, m.z); return o;
    }
    if (m.skin === 'drum') {
      o.add(mesh(new THREE.CylinderGeometry(m.r * 0.85, m.r * 0.85, m.tall, 24), solid('#a82414', { clearcoat: 1, roughness: 0.3 }), 0, m.tall / 2, 0), mesh(new THREE.CylinderGeometry(m.r, m.r, 0.1, 24), solid('#f2e4c4'), 0, m.tall, 0), mesh(new THREE.TorusGeometry(m.r, 0.04, 8, 32), brass, 0, m.tall - 0.05, 0));
      o.children[2].rotation.x = Math.PI / 2; o.position.set(m.x, m.y, m.z);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.scale.set(1 + k, 1 - k, 1 + k); }); return o;
    }
    if (m.type === 'striker') {
      // 大太鼓の皮の上に乗って打つ
      const skin = mesh(new THREE.CylinderGeometry(m.r + 0.15, m.r + 0.15, 0.06, 40), paper(memo('hide', () => canvas(256, 256, (g) => { g.fillStyle = '#f0dcae'; g.fillRect(0, 0, 256, 256); for (const [r, c] of [[118, '#1c0e08'], [104, '#f0dcae'], [56, '#b81c10'], [40, '#f0dcae']]) { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, TAU); g.fill(); } for (let i = 0; i < 3; i++) { g.fillStyle = '#1c0e08'; g.beginPath(); g.arc(128 + Math.cos(i * 2.1) * 14, 128 + Math.sin(i * 2.1) * 14, 14, 0, TAU); g.fill(); } })), { lo: 0.1, hi: 0.4 }), 0, 0.02, 0);
      const body = mesh(new THREE.CylinderGeometry(m.r + 0.28, m.r + 0.28, 0.7, 40), solid('#8a1c10', { clearcoat: 1, roughness: 0.3 }), 0, -0.36, 0);
      o.add(skin, body);
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; o.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), brass, Math.cos(a) * (m.r + 0.3), -0.1, Math.sin(a) * (m.r + 0.3))); }
      const stick = new THREE.Group(); stick.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.7, 10), wood, 0, 0.85, 0), mesh(new THREE.SphereGeometry(0.22, 14, 10), solid('#f2e4c4'), 0, 1.7, 0));
      stick.position.set(-1.35, -0.1, 0); o.add(stick);
      o.position.set(m.x, m.y, m.z);
      kit.anim.push((t, w) => { const a = w.t - m.hit, hit = m.hit > 0 && a < 1; stick.rotation.z = hit ? -1.45 * Math.sin(Math.min(1, a * 3.2) * Math.PI) : 0.35 + Math.sin(t * 3) * 0.07; skin.position.y = hit ? -0.12 * Math.sin(a * 30) * Math.exp(-a * 5) : 0.02; });
      return o;
    }
    if (m.type === 'seesaw') {
      // 扇の橋。要は乗り口の側
      const map = memo('fan', () => canvas(512, 256, (g) => { g.fillStyle = '#c81c10'; g.fillRect(0, 0, 512, 256); const q = g.createLinearGradient(0, 0, 512, 0); q.addColorStop(0, '#fff2b0'); q.addColorStop(1, '#e8962a'); g.fillStyle = q; g.fillRect(0, 24, 512, 208);
        for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(50,20,0,.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, i * 32); g.stroke(); } g.fillStyle = '#c81c10'; g.beginPath(); g.arc(300, 128, 62, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); }));
      o.add(mesh(new THREE.BoxGeometry(m.len * 2, 0.14, m.hw * 2), paper(map, { lo: 0.15, hi: 0.5 }), 0, -0.07, 0));
      for (const s of [-1, 1]) o.add(mesh(new THREE.BoxGeometry(m.len * 2, 0.12, 0.08), dark, 0, -0.02 - 0.05, s * m.hw));
      o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; }); return o;
    }
    if (m.type === 'disc') {
      const map = memo('toraD', () => canvas(512, 512, (g) => { g.fillStyle = '#f59a10'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillStyle = '#1a0a02'; g.beginPath(); g.moveTo(256 + Math.cos(a - 0.1) * 256, 256 + Math.sin(a - 0.1) * 256); g.lineTo(256 + Math.cos(a + 0.35) * 80, 256 + Math.sin(a + 0.35) * 80); g.lineTo(256 + Math.cos(a + 0.12) * 256, 256 + Math.sin(a + 0.12) * 256); g.fill(); } g.strokeStyle = '#fff0b0'; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 238, 0, TAU); g.stroke(); }));
      o.add(mesh(new THREE.CylinderGeometry(m.r, m.r, 0.24, 48), paper(map, { lo: 0.1, hi: 0.4 }), 0, -0.125, 0), mesh(new THREE.CylinderGeometry(m.r * 0.85, m.r * 0.6, 0.6, 32), dark, 0, -0.55, 0));
      o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
    }
    if (m.type === 'tray') {
      const ship = m.skin === 'fune', h = m.hw;
      o.add(mesh(new THREE.BoxGeometry(h * 2, 0.14, h * 2), floorMat(ship ? 'plank' : 'station'), 0, -0.07, 0));
      o.children[0].geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(o.children[0].geometry.attributes.position.count * 3).fill(1), 3));
      const sides = {};
      for (const [k, x, z, w, d] of [['n', 0, -h, h * 2, 0.08], ['s', 0, h, h * 2, 0.08], ['w', -h, 0, 0.08, h * 2], ['e', h, 0, 0.08, h * 2]]) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(w, 0.08, d), solid('#c01c10', { clearcoat: 1 }), x, 0.46, z)); for (let i = -1; i <= 1; i++) g.add(mesh(new THREE.BoxGeometry(0.07, 0.46, 0.07), dark, x + (w > d ? i * h * 0.95 : 0), 0.23, z + (d > w ? i * h * 0.95 : 0))); sides[k] = g; o.add(g); }
      if (ship) {
        const hull = new THREE.Shape(); hull.moveTo(-3.3, 0); hull.quadraticCurveTo(-2.6, -1.1, -1, -1.2); hull.lineTo(1.8, -1.2); hull.quadraticCurveTo(3, -1, 3.8, 0.25); hull.lineTo(2.6, -0.15); hull.lineTo(-2.4, -0.15);
        const g = new THREE.ExtrudeGeometry(hull, { depth: 2.4, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 }); g.translate(0, 0, -1.2);
        o.add(mesh(g, solid('#3a1c0c', { clearcoat: 0.8, roughness: 0.4 })));
        const ride = float('raijin', 2.6, kit.r); ride.position.set(-2.4, 0, -0.8); o.add(ride);
        o.add(lanterns(Array.from({ length: 9 }, (_, i) => [-2.8 + i * 0.7, -0.5, 1.45, 0.17, i % 2 ? '#ff4a24' : '#ffd060'])));
      } else {
        for (const x of [-0.6, 0.6]) for (const z of [-1.08, 1.08]) { const w = new THREE.Group(); w.add(mesh(new THREE.TorusGeometry(0.46, 0.09, 8, 28), wood)); for (let i = 0; i < 4; i++) { const s = mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), wood); s.rotation.z = i * Math.PI / 4; w.add(s); } w.position.set(x, -0.5, z); o.add(w); kit.anim.push(() => { w.rotation.z = -m.px / 0.46; }); }
      }
      follow(); kit.anim.push(() => { for (const k of 'nswe') sides[k].visible = m.open !== k; }); return o;
    }
    return null;
  },
  build(kit) {
    const { base, anim, ground } = kit, R = rng(71), put = (o, x, y, z, s) => { o.position.set(x, y, z); if (s) o.scale.setScalar(s); base.add(o); return o; };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V3(0, 0, 0), S = V3(1, 1, 1), UP = V3(0, 1, 0);
    const many = (geo, mat, list, shadow = false) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { im.setMatrixAt(i, M.compose(P.set(q[0], q[1], q[2]), Q.setFromAxisAngle(UP, q[3] || 0), S.set(q[4] || 1, q[5] || q[4] || 1, q[6] || q[4] || 1))); if (q[7]) im.setColorAt(i, lin(q[7])); }); im.castShadow = im.receiveShadow = shadow; base.add(im); return im; };

    // 地面。夜の通りは、提灯の明かりの輪が落ちる
    const soil = canvas(1024, 1024, (g) => {
      g.fillStyle = '#4c4658'; g.fillRect(0, 0, 1024, 1024);
      for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { const v = 60 + R() * 36; g.fillStyle = `rgb(${v + 8},${v},${v + 24})`; g.beginPath(); g.roundRect(i * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 58, 10); g.fill(); }
      for (let i = 0; i < 3000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(20,14,30,.3)' : 'rgba(190,160,130,.2)'; g.beginPath(); g.arc(R() * 1024, R() * 1024, 1 + R() * 5, 0, TAU); g.fill(); }
    });
    const spot = canvas(1024, 1024, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
      for (const [x, y, r, c] of [[150, 190, 130, '255,120,40'], [620, 90, 90, '255,200,80'], [820, 520, 150, '255,70,40'], [340, 640, 110, '255,180,70'], [640, 840, 90, '90,170,255'], [90, 880, 80, '255,110,60']]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},.75)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    });
    soil.repeat.set(9, 9); spot.repeat.set(9, 9);
    const street = phys({ map: soil, roughness: 0.75, color: '#e8cca0', emissive: '#ffffff', emissiveMap: spot, emissiveIntensity: 0 });
    glow.push([street, 0, 0.5]); streetMat = street;
    const g0 = mesh(new THREE.PlaneGeometry(200, 200), street, -34, ground, 34); g0.rotation.x = -Math.PI / 2; g0.castShadow = false; base.add(g0);

    // 作業小屋の床を支える丸太の足場
    const posts = [];
    const stand = (x, z, h) => posts.push([x, (h - 0.4 + ground) / 2, z, 0, 1, h - 0.4 - ground, 1]);
    for (const c of kit.lv.cells.values()) if (c.x % 2 === 0 && c.z % 2 === 0 && c.x < 14 && c.z < 23) stand(c.x + 0.5, c.z + 0.5, c.h[0]);
    many(new THREE.CylinderGeometry(0.11, 0.14, 1, 7), solid('#3a2214'), posts);

    // 町は港へ下る段々の大通り。道のすぐ下が石畳で、石垣が地面まで続く
    const path = [];
    for (const c of kit.lv.cells.values()) if (!(c.x < 14 && c.z < 23)) path.push([c.x + 0.5, c.z + 0.5, c.h[0]]);
    for (const q of kit.lv.sheets) if (!q.soft) for (const p of q.pts) if (p[0] >= 14) path.push([p[0], p[2], p[1]]);
    for (let x = 14; x <= 20; x++) path.push([x, 20.5, 8.55]);
    for (let z = 31; z <= 36; z++) path.push([28.5, z, 6.2]);
    path.push([47.5, 40, 5], [55.1, 40, 4.9], [53.5, 40, 4.9], [56.5, 40, 4.9]);
    const X0 = 14, X1 = 65, Z0 = 8, Z1 = 56, W = X1 - X0, top = [];
    for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) {
      const cx = x + 0.5, cz = z + 0.5; let near = 99, h = 99;
      for (const [px, pz, ph] of path) {
        const dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz), k = (dx + dz) / 2;
        near = Math.min(near, d * (k > 0 ? 1.4 : 1));
        if (d < 7) h = Math.min(h, ph - 1.15 + Math.max(0, d - 3) * 0.5);
        if (k > 0 && Math.abs(dx - dz) < 6) h = Math.min(h, ph - 1.15 - clamp((k - 2) * 1.4, 0, 2.4));
      }
      if (h === 99) { let best = 99; for (const [px, pz, ph] of path) { const d = Math.hypot(cx - px, cz - pz); if (d < best) { best = d; h = ph - 1.15; } } }
      top.push(near > 13 || (x < 24 && z > 29) || (x < 14 && z < 23) ? null : Math.floor(h * 2) / 2);
    }
    const heightAt = (x, z) => { const i = Math.floor(x) - X0, j = Math.floor(z) - Z0; return i < 0 || j < 0 || i >= W || j >= Z1 - Z0 ? ground : top[j * W + i] ?? ground; };
    const flatGeo = () => ({ p: [], uv: [], n: [] });
    const quad = (g, a, b, c, d, n, uv) => { for (const i of [0, 1, 2, 0, 2, 3]) { g.p.push(...[a, b, c, d][i]); g.uv.push(...uv[i]); g.n.push(...n); } };
    const toGeo = (g) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); o.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); return o; };
    const road = flatGeo(), walls = flatGeo();
    for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) {
      const h = top[(z - Z0) * W + x - X0]; if (h === null) continue;
      quad(road, [x, h, z], [x, h, z + 1], [x + 1, h, z + 1], [x + 1, h, z], [0, 1, 0], [[x / 9, z / 9], [x / 9, (z + 1) / 9], [(x + 1) / 9, (z + 1) / 9], [(x + 1) / 9, z / 9]]);
      // 低い隣との段は石垣 (見える +x, +z の面だけ)
      const e = heightAt(x + 1.5, z + 0.5), s = heightAt(x + 0.5, z + 1.5);
      if (e < h) quad(walls, [x + 1, h, z + 1], [x + 1, e, z + 1], [x + 1, e, z], [x + 1, h, z], [1, 0, 0], [[(z + 1) / 3, h / 3], [(z + 1) / 3, e / 3], [z / 3, e / 3], [z / 3, h / 3]]);
      if (s < h) quad(walls, [x, h, z + 1], [x, s, z + 1], [x + 1, s, z + 1], [x + 1, h, z + 1], [0, 0, 1], [[x / 3, h / 3], [x / 3, s / 3], [(x + 1) / 3, s / 3], [(x + 1) / 3, h / 3]]);
    }
    const cobble = canvas(1024, 1024, (g) => {
      g.fillStyle = '#1c1a2c'; g.fillRect(0, 0, 1024, 1024);
      for (let r = 0; r < 16; r++) for (let i = -1; i < 11; i++) { const v = 58 + R() * 40; g.fillStyle = `rgb(${v},${v + 2},${v + 34})`; g.beginPath(); g.roundRect(i * 102.4 + (r % 2) * 51 + 3, r * 64 + 3, 96, 58, 12); g.fill(); g.fillStyle = 'rgba(190,210,255,.16)'; g.fillRect(i * 102.4 + (r % 2) * 51 + 12, r * 64 + 8, 70, 6); }
    });
    // 濡れた路面に映る灯は、手前へ長く伸びる
    const gleam = canvas(1024, 1024, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 46; i++) {
        const x = R() * 1024, y = R() * 1024, len = 70 + R() * 150, c = ['255,120,40', '255,200,90', '255,70,40', '90,170,255'][i % 4];
        for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { g.save(); g.translate(x + ox, y + oy); g.rotate(-Math.PI / 4); const q = g.createRadialGradient(0, 0, 0, 0, 0, len); q.addColorStop(0, `rgba(${c},.9)`); q.addColorStop(1, `rgba(${c},0)`); g.scale(1, 0.09); g.fillStyle = q; g.beginPath(); g.arc(0, 0, len, 0, TAU); g.fill(); g.restore(); }
      }
    });
    const wet = phys({ map: cobble, roughness: 0.28, metalness: 0.15, emissive: '#ffffff', emissiveMap: gleam, emissiveIntensity: 0 });
    glow.push([wet, 0, 0.75]);
    const ishi = canvas(256, 256, (g) => { g.fillStyle = '#100e1c'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 6; r++) for (let i = -1; i < 5; i++) { const v = 40 + R() * 26; g.fillStyle = `rgb(${v},${v},${v + 26})`; g.beginPath(); g.roundRect(i * 56 + (r % 2) * 28 + 2, r * 43 + 2, 52, 39, 14); g.fill(); } });
    for (const [geo, mat] of [[road, wet], [walls, phys({ map: ishi, roughness: 0.85 })]]) { const o = shade(new THREE.Mesh(toGeo(geo), mat)); o.castShadow = false; base.add(o); }

    // 板の道は曳き台。通りまで幕を垂らし、車輪をのぞかせる
    const skirt = canvas(256, 256, (g) => {
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#e8dcc0' : '#a8261c'; g.fillRect(i * 64, 0, 64, 256); }
      g.fillStyle = '#2a140a'; g.fillRect(0, 0, 256, 26); g.fillStyle = '#d8a030'; g.fillRect(0, 26, 256, 12);
    });
    const carts = [], wheels = [];
    for (const c of kit.lv.cells.values()) {
      if ((c.x < 14 && c.z < 23) || c.x >= 65) continue;
      const x = c.x + 0.5, z = c.z + 0.5, lo = heightAt(x, z), h = c.h[0] - 0.3 - lo;
      if (h < 0.25 || h > 5) continue;
      carts.push([x, lo + h / 2, z, 0, 0.98, h, 0.98]);
      if ((c.x + c.z) % 3 === 0) wheels.push([x, lo + 0.34, z + 0.55], [x + 0.55, lo + 0.34, z, Math.PI / 2]);
    }
    many(new THREE.BoxGeometry(1, 1, 1), paper(skirt, { lo: 0.04, hi: 0.3, side: THREE.FrontSide }), carts);
    many(new THREE.TorusGeometry(0.3, 0.09, 6, 14), solid('#1c0e06'), wheels);

    // 町家。二階の格子窓と、のれん。軒を寄せて並べる
    const front = canvas(256, 256, (g) => {
      g.fillStyle = '#2b2038'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2; i++) { g.fillStyle = '#ffce78'; g.fillRect(22 + i * 116, 40, 96, 58); g.fillStyle = '#3a1c10'; for (let v = 0; v <= 96; v += 16) g.fillRect(22 + i * 116 + v, 40, 4, 58); g.fillRect(22 + i * 116, 66, 96, 4); }
      g.fillStyle = '#e8a050'; g.fillRect(16, 156, 224, 100);
      g.fillStyle = '#3a1c10'; for (let v = 16; v <= 240; v += 14) g.fillRect(v, 156, 4, 100);
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#1c3c8c' : '#a82c20'; g.fillRect(36 + i * 47, 154, 43, 52); g.fillStyle = '#f4ecd8'; g.fillRect(36 + i * 47, 178, 43, 6); }
    });
    const face4 = paper(front, { lo: 0.06, hi: 0.55, side: THREE.FrontSide });
    const homes = [], roofs = [], eaves = [], porch = [];
    const free = (x, z) => !(x > 34 && x < 65 && z > 26 && z < 35.5) && !(x < 25 && z > 17 && z < 30);
    for (let z = Z0 + 1.5; z < Z1; z += 2.7) for (let x = X0 + 1.5; x < X1 - 1; x += 2.5) {
      const h = heightAt(x, z); if (h <= ground + 0.3 || !free(x, z)) continue;
      let near = 99, room = 9;
      for (const [px, pz, ph] of path) { const dx = x - px, dz = z - pz, k = (dx + dz) / 2; near = Math.min(near, Math.hypot(dx, dz)); if (k > 0.3 && Math.abs(dx - dz) < 7) room = Math.min(room, ph - 0.2 - h - 0.8 + Math.max(0, k - 5) * 0.7); }
      if (near < 3.4 || room < 1.3) continue;
      const tall = Math.min(2.5 + R() * 0.5, room), y = Math.min(heightAt(x - 1, z - 1), heightAt(x + 1, z + 1), h);
      homes.push([x, (y + h + tall) / 2, z, 0, 2.2, h + tall - y, 2.35]);
      roofs.push([x, h + tall, z, 0, 1]);
      if (tall > 2) eaves.push([x, h + tall * 0.47, z, 0, 1]);
      porch.push([x + 1.3, h + 0.85, z + 0.6, 0.17, homes.length % 2 ? '#ff4a24' : '#ffd060'], [x - 0.5, h + 0.85, z + 1.4, 0.17, homes.length % 3 ? '#ffd060' : '#ff4a24']);
    }
    many(new THREE.BoxGeometry(1, 1, 1), face4, homes);
    const gable = new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(2.5, 0.8, 1.7).translate(0, 0.38, 0);
    const tile = solid('#46528a', { roughness: 0.3, metalness: 0.3, flatShading: true });
    many(gable, tile, roofs, true); many(new THREE.BoxGeometry(2.6, 0.1, 2.75), tile, eaves);
    base.add(lanterns(porch));

    // 人垣。道の両脇の石畳に立って見上げる
    const folk = (robe, sash) => {
      const parts = [], put = (g, color, y) => { g.translate(0, y, 0); const c = lin(color), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); parts.push(g.index ? g.toNonIndexed() : g); };
      put(new THREE.CylinderGeometry(0.12, 0.2, 0.62, 6), robe, 0.31); put(new THREE.CylinderGeometry(0.15, 0.17, 0.09, 6), sash, 0.36); put(new THREE.SphereGeometry(0.12, 7, 5), '#e8b88c', 0.73); put(new THREE.SphereGeometry(0.125, 7, 4, 0, TAU, 0, Math.PI / 2), '#1c120c', 0.76);
      return mergeGeometries(parts);
    };
    const gather = [[], [], [], []];
    for (let z = Z0 + 0.3; z < Z1; z += 0.62) for (let x = X0 + 0.3; x < X1; x += 0.62) {
      const h = heightAt(x, z); if (h <= ground + 0.3 || R() < 0.45) continue;
      let near = 99; for (const [px, pz] of path) near = Math.min(near, Math.hypot(x - px, z - pz));
      if (near > 2.1 && near < 2.95) gather[R() * 4 | 0].push([x + (R() - 0.5) * 0.25, h, z + (R() - 0.5) * 0.25, R() * TAU, 0.85 + R() * 0.3]);
    }
    const robes = [['#e8e0d0', '#c8281c'], ['#2f4a9c', '#ffd23a'], ['#b8382c', '#f4f0e8'], ['#2a7a6a', '#f4f0e8']];
    once.folk = robes.map(([a, b], i) => many(folk(a, b), dancerMat(), gather[i]));

    // 1 作業小屋。柱と梁、針金の骨組みの大きな頭と魚
    const beam = (a, b, r, m) => base.add(tube([a, b], r, m, 1, 6));
    const timber = solid('#8a5a30'), wire = solid('#b8bcc8', { metalness: 0.9, roughness: 0.3 });
    for (const x of [-2.6, 2.4, 7.4]) { beam([x, ground, -3], [x, 17, -3], 0.2, timber); }
    for (const z of [2.4, 7.6, 13, 19]) beam([-2.8, ground, z], [-2.8, 16 - z * 0.15, z], 0.2, timber);
    beam([-2.8, 16.6, -3], [8, 16.6, -3], 0.16, timber); beam([-2.8, 16.6, -3], [-2.8, 13.2, 19], 0.16, timber);
    const cage3 = (x, y, z, a, b, c) => {
      const geo = new THREE.IcosahedronGeometry(1, 2), e = new THREE.EdgesGeometry(geo, 1), p = e.attributes.position, list = [];
      for (let i = 0; i < p.count; i += 2) { const A = V3(p.getX(i), p.getY(i), p.getZ(i)).multiply(V3(a, b, c)), B = V3(p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)).multiply(V3(a, b, c)), d = B.clone().sub(A); const gg = new THREE.CylinderGeometry(0.022, 0.022, d.length(), 4); gg.applyQuaternion(Q.setFromUnitVectors(UP, d.normalize())); gg.translate((A.x + B.x) / 2 + x, (A.y + B.y) / 2 + y, (A.z + B.z) / 2 + z); list.push(gg); }
      base.add(mesh(mergeGeometries(list), wire));
    };
    cage3(1.5, 13.6, -3.4, 2.4, 2.2, 1.6); cage3(-3.4, 12.5, 6, 1.4, 1.5, 2.6); cage3(5.4, 8.8, -1.6, 1.1, 1.2, 1.1);
    for (const s of [-1, 1]) base.add(tube([[1.5 + s, 15.4, -3], [1.5 + s * 2, 16.6, -3], [1.5 + s * 3, 16.4, -3.2]], 0.05, wire), tube([[1.5, 13, -1.8], [1.5 + s * 2, 12.6, -1.4], [1.5 + s * 3, 13.6, -2]], 0.03, wire));
    for (let i = 0; i < 4; i++) put(face(['koi', 'tiger', 'koi', 'raijin'][i], 2.2, 0.3), 5 + i * 0.3 - i * 2.4, 9.4 - i * 0.2, 10 + i * 3.2);
    // 染料の桶と丸めた紙
    for (const [x, y, z, c] of [[8.2, 9.8, 7.6, '#e0281c'], [8, 9.8, 9.2, '#1f5fc4'], [8.3, 9.2, 13.6, '#f0a81c'], [8, 9, 15.4, '#1d9a70']]) { put(mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.7, 16), timber), x - 0.3, y - 0.2, z); put(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 16), solid(c, { emissive: c, emissiveIntensity: 0.3, roughness: 0.15 })), x - 0.3, y + 0.14, z); stand(x - 0.3, z, y - 0.2); }

    // 小屋の土間のむしろと、紙を透かした明かり取りの壁
    const straw = canvas(512, 512, (g) => {
      g.fillStyle = '#c8a86a'; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 7) for (let x = 0; x < 512; x += 32) { g.fillStyle = ((x >> 5) + (y / 7 | 0)) % 2 ? 'rgba(255,240,190,.35)' : 'rgba(110,80,30,.3)'; g.fillRect(x, y, 30, 5); }
      g.strokeStyle = '#5a3a20'; g.lineWidth = 12; g.strokeRect(0, 0, 512, 512);
      for (let i = 0; i < 40; i++) { g.fillStyle = ['rgba(216,40,28,.5)', 'rgba(30,90,200,.45)', 'rgba(20,16,12,.5)', 'rgba(250,245,230,.8)'][i % 4]; g.beginPath(); g.ellipse(R() * 512, R() * 512, 2 + R() * 14, 2 + R() * 9, R() * 3, 0, TAU); g.fill(); }
    });
    straw.repeat.set(5, 6);
    const mat0 = mesh(new THREE.PlaneGeometry(21, 25), phys({ map: straw, roughness: 0.95 }), 6, ground + 0.03, 7.5); mat0.rotation.x = -Math.PI / 2; mat0.castShadow = false; base.add(mat0);
    const shoji = canvas(256, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#fff8e2'); q.addColorStop(1, '#f0d39a'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#6a4220'; g.lineWidth = 6; for (let i = 0; i <= 256; i += 51) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } g.lineWidth = 22; g.strokeRect(0, 0, 256, 256); });
    const win = paper(shoji, { lo: 0.32, hi: 0.2 }), plankWall = phys({ map: boards('wall', '#7a5028', '#2c1808', 64), roughness: 0.9 });
    base.add(mesh(new THREE.BoxGeometry(0.4, 9, 26), plankWall, -4.6, 1.5, 7), mesh(new THREE.BoxGeometry(18, 9, 0.4), plankWall, 4.2, 1.5, -5.4));
    for (let i = 0; i < 5; i++) base.add(mesh(new THREE.BoxGeometry(0.1, 4.4, 4), win, -4.34, 2.6, -2.5 + i * 4.8));
    for (let i = 0; i < 3; i++) base.add(mesh(new THREE.BoxGeometry(4.2, 4.4, 0.1), win, -1.5 + i * 5.4, 2.6, -5.14));
    // 巻いた紙と、すわって貼る人たち
    for (let i = 0; i < 9; i++) { const c = mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.4, 12), solid(['#f4ecd8', '#f4ecd8', '#d8402c', '#2f56a8'][i % 4]), -2.6 + (i % 3) * 0.5, ground + 0.3 + (i / 3 | 0) * 0.4, 9 + (i % 3) * 0.1); c.rotation.x = Math.PI / 2; base.add(c); }
    for (const [x, z, v] of [[2, 7, 3], [0.5, 11.5, 1], [4, 13.5, 0], [6.5, 4.5, 2], [1, 16, 3]]) { put(mesh(dancer(v), dancerMat()), x, ground, z, 1.8).rotation.y = 0.8 + v; const sheet = mesh(new THREE.BoxGeometry(2, 0.06, 1.4), solid('#f4ecd8', { emissive: '#5a5040' }), x + 1.2, ground + 0.12, z + 0.6); sheet.rotation.y = v; base.add(sheet); }

    // 提灯の連なり
    const hung = [];
    const string = (a, b, n) => { base.add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.5, (a[2] + b[2]) / 2], b], 0.015, solid('#111'), 24, 4)); for (let i = 1; i < n; i++) { const t = i / n; hung.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 2 * t * (1 - t) - 0.25, a[2] + (b[2] - a[2]) * t, 0.19, i % 2 ? '#ff4a24' : '#ffd060']); } };
    string([20.5, 11, 17.6], [27, 10.4, 17.6], 9); string([25.6, 10.2, 21.5], [25.6, 9.6, 27], 8); string([25, 9, 27], [25, 8.4, 35.6], 10);
    for (const [x, y, z] of [[20.5, 11, 17.6], [27, 10.4, 17.6], [25.6, 10.2, 21.5], [25, 9, 27], [25, 8.4, 35.6]]) beam([x, heightAt(x, z), z], [x, y, z], 0.08, timber);

    base.add(lanterns(hung));

    // はねる人の列
    const crowd = [[], [], [], []];
    const line = (x, y, z, dx, dz, n) => { for (let i = 0; i < n; i++) crowd[(i * 3 + n) % 4].push([x + dx * i + (R() - 0.5) * 0.4, y, z + dz * i + (R() - 0.5) * 0.4, R()]); };
    line(25.9, 0, 22.6, 0, 1.1, 5); line(30.9, 0, 21, 0, 1.2, 6); line(21.6, 0, 18.3, 1.1, 0, 5); line(25.9, 0, 30, 0, 1.1, 6); line(34, 0, 37, 1.2, 0, 7); line(44, 0, 37, 1.2, 0, 7); line(56, 0, 37, 1.2, 0, 6);
    for (const q of crowd.flat()) q[1] = heightAt(q[0], q[2]);
    const ims = crowd.map((list, v) => { const im = many(dancer(v), dancerMat(), list.map((q) => [q[0], q[1], q[2], 0.8, 1.15])); im.frustumCulled = false; return im; });
    once.people = [...ims, ...once.folk];
    anim.push((t) => { ims.forEach((im, v) => { crowd[v].forEach((q, i) => { const a = t * 7 + q[3] * 2 + v; im.setMatrixAt(i, M.compose(P.set(q[0], q[1] + Math.abs(Math.sin(a)) * 0.2, q[2]), Q.setFromAxisAngle(UP, 0.8 + Math.sin(a * 0.5) * 0.8), S.setScalar(1.15))); }); im.instanceMatrix.needsUpdate = true; }); });

    // 6-9 主役の竜。玉が太鼓で跳ぶと頭をもたげる
    const dragon = put(float('dragon', 10.5, R), 17, -1.6, 39.5);
    base.add(mesh(new THREE.CylinderGeometry(3.2, 3.8, 1.4, 8), solid('#1c0e08'), 16.4, -2.4, 38.9));
    let up = 0;
    anim.push((t, w) => {
      const b = w.ball, want = b.x > 21 && b.x < 36 && b.z > 30 ? 1 : 0; up += (want - up) * 0.04;
      dragon.position.y = -1.6 + up * 0.5 + Math.sin(t * 1.3) * 0.12; dragon.scale.setScalar(1 + up * 0.05); dragon.rotation.y = Math.sin(t * 0.5) * 0.06;
    });
    // 大灯籠の行列。引き手の列と、道の向こう側を玉に合わせて進む
    const backing = (a, b) => memo('back' + a, () => canvas(512, 512, (g) => {
      const tip = (i, r) => [256 + Math.cos(i / 22 * TAU) * r, 256 + Math.sin(i / 22 * TAU) * r];
      g.beginPath(); g.moveTo(...tip(0, 188)); for (let i = 0; i < 22; i++) g.quadraticCurveTo(...tip(i + 0.2, 262), ...tip(i + 1, 188)); g.closePath();
      const q = g.createRadialGradient(256, 256, 60, 256, 256, 252); q.addColorStop(0, '#fff3c0'); q.addColorStop(0.6, a); q.addColorStop(1, b); g.fillStyle = q; g.fill(); g.strokeStyle = '#120804'; g.lineWidth = 13; g.stroke();
      for (let i = 0; i < 22; i++) { stroke(g, curve([tip(i, 110), tip(i + 0.3, 160), tip(i + 0.8, 196), tip(i + 0.5, 214)]), '#120804', 9); stroke(g, curve([tip(i + 0.2, 130), tip(i + 0.7, 176), tip(i + 1, 180)]), '#fff8e4', 5); }
      g.strokeStyle = 'rgba(50,20,0,.38)'; g.lineWidth = 3; for (let i = 0; i < 11; i++) { g.beginPath(); g.moveTo(...tip(i, 240)); g.lineTo(...tip(i + 11, 240)); g.stroke(); } for (const r of [90, 150, 210]) { g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
    }));
    const haulers = (size) => {
      const list = [], rope = [];
      for (const z of [-0.8, 0.8]) { rope.push(new THREE.BoxGeometry(5.6, 0.05, 0.05).translate(size * 0.45 + 2.8, 0.5, z + 0.9)); for (let i = 0; i < 8; i++) list.push(folk(i % 2 ? '#e8e0d0' : '#2f4a9c', '#e0301c').rotateZ(-0.28).translate(size * 0.45 + 0.5 + i * 0.7, 0, z + 0.9 + (i % 2 ? 0.14 : -0.14))); }
      const o = new THREE.Group(); o.add(merged(list, dancerMat()), merged(rope, solid('#c8a45a'))); return o;
    };
    [['wave', 7, '#2f8ae8', '#0c1c6c', 33, (b) => clamp(b.x + 1, 39, 46), 31.5, false], ['tiger', 7, '#ff8a20', '#a0100c', 33, (b) => clamp(b.x + 9, 50, 58), 31.5, false], ['koi', 6, '#ff4a6a', '#6a0c5c', 0, (b) => clamp(b.z, 20, 27), 19.5, true]].forEach(([name, size, a, c, _, at, fixed, south], i) => {
      const o = float(name, size, R), f = o.children[0], board = mesh(new THREE.PlaneGeometry(size * 1.34, size * 1.34), paper(backing(a, c), { alphaTest: 0.4, lo: 0.2, hi: 0.66 }), 0, 0, -0.45);
      f.add(board); base.add(o);
      const team = haulers(size); if (south) team.rotation.y = -Math.PI / 2; base.add(team);
      let s = null;
      anim.push((t, w) => {
        o.visible = w.ball.z > 34 || south; team.visible = o.visible && w.ball.x < 72;
        const want = at(w.ball); s = s === null || w.t < 0.3 ? want : s + (want - s) * 0.02;
        const x = south ? fixed : s, z = south ? s : fixed, y = heightAt(x, z) + 0.5;
        o.position.set(x, y + Math.abs(Math.sin(t * 2.4 + i)) * 0.12, z); o.rotation.z = Math.sin(t * 2.4 + i) * 0.015; team.position.set(x, y - 0.5, z);
      });
    });

    // 港の海と、逆さに映る山車の列
    const fleet = [['koi', 4.6, 70, 51], ['tiger', 5.2, 72, 33], ['dragon', 6.4, 80, 27], ['wave', 5.4, 89, 25], ['raijin', 4.8, 98, 22], ['koi', 4, 107, 18]];
    fleet.forEach(([name, size, x, z], i) => {
      const up = float(name, size, R), down = new THREE.Group(); down.add(up.children[0].clone()); down.scale.y = -0.8;
      // 船の胴
      up.add(mesh(new THREE.CylinderGeometry(size * 0.6, size * 0.4, 0.8, 8).scale(1.25, 1, 0.8).rotateY(-Math.PI / 4), solid('#4a2410'), -0.4, -0.3, -0.4));
      put(up, x, SEA + 0.35, z); put(down, x, SEA - 0.35, z);
      for (const o of [up, down]) o.traverse((m) => { m.castShadow = false; });
      for (const o of [up, down]) o.children[0].children[1].visible = false;   // 面の裏は海の側から見えない
      anim.push((t, w) => { const d = w.t * 0.12; up.position.x = down.position.x = x + d; up.position.y = SEA + 0.35 + Math.sin(t + i) * 0.08; down.position.y = SEA - 0.35 - Math.sin(t + i) * 0.08; });
    });
    // 灯りの帯は、山車の下からカメラの方 (+x,+z) へ伸びる
    const lamps = fleet.map(([name, , x, z]) => new THREE.Vector3(x, z, { dragon: 0, tiger: 1, koi: 2, raijin: 3, wave: 0 }[name]));
    const ripple = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: lin('#0c1c4c') }, lamp: { value: lamps }, tint: { value: ['#5affc0', '#ffa030', '#ff5030', '#a080ff'].map(lin) } },
      vertexShader: 'varying vec3 p;void main(){p=vec3(position.x+111.,0.,38.-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t;uniform vec3 c,lamp[6],tint[4];varying vec3 p;
void main(){
  float a=sin(p.x*2.3+p.z*3.1+t*1.6+sin(p.z*1.3-t)*2.),b=sin(p.x*5.1-p.z*4.3-t*2.2+sin(p.x*.9)*3.);
  float l=pow(max(0.,a*b),3.), band=sin((p.x+p.z)*4.2-t*3.+sin((p.x-p.z)*1.7)*1.5);
  float n=fract(sin(dot(floor(p.xz*.7),vec2(12.9,78.2)))*43758.5);
  vec3 col=c+vec3(.22,.3,.55)*l*.35*n;
  for(int i=0;i<6;i++){
    vec2 d=p.xz-(lamp[i].xy+vec2(t*0.,0.));
    float along=(d.x+d.y)*.707, side=(d.x-d.y)*.707+sin(along*3.-t*2.5)*.22;
    float k=exp(-side*side*.5)*smoothstep(-.5,1.5,along)*exp(-max(0.,along-1.5)*.07)*smoothstep(-.1,.8,band);
    col+=tint[int(lamp[i].z)]*k*1.6;
  }
  float e=smoothstep(66.5,69.5,p.x);
  gl_FragColor=vec4(col,.62*e);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(90, 100), ripple); sea.rotation.x = -Math.PI / 2; sea.position.set(111, SEA, 38); sea.userData.fx = true; base.add(sea);
    const bed = mesh(new THREE.PlaneGeometry(90, 100), new THREE.MeshBasicMaterial({ color: '#050a20' }), 111.5, ground + 0.05, 38); bed.rotation.x = -Math.PI / 2; base.add(bed);
    anim.push((t) => { ripple.uniforms.t.value = t; });
    // 流し灯籠。玉の船の航路は空ける
    const lan = [];
    for (let i = 0; i < 90; i++) { const x = 68 + R() * 40, z = 20 + R() * 36; if (z > 37.5 && z < 46 && x < 92) continue; lan.push([x, z, R() * TAU]); }
    const lamp = many(new THREE.BoxGeometry(0.26, 0.3, 0.26), paper(wash('#ffa63a', '#c83a14'), { lo: 0.5, hi: 0.85 }), lan.map(([x, z, a]) => [x, SEA + 0.14, z, a]));
    const raft = many(new THREE.BoxGeometry(0.44, 0.07, 0.44), solid('#3a2214'), lan.map(([x, z, a]) => [x, SEA + 0.02, z, a]));
    lamp.frustumCulled = raft.frustumCulled = false;
    anim.push((t, w) => { lan.forEach(([x, z, a], i) => { P.set(x + w.t * 0.05, SEA + 0.14 + Math.sin(t * 1.7 + a * 3) * 0.04, z + Math.sin(t * 0.4 + a) * 0.2); lamp.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(UP, a), S.setScalar(1))); P.y -= 0.12; raft.setMatrixAt(i, M.compose(P, Q, S)); }); lamp.instanceMatrix.needsUpdate = raft.instanceMatrix.needsUpdate = true; });
    // 桟橋と石垣
    const pier = [], stone = [[], []], stake = [], box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    for (let x = 67; x < 112; x += 3) { stone[x % 2].push(box(2.96, SEA - ground + 0.5, 1.4, x + 1, (SEA + ground) / 2 + 0.2, 19)); stake.push(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6).translate(x, SEA + 1.2, 19)); pier.push([x, SEA + 2.1, 19, 0.28, x % 2 ? '#ff4a24' : '#ffd060']); }
    for (let z = 14; z < 62; z += 2) if (Math.abs(z - 41) > 3) stone[z % 4 ? 0 : 1].push(box(1.4, SEA - ground + 0.3, 1.96, 66.4, (SEA + ground) / 2, z));
    base.add(merged(stone[0], solid('#4a4a66')), merged(stone[1], solid('#3c3c56')), merged(stake, solid('#2c160a')), lanterns(pier));

    // 対岸の山影と、岸に続く町の灯。港に出てから見せる
    const far = new THREE.Group(); base.add(far);
    const ridge = [], lights = [], tone = [], across = (d, s, y) => [85 - (d + s) * 0.707, y, 41 - (d - s) * 0.707];
    for (let s = -90; s < 90; s += 4) { const y = (q) => 5.5 + 2.6 * Math.sin(q * 0.07) + 1.4 * Math.sin(q * 0.19); ridge.push(...across(72, s, -3), ...across(72, s + 4, -3), ...across(72, s + 4, y(s + 4)), ...across(72, s, -3), ...across(72, s + 4, y(s + 4)), ...across(72, s, y(s))); }
    const hill = new THREE.BufferGeometry(); hill.setAttribute('position', new THREE.Float32BufferAttribute(ridge, 3));
    far.add(new THREE.Mesh(hill, new THREE.MeshBasicMaterial({ color: '#070b22', side: THREE.DoubleSide, fog: false })));
    for (let i = 0; i < 1100; i++) { const s = (R() - 0.5) * 150; lights.push(...across(70 - R() * R() * 24, s, 1.9 + R() * R() * 4)); const c = lin(['#ffb050', '#ffd890', '#ff6a30', '#fff0c8'][i % 4]); tone.push(c.r, c.g, c.b); }
    const town = new THREE.BufferGeometry(); town.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3)); town.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
    const spark = canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    far.add(new THREE.Points(town, new THREE.PointsMaterial({ vertexColors: true, map: spark, size: 5, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false })));
    far.traverse((o) => { o.userData.fx = true; o.frustumCulled = false; });
    // 花火。大輪を空に重ねて開く
    const N = 260, bursts = [];
    for (let k = 0; k < 7; k++) {
      const g = new THREE.BufferGeometry(), dir = [];
      for (let i = 0; i < N; i++) { const a = R() * TAU, z = R() * 2 - 1, r = Math.sqrt(1 - z * z), v = i % 4 === 0 ? 0.55 : 1; dir.push(Math.cos(a) * r * v, z * v, Math.sin(a) * r * v); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
      const m = new THREE.PointsMaterial({ color: ['#ff6a3a', '#ffd860', '#6affb0', '#7ab0ff', '#ff70c8', '#fff4d0', '#ffb040'][k], map: spark, size: 8, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const p = new THREE.Points(g, m); p.userData.fx = true; p.frustumCulled = false; base.add(p); bursts.push({ p, dir, k });
    }
    anim.push((t, w) => {
      const b = w.ball, on = b.x > 64; far.visible = on; for (const m of once.people) m.visible = b.x < 72;
      for (const f of bursts) {
        const q = (w.t + f.k * 0.47) % 3.3; f.p.visible = on; if (!on) continue;
        const r = rng(Math.floor((w.t + f.k * 0.47) / 3.3) * 17 + f.k * 5 + 3), at = across(48 + r() * 14, (f.k - 3) * 10 + (r() - 0.5) * 8, 11 + r() * 9);
        const R0 = (f.k % 3 ? 6 : 9) * (1 - Math.exp(-q * 2.6)), arr = f.p.geometry.attributes.position.array;
        for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const e = R0 * (j ? 0.82 : 1), o = (i * 2 + j) * 3; arr[o] = at[0] + f.dir[i * 3] * e; arr[o + 1] = at[1] + f.dir[i * 3 + 1] * e - q * q * 0.25; arr[o + 2] = at[2] + f.dir[i * 3 + 2] * e; }
        f.p.geometry.attributes.position.needsUpdate = true; f.p.material.opacity = clamp(1.5 - q / 2.3);
      }
    });
    // 大紙の色。玉の下からにじむ
    let last = 0;
    anim.push((t, w) => {
      const c = curtain, b = w.ball; if (!c) return;
      if (w.t < last) { c.g.drawImage(c.plain, 0, 0); c.tx.needsUpdate = true; c.at = null; } last = w.t;
      const past = w.checkIndex >= 2 || b.z > 19.3, on = b.x > 8 && b.x < 14 && b.z > 10.6 && !past;
      if (!on && !(past && c.at && c.at[1] < 18.9)) return;
      const to = on ? [b.x, b.z] : [11, 19], from = c.at || [11, 10.8], d = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (d < 0.16) return;
      c.at = to;
      const g = c.g, r = 135;
      for (let n = Math.ceil(d / 0.6); n > 0; n--) {
        const k = n / Math.ceil(d / 0.6), x = ((from[0] + (to[0] - from[0]) * k - 11) / 5.4 + 0.5) * c.W, y = (from[1] + (to[1] - from[1]) * k - 10.8) / 8.4 * c.H;
        g.save(); g.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, q = r * (0.75 + 0.45 * Math.abs(Math.sin(i * 7.3 + x))); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.clip(); g.globalAlpha = 0.75; g.drawImage(c.dyed, 0, 0); g.restore();
      }
      c.tx.needsUpdate = true;
    });
  },
  sky(g, W, H) { skyG = g; skySize = [W, H]; skyKey = -1; paintSky(g, W, H, 0); },
  mood(t, w, env) {
    const b = w.ball;
    const want = b.x < 13.3 && b.z < 22 ? 0 : b.x < 25 ? 0.6 : b.z < 33 ? 1 + smooth(21, 32, b.z) * 0.35 : b.x < 62 ? 2 : 2 + smooth(62, 80, b.x);
    night += (want - night) * (1 - Math.exp(-1.2 * (env.dt || 0.016)));
    if (w.t < 0.3) night = want;
    const i = Math.min(2, Math.floor(night)), k = clamp(night - i), A = SKY[i], B = SKY[i + 1], lit = smooth(0.5, 1.9, night);
    const key = Math.round(night * 14) / 14;
    const bg = env.scene.background, pic = bg?.image;
    if (pic?.getContext && pic.hour !== key) { pic.hour = key; paintSky(pic.getContext('2d'), pic.width, pic.height, key); bg.needsUpdate = true; }
    if (key !== skyKey && skyG) { skyKey = key; paintSky(skyG, skySize[0], skySize[1], key); }
    for (const [m, lo, hi] of glow) m.emissiveIntensity = lo + (hi - lo) * lit;
    streetMat?.color.set(mix('#e8cca0', '#aaa4cc', smooth(0, 1.6, night)));
    env.sun.color.set(mix(A.sun, B.sun, k)); env.sun.intensity = A.p + (B.p - A.p) * k;
    env.haze.color.set(mix(A.haze, B.haze, k)); env.haze.near = 22; env.haze.far = 75;
    if (env.rim) { env.rim.color.set(mix('#cfe4ff', '#ff9a40', lit)); env.rim.intensity = 0.8 + lit * 0.9; }
    env.scene.environmentIntensity = 0.75 - lit * 0.42;
    if (env.bloom) env.bloom.strength = 0.22 + lit * 0.18;
    const fov = b.z > 28.5 && b.z < 41 && b.x < 36 && b.x > 22 ? 40 : b.x > 70 ? 35 : 30;
    const cam = env.camera; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * (1 - Math.exp(-2.5 * (env.dt || 0.016))); cam.updateProjectionMatrix(); }
    if (cam.far !== once.far) once.d = cam.far - 110;            // 本体が構え直した距離
    const want2 = smooth(68, 82, b.x); once.low = w.t < 0.3 ? want2 : (once.low || 0) + (want2 - (once.low || 0)) * (1 - Math.exp(-1.6 * (env.dt || 0.016)));
    const low = once.low;
    if (low > 0.001 || once.far) {
      const d = once.d * (1 + 0.3 * low);
      cam.position.set(1, 0.98 - 0.76 * low, 1).setLength(d); cam.lookAt(0, 3.6 * low, 0);
      cam.near = Math.max(1, once.d - 45); cam.far = once.far = once.d + 260; cam.updateProjectionMatrix();
      env.haze.near = 22 + 40 * low; env.haze.far = 75 + 110 * low;
    }
  },
};
