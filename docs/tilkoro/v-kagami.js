// 面「太陽を鏡で呼ぶ谷」の見た目。鏡が起きた所だけ、青い雪の谷に金色の光と色が戻る。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng, shade } from 'tilkoro/scene.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// 全部の材質で共有する光だまり。xy=中心(x,z), z=半径, w=強さ
const NL = 44;
const U = {
  uPool: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
  uEdge: { value: new THREE.Vector4() },
  uCold: { value: C('#8fa9e6') },
  uInv: { value: new THREE.Matrix4() },
  // 窓と灯籠の明かり。xyz=位置, w=届く距離。点光源を使わず材質の中で足す
  uLamp: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 0.01)) },
  uLampK: { value: 1 },
  uSunDir: { value: V3(22, 24, -4).normalize() },
  uTrack: { value: null },
  uTime: { value: 0 },
  uFlow: { value: 0 },
  uStone: { value: 0 },
  uNight: { value: 0 },
};
const POOLS = [[16, 7.5, 9], [-0.5, 1, 8], [10, -6, 8.5], [9, 14, 46]];
// 足跡とそり跡を描く板が覆う範囲
const TRK = { x: -30, z: -40, w: 76, d: 80 };

const NOISE = `
float kHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float kNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(kHash(i), kHash(i + vec2(1, 0)), f.x), mix(kHash(i + vec2(0, 1)), kHash(i + vec2(1, 1)), f.x), f.y); }`;

// 川の中の岩 [z, 流れの中心からのずれ, 大きさ]
const RIVER_ROCKS = [[2.2, -0.3, 0.26], [4.4, 0.42, 0.2], [6.1, -0.1, 0.16], [8.3, 0.3, 0.3], [10.6, -0.45, 0.22], [13.1, 0.12, 0.24], [15.4, -0.34, 0.18], [17.2, 0.4, 0.26], [20.3, -0.18, 0.28], [23.6, 0.33, 0.2], [26.8, -0.38, 0.24], [30.2, 0.15, 0.22]];
// 冷たい姿(diffuseColor)と、光が届いた姿(kWarm)を面ごとに作る。kH は凹凸の高さ
const PART = {
  // 雪。解けると草地になり、残り雪は縁が盛り上がって、まわりの土がぬれる
  ground: `
  {
    // 面の向きで投影を混ぜる。xz だけだと斜面で模様が伸びる
    vec3 tn = vKN * vKN; tn *= tn; tn /= tn.x + tn.y + tn.z + 0.0001;
    #define N3(s, o) (kNoise(vKW.xz * (s) + (o)) * tn.y + kNoise(vKW.zy * (s) + (o)) * tn.x + kNoise(vKW.xy * (s) + (o)) * tn.z)
    float big = kNoise(vKW.xz * 0.16 + 3.0), mid = N3(0.9, 0.0);
    diffuseColor.rgb *= 0.93 + 0.09 * big;
    float track = 0.0;
    vec2 tu = (vKW.xz - vec2(${TRK.x}.0, ${TRK.z}.0)) / vec2(${TRK.w}.0, ${TRK.d}.0);
    vec4 tm = texture2D(uTrack, vec2(tu.x, 1.0 - tu.y));
    track = tm.r;
    float ripple = kNoise(vec2(dot(vKW.xz, vec2(0.8, 0.6)) * 4.2 + mid * 3.0, dot(vKW.xz, vec2(-0.6, 0.8)) * 1.1));
    kH = mid * 0.025 + ripple * 0.008 + N3(9.0, 0.0) * 0.008 - track * 0.15;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.46, 0.57, 0.84), track);
    // 草地
    float g1 = N3(0.45, 0.0), g2 = N3(1.7, 7.0), g3 = N3(7.0, 0.0);
    vec3 grass = mix(vec3(0.13, 0.25, 0.035), vec3(0.25, 0.36, 0.06), smoothstep(0.25, 0.75, g1 * 0.6 + g2 * 0.4));
    grass = mix(grass, vec3(0.36, 0.29, 0.09), smoothstep(0.62, 0.85, N3(0.8, 13.0)) * 0.7);
    float blade = N3(12.0, vec2(g2 * 3.0, g3 * 2.0));
    float tuft = smoothstep(0.52, 0.72, N3(3.6, 31.0));
    grass *= 0.74 + 0.3 * blade + 0.18 * g3;
    grass = mix(grass, grass * vec3(0.55, 0.72, 0.6), tuft * (1.0 - smoothstep(0.45, 0.7, blade)));
    grass += vec3(0.1, 0.13, 0.0) * tuft * smoothstep(0.62, 0.8, blade);
    vec2 fc = vKW.xz * 4.5, fi = floor(fc), fr = fract(fc) - 0.5;
    float fh = fract(sin(dot(fi, vec2(127.1, 311.7))) * 43758.5453), patchF = smoothstep(0.55, 0.7, N3(0.55, 41.0));
    float bloom = (1.0 - smoothstep(0.13, 0.2, length(fr - (vec2(fh, fract(fh * 17.0)) - 0.5) * 0.5))) * step(0.62, fract(fh * 7.0)) * patchF;
    grass = mix(grass, fract(fh * 31.0) < 0.45 ? vec3(0.95, 0.93, 0.85) : fract(fh * 31.0) < 0.75 ? vec3(0.98, 0.72, 0.05) : vec3(0.9, 0.28, 0.45), bloom);
    float s = N3(0.34, 21.0) * 0.62 + N3(1.05, 2.0) * 0.28 + N3(4.0, 0.0) * 0.1;
    float wet = smoothstep(0.5, 0.6, s), patchy = smoothstep(0.64, 0.655, s);
    grass = mix(grass, vec3(0.11, 0.07, 0.035) * (0.55 + blade * 0.9), wet * (1.0 - patchy));
    vec3 old = mix(vec3(0.55, 0.62, 0.74), vec3(0.93, 0.93, 0.95), smoothstep(0.65, 0.72, s)) * (0.93 + 0.1 * g3);
    kWarmIn = mix(grass, old, patchy);
    kHW = patchy * (0.09 + smoothstep(0.64, 0.76, s) * 0.14) + (1.0 - patchy) * (blade * 0.035 + g3 * 0.015);
    kRoughW = wet * (1.0 - patchy);
    // 急な面は岩。上の面の雪と草は、ふちから丸く垂れる
    float grit = kNoise(vKW.xz * 5.0 + vKW.y * 4.0);
    float steep = 1.0 - smoothstep(0.42, 0.62, vKN.y);
    float along = abs(vKN.x) > abs(vKN.z) ? vKW.z : vKW.x;
    // 太さのまちまちな地層と、ところどころの縦の割れ目
    float ly = vKW.y * 1.6 + kNoise(vec2(vKW.y * 1.7, 5.0)) * 2.2 + kNoise(vKW.xz * 0.35) * 1.6 + kNoise(vec2(along * 0.9, vKW.y)) * 0.9;
    // 高さ kH に段差があると法線が点線に飛ぶので、層の境目でつなぐ
    float li = floor(ly), lf = fract(ly), top = smoothstep(0.92, 1.0, lf);
    float lk = mix(fract(sin((li - 1.0) * 91.7 + 3.1) * 43758.5453), fract(sin(li * 91.7 + 3.1) * 43758.5453), smoothstep(0.0, 0.35, lf));
    float seam = max(1.0 - smoothstep(0.02, 0.1, lf), top) * (0.35 + 0.65 * smoothstep(0.35, 0.65, kNoise(vec2(along * 1.3, floor(ly + 0.5) * 3.1))));
    float vx = along * 0.9 + kNoise(vec2(along * 0.8, vKW.y * 1.4)) * 1.1;
    float cut = (1.0 - smoothstep(0.015, 0.06, abs(fract(vx) - 0.5))) * smoothstep(0.55, 0.68, kNoise(vec2(floor(vx) * 3.7, vKW.y * 0.8)));
    float sun = smoothstep(-0.75, 0.75, dot(vKN.xz, vec2(0.45, 0.9)) / max(length(vKN.xz), 0.001));
    float shade = (0.78 + 0.34 * lk + 0.18 * grit + kNoise(vec2(along * 2.3, vKW.y * 2.9)) * 0.22) * (1.0 - seam * 0.45) * (1.0 - cut * 0.5) * (1.0 + 0.3 * smoothstep(0.7, 0.88, lf) * (1.0 - top));
    vec3 rock = mix(vec3(0.045, 0.055, 0.13), vec3(0.2, 0.22, 0.36), sun) * shade;
    vec3 stone = mix(vec3(0.085, 0.055, 0.045), vec3(0.42, 0.3, 0.19), sun) * shade * mix(vec3(1.0), vec3(1.18, 0.86, 0.7), smoothstep(0.62, 0.7, lk));
    float drip = vLip - kNoise(vec2(along * 2.6, vKW.y * 1.6)) * 0.3 - kNoise(vec2(along * 7.0, 3.0)) * 0.1;
    float drape = (1.0 - smoothstep(0.01, 0.07, drip)) * steep;
    float foot = 0.0;
    vec3 coldCap = vec3(0.7, 0.78, 0.97) * (0.9 + 0.14 * grit);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(rock, coldCap, drape), steep);
    kWarmIn = mix(kWarmIn, mix(stone, mix(vec3(0.12, 0.23, 0.03), vec3(0.23, 0.33, 0.055), blade), drape), steep);
    // 細い線は色だけで描く。高さは数画素より広い起伏にする(細いと点線に光る)
    float groove = 1.0 - smoothstep(0.0, 0.35, min(lf, 1.0 - lf));
    float bump = lk * 0.03 + grit * 0.025 - groove * 0.02 + (1.0 - smoothstep(0.0, 0.25, drip)) * steep * 0.05;
    kH = mix(kH, bump, steep);
    kHW = mix(kHW, bump, steep);
    // 斜面の土のはげ
    float soil = smoothstep(0.6, 0.72, kNoise(vKW.xz * 1.15 + 77.0) + (grit - 0.5) * 0.25) * (1.0 - smoothstep(0.82, 0.96, vKN.y)) * smoothstep(0.6, 0.74, vKN.y) * (1.0 - steep);
    kWarmIn = mix(kWarmIn, mix(vec3(0.2, 0.11, 0.05), vec3(0.42, 0.27, 0.13), grit) * (0.75 + 0.5 * blade), soil);
    // 雪の風の筋、青いくぼみ、きらめき
    float open = (1.0 - steep) * (1.0 - track) * (0.3 + 0.7 * smoothstep(0.45, 0.75, vKN.y));
    // 大きくゆるい吹きだまりと、青い月影
    float drift = kNoise(vKW.xz * vec2(0.34, 0.5) + 91.0) * 0.75 + kNoise(vKW.xz * 1.1 + 13.0) * 0.25;
    float hollow = 1.0 - smoothstep(0.2, 0.75, drift);
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.09, 1.08, 1.05), vec3(0.72, 0.8, 0.97), hollow), open);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.52, 0.82), tm.g * (1.0 - steep));
    kWarmIn *= mix(vec3(1.0), vec3(0.55, 0.62, 0.72), tm.g * (1.0 - steep));
    vec2 sc = vKW.xz * 6.0, si = floor(sc);
    float sh = fract(sin(dot(si, vec2(41.3, 289.1))) * 43758.5453);
    diffuseColor.rgb += vec3(0.75, 0.85, 1.0) * step(0.93, sh) * (1.0 - smoothstep(0.12, 0.34, length(fract(sc) - 0.5))) * open;
    kH += drift * 0.22 * open;
    #undef N3
  }`,
  // 川。凍っている間は青い氷、解けると流れる水
  river: `
  {
    float off = vKW.x - (8.6 + sin(vKW.z * 0.23) * 1.6), d = abs(off);
    float n = kNoise(vKW.xz * 2.6), flow = vKW.z - uTime * 1.3;
    float sx = off * 7.0 + kNoise(vec2(off * 2.0, vKW.z * 0.6)) * 2.2;
    float streak = smoothstep(0.6, 0.8, kNoise(vec2(sx, flow * 0.75))) + smoothstep(0.68, 0.85, kNoise(vec2(sx * 2.1 + 5.0, flow * 1.5))) * 0.6;
    float foam = 0.0, wake = 0.0;
    ${RIVER_ROCKS.map(([z, o, k]) => `{ vec2 q = vec2(off - (${o.toFixed(2)}), vKW.z - ${z.toFixed(2)}); if (q.y > 0.0) q.y *= 0.4; float e = length(q) - ${k.toFixed(2)} + (n - 0.5) * 0.16; foam = max(foam, 1.0 - smoothstep(0.03, 0.17, e)); wake = max(wake, 1.0 - smoothstep(0.0, 0.4, e)); }`).join('\n    ')}
    float shallow = smoothstep(0.26, 0.66, d + (n - 0.5) * 0.3);
    vec2 pc = vec2(off, vKW.z) * 7.0, pi = floor(pc);
    float ph = fract(sin(dot(pi, vec2(127.1, 311.7))) * 43758.5453);
    float pebble = (1.0 - smoothstep(0.24, 0.44, length(fract(pc) - 0.5 + (vec2(fract(ph * 13.0), fract(ph * 7.0)) - 0.5) * 0.3))) * step(0.35, ph);
    float sky = smoothstep(0.42, 0.72, kNoise(vec2(off * 1.7 + 3.0, flow * 0.24)));
    float lap = smoothstep(0.56, 0.68, d + (kNoise(vec2(off * 3.0, flow * 3.0)) - 0.5) * 0.22);
    vec3 water = mix(vec3(0.008, 0.075, 0.17), vec3(0.09, 0.27, 0.27), shallow);
    water = mix(water, vec3(0.16, 0.14, 0.09) + ph * 0.3, pebble * shallow * 0.75);
    water = mix(water, vec3(0.3, 0.55, 0.85), sky * 0.55);
    water += vec3(0.3, 0.45, 0.55) * streak * (0.55 + wake);
    kWarmIn = mix(water, vec3(0.9, 0.95, 1.0), max(foam * (0.55 + 0.45 * kNoise(vec2(off * 14.0, flow * 9.0))), lap * 0.6));
    float crack = 1.0 - smoothstep(0.006, 0.028, abs(kNoise(vKW.xz * vec2(2.4, 1.1) + 17.0) - 0.5));
    vec3 ice = mix(vec3(0.07, 0.16, 0.42), vec3(0.3, 0.46, 0.76), kNoise(vec2(off * 2.2, vKW.z * 0.5)) * 0.65 + shallow * 0.35);
    ice += vec3(0.3, 0.36, 0.46) * (crack * 0.55 + smoothstep(0.62, 0.8, kNoise(vec2(off * 5.0, vKW.z * 0.45 + 8.0))) * 0.5);
    float drift = smoothstep(0.5, 0.66, d + (kNoise(vKW.xz * 1.6 + 4.0) - 0.5) * 0.45);
    diffuseColor.rgb = mix(ice, vec3(0.8, 0.86, 0.98), max(drift, foam * 0.5));
    kH = drift * 0.03 + n * 0.006;
    kHW = kNoise(vec2(sx * 0.6, flow * 2.3)) * 0.035 + foam * 0.03;
    kRoughW = 0.0;
  }`,
  // 岩肌。上を向いた所は雪をかぶる
  rock: `
  {
    float n1 = kNoise(vKW.xz * 2.3 + vKW.y * 1.7), n2 = kNoise(vec2(vKW.x - vKW.z, vKW.y * 2.0) * 3.6);
    float lay = fract(vKW.y * 2.4 + kNoise((vKW.xz + vKW.y) * 0.9) * 1.4);
    lay *= 1.0 - smoothstep(0.85, 1.0, lay);
    float cap = smoothstep(0.5, 0.68, vKN.y + (n2 - 0.5) * 0.4);
    float tone = 0.62 + n1 * 0.45 + n2 * 0.3 - (1.0 - smoothstep(0.0, 0.14, lay)) * 0.25;
    kWarmIn = mix(mix(diffuseColor.rgb, uThaw, uAmt) * tone, vec3(0.17, 0.27, 0.04) * (0.45 + n2 * 0.7 + kNoise(vKW.xz * 13.0 + vKW.y * 9.0) * 0.6), smoothstep(0.45, 0.85, vKN.y + (n1 - 0.5) * 1.2 + (n2 - 0.5) * 0.8));
    diffuseColor.rgb = mix(diffuseColor.rgb * tone, vec3(0.82, 0.87, 0.97) * (0.94 + n2 * 0.08), cap);
    kH = mix(n1 * 0.09 + n2 * 0.05 + lay * 0.04, n1 * 0.03, cap);
    kHW = n1 * 0.09 + n2 * 0.05 + lay * 0.04;
  }`,
  // もみの葉。解けても房の濃淡を残す
  needle: `
  kWarmIn = mix(diffuseColor.rgb, uThaw, uAmt) * clamp(dot(diffuseColor.rgb, vec3(2.8)), 0.45, 1.5);`,
  // 横に重ねた板壁
  board: `
  {
    float side = 1.0 - smoothstep(0.3, 0.6, abs(vKN.y));
    float row = vKW.y / 0.15, f = fract(row);
    float along = abs(vKN.x) > abs(vKN.z) ? vKW.z : vKW.x;
    float grain = kNoise(vec2(along * 3.0, floor(row) * 9.1)) * 0.5 + kNoise(vec2(along * 14.0, vKW.y * 60.0)) * 0.5;
    float t = mix(1.0, (0.45 + 0.55 * smoothstep(0.0, 0.22, f)) * (0.78 + grain * 0.44), side);
    diffuseColor.rgb *= t;
    kH = sqrt(max(f, 0.0)) * (1.0 - smoothstep(0.85, 1.0, f)) * 0.035 * side + grain * 0.006;
    kHW = kH;
  }`,
  // 雪の帽子。やわらかいむら
  cap: `
  {
    float n1 = kNoise(vKW.xz * 3.1 + vKW.y * 2.0);
    diffuseColor.rgb *= 0.94 + n1 * 0.08;
    kH = n1 * 0.045 + kNoise(vKW.xz * 11.0 + vKW.y * 7.0) * 0.008;
    kHW = kH;
  }`,
  // 屋根の雪。解けると所々に瓦が出る
  roof: `
  {
    float n1 = kNoise(vKW.xz * 3.1 + vKW.y * 2.0);
    diffuseColor.rgb *= 0.94 + n1 * 0.08;
    float melt = smoothstep(0.56, 0.6, kNoise(vKW.xz * 1.25 + vKW.y * 0.8 + 57.0) * 0.72 + kNoise(vKW.xz * 4.0 + vKW.y * 3.0) * 0.28) * smoothstep(0.25, 0.45, vKN.y);
    float row = vKW.y * 11.0, along = (vKW.x + vKW.z) * 7.0 + mod(floor(row), 2.0) * 0.5;
    float tile = (0.55 + 0.45 * smoothstep(0.0, 0.4, fract(row))) * (1.0 - 0.3 * (1.0 - smoothstep(0.02, 0.14, abs(fract(along) - 0.5))));
    vec3 clay = mix(vec3(0.36, 0.09, 0.05), vec3(0.11, 0.15, 0.24), step(0.55, kNoise(vKW.xz * 0.45 + 7.0))) * tile * (0.85 + n1 * 0.3);
    kWarmIn = mix(kWarmIn, clay, melt);
    kH = n1 * 0.045;
    kHW = mix(kH, fract(row) * (1.0 - smoothstep(0.85, 1.0, fract(row))) * 0.02 - 0.05, melt);
  }`,
  // ぬれた石畳の照りと足跡
  pave: `
  {
    float flatTop = step(0.8, vKN.y);
    float wet = smoothstep(0.5, 0.66, kNoise(vKW.xz * 0.9 + 31.0) * 0.7 + kNoise(vKW.xz * 3.0) * 0.3) * flatTop;
    kRoughW = wet;
    kWarmIn = mix(kWarmIn, kWarmIn * 0.5 + vec3(0.03, 0.07, 0.15), wet);
    vec2 g = vKW.xz * 2.4;
    g.x += mod(floor(g.y), 2.0) * 0.5;
    vec2 id = floor(g);
    float h = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5453), a = h * 6.28;
    vec2 f = mat2(cos(a), -sin(a), sin(a), cos(a)) * (fract(g) - 0.5 - (vec2(fract(h * 17.0), fract(h * 31.0)) - 0.5) * 0.35);
    float sole = (1.0 - smoothstep(0.75, 1.05, length((f - vec2(0.0, 0.07)) / vec2(0.11, 0.14)))) + (1.0 - smoothstep(0.75, 1.05, length((f + vec2(0.0, 0.15)) / vec2(0.08, 0.07))));
    kWarmIn *= 1.0 - min(sole, 1.0) * step(0.45, fract(h * 7.0)) * flatTop * vec3(0.5, 0.54, 0.5);
  }`,
  // 凍った滝。縦の筋と透け。解けると筋が流れる
  ice: `
  {
    float a = atan(vKW.x + 0.5, vKW.z - 0.9), y = vKW.y + uFlow;
    float st = kNoise(vec2(a * 17.0, y * 0.55)), thin = kNoise(vec2(a * 55.0, y * 1.6 + st * 2.0));
    vec3 col = mix(vec3(0.015, 0.11, 0.3), vec3(0.22, 0.55, 0.8), smoothstep(0.25, 0.75, st));
    col = mix(col, vec3(0.88, 0.96, 1.0), smoothstep(0.58, 0.82, thin) * 0.85 + smoothstep(0.7, 0.9, st) * 0.5);
    diffuseColor.rgb = col;
    diffuseColor.a = 0.74 + 0.26 * smoothstep(0.4, 0.7, st + thin * 0.3);
    kWarmIn = col * vec3(1.15, 1.12, 1.0);
    kH = st * 0.12 + thin * 0.035;
    kHW = kH;
  }`,
  // 森の精の肌。縦に裂けた樹皮と、上に積もるこけ
  moss: `
  {
    float a = atan(vKW.x - 7.2, vKW.z + 6.2);
    float bark = kNoise(vec2(a * 9.0, vKW.y * 1.4)), crack = smoothstep(0.55, 0.75, kNoise(vec2(a * 26.0 + bark * 3.0, vKW.y * 2.6)));
    float m1 = kNoise(vKW.xz * 2.6 + vKW.y * 1.9), m2 = kNoise(vKW.xz * 11.0 + vKW.y * 9.0);
    float moss = smoothstep(0.36, 0.52, vKN.y * 0.55 + m1 * 0.55);
    vec3 wood = mix(vec3(0.09, 0.055, 0.035), vec3(0.3, 0.2, 0.11), bark) * (1.0 - crack * 0.55);
    vec3 green = mix(vec3(0.055, 0.13, 0.025), vec3(0.28, 0.42, 0.07), m2 * 0.7 + m1 * 0.3);
    vec3 col = mix(wood, green, moss);
    col = mix(col, vec3(0.3, 0.29, 0.27) * (0.6 + bark * 0.5 + m2 * 0.3), uStone);
    diffuseColor.rgb = col;
    kWarmIn = col * vec3(1.2, 1.1, 0.9);
    kH = mix(bark * 0.07 - crack * 0.05, m2 * 0.06 + m1 * 0.05, moss);
    kHW = kH;
  }`,
};

// part: 面の材質の種類。どれも光だまりと明かりを受ける
function thaw(mat, to = null, amount = 0, glow = 0.09, part = null) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uThaw: { value: C(to || '#ffffff') }, uAmt: { value: amount }, uGlow: { value: glow } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv; varying vec3 vKW; varying vec3 vKN;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 kw = vec4(transformed, 1.0); vec3 kn = objectNormal;
      #ifdef USE_INSTANCING
      kw = instanceMatrix * kw; kn = mat3(instanceMatrix) * kn;
      #endif
      mat4 kq = uInv * modelMatrix;
      vKW = (kq * kw).xyz; vKN = normalize(mat3(kq) * kn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec4 uPool[4]; uniform vec4 uEdge; uniform vec3 uCold; uniform vec3 uThaw; uniform float uAmt; uniform float uGlow;
      uniform vec4 uLamp[${NL}]; uniform float uLampK; uniform vec3 uSunDir; uniform sampler2D uTrack; uniform float uTime; uniform float uFlow; uniform float uStone; uniform float uNight;
      varying vec3 vKW; varying vec3 vKN;` + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float kLit = 0.0, kRing = 0.0, kH = 0.0, kHW = 0.0, kRoughW = 0.0;
      for (int i = 0; i < 4; i++) {
        vec4 P = uPool[i];
        if (P.w <= 0.0) continue;
        float d = length(vKW.xz - P.xy) + sin(vKW.x * 2.3 + vKW.z * 1.1) * 0.22 + sin(vKW.z * 3.1 - vKW.x * 0.7) * 0.18;
        kLit = max(kLit, (1.0 - smoothstep(P.z - 0.5, P.z + 0.5, d)) * P.w);
        float e = i == 0 ? uEdge.x : i == 1 ? uEdge.y : i == 2 ? uEdge.z : uEdge.w;
        kRing = max(kRing, exp(-pow((d - P.z) * 1.7, 2.0)) * e);
      }
      vec3 kWarmIn = mix(diffuseColor.rgb, uThaw, uAmt);
      ${part ? PART[part] : ''}
      vec3 kRaw = mix(diffuseColor.rgb, kWarmIn, kLit);
      // 光の中でも、日に背を向けた面は青いまま
      float kFace = smoothstep(0.0, 0.8, dot(vKN, uSunDir));
      vec3 kWarm = kWarmIn * mix(vec3(0.62, 0.7, 1.02), vec3(1.18, 1.02, 0.76), kFace);
      diffuseColor.rgb = mix(diffuseColor.rgb * uCold, kWarm, kLit);
      kH = mix(kH, kHW, kLit);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.3, kRoughW * kLit);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(kH) * r1 + dFdy(kH) * r2));
      }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += kWarm * kLit * uGlow * kFace + vec3(1.0, 0.62, 0.14) * kRing * 1.6;
      {
        float sum = 0.0;
        for (int i = 0; i < ${NL}; i++) {
          vec3 d = uLamp[i].xyz - vKW; float q = 1.0 - dot(d, d) / (uLamp[i].w * uLamp[i].w);
          if (q > 0.0) sum += q * q * clamp(dot(vKN, normalize(d)) * 0.7 + 0.4, 0.0, 1.0);
        }
        totalEmissiveRadiance += (kRaw * 0.85 + 0.1) * vec3(1.0, 0.54, 0.09) * (1.0 - exp(-sum * 1.7)) * 1.45 * uLampK * (1.0 - kLit * 0.75);
      }`);
  };
  mat.customProgramCacheKey = () => 'kagami-' + (part || 'plain');
  return mat;
}

const std = (o) => new THREE.MeshStandardMaterial(o);
const M = new Map();
const flat = (color, rough = 0.8, to = null, amt = 0, metal = 0, part = null) => {
  const k = [color, rough, to, amt, metal, part].join();
  if (!M.has(k)) M.set(k, thaw(std({ color, roughness: rough, metalness: metal }), to, amt, 0.09, part));
  return M.get(k);
};
const roofSnow = () => flat('#eef3ff', 0.8, '#f6efd8', 0.5, 0, 'roof');
const capMat = () => flat('#eef3ff', 0.8, '#f6efd8', 0.5, 0, 'cap');
const rockMat = () => flat('#59628a', 0.92, '#a58e74', 0.65, 0, 'rock');
const boardMat = (color) => flat(color, 0.75, null, 0, 0, 'board');
const wood = () => flat('#8a5432', 0.7, null, 0, 0, 'board');
const darkwood = () => flat('#55341f', 0.75);
const red = () => flat('#b23a2e', 0.6);
const ochre = () => flat('#d79a34', 0.6);
const white = () => flat('#efe6d6', 0.7);
const slate = () => flat('#46506e', 0.8, '#6a5a4a', 0.5);
const gold = () => flat('#e8b44e', 0.2, null, 0, 0.92);
const glow = new THREE.MeshStandardMaterial({ color: '#3a2a10', emissive: C('#ffc264'), emissiveIntensity: 1.7 });

// 動かない部品は材質ごとに 1 つのメッシュにまとめる
class Bucket {
  constructor() { this.m = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(1, 1, 1)));
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(g);
  }
  into(group, cast = true) {
    for (const [mat, list] of this.m) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = cast && !mat.userData.noCast; m.receiveShadow = true; group.add(m);
    }
    this.m.clear();
  }
}
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const Cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
// 角ばった割れ岩
function shard(r, detail, seed, amp = 0.35) {
  const g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const m = mergeVertices(g), p = m.attributes.position, v = V3(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(1 + (hash(i, seed) - 0.5) * 2 * amp); p.setXYZ(i, v.x, v.y, v.z); }
  const out = m.toNonIndexed(); out.computeVertexNormals();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}
function lump(r, detail, seed, amp = 0.22) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = V3(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + amp * Math.sin(v.x * 7.3 / r + seed) * Math.sin(v.y * 5.9 / r + seed * 2) * Math.sin(v.z * 6.7 / r));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const m = mergeVertices(g);
  m.computeVertexNormals();
  const out = m.toNonIndexed();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

// ---- 模様 ----
const TEX = new Map();
const tx = (name, draw, rep = 1) => {
  if (!TEX.has(name)) { const t = canvasTex(512, (g, s) => draw(g, s, rng(name.length * 131 + 7))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); TEX.set(name, t); }
  return TEX.get(name);
};
function paveTex(g, s, r) {
  g.fillStyle = '#939db8'; g.fillRect(0, 0, s, s);
  const n = 5, c = s / n, P = [];
  for (let j = 0; j < n; j++) { P.push([]); for (let i = 0; i < n; i++) P[j].push([(r() - 0.5) * c * 0.38, (r() - 0.5) * c * 0.38]); }
  const at = (i, j) => { const o = P[(j + n) % n][(i + n) % n]; return [i * c + o[0], j * c + o[1]]; };
  for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    const mx = q.reduce((a, p) => a + p[0], 0) / 4, my = q.reduce((a, p) => a + p[1], 0) / 4;
    const v = 212 + rng((((i + n) % n) * 31 + ((j + n) % n)) * 7 + 3)() * 14;
    for (const [shrink, dy, l] of [[0.95, 3, 26], [0.93, 0, 0]]) {
      g.fillStyle = `rgb(${v - 8 + l},${v - 3 + l},${v + 12 + l})`; g.strokeStyle = g.fillStyle; g.lineWidth = 12; g.lineJoin = 'round';
      g.beginPath(); q.forEach(([x, y], k) => { const px = mx + (x - mx) * shrink * 0.94, py = my + (y - my) * shrink * 0.94 + dy - 2; if (k) g.lineTo(px, py); else g.moveTo(px, py); }); g.closePath(); g.fill(); g.stroke();
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = r() * s, y = r() * s, R = 14 + r() * r() * 50;
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
      if (x + dx < -R || x + dx > s + R || y + dy < -R || y + dy > s + R) continue;
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R);
      gr.addColorStop(0, 'rgba(242,246,255,.5)'); gr.addColorStop(1, 'rgba(242,246,255,0)'); g.fillStyle = gr; g.fillRect(x + dx - R, y + dy - R, R * 2, R * 2);
    }
  }
  for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.55 ? `rgba(255,255,255,${0.25 + r() * 0.6})` : `rgba(80,95,140,${0.1 + r() * 0.25})`; g.beginPath(); g.arc(r() * s, r() * s, 0.6 + r() * r() * 3, 0, 7); g.fill(); }
}
function plankTex(g, s, r) {
  const n = 6, c = s / n;
  for (let i = 0; i < n; i++) {
    const v = r() * 18;
    g.fillStyle = `hsl(${24 + r() * 8},46%,${42 + v}%)`; g.fillRect(i * c, 0, c - 5, s);
    g.fillStyle = 'rgba(60,28,8,.85)'; g.fillRect(i * c + c - 5, 0, 5, s);
    for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(70,34,10,${0.08 + r() * 0.16})`; g.fillRect(i * c + r() * c * 0.8, r() * s, 2 + r() * 3, 30 + r() * 120); }
    for (const y of [s * 0.12, s * 0.86]) { g.fillStyle = '#4a3018'; g.beginPath(); g.arc(i * c + c / 2, y, 5, 0, 7); g.fill(); }
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(240,246,255,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * s, r() * s, 0.8 + r() * r() * 4, 0, 7); g.fill(); }
}
function iceTex(g, s, r) {
  const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#dff3ff'); gr.addColorStop(0.5, '#8fc6ee'); gr.addColorStop(1, '#cfeaff'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 150; i++) { g.fillStyle = r() < 0.55 ? `rgba(255,255,255,${0.25 + r() * 0.6})` : `rgba(40,100,180,${0.15 + r() * 0.3})`; const x = r() * s, y = r() * s, h = 40 + r() * 200; for (const d of [0, -s]) g.fillRect(x, y + d, 2 + r() * 8, h); }
}
// 雪に残るそり跡と足跡。白いほど深い
function trackMap(walks, sleds, trees) {
  const t = canvasTex(2048, (g, s) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
    const px = (x) => (x - TRK.x) / TRK.w * s, pz = (z) => (z - TRK.z) / TRK.d * s, U1 = s / TRK.w;
    const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, 0, z)));
    g.filter = 'blur(2px)';
    for (const pts of sleds) {
      const c = curve(pts), n = Math.round(c.getLength() * 6);
      for (const e of [-0.28, 0.28]) {
        g.strokeStyle = '#d00'; g.lineWidth = 0.13 * U1; g.lineCap = 'round'; g.beginPath();
        for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), d = c.getTangentAt(i / n), x = px(p.x - d.z * e), z = pz(p.z + d.x * e); if (i) g.lineTo(x, z); else g.moveTo(x, z); }
        g.stroke();
      }
    }
    for (const pts of walks) {
      const c = curve(pts), n = Math.round(c.getLength() / 0.42);
      for (let i = 0; i <= n; i++) {
        const p = c.getPointAt(i / n), d = c.getTangentAt(i / n), e = i % 2 ? 0.16 : -0.16;
        g.fillStyle = '#f00'; g.beginPath(); g.ellipse(px(p.x - d.z * e), pz(p.z + d.x * e), 0.16 * U1, 0.095 * U1, Math.atan2(d.z, d.x), 0, 7); g.fill();
      }
    }
    // 緑の版は木の影。日と反対の側へのびる
    g.globalCompositeOperation = 'lighter'; g.filter = 'blur(5px)'; g.fillStyle = '#0c0';
    for (const q of trees) {
      g.beginPath(); g.ellipse(px(q.x - q.s * 0.7), pz(q.z + q.s * 0.13), q.s * 1.15 * U1, q.s * 0.58 * U1, -0.18, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  }, false);
  return t;
}
// 広場の石の太陽
function sunTex(g, s, r) {
  g.translate(s / 2, s / 2);
  for (let k = 4; k >= 1; k--) for (let i = 0; i < 8 * k; i++) {
    const a = i / (8 * k) * Math.PI * 2 + k * 0.3, r0 = s * 0.11 * k, r1 = r0 + s * 0.104, d = Math.PI * 2 / (8 * k);
    g.fillStyle = `hsl(${k % 2 ? 36 : 212},${k % 2 ? 40 : 22}%,${62 + r() * 18}%)`; g.beginPath(); g.arc(0, 0, r1 - 3, a, a + d - 0.03); g.arc(0, 0, r0, a + d - 0.03, a, true); g.fill();
  }
  g.fillStyle = '#e8b24a'; g.beginPath(); g.arc(0, 0, s * 0.1, 0, 7); g.fill();
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-14, -s * 0.1); g.lineTo(0, -s * 0.2); g.lineTo(14, -s * 0.1); g.fill(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
const pave = () => thaw(std({ map: tx('pave', paveTex, 0.5), roughness: 0.85, vertexColors: true }), '#d9a86a', 0.45, 0.09, 'pave');
const roundWindow = () => {
  const t = canvasTex(128, (g, s) => {
    const q = g.createRadialGradient(s * 0.45, s * 0.6, 4, s * 0.5, s * 0.55, s * 0.75); q.addColorStop(0, '#ffe9a8'); q.addColorStop(0.55, '#ffac3c'); q.addColorStop(1, '#8a3a10'); g.fillStyle = q; g.fillRect(0, 0, s, s);
    g.fillStyle = '#a02c28'; for (const [a, b] of [[0, 1], [s, -1]]) { g.beginPath(); g.moveTo(a, 0); g.lineTo(a + b * s * 0.42, 0); g.quadraticCurveTo(a + b * s * 0.14, s * 0.4, a + b * s * 0.2, s); g.lineTo(a, s); g.fill(); }
    g.fillStyle = '#3a1c0c'; g.fillRect(s / 2 - 4, 0, 8, s); g.fillRect(0, s * 0.42, s, 7);
  });
  return std({ color: '#1a1008', roughness: 0.2, emissive: C('#ffffff'), emissiveMap: t, emissiveIntensity: 1.25 });
};
const plank = (vc) => thaw(std({ map: tx('plank', plankTex, 1), roughness: 0.7, vertexColors: vc }), '#e9a45c', 0.3);

// ---- 時刻 ----
const SKY = [
  ['#1c3166', '#4a6aa8', '#b9c7e4'], // 冬の昼の青い影
  ['#2f3a78', '#a3668c', '#ffb37a'], // 尾根の夕焼け
  ['#060b24', '#122254', '#2e4c86'], // 星の夜
  ['#5aa0e8', '#bfe0f8', '#ffe9b8'], // 春のはじめの朝
];
const TIME = [
  { cold: '#b4d2f4', sun: '#cfe4ff', power: 1.55, env: 0.8, haze: '#a6c0e4', alp: 0, star: 0 },
  { cold: '#a8a4dc', sun: '#ffb184', power: 1.8, env: 0.7, haze: '#a98aa8', alp: 1, star: 0 },
  { cold: '#86a8e6', sun: '#c4d6ff', power: 1.7, env: 0.62, haze: '#34508c', alp: 0.05, star: 1 },
  { cold: '#e7e4f0', sun: '#ffe0a8', power: 3.0, env: 0.85, haze: '#dde6f4', alp: 0.25, star: 0 },
];
const ALP = { value: 0 }, ALPC = { value: C('#ff7a4a') };
function paintSky(g, W, H, cols, star) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  cols.forEach((c, i) => gr.addColorStop([0, 0.45, 0.85][i], c));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = rng(77);
  if (star > 0.02) for (let i = 0; i < 700; i++) { const q = r() < 0.04 ? 3.2 : 1.4; g.fillStyle = `rgba(255,250,230,${star * (0.35 + r() * 0.65)})`; g.beginPath(); g.arc(r() * W, r() * H * 0.9, q, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * W, H * (0.2 + r() * 0.55), 80 + r() * 240, 7 + r() * 16, 0, 0, 7); g.fill(); }
}

// ---- 地面 ----
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), a = smooth(x - i), b = smooth(z - j);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
// 地面は大きさの違う岩の区画の集まり。急な所は区画ごとに平らな棚と切り立った面になる
const GRID = { x: -30, z: -40, s: 1.14, nx: 67, nz: 70 };
const FLAT_SPOTS = [[4.6, -21.6], [13.6, -21.4], [20.2, -16], [8.8, -10.8], [21.8, -1.5], [-7.5, 8], [16.5, -10], [19, -20], [21, 3.4]];
function makeHeight(lv) {
  const pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, c.z + 0.5, Math.min(...c.h)]);
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 3) pts.push([s.pts[i][0], s.pts[i][2], s.pts[i][1]]);
  pts.push([4, -16, 12.25], [3, -16, 12.25], [5, -16, 12.25], [-2.8, -16, 12.25]);
  const stream = (z) => 8.6 + Math.sin(z * 0.23) * 1.6;
  const raw = (x, z) => {
    const u = x + z, v = x - z;
    let h = clamp((27 - u) * 0.25, -0.2, 9) + (noise(x * 0.21, z * 0.21) - 0.45) * 2.6 + (noise(x * 0.63, z * 0.63) - 0.5) * 0.35;
    // 風が寄せた吹きだまり
    h += Math.pow(0.5 + 0.5 * Math.sin(x * 0.75 + z * 0.42 + noise(x * 0.14, z * 0.14) * 6), 3) * 0.3 - 0.1;
    h += clamp((Math.abs(v - 5) - 21) * 0.62, 0, 11) * (0.7 + noise(x * 0.17, z * 0.17) * 0.8);
    let top = 1e9, hold = -1e9;
    for (const [px, pz, ph] of pts) {
      const d = Math.max(0, Math.hypot(px - x, pz - z) - 0.9);
      top = Math.min(top, ph - 0.5 + d * 1.15); hold = Math.max(hold, ph - 0.5 - d * 1.9);
    }
    h = Math.min(Math.max(h, hold), top);
    const d = Math.abs(x - stream(z));
    if (z > -1 && d < 2.4) h = Math.min(h, -0.3 + d * d * 0.35);
    return h;
  };
  const near = (x, z) => pts.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - z)), 1e9);
  // 手前の背の高い飾りが道を隠すかどうか
  const hides = (x, z, top) => pts.some(([px, pz, ph]) => {
    const along = (x - px + z - pz) / 2, side = Math.abs((x - z) - (px - pz));
    return along > 0 && along < 9 && side < 2.6 && top > ph + along * 0.85;
  });
  const { nx, nz, s: S } = GRID, W1 = nx + 1;
  const K = [], cells = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = GRID.x + i * S + (hash(i * 3.1, j * 1.7) - 0.5) * S * 0.66, z = GRID.z + j * S + (hash(i * 1.3 + 7, j * 4.9) - 0.5) * S * 0.66;
    K.push({ x, z, y: raw(x, z), top: -1e9, dx: 0, dz: 0, low: 1e9 });
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = [j * W1 + i, j * W1 + i + 1, (j + 1) * W1 + i + 1, (j + 1) * W1 + i];
    const x = k.reduce((m, n) => m + K[n].x / 4, 0), z = k.reduce((m, n) => m + K[n].z / 4, 0), y = raw(x, z);
    const ys = k.map((n) => K[n].y).concat(y);
    const rocky = Math.max(...ys) - Math.min(...ys) > 1.05 && !(z > -2 && Math.abs(x - stream(z)) < 1.35) && !FLAT_SPOTS.some(([a, b]) => Math.hypot(a - x, b - z) < 1.7);
    const c = { i, j, k, x, z, y, rocky, h: 0, tone: 0 };
    if (rocky) {
      // 隣とまとめて、大きさの違う岩にする
      const q = hash(i * 5.3, j * 2.9), mate = q < 0.36 && i ? cells[cells.length - 1] : q < 0.62 && j ? cells[cells.length - nx] : null;
      if (mate && mate.rocky && Math.abs(mate.h - y) < 0.9) { c.h = mate.h; c.tone = mate.tone; }
      else {
        const step = 1.05, warp = noise(x * 0.13, z * 0.13) * 1.6;
        c.h = clamp((Math.floor((y + warp) / step) + 0.5) * step - warp + (hash(i, j * 7.7) - 0.5) * 0.42, y - 0.75, z > -2 && Math.abs(x - stream(z)) < 2.6 ? y : y + 0.35);
        c.tone = hash(i * 9.1, j * 3.3);
      }
    }
    cells.push(c);
  }
  const heightOf = (c, n) => (c.rocky ? c.h : K[n].y);
  // 角は、いちばん低い区画の側へ下ほど張り出させて、面を少し寝かせる
  for (const c of cells) for (const n of c.k) {
    const p = K[n], y = heightOf(c, n);
    p.top = Math.max(p.top, y);
    if (y < p.low) { p.low = y; const d = Math.hypot(c.x - p.x, c.z - p.z) || 1; p.dx = (c.x - p.x) / d; p.dz = (c.z - p.z) / d; }
  }
  // 張り出しは高さに比例させる。折れると隣の面との間にすき間があく
  const corner = (n, y) => { const p = K[n], h = p.top - p.low, a = h > 0.3 ? (p.top - y) * Math.min(0.3 / h, 0.19) : 0; return [p.x + p.dx * a, y, p.z + p.dz * a]; };
  const inTri = (x, z, a, b, c) => {
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
    return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 ? u * a.y + v * b.y + (1 - u - v) * c.y : null;
  };
  const at = (x, z) => {
    const i0 = Math.floor((x - GRID.x) / S), j0 = Math.floor((z - GRID.z) / S);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const c = cells[j * nx + i], [a, b, d, e] = c.k.map((n) => K[n]);
      const h = inTri(x, z, a, b, d) ?? inTri(x, z, a, d, e);
      if (h !== null) return c.rocky ? c.h : h;
    }
    return raw(x, z);
  };
  return { at, raw, near, hides, stream, K, cells, corner, heightOf, foot: [] };
}

function terrain(H, group) {
  const { nx } = GRID, chunks = new Map();
  // 画面の外を描かないように、地面は区画に分ける
  let part;
  const chunk = (c) => { const k = Math.floor(c.i / 23) + ',' + Math.floor(c.j / 24); if (!chunks.has(k)) chunks.set(k, [[], [], [], []]); part = chunks.get(k); };
  const c0 = C('#fff'), snowAt = (x, y, z) => {
    c0.set('#eef2fd').lerp(C('#cfdaf4'), clamp((noise(x * 0.3, z * 0.3) - 0.45) * 1.6, 0, 1));
    if (y < 0.3) c0.lerp(C('#a9c2ee'), 0.5);
    return c0;
  };
  const push = (p, n, l, shade = 1) => {
    const c = snowAt(p[0], p[1], p[2]);
    const [pos, nor, col, lip] = part;
    pos.push(...p); nor.push(...n); col.push(c.r * shade, c.g * shade, c.b * shade); lip.push(l);
  };
  const slope = new Map();
  const smoothN = (p) => {
    const e = 0.55, k = p[0] + ',' + p[2];
    let n = slope.get(k);
    if (!n) { const x = H.raw(p[0] - e, p[2]) - H.raw(p[0] + e, p[2]), z = H.raw(p[0], p[2] - e) - H.raw(p[0], p[2] + e), l = Math.hypot(x, 2 * e, z); slope.set(k, n = [x / l, 2 * e / l, z / l]); }
    return n;
  };
  const faceN = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
    return l < 1e-6 ? null : [x / l, y / l, z / l];
  };
  for (const c of H.cells) {
    chunk(c);
    const q = c.k.map((n) => H.corner(n, H.heightOf(c, n)));
    for (const t of [[0, 2, 1], [0, 3, 2]]) for (const i of t) push(q[i], c.rocky ? [0, 1, 0] : smoothN(q[i]), 9, c.rocky ? 0.93 + c.tone * 0.12 : 1);
  }
  // 区画の境の段差を、切り立った面でふさぐ
  const wall = (A, B, n0, n1) => {
    const a0 = H.heightOf(A, n0), a1 = H.heightOf(A, n1), b0 = H.heightOf(B, n0), b1 = H.heightOf(B, n1);
    if (Math.abs(a0 - b0) < 0.02 && Math.abs(a1 - b1) < 0.02) return;
    chunk(A);
    const up = a0 + a1 > b0 + b1, hi = up ? A : B, lo = up ? B : A;
    const t0 = Math.max(a0, b0), t1 = Math.max(a1, b1), l0 = Math.min(a0, b0), l1 = Math.min(a1, b1);
    const v = [H.corner(n0, t0), H.corner(n1, t1), H.corner(n1, l1), H.corner(n0, l0)], top = [t0, t1, t1, t0], low = [l0, l1];
    const dx = lo.x - hi.x, dz = lo.z - hi.z, tone = 0.82 + hi.tone * 0.36;
    for (const t of [[0, 1, 2], [0, 2, 3]]) {
      let [i, j, k] = t, n = faceN(v[i], v[j], v[k]);
      if (!n) continue;
      if (n[0] * dx + n[2] * dz < 0) { [j, k] = [k, j]; n = n.map((x) => -x); }
      for (const m of [i, j, k]) push(v[m], n, top[m] - v[m][1], tone * (m > 1 ? 0.62 : 1.06));
    }
    const drop = (t0 - l0 + t1 - l1) / 2, key = hash(hi.i * 3.7 + lo.i, hi.j * 5.1 + lo.j);
    if (drop > 0.8 && key < 0.24) { const d = Math.hypot(dx, dz), f = 0.45 + key; H.foot.push([(v[0][0] + v[1][0]) / 2 + dx / d * f, (low[0] + low[1]) / 2, (v[0][2] + v[1][2]) / 2 + dz / d * f, 0.14 + key * 0.9]); }
  };
  for (const c of H.cells) {
    if (c.i < nx - 1) wall(c, H.cells[c.j * nx + c.i + 1], c.k[1], c.k[2]);
    if (c.j < GRID.nz - 1) wall(c, H.cells[(c.j + 1) * nx + c.i], c.k[3], c.k[2]);
  }
  const mat = thaw(std({ vertexColors: true, roughness: 0.88 }), '#86ad3e', 0.72, 0.05, 'ground'), base = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    base(s);
    s.vertexShader = 'attribute float aLip; varying float vLip;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvLip = aLip;');
    s.fragmentShader = 'varying float vLip;\n' + s.fragmentShader;
  };
  for (const lists of chunks.values()) {
    const g = new THREE.BufferGeometry();
    ['position', 'normal', 'color', 'aLip'].forEach((name, i) => g.setAttribute(name, new THREE.Float32BufferAttribute(lists[i], i < 3 ? 3 : 1)));
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; group.add(m);
  }
}

// ---- 家と木 ----
// 屋根の断面を棟の向きに押し出す。half=軒までの出、rise=棟の高さ
function roofSlab(half, rise, thick, len, round, seg = 2) {
  const s = new THREE.Shape();
  s.moveTo(-half, 0);
  s.quadraticCurveTo(-half * 0.55, rise * 0.5 - round * 0.3, -round, rise - round * 0.6);
  s.quadraticCurveTo(0, rise + round * 0.5, round, rise - round * 0.6);
  s.quadraticCurveTo(half * 0.55, rise * 0.5 - round * 0.3, half, 0);
  s.quadraticCurveTo(half + round * 1.3, thick * 0.5, half - round * 0.3, thick);
  s.quadraticCurveTo(half * 0.5, rise * 0.55 + thick + round * 0.5, round, rise + thick - round * 0.3);
  s.quadraticCurveTo(0, rise + thick + round * 0.6, -round, rise + thick - round * 0.3);
  s.quadraticCurveTo(-half * 0.5, rise * 0.55 + thick + round * 0.5, -half + round * 0.3, thick);
  s.quadraticCurveTo(-half - round * 1.3, thick * 0.5, -half, 0);
  const b = Math.min(0.06, thick * 0.35);
  const g = new THREE.ExtrudeGeometry(s, { depth: len - b * 2, curveSegments: seg + 1, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.6, bevelSegments: seg });
  g.translate(0, 0, -(len - b * 2) / 2); g.rotateY(Math.PI / 2);
  return toCreasedNormals(g, 1.0);
}

// D は影を落とさない細部
function house(B, D, out, x, y, z, ry, kind, r) {
  const v = kind % 4;
  const w = [1.65, 1.3, 2.15, 1.5][v] + r() * 0.25, d = [1.2, 1.15, 1.1, 1.25][v], h = [1.0, 1.62, 0.82, 1.12][v] + r() * 0.18;
  const rise = [0.7, 0.85, 0.52, 0.62][v], c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const put = (bk, mat, geo, lx, ly, lz, extra = 0, rz = 0) => { const [px, pz] = at(lx, lz); bk.add(mat, geo, px, y + ly, pz, ry + extra, rz); };
  const body = boardMat(['#b4432f', '#d0913a', '#8a5a3a', '#4f7286', '#e2d4bc', '#7d8a4e'][(kind + Math.floor(r() * 3)) % 6]);
  const trim = flat('#f1ead8', 0.6), stoneM = rockMat(), board = wood();
  // 石の土台と壁
  put(B, stoneM, Box(w + 0.12, 0.8, d + 0.12), 0, -0.26, 0);
  put(B, body, Box(w, h, d), 0, h / 2 + 0.12, 0);
  const top = h + 0.12;
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  const gable = new THREE.ExtrudeGeometry(tri, { depth: w, bevelEnabled: false }); gable.translate(0, 0, -w / 2);
  put(B, body, gable, 0, top, 0, Math.PI / 2);
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) put(D, darkwood(), Box(0.11, h, 0.11), ex * w / 2, h / 2 + 0.12, ez * d / 2);
  // 屋根。板の上に厚い雪
  const half = d / 2 + 0.26, k = rise / (d / 2), eave = top - 0.26 * k;
  put(B, darkwood(), roofSlab(half, half * k, 0.09, w + 0.36, 0.02, 1), 0, eave, 0);
  // 雪の厚み、ふちの丸み、つららは家ごとに違う
  const deep = hash(x, z), soft = hash(z + 3, x);
  put(B, roofSnow(), roofSlab(half - 0.02, half * k, 0.1 + deep * 0.22 + r() * 0.03, w + 0.22 + soft * 0.14, 0.07 + soft * 0.13), 0, eave + 0.08, 0);
  for (let i = 0; i < 16; i++) {
    const e = i % 2 ? 1 : -1, lx = -w / 2 - 0.1 + r() * (w + 0.2), [px, pz] = at(lx, e * (half + 0.02));
    const long = (0.1 + r() * r() * 0.34) * (0.5 + soft * 1.3);
    if (i < 3 + deep * 14) out.ice.push([px, y + eave + 0.02, pz, long]);
  }
  // 窓。奥のガラスを枠と窓台が囲む
  const windowAt = (lx, ly, e, shut) => {
    const zf = e * d / 2, ww = 0.3, wh = 0.34;
    put(D, out.glass, new THREE.PlaneGeometry(ww, wh), lx, ly, zf + e * 0.012, e > 0 ? 0 : Math.PI);
    for (const q of [-1, 1]) {
      put(D, trim, Box(0.055, wh + 0.1, 0.09), lx + q * (ww / 2 + 0.02), ly, zf + e * 0.035);
      put(D, trim, Box(ww + 0.1, 0.05, 0.09), lx, ly + q * (wh / 2 + 0.02), zf + e * 0.035);
      if (shut) put(D, shut, Box(0.13, wh + 0.04, 0.035), lx + q * (ww / 2 + 0.12), ly, zf + e * 0.02);
    }
    put(D, trim, Box(ww + 0.2, 0.05, 0.16), lx, ly - wh / 2 - 0.07, zf + e * 0.07);
    put(D, capMat(), Box(ww + 0.14, 0.05, 0.13), lx, ly - wh / 2 - 0.025, zf + e * 0.08);
  };
  const shut = [flat('#2f5a50', 0.6), flat('#8a2f26', 0.6), flat('#2f4a7a', 0.6), null][(kind + 1) % 4];
  const doorX = v === 2 ? -w * 0.22 : v === 1 ? -w * 0.2 : 0;
  for (const e of [-1, 1]) {
    const xs = v === 2 ? [0.08, 0.34] : v === 1 ? [0.2] : [-0.3, 0.3];
    for (const f of xs) if (e < 0 || Math.abs(f * w - doorX) > 0.35) windowAt(f * w, 0.66, e, shut);
    if (v === 1) for (const f of [-0.22, 0.22]) windowAt(f * w, 1.32, e, shut);
  }
  // 妻の丸窓
  for (const e of [-1, 1]) {
    put(D, out.glass, new THREE.CircleGeometry(0.13, 12), e * (w / 2 + 0.012), top + rise * 0.3, 0, e * Math.PI / 2);
    put(D, trim, new THREE.TorusGeometry(0.15, 0.035, 3, 10), e * (w / 2 + 0.02), top + rise * 0.3, 0, Math.PI / 2);
  }
  // 扉と踏み段と小さな庇
  put(D, darkwood(), Box(0.36, 0.62, 0.05), doorX, 0.43, d / 2 + 0.015);
  for (const q of [-1, 1]) put(D, trim, Box(0.06, 0.68, 0.09), doorX + q * 0.21, 0.46, d / 2 + 0.035);
  put(D, trim, Box(0.5, 0.06, 0.1), doorX, 0.8, d / 2 + 0.035);
  put(D, gold(), new THREE.SphereGeometry(0.035, 6, 4), doorX + 0.1, 0.42, d / 2 + 0.06);
  put(D, stoneM, Box(0.56, 0.14, 0.3), doorX, 0.11, d / 2 + 0.16);
  if (v === 3 || v === 0) {
    put(B, board, Box(0.74, 0.06, 0.46), doorX, 0.92, d / 2 + 0.2);
    put(D, capMat(), mound(0.16).scale(2.4, 0.65, 1.5), doorX, 0.99, d / 2 + 0.2);
    for (const q of [-1, 1]) put(D, board, Box(0.06, 0.8, 0.06), doorX + q * 0.32, 0.5, d / 2 + 0.38);
  }
  // 物置の下屋と薪
  if (v === 2) {
    put(B, board, Box(0.66, 0.6, d * 0.82), w / 2 + 0.33, 0.4, 0);
    const roof = Box(0.86, 0.07, d * 0.98); roof.rotateZ(-0.34); put(B, darkwood(), roof, w / 2 + 0.36, 0.8, 0);
    const snow = Box(0.82, 0.13, d * 0.94); snow.rotateZ(-0.34); put(B, capMat(), snow, w / 2 + 0.39, 0.89, 0);
  }
  for (let i = 0; i < 9; i++) if (v === 0 || v === 3) {
    const row = i < 4 ? 0 : i < 7 ? 1 : 2, col = i - [0, 4, 7][row];
    put(D, darkwood(), Cyl(0.075, 0.075, 0.34, 7).rotateX(Math.PI / 2), w / 2 - 0.12 - col * 0.15 - row * 0.075, 0.17 + row * 0.13, d / 2 + 0.2);
  }
  // 煙突と壁ぎわの雪
  const cx = w * 0.27, cy = top + rise * 0.75;
  put(B, stoneM, Box(0.24, 0.66, 0.24), cx, cy, -0.16); put(D, darkwood(), Box(0.3, 0.07, 0.3), cx, cy + 0.34, -0.16); put(D, capMat(), mound(0.15).scale(1.15, 0.6, 1.15), cx, cy + 0.42, -0.16);
  { const [px, pz] = at(cx, -0.16); out.smoke.push([px, y + cy + 0.5, pz]); }
  for (let i = 0; i < 4; i++) {
    const e = i % 2 ? 1 : -1, lx = i < 2 ? (i ? 0.5 : -0.5) * w : (r() - 0.5) * w * 0.4, lz = i < 2 ? e * d * 0.5 : -d / 2 - 0.1;
    put(D, capMat(), mound(0.2 + r() * 0.14).scale(1.5, 0.6, 1.2), lx, 0.02, lz, r() * 3);
  }
}

// 雪の小山。下が少しだけ回り込む半球
const mound = (R) => new THREE.SphereGeometry(R, 6, 3, 0, Math.PI * 2, 0, Math.PI * 0.62);
const needleTex = () => canvasTex(256, (g, s) => {
  const r = rng(61); g.fillStyle = '#9aa6a0'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) {
    const a = r() * 7, q = Math.sqrt(r()) * s * 0.55, x = s / 2 + Math.cos(a) * q, y = s / 2 + Math.sin(a) * q, l = 6 + r() * 14, b = a + (r() < 0.5 ? 0.6 : -0.6), v = r() < 0.5 ? 40 + r() * 70 : 190 + r() * 65;
    g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke();
  }
});
// もみの枝の1段。房ごとの枝が垂れ、green は付け根が暗い。snow は枝先の雪
function tier(rad, h, y, n, seed, droop, fine) {
  const pos = [], uv = [], col = [], idx = [], snow = [], sidx = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + seed, k = 0.74 + hash(i, seed) * 0.46, R = rad * k, w = Math.PI / n * 1.3;
    const P = (q, da, py) => [Math.cos(a + da) * R * q, py, Math.sin(a + da) * R * q];
    // 中心から扇に張る。付け根、左の房先、切れ込み、枝先、切れ込み、右の房先
    const rim = [[0, 0, y + h], [0.86, -w, y - droop * 0.6], [0.66, -w * 0.4, y], [1.12, 0, y - droop * (0.5 + hash(i, 9) * 0.8)], [0.66, w * 0.4, y], [0.86, w, y - droop * 0.6]];
    if (!fine) rim.splice(4, 1), rim.splice(2, 1);
    const b = pos.length / 3, m = rim.length;
    pos.push(...P(0.55, 0, y + h * 0.34)); col.push(0.82, 0.82, 0.82); uv.push(0.5 + Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2);
    rim.forEach(([q, da, py], j) => {
      const c = j ? 0.95 + q * 0.3 : 0.45;
      pos.push(...P(q, da, py)); col.push(c, c, c); uv.push(0.5 + Math.cos(a + da) * q * 0.45, 0.5 + Math.sin(a + da) * q * 0.45);
    });
    for (let j = 0; j < m; j++) idx.push(b, b + 1 + (j + 1) % m, b + 1 + j);
    if (!fine || hash(i, seed + 3) < 0.2) continue;
    // 枝先の雪。丸い房
    const sb = snow.length / 3, lift = h * 0.1, mid = 0.7, rr = 0.2 + hash(i, seed + 5) * 0.1, ww = w * (0.34 + hash(i, seed + 7) * 0.24);
    const sy = (q) => y + h * (0.72 - q * 0.68) - droop * Math.max(0, q - 0.6) + lift;
    const ring = [[1, 0], [0.45, 0.9], [-0.55, 0.85], [-1, 0], [-0.55, -0.85], [0.45, -0.9]];
    snow.push(...P(mid, 0, sy(mid) + lift * 1.7));
    ring.forEach(([u, v], j) => { const q = 0.6 + hash(i * 7 + j, seed) * 0.8; snow.push(...P(mid + u * rr * q, v * ww * q, sy(mid + u * rr * q) - lift * 0.3)); });
    for (let j = 0; j < ring.length; j++) sidx.push(sb, sb + 1 + (j + 1) % ring.length, sb + 1 + j);
  }
  if (!fine) {
    const sb = snow.length / 3, m = n;
    snow.push(0, y + h * 1.1, 0);
    for (const [q, up] of [[0.4, 0.86], [0.64, 0.4]]) for (let j = 0; j < m; j++) {
      const a = j / m * Math.PI * 2 + seed, R = rad * q * (0.92 + hash(j, seed) * 0.16);
      snow.push(Math.cos(a) * R, y + h * up - droop * q * 0.3, Math.sin(a) * R);
    }
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m, p = sb + 1 + j, q = sb + 1 + k, u = p + m, v = q + m;
      sidx.push(sb, q, p, p, q, v, p, v, u);
    }
  }
  const make = (p, ix, extra) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(extra ? uv : new Array(p.length / 3 * 2).fill(0), 2));
    if (extra) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ix); g.computeVertexNormals();
    return g;
  };
  return [make(pos, idx, true), make(snow, sidx, false)];
}
function firGeo(tiers, n, fine) {
  const green = [], snow = [];
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1), [g, s] = tier(0.82 - f * 0.55, 0.46 - f * 0.08, 0.4 + f * 1.34, n - Math.round(f * 2), i * 2.3, 0.16 - f * 0.07, fine);
    green.push(g); snow.push(s);
  }
  return [mergeGeometries(green), mergeGeometries(snow)];
}

function forest(H, group, r) {
  const trunk = Cyl(0.08, 0.13, 0.6, 5); trunk.translate(0, 0.28, 0);
  const spots = [];
  for (let tries = 0; spots.length < 210 && tries < 9000; tries++) {
    // 林は塊で生える
    const x = -28 + r() * 70, z = -38 + r() * 72;
    if (noise(x * 0.16 + 9, z * 0.16) < 0.5) continue;
    const s = 0.55 + r() * 0.75, y = H.at(x, z);
    if (H.near(x, z) < 2.1 || (x > 6 && x < 24 && z > 9 && z < 28) || (z > -1 && Math.abs(x - H.stream(z)) < 2.2) || H.hides(x, z, y + 2.2 * s)) continue;
    if (spots.some((q) => Math.hypot(q.x - x, q.z - z) < 0.85)) continue;
    spots.push({ x, y, z, s, near: H.near(x, z) < 4 });
  }
  H.trees = spots;
  const o = new THREE.Object3D(), c = C('#fff');
  const leaf = thaw(std({ color: '#4a8276', map: needleTex(), vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), '#4d9a38', 0.8, 0.09, 'needle');
  for (const near of [true, false]) {
    const list = spots.filter((q) => q.near === near), [green, snow] = near ? firGeo(5, 9, true) : firGeo(3, 7, false);
    for (const [geo, mat, tint] of [[trunk, darkwood(), false], [green, leaf, true], [snow, capMat(), false]]) {
      if (!near && geo === trunk) continue;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((q, i) => {
        o.position.set(q.x, q.y - 0.1, q.z); o.scale.set(q.s, q.s * (0.9 + hash(i, 7) * 0.35), q.s); o.rotation.y = i * 2.4; o.updateMatrix(); im.setMatrixAt(i, o.matrix);
        if (tint) im.setColorAt(i, c.setHSL(0, 0, 0.75 + hash(i, 3) * 0.5));
      });
      im.castShadow = near && tint; im.receiveShadow = near; group.add(im);
    }
  }
}

// 遠い山。稜線だけ夕焼けに染まる
function mountains(group, r) {
  const mat = std({ vertexColors: true, roughness: 0.95, flatShading: true });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uAlp: ALP, uAlpC: ALPC, uCold: U.uCold });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = color.g * step(0.0, position.y) * smoothstep(5.0, 14.0, position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAlp; uniform vec3 uAlpC; uniform vec3 uCold; varying float vH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uCold;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uAlpC * vH * uAlp * 0.75;');
  };
  const list = [];
  // 尾根と谷のある山並み。長い向きは谷を囲む輪に沿う
  const peak = (x, z, rad, h) => {
    const L = rad * 1.7, g = new THREE.PlaneGeometry(2 * L, 2 * rad, 18, 9).rotateX(-Math.PI / 2), p = g.attributes.position;
    const col = new Float32Array(p.count * 3), c = C('#fff'), seed = r() * 30, yaw = Math.atan2(x - 6, z + 4);
    const tops = [[(r() - 0.5) * rad * 0.4, (r() - 0.5) * rad * 0.3, rad, h], [-rad * (0.7 + r() * 0.2), (r() - 0.5) * rad * 0.4, rad * 0.75, h * (0.55 + r() * 0.3)], [rad * (0.7 + r() * 0.2), (r() - 0.5) * rad * 0.4, rad * 0.75, h * (0.5 + r() * 0.35)]];
    const ridged = (u, v) => 1 - Math.abs(noise(u, v) * 2 - 1);
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), pz = p.getZ(i), wx = px + (noise(px * 0.3 + seed, pz * 0.3) - 0.5) * 3, wz = pz + (noise(px * 0.3, pz * 0.3 + seed) - 0.5) * 3;
      let y = 0, gully = 0.5;
      for (const [tx, tz, tr, th] of tops) {
        const dx = wx - tx, dz = wz - tz, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) / tr;
        const spur = Math.abs(Math.sin(a * 2.5 + seed + tx + noise(dx * 0.35, dz * 0.35) * 2.6));
        const v = th * Math.pow(Math.max(0, 1 - d * (1.42 - spur * 0.7)), 1.3);
        if (v > y) { y = v; gully = spur; }
      }
      const rough = ridged(wx * 0.42 + seed, wz * 0.42);
      y += (rough - 0.6) * h * 0.42 * Math.min(1, y / h * 3) - 1.5;
      p.setY(i, y);
      const t = y / h, snowy = smooth(clamp((t + (noise(px * 0.8 + seed, pz * 0.8) - 0.5) * 0.45 + (0.55 - gully) * 0.5 - 0.3) * 4, 0, 1));
      c.set('#46507a').lerp(C('#e6ecfb'), Math.max(snowy, smooth((noise(px * 0.55, pz * 1.3 + seed) - 0.55) * 6))).multiplyScalar(0.62 + 0.42 * gully + 0.2 * rough).lerp(C('#7d8cc4'), clamp(1 - t * 3, 0, 1) * 0.45);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.computeVertexNormals();
    // 尾根の片側を明るく、反対側を暗くする
    const nm = g.attributes.normal, lx = Math.cos(yaw + 0.9), lz = Math.sin(yaw + 0.9);
    for (let i = 0; i < p.count; i++) {
      const lit = clamp((nm.getX(i) * lx + nm.getZ(i) * lz) * 1.5 + 0.5, 0, 1), k = 0.55 + 0.65 * lit;
      col[i * 3] *= k * 0.96; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k * (1.12 - lit * 0.12);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.rotateY(yaw); g.translate(x, -0.5, z); g.deleteAttribute('uv'); list.push(g);
  };
  for (let i = 0; i < 17; i++) {
    const a = Math.PI * (0.62 + i / 16 * 1.26) + r() * 0.1, d = 36 + r() * 12;
    peak(6 + Math.cos(a) * d, -4 + Math.sin(a) * d, 8 + r() * 7, 11 + r() * 12);
  }
  for (const [x, z, a, h] of [[-27, -3, 9, 14], [-8, -31, 9, 15], [42, -14, 9, 13], [-22, 24, 10, 12], [36, -32, 12, 18]]) peak(x, z, a, h);
  const m = new THREE.Mesh(mergeGeometries(list), mat); group.add(m);
}

const SOFT = () => canvasTex(128, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
const additive = (o) => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }, o));

// ---- 鏡と光の帯 ----
const MIRROR = [V3(18.6, 5.7, 1.4), V3(2.3, 8.45, -4.3), V3(14, 9.95, -2.2), V3(-2.6, 14.6, -16)];
const SUN = V3(30, 24, -24);
const RINGS = [[16.5, 2.6, 3.5, 1.3], [0.7, -3, 6.25, 1.4], [12.5, -3, 7.75, 1.3], [-0.4, -16, 12.25, 1.2]];

// 通り道に沿った帯。along=0 が根元。progress まで伸びる
function beamAlong(curve, width, seg = 40) {
  const pos = [], tan = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = curve.getPoint(t), d = curve.getTangent(t);
    for (const e of [0, 1]) { pos.push(p.x, p.y, p.z); tan.push(d.x, d.y, d.z); uv.push(t, e); }
    if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { p: { value: 0 }, t: { value: 0 }, k: { value: 1 }, w: { value: width * 1.25 } },
    vertexShader: `attribute vec3 aTan; uniform float w; varying vec2 vUv;
    void main(){
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec3 side = normalize(cross(mat3(modelViewMatrix) * aTan, -mv.xyz));
      mv.xyz += side * (uv.y - 0.5) * w;
      gl_Position = projectionMatrix * mv;
    }`,
    fragmentShader: `uniform float p, t, k; varying vec2 vUv;
    void main(){
      if (vUv.x > p) discard;
      float e = abs(vUv.y - 0.5) * 2.0;
      float core = exp(-e * e * 38.0), body = exp(-e * e * 8.0), halo = pow(max(1.0 - e, 0.0), 2.4);
      float flow = 0.85 + 0.15 * sin(vUv.x * 46.0 - t * 5.0);
      float head = exp(-pow((p - vUv.x) * 26.0, 2.0)) * step(p, 0.999);
      vec3 c = vec3(1.0, 0.55, 0.1) * halo * 0.4 * flow + vec3(1.0, 0.72, 0.26) * body * 0.45 * flow + vec3(1.0, 0.95, 0.78) * core * 0.85 + vec3(1.0, 0.85, 0.5) * head * halo;
      c *= smoothstep(0.0, 0.03, vUv.x);
      gl_FragColor = vec4(c * k, 1.0);
    }`,
  });
  const m = new THREE.Mesh(g, mat); m.userData.fx = true; m.frustumCulled = false; m.visible = false; m.curve = curve;
  return m;
}
const line = (a, b) => new THREE.LineCurve3(a, b);

let G = null;

const valleyPic = () => canvasTex(512, (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#23386e'); gr.addColorStop(0.55, '#8fa4d8'); gr.addColorStop(1, '#e9f0ff'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const r = rng(4);
    for (const [y, c] of [[0.42, '#6e7db0'], [0.56, '#4a598c']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, s); for (let x = 0; x <= s; x += 64) g.lineTo(x, s * (y - r() * 0.16)); g.lineTo(s, s); g.fill(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,250,230,.9)'; g.beginPath(); g.arc(r() * s, r() * s * 0.3, 0.8 + r() * 1.8, 0, 7); g.fill(); }
    g.fillStyle = '#dbe6fb'; g.beginPath(); g.moveTo(0, s); g.lineTo(0, s * 0.56); g.quadraticCurveTo(s * 0.5, s * 0.76, s, s * 0.52); g.lineTo(s, s); g.fill();
    // 凍った川と、両岸の松と町
    g.strokeStyle = '#7fa8e0'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 0.52, s * 0.66); g.bezierCurveTo(s * 0.34, s * 0.76, s * 0.7, s * 0.86, s * 0.46, s * 1.05); g.stroke();
    for (let i = 0; i < 46; i++) { const x = r() * s, y = s * (0.62 + r() * 0.34), h = 18 + r() * 26; if (x > s * 0.22 && x < s * 0.82) continue; g.fillStyle = '#1f4a52'; g.beginPath(); g.moveTo(x - h * 0.35, y); g.lineTo(x, y - h); g.lineTo(x + h * 0.35, y); g.fill(); g.fillStyle = '#eef4ff'; g.beginPath(); g.moveTo(x - h * 0.1, y - h * 0.7); g.lineTo(x, y - h); g.lineTo(x + h * 0.1, y - h * 0.7); g.fill(); }
    for (let i = 0; i < 12; i++) {
      const x = s * (i % 2 ? 0.2 + r() * 0.18 : 0.62 + r() * 0.2), y = s * (0.7 + i / 12 * 0.22), w = 36 + i * 2;
      g.fillStyle = ['#b23a2e', '#d79a34', '#efe6d6'][i % 3]; g.fillRect(x, y, w, w * 0.6);
      g.fillStyle = '#f8fbff'; g.beginPath(); g.moveTo(x - 6, y + 2); g.lineTo(x + w / 2, y - w * 0.5); g.lineTo(x + w + 6, y + 2); g.fill();
      g.fillStyle = '#ffd070'; g.fillRect(x + w * 0.18, y + w * 0.18, w * 0.22, w * 0.22); g.fillRect(x + w * 0.6, y + w * 0.18, w * 0.22, w * 0.22);
    }
    for (const [x, w, a] of [[0.12, 0.09, 0.3], [0.25, 0.025, 0.35], [0.8, 0.05, 0.18]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(s * (x + 0.3), 0); g.lineTo(s * (x + 0.3 + w), 0); g.lineTo(s * (x + w - 0.12), s); g.lineTo(s * (x - 0.12), s); g.fill(); }
});

// 起きた鏡の照り返し。中心が白く、斜めに筋が走る
const glare = () => canvasTex(256, (g, s) => {
  const gr = g.createRadialGradient(s * 0.42, s * 0.4, 0, s / 2, s / 2, s * 0.55);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#fff0bc'); gr.addColorStop(1, '#c8982c'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
  g.translate(s / 2, s / 2); g.rotate(-0.7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-s, -s * 0.22, s * 2, s * 0.07); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-s, -s * 0.1, s * 2, s * 0.025);
});

function mirrors(group, B, anim) {
  const list = [], pic = valleyPic(), shine = glare();
  const brass = std({ color: '#ffd27a', roughness: 0.22, metalness: 0.95, emissive: C('#4a3008') });
  const r = 0.95, frame = new THREE.LatheGeometry([[r - 0.02, 0], [r + 0.03, 0.07], [r + 0.09, 0.045], [r + 0.13, 0.11], [r + 0.2, 0.06], [r + 0.2, -0.05], [r - 0.02, -0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 36).rotateX(Math.PI / 2);
  const rays = [];
  for (let k = 0; k < 16; k++) {
    const long = k % 2 === 0, len = long ? 0.46 : 0.24;
    rays.push(new THREE.ConeGeometry(long ? 0.11 : 0.08, len, 4, 1, true).scale(1, 1, 0.45).translate(0, r + 0.18 + len / 2, 0).rotateZ(k / 16 * Math.PI * 2));
  }
  const rayGeo = mergeGeometries(rays);
  // 鏡の面はわずかに膨らむ
  const faceGeo = new THREE.SphereGeometry(3.2, 32, 6, 0, Math.PI * 2, 0, Math.asin(r / 3.2)).rotateX(Math.PI / 2).translate(0, 0, -Math.sqrt(3.2 * 3.2 - r * r) + 0.02);
  { const p = faceGeo.attributes.position, uv = faceGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (r * 2), 0.5 + p.getY(i) / (r * 2)); }
  for (let i = 0; i < 3; i++) {
    const p = MIRROR[i], g = new THREE.Group();
    const face = new THREE.Mesh(faceGeo, std({ map: pic, color: '#c4cee6', roughness: 0.3, metalness: 0.25, emissive: C('#ffcf6a'), emissiveMap: shine, emissiveIntensity: 0 }));
    const back = shade(new THREE.Mesh(new THREE.CircleGeometry(r, 24), darkwood())); back.rotation.y = Math.PI; back.position.z = -0.06;
    g.add(face, shade(new THREE.Mesh(frame, brass)), shade(new THREE.Mesh(rayGeo, brass)), back);
    g.position.copy(p); group.add(g);
    for (const e of [-1, 1]) {
      B.add(darkwood(), Cyl(0.09, 0.12, p.y - MIRROR[i].y + 1.5, 8), p.x + e * 0.82, p.y - 0.85, p.z - e * 0.82);
      B.add(brass, new THREE.SphereGeometry(0.15, 10, 8), p.x + e * 0.82, p.y - 0.06, p.z - e * 0.82);
    }
    B.add(capMat(), lump(0.3, 1, i).scale(1.3, 0.55, 1.3), p.x, p.y + r + 0.55, p.z);
    list.push({ g, face });
  }
  return list;
}

// 大きな鏡。玉と同じ色の映り玉が、鏡の中を動く
// 面取りした箱
const chamfer = (x, y, z, b) => {
  const s = new THREE.Shape(), a = x / 2 - b, c = y / 2 - b;
  s.moveTo(-a, -c); s.lineTo(a, -c); s.lineTo(a, c); s.lineTo(-a, c);
  return new THREE.ExtrudeGeometry(s, { depth: z - b * 2, bevelThickness: b, bevelSize: b, bevelSegments: 2 }).translate(0, 0, -(z - b * 2) / 2);
};

function bigMirror(group, B) {
  const brass = std({ color: '#ffd98a', roughness: 0.2, metalness: 0.9, emissive: C('#6a4a10') });
  const X = -2.85, Y = 14.45, Z = -16, W = 4.6, Hh = 3.7;
  const pic = valleyPic();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), std({ map: pic, roughness: 0.15, metalness: 0.2, emissive: C('#ffd488'), emissiveIntensity: 0, emissiveMap: pic }));
  face.rotation.y = Math.PI / 2; face.position.set(X, Y, Z); group.add(face);
  for (const [dy, dz, h, w] of [[Hh / 2 + 0.14, 0, 0.3, W + 0.55], [-Hh / 2 - 0.14, 0, 0.3, W + 0.55], [0, W / 2 + 0.14, Hh, 0.3], [0, -W / 2 - 0.14, Hh, 0.3]]) { B.add(brass, chamfer(0.34, h, w, 0.09), X, Y + dy, Z + dz); B.add(brass, Box(0.1, h > 1 ? h : 0.08, h > 1 ? 0.08 : w - 0.5), X + 0.2, Y + dy * 0.93, Z + dz * 0.94); }
  for (const ey of [-1, 1]) for (const ez of [-1, 1]) B.add(brass, new THREE.SphereGeometry(0.27, 12, 9), X + 0.08, Y + ey * (Hh / 2 + 0.14), Z + ez * (W / 2 + 0.14));
  for (let k = -3; k <= 3; k++) for (const ey of [-1, 1]) B.add(brass, new THREE.SphereGeometry(0.075, 8, 6), X + 0.2, Y + ey * (Hh / 2 + 0.14), Z + k * 0.62);
  for (const e of [-1, 1]) {
    B.add(darkwood(), Cyl(0.16, 0.2, 5, 8), X - 0.15, Y - 1.4, Z + e * (W / 2 + 0.45));
    B.add(gold(), new THREE.SphereGeometry(0.24, 10, 8), X - 0.15, Y + 1.25, Z + e * (W / 2 + 0.45));
  }
  B.add(gold(), new THREE.TorusGeometry(0.75, 0.11, 8, 20, Math.PI), X, Y + Hh / 2 + 0.28, Z, Math.PI / 2);
  for (let k = 0; k < 5; k++) { const a = (k + 0.5) / 5 * Math.PI; B.add(gold(), Cone(0.1, 0.45, 5), X, Y + Hh / 2 + 0.3 + Math.sin(a) * 1.05, Z + Math.cos(a) * 1.05, 0, 0, Math.PI / 2 - a); }
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), new THREE.MeshBasicMaterial({ color: '#ff8c7a', transparent: true, opacity: 0.85, map: canvasTex(64, (g, s) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); g.fillStyle = '#e8404a'; for (let i = 0; i < 6; i += 2) g.fillRect(i * s / 6, 0, s / 6, s); }) }));
  ghost.userData.fx = true; ghost.scale.x = 0.12; ghost.visible = false; group.add(ghost);
  return { face, ghost, X, Y, Z, W, H: Hh };
}

function beams(group, F) {
  const M0 = MIRROR[0], M1 = MIRROR[1], M2 = MIRROR[2], M3 = MIRROR[3].clone().add(V3(0.3, 0, 0));
  const chain = [
    [line(SUN, M0), line(M0, V3(16, 2.6, 10))],
    [line(M0, M1), line(M1, V3(-0.6, 4, 2.6))],
    [line(M1, M2), line(M2, V3(9.5, 6.4, -7))],
    [line(M2, M3), new THREE.CubicBezierCurve3(...F.map((p) => V3(p[0], p[1] - 0.45, p[2])))],
  ];
  return chain.map((legs, i) => legs.map((c, k) => { const b = beamAlong(c, i === 3 && k ? 2.6 : k ? 1.5 : 1.0, i === 3 && k ? 90 : 12); group.add(b); return b; }));
}

// ---- 町の人 ----
// 毛糸の編み目。白地なので、人ごとの色が乗る
const knit = () => canvasTex(128, (g, s) => {
  g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 16) for (let y = -8; y < s; y += 8) {
    g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + 7, y + 7); g.moveTo(x + 13, y); g.lineTo(x + 9, y + 7); g.stroke();
  }
  g.fillStyle = 'rgba(90,90,90,.35)'; g.fillRect(0, s * 0.62, s, s * 0.14);
});
const tinted = (geo, color) => { const g = geo.index ? geo.toNonIndexed() : geo, c = C(color), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const flatten = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));

function folk(group) {
  const N = 26, wool = knit(); wool.wrapS = wool.wrapT = THREE.RepeatWrapping; wool.repeat.set(2, 1);
  const coat = flatten([new THREE.LatheGeometry([[0.001, 0.09], [0.21, 0.1], [0.235, 0.16], [0.19, 0.3], [0.14, 0.45], [0.11, 0.54], [0.001, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)), 12),
    ...[-1, 1].map((e) => new THREE.SphereGeometry(0.065, 6, 4).scale(1, 0.75, 1.4).translate(e * 0.085, 0.045, 0.02))]);
  const head = new THREE.SphereGeometry(0.145, 10, 8).translate(0, 0.66, 0);
  // 顔は +z。にっこり閉じた目か丸い目、赤いほっぺ、開いた口
  const facing = (g, x, y) => { const z = Math.sqrt(Math.max(0, 0.145 * 0.145 - x * x - y * y)); return g.translate(x, 0.66 + y, z); };
  const cheeks = [-1, 1].map((e) => tinted(facing(new THREE.CircleGeometry(0.028, 8).translate(0, 0, 0.004).rotateY(e * 0.6), e * 0.08, -0.035), '#f2787c'));
  const mouth = tinted(facing(new THREE.CircleGeometry(0.028, 8, Math.PI, Math.PI).translate(0, 0, 0.004), 0, -0.042), '#7a2a24');
  const smiling = flatten([...[-1, 1].map((e) => tinted(facing(new THREE.TorusGeometry(0.022, 0.007, 3, 4, Math.PI), e * 0.052, 0.002), '#3a2418')), ...cheeks.map((g) => g.clone()), mouth.clone()]);
  const round = flatten([...[-1, 1].map((e) => tinted(facing(new THREE.SphereGeometry(0.019, 7, 5), e * 0.052, 0.008), '#2c1c14')), ...cheeks, mouth]);
  const hat = flatten([new THREE.SphereGeometry(0.158, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-0.28).translate(0, 0.7, -0.012),
    new THREE.TorusGeometry(0.152, 0.028, 3, 10).rotateX(Math.PI / 2 - 0.28).translate(0, 0.705, -0.012), new THREE.SphereGeometry(0.058, 6, 4).translate(0, 0.875, -0.06)]);
  const scarf = flatten([new THREE.TorusGeometry(0.108, 0.038, 4, 10).rotateX(Math.PI / 2).translate(0, 0.535, 0), Box(0.075, 0.2, 0.03).rotateZ(0.2).rotateX(-0.22).translate(0.06, 0.43, 0.14)]);
  // 腕は肩を原点にして下向き。先は生成りの手袋
  const arm = flatten([tinted(new THREE.CylinderGeometry(0.038, 0.052, 0.22, 7).translate(0, -0.11, 0), '#ffffff'), tinted(new THREE.SphereGeometry(0.052, 7, 5).translate(0, -0.25, 0), '#8f7a66')]);
  const cloth = () => std({ color: '#ffffff', map: wool, roughness: 0.95 }), skin = flat('#f2c7a4', 0.65);
  const face = std({ vertexColors: true, roughness: 0.6 });
  const make = (g, m, n, shadow) => { const im = new THREE.InstancedMesh(g, m, n); im.castShadow = shadow; im.frustumCulled = false; group.add(im); return im; };
  const body = make(coat, cloth(), N, true), heads = make(head, skin, N, false), hats = make(hat, cloth(), N, false), scarves = make(scarf, cloth(), N, false);
  const faces = [make(smiling, face, N, false), make(round, face, N, false)];
  const arms = make(arm, std({ vertexColors: true, map: wool, roughness: 0.95 }), N * 2, false);
  const cs = ['#c8402f', '#2f6fb0', '#e0a32e', '#3a8a5a', '#8a4a9a', '#e8e4da'], c = C('#fff');
  for (let i = 0; i < N; i++) {
    body.setColorAt(i, c.set(cs[i % 6])); hats.setColorAt(i, c.set(cs[(i + 2) % 6])); scarves.setColorAt(i, c.set(cs[(i + 4) % 6]));
    for (const e of [0, 1]) arms.setColorAt(i * 2 + e, c.set(cs[i % 6]));
  }
  const under = make(new THREE.PlaneGeometry(0.66, 0.66).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: SOFT(), color: '#1a0f2a', transparent: true, opacity: 1, depthWrite: false, toneMapped: false }), N, false);
  return { N, body, heads, hats, scarves, faces, arms, under, meshes: [body, heads, hats, scarves, ...faces, arms, under] };
}

export default {
  ground: -2.4, dust: [-0.35, 0.05, '#e8f0ff'], skirt: 1.1, thick: 0.35,
  floor: { main: ['#ffffff', '#e4e9fa'], spiral: ['#ffffff', '#ffffff'] },
  rail: { color: '#6a4024', roughness: 0.7 }, trim: null,
  mat(name) { return name === 'spiral' ? plank(true) : pave(); },
  side(name) {
    if (name === 'spiral') return Object.assign(plank(false), { side: THREE.DoubleSide });
    return thaw(std({ color: '#6a749c', roughness: 0.92, side: THREE.DoubleSide }), '#c99a6a', 0.45, 0.06, 'rock');
  },
  sky(g, W, H) { paintSky(g, W, H, SKY[0], 0); },
  // 柵は丸木の手すりと雪の帽子
  rails(rails) {
    const g = new THREE.Group(), B = new Bucket();
    for (const q of rails) {
      const u = V3(...q.u), len = q.e[0] * 2, ry = Math.atan2(-u.z, u.x), slope = Math.asin(clamp(u.y, -1, 1));
      const c = V3(...q.c), top = q.e[1], n = Math.max(1, Math.round(len / 0.95));
      B.add(wood(), Box(len, 0.1, 0.12), c.x, c.y + top - 0.08, c.z, ry, slope);
      B.add(wood(), Box(len, 0.07, 0.08), c.x, c.y - top * 0.1, c.z, ry, slope);
      B.add(capMat(), Box(len * 0.96, 0.07, 0.16), c.x, c.y + top + 0.0, c.z, ry, slope);
      for (let i = 0; i <= n; i++) {
        const s = (i / n - 0.5) * len, x = c.x + u.x * s, y = c.y + u.y * s, z = c.z + u.z * s;
        B.add(darkwood(), Cyl(0.08, 0.09, top * 2 + 0.1, 6), x, y, z);
        B.add(capMat(), new THREE.SphereGeometry(0.13, 6, 3, 0, 7, 0, 1.6), x, y + top + 0.03, z);
      }
    }
    B.into(g);
    return g;
  },
  goal(Gl) {
    const g = new THREE.Group(), x = Gl.x + Gl.w / 2, z = Gl.z + Gl.d / 2;
    const m = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40), thaw(std({ map: canvasTex(512, (c, s) => sunTex(c, s, rng(3))), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), '#ffd46a', 0.15));
    m.rotation.x = -Math.PI / 2; m.position.set(x, Gl.h + 0.015, z); m.receiveShadow = true; g.add(m);
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group();
    const x = c.x + 0.1, z = c.z + 0.1, y = c.h;
    const post = shade(new THREE.Mesh(Cyl(0.05, 0.07, 1.1, 6), darkwood())); post.position.set(x, y + 0.55, z);
    const mat = std({ color: '#4a5070', emissive: C('#ffb84a'), emissiveIntensity: 0.0 });
    const lamp = new THREE.Mesh(Box(0.24, 0.3, 0.24), mat); lamp.position.set(x, y + 1.2, z);
    const cap = new THREE.Mesh(Cone(0.24, 0.16, 4), darkwood()); cap.position.set(x, y + 1.43, z); cap.rotation.y = Math.PI / 4;
    g.add(post, lamp, cap);
    kit.anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 2.2 : 0.12; });
    return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), B = new Bucket();
    const follow = (f) => { kit.anim.push((t, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); f?.(t, w); }); return g; };
    if (m.skin === 'ice') {
      const mat = thaw(std({ map: tx('ice', iceTex), roughness: 0.12, transparent: true, opacity: 0.9 }), '#ffd9a0', 0.3, 0.25);
      for (let i = 0; i < 6; i++) { const a = i * 2.2, d = i ? 0.27 : 0, h = i ? 0.55 + (i % 3) * 0.14 : 1.05; B.add(mat, Cone(0.2 + (i ? 0 : 0.08), h, 5), Math.cos(a) * d, h / 2, Math.sin(a) * d, a, Math.cos(a) * d * 0.6); }
      B.into(g);
      return follow();
    }
    if (m.skin === 'snowball') {
      const b = shade(new THREE.Mesh(lump(m.r + 0.02, 2, 3, 0.12), capMat())); b.position.y = m.r; g.add(b);
      return follow(() => { b.rotation.x = m.pz * 2.8; });
    }
    if (m.skin === 'stand') {
      if (m.x < 0) {
        B.add(gold(), Cyl(0.34, 0.5, 0.45, 12), 0, 0.22, 0); B.add(gold(), new THREE.SphereGeometry(0.2, 10, 8), 0, 0.55, 0); B.into(g);
        g.position.set(m.x, m.y, m.z);
        return g;
      }
      if (m.z > 10) {
        const s = m.r * 1.5;
        B.add(capMat(), new THREE.SphereGeometry(s * 0.78, 14, 10), 0, s * 0.6, 0); B.add(capMat(), new THREE.SphereGeometry(s * 0.52, 12, 9), 0, s * 1.55, 0);
        B.add(m.x > 14 ? red() : flat('#2f6fb0', 0.6), Cyl(s * 0.5, s * 0.5, 0.12, 12), 0, s * 1.2, 0); B.add(slate(), Cyl(s * 0.26, s * 0.3, s * 0.45, 10), 0, s * 2.15, 0); B.add(slate(), Cyl(s * 0.45, s * 0.45, 0.05, 12), 0, s * 1.95, 0);
        B.add(ochre(), Cone(0.07, 0.3, 6), s * 0.42, s * 1.55, s * 0.42, Math.PI / 4, 0, Math.PI / 2);
        for (const e of [-1, 1]) B.add(darkwood(), new THREE.SphereGeometry(0.06, 8, 6), s * (0.34 + e * 0.15), s * 1.7, s * (0.34 - e * 0.15));
        B.into(g); g.position.set(m.x, m.y, m.z);
        return g;
      }
      B.add(rockMat(), Cyl(m.r * 0.92, m.r * 1.12, m.tall, 14, 5), 0, m.tall / 2, 0);
      B.add(capMat(), lump(m.r * 1.05, 2, 1, 0.15), 0, m.tall, 0); B.into(g);
      g.position.set(m.x, m.y, m.z);
      return g;
    }
    if (m.skin === 'basin') {
      const top = new THREE.Group(); g.add(top);
      const tex = canvasTex(512, (c, s) => {
        iceTex(c, s, rng(9)); c.translate(s / 2, s / 2); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 9;
        for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 30); c.lineTo(0, s * 0.44); c.moveTo(0, s * 0.26); c.lineTo(40, s * 0.34); c.moveTo(0, s * 0.26); c.lineTo(-40, s * 0.34); c.stroke(); }
      });
      const ice = shade(new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 0.16, 40), thaw(std({ map: tex, roughness: 0.1 }), '#ffd9a0', 0.3))); ice.position.y = -0.08; top.add(ice);
      const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(m.r - 0.02, 0.09, 6, 40), gold())); rim.rotation.x = Math.PI / 2; rim.position.y = -0.08; top.add(rim);
      B.add(flat('#7c849e', 0.9), Cyl(1.0, 0.7, 4, 10), 0, -2.3, 0); B.add(flat('#8d93a8', 0.9), Cyl(1.7, 1.0, 0.4, 16), 0, -0.4, 0); B.into(g);
      g.position.set(m.x, m.y, m.z);
      kit.anim.push(() => { top.rotation.y = m.yaw; });
      return g;
    }
    if (m.type === 'seesaw') {
      const p = shade(new THREE.Mesh(Box(m.len * 2, 0.2, m.hw * 2), plank(false))); p.position.y = -0.1; g.add(p);
      for (const e of [-1, 1]) { B.add(darkwood(), Box(m.len * 2, 0.16, 0.14), 0, 0.06, e * m.hw); for (const x of [-0.9, 0, 0.9]) B.add(gold(), new THREE.SphereGeometry(0.09, 8, 6), x * m.len, 0.18, e * m.hw); }
      B.add(red(), Cyl(0.2, 0.2, m.hw * 2 + 0.5, 10), 0, -0.34, 0, 0, 0, Math.PI / 2);
      B.into(g);
      g.position.set(m.x, m.y, m.z);
      kit.anim.push(() => { g.rotation.z = m.a; });
      return g;
    }
    if (m.type === 'tray') {
      const hw = m.hw, hd = m.hd;
      const floor = shade(new THREE.Mesh(Box(hw * 2, 0.12, hd * 2), plank(false))); floor.position.y = -0.06; g.add(floor);
      const doors = [];
      for (const [k, x, z, w, d] of [['w', -hw, 0, 0.12, hd * 2], ['e', hw, 0, 0.12, hd * 2], ['n', 0, -hd, hw * 2, 0.12], ['s', 0, hd, hw * 2, 0.12]]) {
        const wall = shade(new THREE.Mesh(Box(w, 0.42, d), red())); wall.position.set(x, 0.21, z); g.add(wall); if (m.sides.includes(k)) doors.push(wall);
      }
      for (const x of [-hw, hw]) B.add(darkwood(), Cyl(0.06, 0.06, 2.0, 6), x, 1.0, 0);
      B.add(darkwood(), Box(hw * 2 + 0.2, 0.12, 0.16), 0, 2.0, 0); B.add(gold(), new THREE.TorusGeometry(0.22, 0.06, 6, 14), 0, 2.28, 0, Math.PI / 2);
      B.add(red(), Cone(0.75, 0.42, 4), 0, 2.02, 0, Math.PI / 4);
      B.into(g);
      return follow(() => { const open = !m.going; for (const d of doors) { d.scale.y = open ? 0.15 : 1; d.position.y = open ? 0.03 : 0.21; } });
    }
    return null;
  },
  build(kit) {
    const { group, anim, lv } = kit, r = rng(2024), B = new Bucket();
    const H = makeHeight(lv), soft = SOFT();
    const anchor = new THREE.Object3D(); group.add(anchor);
    terrain(H, group);
    mountains(group, r);
    forest(H, group, r);

    // 凍った川
    const river = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 34, 1, 40), thaw(std({ roughness: 0.14, color: '#a8c8f4' }), '#5fb4e8', 0.55, 0.12, 'river'));
    river.geometry.rotateX(-Math.PI / 2); river.geometry.translate(0, 0, 16);
    { const p = river.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + H.stream(p.getZ(i))); }
    river.position.y = -0.12; group.add(river);
    for (const [z, off, k] of RIVER_ROCKS) {
      const x = H.stream(z) + off;
      B.add(rockMat(), shard(k, 0, z * 3, 0.3).scale(1.1, 0.75, 1), x, -0.1, z, z * 2.1);
      if (k > 0.2) B.add(capMat(), lump(k * 0.62, 1, z, 0.2).scale(1.1, 0.45, 1), x, -0.1 + k * 0.55, z);
    }
    {
      const n = 170, bank = new THREE.InstancedMesh(shard(1, 0, 9, 0.3), flat('#7a86ac', 0.85, '#c2a684', 0.7), n), o = new THREE.Object3D(), c = C('#fff');
      for (let i = 0; i < n; i++) {
        const z = 0.5 + hash(i, 1) * 32, side = i % 2 ? 1 : -1, s = 0.04 + hash(i, 2) ** 3 * 0.2;
        o.position.set(H.stream(z) + side * (0.6 + hash(i, 3) * 0.28), -0.11 + hash(i, 4) * 0.04, z);
        o.rotation.set(i, i * 2.3, 0); o.scale.set(s, s * 0.6, s * 1.25); o.updateMatrix();
        bank.setMatrixAt(i, o.matrix); bank.setColorAt(i, c.setHSL(0, 0, 0.65 + hash(i, 5) * 0.55));
      }
      bank.receiveShadow = true; group.add(bank);
    }

    // 谷底の町
    const homes = [[7.4, 13.4, 1.57], [7.0, 16.4, 1.57], [6.8, 19.6, 1.57], [11.4, 24.2, 3.14], [14.4, 24.6, 3.14], [17.6, 24.0, 3.14], [21.6, 20.6, -1.57], [22, 17.2, -1.57], [21.8, 13.6, -1.57], [11.4, 9.6, 0], [21.6, 9.8, -0.6],
      [4.4, 22.6, 2.2], [24.6, 24.4, -2.4], [20.6, 27.6, 3.0], [8.6, 27.6, 3.3], [25.4, 8.4, -1.2], [15, 28.2, 3.1], [3.6, 14.6, 1.2], [27.2, 15.4, -1.6], [3, 27, 2.6], [23.4, 4.4, -0.9], [29, 22, -1.9]];
    const D = new Bucket(), out = { ice: [], smoke: [], glass: roundWindow() };
    darkwood().userData.noCast = true;
    homes.forEach(([x, z, ry], i) => house(B, D, out, x, Math.max(-0.15, H.at(x, z)), z, ry, i, r));
    // 広場の街灯と薪と雪かき
    for (const [x, z] of [[9.6, 12.6], [19.6, 12.8], [9.6, 22.4], [19.6, 22.4], [9.4, 17.6]]) {
      B.add(slate(), Cyl(0.05, 0.08, 2.2, 6), x, 1.7, z); B.add(glow, Box(0.26, 0.3, 0.26), x, 2.92, z); B.add(capMat(), Cone(0.26, 0.2, 4), x, 3.18, z, Math.PI / 4);
    }
    for (let i = 0; i < 46; i++) {
      // 広場と段のふちの雪の盛り
      const side = i % 4, k = r();
      const [x, z] = side === 0 ? [9.75, 13 + k * 9] : side === 1 ? [19.25, 13 + k * 9] : side === 2 ? [10 + k * 9, 22.25] : [10 + k * 4.6, 12.75];
      D.add(capMat(), mound(0.2 + r() * 0.2).scale(1.4, 0.6, 1.2), x, 1.98, z, r() * 3);
    }
    // 段と崖のふちを、雪と岩でくずす
    const cells = [...lv.cells.values()];
    for (const c of cells) {
      for (const [dx, dz, ex, ez] of [[1, 0, 1.04, 0.5], [0, 1, 0.5, 1.04], [-1, 0, -0.04, 0.5], [0, -1, 0.5, -0.04]]) {
        if (lv.cells.has((c.x + dx) + ',' + (c.z + dz))) continue;
        const h = Math.min(...c.h), k = hash(c.x * 3 + dx, c.z * 3 + dz);
        if (k < 0.45) D.add(capMat(), mound(0.12 + hash(k, 1) * 0.2).scale(1 + (0.5 + hash(k, 2)) * Math.abs(dz), 0.45, 1 + (0.5 + hash(k, 2)) * Math.abs(dx)), c.x + ex + (k - 0.3) * 0.4 * Math.abs(dz), h - 0.22, c.z + ez + (k - 0.3) * 0.4 * Math.abs(dx));
        else if (k > 0.72) {
          // 大小まじりの割れ岩。上の大岩に雪、下の小岩は影に沈める
          const bx = c.x + ex + dx * 0.12, bz = c.z + ez + dz * 0.12, ax = Math.abs(dz), az = Math.abs(dx), h1 = hash(k, 3), h2 = hash(k, 5), big = 0.2 + h1 * 0.34;
          D.add(rockMat(), shard(big, 0, k * 40).scale(1.25, 0.7 + h2 * 0.5, 1), bx, h - 0.62 - big * 0.5, bz, h1 * 6, h2 - 0.5);
          D.add(capMat(), mound(big * 0.8).scale(1.2, 0.34, 1), bx, h - 0.6 + big * (h2 * 0.2 - 0.05), bz, h1 * 6);
          for (let j = 0; j < 3; j++) {
            const q = hash(k, j + 11), t = (j - 1) * 0.36 + q * 0.2, s = 0.09 + hash(k, j + 17) * 0.19;
            D.add(j ? flat('#343c64', 0.95, '#6c5a4c', 0.6, 0, 'rock') : rockMat(), shard(s, 0, j * 7 + k * 80).scale(1, 0.75, 1.15), bx + t * ax + dx * q * 0.2, h - 0.95 - q * 0.55, bz + t * az + dz * q * 0.2, q * 9, q);
          }
        }
        // つらら
        if (k > 0.3 && k < 0.5) for (let j = 0; j < 3; j++) B.add(flat('#cfe8ff', 0.15), Cone(0.06, 0.3 + hash(j, k) * 0.45, 4), c.x + ex + (j - 1) * 0.25 * Math.abs(dz), h - 0.5, c.z + ez + (j - 1) * 0.25 * Math.abs(dx), 0, Math.PI);
      }
    }
    // 道に敷いた毛織りの敷物
    const knit = canvasTex(512, (g, s) => {
      g.fillStyle = '#a93a34'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#f3ead8'; for (const y of [30, s - 46]) g.fillRect(0, y, s, 16);
      const star = (cx, cy, r, c) => { g.fillStyle = c; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.abs(i) + Math.abs(j) <= r && (i === 0 || j === 0 || Math.abs(i) === Math.abs(j) || Math.abs(i) + Math.abs(j) === r)) g.fillRect(cx + i * 18 - 9, cy + j * 18 - 9, 17, 17); };
      for (let x = 0; x <= s; x += 256) star(x, s / 2, 8, '#f3ead8');
      for (let x = 128; x < s; x += 256) star(x, s / 2, 4, '#f0b548');
      for (let x = 0; x < s; x += 64) { g.fillStyle = '#2c4a78'; g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 32, 92); g.lineTo(x + 64, 56); g.fill(); g.beginPath(); g.moveTo(x, s - 56); g.lineTo(x + 32, s - 92); g.lineTo(x + 64, s - 56); g.fill(); }
    });
    knit.wrapS = THREE.RepeatWrapping;
    for (const [x, y, z, len, w, ry] of [[16.5, 2, 17.5, 7, 1.3, Math.PI / 2], [16.5, 3.5, 3.2, 4, 1.2, Math.PI / 2], [6.4, 3.5, 3, 3.6, 0.9, 0], [6.8, 12.25, -16, 3, 1.5, 0], [13.6, 12.25, -16, 6.4, 1.6, 0], [12, 7.75, -3.4, 2.6, 1.2, Math.PI / 2], [-1, 12.25, -16, 2.4, 1.6, 0]]) {
      const geo = new THREE.PlaneGeometry(len, w).rotateX(-Math.PI / 2);
      const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * len / w / 2);
      const m = new THREE.Mesh(geo, thaw(std({ map: knit, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), '#ffb05a', 0.1, 0.05));
      m.position.set(x, y + 0.012, z); m.rotation.y = ry; m.receiveShadow = true; group.add(m);
    }
    const glint = [];
    for (let i = 0; i < 900; i++) { const x = -16 + r() * 50, z = -30 + r() * 50; if (H.near(x, z) > 1.6) glint.push(x, H.at(x, z) + 0.12, z); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glint, 3));
    const glints = new THREE.Points(gg, new THREE.PointsMaterial({ map: soft, size: 0.3, color: '#cfe8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    glints.userData.fx = true; group.add(glints);
    // 上の台の小屋
    for (const [x, z, ry, k] of [[4.6, -21.6, 0.2, 1], [13.6, -21.4, -0.2, 0], [20.2, -16, -1.4, 2], [8.8, -10.8, 0.6, 3]]) if (!H.hides(x, z, H.at(x, z) + 1.6)) house(B, D, out, x, H.at(x, z) - 0.1, z, ry, k, r);
    // 橋の下の支え
    for (const x of [6.2, 10.8]) for (const z of [2.2, 3.8]) { B.add(darkwood(), Cyl(0.14, 0.18, 4.2, 6), x, 1.1, z); B.add(darkwood(), Box(0.1, 2.6, 0.1), x + (x < 8 ? 0.7 : -0.7), 1.9, z, 0, x < 8 ? -0.7 : 0.7); }
    B.add(darkwood(), Box(5, 0.16, 0.16), 8.5, 2.3, 2.2); B.add(darkwood(), Box(5, 0.16, 0.16), 8.5, 2.3, 3.8);
    // 木の道の支柱
    for (let a = 80; a <= 265; a += 23) {
      const q = a * Math.PI / 180, y = 3.25 + clamp((a - 70) / 175, 0, 1) * 3;
      for (const rad of [3.5, 5.5]) { const x = Math.cos(q) * rad, z = 1.5 + Math.sin(q) * rad, h = y - H.at(x, z) - 0.2; if (h > 0.3) B.add(darkwood(), Cyl(0.11, 0.13, h, 6), x, y - 0.25 - h / 2, z); }
      B.add(wood(), Box(2.4, 0.14, 0.14), Math.cos(q) * 4.5, y - 0.42, 1.5 + Math.sin(q) * 4.5, -q);
    }
    // 山の赤い小屋
    for (const [x, z, ry, k] of [[21.8, -1.5, -0.7, 0], [-7.5, 8, 0.9, 1], [16.5, -10, -0.5, 0], [19, -20, -0.9, 3]]) house(B, D, out, x, H.at(x, z) - 0.1, z, ry, k, r);
    // 軒の氷柱と煙突の煙
    {
      const eaves = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 1, 5, 1, true).rotateX(Math.PI), flat('#d8efff', 0.06), out.ice.length), o = new THREE.Object3D();
      out.ice.forEach(([x, y, z, h], i) => { o.position.set(x, y - h / 2, z); o.scale.set(1, h, 1); o.updateMatrix(); eaves.setMatrixAt(i, o.matrix); });
      group.add(eaves);
      const PUFF = 6, n = out.smoke.length * PUFF, sp = new Float32Array(n * 3), sc = new Float32Array(n * 4), sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 4));
      const smoke = new THREE.Points(sg, new THREE.PointsMaterial({ map: soft, size: 0.85, vertexColors: true, transparent: true, depthWrite: false }));
      smoke.userData.fx = true; smoke.frustumCulled = false; group.add(smoke);
      anim.push((t) => {
        for (let i = 0; i < n; i++) {
          const [x, y, z] = out.smoke[Math.floor(i / PUFF)], u = ((i % PUFF) / PUFF + t * 0.11 + Math.floor(i / PUFF) * 0.37) % 1;
          sp.set([x + u * u * 0.9 + Math.sin(u * 7 + i) * 0.07, y + u * 1.9, z - u * u * 0.4], i * 3);
          sc.set([0.75, 0.78, 0.9, Math.sin(Math.PI * Math.sqrt(u)) * 0.5 * (1 - u)], i * 4);
        }
        sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
      });
    }

    // 凍った滝。らせん道の中の岩柱
    const crag = rockMat();
    for (let i = 0; i < 46; i++) {
      const t = i / 45, a = i * 2.39, rad = (1 - t) * 0.7 + 0.35, k = hash(i, 8);
      B.add(crag, lump(0.75 - t * 0.2 + k * 0.45, 1, i * 3, 0.3), -0.5 + Math.cos(a) * rad * 0.8, 0.6 + t * 8, 0.9 + Math.sin(a) * rad * 0.8, a);
      if (k > 0.55) B.add(capMat(), lump(0.3 + k * 0.2, 1, i, 0.2), -0.5 + Math.cos(a) * (rad + 0.35), 1.0 + t * 8, 0.9 + Math.sin(a) * (rad + 0.35));
    }
    for (const [x, y, z, k] of [[-0.9, 8.9, 0.5, 0.9], [0.2, 8.6, 0.2, 0.6], [-0.3, 9.4, 0.8, 0.5]]) { B.add(crag, lump(k, 2, k * 9, 0.3), x, y, z); B.add(capMat(), lump(k * 0.7, 1, k * 5, 0.25), x, y + k * 0.7, z); }
    for (const [x, z, h] of [[-1.6, 0.2, 2.2], [0.1, -0.2, 1.6], [-1.2, 1.5, 1.2]]) { const [gn, sn] = firGeo(4, 8), k = h * 0.45; B.add(flat('#2e5a52', 0.9, '#3f8a34', 0.8), gn.scale(k, k, k), x, 8.7, z); B.add(capMat(), sn.scale(k, k, k), x, 8.7, z); }
    const fallMat = thaw(std({ roughness: 0.06, metalness: 0.15, transparent: true, emissive: C('#1d5a90'), emissiveIntensity: 0.28, side: THREE.DoubleSide }), null, 0, 0.14, 'ice');
    // ひだのある氷の幕を 3 段。段の上には雪のひさし
    const columns = [];
    for (const [rad, hi, lo, from, span] of [[1.55, 8.9, 5.3, -0.1, 1.7], [1.95, 6.5, 2.8, -0.4, 2.2], [2.35, 4.1, 0.2, -0.5, 2.6]]) {
      const geo = new THREE.PlaneGeometry(1, 1, 84, 10), p = geo.attributes.position, uv = geo.attributes.uv;
      for (let v = 0; v < p.count; v++) {
        const u = uv.getX(v), d = 1 - uv.getY(v), a = from + u * span, edge = Math.pow((u - 0.5) * 2, 2);
        const fold = Math.sin(u * 47 + rad * 3 + Math.sin(d * 3 + u * 9) * 0.7) * 0.6 + Math.sin(u * 19 + rad) * 0.4;
        const tooth = Math.pow(Math.abs(Math.sin(u * 40 + Math.sin(u * 13) * 2)), 5) * (0.35 + hash(Math.floor(u * 13), rad * 9) * 0.9);
        const top = hi - edge * 1.1 + Math.sin(u * 11 + rad) * 0.18, low = lo + edge * 0.5 - tooth;
        const lip = Math.min(1, d / 0.14), rr = rad - 0.55 * (1 - Math.sin(lip * Math.PI / 2)) + fold * (0.07 + d * 0.13) + d * d * 0.22 - edge * 0.35;
        p.setXYZ(v, -0.5 + Math.sin(a) * rr, top + (low - top) * d, 0.9 + Math.cos(a) * rr);
      }
      geo.computeVertexNormals();
      columns.push(geo);
      const lip = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => {
        const u = i / 8, a = from + u * span, edge = Math.pow((u - 0.5) * 2, 2), rr = rad - 0.46 + (hash(i, hi) - 0.5) * 0.12;
        return V3(-0.5 + Math.sin(a) * rr, hi - edge * 1.1 + 0.02 + hash(i, hi + 3) * 0.1, 0.9 + Math.cos(a) * rr);
      }));
      D.add(capMat(), new THREE.TubeGeometry(lip, 24, 0.19, 7), 0, 0, 0);
      for (const u of [0, 1]) { const p = lip.getPoint(u); D.add(capMat(), new THREE.SphereGeometry(0.19, 9, 7), p.x, p.y, p.z); }
    }
    // 滝つぼの氷の盛り上がり
    for (let i = 0; i < 16; i++) {
      const a = -0.45 + i / 15 * 2.5, k = hash(i, 3);
      const geo = lump(0.3 + k * 0.3, 1, i, 0.25).scale(1, 0.55, 1).translate(-0.5 + Math.sin(a) * 2.6, 0.45, 0.9 + Math.cos(a) * 2.6);
      columns.push(geo);
    }
    for (let i = 0; i < columns.length; i++) if (columns[i].index) columns[i] = columns[i].toNonIndexed();
    const sheet = new THREE.Mesh(mergeGeometries(columns), fallMat); sheet.castShadow = false; group.add(sheet);
    const icicles = [];
    for (let i = 0; i < 60; i++) {
      const n = i % 3, a = [-0.1, -0.4, -0.5][n] + r() * [1.7, 2.2, 2.6][n], y = [8.7, 6.3, 3.9][n] - Math.pow(((a - [0.75, 0.7, 0.8][n]) / [0.85, 1.1, 1.3][n]), 2) * 1.1, rad = [1.55, 1.95, 2.35][n] + 0.06, h = 0.35 + r() * 0.7;
      icicles.push([-0.5 + Math.sin(a) * rad, y - h / 2, 0.9 + Math.cos(a) * rad, h]);
    }
    const ic = new THREE.InstancedMesh(Cone(0.11, 1, 5), flat('#d8efff', 0.08), icicles.length), o = new THREE.Object3D();
    group.add(ic); ic.frustumCulled = false;

    // ふもとの仲間たち。雪だるま（解けると花）
    const snowman = new THREE.Group();
    { const S = new Bucket(); S.add(capMat(), new THREE.SphereGeometry(0.62, 16, 12), 0, 0.5, 0); S.add(capMat(), new THREE.SphereGeometry(0.42, 14, 10), 0, 1.3, 0); S.add(red(), new THREE.TorusGeometry(0.34, 0.09, 8, 18).rotateX(Math.PI / 2), 0, 0.99, 0); S.add(red(), Box(0.16, 0.42, 0.07), 0.2, 0.8, 0.36, 0.5); for (const [y, f] of [[0.72, 0.56], [0.45, 0.62]]) S.add(slate(), new THREE.SphereGeometry(0.055, 8, 6), f * 0.71, y, f * 0.71); S.add(slate(), Cyl(0.22, 0.26, 0.4, 10), 0, 1.82, 0); S.add(ochre(), Cone(0.08, 0.36, 6), 0.3, 1.32, 0.3, 0.78, 0, Math.PI / 2); for (const e of [-1, 1]) S.add(slate(), new THREE.SphereGeometry(0.1, 8, 6), 0.2 + e * 0.16, 1.45, 0.3 - e * 0.16); S.into(snowman); }
    snowman.position.set(21, H.at(21, 3.4), 3.4); group.add(snowman);
    const tulips = new THREE.Group();
    for (let i = 0; i < 24; i++) { const x = 20.2 + r() * 2.2, z = 2.6 + r() * 2.2, y = H.at(x, z), S = new Bucket(); S.add(flat('#3f8a3a', 0.8), Cyl(0.02, 0.03, 0.4, 5), x, y + 0.2, z); S.add(flat(['#e8404a', '#ffd23a', '#f48ac0'][i % 3], 0.5), new THREE.SphereGeometry(0.11, 8, 6), x, y + 0.45, z); S.into(tulips, false); }
    group.add(tulips);
    // 森の精。日が当たると岩になって眠る
    const troll = new THREE.Group(), eyes = [], shut = [];
    {
      const skin = thaw(std({ roughness: 0.95 }), null, 0, 0.09, 'moss');
      const part = (geo, mat, x, y, z, to = troll) => { const m = shade(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); to.add(m); return m; };
      // 丸い体
      const body = new THREE.SphereGeometry(1, 32, 24), p = body.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = (y + 1) / 2;
        const k = (1.12 - up * 0.34) * (1 + (noise(x * 3.1 + y * 2, z * 3.1) - 0.5) * 0.16);
        p.setXYZ(i, x * k, y * 1.22, z * k);
      }
      body.computeVertexNormals();
      part(body, skin, 0, 1.18, 0);
      const face = new THREE.Group(); face.position.set(0, 1.55, 0); face.rotation.y = Math.PI / 4; troll.add(face);
      const white = std({ color: '#fff6d8', roughness: 0.25, emissive: C('#ffe9a0'), emissiveIntensity: 0.55 }), dark = std({ color: '#2a1608', roughness: 0.15 }), shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      for (const e of [-1, 1]) {
        const eye = new THREE.Group(); eye.position.set(e * 0.31, 0.2, 0.83); face.add(eye); eyes.push(eye);
        const lid = part(new THREE.TorusGeometry(0.13, 0.032, 6, 14, Math.PI), dark, e * 0.31, 0.16, 0.95, face); lid.visible = false; shut.push(lid);
        part(new THREE.SphereGeometry(0.17, 16, 12), white, 0, 0, 0, eye).scale.z = 0.6;
        part(new THREE.SphereGeometry(0.11, 12, 10), dark, -e * 0.02, -0.01, 0.075, eye).scale.z = 0.55;
        part(new THREE.SphereGeometry(0.035, 8, 6), shine, -e * 0.02 + 0.045, 0.045, 0.14, eye);
        part(new THREE.SphereGeometry(0.13, 12, 8), std({ color: '#e8806a', roughness: 0.9 }), e * 0.56, -0.06, 0.8, face).scale.set(1, 0.6, 0.35);
        // 腕と足
        const arm = part(new THREE.CapsuleGeometry(0.17, 0.62, 5, 12), skin, e * 0.98, -0.62, 0.22, face); arm.rotation.set(-0.45, 0, e * 0.55);
        part(new THREE.SphereGeometry(0.3, 14, 10), skin, e * 0.46, -1.45, 0.55, face).scale.set(1, 0.6, 1.25);
        // 葉の耳
        const ear = part(new THREE.SphereGeometry(0.3, 12, 8), flat('#5c8a2c', 0.8, '#9ac04a', 0.7), e * 0.9, 0.52, 0.1, face); ear.scale.set(1.35, 0.55, 0.2); ear.rotation.z = e * 0.55;
      }
      part(new THREE.SphereGeometry(0.17, 14, 10), skin, 0, -0.04, 0.95, face).scale.set(1.2, 0.95, 0.9);
      part(new THREE.TorusGeometry(0.24, 0.028, 6, 16, Math.PI * 0.75), dark, 0, -0.16, 0.93, face).rotation.z = Math.PI * 1.125;
      // 頭の若葉ときのこ
      part(Cyl(0.035, 0.055, 0.42, 7), flat('#6a8a30', 0.8), 0.02, 2.5, 0);
      for (const e of [-1, 1]) { const leaf = part(new THREE.SphereGeometry(0.24, 12, 8), flat('#79b838', 0.55, '#b4dc50', 0.7), 0.02 + e * 0.22, 2.76, -e * 0.08); leaf.scale.set(1.15, 0.2, 0.62); leaf.rotation.z = e * 0.45; }
      for (const [x, y, z, s] of [[-0.62, 1.95, 0.45, 1], [-0.45, 2.16, 0.32, 0.7], [0.66, 2.0, -0.3, 0.8]]) {
        part(Cyl(0.05 * s, 0.07 * s, 0.22 * s, 7), flat('#e8dcc0', 0.7), x, y, z);
        part(new THREE.SphereGeometry(0.16 * s, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), flat('#d24a32', 0.35), x, y + 0.08 * s, z);
      }
    }
    troll.position.set(7.2, 7.0, -6.2); group.add(troll);
    B.add(rockMat(), lump(1.6, 3, 9, 0.22), 7.2, 5.8, -6.2);
    // 台の上の猫。光が来ると起きて背伸び
    const cat = new THREE.Group();
    { const fur = flat('#d98a3a', 0.8), S = new Bucket(); S.add(fur, new THREE.SphereGeometry(0.3, 12, 9), 0, 0.22, 0); S.add(fur, new THREE.SphereGeometry(0.2, 12, 9), 0.3, 0.36, 0.1); for (const e of [-0.09, 0.09]) S.add(fur, Cone(0.07, 0.15, 4), 0.32, 0.57, 0.1 + e); S.add(fur, new THREE.TorusGeometry(0.28, 0.06, 6, 12, 3.6), -0.05, 0.1, 0.05, 0, 0, Math.PI / 2); S.into(cat); }
    cat.position.set(9.5, 12.55, -18.6); group.add(cat); B.add(darkwood(), Box(1.1, 0.3, 0.7), 9.5, 12.4, -18.65);

    // 鏡の輪（次に乗る所）
    const rings = RINGS.map(([x, z, y, rad]) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(rad * 0.66, rad, 36), additive({ color: '#ffd16a', opacity: 0.5 }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.03, z); m.userData.fx = true; group.add(m);
      return m;
    });
    // 尾根のうしろの太陽のかけら
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffc45a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    sun.position.copy(SUN); sun.scale.setScalar(12); sun.userData.fx = true; group.add(sun);
    // 霧のすそ
    for (let i = 0; i < 22; i++) {
      const a = Math.PI * (0.6 + i / 21 * 1.3), d = 24 + hash(i, 1) * 7;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#b8c8ee', transparent: true, opacity: 0.26, depthWrite: false }));
      s.position.set(6 + Math.cos(a) * d, 1.5 + hash(i, 5) * 3, -4 + Math.sin(a) * d); s.scale.set(16, 4.5, 1); s.userData.fx = true; group.add(s);
    }

    // 窓明かりと灯りが雪に落とす金色
    const lamps = [];
    for (const [x, z, ry] of homes) lamps.push([x + Math.sin(ry) * 0.95, Math.max(-0.1, H.at(x, z)) + 0.75, z + Math.cos(ry) * 0.95, 2.4]);
    for (const [x, z] of [[9.6, 12.6], [19.6, 12.8], [9.6, 22.4], [19.6, 22.4], [9.4, 17.6]]) lamps.push([x + (x < 14 ? 0.35 : -0.35), 2.9, z, 3.8]);
    // 道ぞいの灯籠
    for (const [x, y, z] of [[19.3, 2, 9.2], [13.6, 3.5, 6.8], [6.8, 3.5, 4], [-3.6, 4.6, 6.4], [-5.2, 5.6, 0.4], [3.4, 6.25, -0.8], [9.6, 7.75, -0.8], [15.4, 7.75, -5.6], [16.6, 12.25, -13.3], [6.2, 12.25, -18.6]]) {
      B.add(darkwood(), Cyl(0.06, 0.08, 2.4, 6), x, y - 0.2, z); B.add(glow, Box(0.24, 0.28, 0.24), x, y + 1.1, z); B.add(capMat(), Cone(0.27, 0.2, 4), x, y + 1.35, z, Math.PI / 4);
      lamps.push([x + (x < 4 ? 0.25 : -0.25), y + 1.0, z, 3.0]);
    }
    // 上の台は綱に灯りを吊るす
    for (const z of [-18.55, -13.45]) for (let i = 0; i <= 22; i++) {
      const x = 6 + i * 0.5, y = 13.75 - Math.sin((i % 11) / 11 * Math.PI) * 0.35;
      B.add(glow, new THREE.SphereGeometry(0.085, 5, 4), x, y, z);
      if (i % 11 === 0) B.add(darkwood(), Cyl(0.06, 0.07, 1.8, 6), x, 13.05, z);
      if (i === 4 || i === 11 || i === 18) lamps.push([x, 13.2, z + (z < -16 ? 0.4 : -0.4), 2.6]);
    }
    lamps.slice(0, NL).forEach((l, i) => U.uLamp.value[i].set(...l));
    U.uTrack.value = trackMap([
      [[11, 9.5], [13, 7], [16, 6.5], [19, 8.5]], [[7.5, 13], [8.8, 11], [11, 12]], [[4, 9], [2, 7.5], [-1, 8.5], [-5, 8.2]], [[20, 4], [17, 4.5], [14, 1], [15, -3], [16.5, -8]],
      [[-8, 6], [-6, 2], [-3, -3], [1, -6], [3, -9]], [[22, 16], [26, 13], [27, 8], [24, 5]], [[5, -10], [9, -11], [13, -13], [16, -12]],
    ], [
      [[-14, -6], [-7, -2], [-4, 3], [-1, 6], [3, 8.5], [6, 11]], [[-13, -18], [-8, -15], [-6, -10], [-3, -6], [-4, -1]], [[24, -10], [20, -4], [19, 1], [21, 6], [23, 10], [22.5, 14]], [[10, -24], [6, -16], [8, -9], [13, -5]],
    ], H.trees);
    // 雪から出た岩と、日が当たると咲く花
    const stones = [], blooms = [];
    for (let tries = 0; (stones.length < 130 || blooms.length < 320) && tries < 9000; tries++) {
      const x = -14 + r() * 46, z = -26 + r() * 56, y = H.at(x, z);
      if (H.near(x, z) < 1.5 || (x > 9.5 && x < 19.5 && z > 12.5 && z < 22.5) || (z > -1 && Math.abs(x - H.stream(z)) < 1.5)) continue;
      if (stones.length < 130 && tries % 3 === 0) stones.push([x, y, z, 0.12 + r() * r() * 0.55]);
      else if (blooms.length < 320 && noise(x * 0.5, z * 0.5) > 0.42) blooms.push([x, y, z, 0.6 + r() * 0.8]);
    }
    for (const [x, z, s] of [[-7.5, -12.5, 0.75], [-5, -7.5, 0.5], [-10, -9, 0.6], [-4.5, -15, 0.4], [-1.5, -3, 0.45], [-9, -19, 0.55], [-3, 4.5, 0.5], [1.5, 6.5, 0.35]])
      if (H.near(x, z) > 1.6) for (let k = 0; k < 3; k++) stones.push([x + k * s * 0.9, H.at(x + k * s * 0.9, z + (k % 2) * s) + s * (k ? 0.05 : 0.2), z + (k % 2) * s, s * (1 - k * 0.3)]);
    for (const [x, y, z, s] of H.foot) if (H.near(x, z) > 1.1 && !(z > -1 && Math.abs(x - H.stream(z)) < 1.3)) stones.push([x, y, z, s]);
    for (const near of [true, false]) {
      const list = stones.filter(([x, , z]) => (H.near(x, z) < 5) === near);
      const rocks = new THREE.InstancedMesh(shard(1, 0, 5, near ? 0.34 : 0.42), rockMat(), list.length);
      list.forEach(([x, y, z, s], i) => { o.position.set(x, y - s * 0.2, z); o.rotation.set(i * 0.4 % 0.6, i * 2, i * 0.7 % 0.5); o.scale.set(s * (0.8 + hash(i, 2) * 0.6), s * (0.45 + hash(i, 4) * 0.45), s); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); });
      rocks.receiveShadow = true; group.add(rocks);
    }
    const petals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.17), std({ color: '#ffffff', roughness: 0.5, emissive: C('#402808') }), blooms.length);
    const pc = C('#fff');
    blooms.forEach(([, , , ], i) => petals.setColorAt(i, pc.set(['#ffe14a', '#ffffff', '#ff86b4', '#b48aff', '#ff6a4a'][i % 5])));
    petals.frustumCulled = false; group.add(petals);
    const tufts = new THREE.InstancedMesh(mergeGeometries([[0.3, 0], [-0.45, 2.6]].map(([lean, a]) => new THREE.ConeGeometry(0.045, 0.36, 3, 1, true).rotateZ(lean).translate(-Math.sin(lean) * 0.17, 0, 0).rotateY(a))), std({ color: '#5f9a34', roughness: 0.9 }), blooms.length * 2);
    tufts.frustumCulled = false; group.add(tufts);

    const mir = mirrors(group, B, anim), big = bigMirror(group, B);
    const flight = [[-0.4, 12.55, -16], [3, 25, -10], [19, 18, 8], [12.5, 2.32, 18.5]];
    const bm = beams(group, flight);
    const ppl = folk(group);
    B.into(group); D.into(group, false);

    // 光の帯に舞う雪の粒
    const P = 700, pp = new Float32Array(P * 3), pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const dots = new THREE.Points(pg, new THREE.PointsMaterial({ map: soft, size: 0.28, color: '#fff0c0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    dots.userData.fx = true; dots.frustumCulled = false; group.add(dots);

    G = { glints, blooms, petals, tufts, seen: '', group, anchor, mir, big, bm, rings, ic, icicles, sheet, snowman, tulips, troll, eyes, shut, cat, ppl, dots, pp, sun, phase: 0, painted: -9, pull: 0, d0: 0, mine: V3(0, 0, 0), o };
  },
  mood(t, w, env) {
    if (!G) return;
    const g = w.kg || { at: [null, null, null, null], fly: 0 }, dt = Math.min(0.05, env.dt || 0.016);
    const since = (i) => (g.at[i] === null ? -1 : w.t - g.at[i]);
    G.anchor.updateWorldMatrix(true, false); U.uInv.value.copy(G.anchor.matrixWorld).invert();

    // 光だまりが広がり、縁が床を走る
    const edge = [0, 0, 0, 0];
    POOLS.forEach(([x, z, rad], i) => {
      const s = since(i), big = i === 3, delay = big ? 2.9 : 1.0, dur = big ? 5.0 : 2.2;
      const q = s < 0 ? 0 : clamp((s - delay) / dur, 0, 1);
      U.uPool.value[i].set(x, z, rad * (big ? q * q * 0.6 + q * 0.4 : 1 - (1 - q) * (1 - q)), q > 0 ? 1 : 0);
      edge[i] = q > 0 && q < 1 ? 1 : Math.max(0, 0.45 - Math.max(0, s - delay - dur) * 0.4);
    });
    U.uEdge.value.set(...edge);

    // 花は光だまりの中で開く
    const key = U.uPool.value.map((p) => p.z.toFixed(1)).join();
    if (key !== G.seen) {
      G.seen = key;
      G.blooms.forEach(([x, y, z, s], k) => {
        let lit = 0;
        for (const p of U.uPool.value) if (p.w > 0) lit = Math.max(lit, clamp((p.z - Math.hypot(x - p.x, z - p.y)) * 0.7, 0, 1));
        G.o.position.set(x, y + 0.08, z); G.o.rotation.set(0, k, 0); G.o.scale.set(s * lit, s * lit * 0.6, s * lit); G.o.updateMatrix(); G.petals.setMatrixAt(k, G.o.matrix);
        for (const e of [0, 1]) {
          const a = k * 2.4 + e * 3, dx = Math.cos(a) * 0.45, dz = Math.sin(a) * 0.45;
          G.o.position.set(x + dx, y + 0.1, z + dz); G.o.rotation.set(0.25 * Math.sin(a), a, 0.25); G.o.scale.set(lit * s, lit * (0.7 + e * 0.6), lit * s); G.o.updateMatrix(); G.tufts.setMatrixAt(k * 2 + e, G.o.matrix);
        }
      });
      G.petals.instanceMatrix.needsUpdate = G.tufts.instanceMatrix.needsUpdate = true;
    }

    // 時刻
    const s3 = since(3);
    const want = s3 > 1.4 ? 3 : g.at[2] !== null ? 2 : g.at[1] !== null ? 1 : g.at[0] !== null ? 0.45 : 0;
    G.phase += clamp(want - G.phase, -dt * 0.55, dt * 0.55);
    if (w.t < 0.1) G.phase = 0;
    const i = Math.min(2, Math.floor(G.phase)), f = G.phase - i, A = TIME[i], Bt = TIME[i + 1];
    const mixC = (k) => C(A[k]).lerp(C(Bt[k]), f), mix = (k) => A[k] + (Bt[k] - A[k]) * f;
    U.uCold.value.copy(mixC('cold'));
    env.sun.color.copy(mixC('sun')); env.sun.intensity = mix('power'); env.sun.position.set(22, 24, -4);
    env.scene.environmentIntensity = mix('env');
    env.haze.color.copy(mixC('haze')); env.haze.near = 20; env.haze.far = 75;
    env.bloom.strength = 0.4;
    ALP.value = mix('alp');
    const night = mix('star');
    G.glints.material.opacity = night * (0.75 + Math.sin(t * 2.6) * 0.25);
    U.uLampK.value = 0.8 + night * 0.35 - clamp(G.phase - 2, 0, 1) * 0.6 + Math.sin(t * 1.3) * 0.05;
    U.uNight.value = night; U.uTime.value = t;
    const bg = env.scene.background?.image;
    if (bg?.getContext && Math.abs(G.phase - G.painted) > 0.08) {
      paintSky(bg.getContext('2d'), bg.width, bg.height, [0, 1, 2].map((k) => '#' + C(SKY[i][k]).lerp(C(SKY[i + 1][k]), f).getHexString()), mix('star'));
      env.scene.background.needsUpdate = true; G.painted = G.phase;
    }

    // 鏡と帯
    G.mir.forEach((m, k) => {
      const s = since(k), q = smooth(s / 0.8);
      m.face.material.color.set('#c4cee6').lerp(C('#ffe9b8'), q); m.face.material.roughness = 0.3 - q * 0.15; m.face.material.emissiveIntensity = q * 1.35;
      const to = V3(1, 0.9, 1).normalize();
      m.g.lookAt(G.anchor.localToWorld(m.g.position.clone().add(s < 0 ? V3(1, -0.2, 1) : to)));
    });
    G.big.face.material.emissiveIntensity = smooth(s3 / 1.2) * 0.75;
    G.sun.material.opacity = g.at[0] === null ? 0.35 : 1; G.sun.scale.setScalar(g.at[0] === null ? 6 : 12);
    G.bm.forEach((legs, k) => legs.forEach((b, j) => {
      const s = since(k), big = k === 3 && j === 1;
      const p = s < 0 ? 0 : big ? clamp((s - 2.45) / 3.6, 0, 1) : clamp((s - j * 0.45 - (k === 3 ? 0.8 : 0)) / 0.45, 0, 1);
      b.visible = p > 0; b.material.uniforms.p.value = p; b.material.uniforms.t.value = t;
      // 先の鏡が起きると、前の帯は細く見えるように薄くする
      const old = k < 3 && g.at[k + 1] !== null;
      b.material.uniforms.k.value = k === 3 && s > 9 ? 0.55 : old ? 0.4 : 0.85;
    }));
    let n = 0;
    const P = G.pp.length / 3, live = [];
    G.bm.forEach((legs) => legs.forEach((b) => { if (b.visible) live.push(b); }));
    for (; n < P; n++) {
      if (!live.length) { G.pp[n * 3 + 1] = -99; continue; }
      const b = live[n % live.length], u = (hash(n, 1) + t * 0.06) % 1;
      if (u > b.material.uniforms.p.value) { G.pp[n * 3 + 1] = -99; continue; }
      const p = b.curve.getPoint(u), a = t * 1.7 + n, rad = 0.2 + hash(n, 4) * 0.9;
      G.pp[n * 3] = p.x + Math.cos(a) * rad; G.pp[n * 3 + 1] = p.y + Math.sin(a * 1.3) * rad; G.pp[n * 3 + 2] = p.z + Math.sin(a) * rad;
    }
    G.dots.geometry.attributes.position.needsUpdate = true;
    G.rings.forEach((m, k) => { m.visible = g.at[k] === null && (!k || g.at[k - 1] !== null); m.scale.setScalar(1 + Math.sin(t * 3) * 0.08); });

    // 滝は光が当たると流れだす
    const flow = smooth((since(1) - 1.4) / 2);
    U.uFlow.value = flow > 0 ? t * 1.4 * flow : 0;
    G.icicles.forEach(([x, y, z, h], k) => {
      G.o.position.set(x, y, z); G.o.rotation.set(Math.PI, 0, 0); G.o.scale.set(1 - flow * 0.6, h * (1 - flow * 0.75), 1 - flow * 0.6); G.o.updateMatrix(); G.ic.setMatrixAt(k, G.o.matrix);
    });
    G.ic.instanceMatrix.needsUpdate = true;
    // 仲間
    const melt = smooth((since(0) - 1.6) / 4);
    G.snowman.scale.set(1 + melt * 0.25, 1 - melt * 0.82, 1 + melt * 0.25);
    G.tulips.visible = melt > 0.15; G.tulips.position.y = (smooth(melt) - 1) * 0.45;
    const stone = smooth((since(2) - 1.2) / 1.2);
    U.uStone.value = stone;
    for (const e of G.eyes) e.visible = stone <= 0.5;
    for (const e of G.shut) e.visible = stone > 0.5;
    G.troll.rotation.y = stone > 0 ? 0 : Math.sin(t * 0.8) * 0.12; G.troll.position.y = 7.0 + (stone > 0 ? 0 : Math.sin(t * 1.6) * 0.04);
    const awake = smooth((s3 - 1.6) / 0.8);
    G.cat.scale.set(1 + awake * 0.25, 0.7 + awake * 0.45 + (awake ? 0 : Math.sin(t * 2) * 0.04), 1);

    // 町じゅうの人が戸口から出て、広場で輪になって踊る
    const out = s3 < 0 ? 0 : s3 - 4.5, cx = 12.5, cz = 18.5;
    const P0 = G.ppl, none = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), AM = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = V3(0, 0, 0), one = V3(1, 1, 1);
    for (const m of G.ppl.meshes) m.visible = out > 0;
    for (let k = 0; k < G.ppl.N; k++) {
      const inner = k < 11, a = k / (inner ? 11 : G.ppl.N - 11) * Math.PI * 2 + (inner ? 1 : -1) * t * 0.5, rad = inner ? 2.45 : 3.5;
      let x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, y = 2;
      const door = [[9.4, 13.6], [9.6, 16.8], [12, 22.6], [17, 22.6], [19.4, 19], [19.4, 15], [12, 13.4]][k % 7];
      const q = smooth((out - (k % 9) * 0.22) / 2.6);
      x = door[0] + (clamp(x, 10.1, 18.9) - door[0]) * q; z = door[1] + (clamp(z, 13.1, 21.9) - door[1]) * q;
      const beat = Math.sin(t * 5 + k), pose = k % 4;
      G.o.position.set(x, y + (q > 0 ? Math.abs(beat) * (pose === 1 ? 0.08 : 0.22) : 0), z);
      // 顔は手前を向き、人ごとに少し横を向く。踊る向きに体を傾ける
      G.o.rotation.set(pose === 0 ? -0.1 : 0, Math.PI / 4 + Math.sin(k * 2.7) * 0.75 + beat * 0.15, q > 0.9 ? beat * (pose === 1 ? 0.22 : 0.1) : 0);
      G.o.scale.setScalar(out - (k % 9) * 0.22 > 0 ? (k % 5 === 4 ? 1.05 : 1.45 + hash(k, 3) * 0.2) : 0); G.o.updateMatrix(); M.copy(G.o.matrix);
      for (const m of [P0.body, P0.heads, P0.hats, P0.scarves]) m.setMatrixAt(k, M);
      const size = G.o.scale.x;
      G.o.position.set(x - 0.16, y + 0.07, z + 0.05); G.o.rotation.set(0, 0, 0); G.o.scale.set(size * 1.15, 1, size * 0.85); G.o.updateMatrix(); P0.under.setMatrixAt(k, G.o.matrix);
      P0.faces.forEach((m, f) => m.setMatrixAt(k, (k % 3 === 0 ? 1 : 0) === f ? M : none));
      for (const e of [-1, 1]) {
        // 0 両手を上げる 1 手拍子 2 片手を振る 3 両手を広げる
        const [lift, fore] = pose === 0 ? [2.55 + beat * 0.2, 0] : pose === 1 ? [0.35 - Math.abs(beat) * 0.2, -1.35] : pose === 2 ? (e > 0 ? [2.5 + Math.sin(t * 9 + k) * 0.35, 0] : [0.5, 0]) : [1.65 + beat * 0.25, -0.2];
        AM.compose(v3.set(e * 0.125, 0.48, 0), q4.setFromEuler(eu.set(fore, 0, e * lift, 'ZXY')), one).premultiply(M);
        P0.arms.setMatrixAt(k * 2 + (e > 0 ? 1 : 0), AM);
      }
    }
    for (const m of G.ppl.meshes) m.instanceMatrix.needsUpdate = true;
    // 大鏡の映り玉。鏡の中の位置を、目とのあいだで鏡の面に写す
    const b = w.ball, B = G.big, cam = env.camera;
    const eye = G.anchor.worldToLocal(cam.position.clone());
    const img = V3(2 * B.X - b.x, b.y, b.z);
    const k = (B.X - eye.x) / (img.x - eye.x);
    const hit = eye.clone().lerp(img, k);
    const inside = b.y > 11 && b.x > B.X && Math.abs(hit.z - B.Z) < B.W / 2 - 0.2 && Math.abs(hit.y - B.Y) < B.H / 2 - 0.1;
    B.ghost.visible = inside;
    if (inside) { B.ghost.position.copy(hit); B.ghost.position.x += 0.06; B.ghost.scale.set(0.15, k * 1.25, k * 1.25); }

    // 光の帯に乗る間は引いて、谷を一望する
    const ride = s3 > 2.2 && !w.done;
    G.pull += ((ride ? 0.75 : w.done ? -0.2 : s3 >= 0 ? 0.35 : 0) - G.pull) * Math.min(1, dt * 1.3);
    if (w.t < 0.1) G.pull = 0;
    if (Math.abs(G.pull) > 0.003) {
      if (cam.position.distanceToSquared(G.mine) > 1e-8) G.d0 = cam.position.length();
      cam.position.setLength(G.d0 * (1 + G.pull)); G.mine.copy(cam.position);
      cam.far = Math.max(cam.far, G.d0 * 5); cam.updateProjectionMatrix();
      env.haze.near = 20 + G.d0 * G.pull; env.haze.far = 75 + G.d0 * G.pull;
    }
  },
};
