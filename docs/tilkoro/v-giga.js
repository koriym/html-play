// 「うさぎとかえるの絵巻」の見た目。白い和紙と濃淡の墨だけで描き、朱は終わりの印だけに使う
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng, lin } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, INK = '#191512', PAPER = '#f3ecda', SHU = '#c8341c';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const q = clamp((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const tex = (w, h, draw, seed = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(seed));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// ───── 筆
// 点を通る曲線を細かく刻む
function curve(pts, step = 3) {
  const out = [], get = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let s = 0; s < n; s++) {
      const t = s / n;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
  }
  out.push(pts[pts.length - 1]); return out;
}
// 入りと抜きで細くなり、途中で太さが揺れる筆の線。dry でかすれる
function stroke(g, r, pts, w, o = {}) {
  const P = curve(pts, w < 3 ? 0.3 : Math.max(2, w * 0.3)), n = P.length, L = [], R = [], ph = r() * TAU;
  const color = o.color || INK, head = o.head ?? 0.45, tail = o.tail ?? 0.18;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const k = (head + (1 - head) * smooth(0, 0.18, t)) * (tail + (1 - tail) * smooth(0, 0.35, 1 - t)) * (1 + 0.22 * Math.sin(t * 9 + ph) + (r() - 0.5) * 0.16), h = w * k / 2;
    const nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h;
    L.push([P[i][0] + nx, P[i][1] + ny]); R.push([P[i][0] - nx, P[i][1] - ny]);
  }
  g.fillStyle = color; g.globalAlpha = o.alpha ?? 1;
  g.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill();
  if (o.dry) {
    g.strokeStyle = color;
    for (let k = 0; k < 6; k++) {
      const off = (r() - 0.5) * w * 1.3, from = (r() * n * 0.6) | 0;
      g.lineWidth = w < 3 ? w * 0.1 : Math.max(0.7, w * 0.06); g.globalAlpha = (o.alpha ?? 1) * (0.35 + r() * 0.4); g.beginPath();
      for (let i = from; i < n; i++) g[i > from ? 'lineTo' : 'moveTo'](P[i][0] + off, P[i][1] + off * 0.6);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}
const poly = (g, pts, color, a = 1) => { g.fillStyle = color; g.globalAlpha = a; g.beginPath(); curve(pts, 4).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); g.globalAlpha = 1; };
const oval = (cx, cy, rx, ry, rot = 0, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
const dot = (g, x, y, r, color = INK, a = 1) => { g.fillStyle = color; g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };
// 薄墨のぼかし
function wash(g, r, x, y, rx, ry, a = 0.1, color = '60,52,42') {
  for (let k = 0; k < 5; k++) {
    g.fillStyle = `rgba(${color},${a * (0.5 + r() * 0.8)})`; g.beginPath();
    for (let i = 0; i <= 18; i++) { const q = i / 18 * TAU, m = 0.75 + r() * 0.4; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * rx * m, y + Math.sin(q) * ry * m); }
    g.closePath(); g.fill();
  }
}

// 掛け合わせて使う古びた紙。白地に、繊維・しみ・折れ
const ageCanvas = (g, W, H, r, base = '#ffffff') => {
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const wrap = (draw) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.save(); g.translate(ox, oy); draw(); g.restore(); } };
  const spot = (x, y, q, a, c) => wrap(() => { const v = g.createRadialGradient(x, y, 0, x, y, q); v.addColorStop(0, `rgba(${c},${a})`); v.addColorStop(0.7, `rgba(${c},${a * 0.6})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(x - q, y - q, q * 2, q * 2); });
  for (let i = 0; i < 26; i++) spot(r() * W, r() * H, 30 + r() * 100, 0.05 + r() * 0.07, '150,110,60');
  for (let i = 0; i < 90; i++) spot(r() * W, r() * H, 2 + r() * r() * 11, 0.18 + r() * 0.3, '135,82,38');
  for (let i = 0; i < 2600; i++) {
    const x = r() * W, y = r() * H, d = r() * TAU, l = 4 + r() * r() * 22, light = r() < 0.4, a = 0.12 + r() * 0.22, w = 0.7 + r();
    wrap(() => { g.strokeStyle = light ? `rgba(255,250,232,${a * 2})` : `rgba(96,72,44,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(d) * l * 0.5 + 3, y + Math.sin(d) * l * 0.5, x + Math.cos(d) * l, y + Math.sin(d) * l); g.stroke(); });
  }
  for (let i = 0; i < 4; i++) {
    let y = r() * H, x = r() * W; const pts = [[x, y]];
    for (let k = 0; k < 6; k++) pts.push([x += (r() - 0.5) * 26, y += 40 + r() * 40]);
    for (const [dx, c] of [[0, 'rgba(90,66,40,.22)'], [2.5, 'rgba(255,250,235,.65)']]) wrap(() => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); pts.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px + dx, py)); g.stroke(); });
  }
};
const ageTex = tex(1024, 1024, (g, W, H, r) => ageCanvas(g, W, H, r), 17);
ageTex.wrapS = ageTex.wrapT = THREE.RepeatWrapping;
// 障子ごしの低い日。格子の影が、ななめに長く落ちる
const SUN = { uDay: { value: 1 }, uSlide: { value: 0 } };
const SHOJI = `uniform float uDay, uSlide;
float shojiBar(float x, float pitch, float half_) { float d = abs(fract(x / pitch + .5) - .5) * pitch; return 1. - smoothstep(half_, half_ + .32, d); }
vec3 shoji(vec2 w) {
  float u = w.x * .94 - w.y * .34 + uSlide, v = w.y * .88 + w.x * .47 + uSlide * .5;
  float bar = max(shojiBar(u, 4.2, .22), shojiBar(v, 7.5, .22));
  bar = max(bar, shojiBar(u, 16.8, 1.1));
  return mix(vec3(1.), mix(vec3(1.09, 1.05, .97), vec3(.66, .66, .72), bar), uDay);
}
`;
function shojiLit(sh) {
  Object.assign(sh.uniforms, SUN);
  sh.vertexShader = 'varying vec2 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xz;');
  sh.fragmentShader = 'varying vec2 vW;\n' + SHOJI + sh.fragmentShader;
}

// ───── 立て看板の絵。足もとを原点にして、撮る向き(+x,+z)へ少し寝かせて立てる
const cardGeo = (w, h, lean = 0.38) => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0).rotateX(-lean).rotateY(Math.PI / 4);
const inkMat = (map, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }, o));
let shadowMap = null;
const shadowTex = () => shadowMap ||= tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(30,20,8,.8)'); q.addColorStop(1, 'rgba(30,24,18,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
const flat = (map, w, d, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }, o))); m.userData.fx = true; return m; };
// ───── 原画の切り抜き(立版古)。絵は鳥獣戯画の甲巻そのまま
const PIC = { kusa1: [640, 412], kusa2: [460, 580], kusa3: [351, 640], eboshi: [500, 640], hakikaeru: [663, 770], hayasu: [411, 600], hayasu2: [506, 680], hishaku: [504, 649], hotoke: [513, 900], iki: [710, 476], kenbutsu: [344, 640], kumi: [632, 800], nokezoru: [471, 480], oi: [640, 568], okyo: [717, 785], oyumi: [338, 760], sakasa: [738, 629], saru: [800, 582], uzukumaru: [424, 450], warai: [480, 640], yumi: [431, 900] };
const pics = {};
function pic(file) {
  if (pics[file]) return pics[file];
  const blank = document.createElement('canvas'); blank.width = blank.height = 2;
  const t = new THREE.Texture(blank); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (file.startsWith('scroll')) { const c = blank.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 2, 2); }
  t.needsUpdate = true;
  const img = new Image();
  img.onload = () => { t.dispose(); t.image = img; t.needsUpdate = true; };
  img.src = new URL(`./p-giga-${file}.webp`, import.meta.url).href;
  return pics[file] = t;
}
Object.keys(PIC).forEach(pic);
pic('han');
const mats = {};
const faceMat = (name) => mats[name] ||= Object.assign(new THREE.MeshStandardMaterial({ map: pic(name), alphaTest: 0.5, roughness: 0.92, color: '#bdb6a6', emissive: '#bdb6a6', emissiveMap: pic(name), emissiveIntensity: 0.72, side: THREE.DoubleSide }), {
  onBeforeCompile: (sh) => {
    sh.uniforms.age = { value: ageTex };
    sh.fragmentShader = 'uniform sampler2D age;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= texture2D(age, vMapUv * .8).rgb;');
  },
});
const edgeMat = (name) => mats['e' + name] ||= new THREE.MeshBasicMaterial({ map: pic(name), alphaTest: 0.5, color: '#7d7060', side: THREE.DoubleSide, toneMapped: false });
// h は立て絵の高さ(マス)。厚紙の小口は、少しずらして重ねた紙で見せる
function kami(name, h, { flip = false, shadow = true, lean = 0.3, turn = 0 } = {}) {
  if (name === 'iki') {
    const g = new THREE.Group(), line = new THREE.Mesh(new THREE.PlaneGeometry(h * PIC.iki[0] / PIC.iki[1], h).translate(0, h / 2, 0), inkMat(pic('iki'), { transparent: true, depthWrite: false, alphaTest: 0.02 }));
    line.userData.fx = true; line.rotation.order = 'YXZ'; line.rotation.set(-lean, Math.PI / 4 + turn, 0); g.add(line);
    return g;
  }
  const w = h * PIC[name][0] / PIC[name][1], g = new THREE.Group(), card = new THREE.Group();
  const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
  if (flip) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  const front = new THREE.Mesh(geo, faceMat(name)); front.castShadow = true; front.userData.fx = true; card.add(front);
  for (let k = 1; k <= 5; k++) { const m = new THREE.Mesh(geo, edgeMat(name)); m.position.set(k * 0.022, -k * 0.008, -k * 0.022); m.userData.fx = true; card.add(m); }
  card.rotation.order = 'YXZ'; card.rotation.set(-lean, Math.PI / 4 + turn, 0); g.add(card);
  if (shadow) { const s = flat(shadowTex(), Math.max(1.6, w * 1.15), Math.max(1, w * 0.55)); s.rotation.y = Math.PI / 4 + turn; s.position.y = 0.02; g.add(s); }
  g.userData.card = card;
  return g;
}
const put = (g, o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
// 道の外に立つ絵は、紙を重ねた台と黒漆の脚で下の絵巻から支える
let daiMats = null;
function stand(G, o, x, y, z, floorY = 4.6) {
  daiMats ||= [new THREE.MeshStandardMaterial({ color: '#1c1512', roughness: 0.22, metalness: 0.2 }), new THREE.MeshStandardMaterial({ color: '#16100e', roughness: 0.18, metalness: 0.25 })];
  const card = o.userData.card.children[0].geometry.parameters.width;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(Math.min(3.6, card * 0.85), 0.28, 1.1), daiMats[0]); slab.rotation.y = Math.PI / 4; slab.position.set(x, y - 0.15, z); slab.castShadow = slab.receiveShadow = true;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.3, y - floorY - 0.3, 14), daiMats[1]); leg.position.set(x, (y - 0.3 + floorY) / 2, z); leg.castShadow = true;
  G.add(slab, leg);
  return put(G, o, x, y, z);
}
function cast(G, anim) {
  // 1 巻き出し: 見送り
  put(G, kami('uzukumaru', 3.41), 58.6, 16, -2.6);
  // 3 谷川: 水遊びのうさぎと、蓮の葉の上で跳ねるかえる
  stand(G, kami('hishaku', 4.54), 40, 14.5, -4.4);
  const hop = put(G, kami('nokezoru', 3.12), 37.3, 14.22, -4.6);
  let hopped = null;
  anim.push((t, w) => {
    if (!w.found.has('frog')) hopped = null; else if (hopped === null) hopped = w.t;
    const a = hopped === null ? -1 : w.t - hopped;
    hop.position.y = 14.22 + (a >= 0 && a < 0.9 ? Math.sin(a / 0.9 * Math.PI) * 2.2 : 0);
  });
  // 4 弓: 大弓を引くかえる
  stand(G, kami('oyumi', 6.25), 22.6, 14.5, -4.3);
  // 5 追いかけっこの見物
  stand(G, kami('uzukumaru', 3.55, { flip: true }), 4.6, 13.2, 8);
  stand(G, kami('kenbutsu', 4.54, { flip: true }), 4.4, 13.2, 15.5);
  // 6 相撲: 組み合う二匹と、囃すうさぎ、笑い転げるかえる
  stand(G, kami('kumi', 4.83), -1, 12.2, 20.8);
  stand(G, kami('hayasu', 3.9), 3.6, 12.2, 20.6);
  stand(G, kami('hayasu2', 4), 6.8, 12.2, 21);
  const warai = stand(G, kami('warai', 4.2), -5.2, 12.2, 20.4);
  anim.push((t, w) => { warai.userData.card.rotation.z = w.found.has('drum') ? Math.sin(t * 8) * 0.12 : 0; });
  // 7 かえるの仏さまと、お経の猿
  stand(G, kami('hotoke', 7.38), -17.4, 9.2, 20.6);
  put(G, kami('okyo', 5.4), -13, 9.2, 21.8);
  put(G, kami('eboshi', 3.69, { flip: true }), -21, 9.2, 22);
  // 9 秋草に隠れたうさぎ
  const hare = put(G, kami('uzukumaru', 3.41), -30.8, 15.6, 22.4);
  anim.push((t, w) => { const on = w.found.has('hare'); hare.scale.y += ((on ? 1 : 0.42) - hare.scale.y) * 0.12; });
  // 11 巻き終わり: 踊りの見物
  stand(G, kami('eboshi', 4.83), -52.6, 12.4, 36.8);
  put(G, kami('kenbutsu', 4.54), -55.2, 12.4, 39.4);
  stand(G, kami('hayasu', 4.26, { flip: true }), -57.4, 12.4, 43);
}
// 秋草の行灯。炎だけがゆっくり揺れる
function andon(G, anim, x, y, z) {
  const g = new THREE.Group(), lq = new THREE.MeshStandardMaterial({ color: '#16100e', roughness: 0.18, metalness: 0.25 });
  const paper = new THREE.MeshStandardMaterial({ color: '#d8c9a4', roughness: 0.9, emissive: '#ff9c3c', emissiveIntensity: 0.9 });
  const shade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, 0.95), paper); shade.position.y = 1.25; g.add(shade);
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.3, 0.09), lq); p.position.set(dx * 0.5, 1.15, dz * 0.5); p.castShadow = false; g.add(p); }
  for (const h of [0.45, 2.05]) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 1.14), lq); r.position.y = h; g.add(r); }
  const light = new THREE.PointLight('#ffb060', 30, 16, 1.6); light.position.set(0.7, 2.5, 0.7); g.add(light);
  anim.push((t) => { const k = 1 + 0.06 * Math.sin(t * 1.35) + 0.02 * Math.sin(t * 0.83 + 1); light.intensity = 30 * k; paper.emissiveIntensity = 0.9 * k; });
  put(G, g, x, y, z);
}

// ───── 紙
const fibers = (g, r, W, H, n, a = 0.14) => {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, d = r() * TAU, l = 3 + r() * 11;
    g.strokeStyle = r() < 0.6 ? `rgba(120,98,64,${a * (0.4 + r())})` : `rgba(255,253,244,${a * 3 * r()})`; g.lineWidth = 0.6 + r();
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(d) * l * 0.5 + (r() - 0.5) * 5, y + Math.sin(d) * l * 0.5, x + Math.cos(d) * l, y + Math.sin(d) * l); g.stroke();
  }
};
// 道と床の紙。絵の台紙の薄い肌色で、下の絵巻より明るい
const roadTex = tex(1024, 1024, (g, W, H, r) => {
  ageCanvas(g, W, H, r, '#b89c76');
  // 紙の継ぎ目
  g.fillStyle = 'rgba(100,72,40,.28)'; g.fillRect(0, 0, 3, H); g.fillStyle = 'rgba(255,250,234,.6)'; g.fillRect(3, 0, 3, H);
}, 5);
roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
// 道の面に、原画の地の線を薄墨で置く。位置は面の座標(ステージは傾くので世界座標を使わない)。4 コマは左から 波・草・土の線・秋草
function roadMat() {
  const m = new THREE.MeshStandardMaterial({ map: roadTex, vertexColors: true, roughness: 1, emissive: '#fff', emissiveMap: roadTex, emissiveIntensity: 0.03 });
  const ji = pic('jimon');
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uJi = { value: ji };
    sh.vertexShader = 'varying vec3 vJiP; varying float vJiUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vJiP = transformed; vJiUp = objectNormal.y;`);
    sh.fragmentShader = 'uniform sampler2D uJi; varying vec3 vJiP; varying float vJiUp;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec2 q = vec2(vJiP.x - vJiP.z, -(vJiP.x + vJiP.z)) * 0.7071 / 3.2;
        vec2 id = floor(q), f = fract(q);
        float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
        bool water = vJiP.x > 30.0 && vJiP.x < 46.0, night = vJiP.x < -23.0;
        bool sumo = vJiP.x > -9.0 && vJiP.x < 9.0 && vJiP.z > 17.0;
        float c = water ? 0.0 : night ? 3.0 : sumo ? 2.0 : vJiP.x > 4.0 && vJiP.x < 30.0 ? 1.0 : 2.0;
        float there = step(h, water ? 1.0 : 0.72) * step(0.6, vJiUp);
        if (fract(h * 7.0) > 0.5) f.x = 1.0 - f.x;
        vec2 dx = dFdx(q) * vec2(0.25, 1.0), dy = dFdy(q) * vec2(0.25, 1.0);
        float ink = textureGrad(uJi, vec2((c + f.x) * 0.25, f.y), dx, dy).r;
        diffuseColor.rgb *= 1.0 - smoothstep(0.02, 0.75, 1.0 - ink) * (night ? 0.38 : water ? 0.82 : 0.66) * there;
      }`);
  };
  return m;
}
// 側面は重ねた紙の小口。道の面より暗くして、ふちを光らせない
const sideTex = tex(256, 64, (g, W, H, r) => {
  g.fillStyle = '#8c7a59'; g.fillRect(0, 0, W, H);
  for (let y = 6; y < H; y += 7) {
    g.fillStyle = 'rgba(58,44,26,.5)'; g.fillRect(0, y, W, 2);
    g.fillStyle = 'rgba(232,214,176,.3)'; g.fillRect(0, y + 2, W, 1);
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(40,32,20,${0.08 + r() * 0.18})`; g.fillRect(r() * W, r() * H, 1 + r() * 7, 1); }
  g.fillStyle = '#9c8964'; g.fillRect(0, 0, W, 6);
}, 8);
sideTex.wrapS = THREE.RepeatWrapping;

// ───── 下に広がる絵巻。右端(始まり)から左へ、玉の進みと同じ向きに流れる
// 絵巻の中心線(左上へ進む)と、そこからの幅
const AXIS = (() => { const a = [57, -6], b = [-57, 36], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), u = [d[0] / l, d[1] / l]; return { a, u, n: [-u[1], u[0]], l }; })();
const along = (t, off) => [AXIS.a[0] + AXIS.u[0] * t + AXIS.n[0] * off, AXIS.a[1] + AXIS.u[1] * t + AXIS.n[1] * off];
// 手前の巻は 8 紙(64px/マス)、奥の巻は 6 紙(42.7px/マス)
const HON = { off: 2.6, h: 12, from: -10, to: 137 }, TSUGI = { off: 15.8, h: 12, from: 3, to: 108 };
['scroll1', 'scroll2', 'scroll3'].forEach(pic);
// 紙の繊維を、低い横からの光で浮かせた地
const grainTex = tex(512, 512, (g, W, H, r) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    const x = r() * W, y = r() * H, a = r() * TAU, l = 6 + r() * r() * 46, w = 0.7 + r() * 1.6;
    const path = (dx, dy, c) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { if (x + ox < -60 || x + ox > W + 60 || y + oy < -60 || y + oy > H + 60) continue; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + ox + dx, y + oy + dy); g.quadraticCurveTo(x + ox + dx + Math.cos(a) * l * 0.5 + 4, y + oy + dy + Math.sin(a) * l * 0.5, x + ox + dx + Math.cos(a) * l, y + oy + dy + Math.sin(a) * l); g.stroke(); } };
    path(1.2, 1.2, 'rgba(0,0,0,.28)'); path(-0.6, -0.6, 'rgba(255,255,255,.34)');
  }
}, 33);
grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.colorSpace = THREE.NoColorSpace;
// 和紙。墨はわずかにつやがあり、紙は光を吸う。継ぎ目は絵巻の向きに直角
function washi(map) {
  const m = new THREE.MeshStandardMaterial({ map, color: '#98897a', roughness: 0.95, emissive: '#9c865f', emissiveIntensity: 0.02 });
  m.onBeforeCompile = (sh) => {
    shojiLit(sh);
    sh.uniforms.grain = { value: grainTex }; sh.uniforms.age = { value: ageTex };
    sh.fragmentShader = 'uniform sampler2D grain, age; float paper;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
paper = smoothstep(.05,.55,diffuseColor.r/diffuse.r);
diffuseColor.rgb *= 1. + (texture2D(grain, vW/7.).r - .5) * .5 * (.35 + .65*paper);
diffuseColor.rgb *= mix(vec3(1.), texture2D(age, vW/15.).rgb, paper);
float along_ = dot(vW - vec2(${AXIS.a[0].toFixed(1)}, ${AXIS.a[1].toFixed(1)}), vec2(${AXIS.u[0].toFixed(4)}, ${AXIS.u[1].toFixed(4)}));
float joint = fract(along_/11.3)*11.3;
diffuseColor.rgb *= 1. - .28*(1. - smoothstep(.04,.1,abs(joint-.1))) + .14*(1. - smoothstep(.05,.14,abs(joint-.3)));
diffuseColor.rgb *= shoji(vW);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.34, roughnessFactor, paper);');
  };
  return m;
}
// 巻きぐせのゆるい波
const curl = (t, o) => 0.16 * Math.sin(t * 0.55 + o * 0.12) + 0.07 * Math.sin(t * 1.7 - o * 0.4);
// t0..t1 × o0..o1 の波打つ紙。uv は (t, o) から決める
function sheet(t0, t1, o0, o1, y, uvOf) {
  const nt = Math.max(1, Math.ceil((t1 - t0) / 0.8)), no = 6, pos = [], uv = [], idx = [];
  for (let i = 0; i <= nt; i++) for (let j = 0; j <= no; j++) {
    const t = t0 + (t1 - t0) * i / nt, o = o0 + (o1 - o0) * j / no, [x, z] = along(t, o);
    pos.push(x, y + curl(t, o), z); uv.push(...uvOf(t, o));
  }
  for (let i = 0; i < nt; i++) for (let j = 0; j < no; j++) { const a = i * (no + 1) + j, b = a + no + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.index.array.reverse(); g.computeVertexNormals(); }
  return g;
}
const addTo = (G, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; G.add(m); return m; };
function ground(G, y) {
  const plain = washi(null), frac = (s) => (t, o) => [t / 12, (o - s.off) / 12 + 0.5];
  const clothTex = tex(256, 256, (g, W, H) => {
    g.fillStyle = '#34383c'; g.fillRect(0, 0, W, H);
    for (let y = 0; y <= H; y += 64) for (let x = 0; x <= W; x += 64) { const o = (y / 64) % 2 * 32; g.strokeStyle = '#8b8f86'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + o + Math.cos(k * TAU / 4) * 9, y + Math.sin(k * TAU / 4) * 9, 9, 0, TAU); g.stroke(); } }
  }, 62);
  clothTex.wrapS = clothTex.wrapT = THREE.RepeatWrapping;
  // 表装の裂は絹。斜めの光で浮く
  const silk = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.42, metalness: 0.15 });
  for (const s of [HON, TSUGI]) for (const [a, b] of [[-6.6, -6], [6, 6.6]]) addTo(G, sheet(s.from, s.to, s.off + a, s.off + b, y + 0.01, (t, o) => [t / 3, (o - s.off) / 3]), silk);
  const half = (file, t0, t1, u) => addTo(G, sheet(t0, t1, HON.off - 6, HON.off + 6, y + 0.02, (t, o) => [u(t), (o - HON.off) / HON.h + 0.5]), washi(pic(file)));
  // t = -4 が本紙の右端。8192px = 128 マス
  half('scroll1', -4, 60, (t) => (60 - t) / 64);
  half('scroll2', 60, 124, (t) => (124 - t) / 64);
  addTo(G, sheet(HON.from, -4, HON.off - 6, HON.off + 6, y + 0.02, frac(HON)), plain);
  addTo(G, sheet(124, HON.to, HON.off - 6, HON.off + 6, y + 0.02, frac(HON)), plain);
  addTo(G, sheet(8, 104, TSUGI.off - 6, TSUGI.off + 6, y + 0.02, (t, o) => [(104 - t) / 96, (o - TSUGI.off) / TSUGI.h + 0.5]), washi(pic('scroll3')));
  addTo(G, sheet(TSUGI.from, 8, TSUGI.off - 6, TSUGI.off + 6, y + 0.02, frac(TSUGI)), plain);
  addTo(G, sheet(104, TSUGI.to, TSUGI.off - 6, TSUGI.off + 6, y + 0.02, frac(TSUGI)), plain);
  for (const s of [HON, TSUGI]) for (const t of [s.from, s.to]) scrollRod(G, t, s.off, 13.2, y);
  // 絵巻の下は畳。目の筋がそろって光る
  const tatami = tex(1024, 1024, (g, W, H, r) => {
    g.fillStyle = '#7b7e4c'; g.fillRect(0, 0, W, H);
    for (const [ox, top] of [[0, 0], [512, 512]]) {
      for (let y = top; y < top + 512; y += 7) for (let x = -14; x < W; x += 28) {
        const v = r() * 34 - 17, px = x + (y % 14 ? 14 : 0);
        g.fillStyle = `rgb(${132 + v},${130 + v},${80 + v})`; g.fillRect(px, y, 26, 5);
        g.fillStyle = 'rgba(245,240,205,.28)'; g.fillRect(px + 3, y + 1, 20, 1.5);
        g.fillStyle = 'rgba(30,28,18,.45)'; g.fillRect(px, y + 5, 28, 2);
      }
      // 短い辺の合わせ目と、長い辺の縁の裂
      g.fillStyle = '#2a2b26'; g.fillRect(ox, top, 6, 512);
      g.fillStyle = '#25282d'; g.fillRect(0, top, W, 34);
      g.strokeStyle = 'rgba(190,190,170,.55)'; g.lineWidth = 2;
      for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, top + 17); g.lineTo(x + 16, top + 6); g.lineTo(x + 32, top + 17); g.lineTo(x + 16, top + 28); g.closePath(); g.stroke(); }
    }
  }, 61);
  tatami.wrapS = tatami.wrapT = THREE.RepeatWrapping; tatami.repeat.set(16, 16);
  const mat = new THREE.MeshStandardMaterial({ map: tatami, roughness: 0.62, color: '#bfc6b4' });
  mat.onBeforeCompile = (sh) => { shojiLit(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= shoji(vW);'); };
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), mat);
  outer.receiveShadow = true; put(G, outer, 0, y - 0.2, 20);
}

// ───── 道の縁の筆の線。玉の少し先まで描かれていく
const DRAW = { uDraw: { value: 0 } };
let route = [];
const routeAt = (x, z) => {
  let best = 1e9, s = 0;
  for (let i = 1; i < route.length; i++) {
    const [ax, az, as] = route[i - 1], [bx, bz, bs] = route[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2;
    if (d < best) { best = d; s = as + (bs - as) * t; }
  }
  return s;
};
const revealed = (map) => {
  const m = new THREE.MeshBasicMaterial({ map, alphaTest: 0.01, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDraw = DRAW.uDraw;
    sh.vertexShader = 'attribute float s; varying float vS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = s;');
    sh.fragmentShader = 'uniform float uDraw; varying float vS;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vS > uDraw) discard;');
  };
  return m;
};
// かすれた線の絵。u は線の向き、v は太さ
const brushTex = tex(2048, 128, (g, W, H, r) => {
  // 太い所と細い所がある 1 本の線。上下に余白を残して、帯の端を見せない
  const top = [], low = [], k = TAU / W;
  for (let x = 0; x <= W; x += 8) {
    const w = 38 + 16 * Math.sin(x * k * 2 + 1) + 7 * Math.sin(x * k * 5), y = 64 + 6 * Math.sin(x * k * 3 + 2);
    top.push([x, y - w / 2]); low.push([x, y + w / 2]);
  }
  g.filter = 'blur(1.2px)'; g.fillStyle = INK; g.beginPath(); [...top, ...low.reverse()].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill();
  // かすれは線の片側だけに、細く抜く
  g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.strokeStyle = '#000';
  for (let i = 0; i < 46; i++) {
    const x = r() * (W - 520) + 10, y = 66 + r() * 18, l = 80 + r() * r() * 420;
    g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 4); g.stroke();
  }
  g.filter = 'none'; g.globalCompositeOperation = 'source-over';
}, 12);
brushTex.wrapS = THREE.RepeatWrapping;
// 2 点の列(下の辺と上の辺)を帯にする
function band(lo, hi, u0 = 0) {
  const pos = [], uv = [], s = [], idx = []; let u = u0;
  for (let i = 0; i < lo.length; i++) {
    if (i) u += Math.hypot(lo[i][0] - lo[i - 1][0], lo[i][2] - lo[i - 1][2]) / 6;
    const q = routeAt(lo[i][0], lo[i][2]);
    pos.push(...lo[i], ...hi[i]); uv.push(u, 0, u, 1); s.push(q, q);
    if (i) { const n = i * 2; idx.push(n - 2, n, n - 1, n - 1, n, n + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(idx);
  return g;
}
function edges(kit) {
  const { lv } = kit, geos = [], smoke = [], r = rng(7);
  // 手すりは立った墨の線
  lv.rails.forEach((q, i) => {
    if (q.gate) return;
    const hh = q.e[1], base = [0, 1, 2].map((k) => q.c[k] - q.v[k] * (hh - 0.05)), L = q.e[0], n = Math.max(2, Math.ceil(L * 2));
    const tall = Math.min(hh * 2.6, 0.66), lo = [], hi = [], post = hh > 0.6;
    for (let j = 0; j <= n; j++) {
      const t = -L + 2 * L * j / n, p = [0, 1, 2].map((k) => base[k] + q.u[k] * t);
      if (post && j % 9 === 4) smoke.push(p);
      lo.push([p[0], p[1] - 0.04, p[2]]); hi.push([p[0], p[1] + (post ? 0.3 : tall * (0.7 + 0.25 * Math.sin(t * 2.3 + i))), p[2]]);
    }
    geos.push(band(lo, hi, r()));
    // 高い風よけは、細い線をまばらに重ねる
  });
  // 曲がる道は、両の縁の上に寝かせた 1 本の線
  for (const q of lv.sheets) {
    for (const j of [0, q.nv]) {
      const row = Array.from({ length: q.nu + 1 }, (_, i) => q.pts[j * (q.nu + 1) + i]), inner = Array.from({ length: q.nu + 1 }, (_, i) => q.pts[(j ? j - 1 : 1) * (q.nu + 1) + i]);
      const mix = (p, o, k, dy) => [p[0] + (o[0] - p[0]) * k, p[1] + (o[1] - p[1]) * k + dy, p[2] + (o[2] - p[2]) * k];
      geos.push(band(row.map((p, i) => mix(p, inner[i], -0.04, 0.035)), row.map((p, i) => mix(p, inner[i], 0.42, 0.035)), r()));
    }
  }
  const m = new THREE.Mesh(mergeGeometries(geos), revealed(brushTex)), o = new THREE.Group();
  m.frustumCulled = false; m.userData.fx = true; o.add(m);
  for (const p of smoke) o.add(plume(p[0], p[1], p[2], 2.8, 0.15, kit.anim));
  return o;
}

// ───── 絵の中の道具
let lacquer = null, ivory = null;
// 軸は黒漆、軸先は象牙
function scrollRod(G, t, off, width, y) {
  lacquer ||= new THREE.MeshStandardMaterial({ color: '#16100e', roughness: 0.16, metalness: 0.25 });
  ivory ||= new THREE.MeshStandardMaterial({ color: '#e6dcc0', roughness: 0.32 });
  const g = new THREE.Group(), cyl = (r, l, m) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 32).rotateX(Math.PI / 2), m);
  const body = cyl(0.85, width + 0.4, lacquer); body.castShadow = true; g.add(body);
  for (const s of [-1, 1]) {
    const neck = cyl(0.42, 0.7, lacquer); neck.position.z = s * (width / 2 + 0.5);
    const knob = cyl(0.7, 0.9, ivory); knob.position.z = s * (width / 2 + 1.25);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 12), ivory); cap.scale.z = 0.35; cap.position.z = s * (width / 2 + 1.7);
    g.add(neck, knob, cap);
  }
  const [x, z] = along(t, off); g.position.set(x, y + 0.8, z); g.rotation.y = Math.atan2(AXIS.n[0], AXIS.n[1]); G.add(g);
}

function build(kit) {
  const { group: G, anim } = kit, gy = 4.6;
  route = []; { let s = 0; for (const p of kit.path) { const z = p[1], prev = route[route.length - 1]; if (prev) s += Math.hypot(p[0] - prev[0], z - prev[1]); route.push([p[0], z, s]); } }
  ground(G, gy);
  G.add(edges(kit));
  const total = route[route.length - 1][2];

  // 道を描いていく大きな筆
  const brush = new THREE.Group(), bamboo = new THREE.MeshBasicMaterial({ color: '#786a4e' }), black = new THREE.MeshBasicMaterial({ color: '#100d0b' });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.3, 12), bamboo); stem.position.y = 1.75;
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.3, 14), black); ferrule.position.y = 0.6;
  const tip = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.09, 0.09], [0.19, 0.27], [0.2, 0.4], [0.15, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 18), black);
  brush.add(stem, ferrule, tip); brush.userData.fx = true; brush.scale.setScalar(1.45); G.add(brush);
  // 玉の下の淡いにじみ。夜の墨の上では行灯の色で玉が見分けられる
  const halo = flat(tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 14, 64, 64, 63); q.addColorStop(0, 'rgba(255,252,240,.95)'); q.addColorStop(0.55, 'rgba(255,252,240,.8)'); q.addColorStop(1, 'rgba(255,252,240,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), 1.7, 1.7, { polygonOffsetFactor: -5 });
  const lamp = new THREE.Color('#ffa950');
  G.add(halo);
  const splat = tex(128, 128, (g, W, H, r) => { poly(g, oval(64, 64, 30, 24, 0.4), INK); for (let i = 0; i < 11; i++) { const a = r() * TAU, d = 30 + r() * 28; dot(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 2 + r() * 6); } }, 14);
  const MARKS = 70, trail = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: splat, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }), MARKS), mo = new THREE.Object3D(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  trail.userData.fx = true; trail.frustumCulled = false; G.add(trail);
  for (let i = 0; i < MARKS; i++) trail.setMatrixAt(i, none);
  let drop = 0, dx = 0, dz = 0;
  anim.push((t, w) => {
    const b = w.ball;
    if (!b.ground || b.dead || Math.hypot(b.x - dx, b.z - dz) < 0.75) return;
    dx = b.x; dz = b.z; mo.position.set(b.x, b.y - 0.285, b.z); mo.rotation.y = drop * 2.4; mo.scale.setScalar(0.3 + (drop * 37 % 11) / 30); mo.updateMatrix();
    trail.setMatrixAt(drop++ % MARKS, mo.matrix); trail.instanceMatrix.needsUpdate = true;
  });
  let seen = 0, last = 0;
  anim.push((t, w) => {
    const b = w.ball, here = routeAt(b.x, b.z);
    if (w.t < last) seen = 0; last = w.t;
    if (!b.dead) seen = Math.max(seen, here);
    const d = Math.min(total + 2, seen + 9 + Math.min(1, w.t / 1.6) * 4 - (1 - Math.min(1, w.t / 1.6)) * 8);
    DRAW.uDraw.value = d;
    let i = 1; while (i < route.length - 1 && route[i][2] < d) i++;
    const [ax, az, as] = route[i - 1], [bx, bz, bs] = route[i], k = clamp((d - as) / (bs - as || 1), 0, 1);
    const x = ax + (bx - ax) * k, z = az + (bz - az) * k, under = w.below?.(x, 60, z);
    brush.visible = d < total + 1;
    brush.position.set(x - 0.9 + Math.sin(t * 7) * 0.5, (under?.y ?? under ?? b.y) + 0.06 + Math.abs(Math.sin(t * 5)) * 0.1, z - 0.9 + Math.cos(t * 7) * 0.5);
    brush.rotation.set(0.35 + Math.sin(t * 7) * 0.12, 0, -0.35);
    const floor = b.ground && !b.dead;
    const night = 1 - SUN.uDay.value;
    halo.visible = !b.dead && night > 0.02; halo.scale.setScalar(floor ? 1 : 1.5); halo.position.set(b.x, b.y - 0.28, b.z);
    halo.material.color.copy(lamp); halo.material.opacity = 0.44 * night;
  });

  // 1 巻き出し: 硯と、かえるとうさぎの見送り
  const stone = new THREE.MeshStandardMaterial({ color: '#23201d', roughness: 0.35 });
  const inkstone = new THREE.Group(); inkstone.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 2.6), stone));
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28).rotateX(-Math.PI / 2), black); pool.position.set(0, 0.205, -0.45); inkstone.add(pool);
  put(G, inkstone, 60.4, 15.8, -4.4);

  // 蓮の葉の上のかえる。近づくと跳ねる
  const lily = flat(leafTex(), 2.6, 2.6); put(G, lily, 37.5, 14.2, -4.6);
  // 3 弓: うさぎが矢を射ると、的の木戸が倒れる
  const archer = stand(G, kami('yumi', 6.4), 19.6, 14.5, -4.2);
  const target = tex(512, 256, (g, W, H, r) => {
    g.save(); g.beginPath(); g.rect(24, 40, W - 48, H - 50); g.clip(); ageCanvas(g, W, H, r, '#d8c199'); g.restore();
    stroke(g, r, [[20, 42], [256, 30], [492, 42]], 30, { head: 1, tail: 0.8 });
    for (const x of [30, 482]) stroke(g, r, [[x, 20], [x - 4, 256]], 26, { head: 1, tail: 0.9 });
    for (const [q, w, from] of [[92, 19, -2], [56, 9, 1], [19, 17, -0.5]]) stroke(g, r, oval(256, 146, q, q, from, 18), w, { head: 1, tail: 0.15, dry: true, alpha: 0.86 });
  }, 31);
  const gate = new THREE.Group(), board = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5).translate(0, 0.75, 0), inkMat(target));
  board.rotation.y = Math.PI / 2; gate.add(board); put(G, gate, 21, 14.5, 0);
  const arrow = new THREE.Group();
  arrow.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.07), black));
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8).rotateZ(-Math.PI / 2), black); head.position.x = 1; arrow.add(head);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.025, 0.2), black); f.position.set(-0.75, 0, s * 0.11); f.rotation.y = s * 0.5; arrow.add(f); }
  G.add(arrow);
  anim.push((t, w) => {
    const a = w.shot === null ? -1 : w.t - w.shot, from = new THREE.Vector3(19.4, 15.8, -4.6), to = new THREE.Vector3(21, 15.4, 0);
    arrow.visible = a > 0.25 && a < 1.2;
    const k = clamp((a - 0.25) / 0.9, 0, 1);
    arrow.position.lerpVectors(from, to, k); arrow.position.y += Math.sin(k * Math.PI) * 1.4;
    arrow.rotation.set(0, Math.atan2(-(to.z - from.z), to.x - from.x), Math.cos(k * Math.PI) * 0.45);
    gate.rotation.z = w.found.has('gate') ? Math.PI / 2 * Math.min(1, ((w.t - w.shot - 1.2) * 2.4) ** 2) : 0;
    archer.scale.setScalar(a > 0 && a < 0.4 ? 1.1 : 1);
  });

  // 5 相撲: 土俵と、投げるかえる
  const ring = tex(512, 512, (g, W, H, r) => { stroke(g, r, oval(256, 256, 232, 232, -2, 26), 30, { head: 0.6, tail: 0.5, dry: true }); stroke(g, r, oval(256, 256, 190, 190, 1, 22), 8, { alpha: 0.6 }); }, 41);
  put(G, flat(ring, 5.6, 5.6), -0.9, 12.21, 25);
  // 太鼓
  const drum = new THREE.Group();
  const paperMat = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
  // 胴は木目、両端に鋲の点。横が胴まわり
  const wood = paperMat(tex(1024, 192, (g, W, H, r) => {
    ageCanvas(g, W, H, r, '#c4a472');
    for (let x = 14; x < W; x += 24 + r() * 26) stroke(g, r, [[x, 34], [x + (r() - 0.5) * 22, H / 2], [x + (r() - 0.5) * 14, H - 34]], 2 + r() * 3, { head: 0.3, tail: 0.1, dry: true, alpha: 0.55 });
    for (let i = 0; i < 16; i++) for (const y of [22, H - 22]) dot(g, (i + 0.5) * W / 16, y, 9);
  }, 95));
  const hide = (base, studs) => paperMat(tex(256, 256, (g, W, H, r) => {
    ageCanvas(g, W, H, r, base);
    stroke(g, r, oval(128, 128, 122, 122, -1.5, 22), 9, { head: 0.9, tail: 0.3, dry: true });
    if (studs) for (let i = 0; i < 16; i++) dot(g, 128 + Math.cos(i / 16 * TAU) * 109, 128 + Math.sin(i / 16 * TAU) * 109, 6);
  }, 96));
  const rim = hide('#c4a472', true);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.9, 40).rotateZ(Math.PI / 2), [wood, rim, rim]), face = new THREE.Mesh(new THREE.CircleGeometry(0.64, 40).rotateY(Math.PI / 2), hide('#e4d2a8', false)); face.position.x = 0.46;
  for (const x of [-0.45, 0.45]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.028, 6, 48).rotateY(Math.PI / 2), black); hoop.position.x = x; drum.add(hoop); }
  drum.add(barrel, face); drum.rotation.y = -Math.PI / 4; put(G, drum, -4.5, 13, 28.6);
  anim.push((t, w) => { const on = w.found.has('drum'); drum.scale.setScalar(on ? 1 + Math.max(0, Math.sin(t * 8)) * 0.07 : 1); });

  cast(G, anim);
  andon(G, anim, -25.6, 15.6, 22.2);

  // 7 秋草。原画の草むらをそのまま立てる
  const spots = [[-33.4, 30.5], [-24.6, 29.5], [-24, 34.6], [-33.8, 34], [-25.5, 39], [-34.5, 41.5], [-38.8, 34.6], [-31, 42.5], [-42.5, 37.8], [-44, 47], [-38, 46], [-52.5, 36], [-57.5, 41], [-48, 36.5], [-55, 48], [-30, 20.5], [-27, 20.8], [-33.5, 27]];
  const r = rng(62), o = new THREE.Object3D();
  ['kusa1', 'kusa2', 'kusa3'].forEach((name, n) => {
    const h = n === 2 ? 5 : 4, w = h * PIC[name][0] / PIC[name][1];
    const places = spots.filter((_, i) => i % 3 === n).flatMap(([x, z]) => [0, 1].map(() => [x + (r() - 0.5) * 2.4, z + (r() - 0.5) * 2.4, 0.6 + r() * 0.5]));
    const grass = new THREE.InstancedMesh(cardGeo(w, h, 0.3), inkMat(pic(name), { alphaTest: 0.25, color: '#fff' }), places.length);
    anim.push((t) => { places.forEach(([x, z, k], i) => { o.position.set(x, 4.6, z); o.scale.setScalar(k * 1.2); o.rotation.z = Math.sin(t * 1.1 + i + n) * 0.03; o.updateMatrix(); grass.setMatrixAt(i, o.matrix); }); grass.instanceMatrix.needsUpdate = true; });
    grass.frustumCulled = false; grass.userData.fx = true; G.add(grass);
  });
}

let leafMap = null;
function leafTex() {
  return leafMap ||= tex(512, 512, (g, W, H, r) => {
    const rim = Array.from({ length: 27 }, (_, i) => { const a = i / 26 * TAU, m = i % 2 ? 236 : 246; return [256 + Math.cos(a) * m, 256 + Math.sin(a) * m]; });
    poly(g, rim, '#bdb298'); for (let i = 0; i < 8; i++) wash(g, r, 140 + r() * 230, 140 + r() * 230, 60, 60, 0.07);
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; stroke(g, r, [[256, 256], [256 + Math.cos(a + 0.1) * 120, 256 + Math.sin(a + 0.1) * 120], [256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224]], 9, { head: 1, tail: 0.1 }); }
    stroke(g, r, rim, 18, { head: 0.7, tail: 0.7, dry: true }); dot(g, 256, 256, 22);
  }, 71);
}
// 薄墨の煙が立ちのぼる
function plume(x, y, z, high, wide, anim) {
  const map = tex(128, 256, (g, W, H, r) => { stroke(g, r, [[64, 250], [30, 190], [96, 130], [44, 70], [70, 8]], 14, { alpha: 0.75, tail: 0.1, dry: true }); stroke(g, r, [[74, 230], [100, 180], [60, 140], [30, 110], [50, 80]], 7, { alpha: 0.5 }); }, 81);
  const n = 7, im = new THREE.InstancedMesh(cardGeo(1, 2, 0.2), new THREE.MeshBasicMaterial({ map, opacity: 0.38, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), n), o = new THREE.Object3D();
  im.userData.fx = true; im.frustumCulled = false;
  anim.push((t) => { for (let i = 0; i < n; i++) { const k = (i / n + t * 0.17) % 1, s = (0.4 + k * 1.1) * Math.min(1, Math.min(k * 5, (1 - k) * 3)); o.position.set(x + Math.sin(k * 6 + i) * wide, y + k * high, z + Math.cos(k * 5 + i) * wide); o.scale.set(s * 1.3, s, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; });
  return im;
}

// ───── 仕掛けの見た目
function mover(m, kit) {
  const g = new THREE.Group(), { anim } = kit;
  const follow = () => anim.push(() => g.position.set(m.px, m.py, m.pz));
  if (m.type === 'slider' || m.type === 'bump') {
    const name = { monkeyrun: 'saru', chaser: 'oi' }[m.skin] || 'nokezoru', a = kami(name, name === 'nokezoru' ? 2 : 2.6); g.add(a);
    follow();
    // 絵は右向き。左へ走るときは裏返す
    let prev = null;
    anim.push(() => { if (prev !== null && Math.abs(m.px - prev) > 0.001 && m.type === 'slider') a.userData.card.scale.x = m.px > prev ? 1 : -1; prev = m.px; });
  } else if (m.skin === 'leafboat') {
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(1.38, 40).rotateX(-Math.PI / 2), inkMat(leafTex(), { alphaTest: 0.5 })); leaf.position.y = 0.004; g.add(leaf);
    const under = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.8, 0.3, 32), new THREE.MeshBasicMaterial({ color: '#2b251d' })); under.position.y = -0.16; g.add(under);
    const stemM = new THREE.MeshBasicMaterial({ color: '#1c1813' });
    for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.075, 8, 36, Math.PI * 0.55), stemM); rim.rotation.set(-Math.PI / 2, 0, s * Math.PI / 2 - Math.PI * 0.275); rim.position.y = 0.3; g.add(rim); }
    const rower = kami('hakikaeru', 3.8, { shadow: false }); rower.position.set(-0.2, 0, -1.6); g.add(rower);
    follow();
  } else if (m.skin === 'enso') {
    const map = tex(512, 512, (c, W, H, r) => { ageCanvas(c, W, H, r, '#d8c199'); stroke(c, r, oval(256, 256, 178, 178, -1.2, 24).slice(0, 23), 72, { head: 0.9, tail: 0.15, dry: true }); dot(c, 262, 250, 20); }, 91);
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 56).rotateX(-Math.PI / 2), inkMat(map)); top.position.y = 0.004; g.add(top);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.94, 0.3, 56, 1, true), new THREE.MeshBasicMaterial({ color: '#2b251d', side: THREE.DoubleSide })); side.position.y = -0.15; g.add(side);
    g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; });
  } else if (m.skin === 'sumo') {
    // 玉は画面の左上へ飛ぶので、かえるは右手前に構える
    const ready = kami('hakikaeru', 5.8), toss = kami('hakikaeru', 6.6);
    const breath = kami('iki', 6 * 266 / 768, { shadow: false }); breath.position.set(-1.2, 5.6, 1.1); toss.add(breath);
    for (const f of [ready, toss]) { f.position.set(1.8, 0, -1); g.add(f); }
    const flyer = kami('sakasa', 5.4, { shadow: false }); g.add(flyer);
    const mark = flat(tex(128, 128, (c, W, H, r) => { stroke(c, r, oval(64, 64, 50, 50, -1, 14), 14, { head: 0.8, dry: true }); dot(c, 64, 64, 9); }, 93), 1.5, 1.5); mark.position.y = 0.03; g.add(mark);
    // 投げた瞬間の筆の放射と、玉が引く墨の尾
    const burst = flat(tex(512, 512, (c, W, H, r) => { for (let i = 0; i < 34; i++) {
      if (i % 7 === 3) continue;
      const q = i / 34 * TAU + r() * 0.16, from = 80 + r() * 80, to = from + (i % 4 ? 30 + r() * 60 : 110 + r() * 60);
      stroke(c, r, [[256 + Math.cos(q) * from, 256 + Math.sin(q) * from], [256 + Math.cos(q) * Math.min(252, to), 256 + Math.sin(q) * Math.min(252, to)]], 3 + r() * r() * 34, { head: 1, tail: 0.02, dry: true });
    } }, 94), 7, 7);
    burst.position.y = 0.05; g.add(burst);
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: '#15110e' }), 14), o = new THREE.Object3D();
    drops.userData.fx = true; drops.frustumCulled = false; g.add(drops);
    anim.push((t, w) => {
      const b = w.ball, air = w.t - m.hit, flying = air >= 0 && air < 1.8 && !b.ground && !b.dead;
      drops.visible = flying; burst.visible = air >= 0 && air < 0.9;
      if (burst.visible) { burst.scale.setScalar(0.5 + Math.min(1, air * 4) * 0.8); burst.material.opacity = 1 - smooth(0.45, 0.9, air); }
      if (!flying) return;
      for (let i = 0; i < 14; i++) {
        const q = Math.min(air, (i + 1) * 0.045);
        o.position.set(b.x - m.x - (b.vx || 0) * q + Math.sin(i * 7) * 0.1 * i / 4, b.y - m.y - (b.vy || 0) * q - 8 * q * q, b.z - m.z - (b.vz || 0) * q + Math.cos(i * 5) * 0.1 * i / 4);
        o.scale.setScalar((1 - i / 15) * (i % 3 ? 0.75 : 1.05)); o.updateMatrix(); drops.setMatrixAt(i, o.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    });
    g.position.set(m.x, m.y, m.z);
    anim.push((t, w) => {
      const a = w.t - m.hit, on = a >= 0 && a < 1.8;
      ready.visible = !on; toss.visible = on; ready.position.y = Math.abs(Math.sin(t * 3)) * 0.12;
      flyer.visible = on && a > 0.04;
      // はじめは手を離れた所で形を見せ、それから玉と並んで飛ぶ
      const k = smooth(0.35, 1.1, a), b = w.ball, mix = (from, to) => from + (to - from) * k;
      flyer.position.set(mix(1.7 - a, b.x - m.x - 2.3), mix(2.0 + a * 2.4, b.y - m.y - 1.2), mix(9.0 + a, b.z - m.z + 6.1));
      flyer.userData.card.rotation.z = a * 1.4;
      mark.visible = !on && !w.done;
    });
  } else return null;
  return g;
}
function float(f) {
  const g = new THREE.Group(), anim = [];
  for (const [dx, dz] of [[0.3, 0.3], [2.6, 2.6], [0.4, 2.6], [2.5, 0.5]]) g.add(plume(f.x + dx, f.y1 - 0.5, f.z + dz, f.y0 - f.y1, 0.25, anim));
  g.userData.tick = anim; return g;
}
// 朱の印。着くと上から押されて、赤い印影が残る
function goal(G) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  // 印影は原画のうさぎを白く彫り残したもの
  const print = pic('han');
  const mark = flat(print, 6, 6, { opacity: 1 }); mark.rotation.y = Math.PI / 4; mark.position.set(cx, G.h + 0.025, cz); g.add(mark);
  const guide = flat(pic('han'), 6, 6, { opacity: 0.2 });
  guide.rotation.y = Math.PI / 4; guide.position.copy(mark.position); g.add(guide);
  // 巻き終わりの奥書
  const colophon = tex(1024, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.fillStyle = '#141210'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 58px "Hiragino Mincho ProN", serif';
    g.fillText('国立国会図書館', W / 2, 62); g.fillText('『高山寺蔵鳥羽僧正鳥獣戯画』', W / 2, 132); g.fillText('を加工', W / 2, 202);
  }, 1);
  const note = flat(colophon, 5.6, 1.4, { polygonOffsetFactor: -4 });
  note.rotation.y = Math.PI / 4; note.position.set(cx + 2.7, G.h + 0.03, cz + 2.7); g.add(note);
  const stone = new THREE.MeshStandardMaterial({ color: '#2a2521', roughness: 0.4 }), red = new THREE.MeshBasicMaterial({ color: SHU, toneMapped: false });
  const seal = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.5, 2.5), stone); body.position.y = 0.9;
  const sole = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.15, 2.54), red); sole.position.y = 0.09;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), stone); knob.position.y = 2; knob.scale.y = 0.8;
  seal.add(body, sole, knob); seal.rotation.y = Math.PI / 4; seal.scale.setScalar(2.1); g.add(seal);
  let at = null;
  g.userData.tick = [(t, w) => {
    if (!w.done) at = null; else if (at === null) at = w.t;
    const a = at === null ? -1 : w.t - at, away = [cx - 5, G.h + 3 + Math.sin(t * 2) * 0.2, cz - 5];
    mark.visible = a > 0.42; guide.visible = a <= 0.42;
    if (a < 0) seal.position.set(...away);
    else if (a < 0.45) { const k = Math.min(1, a / 0.42); seal.position.set(away[0] + (cx - away[0]) * Math.min(1, k * 1.6), away[1] + Math.sin(k * Math.PI) * 1.6 + (G.h - away[1]) * k * k, away[2] + (cz - away[2]) * Math.min(1, k * 1.6)); }
    else { const k = smooth(0.55, 1.3, a); seal.position.set(cx - 9 * k, G.h + Math.sin(Math.min(1, k) * Math.PI) * 3 + k * 4, cz - 9 * k); }
  }];
  return g;
}
function check(c, i) {
  const ring = (a) => tex(128, 128, (g, W, H, r) => { stroke(g, r, oval(64, 64, 48, 48, -1.4, 14).slice(0, 13), 17, { head: 0.9, tail: 0.15, dry: true, alpha: a }); }, 97 + i);
  const off = flat(ring(0.28), 1.3, 1.3), on = flat(ring(1), 1.3, 1.3), g = new THREE.Group();
  const [x, z] = c.at;
  off.position.set(x, c.h + 0.015, z); on.position.copy(off.position); g.add(off, on);
  g.userData.tick = [(t, w) => { on.visible = w.checkIndex >= i; off.visible = !on.visible; }];
  return g;
}

// ───── 全体
const collect = (kit, o) => { if (o?.userData.tick) kit.anim.push(...o.userData.tick); return o; };
const PATH = () => globalThis.KatamukiStages.find((s) => s.id === 'giga').path;
const haze = new THREE.Color(), DAY = new THREE.Color('#d9d7d0'), EVE = new THREE.Color('#bfbdb8'), NITE = new THREE.Color('#3a3b40');
let base = null, zoom = 1, moodAt = 0, watching = false, doneAt = null;
// ほかの面へ移ると mood が呼ばれなくなるので、寄りを戻す
function unzoom(camera) {
  if (performance.now() - moodAt < 600) return requestAnimationFrame(() => unzoom(camera));
  zoom = camera.zoom = 1; camera.updateProjectionMatrix(); watching = false;
}
function closeUp(t, w, camera, dt) {
  const b = w.ball, m = w.movers.find((q) => q.skin === 'sumo'), a = m?.hit ? w.t - m.hit : -1;
  if (!w.done) doneAt = null; else if (doneAt === null) doneAt = w.t;
  // ゴールはカメラが引くので、その分も寄る
  const want = doneAt !== null ? (w.t - doneAt > 0.2 ? 2.7 : 1) : a >= 0 && a < 1.3 ? 1.3 : b.z > 20 && b.z < 30 && b.x > -23 && b.x < 6 ? 0.88 : b.x > 17 && b.x < 27 && Math.abs(b.z) < 3.5 ? 0.82 : 1;
  zoom += (want - zoom) * Math.min(1, dt * (doneAt !== null ? 2.5 : 7));
  moodAt = performance.now();
  if (Math.abs(camera.zoom - zoom) < 0.002) return;
  camera.zoom = zoom; camera.updateProjectionMatrix();
  if (!watching) { watching = true; unzoom(camera); }
}
// 降りる所の白い輪は game.js のもの。この面では隠して墨の輪を同じ所に置く(visible は game.js が毎フレーム決め直す)
let landing = null;
const inkAim = flat(tex(128, 128, (g, W, H, r) => { stroke(g, r, oval(64, 64, 50, 50, -1.2, 18), 9, { head: 0.9, tail: 0.2, dry: true }); }, 99), 1, 1);
function inkLanding(scene) {
  if (!landing?.parent) scene.traverse((o) => { if (o.children[1]?.geometry?.type === 'RingGeometry' && o.children[0].geometry?.type === 'CircleGeometry') landing = o; });
  if (!landing) return;
  if (inkAim.parent !== landing.parent) landing.parent.add(inkAim);
  inkAim.visible = landing.visible; landing.visible = false;
  inkAim.position.copy(landing.position); inkAim.scale.setScalar(landing.children[1].geometry.parameters.outerRadius * 2.4 * landing.children[1].scale.x);
}
function mood(t, w, e) {
  inkLanding(e.scene);
  closeUp(t, w, e.camera, e.dt);
  const b = w.ball, eve = smooth(14, -6, b.x), night = smooth(-24, -29, b.x) * smooth(-46, -42, b.x);
  base ||= { sun: e.sun.intensity, env: e.scene.environmentIntensity };
  haze.copy(DAY).lerp(EVE, eve * (1 - night)).lerp(NITE, night);
  if (e.haze) { e.haze.color.copy(haze); e.haze.near = 22; e.haze.far = 70; }
  e.sun.intensity = base.sun * (1 - 0.22 * eve - 0.78 * night); e.sun.color.set('#fff8ee').lerp(new THREE.Color('#ece6dc'), eve);
  e.scene.environmentIntensity = base.env * (1 - 0.72 * night);
  SUN.uDay.value = 1 - night; SUN.uSlide.value = Math.sin(t * 0.06) * 0.8;
  if (e.bloom) e.bloom.strength = 0.08;
}

export default {
  ground: 4.6,
  floor: { main: ['#ffffff', '#ffffff'] },
  skirt: 0.34,
  trim: null,
  dust: [0.05, 0.1, '#4a4238'],
  mat: roadMat,
  side: () => new THREE.MeshBasicMaterial({ map: sideTex, side: THREE.DoubleSide, toneMapped: false }),
  // 手すりは build の筆の線で描く
  rails: () => new THREE.Group(),
  mover, goal: (G, kit) => collect(kit, goal(G)), check: (c, i, kit) => collect(kit, check(c, i)),
  float: (f, kit) => collect(kit, float(f)),
  build(kit) { kit.path = PATH(); build(kit); },
  mood,
  sky(g, W, H) { g.fillStyle = '#cfccc4'; g.fillRect(0, 0, W, H); },
  // 朱のほかの色は抜いて、紙の目を重ねる
  post: {
    uniforms: {},
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 c=texture2D(tDiffuse,v).rgb; vec2 p=v/px;
        c*=.99+.02*n(p*.55);
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.7);
        float m=max(c.r,max(c.g,c.b));
        if(m>.82) c*=(.82+.1*(1.-exp(-(m-.82)/.1)))/m;
        c=mix(c,c*c*(3.-2.*c),.18);
        c*=1.-.2*smoothstep(.55,.95,length(v-.5));
        gl_FragColor=vec4(c,1.);
      }`,
  },
};
