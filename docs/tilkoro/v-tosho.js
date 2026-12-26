// 真夜中の図書館の見た目。夕暮れの赤い窓から、月夜を通って、明け方の金の光へ。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';

const GROUND = -6;
const UP = new THREE.Vector3(0, 1, 0), WHITE = new THREE.Color('#fff');
const SHELF = { red: ['#b02a24', '#8c1c2c', '#c4462c'], green: ['#1f7050', '#4c7c30', '#2a8a68'], blue: ['#2848a8', '#2c74a8', '#1c3c80'] };
const LEATHER = ['#8a2a2a', '#1f5a52', '#2c3f78', '#a5752a', '#5d2f5a', '#3f6a34', '#b9542c', '#e3d3ac', '#27323f', '#6d1f33'];
// 時間の流れ。0=夕暮れ、1=月夜、2=明け方
const SKY = [ // 夕焼けの橙と藍の陰、青い月と緑の灯、桃色と水色の朝
  { sun: '#ffa050', sunI: 3.8, rim: '#3a50e0', haze: '#181e4c', win: '#ff8a28', dust: '#ffc080', up: '#2a44b0', down: '#70382c', fill: 2.0, shaft: '#ff9038', shaftI: .3, lamp: '#ffb040', bloom: .34 },
  { sun: '#94b8ff', sunI: 2.8, rim: '#4a90ff', haze: '#1c2c60', win: '#78b0ff', dust: '#a8d0ff', up: '#2a60d0', down: '#2c3870', fill: 2.6, shaft: '#4a80ff', shaftI: .22, lamp: '#48e898', bloom: .44 },
  { sun: '#ffe4dc', sunI: 3.2, rim: '#80d0ff', haze: '#b4a4d0', win: '#ffd4e0', dust: '#fff0f8', up: '#a8dcff', down: '#f0a0b8', fill: 2.4, shaft: '#ffb8d4', shaftI: .15, lamp: '#ff98b0', bloom: .36 },
].map((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'string' ? lin(v) : v])));
const now = { k: 0 };
const winMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const moonMat = new THREE.MeshBasicMaterial({ map: moonMap() });
function moonMap() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#d8d0b4'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 90; i++) { // 海とクレーター
    const x = (i * 97) % 256, y = 14 + (i * 53) % 100, big = i < 9, rr = big ? 9 + (i * 7) % 16 : 2 + i % 5;
    g.fillStyle = big ? 'rgba(120,112,110,.45)' : 'rgba(110,100,96,.4)'; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    if (!big) { g.strokeStyle = 'rgba(255,250,230,.8)'; g.beginPath(); g.arc(x, y, rr, 2.4, 5.6); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 窓の桟の影を抜いた四角い光と、窓から薄れていく筋
function lightTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); draw(g);
  return new THREE.CanvasTexture(c);
}
const patchTex = lightTex(256, 384, (g) => {
  g.filter = 'blur(6px)'; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(40, 350); g.lineTo(40, 130); g.arc(128, 130, 88, Math.PI, 0); g.lineTo(216, 350); g.fill();
  g.fillStyle = '#000'; for (const x of [98, 158]) g.fillRect(x - 7, 30, 14, 340); for (const y of [128, 204, 278]) g.fillRect(30, y - 7, 196, 14);
});
const shaftTex = lightTex(128, 256, (g) => {
  g.filter = 'blur(7px)';
  for (const [x, w] of [[22, 22], [54, 28], [92, 18]]) { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#fff'); q.addColorStop(.45, '#777'); q.addColorStop(.95, '#000'); g.fillStyle = q; g.fillRect(x, 8, w, 248); }
});
const additive = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const patchMat = additive(patchTex), shaftMat = additive(shaftTex);
function patch(group, x, y, z, w, h, ry = -.6, upright = false) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), patchMat);
  p.rotation.set(upright ? 0 : -Math.PI / 2, upright ? ry : 0, upright ? -.3 : ry); p.position.set(x, y, z); p.userData.fx = true; group.add(p);
}
function shaft(group, p0, p1, w, mat = shaftMat) {
  const d = p0.clone().sub(p1), len = d.length(), up = d.normalize(), side = new THREE.Vector3(1, 0, -1).normalize(), normal = side.clone().cross(up).normalize();
  side.crossVectors(up, normal);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
  p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, normal)); p.position.copy(p0).add(p1).multiplyScalar(.5); p.userData.fx = true; group.add(p);
}
// 窓ガラスの色。時間ごとに上下の色が違う
const glass = [['#c85018', '#ffc050'], ['#203878', '#80b8ff'], ['#90d0ff', '#ffc4d4']].map(([a, b]) => cv(128, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const lampPools = [];

const edgeMat = phys({ color: lin('#6a4020'), roughness: .5, emissive: lin('#58a0ff'), emissiveIntensity: 0 });
const flat = (color, o = {}) => phys({ color, roughness: .6, ...o });
const glow = (color, e, k = 2) => phys({ color, roughness: .5, emissive: lin(e), emissiveIntensity: k });
let M;
const mats = () => M ||= {
  wood: flat('#ffffff', { map: woodTex('#7a4524', '#43210f'), roughness: .45, clearcoat: .4 }),
  dark: flat('#161a40', { roughness: .7 }),
  oak: flat('#ffffff', { map: woodTex('#b9804a', '#7a4a24'), roughness: .5 }),
  gold: flat('#e0ab4a', { metalness: 1, roughness: .28 }),
  paper: flat('#f2e6c8', { roughness: .85 }),
  white: flat('#fbf6ea', { roughness: .7 }),
  red: flat('#8a2430'), teal: flat('#1f5a5e'), navy: flat('#22305c'), green: flat('#2f6a44'), ink: flat('#16202e'),
  lamp: glow('#ffe2a8', '#ffb850', 2.6), jade: glow('#2f8a62', '#1f7a50', .9), flame: glow('#ffd080', '#ff9030', 4),
  sea: flat('#2c6a8c', { roughness: .55 }), foam: flat('#d8ecec', { roughness: .8 }), deepsea: flat('#173a60', { roughness: .6 }),
};

function cv(size, draw) { return canvasTex(size, draw); }
function woodTex(a, b) {
  return cv(512, (g, s) => {
    const r = rng(31); g.fillStyle = a; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 170; i++) { g.strokeStyle = b; g.globalAlpha = .08 + r() * .25; g.lineWidth = 1 + r() * 4; const y = r() * s; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * Math.PI * 2 + i) * 5); g.stroke(); }
  });
}
// 床の絵。1 枚が 4×4 マス
const FLOOR = {
  table: (g, s, r) => { // 寄せ木の机に緑の革
    g.fillStyle = '#8a5230'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = ['#9a5e36', '#7c4526', '#a86c3e', '#6c3a20'][Math.floor(r() * 4)]; const c = s / 8; g.save(); g.translate((x + .5) * c, (y + .5) * c); g.rotate((x + y) % 2 ? Math.PI / 2 : 0); for (let i = 0; i < 4; i++) { g.globalAlpha = .75 + r() * .25; g.fillRect(-c / 2, -c / 2 + i * c / 4 + 1, c - 2, c / 4 - 2); } g.restore(); }
  },
  slide: (g, s, r) => { // 本の背の階段。背は進む向きと直角に並ぶ
    let x = 0; let i = 0;
    while (x < s - 4) {
      const w = Math.min(s - x, i % 5 === 4 ? s / 14 : s / (9 + r() * 5)); g.fillStyle = LEATHER[(i * 3) % 7]; g.fillRect(x, 0, w, s);
      const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.3, 'rgba(255,255,255,.18)'); gr.addColorStop(.6, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = gr; g.fillRect(x, 0, w, s);
      g.fillStyle = '#e8bc5a'; for (const y of [.06, .1, .46, .9, .94]) g.fillRect(x + 2, y * s, w - 4, s * (y === .46 ? .012 : .014));
      g.fillRect(x + w * .25, s * .55, w * .5, s * .26); g.fillStyle = LEATHER[(i * 3) % 7]; for (let k = 0; k < 5; k++) g.fillRect(x + w * .32, s * (.575 + k * .045), w * (.2 + r() * .16), s * .016);
      x += w; i++;
    }
  },
  parlor: (g, s, r) => { // 杉綾の寄せ木
    g.fillStyle = '#6a3c1e'; g.fillRect(0, 0, s, s); const w = s / 8;
    for (let i = 0; i < 8; i++) for (let j = -2; j < 18; j++) { g.save(); g.translate(i * w, j * w / 1.5); g.transform(1, i % 2 ? -.66 : .66, 0, 1, 0, i % 2 ? w * .66 : 0); g.fillStyle = ['#b9804a', '#a4693a', '#c8925a', '#93592f'][Math.floor(r() * 4)]; g.fillRect(1, 1, w - 2, w / 1.5 - 2); g.restore(); }
  },
  court: (g, s) => { // 青緑のじゅうたん、金の唐草
    g.fillStyle = '#1d5660'; g.fillRect(0, 0, s, s); const c = s / 4;
    g.strokeStyle = '#d8a850'; g.lineWidth = 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const px = (x + .5) * c, py = (y + .5) * c; g.fillStyle = (x + y) % 2 ? '#173f55' : '#22656a'; g.beginPath(); g.moveTo(px, py - c / 2); g.lineTo(px + c / 2, py); g.lineTo(px, py + c / 2); g.lineTo(px - c / 2, py); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e8c070'; for (let i = 0; i < 8; i++) { g.save(); g.translate(px, py); g.rotate(i * Math.PI / 4); g.beginPath(); g.ellipse(c * .14, 0, c * .1, c * .035, 0, 0, 7); g.fill(); g.restore(); }
    }
  },
  petal: (g, s, r) => { // 開いた本の頁
    g.fillStyle = '#f3e7c6'; g.fillRect(0, 0, s, s); g.fillStyle = '#6a5038';
    for (let y = 30; y < s - 20; y += 30) for (let x = 24; x < s - 30;) { const w = 8 + r() * 30; if (Math.abs(x + w / 2 - s / 2) > 24 && x + w < s - 16) { g.globalAlpha = .34; g.fillRect(x, y, w, 7); } x += w + 9; }
    g.globalAlpha = .7; g.strokeStyle = '#2c6a8c'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s; g.beginPath(); for (let k = 0; k < 4; k++) g.arc(x + k * 24, y, 12, Math.PI, 0); g.stroke(); }
  },
  station: (g, s, r) => { // 羊皮紙の地図
    g.fillStyle = '#dcc48c'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.5; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(i * Math.PI / 8) * s, s / 2 + Math.sin(i * Math.PI / 8) * s); g.stroke(); }
    for (let k = 0; k < 7; k++) { const cx = 60 + r() * (s - 120), cy = 60 + r() * (s - 120); g.fillStyle = ['#9aa86a', '#c08a50', '#b0b878'][k % 3]; g.strokeStyle = '#5a3a20'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, q = 26 + r() * 40; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = '#a0302a'; g.setLineDash([10, 8]); g.lineWidth = 4; g.beginPath(); g.moveTo(20, s * .8); g.bezierCurveTo(s * .3, s * .2, s * .7, s * .9, s - 20, s * .2); g.stroke();
  },
  fair: (g, s) => { // 真ちゅうの子午線の道
    g.fillStyle = '#c99a46'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#d8ac58' : '#b8883a'; g.fillRect(i * s / 16, 0, s / 16, s); g.fillStyle = '#5a3c18'; for (let k = 0; k < 40; k++) g.fillRect(i * s / 16, k * s / 40, k % 5 ? 10 : 22, 2); }
    g.fillStyle = '#7a5420'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc((x + .5) * s / 8, (y + .5) * s / 8, 5, 0, 7); g.fill(); }
  },
  tower: (g, s, r) => { // 積んだ本の表紙
    g.fillStyle = '#3a1c14'; g.fillRect(0, 0, s, s); const c = s / 4;
    for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) {
      const px = x * c + (y % 2) * c / 2, col = LEATHER[Math.floor(r() * 7)]; g.fillStyle = col; g.fillRect(px + 3, y * c + 3, c - 6, c - 6);
      g.strokeStyle = '#e8bc5a'; g.lineWidth = 3; g.strokeRect(px + 14, y * c + 14, c - 28, c - 28); g.beginPath(); g.arc(px + c / 2, y * c + c / 2, 8 + r() * 14, 0, 7); g.stroke();
    }
  },
  cloth: (g, s) => { // 深紅のびろうどと金
    g.fillStyle = '#7a1f36'; g.fillRect(0, 0, s, s); const c = s / 4; g.strokeStyle = '#d8a850'; g.lineWidth = 3;
    for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) { g.fillStyle = '#e8bc60'; g.save(); g.translate(x * c, y * c); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(c * .11, 0, c * .1, c * .04, 0, 0, 7); g.fill(); } g.restore(); g.beginPath(); g.arc(x * c, y * c, c * .5, 0, 7); g.globalAlpha = .35; g.stroke(); g.globalAlpha = 1; }
  },
};
function floorMat(name) {
  const k = FLOOR[name] ? name : 'table', map = cv(512, (g, s) => FLOOR[k](g, s, rng(k.length * 71 + 3)));
  const metal = k === 'fair';
  return phys({ map, bumpMap: map, bumpScale: 1, vertexColors: true, roughness: metal ? .34 : k === 'court' || k === 'cloth' ? .9 : .55, metalness: metal ? .55 : 0, clearcoat: metal || k === 'court' || k === 'cloth' ? 0 : .3 });
}

// まとめて描く道具
function Bag() {
  const parts = new Map();
  return {
    add(mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z);
      (parts.get(mat) || parts.set(mat, []).get(mat)).push(g);
    },
    box(mat, w, h, d, x, y, z, ry, rx, rz) { this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz); },
    into(group, cast = false) { for (const [mat, list] of parts) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; group.add(m); } parts.clear(); },
  };
}
// 場所ごとの棚の主役の色。机は赤、回廊は緑、海と地図の間は青
function tint(x, z, r) {
  const a = Math.atan2(z + 2, x + 2), t = (a < 0 ? a + Math.PI * 2 : a) / Math.PI;
  const zone = Math.hypot(x + 2, z + 2) > 30 ? (t < 1.07 ? 'green' : t < 1.45 ? 'blue' : 'red')
    : z <= -12 || (x >= 4 && z >= 14) ? 'red' : x >= -1 ? 'green' : 'blue';
  return r() < .82 ? SHELF[zone][Math.floor(r() * 3)] : LEATHER[Math.floor(r() * LEATHER.length)];
}
// 棚の本。高さ・色・傾きをばらす
const bookGlow = { value: .3 };
function spines(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.bookGlow = bookGlow;
    sh.fragmentShader = 'uniform float bookGlow;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gilt = step(.25, sampledDiffuseColor.r - sampledDiffuseColor.b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .66, .2), gilt);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * bookGlow * (1. + gilt * .6);');
  };
  mat.customProgramCacheKey = () => 'tosho-spines';
  return mat;
}
function Books(r) {
  const list = [];
  return {
    // (x,z) から (dx,dz) の向きへ len だけ並べる。face は背の向き
    row(x, y, z, dx, dz, len, hmax = 1.1, depth = .5) {
      const ry = Math.atan2(-dz, dx);
      for (let s = 0; s < len;) {
        const w = .13 + r() * .2, h = hmax * (.6 + r() * .4), lean = r() < .09 ? .28 : 0;
        if (r() < .05) { s += .35; continue; }
        const q = s + w / 2 + (lean ? h * .14 : 0);
        list.push([x + dx * q, y + h / 2 - (lean ? .02 : 0), z + dz * q, ry, lean, w * .92, h, depth * (.8 + r() * .2), tint(x, z, r)]);
        s += w + (lean ? h * .28 : .01);
      }
    },
    into(group) {
      const map = cv(128, (g, s) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s); g.fillStyle = '#fff2b0'; for (const y of [14, 22, 100]) g.fillRect(0, y, s, 4); g.fillRect(30, 40, 68, 30); g.fillStyle = '#777'; for (let k = 0; k < 3; k++) g.fillRect(40, 45 + k * 9, 48 - k * 9, 4); });
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), spines(phys({ map, roughness: .62 })), list.length), o = new THREE.Object3D(), c = new THREE.Color();
      o.rotation.order = 'YXZ';
      list.forEach((b, i) => { o.position.set(b[0], b[1], b[2]); o.rotation.set(0, b[3], b[4]); o.scale.set(b[5], b[6], b[7]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(b[8])); });
      im.receiveShadow = true; im.frustumCulled = false; group.add(im);
    },
  };
}
// 道を支える本棚。上の面は床のすぐ下。手前の 2 面に本が入る
function cabinet(bag, books, m, x0, z0, w, d, top, rows = 9) {
  const x1 = x0 + w, z1 = z0 + d, y1 = top - .3, gap = 1.5;
  bag.box(m.dark, w - 1.1, y1 - GROUND, d - 1.1, x0 + w / 2 - .25, (y1 + GROUND) / 2, z0 + d / 2 - .25);
  for (let i = 0, y = y1; i <= rows && y > GROUND - .1; i++, y -= gap) {
    bag.box(m.wood, w + .04, .16, d + .04, x0 + w / 2, y - .08, z0 + d / 2);
    if (i < rows && y - gap > GROUND - .5) { books.row(x0 + .2, y - gap, z1 - .34, 1, 0, w - .4, 1.22); books.row(x1 - .34, y - gap, z0 + .2, 0, 1, d - .7, 1.22); }
  }
  bag.box(edgeMat, w + .1, .07, .07, x0 + w / 2, y1 - .02, z1 + .05); bag.box(edgeMat, .07, .07, d + .1, x1 + .05, y1 - .02, z0 + d / 2);
  for (const y of [y1 - .1, y1 - 1.6, y1 - 3.1]) bag.box(edgeMat, .05, 1.3, .05, x1 + .05, y - .7, z1 + .05);
  for (const [x, z] of [[x0 + .09, z1 - .09], [x1 - .09, z1 - .09], [x1 - .09, z0 + .09]]) { bag.box(m.wood, .18, y1 - GROUND, .18, x, (y1 + GROUND) / 2, z); bag.add(m.gold, new THREE.SphereGeometry(.13, 8, 6), x, y1 - .1, z); }
}
function lamp(bag, m, x, y, z) {
  bag.add(m.gold, new THREE.CylinderGeometry(.22, .28, .1, 14), x, y + .05, z);
  bag.add(m.gold, new THREE.CylinderGeometry(.045, .045, 1, 8), x, y + .55, z);
  bag.add(m.jade, new THREE.SphereGeometry(.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), x, y + 1.02, z);
  bag.add(m.lamp, new THREE.SphereGeometry(.17, 10, 8), x, y + 1.02, z);
}
const ringMat = new THREE.MeshBasicMaterial({ color: '#48e898', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
function lampRing(group, x, y, z, rad) {
  const p = new THREE.Mesh(new THREE.RingGeometry(rad - .28, rad, 40), ringMat); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.userData.fx = true; group.add(p);
}
// 灯の下の光だまり
let poolTex;
function pool(group, x, y, z, rad, color, op = .4) {
  poolTex ||= cv(128, (g, s) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2, rad * 2), new THREE.MeshBasicMaterial({ map: poolTex, color: color || '#ffb850', transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  p.rotation.x = -Math.PI / 2; p.position.set(x, y + .03, z); p.userData.fx = true; group.add(p);
  if (!color) { p.material.userData.op = op; lampPools.push(p.material); }
}

// ---- 紙の海 ----
function cutout(shape) { return new THREE.ExtrudeGeometry(shape, { depth: .07, bevelEnabled: false, curveSegments: 5 }); }
function waveShape(len, h, n) {
  const s = new THREE.Shape(); s.moveTo(0, 0);
  for (let i = 0; i < n; i++) { const a = i * len / n, w = len / n; s.lineTo(a, h * .45); s.quadraticCurveTo(a + w * .55, h * 1.15, a + w * .8, h * .9); s.quadraticCurveTo(a + w * .55, h * .8, a + w * .65, h * .6); s.quadraticCurveTo(a + w * .8, h * .42, a + w, h * .45); }
  s.lineTo(len, 0); return s;
}
function paperShip(m, k = 1) {
  const g = new THREE.Group(), bag = Bag();
  const hull = new THREE.Shape([new THREE.Vector2(-1, .5), new THREE.Vector2(-.6, 0), new THREE.Vector2(.6, 0), new THREE.Vector2(1.1, .55)]);
  bag.add(m.white, new THREE.ExtrudeGeometry(hull, { depth: .5, bevelEnabled: false }), 0, 0, -.25);
  bag.add(m.dark, new THREE.CylinderGeometry(.03, .03, 1.7, 6), 0, 1.3, 0);
  for (const [x, w, h, mat] of [[.05, .85, 1.25, m.white], [-.05, -.75, 1, m.paper]]) bag.add(mat, cutout(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0, h)])), x, .75, -.035);
  bag.box(m.red, .34, .2, .03, .18, 2.1, 0);
  bag.into(g, true); g.scale.setScalar(k); return g;
}
function seaPage(side) { // 立ち上がる頁に描く夜の海
  return cv(1024, (g, s) => {
    const r = rng(side ? 8 : 5), sky = g.createLinearGradient(0, 0, 0, s); sky.addColorStop(0, '#132046'); sky.addColorStop(.55, '#3a5c92'); sky.addColorStop(.7, '#9ab4c8'); g.fillStyle = sky; g.fillRect(0, 0, s, s);
    g.fillStyle = '#fff4d0'; for (let i = 0; i < 150; i++) g.fillRect(r() * s, r() * s * .5, 3, 3);
    if (side) { g.beginPath(); g.arc(s * .62, s * .22, 90, 0, 7); g.fill(); g.fillStyle = '#d8d0b0'; g.beginPath(); g.arc(s * .66, s * .2, 20, 0, 7); g.arc(s * .58, s * .26, 14, 0, 7); g.fill(); }
    else { g.strokeStyle = '#e8f0ff'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { const x = r() * s * .8, y = 80 + r() * 250; g.beginPath(); for (let k = 0; k < 4; k++) g.arc(x + k * 44, y + (k % 2) * 8, 28, Math.PI, 0); g.stroke(); } }
    for (let j = 0; j < 9; j++) { const y = s * (.62 + j * .042); g.fillStyle = `hsl(${205 - j * 3},55%,${44 - j * 3}%)`; g.beginPath(); g.moveTo(0, s); g.lineTo(0, y); for (let x = 0; x <= s; x += 80) g.quadraticCurveTo(x + 50, y - 46, x + 80, y); g.lineTo(s, s); g.fill(); g.strokeStyle = '#e8f4f4'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= s; x += 80) { g.moveTo(x, y); g.quadraticCurveTo(x + 50, y - 46, x + 80, y); } g.stroke(); }
    g.strokeStyle = '#f0e2bc'; g.lineWidth = 44; g.strokeRect(0, 0, s, s);
  });
}
function sea(kit, m) {
  const { group, anim } = kit, bag = Bag();
  // 開いた大きな本の胴: 革の表紙と、重なった頁
  bag.box(m.red, 10, .34, 10.4, -1.4, 3.3, 6.3);
  for (let i = 0; i < 5; i++) bag.box(i % 2 ? m.paper : m.white, 9.3 - i * .12, .09, 9.7 - i * .2, -1.4, 3.52 + i * .09, 6.3);
  bag.box(m.gold, 10.1, .08, .14, -1.4, 3.45, 11.5);
  // 飛び出す波。道の奥は高く、手前は道より低く
  const layer = (z, x, len, y, h, n, mat) => { bag.add(mat, cutout(waveShape(len, h, n)), x, y, z); bag.add(m.foam, cutout(waveShape(len, h * .16, n)), x, y + h * .3, z + .08); };
  layer(2.6, -5.8, 8.6, 3.9, 2.1, 5, m.deepsea); layer(3.5, -5.2, 7.6, 3.9, 1.4, 6, m.sea);
  layer(9.2, -5.9, 8.4, 3.8, .62, 7, m.sea); layer(10.2, -5.4, 8.6, 3.7, .5, 8, m.deepsea);
  bag.into(group, true);
  // 見上げる 2 枚の頁。船に乗ると後ろへ寝て、船の下の海になる
  const pages = new THREE.Group(); pages.position.set(0, 3.75, 1.3); group.add(pages);
  anim.push((t, w) => { const b = w.ball, down = w.checkIndex >= 3 || (b && b.x < -6 && b.z < 3.6); pages.rotation.x += ((down ? -1.56 : 0) - pages.rotation.x) * .06; });
  for (const side of [0, 1]) {
    const geo = new THREE.PlaneGeometry(6, 9, 24, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 3) / 6; p.setZ(i, Math.sin((side ? 1 - u : u) * Math.PI) * .55); }
    geo.computeVertexNormals();
    const map = seaPage(side), page = new THREE.Mesh(geo, phys({ map, emissiveMap: map, emissive: lin('#ffffff'), emissiveIntensity: .25, roughness: .8, side: THREE.DoubleSide }));
    page.position.set(side ? 1.35 : -4.25, 4.5, 0); page.rotation.y = side ? -.34 : .34; pages.add(page);
    const back = new THREE.Mesh(new THREE.BoxGeometry(6.2, 9.3, .2), m.red); back.position.set(side ? 1.25 : -4.15, 4.5, -.7); back.rotation.y = page.rotation.y; pages.add(back);
  }
  const ships = [[-3.6, 4.2, 3.2, .85], [.4, 4.1, 2.95, 1.15], [-1.2, 3.9, 9.7, .6], [-1.3, 4.7, 2.9, 1.9]].map(([x, y, z, k], i) => { const s = paperShip(m, k); s.position.set(x, y, z); group.add(s); return [s, y, i]; });
  anim.push((t) => { for (const [s, y, i] of ships) { s.position.y = y + Math.sin(t * 1.3 + i * 2) * .14; s.rotation.z = Math.sin(t * 1.1 + i) * .09; } });
  // 秘密: 紙のくじらが、ときどき浮かぶ
  const whale = new THREE.Group(), wb = Bag();
  wb.add(m.navy, new THREE.SphereGeometry(.8, 10, 6), 0, 0, 0); wb.add(m.navy, new THREE.ConeGeometry(.45, 1.1, 6), -1.05, .1, 0, 0, 0, Math.PI / 2);
  wb.add(m.navy, new THREE.BoxGeometry(.3, .08, 1), -1.6, .3, 0); for (const s of [-1, 1]) wb.add(m.white, new THREE.SphereGeometry(.09, 8, 6), .55, .25, s * .56);
  wb.into(whale, true); const spout = new THREE.Mesh(new THREE.ConeGeometry(.3, .7, 8, 1, true), m.foam); spout.rotation.x = Math.PI; spout.position.set(.2, 1.1, 0); whale.add(spout); group.add(whale);
  anim.push((t) => { const q = Math.max(0, Math.sin(t * .42)); whale.position.set(-4.3 + Math.sin(t * .21), 2.9 + q * 1.5, 9.4); whale.rotation.z = Math.cos(t * .42) * .25 * (q > 0); spout.visible = q > .9; });
  // 場ちがいのもの: 船にまじって紅茶のカップ
  const cup = new THREE.Group(), cb = Bag();
  cb.add(m.white, new THREE.CylinderGeometry(.5, .32, .6, 18), 0, .3, 0); cb.add(m.red, new THREE.CylinderGeometry(.505, .47, .1, 18), 0, .45, 0);
  cb.add(m.white, new THREE.TorusGeometry(.2, .055, 6, 14), .55, .32, 0); cb.add(flat('#a8602c'), new THREE.CircleGeometry(.45, 18), 0, .61, 0, 0, -Math.PI / 2);
  cb.add(m.white, new THREE.CylinderGeometry(.78, .5, .1, 20), 0, 0, 0);
  cb.into(cup, true); group.add(cup); anim.push((t) => { cup.position.set(.7 + Math.sin(t * .5) * .4, 4.15 + Math.sin(t * 1.7) * .08, 9.8); cup.rotation.y = t * .25; cup.rotation.z = Math.sin(t * 1.4) * .08; });
}

// ---- 地球儀 ----
const globeLight = {};
function globe(kit, m) {
  const { group, anim } = kit, C = [-15.2, 5.4, -8.6], R = 3.5;
  const map = cv(1024, (g, s) => {
    const r = rng(19); g.fillStyle = '#2f6a78'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 16; k++) { const cx = r() * s, cy = s * .2 + r() * s * .6; g.fillStyle = ['#d8b870', '#a8b068', '#c8905a'][k % 3]; g.strokeStyle = '#5a3a20'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, q = 30 + r() * 80; g.lineTo(cx + Math.cos(a) * q * .7, cy + Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = 'rgba(255,236,190,.45)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * s / 16, 0); g.lineTo(i * s / 16, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 8); g.lineTo(s, i * s / 8); g.stroke(); }
  });
  const ball = shade(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 26), phys({ map, roughness: .4, clearcoat: .5, emissiveMap: map, emissive: lin('#ffffff'), emissiveIntensity: .12 }))); ball.position.set(...C);
  globeLight.mat = ball.material;
  const tilt = new THREE.Group(); tilt.position.set(...C); tilt.rotation.z = .4; ball.position.set(0, 0, 0); tilt.add(ball); group.add(tilt);
  anim.push((t) => { ball.rotation.y = t * .09; });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + .25, .11, 8, 64), m.gold); ring.position.set(...C); ring.rotation.set(0, -Math.PI / 4, .4); group.add(ring);
  const bag = Bag();
  bag.add(m.gold, new THREE.CylinderGeometry(.3, .4, C[1] - R - GROUND, 14), C[0], (C[1] - R + GROUND) / 2, C[2]);
  bag.add(m.wood, new THREE.CylinderGeometry(2.6, 3.1, .7, 24), C[0], GROUND + .35, C[2]);
  const soft = cv(128, (g, s) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.4, '#666'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#1870d0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.position.set(...C); aura.scale.setScalar(13); aura.userData.fx = true; group.add(aura);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: soft, color: '#2090f0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(C[0], GROUND + .12, C[2]); spill.userData.fx = true; group.add(spill);
  globeLight.aura = aura.material; globeLight.spill = spill.material;
  // 道を下から支える腕
  for (const [x, y, z] of [[-12.8, 5.25, -4.7], [-15.8, 5.85, -3.7], [-18.7, 6.5, -5], [-20.3, 7, -8]]) {
    const a = new THREE.Vector3(C[0], C[1] - R, C[2]), b = new THREE.Vector3(x, y - .25, z), mid = a.clone().lerp(b, .5); mid.y -= 1.1;
    bag.add(m.gold, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 14, .11, 6), 0, 0, 0);
    bag.add(m.gold, new THREE.CylinderGeometry(.09, .09, y - .2 - GROUND, 8), x, (y - .2 + GROUND) / 2, z);
    bag.add(m.lamp, new THREE.SphereGeometry(.14, 8, 6), x, y - .5, z);
  }
  bag.into(group, true);
}

// ---- 奥の大きな棚と回廊、窓、丸天井 ----
function hall(kit, m, books, r) {
  const { group, anim } = kit, bag = Bag(), C = [-2, -2], R = 40;
  const at = (a, rr = R) => [C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr];
  const A0 = Math.PI * .72, A1 = Math.PI * 1.78, N = 22, da = (A1 - A0) / N;
  for (let i = 0; i < N; i++) {
    const a = A0 + da * (i + .5), [x, z] = at(a), ry = -a - Math.PI / 2, len = da * R, tx = -Math.sin(a), tz = Math.cos(a), win = i % 4 === 2;
    const [bx, bz] = at(a, R + .55); bag.box(m.dark, len + .1, 30, .3, bx, GROUND + 15, bz, ry);
    const [px, pz] = at(a + da / 2, R - .4); bag.box(m.wood, .45, 30, .7, px, GROUND + 15, pz, ry);
    for (let lv = 0; lv < 11; lv++) {
      const y = GROUND + .4 + lv * 2.6, deck = lv % 3 === 0 && lv;
      if (win && lv >= 3 && lv <= 7) continue;
      const [sx, sz] = at(a, deck ? R - .9 : R - .2); bag.box(m.wood, len, deck ? .3 : .16, deck ? 2 : .9, sx, y - .12, sz, ry);
      books.row(x - tx * (len / 2 - .3), y, z - tz * (len / 2 - .3), tx, tz, len - .6, 2.1, .7);
      if (deck) { // 回廊の手すりと灯
        const [hx, hz] = at(a, R - 1.85); bag.box(m.gold, len, .09, .09, hx, y + .95, hz, ry);
        for (let k = -3; k <= 3; k++) bag.box(m.gold, .06, 1, .06, hx + tx * k * len / 7, y + .45, hz + tz * k * len / 7);
        if (i % 3 === 0) { bag.add(m.lamp, new THREE.SphereGeometry(.26, 10, 8), hx, y + 1.35, hz); pool(group, hx, y, hz, 2.2, '#ffa040', .35); }
      }
    }
    if (win) { // 高い丸窓
      const s = new THREE.Shape(); s.moveTo(-2.1, 0); s.lineTo(2.1, 0); s.lineTo(2.1, 8); s.absarc(0, 8, 2.1, 0, Math.PI); s.lineTo(-2.1, 0);
      const [wx, wz] = at(a, R + .3), glass = new THREE.Mesh(new THREE.ShapeGeometry(s, 12), winMat); glass.position.set(wx, GROUND + 8.2, wz); glass.rotation.y = ry; group.add(glass);
      const [fx, fz] = at(a, R + .15);
      for (const k of [-2.15, 0, 2.15]) bag.box(m.wood, .18, k ? 8 : 10, .18, fx + tx * k, GROUND + 8.2 + (k ? 4 : 5), fz + tz * k, ry);
      for (const h of [0, 2.7, 5.4, 8]) bag.box(m.wood, 4.4, .16, .18, fx, GROUND + 8.2 + h, fz, ry);
      bag.add(m.wood, new THREE.TorusGeometry(2.1, .14, 6, 20, Math.PI), fx, GROUND + 16.2, fz, ry);
    }
  }
  bag.into(group);
  // 窓からの光の筋と、床に落ちる窓の形
  for (let i = 2; i < N; i += 4) {
    const a = A0 + da * (i + .5), [x0, z0] = at(a, R - .2), [x1, z1] = at(a, R - 15), [fx, fz] = at(a, R - 11);
    shaft(group, new THREE.Vector3(x0, GROUND + 15, z0), new THREE.Vector3(x1, GROUND, z1), 5);
    patch(group, fx, GROUND + .07, fz, 5.5, 9, Math.PI / 2 - a);
  }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.7, 32, 20), moonMat); group.add(moon);
  anim.push(() => { const [x, z] = at(Math.PI * 1.2, R - .5); moon.position.set(x, -2 + Math.min(1, now.k) * 20 - Math.max(0, now.k - 1) * 30, z); });
}

// ---- 閉館のころの貸出の机のまわり ----
function closing(kit, m, r) {
  const { group, anim } = kit, bag = Bag(), G = GROUND;
  // 高い窓の光が床と本に落ちる
  for (const [x, z] of [[25.5, 11], [28.5, 19], [14, 27.5], [11, 12], [-16, 6]]) patch(group, x, G + .06, z, 4.4, 7);
  patch(group, 20.6, .05, 20, 2.6, 4); patch(group, 6, 4.45, 7.2, 2.8, 4.4); patch(group, -8, 5.05, -7.4, 2.6, 4);
  patch(group, 20, -2.2, 22.06, 3, 4.6, 0, true); patch(group, 6, 1.6, 10.06, 3.2, 4.8, 0, true); patch(group, -6, 2.2, -4.94, 3, 4.6, 0, true);
  for (const [x, z] of [[27, 27], [21, 30], [31, 15]]) shaft(group, new THREE.Vector3(x + 8, 13, z + 8), new THREE.Vector3(x - 5, G, z - 5), 4.5);
  for (const [x, y] of [[16, -1.4], [23.5, -3], [26, -1]]) patch(group, x, y, 22.12, 2.6, 6.5, 0, true);
  // 目録の引き出し棚
  for (const [x, z, ry] of [[24.5, 14, .15], [21.5, 10.5, -.2], [18, 27, 1.5]]) {
    bag.box(m.wood, 3.4, 3, 1.3, x, G + 2.1, z, ry);
    for (const k of [-1.5, 1.5]) bag.box(m.wood, .2, .6, 1.2, x + Math.cos(ry) * k, G + .3, z - Math.sin(ry) * k, ry);
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 4; j++) {
      const u = i * .65, y = G + 1 + j * .7;
      for (const d of [.67, -.67]) {
        const px = x + Math.cos(ry) * u + Math.sin(ry) * d, pz = z - Math.sin(ry) * u + Math.cos(ry) * d;
        bag.box(m.gold, .24, .1, .06, px, y - .1, pz, ry); bag.box(m.paper, .3, .18, .03, px, y + .14, pz, ry);
      }
    }
    lamp(bag, m, x + .8, G + 3.6, z); pool(group, x + .8, G + 3.6, z, 1.6);
  }
  // 返却の手押し車
  for (const y of [1.1, 2.3]) {
    bag.box(m.wood, 3, .14, 1.2, 14.5, G + y, 24.5, .5);
    for (let i = 0; i < 9; i++) { const u = -1.2 + i * .3, h = .6 + r() * .4; bag.box([m.teal, m.red, m.navy, m.green, m.paper][i % 5], .22, h, .8, 14.5 + Math.cos(.5) * u, G + y + h / 2, 24.5 - Math.sin(.5) * u, .5, 0, i === 7 ? .3 : 0); }
  }
  for (const u of [-1.4, 1.4]) { const x = 14.5 + Math.cos(.5) * u, z = 24.5 - Math.sin(.5) * u; bag.box(m.gold, .1, 2.4, 1.1, x, G + 1.6, z, .5); bag.add(m.ink, new THREE.TorusGeometry(.32, .1, 6, 14), x, G + .42, z, .5); }
  bag.into(group);
  // 閉館の鐘。夕暮れのあいだだけ揺れる
  const post = Bag(), bell = new THREE.Group(), bx = 22.8, bz = 15.8;
  post.box(m.wood, .3, 9, .3, bx - 1.1, G + 4.5, bz + 1.1); post.box(m.wood, .3, 9, .3, bx + 1.1, G + 4.5, bz - 1.1);
  post.box(m.wood, 3.5, .35, .35, bx, G + 9, bz, Math.PI / 4); post.into(group);
  const skin = [[0, 1.5], [.45, 1.4], [.65, .9], [.75, .35], [1.1, 0], [.95, -.02]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(skin, 20), phys({ color: '#c08a38', metalness: 1, roughness: .3, side: THREE.DoubleSide })); body.scale.setScalar(1.15); body.position.y = -2.2;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), m.gold); clapper.position.y = -2.3;
  bell.add(body, clapper); bell.position.set(bx, G + 8.8, bz); group.add(bell);
  anim.push((t) => { bell.rotation.z = Math.sin(t * 2.6) * .4 * Math.max(0, 1 - now.k * 2); });
}

// ---- 本の塔と丸天井の骨 ----
function towers(kit, m, r) {
  const { group } = kit, bag = Bag();
  const covers = LEATHER.slice(0, 7).map((c) => flat(c, { roughness: .55 }));
  for (const [x, z, top] of [[-29, -14, 13], [-12, -28, 12], [-32, -22, 17], [-9, -21, 6], [-27, -5, 4], [5, -13, 3], [-31, -36, 15], [12, -3, -1], [13, 6, -3]]) {
    for (let y = GROUND, i = 0; y < top; i++) {
      const h = .45 + r() * .55, w = 1.8 + r() * 1.3, d = w * .72, ry = r() * .9 - .45, ox = x + (r() - .5) * .5, oz = z + (r() - .5) * .5;
      bag.box(covers[(i * 3 + Math.floor(r() * 3)) % 7], w, h, d, ox, y + h / 2, oz, ry);
      bag.box(m.paper, w - .1, h - .16, d + .02, ox, y + h / 2, oz, ry);
      bag.box(m.gold, .12, h + .02, d + .05, ox - Math.cos(ry) * w * .32, y + h / 2, oz + Math.sin(ry) * w * .32, ry);
      y += h;
    }
  }
  // 丸天井の金の骨 (奥の半分だけ)
  const D = [-24, -24], Rd = 14;
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * .75 + i * Math.PI / 6, pts = [];
    for (let k = 0; k <= 10; k++) { const q = k / 10 * Math.PI / 2; pts.push(new THREE.Vector3(D[0] + Math.cos(a) * Rd * Math.cos(q), 9 + Math.sin(q) * Rd * .9, D[1] + Math.sin(a) * Rd * Math.cos(q))); }
    bag.add(m.gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .16, 5), 0, 0, 0);
    bag.add(m.wood, new THREE.CylinderGeometry(.35, .45, 15, 10), pts[0].x, 1.5, pts[0].z);
    bag.add(m.lamp, new THREE.SphereGeometry(.4, 10, 8), pts[0].x, 9.4, pts[0].z);
  }
  bag.add(m.gold, new THREE.TorusGeometry(2.2, .2, 6, 30), D[0], 9 + Rd * .9 - .1, D[1], 0, Math.PI / 2);
  bag.into(group);
}

// ---- 下の閲覧室 ----
function floorBelow(kit, m, r) {
  const { group } = kit, bag = Bag();
  const map = cv(1024, (g, s) => {
    const q = rng(4); g.fillStyle = '#101430'; g.fillRect(0, 0, s, s); const c = s / 8;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (let i = 0; i < 4; i++) { g.fillStyle = ['#222a58', '#2c3064', '#1c2248', '#383060'][Math.floor(q() * 4)]; if ((x + y) % 2) g.fillRect(x * c + i * c / 4, y * c, c / 4 - 2, c - 2); else g.fillRect(x * c, y * c + i * c / 4, c - 2, c / 4 - 2); }
  });
  map.repeat.set(12, 12);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), phys({ map, roughness: .72 })); ground.rotation.x = -Math.PI / 2; ground.position.set(-2, GROUND, -2); ground.receiveShadow = true; group.add(ground);
  const rose = cv(1024, (g, s) => {
    g.translate(s / 2, s / 2); for (const [q, col] of [[500, '#d8a850'], [480, '#22424e'], [400, '#d8a850'], [386, '#6a2430'], [300, '#e8d8b0']]) { g.fillStyle = col; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); }
    for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); g.fillStyle = i % 2 ? '#1f5a5e' : '#8a2430'; g.beginPath(); g.moveTo(0, -(i % 2 ? 250 : 380)); g.lineTo(46, -60); g.lineTo(-46, -60); g.fill(); g.restore(); }
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(12, 64), phys({ map: rose, roughness: .35, clearcoat: .5 })); disc.rotation.x = -Math.PI / 2; disc.position.set(-8, GROUND + .02, 2); group.add(disc);
  // 閲覧の長机と緑の灯
  for (const [x, z, ry] of [[-13, 9, .5], [-7, 15, .5], [3, 25, 0], [14, 9, 1.57], [-21, 4, 1.1], [1, -4, .2], [20, 29, 0], [8, 0, 1.2], [-25, 12, .8]]) {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    bag.box(m.oak, 5.4, .24, 2.2, x, GROUND + 1.9, z, ry);
    for (const u of [-2.4, 2.4]) for (const v of [-.8, .8]) bag.box(m.wood, .22, 1.8, .22, x + u * cs + v * sn, GROUND + .9, z - u * sn + v * cs);
    for (const u of [-1.4, 1.4]) { lamp(bag, m, x + u * cs, GROUND + 2.02, z - u * sn); pool(group, x + u * cs, GROUND + 2.03, z - u * sn, 1.5, undefined, .55); pool(group, x + u * cs, GROUND + .09, z - u * sn, 2.8, undefined, .5); lampRing(group, x + u * cs, GROUND + .1, z - u * sn, 2.3); }
    bag.box(m.paper, 1, .1, .7, x + .2 * sn, GROUND + 2.08, z + .2 * cs, ry + .3);
    for (const u of [-1.7, 1.7]) { const px = x + u * cs + 1.9 * sn, pz = z - u * sn + 1.9 * cs; bag.box(m.red, 1, .16, 1, px, GROUND + 1.05, pz, ry); bag.box(m.wood, 1, 1.4, .14, px + .5 * sn, GROUND + 1.8, pz + .5 * cs, ry); bag.box(m.wood, .8, 1, .8, px, GROUND + .5, pz, ry); }
    pool(group, x, GROUND + .03, z, 4.5, '#c07030', .35);
  }
  bag.into(group);
}

// ---- 道のまわりの小道具と秘密 ----
function props(kit, m, r) {
  const { group, anim, world } = kit, bag = Bag();
  // 貸出の机: 灯、返却の札、積んだ本、呼び鈴
  lamp(bag, m, 22.4, 0, 18.4); pool(group, 22.4, 0, 18.8, 2.4);
  lamp(bag, m, 16.3, 0, 22.6); pool(group, 16.6, 0, 22.2, 2);
  for (let i = 0, y = 0; i < 4; i++) { const h = .22 + r() * .12; bag.box([m.teal, m.red, m.navy, m.green][i], 1.3 - i * .1, h, .9, 23.6, y + h / 2, 21 + i * .03, r() * .5); y += h; }
  bag.add(m.gold, new THREE.SphereGeometry(.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 23.6, .05, 19.4); bag.add(m.gold, new THREE.SphereGeometry(.08, 8, 6), 23.6, .38, 19.4);
  bag.box(m.wood, 1.7, 1, .12, 20.6, .5, 17.7); bag.box(m.paper, 1.4, .7, .04, 20.6, .55, 17.78);
  // 秘密: ろうそくで豆本を読むねずみ
  bag.box(m.wood, 1.6, .16, 1.6, 4.6, .6, 23.1); bag.box(m.wood, .2, 6.6, .2, 4.6, -2.8, 23.1);
  const fur = flat('#a89888', { roughness: .9 });
  bag.add(fur, new THREE.SphereGeometry(.28, 10, 8), 4.3, 1, 23); bag.add(fur, new THREE.SphereGeometry(.19, 10, 8), 4.4, 1.32, 23);
  for (const s of [-.14, .14]) bag.add(flat('#e8a0a0'), new THREE.SphereGeometry(.09, 8, 6), 4.38, 1.5, 23 + s);
  bag.box(m.teal, .08, .26, .5, 4.74, 1.02, 23, 0, 0, -.5); bag.box(m.paper, .06, .22, .44, 4.7, 1.03, 23, 0, 0, -.5);
  bag.add(m.white, new THREE.CylinderGeometry(.06, .06, .34, 8), 5.1, .85, 23.3); bag.add(m.flame, new THREE.SphereGeometry(.07, 8, 6), 5.1, 1.08, 23.3); pool(group, 4.7, .7, 23.1, 1.2);
  // はしごの道: レールと、掛かる長いはしご
  for (const s of [-1.25, 1.25]) {
    const a = new THREE.Vector3(6.5 + s, 1.2, 16.1), b = new THREE.Vector3(6.5 + s, 4.2, 11.1), d = b.clone().sub(a);
    bag.add(m.oak, new THREE.BoxGeometry(.16, .24, d.length()), 6.5 + s, 2.35, 13.6, 0, Math.atan2(d.y, -d.z));
  }
  for (let i = 1; i < 14; i++) bag.box(m.oak, 2.5, .09, .2, 6.5, 1.2 + i * 3 / 14 - .35, 16.1 - i * 5 / 14);
  // 月の回廊の灯と地球の小物
  lamp(bag, m, 9.4, 4.4, 4.6); lamp(bag, m, 2.6, 4.4, 4.4); pool(group, 8.6, 4.4, 5, 2.4); pool(group, 3, 4.4, 5, 2);
  for (let i = 0; i < 3; i++) bag.box([m.navy, m.red, m.green][i], 1.1, .24, .8, 9.5, 4.52 + i * .24, 9.2, i * .3);
  // 地図の間: 巻いた地図と望遠鏡
  for (let i = 0; i < 5; i++) bag.add(m.paper, new THREE.CylinderGeometry(.14, .14, 2, 8), -3.5, 5.15 + (i > 2 ? .26 : 0), -9 + (i % 3) * .3 + (i > 2 ? .15 : 0), .3, 0, Math.PI / 2);
  bag.add(m.gold, new THREE.CylinderGeometry(.14, .22, 1.8, 12), -10.6, 6.3, -10.2, .7, 0, 1.1); bag.add(m.wood, new THREE.CylinderGeometry(.05, .05, 1.3, 6), -10.6, 5.65, -10.2);
  lamp(bag, m, -4.4, 5, -5.4); pool(group, -5.4, 5, -6, 2.6);
  // 丸屋根の下とあるべき棚
  lamp(bag, m, -22.5, 7.2, -15.4); lamp(bag, m, -17.4, 7.2, -10.6); pool(group, -21, 7.2, -14, 3);
  lamp(bag, m, -23.3, 8.7, -20); lamp(bag, m, -16.7, 8.7, -27); pool(group, -20, 8.7, -23, 3.5);
  // いちばん上の棚: 1 冊ぶんだけ空いた隙間
  const top = Books(r);
  bag.box(m.wood, 9, .3, 1.1, -26.4, 11.22, -30.6); bag.box(m.wood, 9, .24, 1.1, -26.4, 13.3, -30.6); bag.box(m.dark, 9, 2.2, .12, -26.4, 12.3, -31.2);
  for (const x of [-30.9, -21.9]) bag.box(m.wood, .26, 2.4, 1.1, x, 12.3, -30.6);
  top.row(-30.7, 11.38, -30.6, 1, 0, 3.7, 1.7, .8); top.row(-25.8, 11.38, -30.6, 1, 0, 3.7, 1.7, .8); top.into(group);
  bag.into(group, true);
  // 返す 1 冊 (ゴールで隙間へ飛んでいく)
  const book = new THREE.Group(), bb = Bag(); bb.box(m.red, .5, 1.5, .9, 0, 0, 0); bb.box(m.paper, .4, 1.36, .93, .02, 0, .02); bb.box(m.gold, .52, .12, .92, 0, .45, 0); bb.box(m.gold, .52, .12, .92, 0, -.45, 0); bb.into(book, true); group.add(book);
  let t0 = null;
  anim.push((t, w) => {
    if (w.checkIndex < 5) t0 = null; else if (w.state === 'clear' || w.state === 'won' || w.cleared) t0 ??= t;
    const q = t0 === null ? 0 : Math.min(1, (t - t0) / 1.6), e = q * q * (3 - 2 * q), hover = 1 - e;
    book.position.set(-28.6 + 2.2 * e, 12.5 + .2 * Math.sin(t * 1.6) * hover - .35 * e, -28.6 - 2 * e); book.rotation.y = t * .9 * hover + Math.PI / 2 * 0 ; book.rotation.z = .25 * hover;
  });
  // 秘密: 回廊のわきで眠るねこ (玉が近づくと顔を上げる)
  const cat = new THREE.Group(), cbg = Bag(), head = new THREE.Group(), hb = Bag(), tabby = flat('#c8854a', { roughness: .95 });
  cbg.add(tabby, new THREE.SphereGeometry(.62, 14, 10), 0, .3, 0); cbg.add(tabby, new THREE.TorusGeometry(.6, .13, 6, 18, 4), 0, .14, .06, 0, Math.PI / 2);
  cbg.into(cat, true); hb.add(tabby, new THREE.SphereGeometry(.34, 12, 10), 0, 0, 0);
  for (const s of [-.2, .2]) { hb.add(tabby, new THREE.ConeGeometry(.12, .24, 4), s, .33, 0); hb.add(m.ink, new THREE.BoxGeometry(.13, .025, .02), s * .65, .02, .33); }
  hb.into(head, true); head.position.set(.45, .45, .35); cat.add(head); cat.position.set(10.1, 4.4, 7); group.add(cat);
  bag.box(m.red, 1.9, .26, 1.9, 10.1, 4.27, 7); bag.box(m.wood, .24, 10, .24, 10.1, -.8, 7); bag.into(group, true);
  anim.push((t, w) => { const near = w.ball && Math.hypot(w.ball.x - 9, w.ball.z - 7) < 4.5 && w.ball.y > 3; head.position.y += ((near ? .82 : .45 + Math.sin(t * 1.5) * .02) - head.position.y) * .1; head.rotation.y = near ? -1.2 : .3; });
  // 秘密: ひとつだけ逆さまで光る本
  const odd = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.5, .6), glow('#7ae0d0', '#30d0c0', 1.4)); odd.position.set(-2 + Math.cos(Math.PI * 1.3705) * 38.8, 8.2, -2 + Math.sin(Math.PI * 1.3705) * 38.8); odd.rotation.set(0, -Math.PI * 1.3705 - Math.PI / 2, Math.PI + .2); group.add(odd);
  anim.push((t) => { odd.position.y = 9 + Math.sin(t * .9) * .4; });
  // 宙をゆく頁
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(.5, .66), phys({ color: '#f6ecd0', side: THREE.DoubleSide, roughness: .8, emissive: lin('#504020') }), 60), o = new THREE.Object3D(), P = [];
  for (let i = 0; i < 60; i++) P.push([-28 + r() * 44, r() * 14, -28 + r() * 40, r() * 7]);
  leaves.frustumCulled = false; group.add(leaves);
  anim.push((t) => { P.forEach(([x, y, z, f], i) => { const back = x + z < 4; o.position.set(x + Math.sin(t * .3 + f) * 2, (back ? 9 : -3) + y * (back ? .7 : .3) + Math.sin(t * .7 + f) * .7, z + Math.cos(t * .27 + f) * 2); o.rotation.set(t * .5 + f, t * .3 + f, Math.sin(t + f) * .8); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); }); leaves.instanceMatrix.needsUpdate = true; });
}

// ---- 朝の丸天井と、本から飛び立つ紙の鳥と帆船 ----
const end = { low: 0, far: 0, mat: null };
function finale(kit, m) {
  const { group, anim } = kit;
  const map = lightTex(2048, 512, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#ffffff'); q.addColorStop(.45, '#b4e0fc'); q.addColorStop(.72, '#d8ecff'); q.addColorStop(.86, '#f8c4d8'); q.addColorStop(1, '#98688c'); g.fillStyle = q; g.fillRect(0, 0, 2048, 512);
    for (let i = 0; i < 32; i++) {
      const x = i * 2048 / 32, w = 2048 / 32;
      g.fillStyle = '#c89450'; g.fillRect(x - 5, 30, 10, 482);
      g.fillStyle = '#fffaf0'; g.strokeStyle = '#b07c48'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 14, 482); g.lineTo(x + 14, 440); g.arc(x + w / 2, 440, w / 2 - 14, Math.PI, 0); g.lineTo(x + w - 14, 482); g.closePath(); g.fill(); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(x + w / 2, 422); g.lineTo(x + w / 2, 482); g.moveTo(x + 14, 458); g.lineTo(x + w - 14, 458); g.stroke();
      g.strokeStyle = 'rgba(176,124,72,.7)'; for (const [y, h] of [[310, 66], [222, 58], [146, 46], [86, 34]]) { g.strokeRect(x + 12, y, w - 24, h); g.beginPath(); g.arc(x + w / 2, y + h / 2, 8, 0, 7); g.stroke(); }
    }
    g.fillStyle = '#c89450'; for (const [y, h] of [[30, 12], [140, 8], [210, 6], [296, 10], [390, 14], [490, 22]]) g.fillRect(0, y, 2048, h);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 2048, 30);
  });
  map.colorSpace = THREE.SRGBColorSpace;
  end.mat = new THREE.MeshBasicMaterial({ map, fog: false, transparent: true, opacity: 0 });
  const shell = new THREE.SphereGeometry(34.6, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(-1, 1, 1); // 内側を表にする (AO の深度は表の面だけ)
  shell.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; });
  const dome = new THREE.Mesh(shell, end.mat);
  dome.scale.y = .55; dome.position.set(-2, 17.5, -2); group.add(dome);
  const G = new THREE.Vector3(-26.5, 11.45, -28.5), top = new THREE.Vector3(-20, 25.5, -22);
  const beam = additive(shaftTex); beam.opacity = 0;
  for (const [u, w] of [[-3, 4], [.5, 6], [4, 3.5]]) shaft(group, new THREE.Vector3(top.x + u, top.y, top.z - u), new THREE.Vector3(G.x + u * .25, G.y, G.z - u * .25), w, beam);
  const haloTex = cv(128, (g, s) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: '#fff0d8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.position.set(-22, 26, -24); halo.scale.setScalar(14); halo.userData.fx = true; group.add(halo);
  // 光の中のほこり
  const r = rng(77), pos = new Float32Array(360 * 3), seed = [];
  for (let i = 0; i < 360; i++) seed.push([r(), r() * 6.283, Math.sqrt(r()) * 6]);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#fff4d8', size: 3, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  motes.frustumCulled = false; motes.userData.fx = true; group.add(motes);
  // 紙の鳥。左右の羽を打つ
  const paper = phys({ color: '#fffaf2', roughness: .8, side: THREE.DoubleSide, emissive: lin('#c8a8b0'), emissiveIntensity: .6 });
  const N = 34, wings = [-1, 1].map((s) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.25, 0, 0, .45, s * 1.1, .1, -.3], 3)); geo.computeVertexNormals();
    const w = new THREE.InstancedMesh(geo, paper, N); w.frustumCulled = false; group.add(w); return [w, s];
  });
  const ships = [0, 1, 2].map((i) => { const s = paperShip(m, 2.1 - i * .3); group.add(s); return s; });
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  const along = (u, k) => {
    const v = o.position.lerpVectors(G, top, u), side = Math.sin(k * 2.4 + u * 2) * (1.5 + u * 10);
    v.x += side * .7 + Math.cos(k * 5) * u; v.z += -side * .7 + Math.cos(k * 5) * u; v.y += Math.sin(u * 3.14) * 1.5 * Math.sin(k);
  };
  anim.push((t, w) => {
    const on = w.checkIndex >= 5, many = w.done;
    for (const [mesh, s] of wings) {
      mesh.visible = on;
      for (let i = 0; i < N; i++) {
        const u = (t * .09 + i * .618) % 1; along(u, i); o.rotation.set(-.35, Math.PI / 4 + Math.sin(i) * .5, s * (.25 + Math.sin(t * 9 + i) * .6));
        o.scale.setScalar(many || i % 4 === 0 ? Math.min(1, u * 6, (1 - u) * 4) * (.9 + (i % 5) * .2) : 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    ships.forEach((s, i) => { const u = (t * .045 + .25 + i * .3) % 1; along(u, i * 2 + 1); s.visible = many; s.position.copy(o.position); s.rotation.set(0, Math.PI / 4, Math.sin(t * 1.4 + i) * .2 - .15); });
    motes.visible = on;
    for (let i = 0; i < 360; i++) { const [h, a, d] = seed[i], u = (h + t * .02) % 1; pos.set([G.x - u * 4 + Math.cos(a + t * .1) * d, G.y + u * 14, G.z - u * 4 + Math.sin(a + t * .1) * d], i * 3); }
    dg.attributes.position.needsUpdate = true;
    beam.color.copy(shaftMat.color); beam.opacity = .2 * end.low + (on ? .05 : 0); halo.material.opacity = .65 * end.low; end.mat.opacity = Math.min(1, end.low * 1.6); if (end.mat.transparent !== end.mat.opacity < 1) { end.mat.transparent = !end.mat.transparent; end.mat.depthWrite = !end.mat.transparent; end.mat.needsUpdate = true; } dome.visible = end.low > .02;
  });
}

// ---- 乗り物と仕掛け ----
function rimGates(g, m, mat, anim, h) {
  for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
    const leaf = new THREE.Group(), bag = Bag(), w = (x ? m.hd : m.hw) * 2;
    bag.box(mat, x ? .09 : w, .09, x ? w : .09, 0, h, 0);
    for (let i = 0; i < 5; i++) { const u = (i / 4 - .5) * (w - .12); bag.box(mat, .07, h, .07, x ? 0 : u, h / 2, x ? u : 0); }
    bag.into(leaf); leaf.position.set(x * (m.hw - .05), 0, z * (m.hd - .05)); g.add(leaf);
    let k = 1; anim.push(() => { k += ((m.open.includes(s) ? .04 : 1) - k) * .25; leaf.scale.y = k; });
  }
}
function vehicle(m, kit) {
  const mm = mats(), { anim } = kit, o = new THREE.Group(), bag = Bag(), W = m.hw * 2, D = m.hd * 2;
  if (m.skin === 'ladder') { // 走る木の台車。本の背の色の車輪
    bag.box(mm.oak, W, .2, D, 0, -.1, 0); bag.box(mm.red, W * .8, .014, D * .8, 0, .004, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { bag.add(mm.gold, new THREE.CylinderGeometry(.3, .3, .14, 16), sx * 1.25, -.3, sz * .62, 0, 0, Math.PI / 2); bag.box(mm.wood, .28, .12, .12, sx * 1.1, -.24, sz * .62); }
    rimGates(o, m, mm.gold, anim, .5);
  } else if (m.skin === 'ship') { // 紙の船
    bag.box(mm.paper, W, .14, D, 0, -.07, 0);
    for (const s of [-1, 1]) {
      const side = new THREE.Shape([new THREE.Vector2(-m.hd - .55, .2), new THREE.Vector2(-m.hd + .1, -.75), new THREE.Vector2(m.hd - .1, -.75), new THREE.Vector2(m.hd + .55, .2)]);
      bag.add(mm.white, cutout(side), s * (m.hw + .04) - .035, 0, 0, Math.PI / 2);
      bag.box(mm.red, .04, .1, D + .7, s * (m.hw + .09), -.14, 0);
    }
    bag.add(mm.dark, new THREE.CylinderGeometry(.05, .05, 2.8, 8), -m.hw - .22, 1.3, 0);
    bag.add(mm.white, cutout(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.25, 0), new THREE.Vector2(0, 1.9)])), -m.hw - .22, .7, 0, Math.PI / 2);
    bag.add(mm.paper, cutout(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-1, 0), new THREE.Vector2(0, 1.5)])), -m.hw - .22, .7, 0, Math.PI / 2);
    bag.box(mm.red, .03, .25, .5, -m.hw - .22, 2.75, -.28);
    rimGates(o, m, mm.gold, anim, .42);
  } else { // 本を積んだ昇降台
    bag.box(mm.red, W, .22, D, 0, -.11, 0); bag.box(mm.paper, W - .1, .16, D + .04, 0, -.11, 0); bag.box(mm.gold, W * .7, .014, D * .7, 0, .006, 0);
    for (let i = 0; i < 4; i++) { const h = .3, y = -.22 - i * h - h / 2; bag.box([mm.navy, mm.teal, mm.green, mm.red][i], W - .25 - i * .12, h, D - .3, 0, y, 0, (i % 2 ? .18 : -.14)); bag.box(mm.paper, W - .34 - i * .12, h - .1, D - .27, 0, y, 0, (i % 2 ? .18 : -.14)); }
    bag.add(mm.gold, new THREE.CylinderGeometry(.12, .12, 5, 10), 0, -3.9, 0);
    rimGates(o, m, mm.gold, anim, .5);
  }
  bag.into(o, true);
  anim.push(() => o.position.set(m.px, m.py, m.pz));
  return o;
}
function bigBook(m, kit) { // 開いた本。打つと 2 枚の表紙が閉じて、玉を奥へはじく
  const mm = mats(), { anim, L } = kit, o = new THREE.Group(), bag = Bag();
  bag.box(mm.navy, 3.7, .03, 2.5, 0, .006, 0);
  for (const s of [-1, 1]) { bag.box(mm.white, 1.66, .02, 2.26, s * .86, .025, 0); for (let i = 0; i < 6; i++) bag.box(mm.ink, 1.2, .006, .05, s * .86, .038, -.8 + i * .32); }
  bag.into(o);
  const flaps = [-1, 1].map((s) => {
    const f = new THREE.Group(), fb = Bag(); fb.box(mm.navy, 1.5, .12, 2.5, s * .75, 0, 0); fb.box(mm.paper, 1.42, .08, 2.4, s * .73, .09, 0); fb.box(mm.gold, 1, .02, 1.6, s * .75, -.07, 0); fb.into(f, true);
    f.position.set(s * 1.55, .04, 0); o.add(f); return [f, s];
  });
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, -1.05], [.5, -.45], [.18, -.45], [.18, .1], [-.18, .1], [-.18, -.45], [-.5, -.45]].map(([x, z]) => new THREE.Vector2(x, -z)))), glow('#ffd060', '#ff9a20', 1.6));
  arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, .05, 0); o.add(arrow);
  o.position.set(m.x, m.y, m.z);
  anim.push((t, w) => {
    const a = w.t - m.hit; let q = .2 + Math.sin(t * 2) * .05;
    if (a >= 0 && a < .2) q = .2 + 1.9 * (a / .2); else if (a >= .2 && a < 1.6) q = 2.1 - 1.9 * ((a - .2) / 1.4);
    for (const [f, s] of flaps) f.rotation.z = s * q * (s > 0 ? 1 : 1);
  });
  return o;
}
function obstacle(m, kit) {
  const mm = mats(), o = new THREE.Group(), bag = Bag(), r = m.r, h = m.tall;
  if (m.skin === 'inkwell') { bag.add(mm.navy, new THREE.CylinderGeometry(r, r * 1.08, h * .7, 16), 0, h * .35, 0); bag.add(mm.gold, new THREE.CylinderGeometry(r * .55, r * .55, .12, 14), 0, h * .76, 0); bag.add(mm.white, new THREE.ConeGeometry(.14, 1.1, 4), .1, h * 1.4, 0, 0, 0, -.35); }
  else if (m.skin === 'stamp') { bag.add(mm.wood, new THREE.CylinderGeometry(r, r, .2, 16), 0, .1, 0); bag.add(mm.gold, new THREE.CylinderGeometry(r * .5, r * .5, .12, 12), 0, .26, 0); bag.add(mm.wood, new THREE.SphereGeometry(r * .75, 14, 10), 0, h * .8, 0); bag.add(mm.wood, new THREE.CylinderGeometry(.09, .13, h * .5, 10), 0, h * .5, 0); }
  else if (m.skin === 'smallglobe') { bag.add(mm.wood, new THREE.CylinderGeometry(r * .7, r, .14, 14), 0, .07, 0); bag.add(mm.gold, new THREE.CylinderGeometry(.05, .05, .3, 8), 0, .25, 0); bag.add(mm.sea, new THREE.SphereGeometry(r, 16, 12), 0, h * .72, 0); bag.add(mm.gold, new THREE.TorusGeometry(r * 1.05, .035, 6, 24), 0, h * .72, 0, .8); }
  else { // 返却の本を運ぶ手押し車
    bag.box(mm.oak, .62, .1, .62, 0, .2, 0); for (let i = 0; i < 3; i++) bag.box([mm.red, mm.teal, mm.navy][i], .5 - i * .05, .14, .46, 0, .32 + i * .14, 0, i * .35); for (const s of [-1, 1]) for (const q of [-1, 1]) bag.add(mm.gold, new THREE.SphereGeometry(.1, 8, 6), s * .24, .1, q * .24);
  }
  bag.into(o, true);
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < .5 ? Math.sin(a * 30) * Math.exp(-a * 8) * .25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
}

export default {
  ground: GROUND,
  dust: [.16, .09, '#ffd8a0'],
  floor: Object.fromEntries(['table', 'slide', 'parlor', 'court', 'petal', 'station', 'fair', 'tower', 'cloth'].map((k) => [k, ['#ffffff', '#f4eee4']])),
  rail: { color: '#e0ab4a', metalness: 1, roughness: .28 },
  trim: { color: '#f0c060', metalness: 1, roughness: .25, emissive: '#6a4410' },
  skirt: .38,
  mat: (name) => name === 'page' ? floorMat('petal') : floorMat(name === 'main' ? 'table' : name),
  side(name) {
    const col = { table: '#5a2e18', slide: '#4a1e22', parlor: '#6a3c1e', court: '#c89a48', petal: '#e8d8b0', station: '#7a5228', fair: '#a87830', tower: '#5a2e18', cloth: '#c89a48' }[name] || '#5a3420';
    return phys({ color: col, roughness: .5, metalness: name === 'fair' || name === 'court' ? .6 : 0, side: THREE.DoubleSide });
  },
  mover(m, kit) {
    if (m.type === 'cage') return vehicle(m, kit);
    if (m.type === 'striker') return bigBook(m, kit);
    if (m.type === 'bump' || m.type === 'slider') return obstacle(m, kit);
    return null;
  },
  goal(G, kit) {
    const o = new THREE.Group(), mm = mats(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, bag = Bag();
    bag.box(mm.gold, .12, .09, 2.96, cx + .1, G.h + .04, cz);
    const book = new THREE.Group(); o.add(book); bag.into(book);
    const page = floorMat('petal').clone(); page.side = THREE.DoubleSide;
    // 締めでは本が大きくなって棚の縁の上に開く
    kit.anim.push(() => { const k = 1 + end.low * .9; book.scale.setScalar(k); book.position.set(cx * (1 - k), G.h * (1 - k) + end.low * 1.1, cz * (1 - k)); });
    for (const s of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(1.7, 2.76, 12, 1), p = geo.attributes.position, n = p.count;
      for (let i = 0; i < n; i++) { const u = (p.getX(i) * s + .85) / 1.7; p.setZ(i, Math.sin(Math.min(1, u * 1.6) * Math.PI) * .07); }
      geo.computeVertexNormals(); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3));
      const q = new THREE.Mesh(geo, page); q.rotation.x = -Math.PI / 2; q.position.set(s * .85, 0, 0); q.receiveShadow = true;
      // のどを軸に開く
      const hinge = new THREE.Group(); hinge.position.set(cx + .1 + s * .02, G.h + .055, cz); hinge.add(q); book.add(hinge);
      const cover = new THREE.Mesh(new THREE.BoxGeometry(1.84, .05, 2.96), mm.red); cover.position.set(s * .92, -.03, 0); hinge.add(cover);
      kit.anim.push(() => { hinge.rotation.z = s * end.low * .34; });
    }
    const gold = glow('#ffb020', '#ff7a10', 1.3);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, .17, 10, 56), gold); ring.rotation.x = Math.PI / 2; ring.position.set(cx, G.h + .2, cz); o.add(ring);
    pool(o, cx, G.h + .13, cz, 2.6, '#ff9020', .28);
    return o;
  },
  build(kit) {
    lampPools.length = 0;
    const m = mats(), r = rng(907), bag = Bag(), books = Books(r);
    // 道そのものが家具: 床の下は本棚
    cabinet(bag, books, m, 16, 18, 7, 4, 0); cabinet(bag, books, m, 4, 17, 5, 5, 1.4); cabinet(bag, books, m, 2, 4, 7, 6, 4.4);
    cabinet(bag, books, m, -11, -10, 7, 5, 5); cabinet(bag, books, m, -23, -16, 6, 6, 7.2); cabinet(bag, books, m, -24, -28, 8, 9, 8.7);
    cabinet(bag, books, m, -28, -30, 7, 3, 11.4); cabinet(bag, books, m, -9, 5, 3, 3, 4.4);
    // 階段の下: 段に合わせて短くなる本棚
    for (let i = 0; i < 7; i++) {
      const x = 9 + i, top = 1.4 * (1 - (i + 1) / 7) - .22;
      bag.box(m.dark, 1, top - GROUND, 2.2, x + .5, (top + GROUND) / 2, 20.3);
      for (let y = top; y > GROUND + .5; y -= 1.5) { bag.box(m.wood, 1.02, .16, 3, x + .5, y - .08, 20.5); books.row(x + .08, y - 1.5, 21.66, 1, 0, .84, 1.22); }
      bag.box(m.wood, .1, top - GROUND, 3, x, (top + GROUND) / 2, 20.5);
    }
    bag.into(kit.group, true);
    sea(kit, m); globe(kit, m); hall(kit, m, books, r); towers(kit, m, r); floorBelow(kit, m, r); props(kit, m, r); closing(kit, m, r); finale(kit, m);
    books.into(kit.group);
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#171430'); q.addColorStop(.6, '#2a1c38'); q.addColorStop(1, '#120c16'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const r = rng(5); g.fillStyle = 'rgba(255,238,200,.6)'; for (let i = 0; i < 90; i++) g.fillRect(r() * W, r() * H * .6, 2, 2);
  },
  mood(t, w, env) {
    const b = w.ball; if (!b) return;
    // 進み具合: 机から回廊までが夕暮れ→月夜、丸屋根から先が夜明け
    const ci = w.checkIndex, target = ci >= 4 ? 2 : ci >= 1 ? 1 : ci >= 0 ? .55 : 0;
    now.k += (target - now.k) * Math.min(1, (env.dt || .016) * .8);
    if (w.t < .3) now.k = target;
    const i = Math.min(1, Math.floor(now.k)), f = Math.min(1, now.k - i), A = SKY[i], B = SKY[i + 1], mix = (a, b) => a + (b - a) * f;
    if (env.sun) { env.sun.color.lerpColors(A.sun, B.sun, f); env.sun.intensity = mix(A.sunI, B.sunI); }
    if (env.fill) { env.fill.color.lerpColors(A.up, B.up, f); env.fill.groundColor.lerpColors(A.down, B.down, f); env.fill.intensity = mix(A.fill, B.fill); }
    if (env.scene) env.scene.environmentIntensity = .65;
    if (env.rim) env.rim.color.lerpColors(A.rim, B.rim, f);
    if (env.haze) { env.haze.color.lerpColors(A.haze, B.haze, f); env.haze.near = 16; env.haze.far = 78 + 60 * end.low; }
    if (env.bloom) env.bloom.strength = mix(A.bloom, B.bloom);
    if (env.dust?.material?.color) env.dust.material.color.lerpColors(A.dust, B.dust, f);
    const map = glass[Math.round(now.k)]; if (winMat.map !== map) { winMat.needsUpdate = !winMat.map; winMat.map = map; }
    winMat.color.lerpColors(A.win, B.win, f).lerp(WHITE, .5);
    shaftMat.color.lerpColors(A.shaft, B.shaft, f); shaftMat.opacity = mix(A.shaftI, B.shaftI);
    patchMat.color.copy(shaftMat.color); patchMat.opacity = shaftMat.opacity * (1.9 - now.k * .3);
    const night = Math.max(0, 1 - Math.abs(now.k - 1) * 1.6), dusk = Math.max(0, 1 - now.k * 1.5);
    for (const p of lampPools) { p.color.lerpColors(A.lamp, B.lamp, f); p.opacity = p.userData.op * (1 + night * .7); }
    ringMat.opacity = .42 * night; edgeMat.emissiveIntensity = 1.1 * night;
    bookGlow.value = .14 + .22 * dusk + .1 * night;
    if (globeLight.mat) { globeLight.mat.emissiveIntensity = .12 + .75 * night; globeLight.aura.opacity = .85 * night; globeLight.spill.opacity = night; }
    M?.jade.emissive.lerpColors(A.lamp, B.lamp, f);
    // 見せ場では引いて見せる
    const cam = env.camera; if (!cam) return;
    const onSea = b.x > -9 && b.x < 3 && b.y > 4 && b.z < 8 && b.z > -6, onGlobe = b.x < -10 && b.z > -12 && b.z < 0 && b.y > 4.6 && b.y < 7.3, top = b.y > 8.4;
    const fov = top ? 41 : onSea ? 40 : onGlobe ? 36 : 32;
    cam.userData.f = (cam.userData.f || 32) + (fov - (cam.userData.f || 32)) * Math.min(1, (env.dt || .016) * 1.4);
    cam.fov = cam.userData.f; cam.updateProjectionMatrix();
    // 締め: 低い所から丸天井を見上げる
    end.low += ((w.done && ci >= 5 ? 1 : 0) - end.low) * Math.min(1, (env.dt || .016) * 1.1);
    if (w.t < .3) end.low = 0;
    const low = end.low;
    if (low > .002 || end.far) {
      const k = Math.max(1, Math.min(1.45, .95 / cam.aspect)), d = 25 * k, base = (cam.userData.d ??= cam.far - 110);
      if (low > .002) {
        cam.position.set(1, .98 - .72 * low, 1).setLength(base + (d - base) * low).applyAxisAngle(UP, Math.atan2(Math.sin(w.yaw || 0), Math.cos(w.yaw || 0)) * low); cam.lookAt(0, 6.4 * low, 0);
        cam.near = 1; cam.far = 220; end.far = 1;
      } else { cam.position.set(1, .98, 1).setLength(base); cam.lookAt(0, 0, 0); cam.near = Math.max(1, base - 45); cam.far = base + 110; end.far = 0; cam.userData.d = undefined; }
      cam.updateProjectionMatrix();
    }
  },
};
