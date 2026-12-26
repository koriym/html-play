// 「火と氷の島」の見た目。夕方から夜へ空を塗り替え、雪の台地でオーロラを開く
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
// 画面の右・上・奥の向き
const RIGHT = new THREE.Vector3(1, 0, -1).normalize(), DEEP = new THREE.Vector3(-1, -0.98, -1).normalize(), UPV = new THREE.Vector3().crossVectors(RIGHT, DEEP).normalize();
const FACING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(RIGHT, UPV, DEEP.clone().negate()));

// ───── 形の小道具
const O = new THREE.Object3D(), C = new THREE.Color();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3);
  for (let i = 0; i < A.count; i++) { const c = f(A.getX(i), A.getY(i), A.getZ(i), i); (c.isColor ? c : C.set(c)).toArray(a, i * 3); }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const at = (g, c, p, r, s) => paintBy(g, () => c).applyMatrix4(place(p, r, s));
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 8) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 7) => new THREE.ConeGeometry(r, h, k);
const rock = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const made = {};
const once = (k, f) => (made[k] ||= f());
const paint = () => once('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true }));
const shine = () => once('shine', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
const solid = (parts, mat) => { const o = new THREE.Mesh(mergeGeometries(parts), mat || paint()); o.castShadow = o.receiveShadow = true; return o; };
const dot = () => once('dot', () => canvasTex(64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.5, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
const puffMat = (color, opacity, add) => new THREE.MeshBasicMaterial({ map: dot(), color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
const PLANE = () => once('plane', () => new THREE.PlaneGeometry(1, 1));
// カメラを向く丸いぼかしの群れ
const puffs = (n, mat) => { const m = fx(new THREE.InstancedMesh(PLANE(), mat, n)); m.frustumCulled = false; return m; };
const setPuff = (m, i, x, y, z, s) => { O.position.set(x, y, z); O.quaternion.copy(FACING); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };

// ───── 床の絵。4 マスで 1 枚
const speckle = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; const q = a + r() * r() * b; g.beginPath(); g.ellipse(r() * s, r() * s, q, q * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill(); } };
// 端がつながるように描く
const around = (s, f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) f(ox, oy); };
const cracks = (g, s, r, n, color, width) => {
  g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let x = r() * s, y = r() * s, a = r() * TAU; const pts = [[x, y]];
    for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * s * 0.06; y += Math.sin(a) * s * 0.06; pts.push([x, y]); }
    g.lineWidth = width * (0.5 + r());
    around(s, (ox, oy) => { g.beginPath(); pts.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px + ox, py + oy)); g.stroke(); });
  }
};
const hexes = (g, s, r) => {
  g.fillStyle = '#2a2b36'; g.fillRect(0, 0, s, s);
  const N = 6, w = s / N, h = s / 7;
  for (let j = -1; j <= 7; j++) for (let i = -1; i <= N; i++) {
    const x = i * w + ((j + 7) % 7 & 1 ? w / 2 : 0), y = j * h, tone = rng(((i + N) % N) * 17 + ((j + 7) % 7) * 101 + 5)();
    g.fillStyle = `rgb(${98 + tone * 60},${100 + tone * 58},${118 + tone * 56})`;
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * w * 0.54, y + Math.sin(a) * h * 0.62); } g.fill();
    g.strokeStyle = 'rgba(255,226,200,.5)'; g.lineWidth = 3; g.stroke();
  }
  speckle(g, s, r, 700, ['rgba(20,20,30,.35)', 'rgba(230,230,250,.3)'], 1, 3);
};
const PAINTS = {
  station(g, s, r) { g.fillStyle = '#4b4650'; g.fillRect(0, 0, s, s); speckle(g, s, r, 4200, ['#2b2830', '#5e5864', '#3a3640', '#736a70'], 1, 3); g.strokeStyle = 'rgba(190,170,170,.28)'; g.lineWidth = 5; for (let y = 20; y < s; y += 64) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 3 + y) * 9); g.stroke(); } speckle(g, s, r, 70, ['#f4e6da', '#d9a9a0', '#fff'], 2, 4); },
  fair: hexes,
  court(g, s, r) { g.fillStyle = '#2458b8'; g.fillRect(0, 0, s, s); speckle(g, s, r, 70, ['rgba(120,210,255,.35)', 'rgba(20,40,130,.45)'], 20, 70); cracks(g, s, r, 26, 'rgba(210,250,255,.75)', 3); speckle(g, s, r, 300, ['rgba(255,255,255,.8)'], 1, 2); },
  ice(g, s, r) { g.fillStyle = '#7fd2ee'; g.fillRect(0, 0, s, s); speckle(g, s, r, 60, ['rgba(255,255,255,.4)', 'rgba(20,110,190,.45)'], 25, 80); cracks(g, s, r, 34, 'rgba(255,255,255,.9)', 2.6); for (let i = 0; i < 180; i++) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 7, 0, TAU); g.stroke(); } },
  tower(g, s, r) { g.fillStyle = '#54393a'; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, ['#3a2729', '#6e4a44', '#2c1f22', '#8a6456'], 3, 12); cracks(g, s, r, 16, '#1c1012', 8); cracks(g, s, rng(31), 9, '#ff7a2a', 3.5); },
  slide(g, s, r) { g.fillStyle = '#b08a72'; g.fillRect(0, 0, s, s); for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s, R = 25 + r() * 70, c = ['226,190,80', '190,90,60', '150,130,170', '232,224,200', '120,140,110'][(r() * 5) | 0]; around(s, (ox, oy) => { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, `rgba(${c},.85)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, R * 2, R * 2); }); } cracks(g, s, r, 18, 'rgba(60,40,40,.55)', 3); speckle(g, s, r, 900, ['rgba(255,245,210,.6)', 'rgba(80,50,40,.4)'], 1, 4); },
  sweets(g, s, r) { g.fillStyle = '#d8c4b8'; g.fillRect(0, 0, s, s); speckle(g, s, r, 1400, ['#f4e8dc', '#b89488', '#e8b088', '#a8a0b0'], 2, 8); g.lineWidth = 3; for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, R = 8 + r() * 30; g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.8)' : 'rgba(150,90,70,.45)'; around(s, (ox, oy) => { g.beginPath(); g.arc(x + ox, y + oy, R, 0, TAU); g.stroke(); }); } },
  snow(g, s, r) { g.fillStyle = '#e4ebfa'; g.fillRect(0, 0, s, s); speckle(g, s, r, 50, ['rgba(255,255,255,.35)', 'rgba(130,160,215,.18)'], 30, 90); g.strokeStyle = 'rgba(120,145,205,.22)'; g.lineWidth = 5; for (let y = 30; y < s; y += 128) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + y * 0.7) * 16); g.stroke(); } speckle(g, s, r, 500, ['#ffffff'], 1, 2.4); },
  parlor(g, s, r) { g.fillStyle = '#16707c'; g.fillRect(0, 0, s, s); speckle(g, s, r, 80, ['rgba(120,230,215,.45)', 'rgba(5,60,90,.45)'], 18, 60); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.ellipse(x, y, 10 + r() * 34, 4 + r() * 12, 0, 0, TAU); g.stroke(); } },
};
PAINTS.main = PAINTS.station;
const tex = (name) => once('tex-' + name, () => canvasTex(512, (g, s) => (PAINTS[name] || PAINTS.main)(g, s, rng(name.length * 71 + 3))));
const glowTex = () => once('lava-tex', () => canvasTex(512, (g, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); cracks(g, s, rng(31), 9, '#ff5a14', 4); }));
const floorMat = (name) => once('floor-' + name, () => {
  const o = { map: tex(name), vertexColors: true, roughness: 0.8 };
  if (name === 'station') Object.assign(o, { roughness: 0.3, metalness: 0.15, emissive: lin('#8a7a94'), emissiveMap: tex('station'), emissiveIntensity: 0.5 });
  if (name === 'ice') Object.assign(o, { roughness: 0.12, emissive: lin('#3fb0e0'), emissiveMap: tex('ice'), emissiveIntensity: 0.55 });
  if (name === 'court') Object.assign(o, { roughness: 0.2, emissive: lin('#2c7ae0'), emissiveMap: tex('court'), emissiveIntensity: 0.5 });
  if (name === 'parlor') Object.assign(o, { roughness: 0.15, emissive: lin('#2ac0b8'), emissiveMap: tex('parlor'), emissiveIntensity: 0.4 });
  if (name === 'tower') Object.assign(o, { emissive: lin('#ffffff'), emissiveMap: glowTex(), emissiveIntensity: 1.6 });
  return new THREE.MeshStandardMaterial(o);
});
const SIDE = { station: '#2e2a33', fair: '#4a4b60', court: '#2a5cb0', ice: '#56b4e0', tower: '#3c2426', slide: '#6e4a42', sweets: '#9a7a70', snow: '#8a9ccc', parlor: '#4a5a70' };

// ───── 空。n は 0 が夕方、1 が夜
const SKY = [['#3b3c80', '#d2688a', '#ffb066', '#5a3a5e'], ['#1c2460', '#5a4a92', '#c06a80', '#2a2450'], ['#030824', '#0a1a46', '#123a56', '#050a20']];
function paintSky(g, W, H, n) {
  const k = Math.min(1.999, n * 2), i = k | 0, f = k - i, col = SKY[i].map((c, j) => new THREE.Color(c).lerp(new THREE.Color(SKY[i + 1][j]), f).getStyle());
  const q = g.createLinearGradient(0, 0, 0, H); [0, 0.34, 0.55, 1].forEach((p, j) => q.addColorStop(p, col[j])); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(12);
  if (n < 0.6) {
    const x = W * 0.24, y = H * (0.34 + n * 0.45), o = g.createRadialGradient(x, y, 0, x, y, 420); o.addColorStop(0, `rgba(255,220,150,${0.95 * (1 - n / 0.6)})`); o.addColorStop(0.14, `rgba(255,170,90,${0.55 * (1 - n / 0.6)})`); o.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = o; g.fillRect(x - 420, y - 420, 840, 840);
    for (let j = 0; j < 26; j++) { g.fillStyle = `rgba(${j % 2 ? '255,170,130' : '90,60,120'},${0.3 * (1 - n)})`; g.beginPath(); g.ellipse(r() * W, H * (0.08 + r() * 0.34), 60 + r() * 200, 5 + r() * 13, 0, 0, TAU); g.fill(); }
  }
  for (let j = 0; j < 700; j++) { g.fillStyle = `rgba(235,240,255,${ease(0.3, 0.8, n) * (0.25 + r() * 0.75)})`; g.beginPath(); g.arc(r() * W, r() * H * 0.9, 0.5 + r() * r() * 2.2, 0, TAU); g.fill(); }
  ranges(g, W, H, n, col);
}
// 遠くの氷河の山並み。奥ほど空の色に溶け、裾は霧に沈む
function ranges(g, W, H, n, col) {
  const sky = (v) => { const stops = [0, 0.34, 0.55, 1]; let i = 0; while (i < 2 && v > stops[i + 1]) i++; return new THREE.Color(col[i]).lerp(new THREE.Color(col[i + 1]), Math.min(1, Math.max(0, (v - stops[i]) / (stops[i + 1] - stops[i])))); };
  const rock3 = new THREE.Color('#2a2248').lerp(new THREE.Color('#1c2e5c'), n), snow = new THREE.Color('#ffd4cc').lerp(new THREE.Color('#9ab8e8'), n), shade = new THREE.Color('#8a78b4').lerp(new THREE.Color('#2c4478'), n);
  const paintCss = (c, a = 1) => { const h = c.getHexString(); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4), 16)},${a})`; };
  [[0.5, 215, 0.3, 301], [0.63, 190, 0.66, 77], [0.78, 175, 0.95, 912]].forEach(([base, amp, near, seed]) => {
    const q = rng(seed), keys = [];
    // 大きな山塊と低い肩が混じるように、頂の高さは三乗で散らす
    for (let x = -160, up = true; x < W + 220; up = !up) { const t = q(); keys.push([x, H * base - (up ? amp * (0.22 + t * t * t * 1.15) : amp * (0.02 + q() * 0.3))]); x += up ? 40 + q() * q() * 260 : 35 + q() * 150; }
    const jag = (pts, size, times) => { for (let k = 0; k < times; k++, size *= 0.55) { const next = []; pts.forEach((a, i) => { next.push(a); const b = pts[i + 1]; if (b) next.push([(a[0] + b[0]) / 2 + (q() - 0.5) * size * 0.6, (a[1] + b[1]) / 2 + (q() - 0.5) * size]); }); pts = next; } return pts; };
    const ridge = jag(keys, 38, 4), foot = H * base + 10;
    const haze = sky(base).lerp(new THREE.Color('#e8a8b8').lerp(new THREE.Color('#4a6c9c'), n), 0.45);
    const body = haze.clone().lerp(rock3, near);
    const lightSnow = haze.clone().lerp(snow, 0.35 + near * 0.6), darkSnow = haze.clone().lerp(shade, 0.35 + near * 0.6);
    const fill = (pts, c, a = 1) => { g.fillStyle = paintCss(c, a); g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); };
    const outline = [[-200, H], ...ridge, [W + 260, H]];
    fill(outline, body);
    g.save(); g.beginPath(); outline.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.clip();
    const step = 16;
    for (let i = 1; i < keys.length - 1; i++) {
      const [x, y] = keys[i]; if (y > keys[i - 1][1] || y > keys[i + 1][1]) continue;
      const height = foot - y; if (height < amp * 0.35) continue;
      // 頂から下る主稜。これを境に日の当たる面と影の面を分ける
      const spur = [[x, y - 3]]; for (let px = x, py = y; py < foot;) { px += (q() - 0.32) * 34; py += 12 + q() * 20; spur.push([px, py]); }
      for (const [dir, col] of [[-1, lightSnow], [1, darkSnow]]) {
        const end = keys[i + dir][0], depth = height * (0.42 + q() * 0.28);
        const top = ridge.filter((p) => (p[0] - x) * dir > 0 && (p[0] - end) * dir <= 0);
        if (dir < 0) top.reverse();
        // 雪の下の縁。谷筋に沿って長い舌を垂らす
        const low = [], far = top.length ? top[top.length - 1][0] : end, span = Math.abs(far - x), count = Math.max(2, Math.round(span / step));
        for (let k = count; k >= 0; k--) { const t = k / count, at = x + (far - x) * t, fall = (1 - t * 0.85) * depth * (k % 2 ? 0.25 + q() * 0.3 : 0.7 + q() * q() * 1.1); const edge = y + (keys[i + dir][1] - y) * t; low.push([at + dir * fall * 0.28, edge + fall]); }
        const cut = spur.filter((p) => p[1] < y + depth * 1.15);
        fill([...cut.slice().reverse(), ...top, ...low], col, 0.93);
      }
      // 雪を割る岩の筋
      g.strokeStyle = paintCss(body, 0.8); g.lineCap = 'round';
      for (let k = 0; k < 7; k++) { const t = q() * 2 - 1, from = [x + t * 70, y + Math.abs(t) * height * 0.3 + 16 + q() * height * 0.3]; g.lineWidth = 1 + q() * 3.5; g.beginPath(); g.moveTo(...from); g.lineTo(from[0] + t * 18, from[1] + 12 + q() * 20); g.lineTo(from[0] + t * 26 + q() * 6, from[1] + 30 + q() * 30); g.stroke(); }
      fill([...spur, ...spur.slice().reverse().map((p, k, a) => [p[0] + 5 + (a.length - k) * 4 + q() * 9, p[1] + 6])], body.clone().multiplyScalar(0.7), 0.75);
    }
    const mist = sky(base + 0.06).lerp(new THREE.Color('#ffd0c8').lerp(new THREE.Color('#2a5a80'), n), 0.22);
    const f = g.createLinearGradient(0, H * base - amp * 0.45, 0, H * base + 90); f.addColorStop(0, paintCss(mist, 0)); f.addColorStop(0.7, paintCss(mist, 0.82)); f.addColorStop(1, paintCss(mist, 0.95)); g.fillStyle = f; g.fillRect(0, 0, W, H);
    g.restore();
    for (let i = 0; i < 9; i++) { const x = q() * W, y = H * base + 20 + q() * 40, R = 90 + q() * 170; g.save(); g.translate(x, y); g.scale(1, 0.14); const o = g.createRadialGradient(0, 0, 0, 0, 0, R); o.addColorStop(0, paintCss(mist, 0.75)); o.addColorStop(1, paintCss(mist, 0)); g.fillStyle = o; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); }
  });
}

// ───── 浜の海。うねり、波打ちぎわのレース、濡れた砂の映り込み
const BEACH = 'vec2 d2=abs(p.xz-vec2(34.5,30.))-vec2(4.5,3.);float sd=length(max(d2,0.))+min(max(d2.x,d2.y),0.);';
const NOISE = 'float hs(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}'
  // 泡の網目。細胞の境目ほど 1 に近い
  // 沖は一方向から寄せるうねり、岸の近くは岸の形に沿う波
  + 'float swell(vec2 x,float sd,float t){float bend=ns(x*.16)*7.+ns(x*.5+9.)*2.;float far=sin(dot(x,vec2(.55,1.))*1.5+bend+t*1.5)*.15*(.4+ns(x*.23+t*.05))+sin(dot(x,vec2(1.3,.4))*1.9+bend*.6+t*1.9)*.06;float near=sin(sd*3.+t*1.7+ns(x*.6)*3.)*.11;return mix(near,far,smoothstep(.8,2.8,sd))*smoothstep(0.,1.2,sd)+(ns(x*2.2+vec2(t*.6,t*.3))-.5)*.05*smoothstep(0.,1.,sd);}'
  + 'float lace(vec2 x){vec2 i=floor(x),f=fract(x);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int u=-1;u<=1;u++){vec2 o=vec2(u,y);vec2 c=o+vec2(hs(i+o),hs(i+o+7.3))-f;float d=dot(c,c);if(d<a){b=a;a=d;}else if(d<b)b=d;}return 1.-smoothstep(0.,.22,sqrt(b)-sqrt(a));}';
function shoreline(group, anim) {
  const uniforms = { t: { value: 0 }, n: { value: 0 } };
  const vs = 'uniform float t;varying vec3 p,wp;varying float h;' + NOISE + 'void main(){vec3 q=position+vec3(36.,-.55,27.);';
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(44, 44, 130, 130).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms,
    vertexShader: vs + '{vec3 p=q;' + BEACH + 'h=swell(p.xz,sd,t);}q.y+=h;p=q;vec4 w4=modelMatrix*vec4(position+vec3(0.,h,0.),1.);wp=w4.xyz;gl_Position=projectionMatrix*viewMatrix*w4;}',
    fragmentShader: 'uniform float t,n;varying vec3 p,wp;varying float h;' + NOISE + 'void main(){' + BEACH
      + 'float h0=swell(p.xz,sd,t);vec3 nr=normalize(vec3(h0-swell(p.xz+vec2(.12,0.),sd,t),.12,h0-swell(p.xz+vec2(0.,.12),sd,t)));vec3 v=normalize(cameraPosition-wp);vec3 rf=reflect(-v,nr);'
      + 'float up=clamp(rf.y,0.,1.);vec3 skyc=mix(vec3(1.,.62,.36),vec3(.62,.3,.52),smoothstep(.2,.6,up));skyc=mix(skyc,vec3(.12,.17,.42),smoothstep(.55,.92,up));skyc=mix(skyc,skyc*vec3(.25,.4,.75),n);'
      + 'float rip=ns(p.xz*1.7+vec2(t*.3,t*.2))*.6+ns(p.xz*4.1-vec2(t*.5,0.))*.4;'
      + 'vec3 c=mix(vec3(.012,.05,.12),skyc,clamp(.12+(rip-.5)*.35+h*1.5+nr.z*1.35,0.,.85));'
      + 'float path=exp(-pow((p.x-p.z-1.5)/3.2,2.))*smoothstep(.62,.9,ns(p.xz*vec2(3.,7.)+t*.8));c+=vec3(1.,.72,.42)*path*.8*(1.-n);'
      + 'float w=sd+(ns(p.xz*1.3+t*.25)-.5)*.7;float surge=.5+.5*sin(t*1.1+(p.x+p.z)*.3);'
      // 岸に寄せる幅のある泡と、沖の波頭
      + 'float band=(1.-smoothstep(.5+surge*.9,1.3+surge*1.2,w));vec2 wob=vec2(ns(p.xz*1.7+t*.2),ns(p.xz*1.7+31.))*1.8;float net=max(lace(p.xz*2.2+wob+vec2(sin(t*.6),t*.15)),lace(p.xz*4.6+wob*1.6+7.)*.7)*smoothstep(.2,.6,ns(p.xz*1.3+wob));'
      + 'float foam=band*clamp(net*(.45+1.3*ns(p.xz*.9-vec2(0.,t*.4)))+(1.-smoothstep(0.,.45,w))*.85+ns(p.xz*3.)*.3-.05,0.,1.);'
      + 'float ph=dot(p.xz,vec2(.55,1.))*1.5+ns(p.xz*.16)*7.+ns(p.xz*.5+9.)*2.+t*1.5+(ns(p.xz*2.3)-.5)*.9;float crest=smoothstep(.975,.998,sin(ph))*smoothstep(1.4,2.4,sd)*smoothstep(.35,.62,ns(p.xz*.42+3.))*(.3+.7*ns(p.xz*5.+t));foam=max(foam,crest*.8);'
      + 'c=mix(c,mix(vec3(1.,.9,.86),vec3(.55,.7,.95),n),clamp(foam,0.,1.));'
      + 'float edge=1.-smoothstep(14.,21.,length(p.xz-vec2(36.,28.)));gl_FragColor=vec4(c,edge);}' }));
  sea.position.set(36, -0.55, 27); sea.frustumCulled = false; group.add(sea);
  // 砂の上を寄せて返す水の膜
  const wash = fx(new THREE.Mesh(new THREE.PlaneGeometry(9, 6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 p;void main(){p=position+vec3(34.5,0.,30.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,n;varying vec3 p;' + NOISE + 'void main(){float e=min(min(p.z-27.,33.-p.z),39.-p.x);float w=e+(ns(p.xz*1.4)-.5)*.8;float reach=1.+.6*sin(t*1.1+(p.x+p.z)*.3);'
      + 'float wet=1.-smoothstep(reach*.6,reach+.9,w);float film=1.-smoothstep(reach-.15,reach,w);'
      + 'float streak=ns(vec2((p.x-p.z)*2.2,(p.x+p.z)*.35+sin(t*.5)*.2));vec3 c=mix(vec3(.5,.24,.42),vec3(1.,.66,.45),smoothstep(.35,.75,streak));c=mix(c,c*vec3(.3,.5,.9),n);float a=wet*(.2+.4*smoothstep(.45,.8,streak))+film*.12;'
      + 'float lip=smoothstep(reach-.7,reach-.1,w)*(1.-smoothstep(reach-.06,reach+.04,w));float froth=max(lip,(1.-smoothstep(0.,.45,w))*.8)*clamp(lace(p.xz*4.5+vec2(ns(p.xz*3.),ns(p.xz*3.+9.))*1.5+vec2(0.,t*.2))+lip*lip*.8,0.,1.);float old=(1.-smoothstep(.02,.09,abs(w-reach-.45)))*smoothstep(.3,.6,ns(p.xz*2.))*.7;froth=max(froth,old);'
      + 'c=mix(c,mix(vec3(1.,.93,.9),vec3(.6,.75,1.),n),froth);a=max(a,froth*.95);gl_FragColor=vec4(c,a);}' })));
  wash.position.set(34.5, 0.015, 30); group.add(wash);
  anim.push((t) => { uniforms.t.value = t; });
  return uniforms;
}

// 氷の洞の内側の絵。厚い青い層、奥の明かり、気泡、天井のつらら
function cavern(g, s) {
  const r = rng(91);
  const q = g.createRadialGradient(s * 0.36, s * 0.34, 20, s * 0.5, s * 0.5, s * 0.75); q.addColorStop(0, '#bff4ff'); q.addColorStop(0.18, '#3fb0e8'); q.addColorStop(0.5, '#0e4aa0'); q.addColorStop(1, '#04123c'); g.fillStyle = q; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 46; i++) {
    const y = r() * s, a = r() * 9, w = 14 + r() * 60;
    g.fillStyle = ['rgba(150,230,255,.14)', 'rgba(3,20,70,.28)', 'rgba(60,170,230,.18)'][i % 3]; g.beginPath();
    for (let x = 0; x <= s; x += 40) g.lineTo(x, y + Math.sin(x * 0.006 + a) * 70 + Math.sin(x * 0.019 + a) * 18);
    for (let x = s; x >= 0; x -= 40) g.lineTo(x, y + w + Math.sin(x * 0.006 + a + 0.4) * 70); g.fill();
  }
  for (let i = 0; i < 420; i++) { const x = r() * s, y = r() * s, R = 1.5 + r() * r() * r() * 17; g.strokeStyle = `rgba(215,248,255,${0.15 + r() * 0.5})`; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - R * 0.35, y - R * 0.35, R * 0.18, 0, TAU); g.fill(); }
  // 天井と床から張り出す氷
  for (const [top, col, len] of [[1, 'rgba(20,90,170,.9)', 260], [1, 'rgba(4,22,66,.95)', 170], [0, 'rgba(6,30,84,.9)', 180]]) {
    for (let x = -20; x < s; ) { const w = 26 + r() * 70, h = 60 + r() * r() * len, y0 = top ? 0 : s, dir = top ? 1 : -1; g.fillStyle = col; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + w * 0.5 + (r() - 0.5) * 20, y0 + dir * h); g.lineTo(x + w, y0); g.fill(); g.strokeStyle = 'rgba(170,235,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + w * 0.5, y0 + dir * h); g.stroke(); x += w * 0.7; }
  }
}

// 洞の口を手前から縁どる氷。中央は透ける
function icemouth(g, s) {
  const r = rng(57), poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x * s, y * s)); g.fill(); };
  const top = (x) => 0.13 + 0.09 * Math.pow(Math.abs(x - 0.55) * 2, 2) + Math.sin(x * 17) * 0.018;
  const side = (y, flip) => (flip ? 0.09 : 0.11) + Math.sin(y * 13 + flip * 2) * 0.025 + Math.pow(y, 3) * 0.05;
  const down = g.createLinearGradient(0, 0, 0, s * 0.34); down.addColorStop(0, '#020a26'); down.addColorStop(0.55, '#0a3474'); down.addColorStop(1, 'rgba(60,160,220,.85)');
  const pts = [[0, 0]]; for (let i = 0; i <= 40; i++) pts.push([i / 40, top(i / 40) + (r() - 0.5) * 0.025]); pts.push([1, 0]); poly(pts, down);
  for (let x = 0.01; x < 0.99; x += 0.012 + r() * 0.03) {
    const y = top(x) - 0.02, w = 0.006 + r() * 0.014, len = 0.03 + r() * r() * 0.15;
    const q = g.createLinearGradient(0, y * s, 0, (y + len) * s); q.addColorStop(0, 'rgba(40,130,200,.95)'); q.addColorStop(1, 'rgba(215,248,255,.85)');
    poly([[x - w, y], [x + w * 0.2, y + len], [x + w, y]], q);
  }
  for (const flip of [0, 1]) {
    const X = (v) => (flip ? 1 - v : v), q = g.createLinearGradient(X(0) * s, 0, X(0.16) * s, 0); q.addColorStop(0, '#020a26'); q.addColorStop(0.6, '#0b3c80'); q.addColorStop(1, 'rgba(90,190,235,.75)');
    const wall = [[X(0), 0]]; for (let i = 0; i <= 24; i++) wall.push([X(side(i / 24, flip) + (r() - 0.5) * 0.02), i / 24]); wall.push([X(0), 1]); poly(wall, q);
    for (let i = 0; i < 26; i++) { const y = r(), v = r() * side(y, flip); g.strokeStyle = 'rgba(160,230,255,.22)'; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(X(v) * s, y * s); g.lineTo(X(v + (r() - 0.5) * 0.03) * s, (y + 0.06 + r() * 0.12) * s); g.stroke(); }
  }
  for (let i = 0; i < 260; i++) {
    const t = r() < 0.5, x = t ? r() : r() < 0.5 ? r() * 0.1 : 1 - r() * 0.1, y = t ? r() * 0.12 : r(), R = (0.002 + r() * r() * r() * 0.012) * s;
    g.strokeStyle = `rgba(200,245,255,${0.2 + r() * 0.45})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x * s, y * s, R, 0, TAU); g.stroke();
  }
}
function shafts(g, s) {
  g.filter = `blur(${s * 0.008}px)`;
  for (const [x, w, a] of [[0.3, 0.035, 0.6], [0.4, 0.015, 0.4], [0.6, 0.06, 0.45], [0.78, 0.022, 0.5]]) {
    const q = g.createLinearGradient(0, s * 0.1, 0, s * 0.9); q.addColorStop(0, `rgba(190,240,255,${a})`); q.addColorStop(0.5, `rgba(120,210,255,${a * 0.45})`); q.addColorStop(1, 'rgba(120,210,255,0)');
    g.fillStyle = q; g.beginPath(); g.moveTo((x - w / 2) * s, s * 0.09); g.lineTo((x + w / 2) * s, s * 0.09); g.lineTo((x - 0.16 + w * 1.6) * s, s * 0.92); g.lineTo((x - 0.16 - w * 1.6) * s, s * 0.92); g.fill();
  }
  g.filter = 'none';
}

// ───── 台の下の柱状の岩の崖と、雪の台の縁の吹きだまり・つらら
// 同じ高さの台どうしが接する辺は内側なので飾らない
const DECKS = [[-27, -17, 14, 11, 16], [-35, -14, 8, 5, 16], [-43, -16, 8, 9, 16], [-24, 1, 8, 7, 6], [-24, 8, 5, 6, 6], [-15, 9, 5, 6, 6], [4, 28, 8, 5, 6], [4, 16, 4, 12, 6], [4, 10, 5, 6, 6]];
function rim(step, f) {
  for (const [x, z, w, d, h] of DECKS) for (const [ax, az, ux, uz, len, nx, nz] of [[x, z, 1, 0, w, 0, -1], [x, z + d, 1, 0, w, 0, 1], [x, z, 0, 1, d, -1, 0], [x + w, z, 0, 1, d, 1, 0]]) {
    let run = [];
    const flush = () => { if (run.length > 1) f(run, nx, nz, h); run = []; };
    const count = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= count; i++) {
      const s = i / count * len, px = ax + ux * s, pz = az + uz * s, ox = px + nx * 0.3, oz = pz + nz * 0.3;
      if (DECKS.some((o) => o[4] === h && ox > o[0] && ox < o[0] + o[2] && oz > o[1] && oz < o[1] + o[3])) flush(); else run.push([px, pz]);
    }
    flush();
  }
}
function basalt(p, x, z, top, rad, r, side, cap, far) {
  const base = new THREE.Color(side), deep = new THREE.Color(far), hi = new THREE.Color(cap), turn = r() * 0.3;
  let y = top, width = rad * (0.75 + r() * 0.55);
  // 上は短い節を積み、下は一本で霞へ落とす
  for (const len of [0.5 + r() * 1.4, 0.8 + r() * 1.6, 1 + r() * 2, 20]) {
    const tone = 0.6 + r() * 0.8, first = y === top, h = len;
    p.push(paintBy(new THREE.CylinderGeometry(width, width * 1.03, h, 6, len > 9 ? 4 : 1, true), (px, py) => C.copy(base).multiplyScalar(tone).lerp(deep, ease(2, 15, top - (y - h / 2 + py)))).applyMatrix4(place([x, y - h / 2, z], [0, turn + r() * 0.12, 0])));
    if (cap || !first) p.push(at(new THREE.CircleGeometry(width, 6, Math.PI / 2).rotateX(-Math.PI / 2), first ? hi : C.copy(base).multiplyScalar(1.5).getHex(), [x, y, z], [0, turn, 0]));
    y -= len; width *= 0.93 + r() * 0.14;
  }
}
function cliffsAndDrifts(r, addSolid) {
  const rocks = [], ice = [], icicles = [], lips = [];
  rim(0.62, (run, nx, nz, h) => {
    const snowy = h > 10, cave = !snowy && run[0][0] >= 4, front = nx + nz > 0;
    run.forEach(([px, pz], i) => {
      const bag = cave ? ice : rocks, side = cave ? '#0c4a94' : snowy ? '#2c2a4c' : '#4a3844', far = cave ? '#041438' : snowy ? '#141e44' : '#1a122c';
      basalt(bag, px - nx * 0.12, pz - nz * 0.12, h - (snowy ? 0.75 : 0.45) - r() * 0.45, 0.36 + r() * 0.08, r, side, cave ? '#3a94c8' : snowy ? '#b8c6ec' : '#8a6e66', far);
      if (front && i % 2) basalt(bag, px + nx * 0.38 + (r() - 0.5) * 0.3, pz + nz * 0.38 + (r() - 0.5) * 0.3, h - 1.8 - r() * 3.6, 0.34 + r() * 0.1, r, side, null, far);
    });
    if (!snowy) return;
    // 縁に沿う低い吹きだまり。端は細くする
    const P = 7, N = run.length, pos = [], idx = [], col = [];
    run.forEach(([px, pz], i) => {
      const k = Math.min(1, Math.min(i, N - 1 - i) / 2), wide = (0.34 + 0.2 * Math.sin(px * 1.3 + pz * 1.7) + 0.1 * Math.sin(px * 3.1 - pz * 2.3)) * (0.35 + 0.65 * k), thick = 0.5 + 0.25 * Math.sin(px * 0.9 - pz * 1.4);
      [[-0.06, -0.02], [0.45, -0.01], [0.85, -0.09], [1.05, -0.26], [0.95, -0.46], [0.6, -0.62 - thick * 0.3], [-0.02, -0.75 - thick * 0.3]].forEach(([o, y], j) => {
        pos.push(px + nx * o * wide, h + y, pz + nz * o * wide);
        C.set(j < 3 ? '#d6e0fa' : j < 5 ? '#aebcec' : '#7686c4'); col.push(C.r, C.g, C.b);
      });
      if (i) for (let j = 0; j < P - 1; j++) { const a = (i - 1) * P + j, b = i * P + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      for (let m = 0; m < 2; m++) if (r() < 0.7) { const len = 0.15 + r() * r() * 1.1, along = (r() - 0.5) * 0.5; icicles.push(at(cone(0.035 + len * 0.055, len, 5), '#d4f4ff', [px + nx * wide * 0.9 + Math.abs(nz) * along, h - 0.5 - len / 2, pz + nz * wide * 0.9 + Math.abs(nx) * along], [Math.PI, 0, 0])); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    lips.push(g);
  });
  addSolid(rocks);
  addSolid(ice, once('cliff-ice', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, flatShading: true, emissive: lin('#06307a'), emissiveIntensity: 0.18 })));
  addSolid(lips, once('snow-m', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: lin('#3a4a90'), emissiveIntensity: 0.35 })));
  addSolid(icicles, once('icicle-m', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, flatShading: true, emissive: lin('#3a90d0'), emissiveIntensity: 0.5 }))).castShadow = false;
}

// ───── 生き物と置き物
// 羊。向きは +x
function sheep(sweater) {
  const p = [], wool = '#efe9dc', skin = '#3a2f33';
  for (const [x, y, z, s] of [[0, 0.42, 0, 0.3], [-0.2, 0.42, 0.08, 0.22], [-0.2, 0.42, -0.08, 0.22], [0.14, 0.46, 0.08, 0.21], [0.14, 0.46, -0.08, 0.21]]) p.push(at(rock(s, 1), sweater ? '#c83a34' : wool, [x, y, z]));
  if (sweater) for (let i = 0; i < 9; i++) p.push(at(cone(0.06, 0.09, 3), '#f4f0e4', [-0.32 + i * 0.075, 0.5 + (i % 2) * 0.05, 0.27]), at(block(0.62, 0.035, 0.04), '#f4f0e4', [-0.04, 0.34, 0.28]));
  p.push(at(rock(0.15, 1), skin, [0.42, 0.62, 0]), at(rock(0.09, 1), wool, [0.38, 0.76, 0]));
  for (const z of [-1, 1]) { p.push(at(block(0.05, 0.05, 0.16), skin, [0.38, 0.68, z * 0.17], [z * 0.3, 0, 0]), at(ball(0.028, 6, 5), '#fff', [0.53, 0.66, z * 0.07]), at(new THREE.TorusGeometry(0.08, 0.025, 4, 8, 4), '#c8b090', [0.38, 0.72, z * 0.12])); for (const x of [-0.18, 0.18]) p.push(at(pole(0.035, 0.035, 0.26, 5), skin, [x, 0.13, z * 0.13])); }
  return solid(p);
}
// 寝そべらずに立って眠る、たてがみの長い小型の馬。向きは +x
function horse(body, mane) {
  const p = [at(rock(0.34, 1), body, [-0.1, 0.56, 0], null, [1.35, 0.9, 0.85]), at(pole(0.11, 0.17, 0.46, 7), body, [0.3, 0.72, 0], [0, 0, -0.75]), at(rock(0.15, 1), body, [0.52, 0.82, 0], [0, 0, -0.5], [1.4, 0.85, 0.85]), at(rock(0.16, 0), mane, [0.3, 0.9, 0], [0, 0, 0.6], [1.5, 1.1, 0.5]), at(cone(0.12, 0.55, 5), mane, [-0.6, 0.45, 0], [0, 0, -0.6])];
  for (const z of [-1, 1]) { p.push(at(cone(0.04, 0.13, 4), body, [0.46, 1, z * 0.07]), at(block(0.08, 0.015, 0.02), '#2a2024', [0.6, 0.86, z * 0.125])); for (const x of [-0.36, 0.18]) p.push(at(pole(0.055, 0.045, 0.44, 6), body, [x, 0.22, z * 0.17]), at(pole(0.06, 0.07, 0.07, 6), '#2a2024', [x, 0.04, z * 0.17])); }
  return solid(p);
}
// 柱状の岩。上面は明るく
function column(p, x, z, top, bottom, rad, r) {
  const h = top - bottom, t = r() * 0.12;
  p.push(paintBy(new THREE.CylinderGeometry(rad, rad, h, 6), (px, py) => C.setRGB(0.09 + t * 0.3, 0.09 + t * 0.3, 0.13 + t * 0.35).multiplyScalar(py > h / 2 - 0.01 ? 2.3 : 1)).applyMatrix4(place([x, bottom + h / 2, z], [0, r() * 0.1, 0])));
}
function crag(p, x, z, top, bottom, rad, r, side, cap, k = 6) {
  const h = top - bottom, base = new THREE.Color(side).multiplyScalar(0.8 + r() * 0.45), hi = new THREE.Color(cap);
  p.push(paintBy(new THREE.CylinderGeometry(rad * (0.8 + r() * 0.2), rad * 1.15, h, k, 1, true), (px, py) => C.copy(base).multiplyScalar(0.65 + 0.45 * (py / h + 0.5))).applyMatrix4(place([x, bottom + h / 2, z], [0, r() * 3, 0])));
  p.push(at(new THREE.CircleGeometry(rad * 0.98, k, Math.PI / 2).rotateX(-Math.PI / 2), hi.getHex(), [x, top, z]));
}
const boulder = (p, r, x, y, z, s, col) => p.push(at(rock(s, 0), col, [x, y, z], [r() * 3, r() * 3, r() * 3], [1, 0.6 + r() * 0.8, 1]));

export default {
  ground: -3, skirt: (w) => (w.a[1] > 14 ? 2.6 : w.a[1] > 4 ? 1.5 : 0.9), trim: null,
  dust: [0.15, 0.22, '#dfe8ff'],
  floor: Object.fromEntries(['main', 'station', 'fair', 'court', 'ice', 'tower', 'slide', 'sweets', 'snow', 'parlor'].map((k) => [k, k === 'snow' ? ['#ccd8f6', '#c6d2f2'] : k === 'parlor' ? ['#ffffff', '#fbfbff'] : ['#ffffff', '#ece8f2']])),
  mat: (name) => floorMat(name === 'floor' ? 'main' : name),
  side: (name) => once('side-' + name, () => phys({ color: SIDE[name] || SIDE.station, roughness: 0.7, side: THREE.DoubleSide })),
  rail: { color: '#8a86a0', roughness: 0.6 },
  sky(g, W, H) { paintSky(g, W, H, 0); },
  check(c, i, { anim }) {
    // 旅人の石積み。通ると中の火がともる
    const p = [], x = c.x + 0.35, z = c.z + 0.35, r = rng(i * 7 + 3);
    for (let k = 0; k < 4; k++) p.push(at(rock(0.27 - k * 0.045, 0), k % 2 ? '#8d8894' : '#6a6672', [x, c.h + 0.13 + k * 0.24, z], [r(), r() * 3, r()], [1.2, 0.62, 1.2]));
    const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: '#555' }), b = new THREE.Mesh(ball(0.11, 8, 6), lamp);
    b.position.set(x, c.h + 1.14, z); g.add(solid(p), b);
    anim.push((t, w) => { if (w.checkIndex >= i) lamp.color.setRGB(3.4, 1.9, 0.6); else lamp.color.setRGB(0.3, 0.3, 0.4); });
    return g;
  },
  goal(G, { anim }) {
    // 雪の中の湯つぼ。石の縁と湯気
    const g = new THREE.Group(), p = [], cx = G.x + G.w / 2, cz = G.z + G.d / 2, R = Math.min(G.w, G.d) / 2, r = rng(8);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; if (Math.cos(a) > 0.82) continue; boulder(p, r, cx + Math.cos(a) * R * 1.05, G.h + 0.05, cz + Math.sin(a) * R * 1.05, 0.2 + r() * 0.1, i % 2 ? '#5a5668' : '#75707e'); }
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(R * 0.9, 0.05, 6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7ffff0').multiplyScalar(2), toneMapped: false })));
    ring.rotation.x = Math.PI / 2; ring.position.set(cx, G.h + 0.03, cz);
    const N = 26, m = puffs(N, puffMat('#dffcff', 0.28)); g.add(solid(p), ring, m);
    anim.push((t) => { ring.scale.setScalar(1 + 0.04 * Math.sin(t * 2)); for (let i = 0; i < N; i++) { const k = (t * 0.16 + i / N) % 1, a = i * 2.4; setPuff(m, i, cx + Math.cos(a) * R * 0.8 - k * 0.5, G.h + 0.1 + k * 1.8, cz + Math.sin(a) * R * 0.8 - k * 0.5, 0.3 + Math.sin(k * Math.PI) * 0.8); } m.instanceMatrix.needsUpdate = true; });
    return g;
  },
  mover(m, { anim }) {
    const g = new THREE.Group(), r = rng(Math.floor((m.x ?? m.a[0]) * 13 + 57));
    const wobble = (o) => anim.push((t, w) => { const a = w.t - (m.hit || -9); o.rotation.z = a >= 0 && a < 0.8 ? Math.sin(a * 24) * 0.16 * (1 - a / 0.8) : 0; });
    if (m.skin === 'icicle') {
      // 床から伸びた氷の柱
      const p = [at(cone(m.r, m.tall, 6), '#bfefff', [0, m.tall / 2, 0]), at(cone(m.r * 0.55, m.tall * 0.65, 5), '#7fd0ff', [m.r * 0.6, m.tall * 0.3, 0.1], [0, 0, -0.25]), at(cone(m.r * 0.5, m.tall * 0.5, 5), '#dff8ff', [-m.r * 0.55, m.tall * 0.22, 0.2], [0, 0, 0.3])];
      const o = solid(p, once('ice-m', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, flatShading: true, emissive: lin('#2a90d0'), emissiveIntensity: 0.6 }))); g.add(o); g.position.set(m.x, m.y, m.z); wobble(o); return g;
    }
    if (m.skin === 'horse') { const o = horse(m.x > -32 ? '#b86a3a' : '#4a3a40', m.x > -32 ? '#f0dcb0' : '#d8d0d8'); o.scale.setScalar(1.15); g.add(o); g.position.set(m.x, m.y, m.z); o.rotation.y = -0.4; wobble(o); return g; }
    if (m.skin === 'bubble') {
      const mud = phys({ color: '#8a7a80', roughness: 0.12, clearcoat: 1 }), o = new THREE.Mesh(ball(m.r, 20, 12), mud); o.castShadow = true; g.add(o); g.position.set(m.x, m.y, m.z);
      anim.push((t) => { const k = (t * 0.7) % 1, s = 0.6 + k * 0.6; o.scale.set(s, k < 0.9 ? s * 0.9 : 0.2, s); }); return g;
    }
    if (m.skin === 'mudpot') {
      // ぐるぐる回る泥の池
      const map = once('mud', () => canvasTex(512, (c, s) => { c.fillStyle = '#7c6a72'; c.fillRect(0, 0, s, s); c.translate(s / 2, s / 2); for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? '#a89094' : '#5a4a58'; c.lineWidth = 18; c.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * 5 + i * TAU / 5, d = k / 60 * s * 0.48; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.stroke(); } const q = rng(3); for (let i = 0; i < 40; i++) { const a = q() * TAU, d = q() * s * 0.42; c.fillStyle = 'rgba(230,215,215,.7)'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, 4 + q() * 12, 0, TAU); c.fill(); } }));
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.85, 0.5, 40), [phys({ color: '#5a4850' }), phys({ map, roughness: 0.18, clearcoat: 1 }), phys({ color: '#5a4850' })]); disc.position.y = -0.25; disc.receiveShadow = true;
      const rim = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.09, 6, 48), phys({ color: '#e0b85a', roughness: 0.5 }))); rim.rotation.x = Math.PI / 2;
      const o = new THREE.Group(); o.add(disc); g.add(o, rim); g.position.set(m.x, m.y + 0.005, m.z); anim.push(() => { o.rotation.y = m.yaw; }); return g;
    }
    if (m.type === 'tray') {
      const p = [], isColumn = m.skin === 'column';
      if (isColumn) {
        for (const [x, z] of [[0, 0], [0.62, 0.36], [-0.62, 0.36], [0.62, -0.36], [-0.62, -0.36], [0, 0.72], [0, -0.72]]) column(p, x, z, x || z ? -0.04 - r() * 0.03 : -0.01, -8, 0.42, r);
        p.push(at(block(m.hw * 1.5, 0.02, 0.08), '#e8c070', [0, 0.004, 0]), at(block(0.08, 0.02, m.hd * 1.5), '#e8c070', [0, 0.004, 0]));
      } else {
        // 大地から割れた岩盤。下に赤い熱がのぞく
        p.push(at(block(m.hw * 2, 0.3, m.hd * 2), '#5a3c3a', [0, -0.16, 0]), at(block(m.hw * 1.7, 0.02, m.hd * 1.7), '#6e8a4a', [0, 0.002, 0]));
        for (let i = 0; i < 12; i++) boulder(p, r, (r() - 0.5) * m.hw * 1.6, -0.55 - r() * 0.3, (r() - 0.5) * m.hd * 1.6, 0.3 + r() * 0.2, i % 3 ? '#3a2426' : '#c8481c');
        for (let i = 0; i < 16; i++) p.push(at(cone(0.04, 0.12, 4), i % 3 ? '#8fae5a' : '#e8d870', [(r() - 0.5) * m.hw * 1.6, 0.06, (i % 2 ? 1 : -1) * m.hd * (0.6 + r() * 0.25)]));
      }
      g.add(solid(p));
      const k = {};
      for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
        const w = (x ? m.hd : m.hw) * 2, leaf = [];
        for (let i = 0; i < 5; i++) { const u = (i / 4 - 0.5) * (w - 0.12); leaf.push(at(pole(0.055, 0.07, m.wall * (i % 2 ? 0.8 : 1), 6), isColumn ? '#9a98b4' : '#8a6050', [x ? 0 : u, m.wall * (i % 2 ? 0.4 : 0.5), x ? u : 0])); }
        leaf.push(at(block(x ? 0.05 : w, 0.05, x ? w : 0.05), '#d8b070', [0, m.wall * 0.7, 0]));
        const o = solid(leaf); o.position.set(x * (m.hw - 0.06), 0, z * (m.hd - 0.06)); g.add(o); k[s] = 1;
        anim.push(() => { k[s] += ((m.open.includes(s) ? 0.02 : 1) - k[s]) * 0.25; o.scale.y = k[s]; });
      }
      anim.push(() => g.position.set(m.px, m.py, m.pz));
      return g;
    }
    return null;
  },

  build({ L, id, world, r, group, fixed, anim }) {
    const stage = globalThis.KatamukiStages.find((s) => s.id === id), GY = stage.GEYSER;
    const near = (b, x, z, d) => Math.hypot(b.x - x, b.z - z) < d;
    const addSolid = (p, mat) => { const o = solid(p, mat); group.add(o); return o; };
    this.live = { group, fixed, anim };

    // ───── 1 黒い砂の浜と海
    const shore = shoreline(group, anim);
    this.shore = shore;
    const beach = [];
    // 打ち上げられた氷のかけら
    const bergs = [], glints = [];
    for (let i = 0; i < 34; i++) {
      const big = i < 12, x = big ? 30.4 + r() * 10 : 30.4 + r() * 8.4, edge = i % 3;
      const z = edge === 0 ? (big ? 26.2 - r() * 0.8 : 27.4 + r() * 0.7) : edge === 1 ? (big ? 33.7 + r() * 0.9 : 32.1 + r() * 0.7) : 27.6 + r() * 4.6;
      const bx = edge === 2 ? (big ? 39.7 + r() * 0.9 : 37.6 + r() * 1.2) : x, s = big ? 0.3 + r() * 0.32 : 0.07 + r() * 0.17, y = big ? -0.42 : s * 0.55;
      bergs.push(at(rock(s, 0), i % 2 ? '#9fe0ff' : '#e6faff', [bx, y, z], [r() * 3, r() * 3, r() * 3], [1.2, 0.75, 1]));
      glints.push([bx - 0.05, y + s * 0.8, z, r() * TAU]);
    }
    addSolid(bergs, once('berg-m', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.9, emissive: lin('#3aa8e0'), emissiveIntensity: 0.55 })));
    const spark = puffs(glints.length, puffMat('#ffffff', 0.95, true)); group.add(spark);
    anim.push((t) => { glints.forEach(([x, y, z, p], i) => setPuff(spark, i, x, y, z, 0.04 + 0.34 * Math.max(0, Math.sin(t * 2.2 + p)) ** 8)); spark.instanceMatrix.needsUpdate = true; });
    for (let i = 0; i < 26; i++) boulder(beach, r, 30.2 + r() * 8.8, 0.02, i % 2 ? 27.2 + r() * 0.4 : 32.6 + r() * 0.3, 0.08 + r() * 0.14, '#2e2a34');
    // 海に立つ岩。一番大きいのは石になったトロル
    for (const [x, z, h] of [[37.6, 23, 3.4], [32.5, 23.5, 2.2], [42, 27, 1.8]]) for (let i = 0; i < 6; i++) column(beach, x + (r() - 0.5) * 1.1, z + (r() - 0.5) * 1.1, h * (0.45 + r() * 0.55) - 0.5, -1.2, 0.38, r);
    const tx = 35.6, tz = 25.7, stone = '#7a7484', dark = '#4c4858';
    const troll = new THREE.Group(), body = solid([at(rock(0.95, 1), stone, [0, 0.55, -0.1], null, [1.1, 1, 0.9]), at(rock(0.62, 1), '#8a8494', [0, 1.72, 0.12]), at(cone(0.24, 0.85, 6), '#a89aa0', [0, 1.62, 0.95], [1.9, 0, 0]), at(rock(0.24, 0), dark, [-0.27, 2.02, 0.6], [0, 0, 0.3], [1.5, 0.6, 1]), at(rock(0.24, 0), dark, [0.27, 2.02, 0.6], [0, 0, -0.3], [1.5, 0.6, 1]), at(rock(0.2, 0), stone, [-0.66, 1.82, 0], null, [0.6, 1.5, 0.8]), at(rock(0.2, 0), stone, [0.66, 1.82, 0], null, [0.6, 1.5, 0.8]), at(block(0.5, 0.07, 0.1), '#2a2430', [0, 1.34, 0.66]), ...[-1, 1].flatMap((k) => [at(pole(0.2, 0.28, 1.2, 6), dark, [k * 0.9, 0.55, 0.45], [-0.6, 0, k * 0.25]), at(rock(0.3, 0), stone, [k * 0.82, 0.05, 0.86])]), ...[[-0.3, 2.35, 0], [0.05, 2.45, -0.1], [0.34, 2.3, 0.05], [-0.1, 2.28, -0.35]].map(([x, y, z]) => at(cone(0.2, 0.5, 5), '#7a9a48', [x, y, z], [-0.3, 0, -x]))]);
    troll.add(body); troll.position.set(tx, 0, tz); troll.rotation.y = 0.35; troll.scale.setScalar(1.2); group.add(troll);
    addSolid(beach);
    const eyes = [-1, 1].map((k) => { const eye = fx(new THREE.Mesh(ball(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd23a').multiplyScalar(2.2) }))), pupil = fx(new THREE.Mesh(ball(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#201010' }))); eye.position.set(k * 0.25, 1.82, 0.66); pupil.position.set(k * 0.25, 1.82, 0.8); troll.add(eye, pupil); return [eye, pupil]; });
    let trollAt = -1;
    anim.push((t, w) => { if (w.t < 0.3) trollAt = -1; if (trollAt < 0 && w.ball.x < 36 && w.ball.z > 25) { trollAt = w.t; w.emit('tick', 1); } const a = trollAt < 0 ? 0 : w.t - trollAt, o = trollAt < 0 ? 0.06 : a < 4.5 ? Math.min(1, a * 3) : Math.max(0.06, 1 - (a - 4.5) * 2); eyes.forEach(([eye, pupil], i) => { const q = i ? Math.max(0.06, o * ease(0.5, 0.9, a)) : o; eye.scale.y = q; pupil.scale.y = q; pupil.visible = q > 0.4; }); });
    // 浜で見送る羊
    const s1 = sheep(false); s1.position.set(32.6, 0, 27.9); s1.rotation.y = -0.6; s1.scale.setScalar(1.35); group.add(s1);

    // ───── 2 柱の坂
    const cols = [];
    for (let i = 0; i < 34; i++) {
      const x = 18.2 + i * 0.35 * 1.0, top = x < 30 ? (30 - x) * 0.2 : 0;
      if (x > 30.2) break;
      for (const [z, side] of [[28.55, -1], [32.45, 1]]) { column(cols, x, z + (i % 2) * side * 0.12, top - 0.12 - r() * 0.3, -3, 0.34, r); column(cols, x + 0.17, z + side * 0.58, top - 0.55 - r() * 0.8 + (side < 0 ? 0.3 : 0), -3, 0.34, r); }
    }
    // 上り口の奥にそびえる柱の壁
    for (let i = 0; i < 22; i++) for (let j = 0; j < 3; j++) { const x = 8.4 + i * 0.56, z = 27.4 - j * 0.5 - (i % 2) * 0.2; column(cols, x, z, 3.2 + Math.sin(i * 0.7) * 1.3 + j * 0.9 + r() * 0.4 + (x < 14 ? 3 : 0) - Math.max(0, x - 17) * 0.8, -3, 0.33, r); }
    for (let i = 0; i < 9; i++) column(cols, 14 + i * 0.48, 33.5 + (i % 2) * 0.3, 1.9 - r() * 1.4, -3, 0.33, r);
    addSolid(cols);
    // 岩に小さな赤い扉。玉が来ると開いて、灯りを持った住人がのぞく
    const dx = 17.4, dz = 27.75, house = [];
    for (let i = 0; i < 9; i++) boulder(house, r, dx + (r() - 0.5) * 1.6, 2.9 + r() * 1.4, dz - 0.55 - r() * 0.2, 0.55, '#5c5666');
    house.push(at(block(0.78, 1.02, 0.1), '#f2e2c0', [dx, 2.91, dz - 0.04]), at(block(0.95, 0.12, 0.4), '#6a7a3a', [dx, 3.47, dz]), at(block(0.9, 0.1, 0.45), '#8a8490', [dx, 2.36, dz + 0.1]));
    addSolid(house);
    const room = fx(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.85), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc060').multiplyScalar(1.6) }))); room.position.set(dx, 2.84, dz + 0.02); group.add(room);
    const folk = solid([at(cone(0.17, 0.4, 7), '#3a6ab0', [0, 0.2, 0]), at(ball(0.11, 8, 6), '#f2c8a0', [0, 0.46, 0]), at(cone(0.12, 0.26, 6), '#c8403a', [0, 0.66, 0]), at(ball(0.07, 6, 5), '#fff0a0', [0.2, 0.34, 0.08])]); folk.position.set(dx, 2.43, dz + 0.02); group.add(folk);
    const door = new THREE.Group(), leaf = solid([at(block(0.62, 0.88, 0.07), '#d2382e', [0.31, 0.44, 0]), at(ball(0.045, 6, 5), '#f4c84a', [0.5, 0.42, 0.06]), at(block(0.62, 0.05, 0.02), '#8a201c', [0.31, 0.66, 0.045]), at(block(0.62, 0.05, 0.02), '#8a201c', [0.31, 0.2, 0.045])]); door.add(leaf); door.position.set(dx - 0.31, 2.41, dz + 0.09); group.add(door);
    anim.push((t, w) => { const open = near(w.ball, dx, 30.5, 4.2) || near(w.ball, 14, 30.5, 2); door.rotation.y += ((open ? -2.1 : 0) - door.rotation.y) * 0.08; folk.visible = door.rotation.y < -0.4; folk.position.z = dz + 0.02 + Math.min(0.35, -door.rotation.y * 0.18); folk.rotation.y = Math.sin(t * 3) * 0.3; });

    // ───── 3 青い氷の洞くつ。奥の壁と細いアーチだけにして、玉を隠さない
    const iceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, flatShading: true, transparent: true, opacity: 0.8, emissive: lin('#0a50c0'), emissiveIntensity: 0.6 });
    const wall = [], hang = [], iceSkin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, flatShading: true, side: THREE.DoubleSide, emissive: lin('#0a50c0'), emissiveIntensity: 0.3 });
    // 氷河の壁。青と白の層が波打ち、上の縁は道の側へ巻き込む
    const glacier = (x0, z0, x1, z1, hf) => {
      const len = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / len, nz = -(x1 - x0) / len, g = new THREE.PlaneGeometry(1, 1, Math.round(len * 2.6), 16), A = g.attributes.position;
      const bump = (u, v) => Math.sin(u * 1.9 + v * 7) * 0.22 + Math.sin(u * 4.7 - v * 13) * 0.14;
      for (let i = 0; i < A.count; i++) {
        const u = (A.getX(i) + 0.5) * len, v = A.getY(i) + 0.5, top = hf(u / len) + Math.sin(u * 1.3) * 0.3 + Math.sin(u * 3.1) * 0.18, y = -3 + v * (top + 3), curl = Math.max(0, v - 0.82) / 0.18;
        const out = bump(u, v) + curl * curl * 0.55;
        A.setXYZ(i, x0 + (x1 - x0) * u / len + nx * out, y - curl * curl * curl * 0.25, z0 + (z1 - z0) * u / len + nz * out);
      }
      return paintBy(g, (x, y, z) => { const k = y * 3 + Math.sin(z * 0.45 + x) * 0.9, t = Math.sin(k) * 0.5 + Math.sin(k * 2.3 + 1) * 0.3, crev = Math.sin(z * 4.2 + x * 4.2 + y * 0.6) > 0.93; return C.set(y > wallTop(Math.min(1, Math.max(0, (z - 9.3) / 19.1))) - 0.55 ? '#eefaff' : crev ? '#06286a' : t > 0.45 ? '#d6f6ff' : t > 0 ? '#52c0ee' : t > -0.45 ? '#1c80d8' : '#0c50b0'); });
    };
    const wallTop = (q) => 6.5 + 1.5 * ease(0.08, 0.45, q);
    wall.push(glacier(3.1, 9.3, 3.1, 28.4, wallTop), glacier(8.9, 9.1, 3.1, 9.3, (q) => 6.6 - 0.2 * q));
    for (let i = 0; i < 40; i++) {
      const z = 9.6 + i * 0.47, top = wallTop((z - 9.3) / 19.1) + Math.sin((z - 9.3) * 1.3) * 0.3 + Math.sin((z - 9.3) * 3.1) * 0.18;
      
      if (i % 3) hang.push(at(cone(0.06 + r() * 0.06, 0.4 + r() * 0.7, 5), '#c8f0ff', [3.68 + r() * 0.15, top - 0.6, z], [Math.PI, 0, 0]));
    }
    const arches = [];
    for (const z of [13.2, 20.6]) {
      const g = new THREE.TorusGeometry(2.95, 0.3, 6, 36, Math.PI), A = g.attributes.position;
      for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), j = 1 + Math.sin(x * 3.7 + y * 2.9) * 0.045; A.setXYZ(i, x * j, y * j, A.getZ(i) * (2 + Math.sin(x * 2.3 + z) * 0.7)); }
      arches.push(paintBy(g, (x, y) => C.set(y > 2.5 ? '#eafcff' : y > 1.4 ? '#a8e8ff' : '#58c4f4')).applyMatrix4(place([6, 5.6, z])));
      for (let i = 0; i < 14; i++) { const a = 0.6 + r() * 1.94, h = 0.25 + r() * 0.55; arches.push(at(cone(0.06, h, 5), '#d8f8ff', [6 - Math.cos(a) * 2.75, 5.6 + Math.sin(a) * 2.75 - h / 2, z + (r() - 0.5) * 0.5], [Math.PI, 0, 0])); }
    }
    fx(addSolid(arches, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, flatShading: true, transparent: true, opacity: 0.72, depthWrite: false, emissive: lin('#1a80d0'), emissiveIntensity: 0.7 })));
    addSolid(wall, iceSkin); addSolid(hang, iceMat).castShadow = false;
    // 氷の中の気泡
    const ringTex = once('ring', () => canvasTex(64, (g) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(23, 22, 5, 0, TAU); g.fill(); }));
    const bubbles = puffs(240, new THREE.MeshBasicMaterial({ map: ringTex, color: '#cff2ff', transparent: true, opacity: 0.75, depthWrite: false })); group.add(bubbles);
    for (let i = 0; i < 240; i++) { const k = i % 8, z = 9.8 + ((i / 8) | 0) * 0.62 + r() * 0.4; setPuff(bubbles, i, 3.62 + r() * 0.35, 6.15 + k * 0.17 + r() * r() * 1.1, z, 0.04 + r() * r() * r() * 0.26); }
    // 張り出した氷の天井。道の奥側だけにかぶせ、玉を隠さない
    const roof = new THREE.PlaneGeometry(1, 1, 8, 60), RA = roof.attributes.position;
    for (let i = 0; i < RA.count; i++) {
      const u = RA.getX(i) + 0.5, v = RA.getY(i) + 0.5, z = 9.4 + v * 19, reach = 2.1 + Math.sin(z * 1.7) * 0.35 + Math.sin(z * 4.1) * 0.2;
      RA.setXYZ(i, 3 + u * reach, wallTop((z - 9.3) / 19.1) + Math.sin((z - 9.3) * 1.3) * 0.3 + u * 0.9 - u * u * 0.5 + Math.sin(u * 9 + z * 3) * 0.12, z);
    }
    const roofIce = paintBy(roof, (x, y, z) => { const k = Math.sin(z * 2.3 + x * 3.1) + Math.sin(z * 5.2 - x * 2); return C.set(x > 4.7 ? '#e4faff' : k > 0.8 ? '#bceeff' : k > -0.4 ? '#3aa6e8' : '#1060c0'); });
    fx(addSolid([roofIce], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false, emissive: lin('#1a78d0'), emissiveIntensity: 0.55 })));
    for (let i = 0; i < 70; i++) { const z = 9.6 + r() * 18.6, x = 4.4 + r() * 1, h = 0.25 + r() * r() * 1; hang.push(at(cone(0.05 + h * 0.07, h, 5), '#d8f6ff', [x, wallTop((z - 9.3) / 19.1) + Math.sin((z - 9.3) * 1.3) * 0.3 + 0.35 - h / 2, z], [Math.PI, 0, 0])); }
    // 天井の割れ目から差す光
    const beamTex = once('beam', () => canvasTex(128, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, s, 0); [0, 0.35, 0.65, 1].forEach((p, i) => h.addColorStop(p, i === 1 || i === 2 ? '#000' : 'rgba(0,0,0,0)')); g.fillStyle = h; g.fillRect(0, 0, s, s); }));
    const beams = [12, 16.5, 21.8, 26].map((z, i) => {
      const mat = new THREE.MeshBasicMaterial({ map: beamTex, color: '#bfefff', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.8 + (i % 2) * 0.9, 4.2), mat)); o.position.set(5.3, 7.75, z); o.rotation.set(0, Math.PI / 4, -0.42, 'ZYX'); group.add(o);
      const pool = fx(new THREE.Mesh(new THREE.CircleGeometry(0.9 + (i % 2) * 0.35, 28), new THREE.MeshBasicMaterial({ map: dot(), color: '#c8f4ff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })));
      pool.rotation.x = -Math.PI / 2; pool.position.set(5.9, 6.03, z); group.add(pool);
      return [o.material, pool.material, i];
    });
    anim.push((t) => { for (const [a, b, i] of beams) { const k = 0.75 + 0.25 * Math.sin(t * 0.9 + i * 2); a.opacity = 0.75 * k; b.opacity = 0.55 * k; } });
    // 洞の奥行き。玉が中にいる間、背景を氷の内側に替える
    const inside = fx(new THREE.Mesh(PLANE(), new THREE.MeshBasicMaterial({ map: canvasTex(1024, cavern), transparent: true, depthWrite: false, fog: false, toneMapped: false })));
    inside.quaternion.copy(FACING); inside.frustumCulled = false; inside.visible = false; fixed.add(inside); this.cave = inside;
    this.mouth = [[icemouth, THREE.NormalBlending], [shafts, THREE.AdditiveBlending]].map(([paint, blending], i) => {
      const o = fx(new THREE.Mesh(PLANE(), new THREE.MeshBasicMaterial({ map: canvasTex(1024, paint), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false, blending })));
      o.quaternion.copy(FACING); o.frustumCulled = false; o.visible = false; o.renderOrder = 20 + i; fixed.add(o); return o;
    });
    const motes = puffs(60, puffMat('#9fe8ff', 0.8, true)); group.add(motes);
    const seeds = Array.from({ length: 60 }, () => [3 + r() * 5.5, r(), 10 + r() * 20, r() * TAU]);
    anim.push((t) => { seeds.forEach(([x, k, z, p], i) => setPuff(motes, i, x + Math.sin(t * 0.5 + p) * 0.3, 6.1 + ((k + t * 0.05) % 1) * 2.6, z, 0.06 + 0.07 * (0.5 + 0.5 * Math.sin(t * 2 + p)))); motes.instanceMatrix.needsUpdate = true; });

    // ───── 4 大地の裂け目。下で赤い溶岩が脈打つ
    const lavaMap = canvasTex(256, (g, s) => {
      const q = rng(13), seeds = Array.from({ length: 26 }, () => [q() * s, q() * s, q()]), img = g.createImageData(s, s);
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const wx = x + Math.sin(y / s * TAU * 3) * 5, wy = y + Math.sin(x / s * TAU * 4) * 5;
        let a = 1e9, b = 1e9, id = 0;
        for (const [px, py, tone] of seeds) { let dx = Math.abs(wx - px) % s, dy = Math.abs(wy - py) % s; dx = Math.min(dx, s - dx); dy = Math.min(dy, s - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = tone; } else if (d < b) b = d; }
        const hot = Math.max(0, 1 - (b - a) / 13), core = hot * hot * hot, o = (y * s + x) * 4;
        img.data[o] = 34 + id * 26 + 221 * Math.min(1, hot * 1.3); img.data[o + 1] = 14 + id * 8 + 40 * hot + 170 * core; img.data[o + 2] = 14 + 60 * core; img.data[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    lavaMap.repeat.set(1.2, 3.2);
    const lava = fx(new THREE.Mesh(new THREE.PlaneGeometry(8, 22), new THREE.MeshBasicMaterial({ map: lavaMap, color: new THREE.Color(1.5, 1.3, 1.2) })));
    lava.rotation.x = -Math.PI / 2; lava.position.set(-6.5, 1.2, 10); group.add(lava);
    anim.push((t) => { lavaMap.offset.y = t * 0.025; });
    const cliffs = [];
    for (let i = 0; i < 34; i++) {
      const z = -0.6 + i * 0.5, gate = z > 8.4 && z < 15.6;
      for (const [x, s] of [[-2.8, 1], [-10.2, -1]]) {
        const top = gate ? 3.4 + r() * 1.2 : 5 + r() * 0.7 + Math.sin(i * 0.8) * 0.25;
        if (!(s < 0 && z > 15.6)) { crag(cliffs, x + s * r() * 0.3, z, top, -3, 0.6, r, '#43343e', '#4a3c44', 5); boulder(cliffs, r, x + s * r() * 0.3, top, z, 0.3 + r() * 0.22, i % 3 ? '#66783a' : '#8a9a4a'); }
        if (!gate) crag(cliffs, x + s * 0.55, z + 0.25, top - 0.5 - r(), -3, 0.45, r, '#3a2428', '#5c4a3a');
        crag(cliffs, x - s * 0.5, z + 0.2, 1.6 + r() * 1.1, -3, 0.38, r, '#8a2c12', '#2a1412', 5);
      }
    }
    const riftRock = addSolid(cliffs);
    const embers = puffs(70, puffMat('#ff8a30', 0.95, true)); group.add(embers);
    this.rift = [lava, riftRock, embers];
    const es = Array.from({ length: 70 }, () => [-9.6 + r() * 6.2, r(), 1 + r() * 18, r() * TAU]);
    anim.push((t) => { es.forEach(([x, k, z, p], i) => { const q = (k + t * 0.13) % 1; setPuff(embers, i, x + Math.sin(t + p) * 0.3, 1.4 + q * 7, z, 0.16 * (1 - q)); }); embers.instanceMatrix.needsUpdate = true; });

    // ───── 5 湯気の野
    const field = [];
    for (let i = 0; i < 60; i++) {
      const x = -11 - r() * 15, z = r() < 0.5 ? 7.6 - r() * 1.6 : 15.6 + r() * 1.8;
      if (x > -24.6 && x < -9.6 && z > 7.8 && z < 15.4) continue;
      crag(field, x, z, 4.6 + r() * 1.2, -3, 0.45 + r() * 0.35, r, ['#7a4a3a', '#8a6a48', '#6a5a5a'][i % 3], ['#e0b85a', '#c87848', '#e8dcc8', '#8a9a60'][i % 4]);
    }
    addSolid(field);
    const vents = [[-12, 8.2], [-16, 15.8], [-22, 15], [-24.8, 7.5], [-19, 7.2], [-10.8, 16], [-25.5, 2]];
    const steam = puffs(vents.length * 14, puffMat('#f2e6f0', 0.24)); group.add(steam);
    anim.push((t) => { vents.forEach(([x, z], j) => { for (let i = 0; i < 14; i++) { const k = (t * 0.17 + i / 14 + j * 0.31) % 1; setPuff(steam, j * 14 + i, x - k * 1.2 + Math.sin(i + t) * 0.2, 5.7 + k * 3.6, z - k * 0.4, Math.sin(Math.PI * k) * 1.5 + 0.15); } }); steam.instanceMatrix.needsUpdate = true; });
    // 地面で焼くパン。ふたが跳ねて、黒いパンが顔を出す
    const bx = -13.2, bz = 8.35;
    addSolid([at(new THREE.TorusGeometry(0.42, 0.1, 6, 20), '#6a5a50', [bx, 6.02, bz], [Math.PI / 2, 0, 0])]);
    const loaf = solid([at(pole(0.34, 0.36, 0.34, 14), '#5a2e1c', [0, 0, 0]), at(ball(0.34, 14, 8), '#3e1c12', [0, 0.17, 0], null, [1, 0.45, 1]), at(block(0.4, 0.03, 0.05), '#c8905a', [0, 0.33, 0])]), lid = solid([at(pole(0.46, 0.46, 0.09, 18), '#8a8c98', [0, 0, 0]), at(ball(0.09, 8, 6), '#c89a4a', [0, 0.09, 0])]);
    group.add(loaf, lid); let baked = -1;
    anim.push((t, w) => { if (w.t < 0.3) baked = -1; if (baked < 0 && near(w.ball, bx, 12, 4.5) && w.ball.y > 5) { baked = w.t; w.emit('tick', 1); } const a = baked < 0 ? 0 : w.t - baked, up = ease(0, 0.5, a); loaf.position.set(bx, 5.75 + up * 0.55, bz); lid.position.set(bx - up * 0.55, 6.08 + Math.sin(Math.min(1, a) * Math.PI) * 1.3 + up * 0.05, bz); lid.rotation.z = up * 0.9; });

    // ───── 6 間欠泉。ふくらむ → 青いドーム → 破裂
    const rim = [];
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; boulder(rim, r, GY.x + Math.cos(a) * 2.15, GY.h - 0.04, GY.z + Math.sin(a) * 2.15, 0.16 + r() * 0.08, i % 3 ? '#f2e2d0' : '#e0a070'); }
    addSolid(rim);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.95, 48), new THREE.MeshStandardMaterial({ color: '#1f9ac0', roughness: 0.05, emissive: lin('#12789a'), emissiveIntensity: 0.9 }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(GY.x, GY.h + 0.012, GY.z); pool.receiveShadow = true; group.add(pool); anim.push((t, w) => { pool.visible = !(w.ball.y > 14); });
    const rings = [0, 1, 2].map(() => { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 5, 48), new THREE.MeshBasicMaterial({ color: '#dffcff', transparent: true, depthWrite: false }))); o.rotation.x = Math.PI / 2; o.position.set(GY.x, GY.h + 0.04, GY.z); group.add(o); return o; });
    const domeMat = new THREE.MeshPhysicalMaterial({ color: '#35c8ff', roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.72, emissive: lin('#1494e0'), emissiveIntensity: 0.9, depthWrite: false });
    const dome = fx(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2), domeMat)); dome.position.set(GY.x, GY.h, GY.z); group.add(dome);
    const gleam = fx(new THREE.Mesh(PLANE(), puffMat('#ffffff', 0.85, true))); gleam.quaternion.copy(FACING); group.add(gleam);
    const jetMap = canvasTex(256, (g, n) => { const q = rng(6); g.fillStyle = '#163848'; g.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(220,250,255,${0.2 + q() * 0.6})`; g.lineWidth = 1 + q() * 5; const x = q() * n, y = q() * n, l = 20 + q() * 70; for (const o of [-n, 0]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x, y + l + o); g.stroke(); } } });
    jetMap.repeat.set(3, 1.5);
    const jetMat = new THREE.MeshBasicMaterial({ map: jetMap, color: '#c8f4ff', transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending });
    const jet = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.75, 1, 40, 14, true), jetMat)); jet.frustumCulled = false; group.add(jet);
    const core = fx(new THREE.Mesh(jet.geometry, new THREE.MeshBasicMaterial({ color: '#f2fdff', transparent: true, opacity: 0.55, depthWrite: false }))); core.frustumCulled = false; group.add(core);
    const NS = 420, spray = puffs(NS, puffMat('#e8fbff', 0.6)); group.add(spray);
    const falls = Array.from({ length: 170 }, () => [r() * TAU, r(), r()]), streaks = puffs(170, puffMat('#dff6ff', 0.85)); group.add(streaks);
    const mist = puffs(46, puffMat('#ffffff', 0.55)), splash = puffs(90, puffMat('#ffffff', 0.9)); group.add(mist, splash);
    const crown = puffs(16, puffMat('#f4fdff', 0.5)); group.add(crown);
    const sp = Array.from({ length: NS }, () => [r(), r() * TAU, r(), r()]);
    let burstAt = -9;
    anim.push((t, w) => {
      const p = w.geyser?.p ?? t % GY.period, swell = ease(GY.swell, GY.dome, p), big = ease(GY.dome, GY.burst, p), up = p >= GY.burst;
      if (w.t < 0.3) burstAt = -9;
      if (up) burstAt = w.t - (p - GY.burst);
      const up16 = w.ball.y > 14 && !(w.geyser && w.geyser.fly >= 0), a = w.t - burstAt, live = !up16 && w.ball.y < 17 && a >= 0 && a < 2;
      // ふくらむ間は息をする
      const breathe = p > GY.swell && p < GY.dome ? Math.sin((p - GY.swell) * 11) * 0.12 : 0;
      const s = up ? 0 : 0.6 + swell * 0.95 + big * 0.55, h = up ? 0 : swell * 0.55 + big * 2.1 + breathe * swell;
      dome.visible = !up16 && h > 0.02; dome.scale.set(s, Math.max(0.01, h), s); domeMat.opacity = 0.62 + 0.25 * big;
      gleam.visible = dome.visible; gleam.position.set(GY.x - 0.3 * s, GY.h + h * 0.82, GY.z + 0.1); gleam.scale.setScalar(0.25 + h * 0.4);
      rings.forEach((o, i) => { o.visible = !up16; const k = (t * 0.6 + i / 3) % 1; o.scale.setScalar(0.4 + k * 1.5); o.material.opacity = (1 - k) * (0.35 + swell * 0.6); });
      const top = live ? 13 * ease(0, 0.3, a) * (1 - ease(0.8, 1.7, a)) : 0;
      jet.visible = top > 0.1; core.visible = jet.visible; core.position.copy(jet.position); core.scale.set(0.62, top * 1.04, 0.62); jetMap.offset.y = -t * 2.2; jet.position.set(GY.x, GY.h + top / 2, GY.z); jet.scale.set(1 + a * 0.25, top, 1 + a * 0.25);
      sp.forEach(([k, ang, q, v], i) => {
        if (!live) { setPuff(spray, i, GY.x, -20, GY.z, 0); return; }
        const tt = Math.max(0, a - k * 0.6), y = (9 + q * 11) * tt - 8 * tt * tt, R = 0.25 + tt * (0.4 + v * 2.4);
        setPuff(spray, i, GY.x + Math.cos(ang) * R, GY.h + Math.max(0, y), GY.z + Math.sin(ang) * R, y < 0 || tt === 0 ? 0 : (0.16 + v * 0.48) * (1 - a / 2));
      });
      for (let i = 0; i < 16; i++) { const g2 = i / 16 * TAU + t, R = 0.5 + (i % 4) * 0.55; setPuff(crown, i, GY.x + Math.cos(g2) * R, GY.h + top - (i % 4) * 0.55, GY.z + Math.sin(g2) * R, top > 0.5 ? 1.1 + (i % 4) * 0.25 : 0); }
      crown.instanceMatrix.needsUpdate = true; spray.instanceMatrix.needsUpdate = true;
      // 落ちる水の筋
      falls.forEach(([ang, k, v], i) => {
        const q = (a * 0.9 + k) % 1, R = 0.8 + v * 0.7 + q * (0.9 + v), y = top * (1.04 - q * q) + Math.sin(q * Math.PI) * 0.8, on = top > 1;
        O.position.set(GY.x + Math.cos(ang) * R, GY.h + y, GY.z + Math.sin(ang) * R); O.quaternion.copy(FACING); O.scale.set(on ? 0.11 + v * 0.1 : 0, on ? 0.35 + q * 1.5 : 0, 1); O.updateMatrix(); streaks.setMatrixAt(i, O.matrix);
      });
      streaks.instanceMatrix.needsUpdate = true;
      // 根元の白い湯気と、はね返るしぶき
      const foot = live ? ease(0, 0.2, a) * (1 - ease(1.35, 2, a)) : 0;
      for (let i = 0; i < 46; i++) { const g2 = i * 2.4, q = (a * 0.8 + i / 46) % 1, R = 1.1 + q * 1.9 + (i % 3) * 0.2; setPuff(mist, i, GY.x + Math.cos(g2) * R, GY.h + 0.25 + q * q * 1.3, GY.z + Math.sin(g2) * R, foot * (0.55 + q * 1.2) * (1 - q * 0.6)); }
      for (let i = 0; i < 90; i++) { const g2 = i * 2.4, q = (a * 2.2 + (i * 0.618) % 1) % 1, R = 1.2 + q * (0.8 + (i % 5) * 0.3); setPuff(splash, i, GY.x + Math.cos(g2) * R, GY.h + Math.sin(q * Math.PI) * (0.5 + (i % 7) * 0.2), GY.z + Math.sin(g2) * R, foot * (0.1 + (i % 4) * 0.035)); }
      mist.instanceMatrix.needsUpdate = true; splash.instanceMatrix.needsUpdate = true;
    });
    // 打ち上げの間、玉の後ろに水しぶきの尾を引く
    const tail = puffs(60, puffMat('#bff0ff', 0.3)); group.add(tail);
    const trace = Array.from({ length: 60 }, () => ({ x: 0, y: -30, z: 0, born: -9 })); let next = 0;
    anim.push((t, w) => {
      if (w.geyser && w.geyser.fly >= 0) { const q = trace[next++ % 60]; q.x = w.ball.x + (r() - 0.5) * 0.3; q.y = w.ball.y - 0.2; q.z = w.ball.z + (r() - 0.5) * 0.3; q.born = w.t; }
      trace.forEach((q, i) => { const a = w.t - q.born; setPuff(tail, i, q.x, q.y - a * a, q.z, a >= 0 && a < 0.7 ? 0.45 * (1 - a / 0.7) : 0); }); tail.instanceMatrix.needsUpdate = true;
    });

    // ───── 7 雪の台地。芝屋根の家、眠る馬、湯につかる羊
    cliffsAndDrifts(r, addSolid);
    const hut = [], hx = -30, hz = -16.2;
    hut.push(at(block(2.6, 1.0, 1.6), '#3e3440', [hx, 16.4, hz]));
    for (const s of [-1, 1]) hut.push(at(block(2.9, 0.16, 1.3), '#4c6a40', [hx, 17.25, hz + s * 0.45], [s * 0.68, 0, 0]), at(block(2.95, 0.1, 0.5), '#eef4ff', [hx, 17.55, hz + s * 0.17], [s * 0.68, 0, 0]));
    hut.push(at(block(0.5, 0.75, 0.05), '#c8403a', [hx - 0.5, 16.38, hz + 0.82]), at(pole(0.13, 0.13, 0.6, 6), '#6a6070', [hx + 0.9, 17.7, hz]));
    for (let i = 0; i < 9; i++) boulder(hut, r, hx - 1.4 + i * 0.35, 16.05, hz + 0.9, 0.16, '#6a6478');
    addSolid(hut);
    const lit = [];
    for (const x of [0.25, 0.8]) lit.push(at(block(0.34, 0.3, 0.05), '#ffd070', [hx + x, 16.55, hz + 0.82]));
    group.add(fx(new THREE.Mesh(mergeGeometries(lit), shine())));
    const smoke = puffs(12, puffMat('#c8d0f0', 0.4)); group.add(smoke);
    anim.push((t) => { for (let i = 0; i < 12; i++) { const k = (t * 0.12 + i / 12) % 1; setPuff(smoke, i, hx + 0.9 - k * 1.4, 18 + k * 2.2, hz - k * 0.4, 0.2 + k * 0.9 * (1 - k)); } smoke.instanceMatrix.needsUpdate = true; });
    for (const [x, z, a, body] of [[-24.5, -15.8, -0.6, '#e8dcc8'], [-18, -15.6, -2.2, '#7a5040'], [-33.5, -13.4, 0.5, '#c89060']]) { const h = horse(body, '#f4ead0'); h.position.set(x, 16, z); h.rotation.y = a; group.add(h); }
    const sw = sheep(true); sw.position.set(-26.2, 16, -7.2); sw.rotation.y = 0.5; sw.scale.setScalar(1.15); group.add(sw);
    anim.push((t, w) => { sw.position.y = 16 + (near(w.ball, -26.2, -9, 3.5) ? Math.abs(Math.sin(t * 6)) * 0.25 : 0); });
    // 先客の羊。玉が来ると端へ寄って場所を空ける
    const bather = new THREE.Group(), bs = sheep(false); bs.position.y = -0.15; bather.add(bs, solid([at(block(0.3, 0.07, 0.26), '#e8586a', [0.3, 0.6, 0]), at(block(0.31, 0.02, 0.27), '#fff', [0.3, 0.64, 0])])); bather.position.set(-40.5, 16, -11.4); bather.scale.setScalar(1.6); group.add(bather);
    anim.push((t, w) => { const move = near(w.ball, -40.5, -11.5, 5) ? 1 : 0; bather.position.z += ((move ? -14.3 : -11.4) - bather.position.z) * 0.03; bather.position.y = 16 + Math.sin(t * 2) * 0.03; bather.rotation.y = move ? 0.9 : 0; });

    // 雪に映るオーロラの色。床にそって流れる帯
    const glowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 } },
      vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float t,k;varying vec3 p;void main(){float u=p.x*.33+p.z*.21+sin(p.z*.5+t*.6)*1.2+t*.35;float a=pow(.5+.5*sin(u),3.);float b=pow(.5+.5*sin(u*.63+2.+p.x*.17-t*.5),4.);vec3 c=(vec3(.02,.85,.42)*a+vec3(.5,.12,.85)*b)/max(a+b,.001);gl_FragColor=vec4(c,clamp(a*.8+b*.6,0.,1.)*k*.5);}' });
    const sheets = [];
    for (const [x, z, w2, d] of [[-27, -17, 14, 11], [-35, -14, 8, 5], [-43, -16, 8, 9]]) { const q = new THREE.PlaneGeometry(w2, d); q.rotateX(-Math.PI / 2); q.translate(x + w2 / 2, 16.03, z + d / 2); sheets.push(q); }
    const glowF = fx(new THREE.Mesh(mergeGeometries(sheets), glowMat)); group.add(glowF);

    // ───── 空のオーロラ。画面の奥に 3 枚の幕を垂らす
    const curtain = (seed, hue) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, seed: { value: seed }, top: { value: new THREE.Color(hue) } },
      vertexShader: 'uniform float t,seed;varying vec2 v;void main(){v=uv;vec3 p=position;float w=sin(uv.x*11.+t*.5+seed)*.9+sin(uv.x*23.-t*.8+seed*2.)*.35;p.y+=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float t,k,seed;uniform vec3 top;varying vec2 v;void main(){float x=v.x*38.+sin(v.x*9.+t*.4+seed)*3.;float ray=.55+.45*sin(x*1.7+t*1.3)*sin(x*.73-t*.9+seed);ray*=ray;float low=smoothstep(.04,.14,v.y)*exp(-max(v.y-.14,0.)*3.4);float edge=smoothstep(0.,.14,v.x)*smoothstep(1.,.86,v.x);float wave=.65+.35*sin(v.x*7.-t*.6+seed*3.);vec3 c=mix(vec3(.1,1.,.5),top,smoothstep(.22,.7,v.y));gl_FragColor=vec4(c*low*(.35+ray)*edge*wave*k*1.5,1.);}' });
    const veils = [[0, '#a040ff', -4, 2.4, 12, 32, 10], [2.4, '#e040a0', 7, 4.4, 14, 30, 10], [4.1, '#4060ff', -9, 5.6, 16, 30, 9]].map(([seed, hue, a, b, d, wd, ht]) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(wd, ht, 90, 1), curtain(seed, hue))); o.quaternion.copy(FACING); o.frustumCulled = false; o.userData.at = [a, b, d]; fixed.add(o); return o; });
    this.aurora = { veils, glowMat, glowF };
    anim.push((t) => { for (const o of veils) o.material.uniforms.t.value = t; glowMat.uniforms.t.value = t; });
  },

  mood(t, w, { sun, fill, haze, bloom, scene, ball: me, camera, dt }) {
    const g = w.geyser, fly = g && g.fly >= 0 ? g.fly / 3.8 : -1;
    const want = w.ball.y > 14 ? 1 : fly >= 0 ? mix(0.6, 0.95, fly) : [0, 0.04, 0.14, 0.34, 0.52, 0.62, 1][w.checkIndex + 1] ?? 0;
    this.night = w.t < 0.3 ? want : (this.night ?? 0) + (want - (this.night ?? 0)) * (1 - Math.exp(-1.2 * dt));
    const n = this.night, open = ease(0.72, 0.98, n);
    const sky = scene.background;
    if (sky?.image?.getContext && Math.abs((sky.userData.n ?? 0) - n) > 0.04) { sky.userData.n = n; paintSky(sky.image.getContext('2d'), sky.image.width, sky.image.height, n); sky.needsUpdate = true; }
    sun.color.set('#ffc39a').lerp(C.set('#9fc4ff'), ease(0.1, 0.8, n)); sun.intensity = mix(2.7, 1.5, ease(0.2, 0.9, n));
    fill.color.set('#6a70c0').lerp(C.set('#30ffa0'), open); fill.groundColor.set('#503040'); fill.intensity = 0.35 + 0.55 * open;
    haze.color.set('#b87a90').lerp(C.set('#0c2440'), ease(0.1, 0.85, n));
    bloom.strength = mix(0.42, 0.6, n);
    // 浜は低い光を足して明るくする
    const dawn = ease(24, 31, w.ball.x) * (w.ball.y < 4 ? 1 : 0);
    sun.intensity += dawn * 0.7; fill.intensity += dawn * 0.75; fill.color.lerp(C.set('#c890c0'), dawn); fill.groundColor.lerp(C.set('#c07860'), dawn);
    if (this.shore) this.shore.n.value = n;
    if (this.cave) {
      const b = w.ball, want3 = b.x > 2.5 && b.x < 10 && b.z > 8.5 && b.z < 29 && b.y > 4.5 && b.y < 9 ? 1 : 0;
      this.deep = w.t < 0.3 ? want3 : (this.deep ?? 0) + (want3 - (this.deep ?? 0)) * (1 - Math.exp(-2.2 * dt));
      const c = this.cave, k = this.deep, L = camera.position.length(), H = 2 * (L + 48) * Math.tan((camera.fov * Math.PI) / 360) * 1.25;
      const near = L * 0.45, h2 = 2 * (L - near) * Math.tan((camera.fov * Math.PI) / 360) * 1.04;
      this.mouth.forEach((m, i) => { m.visible = k > 0.01; m.material.opacity = k * (i ? 0.7 + 0.2 * Math.sin(w.t * 1.1) : 1); m.position.set(b.x, b.y, b.z).addScaledVector(DEEP, -near); m.scale.set(h2 * camera.aspect * 1.12, h2 * 1.14, 1); });
      // 洞の中では、外の裂け目を見せない
      for (const o of this.rift) o.visible = k < 0.5;
      c.visible = k > 0.01; c.material.opacity = k * 0.97; c.position.set(b.x, b.y, b.z).addScaledVector(DEEP, 48); c.scale.set(H * Math.max(1.4, camera.aspect), H, 1);
      sun.color.lerp(C.set('#9fdcff'), k * 0.7); fill.color.lerp(C.set('#60c8ff'), k); fill.intensity += k * 0.4; haze.color.lerp(C.set('#0e4a90'), k);
    }
    if (this.aurora) { const { veils, glowMat, glowF } = this.aurora; for (const o of veils) { o.visible = open > 0.01; o.material.uniforms.k.value = open; const [a, b, d] = o.userData.at, L = camera.position.length(), k = (L + d + 36) / (L + d); o.scale.setScalar(k); o.position.set(w.ball.x, w.ball.y, w.ball.z).addScaledVector(RIGHT, a * k).addScaledVector(UPV, b * k).addScaledVector(DEEP, d + 36); } glowF.visible = open > 0.01; glowMat.uniforms.k.value = open; }
    // 間欠泉では寄り、打ち上げでは引く
    const nearG = fly < 0 && w.ball.y < 10 && Math.hypot(w.ball.x + 20, w.ball.z - 5) < 6 ? 1 : 0, want2 = fly >= 0 ? (fly < 0.25 ? -4 : Math.sin(Math.PI * fly) * 5) : -5 * nearG;
    this.zoom = w.t < 0.3 ? 0 : (this.zoom ?? 0) + (want2 - (this.zoom ?? 0)) * (1 - Math.exp(-2.5 * dt));
    camera.fov = 30 + this.zoom; camera.updateProjectionMatrix();
    const m = me.material;
    if (m.emissive) { m.emissive.set('#20ff90'); m.emissiveIntensity = open * (0.16 + 0.06 * Math.sin(t * 1.4)); }
  },
};
