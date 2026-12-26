// 「さかさの塔」の見た目。白い昼の市場、青く沈む階段井戸、雨季の水、虹と夕日。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const POST = {
  uniforms: { storm: { value: 0 }, dusk: { value: 0 } },
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float storm,dusk;
    void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(.72,.84,1.08),storm*.22);c*=1.-storm*.12*smoothstep(.3,1.,v.y);c=mix(c,c*vec3(1.14,.95,.82)+vec3(.04,.01,.02)*v.y,dusk);gl_FragColor=vec4(c,1.);}`,
};
const P = window.KatamukiIdo;
const mats = {};
const std = (key, o) => (mats[key] ||= phys(o));
const BAND = { value: 1 }, WET = { value: 0 };

// 上は日なたの橙、下は青い影。斜めの日差しの帯が壁を横切る
function deepTint(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.band = BAND; s.uniforms.wet = WET;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDeep;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvDeep=q.xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDeep;uniform float band,wet;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n{diffuseColor.rgb*=mix(vec3(.19,.47,1.5),vec3(1.14,1.,.82),smoothstep(2.5,17.,vDeep.y));\ndiffuseColor.rgb*=mix(vec3(1.),vec3(.45,.66,1.15),wet);\nfloat d=abs(vDeep.y-9.5-.5*(vDeep.z-vDeep.x));diffuseColor.rgb*=1.+band*smoothstep(2.1,1.5,d)*vec3(.95,.62,.22);}');
  };
  m.customProgramCacheKey = () => 'deep';
  return m;
}

const speckle = (g, s, r, base, dots, n) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.25 + r() * 0.4; const w = 1 + r() * 3; g.fillRect(r() * s, r() * s, w, w); }
  g.globalAlpha = 1;
};

// 床の砂岩。1 枚が 4 マス。石の継ぎ目とすり減り
const paving = () => canvasTex(1024, (g, s) => {
  const r = rng(11); speckle(g, s, r, '#dcb683', ['#f4dcae', '#b98a58', '#c99d6a'], 5200);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 256 + (j % 2) * 40, y = j * 256;
    g.strokeStyle = 'rgba(110,70,35,.55)'; g.lineWidth = 6; g.strokeRect(x + 4, y + 4, 248, 248);
    g.strokeStyle = 'rgba(255,238,205,.7)'; g.lineWidth = 3; g.strokeRect(x + 11, y + 11, 234, 234);
    g.fillStyle = `rgba(${r() < 0.5 ? '255,230,190' : '150,95,55'},${0.06 + r() * 0.1})`; g.fillRect(x + 12, y + 12, 232, 232);
  }
});

// 壁の石。三角に向かい合う階段を彫った模様。1 枚が 4×4 マス
const carved = () => canvasTex(1024, (g, s) => {
  const r = rng(23); speckle(g, s, r, '#dfae72', ['#f6d29a', '#b8844f', '#cf9a62'], 4200);
  for (let row = 0; row < 2; row++) {
    const y1 = row * 512 + 480, ox = row * 256;
    for (let k = -1; k < 3; k++) {
      const x = k * 512 + ox;
      for (let i = 0; i < 7; i++) {
        const w = 448 - i * 64, y = y1 - (i + 1) * 62, x0 = x + (512 - w) / 2;
        g.fillStyle = i % 2 ? '#c08a58' : '#b37c4c'; g.fillRect(x0, y, w, 62);
        g.fillStyle = '#ffe9bc'; g.fillRect(x0, y, w, 20);
        g.fillStyle = 'rgba(62,32,16,.7)'; g.fillRect(x0, y + 20, w, 10);
      }
      g.fillStyle = 'rgba(60,32,18,.75)'; g.beginPath(); g.moveTo(x + 232, y1); g.lineTo(x + 232, y1 - 46); g.arc(x + 256, y1 - 46, 24, Math.PI, 0); g.lineTo(x + 280, y1); g.fill();
    }
    g.fillStyle = '#e8c690'; g.fillRect(0, row * 512 + 488, 1024, 12); g.fillStyle = '#80552f'; g.fillRect(0, row * 512 + 500, 1024, 8);
  }
});

const stripes = (colors, key) => canvasTex(512, (g, s) => {
  const n = colors.length * 2; for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(i * s / n, 0, s / n + 1, s); }
  const r = rng(key); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.14)' : 'rgba(60,10,30,.12)'; g.fillRect(r() * s, r() * s, 2, 7); }
});

const M = {
  floor: () => (mats.floor ||= deepTint(phys({ map: paving(), color: '#e4dccc', roughness: 0.85 }))),
  wall: () => (mats.side ||= deepTint(phys({ map: carved(), color: '#fff0da', roughness: 0.88, side: THREE.DoubleSide }))),
  stone: () => (mats.stone ||= deepTint(phys({ color: '#efc086', roughness: 0.8 }))),
  lite: () => (mats.lite ||= deepTint(phys({ color: '#ffe2aa', roughness: 0.75 }))),
  cloth: () => std('cloth', { map: stripes(['#d62f55', '#ffb02e', '#d62f55', '#f7e3c0'], 3), roughness: 0.7, side: THREE.DoubleSide }),
};

const put = (g, p, rot, s) => {
  const o = new THREE.Object3D(); o.position.set(...p); if (rot) o.rotation.set(...rot); if (s) o.scale.set(...s); o.updateMatrix(); return g.applyMatrix4(o.matrix);
};
const paint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n;
};
const vmat = () => std('vcol', { vertexColors: true, roughness: 0.62 });
const joined = (list, m = vmat()) => shade(new THREE.Mesh(mergeGeometries(list), m));
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const orb = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const inst = (geo, mat, spots, cast = true) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3] || 0, 0); const k = s[4] || [1, 1, 1]; o.scale.set(...k); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (s[5]) m.setColorAt(i, c.set(s[5]));
  });
  m.castShadow = cast; m.receiveShadow = true; return m;
};
const fx = (o) => { o.userData.fx = true; return o; };

// 水がめ
const pot = () => new THREE.LatheGeometry([[0, 0], [0.18, 0.01], [0.3, 0.14], [0.32, 0.3], [0.22, 0.46], [0.11, 0.52], [0.11, 0.6], [0.17, 0.64], [0.12, 0.66]].map(([x, y]) => new THREE.Vector2(x, y)), 14);

function monkey() {
  const fur = '#9b7650', face = '#e8c49c', l = [];
  l.push(paint(put(orb(0.28), [0, 0.3, 0], null, [1, 1.1, 0.95]), fur), paint(put(orb(0.2), [0.04, 0.7, 0.04]), fur), paint(put(orb(0.14), [0.13, 0.69, 0.13], null, [0.9, 0.85, 0.9]), face));
  for (const s of [-1, 1]) l.push(paint(put(orb(0.07), [0.04 - s * 0.14, 0.86, 0.04 + s * 0.14]), face), paint(put(pole(0.06, 0.05, 0.36), [0.14 - s * 0.14, 0.2, 0.14 + s * 0.14], [0.5, 0, -0.5]), fur), paint(put(orb(0.028), [0.2 - s * 0.07, 0.73, 0.2 + s * 0.07]), '#201008'));
  l.push(paint(put(new THREE.TorusGeometry(0.24, 0.045, 6, 16, 4.2), [-0.25, 0.32, -0.25], [0, -0.8, 0]), fur), paint(put(orb(0.09), [0.24, 0.36, 0.24]), '#f29d1f'));
  return joined(l);
}

function carrier() { // 水がめを積んだ手押し車
  const l = [paint(put(block(0.7, 0.12, 0.7), [0, 0.3, 0]), '#8a5a32')];
  for (const s of [-1, 1]) l.push(paint(put(new THREE.TorusGeometry(0.24, 0.06, 8, 18), [s * 0.38, 0.26, 0], [0, Math.PI / 2, 0]), '#5a3a20'));
  for (const [x, z, c] of [[-0.14, -0.12, '#c4562c'], [0.17, 0.05, '#2f7a8c'], [-0.08, 0.2, '#d98a2b']]) l.push(paint(put(pot(), [x, 0.36, z], null, [0.7, 0.9, 0.7]), c));
  return joined(l);
}

function pillar() {
  const l = [paint(put(block(0.86, 0.22, 0.86), [0, 0.11, 0]), '#b98c5c'), paint(put(pole(0.3, 0.36, 1.3, 8), [0, 0.87, 0]), '#e6c08a'), paint(put(block(0.7, 0.14, 0.7), [0, 1.66, 0]), '#f2d6a2'), paint(put(block(0.9, 0.12, 0.9), [0, 1.8, 0]), '#c99a66')];
  for (const y of [0.3, 0.9, 1.5]) l.push(paint(put(new THREE.TorusGeometry(0.34, 0.05, 6, 24), [0, y, 0], [Math.PI / 2, 0, 0]), '#fff0c8'));
  return joined(l, std('pillar', { vertexColors: true, roughness: 0.7 }));
}

// 西の町の建物と、市場の天幕
function town(g, anim, r) {
  const walls = ['#e8b86a', '#d9694a', '#4d86c4', '#f0dcb4', '#c2577a', '#5aa08a'], l = [], tents = [];
  const house = (x, z, w, d, h, c) => {
    l.push(paint(put(block(w, h, d), [x, 20 + h / 2, z]), c), paint(put(block(w + 0.24, 0.16, d + 0.24), [x, 20 + h + 0.08, z]), '#f7e8c8'), paint(put(block(w * 0.18, h * 0.55, 0.06), [x, 20 + h * 0.3, z + d / 2 + 0.02]), '#4a2c20'), paint(put(block(0.06, h * 0.55, d * 0.18), [x + w / 2 + 0.02, 20 + h * 0.3, z]), '#4a2c20'));
    for (const s of [-0.3, 0.3]) l.push(paint(put(block(w * 0.16, 0.36, 0.08), [x + s * w, 20 + h * 0.72, z + d / 2 + 0.02]), '#2e5a78'), paint(put(block(w * 0.22, 0.07, 0.18), [x + s * w, 20 + h * 0.72 + 0.24, z + d / 2 + 0.05]), '#f7e8c8'));
    if (r() < 0.6) { // 小さな丸屋根のあずまや
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) l.push(paint(put(pole(0.05, 0.05, 0.7), [x + a * 0.34, 20 + h + 0.5, z + b * 0.34]), '#f0d8a8'));
      l.push(paint(put(orb(0.56, 16, 8), [x, 20 + h + 0.88, z], null, [1, 0.7, 1]), '#f4e2bc'), paint(put(pole(0.02, 0.07, 0.4), [x, 20 + h + 1.4, z]), '#e0a93a'));
    }
  };
  for (const [x, z, w, d, h] of [[-9.6, 1.4, 3, 2.4, 2.6], [-6, 0.6, 3, 2, 1.7], [-2.2, 1.2, 2.6, 2.2, 3.1], [-10.6, 5.2, 2, 3, 1.8], [-2.6, -5, 2.4, 2, 2.4], [15.5, -4.6, 3.4, 2.6, 2.2], [11.5, -5, 2.8, 2, 3.2], [-10.8, 9.6, 1.8, 2.8, 3]]) house(x, z, w, d, h, walls[Math.floor(r() * walls.length)]);
  // 天幕
  const dyes = [['#e0304f', '#ffd23f'], ['#1f7ab8', '#f7f0d8'], ['#2f9e6b', '#ff8a2a'], ['#a3308c', '#ffc2d8']];
  [[5, -3.4], [8.6, -4], [12.4, -2.2], [0.4, -2.4], [-6.5, 4.2], [-3, 16]].forEach(([x, z], i) => {
    const m = std('tent' + (i % 4), { map: stripes(dyes[i % 4], 9 + i), roughness: 0.8, side: THREE.DoubleSide });
    const top = shade(new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.6, 4, 1, true), m)); top.position.set(x, 22.1, z); top.rotation.y = Math.PI / 4; g.add(top);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) l.push(paint(put(pole(0.04, 0.04, 1.8), [x + a * 0.95, 20.9, z + b * 0.95]), '#7a4c28'));
    tents.push([x, z]);
  });
  // 香辛料の山と籠、染め布
  const heap = [], basket = [], spice = ['#e8481c', '#f7b500', '#b5651d', '#8fae1b', '#c2185b', '#ffdf6e'];
  tents.forEach(([x, z]) => { for (let i = 0; i < 6; i++) { const a = x - 0.7 + (i % 3) * 0.7, b = z - 0.3 + Math.floor(i / 3) * 0.65; basket.push([a, 20.13, b]); heap.push([a, 20.42, b, r() * TAU, [1, 0.8 + r() * 0.6, 1], spice[(i + Math.floor(r() * 6)) % 6]]); } });
  g.add(inst(pole(0.3, 0.22, 0.26, 12), std('basket', { color: '#8a5a2c', roughness: 0.9 }), basket), inst(new THREE.ConeGeometry(0.27, 0.34, 14), std('spice', { color: '#fff', roughness: 0.95 }), heap));
  const pots = []; for (let i = 0; i < 46; i++) { const north = i < 28, x = north ? -3.5 + r() * 21 : -11.4 + r() * 10.6, z = north ? -5.6 + r() * 1.2 : 16.6 + r() * 1.1, k = 0.6 + r() * 0.5; pots.push([x, 20, z, 0, [k, k, k], ['#c4562c', '#a84526', '#d97a3a'][i % 3]]); }
  g.add(inst(pot(), std('potc', { color: '#fff', roughness: 0.7 }), pots));
  // 物干しの布。風になびく
  const cloths = [];
  [[2, -5.4, 8], [-11, 7.8, 5]].forEach(([x, z, n], row) => {
    l.push(paint(put(pole(0.05, 0.05, 2.4), [x - 0.4, 21.2, z]), '#7a4c28'), paint(put(pole(0.05, 0.05, 2.4), [x + n * 0.9, 21.2, z]), '#7a4c28'), paint(put(block(n * 0.9 + 0.4, 0.02, 0.02), [x + n * 0.45 - 0.2, 22.35, z]), '#5a3a20'));
    for (let i = 0; i < n; i++) { const c = ['#e0304f', '#ffb02e', '#1f7ab8', '#2f9e6b', '#a3308c'][(i + row) % 5], geo = new THREE.PlaneGeometry(0.62, 1.35, 1, 5); geo.translate(0, -0.68, 0); const s = shade(new THREE.Mesh(geo, std('dye' + c, { color: c, roughness: 0.75, side: THREE.DoubleSide }))); s.position.set(x + i * 0.9, 22.34, z); g.add(s); cloths.push(s); }
  });
  anim.push((t, w) => { const wind = 0.22 + 0.35 * (w.st?.rain || 0); cloths.forEach((s, i) => { s.rotation.x = wind * Math.sin(t * 2.2 + i * 0.8) + wind * 0.6; }); });
  g.add(joined(l));
}

// 上の面は明るく、横の面は暗い石
function stepBlock() {
  const g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.normal, c = [], top = lin('#fff3cc'), x = lin('#a86f42'), z = lin('#7a4a2c');
  for (let i = 0; i < n.count; i++) { const k = n.getY(i) > 0.5 ? top : Math.abs(n.getX(i)) > 0.5 ? x : z; c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}

// 壁から張り出した、三角に向かい合う小さな階段。階段井戸の顔
function flights(g) {
  const tread = [];
  const flight = (at, y, turn, out) => {
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      const along = at + s * (1.32 - i * 0.23), h = y + i * 0.3, p = turn ? [out / 2, h, along] : [along, h, out / 2];
      tread.push([p[0], p[1], p[2], 0, turn ? [out, 0.3, 0.23] : [0.23, 0.3, out]]);
    }
  };
  // 西の壁。回廊の段は空ける。底に近いほど深く出す
  for (let row = 0; row < 8; row++) {
    const y = 0.3 + row * 2.4;
    if (row === 3) continue;
    for (let z = 1.5 + (row % 2) * 1.5; z < 17; z += 3) if ((z > 9.3 || y > 6) && !(z < 3 && y > 11.5) && !(row === 5 && z > 12 && z < 16) && !(row === 1 && z > 13 && z < 17)) flight(z, y, true, row < 3 ? 0.66 : row < 5 ? 0.46 : 0.3);
  }
  // 北の壁は一の段より上だけ
  for (let x = 4.5; x < 17; x += 3) for (let y = P.f1(Math.max(3, x - 1.5)) + 1.4; y < 18.5; y += 2.4) if (!(x > 10 && y > 13.8 && y < 17)) flight(x, y, false, x > 9 ? 0.55 : 0.32);
  const stone = deepTint(phys({ color: '#f0c48a', roughness: 0.8, vertexColors: true }));
  g.add(inst(stepBlock(), stone, tread));
  // 段ごとの蛇腹
  const ledge = [];
  for (const y of [2.55, 7.35, 12.15, 16.95]) {
    const from = y > 12 ? 3 : 9.4;
    ledge.push([0.2, y, (from + 18) / 2, 0, [0.4, 0.16, 18 - from]]);
    const x0 = Math.max(0, 3 + (19.4 - y - 1.4) * 0 + (y > 16 ? 10 : y > 11 ? 14 : 0));
    if (x0 < 17) ledge.push([(x0 + 18) / 2, y, 0.2, 0, [18 - x0, 0.16, 0.4]]);
  }
  ledge.push([0.25, 19.3, 9, 0, [0.5, 0.3, 18]], [9, 19.3, 0.25, 0, [18, 0.3, 0.5]]);
  g.add(inst(block(1, 1, 1), M.lite(), ledge));
}

// 模様の続きを切るもの。回廊、灯のくぼみ、色あせた布、水の跡
function relics(g, anim, r) {
  const stone = [], lite = [], dark = [], flame = [];
  // at(u, y, o): 壁に沿う u、高さ y、壁から手前へ o
  const faces = { west: (u, y, o) => [o, y, u], north: (u, y, o) => [u, y, o], mid: (u, y, o) => [u, y, 6 + o], low: (u, y, o) => [u, y, 12 + o] };
  const box = (list, face, u, y, o, w, h, d) => list.push([...faces[face](u, y, o), 0, face === 'west' ? [d, h, w] : [w, h, d]]);
  const gallery = (face, from, to, y, h) => {
    const n = Math.round((to - from) / 1.35), step = (to - from) / n;
    box(dark, face, (from + to) / 2, y + h / 2, 0.03, to - from, h, 0.05);
    for (let i = 0; i <= n; i++) {
      const u = from + i * step;
      box(stone, face, u, y + h / 2, 0.3, 0.2, h, 0.2);
      for (const [k, w] of [[0.07, 0.36], [0.3, 0.27], [0.55, 0.3], [0.8, 0.3], [0.93, 0.5]]) box(lite, face, u, y + h * k, 0.3, w, 0.11, w);
      if (i < n) { for (const s of [-1, 1]) box(lite, face, u + step / 2 + s * (step / 2 - 0.27), y + h - 0.12, 0.3, 0.34, 0.2, 0.18); if (i % 2) flame.push(faces[face](u + step / 2, y + 0.3, 0.2)); }
    }
    box(lite, face, (from + to) / 2, y + h + 0.14, 0.24, to - from + 0.5, 0.28, 0.48);
    box(stone, face, (from + to) / 2, y - 0.06, 0.26, to - from + 0.4, 0.14, 0.52);
  };
  gallery('west', 9.8, 17.4, 7.45, 1.9);
  gallery('north', 10.6, 17.2, 14.85, 1.75);
  gallery('mid', 10, 14.4, 6.4, 1.7);
  const niche = (face, u, y) => {
    box(dark, face, u, y, 0.03, 0.62, 0.8, 0.06); box(dark, face, u, y + 0.46, 0.03, 0.34, 0.2, 0.06);
    box(lite, face, u, y - 0.46, 0.14, 0.86, 0.12, 0.28); box(lite, face, u, y + 0.66, 0.1, 0.8, 0.1, 0.2);
    for (const s of [-1, 1]) box(lite, face, u + s * 0.38, y + 0.02, 0.08, 0.1, 0.84, 0.16);
    flame.push(faces[face](u, y - 0.26, 0.17));
  };
  for (const [f, u, y] of [['west', 14, 13.1], ['west', 15.2, 3.4], ['west', 10.6, 18], ['west', 7.6, 12.9], ['north', 7.5, 17.6], ['mid', 7, 6.9], ['mid', 8.4, 6.9], ['low', 9.6, 1.4], ['low', 11.4, 2], ['low', 13.2, 2.6], ['low', 3, -0.1 + 0.9]]) if (!(f === 'low' && u < 8)) niche(f, u, y);
  g.add(inst(block(1, 1, 1), M.stone(), stone), inst(block(1, 1, 1), M.lite(), lite),
    inst(block(1, 1, 1), deepTint(phys({ color: '#4a2a1e', roughness: 1 })), dark, false),
    inst(new THREE.ConeGeometry(0.09, 0.28, 6), new THREE.MeshBasicMaterial({ color: lin('#ffb347').multiplyScalar(3.2) }), flame, false));
  // 色あせた布。棚から垂れる
  const cloths = [];
  for (const [face, u, top, len, c] of [['west', 13.4, 14.6, 3, '#a85a6a'], ['west', 14.5, 14.6, 2.2, '#5a7a9a'], ['west', 17, 12.1, 2.4, '#c49a4a'], ['north', 9, 19.2, 2, '#a85a6a'], ['north', 5.6, 19.2, 1.5, '#4f8a7a'], ['mid', 9.2, 8.9, 2, '#5a7a9a']]) {
    const geo = new THREE.PlaneGeometry(0.85, len, 3, 6), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.06 * (0.5 - p.getY(i) / len));
    geo.computeVertexNormals(); geo.translate(0, -len / 2, 0);
    const m = shade(new THREE.Mesh(geo, std('faded' + c, { color: c, roughness: 0.95, side: THREE.DoubleSide }))); m.position.set(...faces[face](u, top, 0.72)); if (face === 'west') m.rotation.y = Math.PI / 2; g.add(m); cloths.push(m);
    const bar = shade(new THREE.Mesh(block(face === 'west' ? 0.08 : 1, 0.08, face === 'west' ? 1 : 0.08), M.stone())); bar.position.copy(m.position); g.add(bar);
  }
  anim.push((t, w) => { const wind = 0.06 + 0.2 * (w.st?.rain || 0); cloths.forEach((m, i) => { m.rotation.x = wind * Math.sin(t * 1.7 + i * 1.9) * 0.6; }); });
  // 水の跡。昔の水面の線と、伝い落ちた染み
  const stain = canvasTex(512, (c, s) => {
    c.clearRect(0, 0, s, s); const q = rng(77);
    for (let i = 0; i < 70; i++) { const x = q() * s, h = 60 + q() * 360, gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(30,52,40,${0.35 + q() * 0.4})`); gr.addColorStop(1, 'rgba(30,52,40,0)'); c.fillStyle = gr; c.fillRect(x, 0, 3 + q() * 16, h); }
    c.fillStyle = 'rgba(235,240,215,.6)'; for (let x = 0; x < s; x += 6) c.fillRect(x, q() * 5, 7, 4 + q() * 4);
  });
  const sm = new THREE.MeshBasicMaterial({ map: stain, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  for (const [face, u, y, w, h] of [['west', 13.5, 6.4, 9, 2.6], ['west', 12, 2.3, 7, 1.6], ['mid', 10.5, 5.9, 7, 0.8], ['low', 11.5, 2.2, 7, 2], ['north', 5.5, 17.8, 3.5, 2.6]]) {
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm)); m.position.set(...faces[face](u, y - h / 2 + 0.3, face === 'west' ? 0.07 : 0.05)); if (face === 'west') m.rotation.y = Math.PI / 2; g.add(m);
  }
}

// 底の灯、蓮、壁の祠
function bottom(g, anim, r) {
  const dish = [], flame = [], pads = [], blooms = [];
  for (let i = 0; i < 46; i++) {
    const x = 0.5 + r() * 17, z = 12.6 + r() * 5, s = [x, z, r() * TAU]; if (Math.hypot(x - 9, z - 15) < 1.6) continue;
    if (i % 3 === 0) pads.push(s); else dish.push(s);
  }
  const d = inst(pole(0.16, 0.1, 0.09, 10), std('diya', { color: '#a8542a', roughness: 0.8 }), dish.map(() => [0, 0, 0]), false);
  const f = inst(new THREE.ConeGeometry(0.06, 0.2, 6), new THREE.MeshBasicMaterial({ color: lin('#ffb347').multiplyScalar(3) }), dish.map(() => [0, 0, 0]), false);
  const p = inst(pole(0.42, 0.42, 0.03, 16), std('lotus', { color: '#3e8f4a', roughness: 0.6 }), pads.map(() => [0, 0, 0]), false);
  const b = inst(new THREE.ConeGeometry(0.16, 0.22, 7), std('lotusf', { color: '#ff8fb8', roughness: 0.5, emissive: lin('#601030') }), pads.map(() => [0, 0, 0]), false);
  for (const m of [d, f, p, b]) m.frustumCulled = false;
  g.add(d, f, p, b);
  const o = new THREE.Object3D(), move = (m, list, dy, flick) => (t, y) => {
    list.forEach(([x, z, ph], i) => { o.position.set(x + Math.sin(t * 0.3 + ph) * 0.25, y + dy + Math.sin(t * 1.6 + ph) * 0.025, z + Math.cos(t * 0.23 + ph) * 0.25); o.rotation.set(0, ph, 0); o.scale.set(1, flick ? 1 + 0.3 * Math.sin(t * 11 + ph * 7) : 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
  };
  const halo = canvasTex(128, (c, s) => { c.clearRect(0, 0, s, s); const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,190,90,.95)'); q.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
  const disc = new THREE.PlaneGeometry(1.7, 1.7); disc.rotateX(-Math.PI / 2);
  const hm = fx(inst(disc, new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), dish.map(() => [0, 0, 0]), false)); hm.frustumCulled = false; g.add(hm);
  const moves = [move(hm, dish, 0.07), move(d, dish, 0.04), move(f, dish, 0.19, true), move(p, pads, 0.03), move(b, pads, 0.14)];
  anim.push((t, w) => { const y = w.waters[0].y; for (const m of moves) m(t, y); });
  // 西の壁の祠。灯を供える。玉は乗れない高さと奥行き
  const l = [paint(put(block(0.3, 2.2, 2), [0.16, 3.4, 15]), '#c2905e'), paint(put(block(0.34, 1.6, 1.2), [0.2, 3.3, 15]), '#4a2a1c'), paint(put(new THREE.ConeGeometry(1.2, 1.1, 4), [0.3, 5.05, 15], [0, Math.PI / 4, 0], [0.35, 1, 1]), '#e8c08a'), paint(put(block(0.6, 0.14, 2.4), [0.3, 2.2, 15]), '#efd4a4')];
  g.add(joined(l));
  const glow = inst(new THREE.ConeGeometry(0.08, 0.24, 6), new THREE.MeshBasicMaterial({ color: lin('#ffb347').multiplyScalar(3) }), [-0.8, -0.4, 0, 0.4, 0.8].map((k) => [0.5, 2.42, 15 + k]), false); g.add(glow);
}

// 雨、水面の上がった分の側面、虹、つばめ、鳩、花の舟
function sky3d(g, anim, r) {
  const N = 1100, pos = new Float32Array(N * 6), seed = Array.from({ length: N }, () => [r() * 30 - 8, r() * 30 - 6, r(), 0.8 + r() * 0.5]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.8, depthWrite: false })); rain.frustumCulled = false; g.add(rain);
  anim.push((t, w) => {
    const k = w.st?.rain || 0, full = w.waters[0].y > P.high - 0.05; rain.visible = k > 0.02 && !(full && w.ball.x < -5);
    if (!rain.visible) return;
    const b = w.ball; geo.setDrawRange(0, Math.floor(N * k * (full ? 0.15 : 1 - 0.8 * Math.max(0, Math.min(1, (w.waters[0].y - 11) / 5)))) * 2);
    seed.forEach(([x, z, p, v], i) => { const y = b.y + 12 - ((t * 0.9 * v + p) % 1) * 20, cx = x + Math.round((b.x - x - 7) / 30) * 30 + 0, cz = z; pos.set([cx, y, cz, cx + 0.12, y + 0.95, cz], i * 6); });
    geo.attributes.position.needsUpdate = true;
  });
  // 切り口の水
  const wm = new THREE.MeshBasicMaterial({ color: '#1c8f86', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const lm = new THREE.MeshBasicMaterial({ color: '#c8fff0', transparent: true, opacity: 0.75, depthWrite: false });
  const front = fx(new THREE.Mesh(new THREE.PlaneGeometry(18, 1), wm)), side = fx(new THREE.Mesh(new THREE.PlaneGeometry(18, 1), wm)); front.position.set(9, 0, 18); side.position.set(18, 0, 9); side.rotation.y = Math.PI / 2;
  const e1 = fx(new THREE.Mesh(block(18, 0.05, 0.05), lm)), e2 = fx(new THREE.Mesh(block(0.05, 0.05, 18), lm)); e1.position.set(9, 0, 18); e2.position.set(18, 0, 9);
  g.add(front, side, e1, e2);
  anim.push((t, w) => {
    const y = w.waters[0].y, h = y + 4;
    for (const m of [front, side]) { m.scale.y = h; m.position.y = y - h / 2; }
    e1.position.y = e2.position.y = y;
    const water = g.parent.children.find((o) => o.userData.plain && o.renderOrder === 1); if (water) water.position.y = y - P.low;
  });
  // 虹
  const bow = new THREE.Group(), colors = ['#ff5a5a', '#ffa23f', '#ffe95a', '#6fe07a', '#55b8ff', '#8a7bff'];
  colors.forEach((c, i) => bow.add(fx(new THREE.Mesh(new THREE.TorusGeometry(6.6 - i * 0.3, 0.16, 8, 90, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false })))));
  bow.position.set(-12.5, 18.6, 8.5); bow.rotation.y = Math.PI / 4; g.add(bow);
  let shown = 0;
  anim.push((t, w) => { const want = w.waters[0].y > P.high - 0.05 ? 1 : 0; shown += (want - shown) * 0.02; bow.visible = shown > 0.02; bow.children.forEach((m) => { m.material.opacity = 0.62 * shown; }); });
  // 雨を集めて壁の樋から落ちる太い滝
  const streak = canvasTex(256, (c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = 'rgba(150,200,235,.45)'; c.fillRect(20, 0, s - 40, s); const q = rng(7); for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(235,250,255,${0.35 + q() * 0.65})`; c.fillRect(10 + q() * (s - 26), q() * s, 3 + q() * 9, 30 + q() * 100); } });
  streak.wrapS = streak.wrapT = THREE.RepeatWrapping;
  const drop = new THREE.MeshBasicMaterial({ color: '#f0fbff', transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const falls = [[0.7, 7, true, 1], [0.7, 12.5, true, 1.2], [6.5, 0.7, false, 0.9], [12.5, 0.7, false, 0.9]].map(([x, z, west, k]) => {
    const t = streak.clone(); t.needsUpdate = true;
    const at = (o, w) => { const f = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, 1, 8, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }))); if (west) f.rotation.y = Math.PI / 2; f.position.set(x + (west ? o : 0), 0, z + (west ? 0 : o)); g.add(f); return f; };
    const f = [at(0, 2.9 * k), at(0.3, 1.8 * k)];
    const spout = shade(new THREE.Mesh(block(west ? 1.1 : 1.6, 0.4, west ? 1.6 : 1.1), M.lite())); spout.position.set(west ? 0.45 : x, 19, west ? z : 0.45); g.add(spout);
    const foam = [0, 1].map(() => { const m = fx(new THREE.Mesh(new THREE.RingGeometry(0.3, 1.9 * k, 28), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.55, depthWrite: false }))); m.rotation.x = -Math.PI / 2; g.add(m); return m; });
    const spray = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), drop, 36)); spray.frustumCulled = false; g.add(spray);
    return { f, t, foam, spray, x, z, west, k };
  });
  const sd = new THREE.Object3D();
  anim.push((time, w) => {
    const rain = w.st?.rain || 0, y = w.waters[0].y, on = rain > 0.2 && y < 18.4;
    for (const { f, t, foam, spray, x, z, west, k } of falls) {
      spray.visible = on; for (const m of [...f, ...foam]) m.visible = on; if (!on) continue;
      const h = 18.9 - y; for (const m of f) { m.scale.set(Math.min(1, rain * 1.3), h, 1); m.position.y = y + h / 2; } t.repeat.set(1, h / 3.5); t.offset.y = time * 1.9;
      const cx = x + (west ? 0.5 : 0), cz = z + (west ? 0 : 0.5);
      foam.forEach((m, i) => { const q = (time * 0.9 + i * 0.5) % 1; m.position.set(cx, y + 0.1 + i * 0.01, cz); m.scale.setScalar(0.4 + q); m.material.opacity = 0.75 * (1 - q); });
      for (let i = 0; i < 36; i++) { const q = (time * 1.4 + i * 0.137) % 1, a = i * 2.4, d = (0.4 + q * 1.5) * k; sd.position.set(cx + Math.abs(Math.cos(a)) * d * (west ? 0.8 : 1) - (west ? 0 : d / 2), y + Math.sin(q * Math.PI) * (0.7 + (i % 5) * 0.25), cz + Math.sin(a) * d); sd.scale.setScalar(1.3 * (1 - q) + 0.2); sd.updateMatrix(); spray.setMatrixAt(i, sd.matrix); }
      spray.instanceMatrix.needsUpdate = true;
    }
  });
  // 水に浮く花びらと素焼きの壺、雨の波紋
  const q = rng(53), floats = Array.from({ length: 260 }, (_, i) => ({ x: 0.8 + q() * 16.6, z: 0.8 + q() * 16.6, p: q() * 6.3, s: 0.6 + q() * 0.8, c: ['#ff9a1f', '#ffcf3f', '#e8324a', '#ff6fa8', '#fff6e8'][i % 5] }));
  const petal = new THREE.CircleGeometry(0.17, 7); petal.rotateX(-Math.PI / 2); petal.scale(1, 1, 0.62);
  const drift = fx(new THREE.InstancedMesh(petal, std('drift', { color: '#fff', roughness: 0.6, side: THREE.DoubleSide }), floats.length)), dummy = new THREE.Object3D();
  floats.forEach((f, i) => drift.setColorAt(i, new THREE.Color(f.c))); drift.frustumCulled = false; g.add(drift);
  // 町の床に散った花びら。ゴールの周りほど濃い
  const strewn = fx(new THREE.InstancedMesh(petal, std('drift', { color: '#fff', roughness: 0.6, side: THREE.DoubleSide }), 700));
  for (let i = 0; i < 700; i++) { const near = i < 320, rad = 2.3 + q() * q() * 4.5, an = q() * 6.283; dummy.position.set(near ? -9 + Math.cos(an) * rad : -12.4 + q() * 11.6, P.high - 0.43 + i * 0.000004, near ? 15 + Math.sin(an) * rad * 0.7 : 3 + q() * 14.5); if (dummy.position.x > -0.6 || dummy.position.x < -12.6 || dummy.position.z > 17.6) dummy.position.set(-6 + q() * 3, P.high - 0.43, 13 + q() * 4); dummy.rotation.set(0, q() * 6.3, 0); dummy.scale.setScalar(0.45 + q() * 0.5); dummy.updateMatrix(); strewn.setMatrixAt(i, dummy.matrix); strewn.setColorAt(i, new THREE.Color(['#ff7a12', '#ffd23f', '#d8203c', '#ff5f9e'][i % 4])); }
  g.add(strewn);
  const ripples = Array.from({ length: 46 }, () => ({ x: 0.8 + q() * 16.4, z: 0.8 + q() * 16.4, p: q() }));
  const ring = new THREE.RingGeometry(0.8, 1, 18); ring.rotateX(-Math.PI / 2);
  const rings = fx(new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: '#cfeeff', transparent: true, opacity: 0.55, depthWrite: false }), ripples.length)); rings.frustumCulled = false; g.add(rings);
  anim.push((time, w) => {
    const y = w.waters[0].y, k = w.st?.rain || 0, on = y > 1.2;
    drift.visible = on; rings.visible = on && k > 0.2 && y < P.high - 0.3;
    if (on) { floats.forEach((f, i) => { dummy.position.set(f.x + Math.sin(time * 0.5 + f.p) * 0.35, y + 0.07, f.z + Math.cos(time * 0.4 + f.p) * 0.35); dummy.rotation.set(0, f.p + time * 0.2, 0); dummy.scale.setScalar(f.s); dummy.updateMatrix(); drift.setMatrixAt(i, dummy.matrix); }); drift.instanceMatrix.needsUpdate = true; }
    if (rings.visible) { ripples.forEach((f, i) => { const t = (time * 1.1 + f.p) % 1; dummy.position.set(f.x, y + 0.06, f.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.08 + t * 0.55); dummy.updateMatrix(); rings.setMatrixAt(i, dummy.matrix); }); rings.instanceMatrix.needsUpdate = true; }
  });
  // つばめ。塔の中を回る
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0.22, 0, 0, -0.08, 0, 0, -0.14, 0.06, 0.36, 0.22, 0, 0, -0.14, 0.06, -0.36, -0.08, 0, 0, -0.08, 0, 0, -0.34, 0, 0.09, -0.34, 0, -0.09], 3)); wing.computeVertexNormals();
  const flock = inst(wing, new THREE.MeshStandardMaterial({ color: '#1c2438', side: THREE.DoubleSide }), Array.from({ length: 16 }, () => [0, 0, 0]), false); flock.frustumCulled = false; g.add(flock);
  const birds = Array.from({ length: 16 }, () => [2 + r() * 5, r() * TAU, 6 + r() * 13, 0.5 + r() * 0.5]);
  const o = new THREE.Object3D();
  anim.push((t) => {
    birds.forEach(([rad, ph, y, v], i) => { const a = t * v + ph; o.position.set(8 + Math.cos(a) * rad, y + Math.sin(t * 1.3 + ph) * 0.8, 9 + Math.sin(a) * rad); o.rotation.set(Math.sin(t * 2 + ph) * 0.3, -a - Math.PI / 2, 0); o.scale.set(1, 1 + Math.sin(t * 14 + ph) * 1.5, 1); o.updateMatrix(); flock.setMatrixAt(i, o.matrix); });
    flock.instanceMatrix.needsUpdate = true;
  });
  // 市場の鳩。玉が来ると舞い上がる
  const doves = inst(wing, new THREE.MeshStandardMaterial({ color: '#d8d4e0', side: THREE.DoubleSide }), Array.from({ length: 22 }, () => [0, 0, 0]), true); doves.frustumCulled = false; g.add(doves);
  const at = Array.from({ length: 22 }, () => [-0.5 + r() * 5, -3.4 + r() * 3, r() * TAU]);
  let up = -1;
  anim.push((t, w) => {
    const b = w.ball; if (up < 0 && b.z > -3.4 && b.z < 0.5 && b.y > 19 && b.x < 6) up = w.t; if (w.t < 0.5) up = -1;
    const k = up < 0 ? 0 : w.t - up;
    at.forEach(([x, z, ph], i) => { o.position.set(x + Math.cos(ph) * k * 2.4, 20.12 + k * (2 + (i % 5) * 0.5), z - Math.abs(Math.sin(ph)) * k * 2.4); o.rotation.set(0, ph, 0); o.scale.set(1, k ? 1 + Math.sin(t * 18 + ph) * 2.5 : 0.4, k ? 1 : 0.6); o.updateMatrix(); doves.setMatrixAt(i, o.matrix); });
    doves.instanceMatrix.needsUpdate = true;
  });
  // 花の舟。水に浮いた玉を花輪がかこむ
  const boat = new THREE.Group(), petals = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; petals.push([Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52, -a, [1, 0.7, 1], i % 2 ? '#ff9a12' : '#ffd21e']); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; petals.push([Math.cos(a) * 0.76, -0.05, Math.sin(a) * 0.76, -a, [1.7, 0.2, 0.9], '#2f8f46']); }
  boat.add(inst(orb(0.13, 9, 7), std('petal', { color: '#fff', roughness: 0.6 }), petals)); g.add(boat);
  anim.push((t, w) => { const b = w.ball; boat.visible = !!w.st?.rise && b.wet > 0 && !b.dead; boat.position.set(b.x, b.y - 0.02, b.z); boat.rotation.y = t * 0.8; });
}

// 雲が切れる。斜めの金の光と、水面に映る空
function breaking(g, anim) {
  const beam = canvasTex(256, (c, s) => { c.clearRect(0, 0, s, s); const a = c.createLinearGradient(0, 0, s, 0); a.addColorStop(0, 'rgba(255,205,110,0)'); a.addColorStop(0.5, 'rgba(255,222,140,1)'); a.addColorStop(1, 'rgba(255,205,110,0)'); c.fillStyle = a; c.fillRect(0, 0, s, s); c.globalCompositeOperation = 'destination-in'; const b = c.createLinearGradient(0, 0, 0, s); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.3, 'rgba(0,0,0,1)'); b.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = b; c.fillRect(0, 0, s, s); });
  const bm = new THREE.MeshBasicMaterial({ map: beam, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 0 });
  const beams = [[-1, 8, 1.6], [2.5, 5, 0.8], [4, 13, 2.4], [8, 6, 1.1], [11, 2, 2]].map(([x, z, w]) => { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, 30), bm)); m.rotation.order = 'YXZ'; m.rotation.set(0, Math.PI / 4, -0.5); m.position.set(x, 24, z); g.add(m); return m; });
  const sky = canvasTex(512, (c, s) => {
    const q = c.createLinearGradient(0, 0, s, s); q.addColorStop(0, '#ffd77a'); q.addColorStop(0.4, '#ffeec2'); q.addColorStop(0.65, '#8cc8f0'); q.addColorStop(1, '#3f7fc4'); c.fillStyle = q; c.fillRect(0, 0, s, s);
    const n = rng(91); for (let i = 0; i < 260; i++) { const k = i % 9, x = (k * 173) % s + (n() - 0.5) * 120, y = (k * 97 + 40) % s + (n() - 0.5) * 46, rad = 14 + n() * 34, a = c.createRadialGradient(x, y, 0, x, y, rad); a.addColorStop(0, 'rgba(255,250,235,.6)'); a.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = a; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  });
  const mm = new THREE.MeshBasicMaterial({ map: sky, transparent: true, depthWrite: false, opacity: 0 });
  const mirror = fx(new THREE.Mesh(new THREE.PlaneGeometry(17.9, 17.9), mm)); mirror.rotation.x = -Math.PI / 2; g.add(mirror); mirror.renderOrder = 2;
  let k = 0;
  anim.push((t, w) => {
    const y = w.waters[0].y, want = w.st?.rise ? Math.max(0, Math.min(1, (y - 12) / 4)) : 0; k += (want - k) * 0.05;
    const out = w.ball.x < -4 ? 0.3 : 1;
    bm.opacity = 0.75 * k * out; mm.opacity = 0.5 * k; mirror.visible = k > 0.02; mirror.position.set(9, y + 0.05, 9);
    beams.forEach((m, i) => { m.visible = k > 0.02; m.scale.x = 1 + 0.18 * Math.sin(t * 0.9 + i * 2); });
  });
}

// 縁に集まる人と旗
function crowd(g, anim, r) {
  const spots = [];
  for (let x = 4.2; x < 17.8; x += 0.95) spots.push([x + (r() - 0.5) * 0.4, -0.75 - r() * 0.8, 0]);
  for (let z = 0.8; z < 8.6; z += 1) spots.push([-0.75 - r() * 0.8, z, Math.PI / 2]);
  for (let z = 14.2; z < 17.8; z += 1) spots.push([-0.7 - r() * 0.5, z, Math.PI / 2]);
  const colors = ['#e0304f', '#ff8a12', '#ffd21e', '#2f9e6b', '#1f7ab8', '#a3308c', '#fff0d8'], o = new THREE.Object3D();
  const make = (geo, key, color) => { const m = shade(new THREE.InstancedMesh(geo, std(key, { color: '#fff', roughness: 0.75, side: THREE.DoubleSide }), spots.length)); spots.forEach((_, i) => m.setColorAt(i, new THREE.Color(color(i)))); m.frustumCulled = false; g.add(m); return m; };
  const flagGeo = new THREE.PlaneGeometry(0.85, 0.5, 4, 1); flagGeo.translate(0.43, 0, 0);
  const body = make(new THREE.ConeGeometry(0.27, 0.8, 8), 'folk', (i) => colors[i % 7]);
  const head = make(orb(0.14, 9, 7), 'folk', (i) => ['#b9794e', '#8d5636', '#d29a70'][i % 3]);
  const pole_ = make(pole(0.025, 0.025, 1.3, 5), 'folk', () => '#6a4428');
  const flag = make(flagGeo, 'folk', (i) => colors[(i * 3 + 1) % 6]);
  anim.push((t, w) => {
    const joy = 0.25 + (w.waters[0].y > P.high - 3 ? 0.75 : 0);
    spots.forEach(([x, z, a], i) => {
      const hop = Math.abs(Math.sin(t * 5 + i * 1.7)) * 0.14 * joy, y = 20.05 + hop, big = i % 2 === 0;
      o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      o.position.set(x, y + 0.4, z); o.updateMatrix(); body.setMatrixAt(i, o.matrix);
      o.position.set(x, y + 0.9, z); o.updateMatrix(); head.setMatrixAt(i, o.matrix);
      o.scale.setScalar(big ? 1 : 0); o.position.set(x + 0.24, y + 1.25, z); o.updateMatrix(); pole_.setMatrixAt(i, o.matrix);
      o.position.set(x + 0.24, y + 1.66, z); o.rotation.y = 0.35 * Math.sin(t * 4 * joy + i) - 0.35; o.updateMatrix(); flag.setMatrixAt(i, o.matrix);
    });
    for (const m of [body, head, pole_, flag]) m.instanceMatrix.needsUpdate = true;
  });
}

// 塔の外の遠景。砂丘、町並み、椰子を淡く 3 層
const FAR = [];
function horizon(g, r) {
  const mat = (color) => { const m = new THREE.MeshBasicMaterial({ color, fog: false, vertexColors: true }); FAR.push([m, m.color.clone()]); return m; };
  // 面の向きで濃淡をつける。光は使わない
  const shadeBy = (geo) => { const q = geo.index ? geo.toNonIndexed() : geo; q.computeVertexNormals(); const n = q.attributes.normal, c = []; for (let i = 0; i < n.count; i++) { const k = 0.82 + 0.18 * Math.max(-1, Math.min(1, n.getY(i) + n.getX(i) * 0.6)); c.push(k, k, k); } q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.deleteAttribute('uv'); return q; };
  const ring = (rad, spread, n, f) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.2, d = rad + r() * spread; const x = 9 + Math.cos(a) * d, z = 9 + Math.sin(a) * d; if (x < -15 || x > 21 || z < -9 || z > 21) f(x, z, a, i); } };
  [[21, 6, 34, '#b47e52', 2.6, 1.1], [33, 6, 28, '#c4957a', 4.5, 2.4], [48, 8, 26, '#d3ada0', 9, 4.2]].forEach(([rad, spread, n, color, w, h], layer) => {
    const dunes = [], city = [], palms = [];
    ring(rad + 3, spread, n, (x, z, a) => { const q = new THREE.SphereGeometry(w, 14, 7, 0, TAU, 0, Math.PI / 2); q.scale(1.3, h / w * (0.6 + r() * 0.6), 0.6); q.rotateY(Math.PI / 2 - a); q.translate(x, -4.1, z); dunes.push(shadeBy(q)); });
    ring(rad - 1, spread, n, (x, z, a, i) => {
      if (i % 3 === 0) { // 椰子
        const s = 1 + layer * 0.35;
        palms.push(shadeBy(put(pole(0.09 * s, 0.16 * s, 3.2 * s, 6), [x, -4 + 1.6 * s, z])));
        for (let k = 0; k < 7; k++) { const b = k / 7 * TAU, leaf = new THREE.ConeGeometry(0.22 * s, 1.7 * s, 4); leaf.scale(1, 1, 0.3); leaf.rotateZ(-Math.PI / 2 - 0.35); leaf.translate(0.8 * s, 0, 0); leaf.rotateY(b); leaf.translate(x, -4 + 3.2 * s, z); palms.push(shadeBy(leaf)); }
        return;
      }
      for (let k = 0; k < 5; k++) {
        const bw = 0.9 + r() * 1.5, bh = 0.8 + r() * (1.6 + layer), px = x + (k - 2) * 1.3 * -Math.sin(a) + (r() - 0.5), pz = z + (k - 2) * 1.3 * Math.cos(a) + (r() - 0.5);
        city.push(shadeBy(put(block(bw, bh, bw * 0.8), [px, -4 + bh / 2, pz])));
        if (r() < 0.3) city.push(shadeBy(put(new THREE.SphereGeometry(bw * 0.38, 10, 6, 0, TAU, 0, Math.PI / 2), [px, -4 + bh, pz])));
        else if (r() < 0.15) city.push(shadeBy(put(pole(0.25, 0.34, bh + 2, 8), [px, -4 + bh / 2 + 1, pz])));
      }
    });
    g.add(new THREE.Mesh(mergeGeometries(dunes), mat(color)), new THREE.Mesh(mergeGeometries(city), mat(['#e2b592', '#b98a86', '#c6a4aa'][layer])), new THREE.Mesh(mergeGeometries(palms), mat(['#5f7a44', '#87896c', '#ab9c94'][layer])));
  });
}

// 井戸のすぐ外の家並みと椰子と砂の尾根。淡い手前の層
function outskirts(g, r) {
  const walls = [], roofs = [], trunks = [], fronds = [], ridges = [];
  for (const [x, z] of [[22.5, -5], [24, 3], [22, 11], [26, 17], [23, -13], [14, 23], [5, 25], [-6, 23], [21, 23], [30, -4], [-17, 8], [-17, -4]]) {
    for (let k = 0; k < 4; k++) {
      const px = x + (k % 2) * 2 + r() * 0.8, pz = z + (k >> 1) * 2 + r() * 0.8, w = 1 + r() * 0.8, h = 0.8 + r() * 1.2;
      if (k === 3) {
        trunks.push(put(pole(0.09, 0.17, 3, 6), [px, -2.5, pz]));
        for (let i = 0; i < 7; i++) { const leaf = new THREE.ConeGeometry(0.24, 1.8, 4); leaf.scale(1, 1, 0.3); leaf.rotateZ(-Math.PI / 2 - 0.35); leaf.translate(0.85, 0, 0); leaf.rotateY(i / 7 * TAU); leaf.translate(px, -1, pz); fronds.push(leaf); }
        continue;
      }
      walls.push(put(block(w, h, w), [px, -4 + h / 2, pz]));
      roofs.push(put(block(w * 1.12, 0.12, w * 1.12), [px, -4 + h, pz]));
    }
    const q = new THREE.SphereGeometry(3.2, 16, 6, 0, TAU, 0, Math.PI / 2); q.scale(1.5, 0.16 + r() * 0.1, 0.45); q.rotateY(0.6); q.translate(x + 3.5, -4.05, z + 1.5); ridges.push(q);
  }
  const add = (list, color) => g.add(shade(new THREE.Mesh(mergeGeometries(list), std('out' + color, { color, roughness: 1, flatShading: true }))));
  add(walls, '#dcae86'); add(roofs, '#f0d2b0'); add(trunks, '#8a6a52'); add(fronds, '#7d9a62'); add(ridges, '#d6a878');
}

// 町の花綱、敷物、木
function festive(g, anim, r) {
  const beads = [];
  for (const [a, b] of [[[-11, 22.7, 2], [-6, 22.4, 1.8]], [[-6, 22.4, 1.8], [-2.2, 22.9, 2]], [[-2.2, 22.9, 2], [0.2, 22.2, -2.4]], [[0.2, 22.2, -2.4], [5, 22.3, -3.4]], [[5, 22.3, -3.4], [8.6, 22.3, -4]], [[8.6, 22.3, -4], [12.4, 22.3, -2.2]], [[12.4, 22.3, -2.2], [15.5, 22.4, -3.3]], [[-10.6, 22.2, 5.2], [-10.8, 22.6, 9.6]], [[-10.8, 22.6, 9.6], [-11, 22.4, 16]]])
    for (let i = 0; i <= 18; i++) { const k = i / 18; beads.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 0.7, a[2] + (b[2] - a[2]) * k, i, [1, 1, 1], ['#ffb000', '#ff6a00', '#ffd83a', '#e8305a'][i % 4]]); }
  g.add(inst(orb(0.13, 7, 5), std('bead', { color: '#fff', roughness: 0.7 }), beads, false));
  const rug = [[-4.4, 8.2, 2.4, 1.7, 0.2], [-5.6, 16.4, 2.6, 1.6, -0.3], [-3.2, 3.4, 2, 1.4, 0.5], [2.2, -4.6, 2.2, 1.3, -0.1], [-9, 8, 2, 1.4, 1.4]];
  rug.forEach(([x, z, w, d, a], i) => {
    const m = shade(new THREE.Mesh(block(w, 0.015, d), std('rug' + (i % 3), { map: stripes([['#b01e3c', '#ffb02e', '#1d5f8a'], ['#1c7a68', '#f2d9a0', '#c2410c'], ['#6a2a8a', '#ff8a3a', '#f7e3c0']][i % 3], 40 + i), roughness: 0.95 })));
    m.position.set(x, 20.02, z); m.rotation.y = a; g.add(m);
  });
  const trunks = [], leaves = [];
  for (const [x, z] of [[-10.8, -4.4], [-5.8, -4.8], [18.6, -4.4]]) {
    trunks.push(paint(put(pole(0.16, 0.28, 2.6), [x, 21.3, z]), '#6a4428'));
    for (let i = 0; i < 14; i++) leaves.push([x + (r() - 0.5) * 2.2, 22.6 + r() * 1.3, z + (r() - 0.5) * 2.2, r() * TAU, [1, 0.75, 1], ['#3f8a3a', '#5aa043', '#2f6e38'][i % 3]]);
  }
  g.add(joined(trunks), inst(new THREE.IcosahedronGeometry(0.66, 0), std('leaf', { color: '#fff', roughness: 0.8, flatShading: true }), leaves));
  for (let i = 0; i < 30; i++) { // 乾いた地面の草むらと岩
    const x = 20 + r() * 26, z = -10 + r() * 36, k = 0.3 + r() * 0.9;
    const m = shade(new THREE.Mesh(new THREE.DodecahedronGeometry(k, 0), std('rock', { color: '#b88a5c', roughness: 1, flatShading: true }))); m.position.set(i % 2 ? x : -x + 8, -3.9, z); m.scale.y = 0.6; g.add(m);
  }
}

function peacock() {
  const g = new THREE.Group(), body = [], blue = '#1456c8';
  body.push(paint(put(orb(0.36), [0, 0.62, 0], null, [1.25, 1, 0.9]), blue), paint(put(pole(0.09, 0.14, 0.6), [0.36, 0.95, 0], [0, 0, -0.35]), blue), paint(put(orb(0.15), [0.48, 1.28, 0]), blue), paint(put(new THREE.ConeGeometry(0.05, 0.2, 6), [0.66, 1.25, 0], [0, 0, -Math.PI / 2]), '#e8c060'));
  for (let i = -1; i <= 1; i++) body.push(paint(put(orb(0.035), [0.46, 1.52, i * 0.1]), '#28c0b0'), paint(put(pole(0.008, 0.008, 0.16), [0.47, 1.43, i * 0.06], [i * 0.4, 0, 0]), '#104080'));
  for (const s of [-1, 1]) body.push(paint(put(pole(0.035, 0.035, 0.36), [0.04, 0.2, s * 0.12]), '#c89a50'));
  g.add(joined(body));
  const tail = new THREE.Group(), feathers = [];
  for (let ring = 0; ring < 3; ring++) for (let i = 0, n = 17 - ring * 3; i < n; i++) {
    const a = -1.55 + i / (n - 1) * 3.1, len = 2 - ring * 0.5, l = [paint(put(block(0.05, len, 0.02), [0, len / 2, 0]), '#2c8a52'), paint(put(orb(0.17, 10, 8), [0, len, 0], null, [1, 1.3, 0.25]), '#1f9e68'), paint(put(orb(0.09), [0, len, 0.04], null, [1, 1.2, 0.3]), '#f2c030'), paint(put(orb(0.052), [0, len, 0.066], null, [1, 1, 0.4]), '#152a90')];
    const m = joined(l); m.position.z = ring * 0.035; m.userData.a = a; feathers.push(m); tail.add(m);
  }
  tail.position.set(-0.28, 0.66, 0); tail.rotation.y = Math.PI / 2; g.add(tail);
  return { g, open: (k) => { feathers.forEach((m) => { m.rotation.z = -m.userData.a * (0.06 + 0.94 * k); m.rotation.x = -(1 - k) * 1.35; }); } };
}

const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
// 見せ場のカメラ。向きの水平はそのまま、傾きの操作は変わらない
const SHOTS = {
  well: { dir: new THREE.Vector3(1, 1.75, 1).normalize(), at: [6, 4, 7.5], len: 1.16, fov: 45 },
  storm: { dir: new THREE.Vector3(1, 1.02, 1).normalize(), at: [5, 9, 7], len: 1.1, fov: 37 },
  gold: { dir: new THREE.Vector3(1, 1.08, 1).normalize(), at: [3.5, 18.5, 6], len: 1.14, fov: 39 },
};
const BASE = new THREE.Vector3(1, 0.98, 1).normalize(), ks = { well: 0, storm: 0, gold: 0 };
const eye = new THREE.Vector3(), dir = new THREE.Vector3(), aimAt = new THREE.Vector3(), rel = new THREE.Vector3(), mine = new THREE.Vector3(1e9, 0, 0);
let far = 25, last = -1;
function view(w, camera, dt, rain) {
  if (!camera.position.equals(mine)) far = camera.position.length();
  const b = w.ball, y = w.waters[0].y, rise = !!w.st?.rise;
  const want = {
    well: rise || b.z > 6.3 ? 0 : smooth((b.x - 7) / 6) * smooth((16.5 - b.y) / 2.5) * smooth((b.y - 8) / 2),
    storm: rise && b.x > -1 ? smooth((rain - 0.3) * 2) * (1 - smooth((y - 10) / 4)) : 0,
    gold: rise && b.x > -1 ? smooth((y - 10) / 4) : 0,
  };
  const cut = w.t < last || w.t < 0.2; last = w.t;
  const step = cut ? 1 : 1 - Math.exp(-1.8 * Math.min(0.1, dt || 0.016));
  eye.set(0, 0, 0); dir.copy(BASE); aimAt.set(0, 0, 0); let len = 1, fov = 30;
  for (const n in SHOTS) {
    const k = (ks[n] += (want[n] - ks[n]) * step), s = SHOTS[n];
    rel.set(s.at[0] - b.x, s.at[1] - b.y, s.at[2] - b.z);
    aimAt.addScaledVector(rel, k); dir.addScaledVector(rel.copy(s.dir).sub(BASE), k); len += (s.len - 1) * k; fov += (s.fov - 30) * k;
  }
  camera.position.copy(dir.normalize()).multiplyScalar(far * len).add(aimAt); mine.copy(camera.position);
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(aimAt);
}

export default {
  ground: -4, dust: [0.08, 0.04, '#ffe4b0'],
  floor: { main: ['#ffffff', '#f2e2c8'], floor: ['#ffffff', '#f2e2c8'], wall: ['#d8c0a0', '#c8b090'], cloth: ['#ffffff', '#ffffff'] },
  rail: { color: '#e8c28a', roughness: 0.8 }, trim: { color: '#f4dcae', roughness: 0.7 }, skirt: 40, thick: 0.1,
  mat(name) { return name === 'cloth' ? M.cloth() : name === 'wall' ? M.wall() : M.floor(); },
  side() { return M.wall(); },
  rails(list) { // 低い石の手すり。高い壁は舟がこぼれないためのもので、見せない
    const bar = [], post = [];
    const g = new THREE.Group();
    for (const q of list) {
      if (q.e[1] > 2) continue;
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.1));
      bar.push(put(block(L, 0.11, 0.2), [0, h, 0]).applyMatrix4(X));
      for (let i = 0; i <= n; i++) post.push(put(pole(0.07, 0.1, h * 2, 8), [-L / 2 + i * L / n, 0, 0]).applyMatrix4(X), put(orb(0.1, 8, 6), [-L / 2 + i * L / n, h + 0.14, 0]).applyMatrix4(X));
    }
    g.add(shade(new THREE.Mesh(mergeGeometries(bar), M.lite())), shade(new THREE.Mesh(mergeGeometries(post), M.stone())));
    return g;
  },
  mover(m, kit) {
    let o = null;
    if (m.skin === 'monkey') o = monkey();
    else if (m.skin === 'carrier') o = carrier();
    else if (m.skin === 'pillar') o = pillar();
    else if (m.skin === 'pot') o = joined([paint(put(pot(), [0, 0, 0], null, [1.2, 1.2, 1.2]), '#c4562c'), paint(put(new THREE.TorusGeometry(0.37, 0.035, 6, 24), [0, 0.36, 0], [Math.PI / 2, 0, 0]), '#f7e3c0'), paint(put(new THREE.TorusGeometry(0.14, 0.03, 6, 16), [0, 0.8, 0], [Math.PI / 2, 0, 0]), '#f29d1f')]);
    if (!o) return null;
    kit.anim.push((t, w) => {
      o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z);
      const hop = m.hit ? Math.max(0, 1 - (w.t - m.hit) * 2) : 0;
      if (m.skin === 'monkey') { o.position.y += Math.sin(hop * Math.PI) * 0.6; o.rotation.y = Math.sin(t * 0.7) * 0.5; }
    });
    return o;
  },
  check(c, i, kit) { // 灯をともす
    const g = new THREE.Group(), flames = [];
    if (i === 3) return g;
    for (const [a, b] of i === 4 ? [[0.3, 0.3], [0.3, 3.7]] : [[0.25, 0.3], [0.25, c.d - 0.3]]) {
      const x = c.x + a, z = c.z + b;
      g.add(joined([paint(put(pole(0.07, 0.16, 0.6), [x, c.h + 0.3, z]), '#c89040'), paint(put(pole(0.22, 0.1, 0.12, 12), [x, c.h + 0.66, z]), '#e0a93a')]));
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 8), new THREE.MeshBasicMaterial({ color: lin('#ff9a2a').multiplyScalar(3) })); f.position.set(x, c.h + 0.88, z); g.add(f); flames.push(f);
    }
    kit.anim.push((t, w) => { flames.forEach((f, k) => { f.visible = w.checkIndex >= i; f.scale.y = 1 + 0.2 * Math.sin(t * 13 + k * 2); }); });
    return g;
  },
  goal(G, kit) { // 色の粉で描いた輪と、尾をひらく孔雀
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const art = canvasTex(512, (c, s) => {
      c.translate(s / 2, s / 2);
      const cols = ['#e0304f', '#ff8a12', '#ffd21e', '#2f9e6b', '#1f7ab8', '#a3308c'];
      for (let ring = 0; ring < 5; ring++) { const n = 8 + ring * 4, rad = 240 - ring * 46; c.fillStyle = cols[(ring * 2 + 4) % 6]; c.beginPath(); c.arc(0, 0, rad - 16, 0, TAU); c.fill(); for (let i = 0; i < n; i++) { c.fillStyle = cols[(ring + (i % 2) * 2) % 6]; c.save(); c.rotate(i / n * TAU); c.beginPath(); c.ellipse(rad - 22, 0, 30, 13, 0, 0, TAU); c.fill(); c.restore(); } c.strokeStyle = '#fff8e8'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, rad - 40, 0, TAU); c.stroke(); }
    });
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.95, 48), phys({ map: art, roughness: 0.5, transparent: true, alphaTest: 0.1 })); pad.rotation.x = -Math.PI / 2; pad.position.set(x, G.h + 0.015, z); pad.receiveShadow = true; g.add(pad);
    const p = peacock(); p.g.position.set(x - 2.3, G.h, z - 1.4); p.g.rotation.y = -0.35; p.g.scale.setScalar(1.35); g.add(p.g);
    let k = 0, last = 0;
    kit.anim.push((t, w) => { const dt = Math.min(0.1, Math.abs(t - last)); last = t; const want = w.done || Math.hypot(w.ball.x - x, w.ball.z - z) < 5 ? 1 : 0; k += (want - k) * (1 - Math.exp(-2.2 * dt)); p.open(k); });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#4b9ad6'); q.addColorStop(0.45, '#f7e2b4'); q.addColorStop(0.72, '#e2ad72'); q.addColorStop(1, '#b57f4f'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    const g = new THREE.Group(), r = rng(31);
    kit.base.add(g);
    // 乾いた大地。井戸は切り取って見せる
    const sand = shade(new THREE.Mesh(new THREE.PlaneGeometry(160, 160), std('sand', { map: canvasTex(512, (c, s) => speckle(c, s, rng(5), '#c9975f', ['#e8c088', '#a8764a'], 2400)), roughness: 1 })));
    sand.material.map.repeat.set(18, 18); sand.rotation.x = -Math.PI / 2; sand.position.set(8, -4.02, 8); g.add(sand);
    FAR.length = 0; town(g, kit.anim, r); festive(g, kit.anim, r); flights(g); relics(g, kit.anim, r); bottom(g, kit.anim, r); sky3d(g, kit.anim, r); breaking(g, kit.anim); crowd(g, kit.anim, r); horizon(g, r); outskirts(g, r);
    // 町の雨だまり
    const puddle = new THREE.MeshPhysicalMaterial({ color: '#9fd4ff', roughness: 0.02, metalness: 0.7, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const list = []; for (let i = 0; i < 11; i++) { const x = -11 + r() * 10.4, z = 4 + r() * 13; for (let k = 0; k < 4; k++) { const geo = new THREE.CircleGeometry(0.16 + r() * 0.3, 14); geo.rotateX(-Math.PI / 2); list.push(put(geo, [x + (r() - 0.5) * 0.7, 20.012 + (i * 4 + k) * 0.0002, z + (r() - 0.5) * 0.5])); } }
    const pm = fx(new THREE.Mesh(mergeGeometries(list), puddle)); g.add(pm);
    kit.anim.push((t, w) => { puddle.opacity = 0.4 * (w.st?.rain || 0); pm.visible = puddle.opacity > 0.02; });
  },
  mood(t, w, env) {
    const rain = w.st?.rain || 0, y = w.waters[0].y, after = smooth((y - 12) / 5), storm = rain * (1 - after);
    const deep = smooth((19 - w.ball.y) / 14);
    const flash = storm > 0.3 && (t % 4.3 < 0.09 || (t % 4.3 > 0.2 && t % 4.3 < 0.26)) ? 1 : 0;
    BAND.value = 1 - rain * 0.85; WET.value = storm;
    POST.uniforms.storm.value = storm; POST.uniforms.dusk.value = after * rain * 0.35;
    env.sun.color.set('#fff2d8').lerp(new THREE.Color('#7f9ad8'), storm).lerp(new THREE.Color('#ffc468'), after * rain);
    // 降りるあいだに日が傾き、階段の影がのびる
    const hour = Math.min(1, (w.t || 0) / 70);
    env.sun.position.set(8 + hour * 18, 42 - hour * 12, 26 - hour * 14);
    env.sun.intensity = (1.85 + Math.min(0.6, w.t * 0.04) + after * rain * 0.3) * (1 - storm * 0.72) + flash * 4;
    env.fill.color.set('#ffe8c8').lerp(new THREE.Color('#4aa8ff'), deep * (1 - after)).lerp(new THREE.Color('#3458a8'), storm);
    env.fill.groundColor.set('#8a5a38').lerp(new THREE.Color('#123a44'), deep * (1 - after));
    env.fill.intensity = 0.6 + deep * (1 - after) * 0.4 - storm * 0.1 + flash * 2;
    env.rim.color.set('#ffb070').lerp(new THREE.Color('#6a8aff'), storm); env.rim.intensity = 0.7 + after * rain * 1.8;
    env.haze.color.set('#e8c090').lerp(new THREE.Color('#2a6aa8'), deep * (1 - after)).lerp(new THREE.Color('#161e3c'), storm).lerp(new THREE.Color('#f0c088'), after * rain);
    for (const [m, c] of FAR) m.color.copy(c).lerp(env.haze.color, 0.12).multiplyScalar(1 - storm * 0.7);
    view(w, env.camera, env.dt, rain);
  },
  post: POST,
};
