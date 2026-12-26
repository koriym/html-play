// 16 世紀ペルシアの細密画の本のような見た目。平らで澄んだ色、細い墨の輪郭、金の粒、紙の繊維。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng, shade, lin } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const lerp = (a, b, k) => a + (b - a) * k;
const C = { lapis: '#1f46a8', ultra: '#16286e', verm: '#d0402a', jade: '#2f9a72', leaf: '#3c7d3c', cypress: '#1d5a46', gold: '#e7b64a', cream: '#f2e6c4', ink: '#33201c', rose: '#e9929a', lilac: '#a993cf', teal: '#57b3ab', peach: '#f0b59a', white: '#fbf6ea', wood: '#8a4a2c', night: '#0e1644' };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- 絵の具: 紙の繊維と金の粒は全部の面で共通 ----
function paper(g, s, base, r, gold = 90) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) { const x = r() * s, y = r() * s, a = r() * TAU, l = 2 + r() * 9; g.strokeStyle = r() < 0.5 ? 'rgba(90,60,30,.07)' : 'rgba(255,255,255,.09)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < gold; i++) { g.fillStyle = r() < 0.6 ? 'rgba(214,158,44,.75)' : 'rgba(255,226,140,.8)'; g.beginPath(); g.arc(r() * s, r() * s, 0.8 + r() * 2.2, 0, TAU); g.fill(); }
}
// 端をまたぐ形は反対側にも描いて、継ぎ目をなくす
function wrap(g, s, x, y, draw) { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.save(); g.translate(x + dx, y + dy); draw(); g.restore(); } }
function flower(g, r0, petals, fill, heart = C.gold, ink = C.ink) {
  g.fillStyle = fill; g.strokeStyle = ink; g.lineWidth = Math.max(1.2, r0 * 0.09);
  for (let k = 0; k < petals; k++) { const a = k / petals * TAU; g.beginPath(); g.ellipse(Math.cos(a) * r0 * 0.55, Math.sin(a) * r0 * 0.55, r0 * 0.5, r0 * 0.34, a, 0, TAU); g.fill(); g.stroke(); }
  g.fillStyle = heart; g.beginPath(); g.arc(0, 0, r0 * 0.28, 0, TAU); g.fill(); g.stroke();
}
function leafShape(g, x, y, a, l, fill) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = fill; g.strokeStyle = C.ink; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -l * 0.34, l, 0); g.quadraticCurveTo(l * 0.45, l * 0.34, 0, 0); g.fill(); g.stroke(); g.restore();
}
// 渦を巻く蔓
function curl(g, x, y, r0, dir, a0, col, w) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = a0 + dir * t * 8.5, rr = r0 * (1 - t * 0.82), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke();
}
const PAINT = {
  // 表紙: 漆の赤茶に金の型押し
  table(g, s, r) {
    paper(g, s, '#6e2320', r, 160);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) wrap(g, s, (i + 0.5) * s / 2, (j + 0.5) * s / 2, () => { for (let k = 0; k < 4; k++) curl(g, Math.cos(k * TAU / 4) * 110, Math.sin(k * TAU / 4) * 110, 80, k % 2 ? 1 : -1, k * 1.6, C.gold, 6); flower(g, 74, 8, '#1f46a8'); });
  },
  // 唐草の頁
  court(g, s, r) {
    paper(g, s, '#f1e2bb', r, 120);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = (i + 0.5 + (j % 2) * 0.5) * s / 4, y = (j + 0.5) * s / 4, d = (i + j) % 2 ? 1 : -1;
      wrap(g, s, x % s, y, () => { curl(g, 0, 0, 92, d, j, '#2f7d5c', 5); for (let k = 0; k < 5; k++) { const a = j + d * k * 1.2, rr = 92 * (1 - k * 0.14); leafShape(g, Math.cos(a) * rr, Math.sin(a) * rr, a + d * 0.6, 34, k % 2 ? '#2f7d5c' : '#1f46a8'); } flower(g, 26, 6, (i + j) % 3 ? C.verm : C.rose); });
    }
  },
  // 芝と小花
  lawn(g, s, r) {
    paper(g, s, '#4f9a5c', r, 60);
    for (let i = 0; i < 520; i++) { const x = r() * s, y = r() * s; wrap(g, s, x, y, () => { g.strokeStyle = r() < 0.5 ? '#2c6b41' : '#86c07a'; g.lineWidth = 2.4; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * 4, -9, k * 9, -15); g.stroke(); } }); }
    for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, c = [C.verm, C.white, C.rose, '#8fb2f0', C.gold][i % 5]; wrap(g, s, x, y, () => flower(g, 13 + r() * 7, 5, c)); }
  },
  // 花を描いた角タイル
  parlor(g, s, r) {
    paper(g, s, '#e9dcb8', r, 40);
    const q = s / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.save(); g.translate((i + 0.5) * q, (j + 0.5) * q); const blue = (i + j) % 2;
      g.fillStyle = blue ? '#2f8f9d' : '#f4ecd2'; g.fillRect(-q / 2 + 5, -q / 2 + 5, q - 10, q - 10); g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(-q / 2 + 5, -q / 2 + 5, q - 10, q - 10);
      for (let k = 0; k < 4; k++) leafShape(g, 0, 0, k * TAU / 4 + TAU / 8, 112, blue ? '#e9dcb8' : '#2f7d5c');
      flower(g, 56, blue ? 6 : 8, blue ? C.verm : C.lapis); g.restore();
    }
  },
  // 八角の床: 中心の蓮と輪。uv は世界座標の /4
  octagon(g, s, r) { PAINT.parlor(g, s, r); g.fillStyle = 'rgba(244,214,150,.28)'; g.fillRect(0, 0, s, s); },
  canal(g, s, r) {
    paper(g, s, '#2a9fb0', r, 30);
    for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, d = i % 2 ? 1 : -1; wrap(g, s, x, y, () => { curl(g, 0, 0, 34 + r() * 20, d, r() * 6, i % 3 ? '#dff4ee' : '#1b6f8c', 3.5); }); }
  },
  // 珊瑚のような岩: 色の層と墨のうねり
  rock(g, s, r) {
    paper(g, s, '#f4d7d0', r, 40);
    for (let i = 0; i < 70; i++) {
      const x = r() * s, y = r() * s, c = ['#e9a0ab', '#c4a7dc', '#8fcac2', '#f3bd9d', '#f7e3d6'][i % 5], rr = 40 + r() * 70, ph = r() * 6;
      wrap(g, s, x, y, () => { g.fillStyle = c; g.strokeStyle = '#6d4560'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU, q = rr * (1 + 0.24 * Math.sin(a * 5 + ph) + 0.12 * Math.sin(a * 9)); k ? g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.6) : g.moveTo(q * Math.cos(a), q * Math.sin(a) * 0.6); } g.fill(); g.stroke(); curl(g, 0, 0, rr * 0.45, 1, ph, '#8d5878', 2); });
    }
  },
  // 岩の道: 淡い藤色に、岩肌のうねりの線
  path(g, s, r) {
    paper(g, s, '#f3e3da', r, 140);
    for (let j = 0; j < 7; j++) for (const [dy, c, w] of [[0, '#9a5d86', 4], [13, '#d693ad', 10]]) {
      g.strokeStyle = c; g.lineWidth = w; const y0 = (j + 0.5) * s / 7 + dy;
      g.beginPath(); for (let x = 0; x <= s; x += 8) { const y = y0 + Math.sin(x / s * TAU * 3 + j * 2) * 26 + Math.sin(x / s * TAU * 7 + j) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    }
    for (let i = 0; i < 30; i++) { const x = r() * s, y = r() * s; wrap(g, s, x, y, () => { g.fillStyle = ['#8fcac2', '#c4a7dc', '#f3bd9d'][i % 3]; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 20, 13, i, 0, TAU); g.fill(); g.stroke(); }); }
  },
  // 渦の雲
  cloud(g, s, r) {
    paper(g, s, '#f9efd8', r, 90);
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, d = i % 2 ? 1 : -1; wrap(g, s, x, y, () => { curl(g, 0, 0, 70 + r() * 30, d, r() * 6, i % 3 ? '#3f64b8' : '#d69a2c', 6); curl(g, 0, 0, 52, d, r() * 6 + 2, '#9fc4e8', 9); }); }
  },
  // 尾羽: 上下の端が軸(羽の真ん中)。斜めの羽枝と、目の模様
  tail(g, s, r) {
    paper(g, s, '#1e7f86', r, 60);
    for (const [y0, dir] of [[0, 1], [s, -1]]) {
      for (let x = -s; x < 2 * s; x += 26) { g.strokeStyle = ['#0f4f6e', '#38b0a0', '#e7b64a', '#2c60b8', '#d0402a', '#38b0a0'][((x / 26) % 6 + 6) % 6]; g.lineWidth = 15; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 90, y0 + dir * s * 0.18, x + 260, y0 + dir * s * 0.46); g.stroke(); }
    }
    for (let i = 0; i < 4; i++) wrap(g, s, (i + 0.5) * s / 4, s / 2, () => { for (const [rx, c] of [[96, C.gold], [76, C.jade], [52, C.ultra], [26, C.verm], [9, C.gold]]) { g.fillStyle = c; g.strokeStyle = C.ink; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, rx, rx * 0.62, 0, 0, TAU); g.fill(); g.stroke(); } });
    g.fillStyle = '#f4d27a'; g.fillRect(0, 0, s, 20); g.fillRect(0, s - 20, s, 20); g.fillStyle = C.ink; g.fillRect(0, 20, s, 4); g.fillRect(0, s - 24, s, 4);
  },
  nest(g, s, r) {
    paper(g, s, '#8c5f34', r, 70);
    for (let i = 0; i < 620; i++) { const x = r() * s, y = r() * s, a = r() * TAU, l = 40 + r() * 80; wrap(g, s, x, y, () => { g.strokeStyle = ['#c89b5a', '#5d3a1e', '#e3c585', '#a9763f'][i % 4]; g.lineWidth = 3 + r() * 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.5) * l * 0.5, Math.sin(a + 0.5) * l * 0.5, Math.cos(a) * l, Math.sin(a) * l); g.stroke(); }); }
  },
  ground(g, s, r) {
    paper(g, s, '#e8ddb0', r, 160);
    const cols = [['#a9bf78', '#c6d593'], ['#7fae90', '#a3c9a9'], ['#c3a6c9', '#dcc4de'], ['#e8b9a4', '#f3d3c0'], ['#8fbcc2', '#b4d8d8'], ['#d9c27c', '#eedc9c'], ['#94a9cc', '#bac9e2']];
    // 画面の横に寝る丘を、奥から手前へ重ねる
    const n = 11, step = s / n;
    const hills = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hills.push([(i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.5) * step, (j + 0.5 + (r() - 0.5) * 0.5) * step, step * (0.62 + r() * 0.3), (i * 3 + j * 5 + (r() < 0.3 ? 2 : 0)) % cols.length, r() * 6, r()]);
    hills.sort((a, b) => (a[5] - b[5]));
    for (const [x, y, rr, c, ph] of hills) wrap(g, s, x % s, y, () => {
      g.rotate(-Math.PI / 4);
      const edge = (k, dy) => { g.beginPath(); g.moveTo(-rr * 1.25 * k, rr * 0.55 + dy); for (let q = 0; q <= 20; q++) { const t = q / 20, a = Math.PI * (1 - t); g.lineTo(Math.cos(a) * rr * 1.25 * k, -Math.sin(a) * rr * 0.72 * k * (1 + 0.16 * Math.abs(Math.sin(t * 16 + ph))) + rr * 0.3 + dy); } };
      edge(1, 0); g.fillStyle = cols[c][0]; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); edge(0.93, 3); g.strokeStyle = '#c8932a'; g.lineWidth = 4; g.stroke();
      edge(0.66, 8); g.fillStyle = cols[c][1]; g.fill();
      // 丘の上の草花の株
      for (let k = 0; k < 5; k++) {
        const fx = (r() - 0.5) * rr * 1.7, fy = -rr * 0.3 + r() * rr * 0.6;
        g.strokeStyle = k % 2 ? '#2c6b41' : '#4d7f4a'; g.lineWidth = 2.4;
        for (let b = -2; b <= 2; b++) { g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + b * 4, fy - 12, fx + b * 9, fy - 20 + Math.abs(b) * 4); g.stroke(); }
        if (k < 4) { g.save(); g.translate(fx, fy - 20); flower(g, 7 + r() * 5, 5, [C.verm, C.white, C.lapis, C.rose, '#f7d04a'][(k + c) % 5]); g.restore(); }
      }
      // 金の細い風の線
      g.strokeStyle = 'rgba(186,130,30,.9)'; g.lineWidth = 2.2;
      for (let k = 0; k < 2; k++) { const yy = rr * (k * 0.22 - 0.08); g.beginPath(); g.moveTo(-rr * 0.6, yy); g.bezierCurveTo(-rr * 0.2, yy - 12, rr * 0.1, yy + 12, rr * 0.55, yy - 3); g.stroke(); }
    });
  },
};
const TEX = {};
const texOf = (name) => TEX[name] || (TEX[name] = canvasTex(name === 'ground' ? 2048 : 1024, (g, s) => PAINT[name](g, s, rng(name.length * 131 + name.charCodeAt(0)))));
// 平らに塗った絵の具: 光の陰は弱く、色がそのまま出るように少し自分で光る
const flat = (map, o) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.13, ...o });
const solid = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive: lin(color), emissiveIntensity: 0.12, ...o });
const goldMat = () => new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.75, roughness: 0.32, emissive: lin('#6a4a10'), emissiveIntensity: 0.55 });
const SKIN = { main: 'court', table: 'table', court: 'court', lawn: 'lawn', parlor: 'parlor', octagon: 'octagon', tower: 'path', rockway: 'path', canal: 'canal', cloud: 'cloud', puff: 'cloud', tail: 'tail', nest: 'nest' };
const SIDE = { court: '#1f3f8f', table: '#3c1412', lawn: '#7a4a2a', parlor: '#2f7f8a', octagon: '#b8402c', tower: '#a86a86', rockway: '#a86a86', canal: '#1b5f7a', cloud: '#7fa6d6', puff: '#7fa6d6', tail: '#0f4560', nest: '#5d3a1e' };

// ---- 絵の部品: 色を頂点に塗って 1 つにまとめ、墨の輪郭は裏返した殻で足す ----
function painter() {
  const body = [], line = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color();
  const put = (geo, color, p = [0, 0, 0], sc = [1, 1, 1], rot = [0, 0, 0], ink = 0.035, fade = 0) => {
    const g = geo.index ? geo.clone() : geo.clone().setIndex([...Array(geo.attributes.position.count).keys()]);
    g.deleteAttribute('uv');
    g.applyMatrix4(M.compose(V3(...p), Q.setFromEuler(E.set(...rot)), V3(...sc)));
    const n = g.attributes.position.count, c = new Float32Array(n * 3); col.set(color);
    for (let i = 0; i < n; i++) {
      const k = fade ? fade * smooth(-0.9, 1, geo.attributes.position.getY(i)) : 0;
      c.set([lerp(col.r, 1, k), lerp(col.g, 0.93, k), lerp(col.b, 0.83, k)], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); body.push(g);
    if (ink) {
      const h = g.clone(); h.deleteAttribute('color');
      const P = h.attributes.position, N = h.attributes.normal;
      for (let i = 0; i < n; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * ink, P.getY(i) + N.getY(i) * ink, P.getZ(i) + N.getZ(i) * ink);
      line.push(h);
    }
  };
  const flush = (group, cast = true) => {
    if (body.length) { const m = new THREE.Mesh(mergeGeometries(body), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.castShadow = cast; m.receiveShadow = true; group.add(m); }
    if (line.length) group.add(new THREE.Mesh(mergeGeometries(line), new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide })));
    body.length = line.length = 0;
  };
  return { put, flush };
}
let G = null;
const geos = () => G || (G = {
  ball: new THREE.SphereGeometry(1, 8, 5), ball2: new THREE.SphereGeometry(1, 14, 10), low: new THREE.SphereGeometry(1, 5, 3),
  pole: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), cone: new THREE.ConeGeometry(1, 1, 8), blade: new THREE.ConeGeometry(1, 1, 3, 1, true), box: new THREE.BoxGeometry(1, 1, 1),
  disc: new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), ring: new THREE.TorusGeometry(1, 0.08, 4, 24).rotateX(Math.PI / 2),
  cypress: new THREE.LatheGeometry([[0.01, 0], [0.55, 0.12], [0.8, 0.45], [0.72, 0.9], [0.45, 1.5], [0.2, 2], [0.01, 2.4]].map((p) => new THREE.Vector2(p[0], p[1])), 8),
  scallop: (() => { const s = new THREE.Shape(); for (let i = 0; i <= 42; i++) { const a = i / 42 * TAU, q = 0.84 + 0.2 * Math.abs(Math.sin(a * 3.5)) + 0.07 * Math.sin(a * 2); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s, 1).rotateX(-Math.PI / 2); })(),
  // 花びら 5 枚の小花
  star: (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.5 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s, 1).rotateX(-Math.PI / 2); })(),
});
// 珊瑚のような岩のこぶ
function knob(seed) {
  const r = rng(seed), g = new THREE.SphereGeometry(1, 8, 6), P = g.attributes.position, ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.2 * Math.sin(x * 5 + ph[0]) * Math.sin(y * 4 + ph[1]) + 0.12 * Math.sin(z * 8 + ph[2] + y * 6);
    P.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals(); return g;
}
const KNOBS = [];
const rockPile = (P, x, y, z, w, h, seed, n = 6) => {
  if (!KNOBS.length) for (let i = 0; i < 4; i++) KNOBS.push(knob(31 + i * 7));
  const r = rng(seed), cols = [C.rose, C.lilac, C.teal, C.peach, '#c9a0cc'], base = Math.floor(r() * 5);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), d = i ? w * (0.16 + 0.2 * r()) : 0, th = w * (0.3 - 0.022 * i) * (0.85 + r() * 0.3), tall = h * (i ? 0.3 + 0.45 * r() : 0.62);
    const lx = Math.cos(a) * d, lz = Math.sin(a) * d, c = cols[(base + (i % 3 === 2 ? 1 : 0)) % 5];
    P.put(KNOBS[i % 4], c, [x + lx, y + tall * 0.5, z + lz], [th, tall * 0.62, th], [lz * 0.09, r() * 6, -lx * 0.09], 0.055, 0.34);
    if (i < 3) P.put(KNOBS[(i + 1) % 4], cols[(base + 2) % 5], [x + lx * 1.15, y + tall * 1.02, z + lz * 1.15], [th * 0.6, th * 0.72, th * 0.6], [0, r() * 6, 0], 0.045, 0.5);
  }
};
const cypress = (P, x, y, z, k) => { const g = geos(); P.put(g.pole, C.wood, [x, y + 0.3 * k, z], [0.1 * k, 0.7 * k, 0.1 * k]); P.put(g.cypress, C.cypress, [x, y + 0.45 * k, z], [0.75 * k, 1.35 * k, 0.75 * k], [0, x, 0], 0.05); P.put(g.cypress, '#2e7a58', [x + 0.14 * k, y + 0.8 * k, z + 0.14 * k], [0.5 * k, 1.05 * k, 0.5 * k], [0, z, 0], 0); };
const blossom = (P, x, y, z, k, col, seed) => {
  const g = geos(), r = rng(seed);
  P.put(g.pole, C.wood, [x, y + 0.6 * k, z], [0.12 * k, 1.3 * k, 0.12 * k], [0, 0, 0.14]);
  P.put(g.pole, C.wood, [x + 0.3 * k, y + 1.25 * k, z], [0.07 * k, 0.9 * k, 0.07 * k], [0, 0, -0.8]);
  for (const [dx, dy, dz, s] of [[0, 1.75, 0, 0.62], [0.66, 1.55, 0.1, 0.45], [-0.55, 1.5, 0.15, 0.42], [0.1, 2.15, -0.2, 0.38]]) {
    P.put(g.ball, C.leaf, [x + dx * k, y + dy * k, z + dz * k], [s * k, s * 0.7 * k, s * k], [0, 0, 0], 0.035);
    for (let i = 0; i < 7; i++) { const a = r() * TAU, e = r() * 1.3, q = s * k * 1.04; P.put(g.star, i % 4 ? col : C.white, [x + dx * k + Math.cos(a) * Math.cos(e) * q, y + dy * k + Math.sin(e) * q * 0.75, z + dz * k + Math.sin(a) * Math.cos(e) * q], [0.13 * k, 1, 0.13 * k], [0.5 * Math.sin(a), a, -0.5 * Math.cos(a)], 0); }
  }
};
const tuft = (P, x, y, z, col, k = 1) => { const g = geos(); for (let i = 0; i < 3; i++) P.put(g.blade, C.leaf, [x + (i - 1) * 0.12 * k, y + 0.16 * k, z], [0.05 * k, 0.34 * k, 0.05 * k], [0, 0, (1 - i) * 0.4], 0); P.put(g.star, col, [x, y + 0.36 * k, z], [0.17 * k, 1, 0.17 * k], [0.4, x * 3, 0.3], 0); P.put(g.low, C.gold, [x, y + 0.38 * k, z], [0.05 * k, 0.04 * k, 0.05 * k], [0, 0, 0], 0); };

// ---- 雲は細密画の形を描いた札。カメラの方を向けて立てる ----
function cloudCard(seed, fill, edge) {
  return canvasTex(512, (g, s) => {
    const r = rng(seed), blob = (dx, dy, rr) => { g.beginPath(); g.arc(dx, dy, rr, 0, TAU); g.fill(); };
    const parts = [[150, 290, 74], [236, 250, 96], [330, 280, 80], [396, 310, 52], [100, 322, 48]];
    for (const [col2, grow] of [[C.ink, 16], [edge, 11], [fill, 0]]) {
      g.fillStyle = col2; for (const [x, y, rr] of parts) blob(x, y, rr + grow);
      g.strokeStyle = col2; g.lineCap = 'round';
      // 流れる尾
      for (const [y0, len, w, d] of [[334, 250, 38, 1], [300, 200, 24, -1]]) { g.lineWidth = w + grow * 2; g.beginPath(); g.moveTo(256, y0); g.bezierCurveTo(256 + d * len * 0.4, y0 + 36, 256 + d * len * 0.7, y0 - 14, 256 + d * len * 0.9, y0 + 22); g.stroke(); }
    }
    for (const [x, y, rr] of parts) curl(g, x, y, rr * 0.82, r() < 0.5 ? 1 : -1, r() * 6, edge, 9);
  });
}
const cardGeo = new THREE.PlaneGeometry(1, 1);
function card(group, map, at, w, h) {
  const m = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.position.set(at[0], Math.max(at[1], -2.9 + h * 0.3), at[2]); m.scale.set(w, h, 1); m.rotation.set(-0.5, Math.PI / 4, 0, 'YXZ'); group.add(m); return m;
}
// 長い飾り羽: 3 色の帯と金の軸、波打つふち、先に目の模様
function ribbon(P, pts, width, cols, lift = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), N = 36;
  const strip = (from, to, color, dy, fringe) => {
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = curve.getPoint(t), d = curve.getTangent(t), l = Math.hypot(d.x, d.z) || 1;
      const w = width * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.08))) * (fringe && i % 2 ? 1.35 : 1);
      for (const k of [from, to]) pos.push(p.x - d.z / l * k * w, p.y + lift + dy, p.z + d.x / l * k * w);
      if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
    P.put(g, color, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0);
  };
  strip(-1, 1, C.ink, -0.03, true); strip(-0.86, 0.86, cols[0], 0, true); strip(-0.55, 0.55, cols[1], 0.03); strip(-0.3, 0.3, cols[2 % cols.length], 0.06); strip(-0.07, 0.07, C.gold, 0.09);
  const g = geos();
  for (const t of [0.45, 0.72, 1]) {
    const e = curve.getPoint(t), k = width * (t === 1 ? 1.5 : 0.62);
    [[1, C.gold], [0.76, C.jade], [0.5, C.ultra], [0.24, C.verm]].forEach(([q, c], i) => P.put(g.disc, c, [e.x, e.y + lift + 0.12 + i * 0.02, e.z], [k * q, 1, k * q], [0, 0, 0], 0));
  }
}

// ---- 道を隠さない場所にだけ飾る ----
function sight(lv) {
  const pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, Math.max(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 3) pts.push(s.pts[i]);
  // 半径 r・上端 top の物が、道の手前に重ならず、道とも重ならない
  return (x, z, top, r) => pts.every(([px, py, pz]) => {
    if (Math.hypot(x - px, z - pz) < r + 0.7 && top > py - 0.3) return false;
    const t = (x - px + z - pz) / 2, side = Math.abs(x - px - (z - pz)) / Math.SQRT2;
    return t <= 0 || side > r + 0.6 || top < py + 0.98 * t;
  });
}

// ---- 時刻。玉の x+z で移る ----
const HOURS = [
  { at: 4, sun: '#aebcff', p: 1.3, sky: '#5a6cc0', gr: '#2a2440', fill: 1.0, haze: '#141d52', near: 20, far: 70, page: '#5a64a0', env: 0.35 },
  { at: 22, sun: '#ffd2b4', p: 2.0, sky: '#b9b0e4', gr: '#8a6a60', fill: 1.0, haze: '#d0bcc8', near: 24, far: 90, page: '#eee0e4', env: 0.5 },
  { at: 48, sun: '#fff4dc', p: 2.4, sky: '#cfe4ff', gr: '#a89060', fill: 0.95, haze: '#e8dcb8', near: 28, far: 110, page: '#ffffff', env: 0.55 },
  { at: 92, sun: '#ffe4b8', p: 2.4, sky: '#ffe8c4', gr: '#8a7a58', fill: 0.9, haze: '#e4d4a8', near: 30, far: 115, page: '#fff0d4', env: 0.55 },
  { at: 122, sun: '#ffd0b4', p: 2.0, sky: '#c0b4e0', gr: '#55607a', fill: 1.0, haze: '#666c9e', near: 28, far: 105, page: '#ccc8ec', env: 0.45 },
  { at: 146, sun: '#b8c8ff', p: 1.7, sky: '#6a82e0', gr: '#2a2a60', fill: 1.2, haze: '#14226a', near: 30, far: 120, page: '#5a68b8', env: 0.4 },
];
const col = (c) => lin(c);
const S = {};

function frameStrip(P, x0, z0, x1, z1, y) {
  const g = geos(), len = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
  for (const [off, w, c] of [[-1.5, 0.3, C.ink], [-0.9, 0.55, C.gold], [0, 1.0, C.lapis], [0.9, 0.55, C.gold], [1.5, 0.3, C.verm]]) P.put(g.box, c, [mx + nx * off, y, mz + nz * off], [len, 0.12, w], [0, a, 0], 0);
  for (let d = 1; d < len; d += 1.6) { const k = d / len; P.put(g.star, C.gold, [lerp(x0, x1, k), y + 0.09, lerp(z0, z1, k)], [0.38, 1, 0.38], [0, d, 0], 0); P.put(g.disc, C.verm, [lerp(x0, x1, k), y + 0.1, lerp(z0, z1, k)], [0.1, 1, 0.1], [0, 0, 0], 0); }
}

// ---- 王の鳥: 画面に向けて立てる彩色の絵。自分で考えた形 ----
const GOLD = '#f0c455';
// (0,0) から角度 a へ伸びる羽 1 枚: 金の縁、軸、矢羽の模様、先の目
function quill(g, x, y, a, l, w, [c1, c2, c3], eye = true) {
  g.save(); g.translate(x, y); g.rotate(a);
  const shape = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, -w * 0.62, l * 0.82, -w * 0.66, l, 0); g.bezierCurveTo(l * 0.82, w * 0.66, l * 0.25, w * 0.62, 0, 0); g.closePath(); };
  shape(); g.strokeStyle = C.ink; g.lineWidth = 13; g.stroke(); g.fillStyle = c1; g.fill();
  g.save(); shape(); g.clip();
  g.strokeStyle = c2; g.lineWidth = w * 0.13;
  for (let d = l * 0.12; d < l; d += w * 0.36) { g.beginPath(); g.moveTo(d - w * 0.34, -w * 0.5); g.lineTo(d, 0); g.lineTo(d - w * 0.34, w * 0.5); g.stroke(); }
  g.restore();
  shape(); g.strokeStyle = GOLD; g.lineWidth = 7; g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke();
  if (eye) for (const [k, c] of [[1, GOLD], [0.72, c3], [0.42, C.ultra], [0.17, C.cream]]) { g.fillStyle = c; g.beginPath(); g.ellipse(l * 0.8, 0, w * 0.38 * k, w * 0.3 * k, 0, 0, TAU); g.fill(); }
  g.restore();
}
function art(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function billboard(tex, w, h, o) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, fog: false, side: THREE.DoubleSide, ...o }));
  m.userData.fx = true; return m;
}
const SETS = [['#1f46a8', '#4a86d8', '#d0402a'], ['#12806f', '#43c0a6', '#e9929a'], ['#c9362a', '#f0803c', '#2f9a72'], ['#6d4aa8', '#b08fe0', '#f0803c']];
// 右の翼。肩は (60, 620)
function wingArt(g) {
  for (let i = 0; i < 11; i++) { const k = i / 10; quill(g, 90, 600 + k * 40, lerp(-0.98, 0.5, k), 940 - Math.abs(k - 0.3) * 330, 135, SETS[i % 4]); }
  for (let i = 0; i < 10; i++) { const k = i / 9; quill(g, 80, 600 + k * 40, lerp(-0.86, 0.55, k), 590 - Math.abs(k - 0.35) * 140, 130, SETS[(i + 2) % 4]); }
  for (let i = 0; i < 9; i++) { const k = i / 8; quill(g, 70, 610 + k * 30, lerp(-0.75, 0.75, k), 340, 112, [i % 2 ? '#e7a93a' : '#c9362a', i % 2 ? '#c9362a' : '#f0c455', '#12806f'], false); }
}
function scales(g, x, y, rx, ry, cols) {
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.strokeStyle = C.ink; g.lineWidth = 16; g.stroke(); g.fillStyle = cols[0]; g.fill(); g.clip();
  for (let j = 0, yy = y - ry; yy < y + ry + 40; yy += 40, j++) for (let xx = x - rx + (j % 2) * 30; xx < x + rx + 60; xx += 60) { g.beginPath(); g.arc(xx, yy, 34, 0, Math.PI); g.fillStyle = cols[1 + (j % 2)]; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 6; g.stroke(); g.fillStyle = cols[0]; g.beginPath(); g.arc(xx, yy + 10, 9, 0, TAU); g.fill(); }
  g.restore(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.strokeStyle = GOLD; g.lineWidth = 9; g.stroke();
}
// 首から上。(x,y) は胸のつけ根
function headArt(g, x, y) {
  const neck = new THREE.CubicBezierCurve(new THREE.Vector2(x, y), new THREE.Vector2(x - 130, y - 130), new THREE.Vector2(x + 110, y - 260), new THREE.Vector2(x, y - 370));
  const side = (d) => Array.from({ length: 21 }, (_, i) => { const p = neck.getPoint(i / 20), v = neck.getTangent(i / 20), w = lerp(128, 66, Math.sqrt(i / 20)); return [p.x - v.y * w * d, p.y + v.x * w * d]; });
  const shape = () => { g.beginPath(); for (const [px, py] of [...side(1), ...side(-1).reverse()]) g.lineTo(px, py); g.closePath(); };
  shape(); g.strokeStyle = C.ink; g.lineWidth = 16; g.stroke(); g.fillStyle = '#1f46a8'; g.fill();
  g.save(); shape(); g.clip();
  // 首は鱗の羽
  for (let j = 0, yy = y - 390; yy < y + 40; yy += 34, j++) for (let xx = x - 200 + (j % 2) * 26; xx < x + 200; xx += 52) { g.fillStyle = j % 4 < 2 ? '#2f8fae' : '#43b09a'; g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.arc(xx, yy, 30, 0, Math.PI); g.fill(); g.stroke(); }
  g.restore(); shape(); g.strokeStyle = GOLD; g.lineWidth = 9; g.stroke();
  const hx = x, hy = y - 400;
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.34; quill(g, hx, hy - 40, a, 270 - Math.abs(i - 3) * 26, 70, SETS[i % 4]); }
  g.fillStyle = '#c9362a'; g.strokeStyle = C.ink; g.lineWidth = 9; g.beginPath(); g.arc(hx, hy, 118, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 8; g.beginPath(); g.arc(hx, hy, 104, 0, TAU); g.stroke();
  for (const d of [-1, 1]) { g.fillStyle = C.cream; g.beginPath(); g.ellipse(hx + d * 50, hy - 10, 34, 27, d * 0.25, 0, TAU); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke(); g.fillStyle = C.ink; g.beginPath(); g.arc(hx + d * 46, hy - 8, 15, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + d * 51, hy - 14, 5, 0, TAU); g.fill(); }
  g.fillStyle = GOLD; g.strokeStyle = C.ink; g.lineWidth = 8; g.beginPath(); g.moveTo(hx - 34, hy + 20); g.quadraticCurveTo(hx, hy - 6, hx + 34, hy + 20); g.quadraticCurveTo(hx + 24, hy + 100, hx - 8, hy + 135); g.quadraticCurveTo(hx - 6, hy + 80, hx - 34, hy + 20); g.fill(); g.stroke();
}
// 胴と首と尾の扇
function bodyArt(g) {
  for (let i = 0; i < 9; i++) { const k = i / 8; quill(g, 600, 900, Math.PI / 2 + (k - 0.5) * 1.9, 640 - Math.abs(k - 0.5) * 260, 150, SETS[(i + 1) % 4]); }
  scales(g, 600, 800, 205, 270, ['#1f46a8', '#2f8fae', '#43b09a']);
  scales(g, 600, 860, 120, 180, ['#e7a93a', '#f0b59a', '#f2d27a']);
  headArt(g, 600, 640);
}
// 尾羽の 1 本: 根が左端
function streamerArt(cols) {
  return art(1024, 160, (g) => quill(g, 8, 80, 0, 1008, 150, cols));
}
// 画面の右と上 (盤の座標で)
const boardQ = (node, camera, out) => node.getWorldQuaternion(out).invert().multiply(camera.quaternion);
function birdKing(kit) {
  const { TAIL } = kit.world.stage.about, grp = new THREE.Group(), stand = new THREE.Group();
  const body = billboard(art(1200, 1600, bodyArt), 9.6, 12.8); body.position.set(0, -0.2, 0.05); body.renderOrder = 2;
  const wt = art(1100, 1100, wingArt);
  const wings = [1, -1].map((d) => {
    const hinge = new THREE.Group(), m = billboard(wt, 11.5, 11.5); m.position.x = d * (5.75 - 0.63); m.position.y = -0.55; if (d < 0) m.scale.x = -1;
    hinge.add(m); hinge.position.set(d * 1.2, 0.2, 0); stand.add(hinge); return { hinge, d };
  });
  stand.add(body); stand.position.set(68.6, 9.2, 66.4); grp.add(stand); kit.group.add(grp);
  // 尾羽: 鳥の腰から道の始まりと両脇へ流れ込む
  const P = painter();
  const plume = (pts, width, cols) => ribbon(P, pts, width, cols);
  const root = [69.6, 4.6, 66.2];
  for (const [o, y, w, c] of [[0, 4.3, 1.5, [C.teal, C.gold, C.lapis]], [1.5, 3.6, 0.8, [C.verm, C.gold, C.rose]], [-1.5, 3.7, 0.8, [C.lapis, C.lilac, C.white]]]) plume([root, [72.5, y + 0.2, 65.8 + o], [74.6 + o * 0.6, y, 67.4 + o * 0.3], [75.2 + o * 1.2, y - 0.4, 71]], w, c);
  const side = (off, drop, cols, w) => plume([root, ...TAIL.map((p, i) => { const q = TAIL[Math.min(TAIL.length - 1, i + 1)], o = TAIL[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz); const k = off * (0.5 + i * 0.17); return [p[0] - dz / l * k, p[1] - drop - Math.sin(i * 1.7 + off) * 0.5, p[2] + dx / l * k]; })], w, cols);
  side(3.2, 1.0, [C.verm, C.gold, C.rose], 1.05); side(-3.2, 0.9, [C.jade, C.gold, C.teal], 1.05); side(5.8, 2.0, [C.lapis, C.lilac, C.white], 0.85); side(-5.6, 1.9, [C.gold, C.peach, C.verm], 0.85);
  P.flush(grp, false);
  const q = new THREE.Quaternion();
  S.king = stand;
  kit.anim.push((t) => { if (S.camera) stand.quaternion.copy(boardQ(grp, S.camera, q)); for (const { hinge, d } of wings) hinge.rotation.z = d * Math.sin(t * 1.3) * 0.05; });
}

// ---- 締め: 巣を抱く大きな鳥と、画面を囲む唐草の枠 ----
function hugArt(g) {
  g.translate(0, 300); // 冠羽の分
  // 巣を下から抱く両の翼。中心 (768, 900) は巣
  for (const d of [-1, 1]) {
    g.save(); g.translate(768, 0); g.scale(d, 1);
    for (let i = 0; i < 9; i++) { const k = i / 8; quill(g, 170 + Math.sin(k * 2.2) * 250, 500 + k * 530, lerp(-0.9, 2.55, k), 420 - k * 60, 140, SETS[i % 4]); }
    for (let i = 0; i < 12; i++) { const k = i / 11, a = lerp(-0.55, 1.72, k); quill(g, Math.cos(a) * 400, 860 + Math.sin(a) * 400, a + 1.45, 270, 112, SETS[(i + 2) % 4]); }
    g.restore();
  }
  scales(g, 768, 475, 250, 115, ['#1f46a8', '#2f8fae', '#43b09a']);
  headArt(g, 768, 540);
}
function frameArt(w, h) {
  return (g) => {
    const b = 74;
    const band = (m, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(m, m, w - 2 * m, h - 2 * m); };
    band(b / 2, b, '#16286e'); band(3, 8, C.ink); band(12, 10, GOLD); band(b - 6, 10, GOLD); band(b + 3, 9, C.verm); band(b + 11, 4, C.ink);
    const run = (x0, y0, x1, y1) => { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / 92); for (let i = 0; i <= n; i++) { g.save(); g.translate(lerp(x0, x1, i / n), lerp(y0, y1, i / n)); curl(g, 0, 0, 30, i % 2 ? 1 : -1, i, GOLD, 4); flower(g, 14, 6, i % 2 ? C.verm : C.cream); g.restore(); } };
    run(b / 2, b / 2, w - b / 2, b / 2); run(b / 2, h - b / 2, w - b / 2, h - b / 2); run(b / 2, b / 2 + 92, b / 2, h - b / 2 - 92); run(w - b / 2, b / 2 + 92, w - b / 2, h - b / 2 - 92);
    const cloud = (x, y, k, fill) => { const parts = [[-60, 14, 44], [0, -10, 60], [62, 10, 46], [108, 30, 26]]; for (const [c, grow] of [[C.ink, 11], [GOLD, 8], [fill, 0]]) { g.fillStyle = c; for (const [dx, dy, rr] of parts) { g.beginPath(); g.arc(x + dx * k, y + dy * k, rr * k + grow, 0, TAU); g.fill(); } } for (const [dx, dy, rr] of parts) curl(g, x + dx * k, y + dy * k, rr * k * 0.8, 1, dx, '#c8932a', 6); };
    const u = Math.min(w, h) / 1000;
    cloud(w * 0.2, b + 90 * u, u, '#f6e7c4'); cloud(w * 0.8, h - b - 70 * u, u * 1.1, '#e7d4ee'); cloud(w * 0.13, h - b - 80 * u, u * 0.75, '#cfe4ff');
    const mx = w - b - 120 * u, my = b + 120 * u;
    g.fillStyle = '#ffe49a'; g.strokeStyle = C.ink; g.lineWidth = 8; g.beginPath(); g.arc(mx, my, 78 * u, 0, TAU); g.fill(); g.stroke(); curl(g, mx, my, 56 * u, 1, 2, '#c8932a', 7); cloud(mx - 30 * u, my + 62 * u, u * 0.55, '#f6e7c4');
    const r = rng(77);
    for (let i = 0; i < 60; i++) { const x = b + 30 + r() * (w - 2 * b - 60), y = b + 30 + r() * (h - 2 * b - 60); if (Math.hypot((x - w / 2) / (w * 0.34), (y - h / 2) / (h * 0.36)) < 1) continue; g.save(); g.translate(x, y); g.fillStyle = '#ffe9a8'; g.beginPath(); const rr = 7 + r() * 13; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, q = k % 2 ? rr * 0.3 : rr; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.restore(); }
  };
}
function finale(kit) {
  const { NEST } = kit.world.stage.about, grp = new THREE.Group(), q = new THREE.Quaternion();
  const hug = billboard(art(1536, 1836, hugArt), 17, 17 * 1836 / 1536, { depthTest: false }); hug.renderOrder = 3; hug.visible = false;
  const frame = billboard(null, 1, 1, { depthTest: false }); frame.renderOrder = 9; frame.visible = false;
  grp.add(hug, frame); kit.group.add(grp);
  S.hug = hug; S.frame = frame; S.nest = V3(NEST.x, NEST.y, NEST.z); S.finale = grp;
}
// 締めのカメラ: 巣へ寄る。game.js の引きは距離を置きかえて打ち消す
function close(camera) {
  const { hug, frame, finale: grp } = S, q = new THREE.Quaternion();
  S.from ??= camera.position.length();
  const e = smooth(0, 2.4, S.done), D = 42;
  camera.position.setLength(lerp(S.from, D, e));
  grp.updateWorldMatrix(true, false);
  const nest = grp.localToWorld(S.nest.clone()), up = V3(0, 1, 0).applyQuaternion(camera.quaternion);
  const aim = nest.clone().addScaledVector(up, 4.7);
  camera.lookAt(aim);
  // 抱く鳥が画面に収まる画角
  const halfH = 11, halfW = 8.6, fit = 2 * Math.atan(Math.max(halfH, halfW / camera.aspect) / camera.position.distanceTo(aim)) * 180 / Math.PI;
  camera.fov = lerp(S.fov, fit, e); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  boardQ(grp, camera, q);
  const k = smooth(0.8, 2.2, S.done);
  hug.visible = k > 0; hug.quaternion.copy(q); hug.position.copy(grp.worldToLocal(nest.clone().addScaledVector(up, 4.27))); hug.scale.setScalar(lerp(0.7, 1, k)); hug.material.opacity = k;
  // 枠は画面の四隅に合わせる
  const at = (x, y) => V3(x, y, 0.5).unproject(camera).sub(camera.position).setLength(12).add(camera.position);
  const a = at(-1, -1), b = at(1, -1), c = at(-1, 1), d = at(1, 1), wide = a.distanceTo(b), tall = a.distanceTo(c), ratio = Math.round(wide / tall * 20) / 20;
  if (S.ratio !== ratio) { S.ratio = ratio; const W = Math.round(1200 * Math.min(1.8, Math.max(1, ratio))), H = Math.round(W / ratio); frame.material.map?.dispose(); frame.material.map = art(W, H, frameArt(W, H)); frame.material.needsUpdate = true; }
  frame.visible = true; frame.quaternion.copy(q); frame.position.copy(grp.worldToLocal(a.add(d).multiplyScalar(0.5))); frame.scale.set(wide, tall, 1); frame.material.opacity = k;
}

export default {
  ground: -3,
  dust: [0.12, 0.05, '#f4cf6a'],
  floor: Object.fromEntries(['main', 'table', 'court', 'lawn', 'parlor', 'tower', 'cloud'].map((k) => [k, ['#ffffff', '#ffffff']])),
  trim: { color: '#e7b64a', metalness: 0.7, roughness: 0.3, emissive: lin('#6a4a10') },
  thick: 0.3,
  skirt: () => 0.6,
  mat(name) {
    const tex = SKIN[name] || 'court';
    if (tex === 'canal') { const map = texOf('canal').clone(); map.needsUpdate = true; S.water = map; return flat(map, { roughness: 0.3, emissiveIntensity: 0.2 }); }
    return flat(texOf(tex));
  },
  side(name) { return solid(SIDE[name] || '#1f3f8f', { side: THREE.DoubleSide }); },
  paint(s, u, v) {
    const skin = s.skin || s.mat, edge = s.round ? v : Math.abs(v * 2 - 1);
    if (skin === 'octagon') return edge > 0.86 ? '#e2604a' : edge > 0.78 ? '#f4d27a' : edge > 0.5 ? '#ffffff' : edge > 0.42 ? '#8fb8f0' : '#ffe9c4';
    if (skin === 'rockway') return edge > 0.72 ? '#9fd4cc' : u < 0.35 ? '#ffffff' : u < 0.68 ? '#e8e4ff' : '#ffe6e0';
    if (skin === 'cloud' || skin === 'puff') return edge > 0.8 ? '#cfe0ff' : '#ffffff';
    if (skin === 'nest') return edge > 0.75 ? '#ffe2a8' : '#ffffff';
    return '#ffffff';
  },
  rails(rails, kit) {
    const P = painter(), g = geos();
    for (const t of rails) {
      const c = V3(...t.c), u = V3(...t.u), len = t.e[0] * 2, h = t.e[1], e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(1, 0, 0), u)), rot = [e.x, e.y, e.z];
      const zone = c.x + c.z < 22 ? [C.gold, C.lapis] : c.z > 44 && c.x > 70 ? [C.white, C.lapis] : c.x > 40 ? [C.lilac, C.rose] : c.x > 23.5 ? [C.verm, C.gold] : c.z > 20 ? [C.cypress, C.rose] : [C.lapis, C.verm];
      P.put(g.box, zone[0], [c.x, c.y + h * 0.75, c.z], [len, 0.11, 0.17], rot, 0.022);
      P.put(g.box, zone[1], [c.x, c.y - h * 0.2, c.z], [len, 0.07, 0.11], rot, 0);
      const n = Math.max(1, Math.round(len / 1.25));
      for (let i = 0; i <= n; i++) { const d = (i / n - 0.5) * len, x = c.x + u.x * d, y = c.y + u.y * d, z = c.z + u.z * d; P.put(g.pole, zone[1], [x, y + h * 0.15, z], [0.055, h * 1.6, 0.055], [0, 0, 0], 0.018); P.put(g.low, C.gold, [x, y + h * 0.75 + 0.14, z], [0.1, 0.12, 0.1], [0, 0, 0], 0.018); }
    }
    const grp = new THREE.Group(); P.flush(grp); return grp;
  },
  mover(m, kit) {
    const g = new THREE.Group(), P = painter(), q = geos();
    if (m.type === 'seesaw') {
      P.put(q.box, C.lilac, [0, -0.13, 0], [m.len * 2, 0.24, m.hw * 2], [0, 0, 0], 0.04);
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.95; P.put(q.star, i % 2 ? C.verm : C.lapis, [x, 0.005, 0], [0.42, 1, 0.42], [0, i, 0], 0); P.put(q.disc, C.gold, [x, 0.012, 0], [0.13, 1, 0.13], [0, 0, 0], 0); }
      for (const s of [-1, 1]) P.put(q.box, C.gold, [0, 0.01, s * (m.hw - 0.09)], [m.len * 2, 0.02, 0.14], [0, 0, 0], 0);
      P.flush(g); g.position.set(m.x, m.y, m.z);
      const under = painter(), base = new THREE.Group(); rockPile(under, m.x, m.y - 3.4, m.z, 2.2, 2.3, 5, 7); under.flush(base); kit.base.add(base);
      kit.anim.push(() => { g.rotation.z = m.a; }); return g;
    }
    if (m.skin === 'bookmark') {
      P.put(q.ball2, C.verm, [0, 0.3, 0], [0.5, 0.36, 0.5], [0, 0, 0], 0.035); P.put(q.ring, C.gold, [0, 0.3, 0], [0.5, 1, 0.5], [0, 0, 0], 0); P.put(q.ball, C.gold, [0, 0.72, 0], [0.16, 0.14, 0.16]);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.put(q.cone, i % 2 ? C.gold : C.verm, [Math.cos(a) * 0.42, 0.18, Math.sin(a) * 0.42], [0.1, 0.4, 0.1], [0, 0, 0], 0.02); }
      P.flush(g);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 0.22), solid(C.verm)); kit.base.add(rib);
      kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); const x0 = 13.9; rib.position.set((x0 + m.px) / 2, m.py + 0.04, m.pz); rib.scale.x = m.px - x0; }); return g;
    }
    if (m.skin === 'bush') {
      P.put(q.ball2, C.leaf, [0, 0.3, 0], [m.r, 0.42, m.r], [0, 0, 0], 0.04);
      for (let i = 0; i < 22; i++) { const a = i * 2.4, e = 0.2 + (i % 5) * 0.24; P.put(q.star, i % 3 ? C.rose : C.white, [Math.cos(a) * Math.cos(e) * m.r * 1.03, 0.3 + Math.sin(e) * 0.45, Math.sin(a) * Math.cos(e) * m.r * 1.03], [0.13, 1, 0.13], [Math.sin(a) * 0.7, a, -Math.cos(a) * 0.7], 0); }
      P.flush(g); g.position.set(m.x, m.y, m.z);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.scale.set(1 + k, 1 - k, 1 + k); }); return g;
    }
    if (m.skin === 'rosette') {
      P.put(q.pole, C.lapis, [0, -0.12, 0], [m.r, 0.22, m.r], [0, 0, 0], 0);
      const disc = new THREE.CircleGeometry(m.r * 0.99, 40).rotateX(-Math.PI / 2);
      const map = canvasTex(512, (c, s) => {
        paper(c, s, '#c8402c', rng(9), 60); c.translate(s / 2, s / 2);
        for (const [n, rr, len, fill] of [[16, 150, 100, '#1f46a8'], [12, 90, 100, '#f2e6c4'], [8, 36, 84, '#2f9a72']]) for (let k = 0; k < n; k++) { const a = k / n * TAU; leafShape(c, Math.cos(a) * rr, Math.sin(a) * rr, a, len, fill); }
        flower(c, 62, 8, '#e9929a'); c.strokeStyle = '#e7b64a'; c.lineWidth = 14; c.beginPath(); c.arc(0, 0, s / 2 - 10, 0, TAU); c.stroke();
      });
      const top = new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.15 })); top.position.y = 0.004; top.receiveShadow = true;
      P.flush(g); g.add(top); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = -m.yaw; }); return g;
    }
    if (m.skin === 'launch') {
      P.put(q.pole, C.lapis, [0, -0.09, 0], [m.r, 0.16, m.r]); P.put(q.ring, C.gold, [0, 0.0, 0], [m.r, 1.4, m.r], [0, 0, 0], 0.02);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.put(q.star, i % 2 ? C.gold : C.verm, [Math.cos(a) * m.r * 0.68, 0.006, Math.sin(a) * m.r * 0.68], [0.17, 1, 0.17], [0, a, 0], 0); }
      P.flush(g); const plate = g.children.slice();
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 3), new THREE.MeshBasicMaterial({ color: '#ffe08a' })); arrow.rotation.z = -Math.PI / 2; arrow.userData.fx = true; g.add(arrow); g.position.set(m.x, m.y, m.z);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a > 0 && a < 0.7 ? Math.exp(-a * 5) : 0; for (const o of plate) o.position.y = Math.sin(a * 26) * k * 0.3; arrow.position.set(m.r + 0.5 + Math.sin(t * 4) * 0.15, 0.3, 0); });
      return g;
    }
    return null;
  },
  // 中間点は金の花のつぼみ。通るとひらく
  check(c, i, kit) {
    const grp = new THREE.Group(), P = painter(), g = geos(), at = [];
    const pos = c.x !== undefined ? [c.x + 0.2, (Array.isArray(c.h) ? c.h[0] : c.h), c.z + 0.2] : [0, 0, 0];
    P.put(g.pole, C.jade, [pos[0], pos[1] + 0.55, pos[2]], [0.045, 1.1, 0.045], [0, 0, 0], 0.02);
    for (const s of [-1, 1]) P.put(g.ball, C.leaf, [pos[0] + s * 0.16, pos[1] + 0.45, pos[2]], [0.18, 0.04, 0.09], [0, 0, s * 0.5], 0.02);
    P.flush(grp);
    const petal = new THREE.SphereGeometry(1, 8, 6).scale(0.1, 0.05, 0.2).translate(0, 0, 0.18);
    const mat = new THREE.MeshStandardMaterial({ color: C.rose, emissive: lin('#ffb040'), emissiveIntensity: 0.1, roughness: 0.6 });
    const head = new THREE.Group(); head.position.set(pos[0], pos[1] + 1.15, pos[2]);
    for (let k = 0; k < 7; k++) { const o = new THREE.Group(), p = new THREE.Mesh(petal, mat); o.rotation.y = k / 7 * TAU; o.add(p); head.add(o); at.push(p); }
    grp.add(head); let open = 0;
    kit.anim.push((t, w) => { open += ((w.checkIndex >= i ? 1 : 0) - open) * 0.08; for (const p of at) p.rotation.x = lerp(-1.35, -0.25, open); mat.emissiveIntensity = 0.1 + open * 1.1; });
    return grp;
  },
  goal(Gl, kit) {
    const grp = new THREE.Group(), x = Gl.x + Gl.w / 2, z = Gl.z + Gl.d / 2, ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 60).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffd060'), emissiveIntensity: 2.6 }));
    grp.add(ring); kit.anim.push((t) => ring.position.set(x, Gl.h + 0.5 + Math.sin(t * 2) * 0.18, z)); return grp;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [at, c] of [[0, '#16286e'], [0.3, '#3f5cb0'], [0.45, '#e7c27a'], [1, '#e8cf98']]) q.addColorStop(at, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    const { group, lv, anim, world } = kit, A = world.stage.about, g = geos(), ok = sight(lv), r = rng(20);
    S.h = null; S.done = 0; S.from = null; S.ratio = null; S.camera = null; S.fov = 32; S.look = [0, 0, 0]; S.anim = anim;
    // 頁の地面と、枠の外の夜
    const map = texOf('ground').clone(); map.needsUpdate = true;
    const sheet = (x0, z0, x1, z1, y, mat, rep) => { const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2); const uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + (x0 + x1) / 2) / rep, -(p.getZ(i) + (z0 + z1) / 2) / rep); const m = new THREE.Mesh(geo, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; group.add(m); return m; };
    S.page = new THREE.MeshStandardMaterial({ map, roughness: 1 });
    sheet(-22, -22, 84, 68, -3, S.page, 26);
    const night = new THREE.MeshBasicMaterial({ color: C.night, fog: false });
    for (const [x0, z0, x1, z1] of [[84, -90, 220, 220], [-90, 68, 84, 220], [-90, -90, 84, -22], [-90, -22, -22, 68]]) sheet(x0, z0, x1, z1, -3.05, night, 9);
    const P = painter();
    frameStrip(P, -22, -22, 84, -22, -2.9); frameStrip(P, -22, -22, -22, 68, -2.9); frameStrip(P, 84, -22, 84, 68, -2.89); frameStrip(P, -22, 68, 69, 68, -2.9); frameStrip(P, 82, 68, 84, 68, -2.9);
    // 破れた枠: 尾羽が抜ける所は金の切れ端がめくれる
    for (let i = 0; i < 26; i++) { const x = 68 + r() * 15; P.put(g.box, [C.gold, C.lapis, C.verm, C.cream][i % 4], [x, -2.6 + r() * 2.2, 68 + (r() - 0.3) * 4], [0.3 + r() * 1.4, 0.05, 0.2 + r() * 0.5], [r() * 1.6 - 0.8, r() * 6, r() * 1.6 - 0.8], 0.03); }
    P.flush(group, false);
    for (let i = 0; i < 70; i++) {
      const x = -60 + r() * 220, z = -60 + r() * 200; if (x < 88 && z < 72 && x > -26 && z > -26) continue;
      for (let k = 0; k < 3; k++) P.put(g.ring, k % 2 ? '#3f5cb0' : C.gold, [x + k * 1.3, -2.9, z - k * 1.3], [1.6 - k * 0.4, 0.3, 1.6 - k * 0.4], [0, 0, 0], 0);
    }
    P.flush(group, false);
    // 隠し・飾り。道を隠さない場所にだけ置く
    const scatter = (x0, z0, x1, z1, n, top, rad, put) => { let done = 0; for (let i = 0; i < n * 8 && done < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), y = -3; if (!ok(x, z, y + top, rad)) continue; put(x, y, z, done++); } };
    // 表紙と頁のまわりは低い花、庭は糸杉と花木、岩山は珊瑚の岩
    scatter(-8, -8, 30, 20, 19, 10, 1.6, (x, y, z, i) => (i % 3 ? cypress(P, x, y, z, 2.3 + r()) : blossom(P, x, y, z, 2.4, i % 2 ? C.rose : C.white, i + 3)));
    scatter(4, 14, 34, 46, 29, 10.5, 1.4, (x, y, z, i) => (i % 2 ? cypress(P, x, y, z, 2.2 + r() * 1.4) : blossom(P, x, y, z, 2.6 + r(), [C.rose, C.white, C.verm][i % 3], i + 40)));
    P.flush(group);
    scatter(22, 4, 70, 30, 24, 11, 2.6, (x, y, z, i) => rockPile(P, x, y, z, 4 + r() * 2.5, 4 + r() * 5, i + 80, 5));
    scatter(30, 36, 50, 66, 16, 8, 2.4, (x, y, z, i) => rockPile(P, x, y, z, 3.5 + r() * 2, 2.5 + r() * 3.5, i + 140, 5));
    P.flush(group, false);
    scatter(-14, -14, 80, 66, 140, 1, 0.3, (x, y, z, i) => tuft(P, x, y, z, [C.verm, C.white, C.lapis, C.rose, C.gold][i % 5], 1.3 + r()));
    P.flush(group, false);
    // 道を下から支える岩の柱
    for (const [x, y, z] of [[3, 12, 2.5], [17.5, 10.5, 4], [18, 9.35, 16], [19.5, 8.8, 28], [30.5, 8.8, 29], [43.8, 8.1, 28.8], [48.7, 6.8, 36.4], [49, 6, 48], [60, 5.9, 48], [74.7, 4.25, 48], [101.3, 0.6, 82.2]]) rockPile(P, x, -3, z, 3.4, y + 1.6, Math.round(x * 7), 5);
    P.flush(group, false);
    // 庭の水路と、花壇
    for (let i = 0; i < 90; i++) { const x = 15.3 + r() * 8.4, z = 25.3 + r() * 6.4; if (Math.abs(x - 19) < 1.5 || Math.abs(z - 29) < 1.2) continue; tuft(P, x, 8.8, z, [C.verm, C.white, C.rose, C.gold][i % 4], 0.45); }
    P.flush(group);
    this.pavilion(P, group); this.secrets(kit, P);
    birdKing(kit); finale(kit);
    this.feathers(kit, A);
    // 渦の雲。昼は白、夜の側は藍と金
    const day = [cloudCard(1, C.white, C.lapis), cloudCard(2, '#ffe8c8', C.verm), cloudCard(3, '#d8ecf4', C.teal)];
    const dusk = [cloudCard(4, '#3f5cb0', C.gold), cloudCard(5, '#7a5aa8', '#f4d27a'), cloudCard(6, '#e8d4e8', C.lapis)];
    const clouds = [];
    [[66, 9, 38, 8], [72, 12, 28, 10], [86, 8, 42, 9], [60, 2, 62, 6], [90, 6, 56, 7], [42, 0, 64, 7], [96, 10, 38, 9], [6, 13, -8, 9], [40, 16, 0, 11], [-10, 12, 24, 8], [64, 0.5, 46, 7], [86, 0, 52, 8], [80, 2, 34, 6]].forEach(([x, y, z, w], i) => clouds.push(card(group, day[i % 3], [x, y, z], w, w)));
    [[62, -1.5, 82, 9], [72, -1, 92, 11], [86, -0.5, 66, 10], [92, -1.6, 94, 12], [104, -1, 68, 9], [112, -0.5, 86, 11], [80, -2, 104, 10], [104, -2, 102, 9], [54, -1.8, 74, 8], [116, 1, 72, 8], [88, 2.5, 58, 7]].forEach(([x, y, z, w], i) => clouds.push(card(group, dusk[i % 3], [x, y, z], w, w)));
    const moon = canvasTex(256, (c) => { c.fillStyle = C.ink; c.beginPath(); c.arc(128, 128, 116, 0, TAU); c.fill(); c.fillStyle = '#ffe49a'; c.beginPath(); c.arc(128, 128, 108, 0, TAU); c.fill(); c.strokeStyle = C.gold; c.lineWidth = 8; curl(c, 128, 128, 80, 1, 2, C.gold, 8); });
    card(group, moon, [88, 7, 68], 4.4, 4.4);
    const home = clouds.map((c) => c.position.clone());
    anim.push((t) => clouds.forEach((c, i) => { c.position.x = home[i].x + Math.sin(t * 0.25 + i) * 0.7; c.position.z = home[i].z - Math.sin(t * 0.25 + i) * 0.7; }));
    // 巣の山: まわりの峰
    for (const [x, z, h, w] of [[101.3, 82.2, 3.4, 6], [95, 85, 2.6, 4.5], [105, 76, 3.6, 4.5], [97.5, 89, 1.6, 4], [108, 82, 2.4, 4], [94, 71, 2, 3.5], [106, 90, 1.2, 3.5]]) rockPile(P, x, -3.2, z, w, h, Math.round(x + z), 6);
    P.flush(group, false);
    // 星と金の粉
    const stars = [], sr = rng(5); for (let i = 0; i < 1800; i++) { const x = -40 + sr() * 200, z = -40 + sr() * 200; if (x < 84 && z < 68 && x > -22 && z > -22) continue; stars.push(x, -2.8, z); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    const star = canvasTex(64, (c) => { c.fillStyle = '#ffe9a8'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 4 === 0 ? 30 : i % 2 ? 9 : 16; c[i ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * q, 32 + Math.sin(a) * q); } c.fill(); });
    const pts = new THREE.Points(sg, new THREE.PointsMaterial({ map: star, alphaTest: 0.5, size: 1.1, fog: false })); pts.userData.fx = true; group.add(pts);
    anim.push((t) => { if (S.water) S.water.offset.set(-(t * 0.22) % 1, 0); });
  },
  // あずまや: 正面から見た壁を、床の後ろにそのまま立てる
  pavilion(P, group) {
    const map = canvasTex(1024, (c, s) => {
      paper(c, s, '#e9d6a4', rng(12), 80); c.strokeStyle = C.ink;
      const rect = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); c.lineWidth = 5; c.strokeRect(x, y, w, h); };
      const arch = (x, y, w, h, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + h * 0.38); c.quadraticCurveTo(x, y + h * 0.1, x + w / 2, y); c.quadraticCurveTo(x + w, y + h * 0.1, x + w, y + h * 0.38); c.lineTo(x + w, y + h); c.closePath(); c.fill(); c.lineWidth = 7; c.strokeStyle = C.gold; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = C.ink; c.stroke(); };
      rect(0, 0, s, 170, C.lapis); for (let x = 40; x < s; x += 92) { c.save(); c.translate(x, 86); curl(c, 0, 0, 52, 1, x, C.gold, 5); flower(c, 24, 6, C.white); c.restore(); }
      rect(0, 170, s, 56, C.verm); for (let x = 20; x < s; x += 56) { c.save(); c.translate(x, 198); flower(c, 17, 4, C.gold); c.restore(); }
      for (let i = 0; i < 3; i++) { const x = 46 + i * 326; arch(x, 260, 280, 640, i === 1 ? '#16286e' : '#2f8f9d'); if (i === 1) { for (let k = 0; k < 40; k++) { c.fillStyle = C.gold; c.beginPath(); c.arc(x + 30 + (k * 97) % 220, 420 + (k * 61) % 440, 4, 0, TAU); c.fill(); } c.save(); c.translate(x + 140, 660); curl(c, 0, 0, 110, 1, 1, '#38b0a0', 8); for (let k = 0; k < 7; k++) { c.save(); c.translate(Math.cos(k) * 80, Math.sin(k * 2.2) * 120); flower(c, 26, 5, k % 2 ? C.rose : C.white); c.restore(); } c.restore(); } else for (let y = 430; y < 880; y += 90) for (let xx = x + 55; xx < x + 260; xx += 85) { c.save(); c.translate(xx, y); for (let k = 0; k < 4; k++) leafShape(c, 0, 0, k * TAU / 4, 40, C.cream); flower(c, 18, 6, C.verm); c.restore(); } }
      rect(0, 900, s, 124, '#b8402c'); for (let x = 0; x < s; x += 64) rect(x + 10, 920, 44, 86, x % 128 ? C.jade : C.gold);
    });
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.14, side: THREE.DoubleSide });
    const hall = new THREE.Group(); hall.position.set(34.5, 7.6, 21.5); hall.rotation.y = Math.PI / 4;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 5.4), mat); wall.position.y = 2.7; wall.receiveShadow = true; hall.add(wall);
    const Q = painter(), g = geos();
    Q.put(g.box, C.verm, [0, 5.55, 0], [9, 0.3, 0.8]); Q.put(g.box, C.gold, [0, 5.8, 0], [9.4, 0.18, 1]);
    const dome = new THREE.LatheGeometry([[1.9, 0], [2.3, 0.6], [2.15, 1.35], [1.2, 2.1], [0.45, 2.55], [0.02, 3]].map((p) => new THREE.Vector2(p[0], p[1])), 20);
    Q.put(dome, '#2f8f9d', [0, 5.8, -0.6], [1, 1, 0.5], [0, 0, 0], 0.06);
    for (let i = 0; i < 9; i++) Q.put(g.star, C.gold, [(i - 4) * 0.42, 6.55 + Math.sin(i * 1.5) * 0.2, 0.6], [0.17, 1, 0.17], [Math.PI / 2, 0, 0], 0);
    Q.put(g.pole, C.gold, [0, 9.1, -0.6], [0.06, 0.8, 0.06]); Q.put(g.ball, C.gold, [0, 9.55, -0.6], [0.24, 0.24, 0.24]);
    for (const x of [-4.3, -1.42, 1.42, 4.3]) { Q.put(g.pole, C.verm, [x, 2.7, 0.2], [0.13, 5.4, 0.13]); Q.put(g.ball, C.gold, [x, 5.4, 0.2], [0.24, 0.2, 0.24]); }
    Q.flush(hall); group.add(hall);
    const base = painter(); rockPile(base, 34.5, -3, 21.5, 5, 9, 66, 9); base.flush(group);
  },
  secrets(kit, P) {
    const { group, anim } = kit, g = geos();
    const build = (at, f) => { const o = new THREE.Group(), Q = painter(); f(Q); Q.flush(o); o.position.set(...at); group.add(o); return o; };
    // 1 縁飾りのうさぎ: 玉が近づくと顔を出して耳を立てる
    const rabbit = build([22, 10.5, 2], (Q) => { Q.put(g.ball2, C.white, [0, 0.36, 0], [0.42, 0.36, 0.34]); Q.put(g.ball2, C.white, [0.12, 0.82, 0.12], [0.27, 0.25, 0.25]); for (const s of [-1, 1]) { Q.put(g.ball, C.white, [0.08 + s * 0.1, 1.24, 0.1 - s * 0.1], [0.08, 0.32, 0.06], [0, 0.7, s * 0.18]); Q.put(g.low, C.ink, [0.3 + s * 0.09, 0.88, 0.3 - s * 0.09], [0.045, 0.055, 0.045], [0, 0, 0], 0); } Q.put(g.low, C.rose, [0.34, 0.77, 0.34], [0.06, 0.045, 0.06], [0, 0, 0], 0); });
    build([22, 10.2, 2], (Q) => { for (let i = 0; i < 9; i++) Q.put(g.ball, i % 2 ? C.leaf : C.jade, [(i % 3 - 1) * 0.36, 0.1, (Math.floor(i / 3) - 1) * 0.36], [0.34, 0.2, 0.34]); rockPile(Q, 0, -13.2, 0, 2.6, 12.6, 17); });
    let up = 0;
    anim.push((t, w) => { const b = w.ball, near = Math.hypot(b.x - 20, b.z - 2.5) < 4.5 ? 1 : 0; up += (near - up) * 0.06; rabbit.position.y = 9.55 + up * 1.0 + Math.sin(t * 3) * 0.03 * up; });
    // 2 眠る岩の顔: そばを通ると片目をあける
    const face = build([41.5, 5.6, 36.5], (Q) => { rockPile(Q, 0, -8.4, 0, 3.6, 7.2, 222, 8); Q.put(knob(91), C.peach, [0, 0.6, 0], [1.7, 1.9, 1.5], [0, 0.4, 0], 0.06);
      for (const [x, y, z, k, h, c] of [[-0.9, 2.1, -0.4, 0.8, 1.5, C.lilac], [-0.2, 2.6, 0.6, 0.55, 1.2, C.rose], [-0.5, 0.2, 1.7, 0.8, 1.3, C.teal], [0.1, -0.4, -1.6, 0.9, 1.5, C.rose], [0.9, -1, 0.4, 1.1, 0.8, C.peach]]) Q.put(knob(92), c, [x, y, z], [k, h, k], [0, x * 3, 0.1], 0.05, 0.3); });
    const eyes = [], look = V3(0.71, 0.3, -0.05);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(1.62 + (s < 0 ? -0.35 : 0), 1.0, s * 0.62 + 0.45); e.rotation.y = 0.55;
      const white = new THREE.Mesh(g.ball, solid(C.white)); white.scale.set(0.12, 0.26, 0.3); const pupil = new THREE.Mesh(g.ball, solid(C.ink)); pupil.scale.set(0.07, 0.13, 0.13); pupil.position.x = 0.11;
      const lid = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 6, 16, Math.PI), solid(C.ink)); lid.rotation.set(Math.PI, Math.PI / 2, 0); lid.position.x = 0.14;
      e.add(white, pupil, lid); face.add(e); eyes.push({ white, pupil, lid, s });
    }
    const nose = new THREE.Mesh(g.ball2, solid('#d98a78')); nose.scale.set(0.34, 0.5, 0.26); nose.position.set(1.72, 0.45, 0.62); face.add(nose);
    let awake = 0;
    anim.push((t, w) => { const b = w.ball; awake += ((Math.hypot(b.x - 47, b.z - 36) < 5 ? 1 : 0) - awake) * 0.05; for (const e of eyes) { const open = e.s > 0 ? awake : 0; e.white.visible = e.pupil.visible = open > 0.15; e.white.scale.y = 0.26 * open; e.pupil.scale.y = 0.13 * open; e.lid.position.y = open * 0.27; } });
    // 3 金の空の端に置き忘れた絵筆と絵の具皿(外し)
    build([80.5, 4.9, 42], (Q) => {
      Q.put(g.pole, '#d9b06a', [0, 0.2, 0], [0.16, 5.2, 0.16], [0, 0.7, 1.52]); Q.put(g.pole, C.gold, [2.0, 0.34, -1.68], [0.2, 0.7, 0.2], [0, 0.7, 1.52]);
      Q.put(g.cone, '#3f64b8', [2.55, 0.36, -2.15], [0.2, 0.95, 0.2], [0, 0.7, -1.62]);
      for (const [x, z, c] of [[-1.2, -1.8, C.verm], [0.3, -2.9, C.lapis], [-2.6, -0.6, C.jade]]) { Q.put(g.pole, C.white, [x, 0, z], [0.75, 0.25, 0.75]); Q.put(g.disc, c, [x, 0.14, z], [0.55, 1, 0.55], [0, 0, 0], 0); }
      for (let i = 0; i < 6; i++) Q.put(g.ball, C.white, [-1 + i * 0.7, -0.55, -1.4 - (i % 2)], [0.9, 0.4, 0.9]);
    });
    // 4 水路の魚: ときどき跳ねる
    const fish = build([0, 0, 0], (Q) => { Q.put(g.ball, C.verm, [0, 0, 0], [0.34, 0.17, 0.12]); Q.put(g.cone, C.gold, [-0.4, 0, 0], [0.17, 0.26, 0.06], [0, 0, -1.57]); Q.put(g.low, C.ink, [0.2, 0.05, 0.11], [0.04, 0.04, 0.04], [0, 0, 0], 0); });
    anim.push((t) => { const k = (t % 3.2) / 0.9; fish.visible = k < 1; fish.position.set(20.1 - k * 0.9, 8.9 + Math.sin(k * Math.PI) * 1.4, 17 + k * 1.3); fish.rotation.set(0, -2.1, lerp(1.1, -1.1, k)); });
    const lid = canvasTex(1024, (c, s) => {
      paper(c, s, '#6e2320', rng(33), 260);
      const frame = (m, w, col2) => { c.strokeStyle = col2; c.lineWidth = w; c.strokeRect(m, m, s - 2 * m, s - 2 * m); };
      frame(30, 26, C.gold); frame(70, 46, C.lapis); frame(104, 12, C.gold); frame(132, 6, C.gold);
      for (let i = 0; i < 9; i++) for (const [x, y] of [[100 + i * 103, 70], [100 + i * 103, 954], [70, 100 + i * 103], [954, 100 + i * 103]]) { c.save(); c.translate(x, y); flower(c, 24, 6, C.gold, C.verm); c.restore(); }
      c.save(); c.translate(s / 2, s / 2);
      for (const [n, rr, len, fill] of [[20, 190, 130, C.gold], [16, 130, 120, C.lapis], [12, 70, 110, C.gold]]) for (let k = 0; k < n; k++) { const a = k / n * TAU; leafShape(c, Math.cos(a) * rr, Math.sin(a) * rr, a, len, fill); }
      flower(c, 110, 8, C.verm); c.restore();
      for (const [x, y] of [[250, 250], [774, 250], [250, 774], [774, 774]]) for (let k = 0; k < 4; k++) curl(c, x + Math.cos(k * TAU / 4) * 46, y + Math.sin(k * TAU / 4) * 46, 56, k % 2 ? 1 : -1, k * 1.6, C.gold, 7);
    });
    const lidMat = new THREE.MeshStandardMaterial({ map: lid, roughness: 0.6, emissive: lin('#ffffff'), emissiveMap: lid, emissiveIntensity: 0.16, side: THREE.DoubleSide });
    const book = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), lidMat); book.position.set(-3.6, 13.6, 1.4); book.rotation.set(-0.34, Math.PI / 2.5, 0, 'YXZ'); book.receiveShadow = true; group.add(book);
    // 表紙の後ろに、めくれた頁の束
    build([0, 11.6, 0], (Q) => { for (let i = 0; i < 9; i++) Q.put(g.box, i % 3 ? C.cream : C.gold, [-0.3 - i * 0.42, -0.1 + Math.sin(i / 8 * 2.4) * 2.2, 2.5], [0.55, 0.08, 5 - i * 0.12], [0, 0, -Math.cos(i / 8 * 2.4) * 0.75], 0.03); Q.put(g.box, '#6e2320', [3, -0.75, 2.5], [6.5, 0.5, 5.5]); });
  },
  // 旅で拾う 5 枚の羽。ゴールで一羽の鳥になる
  feathers(kit, A) {
    const { group, anim } = kit, g = geos(), cols = [C.verm, C.jade, C.lapis, C.gold, C.rose], list = [];
    cols.forEach((c, i) => {
      const o = new THREE.Group(), Q = painter();
      Q.put(g.ball, c, [0, 0, 0], [0.14, 0.62, 0.04], [0, 0, 0], 0.03); Q.put(g.ball, C.gold, [0, 0.22, 0], [0.09, 0.14, 0.055], [0, 0, 0], 0); Q.put(g.pole, C.white, [0, -0.2, 0.01], [0.018, 1.2, 0.018], [0, 0, 0], 0);
      Q.flush(o, false); group.add(o); list.push({ o, got: false });
    });
    const bird = new THREE.Group(), Q = painter();
    Q.put(g.ball2, C.teal, [0, 0, 0], [0.62, 0.42, 0.42]); Q.put(g.ball2, C.verm, [0.55, 0.45, 0], [0.27, 0.26, 0.24]); Q.put(g.cone, C.gold, [0.92, 0.42, 0], [0.09, 0.34, 0.09], [0, 0, -1.7]);
    for (const s of [-1, 1]) Q.put(g.low, C.ink, [0.68, 0.52, s * 0.2], [0.045, 0.05, 0.03], [0, 0, 0], 0);
    Q.put(g.ball, C.peach, [0.2, -0.12, 0], [0.45, 0.3, 0.34], [0, 0, 0], 0);
    for (let i = 0; i < 3; i++) ribbon(Q, [[0.45, 0.66, 0], [0.1 - i * 0.12, 1.02 - i * 0.08, 0], [-0.4 - i * 0.2, 0.9 - i * 0.2, 0]], 0.09, [[C.verm, C.gold, C.rose], [C.jade, C.gold, C.teal], [C.lapis, C.white, C.lilac]][i]);
    Q.flush(bird); group.add(bird); bird.visible = false;
    const wings = [-1, 1].map((side) => {
      const wing = new THREE.Group(), R = painter();
      for (let i = 0; i < 7; i++) { const a = i / 6; R.put(g.ball, cols[i % 5], [-a * 0.55 + 0.15, a * 0.06, side * (0.55 + 0.35 * Math.sin(a * 2.4))], [0.16, 0.05, 0.55 + 0.25 * Math.sin(a * 2.6)], [0, side * (-0.25 - a * 0.8), 0], 0.025); }
      R.flush(wing, false); wing.position.set(0, 0.18, side * 0.2); bird.add(wing); return { wing, side };
    });
    const [nx, nz] = [A.NEST.x, A.NEST.z]; let form = 0, last = 0, doneAt = null;
    anim.push((t, w) => {
      if (w.t < last) for (const f of list) f.got = false;
      last = w.t;
      const b = w.ball;
      doneAt = w.done ? doneAt ?? t : null;
      form = doneAt === null ? 0 : clamp((t - doneAt) / 2.2, 0, 1);
      let k = 0;
      bird.visible = w.done && form > 0.4; bird.position.set(nx, A.NEST.y + 1.7 + Math.sin(t * 3) * 0.2, nz); bird.scale.setScalar(smooth(0.4, 1, form) * 1.7); bird.rotation.y = -2.36; bird.updateMatrix();
      for (const { wing, side } of wings) wing.rotation.x = side * (-0.35 - Math.sin(t * 5) * 0.4);
      list.forEach((f, i) => {
        const [x, y, z] = A.FEATHERS[i];
        if (!f.got && Math.hypot(b.x - x, b.z - z) < 2.2) f.got = true;
        if (w.done) {
          // 鳥の尾の扇へ
          const e = smooth(0, 1, form), a = (i - 2) * 0.36;
          f.o.position.set(-1.25 * Math.cos(a * 0.7), 0.25 + Math.cos(a) * 0.35, Math.sin(a) * 1.1).applyMatrix4(bird.matrix);
          f.o.position.set(lerp(b.x, f.o.position.x, e), lerp(b.y + 1, f.o.position.y, e) + Math.sin(e * Math.PI) * 2, lerp(b.z, f.o.position.z, e));
          f.o.rotation.set(a, -2.36, 1.1, 'YXZ'); f.o.scale.setScalar(lerp(0.6, 1.4, e));
        } else if (f.got) {
          const a = t * 1.6 + k++ * 1.25; f.o.position.set(b.x + Math.cos(a) * 0.95, b.y + 0.55 + Math.sin(a * 2) * 0.12, b.z + Math.sin(a) * 0.95); f.o.rotation.set(0.5, -a, 0.4); f.o.scale.setScalar(0.5);
        } else { f.o.position.set(x, y + 1.3 + Math.sin(t * 2 + i) * 0.18, z); f.o.rotation.set(0, t + i, 0.45); f.o.scale.setScalar(0.85); }
      });
    });
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, ball, camera, dt } = env, b = w.ball;
    const want = b.x + b.z; S.h = S.h === null ? want : S.h + (want - S.h) * (1 - Math.exp(-1.8 * dt));
    let i = 0; while (i < HOURS.length - 2 && S.h > HOURS[i + 1].at) i++;
    const P = HOURS[i], Q = HOURS[i + 1], k = clamp((S.h - P.at) / (Q.at - P.at), 0, 1);
    const mix = (key) => col(P[key]).lerp(col(Q[key]), k), num = (key) => lerp(P[key], Q[key], k);
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(-14, 32, 16);
    fill.color.copy(mix('sky')); fill.groundColor.copy(mix('gr')); fill.intensity = num('fill'); rim.color.copy(mix('sky'));
    haze.color.copy(mix('haze')); haze.near = num('near'); haze.far = num('far');
    scene.environmentIntensity = num('env');
    if (S.page) S.page.color.copy(mix('page'));
    // 岩山は 1 枚の頁として引き、尾羽は鳥の方へ振り向く
    const rocks = b.x > 40 && b.x < 53 && b.z > 27 && b.z < 46, tail = b.z > 57 && b.x < 92, start = b.x + b.z < 9;
    const fov = tail ? 46 : rocks ? 45 : b.fly ? 40 : start ? 29 : 33;
    let look = rocks ? [-2.5, 0, -1] : [0, 0, 0];
    S.camera = camera;
    const king = S.king, head = king.localToWorld(V3(0, 1.5, 0)), ballAt = ball.getWorldPosition(V3(0, 0, 0));
    const show = tail && !w.done;
    // 玉はいつも世界の原点の近く。鳥との差だけを使う
    if (show) look = head.clone().sub(ballAt).multiplyScalar(camera.aspect < 1 ? 0.64 : 0.56).toArray();
    const q = 1 - Math.exp(-1.4 * dt);
    S.fov += (fov - S.fov) * q; S.look = S.look.map((v, n) => v + (look[n] - v) * q);
    camera.fov = S.fov; camera.updateProjectionMatrix();
    camera.lookAt(...S.look);
    S.wide = S.wide || 1;
    let wide = 1;
    if (show) {
      // 冠羽と翼の先と玉が切れない画角まで広げる
      camera.updateMatrixWorld();
      for (const p of [king.localToWorld(V3(0, 7, 0)), king.localToWorld(V3(8, 2, 0)), king.localToWorld(V3(-8, 2, 0)), ballAt.clone()]) { p.sub(ballAt).project(camera); wide = Math.max(wide, Math.abs(p.x) / (camera.aspect < 1 ? 1.25 : 0.96), Math.abs(p.y) / 0.92); }
      wide = Math.min(wide, 1.7);
    }
    S.wide += (wide - S.wide) * q;
    camera.fov = 2 * Math.atan(Math.tan(S.fov * Math.PI / 360) * S.wide) * 180 / Math.PI; camera.updateProjectionMatrix();
    S.done = w.done ? S.done + dt : 0;
    if (w.done) close(camera); else { S.from = null; S.hug.visible = S.frame.visible = false; }
    camera.far = Math.max(camera.far, camera.position.length() + 130);
  },
};
