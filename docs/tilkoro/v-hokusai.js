// 北斎の見た目。平塗りの板と布目の紙、墨の線、版のずれ。大波と赤富士は自分で描いた版画の板。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng, box, cyl, shade } from 'tilkoro/scene.js';

const AI = '#123a6b', AI2 = '#2b649a', AI3 = '#86aec4', FOAM = '#f4efdd', SUMI = '#1d1b26', BENI = '#c2402c', KI = '#c99a48', MATSU = '#3f624a', KAMI = '#efe3c4';
const YAW = Math.PI / 4;   // 板をカメラへ向ける
const TAU = Math.PI * 2;
const made = {};
const once = (k, f) => made[k] || (made[k] = f());

const steps = () => once('steps', () => { const t = new THREE.DataTexture(new Uint8Array([150, 215, 255, 255]), 4, 1, THREE.RedFormat); t.needsUpdate = true; return t; });
const toon = (o) => new THREE.MeshToonMaterial(Object.assign({ gradientMap: steps() }, o));
const flat = (color) => once('flat' + color, () => toon({ color }));
const pic = (k, size, draw) => once('pic' + k, () => { const t = canvasTex(size, (g, s) => draw(g, s, rng(k.length * 331 + 17))); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const skin = (k, draw, size = 512) => once('skin' + k, () => toon({ map: pic(k, size, draw) }));
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

// 紙の繊維と刷りむら
function grain(g, s, r, n = 900, a = 0.08) {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = r() < 0.5 ? `rgba(255,252,235,${a * 2})` : `rgba(60,40,20,${a})`; g.lineWidth = 0.6 + r() * 1.4;
    const x = r() * s, y = r() * s, q = r() * TAU, l = 3 + r() * 14; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(q) * l, y + Math.sin(q) * l * 0.5, x + Math.cos(q) * l * 1.6, y + Math.sin(q + 1) * l); g.stroke();
  }
}
// 継ぎ目の出ないように、はみ出た分を反対側にも描く
const wrap = (g, s, x, y, f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };

// 青海波
function scales(g, s, R, cols, line) {
  for (let j = -1, row = 0; j * R * 0.5 < s + R; j++, row++) for (let i = -1; i * R * 2 < s + R; i++) {
    const x = i * R * 2 + (row & 1 ? R : 0), y = j * R * 0.5;
    cols.forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, R * (1 - k * 0.24), Math.PI, TAU); g.fill(); g.strokeStyle = line; g.lineWidth = 2; g.stroke(); });
  }
}
// 爪を立てた波頭の泡。先は ang の向き
function claw(g, x, y, ang, size, r) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = FOAM; g.strokeStyle = AI; g.lineWidth = Math.max(2, size * 0.045);
  for (let k = 0; k < 4; k++) {
    const b = (k - 1.5) * 0.42, l = size * (1.15 - Math.abs(k - 1.3) * 0.2), w = size * 0.2;
    g.save(); g.rotate(b); g.beginPath(); g.moveTo(0, -w); g.bezierCurveTo(l * 0.7, -w * 1.5, l * 1.12, -w * 0.1, l * 0.98, w * 2.1);
    g.bezierCurveTo(l * 0.92, w * 0.9, l * 0.72, w * 0.25, l * 0.55, w * 0.6); g.quadraticCurveTo(l * 0.25, w * 0.9, 0, w); g.fill(); g.stroke(); g.restore();
  }
  g.beginPath(); g.arc(0, 0, size * 0.34, 0, TAU); g.fill();
  for (let i = 0; i < 5; i++) { const q = (r() - 0.5) * 1.8, d = size * (1.25 + r() * 0.7); g.beginPath(); g.arc(Math.cos(q) * d, Math.sin(q) * d + size * 0.3, size * (0.04 + r() * 0.06), 0, TAU); g.fill(); g.stroke(); }
  g.restore();
}

// 大波の一枚。左から盛り上がり、右へ巻きこむ
function greatWave(g, s, r, deep) {
  const k = s / 1024; g.save(); g.scale(k, k);
  const body = () => {
    g.beginPath(); g.moveTo(0, 1024); g.bezierCurveTo(150, 960, 170, 250, 420, 130); g.bezierCurveTo(620, 40, 860, 110, 900, 300);
    g.bezierCurveTo(820, 220, 700, 215, 620, 290); g.bezierCurveTo(500, 400, 470, 620, 650, 740); g.bezierCurveTo(760, 820, 880, 880, 990, 1024); g.closePath();
  };
  body(); const fill = g.createLinearGradient(0, 100, 0, 1000); fill.addColorStop(0, deep ? '#0c2648' : AI); fill.addColorStop(0.6, deep ? AI : AI2); fill.addColorStop(1, '#0c2648'); g.fillStyle = fill; g.fill();
  g.save(); body(); g.clip();
  // 胴の筋。外の輪郭をなぞって内へ重ねる
  for (let i = 1; i < 15; i++) {
    const d = i * 30; g.strokeStyle = i % 3 === 0 ? FOAM : i % 3 === 1 ? AI3 : '#1b4c80'; g.lineWidth = i % 3 === 0 ? 5 : 13 - (i % 2) * 4;
    g.beginPath(); g.moveTo(-40 + d * 0.9, 1024); g.bezierCurveTo(150 + d * 0.7, 760, 170 + d * 0.8, 250 + d, 420 + d * 0.4, 130 + d); g.bezierCurveTo(620, 40 + d, 800, 110 + d * 0.9, 880, 260 + d * 0.8); g.stroke();
  }
  for (let i = 0; i < 90; i++) { g.fillStyle = FOAM; g.beginPath(); g.arc(80 + r() * 500, 450 + r() * 520, 2 + r() * 5, 0, TAU); g.fill(); }
  g.restore(); body(); g.strokeStyle = SUMI; g.lineWidth = 9; g.stroke();
  // 波頭の爪
  const crest = [[235, 420, -2.3, 46], [285, 300, -2.0, 58], [370, 190, -1.6, 66], [480, 120, -1.1, 70], [600, 95, -0.55, 74], [720, 115, -0.05, 80], [820, 175, 0.55, 86], [885, 270, 1.15, 92], [760, 235, 1.9, 62], [665, 270, 2.3, 50]];
  g.strokeStyle = FOAM; g.lineCap = 'round'; g.lineWidth = 62; g.beginPath(); g.moveTo(225, 455); g.bezierCurveTo(290, 260, 350, 165, 470, 122); g.bezierCurveTo(660, 55, 850, 110, 892, 285); g.stroke();
  for (const [x, y, a, sz] of crest) claw(g, x, y, a, sz, r);
  for (let i = 0; i < 220; i++) { const x = 520 + r() * 500, y = 20 + r() * 520; if (x < 880 && y > 300) continue; g.fillStyle = FOAM; g.strokeStyle = AI; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 1.5 + r() ** 2 * 9, 0, TAU); g.fill(); g.stroke(); }
  g.restore();
}

// 赤富士
function redFuji(g, s, r) {
  const k = s / 1024; g.save(); g.scale(k, k);
  const body = () => { g.beginPath(); g.moveTo(0, 1024); g.lineTo(0, 990); g.bezierCurveTo(240, 850, 390, 420, 452, 130); g.quadraticCurveTo(475, 95, 505, 112); g.quadraticCurveTo(530, 88, 566, 120); g.bezierCurveTo(650, 470, 800, 830, 1024, 960); g.lineTo(1024, 1024); g.closePath(); };
  body(); const f = g.createLinearGradient(0, 90, 0, 1024); f.addColorStop(0, '#6e2318'); f.addColorStop(0.22, '#a93520'); f.addColorStop(0.45, '#cf5a30'); f.addColorStop(0.62, '#b5693a'); f.addColorStop(0.73, '#2f4a3a'); g.fillStyle = f; g.fill();
  g.save(); body(); g.clip();
  g.strokeStyle = FOAM; g.lineCap = 'round';
  for (let i = 0; i < 15; i++) { const x = 440 + i * 9.5, l = 60 + r() * 170; g.lineWidth = 7 + r() * 7; g.beginPath(); g.moveTo(x, 95); let px = x, py = 95; for (let n = 1; n <= 6; n++) { px += (i - 7) * 2.6 + (r() - 0.5) * 16; py = 95 + l * n / 6; g.lineWidth = 12 * (1 - n / 7); g.beginPath(); g.moveTo(px - (i - 7) * 2.6, py - l / 6); g.lineTo(px, py); g.stroke(); } }
  for (let i = 0; i < 2600; i++) { const y = 630 + r() ** 0.8 * 280, x = r() * 1024; g.fillStyle = y > 760 ? '#22382f' : MATSU; g.globalAlpha = Math.min(1, (y - 620) / 120); g.beginPath(); g.arc(x, y, 3 + r() * 5, 0, TAU); g.fill(); }
  g.globalAlpha = 1; grain(g, 1024, r, 2400, 0.1);
  g.restore(); body(); g.strokeStyle = SUMI; g.lineWidth = 5; g.stroke(); g.restore();
}

// 鱗雲
function uroko(g, s, r) {
  for (let j = 0; j < 14; j++) for (let i = 0; i < 34; i++) {
    const x = i * s / 32 + (j & 1) * 9 + r() * 6, y = s * 0.12 + j * s / 22 + Math.sin(i * 0.5 + j) * 9;
    // 群れは楕円の中に収め、端ほど粒を小さくする
    const e = Math.hypot((x / s - 0.5) * 2.2, (y / s - 0.44) * 3);
    if (e > 1 || r() < 0.12 + e * 0.35) continue;
    const q = 1.15 - e * 0.6; g.fillStyle = FOAM; g.beginPath(); g.ellipse(x, y, (9 + r() * 5) * q, (4 + r() * 3) * q, -0.15, 0, TAU); g.fill();
  }
}

const card = (tex, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, fog: false })); m.rotation.y = YAW; return m; };
const sheetTex = (k, size, draw) => once('card' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 97 + 3))));

// 朱の印。波の上の山を彫った、この遊びだけの図柄
const sealTex = () => once('seal', () => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(5);
  g.fillStyle = '#c0331f'; g.beginPath(); g.roundRect(14, 14, 228, 228, 30); g.fill();
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = 9; g.strokeStyle = '#000'; g.beginPath(); g.roundRect(30, 30, 196, 196, 20); g.stroke();
  g.beginPath(); g.moveTo(48, 158); g.lineTo(108, 66); g.lineTo(128, 84); g.lineTo(148, 66); g.lineTo(208, 158); g.lineTo(186, 158); g.lineTo(148, 98); g.lineTo(128, 114); g.lineTo(108, 98); g.lineTo(70, 158); g.fill();
  g.lineWidth = 12; g.lineCap = 'round';
  for (const y of [178, 204]) { g.beginPath(); for (let i = 0; i < 4; i++) g.arc(66 + i * 41, y + 8, 19, Math.PI, TAU); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.5; g.beginPath(); g.arc(r() * 256, r() * 256, r() * 3.2, 0, TAU); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-over'; g.fillStyle = FOAM; g.beginPath(); g.roundRect(20, 20, 216, 216, 26); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
});

// 厚みのある波。前へ傾く曲面を奥へ 3 枚重ね、根元に盛り上がりを付ける
function billow(tex, w, h) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, h, 24, 12), P = geo.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i) / w * 2, b = P.getY(i) / h + 0.5;
    P.setZ(i, w * 0.13 * (0.4 - a * a) + h * 0.16 * b * b);
    const q = 1 - 0.3 * a * a - 0.12 * (1 - b); col.set([q, q, Math.min(1, q + 0.08)], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const mats = ['#ffffff', '#6f8cae', '#34507a'].map((c, k) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, color: c, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, fog: false }), sheet = new THREE.Mesh(geo, m);
    sheet.position.set(-k * 0.35, k * 0.28, -k * 0.75); sheet.scale.setScalar(1 - k * 0.015); g.add(sheet); return m;
  });
  const foot = sheetTex('foot', 512, (c, s, r) => {
    c.fillStyle = '#0d2c58'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) { c.strokeStyle = [AI3, AI2, '#1b4c80', FOAM][i % 4]; c.lineWidth = [8, 16, 12, 4][i % 4]; c.beginPath(); for (let x = 0; x <= s; x += 8) c.lineTo(x, i * s / 12 + Math.sin(x / s * TAU * 3 + i) * 14); c.stroke(); }
    grain(c, s, r);
  });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: foot, fog: false }));
  mound.scale.set(w * 0.46, h * 0.13, w * 0.14); mound.position.set(-w * 0.06, -h * 0.5, -0.5); g.add(mound);
  g.rotation.y = YAW; g.userData.mats = mats; return g;
}

// 赤富士。山道に合わせて段を刻んだ立体の山
const PEAK = { x: 80, z: -12 };
function mountain({ base, anim, world }) {
  const line = world.level.sheets.find((s) => s.skin === 'fuji').line, road = [];
  for (let i = 0; i <= 160; i++) { const p = line(i / 160); road.push([p[0], p[1], p[2], p[3]]); }
  // 頂の踊り場、凧の降り場、裾の松原
  road.push([83.5, 17, -7.5, 2], [83.5, 17, -5.4, 1], [91, 10.6, -11, 3.2], [93, 10.6, -13.5, 2.6], [89, 10.6, -14.5, 2.4], [86, 10.2, -13, 1.2]);
  const NA = 180, NR = 56, R = 25, P = [], U = [], I = [];
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const a = i / NA * TAU, q = j / NR, edge = j === NR ? 0 : 1;
    const ridge = Math.sin(a * 23) * 0.6 + Math.sin(a * 9 + 2) * 0.8;
    let r = q * R * (1 + 0.035 * ridge * q), x = PEAK.x + Math.cos(a) * r, z = PEAK.z + Math.sin(a) * r;
    let y = r < 2 ? 19.4 - (2 - r) * 0.5 : 3.4 + 16 * Math.pow(Math.max(0, 1 - (r - 2) / (R - 2)), 1.75);
    y += ridge * 0.28 * Math.min(1, r / 5);
    let best = 1e9, hit = null;
    for (const p of road) { const d = Math.hypot(x - p[0], z - p[2]) - p[3]; if (d < best) { best = d; hit = p; } }
    const t = Math.min(1, Math.max(0, (best - 0.35) / 2)), w = 1 - t * t * (3 - 2 * t);
    y += (hit[1] - 0.6 - y) * w;
    // 上の段が下の道をふさがないように
    for (const p of road) if (Math.hypot(x - p[0], z - p[2]) < p[3] + 0.7) y = Math.min(y, p[1] - 0.6);
    P.push(x, edge ? y : 2.5, z); U.push(i / NA * 3, (y - 3.4) / 16.4);
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  // ぼかし。右から日が当たる
  const N = g.attributes.normal, col = new Float32Array(N.count * 3), lit = new THREE.Color('#ffffff'), dim = new THREE.Color('#8a74a8'), c = new THREE.Color();
  for (let i = 0; i < N.count; i++) { const k = Math.min(1, Math.max(0, (N.getX(i) * 0.8 + N.getY(i) * 0.55 - N.getZ(i) * 0.2 - 0.15) / 0.65)); c.copy(dim).lerp(lit, k).toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tex = sheetTex('yama', 1024, (q, s, r) => {
    const f = q.createLinearGradient(0, 0, 0, s);
    for (const [k, c] of [[0, '#57150f'], [0.14, '#8c2618'], [0.32, '#c43e22'], [0.52, '#e2673a'], [0.64, '#c9713f'], [0.72, '#3d5a3e'], [0.86, '#23433c'], [1, '#14283a']]) f.addColorStop(k, c);
    q.fillStyle = f; q.fillRect(0, 0, s, s);
    // 山肌の縦の皺
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s * 0.6; q.strokeStyle = i % 3 ? 'rgba(70,16,12,.5)' : 'rgba(255,180,120,.45)'; q.lineWidth = 2 + r() * 4; wrap(q, s, x, y, () => { q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(10, 60 + r() * 60, -8 + r() * 30, 130 + r() * 130); q.stroke(); }); }
    // 頂から流れる雪の筋
    q.fillStyle = '#fbf2e2'; q.fillRect(0, 0, s, s * 0.09);
    for (let i = 0; i < 22; i++) {
      const x = (i + r() * 0.6) * s / 22, l = s * (i % 3 === 0 ? 0.3 + r() * 0.14 : 0.14 + r() * 0.14), w = 12 + r() * 20;
      wrap(q, s, x, 0, () => { q.beginPath(); q.moveTo(-w, s * 0.07); q.lineTo(-w * 0.25, l * 0.6); q.lineTo(-w * 0.55, l * 0.7); q.lineTo(r() * 10 - 5, l); q.lineTo(w * 0.2, l * 0.66); q.lineTo(w * 0.6, l * 0.72); q.lineTo(w, s * 0.07); q.fill(); });
    }
    for (let i = 0; i < 2400; i++) { const y = s * (0.66 + r() * 0.3); q.fillStyle = ['#1d3a30', '#54774a', '#2c5040'][i % 3]; q.beginPath(); q.arc(r() * s, y, 3 + r() * 6, Math.PI, TAU); q.fill(); }
    // 下の方まで残る細い雪と、中腹にたなびく霞
    q.fillStyle = 'rgba(251,242,226,.9)';
    for (let i = 0; i < 46; i++) { const x = r() * s, y = s * (0.22 + r() * 0.34), l = s * (0.05 + r() * 0.09), w = 4 + r() * 8; wrap(q, s, x, y, () => { q.beginPath(); q.moveTo(-w, 0); q.quadraticCurveTo(0, -10, w, 0); q.lineTo(w * 0.2, l * 0.5); q.lineTo(r() * 8 - 4, l); q.lineTo(-w * 0.3, l * 0.55); q.fill(); }); }
    for (const [y, c] of [[0.5, '#f6d9bc'], [0.64, '#f3e6cc']]) {
      q.fillStyle = c;
      for (let i = 0; i < 9; i++) { const x = i * s / 9 + r() * 40, w = s * (0.07 + r() * 0.07), d = (r() - 0.5) * s * 0.07; wrap(q, s, x, s * y + d, () => { q.beginPath(); q.roundRect(-w / 2, -9, w, 18, 9); q.roundRect(-w * 0.2, 6, w * 0.9, 14, 7); q.fill(); }); }
    }
    grain(q, s, r, 2600, 0.1);
  });
  const hill = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide, fog: false }));
  const ink = g.clone(), p = ink.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + N.getX(i) * 0.2, p.getY(i) + N.getY(i) * 0.2 - 0.05, p.getZ(i) + N.getZ(i) * 0.2);
  const rim = new THREE.Mesh(ink, new THREE.MeshBasicMaterial({ color: SUMI, side: THREE.BackSide, fog: false }));
  hill.frustumCulled = rim.frustumCulled = false; rim.userData.fx = true; base.add(hill, rim);
  const night = new THREE.Color('#3a4670'), day = new THREE.Color('#ffffff');
  anim.push((t, w) => { hill.visible = rim.visible = w.ball.x > 74; hill.material.color.copy(night).lerp(day, paint.climb); });

  // 裾野の里。山の後ろと左に田と家を広げる
  const flatGeo = new THREE.RingGeometry(17, 33, 64, 2, Math.PI * 0.12, Math.PI * 1.2), F = flatGeo.attributes.position, uv = flatGeo.attributes.uv;
  for (let i = 0; i < F.count; i++) uv.setXY(i, F.getX(i) / 14, F.getY(i) / 14);
  const sato = new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({ map: paddy(), fog: false })); sato.rotation.x = -Math.PI / 2; sato.position.set(PEAK.x, 5.3, PEAK.z); base.add(sato);
  const rr = rng(77), homes = [], tops = [];
  for (let i = 0; i < 90; i++) {
    const a = Math.PI * (0.16 + rr() * 1.12), q = 20 + rr() * 10, x = PEAK.x + Math.cos(a) * q, z = PEAK.z - Math.sin(a) * q, turn = rr() * 0.4;
    homes.push(new THREE.BoxGeometry(1.1, 0.7, 0.9).translate(0, 0.35, 0).rotateY(turn).translate(x, 5.3, z));
    tops.push(new THREE.ConeGeometry(0.95, 0.65, 4).rotateY(Math.PI / 4 + turn).translate(x, 6.3, z));
  }
  const town = [mesh(mergeGeometries(homes), flat(FOAM), false), mesh(mergeGeometries(tops), flat('#41506f'), false)]; base.add(...town);
  anim.push((t, w) => { const on = w.ball.x > 70 && w.ball.z < 12; sato.visible = on; town.forEach((m) => { m.visible = on; }); sato.material.color.copy(night).lerp(day, paint.climb); });
}

// 田の刷り。曲がった畦で区切る
const paddy = () => once('tanbo', () => {
  const t = sheetTex('tanbo', 1024, (g, s, r) => {
    g.fillStyle = '#8a9a52'; g.fillRect(0, 0, s, s);
    const rows = 6, q = s / rows, bend = (x, j) => Math.sin(x / s * TAU * 2 + j * 2.1) * 26 + Math.sin(x / s * TAU * 5 + j) * 8;
    for (let j = 0; j <= rows; j++) {
      const edge = (k) => j * q + bend(k, j % rows), next = (k) => (j + 1) * q + bend(k, (j + 1) % rows);
      let x = 0, i = 0;
      while (x < s) {
        const w = Math.min(s - x, 120 + r() * 150), kind = (i + j * 2) % 5, x1 = x + w;
        for (const dy of [0, -s]) {
          g.fillStyle = ['#b4c466', '#dcc56a', '#a6ccc6', '#73964f', '#c8d184'][kind]; g.beginPath();
          for (let k = x; k <= x1; k += 8) g.lineTo(k, edge(k) + dy);
          for (let k = x1; k >= x; k -= 8) g.lineTo(k + 24, next(k) + dy);
          g.closePath(); g.fill(); g.strokeStyle = '#4f4a2a'; g.lineWidth = 6; g.stroke();
          g.save(); g.clip();
          g.strokeStyle = kind === 2 ? FOAM : 'rgba(40,80,35,.6)'; g.lineWidth = 3;
          for (let a = 12; a < w + 30; a += 22) for (let b = 18; b < q + 40; b += kind === 2 ? 30 : 19) {
            const px = x + a, py = edge(px) + b + dy; g.beginPath();
            if (kind === 2) { if ((a + b) % 3) continue; g.moveTo(px, py); g.lineTo(px + 34, py); } else { g.moveTo(px - 4, py - 7); g.lineTo(px, py); g.lineTo(px + 4, py - 7); }
            g.stroke();
          }
          g.restore();
        }
        x = x1; i++;
      }
    }
    grain(g, s, r, 2000);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});

// 版画の桜。幹と枝の上に、花びらの形で縁取った平たい雲を置く
function sakura(g, s, r) {
  g.strokeStyle = '#2e1c18'; g.lineCap = 'round'; g.lineJoin = 'round';
  const limb = (pts, w) => { for (let i = 1; i < pts.length; i++) { g.lineWidth = w * (1 - (i - 1) / pts.length * 0.6); g.beginPath(); g.moveTo(pts[i - 1][0] * s, pts[i - 1][1] * s); g.lineTo(pts[i][0] * s, pts[i][1] * s); g.stroke(); } };
  limb([[0.5, 1], [0.47, 0.82], [0.53, 0.66], [0.46, 0.5], [0.5, 0.3], [0.46, 0.14]], 46);
  limb([[0.5, 0.7], [0.32, 0.62], [0.24, 0.48], [0.1, 0.42]], 24);
  limb([[0.52, 0.64], [0.68, 0.56], [0.74, 0.4], [0.9, 0.34]], 24);
  limb([[0.47, 0.46], [0.34, 0.34], [0.3, 0.2]], 16); limb([[0.5, 0.36], [0.64, 0.25], [0.72, 0.16]], 16);
  for (const [cx, cy, rx, ry, c] of [[0.46, 0.15, 0.2, 0.09, '#f7c9cc'], [0.24, 0.27, 0.2, 0.08, '#fbe0da'], [0.73, 0.22, 0.21, 0.085, '#eea3ae'], [0.17, 0.49, 0.16, 0.075, '#eea3ae'], [0.8, 0.45, 0.19, 0.08, '#f7c9cc'], [0.43, 0.4, 0.15, 0.06, '#fbe0da'], [0.66, 0.66, 0.13, 0.055, '#f7c9cc']]) {
    const n = 15, pt = (a, q) => [(cx + Math.cos(a) * rx * q) * s, (cy + Math.sin(a) * ry * q) * s];
    g.beginPath(); g.moveTo(...pt(0, 0.86));
    for (let i = 0; i < n; i++) { const a = i / n * TAU, d = TAU / n, q = 0.9 + r() * 0.25; g.lineTo(...pt(a + d * 0.22, q * 1.12)); g.lineTo(...pt(a + d * 0.45, q * 0.93)); g.lineTo(...pt(a + d * 0.7, q * 1.1)); g.lineTo(...pt(a + d, 0.82)); }
    g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#8d2f45'; g.lineWidth = 4; g.stroke();
    for (let i = 0; i < 16; i++) {
      const a = r() * TAU, q = Math.sqrt(r()) * 0.75, [x, y] = pt(a, q);
      g.fillStyle = i % 3 ? '#fff6ee' : '#d9667c';
      for (let k = 0; k < 5; k++) { const t = k / 5 * TAU + a; g.beginPath(); g.ellipse(x + Math.cos(t) * 7, y + Math.sin(t) * 7, 7, 4.5, t, 0, TAU); g.fill(); }
      g.fillStyle = BENI; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill();
    }
  }
}

// 雨の岸。家並みの前を、傘の人が行き来する
function shore({ base, anim, r }) {
  const town = new THREE.Group(); base.add(town);
  const C = new THREE.Vector3(64.2, 5.6, 10.4), along = new THREE.Vector3(1, 0, -1).normalize(), near = new THREE.Vector3(1, 0, 1).normalize();
  const spot = (u, v, y = 0) => C.clone().addScaledVector(along, u).addScaledVector(near, v).setY(C.y + y);
  const bank = once('kishi', () => toon({ color: '#5a4128' })), road = once('michi', () => toon({ color: '#b7ad90' }));
  const land = mesh(new THREE.BoxGeometry(17, 1.8, 4.6), [bank, bank, road, bank, bank, bank], false);
  land.rotation.y = YAW; land.position.copy(spot(0, 0, -0.9)); town.add(land);
  const walls = [], roofs = [];
  for (let i = 0; i < 8; i++) {
    const w = 1.5 + r() * 0.4, h = 0.9 + r() * 0.35, p = spot(-7.2 + i * 2.05, -1.2 - r() * 0.5);
    walls.push(new THREE.BoxGeometry(w, h, 1.2).translate(0, h / 2, 0).rotateY(YAW).translate(p.x, p.y, p.z));
    const gable = new THREE.Shape(); gable.moveTo(-1, 0); gable.lineTo(0, 0.75); gable.lineTo(1, 0);
    roofs.push(new THREE.ExtrudeGeometry(gable, { depth: w + 0.35, bevelEnabled: false }).translate(0, h - 0.05, -(w + 0.35) / 2).rotateY(YAW + Math.PI / 2).translate(p.x, p.y, p.z));
  }
  const paper = skin('amado', (g, s) => { g.fillStyle = '#efe4c4'; g.fillRect(0, 0, s, s); g.fillStyle = '#5a3d26'; for (let i = 0; i <= 6; i++) g.fillRect(i * s / 6, 0, 10, s); g.fillRect(0, 0, s, s * 0.14); g.fillRect(0, s * 0.55, s, 10); }, 256);
  town.add(mesh(mergeGeometries(walls), paper), mesh(mergeGeometries(roofs), once('kawara', () => toon({ color: '#2f3d5c' }))));
  const hat = new THREE.ConeGeometry(0.72, 0.34, 12), rib = new THREE.EdgesGeometry(hat, 10), ink = new THREE.LineBasicMaterial({ color: SUMI });
  const coat = [flat('#1f3a68'), flat('#8a3324'), flat('#4a5a3a')], leg = flat(SUMI);
  const people = [['#d7462e', -5.6], ['#e0b04a', -3.1], ['#274d86', -0.6], ['#efe4c4', 1.8], ['#d7462e', 3.9], ['#274d86', 6]].map(([c, u], i) => {
    const o = new THREE.Group(), top = new THREE.Group(); top.add(mesh(hat, flat(c)), new THREE.LineSegments(rib, ink));
    top.position.set(0, 1.42, 0); top.rotation.set(0.16, 0, (i % 2 ? 0.2 : -0.2));
    const body = mesh(new THREE.CylinderGeometry(0.17, 0.34, 0.75, 8), coat[i % 3]); body.position.y = 0.66;
    const stick = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5), leg); stick.position.y = 1.15;
    o.add(body, top, stick);
    for (const x of [-0.11, 0.11]) { const l = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.32, 5), leg); l.position.set(x, 0.16, 0); o.add(l); }
    town.add(o); return { o, u, v: 0.7 + (i % 3) * 0.45, dir: i % 2 ? 1 : -1 };
  });
  anim.push((t, w) => {
    town.visible = w.ball.x > 57 && w.ball.x < 77 && !w.done;
    for (const { o, u, v, dir } of people) { o.position.copy(spot(u + Math.sin(t * 0.35 + u) * 0.9 * dir, v, Math.abs(Math.sin(t * 6 + u)) * 0.07)); }
  });
}

// 海でない所。橋の下は田と宿場と桜、富士の裾には村
function lands({ base, anim, r }) {
  const field = paddy();
  const top = new THREE.MeshBasicMaterial({ map: field }), bank = once('kishi', () => toon({ color: '#5a4128' }));
  const slab = (x0, x1, z0, z1, y) => {
    const g = new THREE.BoxGeometry(x1 - x0, 2.4, z1 - z0), uv = g.attributes.uv, P = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (P.getX(i) + (x0 + x1) / 2) / 14, -(P.getZ(i) + (z0 + z1) / 2) / 14);
    const m = mesh(g, [bank, bank, top, bank, bank, bank], false); at(m, (x0 + x1) / 2, y - 1.2, (z0 + z1) / 2); base.add(m);
  };
  slab(8.6, 20.6, -14, 40, 5.5); slab(27.8, 31.5, -8, 36, 5.5);
  // 家並み。切妻の屋根と障子の壁
  const walls = [], roofs = [[], []];
  const house = (x, y, z, w, d, turn, k) => {
    walls.push(new THREE.BoxGeometry(w, 0.9, d).translate(0, 0.45, 0).rotateY(turn).translate(x, y, z));
    const shape = new THREE.Shape(); shape.moveTo(-d * 0.72, 0); shape.lineTo(0, d * 0.55); shape.lineTo(d * 0.72, 0);
    roofs[k].push(new THREE.ExtrudeGeometry(shape, { depth: w + 0.3, bevelEnabled: false }).translate(0, 0.85, -(w + 0.3) / 2).rotateY(Math.PI / 2 + turn).translate(x, y, z));
  };
  for (let i = 0; i < 46; i++) {
    const row = i % 2, x = 9.6 + (i % 12) * 0.95 + r() * 0.3, z = [5.2, 9.4, 30.5, 1.2][Math.floor(i / 12)] + row * 1.3;
    if (x > 19.6) continue;
    house(x, 5.5, z, 1.3 + r() * 0.5, 1.1, r() * 0.3 - 0.15, (i * 7) % 3 ? 0 : 1);
  }
  const shoji = skin('shoji', (g, s) => { g.fillStyle = FOAM; g.fillRect(0, 0, s, s); g.fillStyle = '#6a4a30'; for (let i = 0; i <= 8; i++) { g.fillRect(i * s / 8, 0, 8, s); g.fillRect(0, i * s / 4, s, 8); } }, 256);
  base.add(mesh(mergeGeometries(walls), shoji), mesh(mergeGeometries(roofs[0]), once('kawara', () => toon({ color: '#2f3d5c' }))), mesh(mergeGeometries(roofs[1]), once('kaya', () => toon({ color: '#b88a3c' }))));
  // 川べりと宿場の桜。枝の透ける、平たい花の雲
  const tree = canvasTex(512, (g) => sakura(g, 512, rng(11)));
  const cards = [];
  const spots = [[19.6, 26.5], [19.7, 30.4], [19.5, 15.6], [19.8, 11.6], [19.6, 3.6], [28.8, 26], [29.4, 31], [28.8, 10], [9.6, 14.4], [11, 30], [15.5, 27], [13, 13], [17, 34], [9.8, 27.6]];
  for (const [x, z] of spots) {
    const q = 2.9 + r() * 0.9, flip = r() < 0.5, plane = new THREE.PlaneGeometry(q, q), uv = plane.attributes.uv;
    if (flip) for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    cards.push(plane.translate(0, q * 0.48, 0).rotateX(-0.42).rotateY(YAW).translate(x, 5.45, z));
  }
  base.add(new THREE.Mesh(mergeGeometries(cards), new THREE.MeshBasicMaterial({ map: tree, alphaTest: 0.5, side: THREE.DoubleSide })));
  // 朝霧の帯
  const haze = sheetTex('kasumi', 512, (g, s) => {
    g.fillStyle = '#f6eed6';
    for (const [x, y, w] of [[0.08, 0.34, 0.6], [0.3, 0.46, 0.64], [0.16, 0.58, 0.5]]) { g.beginPath(); g.roundRect(x * s, y * s, w * s, s * 0.12, s * 0.06); g.fill(); }
  });
  [[12, 7.4, 33, 9], [14, 7.8, 11, 11], [22, 7, 2, 12], [23, 6.6, 33, 9]].forEach(([x, y, z, w], i) => {
    const c = card(haze, w, w * 0.45); c.material.transparent = true; c.material.opacity = 0.8; c.material.alphaTest = 0.05; c.material.depthWrite = false; at(c, x, y, z); base.add(c);
    anim.push((t) => { c.position.x = x + Math.sin(t * 0.2 + i * 2) * 1.4; });
  });
}

// 空。画面に貼る一枚で、場所ごとに色を変える
function skyQuad() {
  const u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunC: { value: new THREE.Color(BENI) }, sun: { value: 1 }, t: { value: 0 }, pan: { value: 0 }, flash: { value: 0 }, ink: { value: 2 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, depthWrite: false, depthTest: true,
    vertexShader: 'varying vec2 v; void main(){ v = position.xy*0.5+0.5; gl_Position = vec4(position.xy, 0.99999, 1.); }',
    fragmentShader: `uniform vec3 top, mid, low, sunC; uniform float sun, t, pan, flash, ink; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      // 端の丸い霞の帯
      float kasumi(vec2 p, float y, float x, float len, float w){ vec2 q = vec2(max(abs(p.x-x)-len, 0.), p.y-y); return 1.-smoothstep(w-.004, w, length(q)); }
      void main(){
        vec3 c = mix(low, mid, smoothstep(.2,.62,v.y));
        c = mix(c, top, smoothstep(.72,.93,v.y + .02*n(vec2(v.x*5.+pan,3.))));
        c = mix(c, sunC, (1.-smoothstep(.066,.07,length((v-vec2(.2,.74))*vec2(1.6,1.))))*sun);
        float x = fract(v.x*.5 + pan*.11 + t*.004)*2.;
        float k = max(kasumi(vec2(x,v.y), .66, .45, .22, .022), kasumi(vec2(x,v.y), .63, .62, .2, .022));
        k = max(k, max(kasumi(vec2(x,v.y), .5, 1.4, .3, .018), kasumi(vec2(x,v.y), .475, 1.25, .16, .018)));
        k = max(k, max(kasumi(vec2(x,v.y), .82, 1.05, .13, .015), kasumi(vec2(x,v.y), .34, .15, .2, .014)));
        c = mix(c, vec3(.93,.87,.72), k*.75);
        c *= .965 + .05*n(v*vec2(3.,240.)) + .03*n(v*14.);
        // 色版が摺れる前は、紙と霞の墨線だけ
        float wet = smoothstep(-.02, .02, ink*1.4 - v.x - .12*n(vec2(v.y*14.,1.)) - .05*n(v*40.) - .1);
        vec3 blank = vec3(.86,.8,.66)*(.95+.07*n(v*120.)) - vec3(.55,.55,.5)*(1.-smoothstep(.0,.12,abs(k-.5)));
        c = mix(blank, c, wet);
        gl_FragColor = vec4(mix(c, vec3(1.3,1.3,1.2), flash), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = 50; q.userData.fx = true;
  return { q, u };
}

// 版画の海。床そのものが動く
function sea() {
  const u = { t: { value: 0 }, dark: { value: 0 }, ink: { value: 999 }, cDeep: { value: new THREE.Color() }, cMid: { value: new THREE.Color() }, cPale: { value: new THREE.Color() }, cFoam: { value: new THREE.Color() }, cFog: { value: new THREE.Color() }, mist: { value: 0 }, back: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `uniform float t; varying vec3 w; varying float h;
      void main(){ vec3 p = (modelMatrix*vec4(position,1.)).xyz;
        float wild = .35 + .95*smoothstep(58.,74.,p.x)*(1.-smoothstep(90.,100.,p.x)) + .3*smoothstep(28.,36.,p.x);
        float a = sin(p.x*.42 + p.z*.2 - t*1.5), b = sin(p.z*.55 - p.x*.17 - t*1.1), c = sin((p.x-p.z)*.95 - t*2.3);
        h = a*.55 + b*.3 + c*.15; p.y += wild*(h + .5*pow(max(a,0.),4.)); w = p;
        gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float t, dark, ink, mist, back; uniform vec3 cDeep, cMid, cPale, cFoam, cFog; varying vec3 w; varying float h;
      float n(vec2 p){ return sin(p.x)*sin(p.y); }
      void main(){
        vec2 p = w.xz*vec2(.62,.62); p.x -= t*.35;
        // 波形の列。ひとつずつの弧を重ねる
        float row = floor(p.y*1.35); vec2 q = vec2(fract(p.x*.5 + row*.5)*2.-1., fract(p.y*1.35));
        float arc = length(q*vec2(1.,1.25) - vec2(0., -.12*sin(t*1.3+row)));
        float ring = fract(arc*3.2);
        vec3 deep = cDeep, mid = cMid, pale = cPale, foam = cFoam;
        vec3 c = mix(deep, mid, smoothstep(-.6,.7,h));
        float inArc = 1.-smoothstep(.97,1.0,arc);
        c = mix(c, mix(mid,deep,.35), inArc*step(.55,ring));
        c = mix(c, pale, inArc*step(.86,ring)*.8);
        // 波頭は細い線で。白は少しだけ
        float crest = h + .07*sin(w.x*2.7 + w.z*1.3 + t) + .04*sin(w.z*5.3 - t*1.7);
        float line = 1.-smoothstep(.018,.03, abs(crest-.62));
        c = mix(c, pale, line);
        float tip = smoothstep(.9,.915, crest);
        c = mix(c, foam, tip);
        c = mix(c, deep*.55, 1.-smoothstep(.006,.016, abs(crest-.9)));
        c = mix(c, vec3(.75,.8,.86)*(line+tip+.12), dark*.7);
        // 朝霧。帯の形で刷りのこす
        float band = smoothstep(.15,.45, sin(w.x*.22 + w.z*.31 - t*.25) + .4*sin(w.z*.83 + w.x*.1));
        c = mix(c, cFog, band*mist);
        c = mix(c, cFog, smoothstep(12.,70., length(cameraPosition - w)-24.-back)*(.8+.2*mist));
        // 摺り場から色版が広がる
        float d = length(w.xz - vec2(4.,21.)) + 1.3*n(w.xz*1.7) + .5*n(w.xz*5.1);
        float sumi = max(line, max(inArc*(1.-smoothstep(.03,.07,abs(ring-.55))), inArc*smoothstep(.975,.99,arc)));
        vec3 blank = mix(vec3(.82,.76,.62)*(.96+.05*n(w.xz*23.)), vec3(.09,.09,.11), sumi*.85);
        c = mix(c, blank, smoothstep(ink-.15, ink+.15, d));
        c = mix(c, vec3(.03,.08,.22), 1.-smoothstep(.15,.6,abs(d-ink)));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.PlaneGeometry(200, 150, 240, 180); g.rotateX(-Math.PI / 2);
  const o = new THREE.Mesh(g, m); o.position.set(46, 4.4, 0); o.frustumCulled = false; o.userData.fx = true;
  return { o, u };
}

// 場所ごとの刷り色。x で混ぜる。sea は [深, 中, 淡, 白, 霞]
const START = { sky: ['#27496f', '#d9d0b4', '#efe3c4'], sea: ['#0c2149', '#164577', '#73a3b8', '#ede6cc', '#8cb2b8'], mist: 0, sun: 0, sunP: 2.3, fill: 1.3 };
const BRIDGE = { sky: ['#7d9fb8', '#d5dfd6', '#f6ecd0'], sea: ['#5f8ea6', '#8fb3bd', '#d6e2d8', '#fffaea', '#f1ead2'], mist: 0.75, sun: 1, sunP: 2.4, fill: 1.4 };
const GREAT = { sky: ['#4a3f56', '#d8bd86', '#efdfb2'], sea: ['#020d28', '#072a63', '#3f7cb4', '#f4efdd', '#c9b98e'], mist: 0, sun: 0, sunP: 2.3, fill: 1.35 };
const WIND = { sky: ['#0f4a86', '#59a6c4', '#e4eedc'], sea: ['#0a4668', '#16788c', '#8fd0c4', '#f4f4e2', '#a9d4cc'], mist: 0, sun: 0, sunP: 2.6, fill: 1.4 };
const RAIN = { sky: ['#77899c', '#b6c1c6', '#e6e3d4'], sea: ['#566d82', '#86a0b0', '#c3d2d6', '#f6f4ea', '#c4ced2'], mist: 0.3, sun: 0, sunP: 2, fill: 1.8 };
const STORM = { sky: ['#04050a', '#161c2a', '#39414e'], sea: ['#030408', '#0a0d15', '#4d586a', '#aab6c4', '#141a26'], mist: 0, sun: 0, sunP: 1.1, fill: 0.95 };
const DAWN = { sky: ['#243b72', '#e0684c', '#ffd9a2'], sea: ['#1a2a5e', '#3f568f', '#e8916c', '#ffe0c0', '#e59c80'], mist: 0.12, sun: 1, sunP: 2.5, fill: 1.35 };
const PLACES = [[4, START], [13, BRIDGE], [27, BRIDGE], [36, GREAT], [52, GREAT], [58, WIND], [64, RAIN], [71, RAIN], [78, STORM], [200, STORM]];
const tmp = new THREE.Color(), aim = new THREE.Vector3();
const camera_far = (cam, far) => { if (cam.far !== far) { cam.far = far; cam.updateProjectionMatrix(); } };
const paint = { sky: null, sea: null, cam: 0.98, last: 0, climb: 0, done: 0, plate: 1 };
// 場所ごとのカメラの高さ。大波と赤富士では低く構えて見上げる
const PITCH = [[0, 0.98], [8, 0.98], [15, 0.74], [29, 0.7], [36, 0.36], [50, 0.38], [57, 0.56], [68, 0.56], [78, 0.5], [86, 0.54], [89, 0.55], [200, 0.55]];
const pitchAt = (x) => { let i = 0; while (x > PITCH[i + 1][0]) i++; const [x0, a] = PITCH[i], [x1, b] = PITCH[i + 1]; return a + (b - a) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); };

export default {
  ground: 4,
  dust: [0.25, 0.05, '#f4efdd'],
  floor: { main: ['#ffffff', '#f6efdf'], table: ['#ffffff', '#ffffff'] },
  rail: { color: '#3a2a22', roughness: 1 },
  trim: { color: SUMI, roughness: 1 },
  skirt: 0.9,
  post: {
    uniforms: { plate: { value: 1 }, done: { value: 0 }, seal: { value: null }, bolt: { value: 0 } },
    fragmentShader: `uniform sampler2D tDiffuse, seal; uniform vec2 px; uniform float plate, done, bolt; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.99,78.23)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
      void main(){
        vec2 p = v/px, size = 1./px;
        // 結びでは、画面まるごとが紙に摺られた一枚になる
        vec2 u = (v-.5)/(1. - .13*done) + .5;
        #define S(d) texture2D(tDiffuse, u+(d)*px).rgb
        // 版のかすかなずれ。赤の版と墨の版を少しずらして重ねる
        vec3 c = S(vec2(0.)); c.r = mix(c.r, S(vec2(1.1,.5)).r, .55);
        vec2 o = vec2(.9,-.7) + (vec2(n(p*.06), n(p*.06+9.))-.5)*1.4;
        vec3 gx = S(o+vec2(1.1,0.)) - S(o-vec2(1.1,0.)), gy = S(o+vec2(0.,1.1)) - S(o-vec2(0.,1.1));
        float e = smoothstep(.16,.42, length(gx)+length(gy));
        vec3 sumi = vec3(.1,.09,.15), washi = vec3(.9,.84,.68);
        c = mix(c, sumi, e*(.5+.35*n(p*.21)));
        // 色版。右下ほど版がまだ乗っていない: 全色 → 藍と黄土 → 黄土 → 墨の下絵
        if (plate < .999) {
          float s = v.x*.82 + (1.-v.y)*.18 + .035*n(vec2(p.y*.025, 3.)) + .012*n(p*.12);
          float f1 = plate*1.62, f2 = f1-.26, f3 = f2-.26;
          float me = smoothstep(20.,44., length(p - size*.5));
          float line = max(e, smoothstep(.1,.26, length(gx)+length(gy)));
          vec3 ink = mix(washi, sumi, line*.95);
          // 黄土の版と藍の版は、少しずれて乗る
          float warm = smoothstep(.02,.3, S(vec2(7.,-5.)).r - S(vec2(7.,-5.)).b*.8);
          float body = 1.-smoothstep(.25,.72, lum(S(vec2(7.,-5.))));
          vec3 one = mix(ink, vec3(.82,.45,.2), max(warm, body*.22)*(1.-line));
          float blue = 1.-smoothstep(.12,.66, lum(S(vec2(-6.,4.))));
          vec3 two = mix(one, vec3(.09,.24,.45), blue*.85*(1.-line));
          vec3 q = c;
          q = mix(q, two, smoothstep(f3-.002, f3+.002, s)*me);
          q = mix(q, one, smoothstep(f2-.002, f2+.002, s)*me);
          q = mix(q, ink, smoothstep(f1-.002, f1+.002, s)*me);
          // 版の端の墨だまり
          float edge = min(abs(s-f1), min(abs(s-f2), abs(s-f3)));
          c = mix(q, sumi, (1.-smoothstep(.002,.006, edge))*me*.8);
          // 版の見当と色の名残りを余白に
          for (int i = 0; i < 4; i++) { vec2 d = p - vec2(size.x*.5 + float(i)*34. - 51., 24.); float r = length(d); if (r < 14.) c = i==0 ? sumi : i==1 ? vec3(.82,.45,.2) : i==2 ? vec3(.09,.24,.45) : vec3(.72,.2,.14); if (r > 11. && r < 14.) c = washi; }
        }
        // 紙の目と、刷りむら
        float fib = n(p*vec2(.55,.09)) + n(p*vec2(.08,.6)) - 1.;
        c *= 1. + fib*.07 + (n(p*.7)-.5)*.09 + (n(p*.018)-.5)*.07;
        c = mix(c, vec3(.94,.9,.79), .035);
        // 稲妻は版の上に、白抜きで折れ線を摺る
        if (bolt > 0.) {
          float y = (1.-v.y)*14., k = floor(y), a = mix(n(vec2(k*7.3, bolt*31.)), n(vec2((k+1.)*7.3, bolt*31.)), fract(y));
          float x = size.x*(.2 + .12*fract(bolt*5.)) + (a-.5)*size.x*.14 + (1.-v.y)*size.x*.12;
          float d = abs(p.x - x), w = mix(9., 1.5, clamp((1.-v.y)/.6, 0., 1.)), on = step(.42, v.y);
          c = mix(c, c*1.25 + .09, smoothstep(.45, 1., v.y)*.8);
          c = mix(c, vec3(.55,.62,.85), (1.-smoothstep(w, w*5., d))*on*.45);
          c = mix(c, sumi, (1.-smoothstep(w+2., w+3.5, d))*on);
          c = mix(c, vec3(1.,.97,.82), (1.-smoothstep(w-.8, w+.8, d))*on);
        }
        // 上端の一文字ぼかし
        c *= mix(vec3(1.), vec3(.3,.42,.72), smoothstep(.82,1.,u.y)*(.85+.3*n(vec2(p.x*.02,p.y*.3))));
        // 余白と匡郭
        vec2 q = min(u, 1.-u)*size*(1.-.13*done); float m = min(q.x,q.y);
        float wide = 7.;
        if (m < wide) c = vec3(.92,.87,.73)*(.96+n(p*.5)*.07);
        else if (m < wide+2.+done*2.) c = vec3(.13,.11,.16);
        // 朱の印が押される
        if (done > .55) {
          float k = clamp((done-.55)/.35, 0., 1.), big = size.y*.21*(1.+(1.-k)*.7);
          vec2 d = (p - vec2(size.x - size.y*.2, size.y*.2))/big + .5;
          if (d.x > 0. && d.x < 1. && d.y > 0. && d.y < 1.) {
            vec4 s = texture2D(seal, d);
            c = mix(c, s.rgb, s.a*k*(.88+.12*n(p*.35)));
          }
        }
        gl_FragColor = vec4(c,1.);
      }`,
  },
  mat(k) {
    if (k === 'main') return skin('washi', (g, s, r) => {
      g.fillStyle = KAMI; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,110,60,${0.03 + r() * 0.05})`; const x = r() * s, y = r() * s; wrap(g, s, x, y, () => { g.beginPath(); g.ellipse(0, 0, 20 + i, 10 + i / 2, i, 0, TAU); g.fill(); }); }
      grain(g, s, r, 1500, 0.11);
    });
    if (k === 'vine' || k === 'storm') return skin('planks', (g, s, r) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = ['#8a6440', '#7a5636', '#946c45'][i % 3]; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = SUMI; g.fillRect(i * s / 8, 0, 4, s); }
      g.strokeStyle = 'rgba(40,20,10,.5)'; for (let i = 0; i < 220; i++) { const x = r() * s, y = r() * s; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 6, y + 30, x - 6, y + 50, x + 2, y + 80 + r() * 60); g.stroke(); }
      grain(g, s, r, 500);
    });
    if (k === 'slide') return skin('slide', (g, s, r) => {
      const f = g.createLinearGradient(0, 0, 0, s); f.addColorStop(0, KAMI); f.addColorStop(0.5, AI2); f.addColorStop(1, KAMI); g.fillStyle = f; g.fillRect(0, 0, s, s);
      g.strokeStyle = FOAM; for (let i = 0; i < 9; i++) { g.lineWidth = 3 + (i % 3) * 3; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, s * 0.3 + i * 26 + Math.sin(x / s * TAU * 2 + i) * 9); g.stroke(); }
      grain(g, s, r);
    });
    if (k === 'great') return skin('wavetop', (g, s, r) => {
      g.fillStyle = AI2; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 16; i++) {
        const y = i * s / 16 + 16; g.strokeStyle = ['#17447a', AI3, AI, FOAM][i % 4]; g.lineWidth = [16, 9, 12, 3][i % 4];
        g.beginPath(); for (let x = 0; x <= s; x += 6) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + i * 0.5) * 17 + Math.abs(Math.sin(x / s * TAU * 6 + i)) * -6); g.stroke();
      }
      for (let i = 0; i < 11; i++) claw(g, (i + 0.5) * s / 11, s * 0.53 + (r() - 0.5) * 24, -0.5 - r() * 0.7, 20 + r() * 10, r);
    });
    if (k === 'fuji') return skin('yuki', (g, s, r) => {
      g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, s, s);
      // 道の中ほどは v=0、縁は ±0.36 あたり
      for (let i = 0; i < 26; i++) { const y = (r() - 0.5) * s * 0.66, x = r() * s; g.fillStyle = ['#b9c9dc', '#f3c9b4', '#d6dfe8'][i % 3]; wrap(g, s, x, y, () => { g.beginPath(); g.ellipse(0, 0, 60 + r() * 110, 4 + r() * 8, 0, 0, TAU); g.fill(); }); }
      for (const d of [-1, 1]) {
        const y = d > 0 ? s * 0.31 : s * 0.69;
        g.fillStyle = '#c8452c'; g.beginPath(); g.moveTo(0, y + d * s * 0.12); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + d * (x % 64 ? -22 : 6)); g.lineTo(s, y + d * s * 0.12); g.fill();
        g.strokeStyle = SUMI; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + d * (x % 64 ? -22 : 6)); g.stroke();
      }
      grain(g, s, r, 800, 0.07);
    });
    return skin('seigaiha', (g, s) => scales(g, s, 64, [AI, AI3, AI2, FOAM], SUMI));
  },
  side(k) {
    if (k === 'fuji') return once('akahada', () => toon({ color: '#8c2e22', side: THREE.DoubleSide }));
    if (k === 'main') return skin('hangi', (g, s, r) => {
      g.fillStyle = '#7b4b2a'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 70; i++) { g.strokeStyle = i % 3 ? 'rgba(50,25,10,.6)' : 'rgba(230,180,120,.4)'; g.lineWidth = 1 + r() * 4; const y = r() * s; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU + i) * 6); g.stroke(); }
      grain(g, s, r, 500);
    });
    return skin('under', (g, s) => scales(g, s, 48, ['#0f2d55', AI2, '#153f72'], SUMI));
  },
  thick: 0.28,
  jelly({ w, h, d }) {
    // 藍の水に白い泡の爪が立つ
    const paintG = (g, c) => { const n = g.attributes.position.count, v = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const G = [paintG(new THREE.BoxGeometry(w, h * 0.7, d).translate(0, -0.15, 0), AI2)];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (i === 0 || j === 0 || i === 6 || j === 6) G.push(paintG(new THREE.SphereGeometry(0.22 + ((i * 5 + j * 3) % 4) * 0.05, 10, 8).translate((i / 6 - 0.5) * (w - 0.3), h * 0.2, (j / 6 - 0.5) * (d - 0.3)), FOAM));
    for (let i = 0; i < 9; i++) G.push(paintG(new THREE.TorusGeometry(0.34, 0.09, 6, 20, 4.4).rotateX(-Math.PI / 2).rotateY(i * 0.7).translate((i % 3 - 1) * 0.85, h * 0.2 + 0.1, (Math.floor(i / 3) - 1) * 0.85), FOAM));
    return mesh(mergeGeometries(G), once('awa', () => toon({ color: '#ffffff', vertexColors: true })));
  },
  float(f, kit) {
    // 泡がほどけた千鳥が、風に乗って輪を描く
    const n = f.v < 0 ? 46 : 22, shape = new THREE.Shape();
    shape.moveTo(0.3, 0); shape.quadraticCurveTo(0, 0.06, -0.12, 0.3); shape.quadraticCurveTo(-0.06, 0.04, -0.2, 0); shape.quadraticCurveTo(-0.06, -0.04, -0.12, -0.3); shape.quadraticCurveTo(0, -0.06, 0.3, 0);
    const g = new THREE.ShapeGeometry(shape, 6).rotateX(-Math.PI / 2).scale(1.9, 1, 1.7), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: f.v < 0 ? FOAM : '#e9dcb6', side: THREE.DoubleSide }), n), o = new THREE.Object3D(), r = rng(n);
    const seeds = Array.from({ length: n }, () => [r() * TAU, r(), 0.6 + r() * 0.8, r()]);
    im.frustumCulled = false; im.userData.fx = true;
    kit.anim.push((t) => {
      seeds.forEach(([a, k, sp, q], i) => {
        const y = (k + t * (f.v < 0 ? 0.09 : -0.05) * sp + 1000) % 1, R = 0.55 + q * 0.5, an = a + t * sp * 0.9;
        o.position.set(f.x + f.w / 2 + Math.cos(an) * f.w / 2 * R, f.y1 + y * (f.y0 - f.y1), f.z + f.d / 2 + Math.sin(an) * f.d / 2 * R);
        o.rotation.set(0, -an - Math.PI / 2, 0); o.scale.set(1, 1, 0.5 + 0.6 * Math.abs(Math.sin(t * 9 * sp + a))); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    });
    // 墨の縁取り
    const ink = new THREE.InstancedMesh(g.clone().scale(1.3, 1, 1.22).translate(-0.04, -0.03, 0), new THREE.MeshBasicMaterial({ color: SUMI, side: THREE.DoubleSide }), n);
    ink.instanceMatrix = im.instanceMatrix; ink.frustumCulled = false; ink.userData.fx = true;
    const birds = new THREE.Group(); birds.add(ink, im);
    return birds;
  },
  mover(m, kit) {
    const o = new THREE.Group();
    if (m.skin === 'baren') {
      const spin = new THREE.Group(), leaf = skin('bamboo', (g, s, r) => { g.fillStyle = '#c9a15a'; g.fillRect(0, 0, s, s); g.strokeStyle = '#6d4a22'; g.lineWidth = 6; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + s / 2, s); g.stroke(); } grain(g, s, r); }, 256);
      spin.add(box(m.len * 2, 0.32, 0.22, leaf));
      for (const s of [-1, 1]) { const pad = cyl(0.42, 0.42, 0.22, leaf, 28); pad.position.x = s * m.len; const knot = mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 24), flat(SUMI)); knot.rotation.x = Math.PI / 2; knot.position.set(s * m.len, 0.14, 0); spin.add(pad, knot); }
      spin.add(cyl(0.2, 0.3, 0.75, flat(BENI), 20));
      o.add(spin); at(o, m.x, m.y + 0.3, m.z); kit.anim.push(() => { spin.rotation.y = m.yaw; });
      return o;
    }
    if (m.skin === 'dish') {
      const pts = [[0, 0], [m.r * 0.6, 0], [m.r * 1.05, m.tall * 0.6], [m.r * 0.92, m.tall * 0.62], [m.r * 0.6, m.tall * 0.3], [0, m.tall * 0.3]].map(([a, b]) => new THREE.Vector2(a, b));
      o.add(mesh(new THREE.LatheGeometry(pts, 28), flat(FOAM)));
      const ink = mesh(new THREE.CircleGeometry(m.r * 0.72, 28).rotateX(-Math.PI / 2), flat([AI, BENI, KI][Math.round(m.x) % 3]), false); ink.position.y = m.tall * 0.42; o.add(ink);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; at(o, m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
      return o;
    }
    if (m.skin === 'hoop') {
      // 2本の杭が同じ動きをする。輪は片方の杭から描く
      if (m.a[2] > 20) return o;
      const wood = skin('oke', (g, s, r) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#c6955a' : '#b3814a'; g.fillRect(i * s / 16, 0, s / 16, s); g.fillStyle = '#4a2c16'; g.fillRect(i * s / 16, 0, 3, s); } grain(g, s, r); }, 256);
      const roll = new THREE.Group(), R = 1.25, ring = mesh(new THREE.CylinderGeometry(R, R, 0.62, 48, 1, true), once('okeIn', () => toon({ map: wood.map, side: THREE.DoubleSide })));
      ring.rotation.z = Math.PI / 2; roll.add(ring);
      for (const x of [-0.28, 0.28]) { const t = mesh(new THREE.TorusGeometry(R + 0.03, 0.075, 8, 56), flat(SUMI)); t.rotation.y = Math.PI / 2; t.position.x = x; roll.add(t); }
      o.add(roll); roll.position.y = R - 0.18;
      kit.anim.push(() => { at(o, m.px, m.py, m.pz + 1.05); roll.rotation.x = (m.pz + 1.05) / R; });
      return o;
    }
    if (m.type === 'disc') {
      const top = skin('tubend', (g, s, r) => {
        g.fillStyle = '#c59258'; g.fillRect(0, 0, s, s); g.fillStyle = '#4a2c16'; for (let i = 1; i < 8; i++) g.fillRect(i * s / 8, 0, 4, s);
        g.translate(s / 2, s / 2); for (const [R, w, c] of [[0.46, 26, SUMI], [0.34, 8, AI], [0.12, 30, AI]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, s * R, 0, TAU); g.stroke(); }
        g.strokeStyle = BENI; g.lineWidth = 14; for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.arc(0, -s * 0.2, s * 0.09, 0, Math.PI * 1.4); g.stroke(); }
        grain(g, s, r);
      });
      const d = mesh(new THREE.CylinderGeometry(m.r, m.r * 0.9, 1.3, 48), [flat('#8a5a32'), top, top]); d.position.y = -0.652; o.add(d);
      for (const y of [-0.3, -1]) { const t = mesh(new THREE.TorusGeometry(m.r * 0.97, 0.08, 8, 56), flat(SUMI)); t.rotation.x = Math.PI / 2; t.position.y = y; o.add(t); }
      at(o, m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
      return o;
    }
    if (m.skin === 'barrel') {
      const b = new THREE.Group(), body = mesh(new THREE.LatheGeometry([[0, 0], [0.82, 0], [1, 0.5], [0.82, 1], [0, 1]].map(([a, y]) => new THREE.Vector2(a * m.r * 1.15, y * m.tall)), 24), skin('komo', (g, s, r) => {
        g.fillStyle = KI; g.fillRect(0, 0, s, s); g.fillStyle = AI; g.fillRect(0, s * 0.3, s, s * 0.4); g.strokeStyle = FOAM; g.lineWidth = 8; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * s / 8 + 20, s * 0.55, 22, Math.PI, TAU); g.stroke(); } g.fillStyle = SUMI; for (const y of [0.12, 0.26, 0.74, 0.88]) g.fillRect(0, s * y, s, 10); grain(g, s, r);
      }, 256));
      b.add(body); o.add(b);
      kit.anim.push((t) => { at(o, m.px, m.py, m.pz); b.rotation.z = Math.sin(t * 2.3 + m.a[0]) * 0.08; });
      return o;
    }
    if (m.skin === 'tako') {
      const deck = mesh(new THREE.BoxGeometry(m.hw * 2, 0.14, m.hd * 2), skin('takoita', (g, s, r) => { g.fillStyle = KAMI; g.fillRect(0, 0, s, s); g.strokeStyle = BENI; g.lineWidth = 36; g.strokeRect(18, 18, s - 36, s - 36); g.fillStyle = BENI; g.beginPath(); g.arc(s / 2, s / 2, s * 0.18, 0, TAU); g.fill(); grain(g, s, r); }));
      deck.position.y = -0.07; o.add(deck);
      const face = sheetTex('takoe', 512, (g, s, r) => {
        g.fillStyle = FOAM; g.fillRect(0, 0, s, s); g.fillStyle = BENI; g.beginPath(); g.arc(s * 0.5, s * 0.4, s * 0.27, 0, TAU); g.fill();
        g.save(); g.translate(0, s * 0.56); scales(g, s, 56, [AI, FOAM, AI2, AI3], SUMI); g.restore();
        g.strokeStyle = SUMI; g.lineWidth = 26; g.strokeRect(0, 0, s, s); g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.moveTo(s, 0); g.lineTo(0, s); g.stroke(); grain(g, s, r);
      });
      const kite = new THREE.Group(), leaf = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3), new THREE.MeshBasicMaterial({ map: face, side: THREE.DoubleSide }));
      kite.add(leaf);
      const tails = [-1.2, 1.2].map((q) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 3.4, 1, 16).translate(0, -1.7, 0), new THREE.MeshBasicMaterial({ color: q < 0 ? BENI : AI, side: THREE.DoubleSide })); l.position.set(q * 0.8, -1.45, 0); kite.add(l); return l; });
      kite.rotation.y = YAW; at(kite, -1.7, 3.3, -1.7); o.add(kite);
      const strings = [];
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) strings.push(new THREE.Vector3(x * m.hw, 0, z * m.hd), new THREE.Vector3(-1.7 + (x - z) * 0.9, 2.4, -1.7 + (z - x) * 0.9));
      o.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(strings), new THREE.LineBasicMaterial({ color: SUMI })));
      const base = tails[0].geometry.attributes.position.array.slice();
      kit.anim.push((t) => {
        at(o, m.px, m.py, m.pz); kite.rotation.z = Math.sin(t * 2.1) * 0.08;
        tails.forEach((l, i) => { const p = l.geometry.attributes.position; for (let n = 0; n < p.count; n++) p.setX(n, base[n * 3] + Math.sin(t * 5 + base[n * 3 + 1] * 2 + i) * 0.1 * -base[n * 3 + 1]); p.needsUpdate = true; });
      });
      return o;
    }
    if (m.skin === 'boat') {
      // 押送船。舳先は進む向き(東)
      const hull = skin('hull', (g, s, r) => { g.fillStyle = '#d9b06a'; g.fillRect(0, 0, s, s); g.fillStyle = SUMI; for (let i = 0; i < 5; i++) g.fillRect(0, i * s / 5, s, 6); g.fillStyle = BENI; g.fillRect(0, s * 0.2, s, s * 0.1); grain(g, s, r); }, 256);
      const floor = mesh(new THREE.BoxGeometry(m.hw * 2, 0.14, m.hd * 2), hull); floor.position.y = -0.07; o.add(floor);
      const outline = [[-m.hw - 0.9, m.hd * 0.75], [m.hw, m.hd + 0.18], [m.hw + 2, 0], [m.hw, -m.hd - 0.18], [-m.hw - 0.9, -m.hd * 0.75]];
      const P = [], U = [], I = [];
      for (let i = 0; i <= outline.length; i++) {
        const [x, z] = outline[i % outline.length], bow = i % outline.length === 2, stern = i % outline.length === 0 || i % outline.length === 4;
        P.push(x * 0.86, -0.75, z * 0.6, x, bow ? 1.15 : stern ? 0.4 : 0.22, z); U.push(i * 0.8, 0, i * 0.8, 1);
        if (i) { const a = (i - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      o.add(mesh(g, once('hullIn', () => toon({ map: hull.map, side: THREE.DoubleSide }))));
      const oars = [];
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const man = new THREE.Group(), body = cyl(0.12, 0.2, 0.42, flat(AI), 10), head = mesh(new THREE.SphereGeometry(0.14, 12, 10), flat('#e8c49a')), band = mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 16), flat(FOAM));
        body.position.y = 0.21; head.position.y = 0.55; band.position.y = 0.6; band.rotation.x = Math.PI / 2; man.add(body, head, band);
        const oar = cyl(0.035, 0.035, 1.7, flat('#7a5230'), 8); oar.position.set(0, 0.1, s * 0.6); oar.rotation.x = s * 1.1; man.add(oar);
        at(man, -0.9 + i * 0.9, 0.05, s * (m.hd + 0.16)); o.add(man); oars.push(man);
      }
      kit.anim.push((t) => { at(o, m.px, m.py, m.pz); oars.forEach((q, i) => { q.rotation.z = m.going ? Math.sin(t * 6 + (i % 3) * 0.3) * 0.35 : Math.sin(t * 1.5 + i) * 0.06; }); });
      return o;
    }
    return null;
  },
  goal(G) {
    // 頂の盃
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const cup = mesh(new THREE.LatheGeometry([[0, 0.02], [0.75, 0.02], [1.15, 0.2], [1.22, 0.22], [1.12, 0.1], [0.7, -0.06], [0, -0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 48), once('cup', () => toon({ color: BENI, side: THREE.DoubleSide })));
    const rim = mesh(new THREE.TorusGeometry(1.2, 0.035, 8, 64), flat(KI)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.22;
    o.add(cup, rim); at(o, cx, G.h + 0.04, cz); return o;
  },
  check(c, i, kit) {
    // 杭に下げた小さな幟。通ると紅に染まる
    const o = new THREE.Group(), cloth = toon({ color: FOAM, side: THREE.DoubleSide });
    const x = c.x + 0.15, z = c.z + 0.15;
    const pole = cyl(0.04, 0.04, 1.8, flat('#3a2a22'), 8); at(pole, x, c.h + 0.9, z);
    const flag = mesh(new THREE.PlaneGeometry(0.62, 0.9, 6, 1), cloth); flag.rotation.y = YAW; at(flag, x + 0.23, c.h + 1.28, z - 0.23);
    o.add(pole, flag);
    const base = flag.geometry.attributes.position.array.slice(), red = new THREE.Color(BENI), white = new THREE.Color(FOAM);
    kit.anim.push((t, w) => {
      cloth.color.copy(w.checkIndex >= i ? red : white);
      const p = flag.geometry.attributes.position; for (let n = 0; n < p.count; n++) p.setZ(n, Math.sin(t * 4 + base[n * 3] * 6 + i) * 0.08 * (base[n * 3] + 0.31)); p.needsUpdate = true;
    });
    return o;
  },
  sky(g, W, H) { g.fillStyle = '#d9d0b4'; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { group, base, anim, world, r } = kit;
    const sky = skyQuad(); base.add(sky.q); paint.sky = sky.u;
    const water = sea(); paint.sea = water.u; base.add(water.o); anim.push((t) => { water.u.t.value = t; sky.u.t.value = t; });
    this.post.uniforms.seal.value = sealTex();

    // 版木と摺りの道具
    const hangi = this.side('main');
    const block = mesh(new THREE.BoxGeometry(9.6, 1.6, 11.6), hangi); at(block, 4, 12.2, 21); base.add(block);
    for (const [x, z] of [[0.4, 16.4], [7.6, 16.4], [0.4, 25.6], [7.6, 25.6]]) { const l = cyl(0.3, 0.36, 9, hangi, 12); at(l, x, 7.5, z); base.add(l); }
    for (let i = 0; i < 5; i++) { const brush = new THREE.Group(), h = cyl(0.07, 0.09, 1.7, flat(['#7a4a22', '#2a1c14', '#9c6a30'][i % 3]), 10), tip = mesh(new THREE.ConeGeometry(0.16, 0.6, 12), flat([AI, BENI, SUMI, AI2, KI][i])); h.rotation.z = Math.PI / 2; tip.rotation.z = -Math.PI / 2; tip.position.x = 1.1; brush.add(h, tip); at(brush, 1 + i * 0.25, 14.12, 15.45 - i * 0.02); brush.rotation.y = 0.5 + i * 0.28; base.add(brush); }

    // 版: 玉が通った所に波が摺り上がる
    const S = 64, art = document.createElement('canvas'); art.width = 8 * S; art.height = 10 * S;
    const print = document.createElement('canvas'); print.width = art.width; print.height = art.height;
    {
      const g = art.getContext('2d'), rr = rng(8);
      scales(g, 700, 44, [AI, FOAM, AI2, AI3], AI);
      g.save(); g.translate(20, 90); greatWave(g, 500, rr, false); g.restore();
      g.fillStyle = BENI; g.beginPath(); g.arc(410, 95, 44, 0, TAU); g.fill();
      grain(g, 640, rr, 900, 0.12);
    }
    const pg = print.getContext('2d'), tex = new THREE.CanvasTexture(print); tex.colorSpace = THREE.SRGBColorSpace;
    const guide = () => { pg.clearRect(0, 0, print.width, print.height); pg.globalAlpha = 0.13; pg.drawImage(art, 0, 0); pg.globalAlpha = 1; pg.strokeStyle = SUMI; pg.lineWidth = 6; pg.strokeRect(20, 20, print.width - 40, print.height - 40); tex.needsUpdate = true; };
    guide();
    const sheet = mesh(new THREE.PlaneGeometry(8, 10).rotateX(-Math.PI / 2), toon({ map: tex, transparent: true, depthWrite: false }), false); at(sheet, 4, 14.008, 21); base.add(sheet);
    let last = null, dirty = 0, clock = 0;
    anim.push((t, w) => {
      const b = w.ball;
      if (w.t < clock - 0.5) guide();
      clock = w.t;
      if (b.ground && b.x > -0.2 && b.x < 8.2 && b.z > 15.8 && b.z < 26.2 && Math.abs(b.y - 14.3) < 0.2 && (!last || Math.hypot(b.x - last[0], b.z - last[1]) > 0.12)) {
        last = [b.x, b.z];
        pg.save(); pg.beginPath();
        for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = 44 + rng(i + Math.round(b.x * 40))() * 26; pg.arc(b.x * S + Math.cos(a) * 16, (b.z - 16) * S + Math.sin(a) * 16, q * 0.7, 0, TAU); }
        pg.clip(); pg.drawImage(art, 0, 0); pg.restore(); dirty++;
      }
      if (dirty > 2) { tex.needsUpdate = true; dirty = 0; }
    });

    // 桟橋の杭と太鼓橋
    const piles = [];
    for (let x = 13.5; x <= 20.5; x += 1.75) for (const z of [19.2, 21.8]) piles.push(new THREE.CylinderGeometry(0.17, 0.2, 7, 10).translate(x, 6.3, z));
    for (let x = 27.4; x <= 30.6; x += 1.5) for (const z of [19.3, 21.7]) piles.push(new THREE.CylinderGeometry(0.17, 0.2, 7, 10).translate(x, 6.2, z));
    for (let x = 57; x <= 57.1; x += 1) for (const z of [19.3, 21.7]) piles.push(new THREE.CylinderGeometry(0.2, 0.24, 6, 10).translate(x - 1, 5, z));
    for (let x = 73; x <= 92; x += 3.6) for (const z of x > 88 ? [13.4, 16.6] : [13.8, 16.2]) if (x < 76 || x > 88) piles.push(new THREE.CylinderGeometry(0.19, 0.22, 7, 10).translate(x, 3.4, z));
    base.add(mesh(mergeGeometries(piles), flat('#4a3326')));
    // 橋は道の奥に架かる
    const bridge = new THREE.Group(), deck = [], posts = [], rails = [], arc = (s) => 3.3 * Math.sin(Math.PI * s);
    for (let i = 0; i <= 28; i++) {
      const s = i / 28, x = 10 + 17 * s, y = 10.2 + arc(s), a = Math.atan(3.3 * Math.PI / 17 * Math.cos(Math.PI * s));
      deck.push(new THREE.BoxGeometry(0.66, 0.24, 2).rotateZ(a).translate(x, y, 14.6));
      if (i % 4 === 0) { posts.push(new THREE.CylinderGeometry(0.09, 0.09, 1, 8).translate(x, y + 0.6, 15.5), new THREE.SphereGeometry(0.15, 10, 8).translate(x, y + 1.16, 15.5)); }
      if (i < 28) { const x2 = x + 17 / 28, y2 = 10.2 + arc((i + 1) / 28); for (const h of [0.55, 0.95]) rails.push(new THREE.BoxGeometry(Math.hypot(x2 - x, y2 - y), 0.1, 0.1).rotateZ(Math.atan2(y2 - y, x2 - x)).translate((x + x2) / 2, (y + y2) / 2 + h, 15.5)); }
    }
    for (const x of [13, 18.5, 24]) posts.push(new THREE.CylinderGeometry(0.26, 0.32, 9, 10).translate(x, 6.5 + arc((x - 10) / 17) * 0.5, 14.2));
    bridge.add(mesh(mergeGeometries(deck), this.side('main')), mesh(mergeGeometries(posts), flat(BENI)), mesh(mergeGeometries(rails), flat(BENI))); base.add(bridge);
    // 橋を渡る旅人の笠
    const walkers = [];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Group(), body = mesh(new THREE.ConeGeometry(0.3, 0.8, 10), flat([AI, MATSU, '#7a4a6a', KI][i])), hat = mesh(new THREE.ConeGeometry(0.36, 0.2, 16), flat('#d8b56a'));
      body.position.y = 0.4; hat.position.y = 0.92; p.add(body, hat); base.add(p); walkers.push(p);
    }
    anim.push((t) => walkers.forEach((p, i) => { const s = (t * 0.028 + i * 0.27) % 1; at(p, 10 + 17 * s, 10.35 + arc(s) + Math.abs(Math.sin(t * 7 + i)) * 0.06, 14.7); }));
    // 川面に立つ岸の松
    // 葉は上から見た向きに刷る
    const planar = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.45, p.getZ(i) * 0.45); return g; };
    const pine = (x, y, z, h, stone = true) => {
      const g = new THREE.Group(), trunk = [], crown = [], c = new THREE.CatmullRomCurve3([[0, 0, 0], [0.3, h * 0.35, 0], [-0.2, h * 0.7, 0.2], [0.6, h, 0.1]].map((p) => new THREE.Vector3(...p)));
      trunk.push(new THREE.TubeGeometry(c, 16, 0.2, 8));
      for (const [k, dx, w] of [[0.55, -0.9, 1.1], [0.75, 1.1, 1.0], [0.92, -0.5, 1.2], [1, 0.7, 0.9]]) crown.push(new THREE.SphereGeometry(w, 16, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.42, 1).translate(c.getPoint(k).x + dx, h * k, 0.1));
      g.add(mesh(mergeGeometries(trunk), flat('#5a3a28')), new THREE.Mesh(planar(mergeGeometries(crown)), once('needles', () => { const t = canvasTex(256, (q) => {
        const rr = rng(31), f = q.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, '#8fb06a'); f.addColorStop(0.55, '#4c8060'); f.addColorStop(1, '#1f4a44'); q.fillStyle = f; q.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 150; i++) { const px = rr() * 256, py = 20 + rr() * 236; q.strokeStyle = i % 3 ? '#173a34' : '#c3d494'; q.lineWidth = 2.5; for (let k = -3; k <= 3; k++) { q.beginPath(); q.moveTo(px, py); q.lineTo(px + k * 6, py - 16 + Math.abs(k) * 2); q.stroke(); } }
        }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: t }); })));
      at(g, x, y, z); base.add(g);
      const tall = y - 4.2, crag = new THREE.CylinderGeometry(0.55, 1.9, tall, 7, 4), CP = crag.attributes.position;
      for (let i = 0; i < CP.count; i++) { const q = 1 + 0.28 * Math.sin(CP.getX(i) * 4.1 + CP.getZ(i) * 3.3 + CP.getY(i) * 2.7); CP.setX(i, CP.getX(i) * q); CP.setZ(i, CP.getZ(i) * q); }
      crag.computeVertexNormals();
      const rock = mesh(crag, skin('iwa', (q, s, rr) => { q.fillStyle = '#4c4a46'; q.fillRect(0, 0, s, s); for (let i = 0; i < 70; i++) { q.fillStyle = ['#2c2e38', '#77705c', '#3a3f4c'][i % 3]; const a = rr() * s, b = rr() * s; q.beginPath(); q.moveTo(a, b); q.lineTo(a + 4 + rr() * 14, b + 30 + rr() * 90); q.lineTo(a - 3 - rr() * 14, b + 20 + rr() * 60); q.fill(); } grain(q, s, rr); }, 256));
      at(rock, x, y - tall / 2, z); if (stone) base.add(rock);
    };
    pine(11.5, 9.4, 25.5, 4); pine(28.5, 8, 14.5, 4.6); pine(-3, 10, 24, 5); pine(72.5, 6.4, 10.5, 4, false);
    // 裾の松原
    for (const [x, y, z, h] of [[87.4, 10, -13.8, 3], [91.2, 10, -15.2, 3.8], [93.8, 10, -14.2, 3], [85.6, 9.6, -12.6, 2.4], [89, 10, -16.4, 2.6], [95.6, 10, -15.6, 2.4], [93.6, 8.6, -4.6, 1.8], [95.4, 9, -7, 1.5], [87, 7.6, -2, 2]]) pine(x, y, z, h, false);

    // 桶の輪の向こうの小さな富士と、遠くの舟
    const far = card(sheetTex('small', 512, (g, s, rr) => { redFuji(g, s, rr); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(70,110,150,.72)'; g.fillRect(0, 0, s, s); }), 8, 4.2); at(far, 6, 9, 6); base.add(far);
    const skiff = new THREE.PlaneGeometry(1, 1);
    for (const [x, y, z, s] of [[24, 5.2, 8, 2.6], [46, 5.4, 34, 2.2], [66, 5.6, 2, 3], [-6, 5, 12, 2.4]]) {
      const b = new THREE.Group(), hull = mesh(new THREE.CylinderGeometry(0.5, 0.25, s, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), flat('#8a6440')), sail = new THREE.Mesh(skiff, once('sail', () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(256, (q) => {
        q.fillStyle = FOAM; q.fillRect(0, 0, 256, 256); q.fillStyle = AI; q.fillRect(0, 70, 256, 44); q.strokeStyle = SUMI; q.lineWidth = 3; for (let i = 1; i < 5; i++) { q.beginPath(); q.moveTo(i * 51, 0); q.lineTo(i * 51 - 4, 256); q.stroke(); } q.lineWidth = 12; q.strokeRect(0, 0, 256, 256);
      }) })));
      hull.rotation.x = Math.PI / 2; sail.scale.set(s * 0.55, s * 0.7, 1); sail.position.y = s * 0.45; sail.rotation.y = YAW; b.add(hull, sail); at(b, x, y, z); base.add(b);
      anim.push((t) => { b.position.y = y + Math.sin(t * 1.4 + x) * 0.25; b.rotation.z = Math.sin(t * 1.1 + z) * 0.08; });
    }

    // 大波。玉を追って起き上がる
    const tide = world.level.sheets.find((s) => s.tide).tide;
    const front = sheetTex('waveA', 1024, (g, s, rr) => greatWave(g, s, rr, false)), back = sheetTex('waveB', 1024, (g, s, rr) => greatWave(g, s, rr, true));
    const layers = [billow(back, 17, 12), billow(front, 21, 15), card(front, 6, 4)];
    for (const l of layers) base.add(l);
    let shown = 0, prev = 0;
    anim.push((t, w) => {
      const dt = Math.min(0.1, Math.max(0, t - prev)); prev = t;
      shown += ((tide.on && tide.rise > 0.02 ? 1 : 0) - shown) * Math.min(1, dt * 1.6);
      const k = tide.on ? Math.max(shown * 0.9, tide.rise) : 0, idle = 1 - k;
      const cx = tide.on ? tide.cx : 34, sway = Math.sin(t * 1.7) * 0.25;
      // 起きる前は沖に低く寄せている
      const put = (l, dx, y, z, sy, roll) => { at(l, cx + dx, y, z); l.scale.set(1, sy, 1); l.rotation.set(0, YAW, roll, 'YXZ'); };
      put(layers[1], -5.5 - idle * 2, 3.6 + 7 * k + sway, 16.5 - idle * 5, 0.35 + 0.65 * k, Math.sin(t * 1.3) * 0.02 - 0.04 * k);
      put(layers[0], -13 - idle * 2, 3.8 + 4.4 * k - sway, 13 - idle * 4, 0.4 + 0.6 * k, 0.02);
      put(layers[2], -2, 3.6 + 1.8 * k + sway * 1.4, 26.5, 1, 0); layers[2].visible = k > 0.05;
      // 通り過ぎた波は伏せると板に見えるので消す
      const near = w.ball.x > 27 && w.ball.x < 59; layers[0].visible = layers[1].visible = near && k > 0.15; layers[2].visible &&= near;
    });

    // 波の胴。床の高さに合わせて海まで垂らす
    const ribbon = world.level.sheets.find((s) => s.tide), N = 72;
    const bodyTex = sheetTex('body', 512, (g, s, rr) => {
      const f = g.createLinearGradient(0, 0, 0, s); f.addColorStop(0, AI2); f.addColorStop(0.5, AI); f.addColorStop(1, '#0b2142'); g.fillStyle = f; g.fillRect(0, 0, s, s);
      // 巻きこむ筋。左右がつながるように一枚ずれた分も描く
      for (const o of [-s, 0, s]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x = o + i * s / 4;
        g.strokeStyle = [FOAM, '#0c2a55', AI3, '#1b4c80'][j]; g.lineWidth = [5, 18, 9, 14][j];
        g.beginPath(); g.moveTo(x + j * 7, 60 + j * 36); g.bezierCurveTo(x + 120 + j * 5, 90 + j * 30, x + 170 - j * 6, 300 + j * 30, x + 80 - j * 12, 390 + j * 40); g.stroke();
      }
      for (let i = 0; i < 60; i++) { g.fillStyle = FOAM; g.beginPath(); g.arc(rr() * s, 60 + rr() * 300, 2 + rr() * 5, 0, TAU); g.fill(); }
      for (let i = 0; i < 9; i++) claw(g, (i + 0.5) * s / 9, 40, 0.9 + rr() * 0.6, 30 + rr() * 14, rr);
      g.fillStyle = FOAM; g.fillRect(0, 0, s, 34);
    });
    bodyTex.wrapS = THREE.RepeatWrapping;
    const bodyM = new THREE.MeshBasicMaterial({ map: bodyTex, side: THREE.DoubleSide });
    const skirtGeos = [-1, 1].map((side) => {
      const P = new Float32Array((N + 1) * 6), U = [], I = [];
      for (let i = 0; i <= N; i++) { U.push(i / N * 3, 1, i / N * 3, 0); if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      const m = new THREE.Mesh(g, bodyM); m.frustumCulled = false; base.add(m); return { g, side };
    });
    anim.push((t, w) => {
      for (const { g, side } of skirtGeos) {
        const p = g.attributes.position;
        for (let i = 0; i <= N; i++) {
          const u = i / N, x = 30.8 + 24.2 * u, y = 10.42 - 2.24 * u + (ribbon.move ? ribbon.move(w.t, u) : 0);
          const hw = 1.5 + 0.5 * Math.sin(Math.PI * u), spread = hw + 1.6;
          p.setXYZ(i * 2, x, y - 0.14, 20.5 + side * hw); p.setXYZ(i * 2 + 1, x - 0.8, 3.6, 20.5 + side * spread);
        }
        p.needsUpdate = true; g.computeVertexNormals();
      }
    });

    // 荒海に立つ波。板の道の奥と手前でうねる
    const swell = [[75, 7.5, 10, 0], [80.5, 8.5, 7.5, 1], [86, 7.8, 9.5, 0], [72, 6, 23, 1], [84, 4.8, 23.5, 0]].map(([x, y, z, k], i) => {
      const c = billow(k ? back : front, i > 2 ? 6 : 9, i > 2 ? 4.5 : 7.5); c.userData.mats.forEach((m) => m.color.multiplyScalar(0.55)); base.add(c); return { c, x, y, z, i };
    });
    anim.push((t, w) => {
      const on = w.ball.x > 74 && w.ball.z > 11.5 && !w.done;
      for (const { c, x, y, z, i } of swell) { const q = Math.sin(t * 1.5 + i * 1.9); c.visible = on; c.position.set(x + q * 0.8, y + q * 0.9, z); c.rotation.set(0, YAW, -0.07 * Math.cos(t * 1.5 + i * 1.9), 'YXZ'); }
    });

    // 荒海の雨と、流れる黒雲
    const rainN = 420, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 1.3, 0.018), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), rainN), o = new THREE.Object3D();
    const drops = Array.from({ length: rainN }, () => [r() * 26, r(), r() * 22, 0.8 + r() * 0.5]);
    drops.forEach((d, i) => rain.setColorAt(i, new THREE.Color(i % 3 ? '#0a0f1c' : '#c9d6dc')));
    rain.frustumCulled = false; rain.userData.fx = true; base.add(rain);
    anim.push((t, w) => {
      rain.visible = w.ball.x > 60 && w.ball.x < 93 && w.ball.z > 11.5;
      if (!rain.visible) return;
      const rx = Math.min(66, Math.max(52, w.ball.x - 14));
      drops.forEach(([x, k, z, sp], i) => { const q = (k + t * sp * 0.9) % 1; o.position.set(rx + x + q * 4, 17 - q * 12, 4 + z); o.rotation.z = 0.34; o.updateMatrix(); rain.setMatrixAt(i, o.matrix); });
      rain.instanceMatrix.needsUpdate = true;
    });
    const cloud = sheetTex('storm', 512, (g, s, rr) => {
      for (let i = 0; i < 70; i++) { const x = s * 0.12 + rr() * s * 0.76, y = s * 0.3 + rr() * s * 0.3; g.fillStyle = ['#161a2a', '#262d40', '#0e1120'][i % 3]; g.beginPath(); g.arc(x, y, 18 + rr() * 40, 0, TAU); g.fill(); }
      g.strokeStyle = '#8894a4'; g.lineWidth = 4; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(s * (0.2 + rr() * 0.6), s * (0.45 + rr() * 0.1), 30 + rr() * 30, 0.3, 2.6); g.stroke(); }
    });
    for (let i = 0; i < 4; i++) { const c = card(cloud, 13, 6); at(c, 68 + i * 6.5, 13.5 + (i % 2), 4 - (i % 2) * 3); base.add(c); anim.push((t, w) => { c.position.x = 68 + i * 6.5 + Math.sin(t * 0.3 + i) * 1.2; c.visible = w.ball.x > 74 && w.ball.x < 93 && w.ball.z > 11.5; }); }
    // 稲妻の枝

    mountain(kit);
    shore(kit);
    const town = new THREE.Group(); base.add(town); lands({ ...kit, base: town });
    anim.push((t, w) => { town.visible = w.ball.x < 53; });
    // 山の後ろの鱗雲
    const clouds = [[64, 17, -20, 24], [84, 19, -38, 30], [101, 13, -20, 20]].map(([cx, cy, cz, q]) => { const c = card(sheetTex('uroko', 512, uroko), q, q / 2); at(c, cx, cy, cz); base.add(c); return c; });
    anim.push((t, w) => clouds.forEach((c) => { c.visible = w.ball.x > 80; }));

    // 海から立つ岩と、沖の小波
    const rocks = [];
    for (let i = 0; i < 18; i++) { const x = -8 + r() * 108, z = r() < 0.5 ? 27 + r() * 8 : 4 + r() * 6; if ((x > 68 && z < 16) || x < 34) continue; rocks.push(new THREE.ConeGeometry(0.4 + r() * 0.8, 0.8 + r() * 1.8, 7).translate(0, 0.3, 0).translate(x, 4.2, z)); }
    base.add(mesh(mergeGeometries(rocks), once('oki', () => toon({ color: '#1f3550' }))));
  },
  mood(t, w, env) {
    const x = env.ball?.x ?? w.ball.x, u = paint.sky; if (!u) return;
    const climbing = x > 70 && w.ball.z < 11.5;
    const jump = Math.abs(w.t - paint.last) > 0.5 || w.t < paint.last; paint.last = w.t;
    const dt = env.dt || 0.016, toward = (v, to, rate) => jump ? to : v + Math.max(-dt * rate, Math.min(dt * rate, to - v));
    paint.climb = toward(paint.climb, climbing ? 1 : 0, 0.5);
    let i = 0; while (i < PLACES.length - 2 && x > PLACES[i + 1][0]) i++;
    const [x0, a] = PLACES[i], [x1, b] = PLACES[i + 1], k = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))), c = paint.climb;
    const col = (n, key, out) => { out.set(a[key][n]).lerp(tmp.set(b[key][n]), k).lerp(tmp.set(DAWN[key][n]), c); };
    const num = (key) => { const v = a[key] + (b[key] - a[key]) * k; return v + (DAWN[key] - v) * c; };
    ['top', 'mid', 'low'].forEach((q, n) => col(n, 'sky', u[q].value));
    u.sun.value = num('sun'); u.pan.value = x * 0.03;
    const p = (w.t * 0.344) % 1, flash = x > 72 && !climbing && (p < 0.05 || (p > 0.09 && p < 0.13)) ? 1 : 0;
    u.flash.value = flash * 0.55;
    if (env.sun) env.sun.intensity = num('sunP') + flash * 2.5;
    if (env.fill) env.fill.intensity = num('fill') + flash * 1.5;
    if (env.rim) env.rim.intensity = 0.3;
    const sea = paint.sea;
    if (sea) { ['cDeep', 'cMid', 'cPale', 'cFoam', 'cFog'].forEach((q, n) => col(n, 'sea', sea[q].value)); sea.mist.value = num('mist'); sea.dark.value = flash; }
    // 結びで引いたぶんは、次のコマの距離に数えない
    const cam = env.camera, d = !cam ? 0 : paint.pos && cam.position.distanceTo(paint.pos) < 1e-3 ? paint.dist : cam.position.length(), menu = d > 45;
    // 版は線の下絵から、1 色ずつ乗っていく
    paint.plate = menu || w.done || x > 7.5 ? toward(paint.plate, 1, 0.6) : jump ? Math.min(1, 0.4 + w.t / 16) : toward(paint.plate, Math.min(1, 0.4 + w.t / 16), 0.6);
    paint.done = w.done ? toward(paint.done, 1, 0.8) : 0;
    const post = this.post.uniforms; post.plate.value = paint.plate; post.done.value = paint.done;
    post.bolt.value = flash ? 0.11 + (Math.floor(w.t * 0.344) % 7) * 0.13 : 0;
    if (cam) {
      const want = menu ? 0.98 : w.done ? 0.3 : climbing ? 0.62 : pitchAt(x);
      paint.cam += (want - paint.cam) * (jump ? 1 : Math.min(1, dt * 1.6));
      const k = paint.done, frame = env.ball?.parent;
      aim.set(0, 0, 0);
      if (k > 0 && frame) { frame.updateMatrixWorld(); frame.localToWorld(aim.set(PEAK.x + 1.5, 13, PEAK.z + 1)).multiplyScalar(k); camera_far(cam, d + 200); }
      cam.position.set(1, paint.cam, 1).setLength(d + k * 16).add(aim); cam.lookAt(aim);
      paint.dist = d; (paint.pos ||= new THREE.Vector3()).copy(cam.position);
      if (sea) sea.back.value = k * (d + 16 - 30 + 14);
    }
  },
  react(e, api) {
    if (e.type === 'swing') api.kick?.(0.5);
  },
};
