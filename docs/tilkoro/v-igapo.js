// アマゾンの浸水林の見た目。乾いた森に水が上がり、水の中の林を抜けて樹冠へ出る。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = (r, a) => a[Math.floor(r() * a.length)];
const HIGH = 5.34; // 雨の季節の水面の高さ
// 水に沈む区画 [x0, z0, x1, z1]
const FLOOD = [[22, 19, 50, 37], [-22, -2, 27, 19], [-22, 19, 22, 30]];
const wetAt = (x, z) => FLOOD.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
const U = { uWL: { value: 0 }, uT: { value: 0 }, uLow: { value: 0 } };

// 水面より下は紅茶色に沈め、上を向いた面に光の網を映す。幹には水が引いたあとの線を残す
function wet(m, stain = false) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvB=q.xyz;}');
    const inside = FLOOD.map(([a, b, c, d]) => `(vB.x>${a}.&&vB.x<${c}.&&vB.z>${b}.&&vB.z<${d}.)`).join('||');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;uniform float uWL,uT;')
      .replace('#include <color_fragment>', `#include <color_fragment>
${stain ? `diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.64,.54),1.-smoothstep(5.75,5.85,vB.y+.08*sin(vB.x*5.+vB.z*4.)));
` : ''}
if((${inside})&&vB.y<uWL&&uWL>.5){float d=clamp((uWL-vB.y)/4.5,0.,1.);diffuseColor.rgb*=mix(vec3(.62,.96,.96),vec3(.3,.58,.66),d);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if((${inside})&&uWL>.5&&vB.y<uWL-.05){float a=sin(vB.x*2.3+sin(vB.z*1.7+uT*.9)*1.6+uT*.7),b=sin(vB.z*2.5+sin(vB.x*1.9-uT*1.1)*1.6),c=sin((vB.x+vB.z)*1.6+uT*.8);
float k=pow(max(1.-abs(a+b+c)*.55,0.),4.);float up=max(normalize(normal).y*0.+1.,0.);
totalEmissiveRadiance+=vec3(.3,.7,.55)*k*up*smoothstep(0.,.5,uWL-vB.y)*.55;
totalEmissiveRadiance+=diffuseColor.rgb*vec3(.08,.22,.22)+vec3(.0,.03,.035);}`);
  };
  m.customProgramCacheKey = () => 'igapo' + stain;
  return m;
}
const mats = {};
const mat = (k, o, stain) => (mats[k] ||= wet(phys(o), stain));
const plain = (k, o) => (mats[k] ||= phys(o));

// ---- 絵柄 ----
function speck(g, s, r, n, cols, a, b) {
  for (let i = 0; i < n; i++) { g.fillStyle = pick(r, cols); g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, (a + r() * b) * 0.5, r() * TAU, 0, TAU); g.fill(); }
}
const texes = {};
const T = (k) => (texes[k] ||= canvasTex(512, (g, s) => {
  const r = rng(k.length * 97 + k.charCodeAt(0));
  if (k === 'litter') {
    g.fillStyle = '#8b6a48'; g.fillRect(0, 0, s, s); speck(g, s, r, 900, ['#6e5036', '#9a7a52', '#7a5a3c'], 2, 5);
    for (let i = 0; i < 170; i++) {
      const x = r() * s, y = r() * s, a = r() * TAU, l = 14 + r() * 16; g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = pick(r, ['#c8893a', '#a8642c', '#d8a850', '#8a5428', '#b8772f', '#9a8a3a']); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.6, l, 0); g.quadraticCurveTo(0, l * 0.6, -l, 0); g.fill();
      g.strokeStyle = 'rgba(70,35,10,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
    }
  } else if (k === 'bark') {
    g.fillStyle = '#b39a7c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 320; i++) { g.strokeStyle = pick(r, ['#7a624a', '#d0bc9c', '#8f765a', '#6a5440']); g.lineWidth = 1 + r() * 5; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 6 * r(), y + 30, x - 8 * r(), y + 60, x + 3, y + 40 + r() * 80); g.stroke(); }
    speck(g, s, r, 120, ['rgba(120,150,80,.6)', 'rgba(220,220,190,.5)'], 3, 9);
  } else if (k === 'silt') {
    g.fillStyle = '#c2a468'; g.fillRect(0, 0, s, s); speck(g, s, r, 700, ['#a98a52', '#d8bc80', '#8a7040'], 2, 5);
    g.strokeStyle = 'rgba(100,75,35,.4)'; g.lineWidth = 6;
    for (let y = 20; y < s; y += 52) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + y) * 12); g.stroke(); }
    speck(g, s, r, 40, ['#6a4a24', '#8a5a2a', '#5a5a28'], 9, 12);
  } else if (k === 'moss') {
    g.fillStyle = '#7a8a3c'; g.fillRect(0, 0, s, s); speck(g, s, r, 2400, ['#5a7030', '#95a848', '#6a8034', '#b0bc5a', '#8a6a44'], 2, 6);
  } else if (k === 'leaf') {
    g.fillStyle = '#e8f0d0'; g.fillRect(0, 0, s, s);
  }
}));
// 大きな葉の葉脈。中心から放射状に分かれる
const veins = () => (texes.veins ||= canvasTex(1024, (g, s) => {
  g.fillStyle = '#d4dcc0'; g.fillRect(0, 0, s, s); const r = rng(8), c = s / 2;
  g.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU;
    const branch = (x, y, a2, len, w, depth) => { const x2 = x + Math.cos(a2) * len, y2 = y + Math.sin(a2) * len; g.strokeStyle = 'rgba(255,255,226,.85)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (depth) for (const d of [-0.45, 0.45]) branch(x2, y2, a2 + d + (r() - 0.5) * 0.2, len * 0.72, w * 0.6, depth - 1); };
    branch(c, c, a, s * 0.17, 9, 3);
  }
  speck(g, s, r, 500, ['rgba(120,140,70,.35)'], 3, 7);
}));

// ---- 形 ----
const lumps = (seed, detail = 1, amp = 0.5) => {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, r = rng(seed);
  for (let i = 0; i < p.count; i++) { const q = 1 - amp / 2 + r() * amp; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); }
  g.computeVertexNormals(); return g;
};
// 菱形の葉を集めた小さな房。半径 1
function sprig(seed, n, size, droop = 0.25) {
  const r = rng(seed), pos = [], nor = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 1.5, a = i * 2.4 + r(), d = V3(Math.cos(a) * Math.sqrt(Math.max(0, 1 - y * y)), y * 0.65, Math.sin(a) * Math.sqrt(Math.max(0, 1 - y * y)));
    const c = d.clone().multiplyScalar(0.45 + r() * 0.55), nn = d.clone().add(V3(0, 0.9, 0)).normalize();
    const t = V3(r() - 0.5, r() - 0.5, r() - 0.5).cross(nn).normalize(), b = V3().crossVectors(nn, t), l = size * (0.75 + r() * 0.5);
    const tip = c.clone().addScaledVector(t, l).addScaledVector(nn, -l * droop), back = c.clone().addScaledVector(t, -l * 0.8), lft = c.clone().addScaledVector(b, l * 0.48), rgt = c.clone().addScaledVector(b, -l * 0.48);
    for (const p of [tip, lft, back, tip, back, rgt]) { pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// 葉の房。葉を何枚も描いた板を重ねる。半径 1
function tuft(seed, n, size = 0.85) {
  const r = rng(seed), list = [], o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(size * 2, size * 2), a = i * 2.4 + r(), d = i ? 0.3 + r() * 0.3 : 0;
    o.position.set(Math.cos(a) * d, (r() - 0.4) * 0.6, Math.sin(a) * d); o.rotation.set(-0.95 + (r() - 0.5) * 0.9, r() * TAU, 0, 'YXZ'); o.updateMatrix(); g.applyMatrix4(o.matrix);
    const nn = g.attributes.normal; for (let k = 0; k < nn.count; k++) nn.setXYZ(k, Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35);
    list.push(g);
  }
  return mergeGeometries(list);
}
const spray = () => (texes.spray ||= canvasTex(512, (c, s) => {
  const r = rng(14);
  for (let i = 0; i < 150; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * s * 0.39, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, l = s * (0.045 + r() * 0.03);
    c.save(); c.translate(x, y); c.rotate(a + (r() - 0.5) * 1.6);
    const v = 150 + Math.floor(r() * 105); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.8, l * 1.3, 0); c.quadraticCurveTo(0, l * 0.8, -l, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-l, 0); c.lineTo(l, 0); c.stroke(); c.restore();
  }
}));
const foliage = () => mat('foliage', { color: '#ffffff', map: spray(), alphaTest: 0.5, roughness: 0.65, side: THREE.DoubleSide });
// 板のような根を張る幹。高さ 1、半径 1
function trunk(seed, fins = 5) {
  const g = new THREE.CylinderGeometry(1, 1.15, 1, fins * 4, 7, true), p = g.attributes.position, r = rng(seed), ph = r() * TAU, len = Array.from({ length: fins }, () => 0.6 + r() * 0.8);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i);
    y = y * y * 0.55 + y * 0.45; // 根元に段を集める
    const a = Math.atan2(z, x), k = ((a + ph) / TAU * fins % fins + fins) % fins, fin = Math.max(0, Math.cos((k % 1 - 0.5) * TAU)) ** 3 * len[Math.floor(k)];
    const q = (1 - y * 0.35) * (1 + fin * 4.2 * Math.max(0, 1 - y / 0.3) ** 2.2) * (1 + Math.sin(a * 3 + y * 9) * 0.06);
    p.setXYZ(i, x * q + Math.sin(y * 5 + seed) * 0.18 * y, y, z * q + Math.cos(y * 4 + seed) * 0.14 * y);
  }
  g.computeVertexNormals(); return g;
}
// 曲がりくねった根や流木
function twist(pts, rad, seg = 12, radial = 6, taper = 0.4) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, rad, radial, false), p = g.attributes.position;
  for (let i = 0; i <= seg; i++) { const o = c.getPointAt(i / seg), k = 1 - taper * (i / seg); for (let j = 0; j <= radial; j++) { const n = i * (radial + 1) + j; p.setXYZ(n, o.x + (p.getX(n) - o.x) * k, o.y + (p.getY(n) - o.y) * k, o.z + (p.getZ(n) - o.z) * k); } }
  return g;
}
// 輪郭 [長さの位置 0〜1, 半径] を長さの向きに回した胴。前が +x、長さ 1
function hull(profile, color, seg = 20, rings = 28, flat = 1) {
  const at = (t) => { let i = 0; while (i < profile.length - 2 && t > profile[i + 1][0]) i++; const [a, ra] = profile[i], [b, rb] = profile[i + 1]; return ra + (rb - ra) * clamp((t - a) / (b - a)); };
  const pos = [], col = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, q = at(t);
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, y = Math.cos(a) * q, z = Math.sin(a) * q * flat; pos.push(t - 0.5, y, z); const c = lin(color(t, Math.cos(a), a)); col.push(c.r, c.g, c.b); }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const n = i * (seg + 1) + j, m = n + seg + 1; idx.push(n, n + 1, m, n + 1, m + 1, m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const plate = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ShapeGeometry(s, 4); };

// 置き場所をためて、形ごとに 1 回の描画にする
function scatter(geos, material) {
  const lists = geos.map(() => []), o = new THREE.Object3D(); let n = 0;
  return {
    add(x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.updateMatrix(); lists[n++ % geos.length].push([o.matrix.clone(), color]); },
    into(g, cast = false, soft = false) {
      geos.forEach((geo, i) => {
        if (!lists[i].length) return;
        const m = new THREE.InstancedMesh(geo, material, lists[i].length);
        lists[i].forEach(([mx, c], k) => { m.setMatrixAt(k, mx); m.setColorAt(k, lin(c)); });
        m.castShadow = cast; m.receiveShadow = !soft; if (soft) m.userData.fx = true; g.add(m);
      });
    },
  };
}
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

// 道を隠さない所だけに置く。カメラは (1, .98, 1) の向きから見る
const DIR = V3(1, 0.98, 1).normalize();
function guard(lv) {
  const pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, c.h[0] + 0.4, c.z + 0.5]);
  for (const s of lv.sheets) s.pts.forEach((p, i) => { if (i % 5 === 0) pts.push([p[0], p[1] + 0.4, p[2]]); });
  for (let t = 0; t <= 1; t += 0.12) pts.push([30, 0.4 + t * 5.6, 32], [-7.9 - t * 6.2, 6, 9.3]);
  for (let y = 2.4; y < 6; y += 1) pts.push([6.5, y, 14.5]);
  for (let y = 6; y < 11.5; y += 1.2) pts.push([-17.5, y, 5.5]);
  return (x, y, z, rad) => {
    for (const q of pts) {
      const dx = x - q[0], dy = y - q[1], dz = z - q[2], t = dx * DIR.x + dy * DIR.y + dz * DIR.z;
      if (t > -0.6 && dx * dx + dy * dy + dz * dz - t * t < (rad + 0.7) ** 2) return false;
    }
    return true;
  };
}

const GREEN = ['#3f8a3a', '#5aa23e', '#2a6c3c', '#86b446', '#4a8a30', '#2f7a48'];
const DRY = ['#b8902e', '#8aa040', '#c8a84a', '#6a8a34', '#a87028'];
const BARK = ['#9a7a5c', '#b0987a', '#80684e', '#a48a70', '#c0ae92'];

// ---- 森 ----
function forest(g, lv, r, ok) {
  const trunks = scatter([trunk(1, 5), trunk(2, 6), trunk(3, 4)], mat('bark', { color: '#ffffff', map: T('bark'), bumpMap: T('bark'), bumpScale: 3, roughness: 0.85 }, true));
  const limbs = scatter([twist([V3(0, 0, 0), V3(0.35, 0.12, 0.05), V3(0.65, 0.4, -0.06), V3(1, 0.46, 0)], 0.09, 5, 4, 0.6)], mats.bark);
  const leaves = scatter([tuft(11, 6), tuft(12, 7, 0.75), tuft(13, 5, 0.95)], foliage());
  const hang = scatter([0, 1].map((k) => twist([V3(0, 0, 0), V3(0.12, -0.3, 0.05), V3(-0.08, -0.65, 0), V3(0.05, -1, 0)].map((p) => p.multiplyScalar(1)), 0.022 + k * 0.008, 5, 3, 0.3)), mat('vinehang', { color: '#ffffff', roughness: 0.8 }));
  // 葉は道の手前では大きく空ける
  const clear = (x, y, z, rad) => ok(x, y, z, rad) && ok(x - 1.6, y - 1.5, z - 1.6, rad);
  const tree = (x, z, rad, h, base = 0) => {
    for (let y = base + 0.5; y < base + h; y += 0.8) if (!ok(x, y, z, y - base < 1.2 ? rad * 2.4 : rad)) { h = y - base - 0.8; break; }
    if (h < 3) return;
    trunks.add(x, base, z, rad, h, rad, pick(r, BARK), r() * TAU);
    const top = base + h, pal = x > 33 ? DRY : GREEN;
    for (let i = 0, made = 0; i < 10 && made < 3; i++) {
      const a = r() * TAU, d = i ? 0.6 + r() * 1.4 : 0, s = 1 + r() * 0.8, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = top - 0.2 + (r() - 0.35) * 1.3;
      if (!clear(px, py, pz, s)) continue;
      made++;
      leaves.add(px, py, pz, s, s * 0.8, s, pick(r, pal), r() * TAU);
      if (d > 0.8) limbs.add(x, py - d * 0.45, z, d, d, d, pick(r, BARK), -a);
      if (r() < 0.35 && clear(px, py - 2, pz, 0.3)) hang.add(px, py - 0.3, pz, 1, 1 + r() * 2.6, 1, '#6a7a34', r() * TAU);
    }
  };
  // 水の中と岸の林。奥（x+z の小さい側）ほど密に。水の区画の手前は見通せるように空ける
  for (let gx = -27; gx < 54; gx += 3.6) for (let gz = -5; gz < 44; gz += 3.6) {
    const x = gx + (r() - 0.5) * 2.6, z = gz + (r() - 0.5) * 2.6;
    if (x < -23 || z < -3 || (x > -6 && x < 28 && z > 18.5)) continue;
    const far = x + z < 30, q = r();
    tree(x, z, 0.18 + q * q * 0.5, wetAt(x, z) ? 7.6 + r() * 4.5 : far ? 7 + r() * 5 : 5.5 + r() * 5);
  }
  // 樹冠を支える大木。はるか下の森から立つ
  for (const [x, z, rad, h] of [[-21, -3.6, 0.85, 14], [-31.5, -12.5, 1.0, 16], [-27, -15, 0.7, 17], [-22, -12.5, 0.55, 13], [-16, -6, 0.6, 14.5], [-33, -6, 0.6, 15], [-21.5, 2.5, 1.1, 18.5]]) tree(x, z, rad, h - (x < -23 || z < -3 ? 0 : 6), x < -23 || z < -3 ? -6 : 0);
  // 樹冠の葉。台と橋の下を埋める
  for (let i = 0; i < 270; i++) {
    const x = -34 + r() * 21, z = -16 + r() * 16, s = 0.8 + r() * 1.2, y = 5.6 + r() * 4;
    if (!clear(x, y, z, s * 0.8) || (x > -16 && z > -2)) continue;
    leaves.add(x, y, z, s, s * 0.7, s, pick(r, GREEN), r() * TAU);
  }
  // 下生え
  for (let i = 0; i < 300; i++) {
    const x = -23 + r() * 76, z = -3 + r() * 46, s = 0.3 + r() * 0.6;
    if (!ok(x, s * 0.6, z, s * 0.8)) continue;
    leaves.add(x, s * 0.35, z, s, s * 0.8, s, pick(r, x > 33 ? DRY : GREEN), r() * TAU);
  }
  // 奥の林の壁。低い目線で空だけにならないようにする
  for (let i = 0; i < 150; i++) {
    const x = -13 + r() * 58, z = -5.5 - r() * 6, sz = 1.6 + r() * 1.6, y = -3 + r() * r() * 11;
    if (ok(x, y, z, sz)) leaves.add(x, y, z, sz, sz * 0.8, sz, pick(r, ['#2a6c4c', '#357a50', '#24584a', '#4a8a50']), r() * TAU);
  }
  trunks.into(g, true); limbs.into(g); leaves.into(g, false, true); hang.into(g);
}

// ---- 地面と、はるか下の川 ----
function ground(g, r) {
  const soil = canvasTex(1024, (c, s) => {
    c.fillStyle = '#3a2a18'; c.fillRect(0, 0, s, s); const q = rng(4);
    speck(c, s, q, 1800, ['#2c2012', '#4a3820', '#3c3820'], 3, 9);
    // 落ち葉を 1 枚ずつ
    for (let i = 0; i < 2200; i++) {
      const x = q() * s, y = q() * s, a = q() * TAU, l = 6 + q() * 9;
      c.fillStyle = pick(q, ['#6a4820', '#805a24', '#54381a', '#8a6a30', '#4c4a22', '#5a3018']);
      c.beginPath(); c.ellipse(x, y, l, l * 0.4, a, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(30,18,8,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  });
  soil.repeat.set(5, 4);
  const geo = new THREE.PlaneGeometry(78, 49, 78, 49); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 15, z = p.getZ(i) + 20.5; p.setXYZ(i, x, -0.35 + Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.16 + Math.sin(x * 0.23 + z * 0.31) * 0.12, z); }
  geo.computeVertexNormals();
  const floor = new THREE.Mesh(geo, mat('soil', { map: soil, bumpMap: soil, bumpScale: 4, roughness: 0.95, color: '#ffffff' })); floor.receiveShadow = true; g.add(floor);
  // 岸の崖
  const bank = mat('bank', { color: '#4a3422', map: T('bark'), roughness: 0.95 });
  for (const [w, x, z, ry] of [[78, 15, -4, Math.PI], [49, -24, 20.5, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 6), bank); m.position.set(x, -3.3, z); m.rotation.y = ry; g.add(m); }
}
// 蛇行する川。空を映す鏡にする
// 川はゴールから地平線へ蛇行する。d は奥への距離、w は横のずれ
const bend = (d) => Math.sin(d * 0.17) * 9 + Math.sin(d * 0.43 + 2) * 2.6;
const onRiver = (d, w) => [-38 + (w - d) * 0.707, -22 - (w + d) * 0.707];
const offRiver = (x, z) => { const d = -(x + 38 + z + 22) * 0.707, w = (x + 38 - z - 22) * 0.707; return Math.min(Math.abs(w - bend(d)), Math.abs(w - bend(d) - 17)); };
// 樹冠の先の地面。端は夕もやの色に溶かす
const HORIZON = '#c4808c';
function farland(g, r) {
  const X0 = -190, Z0 = -170, W = 260, D = 220;
  const map = canvasTex(2048, (c, s) => {
    const q = rng(5); c.fillStyle = '#2c5a34'; c.fillRect(0, 0, s, s);
    speck(c, s, q, 16000, ['#1f4a2c', '#3e7038', '#588a3c', '#24523a', '#6a9440'], 3, 9);
    const P = (x, z) => [(x - X0) / W * s, (z - Z0) / D * s];
    const trace = (f, d0, d1) => { c.beginPath(); for (let d = d0; d <= d1; d += 0.8) c.lineTo(...P(...onRiver(d, f(d)))); };
    const flow = (f, width, d0, d1) => {
      c.lineCap = c.lineJoin = 'round';
      // 砂の岸、木立の映り込み、空を映す水の順に重ねる
      const sky = c.createLinearGradient(...P(...onRiver(d0, 0)), ...P(...onRiver(d1, 0))); ['#e8f4ff', '#ffe2b8', '#bcd8ff', '#ffc4b4', '#f0ecff', '#ffd898', '#ffe8e0'].forEach((h, i) => sky.addColorStop(i / 6, h));
      for (const [w, col] of [[width * 1.22, '#d8c090'], [width, '#1e4a44'], [width * 0.8, sky]]) { c.strokeStyle = col; c.lineWidth = w / W * s; trace(f, d0, d1); c.stroke(); }
    };
    flow(bend, 7.5, -18, 150);
    flow((d) => bend(d) + 17 + Math.sin(d * 0.31) * 4, 2.6, 10, 120);
    flow((d) => bend(d) - 13 - Math.sin(d * 0.5) * 2, 1.4, 16, 70);
    // 水面の雲
    for (let i = 0; i < 110; i++) {
      const d = -14 + q() * 130, [px, py] = P(...onRiver(d, bend(d) + (q() - 0.5) * 3.2)), rad = (0.5 + q() * 1.3) / W * s;
      const k = c.createRadialGradient(px, py, 0, px, py, rad); k.addColorStop(0, 'rgba(255,255,255,.9)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    // 三日月の形に取り残された湖
    for (const [x, z, rad] of [[-52, -15, 4], [-33, -55, 3.4], [-78, -22, 3.4]]) { c.strokeStyle = '#ffe4c0'; c.lineWidth = 2.2 / W * s; c.beginPath(); c.arc(...P(x, z), rad / W * s, 0.4, 4.4); c.stroke(); }
    const [cx, cy] = P(-24, -6), fade = c.createRadialGradient(cx, cy, 72 / W * s, cx, cy, 138 / W * s);
    fade.addColorStop(0, 'rgba(196,128,140,0)'); fade.addColorStop(1, HORIZON); c.fillStyle = fade; c.fillRect(0, 0, s, s);
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const geo = new THREE.PlaneGeometry(W, D); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color: '#e8e0d0', fog: false }));
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(600, 500), new THREE.MeshBasicMaterial({ color: HORIZON, fog: false })); rim.rotation.x = -Math.PI / 2; rim.position.set(-40, -6.3, -40); g.add(fx(rim)); m.position.set(X0 + W / 2, -6, Z0 + D / 2); g.add(fx(m));
  const crowns = scatter([tuft(23, 3), tuft(24, 3, 0.95)], new THREE.MeshBasicMaterial({ color: '#ffffff', map: spray(), alphaTest: 0.5, side: THREE.DoubleSide, fog: false }));
  for (let i = 0; i < 900; i++) {
    const x = -68 + r() * 52, z = -52 + r() * 58, s = 0.5 + r() * r() * 1.3;
    if (offRiver(x, z) < 3.8 + s || (x > -25 && z > -5)) continue;
    crowns.add(x, -6 + s * 0.35, z, s * 1.25, s * 0.7, s * 1.25, pick(r, ['#3a7a4c', '#4f8c48', '#6c9c48', '#86ac4c', '#44805a']), r() * TAU);
  }
  crowns.into(g, false, true);
  // 地平線: 霞んだ林の帯と、低くたなびく雲
  const puff = canvasTex(256, (c, n) => { const q = rng(9); for (let i = 0; i < 26; i++) { const x = n * (0.18 + q() * 0.64), y = n * (0.46 + q() * 0.16), rad = n * (0.07 + q() * 0.13); const k = c.createRadialGradient(x, y, 0, x, y, rad); k.addColorStop(0, 'rgba(255,255,255,.55)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } });
  const sheet = (color, far, side, y, w, h, opacity) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: puff, color, transparent: true, opacity, depthWrite: false, fog: false }));
    p.position.set(-31 - (far - side) * 0.707, y, -22 - (far + side) * 0.707); p.rotation.y = Math.PI / 4; g.add(fx(p));
  };
  for (let i = 0; i < 34; i++) sheet('#8a5274', 80 + r() * 24, (r() - 0.5) * 130, -4.6, 12 + r() * 16, 3 + r() * 3, 0.95);
  for (let i = 0; i < 26; i++) sheet(pick(r, ['#ffe2d0', '#ffc8b0', '#f4d0e4']), 100 + r() * 45, (r() - 0.5) * 170, -2 + r() * 7, 18 + r() * 30, 4 + r() * 6, 0.75);
  return { map: m.material, crowns };
}

// 水。手前の 2 面と水面だけを描き、横から中がのぞけるようにする
function water(g, anim) {
  const uni = { ...U, uCol: { value: lin('#1fc4b4') }, uDeep: { value: lin('#06485c') }, uSky: { value: lin('#eafff6') } };
  const vs = 'varying vec3 vW;void main(){vW=position;vec4 p=vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*p;}';
  const side = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `uniform float uWL;varying vec3 vW;void main(){vec3 p=position;p.y*=uWL;vW=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uWL,uT,uLow;uniform vec3 uCol,uDeep,uSky;varying vec3 vW;
void main(){float d=clamp((uWL-vW.y)/5.,0.,1.),u=vW.x+vW.z;
 vec3 c=mix(uCol,uDeep,smoothstep(0.,.9,d));float a=mix(.24,.56,d);
 float ray=pow(max(sin(u*1.3+sin(u*.47+uT*.4)*2.+vW.y*.35)*sin(u*.53-uT*.3+vW.y*.2),0.),2.)*(1.-d*.6);
 c+=vec3(.6,1.,.85)*ray*.9;a+=ray*.26;
 float w=uWL-vW.y-.1-.07*sin(u*2.1+uT*1.7)-.04*sin(u*5.3-uT*2.3);float line=1.-smoothstep(.03,.15,abs(w)),glow=exp(-max(w,0.)*2.2);
 float e=.35+.65*uLow;c=mix(c,uSky*(.9+.35*uLow),max(line,glow*.5)*e);a=max(a,max(line*.92,glow*.42)*e);
 gl_FragColor=vec4(c,a*smoothstep(0.,.4,uWL));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  });
  const top = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, vertexShader: `uniform float uWL;varying vec3 vW;void main(){vec3 p=position;p.y+=uWL;vW=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uWL,uT;uniform vec3 uCol,uDeep,uSky;varying vec3 vW;
void main(){vec2 q=vW.xz;
 float s=sin(q.x*.8+sin(q.y*.6+uT*.5)*1.8)+sin(q.y*.9+sin(q.x*.5-uT*.4)*1.8);
 float sheen=smoothstep(1.2,2.,s);
 float g=pow(max(sin(q.x*3.1+uT*1.3+sin(q.y*2.2))*sin(q.y*2.7-uT*1.1+sin(q.x*1.8)),0.),14.);
 vec3 c=mix(vec3(.02,.3,.3),uSky,sheen*.9)+g*.5;float a=.1+sheen*.13+g*.25;
 gl_FragColor=vec4(c,a*smoothstep(0.,.4,uWL));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Group();
  const quad = (x0, z0, x1, z1) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, z0, x1, 0, z1, x1, 1, z1, x0, 0, z0, x1, 1, z1, x0, 1, z0], 3)); const m = fx(new THREE.Mesh(geo, side)); m.frustumCulled = false; m.renderOrder = 3; o.add(m); };
  quad(22, 37, 50, 37); quad(50, 37, 50, 19); quad(-22, 22.5, 22, 22.5); quad(22, 22.5, 22, 37); quad(27, 19, 27, -2);
  for (const [x0, z0, x1, z1] of FLOOD) { const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0); geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const m = fx(new THREE.Mesh(geo, top)); m.frustumCulled = false; m.renderOrder = 4; o.add(m); }
  g.add(o); anim.push(() => { o.visible = U.uWL.value > 0.02; });

  // 差し込む光の筋
  const beam = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uT,uWL;varying vec2 vU;varying vec3 vW;void main(){float e=pow(max(sin(vU.x*3.14159),0.),2.)*smoothstep(0.,.6,vU.y)*(1.-smoothstep(.85,1.,vU.y));float f=.7+.3*sin(uT*.7+vW.x*1.7);gl_FragColor=vec4(vec3(1.,.74,.3)*e*f*.16*step(4.,uWL),1.);}',
  });
  const r = rng(31), beams = [];
  for (let i = 0; i < 26; i++) {
    const x = -16 + r() * 40, z = 2 + r() * 15, w = 0.35 + r() * 0.9, geo = new THREE.PlaneGeometry(w, 6.4), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const px = p.getX(k), py = p.getY(k); p.setXYZ(k, x + px * 0.71 - (py - 0) * 0.28, 2.6 + py * 0.9, z - px * 0.71 - py * 0.12); }
    beams.push(geo);
  }
  g.add(fx(new THREE.Mesh(mergeGeometries(beams), beam)));
}

// ---- 道の縁 ----
function edges(g, lv, r) {
  const roots = scatter([0, 1, 2].map((k) => twist([V3(-0.6, 0, 0), V3(-0.2, 0.05 * (k - 1), 0.07), V3(0.2, -0.04, -0.07), V3(0.6, 0.02 * k, 0)], 0.13, 8, 7, 0.15)), mat('rootedge', { color: '#ffffff', map: T('bark'), bumpMap: T('bark'), bumpScale: 2, roughness: 0.75 }));
  const drop = scatter([0, 1].map((k) => twist([V3(0, 0, 0), V3(0.12, -0.3, 0.04 * k), V3(-0.06, -0.7, -0.05), V3(0.08, -1, 0)], 0.055, 6, 5, 0.85)), mats.rootedge);
  const litter = scatter([sprig(51, 14, 0.42, 0.05)], mat('leafmass', { color: '#ffffff', roughness: 0.62, side: THREE.DoubleSide }));
  const clumps = scatter([lumps(61, 1, 0.5)], mat('mosslump', { color: '#ffffff', map: T('moss'), roughness: 0.95 }));
  for (const w of lv.walls) {
    if (!w.open || perched((w.a[0] + w.b[0]) / 2, w.a[1], (w.a[2] + w.b[2]) / 2)) continue;
    const { a, b } = w, mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, y = a[1], ry = a[0] === b[0] ? Math.PI / 2 : 0, m = w.cell.mat;
    const col = m === 'fair' ? pick(r, ['#8a7a5a', '#a08a60', '#6a5a3c']) : m === 'station' ? pick(r, ['#9a7048', '#b08458']) : m === 'tower' || m === 'sweets' ? pick(r, ['#7a7a3c', '#8a6a44', '#5a7030']) : pick(r, ['#8a5a34', '#a8744a', '#6a4426']);
    roots.add(mx, y - 0.13 + (r() - 0.5) * 0.03, mz, 0.95 + r() * 0.2, 0.8 + r() * 0.4, 1, col, ry + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.08);
    for (let k = 0; k < 2; k++) if (r() < 0.7) drop.add(mx + (r() - 0.5) * 0.8 * (ry ? 0 : 1), y - 0.18, mz + (r() - 0.5) * 0.8 * (ry ? 1 : 0), 1, Math.min(y + 0.2, 0.3 + r() * (m === 'parlor' ? 0.2 : 1.5)), 1, col, r() * TAU);
    if ((m === 'tower' || m === 'sweets') && r() < 0.6) clumps.add(mx, y - 0.22, mz, 0.3 + r() * 0.25, 0.18, 0.3 + r() * 0.25, pick(r, GREEN), r() * TAU);
  }
  for (const c of lv.cells.values()) {
    const y = c.h[0];
    if (c.mat === 'parlor') for (let i = 0; i < 2; i++) litter.add(c.x + r(), y + 0.012, c.z + r(), 0.28, 0.05, 0.28, pick(r, ['#c8893a', '#a8642c', '#d8a850', '#9a8a3a']), r() * TAU);
    if (c.mat === 'fair' && r() < 0.5) litter.add(c.x + r(), y + 0.012, c.z + r(), 0.26, 0.05, 0.26, pick(r, ['#7a6a30', '#8a5a2a', '#5a7a34']), r() * TAU);
  }
  // 丸太の道。横に並べた丸太が床の上にわずかに出る
  const logs = scatter([(() => { const q = new THREE.CylinderGeometry(1, 1, 1, 14, 1); q.rotateZ(Math.PI / 2); return q; })()], mats.rootedge);
  for (const c of lv.cells.values()) if (c.mat === 'station') {
    const left = !lv.cells.get((c.x - 1) + ',' + c.z), right = !lv.cells.get((c.x + 1) + ',' + c.z);
    for (let i = 0; i < 3; i++) logs.add(c.x + 0.5 + (r() - 0.5) * 0.12 * (left ? -1 : right ? 1 : 0), c.h[0] - 0.158, c.z + 0.17 + i * 0.333, 1.02 + r() * 0.1, 0.168, 0.168, pick(r, ['#c89a66', '#a87a4a', '#d8b27c', '#8a603a']), 0, r() * TAU);
  }
  roots.into(g); drop.into(g); litter.into(g, false, true); clumps.into(g); logs.into(g, false);
}

// ---- 台の形 ----
// 足場の外へだけ広げる。poly は上から見た角、bulge は辺ごとのふくらみ(0 はつながる辺)
const PERCH = [
  { kind: 'leaf', y: 5.6, poly: [[5, 9], [8, 9], [8, 13], [5, 13]], bulge: [0.85, 0.75, 0, 0] },
  { kind: 'fork', y: 5.6, poly: [[-19, 7], [-15, 7], [-15, 12], [-19, 12]], bulge: [0, 0.25, 0.9, 1] },
  { kind: 'kapok', y: 5.6, poly: [[-19, 4], [-16, 4], [-16, 7], [-19, 7]], bulge: [0.9, 0.8, 0, 1.2] },
  { kind: 'epi', y: 10.6, poly: [[-19, -1], [-16, -1], [-16, 4], [-19, 4]], bulge: [0, 0.8, 0.3, 0.9] },
  { kind: 'nest', y: 10.6, poly: [[-29, -12], [-24, -12], [-24, -8], [-29, -8]], bulge: [0.7, 0, 0.7, 0.9] },
];
const perched = (x, y, z) => PERCH.some((p) => Math.abs(y - p.y) < 0.6 && p.poly.some((q) => q[0] <= x + 0.1) && p.poly.some((q) => q[0] >= x - 0.1) && p.poly.some((q) => q[1] <= z + 0.1) && p.poly.some((q) => q[1] >= z - 0.1));
function outline({ poly, bulge, kind }) {
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, pts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, lobe = kind === 'leaf' ? 1 : kind === 'kapok' ? 0.25 + 0.75 * Math.abs(Math.cos(t * Math.PI * 3)) : kind === 'fork' ? 0.75 + 0.35 * Math.sin(t * 9 + i * 2) : 0.6 + 0.45 * Math.abs(Math.sin(t * L * 3.2 + i));
      const o = bulge[i] * Math.sin(t * Math.PI) ** 0.55 * lobe;
      pts.push([a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + nz * o]);
    }
    return pts;
  });
}
function perches(g, lv, r) {
  const wrap = (tex) => { const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
  const barkT = wrap(T('bark')), mossT = wrap(T('moss'));
  const forkT = canvasTex(512, (c, n) => {
    const q = rng(63);
    c.fillStyle = '#8a7260'; c.fillRect(0, 0, n, n);
    c.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const u = q() * n, v = q() * n, bend = (u / n - 0.45) * 90;
      c.strokeStyle = pick(q, ['#4a3428', '#5c4434', '#b09a80', '#3a281e']); c.lineWidth = 2 + q() * 6;
      c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + bend * 0.2 + (q() - 0.5) * 20, v + 45, u + bend, v + 60 + q() * 60); c.stroke();
    }
    for (let i = 0; i < 1100; i++) {
      const edge = q() < 0.5 ? q() * 0.25 : 1 - q() * 0.25, cluster = i < 900;
      const ang = q() * TAU, d = q() ** 0.8 * 0.2, u = (cluster ? edge : 0.52 + Math.cos(ang) * d * (0.6 + q() * 0.4)) * n, v = (cluster ? q() : 0.42 + Math.sin(ang * 1) * d * 0.45) * n;
      c.fillStyle = pick(q, ['#5a8a28', '#7aa838', '#3e6a20', '#a0c050']); c.beginPath(); c.arc(u, v, 2 + q() * 6, 0, TAU); c.fill();
    }
  });
  const starT = canvasTex(512, (c, n) => {
    const q = rng(67), m = n / 2;
    c.fillStyle = '#d8d4bc'; c.fillRect(0, 0, n, n);
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const a = q() * TAU, d = 30 + q() * 60, e = d + 80 + q() * 200;
      c.strokeStyle = pick(q, ['#a8a488', '#fffef0', '#8a8a6c', '#b8c0a0']); c.lineWidth = 3 + q() * 9;
      c.beginPath(); c.moveTo(m + Math.cos(a) * d, m + Math.sin(a) * d); c.lineTo(m + Math.cos(a + (q() - 0.5) * 0.25) * e, m + Math.sin(a + (q() - 0.5) * 0.25) * e); c.stroke();
    }
    c.lineWidth = 7;
    for (const [rr, col] of [[34, '#8a8a6c'], [58, '#b8b498']]) { c.strokeStyle = col; c.beginPath(); c.arc(m, m, rr, 0, TAU); c.stroke(); }
  });
  const look = {
    kapok: { top: plain('p-kap', { color: '#f4f4e4', map: starT, bumpMap: starT, bumpScale: 5, roughness: 0.85 }), side: plain('p-kaps', { color: '#8a9078', map: barkT, roughness: 0.9 }), rim: plain('p-kapr', { color: '#c8c8a8', map: barkT, roughness: 0.85 }), rad: 0.18 },
    leaf: { top: plain('p-leaf', { color: '#4cae44', map: veins(), bumpMap: veins(), bumpScale: 3, roughness: 0.5 }), side: plain('p-leafs', { color: '#8a2a4a', roughness: 0.6 }), rim: plain('p-leafr', { color: '#c0405c', roughness: 0.5 }), rad: 0.13 },
    fork: { top: plain('p-fork', { color: '#f0e0d0', map: forkT, bumpMap: forkT, bumpScale: 6, roughness: 0.85 }), side: plain('p-forks', { color: '#6a4228', map: barkT, roughness: 0.9 }), rim: plain('p-forkr', { color: '#8a5a38', map: barkT, roughness: 0.85 }), rad: 0.2 },
    epi: { top: plain('p-epi', { color: '#b8d860', map: mossT, bumpMap: mossT, bumpScale: 3, roughness: 0.9 }), side: plain('p-epis', { color: '#5a4a28', map: barkT, roughness: 0.9 }), rim: plain('p-epir', { color: '#6a8a2c', map: mossT, roughness: 0.95 }), rad: 0.16 },
    nest: { top: plain('p-nest', { color: '#e8c478', map: barkT, roughness: 0.8 }), side: plain('p-nests', { color: '#7a5428', map: barkT, roughness: 0.9 }), rim: plain('p-nestr', { color: '#b88a48', map: barkT, roughness: 0.8 }), rad: 0.17 },
  };
  const brom = scatter([sprig(95, 18, 0.5, 0.55)], plain('p-brom', { color: '#ffffff', roughness: 0.45, side: THREE.DoubleSide }));
  const bud = scatter([new THREE.ConeGeometry(1, 2.4, 6)], plain('p-bud', { color: '#ffffff', roughness: 0.4, emissive: lin('#501008') }));
  for (const p of PERCH) {
    const edges2 = outline(p), all = edges2.flatMap((e) => e.slice(0, -1)), l = look[p.kind];
    const shape = new THREE.Shape(all.map(([x, z]) => new THREE.Vector2(x, z)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false });
    const xs = p.poly.map((q) => q[0]), zs = p.poly.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const at = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getY(i);
      if (p.kind === 'leaf') uv.setXY(i, (x - cx) / 5 + 0.5, (z - cz) / 6 + 0.5); else if (p.kind === 'kapok') uv.setXY(i, (x - cx) / 5 + 0.5, (z - cz) / 5 + 0.5); else if (p.kind === 'fork') uv.setXY(i, (x - cx) / 6 + 0.5, (z - cz) / 9 + 0.5); else uv.setXY(i, x / 2.6, z / 2.6);
    }
    geo.rotateX(Math.PI / 2);
    const m = shade(new THREE.Mesh(geo, [l.top, l.side])); m.position.y = p.y + 0.008; g.add(m);
    edges2.forEach((e, i) => { if (p.bulge[i]) g.add(shade(new THREE.Mesh(twist(e.map(([x, z]) => V3(x, p.y + 0.02, z)), l.rad, 24, 6, 0), l.rim))); });
    if (p.kind === 'epi' || p.kind === 'nest') edges2.forEach((e, i) => { if (p.bulge[i]) for (let k = 2; k < 16; k += p.kind === 'epi' ? 3 : 7) { const [x, z] = e[k], s = 0.3 + r() * 0.28; brom.add(x, p.y + 0.16, z, s, s * 0.8, s, pick(r, ['#4a9a44', '#7ab838', '#8a58c8']), r() * TAU); bud.add(x, p.y + 0.34, z, 0.07, 0.14, 0.07, pick(r, ['#b060ff', '#d8a0ff', '#8a40e8'])); } });
    if (p.kind === 'kapok') edges2.forEach((e, i) => { if (p.bulge[i]) for (let k = 3; k < 15; k += 2) { const [x, z] = e[k]; for (let j = 0; j < 3; j++) bud.add(x + (r() - 0.5) * 0.35, p.y + 0.14, z + (r() - 0.5) * 0.35, 0.09 + r() * 0.06, 0.05, 0.09 + r() * 0.06, '#ffffff'); } });
    if (p.kind === 'fork') for (const [ex, ey, ez] of [[-22.5, 7.4, 13.5], [-22.8, 6.6, 6], [-17, 6.2, 14.2], [-13.6, 4.4, 13]]) g.add(shade(new THREE.Mesh(twist([V3(-20.5, 1.5, 9), V3(-18.6, 4.5, 9.6), V3((ex - 17) / 2, 5, (ez + 9) / 2), V3(ex, ey, ez)], 0.5, 24, 8, 0.75), l.rim)));
  }
  // 壁のある縁には、低い目印を置く
  for (const w of lv.walls) {
    const x = (w.a[0] + w.b[0]) / 2, y = w.a[1], z = (w.a[2] + w.b[2]) / 2;
    if (!w.open || w.b[1] !== y || !perched(x, y, z)) continue;
    brom.add(x, y + 0.07, z, 0.22, 0.14, 0.22, y > 9 ? pick(r, ['#8ac840', '#a070e0']) : pick(r, ['#6aa838', '#a8c858']), r() * TAU);
  }
  brom.into(g); bud.into(g);
}

// 場所ごとの主役の色: 葉の橋は桃色の花、イルカは黄色い花の木、綿毛は白いサギ
function colors(g, anim, r) {
  const gold = scatter([tuft(23, 3)], new THREE.MeshBasicMaterial({ color: '#ffffff', map: spray(), alphaTest: 0.5, side: THREE.DoubleSide }));
  for (const [x, y, z, rad] of [[-12, 6.6, 3.4, 2], [-8.6, 5.9, 5.4, 1.3], [-12.5, 5.2, 13.6, 1.7]]) {
    for (let i = 0; i < 22; i++) { const s = 0.4 + r() * 0.5; gold.add(x + (r() - 0.5) * rad * 1.6, y + (r() - 0.5) * rad * 0.7, z + (r() - 0.5) * rad, s, s * 0.7, s, pick(r, ['#ffe018', '#ffc800', '#fff058', '#f0a800']), r() * TAU); }
    g.add(shade(new THREE.Mesh(twist([V3(x, 0, z), V3(x + 0.3, y * 0.5, z), V3(x, y, z)], 0.22, 12, 7, 0.3), mats.bark)));
  }
  gold.into(g, false, true);
  const violet = scatter([tuft(31, 3)], new THREE.MeshBasicMaterial({ color: '#ffffff', map: spray(), alphaTest: 0.5, side: THREE.DoubleSide }));
  for (const [x, y, z, rad] of [[-24.5, 8.6, 1, 2.4], [-23.5, 7.4, 8.5, 2.2], [-13.5, 9, -1.5, 1.9], [-14, 6.6, 3, 1.3]]) {
    for (let i = 0; i < 26; i++) { const sc = 0.45 + r() * 0.55; violet.add(x + (r() - 0.5) * rad * 1.6, y + (r() - 0.5) * rad * 0.7, z + (r() - 0.5) * rad, sc, sc * 0.7, sc, pick(r, ['#a860f8', '#8a48e0', '#c898ff', '#7038c8']), r() * TAU); }
    g.add(shade(new THREE.Mesh(twist([V3(x, 0, z), V3(x - 0.3, y * 0.5, z), V3(x, y, z)], 0.2, 12, 7, 0.3), mats.bark)));
  }
  violet.into(g, false, true);
  const pink = scatter([(() => { const q = plate([[0, 0], [0.3, 0.17], [0.75, 0.12], [1, 0], [0.75, -0.12], [0.3, -0.17]]); q.rotateX(-Math.PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getX(i) ** 2 * 0.55); q.computeVertexNormals(); return q; })()], new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
  const blooms = new THREE.Group(); g.add(blooms);
  for (const [x, z, s] of [[0.8, 13, 1.2], [-2.6, 12.8, 0.95], [-6.4, 7.2, 1.15], [3.6, 7.6, 0.9], [-0.6, 7.4, 1.35], [6.6, 7, 1.1]]) for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) pink.add(x, 0.08 + k * 0.16, z, s * (0.9 - k * 0.3), s * (0.7 + k), s * (0.9 - k * 0.3), k ? '#ff9ac8' : '#ff3a90', i / 9 * TAU + k * 0.35);
  pink.into(blooms);
  anim.push(() => { blooms.position.y = HIGH; blooms.visible = U.uWL.value > 5; });
  const bird = plate([[0.55, 0], [0.05, 0.08], [-0.12, 0.75], [-0.3, 0.6], [-0.2, 0.07], [-0.6, 0], [-0.2, -0.07], [-0.3, -0.6], [-0.12, -0.75], [0.05, -0.08]]); bird.rotateX(-Math.PI / 2);
  const flock = fx(new THREE.InstancedMesh(bird, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 16)), o = new THREE.Object3D();
  flock.frustumCulled = false; g.add(flock);
  anim.push((t) => {
    for (let i = 0; i < 16; i++) {
      const a = t * 0.35 + i * 0.13 + 2.2, q = 3.4 + (i % 4) * 0.5;
      o.position.set(-20 + Math.cos(a) * q, 8.4 + (i % 5) * 0.55 + Math.sin(t + i) * 0.2, 3.5 + Math.sin(a) * q); o.rotation.set(0, -a - Math.PI / 2, 0); o.scale.set(0.95, 1, 0.95 * (0.45 + 0.55 * Math.abs(Math.cos(t * 5 + i * 1.7)))); o.updateMatrix(); flock.setMatrixAt(i, o.matrix);
    }
    flock.instanceMatrix.needsUpdate = true;
  });
}

// 半分水中の絵でだけ出す、水の上の霧と木もれ日、水の中の魚の影
function halfAir(g, anim) {
  const soft = (draw) => canvasTex(256, (c, n) => draw(c, n, rng(17)));
  const puff = soft((c, n) => { const k = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); k.addColorStop(0, 'rgba(255,255,255,.8)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, n, n); });
  const beam = soft((c, n) => { for (let y = 0; y < n; y += 4) { const a = Math.sin(y / n * Math.PI); const k = c.createLinearGradient(0, 0, n, 0); k.addColorStop(0.1, 'rgba(255,255,255,0)'); k.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(2)})`); k.addColorStop(0.9, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, y, n, 4); } });
  const r = rng(29), group = new THREE.Group(), mats2 = []; g.add(group);
  const sheet = (map, color, x, y, z, w, h, op, tilt, add) => {
    const m = new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: op, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const p = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)); p.position.set(x, y, z); p.rotation.set(0, 0.23, tilt); p.renderOrder = 5; group.add(p); mats2.push([m, op]);
  };
  // 奥の明るい霧の空。林の後ろに立てる
  const glow = soft((c, n) => { const k = c.createLinearGradient(0, 0, 0, n); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(0.45, 'rgba(255,255,255,1)'); c.fillStyle = k; c.fillRect(0, 0, n, n); });
  sheet(glow, '#e2fbe8', 8, 10, -13, 90, 20, 0.96, 0);
  for (let i = 0; i < 16; i++) sheet(puff, '#eefce8', -4 + r() * 30, 6.6 + r() * 2.6, -6 + r() * 12, 7 + r() * 7, 2.4 + r() * 2, 0.55);
  for (let i = 0; i < 9; i++) sheet(beam, '#fff2b0', -1 + i * 2.6 + r(), 10, 3 + r() * 10, 0.9 + r() * 1.4, 10, 0.5, -0.35, true);
  const fishShape = plate([[0.5, 0], [0.2, 0.17], [-0.2, 0.09], [-0.5, 0.2], [-0.4, 0], [-0.5, -0.2], [-0.2, -0.09], [0.2, -0.17]]);
  const shadow = fx(new THREE.InstancedMesh(fishShape, new THREE.MeshBasicMaterial({ color: '#033844', transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }), 34)), o = new THREE.Object3D();
  shadow.frustumCulled = false; shadow.renderOrder = 6; g.add(shadow);
  anim.push((t) => {
    const q = U.uLow.value; group.visible = q > 0.03; shadow.visible = U.uWL.value > 5;
    for (const [m, op] of mats2) m.opacity = op * q;
    for (let i = 0; i < 34; i++) {
      const school = i % 3, x = 24 - ((t * (0.9 + school * 0.35) + school * 9 + (i % 12) * 0.75) % 28);
      o.position.set(x, 0.7 + school * 1.25 + Math.sin(i * 2.3) * 0.45, 19.3 + school * 0.9); o.rotation.set(0, Math.PI, Math.sin(t * 6 + i) * 0.1); o.scale.setScalar(0.55 + (i % 4) * 0.12 + school * 0.12); o.updateMatrix(); shadow.setMatrixAt(i, o.matrix);
    }
    shadow.instanceMatrix.needsUpdate = true;
  });
}

// ---- 生き物 ----
const skin = () => plain('skin', { vertexColors: true, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, side: THREE.DoubleSide });
const tint = (geo, c) => { const n = geo.attributes.position.count, a = new Float32Array(n * 3), q = lin(c); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
// アマゾンカワイルカ。長いくちばし、丸いおでこ、背びれは低い。長さ 1、前が +x
function botoGeo() {
  const pink = (t, up) => lin('#f2a6a0').lerp(lin('#a87c8c'), clamp(up) * 0.55 * smooth(0.1, 0.5, t) * (1 - smooth(0.6, 0.78, t))).lerp(lin('#ffd4c8'), clamp(-up) * 0.7);
  const body = hull([[0, 0.012], [0.1, 0.035], [0.3, 0.095], [0.5, 0.135], [0.68, 0.125], [0.76, 0.11], [0.8, 0.088], [0.84, 0.04], [0.9, 0.022], [1, 0.012]], pink, 20, 44, 0.92);
  const parts = [body];
  const fin = (pts, m) => { const q = tint(plate(pts), '#d8909a'); q.deleteAttribute('uv'); q.applyMatrix4(m); parts.push(q); };
  const M = (x, y, z, rx, ry = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(1, 1, 1));
  for (const s of [-1, 1]) fin([[0.06, 0], [-0.04, 0.02], [-0.13, 0.17], [-0.06, 0.15], [0.04, 0.06]], M(0.12, -0.07, s * 0.1, s * 1.95));
  for (const s of [-1, 1]) fin([[0, 0], [-0.04, 0], [-0.13, 0.14], [-0.08, 0.13], [0.02, 0.03]], M(-0.46, 0, 0, s * Math.PI / 2));
  fin([[0.08, 0], [-0.16, 0], [-0.13, 0.045], [-0.03, 0.04]], M(-0.02, 0.128, 0, 0));
  for (const s of [-1, 1]) for (const [x, y, z, rad, c] of [[0.3, 0.012, 0.096, 0.013, '#1a1012'], [0.305, 0.02, 0.107, 0.004, '#ffffff']]) { const e = tint(new THREE.SphereGeometry(rad, 8, 6), c); e.deleteAttribute('uv'); e.translate(x, y, s * z); parts.push(e); }
  for (const s of [-1, 1]) { const mouth = tint(twist([V3(0.49, -0.004, s * 0.012), V3(0.38, -0.014, s * 0.025), V3(0.31, -0.02, s * 0.085), V3(0.27, -0.008, s * 0.104)], 0.0035, 10, 4, 0), '#7a4450'); mouth.deleteAttribute('uv'); parts.push(mouth); }
  return mergeGeometries(parts.map((q) => (q.index ? q.toNonIndexed() : q)).map((q) => { q.deleteAttribute('uv'); return q; }));
}
// 水の中を泳ぐ魚の群れ
function fish(g, anim) {
  const body = hull([[0, 0.02], [0.12, 0.05], [0.45, 0.2], [0.75, 0.16], [1, 0.02]], (t, up) => (t < 0.28 ? '#ff5a30' : up > 0.3 ? '#4a7a70' : '#e8e8d8'), 6, 7, 0.4).toNonIndexed();
  const tail = tint(plate([[-0.45, 0], [-0.72, 0.2], [-0.62, 0], [-0.72, -0.2]]), '#ff6a34').toNonIndexed(); tail.deleteAttribute('uv');
  const geo = mergeGeometries([body, tail]), r = rng(17);
  const groups = [[14, 3.2, 17.4, 3.5, 40], [2, 2.6, 13, 3, 30], [-8, 3.4, 13, 4, 36], [20, 3.6, 9, 3, 24], [10, 2.2, 8, 3.5, 30], [34, 2.5, 26, 4, 26], [26, 2.8, 24, 2.5, 20]];
  const n = groups.reduce((a, q) => a + q[4], 0), im = new THREE.InstancedMesh(geo, skin(), n), o = new THREE.Object3D(), list = [];
  for (const [x, y, z, rad, k] of groups) for (let i = 0; i < k; i++) list.push({ x, y: y + (r() - 0.5) * 1.6, z, rad: rad * (0.45 + r() * 0.6), a: r() * 1.3 + x, s: 0.45 + r() * 0.3, w: 0.3 + r() * 0.07 });
  im.userData.fx = true; im.frustumCulled = false; g.add(im);
  anim.push((t) => {
    im.visible = U.uWL.value > 4;
    if (!im.visible) return;
    list.forEach((f, i) => {
      const a = f.a + t * f.w;
      o.position.set(f.x + Math.cos(a) * f.rad, f.y + Math.sin(t * 1.3 + i) * 0.15, f.z + Math.sin(a) * f.rad * 0.6);
      o.rotation.set(0, Math.atan2(-Math.cos(a) * 0.6, -Math.sin(a)) + Math.sin(t * 9 + i) * 0.12, 0); o.scale.setScalar(f.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  });
}
// 跳ねるイルカと、下を泳ぐイルカ
function botos(g, anim) {
  const geo = botoGeo();
  for (const [x, z, dx, dz, period, at, len] of [[8, 4.5, -4.5, 1, 7, 0, 2.6], [-9, 3.5, 4, 1.5, 9, 3, 2.2], [17, 7, -3, 2, 11, 6, 2.4], [-12, 15, 4, -1, 8, 2, 2.4]]) {
    const m = shade(new THREE.Mesh(geo, skin())); m.scale.setScalar(len); g.add(m);
    anim.push((t) => {
      const k = ((t + at) % period) / 2.2;
      if (U.uWL.value < 5) { m.visible = false; return; }
      m.visible = true;
      if (k < 1) { m.position.set(x + dx * k, HIGH - 0.9 + Math.sin(k * Math.PI) * 2.3, z + dz * k); m.rotation.set(0, Math.atan2(-dz, dx), Math.cos(k * Math.PI) * 0.9, 'YZX'); }
      else { const a = t * 0.35 + at; m.position.set(x + Math.cos(a) * 3, 3.4 + Math.sin(a * 2) * 0.4, z + Math.sin(a) * 1.6); m.rotation.set(0, Math.atan2(-Math.cos(a) * 1.6, -Math.sin(a) * 3), 0, 'YZX'); }
    });
  }
}
// コンゴウインコ。橋を渡る玉と並んで飛ぶ
function macaws(g, anim) {
  const body = mergeGeometries([
    hull([[0, 0.006], [0.3, 0.035], [0.55, 0.09], [0.75, 0.1], [0.86, 0.085], [0.95, 0.07], [1, 0.01]], (t, up) => (t < 0.3 ? '#2a58c8' : t > 0.82 && t < 0.93 && up < 0.5 ? '#f4ece0' : '#e02a1c'), 10, 18).toNonIndexed(),
    (() => { const q = tint(new THREE.ConeGeometry(0.045, 0.11, 8), '#f0e0b8').toNonIndexed(); q.rotateZ(-Math.PI * 0.72); q.translate(0.52, -0.03, 0); q.deleteAttribute('uv'); return q; })(),
    ...[-1, 1].map((s) => { const q = tint(new THREE.SphereGeometry(0.018, 6, 5), '#141010').toNonIndexed(); q.translate(0.4, 0.03, s * 0.075); q.deleteAttribute('uv'); return q; }),
  ]);
  const wing = (() => {
    const band = (pts, c) => { const q = tint(plate(pts), c).toNonIndexed(); q.deleteAttribute('uv'); q.rotateX(Math.PI / 2); return q; };
    return mergeGeometries([band([[0.2, 0], [0.14, 0.24], [-0.04, 0.24], [-0.16, 0]], '#e02a1c'), band([[0.14, 0.24], [0.08, 0.46], [-0.12, 0.44], [-0.04, 0.24]], '#ffc81e'), band([[0.08, 0.46], [-0.1, 0.82], [-0.22, 0.72], [-0.12, 0.44]], '#2058d0')]);
  })();
  const n = 11, B = new THREE.InstancedMesh(body, skin(), n), Wg = new THREE.InstancedMesh(wing, skin(), n * 2), o = new THREE.Object3D(), r = rng(9);
  const list = Array.from({ length: n }, (_, i) => ({ d: -2 - (i % 4) * 1.0 - r(), back: Math.floor(i / 4) * 2.2 + (i % 4) * 0.5, y: 1 + r() * 1.6, p: r() * TAU }));
  for (const m of [B, Wg]) { m.frustumCulled = false; m.castShadow = false; g.add(m); }
  let go = 0, last = 0;
  anim.push((t, w) => {
    const dt = clamp(t - last, 0, 0.1); last = t;
    const b = w.ball, on = b.y > 9.5 && b.z < 2;
    go = on ? go + (1 - go) * Math.min(1, dt * 1.2) : go * Math.max(0, 1 - dt);
    list.forEach((q, i) => {
      // 待つあいだは奥の空で輪を描き、橋では玉の脇を同じ向きに飛ぶ
      const a = t * 0.4 + i * 0.5, idle = V3(-28 + Math.cos(a) * 7, 13 + (i % 3) * 0.6, -18 + Math.sin(a) * 5);
      const near = V3(b.x + q.d * 0.75 + q.back * 0.55, b.y + q.y, b.z - q.d * 0.5 + q.back * 0.75);
      const p = idle.lerp(near, go);
      const head = go > 0.5 ? Math.atan2(0.75, -0.55) : -a - Math.PI / 2;
      o.position.copy(p); o.position.y += Math.sin(t * 7 + q.p) * 0.08; o.rotation.set(0, head, 0, 'YXZ'); o.scale.setScalar(1.6); o.updateMatrix(); B.setMatrixAt(i, o.matrix);
      const flap = Math.sin(t * 7 + q.p) * 0.75;
      for (const s of [0, 1]) { o.rotation.set((s ? 1 : -1) * flap, head, 0, 'YXZ'); o.scale.set(1.6, 1.6, s ? -1.6 : 1.6); o.updateMatrix(); Wg.setMatrixAt(i * 2 + s, o.matrix); }
    });
    B.instanceMatrix.needsUpdate = Wg.instanceMatrix.needsUpdate = true;
  });
}
// ナマケモノ。枝にぶら下がり、玉が近づくとゆっくり顔を向ける
const SLOTH = V3(-19.9, 11.35, -2.9);
function sloth(g, anim) {
  const fur = plain('fur', { vertexColors: true, roughness: 0.95, sheen: 0.8, sheenColor: lin('#d8c8a0') });
  const blob = (c, x, y, z, sx, sy, sz, d = 3, amp = 0.1) => { const q = tint(lumps(7 + Math.round(x * 30 + y * 17), d, amp), c); q.scale(sx, sy, sz); q.translate(x, y, z); return q; };
  const arm = (pts, rad) => { const q = tint(twist(pts, rad, 14, 8, 0.45), '#8a7458'); q.deleteAttribute('uv'); return q.toNonIndexed(); };
  const merge = (l) => mergeGeometries(l.map((q) => (q.index ? q.toNonIndexed() : q)));
  const root = new THREE.Group(); root.position.copy(SLOTH); g.add(root);
  const body = shade(new THREE.Mesh(merge([blob('#8a7458', 0, 0, 0, 0.5, 0.62, 0.46), blob('#9a8464', 0, -0.42, 0, 0.44, 0.36, 0.4),
    arm([V3(-0.3, 0.25, 0.1), V3(-0.62, 0.7, 0.15), V3(-0.5, 1.15, 0.05), V3(-0.28, 1.2, -0.1)], 0.17), arm([V3(0.3, 0.25, 0.1), V3(0.66, 0.62, 0.2), V3(0.62, 1.12, 0.08), V3(0.42, 1.22, -0.08)], 0.17),
    arm([V3(-0.25, -0.5, 0.1), V3(-0.72, -0.35, 0.25), V3(-0.8, 0.4, 0.1), V3(-0.7, 1.1, -0.1)], 0.19)]), fur)); root.add(body);
  const limb = shade(new THREE.Mesh(twist([V3(-1.9, 1.05, -0.5), V3(-0.5, 1.24, -0.12), V3(0.6, 1.2, -0.05), V3(1.7, 1.42, -0.4)], 0.14, 16, 8, 0.35), mats.bark || fur)); root.add(limb);
  const claws = []; for (const x of [-0.66, -0.3, 0.4]) for (let i = 0; i < 3; i++) { const q = new THREE.TorusGeometry(0.11, 0.018, 5, 10, Math.PI * 1.2); q.rotateY(Math.PI / 2); q.translate(x + i * 0.06, 1.25, -0.06); claws.push(q); }
  root.add(new THREE.Mesh(mergeGeometries(claws), plain('claw', { color: '#e8d8a8', roughness: 0.4 })));
  const head = new THREE.Group(); head.position.set(0.05, 0.56, 0.42); head.scale.setScalar(1.4); root.add(head);
  head.add(shade(new THREE.Mesh(merge([blob('#8a7458', 0, 0, 0, 0.36, 0.33, 0.32), blob('#ead8b4', 0, -0.015, 0.2, 0.27, 0.235, 0.15, 3, 0.02),
    // 目を通る暗い帯
    blob('#4a3624', -0.15, -0.012, 0.318, 0.13, 0.052, 0.05, 2, 0.04), blob('#4a3624', 0.15, -0.012, 0.318, 0.13, 0.052, 0.05, 2, 0.04),
    blob('#3a2a20', 0, -0.075, 0.37, 0.065, 0.042, 0.035, 2, 0.02)]), fur)));
  const eyes = [], glint = plain('slotheye', { color: '#0c0806', roughness: 0.05, clearcoat: 1 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), glint); e.position.set(s * 0.11, 0, 0.36); head.add(e); eyes.push(e); const d = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })); d.position.set(s * 0.11 + 0.012, 0.014, 0.392); head.add(d); eyes.push(d); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.008, 5, 16, Math.PI * 0.7), plain('slothmouth', { color: '#3a2820' })); mouth.rotation.z = Math.PI * 1.15; mouth.position.set(0, -0.085, 0.358); head.add(mouth);
  root.scale.setScalar(1.15);
  let yaw = 0.2, last = 0;
  anim.push((t, w) => {
    const dt = clamp(t - last, 0, 0.1); last = t;
    const b = w.ball, near = Math.hypot(b.x - SLOTH.x, b.z - SLOTH.z) < 7 && b.y > 9;
    yaw += ((near ? clamp(Math.atan2(b.x - SLOTH.x, b.z - SLOTH.z + 2), -0.2, 1.1) : 0.15 + Math.sin(t * 0.25) * 0.3) - yaw) * Math.min(1, dt * 0.8);
    head.rotation.set(near ? 0.12 : 0, yaw, Math.sin(t * 0.5) * 0.08);
    const blink = t % 5.3 > 5.05 ? 0.15 : 1; for (const e of eyes) e.scale.y = blink;
    root.rotation.z = Math.sin(t * 0.7) * 0.03;
  });
}
// カイマンの目、葉を運ぶアリ、水に落ちる実、大きな花
function eggs(g, anim, r) {
  const hide = plain('caiman', { color: '#3a4a2a', roughness: 0.55, clearcoat: 0.4 }), gold = new THREE.MeshBasicMaterial({ color: lin('#ffc830').multiplyScalar(1.6) }), black = new THREE.MeshBasicMaterial({ color: '#101008' });
  const cai = new THREE.Group(); cai.position.set(29.6, 0, 26.5); cai.rotation.y = 0.9; g.add(cai);
  const lump = (x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(lumps(71, 2, 0.15), hide); m.position.set(x, y, z); m.scale.set(sx, sy, sz); cai.add(m); };
  lump(0.55, -0.08, 0, 0.8, 0.14, 0.24); lump(0, -0.02, 0, 0.36, 0.2, 0.34); lump(1.28, 0, 0, 0.14, 0.1, 0.16); lump(-0.9, -0.14, 0, 0.8, 0.2, 0.42);
  for (let i = 0; i < 8; i++) lump(-0.45 - i * 0.22, 0.06 - i * 0.008, 0, 0.09, 0.09, 0.06);
  const lids = [];
  for (const s of [-1, 1]) { lump(0.02, 0.13, s * 0.18, 0.15, 0.13, 0.13); const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), gold); e.position.set(0.08, 0.17, s * 0.22); cai.add(e); const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.022), black); p.position.set(0.165, 0.18, s * 0.245); cai.add(p); lids.push(e, p); }
  anim.push((t) => { cai.position.y = U.uWL.value > 5 ? HIGH - 0.02 + Math.sin(t * 0.8) * 0.02 : -2; const k = t % 4.1 > 3.9 ? 0.1 : 1; for (const e of lids) e.scale.y = k; });

  // ハキリアリの行列
  const leaf = new THREE.InstancedMesh(plate([[-0.09, 0], [0, 0.11], [0.1, 0.02], [0.02, -0.02]]), plain('antleaf', { color: '#7ac838', side: THREE.DoubleSide, roughness: 0.6 }), 26);
  const ant = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), plain('ant', { color: '#8a2a14', roughness: 0.3 }), 26), o = new THREE.Object3D();
  for (const m of [leaf, ant]) { m.userData.fx = true; m.frustumCulled = false; g.add(m); }
  const way = new THREE.CatmullRomCurve3([V3(44.5, 0.02, 30.2), V3(42, 0.02, 30.5), V3(40.2, 0.02, 30.3), V3(39.2, 0.55, 31), V3(38, 0.02, 30.4), V3(36, 0.02, 30.25), V3(33, 0.02, 30.3)]);
  anim.push((t) => {
    for (let i = 0; i < 26; i++) {
      const k = (t * 0.022 + i / 26) % 1, p = way.getPointAt(k), d = way.getTangentAt(k);
      o.position.set(p.x, p.y + 0.05, p.z + Math.sin(i * 7) * 0.08); o.rotation.set(0, Math.atan2(-d.z, d.x), 0); o.scale.set(0.09, 0.04, 0.045); o.updateMatrix(); ant.setMatrixAt(i, o.matrix);
      o.position.y += 0.04; o.scale.setScalar(1); o.rotation.z = Math.sin(t * 8 + i) * 0.2; o.updateMatrix(); leaf.setMatrixAt(i, o.matrix);
    }
    leaf.instanceMatrix.needsUpdate = ant.instanceMatrix.needsUpdate = true;
  });

  // 落ちる実と波の輪
  const fruit = plain('fruit', { color: '#ff7a1e', roughness: 0.3, clearcoat: 0.6, emissive: lin('#5a2000') });
  const ringMat = new THREE.MeshBasicMaterial({ color: '#f4ffe8', transparent: true, opacity: 0.6, depthWrite: false });
  [[1.5, 13.4, 0], [-6.5, 12.2, 1.4], [10.5, 17.8, 2.6], [25, 15, 3.7], [-2.5, 7, 0.7]].forEach(([x, z, at]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), fruit), ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 4, 40), ringMat.clone())); ring.rotation.x = Math.PI / 2; g.add(f, ring);
    anim.push((t) => {
      const k = (t + at) % 4.5, on = U.uWL.value > 5;
      f.visible = on && k < 1.1; ring.visible = on && k >= 1.1 && k < 3;
      f.position.set(x, HIGH + 3.6 - k * k * 3, z);
      ring.position.set(x, HIGH + 0.02, z); ring.scale.set(0.15 + (k - 1.1) * 0.7, 0.15 + (k - 1.1) * 0.7, 1); ring.material.opacity = 0.7 * clamp((3 - k) / 1.9);
    });
  });
  // 岸に残った実の種
  const seeds = scatter([lumps(81, 1, 0.2)], mat('seed', { color: '#ffffff', roughness: 0.25, clearcoat: 1 }));
  for (let i = 0; i < 40; i++) seeds.add(33 + r() * 16, 0.1, pick(r, [29.3 - r() * 1.5, 34.7 + r() * 1.5]), 0.13, 0.11, 0.13, pick(r, ['#ff7a1e', '#e03a24', '#ffc028']), r() * TAU);
  seeds.into(g);

  // オオオニバスの花と、浮かぶ小さな葉
  const petal = plain('petal', { color: '#ffffff', roughness: 0.45, side: THREE.DoubleSide, emissive: lin('#301820') });
  const pg = (() => { const q = plate([[0, 0], [0.3, 0.16], [0.7, 0.13], [1, 0], [0.7, -0.13], [0.3, -0.16]]); q.rotateX(-Math.PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getX(i) ** 2 * 0.4); q.computeVertexNormals(); return q; })();
  const petals = scatter([pg], petal), pads = scatter([(() => { const q = new THREE.CylinderGeometry(1, 1, 0.04, 24, 1, false, 0.3, TAU - 0.5); return q; })()], plain('smallpad', { color: '#ffffff', map: veins(), roughness: 0.55 }));
  const floats = new THREE.Group(); g.add(floats);
  for (const [x, z, s] of [[2.2, 14, 1], [-3, 6.4, 1.3], [-8.5, 12.6, 0.9], [4.6, 6.8, 0.8]]) {
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 9 - ring; i++) petals.add(x, 0.02 + ring * 0.1, z, s * (0.75 - ring * 0.16), s * (0.6 + ring * 0.6), s * (0.75 - ring * 0.16), ['#fff8ee', '#ffc8d0', '#f07a9a'][ring], i / (9 - ring) * TAU + ring * 0.4);
  }
  for (let i = 0; i < 44; i++) {
    const x = -13 + r() * 30, z = r() < 0.5 ? 3 + r() * 4 : 11.5 + r() * 6.5, s = 0.3 + r() * 0.55;
    if ((x > 4 && z > 10) || (z > 7.5 && z < 12.5 && x < 6)) continue;
    pads.add(x, -0.02 + r() * 0.02, z, s, 1, s, pick(r, ['#4a9a3a', '#6ab044', '#3a8a40', '#8ab84a']), r() * TAU);
  }
  petals.into(floats); pads.into(floats);
  anim.push(() => { floats.position.y = HIGH; floats.visible = U.uWL.value > 5; });
}
// 雨。水が上がるあいだだけ玉のまわりに降る
function rain(g, anim, level) {
  const n = 300, im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.7, 0.018), new THREE.MeshBasicMaterial({ color: '#dceef0', transparent: true, opacity: 0.3, depthWrite: false }), n);
  const r = rng(6), list = Array.from({ length: n }, () => [r() * 22 - 11, r() * 14, r() * 22 - 11, 11 + r() * 5]), o = new THREE.Object3D();
  fx(im); im.frustumCulled = false; g.add(im);
  anim.push((t, w) => {
    im.visible = level.rain > 0.03;
    if (!im.visible) return;
    list.forEach(([x, y, z, v], i) => { const yy = ((y - t * v) % 14 + 14) % 14; o.position.set(w.ball.x + x, yy - 2 + w.ball.y * 0.5, w.ball.z + z); o.rotation.z = 0.12; o.scale.setScalar(i < n * level.rain ? 1 : 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  });
}
// 樹冠の下にたなびく霧
function mist(g, anim) {
  const tex = canvasTex(256, (c, s) => {
    const r = rng(12);
    for (let i = 0; i < 46; i++) { const x = s * (0.2 + r() * 0.6), y = s * (0.35 + r() * 0.3), q = s * (0.08 + r() * 0.14), k = c.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, 'rgba(255,255,255,.3)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, s, s); }
  });
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.55, color: '#ffe0dc', fog: false }), r = rng(13), list = [];
  for (let i = 0; i < 90; i++) {
    const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m)), x = -64 + r() * 48, z = -52 + r() * 52, s = 2.5 + r() * r() * 9;
    q.rotation.x = -Math.PI / 2; q.position.set(x, -3.6 + r() * 2.4, z); q.scale.set(s, s * 0.8, 1); g.add(q); list.push([q, x, r() * TAU]);
  }
  anim.push((t) => { for (const [q, x, p] of list) q.position.x = x + Math.sin(t * 0.08 + p) * 2; });
}

// ---- 仕掛け ----
function raft(m, kit) {
  const o = new THREE.Group(), r = rng(5), wood = mats.rootedge;
  for (let i = -3; i <= 3; i++) { const log = shade(new THREE.Mesh(tint(new THREE.CylinderGeometry(0.135, 0.135, m.hd * 2 + r() * 0.2, 12), '#ffffff'), plain('raftlog', { color: i % 2 ? '#b8865a' : '#a0744a', map: T('bark'), roughness: 0.7 }))); log.rotation.x = Math.PI / 2; log.position.set(i * 0.272, -0.14, 0); o.add(log); }
  const rope = plain('rope', { color: '#d8b870', roughness: 0.9 });
  for (const s of [-1, 1]) { const q = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, m.hw * 2 + 0.1, 8), rope)); q.rotation.z = Math.PI / 2; q.position.set(0, 0.02 - 0.03, s * (m.hd - 0.08)); o.add(q); const e = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, m.hw * 2, 8), rope)); e.rotation.z = Math.PI / 2; e.position.set(0, 0.24, s * m.hd); o.add(e); for (const x of [-0.9, 0, 0.9]) { const p = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.4, 7), wood)); p.position.set(x, 0.06, s * m.hd); o.add(p); } }
  const bars = [['e', m.hw], ['w', -m.hw]].map(([k, x]) => { const q = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, m.hd * 2, 7), rope)); q.rotation.x = Math.PI / 2; q.position.set(x, 0.3, 0); o.add(q); return [k, q]; });
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const [k, q] of bars) q.position.y = (m.open || '').includes(k) ? -0.14 : 0.3; });
  return o;
}
// 背中に玉を乗せて運ぶイルカ
function carrier(m, kit) {
  const o = new THREE.Group(), body = shade(new THREE.Mesh(botoGeo(), skin()));
  body.scale.set(4.6, 3.1, 3.6); body.position.set(-0.35, -0.47, 0); const turn = new THREE.Group(); turn.add(body); o.add(turn);
  const foam = new THREE.MeshBasicMaterial({ color: '#f8fff4', transparent: true, opacity: 0.55, depthWrite: false });
  const rings = [0, 1, 2].map(() => { const q = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 4, 48), foam.clone())); q.rotation.x = Math.PI / 2; o.add(q); return q; });
  const vine = plain('vine', { color: '#5a8a34', roughness: 0.7 });
  const bars = [['e', m.hw], ['w', -m.hw]].map(([k, x]) => { const q = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 6, 24, Math.PI), vine); q.rotation.y = Math.PI / 2; q.scale.y = 0.6; q.position.set(x, 0, 0); o.add(q); return [k, q]; });
  let face = Math.PI, last = 0;
  kit.anim.push((t, w) => {
    const dt = clamp(t - last, 0, 0.1); last = t;
    o.position.set(m.px, m.py + (m.going ? Math.sin(t * 5) * 0.015 : 0), m.pz);
    const want = m.going < 0 ? 0 : Math.PI; face += (want - face) * Math.min(1, dt * 5); turn.rotation.y = face;
    body.rotation.z = Math.sin(t * (m.going ? 5 : 1.4)) * (m.going ? 0.045 : 0.015);
    for (const [k, q] of bars) q.visible = !(m.open || '').includes(k);
    rings.forEach((q, i) => { const k = (t * (m.going ? 1.4 : 0.35) + i / 3) % 1; q.position.set(m.going ? 1.2 + k * 1.6 : 0, HIGH - m.py + 0.02, 0); q.scale.set(1.1 + k * 1.4, 0.8 + k, 1); q.material.opacity = 0.6 * (1 - k); });
  });
  return o;
}
// こぶの根。触れると玉をはじく。上に熟した実がなる
function knee(m, kit) {
  const o = new THREE.Group(), wood = mats.rootedge, r = rng(Math.floor(m.x));
  for (let i = 0; i < 3; i++) { const k = i ? 0.62 : 1, a = i * 2.4; const q = shade(new THREE.Mesh(trunk(20 + i, 4), wood)); q.scale.set(m.r * k * 0.62, m.tall * k, m.r * k * 0.62); q.position.set(i ? Math.cos(a) * 0.17 : 0, 0, i ? Math.sin(a) * 0.17 : 0); o.add(q); const cap = shade(new THREE.Mesh(lumps(30 + i, 2, 0.2), wood)); cap.scale.set(m.r * k * 0.45, 0.14, m.r * k * 0.45); cap.position.set(q.position.x, m.tall * k, q.position.z); o.add(cap); }
  const fr = plain('knobfruit', { color: '#ff6a1e', roughness: 0.25, clearcoat: 1, emissive: lin('#7a2400') });
  for (let i = 0; i < 4; i++) { const f = shade(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), fr)); f.position.set(Math.cos(i * 1.7) * 0.13, m.tall + 0.1 + (i === 0 ? 0.11 : 0), Math.sin(i * 1.7) * 0.13); o.add(f); }
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 0.6 ? Math.sin(a * 28) * Math.exp(-a * 6) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k * 0.6, 1 + k); });
  return o;
}
// ピラルクー。道を横切って泳ぐ
function arapaima(m, kit) {
  const col = (t, up, a) => { const c = lin('#56705a').lerp(lin('#b8b498'), clamp(-up * 1.4)); const scale = Math.sin(t * 90) * Math.sin(a * 9 + Math.floor(t * 28)); return c.lerp(lin('#e0401e'), smooth(0.5, 0.1, t) * clamp(scale * 2)).multiplyScalar(0.85 + 0.25 * clamp(scale * 3, -0.5, 1)); };
  const body = hull([[0, 0.02], [0.1, 0.06], [0.4, 0.15], [0.7, 0.16], [0.86, 0.12], [0.95, 0.07], [1, 0.02]], col, 24, 60, 0.85);
  const o = new THREE.Group(), turn = new THREE.Group(), b = shade(new THREE.Mesh(body, skin())); b.scale.set(2.4, 2.4, 2.4); b.position.y = 0.42; turn.add(b); o.add(turn);
  const tail = new THREE.Mesh(tint(plate([[0, 0.05], [-0.34, 0.3], [-0.46, 0], [-0.34, -0.3], [0, -0.05]]), '#c03818'), skin()); tail.position.set(-1.14, 0.42, 0); turn.add(tail);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), plain('fisheye', { color: '#f0c040', roughness: 0.1 })); e.position.set(0.95, 0.52, s * 0.19); const p = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), plain('fishpupil', { color: '#080604' })); p.position.set(0.96, 0.52, s * 0.25); turn.add(e, p); }
  let prev = m.pz, face = -Math.PI / 2, last = 0;
  kit.anim.push((t) => {
    const dt = clamp(t - last, 0, 0.1); last = t;
    const d = m.pz - prev; prev = m.pz; if (Math.abs(d) > 1e-4) face += ((d > 0 ? -Math.PI / 2 : Math.PI / 2) - face) * Math.min(1, dt * 6);
    o.position.set(m.px, m.py, m.pz); turn.rotation.y = face + Math.sin(t * 6) * 0.08; tail.rotation.y = Math.sin(t * 6 - 1) * 0.5;
  });
  return o;
}
// 泡と綿毛の吹き上げ
function updraft(f, kit) {
  const bubble = f.skin === 'bubble', n = bubble ? 110 : 190, r = rng(n);
  const geo = bubble ? new THREE.SphereGeometry(1, 10, 8) : sprig(91, 14, 0.9, 0);
  const m = bubble ? new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 vN,vV;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(.86,.98,.92,.12+.85*f*f);}' })
    : new THREE.MeshBasicMaterial({ color: '#fffaf0', side: THREE.DoubleSide });
  const im = fx(new THREE.InstancedMesh(geo, m, n)), o = new THREE.Object3D();
  const list = Array.from({ length: n }, () => ({ x: f.x + 0.15 + r() * (f.w - 0.3), z: f.z + 0.15 + r() * (f.d - 0.3), y: r(), s: (bubble ? 0.04 + r() * r() * 0.19 : 0.035 + r() * 0.06), v: 0.14 + r() * 0.2, p: r() * TAU }));
  im.frustumCulled = false;
  const y0 = bubble ? 2 : 5.7, h = bubble ? 4.6 : 7;
  kit.anim.push((t) => {
    list.forEach((q, i) => { const k = (q.y + t * q.v) % 1; o.position.set(q.x + Math.sin(t * 2 + q.p) * 0.12, y0 + k * h, q.z + Math.cos(t * 1.7 + q.p) * 0.12); o.rotation.set(t + q.p, q.p, 0); o.scale.setScalar(q.s * Math.min(1, (1 - k) * 5)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  });
  return im;
}

const sky = { dry: ['#ffe2a8', '#c8b074', '#8a7a48'], rain: ['#7e98a0', '#62807a', '#3a5048'], noon: ['#8ed4e8', '#6ab0a0', '#2e7058'], under: ['#3aa8a0', '#1c7478', '#0a3a48'], sunset: ['#ff9a6a', '#c87088', '#4a3a68'] };
const level = { rain: 0, wl: 0 };
let last = 0, far = 26, k = { under: 0, set: 0, rain: 0, noon: 0 };
const cam = { sloth: 0, pads: 0, half: 0, end: 0, bridge: 0 };
const BASE = V3(1, 0.98, 1).normalize(), aim = V3(0, 0, 0), dir = V3(0, 0, 0), tmp = V3(0, 0, 0), mine = V3(1e9, 0, 0), bg = new THREE.Color(), col = new THREE.Color();
const SHOTS = {
  half: { at: [10, 4.4, 16], len: 1.05, dir: [0.3, 0.11, 1.25] },
  pads: { at: [-2, 5, 9], len: 1.18, dir: [1, 1.05, 1] },
  boto: { at: [-11, 5.6, 9.3], len: 0.68, dir: [0.75, 0.75, 1] },
  sloth: { at: [-19, 11.4, -3.2], len: 0.62, dir: [0.7, 0.55, 1] },
  bridge: { at: [-21, 10.5, -8], len: 1.12, dir: [1, 0.85, 1] },
  end: { at: [-33, 8.4, -19], len: 1.55, dir: [1, 0.48, 1] },
};

export default {
  ground: 0, dust: [0.01, 0.018, '#c8a860'], trim: null, thick: 0.34,
  skirt: (w) => (w.cell.mat === 'fair' ? 2.2 : w.cell.mat === 'parlor' ? 0.5 : 0.62),
  floor: { main: ['#ffffff', '#f4ecdc'], parlor: ['#ffffff', '#f2e8d4'], station: ['#5a4630', '#4e3c28'], fair: ['#fff6dc', '#f0e4c4'], tower: ['#ffffff', '#e8ecd0'], sweets: ['#f4e8c8', '#e4d8b4'] },
  mat(name) {
    if (name === 'leaf') return mat('pad', { color: '#ffffff', vertexColors: true, map: veins(), bumpMap: veins(), bumpScale: 3, roughness: 0.5, clearcoat: 0.3, side: THREE.DoubleSide });
    if (name === 'stream') return mat('stream', { color: '#ffffff', vertexColors: true, map: T('silt'), roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide });
    if (name === 'vine') return mat('vinefloor', { color: '#ffffff', vertexColors: true, map: T('bark'), bumpMap: T('bark'), bumpScale: 4, roughness: 0.8, side: THREE.DoubleSide });
    const map = T(name === 'parlor' ? 'litter' : name === 'fair' ? 'silt' : name === 'station' ? 'bark' : 'moss');
    return mat('floor-' + name, { vertexColors: true, map, bumpMap: map, bumpScale: 2.5, roughness: 0.85 });
  },
  side(name) { return mat('side-' + (name === 'leaf' ? 'leaf' : name === 'fair' ? 'fair' : 'wood'), { color: name === 'leaf' ? '#8a2a4a' : name === 'fair' ? '#6a5430' : '#5a3e28', map: T('bark'), bumpMap: T('bark'), bumpScale: 3, roughness: 0.85, side: THREE.DoubleSide }); },
  paint(s, u, v, p) {
    if (s.skin === 'victoria') return lin('#3f9a3c').lerp(lin('#8cc040'), smooth(0.2, 0.8, v)).lerp(lin('#d8d060'), smooth(0.82, 0.9, v) * 0.6).lerp(lin('#b83a5a'), smooth(0.9, 0.97, v));
    if (s.skin === 'stream') { const d = Math.abs(v - 0.5) * 2; return lin('#b87a2a').lerp(lin('#f0c870'), smooth(0.45, 0.85, d)).lerp(lin('#fff4d0'), Math.max(0, Math.sin(u * 40 + v * 9)) ** 8 * 0.5); }
    return lin('#a88458').lerp(lin('#6a8a30'), smooth(0.35, 0.9, Math.abs(v - 0.5) * 2 + Math.sin(u * 37) * 0.25)).multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(u * 60)));
  },
  rails(list) {
    const r = rng(3), g = new THREE.Group(), root = scatter([0, 1, 2, 3].map((i) => twist([V3(-0.55, -0.12 + i * 0.02, 0), V3(-0.2, 0.08, 0.06 - i * 0.03), V3(0.15, -0.02 + i * 0.03, -0.05), V3(0.55, -0.1, 0.02)], 0.12, 10, 7, 0.1)), mats.rootedge || mat('rootedge', { color: '#ffffff', map: T('bark'), roughness: 0.75 }));
    for (const q of list) {
      if (q.e[1] > 1 || perched(q.c[0], q.c[1], q.c[2])) continue; // 吹き上げを囲う高い壁は見せない
      const u = V3(...q.u), L = q.e[0] * 2, y = q.c[1], col = y > 9 ? ['#7a7a3c', '#9a7a4a'] : y < 3 ? ['#a08a60', '#7a6a48', '#b8a070'] : y < 1.5 ? ['#8a5a34'] : ['#a8784a', '#7a5434', '#6a8034'];
      root.add(q.c[0], q.c[1] - 0.02, q.c[2], L, 0.9 + r() * 0.7, 1, pick(r, col), Math.atan2(-u.z, u.x) + (r() < 0.5 ? Math.PI : 0));
    }
    root.into(g); return g;
  },
  mover(m, kit) {
    if (m.skin === 'raft') return raft(m, kit);
    if (m.skin === 'boto') return carrier(m, kit);
    if (m.skin === 'knee') return knee(m, kit);
    if (m.skin === 'arapaima') return arapaima(m, kit);
    return null;
  },
  float: updraft,
  check(c, i, kit) {
    const o = new THREE.Group(), pts = [[c.x + 0.25, c.z + 0.25], [c.x + c.w - 0.25, c.z + 0.25]];
    const leaf = plain('brom', { color: '#4a9a44', roughness: 0.5, side: THREE.DoubleSide }), bud = new THREE.MeshStandardMaterial({ color: '#c02830', emissive: lin('#ff3a20'), emissiveIntensity: 0.15, roughness: 0.4 });
    for (const [x, z] of pts) {
      const b = new THREE.Mesh(sprig(95, 26, 0.55, 0.5), leaf); b.position.set(x, c.h + 0.1, z); b.scale.set(0.34, 0.26, 0.34); o.add(b);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 7), bud); f.position.set(x, c.h + 0.34, z); o.add(f);
    }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; bud.emissiveIntensity = on ? 2.4 + Math.sin(t * 3) * 0.4 : 0.15; });
    return o;
  },
  goal(G, kit) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, r = rng(41);
    const petals = scatter([sprig(97, 30, 0.4, 0.3)], plain('flower', { color: '#ffffff', roughness: 0.5, side: THREE.DoubleSide, emissive: lin('#3a1404') }));
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, x = cx + Math.cos(a) * 1.75, z = cz + Math.sin(a) * 1.75; petals.add(x, G.h + 0.06, z, 0.3, 0.2, 0.3, pick(r, ['#ff8a1e', '#ffc830', '#ff4a5a', '#ffffff']), r() * TAU); }
    petals.into(o, false, true);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 8, 64), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffd070'), emissiveIntensity: 2.6 })); ring.rotation.x = Math.PI / 2; ring.position.set(cx, G.h + 0.03, cz); o.add(ring);
    const motes = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: lin('#ffe090').multiplyScalar(2) }), 40)), d = new THREE.Object3D();
    motes.frustumCulled = false; o.add(motes);
    kit.anim.push((t, w) => { for (let i = 0; i < 40; i++) { const k = (t * (w.done ? 0.5 : 0.14) + i / 40) % 1, a = i * 2.4 + t * 0.3, q = 1.4 * (w.done ? 1 + k : 1 - k * 0.5); d.position.set(cx + Math.cos(a) * q, G.h + k * (w.done ? 5 : 2.4), cz + Math.sin(a) * q); d.scale.setScalar(Math.sin(k * Math.PI)); d.updateMatrix(); motes.setMatrixAt(i, d.matrix); } motes.instanceMatrix.needsUpdate = true; });
    return o;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); [[0, '#a0a4d4'], [0.09, '#ffcca0'], [0.2, HORIZON], [1, HORIZON]].forEach(([i, c]) => q.addColorStop(i, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { lv, world, anim } = kit, g = kit.group, r = rng(77), ok = guard(lv);
    Object.assign(level, { rain: 0, wl: 0 }); U.uWL.value = 0;
    forest(g, lv, r, ok);
    ground(g, r);
    const far = farland(g, r); level.far = far;
    water(g, anim);
    edges(g, lv, r);
    fish(g, anim); botos(g, anim); macaws(g, anim); sloth(g, anim); eggs(g, anim, r); mist(g, anim);
    perches(g, lv, r); colors(g, anim, r); halfAir(g, anim);
    rain(g, anim, level);
    // カポックの大木の幹。吹き上げの奥に立つ
    const kapok = shade(new THREE.Mesh(trunk(44, 7), mats.bark)); kapok.scale.set(1.15, 17, 1.15); kapok.position.set(-20.6, 0, 3.2); g.add(kapok);
    // 吊り橋の手すりの蔓
    const sheet = lv.sheets.find((s) => s.skin === 'vine'), vines = [], rope = mat('bridgevine', { color: '#6a6a2c', roughness: 0.85 });
    for (const j of [0, sheet.nv]) {
      const pts = []; for (let i = 0; i <= sheet.nu; i += 4) { const p = sheet.pts[j * (sheet.nu + 1) + i], c = sheet.pts[(sheet.nv >> 1) * (sheet.nu + 1) + i]; pts.push(V3(p[0] + (p[0] - c[0]) * 0.12, p[1] + 0.55 + Math.sin(i / sheet.nu * Math.PI * 5) * 0.12, p[2] + (p[2] - c[2]) * 0.12)); }
      vines.push(twist(pts, 0.05, 80, 5, 0));
      pts.forEach((p, i) => { if (i % 2) vines.push(twist([p, p.clone().add(V3(0.04, -0.4, 0.02)), p.clone().add(V3(0, -0.8, 0))], 0.022, 4, 4, 0)); });
    }
    g.add(shade(new THREE.Mesh(mergeGeometries(vines), rope)));
    const raftM = world.movers.find((m) => m.skin === 'raft');
    let t0 = 0;
    anim.push((t, w) => {
      const cut = t < t0 || t - t0 > 0.5 || w.t < 0.2; t0 = t;
      // 水はいかだと一緒に上がり、引かない
      const want = w.checkIndex >= 0 && w.checkIndex < 1 ? HIGH * raftM.s : w.checkIndex >= 1 ? HIGH : HIGH * raftM.s;
      level.wl = cut ? want : Math.max(level.wl, want);
      U.uWL.value = level.wl; U.uT.value = t;
      level.rain = w.checkIndex >= 1 ? (level.wl < HIGH - 0.05 ? 1 : smooth(19, 27, w.ball.z) * smooth(17, 21, w.ball.x)) : raftM.s > 0.001 ? 1 : smooth(37, 33, w.ball.x) * 0.25;
    });
  },
  mood(t, w, env) {
    const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || t - last > 0.5 || w.t < 0.2; last = t;
    const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
    const under = b.y < 5 && wetAt(b.x, b.z) && level.wl > 5 && w.checkIndex >= 1 ? 1 : 0, set = b.y > 8 && b.z < 8 ? 1 : 0;
    const wetness = level.wl / HIGH;
    k.under += (under - k.under) * ease(1.6); k.set += (set - k.set) * ease(0.7); k.rain += (level.rain - k.rain) * ease(1.5); k.noon += (smooth(0.6, 1, wetness) - k.noon) * ease(1);
    const mix = (a) => col.set(a.dry).lerp(tmpC.set(a.noon), k.noon).lerp(tmpC.set(a.rain), k.rain).lerp(tmpC.set(a.under), k.under).lerp(tmpC.set(a.sunset), k.set);
    env.scene.background = bg.copy(mix(PICK.back));
    env.haze.color.copy(mix(PICK.haze)); env.haze.near = 3 + k.set * 6 - k.under * 1; env.haze.far = 24 + k.set * 22 - k.under * 4;
    env.haze.color.lerp(tmpC.set('#d8f0d8'), cam.half * 0.85); env.haze.near += cam.half * 8; env.haze.far += cam.half * 14; bg.lerp(tmpC, cam.half);
    env.sun.color.copy(mix(PICK.sun)); env.fill.color.copy(mix(PICK.fill)); env.fill.groundColor.set('#5a4428'); env.rim.color.copy(mix(PICK.rim));
    env.sun.intensity = 2.7 - k.rain * 1.6 - k.under * 0.5 + k.set * 0.1;
    env.fill.intensity = 0.8 + k.under * 0.45 + k.rain * 0.3;
    env.rim.intensity = 0.9 + k.set * 0.5;
    env.sun.position.set(-10 - k.set * 26 + (1 - k.noon) * 24, 40 - k.set * 24 - (1 - k.noon) * 10, 14 - k.set * 4);
    if (level.far) level.far.map.color.set('#c8d0c0').lerp(tmpC.set('#ffffff'), k.set);
    if (env.ball.material.emissive) { env.ball.material.emissive.set('#ffe0b0'); env.ball.material.emissiveIntensity = 0.08 + k.under * 0.22; }

    // 見せ場では少し引いたり寄ったりする
    if (!env.camera.position.equals(mine)) far = env.camera.position.length();
    const want = {
      half: under * smooth(25, 20, b.x) * smooth(5.5, 9, b.x),
      pads: smooth(5.5, 3.5, b.x) * smooth(-7.5, -4, b.x) * (b.y > 4.5 && b.y < 7 && b.z < 13 ? 1 : 0),
      sloth: b.y > 9.6 ? smooth(2.5, 0.2, b.z) * smooth(-5.6, -3.4, b.z) : 0,
      boto: b.y < 7 && b.z > 6 && b.z < 13 ? smooth(-6.8, -8.4, b.x) * smooth(-15, -13.6, b.x) : 0,
      bridge: b.y > 9 ? smooth(-4.5, -6.5, b.z) * (1 - smooth(-24.5, -27, b.x)) : 0,
      end: w.done ? 1 : b.y > 9 ? smooth(-23.5, -27, b.x) : 0,
    };
    dir.copy(BASE); aim.set(0, 0, 0); let len = 1;
    for (const n in SHOTS) {
      const s = SHOTS[n], q = (cam[n] = cut ? want[n] : cam[n] + (want[n] - cam[n]) * ease(1.5));
      if (n === 'half') U.uLow.value = q;
      aim.addScaledVector(tmp.set(s.at[0] - b.x, s.at[1] - b.y, s.at[2] - b.z), q * (n === 'sloth' ? 0.6 : n === 'end' ? 0.7 : n === 'half' ? 0.75 : 0.45));
      dir.addScaledVector(tmp.set(...s.dir).normalize().sub(BASE), q); len += (s.len - 1) * q;
    }
    const tall = clamp(1 / env.camera.aspect - 0.8, 0, 1.2);
    len *= 1 + tall * cam.end * 0.25; aim.multiplyScalar(1 - tall * 0.35);
    env.camera.position.copy(dir.normalize()).multiplyScalar(far * len).add(aim); mine.copy(env.camera.position);
    env.camera.far = far * len + 180; env.camera.near = Math.max(1, far * len - 45); env.camera.updateProjectionMatrix(); env.camera.lookAt(aim); env.camera.updateMatrixWorld();
  },
};
const tmpC = new THREE.Color();
const PICK = {
  back: { dry: '#c8b070', noon: '#5aa898', rain: '#62807c', under: '#14686c', sunset: '#c4808c' },
  haze: { dry: '#d8bc78', noon: '#6ab0a0', rain: '#6a8884', under: '#2a8c88', sunset: '#c87888' },
  sun: { dry: '#ffe2b0', noon: '#fff6e0', rain: '#b8ccd8', under: '#e0fff0', sunset: '#ff9a48' },
  fill: { dry: '#ffe8c0', noon: '#c8f0e8', rain: '#a8c0c8', under: '#90f0e0', sunset: '#d8a0d0' },
  rim: { dry: '#ffd080', noon: '#a0f0e0', rain: '#c0d8e0', under: '#60e0b0', sunset: '#ff6a90' },
};
