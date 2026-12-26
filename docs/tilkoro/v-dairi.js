import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = 0, FACE = Math.PI / 4;   // FACE: ローカル x が画面の右
const C = new THREE.Color(), cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

// ---- 形の道具。色を頂点に持たせてまとめる ----
const Q = new THREE.Quaternion(), E = new THREE.Euler(), M4 = new THREE.Matrix4(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
const place = (p, r, s) => M4.compose(V3.set(...p), Q.setFromEuler(E.set(...(r || [0, 0, 0]))), S3.set(...(s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s)));
const at = (g, color, p, r, s) => {
  const o = g.index ? g.toNonIndexed() : g.clone(), n = o.attributes.position.count, c = new Float32Array(n * 3);
  C.set(color);
  for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3);
  o.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return o.applyMatrix4(place(p || [0, 0, 0], r, s));
};
const G = {};
const box = (w, h, d) => G[`b${w},${h},${d}`] ||= new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 10, open = false) => G[`c${a},${b},${h},${n},${open}`] ||= new THREE.CylinderGeometry(a, b, h, n, 1, open);
const ball = (r, n = 12, m = 9) => G[`s${r},${n},${m}`] ||= new THREE.SphereGeometry(r, n, m);
const cone = (r, h, n = 8) => G[`k${r},${h},${n}`] ||= new THREE.ConeGeometry(r, h, n);
const torus = (r, t, a = 6, b = 24, arc = TAU) => G[`t${r},${t},${a},${b},${arc}`] ||= new THREE.TorusGeometry(r, t, a, b, arc);

// 2 点を結ぶ先細りの棒（両端は丸い）
const limb = (list, color, a, b, r0, r1, n = 9, caps = true) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, n, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  list.push(at(g, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]));
  if (caps) list.push(at(ball(r0, n, 6), color, a), at(ball(r1, n, 6), color, b));
};

// ごつごつの石塊
const rough = (r, w, h, d, k = 0.18, seg = 4) => {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, seen = {};
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
    const o = seen[key] ||= [(r() - 0.5) * k * 2, (r() - 0.5) * k, (r() - 0.5) * k * 2];
    p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]);
  }
  const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
};

// ---- 絵 ----
const veins = (g, s, r, base, vein, speck, n = 22) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 260; k++) {
    const x = r() * s, y = r() * s, w = 20 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, w);
    const col = r() < 0.55 ? speck[0] : speck[1];
    q.addColorStop(0, `rgba(${col},${0.08 + r() * 0.16})`); q.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2);
  }
  g.lineCap = 'round';
  // 雲のように太い脈
  for (let k = 0; k < 5; k++) {
    let x = r() * s, y = r() * s, a = 0.5 + r() * 0.8;
    for (let i = 0; i < 60; i++) {
      const nx = x + Math.cos(a) * 20, ny = y + Math.sin(a) * 20, w = 10 + 40 * r();
      const q = g.createRadialGradient(x, y, 0, x, y, w); q.addColorStop(0, `rgba(${vein},.13)`); q.addColorStop(1, `rgba(${vein},0)`);
      g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2);
      if (i % 3 === 0) { g.strokeStyle = `rgba(${vein},.55)`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(nx + (r() - 0.5) * 30, ny + (r() - 0.5) * 30); g.stroke(); }
      x = nx; y = ny; a += (r() - 0.5) * 0.6;
    }
  }
  for (let k = 0; k < n; k++) {
    let x = r() * s, y = r() * s, a = 0.6 + r() * 0.9, w = 0.6 + r() * r() * 7;
    g.strokeStyle = `rgba(${vein},${0.14 + r() * 0.35})`;
    for (let i = 0; i < 40; i++) {
      const nx = x + Math.cos(a) * 14, ny = y + Math.sin(a) * 14;
      g.lineWidth = w * (1 - i / 42); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      x = nx; y = ny; a += (r() - 0.5) * 0.7;
    }
  }
  for (let k = 0; k < 2200; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : vein},${r() * 0.5})`; g.fillRect(r() * s, r() * s, 1.6, 1.6); }
};
const PIC = {
  quarry: (g, s) => {
    const r = rng(11); veins(g, s, r, '#e4e2dd', '84,100,136', ['132,156,196', '255,236,206'], 20);
    // 切り出しの目地は、四角い板の継ぎ目だけうっすら
    g.strokeStyle = 'rgba(95,110,140,.3)'; g.lineWidth = 4; g.strokeRect(0, 0, s, s);
  },
  polished: (g, s) => {
    const r = rng(23); veins(g, s, r, '#e8dfd0', '110,88,72', ['206,162,112', '255,252,244'], 30);
    g.strokeStyle = 'rgba(150,118,70,.55)'; g.lineWidth = 5; g.strokeRect(10, 10, s - 20, s - 20); g.lineWidth = 2; g.strokeRect(26, 26, s - 52, s - 52);
  },
  rough: (g, s) => {
    const r = rng(31); g.fillStyle = '#e4e1da'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 1700; k++) { const x = r() * s, y = r() * s, a = 0.9 + (r() - 0.5) * 0.3, l = 8 + r() * 26; g.lineWidth = 2 + r() * 4; g.strokeStyle = 'rgba(92,104,132,.34)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(x + 4, y - 3); g.lineTo(x + 4 + Math.cos(a) * l, y - 3 + Math.sin(a) * l); g.stroke(); }
  },
  side: (g, s) => {
    const r = rng(47); veins(g, s, r, '#dcd6cc', '96,100,128', ['150,160,184', '255,226,188'], 12);
    // 段ごとに切り出した面の色と深さを変え、段の下に影を落とす
    // 段の縁はぎざぎざにして、れんがに見えないようにする
    let y = 0;
    for (const h of [230, 390, 404]) {
      const edge = []; for (let x = 0, e = 0; x <= s; x += 64) { e = r() < 0.2 ? (r() - 0.5) * 90 : e + (r() - 0.5) * 16; edge.push([x, y + h + e * 0.6]); }
      const trace = (dy) => { g.beginPath(); edge.forEach(([x, py], i) => g[i ? 'lineTo' : 'moveTo'](x, py + dy)); };
      trace(-20); g.strokeStyle = 'rgba(62,50,70,.55)'; g.lineWidth = 40; g.stroke(); trace(8); g.strokeStyle = 'rgba(255,250,236,.95)'; g.lineWidth = 16; g.stroke();
      for (let k = 0; k < 70; k++) { const px = r() * s, py = y + r() * h; g.lineWidth = 2 + r() * 3; g.strokeStyle = r() < 0.6 ? 'rgba(84,80,104,.26)' : 'rgba(255,250,238,.55)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 22, py + 36 + r() * 30); g.stroke(); }
      // くさびを打った跡は、ところどころに数本まとめて
      const wx = r() * (s - 200);
      for (let i = 0; i < 3; i++) { const px = wx + i * 52 + r() * 12, py = y + h - 100 + r() * 14; g.fillStyle = 'rgba(52,40,58,.75)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 24, py + 4); g.lineTo(px + 11, py + 56); g.fill(); }
      g.fillStyle = r() < 0.5 ? 'rgba(96,84,100,.18)' : 'rgba(255,240,216,.3)'; g.fillRect(r() * s * 0.6, y, 200 + r() * 240, h - 10);
      y += h;
    }
    for (let k = 0; k < 7; k++) {
      let px = r() * s, py = r() * s;
      g.beginPath(); g.moveTo(px, py);
      for (let i = 0; i < 9; i++) { px += (r() - 0.5) * 70; py += 20 + r() * 40; g.lineTo(px, py); }
      g.strokeStyle = 'rgba(46,38,58,.75)'; g.lineWidth = 3 + r() * 5; g.stroke(); g.save(); g.translate(5, 0); g.strokeStyle = 'rgba(255,248,232,.7)'; g.lineWidth = 2; g.stroke(); g.restore();
    }
  },
  cut: (g, s) => {
    // 大きな一つの石を割った面。端でつながるように、はみ出す分は反対側にも描く
    const r = rng(61); veins(g, s, r, '#e9e6e0', '92,104,140', ['128,150,196', '255,240,218'], 14);
    const wrap = (f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
    const poly = (pts, col) => wrap(() => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = col; g.fill(); });
    for (let k = 0; k < 22; k++) {
      // 貝殻のように欠けた割れ肌。片側は青い影、稜線は白く光る
      const x = r() * s, y = r() * s, R = 120 + r() * 260, a = -0.9 + (r() - 0.5) * 0.7, c = Math.cos(a), n = Math.sin(a);
      const P = (u, v) => [x + (c * u - n * v) * R, y + (n * u + c * v) * R];
      const q = g.createLinearGradient(...P(0, -0.45), ...P(0, 0.45)); q.addColorStop(0, 'rgba(255,253,246,.6)'); q.addColorStop(1, 'rgba(84,104,166,.55)');
      poly([P(-1, 0), P(-0.45, -0.3 - r() * 0.2), P(0.35, -0.34), P(1, -0.05), P(0.4, 0.4 + r() * 0.2), P(-0.5, 0.3)], q);
      wrap(() => { g.beginPath(); g.moveTo(...P(-1, 0)); g.lineTo(...P(-0.45, -0.34)); g.lineTo(...P(0.35, -0.34)); g.lineTo(...P(1, -0.05)); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.stroke(); });
    }
    for (let k = 0; k < 240; k++) { const x = r() * s, y = r() * s, l = 20 + r() * 70; wrap(() => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.18, y + l); g.strokeStyle = r() < 0.55 ? 'rgba(80,90,128,.28)' : 'rgba(255,252,244,.6)'; g.lineWidth = 2 + r() * 3; g.stroke(); }); }
    // くさびの穴の列。穴どうしを細い割れ目がつなぐ
    const Y = s * 0.17, crack = [];
    for (let x = 0; x <= s; x += s / 16) crack.push([x, Y + (x % s ? (r() - 0.5) * 22 : 0)]);
    g.beginPath(); crack.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y + 8)); g.strokeStyle = 'rgba(70,66,100,.55)'; g.lineWidth = 3; g.stroke();
    // くさびを打ち込んだ四角い溝。上の縁は暗く、下の縁は光る
    for (const [fx, w, h] of [[0.09, 52, 30], [0.24, 28, 18], [0.57, 40, 38]]) {
      const x = s * fx, y = crack[Math.round(fx * 16)][1];
      g.fillStyle = '#5a5474'; g.fillRect(x, y - 8, w, h); g.fillStyle = '#2e2844'; g.fillRect(x, y - 8, w, h * 0.4);
      g.fillStyle = 'rgba(255,250,236,.95)'; g.fillRect(x, y - 8 + h, w + 2, 6);
    }
  },
  bench: (g, s) => {
    // 山を段に切った壁。縦ののみ筋と、段の根の青い影
    const r = rng(67); veins(g, s, r, '#eeebe4', '100,112,148', ['140,162,206', '255,240,220'], 10);
    for (let x = 0; x < s; x += 14 + r() * 26) {
      const y = r() * s * 0.2, h = s * (0.4 + r() * 0.6); g.lineWidth = 3 + r() * 6;
      g.strokeStyle = 'rgba(96,108,150,.4)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y + h); g.stroke();
      g.strokeStyle = 'rgba(255,253,246,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 6, y); g.lineTo(x + 24, y + h); g.stroke();
    }
    const q = g.createLinearGradient(0, s * 0.45, 0, s); q.addColorStop(0, 'rgba(84,108,170,0)'); q.addColorStop(1, 'rgba(84,108,170,.65)'); g.fillStyle = q; g.fillRect(0, s * 0.45, s, s * 0.55);
    g.fillStyle = 'rgba(255,252,242,.95)'; g.fillRect(0, 0, s, s * 0.05);
  },
  chisel: (g, s) => {
    const r = rng(37); g.fillStyle = '#d6d2cc'; g.fillRect(0, 0, s, s);
    // のみ跡は区画ごとに向きを変えて、平行に深く刻む
    for (let k = 0; k < 60; k++) {
      const x = r() * s, y = r() * s, a = r() * 2.4 + 0.4, ux = Math.cos(a), uy = Math.sin(a);
      for (let i = 0; i < 9; i++) {
        const px = x + uy * i * 26 + (r() - 0.5) * 12, py = y - ux * i * 26 + (r() - 0.5) * 12, l = 70 + r() * 100;
        g.lineCap = 'round'; g.lineWidth = 9 + r() * 5; g.strokeStyle = 'rgba(96,88,96,.5)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + ux * l, py + uy * l); g.stroke();
        g.lineWidth = 5; g.strokeStyle = 'rgba(250,246,238,.8)'; g.beginPath(); g.moveTo(px + uy * 6, py - ux * 6); g.lineTo(px + uy * 6 + ux * l, py - ux * 6 + uy * l); g.stroke();
      }
    }
  },
  plank: (g, s) => {
    const r = rng(53), q = s / 8;
    for (let j = 0; j < 8; j++) {
      const v = r(); g.fillStyle = `rgb(${176 + v * 40 | 0},${126 + v * 34 | 0},${76 + v * 24 | 0})`; g.fillRect(0, j * q, s, q);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(${r() < 0.6 ? '84,46,18' : '255,220,160'},${0.15 + r() * 0.3})`; g.lineWidth = 1 + r() * 2; const y = j * q + r() * q; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + (r() - 0.5) * 16, s * 0.6, y + (r() - 0.5) * 16, s, y); g.stroke(); }
      g.fillStyle = 'rgba(50,25,8,.6)'; g.fillRect(0, j * q, s, 4); const x = r() * s; g.fillRect(x, j * q, 4, q); for (const d of [-14, 16]) { g.beginPath(); g.arc(x + d, j * q + q / 2, 4, 0, TAU); g.fill(); }
      if (r() < 0.4) { g.fillStyle = `rgba(${['255,150,170', '130,200,255', '255,255,255'][j % 3]},.75)`; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(r() * s, j * q + q * r(), 2 + r() * 7, 0, TAU); g.fill(); } }
    }
  },
  plaster: (g, s) => {
    const r = rng(61); g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 420; k++) { const x = r() * s, y = r() * s, a = r() * TAU, w = 20 + r() * 60; g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.75)' : 'rgba(180,150,120,.2)'; g.lineWidth = 3 + r() * 9; g.beginPath(); g.arc(x, y, w, a, a + 0.8 + r()); g.stroke(); }
    // 1 日ぶんの塗り継ぎと、下絵の点線
    g.strokeStyle = 'rgba(160,110,80,.5)'; g.setLineDash([3, 9]); g.lineWidth = 3;
    for (let k = 0; k < 9; k++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let i = 0; i < 4; i++) { const nx = x + (r() - 0.5) * 260, ny = y + (r() - 0.5) * 260; g.quadraticCurveTo(x + (r() - 0.5) * 200, y + (r() - 0.5) * 200, nx, ny); x = nx; y = ny; } g.stroke(); }
    g.setLineDash([]);
  },
  dais: (g, s) => {
    const r = rng(71); veins(g, s, r, '#f3e6cf', '140,96,60', ['232,170,110', '255,250,235'], 26);
    g.strokeStyle = 'rgba(190,140,50,.8)'; g.lineWidth = 9; const q = s / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc((i + 0.5) * q, (j + 0.5) * q, q * 0.42, 0, TAU); g.stroke(); }
  },
};
const pic = (k) => once('pic-' + k, () => canvasTex(1024, PIC[k]));
const FLOORS = {
  parlor: ['quarry', { roughness: 0.42, clearcoat: 0.3, bumpScale: 1 }],
  station: ['polished', { roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, bumpScale: 0.4 }],
  fair: ['plank', { roughness: 0.7, bumpScale: 2 }],
  tower: ['plaster', { roughness: 0.55, bumpScale: 2 }],
  court: ['dais', { roughness: 0.18, clearcoat: 1, bumpScale: 0.6 }],
};
const cutStone = () => {
  const map = pic('cut').clone(); map.repeat.set(0.5, 0.5);   // 1 枚を高さ 8 に使い、穴の列は上の方に 1 本
  return phys({ map, bumpMap: map, bumpScale: 5, color: lin('#f6f1e8'), roughness: 0.45, side: THREE.DoubleSide });
};
const floorMat = (name) => once('floor-' + name, () => {
  const [p, o] = FLOORS[name] || FLOORS.parlor, map = pic(p);
  return phys({ map, bumpMap: map, vertexColors: true, ...o });
});
const M = {
  // 荒いままの石。磨いた面と比べて暗く、艶がない
  chisel: () => once('m-chisel', () => phys({ vertexColors: true, map: pic('chisel'), bumpMap: pic('chisel'), bumpScale: 3, roughness: 0.92 })),
  // 描いた肌と布。艶を消して筆の跡を残す
  brush: () => once('m-brush', () => phys({ vertexColors: true, map: canvasTex(512, (g, s) => {
    const r = rng(17); g.fillStyle = '#e6ded6'; g.fillRect(0, 0, s, s);
    // 短く淡い筆触を向きを散らして置く。長い横筋は木目に見える
    for (let k = 0; k < 900; k++) { const x = r() * s, y = r() * s, a = r() * TAU, l = 6 + r() * 18; g.lineCap = 'round'; g.strokeStyle = r() < 0.5 ? `rgba(170,96,88,${0.04 + r() * 0.07})` : `rgba(255,248,232,${0.1 + r() * 0.16})`; g.lineWidth = 6 + r() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.strokeStyle = 'rgba(90,66,52,.3)'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 8; i++) g.lineTo(x += (r() - 0.5) * 40, y += r() * 24); g.stroke(); }
  }), roughness: 0.88 })),
  stone: () => once('m-stone', () => phys({ vertexColors: true, map: pic('quarry'), bumpMap: pic('rough'), bumpScale: 3, roughness: 0.55, sheen: 0.35, sheenColor: lin('#cfe0ff'), sheenRoughness: 0.5 })),
  // 磨いた石。うっすら透ける光
  polish: () => once('m-polish', () => phys({ vertexColors: true, map: canvasTex(512, (g, s) => veins(g, s, rng(83), '#f4efe6', '120,104,100', ['214,188,160', '255,253,246'], 16)), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3, emissive: lin('#ffb690'), emissiveIntensity: 0.05, sheen: 0.4, sheenColor: lin('#ffd9c4') })),
  wood: () => once('m-wood', () => phys({ vertexColors: true, map: pic('plank'), roughness: 0.65 })),
  paint: () => once('m-paint', () => phys({ vertexColors: true, roughness: 0.45 })),
  glow: () => once('m-glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
};
const meshOf = (list, mat, cast = true) => { const o = new THREE.Mesh(mergeGeometries(list), mat); o.castShadow = o.receiveShadow = cast; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

const PALE = '#f3f1ec', SHADE = '#cdd4e2', WARM = '#f7ead8', OAK = '#c08a54', DARKOAK = '#8a5c36', ROPE = '#d9b77a';

// ---- 彫られたもの ----
// 手。根元は原点、人差し指の先が +x。掌は下向き。返り値は指先の位置
function hand(list, color, o = {}) {
  const p = [];
  limb(p, color, [-3.6, -0.1, 0], [-1.7, 0, 0], 0.6, 0.36, 14, false);
  limb(p, color, [-1.7, 0, 0], [-1.2, 0.02, 0], 0.36, 0.42, 14);
  p.push(at(ball(1, 16, 12), color, [-0.72, 0.02, 0.02], null, [0.72, 0.34, 0.6]));
  const finger = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) limb(p, color, pts[i], pts[i + 1], r * (1 - i * 0.14), r * (1 - (i + 1) * 0.14), 10); };
  finger([[-0.3, 0.14, -0.36], [0.34, 0.16, -0.38], [0.82, 0.05, -0.36], [1.24, 0, -0.33]], 0.2);
  finger([[-0.26, 0.1, -0.06], [0.4, 0.02, -0.02], [0.72, -0.3, 0], [0.74, -0.62, 0.02]], 0.19);
  finger([[-0.3, 0.06, 0.22], [0.26, -0.04, 0.3], [0.5, -0.36, 0.32], [0.42, -0.62, 0.32]], 0.18);
  finger([[-0.42, 0, 0.44], [0.04, -0.12, 0.55], [0.24, -0.4, 0.56], [0.14, -0.6, 0.55]], 0.16);
  finger([[-1.0, -0.08, -0.46], [-0.42, -0.24, -0.78], [0.08, -0.34, -0.8], [0.44, -0.36, -0.74]], 0.23);
  const m = place(o.p || [0, 0, 0], o.r, o.s).clone();
  for (const g of p) list.push(g.applyMatrix4(m));
  return new THREE.Vector3(1.24 + 0.12, 0, -0.33).applyMatrix4(m);
}

// 衣のひだ。下へ行くほど深く広がる
function drapery(w, h, folds, seed) {
  const nu = 48, nv = 14, g = new THREE.PlaneGeometry(w, h, nu, nv), p = g.attributes.position, r = rng(seed), ph = r() * TAU;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), k = 0.5 - y / h, u = x / w + 0.5;
    const z = Math.sin(u * folds * TAU + ph + Math.sin(k * 3 + u * 5) * 1.3) * (0.06 + 0.3 * k) + Math.sin(u * folds * 2.3 * TAU + k * 4) * 0.05 * k;
    p.setXYZ(i, x * (0.82 + 0.3 * k), y + Math.sin(u * 9 + ph) * 0.12 * k, z);
  }
  g.computeVertexNormals(); return g;
}

// 手首から後ろへ広がる袖。x の -2.5 から -7
const paintShade = (list, lite, dark) => {
  const a = lin(lite), b = lin(dark), n = new THREE.Vector3(), c = new THREE.Color();
  for (const g of list) {
    g.computeBoundingSphere();
    const nm = g.attributes.normal, col = g.attributes.color;
    for (let i = 0; i < nm.count; i++) {
      n.fromBufferAttribute(nm, i);
      c.copy(b).lerp(a, THREE.MathUtils.smoothstep(n.y * 0.8 + n.x * 0.2 + n.z * 0.3, -0.45, 0.8));
      col.setXYZ(i, c.r, c.g, c.b);
    }
  }
};
function sleeve() {
  return once('sleeve', () => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 64, 24, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = 0.5 - p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i));   // u: 口から肩へ
      const R = (0.64 + u * 0.75) * (1 + Math.sin(a * 7 + u * 6) * 0.17 * Math.min(1, u * 3) + Math.sin(a * 3 - u * 11) * 0.1 * u);
      p.setXYZ(i, -2.55 - u * 4.6, -0.1 - u * u * 0.9 + Math.sin(a) * R, Math.cos(a) * R);
    }
    g.computeVertexNormals(); return g;
  });
}

// 荒い塊から半分だけ現れた肩。顔は口もとより上が石の中。+z が正面
function torso(smooth, coarse, color, p, s, r, turn = FACE) {
  const P = [], Cs = [], v = (g, q, rot, sc) => P.push(at(g, color, q, rot, sc)), bar = (a, b, r0, r1) => limb(P, color, a, b, r0, r1, 12);
  v(ball(1, 20, 14), [0, 0.9, -0.05], null, [0.74, 0.95, 0.46]);
  for (const k of [-1, 1]) v(ball(1, 18, 12), [k * 0.7, 1.45, -0.02], null, [0.44, 0.38, 0.36]);
  bar([-0.68, 1.5, -0.05], [0, 1.72, -0.05], 0.3, 0.3); bar([0.68, 1.5, -0.05], [0, 1.72, -0.05], 0.3, 0.3);
  bar([0, 1.6, 0], [0.08, 2.16, 0.1], 0.27, 0.21);
  v(ball(1, 18, 12), [0.13, 2.36, 0.14], [0.25, 0.3, -0.12], [0.3, 0.36, 0.31]);
  v(cone(0.07, 0.24, 14), [0.24, 2.47, 0.45], [0.5, 0.3, 0]);
  for (const [y, w] of [[2.28, 0.1], [2.22, 0.085]]) v(ball(1, 14, 8), [0.21, y, 0.43], [0, 0.3, 0], [w, 0.032, 0.05]);
  // 胸へ曲げた腕と手
  bar([0.86, 1.4, 0], [1.14, 0.55, 0.3], 0.3, 0.2); bar([1.14, 0.55, 0.3], [0.42, 0.66, 0.78], 0.21, 0.12);
  v(ball(1, 14, 10), [0.2, 0.72, 0.84], [0, 0, -0.35], [0.3, 0.25, 0.14]);
  for (let i = 0; i < 4; i++) { const y = 0.9 - i * 0.12; bar([0.14, y - 0.06, 0.93], [-0.14, y + 0.02, 0.9], 0.075, 0.065); bar([-0.14, y + 0.02, 0.9], [-0.24, y - 0.04, 0.76], 0.065, 0.05); }
  bar([0.34, 0.9, 0.86], [0.08, 1.1, 0.88], 0.1, 0.065);
  // 左肩から脇へ掛かる、厚いひだの帯
  for (let i = 0; i < 3; i++) v(torus(1.0 + i * 0.17, 0.12 - i * 0.012, 8, 28, 1.7), [0.42, 1.28 - i * 0.2, 0.2 + i * 0.12], [-0.12, 0, 2.95 + i * 0.1], [1, 1, 1.2]);
  v(drapery(1.9, 0.9, 3, 21), [0.05, 0.25, 0.55], [-0.2, 0, -0.12], [1, 1, 0.55]);
  const lump = (w, h, d, q, rot) => Cs.push(at(rough(r, w, h, d, Math.min(w, h, d) * 0.13, 3), '#cfccc8', q, rot));
  lump(2.0, 2.6, 0.55, [-0.15, 1.0, -0.7]);
  lump(1.2, 0.6, 0.5, [-0.1, 2.95, -0.45], [0.05, 0.2, -0.1]);
  lump(0.9, 1.9, 0.85, [-1.2, 0.5, -0.1], [0, 0, -0.18]);
  lump(2.5, 0.8, 1.1, [0.05, -0.15, 0.2], [0, 0.08, 0.04]);
  const m = place(p, [0, turn, 0], s).clone();
  for (const g of P) smooth.push(g.applyMatrix4(m));
  for (const g of Cs) coarse.push(g.applyMatrix4(m));
}

// 天井の仕上がりの絵。描き込んだ枠、空、雲、ひるがえる衣
function rayTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU, len = i & 1 ? 62 : 126;
    const q = g.createRadialGradient(128, 128, 0, 128, 128, len);
    q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.beginPath(); g.moveTo(128 + Math.cos(a) * len, 128 + Math.sin(a) * len);
    g.lineTo(128 + Math.cos(a + 1.57) * 4, 128 + Math.sin(a + 1.57) * 4); g.lineTo(128 + Math.cos(a - 1.57) * 4, 128 + Math.sin(a - 1.57) * 4); g.fill();
  }
  const core = g.createRadialGradient(128, 128, 0, 128, 128, 22);
  core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function fresco(W, H, figures) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = rng(1508), u = W / 1000;
  const sky = g.createLinearGradient(0, 0, W * 0.3, H); sky.addColorStop(0, '#2f68b8'); sky.addColorStop(0.55, '#5f9ad6'); sky.addColorStop(1, '#a9c8e4'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const blot = (x, y, R, rgb, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
  const cloud = (x, y, R) => {
    for (let i = 0; i < 22; i++) { const a = r() * TAU, d = r() * R, cx = x + Math.cos(a) * d * 1.5, cy = y + Math.sin(a) * d * 0.5, q = R * (0.22 + r() * 0.24);
      g.filter = `blur(${q * 0.1}px)`; g.fillStyle = '#b9a9b4'; g.beginPath(); g.arc(cx, cy + q * 0.22, q, 0, TAU); g.fill(); blot(cx - q * 0.2, cy - q * 0.3, q * 1.1, '255,240,218', 0.95); g.fillStyle = 'rgba(250,232,212,.8)'; g.beginPath(); g.arc(cx - q * 0.08, cy - q * 0.1, q * 0.82, 0, TAU); g.fill(); g.filter = 'none'; }
  };
  const vertical = H > W * 1.5;
  for (let i = 0; i < (vertical ? 9 : 6); i++) cloud(W * (i & 1 ? 0.04 + r() * 0.2 : 0.76 + r() * 0.2), H * ((i + 0.4) / (vertical ? 9 : 6)), W * (0.08 + r() * 0.07));

  // 大きな人物。高さ 100 の枠で描く。原点は胸のあたり
  const ROBE = [['#b86a66', '#5e2638', '#f6cdb8'], ['#7c9660', '#30442f', '#e2e6b4'], ['#c98f4a', '#6a3a1e', '#fbe2a6'], ['#5c80a8', '#24365a', '#cbdfe8'], ['#cdbb9a', '#6e5a58', '#fbf2de']];
  const SKIN = '#cf9474', LIGHT = '#fbdcbc', DARK = '#6e3c3a';
  const work = document.createElement('canvas'), veil = document.createElement('canvas');
  work.width = work.height = veil.width = veil.height = Math.ceil(Math.min(W, 1700) * 0.9);
  const wg = work.getContext('2d'), vg = veil.getContext('2d');
  let ox = 0, oy = 0, px = 1;
  // 形を別の紙に描き、左上は明るく右下は暗くぼかして重ねてから、壁に写す
  const solid = (draw, dark, lite, depth) => {
    const T = g.getTransform();
    const lay = (c) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.clearRect(0, 0, work.width, work.height); c.setTransform(T.a, T.b, T.c, T.d, T.e - ox, T.f - oy); };
    lay(wg); draw(wg);
    for (const [col, sign, k, a] of [[dark, -1, 1, 0.95], [dark, -1, 0.4, 0.6], [lite, 1, 0.8, 0.95]]) {
      lay(vg); draw(vg);
      vg.setTransform(1, 0, 0, 1, 0, 0); vg.globalCompositeOperation = 'source-in'; vg.fillStyle = col; vg.fillRect(0, 0, veil.width, veil.height);
      // 光の側へずらした形を抜くと、反対の縁に帯が残る
      vg.globalCompositeOperation = 'destination-out'; vg.filter = `blur(${depth * px * k * 0.55}px)`;
      vg.drawImage(work, sign * depth * px * k, sign * depth * px * k);
      wg.setTransform(1, 0, 0, 1, 0, 0); wg.globalCompositeOperation = 'source-atop'; wg.globalAlpha = a; wg.drawImage(veil, 0, 0); wg.globalAlpha = 1;
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(work, ox, oy); g.restore();
  };
  const path = (c, d) => { c.beginPath(); c.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 6) c.bezierCurveTo(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); };
  const stroke = (c, pts, w, col) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0], pts[1]); c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); c.stroke(); };
  const limbs = (pts, w, col) => stroke(g, pts, w, col);
  const soft = (blur, f) => { g.save(); g.filter = `blur(${blur * px}px)`; f(); g.restore(); };
  const cloth = (d, [c, dark, lite], folds) => {
    solid((x) => {
      path(x, d); x.closePath();
      const q = x.createLinearGradient(-30, -26, 30, 40); q.addColorStop(0, lite); q.addColorStop(0.3, c); q.addColorStop(0.7, c); q.addColorStop(1, dark); x.fillStyle = q; x.fill();
      x.save(); x.clip(); x.lineCap = 'round';
      // ひだは谷の影と、となりの山の光。どちらもぼかす
      for (const [x0, y0, cx, cy, x1, y1, w] of folds) for (const [col, dx, k, b, a] of [[dark, 0.3, 1.2, 0.55, 0.85], [dark, 0.5, 0.45, 0.2, 0.7], [lite, -1.1, 0.85, 0.5, 0.8]]) {
        x.filter = `blur(${w * b * px}px)`; x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w * k;
        x.beginPath(); x.moveTo(x0 + w * dx, y0); x.quadraticCurveTo(cx + w * dx, cy, x1 + w * dx, y1); x.stroke();
      }
      x.restore();
    }, dark, lite, 4.5);
  };
  // 腕。肩から肘、手首まで。袖は肘まで
  const arm = (sx, sy, ex, ey, hx, hy, robe) => {
    const a = Math.atan2(hy - ey, hx - ex);
    solid((x) => {
      stroke(x, [ex, ey, (ex + hx) / 2, (ey + hy) / 2 - 1, hx, hy], 4.2, SKIN); stroke(x, [ex, ey, (ex + ex + hx) / 3, (ey + ey + hy) / 3 - 1, (ex + hx) / 2, (ey + hy) / 2 - 0.5], 5.2, SKIN);
      x.save(); x.translate(hx, hy); x.rotate(a);
      x.fillStyle = SKIN; x.beginPath(); x.ellipse(2.2, 0, 3.4, 2.3, 0, 0, TAU); x.fill();
      for (const [k, len, b] of [[-1.5, 6.8, -0.16], [-0.3, 6.2, 0.12], [0.9, 5.2, 0.34], [1.9, 4, 0.55]]) stroke(x, [3.6, k, 3.6 + len * 0.6, k, 3.6 + len * Math.cos(b), k + len * Math.sin(b)], 1.3, SKIN);
      stroke(x, [1, -1.6, 3, -5, 6, -4.6], 1.6, SKIN);
      x.restore();
    }, DARK, LIGHT, 1.6);
    solid((x) => {
      stroke(x, [sx, sy, (sx + ex) / 2, (sy + ey) / 2 - 2, ex, ey], 9, robe[0]);
    }, robe[1], robe[2], 3);
  };
  // 横顔。face=1 は右向き
  const head = (x0, y0, face, tilt, hair) => {
    g.save(); g.translate(x0, y0); g.scale(face, 1); g.rotate(tilt);
    solid((x) => stroke(x, [-1, 6, -2, 9, -3, 13], 6, SKIN), DARK, LIGHT, 2);
    solid((x) => { path(x, [0, -9, 5, -9, 6.6, -6, 6.4, -2.6, 6.8, -1.4, 9.4, 1.6, 9, 2.4, 8, 3, 6.6, 2.6, 6.8, 3.6, 7.8, 4.2, 6.6, 4.8, 7.2, 5.8, 6.6, 6.4, 6.6, 9, 3, 9.4, -1, 8, -7, 6, -8, -9, 0, -9]); x.fillStyle = SKIN; x.fill(); }, DARK, LIGHT, 3.2);
    // 眼窩、頬、唇の色はにじませる
    soft(0.9, () => { limbs([2, -1.6, 4, -2.2, 6, -1.4], 2.2, 'rgba(110,60,58,.45)'); limbs([3.4, 2.4, 4, 2.8, 4.8, 2.4], 3, 'rgba(196,92,80,.35)'); limbs([5.2, -5.6, 5.8, -2, 7.6, 1], 1.1, 'rgba(255,232,204,.8)'); });
    soft(0.18, () => { limbs([2.4, -2.2, 4, -3.1, 5.8, -2.3], 0.55, 'rgba(92,48,36,.85)'); limbs([3.2, -0.7, 4.3, -1.3, 5.3, -0.6], 0.9, 'rgba(58,32,30,.9)'); limbs([5.2, 4.4, 6, 4.6, 6.7, 4.2], 0.8, 'rgba(148,62,58,.85)'); });
    const locks = Array.from({ length: 70 }, (_, i) => { const a = 1.5 + r() * 3.9, d = 5 + r() * 4, cx = -1 + Math.cos(a) * d * 0.95, cy = -1.5 + Math.sin(a) * d; return [[cx, cy, cx - 3, cy + 1 + r() * 3, cx - 2 - r() * 4, cy + 3 + r() * 5], 1 + r() * 1.4]; });
    solid((x) => locks.forEach(([p, w]) => stroke(x, p, w * 1.3, hair)), '#2a1a18', '#e8bc80', 2.2);
    soft(0.12, () => locks.forEach(([p, w], i) => { if (i % 4 === 0) limbs(p, w * 0.3, 'rgba(240,204,148,.55)'); }));
    g.restore();
  };
  const figure = (nx, ny, nh, rot, pose, robe) => {
    const h = nh * (vertical ? W * 2 * 0.72 : H) / 100, c = ROBE[robe], m = ROBE[(robe + 2) % 5], hair = ['#7a4a2c', '#4a3020', '#9a6a3a', '#cabca8', '#8a4a24'][robe];
    px = h; ox = Math.round(nx * W - work.width / 2); oy = Math.round(ny * H - work.height / 2);
    g.save(); g.translate(nx * W, ny * H); g.rotate(rot); g.scale(h * (pose === 'fly' ? -1 : 1), h);
    cloud(0, 38, 17);
    if (pose === 'fly') {
      // 風をはらむ大きな外套
      cloth([4, -26, 40, -54, 56, -10, 42, 10, 30, 26, 46, 34, 52, 46, 26, 44, 4, 36, -2, 18, -10, 0, -12, -16, 4, -26], m, [[6, -22, 46, -32, 44, 8, 5], [8, -12, 34, -16, 32, 24, 3.6], [2, 0, 20, 4, 40, 40, 4.4]]);
      cloth([-8, -18, 8, -22, 14, -12, 12, 0, 20, 14, 30, 24, 44, 30, 36, 36, 24, 40, 12, 36, 4, 28, -10, 24, -22, 22, -30, 30, -26, 16, -18, 6, -14, -10, -8, -18], c, [[-6, -8, 2, 12, 26, 30, 4.2], [6, -6, 14, 10, 34, 30, 3.4], [-10, 0, -10, 14, -26, 24, 3.2], [0, 8, 6, 24, 18, 36, 3]]);
      arm(-5, -15, -19, -8, -33, -16, c); arm(8, -16, 20, -26, 25, -40, c);
      solid((x) => stroke(x, [34, 33, 42, 36, 49, 35], 3.4, SKIN), DARK, LIGHT, 1.4);
    } else {
      const seated = pose !== 'kneel';
      cloth([-6, -20, -26, -18, -30, 6, -26, 22, -36, 34, -28, 44, -14, 40, 8, 46, 34, 40, 32, 26, 34, 10, 20, -20, 4, -20, 2, -20, -2, -20, -6, -20], m, [[-14, -12, -28, 10, -26, 36, 4.6], [14, -10, 28, 8, 26, 36, 4.6], [-18, 6, -22, 22, -32, 38, 3.2]]);
      cloth([-7, -20, -2, -23, 8, -22, 11, -16, 16, -6, 12, 4, 13, 10, 24, 10, 32, 14, 28, 22, 26, 30, 24, 40, 28, 46, 14, 46, 2, 44, -18, 47, -18, 40, -14, 26, -16, 16, -12, 8, -10, -4, -15, -16, -7, -20], c,
        [[-4, -14, 0, -4, 4, 6, 2.8], [6, -14, 4, -4, -8, 6, 3.2], [-10, 12, 6, 6, 27, 16, 4.4], [-12, 16, 4, 18, 21, 26, 3.8], [-9, 22, -4, 32, -14, 46, 3.8], [0, 20, 6, 30, 2, 46, 3.2], [10, 18, 16, 30, 14, 46, 3.8], [24, 14, 22, 30, 24, 44, 3]]);
      cloth([-12, 6, -4, 3, 6, 3, 14, 7, 13, 9, 13, 11, 12, 12, 4, 9, -4, 9, -12, 12, -13, 10, -13, 8, -12, 6], m, [[-10, 9, 0, 5, 12, 10, 1.6]]);
      if (pose === 'reach') {
        // 胸の前で若枝を両手に持つ
        solid((x) => { stroke(x, [-6, 6, 6, -10, 26, -28], 1, '#6a5a30'); for (let i = 0; i < 9; i++) { const t = 0.3 + i * 0.085, bx = -6 + 32 * t, by = 6 - 34 * t; x.fillStyle = '#7a9450'; x.beginPath(); x.ellipse(bx + (i & 1 ? 3 : -2), by + (i & 1 ? 1 : -3), 3.6, 1.4, i & 1 ? 0.1 : -1.5, 0, TAU); x.fill(); } }, '#34482c', '#e0e6a8', 1.2);
        arm(8, -14, 17, -2, 9, -12, c); arm(-8, -13, -13, 3, -4, 3, c);
      } else if (pose === 'sit') { arm(8, -15, 18, -2, 26, 6, c); arm(-8, -15, -21, -24, -27, -36, c); }
      else {
        // 巻いた紙を広げて持つ
        arm(8, -14, 17, -1, 24, -6, c); arm(-8, -13, -10, 3, 8, 3, c);
        solid((x) => { x.fillStyle = '#e8d8b4'; path(x, [6, 0, 14, -4, 22, -10, 28, -10, 30, -4, 28, 4, 30, 8, 20, 8, 12, 12, 8, 12, 8, 8, 6, 4, 6, 0]); x.fill(); }, '#8a6c50', '#fff6dc', 3);
        soft(0.15, () => { for (let i = 0; i < 4; i++) limbs([11, 1 + i * 2.4, 18, -3 + i * 2.6, 26, -5 + i * 2.6], 0.5, 'rgba(130,86,60,.7)'); });
      }
      solid((x) => stroke(x, [14, 46, 18, 48, 23, 47], 3.6, SKIN), DARK, LIGHT, 1.4);
    }
    head(pose === 'fly' ? -4 : 0, -31, pose === 'sit' || pose === 'fly' ? -1 : 1, pose === 'kneel' ? 0.3 : -0.08, hair);
    g.restore();
  };
  // 4 人まで。同じ姿を並べない
  const list = figures || (vertical
    ? [[0.3, 0.84, 0.25, -0.62, 'reach', 0], [0.75, 0.69, 0.25, -0.75, 'fly', 3], [0.33, 0.47, 0.25, -0.55, 'sit', 2], [0.7, 0.24, 0.25, -0.7, 'kneel', 1]]
    : [[0.5, 0.5, 0.8, -0.1, 'reach', 4]]);
  for (const f of list) figure(...f);

  // 描かれた建物。外周の石の帯と、金の縁
  const band = (x, y, w, h) => { const q = g.createLinearGradient(x, y, x + (w < h ? w : 0), y + (w < h ? 0 : h)); q.addColorStop(0, '#f0e3c6'); q.addColorStop(0.5, '#c9b18a'); q.addColorStop(1, '#8c7354'); g.fillStyle = q; g.fillRect(x, y, w, h); };
  const E = 46 * u;
  for (const [x, y, w, h] of [[0, 0, W, E], [0, H - E, W, E], [0, 0, E, H], [W - E, 0, E, H]]) band(x, y, w, h);
  g.strokeStyle = '#d8ac52'; g.lineWidth = 7 * u; g.strokeRect(E, E, W - E * 2, H - E * 2);
  g.fillStyle = 'rgba(90,66,46,.55)';
  for (let x = E; x < W - E; x += 26 * u) { g.fillRect(x, E - 16 * u, 13 * u, 11 * u); g.fillRect(x, H - E + 5 * u, 13 * u, 11 * u); }
  for (let y = E; y < H - E; y += 26 * u) { g.fillRect(E - 16 * u, y, 11 * u, 13 * u); g.fillRect(W - E + 5 * u, y, 11 * u, 13 * u); }
  // 古い漆喰: うすく色あせ、ざらつきと淡いひびが絵の上を走る
  g.fillStyle = 'rgba(226,208,172,.14)'; g.fillRect(0, 0, W, H);
  const grain = document.createElement('canvas'); grain.width = grain.height = 256;
  const gg = grain.getContext('2d'), px4 = gg.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const v = 128 + (r() - 0.5) * 150 + (r() < 0.02 ? -70 : 0); px4.data.set([v, v * 0.97, v * 0.92, 255], i * 4); }
  gg.putImageData(px4, 0, 0);
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.42; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
  // 顔料のむら
  for (let k = 0; k < 300; k++) blot(r() * W, r() * H, (8 + r() * 50) * u, r() < 0.5 ? '246,232,206' : '116,92,104', 0.07);
  for (let k = 0; k < 260 * H / W; k++) {
    let x = r() * W, y = r() * H, a = r() * TAU;
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 7; i++) { a += (r() - 0.5) * 1.6; g.lineTo(x += Math.cos(a) * 9 * u, y += Math.sin(a) * 9 * u); }
    g.strokeStyle = 'rgba(78,58,46,.36)'; g.lineWidth = 1.3 * u; g.stroke(); g.translate(1.5 * u, 1.5 * u); g.strokeStyle = 'rgba(255,244,220,.2)'; g.stroke(); g.translate(-1.5 * u, -1.5 * u);
  }
  return cv;
}

// ---- 工房や足場のもの ----
const candle = (wax, fire, x, y, z, h = 0.5) => {
  wax.push(at(cyl(0.07, 0.085, h, 7), '#fff3da', [x, y + h / 2, z]));
  fire.push([x, y + h + 0.11, z]);
};
const post = (list, x, z, y0, y1, r = 0.16, c = DARKOAK) => limb(list, c, [x, y0, z], [x, y1, z], r, r * 0.86, 8, false);

const S = {};
const stage = () => S.stage ||= globalThis.KatamukiStages?.find((o) => o.id === 'dairi');
export default {
  ground: GROUND, thick: 0.34,
  skirt: (w) => (Math.max(w.a[1], w.b[1]) < 10.5 ? Infinity : 0.5),
  trim: null,
  dust: [0.07, 0.25, '#fff6e6'],
  floor: { main: ['#ffffff', '#ffffff'], parlor: ['#ffffff', '#fbfcff'], station: ['#ffffff', '#fffcf6'], fair: ['#c4a686', '#a98b6c'], tower: ['#ffffff', '#ffffff'], court: ['#ffffff', '#fbf4e6'] },
  mat: (name) => floorMat(name),
  side(name) {
    return once('side-' + name, () => (name === 'fair' ? phys({ map: pic('plank'), color: lin('#a87a50'), roughness: 0.7, side: THREE.DoubleSide })
      : name === 'parlor' ? cutStone()
      : phys({ map: pic('side'), bumpMap: pic('side'), bumpScale: 3, color: lin(name === 'tower' || name === 'court' ? '#efe3cc' : '#f4ead8'), roughness: 0.5, side: THREE.DoubleSide })));
  },
  sheet(s) {
    if (s.skin !== 'carve') return null;
    const map = pic('rough');
    S.carveMat = phys({ map, bumpMap: map, bumpScale: 4, vertexColors: true, roughness: 0.65 });
    return null;
  },
  paint(s) { return s.skin === 'carve' ? '#dfe3ee' : '#ffffff'; },
  rail: { color: '#cbbfae', roughness: 0.18, metalness: 0, clearcoat: 1 },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#6f9bd6'); q.addColorStop(0.55, '#d8e4f2'); q.addColorStop(1, '#f6efe2'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },

  check(c, i, { anim }) {
    // 中間点は燭台。通ると灯る
    const g = new THREE.Group(), flame = new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false }), stick = once('stick', () => phys({ color: '#c9a15a', metalness: 0.8, roughness: 0.3 }));
    for (const [x, z] of [[c.x + 0.22, c.z + 0.22], [c.x + c.w - 0.22, c.z + 0.22]]) {
      const p = new THREE.Mesh(once('stick-g', () => mergeGeometries([at(cyl(0.035, 0.05, 0.6, 7), '#fff', [0, 0.3, 0]), at(cyl(0.14, 0.17, 0.07, 10), '#fff', [0, 0.035, 0]), at(cyl(0.11, 0.05, 0.08, 10), '#fff', [0, 0.62, 0]), at(cyl(0.055, 0.055, 0.22, 7), '#fff', [0, 0.77, 0])])), stick);
      p.position.set(x, c.h, z); p.castShadow = true;
      const f = fx(new THREE.Mesh(once('flame-g', () => ball(0.09, 8, 6)), flame)); f.position.set(x, c.h + 1.0, z);
      anim.push((t) => f.scale.set(1, 1.7 + 0.25 * Math.sin(t * 13 + x * 3), 1));
      g.add(p, f);
    }
    anim.push((t, w) => { if (w.checkIndex >= i) flame.color.setRGB(4, 2.1, 0.6); else flame.color.setRGB(0.25, 0.28, 0.4); });
    return g;
  },

  goal(gl, { anim }) {
    const g = new THREE.Group(), cx = gl.x + gl.w / 2, cz = gl.z + gl.d / 2, y = gl.h;
    S.goal = [cx, y + 0.45, cz];
    // 左右の巨大な手。指先のあいだに玉の入るすきま
    const A = [], B = [], GAP = 0.56, H = y + 0.62, k = 1.75;
    const rx = 0.7071, rz = -0.7071;
    const reach = 1.36 * k;   // 根元から指先まで
    const off = (side) => {
      const turn = side < 0 ? FACE : FACE + Math.PI, c = Math.cos(turn), s = Math.sin(turn), lz = -0.33 * k;
      // 指先が (cx, cz) から画面の横へ GAP だけ離れるように根元を置く
      return { turn, p: [cx + side * rx * (GAP + reach) - s * lz, H, cz + side * rz * (GAP + reach) - c * lz] };
    };
    const L = off(-1), R = off(1);
    hand(A, '#ffffff', { p: L.p, r: [0, L.turn, 0.02], s: k });
    hand(B, '#ffffff', { p: R.p, r: [0, R.turn, 0.02], s: k });
    // 袖の衣
    const skin = [A.length, B.length];
    paintShade(A, '#e9bb98', '#8a5244'); paintShade(B, '#e2b697', '#7c4c48');
    for (const [list, o, col] of [[A, L, '#ffffff'], [B, R, '#ffffff']]) {
      const m = place(o.p, [0, o.turn, 0], k).clone();
      list.push(at(sleeve(), col).applyMatrix4(m));
      list.push(at(torus(0.66, 0.1, 8, 30), col, [-2.55, -0.08, 0], [0, Math.PI / 2, 0]).applyMatrix4(m));
    }
    paintShade(A.slice(skin[0]), '#c98c84', '#5e3640'); paintShade(B.slice(skin[1]), '#8fa6bc', '#3c4666');
    g.add(meshOf(A, M.brush()), meshOf(B, M.brush()));
    // 床の輪と、指先のあいだの火花
    const gold = new THREE.MeshBasicMaterial({ color: lin('#ffd98a').multiplyScalar(1.8), toneMapped: false });
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 48), gold)); ring.rotation.x = Math.PI / 2; ring.position.set(cx, y + 0.03, cz); g.add(ring);
    // 指先のあいだの閃光と、広がる光の筋
    const glare = (col) => new THREE.MeshBasicMaterial({ color: col, map: rayTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false });
    const rays = [['#fff0c8', 1], ['#ffffff', -0.6]].map(([col, spin]) => {
      const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glare(col))); m.rotation.x = -Math.PI / 2; m.position.set(cx, H, cz); m.renderOrder = 5; m.visible = false; g.add(m); return [m, spin];
    });
    anim.push((t) => {
      const lit = S.since ?? -1;
      for (const [m, spin] of rays) {
        m.visible = lit >= 0; if (lit < 0) continue;
        const k = 1 - Math.exp(-lit * 2.2);
        m.scale.setScalar(1 + k * (spin > 0 ? 2.8 : 1.6)); m.rotation.z = (spin > 0 ? 0.2 : 0.6) + t * 0.05 * spin;
        m.material.opacity = 0.35 + 0.65 * Math.exp(-lit * 0.9);
      }
    });
    const N = 36, sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), N), r = rng(9);
    fx(sp); sp.frustumCulled = false; g.add(sp);
    const seed = Array.from({ length: N }, () => [r(), r() * TAU, r() * 2 - 1, r()]);
    for (let i = 0; i < N; i++) sp.setColorAt(i, lin(['#ffd23f', '#ff7aa8', '#8ad86a', '#5fb8ff', '#ff9a3f'][i % 5]).multiplyScalar(2.4));
    anim.push((t, w) => {
      const lit = S.since ?? -1;
      ring.scale.setScalar(1 + 0.06 * Math.sin(t * 3));
      seed.forEach(([p, a, h, q], i) => {
        let px, py, pz, s;
        if (lit < 0) { // 触れそうで触れない所の、小さなまたたき
          const f = (p + t * 0.5) % 1; px = cx + rx * h * 0.5; pz = cz + rz * h * 0.5; py = H + Math.sin(a + t) * 0.35 * f; s = i < 10 ? 0.06 * Math.sin(Math.PI * f) : 0;
        } else {
          const v = 2.5 + q * 6, d = v * (1 - Math.exp(-lit * 1.6)) / 1.6, el = h * 1.1;
          px = cx + Math.cos(a) * Math.cos(el) * d; pz = cz + Math.sin(a) * Math.cos(el) * d; py = H + Math.abs(Math.sin(el)) * d + 0.3 - lit * lit * 0.12 * q;
          s = (0.035 + q * 0.06) * Math.max(0, 1 - lit / 5) + (i % 3 ? 0 : 0.02);
        }
        sp.setMatrixAt(i, place([px, py, pz], [t + i, t * 2, 0], s));
      });
      sp.instanceMatrix.needsUpdate = true;
    });
    return g;
  },

  mover(m, { anim }) {
    const g = new THREE.Group(), r = rng(Math.floor((m.x ?? m.a?.[0] ?? 1) * 17 + 5));
    if (m.skin === 'roller') {
      // 丸太のころ
      const p = [at(cyl(m.r, m.r, m.tall, 14), OAK, [0, m.tall / 2, 0])];
      for (const y of [0.04, m.tall - 0.04]) p.push(at(torus(m.r, 0.035, 5, 18), DARKOAK, [0, y, 0], [Math.PI / 2, 0, 0]));
      p.push(at(cyl(m.r * 0.6, m.r * 0.6, 0.03, 12), '#e9c690', [0, m.tall + 0.01, 0]), at(torus(m.r * 0.3, 0.015, 4, 16), DARKOAK, [0, m.tall + 0.03, 0], [Math.PI / 2, 0, 0]));
      const o = meshOf(p, M.wood()); g.add(o);
      const rope = meshOf([at(cyl(0.025, 0.025, 1, 5), ROPE, [0, 0.5, 0], null, 1)], M.paint()); g.add(rope);
      anim.push(() => { o.position.set(m.px, m.py, m.pz); o.rotation.y = m.pz * 3; rope.position.set(m.px, m.py + m.tall * 0.6, m.pz); rope.rotation.z = Math.PI / 2; rope.scale.y = 1.4; });
    } else if (m.type === 'tray' && m.skin === 'sledge') {
      const p = [];
      for (let i = -3; i <= 3; i++) p.push(at(box(0.25, 0.1, 1.9), i & 1 ? OAK : '#b57c48', [i * 0.27, -0.06, 0]));
      for (const z of [-0.8, 0.8]) {
        p.push(at(box(2.3, 0.18, 0.2), DARKOAK, [0, -0.22, z]), at(torus(0.3, 0.1, 6, 12, Math.PI / 2), DARKOAK, [-1.15, 0.08, z], [0, 0, Math.PI]));
        for (const x of [-0.85, 0.85]) p.push(at(cyl(0.05, 0.05, 0.55, 6), DARKOAK, [x, 0.2, z * 1.12]));
        p.push(at(box(1.9, 0.07, 0.08), ROPE, [0, 0.44, z * 1.12]));
      }
      g.add(meshOf(p, M.wood()));
      // 曳き綱。両はしの巻き胴へ
      const lines = [];
      for (const z of [-0.6, 0.6]) for (const [end, sx] of [[[m.a[0] + 2.2, m.a[1] + 0.3], 1], [[m.b[0] - 2.2, m.b[1] + 0.3], -1]]) {
        const l = fx(new THREE.Mesh(once('rope-g', () => new THREE.CylinderGeometry(0.03, 0.03, 1, 5).translate(0, 0.5, 0)), once('rope-m', () => phys({ color: ROPE, roughness: 0.8 })))); g.add(l); lines.push([l, end, sx, z]);
      }
      const deck = g.children[0];
      anim.push(() => {
        deck.position.set(m.px, m.py, m.pz);
        for (const [l, end, sx, z] of lines) {
          V3.set(end[0] - (m.px + sx * 1.1), end[1] - (m.py - 0.15), 0);
          const len = V3.length(); l.position.set(m.px + sx * 1.1, m.py - 0.15, m.pz + z); l.scale.set(1, len, 1); l.quaternion.setFromUnitVectors(S3.set(0, 1, 0), V3.normalize());
        }
      });
    } else if (m.type === 'tray' && m.wheel) {
      const p = [];
      for (let i = -3; i <= 3; i++) p.push(at(box(0.25, 0.1, 1.9), i & 1 ? OAK : '#a97444', [i * 0.27, -0.06, 0]));
      for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) p.push(at(cyl(0.045, 0.045, 0.55, 6), DARKOAK, [x, 0.22, z]));
      for (const z of [-1.02, 1.02]) limb(p, DARKOAK, [0, -0.1, z], [0, 1.6, z * 1.06], 0.05, 0.05, 5, false);
      const o = meshOf(p, M.wood()); g.add(o);
      const gate = meshOf([at(box(1.9, 0.08, 0.1), '#c9a15a', [0, 0.42, 0]), at(box(1.9, 0.08, 0.1), '#c9a15a', [0, 0.22, 0])], M.paint()); g.add(gate);
      const sides = meshOf([at(box(0.1, 0.4, 1.9), DARKOAK, [-0.95, 0.22, 0]), at(box(0.1, 0.4, 1.9), DARKOAK, [0.95, 0.22, 0])], M.wood()); g.add(sides);
      const gateF = gate.clone(); g.add(gateF);
      anim.push(() => {
        o.position.set(m.px, m.py, m.pz); sides.position.copy(o.position);
        gate.visible = !m.open.includes('n'); gateF.visible = !m.open.includes('s');
        gate.position.set(m.px, m.py, m.pz - 0.93); gateF.position.set(m.px, m.py, m.pz + 0.93);
      });
    } else if (m.type === 'wheel') {
      // 人が踏んで回す大きな車輪を模した巻き上げ機
      const p = [], R = m.r;
      for (const z of [-1.12, 1.12]) {
        p.push(at(torus(R, 0.13, 6, 48), OAK, [0, 0, z]), at(torus(R * 0.62, 0.07, 5, 36), DARKOAK, [0, 0, z]), at(cyl(0.34, 0.34, 0.2, 12), DARKOAK, [0, 0, z], [Math.PI / 2, 0, 0]));
        for (let i = 0; i < m.n * 2; i++) { const a = i / (m.n * 2) * TAU; limb(p, DARKOAK, [0, 0, z], [Math.sin(a) * R, -Math.cos(a) * R, z], 0.07, 0.07, 6, false); }
      }
      for (let i = 0; i < m.n; i++) { const a = i / m.n * TAU; p.push(at(cyl(0.08, 0.08, 2.5, 7), '#c9a15a', [Math.sin(a) * R, -Math.cos(a) * R, 0], [Math.PI / 2, 0, 0])); }
      p.push(at(cyl(0.16, 0.16, 2.9, 10), '#c9a15a', [0, 0, 0], [Math.PI / 2, 0, 0]));
      const wheel = meshOf(p, M.wood()); wheel.position.set(m.x, m.y, m.z); g.add(wheel);
      const stand = [];
      for (const z of [-1.42, 1.42]) for (const s of [-1, 1]) limb(stand, DARKOAK, [m.x + s * 2.6, GROUND, m.z + z], [m.x, m.y, m.z + z], 0.2, 0.16, 7, false);
      g.add(meshOf(stand, M.wood()));
      anim.push(() => { wheel.rotation.z = m.yaw; });
    } else if (m.type === 'tray') {
      // 籠の巻き上げ
      const p = [];
      p.push(at(cyl(1.3, 1.25, 0.1, 18), '#b98a50', [0, -0.07, 0]), at(cyl(1.22, 0.8, 0.6, 18, true), '#a97a42', [0, -0.42, 0]));
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; limb(p, i & 1 ? '#d8ac6c' : '#8f6434', [Math.cos(a) * 0.8, -0.72, Math.sin(a) * 0.8], [Math.cos(a + 0.26) * 1.24, -0.1, Math.sin(a + 0.26) * 1.24], 0.04, 0.04, 4, false); }
      for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) limb(p, ROPE, [x, 0, z], [0, 2.7, 0], 0.035, 0.035, 5, false);
      p.push(at(torus(0.16, 0.05, 5, 12), '#c9a15a', [0, 2.8, 0]), at(cyl(0.03, 0.03, 6, 5), ROPE, [0, 5.8, 0]));
      const o = meshOf(p, M.paint()); g.add(o);
      anim.push(() => o.position.set(m.px, m.py, m.pz));
    } else if (m.skin === 'turntable') {
      // 彫刻のまわし台。のみ跡が同心の輪になって回る
      const p = [at(cyl(m.r, m.r, 0.2, 40), '#ece7de', [0, -0.11, 0])];
      for (const k of [0.3, 0.6, 0.88]) p.push(at(torus(m.r * k, 0.02, 4, 48), '#9aa6c0', [0, -0.008, 0], [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push(at(box(m.r * 0.5, 0.008, 0.06), i % 3 ? '#b9c0d2' : '#d9a15a', [Math.cos(a) * m.r * 0.72, -0.004, Math.sin(a) * m.r * 0.72], [0, -a, 0])); }
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; p.push(at(cyl(0.09, 0.09, 0.26, 7), DARKOAK, [Math.cos(a) * m.r * 1.02, -0.12, Math.sin(a) * m.r * 1.02])); }
      const o = meshOf(p, M.polish()); o.position.set(m.x, m.y, m.z); g.add(o);
      anim.push(() => { o.rotation.y = m.yaw; });
    } else if (m.skin === 'bust') {
      // 彫りかけの頭。まわし台と一緒に向きを変える
      const p = [at(rough(rng(3), 0.6, 0.3, 0.6, 0.08, 2), SHADE, [0, 0.14, 0])];
      hand(p, '#fff2e2', { p: [0.12, 0.72, 0], r: [0, 0, 1.35], s: 0.3 });
      p.push(at(rough(rng(4), 0.42, 0.5, 0.42, 0.1, 3), '#d8d4ce', [0, 0.45, -0.05]));
      for (const g2 of p.slice(1)) g2.translate(0, 0, -0.05);
      const o = meshOf(p, M.polish()); o.position.set(m.x, m.y, m.z); g.add(o);
      anim.push((t, w) => { const a = w.t - (m.hit ?? -9); o.rotation.y = w.t * 0.6; o.rotation.z = a < 0.7 ? Math.sin(a * 26) * 0.14 * (1 - a / 0.7) : 0; });
    } else if (m.type === 'striker') {
      // 大木づち。ボタンで打ち上げる
      const head = [at(cyl(0.55, 0.55, 1.3, 16), OAK, [0, 0, 0], [0, 0, Math.PI / 2])];
      for (const x of [-0.56, 0.56]) head.push(at(torus(0.56, 0.06, 5, 20), '#c9a15a', [x, 0, 0], [0, Math.PI / 2, 0]));
      head.push(at(cyl(0.11, 0.14, 2.6, 8), DARKOAK, [0, 0, 1.6], [Math.PI / 2, 0, 0]));
      const o = meshOf(head, M.wood()); const pivot = new THREE.Group(); pivot.add(o); o.position.set(0, 0, -2.7); g.add(pivot);
      const pad = meshOf([at(cyl(m.r, m.r, 0.06, 28), '#b8432f', [0, 0.03, 0]), at(torus(m.r * 0.7, 0.04, 4, 32), '#ffd98a', [0, 0.065, 0], [Math.PI / 2, 0, 0]), at(cone(0.3, 0.55, 3), '#ffe9b0', [0, 0.072, -0.05], [-Math.PI / 2, 0, 0], [1, 1, 0.04])], M.paint(), false);
      pad.position.set(m.x, m.y, m.z); g.add(pad);
      pivot.position.set(m.x, m.y + 0.3, m.z + 3.4);
      anim.push((t, w) => { const a = w.t - (m.hit ?? -9); pivot.rotation.x = a >= 0 && a < 0.7 ? (a < 0.09 ? -a / 0.09 * 0.1 : -0.1 + (a - 0.09) / 0.61 * 0.85) : 0.75; });
    } else if (m.type === 'arm') {
      // 大きな絵筆
      const p = [at(cyl(0.1, 0.13, m.len * 1.5, 8), OAK, [m.len * 0.28, 0, 0], [0, 0, Math.PI / 2]), at(cyl(0.24, 0.2, 0.34, 10), '#c9a15a', [m.len * 0.98, 0, 0], [0, 0, Math.PI / 2], [1, 1, 1.3]), at(cone(0.28, 0.7, 10), '#8a6448', [m.len * 1.34, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 1.35]), at(cone(0.2, 0.34, 10), '#ff7aa8', [m.len * 1.5, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 1.35]), at(cyl(0.3, 0.34, 0.5, 14), '#b8683f', [0, -0.05, 0])];
      const o = meshOf(p, M.paint()); o.position.set(m.x, m.y + 0.3, m.z); g.add(o);
      anim.push(() => { o.rotation.y = m.yaw; });
    } else if (m.skin?.startsWith('pot-')) {
      const col = { 'pot-rose': '#ff7fa8', 'pot-leaf': '#8fd05a', 'pot-orange': '#ff9a3a', 'pot-sky': '#59b8ff' }[m.skin];
      const p = [at(cyl(m.r * 1.0, m.r * 0.76, m.tall * 0.86, 16), '#c8784c', [0, m.tall * 0.43, 0]), at(torus(m.r, 0.06, 6, 20), '#e09a68', [0, m.tall * 0.86, 0], [Math.PI / 2, 0, 0]), at(cyl(m.r * 0.93, m.r * 0.93, 0.04, 16), col, [0, m.tall * 0.87, 0]), at(box(0.12, m.tall * 0.5, 0.05), col, [m.r * 0.6, m.tall * 0.62, m.r * 0.68], [0, 0.72, 0])];
      limb(p, OAK, [0.05, m.tall * 0.8, 0], [-0.3, m.tall + 0.55, -0.12], 0.04, 0.035, 6, false);
      const o = meshOf(p, M.paint()); o.position.set(m.x, m.y, m.z); g.add(o);
      anim.push((t, w) => { const a = w.t - (m.hit ?? -9); o.scale.set(1, a >= 0 && a < 0.6 ? 1 + Math.sin(a * 28) * 0.22 * (1 - a / 0.6) : 1, 1); });
    } else return null;
    return g;
  },

  build(kit) {
    const { lv, world, group, anim } = kit, r = rng(1475);
    S.won = 0;
    anim.push((t) => { if (!S.won) S.t0 = null; S.since = S.won ? t - (S.t0 ??= t) : -1; });
    const stone = [], polish = [], wood = [], paint = [], glow = [], fire = [], chisel = [];
    // 道の上の点。景色が手前に立って道を隠さないように調べる
    const path = [...[...lv.cells.values()].map((c) => [c.x + 0.5, c.h[0], c.z + 0.5]), ...lv.sheets.flatMap((s) => s.pts.filter((_, n) => n % 3 === 0).map((p) => [...p]))];
    for (let k = 0; k <= 10; k++) path.push([16 - k, 8 - k * 0.3, 16.5]);
    for (let y = 5; y <= 11; y += 1.5) path.push([-3, y, -8.5]);
    for (let y = 11; y <= 18; y += 1) path.push([-7.5, y, -24]);
    const fits = (x, z, top, rad) => path.every(([px, py, pz]) => {
      const dx = x - px, dz = z - pz;
      if (Math.hypot(dx, dz) < rad + 0.75) return top < py - 0.4;
      const u = (dx + dz) * 0.7071, lat = Math.abs(dx - dz) * 0.7071;
      return u <= 0 || lat > rad + 0.8 || top < py + 0.55 * u;
    });

    // 地面。大理石の粉が積もった石切り場の底
    const gmap = canvasTex(1024, (g, s) => {
      const q = rng(5); veins(g, s, q, '#cbc8c4', '110,118,140', ['120,140,180', '255,238,214'], 10);
      for (let k = 0; k < 1400; k++) { const x = q() * s, y = q() * s, w = 2 + q() * q() * 18; g.fillStyle = 'rgba(70,84,120,.35)'; g.beginPath(); g.ellipse(x + 3, y + 4, w, w * 0.7, q() * 3, 0, TAU); g.fill(); const v = 215 + q() * 40 | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.beginPath(); g.ellipse(x, y, w, w * 0.7, q() * 3, 0, TAU); g.fill(); }
    });
    gmap.repeat.set(20, 20);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), phys({ map: gmap, bumpMap: gmap, bumpScale: 3, roughness: 0.85 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(5, GROUND, -12); ground.receiveShadow = true; group.add(ground); S.ground = ground;

    // 遠くの海と空。道より奥の地面はここで切れる
    const sea = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { wall: { value: new THREE.Vector4(0, 0, 1, 60) }, coast: { value: 0.3 }, on: { value: 1 }, time: { value: 0 }, ground: { value: new THREE.Vector4(0, 1, 0, 0) }, proj: { value: new THREE.Matrix4() } },
      vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform float on, time, coast; uniform vec4 wall, ground; uniform mat4 proj; varying vec2 p;
        float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233))) * 43758.5453); }
        float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          float jag = (n(vec2(p.x * 7.0, 3.0)) - 0.5) * 0.09 + (n(vec2(p.x * 31.0, 1.0)) - 0.5) * 0.03, horizon = 0.68;
          if (on < 0.5) discard;
          vec3 ray = vec3((p.x + proj[2][0]) / proj[0][0], (p.y + proj[2][1]) / proj[1][1], -1.0);
          float z = -ground.w / dot(ground.xyz, ray);
          float zw = -wall.w / dot(wall.xyz, ray) * (1.0 + jag * 0.5);
          if (zw <= 0.0 || (z > 0.0 && z < zw)) discard;
          vec4 q = proj * vec4(ray * zw, 1.0);
          gl_FragDepth = clamp(q.z / q.w * 0.5 + 0.5, 0.0, 0.99999);
          float d = clamp((p.y - coast - jag) / max(0.08, horizon - coast), 0.0, 1.0);
          vec3 c = mix(vec3(0.015, 0.13, 0.33), vec3(0.2, 0.46, 0.68), pow(clamp(d, 0.0, 1.0), 1.6));
          float w = n(vec2(p.x * 40.0 + time * 0.3, p.y * 190.0));
          c += vec3(1.0, 0.82, 0.55) * smoothstep(0.66, 0.9, w) * (0.12 + 0.7 * exp(-pow((p.x - 0.45) * 3.0, 2.0)));
          c = mix(vec3(0.12, 0.34, 0.54), c, smoothstep(0.0, 0.2, d));
          if (p.y > horizon) {
            float k = (p.y - horizon) / (1.0 - horizon);
            c = mix(vec3(0.95, 0.66, 0.45), vec3(0.16, 0.36, 0.72), smoothstep(0.0, 0.8, k));
            float cl = n(vec2(p.x * 5.0 + time * 0.02, p.y * 17.0)) * 0.7 + n(vec2(p.x * 17.0, p.y * 40.0)) * 0.3;
            c = mix(c, vec3(1.0, 0.92, 0.82), smoothstep(0.55, 0.8, cl));
            // 対岸の青い山並み
            if (k < 0.1 + n(vec2(p.x * 6.0, 9.0)) * 0.32 - 0.12) c = vec3(0.19, 0.3, 0.52);
          }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    })));
    sea.frustumCulled = false; group.add(sea); S.sea = sea;
    // 画面の上の端は空の色に溶かす。岸で切れた道の先が浮いて見えないように
    const mist = new THREE.ShaderMaterial({ uniforms: sea.material.uniforms, vertexShader: sea.material.vertexShader, transparent: true, depthTest: false, depthWrite: false,
      fragmentShader: sea.material.fragmentShader.replace(/vec3 ray[\s\S]*?gl_FragDepth[^;]*;/, '').replace('gl_FragColor = vec4(c, 1.0);', 'gl_FragColor = vec4(c, 0.95 * smoothstep(0.7, 0.9, p.y));') });
    const veilTop = fx(new THREE.Mesh(sea.geometry, mist)); veilTop.frustumCulled = false; veilTop.renderOrder = 9; group.add(veilTop);

    // 石切り場の段々と、切り出した石
    const block = (x, z, y0, w, h, d, col = PALE, turn = 0) => {
      if (!fits(x, z, y0 + h, Math.max(w, d) * 0.6)) return false;
      // 同じ箱が並ばないように、角の欠けと傾き、上に残った石を混ぜる
      const q = r(), tilt = q < 0.25 ? (r() - 0.5) * 0.16 : 0;
      stone.push(at(rough(r, w, h, d, 0.12 + q * 0.3, 2), q > 0.82 ? '#cfc4b4' : col, [x, y0 + h / 2, z], [tilt, turn + (r() - 0.5) * 0.2, tilt * 0.6]));
      if (r() < 0.3 && fits(x, z, y0 + h + d * 0.6, Math.max(w, d) * 0.6)) stone.push(at(rough(r, w * (0.35 + r() * 0.35), d * (0.2 + r() * 0.4), d * (0.35 + r() * 0.35), 0.25, 2), q > 0.5 ? SHADE : col, [x + (r() - 0.5) * w * 0.3, y0 + h + d * 0.14, z + (r() - 0.5) * d * 0.3], [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3]));
      return true;
    };
    for (let i = 0; i < 260; i++) {
      // 奥ほど高い段
      const x = 4 + r() * 34, z = -2 + r() * 40, h = 0.7 + r() * r() * 2.4;
      if (r() < 0.3) block(Math.round(x / 2.4) * 2.4, Math.round(z / 2.4) * 2.4, GROUND, 2.3, h, 2.3, [PALE, '#e6e9f2', '#f6efe4', SHADE][i % 4]);
    }
    // 段に切り出した大理石の山。壁は縦ののみ筋、日の当たらない面は青い
    const benches = [];
    const mountain = (mx, mz, H, R) => {
      const N = 20, shape = Array.from({ length: N }, () => 0.72 + r() * 0.5);
      for (let lvl = 0; lvl * 2.1 < H; lvl++) {
        const y0 = lvl * 2.1, top = y0 + 2.1, k = 1 - y0 / (H + 1.5), ring = shape.map((v, i) => {
          const a = i / N * TAU; let q = R * k * v * (0.92 + r() * 0.16);
          while (q > 0.6 && !fits(mx + Math.cos(a) * q, mz + Math.sin(a) * q, top, 0.7)) q *= 0.85;
          return [mx + Math.cos(a) * q, mz + Math.sin(a) * q];
        });
        if (!fits(mx, mz, top, 0.5)) break;
        const peak = top + 2.1 >= H, ys = ring.map(() => top + (peak ? r() * 0.9 : (r() - 0.5) * 0.25));
        const pos = [], uv = [], col = [];
        const push = (v, u, c) => { pos.push(...v); uv.push(...u); col.push(c.r, c.g, c.b); };
        const lit = new THREE.Color(), cap = lin('#fffaf0'), mid = [mx, top + (peak ? 0.7 : 0), mz];
        let run = 0;
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N, A = ring[i], B = ring[j], len = Math.hypot(B[0] - A[0], B[1] - A[1]), u0 = run / 4, u1 = (run += len) / 4;
          const sun = ((B[1] - A[1]) - (A[0] - B[0]) * 0.23) / (len || 1);
          lit.copy(lin('#93a6da')).lerp(lin('#fff4e2'), THREE.MathUtils.clamp(sun * 0.8 + 0.45, 0, 1));
          const a0 = [A[0], y0 - 0.1, A[1]], b0 = [B[0], y0 - 0.1, B[1]], a1 = [A[0], ys[i], A[1]], b1 = [B[0], ys[j], B[1]];
          push(a0, [u0, 0], lit); push(a1, [u0, 1], lit); push(b0, [u1, 0], lit); push(b0, [u1, 0], lit); push(a1, [u0, 1], lit); push(b1, [u1, 1], lit);
          push(mid, [mx / 7, 0.88], cap); push(b1, [B[0] / 7, 0.95], cap); push(a1, [A[0] / 7, 0.95], cap);
        }
        const g = new THREE.BufferGeometry();
        for (const [n, a, d] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, d));
        g.computeVertexNormals(); benches.push(g);
      }
    };
    for (const m of [[3, 41, 17, 13], [41, -1, 15, 13], [7, 25, 8, 8], [24, 3, 9, 8], [12, 14, 5, 5], [-24, 16, 19, 12], [16, -38, 16, 12], [-30, -30, 18, 13], [44, 30, 12, 10], [20, -14, 12, 9]]) mountain(...m);
    group.add(meshOf(benches, once('m-bench', () => phys({ map: pic('bench'), bumpMap: pic('bench'), bumpScale: 3, vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }))));
    // 糸杉と灌木。白い石の間の濃い緑
    const tree = (x, z, y, h) => {
      if (!fits(x, z, y + h, h * 0.18) || y === GROUND && x > -14 && x < 9 && z > -10 && z < 20) return;   // 工房の中には生やさない
      wood.push(at(cyl(0.1, 0.14, h * 0.2, 6), DARKOAK, [x, y + h * 0.1, z]));
      wood.push(at(once('cypress', () => new THREE.LatheGeometry([[0.001, 0], [0.55, 0.06], [1, 0.28], [0.88, 0.55], [0.5, 0.8], [0.001, 1]].map(([px, py]) => new THREE.Vector2(px, py)), 9)).clone(), r() < 0.5 ? '#4c7c50' : '#5e8c52', [x, y + h * 0.16, z], [0, r() * 3, 0], [h * 0.17, h, h * 0.17]));
    };
    for (let i = 0; i < 130; i++) {
      const x = -26 + r() * 70, z = -18 + r() * 66, h = 1.6 + r() * 2.6;
      tree(x, z, GROUND, h);
    }
    for (const [x, z, y] of [[31, 6, 5.6], [33, 12, 5.6], [8, 34, 6.8], [-2, 36, 6.8], [27, 30, 5.6]]) for (let i = 0; i < 4; i++) tree(x + r() * 3, z + r() * 3, y, 2.5 + r() * 2);
    for (let i = 0; i < 260; i++) { const x = -14 + r() * 50, z = -10 + r() * 46, k = 0.2 + r() * 0.45; if (!(x < 10 && z < 19) && fits(x, z, k, k)) wood.push(at(once('tuft', () => new THREE.IcosahedronGeometry(0.8, 1)).clone().scale(k * 1.4, k * 0.9, k * 1.4), ['#6f8a4a', '#8ca05a', '#a89858'][i % 3], [x, k * 0.3, z])); }

    // くさびの穴が並ぶ、割りかけの石
    for (const [x, z, y, t] of [[27.5, 24, 0, 0.3], [25.5, 14, 0, -0.2], [13, 24, 0, 0.1], [11, 9, 0, 0]]) {
      const h = Math.max(1.6, 4 - (x + z) / 30);
      if (block(x, z, y, 3, h, 1.8, PALE, t)) for (let k = -2; k <= 2; k++) paint.push(at(box(0.16, 0.05, 0.34), '#54607c', [x + Math.cos(t) * k * 0.5, y + h + 0.01, z - Math.sin(t) * k * 0.5], [0, t, 0]), at(cone(0.09, 0.4, 4), '#6b5138', [x + Math.cos(t) * k * 0.5, y + h + 0.18, z - Math.sin(t) * k * 0.5], [Math.PI, 0, 0]));
    }
    // 玉が出てきた、二つに割れた石
    for (const side of [-1, 1]) {
      const x = 22.5 + side * 0.95, z = 29.15, up = 1.9;
      stone.push(at(rough(rng(70 + side), 0.85, 1.3, 1.05, 0.22, 4), '#c6c9d6', [x, 8.55 + up, z], [0.1, 0, -side * 0.45]));
      polish.push(at(ball(0.44, 18, 12), '#8d9cc4', [x - side * 0.46, 8.62 + up, z - 0.02], [0, 0, -side * 0.45], [0.12, 1, 1]));
    }
    // 足もとの石くず
    for (let i = 0; i < 600; i++) {
      const x = -14 + r() * 46, z = -30 + r() * 64, s = 0.08 + r() * r() * 0.5;
      if (fits(x, z, s, s)) stone.push(at(once('chip-g', () => new THREE.TetrahedronGeometry(1)), r() < 0.5 ? PALE : SHADE, [x, s * 0.4, z], [r() * 6, r() * 6, r() * 6], s));
    }
    // 道の下の大きな面に、切り残しの段を張り出させる
    const taken = new Set([...lv.cells.values()].map((c) => c.x + ',' + c.z));
    let ledges = 0;
    for (const c of lv.cells.values()) for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const top = c.h[0];
      if (c.h[0] > 7 || ledges > 12 || taken.has((c.x + dx) + ',' + (c.z + dz)) || r() < 0.4) continue;
      const y = top - 0.9 - r() * Math.min(4, top * 0.6), out = 0.14 + r() * 0.22, w = 0.6 + r() * 0.9, h = 0.3 + r() * 0.8;
      const x = c.x + (dx ? 1 + out / 2 - 0.05 : 0.5), z = c.z + (dz ? 1 + out / 2 - 0.05 : 0.5);
      if (!fits(x, z, y + h / 2, out)) continue;
      ledges++;
      stone.push(at(rough(r, dx ? out : w, h, dz ? out : w, 0.08, 2), r() < 0.5 ? '#ece3d4' : '#c9c2c4', [x, y, z]));
    }
    // そりの坂道と、下に並ぶ丸太
    for (let k = 0; k < 17; k++) {
      const x = 16.4 - k * 0.66, y = 8 - (16 - x) * 0.3 - 0.62;
      wood.push(at(cyl(0.2, 0.2, 2.7, 9), k & 1 ? OAK : DARKOAK, [x, y, 16.5], [Math.PI / 2, 0, 0]));
      if (k % 3 === 0) for (const z of [15.4, 17.6]) post(wood, x, z, GROUND, y - 0.1, 0.14);
    }
    for (const z of [15.35, 17.65]) limb(wood, DARKOAK, [16.4, 7.3, z], [5.8, 4.1, z], 0.13, 0.13, 6, false);
    // 巻き胴
    for (const [x, y] of [[18.2, 8.3], [3.8, 5.3]]) for (const z of [14.7, 18.3]) {
      post(wood, x, z, GROUND, y + 0.4, 0.22); wood.push(at(cyl(0.36, 0.36, 0.7, 12), OAK, [x, y, z]));
      for (let k = 0; k < 5; k++) paint.push(at(torus(0.38, 0.035, 4, 16), ROPE, [x, y - 0.22 + k * 0.1, z], [Math.PI / 2, 0, 0]));
      limb(wood, DARKOAK, [x - 0.9, y + 0.4, z], [x + 0.9, y + 0.4, z], 0.06, 0.06, 6);
    }

    // ---- 工房。彫りかけの巨大な石 ----
    const monument = (x, z, w, h, d, kind, seed) => {
      const q = rng(seed);
      stone.push(at(rough(q, w * 1.15, 0.6, d * 1.15, 0.12, 3), SHADE, [x, 0.3, z]));
      // 下と背は荒いまま、手前の面から形が出てくる
      const bx = x - 0.45 * 0.7, bz = z - 0.45 * 0.7;
      stone.push(at(rough(q, w * 0.8, h, d * 0.55, 0.16, 6), '#e9e7e2', [bx, 0.6 + h / 2, bz], [0, FACE, 0]));
      for (let i = 0; i < 9; i++) stone.push(at(rough(q, 0.5 + q() * 0.9, 0.4 + q() * 0.8, 0.6, 0.14, 2), i & 1 ? PALE : SHADE, [bx + (q() - 0.5) * w * 0.7, 0.7 + q() * h * (i < 3 ? 1.02 : 0.4), bz - (q() - 0.5) * w * 0.7], [q(), FACE + q(), q()]));
      const fxp = x + 0.35, fzp = z + 0.35, top = 0.6 + h;
      if (kind === 'hand') {
        hand(polish, PALE, { p: [fxp - 0.5, top - 2.2, fzp + 0.3], r: [0, FACE, 1.05], s: 1.25 });
      } else if (kind === 'face') {
        torso(polish, chisel, '#f6efe4', [fxp - 0.2, top - 3.6, fzp - 0.1], 1.25, q);
      } else if (kind === 'drape') {
        const dg = drapery(w * 0.75, h * 0.7, 4, seed);
        polish.push(at(dg, '#f1ece4', [fxp, top - h * 0.42, fzp], [0, FACE, 0], [1, 1, 0.65]));
      }
      // 彫る前の下描きの線と、足場の丸太
      for (const s of [-1, 1]) { const px = x + s * (w * 0.62) * 0.7, pz = z - s * (w * 0.62) * 0.7; post(wood, px, pz, GROUND, top - 0.6, 0.09, OAK); }
      limb(wood, OAK, [x - w * 0.43, h * 0.55, z + w * 0.43], [x + w * 0.43, h * 0.55, z - w * 0.43], 0.06, 0.06, 6, false);
    };
    monument(-6.4, 9.2, 3.4, 7.2, 2.6, 'face', 4);
    monument(-6.0, 1.8, 3.0, 6.4, 2.4, 'hand', 8);
    monument(-6.6, -4.2, 3.4, 7.6, 2.4, 'drape', 12);
    monument(3.0, -15.2, 3.0, 5.4, 2.2, 'face', 16);
    monument(9.0, -5.5, 3.2, 4.2, 2.2, 'drape', 20);
    monument(8.4, 2.6, 2.6, 3.4, 2.0, 'hand', 24);
    // 工房の柱と梁
    for (let z = 14; z >= -14; z -= 7) post(wood, -10.5, z, GROUND, 10, 0.28);
    limb(wood, DARKOAK, [-10.5, 9.8, 14], [-10.5, 9.8, -14], 0.2, 0.2, 7, false);
    // 作業台と道具
    const bench = (x, z, y = GROUND) => {
      wood.push(at(box(2.2, 0.16, 0.9), OAK, [x, y + 0.9, z], [0, FACE, 0]));
      for (const [a, b] of [[-0.9, -0.3], [0.9, -0.3], [-0.9, 0.3], [0.9, 0.3]]) post(wood, x + (a + b) * 0.707, z + (b - a) * 0.707, y, y + 0.86, 0.06);
      for (let i = 0; i < 6; i++) { const s = -0.8 + i * 0.3; paint.push(at(cyl(0.035, 0.02, 0.5, 6), '#8fa0b8', [x + s * 0.707, y + 1.03, z - s * 0.707], [Math.PI / 2, 0, FACE + (r() - 0.5)])); }
      wood.push(at(cyl(0.2, 0.2, 0.34, 10), DARKOAK, [x + 0.62, y + 1.16, z - 0.62]), at(cyl(0.05, 0.05, 0.4, 6), OAK, [x + 0.62, y + 1.5, z - 0.62]));
    };
    bench(-4.6, 5.8); bench(6.2, -2);
    // かくれた遊び。パンと水差し
    paint.push(at(box(0.9, 0.03, 0.7), '#e8d6b0', [-4.9, 1.0, 6.1], [0, FACE, 0]), at(ball(0.2, 12, 8), '#c98a46', [-4.75, 1.14, 5.95], null, [1.3, 0.75, 0.9]), at(cyl(0.1, 0.17, 0.36, 10), '#6f8f6a', [-5.25, 1.2, 6.45]), at(cyl(0.05, 0.07, 0.16, 8), '#6f8f6a', [-5.25, 1.45, 6.45]));
    // かけらから丸めた小さなビー玉の籠
    for (const [x, y, z] of [[5.1, GROUND, 6.8], [-7.8, 11, -20.6]]) {
      const yy = y === GROUND ? y : y;
      if (y === GROUND) wood.push(at(cyl(0.55, 0.4, 0.5, 14, true), '#a97a42', [x, yy + 0.25, z]), at(torus(0.55, 0.06, 5, 20), '#d8ac6c', [x, yy + 0.5, z], [Math.PI / 2, 0, 0]));
      if (y === GROUND) for (let i = 0; i < 34; i++) polish.push(at(ball(0.11, 10, 7), ['#3f7fd0', '#f3f1ec', '#d8604a', '#59a878', '#e8b84a'][i % 5], [x + (r() - 0.5) * 0.7, yy + 0.4 + r() * 0.16, z + (r() - 0.5) * 0.7]));
    }
    // 石の中の小鳥
    {
      const x = 4.6, z = 11.6;
      stone.push(at(rough(r, 1.1, 1.2, 0.9, 0.14, 3), SHADE, [x, 0.6, z], [0, FACE, 0]));
      polish.push(at(ball(0.24, 12, 9), PALE, [x + 0.2, 1.36, z + 0.2], null, [1.3, 1, 1]), at(ball(0.15, 10, 8), PALE, [x + 0.43, 1.6, z]), at(cone(0.05, 0.16, 6), '#d8a050', [x + 0.55, 1.6, z - 0.12], [0, 0, -Math.PI / 2]), at(ball(0.025, 6, 5), '#222', [x + 0.54, 1.65, z + 0.05]));
    }
    // 眠る猫。石の上で丸くなって、しっぽだけ動く
    const cat = (x, y, z) => {
      const p = [at(ball(0.42, 14, 10), '#d99a5a', [0, 0.26, 0], null, [1.25, 0.66, 1]), at(ball(0.22, 12, 9), '#e2a866', [0.42, 0.34, 0.2]), at(cone(0.07, 0.14, 4), '#c98648', [0.38, 0.55, 0.14]), at(cone(0.07, 0.14, 4), '#c98648', [0.52, 0.53, 0.28]), at(torus(0.05, 0.012, 4, 8, Math.PI), '#4a2e1e', [0.55, 0.36, 0.38], [0, 0.8, Math.PI])];
      const body = meshOf(p, M.paint()); body.position.set(x, y, z); group.add(body);
      const tl = []; for (let i = 0; i < 9; i++) tl.push(at(ball(0.08, 8, 6), i > 6 ? '#fff0d8' : '#c98648', [-0.4 + i * 0.1, 0.1, 0.3 + Math.sin(i / 3) * 0.2]));
      const tail = meshOf(tl, M.paint()); tail.position.set(x, y, z); group.add(tail);
      anim.push((t) => { body.scale.y = 1 + Math.sin(t * 2) * 0.035; tail.rotation.y = Math.sin(t * 1.3) * 0.22; });
    };
    for (const [x, z] of [[24.6, 20.4], [25.4, 22]]) if (block(x, z, 8, 1.6, 1.3, 1.6, PALE, 0.4) || block(x, z, 0, 1.6, 8.6, 1.6)) { cat(x, fits(x, z, 9.3, 1) ? 9.35 : 8.65, z); break; }

    // ---- 足場。丸太を縄で結んで組む ----
    const scaf = [];
    const scaffold = (x0, x1, z0, z1, top) => {
      for (const x of [x0 - 0.3, x1 + 0.3]) for (const z of [z0 - 0.3, z1 + 0.3]) {
        post(scaf, x, z, GROUND, top - 0.3, 0.17);
        for (let y = 3; y < top - 0.5; y += 3.6) scaf.push(at(torus(0.2, 0.06, 4, 12), ROPE, [x, y, z], [Math.PI / 2, 0, 0]));
      }
      for (let y = 3; y < top; y += 3.6) {
        for (const z of [z0 - 0.3, z1 + 0.3]) { limb(scaf, OAK, [x0 - 0.3, y, z], [x1 + 0.3, y, z], 0.09, 0.09, 6, false); limb(scaf, DARKOAK, [x0 - 0.3, y, z], [x1 + 0.3, Math.min(top - 0.5, y + 3.6), z], 0.07, 0.07, 5, false); }
        for (const x of [x0 - 0.3, x1 + 0.3]) limb(scaf, OAK, [x, y, z0 - 0.3], [x, y, z1 + 0.3], 0.09, 0.09, 6, false);
      }
      for (let x = x0 + 0.2; x < x1; x += 1.4) limb(scaf, DARKOAK, [x, top - 0.55, z0], [x, top - 0.55, z1], 0.11, 0.11, 6, false);
    };
    scaffold(-11, -4, -11, -6, 11);
    scaffold(-12, -3, -23, -14, 11);
    scaffold(-11, -4, -33, -25, 18);
    scaffold(-14, 0, -47, -33, 17.6);
    scaffold(-10, -4, -54, -47, 18);
    // 籠を吊る滑車の梁
    post(wood, -5.6, -10.4, GROUND, 18.6, 0.2); limb(wood, DARKOAK, [-5.8, 18.4, -10.5], [-2.6, 18.4, -8.3], 0.17, 0.17, 7); wood.push(at(torus(0.4, 0.1, 6, 20), OAK, [-3, 18.1, -8.5], [0, FACE, 0]));
    // はしご
    const ladder = (x, z, y0, y1) => { for (const s of [-0.35, 0.35]) limb(wood, OAK, [x + s, y0, z], [x + s, y1, z - 0.9], 0.06, 0.06, 6, false); for (let y = y0 + 0.4; y < y1; y += 0.45) limb(wood, DARKOAK, [x - 0.35, y, z - 0.9 * (y - y0) / (y1 - y0)], [x + 0.35, y, z - 0.9 * (y - y0) / (y1 - y0)], 0.04, 0.04, 5, false); };
    ladder(-12.6, -15, 0, 11); ladder(-13.2, -28, 11, 18.4); ladder(-1.2, -26, 0, 11);
    // 板の上の漆喰と絵の具のこぼれ。足場の仕事の跡
    for (const [x0, x1, z0, z1] of [[-11, -4, -11, -6], [-12, -3, -23, -14]]) for (let i = 0; i < 48; i++) {
      const x = x0 + 0.3 + r() * (x1 - x0 - 0.6), z = z0 + 0.3 + r() * (z1 - z0 - 0.6), k = i % 11, q = 0.03 + r() * r() * 0.22;
      paint.push(at(cyl(q, q, 0.006, 7), k === 0 ? '#e07a98' : k === 1 ? '#6ea8d8' : k < 4 ? '#f4ead8' : '#e6d8c2', [x, 11.004 + i * 0.00002, z], [0, r() * 3, 0], [1, 1, 0.5 + r()]));
    }
    // ろうそく。足場のふちと、打ち上がる先の吊り輪
    for (let i = 0; i < 9; i++) { candle(paint, fire, -11.75, 11, -22.6 + i * 1.02, 0.3 + r() * 0.5); }
    for (let i = 0; i < 6; i++) candle(paint, fire, -10.8 + i * 0.4, 11, -10.8, 0.3 + r() * 0.5);
    for (let i = 0; i < 7; i++) candle(paint, fire, -10.75, 18, -32 + i * 1.1, 0.3 + r() * 0.4);
    {
      const c = [-7.5, 14.1, -13.4], R = 1.75;
      paint.push(at(torus(R, 0.09, 6, 44), '#c9a15a', c));
      paint.push(at(torus(R + 0.24, 0.035, 5, 44), '#c9a15a', c));
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; candle(paint, fire, c[0] + Math.cos(a) * (R + 0.12), c[1] + Math.sin(a) * (R + 0.12), c[2], 0.26); }
      for (const s of [-1, 1]) limb(paint, ROPE, [c[0] + s * 1.3, c[1] + 1.3, c[2]], [c[0], 20, c[2]], 0.025, 0.025, 4, false);
    }
    // 絵の具の壺・桶・小さな足あと
    for (let i = 0; i < 46; i++) {
      const x = i < 23 ? -13.4 - r() * 0.5 : -0.6 + r() * 0.5, z = -33.5 - r() * 13, y = 18 + 0.6 * ((x + 7) / 7) ** 4;
      paint.push(at(cyl(0.2, 0.15, 0.34, 10), '#b8744c', [x, y + 0.17, z]), at(cyl(0.18, 0.18, 0.02, 10), ['#ff7fa8', '#8fd05a', '#ff9a3a', '#59b8ff', '#ffd23f'][i % 5], [x, y + 0.35, z]));
    }
    for (let i = 0; i < 12; i++) { const z = -26 - i * 0.55, x = -9.6 + (i & 1) * 0.3 + Math.sin(i * 0.4) * 0.3, col = i < 6 ? '#ff7fa8' : '#59b8ff'; paint.push(at(ball(0.09, 8, 6), col, [x, 18.0, z], null, [1, 0.06, 1.5])); for (let k = -1; k <= 1; k++) paint.push(at(ball(0.033, 6, 4), col, [x + k * 0.08, 18.0, z - 0.19], null, [1, 0.1, 1])); }

    // ---- 天井の建物の枠。大きな肋と窓の形 ----
    for (const z of [-33.5, -40, -46.5]) {
      for (const [x, s] of [[-15.2, 1], [1.2, -1]]) {
        post(stone, x, z, GROUND, 18.6, 0.4, '#e9dfca');
        stone.push(at(box(1.2, 0.3, 1.2), '#f2e8d4', [x, 18.7, z]), at(ball(0.3, 10, 8), '#d8b46a', [x, 19.1, z]));
      }
    }
    // 奥の半円の壁画
    const lunettes = [];
    for (const [x, z, R] of [[-13.8, -56, 4.2], [-4, -62, 5], [4.5, -52, 3.6]]) {
      for (const k of [1, 0.84]) stone.push(at(torus(R * k, 0.26, 6, 36, Math.PI), k === 1 ? '#efe4cd' : '#d9c08a', [x, 18, z], [0, FACE, 0]));
      for (const s of [-1, 1]) post(stone, x + s * R * 0.707, z - s * R * 0.707, GROUND, 18, 0.36, '#e9dfca');
      stone.push(at(box(R * 2.3, 0.4, 0.7), '#f2e8d4', [x, 17.8, z], [0, FACE, 0]));
      lunettes.push([x, z, R * 0.82]);
    }
    this.lunettes(group, anim, lunettes);

    group.add(meshOf(stone, M.stone()), meshOf(polish, M.polish()), meshOf(wood, M.wood()), meshOf(paint, M.paint()));
    // 足場の丸太は、奥ほどろうそくの明かりに溶ける
    const fade = { near: { value: 40 }, amount: { value: 0 }, col: { value: lin('#c99a72') } };
    const thin = M.wood().clone();
    thin.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { fadeNear: fade.near, fadeAmount: fade.amount, fadeCol: fade.col });
      sh.fragmentShader = 'uniform float fadeNear, fadeAmount; uniform vec3 fadeCol;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fadeCol, fadeAmount * 0.92 * smoothstep(fadeNear, fadeNear + 11.0, vViewPosition.z));`);
    };
    group.add(meshOf(scaf, thin)); S.fade = fade;
    this.deck(group);
    if (chisel.length) group.add(meshOf(chisel, M.chisel()));
    if (glow.length) group.add(meshOf(glow, M.glow(), false));

    // ろうそくの炎
    const flames = new THREE.InstancedMesh(ball(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: lin('#ffb347').multiplyScalar(3.4), toneMapped: false }), fire.length);
    fx(flames); flames.frustumCulled = false; group.add(flames);
    anim.push((t) => { fire.forEach(([x, y, z], i) => flames.setMatrixAt(i, place([x, y, z], [0, 0, Math.sin(t * 7 + i * 1.7) * 0.18], [1, 1.9 + 0.35 * Math.sin(t * 11 + i * 2.3), 1]))); flames.instanceMatrix.needsUpdate = true; });

    // 高窓の光。斜めの柱と、床に落ちる光
    const light = new THREE.SpotLight('#ffe6b8', 0, 0, 0.3, 0.45, 0);
    const beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 3.6, 1, 32, 1, true), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { on: { value: 0 } },
      vertexShader: 'varying float y; varying vec3 n, e; void main(){ y = position.y + 0.5; n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position,1.0); e = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform float on; varying float y; varying vec3 n, e; void main(){ float k = pow(abs(dot(normalize(n), normalize(e))), 2.0); gl_FragColor = vec4(vec3(1.0, 0.78, 0.46), on * k * (0.04 + 0.2 * y)); }',
    })));
    beam.frustumCulled = false; beam.visible = false; group.add(light, light.target, beam);
    S.room = { light, beam, on: 0, aim: new THREE.Vector3(0, 5, 12) };
    // 玉の縁の光。どの場面でも玉を見失わないように
    const halo = fx(new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 16), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { col: { value: new THREE.Color('#fff0c0') } },
      vertexShader: 'varying vec3 n, e; void main(){ n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position,1.0); e = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform vec3 col; varying vec3 n, e; void main(){ float d = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(col, smoothstep(0.0, 0.3, d) * pow(1.0 - d, 1.6) * 2.4); }',
    })));
    halo.frustumCulled = false; group.add(halo); S.halo = halo;
    this.chisels(group, anim);
    this.chips(group, anim);
    this.emerging(group, anim);
    this.sledgeHaulers(group, anim);
    this.birds(group, anim);
    this.paintLayer(group, anim);
    this.vaultLayer(group, anim);

    // 背景の丸天井。場面ごとに空の色を変え、ゴールで色が走る
    const dome = fx(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: lin('#6f9bd6') }, low: { value: lin('#f6efe2') }, burst: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, low; uniform float burst, time; varying vec3 p;
        float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233))) * 43758.5453); }
        float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec3 d = normalize(p);
          float k = smoothstep(-0.75, -0.1, d.y);
          vec3 c = mix(low, top, k);
          float cl = n(vec2(atan(d.z,d.x)*5.0 + time*0.02, d.y*14.0)) * 0.65 + n(vec2(atan(d.z,d.x)*13.0, d.y*34.0)) * 0.35;
          c += (cl - 0.5) * 0.14;
          float a = atan(d.z, d.x) * 4.0 + d.y * 9.0 - time * 0.9 + cl * 3.0;
          vec3 rain = 0.5 + 0.5 * cos(a + vec3(0.0, 2.1, 4.2));
          c = mix(c, rain * 0.45 + vec3(0.2, 0.16, 0.1), burst * 0.6);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    })));
    dome.renderOrder = -10; dome.frustumCulled = false; group.add(dome); S.dome = dome;
  },

  // のみと木づち。彫る石の道のわきで打ち続ける
  chisels(group, anim) {
    const RZ = [9, 6, 3];
    RZ.forEach((z, k) => {
      const g = new THREE.Group(), tool = [];
      limb(tool, '#8fa0b8', [0, 0, 0], [0.5, 0.55, 0], 0.035, 0.07, 8, false);
      limb(tool, OAK, [0.5, 0.55, 0], [0.82, 0.9, 0], 0.11, 0.1, 9);
      const ch = meshOf(tool, M.paint()); g.add(ch);
      const mal = []; limb(mal, DARKOAK, [0, 0, 0], [0.95, 0, 0], 0.07, 0.07, 7); mal.push(at(cyl(0.3, 0.3, 0.42, 14), OAK, [0.02, 0, 0], [Math.PI / 2, 0, 0]));
      const mallet = meshOf(mal, M.wood()); const piv = new THREE.Group(); piv.position.set(1.9, 0.9, 0); mallet.position.set(-0.95, 0, 0); piv.add(mallet); g.add(piv);
      g.position.set(2.85, 5.35, z - 0.3); group.add(g);
      let shown = 0, last = -9;
      anim.push((t, w) => {
        const c = stage(), n = c?.carve?.n[k] ?? 0;
        if (n > shown) last = w.t; shown = n;
        const busy = n > 0 && n < 3, a = w.t - last, idle = !busy && c?.carve?.h[k] < 0.99;
        const swing = a >= 0 && a < 0.35 ? (a < 0.08 ? 0 : (a - 0.08) / 0.27) : idle ? 0.5 + 0.5 * Math.sin(t * 5 + k * 2) : 0.8;
        piv.rotation.z = -swing * 0.9;
        ch.position.y = a >= 0 && a < 0.12 ? -0.08 : 0;
      });
    });
  },
  // 道の脇の石。のみが入るたびに外側が剥がれ、顔・手・衣が出てくる
  emerging(group, anim) {
    const fig = [], base = [], P = [], r = rng(27), y0 = 5.3;
    const rx = 0.7071, rz = -0.7071, MARBLE = '#fff2e2', ROUGH = '#cfccc8';
    const lump = (w, h, d, p, rot) => base.push(at(rough(r, w, h, d, Math.min(w, h, d) * 0.11, 3), ROUGH, p, rot || [0, FACE, 0]));
    [9, 6, 3].forEach((z, k) => {
      const x = -0.95;
      lump(1.9, y0 - GROUND - 0.1, 1.9, [x - 0.2, (y0 + GROUND) / 2 - 0.05, z - 0.2]);
      if (k === 0) torso(fig, base, MARBLE, [x + 0.05, y0 + 0.1, z + 0.05], 1.15, r, FACE - 0.25);
      else {
        lump(1.8, 2.4, 0.5, [x - 0.6, y0 + 1.05, z - 0.6]);
        if (k === 1) {
          // 塊から突き出した大きな手。手首は石の中
          hand(fig, MARBLE, { p: [x - 0.1, y0 + 1.05, z + 0.25], r: [0, FACE - 0.55, 0.85], s: 1.15 });
          lump(1.5, 1.5, 1.0, [x - 0.6, y0 + 0.55, z - 0.15]);
        } else {
          fig.push(at(drapery(2.1, 2.8, 4, 33), MARBLE, [x + 0.05, y0 + 1.25, z + 0.05], [0, FACE, 0], [1, 1, 0.65]));
          lump(1.1, 1.3, 0.8, [x - 0.65, y0 + 0.4, z + 0.75]); lump(1.3, 0.9, 0.8, [x + 0.45, y0 + 2.6, z - 0.45]);
        }
      }
      // 外側の石。3打ちで順に剥がれる
      for (let i = 0; i < 12; i++) {
        const v = Math.floor(i / 3), u = (i % 3 - 1) * 0.66 + (v % 2) * 0.18 - 0.09 + (r() - 0.5) * 0.3;
        P.push({ k, n: 1 + (i + v) % 3, x: x + rx * u + 0.3, y: y0 + 0.3 + v * 0.56 + (r() - 0.5) * 0.16, z: z + rz * u + 0.3, rot: [(r() - 0.5) * 0.3, FACE + (r() - 0.5) * 0.3, (r() - 0.5) * 0.3], s: [0.66 + r() * 0.14, 0.56 + r() * 0.16, 0.2 + r() * 0.1], vx: 0.6 + r() * 1.6, vz: 0.4 + r() * 1.4, t: null });
      }
      // 道をふさいでいる荒石
      for (let i = 0; i < 7; i++) P.push({ k, ridge: true, x: 0.45 + i * 0.35, y: y0, z: z + (r() - 0.5) * 0.3, rot: [r(), r() * 3, r()], s: [0.42 + r() * 0.2, 0.45 + r() * 0.35, 0.4], t: null });
    });
    group.add(meshOf(base, M.chisel()), meshOf(fig, M.polish()));
    const m = new THREE.InstancedMesh(rough(rng(5), 1, 1, 1, 0.14, 1), phys({ map: pic('chisel'), bumpMap: pic('chisel'), bumpScale: 5, color: lin('#d8d4d0'), roughness: 0.9 }), P.length);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    let prev = -1;
    anim.push((t, w) => {
      const c = stage()?.carve, reset = w.t < prev - 0.5; prev = w.t;
      P.forEach((q, i) => {
        if (reset) q.t = null;
        if (q.ridge) { const left = 1 - (c?.h[q.k] ?? 0); m.setMatrixAt(i, place([q.x, q.y + 0.95 * left - 0.3, q.z], q.rot, q.s.map((v) => v * Math.min(1, left * 1.6) + 0.001))); return; }
        if ((c?.n[q.k] ?? 0) >= q.n) q.t ??= w.t; else q.t = null;
        const a = q.t === null ? 0 : w.t - q.t;
        if (a > 1.2) { m.setMatrixAt(i, place([0, -50, 0], null, 0.001)); return; }
        m.setMatrixAt(i, place([q.x + q.vx * a, q.y + 1.5 * a - 8 * a * a, q.z + q.vz * a], [q.rot[0] + a * 5, q.rot[1], q.rot[2] + a * 4], q.s));
      });
      m.instanceMatrix.needsUpdate = true;
    });
  },
  chips(group, anim) {
    const N = 240, m = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), phys({ color: '#ffffff', roughness: 0.3, emissive: lin('#fff2dc'), emissiveIntensity: 0.25 }), N), r = rng(4);
    m.frustumCulled = false; m.castShadow = true; group.add(m);
    const P = Array.from({ length: N }, () => ({ t: -9 }));
    let head = 0;
    S.spray = (x, y, z, n) => { for (let i = 0; i < n; i++) { const p = P[head++ % N]; Object.assign(p, { t: S.now, x: x + (r() - 0.5) * 0.9, y, z: z + (r() - 0.5) * 0.3, vx: (r() - 0.3) * 4, vy: 2 + r() * 4, vz: (r() - 0.5) * 3, s: 0.05 + r() * 0.13 }); } };
    anim.push((t, w) => {
      S.now = w.t;
      P.forEach((p, i) => {
        const a = w.t - p.t;
        if (a < 0 || a > 1.1) { m.setMatrixAt(i, place([0, -50, 0], null, 0.001)); return; }
        m.setMatrixAt(i, place([p.x + p.vx * a, p.y + p.vy * a - 7 * a * a, p.z + p.vz * a], [a * 9 + i, a * 7, 0], p.s * (1 - a / 1.2)));
      });
      m.instanceMatrix.needsUpdate = true;
    });
  },
  // そりの坂の下で舞う粉
  sledgeHaulers(group, anim) {
    const N = 50, m = new THREE.InstancedMesh(ball(1, 7, 5), new THREE.MeshBasicMaterial({ color: '#f4f1ea', transparent: true, opacity: 0.4, depthWrite: false }), N), r = rng(8);
    fx(m); m.frustumCulled = false; group.add(m);
    const seed = Array.from({ length: N }, () => [r(), r(), r()]);
    let px = 16;
    anim.push((t, w) => {
      const c = (w.lv || w).movers?.find((o) => o.skin === 'sledge'); if (!c) return;
      const moving = c.going !== 0;
      seed.forEach(([p, a, b], i) => { const k = (p + t * 0.9) % 1, s = moving ? (0.05 + a * 0.14) * Math.sin(Math.PI * k) : 0; m.setMatrixAt(i, place([c.px + c.going * -(0.4 + k * 2) + (a - 0.5), c.py - 0.5 + k * b * 1.1, c.pz + (b - 0.5) * 2.4], null, s + 1e-4)); });
      m.instanceMatrix.needsUpdate = true; px = c.px;
    });
  },
  // 朝の石切り場を回る白い鳩
  birds(group, anim) {
    const wing = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.2, 0.5, -0.05, 0.85); s.quadraticCurveTo(-0.12, 0.4, -0.3, 0); return new THREE.ShapeGeometry(s, 6).rotateX(Math.PI / 2); };
    const mat = phys({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide, emissive: lin('#c8d8f0'), emissiveIntensity: 0.2 });
    const N = 7, L = new THREE.InstancedMesh(wing(), mat, N * 2), B = new THREE.InstancedMesh(ball(0.14, 9, 7), mat, N);
    for (const o of [L, B]) { fx(o); o.frustumCulled = false; group.add(o); }
    anim.push((t) => {
      for (let i = 0; i < N; i++) {
        const q = i < 4 ? [14, 12, 10] : [-9, -40, 22], a = t * 0.45 + i * 0.9, R = 5 + (i % 3) * 1.4;
        const x = q[0] + Math.cos(a) * R, z = q[1] + Math.sin(a) * R, y = q[2] + Math.sin(t * 0.7 + i) * 0.8, turn = -a - Math.PI / 2, f = Math.sin(t * 9 + i * 2) * 0.8;
        B.setMatrixAt(i, place([x, y, z], [0, turn, 0], [2, 0.8, 0.8]));
        L.setMatrixAt(i * 2, place([x, y, z], [-f, turn, 0], [1, 1, 1]));
        L.setMatrixAt(i * 2 + 1, place([x, y, z], [f, turn, 0], [1, 1, -1]));
      }
      L.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true;
    });
  },
  // まだ乾かない漆喰。玉の通った所から色が広がる
  paintLayer(group, anim) {
    const X0 = -14, X1 = 0, Z0 = -54, Z1 = -25, W = 512, H = 1024;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const nx = 28, nz = 58, geo = new THREE.PlaneGeometry(1, 1, nx, nz), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let j = 0, n = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, n++) {
      const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * j / nz;
      const flat = z > -33 || z < -47, inside = flat ? (z > -33 ? x >= -11 && x <= -4 : x >= -10 && x <= -4) : true;
      p.setXYZ(n, x, inside ? (flat ? 18 : 18 + 0.6 * ((x + 7) / 7) ** 4) + 0.025 : 16.5, z);
      uv.setXY(n, i / nx, 1 - j / nz);
    }
    geo.computeVertexNormals();
    const mat = phys({ map, transparent: true, depthWrite: false, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.3, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.04, polygonOffset: true, polygonOffsetFactor: -2 });
    const mesh = fx(new THREE.Mesh(geo, mat)); mesh.receiveShadow = true; group.add(mesh);
    const art = fresco(W, H), pat = g.createPattern(art, 'no-repeat'), r = rng(99);
    // 塗る前の下描き。赤茶の線で枠と衣の当たりだけ
    const sketch = () => {
      g.strokeStyle = 'rgba(168,92,60,.32)'; g.lineWidth = 2.5;
      for (let j = 0; j <= 7; j++) { g.beginPath(); g.moveTo(0, j * H / 7); g.lineTo(W, j * H / 7); g.stroke(); }
      const q = rng(3);
      for (let j = 0; j < 28; j++) { let x = q() * W, y = (j / 28) * H; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 3; i++) { g.bezierCurveTo(x + (q() - 0.5) * 140, y + (q() - 0.5) * 140, x + (q() - 0.5) * 140, y + (q() - 0.5) * 140, x += (q() - 0.5) * 120, y += (q() - 0.5) * 100); } g.stroke(); }
    };
    const sx = W / (X1 - X0), sz = H / (Z1 - Z0);
    let blots = [], last = null, frame = 0, prev = -1, flood = 0;
    const add = (x, z, R, t) => blots.push({ x: (x - X0) * sx, y: (z - Z0) * sz, R: R * sx, t, k: 0, seed: r() * 1000 });
    const stamp = (b, to) => {
      // 広がりの輪郭をいびつにし、先へしぶきを飛ばす
      const q = rng(Math.floor(b.seed * 100) + 1), R = b.R * to;
      g.fillStyle = pat; g.beginPath();
      for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU, k = 0.72 + q() * 0.5; g[i ? 'lineTo' : 'moveTo'](b.x + Math.cos(a) * R * k, b.y + Math.sin(a) * R * k * (sz / sx)); }
      g.fill();
      for (let i = 0; i < 8; i++) { const a = q() * TAU, d = b.R * (0.9 + q() * 0.6) * to; g.beginPath(); g.arc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 2 + q() * 7 * to, 0, TAU); g.fill(); }
    };
    anim.push((t, w) => {
      if (w.t < prev - 0.5 || prev < 0) { g.clearRect(0, 0, W, H); sketch(); blots = []; last = null; flood = 0; if (prev >= 0) S.won = 0; map.needsUpdate = true; }
      const jumped = prev < 0 || w.t - prev > 2;
      prev = w.t;
      const b = w.ball;
      if (jumped && b && b.y > 17.7 && b.z < -27) for (let z = -26; z > b.z; z -= 0.6) add(-7 + Math.sin(z * 0.45) * 1.6, z, 1.2 + r() * 0.5, t - 2);
      if (b && !b.dead && b.y > 17.7 && b.y < 19.6 && b.z < -25 && (!last || Math.hypot(b.x - last[0], b.z - last[1]) > 0.45)) {
        last = [b.x, b.z];
        add(b.x, b.z, 1.15 + r() * 0.6, t);
      }
      if (S.since > 0 && flood < 240) {
        const d = S.since * 16;
        for (let i = 0; i < 8 && flood < 240; i++, flood++) { const a = r() * TAU, q = d * (0.3 + r() * 0.8); add(S.goal[0] + Math.cos(a) * q, S.goal[2] + Math.abs(Math.sin(a)) * q, 1.6 + r() * 1.8, t); }
      }
      if (++frame % 4 || !blots.length) return;
      for (const o of blots) { const k = Math.min(1, 0.25 + (t - o.t) / 1.2); if (k > o.k) { stamp(o, k); o.k = k; } }
      blots = blots.filter((o) => o.k < 1);
      map.needsUpdate = true;
    });
  },

  // 足場の床。絵の具の飛び散り、下絵の紙、板のすきまから見える下の明かり
  deck(group) {
    const r = rng(29), flat = (w, h, mat, x, y, z, a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.set(-Math.PI / 2, 0, a); m.position.set(x, y, z); m.receiveShadow = true; group.add(m); return m; };
    const tex = (s, draw) => { const t = canvasTex(s, draw); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
    const splash = ['#ff6f9c', '#7ccc4a', '#ff8f2a', '#3fa8ff', '#fdf8ee'].map((col, n) => phys({ transparent: true, depthWrite: false, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -2, map: tex(256, (g) => {
      const q = rng(130 + n); g.fillStyle = col;
      for (let i = 0; i < 16; i++) { const a = q() * TAU, d = q() * 30; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 14 + q() * 26, 0, TAU); g.fill(); }
      for (let i = 0; i < 46; i++) { const a = q() * TAU, d = 50 + q() * q() * 74, R = 2 + q() * (124 - d) * 0.12; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, R, 0, TAU); g.fill(); if (i < 9) { g.lineWidth = R; g.strokeStyle = col; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.stroke(); } }
    }) }));
    // 転写用の下絵。赤茶の線と、なぞるための点の穴
    const cartoon = [0, 1].map((n) => phys({ roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, map: tex(512, (g, s) => {
      const q = rng(200 + n); g.fillStyle = '#e9d9b4'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(150,110,60,.07)'; g.beginPath(); g.arc(q() * s, q() * s, 10 + q() * 50, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(120,90,60,.35)'; g.lineWidth = 2; for (let v = s / 4; v < s; v += s / 4) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, s); g.moveTo(0, v); g.lineTo(s, v); g.stroke(); }
      const line = (pts) => { g.strokeStyle = '#8c3c24'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 6) { const c = pts.slice(i, i + 6); if (c.length === 6) g.bezierCurveTo(...c); else g.lineTo(c.at(-2), c.at(-1)); } g.stroke(); g.setLineDash([1, 14]); g.strokeStyle = '#4a2010'; g.lineWidth = 9; g.stroke(); g.setLineDash([]); };
      if (n) {
        // 横顔
        line([250, 70, 340, 70, 380, 130, 370, 190, 372, 215, 400, 250, 410, 270, 395, 285, 375, 280, 378, 295, 390, 310, 372, 318, 380, 335, 370, 345, 365, 375, 340, 395, 300, 380, 300, 410, 305, 440, 320, 470]);
        line([250, 70, 160, 80, 120, 170, 150, 260, 170, 320, 200, 360, 190, 470]); line([315, 215, 330, 200, 350, 205, 362, 215]); line([230, 100, 300, 130, 250, 210, 270, 260, 290, 300, 220, 330, 200, 310]);
      } else {
        // 手
        line([40, 390, 110, 350, 150, 300, 200, 270, 240, 230, 290, 190, 330, 150, 350, 130, 380, 140, 365, 165, 340, 200, 320, 225, 300, 250, 360, 220, 420, 215, 450, 225, 440, 250, 420, 250, 370, 260, 320, 290, 370, 285, 420, 300, 415, 320, 405, 340, 360, 325, 320, 330, 360, 340, 385, 360, 370, 380, 340, 395, 260, 360, 220, 380, 170, 400, 120, 450, 90, 480]);
      }
    }) }));
    // すきま。下の床の明かりが、板より深い所に見える
    const gap = new THREE.ShaderMaterial({
      fog: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { size: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 m; varying vec3 ray; void main(){ vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0); m = position.xy * s.xy; vec4 w = modelMatrix * vec4(position,1.0); vec3 d = w.xyz - cameraPosition; ray = vec3(dot(d, modelMatrix[0].xyz / s.x), dot(d, modelMatrix[1].xyz / s.y), dot(d, modelMatrix[2].xyz)); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 m; varying vec3 ray;
        float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233))) * 43758.5453); }
        void main(){
          vec2 q = m + ray.xy / max(0.25, -ray.z) * 1.6;
          // 下の段の梁と、そのまた下の明るい床
          vec2 f = q * 1.3; vec3 c = mix(vec3(0.05, 0.04, 0.09), vec3(0.2, 0.12, 0.14), h(floor(f)));
          c += vec3(1.0, 0.6, 0.2) * (0.8 * exp(-dot(fract(q * 0.9) - 0.5, fract(q * 0.9) - 0.5) * 22.0) + 0.2 * step(0.78, h(floor(q * 4.0))));
          if (abs(fract(q.x * 0.8 + q.y * 0.25) - 0.5) < 0.09) c = vec3(0.34, 0.17, 0.07);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const hole = (x, y, z, w, d) => {
      flat(w, d, gap, x, y + 0.012, z, 0);
      // 切れた板の小口
      const rim = [];
      for (const s of [-1, 1]) rim.push(at(box(w + 0.16, 0.06, 0.09), '#e0ac6c', [x, y + 0.03, z + s * (d / 2 + 0.04)]), at(box(0.09, 0.06, d), '#8a5c36', [x + s * (w / 2 + 0.04), y + 0.03, z]));
      group.add(meshOf(rim, M.wood()));
    };
    for (const [x0, x1, z0, z1, y] of [[-11, -4, -11, -6, 11], [-12, -3, -23, -14, 11], [-11, -4, -33, -25, 18]]) {
      for (let i = 0; i < 7; i++) flat(1, 1, splash[(i * 3 + 1) % 5], x0 + 0.7 + r() * (x1 - x0 - 1.4), y + 0.008 + i * 0.0005, z0 + 0.7 + r() * (z1 - z0 - 1.4), r() * TAU).scale.setScalar(0.8 + r() * 1.5);
      for (let i = 0; i < 3; i++) flat(1.6 + r() * 0.5, 1.9 + r() * 0.4, cartoon[i & 1], x0 + 1.2 + (i * 0.37 + r() * 0.2) * (x1 - x0 - 2.4), y + 0.016 + i * 0.002, z0 + 1.2 + ((i * 0.63 + 0.2) % 1) * (z1 - z0 - 2.4), FACE + (r() - 0.5) * 1.3);
      for (const [fx0, fz0, w, d] of [[0.2, 0.3, 2.6, 0.55], [0.66, 0.62, 0.55, 2.4], [0.3, 0.82, 2.0, 0.45], [0.78, 0.18, 1.3, 1.2]]) hole(x0 + fx0 * (x1 - x0), y, z0 + fz0 * (z1 - z0), w, d);
    }
  },

  // ゴールの瞬間、視点が下りて天井を見上げる
  lookUp(env) {
    const cam = env.camera, T = S.since;
    if (!S.over) return;
    if (!(T >= 0)) {
      if (S.up) { S.up = false; S.over.visible = false; cam.fov = 30; cam.position.set(1, 0.98, 1).setLength(S.d0); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); }
      return;
    }
    if (!S.up) { S.up = true; S.d0 = cam.position.length(); }
    const e = THREE.MathUtils.smoothstep(T, 0.35, 1.7);
    cam.position.set(1, 0.98, 1).setLength(S.d0).lerp(V3.set(6.2, 0.9, 6.2), e); cam.lookAt(-2.4 * e, 8.2 * e, -2.4 * e);
    cam.fov = 30 + 42 * e; cam.near = Math.min(cam.near, 1); cam.updateProjectionMatrix();
    S.over.visible = e > 0.01; S.over.material.opacity = Math.min(1, e * 1.6);
  },

  // 半円の壁画。はじめは淡く、ゴールで色が入る
  lunettes(group, anim, list) {
    const t = new THREE.CanvasTexture(fresco(512, 1024, [[0.5, 0.71, 0.21, -0.1, 'reach', 0], [0.47, 0.43, 0.2, 0.1, 'fly', 2], [0.53, 0.14, 0.21, 0.05, 'sit', 1]])); t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
    list.forEach(([x, z, R], i) => {
      const geo = new THREE.CircleGeometry(R, 32, 0, Math.PI), uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.1 + uv.getX(k) * 0.8, 0.14 + i * 0.29 + uv.getY(k) * 0.3);
      const m = new THREE.Mesh(geo, mat); m.position.set(x - 0.06, 18, z + 0.06); m.rotation.y = FACE; group.add(m);
    });
    const dim = lin('#c9bfae'), full = new THREE.Color(1, 0.98, 0.95);
    anim.push(() => { mat.color.copy(dim).lerp(full, S.since >= 0 ? Math.min(1, S.since / 1.2) : 0); });
  },

  vaultLayer(group, anim) {
    const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; return t; };
    const after = fresco(1024, 2048);
    // 塗る前は漆喰に赤茶の下描き。ところどころの区画だけ先に淡く塗ってある
    const before = document.createElement('canvas'); before.width = 1024; before.height = 2048;
    const g = before.getContext('2d'), r = rng(12);
    g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 1024, 2048);
    g.scale(1024 / 768, 2048 / 1536);
    for (let i = 0; i < 700; i++) { const x = r() * 768, y = r() * 1536, w = 10 + r() * 60; g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(150,130,110,.07)'; g.beginPath(); g.ellipse(x, y, w, w * 0.5, r() * 3, 0, TAU); g.fill(); }
    g.globalAlpha = 0.2; g.drawImage(after, 0, 0, 768, 1536); g.globalAlpha = 0.75;
    for (const [j, k] of [[0, 0], [2, 1], [5, 0], [6, 1]]) g.drawImage(after, (68 + k * 316) * 4 / 3, j * 219.4 * 4 / 3, 421, 292, 68 + k * 316, j * 219.4, 316, 219);
    g.globalAlpha = 1; g.strokeStyle = 'rgba(160,84,52,.6)'; g.lineWidth = 7;
    for (let j = 0; j <= 7; j++) { g.beginPath(); g.moveTo(0, j * 219.4); g.lineTo(768, j * 219.4); g.stroke(); }
    for (let j = 0; j < 7; j++) { g.lineWidth = 3; g.beginPath(); g.ellipse(384 + (j & 1 ? 90 : -90), j * 219.4 + 110, 190, 80, (j & 1 ? -0.4 : 0.4), 0, TAU); g.stroke(); g.beginPath(); g.arc(384, j * 219.4 + 110, 46, 0, TAU); g.stroke(); }

    const geo = new THREE.PlaneGeometry(56, 60, 56, 2), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i); p.setXYZ(i, x - 7, 16.4 - (x / 28) ** 2 * 9, -z - 62); }
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: false,
      uniforms: { a: { value: tex(before) }, b: { value: tex(after) }, R: { value: 0 }, goal: { value: new THREE.Vector2(S.goal[0], S.goal[2]) }, haze: { value: lin('#d9c6a4') } },
      vertexShader: 'varying vec3 w; varying vec2 v; void main(){ v = uv; vec4 q = modelMatrix * vec4(position,1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `uniform sampler2D a, b; uniform float R; uniform vec2 goal; uniform vec3 haze; varying vec3 w; varying vec2 v;
        void main(){
          vec2 q = v;
          float d = distance(w.xz, goal) + sin(w.x * 0.9) * 1.2 + sin(w.z * 1.3 + w.x * 0.4) * 1.2;
          float k = smoothstep(R, R - 3.0, d) * step(0.01, R);
          vec3 c = mix(texture2D(a, q).rgb * 0.8, texture2D(b, q).rgb * 0.98, k);
          c += vec3(1.0, 0.75, 0.35) * exp(-abs(d - R) * 0.9) * step(0.01, R);
          float rib = smoothstep(0.93, 1.0, abs(sin(w.z * 0.3142)));
          c *= 0.78 + 0.22 * (1.0 - pow(abs(w.x + 7.0) / 28.0, 1.5)) - rib * 0.08;
          c = mix(c, haze, smoothstep(-55.0, -88.0, w.z) * (1.0 - k));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat); group.add(mesh);
    // ゴールの上にかぶさる丸天井。絵の上側が視点の真上に来る
    const sky = fresco(2048, 2048, [[0.23, 0.58, 0.39, 0.14, 'reach', 0], [0.76, 0.54, 0.37, -0.2, 'fly', 3], [0.5, 0.44, 0.36, 0.03, 'sit', 2], [0.5, 0.81, 0.3, -0.05, 'kneel', 1]]);
    const up = new THREE.PlaneGeometry(46, 46, 30, 30), at3 = up.attributes.position;
    for (let i = 0; i < at3.count; i++) {
      const u = at3.getX(i), v = at3.getY(i);
      at3.setXYZ(i, (u - v) * 0.7071, 12.5 - (u * u + v * v) * 0.0105, -(u + v) * 0.7071);
    }
    // 絵の下の端は遠く、上の端は頭の上
    const uv = up.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 1 - uv.getY(i));
    const t3 = tex(sky); t3.wrapS = t3.wrapT = THREE.ClampToEdgeWrapping;
    const over = fx(new THREE.Mesh(up, new THREE.MeshBasicMaterial({ map: t3, side: THREE.DoubleSide, transparent: true, fog: false, color: new THREE.Color(1.02, 1, 0.96) })));
    over.position.set(S.goal[0] - 4.5, S.goal[1], S.goal[2] - 4.5); over.visible = false; over.frustumCulled = false; group.add(over); S.over = over; S.up = false;
    anim.push((t, w) => { mat.uniforms.R.value = S.since >= 0 ? 1 + S.since * 20 : 0; });
  },

  mood(t, w, env) {
    const b = w.ball;
    // 場面: 朝の石切り場, 昼の工房, ろうそくの足場, 天井の光
    const zone = b.y > 16 || (b.z < -24 && b.y > 12) ? 3 : b.y > 9.6 && b.z < -6 ? 2 : b.x < 5 && b.z < 13.5 && b.y < 8 ? 1 : 0;
    const A = AIR[zone], k = this.air && w.t > 0.2 ? 1 - Math.exp(-Math.max(0, w.t - this.air.t) * 1.5) : 1;
    const a = this.air ||= { sun: new THREE.Color(), fill: new THREE.Color(), haze: new THREE.Color(), top: new THREE.Color(), low: new THREE.Color(), si: 0, fi: 0, near: 0, far: 0, bloom: 0, x: 0, y: 0, z: 0, en: 0, t: 0 };
    a.t = w.t;
    for (const c of ['sun', 'fill', 'haze', 'top', 'low']) a[c].lerp(lin(A[c]), k);
    for (const c of ['si', 'fi', 'near', 'far', 'bloom', 'x', 'y', 'z', 'en']) a[c] += (A[c] - a[c]) * k;
    env.sun.color.copy(a.sun); env.sun.intensity = a.si; env.fill.color.copy(a.fill); env.fill.intensity = a.fi;
    env.sun.position.set(a.x, a.y, a.z); env.scene.environmentIntensity = a.en;
    env.haze.color.copy(a.haze); env.haze.near = a.near; env.haze.far = a.far; env.bloom.strength = a.bloom;
    // 高窓の光は窓を固定して、先だけ玉の近くを追う
    const R = S.room;
    if (R) {
      R.on = THREE.MathUtils.clamp(R.on + (zone === 1 ? 0.06 : -0.06), 0, 1);
      R.aim.lerp(V3.set(THREE.MathUtils.clamp(b.x - 1, -2, 3), 5, THREE.MathUtils.clamp(b.z, 1, 14)), k);
      R.light.position.set(R.aim.x - 4, 20, R.aim.z + 10); R.light.target.position.copy(R.aim); R.light.intensity = 5.2 * R.on;
      const d = V3.subVectors(R.aim, R.light.position), len = d.length();
      R.beam.position.copy(R.light.position).addScaledVector(d, 0.5); R.beam.scale.set(1, len, 1); R.beam.quaternion.setFromUnitVectors(S3.set(0, -1, 0), d.normalize());
      R.beam.visible = R.on > 0; R.beam.material.uniforms.on.value = R.on;
    }
    if (S.halo) { S.halo.position.copy(env.ball.position); S.halo.material.uniforms.col.value.set(['#fff0c0', '#ffe2a8', '#ffc878', '#fff6da'][zone]); S.halo.visible = !b.dead; }
    if (S.sea) { const u = S.sea.material.uniforms; u.on.value = zone === 0 ? 1 : 0; u.proj.value.copy(env.camera.projectionMatrix);
      const o = S.ground; o.updateWorldMatrix(true, false); env.camera.updateMatrixWorld();
      const n = V3.set(0, 0, 1).transformDirection(o.matrixWorld).transformDirection(env.camera.matrixWorldInverse), pt = S3.setFromMatrixPosition(o.matrixWorld).applyMatrix4(env.camera.matrixWorldInverse);
      u.ground.value.set(n.x, n.y, n.z, -n.dot(pt));
      // 岸は、玉が高いほど遠くに置いて、画面の同じ高さに来るようにする
      const gy = o.matrixWorld.elements[13], c = (2.4 - 0.819 * gy) / 0.574 * 0.7071;
      const p0 = S3.set(-c, 0, -c).applyMatrix4(env.camera.matrixWorldInverse), m = V3.set(1, 0, 1).normalize().transformDirection(env.camera.matrixWorldInverse);
      u.wall.value.set(m.x, m.y, m.z, -m.dot(p0));
      u.coast.value = V3.set(-c, gy, -c).project(env.camera).y; u.time.value = t; }
    if (S.fade) { const u = S.fade; u.near.value = env.camera.position.length() - 3; u.amount.value += ((zone === 2 ? 1 : 0) - u.amount.value) * k; }
    this.lookUp(env);
    const burst = S.since >= 0 ? Math.min(1, S.since / 1.8) : 0;
    if (S.dome) { const u = S.dome.material.uniforms; S.dome.position.copy(env.camera.position); u.top.value.copy(a.top); u.low.value.copy(a.low); u.burst.value = burst; u.time.value = t; }
    if (burst) { env.haze.far = a.far + burst * 30; env.bloom.strength = a.bloom + burst * 0.15; }
    if (S.carveMat) S.carveMat.emissiveIntensity = 0;
  },

  react(e, api) {
    if (e.type === 'chisel') {
      S.spray?.(1.5, 6.0, [9, 6, 3][e.v], 34);
      S.spray?.(-0.8, 6.8, [9, 6, 3][e.v] + 0.2, 36);
      api.sound?.play?.('clack', 1, 'chisel');
      return true;
    }
    if (e.type === 'goal') S.won = S.now || 0.001;
    return false;
  },
};

const AIR = [
  // 朝の石切り場: 低い橙の日と長い影、影と遠景は空の青
  { sun: '#ff9a3c', fill: '#3f74e8', haze: '#86b2ee', top: '#2f66c4', low: '#9cc4f4', si: 4.6, fi: 0.5, near: 13, far: 46, bloom: 0.06, x: 30, y: 14, z: -7, en: 0.3 },
  // 昼の工房: 暗い部屋。明かりは高窓の 1 本
  { sun: '#8a9ad0', fill: '#4a5284', haze: '#140f18', top: '#0c0a12', low: '#221a1e', si: 0.35, fi: 0.3, near: 9, far: 34, bloom: 0.12, x: -26, y: 34, z: 18, en: 0.1 },
  { sun: '#ffac66', fill: '#3a4a8a', haze: '#3c3358', top: '#0e1026', low: '#553a5c', si: 1.5, fi: 0.7, near: 11, far: 40, bloom: 0.45, x: -26, y: 34, z: 18, en: 0.75 },
  { sun: '#ffe8b8', fill: '#8fb0ff', haze: '#b9a890', top: '#7c92ac', low: '#d6c4a6', si: 2.1, fi: 0.4, near: 16, far: 56, bloom: 0.08, x: -26, y: 34, z: 18, en: 0.55 },
];
