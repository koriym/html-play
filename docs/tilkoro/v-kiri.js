// 「霧の海の上で」の見た目。C.D.フリードリヒの画面の作りに寄せる。
// 空は画面に貼った絵。海・雪・霧は玉より奥でほどけて、その空につながる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const GROUND = -16, W = 1536, H = 1024, HOR = 420;
const clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const once = (make) => { let v; return () => (v ||= make()); };
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.95, metalness: 0 }, o));
const fx = (o) => { o.userData.fx = true; return o; };
const at = (g, x, y, z) => g.translate(x, y, z);

// 玉の位置と、奥が溶け込む色。海・霧・岩の材質が共有する
const RIDE = { value: new THREE.Vector3() }, BALL = { value: new THREE.Vector3() }, MIST = { value: new THREE.Color('#8b86a8') };

// near〜far: 玉より画面の奥（-x,-z）へ離れるほど透ける距離。deep: 玉より下へ離れるほど霧の色になる距離
function veil(m, { near = 0, far = 0, deep = 0, sink = 0.6, pale = 0.8, box = null, key }) {
  m.transparent = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uBall = BALL; s.uniforms.uMist = MIST;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vW = (modelMatrix * wp).xyz;`);
    let f = '';
    if (box) f += `{ float e = min(min(vW.x - (${box[0].toFixed(1)}), ${box[1].toFixed(1)} - vW.x), min(vW.z - (${box[2].toFixed(1)}), ${box[3].toFixed(1)} - vW.z)); gl_FragColor.a *= smoothstep(0.0, 7.0, e); }\n`;
    if (deep) f += `{ float k = smoothstep(2.0, ${deep.toFixed(1)}, uBall.y - vW.y); gl_FragColor.rgb = mix(gl_FragColor.rgb, uMist, k * ${sink.toFixed(2)}); gl_FragColor.a *= 1.0 - smoothstep(${(deep * 0.75).toFixed(1)}, ${(deep * 1.3).toFixed(1)}, uBall.y - vW.y); }\n`;
    if (far) f += `{ float d = ((uBall.x - vW.x) + (uBall.z - vW.z)) * 0.7071; gl_FragColor.rgb = mix(gl_FragColor.rgb, uMist, smoothstep(${(near - 3).toFixed(1)}, ${far.toFixed(1)}, d) * ${pale.toFixed(2)}); gl_FragColor.a *= 1.0 - smoothstep(${near.toFixed(1)}, ${far.toFixed(1)}, d); }\n`;
    s.fragmentShader = 'uniform vec3 uBall, uMist;\nvarying vec3 vW;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + f);
  };
  m.customProgramCacheKey = () => 'kiri-' + key;
  return m;
}

// ---- 絵の具の下地 ----
const patches = (g, s, r, n, cols, a) => {
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, w = 16 + r() * 60, c = cols[i % cols.length];
    for (const [dx, dy] of [[0, 0], [-s, 0], [s, 0], [0, -s], [0, s]]) { const k = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, w); k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x + dx - w, y + dy - w, w * 2, w * 2); }
  }
};
const speck = (g, s, r, n, a, rx, ry) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(30,24,40,${a * r()})` : `rgba(255,248,232,${a * r()})`;
    g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * rx, 1 + r() * ry, r() * 0.4 - 0.2, 0, TAU); g.fill();
  }
};
const TEX = {
  bed: once(() => canvasTex(512, (g, s) => { const r = rng(3); g.fillStyle = '#e8e0d4'; g.fillRect(0, 0, s, s); patches(g, s, r, 40, ['110,80,90', '255,230,200'], 0.3); speck(g, s, r, 2600, 0.22, 5, 2); })),
  parlor: once(() => canvasTex(512, (g, s) => { const r = rng(5); g.fillStyle = '#f2eee6'; g.fillRect(0, 0, s, s); speck(g, s, r, 900, 0.16, 14, 4); g.strokeStyle = 'rgba(90,80,100,.25)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo((x += r() * 26 - 6), (y += r() * 16 - 4)); g.stroke(); } })),
  lawn: once(() => canvasTex(512, (g, s) => { const r = rng(7); g.fillStyle = '#d8d8c0'; g.fillRect(0, 0, s, s); patches(g, s, r, 40, ['60,70,50', '240,220,130', '140,110,80'], 0.4); for (let i = 0; i < 2400; i++) { const x = r() * s, y = r() * s; g.strokeStyle = ['#8a8a58', '#f0e8b0', '#b0a870', '#6a7048'][i % 4]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - 4 - r() * 12); g.stroke(); } })),
  station: once(() => canvasTex(512, (g, s) => { const r = rng(9); g.fillStyle = '#eef0f8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(120,130,190,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * s, r() * s, 14 + r() * 60, 5 + r() * 16, -0.3, 0, TAU); g.fill(); } speck(g, s, r, 700, 0.12, 2, 2); })),
  tower: once(() => canvasTex(512, (g, s) => { const r = rng(11); g.fillStyle = '#ddd2c6'; g.fillRect(0, 0, s, s); patches(g, s, r, 46, ['70,56,84', '255,224,200', '96,104,64'], 0.45); speck(g, s, r, 1800, 0.25, 12, 4); g.strokeStyle = 'rgba(40,28,36,.4)'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo((x += 14 + r() * 26), (y += r() * 24 - 12)); g.stroke(); } for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,130,60,${0.25 * r()})`; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 20, 4 + r() * 12, r(), 0, TAU); g.fill(); } })),
  main: once(() => canvasTex(512, (g, s) => { const r = rng(13); g.fillStyle = '#eaf6f6'; g.fillRect(0, 0, s, s); patches(g, s, r, 36, ['60,140,170', '255,255,255', '150,140,190'], 0.4); speck(g, s, r, 500, 0.14, 30, 5); g.strokeStyle = 'rgba(40,110,130,.4)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo((x += r() * 60 - 20), (y += r() * 60 - 30)); g.stroke(); } })),
  strata: once(() => canvasTex(512, (g, s) => { const r = rng(17); g.fillStyle = '#e0d8d0'; g.fillRect(0, 0, s, s); for (let i = 0; i < 520; i++) { const x = r() * s, y = r() * s, w = 2 + r() * r() * 16, h = 20 + r() * 130; g.fillStyle = r() < 0.55 ? `rgba(48,36,60,${0.22 * r()})` : `rgba(255,248,230,${0.34 * r()})`; for (const d of [0, -s, s]) { g.beginPath(); g.ellipse(x, y + d, w / 2, h / 2, (r() - 0.5) * 0.12, 0, TAU); g.fill(); } } speck(g, s, r, 700, 0.18, 4, 2); })),
  water: once(() => canvasTex(512, (g, s) => { const r = rng(19); g.fillStyle = '#b8c0c8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.6 ? `rgba(20,30,60,${0.35 * r()})` : `rgba(255,250,235,${0.6 * r()})`; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 34, 1 + r() * 2.5, 0, 0, TAU); g.fill(); } })),
  cloud: once(() => canvasTex(512, (g, s) => {
    const r = rng(23);
    for (let i = 0; i < 260; i++) {
      const x = r() * s, y = r() * s, w = 22 + r() * 66, h = 14 + r() * 34, a = 0.1 + r() * 0.24;
      for (const [dx, dy] of [[0, 0], [-s, 0], [s, 0], [0, -s], [0, s]]) {
        g.save(); g.translate(x + dx, y + dy); g.scale(1, h / w);
        const k = g.createRadialGradient(0, 0, 0, 0, 0, w); k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(-w, -w, w * 2, w * 2); g.restore();
      }
    }
  })),
  glow: once(() => canvasTex(128, (g, s) => { const k = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.4, 'rgba(255,255,255,.35)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); })),
  ray: once(() => canvasTex(256, (g, s) => { const k = g.createLinearGradient(0, 0, s, 0); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(0.5, 'rgba(255,255,255,1)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, s, s); })),
};

// ---- 空の絵。月の出・夜・雪の夜明け前・朝日の 4 枚 ----
function paint(g, p) {
  const r = rng(31 + p.seed);
  const q = g.createLinearGradient(0, 0, 0, H); p.stops.forEach(([y, c]) => q.addColorStop(y, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const soft = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const k = g.createRadialGradient(0, 0, 0, 0, 0, rx); k.addColorStop(0, `rgba(${col},${a})`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  for (let i = 0; i < p.stars; i++) { g.fillStyle = `rgba(255,246,220,${0.25 + r() * 0.6})`; const s = r() < 0.05 ? 3 : 1.6; g.fillRect(r() * W, r() * HOR * 0.7, s, s); }
  if (p.disc) { const [x, y, rad, col, halo] = p.disc; soft(x, y, rad * 9, rad * 6, halo, 0.55); soft(x, y, rad * 3, rad * 3, halo, 0.6); g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }
  // 横に伸びる薄い雲を重ねる
  for (let i = 0; i < 90; i++) { const y = 30 + r() * (HOR - 40); soft(r() * W, y, 70 + r() * 260, 4 + r() * 14, p.cloud[i % p.cloud.length], 0.1 + r() * 0.22); }
  // 水平線の上の山と、霧に浮かぶ峰。遠いほど淡い
  for (const [y, amp, col, fog, peak] of p.ridges) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    let h = y;
    for (let x = 0; x <= W + 24; x += 12) {
      h += (r() - 0.5) * amp * 0.28 + (y - h) * 0.08;
      const bump = peak ? Math.max(0, 1 - Math.abs(x - peak[0]) / peak[1]) * peak[2] : 0;
      g.lineTo(x, h - bump - Math.sin(x * 0.006 + y) * amp * 0.3);
    }
    g.lineTo(W, H); g.fill();
    for (let i = 0; i < 26; i++) soft(r() * W, y + 10 + r() * 45, 90 + r() * 240, 10 + r() * 22, fog, 0.3 + r() * 0.35);
  }
  if (p.glitter) for (let i = 0; i < 260; i++) { const t = r(), y = HOR + 6 + t * t * 420, w = 4 + r() * (20 + t * 60); g.fillStyle = `rgba(${p.glitter[1]},${(0.55 - t * 0.4) * r() + 0.1})`; g.fillRect(p.glitter[0] - w / 2 + (r() - 0.5) * (40 + t * 260), y, w, 2 + r() * 2); }
  // 画面の下は暗く締める
  const v = g.createLinearGradient(0, H * 0.62, 0, H); v.addColorStop(0, 'rgba(10,10,24,0)'); v.addColorStop(1, `rgba(10,10,24,${p.floor})`); g.fillStyle = v; g.fillRect(0, H * 0.62, W, H * 0.38);
  // 筆のむら
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,240,230,${r() * 0.03})` : `rgba(20,16,50,${r() * 0.035})`; g.beginPath(); g.ellipse(r() * W, r() * H, 8 + r() * 30, 1.5 + r() * 4, 0, 0, TAU); g.fill(); }
}
const SKIES = [
  // 月の出: すみれ色の空と、水平線の大きな月
  { seed: 0, stops: [[0, '#2f3560'], [0.2, '#56528a'], [0.34, '#a57f9c'], [0.41, '#e8bc98'], [0.44, '#5a567e'], [1, '#1c2140']], stars: 90, disc: [250, 248, 62, '#fff3d8', '255,214,170'], cloud: ['70,56,100', '214,150,150', '56,54,96'], ridges: [[HOR, 10, 'rgba(70,66,108,.9)', '190,150,170']], glitter: [250, '255,226,180'], floor: 0.4 },
  // 夜: 深い青。月が高い
  { seed: 1, stops: [[0, '#101a3c'], [0.22, '#253a6c'], [0.38, '#56769c'], [0.42, '#92abb8'], [0.45, '#2c4672'], [1, '#0e1a38']], stars: 320, disc: [1000, 150, 30, '#f4f6ff', '170,200,255'], cloud: ['40,60,110', '130,156,190', '24,34,74'], ridges: [[HOR, 8, 'rgba(40,62,100,.85)', '140,170,200']], glitter: [1000, '206,226,255'], floor: 0.35 },
  // 雪の夜明け前: 灰緑の空に、淡い黄の帯
  { seed: 2, stops: [[0, '#3f4a68'], [0.18, '#6f7890'], [0.32, '#b2ac9c'], [0.39, '#e4d6a4'], [0.46, '#a9a9bc'], [1, '#444a68']], stars: 40, disc: [860, 120, 18, '#eef0e8', '210,214,220'], cloud: ['108,104,128', '226,206,160', '86,92,122'], ridges: [[HOR - 6, 34, 'rgba(120,124,150,.6)', '206,204,210'], [HOR + 46, 46, 'rgba(92,96,126,.55)', '190,192,208']], floor: 0.3 },
  // 朝日: ばら色と淡い黄。霧の海に青い峰が重なる
  { seed: 3, stops: [[0, '#6f82ae'], [0.16, '#a9a8c4'], [0.29, '#e9bcae'], [0.37, '#ffe2ad'], [0.45, '#e6c6c0'], [0.7, '#b2a6c0'], [1, '#6c6c96']], stars: 0, disc: [930, 372, 40, '#fffbe6', '255,214,150'], cloud: ['255,196,180', '255,232,190', '150,142,180'], ridges: [[HOR - 10, 36, 'rgba(146,146,186,.75)', '246,212,200', [360, 260, 90]], [HOR + 56, 52, 'rgba(112,116,160,.75)', '236,208,208', [1240, 300, 120]], [HOR + 150, 60, 'rgba(88,88,130,.6)', '232,214,218']], floor: 0.22 },
];
const skyCanvas = SKIES.map((p) => once(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), p); return c; }));

// ---- 時間。中間点が進むほど朝に向かう ----
const PHASE = [0, 0, 1, 2, 2, 2.35, 2.8, 3, 3];
const LIGHT = [
  { sun: '#ffd9bc', si: 1.9, sky: '#9a94c8', gnd: '#4a3c50', fi: 1.05, mist: '#8a7496', near: 24, far: 70, rim: '#b0a0e0' },
  { sun: '#cfe0ff', si: 2.1, sky: '#7c98cc', gnd: '#2c344c', fi: 1.15, mist: '#4a6490', near: 24, far: 68, rim: '#90b0ff' },
  { sun: '#f4ecd8', si: 1.7, sky: '#aab4d0', gnd: '#5c5868', fi: 1.15, mist: '#a9a9bc', near: 22, far: 62, rim: '#d0d8ff' },
  { sun: '#ffdcc0', si: 2.3, sky: '#c4bce0', gnd: '#6a5058', fi: 0.95, mist: '#d9bcc0', near: 24, far: 72, rim: '#ffc090' },
].map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v])));
const scenery = {}, home = new THREE.Vector3(), look = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3(), from = new THREE.Vector3();
let close = 0, homeNear = 1, phase = 0, painted = -1, paintedOn = null, last = 0, pull = 0, pulled = false;

function mood(t, w, env) {
  const dt = Math.min(0.1, env.dt || 0.016), target = PHASE[Math.max(0, w.checkIndex + 1)] ?? 3;
  // 面を始め直したときは、すぐにその時刻にする
  if (t < last) close = 0;
  if (t < last || Math.abs(target - phase) > 1.6) phase = target;
  last = t;
  phase += Math.sign(target - phase) * Math.min(Math.abs(target - phase), dt * 0.16);
  const i = Math.min(2, Math.floor(phase)), k = smooth(phase - i), a = LIGHT[i], b = LIGHT[i + 1];
  env.sun.color.copy(a.sun).lerp(b.sun, k); env.sun.intensity = a.si + (b.si - a.si) * k;
  env.fill.color.copy(a.sky).lerp(b.sky, k); env.fill.groundColor.copy(a.gnd).lerp(b.gnd, k); env.fill.intensity = a.fi + (b.fi - a.fi) * k;
  env.rim.color.copy(a.rim).lerp(b.rim, k);
  env.haze.color.copy(a.mist).lerp(b.mist, k); env.haze.near = a.near + (b.near - a.near) * k; env.haze.far = a.far + (b.far - a.far) * k;
  MIST.value.copy(env.haze.color);
  BALL.value.set(w.ball.x, w.ball.y, w.ball.z);
  env.dust.material.opacity = 0.35 + 0.55 * clamp(1 - Math.abs(phase - 2)) ; env.dust.material.size = 0.07 + 0.08 * clamp(1 - Math.abs(phase - 2));
  const bg = env.scene.background;
  if (bg?.isCanvasTexture && bg.image.width === W) {
    const q = Math.round(phase * 40) / 40;
    if (q !== painted || bg !== paintedOn) {
      painted = q; paintedOn = bg;
      const g = bg.image.getContext('2d'), j = Math.min(2, Math.floor(q));
      g.globalAlpha = 1; g.drawImage(skyCanvas[j](), 0, 0);
      g.globalAlpha = q - j; if (q > j) g.drawImage(skyCanvas[j + 1](), 0, 0); g.globalAlpha = 1;
      bg.needsUpdate = true;
    }
  }
  // 世界は玉に合わせて動くので、床の模様はそのずれを引いて読む
  if (scenery.world) scenery.world.getWorldPosition(RIDE.value);
  // 頂では少し引き、ゴールの前で人の背の高さまで下りる。向きは変えないので操作はそのまま
  const goal = w.checkIndex >= 7 ? smooth((-25 - w.ball.z) / 9) : 0;
  const near = w.done || (w.checkIndex >= 7 && w.ball.z < -33.2) ? 1 : 0;
  pull += (goal - pull) * Math.min(1, dt * 1.1);
  close += (near - close) * Math.min(1, dt * 1.6);
  if (pull < 0.001) pull = 0;
  if (close < 0.001) close = 0;
  const cam = env.camera;
  if (!pulled) home.copy(cam.position), homeNear = cam.near;
  if (pull || close || pulled) {
    const k = smooth(close), fov = 30 + pull * 22 * (1 - k) + 4 * k;
    cam.position.copy(home); aim.set(0, 4.5 * pull, -6 * pull);
    if (k && scenery.man) {
      scenery.man.getWorldPosition(from);
      // 人を中央より少し左に置き、右に朝日を入れる
      aim.lerp(look.copy(from).add(eye.set(0.9, 2.7, -0.9)), k);
      cam.position.lerp(eye.set(1, 0.2, 1).setLength(19).add(look), k);
    }
    cam.near = k ? 1 : homeNear; cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(aim);
  }
  pulled = pull > 0 || close > 0;
  if (scenery.feet) { scenery.feet.material.opacity = close * (0.75 + 0.15 * Math.sin(t * 2.4)); scenery.feet.quaternion.copy(cam.quaternion); }
}

// ---- 床と側面 ----
const FLOOR = { bed: ['#a2929e', '#9c8c9a'], parlor: ['#e6ded2', '#ded6cc'], lawn: ['#7c8a6a', '#768464'], station: ['#bcc0dc', '#b4b8d6'], tower: ['#a2928e', '#9a8a8a'], main: ['#86b4c4', '#7eaabc'], floe: ['#86b4c4', '#7eaabc'] };
const SIDE = { bed: '#645468', parlor: '#e8e2dc', lawn: '#ddd6d0', station: '#8c8490', tower: '#46323e', main: '#74a8b8', floe: '#74a8b8' };
// 一色に見えないよう、月の当たる所と青い影を床の上の位置で塗り分ける
function moonlit(m, ripple, key) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = 'varying vec3 vW;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float n = sin(vW.x * 0.72 + vW.z * 0.38 + sin(vW.z * 0.9) * 1.6) + 0.7 * sin(vW.x * 0.31 - vW.z * 0.93 + sin(vW.x * 1.3));
      n += ${ripple.toFixed(2)} * sin((vW.x + vW.z) * 8.0 + sin(vW.x * 2.3 - vW.z) * 2.0);
      gl_FragColor.rgb *= mix(vec3(0.5, 0.48, 0.78), vec3(1.28, 1.36, 1.46), smoothstep(-0.9, 1.1, n));`);
  };
  m.customProgramCacheKey = () => 'kiri-' + key;
  return m;
}
// 頂の床は高さで岩肌を替える。低い方は風の筋が走る灰色、ゴール側は苔に霜
function summitFloor(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.uniforms.uRide = RIDE;
    s.fragmentShader = 'varying vec3 vW;\nuniform vec3 uRide;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      vec3 p = vW - uRide;
      float l = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11));
      float a = sin(p.x * 0.8 - p.z * 0.5 + sin(p.z * 1.1) * 1.4) + 0.7 * sin(p.x * 0.37 + p.z * 1.2 + sin(p.x * 1.7));
      float wind = sin((p.x * 0.45 + p.z) * 6.5 + sin(p.x * 1.3 + p.z * 0.4) * 2.4);
      vec3 grey = l * vec3(0.95, 1.02, 1.2) * (0.92 + 0.3 * smoothstep(0.2, 0.9, wind) - 0.32 * smoothstep(0.55, 1.0, -wind));
      float grain = sin(p.x * 2.9 + sin(p.z * 2.3) * 2.0) * sin(p.z * 2.6 + sin(p.x * 1.9) * 2.0);
      vec3 moss = l * vec3(0.62, 0.86, 0.55);
      vec3 frost = vec3(0.42) + l * vec3(0.72, 0.8, 1.0);
      vec3 cold = mix(moss, frost, smoothstep(-0.25, 0.55, a + grain * 0.6));
      gl_FragColor.rgb = mix(grey, cold, smoothstep(11.0, 11.3, p.y));`);
  };
  m.customProgramCacheKey = () => 'kiri-summit';
  return m;
}
function mat(name) {
  const m = std({ vertexColors: true, map: (TEX[name] || TEX.main)(), roughness: name === 'main' || name === 'floe' ? 0.35 : 0.95 });
  return name === 'tower' ? summitFloor(m) : name === 'bed' ? moonlit(m, 0.35, 'bed') : name === 'lawn' ? moonlit(m, 0, 'lawn') : m;
}
function side(name) { return veil(std({ color: SIDE[name] || SIDE.tower, map: TEX.strata(), side: THREE.DoubleSide, flatShading: true }), { deep: name === 'floe' ? 0 : 9, sink: 0.9, key: 'side' }); }

// ---- 形の部品 ----
function rock(seed, detail = 1) {
  const r = rng(seed), g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, k = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
    if (!k.has(key)) k.set(key, 0.68 + r() * 0.55);
    const s = k.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
  }
  g.computeVertexNormals(); return g;
}
function many(geo, m, list, cast = true) {
  const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => {
    o.position.set(...q.p); o.rotation.set(...(q.e || [0, 0, 0])); if (Array.isArray(q.s)) o.scale.set(...q.s); else o.scale.setScalar(q.s ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    if (q.c) im.setColorAt(i, c.set(q.c));
  });
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; return im;
}
// 水面に寝かせた光の斑点を 1 回の描画にまとめる。list: [x, y, z, 長さ, 幅, 向き]
function flecks(color, opacity, additive, list) {
  const m = fx(new THREE.MeshBasicMaterial({ map: TEX.glow(), color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  return many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, list.map(([x, y, z, w, d, a = 0]) => ({ p: [x, y, z], s: [w, 1, d], e: [0, a, 0] })), false);
}
function joined(list, m, cast = true) {
  const g = mergeGeometries(list.map((q) => (q.index ? q.toNonIndexed() : q))), o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o;
}
function limb(a, b, r0, r1, n = 5) {
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), g = new THREE.CylinderGeometry(r1, r0, len, n, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return at(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
// 葉を落とした樫。太い幹が曲がりながら分かれる
function oak(list, seed, x, y, z, h) {
  const r = rng(seed), tips = [];
  const grow = (p, dir, len, rad, depth) => {
    const mid = p.clone().addScaledVector(dir, len * 0.5).add(V3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(len * 0.3));
    const end = mid.clone().addScaledVector(dir, len * 0.5).add(V3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(len * 0.35));
    list.push(limb(p.toArray(), mid.toArray(), rad, rad * 0.82, depth > 2 ? 7 : 4), limb(mid.toArray(), end.toArray(), rad * 0.82, rad * 0.62, depth > 2 ? 7 : 4));
    if (depth <= 0) { tips.push(end); return; }
    const n = depth > 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = V3(Math.cos(a) * (0.6 + r() * 0.7), r() * 0.9 - 0.1, Math.sin(a) * (0.6 + r() * 0.7)).add(dir.clone().multiplyScalar(0.55)).normalize();
      grow(i ? end : mid, d, len * (0.62 + r() * 0.2), rad * 0.52, depth - 1);
    }
  };
  grow(V3(x, y, z), V3(r() * 0.3 - 0.15, 1, r() * 0.3 - 0.15).normalize(), h * 0.42, h * 0.075, 4);
  return tips;
}
const glow = (color, size, opacity, additive = true) => {
  const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: TEX.glow(), color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })));
  m.rotation.set(-Math.atan2(0.98, Math.SQRT2), Math.PI / 4, 0, 'YXZ'); return m;
};

// ゴシックの廃墟の壁。尖った窓が 3 つ、上は崩れている
function pointed(path, x, y0, w, h) {
  const top = y0 + h, spring = top - w * 0.85;
  path.moveTo(x - w / 2, y0); path.lineTo(x + w / 2, y0); path.lineTo(x + w / 2, spring);
  path.quadraticCurveTo(x + w / 2, spring + w * 0.55, x, top); path.quadraticCurveTo(x - w / 2, spring + w * 0.55, x - w / 2, spring); path.lineTo(x - w / 2, y0);
}
function ruin() {
  const s = new THREE.Shape(); s.moveTo(-3.3, 0); s.lineTo(3.3, 0);
  for (const [x, y] of [[3.3, 2.8], [2.7, 3.1], [2.6, 4.2], [1.9, 4.4], [1.5, 5.6], [0.7, 6.3], [0, 7.3], [-0.5, 6.5], [-0.9, 6.6], [-1.6, 5.1], [-2.3, 5.3], [-2.6, 3.6], [-3.3, 3.3]]) s.lineTo(x, y);
  s.lineTo(-3.3, 0);
  for (const [x, y, w, h] of [[0, 1.0, 1.8, 4.7], [-2.2, 1.1, 0.9, 2.5], [2.2, 1.1, 0.9, 2.1]]) { const hole = new THREE.Path(); pointed(hole, x, y, w, h); s.holes.push(hole); }
  const wall = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 10 });
  wall.translate(0, 0, -0.28);
  const uv = wall.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.3);
  const parts = [wall];
  // 窓の中の細い石の組子
  // 二股の尖りアーチ。十字や輪の記号に見えないよう、曲線で組む
  parts.push(limb([0, 1.0, 0], [0, 3.5, 0], 0.08, 0.08));
  for (const d of [-1, 1]) {
    const arc = [[0, 3.5], [0.12 * d, 4.1], [0.45 * d, 4.55], [0.85 * d, 4.3], [0.9 * d, 3.7]];
    for (let i = 1; i < arc.length; i++) parts.push(limb([...arc[i - 1], 0], [...arc[i], 0], 0.06, 0.06));
    parts.push(limb([0.45 * d, 4.55, 0], [0.1 * d, 5.45, 0], 0.05, 0.05));
  }
  for (const x of [-3.2, -1.25, 1.25, 3.2]) parts.push(at(new THREE.BoxGeometry(0.34, 2.6, 0.9), x, 1.3, 0), at(new THREE.ConeGeometry(0.26, 0.7, 4), x, 2.95, 0));
  return joined(parts, std({ color: '#5c5460', map: TEX.tower() }));
}

// 後ろ姿の人。外套と杖。顔は作らない
function wanderer() {
  const g = new THREE.Group(), dark = std({ color: '#1d2620', roughness: 0.9 });
  const coat = new THREE.LatheGeometry([[0.02, 0.36], [0.27, 0.34], [0.22, 0.56], [0.14, 0.78], [0.18, 0.98], [0.19, 1.08], [0.07, 1.17], [0.02, 1.18]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  coat.scale(1, 1, 0.72);
  const parts = [coat, limb([-0.09, 0, 0], [-0.08, 0.45, 0], 0.055, 0.075), limb([0.11, 0, 0.02], [0.08, 0.45, 0], 0.055, 0.075)];
  for (const s of [-1, 1]) parts.push(limb([s * 0.17, 1.04, 0], [s * 0.27, 0.72, 0.02], 0.065, 0.05));
  parts.push(limb([0.28, 0.74, 0.02], [0.42, 0, 0.1], 0.016, 0.016, 4));
  g.add(joined(parts, dark));
  const hair = rock(5, 1); hair.scale(0.12, 0.14, 0.12); const head = new THREE.Mesh(at(hair, 0, 1.3, 0), std({ color: '#8a5a34' })); head.castShadow = true; g.add(head);
  return g;
}
// ball が進んだ中間点ごとに、次に立つ場所
const SPOTS = [[28.5, 0, 33.4], [19.2, 3.5, 23.5], [20.5, 3.5, 11], [9.8, 3.5, 11.4], [-7.2, 3.5, 7.5], [-7.6, 6, -13.6], [-24.5, 7.5, -14.5], [-36.4, 10.5, -15.2], [-29.5, 12.6, -37.3]];

function mover(m, kit) {
  const stone = (c) => std({ color: c, map: TEX.strata(), flatShading: true });
  if (m.type === 'tray') {
    const g = new THREE.Group(), chalk = m.skin === 'chalk';
    const top = new THREE.Mesh(new THREE.BoxGeometry(m.hw * 2, 0.16, m.hd * 2), std({ color: chalk ? '#f0eadf' : '#a4928c', map: (chalk ? TEX.parlor : TEX.tower)() })); top.position.y = -0.08; top.receiveShadow = true; g.add(top);
    const under = rock(chalk ? 41 : 43, 2); under.scale(m.hw * 1.1, chalk ? 1.9 : 1.15, m.hd * 1.1);
    const u = new THREE.Mesh(under, stone(chalk ? '#e4ded8' : '#5c4a5a')); u.position.y = chalk ? -1.95 : -1.2; u.castShadow = true; g.add(u);
    if (chalk) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 6, 7), stone('#d8d2ce')); col.position.y = -5; g.add(col); }
    else {
      const puffs = []; const r = rng(47);
      for (let i = 0; i < 7; i++) { const p = glow('#fff2ee', 2 + r() * 1.6, 0.5, false); p.position.set((r() - 0.5) * 2.6, -0.9 - r() * 0.7, (r() - 0.5) * 2.6); g.add(p); puffs.push(p); }
      kit.anim.push((t) => puffs.forEach((p, i) => { p.scale.setScalar(1 + Math.sin(t * 0.8 + i * 1.7) * 0.12); }));
    }
    const SIDES = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
    for (const k in SIDES) {
      const [x, z] = SIDES[k], list = [];
      for (let i = 0; i < 6; i++) { const o = (i - 2.5) * 0.31, v = (i * 37 % 11) / 11; list.push({ p: [x * (m.hw - 0.06) + (z ? o : 0), 0.06 + v * 0.06, z * (m.hd - 0.06) + (x ? o : 0)], s: chalk ? [z ? 0.22 : 0.11, 0.08 + v * 0.16, x ? 0.22 : 0.11] : [0.12, 0.14 + v * 0.26, 0.12], e: [(v - 0.5) * 0.4, chalk ? 0 : i, (v - 0.5) * 0.4] }); }
      const lip = many(chalk ? rock(51, 0) : new THREE.ConeGeometry(1, 2, 4), std({ color: chalk ? '#e8e2da' : '#241c2a', flatShading: true }), list); g.add(lip); kit.anim.push(() => { lip.visible = !m.open.includes(k); });
    }
    kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    return g;
  }
  if (m.type === 'seesaw') {
    // 倒れた石の柱
    const g = new THREE.Group(), o = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(m.len * 2, 0.24, m.hw * 2), std({ color: '#d4ccd4', map: TEX.parlor() })); slab.position.y = -0.12; slab.receiveShadow = slab.castShadow = true;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, m.len * 2, 12).rotateZ(Math.PI / 2), stone('#8a808c')); drum.position.y = -0.55; drum.castShadow = true;
    o.add(slab, drum); g.add(o);
    const base = new THREE.Mesh(rock(53, 1).scale(0.9, 1.4, 1.2), stone('#6c6470')); base.position.y = -2; g.add(base);
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; });
    return g;
  }
  if (m.type === 'spring') {
    // 霧が吹き上がる岩。輪の印の上で跳ぶ
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.8, 0.12, 24), std({ color: '#c8b0a0', map: TEX.tower() })); disc.position.y = -0.05; g.add(disc);
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r * 0.72, 0.07, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0c8', toneMapped: false }))); ring.position.y = 0.05; g.add(ring);
    const mist = [];
    for (let i = 0; i < 12; i++) { const p = glow('#fff6ee', 0.7, 0.4); g.add(p); mist.push(p); }
    g.position.set(m.x, m.y + 0.02, m.z);
    kit.anim.push((t, w) => {
      const a = w.t - (m.hit || -9), k = m.hit && a < 1.4 ? 1 - a / 1.4 : 0;
      mist.forEach((p, i) => { const u = (t * (0.35 + k * 1.6) + i / 12) % 1, q = i * 2.4 + t * 1.3; p.position.set(Math.cos(q) * m.r * (1 - u * 0.4), u * (2 + k * 4), Math.sin(q) * m.r * (1 - u * 0.4)); p.material.opacity = (1 - u) * (0.35 + k * 0.5); p.scale.setScalar(0.6 + u + k); });
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06 + k * 0.4);
    });
    return g;
  }
  return null;
}

// 手すりは場所ごとに姿を変える。壁のある線を低く示し、飾りは外へはみ出させて板の直線を崩す
const inIce = (c) => c[0] > -4.5 && c[0] < 2.5 && c[2] < 9 && c[2] > -6;
const zoneColor = (x, y, z) => (z > 32.5 && y < 1.5 ? '#8a7268' : y < 3.9 && z > 15 && x > 17 ? '#e2dcd6' : y < 4 && z > 5 && x > -9 ? '#a8a4b8' : y < 6.5 && x > -8 ? '#9cc4d0' : '#56404e');
const zone = (x, y, z) => (z > 32.5 && y < 1.5 ? 'beach' : y < 3.9 && z > 15 && x > 17 ? 'cliff' : y < 4 && z > 5 && x > -9 ? 'snow' : y < 6.5 && x > -8 ? 'ice' : 'peak');
function rails(list, kit) {
  const g = new THREE.Group(), r = rng(61);
  const cells = new Set([...kit.lv.cells.values()].map((c) => c.x + ',' + c.z));
  const has = (x, z) => cells.has(Math.floor(x) + ',' + Math.floor(z));
  const sand = [], wet = [], white = [], grass = [], drift = [], peak = [], ice = [[], [], []];
  const pick = (a) => a[Math.floor(r() * a.length)];
  for (const q of list) {
    const len = Math.hypot(q.u[0], q.u[2]) || 1, ux = q.u[0] / len, uz = q.u[2] / len, yaw = Math.atan2(-uz, ux);
    let nx = -uz, nz = ux;
    if (has(q.c[0] + nx * 0.6, q.c[2] + nz * 0.6)) { nx = -nx; nz = -nz; }
    const free = has(q.c[0] + nx * 0.6, q.c[2] + nz * 0.6) ? 0 : 1;
    const n = Math.max(2, Math.round(q.e[0] * 2 / 0.3));
    for (let i = 0; i <= n; i++) {
      const k = (i / n * 2 - 1) * q.e[0], x = q.c[0] + q.u[0] * k, z = q.c[2] + q.u[2] * k, y = q.c[1] + q.u[1] * k - q.e[1];
      const put = (l, out, up, s, e, c) => l.push({ p: [x + nx * out * free, y + up, z + nz * out * free], s, e, c });
      const kind = zone(x, y + 0.2, z);
      if (inIce(q.c)) {
        const l = ice[q.c[2] > 4 ? 0 : q.c[2] > -1 ? 1 : 2];
        put(l, 0.08 + r() * 0.1, 0.05, [0.2 + r() * 0.18, 0.06, 0.16 + r() * 0.14], [(r() - 0.5) * 0.7, yaw + (r() - 0.5), (r() - 0.5) * 0.7], pick(['#e4f8fc', '#a4d8e8', '#c4ecf4']));
        if (r() < 0.5) put(l, 0.2 + r() * 0.2, -0.04 - r() * 0.2, [0.3 + r() * 0.25, 0.05, 0.22 + r() * 0.2], [(r() - 0.5) * 1.1, r() * 6, (r() - 0.5) * 1.1], pick(['#78b4d0', '#b8e0ec']));
        if (r() < 0.25) put(l, 0.06, 0.17, [0.16 + r() * 0.14, 0.04, 0.13], [0.5 + r() * 0.6, yaw, (r() - 0.5) * 0.8], '#f0fcff');
      } else if (kind === 'beach') {
        if (r() < 0.2) { const w = 0.1 + r() * r() * 0.35; put(wet, 0.12 + w, -0.04, [w, w * (0.55 + r() * 0.5), w * 0.85], [r() * 0.5, r() * 6, r() * 0.5], pick(['#342c40', '#4a3c46'])); }
      } else if (kind === 'cliff' && y > 3 && z > 21.5 && z < 28.5) {
        // 草の丘に続く縁は何も置かない
      } else if (kind === 'cliff') {
        // 岩の間をところどころ空けて、割れ目にする
        if (r() < 0.82) { const h = 0.07 + r() * r() * 0.22; put(white, 0.06 + r() * 0.1, h * 0.3, [0.12 + r() * 0.16, h, 0.14 + r() * 0.1], [(r() - 0.5) * 0.3, yaw + (r() - 0.5) * 0.5, (r() - 0.5) * 0.3], pick(['#f4f0ea', '#dcd8dc', '#c8c4d0'])); }
        if (r() < 0.3) put(white, 0.14, -0.25 - r() * 0.35, [0.1, 0.3 + r() * 0.35, 0.12], [0, r() * 6, (r() - 0.5) * 0.25], '#e4dee0');
        if (r() < 0.28) for (let b = 0; b < 9; b++) {
          const l = 0.12 + r() * 0.2, out = 0.2 + r() * 0.1;
          grass.push({ p: [x + nx * out * free + ux * (r() - 0.5) * 0.35, y + 0.04 - l * 0.8, z + nz * out * free + uz * (r() - 0.5) * 0.35], s: [0.022, l, 0.022], e: [Math.PI - nz * 0.35 + (r() - 0.5) * 0.3, 0, nx * 0.35 + (r() - 0.5) * 0.3], c: pick(['#8c9450', '#b8b070', '#5c6c3c']) });
        }
      } else if (kind === 'snow') {
        if (i % 2 === 0) put(drift, 0.06 + r() * 0.12, -0.02, [0.55 + r() * 0.35, 0.07 + r() * r() * 0.2, 0.2 + r() * 0.18], [0, yaw + (r() - 0.5) * 0.4, (r() - 0.5) * 0.12], pick(['#f4f6ff', '#e6e8fa']));
        if (r() < 0.4) put(drift, 0.22 + r() * 0.15, -0.2 - r() * 0.15, [0.35 + r() * 0.2, 0.16 + r() * 0.1, 0.28], [0, yaw, (r() - 0.5) * 0.3], '#d4d8f0');
      } else {
        // 大小の岩を床の縁にかぶせ、直線の輪郭を崩す。頭は床より少し高いだけ
        const tone = y < 11 ? ['#85818f', '#5c586a', '#a09ca8', '#46404e'] : ['#d4dcec', '#4e6040', '#6c6878', '#8890a0'];
        for (let j = 0; j < 2; j++) {
          if (r() < (j ? 0.6 : 0.15)) continue;
          const w = 0.14 + r() * r() * (j ? 0.8 : 0.36), h = w * (0.55 + r() * 0.6), out = w * 0.55 + j * 0.18 + r() * 0.1;
          put(peak, out, (j ? -0.3 : 0.07) - h * 0.8, [w, h, w * (0.7 + r() * 0.6)], [(r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6], pick(tone));
        }
      }
    }
  }
  const soft = new THREE.SphereGeometry(1, 10, 6);
  const put = (geo, m, l) => { if (l.length) g.add(many(geo, m, l)); };
  put(soft, std({ map: TEX.bed() }), sand);
  put(rock(63, 1), std({ flatShading: true, roughness: 0.18 }), wet);
  put(rock(65, 0), std({ flatShading: true }), white);
  put(new THREE.ConeGeometry(1, 2, 4), std({ flatShading: true }), grass);
  put(soft, std({ roughness: 0.85, emissive: lin('#1c2038') }), drift);
  put(rock(67, 0), std({ flatShading: true, roughness: 0.7 }), peak);
  ice.forEach((l, n) => {
    if (!l.length) return;
    const im = many(rock(67, 0), std({ flatShading: true, roughness: 0.25, emissive: lin('#14384a') }), l); g.add(im);
    kit.anim.push((t, w) => { const s = w.level.sheets.filter((q) => q.skin === 'floe')[n]; if (s) im.position.y = -(1 - s.st.k) * (1.2 + n * 0.83); });
  });
  return g;
}

function check(c, i, kit) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#8a8070', toneMapped: false }), list = [];
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; list.push(at(new THREE.SphereGeometry(0.06, 6, 4), c.x + c.w / 2 + Math.cos(a) * 0.62, c.h + 0.02, c.z + c.d / 2 + Math.sin(a) * 0.62)); }
  g.add(fx(joined(list, m, false)));
  kit.anim.push((t, w) => { if (w.checkIndex >= i) m.color.set('#ffdca0'); else m.color.set('#8a8070'); });
  return g;
}

function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe0a0', toneMapped: false }))); ring.position.set(cx, G.h + 0.05, cz); g.add(ring);
  const halo = glow('#ffca80', 3.6, 0.4); halo.position.set(cx, G.h + 0.5, cz); g.add(halo);
  kit.anim.push((t, w) => { halo.material.opacity = (w.done ? 0.85 : 0.32) + Math.sin(t * 2) * 0.08; halo.scale.setScalar(w.done ? 1.8 : 1); });
  return g;
}

// 床の外へ続く地面。d は床の四角からの距離で、高さは yAt が決める
function apron([x0, x1, z0, z1], rects, yAt, m) {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.round((x1 - x0) * 2), Math.round((z1 - z0) * 2)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const d = Math.min(...rects.map(([a, b, c, e]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - e))));
    p.setY(i, yAt(x, z, d)); uv.setXY(i, x / 4, z / 4);
  }
  geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m); o.receiveShadow = true; return o;
}
const roll = (x, z) => Math.sin(x * 0.55 + Math.sin(z * 0.4) * 2) * 0.55 + Math.sin(z * 0.8 - x * 0.23) * 0.4;

function build(kit) {
  const { group, anim, lv } = kit, r = rng(71), add = (...o) => group.add(...o);
  // 道の床。飾りが玉の手前をふさがない高さを求めるのに使う
  const floor = [...lv.cells.values()].map((c) => [c.x + 0.5, Math.max(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let n = 0; n < s.pts.length; n += 2) floor.push(s.pts[n]);
  const maxTop = (x, z, rad) => {
    let top = 99;
    for (const [cx, h, cz] of floor) {
      const d = (x - cx + z - cz) * 0.7071, side = Math.abs(x - cx - (z - cz)) * 0.7071;
      if (side < rad + 0.7 && d > -rad - 0.3) top = Math.min(top, h + Math.max(0, d - rad) * 0.69 - 0.25);
    }
    return top;
  };
  const onPath = (x, z, rad) => floor.some(([cx, , cz]) => Math.abs(cx - x) < rad + 0.5 && Math.abs(cz - z) < rad + 0.5);
  const paper = new THREE.Color('#ffffff');
  const craggy = veil(std({ map: TEX.strata(), flatShading: true }), { deep: 22, sink: 0.3, key: 'crag' });

  // 草の丘。昇る柱と尾根の通り道だけは切り立たせる
  const meadowY = (x, z, d) => {
    let y = 3.497 - Math.max(0, d - 0.6) * 0.16 + roll(x, z) * smooth((d - 0.8) / 3) * 0.7;
    if (x > 21.2 && x < 26.8) y -= (Math.max(0, z - 28.1) + Math.max(0, 21.9 - z)) * 7;
    y -= Math.max(0, 21 - z) * 1.6 + Math.max(0, z - 31) * 2;
    return Math.max(-3, y);
  };
  const grassland = moonlit(std({ color: FLOOR.lawn[0], map: TEX.lawn(), transparent: true }), 0, 'lawn');
  const meadow = apron([6, 42, 18, 34], [[20, 28, 22, 28]], meadowY, grassland); add(meadow);
  const sward = [], stones = [];
  for (let i = 0; i < 1100; i++) {
    const x = 8 + r() * 30, z = 20 + r() * 12; if (x > 19.6 && x < 28.4 && z > 17 && z < 28.4) continue;
    const d = Math.hypot(Math.max(20 - x, 0, x - 28), Math.max(22 - z, 0, z - 28)), y = meadowY(x, z, d); if (y < 1.2) continue;
    if (i % 14 === 0) { const w = 0.08 + r() * r() * 0.3; stones.push({ p: [x, y, z], s: [w, w * 0.5, w * 0.8], e: [0, r() * 6, 0], c: ['#d8d4d0', '#b0acb4'][i % 2] }); continue; }
    for (let k = 0; k < 4; k++) sward.push({ p: [x + (r() - 0.5) * 0.35, y + 0.07, z + (r() - 0.5) * 0.35], s: [0.025, 0.07 + r() * 0.08, 0.025], e: [(r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8], c: ['#4c5430', '#8c8854', '#60683c'][(i + k) % 3] });
  }
  const tufted = many(new THREE.ConeGeometry(1, 2, 3, 1, true), std({ flatShading: true }), sward, false), pale = many(rock(84, 0), std({ flatShading: true }), stones, false);
  add(tufted, pale);
  anim.push((t, w) => { const k = smooth((w.ball.y - 1.4) / 1.8) * smooth((w.ball.z - 15) / 4); grassland.opacity = k; meadow.visible = k > 0.02; tufted.visible = pale.visible = k > 0.6; });
  // 砂浜。床の縁から波の下へなだらかに沈める
  const sandY = (x, z, d) => Math.max(-2, -0.003 - Math.max(0, d - 0.3) * (0.42 + 0.16 * Math.sin(x * 0.9 + z * 0.7)) + roll(x * 1.7, z * 1.7) * 0.14 * smooth(d - 0.4));
  add(apron([17, 45, 29, 46], [[22, 40, 34, 40]], (x, z, d) => (x > 21.5 && x < 26.5 && z < 34 ? Math.min(-0.15, sandY(x, z, d)) : sandY(x, z, d)), moonlit(std({ color: FLOOR.bed[0], map: TEX.bed() }), 0.35, 'bed')));

  // 頂は板ではなく岩山の平らな所に見せる。縁に大小の岩を重ね、下へ太る体を霧に沈める
  const lumps = [], body = [];
  const tones = ['#6c6070', '#4c4254', '#847684', '#3c3446'];
  for (const wl of lv.walls) {
    if (!wl.open) continue;
    const { a, b } = wl, x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, y = Math.min(a[1], b[1]); if (zone(x, y + 0.2, z) !== 'peak') continue;
    let nx = -(b[2] - a[2]), nz = b[0] - a[0]; const n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n;
    if (onPath(x + nx * 0.7, z + nz * 0.7, 0)) { nx = -nx; nz = -nz; }
    for (let k = 0; k < 3; k++) {
      const w = 0.22 + r() * r() * 0.75, h = w * (0.7 + r() * 0.8), out = w * (0.25 + k * 0.3), top = y - 0.04 - k * k * 0.5 - r() * 0.3;
      if (k === 0 && r() < 0.6) { const bw = 0.7 + r() * 0.8, bh = bw * (1.2 + r()); body.push({ p: [x + nx * bw * 0.35, y - 0.35 - bh, z + nz * bw * 0.35], s: [bw, bh, bw], e: [(r() - 0.5) * 0.25, r() * 6, (r() - 0.5) * 0.25], c: tones[Math.floor(r() * 4)] }); }
      lumps.push({ p: [x + nx * out + (r() - 0.5) * 0.6, top - h * 0.95, z + nz * out + (r() - 0.5) * 0.6], s: [w, h, w * (0.7 + r() * 0.6)], e: [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7], c: tones[Math.floor(r() * 4)] });
    }
  }
  for (const c of lv.cells.values()) {
    const h = Math.min(...c.h), x = c.x + 0.5, z = c.z + 0.5; if (h < 6.5) continue;
    if (r() < 0.42) { const w = 0.9 + r() * 0.7, sy = w * (1.1 + r() * 0.8); body.push({ p: [x + (r() - 0.5), h - 0.3 - sy * 1.2, z + (r() - 0.5)], s: [w, sy, w], e: [(r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3], c: tones[Math.floor(r() * 4)] }); }
    if (r() < 0.2) { const w = 1.4 + r(), sy = 2 + r() * 2; body.push({ p: [x + (r() - 0.5) * 1.5, h - 2.6 - sy, z + (r() - 0.5) * 1.5], s: [w, sy, w], e: [0, r() * 6, (r() - 0.5) * 0.2], c: tones[Math.floor(r() * 4)] }); }
  }
  // 床からの深さは世界の移動ぶんを引いて測り、裾だけを霧に溶かす
  const bedrock = std({ map: TEX.strata(), flatShading: true, transparent: true });
  bedrock.onBeforeCompile = (s) => {
    s.uniforms.uBall = BALL; s.uniforms.uMist = MIST; s.uniforms.uRide = RIDE;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = 'uniform vec3 uBall, uMist, uRide;\nvarying vec3 vW;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float dy = uBall.y - (vW.y - uRide.y);
      gl_FragColor.rgb = mix(gl_FragColor.rgb * vec3(0.5, 0.4, 0.42), uMist, smoothstep(5.0, 11.0, dy) * 0.65);
      gl_FragColor.a *= 1.0 - smoothstep(8.0, 12.0, dy);`);
  };
  bedrock.customProgramCacheKey = () => 'kiri-bedrock';
  add(many(rock(125, 1), bedrock, lumps, false), many(rock(127, 1), bedrock, body, false));

  // 床の縁の下は、長さも太さも違う岩を垂らして霧の中へ消す
  const crags = [], drips = [];
  for (const wl of lv.walls) {
    if (!wl.open) continue;
    const { a, b } = wl, x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, y = Math.min(a[1], b[1]), c = zoneColor(x, y, z);
    if (zone(x, y + 0.2, z) === 'peak') continue;
    if (r() < 0.75) { const s = 0.3 + r() * r() * 0.8; crags.push({ p: [x + (r() - 0.5), y - 0.5 - s - r() * 1.4, z + (r() - 0.5)], s: [s, s * (0.6 + r()), s * 0.8], e: [r() * 0.5, r() * 6, r() * 0.5], c }); }
    for (let k = 0; k < 2; k++) if (r() < 0.65) { const w = 0.15 + r() * r() * 0.6, l = 0.5 + r() * r() * 2.8; drips.push({ p: [x + (r() - 0.5) * 0.8, y - 0.55 - l - r(), z + (r() - 0.5) * 0.7], s: [w, l, w], e: [Math.PI + (r() - 0.5) * 0.25, r() * 6, (r() - 0.5) * 0.25], c }); }
  }
  const under = veil(std({ map: TEX.strata(), flatShading: true }), { deep: 7, sink: 0.85, key: 'under' });
  add(many(rock(73, 1), under, crags, false), many(new THREE.ConeGeometry(1, 2, 7, 3), under, drips, false));

  // 海・氷の海・雪原・霧の海。どれも奥で空に溶ける
  const plane = (x0, x1, z0, z1, y, map, color, rep, near, far, opacity, key, emissive) => {
    const tex = map.clone(); tex.repeat.set((x1 - x0) / rep, (z1 - z0) / rep); tex.needsUpdate = true;
    const m = veil(new THREE.MeshStandardMaterial({ map: tex, color, roughness: emissive ? 1 : 0.6, emissive: lin(emissive || '#000000'), opacity, depthWrite: false }), { near, far, key, box: [x0, x1, z0, z1] });
    const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), m));
    o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true; add(o); return { o, tex, m };
  };
  const sea = plane(4, 80, 8, 80, -1.2, TEX.water(), '#6a9ac4', 11, 9, 26, 1, 'sea', '#141a34');
  const ice = plane(-14, 11, -18, 17, 2.7, TEX.water(), '#46708c', 7, 4, 13, 1, 'icesea');
  const snow = plane(3, 34, -10, 17, 1.6, TEX.station(), '#c4c8e0', 8, 2, 10, 1, 'snow');
  const fogs = [
    plane(-90, -6, -80, 40, 0.8, TEX.cloud(), '#e8dce4', 34, 14, 38, 1, 'fogA', '#3c3044'),
    plane(-90, -7, -80, 40, 2.4, TEX.cloud(), '#f4e8e8', 24, 12, 32, 0.8, 'fogB', '#483848'),
    plane(-90, -7, -80, 40, 3.8, TEX.cloud(), '#fff4ee', 17, 8, 24, 0.35, 'fogB2', '#544450'),
  ];
  fogs.forEach((f, i) => { f.o.renderOrder = 2 + i; });
  plane(-90, -6, -80, 40, -0.6, TEX.station(), '#a898b0', 20, 16, 40, 1, 'fogbed', '#382c44').o.renderOrder = 1;
  // 雲の盛り上がり。岩の根元を巻いて、ゆっくり流れる
  const billows = [[], [], []];
  for (let i = 0; i < 210; i++) {
    const x = -54 + r() * 46, z = -54 + r() * 70, w = 4 + r() * 6;
    billows[i % 3].push({ p: [x, 2.2 + r() * 2.2, z], s: [w, w * (0.22 + r() * 0.14), 1], e: [-Math.atan2(0.98, Math.SQRT2), Math.PI / 4, 0] });
  }
  const tilt = new THREE.PlaneGeometry(1, 1);
  billows.forEach((l, i) => {
    const o = new THREE.Object3D(), m = fx(new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#e8d8e0', transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
    const im = new THREE.InstancedMesh(tilt, m, l.length);
    l.forEach((q, n) => { o.position.set(...q.p); o.rotation.set(...q.e, 'YXZ'); o.scale.set(...q.s); o.updateMatrix(); im.setMatrixAt(n, o.matrix); });
    im.renderOrder = 6; im.frustumCulled = false; add(im);
    anim.push((t) => { im.position.set(Math.sin(t * 0.09 + i * 2) * 1.6, Math.sin(t * 0.21 + i * 2.1) * 0.2, -Math.sin(t * 0.09 + i * 2) * 1.6); m.color.copy(MIST.value).lerp(paper, 0.35); });
  });
  anim.push((t) => {
    sea.tex.offset.set(Math.sin(t * 0.21) * 0.02, t * 0.012); ice.tex.offset.set(t * 0.004, Math.sin(t * 0.3) * 0.01);
    fogs.forEach((f, i) => f.tex.offset.set(t * (0.006 + i * 0.003), Math.sin(t * 0.05 + i) * 0.03));
  });
  // 岸に寄せる白い波
  const foam = [[], [], []];
  for (let i = 0; i < 46; i++) { const x = 21 + r() * 23, z = i % 3 ? 40.4 + r() * 1.8 : 33.4 - r(); foam[i % 3].push([x, -1.1, z, 1.2 + r(), 0.35]); }

  const shore = [];
  for (const [x, z, sx, sz] of [[24, 41, 3.4, 2.2], [29, 41.4, 3.6, 1.8], [35, 41.6, 4.2, 2], [42, 40.6, 3.4, 2.6], [44.6, 36.6, 2.6, 3.6], [40, 32.6, 3.8, 1.7], [32.5, 32.6, 3.6, 1.8], [27, 33, 2.6, 2], [20.5, 36, 2.8, 4]]) shore.push({ p: [x, -1.2, z], s: [sx * 0.85, 0.5, sz * 0.85], e: [0, r() * 0.6, 0], c: ['#86706c', '#786468'][shore.length % 2] });
  const dune = new THREE.SphereGeometry(1, 24, 12), dp = dune.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), z = dp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.16 * Math.sin(a * 3) + 0.11 * Math.sin(a * 7 + 1);
    dp.setXYZ(i, x * k, dp.getY(i) * (1 + 0.15 * Math.sin(x * 9) * Math.sin(z * 8)), z * k);
  }
  dune.computeVertexNormals();
  add(many(dune, std({ map: TEX.bed() }), shore, false));
  for (const q of shore) for (let i = 0; i < 9; i++) {
    const a = r() * TAU; foam[i % 3].push([q.p[0] + Math.cos(a) * q.s[0] * 0.95, -1.14, q.p[2] + Math.sin(a) * q.s[2] * 0.95, 1.2 * (1 + r()), 0.26, -a + Math.PI / 2]);
  }
  const surf = foam.map((l) => flecks('#e4ecff', 0.4, false, l)); add(...surf);
  anim.push((t) => surf.forEach((o, i) => { o.material.opacity = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1)); }));
  const glints = [[], [], []];
  for (let i = 0; i < 90; i++) { const u = i / 90, d = 2 + u * 14, side = (r() - 0.5) * (1 + u * 5); glints[i % 3].push([31 - d * 0.707 + side * 0.707, -1.12, 30 - d * 0.707 - side * 0.707, 0.6 + r() * 1.4, 0.16, Math.PI / 4]); }
  const moonway = glints.map((l) => flecks('#ffe0b0', 0.5, true, l)); add(...moonway);
  anim.push((t, w) => moonway.forEach((o, i) => { o.visible = w.checkIndex < 1; o.material.opacity = 0.25 + 0.55 * Math.max(0, Math.sin(t * 1.7 + i * 2.1)); }));
  // 道の上の小さな貝・草・小石（玉より低いので転がりをじゃましない）
  const bits = [];
  for (const c of lv.cells.values()) {
    const h = Math.max(...c.h), flat = Math.min(...c.h) === h; if (!flat) continue;
    for (let i = 0; i < 2; i++) {
      if (r() > 0.45) continue;
      const x = c.x + r(), z = c.z + r(), s = 0.025 + r() * 0.05;
      const col = h < 0.1 ? ['#e8d8c8', '#6c5454', '#a88878'] : h < 4 && z > 15 ? ['#7c8450', '#a8a060', '#f0ece4'] : h < 4 && x > -9 ? ['#ffffff', '#b8bcd8', '#6c5c58'] : h > 7 ? ['#5c4440', '#6c7040', '#c8a890'] : null;
      if (col) bits.push({ p: [x, h + 0.005, z], s: [s * 1.6, s * 0.7, s], e: [0, r() * 6, 0], c: col[Math.floor(r() * 3)] });
    }
  }
  add(many(rock(76, 0), std({ flatShading: true }), bits, false));
  const slabs = [];
  for (const c of lv.cells.values()) {
    const h = Math.max(...c.h); if (h < 7 || Math.min(...c.h) !== h || r() > 0.45) continue;
    const s = 0.12 + r() * 0.26; slabs.push({ p: [c.x + r(), h - 0.005, c.z + r()], s: [s, 0.03, s * (0.4 + r() * 0.6)], e: [0, r() * 6, 0], c: (h < 11 ? ['#b8b8c4', '#6c6878', '#908c9c', '#d0ccd4'] : ['#e8ecf8', '#5c6c48', '#c8d0e4', '#74804c'])[Math.floor(r() * 4)] });
  }
  add(many(rock(78, 0), std({ flatShading: true }), slabs, false));
  const blades = [];
  for (const c of lv.cells.values()) {
    const h = Math.max(...c.h); if (h < 7 || Math.min(...c.h) !== h || r() > 0.45) continue;
    const x = c.x + 0.2 + r() * 0.6, z = c.z + 0.2 + r() * 0.6;
    for (let i = 0; i < 6; i++) blades.push({ p: [x + (r() - 0.5) * 0.3, h + 0.07, z + (r() - 0.5) * 0.3], s: [0.02, 0.09 + r() * 0.07, 0.02], e: [(r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7], c: (h < 11 ? ['#848078', '#a8a49c', '#606060'] : ['#54643c', '#c8d4dc', '#3c5034'])[i % 3] });
  }
  add(many(new THREE.ConeGeometry(1, 2, 4), std({ flatShading: true }), blades, false));

  // 崖の上の草地は、草むらとのぞいた白い石でまだらにする
  const turf = [], chips = [];
  for (const c of lv.cells.values()) {
    const h = c.h[0]; if (Math.abs(h - 3.5) > 0.01 || Math.min(...c.h) !== Math.max(...c.h) || c.x < 14 || c.z < 15) continue;
    for (let k = 0; k < 2; k++) {
      const x = c.x + 0.15 + r() * 0.7, z = c.z + 0.15 + r() * 0.7;
      if (r() < 0.55) for (let i = 0; i < 5; i++) turf.push({ p: [x + (r() - 0.5) * 0.28, h + 0.045, z + (r() - 0.5) * 0.28], s: [0.022, 0.05 + r() * 0.05, 0.022], e: [(r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8], c: ['#4c5430', '#b0a468', '#686c3c'][i % 3] });
      else if (r() < 0.5) { const s = 0.08 + r() * 0.22; chips.push({ p: [x, h - 0.004, z], s: [s, 0.028, s * (0.5 + r() * 0.5)], e: [0, r() * 6, 0], c: ['#e8e2dc', '#c8c0c0', '#a89c80'][Math.floor(r() * 3)] }); }
    }
  }
  add(many(new THREE.ConeGeometry(1, 2, 4), std({ flatShading: true }), turf, false));
  add(many(rock(82, 0), std({ flatShading: true }), chips, false));

  // 浜: 引き上げた舟、流木、石、網の杭、瓶の手紙
  const wood = [], dark = [], pebbles = [];
  for (let i = 0; i < 380; i++) {
    const x = 21 + r() * 23, z = i % 2 ? 40.1 + r() * r() * 1.6 : 33.9 - r() * r() * 1.8; if (onPath(x, z, 0)) continue;
    const s = 0.06 + r() * r() * 0.3; pebbles.push({ p: [x, -0.12 - r() * 0.2, z], s: [s, s * 0.6, s], e: [r(), r() * 6, r()], c: ['#6c5c60', '#948078', '#54485c', '#a89488'][i % 4] });
  }
  add(many(rock(75, 0), std({ flatShading: true }), pebbles));
  for (const [x, z, h] of [[29.5, 33.3, 1.7], [30.6, 32.8, 1.3], [33, 32.6, 1.5]]) dark.push(limb([x, -0.6, z], [x + 0.1, h, z], 0.06, 0.04));
  dark.push(limb([29.5, 1.6, 33.3], [30.6, 1.1, 32.8], 0.015, 0.015, 3), limb([30.6, 1.2, 32.8], [33, 1.4, 32.6], 0.015, 0.015, 3));
  for (let i = 0; i < 14; i++) dark.push(limb([29.6 + i * 0.25, 1.45 - Math.sin(i / 13 * Math.PI) * 0.35, 33.2 - i * 0.05], [29.6 + i * 0.25, 0.1, 33.2 - i * 0.05], 0.008, 0.008, 3));
  wood.push(limb([22.5, 0, 41.2], [24.4, -0.1, 41.8], 0.16, 0.08), limb([23.3, 0, 41.5], [23.6, 0.5, 41.1], 0.06, 0.02));
  const hull = new THREE.SphereGeometry(1, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2).scale(1.4, 0.55, 0.55);
  const boat = new THREE.Group(); boat.add(new THREE.Mesh(hull, std({ color: '#4a342c', side: THREE.DoubleSide })), new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 5, 28).rotateX(Math.PI / 2).scale(1.4, 1, 0.55), std({ color: '#8a6a50' })));
  boat.position.set(36.6, 0.2, 32.6); boat.rotation.set(0.15, 0.6, 0.08); add(boat);
  const bottle = new THREE.Group(); bottle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 10), std({ color: '#70b8a0', transparent: true, opacity: 0.75, roughness: 0.1 })), new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), std({ color: '#fff0c8', emissive: lin('#604820') })), at(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), 0, 0.27, 0) && new THREE.Mesh(at(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), 0, 0.27, 0), std({ color: '#70b8a0' })));
  bottle.rotation.z = 1.2; bottle.position.set(31.5, -0.75, 40.9); add(bottle);
  anim.push((t) => { bottle.position.y = -0.85 + Math.sin(t * 1.5) * 0.08; bottle.rotation.x = Math.sin(t) * 0.2; });
  // 帰ってくる帆船
  const ship = new THREE.Group(), sail = std({ color: '#3c3450', side: THREE.DoubleSide, emissive: lin('#140c18') });
  ship.add(new THREE.Mesh(hull.clone().scale(1.5, 1.2, 1.1), std({ color: '#241c2c', side: THREE.DoubleSide })), new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9).rotateX(-Math.PI / 2), std({ color: '#241c2c' })));
  const masts = [limb([0, 0, 0], [0, 4.2, 0], 0.07, 0.04), limb([1.2, 0, 0], [1.2, 3, 0], 0.06, 0.03), limb([-1.2, 0, 0], [-1.2, 2.6, 0], 0.06, 0.03), limb([1.9, 0.2, 0], [3.2, 1.1, 0], 0.04, 0.02)];
  ship.add(joined(masts, std({ color: '#1c1420' })));
  for (const [x, y, w, h] of [[0, 1.5, 1.6, 1.2], [0, 2.9, 1.2, 1.0], [0, 3.85, 0.8, 0.6], [1.2, 1.4, 1.1, 1.0], [1.2, 2.4, 0.8, 0.6], [-1.2, 1.4, 0.9, 1.1]]) {
    const g = new THREE.PlaneGeometry(w, h, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) / w * Math.PI) * 0.25);
    g.computeVertexNormals(); const m = new THREE.Mesh(g, sail); m.position.set(x, y, 0); ship.add(m);
  }
  const lamp = glow('#ffc070', 0.7, 0.9); lamp.position.set(-1.8, 0.8, 0); ship.add(lamp);
  ship.rotation.y = 0.55; add(ship);
  anim.push((t) => { const k = smooth(t / 40); ship.position.set(33 + k * 3, -1.0 + Math.sin(t * 1.1) * 0.07, 22 + k * 7); ship.rotation.z = Math.sin(t * 0.9) * 0.04; });

  // 白亜の尖った岩と、縁を飾る暗い枝（崖の場面）
  const chalks = [];
  const spike = (x, z, h, w, seed) => {
    const top = Math.min(h, maxTop(x, z, w * 0.6)); if (top < -0.5 || onPath(x, z, w * 0.6)) return;
    const r2 = rng(seed);
    for (let i = 0; i < 4; i++) {
      const tall = (top + 4) * (i ? 0.45 + r2() * 0.4 : 1), wide = w * (i ? 0.45 + r2() * 0.25 : 0.95);
      chalks.push({ p: [x + (i ? (r2() - 0.5) * w * 1.8 : 0), -4 + tall / 2, z + (i ? (r2() - 0.5) * w * 1.8 : 0)], s: [wide, tall, wide * 0.8], e: [0, r2() * 6, (r2() - 0.5) * 0.07], c: ['#fbf6ee', '#ebe6e8', '#dcd8e4'][i % 3] });
    }
  };
  const needle = new THREE.CylinderGeometry(0.12, 1, 1, 9, 8), np = needle.attributes.position, nr = rng(78), bend = new Map();
  for (let i = 0; i < np.count; i++) {
    const y = np.getY(i), key = [np.getX(i), y, np.getZ(i)].map((v) => v.toFixed(2)).join();
    if (!bend.has(key)) bend.set(key, 0.62 + nr() * 0.6);
    const k = bend.get(key); np.setX(i, np.getX(i) * k); np.setZ(i, np.getZ(i) * k);
  }
  needle.computeVertexNormals();
  for (const [x, z, h, w] of [[19, 19.3, 4.6, 0.9], [27.5, 16, 4.8, 1.1], [30, 15.5, 3, 1.3]]) spike(x, z, h, w, Math.round(x * 7 + z));
  add(many(needle, veil(std({ map: TEX.strata(), flatShading: true, emissive: lin('#242838') }), { deep: 14, key: 'chalk' }), chalks));
  const branches = [], leaves = [];
  oak(branches, 91, 19.3, 3.3, 21.2, 4.4); oak(branches, 93, 28.8, 3.3, 22.4, 3.2);
  for (let i = 0; i < 260; i++) { const [x, y, z] = i % 2 ? [19.3, 6.6, 21.2] : [28.8, 5.6, 22.4]; const a = r() * TAU, d = r() * 1.7; leaves.push({ p: [x + Math.cos(a) * d, y + (r() - 0.5) * 1.5, z + Math.sin(a) * d], s: [0.22, 0.07, 0.18], e: [r(), r() * 6, r()], c: ['#2c3428', '#38382c', '#20281e'][i % 3] }); }
  add(many(rock(79, 0), std({ flatShading: true }), leaves));

  // 雪の森: 葉を落とした樫と、修道院の廃墟
  const snowy = [];
  for (const [x, z, h, seed] of [[22.5, 8.6, 7.2, 101], [17.2, 7.5, 5.6, 103], [15.6, 3, 6, 109], [6.5, 3.5, 4.4, 111], [27.5, 9, 4.6, 113]]) {
    const top = maxTop(x, z, 1.6); oak(branches, seed, x, 1.6, z, Math.max(3.5, Math.min(h, top - 1.4)));
  }
  add(joined(branches, std({ color: '#2a2028' })));
  for (let i = 0; i < 90; i++) {
    const x = 6 + r() * 23, z = -2 + r() * 14.5; if (onPath(x, z, 1.2)) continue;
    const s = 0.4 + r() * 1.1, y = Math.min(1.6, maxTop(x, z, s) - s * 0.4); snowy.push({ p: [x, y, z], s: [s, s * (0.3 + r() * 0.4), s], e: [0, r() * 6, 0], c: ['#dcdff0', '#c6cae4', '#eceef8'][i % 3] });
  }
  add(many(rock(81, 1), veil(std({ map: TEX.station() }), { near: 4, far: 13, key: 'mound' }), snowy));
  // 廃墟は玉の奥の中央に、雪の霧ごしの薄い影として立つ。遠景なので玉についてくる
  const abbey = ruin(), shade = new THREE.MeshBasicMaterial({ color: '#3a3252', transparent: true, fog: false, toneMapped: false });
  abbey.material = shade; abbey.castShadow = false; abbey.renderOrder = 8;
  const tomoon = (o, order) => { fx(o); o.renderOrder = order; add(o); return o; };
  const behind = tomoon(glow('#dce4ff', 9, 0, false), 7), breath = [-2.6, 0.4, 3].map(() => tomoon(glow('#c8cce8', 4.2, 0, false), 9));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, fog: false, toneMapped: false })); disc.renderOrder = 7.5; fx(disc);
  // ふくろう（左の小窓）
  const owl = new THREE.Group(), feather = std({ color: '#8a6a50', flatShading: true });
  owl.add(new THREE.Mesh(rock(85, 1).scale(0.22, 0.3, 0.2), feather), new THREE.Mesh(at(rock(87, 1).scale(0.19, 0.17, 0.17), 0, 0.32, 0), feather));
  const eyes = [-0.07, 0.07].map((x) => { const e = fx(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd040', toneMapped: false }))); e.position.set(x, 0.35, 0.17); owl.add(e); return e; });
  owl.position.set(-2.2, 1.35, 0.35);
  const vista = new THREE.Group(); vista.add(abbey, disc, owl); vista.rotation.y = Math.PI / 4; vista.scale.setScalar(0.95); add(vista);
  anim.push((t, w) => {
    const seen = smooth((w.ball.x - 1.5) / 3) * smooth((28 - w.ball.x) / 5) * smooth((20.5 - w.ball.z) / 4) * smooth((w.ball.z - 9) / 2);
    const d = 6.2 * 0.7071, side = clamp((12 - w.ball.x) * 0.12, -1, 1) * 0.7071;
    vista.position.set(w.ball.x - d + side, 0.65, w.ball.z - d - side);
    vista.visible = seen > 0.01; shade.opacity = 0.9 * seen; disc.material.opacity = seen;
    // 玉が森を進むと、月が大きな窓を右から左へ渡る
    const k = clamp((24 - w.ball.x) / 20);
    disc.position.set(0.6 - k * 1.2, 3.8 + Math.sin(k * Math.PI) * 0.6, -0.55);
    behind.position.set(vista.position.x - 0.9, 3.0, vista.position.z - 0.9); behind.material.opacity = 0.75 * seen; behind.visible = vista.visible;
    breath.forEach((p, i) => { const o = [-2.6, 0.4, 3][i] + Math.sin(t * 0.25 + i * 2) * 0.5; p.position.set(vista.position.x + o * 0.7071 + 0.7, 0.6, vista.position.z - o * 0.7071 + 0.7); p.material.opacity = 0.55 * seen; p.visible = vista.visible; });
    const blink = t % 4 < 0.15; eyes.forEach((e) => { e.scale.y = blink ? 0.1 : 1; });
  });
  // 1 枚だけ残った赤い葉
  const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.2, 5), std({ color: '#d8402c', emissive: lin('#601008'), side: THREE.DoubleSide })); leaf.position.set(5.6, Math.min(5.6, maxTop(5.4, 10, 0.5)), 10.4); add(leaf);
  dark.push(limb([5.3, leaf.position.y + 0.6, 9.4], [5.6, leaf.position.y + 0.15, 10.4], 0.04, 0.015, 3));
  anim.push((t) => { leaf.rotation.set(Math.sin(t * 2.1) * 0.5, Math.sin(t * 1.3) * 0.8, Math.sin(t * 2.7) * 0.3); });

  // 氷の海: 平らな流氷はわずかにして、大きく尖った板が斜めに積み重なる山を 1 つ
  const shards = [];
  for (let i = 0; i < 40; i++) {
    const x = -13 + r() * 17, z = -12 + r() * 20; if (onPath(x, z, 1.4) || maxTop(x, z, 1) < 2.9) continue;
    const w = 0.4 + r() * 0.8; shards.push({ p: [x, 2.74, z], s: [w, 0.3, w * 0.8], e: [0, r() * 6, 0], c: ['#cfe8ee', '#9cc4d4'][i % 2] });
  }
  const shape = new THREE.Shape([[-1, -0.5], [0.1, -0.62], [1.45, -0.06], [0.45, 0.42], [-0.15, 0.68], [-0.92, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)));
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.12).rotateX(-Math.PI / 2);
  // [画面の右への位置, 高さ, 手前への位置, 大きさ, 起こす角, 向きのずれ]
  const heap = [[0, 3.9, 0, 2.5, 1.0, 0], [-0.9, 3.7, -0.5, 2.4, 0.86, -0.2], [0.7, 3.5, -0.7, 2.1, 1.16, 0.25], [-1.7, 3.4, 0.2, 2.1, 0.66, 0.15], [-0.4, 3.3, 0.9, 1.8, 0.72, -0.3], [0.9, 3.1, 0.6, 1.5, 0.5, 0.2], [-2.6, 3.0, 0.8, 1.6, 0.4, -0.1], [1.5, 3.2, -0.2, 1.4, 0.9, 3.3], [-2.2, 3.0, -1.2, 1.7, 0.55, 0.5], [0.2, 2.9, 1.5, 1.4, 0.24, 0.6], [-1.4, 2.85, 1.7, 1.2, 0.16, -0.5], [2.2, 2.8, 0.9, 1.1, 0.2, 3.0], [-3.4, 2.8, -0.2, 1.3, 0.22, 0.3], [1.1, 2.9, -1.6, 1.6, 0.6, -0.4]];
  const plates = heap.map(([u, y, v, s, tilt, turn], i) => ({ p: [-7.7 + (u + v) * 0.88, y + (y - 2.8) * 0.15, 0.4 + (v - u) * 0.88], s: [s * 1.3, 1 + s * 0.45, s * 1.1], e: [0.32, Math.PI / 4 + turn, tilt], c: ['#eefaff', '#9ccce0', '#cce8f4', '#7cacc8', '#dceef6'][i % 5] }));
  add(many(rock(89, 0), std({ flatShading: true, roughness: 0.3 }), shards));
  add(many(slab, veil(std({ flatShading: true, roughness: 0.25, emissive: lin('#123040') }), { near: 15, far: 26, key: 'shard' }), plates));
  const wreck = new THREE.Group();
  const stern = new THREE.Mesh(hull.clone().scale(1.3, 2.2, 1.6), std({ color: '#3c2a24', side: THREE.DoubleSide })); wreck.add(stern);
  wreck.add(joined([limb([0, 0, 0], [0.6, 3, 0], 0.1, 0.06), limb([0.6, 3, 0], [1.5, 0.3, 0.2], 0.025, 0.025), limb([-1, 0, 0], [-1.8, 1.3, 0.2], 0.07, 0.03)], std({ color: '#2a1c18' })));
  wreck.position.set(-6.0, 3.4, 3.0); wreck.scale.setScalar(1.5); wreck.rotation.set(0.25, 0.8, -0.55); add(wreck);
  const seal = new THREE.Group(), fur = std({ color: '#6a6470', roughness: 0.7 });
  const sealHead = new THREE.Group(); sealHead.add(new THREE.Mesh(rock(95, 2).scale(0.24, 0.22, 0.24), fur)); sealHead.position.set(0.55, 0.32, 0);
  for (const s of [-0.09, 0.09]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), std({ color: '#101018', roughness: 0.2 })); e.position.set(0.19, 0.04, s); sealHead.add(e); }
  seal.add(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(0.72, 0.26, 0.3), fur), sealHead, new THREE.Mesh(at(rock(97, 1).scale(0.22, 0.06, 0.3), -0.75, 0, 0), fur));
  const floeSeat = new THREE.Mesh(rock(99, 1).scale(1.5, 0.28, 1.1), std({ color: '#d8ecf0', flatShading: true })); floeSeat.position.set(0, -0.4, 0); seal.add(floeSeat);
  seal.position.set(4.2, 3.2, 2); seal.rotation.y = -2.5; add(seal);
  anim.push((t, w) => { const near = Math.hypot(w.ball.x - 0, w.ball.z - 2) < 6; sealHead.position.y += ((near ? 0.55 : 0.28) - sealHead.position.y) * 0.05; sealHead.rotation.y = Math.sin(t * 0.7) * 0.5; });
  add(joined(wood, std({ color: '#8a7060' })), joined(dark, std({ color: '#201820' })));

  // 霧の海に浮かぶ岩の柱
  const pillars = [], tufts = [];
  for (const [x, z, h, w] of [[-13, -17, 9.5, 1.6], [-19, -20, 8.4, 1.1], [-27, -20, 11.5, 1.5], [-14, -2, 6, 1.4], [-24, -3, 7.4, 1.7], [-34, -4, 9, 1.4], [-40, -13, 12, 2.2], [-42, -26, 13.5, 2.4], [-23, -30, 12, 1.3], [-39, -38, 14, 1.8], [-22, -42, 13, 2], [-30, -48, 16, 2.6], [-46, -44, 17, 3], [-10, -25, 7.5, 1.8], [-48, -8, 10, 2.8], [-18, 5, 5.5, 2], [-36, 8, 7, 2.4], [-20, -35, 10.5, 1.5]]) {
    const top = Math.min(h, maxTop(x, z, w)); if (top < 3 || onPath(x, z, w)) continue;
    const r2 = rng(Math.round(1000 + x * 13 + z));
    for (let y = top, i = 0; y > top - 9; i++) {
      const sy = 1.6 + r2() * 2.2, k = 0.72 + r2() * 0.3 + i * 0.07;
      pillars.push({ p: [x + (r2() - 0.5) * 0.3, y - sy / 2, z + (r2() - 0.5) * 0.3], s: [w * k, sy, w * k * 0.8], e: [0, r2() * 6, (r2() - 0.5) * 0.05], c: ['#4a3240', '#35283e', '#5e4248'][i % 3] });
      y -= sy * 0.93;
    }
    for (let i = 0; i < 6; i++) turf.push({ p: [x + (r2() - 0.5) * w, top - 0.1, z + (r2() - 0.5) * w], s: [0.2, 0.16 + r2() * 0.3, 0.2], e: [0, r2() * 6, 0], c: '#38442c' });
  }
  const column = new THREE.CylinderGeometry(0.92, 1, 1, 9, 4), cp = column.attributes.position, cr = rng(106), nick = new Map();
  for (let i = 0; i < cp.count; i++) {
    const key = [cp.getX(i), cp.getY(i), cp.getZ(i)].map((v) => v.toFixed(2)).join();
    if (!nick.has(key)) nick.set(key, 0.7 + cr() * 0.45);
    const k = nick.get(key); cp.setX(i, cp.getX(i) * k); cp.setZ(i, cp.getZ(i) * k);
  }
  column.computeVertexNormals();
  add(many(column, veil(std({ map: TEX.strata(), flatShading: true }), { near: 27, far: 62, deep: 28, sink: 0.2, pale: 0.65, key: 'pillar' }), pillars), many(rock(107, 0), std({ flatShading: true }), turf, false));
  // きつね（着地した岩の向こう）
  const fox = new THREE.Group(), red = std({ color: '#c86428', flatShading: true }), white = std({ color: '#f4e8dc' });
  fox.add(new THREE.Mesh(at(rock(111, 1).scale(0.26, 0.34, 0.22), 0, 0.3, 0), red), new THREE.Mesh(at(rock(113, 1).scale(0.18, 0.16, 0.16), 0.08, 0.72, 0.04), red), new THREE.Mesh(at(new THREE.ConeGeometry(0.07, 0.2, 6).rotateZ(-Math.PI / 2), 0.3, 0.68, 0.04), white));
  for (const z of [-0.06, 0.13]) fox.add(new THREE.Mesh(at(new THREE.ConeGeometry(0.07, 0.2, 4), 0.05, 0.93, z), red));
  const tail = new THREE.Group(); tail.add(new THREE.Mesh(at(rock(115, 1).scale(0.42, 0.12, 0.13), -0.34, 0, 0), red), new THREE.Mesh(at(rock(117, 1).scale(0.13, 0.09, 0.1), -0.72, 0.02, 0), white)); tail.position.set(-0.12, 0.1, 0); fox.add(tail);
  const perch = new THREE.Mesh(rock(119, 1).scale(1, 1.6, 0.9), std({ color: '#806058', map: TEX.strata(), flatShading: true })); perch.position.set(-36, 8.7, -5.2); add(perch);
  fox.position.set(-36, 10, -5.2); add(fox);
  anim.push((t) => { tail.rotation.y = Math.sin(t * 2.2) * 0.45; });

  // 立つ人。玉が次の中間点に着くと、霧にまぎれて先へ移る
  const man = wanderer(); man.scale.setScalar(1.3); add(man);
  const seat = new THREE.Mesh(rock(121, 1).scale(0.85, 1.5, 0.75), craggy); add(seat);
  const seatColor = new THREE.Color();
  seat.material = veil(std({ map: TEX.strata(), flatShading: true }), { deep: 22, sink: 0.3, key: 'seat' });
  anim.push((t, w) => {
    const i = Math.min(SPOTS.length - 1, Math.max(0, w.checkIndex + 1)), [x, y, z] = SPOTS[i];
    man.position.set(x, y, z); man.scale.setScalar(i === SPOTS.length - 1 ? 2.6 : 1.3); man.rotation.y = Math.PI / 4 + Math.PI + Math.sin(t * 0.4) * 0.06;
    seat.visible = i < SPOTS.length - 1; seat.position.set(x, y - 1.35, z); seat.material.color.copy(seatColor.set(zoneColor(x, y, z)));
  });
  // 締めでは、人の足もとの玉が光る
  const feet = glow('#ffd890', window.Katamuki.RADIUS * 6, 0); feet.renderOrder = 19; add(feet);
  scenery.man = man; scenery.feet = feet; scenery.world = group;
  anim.push((t, w) => feet.position.copy(w.ball));
  // 明るい氷と頂では、玉を見失わないように暗いぼかしと淡い輪で囲む
  const R = window.Katamuki.RADIUS;
  const ringTex = canvasTex(256, (g, s) => {
    const k = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (const [at2, col] of [[0, 'rgba(20,14,44,0)'], [0.3, 'rgba(20,14,44,0)'], [0.42, 'rgba(20,14,44,.9)'], [0.66, 'rgba(20,14,44,.55)'], [0.74, 'rgba(255,236,190,.75)'], [0.8, 'rgba(20,14,44,.14)'], [1, 'rgba(20,14,44,0)']]) k.addColorStop(at2, col);
    g.fillStyle = k; g.fillRect(0, 0, s, s);
  });
  const halo = glow('#ffffff', R * 7, 0, false); halo.material.map = ringTex; halo.material.depthTest = false; halo.renderOrder = 20; fx(halo); add(halo);
  let shown = 0;
  anim.push((t, w) => {
    const want = inIce([w.ball.x, 0, w.ball.z]) || w.checkIndex >= 6 ? 1 : 0; shown += (want - shown) * 0.08;
    halo.position.copy(w.ball); halo.material.opacity = shown; halo.visible = shown > 0.02;
  });
  // 鳥の群れ
  const birds = [], wing = new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(-0.34, 0.12, -0.08), V3(-0.06, 0, -0.12), V3(0, 0, 0), V3(0.06, 0, -0.12), V3(0.34, 0.12, -0.08)]);
  wing.computeVertexNormals();
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(wing, new THREE.MeshBasicMaterial({ color: '#241c30', side: THREE.DoubleSide })); add(b); birds.push(b); }
  anim.push((t, w) => birds.forEach((b, i) => {
    const a = t * 0.16 + i * 0.13; b.position.set(w.ball.x - 7 + Math.cos(a) * 4 + (i % 3) * 0.6, w.ball.y + 2.6 + (i % 4) * 0.25, w.ball.z - 7 + Math.sin(a) * 4 + i * 0.3); b.rotation.y = -a; b.scale.y = Math.sin(t * 5 + i);
  }));

  // 頂: 霧が割れて、朝の光が差す
  const rays = [];
  for (let i = 0; i < 7; i++) {
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.2 + r() * 2, 26).translate(0, -13, 0), new THREE.MeshBasicMaterial({ map: TEX.ray(), color: '#ffd8a0', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
    m.position.set(-34.5 + i * 0.9, 27, -42 - i * 0.9); m.rotation.set(0, Math.PI / 4, (i - 3) * 0.22, 'YXZ'); add(m); rays.push(m);
  }
  let lit = 0;
  anim.push((t, w) => {
    lit += ((w.checkIndex >= 7 ? 1 : 0) - lit) * 0.02;
    rays.forEach((m, i) => { m.visible = lit > 0.02; m.material.opacity = lit * (w.done ? 0.85 : 0.55) * (0.7 + 0.3 * Math.sin(t * 0.7 + i * 1.9)); });
  });
  // 霧の割れ目に朝日の明かり
  const dawn = glow('#ffc878', 13, 0, true); dawn.position.set(-38, 9, -46); add(dawn);
  anim.push((t) => { dawn.visible = lit > 0.02; dawn.material.opacity = lit * (0.5 + 0.05 * Math.sin(t * 0.6)); });
  // 頂の岩と草
  const summit = [];
  for (let i = 0; i < 26; i++) { const x = -34 + r() * 11, z = -40.5 + r() * 17; const s = 0.3 + r() * 0.7; if (onPath(x, z, s * 0.5)) continue; const y = Math.min(12.4, maxTop(x, z, s) - s * 0.6); summit.push({ p: [x, y, z], s: [s, s * 1.2, s], e: [r() * 0.3, r() * 6, r() * 0.3], c: ['#645060', '#786068', '#524458'][i % 3] }); }
  if (summit.length) add(many(rock(123, 1), craggy, summit));
}

export default {
  ground: GROUND, dust: [-0.22, 0.3, '#eef2ff'], floor: FLOOR, trim: null, thick: 0.45,
  skirt: (w) => 0.7 + Math.abs(Math.sin(w.a[0] * 1.7 + w.a[2] * 2.3)) * 1.6,
  mat, side, mover, rails, check, goal, build, mood,
  sky: (g) => { painted = -1; g.drawImage(skyCanvas[0](), 0, 0); },
};
